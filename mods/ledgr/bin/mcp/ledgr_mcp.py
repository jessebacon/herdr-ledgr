#!/usr/bin/env python3
"""ledgr MCP server: a stdio Model Context Protocol server, the third spool producer (after the
Claude Code hooks and the capture box). An agent declares its asks of the person with a tool call
instead of a fenced ledgr-asks block; the server checks them with the shared validator
(lib/ledgr_asks.py), marks repeats against the session's recorded asks (lib/ledgr_extract.session_asks:
snapshot.json's items and its asks map, a cold session's file, the archive), and drops one `asks` spool event
with `source: "tool"` through
lib/ledgr_spool.py. Standard library only, Python 3.9 or newer. README.md beside this file covers
registration, permissions, the Stop hook and what the writer does with the event.

Protocol: newline-delimited JSON-RPC 2.0 on stdin and stdout, dual-era:
  - legacy (2025-11-25 and earlier): `initialize` answers the requested version when it is one of
    LEGACY, else the newest of LEGACY; `notifications/initialized`; `ping`.
  - modern (2026-07-28): no handshake; every request carries `_meta` protocolVersion and
    clientCapabilities; `server/discover`; results carry `resultType` and serverInfo in `_meta`; an
    unknown version is error -32022 with the supported list.
  Methods: initialize, ping, server/discover, tools/list, tools/call, and (modern) subscriptions/listen,
  acknowledged and held open (the tool list never changes, so nothing is ever sent on it) until
  notifications/cancelled. Any other request is -32601; notifications are never answered; a response
  from the client is ignored. Stdout carries protocol
  messages only: the protocol stream is a private duplicate of fd 1, and fd 1 itself is pointed at
  stderr, so a stray print can never corrupt it. The log is ledgr-data/log/mcp.log.

Identity: HC_TERMINAL_ID (else LEDGR_TERMINAL) and CLAUDE_CONFIG_DIR, read at start, plus this
process's ancestry (the agent process that started the server). The session is resolved at every
call from terminals/<t>.json, because the hooks may map it after the server started:
  - the map entry's owner_pid is one of our ancestors: that session, its turn and prompt_id;
  - a nearer ancestor runs the same program as the recorded owner, or the owner is another live
    process: another agent owns the terminal (a child `claude -p` inherits HC_TERMINAL_ID), refused;
  - no entry, or its owner is gone, or (no pid to compare) it names another config folder: the
    terminal's synthetic session `herdr:<t>`, exactly as the capture box does, said in the result.
  No terminal id, or LEDGR_INNER set (a process a ledgr hook started): tools/list is empty.

Tools: declare_asks(items), resolve_asks(handles, note?), open_asks(), parked_questions().
Every declare_asks item needs a summary (2026-11-23: what the user must do, readable without the reply;
ledgr_asks.summary_of): a call with an item that has none is refused whole, with nothing written.
Every tool call of a resolved session that is not off first marks the turn (mark_turn,
docs/design/Asks.md 5.1): it creates ledgr-data/mcp/<session>/<turn>.json or adds one to its `tools`
counts, so the Stop hook makes no model call for a turn in which the agent called any ledgr tool.
declare_asks merges its accepted asks into that file (v 2: the union of the turn's declarations by handle and
text, each entry with its handle, call and `settled`; calls, event ids, `withdrawn`, the last call's handles, the
marks kept): a second declare_asks in the same turn adds to the first (Asks.md 5.1, R6), every event carries
`replaces_turn: false`, and an empty `items` records and spools nothing. The Stop hook re-emits each entry once
and marks it settled (ledgr_extract.settle_declared). resolve_asks takes the entries whose handles it closes out
of the file (`withdrawn`). The result's `turn_declared` lists every entry still open, and the pointer counts its
counted rows, not only this call's. After
emitting it waits up to LEDGR_MCP_WAIT_MS (default 2500) for the writer to ingest the event and reads
the handles from snapshot.json; when an event waits (over 5 s with store.json not written since) it
does not wait: the writer is behind (its claim in Herdr's shared.json shows it at work, or nothing says
more yet) or stalled (over WRITER_STALL_S, or the claim is gone, stale, stuck or backing off), and a
stalled writer is said plainly: the items are queued, not shown, and the agent tells the user and lists
them in its reply (writer_state, 2026-11-19). resolve_asks looks each handle up (Asks.md 5.5,
ledgr_extract.lookup_handle: the session's asks, snapshot.json's asks[sid].closed, its counter `next`, below it
the archive) and drops one `act` event per ask not closed (action "resolve", actor "agent", the handle, the
turn); every handle gets a result: resolved, already_closed (how, turn), not_recorded, unknown or not_an_ask
(Asks.md 5.3). It waits for the writer the same way.
Every result is result(name, data): the structured content is the whole answer and the text is render(name,
data), a function of it alone (Asks.md 5.6, R8): what the text says beyond the rows is in `warnings` ({code,
text}: writer_stalled, writer_behind, handles_pending, cold_unreadable, synthetic_session, not_checked), `notes`,
`do_next` (declare_asks' closing instruction, one of four fixed sentences) and `explain`. declare_asks gives each
item its `effect` (new, same_turn, revised, confirmed, reopened, raised_again with `closed`) and `repeat_result`
for a repeat_of that names no recorded ask, and an item whose text opens with an id or ends with a colon, or whose
summary opens with a label or an id, `text_hints` and one note each, never a refusal (Asks.md 14); a turn with more
than MANY_ASKS open declared asks, `turn_hints: ["many_asks"]` and one note (Asks.md 15); an option may be
{label, leads_to} (Asks.md 16): the event's ask keeps the labels as `options` and carries `leads_to` beside them,
and a malformed option is dropped with a note, never the item; an item may carry `checklist`, its lines (Asks.md
17): 2 to 8, one line each, a single line dropped with a note, an empty list taking the item's away, the row's
`checklist` the number of lines; a line may be {line, type}, type step, yesno or text (Asks.md 22): the event's
ask keeps the lines as `checklist` and carries `checklist_types` beside them when a line is not text, an
object without a line dropped and an unknown type read as text, each with a note, never the item; open_asks lists
the open rows (counted first, at most MAX_LIST) with their state, the unconfirmed ones and the ones closed in the
last 7 days, with `totals`.
Below the threshold (docs/design/Asks.md 13): with config.json extract.belowThreshold "drop", an item of a
declare_asks call whose level is below the verdict's threshold and that would make a new ask (effect new or
raised_again) or confirm an unconfirmed one is not spooled and not written to the turn file; it appears in `items`
with handle null, effect "below_setting", counted false, and in `below_setting` ({item, level, kind, text}), and
do_next begins with DO_NEXT_BELOW. One that revises a recorded ask is applied as declared. Every declare_asks
result carries `below_setting` (empty when none) and `setting` ({threshold, below}).
Unconfirmed asks (docs/design/Asks.md 3.1, commit 4): what the extractor's model read in the agent's prose
is kept `unconfirmed`, never counted and never among `open`. Its handle is known: declare_asks with
repeat_of naming it (or with its text) reaches the writer as a declaration of that item, which keeps its
handle; resolve_asks closes it. declare_asks, resolve_asks and open_asks list the session's candidates as
they stand after the call (`unconfirmed`, newest first: 8 rows {handle, turn, origin, text}, or open_asks'
20 rows with state, counted, level_hint, kind and created_turn; `unconfirmed_more` counts the rest).
The list-back (docs/design/Asks.md 18): declare_asks and resolve_asks hand the agent its own open asks of earlier
turns, so it can withdraw what its own work made moot: `still_open` ({handle, level, asked_turn, turns_ago, text},
the session's open, counted asks whose createdTurn is below the call's turn, oldest first, at most 8, the text cut at
100; less what the call resolved, by name, and the turn's declarations with the asks they name; [] when the
session's cold file cannot be read), `still_open_more` (the rest) and, when still_open is not empty,
`still_open_rule` (STILL_OPEN_RULE), read from what the call already read after its wait. With config
asks.listBack false no such key. open_asks is unchanged.
Away (docs/design/Asks.md 21.3): every declare_asks result carries `away` (ledgr-data/away.json, ledgr_config.away). While
away, the asks the call recorded at level blocking (effect new, same_turn, revised, confirmed, reopened or raised_again;
state open, or pending while the writer is behind) go into `ask_now` ({questions, handles}: the first four with two to
four choices, listing.js choicesOf's rule, shaped for the agent's question prompt, away_question) or `ask_in_reply`
([{handle, text}]: the rest); needed asks into neither; do_next then begins with AWAY_DO_NEXT, and the turn file keeps
`ask_now.handles` (keep_ask_now) for the PostToolUse hook that records the answers (adapters/claude/post-tool.sh). With
away off no key but `away: false`.

Cold sessions (retention Phase 2): a session nobody touched for retention.coldDays has its items in
ledgr-data/cold/<file>, named by snapshot.json's `cold` map, and its record in store.json. Every read here
goes through ledgr_extract.session_items, so open_asks, the repeats and the handle maps read that file,
filtered as the snapshot is: the same answers as for a warm session, with no wait (the writer thaws the
session at the event's pass, and the file stays at least an hour after). When the session's file cannot be
read (the writer's fault on its record, or this server's own read), declare_asks and resolve_asks still
send their events (the writer holds them in cold/held/<session>/ and applies them once the session is
read, reset or forgotten; resolve_asks sends an ask it cannot look up by handle, item null, which store.js
on_act resolves by handle), stay ok, add `cold` to the data and two lines: what happened, and to tell the
user and list the items. A wait that finds its event held (cold/held/, by event id) ends at once,
`writer: "held"`; an event gone from the spool and not held was applied, even while a snapshot.json the writer
could not write after the thaw still names the session cold (its handles may then read as pending).

Disabled spaces: a session is off when its record (sessions/<sid>.json) has `ledgr_off: true` (the
hooks set it at the prompt that finds its Herdr space disabled, so a turn that began off stays off) or
its `space` is in config.json spaces.disabled (missing: []). The space is the record's, else the map
entry's; a synthetic session with none recorded gets one live `hc get` (ledgr_map.herdr_space), the
lookup the panel makes for it. Every tool then answers ok with `off: true` and its usual fields empty,
writes nothing (no spool event, no mcp/<session>/<turn>.json) and logs one `off` line. The
instructions tell the agent to list what it needs in its reply when a call answers `off: true`.
"""
import json
import os
import re
import subprocess
import sys
import time
import traceback

sys.dont_write_bytecode = True       # never a __pycache__ in the mod folder (a save there reloads the mod)
HERE = os.path.dirname(os.path.abspath(__file__))
BIN = os.path.dirname(HERE)
sys.path[:0] = [p for p in (os.path.join(BIN, "lib"), BIN) if p not in sys.path]
import ledgr_core as C  # noqa: E402
import ledgr_asks as A  # noqa: E402
import ledgr_config as K  # noqa: E402
import ledgr_map as M  # noqa: E402
import ledgr_spool as S  # noqa: E402
import ledgr_extract as X  # noqa: E402

MODERN = ("2026-07-28",)
LEGACY = ("2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05")
PV = "io.modelcontextprotocol/protocolVersion"
CAPS = "io.modelcontextprotocol/clientCapabilities"
CLIENT = "io.modelcontextprotocol/clientInfo"
SERVER = "io.modelcontextprotocol/serverInfo"
LOG = "mcp.log"
SHELLS = {"sh", "bash", "zsh", "dash", "ksh", "fish", "-sh", "-bash", "-zsh", "nohup", "env"}
KEEP_TURNS = 50
WRITER_STALE_S = 5
# A writer that has written nothing since the oldest waiting spool event arrived, that long ago, is not
# applying events (2026-11-19): mods/ledgr/writer.js PASS_STUCK_MS (test_mcp.py checks they agree).
WRITER_STALL_S = 90
# A claim Herdr saved that no writer renewed for this long: its holder stopped (it beats every 60 s).
CLAIM_STALE_S = 180


def _version():
    m = C.read_json(os.path.join(os.path.dirname(BIN), "mod.json"), {})
    return m.get("version") if isinstance(m, dict) and isinstance(m.get("version"), str) else "0"


SERVER_INFO = {"name": "ledgr", "title": "ledgr", "version": _version()}

INSTRUCTIONS = (
    "ledgr keeps the list of what the user must decide or do beside this conversation. It exists to cut the "
    "back and forth and to clear what blocks you; it is not a way to hand work to the user. Before you "
    "declare anything, do all the task needs that you can do yourself: look it up, run it, test it, and "
    "where a choice is yours to make, make it and say what you chose. Stop before a step the task "
    "needs that cannot be undone, and ask for a go-ahead. When a reply leaves something blocking or needed "
    "that only the user can give (a decision that is theirs, something only they know or hold, an action "
    "or check you cannot make yourself, a review they asked for, that go-ahead), call declare_asks once, "
    "when the work of the reply is done, and end the reply with the pointer line it returns (only a line a call "
    "returned in this reply), instead of a closing list or a ledgr-asks block. Never declare work you could do yourself, and never ask the user "
    "to look up, verify or summarise what you can. A step beyond what you were asked is an offer: do not "
    "take it and do not declare it; a line of prose is enough. Something "
    "you are waiting on from your own subagents, tools, builds, tests or processes is not an ask of the user, "
    "even when you write \"I need\": say it in prose and declare nothing. Give each item a summary that "
    "stands on its own: exactly what you need and in what form, what you have already done or ruled out, "
    "what you will do with each possible answer, the answer you recommend and why, and anything that cannot "
    "be undone. open_asks shows what is already recorded, with "
    "handles such as A7; when the user's message answers or drops one of them, call resolve_asks with its "
    "handle before declaring anything new. Withdraw an ask your own work has since made moot the same way, with a "
    "note saying why: you no longer need its answer. Never withdraw one because it is old. A second declare_asks "
    "call adds to the first: repeat_of revises an "
    "item, resolve_asks withdraws it. Items marked unconfirmed were read from your prose by ledgr's extractor and "
    "do not count: declare each real one with repeat_of set to its handle, and leave or resolve the rest. When a "
    "ledgr tool answers off: true, ledgr is off in this space: list what you need from the user in your reply "
    "instead. Act on every warning a tool result carries (warnings): when one says ledgr's writer is not "
    "applying events, or that ledgr cannot read this session's earlier items, the user cannot see these items "
    "in ledgr yet: say so and list them in your reply as well.")

# A session where ledgr is off (spaces.disabled): (the result's note, its text) per tool.
OFF_WORDS = {
    "declare_asks": ("ledgr is off in this space: declared nothing; list what you need from the user in your reply",
                     "ledgr is off in this space: declared nothing. List what you need from the user in your "
                     "reply, as you would without ledgr, and end it without a pointer line."),
    "resolve_asks": ("ledgr is off in this space: closed nothing; asks are not tracked here",
                     "ledgr is off in this space: closed nothing. Asks are not tracked here."),
    "open_asks": ("ledgr is off in this space: no asks are tracked here; list what you need from the user in your reply",
                  "ledgr is off in this space: no asks are tracked here. List what you need from the user in "
                  "your reply."),
    "parked_questions": ("ledgr is off in this space: no parked questions are released here",
                         "ledgr is off in this space: no parked questions are released here."),
}

MAX_RESOLVE = 30                     # handles per resolve_asks call (the extractor lists at most 30 open asks)
CLOSED = ("resolved", "dismissed")   # store.js isClosed
# Asks.md 5.2, 5.4: the unconfirmed asks (candidates the extractor's model found in the agent's prose) a result
# lists, newest first; the rest are counted in `unconfirmed_more`.
UNCONFIRMED_SHORT = 8                # declare_asks, resolve_asks
UNCONFIRMED_LIST = 20                # open_asks
# Who recorded an ask, in the two words every tool result and the corpus use (Asks.md 5.4).
ORIGIN_WORDS = {"tool": "declared", "extract_block": "declared", "extract_model": "extracted"}

ITEM_SCHEMA = {
    "type": "object",
    "properties": {
        "level": {"type": "string", "enum": ["blocking", "needed"],
                  "description": "blocking: you stopped or cannot finish without it. needed: you went on, "
                                 "but the work is unfinished until the user acts."},
        "kind": {"type": "string", "enum": sorted(A.KINDS)},
        "text": {"type": "string", "description": "One line: what the user must do or decide, in plain words. Name the "
                                                  "thing by what it is; an id of your own goes after the name, in "
                                                  "brackets. The first 50 characters must carry the request."},
        # No maxLength: a client that checks the schema would refuse a long summary, which ledgr cuts instead.
        "summary": {"type": "string",
                    "description": "Begin with the request itself. Required. The item standing on its own, so the "
                                   "user can act on it without "
                                   "rereading your reply: exactly what you need from them and in what form, what "
                                   "you have already done or ruled out, what you will do with each possible "
                                   "answer, the answer you recommend and why, and anything that cannot be undone. "
                                   f"Markdown; line breaks are kept; cut at {A.MAX_SUMMARY:,} characters."},
        "quote": {"type": "string", "description": "The sentence of your reply it comes from, verbatim."},
        # Asks.md 16: an option is its label, or {label, leads_to}. No maxLength on leads_to: ledgr cuts a long one.
        "options": {"type": "array", "maxItems": A.MAX_OPTIONS,
                    "items": {"anyOf": [
                        {"type": "string"},
                        {"type": "object",
                         "properties": {"label": {"type": "string", "description": "The option, as the user picks it."},
                                        "leads_to": {"type": "string",
                                                     "description": "One line: what choosing it leads to."}},
                         "required": ["label"], "additionalProperties": False}]},
                    "description": "Only when there is a choice. Each option is its label, or {label, leads_to} with "
                                   "one line on what choosing it leads to, so the summary need not say it."},
        "recommended": {"type": "string", "description": "The label of the option you recommend, if any."},
        # Asks.md 17: no minItems, maxItems or maxLength: ledgr drops a single line and cuts a long list or line, with
        # a note, so a client that checks the schema must not refuse one. Asks.md 22: a line is a string or
        # {line, type}; no enum on type for the same reason (an unknown word reads as text, with a note).
        "checklist": {"type": "array",
                      "items": {"anyOf": [
                          {"type": "string"},
                          {"type": "object",
                           "properties": {"line": {"type": "string", "description": "The line, as the user reads it."},
                                          "type": {"type": "string", "description": "step, yesno or text."}},
                           "required": ["line"], "additionalProperties": False}]},
                      "description": "Only when the ask holds several related needs: one short line per need, in "
                                     f"order, unnumbered ({A.MIN_CHECKLIST} to {A.MAX_CHECKLIST}, each cut at "
                                     f"{A.MAX_CHECKLIST_LINE} characters). A line is a string, or {{line, type}} with "
                                     "type step when the user only has to do it or check it off, or yesno when it is "
                                     "a yes-or-no question. Leave a line that needs words a plain string (type text). "
                                     "The summary says what they are for and need not repeat them. An empty list "
                                     "removes the item's checklist."},
        "repeat_of": {"type": "string", "description": "The handle (A7) of a recorded ask this item revises (an open "
                                                       "one), confirms (an unconfirmed one) or raises again (a closed "
                                                       "one)."},
    },
    "required": ["level", "kind", "text", "summary"],
    "additionalProperties": False,
}

# Said when a declare_asks call is refused for an item with no summary (2026-11-23): what a summary holds.
SUMMARY_WORDS = ("A summary says exactly what you need from the user and in what form, so they can act on it "
                 "without rereading your reply. It also says what you have already done or ruled out, what you "
                 "will do with each possible answer, the answer you recommend and why, and anything that cannot "
                 "be undone.")

TOOLS = [
    {
        "name": "declare_asks",
        "title": "Declare asks for the user",
        "description": (
            "Hand ledgr what only the user can give, instead of listing it in your reply. ledgr is there to cut "
            "the back and forth and to clear what blocks you, never to hand the user work: first do all the "
            "task needs that you can do yourself and make the choices that are yours; stop before a step "
            "the task needs that cannot be undone, and declare its go-ahead. Declare only blocking items (you "
            "stopped or cannot finish without it) and needed items (you went on, but the work is unfinished "
            "until the user acts); never suggestions or offers (a step beyond what you were asked is one: do "
            "not take it or declare it, a line of prose at most), never work you could do yourself, never a "
            "request to look up, verify or summarise what you can, and never a wait on your own subagents, "
            "tools, builds or tests, even when you write \"I need\". One ask per decision or hand-over: put related "
            "needs into one item, one line each in its checklist. text: one line. summary: required on every "
            "item, so it "
            "stands on its own (a call missing one records nothing). quote: the sentence of your "
            "reply it comes from, verbatim. options: only for a choice. Call it when the reply's work is done; "
            "a second call in the turn adds to the first (repeat_of revises an item, resolve_asks withdraws "
            "one). Then end your reply with the pointer line this call returns, only when it returns one, and "
            "list nothing in prose."),
        "inputSchema": {"type": "object", "properties": {"items": {"type": "array", "items": ITEM_SCHEMA,
                                                                    "maxItems": A.MAX_ASKS}},
                        "required": ["items"], "additionalProperties": False},
        "annotations": {"readOnlyHint": False, "destructiveHint": False, "idempotentHint": True,
                        "openWorldHint": False},
        "_meta": {"anthropic/alwaysLoad": True},
    },
    {
        "name": "resolve_asks",
        "title": "Close asks the user settled",
        "description": (
            "Close asks the user has answered or made moot in their latest message, by handle (A4, as "
            "open_asks and declare_asks give them). Call it before declare_asks in the same reply. Never "
            "close an ask the user has not addressed, unless your own work since means you no longer need its "
            "answer: then withdraw it and say why in note; the user can reopen one in the panel. It also withdraws "
            "an item you declared and closes an unconfirmed one that is not a real ask. note: one line on how "
            "it was settled, only if it helps. Each handle gets a result, never an error: resolved, "
            "already_closed (with how and the turn), not_recorded (issued once, no longer found) or unknown "
            "(never issued)."),
        "inputSchema": {"type": "object",
                        "properties": {"handles": {"type": "array", "items": {"type": "string"}, "minItems": 1,
                                                   "maxItems": MAX_RESOLVE, "description": "Handles such as A4."},
                                       "note": {"type": "string", "description": "One line, optional."}},
                        "required": ["handles"], "additionalProperties": False},
        "annotations": {"readOnlyHint": False, "destructiveHint": False, "idempotentHint": True,
                        "openWorldHint": False},
        "_meta": {"anthropic/alwaysLoad": True},
    },
    {
        "name": "open_asks",
        "title": "Open asks",
        "description": (
            "This session's asks in ledgr, with handles (A7): each with its state (open and counted, suggestion, "
            "answered, deferred), its level and who recorded it (you, or ledgr's extractor); the unconfirmed ones "
            "the extractor read in your prose; and the ones closed recently, with how. Check it before declaring so "
            "you do not raise one again (pass repeat_of when you must), and refer to an ask by its handle."),
        "inputSchema": {"type": "object", "additionalProperties": False},
        "annotations": {"readOnlyHint": True, "openWorldHint": False},
    },
    {
        "name": "parked_questions",
        "title": "Parked questions released to you",
        "description": (
            "The questions the user parked in ledgr for this session and released to you, with handles "
            "(Q3). Only released questions are listed; answer them in your reply and name the handle."),
        "inputSchema": {"type": "object", "additionalProperties": False},
        "annotations": {"readOnlyHint": True, "openWorldHint": False},
    },
]


def log(line):
    C.log(line, name=LOG)


# ---------- identity ----------

def profile_of(config_dir):
    """The hooks' rule (adapters/claude/claude_hook.py): ~/.claude is "default", ~/.claude-work "work"."""
    base = os.path.basename(config_dir.rstrip("/"))
    if base == ".claude":
        return "default"
    return base[len(".claude-"):] if base.startswith(".claude-") else base


def process_table():
    """{pid: (ppid, comm)} from one ps call; comm is the program's base name."""
    try:
        r = subprocess.run(["/bin/ps", "-A", "-o", "pid=,ppid=,comm="], capture_output=True, timeout=3,
                           stdin=subprocess.DEVNULL)
    except Exception as ex:
        log(f"ps failed: {ex!r}")
        return {}
    out = {}
    for line in r.stdout.decode("utf-8", "replace").splitlines():
        parts = line.split(None, 2)
        if len(parts) == 3 and parts[0].isdigit() and parts[1].isdigit():
            out[int(parts[0])] = (int(parts[1]), os.path.basename(parts[2].strip()))
    return out


def ancestors(limit=12):
    """[(pid, comm)] from our parent up, at most `limit`, stopping at pid 1."""
    table, out, p = process_table(), [], os.getppid()
    while p and p > 1 and len(out) < limit:
        ppid, comm = table.get(p, (0, None))
        out.append((p, comm))
        if not ppid or ppid == p:
            break
        p = ppid
    return out


def alive(pid):
    try:
        os.kill(pid, 0)
    except ProcessLookupError:
        return False
    except PermissionError:
        return True
    except OSError:
        return False
    return True


class Identity:
    def __init__(self, environ):
        self.terminal = environ.get("HC_TERMINAL_ID") or environ.get("LEDGR_TERMINAL") or ""
        self.inner = bool(environ.get("LEDGR_INNER"))
        cd = environ.get("CLAUDE_CONFIG_DIR")
        self.config_dir_env = bool(cd)
        cd = os.path.abspath(os.path.expanduser(cd)).rstrip("/") if cd else os.path.join(C.HOME, ".claude")
        self.config_dir, self.profile = cd, profile_of(cd)
        self.ancestors = ancestors()
        self.owner = next(((p, c) for p, c in self.ancestors if c not in SHELLS), (None, None))

    @property
    def enabled(self):
        return bool(self.terminal) and not self.inner

    def verdict(self, m):
        """mine | other | stale | elsewhere, for a map entry naming a session."""
        rec_pid, rec_comm = m.get("owner_pid"), m.get("owner_comm")
        if isinstance(rec_pid, int) and not isinstance(rec_pid, bool) and rec_pid > 1 and self.ancestors:
            if not alive(rec_pid):
                return "stale"              # the agent the hooks saw has exited; ours was not mapped
            now_comm = M._comm(rec_pid) if rec_comm else None
            if rec_comm and now_comm and now_comm != rec_comm:
                return "stale"              # its pid now belongs to another program
            for pid, comm in self.ancestors:
                if pid == rec_pid:
                    return "mine"
                if rec_comm and comm == rec_comm:
                    return "other"          # a nearer copy of the same program: we serve a child agent
            return "other"
        if self.config_dir_env and m.get("config_dir") and m.get("config_dir") != self.config_dir:
            return "elsewhere"
        return "mine"

    def resolve(self):
        """The session to write to, read from terminals/<t>.json now."""
        t = self.terminal
        m = C.read_json(C.path("terminals", C.tfile(t) + ".json"))
        note = None
        if isinstance(m, dict) and isinstance(m.get("session_id"), str) and M.SID_OK.match(m["session_id"]):
            v = self.verdict(m)
            sid = m["session_id"]
            if v == "mine":
                turn = m.get("turn") if isinstance(m.get("turn"), int) else 0
                return {"session_id": sid, "terminal": t, "turn": turn, "prompt_id": m.get("prompt_id"),
                        "synthetic": False, "agent": m.get("agent"), "note": None, "state": m.get("state"),
                        "space": m.get("space")}
            if v == "other":
                return {"error": (f"terminal {t} belongs to another agent process (pid {m.get('owner_pid')}, "
                                  f"session {sid}); this server runs under pid {self.owner[0]}. Nothing was "
                                  "recorded: only the terminal's main agent declares asks.")}
            if v == "stale":
                note = (f"terminal {t} was last mapped to session {sid}, whose agent process "
                        f"(pid {m.get('owner_pid')}) is gone, and no ledgr hook has mapped this session yet")
            else:
                note = (f"terminal {t} is mapped to a session of another config folder "
                        f"({m.get('config_dir')}), not {self.config_dir}")
        else:
            note = f"no ledgr hook has mapped terminal {t} to a session yet"
        sid = f"herdr:{t}"
        store = C.read_json(C.path("store.json"), {})
        s = (store.get("sessions") or {}).get(sid) if isinstance(store, dict) and isinstance(store.get("sessions"), dict) else None
        turn = s.get("turn") if isinstance(s, dict) and isinstance(s.get("turn"), int) else 0
        return {"session_id": sid, "terminal": t, "turn": turn, "prompt_id": None, "synthetic": True,
                "in_store": isinstance(s, dict), "note": note, "state": None,
                "space": m.get("space") if isinstance(m, dict) else None}


# ---------- snapshot ----------

def session_items(sid):
    """(items, cold): this session's items in snapshot.json, or in its cold file when the writer moved the
    session out of store.json (ledgr_extract.session_items: the one reader of both)."""
    return X.session_items(sid)


def snapshot_items():
    """Every item snapshot.json carries (warm sessions only)."""
    return X.session_items(None)[0]


def cold_broken(cold):
    """A cold session whose file the writer cannot read (its fault) or this server could not."""
    return bool(cold and (cold.get("fault") or cold.get("error")))


def cold_words(cold, sent="what you sent is kept"):
    """The first of the two lines a result adds for a cold session whose file cannot be read (open_asks:
    its one line, with what it could not list)."""
    return f"ledgr cannot read this session's earlier items ({cold_why(cold)}); {sent} and applied once that is fixed (the user's panel offers Try again)."


def cold_why(cold):
    """"cold/<file>: <why>", or the why alone when it names the file already (the writer's words do)."""
    where = f"cold/{cold['file']}" if cold and cold.get("file") else "its file in ledgr-data/cold/"
    why = (cold or {}).get("fault") or (cold or {}).get("error") or "the ledgr writer could not read it"
    return why if where in why else f"{where}: {why}"


def held_ids(kind, ev_ids):
    """The ids among ev_ids that the writer holds (retention Phase 2): it copies a spool file whose session's
    cold file it cannot read, under the file's own name, to ledgr-data/cold/held/<session>/, and only then
    takes it out of the spool. Matched by event id, among this process's `kind` files."""
    root, mine, found = C.path("cold", "held"), f"-{kind}-{os.getpid()}-", set()
    want = set(x for x in ev_ids or [] if x)
    if not want:
        return found
    try:
        dirs = os.listdir(root)
    except OSError:
        return found
    for d in dirs:
        try:
            names = os.listdir(os.path.join(root, d))
        except OSError:
            continue
        for n in names:
            if mine in n and n.endswith(".json") and not n.startswith("."):
                ev = C.read_json(os.path.join(root, d, n))
                if isinstance(ev, dict) and ev.get("id") in want:
                    found.add(ev["id"])
    return found


def writer_claim():
    """The writer's claim as Herdr last saved it (shared.json in Herdr's home, beside ledgr-data; key
    ledgr.writer): {id, by, at, fault?, pass?, done?, stall?}, else None. Herdr saves shared state as it
    changes, so it is as fresh as the writer's last beat (and, after the machine slept, hours old while
    the writer works: writer_state reads it only when an event waits). False when shared.json cannot be
    read (none, or caught mid-write)."""
    p = os.path.join(os.path.dirname(C.DATA.rstrip("/")), "shared.json")
    try:
        with open(p, encoding="utf-8") as f:
            s = json.load(f)
    except (OSError, ValueError):
        return False                       # none, or caught mid-write by Herdr: not known
    if not isinstance(s, dict):
        return False
    w = s.get("ledgr.writer")
    return w if isinstance(w, dict) and w.get("id") else None


def span_words(s):
    """"20 s", "4 min", "3 h 12 min" (the mod's spool.js spanWords)."""
    s = max(0.0, float(s or 0))
    if s < 120:
        return f"{int(round(s))} s"
    m = int(round(s / 60))
    return f"{m} min" if m < 120 else f"{m // 60} h" + (f" {m % 60} min" if m % 60 else "")


session_of = X.session_of


def handle_num(h):
    try:
        return int(str(h)[1:])
    except ValueError:
        return 0


def norm_handle(h):
    """store.js byHandle: brackets and spaces dropped, upper case ("[a4]" is A4), and a number's leading zeros
    dropped ("A04" is A4; "A0" stays)."""
    return re.sub(r"^([A-Z])0+(?=\d)", r"\1", re.sub(r"[\[\]\s]", "", h).upper()) if isinstance(h, str) else ""


def norm_repeat_of(items):
    """declare_asks' items with each repeat_of that names a handle once normalised (norm_handle: "A04", " a4 " and
    "[A4]" are A4), so it matches the recorded ask; any other value as given (a later check says what it is)."""
    out = []
    for it in items:
        r = it.get("repeat_of") if isinstance(it, dict) else None
        h = norm_handle(r) if isinstance(r, str) else ""
        out.append(dict(it, repeat_of=h) if re.match(r"^A\d+$", h) and h != r else it)
    return out


def handoff_of(cfg):
    fn = getattr(K, "handoff", None)            # asks.handoff (ledgr | both | prose), when this build has it
    try:
        return fn(cfg) if callable(fn) else "ledgr"
    except Exception:
        return "ledgr"


def pointer_line(n, b):
    """The one closing line, the same wording as lib/asks-instruction-ledgr.txt."""
    if n <= 0:
        return None
    return f"ledgr: {n} item{'' if n == 1 else 's'} for you" + (f", {b} blocking" if b else "")


def items_words(ns, verb=True):
    """"item 2 has", "items 1 and 3 have", "items 1, 2 and 4 have" (verb=False: without has or have)."""
    if len(ns) == 1:
        return f"item {ns[0]}" + (" has" if verb else "")
    return "items " + ", ".join(str(n) for n in ns[:-1]) + f" and {ns[-1]}" + (" have" if verb else "")


def safe(name):
    return re.sub(r"[^A-Za-z0-9._-]", "_", name)


def unconfirmed_of(sid, items, limit, full=False):
    """(rows, more): this session's unconfirmed asks among `items` (session_items' list), newest first
    (ledgr_extract.unconfirmed_rows), at most `limit`, and how many more there are. A row is 5.2's
    {handle, turn, origin, text} (declare_asks, resolve_asks), or with `full` 5.4's {handle, state, counted,
    level_hint, kind, text, origin, turn, created_turn} (open_asks). `turn` is the anchor's, `created_turn`
    the item's own; origin "extracted" (a candidate is never declared)."""
    rows = X.unconfirmed_rows(sid, items)
    out = []
    for it in rows[:limit]:
        anc = it.get("anchor") if isinstance(it.get("anchor"), dict) else {}
        turn = anc.get("turn") if anc.get("turn") is not None else it.get("createdTurn")
        origin = ORIGIN_WORDS.get(it.get("origin"), "extracted")
        if full:
            r = {"handle": it["handle"], "state": "unconfirmed", "counted": False,
                 "level_hint": it.get("levelHint") if it.get("levelHint") in A.LEVELS else None,
                 "kind": it.get("kind") or "do", "text": it["text"], "origin": origin, "turn": turn,
                 "created_turn": it.get("createdTurn")}
        else:
            r = {"handle": it["handle"], "turn": turn, "origin": origin, "text": it["text"]}
        out.append(r)
    return out, max(0, len(rows) - limit)


def unconfirmed_words(rows, more):
    """The text's line for the unconfirmed asks a declare_asks or resolve_asks result lists (its JSON has them
    whole: unconfirmed, unconfirmed_more)."""
    hs = ", ".join(r["handle"] for r in rows) + (f" and {more} more" if more else "")
    return (f"Unconfirmed (read by ledgr's extractor in your prose; not shown as open, not counted): {hs}. Declare each "
            "real one with repeat_of set to its handle; resolve or leave the rest: they close as not confirmed when "
            "the turn ends.")


# ---------- the list-back (docs/design/Asks.md 18.2) ----------

# The rule a declare_asks or resolve_asks result carries beside still_open, in its JSON (the model has been seen to
# receive structuredContent alone).
STILL_OPEN_RULE = ("Asks you made in earlier turns that the user has not answered. If the work since means you no "
                   "longer need one's answer, withdraw it with resolve_asks and say why in note. Leave the rest: never "
                   "withdraw an ask because it is old.")


def still_open_exclude(st, rows=(), resolved=(), declared=()):
    """The handles a result's still_open leaves out (Asks.md 18.2): the asks this call resolved (`resolved`, by name:
    the snapshot may still show them open while the writer is behind), every handle in turn_declared (`declared`),
    every handle of this call's item rows and every ask they name (repeat_of), and every entry of the turn's
    declarations in the turn file `st` with the ask it names (repeat_of_handle): an earlier ask revised this turn
    whose new handle is still pending is left out too."""
    out = set(h for h in resolved or () if isinstance(h, str))
    out |= {r.get("handle") for r in declared or ()}
    for r in rows or ():
        out |= {r.get("handle"), r.get("repeat_of")}
    for e in turn_entries(st):
        out |= {e.get("handle"), e.get("repeat_of_handle")}
    return {h for h in out if isinstance(h, str) and h}


def still_open_data(sid, sa, turn, exclude, cfg, unreadable=False):
    """A declare_asks or resolve_asks result's list-back (Asks.md 18.2): {still_open, still_open_more,
    still_open_rule} (the rule only when still_open is not empty), from session_asks' result `sa` as the call read it
    after its wait: the session's open, counted asks made before `turn`, oldest first, at most
    ledgr_extract.STILL_OPEN_MAX, less `exclude` (still_open_exclude). [] when this session's earlier items could not
    be read (`unreadable`: the rows are incomplete). {} with config asks.listBack false (ledgr_config.list_back): no
    key of any of these names."""
    if not K.list_back(cfg):
        return {}
    rows, more = ([], 0) if unreadable else X.still_open_of(sid, sa.get("rows"), sa.get("threshold"), turn, exclude)
    d = {"still_open": rows, "still_open_more": more}
    if rows:
        d["still_open_rule"] = STILL_OPEN_RULE
    return d


def still_open_words(data):
    """The text's lines for a result's still_open (render_declare, render_resolve): the heading, one line per row and
    the count of the rest (ledgr_extract.still_open_lines, the note's lines), then the rule. No line when it is empty."""
    rows = data.get("still_open") or []
    if not rows:
        return []
    return (["Still open from earlier turns:"] + X.still_open_lines(rows, data.get("still_open_more") or 0)
            + ([data["still_open_rule"]] if data.get("still_open_rule") else []))


# ---------- away (docs/design/Asks.md 21.3): a blocking ask goes through the agent's own question prompt ----------

AWAY_MAX = 4                          # the question prompt's own limits: at most 4 questions, 2 to 4 options each
AWAY_LABEL = 60                       # an option's label, cut
AWAY_RECOMMENDED = " (Recommended)"   # the recommended option's label ends so (claude_hook.RECOMMENDED_MARK takes it off)
AWAY_NO_DETAIL = "No detail given."   # an option's description when it says nothing of what it leads to
AWAY_HEADERS = {"decide": "Decide", "confirm": "Confirm", "provide": "Provide", "review": "Review", "do": "Do"}
# What a declaration does that records the ask as declared (the result's `effect`); a held-back (below_setting) or
# rejected item never reaches the prompt.
AWAY_EFFECTS = ("new", "same_turn", "revised", "confirmed", "reopened", "raised_again")
AWAY_STATES = ("open", "pending")     # the row's verdict: waiting on the user (pending: the writer has not applied it yet)
YES_NO = ("Yes", "No")                # mods/ledgr/words.js YES_NO: a confirm's choices when it names none
AWAY_DO_NEXT = ("The user is away and cannot see ledgr. Put ask_now.questions to them now with your question tool, "
                "exactly as given; ledgr records their answers, so do not resolve those asks yourself. Write each ask "
                "in ask_in_reply plainly in your reply.")


def away_on():
    """Whether the user is away (ledgr-data/away.json, ledgr_config.away; Asks.md 21.1). Never raises: an error reads
    as here."""
    try:
        return K.away()["away"] is True
    except Exception:                          # an older ledgr_config, an unreadable file: here
        return False


def choices_of(a):
    """mods/ledgr/listing.js choicesOf on the Python side, over an ask as declared (validated: `options` its labels,
    `recommended` one of them or None, `leads_to` beside them or absent): (labels, recommended, leads). Its own options
    with their recommendation and consequences; else, for a confirm that names none, Yes and No (implied, with no
    recommendation); else none."""
    own = [o for o in a.get("options") or [] if isinstance(o, str) and o]
    if own:
        leads = a.get("leads_to") if isinstance(a.get("leads_to"), list) and len(a["leads_to"]) == len(own) else None
        return own, (a.get("recommended") if a.get("recommended") in own else None), leads
    if a.get("kind") == "confirm":
        return list(YES_NO), None, None
    return [], None, None


def away_question(a):
    """One ask as the question prompt takes it (Asks.md 21.3), or None when it does not fit: {question: the ask's text,
    header: its kind as one word (Decide, Confirm, Provide, Review, Do), options: [{label, description}], multiSelect:
    false}. It fits with two to four choices (choices_of) whose labels, cut at AWAY_LABEL, are all different. A label
    is the option's cut at AWAY_LABEL characters; its description what it leads to, else AWAY_NO_DETAIL; the
    recommended option first, its label ending " (Recommended)"."""
    labels, rec, leads = choices_of(a)
    if not 2 <= len(labels) <= AWAY_MAX:
        return None
    order = list(range(len(labels)))
    if rec is not None:
        i = labels.index(rec)
        order = [i] + [j for j in order if j != i]
    opts = []
    for j in order:
        lab = labels[j][:AWAY_LABEL].rstrip()
        if not lab:
            return None
        opts.append({"label": lab + (AWAY_RECOMMENDED if rec is not None and j == order[0] else ""),
                     "description": leads[j] if leads and isinstance(leads[j], str) and leads[j].strip() else AWAY_NO_DETAIL})
    if len({o["label"] for o in opts}) < len(opts):
        return None
    return {"question": a["text"], "header": AWAY_HEADERS.get(a.get("kind"), "Do"), "options": opts, "multiSelect": False}


def away_sort(pairs):
    """Asks.md 21.3: a call's recorded asks at level blocking, sorted into (ask_now, ask_in_reply). `pairs`: (row, ask)
    for each item the call recorded, in item order: the result's row (effect, handle, state) and the ask as spooled.
    Taken: effect one of AWAY_EFFECTS, level blocking, state open or pending (a deferred or answered one is not put to
    the user again). The first AWAY_MAX that fit (away_question) are ask_now: {questions: [...], handles: {<question
    text>: <handle, or None while pending>}}; every other one is ask_in_reply, [{handle, text}]. A needed ask is in
    neither."""
    qs, hs, reply = [], {}, []
    for row, a in pairs:
        if row.get("effect") not in AWAY_EFFECTS or a.get("level") != "blocking" or row.get("state") not in AWAY_STATES:
            continue
        q = away_question(a) if len(qs) < AWAY_MAX else None
        if q is None or q["question"] in hs:
            reply.append({"handle": row.get("handle"), "text": a["text"]})
        else:
            qs.append(q)
            hs[q["question"]] = row.get("handle")
    return {"questions": qs, "handles": hs}, reply


def away_words(data):
    """The text's lines for a declare_asks result while away (Asks.md 21.3): the questions as one line of JSON, the
    handles they answer, and the asks to write in the reply. None when neither has any."""
    if not data.get("away"):
        return []
    an = data.get("ask_now") if isinstance(data.get("ask_now"), dict) else {}
    qs, hs, rp = an.get("questions") or [], an.get("handles") or {}, data.get("ask_in_reply") or []
    out = []
    if qs:
        out.append("The user is away: put these questions to them now with your question tool, exactly as given "
                   "(ask_now.questions):")
        out.append(json.dumps(qs, ensure_ascii=False))
        out.append("ledgr records the answers to " + ", ".join(hs.get(q.get("question")) or "(handle pending)" for q in qs) + ".")
    if rp:
        out.append("Write these in your reply (ask_in_reply): " + "; ".join(
            f"{r.get('handle') or '(handle pending)'}: {r.get('text')}" for r in rp) + ".")
    return out


# ---------- the turn file (docs/design/Asks.md 5.1) ----------

TOOL_NAMES =("declare_asks", "resolve_asks", "open_asks", "parked_questions")


def new_turn_state(sid, terminal, turn, synthetic):
    """A turn file as this server first writes it (v 2): no declaration, no mark counted yet."""
    return {"v": 2, "session_id": sid, "terminal": terminal, "turn": turn, "calls": 0,
            "tools": dict.fromkeys(TOOL_NAMES, 0), "event_ids": [], "synthetic": bool(synthetic),
            "updated_at": C.now_ms(), "pointer": None, "asks": [], "withdrawn": [], "handles": None}


def turn_entries(st):
    """The turn file's declared asks as v 2 keeps them, each with `handle`, `call` and `settled`. A v 1 file (a
    server from before the additive declare) has the last call's asks with their handles in `handles` at the same
    places: each gains that handle, unsettled. Copies; the file is not changed."""
    if not isinstance(st, dict):
        return []
    asks = st.get("asks") if isinstance(st.get("asks"), list) else []
    v2 = isinstance(st.get("v"), int) and not isinstance(st.get("v"), bool) and st["v"] >= 2
    hs = st.get("handles") if isinstance(st.get("handles"), list) and len(st["handles"]) == len(asks) else None
    out = []
    for i, a in enumerate(asks):
        if not isinstance(a, dict):
            continue
        e = dict(a)
        if not v2:
            e.setdefault("handle", hs[i] if hs and isinstance(hs[i], str) else None)
            e.setdefault("settled", False)
        out.append(e)
    return out


def turn_state(prev, sid, terminal, turn, synthetic):
    """The turn file to write a declaration into: `prev` (this turn's, read under the lock; None for none) as
    v 2, its marks, calls and event ids kept, or a new one."""
    if not isinstance(prev, dict):
        return new_turn_state(sid, terminal, turn, synthetic)
    st = dict(prev, v=2, asks=turn_entries(prev))
    st["withdrawn"] = [h for h in prev.get("withdrawn") or [] if isinstance(h, str)]
    st["event_ids"] = [x for x in prev.get("event_ids") or [] if isinstance(x, str)]
    if not isinstance(st.get("tools"), dict):
        st["tools"] = dict.fromkeys(TOOL_NAMES, 0)
    return st


def merge_entries(entries, asks, call, fresh=()):
    """Asks.md 5.1: each accepted ask of a declare_asks call joins the turn's entries. The entry whose `handle`
    is the ask's repeat_of_handle, else the one with the same norm_key(text), is replaced in place (its handle
    kept, unsettled again); else the ask is appended. Each entry is the ask as spooled, with `handle` (None until
    the writer's handle is read), `call` (the call that last wrote it) and `settled` (false until the Stop
    re-emits it). An ask in `fresh` (ids of asks whose effect is raised_again: the ask it names is closed, so the
    writer makes a new item) is appended with its handle unset, for the fill after the wait to give it the new
    item's, and the entry that held the closed handle goes as a withdrawn one does (out of the entries; its
    handle is returned for `withdrawn`). In place; returns the handles taken out."""
    gone = []
    for a in asks:
        e = dict(a, handle=None, call=call, settled=False)
        i = None
        rh = a.get("repeat_of_handle")
        if rh:
            i = next((j for j, x in enumerate(entries) if x.get("handle") == rh), None)
        if i is None:
            k = A.norm_key(a.get("text") or "")
            i = next((j for j, x in enumerate(entries) if A.norm_key(x.get("text") or "") == k), None)
        if id(a) in fresh:
            if i is not None and (entries[i].get("handle") == rh or not entries[i].get("handle")):
                old = entries.pop(i)
                if old.get("handle"):
                    gone.append(old["handle"])
            entries.append(e)
        elif i is None:
            entries.append(e)
        else:
            e["handle"] = entries[i].get("handle")
            entries[i] = e
    return gone


def fill_handles(entries, rows, turn):
    """An entry whose handle is still pending (the writer had not applied its call when that call returned) takes
    the handle of the session's agent ask, not closed, with its text whose anchor is this turn (the item its
    declaration made, or moved to this turn), the newest. `rows`: this session's items (session_asks' rows, or
    session_items'). In place; returns how many were filled."""
    n = 0
    for e in entries:
        if isinstance(e.get("handle"), str) and e["handle"]:
            continue
        k = A.norm_key(e.get("text") or "")
        c = [it for it in rows or [] if it.get("direction") == "agent_to_human" and isinstance(it.get("handle"), str)
             and it.get("status") not in CLOSED and A.norm_key(it.get("text") or "") == k
             and ((it.get("anchor") or {}).get("turn")) == turn]
        if c:
            e["handle"] = max(c, key=lambda it: it.get("updatedAt") or 0)["handle"]
            n += 1
    return n


def turn_declared(st, rows, threshold, readable=True):
    """Asks.md 5.2: every entry of the turn's declarations (the turn file `st`) still open, in the file's order:
    {handle, level, state, counted, text}, level and text as the entry holds them. Left out: an entry withdrawn by
    resolve_asks, and one whose ask is closed: dismissed in snapshot.json, or not there at all (the snapshot keeps
    no resolved ask). `state` and `counted` are the verdict of the session's row with that handle (declared_verdict);
    an entry whose handle is pending (none yet: the writer has not applied it), or one not found while this
    session's items could not be read (`readable` false), has state "pending" and counts as an open ask of its
    level would."""
    by_h = rows_by_handle(rows)
    withdrawn = set(st.get("withdrawn") or []) if isinstance(st, dict) else set()
    out = []
    for e in turn_entries(st):
        h = e.get("handle") if isinstance(e.get("handle"), str) else None
        if h and h in withdrawn:
            continue
        v = declared_verdict(h, e, by_h, threshold, readable)
        if v["state"] == "closed":
            continue
        out.append({"handle": h, "level": v["level"], "state": v["state"], "counted": v["counted"], "text": e.get("text")})
    return out


def rows_by_handle(rows):
    """{handle: row} of session_asks' rows, the first row of a handle winning."""
    by_h = {}
    for it in rows or []:
        by_h.setdefault(it.get("handle"), it)
    return by_h


def text_result(text, data, error=False):
    return {"content": [{"type": "text", "text": text}], "structuredContent": data, "isError": bool(error)}


# ---------- the JSON and its text (docs/design/Asks.md 5.6, R8) ----------

CLOSED_LIKE = ("resolved", "dismissed", "closed")   # a known handle's status that is closed (5.2: "closed" from 5.5)
# R7's words for who closed an ask (closed_how); the three with a turn say it when it is known.
HOW_WORDS = {"person": "closed by the user", "agent": "closed by the agent", "answer": "answered",
             "lapsed": "not confirmed, lapsed", "dismissed": "dismissed by the user", "cleared": "cleared by the user",
             "branch": "resolved by a branch"}
HOW_TURN = ("agent", "answer", "lapsed")
RESULT_WORDS = {"resolved": "closed now", "not_recorded": "issued once, no longer recorded", "unknown": "never issued",
                "not_an_ask": "not an ask"}
# Asks.md 5.6: the closing instruction around the pointer, one of four fixed sentences.
DO_NEXT = {
    "ledgr": "End your reply with the pointer line; do not list these items in prose or in a ledgr-asks block.",
    "both": "List these items in your reply as usual and end it with the pointer line.",
    "none": "Nothing this turn counts as needing the user: end your reply without a pointer line.",
    "warned": "Tell the user what the warnings say, list these items in your reply, then end it with the pointer line.",
}
DO_NEXT_SUMMARY = "Call declare_asks again with a summary on every item."
# Asks.md 13: extract.belowThreshold "drop". An item below the threshold whose effect would make a new ask (new, raised
# again from a closed one) or confirm an unconfirmed one is not recorded; one that revises a recorded ask is.
BELOW_EFFECTS = ("new", "raised_again", "confirmed")
# ...and the sentence do_next then begins with, before the one it would otherwise be.
DO_NEXT_BELOW = ("The user's setting keeps only {threshold} asks in ledgr: say each item listed in below_setting in one "
                 "line of prose, and do not call it an ask.")
RECENT_CLOSED_MS = 7 * 86400_000        # open_asks lists the closed asks of the last 7 days
MAX_CLOSED = 15                         # ...at most this many
MAX_LIST = 40                           # open_asks' open rows at most (counted ones are never left out)

# Plain words (docs/design/Asks.md 14, 2026-12-07): the panel's list shows an ask's text as one line cut to its width,
# so a text that opens with the agent's own id ("Confirm that WP-0102 can ship: …") shows the user an id and a
# colon. declare_asks never refuses such an item: it records it and nudges, `text_hints` on the item and one note per
# hint. Id-like: capital letters, a hyphen and digits (WP-0102, MS-7, ABC-123; not utf-8, sha-256, x-1); # and digits;
# PR or MR and digits; a hex string of 7 to 40 characters with a digit and a letter a to f (a commit). Not: a ledgr
# handle (A7, Q3), a version (2.1.296), a file name, an ordinary number.
ID_LIKE = (re.compile(r"[A-Z]+-\d+"), re.compile(r"#\d+"), re.compile(r"(?:PR|MR)[#-]?\d+"),
           re.compile(r"(?=[0-9a-f]*\d)(?=[0-9a-f]*[a-f])[0-9a-f]{7,40}"))
LEAD_WORDS = 5                           # an id among the first five words leads the line
WORD_EDGE = "\"'`“”‘’.,;:!?*_<>"         # stripped from a word's ends before it is judged (brackets apart)
# A summary that begins with a label: **Label:** or **Label**: (bold), or a markdown heading.
LABEL_LEAD = re.compile(r"\*\*[^*\n]+?(?::\*\*|\*\*[ \t]*:)|#{1,6}[ \t]")
HINT_WORDS = {
    "leads_with_id": "the text opens with an id ({token}). The list shows only the start of this line and the user may "
                     "not know the id: say the thing in plain words first and put the id after it in brackets",
    "ends_with_colon": "the text ends with a colon, so its point is elsewhere. Put the request in the line itself",
    "summary_leads_with_label": "the summary opens with a label or an id. Begin it with the request itself",
}


# One ask per decision (docs/design/Asks.md 15, 2026-12-07): a turn whose open declared asks (turn_declared, after the
# call) number more than MANY_ASKS gets `turn_hints: ["many_asks"]` and one note. A nudge, never a refusal; ledgr merges
# nothing itself.
MANY_ASKS = 3
MANY_ASKS_NOTE = ("This turn holds {n} open asks. Where several belong to one decision, one job or one release, make them "
                  "one ask with one line each in its checklist: revise one with repeat_of and withdraw the others "
                  "with resolve_asks")


def lead_id(s):
    """The first id-like token among the first LEAD_WORDS words of `s`, or None. A word inside brackets that open
    after the first word is an id put after a name ("Approve the sign-in change (WP-0102)") and is not judged; a
    bracket that opens the line ("[WP-0102] Approve …") still leads with the id."""
    depth, lead_open = 0, False
    for i, w in enumerate((s or "").split()[:LEAD_WORDS]):
        opens = w[:1] in "(["
        if depth == 0 and opens:
            lead_open = i == 0
        if not (depth > 0 or opens) or lead_open:
            core = re.sub(r"['’]s$", "", w.strip(WORD_EDGE + "()[]{}")).strip(WORD_EDGE)
            if any(p.fullmatch(core) for p in ID_LIKE):
                return core
        depth = max(0, depth + w.count("(") + w.count("[") - w.count(")") - w.count("]"))
    return None


def text_hints(text, summary):
    """[(code, id token or None)] for a declared item (Asks.md 14), in the order leads_with_id, ends_with_colon,
    summary_leads_with_label; [] when the text and the summary read plainly."""
    out, tok, s = [], lead_id(text), (summary or "").lstrip()
    if tok:
        out.append(("leads_with_id", tok))
    if (text or "").rstrip().endswith(":"):
        out.append(("ends_with_colon", None))
    if s and (LABEL_LEAD.match(s) or lead_id(s)):
        out.append(("summary_leads_with_label", None))
    return out


def hint_note(n, code, token, handle):
    """One hint's note (rendered "Note: … ." as every note is): its fixed sentences, and the way to revise it when the
    item has its handle; with the handle still pending that last sentence is left out."""
    return f"item {n}: " + HINT_WORDS[code].format(token=token) + (f". Revise with repeat_of set to {handle}" if handle else "")


def how_words(how, turn=None):
    """"closed by the agent at turn 9", "dismissed by the user": R7's words (Asks.md 5.3)."""
    w = HOW_WORDS.get(how, "closed")
    return w + (f" at turn {turn}" if how in HOW_TURN and isinstance(turn, int) and not isinstance(turn, bool) else "")


def warning(code, text):
    return {"code": code, "text": text}


def result(name, data, error=False):
    """A tool's answer: `data` is the structured content, whole, and the text is rendered from it alone
    (render), so nothing exists only in the text (Asks.md 5.6, R8). Every declare_asks result carries
    `below_setting` (empty when none), `setting` (Asks.md 13) and `away` (Asks.md 21.3: true or false)."""
    data.setdefault("warnings", [])
    if name == "declare_asks":
        data.setdefault("below_setting", [])
        if "setting" not in data:
            data["setting"] = setting_now()
        if "away" not in data:
            data["away"] = away_on()
    return text_result(render(name, data), data, error)


def setting_of(cfg):
    """declare_asks' `setting` (Asks.md 13): config.json as it is now, the person's setting: {threshold: its
    extract.threshold, the one the hold uses, below: its extract.belowThreshold, fold or drop}. The verdicts of
    recorded items read snapshot.json's threshold (the result's top-level `threshold`), which lags a change while
    the writer is behind."""
    return {"threshold": K.threshold(cfg), "below": K.below_threshold(cfg)}


def setting_now():
    """`setting` for a declare_asks result that read no session (a refusal, an off space, an error)."""
    try:
        return setting_of(K.load(create=False))
    except Exception:                          # never fails a result
        return {"threshold": "needed", "below": "fold"}


def render(name, data):
    """The text of a tool result, a function of its JSON alone (Asks.md 5.6)."""
    if data.get("off"):
        return OFF_WORDS[name][1]
    if data.get("ok") is False and not (name == "declare_asks" and "items" in data):
        return render_refusal(data)
    return {"declare_asks": render_declare, "resolve_asks": render_resolve, "open_asks": render_open,
            "parked_questions": render_parked}[name](data)


def render_refusal(data):
    """A call refused whole: a declare_asks item with no summary (its fields, `explain`, `do_next`), an argument
    that is not what the schema says, the identity check, an internal error."""
    if "missing_summary" in data:
        missing, not_str = data.get("missing_summary") or [], data.get("summary_not_string") or []
        none_ = [n for n in missing if n not in not_str]
        why = ([f"{items_words(none_)} no summary"] if none_ else []) + (
            [f"item {not_str[0]}'s summary is not a string"] if len(not_str) == 1 else
            [f"the summaries of {items_words(not_str, verb=False)} are not strings"] if not_str else [])
        return ("ledgr recorded nothing" + (" (earlier items of this turn stand)" if data.get("earlier_items_stand") else "")
                + f": {', and '.join(why)}. Every item needs one, as text. {data.get('explain')} {data.get('do_next')}")
    if data.get("internal"):
        return f"ledgr: {data.get('explain')}"
    e = str(data.get("error") or "the call failed")
    e = e if e.endswith((".", "!", "?")) else e + "."
    return f"ledgr: {e}" + (f" {data['explain']}" if data.get("explain") else "")


def effect_tail(r, threshold):
    e, of = r.get("effect"), r.get("repeat_of")
    if e == "same_turn":
        tail = " [declared earlier in this turn: updated, not duplicated]"
    elif e == "revised":
        tail = f" [same as {r.get('repeat_status')} {of}: updated, not duplicated]"
    elif e == "confirmed":
        tail = f" [confirms unconfirmed {of}: now declared, under the same handle]"
    elif e == "reopened":
        tail = f" [re-opens answered {of}]"
    elif e == "raised_again":
        c = r.get("closed") or {}
        tail = f" [raises {of} again ({how_words(c.get('how'), c.get('turn'))}): a new item]"
    elif r.get("repeat_result"):
        tail = f" [repeat_of names no recorded ask ({RESULT_WORDS.get(r['repeat_result'], r['repeat_result'])}): recorded as new]"
    else:
        tail = ""
    if r.get("suggestion"):
        tail += f" [below the {threshold} threshold: kept as a suggestion, not counted]"
    # Asks.md 17: the lines the declaration's checklist holds (none: an empty list, which takes an item's away).
    n = r.get("checklist")
    if isinstance(n, int) and not isinstance(n, bool):
        tail += f" [checklist: {n} lines]" if n else " [checklist: none]"
    return tail


def render_declare(data):
    items, rejected, td = data.get("items") or [], data.get("rejected") or [], data.get("turn_declared") or []
    below = data.get("below_setting") or []
    # Asks.md 13: an item the user's setting kept out is in `items` (effect below_setting) and in below_setting.
    items = [r for r in items if r.get("effect") != "below_setting"]
    stand = bool(data.get("earlier_items_stand"))
    lines = []
    if not items and (rejected or below):
        lines.append("ledgr recorded nothing" + (" (earlier items of this turn stand)." if stand else "."))
    elif not items:
        lines.append("ledgr: this call declared nothing; the items declared earlier in this turn stand." if td
                     else "ledgr: nothing declared.")
    else:
        n = len(items)
        lines.append(f"ledgr recorded {n} item{'' if n == 1 else 's'} for the user (turn {data.get('turn')})"
                     + (", added to the items declared earlier in this turn." if stand else "."))
        for r in items:
            lines.append(f"- {r.get('handle') or '(handle pending)'} {r.get('level')}/{r.get('kind')}: {r.get('text')}"
                         f"{effect_tail(r, data.get('threshold'))}")
    if below:
        th = (data.get("setting") or {}).get("threshold") or data.get("threshold")
        lines.append(f"Not recorded, below the user's setting (ledgr keeps only {th} asks):")
        lines += [f"- item {r.get('item')} {r.get('level')}/{r.get('kind')}: {r.get('text')}" for r in below]
    if rejected:
        lines.append("Not recorded:")
        lines += [f"- item {r['item']}: {r['reason']}" for r in rejected]
        lines.append("To record one, call declare_asks again with it fixed; it adds to this turn's items.")
    lines += [f"Note: {x}." for x in data.get("notes") or []]
    lines += [w["text"] for w in data.get("warnings") or []]
    own = {r.get("text") for r in items}
    if td and (not items or any(x.get("text") not in own for x in td)):
        lines.append("Declared in this turn and still open: " + "; ".join(
            f"{x.get('handle') or '(handle pending)'} {x.get('level')}"
            + ("" if x.get("counted") else f" ({x.get('state')}, not counted)") for x in td) + ".")
    if data.get("unconfirmed"):
        lines.append(unconfirmed_words(data["unconfirmed"], data.get("unconfirmed_more") or 0))
    lines += still_open_words(data)                  # Asks.md 18.2: before do_next and the pointer, which stays last
    lines += away_words(data)                        # Asks.md 21.3: likewise
    if data.get("do_next"):
        lines.append(data["do_next"])
    if data.get("pointer"):
        lines.append(data["pointer"])
    return "\n".join(lines)


def render_resolve(data):
    res, resolved, turn = data.get("results") or [], data.get("resolved") or [], data.get("turn")
    tn = f" (turn {turn})" if turn is not None else ""
    kept = "cold" in data
    lines = [f"ledgr kept the closing of {', '.join(resolved)}{tn}: it is applied once ledgr can read this "
             "session's earlier items." if resolved and kept else
             f"ledgr closed {', '.join(resolved)} as resolved by the agent{tn}; the user can reopen any of them "
             "in the panel." if resolved else "ledgr closed nothing."]
    groups = (("already_closed", "Already closed"), ("not_recorded", "Not recorded"), ("unknown", "Unknown"))
    for key, head in groups:
        rs = [r for r in res if r.get("result") == key]
        if rs:
            lines.append(f"{head}: " + ", ".join(
                f"{r['handle']} (" + (how_words(r.get("how"), r.get("turn")) if key == "already_closed" else
                                      f"not found: {r['reason']}" if r.get("reason") else RESULT_WORDS[key]) + ")"
                for r in rs) + ".")
    na = [r["handle"] for r in res if r.get("result") == "not_an_ask"]
    if na:
        lines.append(f"Not an ask: {', '.join(na)}.")
    lines += [f"Note: {x}." for x in data.get("notes") or []]
    lines += [w["text"] for w in data.get("warnings") or []]
    if data.get("unconfirmed"):
        lines.append(unconfirmed_words(data["unconfirmed"], data.get("unconfirmed_more") or 0))
    lines += still_open_words(data)                  # Asks.md 18.2
    return "\n".join(lines)


def render_open(data):
    body = []
    if data.get("open"):
        body.append(f"Open asks for this session (turn {data.get('turn')}):")
        for r in data["open"]:
            s = f"- {r['handle']} {r['state']} {r['level']}/{r['kind']}: {r['text']}"
            if r.get("options"):
                s += " (options: " + " | ".join(r["options"]) + ")"
            if r.get("answer"):
                s += f" (the user answered: {r['answer']})"
            if r.get("promoted"):
                s += " (promoted by the user)"
            body.append(s)
        om = (data.get("totals") or {}).get("omitted") or 0
        if om:
            body.append(f"- and {om} more, not counted (every counted ask is listed)")
    if data.get("unconfirmed"):
        body.append("Unconfirmed: read by ledgr's extractor in your prose, not shown as open, not counted (declare "
                    "each real one with repeat_of set to its handle; resolve or leave the rest: they close as not "
                    "confirmed when the turn ends):")
        body += [f"- {r['handle']} {r['kind']}: {r['text']} (turn {r['turn']})" for r in data["unconfirmed"]]
        if data.get("unconfirmed_more"):
            body.append(f"- and {data['unconfirmed_more']} more")
    if data.get("closed"):
        body.append("Closed in the last 7 days (raise one again only if it truly blocks you, with repeat_of):")
        body += [f"- {c['handle']} {how_words(c.get('how'), c.get('turn'))}: {c.get('text')}" for c in data["closed"]]
    ws = data.get("warnings") or []
    if not body and not any(w.get("code") == "cold_unreadable" for w in ws):
        body.append("No open or recently closed asks for this session.")
    body += [f"Note: {x}." for x in data.get("notes") or []]
    body += [w["text"] for w in ws]
    return "\n".join(body)


def render_parked(data):
    ws = data.get("warnings") or []
    cold = [w["text"] for w in ws if w.get("code") == "cold_unreadable"]
    if cold:
        return "\n".join(cold)
    qs = data.get("questions") or []
    if not qs:
        return (f"No parked questions released to you. Note: {data['note']}." if data.get("note")
                else "No parked questions released to you for this session.")
    lines = ["Parked questions the user released to you (answer each in your reply and name its handle):"]
    for q in qs:
        lines.append(f"- {q['handle']}: {q['text']}" + (f" (about: \"{C.squash(q['quote'])[:200]}\")" if q.get("quote") else ""))
    lines += [w["text"] for w in ws]
    return "\n".join(lines)


def declared_verdict(h, ask, by_h, threshold, readable=True):
    """A declared item's verdict by its handle (Asks.md 5.2): {state, counted, level, suggestion}. The session's row
    with that handle gives it (ledgr_extract.verdict: the snapshot's own, else the one rule computed), "closed" when
    it is closed; a handle the snapshot does not hold while it could be read is closed too (the snapshot keeps no
    resolved ask). With no handle yet, or when this session's items could not be read, the state is "pending" and
    the rest is the verdict an open ask of the declared level would get. `level` is the declaration's (`ask`)."""
    lv = X.verdict(dict(direction="agent_to_human", status="open", level=ask.get("level"), blocking=ask.get("blocking")),
                   threshold)
    it = by_h.get(h) if h else None
    if it is None:
        if h and readable:
            return {"state": "closed", "counted": False, "level": lv["level"], "suggestion": False}
        return {"state": "pending", "counted": lv["counted"], "level": lv["level"], "suggestion": lv["state"] == "suggestion"}
    v = X.verdict(it, threshold)
    return {"state": v["state"], "counted": v["counted"], "level": lv["level"], "suggestion": v["state"] == "suggestion"}


def totals_of(rows, threshold):
    """The session's counts (Asks.md 5.2 `totals`), as the chip counts them: its agent asks whose verdict counts, the
    blocking ones among them, its unconfirmed ones."""
    t = {"counted": 0, "blocking": 0, "unconfirmed": 0}
    for it in rows or []:
        v = X.verdict(it, threshold)
        if v["counted"]:
            t["counted"] += 1
            t["blocking"] += v["level"] == "blocking"
        elif v["state"] == "unconfirmed":
            t["unconfirmed"] += 1
    return t


# ---------- the server ----------

class Server:
    def __init__(self, out, environ=None):
        self.out = out
        self.env = os.environ if environ is None else environ
        self.who = Identity(self.env)
        self.client = {}
        self.subscriptions = set()                 # open subscriptions/listen request ids
        try:
            self.wait_ms = max(0, int(self.env.get("LEDGR_MCP_WAIT_MS") or 2500))
        except ValueError:
            self.wait_ms = 2500
        self.handlers = {"ping": self.m_ping, "server/discover": self.m_discover, "tools/list": self.m_tools_list,
                         "tools/call": self.m_tools_call}
        self.tools = {"declare_asks": self.t_declare, "resolve_asks": self.t_resolve, "open_asks": self.t_open,
                      "parked_questions": self.t_parked}
        log(f"start pid={os.getpid()} terminal={self.who.terminal or '-'} inner={self.who.inner} "
            f"config_dir={self.who.config_dir} profile={self.who.profile} owner={self.who.owner} "
            f"data={C.DATA} python={sys.version.split()[0]} tools={'on' if self.who.enabled else 'off'}")

    # ----- framing -----

    def send(self, msg):
        self.out.write(json.dumps(msg, ensure_ascii=False, separators=(",", ":")).encode("utf-8") + b"\n")
        self.out.flush()

    def handle_line(self, raw):
        raw = raw.strip()
        if not raw:
            return
        try:
            msg = json.loads(raw.decode("utf-8"))
        except Exception:
            self.send(err(None, -32700, "Parse error"))
            return
        if isinstance(msg, list):                  # a batch (2025-03-26 allowed them)
            if not msg:
                self.send(err(None, -32600, "Invalid Request: empty batch"))
                return
            out = [r for r in (self.dispatch(m) for m in msg) if r is not None]
            if out:
                self.send(out)
            return
        r = self.dispatch(msg)
        if r is not None:
            self.send(r)

    def dispatch(self, msg):
        if not isinstance(msg, dict):
            return err(None, -32600, "Invalid Request")
        has_id, rid = "id" in msg, msg.get("id")
        id_ok = isinstance(rid, (str, int, float)) and not isinstance(rid, bool)
        if "method" not in msg:
            if "result" in msg or "error" in msg:
                return None                        # a response: this server sends no requests
            return err(rid if id_ok else None, -32600, "Invalid Request")
        method = msg.get("method")
        if msg.get("jsonrpc") != "2.0" or not isinstance(method, str):
            return err(rid if id_ok else None, -32600, "Invalid Request") if has_id else None
        params = msg.get("params")
        params = {} if params is None else params
        if not has_id:
            self.notification(method, params)
            return None
        if not id_ok:
            return err(None, -32600, "Invalid Request: id must be a string or an integer")
        if not isinstance(params, dict):
            return err(rid, -32602, "Invalid params: params must be an object")
        try:
            return self.request(rid, method, params)
        except Exception as ex:
            log(f"{method} failed: {ex!r}\n{traceback.format_exc()}")
            return err(rid, -32603, "Internal error")

    def notification(self, method, params):
        if method == "notifications/cancelled" and isinstance(params, dict):
            self.subscriptions.discard(params.get("requestId"))   # nothing more is sent for it
            log(f"{method} {params.get('requestId')!r}")
        elif method == "notifications/initialized":
            log(method)
        else:
            log(f"notification ignored: {method}")

    def request(self, rid, method, params):
        log(f"request {method}")
        if method == "initialize":
            return ok(rid, self.m_initialize(params))
        meta = params.get("_meta") if isinstance(params.get("_meta"), dict) else {}
        pv = meta.get(PV)
        modern = False
        if pv is not None:
            if pv not in MODERN + LEGACY:
                return err(rid, -32022, "Unsupported protocol version",
                           {"supported": list(MODERN + LEGACY), "requested": pv})
            modern = pv in MODERN
            if modern and not isinstance(meta.get(CAPS), dict):
                return err(rid, -32602, f"Invalid params: _meta is missing {CAPS}")
            if isinstance(meta.get(CLIENT), dict):
                self.client = meta[CLIENT]
        elif method == "server/discover":
            modern = True                          # a probe without a version still learns what we speak
        if method == "subscriptions/listen" and modern:
            return self.listen(rid, params)
        fn = self.handlers.get(method)
        if fn is None:
            return err(rid, -32601, f"Method not found: {method}")
        res = fn(params, modern)
        if isinstance(res, Err):
            return err(rid, res.code, res.message, res.data)
        if modern:
            res = dict({"resultType": "complete"}, **res)
            res["_meta"] = dict(res.get("_meta") or {}, **{SERVER: SERVER_INFO})
        return ok(rid, res)

    # ----- methods -----

    def listen(self, rid, params):
        """2026-07-28 subscriptions/listen: acknowledge the subset we honour (toolsListChanged, which
        never fires: the tool list is fixed for the life of the process) and keep the request open.
        Returns None: the request gets no response until the client cancels it."""
        want = params.get("notifications") if isinstance(params.get("notifications"), dict) else {}
        agreed = {"toolsListChanged": True} if want.get("toolsListChanged") is True else {}
        self.subscriptions.add(rid)
        self.send({"jsonrpc": "2.0", "method": "notifications/subscriptions/acknowledged",
                   "params": {"_meta": {"io.modelcontextprotocol/subscriptionId": rid}, "notifications": agreed}})
        return None

    def capabilities(self, modern):
        return {"tools": {}} if modern else {"tools": {"listChanged": False}}

    def m_initialize(self, params):
        req = params.get("protocolVersion")
        if isinstance(params.get("clientInfo"), dict):
            self.client = params["clientInfo"]
        v = req if req in LEGACY else LEGACY[0]
        log(f"initialize requested={req!r} answered={v} client={self.client.get('name')}")
        res = {"protocolVersion": v, "capabilities": self.capabilities(False), "serverInfo": SERVER_INFO}
        if self.who.enabled:
            res["instructions"] = INSTRUCTIONS
        return res

    def m_ping(self, params, modern):
        return {}

    def m_discover(self, params, modern):
        res = {"supportedVersions": list(MODERN + LEGACY), "capabilities": self.capabilities(True),
               "ttlMs": 3600000, "cacheScope": "private"}
        if self.who.enabled:
            res["instructions"] = INSTRUCTIONS
        return res

    def m_tools_list(self, params, modern):
        res = {"tools": json.loads(json.dumps(TOOLS)) if self.who.enabled else []}
        if modern:
            res.update(ttlMs=3600000, cacheScope="private")
        return res

    def m_tools_call(self, params, modern):
        name, args = params.get("name"), params.get("arguments")
        if not self.who.enabled or name not in self.tools:
            return Err(-32602, f"Unknown tool: {name}")
        args = {} if args is None else args
        if not isinstance(args, dict):
            return Err(-32602, "Invalid params: arguments must be an object")
        t0 = time.monotonic()
        try:
            ctx = self.who.resolve()
            off = None if ctx.get("error") else self.off_state(ctx)
            if not ctx.get("error") and not off:
                try:                               # the gate's mark first, whatever the tool then answers
                    self.mark_turn(ctx["session_id"], ctx["turn"], name, ctx.get("terminal"), ctx.get("synthetic"))
                except Exception as ex:
                    log(f"mark {name} failed: {ex!r}")
            res = self.off_result(name, ctx, off) if off else self.tools[name](args, ctx)
        except Exception as ex:
            log(f"tool {name} failed: {ex!r}\n{traceback.format_exc()}")
            res = result(name, {"ok": False, "error": repr(ex)[:300], "internal": True,
                                "explain": f"internal error in {name} ({ex.__class__.__name__}); see ledgr-data/log/{LOG}."},
                         error=True)
        log(f"tool {name} {int((time.monotonic() - t0) * 1000)} ms error={res.get('isError')}")
        return res

    # ----- disabled spaces -----

    def off_state(self, ctx):
        """None when ledgr is on for the resolved session, else {space, by}: the session record's
        `ledgr_off: true` (the hooks' state, kept from the prompt that found the space disabled until
        the prompt that finds it on), or the session's space in config spaces.disabled. The space is
        the record's (refreshed at every prompt), else the map entry's; a synthetic session with none
        gets one live lookup (ledgr_map.herdr_space: `hc get`, 0.3 s at most), as the panel does."""
        rec = {} if ctx.get("synthetic") else C.read_json(C.path("sessions", ctx["session_id"] + ".json"), {})
        rec = rec if isinstance(rec, dict) else {}
        space = rec.get("space") if "space" in rec else ctx.get("space")
        if not space and ctx.get("synthetic") and self.env.get("HC_TERMINAL_ID"):
            sp = M.herdr_space()
            space = sp if isinstance(sp, str) else None
        if rec.get("ledgr_off") is True:
            return {"space": space, "by": "ledgr_off"}
        if space and M.space_off(K.load(create=False), space):
            return {"space": space, "by": "spaces.disabled"}
        return None

    def off_result(self, name, ctx, off):
        """Every tool's answer in a session where ledgr is off: ok, `off: true`, its usual fields
        empty, nothing written (no spool event, no mcp/<session>/<turn>.json). One log line."""
        note = OFF_WORDS[name][0]
        data = {"ok": True, "off": True, "session_id": ctx["session_id"], "synthetic": ctx["synthetic"],
                "space": off["space"]}
        if name == "declare_asks":
            data.update(terminal=ctx["terminal"], turn=ctx["turn"], replaces_turn=False, call=0, event_id=None,
                        items=[], handles=[], repeats=[], rejected=[], notes=[], turn_declared=[], pointer=None,
                        pointer_counts={"items": 0, "blocking": 0}, handoff=None, writer=None, unconfirmed=[],
                        unconfirmed_more=0)
        elif name == "resolve_asks":
            data.update(turn=ctx["turn"], results=[], resolved=[], unknown=[], already_closed=[], not_recorded=[],
                        not_asks=[], event_ids=[], writer=None, turn_declared=[], unconfirmed=[], unconfirmed_more=0,
                        notes=[])
        elif name == "open_asks":
            data.update(turn=ctx["turn"], open=[], unconfirmed=[], unconfirmed_more=0, closed=[], dismissed=[],
                        notes=[])
        else:
            data.update(questions=[], flag="releasedToAgent")
        data["note"] = note
        data["warnings"] = []
        log(f"off {name} {ctx['session_id']} turn={ctx['turn']} space={off['space']} by={off['by']}: nothing written")
        return result(name, data)

    # ----- tools -----

    def t_declare(self, args, ctx=None):
        t0 = time.monotonic()
        items = args.get("items")
        if isinstance(items, str):                 # a client that sends the array as JSON text
            try:
                items = A.container(json.loads(items))
            except Exception:
                pass
        if not isinstance(items, list):
            return result("declare_asks", {"ok": False, "error": "items must be an array",
                                           "explain": "Send items as an array of {level, kind, text, summary, quote?, "
                                                      "options?}. Nothing recorded."}, error=True)
        ctx = ctx or self.who.resolve()
        if ctx.get("error"):
            return result("declare_asks", {"ok": False, "error": ctx["error"]}, error=True)
        sid, turn, t = ctx["session_id"], ctx["turn"], ctx["terminal"]
        items = norm_repeat_of(items)                # "A04" names A4 (resolve_asks reads handles the same way)
        # 2026-11-23: every item carries a summary, or the call is refused whole (unlike an unknown level, which
        # drops that item alone): nothing written, nothing spooled. Not an object, or past the limit: rejected
        # below as before, so not named here.
        missing = [i + 1 for i, it in enumerate(items[:A.MAX_ASKS]) if isinstance(it, dict) and A.summary_of(it) is None]
        if missing:
            # Review 7.6: a summary that is not a string is said as such (null counts as none), and a refused
            # later call of the turn says the earlier call's items stand, as "recorded nothing" says below.
            not_str = [n for n in missing if items[n - 1].get("summary") is not None
                       and not isinstance(items[n - 1].get("summary"), str)]
            prev = C.read_json(C.path("mcp", safe(sid), f"{turn}.json"))
            stand = isinstance(prev, dict) and prev.get("turn") == turn and prev.get("session_id") == sid \
                and bool(prev.get("asks"))
            log(f"declare {sid} turn={turn}: refused, no summary on item(s) {missing} (not a string: {not_str}); "
                f"nothing written{'; the earlier call of the turn stands' if stand else ''}")
            return result("declare_asks", {"ok": False, "error": "every item needs a summary", "missing_summary": missing,
                                           "summary_not_string": not_str, "earlier_items_stand": stand,
                                           "explain": SUMMARY_WORDS, "do_next": DO_NEXT_SUMMARY}, error=True)
        state_path = C.path("mcp", safe(sid), f"{turn}.json")
        sa0 = X.session_asks(sid)
        cold = sa0["cold"]
        # Asks.md 5.2, 5.5: the known handles are every ask of the session, this turn's own included (a repeat_of
        # naming one revises it), and every closed one ({"id": None, "status": "closed"} when the snapshot no longer
        # holds the item); a repeat_of naming none of them is looked up (5.5): one the archive holds is closed too.
        known, text_of, closed_of = {}, {}, {}
        for it in sa0["rows"]:
            h = it["handle"]
            known[h] = {"id": it.get("id"), "status": it.get("status") or "open"}
            text_of[h] = it["text"]
            if it.get("status") in CLOSED:
                c = X.closed_entry(it)
                closed_of[h] = {"how": c["how"], "turn": c["turn"], "at": c["at"]}
        for c in sa0["closed"]:
            closed_of.setdefault(c["h"], {"how": c["how"], "turn": c["turn"], "at": c["at"]})
            if c["h"] not in known:
                known[c["h"]] = {"id": None, "status": "closed"}
                text_of[c["h"]] = c["text"]
        looked = {}
        for it in items[:A.MAX_ASKS]:
            r = it.get("repeat_of") if isinstance(it, dict) else None
            if isinstance(r, str) and r.strip() and r.strip() not in known and r.strip() not in looked:
                lk = looked[r.strip()] = X.lookup_handle(sid, r.strip(), sa0)
                if lk["result"] == "already_closed":
                    known[r.strip()] = {"id": None, "status": "closed"}
                    closed_of[r.strip()] = {"how": lk["how"], "turn": lk["turn"], "at": 0}
        # The same text: an ask not closed wins over a closed one; a closed one is matched by text only within 7 days
        # (by handle, always).
        now = C.now_ms()
        by_text = {}
        for h in sorted(known, key=handle_num):
            k = A.norm_key(text_of.get(h) or "")
            shut = known[h]["status"] in CLOSED_LIKE
            if not k or (shut and now - (closed_of.get(h) or {}).get("at", 0) > RECENT_CLOSED_MS):
                continue
            if k not in by_text or known[by_text[k]]["status"] in CLOSED_LIKE:
                by_text[k] = h
        prev = C.read_json(state_path)
        entries = turn_entries(prev) if isinstance(prev, dict) and prev.get("turn") == turn \
            and prev.get("session_id") == sid else []
        prose = "\n".join(it["quote"] for it in items if isinstance(it, dict) and isinstance(it.get("quote"), str))
        accepted, rejected, notes, seen, extra = [], [], [], {}, {}
        for i, it in enumerate(items):
            n = i + 1
            if i >= A.MAX_ASKS:
                rejected.append({"item": n, "reason": f"over the limit of {A.MAX_ASKS} items per turn"})
                continue
            if not isinstance(it, dict):
                rejected.append({"item": n, "reason": "not an object"})
                continue
            if not isinstance(it.get("text"), str) or not it["text"].strip():
                rejected.append({"item": n, "reason": "text is required (one line: what the user must do or decide)"})
                continue
            rej, opt_notes = [], []
            # Asks.md 16: an option may be {label, leads_to}; one that is malformed is dropped with a note, never the item.
            # Asks.md 17: so is a checklist's line, and a checklist of one line.
            v = A.validate([it], prose, "tool", known, rejected=rej, leads=True, notes=opt_notes, checklist=True)
            if not v:
                why = re.sub(r"^ask \d+: ", "", rej[0]) if rej else "invalid"
                if "level" in why:
                    why += " (use blocking or needed)"
                rejected.append({"item": n, "reason": why})
                continue
            a = v[0]
            k = A.norm_key(a["text"])
            if k in seen:
                rejected.append({"item": n, "reason": f"same text as item {seen[k]}"})
                continue
            seen[k] = n
            if "\n" in it["text"].strip() or len(C.squash(it["text"])) > A.MAX_TEXT:
                notes.append(f"item {n}: text joined into one line" + (f" and cut at {A.MAX_TEXT} characters"
                                                                     if len(C.squash(it["text"])) > A.MAX_TEXT else ""))
            if len(A.summary_text(it["summary"])) > A.MAX_SUMMARY:
                notes.append(f"item {n}: summary cut at {A.MAX_SUMMARY:,} characters")
            if it.get("kind") is not None and it.get("kind") not in A.KINDS:
                notes.append(f"item {n}: unknown kind {it.get('kind')!r}, recorded as do")
            notes += [f"item {n}: {x}" for x in opt_notes]
            if isinstance(it.get("recommended"), str) and it["recommended"].strip() and a["recommended"] is None:
                notes.append(f"item {n}: recommended is not one of its options, dropped")
            x = {}
            given = it.get("repeat_of").strip() if isinstance(it.get("repeat_of"), str) else ""
            if given and not a["repeat_of_handle"]:
                lk = looked.get(given) or X.lookup_handle(sid, given, sa0)
                x["repeat_result"] = lk["result"] if lk["result"] in ("not_recorded", "unknown") else "unknown"
            match = "handle" if a["repeat_of_handle"] else None
            if not match and k in by_text:
                h = by_text[k]
                a["repeat_of"], a["repeat_of_handle"], match = known[h].get("id") or h, h, "text"
            h = a["repeat_of_handle"]
            if h:
                a["repeat_status"] = known[h].get("status") or "open"
                a["repeat_match"] = match
            # Asks.md 5.2: what this declaration does to the ledger.
            st = known[h]["status"] if h else None
            if h and st in CLOSED_LIKE:
                x["effect"] = "raised_again"
                c = closed_of.get(h) or {}
                x["closed"] = {"how": c.get("how") or "person", "turn": c.get("turn")}
            elif any((h and e.get("handle") == h) or A.norm_key(e.get("text") or "") == k for e in entries):
                x["effect"] = "same_turn"
            elif st == "unconfirmed":
                x["effect"] = "confirmed"
            elif st == "answered":
                x["effect"] = "reopened"
            elif h:
                x["effect"] = "revised"
            else:
                x["effect"] = "new"
            a["quote_verified"] = False if a["quote"] else None
            extra[id(a)] = x
            accepted.append((n, a))

        cfg = K.load(create=False)
        # The threshold every verdict here is read at: snapshot.json's (the writer's), else config.json's.
        threshold, mode = sa0["threshold"], handoff_of(cfg)
        setting = setting_of(cfg)
        # Asks.md 13: with extract.belowThreshold "drop", an accepted item below config.json's threshold (the person's
        # setting as it is now: the snapshot's lags a change while the writer is behind) that would make a new ask or
        # confirm an unconfirmed one is neither spooled nor written to the turn file (a candidate it named is left to
        # lapse); one that revises a recorded ask (open, deferred, answered, or this turn's) is applied as declared.
        held = {id(a) for _, a in accepted if setting["below"] == "drop" and extra[id(a)]["effect"] in BELOW_EFFECTS
                and K.below(a["level"], setting["threshold"])}
        below_rows = [{"item": n, "level": a["level"], "kind": a["kind"], "text": a["text"]}
                      for n, a in accepted if id(a) in held]
        asks = [a for _, a in accepted if id(a) not in held]
        ev_id, calls, earlier = None, 0, 0
        with C.Lock("mcp-" + sid):
            prev = C.read_json(state_path)
            same = isinstance(prev, dict) and prev.get("turn") == turn and prev.get("session_id") == sid
            # Asks.md 5.1, R6: a second call adds to the first. `calls` counts the declare calls of the turn that
            # spooled an event (the file may hold only the gate's mark); an empty `items`, or one whose every item
            # was rejected, records nothing and spools nothing.
            calls = int(prev.get("calls") or 0) if same else 0
            earlier = len(turn_entries(prev)) if same else 0
            if asks:
                calls += 1
                res = {"source": "tool", "asks": asks, "model": None, "provider": "mcp", "usage": None,
                       "ms": int((time.monotonic() - t0) * 1000), "error": None, "block_error": None,
                       "extract_request_id": None, "replaces_turn": False, "tool_call": calls,
                       "quotes": "unverified", "synthetic": ctx["synthetic"],
                       "client": {k: self.client.get(k) for k in ("name", "version") if isinstance(self.client.get(k), str)} or None}
                if rejected:
                    res["rejected"] = [f"ask {r['item']}: {r['reason']}" for r in rejected][:10]
                if ctx["synthetic"] and not ctx.get("in_store"):
                    res["agent"] = self.client.get("name") if isinstance(self.client.get("name"), str) else "other"
                ev_id = S.asks(t, sid, turn=turn, prompt_id=ctx.get("prompt_id"), message_uuid=None,
                               api_message_id=None, passage_hash=None, result=res)
                st = turn_state(prev if same else None, sid, t, turn, ctx["synthetic"])
                # The union of the turn's declarations, by handle and text; one raised again from a closed ask is a new
                # entry, and the closed one's entry goes as a withdrawn one does.
                gone = merge_entries(st["asks"], asks, calls, {id(a) for a in asks if extra[id(a)]["effect"] == "raised_again"})
                st["withdrawn"] += [h for h in gone if h not in st["withdrawn"]]
                st.update(calls=calls, event_ids=st["event_ids"] + [ev_id], updated_at=C.now_ms(), handles=None)
                C.write_json(state_path, st)
                self.prune(os.path.dirname(state_path))
        handles, applied, wstat = [None] * len(asks), None, None
        if ev_id:
            handles, applied, wstat = self.wait_handles(sid, turn, asks, [ev_id])
        # After the wait: the session's asks as the writer left them (Asks.md 5.2). Each entry of this call gets its
        # handle; turn_declared is every entry of the turn's declarations still open, and the pointer counts its
        # counted rows, never only this call's.
        sa = X.session_asks(sid)
        readable = not (sa["cold"] or {}).get("error")
        with C.Lock("mcp-" + sid):
            st = C.read_json(state_path)
            st = st if isinstance(st, dict) and st.get("turn") == turn and st.get("session_id") == sid else None
            mine_now = ev_id is not None and st is not None and ev_id in (st.get("event_ids") or [])
            filled = 0
            if st is not None:
                was = st.get("asks")
                st["asks"] = turn_entries(st)
                if mine_now:
                    for a, h in zip(asks, handles):
                        if h:
                            k = A.norm_key(a["text"])
                            for e in st["asks"]:
                                if A.norm_key(e.get("text") or "") == k and e.get("handle") in (None, h):
                                    e["handle"] = h
                                    break
                    st["handles"] = handles            # the last call's (older readers)
                # An earlier call's entry whose handle was pending gets it now, when the writer has applied it.
                filled = fill_handles(st["asks"], sa["rows"], turn)
                if not mine_now and not filled:
                    st["asks"] = was                   # an empty call changes nothing in the file
            declared = turn_declared(st, sa["rows"], sa["threshold"], readable=readable)
            n_counted = sum(1 for r in declared if r["counted"])
            blocking = sum(1 for r in declared if r["counted"] and r["level"] == "blocking")
            pointer = pointer_line(n_counted, blocking)
            if mine_now or filled:
                if mine_now:
                    st["pointer"] = pointer
                st["v"] = 2
                st.setdefault("withdrawn", [])
                C.write_json(state_path, st)
        log(f"declare {sid} turn={turn} call={calls} accepted={len(asks)} rejected={len(rejected)} "
            f"turn_declared={len(declared)} pointer_counted={n_counted} blocking={blocking} "
            f"handles={handles} applied={applied} event={ev_id}"
            + (f" below_setting={[r['item'] for r in below_rows]} (threshold {threshold})" if below_rows else ""))
        # The session's unconfirmed asks as they stand now (Asks.md 5.2): after the wait, so one this call
        # confirmed is no longer among them.
        unc, unc_more = unconfirmed_of(sid, sa["rows"], UNCONFIRMED_SHORT)
        by_h = rows_by_handle(sa["rows"])
        hmap = {id(a): h for a, h in zip(asks, handles)}
        rows, hinted, recorded = [], {}, []
        for n, a in accepted:
            x = extra[id(a)]
            if id(a) in held:
                # Asks.md 13: kept out by the user's setting: no handle, never counted.
                row = {"item": n, "handle": None, "level": a["level"], "kind": a["kind"], "text": a["text"],
                       "state": "below_setting", "counted": False, "suggestion": False, "effect": "below_setting"}
                if a.get("repeat_of_handle"):
                    row.update(repeat_of=a["repeat_of_handle"], repeat_status=a["repeat_status"], repeat_match=a["repeat_match"])
                if "repeat_result" in x:
                    row["repeat_result"] = x["repeat_result"]
                rows.append(row)
                continue
            h = hmap.get(id(a))
            v = declared_verdict(h, a, by_h, sa["threshold"], readable)
            row = {"item": n, "handle": h, "level": a["level"], "kind": a["kind"], "text": a["text"],
                   "state": v["state"], "counted": v["counted"], "suggestion": v["suggestion"]}
            row["effect"] = x["effect"]
            if a.get("repeat_of_handle"):
                row.update(repeat_of=a["repeat_of_handle"], repeat_status=a["repeat_status"], repeat_match=a["repeat_match"])
            if "closed" in x:
                row["closed"] = x["closed"]
            if "repeat_result" in x:
                row["repeat_result"] = x["repeat_result"]
            # Asks.md 17: the declaration's checklist, as its number of lines (0: it took the item's away).
            if isinstance(a.get("checklist"), list):
                row["checklist"] = len(a["checklist"])
            # Asks.md 14: recorded as declared, and nudged when the text or the summary does not lead with the request.
            hints = text_hints(C.squash(items[n - 1]["text"]), a.get("summary"))
            if hints:
                row["text_hints"] = [code for code, _ in hints]
                notes += [hint_note(n, code, tok, h) for code, tok in hints]
                hinted[n] = row["text_hints"]
            rows.append(row)
            recorded.append((row, a))                # Asks.md 21.3: what away sorts (a held-back item never)
        if hinted:
            log(f"declare {sid} turn={turn}: text_hints {hinted} (recorded as declared)")
        # Asks.md 15: many open asks in one turn (held-back and closed ones are never in turn_declared).
        turn_hints = ["many_asks"] if len(declared) > MANY_ASKS else []
        if turn_hints:
            notes.append(MANY_ASKS_NOTE.format(n=len(declared)))
            log(f"declare {sid} turn={turn}: turn_hints many_asks ({len(declared)} open asks this turn)")
        stalled = applied == "stalled"
        # Retention Phase 2: a cold session whose file cannot be read. The event is kept (held by the writer,
        # or still in the spool) and applied once the session is read again, reset or forgotten: ok, no retry.
        cold, kept, applied = self.cold_now(sid, cold, applied, bool(ev_id and asks))
        warnings = []
        if stalled:
            # 2026-11-19: the writer held its claim and applied nothing for hours, and this result still said
            # the items would appear in the panel. Not an error (a retry changes nothing): the event waits in
            # the spool and is applied once a writer runs; the agent tells the user and lists the items.
            warnings.append(warning("writer_stalled", (
                f"ledgr's writer is not applying events ({wstat['why']}). These items are queued, not shown to the user: "
                "the panel does not have them. Tell the user in your reply that ledgr's writer is not applying events "
                "(relaunching Herdr restarts it; nothing queued is lost), and list these items in your reply this time.")))
        if kept:
            warnings.append(warning("cold_unreadable", cold_words(cold) + " Tell the user in your reply, and list these "
                                                                         "items there."))
            log(f"declare {sid} turn={turn}: cold {cold.get('file')} cannot be read "
                f"({cold.get('fault') or cold.get('error') or 'held by the writer'}); event {ev_id} kept ({applied})")
        if not stalled and not kept and asks and not any(handles):
            if applied == "idle" and wstat and wstat.get("oldest_s"):
                warnings.append(warning("writer_behind", (
                    f"Handles are pending: ledgr's writer is behind (the oldest queued event is {span_words(wstat['oldest_s'])} "
                    "old); they appear in the panel once it applies them.")))
            else:
                warnings.append(warning("handles_pending", "Handles are pending: ledgr's writer has not applied the event "
                                                           "yet; they appear in the panel."))
        if ctx.get("note"):
            warnings.append(warning("synthetic_session", (
                f"This went to the terminal's synthetic session {sid}, because {ctx['note']} (no turn text there, so "
                "quotes cannot be checked).")))
        if any(a["quote"] for a in asks):
            notes.append("quotes are checked against your reply when the turn ends, so keep them verbatim")
        do_next = (DO_NEXT["none"] if not pointer else DO_NEXT["warned"] if stalled or kept
                   else DO_NEXT["both"] if mode == "both" else DO_NEXT["ledgr"])
        if below_rows:
            do_next = DO_NEXT_BELOW.format(threshold=setting["threshold"]) + " " + do_next
        # Asks.md 21.3: while the user is away, this call's blocking asks go through the agent's own question prompt
        # (ask_now) or into its reply (ask_in_reply); the questions' handles are kept in the turn file (keep_ask_now),
        # where the PostToolUse hook finds them when the answers come back.
        away = away_on()
        ask_now, ask_in_reply = away_sort(recorded) if away else ({"questions": [], "handles": {}}, [])
        if away and (ask_now["questions"] or ask_in_reply):
            do_next = AWAY_DO_NEXT + " " + do_next
            if ask_now["handles"]:
                self.keep_ask_now(sid, turn, state_path, ask_now["handles"])
            log(f"declare {sid} turn={turn}: away, ask_now={list(ask_now['handles'].values())} "
                f"ask_in_reply={[r['handle'] for r in ask_in_reply]}")
        data = {"ok": bool(accepted) or not rejected, "session_id": sid, "terminal": t, "turn": turn,
                "synthetic": ctx["synthetic"], "call": calls, "event_id": ev_id, "replaces_turn": False,
                "threshold": threshold, "items": rows, "handles": [r["handle"] for r in rows],
                "repeats": [{"item": r["item"], "of": r["repeat_of"], "status": r["repeat_status"], "match": r["repeat_match"],
                             "effect": r["effect"]} for r in rows if r.get("repeat_of")],
                "rejected": rejected, "notes": notes, "earlier_items_stand": earlier > 0, "turn_declared": declared,
                "pointer": pointer, "pointer_counts": {"items": n_counted, "blocking": blocking}, "handoff": mode,
                "do_next": do_next, "unconfirmed": unc, "unconfirmed_more": unc_more,
                "totals": totals_of(sa["rows"], sa["threshold"]), "writer": applied, "warnings": warnings,
                "below_setting": below_rows, "setting": setting, "away": away}
        if away:
            data.update(ask_now=ask_now, ask_in_reply=ask_in_reply)
        if turn_hints:
            data["turn_hints"] = turn_hints
        if wstat:
            data["writer_status"] = wstat
        if ctx.get("note"):
            data["note"] = ctx["note"]
        if kept:
            data["cold"] = cold
        # Asks.md 18.2: the session's open asks of earlier turns, less this turn's declarations and what they name.
        data.update(still_open_data(sid, sa, turn, still_open_exclude(st, rows, declared=declared), cfg,
                                    unreadable=kept or cold_broken(sa["cold"])))
        # An error only when every item was rejected: one the user's setting kept out was accepted (Asks.md 13).
        return result("declare_asks", data, error=bool(items) and not accepted)

    def wait_handles(self, sid, turn, asks, ev_ids=None):
        """(handles, how, status) once the writer has ingested our spool file(s); how is applied, held (the
        writer keeps the event aside until the session's cold file can be read: no handles to wait for),
        timeout, idle (the writer is behind: not waited for) or stalled (not applying: not waited for);
        status is writer_state's, None when applied or held."""
        spool, mine = C.path("spool"), f"-asks-{os.getpid()}-"
        ws = self.writer_state(spool, mine)
        if ws["state"] != "ok":
            return [None] * len(asks), ("stalled" if ws["state"] == "stalled" else "idle"), ws
        deadline = time.monotonic() + self.wait_ms / 1000.0
        while True:
            try:
                pending = any(mine in n for n in os.listdir(spool) if not n.startswith("."))
            except OSError:
                pending = False
            if not pending:
                hs = self.match_handles(sid, turn, asks)
                # Held is known, not inferred: the writer confirms its copy in cold/held/ before the spool file
                # goes, and only a replay that applied it removes the copy. A repeat's handle is still known.
                if held_ids("asks", ev_ids):
                    return hs, "held", None
                if all(hs) or time.monotonic() >= deadline:
                    return hs, "applied", None
            elif time.monotonic() >= deadline:
                ws = self.writer_state(spool, mine, with_mine=True)
                return [None] * len(asks), ("stalled" if ws["state"] == "stalled" else "timeout"), ws
            time.sleep(0.05)

    def wait_applied(self, kind, ev_ids=None):
        """(how, status) once the writer has ingested this process's `kind` spool files: applied, held (kept
        aside by the writer: the session's cold file cannot be read), timeout after LEDGR_MCP_WAIT_MS, or
        without waiting idle (behind) or stalled (writer_state)."""
        spool, mine = C.path("spool"), f"-{kind}-{os.getpid()}-"
        ws = self.writer_state(spool, mine)
        if ws["state"] != "ok":
            return ("stalled" if ws["state"] == "stalled" else "idle"), ws
        deadline = time.monotonic() + self.wait_ms / 1000.0
        while True:
            try:
                pending = any(mine in n for n in os.listdir(spool) if not n.startswith("."))
            except OSError:
                pending = False
            if not pending:
                return ("held" if held_ids(kind, ev_ids) else "applied"), None
            if time.monotonic() >= deadline:
                ws = self.writer_state(spool, mine, with_mine=True)
                return ("stalled" if ws["state"] == "stalled" else "timeout"), ws
            time.sleep(0.05)

    def writer_state(self, spool, mine=None, with_mine=False):
        """What the spool, store.json and the writer's saved claim say about the writer (2026-11-19: it held
        a fresh claim and applied nothing for hours, while this server answered as usual). Read-only, one
        listing and two small reads. {state, queued, oldest_s, store_s, [why], [claim]}. An event *waits*
        when it is older than WRITER_STALE_S and store.json has not been written since it arrived; only then
        does the claim count, because a claim is as old as the writer's last beat: after the machine slept it
        is hours old while the writer works (2026-11-19 review).
          ok       no event waits (none older than WRITER_STALE_S, or store.json written since the oldest
                   arrived: the writer moves, and that event is its own problem);
          behind   an event waits, and either the claim shows a writer at work (fresh, its pass or start in a
                   step for under WRITER_STALL_S: starting, or draining a backlog), or nothing says more yet;
          stalled  an event waits and no writer is at work: it has waited over WRITER_STALL_S, or Herdr's
                   shared.json holds no claim, or the claim was not renewed for CLAIM_STALE_S, or its pass has
                   waited WRITER_STALL_S in one step, or it says the writer is stuck with nothing running.
        `mine` (this process's spool name part) is left out of the waiting times unless with_mine (after a
        wait that timed out), never out of `queued`."""
        now = time.time()
        oldest, queued = None, 0
        try:
            for n in os.listdir(spool):
                if not n.endswith(".json") or n.startswith(".") or n.startswith("bad-"):
                    continue
                try:
                    m = os.path.getmtime(os.path.join(spool, n))
                except OSError:
                    continue
                queued += 1
                if with_mine or not (mine and mine in n):
                    oldest = m if oldest is None else min(oldest, m)
        except OSError:
            pass
        try:
            store_m = os.path.getmtime(C.path("store.json"))
        except OSError:
            store_m = None
        ws = {"state": "ok", "queued": queued, "oldest_s": None if oldest is None else round(now - oldest, 1),
              "store_s": None if store_m is None else round(now - store_m, 1)}
        waited = 0.0 if oldest is None else now - oldest
        moved = oldest is not None and store_m is not None and store_m >= oldest
        w = writer_claim()
        ps, st, at = {}, {}, 0.0
        if w:
            at = (w.get("at") or 0) / 1000.0
            ps = w.get("pass") if isinstance(w.get("pass"), dict) else {}
            st = w.get("stall") if isinstance(w.get("stall"), dict) else {}
            ws["claim"] = {k: v for k, v in (("by", w.get("by")), ("age_s", round(now - at, 1)), ("step", ps.get("step")),
                                             ("step_s", round(now - ps["since"] / 1000.0, 1) if ps.get("since") else None),
                                             ("fault", w.get("fault"))) if v is not None}
        if waited <= WRITER_STALE_S or moved:
            return ws
        step_s = now - ps["since"] / 1000.0 if ps.get("since") else None
        at_work = bool(w) and now - at <= CLAIM_STALE_S and step_s is not None and step_s <= WRITER_STALL_S
        why = None
        if at_work:
            pass
        elif waited > WRITER_STALL_S:
            why = (f"{queued} event{'' if queued == 1 else 's'} queued, the oldest for {span_words(waited)}, and store.json "
                   + ("not written since" if store_m is None else f"last written {span_words(now - store_m)} ago"))
        elif w is None:
            why = "no writer holds the role (show the ledgr panel, or relaunch Herdr)"
        elif w and now - at > CLAIM_STALE_S:
            why = f"its writer ({w.get('by')}) has not renewed its claim for {span_words(now - at)}"
        elif w and step_s is not None and step_s > WRITER_STALL_S:
            why = f"its writer ({w.get('by')}) has waited {span_words(step_s)} in {ps.get('step')}"
        elif w and not ps and st and st.get("ok") is False and st.get("kind") != "spool":
            why = f"its writer ({w.get('by')}) is stuck in {st.get('step')}" + (" and waits before it tries again" if st.get("retryAt") else "")
        if why:
            ws.update(state="stalled", why=why)
        else:
            ws["state"] = "behind"
        return ws

    def cold_now(self, sid, cold, how, sent):
        """(cold, kept, how): kept when a result must say the session's cold file cannot be read: something
        was sent, the writer did not apply it, and either it holds it (how "held": its copy found in
        cold/held/, wait_handles and wait_applied) or the event still waits in the spool while the file could
        not be read when the call began (the writer's fault, or this server's read: the writer will hold it).
        An event gone from the spool and not in cold/held/ was applied, whatever snapshot.json still says: a
        snapshot.json the writer could not write after a thaw may still name the session cold (integration,
        2026-11-19: it is not taken as held, which would claim more than this server knows). For "held" the
        session is read again, so the writer's fault names why."""
        if not sent or not cold and how != "held":
            return cold, False, how
        if how == "held":
            _, now = session_items(sid)
            return now or cold or {"file": None, "fault": None, "error": None}, True, "held"
        if how == "applied":
            return cold, False, how
        return cold, cold_broken(cold), how

    def match_handles(self, sid, turn, asks):
        items = [it for it in session_items(sid)[0] if it.get("direction") == "agent_to_human"
                 and isinstance(it.get("handle"), str)]
        out = []
        for a in asks:
            k = A.norm_key(a["text"])
            c = [it for it in items if A.norm_key(it.get("text") or "") == k]
            c.sort(key=lambda it: ((it.get("anchor") or {}).get("turn") == turn, it.get("updatedAt") or 0))
            out.append(c[-1]["handle"] if c else None)
        return out

    def mark_turn(self, sid, turn, tool, terminal=None, synthetic=False):
        """The gate's mark (docs/design/Asks.md 5.1, R2): every tool call of a session that resolved and is
        not off creates the turn's file, mcp/<session>/<turn>.json, or adds one to its `tools[tool]`, under
        the lock declare_asks writes it under; a declare_asks that is then refused (no summary, every item
        rejected) is marked too. The Stop hook finds the file (ledgr_extract.tool_declaration) and makes no
        model call for the turn: a turn in which the agent called resolve_asks, open_asks or
        parked_questions and declared nothing settles as source "tool" with no asks. A file this server
        made before (a declare_asks of the same turn) keeps everything else; one of another turn or session
        is replaced. Prunes the folder as declare_asks does (KEEP_TURNS)."""
        path = C.path("mcp", safe(sid), f"{turn}.json")
        with C.Lock("mcp-" + sid):
            prev = C.read_json(path)
            same = isinstance(prev, dict) and prev.get("turn") == turn and prev.get("session_id") == sid
            st = dict(prev) if same else new_turn_state(sid, terminal, turn, synthetic)
            tools = dict.fromkeys(TOOL_NAMES, 0)
            if isinstance(st.get("tools"), dict):
                tools.update({k: v for k, v in st["tools"].items() if isinstance(v, int) and not isinstance(v, bool)})
            tools[tool] = tools.get(tool, 0) + 1
            st["tools"], st["updated_at"] = tools, C.now_ms()
            if not isinstance(st.get("asks"), list):
                st["asks"] = []
            C.write_json(path, st)
            self.prune(os.path.dirname(path))

    def keep_ask_now(self, sid, turn, path, handles):
        """Asks.md 21.3, 21.4: the turn file keeps the questions this declare_asks call put to the user and the handle
        each answers, `ask_now: {handles: {<question text>: <handle or None>}}`, merged with the turn's earlier calls' (a
        known handle is never replaced by a pending one), under the lock declare_asks writes the file under. The
        PostToolUse hook for the agent's question tool reads it when the answers come back. A file of another turn or
        session (the turn moved on) is left alone. Never raises: a failure is logged, and the answers are then not
        recorded by that hook."""
        try:
            with C.Lock("mcp-" + sid):
                st = C.read_json(path)
                if not (isinstance(st, dict) and st.get("turn") == turn and st.get("session_id") == sid):
                    log(f"declare {sid} turn={turn}: ask_now not kept, the turn file is another turn's or gone")
                    return
                an = st.get("ask_now") if isinstance(st.get("ask_now"), dict) else {}
                was = an.get("handles") if isinstance(an.get("handles"), dict) else {}
                merged = dict(was)
                for q, h in handles.items():
                    if h or not merged.get(q):
                        merged[q] = h
                st["ask_now"] = dict(an, handles=merged)
                C.write_json(path, st)
        except Exception as ex:
            log(f"declare {sid} turn={turn}: ask_now not kept: {ex!r}")

    def prune(self, d):
        try:
            files = [os.path.join(d, n) for n in os.listdir(d) if n.endswith(".json")]
        except OSError:
            return
        if len(files) > KEEP_TURNS:
            files.sort(key=os.path.getmtime, reverse=True)
            for p in files[KEEP_TURNS:]:
                try:
                    os.unlink(p)
                except OSError:
                    pass

    def withdraw(self, sid, turn, handles, rows=()):
        """Asks.md 5.1: resolve_asks takes every entry of the turn's declarations whose handle it closes out of
        the turn file (the Stop then re-emits none of them) and lists the handle in `withdrawn`, under the lock
        declare_asks writes it under. A v 1 file (an older server's) is read as v 2 first (turn_entries), so its
        entries have their handles, and an entry whose handle was still pending takes it from `rows` (the
        session's items as this call read them: fill_handles). Returns the handles taken out."""
        want = set(h for h in handles or [] if isinstance(h, str))
        if not want:
            return []
        path = C.path("mcp", safe(sid), f"{turn}.json")
        with C.Lock("mcp-" + sid):
            st = C.read_json(path)
            if not (isinstance(st, dict) and st.get("turn") == turn and st.get("session_id") == sid):
                return []
            entries = turn_entries(st)
            fill_handles(entries, rows, turn)         # an entry whose handle was pending when it was declared
            gone = [e["handle"] for e in entries if e.get("handle") in want]
            if not gone:
                return []
            st = turn_state(st, sid, st.get("terminal"), turn, st.get("synthetic"))
            st["asks"] = [e for e in entries if e.get("handle") not in want]
            st["withdrawn"] += [h for h in dict.fromkeys(gone) if h not in st["withdrawn"]]
            st["updated_at"] = C.now_ms()
            C.write_json(path, st)
        return gone

    def t_resolve(self, args, ctx=None):
        hs, note = args.get("handles"), args.get("note")
        if isinstance(hs, str):                    # one handle, or the array as JSON text
            try:
                v = json.loads(hs)
            except Exception:
                v = hs
            hs = v if isinstance(v, list) else [v]
        if not isinstance(hs, list) or not all(isinstance(h, str) for h in hs):
            return result("resolve_asks", {"ok": False, "error": "handles must be an array of strings",
                                           "explain": 'Send handles such as ["A4"]. Nothing closed.'}, error=True)
        if note is not None and not isinstance(note, str):
            return result("resolve_asks", {"ok": False, "error": "note must be a string",
                                           "explain": "Send note as one line of text. Nothing closed."}, error=True)
        ctx = ctx or self.who.resolve()
        if ctx.get("error"):
            return result("resolve_asks", {"ok": False, "error": ctx["error"]}, error=True)
        sid, t = ctx["session_id"], ctx["terminal"]
        turn = ctx["turn"] if not ctx["synthetic"] or ctx.get("in_store") else None
        note = (C.squash(note)[:200] or None) if note else None
        wanted, notes = [], []
        for raw in hs:
            h = norm_handle(raw)
            if h and h not in wanted:
                wanted.append(h)
        if len(wanted) > MAX_RESOLVE:
            notes.append(f"only the first {MAX_RESOLVE} handles were read")
            wanted = wanted[:MAX_RESOLVE]
        # Where a handle is looked up (Asks.md 5.5): this session's agent asks in snapshot.json (a cold session's
        # from its file), then its closed asks, then its handle counter, then, below it, the archive.
        sa0 = X.session_asks(sid)
        cold = sa0["cold"]
        mine = sa0["rows"]
        unreadable = bool(cold and cold.get("error"))
        results, ev_ids, unchecked = [], [], []
        for h in wanted:
            lk = X.lookup_handle(sid, h, sa0)
            nxt = sa0.get("next")
            if lk["result"] == "row":
                ev_ids.append(S.act(t, sid, item=lk["row"]["id"], action="resolve", actor="agent", handle=h,
                                    turn=turn, note=note))
                results.append({"handle": h, "result": "resolved"})
            elif lk["result"] == "already_closed":
                r = {"handle": h, "result": "already_closed", "how": lk.get("how") or "person"}
                if isinstance(lk.get("turn"), int) and not isinstance(lk.get("turn"), bool):
                    r["turn"] = lk["turn"]
                results.append(r)
            elif unreadable and lk["result"] in ("not_recorded", "unknown") and (nxt is None or handle_num(h) < nxt):
                # Its cold file cannot be read here: the ask is looked up by handle when the writer applies
                # the event (store.js on_act), which it holds until the file reads, a reset or a Forget.
                ev_ids.append(S.act(t, sid, item=None, action="resolve", actor="agent", handle=h, turn=turn, note=note))
                results.append({"handle": h, "result": "resolved"})
                unchecked.append(h)
            else:
                r = {"handle": h, "result": lk["result"]}
                if lk.get("reason"):
                    r["reason"] = lk["reason"]
                results.append(r)
                if lk["result"] == "not_an_ask" and re.match(r"^Q\d+$", h):
                    notes.append(f"{h} is a parked question, not an ask; resolve_asks closes asks only")
        resolved = [r["handle"] for r in results if r["result"] == "resolved"]
        # Asks.md 5.1: an ask this turn declared that this call closes is withdrawn from the turn's declarations.
        withdrawn = self.withdraw(sid, ctx["turn"], resolved, mine) if resolved else []
        how, wstat = self.wait_applied("act", ev_ids) if ev_ids else (None, None)
        # As they stand now (Asks.md 5.2, 5.3): the session's unconfirmed asks (one this call closed is gone), its
        # totals, and this turn's declarations still open.
        sa = X.session_asks(sid) if ev_ids else sa0
        unc, unc_more = unconfirmed_of(sid, sa["rows"], UNCONFIRMED_SHORT)
        tf = C.read_json(C.path("mcp", safe(sid), f"{ctx['turn']}.json"))
        tf = tf if isinstance(tf, dict) and tf.get("turn") == ctx["turn"] and tf.get("session_id") == sid else None
        declared = turn_declared(tf, sa["rows"], sa["threshold"], readable=not (sa["cold"] or {}).get("error"))
        cold, kept, how = self.cold_now(sid, cold, how, bool(ev_ids))
        warnings = []
        if unchecked and not kept:
            warnings.append(warning("not_checked", (
                f"{', '.join(unchecked)} could not be checked here (this session's earlier items could not be read); "
                "the writer closes each one that is an open ask of this session.")))
        if resolved and how == "stalled":
            warnings.append(warning("writer_stalled", (
                f"ledgr's writer is not applying events ({wstat['why']}). These closures are queued: the panel still "
                "shows the asks open. Tell the user in your reply that ledgr's writer is not applying events "
                "(relaunching Herdr restarts it; nothing queued is lost).")))
        elif resolved and not kept and how == "idle" and wstat and wstat.get("oldest_s"):
            warnings.append(warning("writer_behind", (
                f"ledgr's writer is behind (the oldest queued event is {span_words(wstat['oldest_s'])} old); the panel "
                "shows them closed once it applies them.")))
        elif resolved and not kept and how != "applied":
            warnings.append(warning("writer_behind", "ledgr's writer has not applied this yet; the panel shows them "
                                                     "closed once it does."))
        if kept:
            warnings.append(warning("cold_unreadable", cold_words(cold) + " Tell the user in your reply, and list there "
                                                                         "the asks you closed."))
        if ctx.get("note"):
            warnings.append(warning("synthetic_session", f"Note: {ctx['note']}; this is the terminal's synthetic session {sid}."))
        by = lambda k: [r["handle"] for r in results if r["result"] == k]     # noqa: E731
        log(f"resolve {sid} turn={turn} resolved={resolved} already_closed={by('already_closed')} "
            f"not_recorded={by('not_recorded')} unknown={by('unknown')} not_asks={by('not_an_ask')} "
            f"withdrawn={withdrawn} note={'yes' if note else 'no'} events={len(ev_ids)} writer={how}"
            + (f" cold={cold.get('file')} kept unchecked={unchecked}" if kept else ""))
        data = {"ok": True, "session_id": sid, "turn": turn, "synthetic": ctx["synthetic"], "results": results,
                "resolved": resolved, "already_closed": by("already_closed"), "not_recorded": by("not_recorded"),
                "unknown": by("unknown"), "not_asks": by("not_an_ask"), "event_ids": ev_ids, "writer": how,
                "turn_declared": declared, "unconfirmed": unc, "unconfirmed_more": unc_more,
                "totals": totals_of(sa["rows"], sa["threshold"]), "warnings": warnings, "notes": notes}
        if wstat:
            data["writer_status"] = wstat
        if kept:
            data["cold"] = cold
        if unchecked:
            data["unchecked"] = unchecked
        if ctx.get("note"):
            data["note"] = ctx["note"]
        # Asks.md 18.2: the session's open asks of earlier turns, less what this call resolved (by name) and this
        # turn's declarations.
        data.update(still_open_data(sid, sa, ctx["turn"], still_open_exclude(tf, resolved=resolved, declared=declared),
                                    K.load(create=False), unreadable=kept or cold_broken(sa["cold"])))
        return result("resolve_asks", data)

    def t_open(self, args, ctx=None):
        ctx = ctx or self.who.resolve()
        if ctx.get("error"):
            return result("open_asks", {"ok": False, "error": ctx["error"]}, error=True)
        sid = ctx["session_id"]
        sa = X.session_asks(sid)
        cold, th = sa["cold"], sa["threshold"]
        now = C.now_ms()

        def row(it):
            # Asks.md 5.4, R9: the row's state, counted and level are its verdict (the snapshot's own, else the rule).
            anc = it.get("anchor") if isinstance(it.get("anchor"), dict) else {}
            v = X.verdict(it, th)
            r = {"handle": it["handle"], "state": v["state"], "status": it.get("status") or "open", "counted": v["counted"],
                 "level": v["level"], "kind": it.get("kind") or "do", "text": it.get("text"),
                 "origin": ORIGIN_WORDS.get(it.get("origin"), "declared"), "turn": anc.get("turn"),
                 "created_turn": it.get("createdTurn"), "options": it.get("options") or [],
                 "suggestion": v["state"] == "suggestion"}
            if it.get("recommended"):
                r["recommended"] = it["recommended"]
            if it.get("promoted") is True:
                r["promoted"] = True
            if it.get("status") == "answered" and isinstance(it.get("answer"), str):
                r["answer"] = C.squash(it["answer"])[:300]
            return r

        # Asks.md 5.4: counted first (blocking, then the newer created_turn, then the higher handle), then answered,
        # deferred, suggestions; at most MAX_LIST, never leaving a counted one out.
        live = [row(it) for it in sa["rows"] if X.verdict(it, th)["state"] in ("open", "suggestion", "answered", "deferred")]
        group = {"open": 0, "answered": 1, "deferred": 2, "suggestion": 3}
        live.sort(key=lambda r: (group[r["state"]], r["level"] != "blocking", -int(X._num(r.get("created_turn"))),
                                 -handle_num(r["handle"])))
        n_counted = sum(1 for r in live if r["counted"])
        shown = live[:max(MAX_LIST, n_counted)]
        # The closed ones of the last 7 days (5.5's `closed`), newest first; `dismissed` keeps today's row shape for
        # older callers (the ones the user dismissed, as the snapshot still holds them).
        closed = [{"handle": c["h"], "how": c["how"], "turn": c["turn"], "text": c["text"]}
                  for c in sa["closed"] if now - c["at"] <= RECENT_CLOSED_MS][:MAX_CLOSED]
        dismissed = sorted((row(it) for it in sa["rows"] if it.get("status") == "dismissed"
                            and X.closed_how(it) == "dismissed"
                            and now - X._num(it.get("resolvedAt") if it.get("resolvedAt") is not None
                                             else it.get("updatedAt")) <= RECENT_CLOSED_MS),
                           key=lambda r: handle_num(r["handle"]))
        for r in dismissed:
            r.pop("state", None), r.pop("counted", None), r.pop("origin", None), r.pop("created_turn", None)
        # Asks.md 5.4: the candidates the extractor's model found in the agent's prose, never among `open`.
        unc, unc_more = unconfirmed_of(sid, sa["rows"], UNCONFIRMED_LIST, full=True)
        totals = {"counted": n_counted, "blocking": sum(1 for r in live if r["counted"] and r["level"] == "blocking"),
                  "suggestions": sum(1 for r in live if r["state"] == "suggestion"),
                  "answered": sum(1 for r in live if r["state"] == "answered"),
                  "deferred": sum(1 for r in live if r["state"] == "deferred"),
                  "unconfirmed": len(unc) + unc_more, "listed": len(shown), "omitted": len(live) - len(shown)}
        warnings = []
        # Retention Phase 2: a cold session reads as a warm one (its file). One whose file cannot be read is
        # said: what is listed may lack its earlier asks, and what the agent sends is kept until it reads.
        if cold and cold.get("error"):
            warnings.append(warning("cold_unreadable", cold_words(cold, "its earlier asks are not listed here, and what "
                                                                        "you declare or close is kept")))
        elif cold_broken(cold):
            warnings.append(warning("cold_unreadable", (
                f"Note: ledgr's writer cannot read this session's earlier items ({cold_why(cold)}); they are listed from "
                "that file, and what you declare or close is kept and applied once that is fixed (the user's panel "
                "offers Try again).")))
        if ctx.get("note"):
            warnings.append(warning("synthetic_session", f"Note: {ctx['note']}; this is the terminal's synthetic session {sid}."))
        data = {"ok": True, "session_id": sid, "turn": ctx["turn"], "synthetic": ctx["synthetic"], "threshold": th,
                "open": shown, "unconfirmed": unc, "unconfirmed_more": unc_more, "closed": closed, "dismissed": dismissed,
                "totals": totals, "warnings": warnings, "notes": []}
        if cold_broken(cold):
            data["cold"] = cold
        if ctx.get("note"):
            data["note"] = ctx["note"]
        return result("open_asks", data)

    def t_parked(self, args, ctx=None):
        ctx = ctx or self.who.resolve()
        if ctx.get("error"):
            return result("parked_questions", {"ok": False, "error": ctx["error"]}, error=True)
        sid = ctx["session_id"]
        items, cold = session_items(sid)              # a cold session's from its file
        flag = any("releasedToAgent" in it for it in snapshot_items() + items if it.get("direction") == "human_to_agent")
        qs = []
        for it in items:
            if it.get("direction") != "human_to_agent" or it.get("releasedToAgent") is not True:
                continue
            if (it.get("status") or "open") not in ("open", "deferred"):
                continue
            anc = it.get("anchor") if isinstance(it.get("anchor"), dict) else {}
            q = {"handle": it.get("handle"), "text": it.get("text"), "kind": it.get("kind") or "question",
                 "turn": anc.get("turn"), "released_at": it.get("releasedAt")}
            if anc.get("quote"):
                q["quote"] = anc["quote"]
            qs.append(q)
        qs.sort(key=lambda q: handle_num(q.get("handle") or "Q0"))
        data = {"ok": True, "session_id": sid, "synthetic": ctx["synthetic"], "questions": qs,
                "flag": "releasedToAgent", "warnings": []}
        if cold and cold.get("error"):
            data["cold"] = cold
            data["warnings"].append(warning("cold_unreadable", cold_words(
                cold, "its earlier questions are not listed here, and what you declare or close is kept")))
        elif not flag:
            data["note"] = ("ledgr's store does not expose a release flag yet (expected: releasedToAgent: true on a "
                            "parked question), so no parked question is released to you")
        return result("parked_questions", data)


class Err:
    def __init__(self, code, message, data=None):
        self.code, self.message, self.data = code, message, data


def ok(rid, result):
    return {"jsonrpc": "2.0", "id": rid, "result": result}


def err(rid, code, message, data=None):
    e = {"code": code, "message": message}
    if data is not None:
        e["data"] = data
    return {"jsonrpc": "2.0", "id": rid, "error": e}


def main():
    # The protocol stream is a private copy of stdout; fd 1 then points at stderr, so nothing else
    # this process (or a library) prints can reach the client as a malformed message.
    out = os.fdopen(os.dup(1), "wb")
    os.dup2(2, 1)
    sys.stdout = sys.stderr
    server = Server(out)
    inp = sys.stdin.buffer
    try:
        while True:
            line = inp.readline()
            if not line:
                break
            server.handle_line(line)
    except (BrokenPipeError, KeyboardInterrupt):
        pass
    log(f"exit pid={os.getpid()}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
