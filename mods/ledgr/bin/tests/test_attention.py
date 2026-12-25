#!/usr/bin/env python3
"""Herdr's attention signal (docs/design/Asks.md 20.8): lib/herdr_attention.py and the Claude adapter's part
(claude_extract.attention_stop, attention_asks, attention_msg, attention_clear; ledgr_config.attention).

No real hc, ps or terminal device is ever used. A fake hc (this file, run as `test_attention.py --fake-hc get <t>
--json`) answers a scripted terminal record and, as Herdr's core does, takes the reports written to the device: the
record it prints is the last of the script's own writes and the reports in the device file. A fake ps prints a
terminal name. A regular file stands in for the terminal device, under HERDR_ATTENTION_TEST_DEV_DIR (the helper's
test seam; with it set no path under /dev is accepted at all).

    python3 -I -B tests/test_attention.py
"""
import ast
import base64
import json
import os
import random
import re
import shutil
import subprocess
import sys
import tempfile
import time
import unicodedata

sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__))
BIN = os.path.dirname(HERE)
LIB = os.path.join(BIN, "lib")
SELF = os.path.abspath(__file__)
MOD = os.path.join(LIB, "herdr_attention.py")
REPORT_RE = re.compile(rb"\x1b\]7501;([A-Za-z0-9=+/:_-]*)\x1b\\")


# ---------- the fake hc (a scripted core) ----------

def fake_hc(argv):
    """State: FAKE_CORE names a JSON file {"exit", "sleep", "raw", "status", "at_read": [[r, status]], "after_report":
    [[k, status]], "dev"}. Each call is logged to <state>.calls; reads are counted in <state>.reads; the read at which
    each report in the device was first seen is kept in <state>.seen. The printed status: the latest of `status`, the
    script's writes at read r (`at_read`, landing just before read r), the reports in the device (each just before the
    read that first saw it) and the agent's writes just after our k-th report (`after_report`)."""
    sp = os.environ["FAKE_CORE"]
    st = json.load(open(sp))
    with open(sp + ".calls", "a") as f:
        f.write(json.dumps(argv) + "\n")
    if st.get("sleep"):
        time.sleep(st["sleep"])
    if st.get("exit"):
        print('{"error":{"kind":"not_found"}}')
        return int(st["exit"])
    if st.get("raw") is not None:
        sys.stdout.write(st["raw"])
        return 0
    if len(argv) != 3 or argv[0] != "get" or argv[2] != "--json":
        return 2
    n = (json.load(open(sp + ".reads")) if os.path.exists(sp + ".reads") else 0) + 1
    json.dump(n, open(sp + ".reads", "w"))
    reports = parse_reports(open(st["dev"], "rb").read()) if st.get("dev") and os.path.exists(st["dev"]) else []
    seen = json.load(open(sp + ".seen")) if os.path.exists(sp + ".seen") else []
    while len(seen) < len(reports):
        seen.append(n)
    json.dump(seen, open(sp + ".seen", "w"))
    events = [((r, 0, i), s) for i, (r, s) in enumerate(st.get("at_read") or []) if r <= n]
    events += [((seen[k - 1], 1, k), rep) for k, rep in enumerate(reports, 1)]
    events += [((seen[k - 1], 1, k + 0.5), s) for k, s in st.get("after_report") or [] if k <= len(reports)]
    status = max(events, key=lambda e: e[0])[1] if events else st.get("status")
    print(json.dumps({"address": argv[1], "labels": {}, "state": "live", "status": status}))
    return 0


def parse_reports(data):
    out = []
    for m in REPORT_RE.finditer(data):
        f = dict(kv.split("=", 1) for kv in m.group(1).decode("ascii").split(":") if "=" in kv)
        rec = {"state": f.get("state", "")}
        for k in ("kind", "app"):
            if k in f:
                rec[k] = f[k]
        rec["msg"] = base64.b64decode(f["msg"]).decode("utf-8") if "msg" in f else ""
        out.append(rec)
    return out


if len(sys.argv) > 1 and sys.argv[1] == "--fake-hc":
    sys.exit(fake_hc(sys.argv[2:]))


# ---------- the harness ----------

PASS = FAIL = 0


def check(name, cond, detail=None):
    global PASS, FAIL
    if cond:
        PASS += 1
        print(f"PASS {name}")
    else:
        FAIL += 1
        print(f"FAIL {name}" + (f"  [{detail!r}]"[:600] if detail is not None else ""))


ROOT = tempfile.mkdtemp(prefix="ledgr-attention.")
DEV_DIR = os.path.join(ROOT, "dev")
os.makedirs(os.path.join(DEV_DIR, "pts"))
DEV = os.path.realpath(DEV_DIR)                      # the helper resolves the stand-in folder
DEVICE = os.path.join(DEV, "ttys042")
DATA = os.path.join(ROOT, "data")
os.makedirs(os.path.join(DATA, "sessions"))
os.makedirs(os.path.join(DATA, "log"))
STATE = os.path.join(ROOT, "core.json")
PS_LOG = os.path.join(ROOT, "ps.log")
HC = os.path.join(ROOT, "fake-hc")
PS = os.path.join(ROOT, "fake-ps")
with open(HC, "w") as f:
    f.write(f'#!/bin/bash\nexec "{sys.executable}" -I -B "{SELF}" --fake-hc "$@"\n')
with open(PS, "w") as f:
    f.write('#!/bin/bash\n[ -n "${FAKE_PS_LOG:-}" ] && echo "$*" >>"$FAKE_PS_LOG"\n'
            '[ -n "${FAKE_PS_SLEEP:-}" ] && sleep "$FAKE_PS_SLEEP"\n'
            '[ "${FAKE_PS_EXIT:-0}" = 0 ] || exit "$FAKE_PS_EXIT"\n'
            'printf "%s\\n" "${FAKE_PS_OUT-ttys042 sleep}"\n')
os.chmod(HC, 0o755)
os.chmod(PS, 0o755)
for k in ("FAKE_PS_OUT", "FAKE_PS_SLEEP", "FAKE_PS_EXIT", "LEDGR_TERMINAL", "LEDGR_INNER"):
    os.environ.pop(k, None)
os.environ.update(LEDGR_HC=HC, HERDR_ATTENTION_PS=PS, HERDR_ATTENTION_TEST_DEV_DIR=DEV_DIR, FAKE_CORE=STATE,
                  FAKE_PS_LOG=PS_LOG, LEDGR_DATA=DATA, LEDGR_KEYCHAIN_SERVICE="ledgr-test-missing-service")
sys.path[:0] = [LIB, BIN, os.path.join(BIN, "adapters", "claude")]
import herdr_attention as H  # noqa: E402

DONE = {"state": "done", "app": "claude", "msg": "Priced the spring starters"}


def core(**st):
    """A fresh scripted core: the state file, its counters, the device file (empty), the ps log."""
    st.setdefault("dev", DEVICE)
    json.dump(st, open(STATE, "w"))
    for ext in (".reads", ".seen", ".calls"):
        try:
            os.unlink(STATE + ext)
        except OSError:
            pass
    open(DEVICE, "wb").close()
    open(PS_LOG, "w").close()


def reads():
    return json.load(open(STATE + ".reads")) if os.path.exists(STATE + ".reads") else 0


def hc_calls():
    return [json.loads(x) for x in open(STATE + ".calls")] if os.path.exists(STATE + ".calls") else []


def device_bytes(path=DEVICE):
    return open(path, "rb").read()


def ps_calls():
    return [x for x in open(PS_LOG).read().splitlines() if x]


def b64(s):
    return base64.b64encode(s.encode("utf-8"))


OSC, ST = b"\x1b]7501;", b"\x1b\\"


def blocked(msg, app="claude"):
    return OSC + b"state=blocked:kind=question:" + (b"app=" + app.encode() + b":" if app else b"") + b"msg=" + b64(msg) + ST


FAST = dict(wait_ms=800, recheck_ms=300, poll_ms=50)
MSG = "ledgr: Pick the flour for the sourdough starter"

# ---------- report() ----------

print("== report(): the one place the sequence is built")
check("blocked, question, app, msg: exactly the sequence of Asks.md 20.3",
      H.report({"state": "blocked", "kind": "question", "app": "claude", "msg": MSG}) == blocked(MSG))
full = H.report({"id": "menu-1", "progress": 40, "title": "Spring menu", "msg": "Pricing", "app": "claude", "state": "working"})
check("every field, in the order of 20.1 whatever the dict's order",
      full == OSC + b"state=working:app=claude:msg=" + b64("Pricing") + b":title=" + b64("Spring menu") + b":progress=40:id=menu-1" + ST, full)
check("idle alone", H.report({"state": "idle"}) == OSC + b"state=idle" + ST)
check("every state of STATES", all(H.report({"state": s}) == OSC + b"state=" + s.encode() + ST for s in H.STATES))
check("every kind of KINDS with blocked", all(H.report({"state": "blocked", "kind": k}).startswith(OSC + b"state=blocked:kind=" + k.encode())
                                                for k in H.KINDS))
check("progress 0 and 100", H.report({"state": "working", "progress": 0}).endswith(b"progress=0" + ST)
      and H.report({"state": "working", "progress": 100}).endswith(b"progress=100" + ST))
check("an empty msg is base64 of nothing", H.report({"state": "blocked", "msg": ""}) == OSC + b"state=blocked:msg=" + ST)
BAD = [None, "state=idle", {}, {"state": "Blocked"}, {"state": "blocked\n"}, {"state": "paused"}, {"state": "idle", "kind": "question"},
       {"state": "blocked", "kind": "prompt"}, {"state": "blocked", "app": "claude code"}, {"state": "blocked", "app": "claude:x"},
       {"state": "blocked", "app": "claude;x"}, {"state": "blocked", "app": "claude\n"}, {"state": "blocked", "app": "\x1b"},
       {"state": "blocked", "app": ""}, {"state": "blocked", "app": "a" * 33}, {"state": "blocked", "app": "cl\u0430ude"},
       {"state": "blocked", "app": "-claude"}, {"state": "blocked", "app": 7}, {"state": "working", "progress": 101},
       {"state": "working", "progress": -1}, {"state": "working", "progress": True}, {"state": "working", "progress": "5"},
       {"state": "working", "progress": 4.5}, {"state": "idle", "id": "x y"}, {"state": "idle", "id": "x\n"}, {"state": "idle", "msg": 5},
       {"state": "idle", "title": b"bytes"}, {"state": "idle", "color": "red"}, {"state": None}]
refused = []
for b in BAD:
    try:
        H.report(b)
    except ValueError:
        refused.append(b)
check(f"refused (ValueError), every one of {len(BAD)}: unknown field or state, kind without blocked, an app or id that is not a word, "
      f"a progress that is not 0 to 100, text that is not a string", len(refused) == len(BAD), [b for b in BAD if b not in refused])


def alphabet_ok(r):
    if not (r.startswith(OSC) and r.endswith(ST)):
        return False
    mid = r[len(OSC):-len(ST)]
    return re.fullmatch(rb"[A-Za-z0-9=+/:_-]+", mid) is not None and r.count(b"\x1b") == 2 and b"\x07" not in r


def decoded(r, field):
    for kv in r[len(OSC):-len(ST)].decode("ascii").split(":"):
        if kv.startswith(field + "="):
            return base64.b64decode(kv[len(field) + 1:]).decode("utf-8")
    return None


HOSTILE = ["\x1b]7501;state=idle\x1b\\", "\x1b]0;evil title\x07", "line one\nline two\r\n", "\x9c\x9d C1 controls", "\u202eevil bidi",
           "\u2028sep\u2029", "tab\there", "\x00nul", "\ud800 a lone surrogate", "x" * 10240, "\u00fc \U0001F35E ok", "  ", ":=;"]
bad = []
for s in HOSTILE:
    r = H.report({"state": "blocked", "kind": "question", "msg": s, "title": s})
    m, t = decoded(r, "msg"), decoded(r, "title")
    if not alphabet_ok(r) or len(m) > H.MSG_MAX or len(t) > H.TITLE_MAX or \
            any(unicodedata.category(c) in ("Cc", "Cf", "Cs", "Co", "Zl", "Zp") for c in m + t) or "\n" in m:
        bad.append(s[:40])
check("hostile text (escape sequences, BEL, line breaks, C1 controls, bidi marks, separators, NUL, a lone surrogate, 10 KB): only the "
      "fixed words and base64 in the sequence, two ESC (the start and the end), the decoded text one clean line", not bad, bad)
r10 = H.report({"state": "blocked", "msg": "flour " * 2000})
check("a 10 KB message: cut at MSG_MAX characters before base64", len(decoded(r10, "msg")) == H.MSG_MAX and len(r10) < 400, len(r10))
rnd, fuzz_bad = random.Random(20261224), []
for i in range(400):
    s = "".join(chr(rnd.choice([rnd.randrange(0, 0x80), rnd.randrange(0x80, 0x800), rnd.randrange(0, 0x110000)])) for _ in range(rnd.randrange(0, 60)))
    app = "".join(chr(rnd.randrange(0, 0x80)) for _ in range(rnd.randrange(0, 6)))
    try:
        r = H.report({"state": "blocked", "kind": "question", "app": app, "msg": s})
    except ValueError:
        if H.WORD.fullmatch(app):
            fuzz_bad.append(("refused a word", app))
        continue
    if not alphabet_ok(r) or not H.WORD.fullmatch(app):
        fuzz_bad.append((app, s[:20]))
check("400 random texts and app strings: every report in the alphabet, an app that is not a word always refused", not fuzz_bad, fuzz_bad[:3])
check("clean_text: controls and separators a space, runs one space, trimmed, cut",
      H.clean_text("  a\n\n b\x1b[31m c\u2028d  ") == "a b [31m c d" and H.clean_text("abcdef", 3) == "abc" and H.clean_text(None) == "")

# ---------- the device rule ----------

print("== the device rule (write_report, the one function that opens a device)")
saved_dev = os.environ.pop(H.TEST_DEV_ENV)
real = {p: H._check_device(p)[0] for p in ("/dev/null", "/dev/tty", "/dev/ttys003\n", "/dev/ttys/../null", "/dev/pts/3/../../null",
                                            "/dev/ttys\u0663", "/dev/ttys", "/dev/pts/", "dev/ttys003", "/dev//ttys003", "/dev/ttys0000001")}
check("without the seam: /dev/null, /dev/tty, a trailing line break, '..', non-ASCII digits, an empty number, a relative path, a doubled "
      "slash and seven digits are refused by name", all(real.values()), [p for p, w in real.items() if not w])
if not os.path.lexists("/dev/ttys999999"):
    check("without the seam: /dev/ttys999999 passes the name and is refused as missing (nothing opened)",
          H._check_device("/dev/ttys999999")[0] == "no such device")
open(DEVICE, "wb").close()
check("without the seam: a regular file named like a device is refused, and nothing written",
      H.write_report(DEVICE, {"state": "idle"}) is not None and device_bytes() == b"")
os.environ[H.TEST_DEV_ENV] = saved_dev
open(os.path.join(DEV, "pts", "7"), "wb").close()
os.symlink(DEVICE, os.path.join(DEV, "ttys043"))
os.mkfifo(os.path.join(DEV, "ttys044"))
os.mkdir(os.path.join(DEV, "ttys045"))
OTHER = os.path.join(ROOT, "other")
os.makedirs(OTHER)
open(os.path.join(OTHER, "ttys042"), "wb").close()
cases = {DEVICE: True, os.path.join(DEV, "pts", "7"): True, os.path.join(DEV, "null"): False, os.path.join(DEV, "ttys042x"): False,
         os.path.join(DEV, "ttys043"): False, os.path.join(DEV, "ttys044"): False, os.path.join(DEV, "ttys045"): False,
         os.path.join(DEV, "ttys046"): False, os.path.join(OTHER, "ttys042"): False, "/dev/ttys003": False,
         os.path.join(DEV, "pts", "..", "ttys042"): False, os.path.join(DEV_DIR, "ttys042") if DEV_DIR != DEV else "/nope": False}
got = {p: H._check_device(p)[0] is None for p in cases}
check("with the seam: <dir>/ttys042 and <dir>/pts/7 (regular files) pass; a name not of a device, a link, a FIFO, a folder, a missing "
      "file, another folder, a real /dev path and '..' are refused", got == cases, {p: g for p, g in got.items() if g != cases[p]})
open(DEVICE, "wb").close()
check("write_report: the report written whole, then a second appended",
      H.write_report(DEVICE, {"state": "blocked", "kind": "question", "app": "claude", "msg": MSG}) is None
      and H.write_report(DEVICE, {"state": "idle", "app": "claude"}) is None
      and device_bytes() == blocked(MSG) + OSC + b"state=idle:app=claude" + ST, device_bytes())
open(DEVICE, "wb").close()
why = H.write_report(DEVICE, {"state": "blocked", "app": "claude code"})
check("write_report: fields that make no report are refused, nothing written", why and why.startswith("not a report") and device_bytes() == b"", why)
missing = os.path.join(DEV, "ttys046")
check("write_report: a missing device is refused and never created", H.write_report(missing, {"state": "idle"}) and not os.path.lexists(missing))
check("write_report: the link is refused and its target untouched", H.write_report(os.path.join(DEV, "ttys043"), {"state": "idle"})
      and device_bytes() == b"")
for v in ("relative/dev", ""):
    os.environ[H.TEST_DEV_ENV] = v
    check(f"the seam set to {v!r}: every device refused", H._check_device(DEVICE)[0] is not None and H.tty_of(4242) is None)
os.environ[H.TEST_DEV_ENV] = saved_dev

# ---------- tty_of ----------

print("== tty_of: ps -o tty=,comm=, bounded, the stand-in only with the stand-in folder")


def tty(out, pid=4242, comm=None, **env):
    open(PS_LOG, "w").close()
    for k in ("FAKE_PS_OUT", "FAKE_PS_SLEEP", "FAKE_PS_EXIT"):
        os.environ.pop(k, None)
    if out is not None:
        os.environ["FAKE_PS_OUT"] = out
    os.environ.update(env)
    try:
        return H.tty_of(pid, comm)
    finally:
        for k in ("FAKE_PS_OUT", "FAKE_PS_SLEEP", "FAKE_PS_EXIT"):
            os.environ.pop(k, None)


check("ttys042 sleep: the stand-in device, ps run as ps -o tty=,comm= -p <pid>",
      tty("ttys042  sleep") == DEVICE and ps_calls() == ["-o tty=,comm= -p 4242"], ps_calls())
check("the program still named as recorded (a full path's name counts)", tty("ttys042 /bin/sleep", comm="sleep") == DEVICE)
check("the pid now names another program: none", tty("ttys042 claude", comm="sleep") is None)
check("pts/3: <dir>/pts/3", tty("pts/3 sleep") == os.path.join(DEV, "pts", "3"))
none_of = {o: tty(o) for o in ("?? sleep", "? sleep", "- sleep", "../../etc/passwd sleep", "ttys042/../x sleep", "console sleep", "",
                               "ttys042 sleep\nttys043 sleep", "ttys0420000 sleep")}
check("no terminal, a path, an odd name, no line, two lines: none", all(v is None for v in none_of.values()), none_of)
check("ps exits 1 (no such process): none", tty("ttys042 sleep", FAKE_PS_EXIT="1") is None)
t0 = time.monotonic()
slow = tty("ttys042 sleep", FAKE_PS_SLEEP="5")
check("ps that does not answer: none, within the 2 s bound", slow is None and time.monotonic() - t0 < 3.5, time.monotonic() - t0)
pids = {repr(p): (tty("ttys042 sleep", pid=p), ps_calls()) for p in (0, 1, -5, True, "4242", None, 4.2)}
check("no pid, 0, 1, a negative, a bool, a string, a float: none, and ps never run", all(v == (None, []) for v in pids.values()), pids)
os.environ.pop(H.TEST_DEV_ENV)
check("a stand-in ps without the stand-in folder finds no device and is never run", tty("ttys042 sleep") is None and ps_calls() == [])
os.environ[H.TEST_DEV_ENV] = saved_dev

# ---------- read ----------

print("== read: hc get <t> --json, its main record, bounded")
core(status=DONE)
check("a record: state, kind, app, msg, title, progress", H.read("t20") == {"state": "done", "kind": None, "app": "claude",
                                                                         "msg": "Priced the spring starters", "title": "", "progress": None}, H.read("t20"))
check("hc run as hc get <t> --json", hc_calls()[-1] == ["get", "t20", "--json"], hc_calls())
core(status=None)
check("status null (the program never reported): {}", H.read("t20") == {})
for name, st in (("exit 3 (no such terminal)", {"exit": 3}), ("not JSON", {"raw": "not json\n"}), ("a JSON list", {"raw": "[1, 2]\n"})):
    core(**st)
    check(f"{name}: none", H.read("t20") is None)
core(status=DONE, sleep=5)
t0 = time.monotonic()
check("hc that does not answer: none, within the 2 s bound", H.read("t20") is None and time.monotonic() - t0 < 3.5, time.monotonic() - t0)
core(status=DONE)
bad_t = [H.read(t) for t in ("t1;rm", "-x", "vps/t7", "t1\n", "", None, "t" * 65, "t\u0663")]
check("not a local terminal address: none, and hc never run", all(v is None for v in bad_t) and hc_calls() == [], bad_t)
os.environ["LEDGR_HC"] = ""
check("LEDGR_HC set and empty: no lookup", H.read("t20") is None and hc_calls() == [])
os.environ["LEDGR_HC"] = os.path.join(ROOT, "no-such-hc")
check("LEDGR_HC naming nothing: none", H.read("t20") is None)
os.environ["LEDGR_HC"] = HC

# ---------- raise_blocked ----------

print("== raise_blocked: condition 3, the wait, the write, the recheck")


def rb(**kw):
    a = dict(FAST)
    a.update(kw)
    return H.raise_blocked("t20", 4242, MSG, **a)


core(status=DONE)
r = rb()
check("stopped (done, a msg), no settle: raised, the one report, the record's app word", r["raised"] and r["why"] is None and not r["again"]
      and device_bytes() == blocked(MSG) and r["msg"] == MSG, (r, device_bytes()))
core(status={"state": "idle", "app": "claude", "msg": "Waiting"})
check("idle: raised", rb()["raised"] and device_bytes() == blocked(MSG))
for state, rec in (("working", {"state": "working", "app": "claude", "msg": ""}),
                   ("blocked", {"state": "blocked", "kind": "permission", "app": "claude", "msg": "Allow Bash?"}),
                   ("error", {"state": "error", "app": "claude", "msg": "API error"})):
    core(status=rec)
    r = rb(settle=True)
    check(f"{state}: left alone (why={state}), nothing written, ps never run", not r["raised"] and r["why"] == state and device_bytes() == b""
          and ps_calls() == [], r)
for name, st in (("hc fails", {"exit": 3}), ("status null", {"status": None}), ("a state word not known", {"status": {"state": "paused"}})):
    core(**st)
    r = rb(settle=True)
    check(f"{name}: why=unread, nothing written", r["why"] == "unread" and device_bytes() == b"", r)
core(status=DONE)
os.environ["FAKE_PS_OUT"] = "?? sleep"
r = rb()
check("no terminal device for the pid: why=notty, nothing written", r["why"] == "notty" and r["detail"] and device_bytes() == b"", r)
os.environ.pop("FAKE_PS_OUT")
core(status=DONE)
r = H.raise_blocked("t20", 4242, MSG, comm="claude", **FAST)
check("the pid names another program than recorded: why=notty", r["why"] == "notty" and device_bytes() == b"", r)
# The wait (Asks.md 20.2): until done or idle with a msg, or the deadline after the Stop.
core(status={"state": "done", "app": "claude", "msg": ""}, at_read=[[3, DONE]])
t0 = time.monotonic()
r = rb(settle=True, started=t0, wait_ms=3000)
check("settle, the first exit: the agent's second write (done with a msg) at the third read; then written, and read once more at the "
      "recheck", r["raised"] and reads() == 4 and time.monotonic() - t0 < 3.0, (r, reads()))
core(status={"state": "done", "app": "claude", "msg": ""})
t0 = time.monotonic()
r = rb(settle=True, started=t0, recheck_ms=0)
check("settle, the second exit: no msg ever, written once the deadline after the Stop passed", r["raised"] and time.monotonic() - t0 >= 0.8
      and reads() > 2, (r, reads(), time.monotonic() - t0))
core(status={"state": "done", "app": "claude", "msg": ""}, at_read=[[2, {"state": "working", "app": "claude", "msg": ""}]])
r = rb(settle=True)
check("settle: the record turns working during the wait (a new prompt): why=working, nothing written", r["why"] == "working"
      and device_bytes() == b"", r)
core(status={"state": "done", "app": "claude", "msg": ""})
r = rb(settle=True, started=time.monotonic() - 30)
check("settle with the deadline already past (part B ran long): written at once", r["raised"] and reads() == 2, (r, reads()))
# The recheck: the agent's late `done` replaced the report; the second and last write.
calls = []
core(status=DONE, after_report=[[1, DONE], [2, DONE]])
r = rb(settle=True, on_write=calls.append)
check("a late second done after the write: written a second and last time (again), on_write(False) then (True)", r["raised"] and r["again"]
      and device_bytes() == blocked(MSG) * 2 and calls == [False, True], (r, calls, device_bytes()))
core(status=DONE)
r = rb(settle=True)
check("no late write: the core shows the report at the recheck, nothing more written", r["raised"] and not r["again"] and r["state"] == "blocked"
      and device_bytes() == blocked(MSG), (r, device_bytes()))
# The caller's guard, before each write.
gcalls = []
core(status=DONE)
r = rb(guard=lambda: gcalls.append(1) or "none")
check("a guard that says no (the asks closed meanwhile): why=none, nothing written", r["why"] == "none" and not r["raised"]
      and device_bytes() == b"" and gcalls == [1], r)
answers = iter([None, "working"])
core(status=DONE, after_report=[[1, DONE]])
r = rb(settle=True, guard=lambda: next(answers))
check("the guard before the second write says working: raised once, again_why working", r["raised"] and not r["again"]
      and r.get("again_why") == "working" and device_bytes() == blocked(MSG), r)
core(status={"state": "done", "app": "Claude Code", "msg": "x"})
check("an app that is not a word: the report carries none", rb()["raised"] and device_bytes() == blocked(MSG, app=None))
core(status=DONE)
r = rb(on_write=lambda again: 1 / 0)
check("a callback that raises does not undo the write", r["raised"] and device_bytes() == blocked(MSG))
core(status=DONE)
r1 = H.raise_blocked("t20", 4242, "  \n ", **FAST)
r2 = H.raise_blocked("t20", 4242, MSG, kind="prompt", **FAST)
check("no message, or a kind not of KINDS: why=usage, hc never run", r1["why"] == "usage" and r2["why"] == "usage" and hc_calls() == [])
core(status=DONE)
r = H.raise_blocked("t20", 4242, "ledgr: \x1b]0;evil\x07 starter\nflour", **FAST)
check("a hostile message: the report's msg is the clean line, the bytes in the alphabet", r["raised"] and r["msg"] == "ledgr: ]0;evil starter flour"
      and alphabet_ok(device_bytes()), (r, device_bytes()))

# ---------- clear_blocked ----------

print("== clear_blocked: only its own report")
BLK = {"state": "blocked", "kind": "question", "app": "claude", "msg": MSG}
core(status=BLK)
r = H.clear_blocked("t20", 4242, MSG)
check("our own report (blocked, question, this message): state=idle with the app word written", r["cleared"] and r["why"] is None
      and device_bytes() == OSC + b"state=idle:app=claude" + ST, (r, device_bytes()))
core(status=dict(BLK, msg=b64(MSG).decode()))
check("a record holding the message as base64 counts as ours", H.clear_blocked("t20", 4242, MSG)["cleared"])
for name, rec, want in (("another message", dict(BLK, msg="ledgr: Send the price list"), "other"),
                        ("the agent's own permission prompt", dict(BLK, kind="permission"), "other"),
                        ("another tool's question", dict(BLK, kind="question", msg="Deploy the menu?"), "other"),
                        ("working", {"state": "working", "app": "claude"}, "working"), ("done", DONE, "done"),
                        ("idle", {"state": "idle", "app": "claude"}, "idle"), ("error", {"state": "error"}, "error")):
    core(status=rec)
    r = H.clear_blocked("t20", 4242, MSG)
    check(f"{name}: left alone (why={want}), nothing written", not r["cleared"] and r["why"] == want and device_bytes() == b"", r)
core(exit=3)
check("unreadable: why=unread", H.clear_blocked("t20", 4242, MSG)["why"] == "unread")
core(status=BLK)
os.environ["FAKE_PS_OUT"] = "?? sleep"
check("no device: why=notty, nothing written", H.clear_blocked("t20", 4242, MSG)["why"] == "notty" and device_bytes() == b"")
os.environ.pop("FAKE_PS_OUT")
core(status=DONE)
r1 = rb()
r2 = H.clear_blocked("t20", 4242, MSG)
check("raise, then clear, through the core: blocked then idle, and the core shows idle", r1["raised"] and r2["cleared"]
      and parse_reports(device_bytes()) == [{"state": "blocked", "kind": "question", "app": "claude", "msg": MSG},
                                             {"state": "idle", "app": "claude", "msg": ""}] and H.read("t20")["state"] == "idle")

# ---------- the command line ----------

print("== the command line: one JSON line, exit 0")


def cli(*args):
    p = subprocess.run([sys.executable, "-I", "-B", MOD, *args], capture_output=True, timeout=20, env=os.environ)
    lines = p.stdout.decode().splitlines()
    try:
        return p.returncode, len(lines), json.loads(lines[0]) if lines else None
    except ValueError:
        return p.returncode, len(lines), None


core(status=DONE)
rc, n, out = cli("show", "--terminal", "t20")
check("show: the record", rc == 0 and n == 1 and out["ok"] and out["record"]["state"] == "done", out)
rc, n, out = cli("raise", "--terminal", "t20", "--pid", "4242", "--msg", MSG, "--comm", "sleep")
check("raise: raised, the report written", rc == 0 and n == 1 and out["raised"] and device_bytes() == blocked(MSG), out)
rc, n, out = cli("clear", "--terminal", "t20", "--pid", "4242", "--msg", MSG)
check("clear: cleared", rc == 0 and n == 1 and out["cleared"], out)
for args in ((), ("bogus",), ("raise", "--terminal", "t20"), ("raise", "--terminal", "t20", "--pid", "x", "--msg", "m"),
             ("clear", "--pid", "4242", "--msg", "m"), ("show",), ("show", "--terminal"), ("raise", "--terminal", "t20", "--pid", "1", "--msg", "m"),
             ("show", "--terminal", "t20", "--color", "red")):
    rc, n, out = cli(*args)
    check(f"usage {list(args)}: one JSON line, why=usage, exit 0", rc == 0 and n == 1 and out and out["why"] == "usage", (rc, n, out))
core(exit=3)
rc, n, out = cli("show", "--terminal", "t20")
check("show of a terminal hc cannot read: ok false, why=unread, exit 0", rc == 0 and n == 1 and not out["ok"] and out["why"] == "unread", out)

# ---------- the module itself ----------

print("== the module: the standard library only, one place that opens a device")
tree = ast.parse(open(MOD).read())
mods = set()
for node in ast.walk(tree):
    if isinstance(node, ast.Import):
        mods |= {a.name.split(".")[0] for a in node.names}
    elif isinstance(node, ast.ImportFrom):
        mods.add((node.module or "").split(".")[0])
STDLIB = {"base64", "json", "os", "re", "select", "stat", "subprocess", "sys", "time", "unicodedata"}
check("imports the standard library only, nothing of ledgr's", mods <= STDLIB and not any("ledgr" in m for m in mods), mods - STDLIB)


def calls_in(fn_node, attr_chain):
    return [n for n in ast.walk(fn_node) if isinstance(n, ast.Call) and isinstance(n.func, ast.Attribute)
            and isinstance(n.func.value, ast.Name) and (n.func.value.id, n.func.attr) == attr_chain]


funcs = {n.name: n for n in tree.body if isinstance(n, ast.FunctionDef)}
opens = {name: len(calls_in(fn, ("os", "open"))) for name, fn in funcs.items()}
writes = {name: len(calls_in(fn, ("os", "write"))) for name, fn in funcs.items()}
check("os.open is called once, in write_report; os.write only there", {k: v for k, v in opens.items() if v} == {"write_report": 1}
      and [k for k, v in writes.items() if v] == ["write_report"], (opens, writes))
check("write_report builds its payload with report()", any(isinstance(n, ast.Call) and isinstance(n.func, ast.Name) and n.func.id == "report"
                                                          for n in ast.walk(funcs["write_report"])))
check("no builtin open() for writing anywhere in the module", not any(isinstance(n, ast.Call) and isinstance(n.func, ast.Name)
                                                                      and n.func.id == "open" for n in ast.walk(tree)))

# ---------- the Claude adapter's part ----------

print("== the adapter: the switch, the asks, the message, the Stop's raise, the clear")
import ledgr_core as C  # noqa: E402
import ledgr_config as K  # noqa: E402
import claude_extract as E  # noqa: E402

for cfg, want in (({}, True), ({"asks": {}}, True), ({"asks": {"attention": True}}, True), ({"asks": {"attention": 0}}, True),
                  ({"asks": {"attention": "false"}}, True), ({"asks": {"attention": None}}, True), ({"asks": {"attention": False}}, False),
                  ({"asks": "x"}, True), (None, True)):
    check(f"ledgr_config.attention({json.dumps(cfg)}) is {want}", K.attention(cfg) is want)
check("the message: 'ledgr: ' and the one ask", E.attention_msg(["Pick the flour for the starter"]) == "ledgr: Pick the flour for the starter")
check("...with more: (+N more)", E.attention_msg(["Pick the flour", "Send the price list", "Read the menu"]) == "ledgr: Pick the flour (+2 more)")
LONG = "Choose which of the three spring starters the launch email shows first: the pea soup, the asparagus tart or the radish salad"
lm = E.attention_msg([LONG])
check("...a text over 80 characters cut at 80 with an ellipsis", lm == "ledgr: " + LONG[:79].rstrip() + "\u2026" and len(lm) == 7 + 80, lm)

SID = "99999999-0000-0000-0000-0000000002a1"


def ask(h, turn, level, status, text, updated=1000, **kw):
    it = {"id": "rq_" + h, "handle": h, "direction": "agent_to_human", "kind": "decide", "text": text, "status": status,
          "sessionId": SID, "createdTurn": turn, "anchor": {"sessionId": SID, "turn": turn}, "updatedAt": updated, "origin": "tool"}
    if level:
        it["level"] = level
    it.update(kw)
    return it


def snapshot(items, closed=()):
    json.dump({"v": 1, "updatedAt": 1000, "threshold": "needed", "items": items,
               "asks": {SID: {"next": 20, "closed": list(closed)}}}, open(os.path.join(DATA, "snapshot.json"), "w"))


ROWS = [ask("A1", 2, "blocking", "open", "Pick the flour for the sourdough starter"),
        ask("A2", 1, "needed", "open", "Read the launch email draft"),
        ask("A3", 1, "blocking", "open", "Send the supplier's price list"),
        ask("A4", 1, None, "unconfirmed", "Paste the photo credits", levelHint="blocking", origin="extract_model"),
        ask("A6", 1, "blocking", "deferred", "Decide on the summer menu's date"),
        ask("A8", 1, "blocking", "dismissed", "Approve the old banner")]
snapshot(ROWS)
NEW = {"text": "Choose the cutover night for the spring menu", "level": "blocking", "kind": "decide"}
tool = lambda *asks: {"source": "tool", "asks": list(asks)}  # noqa: E731
got = E.attention_asks(SID, tool(NEW), since=5000)
check("the snapshot's open blocking asks oldest first (A3 of turn 1, A1 of turn 2), then this turn's declared one; not a needed ask, a "
      "candidate, a deferred or a closed one", got == ["Send the supplier's price list", "Pick the flour for the sourdough starter",
                                                       NEW["text"]], got)
check("the model's guesses (source model) never count", E.attention_asks(SID, {"source": "model", "asks": [NEW]}, 5000)
      == ["Send the supplier's price list", "Pick the flour for the sourdough starter"])
check("a block's declaration counts like the tool's", E.attention_asks(SID, {"source": "block", "asks": [NEW]}, 5000)[-1] == NEW["text"])
rev = {"text": "Pick the flour for the sourdough starter, by Friday", "level": "needed", "repeat_of_handle": "A1"}
check("this turn revises A1 to needed (the snapshot older than the event): A1 no longer counts",
      E.attention_asks(SID, tool(rev), 5000) == ["Send the supplier's price list"])
snapshot([dict(ROWS[0], level="blocking", updatedAt=9000), ROWS[2]])
check("...but a row the writer changed after the event decides (it already holds the event)",
      E.attention_asks(SID, tool(rev), 5000) == ["Send the supplier's price list", "Pick the flour for the sourdough starter"])
snapshot([dict(ROWS[0], status="resolved", updatedAt=9000), ROWS[2]])
again = dict(NEW, text=ROWS[0]["text"])
check("the person closed the ask after the event (the row newer, resolved): this turn's copy does not count",
      E.attention_asks(SID, tool(again), 5000) == ["Send the supplier's price list"])
snapshot([ROWS[2]], closed=[{"h": "A1", "how": "person", "turn": 2, "at": 9000, "text": ROWS[0]["text"]}])
check("...nor when the snapshot lists it closed at or after the event",
      E.attention_asks(SID, tool(again), 5000) == ["Send the supplier's price list"])
snapshot([ROWS[2]], closed=[{"h": "A1", "how": "person", "turn": 2, "at": 100, "text": ROWS[0]["text"]}])
check("...a closed ask raised again by this turn (closed before the event) counts again",
      E.attention_asks(SID, tool(again), 5000) == ["Send the supplier's price list", ROWS[0]["text"]])
snapshot(ROWS)
check("a handle the turn's resolve_asks withdrew does not count", E.attention_asks(SID, tool(), 5000, withdrawn=["A3"])
      == ["Pick the flour for the sourdough starter"])
check("one ask declared again this turn is listed once, in its old place",
      E.attention_asks(SID, tool(dict(NEW, text=ROWS[2]["text"])), 5000) == ["Send the supplier's price list", ROWS[0]["text"]])
snapshot([])
check("no blocking ask anywhere: none", E.attention_asks(SID, tool(dict(NEW, level="needed")), 5000) == [])

# attention_stop: what it reads and starts in each case.
HOOK_LOG = os.path.join(DATA, "log", "hook.log")


def log_lines(sid=SID):
    return [ln.split(" ", 1)[1].rstrip("\n") for ln in open(HOOK_LOG)] if os.path.exists(HOOK_LOG) else []


runs, snap_reads = [], []
real_run, real_read = H._run, C.read_json
H._run = lambda argv, timeout=H.CALL_TIMEOUT_S: (runs.append(argv), real_run(argv, timeout))[1]
C.read_json = lambda p, *a, **k: ((snap_reads.append(p) if os.path.basename(p) == "snapshot.json" else None), real_read(p, *a, **k))[1]
REC = {"session_id": SID, "terminal": "t20", "turn": 4, "state": "idle", "owner_pid": 4242, "owner_comm": "sleep", "space": "spA"}
ON = {"instruct_block": True, "asks": {"handoff": "ledgr"}}
snapshot(ROWS)
for name, cfg, rec in (("asks.attention false", {"instruct_block": True, "asks": {"attention": False}}, REC),
                       ("the closing list in prose", {"instruct_block": True, "asks": {"handoff": "prose"}}, REC),
                       ("instruct_block false (prose)", {"instruct_block": False}, REC),
                       ("an off space", dict(ON, spaces={"disabled": ["spA"]}), REC),
                       ("ledgr_off on the record", ON, dict(REC, ledgr_off=True))):
    runs.clear(), snap_reads.clear()
    open(HOOK_LOG, "w").close()
    E.attention_stop("t20", SID, 4, cfg, rec, tool(NEW), 5000, time.monotonic())
    check(f"{name}: skipped why=off, no process started, snapshot.json not read", log_lines() == [f"t20 attention {SID} turn=4 skipped why=off"]
          and runs == [] and snap_reads == [], (log_lines(), runs, snap_reads))
runs.clear(), snap_reads.clear()
open(HOOK_LOG, "w").close()
snapshot([ROWS[1]])
E.attention_stop("t20", SID, 4, ON, REC, tool(dict(NEW, level="needed")), 5000, time.monotonic())
check("no blocking ask (a needed one): skipped why=none, no process started, one read of snapshot.json",
      log_lines() == [f"t20 attention {SID} turn=4 skipped why=none"] and runs == [] and len(snap_reads) == 1, (log_lines(), runs, snap_reads))
open(HOOK_LOG, "w").close()
snapshot(ROWS)
E.attention_stop("t20", SID, 4, ON, dict(REC, owner_pid=None), tool(), 5000, time.monotonic())
check("no agent pid recorded: skipped why=notty, no process", log_lines()[0].startswith(f"t20 attention {SID} turn=4 skipped why=notty")
      and runs == [], log_lines())
# The raise, end to end through the fake core and the stand-in device (its timings shortened).
real_raise = H.raise_blocked
H.raise_blocked = lambda *a, **k: real_raise(*a, **dict(k, wait_ms=600, recheck_ms=200, poll_ms=50))
json.dump(REC, open(os.path.join(DATA, "sessions", SID + ".json"), "w"))
open(HOOK_LOG, "w").close()
core(status=DONE)
E.attention_stop("t20", SID, 4, ON, REC, tool(NEW), 5000, time.monotonic())
want_msg = "ledgr: Send the supplier's price list (+2 more)"
rec = real_read(os.path.join(DATA, "sessions", SID + ".json"))
check("a blocking ask, the agent stopped: raised, the report's msg the oldest blocking ask (+2 more), one hook.log line",
      device_bytes() == blocked(want_msg) and log_lines() == [f"t20 attention {SID} turn=4 raised"], (device_bytes(), log_lines()))
check("...the session record gains attention {turn, at, msg}", isinstance(rec.get("attention"), dict) and rec["attention"]["turn"] == 4
      and rec["attention"]["msg"] == want_msg and isinstance(rec["attention"]["at"], int), rec.get("attention"))
check("...hc read the agent's terminal and ps found its device (bounded calls)", [a[1:] for a in runs if a[0] == HC][:1] == [["get", "t20", "--json"]]
      and any(a[0] == PS for a in runs), runs)
open(HOOK_LOG, "w").close()
core(status=DONE)
json.dump(dict(REC, turn=5, state="working"), open(os.path.join(DATA, "sessions", SID + ".json"), "w"))
E.attention_stop("t20", SID, 4, ON, REC, tool(NEW), 5000, time.monotonic())
check("a new prompt before the write (the record at turn 5, working): the guard says working, nothing written",
      device_bytes() == b"" and log_lines() == [f"t20 attention {SID} turn=4 skipped why=working"], log_lines())
open(HOOK_LOG, "w").close()
core(status={"state": "working", "app": "claude", "msg": ""})
json.dump(REC, open(os.path.join(DATA, "sessions", SID + ".json"), "w"))
E.attention_stop("t20", SID, 4, ON, REC, tool(NEW), 5000, time.monotonic())
check("the terminal working (a background task): skipped why=working", log_lines() == [f"t20 attention {SID} turn=4 skipped why=working"]
      and device_bytes() == b"", log_lines())
open(HOOK_LOG, "w").close()
E.attention_stop("t20", SID, 4, ON, REC, {"source": "tool", "asks": "not a list"}, 5000, time.monotonic())
check("a result whose asks are not a list: none of its own read, the snapshot's still counted, one line", len(log_lines()) == 1, log_lines())
H.raise_blocked = real_raise
# The clear (attention-clear.sh's part).
open(HOOK_LOG, "w").close()
core(status={"state": "blocked", "kind": "question", "app": "claude", "msg": want_msg})
json.dump(dict(REC, attention={"turn": 4, "at": 1, "msg": want_msg}), open(os.path.join(DATA, "sessions", SID + ".json"), "w"))
out = E.attention_clear(SID)
rec = real_read(os.path.join(DATA, "sessions", SID + ".json"))
check("the clear: idle written, the field dropped, hook.log says cleared", out["cleared"] and "attention" not in rec
      and device_bytes() == OSC + b"state=idle:app=claude" + ST and log_lines() == [f"t20 attention {SID} cleared"], (out, log_lines()))
open(HOOK_LOG, "w").close()
out = E.attention_clear(SID)
check("...again, with no field: clear skipped why=none, nothing written", out["why"] == "none" and log_lines() == [f"t20 attention {SID} clear skipped why=none"])
open(HOOK_LOG, "w").close()
core(status={"state": "blocked", "kind": "permission", "app": "claude", "msg": "Allow Bash?"})
json.dump(dict(REC, attention={"turn": 4, "at": 1, "msg": want_msg}), open(os.path.join(DATA, "sessions", SID + ".json"), "w"))
out = E.attention_clear(SID)
rec = real_read(os.path.join(DATA, "sessions", SID + ".json"))
check("the agent's own prompt showing: clear skipped why=other, the field kept, nothing written", out["why"] == "other" and "attention" in rec
      and device_bytes() == b"" and log_lines() == [f"t20 attention {SID} clear skipped why=other"], (out, log_lines()))
for bad_sid in ("../x", "", None, "a/b", "x\n"):
    check(f"a session id {bad_sid!r} that is not one: why=bad", E.attention_clear(bad_sid)["why"] == "bad")
H._run, C.read_json = real_run, real_read

check("no bytecode in the mod folder", not [os.path.join(dp, n) for dp, ds, fs in os.walk(BIN) for n in ds + fs
                                            if n == "__pycache__" or n.endswith(".pyc")])
print(f"\nattention: {PASS} passed, {FAIL} failed" + ("" if FAIL else "  OK"))
if not FAIL:
    shutil.rmtree(ROOT, ignore_errors=True)
sys.exit(1 if FAIL else 0)
