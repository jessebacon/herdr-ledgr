"""ledgr Claude Code adapter: maps one Claude Code hook's stdin JSON onto lib/ledgr_map.handle().

Claude-specific parts: the hook field names (hooks.md "Common input fields", "SessionStart input",
"UserPromptSubmit input", "Stop input"), main-conversation-only filtering (an `agent_id` on stdin
means a subagent or teammate; a hook_event_name other than the one this entry handles, such as
SubagentStop, is ignored), the local slash commands that do not start a turn, the session's config
folder and profile (<config> is CLAUDE_CONFIG_DIR, else the folder above projects/ in the transcript
path, else ~/.claude; profile "default" for ~/.claude, else the folder's name without ".claude-", so
~/.claude-work is "work"; recorded on every event, carried by session_start and prompt), the session-name
fallback from <config>/sessions/<pid>.json, and the ledgr-asks instruction on stdout (Claude Code
adds a SessionStart or UserPromptSubmit hook's stdout to the session's context).
Turn text (2026-11-10): a Stop that is not off reads the transcript's last turn backward
(last_assistant.whole_turn) and, when the transcript already holds the final message (consistent),
hands handle() fields turn_text, turn_blocks and turn_source, so turns/<sid>/<turn>.md holds every
assistant text block of the turn with last_assistant_message as its last part. Otherwise (Claude Code
writes the turn's records after Stop fires; unreadable transcript) the file is last_assistant_message
alone, always complete, and turn_lagged marks it for part B (claude_extract) to re-read and rewrite.
Branch lineage (Phase 2) is agent-agnostic and lives in lib/ledgr_map: a SessionStart with source
"fork" in a process carrying LEDGR_PARENT (the ledgr branch launcher's `env` prefix) records it and
emits branch_started; source "compact" emits compacted.
Landing (Phase 3, pins): after the prompt event, a UserPromptSubmit whose prompt carries a ledgr marker
line (lib/ledgr_landing.py: "ledgr confluence <branch> <item>", "ledgr answers <session>", "ledgr pins
<session> <item>") as the first line of a pasted block, or of the prompt (after at most a one-line
lead-in), emits confluence_landed, answers_landed or pins_asked, 1 ms or more after the prompt event so
the mod applies it after the turn has started;
one event per message when several follow one another (two answer sheets pasted into one prompt),
each 1 ms after the one before. The Claude-specific part is the paste wrapper: Claude Code puts pasted
text between <pasted_content id="..."> and </pasted_content id="..."> lines, so a lead-in the person
types before pasting does not hide the marker. Any other prompt is untouched; landing prints nothing.
Disabled spaces: SessionStart and UserPromptSubmit read the terminal's Herdr space (ledgr_map.herdr_space,
one `hc get`); Stop and SessionEnd use the recorded one. A session whose space is in config
spaces.disabled is off and behaves as if ledgr were not installed: the record and the map are still
written (with `space`), but no spool event, no turn text, no landing, no extractor, no instruction.
The session record keeps `ledgr_off`, and a change is told once, at a real prompt: on -> off prints
lib/asks-instruction-space-off.txt (only to a session that had a wording), off -> on prints the mode's
wording. A SessionStart while off prints nothing, except the off text at a resume or compact of a
session that had a wording (its context may still carry it). A Stop is off when the recorded space
is disabled now or the turn began off, so a turn that started off ends off.
The instruction is the wording for the session's handoff mode (ledgr_config.handoff: asks.handoff
"ledgr" -> lib/asks-instruction-ledgr.txt, "both" -> lib/asks-instruction-both.txt, "prose" or
instruct_block false -> nothing). It is printed at every SessionStart (startup, resume, clear,
compact) and once at the next real prompt after the mode changed since the session last got its
wording (the record's instruct_mode; a session from before the modes counts as "both"). A switch to
"prose" prints lib/asks-instruction-off.txt once to a session that had a wording, so it stops; a
session that starts in "prose" never gets anything.
The note (docs/design/Asks.md 6; config instruct_reinject, default on, switches it): what the
extractor's model finds in a reply is kept `unconfirmed`, and claude_extract.py marks the session
(unconfirmed_pending: {"turn", "at"}, the ms it was made). At the session's next real prompt, the space on
and the mode not "prose", after the landing and any wording, the note names those items
(lib/asks-note-unconfirmed.txt filled by ledgr_extract.note_text from snapshot.json), and once at the
session's first real prompt (the record's asks_note), so items the upgrade's migration made are named too;
with no unconfirmed item nothing is printed. snapshot.json is read for it (note_pre) before the prompt event is
spooled, and only when the note is due, so the event says what was named: `noted` (every unconfirmed ask of the
session that read found; [] when none was read) and `notes: true` when the session names them at a prompt at
all. The mark is taken only when the snapshot was written at or after the mark's time; an older one (the writer
had not applied the turn's asks event) names what it holds and leaves the mark for the next real prompt. In
"prose" the mark is taken and nothing printed; an off space drops it; SessionStart keeps it.
Blocking only (docs/design/Asks.md 13): when config extract.belowThreshold is "drop" and extract.threshold is
blocking (ledgr_config.blocking_only), SessionStart prints lib/asks-instruction-blocking-only.txt after the mode's
wording (never in "prose" or an off space). A running session learns of a change once, at its next real prompt,
as it learns of a handoff change: the record's instruct_blocking_only (true, or absent) is what it was last told;
turned on, that file (again after a wording printed at the same prompt); turned off, the one line of
lib/asks-instruction-blocking-only-off.txt.
The hand-back (docs/design/Asks.md 19): with config extract.mode "agent" (ledgr_config.turn_end), a Stop whose final
message declared nothing (no ledgr tool call marked the turn, no ledgr-asks block at all) but reads like a request
(lib/ledgr_handback.looks_like_ask) prints handback_out's JSON on stdout, Claude Code's Stop decision control, once per
turn (never with stop_hook_active, never twice: the record's `handback`), and records nothing else: no turn text, no
`pending`, the state as it is, no detached part. The Stop after the agent's continuation is an ordinary one.

The list-back (docs/design/Asks.md 18; config asks.listBack, on unless false): the session's own agent asks that are
open and counted and were made in an earlier turn, oldest first, at most 8, printed with lib/asks-note-open.txt
(ledgr_extract.listback_read and listback_text) at a real prompt, the space on and the mode not "prose", after the
candidates' note, when the prompt's turn is 5 or more past the later of the record's listback_turn (its last
showing) and the newest turn in which the session called a ledgr tool (the file names in mcp/<sid>/: that call's
result carried the list); and at a SessionStart with source compact or resume, after the wording. Either sets
listback_turn once snapshot.json was read, rows or none. A prompt at which it is not due reads nothing more and
imports nothing more. Nothing else is ever printed.
The attention signal (docs/design/Asks.md 20): a real prompt drops the session record's `attention` (the Stop's part B,
claude_extract.attention_stop, set it when it raised Herdr's signal; the agent's own `working` report at the prompt
has replaced that signal). This hook writes nothing to the terminal.
Exit status for the shell entry: 0 handled,
10 ignored or handed back (stop.sh starts the extractor only on 0). Never raises.
"""
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path[:0] = [os.path.join(ROOT, "lib"), ROOT, HERE]
import ledgr_core as C  # noqa: E402
import ledgr_config as K  # noqa: E402
import ledgr_map as M  # noqa: E402
import ledgr_landing as L  # noqa: E402
import ledgr_spool as S  # noqa: E402
import last_assistant  # noqa: E402

AGENT = "claude-code"
LOCAL_CMD = re.compile(r"^/(btw|clear|compact|resume|rewind|model|config|tui|focus|diff|help|status|cost|context"
                       r"|branch|fork|exit)(\s|$)")
FIELDS = ("cwd", "transcript_path", "session_title", "model", "source", "prompt", "prompt_id",
          "last_assistant_message", "reason")
SPOOL_DAYS = 7
# hooks.md, "UserPromptSubmit input": pasted text can arrive between these lines.
PASTE_OPEN = re.compile(r'^<pasted_content(\s+id="[^"]*")?\s*>$')
PASTE_CLOSE = re.compile(r'^</pasted_content(\s+id="[^"]*")?\s*>$')


def config_dir(transcript_path=None):
    """This session's Claude config folder: CLAUDE_CONFIG_DIR (Claude Code passes its environment to
    the hooks; a second account such as `claude-work` sets it), else the folder above projects/ in the
    transcript path, else ~/.claude."""
    d = os.environ.get("CLAUDE_CONFIG_DIR")
    if d:
        return os.path.abspath(os.path.expanduser(d))
    m = re.match(r"^(.+)/projects/[^/]+/[^/]+\.jsonl$", transcript_path or "")
    return os.path.normpath(m.group(1)) if m else os.path.join(C.HOME, ".claude")


def profile_of(cfg_dir):
    """The config folder's short name: "default" for ~/.claude (any folder named .claude), else its
    name without a leading ".claude-" (~/.claude-work -> "work"), else its name as it is."""
    if not cfg_dir:
        return None
    n = os.path.basename(os.path.normpath(cfg_dir))
    if n == ".claude":
        return "default"
    return n[len(".claude-"):] if n.startswith(".claude-") and len(n) > len(".claude-") else (n or None)


def session_name_fallback(sid, cfg_dir=None):
    """Undocumented: the `name` of the matching <config>/sessions/<pid>.json (spec 2.5)."""
    d = os.path.join(cfg_dir or config_dir(), "sessions")
    try:
        for n in os.listdir(d):
            if n.endswith(".json"):
                r = C.read_json(os.path.join(d, n), {})
                if isinstance(r, dict) and r.get("sessionId") == sid and r.get("name"):
                    return r["name"]
    except OSError:
        pass
    return None


def landing(t, sid, rec, prompt):
    """Emit confluence_landed / answers_landed / pins_asked for each ledgr message the prompt carries,
    in order."""
    if not L.has_marker_text(prompt):
        return
    hits = L.detect_all(prompt, wrapper=(PASTE_OPEN, PASTE_CLOSE))
    if not hits:
        return
    turn = int(rec.get("turn") or 0)
    at = max(C.now_ms(), int(rec.get("updated_at") or 0) + 1)    # after the prompt event, in name order
    pid_ = rec.get("prompt_id")
    for i, hit in enumerate(hits):
        if hit["kind"] == "confluence":
            S.confluence_landed(t, sid, turn=turn, branch_id=hit["branch_id"], item_id=hit["item_id"],
                                prompt_id=pid_, conclusion_head=hit.get("conclusion_head"), at=at + i)
            C.log(f"{t} confluence_landed {sid} turn={turn} branch={hit['branch_id']}")
        elif hit["kind"] == "pins":
            S.pins_asked(t, sid, turn=turn, for_session=hit["for_session"], item_id=hit["item_id"],
                         prompt_id=pid_, at=at + i)
            C.log(f"{t} pins_asked {sid} turn={turn} item={hit['item_id']}")
        else:
            S.answers_landed(t, sid, turn=turn, for_session=hit["for_session"], handles=hit["handles"],
                             answers=hit["answers"], prompt_id=pid_, at=at + i)
            C.log(f"{t} answers_landed {sid} turn={turn} handles={','.join(hit['handles'])}")


def recorded(sid):
    cur = C.read_json(C.path("sessions", sid + ".json"), {})
    return cur if isinstance(cur, dict) else {}


def prompt_turn(t, sid, rec, cfg, mode, off, prompt, pre=None):
    """A real (not local) prompt: tell a change of the space's on/off state once, else as before:
    landing, a change of handoff mode, then the note naming the unconfirmed asks (docs/design/Asks.md
    6) from what note_pre read before the prompt event. The record's `attention` (Asks.md 20.5) is dropped in
    every case. One record write at most."""
    prev_off = rec.get("ledgr_off") is True
    turn = rec.get("turn")
    upd = {}
    if rec.get("attention") is not None:
        # Asks.md 20.5: the agent's own `working` report at this prompt replaced the attention signal a Stop raised; the
        # record's note of it goes. Nothing is written to the terminal here.
        upd["attention"] = None
    if off:
        if not prev_off:                             # on -> off (or never told: a record from before)
            new = rec.get("started_at") == rec.get("updated_at")          # first seen at this prompt
            had = not new and (rec.get("instruct_mode") or "both") != "prose"
            told = had and instruct("space-off")
            C.log(f"{t} space-off {sid} turn={turn} space={rec.get('space')}" + (" (told to stop)" if told else ""))
            upd.update(ledgr_off=True, unconfirmed_pending=None)
    elif prev_off:                                   # off -> on: the prompt event was written; the wording
        landing(t, sid, rec, prompt)
        told = mode != "prose" and instruct(mode)
        C.log(f"{t} space-on {sid} turn={turn} space={rec.get('space')}" + (f" (wording {mode})" if told else ""))
        upd.update(ledgr_off=False, off_skip_logged=None, unconfirmed_pending=None, instruct_mode=mode)
        upd.update(blocking_only_told(t, sid, rec, cfg, mode, fresh=told))
    else:
        landing(t, sid, rec, prompt)
        last = rec.get("instruct_mode")
        switched = (last or "both") != mode and not (last is None and mode == "prose")
        worded = switched and instruct("off" if mode == "prose" else mode)
        if worded:
            C.log(f"{t} handoff {last}->{mode} {sid} turn={turn}")
        if switched or last is None:
            upd["instruct_mode"] = mode
        upd.update(blocking_only_told(t, sid, rec, cfg, mode, fresh=worded and mode != "prose"))
        if rec.get("ledgr_off") is None:
            upd["ledgr_off"] = False
        if mode == "prose":
            if rec.get("unconfirmed_pending") is not None:      # prose: the mark is taken and nothing printed
                M.take_unconfirmed(sid)
        elif pre and pre.get("due"):
            # After a marked turn, and once per session (note_pre read snapshot.json before the prompt event). Only a
            # snapshot.json that was read uses the note up: one missing or unreadable names nothing, so the mark (and
            # the first prompt's note) wait for the next prompt. One written before the mark (the writer had not
            # applied the turn's asks event yet) names what it holds and keeps the mark for the next prompt too.
            mark = pre.get("mark")
            if not pre.get("readable"):
                C.log(f"{t} asks_note {sid} turn={turn}: snapshot.json missing or unreadable, "
                      + ("the mark kept" if mark is not None else "the first prompt's note kept") + " for the next prompt")
            else:
                fresh = mark is None or pre["updated_at"] >= mark["at"]
                took = mark is not None and fresh and M.take_unconfirmed(sid, upto=pre["updated_at"])
                n = print_note(pre["rows"])
                C.log(f"{t} asks_note {sid} turn={turn} items={n}"
                      + (f" (after turn {mark['turn']})" if took else
                         f" (snapshot.json written at {pre['updated_at']}, before the mark of turn {mark['turn']} at "
                         f"{mark['at']}: the mark kept for the next prompt)" if mark is not None and not fresh else
                         " (first prompt)"))
                if rec.get("asks_note") != 1:
                    upd["asks_note"] = 1
        # Asks.md 18.3: then the list-back, at most once in five turns (after the candidates' note when both are due;
        # one read of snapshot.json serves both).
        upd.update(listback_prompt(t, sid, rec, cfg, mode, pre))
    if upd:
        M.set_fields(sid, **upd)


# ---------- the list-back (docs/design/Asks.md 18): the agent's own open asks of earlier turns ----------

LISTBACK_EVERY = 5                                   # turns between two showings at a prompt (Asks.md 18.3)
MCP_TURN_FILE = re.compile(r"^(\d{1,9})\.json$")     # bin/mcp's mcp/<safe sid>/<turn>.json


def last_tool_turn(sid):
    """The newest turn in which the session called a ledgr tool (a declare_asks or resolve_asks result carried the
    list), from the file names in ledgr-data/mcp/<safe sid>/ (the MCP server's turn files, Asks.md 5.1; the folder
    named as bin/mcp safe() and ledgr_extract.safe_name name it, which this hook does not import at a prompt with no
    note due). One listing, no file read; None when there is none."""
    try:
        names = os.listdir(C.path("mcp", re.sub(r"[^A-Za-z0-9._-]", "_", sid)))
    except OSError:
        return None
    turns = [int(m.group(1)) for m in (MCP_TURN_FILE.match(n) for n in names) if m]
    return max(turns) if turns else None


def listback_due(sid, rec, cfg, mode):
    """Asks.md 18.3: due at a real prompt, the space on (the caller's), the mode not prose, asks.listBack not false
    (ledgr_config.list_back), when the prompt's turn less the later of the record's listback_turn (the hooks' own
    last showing) and last_tool_turn is LISTBACK_EVERY or more."""
    if mode == "prose" or not K.list_back(cfg):
        return False
    turn = rec.get("turn") if isinstance(rec.get("turn"), int) and not isinstance(rec.get("turn"), bool) else 0
    lb = rec.get("listback_turn")
    lb = lb if isinstance(lb, int) and not isinstance(lb, bool) else 0
    return turn - max(lb, last_tool_turn(sid) or 0) >= LISTBACK_EVERY


def listback_prompt(t, sid, rec, cfg, mode, pre=None):
    """At a real prompt, the space on (Asks.md 18.3): when listback_due, the session's still open asks of earlier turns
    (ledgr_extract.listback_read at the prompt's turn, imported here only when due; note_pre's read reused when it
    was readable, else snapshot.json read once, and not at all when it does not exist) printed with
    lib/asks-note-open.txt. Rows found: printed, listback_turn set to the prompt's turn; none found (or a cold file
    that cannot be read): nothing printed, listback_turn set all the same; snapshot.json missing or unreadable:
    nothing printed, nothing set. Returns the record's update. Never raises."""
    if not listback_due(sid, rec, cfg, mode):
        return {}
    turn = rec.get("turn") if isinstance(rec.get("turn"), int) else 0
    reuse = pre if isinstance(pre, dict) and pre.get("readable") else None
    if reuse is None and isinstance(pre, dict) and pre.get("due"):
        # The candidates' note read snapshot.json at this prompt and could not: not read again.
        C.log(f"{t} listback {sid} turn={turn}: snapshot.json missing or unreadable, nothing printed, nothing set")
        return {}
    if reuse is None and not os.path.exists(C.path("snapshot.json")):
        C.log(f"{t} listback {sid} turn={turn}: snapshot.json missing, nothing printed, nothing set")
        return {}
    n = listback_print(t, sid, turn, turn, reuse)
    return {} if n is None else {"listback_turn": turn}


def listback_start(t, sid, rec):
    """At a SessionStart with source compact or resume, the space on, the mode not prose and asks.listBack not false
    (the caller's; Asks.md 18.4): the same rows from snapshot.json, every open ask recorded before the session goes on
    (asked at the record's turn or before: compaction can come in the middle of a turn), printed with the same text
    file. Returns the record's update: listback_turn set to the record's turn when snapshot.json was read."""
    turn = rec.get("turn") if isinstance(rec.get("turn"), int) else 0
    if not os.path.exists(C.path("snapshot.json")):
        return {}
    n = listback_print(t, sid, turn + 1, turn, None, at="start")
    return {} if n is None else {"listback_turn": turn}


def listback_print(t, sid, turn, rec_turn, pre=None, at="prompt"):
    """Read the list (ledgr_extract.listback_read at `turn`) and print its note. Returns how many asks it named (0 when
    none), or None when snapshot.json could not be read or the read failed. One hook.log line."""
    try:
        import ledgr_extract as X
        lb = X.listback_read(sid, turn, pre=pre)
        if not lb["readable"]:
            C.log(f"{t} listback {sid} turn={rec_turn} at {at}: snapshot.json unreadable, nothing printed, nothing set")
            return None
        txt = X.listback_text(lb["rows"], lb["more"])
    except Exception as ex:                          # the list-back never fails a hook
        C.log(f"listback {sid} failed: {ex!r}")
        return None
    if txt:
        sys.stdout.write(txt)
        sys.stdout.flush()
    n = len(lb["rows"]) if txt else 0
    C.log(f"{t} listback {sid} turn={rec_turn} at {at} items={n}" + (f" more={lb['more']}" if lb["more"] and txt else "")
          + (" (cold file unreadable: none named)" if lb.get("cold") else ""))
    return n


def note_pre(sid, cfg, mode, off, cur):
    """Before a real prompt's event is spooled (docs/design/Asks.md 6): whether the session names its unconfirmed asks
    at a prompt (`notes`: the space on, the mode not prose, instruct_reinject not false), whether the note is due
    at this one (`due`: it names them, the space was on before too, and the record `cur` has the mark or no
    asks_note 1), and, only when it is due, one read of snapshot.json (ledgr_extract.note_read, imported here
    alone): {notes, due, mark (ledgr_map.mark_of), readable, updated_at, rows}. The prompt event carries `notes`
    and `noted` (the rows' handles); prompt_turn prints the note from `rows` and takes the mark. Never raises."""
    named = not off and mode != "prose" and cfg.get("instruct_reinject") is not False
    mark = M.mark_of(cur.get("unconfirmed_pending"))
    due = named and cur.get("ledgr_off") is not True and (mark is not None or cur.get("asks_note") != 1)
    out = {"notes": named, "due": due, "mark": mark, "readable": False, "updated_at": 0, "rows": []}
    if due:
        try:
            import ledgr_extract as X
            out.update(X.note_read(sid))
        except Exception as ex:                      # the note never fails a prompt: read as unreadable
            C.log(f"note {sid} read failed: {ex!r}")
            out.update(readable=False, updated_at=0, rows=[])
    return out


def blocking_only_told(t, sid, rec, cfg, mode, fresh=False):
    """At a real prompt, the space on (docs/design/Asks.md 13): tell the session once that the user's setting keeps
    only blocking asks (config extract.belowThreshold "drop" with extract.threshold blocking: ledgr_config
    blocking_only), or that it no longer does. The record's `instruct_blocking_only` (true, or absent) is what the
    session was last told, beside `instruct_mode`. Not in prose (nothing printed; the mark goes). On: the file
    lib/asks-instruction-blocking-only.txt, when the session was not told yet, or after a wording printed at this
    prompt (`fresh`). Off again: lib/asks-instruction-blocking-only-off.txt, one line. Returns the record's update."""
    want = mode != "prose" and K.blocking_only(cfg)
    had = rec.get("instruct_blocking_only") is True
    if want and (fresh or not had):
        if instruct("blocking-only"):
            C.log(f"{t} blocking-only {sid} turn={rec.get('turn')}: told")
    elif had and not want and mode != "prose":
        if instruct("blocking-only-off"):
            C.log(f"{t} blocking-only {sid} turn={rec.get('turn')}: off, told")
    if want == had:
        return {}
    return {"instruct_blocking_only": True if want else None}


def print_note(rows):
    """Print the note naming these unconfirmed asks (note_pre's rows; lib/ledgr_extract.note_text, imported here
    only, when the note is due). Nothing when there are none. Returns how many items it named."""
    if not rows:
        return 0
    try:
        import ledgr_extract as X
        txt = X.note_text(rows)
    except Exception as ex:                          # the note never fails a prompt
        C.log(f"note failed: {ex!r}")
        return 0
    if not txt:
        return 0
    sys.stdout.write(txt)
    sys.stdout.flush()
    return len(re.findall(r"(?m)^- A\d+:", txt))


def start_session(t, sid, rec, mode, off, src, cfg=None):
    """SessionStart: the mode's wording when on, then, when the user's setting keeps only blocking asks
    (Asks.md 13), lib/asks-instruction-blocking-only.txt, then at a compact or a resume the list-back (Asks.md 18.4,
    listback_start: the session's own open asks, lib/asks-note-open.txt); when off nothing, except the off text at a resume
    or compact of a session that had a wording. The note's mark (unconfirmed_pending) stays for the
    session's next real prompt, unless the space is off; so does a blocking-only state the setting no longer
    has (its next real prompt says so, blocking_only_told). One record write at most."""
    upd = {}
    if off:
        told = src in ("resume", "compact") and rec.get("instruct_mode") in ("ledgr", "both") \
            and instruct("space-off")
        C.log(f"{t} space-off {sid} at {src} space={rec.get('space')}" + (" (told to stop)" if told else ""))
        upd.update(ledgr_off=True, unconfirmed_pending=None)
    else:
        if mode != "prose":
            instruct(mode)
            if K.blocking_only(cfg or {}):
                instruct("blocking-only")
                if rec.get("instruct_blocking_only") is not True:
                    upd["instruct_blocking_only"] = True
            if src in ("compact", "resume") and K.list_back(cfg or {}):     # Asks.md 18.4: the list-back
                upd.update(listback_start(t, sid, rec))
        if rec.get("instruct_mode") != mode:
            upd["instruct_mode"] = mode
        if rec.get("ledgr_off") is not False:
            upd.update(ledgr_off=False, off_skip_logged=None)
    if upd:
        M.set_fields(sid, **upd)


# The hand-back (docs/design/Asks.md 19), config extract.mode "agent". Claude Code's hooks documentation, Stop decision
# control: a Stop hook that prints {"hookSpecificOutput": {"hookEventName": "Stop", "additionalContext": <text>}} gives
# the agent that text and the conversation continues (the person sees "Stop hook says: <text>"); its CHANGELOG dates
# that to 2.1.163 ("Stop and SubagentStop hooks can now return hookSpecificOutput.additionalContext to give Claude
# feedback and keep the turn going without being labeled a hook error"). {"decision": "block", "reason": <text>} does
# the same as a refusal to stop, in every version with Stop hooks. The choice is made once, here.
STOP_CONTEXT_SINCE = "2.1.163"
HANDBACK_FORM = "context"           # "block" for a Claude Code older than STOP_CONTEXT_SINCE


def handback_out(text, form=None):
    """The Stop hook's stdout that hands the turn back with `text` (Asks.md 19.4): additionalContext, or with form
    "block" the decision form."""
    if (form or HANDBACK_FORM) == "block":
        return json.dumps({"decision": "block", "reason": text})
    return json.dumps({"hookSpecificOutput": {"hookEventName": "Stop", "additionalContext": text}})


def final_text(inp, tp, prompt_id):
    """The reply the hand-back reads: the input's last_assistant_message when it is a non-empty string, else the
    transcript's last assistant text of this turn (last_assistant's backward read; "" when the transcript cannot be
    read or its last prompt is not this turn's)."""
    msg = inp.get("last_assistant_message")
    if isinstance(msg, str) and msg.strip():
        return msg
    try:
        blocks, prompt = last_assistant._turn_read(tp, last_assistant.TAIL)
    except Exception:
        return ""
    if not blocks:
        return ""
    pid = prompt.get("promptId") if isinstance(prompt, dict) else None
    if prompt_id and pid != prompt_id:
        return ""
    return blocks[-1].get("text") or ""


def claim_handback(sid, turn, why):
    """Records the hand-back on the session record, `handback: {turn, at, why}`, under the session's lock. Returns
    None when recorded: only then is the JSON printed, so a turn is handed back at most once (with stop_hook_active,
    the second of two guards). Else the refusal's word for the log: "again" when the record already holds a hand-back
    for this turn (another Stop of the turn claimed it first), "stale" when the record is gone or at another turn."""
    with C.Lock("session-" + sid):
        sf = C.path("sessions", sid + ".json")
        rec = C.read_json(sf)
        if not isinstance(rec, dict) or int(rec.get("turn") or 0) != turn:
            return "stale"
        hb = rec.get("handback")
        if isinstance(hb, dict) and hb.get("turn") == turn:
            return "again"
        rec["handback"] = {"turn": turn, "at": C.now_ms(), "why": why}
        C.write_json(sf, rec)
    return None


def handback(t, sid, inp, cfg, mode, cur, tp):
    """A Stop in agent mode, the space on (Asks.md 19.2). Hands the turn back to the agent (prints handback_out's JSON,
    records `handback`) when the mode is not prose, the session has a record, stop_hook_active is not set, the record
    holds no hand-back for this turn, no other agent owns the terminal, the final message (final_text) holds no
    ledgr-asks block at all, reads like a request (ledgr_handback.looks_like_ask, MIN_CHARS included), and the turn has
    no turn file (ledgr_extract.tool_declaration: no ledgr tool call marked it). Logs `handback <sid> turn=<n> fired=1
    why=<need|question>`, or fired=0 why=<continuing|again|block|quiet|declared|notext|stale> (stale: the claim found
    the record gone or at another turn). The cheap checks come first: the extractor's module is imported only once
    the text test fired. True when handed back."""
    if mode == "prose" or not cur:
        return False
    turn = int(cur.get("turn") or 0)

    def no(why):
        C.log(f"{t} handback {sid} turn={turn} fired=0 why={why}")
        return False
    if inp.get("stop_hook_active"):                 # the agent is continuing because of a Stop hook: never again
        return no("continuing")
    hb = cur.get("handback")
    if isinstance(hb, dict) and hb.get("turn") == turn:
        return no("again")
    if M.owner_conflict(t, sid):                    # another agent's terminal: handle() ignores the Stop, as today
        return False
    import ledgr_handback as H
    text = final_text(inp, tp, cur.get("prompt_id"))
    if H.has_block(text):
        return no("block")
    r = H.looks_like_ask(text)
    if not r["fire"]:
        return no("quiet")
    import ledgr_extract as X
    if X.tool_declaration(sid, turn) is not None:
        return no("declared")
    body = K.handback_text(cfg)
    if not body:
        return no("notext")
    out = handback_out(H.fill(body, r["sentence"]))
    refused = claim_handback(sid, turn, r["why"])
    if refused:
        return no(refused)
    try:
        sys.stdout.write(out)
        sys.stdout.flush()
    except Exception as ex:                         # not printed: an ordinary Stop follows (the claim only stops a second)
        C.log(f"{t} handback {sid} turn={turn} not printed: {ex!r}")
        return False
    C.log(f"{t} handback {sid} turn={turn} fired=1 why={r['why']}")
    return True


def run(event, agent):
    """Returns True when the event was applied."""
    t = C.terminal_id()
    if not t:
        return False
    try:
        inp = json.loads(sys.stdin.buffer.read().decode("utf-8", "replace"))
    except Exception:
        return False
    if not isinstance(inp, dict) or event not in M.EVENTS:
        return False
    sid = inp.get("session_id")
    if not isinstance(sid, str) or not sid or "/" in sid:
        return False
    if inp.get("agent_id") or (inp.get("hook_event_name") not in (None, event)):
        C.log(f"{t} {event} {sid} ignored: subagent or {inp.get('hook_event_name')}")
        return False
    cfg = K.load()
    fields = {k: inp.get(k) for k in FIELDS}
    tp = inp.get("transcript_path") if isinstance(inp.get("transcript_path"), str) else None
    cdir = config_dir(tp)
    fields.update(config_dir=cdir, profile=profile_of(cdir))
    if event == "UserPromptSubmit":
        p = inp.get("prompt") if isinstance(inp.get("prompt"), str) else ""
        fields["local"] = bool(LOCAL_CMD.match(p))
        fields["paste_wrapper"] = (PASTE_OPEN, PASTE_CLOSE)   # the ref scan skips a sheet's lines (M.prompt_refs)
    if event == "SessionStart":
        fields["session_name_fallback"] = lambda s: session_name_fallback(s, cdir)
    if event in ("SessionStart", "UserPromptSubmit"):
        fields["space"] = M.herdr_space()           # one `hc get`; UNKNOWN keeps the recorded space
        space = fields["space"] if fields["space"] is not M.UNKNOWN else recorded(sid).get("space")
        off = M.space_off(cfg, space)
    else:                                           # Stop, SessionEnd: the recorded space, no `hc` call
        cur = recorded(sid)
        off = M.space_off(cfg, cur.get("space")) or cur.get("ledgr_off") is True
    fields["quiet"] = off
    mode = K.handoff(cfg)
    pre = None
    if event == "UserPromptSubmit" and not fields["local"] and not off:
        # Asks.md 6: the note's read comes before the prompt event, which says what it named (notes, noted).
        pre = note_pre(sid, cfg, mode, off, recorded(sid))
        fields["noted"] = [r["handle"] for r in pre["rows"]]
        if pre["notes"]:
            fields["notes"] = True
    if event == "Stop" and not off:
        # Asks.md 19.2: a reply that declared nothing but reads like a request is handed back to the agent once. Then
        # nothing of the turn is recorded here (no turn text, no pending, the state as it is) and stop.sh starts no
        # detached part: the Stop that follows the agent's continuation makes the turn's records. The whole decision,
        # the reading of extract.mode included, is inside the try: an exception anywhere in it is logged once and the
        # Stop goes on as an ordinary one, whatever the mode.
        try:
            if K.turn_end(cfg) == "agent" and handback(t, sid, inp, cfg, mode, cur, tp):
                return False
        except Exception as ex:                     # the hand-back never fails a Stop: an ordinary one follows
            C.log(f"{t} handback {sid} failed: {ex!r}")
    if event == "Stop" and not off:                 # the turn file holds the whole turn's assistant text
        msg = fields.get("last_assistant_message") if isinstance(fields.get("last_assistant_message"), str) else ""
        w = None
        try:
            w = last_assistant.whole_turn(tp, msg, cur.get("prompt_id"))
        except Exception as ex:                     # last_assistant_message alone, as before
            C.log(f"{t} Stop {sid} whole-turn text failed: {ex!r}")
        if w and w["consistent"]:
            fields.update(turn_text=w["text"], turn_blocks=w["blocks"], turn_source="transcript")
        else:                                       # the transcript lags (or is unreadable): part B re-reads
            fields["turn_lagged"] = bool(msg.strip())
    rec = M.handle(event, sid, t, agent or AGENT, fields)
    if rec is None:
        return False
    if event == "UserPromptSubmit" and not fields.get("local"):
        prompt_turn(t, sid, rec, cfg, mode, off, fields.get("prompt") if isinstance(fields.get("prompt"), str) else "", pre)
    if event == "SessionStart":
        M.prune(C.path("spool"), SPOOL_DAYS * 86400)
        M.prune(C.path("tmp"), 86400)
        M.prune(C.path("locks"), SPOOL_DAYS * 86400)
        start_session(t, sid, rec, mode, off, rec.get("last_source"), cfg)
    return not (off and event == "Stop")            # an off Stop starts no extractor (stop.sh)


def instruct(mode):
    """Print the ledgr-asks wording for a handoff mode ("ledgr", "both"; "off" revokes an earlier
    one; "space-off" says ledgr is off in this space). It becomes model context. True when printed."""
    txt = C.read_text(os.path.join(C.LIB, f"asks-instruction-{mode}.txt"))
    if not txt:
        return False
    sys.stdout.write(txt)
    sys.stdout.flush()
    return True


def main(argv):
    event = argv[1] if len(argv) > 1 else ""
    agent = argv[argv.index("--agent") + 1] if "--agent" in argv and argv.index("--agent") + 1 < len(argv) else None
    try:
        return 0 if run(event, agent) else 10
    except BaseException as ex:  # noqa: BLE001 - a hook must never fail loudly
        try:
            import traceback
            C.log(f"error {event}: {ex!r}")
            sys.stderr.write(traceback.format_exc())
        except Exception:
            pass
        return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
