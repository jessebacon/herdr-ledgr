#!/usr/bin/env python3
"""The regression corpus's Python half (docs/design/Asks.md 10.1; tests/test_corpus.mjs runs it, one request per
run, as python3 -I -B). It reads one JSON request on stdin and prints one JSON answer as its last stdout line.
LEDGR_DATA must name the runner's scratch ledgr-data (it refuses to run without one), HC_TERMINAL_ID the case's
terminal; the Keychain is never read (providers.call is replaced).

  {"mode": "reply", "sid", "terminal", "now", "message", "extractor", "uuid"}
      A Stop, as the Claude Code adapter makes one: part A's turn files (ledgr_map.write_turn: the final message
      alone, the fallback a lagged transcript leaves) and its `pending` event, then part B itself,
      claude_extract.hook_mode (ledgr_extract.extract() and the `stop` and `asks` events, and whatever else that
      adapter does at a Stop), with two things replaced: providers.call returns {"asks": extractor} (null: none)
      and records each call; the transcript lookup returns `uuid` at once (no transcript, no wait). The session's
      turn and prompt are the hooks' record's (sessions/<sid>.json, written by the runner at each prompt).
      -> {"ok", "called", "requests", "now"}
  {"mode": "note", "sid", "now"}
      -> {"ok": true, "text": ledgr_extract.unconfirmed_note(sid)}, or {"ok": false, "error"} when this build has none.

ledgr_core.now_ms is the runner's clock: `now`, then one millisecond more at each call, so the spool's names
keep the runner's order. "now" in the answer is the last millisecond used.
"""
import itertools
import json
import os
import sys
import threading

HERE = os.path.dirname(os.path.abspath(__file__))
BIN = os.path.dirname(HERE)
sys.path[:0] = [os.path.join(BIN, "lib"), BIN, os.path.join(BIN, "adapters", "claude")]


def answer(obj):
    sys.stdout.write("\n" + json.dumps(obj, ensure_ascii=False) + "\n")
    sys.stdout.flush()


def main():
    req = json.loads(sys.stdin.read() or "{}")
    data = os.environ.get("LEDGR_DATA") or ""
    if not data or not os.path.isdir(data) or not os.path.isfile(os.path.join(data, "config.json")):
        answer({"ok": False, "error": "LEDGR_DATA does not name the runner's scratch ledgr-data", "now": req.get("now")})
        return 1
    import ledgr_core as C
    counter, last, lock = itertools.count(int(req.get("now") or 0) + 1), [int(req.get("now") or 0)], threading.Lock()

    def now_ms():
        with lock:
            v = next(counter)
            last[0] = max(last[0], v)
            return v
    C.now_ms = now_ms
    sid = req.get("sid")

    if req.get("mode") == "note":
        import ledgr_extract as X
        fn = getattr(X, "unconfirmed_note", None)
        if not callable(fn):
            answer({"ok": False, "error": "ledgr_extract has no unconfirmed_note (this build names no unconfirmed item)", "now": last[0]})
            return 0
        try:
            text = fn(sid)
        except Exception as ex:  # noqa: BLE001
            answer({"ok": False, "error": f"unconfirmed_note raised {ex!r}"[:400], "now": last[0]})
            return 0
        answer({"ok": True, "text": text if isinstance(text, str) else "", "now": last[0]})
        return 0

    import providers
    calls = []
    scripted = req.get("extractor")

    def fake_call(*args, **kwargs):
        user_text = args[2] if len(args) > 2 else kwargs.get("user_text")
        calls.append(user_text if isinstance(user_text, str) else "")
        asks = scripted if isinstance(scripted, list) else []
        body = {"asks": asks}
        return {"ok": True, "text": json.dumps(body), "data": body, "usage": None, "model": "corpus-scripted",
                "request_id": None, "error": None, "provider": "corpus"}
    providers.call = fake_call

    import last_assistant
    last_assistant.find = lambda transcript, msg, *a, **k: {"uuid": req.get("uuid"), "api_id": None}
    last_assistant.whole_turn = lambda *a, **k: {"consistent": False, "source": "none", "text": "", "blocks": [],
                                                 "prompt_id": None}

    import ledgr_map as M
    import ledgr_spool as S
    import claude_extract as E

    t = req.get("terminal") or C.terminal_id()
    rec = C.read_json(C.path("sessions", sid + ".json"), {}) or {}
    turn = int(rec.get("turn") or 0)
    msg = req.get("message") or ""
    # Part A (claude_hook.py Stop through ledgr_map.handle): the turn text, then `pending` at once.
    M.write_turn(sid, turn, msg)
    S.pending(t, sid, turn=turn, passage_hash=C.passage_hash(msg))
    # Part B, the adapter's own code.
    inp = C.path("tmp", f".corpus-stop.{os.getpid()}.json")
    C.write_json(inp, {"session_id": sid, "transcript_path": None, "last_assistant_message": msg,
                       "hook_event_name": "Stop", "cwd": rec.get("cwd")})
    try:
        E.hook_mode(inp)
    except Exception as ex:  # noqa: BLE001
        import traceback
        answer({"ok": False, "error": f"claude_extract.hook_mode raised {ex!r}: {traceback.format_exc()[-600:]}",
                "called": len(calls), "now": last[0]})
        return 0
    answer({"ok": True, "called": len(calls), "requests": [c[-1500:] for c in calls], "now": last[0]})
    return 0


if __name__ == "__main__":
    sys.exit(main())
