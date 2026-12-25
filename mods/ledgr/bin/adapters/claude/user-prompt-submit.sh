#!/bin/bash
# ledgr Claude Code adapter: UserPromptSubmit hook. Turn +1 (not for local slash commands, and once
# per prompt_id), state working, prompt event with refs; a staged confluence, answer sheet or pins message landing
# emits its event. Prints nothing, except the mode's ledgr-asks instruction once after asks.handoff
# changed (asks-instruction-off.txt on a switch to prose), then the note naming the session's
# unconfirmed asks (asks-note-unconfirmed.txt; instruct_reinject) once after a turn whose model call
# found any, and once at the session's first real prompt; never in prose. In a disabled space (config spaces.disabled, the
# terminal's herdr.space from one `hc get`): no event, no landing; asks-instruction-space-off.txt once
# when the space was turned off, the mode's wording once when it is on again.
# Away (docs/design/Asks.md 21): a prompt that is exactly "/ledgr away", "/ledgr here", "/ledgr" or "/ledgr status" (or
# the three without the slash) is a command to ledgr: no turn, no event; the hook's only output is Claude Code's block
# form, {"decision": "block", "reason": ...}, which passes through here on stdout with exit 0. Once after away turned on
# or off, a real prompt prints lib/asks-away-on.txt or -off.txt.
# Always exits 0. Does nothing unless HC_TERMINAL_ID (or LEDGR_TERMINAL) is set, or when LEDGR_INNER is set.
case "$0" in */*) . "${0%/*}/_env.sh" ;; *) . ./_env.sh ;; esac || exit 0
ledgr_active || exit 0
"${PYRUN[@]}" "$HERE/claude_hook.py" UserPromptSubmit "$@" 2>>"$D/log/hook.err"
exit 0
