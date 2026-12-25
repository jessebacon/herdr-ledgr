# ledgr adapters

An adapter connects one agent engine to ledgr. The agent declaring its own asks, with the MCP
server's `declare_asks` tool (`bin/mcp/`) or else in a fenced `ledgr-asks` block at the end of a
reply, is the primary channel and the ledger; the model extractor is the fallback for a reply with
neither, and only proposes: what it finds is kept `unconfirmed`, never counted, until the agent
declares it or the person promotes it (2026-12-07, `docs/design/Asks.md`). So an adapter's main job is
to get the ledgr-asks instruction into the engine's context and to report its turns. Everything else in
ledgr is agent-neutral.

## The contract: eight capabilities

Each adapter folder holds an `adapter.json` that names its mechanism for each capability, or `false`.
The panel reads it to say, per agent, how asks arrive: **declares asks**, **extractor only** or
**no asks**.

| Capability | What ledgr needs | Claude Code (the reference, `claude/`) |
|---|---|---|
| `identity` | Herdr terminal to session id, transcript, cwd, turn number; optionally the agent's config folder and profile (`config_dir`, `profile`: the panel shows "claude · work") | `session-start.sh` and `user-prompt-submit.sh` hooks, which inherit `HC_TERMINAL_ID`; `lib/ledgr_map.py` writes `terminals/<t>.json` and `sessions/<sid>.json`; profile from `CLAUDE_CONFIG_DIR` (else the transcript path): `~/.claude` is "default", `~/.claude-work` is "work" |
| `turn_signal` | the moment a turn ends | `stop.sh` (Stop hook): part A at once, then the detached extractor |
| `instruction` | the ledgr-asks instruction (`lib/asks-instruction-ledgr.txt` or `-both.txt`, by `asks.handoff`; none in `prose`) in the model's context. Its preferred partner is the MCP server (`bin/mcp/`): an engine that can call tools declares with `declare_asks` and ends with the pointer line it returns; the block is the fallback. With it, since 2026-12-10, the list-back: the session's still open asks, printed into the context at a prompt and at a session start that continues a session, so the agent can withdraw one its own work made moot | SessionStart hook stdout (startup, resume, clear, compact), plus a short note at a real prompt (UserPromptSubmit) naming the session's unconfirmed asks: once after a turn (or a `--retry`) whose reply the extractor's model found asks in, and once at the session's first real prompt, each waiting while `snapshot.json` cannot be read or, for the mark, is older than it (`instruct_reinject`; `lib/asks-note-unconfirmed.txt`, `claude_hook.note_pre`, `ledgr_extract.note_read` and `note_text`; none in `prose`). With `extract.belowThreshold` `"drop"` at threshold `blocking`, `lib/asks-instruction-blocking-only.txt` after the instruction, and at a prompt when that changes. The whole instruction is not printed again there. And the list-back (`docs/design/Asks.md` 18): the session's still open asks of earlier turns, at a real prompt at most once in five turns (counted from the record's `listback_turn` and the session's newest ledgr tool call), after the candidates' note and from the same read of `snapshot.json`, and at a SessionStart with source `compact` or `resume`, the session going on (`lib/asks-note-open.txt`; `claude_hook.listback_prompt`, `listback_start`; none in `prose`, an off space or with `asks.listBack` false) |
| `turn_text` | the turn's last assistant message, where the block is read; when it can, the whole turn's assistant text for `turns/<sid>/<turn>.md` (`fields` `turn_text`, `turn_blocks`, `turn_source` to `lib/ledgr_map.handle`; else the last message is saved, with `turn_lagged` when the whole turn may still come: the adapter's own Stop part B re-reads it and calls `ledgr_map.rewrite_turn`) | Stop hook `last_assistant_message`; the whole turn and the record uuid from the transcript JSONL (`last_assistant.py` `whole_turn`, `find`) |
| `fork`, `resume` (optional) | Branch and Resume session | `claude --resume <sid> --fork-session`, `claude --resume <sid>` |
| `hand_back` (optional) | with `extract.mode` `"agent"` (`docs/design/Asks.md` 19): at a turn's end whose reply declared nothing (no ledgr tool call marked the turn, no ledgr-asks block at all) but reads like a request (`lib/ledgr_handback.looks_like_ask`), the turn goes back to the agent once with `lib/asks-handback.txt` (or `extract.handbackText`) to declare it or say it is none; then nothing of that turn is recorded until the Stop after the continuation, an ordinary one | Stop hook stdout, `{"hookSpecificOutput": {"hookEventName": "Stop", "additionalContext": …}}` (Claude Code 2.1.163 or newer), never with `stop_hook_active`, never twice in a turn (the session record's `handback`); `claude_hook.handback` |
| `attention` (optional) | a session with an open, counted, blocking ask shows in Herdr as an agent that needs the person (`docs/design/Asks.md` 20): the tab, the space, the attention sound and Herdr mobile's cue, where no mod is drawn. Herdr's own mechanic: the agent's status report, OSC 7501, written into the terminal's output with `state=blocked:kind=question` and the ask as `msg`, only once the agent reported it had stopped; taken back by the agent's next report or, when the ask closed with no prompt, by `state=idle` | Stop part B (`claude_extract.attention_stop`, after the turn's `asks` event): `lib/herdr_attention.raise_blocked` into the device of the session record's `owner_pid` (`ps -o tty=`), after `hc get <t> --json` shows `done` or `idle`; the record's `attention`, dropped at the next real prompt; `attention-clear.sh <sid>`, run by the writer (`herdr_attention.clear_blocked`); `asks.attention` false turns it off |
| `away` (optional) | the user away from the desktop (`docs/design/Asks.md` 21), following the terminals from Herdr mobile with no mod drawn: a switch the person flips from the agent's own prompt (`ledgr-data/away.json`, `ledgr_config.away` and `set_away`), the session told once (`lib/asks-away-on.txt`, `-off.txt`), and the answer to a blocking ask the agent put through its own question prompt (`declare_asks`' `ask_now`, kept in the turn file) recorded as a landed answer | UserPromptSubmit: a prompt that is exactly `/ledgr away`, `/ledgr here`, `/ledgr` or `/ledgr status` (or the three without the slash) is answered with `{"decision": "block", "reason": …}` and never reaches the agent (`claude_hook.command`); the on and off texts at the next real prompt and the on text at SessionStart (the record's `away_told`). PostToolUse with the matcher `AskUserQuestion` (`post-tool.sh`, `claude_hook.post_tool`): `answers_landed` with `source: "question"` for each answered question of the turn's `ask_now` |

Without `turn_text` the block cannot be read: the session gets the parked-questions lane only.
Without `instruction` but with `turn_text`, the extractor is the only channel, and everything it finds
waits unconfirmed for the person's Promote or Done, or lapses when the next turn ends.
Without `hand_back` (an agent whose hooks cannot continue a turn), `extract.mode` has `block-first` and
`block-only` only: `agent` would leave every reply that declared nothing unread.
Without `attention`, a blocking ask shows only in ledgr's own panel and chip.
Without `away`, the person away from the desktop sees no ask at all; with the switch but no question tool,
the on text has the agent write the blocking asks in its reply (`ask_now` and `ask_in_reply` are agent-neutral).

## Agent-neutral, never per adapter

- The spool contract: `lib/ledgr_spool.py` builds every event; the writer applies them.
- The MCP server (`bin/mcp/ledgr_mcp.py`, any MCP client): every tool call marks the turn
  (`ledgr-data/mcp/<session>/<turn>.json`), and a marked turn is never extracted. `declare_asks`
  writes an `asks` event with `source: "tool"` mid-turn; a second call in the same turn adds to the
  first (the turn file is the union of its declarations), and the turn's Stop re-emits each entry not
  yet settled, once, with its quotes checked against the whole turn's text and the message uuid
  (`lib/ledgr_extract.tool_declaration`, `tool_asks`; the adapter marks them settled with
  `settle_declared` after it spools the event). `resolve_asks` closes asks the user's message
  answered or dropped (one `act` event each, `actor: "agent"`) and answers per handle; both
  instruction wordings tell the agent to call it before declaring anything new. An adapter's only
  part is giving `extract()` the turn and, when it can, the turn's full assistant text, and calling
  `settle_declared` with the result's `settle` once the event is spooled.
- The block grammar and the levels: `lib/parse_block.py`, `lib/ledgr_asks.py` (blocking, needed,
  optional; `extract.threshold` applies to declared asks; the extractor's forced output allows
  blocking and needed only, kept as an unconfirmed candidate's `levelHint`, never a level).
- The note naming unconfirmed asks: `lib/asks-note-unconfirmed.txt` filled by
  `lib/ledgr_extract.note_text` from one read of `snapshot.json` (`note_read`: readable or not, its
  `updatedAt`, the session's candidates); the mark is `lib/ledgr_map.mark_unconfirmed`, `mark_of` and
  `take_unconfirmed` (`unconfirmed_pending: {"turn", "at"}` on the session record, the time it was made;
  taken with `upto` the snapshot's `updatedAt`, so only a snapshot at least as new as the mark takes it).
  An adapter's part (9604d73): when the note is due, read the snapshot before it spools the real
  prompt's event and pass `fields["notes"]` (true when the session names candidates at a prompt) and
  `fields["noted"]` (every candidate handle it read) to `ledgr_map.handle`, which put them on the
  `prompt` event, so the store lapses only a candidate a note has named; then print the note into the
  engine's context and take the mark.
- The list-back (2026-12-10, `docs/design/Asks.md` 18): which asks are still open (the session's open, counted asks
  of earlier turns, the oldest 8: `lib/ledgr_extract.still_open_rows`, `still_open_of`), their lines
  (`still_open_lines`, shared with the MCP server's `still_open`), the note's read and text (`listback_read`,
  `listback_text`, `lib/asks-note-open.txt`) and the switch (`ledgr_config.list_back`). An adapter's part: when it is
  due (no showing and no ledgr tool call in the last 5 turns: `claude_hook.listback_due`, `last_tool_turn`), print the
  note into the engine's context at a real prompt and at a session start that continues a session (a compaction or a
  resume), and record the turn it read at (`listback_turn` on the session record), rows or none.
- The ask's `summary` (2026-11-23): what the user must do, precisely, readable without the reply
  (`ledgr_asks.summary_of`: markdown, line breaks kept, at most 1,000 characters). Required on
  `declare_asks` (a call with an item without one is refused whole), an optional last bullet field
  `summary: …` (the rest of the line) or JSON key in a block, and written by the extractor for every
  ask it finds. Both instruction wordings ask for it, with the rule that ledgr is there to cut the back
  and forth and clear blockers, never to hand work to the user; an adapter carries the wording as it is.
- The extractor and its providers: `lib/ledgr_extract.py`, `providers/`. With `extract.mode` `"agent"`
  (`ledgr_config.turn_end`) it calls no model and no audit: a reply that declared nothing settles as `skip`,
  gate `agent`.
- The hand-back's text test and wording: `lib/ledgr_handback.py` (pure: `looks_like_ask`, `has_block`, `fill`),
  `lib/asks-handback.txt` and `ledgr_config.handback_text` (the person's `extract.handbackText`). An adapter's part
  is only the mechanism that continues a turn, its guards against a loop, and recording nothing of a turn it
  handed back.
- Herdr's attention signal: `lib/herdr_attention.py`, the standard library only and no import from ledgr, so any mod or script can use it (`show`, `raise`, `clear` on its command line). `report(fields)` is the one place the OSC 7501 sequence is built (fixed words, a number and base64, nothing else) and `write_report(device, fields)` the one place a terminal device is opened (a character device named `/dev/ttys<n>` or `/dev/pts/<n>`, never a link, never created). An adapter's part is the agent's pid (whose terminal device the report goes to), the moment its turn ended, and the wait for the agent's own last report before writing (`raise_blocked` with `settle`).
- The landing markers: `lib/ledgr_landing.py` (`ledgr confluence …`, `ledgr answers …`, `ledgr pins
  <session id> <item id>`); `detect_all` finds every message in a prompt (two answer sheets pasted
  together land as two events; a pins message and an answer sheet, two). A pins message quotes its
  pinned passages with `> `, so a marker inside one never lands, and the prompt event's refs leave
  those lines out (`lib/ledgr_map.prompt_refs`), as they leave out an answer sheet's lines (an `[A7]`
  inside an answer is not a ref; `ledgr_landing.sheet_lines`). An adapter's part is the paste wrapper
  syntax (passed to `detect_all` and, as `fields["paste_wrapper"]`, to the ref scan) and emitting the
  event per hit (`pins_asked` for a pins message).
- Disabled spaces (config `spaces.disabled`): `lib/ledgr_map.py` `herdr_space()` reads the terminal's
  `herdr.space` label with one `hc get $HC_TERMINAL_ID --json` (300 ms limit; a failed lookup keeps the
  recorded space) and `space_off()` compares it. An adapter passes `fields["space"]` at its start and
  prompt events and `fields["quiet"]` when the session is off, so `handle()` writes the map (with
  `space`) but no spool event; it prints `lib/asks-instruction-space-off.txt` once on an on-to-off
  change, its mode's wording on off-to-on (recorded as `ledgr_off` with `set_fields()`), skips landing
  while off, and starts no extraction for a turn that began off or whose space is off now.
- The store, the writer, the panel, the chip.

## Sketches (not built)

- **Codex.** Instruction: append it to the project's `AGENTS.md` or a system-prompt file Codex reads
  at start (a file, so no per-turn reminder unless its notify hook can print into context). Turns: the
  `notify` hook (`agent-turn-complete`) as `turn_signal`; identity from the hook's session id plus
  `HC_TERMINAL_ID`. Text: the session JSONL under `~/.codex/sessions/`.
- **Gemini CLI.** Instruction: `GEMINI.md` context file, or a SessionStart-style hook if its hooks
  print into context. Turns and identity: its hooks, mapped like Claude's. Text: the hook payload or
  its session log.
- **Generic.** `ledgr-run <cmd>`: a wrapper that records terminal to process for identity and uses
  Herdr's working-to-idle agent status as `turn_signal`. Instruction: whatever file the engine reads
  (`AGENTS.md`, a rules file). Text: at best `hc read <t>` at idle, which has no reliable message
  boundary, so the generic adapter is block-only (a declared block is parsed, the extractor is never
  called). With no text at all: parked questions only, like today's synthetic `herdr:<t>` sessions,
  which the panel shows as "no asks".
