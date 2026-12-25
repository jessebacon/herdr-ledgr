"""ledgr Claude Code adapter: drives lib/ledgr_extract.py for Claude sessions and adds the
Claude-specific anchor, the transcript record uuid of the final message. The uuid is optional:
every anchor also carries turn + passage_hash.

  --input <file>          Stop part B, started detached by stop.sh (with LEDGR_INNER=1) after part
                          A accepted the event. <file> holds the Stop hook JSON; it is deleted after
                          reading. A resolver thread looks up the uuid (retries at 0, 1, 2, 4 s) and,
                          for a turn part A saved lagged (the transcript did not hold the final message
                          yet), re-reads the whole turn on the same looks; once the transcript holds it,
                          the turn files are rewritten with it. Then it emits `stop` carrying the uuid;
                          the extraction runs meanwhile (a declared turn of a lagged file waits for the
                          resolver first, its quotes are checked against quote_text); `asks` follows, and
                          the declared entries it re-emitted are then marked settled (Asks.md 5.1).
                          Last, the attention signal (Asks.md 20, attention_stop): when the session has
                          an open, counted, blocking ask, Herdr's own "an agent needs you" signal is
                          raised for the terminal (lib/herdr_attention.raise_blocked, which waits for
                          the agent's own second report first), and the session record gains
                          `attention: {turn, at, msg}`; one hook.log line says what happened.
  --retry <sid> <turn>    Re-run on the turn's final message (turns/<sid>/<turn>.json "message", else
                          the .md) with the .md as the whole turn (a lagged turn gets one more look at
                          the transcript first), emit `asks`, print a JSON summary. Raises no signal.
  --attention-clear <sid> attention-clear.sh's part (Asks.md 20.5; the writer runs it once a session's
                          last open blocking ask closed with no prompt): takes back the signal the
                          session record's `attention` names (herdr_attention.clear_blocked: only while
                          the terminal still shows exactly that report), and drops the field when it
                          did; one hook.log line, one JSON line on stdout.
  --dry-run --text-file <f> [--snapshot <f>] [--session <sid>] [--session-name <n>]
            [--mode <m>] [--provider <p>]      Print the result; writes nothing.
"""
import json
import os
import sys
import threading
import time

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path[:0] = [os.path.join(ROOT, "lib"), ROOT, HERE]
import ledgr_core as C  # noqa: E402
import ledgr_asks as A  # noqa: E402
import ledgr_config as K  # noqa: E402
import ledgr_map as M  # noqa: E402
import ledgr_spool as S  # noqa: E402
import ledgr_extract as X  # noqa: E402
import last_assistant  # noqa: E402

UUID_OFFSETS = (0, 1, 2, 4)        # seconds after start (spec 4.1 step 6)


def follow(transcript, msg, t0, lagged, prompt_id=None, offsets=UUID_OFFSETS):
    """Part B's one schedule (UUID_OFFSETS: looks at 0, 1, 2 and 4 s after part B started, so about
    4 s at most): at each look, the final message's uuid until found and, for a lagged turn, the whole
    turn until the transcript holds the final message. A look at a lagged turn whose transcript's
    last prompt is another turn's (its promptId is not prompt_id) skips the uuid lookup, which would
    match an earlier reply with the same text. Returns {"found": {uuid, api_id} or {}, "whole": the
    first consistent whole_turn() or None, "partial": the last read that was not (a whole_turn()
    dict) or None}."""
    out = {"found": {}, "whole": None, "partial": None}
    if not msg:
        return out
    for off in offsets:
        wait = t0 + off - time.monotonic()
        if wait > 0:
            time.sleep(wait)
        other = False
        if lagged and out["whole"] is None:
            w = last_assistant.whole_turn(transcript, msg, prompt_id)
            if w["consistent"]:
                out["whole"] = w
            elif w["source"] == "transcript":
                out["partial"] = w
                other = bool(prompt_id and w["prompt_id"] and w["prompt_id"] != prompt_id)
        if not out["found"].get("uuid") and not other:
            out["found"] = last_assistant.find(transcript, msg)
        if out["found"].get("uuid") and (out["whole"] is not None or not lagged):
            break
    return out


def lagged_turn(sid, turn, msg):
    """True when part A saved this turn's fallback for part B to re-read (its .json says lagged, for
    this final message)."""
    meta = C.read_json(C.path("turns", sid, f"{turn}.json"), {})
    return bool((msg or "").strip()) and isinstance(meta, dict) and meta.get("lagged") is True \
        and meta.get("message") == msg[:M.MAX_TURN_TEXT]


def catch_up(sid, turn, msg, got):
    """A lagged turn whose transcript caught up: both turn files rewritten with the whole turn
    (ledgr_map.rewrite_turn: atomic, the same format, only while still lagged)."""
    w = got.get("whole")
    return bool(w) and M.rewrite_turn(sid, turn, msg, w["text"], w["blocks"])


def quote_text(sid, turn, msg, lagged, got, prompt_id=None):
    """The text a declared turn's quotes are checked against. Not lagged: the turn file part A wrote
    (the whole turn). Lagged and caught up: the whole turn part B read. Lagged to the end of the
    schedule: the union of the fallback (the turn file: the final message, always complete) and what
    the transcript held of this turn (its starting prompt's promptId, when both are known, must be
    the turn's), never that partial turn alone, so a quote in the final message is never dropped."""
    md = C.read_text(C.path("turns", sid, f"{turn}.md"))
    if not lagged:
        return md or None
    if got.get("whole"):
        return got["whole"]["text"]
    p = got.get("partial")
    seen = p["text"] if p and (not prompt_id or not p.get("prompt_id") or p["prompt_id"] == prompt_id) else ""
    return X.whole_text(seen, md or msg) or None


def note_uuid(sid, t, turn, ph, found):
    """Put the uuid on the session record and the map while that message is still the session's
    last one (or Stop part A has not run yet)."""
    if not found.get("uuid"):
        return
    with C.Lock("session-" + sid):
        sf = C.path("sessions", sid + ".json")
        rec = C.read_json(sf)
        if not isinstance(rec, dict):
            return
        if not (rec.get("last_passage_hash") == ph or (rec.get("turn") == turn and rec.get("state") == "working")):
            return
        rec.update(last_assistant_uuid=found["uuid"], last_uuid_hash=ph)
        C.write_json(sf, rec)
        tf = C.path("terminals", C.tfile(t) + ".json")
        term = C.read_json(tf)
        if isinstance(term, dict) and term.get("session_id") == sid and term.get("last_passage_hash") == ph:
            term["last_assistant_uuid"] = found["uuid"]
            C.write_json(tf, term)


def hook_mode(input_file):
    try:
        os.setsid()
    except OSError:
        pass
    t0 = time.monotonic()
    try:
        with open(input_file, "rb") as f:
            raw = f.read()
    finally:
        try:
            os.unlink(input_file)
        except OSError:
            pass
    t = C.terminal_id()
    inp = json.loads(raw.decode("utf-8", "replace"))
    sid = inp.get("session_id") if isinstance(inp, dict) else None
    if not t or not isinstance(sid, str) or not sid or "/" in sid or inp.get("agent_id"):
        return
    if M.owner_conflict(t, sid):
        return
    cfg = K.load()
    rec = C.read_json(C.path("sessions", sid + ".json"), {}) or {}
    turn = int(rec.get("turn") or 0)
    prompt_id = rec.get("prompt_id")
    msg = inp.get("last_assistant_message") if isinstance(inp.get("last_assistant_message"), str) else ""
    ph = C.passage_hash(msg)
    transcript = inp.get("transcript_path") or rec.get("transcript_path")
    lagged = lagged_turn(sid, turn, msg)
    box = {"found": {}, "whole": None, "partial": None, "stopped": False, "stop_at": 0}

    def resolver():
        try:
            box.update(follow(transcript, msg, t0, lagged, prompt_id))
            if catch_up(sid, turn, msg, box):    # before `stop`: the writer's reanchor reads the whole turn
                C.log(f"{t} turn text {sid} turn={turn} caught up with the transcript")
        except Exception as ex:
            C.log(f"{t} uuid lookup error {sid}: {ex!r}")
        finally:
            box["stop_at"] = C.now_ms()
            S.stop(t, sid, turn=turn, prompt_id=prompt_id, text_path=C.path("turns", sid, f"{turn}.md"),
                   text_head=msg, passage_hash=ph, message_uuid=box["found"].get("uuid"),
                   api_message_id=box["found"].get("api_id"), at=box["stop_at"])
            box["stopped"] = True

    th = threading.Thread(target=resolver, daemon=True)
    th.start()
    try:
        # A declared turn's quotes are checked against the whole turn; a lagged one's wait for the
        # resolver's re-reads (the schedule's end at most).
        whole = None
        if X.tool_declaration(sid, turn):
            if lagged:
                th.join(timeout=15)
            whole = quote_text(sid, turn, msg, lagged, box, prompt_id)
        res = X.extract(msg, cfg, rec, sid, turn=turn, turn_text=whole)
    finally:
        th.join(timeout=15)
        if not box["stopped"]:              # never leave a turn without its stop event
            box["stop_at"] = C.now_ms()
            S.stop(t, sid, turn=turn, prompt_id=prompt_id, text_path=C.path("turns", sid, f"{turn}.md"),
                   text_head=msg, passage_hash=ph, at=box["stop_at"])
    found = box["found"]
    settle = res.pop("settle", None)        # the declared entries this event re-emits (Asks.md 5.1)
    # Spool files sort by name (<ms>-<type>-...): asks gets a later millisecond than stop.
    asks_at = max(C.now_ms(), box["stop_at"] + 1)
    S.asks(t, sid, turn=turn, prompt_id=prompt_id, message_uuid=found.get("uuid"),
           api_message_id=found.get("api_id"), passage_hash=ph, result=res, at=asks_at)
    # Spooled: each entry is settled, so a second Stop of the turn (after a `!` reply) re-emits none of them.
    if settle:
        X.settle_declared(sid, turn, settle)
    note_uuid(sid, t, turn, ph, found)
    C.log(f"{t} extract {sid} turn={turn} source={res['source']} asks={len(res['asks'])} ms={res['ms']} "
          f"uuid={'yes' if found.get('uuid') else 'no'} err={res.get('error')}"
          + (f" dropped={len(res['dropped'])}" if isinstance(res.get("dropped"), list) else "")
          + (f" lagged={'caught-up' if box['whole'] else 'kept'}" if lagged else ""))
    if note_due(cfg, res) and M.mark_unconfirmed(sid, turn):
        C.log(f"{t} unconfirmed_pending {sid} turn={turn}")
    # Asks.md 20: last, since it may wait up to 15 s for the agent's own reports. Any failure leaves the Stop as it is.
    try:
        attention_stop(t, sid, turn, cfg, rec, res, asks_at, t0)
    except Exception as ex:  # noqa: BLE001
        C.log(f"{t} attention {sid} turn={turn} failed: {ex!r}"[:400])


# ---------- the attention signal (docs/design/Asks.md 20) ----------

ATTENTION_TEXT = 80                 # an ask's text in the signal's message, at most (Asks.md 20.3)
ATTENTION_PREFIX = "ledgr: "


def _ms(v):
    try:
        return float(v) if isinstance(v, (int, float)) and not isinstance(v, bool) else float(str(v).strip())
    except (TypeError, ValueError):
        return 0.0


def _hnum(h):
    try:
        return int(str(h)[1:])
    except ValueError:
        return 0


def attention_off(cfg, rec):
    """Asks.md 20.2, condition 1, before anything is read: asks.attention false (ledgr_config.attention), the closing
    list in prose (ledgr_config.handoff), or the session's space off (its recorded space disabled now, or ledgr_off)."""
    return (not K.attention(cfg) or K.handoff(cfg) == "prose" or M.space_off(cfg, rec.get("space"))
            or rec.get("ledgr_off") is True)


def attention_asks(sid, res, since, withdrawn=()):
    """Asks.md 20.2, condition 2: the texts of the session's open, counted, blocking asks, oldest first, each squashed
    to one line. From snapshot.json (ledgr_extract.session_asks: its rows whose verdict is open with level blocking,
    oldest first by the turn asked and the handle; a candidate never counts), and from this turn's `asks` event `res`
    when it is the agent's declaration (source tool or block; the model's guesses are candidates), which the writer
    may not have applied yet. `since` is that event's time: a snapshot row that names the same ask (by repeat_of's
    handle, else by text) and changed at or after it is the writer's newer word and decides; one older than it is
    decided by the event (a revision to another level takes it out, a re-raise puts it in); a closed ask the snapshot
    lists that closed at or after `since` keeps the event's copy out. `withdrawn`: handles the turn's resolve_asks
    closed (the turn file's). Read-only: one read of snapshot.json (a cold session's file too)."""
    sa = X.session_asks(sid)
    th = sa["threshold"]
    rows = sa["rows"]
    by_handle = {it["handle"]: it for it in rows}
    by_key = {}
    for it in rows:                                 # by text: a live row before a closed one of the same text
        k, cur = A.norm_key(it["text"]), by_key.get(A.norm_key(it["text"]))
        if cur is None or (cur.get("status") in X.CLOSED_STATES and it.get("status") not in X.CLOSED_STATES):
            by_key[k] = it
    closed_since = {A.norm_key(c.get("text") or "") for c in sa["closed"] if _ms(c.get("at")) >= since}
    override, newer = {}, []
    declared = res.get("source") in ("tool", "block")
    for a in (res.get("asks") or []) if declared else []:
        if not isinstance(a, dict) or not isinstance(a.get("text"), str) or not a["text"].strip():
            continue
        key, h = A.norm_key(a["text"]), a.get("repeat_of_handle")
        row = by_handle.get(h) if isinstance(h, str) and h in by_handle else by_key.get(key)
        if row is not None and _ms(row.get("updatedAt")) >= since:
            continue                                # the writer's newer word: the row decides
        if row is None and key in closed_since:
            continue                                # closed after this event was spooled
        blocking = a.get("level") == "blocking"
        if row is not None:
            override[row["handle"]] = C.squash(a["text"]) if blocking else None
        elif blocking:
            newer.append(C.squash(a["text"]))
    gone = {h for h in withdrawn or () if isinstance(h, str)}
    listed = []
    for it in sorted(rows, key=lambda it: (X.asked_turn(it), _hnum(it["handle"]))):
        h = it["handle"]
        if h in gone:
            continue
        if h in override:
            if override[h]:
                listed.append(override[h])
            continue
        v = X.verdict(it, th)
        if v["state"] == "open" and v["level"] == "blocking":
            listed.append(C.squash(it["text"]))
    out, seen = [], set()
    for text in listed + newer:
        k = A.norm_key(text)
        if text and k not in seen:
            seen.add(k)
            out.append(text)
    return out


def attention_msg(texts):
    """The signal's message (Asks.md 20.3): "ledgr: " and the oldest blocking ask's text, cut at ATTENTION_TEXT
    characters (an ellipsis as the last when cut), then " (+N more)" when there are N more."""
    first = texts[0]
    if len(first) > ATTENTION_TEXT:
        first = first[:ATTENTION_TEXT - 1].rstrip() + "\u2026"
    more = len(texts) - 1
    return ATTENTION_PREFIX + first + (f" (+{more} more)" if more > 0 else "")


def attention_stop(t, sid, turn, cfg, rec, res, asks_at, t0):
    """At a Stop, after the turn's `asks` event is spooled (Asks.md 20.2): raises Herdr's attention signal when the
    switch, the mode and the space allow it (attention_off, nothing read), the session has an open, counted, blocking
    ask (attention_asks: one read of snapshot.json) and an agent pid is recorded (the hooks' owner guard: `owner_pid`,
    `owner_comm`). Then herdr_attention.raise_blocked, settled from `t0` (part B's start, the Stop): it reads the
    terminal with hc, waits for the agent's own second report, finds the agent's terminal device with ps and writes
    the report; before each write the guard reads the session record (a new prompt: working) and the asks again (the
    person closed them meanwhile: none). The first write records `attention: {turn, at, msg}` on the session record.
    One hook.log line per outcome: `attention <sid> turn=<n> raised` (and `raised again` for the second write), or
    `skipped why=<off|none|notty|unread|working|blocked|error>`."""
    def skipped(why, detail=None):
        C.log(f"{t} attention {sid} turn={turn} skipped why={why}" + (f" ({detail})" if detail else ""))
    if attention_off(cfg, rec):
        return skipped("off")
    decl = X.tool_declaration(sid, turn)
    withdrawn = [h for h in (decl or {}).get("withdrawn") or [] if isinstance(h, str)]
    texts = attention_asks(sid, res, asks_at, withdrawn)
    if not texts:
        return skipped("none")
    pid, comm = rec.get("owner_pid"), rec.get("owner_comm")
    if isinstance(pid, bool) or not isinstance(pid, int) or pid <= 1:
        return skipped("notty", "no agent pid recorded")
    import herdr_attention as H
    msg = H.clean_text(attention_msg(texts))

    def guard():
        cur = C.read_json(C.path("sessions", sid + ".json"), {})
        cur = cur if isinstance(cur, dict) else {}
        if (cur.get("turn") or 0) != turn or cur.get("state") == "working":     # a new prompt came
            return "working"
        try:
            if not attention_asks(sid, res, asks_at, withdrawn):
                return "none"
        except Exception as ex:  # noqa: BLE001 - the first reading stands
            C.log(f"{t} attention {sid} turn={turn} recheck failed: {ex!r}"[:300])
        return None

    def wrote(again):
        if not again:
            M.set_fields(sid, attention={"turn": turn, "at": C.now_ms(), "msg": msg})
        C.log(f"{t} attention {sid} turn={turn} raised" + (" again" if again else ""))

    r = H.raise_blocked(t, pid, msg, kind="question", settle=True, started=t0, comm=comm if isinstance(comm, str) and comm else None,
                        guard=guard, on_write=wrote)
    if not r.get("raised"):
        return skipped(r.get("why") or "unread", r.get("detail"))
    if r.get("again_why"):
        C.log(f"{t} attention {sid} turn={turn} again skipped why={r['again_why']}"
              + (f" ({r['again_detail']})" if r.get("again_detail") else ""))
    return None


def attention_clear(sid):
    """attention-clear.sh <sid> (Asks.md 20.5): the session record's `attention` (its msg) and `owner_pid`,
    `owner_comm`, `terminal`; herdr_attention.clear_blocked; the field dropped under the session's lock when it
    cleared and still names the same report. One hook.log line: `attention <sid> cleared`, or `attention <sid> clear
    skipped why=<none|bad|usage|unread|working|done|idle|error|other|notty>`. Returns the JSON line's dict."""
    out = {"ok": True, "cleared": False, "why": None}
    if not isinstance(sid, str) or not M.SID_OK.fullmatch(sid):
        C.log("attention clear skipped why=bad (not a session id)")
        return dict(out, why="bad")
    rec = C.read_json(C.path("sessions", sid + ".json"), {})
    rec = rec if isinstance(rec, dict) else {}
    att = rec.get("attention")
    t = rec.get("terminal") if isinstance(rec.get("terminal"), str) else "?"
    if not isinstance(att, dict) or not isinstance(att.get("msg"), str) or not att["msg"]:
        C.log(f"{t} attention {sid} clear skipped why=none")
        return dict(out, why="none")
    import herdr_attention as H
    comm = rec.get("owner_comm")
    r = H.clear_blocked(rec.get("terminal"), rec.get("owner_pid"), att["msg"],
                        comm=comm if isinstance(comm, str) and comm else None)
    if not r.get("cleared"):
        C.log(f"{t} attention {sid} clear skipped why={r.get('why')}" + (f" ({r['detail']})" if r.get("detail") else ""))
        return dict(out, why=r.get("why"), state=r.get("state"))
    with C.Lock("session-" + sid):
        sf = C.path("sessions", sid + ".json")
        cur = C.read_json(sf)
        if isinstance(cur, dict) and cur.get("attention") == att:
            cur.pop("attention", None)
            C.write_json(sf, cur)
    C.log(f"{t} attention {sid} cleared")
    return dict(out, cleared=True)


def note_due(cfg, res):
    """The note's mark (docs/design/Asks.md 6): the note is on (handoff not prose, instruct_reinject not
    false), and the model's call left at least one ask after the drops: each becomes an `unconfirmed`
    candidate, which the session's next real prompt names (claude_hook.prompt_turn)."""
    return (K.handoff(cfg) != "prose" and cfg.get("instruct_reinject") is not False
            and res.get("source") == "model" and len(res.get("asks") or []) > 0)


def retry_mode(sid, turn, t):
    cfg = K.load()
    rec = C.read_json(C.path("sessions", sid + ".json"), {}) or {}
    t = t or rec.get("terminal") or C.terminal_id() or "unknown"
    whole = C.read_text(C.path("turns", sid, f"{turn}.md"))
    meta = C.read_json(C.path("turns", sid, f"{turn}.json"), {})
    # The final message, as Stop extracted it; a turn saved before the .json (2026-11-10) is its .md.
    msg = meta["message"] if isinstance(meta, dict) and isinstance(meta.get("message"), str) else whole
    lagged = lagged_turn(sid, turn, msg)
    pid = rec.get("prompt_id") if int(rec.get("turn") or 0) == turn else None
    got = follow(rec.get("transcript_path"), msg, time.monotonic(), lagged, pid, offsets=(0,))   # one look
    catch_up(sid, turn, msg, got)
    whole = quote_text(sid, turn, msg, lagged, got, pid) if lagged else whole
    res = X.extract(msg, cfg, rec, sid, turn=turn, turn_text=whole)   # a declared turn is re-settled, not re-extracted
    found = got["found"]
    settle = res.pop("settle", None)        # as at Stop: what this event re-emits is settled once it is spooled
    S.asks(t, sid, turn=turn, prompt_id=rec.get("prompt_id") if int(rec.get("turn") or 0) == turn else None,
           message_uuid=found.get("uuid"), api_message_id=found.get("api_id"),
           passage_hash=C.passage_hash(msg), result=res)
    if settle:
        X.settle_declared(sid, turn, settle)
    # The note's mark, as at Stop (hook_mode): a re-run whose model left asks names them at the next real prompt.
    if note_due(cfg, res) and M.mark_unconfirmed(sid, turn):
        C.log(f"{t} unconfirmed_pending {sid} turn={turn} (retry)")
    print(json.dumps({"ok": res["source"] != "error", "source": res["source"], "asks": len(res["asks"]),
                      "error": res.get("error")}))


def dry_run(args):
    def opt(name, default=None):
        return args[args.index(name) + 1] if name in args and args.index(name) + 1 < len(args) else default
    text_file = opt("--text-file")
    with open(text_file, encoding="utf-8") as f:
        msg = f.read()
    cfg = K.load(create=False)
    if opt("--mode"):
        cfg["extract"]["mode"] = opt("--mode")
    if opt("--provider"):
        cfg["extract"]["provider"] = opt("--provider")
    sid = opt("--session", "dry-run")
    rec = {"session_name": opt("--session-name", "fixture"), "repo": "fixtures",
           "cwd": os.path.dirname(os.path.abspath(text_file)), "turn": 1}
    res = X.extract(msg, cfg, rec, sid, snapshot_path=opt("--snapshot"))
    res.pop("settle", None)                 # nothing is spooled, so nothing is settled
    res["chars"] = len(msg)
    res["passage_hash"] = C.passage_hash(msg)
    print(json.dumps(res, ensure_ascii=False, indent=2))


def main(argv):
    a = argv[1:]
    if not a:
        print(__doc__)
        return 0
    if a[0] == "--dry-run":
        dry_run(a)
        return 0
    t = a[a.index("--terminal") + 1] if "--terminal" in a and a.index("--terminal") + 1 < len(a) else None
    try:
        if a[0] == "--input":
            hook_mode(a[1])
        elif a[0] == "--retry":
            retry_mode(a[1], int(a[2]), t)
        elif a[0] == "--attention-clear":
            print(json.dumps(attention_clear(a[1] if len(a) > 1 else None)))
    except BaseException as ex:  # noqa: BLE001
        import traceback
        C.log(f"extract error {a[0]}: {ex!r}")
        sys.stderr.write(traceback.format_exc())
        if a[0] in ("--retry", "--attention-clear"):
            print(json.dumps({"ok": False, "error": repr(ex)[:200]}))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
