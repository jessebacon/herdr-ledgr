"""ledgr MCP server (bin/mcp/ledgr_mcp.py) over real stdio: spawns the server with a scratch
LEDGR_DATA (like test-hooks.sh) and speaks newline-delimited JSON-RPC to it. No Claude, no Herdr, no
Keychain read. A small fake writer (this file) stands in for the mod's writer where handles matter.
    python3 -I -B tests/test_mcp.py
"""
import hashlib
import json
import os
import re
import select
import shutil
import subprocess
import sys
import tempfile
import threading
import time

BIN = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SERVER = os.path.join(BIN, "mcp", "ledgr_mcp.py")
PY = os.environ.get("LEDGR_PYTHON") or sys.executable
sys.path.insert(0, os.path.join(BIN, "lib"))
ROOT = tempfile.mkdtemp(prefix="ledgr-mcp-test.")
DATA = os.path.join(ROOT, "data")
os.environ["LEDGR_DATA"] = DATA            # before importing the lib: ledgr_core reads it at import
sys.dont_write_bytecode = True
import ledgr_asks as A  # noqa: E402

SID = "11111111-2222-3333-4444-555555555555"
SID2 = "22222222-3333-4444-5555-666666666666"
OTHER = "99999999-0000-0000-0000-000000000000"
MODERN = "2026-07-28"
checks = fails = 0
servers = []


def check(name, cond, detail=None):
    global checks, fails
    checks += 1
    if cond:
        print(f"PASS {name}")
    else:
        fails += 1
        print(f"FAIL {name}" + (f"\n     {json.dumps(detail, ensure_ascii=False, default=str)[:900]}" if detail is not None else ""))


def sha12(s):
    s = re.sub(r"\s+", " ", s).strip()
    return hashlib.sha1(s.encode()).hexdigest()[:12]


def wjson(path, obj):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    tmp = path + ".tmp"
    with open(tmp, "w") as f:
        json.dump(obj, f)
    os.replace(tmp, path)


def rjson(path, default=None):
    try:
        with open(path) as f:
            return json.load(f)
    except Exception:
        return default


def comm_of(pid):
    r = subprocess.run(["/bin/ps", "-o", "comm=", "-p", str(pid)], capture_output=True)
    return os.path.basename(r.stdout.decode().strip()) or None


def set_map(t, sid, turn, owner_pid=None, owner_comm=None, prompt_id=None, **extra):
    pid = os.getpid() if owner_pid is None else owner_pid
    rec = {"v": 1, "terminal": t, "agent": "claude-code", "session_id": sid, "turn": turn,
           "prompt_id": prompt_id or f"p{turn}", "state": "working", "owner_pid": pid,
           "owner_comm": owner_comm if owner_comm is not None else comm_of(pid)}
    rec.update(extra)
    wjson(os.path.join(DATA, "terminals", t.replace("/", "__") + ".json"), rec)


def spool_files():
    d = os.path.join(DATA, "spool")
    return sorted(os.path.join(d, n) for n in os.listdir(d) if n.endswith(".json") and not n.startswith(".")) \
        if os.path.isdir(d) else []


def take_events():
    """Every event in the spool, oldest first; the files are removed (each section starts clean)."""
    out = []
    for p in spool_files():
        ev = rjson(p)
        if ev is not None:
            out.append(ev)
        os.unlink(p)
    return out


class Client:
    def __init__(self, terminal="t99", wait_ms=300, extra=None, drop=(), child=False):
        env = {"PATH": "/usr/bin:/bin:/usr/sbin:/sbin", "HOME": os.environ.get("HOME", ROOT),
               "LEDGR_DATA": DATA, "LEDGR_KEYCHAIN_SERVICE": "ledgr-test-missing-service",
               "LEDGR_MCP_WAIT_MS": str(wait_ms)}
        if terminal:
            env["HC_TERMINAL_ID"] = terminal
        env.update(extra or {})
        for k in drop:
            env.pop(k, None)
        self.err = open(os.path.join(ROOT, "server.err"), "ab")
        # No -B: the server itself must keep bytecode out of the mod folder.
        # child=True: one more copy of this program between the test and the server, the shape of a
        # child agent (a `claude -p` run from the agent's shell) whose own MCP server inherits the terminal.
        argv = [PY, "-I", SERVER]
        if child:
            argv = [PY, "-I", "-c", "import subprocess, sys; sys.exit(subprocess.call(sys.argv[1:]))"] + argv
        self.p = subprocess.Popen(argv, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=self.err, env=env)
        self.buf, self.lines, self.nid = b"", [], 0
        servers.append(self)

    def send(self, msg):
        raw = msg if isinstance(msg, (bytes, str)) else json.dumps(msg)
        raw = raw.encode() if isinstance(raw, str) else raw
        self.p.stdin.write(raw + b"\n")
        self.p.stdin.flush()

    def recv(self, timeout=10.0):
        end = time.monotonic() + timeout
        while b"\n" not in self.buf:
            left = end - time.monotonic()
            if left <= 0:
                raise TimeoutError("no message from the server")
            r, _, _ = select.select([self.p.stdout], [], [], left)
            if r:
                chunk = os.read(self.p.stdout.fileno(), 65536)
                if not chunk:
                    raise EOFError("server closed stdout")
                self.buf += chunk
        line, self.buf = self.buf.split(b"\n", 1)
        self.lines.append(line)
        return json.loads(line)

    def silent(self, timeout=0.4):
        if b"\n" in self.buf:
            return False
        r, _, _ = select.select([self.p.stdout], [], [], timeout)
        return not r

    def req(self, method, params=None, meta=None):
        self.nid += 1
        msg = {"jsonrpc": "2.0", "id": self.nid, "method": method}
        if params is not None or meta is not None:
            msg["params"] = dict(params or {})
            if meta is not None:
                msg["params"]["_meta"] = meta
        self.send(msg)
        m = self.recv()
        assert m.get("id") == self.nid, m
        return m

    def call(self, name, args=None, meta=None, raw=False):
        """A tools/call. declare_asks requires a summary on every item (2026-11-23): unless `raw`, an item
        (an object) without a `summary` key is sent with one made from its text, so the sections written
        before the summary test what they tested; the summary's own section sends its items raw."""
        if name == "declare_asks" and not raw and isinstance(args, dict) and isinstance(args.get("items"), list):
            args = dict(args, items=[dict(it, summary=f"Summary: {it.get('text')}") if isinstance(it, dict) and "summary" not in it
                                     else it for it in args["items"]])
        m = self.req("tools/call", {"name": name, "arguments": args if args is not None else {}}, meta)
        res = m.get("result") or m
        sc = res.get("structuredContent") if isinstance(res, dict) else None
        if isinstance(sc, dict):
            rendered[0] += 1
            if text(res) != MCP.render(name, sc) or not isinstance(sc.get("warnings"), list):
                render_bad.append([name, text(res)[:200], sc.get("warnings")])
            # Asks.md 13: every declare_asks result carries below_setting (a list) and setting ({threshold, below}).
            if name == "declare_asks":
                declared[0] += 1
                st = sc.get("setting")
                if not (isinstance(sc.get("below_setting"), list) and isinstance(st, dict) and set(st) == {"threshold", "below"}
                        and st["threshold"] in A.LEVELS and st["below"] in ("fold", "drop")):
                    setting_bad.append([sc.get("below_setting"), st, text(res)[:120]])
                # Asks.md 21.3: every declare_asks result carries away (true or false); ask_now and ask_in_reply only
                # while away, and then always both.
                aw = sc.get("away")
                if not isinstance(aw, bool) or (not aw and ("ask_now" in sc or "ask_in_reply" in sc)) \
                        or (aw and "items" in sc and not sc.get("off") and sc.get("ok") is not False
                            and not (isinstance(sc.get("ask_now"), dict) and isinstance(sc.get("ask_in_reply"), list))):
                    away_bad.append([aw, sorted(k for k in sc if k.startswith("ask_")), text(res)[:120]])
        return res

    def init(self, version="2025-06-18"):
        r = self.req("initialize", {"protocolVersion": version, "capabilities": {},
                                    "clientInfo": {"name": "claude-code", "version": "test"}})
        self.send({"jsonrpc": "2.0", "method": "notifications/initialized"})
        return r

    def close(self):
        try:
            self.p.stdin.close()
        except Exception:
            pass
        try:
            return self.p.wait(5)
        except subprocess.TimeoutExpired:
            self.p.kill()
            return None


def text(res):
    return (res.get("content") or [{}])[0].get("text", "")


# Asks.md 5.6, Section 9: on every tool call, the text is the server's render() of its structuredContent, and the
# result carries `warnings`. The server's module is loaded here (it only defines; main() is not run).
def _server_module():
    import importlib.util
    spec = importlib.util.spec_from_file_location("ledgr_mcp_under_test", SERVER)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


MCP = _server_module()
rendered, render_bad = [0], []
declared, setting_bad = [0], []
away_bad = []
resolve_example, declare_example, below_example, declare_hint_example, many_example = [None], [None], [None], [None], [None]


def strip_entries(entries):
    """A turn file's entries (Asks.md 5.1, v 2) less what the file adds to the ask as spooled: handle, call, settled."""
    return [{k: v for k, v in e.items() if k not in ("handle", "call", "settled")} for e in entries or []]


def modern_meta(version=MODERN, caps=True):
    m = {"io.modelcontextprotocol/protocolVersion": version,
         "io.modelcontextprotocol/clientInfo": {"name": "claude-code", "version": "test"}}
    if caps:
        m["io.modelcontextprotocol/clientCapabilities"] = {}
    return m


# ---------- a fake writer: the semantics README.md asks of the real one ----------

class FakeWriter(threading.Thread):
    """Applies `asks` events with source "tool" to snapshot.json, then unlinks them (the real writer
    saves store.json and snapshot.json before it unlinks). It drops nothing (Asks.md 3.3 item 3: a second
    call of the turn adds; replaces_turn is never read); an ask with the text of an open one updates it in
    place. It writes what store.js snapshot() writes (Asks.md 3.5): a resolved ask leaves `items` and enters
    asks[sid].closed ({h, how, turn, at, text}, newest first), asks[sid].next is the session's counter, and
    every item carries its verdict (`state`, `counted`, `level`) and the snapshot its `threshold`: the one rule,
    mirrored through ledgr_extract.verdict on the item stripped of them (Node is not called from here).

    What it still does not do, so a test of what the store then holds belongs in the corpus
    (fixtures/corpus/, the real store and the real server): it does not reopen an answered ask a declaration
    names; it makes a new item for a repeat_of whose text differs, where the store revises the named one; it
    keeps no closed `same` rule, no lapse, no settle of answered asks, no anchor or quote, no `raised again`
    link; it applies no other event type than tool asks and resolve acts."""

    def __init__(self):
        super().__init__(daemon=True)
        self.stop = False
        self.acts = []


    def run(self):
        while not self.stop:
            for p in spool_files():
                ev = rjson(p)
                if isinstance(ev, dict) and ev.get("type") == "asks" and ev.get("source") == "tool":
                    self.apply(ev)
                elif isinstance(ev, dict) and ev.get("type") == "act" and ev.get("action") == "resolve":
                    self.acts.append(ev)
                    self.resolve(ev)
                try:
                    os.unlink(p)
                except OSError:
                    pass
            time.sleep(0.02)

    @staticmethod
    def judge(snap):
        """Each item's verdict and the snapshot's threshold, as snapshot() writes them (config.json's
        extract.threshold, else needed)."""
        import ledgr_extract as X
        cfg = rjson(os.path.join(DATA, "config.json"), {}) or {}
        th = str(((cfg.get("extract") or {}) if isinstance(cfg, dict) else {}).get("threshold") or "").strip().lower()
        th = th if th in A.LEVELS else "needed"
        snap["threshold"] = th
        for it in snap.get("items") or []:
            it.pop("state", None), it.pop("counted", None)
            v = X.verdict(it, th)
            it["state"], it["counted"] = v["state"], v["counted"]
            if v["level"]:
                it["level"] = v["level"]
        return snap

    @staticmethod
    def entry(snap, sid, items):
        """asks[sid] as snapshot() writes it, its counter past every handle the session's items hold."""
        amap = snap.setdefault("asks", {})
        ent = amap.setdefault(sid, {"next": 1, "closed": []})
        ent.setdefault("closed", [])
        hs = [int(it["handle"][1:]) for it in items if it.get("direction") == "agent_to_human"
              and (it.get("anchor") or {}).get("sessionId") == sid and re.match(r"^A\d+$", str(it.get("handle")))]
        ent["next"] = max([ent.get("next") or 1] + [h + 1 for h in hs])
        return ent

    def resolve(self, ev):
        """store.js act("resolve") plus the contract: resolvedBy "agent" when actor is "agent"; the item leaves
        snapshot.json's items for asks[sid].closed, as snapshot() writes it."""
        path = os.path.join(DATA, "snapshot.json")
        snap = rjson(path, {"v": 1, "items": []})
        for it in list(snap["items"]):
            if it.get("id") == ev["item"] and it["anchor"]["sessionId"] == ev["session_id"]:
                ent = self.entry(snap, ev["session_id"], snap["items"])
                snap["items"].remove(it)
                how = "agent" if ev.get("actor") == "agent" else "person"
                ent["closed"].insert(0, {"h": it["handle"], "how": how, "turn": ev.get("turn"), "at": ev["at"],
                                         "text": it.get("text") or ""})
        wjson(path, self.judge(snap))

    def apply(self, ev):
        path = os.path.join(DATA, "snapshot.json")
        snap = rjson(path, {"v": 1, "items": []})
        items, sid, turn, now = snap["items"], ev["session_id"], ev["turn"], int(time.time() * 1000)
        mine = [it for it in items if it.get("direction") == "agent_to_human" and it["anchor"]["sessionId"] == sid]
        ent = self.entry(snap, sid, items)
        nxt = ent["next"]
        for a in ev["asks"]:
            k = A.norm_key(a["text"])
            # Asks.md 3.3.2: a declaration naming an unconfirmed ask (repeat_of, else its text) confirms it: the
            # same handle, the agent's text, level and kind, open, declared.
            unc = [it for it in items if it in mine and it.get("status") == "unconfirmed"]
            cand = [it for it in unc if a.get("repeat_of_handle") and it.get("handle") == a["repeat_of_handle"]] \
                or [it for it in unc if A.norm_key(it["text"]) == k]
            if cand:
                it = cand[0]
                it.update(text=a["text"], level=a["level"], kind=a["kind"], status="open", origin="tool", updatedAt=now,
                          confirmedTurn=turn, confirmedAt=now)
                it.pop("levelHint", None)
                it.pop("unconfirmedAt", None)
                it["anchor"]["turn"] = turn
                continue
            same = [it for it in items if it in mine and A.norm_key(it["text"]) == k and it.get("status") in ("open", "deferred")]
            if same:
                same[0].update(level=a["level"], kind=a["kind"], updatedAt=now)
                same[0]["anchor"]["turn"] = turn
                continue
            items.append({"id": f"rq_{nxt}", "handle": f"A{nxt}", "direction": "agent_to_human", "text": a["text"],
                          "level": a["level"], "kind": a["kind"], "status": "open", "origin": "tool",
                          "anchor": {"sessionId": sid, "turn": turn, "hash": a["hash"]}, "createdTurn": turn,
                          "createdAt": now, "updatedAt": now})
            nxt += 1
        ent["next"] = nxt
        snap["updatedAt"] = now
        wjson(path, self.judge(snap))


class ColdWriter(FakeWriter):
    """The writer's part of retention Phase 2 (docs: the contract's Thaw and Hold), on snapshot.json alone:
    before an event of a session snapshot.json lists as cold is applied, its file is read (ledgr_extract's
    own check) and its items join the snapshot's (the thaw), or, when it cannot be read, the spool file is
    copied under its own name to cold/held/<safe sid>/, the session's fault is set, and only then is the
    spool file removed (the hold). An act with no item resolves by handle (store.js on_act)."""

    def __init__(self, stale=False):
        super().__init__()
        self.held = []
        # stale: a thaw whose snapshot.json write failed (writer.js applyPass tries it twice): the event is applied
        # and its spool file goes, but snapshot.json keeps naming the session cold and gains nothing.
        self.stale = stale

    def run(self):
        import ledgr_extract as X
        while not self.stop:
            for p in spool_files():
                ev = rjson(p)
                if not isinstance(ev, dict):
                    continue
                snap = rjson(os.path.join(DATA, "snapshot.json"), {"v": 1, "items": []})
                sid = ev.get("session_id")
                ent = (snap.get("cold") or {}).get(sid)
                if ent:
                    # A faulted session is not read again until its retry is due (COLD_RETRY_MS): held.
                    rec, why = (None, ent["fault"]) if ent.get("fault") else X.cold_record(sid, ent.get("file"), DATA)
                    if why:
                        d = os.path.join(DATA, "cold", "held", X.safe_name(sid))
                        os.makedirs(d, exist_ok=True)
                        shutil.copyfile(p, os.path.join(d, os.path.basename(p)))
                        ent["fault"] = ent.get("fault") or why
                        wjson(os.path.join(DATA, "snapshot.json"), snap)
                        self.held.append(ev)
                        os.unlink(p)
                        continue
                    if self.stale:
                        self.acts.append(ev)
                        os.unlink(p)
                        continue
                    now = int(time.time() * 1000)
                    snap["items"] += [c for c in (X.snapshot_copy(it, now) for it in rec["items"]) if c]
                    del snap["cold"][sid]
                    wjson(os.path.join(DATA, "snapshot.json"), snap)
                if ev.get("type") == "asks" and ev.get("source") == "tool":
                    self.apply(ev)
                elif ev.get("type") == "act" and ev.get("action") == "resolve":
                    self.acts.append(ev)
                    if ev.get("item") is None:
                        snap = rjson(os.path.join(DATA, "snapshot.json"), {})
                        it = next((x for x in snap.get("items", []) if x.get("handle") == ev.get("handle")
                                   and x["anchor"]["sessionId"] == ev["session_id"]), None)
                        ev = dict(ev, item=it and it["id"])
                    self.resolve(ev)
                try:
                    os.unlink(p)
                except OSError:
                    pass
            time.sleep(0.02)


def cold_section():
    """Retention Phase 2: sessions moved out of store.json into ledgr-data/cold/<file> (snapshot.json's
    `cold` map). The library (session_items, cold_record, snapshot_copy, session_asks, verdict, tool_asks) in
    process, then the server over stdio: a cold session answers as a warm one; one whose file cannot be
    read (the writer's fault, or this server's read) keeps what it is sent and says so."""
    import ledgr_extract as X
    now = int(time.time() * 1000)
    day = 86400_000
    SC = "33333333-4444-5555-6666-777777777777"
    LIB = os.path.join(ROOT, "lib-data")
    os.makedirs(os.path.join(LIB, "cold"), exist_ok=True)
    snap_p = os.path.join(LIB, "snapshot.json")

    def raw(h, status, direction="agent_to_human", sid=SC, **kw):
        it = {"id": "rq_c" + h.lower(), "handle": h, "direction": direction, "text": f"Cold item {h}", "status": status,
              "level": "needed", "kind": "decide", "anchor": {"sessionId": sid, "turn": 3, "hash": "abc"},
              "createdTurn": 3, "createdAt": now - 9 * day, "updatedAt": now - 9 * day}
        it.update(kw)
        return it

    long_q, q200, emoji_q = "x" * 250, "y" * 200, "\U0001F600" * 150     # 150 emoji: 300 UTF-16 units
    items = [raw("A1", "open", draft="half an answer", pins=["pn_1"], summary="Answer serif or sans.\n\n- serif: the print look"),
             raw("A2", "answered", answer="serif"),
             raw("A3", "resolved", resolvedAt=now - 8 * day),
             raw("A4", "dismissed", resolvedAt=now - 2 * day),
             raw("A5", "dismissed", resolvedAt=now - 10 * day),
             raw("A6", "deferred"),
             raw("Q1", "open", direction="human_to_agent"),
             raw("Q2", "rejoin_pending", direction="human_to_agent"),
             raw("A7", None),
             raw("A8", "dismissed", updatedAt=None),
             raw("A9", "dismissed", resolvedAt=str(now - 2 * day)),
             raw("A10", "open"), raw("A11", "open"), raw("A12", "open")]
    items[-3]["anchor"]["quote"] = long_q
    items[-2]["anchor"]["quote"] = q200
    items[-1]["anchor"]["quote"] = emoji_q
    items[-1].pop("updatedAt")
    # What store.js snapshot() writes for each (written out case by case, not computed by the code under test):
    # open, answered, deferred, rejoin_pending, and dismissed within 7 days (resolvedAt, else updatedAt, as a
    # number: a numeric string counts, no time is 0); sessionId from the anchor; a quote over 200 UTF-16 units
    # dropped; no draft, no pins, no summary (2026-11-23: the snapshot stays small).
    keep = {"A1", "A2", "A4", "A6", "Q1", "Q2", "A9", "A10", "A11", "A12"}
    expected = []
    for it in items:
        if it["handle"] not in keep:
            continue
        c = json.loads(json.dumps(it))
        c["sessionId"] = SC
        c.pop("draft", None)
        c.pop("pins", None)
        c.pop("summary", None)
        if c["handle"] in ("A10", "A12"):
            del c["anchor"]["quote"]
        expected.append(c)
    other = raw("A1", "open", sid=SID2)
    name = f"{X.safe_name(SC)}.{now - 9 * day}-ab12cd.json"
    record = {"ledgr": "ledgr-cold", "v": 1, "sessionId": SC, "at": now - 9 * day, "session": {"sessionId": SC},
              "items": items, "turns": {"3": {"stopAt": now - 9 * day}}, "n": {"q": 1}}
    wjson(os.path.join(LIB, "cold", name), record)
    cold_snap = {"v": 1, "updatedAt": now, "items": [X.snapshot_copy(other, now)], "cold": {SC: {"file": name, "fault": None}}}
    warm_snap = {"v": 1, "updatedAt": now, "items": [X.snapshot_copy(other, now)] + expected}
    wjson(snap_p, cold_snap)
    got, cold = X.session_items(SC, snap_p, now)
    check("session_items, cold: the file's items filtered as store.js snapshot() filters, each as the snapshot writes it",
          got == expected, [[g.get("handle") for g in got], [e["handle"] for e in expected],
                            next((g for g, e in zip(got, expected) if g != e), None)])
    check("session_items, cold: cold names the file, no fault, no error", cold == {"file": name, "fault": None, "error": None}, cold)
    check("session_items: another session's items from the snapshot, warm (cold None)",
          X.session_items(SID2, snap_p, now) == ([X.snapshot_copy(other, now)], None))
    check("session_items with no session: every warm item of the snapshot, as before", X.session_items(None, snap_p, now)[0] == cold_snap["items"])
    view = lambda sa: ([(r["handle"], X.verdict(r, sa["threshold"])) for r in sa["rows"]], [c["h"] for c in sa["closed"]])
    rc = view(X.session_asks(SC, snap_p, now))
    wjson(snap_p, warm_snap)
    rw = view(X.session_asks(SC, snap_p, now))
    check("session_asks: the same rows and verdicts warm and cold (a cold file's items, and an older snapshot's, get the "
          "verdict computed: Asks.md 4.2)",
          [h for h, v in rw[0] if v["state"] in ("open", "answered", "deferred")] == ["A1", "A2", "A6", "A10", "A11", "A12"]
          and [h for h, v in rw[0] if v["state"] == "closed"] == ["A4", "A9"] and rc[0] == rw[0], [rc, rw])
    check("session_items, warm: the snapshot's items, cold None", X.session_items(SC, snap_p, now) == (expected, None))
    decl = {"asks": [{"text": "Cold item A1", "level": "blocking", "kind": "decide", "quote": "Pick it."},
                     {"text": "Something new", "level": "needed", "kind": "do", "repeat_of_handle": "A4"}]}
    tw = X.tool_asks(decl, SC, 5, "Pick it. More.", snap_p)
    wjson(snap_p, cold_snap)
    tc = X.tool_asks(decl, SC, 5, "Pick it. More.", snap_p)
    check("tool_asks (the Stop hook's check of a declaration): the same warm and cold, repeats found in the file",
          tw == tc and tc[1].get("repeat_of_handle") == "A4", [tw, tc])

    # A "mixed" session (an older build put an item beside the stub): the snapshot's copy wins, first.
    mixed = dict(X.snapshot_copy(items[0], now), text="Changed in the store")
    wjson(snap_p, dict(cold_snap, items=cold_snap["items"] + [mixed]))
    got, _ = X.session_items(SC, snap_p, now)
    check("session_items, mixed: the snapshot's copy of an id wins and comes first, the file gives the rest",
          got[0] == mixed and [g["handle"] for g in got] == ["A1"] + [e["handle"] for e in expected[1:]], [g["handle"] for g in got])
    # The writer's fault rides on the cold entry; a file readable here is still read.
    wjson(snap_p, dict(cold_snap, cold={SC: {"file": name, "fault": "the file is missing"}}))
    got, cold = X.session_items(SC, snap_p, now)
    check("session_items, faulted but readable here: its items, the fault kept, no error",
          got == expected and cold == {"file": name, "fault": "the file is missing", "error": None}, cold)

    def bad(fname, rec=None, text=None, why=None, label=None):
        """An unreadable cold file: no items, cold.error in the writer's words (writer.js readCold, store.js
        coldRecordError); `why` ending in "(" is a prefix (the parser's own message follows)."""
        if rec is not None or text is not None:
            p = os.path.join(LIB, "cold", fname)
            os.makedirs(os.path.dirname(p), exist_ok=True)
            with open(p, "w", encoding="utf-8") as f:
                f.write(text if text is not None else json.dumps(rec))
        wjson(snap_p, dict(cold_snap, cold={SC: {"file": fname, "fault": None}}))
        got, cold = X.session_items(SC, snap_p, now)
        err = (cold or {}).get("error") or ""
        check(f"session_items, {label}: no items, cold.error {why!r}",
              got == [] and cold and cold["file"] == fname and cold["fault"] is None
              and (err.startswith(why) if why.endswith("(") else err == why), [got, cold])

    stem = f"{X.safe_name(SC)}.{now}"
    n = lambda k: f"{stem}-zz000{k}.json"  # noqa: E731
    bad(n(0), why=f"cold/{n(0)} is missing", label="a missing file")
    bad(n(1), text="{not json", why=f"cold/{n(1)} does not parse (", label="a file that is not JSON")
    bad(n(2), rec=dict(record, sessionId=SID2), why=f"cold/{n(2)}: the file is session {SID2}'s, not {SC}", label="another session's record")
    bad(n(3), rec=dict(record, ledgr="ledgr-store"), why=f'cold/{n(3)}: not a cold file (ledgr "ledgr-store")', label="another format")
    bad(n(4), rec=dict(record, v=2), why=f"cold/{n(4)}: cold file version 2, not 1", label="version 2")
    bad(n(5), rec=dict(record, v=True), why=f"cold/{n(5)}: cold file version true, not 1", label="version true")
    bad(n(6), rec=dict(record, items={"a": 1}), why=f"cold/{n(6)}: the file holds no item list", label="no item list")
    bad(n(7), rec=dict(record, items=items + [raw("A20", "open", sid=SID2)]), why=f"cold/{n(7)}: item rq_ca20 in the file is another session's",
        label="an item of another session")
    bad(n(8), rec=dict(record, items=items + [{"text": "no id"}]), why=f"cold/{n(8)}: item {len(items) + 1} of the file has no id", label="an item with no id")
    bad(n(9), rec=dict(record, turns=[1]), why=f"cold/{n(9)}: the file's turn records are not a map", label="turn records not a map")
    bad("../snapshot.json", why='not a cold file name: "../snapshot.json"', label="a name with a folder")
    bad(f"{stem}-ZZ0008.json", rec=record, why=f'not a cold file name: "{stem}-ZZ0008.json"', label="a name off the pattern")
    wjson(os.path.join(LIB, "cold", f"{X.safe_name(SID2)}.{now}-zz0010.json"), record)
    wjson(snap_p, dict(cold_snap, cold={SC: {"file": f"{X.safe_name(SID2)}.{now}-zz0010.json", "fault": None}}))
    check("session_items: a file whose name is not the session's but holds its record reads (the writer checks the record, not the name)",
          X.session_items(SC, snap_p, now)[0] == expected)
    # The snapshot moved on between two reads (a thaw saved meanwhile): read once more, then the new one wins.
    reads = [dict(cold_snap, cold={SC: {"file": n(0), "fault": None}}), warm_snap]
    real = X.C.read_json
    X.C.read_json = lambda p, d=None: reads.pop(0) if p == snap_p and reads else real(p, d)
    try:
        got, cold = X.session_items(SC, snap_p, now)
    finally:
        X.C.read_json = real
    check("session_items: a file gone because the snapshot moved on (thawed) reads snapshot.json again: warm",
          got == expected and cold is None, [got, cold])

    # ---- the server over stdio ----
    print("== cold sessions: the server")
    take_events()
    cold_dir = os.path.join(DATA, "cold")
    os.makedirs(cold_dir, exist_ok=True)
    snap_path = os.path.join(DATA, "snapshot.json")
    saved_snap = rjson(snap_path, {"v": 1, "items": []})
    saved_store = rjson(os.path.join(DATA, "store.json"))
    if os.path.exists(os.path.join(DATA, "store.json")):
        os.unlink(os.path.join(DATA, "store.json"))
    cname = f"{X.safe_name(SC)}.{now - 9 * day}-ab12cd.json"
    wjson(os.path.join(cold_dir, cname), record)
    base_items = [it for it in saved_snap.get("items", []) if X.session_of(it) != SC]

    def put(cold_map=None, extra=()):
        s = {"v": 1, "updatedAt": now, "items": base_items + list(extra)}
        if cold_map is not None:
            s["cold"] = cold_map
        wjson(snap_path, s)

    set_map("t50", SC, 12)
    c = Client(terminal="t50", wait_ms=2500)
    c.init()
    put(extra=expected)
    ow = c.call("open_asks")
    put({SC: {"file": cname, "fault": None}})
    oc = c.call("open_asks")
    check("open_asks, cold: the same result as warm (read from the file, no wait, no cold key)",
          ow.get("structuredContent") == oc.get("structuredContent") and text(ow) == text(oc) and "cold" not in oc["structuredContent"]
          and [x["handle"] for x in oc["structuredContent"]["open"]] == ["A12", "A11", "A10", "A1", "A2", "A6"], [text(ow), text(oc)])
    r = c.call("declare_asks", {"items": [{"level": "needed", "kind": "decide", "text": "cold item a1."}]})
    sc, tx = r.get("structuredContent") or {}, text(r)
    evs = take_events()
    check("declare_asks, cold and readable, no writer: a repeat of A1 found in the file, its event sent, no cold lines",
          not r.get("isError") and sc.get("ok") and sc.get("repeats") == [{"item": 1, "of": "A1", "status": "open", "match": "text", "effect": "revised"}]
          and "cold" not in sc and "cannot read" not in tx and len(evs) == 1 and evs[0]["asks"][0]["repeat_of"] == "rq_ca1", [sc, tx])
    r = c.call("resolve_asks", {"handles": ["A2", "A3", "A99"]})
    sc = r.get("structuredContent") or {}
    evs = take_events()
    check("resolve_asks, cold and readable: A2 (answered, in the file) closed by its id; A3, resolved in the file, already "
          "closed with its how (Asks.md 5.5: a cold session's closed asks from its file); A99 unknown",
          sc.get("resolved") == ["A2"] and sc.get("already_closed") == ["A3"] and sc.get("unknown") == ["A99"]
          and {"handle": "A3", "result": "already_closed", "how": "person"} in sc.get("results", []) and "cold" not in sc and len(evs) == 1
          and evs[0]["item"] == "rq_ca2" and evs[0]["handle"] == "A2", [sc, evs])
    c.close()

    print("== cold sessions: thawed by the writer")
    put({SC: {"file": cname, "fault": None}})
    cw = ColdWriter()
    cw.start()
    c = Client(terminal="t50", wait_ms=3000)
    c.init()
    t0 = time.monotonic()
    r = c.call("declare_asks", {"items": [{"level": "blocking", "kind": "do", "text": "Thaw and add this"}]})
    sc, tx = r.get("structuredContent") or {}, text(r)
    check("declare_asks, cold, the writer thaws: a handle at once (A13 after the file's A12), applied, no cold lines",
          sc.get("handles") == ["A13"] and sc.get("writer") == "applied" and "cannot read" not in tx and "cold" not in sc
          and time.monotonic() - t0 < 2.5, [sc, tx])
    snap = rjson(snap_path, {})
    check("...and the snapshot holds the session warm (the fake writer's thaw)", SC not in (snap.get("cold") or {})
          and any(it.get("handle") == "A1" and X.session_of(it) == SC for it in snap.get("items", [])))
    r = c.call("resolve_asks", {"handles": ["A1"]})
    sc = r.get("structuredContent") or {}
    check("resolve_asks after the thaw: applied", sc.get("resolved") == ["A1"] and sc.get("writer") == "applied", sc)

    print("== cold sessions: a file the writer cannot read (faulted)")
    lost = f"{X.safe_name(SC)}.{now - 9 * day}-lost00.json"
    missing = f"cold/{lost} is missing"                        # the writer's words (writer.js readCold), and ours
    put({SC: {"file": lost, "fault": missing}})
    held_dir = os.path.join(cold_dir, "held", X.safe_name(SC))
    t0 = time.monotonic()
    r = c.call("declare_asks", {"items": [{"level": "blocking", "kind": "decide", "text": "Pick the cold region"},
                                          {"level": "needed", "kind": "do", "text": "Cold item A1"}]})
    sc, tx = r.get("structuredContent") or {}, text(r)
    held = sorted(os.listdir(held_dir)) if os.path.isdir(held_dir) else []
    check("declare_asks, faulted: ok and not an error (a retry changes nothing), writer held, ended as soon as it was held",
          sc.get("ok") is True and not r.get("isError") and sc.get("writer") == "held" and sc.get("handles") == [None, None]
          and time.monotonic() - t0 < 2.0 and "writer_status" not in sc, [sc, time.monotonic() - t0])
    check("declare_asks, faulted: the event is held under its own spool name (cold/held/<session>/), none left in the spool",
          len(held) == 1 and "-asks-" in held[0] and rjson(os.path.join(held_dir, held[0]), {}).get("id") == sc.get("event_id")
          and not spool_files(), [held, spool_files()])
    check("declare_asks, faulted: cold in the data (file, the writer's fault, and the file missing here too)",
          sc.get("cold") == {"file": lost, "fault": missing, "error": missing}, sc.get("cold"))
    check("declare_asks, faulted: the two lines, then the pointer as when the writer stalls; no pending words",
          f"ledgr cannot read this session's earlier items (cold/{lost} is missing); what you sent is kept and "
          "applied once that is fixed (the user's panel offers Try again)." in tx
          and "Tell the user in your reply, and list these items there." in tx and "Handles are pending" not in tx
          and "do not list these items in prose" not in tx
          and tx.splitlines()[-2:] == ["Tell the user what the warnings say, list these items in your reply, then end it with the pointer line.", "ledgr: 3 items for you, 2 blocking"]
          and sc.get("do_next") == "Tell the user what the warnings say, list these items in your reply, then end it with the pointer line."
          and [w["code"] for w in sc.get("warnings", [])] == ["cold_unreadable"], tx)
    st = rjson(os.path.join(DATA, "mcp", SC, "12.json"), {})
    # Asks.md 5.1, 5.2: the turn's earlier declarations stand (the first call's ask replaced in place by its text, the
    # thawed A13 kept). This session's items cannot be read, so A13 counts by its level ("pending"), as the new two.
    check("declare_asks, faulted: the turn's declarations are still kept (mcp/<session>/<turn>.json), the earlier ones "
          "with them, for the Stop hook; turn_declared counts all three by their levels",
          [a["text"] for a in st.get("asks") or []] == ["Cold item A1", "Thaw and add this", "Pick the cold region"]
          and [(x["handle"], x["state"], x["counted"]) for x in sc.get("turn_declared", [])]
          == [(None, "pending", True), ("A13", "pending", True), (None, "pending", True)], [st, sc.get("turn_declared")])
    r = c.call("resolve_asks", {"handles": ["A1", "A4", "Q1"]})
    sc, tx = r.get("structuredContent") or {}, text(r)
    held = sorted(n for n in os.listdir(held_dir) if "-act-" in n)
    hev = [rjson(os.path.join(held_dir, n), {}) for n in held]
    check("resolve_asks, unreadable: A1 and A4 sent by handle (item null), held; Q1 a question; ok, writer held",
          sc.get("ok") is True and not r.get("isError") and sc.get("resolved") == ["A1", "A4"] and sc.get("unchecked") == ["A1", "A4"]
          and sc.get("not_asks") == ["Q1"] and sc.get("unknown") == [] and sc.get("writer") == "held" and len(hev) == 2
          and all(e.get("item") is None and e.get("actor") == "agent" and e.get("turn") == 12 for e in hev)
          and sorted(e.get("handle") for e in hev) == ["A1", "A4"], [sc, hev])
    check("resolve_asks, unreadable: the words (kept, why, Try again, tell the user and list the asks closed); cold in the data",
          "ledgr kept the closing of A1, A4 (turn 12): it is applied once ledgr can read this session's earlier items." in tx
          and f"ledgr cannot read this session's earlier items (cold/{lost} is missing); what you sent is kept" in tx
          and "Tell the user in your reply, and list there the asks you closed." in tx and "ledgr closed" not in tx
          and "has not applied" not in tx and sc.get("cold", {}).get("file") == lost, tx)
    r = c.call("open_asks")
    sc, tx = r.get("structuredContent") or {}, text(r)
    check("open_asks, unreadable: says it cannot list the earlier asks (not \"no open asks\"), cold in the data, ok",
          sc.get("ok") is True and sc.get("open") == [] and sc.get("cold", {}).get("error") == missing
          and "No open or recently dismissed asks" not in tx and f"(cold/{lost} is missing)" in tx
          and "its earlier asks are not listed here, and what you declare or close is kept and applied once that is fixed" in tx, [sc, tx])
    r = c.call("parked_questions")
    check("parked_questions, unreadable: said, cold in the data", "cold" in (r.get("structuredContent") or {})
          and "its earlier questions are not listed here" in text(r), text(r))
    # Faulted, but the file reads here: a repeat of a file ask finds its handle at once, yet the session is still
    # cold after the writer took the event: held (the writer never applies to a cold session), said so.
    put({SC: {"file": cname, "fault": "not valid JSON"}})
    r = c.call("declare_asks", {"items": [{"level": "needed", "kind": "decide", "text": "Cold item A1"}]})
    sc, tx = r.get("structuredContent") or {}, text(r)
    check("declare_asks, faulted but readable here, a repeat of A1: the handle from the file, yet held and said so",
          sc.get("handles") == ["A1"] and sc.get("writer") == "held" and sc.get("cold", {}).get("fault") == "not valid JSON"
          and f"(cold/{cname}: not valid JSON); what you sent is kept" in tx and "- A1 needed/decide" in tx, [sc, tx])
    cw.stop = True
    cw.join(2)
    for n in os.listdir(held_dir):
        os.unlink(os.path.join(held_dir, n))

    # Integration (2026-11-19): the writer thawed and applied, but its snapshot.json write failed (twice), so the
    # snapshot still names the session cold, no fault. Gone from the spool and not in cold/held/: applied, never
    # called held, and no "cannot read" line (the server claims no more than it knows; its handles may read as
    # pending). The same for resolve_asks.
    print("== cold sessions: applied, snapshot.json stale")
    put({SC: {"file": cname, "fault": None}})
    sw = ColdWriter(stale=True)
    sw.start()
    c2 = Client(terminal="t50", wait_ms=800)
    c2.init()
    r = c2.call("declare_asks", {"items": [{"level": "needed", "kind": "do", "text": "Applied behind a stale snapshot"}]})
    sc, tx = r.get("structuredContent") or {}, text(r)
    check("declare_asks, applied while snapshot.json still names the session cold: writer applied, not held, no cold lines",
          sc.get("ok") is True and sc.get("writer") == "applied" and "cold" not in sc and "cannot read" not in tx
          and not spool_files() and (not os.path.isdir(held_dir) or not os.listdir(held_dir)), [sc, tx])
    r = c2.call("resolve_asks", {"handles": ["A2"]})
    sc, tx = r.get("structuredContent") or {}, text(r)
    check("resolve_asks, applied behind a stale snapshot: closed, not kept, no cold lines",
          sc.get("resolved") == ["A2"] and sc.get("writer") == "applied" and "cold" not in sc and "cannot read" not in tx
          and "ledgr closed A2" in tx, [sc, tx])
    sw.stop = True
    sw.join(2)
    c2.close()

    print("== cold sessions: no writer running")
    put({SC: {"file": cname, "fault": "not valid JSON"}})
    r = c.call("open_asks")
    sc, tx = r.get("structuredContent") or {}, text(r)
    check("open_asks, faulted but readable here: listed from the file, with a note; cold in the data",
          [x["handle"] for x in sc.get("open", [])] == ["A12", "A11", "A10", "A1", "A2", "A6"] and sc.get("cold", {}).get("fault") == "not valid JSON"
          and f"Note: ledgr's writer cannot read this session's earlier items (cold/{cname}: not valid JSON); they are listed from that file" in tx, tx)
    r = c.call("declare_asks", {"items": [{"level": "needed", "kind": "do", "text": "Kept while nobody writes"}]})
    sc, tx = r.get("structuredContent") or {}, text(r)
    evs = take_events()
    check("declare_asks, faulted, no writer: the event waits in the spool (timeout), the two lines all the same, ok",
          sc.get("ok") is True and sc.get("writer") == "timeout" and len(evs) == 1 and sc.get("cold", {}).get("fault") == "not valid JSON"
          and "what you sent is kept and applied once that is fixed" in tx and "Handles are pending" not in tx, [sc, tx])
    put({SC: {"file": lost, "fault": None}})
    r = c.call("resolve_asks", {"handles": ["A2"]})
    sc, tx = r.get("structuredContent") or {}, text(r)
    evs = take_events()
    check("resolve_asks, unreadable here (the writer has not tried yet), no writer: sent by handle, kept, the two lines",
          sc.get("resolved") == ["A2"] and sc.get("unchecked") == ["A2"] and sc.get("writer") == "timeout"
          and len(evs) == 1 and evs[0]["item"] is None and evs[0]["handle"] == "A2"
          and sc.get("cold") == {"file": lost, "fault": None, "error": missing}
          and f"(cold/{lost} is missing)" in tx, [sc, tx])
    c.close()
    put()
    wjson(snap_path, saved_snap)
    if saved_store is not None:
        wjson(os.path.join(DATA, "store.json"), saved_store)
    shutil.rmtree(cold_dir, ignore_errors=True)
    take_events()


def unconfirmed_section():
    """Asks.md commit 4: what the extractor's model finds is kept `unconfirmed` (3.1). Every reader keeps such an
    item (snapshot_copy, 4.2), never lists it as open, and knows its handle: declare_asks with repeat_of naming it
    (or its text) reaches the writer as a declaration of that item, resolve_asks closes it by handle, and the three
    results list the session's candidates (unconfirmed, unconfirmed_more: 5.2's rows, 8 at most; 5.4's, 20)."""
    import ledgr_extract as X
    print("== unconfirmed asks (Asks.md 3.1, 4.2, 5.2 to 5.4)")
    snap_path = os.path.join(DATA, "snapshot.json")
    saved = rjson(snap_path)
    now = int(time.time() * 1000)

    def ask(h, text_, status, sid=SID, turn=8, **kw):
        it = {"id": "rq_" + h.lower(), "handle": h, "direction": "agent_to_human", "text": text_, "status": status,
              "kind": "do", "anchor": {"sessionId": sid, "turn": turn, "hash": "x"}, "sessionId": sid, "createdTurn": turn,
              "createdAt": now - 3600e3, "updatedAt": now - 3600e3}
        it.update(kw)
        return it

    def cand(h, text_, turn=8, hint="needed", sid=SID):
        return ask(h, text_, "unconfirmed", sid=sid, turn=turn, levelHint=hint, origin="extract_model", unconfirmedAt=now - 60e3)

    # The library.
    c20 = cand("A20", "Run the nightly export and paste the row count", hint="blocking")
    check("snapshot_copy keeps an unconfirmed item (a cold file's, filtered as snapshot() filters)",
          (X.snapshot_copy(c20, now) or {}).get("status") == "unconfirmed" and "unconfirmed" in X.SNAPSHOT_STATES, X.SNAPSHOT_STATES)
    items = [c20, cand("A21", "Send the sandbox API key"),
             ask("A22", "Choose the retry limit", "open", level="needed", origin="tool"),
             ask("A23", "Check the staging page", "dismissed", dismissedBy="lapse", resolvedAt=now - 3600e3, resolvedTurn=8,
                 levelHint="needed", origin="extract_model"),
             cand("A24", "Another session's candidate", sid=OTHER)]
    vs = {it["handle"]: X.verdict(it, "needed") for it in items if X.session_of(it) == SID}
    check("verdict: an unconfirmed ask is neither counted nor closed (state unconfirmed, no level); a lapsed one closed",
          vs.get("A20") == {"state": "unconfirmed", "counted": False, "level": None} and vs.get("A21", {}).get("state") == "unconfirmed"
          and vs.get("A22") == {"state": "open", "counted": True, "level": "needed"} and vs.get("A23", {}).get("state") == "closed", vs)
    check("unconfirmed_rows: the session's candidates, newest first (turn, then handle)",
          [it["handle"] for it in X.unconfirmed_rows(SID, items + [cand("A19", "Older", turn=7), cand("A25", "Newer", turn=9)])]
          == ["A25", "A21", "A20", "A19"])

    # The server, with a writer that confirms and resolves.
    take_events()
    wjson(snap_path, {"v": 1, "items": items})
    fw = FakeWriter()
    fw.start()
    c = Client(wait_ms=3000)
    c.init()
    set_map("t99", SID, 9)
    r = c.call("open_asks")
    sc, tx = r.get("structuredContent") or {}, text(r)
    check("open_asks: candidates under unconfirmed (5.4's rows, newest first), never under open; the lapsed one among the "
          "closed (how lapsed, its turn), not the dismissed (how dismissed only)",
          [x["handle"] for x in sc.get("open", [])] == ["A22"] and sc.get("dismissed") == []
          and sc.get("closed") == [{"handle": "A23", "how": "lapsed", "turn": 8, "text": "Check the staging page"}]
          and sc.get("unconfirmed") == [
              {"handle": "A21", "state": "unconfirmed", "counted": False, "level_hint": "needed", "kind": "do",
               "text": "Send the sandbox API key", "origin": "extracted", "turn": 8, "created_turn": 8},
              {"handle": "A20", "state": "unconfirmed", "counted": False, "level_hint": "blocking", "kind": "do",
               "text": "Run the nightly export and paste the row count", "origin": "extracted", "turn": 8, "created_turn": 8}]
          and sc.get("unconfirmed_more") == 0, sc)
    check("open_asks text: the candidates in their own list, the lapsed one said as not confirmed, another session's not at all",
          "Unconfirmed: read by ledgr's extractor in your prose" in tx and "- A20 do: Run the nightly export" in tx
          and "- A23 not confirmed, lapsed at turn 8: Check the staging page" in tx and "A24" not in tx, tx)
    r = c.call("declare_asks", {"items": [{"repeat_of": "A20", "level": "needed", "kind": "provide",
                                           "text": "Paste the row count of tonight's export", "summary": "Run it, paste the count."}]})
    sc, tx = r.get("structuredContent") or {}, text(r)
    a20 = next((it for it in rjson(snap_path, {}).get("items", []) if it.get("handle") == "A20"), {})
    check("declare_asks, repeat_of a candidate: a known handle (repeat_status unconfirmed, match handle), the declaration "
          "reaches the writer as that item's: the same handle A20, declared, open",
          sc.get("handles") == ["A20"] and sc.get("items", [{}])[0].get("repeat_status") == "unconfirmed"
          and sc.get("items", [{}])[0].get("repeat_match") == "handle"
          and sc.get("repeats") == [{"item": 1, "of": "A20", "status": "unconfirmed", "match": "handle", "effect": "confirmed"}]
          and a20.get("status") == "open" and a20.get("origin") == "tool" and a20.get("text") == "Paste the row count of tonight's export"
          and "confirms unconfirmed A20" in tx and "is not an open" not in tx, [sc, a20, tx])
    check("...the result lists the candidates left (5.2's rows: handle, turn, origin, text), A20 no longer among them",
          sc.get("unconfirmed") == [{"handle": "A21", "turn": 8, "origin": "extracted", "text": "Send the sandbox API key"}]
          and sc.get("unconfirmed_more") == 0 and "Unconfirmed (read by ledgr's extractor in your prose" in tx and ": A21." in tx, [sc, tx])
    set_map("t99", SID, 10)
    r = c.call("declare_asks", {"items": [{"level": "needed", "kind": "provide", "text": "send the sandbox API key."}]})
    sc = r.get("structuredContent") or {}
    check("declare_asks with a candidate's text and no repeat_of: matched by text (status unconfirmed), the same handle A21; none left",
          sc.get("handles") == ["A21"] and sc.get("repeats") == [{"item": 1, "of": "A21", "status": "unconfirmed", "match": "text", "effect": "confirmed"}]
          and sc.get("unconfirmed") == [] and sc.get("unconfirmed_more") == 0, sc)
    # A candidate of this very turn (an extraction, then a `!` reply that declares): still known.
    items = rjson(snap_path, {}).get("items", []) + [cand("A26", "Approve the vendor contract", turn=10)]
    wjson(snap_path, {"v": 1, "items": items})
    r = c.call("declare_asks", {"items": [{"repeat_of": "A26", "level": "blocking", "kind": "do", "text": "Approve the vendor contract in the portal"}]})
    sc = r.get("structuredContent") or {}
    check("a candidate created in this turn stays a known handle (it never comes from a declare_asks of the turn)",
          sc.get("repeats") == [{"item": 1, "of": "A26", "status": "unconfirmed", "match": "handle", "effect": "confirmed"}]
          and sc.get("handles") == ["A26"], sc)
    items = rjson(snap_path, {}).get("items", []) + [cand("A27", "Rename the export bucket", turn=10)]
    wjson(snap_path, {"v": 1, "items": items})
    n_acts = len(fw.acts)
    r = c.call("resolve_asks", {"handles": ["A27"]})
    sc = r.get("structuredContent") or {}
    a27 = next((c for c in ((rjson(snap_path, {}).get("asks") or {}).get(SID) or {}).get("closed", []) if c.get("h") == "A27"), {})
    check("resolve_asks closes a candidate by handle: one act event for its item, resolved by the agent; none left",
          sc.get("resolved") == ["A27"] and len(fw.acts) == n_acts + 1 and fw.acts[-1].get("item") == "rq_a27"
          and a27.get("how") == "agent" and sc.get("unconfirmed") == []
          and sc.get("unconfirmed_more") == 0, [sc, a27])
    fw.stop = True
    fw.join(2)
    # Many candidates: 8 in declare_asks and resolve_asks, 20 in open_asks, newest first, the rest counted.
    many = [cand(f"A{30 + i}", f"Candidate number {i}", turn=11 + i) for i in range(25)]
    wjson(snap_path, {"v": 1, "items": many})
    r = c.call("resolve_asks", {"handles": ["A99"]})
    sc = r.get("structuredContent") or {}
    check("resolve_asks with 25 candidates: the 8 newest (A54 down to A47), unconfirmed_more 17",
          [x["handle"] for x in sc.get("unconfirmed", [])] == [f"A{n}" for n in range(54, 46, -1)] and sc.get("unconfirmed_more") == 17
          and "and 17 more" in text(r), sc)
    r = c.call("open_asks")
    sc = r.get("structuredContent") or {}
    check("open_asks with 25 candidates: the 20 newest (A54 down to A35), unconfirmed_more 5, none among open",
          [x["handle"] for x in sc.get("unconfirmed", [])] == [f"A{n}" for n in range(54, 34, -1)] and sc.get("unconfirmed_more") == 5
          and sc.get("open") == [] and "- and 5 more" in text(r), sc)
    r = c.call("declare_asks", {"items": [{"level": "needed", "kind": "do", "text": "Something new"}]})
    sc = r.get("structuredContent") or {}
    check("declare_asks with 25 candidates (no writer: handle pending): the 8 newest, unconfirmed_more 17",
          [x["handle"] for x in sc.get("unconfirmed", [])] == [f"A{n}" for n in range(54, 46, -1)] and sc.get("unconfirmed_more") == 17, sc)
    check("unconfirmed server exits 0", c.close() == 0)
    take_events()
    if saved is None:
        os.unlink(snap_path)
    else:
        wjson(snap_path, saved)


def results_section():
    """Asks.md commit 6: where a handle is looked up (5.5: the session's rows, snapshot.json's asks[sid].closed, its
    counter `next`, below it the archive, within its bounds), resolve_asks' results (5.3), declare_asks' effects
    (5.2), open_asks' rows, closed list, order and totals (5.4), and the library's closed_how (the mirror of store.js
    closedHow)."""
    import ledgr_extract as X
    print("== results and the JSON (Asks.md 5.2 to 5.6)")
    snap_path = os.path.join(DATA, "snapshot.json")
    saved = rjson(snap_path)
    now = int(time.time() * 1000)
    S3 = "44444444-5555-6666-7777-888888888888"
    hour, day = 3600_000, 86400_000

    # The library: closed_how word for word as closedHow, closed_entry's turn.
    for it, want in [({"status": "resolved"}, "person"), ({"status": "resolved", "resolvedBy": "agent"}, "agent"),
                     ({"status": "resolved", "resolvedBy": "answer"}, "answer"), ({"status": "resolved", "resolvedBy": "branch"}, "branch"),
                     ({"status": "resolved", "resolvedBy": "robot"}, "person"), ({"status": "dismissed"}, "dismissed"),
                     ({"status": "dismissed", "dismissedBy": "lapse"}, "lapsed"), ({"status": "dismissed", "dismissedBy": "clear"}, "cleared"),
                     ({"status": "open"}, None), ({"status": "unconfirmed"}, None), ({}, None)]:
        check(f"closed_how {json.dumps(it)} is {want} (store.js closedHow)", X.closed_how(it) == want, X.closed_how(it))
    check("closed_entry: an answered one's turn is the answer's",
          X.closed_entry({"handle": "A1", "status": "resolved", "resolvedBy": "answer", "answeredTurn": 4, "resolvedTurn": 6,
                          "resolvedAt": 5, "text": "t"}) == {"h": "A1", "how": "answer", "turn": 4, "at": 5, "text": "t"})

    def ask(h, text_, status="open", turn=2, **kw):
        it = {"id": "rq_r" + h.lower(), "handle": h, "direction": "agent_to_human", "text": text_, "status": status,
              "level": "needed", "kind": "decide", "origin": "tool", "anchor": {"sessionId": S3, "turn": turn, "hash": "x"},
              "sessionId": S3, "createdTurn": turn, "createdAt": now - 5 * hour, "updatedAt": now - 5 * hour}
        it.update(kw)
        return it

    items = [ask("A1", "Pick the payment provider", level="blocking"), ask("A2", "Send the sandbox key", turn=3),
             ask("A3", "Choose the invoice font", "answered", answer="serif"), ask("A4", "Approve the copy", "deferred"),
             ask("A5", "Consider a digest", level="optional"),
             ask("A6", "Run the export", "unconfirmed", levelHint="needed", origin="extract_model", unconfirmedAt=now - hour)]
    items[5].pop("level")
    amap = {S3: {"next": 60, "closed": [
        {"h": "A7", "how": "agent", "turn": 4, "at": now - hour, "text": "Rotate the token"},
        {"h": "A8", "how": "answer", "turn": 5, "at": now - 2 * hour, "text": "Name the bucket"},
        {"h": "A9", "how": "lapsed", "turn": 5, "at": now - 3 * hour, "text": "Check the staging page"},
        {"h": "A10", "how": "person", "turn": None, "at": now - 9 * day, "text": "An old one"}]}}
    wjson(snap_path, {"v": 1, "updatedAt": now, "items": items, "cold": {}, "asks": amap})
    arch = os.path.join(DATA, "archive", X.safe_name(S3))
    os.makedirs(arch, exist_ok=True)
    line = lambda h, sid=S3, **kw: json.dumps(dict({"id": "rq_x" + h.lower(), "handle": h, "direction": "agent_to_human",
                                                    "text": f"Archived {h}", "status": "resolved", "resolvedBy": "agent",
                                                    "resolvedTurn": 2, "resolvedAt": now - 20 * day,
                                                    "anchor": {"sessionId": sid, "turn": 2}}, **kw))
    with open(os.path.join(arch, f"items-{now - 20 * day}-aaaaaa.jsonl"), "w") as f:
        f.write("\n".join([line("A20"), line("A21", sid=OTHER), line("A23", handleWas="A22"),
                           line("A25", direction="human_to_agent")]) + "\n")
    with open(os.path.join(arch, "2026-11.jsonl"), "w") as f:
        f.write(line("A24") + "\n")
    sa = X.session_asks(S3)
    check("session_asks: next and closed from snapshot.json's asks map (newest first)",
          sa["next"] == 60 and [c["h"] for c in sa["closed"]] == ["A7", "A8", "A9", "A10"], [sa["next"], sa["closed"]])
    look = {h: X.lookup_handle(S3, h, sa)["result"] for h in ("A1", "A7", "A20", "A21", "A22", "A23", "A24", "A25", "A59", "A60", "Q3")}
    check("lookup_handle (5.5): a row, a closed one, the archive's (its handle, session and direction only: not another "
          "session's, not a handleWas, not a question, not a legacy month file), not recorded below next, unknown at it, "
          "not an ask",
          look == {"A1": "row", "A7": "already_closed", "A20": "already_closed", "A21": "not_recorded", "A22": "not_recorded",
                   "A23": "already_closed", "A24": "not_recorded", "A25": "not_recorded", "A59": "not_recorded",
                   "A60": "unknown", "Q3": "not_an_ask"}, look)
    check("archive_lookup: how and turn from the archived line", X.archive_lookup(S3, "A20") == {
        "h": "A20", "how": "agent", "turn": 2, "at": now - 20 * day, "text": "Archived A20"}, X.archive_lookup(S3, "A20"))
    # The bounds: the newest ARCHIVE_LOOK_FILES files, and no more than ARCHIVE_LOOK_BYTES.
    bd = os.path.join(DATA, "archive", "bounds-session")
    os.makedirs(bd, exist_ok=True)
    for i in range(X.ARCHIVE_LOOK_FILES + 2):
        with open(os.path.join(bd, f"items-{1795000000000 + i}-b{i:05d}.jsonl"), "w") as f:
            f.write(line(f"A{100 + i}", sid="bounds-session") + "\n")
    check(f"archive_lookup reads the newest {X.ARCHIVE_LOOK_FILES} files only",
          X.archive_lookup("bounds-session", f"A{100 + X.ARCHIVE_LOOK_FILES + 1}") is not None
          and X.archive_lookup("bounds-session", "A102") is not None and X.archive_lookup("bounds-session", "A101") is None)
    with open(os.path.join(bd, f"items-{1796000000000}-zzzzzz.jsonl"), "w") as f:
        f.write(line("A999", sid="bounds-session") + "\n" + ("x" * (X.ARCHIVE_LOOK_BYTES + 10)) + "\n")
    check("...and stops before a file that would pass ARCHIVE_LOOK_BYTES", X.archive_lookup("bounds-session", "A999") is None
          and X.archive_lookup("bounds-session", "A120") is None)
    shutil.rmtree(bd)

    take_events()
    c = Client(wait_ms=300)
    c.init()
    set_map("t99", S3, 6, prompt_id="p6")
    r = c.call("resolve_asks", {"handles": ["A1", "A7", "A8", "A9", "A20", "A21", "A24", "A59", "A60", "Q3", "x"]})
    sc, tx = r.get("structuredContent") or {}, text(r)
    evs = take_events()
    check("resolve_asks (5.3): a result per handle: resolved, already_closed with how and turn (the agent's, an answer, a "
          "lapse, the archive's), not_recorded below next, unknown at it, not_an_ask",
          sc.get("results") == [
              {"handle": "A1", "result": "resolved"},
              {"handle": "A7", "result": "already_closed", "how": "agent", "turn": 4},
              {"handle": "A8", "result": "already_closed", "how": "answer", "turn": 5},
              {"handle": "A9", "result": "already_closed", "how": "lapsed", "turn": 5},
              {"handle": "A20", "result": "already_closed", "how": "agent", "turn": 2},
              {"handle": "A21", "result": "not_recorded"}, {"handle": "A24", "result": "not_recorded"},
              {"handle": "A59", "result": "not_recorded"}, {"handle": "A60", "result": "unknown"},
              {"handle": "Q3", "result": "not_an_ask"}, {"handle": "X", "result": "not_an_ask"}]
          and sc.get("resolved") == ["A1"] and sc.get("already_closed") == ["A7", "A8", "A9", "A20"]
          and sc.get("not_recorded") == ["A21", "A24", "A59"] and sc.get("unknown") == ["A60"] and sc.get("not_asks") == ["Q3", "X"]
          and len(evs) == 1 and evs[0].get("item") == "rq_ra1", [sc, evs])
    check("resolve_asks' text, in R7's words",
          "Already closed: A7 (closed by the agent at turn 4), A8 (answered at turn 5), A9 (not confirmed, lapsed at turn 5), "
          "A20 (closed by the agent at turn 2)." in tx
          and "Not recorded: A21 (issued once, no longer recorded), A24 (issued once, no longer recorded), A59 (issued once, "
              "no longer recorded)." in tx
          and "Unknown: A60 (never issued)." in tx and "Not an ask: Q3, X." in tx, tx)
    check("resolve_asks: totals and turn_declared (the session's, as they stand)",
          sc.get("totals") == {"counted": 2, "blocking": 1, "unconfirmed": 1} and sc.get("turn_declared") == []
          and isinstance(sc.get("warnings"), list)
          and sc.get("notes") == ["Q3 is a parked question, not an ask; resolve_asks closes asks only"], sc)
    resolve_example[0] = sc

    r = c.call("open_asks")
    sc, tx = r.get("structuredContent") or {}, text(r)
    check("open_asks (5.4): counted first (blocking, then the newer), then answered, deferred, suggestions; each row's "
          "state; the candidate apart; closed of 7 days with how, newest first",
          [(x["handle"], x["state"], x["counted"]) for x in sc.get("open", [])] == [
              ("A1", "open", True), ("A2", "open", True), ("A3", "answered", False), ("A4", "deferred", False),
              ("A5", "suggestion", False)]
          and [x["handle"] for x in sc.get("unconfirmed", [])] == ["A6"]
          and sc.get("closed") == [{"handle": "A7", "how": "agent", "turn": 4, "text": "Rotate the token"},
                                   {"handle": "A8", "how": "answer", "turn": 5, "text": "Name the bucket"},
                                   {"handle": "A9", "how": "lapsed", "turn": 5, "text": "Check the staging page"}]
          and sc.get("dismissed") == []
          and sc.get("totals") == {"counted": 2, "blocking": 1, "suggestions": 1, "answered": 1, "deferred": 1,
                                   "unconfirmed": 1, "listed": 5, "omitted": 0}, sc)
    check("open_asks' text: the closed in R7's words", "- A8 answered at turn 5: Name the bucket" in tx
          and "- A9 not confirmed, lapsed at turn 5: Check the staging page" in tx and "A10" not in tx, tx)

    r = c.call("declare_asks", {"items": [
        {"repeat_of": "A20", "level": "needed", "kind": "do", "text": "Archive the old invoices again"},
        {"repeat_of": "A59", "level": "needed", "kind": "do", "text": "Something issued once"},
        {"repeat_of": "A60", "level": "needed", "kind": "do", "text": "Something never issued"},
        {"level": "blocking", "kind": "provide", "text": "send the sandbox key."},
        {"repeat_of": "A6", "level": "needed", "kind": "do", "text": "Run the export and paste the count"},
        {"repeat_of": "A3", "level": "needed", "kind": "decide", "text": "Choose the invoice font"},
        {"repeat_of": "A7", "level": "blocking", "kind": "do", "text": "Rotate the token again"},
        {"level": "needed", "kind": "do", "text": "A fresh one"}]})
    sc, tx = r.get("structuredContent") or {}, text(r)
    got = [(x["item"], x["effect"], x.get("repeat_of"), x.get("closed"), x.get("repeat_result")) for x in sc.get("items", [])]
    check("declare_asks (5.2): each item's effect: raised_again (the archive's A20, the agent's A7, with closed {how, "
          "turn}), new with repeat_result (not_recorded, unknown), revised (by its text), confirmed, reopened, new",
          got == [(1, "raised_again", "A20", {"how": "agent", "turn": 2}, None), (2, "new", None, None, "not_recorded"),
                  (3, "new", None, None, "unknown"), (4, "revised", "A2", None, None), (5, "confirmed", "A6", None, None),
                  (6, "reopened", "A3", None, None), (7, "raised_again", "A7", {"how": "agent", "turn": 4}, None),
                  (8, "new", None, None, None)], got)
    check("declare_asks: state and counted per row (pending: no writer), pointer_counts the pointer's, do_next, totals, "
          "warnings (handles pending), the quote-free notes",
          all(x["state"] == "pending" and x["counted"] is True for x in sc.get("items", []))
          and sc.get("pointer") == "ledgr: 8 items for you, 2 blocking" and sc.get("pointer_counts") == {"items": 8, "blocking": 2}
          and sc.get("do_next") == "End your reply with the pointer line; do not list these items in prose or in a ledgr-asks block."
          and sc.get("totals") == {"counted": 2, "blocking": 1, "unconfirmed": 1}
          and [w["code"] for w in sc.get("warnings", [])] == ["handles_pending"]
          # Asks.md 15: eight open asks in the turn, so the one note is the turn's hint.
          and sc.get("notes") == [MCP.MANY_ASKS_NOTE.format(n=8)] and sc.get("turn_hints") == ["many_asks"], sc)
    check("declare_asks' text: each effect in words", "[raises A20 again (closed by the agent at turn 2): a new item]" in tx
          and "[repeat_of names no recorded ask (issued once, no longer recorded): recorded as new]" in tx
          and "[repeat_of names no recorded ask (never issued): recorded as new]" in tx
          and "[confirms unconfirmed A6: now declared, under the same handle]" in tx and "[re-opens answered A3]" in tx, tx)
    ev = (take_events() or [{}])[0]
    check("...the event: repeat_of the archived handle kept (the store links it), none for the unknown ones",
          [a.get("repeat_of_handle") for a in ev.get("asks", [])] == ["A20", None, None, "A2", "A6", "A3", "A7", None], ev.get("asks"))
    r = c.call("declare_asks", {"items": [{"level": "needed", "kind": "do", "text": "A fresh one", "summary": "Again, reworded."}]})
    sc = r.get("structuredContent") or {}
    check("a second call with the text of an item this turn declared: effect same_turn", [x["effect"] for x in sc.get("items", [])]
          == ["same_turn"], sc.get("items"))
    take_events()
    cfg_p = os.path.join(DATA, "config.json")
    cfg_was = open(cfg_p, "rb").read() if os.path.exists(cfg_p) else None
    wjson(cfg_p, {"asks": {"handoff": "both"}})
    r = c.call("declare_asks", {"items": [{"level": "needed", "kind": "do", "text": "Another one"}]})
    check("asks.handoff both: do_next says to list the items as usual", (r.get("structuredContent") or {}).get("do_next")
          == "List these items in your reply as usual and end it with the pointer line.", r.get("structuredContent"))
    if cfg_was is None:
        os.unlink(cfg_p)
    else:
        with open(cfg_p, "wb") as f:
            f.write(cfg_was)
    take_events()
    set_map("t99", S3, 7, prompt_id="p7")
    r = c.call("declare_asks", {"items": [{"level": "needed", "kind": "do", "text": "Consider a digest", "repeat_of": "A5"}]})
    sc = r.get("structuredContent") or {}
    take_events()
    set_map("t99", S3, 8, prompt_id="p8")
    r = c.call("declare_asks", {"items": []})
    sc = r.get("structuredContent") or {}
    check("nothing declared in the turn: no pointer, pointer_counts zero, do_next says to end without one",
          sc.get("pointer") is None and sc.get("pointer_counts") == {"items": 0, "blocking": 0}
          and sc.get("do_next") == "Nothing this turn counts as needing the user: end your reply without a pointer line."
          and text(r).splitlines()[-1] == sc["do_next"], [sc, text(r)])
    r = c.call("declare_asks", {"items": [{"level": "needed", "kind": "do", "text": "No summary"}]}, raw=True)
    sc = r.get("structuredContent") or {}
    check("a refused call keeps its fields and adds explain and do_next (5.2)",
          sc.get("explain") == ("A summary says exactly what you need from the user and in what form, so they can act on it "
                                "without rereading your reply. It also says what you have already done or ruled out, what you "
                                "will do with each possible answer, the answer you recommend and why, and anything that "
                                "cannot be undone.")
          and sc.get("do_next") == "Call declare_asks again with a summary on every item." and sc.get("missing_summary") == [1]
          and sc.get("warnings") == [], sc)
    # MAX_LIST: 45 suggestions and 2 counted asks; the counted ones are never the ones left out.
    many = [ask(f"A{200 + i}", f"Suggestion {i}", level="optional", turn=3) for i in range(45)] + \
        [ask("A300", "Counted one", level="needed", turn=1), ask("A301", "Counted two", level="blocking", turn=1)]
    wjson(snap_path, {"v": 1, "updatedAt": now, "items": many, "cold": {}, "asks": {S3: {"next": 302, "closed": []}}})
    r = c.call("open_asks")
    sc = r.get("structuredContent") or {}
    hs = [x["handle"] for x in sc.get("open", [])]
    check("open_asks: at most 40 rows, the counted first (blocking first) and never left out; totals.omitted",
          len(hs) == 40 and hs[:2] == ["A301", "A300"] and sc.get("totals", {}).get("omitted") == 7
          and sc.get("totals", {}).get("listed") == 40 and "- and 7 more" in text(r), [hs[:3], sc.get("totals")])
    # Asks.md 3.5, 4.2, 5.4 (commit 7): the snapshot's own verdict and threshold are read, not recomputed; an item
    # without them (an older writer's snapshot, a cold file's item) gets the same rule computed.
    check("verdict: what snapshot.json wrote is read", X.verdict({"direction": "agent_to_human", "status": "open", "level": "needed",
                                                                  "state": "suggestion", "counted": False}, "optional")
          == {"state": "suggestion", "counted": False, "level": "needed"})
    check("verdict: computed for an item without it", X.verdict({"direction": "agent_to_human", "status": "open", "level": "needed"}, "blocking")
          == {"state": "suggestion", "counted": False, "level": "needed"}
          and X.verdict({"direction": "agent_to_human", "status": "open", "level": "needed", "promoted": True}, "blocking")["counted"] is True
          and X.verdict({"direction": "human_to_agent", "status": "open"}, "blocking") == {"state": "open", "counted": True, "level": None})
    judged = [dict(ask("A1", "Send the key"), state="suggestion", counted=False),
              dict(ask("A2", "Pick the region", level="blocking"), state="open", counted=True),
              dict(ask("A3", "Promoted one", promoted=True), state="open", counted=True)]
    wjson(snap_path, {"v": 1, "updatedAt": now, "threshold": "blocking", "items": judged, "cold": {}, "asks": {S3: {"next": 4, "closed": []}}})
    r = c.call("open_asks")
    sc = r.get("structuredContent") or {}
    check("open_asks on a snapshot the writer judged at blocking (config.json says nothing): its threshold, each row's state, "
          "counted and level as written, totals the chip's (counted 2, blocking 1)",
          sc.get("threshold") == "blocking"
          and [(x["handle"], x["state"], x["counted"], x["level"]) for x in sc.get("open", [])]
          == [("A2", "open", True, "blocking"), ("A3", "open", True, "needed"), ("A1", "suggestion", False, "needed")]
          and sc.get("totals", {}).get("counted") == 2 and sc.get("totals", {}).get("blocking") == 1, sc)
    r = c.call("declare_asks", {"items": [{"level": "needed", "kind": "do", "text": "Below the snapshot's threshold"}]})
    sc = r.get("structuredContent") or {}
    check("declare_asks reads the same threshold: a needed item at blocking is a suggestion (pending, not counted), no pointer",
          sc.get("threshold") == "blocking" and sc.get("items", [{}])[0].get("suggestion") is True
          and sc.get("items", [{}])[0].get("counted") is False and sc.get("pointer") is None
          and sc.get("totals") == {"counted": 2, "blocking": 1, "unconfirmed": 0}, sc)
    take_events()
    c.close()
    take_events()
    shutil.rmtree(os.path.join(DATA, "archive", X.safe_name(S3)), ignore_errors=True)
    if saved is None:
        os.unlink(snap_path)
    else:
        wjson(snap_path, saved)


def below_setting_section():
    """Asks.md 13: config.json extract.belowThreshold. With "drop", nothing new below the threshold is recorded: a
    declare_asks item below it that would make a new ask (new, raised_again) or confirm an unconfirmed one is not
    spooled and not written to the turn file, and is said in `items` (handle null, effect below_setting, counted
    false), `below_setting` and do_next; one that revises a recorded ask is applied. A block's items below it are
    dropped at Stop; so is a model candidate (drop_recorded). With "fold" (the default) nothing changes but the two
    fields every result carries. The accessors in ledgr_config."""
    import ledgr_config as K
    import ledgr_extract as X
    print("== below the threshold: a setting (Asks.md 13)")
    snap_path, cfg_path = os.path.join(DATA, "snapshot.json"), os.path.join(DATA, "config.json")
    saved, saved_cfg = rjson(snap_path), rjson(cfg_path)
    now = int(time.time() * 1000)
    S4 = "55555555-6666-7777-8888-999999999999"
    BELOW = ("The user's setting keeps only blocking asks in ledgr: say each item listed in below_setting in one line "
             "of prose, and do not call it an ask.")

    # The accessors: exactly "drop" is drop; the threshold as store.js thresholdOf reads it.
    bt = [K.below_threshold(c) for c in ({"extract": {"belowThreshold": "drop"}}, {"extract": {"belowThreshold": "fold"}},
                                         {"extract": {"belowThreshold": "DROP"}}, {"extract": {"belowThreshold": None}},
                                         {"extract": {}}, {}, None, {"extract": "drop"})]
    check("below_threshold: exactly \"drop\" is drop; fold, another spelling, null, a missing key or no extract is fold",
          bt == ["drop", "fold", "fold", "fold", "fold", "fold", "fold", "fold"], bt)
    th = [K.threshold(c) for c in ({"extract": {"threshold": " Blocking "}}, {"extract": {"threshold": "optional"}},
                                   {"extract": {"threshold": "urgent"}}, {}, None)]
    check("threshold: trimmed, any case; anything else needed (store.js thresholdOf)",
          th == ["blocking", "optional", "needed", "needed", "needed"], th)
    check("below: needed below blocking, blocking not, needed not below needed, optional below needed",
          K.below("needed", "blocking") and not K.below("blocking", "blocking") and not K.below("needed", "needed")
          and K.below("optional", "needed") and not K.below("blocking", "nonsense"))
    bo = [K.blocking_only(c) for c in ({"extract": {"belowThreshold": "drop", "threshold": "blocking"}},
                                       {"extract": {"belowThreshold": "drop", "threshold": "needed"}},
                                       {"extract": {"belowThreshold": "fold", "threshold": "blocking"}}, {})]
    check("blocking_only: drop with the threshold blocking, nothing else", bo == [True, False, False, False], bo)
    check("the defaults written into a new config.json do not carry belowThreshold (a missing key is fold)",
          "belowThreshold" not in K.DEFAULT_CONFIG["extract"] and K.below_threshold(K.defaults()) == "fold")

    # The extractor's drops (Asks.md 13, 4.2): below setting right after optional, only with drop.
    cands = [{"text": "Offer one", "level": "optional"}, {"text": "Check the menu page", "level": "needed"},
             {"text": "Approve the bill", "level": "blocking"}]
    rec = {"rows": [], "closed": [], "next": 1, "threshold": "needed", "cold": None}
    kept, dropped = X.drop_recorded(cands, "", rec, now, hold="blocking")
    check("drop_recorded holding at blocking: optional first, then the needed one \"below setting\"; the blocking one kept "
          "(the hold is config.json's threshold, not the snapshot's needed in rec)",
          [a["text"] for a in kept] == ["Approve the bill"]
          and dropped == [{"text": "Offer one", "reason": "optional"}, {"text": "Check the menu page", "reason": "below setting"}], dropped)
    kept, dropped = X.drop_recorded(cands, "", rec, now)
    check("drop_recorded without the setting (fold): the needed one kept, as before",
          [a["text"] for a in kept] == ["Check the menu page", "Approve the bill"] and dropped == [{"text": "Offer one", "reason": "optional"}])
    check("hold_threshold: config.json's threshold with drop, None with fold",
          X.hold_threshold({"extract": {"belowThreshold": "drop", "threshold": "blocking"}}) == "blocking"
          and X.hold_threshold({"extract": {"belowThreshold": "drop"}}) == "needed"
          and X.hold_threshold({"extract": {"threshold": "blocking"}}) is None)

    # A block at Stop (extract(), no turn file): its items below config.json's threshold are dropped with drop.
    blk = ("Wired the signup.\n\n```ledgr-asks\n- blocking · provide · Send the sender address for the newsletter\n"
           "- needed · review · Read the welcome email on staging\n```\n")
    only_needed = "Wired the signup.\n\n```ledgr-asks\n- needed · review · Read the welcome email on staging\n```\n"
    sp = os.path.join(ROOT, "below-snapshot.json")
    wjson(sp, {"v": 1, "threshold": "blocking", "items": []})
    drop_cfg = {"extract": {"mode": "block-first", "belowThreshold": "drop", "threshold": "blocking"}}
    r = X.extract(blk, drop_cfg, {}, S4, snapshot_path=sp, turn=None)
    check("a block with drop at blocking: source block, the blocking item alone, the needed one in dropped (below setting)",
          r["source"] == "block" and [a["text"] for a in r["asks"]] == ["Send the sender address for the newsletter"]
          and r.get("dropped") == [{"text": "Read the welcome email on staging", "reason": "below setting"}], r)
    r = X.extract(only_needed, drop_cfg, {}, S4, snapshot_path=sp, turn=None)
    check("a block whose every item is below: source skip, gate block, no asks, the drop said",
          r["source"] == "skip" and r.get("gate") == "block" and r["asks"] == []
          and r.get("dropped") == [{"text": "Read the welcome email on staging", "reason": "below setting"}], r)
    r = X.extract(blk, {"extract": {"mode": "block-first", "threshold": "blocking"}}, {}, S4, snapshot_path=sp, turn=None)
    check("a block with fold (the default): both items, no dropped key (as before)",
          r["source"] == "block" and len(r["asks"]) == 2 and "dropped" not in r, r)
    # The hold reads config.json's threshold, never the snapshot's, which lags a change while the writer is behind.
    r = X.extract(blk, dict(drop_cfg, extract=dict(drop_cfg["extract"], threshold="needed")), {}, S4, snapshot_path=sp, turn=None)
    check("a block, config.json at needed, the snapshot still at blocking: a needed item kept", r["source"] == "block"
          and len(r["asks"]) == 2 and "dropped" not in r, r)
    wjson(sp, {"v": 1, "threshold": "needed", "items": []})
    r = X.extract(blk, drop_cfg, {}, S4, snapshot_path=sp, turn=None)
    check("...config.json at blocking, the snapshot still at needed: the needed item dropped", r["source"] == "block"
          and len(r["asks"]) == 1 and r.get("dropped") == [{"text": "Read the welcome email on staging", "reason": "below setting"}], r)

    # A block item below the hold that revises a recorded ask (its text, of one neither closed nor unconfirmed) is not
    # dropped: the tool's revise exemption (Asks.md 13.2).
    def rec_ask(status, **kw):
        return dict({"id": "rq_bw", "handle": "A30", "direction": "agent_to_human", "text": "Read the welcome email on staging",
                     "status": status, "level": "needed", "kind": "review", "origin": "tool",
                     "anchor": {"sessionId": S4, "turn": 2, "hash": "w"}, "sessionId": S4, "createdTurn": 2,
                     "createdAt": now - 3600e3, "updatedAt": now - 3600e3}, **kw)
    kept_by = {}
    for st, kw in (("open", {}), ("answered", {"answer": "later"}), ("deferred", {}),
                   ("unconfirmed", {"levelHint": "needed", "origin": "extract_model"}),
                   ("dismissed", {"resolvedAt": now - 600e3}), ("resolved", {"resolvedAt": now - 600e3})):
        wjson(sp, {"v": 1, "threshold": "blocking", "items": [rec_ask(st, **kw)]})
        r = X.extract(blk, drop_cfg, {}, S4, snapshot_path=sp, turn=None)
        kept_by[st] = [a["text"] for a in r["asks"]] == ["Send the sender address for the newsletter", "Read the welcome email on staging"] \
            and "dropped" not in r
    check("a block's needed item with the text of a recorded ask: kept when that ask is open, answered or deferred; dropped "
          "when it is unconfirmed (a confirm, as the tool holds it) or closed",
          kept_by == {"open": True, "answered": True, "deferred": True, "unconfirmed": False, "dismissed": False, "resolved": False},
          kept_by)
    os.unlink(sp)

    # The server: threshold blocking, drop.
    take_events()
    wjson(cfg_path, {"extract": {"threshold": "blocking", "belowThreshold": "drop"}})
    cand = {"id": "rq_b20", "handle": "A20", "direction": "agent_to_human", "text": "Approve the allergen labels",
            "status": "unconfirmed", "levelHint": "blocking", "origin": "extract_model", "kind": "review",
            "anchor": {"sessionId": S4, "turn": 1, "hash": "x"}, "sessionId": S4, "createdTurn": 1,
            "createdAt": now - 3600e3, "updatedAt": now - 3600e3, "unconfirmedAt": now - 3600e3}
    opn = {"id": "rq_b21", "handle": "A21", "direction": "agent_to_human", "text": "Choose the ratings layout",
           "status": "open", "level": "blocking", "origin": "tool", "kind": "decide",
           "anchor": {"sessionId": S4, "turn": 1, "hash": "y"}, "sessionId": S4, "createdTurn": 1,
           "createdAt": now - 3600e3, "updatedAt": now - 3600e3}
    wjson(snap_path, FakeWriter.judge({"v": 1, "updatedAt": now, "items": [cand, opn], "cold": {},
                                       "asks": {S4: {"next": 22, "closed": [
                                           {"h": "A19", "how": "person", "turn": 1, "at": now - 3600e3, "text": "Pick the font"}]}}}))
    class Recording(FakeWriter):
        """The fake writer, keeping each asks event it applied (it unlinks the spool file, so take_events misses it)."""
        def __init__(self):
            super().__init__()
            self.seen = []

        def apply(self, ev):
            self.seen.append(ev)
            super().apply(ev)

    fw = Recording()
    fw.start()
    mark = [0]

    def take_applied():
        """The asks events the fake writer applied since the last call, and any still in the spool."""
        out = fw.seen[mark[0]:]
        mark[0] = len(fw.seen)
        return out + [ev for ev in take_events() if ev.get("type") == "asks"]

    c = Client(wait_ms=3000)
    c.init()
    pay = {"level": "blocking", "kind": "decide", "text": "Choose the payment provider", "options": ["north", "south"],
           "summary": "Pick one; checkout waits on it."}
    copy = {"level": "needed", "kind": "review", "text": "Review the recipe card footer", "summary": "Read it on staging."}
    set_map("t99", S4, 2)
    r = c.call("declare_asks", {"items": [pay, copy]})
    sc, tx = r.get("structuredContent") or {}, text(r)
    evs = take_applied()
    tf = rjson(os.path.join(DATA, "mcp", S4, "2.json"), {})
    below_example[0] = sc
    check("drop: a blocking and a needed item: one event with the blocking ask alone; the turn file holds it alone",
          len(evs) == 1 and [a["text"] for a in evs[0].get("asks", [])] == ["Choose the payment provider"]
          and [e.get("text") for e in tf.get("asks", [])] == ["Choose the payment provider"] and tf.get("calls") == 1, [evs, tf])
    it2 = (sc.get("items") or [{}, {}])[1:2] or [{}]
    check("...the needed item in items: handle null, effect below_setting, counted false (state below_setting, not a "
          "suggestion); handles aligned with items",
          not r.get("isError") and sc.get("ok") is True and len(sc.get("items") or []) == 2
          and sc["items"][0].get("effect") == "new" and sc["items"][0].get("counted") is True
          and it2[0] == {"item": 2, "handle": None, "level": "needed", "kind": "review", "text": "Review the recipe card footer",
                         "state": "below_setting", "counted": False, "suggestion": False, "effect": "below_setting"}
          and len(sc.get("handles") or []) == 2 and sc["handles"][1] is None and sc["handles"][0], sc)
    check("...below_setting names it, setting says blocking and drop, turn_declared and the pointer count one",
          sc.get("below_setting") == [{"item": 2, "level": "needed", "kind": "review", "text": "Review the recipe card footer"}]
          and sc.get("setting") == {"threshold": "blocking", "below": "drop"}
          and [x.get("text") for x in sc.get("turn_declared", [])] == ["Choose the payment provider"]
          and sc.get("pointer") == "ledgr: 1 item for you, 1 blocking" and sc.get("pointer_counts") == {"items": 1, "blocking": 1}, sc)
    check("...do_next begins with the setting's sentence, then the one it would otherwise be",
          sc.get("do_next") == BELOW + " " + MCP.DO_NEXT["ledgr"], sc.get("do_next"))
    check("...the text: one recorded, the item kept out under its own line, the do_next and the pointer last",
          "ledgr recorded 1 item for the user" in tx and "Not recorded, below the user's setting (ledgr keeps only blocking asks):" in tx
          and "- item 2 needed/review: Review the recipe card footer" in tx and BELOW in tx
          and tx.splitlines()[-1] == "ledgr: 1 item for you, 1 blocking", tx)
    # A call whose every item is below: nothing spooled, no pointer (nothing else declared this turn), not an error.
    set_map("t99", S4, 3)
    r = c.call("declare_asks", {"items": [copy]})
    sc, tx = r.get("structuredContent") or {}, text(r)
    evs = take_applied()
    tf = rjson(os.path.join(DATA, "mcp", S4, "3.json"), {})
    check("drop: a call whose every item is below: no event, the turn file only marked (no asks, calls 0), no pointer, "
          "ok and not an error, call 0",
          evs == [] and tf.get("asks") == [] and tf.get("calls") == 0 and (tf.get("tools") or {}).get("declare_asks") == 1
          and sc.get("pointer") is None and sc.get("ok") is True and not r.get("isError") and sc.get("call") == 0
          and sc.get("event_id") is None and sc.get("turn_declared") == [] and sc.get("handles") == [None], [evs, tf, sc])
    check("...do_next: the setting's sentence, then: nothing counts, no pointer line; the text says nothing was recorded",
          sc.get("do_next") == BELOW + " " + MCP.DO_NEXT["none"] and tx.startswith("ledgr recorded nothing.")
          and not tx.splitlines()[-1].startswith("ledgr: "), [sc.get("do_next"), tx])
    # ...in a turn whose earlier call declared a counted item: that item's pointer stands, as for an empty call.
    set_map("t99", S4, 4)
    c.call("declare_asks", {"items": [dict(pay, text="Choose the shipping carrier")]})
    take_applied()
    r = c.call("declare_asks", {"items": [copy]})
    sc = r.get("structuredContent") or {}
    check("drop: an all-below call after a counted one in the same turn: no event, the turn's pointer (the earlier item's) "
          "and do_next with the setting's sentence first",
          take_applied() == [] and sc.get("pointer") == "ledgr: 1 item for you, 1 blocking"
          and [x.get("text") for x in sc.get("turn_declared", [])] == ["Choose the shipping carrier"]
          and sc.get("do_next") == BELOW + " " + MCP.DO_NEXT["ledgr"] and sc.get("earlier_items_stand") is True, sc)
    # Confirming a candidate, raising a closed ask again: below, not recorded. Revising an open ask: applied.
    set_map("t99", S4, 5)
    r = c.call("declare_asks", {"items": [{"repeat_of": "A20", "level": "needed", "kind": "review",
                                           "text": "Look over the allergen labels", "summary": "When convenient."},
                                          {"repeat_of": "A19", "level": "needed", "kind": "decide", "text": "Pick the font again",
                                           "summary": "Serif or sans."},
                                          {"repeat_of": "A21", "level": "needed", "kind": "decide", "text": "Choose the ratings layout",
                                           "summary": "Grid or list; the pages are built with the list."}]})
    sc = r.get("structuredContent") or {}
    evs = take_applied()
    a20 = next((it for it in rjson(snap_path, {}).get("items", []) if it.get("handle") == "A20"), {})
    a21 = next((it for it in rjson(snap_path, {}).get("items", []) if it.get("handle") == "A21"), {})
    check("drop: a candidate confirmed and a closed ask raised again, both below: not recorded (below_setting, items 1 and 2, "
          "each with what it named); the candidate left as it was, still listed unconfirmed",
          [x["item"] for x in sc.get("below_setting", [])] == [1, 2]
          and [(x.get("effect"), x.get("repeat_of"), x.get("handle")) for x in sc.get("items", [])[:2]]
          == [("below_setting", "A20", None), ("below_setting", "A19", None)]
          and a20.get("status") == "unconfirmed" and a20.get("text") == "Approve the allergen labels"
          and [x["handle"] for x in sc.get("unconfirmed", [])] == ["A20"], [sc, a20])
    check("drop: an open blocking ask revised to needed (repeat_of A21): applied as declared, effect revised, the same "
          "handle, now a suggestion; one event with it alone",
          len(evs) == 1 and [a["text"] for a in evs[0]["asks"]] == ["Choose the ratings layout"]
          and evs[0]["asks"][0]["level"] == "needed" and evs[0]["asks"][0].get("repeat_of_handle") == "A21"
          and (sc.get("items") or [{}, {}, {}])[2].get("effect") == "revised" and sc["items"][2].get("handle") == "A21"
          and sc["items"][2].get("state") == "suggestion" and a21.get("level") == "needed", [evs, sc["items"], a21])
    # A handle with leading zeros names the plain one (the review of 7278ab8: "A04" was not_recorded though A4 existed).
    set_map("t99", S4, 7)
    r = c.call("declare_asks", {"items": [{"repeat_of": "A021", "level": "blocking", "kind": "decide",
                                           "text": "Choose the ratings layout", "summary": "Grid or list; I wait."}]})
    sc = r.get("structuredContent") or {}
    take_applied()
    check("declare_asks repeat_of \"A021\" names A21: effect revised, the same handle, repeat_of A21, no repeat_result",
          [(x.get("effect"), x.get("handle"), x.get("repeat_of"), x.get("repeat_result")) for x in sc.get("items", [])]
          == [("revised", "A21", "A21", None)], sc)
    r = c.call("resolve_asks", {"handles": ["A021"]})
    sc = r.get("structuredContent") or {}
    check("resolve_asks \"A021\" closes A21 (resolved, not not_recorded)",
          sc.get("resolved") == ["A21"] and sc.get("results") == [{"handle": "A21", "result": "resolved"}]
          and sc.get("not_recorded") == [], sc)
    check("norm_handle: brackets, spaces, case and a number's leading zeros",
          [MCP.norm_handle(x) for x in ("A04", "a004", "[A4]", " a 4 ", "A0", "A00", "A10")] == ["A4", "A4", "A4", "A4", "A0", "A0", "A10"])
    # A declare_asks refused for a missing summary carries the two fields too.
    r = c.call("declare_asks", {"items": [{"level": "needed", "kind": "do", "text": "No summary"}]}, raw=True)
    sc = r.get("structuredContent") or {}
    check("a refused call (no summary) carries below_setting [] and the setting as config.json says",
          r.get("isError") and sc.get("below_setting") == [] and sc.get("setting") == {"threshold": "blocking", "below": "drop"}, sc)
    # fold (the default): the same call as the first records both; the needed one a suggestion.
    wjson(cfg_path, {"extract": {"threshold": "blocking"}})
    set_map("t99", S4, 6)
    r = c.call("declare_asks", {"items": [dict(pay, text="Choose the tax display"), dict(copy, text="Review the tax footer")]})
    sc = r.get("structuredContent") or {}
    evs = take_applied()
    check("fold (no belowThreshold): both spooled, the needed one a suggestion, below_setting [], setting blocking and fold, "
          "do_next as before",
          len(evs) == 1 and len(evs[0]["asks"]) == 2 and sc.get("below_setting") == []
          and sc.get("setting") == {"threshold": "blocking", "below": "fold"}
          and [(x.get("effect"), x.get("suggestion")) for x in sc.get("items", [])] == [("new", False), ("new", True)]
          and sc.get("do_next") == MCP.DO_NEXT["ledgr"] and "Not recorded" not in text(r), [evs, sc])
    fw.stop = True
    fw.join(2)
    take_events()
    # The hold reads config.json's threshold as it is now, not the snapshot's: no writer runs here, so snapshot.json
    # keeps the threshold it was written at (the person changed it while the writer was behind).
    snap = rjson(snap_path, {})
    wjson(snap_path, dict(snap, threshold="blocking"))
    wjson(cfg_path, {"extract": {"threshold": "needed", "belowThreshold": "drop"}})
    set_map("t99", S4, 8)
    r = c.call("declare_asks", {"items": [dict(copy, text="Review the menu footer")]})
    sc = r.get("structuredContent") or {}
    evs = take_events()
    check("drop, config.json lowered to needed, the snapshot still at blocking: a needed item is recorded (one event), "
          "not held; setting says needed (the hold's), the result's threshold blocking (the verdict's)",
          len(evs) == 1 and [a["text"] for a in evs[0].get("asks", [])] == ["Review the menu footer"]
          and sc.get("below_setting") == [] and sc.get("setting") == {"threshold": "needed", "below": "drop"}
          and sc.get("threshold") == "blocking" and (sc.get("items") or [{}])[0].get("effect") == "new", [evs, sc])
    wjson(snap_path, dict(snap, threshold="needed"))
    wjson(cfg_path, {"extract": {"threshold": "blocking", "belowThreshold": "drop"}})
    set_map("t99", S4, 9)
    r = c.call("declare_asks", {"items": [dict(copy, text="Review the menu header")]})
    sc = r.get("structuredContent") or {}
    check("drop, config.json raised to blocking, the snapshot still at needed: a needed item is held, the setting's "
          "sentence names blocking",
          take_events() == [] and [x.get("item") for x in sc.get("below_setting", [])] == [1]
          and sc.get("setting") == {"threshold": "blocking", "below": "drop"}
          and (sc.get("do_next") or "").startswith(BELOW), sc)
    check("below-setting server exits 0", c.close() == 0)
    take_events()
    for p, v in ((snap_path, saved), (cfg_path, saved_cfg)):
        if v is None:
            if os.path.exists(p):
                os.unlink(p)
        else:
            wjson(p, v)


def plain_words_section():
    """Asks.md 14: an ask's text in plain words. declare_asks never refuses an item for its wording: it records it and
    nudges, `text_hints` on the item (present only when not empty) and one note per hint, with the way to revise it
    when the handle is known. leads_with_id: an id-like token among the text's first five words, unless it stands in
    brackets after a name; ends_with_colon; summary_leads_with_label: a bold or heading label, or an id among the
    summary's first five words. An item the user's setting kept out (below_setting) gets none."""
    print("== plain words (Asks.md 14)")
    snap_path, cfg_path = os.path.join(DATA, "snapshot.json"), os.path.join(DATA, "config.json")
    saved, saved_cfg = rjson(snap_path), rjson(cfg_path)
    S5 = "66666666-7777-8888-9999-aaaaaaaaaaaa"
    TH = MCP.text_hints
    codes = lambda t, s=None: [c for c, _ in TH(t, s)]

    # The library: what is id-like, and where.
    lead = {t: TH(t, None) for t in ("Confirm that WP-0102 can ship: it does more than was agreed",
                                     "Close MS-7 before the release", "Merge ABC-123 today", "Review #412 before Friday",
                                     "Review PR812 before Friday", "Revert 7bfba83 on main", "[WP-0102] Approve the sign-in change",
                                     "Approve WP-0102's scope change", "Approve `WP-0102` now")}
    check("leads_with_id: letters-hyphen-digits, # and digits, PR and digits, a commit's hex, an id in brackets that opens "
          "the line, a possessive or backticked id; the token said",
          [v[0] if v else None for v in lead.values()] == [
              ("leads_with_id", "WP-0102"), ("leads_with_id", "MS-7"), ("leads_with_id", "ABC-123"), ("leads_with_id", "#412"),
              ("leads_with_id", "PR812"), ("leads_with_id", "7bfba83"), ("leads_with_id", "WP-0102"),
              ("leads_with_id", "WP-0102"), ("leads_with_id", "WP-0102")], lead)
    plain = {t: codes(t) for t in ("Choose the payment provider for premium recipe subscriptions",
                                   "Approve the sign-in change (WP-0102)", "Approve the sign-in change (WP-0102, MS-7)",
                                   "Answer A7 and Q3 before the recipe import", "Upgrade the site to 2.1.296 before Friday",
                                   "Edit ledgr_mcp.py to add the recipe hint", "Choose 12 or 24 recipes per page",
                                   "Check the 1234567 rows the export wrote", "Revert the deadbeef change on main",
                                   "Approve the recipe search change now (WP-0102)", "Pick the font: serif or sans",
                                   "Switch the export to utf-8 now", "Sign the uploads with sha-256 today",
                                   "Move x-1 to the recipe footer")}
    check("no hint: a plain text, an id in brackets after the name, a ledgr handle, a version, a file name, an ordinary "
          "number, a word of hex letters alone, a colon inside the line, lower-case letters-hyphen-digits (utf-8, "
          "sha-256, x-1)", all(v == [] for v in plain.values()), plain)
    check("ends_with_colon: a text that ends with a colon, and only then",
          codes("Pick one of these:") == ["ends_with_colon"] and codes("Pick one of these: ") == ["ends_with_colon"]
          and codes("Pick one of these") == [], [codes("Pick one of these:"), codes("Pick one of these")])
    summ = {s: codes("Choose the payment provider", s) for s in (
        "**Decision needed:** pick one of the two providers", "**Decision needed**: pick one of the two providers",
        "# Payment provider\nPick one of the two providers", "WP-0102, MS-7 and #412: pick one of the two providers",
        "  ## Provider\nPick one")}
    check("summary_leads_with_label: **Label:**, **Label**:, a heading, an id among its first five words",
          all(v == ["summary_leads_with_label"] for v in summ.values()), summ)
    calm = {s: codes("Choose the payment provider", s) for s in (
        "Pick one of the two providers; I stopped before the checkout page (WP-0102).", "**Pick one** of the two providers.",
        "Pick one: **north** or **south**.", "", None)}
    check("no summary hint: the request first (an id in brackets later, bold words that are not a label), none at all",
          all(v == [] for v in calm.values()), calm)

    # The server, with a writer: every item recorded, the hints and notes on the hinted ones only.
    take_events()
    wjson(snap_path, {"v": 1, "items": []})
    wjson(cfg_path, {"extract": {"threshold": "needed"}, "asks": {"handoff": "ledgr"}})
    fw = FakeWriter()
    fw.start()
    c = Client(wait_ms=3000)
    c.init()
    set_map("t99", S5, 2)
    r = c.call("declare_asks", {"items": [
        {"level": "blocking", "kind": "confirm", "text": "Confirm that RC-0102 can ship: it does more than was agreed and touches the search index",
         "summary": "**RC-0102 2.3, RC-0103, M-7:** the search index change does more than was agreed. Say yes to merge it."},
        {"level": "needed", "kind": "review", "text": "Review the new recipe card layout on phones:",
         "summary": "Open any recipe on a phone and say whether the card reads right."},
        {"level": "needed", "kind": "decide", "text": "Choose the default serving size for new recipes",
         "summary": "## Serving size\nPick 2 or 4; new recipes start with it."},
        {"level": "needed", "kind": "confirm", "text": "Approve the recipe search index change (RC-0102)",
         "summary": "Approve or hold the merge of the recipe search index change (RC-0102); it does more than was agreed."},
        {"level": "needed", "kind": "provide", "text": "Send the 2.1.296 release notes A7 refers to",
         "summary": "Paste the release notes of the 2.1.296 build here; I add them to the changelog."}]})
    sc, tx = r.get("structuredContent") or {}, text(r)
    rows = sc.get("items") or []
    snap_texts = sorted(it.get("text") for it in rjson(snap_path, {}).get("items", []))
    check("declare_asks with hinted items: every item recorded (ok, not an error, five handles, five items in the snapshot), "
          "no refusal, no rejection",
          sc.get("ok") is True and not r.get("isError") and sc.get("handles") == ["A1", "A2", "A3", "A4", "A5"]
          and sc.get("rejected") == [] and len(snap_texts) == 5 and all(x.get("effect") == "new" for x in rows), [sc, snap_texts])
    check("...text_hints on the hinted items, in order; the key absent on a plain item (an id in brackets after the name, a "
          "handle and a version)",
          [x.get("text_hints") for x in rows] == [["leads_with_id", "summary_leads_with_label"], ["ends_with_colon"],
                                                  ["summary_leads_with_label"], None, None]
          and "text_hints" not in rows[3] and "text_hints" not in rows[4], rows)
    want = ["item 1: the text opens with an id (RC-0102). The list shows only the start of this line and the user may not know "
            "the id: say the thing in plain words first and put the id after it in brackets. Revise with repeat_of set to A1",
            "item 1: the summary opens with a label or an id. Begin it with the request itself. Revise with repeat_of set to A1",
            "item 2: the text ends with a colon, so its point is elsewhere. Put the request in the line itself. Revise with "
            "repeat_of set to A2",
            "item 3: the summary opens with a label or an id. Begin it with the request itself. Revise with repeat_of set to A3"]
    # (Five open asks in the turn: the turn's hint follows the items' notes, Asks.md 15.)
    check("...one note per hint, its fixed sentences and the handle to revise",
          sc.get("notes") == want + [MCP.MANY_ASKS_NOTE.format(n=5)], sc.get("notes"))
    check("...the rendered text says each note in full (Note: … .), the pointer last",
          all(f"Note: {n}." in tx for n in want) and tx.splitlines()[-1] == "ledgr: 5 items for you, 1 blocking", tx)
    declare_hint_example[0] = sc
    # The nudge followed: the same request, revised in plain words with the id in brackets after the name.
    r = c.call("declare_asks", {"items": [
        {"repeat_of": "A1", "level": "blocking", "kind": "confirm",
         "text": "Approve merging the recipe search index change (RC-0102), which does more than was agreed",
         "summary": "Approve or hold the merge of the recipe search index change (RC-0102, version 2): it does more than "
                    "was agreed and now also rebuilds the index."}]})
    sc = r.get("structuredContent") or {}
    # (The fake writer makes a new item for a repeat_of whose text differs; the store revises A1: the corpus's
    # text-id-revised-plain holds that.)
    check("revised in plain words, the id in brackets after the name: repeat_of A1 (same_turn), no text_hints, no item's note",
          [(x.get("repeat_of"), x.get("effect")) for x in sc.get("items", [])] == [("A1", "same_turn")]
          and "text_hints" not in (sc.get("items") or [{}])[0]
          and not any(n.startswith("item ") for n in sc.get("notes") or []), sc)
    fw.stop = True
    fw.join(2)
    take_events()
    # No writer: the handle is pending, so the note leaves out the way to revise it.
    set_map("t99", S5, 3)
    r = c.call("declare_asks", {"items": [{"level": "needed", "kind": "review", "text": "Review #412 before the recipe import",
                                           "summary": "Read the import change and say whether it may run tonight."}]})
    sc = r.get("structuredContent") or {}
    check("a pending handle: the hint and its note, without the last sentence",
          (sc.get("handles") or ["x"])[0] is None and (sc.get("items") or [{}])[0].get("text_hints") == ["leads_with_id"]
          and sc.get("notes") == ["item 1: the text opens with an id (#412). The list shows only the start of this line and "
                                  "the user may not know the id: say the thing in plain words first and put the id after it "
                                  "in brackets"], sc)
    take_events()
    # Kept out by the user's setting: no hint, no note.
    wjson(cfg_path, {"extract": {"threshold": "blocking", "belowThreshold": "drop"}})
    set_map("t99", S5, 4)
    r = c.call("declare_asks", {"items": [{"level": "needed", "kind": "review", "text": "Review RC-0046 before the recipe import:",
                                           "summary": "**RC-0046:** read it."}]})
    sc = r.get("structuredContent") or {}
    check("an item held back by the setting (below_setting): no text_hints, no note",
          [x.get("effect") for x in sc.get("items", [])] == ["below_setting"] and "text_hints" not in sc["items"][0]
          and sc.get("notes") == [] and take_events() == [], sc)
    check("plain-words server exits 0", c.close() == 0)
    take_events()
    for p, v in ((snap_path, saved), (cfg_path, saved_cfg)):
        if v is None:
            if os.path.exists(p):
                os.unlink(p)
        else:
            wjson(p, v)


def many_asks_section():
    """Asks.md 15: one ask per decision. When the turn's open declared asks after a declare_asks call (turn_declared)
    number more than MANY_ASKS (3), the result carries turn_hints ["many_asks"] (the key present only then) and one
    note. Never a refusal: every item is recorded. An item the setting kept out and a closed ask do not count."""
    print("== one ask per decision (Asks.md 15)")
    snap_path, cfg_path = os.path.join(DATA, "snapshot.json"), os.path.join(DATA, "config.json")
    saved, saved_cfg = rjson(snap_path), rjson(cfg_path)
    S6 = "77777777-8888-9999-aaaa-bbbbbbbbbbbb"
    NOTE4 = ("This turn holds 4 open asks. Where several belong to one decision, one job or one release, make them one ask "
             "with one line each in its checklist: revise one with repeat_of and withdraw the others with resolve_asks")
    check("MANY_ASKS is 3, and the note's words", MCP.MANY_ASKS == 3 and MCP.MANY_ASKS_NOTE.format(n=4) == NOTE4)

    def need(text_, level="needed", kind="provide"):
        return {"level": level, "kind": kind, "text": text_, "summary": f"{text_}: one line from you, and I go on."}

    four = [need("Send the payment provider's live key for the spring menu launch"),
            need("Send the support address for the spring menu launch emails"),
            need("Choose the launch date for the spring menu", kind="decide"),
            need("Approve the spring menu's banner text", kind="review")]
    take_events()
    wjson(snap_path, {"v": 1, "items": []})
    wjson(cfg_path, {"extract": {"threshold": "needed"}, "asks": {"handoff": "ledgr"}})
    fw = FakeWriter()
    fw.start()
    c = Client(wait_ms=3000)
    c.init()
    set_map("t99", S6, 2)
    r = c.call("declare_asks", {"items": four})
    sc, tx = r.get("structuredContent") or {}, text(r)
    check("four asks in one call: all recorded (four handles, ok, not an error), turn_hints many_asks, the one note",
          sc.get("ok") is True and not r.get("isError") and len([h for h in sc.get("handles") or [] if h]) == 4
          and len(sc.get("turn_declared") or []) == 4 and sc.get("turn_hints") == ["many_asks"] and sc.get("notes") == [NOTE4], sc)
    check("...the rendered text says it (Note: … .) and is render(name, structuredContent), the pointer last",
          f"Note: {NOTE4}." in tx and tx == MCP.render("declare_asks", sc)
          and tx.splitlines()[-1] == "ledgr: 4 items for you", tx)
    many_example[0] = sc
    set_map("t99", S6, 3)
    r = c.call("declare_asks", {"items": [dict(it, text=it["text"].replace("spring", "summer")) for it in four[:3]]})
    sc = r.get("structuredContent") or {}
    check("three asks in a turn: no turn_hints key, no note", len(sc.get("turn_declared") or []) == 3
          and "turn_hints" not in sc and sc.get("notes") == [], sc)
    set_map("t99", S6, 4)
    autumn = [dict(it, text=it["text"].replace("spring", "autumn")) for it in four]
    r1 = (c.call("declare_asks", {"items": autumn[:2]}).get("structuredContent") or {})
    r2 = (c.call("declare_asks", {"items": autumn[2:]}).get("structuredContent") or {})
    check("two calls of two in one turn: none on the first, turn_hints and the note on the second (it counts the turn)",
          "turn_hints" not in r1 and r1.get("notes") == [] and r2.get("turn_hints") == ["many_asks"]
          and r2.get("notes") == [NOTE4] and len(r2.get("turn_declared") or []) == 4, [r1, r2])
    # A closed ask does not count: one of the turn's four resolved, then an empty call reads the turn again.
    h0 = (r2.get("turn_declared") or [{}])[0].get("handle")
    c.call("resolve_asks", {"handles": [h0]})
    r = c.call("declare_asks", {"items": []})
    sc = r.get("structuredContent") or {}
    check("a closed ask does not count: three left open, no turn_hints", h0 and len(sc.get("turn_declared") or []) == 3
          and "turn_hints" not in sc and sc.get("notes") == [], [h0, sc])
    fw.stop = True
    fw.join(2)
    take_events()
    # Held back by the setting: three blocking recorded, a needed one kept out; three open asks, no hint.
    wjson(cfg_path, {"extract": {"threshold": "blocking", "belowThreshold": "drop"}, "asks": {"handoff": "ledgr"}})
    set_map("t99", S6, 5)
    winter = [dict(it, text=it["text"].replace("spring", "winter"), level="blocking") for it in four[:3]] + \
        [dict(four[3], text=four[3]["text"].replace("spring", "winter"))]
    r = c.call("declare_asks", {"items": winter})
    sc = r.get("structuredContent") or {}
    check("a held-back item (below_setting) does not count: three open asks, no turn_hints",
          [x.get("item") for x in sc.get("below_setting") or []] == [4] and len(sc.get("turn_declared") or []) == 3
          and "turn_hints" not in sc and sc.get("notes") == [], sc)
    check("many-asks server exits 0", c.close() == 0)
    take_events()
    for p_, v in ((snap_path, saved), (cfg_path, saved_cfg)):
        if v is None:
            if os.path.exists(p_):
                os.unlink(p_)
        else:
            wjson(p_, v)


def leads_to_section():
    """Asks.md 16: an option can say what it leads to. On declare_asks an option is its label or {label, leads_to};
    after the tool `options` stays the labels and `leads_to` travels beside them (as long as the labels, "" where an
    option has none, left out when none has one; one line, cut at MAX_LEADS_TO, never refused). A malformed option is
    dropped with a note, never the item or the call. The block and the extractor read labels alone (leads=False), and
    a declaration of labels alone is exactly what it was. The Stop's re-emit (tool_asks) carries leads_to through."""
    print("== an option's consequence (Asks.md 16)")
    import ledgr_extract as X
    OF = A.options_of
    S7 = "88888888-9999-aaaa-bbbb-cccccccccccc"
    lead1, lead2 = "Readers plan the week's shopping before Monday.", "Weekend cooks get it first."

    # The library.
    check("MAX_LEADS_TO is 120", A.MAX_LEADS_TO == 120)
    mixed = [{"label": " Sunday\nmorning ", "leads_to": lead1}, "Friday evening", {"label": "Hold it"},
             {"label": "Monday", "leads_to": "  one\n line\tonly  "}]
    check("options_of, leads: labels squashed, leads_to as long as the labels with \"\" where an option has none, a "
          "consequence squashed to one line, no problem",
          OF(mixed, True) == (["Sunday morning", "Friday evening", "Hold it", "Monday"], [lead1, "", "", "one line only"], []),
          OF(mixed, True))
    check("...labels alone (strings, or objects with no consequence): leads_to None, so nothing is added",
          OF(["a", {"label": "b"}, {"label": "c", "leads_to": "  "}], True) == (["a", "b", "c"], None, []))
    bad = [7, None, ["x"], {"leads_to": "orphan"}, {"label": "  "}, {"label": 3}, "", "   ", {"label": "ok", "leads_to": 5}, "fine"]
    check("...malformed options dropped, each said by its place as sent: neither a string nor an object, no label (a "
          "missing, blank or non-string label, a blank string); a leads_to that is not a string left out",
          OF(bad, True) == (["ok", "fine"], None, [
              "option 1 is neither a string nor an object, dropped", "option 2 is neither a string nor an object, dropped",
              "option 3 is neither a string nor an object, dropped", "option 4 has no label, dropped",
              "option 5 has no label, dropped", "option 6 has no label, dropped", "option 7 has no label, dropped",
              "option 8 has no label, dropped", "option 9's leads_to is not a string, left out"]), OF(bad, True))
    long_ = "x" * 119 + " tail of the line"
    check("...a consequence over 120 characters is cut (the trailing space too), said, never refused",
          OF([{"label": "a", "leads_to": long_}], True) == (["a"], ["x" * 119], ["option 1's leads_to cut at 120 characters"])
          and OF([{"label": "a", "leads_to": "y" * 120}], True) == (["a"], ["y" * 120], []), OF([{"label": "a", "leads_to": long_}], True))
    nine = [{"label": f"o{i}", "leads_to": f"l{i}"} for i in range(1, 10)]
    check("...the first MAX_OPTIONS (8) kept options, with their consequences", OF(nine, True) == (
        [f"o{i}" for i in range(1, 9)], [f"l{i}" for i in range(1, 9)], []))
    check("options_of without leads (a block, the extractor): strings alone, objects dropped silently, as before",
          OF(mixed, False) == (["Friday evening"], None, []) and OF(bad, False) == (["fine"], None, [])
          and OF("not a list", True) == ([], None, []) and OF(None, False) == ([], None, []))
    it_obj = {"text": "Choose the send day", "level": "blocking", "kind": "decide", "options": mixed, "recommended": "Friday evening"}
    v_block = A.validate([it_obj], "", "extract_block")[0]
    check("validate for a block or the extractor (leads off): no leads_to key, the labels only",
          "leads_to" not in v_block and v_block["options"] == ["Friday evening"] and v_block["recommended"] == "Friday evening", v_block)
    v_tool, notes_ = A.validate([it_obj], "", "tool", leads=True, notes=[]), []
    A.validate([dict(it_obj, options=bad)], "", "tool", leads=True, notes=notes_)
    check("validate for the tool (leads on): the labels as options, leads_to beside them, recommended names a label; "
          "options_of's problems go to notes",
          v_tool[0]["options"] == ["Sunday morning", "Friday evening", "Hold it", "Monday"]
          and v_tool[0]["leads_to"] == [lead1, "", "", "one line only"] and v_tool[0]["recommended"] == "Friday evening"
          and len(notes_) == 9, [v_tool, notes_])
    plain_it = {"text": "Choose the send day", "level": "needed", "kind": "decide", "options": ["Sunday", " Friday ", "", 4],
                "recommended": "Sunday", "summary": "Pick one.", "quote": "Pick the day."}
    check("labels alone: validate with leads on gives exactly what it gives with leads off (today's ask, no leads_to key)",
          A.validate([plain_it], "Pick the day.", "tool", leads=True) == A.validate([plain_it], "Pick the day.", "tool")
          and "leads_to" not in A.validate([plain_it], "Pick the day.", "tool", leads=True)[0])

    # The schema: an option is a string or {label, leads_to}; the rule in the field's description.
    c = Client()
    c.init()
    item = c.req("tools/list")["result"]["tools"][0]["inputSchema"]["properties"]["items"]["items"]
    op = item["properties"]["options"]
    check("declare_asks' options: a string or {label (required), leads_to}, at most 8; the description says it",
          op.get("maxItems") == 8 and op["items"]["anyOf"][0] == {"type": "string"}
          and op["items"]["anyOf"][1]["required"] == ["label"]
          and set(op["items"]["anyOf"][1]["properties"]) == {"label", "leads_to"}
          and op["items"]["anyOf"][1]["additionalProperties"] is False and "maxLength" not in op["items"]["anyOf"][1]["properties"]["leads_to"]
          and op["description"] == "Only when there is a choice. Each option is its label, or {label, leads_to} with one "
                                   "line on what choosing it leads to, so the summary need not say it."
          and item["properties"]["recommended"]["description"] == "The label of the option you recommend, if any.", op)

    # The server: the event, the turn file, the notes; a malformed option is never a refusal.
    take_events()
    set_map("t99", S7, 2, prompt_id="p2")
    r = c.call("declare_asks", {"items": [
        {"level": "blocking", "kind": "decide", "text": "Choose the day the weekly meal plan email goes out",
         "options": [{"label": "Sunday morning", "leads_to": lead1}, {"label": "Friday evening", "leads_to": lead2},
                     "Hold the email", 12, {"leads_to": "no label"}, {"label": "Monday", "leads_to": long_}],
         "recommended": "Sunday morning", "summary": "Pick the send day of the weekly meal plan email."},
        {"level": "needed", "kind": "decide", "text": "Choose the email's header photo", "options": ["Soup", "Salad"],
         "recommended": "Soup", "summary": "Pick the header photo."}]})
    sc, tx = r.get("structuredContent") or {}, text(r)
    evs = take_events()
    ea = (evs[0].get("asks") if len(evs) == 1 else None) or [{}, {}]
    check("object options: recorded (ok, not an error, two items, nothing rejected), the malformed ones said in notes",
          sc.get("ok") is True and not r.get("isError") and [x.get("item") for x in sc.get("items") or []] == [1, 2]
          and sc.get("rejected") == []
          and sc.get("notes") == ["item 1: option 4 is neither a string nor an object, dropped",
                                  "item 1: option 5 has no label, dropped", "item 1: option 6's leads_to cut at 120 characters"]
          and "Note: item 1: option 5 has no label, dropped." in tx, sc)
    check("...the event's ask: options the labels, leads_to beside them (\"\" for the plain one, the long one cut), "
          "recommended a label",
          ea[0].get("options") == ["Sunday morning", "Friday evening", "Hold the email", "Monday"]
          and ea[0].get("leads_to") == [lead1, lead2, "", "x" * 119] and ea[0].get("recommended") == "Sunday morning", ea[0])
    check("...the labels-only item in the same call: exactly today's ask (no leads_to key)",
          "leads_to" not in ea[1] and ea[1].get("options") == ["Soup", "Salad"] and ea[1].get("recommended") == "Soup"
          and set(ea[1]) == {"text", "kind", "level", "options", "recommended", "blocking", "quote", "repeat_of",
                             "repeat_of_handle", "hash", "origin", "summary", "quote_verified"}, ea[1])
    st = rjson(os.path.join(DATA, "mcp", S7, "2.json"), {})
    check("the turn file keeps each ask as the event sent it, leads_to included", strip_entries(st.get("asks")) == ea, st.get("asks"))
    out = X.tool_asks(st, S7, 2, "The email is built.")
    check("the Stop's re-emit (ledgr_extract.tool_asks) carries leads_to through, and none where the declaration had none",
          [a.get("options") for a in out] == [["Sunday morning", "Friday evening", "Hold the email", "Monday"], ["Soup", "Salad"]]
          and out[0].get("leads_to") == [lead1, lead2, "", "x" * 119] and "leads_to" not in out[1]
          and [a.get("recommended") for a in out] == ["Sunday morning", "Soup"], out)
    older = [{k: v for k, v in a.items() if k != "leads_to"} for a in st["asks"][:1]]
    out = X.tool_asks({"asks": older}, S7, 2, "")
    check("...a declaration without leads_to (an older server) settles with labels alone", len(out) == 1
          and "leads_to" not in out[0] and out[0].get("options") == ["Sunday morning", "Friday evening", "Hold the email", "Monday"], out)
    now = int(time.time() * 1000)
    copy_ = X.snapshot_copy({"id": "rq_x", "handle": "A1", "direction": "agent_to_human", "status": "open", "text": "t",
                             "options": ["a", "b"], "leadsTo": ["x", ""], "summary": "s", "anchor": {"sessionId": S7}}, now)
    check("snapshot_copy (a cold file's item, as snapshot() writes it) leaves leadsTo out, as the summary",
          "leadsTo" not in copy_ and "summary" not in copy_ and copy_.get("options") == ["a", "b"], copy_)
    # Every option malformed: the ask is recorded with no options.
    set_map("t99", S7, 3, prompt_id="p3")
    r = c.call("declare_asks", {"items": [{"level": "needed", "kind": "decide", "text": "Choose the recipe of the week",
                                           "options": [None, {"label": ""}], "summary": "Pick one recipe."}]})
    sc = r.get("structuredContent") or {}
    evs = take_events()
    ea = (evs[0].get("asks") if len(evs) == 1 else None) or [{}]
    check("every option malformed: the ask still recorded, with no options and no leads_to; a note each",
          sc.get("ok") is True and not r.get("isError") and ea[0].get("options") == [] and "leads_to" not in ea[0]
          and sc.get("notes") == ["item 1: option 1 is neither a string nor an object, dropped", "item 1: option 2 has no label, dropped"], [sc, ea])
    check("leads-to server exits 0", c.close() == 0)
    take_events()


def checklist_section():
    """Asks.md 17: a checklist as separate lines. On declare_asks an item may carry `checklist`, its ordered lines: 2 to
    MAX_CHECKLIST kept, each one line, squashed, cut at MAX_CHECKLIST_LINE; a single line is dropped with a note (it is
    the ask itself), a malformed line too; an empty list is kept as [] (it takes the item's away). The event's ask and
    the turn file carry it, the Stop's re-emit (tool_asks) carries it through, snapshot_copy leaves it out. The block
    and the extractor never read it (checklist=False). The answer is one string, `1. <answer>` per line answered:
    the answer sheet and the landing parser carry it as any answer of several lines."""
    print("== a checklist as separate lines (Asks.md 17)")
    import ledgr_extract as X
    import ledgr_landing as L
    CO = A.checklist_of
    S8 = "99999999-aaaa-bbbb-cccc-dddddddddddd"
    four = ["The payment provider's live key", "The address launch emails reply to",
            "The launch date (ready from next Monday)", "A yes on the staging banner, or your words"]

    # The library.
    check("MIN_CHECKLIST 2, MAX_CHECKLIST 8, MAX_CHECKLIST_LINE 160",
          (A.MIN_CHECKLIST, A.MAX_CHECKLIST, A.MAX_CHECKLIST_LINE) == (2, 8, 160))
    check("checklist_of: none (missing or null) is none brought; an empty list is kept as []; a list that is not one is "
          "left out, said",
          CO(None) == (None, None, []) and CO([]) == ([], None, [])
          and CO("1. a\n2. b") == (None, None, ["checklist is not a list, left out"])
          and CO({"a": 1}) == (None, None, ["checklist is not a list, left out"]))
    check("...lines squashed to one line each, in order, no problem",
          CO(["  The live\nkey ", "The\tsupport address"]) == (["The live key", "The support address"], None, []))
    check("...a line that is neither a string nor an object (Asks.md 22), or is blank, is dropped, said by its place as sent",
          CO([3, "", "  \n ", "Live key", None, "Support address"]) == (["Live key", "Support address"], None, [
              "checklist line 1 is neither a string nor an object, dropped", "checklist line 2 is blank, dropped",
              "checklist line 3 is blank, dropped", "checklist line 5 is neither a string nor an object, dropped"]))
    check("...a single line is the ask itself: dropped, said; no line with text: dropped, said",
          CO(["Only this"]) == (None, None, ["checklist dropped: a single line is the ask itself"])
          and CO(["", 4]) == (None, None, ["checklist line 1 is blank, dropped",
                                           "checklist line 2 is neither a string nor an object, dropped",
                                           "checklist dropped: no line has text"])
          and CO(["Only this", " "]) == (None, None, ["checklist line 2 is blank, dropped",
                                                      "checklist dropped: a single line is the ask itself"]))
    long_ = "x" * 159 + " tail of the line"
    check("...a line over 160 characters is cut (the trailing space too), said; one of exactly 160 kept; counted in code "
          "points",
          CO([long_, "b"]) == (["x" * 159, "b"], None, ["checklist line 1 cut at 160 characters"])
          and CO(["y" * 160, "b"]) == (["y" * 160, "b"], None, [])
          and CO(["😀" * 161, "b"]) == (["😀" * 160, "b"], None, ["checklist line 1 cut at 160 characters"]))
    nine = [f"line {i}" for i in range(1, 10)]
    check("...the first 8 lines kept, said", CO(nine) == (nine[:8], None, ["checklist cut to its first 8 lines"]))
    it_ = {"text": "Send what the spring menu launch still needs", "level": "needed", "kind": "provide",
           "summary": "Answer each line; the launch waits on all four.", "checklist": four}
    check("validate without checklist (a block, the extractor): the key never read",
          "checklist" not in A.validate([it_], "", "extract_block")[0] and "checklist" not in A.validate([it_], "", "extract_model")[0])
    notes_ = []
    v = A.validate([dict(it_, checklist=four + ["", "x" * 170])], "", "tool", leads=True, notes=notes_, checklist=True)
    check("validate with checklist (the tool): the lines as `checklist`; checklist_of's problems go to notes",
          v[0].get("checklist") == four + ["x" * 160]
          and notes_ == ["checklist line 5 is blank, dropped", "checklist line 6 cut at 160 characters"], [v, notes_])
    plain = {k: x for k, x in it_.items() if k != "checklist"}
    check("an item without a checklist: validate with checklist on gives exactly what it gives with it off (no key)",
          A.validate([plain], "", "tool", leads=True, checklist=True) == A.validate([plain], "", "tool", leads=True)
          and "checklist" not in A.validate([plain], "", "tool", leads=True, checklist=True)[0])

    # The schema: a list of lines (strings, or {line, type} since Asks.md 22: typed_checklist_section holds the
    # entries), no counts or lengths a client could refuse on; the rule in its description.
    c = Client()
    c.init()
    item = c.req("tools/list")["result"]["tools"][0]["inputSchema"]["properties"]["items"]["items"]
    cl = item["properties"].get("checklist") or {}
    check("declare_asks' checklist: an array, not required, no minItems, maxItems or maxLength; the description word "
          "for word (Asks.md 22.3: the object form and the three types, the rule)",
          cl.get("type") == "array" and "checklist" not in item["required"]
          and not {"minItems", "maxItems", "maxLength"} & set(cl)
          and cl.get("description") == "Only when the ask holds several related needs: one short line per need, in "
                                       "order, unnumbered (2 to 8, each cut at 160 characters). A line is a string, or "
                                       "{line, type} with type step when the user only has to do it or check it off, or "
                                       "yesno when it is a yes-or-no question. Leave a line that needs words a plain "
                                       "string (type text). The summary says what they are for and need not repeat "
                                       "them. An empty list removes the item's checklist.", cl)

    # The server: the event, the turn file, the notes, the rows; never a refusal.
    take_events()
    set_map("t99", S8, 2, prompt_id="p2")
    r = c.call("declare_asks", {"items": [
        dict(it_, checklist=["  " + four[0] + "\n", *four[1:]]),
        {"level": "needed", "kind": "decide", "text": "Choose the spring menu's launch date",
         "summary": "Pick the day it goes live.", "checklist": ["Pick a day"]},
        {"level": "needed", "kind": "review", "text": "Approve the spring menu's banner text",
         "summary": "Say yes to the banner on staging, or send the words."},
        {"level": "needed", "kind": "provide", "text": "Send the photo credits for the spring recipes",
         "summary": "List who shot each recipe photo.", "checklist": []}]})
    sc, tx = r.get("structuredContent") or {}, text(r)
    evs = take_events()
    ea = (evs[0].get("asks") if len(evs) == 1 else None) or [{}, {}, {}, {}]
    rows = {x.get("item"): x for x in sc.get("items") or []}
    check("a checklist: recorded (ok, not an error, four items, nothing rejected), the single line said in notes (then "
          "the turn's many_asks note: four open asks)",
          sc.get("ok") is True and not r.get("isError") and sorted(rows) == [1, 2, 3, 4] and sc.get("rejected") == []
          and sc.get("notes") == ["item 2: checklist dropped: a single line is the ask itself", MCP.MANY_ASKS_NOTE.format(n=4)]
          and "Note: item 2: checklist dropped: a single line is the ask itself." in tx and tx == MCP.render("declare_asks", sc), sc)
    check("...the rows: `checklist` the number of lines the declaration carried (0 for an empty list), none where it "
          "carried none; the text says so",
          rows[1].get("checklist") == 4 and "checklist" not in rows[2] and "checklist" not in rows[3]
          and rows[4].get("checklist") == 0 and "[checklist: 4 lines]" in tx and "[checklist: none]" in tx
          and tx.count("[checklist") == 2, [rows, tx])
    check("...the event's ask: the lines, squashed; [] for the empty list; no key where none was kept",
          ea[0].get("checklist") == four and ea[3].get("checklist") == [] and "checklist" not in ea[1]
          and "checklist" not in ea[2], ea)
    check("...an item without one: exactly today's ask",
          set(ea[2]) == {"text", "kind", "level", "options", "recommended", "blocking", "quote", "repeat_of",
                         "repeat_of_handle", "hash", "origin", "summary", "quote_verified"}, ea[2])
    st = rjson(os.path.join(DATA, "mcp", S8, "2.json"), {})
    check("the turn file keeps each ask as the event sent it, the checklist included", strip_entries(st.get("asks")) == ea, st.get("asks"))
    out = X.tool_asks(st, S8, 2, "The spring menu is built.")
    check("the Stop's re-emit (ledgr_extract.tool_asks) carries the checklist through ([] too), and none where the "
          "declaration had none",
          [a.get("checklist", "-") for a in out] == [four, "-", "-", []], out)
    older = [{k: x for k, x in a.items() if k != "checklist"} for a in st["asks"][:1]]
    out = X.tool_asks({"asks": older}, S8, 2, "")
    check("...a declaration without one (an older server) settles with none", len(out) == 1 and "checklist" not in out[0], out)
    now = int(time.time() * 1000)
    copy_ = X.snapshot_copy({"id": "rq_y", "handle": "A1", "direction": "agent_to_human", "status": "open", "text": "t",
                             "checklist": ["a", "b"], "summary": "s", "anchor": {"sessionId": S8}}, now)
    check("snapshot_copy (a cold file's item, as snapshot() writes it) leaves the checklist out, as the summary",
          copy_ is not None and "checklist" not in copy_ and "summary" not in copy_, copy_)
    check("checklist server exits 0", c.close() == 0)
    take_events()

    # The answer: one string, `1. <answer>` per line answered, then any other words. The sheet (confluence.js
    # answerLines indents its next lines) and the landing parser carry it as any answer of several lines.
    sheet = ("ledgr answers " + S8 + "\nAnswers to your asks from turn 2:\nA3: 1. In the shared vault, named live\n"
             "  2. hello@recipes.example\n  4. Yes\n  The date: I will tell you tomorrow.\nA4: Approved")
    got = L.detect(sheet)
    check("a checklist's answer lands whole, its lines as written (2 and 3 not answered, words after them)",
          got and got["handles"] == ["A3", "A4"] and got["answers"]["A3"] == (
              "1. In the shared vault, named live\n2. hello@recipes.example\n4. Yes\nThe date: I will tell you tomorrow.")
          and got["answers"]["A4"] == "Approved", got)


def typed_checklist_section():
    """Asks.md 22: a checklist line can say how it is answered. A declare_asks checklist entry is a string, as before,
    or {line, type}, type step (ticked), yesno (Yes or No) or text (typed). After the tool the lines stay a list of
    strings and `checklist_types` travels beside them, as long as `checklist`, only when the list is not empty and a
    line is not text; the types follow the lines through every drop and cut. An object without a usable line is
    dropped with a note, an unknown type reads as text with a note; never a refusal. The result's row is unchanged.
    The event's ask and the turn file carry the types, the Stop's re-emit (tool_asks) carries them through,
    snapshot_copy leaves checklistTypes out, the block and the extractor never read them."""
    print("== typed checklist lines (Asks.md 22)")
    import ledgr_extract as X
    CO = A.checklist_of
    S10 = "c2c2c2c2-2222-4000-8000-000000000022"
    mixed = [{"line": "Publish the spring menu page on staging", "type": "step"},
             {"line": "Keep the winter menu at its old address?", "type": "yesno"},
             "The launch email's subject line",
             {"line": "The supplier named on the menu", "type": "text"}]
    mixed_lines = ["Publish the spring menu page on staging", "Keep the winter menu at its old address?",
                   "The launch email's subject line", "The supplier named on the menu"]

    # The library.
    check("CHECKLIST_TYPES: step, yesno, text", A.CHECKLIST_TYPES == ("step", "yesno", "text"))
    check("checklist_of: the object form; a mixed list gives the lines as strings and the types beside them, in order",
          CO(mixed) == (mixed_lines, ["step", "yesno", "text", "text"], []), CO(mixed))
    check("...every line text (plain strings, an object with type text, with no type or a null one): no types, the "
          "plain list's reading exactly",
          CO([{"line": "Soups"}, {"line": "Salads", "type": "text"}, {"line": "Breads", "type": None}, "Cakes"])
          == (["Soups", "Salads", "Breads", "Cakes"], None, [])
          and CO([{"line": l} for l in mixed_lines]) == CO(mixed_lines) == (mixed_lines, None, []))
    check("...an object's line squashed and cut as a string's, its type kept",
          CO([{"line": "  Tick\n the staging box ", "type": "step"}, {"line": "x" * 159 + " tail", "type": "yesno"}])
          == (["Tick the staging box", "x" * 159], ["step", "yesno"], ["checklist line 2 cut at 160 characters"]))
    check("...a malformed entry dropped, said by its place as sent: an object without a line (missing, null, not a "
          "string), an object whose line is blank (as a blank string), an entry neither a string nor an object",
          CO([{"type": "step"}, {"line": None, "type": "step"}, {"line": 4}, {"line": "  ", "type": "yesno"}, ["Nested"],
              True, {"line": "Kept one", "type": "step"}, "Kept two"])
          == (["Kept one", "Kept two"], ["step", "text"], [
              "checklist line 1 is an object without a line, dropped",
              "checklist line 2 is an object without a line, dropped",
              "checklist line 3 is an object without a line, dropped",
              "checklist line 4 is blank, dropped",
              "checklist line 5 is neither a string nor an object, dropped",
              "checklist line 6 is neither a string nor an object, dropped"]))
    check("...an unknown type reads as text, said (a word not one of the three, another case, a number, a list); "
          "none of the three is guessed from the line's words",
          CO([{"line": "Tick the box", "type": "checkbox"}, {"line": "Done?", "type": "Step"}, {"line": "C", "type": 2},
              {"line": "D", "type": ["step"]}, {"line": "Yes or no?", "type": "yesno"}])
          == (["Tick the box", "Done?", "C", "D", "Yes or no?"], ["text", "text", "text", "text", "yesno"], [
              "checklist line 1: unknown type 'checkbox', read as text", "checklist line 2: unknown type 'Step', read as text",
              "checklist line 3: unknown type 2, read as text", "checklist line 4: unknown type ['step'], read as text"]))
    check("...an unknown type is said with its value cut at 40 characters",
          CO([{"line": "A", "type": "y" * 60}, "B"])[2] == ["checklist line 1: unknown type " + repr("y" * 60)[:40] + ", read as text"])
    check("...a line dropped for its own fault says nothing of its type",
          CO([{"line": "", "type": "box"}, "A", "B"]) == (["A", "B"], None, ["checklist line 1 is blank, dropped"]))
    check("...the types follow the lines: a dropped line takes its type with it, so types[i] is lines[i]'s",
          CO([{"line": "", "type": "yesno"}, "Text one", 5, {"line": "Step two", "type": "step"},
              {"type": "yesno"}, {"line": "Yes or no three?", "type": "yesno"}])
          == (["Text one", "Step two", "Yes or no three?"], ["text", "step", "yesno"],
              ["checklist line 1 is blank, dropped", "checklist line 3 is neither a string nor an object, dropped",
               "checklist line 5 is an object without a line, dropped"]))
    nine = [f"line {i}" for i in range(1, 9)] + [{"line": "line 9", "type": "step"}]
    eight = [f"line {i}" for i in range(1, 8)] + [{"line": "line 8", "type": "yesno"}, {"line": "line 9", "type": "step"}]
    check("...the first 8 kept, and their types: a typed ninth line goes with its type (no types left), a typed "
          "eighth stays",
          CO(nine) == ([f"line {i}" for i in range(1, 9)], None, ["checklist cut to its first 8 lines"])
          and CO(eight) == ([f"line {i}" for i in range(1, 9)], ["text"] * 7 + ["yesno"],
                            ["checklist cut to its first 8 lines"]))
    check("...a checklist dropped (one line left, or none) has no types either",
          CO([{"line": "Only this", "type": "step"}, {"type": "step"}])
          == (None, None, ["checklist line 2 is an object without a line, dropped",
                           "checklist dropped: a single line is the ask itself"])
          and CO([{"line": " ", "type": "step"}, {"line": "", "type": "yesno"}])[:2] == (None, None))
    it_ = {"text": "Get the spring menu ready to launch", "level": "needed", "kind": "do",
           "summary": "Do each line or answer it; the launch waits on all four.", "checklist": mixed}
    check("validate without checklist (a block, the extractor): neither key read",
          not {"checklist", "checklist_types"} & set(A.validate([it_], "", "extract_block")[0])
          and not {"checklist", "checklist_types"} & set(A.validate([it_], "", "extract_model")[0]))
    notes_ = []
    v = A.validate([dict(it_, checklist=mixed + [{"line": "The banner's words", "type": "toggle"}])], "", "tool",
                   leads=True, notes=notes_, checklist=True)
    check("validate with checklist (the tool): the lines as `checklist`, the types as `checklist_types` beside them; "
          "checklist_of's problems go to notes",
          v[0].get("checklist") == mixed_lines + ["The banner's words"]
          and v[0].get("checklist_types") == ["step", "yesno", "text", "text", "text"]
          and notes_ == ["checklist line 5: unknown type 'toggle', read as text"], [v, notes_])
    as_text = A.validate([dict(it_, checklist=[{"line": l, "type": "text"} for l in mixed_lines])], "", "tool",
                         leads=True, checklist=True)
    check("...every line text: exactly what plain strings give (no checklist_types key)",
          as_text == A.validate([dict(it_, checklist=mixed_lines)], "", "tool", leads=True, checklist=True)
          and "checklist_types" not in as_text[0] and as_text[0]["checklist"] == mixed_lines, as_text)
    v0 = A.validate([dict(it_, checklist=[])], "", "tool", leads=True, checklist=True)
    check("...an empty list: checklist [] and no types", v0[0].get("checklist") == [] and "checklist_types" not in v0[0], v0)

    # The schema: a line is a string or {line, type}; nothing a client could refuse on (no enum, no length, no count).
    c = Client()
    c.init()
    item = c.req("tools/list")["result"]["tools"][0]["inputSchema"]["properties"]["items"]["items"]
    cl = item["properties"].get("checklist") or {}
    check("declare_asks' checklist items: anyOf a string and {line, type}, additionalProperties false, line required, "
          "type a string with no enum; no minItems, maxItems or maxLength anywhere",
          cl.get("items") == {"anyOf": [
              {"type": "string"},
              {"type": "object",
               "properties": {"line": {"type": "string", "description": "The line, as the user reads it."},
                              "type": {"type": "string", "description": "step, yesno or text."}},
               "required": ["line"], "additionalProperties": False}]}
          and not re.search(r'"(enum|minItems|maxItems|maxLength)"', json.dumps(cl)), cl)
    check("...the description: the object form and the three types with the rule, 435 characters (235 before)",
          len(cl.get("description") or "") == 435 and "{line, type}" in cl.get("description", "")
          and all(w in cl.get("description", "") for w in ("step", "yesno", "text")),
          [len(cl.get("description") or ""), cl.get("description")])
    check("...the server's instructions are not lengthened by it (no checklist type named there)",
          not re.search(r"\byesno\b|\{line, type\}", MCP.INSTRUCTIONS), MCP.INSTRUCTIONS[:200])

    # The server: the event, the turn file, the notes, the rows; never a refusal.
    take_events()
    set_map("t99", S10, 2, prompt_id="p2")
    r = c.call("declare_asks", {"items": [
        it_,
        {"level": "needed", "kind": "provide", "text": "Send the photo credits for the spring recipes",
         "summary": "Say who shot each photo, or tick a line done once you sent it.",
         "checklist": [{"type": "step"}, {"line": "Send the soup photos' credits", "type": "step"},
                       {"line": "Who shot the salads", "type": "checkbox"}, 7,
                       {"line": "Credit the bakery by name?", "type": "yesno"}]},
        {"level": "needed", "kind": "provide", "text": "Send the allergen notes for the spring menu",
         "summary": "List which dishes hold nuts and which hold gluten.",
         "checklist": ["Which dishes hold nuts", "Which dishes hold gluten"]}]})
    sc, tx = r.get("structuredContent") or {}, text(r)
    evs = take_events()
    ea = (evs[0].get("asks") if len(evs) == 1 else None) or [{}, {}, {}]
    rows = {x.get("item"): x for x in sc.get("items") or []}
    check("typed lines: recorded (ok, not an error, three items, nothing rejected), the malformed entries and the "
          "unknown type said in notes, item by item",
          sc.get("ok") is True and not r.get("isError") and sorted(rows) == [1, 2, 3] and sc.get("rejected") == []
          and sc.get("notes") == ["item 2: checklist line 1 is an object without a line, dropped",
                                  "item 2: checklist line 3: unknown type 'checkbox', read as text",
                                  "item 2: checklist line 4 is neither a string nor an object, dropped"]
          and "Note: item 2: checklist line 3: unknown type 'checkbox', read as text." in tx
          and tx == MCP.render("declare_asks", sc), sc)
    check("...the rows unchanged: `checklist` the number of lines, no types, the same keys as a plain checklist's row",
          rows[1].get("checklist") == 4 and rows[2].get("checklist") == 3 and rows[3].get("checklist") == 2
          and set(rows[1]) == set(rows[3]) == set(rows[2]) and not any("type" in k for r_ in rows.values() for k in r_)
          and tx.count("[checklist: 4 lines]") == 1 and tx.count("[checklist: 3 lines]") == 1
          and "checklist_types" not in tx and "yesno" not in tx, [rows, tx])
    check("...the event's ask: the lines as strings, the types beside them, as long as the lines; none for a plain "
          "checklist",
          ea[0].get("checklist") == mixed_lines and ea[0].get("checklist_types") == ["step", "yesno", "text", "text"]
          and ea[1].get("checklist") == ["Send the soup photos' credits", "Who shot the salads", "Credit the bakery by name?"]
          and ea[1].get("checklist_types") == ["step", "text", "yesno"]
          and ea[2].get("checklist") == ["Which dishes hold nuts", "Which dishes hold gluten"] and "checklist_types" not in ea[2]
          and all(isinstance(x, str) for a in ea for x in a.get("checklist") or []), ea)
    check("...a typed ask's keys: today's with the checklist and its types, nothing else",
          set(ea[0]) == {"text", "kind", "level", "options", "recommended", "blocking", "quote", "repeat_of",
                         "repeat_of_handle", "hash", "origin", "summary", "quote_verified", "checklist", "checklist_types"},
          ea[0])
    st = rjson(os.path.join(DATA, "mcp", S10, "2.json"), {})
    check("the turn file keeps each ask as the event sent it, the types included",
          strip_entries(st.get("asks")) == ea and st["asks"][0].get("checklist_types") == ["step", "yesno", "text", "text"],
          st.get("asks"))
    out = X.tool_asks(st, S10, 2, "The spring menu is built on staging.")
    check("the Stop's re-emit (ledgr_extract.tool_asks) carries the types through with the lines, none where the "
          "declaration had none",
          [(a.get("checklist"), a.get("checklist_types", "-")) for a in out] == [
              (mixed_lines, ["step", "yesno", "text", "text"]),
              (["Send the soup photos' credits", "Who shot the salads", "Credit the bakery by name?"], ["step", "text", "yesno"]),
              (["Which dishes hold nuts", "Which dishes hold gluten"], "-")], out)
    older = [{k: x for k, x in a.items() if k != "checklist_types"} for a in st["asks"][:1]]
    out = X.tool_asks({"asks": older}, S10, 2, "")
    check("...an entry with its lines and no types (an older server) settles with the lines alone",
          len(out) == 1 and out[0].get("checklist") == mixed_lines and "checklist_types" not in out[0], out)
    odd = [dict(st["asks"][0], checklist_types=["step"])]
    out = X.tool_asks({"asks": odd}, S10, 2, "")
    check("...types not as long as the lines are not trusted: the lines settle alone",
          len(out) == 1 and out[0].get("checklist") == mixed_lines and "checklist_types" not in out[0], out)
    now = int(time.time() * 1000)
    copy_ = X.snapshot_copy({"id": "rq_t", "handle": "A1", "direction": "agent_to_human", "status": "open", "text": "t",
                             "checklist": ["a", "b"], "checklistTypes": ["step", "text"], "anchor": {"sessionId": S10}}, now)
    check("snapshot_copy (a cold file's item, as snapshot() writes it) leaves checklistTypes out with the checklist",
          copy_ is not None and "checklistTypes" not in copy_ and "checklist" not in copy_, copy_)
    check("typed checklist server exits 0", c.close() == 0)
    take_events()


def list_back_section():
    """Asks.md 18: the list-back. declare_asks and resolve_asks results carry still_open (the session's open, counted
    asks made in an earlier turn: createdTurn below the call's turn, oldest first, at most 8, each text squashed and
    cut at 100), still_open_more and, only when still_open is not empty, still_open_rule; less what this call resolved
    (by name), every handle in turn_declared and this turn's declarations with the asks they name, with the writer
    applied and with it behind; [] when the session's cold file cannot be read; no such key with asks.listBack false.
    The text: the heading, a line per row, the count of the rest, the rule, before do_next and the pointer, which stays
    last. open_asks and the totals are unchanged."""
    import ledgr_extract as X
    print("== the list-back (Asks.md 18)")
    snap_path, cfg_path = os.path.join(DATA, "snapshot.json"), os.path.join(DATA, "config.json")
    saved, saved_cfg = rjson(snap_path), rjson(cfg_path)
    S9 = "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee"
    now = int(time.time() * 1000)
    RULE = ("Asks you made in earlier turns that the user has not answered. If the work since means you no longer need "
            "one's answer, withdraw it with resolve_asks and say why in note. Leave the rest: never withdraw an ask "
            "because it is old.")
    LONG = ("Choose which of the three spring starters the launch email shows first,\n  the pea soup, the asparagus tart "
            "or the radish salad, with the photo the kitchen sent")

    def ask(h, text_, turn, status="open", level="needed", sid=S9, anchor_turn=None, **kw):
        it = {"id": "rq_lb_" + h.lower() + sid[:2], "handle": h, "direction": "agent_to_human", "text": text_,
              "status": status, "level": level, "kind": "do", "origin": "tool", "sessionId": sid, "createdTurn": turn,
              "anchor": {"sessionId": sid, "turn": turn if anchor_turn is None else anchor_turn, "hash": "x"},
              "createdAt": now - 3600e3, "updatedAt": now - 3600e3}
        it.update(kw)
        return it

    base = [ask("A1", "Choose the cutover night for the spring menu", 2),
            ask("A2", "Send the supplier's flour price list", 3, level="blocking"),
            ask("A3", "Approve the spring menu's banner text", 4),
            ask("A4", "Send the support address for the launch emails", 5),
            ask("A5", "Paste the starters' photo credits", 4, status="unconfirmed", level=None, levelHint="needed",
                origin="extract_model"),
            ask("A6", "Rename the dessert section", 3, level="optional"),
            ask("A7", "Decide on the summer menu's date", 3, status="deferred"),
            ask("A8", "Pick the launch email's subject line", 3, status="answered", answer="Spring is served"),
            ask("A9", "Confirm the price of the tasting menu", 9),
            ask("A10", "Another session's open ask", 2, sid=OTHER),
            ask("A11", "Give the go-ahead to merge the menu branch", 3, status="rejoin_pending"),
            ask("A12", "Check the gluten notes on the flour page", 1, anchor_turn=8),
            ask("A13", "Approve the old banner", 2, status="dismissed", resolvedAt=now - 3600e3)]
    for it in base:
        if it.get("level") is None:
            it.pop("level")

    # The library.
    check("STILL_OPEN_MAX 8, STILL_OPEN_TEXT 100, the rule's words", (X.STILL_OPEN_MAX, X.STILL_OPEN_TEXT) == (8, 100)
          and MCP.STILL_OPEN_RULE == RULE)
    rows = X.still_open_rows(S9, base, "needed", 9)
    check("still_open_rows (18.1): open and counted, made before the turn (createdTurn, not anchor.turn), oldest first; "
          "not a candidate, a suggestion, a deferred, answered, rejoining or closed ask, this turn's or another session's",
          [it["handle"] for it in rows] == ["A12", "A1", "A2", "A3", "A4"], [it["handle"] for it in rows])
    check("...at threshold blocking only the blocking one is open (the others are suggestions)",
          [it["handle"] for it in X.still_open_rows(S9, base, "blocking", 9)] == ["A2"])
    ent, more = X.still_open_of(S9, base + [ask("A14", LONG, 2)], "needed", 9, exclude={"A3", None})
    check("still_open_of: the rows {handle, level, asked_turn, turns_ago, text}, the excluded left out, the text squashed "
          "and cut at 100, same-turn order by the handle's number",
          [e["handle"] for e in ent] == ["A12", "A1", "A14", "A2", "A4"] and more == 0
          and ent[0] == {"handle": "A12", "level": "needed", "asked_turn": 1, "turns_ago": 8,
                         "text": "Check the gluten notes on the flour page"}
          and ent[3]["level"] == "blocking" and ent[2]["text"] == C_squash(LONG)[:100] and len(ent[2]["text"]) == 100, ent)
    many = [ask(f"A{20 + i}", f"Spring menu question number {i}", 2 + i % 3) for i in range(11)]
    ent, more = X.still_open_of(S9, many, "needed", 9)
    check("still_open_of: at most 8, oldest first, the count of the rest",
          len(ent) == 8 and more == 3 and [e["asked_turn"] for e in ent] == [2, 2, 2, 2, 3, 3, 3, 3]
          and [e["handle"] for e in ent][:4] == ["A20", "A23", "A26", "A29"], [ent, more])
    check("still_open_lines: the note's and the text's lines, and the count of the rest",
          X.still_open_lines(ent[:1], 3) == ["- A20 (needed, turn 2): Spring menu question number 0",
                                             "- and 3 more: open_asks lists them"])
    check("asked_turn: createdTurn, else the anchor's turn, else 0",
          X.asked_turn({"createdTurn": 4, "anchor": {"turn": 7}}) == 4 and X.asked_turn({"anchor": {"turn": 7}}) == 7
          and X.asked_turn({}) == 0)

    # The server, the writer applied.
    take_events()
    wjson(cfg_path, {"extract": {"threshold": "needed"}, "asks": {"handoff": "ledgr"}})
    wjson(snap_path, FakeWriter.judge({"v": 1, "updatedAt": now, "items": [dict(it) for it in base], "cold": {},
                                       "asks": {S9: {"next": 14, "closed": []}}}))
    fw = FakeWriter()
    fw.start()
    c = Client(wait_ms=3000)
    c.init()
    set_map("t99", S9, 9)
    r = c.call("declare_asks", {"items": [
        {"level": "needed", "kind": "decide", "text": "Choose the dessert for the spring launch dinner"},
        {"level": "blocking", "kind": "do", "text": "Approve the spring menu's banner text", "repeat_of": "A3"}]})
    sc, tx = r.get("structuredContent") or {}, text(r)
    so = [x.get("handle") for x in sc.get("still_open") or []]
    check("declare_asks, the writer applied: still_open lists the session's open asks of earlier turns, oldest first; not "
          "the ask this call made, not A3 (revised this turn), not A9 (asked this turn)",
          sc.get("writer") == "applied" and so == ["A12", "A1", "A2", "A4"] and sc.get("still_open_more") == 0
          and sc.get("still_open_rule") == RULE and sc.get("items", [{}, {}])[1].get("effect") == "revised", sc)
    check("...each row {handle, level, asked_turn, turns_ago, text}",
          (sc.get("still_open") or [{}])[0] == {"handle": "A12", "level": "needed", "asked_turn": 1, "turns_ago": 8,
                                                 "text": "Check the gluten notes on the flour page"}, sc.get("still_open"))
    check("...totals, notes and turn_declared as before (no list-back key in them)",
          set(sc.get("totals") or {}) == {"counted", "blocking", "unconfirmed"} and sc.get("notes") == []
          and all(set(x) == {"handle", "level", "state", "counted", "text"} for x in sc.get("turn_declared") or [{}]), sc)
    lines = tx.splitlines()
    i = lines.index("Still open from earlier turns:") if "Still open from earlier turns:" in lines else -1
    check("...the text: the heading, a line per row, the rule, then do_next and the pointer, the pointer last",
          i > 0 and lines[i + 1:i + 6] == ["- A12 (needed, turn 1): Check the gluten notes on the flour page",
                                           "- A1 (needed, turn 2): Choose the cutover night for the spring menu",
                                           "- A2 (blocking, turn 3): Send the supplier's flour price list",
                                           "- A4 (needed, turn 5): Send the support address for the launch emails", RULE]
          and lines[i + 6] == sc.get("do_next") and lines[-1] == sc.get("pointer") and tx == MCP.render("declare_asks", sc), tx)
    r = c.call("resolve_asks", {"handles": ["A4"], "note": "the support address is on the launch page since"})
    sc, tx = r.get("structuredContent") or {}, text(r)
    check("resolve_asks, the writer applied: the ask it withdrew is not listed, nor this turn's declarations; the rule; "
          "the text ends with the list-back",
          sc.get("resolved") == ["A4"] and sc.get("writer") == "applied"
          and [x["handle"] for x in sc.get("still_open") or []] == ["A12", "A1", "A2"] and sc.get("still_open_more") == 0
          and sc.get("still_open_rule") == RULE and tx.splitlines()[-1] == RULE
          and "- A2 (blocking, turn 3): Send the supplier's flour price list" in tx
          and tx == MCP.render("resolve_asks", sc), [sc, tx])
    check("...open_asks unchanged: no list-back key, notes and warnings empty",
          not any(k.startswith("still_open") for k in (c.call("open_asks").get("structuredContent") or {})))
    fw.stop = True
    fw.join(2)
    check("list-back server exits 0", c.close() == 0)
    take_events()

    # The writer behind (no writer: the events wait, the handles are pending, the snapshot still shows every ask open).
    c = Client(wait_ms=300)
    c.init()
    wjson(snap_path, FakeWriter.judge({"v": 1, "updatedAt": now, "items": [dict(it) for it in base], "cold": {},
                                       "asks": {S9: {"next": 14, "closed": []}}}))
    set_map("t99", S9, 10)
    r = c.call("declare_asks", {"items": [
        {"level": "needed", "kind": "do", "text": "Approve the spring menu's banner text", "repeat_of": "A3"}]})
    sc = r.get("structuredContent") or {}
    check("declare_asks, the writer behind (handle pending): A3, revised by this call, is not listed; A9 of turn 9 now is",
          sc.get("handles") == [None] and [x["handle"] for x in sc.get("still_open") or []] == ["A12", "A1", "A2", "A4", "A9"],
          sc)
    r = c.call("resolve_asks", {"handles": ["A4"]})
    sc, tx = r.get("structuredContent") or {}, text(r)
    check("resolve_asks, the writer behind: A4 (resolved by this call, still open in the snapshot) is not listed, nor A3 "
          "(revised earlier in this turn, its handle still pending)",
          sc.get("resolved") == ["A4"] and sc.get("writer") != "applied"
          and [x["handle"] for x in sc.get("still_open") or []] == ["A12", "A1", "A2", "A9"], [sc, tx])
    take_events()

    # The cap, and none.
    wjson(snap_path, FakeWriter.judge({"v": 1, "updatedAt": now, "items": many + [ask("A40", LONG, 1)], "cold": {},
                                       "asks": {S9: {"next": 41, "closed": []}}}))
    r = c.call("resolve_asks", {"handles": ["A99"]})
    sc, tx = r.get("structuredContent") or {}, text(r)
    check("twelve open asks: still_open the 8 oldest (the long text cut at 100), still_open_more 4, the text's count line",
          len(sc.get("still_open") or []) == 8 and sc.get("still_open_more") == 4
          and (sc.get("still_open") or [{}])[0] == {"handle": "A40", "level": "needed", "asked_turn": 1, "turns_ago": 9,
                                                     "text": C_squash(LONG)[:100]}
          and "- and 4 more: open_asks lists them" in tx, [sc, tx])
    wjson(snap_path, FakeWriter.judge({"v": 1, "updatedAt": now, "items": [ask("A1", "Asked this turn", 10)], "cold": {},
                                       "asks": {S9: {"next": 2, "closed": []}}}))
    r = c.call("declare_asks", {"items": []})
    sc, tx = r.get("structuredContent") or {}, text(r)
    check("no open ask of an earlier turn: still_open [], still_open_more 0, no rule, no heading in the text",
          sc.get("still_open") == [] and sc.get("still_open_more") == 0 and "still_open_rule" not in sc
          and "Still open" not in tx, [sc, tx])
    take_events()

    # A cold file that cannot be read: the rows are incomplete, so none are listed.
    lost = f"{X.safe_name(S9)}.{now - 9 * 86400_000}-lost01.json"
    wjson(snap_path, {"v": 1, "updatedAt": now, "threshold": "needed", "items": [], "cold": {S9: {"file": lost, "fault": None}},
                      "asks": {S9: {"next": 14}}})
    for name, args in (("declare_asks", {"items": [{"level": "needed", "kind": "do", "text": "Send the menu photos"}]}),
                       ("resolve_asks", {"handles": ["A2"]})):
        sc = c.call(name, args).get("structuredContent") or {}
        check(f"{name}, the session's cold file cannot be read: still_open [], still_open_more 0, no rule",
              sc.get("still_open") == [] and sc.get("still_open_more") == 0 and "still_open_rule" not in sc, sc)
    take_events()

    # The switch off: no key of any of these names.
    wjson(cfg_path, {"extract": {"threshold": "needed"}, "asks": {"handoff": "ledgr", "listBack": False}})
    wjson(snap_path, FakeWriter.judge({"v": 1, "updatedAt": now, "items": [dict(it) for it in base], "cold": {},
                                       "asks": {S9: {"next": 14, "closed": []}}}))
    out = []
    for name, args in (("declare_asks", {"items": [{"level": "needed", "kind": "do", "text": "Send the menu photos"}]}),
                       ("resolve_asks", {"handles": ["A99"]})):
        r = c.call(name, args)
        out.append([name, sorted(k for k in (r.get("structuredContent") or {}) if k.startswith("still_open")),
                    "Still open" in text(r)])
    check("asks.listBack false: neither tool's result carries a still_open key, nor its text the list",
          out == [["declare_asks", [], False], ["resolve_asks", [], False]], out)
    wjson(cfg_path, {"extract": {"threshold": "needed"}, "asks": {"handoff": "ledgr", "listBack": "no"}})
    sc = c.call("resolve_asks", {"handles": ["A99"]}).get("structuredContent") or {}
    check("...only exactly false turns it off (a string is on)", "still_open" in sc, sc)
    check("ledgr_config.list_back: on unless exactly false", [K_list_back(v) for v in (
        {}, {"asks": {}}, {"asks": {"listBack": False}}, {"asks": {"listBack": 0}}, {"asks": "x"}, None)]
          == [True, True, False, True, True, True])
    check("list-back server (the writer behind) exits 0", c.close() == 0)
    take_events()
    for p_, v in ((snap_path, saved), (cfg_path, saved_cfg)):
        if v is None:
            if os.path.exists(p_):
                os.unlink(p_)
        else:
            wjson(p_, v)


def away_section():
    """Asks.md 21.3: declare_asks while the user is away. The switch (ledgr_config.away, set_away: ledgr-data/away.json,
    here unless `away` is exactly true). Every declare_asks result carries `away`; while away, the asks the call recorded
    at level blocking (open, or pending while the writer is behind) are sorted: the first four with two to four choices
    (their own options, or Yes and No for a confirm with none: listing.js choicesOf) go into ask_now, shaped for the
    question prompt (the recommended first and marked, labels cut at 60, descriptions what each leads to or "No detail
    given."), the rest into ask_in_reply; a needed ask into neither. do_next then begins with AWAY_DO_NEXT, the text adds
    the questions before it, the pointer stays last, and the turn file keeps ask_now.handles, merged over the turn's
    calls. With away off nothing but away: false."""
    print("== away (Asks.md 21.3: declare_asks while the user is away)")
    import ledgr_config as K
    snap_path, cfg_path, away_path = (os.path.join(DATA, n) for n in ("snapshot.json", "config.json", "away.json"))
    saved, saved_cfg = rjson(snap_path), rjson(cfg_path)
    SA = "abababab-cdcd-efef-0101-232323232323"
    now = int(time.time() * 1000)
    lead = "A sour loaf by Friday."
    EVENT_KEYS = {"text", "kind", "level", "options", "recommended", "blocking", "quote", "repeat_of", "repeat_of_handle",
                  "hash", "origin", "summary", "quote_verified", "leads_to", "repeat_status", "repeat_match"}

    # The switch.
    if os.path.exists(away_path):
        os.unlink(away_path)
    check("ledgr_config.away: no away.json reads as here, with no time and no session",
          K.away() == {"away": False, "at": None, "session": None}, K.away())
    vals = []
    for raw in ("not json", "[true]", '{"away": "yes"}', '{"away": 1}', '{"away": false, "at": 5}', '{"away": true}'):
        with open(away_path, "w") as f:
            f.write(raw)
        vals.append(K.away()["away"])
    check("...unreadable, not an object, away not exactly true: here; away exactly true: away",
          vals == [False, False, False, False, False, True], vals)
    w = K.set_away(True, SA)
    got = rjson(away_path)
    check("ledgr_config.set_away: writes {away, at, session} whole, and away() reads it back",
          got == w and set(got) == {"away", "at", "session"} and got["away"] is True and got["session"] == SA
          and isinstance(got["at"], int) and K.away() == {"away": True, "at": got["at"], "session": SA}, got)
    check("...no temp file left beside it", not [n for n in os.listdir(DATA) if n.startswith(".tmp.")])

    # The shape (away_question, away_sort).
    def ask(text_, kind="decide", options=(), rec=None, leads=None, level="blocking"):
        a = {"text": text_, "kind": kind, "level": level, "options": list(options), "recommended": rec}
        if leads is not None:
            a["leads_to"] = leads
        return a
    q = MCP.away_question(ask("Pick the flour for the sourdough starter", options=["Spelt", "Rye"], rec="Rye", leads=["", lead]))
    check("away_question, a decide with two options: the ask's text, header Decide, the recommended first and marked, its "
          "description what it leads to, the other's 'No detail given.', multiSelect false",
          q == {"question": "Pick the flour for the sourdough starter", "header": "Decide",
                "options": [{"label": "Rye (Recommended)", "description": lead},
                            {"label": "Spelt", "description": "No detail given."}], "multiSelect": False}, q)
    q3 = MCP.away_question(ask("Choose the order of the starters", options=["Soup", "Tart", "Salad"]))
    q4 = MCP.away_question(ask("Choose the launch day", options=["Mon", "Tue", "Wed", "Thu"], rec="Thu"))
    check("...three and four options fit: in their own order with no recommendation, the recommended first with one",
          [o["label"] for o in q3["options"]] == ["Soup", "Tart", "Salad"]
          and [o["label"] for o in q4["options"]] == ["Thu (Recommended)", "Mon", "Tue", "Wed"], [q3, q4])
    qc = MCP.away_question(ask("Confirm the spring menu can go live", kind="confirm"))
    check("a confirm with no options: Yes and No (listing.js choicesOf), header Confirm, nothing recommended",
          qc == {"question": "Confirm the spring menu can go live", "header": "Confirm",
                 "options": [{"label": "Yes", "description": "No detail given."},
                             {"label": "No", "description": "No detail given."}], "multiSelect": False}, qc)
    qo = MCP.away_question(ask("Confirm the tasting menu's price", kind="confirm", options=["As listed", "Lower it"]))
    check("...a confirm with options of its own uses them", [o["label"] for o in qo["options"]] == ["As listed", "Lower it"], qo)
    check("does not fit: no choices (a provide, a decide with none), one option, five options",
          [MCP.away_question(a) for a in (ask("Send the price list", kind="provide"), ask("Pick a starter"),
                                           ask("Pick a starter", options=["Soup"]),
                                           ask("Pick a starter", options=["a", "b", "c", "d", "e"]))] == [None] * 4)
    long_ = "A" * 59 + "  and the rest of a very long option label"
    qL = MCP.away_question(ask("Choose the header photo", options=[long_, "Short"], rec=long_))
    check("a label cut at 60 characters (a trailing space with it), the mark after the cut",
          qL["options"][0]["label"] == "A" * 59 + " (Recommended)" and qL["options"][1]["label"] == "Short", qL)
    check("two labels the same once cut: does not fit",
          MCP.away_question(ask("Choose a caption", options=["B" * 60 + "x", "B" * 60 + "y"])) is None)
    check("headers: Decide, Confirm, Provide, Review, Do (an unknown kind Do)",
          [MCP.away_question(ask("Pick", kind=k, options=["a", "b"]))["header"]
           for k in ("decide", "confirm", "provide", "review", "do", "other")]
          == ["Decide", "Confirm", "Provide", "Review", "Do", "Do"])

    def row(h, eff="new", st="open"):
        return {"handle": h, "effect": eff, "state": st}
    an, rp = MCP.away_sort([
        (row("A1"), ask("one", options=["a", "b"])), (row("A2"), ask("two", kind="provide")),
        (row("A3"), ask("three", options=["a", "b"], level="needed")), (row("A4", "revised"), ask("four", kind="confirm")),
        (row("A5", st="deferred"), ask("five", options=["a", "b"])), (row("A6", "reopened", "answered"), ask("six", options=["a", "b"])),
        (row(None, "below_setting", "below_setting"), ask("seven", options=["a", "b"])),
        (row(None, st="pending"), ask("eight", options=["a", "b"])), (row("A9", "raised_again"), ask("nine", options=["a", "b"])),
        (row("A10", "confirmed"), ask("ten", options=["a", "b"]))])
    check("away_sort: the first four blocking asks that fit (open or pending) in ask_now, a pending one with its handle "
          "null; one without choices and the fifth that fits in ask_in_reply; a needed, a deferred, an answered and a "
          "held-back one in neither",
          [x["question"] for x in an["questions"]] == ["one", "four", "eight", "nine"]
          and an["handles"] == {"one": "A1", "four": "A4", "eight": None, "nine": "A9"}
          and rp == [{"handle": "A2", "text": "two"}, {"handle": "A10", "text": "ten"}], [an, rp])

    # The server: the writer applied.
    take_events()
    wjson(cfg_path, {"extract": {"threshold": "needed"}, "asks": {"handoff": "ledgr"}})
    wjson(snap_path, FakeWriter.judge({"v": 1, "updatedAt": now, "cold": {}, "asks": {SA: {"next": 2, "closed": []}}, "items": [
        {"id": "rq_aw1", "handle": "A1", "direction": "agent_to_human", "text": "Choose the photo for the menu card",
         "status": "open", "level": "needed", "kind": "decide", "origin": "tool", "createdTurn": 1,
         "anchor": {"sessionId": SA, "turn": 1, "hash": "x"}, "createdAt": now, "updatedAt": now}]}))
    class SeenWriter(FakeWriter):
        """The fake writer, keeping each asks event it applied (it unlinks them, so take_events finds none)."""
        def __init__(self):
            super().__init__()
            self.seen = []

        def apply(self, ev):
            self.seen.append(ev)
            super().apply(ev)
    fw = SeenWriter()
    fw.start()
    c = Client(wait_ms=3000)
    c.init()
    set_map("t99", SA, 3)
    T = ["Pick the flour for the sourdough starter", "Confirm the spring menu can go live", "Choose the order of the starters",
         "Choose the launch day", "Choose the dessert", "Send the supplier's flour price list", "Choose the font of the menu",
         "Choose the wine for the tasting menu"]
    r = c.call("declare_asks", {"items": [
        {"level": "blocking", "kind": "decide", "text": T[0], "options": ["Spelt", {"label": "Rye", "leads_to": lead}],
         "recommended": "Rye"},
        {"level": "blocking", "kind": "confirm", "text": T[1]},
        {"level": "blocking", "kind": "decide", "text": T[2], "options": ["Soup", "Tart", "Salad"]},
        {"level": "blocking", "kind": "decide", "text": T[3], "options": ["Mon", "Tue", "Wed", "Thu"]},
        {"level": "blocking", "kind": "decide", "text": T[4], "options": ["Tart", "Sorbet", "Cake", "Fruit", "Cheese"]},
        {"level": "blocking", "kind": "provide", "text": T[5]},
        {"level": "needed", "kind": "decide", "text": T[6], "options": ["Serif", "Sans"]},
        {"level": "blocking", "kind": "decide", "text": T[7], "options": ["Red", "White"]},
        {"level": "blocking", "kind": "decide"}]})
    sc, tx = r.get("structuredContent") or {}, text(r)
    evs = list(fw.seen)
    an, rp = sc.get("ask_now") or {}, sc.get("ask_in_reply")
    check("away, the writer applied: away true; ask_now the four that fit, in item order, with their handles",
          sc.get("away") is True and sc.get("writer") == "applied"
          and [x.get("question") for x in an.get("questions") or []] == T[:4]
          and an.get("handles") == {T[0]: "A2", T[1]: "A3", T[2]: "A4", T[3]: "A5"}, sc)
    check("...the first question exactly: the recommended Rye first, marked, what it leads to; Spelt 'No detail given.'",
          (an.get("questions") or [{}])[0] == {"question": T[0], "header": "Decide",
                                              "options": [{"label": "Rye (Recommended)", "description": lead},
                                                          {"label": "Spelt", "description": "No detail given."}],
                                              "multiSelect": False}, an.get("questions"))
    check("...ask_in_reply: five options, no choices, the fifth that fits; the needed ask and the rejected item in neither",
          rp == [{"handle": "A6", "text": T[4]}, {"handle": "A7", "text": T[5]}, {"handle": "A9", "text": T[7]}]
          and [x.get("item") for x in sc.get("rejected") or []] == [9], [rp, sc.get("rejected")])
    check("...do_next begins with the away sentence, then the usual one",
          sc.get("do_next") == MCP.AWAY_DO_NEXT + " " + MCP.DO_NEXT["ledgr"], sc.get("do_next"))
    lines = tx.splitlines()
    check("...the text: the questions as one line of JSON and the asks to write, before do_next; the pointer last; "
          "render(structuredContent)",
          json.dumps(an.get("questions"), ensure_ascii=False) in lines
          and "ledgr records the answers to A2, A3, A4, A5." in lines
          and f"Write these in your reply (ask_in_reply): A6: {T[4]}; A7: {T[5]}; A9: {T[7]}." in lines
          and lines[-2] == sc.get("do_next") and lines[-1] == sc.get("pointer") == "ledgr: 8 items for you, 7 blocking"
          and tx == MCP.render("declare_asks", sc), tx)
    check("...totals, notes and turn_declared as without away (their own keys; no away key in them)",
          set(sc.get("totals") or {}) == {"counted", "blocking", "unconfirmed"}
          and all(set(x) == {"handle", "level", "state", "counted", "text"} for x in sc.get("turn_declared") or [{}])
          and not any("away" in n or "ask_now" in n for n in sc.get("notes") or []), sc)
    ea = (evs[0].get("asks") if len(evs) == 1 else None) or []
    check("...the event: the eight asks as ever, no key of away's", len(ea) == 8 and all(set(a) <= EVENT_KEYS for a in ea),
          [sorted(set(a) - EVENT_KEYS) for a in ea])
    tf_path = os.path.join(DATA, "mcp", SA, "3.json")
    tf = rjson(tf_path, {})
    check("the turn file keeps ask_now.handles as the result gave them", (tf.get("ask_now") or {}).get("handles") == an.get("handles"),
          tf.get("ask_now"))

    # A second call in the turn: a needed ask revised to blocking joins ask_now, and the turn file merges.
    r = c.call("declare_asks", {"items": [
        {"level": "blocking", "kind": "decide", "text": "Choose the photo for the menu card", "options": ["Bread", "Soup"],
         "repeat_of": "A1"}]})
    sc = r.get("structuredContent") or {}
    take_events()
    tf = rjson(tf_path, {})
    check("a second call: a needed ask revised to blocking (A1) is put to the user; do_next begins with the away sentence",
          (sc.get("items") or [{}])[0].get("effect") == "revised"
          and (sc.get("ask_now") or {}).get("handles") == {"Choose the photo for the menu card": "A1"}
          and sc.get("ask_in_reply") == [] and str(sc.get("do_next")).startswith(MCP.AWAY_DO_NEXT + " "), sc)
    check("...the turn file's ask_now.handles: the first call's and this one's",
          (tf.get("ask_now") or {}).get("handles") == dict(an.get("handles"), **{"Choose the photo for the menu card": "A1"}),
          tf.get("ask_now"))
    r = c.call("declare_asks", {"items": [{"level": "needed", "kind": "do", "text": "Read the launch email draft"}]})
    sc = r.get("structuredContent") or {}
    take_events()
    check("a call with a needed ask only: ask_now and ask_in_reply empty, do_next as without away, the turn file as it was",
          sc.get("away") is True and sc.get("ask_now") == {"questions": [], "handles": {}} and sc.get("ask_in_reply") == []
          and sc.get("do_next") == MCP.DO_NEXT["ledgr"] and rjson(tf_path, {}).get("ask_now") == tf.get("ask_now"), sc)
    n_seen = len(fw.seen)
    r = c.call("declare_asks", {"items": [{"level": "blocking", "kind": "decide", "text": "Choose the bread", "options": ["Rye", "Spelt"]}]},
               raw=True)
    sc = r.get("structuredContent") or {}
    time.sleep(0.2)
    check("a call refused (an item with no summary): away true, no ask_now, nothing spooled", r.get("isError")
          and sc.get("away") is True and "ask_now" not in sc and "ask_in_reply" not in sc and len(fw.seen) == n_seen
          and not take_events(), sc)

    # Away off: nothing but away false.
    K.set_away(False, SA)
    set_map("t99", SA, 4)
    r = c.call("declare_asks", {"items": [{"level": "blocking", "kind": "decide", "text": "Choose the bread for the tasting menu",
                                           "options": ["Rye", "Spelt"]}]})
    sc = r.get("structuredContent") or {}
    take_events()
    check("away off: away false, no ask_now or ask_in_reply key, do_next as before, no ask_now in the turn file",
          sc.get("away") is False and "ask_now" not in sc and "ask_in_reply" not in sc and sc.get("do_next") == MCP.DO_NEXT["ledgr"]
          and "ask_now" not in rjson(os.path.join(DATA, "mcp", SA, "4.json"), {}) and "away" not in text(r).lower(), sc)
    os.unlink(away_path)
    sc = c.call("declare_asks", {"items": [{"level": "blocking", "kind": "do", "text": "Taste the new sourdough"}]}).get("structuredContent") or {}
    take_events()
    check("no away.json: away false", sc.get("away") is False and "ask_now" not in sc, sc)
    fw.stop = True
    fw.join(2)
    check("away server exits 0", c.close() == 0)
    take_events()

    # The writer behind: the handle is pending, the question still goes, its handle null in the result and the file.
    K.set_away(True, SA)
    c = Client(wait_ms=300)
    c.init()
    set_map("t99", SA, 5)
    r = c.call("declare_asks", {"items": [{"level": "blocking", "kind": "confirm", "text": "Confirm the bakery opens at eight"}]})
    sc, tx = r.get("structuredContent") or {}, text(r)
    check("the writer behind: the question in ask_now with its handle null, the text says the handle is pending",
          sc.get("handles") == [None] and (sc.get("ask_now") or {}).get("handles") == {"Confirm the bakery opens at eight": None}
          and "ledgr records the answers to (handle pending)." in tx.splitlines()
          and (rjson(os.path.join(DATA, "mcp", SA, "5.json"), {}).get("ask_now") or {}).get("handles")
          == {"Confirm the bakery opens at eight": None}, [sc, tx])
    check("away server (the writer behind) exits 0", c.close() == 0)
    take_events()
    os.unlink(away_path)
    for p_, v in ((snap_path, saved), (cfg_path, saved_cfg)):
        if v is None:
            if os.path.exists(p_):
                os.unlink(p_)
        else:
            wjson(p_, v)


def C_squash(s):
    return re.sub(r"\s+", " ", s or "").strip()


def K_list_back(cfg):
    import ledgr_config as K
    return K.list_back(cfg)


def main():
    os.makedirs(os.path.join(DATA, "terminals"), exist_ok=True)

    print("== protocol: legacy handshake")
    c = Client()
    r = c.init("2025-06-18")["result"]
    check("initialize: the requested 2025-06-18 is answered as is, serverInfo ledgr, tools capability, instructions",
          r.get("protocolVersion") == "2025-06-18" and r["serverInfo"]["name"] == "ledgr" and "tools" in r["capabilities"]
          and "declare_asks" in (r.get("instructions") or "") and "resultType" not in r, r)
    check("instructions: answered or dropped asks go to resolve_asks, by handle, before declaring",
          "resolve_asks" in r.get("instructions", "") and "answers or drops" in r.get("instructions", "")
          and "before declaring anything new" in r.get("instructions", ""), r.get("instructions"))
    check("instructions: only what only the user can give; a wait on the agent's own subagents is not an ask",
          "only the user can give (a decision that is theirs, something only they know or hold, an action or check you "
          "cannot make yourself, a review they asked for, that go-ahead)" in r.get("instructions", "")
          and "your own subagents" in r.get("instructions", "") and "\"I need\"" in r.get("instructions", ""),
          r.get("instructions"))
    ins = r.get("instructions", "")
    check("instructions (2026-11-23, review 10.1): ledgr cuts the back and forth, never hands work to the user; do all the "
          "task needs yourself, stop before a step the task needs that cannot be undone; a step beyond the task is an offer",
          "cut the back and forth and to clear what blocks you; it is not a way to hand work to the user" in ins
          and "do all the task needs that you can do yourself: look it up, run it, test it" in ins
          and "make it and say what you chose. Stop before a step the task needs that cannot be undone, and ask for a "
              "go-ahead." in ins
          and "Never declare work you could do yourself, and never ask the user to look up, verify or summarise what you can. "
              "A step beyond what you were asked is an offer: do not take it and do not declare it; a line of prose is enough." in ins
          and "find, check or summarise" not in ins and "such a step" not in ins, ins)
    check("instructions (2026-11-23): each item a summary that stands on its own, what it holds",
          "Give each item a summary that stands on its own: exactly what you need and in what form, what you have already "
          "done or ruled out, what you will do with each possible answer, the answer you recommend and why, and anything "
          "that cannot be undone." in ins, ins)
    # Claude Code cuts server instructions past 4,096 characters (2,048 before v2.1.296): Asks.md 8.3's text is
    # over 2,048, so an older Claude Code would cut its last sentences.
    check("instructions: under 4,096 characters (the cap Claude Code puts on them)", len(ins) < 4096, len(ins))
    check("instructions (Asks.md 8.3, 18.5): the pointer only from a call of this reply; withdraw an ask your own work "
          "made moot, never one because it is old; a second call adds; unconfirmed items; act on every warning",
          "end the reply with the pointer line it returns (only a line a call returned in this reply), instead of a "
          "closing list" in ins
          and "call resolve_asks with its handle before declaring anything new. Withdraw an ask your own work has since "
              "made moot the same way, with a note saying why: you no longer need its answer. Never withdraw one because "
              "it is old. A second declare_asks call adds to the "
              "first: repeat_of revises an item, resolve_asks withdraws it. Items marked unconfirmed were read from your "
              "prose by ledgr's extractor and do not count: declare each real one with repeat_of set to its handle, and "
              "leave or resolve the rest. When a ledgr tool answers off: true" in ins
          and "Act on every warning a tool result carries (warnings): when one says ledgr's writer is not applying "
              "events, or that ledgr cannot read this session's earlier items, the user" in ins, ins)
    check("instructions: a writer that is not applying events, or a session's earlier items ledgr cannot read: say so "
          "and list the items in the reply",
          "when one says ledgr's writer is not applying events, or that ledgr cannot read this session's earlier "
          "items, the user cannot see these items in ledgr yet: say so and list them in your reply as well."
          in r.get("instructions", ""), r.get("instructions"))
    check("notifications/initialized: no response", c.silent())
    r = c.req("initialize", {"protocolVersion": "1999-01-01", "capabilities": {}, "clientInfo": {"name": "x"}})["result"]
    check("initialize: an unknown version is answered with the newest legacy one (2025-11-25)", r.get("protocolVersion") == "2025-11-25", r)
    check("ping: empty result", c.req("ping").get("result") == {})
    tl = c.req("tools/list")["result"]["tools"]
    names = [t["name"] for t in tl]
    check("tools/list: declare_asks, resolve_asks, open_asks, parked_questions, in that order",
          names == ["declare_asks", "resolve_asks", "open_asks", "parked_questions"], names)
    tool = {t["name"]: t for t in tl}
    d = tl[0]
    item = d["inputSchema"]["properties"]["items"]["items"]
    check("declare_asks: items schema requires level, kind, text, summary; level enum blocking|needed; loads upfront",
          set(item["required"]) == {"level", "kind", "text", "summary"} and item["properties"]["level"]["enum"] == ["blocking", "needed"]
          and d.get("_meta", {}).get("anthropic/alwaysLoad") is True, d)
    sp = item["properties"].get("summary") or {}
    check("declare_asks (Asks.md 14): text's description asks for plain words, the id after the name in brackets, the "
          "request in the first 50 characters",
          item["properties"]["text"]["description"] == "One line: what the user must do or decide, in plain words. Name "
          "the thing by what it is; an id of your own goes after the name, in brackets. The first 50 characters must "
          "carry the request.", item["properties"]["text"])
    check("declare_asks: summary is a string with no maxLength (ledgr cuts a long one, a client must not refuse it), "
          "its description begins with the request first (Asks.md 14), then says what it holds",
          sp.get("type") == "string" and "maxLength" not in sp
          and sp.get("description", "").startswith("Begin with the request itself. Required.")
          and "without rereading your reply: exactly what you need from them and in what form, what you have already done "
              "or ruled out, what you will do with each possible answer, the answer you recommend and why, and anything "
              "that cannot be undone." in sp.get("description", "")
          and "Markdown" in sp.get("description", "") and "1,000 characters" in sp.get("description", ""), sp)
    check("descriptions are short and carry the rules (blocking, needed, one line, summary, verbatim, options, pointer, no prose list)",
          len(d["description"]) < 2048 and all(len(t["description"]) < 700 for t in tl[1:]) and all(w in d["description"] for w in
                                                                ("blocking", "needed", "one line", "summary: required on every item", "verbatim", "only for a choice", "pointer line", "list nothing in prose")),
          [len(t["description"]) for t in tl])
    check("declare_asks: only what only the user can give, the go-ahead for a step the task needs that cannot be undone "
          "among it; a step beyond the task an offer; never work you could do yourself, a request to look up, verify or "
          "summarise what you can, or a wait on your own subagents",
          "what only the user can give" in d["description"] and "cut the back and forth" in d["description"]
          and "never to hand the user work: first do all the task needs that you can do yourself and make the choices that "
              "are yours; stop before a step the task needs that cannot be undone, and declare its go-ahead." in d["description"]
          and "never suggestions or offers (a step beyond what you were asked is one: do not take it or declare it, a line of "
              "prose at most)" in d["description"]
          and "go-ahead for that" not in d["description"] and "such a step" not in d["description"]
          and "never work you could do yourself, never a request to look up, verify or summarise what you can" in d["description"]
          and "your own subagents" in d["description"] and "\"I need\"" in d["description"], d["description"])
    check("declare_asks (Asks.md 8.3): a second call adds to the first, repeat_of revises, resolve_asks withdraws; the "
          "pointer line this call returns, only when it returns one",
          "Call it when the reply's work is done; a second call in the turn adds to the first (repeat_of revises an item, "
          "resolve_asks withdraws one). Then end your reply with the pointer line this call returns, only when it returns "
          "one, and list nothing in prose." in d["description"] and "replaces the first" not in d["description"]
          and "Call it once" not in d["description"], d["description"])
    check("declare_asks (Asks.md 15, 17): one ask per decision or hand-over, the related needs in one item, one line "
          "each in its checklist; the description under 2,048 characters",
          "even when you write \"I need\". One ask per decision or hand-over: put related needs into one item, one line "
          "each in its checklist. text: one line." in d["description"] and "numbered checklist" not in d["description"]
          and len(d["description"]) < 2048,
          [len(d["description"]), d["description"]])
    check("repeat_of's description (Asks.md 8.3): revises, confirms or raises again",
          item["properties"]["repeat_of"]["description"] == "The handle (A7) of a recorded ask this item revises (an open "
          "one), confirms (an unconfirmed one) or raises again (a closed one).", item["properties"]["repeat_of"])
    check("resolve_asks' and open_asks' descriptions, word for word (Asks.md 8.3; 18.5: a withdrawal of what your own "
          "work made moot, with why in note)",
          tool["resolve_asks"]["description"] == (
              "Close asks the user has answered or made moot in their latest message, by handle (A4, as open_asks and "
              "declare_asks give them). Call it before declare_asks in the same reply. Never close an ask the user has "
              "not addressed, unless your own work since means you no longer need its answer: then withdraw it and say "
              "why in note; the user can reopen one in the panel. It also withdraws an item you declared and closes an "
              "unconfirmed one that is not a real ask. note: one line on how it was settled, only if it helps. Each "
              "handle gets a result, never an error: resolved, already_closed (with how and the turn), not_recorded "
              "(issued once, no longer found) or unknown (never issued).")
          and tool["open_asks"]["description"] == (
              "This session's asks in ledgr, with handles (A7): each with its state (open and counted, suggestion, "
              "answered, deferred), its level and who recorded it (you, or ledgr's extractor); the unconfirmed ones the "
              "extractor read in your prose; and the ones closed recently, with how. Check it before declaring so you "
              "do not raise one again (pass repeat_of when you must), and refer to an ask by its handle."),
          [tool["resolve_asks"]["description"], tool["open_asks"]["description"]])
    check("open_asks and parked_questions take no parameters",
          all(tool[n]["inputSchema"] == {"type": "object", "additionalProperties": False} for n in ("open_asks", "parked_questions")))
    ra = tool["resolve_asks"]
    check("resolve_asks: handles (strings) required, note optional, loaded upfront (alwaysLoad, like declare_asks), not read-only, the rules in its description",
          ra["inputSchema"]["required"] == ["handles"] and ra["inputSchema"]["properties"]["handles"]["items"] == {"type": "string"}
          and set(ra["inputSchema"]["properties"]) == {"handles", "note"} and ra.get("_meta", {}).get("anthropic/alwaysLoad") is True
          and ra["annotations"]["readOnlyHint"] is False
          and all(w in ra["description"] for w in ("answered or made moot", "before declare_asks", "Never close", "reopen")), ra)
    m = c.req("resources/list")
    check("unknown method: -32601", m.get("error", {}).get("code") == -32601, m)
    c.send({"jsonrpc": "2.0", "method": "notifications/whatever", "params": {}})
    check("unknown notification: no response", c.silent())
    c.send({"jsonrpc": "2.0", "id": 77, "result": {}})
    check("a response from the client: ignored", c.silent())
    c.send("{not json")
    m = c.recv()
    check("malformed JSON: -32700 with id null", m.get("id") is None and m["error"]["code"] == -32700, m)
    c.send({"id": 5, "method": "ping"})
    m = c.recv()
    check("no jsonrpc 2.0: -32600 Invalid Request", m.get("id") == 5 and m["error"]["code"] == -32600, m)
    m = c.req("tools/call", {"name": "nope", "arguments": {}})
    check("unknown tool: -32602", m.get("error", {}).get("code") == -32602 and "nope" in m["error"]["message"], m)
    c.send([{"jsonrpc": "2.0", "id": "b1", "method": "ping"}, {"jsonrpc": "2.0", "method": "notifications/initialized"},
            {"jsonrpc": "2.0", "id": "b2", "method": "ping"}])
    m = c.recv()
    check("a batch: one array with a response per request", isinstance(m, list) and [x["id"] for x in m] == ["b1", "b2"], m)

    print("== protocol: 2026-07-28 (per-request _meta)")
    r = c.req("server/discover", {}, modern_meta())["result"]
    check("server/discover: versions (modern and legacy), tools capability, resultType, serverInfo in _meta",
          r.get("resultType") == "complete" and MODERN in r["supportedVersions"] and "2025-11-25" in r["supportedVersions"]
          and "tools" in r["capabilities"] and r["_meta"]["io.modelcontextprotocol/serverInfo"]["name"] == "ledgr", r)
    r = c.req("tools/list", {}, modern_meta())["result"]
    check("tools/list (modern): resultType, ttlMs, cacheScope, the four tools",
          r.get("resultType") == "complete" and isinstance(r.get("ttlMs"), int) and r.get("cacheScope") in ("public", "private")
          and len(r["tools"]) == 4, r)
    m = c.req("tools/list", {}, modern_meta("1900-01-01"))
    check("unsupported version: -32022 with supported and requested",
          m.get("error", {}).get("code") == -32022 and MODERN in m["error"]["data"]["supported"]
          and m["error"]["data"]["requested"] == "1900-01-01", m)
    m = c.req("tools/list", {}, modern_meta(caps=False))
    check("modern request without clientCapabilities: -32602", m.get("error", {}).get("code") == -32602, m)
    r = c.call("open_asks", {}, modern_meta())
    check("tools/call (modern): resultType complete, text content", r.get("resultType") == "complete" and text(r), r)
    c.send({"jsonrpc": "2.0", "id": "sub1", "method": "subscriptions/listen",
            "params": {"_meta": modern_meta(), "notifications": {"toolsListChanged": True, "resourcesListChanged": True}}})
    m = c.recv()
    check("subscriptions/listen: acknowledged with its id, toolsListChanged only, and held open (no response)",
          m.get("method") == "notifications/subscriptions/acknowledged" and "id" not in m
          and m["params"]["_meta"]["io.modelcontextprotocol/subscriptionId"] == "sub1"
          and m["params"]["notifications"] == {"toolsListChanged": True} and c.silent(), m)
    c.send({"jsonrpc": "2.0", "method": "notifications/cancelled", "params": {"requestId": "sub1"}})
    check("cancelling the subscription: nothing sent, the server goes on", c.silent() and c.req("ping").get("result") == {})

    print("== declare_asks: a valid declaration")
    take_events()
    set_map("t99", SID, 3, prompt_id="p3")
    q = "I stopped because the retry policy is your call."
    items = [{"level": "blocking", "kind": "decide", "text": "Choose the retry policy", "quote": q,
              "options": ["fast", "safe"], "recommended": "safe"},
             {"level": "needed", "kind": "do", "text": "Rotate the staging key"}]
    r = c.call("declare_asks", {"items": items})
    sc, tx = r.get("structuredContent") or {}, text(r)
    check("valid: no error, mapped session, turn 3, first call", not r.get("isError") and sc.get("session_id") == SID
          and sc.get("turn") == 3 and sc.get("synthetic") is False and sc.get("replaces_turn") is False and sc.get("call") == 1, sc)
    check("valid: the pointer line, and it is the result's last line", sc.get("pointer") == "ledgr: 2 items for you, 1 blocking"
          and tx.splitlines()[-1] == sc["pointer"] and "do not list these items in prose" in tx, tx)
    check("valid: no writer, so handles are pending and said so", sc.get("handles") == [None, None] and "pending" in tx, tx)
    check("valid: turn_declared, the two pending (no handle yet), each counted by its level against the threshold",
          sc.get("turn_declared") == [
              {"handle": None, "level": "blocking", "state": "pending", "counted": True, "text": "Choose the retry policy"},
              {"handle": None, "level": "needed", "state": "pending", "counted": True, "text": "Rotate the staging key"}],
          sc.get("turn_declared"))
    evs = take_events()
    ev = evs[0] if len(evs) == 1 else {}
    check("one asks event: source tool, turn 3, prompt p3, terminal t99, envelope",
          len(evs) == 1 and ev.get("type") == "asks" and ev.get("source") == "tool" and ev.get("turn") == 3
          and ev.get("prompt_id") == "p3" and ev.get("terminal") == "t99" and ev.get("session_id") == SID
          and ev.get("v") == 1 and len(ev.get("id", "")) == 36 and ev.get("message_uuid") is None
          and ev.get("passage_hash") is None and ev.get("replaces_turn") is False and ev.get("tool_call") == 1, ev)
    a0, a1 = (ev.get("asks") or [{}, {}])[:2]
    check("event asks: validator shape, level, origin tool, quote kept unverified, hash of the quote, options, recommended",
          a0.get("level") == "blocking" and a0.get("blocking") is True and a0.get("kind") == "decide" and a0.get("origin") == "tool"
          and a0.get("quote") == q and a0.get("quote_verified") is False and a0.get("hash") == sha12(q)
          and a0.get("options") == ["fast", "safe"] and a0.get("recommended") == "safe" and a0.get("repeat_of") is None, a0)
    check("event asks: no quote, hash of the text", a1.get("level") == "needed" and a1.get("quote") is None
          and a1.get("quote_verified") is None and a1.get("hash") == sha12("Rotate the staging key"), a1)
    st = rjson(os.path.join(DATA, "mcp", SID, "3.json"), {})
    check("state file mcp/<sid>/3.json (v 2): call 1, the event id, two asks, the pointer, nothing withdrawn",
          st.get("v") == 2 and st.get("calls") == 1 and st.get("event_ids") == [ev.get("id")] and len(st.get("asks") or []) == 2
          and st.get("pointer") == sc["pointer"] and st.get("withdrawn") == [], st)
    check("state file keeps each ask whole, as the event sent it (options, recommended, every validator field), with its "
          "handle (pending: none yet), its call and settled false",
          strip_entries(st.get("asks")) == ev.get("asks") and st["asks"][0].get("options") == ["fast", "safe"]
          and all(a.get("handle") is None and a.get("call") == 1 and a.get("settled") is False for a in st["asks"])
          and st["asks"][0].get("recommended") == "safe" and st["asks"][1].get("options") == []
          and st["asks"][1].get("recommended") is None
          and all(set(a) >= {"text", "kind", "level", "options", "recommended", "blocking", "quote", "repeat_of",
                             "repeat_of_handle", "hash", "origin", "quote_verified"} for a in st["asks"]), st.get("asks"))

    print("== declare_asks: rejected items")
    set_map("t99", SID, 4)                       # the map moves on: resolved again at this call
    items = [{"level": "urgent", "kind": "do", "text": "Approve it"}, {"level": "needed", "kind": "do", "text": "  "},
             "just a string", {"level": "needed", "kind": "review", "text": "Check the DM link on your phone"},
             {"level": "needed", "kind": "review", "text": "check the DM link on your phone."},
             {"level": "optional", "kind": "do", "text": "Consider a weekly digest"}]
    r = c.call("declare_asks", {"items": items})
    sc, tx = r.get("structuredContent") or {}, text(r)
    rj = {x["item"]: x["reason"] for x in sc.get("rejected") or []}
    check("rejected: unknown level, empty text, not an object, a duplicate, each with its reason",
          "unknown level 'urgent'" in rj.get(1, "") and "text is required" in rj.get(2, "") and rj.get(3) == "not an object"
          and "same text as item 4" in rj.get(5, "") and len(rj) == 4, sc.get("rejected"))
    check("rejected: the rest is recorded (turn 4); an optional item is a suggestion, not counted",
          not r.get("isError") and sc.get("turn") == 4 and [x["item"] for x in sc["items"]] == [4, 6]
          and sc["items"][1]["suggestion"] is True and sc.get("pointer") == "ledgr: 1 item for you"
          and "kept as a suggestion" in tx and "Not recorded:" in tx, tx)
    evs = take_events()
    check("rejected: one event, two asks, reasons on the event", len(evs) == 1 and len(evs[0]["asks"]) == 2
          and len(evs[0].get("rejected") or []) == 4 and evs[0]["replaces_turn"] is False, evs)
    r = c.call("declare_asks", {"items": [{"level": "critical", "kind": "do", "text": "x"}, {"kind": "do"}]})
    check("all rejected: isError, nothing written", r.get("isError") is True and "recorded nothing" in text(r)
          and not spool_files(), text(r))
    r = c.call("declare_asks", {"items": "not a list"})
    check("items not an array: isError", r.get("isError") is True, text(r))

    print("== declare_asks: a second call in the same turn (Asks.md 5.1, 5.2: it adds)")
    st_was = rjson(os.path.join(DATA, "mcp", SID, "4.json"), {})
    r = c.call("declare_asks", {"items": [{"level": "blocking", "kind": "provide", "text": "Paste the staging API key"},
                                          {"level": "needed", "kind": "review", "text": "Check the DM link on your phone"}]})
    sc, tx = r.get("structuredContent") or {}, text(r)
    evs = take_events()
    st = rjson(os.path.join(DATA, "mcp", SID, "4.json"), {})
    check("same turn: replaces_turn false on the result and the event, tool_call 2, this call's two asks only on the event",
          sc.get("replaces_turn") is False and sc.get("call") == 2 and len(evs) == 1 and evs[0].get("replaces_turn") is False
          and evs[0].get("tool_call") == 2 and [a["text"] for a in evs[0]["asks"]] == ["Paste the staging API key", "Check the DM link on your phone"]
          and "added to the items declared earlier in this turn" in tx and "replacing" not in tx, [sc, evs, tx])
    check("same turn: the state counts two calls, two event ids, and holds the union: the same text replaced in place "
          "(call 2), the first call's other ask kept (call 1), the new one appended",
          st.get("v") == 2 and st.get("calls") == 2 and len(st.get("event_ids") or []) == 2
          and [(a["text"], a["call"], a["settled"]) for a in st["asks"]] == [
              ("Check the DM link on your phone", 2, False), ("Consider a weekly digest", 1, False),
              ("Paste the staging API key", 2, False)]
          and st.get("tools", {}).get("declare_asks") == (st_was.get("tools") or {}).get("declare_asks", 0) + 1, st)
    check("same turn: turn_declared holds the whole turn (pending: no writer), the pointer counts its counted rows, not "
          "only this call's",
          [(x["text"], x["state"], x["counted"]) for x in sc.get("turn_declared", [])] == [
              ("Check the DM link on your phone", "pending", True), ("Consider a weekly digest", "pending", False),
              ("Paste the staging API key", "pending", True)]
          and sc.get("pointer") == "ledgr: 2 items for you, 1 blocking" == st.get("pointer")
          and tx.splitlines()[-1] == sc["pointer"], [sc.get("turn_declared"), sc.get("pointer"), tx])
    st_was = st
    r = c.call("declare_asks", {"items": []})
    sc, tx = r.get("structuredContent") or {}, text(r)
    st = rjson(os.path.join(DATA, "mcp", SID, "4.json"), {})
    check("same turn, empty list: records nothing and spools nothing; the earlier items stand, listed and counted",
          not r.get("isError") and not spool_files() and sc.get("event_id") is None and sc.get("call") == 2
          and [x["text"] for x in sc.get("turn_declared", [])] == [a["text"] for a in st_was["asks"]]
          and sc.get("pointer") == "ledgr: 2 items for you, 1 blocking" and "the items declared earlier in this turn stand" in tx
          and "cleared" not in tx and tx.splitlines()[-1] == sc["pointer"], [sc, tx])
    check("...the state file's declaration unchanged (only the gate's mark counts the call)",
          {k: st.get(k) for k in ("asks", "calls", "event_ids", "handles", "pointer", "withdrawn")}
          == {k: st_was.get(k) for k in ("asks", "calls", "event_ids", "handles", "pointer", "withdrawn")}, [st, st_was])
    set_map("t99", SID, 5)
    r = c.call("declare_asks", {"items": []})
    check("new turn, empty list: nothing written, no pointer", not r.get("isError") and not spool_files()
          and "nothing declared" in text(r), text(r))

    print("== declare_asks: the summary (2026-11-23)")
    import ledgr_extract as X
    set_map("t99", SID, 40, prompt_id="p40")
    st40 = os.path.join(DATA, "mcp", SID, "40.json")
    logp = os.path.join(DATA, "log", "mcp.log")
    log0 = os.path.getsize(logp) if os.path.exists(logp) else 0
    r = c.call("declare_asks", {"items": [
        {"level": "blocking", "kind": "decide", "text": "Pick A", "summary": "Answer A or B."},
        {"level": "needed", "kind": "do", "text": "Do B"},
        {"level": "needed", "kind": "do", "text": "Do C", "summary": "  \n\t\r\n "},
        {"level": "needed", "kind": "do", "text": "Do D", "summary": 42},
        "just a string"]}, raw=True)
    sc, tx = r.get("structuredContent") or {}, text(r)
    check("an item without a usable summary (missing, blank, not a string): the call is refused whole, isError",
          r.get("isError") is True and sc.get("ok") is False and sc.get("missing_summary") == [2, 3, 4]
          and sc.get("summary_not_string") == [4] and sc.get("earlier_items_stand") is False
          and sc.get("error") == "every item needs a summary", sc)
    # Asks.md 5.1: a refused declare_asks marks the turn too (the gate), and declares nothing there.
    def mark_only(st, declares):
        return isinstance(st, dict) and st.get("asks") == [] and st.get("calls") == 0 and st.get("event_ids") == [] \
            and (st.get("tools") or {}).get("declare_asks") == declares
    check("...nothing spooled, though item 1 was valid; the turn file is the gate's mark alone (no asks, no call, "
          "declare_asks counted once)", not spool_files() and mark_only(rjson(st40), 1), [spool_files(), rjson(st40)])
    check("...the text names the items (one whose summary is not a string said so, review 7.6) and says in two sentences "
          "what a summary holds, then what to do",
          tx == "ledgr recorded nothing: items 2 and 3 have no summary, and item 4's summary is not a string. Every item needs "
                "one, as text. A summary says exactly what you need from the user and in what form, so they can act on it "
                "without rereading your reply. It also says what you have already done or ruled out, what you will do with "
                "each possible answer, the answer you recommend and why, and anything that cannot be undone. Call "
                "declare_asks again with a summary on every item.", tx)
    check("...one mcp.log line", "refused, no summary on item(s) [2, 3, 4] (not a string: [4]); nothing written"
          in open(logp).read()[log0:])
    r = c.call("declare_asks", {"items": [{"level": "needed", "kind": "do", "text": "Do B"}]}, raw=True)
    check("one item without one: 'item 1 has no summary'", r.get("isError") is True
          and text(r).startswith("ledgr recorded nothing: item 1 has no summary. Every item needs one, as text.") and not spool_files(), text(r))
    r = c.call("declare_asks", {"items": [{"level": "needed", "kind": "do", "text": "Do B", "summary": None},
                                          {"level": "needed", "kind": "do", "text": "Do C", "summary": ["a list"]},
                                          {"level": "needed", "kind": "do", "text": "Do D", "summary": {"md": "x"}}]}, raw=True)
    check("review 7.6: null is no summary; two that are not strings are said together",
          r.get("isError") is True and text(r).startswith("ledgr recorded nothing: item 1 has no summary, and the summaries of "
                                                          "items 2 and 3 are not strings. Every item needs one, as text.")
          and (r.get("structuredContent") or {}).get("summary_not_string") == [2, 3] and not spool_files(), text(r))
    r = c.call("declare_asks", {"items": [{"level": "needed", "kind": "do", "text": "Do B", "summary": "\ufeff"},
                                          {"level": "needed", "kind": "do", "text": "Do C", "summary": "\ufeff\n \ufeff\n"}]}, raw=True)
    check("review 7.4: a summary of only U+FEFF (and U+FEFF lines) is no summary: refused, as the store would keep none",
          r.get("isError") is True and text(r).startswith("ledgr recorded nothing: items 1 and 2 have no summary.")
          and not spool_files() and mark_only(rjson(st40), 4), [text(r), rjson(st40)])
    raw_md = "\r\n  Confirm these rows:\r\n\r\n\r\n- rename `Build-CI` to `ledgr-ci`\n  \n\t\n- delete `release/5.4` (cannot be undone)\r\n"
    long_s = ("A long summary. " * 80).strip()                    # 1,279 characters
    r = c.call("declare_asks", {"items": ["just a string",
                                          {"level": "blocking", "kind": "confirm", "text": "Confirm the pipeline changes",
                                           "summary": raw_md, "quote": "What I'll change, once you confirm."},
                                          {"level": "needed", "kind": "do", "text": "Read the long one", "summary": long_s}]}, raw=True)
    sc, tx = r.get("structuredContent") or {}, text(r)
    evs = take_events()
    ea = evs[0]["asks"] if len(evs) == 1 else [{}, {}]
    want_md = "Confirm these rows:\n\n- rename `Build-CI` to `ledgr-ci`\n\n- delete `release/5.4` (cannot be undone)"
    check("a string among the items is rejected as before, not named as missing a summary: the rest recorded",
          not r.get("isError") and [x["item"] for x in sc.get("items", [])] == [2, 3]
          and [x["reason"] for x in sc.get("rejected", [])] == ["not an object"], sc)
    check("the event's asks carry the summary: line breaks kept, CR LF read as LF, blank-line runs made one, outer space dropped, markdown kept",
          ea[0].get("summary") == want_md, ea[0])
    check("a summary over 1,000 characters: cut at 1,000 and recorded, with a note",
          ea[1].get("summary") == long_s[:1000].rstrip() and "Note: item 3: summary cut at 1,000 characters." in tx, [ea[1].get("summary"), tx])
    st = rjson(st40, {})
    check("the state file keeps each summary as the event sent it", strip_entries(st.get("asks")) == ea and st["asks"][0].get("summary") == want_md, st.get("asks"))
    out = X.tool_asks(st, SID, 40, "Here is the table.\n\nWhat I'll change, once you confirm.")
    check("the Stop settle (ledgr_extract.tool_asks) carries each summary through unchanged",
          [a.get("summary") for a in out] == [want_md, long_s[:1000].rstrip()] and out[0].get("quote_verified") is True, out)
    older = [{k: v for k, v in a.items() if k != "summary"} for a in st["asks"][:1]]
    out = X.tool_asks({"asks": older}, SID, 40, "")
    check("...a declaration without one (an older server) settles with no summary key, so the writer keeps the item's own",
          len(out) == 1 and "summary" not in out[0], out)
    st_before = rjson(st40, {})
    r = c.call("declare_asks", {"items": [{"level": "needed", "kind": "do", "text": "Do E", "summary": 7}]}, raw=True)
    sc = r.get("structuredContent") or {}
    st_after = rjson(st40, {})
    keep = ("calls", "event_ids", "asks", "handles", "pointer")
    check("review 7.6: a refused later call of the turn says the earlier call's items stand, and they do (the state file's "
          "declaration unchanged; only the gate's mark counts the call)",
          r.get("isError") is True and text(r).startswith("ledgr recorded nothing (earlier items of this turn stand): item 1's "
                                                          "summary is not a string. Every item needs one, as text.")
          and sc.get("earlier_items_stand") is True and not spool_files()
          and {k: st_after.get(k) for k in keep} == {k: st_before.get(k) for k in keep}
          and st_after["tools"]["declare_asks"] == st_before["tools"]["declare_asks"] + 1, [text(r), sc, st_before, st_after])
    set_map("t99", SID, 41, prompt_id="p41")
    r = c.call("declare_asks", {"items": [{"level": "needed", "kind": "do", "text": "Do E"}]}, raw=True)
    check("...in the next turn the earlier items are not this turn's: not said",
          r.get("isError") is True and text(r).startswith("ledgr recorded nothing: item 1 has no summary.")
          and (r.get("structuredContent") or {}).get("earlier_items_stand") is False, text(r))

    print("== the gate's mark (Asks.md 5.1): every ledgr tool call marks its turn")
    take_events()
    set_map("t99", SID, 42, prompt_id="p42")
    st42 = os.path.join(DATA, "mcp", SID, "42.json")
    r = c.call("resolve_asks", {"handles": ["A77"]})
    st = rjson(st42)
    check("resolve_asks alone: the turn file made (session, turn, terminal), no asks, no declare call, resolve_asks "
          "counted, nothing spooled",
          not r.get("isError") and isinstance(st, dict) and st.get("session_id") == SID and st.get("turn") == 42
          and st.get("terminal") == "t99" and st.get("asks") == [] and st.get("calls") == 0 and st.get("event_ids") == []
          and st.get("tools") == {"declare_asks": 0, "resolve_asks": 1, "open_asks": 0, "parked_questions": 0}
          and not spool_files(), [st, spool_files()])
    c.call("open_asks")
    c.call("parked_questions")
    c.call("open_asks")
    st = rjson(st42, {})
    check("open_asks and parked_questions mark it too, each call counted",
          st.get("tools") == {"declare_asks": 0, "resolve_asks": 1, "open_asks": 2, "parked_questions": 1}
          and st.get("asks") == [] and not spool_files(), st)
    decl = X.tool_declaration(SID, 42)
    check("ledgr_extract.tool_declaration finds the marked turn (no asks): the Stop's gate",
          isinstance(decl, dict) and decl.get("asks") == [] and X.tool_declaration(SID, 43) is None, decl)
    import providers
    asked, real_call = [], providers.call
    providers.call = lambda *a, **k: asked.append(a) or {"ok": False, "error": "the gate let a model call through"}
    try:
        res = X.extract("I stopped before the cutover. Please decide whether to keep the old cron job running, "
                        "and send me the staging URL.", {"extract": {}}, {}, SID, turn=42)
    finally:
        providers.call = real_call
    check("extract() on the marked turn: source tool, gate tool, no asks, and no model call",
          res.get("source") == "tool" and res.get("gate") == "tool" and res.get("asks") == [] and not asked, [res, len(asked)])
    r = c.call("declare_asks", {"items": [{"level": "needed", "kind": "do", "text": "Rotate the gate key"}]})
    sc = r.get("structuredContent") or {}
    evs = take_events()
    st = rjson(st42, {})
    check("a declare_asks after the marks is the turn's first declaration (replaces_turn false, call 1), as without them",
          not r.get("isError") and sc.get("replaces_turn") is False and sc.get("call") == 1 and len(evs) == 1
          and evs[0].get("replaces_turn") is False and evs[0].get("tool_call") == 1
          and "replacing" not in text(r), [sc, text(r), evs])
    check("...its asks in the file, the marks kept and its own counted",
          st.get("calls") == 1 and [a.get("text") for a in st.get("asks") or []] == ["Rotate the gate key"]
          and st.get("event_ids") == [evs[0].get("id") if evs else None]
          and st.get("tools") == {"declare_asks": 1, "resolve_asks": 1, "open_asks": 2, "parked_questions": 1}, st)
    c.call("open_asks")
    st2 = rjson(st42, {})
    check("a call after the declaration keeps it (asks, calls, event ids), its mark counted",
          {k: st2.get(k) for k in ("asks", "calls", "event_ids", "pointer")} == {k: st.get(k) for k in ("asks", "calls", "event_ids", "pointer")}
          and st2.get("tools", {}).get("open_asks") == 3, st2)
    set_map("t99", SID, 43, prompt_id="p43")
    c.call("open_asks")
    check("the next turn gets its own file; the last turn's stays as it was",
          (rjson(os.path.join(DATA, "mcp", SID, "43.json"), {}).get("tools") or {}).get("open_asks") == 1
          and rjson(st42) == st2, rjson(os.path.join(DATA, "mcp", SID, "43.json")))

    print("== repeats against snapshot.json")
    now = int(time.time() * 1000)

    def ask(h, text_, status, sid=SID, turn=1, **kw):
        it = {"id": "rq_" + h.lower(), "handle": h, "direction": "agent_to_human", "text": text_, "status": status,
              "level": "needed", "kind": "decide", "anchor": {"sessionId": sid, "turn": turn}, "createdTurn": turn,
              "createdAt": now - 3600e3, "updatedAt": now - 3600e3}
        it.update(kw)
        return it

    snap_items = [ask("A5", "Choose the retry policy", "open", options=["fast", "safe"]),
                  ask("A6", "Rotate the staging key", "dismissed", resolvedAt=now - 86400e3),
                  ask("A7", "Old thing", "dismissed", resolvedAt=now - 10 * 86400e3),
                  ask("A8", "Choose the retry policy", "open", sid=OTHER),
                  ask("A9", "Fresh this turn", "open", turn=6),
                  {"id": "rq_q1", "handle": "Q1", "direction": "human_to_agent", "text": "Why is the cache cold?",
                   "status": "open", "anchor": {"sessionId": SID, "turn": 2}}]
    wjson(os.path.join(DATA, "snapshot.json"), {"v": 1, "items": snap_items})
    set_map("t99", SID, 6)
    r = c.call("declare_asks", {"items": [
        {"level": "needed", "kind": "decide", "text": "choose the retry policy."},
        {"level": "blocking", "kind": "do", "text": "Rotate the key now", "repeat_of": "A6"},
        {"level": "needed", "kind": "do", "text": "Old thing"},
        {"level": "needed", "kind": "do", "text": "Something new", "repeat_of": "A99"},
        {"level": "needed", "kind": "do", "text": "Fresh this turn"}]})
    sc, tx = r.get("structuredContent") or {}, text(r)
    evs = take_events()
    ea = evs[0]["asks"] if len(evs) == 1 else [{}] * 5
    check("repeat by text: an open ask (A5) of this session, not another session's (A8)",
          ea[0].get("repeat_of") == "rq_a5" and ea[0].get("repeat_of_handle") == "A5", ea[0])
    check("repeat by handle: repeat_of A6 (dismissed yesterday) is kept", ea[1].get("repeat_of") == "rq_a6"
          and ea[1].get("repeat_of_handle") == "A6", ea[1])
    check("no repeat: dismissed over 7 days ago by its text (A7), an unknown handle (A99)",
          all(e.get("repeat_of") is None for e in ea[2:4]), ea[2:4])
    check("an ask created this turn is known now (Asks.md 5.2): the same text names it (A9)",
          ea[4].get("repeat_of") == "rq_a9" and ea[4].get("repeat_of_handle") == "A9", ea[4])
    check("repeats reported: which item, which handle, its status, how it matched, its effect",
          sc.get("repeats") == [{"item": 1, "of": "A5", "status": "open", "match": "text", "effect": "revised"},
                                {"item": 2, "of": "A6", "status": "dismissed", "match": "handle", "effect": "raised_again"},
                                {"item": 5, "of": "A9", "status": "open", "match": "text", "effect": "revised"}], sc.get("repeats"))
    check("each item's effect (Asks.md 5.2): revised, raised_again with closed {how, turn}, new, new with repeat_result "
          "unknown (A99, never issued: the snapshot has no counter, so not found)",
          [(x.get("effect"), x.get("closed"), x.get("repeat_result")) for x in sc.get("items", [])] == [
              ("revised", None, None), ("raised_again", {"how": "dismissed", "turn": None}, None), ("new", None, None),
              ("new", None, "unknown"), ("revised", None, None)], sc.get("items"))
    check("repeats in the text; the unknown repeat_of said", "same as open A5" in tx
          and "raises A6 again (dismissed by the user): a new item" in tx
          and "repeat_of names no recorded ask (never issued): recorded as new" in tx and "is not an open" not in tx, tx)

    print("== open_asks")
    r = c.call("open_asks")
    sc, tx = r.get("structuredContent") or {}, text(r)
    check("open_asks: this session's open (A9, then A5: the newer created_turn first) and recently dismissed (A6), handles "
          "and levels",
          [x["handle"] for x in sc.get("open", [])] == ["A9", "A5"] and [x["handle"] for x in sc.get("dismissed", [])] == ["A6"]
          and sc["open"][1]["options"] == ["fast", "safe"] and "A5 open needed/decide" in tx and "A8" not in tx and "A7" not in tx, [sc, tx])
    check("open_asks (Asks.md 5.4): each row's state, counted, origin, turn and created_turn; closed of the last 7 days "
          "with how (A6, not A7 of 10 days ago); totals; warnings and notes empty",
          [(x["state"], x["counted"], x["origin"], x["turn"], x["created_turn"]) for x in sc.get("open", [])]
          == [("open", True, "declared", 6, 6), ("open", True, "declared", 1, 1)]
          and sc.get("closed") == [{"handle": "A6", "how": "dismissed", "turn": None, "text": "Rotate the staging key"}]
          and sc.get("totals") == {"counted": 2, "blocking": 0, "suggestions": 0, "answered": 0, "deferred": 0,
                                   "unconfirmed": 0, "listed": 2, "omitted": 0}
          and sc.get("threshold") == "needed" and sc.get("warnings") == [] and sc.get("notes") == []
          and "- A6 dismissed by the user: Rotate the staging key" in tx, [sc, tx])

    print("== parked_questions")
    r = c.call("parked_questions")
    sc = r.get("structuredContent") or {}
    check("no release flag in the store: an empty list and a note naming the expected flag",
          sc.get("questions") == [] and "releasedToAgent" in sc.get("note", "") and not r.get("isError"), sc)
    snap_items += [{"id": "rq_q2", "handle": "Q2", "direction": "human_to_agent", "text": "Should we pin the SDK?",
                    "status": "open", "releasedToAgent": True, "releasedAt": now, "anchor": {"sessionId": SID, "turn": 3, "quote": "pin it"}},
                   {"id": "rq_q3", "handle": "Q3", "direction": "human_to_agent", "text": "Not yet", "status": "open",
                    "releasedToAgent": False, "anchor": {"sessionId": SID, "turn": 3}},
                   {"id": "rq_q4", "handle": "Q4", "direction": "human_to_agent", "text": "Done one", "status": "resolved",
                    "releasedToAgent": True, "anchor": {"sessionId": SID, "turn": 3}},
                   {"id": "rq_q5", "handle": "Q5", "direction": "human_to_agent", "text": "Elsewhere", "status": "open",
                    "releasedToAgent": True, "anchor": {"sessionId": OTHER, "turn": 3}}]
    wjson(os.path.join(DATA, "snapshot.json"), {"v": 1, "items": snap_items})
    r = c.call("parked_questions")
    sc = r.get("structuredContent") or {}
    check("with the flag: only this session's open questions released to the agent (Q2)",
          [x["handle"] for x in sc.get("questions", [])] == ["Q2"] and "note" not in sc and "Q2: Should we pin the SDK?" in text(r), sc)

    print("== resolve_asks (no writer)")
    take_events()
    snap_items += [ask("A3", "Old closed one", "resolved", resolvedAt=now - 3600e3),
                   ask("A4", "Pick the font", "answered", answer="serif")]
    wjson(os.path.join(DATA, "snapshot.json"), {"v": 1, "items": snap_items})
    r = c.call("resolve_asks", {"handles": ["a5", "[A4]", "A6", "A3", "A99", "A8", "Q1", "A5"],
                                "note": "  The user picked\n  safe.  "})
    sc, tx = r.get("structuredContent") or {}, text(r)
    check("resolve: open A5 and answered A4 resolved; dismissed A6 and resolved A3 already closed; A99 and another "
          "session's A8 unknown (an older snapshot: no counter, so with a reason); Q1 not an ask; duplicates and case "
          "folded; not an error",
          not r.get("isError") and sc.get("ok") is True and sc.get("resolved") == ["A5", "A4"]
          and sc.get("already_closed") == ["A6", "A3"] and sc.get("unknown") == ["A99", "A8"] and sc.get("not_asks") == ["Q1"]
          and sc.get("not_recorded") == [] and sc.get("session_id") == SID and sc.get("turn") == 6, sc)
    check("resolve (Asks.md 5.3): one result per handle, in order, with how for the closed ones and the reason for the "
          "unknown ones",
          [(x["handle"], x["result"], x.get("how")) for x in sc.get("results", [])] == [
              ("A5", "resolved", None), ("A4", "resolved", None), ("A6", "already_closed", "dismissed"),
              ("A3", "already_closed", "person"), ("A99", "unknown", None), ("A8", "unknown", None), ("Q1", "not_an_ask", None)]
          and all("no handle counter" in x.get("reason", "") for x in sc["results"] if x["result"] == "unknown"), sc.get("results"))
    evs = take_events()                          # two files in the same ms sort by their random part
    byh = {e.get("handle"): e for e in evs}
    e5, e4 = byh.get("A5", {}), byh.get("A4", {})
    check("resolve: one act event per resolved ask, with the contract fields (actor agent, handle, turn, note)",
          len(evs) == 2 and all(e.get("type") == "act" and e.get("action") == "resolve" and e.get("arg") is None
                                and e.get("actor") == "agent" and e.get("session_id") == SID and e.get("terminal") == "t99"
                                and e.get("turn") == 6 and e.get("note") == "The user picked safe." and e.get("v") == 1
                                and len(e.get("id", "")) == 36 for e in evs)
          and (e5.get("item"), e5.get("handle"), e4.get("item"), e4.get("handle")) == ("rq_a5", "A5", "rq_a4", "A4")
          and sc.get("event_ids") == [e5.get("id"), e4.get("id")], evs)
    check("resolve: the text names each list, the question, and that no writer has applied it yet",
          "ledgr closed A5, A4 as resolved by the agent (turn 6)" in tx
          and "Already closed: A6 (dismissed by the user), A3 (closed by the user)." in tx
          and "Unknown: A99 (not found: snapshot.json carries no handle counter" in tx and "Not an ask: Q1." in tx
          and "Q1 is a parked question" in tx and "has not applied" in tx and sc.get("writer") == "timeout"
          and [w["code"] for w in sc.get("warnings", [])] == ["writer_behind"], tx)
    r = c.call("resolve_asks", {"handles": ["A99"]})
    sc = r.get("structuredContent") or {}
    check("resolve: only an unknown handle: reported, not an error, nothing written",
          not r.get("isError") and sc.get("resolved") == [] and sc.get("unknown") == ["A99"] and sc.get("writer") is None
          and "closed nothing" in text(r) and not spool_files(), [sc, text(r)])
    r = c.call("resolve_asks", {"handles": [5, "A5"]})
    r2 = c.call("resolve_asks", {})
    check("resolve: handles not an array of strings, or missing: isError, nothing written",
          r.get("isError") is True and r2.get("isError") is True and not spool_files(), [text(r), text(r2)])
    snap_items[:] = [it for it in snap_items if it.get("handle") not in ("A3", "A4")]
    wjson(os.path.join(DATA, "snapshot.json"), {"v": 1, "items": snap_items})
    check("server 1 exits 0 when stdin closes", c.close() == 0)

    print("== handles from the writer")
    take_events()
    fw = FakeWriter()
    fw.start()
    c = Client(wait_ms=3000)
    c.init()
    set_map("t99", SID, 7)
    r1 = c.call("declare_asks", {"items": [{"level": "blocking", "kind": "decide", "text": "Pick the region"},
                                           {"level": "needed", "kind": "do", "text": "Enable billing alerts"}]})
    s1 = r1.get("structuredContent") or {}
    check("the writer applied it: handles A10 and A11 (after A9), in the text", s1.get("handles") == ["A10", "A11"]
          and s1.get("writer") == "applied" and "- A10 blocking/decide: Pick the region" in text(r1), [s1.get("handles"), text(r1)])
    r2 = c.call("declare_asks", {"items": [{"level": "blocking", "kind": "decide", "text": "Pick the region"},
                                           {"level": "needed", "kind": "provide", "text": "Send the invoice address"}]})
    s2 = r2.get("structuredContent") or {}
    declare_example[0] = s2
    snap = rjson(os.path.join(DATA, "snapshot.json"), {})
    open7 = sorted(it["handle"] for it in snap.get("items", []) if it.get("direction") == "agent_to_human"
                   and it["anchor"]["sessionId"] == SID and it.get("createdTurn") == 7)
    check("same turn again (it adds): the re-declared ask keeps its handle (A10), the new one is A12, and A11, which the "
          "second call does not name, stays open",
          s2.get("handles") == ["A10", "A12"] and s2.get("replaces_turn") is False and open7 == ["A10", "A11", "A12"],
          [s2.get("handles"), open7])
    check("...turn_declared holds all three, open and counted, in the file's order; the pointer counts all three",
          [(x["handle"], x["level"], x["state"], x["counted"]) for x in s2.get("turn_declared", [])]
          == [("A10", "blocking", "open", True), ("A11", "needed", "open", True), ("A12", "needed", "open", True)]
          and s2.get("pointer") == "ledgr: 3 items for you, 1 blocking" and text(r2).splitlines()[-1] == s2["pointer"]
          and "Declared in this turn and still open: A10 blocking; A11 needed; A12 needed." in text(r2),
          [s2.get("turn_declared"), s2.get("pointer"), text(r2)])
    st = rjson(os.path.join(DATA, "mcp", SID, "7.json"), {})
    check("state file records the last call's handles, and each entry its own",
          st.get("handles") == ["A10", "A12"] and [a.get("handle") for a in st.get("asks", [])] == ["A10", "A11", "A12"]
          and [a.get("call") for a in st["asks"]] == [2, 1, 2] and st.get("pointer") == s2["pointer"], st)
    # The person closes A11 in the panel (their own act, no actor): it leaves turn_declared, not the file.
    S_ = __import__("ledgr_spool")
    S_.act("t99", SID, item="rq_11", action="resolve", actor=None, handle=None)
    deadline = time.monotonic() + 3
    while spool_files() and time.monotonic() < deadline:
        time.sleep(0.02)
    r3 = c.call("declare_asks", {"items": []})
    s3 = r3.get("structuredContent") or {}
    check("an ask of the turn the person closed is left out of turn_declared and the pointer (an empty call: nothing spooled)",
          [x["handle"] for x in s3.get("turn_declared", [])] == ["A10", "A12"] and s3.get("pointer") == "ledgr: 2 items for you, 1 blocking"
          and s3.get("event_id") is None and [a.get("handle") for a in rjson(os.path.join(DATA, "mcp", SID, "7.json"), {}).get("asks", [])]
          == ["A10", "A11", "A12"], [s3, text(r3)])
    fw.acts.clear()
    r = c.call("resolve_asks", {"handles": ["A10"]})
    sc = r.get("structuredContent") or {}
    st = rjson(os.path.join(DATA, "mcp", SID, "7.json"), {})
    check("resolve_asks withdraws the turn's entry it closes (Asks.md 5.1): out of the file's asks, into withdrawn",
          [a.get("handle") for a in st.get("asks", [])] == ["A11", "A12"] and st.get("withdrawn") == ["A10"], st)
    snap = rjson(os.path.join(DATA, "snapshot.json"), {})
    a10 = next((c for c in ((snap.get("asks") or {}).get(SID) or {}).get("closed", []) if c.get("h") == "A10"), {})
    ev = fw.acts[-1] if fw.acts else {}
    check("resolve with a writer: applied, said without the pending line; A10 resolved by the agent (out of items, into "
          "asks[sid].closed, as snapshot() writes it)",
          sc.get("resolved") == ["A10"] and sc.get("writer") == "applied" and "has not applied" not in text(r)
          and a10.get("how") == "agent" and a10.get("turn") == 7
          and not any(it.get("handle") == "A10" for it in snap.get("items", [])), [sc, a10])
    check("resolve: no note, no note key; the turn is the map's (7)", ev.get("turn") == 7 and "note" not in ev
          and ev.get("handle") == "A10" and ev.get("actor") == "agent", ev)
    r = c.call("resolve_asks", {"handles": ["A10"]})
    sc = r.get("structuredContent") or {}
    check("resolve the same handle again: already closed, from the snapshot's closed asks (how agent, turn 7), no event",
          sc.get("already_closed") == ["A10"] and sc.get("results") == [{"handle": "A10", "result": "already_closed",
                                                                         "how": "agent", "turn": 7}]
          and sc.get("resolved") == [] and len(fw.acts) == 1 and "A10 (closed by the agent at turn 7)" in text(r), [sc, text(r)])
    r = c.call("resolve_asks", {"handles": ["A9999", "A2"]})
    sc = r.get("structuredContent") or {}
    check("with the writer's counter (asks[sid].next): a handle at or past it is unknown (never issued), one below it "
          "found nowhere is not_recorded (issued once, no longer recorded); no reason, no event",
          sc.get("results") == [{"handle": "A9999", "result": "unknown"}, {"handle": "A2", "result": "not_recorded"}]
          and sc.get("unknown") == ["A9999"] and sc.get("not_recorded") == ["A2"] and len(fw.acts) == 1
          and "Not recorded: A2 (issued once, no longer recorded)." in text(r) and "Unknown: A9999 (never issued)." in text(r),
          [sc, text(r)])
    r = c.call("declare_asks", {"items": [{"level": "needed", "kind": "do", "text": "Tag the release"}]})
    s4 = r.get("structuredContent") or {}
    check("a later call of the turn: the withdrawn A10 and the closed A11 are not in turn_declared, the rest is",
          [x["handle"] for x in s4.get("turn_declared", [])] == ["A12", "A13"] and s4.get("pointer") == "ledgr: 2 items for you",
          s4.get("turn_declared"))

    print("== the Stop settles each declared entry once (Asks.md 5.1)")
    import ledgr_extract as X
    decl = X.tool_declaration(SID, 7)
    out = X.tool_asks(decl, SID, 7, "")
    check("the Stop re-emits every unsettled entry of the turn (A11 the person closed included: the store leaves a closed "
          "one untouched), the withdrawn A10 not",
          [a["text"] for a in out] == ["Enable billing alerts", "Send the invoice address", "Tag the release"], out)
    check("settle_declared marks exactly the entries the Stop took", X.settle_declared(SID, 7, X.unsettled(decl)) == 3
          and all(a.get("settled") is True for a in rjson(os.path.join(DATA, "mcp", SID, "7.json"), {}).get("asks", [])))
    check("a second Stop of the turn (a `!` reply) re-emits nothing already settled",
          X.unsettled(X.tool_declaration(SID, 7)) == [] and X.tool_asks(X.tool_declaration(SID, 7), SID, 7, "") == [])
    r = c.call("declare_asks", {"items": [{"level": "blocking", "kind": "provide", "text": "Send the signing key"},
                                          {"level": "needed", "kind": "provide", "text": "Send the invoice address", "quote": "x"}]})
    st = rjson(os.path.join(DATA, "mcp", SID, "7.json"), {})
    check("a declaration after the Stop: its entries unsettled again (a re-declared one too, in place), the rest settled",
          [(a["text"], a["settled"]) for a in st.get("asks", [])] == [
              ("Enable billing alerts", True), ("Send the invoice address", False), ("Tag the release", True),
              ("Send the signing key", False)]
          and [a["text"] for a in X.tool_asks(X.tool_declaration(SID, 7), SID, 7, "")] == ["Send the invoice address", "Send the signing key"], st)
    taken = X.unsettled(X.tool_declaration(SID, 7))
    c.call("declare_asks", {"items": [{"level": "needed", "kind": "provide", "text": "Send the signing key"}]})
    check("settle_declared leaves an entry a later call replaced meanwhile unsettled",
          X.settle_declared(SID, 7, taken) == 1
          and [(a["text"], a["settled"]) for a in rjson(os.path.join(DATA, "mcp", SID, "7.json"), {}).get("asks", [])]
          == [("Enable billing alerts", True), ("Send the invoice address", True), ("Tag the release", True),
              ("Send the signing key", False)])
    # A turn file from a server started before this build (v 1): every entry re-emitted at every Stop, never marked;
    # a declaration into it reads its handles from `handles` and writes it as v 2.
    set_map("t99", SID, 8)
    v1 = {"v": 1, "session_id": SID, "terminal": "t99", "turn": 8, "calls": 1, "event_ids": ["e-old"], "synthetic": False,
          "pointer": "ledgr: 1 item for you", "handles": ["A12"],
          "asks": [{"text": "Send the invoice address", "level": "needed", "kind": "provide", "quote": None, "options": [],
                    "recommended": None, "blocking": False, "repeat_of": None, "repeat_of_handle": None,
                    "hash": sha12("Send the invoice address"), "origin": "tool", "quote_verified": None, "summary": "S."}]}
    wjson(os.path.join(DATA, "mcp", SID, "8.json"), v1)
    d8 = X.tool_declaration(SID, 8)
    check("a v 1 turn file: every entry re-emitted, and settle_declared changes nothing",
          [a["text"] for a in X.tool_asks(d8, SID, 8, "")] == ["Send the invoice address"]
          and X.settle_declared(SID, 8, X.unsettled(d8)) == 0 and rjson(os.path.join(DATA, "mcp", SID, "8.json")) == v1)
    r = c.call("declare_asks", {"items": [{"level": "blocking", "kind": "decide", "text": "Pick the invoice template"}]})
    s8 = r.get("structuredContent") or {}
    st = rjson(os.path.join(DATA, "mcp", SID, "8.json"), {})
    check("...a declare_asks into it: v 2, the old entry with the handle its `handles` held (A12), unsettled; calls 2; "
          "turn_declared and the pointer count both",
          st.get("v") == 2 and [(a["text"], a.get("handle"), a.get("settled")) for a in st.get("asks", [])] == [
              ("Send the invoice address", "A12", False), ("Pick the invoice template", "A15", False)]
          and st.get("calls") == 2 and st.get("event_ids", [])[0] == "e-old" and st.get("withdrawn") == []
          and [x["handle"] for x in s8.get("turn_declared", [])] == ["A12", "A15"]
          and s8.get("pointer") == "ledgr: 2 items for you, 1 blocking", [st, s8])
    # An entry whose handle stayed pending (the writer had not applied its call in time) gets it at a later call,
    # from the session's ask with its text anchored at this turn; resolve_asks finds it the same way.
    p8 = os.path.join(DATA, "mcp", SID, "8.json")
    st = rjson(p8, {})
    st["asks"][1]["handle"] = None
    wjson(p8, st)
    r = c.call("declare_asks", {"items": []})
    s8 = r.get("structuredContent") or {}
    check("a pending handle is filled at the next call (A15), and turn_declared names it",
          [a.get("handle") for a in rjson(p8, {}).get("asks", [])] == ["A12", "A15"]
          and [x["handle"] for x in s8.get("turn_declared", [])] == ["A12", "A15"], [rjson(p8), s8.get("turn_declared")])
    st = rjson(p8, {})
    st["asks"][1]["handle"] = None
    wjson(p8, st)
    c.call("resolve_asks", {"handles": ["A15"]})
    st = rjson(p8, {})
    check("...and resolve_asks withdraws an entry whose handle was pending",
          [a.get("text") for a in st.get("asks", [])] == ["Send the invoice address"] and st.get("withdrawn") == ["A15"], st)
    # The review's finding (2026-12-07): an ask the person marks Done while the turn runs, declared again by its text
    # or by a repeat_of naming the closed handle, is a new item (raised_again): a fresh entry of the turn file, the
    # closed handle's entry gone as a withdrawn one; turn_declared and the pointer count the new one; the Stop
    # re-emits the new entry alone. (What the real store then holds: fixtures/corpus/redeclare-after-done.json and
    # redeclare-closed-repeat-of.json.)
    set_map("t99", SID, 30)
    p9 = os.path.join(DATA, "mcp", SID, "30.json")
    r = c.call("declare_asks", {"items": [{"level": "needed", "kind": "provide", "text": "Send the newsletter API key",
                                           "quote": "Signups queue until the key is there."}]})
    h1 = ((r.get("structuredContent") or {}).get("handles") or [None])[0]
    S_.act("t99", SID, item="rq_" + str(h1)[1:], action="resolve", actor=None, handle=None)
    deadline = time.monotonic() + 3
    while spool_files() and time.monotonic() < deadline:
        time.sleep(0.02)
    r = c.call("declare_asks", {"items": [{"level": "needed", "kind": "provide", "text": "Send the newsletter API key",
                                           "quote": "The key is still missing."}]})
    sc = r.get("structuredContent") or {}
    st = rjson(p9, {})
    h2 = (sc.get("handles") or [None])[0]
    check("re-declared after the person's Done: effect raised_again under a new handle; the turn file's fresh entry has it, "
          "the closed one's entry is gone and its handle withdrawn; turn_declared and the pointer count the new one",
          h1 and h2 and h2 != h1 and sc.get("items", [{}])[0].get("effect") == "raised_again"
          and [(e.get("handle"), e.get("call")) for e in st.get("asks", [])] == [(h2, 2)] and st.get("withdrawn") == [h1]
          and [x["handle"] for x in sc.get("turn_declared", [])] == [h2] and sc.get("pointer") == "ledgr: 1 item for you",
          [h1, h2, sc, st])
    out = X.tool_asks(X.tool_declaration(SID, 30), SID, 30, "Signups queue until the key is there. The key is still missing.")
    check("...the Stop re-emits the new entry alone, its quote verified (the store settles it, not the closed one: test_store)",
          len(out) == 1 and out[0]["quote"] == "The key is still missing." and out[0]["quote_verified"] is True, out)
    fw.stop = True
    fw.join(2)
    check("server 2 exits 0", c.close() == 0)
    take_events()
    unconfirmed_section()
    results_section()
    below_setting_section()
    plain_words_section()
    many_asks_section()
    leads_to_section()
    checklist_section()
    typed_checklist_section()
    list_back_section()
    away_section()

    print("== the writer not applying events (2026-11-19)")
    # The writer held a fresh claim and applied nothing for hours, and declare_asks still said the items
    # would appear in the panel. writer_state reads the spool's times, store.json's, and the claim Herdr
    # saved in shared.json (LEDGR_DATA's parent here, as Herdr's home is ledgr-data's).
    spool, store, shared = os.path.join(DATA, "spool"), os.path.join(DATA, "store.json"), os.path.join(ROOT, "shared.json")
    os.makedirs(spool, exist_ok=True)
    wjson(store, {"v": 1})
    src = open(SERVER, encoding="utf-8").read()
    wjs = open(os.path.join(os.path.dirname(BIN), "writer.js"), encoding="utf-8").read()
    m1, m2 = re.search(r"^WRITER_STALL_S = (\d+)$", src, re.M), re.search(r"^export const PASS_STUCK_MS = (\d+);$", wjs, re.M)
    check("WRITER_STALL_S is writer.js PASS_STUCK_MS", m1 and m2 and int(m1.group(1)) * 1000 == int(m2.group(1)), [m1 and m1.group(0), m2 and m2.group(0)])

    def queued(age):
        t = time.time() - age
        p = os.path.join(spool, f"{int(t * 1000)}-prompt-1-{os.urandom(3).hex()}.json")
        wjson(p, {"v": 1, "id": os.urandom(4).hex(), "type": "prompt"})
        os.utime(p, (t, t))

    def store_age(age):
        t = time.time() - age
        os.utime(store, (t, t))

    c = Client(wait_ms=2000)
    c.init()
    set_map("t99", SID, 9)
    ask9 = [{"level": "blocking", "kind": "decide", "text": "Pick the cache size"}]
    queued(20)
    store_age(60)
    t0 = time.monotonic()
    r = c.call("declare_asks", {"items": ask9})
    dt, sc, tx = time.monotonic() - t0, r.get("structuredContent") or {}, text(r)
    check("behind (an event 20 s old, nothing written since): not waited for, said as behind, no word of a stall",
          sc.get("writer") == "idle" and (sc.get("writer_status") or {}).get("state") == "behind" and dt < 1.5
          and "Handles are pending: ledgr's writer is behind (the oldest queued event is 20 s old)" in tx and "not applying" not in tx
          and sc.get("ok") is True and not r.get("isError") and tx.splitlines()[-1] == sc.get("pointer"), [sc, tx, dt])
    take_events()
    queued(300)
    queued(200)
    store_age(400)
    t0 = time.monotonic()
    r = c.call("declare_asks", {"items": ask9})
    dt, sc, tx = time.monotonic() - t0, r.get("structuredContent") or {}, text(r)
    ws = sc.get("writer_status") or {}
    check("stalled (events 5 min old, store.json older): ok and not an error (a retry changes nothing), handles null, not waited for",
          sc.get("ok") is True and not r.get("isError") and sc.get("writer") == "stalled" and sc.get("handles") == [None] and dt < 1.5
          and sc.get("pointer") == "ledgr: 1 item for you, 1 blocking" and len(spool_files()) == 3, [sc, dt])
    check("stalled: writer_status has the numbers (3 queued, ours included; the oldest 300 s; store.json 400 s) and why",
          ws.get("state") == "stalled" and ws.get("queued") == 3 and 299 < (ws.get("oldest_s") or 0) < 330
          and (ws.get("store_s") or 0) > 399 and "the oldest for 5 min" in (ws.get("why") or ""), ws)
    check("stalled: the text says the writer is not applying, the items are queued and not shown, and to tell the user and list them",
          "ledgr's writer is not applying events (3 events queued, the oldest for 5 min, and store.json last written 7 min ago)." in tx
          and "These items are queued, not shown to the user: the panel does not have them." in tx
          and "Tell the user in your reply that ledgr's writer is not applying events (relaunching Herdr restarts it; nothing queued is lost)" in tx
          and "list these items in your reply this time" in tx and "Handles are pending" not in tx and "do not list these items in prose" not in tx
          and tx.splitlines()[-2:] == ["Tell the user what the warnings say, list these items in your reply, then end it with the pointer line.", "ledgr: 1 item for you, 1 blocking"]
          and [w["code"] for w in sc.get("warnings", [])] == ["writer_stalled"], tx)
    take_events()
    queued(300)
    store_age(10)
    r = c.call("declare_asks", {"items": ask9})
    sc, tx = r.get("structuredContent") or {}, text(r)
    check("an old event, but store.json written since it arrived (the writer moves): waited for as usual, not stalled",
          sc.get("writer") == "timeout" and (sc.get("writer_status") or {}).get("state") == "ok" and "not applying" not in tx
          and "Handles are pending: ledgr's writer has not applied the event yet" in tx, [sc, tx])
    take_events()
    snap_path = os.path.join(DATA, "snapshot.json")
    snap = rjson(snap_path, {"v": 1, "items": []})
    snap["items"].append({"id": "rq_a30", "handle": "A30", "direction": "agent_to_human", "text": "Pick the port", "level": "blocking",
                          "kind": "decide", "status": "open", "origin": "tool", "anchor": {"sessionId": SID, "turn": 9}})
    wjson(snap_path, snap)
    queued(300)
    store_age(400)
    r = c.call("resolve_asks", {"handles": ["A30"]})
    sc, tx = r.get("structuredContent") or {}, text(r)
    check("resolve_asks, stalled: closed as asked (its event queued), the text says so and to tell the user; ok, not an error",
          sc.get("resolved") == ["A30"] and sc.get("writer") == "stalled" and (sc.get("writer_status") or {}).get("state") == "stalled"
          and "ledgr's writer is not applying events (2 events queued, the oldest for 5 min" in tx
          and "These closures are queued: the panel still shows the asks open." in tx
          and "Tell the user in your reply that ledgr's writer is not applying events" in tx and "has not applied this yet" not in tx
          and sc.get("ok") is True and not r.get("isError"), [sc, tx])
    take_events()
    queued(20)
    store_age(60)
    r = c.call("resolve_asks", {"handles": ["A30"]})
    sc, tx = r.get("structuredContent") or {}, text(r)
    check("resolve_asks, behind: said as behind, no word of a stall",
          sc.get("writer") == "idle" and "ledgr's writer is behind (the oldest queued event is 20 s old); the panel shows them closed once it applies them." in tx
          and "not applying" not in tx, [sc, tx])
    # The claim counts only when an event waits (over 5 s old, store.json not written since it arrived):
    # a claim is as old as the writer's last beat, hours old after the machine slept while the writer works
    # (2026-11-19 review: a claim 2 h old over an empty spool read as stalled).
    def claim_case(claim, ages=(30,), store=60, raw=None):
        take_events()
        for a in ages:
            queued(a)
        store_age(store)
        if raw is not None:
            open(shared, "w").write(raw)
        elif claim is None:
            wjson(shared, {"layout": "custom"})
        else:
            wjson(shared, {"layout": "custom", "ledgr.writer": claim})
        r = c.call("declare_asks", {"items": ask9})
        return r.get("structuredContent") or {}, text(r)

    now_ms = int(time.time() * 1000)
    sc, tx = claim_case({"id": "w1", "by": "my-tabs", "at": now_ms - 7200000, "done": now_ms - 3000}, ages=(), store=3)
    check("after a sleep: a claim 2 h old, nothing waiting, store.json written 3 s ago: waited for as usual, not stalled",
          sc.get("writer") == "timeout" and (sc.get("writer_status") or {}).get("state") == "ok" and "not applying" not in tx, [sc, tx])
    sc, tx = claim_case({"id": "w1", "by": "my-tabs", "at": now_ms - 7200000}, ages=(1,), store=3)
    check("...and with an event 1 s old: still not stalled", sc.get("writer") != "stalled" and "not applying" not in tx, [sc, tx])
    sc, tx = claim_case({"id": "w2", "by": "my-tabs", "at": now_ms, "pass": {"at": now_ms - 2000, "step": "start: store.json", "since": now_ms - 2000}},
                        ages=(600, 600, 600), store=86400)
    check("just relaunched with a backlog (events 10 min old, store.json a day old, the writer starting 2 s): behind, not stalled",
          sc.get("writer") == "idle" and (sc.get("writer_status") or {}).get("state") == "behind" and "writer is behind" in tx
          and "not applying" not in tx, [sc, tx])
    sc, tx = claim_case(None, raw='{"ledgr.writer": {"id": "w", "by": "my-t')
    check("shared.json caught mid-write, an event waiting 30 s: behind (the claim is not known), not \"no writer\"",
          sc.get("writer") == "idle" and "no writer holds the role" not in tx, [sc, tx])
    sc, tx = claim_case({"id": "w1", "by": "my-tabs", "at": now_ms, "pass": {"at": now_ms - 200000, "step": "save: store.json mv", "since": now_ms - 200000}})
    cl = (sc.get("writer_status") or {}).get("claim") or {}
    check("a fresh claim whose pass has waited 200 s in one step, an event waiting 30 s: stalled, with the step",
          sc.get("writer") == "stalled" and "ledgr's writer is not applying events (its writer (my-tabs) has waited 3 min in save: store.json mv)" in tx
          and cl.get("by") == "my-tabs" and cl.get("step") == "save: store.json mv" and 199 < (cl.get("step_s") or 0) < 230, [sc, tx])
    sc, tx = claim_case({"id": "w1", "by": "my-tabs", "at": now_ms - 400000})
    check("a claim nobody renewed for 7 min, an event waiting 30 s: stalled", sc.get("writer") == "stalled"
          and "its writer (my-tabs) has not renewed its claim for 7 min" in tx, tx)
    sc, tx = claim_case(None)
    check("Herdr's shared state holds no claim, an event waiting 30 s: stalled, no writer", sc.get("writer") == "stalled"
          and "no writer holds the role" in tx, tx)
    sc, tx = claim_case({"id": "w1", "by": "my-tabs", "at": now_ms, "fault": "stuck …",
                         "stall": {"at": now_ms - 300000, "step": "save: store.json mv", "ms": 95000, "ok": False, "kind": "pass", "retryAt": now_ms + 60000, "tries": 3}})
    check("a writer backing off (its claim fresh, no pass), an event waiting 30 s: stalled", sc.get("writer") == "stalled"
          and "its writer (my-tabs) is stuck in save: store.json mv and waits before it tries again" in tx, tx)
    sc, tx = claim_case({"id": "w1", "by": "my-tabs", "at": now_ms - 400000}, ages=())
    check("the same stale claim with nothing waiting: not stalled", sc.get("writer") == "timeout" and "not applying" not in tx, [sc, tx])
    sc, tx = claim_case({"id": "w1", "by": "my-tabs", "at": now_ms, "done": now_ms - 1000,
                         "stall": {"at": now_ms - 300000, "step": "save: store.json mv", "ms": 95000, "ok": True, "kind": "pass"}}, ages=(), store=60)
    check("a fresh, moving claim (a stall it came back from): waited for as usual, not stalled",
          sc.get("writer") == "timeout" and "not applying" not in tx, [sc, tx])
    os.unlink(shared)
    snap["items"] = [it for it in snap["items"] if it.get("handle") != "A30"]
    wjson(snap_path, snap)
    os.unlink(store)
    check("server 3 exits 0", c.close() == 0)
    take_events()

    print("== identity")
    wjson(os.path.join(DATA, "store.json"), {"v": 1, "sessions": {"herdr:t42": {"sessionId": "herdr:t42", "turn": 7}}})
    c = Client(terminal="t42")
    c.init()
    r = c.call("declare_asks", {"items": [{"level": "needed", "kind": "confirm", "text": "Confirm the deploy window"}]})
    sc, tx = r.get("structuredContent") or {}, text(r)
    evs = take_events()
    check("no map entry: the synthetic session herdr:t42 at the store's turn 7, said in the result",
          not r.get("isError") and sc.get("session_id") == "herdr:t42" and sc.get("synthetic") is True and sc.get("turn") == 7
          and "herdr:t42" in tx and "no ledgr hook has mapped terminal t42" in tx, [sc, tx])
    check("no map entry: the event goes to herdr:t42 on terminal t42, marked synthetic",
          len(evs) == 1 and evs[0]["session_id"] == "herdr:t42" and evs[0]["terminal"] == "t42" and evs[0]["turn"] == 7
          and evs[0].get("synthetic") is True and "agent" not in evs[0], evs)
    set_map("t42", SID2, 2)
    r = c.call("declare_asks", {"items": [{"level": "needed", "kind": "confirm", "text": "Confirm the deploy window"}]})
    sc = r.get("structuredContent") or {}
    evs = take_events()
    check("the hook maps the terminal later: the next call resolves the real session (no restart)",
          sc.get("session_id") == SID2 and sc.get("synthetic") is False and sc.get("turn") == 2 and "note" not in sc
          and len(evs) == 1 and evs[0]["session_id"] == SID2, sc)
    c.close()

    sleeper = subprocess.Popen(["/bin/sleep", "30"])
    try:
        set_map("t77", SID2, 3, owner_pid=sleeper.pid, owner_comm="sleep")
        c = Client(terminal="t77")
        c.init()
        tf3 = os.path.join(DATA, "mcp", SID2, "3.json")
        tf3_before = rjson(tf3)
        r = c.call("declare_asks", {"items": [{"level": "needed", "kind": "do", "text": "Anything"}]})
        c.call("open_asks")
        check("another live agent process owns the terminal: refused, nothing written (no spool event; the turn file, "
              "the gate's mark, neither made nor changed: Asks.md 5.1)",
              r.get("isError") is True and "another agent process" in text(r) and not spool_files()
              and rjson(tf3) == tf3_before, [text(r), tf3_before, rjson(tf3)])
        c.close()
    finally:
        sleeper.kill()
        sleeper.wait()
    set_map("t76", SID2, 3)                      # owned by this test process
    c = Client(terminal="t76", child=True)
    c.init()
    r = c.call("declare_asks", {"items": [{"level": "needed", "kind": "do", "text": "Anything"}]})
    check("a child agent (the owner's program again between the owner and us): refused, nothing written",
          r.get("isError") is True and "another agent process" in text(r) and not spool_files(), text(r))
    c.close()
    dead = subprocess.Popen(["/usr/bin/true"])
    dead.wait()
    set_map("t78", SID2, 3, owner_pid=dead.pid, owner_comm="claude")
    c = Client(terminal="t78")
    c.init()
    r = c.call("declare_asks", {"items": [{"level": "needed", "kind": "do", "text": "Anything"}]})
    sc = r.get("structuredContent") or {}
    check("the map's agent process is gone: the synthetic session, with the reason",
          sc.get("session_id") == "herdr:t78" and "is gone" in sc.get("note", ""), sc)
    take_events()
    c.close()
    set_map("t79", SID2, 3, owner_pid=0, config_dir="/Users/someone/.claude-work")
    c = Client(terminal="t79", extra={"CLAUDE_CONFIG_DIR": os.path.join(ROOT, ".claude-alt")})
    c.init()
    r = c.call("declare_asks", {"items": [{"level": "needed", "kind": "do", "text": "Anything"}]})
    sc = r.get("structuredContent") or {}
    check("no owner pid to compare and another CLAUDE_CONFIG_DIR: the synthetic session, with the reason",
          sc.get("session_id") == "herdr:t79" and "another config folder" in sc.get("note", ""), sc)
    take_events()
    c.close()

    c = Client(extra={"LEDGR_INNER": "1"})
    r = c.init()["result"]
    tl = c.req("tools/list")["result"]["tools"]
    m = c.req("tools/call", {"name": "declare_asks", "arguments": {"items": []}})
    check("LEDGR_INNER (a process a ledgr hook started): no tools, no instructions, calls refused",
          tl == [] and "instructions" not in r and m.get("error", {}).get("code") == -32602, [tl, m])
    c.close()
    c = Client(terminal=None)
    r = c.init()["result"]
    tl = c.req("tools/list")["result"]["tools"]
    check("no HC_TERMINAL_ID and no LEDGR_TERMINAL: no tools (nothing to attribute asks to)", tl == [] and "instructions" not in r, tl)
    c.close()
    c = Client(terminal=None, extra={"LEDGR_TERMINAL": "iterm-2"})
    c.init()
    tl = c.req("tools/list")["result"]["tools"]
    r = c.call("open_asks")
    check("LEDGR_TERMINAL stands in for HC_TERMINAL_ID", len(tl) == 4 and "herdr:iterm-2" in json.dumps(r.get("structuredContent")), r)
    c.close()

    print("== disabled spaces (spaces.disabled, the record's ledgr_off)")
    take_events()
    cfgp, recp = os.path.join(DATA, "config.json"), os.path.join(DATA, "sessions", SID + ".json")
    logp = os.path.join(DATA, "log", "mcp.log")
    off_re = re.compile(r"^\d+ off (declare_asks|resolve_asks|open_asks|parked_questions) ")

    def off_lines():
        return [ln for ln in (open(logp).read().splitlines() if os.path.exists(logp) else []) if off_re.match(ln)]

    def no_turn_file(sid, turn):
        return not os.path.exists(os.path.join(DATA, "mcp", sid.replace(":", "_"), f"{turn}.json"))

    def off_round(c, why, sid, turn, space, by):
        """All four tools in a session where ledgr is off: ok, off, empty, nothing written, four log lines."""
        n0 = len(off_lines())
        # Sent raw, with no summary: off is answered before the summary is asked for (nothing is recorded either way).
        rd = c.call("declare_asks", {"items": [{"level": "blocking", "kind": "decide", "text": "Pick the region"}]}, raw=True)
        rr = c.call("resolve_asks", {"handles": ["A5"]})      # A5 is an open ask of SID
        ro = c.call("open_asks")
        rp = c.call("parked_questions")
        sd, sr, so, sp = (x.get("structuredContent") or {} for x in (rd, rr, ro, rp))
        check(f"off ({why}): declare_asks (an item without a summary) is ok and off, not refused, declares nothing, no pointer, the note, its other fields empty",
              not rd.get("isError") and sd.get("ok") is True and sd.get("off") is True and sd.get("pointer") is None
              and sd.get("items") == [] and sd.get("handles") == [] and sd.get("repeats") == [] and sd.get("rejected") == []
              and sd.get("event_id") is None and sd.get("call") == 0 and sd.get("session_id") == sid and sd.get("space") == space
              and sd.get("unconfirmed") == [] and sd.get("unconfirmed_more") == 0
              and sd.get("note") == "ledgr is off in this space: declared nothing; list what you need from the user in your reply"
              and "end it without a pointer line" in text(rd), [sd, text(rd)])
        check(f"off ({why}): resolve_asks closes nothing (not even the open A5), ok and off, with a note",
              not rr.get("isError") and sr.get("ok") is True and sr.get("off") is True and sr.get("resolved") == []
              and sr.get("unknown") == [] and sr.get("already_closed") == [] and sr.get("event_ids") == []
              and sr.get("unconfirmed") == [] and sr.get("unconfirmed_more") == 0
              and sr.get("note", "").startswith("ledgr is off in this space: closed nothing"), sr)
        check(f"off ({why}): open_asks and parked_questions are empty, ok and off",
              not ro.get("isError") and not rp.get("isError") and so.get("ok") is True and so.get("off") is True
              and so.get("open") == [] and so.get("dismissed") == [] and so.get("unconfirmed") == [] and so.get("unconfirmed_more") == 0
              and sp.get("ok") is True and sp.get("off") is True
              and sp.get("questions") == [] and "A5" not in text(ro), [so, sp])
        new = off_lines()[n0:]
        check(f"off ({why}): nothing written (no spool event, no mcp/<session>/{turn}.json), one off line per call (by={by})",
              not spool_files() and no_turn_file(sid, turn) and len(new) == 4
              and all(f" {sid} turn={turn} space={space} by={by}: nothing written" in ln for ln in new), [spool_files(), new])

    wjson(cfgp, {"spaces": {"disabled": ["spOFF"]}})
    set_map("t60", SID, 20, space="spON")
    wjson(recp, {"session_id": SID, "turn": 20, "space": None, "ledgr_off": True})
    c = Client(terminal="t60")
    r = c.init()["result"]
    check("instructions: an answer with off: true means list what the user must do in the reply",
          "answers off: true" in r.get("instructions", "")
          and "list what you need from the user in your reply instead" in r.get("instructions", ""), r.get("instructions"))
    off_round(c, "the record's ledgr_off, no space", SID, 20, None, "ledgr_off")
    wjson(recp, {"session_id": SID, "turn": 20, "space": "spOFF"})
    off_round(c, "the record's space in spaces.disabled, ledgr_off absent", SID, 20, "spOFF", "spaces.disabled")
    wjson(recp, {"session_id": SID, "turn": 20})
    set_map("t60", SID, 20, space="spOFF")
    off_round(c, "no space in the record: the map entry's, in spaces.disabled", SID, 20, "spOFF", "spaces.disabled")

    set_map("t60", SID, 20, space="spON")
    wjson(recp, {"session_id": SID, "turn": 20, "space": "spON", "ledgr_off": False})
    n0 = len(off_lines())
    rd = c.call("declare_asks", {"items": [{"level": "blocking", "kind": "decide", "text": "Pick the region"}]})
    sd = rd.get("structuredContent") or {}
    evs = take_events()
    check("on (space not disabled, ledgr_off false; the same server): declare_asks records as before",
          not rd.get("isError") and "off" not in sd and sd.get("pointer") == "ledgr: 1 item for you, 1 blocking"
          and len(evs) == 1 and evs[0].get("type") == "asks" and evs[0].get("turn") == 20 and not no_turn_file(SID, 20), [sd, evs])
    ro, rr = c.call("open_asks"), c.call("resolve_asks", {"handles": ["A99"]})
    so, sr = ro.get("structuredContent") or {}, rr.get("structuredContent") or {}
    check("on: open_asks lists the open A5, resolve_asks reports as before, no off key, no off log line",
          "off" not in so and "A5" in [x["handle"] for x in so.get("open", [])] and "off" not in sr
          and sr.get("unknown") == ["A99"] and len(off_lines()) == n0, [so, sr])
    c.close()

    fake_hc = os.path.join(ROOT, "fake-hc")
    with open(fake_hc, "w") as f:
        f.write("#!/bin/sh\nprintf '%s\\n' '{\"labels\": {\"herdr.space\": \"spOFF\"}}'\n")
    os.chmod(fake_hc, 0o755)
    c = Client(terminal="t61", extra={"LEDGR_HC": fake_hc})
    c.init()
    # The live lookup has 300 ms (ledgr_map.HC_TIMEOUT_S); the server's first spawn of the fake hc can miss it
    # under load (seen once in ten runs, 2026-11-23: that call then reads the space as unknown, on). One call
    # first warms the path; off_round counts its log lines from after it.
    c.call("parked_questions")
    off_round(c, "a synthetic session, its space from a live hc get", "herdr:t61", 0, "spOFF", "spaces.disabled")
    wjson(cfgp, {"spaces": {"disabled": []}})
    rd = c.call("declare_asks", {"items": [{"level": "needed", "kind": "do", "text": "Anything"}]})
    evs = take_events()
    check("on again (spaces.disabled emptied): the synthetic session declares as before",
          "off" not in (rd.get("structuredContent") or {}) and len(evs) == 1 and evs[0]["session_id"] == "herdr:t61", evs)
    c.close()
    for p in (cfgp, recp):
        os.unlink(p)

    print("== cold sessions (retention Phase 2): the library")
    cold_section()

    print("== hygiene")
    bad = []
    for s in servers:
        for line in s.lines:
            try:
                m = json.loads(line)
                ms = m if isinstance(m, list) else [m]
                if not all(isinstance(x, dict) and x.get("jsonrpc") == "2.0" for x in ms):
                    bad.append(line)
            except Exception:
                bad.append(line)
    check(f"stdout: only JSON-RPC messages ({sum(len(s.lines) for s in servers)} lines from {len(servers)} servers)", not bad, bad[:3])
    check("every server exited", all(s.p.poll() is not None for s in servers))
    check(f"every tool result's text is render(name, structuredContent), with warnings ({rendered[0]} calls; Asks.md 5.6)",
          rendered[0] > 100 and not render_bad, render_bad[:3])
    check(f"every declare_asks result carries below_setting and setting {{threshold, below}} ({declared[0]} calls: refused, "
          "off, cold and ordinary ones; Asks.md 13)", declared[0] > 40 and not setting_bad, setting_bad[:3])
    check(f"every declare_asks result carries away, true or false, and ask_now and ask_in_reply only while away "
          f"({declared[0]} calls; Asks.md 21.3)", declared[0] > 40 and not away_bad, away_bad[:3])
    if os.environ.get("LEDGR_TEST_EXAMPLES"):
        with open(os.environ["LEDGR_TEST_EXAMPLES"], "w") as f:
            json.dump({"resolve_asks": resolve_example[0], "declare_asks": declare_example[0],
                       "declare_asks_below_setting": below_example[0], "declare_asks_text_hints": declare_hint_example[0],
                       "declare_asks_turn_hints": many_example[0]},
                      f, indent=1)
    pyc = [os.path.join(dp, n) for dp, dn, fn in os.walk(BIN) for n in dn + fn if n == "__pycache__" or n.endswith(".pyc")]
    check("no bytecode in the mod folder (the server ran without -B)", not pyc, pyc)
    lg = open(os.path.join(DATA, "log", "mcp.log")).read() if os.path.exists(os.path.join(DATA, "log", "mcp.log")) else ""
    check("log: ledgr-data/log/mcp.log has start, declare, resolve and exit lines", " start pid=" in lg and " declare " in lg
          and " resolve " in lg and "resolved=['A5', 'A4']" in lg and " exit pid=" in lg)


if __name__ == "__main__":
    try:
        main()
    except Exception as ex:  # noqa: BLE001
        import traceback
        traceback.print_exc()
        fails += 1
    finally:
        for s in servers:
            if s.p.poll() is None:
                s.p.kill()
        err = os.path.join(ROOT, "server.err")
        if fails and os.path.exists(err) and os.path.getsize(err):
            print("server stderr:\n" + open(err).read()[-2000:])
        shutil.rmtree(ROOT, ignore_errors=True)
    print(f"\n{'OK' if not fails else 'FAILED'}: mcp server, {checks} checks, {fails} failure(s)")
    sys.exit(1 if fails else 0)
