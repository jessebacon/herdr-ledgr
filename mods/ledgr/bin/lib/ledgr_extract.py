"""ledgr extraction pipeline (spec 4), agent-agnostic: the asks in an agent's final message.

extract(msg, cfg, rec, sid, snapshot_path=None, turn=None, turn_text=None) -> {source, asks, model,
provider, usage, ms, error, block_error, extract_request_id, [error_detail], [truncated], [rejected]}
  Every ask carries `level` (blocking | needed | optional, ledgr_asks.LEVELS); asks of every level
  are returned. Which levels become open rows is the mod's choice (config extract.threshold).
  `summary` (2026-11-23): what the user must do, readable without the reply. The model writes one for
  every ask (required in asks.schema.json); a block item or a tool declaration carries its own, which
  goes through unchanged (ledgr_asks.summary_of); none, and the key is left out.
  `rejected`: why asks were dropped for an unknown level (block or model), when any were.
  The gate (docs/design/Asks.md 4.1, R2: no extraction in a turn in which the agent called a ledgr tool
  or wrote a block ledgr could read), in this order:
  1. the turn file exists (bin/mcp marks ledgr-data/mcp/<session>/<turn>.json at every ledgr tool call
     of the session: declare_asks, resolve_asks, open_asks, parked_questions; with asks or without) and
     the reply has no valid non-empty block (a block is the newer statement and wins): source "tool",
     gate "tool", no model call, whatever the reply's length or extract.mode, no note (Asks.md 6). The
     declared asks (none: an empty list) are validated again with their quotes checked against the whole
     turn's text (`turn_text`: every assistant text of the turn, since the agent may write the quoted
     sentence before the call: the adapter's turn file; msg is added only when the turn text lacks it,
     whole_text), and go out with replaces_turn false, so the writer settles them with the turn's
     message uuid. Only the entries not yet settled go (Asks.md 5.1: a v 2 file; a v 1 file, every one), each
     validated by itself, and `settle` lists them: the adapter takes that key out of the result before it
     spools the event, then marks them settled (settle_declared), so a second Stop of the turn (after a `!`
     reply) re-emits none of them;
  2. under 40 characters: source "skip";
  3. a block that parses (parse_block: found and valid): with items, source "block"; an empty JSON array,
     source "skip", gate "block". No model call. A block that does not parse declares nothing and does
     not gate. With extract.belowThreshold "drop" (Asks.md 13) its items below config.json's threshold
     (hold_threshold) are dropped, each said in `dropped` ("below setting"), unless one revises a recorded
     ask (revisable_keys: the text of one neither closed nor unconfirmed); none left: source "skip",
     gate "block";
  4. block-only: "skip"; agent (Asks.md 19: the Stop hook hands a reply that reads like a request back to the agent
     instead): "skip", gate "agent", no model call and no audit (ledgr_config.turn_end reads extract.mode). Otherwise
     the configured provider (bin/providers) on the message with the block
     removed, with the session's recorded asks listed (session_asks, user_text: RECORDED ASKS). Every
     result goes through ledgr_asks.validate (quotes checked against the message, repeat_of checked
     against the recorded handles), then drop_recorded (R3, R4): an optional ask, with belowThreshold
     "drop" one below the threshold (Asks.md 13), one marked repeat_of, one with a recorded ask's text, one
     whose text names a recorded handle, one whose quote stands only inside a code fence or a block quote;
     `dropped` says each, at most MAX_DROPPED.
  extract.mode "always-model" reads as "block-first": its one effect, the model beside a valid block, is
  what R2 ends. extract.audit_rate is unchanged (the audit logs and spools nothing).
Adapters add the agent-specific parts (message ids, emitting the events).

session_asks(sid) is how they read a session's agent asks (Asks.md 5.5): its rows, its closed asks (snapshot.json's
asks map, else a cold session's file, else an older snapshot's dismissed rows) and its handle counter;
lookup_handle(sid, handle, sa) looks one handle up in that order, then, below the counter, in the archive
(archive_lookup, bounded); closed_how is store.js closedHow's mirror.
The list-back (Asks.md 18): still_open_rows and still_open_of give a session's open, counted asks of earlier turns
(the MCP server's still_open), listback_read and listback_text the note the hooks print at a prompt and at a
SessionStart after a compact or a resume (lib/asks-note-open.txt), still_open_lines the lines both share.
session_items(sid) is how every Python reader (this module, bin/mcp) reads a session's items:
snapshot.json, or, for a session the writer moved out of store.json (retention Phase 2, "cold": idle for
retention.coldDays), the file snapshot.json's `cold` map names, filtered as the snapshot is. Read-only.
"""
import json
import os
import random
import re
import sys
import time

_LIB = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [p for p in (_LIB, os.path.dirname(_LIB)) if p not in sys.path]
import ledgr_core as C  # noqa: E402
import ledgr_asks as A  # noqa: E402
import ledgr_config as K  # noqa: E402
import parse_block  # noqa: E402
import providers  # noqa: E402

MIN_CHARS = 40
DISMISSED_DAYS = 7
CLOSED_STATES = ("resolved", "dismissed")           # store.js isClosed
RECORDED_DAYS = 7                                   # a closed ask counts as recorded this long (Asks.md 4.2, 12.1)
MAX_SHOWN = 40                                      # recorded asks listed to the model
MAX_DROPPED = 10                                    # drops said in the result
DISMISSED_HOW = {"lapse": "lapsed", "clear": "cleared"}   # store.js closedHow for a dismissed ask (else "dismissed")
# A handle named in a text: A<n>, not inside a longer word (drop_recorded, row 4).
HANDLE_TOKEN = re.compile(r"(?<![A-Za-z0-9_])A(\d+)(?![A-Za-z0-9_])")
# outside_fences: a fence opens at a line of at most three spaces, then three or more backticks or tildes;
# a block quote line is at most three spaces, then ">".
FENCE_OPEN = re.compile(r"^ {0,3}(`{3,}|~{3,})")
QUOTE_LINE = re.compile(r"^ {0,3}>")
# Retention Phase 2 (cold sessions): the names the mod writes (config.js COLD_NAME, store.js COLD_FORMAT)
# and what store.js snapshot() keeps of an item (OPEN_STATES there, plus dismissed within 7 days).
COLD_NAME = re.compile(r"^(.+)\.(\d{13})-([0-9a-z]{6})\.json$")
COLD_FORMAT = "ledgr-cold"
# Asks.md 3.1, 4.2: snapshot() keeps `unconfirmed` items (the model's candidates) too.
SNAPSHOT_STATES = ("open", "answered", "deferred", "rejoin_pending", "unconfirmed")
SNAPSHOT_QUOTE = 200
# The note at the next prompt (Asks.md 6): at most this many candidates named, newest first, each text cut here.
NOTE_MAX = 8
NOTE_TEXT = 140
# The list-back (Asks.md 18): the agent's own open asks of earlier turns, shown to it in the declare_asks and
# resolve_asks results, in a note at a prompt and at a SessionStart after a compact or a resume. At most this many,
# oldest first, each text squashed and cut here.
STILL_OPEN_MAX = 8
STILL_OPEN_TEXT = 100


def session_of(it):
    anc = it.get("anchor") if isinstance(it.get("anchor"), dict) else {}
    return anc.get("sessionId") or it.get("sessionId")


def _num(v):
    """store.js num(): a finite number (a numeric string included), else 0."""
    if isinstance(v, bool):
        return int(v)
    try:
        n = float(v) if isinstance(v, (int, float)) else float(v.strip() or 0) if isinstance(v, str) else 0.0
    except ValueError:
        return 0.0
    return n if n == n and n not in (float("inf"), float("-inf")) else 0.0


def snapshot_copy(it, now_ms):
    """One store.json item as store.js snapshot() writes it, or None when the snapshot leaves it out: kept
    are open, answered, deferred, rejoin_pending and unconfirmed items, and dismissed ones (a lapsed
    candidate among them) within 7 days; the copy gets
    `sessionId` from its anchor, loses a quote over 200 characters (counted as JavaScript counts), and its
    draft, pins, summary (2026-11-23: the snapshot stays small; nothing that reads it needs one), its options'
    consequences, leadsTo (Asks.md 16, as the summary), and its checklist (Asks.md 17, as the summary) with its
    lines' types, checklistTypes (Asks.md 22)."""
    st = it.get("status")
    when = it.get("resolvedAt") if it.get("resolvedAt") is not None else it.get("updatedAt")
    if st not in SNAPSHOT_STATES and not (st == "dismissed" and _num(when) >= now_ms - DISMISSED_DAYS * 86400_000):
        return None
    c = dict(it)
    anc = dict(it["anchor"]) if isinstance(it.get("anchor"), dict) else {}
    c["sessionId"] = anc.get("sessionId")
    q = anc.get("quote")
    if isinstance(q, str) and q and len(q.encode("utf-16-le")) // 2 > SNAPSHOT_QUOTE:
        del anc["quote"]
    c["anchor"] = anc
    c.pop("draft", None)
    c.pop("pins", None)
    c.pop("summary", None)
    c.pop("leadsTo", None)
    c.pop("checklist", None)
    c.pop("checklistTypes", None)
    return c


def _js(v, n):
    """JSON.stringify(v ?? null).slice(0, n), as store.js words a value."""
    return json.dumps(v, ensure_ascii=False)[:n]


def cold_record_error(rec, sid):
    """None, or why `rec` is not `sid`'s cold file: store.js coldRecordError, check for check and word for word
    (the writer's thaw and the reading copies refuse the same files)."""
    if not isinstance(rec, dict):
        return "not a cold file (no JSON object)"
    if rec.get("ledgr") != COLD_FORMAT:
        return f"not a cold file (ledgr {_js(rec.get('ledgr'), 40)})"
    v = rec.get("v")
    if isinstance(v, bool) or not isinstance(v, (int, float)) or v != 1:
        return f"cold file version {_js(v, 20)}, not 1"
    if not isinstance(sid, str) or not sid or rec.get("sessionId") != sid:
        sv = rec.get("sessionId")
        return f"the file is session {str('?' if sv is None else sv)[:40]}'s, not {str(sid)[:40]}"
    items, turns = rec.get("items"), rec.get("turns")
    if not isinstance(items, list):
        return "the file holds no item list"
    if turns is not None and not isinstance(turns, dict):
        return "the file's turn records are not a map"
    for i, it in enumerate(items):
        if not isinstance(it, dict) or not isinstance(it.get("id"), str) or not it["id"] or it["id"] == "__proto__":
            return f"item {i + 1} of the file has no id"
        if (it.get("anchor") if isinstance(it.get("anchor"), dict) else {}).get("sessionId") != sid:
            return f"item {it['id'][:40]} in the file is another session's"
    for k, r in (turns or {}).items():
        if k == "__proto__" or not isinstance(r, dict):
            return f"turn record {k[:20]} of the file is not a record"
    return None


def cold_record(sid, file, data_dir=None):
    """(record, None), or (None, why) when ledgr-data/cold/<file> cannot be read as `sid`'s cold file, in the
    writer's words (writer.js readCold): the name (config.js COLD_NAME, no folder), the read (any size: open()
    has no cap), the JSON, then the record (cold_record_error)."""
    m = COLD_NAME.match(file) if isinstance(file, str) else None
    # A name beginning with "." only as this session's own (writer.js readCold: one frozen before such ids were refused).
    if not (m and "/" not in file and "\\" not in file and (not file.startswith(".") or m.group(1) == safe_name(sid))):
        return None, f"not a cold file name: {_js(file, 80)}"
    try:
        with open(os.path.join(data_dir or C.DATA, "cold", file), encoding="utf-8") as f:
            text = f.read()
    except FileNotFoundError:
        return None, f"cold/{file} is missing"
    except (OSError, ValueError) as ex:
        return None, f"cold/{file} could not be read ({str(getattr(ex, 'strerror', None) or ex)[:160]})"
    try:
        rec = json.loads(text)
    except ValueError as ex:
        return None, f"cold/{file} does not parse ({str(ex)[:120]})"
    bad = cold_record_error(rec, sid)
    return (None, f"cold/{file}: {bad}") if bad else (rec, None)


def session_items(sid, snapshot_path=None, now_ms=None):
    """-> (items, cold): this session's items as snapshot.json carries them (store.js snapshot()).

    A warm session's come from the snapshot's `items`. A cold one (retention Phase 2: the writer moved its
    items and turn records to ledgr-data/cold/<file> and kept its record in store.json; the snapshot's
    `cold` map names it) reads that file, filtered as snapshot() filters (snapshot_copy); items the
    snapshot itself carries for it (a "mixed" session an older build left) come first and win by id.
    `cold` is None for a warm session, else {"file", "fault" (the writer's s.cold.fault.error: it cannot
    read the file and holds the session's events; else None), "error" (why it could not be read here;
    else None)}. A read that fails reads snapshot.json once more first: a thaw may have moved on (the
    file then stays at least an hour after it, so a snapshot that names it finds it). With no sid, every
    item of the snapshot, as before. Read-only."""
    return _session_read(sid, snapshot_path, now_ms)[:2]


def _session_read(sid, snapshot_path=None, now_ms=None, snap0=None):
    """session_items' (items, cold), the snapshot.json it read last ({} when none) and, for a cold session, the
    file's own items, unfiltered ([] for a warm one): session_asks takes the snapshot's threshold and `asks` map
    and the file's closed asks from them without reading either again. `snap0`: snapshot.json as the caller read it
    already, used in place of the first read."""
    path = snapshot_path or C.path("snapshot.json")
    now_ms = now_ms or C.now_ms()
    for attempt in range(2):
        snap = snap0 if attempt == 0 and snap0 is not None else C.read_json(path, {})
        snap = snap if isinstance(snap, dict) else {}
        items = snap.get("items")
        items = list(items.values()) if isinstance(items, dict) else items if isinstance(items, list) else []
        items = [it for it in items if isinstance(it, dict)]
        if not sid:
            return items, None, snap, []
        mine = [it for it in items if session_of(it) == sid]
        ent = (snap.get("cold") if isinstance(snap.get("cold"), dict) else {}).get(sid)
        if not isinstance(ent, dict):
            return mine, None, snap, []
        file = ent.get("file") if isinstance(ent.get("file"), str) else None
        fault = ent.get("fault") if isinstance(ent.get("fault"), str) and ent.get("fault") else None
        rec, error = cold_record(sid, file, os.path.dirname(os.path.abspath(path)))
        if error and attempt == 0:
            continue                          # read the snapshot again once: it may have moved on
        cold = {"file": file, "fault": fault, "error": error}
        have = {it.get("id") for it in mine}
        raw = [it for it in (rec or {}).get("items") or [] if isinstance(it, dict) and session_of(it) == sid]
        for it in raw:
            if it.get("id") not in have:
                c = snapshot_copy(it, now_ms)
                if c is not None:
                    mine.append(c)
        return mine, cold, snap, [it for it in raw if it.get("id") not in have]
    return [], None, {}, []                   # not reached


def _handle_num(h):
    try:
        return int(str(h)[1:])
    except ValueError:
        return 0


# store.js itemVerdict's state for a status that is neither closed nor open (Asks.md 3.2).
VERDICT_STATES = {"deferred": "deferred", "answered": "answered", "rejoin_pending": "rejoining", "unconfirmed": "unconfirmed"}


def verdict(it, threshold=None):
    """An item's verdict, {state, counted, level} (Asks.md 3.2, 4.2, R9): what snapshot.json wrote for it (store.js
    snapshot() writes itemVerdict's `state` and `counted` on every item, and `level` when the verdict has one), else,
    for an item without them (a snapshot from an older writer, a cold file's item, which the writer never rewrites),
    store.js itemVerdict(it, threshold)'s rule: first match, closed; deferred; answered; rejoin_pending as
    "rejoining"; unconfirmed; open or no status: for an agent ask "suggestion" when below the threshold (an unknown one
    reads as needed) and not promoted, else "open", and for a parked question "open"; any other status as itself.
    `counted` only for "open"; `level` for an agent ask that is not unconfirmed (its level, else blocking for a legacy
    `blocking: true`, else needed), else None. The one place Python computes a verdict; test_seams.mjs holds it
    equal to itemVerdict."""
    it = it if isinstance(it, dict) else {}
    agent = it.get("direction") == "agent_to_human"
    status = it.get("status")
    lv = it.get("level") if it.get("level") in A.LEVELS else "blocking" if it.get("blocking") is True else "needed"
    level = lv if agent and status != "unconfirmed" else None
    if isinstance(it.get("state"), str) and isinstance(it.get("counted"), bool):
        return {"state": it["state"], "counted": it["counted"], "level": level}
    th = threshold if threshold in A.LEVELS else "needed"
    if status in CLOSED_STATES:
        state = "closed"
    elif status in VERDICT_STATES:
        state = VERDICT_STATES[status]
    elif status in (None, "open"):
        below = agent and it.get("promoted") is not True and A.LEVELS.index(lv) < A.LEVELS.index(th)
        state = "suggestion" if below else "open"
    else:
        state = str(status)
    return {"state": state, "counted": state == "open", "level": level}


def closed_how(it):
    """Who closed an agent ask, in R7's words: store.js closedHow, its mirror (Asks.md 3.2). resolved: resolvedBy
    agent, answer or branch, else person; dismissed: dismissedBy lapse is lapsed, clear is cleared, else dismissed;
    not closed: None."""
    st = it.get("status") if isinstance(it, dict) else None
    if st == "resolved":
        return it.get("resolvedBy") if it.get("resolvedBy") in ("agent", "answer", "branch") else "person"
    if st == "dismissed":
        return DISMISSED_HOW.get(it.get("dismissedBy"), "dismissed")
    return None


def closed_entry(it):
    """A closed agent ask as snapshot.json's asks[sid].closed holds one (store.js snapshot()): {h, how, turn, at,
    text}; `turn` is the answer's turn for "answer", else the turn it closed at."""
    how = closed_how(it)
    turn = it.get("answeredTurn") if how == "answer" and it.get("answeredTurn") is not None else it.get("resolvedTurn")
    at = it.get("resolvedAt") if it.get("resolvedAt") is not None else it.get("updatedAt")
    return {"h": it["handle"], "how": how, "turn": turn, "at": int(_num(at)),
            "text": it.get("text") if isinstance(it.get("text"), str) else ""}


def _int(v):
    return v if isinstance(v, int) and not isinstance(v, bool) else None


def session_asks(sid, snapshot_path=None, now_ms=None):
    """This session's agent asks as the extractor and the MCP server read them (Asks.md 4.2, 5.5): {rows, closed,
    next, threshold, cold}. Read-only.

    rows: the session's agent asks from session_items (a cold session's from its file, filtered as the
    snapshot is) that have a handle and a text, in the snapshot's order. closed: [{h, how, turn, at, text}],
    newest first by `at` (resolvedAt, else updatedAt): a warm session's from snapshot.json's asks[sid].closed (every
    closed agent ask the store holds); a cold session's built from its file's closed agent asks (closed_how). next:
    asks[sid].next, the session's handle counter (a handle at or past it was never issued). threshold: the
    snapshot's, else config.json's extract.threshold, else needed. cold: session_items'. A row's verdict is
    verdict(row, threshold): the snapshot's own (Asks.md 3.5), or, for a cold file's item or an older snapshot's,
    the same rule computed.
    A snapshot.json from a writer before Asks.md commit 6 carries no `asks` map: closed is then the session's
    dismissed rows alone (that snapshot carries no resolved item) and next is None; a cold session's closed asks
    still come from its file. One before commit 7 carries no `threshold`, `state` or `counted`."""
    now_ms = now_ms or C.now_ms()
    items, cold, snap, raw = _session_read(sid, snapshot_path, now_ms)
    rows = [it for it in items if it.get("direction") == "agent_to_human" and (not sid or session_of(it) == sid)
            and isinstance(it.get("handle"), str) and A.HANDLE.match(it["handle"]) and isinstance(it.get("text"), str)]
    amap = snap.get("asks") if isinstance(snap.get("asks"), dict) else None
    ent = amap.get(sid) if amap is not None and sid and isinstance(amap.get(sid), dict) else None
    nxt = _int(ent.get("next")) if ent else None
    closed, seen = [], set()

    def take(c):
        if isinstance(c, dict) and isinstance(c.get("h"), str) and A.HANDLE.match(c["h"]) and c["h"] not in seen:
            seen.add(c["h"])
            closed.append({"h": c["h"], "how": c.get("how") if isinstance(c.get("how"), str) else "person",
                           "turn": _int(c.get("turn")), "at": int(_num(c.get("at"))),
                           "text": c.get("text") if isinstance(c.get("text"), str) else ""})

    if ent and isinstance(ent.get("closed"), list):
        for c in ent["closed"]:
            take(c)
    for it in rows:                                # dismissed rows (an older snapshot's only closed asks; a cold file's)
        if it.get("status") in CLOSED_STATES:
            take(closed_entry(it))
    for it in raw:                                 # a cold session: every closed agent ask its file holds
        if it.get("direction") == "agent_to_human" and it.get("status") in CLOSED_STATES \
                and isinstance(it.get("handle"), str) and A.HANDLE.match(it["handle"]):
            take(closed_entry(it))
    closed.sort(key=lambda c: c["at"], reverse=True)
    return {"rows": rows, "closed": closed, "next": nxt, "threshold": threshold_of(snap), "cold": cold}


def threshold_of(snap):
    """The threshold every verdict is read at (Asks.md 4.2, 13): snapshot.json's (`snap`, as read: the writer's),
    else config.json's extract.threshold (ledgr_config.threshold), else needed."""
    th = snap.get("threshold") if isinstance(snap, dict) else None
    if isinstance(th, str) and th in A.LEVELS:
        return th
    return K.threshold(C.read_json(C.path("config.json"), {}))


def hold_threshold(cfg):
    """The threshold below which nothing new is recorded with extract.belowThreshold "drop" (Asks.md 13), or None with
    "fold": config.json's extract.threshold as it is now (the person's setting), never the snapshot's, which lags it
    while the writer is behind. The verdicts of recorded items keep reading the snapshot's (threshold_of)."""
    return K.threshold(cfg) if K.below_threshold(cfg) == "drop" else None


def revisable_keys(sid, snapshot_path=None):
    """The norm_key texts of this session's recorded agent asks that a declaration of the same text revises rather
    than makes anew (Asks.md 5.2, 13): neither closed nor unconfirmed (open, deferred, answered), from session_asks
    (the snapshot, a cold session's file). A block item below the hold with one of these texts is not dropped."""
    return {A.norm_key(it["text"]) for it in session_asks(sid, snapshot_path)["rows"]
            if it.get("status") not in CLOSED_STATES + ("unconfirmed",)} - {""}


ARCHIVE_LOOK_FILES = 24                    # Asks.md 5.5: the archive files a handle lookup reads at most
ARCHIVE_LOOK_BYTES = 4 * 1024 * 1024       # ...and the bytes
ARCHIVE_ITEMS = re.compile(r"^items-(\d{1,16})-[a-z0-9]{1,16}\.jsonl$")   # config.js ARCHIVE_ITEMS


def archive_lookup(sid, handle, data_dir=None):
    """A closed agent ask of `sid` that housekeeping moved to archive/<safe sid>/items-*.jsonl, by handle (Asks.md
    5.5 step 4): the newest file first, at most ARCHIVE_LOOK_FILES files and ARCHIVE_LOOK_BYTES bytes; a line counts
    when its handle, anchor.sessionId and agent direction match (the newest such line of the newest file). Returns
    closed_entry() of that line, or None. Legacy <yyyy-mm>.jsonl files and handleWas are not searched. Read-only."""
    d = os.path.join(data_dir or C.DATA, "archive", safe_name(sid))
    try:
        names = [n for n in os.listdir(d) if ARCHIVE_ITEMS.match(n)]
    except OSError:
        return None
    names.sort(key=lambda n: (int(ARCHIVE_ITEMS.match(n).group(1)), n), reverse=True)
    used = 0
    for n in names[:ARCHIVE_LOOK_FILES]:
        p = os.path.join(d, n)
        try:
            size = os.path.getsize(p)
            if used + size > ARCHIVE_LOOK_BYTES:
                break
            used += size
            with open(p, encoding="utf-8") as f:
                lines = f.read().splitlines()
        except (OSError, ValueError):
            continue
        for line in reversed(lines):
            try:
                it = json.loads(line)
            except ValueError:
                continue
            if isinstance(it, dict) and it.get("handle") == handle and it.get("direction") == "agent_to_human" \
                    and session_of(it) == sid:
                e = closed_entry(it)
                if e["how"] is None:
                    e["how"] = "person"            # an archived line is a closed ask (housekeeping takes no other)
                return e
    return None


def lookup_handle(sid, handle, sa, data_dir=None):
    """Where a handle is looked up (Asks.md 5.5), in order, read-only, for the session_asks() result `sa`:
    {"result": "row", "row": it} for an agent ask of the session that is not closed; {"result": "already_closed",
    "how", "turn", "text"} for one in `closed` (or a closed row) or, below `next`, in the archive;
    {"result": "not_recorded"} for an A handle below `next` found nowhere; {"result": "unknown"} for one at or past
    `next`, or, without `next` (an older writer's snapshot), for any handle not found, with `reason`;
    {"result": "not_an_ask"} for anything but an A handle."""
    if not (isinstance(handle, str) and A.HANDLE.match(handle)):
        return {"result": "not_an_ask"}
    for it in sa.get("rows") or []:
        if it.get("handle") == handle and it.get("status") not in CLOSED_STATES:
            return {"result": "row", "row": it}
    for c in sa.get("closed") or []:
        if c.get("h") == handle:
            return {"result": "already_closed", "how": c.get("how"), "turn": c.get("turn"), "text": c.get("text")}
    nxt = sa.get("next")
    if nxt is None:
        return {"result": "unknown", "reason": "snapshot.json carries no handle counter for this session (a writer "
                                               "from before this build), so whether it was issued cannot be told"}
    if _handle_num(handle) >= nxt:
        return {"result": "unknown"}
    e = archive_lookup(sid, handle, data_dir)
    if e:
        return {"result": "already_closed", "how": e["how"], "turn": e["turn"], "text": e["text"], "archived": True}
    return {"result": "not_recorded"}


def recorded_of(rec, now_ms=None):
    """4.2's recorded asks of a session_asks result, as [{h, text, id, status}]: every row that is not closed
    (highest handle first), then every closed entry whose `at` is within RECORDED_DAYS (newest first); each
    handle once. user_text lists the first MAX_SHOWN of them; drop_recorded and the validator's known
    handles take them all."""
    now_ms = now_ms or C.now_ms()
    rows = rec.get("rows") or []
    by_h = {it["handle"]: it for it in rows}
    out, seen = [], set()
    for it in sorted((it for it in rows if it.get("status") not in CLOSED_STATES), key=lambda it: -_handle_num(it["handle"])):
        if it["handle"] not in seen:
            seen.add(it["handle"])
            out.append({"h": it["handle"], "text": it["text"], "id": it.get("id"), "status": it.get("status") or "open"})
    for c in rec.get("closed") or []:
        h = c.get("h") if isinstance(c, dict) else None
        if not isinstance(h, str) or h in seen or now_ms - _num(c.get("at")) > RECORDED_DAYS * 86400_000:
            continue
        seen.add(h)
        row = by_h.get(h) or {}
        out.append({"h": h, "text": c.get("text") if isinstance(c.get("text"), str) else row.get("text") or "",
                    "id": row.get("id"), "status": row.get("status") or "closed"})
    return out


def unconfirmed_rows(sid, items):
    """This session's `unconfirmed` agent asks among `items` (session_items' list), newest first: the higher
    createdTurn first, then the higher handle (Asks.md 6, 5.2, 5.4). Each has a handle and a text."""
    rows = [it for it in items if isinstance(it, dict) and it.get("direction") == "agent_to_human"
            and it.get("status") == "unconfirmed" and (not sid or session_of(it) == sid)
            and isinstance(it.get("handle"), str) and A.HANDLE.match(it["handle"]) and isinstance(it.get("text"), str)]
    rows.sort(key=lambda it: (_num(it.get("createdTurn")), _handle_num(it["handle"])), reverse=True)
    return rows


def unconfirmed_note(sid, snapshot_path=None):
    """The note at the next prompt (Asks.md 6), or "" when there is nothing to name: lib/asks-note-unconfirmed.txt
    with its {items} line replaced by one line `- A14: <text, 140 characters>` per unconfirmed ask of the session
    (snapshot.json through session_items, so a cold session's from its file), newest first, at most NOTE_MAX, then
    `- and N more: open_asks lists them`. A snapshot that is missing, unreadable or from a writer that keeps no
    unconfirmed item names nothing. Read-only; the hook (claude_hook.prompt_turn) imports this module only when
    the note is due."""
    return note_text(unconfirmed_rows(sid, session_items(sid, snapshot_path)[0]))


def note_read(sid, snapshot_path=None, now_ms=None):
    """What the note at a prompt reads (Asks.md 6), from one read of snapshot.json (a cold session's items from its
    file, as session_items): {"readable": the file exists and parses as an object, "updated_at": its updatedAt (the
    writer's time of writing it; 0 when none), "rows": every unconfirmed ask of the session, newest first
    (unconfirmed_rows; the note prints at most NOTE_MAX of them, the prompt event names them all)}. A readable one
    also gives what the list-back at the same prompt reads instead of reading the file again (Asks.md 18.3):
    "items" (the session's items, a cold session's from its file), "threshold" (threshold_of) and "cold"
    (session_items'). Read-only."""
    path = snapshot_path or C.path("snapshot.json")
    snap = C.read_json(path)
    if not isinstance(snap, dict):
        return {"readable": False, "updated_at": 0, "rows": []}
    items, cold, used, _raw = _session_read(sid, path, now_ms, snap0=snap)
    return {"readable": True, "updated_at": int(_num((used or {}).get("updatedAt"))),
            "rows": unconfirmed_rows(sid, items), "items": items, "threshold": threshold_of(used), "cold": cold}


def note_text(rows):
    """The note for these unconfirmed rows (note_read's): lib/asks-note-unconfirmed.txt with its {items} line filled,
    or "" when there are none or the template cannot be read."""
    if not rows:
        return ""
    tpl = C.read_text(os.path.join(C.LIB, "asks-note-unconfirmed.txt"))
    if not tpl or "{items}" not in tpl:
        return ""
    lines = [f"- {it['handle']}: {C.squash(it['text'])[:NOTE_TEXT]}" for it in rows[:NOTE_MAX]]
    if len(rows) > NOTE_MAX:
        lines.append(f"- and {len(rows) - NOTE_MAX} more: open_asks lists them")
    return tpl.replace("{items}", "\n".join(lines), 1)


# ---------- the list-back (docs/design/Asks.md 18) ----------

def asked_turn(it):
    """The turn an ask was made in: its createdTurn, which never moves (anchor.turn moves on a revision), else, for an
    item without one, its anchor's turn, else 0."""
    if it.get("createdTurn") is not None:
        return int(_num(it.get("createdTurn")))
    anc = it.get("anchor") if isinstance(it.get("anchor"), dict) else {}
    return int(_num(anc.get("turn")))


def still_open_rows(sid, items, threshold, turn):
    """Asks.md 18.1, "still open": this session's agent asks among `items` (session_items' or session_asks' rows) whose
    verdict (verdict(it, threshold)) is state open, so counted, the ones on the person's list, made in a turn below
    `turn` (asked_turn). Not candidates, suggestions below the threshold, deferred, answered or rejoining asks, and no
    closed one. Oldest first: asked_turn, then the handle's number. Each has a handle and a text. All of them; the
    callers cut at STILL_OPEN_MAX."""
    turn = int(_num(turn))
    rows = [it for it in items or [] if isinstance(it, dict) and it.get("direction") == "agent_to_human"
            and (not sid or session_of(it) == sid) and isinstance(it.get("handle"), str) and A.HANDLE.match(it["handle"])
            and isinstance(it.get("text"), str) and asked_turn(it) < turn and verdict(it, threshold)["state"] == "open"]
    rows.sort(key=lambda it: (asked_turn(it), _handle_num(it["handle"])))
    return rows


def still_open_of(sid, items, threshold, turn, exclude=()):
    """(entries, more): still_open_rows less the handles in `exclude`, the first STILL_OPEN_MAX as Asks.md 18.2's
    rows {handle, level, asked_turn, turns_ago, text} (level the verdict's; turns_ago = turn - asked_turn; the text
    squashed and cut at STILL_OPEN_TEXT characters), and the number of rows past them."""
    skip = {h for h in exclude or () if isinstance(h, str)}
    rows = [it for it in still_open_rows(sid, items, threshold, turn) if it["handle"] not in skip]
    out = []
    for it in rows[:STILL_OPEN_MAX]:
        at = asked_turn(it)
        out.append({"handle": it["handle"], "level": verdict(it, threshold)["level"], "asked_turn": at,
                    "turns_ago": int(_num(turn)) - at, "text": C.squash(it["text"])[:STILL_OPEN_TEXT]})
    return out, max(0, len(rows) - STILL_OPEN_MAX)


def still_open_lines(entries, more):
    """One line per still_open entry, "- A12 (needed, turn 9): <text>", then "- and N more: open_asks lists them" when
    there are more: the lines of the note at a prompt (lib/asks-note-open.txt) and of the declare_asks and
    resolve_asks text (bin/mcp render_declare, render_resolve), one function for both."""
    lines = [f"- {r.get('handle')} ({r.get('level')}, turn {r.get('asked_turn')}): {r.get('text')}" for r in entries or []]
    if more:
        lines.append(f"- and {more} more: open_asks lists them")
    return lines


def listback_read(sid, turn, snapshot_path=None, now_ms=None, pre=None):
    """What the list-back at a prompt or a SessionStart reads (Asks.md 18.3, 18.4): {"readable": snapshot.json exists
    and parses as an object, "rows": still_open_of's entries at `turn`, "more": the count past them, "cold": the
    session's cold state when its file could not be read (the rows are incomplete then, so none are given), else
    None}. `pre`: note_read's result at the same prompt; when it was readable its items are used and snapshot.json is
    not read again. Read-only."""
    if isinstance(pre, dict) and pre.get("readable") and isinstance(pre.get("items"), list):
        items, threshold, cold = pre["items"], pre.get("threshold"), pre.get("cold")
    else:
        path = snapshot_path or C.path("snapshot.json")
        snap = C.read_json(path)
        if not isinstance(snap, dict):
            return {"readable": False, "rows": [], "more": 0, "cold": None}
        items, cold, used, _raw = _session_read(sid, path, now_ms, snap0=snap)
        threshold = threshold_of(used)
    if isinstance(cold, dict) and (cold.get("error") or cold.get("fault")):
        return {"readable": True, "rows": [], "more": 0, "cold": cold}
    rows, more = still_open_of(sid, items, threshold, turn)
    return {"readable": True, "rows": rows, "more": more, "cold": None}


def listback_text(entries, more):
    """The list-back's note (Asks.md 18.3): lib/asks-note-open.txt with its {items} line filled by still_open_lines, or
    "" when there is no entry or the template cannot be read."""
    if not entries:
        return ""
    tpl = C.read_text(os.path.join(C.LIB, "asks-note-open.txt"))
    if not tpl or "{items}" not in tpl:
        return ""
    return tpl.replace("{items}", "\n".join(still_open_lines(entries, more)), 1)


def safe_name(name):
    """A session id as bin/mcp names its folder: every character outside A-Za-z0-9._- becomes _."""
    return re.sub(r"[^A-Za-z0-9._-]", "_", str(name))


def tool_declaration(sid, turn):
    """The turn's file bin/mcp writes (ledgr-data/mcp/<session>/<turn>.json: the gate's mark and the turn's
    declarations), or None."""
    if turn is None or not sid:
        return None
    try:
        d = C.read_json(C.path("mcp", safe_name(sid), f"{int(turn)}.json"))
    except (TypeError, ValueError):
        return None
    if isinstance(d, dict) and d.get("session_id") == sid and d.get("turn") == int(turn) and isinstance(d.get("asks"), list):
        return d
    return None


def declared_v2(decl):
    """A turn file in the shape of Asks.md 5.1 (v 2: entries settled once). A v 1 file (a server started before
    the additive declare) has no `settled`: every entry is re-emitted at every Stop, as before."""
    v = decl.get("v") if isinstance(decl, dict) else None
    return isinstance(v, int) and not isinstance(v, bool) and v >= 2


def unsettled(decl):
    """The entries of a turn's declarations the Stop re-emits (Asks.md 5.1): in a v 2 file those whose `settled`
    is not true, in a v 1 file every one. The file's own dicts, in its order."""
    asks = [a for a in (decl or {}).get("asks") or [] if isinstance(a, dict)]
    return [a for a in asks if a.get("settled") is not True] if declared_v2(decl) else asks


def tool_asks(decl, sid, turn, text, snapshot_path=None):
    """A turn's declared asks, validated again at Stop (Asks.md 5.1): the entries not yet settled (unsettled),
    each by itself (MAX_ASKS is per call, not per turn), quotes against the turn's text, repeat_of against every
    handle of the session (session_asks: its rows, then its closed entries). Options and the recommendation come
    from the declaration, else from the writer's item in snapshot.json (a cold session's from its file); when
    neither has them the key is left out, so the writer keeps the item's own. The summary comes from the
    declaration alone, unchanged (the snapshot carries none); a declaration without one (an older server) leaves
    the key out, and the writer keeps the item's own. An option's consequence (`leads_to`, Asks.md 16) travels with
    the declaration's options: each label goes back as {label, leads_to} so the one validator reads it again, and
    the re-emit carries `leads_to` exactly when the declaration did (the store replaces both with options). A
    checklist (Asks.md 17) comes from the declaration alone, as the summary: the re-emit carries the key exactly when
    the declaration did (an empty list included), else leaves it out and the writer keeps the item's own. Its lines'
    types (`checklist_types`, Asks.md 22) travel with the lines: each typed line goes back as {line, type} so the one
    validator reads it again, and the re-emit carries `checklist_types` exactly when the declaration did (the store
    replaces both with the lines)."""
    sa = session_asks(sid, snapshot_path)
    mine = {}
    for it in sa["rows"]:
        anc = it.get("anchor") if isinstance(it.get("anchor"), dict) else {}
        if it.get("origin") == "tool" and turn in (it.get("createdTurn"), anc.get("turn")):
            mine[A.norm_key(it["text"])] = it
    known = {it["handle"]: {"id": it.get("id"), "status": it.get("status") or "open"} for it in sa["rows"]}
    for c in sa["closed"]:
        if isinstance(c, dict) and isinstance(c.get("h"), str) and c["h"] not in known:
            known[c["h"]] = {"id": None, "status": "closed"}
    out = []
    for a in unsettled(decl):
        r = {k: a.get(k) for k in ("text", "level", "kind", "quote", "summary")}
        r["repeat_of"] = a.get("repeat_of_handle") or a.get("repeat_of")
        if isinstance(a.get("checklist"), list):
            r["checklist"] = a["checklist"]
            ty = a.get("checklist_types")
            if isinstance(ty, list) and len(ty) == len(r["checklist"]):
                r["checklist"] = [{"line": ln, "type": k} if isinstance(ln, str) and isinstance(k, str) and k != "text" else ln
                                  for ln, k in zip(r["checklist"], ty)]
        src = a if isinstance(a.get("options"), list) else mine.get(A.norm_key(a.get("text") or ""))
        keep_opts = isinstance(src, dict) and isinstance(src.get("options"), list)
        if keep_opts:
            r["options"], r["recommended"] = src.get("options"), src.get("recommended")
            cons = src.get("leads_to")
            if isinstance(cons, list) and len(cons) == len(r["options"]):
                r["options"] = [{"label": o, "leads_to": c} if isinstance(o, str) and isinstance(c, str) and c else o
                                for o, c in zip(r["options"], cons)]
        for v in A.validate([r], text, "tool", known, leads=True, checklist=True):
            v["quote_verified"] = True if v["quote"] else None
            if not keep_opts:
                v.pop("options", None)
                v.pop("recommended", None)
            out.append(v)
    return out


def settle_declared(sid, turn, taken):
    """After the asks event that re-emitted them is spooled (the adapter's Stop, Asks.md 5.1): each entry of the
    turn's v 2 file that is still exactly one of `taken` (unsettled() as extract() read them) gets `settled: true`,
    under the lock bin/mcp writes the file under. An entry a later call replaced meanwhile is left unsettled; a v 1
    file is never changed. Returns how many were marked."""
    if not taken or turn is None or not sid:
        return 0
    try:
        path = C.path("mcp", safe_name(sid), f"{int(turn)}.json")
    except (TypeError, ValueError):
        return 0
    with C.Lock("mcp-" + sid):
        d = C.read_json(path)
        if not (isinstance(d, dict) and d.get("session_id") == sid and d.get("turn") == int(turn)
                and isinstance(d.get("asks"), list) and declared_v2(d)):
            return 0
        n = 0
        for e in d["asks"]:
            if isinstance(e, dict) and e.get("settled") is not True and e in taken:
                e["settled"] = True
                n += 1
        if n:
            C.write_json(path, d)
    return n


def whole_text(turn_text, msg):
    """The text a declared quote is checked against: the turn's text (the turn file, which ends with
    the final message since 2026-11-10), with msg added only when it is not in it already, so no
    passage is there twice."""
    if turn_text and (not (msg or "").strip() or C.squash(msg) in C.squash(turn_text)):
        return turn_text
    return "\n\n".join(x for x in (turn_text, msg) if x)


def user_text(prose, rec, recd, max_chars, now_ms=None):
    """What the model is shown (Asks.md 4.2): the session line, RECORDED ASKS (`recd`, session_asks'
    result: `<handle>: <text, 200 characters>` per line, live rows first, highest handle first, then closed
    ones, newest first, at most MAX_SHOWN; no state, no origin), then the message."""
    lines = [f"SESSION: {rec.get('session_name') or 'unnamed'} ({rec.get('repo') or '?'}, {rec.get('cwd') or '?'})"]
    shown = recorded_of(recd, now_ms)[:MAX_SHOWN]
    lines.append("RECORDED ASKS (already in ledgr for this session; never list one again):" if shown
                 else "RECORDED ASKS: none")
    lines += [f"{r['h']}: {C.squash(r['text'])[:200]}" for r in shown]
    body = prose
    if len(body) > max_chars:
        body = body[-max_chars:]
        lines.append("(message truncated at the start)")
    lines += ["MESSAGE:", "<message>", body, "</message>"]
    return "\n".join(lines)


def outside_fences(prose):
    """The message without its fenced blocks and its block-quote lines (Asks.md 4.2): a fence opens at a
    line of at most three spaces then three or more backticks or tildes, and runs to the closing fence of the
    same character and at least that length (a line of only that, trailing space allowed), or to the end; a
    block-quote line is at most three spaces, then ">"."""
    out, close = [], None
    for line in (prose or "").split("\n"):
        if close is not None:
            if close.match(line):
                close = None
            continue
        m = FENCE_OPEN.match(line)
        if m:
            close = re.compile(r"^ {0,3}" + re.escape(m.group(1)[0]) + "{" + str(len(m.group(1))) + r",}[ \t]*$")
            continue
        if not QUOTE_LINE.match(line):
            out.append(line)
    return "\n".join(out)


def _names_handle(text, nxt, handles):
    """The first token A<n> of `text` (not inside a longer word) that names an issued handle: n below the
    session's counter `nxt`, or, without one, a recorded handle. Else None."""
    for m in HANDLE_TOKEN.finditer(text or ""):
        n = int(m.group(1))
        if nxt is not None:
            if 1 <= n < nxt:
                return f"A{n}"
        elif m.group(0) in handles:
            return m.group(0)
    return None


BELOW_REASON = "below setting"           # Asks.md 13: a drop's reason, a block's or the extractor's


def drop_recorded(asks, prose, rec, now_ms=None, hold=None):
    """-> (kept, dropped). The extractor never re-raises (R3) and never returns what R4 rules out: an ask
    is dropped, first match, when (1) its level is optional, (2) `hold` is a threshold (hold_threshold:
    extract.belowThreshold "drop", Asks.md 13) and its level is below it, (3) it is marked repeat_of a
    recorded handle, (4) its norm_key(text) equals a recorded ask's, (5) its text names an issued handle
    (_names_handle), or (6) its verified quote is in the message but not in outside_fences(prose). A candidate
    whose quote did not verify is kept. `rec` is session_asks' result; each drop is {text, reason}."""
    recd = recorded_of(rec, now_ms)
    by_key = {}
    for r in recd:
        by_key.setdefault(A.norm_key(r["text"]), r["h"])
    by_key.pop("", None)
    handles = {r["h"] for r in recd}
    nxt = rec.get("next") if isinstance(rec.get("next"), int) and not isinstance(rec.get("next"), bool) else None
    whole, outside = C.squash(prose or ""), None
    kept, dropped = [], []
    for a in asks:
        why, key = None, A.norm_key(a.get("text") or "")
        if a.get("level") == "optional":
            why = "optional"
        elif hold is not None and K.below(a.get("level"), hold):
            why = BELOW_REASON
        elif a.get("repeat_of_handle"):
            why = f"marked {a['repeat_of_handle']}"
        elif key in by_key:
            why = f"same text as {by_key[key]}"
        else:
            named = _names_handle(a.get("text"), nxt, handles)
            if named:
                why = f"names {named}"
            elif a.get("quote"):
                q = C.squash(a["quote"])
                if outside is None:
                    outside = C.squash(outside_fences(prose))
                if q and q in whole and q not in outside:
                    why = "fenced"
        if why:
            dropped.append({"text": a.get("text"), "reason": why})
        else:
            kept.append(a)
    return kept, dropped


def model_asks(prose, cfg, rec, sid, snapshot_path=None):
    """Call the configured provider on `prose` with this session's recorded asks listed (session_asks,
    user_text); returns (asks, provider_result). The model's asks go through ledgr_asks.validate (known: every
    recorded handle) and then drop_recorded; provider_result["dropped"] says each drop, at most MAX_DROPPED."""
    max_chars = int((cfg.get("extract") or {}).get("max_chars") or 60000)
    system = C.read_text(os.path.join(C.LIB, "extract-system.txt"))
    now_ms = C.now_ms()
    recd = session_asks(sid, snapshot_path, now_ms)
    known = {r["h"]: {"id": r["id"], "status": r["status"]} for r in recorded_of(recd, now_ms)}
    r = providers.call(cfg, system, user_text(prose, rec, recd, max_chars, now_ms), A.schema())
    r["truncated"] = len(prose) > max_chars
    if not r.get("ok"):
        return [], r
    try:
        data = r["data"] if r.get("data") is not None else A.parse_json_text(r["text"])
        items = A.container(data)
    except Exception as ex:
        r["ok"], r["error"] = False, f"invalid JSON from model: {ex}"[:300]
        return [], r
    rejected = []
    asks = A.validate(items, prose, "extract_model", known, rejected=rejected)
    if rejected:
        r["rejected"] = rejected
    asks, dropped = drop_recorded(asks, prose, recd, now_ms, hold=hold_threshold(cfg))
    r["dropped"] = dropped[:MAX_DROPPED]
    return asks, r


def extract(msg, cfg, rec, sid, snapshot_path=None, turn=None, turn_text=None):
    t0 = time.monotonic()
    ex = cfg.get("extract") or {}
    # Who reads a reply that declared nothing (Asks.md 19.1): "model" (block-first; always-model reads as it, Asks.md
    # 4.1: its one effect, the model beside a valid block, R2 ends), "agent" (the Stop hook handed the turn back to
    # the agent, Asks.md 19.2: no model call, no audit) or "none" (block-only).
    reader = K.turn_end(cfg)
    res = {"source": None, "asks": [], "model": None, "provider": None, "usage": None, "ms": 0,
           "error": None, "block_error": None, "extract_request_id": None}

    def done():
        res["ms"] = int((time.monotonic() - t0) * 1000)
        return res

    def take(r):
        res.update(model=r.get("model"), provider=r.get("provider"), usage=r.get("usage") or None,
                   extract_request_id=r.get("request_id"))
        if r.get("truncated"):
            res["truncated"] = True
        if r.get("detail"):
            res["error_detail"] = r["detail"]
        if r.get("rejected"):
            res["rejected"] = (res.get("rejected") or []) + r["rejected"][:10]

    decl = tool_declaration(sid, turn)
    pb = parse_block.parse(msg or "")
    block_ok = pb["found"] and pb["valid"] and len(pb["asks"]) > 0     # a valid non-empty block
    # 1. The gate: the agent called a ledgr tool this turn (its turn file, asks or none) and wrote no valid
    # non-empty block. No model call, whatever the reply's length or extract.mode.
    if decl is not None and not block_ok:
        res.update(source="tool", gate="tool", provider="mcp", replaces_turn=False, quotes="verified",
                   tool_calls=decl.get("calls"))
        res["asks"] = tool_asks(decl, sid, turn, whole_text(turn_text, msg), snapshot_path)
        # The entries re-emitted here, for the adapter to mark settled once the event is spooled (settle_declared;
        # it takes the key out of the result first). A v 1 file is re-emitted whole at every Stop: none.
        taken = unsettled(decl) if declared_v2(decl) else []
        if taken:
            res["settle"] = taken
        if pb.get("pointer"):
            res["pointer"] = pb["pointer"]
        if pb["found"]:
            res["block_found"], res["block_error"] = True, pb["error"]
        return done()
    # 2. Too short to ask anything.
    if len((msg or "").strip()) < MIN_CHARS:
        res["source"] = "skip"
        return done()
    res["block_found"] = pb["found"]                                    # the agent wrote a block (any)
    if pb.get("form"):
        res["block_form"] = pb["form"]                                  # bullets | json | mixed
    if pb.get("pointer"):
        res["pointer"] = pb["pointer"]                                  # "ledgr: N items for you, M blocking"
    if pb["found"] and not pb["valid"]:
        res["block_error"] = pb["error"]
    if pb.get("rejected"):
        res["rejected"] = pb["rejected"][:10]

    # 3. A block that parses gates, with items or as an empty JSON array ("no asks"). One that does not parse
    # declares nothing and does not gate (Asks.md 12.3).
    if pb["found"] and pb["valid"]:
        if not block_ok:
            res.update(source="skip", gate="block")
            return done()
        kept = pb["asks"]
        hold = hold_threshold(cfg)
        low = [a for a in pb["asks"] if hold is not None and K.below(a.get("level"), hold)]
        if low:
            # Asks.md 13: with extract.belowThreshold "drop", a block's items below config.json's threshold are not
            # recorded (each said in `dropped`), except one that revises a recorded ask: its text is that of an ask of
            # the session neither closed nor unconfirmed (open, deferred, answered), the tool's revise match; none left
            # is a block that declared nothing.
            live = revisable_keys(sid, snapshot_path)
            gone = [a for a in low if A.norm_key(a.get("text") or "") not in live]
            kept = [a for a in pb["asks"] if not any(a is g for g in gone)]
            if gone:
                res["dropped"] = [{"text": a.get("text"), "reason": BELOW_REASON} for a in gone][:MAX_DROPPED]
            if not kept:
                res.update(source="skip", gate="block")
                return done()
        res["source"], res["asks"] = "block", kept
        rate = float(ex.get("audit_rate") or 0)
        if reader == "model" and rate > 0 and random.random() < rate:
            asks, r = model_asks(pb["prose"], cfg, rec, sid, snapshot_path)
            if r.get("ok"):
                have = {A.norm_key(a["text"]) for a in pb["asks"]}
                C.log(json.dumps({"session_id": sid, "turn": rec.get("turn"),
                                  "block": [a["text"] for a in pb["asks"]],
                                  "model": [a["text"] for a in asks],
                                  "missing_in_block": [a["text"] for a in asks if A.norm_key(a["text"]) not in have]},
                                 ensure_ascii=False), name="extract-audit.jsonl")
        return done()

    # 4. block-only never calls a model, nor does agent (the hand-back, Asks.md 19.2: gate "agent"); otherwise the
    # model, then the drops (model_asks).
    if reader == "none":
        res["source"] = "skip"
        return done()
    if reader == "agent":
        res.update(source="skip", gate="agent")
        return done()
    asks, r = model_asks(pb["prose"], cfg, rec, sid, snapshot_path)
    take(r)
    if not r.get("ok"):
        res["error"] = r.get("error") or "model call failed"
        res["source"] = "error"
        return done()
    res["source"], res["asks"] = "model", asks
    res["dropped"] = r.get("dropped") or []
    return done()
