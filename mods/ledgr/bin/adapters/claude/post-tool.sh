#!/bin/bash
# ledgr Claude Code adapter: PostToolUse hook, registered with the matcher AskUserQuestion (docs/design/Asks.md 21.4).
# While the user is away, declare_asks hands the agent its blocking asks shaped for its question prompt (ask_now) and
# keeps them in the turn file; when the agent's AskUserQuestion call comes back with the person's answers, this hook
# spools each answer to one of those questions as an answers_landed event (source "question"), the way a landed answer
# sheet does, so the ask shows answered. A subagent's call, an off space, a dismissed dialog or a question that is not
# one of the turn's: nothing. Prints nothing (its stdout is discarded); never blocks the tool.
# Always exits 0. Does nothing unless HC_TERMINAL_ID (or LEDGR_TERMINAL) is set, or when LEDGR_INNER is set.
case "$0" in */*) . "${0%/*}/_env.sh" ;; *) . ./_env.sh ;; esac || exit 0
ledgr_active || exit 0
"${PYRUN[@]}" "$HERE/claude_hook.py" PostToolUse "$@" >/dev/null 2>>"$D/log/hook.err"
exit 0
