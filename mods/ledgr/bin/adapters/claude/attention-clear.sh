#!/bin/bash
# ledgr Claude Code adapter: takes back Herdr's attention signal for one session (docs/design/Asks.md 20.5).
#   attention-clear.sh <session id>
# The writer (writer.js) runs it, once, when an event it applies leaves a session that had an open, counted, blocking
# ask with none and no prompt came (Done, Not needed or Defer in the panel). It reads the session record's `attention`
# (the report a Stop raised), `owner_pid`, `owner_comm` and `terminal`, and calls lib/herdr_attention.clear_blocked,
# which writes `state=idle` only while the terminal still shows exactly that report; when it cleared, the field is
# dropped. One hook.log line, one JSON line on stdout. Always exits 0. Not a hook: it needs no HC_TERMINAL_ID.
case "$0" in */*) . "${0%/*}/_env.sh" ;; *) . ./_env.sh ;; esac || exit 0
[ -x "$PY" ] || exit 0
mkdir -p "$D/log" 2>/dev/null
export LEDGR_INNER=1
"${PYRUN[@]}" "$HERE/claude_extract.py" --attention-clear "${1:-}" </dev/null 2>>"$D/log/hook.err"
exit 0
