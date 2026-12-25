#!/usr/bin/env python3
"""herdr_attention: raise and clear Herdr's own "an agent needs you" signal for a terminal (docs/design/Asks.md 20).

Herdr reads an agent's status from a report the program in the terminal writes into the terminal's output, the escape
sequence OSC 7501 (Asks.md 20.1):

    ESC ] 7501 ; state=<word> : kind=<word> : app=<word> : msg=<base64> : title=<base64> : progress=<n> : id=<word> ESC \\

A terminal whose main record (the report with no `id`) says `blocked` shows as an agent that needs the person: the tab
and the space show it, the attention sound plays, Herdr mobile gives its cue. This module writes such a report, for the
agent, into the terminal device of the agent's process, and takes it back. The standard library only and no import
from ledgr: another mod or script can use it as a module or from the command line.

    herdr_attention.py show  --terminal <t>
    herdr_attention.py raise --terminal <t> --pid <agent pid> --msg "<text>" [--kind question] [--settle] [--comm <name>]
    herdr_attention.py clear --terminal <t> --pid <agent pid> --msg "<text>" [--comm <name>]

Each command prints one JSON line saying what it did and exits 0, whatever happened.

- report(fields) builds the sequence, the one place it is built. Nothing but the fixed words (the state and the kind
  from fixed lists; `app` and `id` only as a word of letters, digits, "_" and "-"), a number (`progress`) and base64
  (`msg`, `title`, their text cleaned of control characters first, clean_text) ever enters it: the only free text is
  inside the base64, so no text can carry an escape sequence into the terminal. The finished payload is checked once
  more against that alphabet (PAYLOAD) before it is returned.
- write_report(device, fields) is the one function that opens a terminal device, and it enforces the device rule
  (Asks.md 20.3): only a character device named /dev/ttys<digits> or /dev/pts/<digits>, never a link, opened for
  writing with O_NOCTTY (the caller never gains a controlling terminal), O_NONBLOCK, O_APPEND and O_NOFOLLOW, never
  created, the same file after the open as before it, the write bounded. Its payload comes from report() alone.
- tty_of(pid, comm=None) finds the device of the agent's process: `ps -o tty=,comm= -p <pid>` (with `comm`, the
  program's name must still be that, so a pid reused by another program is refused).
- read(terminal) reads the terminal's main record through `hc get <terminal> --json` (its `status`).
- raise_blocked(...) writes `state=blocked:kind=question:app=<the record's app word>:msg=<base64>` when the record says
  the agent has stopped (`done` or `idle`); with `settle` it first waits for the agent's own second write (a `done` or
  `idle` with a non-empty msg, or WAIT_MS after `started`), and RECHECK_MS after its write looks once more and writes
  a second and last time when the agent's late `done` replaced it (Asks.md 20.2).
- clear_blocked(...) writes `state=idle` with the record's app word, only while the main record is still `blocked`,
  `question` and carries exactly the message given: it never clears the agent's own prompt or another tool's signal.

The `hc` binary is LEDGR_HC (set and empty: none), else the first `hc` on PATH. Every `hc` and `ps` call is bounded at
CALL_TIMEOUT_S (2 s). Nothing here raises to its caller for a failure of hc, ps or the device: each says why in its
result.

Test seams, set only by the tests: HERDR_ATTENTION_TEST_DEV_DIR names a folder that stands in for /dev. While it is set
a device is <that folder, its real path>/ttys<digits> or <that folder>/pts/<digits> and must be a regular file (or a
character device), never a link, and no path under /dev is accepted; the names are checked exactly as without it.
HERDR_ATTENTION_PS names a program that stands in for ps, and only together with the folder: a stand-in ps without
the stand-in folder finds no device, so no test can reach a real terminal.
"""
import base64
import json
import os
import re
import select
import stat
import subprocess
import sys
import time
import unicodedata

STATES = ("idle", "working", "done", "blocked", "error", "clear")
KINDS = ("permission", "question", "auth")
FIELDS = ("state", "kind", "app", "msg", "title", "progress", "id")     # the order a report's fields are written in
STOPPED = ("done", "idle")                                             # the agent has stopped (Asks.md 20.2, 3)
WORD = re.compile(r"[A-Za-z0-9][A-Za-z0-9_-]{0,31}")                   # app and id (always with fullmatch)
PAYLOAD = re.compile(r"[A-Za-z0-9=+/:_-]{1,2048}")                    # what may stand between "7501;" and ESC \
OSC = b"\x1b]7501;"
ST = b"\x1b\\"
MSG_MAX = 240                       # characters of msg kept (after clean_text), before base64
TITLE_MAX = 120
CALL_TIMEOUT_S = 2.0                # every hc and ps call
WRITE_TIMEOUT_S = 1.0               # the device write
WAIT_MS = 12000                     # Asks.md 20.2: ATTENTION_WAIT_MS, after the Stop
RECHECK_MS = 3000                   # ATTENTION_RECHECK_MS, after the write
POLL_MS = 250                       # between two reads while waiting
TERMINAL = re.compile(r"[A-Za-z0-9][A-Za-z0-9._-]{0,63}")              # a local Herdr terminal address (t7)
DEVICE = re.compile(r"/dev/(?:ttys[0-9]{1,6}|pts/[0-9]{1,6})")
TTY_NAME = re.compile(r"(?:ttys[0-9]{1,6}|pts/[0-9]{1,6})")             # what ps prints for one (ASCII digits)
TEST_DEV_ENV = "HERDR_ATTENTION_TEST_DEV_DIR"
PS_ENV = "HERDR_ATTENTION_PS"
PS_PATHS = ("/bin/ps", "/usr/bin/ps")
DEFAULT_PATH = ("/opt/homebrew/bin", "/usr/local/bin", os.path.join(os.path.expanduser("~"), ".local", "bin"),
                "/usr/bin", "/bin")
_DROP = ("Cc", "Cf", "Cs", "Co", "Zl", "Zp")                            # control, format, surrogate, private, separators


# ---------- the report ----------

def clean_text(s, limit=MSG_MAX):
    """The text a report carries for `s`: every control, format, surrogate or private-use character and every line or
    paragraph separator a space, whitespace runs one space, trimmed, cut at `limit` characters. Not a string: ""."""
    if not isinstance(s, str):
        return ""
    t = "".join(" " if unicodedata.category(ch) in _DROP else ch for ch in s)
    return " ".join(t.split())[:max(0, int(limit))]


def b64(text):
    """The base64 of a text as a report carries it (UTF-8, standard alphabet, padded)."""
    return base64.b64encode(text.encode("utf-8")).decode("ascii")


def report(fields):
    """The OSC 7501 sequence for `fields` (a dict of FIELDS; `state` required), as bytes. Raises ValueError for anything
    else: an unknown field, a state not in STATES, a kind not in KINDS or with a state other than blocked, an app or id
    that is not a word, a progress that is not an int from 0 to 100, a msg or title that is not a string. msg and title
    are cleaned (clean_text) and go in as base64; no other text goes in at all."""
    if not isinstance(fields, dict):
        raise ValueError("a report's fields are a dict")
    unknown = [k for k in fields if k not in FIELDS]
    if unknown:
        raise ValueError(f"unknown field {unknown[0]!r}")
    state = fields.get("state")
    if not isinstance(state, str) or state not in STATES:
        raise ValueError("state must be one of " + ", ".join(STATES))
    parts = ["state=" + state]
    kind = fields.get("kind")
    if kind is not None:
        if state != "blocked" or not isinstance(kind, str) or kind not in KINDS:
            raise ValueError("kind is " + ", ".join(KINDS) + ", with state blocked only")
        parts.append("kind=" + kind)
    app = fields.get("app")
    if app is not None:
        if not isinstance(app, str) or not WORD.fullmatch(app):
            raise ValueError("app must be a word")
        parts.append("app=" + app)
    for k, lim in (("msg", MSG_MAX), ("title", TITLE_MAX)):
        v = fields.get(k)
        if v is not None:
            if not isinstance(v, str):
                raise ValueError(f"{k} must be a string")
            parts.append(f"{k}={b64(clean_text(v, lim))}")
    p = fields.get("progress")
    if p is not None:
        if isinstance(p, bool) or not isinstance(p, int) or not 0 <= p <= 100:
            raise ValueError("progress must be an int from 0 to 100")
        parts.append("progress=%d" % int(p))
    i = fields.get("id")
    if i is not None:
        if not isinstance(i, str) or not WORD.fullmatch(i):
            raise ValueError("id must be a word")
        parts.append("id=" + i)
    payload = ":".join(parts)
    if not PAYLOAD.fullmatch(payload):              # the fixed words, a number and base64, nothing else
        raise ValueError("the report holds a character outside its alphabet")
    return OSC + payload.encode("ascii") + ST


# ---------- the device ----------

def _test_dir():
    """The stand-in for /dev (HERDR_ATTENTION_TEST_DEV_DIR), its real path; "" when set but not an absolute folder (then
    no device at all is accepted); None when not set."""
    d = os.environ.get(TEST_DEV_ENV)
    if d is None:
        return None
    if not d or not os.path.isabs(d) or not os.path.isdir(d):
        return ""
    return os.path.realpath(d)


def _check_device(device):
    """(None, lstat) when `device` may be written, else (why, None): the device rule of Asks.md 20.3, by name, then by
    what the path is (lstat: a link is refused)."""
    if not isinstance(device, str):
        return "no device", None
    test = _test_dir()
    if test is None:
        if not DEVICE.fullmatch(device):
            return "not a terminal device name", None
        ok_kind = stat.S_ISCHR
    else:
        if not test:
            return "the stand-in device folder is not usable", None
        rest = device[len(test) + 1:] if device.startswith(test + os.sep) else None
        if rest is None or not TTY_NAME.fullmatch(rest):
            return "not a stand-in terminal device name", None
        ok_kind = lambda m: stat.S_ISREG(m) or stat.S_ISCHR(m)  # noqa: E731
    try:
        st = os.lstat(device)
    except OSError:
        return "no such device", None
    if not ok_kind(st.st_mode):
        return "not a terminal device", None
    return None, st


def write_report(device, fields):
    """The one place a terminal device is opened: writes report(fields) to `device` once the device rule holds
    (_check_device), and only then. Returns None when the whole report was written, else why (a short text); never
    raises for the device. Opened with O_WRONLY, O_NOCTTY, O_NONBLOCK, O_APPEND, O_NOFOLLOW and O_CLOEXEC, never
    O_CREAT, so a missing path stays missing; the file after the open must be the one checked before it. The write is
    bounded at WRITE_TIMEOUT_S; a report cut short is ended with ESC \\ so the terminal's parser does not go on reading
    an unfinished sequence."""
    why, before = _check_device(device)
    if why:
        return why
    try:
        data = report(fields)
    except ValueError as ex:
        return f"not a report: {ex}"
    flags = (os.O_WRONLY | os.O_NOCTTY | os.O_NONBLOCK | os.O_APPEND
             | getattr(os, "O_NOFOLLOW", 0) | getattr(os, "O_CLOEXEC", 0))
    try:
        fd = os.open(device, flags)
    except OSError as ex:
        return f"could not open the device ({ex.strerror or ex})"
    try:
        st = os.fstat(fd)
        if (st.st_dev, st.st_ino, stat.S_IFMT(st.st_mode)) != (before.st_dev, before.st_ino, stat.S_IFMT(before.st_mode)):
            return "the device changed while it was opened"
        rest = data                                  # what is still to write: the report, then slices of it
        sent, deadline = 0, time.monotonic() + WRITE_TIMEOUT_S
        while rest:
            try:
                n = os.write(fd, rest)
                sent += n
                rest = rest[n:]
                if n:
                    continue
            except (BlockingIOError, InterruptedError):
                pass
            left = deadline - time.monotonic()
            if left <= 0:
                break
            select.select([], [fd], [], min(left, 0.05))
        if rest:
            if sent:
                end = data                           # the report's own last two bytes, its terminator
                end = end[-2:]
                try:
                    os.write(fd, end)
                except OSError:
                    pass
            return "the device took no write in time"
    except (OSError, ValueError) as ex:
        return f"could not write to the device ({getattr(ex, 'strerror', None) or ex})"
    finally:
        os.close(fd)
    return None


# ---------- processes: ps and hc ----------

def _run(argv, timeout=CALL_TIMEOUT_S):
    """(exit code, stdout bytes) of argv, stdin and stderr /dev/null, or None when it could not be run or did not end
    within `timeout` seconds (it is killed)."""
    try:
        r = subprocess.run(argv, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
                           timeout=timeout, close_fds=True)
    except (OSError, subprocess.SubprocessError, ValueError):
        return None
    return r.returncode, r.stdout


def _ps():
    stand_in = os.environ.get(PS_ENV)
    if stand_in is not None:
        return stand_in if stand_in and _test_dir() else None   # a stand-in ps only with the stand-in device folder
    return next((p for p in PS_PATHS if os.access(p, os.X_OK)), None)


def _tty(pid, comm=None, timeout=CALL_TIMEOUT_S):
    """(device, None) or (None, why): tty_of with its reason."""
    if isinstance(pid, bool) or not isinstance(pid, int) or pid <= 1:
        return None, "no agent pid"
    ps = _ps()
    if not ps:
        return None, "no ps"
    res = _run([ps, "-o", "tty=,comm=", "-p", str(pid)], timeout)
    if res is None:
        return None, "ps did not answer"
    if res[0] != 0:
        return None, "the agent's process is gone"
    lines = [x for x in res[1].decode("utf-8", "replace").splitlines() if x.strip()]
    if len(lines) != 1:
        return None, "ps gave no single line"
    parts = lines[0].strip().split(None, 1)
    name, prog = parts[0], (parts[1].strip() if len(parts) > 1 else "")
    if comm and os.path.basename(prog) != comm:
        return None, "the pid now names another program"
    if not TTY_NAME.fullmatch(name):
        return None, "the agent's process has no terminal"
    test = _test_dir()
    if test == "":
        return None, "the stand-in device folder is not usable"
    return os.path.join(test or "/dev", name), None


def tty_of(pid, comm=None, timeout=CALL_TIMEOUT_S):
    """The terminal device of process `pid` (`ps -o tty=,comm= -p <pid>`: ttys003 is /dev/ttys003, pts/3 /dev/pts/3),
    or None: no such process, no terminal, ps did not answer within `timeout`, or (with `comm`) the process's program
    is no longer named `comm`. The device rule itself is write_report's."""
    return _tty(pid, comm, timeout)[0]


def hc_path():
    """The hc binary: LEDGR_HC (set and empty: None), else the first executable `hc` on PATH (DEFAULT_PATH when PATH is
    unset); an empty PATH entry (the current folder) is skipped."""
    hc = os.environ.get("LEDGR_HC")
    if hc is not None:
        return hc or None
    path = os.environ.get("PATH")
    dirs = path.split(os.pathsep) if path else DEFAULT_PATH
    for d in dirs:
        if not d:
            continue
        p = os.path.join(d, "hc")
        if os.path.isfile(p) and os.access(p, os.X_OK):
            return p
    return None


def _record(st):
    """A terminal's main record, as read() gives it."""
    s = lambda v: v if isinstance(v, str) else None  # noqa: E731
    p = st.get("progress")
    return {"state": s(st.get("state")) or "", "kind": s(st.get("kind")), "app": s(st.get("app")),
            "msg": s(st.get("msg")) or "", "title": s(st.get("title")) or "",
            "progress": p if isinstance(p, int) and not isinstance(p, bool) else None}


def read(terminal, timeout=CALL_TIMEOUT_S):
    """The terminal's main record, from `hc get <terminal> --json` (its `status`): {state, kind, app, msg, title,
    progress}; {} when the program never reported (status null); None when it cannot be read (not a local terminal
    address, no hc, hc failed or did not answer within `timeout`, output that is not a JSON object)."""
    if not isinstance(terminal, str) or not TERMINAL.fullmatch(terminal):
        return None
    hc = hc_path()
    if not hc:
        return None
    res = _run([hc, "get", terminal, "--json"], timeout)
    if res is None or res[0] != 0:
        return None
    try:
        d = json.loads(res[1].decode("utf-8", "replace"))
    except ValueError:
        return None
    if not isinstance(d, dict):
        return None
    if "status" not in d and isinstance(d.get("terminal"), dict):
        d = d["terminal"]
    st = d.get("status")
    return _record(st) if isinstance(st, dict) else {}


# ---------- raise and clear ----------

def _why_not_stopped(rec):
    """None when the record says the agent has stopped (done or idle), else why: unread (no record), or its state."""
    if not rec or not rec.get("state"):
        return "unread"
    state = rec["state"].lower()
    if state in STOPPED:
        return None
    return state if state in ("working", "blocked", "error") else "unread"


def _blocked_fields(rec, text, kind):
    fields = {"state": "blocked", "kind": kind, "msg": text}
    app = (rec or {}).get("app")
    if isinstance(app, str) and WORD.fullmatch(app):
        fields["app"] = app
    return fields


def raise_blocked(terminal, pid, msg, kind="question", settle=False, started=None, comm=None, guard=None,
                  on_write=None, wait_ms=WAIT_MS, recheck_ms=RECHECK_MS, poll_ms=POLL_MS):
    """Shows the terminal as an agent that needs the person (Asks.md 20.2, 20.3): writes `state=blocked:kind=<kind>:
    app=<the record's app word>:msg=<base64 of msg>` into the device of process `pid` (tty_of, with `comm`), when the
    terminal's main record (read) says the agent has stopped, done or idle; working (a new prompt, a background task),
    blocked (the agent's own question or permission prompt), error and a record that cannot be read are left alone.

    With `settle`, first waits for the agent's own second write: until the record is done or idle with a non-empty
    msg, or `wait_ms` after `started` (a time.monotonic() value; the call's start when None), reading it every
    `poll_ms` and stopping as soon as it is no longer done or idle; then writes; then `recheck_ms` later reads once
    more and, when the record is `done` (the agent's late write replaced the report), writes a second and last time.
    `guard`, when given, is called before each write and returns None to go on or a word that says why not (the
    caller's own conditions). `on_write(again)` is called after each write that landed (again False, then True).

    Returns {"ok", "raised", "again", "why", "detail", "state", "msg"}: why is None when raised, else unread, working,
    blocked, error, notty (no device, or the device refused: detail says which), usage, or the guard's word; `state`
    the last state read; `msg` the text the report carries (clean_text). Never raises for hc, ps or the device."""
    text = clean_text(msg)
    out = {"ok": True, "raised": False, "again": False, "why": None, "detail": None, "state": None, "msg": text}

    def stop(why, detail=None):
        out.update(why=why, detail=detail)
        return out
    if not text or kind not in KINDS:
        return stop("usage", "a message and a kind of " + ", ".join(KINDS) + " are needed")
    t0 = started if isinstance(started, (int, float)) and not isinstance(started, bool) else time.monotonic()
    rec = read(terminal)
    out["state"] = (rec or {}).get("state") or None
    why = _why_not_stopped(rec)
    if why:
        return stop(why)
    if settle:
        deadline = t0 + wait_ms / 1000.0
        while not rec.get("msg") and time.monotonic() < deadline:
            time.sleep(max(0.0, min(poll_ms / 1000.0, deadline - time.monotonic())))
            rec = read(terminal)
            out["state"] = (rec or {}).get("state") or None
            why = _why_not_stopped(rec)
            if why:
                return stop(why)
    device, detail = _tty(pid, comm)
    if not device:
        return stop("notty", detail)

    def write(r):
        if guard is not None:
            g = guard()
            if g:
                return g, None
        w = write_report(device, _blocked_fields(r, text, kind))
        return ("notty", w) if w else (None, None)

    why, detail = write(rec)
    if why:
        return stop(why, detail)
    out["raised"] = True
    _call(on_write, False)
    if settle:
        time.sleep(max(0.0, recheck_ms / 1000.0))
        again = read(terminal)
        out["state"] = (again or {}).get("state") or None
        if again and (again.get("state") or "").lower() == "done":
            why, detail = write(again)
            if why:
                out.update(again_why=why, again_detail=detail)
            else:
                out["again"] = True
                _call(on_write, True)
    return out


def _call(fn, *a):
    if fn is None:
        return
    try:
        fn(*a)
    except Exception:  # noqa: BLE001 - the caller's callback never undoes a write that landed
        pass


def clear_blocked(terminal, pid, msg, comm=None):
    """Takes back a report raise_blocked wrote (Asks.md 20.4, 20.5): writes `state=idle` with the record's app word into
    the device of `pid`, only while the terminal's main record is still blocked, of kind question, and carries exactly
    `msg` (as clean_text gives it; a record that holds it as base64 counts too). Anything else is left as it is.

    Returns {"ok", "cleared", "why", "detail", "state"}: why None when cleared, else usage, unread, working, done,
    idle, error (the record's state when it is not blocked), other (blocked, but not by this message: the agent's own
    prompt or another tool's signal), notty."""
    text = clean_text(msg)
    out = {"ok": True, "cleared": False, "why": None, "detail": None, "state": None}
    if not text:
        out.update(why="usage", detail="a message is needed")
        return out
    rec = read(terminal)
    state = ((rec or {}).get("state") or "").lower()
    out["state"] = state or None
    if not state:
        out["why"] = "unread"
        return out
    if state != "blocked":
        out["why"] = state if state in ("working", "done", "idle", "error") else "other"
        return out
    if (rec.get("kind") or "") != "question" or rec.get("msg") not in (text, b64(text)):
        out["why"] = "other"
        return out
    device, detail = _tty(pid, comm)
    if not device:
        out.update(why="notty", detail=detail)
        return out
    fields = {"state": "idle"}
    if isinstance(rec.get("app"), str) and WORD.fullmatch(rec["app"]):
        fields["app"] = rec["app"]
    w = write_report(device, fields)
    if w:
        out.update(why="notty", detail=w)
        return out
    out["cleared"] = True
    return out


# ---------- the command line ----------

USAGE = "show --terminal <t> | raise --terminal <t> --pid <pid> --msg <text> [--kind k] [--settle] [--comm c] | " \
        "clear --terminal <t> --pid <pid> --msg <text> [--comm c]"
VALUED = ("--terminal", "--pid", "--msg", "--kind", "--comm")


def _parse(args):
    opts, settle, i = {}, False, 0
    while i < len(args):
        a = args[i]
        if a == "--settle":
            settle, i = True, i + 1
        elif a in VALUED and i + 1 < len(args):
            opts[a[2:]], i = args[i + 1], i + 2
        else:
            return None, False
    return opts, settle


def _pid(v):
    try:
        n = int(str(v).strip())
    except (TypeError, ValueError):
        return None
    return n if n > 1 else None


def command(argv):
    """The command line's result for argv (without the program name), as a dict; never raises."""
    cmd = argv[0] if argv else None
    opts, settle = _parse(argv[1:]) if cmd in ("show", "raise", "clear") else (None, False)
    if opts is None or not opts.get("terminal"):
        return {"ok": False, "command": cmd, "why": "usage", "usage": USAGE}
    t = opts["terminal"]
    if cmd == "show":
        rec = read(t)
        return {"ok": rec is not None, "command": cmd, "terminal": t, "record": rec,
                "why": None if rec is not None else "unread"}
    if not opts.get("msg") or _pid(opts.get("pid")) is None:
        return {"ok": False, "command": cmd, "why": "usage", "usage": USAGE}
    if cmd == "raise":
        r = raise_blocked(t, _pid(opts["pid"]), opts["msg"], kind=opts.get("kind") or "question", settle=settle,
                          comm=opts.get("comm"))
    else:
        r = clear_blocked(t, _pid(opts["pid"]), opts["msg"], comm=opts.get("comm"))
    return dict(r, command=cmd, terminal=t)


def main(argv):
    try:
        out = command(list(argv[1:]))
    except BaseException as ex:  # noqa: BLE001 - one JSON line and exit 0, whatever happened
        out = {"ok": False, "command": argv[1] if len(argv) > 1 else None, "why": "error", "error": repr(ex)[:200]}
    try:
        sys.stdout.write(json.dumps(out, ensure_ascii=True) + "\n")
        sys.stdout.flush()
    except Exception:  # noqa: BLE001
        pass
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
