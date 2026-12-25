# ledgr hooks half: build notes (2026-11-05)

The Claude Code hooks, the identity map, the spool writer and the agent-ask extractor for the ledgr mod. The panel, capture box and chip (the `.js` files in `mods/ledgr/`) are the mod half and are documented in `BUILD-NOTES-mod.md`. The design is `~/Repos/ledgr/docs/design/Herdr ledger mod design.md` (the spec); section 11 of the spec lists where this build departs from it.

Standard library Python 3 (`/opt/homebrew/bin/python3`), system `/usr/bin/curl` and `/usr/bin/security`, bash 3.2. No Node and no pip packages. Every entry script sets `PATH` itself, so the hooks work from Herdr's GUI login-shell PATH. Python bytecode is cached in `ledgr-data/.pycache`, never in the mod folder, because a save under `mods/` reloads every copy of the mod.

## Layout: core plus adapters

```
bin/
  lib/                      agent-agnostic core; no Claude-specific imports
    ledgr_core.py           paths, ids, atomic write (temp + rename), flock, log, passage hash, Keychain read, detached spawn
    ledgr_config.py         config.json defaults and loader (missing: created; invalid: left alone, defaults used)
    ledgr_spool.py          the spool-event writer and one builder per event type; the event contract is its docstring.
                            Importable on its own (only ledgr_core); the MCP server (bin/mcp/, 2026-11-06) uses it
    ledgr_map.py            session record + identity map writer for the four lifecycle events; owner-pid guard
    ledgr_asks.py           the one ask validator, shared by the block parser and every provider
    ledgr_landing.py        Phase 3: is a submitted prompt a staged confluence or answer sheet (marker line)?
    asks.schema.json        the ask JSON schema (sent to providers; never trusted without ledgr_asks.validate)
    parse_block.py          the ledgr-asks fenced-block parser (also a CLI: parse_block.py < message)
    ledgr_extract.py        the extraction pipeline: block, provider, validate
    extract-system.txt      the extraction system prompt
    asks-instruction.txt    the opt-in SessionStart instruction (printed only when instruct_block is true);
                            since 2026-11-06 asks-instruction-ledgr.txt, -both.txt, -off.txt, on by default
                            ("Who owns the closing list" below); -space-off.txt since 2026-11-07
                            ("Off per space" below)
  providers/                extraction providers, one signature: complete(system, user_text, schema, opts) -> result
    __init__.py             dispatch on config.extract.provider; key lookup; "no credential" result
    _http.py                result shape; curl POST with the key in a curl config on stdin, body in a 0600 temp file
    anthropic.py            Messages API, claude-haiku-5-5, structured output, thinking disabled, effort low
    openai_compatible.py    {base_url}/chat/completions with response_format json_schema (Ollama, OpenRouter, xAI)
    cli.py                  claude -p on the subscription (untested end to end, see below)
  adapters/claude/          the Claude Code adapter
    _env.sh                 shared preamble: PATH, guards (LEDGR_INNER, terminal id), owner-pid lookup
    session-start.sh        registered: SessionStart
    user-prompt-submit.sh   registered: UserPromptSubmit
    stop.sh                 registered: Stop. Part A sync; part B (extraction) detached
    session-end.sh          optional SessionEnd entry, not registered
    extract.sh              extractor CLI: --dry-run (fixtures), --retry <sid> <turn> (the panel's Retry button)
    claude_hook.py          Claude hook JSON -> lib/ledgr_map; subagent filter; local slash commands; session-name fallback
    claude_extract.py       Stop part B: uuid lookup -> stop event, extraction -> asks event
    last_assistant.py       transcript uuid lookup (spec 4.2); also a CLI. Since 2026-11-10 also the whole turn's
                            text for the turn file (whole_turn, "Whole-turn text" below)
  tests/                    see "Tests"
../fixtures/extract/        spec 9.4 extraction fixtures (*.md) with expectations (*.json); long.md is generated
```

`~/.claude/settings.json` registers the three entry scripts (shell form, `timeout: 5`, matcher `*`, appended after the existing hooks). Backup of the previous file: `~/.local/state/ledgr/backup-20261105/settings.json`.

## Runtime behaviour

- Each hook runs only when `HC_TERMINAL_ID` (or the `LEDGR_TERMINAL` override, for terminals outside Herdr) is set, and exits 0 at once when `LEDGR_INNER` is set. A running hook exports `LEDGR_INNER=1`, so everything it starts (the Python core, the extractor, `curl`, `security`, a `claude -p` provider run) carries it.
- Main conversation only: stdin with an `agent_id` (a subagent or teammate), or a `hook_event_name` other than the entry's own (such as `SubagentStop`), is ignored.
- Owner guard: the map entry records the pid and command name of the agent process (the first non-shell ancestor of the hook). An event for the same terminal with a different session id, from a different pid, while the recorded owner is alive and still the same program, is ignored. `/clear` and `/resume` in the same process are accepted.
- Writes are temp file + rename. The session record is idempotent per event (a repeated `prompt_id` does not count a second turn); a per-session `flock` serialises the turn counter and fails open after 3 s.
- Stdout is empty for every hook, except SessionStart when `config.instruct_block` is true (default false at this build; true since 2026-11-06, with the wording chosen by `asks.handoff` and the UserPromptSubmit reminders described below).
- Per turn the spool gets `pending` (at once, from Stop part A), then `stop` carrying the message uuid once the transcript lookup finishes (retries at 0, 1, 2 and 4 s), then `asks`. There is no `settle` event.
- Extraction: only a valid, non-empty `ledgr-asks` block skips the model; an empty or invalid block falls through to it. Every ask carries a `level` (blocking, needed, optional; see "Severity" below); the extractor returns asks of every level, and the mod decides which count (`extract.threshold`). The prompt lists the session's open and recently dismissed asks (from the mod's `snapshot.json`); a re-raised ask comes back with `repeat_of`.
- Every ask carries `hash` (sha1 of the whitespace-collapsed quote, else text, first 12 hex chars, the same rule as `store.js` `passageHash`), `origin`, `repeat_of` (the Request id `rq_...`) and `repeat_of_handle` (`A5`). Events carry the turn's `passage_hash`; `message_uuid` is optional.
- No key: when a model call is needed, `asks` has `source: "error"`, `error: "no credential"` and `error_detail` naming the missing Keychain item. A valid non-empty block is still processed.

Config (`ledgr-data/config.json`, created by the first hook run):

```json
{ "v": 1, "instruct_block": false,
  "extract": { "mode": "block-first", "provider": "anthropic", "model": "claude-haiku-5-5", "base_url": null,
               "audit_rate": 0, "cli_fallback": false, "max_chars": 60000, "timeout_s": 20,
               "threshold": "needed" },
  "surface": { "openPanelOnAsks": false }, "btw": { "autoSend": false }, "nav": { "autoSearch": false },
  "branch": { "maxDepth": 2 }, "ui": { "foldAsksWhileWorking": false, "animations": true },
  "retention_days": 14 }
```

(The defaults at this build. Since 2026-11-06: `instruct_block` true, `instruct_reinject` true, `asks.handoff` "ledgr"; `lib/ledgr_config.py` is authoritative.)

Providers: `anthropic` (key: Keychain service `ledgr`, account `anthropic`, or `LEDGR_ANTHROPIC_KEY`); `openai-compatible` (set `extract.base_url` and `extract.model`; key optional, account `openai-compatible` or `LEDGR_OPENAI_COMPATIBLE_KEY`); `cli` (`claude -p`, no key). `cli_fallback: true` uses `cli` when the anthropic key is missing.

## Tests

```sh
cd ~/.config/herdr-app/mods/ledgr/bin
bash tests/run-all.sh                                         # everything offline (no API call, no Keychain read)
/opt/homebrew/bin/python3 -I -B tests/test_parse_block.py     # block parser, 22 checks
/opt/homebrew/bin/python3 -I -B tests/test_last_assistant.py  # uuid lookup and the whole turn's text (one on a real transcript)
/opt/homebrew/bin/python3 -I -B tests/run-extract-fixtures.py # spec 9.4 fixtures, offline expectations
bash tests/test-hooks.sh                                      # spec 9.2 extended, 46 checks, hook timing
/opt/homebrew/bin/python3 -I -B tests/run-extract-fixtures.py --live tasklist   # one real Haiku call
```

Offline runs point `LEDGR_KEYCHAIN_SERVICE` at a service that does not exist, so they never read the real key. `--live` reads the real key and prints latency, tokens and cost per fixture.

## Manual steps for Jesse

(Steps 1 and 2 were done on 2026-11-05: model extraction works from 15:01, and the live fixture runs are under "Severity".)

1. Fix the Keychain item. It was saved with account `anthripic`; the hooks read account `anthropic`, so every model call currently ends in "no credential". In Terminal:
   ```sh
   security delete-generic-password -s ledgr -a anthripic
   security add-generic-password -s ledgr -a anthropic -w     # paste the key at the prompt
   ```
   An item created with `security add-generic-password` trusts `/usr/bin/security`, so the hooks read it without a prompt. An item made in Keychain Access prompts on the first read: choose "Always Allow".
2. Run the live check once: `python3 -I -B tests/run-extract-fixtures.py --live tasklist` (from `bin/`).
3. Nothing to restart: running sessions picked up the new entries at once (2026-11-05: terminals t1g, t2 and t3 were mapped within minutes, and every live extraction so far ended in "no credential").
4. Optional: register `adapters/claude/session-end.sh` for `SessionEnd` (timeout 2) to mark sessions `ended`.

## Notes for the mod half (contract changes since the spec)

- `pending` is new; `stop` now comes from Stop part B (up to about 4 s after `pending`) and carries `message_uuid` and `api_message_id`; `settle` is gone.
- Per ask: `repeat_of` (Request id) and `repeat_of_handle` replace `same_as`; `queue_kind` is gone; `hash` and `origin` are set by the hooks.
- The extractor reads `snapshot.json` items with `direction`, `anchor.sessionId`, `handle`, `text`, `status`, `id`, and `resolvedAt` or `updatedAt`; dismissed items count as "recently dismissed" for 7 days, so the snapshot should include dismissed items from at least that long.
- Map entries add `owner_pid`, `owner_comm`, `last_passage_hash`, `last_assistant_uuid`.
- `config.js` defaults differ from the hooks' (`instruct_block`, `cli_fallback`, `things`, and no `provider`); `config.json` is now written by the hooks, so the merged result follows the hooks.

## Phase 2 additions (2026-11-05)

- `lib/ledgr_map.py`: SessionStart with source `fork` in a process carrying `LEDGR_PARENT` (and
  optionally `LEDGR_BRANCH`) records `parent_session_id`, `branch_id`, `parent_item`, `anchor_turn`,
  `fork_turn`, `depth` in the session record and the map entry and emits `branch_started` (1 ms after
  `session_start`). Once per session, and only for the planned child id when one is given. Source
  `compact` appends `{turn, at}` to `compactions` (last 10) and emits `compacted`. `branch_env()` parses
  the two variables (format in `lib/ledgr_spool.py`'s docstring).
- `lib/ledgr_spool.py`: builders `branch_started`, `compacted`; the docstring lists them and the
  mod-written `branch` and `forget` events.
- Tests: `tests/test-hooks.sh` adds 13 checks (59 in all); `tests/test-store.sh` runs the mod's store
  and branch engine under Node (`tests/test_store.mjs`, 162 checks); `run-all.sh` runs both, with
  `pipefail` so a failing test fails the run.
- Confirmed live: a real `/compact` fires SessionStart `source: "compact"` with the same session id; a
  branch launched by the mod fires SessionStart `source: "fork"` with `LEDGR_PARENT` in the hook's
  environment. Details: `BUILD-NOTES-phase2.md`.

## Phase 3 additions (2026-11-05)

- `lib/ledgr_landing.py` (new, pure, agent-agnostic): `detect(prompt, wrapper)` finds a marker line as
  the first non-empty line of any pasted block (`wrapper` = the agent's opening and closing line
  regexes; blocks opening inside a typed code fence, or starting with a fence, do not count) or,
  unwrapped, as the prompt's first non-empty line or its second after one lead-in line (at most 200
  characters). `ledgr confluence <br_id> <rq_id>` gives `{kind: "confluence", branch_id, item_id, conclusion_head}`
  (the first line after `Conclusion:`); `ledgr answers <session id>` followed by `A<n>: text` lines gives
  `{kind: "answers", for_session, handles, answers}` (a line that is not `A<n>:` continues the previous
  answer; a marker with no answer lines is not a sheet; answers are read only inside the marker's
  block). Anything else, including a marker after text on its line, after two lines of prose, inside
  a code fence, a different case, a double space or a trailing word, returns None. Fast path: neither
  `"ledgr confluence "` nor `"ledgr answers "` in the prompt, no parsing.
- `adapters/claude/claude_hook.py`: after `ledgr_map.handle` writes the turn's `prompt` event, a
  non-local UserPromptSubmit calls `landing()`: it passes Claude Code's `<pasted_content id="…">` /
  `</pasted_content id="…">` lines to `detect` as the wrapper (hooks.md, "UserPromptSubmit input";
  confirmed live: a pasted confluence arrives as `\n\n<pasted_content id="c9c5">\nledgr confluence …`),
  so a lead-in the person typed before pasting does not hide the marker, and
  emits `confluence_landed` or `answers_landed` with `at` at least the prompt event's + 1 (so the mod
  applies the prompt first). The hook still prints nothing; every other prompt is untouched.
- `lib/ledgr_spool.py`: builders `confluence_landed` (`turn`, `branch_id`, `item_id`, `prompt_id`,
  `conclusion_head`) and `answers_landed` (`turn`, `for_session`, `handles`, `answers`, `prompt_id`);
  the docstring also lists the mod's `conclude` and `close_branch`.
- Tests: `tests/test-hooks.sh` adds 19 landing checks (marker found, wrapped paste found, stdout empty,
  ordering after the prompt event, 9 malformed or misplaced markers ignored with their prompt events
  intact, the answer sheet with a wrapped answer, a sheet for another session, a local `/btw`; then
  lead-in + wrapped paste, lead-in + unwrapped paste, a marker in a second pasted block, three
  code-fence forms ignored, inline and two-line lead-ins ignored, a lead-in + wrapped answer sheet)
  and a confluence prompt in the timing table (78 checks). `tests/test-store.sh` also parses the messages
  `confluence.js` composes with `ledgr_landing.detect`.
- No settings change: UserPromptSubmit was already registered. Details: `BUILD-NOTES-phase3.md`.

## Severity (2026-11-05)

- `lib/asks.schema.json`: `level` (enum `blocking`, `needed`, `optional`) is required, placed after
  `quote`; `blocking` (boolean) is gone from the schema. `lib/ledgr_asks.py`: `LEVELS`, `level_of`;
  a missing or null level is `needed` (a legacy `"blocking": true` is `blocking`), case and outer
  space are ignored, any other value drops the ask with a reason in the optional `rejected` list.
  Each valid ask now has `level`, and `blocking` = (level == blocking) for older readers.
- `lib/parse_block.py`: returns `rejected`; a block whose every ask was rejected is invalid with
  `no valid items (ask 1: unknown level 'critical'; …)`. `lib/ledgr_extract.py`: the block's and
  the model's `rejected` go on the result (and so on the `asks` event) when there are any.
- `lib/extract-system.txt`: the asks now include offers and suggestions (they were excluded); each
  ask gets exactly one level, defined with one example each, a decision order (stopped or stalls
  until the user acts: blocking; otherwise finished if ignored: optional, else needed; follow the
  message when it says what blocks it), and the rule that polite or tentative wording never lowers
  a level, with an example of an offer wrapping a blocker. `lib/asks-instruction.txt` (the opt-in
  block instruction) carries `level` and a one-line definition of each.
- `lib/ledgr_config.py`: `extract.threshold` "needed" and `ui` `{foldAsksWhileWorking: false,
  animations: true}` (the mod's keys; the hooks only carry the defaults).
- Fixtures: `mixed` (all three levels in one message), `politeblocker` (an offer, "If you're able to
  share … I'd be happy to … No rush!", wrapping the credential the work waits on, beside a true
  optional), `levels` (the block fast path: explicit blocking and optional, a missing level, an
  unknown level rejected); `offer` now expects its two offers as optional (live), `tasklist` at least
  two blocking, `block` its legacy `blocking: true` asks as blocking. The runner checks `levels`,
  `level_min`, `levels_only`, `level_by_text`, `rejected_min`, and prints `[level/kind]` live.
  `tests/test_parse_block.py`: 11 more checks (`tests/fixtures/blocks/levels.md`, `badlevel.md`).
- Live, `python3 -I -B tests/run-extract-fixtures.py --live mixed` (2026-11-05 19:31, one call,
  2192 tokens in, 487 out, $0.00046, 3.0 s): blocking/do "Grant the TeamsAppInstallation.ReadWriteForUser
  application permission in the Teams Admin Center"; needed/review "Send a test ticket from your
  machine and confirm the DM arrives with a working link"; needed/decide "Choose the default message
  template, compact or detailed" (options compact, detailed; rec. detailed); optional/confirm
  "Decide whether the agent should add a weekly digest of closed tickets later"; optional/do
  "Consider rotating the old bot's client secret, since nothing uses it anymore". PASS.
- Not run live: `politeblocker`, and `offer`, `tasklist`, `none`, `reask`, `long` against the new prompt.

### Borderline asks (same evening)

- Jesse's screenshot: a closing line, "Ready to commit when you've had a look", came back as a
  needed/review ask whose quote was the whole 300-word message. `lib/extract-system.txt` now decides
  in three steps: (1) a closing line that only offers to go on, waits for a go-ahead or invites a
  look ("ready when you are", "let me know", "have a look", "say the word") is optional unless the
  message states the agent cannot proceed without the answer; (2) stopped or stalled on something
  only the user can give: blocking; (3) otherwise finished-if-ignored: optional, else needed, and a
  review is needed only when the user must verify one specific thing (this file, this output, this
  behaviour on their machine). quote: "the one or two sentences of the message that make the ask, at
  most 300 characters, copied exactly. Never the whole message, and never the summary of work around
  the ask." The prompt does not quote the fixture's sentence.
- Fixtures: `closer` (a summary of finished work, then "Nothing is committed yet. Ready to commit
  when you've had a look."; live: only optional, no quote over 120 characters) and `verify` (run
  `npm test -- date-picker` on the Mac and confirm three snapshot tests; live: a needed review, quote
  at most 300). The runner gained `quote_max` and prints each quote's length live.
- Live, `--live closer` (one call, 2312 in, 100 out, $0.00028, 2.6 s): one ask, optional/review
  "Review the ASKED OF YOU lane changes and decide whether to commit them", quote (65 characters)
  "Nothing is committed yet. Ready to commit when you've had a look." PASS. `verify` not run live.

### Status lines (2026-11-06)

- Jesse's screenshot: "Two batches are now uncommitted in the repo" became a needed/review ask.
  `lib/extract-system.txt` now says, above the level rules: "A statement of what is done, pending,
  or uncommitted is not an ask. An ask exists only when the message asks the user to do or decide
  something, explicitly or by saying the agent is waiting on them. Do not infer an ask from a status
  line." `needed` is now "the message itself says the user must do it for the work to be complete,
  and the agent carried on without it … Otherwise the ask is optional", and step 3 of the order
  asks the same question.
- Fixtures: `status` (a pure status message: deployed, two batches uncommitted, checks pass; live:
  zero asks) and `statusask` (a status line, "Two commits are uncommitted", beside one real needed
  ask, check the DM link on the phone before it ships; live: exactly one ask, needed, nothing
  matching "uncommitted" or "commit"). The runner gained `none_matching`.
- Live, `--live status` (one call, 2274 in, 9 out, $0.00023, 1.1 s): zero asks. PASS. `statusask`
  not run live.
- 2026-11-10, waits are not asks (Jesse's Ask 50, an orchestrator waiting on its own subagent's
  report): `lib/extract-system.txt` adds, after the status-line rule, "Only what the USER personally
  must do, decide, provide or review is an ask", a wait on the agent's own subagents, tools, builds,
  tests or processes being its status even when it writes "I need"; example "I need only the agent's
  fix report now, and nothing else can be requested until it lands" -> no ask, contrast "I need the
  domain name from you before I can configure DNS" -> provide, blocking. Fixture `subagentwait`
  (paraphrased shape); live, one call (2500 in, 9 out, $0.00025, 1.8 s): zero asks. PASS.

### Profiles (2026-11-06)

- `claude_hook.py` computes the session's config folder on every event: `CLAUDE_CONFIG_DIR`
  (absolute, normalised: a trailing slash goes), else the folder above `projects/` in the transcript
  path, else `~/.claude`; and `profile_of()`: "default" for a folder named `.claude`, else the name
  without a leading `.claude-` (`~/.claude-work` is "work"), else the name as it is. Both go into
  `fields` (agent-neutral names: another adapter may report its own, say `CODEX_HOME`).
- `ledgr_map.handle` records `config_dir` and `profile` in `sessions/<sid>.json` and
  `terminals/<t>.json` on any event that has them; `session_start` and `prompt` events carry them
  (`ledgr_spool.py`, null when unknown). `pending`, `stop`, `asks` do not.
- Tests (`test-hooks.sh`, "config folder and profile", 10): default (no env, no projects/ path),
  both events carry it, pending does not, a folder without `.claude-` keeps its name, `~/.claude-work/`
  from the env (record, map, events), the same profile from the transcript path alone, a `.claude` folder from the
  transcript path, and a record stripped of both (an older build) regaining them at its next prompt.

### Who owns the closing list (2026-11-06)

- `ledgr_config.handoff(cfg)`: "prose" when `instruct_block` is not true, else `asks.handoff`
  ("ledgr" when missing or unknown). Wordings: `lib/asks-instruction-ledgr.txt` (~260 words with the
  tool sentence), `-both.txt` (~195), `-off.txt` (two lines, printed once to a running session
  switched to prose). `asks-instruction.txt` is gone.
- `claude_hook.py`: SessionStart prints the mode's wording and records `instruct_mode` in the session
  record (`ledgr_map.set_instruct_mode`). At a real prompt, a recorded mode other than the current
  one prints the new wording once (a session with no `instruct_mode` counts as "both", the old
  instruction; one first seen at a prompt, with no SessionStart, gets the wording there). The reminder
  after a model-found blocker prints the mode's wording; `prose` never reminds.
- `parse_block.py`: bullets or JSON (`form`), never both (`mixed`, rejected whole); bullet reasons
  `ask N: missing level …`, `unknown level 'urgent'`, `unknown kind 'approve' …`, `missing text`,
  `field … is neither a quoted passage nor options`, `line N: not a bullet`; the quote in "…" or
  “…”, options split on `|`; `-`, `*` or `•` as the marker. Also read: a `<ledgr-asks>` …
  `</ledgr-asks>` pair (Haiku wrote that once in `both` mode before the wording showed the fence).
  `pointer` = the last `ledgr: N item(s) for you[, M blocking]` line of the prose; the extractor's
  `asks` event carries `block_form` and `pointer`.
- Tests: parse_block +18 (fixtures `bullets*.md`, 6 new); hooks "handoff modes" (16) and the
  first-prompt case; installer `test_handoff`.
- Live, Haiku through `claude -p` in a scratch folder with only the ledgr hooks (`--setting-sources
  project,local --settings`), a scratch `LEDGR_DATA` and a fake terminal (nothing reached the live
  store), the site plan prompt and a list-inducing one ("end with a checklist of everything you need
  from me"): in `ledgr` mode every reply had no list in prose, one pointer line whose counts matched
  the parsed block (3 / 2, 4 / 1, 4 / 1), and a bullet block read with `source=block`; in `both`
  mode the prose checklist came back (9 numbered items) with the block too. The first `both` run
  wrote `<ledgr-asks>` tags and fell back to the model (7 asks, reinject marked): fixed by showing the
  fence in the wording and by reading the tag form. Invented quotes are dropped by the validator, as
  for JSON. The throwaway transcripts stay under `~/.claude/projects/-private-tmp-…-scratchpad-lt-site/`.
- Live on the owner's sessions: the deploy set `asks.handoff: ledgr`; the second account's
  session (`claude-work` here) got the ledgr wording at its next prompt (`handoff None->ledgr` in hook.log) and its next
  reply ended with `ledgr: 2 items for you, 1 blocking` and a bullet block.

### Declared by tool, settled at Stop (2026-11-06)

- `ledgr_extract.tool_declaration(sid, turn)` reads `ledgr-data/mcp/<session>/<turn>.json` (bin/mcp).
  When it exists and the reply has no valid non-empty block, `extract()` returns `source: "tool"`
  before the under-40-characters skip (a reply can be the pointer line alone): no model call, no
  reinject, `replaces_turn: true`, `quotes: "verified"`. `tool_asks()` validates the declared asks
  again with the turn's text: `last_assistant.turn_text(transcript)` (every main-thread assistant text
  since the last real user prompt; a tool_result record is not a prompt) plus the last message.
  Since 2026-11-10 the turn's text is the turn file Stop part A wrote ("Whole-turn text" below), and
  the last message is added only when it is not in it already (`ledgr_extract.whole_text`).
  Options come from the declaration, else from the writer's item in `snapshot.json`; when neither has
  them the key is left out and the writer keeps the item's own (the state file keeps text, level,
  kind, hash, quote and repeat_of_handle only). `--retry` re-settles such a turn.
- Tests (hooks, 6): a transcript whose quoted sentence comes before the tool call is verified, an
  invented quote dropped, the final message's uuid used, no reinject, `source=tool` in hook.log.
- `test-hooks.sh` timing: over 100 ms with a load average over 8 is a warning, not a failure.

### Closed by the agent: resolve_asks (2026-11-06)

Jesse found Done redundant after answering an ask in the prompt. The reference is
`mods/ledgr/bin/mcp/README.md` "resolve_asks"; the writer's part is `BUILD-NOTES-mod.md` section 15.

- `bin/mcp/ledgr_mcp.py` `t_resolve`: `resolve_asks(handles, note?)`, second in `tools/list` and
  loaded upfront (`_meta["anthropic/alwaysLoad"]`) like `declare_asks`. Handles are normalised as
  `store.js` `byHandle` does (`norm_handle`: brackets and spaces dropped, upper case), deduplicated,
  at most 30 (`MAX_RESOLVE`); a single string or the array as JSON text is read as the list. The map is
  `open_asks`'s: this session's agent asks in `snapshot.json`. Open, deferred or answered: one event
  each; resolved or dismissed: `already_closed`; anything else (another session's, a typo, a `Q`
  handle, with a note): `unknown`. Neither is an error. It then waits for the writer as
  `declare_asks` does (`wait_applied("act")`: `applied`, `timeout`, `idle`) and logs one `resolve`
  line in `mcp.log`.
- `bin/lib/ledgr_spool.py` `act(t, sid, *, item, action, actor, handle, turn=None, note=None,
  arg=None)`: the first `act` built outside the panel, `{item, action: "resolve", arg: null, actor:
  "agent", handle, turn, [note]}`; `turn` is null on a synthetic session the store does not hold yet. The panel's own
  `act` events carry none of `actor`, `handle`, `turn` or `note`, so the writer reads them as the
  person's.
- The instruction: `lib/asks-instruction-ledgr.txt` and `-both.txt` end with "When the user's message
  answers or drops an open ask (open_asks lists them with handles such as A4), call resolve_asks with
  those handles before declaring anything new." The server's `instructions` string carries the same
  clause. The hooks print a wording again only at SessionStart or on a mode change, so a running
  session gets the sentence at its next SessionStart.
- Installer: `MCP_TOOLS` ends with `mcp__ledgr__resolve_asks`, so `apply_mcp` appends it to an earlier
  install's allow list and leaves the rest in place; uninstall's filter removes all four. `mcp_report`
  (new, used by `--check`) counts a settings file whose server is registered but lacks an allow entry
  as a problem whatever the answers say, and says to run `./install.sh` again with `--mcp on`. The
  interactive MCP question names the tools from `MCP_TOOLS`.
- After the install, running sessions need `/mcp` to reconnect the server (or a restart) to see the
  tool.
- Tests: `test_mcp.py` 76 checks (13 new: the schema and `alwaysLoad`, the `instructions` clause,
  open and answered asks closed with the contract fields, closed and unknown handles reported, bad
  input refused with nothing written, and through the fake writer `resolvedBy: "agent"` and a second
  call finding it closed); installer 69 (`test_mcp`: the fourth entry, `mcp_report` healthy, declined,
  missing, and an earlier install's three entries upgraded in place). `test-hooks.sh` (127) is
  unchanged.

### Off per space (2026-11-07)

Jesse: "enable/disable per space", the full version: a session in a space listed in config
`spaces.disabled` behaves as if ledgr were not installed. The mod's side (the switch, the panel, the
chip, ⌘J) is `BUILD-NOTES-mod.md` section 17; the contract is `bin/adapters/README.md` "Disabled
spaces".

- The lookup, `ledgr_map.herdr_space(timeout=0.3)`: one `hc get $HC_TERMINAL_ID --json`, the label
  `labels["herdr.space"]` (about 6 ms). Run with `os.posix_spawn` and a pipe (`_read_cmd`: stdin and
  stderr `/dev/null`, `select` up to the deadline, then `waitpid`; killed with SIGKILL past it),
  because importing `subprocess` alone costs a hook about 4 ms. `hc` is found on `PATH` (else the
  core's tool path); `LEDGR_HC` names another binary, and set but empty turns the lookup off.
- Two answers that are not a space. None, which counts as on: no `HC_TERMINAL_ID` (outside Herdr, or
  the `LEDGR_TERMINAL` override), a remote address (`/` in it) or one starting with `-`, no `hc` or one
  that cannot be run, a terminal without the label, a label that is not an id
  (`^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$`). `UNKNOWN`, which keeps the recorded space: a timeout (logged
  "space lookup: hc get timed out after 300 ms"), a non-zero exit, output that is not a JSON object.
  So a slow or failing `hc` never flips a session on and off.
- When: SessionStart and UserPromptSubmit look up (`fields["space"]`); Stop and SessionEnd make no
  `hc` call and use the record (`recorded(sid)`). `ledgr_map.handle` stores `space` on the session
  record and the map entry (`map_record` always carries the key), unless the lookup was `UNKNOWN`.
  `spaces_disabled(cfg)` reads the list (strings only), `space_off(cfg, space)` compares (a null
  space is on). `ledgr_config.py` `DEFAULT_CONFIG` gains `"spaces": {"disabled": []}`.
- Off (`fields["quiet"]`): `handle` still takes the lock, counts turns, records the prompt id and
  state, and writes the record and the map, but emits no spool event: no `session_start`,
  `branch_started`, `compacted`, `prompt` or `session_end`. A Stop while off saves no turn text and
  emits no `pending`: it marks the session idle (`last_stop_at`) and logs "Stop … skipped: ledgr is
  off in space …" once per off period (`off_skip_logged`). `run()` then returns False, `main` exits
  10, and `stop.sh` never starts part B: no extraction, no tool settlement, no reinject. A Stop is
  off when the recorded space is disabled now or the record says `ledgr_off` (the turn began off).
- What the agent is told (`claude_hook.py`; `ledgr_off` on the record, written with the new
  `ledgr_map.set_fields()`, one locked read-modify-write; `set_instruct_mode` now uses it):
  - At a real prompt (`prompt_turn`), on to off: `lib/asks-instruction-space-off.txt` once ("ledgr is
    off in this space: ignore every earlier ledgr instruction. Declare nothing: no ledgr-asks block,
    no "ledgr:" line, and no calls to the ledgr tools (declare_asks, resolve_asks). List what you
    need from the user in your reply as you normally would."), only to a session that had a wording
    (`instruct_mode` other than `prose`; none recorded counts as `both`) and not to one first seen at
    this prompt. Records `ledgr_off: true` and drops `reinject_pending`. No landing, no reinject, no
    handoff switch while off. A record from before this build (no `ledgr_off`) in an off space is
    treated as on to off.
  - Off to on: the prompt event is written, landing runs, the mode's wording prints once (none in
    `prose`), and the record gets `ledgr_off: false`, `instruct_mode`, and loses `off_skip_logged` and
    `reinject_pending`.
  - On and staying on: as before (landing, the reinject, a handoff change); `ledgr_off: false` is
    written when missing. A local command (`/btw`) changes nothing.
  - SessionStart (`start_session`): on, the mode's wording as before; off, nothing, except the off
    text at a `resume` or `compact` of a session whose `instruct_mode` is `ledgr` or `both` (its
    context may still carry the instruction). `startup` and `clear` while off print nothing.
- Landing is skipped while off: an answer sheet or confluence pasted into an off session's prompt
  does not land.
- Known: a branch launched into an off space records its lineage on the record and the map, but no
  `branch_started` is sent.
- Timing, medians of 20 runs (`test-hooks.sh` timing table; it times the real `hc get` on the suite's
  own Herdr terminal when it runs in one, else no lookup):

  | Hook | Before | After |
  |---|---|---|
  | SessionStart | 43-45 ms | 51-52 ms |
  | UserPromptSubmit | 42-45 ms | 52-54 ms |
  | Stop | | unchanged (no lookup) |

- Tests. `test-hooks.sh` (169 checks) now runs against a fake `hc` (`LEDGR_HC`, a bash script):
  `hc get <t> --json` prints `$FAKE_HC_DIR/<t>.json`, else exits 3 with a `not_found` error as `hc`
  does; `FAKE_HC_SLEEP` delays it and `FAKE_HC_BAD` prints a line that is not JSON. "disabled spaces"
  (30): an enabled space (wording, `space` on the record and the map); a disabled one (nothing printed,
  `ledgr_off`, the map written, no `session_start`); prompts in it (no output, no `prompt` event, a
  pasted sheet does not land, turns still counted); off Stops (no `pending`, `stop`, `asks` or turn
  text, one log line); a local `/btw` after the space is enabled; off to on (the wording once, the
  prompt event, then `pending` and `asks` again); on to off (exactly the off text, once); the file's
  content; a resume while off (the off text) and a clear (nothing); a space disabled mid-turn (that
  Stop skipped) and enabled again (the next Stop runs); `prose` (nothing either way); a session
  first seen in a disabled space; a record from before this build; `LEDGR_HC` empty, a missing
  binary, a non-zero exit, bad output, a 2 s `hc` (the hook goes on well under 1.5 s and keeps the
  space), a terminal without the label; no hook errors. The LEDGR_TERMINAL and remote-address checks
  now also expect `space: null`.

### Several messages in one prompt (2026-11-07)

Found in Jesse's own prompt of the day, which carried two answer sheets (A11, A12) and a sentence he
typed below them. Wrapped (each sheet a `<pasted_content>` block), only the first landed; unwrapped,
one sheet was read in which A11's answer swallowed the second marker line and A12's took his
sentence.

- `ledgr_landing.detect_all(prompt, wrapper)` returns every message in prompt order (at most 20);
  `detect()` returns the first, or None. Paste wrapper lines are marked (`bound`) and never part of
  a message. Candidates: the unwrapped first message (the first non-empty line, or the second after
  a one-line lead-in of at most 200 characters that is not a fence), then the first non-empty line of
  every pasted block outside a typed fence.
- Where a message ends (`_end`): at a wrapper line; at the next marker line outside a code fence; for
  an answer sheet, at the first empty line after its `A<n>:` lines that is not followed by another
  `A<n>:` line (a blank line between two answers stays inside; text typed below the sheet does not).
  A confluence still runs to the next wrapper line or marker.
- After a message (`_next`): the next line that is neither empty nor a wrapper line is the next
  marker, or the one after it when that line is a single lead-in. Two lines of prose end the chain.
- `claude_hook.py` `landing()`: one `confluence_landed` or `answers_landed` per message, `at` 1 ms
  apart after the prompt event, one `hook.log` line each.
- The mod now ends every staged message with one empty line (`nav.js` `promptText`), so pasted
  sheets arrive a blank line apart; the parser also reads two that run together (an older mod).
- Tests (`test-hooks.sh` "landing: several messages in one prompt", 12): two wrapped sheets (two
  events, each with its own answer, after the prompt event and 1 ms apart, stdout empty); two
  unwrapped with a blank line and Jesse's sentence below; sheets ending in a trailing blank line; one
  sheet with one; a one-line lead-in before the first; a lead-in before two wrapped sheets with no blank line between;
  two sheets that run together; one sheet with a blank line between two answers and a closing word
  left out; two lines of prose between sheets (only the first); a confluence then a sheet (both).
  `test-store.sh`: each message `confluence.js` composes, with its blank line, parses as before.

Pins (2026-11-07: the `ledgr pins <session> <item>` marker, `pins_asked`, `ledgr_map.prompt_refs`): `BUILD-NOTES-pins.md`.

### Whole-turn text (2026-11-10)

Found in the preview retake: on the tool path (text, the `declare_asks` call, then the pointer line)
`turns/<sid>/<turn>.md` held only Stop's `last_assistant_message`, which is the text after the last
tool call. The detail dialog's THE MESSAGE showed `ledgr: 3 items for you, 2 blocking` with no passage
marked, and a pin of a sentence from the plan was verified from the screen, not the saved turn.

- The turn file is the whole turn. Stop part A (`claude_hook.run`, a Stop that is not off) calls
  `last_assistant.whole_turn(transcript_path, last_assistant_message)` and passes `turn_text`,
  `turn_blocks` and `turn_source` to `ledgr_map.handle`, which writes them. Contents: every
  main-thread assistant text block since the person's prompt, oldest first, each part stripped and
  joined by one blank line (`\n\n`); thinking, tool_use and tool_result are left out, and so are
  sidechain records. The last part is `last_assistant_message` verbatim: the transcript may not hold
  the final message yet at Stop, so its own copy (the trailing text records of the last API message,
  each found in the message) is dropped and Stop's written in its place, once. Plain text still, no
  header and no separator, so no reader changed.
- The turn starts after the last user record that is a prompt: a string, or text blocks with no
  tool_result, and not `isMeta` (a hook's or the tool loader's note) or `isCompactSummary` (a
  compaction inside the turn does not cut it).
- Beside it, `turns/<sid>/<turn>.json`: `{v: 1, source, message, blocks, [lagged]}`. `source` is
  `transcript` (read whole) or `last_message` (the fallback: the `.md` is `last_assistant_message`
  alone, as before; `lagged: true` while part B may still catch it up). `message` is the final message, what the extractor
  reads; `--retry` takes it from here (a turn saved before this has no `.json`, and its `.md` is that
  message), so a retried model turn sees the same text as its Stop and nothing is counted twice.
  `blocks` is one `{uuid, message_id}` per part of the `.md`, in order; the final message's uuid is
  the last of its records (the message uuid the anchor uses) or null when the transcript did not hold
  it yet (part B's lookup still resolves it for the `stop` event). `_prune_turns` deletes the `.json`
  with its `.md` (the newest 50 per session are kept).
- Over `MAX_TURN_TEXT` (500,000 characters) the `.md` is the final message alone, `source: last_message`.
- The lag (seen live the same day, one run in four): Claude Code writes the turn's records after Stop
  fires, so part A writes the whole turn only when the transcript is consistent
  (`last_assistant.holds_final`: its last text record, or the last API message's trailing text records
  joined, equals or ends with `last_assistant_message` after whitespace squash, and the turn's prompt
  `promptId` is the hooks' `prompt_id` when both are known); otherwise it writes the fallback with
  `lagged: true`, and part B (`claude_extract.follow`) re-reads on the uuid lookup's own schedule
  (`UUID_OFFSETS`: 0, 1, 2, 4 s after it starts, about 4 s at most), rewrites both files atomically
  once consistent (`ledgr_map.rewrite_turn`, under the session lock, only while still lagged for the
  same message) before it emits `stop`, so the writer's `reanchor` (run on `stop`) reads the whole
  turn; a declared lagged turn waits for that, and when the transcript never catches up its quotes are
  checked against the fallback plus this turn's partial text (`quote_text`, never the partial turn
  alone), and the uuid lookup skips a look whose last prompt is another turn's; `--retry` gives a
  lagged turn one more look. Tests: `test_last_assistant.py` +9, `test-hooks.sh` +18 (221: caught up
  after part B's second look, never caught up, another turn's prompt, `--retry`).
- The turn's `passage_hash` (`pending`, `stop`, `asks`, the record's `last_passage_hash`) stays the
  final message's, since part B's uuid match compares it.
- Read backward: `turn_blocks` reads the transcript from its end in 256 KB chunks (at most the last
  4 MB, `TAIL`) and parses only an assistant line that holds a text block or a user line that is not
  a tool result, so a turn's large tool results cost one substring test each. In process: 0.03 ms
  (`/dev/null`), 0.3 ms (a 44 MB real transcript), 1.3 ms (an 8 MB one), 1.7 ms (a 5 MB synthetic
  turn of 40 tool calls with 40 KB results). Stop's wall time in `test-hooks.sh` (20 runs): 48.5 ms
  median with `/dev/null`, 50.6 ms with the synthetic transcript (48.8 ms before the change).
- Readers, unchanged: the dialog's message column (`reader.js` `loadPassage`, `detail.js`
  `messageParts`: `detailing.js` `passageParts` finds the quote in the whole text), the capture box's
  quote and pin checks (`capture.js` `find`, `occursIn` over the newest 50 turn files), the writer's
  re-anchoring (`writer.js` `reanchor`), the extractor (`ledgr_extract` reads the final message;
  only the tool path reads the whole turn). Go to anchor's search slice (`nav.js` `searchSlice`) is
  cut from the item's quote and the landing and ref scans read the prompt, not the turn file. The
  branch's Conclude prefill and its THE BRANCH'S LAST MESSAGE column (`detail.js` `branchText`,
  `pumpBranch`) now read the branch's whole last turn: the ledgr-conclusion block is still the last
  one (`extractConclusion`), and only the no-block fallback shows more than the final message.
- Tests: `test_last_assistant.py` (+12: the tool path's two texts in order, the final message once
  when the transcript holds it and when it does not, a final message over two records, a compaction
  summary inside the turn, the read limit, a real transcript); `test-hooks.sh` (+11: the declared
  turn's `.md` and `.json`, the passage hash, `--retry` from the `.json`'s message with the quote
  before the tool call still verified, the lag, no transcript (fallback) and only-the-last-message
  cases, a `+ transcript` timing row); `test_detail.mjs` (+1: a quote before the tool call is marked
  in a whole-turn text).

## Confirmed live (2026-11-05)

- The owner pid is the claude process: live map entries show t3 -> 4817 and t2 -> 60575, both `claude`, matching `~/.claude/sessions/<pid>.json` for those sessions.
- Running sessions load new hook entries without a restart.
- The uuid lookup resolves on live Stop events (`uuid=yes` in `log/hook.log`).

## Unconfirmed

- The live Anthropic call (blocked by the Keychain account name; confirmed later on 2026-11-05 once the item was fixed, see "Severity"). Request shape is from the claude-api skill: `thinking: {type: "disabled"}` with `output_config.effort: "low"` and `output_config.format` on `claude-haiku-5-5`, `anthropic-version: 2026-10-21`, nullable fields as `anyOf`.
- `cli` provider: where `--output-format json` puts the structured result (read from `structured_output`, else `result`), and whether `--setting-sources local` keeps user-level hooks out.
- `openai-compatible` provider: built to the chat-completions shape; not run against a server.
- Hook timing: medians 36 to 82 ms per hook at load averages of 12 to 39 (target 100 ms).

## The ask's summary, and ledgr never hands work back (2026-11-23)

Jesse, on Ask 42 in the detail dialog (its text asked him to confirm the changes listed in a table;
quote "What I'll change, once you confirm."): to answer he had to read a five-row table in the message.
"there needs to be a 'summary' of what I'm supposed to do … the prompt needs to make it clear that
ledgr shouldn't allow the agent to push more work back to the user. It's goal is to reduce friction in
the back and forth and to remove blockers." The dialog's and the store's halves are
`BUILD-NOTES-detail.md` and `BUILD-NOTES-mod.md` (same date).

- The field, `summary`, named so at every layer: what the user must do, precisely, readable without
  the reply. `lib/ledgr_asks.py` `summary_of(it)`: a string, else none; CR LF and a lone CR read as
  LF; every run of blank lines (whitespace-only lines among them) becomes one empty line
  (`BLANK_RUN`, `\n(?:[^\S\n]*\n)+`); the outer whitespace goes; then a cut at `MAX_SUMMARY` (1,000,
  code points) and the trailing whitespace again. Empty is none, and the key is left out (no null).
  These are `store.js` `cleanSummary`'s steps, which applies them again (the store trusts no
  producer). `validate` keeps it and never drops an ask for lacking one. `summary_text` is the same
  without the cut (the server's note).
- MCP `declare_asks`: `summary` joins `ITEM_SCHEMA` and its `required`, with no `maxLength` (a client
  that checks the schema would refuse a long one, which ledgr cuts). A call with an item (an object,
  within the 20) whose summary is missing, blank or not a string is refused whole: today an unknown
  level or an empty text drops that item alone and records the rest, and this field alone refuses the
  call. `isError`, nothing written (no spool event, no `mcp/<session>/<turn>.json`), one `mcp.log`
  line, `{ok: false, error: "every item needs a summary", missing_summary: [2, 3, 4]}` and the text
  "ledgr recorded nothing: items 2, 3 and 4 have no summary, and every item needs one." plus
  `SUMMARY_WORDS` (two sentences on what a summary holds) and "Call declare_asks again with a summary
  on every item." The identity check and an off space come first (an off space answers `off: true`
  whatever the items). A summary over 1,000 is recorded cut, with "Note: item N: summary cut at 1,000
  characters."
- The Stop settle: the state file keeps each ask whole, summary included, and
  `ledgr_extract.tool_asks` passes it to `validate` with text, level, kind and quote, so it goes out
  unchanged; a declaration from an older server has none and the key stays out (the writer keeps the
  item's own).
- The block: an optional last bullet field `summary: …` (any case) that takes the rest of the line, a
  " · " inside it included; found only after level, kind and text (a text that begins "Summary:" is
  the text, as before the field: review 7.2 below); a field after it is part of it. The JSON form reads a `summary` key. A block item
  without one is accepted. Both instruction examples parse to a valid bullet with a summary
  (test-hooks.sh checks it).
- The extractor: `asks.schema.json` requires `summary` (a string, after `recommended`);
  `extract-system.txt` says what it holds, written from the message alone: the request itself first,
  addressed to the user, with the form of the answer, then what the agent says it did, what it will
  do with the answer, its recommendation and reason, anything it says cannot be undone; for a list or
  table, each thing a yes approves; never a fact the message does not state, and what is unclear said
  rather than guessed; at most 800 characters, one sentence for an optional ask. Which sentences are
  asks and their levels are unchanged. `providers/anthropic.py` `MAX_TOKENS` 4000 -> 8000 (billed
  by use; `openai_compatible.py` stays at 4000, review 7.5 below): `mixed` went from 487 output tokens to 772 with
  summaries, so a list of 20 asks could have reached the old cap and come back as `max_tokens`, no
  asks at all.
- `snapshot_copy` (the Python mirror of `store.js` `snapshot()`, for cold files) drops `summary`, as
  `snapshot()` does: the snapshot stays small, and neither the extractor nor `open_asks` reads it.
- The wording (as built in round 1; review 7.1 below replaced the rule's core and the example), one
  rule in one wording family: `asks-instruction-ledgr.txt` and `-both.txt` (the
  reinject prints the same files), the server's `instructions`, the `declare_asks` description and the
  `summary` property's description. The 2026-11-10 lead sentence "Declare only what the user
  personally must do, decide, provide or review." is replaced by the sharper "Declare only what is left
  that only the user can give: a decision that is theirs, something only they know or hold, an action
  you cannot take, a review they asked for." (one "Declare only" sentence, not two); the wait rule
  ("Something you are waiting on from your own subagents …") follows it as before. Sizes: the ledgr
  wording 330 -> 530 words, both 268 -> 468 (the two paragraphs, the example's summary, the field
  list's clause, less the replaced sentence); the server's instructions 1,072 -> 1,743 characters,
  the `declare_asks` description 698 -> 1,007 (test_mcp.py keeps the instructions under 2,048 and
  the description under 1,200). The extractor prompt 928 -> 1,084 words. A running session gets the
  new wording at its next SessionStart (`instruct_mode` records the mode, not the text) and the
  server's after `/mcp` or a resume.
- Live, two calls (2026-11-23): `--live tableconfirm` (the new fixture, the table of five changes;
  2914 in, 248 out, $0.00042, 3.1 s): one blocking/confirm ask whose summary named all five rows and
  the branch delete as irreversible (before the "begin with the request" sentence, it put the request
  last). `--live mixed` (2901 in, 772 out, $0.00068, 4.3 s): five asks, each summary beginning with
  the request ("Grant the chat:write application permission …", "Pick which message template should
  be the default: compact or detailed. …"), the two optional ones one or two sentences. PASS.
- Tests: `test_parse_block.py` 63 (+11: `fixtures/blocks/bullets_summary.md`, the JSON form's
  cleaning, the cut, none); `test_mcp.py` 177 (+15); `test-hooks.sh` 232 (+5: the wordings' rule and
  summary paragraph, the examples parse, a block's summaries at Stop, the tool settle carrying one
  through); `run-extract-fixtures.py` gains `summary_all`, `summary_max`, `summary_names` and prints
  each summary live, `tableconfirm` is new, and every model fixture's live section now asks for
  `summary_all`. The timing table of `test-hooks.sh` runs one real `hc get` when the suite runs inside
  a Herdr terminal, as before.

### Review fixes and round 2's Python part (same day)

An outside review of round 1 found no blocker; these six were on this side.

- 7.1, the wording (major). "Never ask the user to find, check or summarise something for you" also
  forbade asks the fixtures treat as right ("check the DM link on your phone", `statusask` and
  `verify`; Jesse's own table confirmation, `tableconfirm`), and "do all you can yourself", which goes
  into every session, gave no door for a go-ahead before a destructive step. The canonical example (a
  template choice the agent already recommended) contradicted "where a choice is yours to make, make
  it". The core is now, in both wordings (fitted in the server's `instructions` and the `declare_asks`
  description): "do all you can yourself, short of a step that cannot be undone or that goes beyond
  what you were asked: …", what only the user can give gains "an action or check you cannot make
  yourself" and "a go-ahead for such a step", and the last clause is "never ask the user to look up,
  verify or summarise what you can". The example is a decision plainly the user's, with a
  recommendation ("Choose how many approvals a production release needs", options one | two). The wait
  rule and the summary paragraph are unchanged. The extractor prompt is unchanged (no live call this
  round). Sizes: ledgr 570 words, both 508 (`wc -w`); the server's instructions 1,867 characters
  (guard: under 2,048), the `declare_asks` description 1,115 (guard: under 1,200).
- 7.2: a third field that begins "Summary:" is the text again; every block that parsed at HEAD parses
  the same (a one-off run of HEAD's parser and this one over every block fixture and the reviewer's
  input: 22 inputs, identical output, the one rejection reason restored to HEAD's words).
- 7.3: a summary is one line in a block; the field list says so ("and last the summary (below), in one
  line: it takes the rest of the line"). A line under it is a stray line, reported, as any other.
- 7.4: the summary's whitespace is JavaScript's (`ledgr_asks.JS_SPACE`, used by `BLANK_RUN` and the
  trim): U+FEFF counts, U+001C to U+001F and U+0085 do not, as in `store.js` `cleanSummary`. A summary
  of only U+FEFF is none, so `declare_asks` refuses it (the store would have kept none). Checked
  against `cleanSummary`'s own source under Node on 14 inputs (U+FEFF, U+001C, U+0085, U+2028, CR,
  an emoji across the cut): the same output.
- 7.5: `openai_compatible.py` `MAX_TOKENS` back to 4000 (an endpoint refuses a value over its model's
  cap; never run against a server). Anthropic stays at 8000.
- 7.6: the refusal says which summaries are not strings ("item 4's summary is not a string", "the
  summaries of items 2 and 3 are not strings"; null counts as none) and, for a refused later call of
  the turn whose earlier call recorded items, "ledgr recorded nothing (earlier items of this turn
  stand): …", as the all-rejected path says. Data: `summary_not_string`, `earlier_items_stand`.

Round 2 (an image in an answer): an image dropped on the dialog's answer box is copied under
`ledgr-data/attachments/` and the draft gains one line, "attached image (read this file): <absolute
path>" (`mods/ledgr/attach.js`, `BUILD-NOTES-detail.md`). The clipboard route (an `osascript` read of
the clipboard's image) needed an exception to `test_no_keystrokes.py` rules 1 and 13; the owner granted
it the same day ("Yes, allow osascript on ⌘V in the answer box with the pinned exception.") and it was
built in this round on the dialog's side (`opener.js` `clipboardImage`, `BUILD-NOTES-detail.md` 20). On
this side:

- The landing: no parser change. `test-hooks.sh` "an answer sheet with an image in two answers": the
  attachment line, indented as `answerLines` writes a continuation, lands whole in its own answer (a
  path with a space in it too), an answer that is only the image lands as that line, wrapped and
  unwrapped; the prompt's refs are empty (`prompt_refs` skips the sheet's lines, and the file names
  hold no brackets).
- `./install.sh --check`: `attachments_report` gives one line, "attachments     N files, size (images
  attached to answers; ledgr never deletes them)", and nothing when the folder is absent (hidden
  files and folders not counted). Uninstall deletes the folder with the rest of `ledgr-data/` on its
  separate yes, backed up first; its question now names "attached images".
- The handoff question's size: `instruction_words()` counts the two wordings when it runs ("a ~534 to
  596-word instruction" with the final wording), so it cannot go stale again (it said ~200 to 260 while they were 268 and 330).
- Tests: `test_parse_block.py` 68 (+5, less the one 7.2 retired: the reviewer's input, a multi-line
  summary, a "Summary:" text with fields after it, three U+FEFF and whitespace checks); `test_mcp.py`
  181 (+4: the refusal's words for non-strings and null, U+FEFF refused, a refused later call of the
  turn and the next turn); `test-hooks.sh` 235 (+3, the image landing; the wording checks follow 7.1,
  and one now fails if "find, check or summarise" comes back); `setup/tests/test_ledgr_setup.py` 224
  (+7: `test_attachments_report`, `test_instruction_words`).

### Review 10.1: a step beyond the task is an offer (same day)

A second review: "a go-ahead for such a step" read two ways, because "such a step" also covered a step
"that goes beyond what you were asked", which is an offer; the `declare_asks` description said "(ask
for a go-ahead for that)" a few words before "never suggestions or offers". An agent that noticed an
unrelated refactor would have declared `needed · confirm · Go-ahead to refactor X`, work handed back.
The core of 7.1 above is replaced, in both wordings (the rule paragraph only: the wait rule, the summary
paragraph, the example and the field list stay), the server's `instructions` and the `declare_asks`
description: "do all the task needs that you can do yourself: …", "Stop before a step the task
needs that cannot be undone, and ask for a go-ahead.", the list of what only the user can give ends
"that go-ahead", and a new sentence closes it: "A step beyond what you were asked is an offer: do not
take it and do not declare it; a line of prose is enough." The description says the same in its own
words ("stop before a step the task needs that cannot be undone, and declare its go-ahead", "never
suggestions or offers (a step beyond what you were asked is one: do not take it or declare it, a line
of prose at most)"); two of its other phrases are shorter to stay under the guard. Sizes, after the
lead took "only" out of "Stop only before" in all four places: ledgr 596 words, both 534 (`wc -w`); the
server's instructions 1,991 characters (under 2,048), the description 1,186 (under 1,200). `instruction_words` says "an instruction of a few hundred words" for a wording that is
not UTF-8, as for one it cannot read, instead of raising.
The checks pinning the wording follow it, and fail if "such a step", "short of a step" or "go-ahead for
that" comes back.

`test_mcp.py`'s one unexplained failure of round 2 was found: the "off (a synthetic session, its space
from a live hc get)" round's first call is the server's first spawn of the fake `hc`, which can miss
the 300 ms lookup deadline (`ledgr_map.HC_TIMEOUT_S`) under load, so that call reads the space as
unknown (on). A timing flake from before the summary work; the round now makes one call first.
Tests: `test_mcp.py` 181, `test-hooks.sh` 235, `setup/tests/test_ledgr_setup.py` 226 (+2: a wording
that is not UTF-8, two wordings of one size), `test_parse_block.py` 68.

## Asks declared first: the Python side (2026-12-07)

One real session (2026-12-03 to 12-07) showed the ledger filling with asks the agent never declared,
declared asks rewritten by the extractor, a handle a tool had returned deleted by a second call, and
every resolved handle read as "unknown". The contract is `docs/design/Asks.md` (rules R1 to R9); it was
built on branch `asks-declared-first` in the commits its Section 11 plans (96f888d the corpus, 696c81c
the gate and the prompt, 4052344 the prompt after its first live runs, 3770437 unconfirmed and the note,
b0e7c2a the additive declare, e36fa2f the results and the JSON, 0a8cf1a the one verdict) and 14cfa66, the
outside review's findings (its Python part below, under "The review"); the store's
and the writer's half is `BUILD-NOTES-mod.md` 23, the reading copies' `BUILD-NOTES-detail.md` 21. The
idea in one line: the agent's declaration is the ledger, and the extractor only proposes. Function
names, not line numbers.

### The gate (R2): `ledgr_extract.extract()`

In this order:

1. `tool_declaration(sid, turn)`: the turn file `mcp/<safe sid>/<turn>.json` exists, with asks or
   none. Every ledgr tool call of a session now makes or marks it (`ledgr_mcp.py` `mark_turn`, in
   `m_tools_call` before the tool runs: `resolve_asks`, `open_asks` and `parked_questions` as well as
   `declare_asks`, a refused `declare_asks` too), so a turn in which the agent only resolved asks is no
   longer extracted. With no valid non-empty block: `source: "tool"`, `gate: "tool"`,
   `provider: "mcp"`, `replaces_turn: False`, `quotes: "verified"`, `tool_calls`, and `asks` = the
   file's entries not yet settled (`unsettled`; none, an empty list), each validated by itself
   (`tool_asks`), quotes against the whole turn's text (`whole_text`). No model call, whatever the
   reply's length or `extract.mode`, and no note. In the session, seven of the ten undeclared items came
   from turns in which the agent had called `resolve_asks` and declared nothing.
2. Under `MIN_CHARS` (40): `skip`, as before.
3. A block that parses (`found` and `valid`): with items, `source: "block"`; an empty JSON array,
   `source: "skip"`, `gate: "block"`. A block that does not parse declares nothing and does not gate:
   losing every ask of that reply without a trace is worse than a guess that lapses.
4. `block-only`: `skip`. Otherwise the model, then the drops (`model_asks`).

`extract.mode: "always-model"` now reads as `block-first`: its one effect, the model beside a valid
block, is what R2 ends. `extract.audit_rate` is unchanged (it logs and spools nothing).

### What the model is shown, and what is dropped (R3, R4)

`session_asks(sid, snapshot_path=None, now_ms=None)` replaces `recorded_asks` and returns `{rows,
closed, next, threshold, cold}`: the session's agent asks from `session_items` (a cold session's from its
file), its closed asks (`snapshot.json` `asks[sid].closed`; a cold session's built from its file with
`closed_entry`; an older snapshot's dismissed rows alone), its handle counter `next`, and the threshold
(the snapshot's, else `config.json`'s). `MAX_OPEN` and `MAX_DISMISSED` went. `recorded_of` takes every
row not closed (highest handle first) and every closed entry of the last 7 days (`RECORDED_DAYS`), and
`user_text` lists the first 40 (`MAX_SHOWN`) under `RECORDED ASKS (already in ledgr for this session;
never list one again):` as `<handle>: <text, 200 characters>`, no state and no origin (`RECORDED ASKS:
none` when there are none), in place of OPEN ASKS and RECENTLY DISMISSED: a state invited "closed, so
new".

After the validator (`known`: every recorded handle), `drop_recorded(asks, prose, rec)` drops, first
match, each with a reason in `res["dropped"]` (at most 10, `MAX_DROPPED`) and `dropped=N` on the Stop's
`hook.log` line:

| Order | Dropped when | Reason |
|---|---|---|
| 1 | its level is `optional` | `optional` |
| 2 | the model marked it `repeat_of` a recorded handle | `marked A5` |
| 3 | its `norm_key(text)` is a recorded ask's | `same text as A5` |
| 4 | its text holds a token `A<n>` (`HANDLE_TOKEN`, not inside a longer word) with `1 <= n < next`, or, without a counter, a recorded handle | `names A5` |
| 5 | its verified quote is in the message but not in `outside_fences(prose)` (fenced blocks and block-quote lines removed) | `fenced` |

A candidate whose quote did not verify is kept. In the session, the agent's own prose naming open
handles (an audit table) fed the re-raise that rewrote declared asks; rows 2 to 4 end it here, and the
store refuses a model event's marks again (`BUILD-NOTES-mod.md` 23).

### The prompt

`extract-system.txt`, whole (Asks.md 8.1 holds the same text): an offer or a suggestion is no longer an
ask (this reverses 2026-11-05's "offers are extracted as optional"; `asks.schema.json`'s `level` enum is
`blocking`, `needed`), nor a status line, a decision the agent only leaves open or hands over ("merging
is your call"), a step for someone else or another session even when the work waits on it, anything
inside a code fence or block quote or written for another reader, a conditional or future step, text
saying nothing is needed yet, a wait on the agent's own subagents or tools, or a mention of a recorded
ask; one procedure is one ask, its steps in the summary. The model is told that what it returns is
shown as an unconfirmed guess, so "when unsure, leave it out". 1,084 words before, 1,218 at 696c81c,
1,312 after 4052344. `ledgr_asks.py` is unchanged: a block and the tool still accept `optional`.

Live (real Haiku calls through `run-extract-fixtures.py --live`, under two cents in all): the first
three runs of the new prompt passed 10 of the corpus's 13 live cases and returned no offer for the
changed fixtures; three came back on every run (a status line worded "your call", a third party's
sign-off, one procedure returned in two parts), and `reask` returned nothing yet failed its
`dropped_min`, the model leaving the recorded asks out where the fixture expected a mark. 4052344
tightened three rules (`decide` needs the decision "before it can go on or call the work finished"; a
step for someone else stays status "even when the work waits on it", never turned into "get X to
approve"; one procedure is one ask "in one list or spread over the message, a later clean-up step
included") and `reask` now requires `count: 0` alone; four runs after it: 12 of 13, the five changed
fixtures 5 of 5. Still missed on every run: `procedure-cleanup-step`, a numbered list of two steps
returned as two asks; its expectation stands, and since 3770437 such a pair is two uncounted candidates
that lapse.

### The note at the next prompt (R5), in place of the reinjection

| Part | Where | What |
|---|---|---|
| The mark | `claude_extract.py` `note_due`, `ledgr_map.py` `mark_unconfirmed` | handoff not `prose`, `instruct_reinject` not false, `source == "model"` and at least one ask after the drops: `unconfirmed_pending` (the turn) on the session record, at the Stop (`hook_mode`) and, since 14cfa66, after a `--retry` (`retry_mode`, `hook.log` "… (retry)"). Any level: what the model found is a candidate whatever its hint. Replaces `reinject_due` / `mark_reinject` (a blocking ask only, a reply without a block) |
| Due | `claude_hook.py` `prompt_turn` | a real prompt, the space on, the mode not `prose`, `instruct_reinject` not false, and the record marked (`unconfirmed_pending`) or its `asks_note` not 1 (once per session, so the candidates the upgrade's migration made are named at a session's first real prompt). Since 14cfa66 only a `snapshot.json` that exists and parses as an object (`snapshot_readable`) uses the note up: then the mark is taken (`take_unconfirmed`), the note printed and the record gets `asks_note: 1`; with one missing or unreadable nothing is printed, the mark (and the first prompt's note) wait for the next prompt, and `hook.log` says "snapshot.json missing or unreadable, the mark kept for the next prompt" (before, the mark was taken and nothing named) |
| The text | `print_note`, `ledgr_extract.unconfirmed_note(sid)` (imported only there), `lib/asks-note-unconfirmed.txt` | the file's first paragraph, one line `- A14: <text, 140 characters>` per unconfirmed ask of the session (`unconfirmed_rows`: newest `createdTurn` first, then the higher handle; at most 8, `NOTE_MAX`, then `- and N more: open_asks lists them`), its second paragraph; 95 words around the lines. No unconfirmed ask, or a snapshot missing, unreadable or from a writer that keeps none: nothing printed. A failure is logged and never fails the prompt |
| Order | `prompt_turn` | the landing; a changed handoff mode's wording; then the note. One `hook.log` line `asks_note <sid> turn=N items=K (after turn M)` or `(first prompt)` |
| Prose, off | | In `prose` the mark is taken and nothing printed: nobody tells the agent, and the lane is the person's alone (the fold, Promote, Done, the lapse). An off space drops the mark (`unconfirmed_pending=None` where `reinject_pending=None` stood) |
| SessionStart | `start_session` | prints the instruction as before and keeps the mark for the next prompt (it used to clear `reinject_pending`, the instruction being in context again) |

`instruct_reinject` keeps its name and default (`true`) and now switches the note; the whole instruction
is printed at SessionStart and after a handoff change only. `ledgr_map.handle()` drops a record's
`reinject_pending` at its next write. The hook's cost: one read of `snapshot.json` at a session's first
real prompt and at each prompt after a marked turn; no other prompt reads it. Seen live on the older
build while this was built, in the lead's own session: after a status reply mentioned a declared needed
ask, the extractor rewrote it as blocking (reworded, its options wiped), and the hook then reprinted the
whole instruction.

### The settle, once (R6)

`tool_asks(decl, sid, turn, text)` takes only the entries `unsettled(decl)` gives (a `v: 2` file: those
whose `settled` is not true; a `v: 1` file: every one), validates each by itself (the limit of 20 is
per call, not per turn) with `known` = every handle of `session_asks` (rows and closed), and keeps a
declaration's options, else the writer's item's. `extract()` adds `settle` (the entries taken, `v: 2`
only); `claude_extract.py` `hook_mode` and `retry_mode` pop it before spooling the `asks` event, then
call `settle_declared(sid, turn, settle)`, which marks `settled: true` on each entry still exactly one
of those, under `C.Lock("mcp-" + sid)` (an entry a later call replaced meanwhile stays unsettled; a
`v: 1` file is never changed). `--dry-run` pops it and settles nothing. A second Stop of the same turn
(a `!` reply starts a reply and a Stop with no UserPromptSubmit, so one ledgr turn can hold several
replies; in the session one held three) re-emits nothing already settled: its turn text may hold only
the later reply, and a quote verified once is not checked again. A block in the same reply still wins.

### The server (`bin/mcp/ledgr_mcp.py`)

`bin/mcp/README.md` has every field. In short: `mark_turn` (above); the turn file `v: 2`, the union of
the turn's declarations (`merge_entries`: by `repeat_of_handle`, else `norm_key(text)`, replaced in
place, else appended; since 14cfa66 an ask whose effect is `raised_again` appended as a fresh entry with
no handle yet, the entry that held the closed handle out and that handle in `withdrawn`; `fill_handles`
for a pending one; `withdraw` for a handle `resolve_asks` closes;
`turn_entries` reads a `v: 1` file as `v: 2`); every event `replaces_turn: false`, an empty `items`
spooling nothing; `turn_declared` and a pointer that counts it; each item's `effect` and `repeat_result`;
`resolve_asks`' `results` per handle through `ledgr_extract.lookup_handle` (rows, `closed`, `next`,
below it `archive_lookup`, 24 files and 4 MiB at most); `open_asks`' rows by verdict, `closed`, `totals`,
`MAX_LIST` 40; the session's `unconfirmed` (8 in `declare_asks` and `resolve_asks`, 20 in `open_asks`,
origin `extracted`, `ORIGIN_WORDS`); and `result(name, data)`: the text is `render(name, data)`, with
`warnings` (`writer_stalled`, `writer_behind`, `handles_pending`, `cold_unreadable`,
`synthetic_session`, `not_checked`), `do_next` (four fixed sentences) and `explain` carrying what only
the text used to say. In the session the model received `structuredContent` alone (`text_result` at
a6f52bc), so every text-only warning was lost.

### One verdict in Python (R9)

`ledgr_extract.verdict(it, threshold)` returns `{state, counted, level}`: what `snapshot.json` wrote for
the item (`store.js` `snapshot()` writes `itemVerdict`'s `state`, `counted` and `level`), else, for an
item without them (a snapshot from an older writer, a cold file's item, which the writer never
rewrites), `itemVerdict`'s rule computed at `threshold` (`VERDICT_STATES`). It is the one place Python
computes a verdict; `threshold_of`, `suggestion`, `state_of`, `verdict_of`, `OPEN_STATES` and
`recorded_asks` went in 0a8cf1a. `closed_how` mirrors `store.js` `closedHow` and `closed_entry` builds a
closed entry as `snapshot()` does. `test_seams.mjs` e holds `verdict` (on a snapshot stripped of `state`
and `counted`, and on a cold file's items) equal to `itemVerdict`, and `closed_how` to `closedHow`.
`SNAPSHOT_STATES` and `snapshot_copy` keep `unconfirmed`.

### Wording

The two instruction files (Asks.md 8.2): "then end your reply with the pointer line it returns: write
that line only when the tool returned it in this reply", and five lines at the end on the additive
declare and on unconfirmed items (ledgr 596 to 687 words, both 534 to 625, `wc -w`). The server's
`INSTRUCTIONS`, `ITEM_SCHEMA`'s `repeat_of`, and the `declare_asks`, `resolve_asks` and `open_asks`
descriptions (Asks.md 8.3); the instructions are 2,362 characters, inside Claude Code's 4,096 and over
the 2,048 that applied before v2.1.296 (checked in the Claude Code docs), where their last sentences
would be cut; `test_mcp.py` holds them under 4,096. `asks-instruction-off.txt` and `-space-off.txt` are
unchanged. `ledgr_config.py`'s comment on `instruct_reinject` says what it switches now; the installer's
question on the closing list said "one reminder after a missed blocker" until the documents' commit, which
changed that one sentence (`setup/ledgr_setup.py`: after a reply the extractor read a possible ask in, the
next prompt names the unconfirmed items once; no test pins it).

### The corpus

`mods/ledgr/fixtures/corpus/`: 32 cases (23 from 96f888d, 9 from 14cfa66), invented texts in a neutral domain (a recipe site; nothing of
the session's own text), each a reply, the asks declared in and before its turn, the extractor's output
as scripted, and the ledger, the `open_asks` result and the panel's counts expected after;
`fixtures/corpus/at.json` (`{"at": 8}`; 8 is the review's commit) says which commit of the plan the code is at, and a case must
fail before its `green_from` and pass from it on. `bin/tests/test_corpus.mjs` (with `corpus_extract.py`
and `test-corpus.sh`) drives the real `store.js` as its own writer, the real MCP server over stdio and
the real Stop path (`claude_extract.hook_mode`, with `providers.call` replaced by the case's scripted
output) on a scratch `ledgr-data`; from `at` 7 every case also asserts that the panel's counted handles,
the chip and `open_asks` agree. It joined `run-all.sh` at 0a8cf1a: `corpus: 23 cases at 7: 23 passing,
0 failing as expected` (0 passing at 1, 5 at 2, 8 at 3, 17 at 4, 19 at 5, 22 at 6); since 14cfa66
`corpus: 32 cases at 8: 32 passing, 0 failing as expected`. The review verified on its own that at
96f888d all 23 first cases fail for the behaviour each names and at 0a8cf1a all pass. Its nine cases:
`effect-confirmed`, `effect-reopened`, `effect-revised`, `effect-same-turn` (`green_from` 7: each
`declare_asks` effect, behaviour already sound), `legacy-guess-declared`, `legacy-guess-reopened`,
`redeclare-after-done`, `redeclare-closed-repeat-of`, `revise-then-old-wording` (`green_from` 8: each
fails on 0a8cf1a). The live layer,
`python3 -I -B tests/run-extract-fixtures.py --live --corpus [case…]`, sends each case's `live.reply`
step through `extract.sh --dry-run` against a snapshot built from the case and checks `count`,
`none_matching` and `count_max` (new); on demand only. Fixtures: `offer` and `closer` expect no ask;
`mixed` and `politeblocker` `levels_only` blocking and needed and no offer (`none_matching`); `reask`
`count: 0`.

### Tests

`test-hooks.sh` 235 to 259 (the gated turn: a turn file with no asks gives `source: "tool"` and the fake
provider no request; the note: a model-found ask of any level marks, the next real prompt names the
candidates of a scratch `snapshot.json` once, newest first, at most 8, a text cut at 140, `instruct_reinject`
false marks nothing, SessionStart keeps the mark, `prose` prints nothing and takes an old mark, the order
after a handoff change, an unreadable snapshot printing nothing; the `v: 2` settle, a second Stop
re-emitting nothing), 264 since 14cfa66 (`--retry` marking the session as the Stop does; no
`snapshot.json`, or one that does not parse: nothing printed, the mark and the first prompt's note kept,
`hook.log` saying so, the next prompt with a readable snapshot naming the candidate). `test_mcp.py` 181 to
264, 266 since 14cfa66 (a text declared again after the person's Done: `raised_again` under a new handle,
the turn file's fresh entry holding it, the closed one withdrawn, `turn_declared` and the pointer counting
the new one, the Stop re-emitting the new entry alone; the fake writer writes the verdict as `snapshot()`
does; `bin/mcp/README.md`, Tests). Always run them as
`python3 -I -B` and start the shell suites as written: a `__pycache__` or `.pyc` under `bin/` fails
`test_mcp.py`'s "no bytecode in the mod folder", and a run of a `bin/lib` module without `-B` leaves one
there (learned on this build).

### Known limits

- In `prose` mode nothing tells the agent, so a session there shows no open ask of its own making any
  more: what the extractor finds waits unconfirmed for the person and lapses after a turn (Asks.md 12.5,
  R5 as written).
- The text match for a closed ask (R3's "closed within 7 days", drop row 3 and the store's model-path
  drop) holds only while the store or the snapshot keeps the ask: a resolved ask leaves `store.json`
  after `retention_days` (3 by default). The handle check (row 4) covers every handle ever issued,
  through `next`. A miss costs one candidate that lapses.
- The model still splits a numbered procedure of two steps into two asks (`procedure-cleanup-step`).
- The archive search is bounded and skips legacy month files and `handleWas`: past the bound an
  archived handle reads `not_recorded`.
- A block that does not parse does not gate, so such a reply still goes to the model.
- Found by the review and recorded, not fixed (14cfa66): a guess whose text holds a token such as "A4"
  for another reason is dropped as naming a handle (row 4); in the rare turn whose `snapshot.json` cannot
  be read the note names nothing and keeps its mark, and a candidate can lapse at that turn's end without
  having been named; `open_asks` on a session still cold from before the upgrade reads its file, which the
  migration has not touched, and counts its model-made open asks until it thaws, while the panel's merged
  view shows them as candidates.
- Not seen live: the gate and the settle on a real exchange. The note at a session's first prompt naming the
  migration's candidates was seen after the install ("Installed, seen live", below).

### The review (14cfa66), the Python part

The outside review (`BUILD-NOTES-mod.md` 23.10 has the whole) found three faults on this side, each pinned by
a check that fails on 0a8cf1a: `declare_asks` of a text whose ask the person had just marked Done returned
no pointer and an empty `turn_declared`, because the turn file's entry still held the closed handle
(`merge_entries` now takes a `fresh` set, the ids of the asks whose effect is `raised_again`: each is appended
with no handle, the entry with the closed handle goes and its handle joins `withdrawn`, and the fill after
the wait gives the new entry the new item's handle); the note took its mark when `snapshot.json` was missing
or did not parse and named nothing (`snapshot_readable`, above); and `--retry` never marked the session
(`retry_mode` calls `note_due` and `mark_unconfirmed` as `hook_mode` does).

## Asks below the threshold: a setting, the Python side (2026-12-07, 7278ab8)

Jesse, on the asks his panel folds away: "I see a TON of asks that fall below the threshold of my current
setting. All that's doing is cluttering the view and those will _never_ get reviewed"; on a rule that nothing
below the threshold be recorded, "make it a setting maybe?". The contract and the builder's readings are
`docs/design/Asks.md` 13; the settings row is `BUILD-NOTES-detail.md` 21.6.

- The key, `config.json` `extract.belowThreshold`: `"fold"` (the default: recorded and shown folded, as
  before) or `"drop"`; exactly `"drop"` is drop. `ledgr_config.py`: `below_threshold(cfg)` (the one reader),
  `threshold(cfg)`, `below(level, threshold)`, `blocking_only(cfg)` (drop at threshold `blocking`). Not among
  the defaults the hooks write into a new `config.json`: a missing key is fold, and a default written into
  every new file would stay there if the default ever changed (the `retention_days` lesson).
- With `"drop"`, nothing new below the threshold is recorded; nothing already recorded is touched.
  `ledgr_mcp.py` `t_declare` holds back an item below the threshold whose effect would be `new`,
  `raised_again` or `confirmed` (`BELOW_EFFECTS`; not spooled, not in the turn file) and applies one that
  revises a recorded ask (`revised`, `reopened`, `same_turn`) whatever its level; every `declare_asks` result
  carries `below_setting` and `setting` (`result()`, `setting_of`, `setting_now`), and `do_next` begins with
  `DO_NEXT_BELOW` (`bin/mcp/README.md` has every field). `ledgr_extract.extract()` step 3 drops a block's items
  below the threshold before spooling (`{"text", "reason": "below setting"}` in `dropped`; none left,
  `source: "skip"`, `gate: "block"`, still no model call), with no revise exemption as first built (9604d73
  added one, below); `drop_recorded` gains row 2, `below setting`, after `optional`. The threshold held against
  was the verdict's as first built (the snapshot's, else `config.json`'s: `verdict_threshold`); 9604d73 reads
  `config.json`'s (below).
- The session told (`claude_hook.py` `start_session`, `blocking_only_told`): with drop at threshold
  `blocking`, SessionStart prints `lib/asks-instruction-blocking-only.txt` (32 words: "The user's ledgr setting
  keeps only what blocks you. Declare only blocking items. Anything else the user should do or decide, say in
  one line of prose and do not declare it.") after the mode's wording; a running session gets it once at its
  next real prompt when the state turns on (again after a wording printed at the same prompt), and
  `asks-instruction-blocking-only-off.txt` (12 words) once when it turns off. The record's
  `instruct_blocking_only` (true, or absent) is what the session was last told, beside `instruct_mode`; a
  record never told carries no key. Never in `prose` (a mark left from before goes, unprinted) or an off space;
  nothing at `needed` or `optional`, where no producer makes an ask below the threshold any more. The hooks
  read the threshold from `config.json`, not the snapshot. Order at a prompt: the landing, a changed mode's
  wording, the blocking-only text or the off line, then the note.
- The server's `INSTRUCTIONS` and the tool descriptions are unchanged: the tool result carries the rule, so
  the agent adapts at the moment it declares, even after a change mid-session.
- Tests: `test_mcp.py` 266 to 291 (`below_setting_section`, and every `declare_asks` result of the suite
  carrying both fields); `test-hooks.sh` 264 to 285 (section "blocking only": both texts word for word,
  SessionStart in each mode, an off space, at `needed` and with no key, a running session turned on, off and
  on, a handoff change while on, `prose` and back, a resume after it turned off, a session first seen at a
  prompt); the corpus gains six cases, each failing on 7108117's code (`below-setting-*`): `corpus: 38 cases
  at 9: 38 passing, 0 failing as expected`.
- Known limits: nothing recorded before the switch changes (a needed ask recorded at `blocking` stays a folded
  suggestion until someone closes it). Installed 2026-12-07; the setting not yet switched to "Not recorded" live.

## The second outside review, the Python side (2026-12-07, 9604d73)

A reviewer went back over 14cfa66 and 7278ab8; its own scripts verified five of its six first findings fixed. One
was half fixed and four smaller faults were new, all fixed in 9604d73, each with a check that fails on 7278ab8
(`docs/design/Asks.md` 6 and 13.8; the store's part is `BUILD-NOTES-mod.md` 23.11).

- The note, half fixed before: a candidate could still lapse before the agent was told of it, because the hook
  read a `snapshot.json` that was readable but behind the writer (the turn's `asks` event not applied yet), named
  nothing and took its mark. Now `ledgr_map.mark_unconfirmed` writes `unconfirmed_pending: {"turn", "at"}` (the ms
  the mark was made, after the turn's `asks` event was spooled; `mark_of` reads an older build's number or `true`
  as made at 0), and `take_unconfirmed(sid, upto=updatedAt)` takes it only when the snapshot's `updatedAt` is at
  or after `at`; an older snapshot names what it holds and keeps the mark for the next real prompt.
  `claude_hook.py` `note_pre` decides whether the note is due and, only then, reads `snapshot.json` once
  (`ledgr_extract.note_read`: `{readable, updated_at, rows}`, imported there alone) before the prompt event is
  spooled; `prompt_turn` prints from those rows (`print_note(rows)`, `note_text`) and takes the mark.
  `snapshot_readable` and the old `print_note(sid)` went. The prompt event (`ledgr_spool.prompt`, through
  `ledgr_map.handle`'s fields) carries `noted`, every candidate handle the read found (all, not only the 8
  printed; `[]` when none was read), and `notes: true` when the session names candidates at a prompt at all (the
  space on, the mode not `prose`, `instruct_reinject` not false); a local prompt carries neither. The store then
  lapses a candidate only after a note named it. Measured by the builder at a load average of 7.5, 30 runs each:
  the prompt hook with no note due 81.5 and 93.9 ms (median), the 7278ab8 build 79.0 and 99.8 ms; with a note due,
  89 to 93 ms. No other prompt reads `snapshot.json` or imports `ledgr_extract` (`test-hooks.sh` counts the reads).
- Under `"drop"`, a block dropped a re-raise of an answered ask that the tool reopened: `extract()` step 3 now
  keeps a block item below the threshold whose text (`norm_key`) is that of a recorded ask of the session that is
  open, deferred or answered (`revisable_keys`); one with a candidate's text would confirm it and is dropped, as
  the tool holds it.
- The hold read the snapshot's threshold, so a threshold lowered while the writer was behind held back items at
  the new one, lost to the ledger: `hold_threshold(cfg)` gives `config.json`'s `extract.threshold` with drop and
  `None` with fold, for the tool, a block and the extractor (`drop_recorded(…, hold=)`); `setting_of(cfg)` reports
  it. The verdicts of recorded items keep reading the snapshot's. `verdict_threshold` went.
- `resolve_asks` reported `A04` as `not_recorded` though A4 existed: `ledgr_mcp.norm_handle` drops a number's
  leading zeros (`A0` stays), and `norm_repeat_of` reads a `declare_asks` item's `repeat_of` the same way.
- Tests: `test-hooks.sh` 285 to 301 (the mark's shape and time, a stale snapshot keeping the mark with and
  without a candidate in it, a fresh one taking it, an older build's mark, `notes` and `noted` in `ledgr`, `prose`,
  with `instruct_reinject` false, at a local prompt, with an unreadable snapshot and with ten candidates, and no
  read or import when no note is due); `test_mcp.py` 291 to 299; the corpus gains `below-setting-block-reask` and
  `below-setting-threshold-lag` (its runner a `config` step), and the store's `revised-old-wording-guessed`:
  `corpus: 41 cases at 10: 41 passing, 0 failing as expected`.
- Known limit: where no note is expected (`prose`, `instruct_reinject` false) a candidate still lapses unnamed, as
  designed; where one is, a candidate not named waits exactly one extra turn and then lapses, named or not (the
  store's `waitedTurn`, 9d1ffae, after a third check found the wait unbounded for a candidate whose mark was dropped:
  `BUILD-NOTES-mod.md` 23.11). Installed 2026-12-07; the note and the hand-over seen live (below).

## Installed, seen live (2026-12-07)

Installed at 17:43 from c2367a1 on the owner's word ("please install the latest, update docs and determine if this is
fit to push public") with the maintainer's answers file (`./install.sh --yes --answers
examples/personal-overlay/answers.local.json`): the hooks and the MCP server were already registered for both config
folders, the installer's run of the offline suite passed on the installed copy (hooks 301, MCP 299, the corpus 45 of
45), the doctor was healthy before and after. Its extraction line before the install: "last 200 turns: 52 declared by
the agent (block 0, tool 52), 148 extracted by the model". Read from `hook.log` and the store, not from any ask's text:

- The note at a session's first prompt (Asks.md 6): within four minutes two sessions took a turn, and each one's first
  prompt printed the note (`asks_note … items=8 (first prompt)`); the prompt events' `noted` covered every candidate
  of the session (each got `notedTurn`), and at those turns' ends 123 and 44 migrated candidates lapsed, none un-named.
  Two more sessions had been given the note and had not ended their turn.
- Not seen: the MCP server's new results in a live session (a running session keeps the server process it started
  with until `/mcp` or a resume; the hooks are new at once; seen the next day, 2026-12-08, in the lead's own resumed
  session only, `resolve_asks` with `results` per handle and `declare_asks` with `turn_declared`, `totals`, `setting`
  and `below_setting`: `Asks.md` Section 12); a new extraction's candidate in any session but the lead's own
  (there one was seen whole: `hook.log` `extract … source=model asks=1 … dropped=1`, `unconfirmed_pending`, then
  `asks_note … items=1 (after turn N)` at the next prompt, and its lapse at that turn's end; a second was confirmed
  under its handle by a declaration of its text); the gate on a turn with a ledgr tool call; the blocking-only text (the setting is at its
  default). Not pushed.

## Plain words and the checklist (9ffc8b8, c7197db)

Two rules for what an agent declares, added after the install of 2026-12-07 from live examples the owner showed: an ask
whose text opened with the agent's own id, and seven asks in one turn that were one job. The contract is
`docs/design/Asks.md` 14 (plain words) and 15 (one ask per decision); every example in them, in the tests and in the
corpus is invented. Python side only; nothing in the store, the writer or the panel changed.

- The words: one paragraph in each of `bin/lib/asks-instruction-ledgr.txt` and `-both.txt` after "Each item must stand
  on its own" (plain words), and a second right after it (one ask per decision, a numbered checklist in the summary).
  `ledgr_mcp.py` `ITEM_SCHEMA`: the `text` description ("One line: … in plain words … The first 50 characters must
  carry the request.") and the start of the `summary` description ("Begin with the request itself."); one sentence in
  the `declare_asks` description. 687 to 828 words (`ledgr`), 625 to 766 (`both`); the description 1,268 to 1,378
  characters, so `test_mcp.py`'s cap on it went from 1,300 to 2,048. The server's `INSTRUCTIONS` and the extractor's
  prompt are unchanged: a clause tried in the prompt's `text` bullet fell a live run from 12 to 10 of 13 (the model
  wrote "(A5 already recorded)" after a text, since "id" there already means a recorded handle) and was taken out.
- The hints, in the result only (not in the spooled event, the turn file or the store): `text_hints` on an accepted
  item's row (`text_hints`, `lead_id`, `ID_LIKE`, `LEAD_WORDS`, `LABEL_LEAD`, `HINT_WORDS`, `hint_note`), one note each
  naming the handle to revise with `repeat_of`; `turn_hints: ["many_asks"]` and `MANY_ASKS_NOTE` when `turn_declared`
  after the call holds more than `MANY_ASKS` (3). One `mcp.log` line for each.
- Tests: `test_mcp.py` 299 to 313 (`plain_words_section`) to 322 (`many_asks_section`); `test-hooks.sh` 301 to 303 (both
  wordings carry each paragraph word for word, in order); the corpus's `text-opens-with-id`, `text-id-revised-plain`
  (green from 12), `many-asks-hint`, `many-asks-one-checklist` (green from 13), `at.json` 13.
- Limits: a nudge, never a refusal, so an agent may ignore it and the ask stands as declared; an id in lower case
  (`wp-0102`) is not caught, since `[A-Z]+-\d+` needs capitals and `utf-8` must not match; no hint for a block's items or
  the extractor's candidates, since only a tool result reaches the agent in the turn; ledgr merges nothing, the agent
  revises one ask and withdraws the rest with `resolve_asks`; the summary's limit stays 1,000 characters
  (`MAX_SUMMARY`, `LIMITS.summary`), so a long checklist must be terse or split; not seen: any agent's ask written under
  the new rules.
- Changed since: bb6fa26 (`Asks.md` 17) moved the checklist out of the summary for a declared ask. The paragraph now
  ends "and its checklist holds them, one short line each (in a block: a numbered list in the summary)", the
  `declare_asks` description's sentence and `MANY_ASKS_NOTE` say "one line each in its checklist" (829 and 767 words,
  1,368 characters), and a block still takes a numbered list in its summary.

## The list-back (2026-12-10)

The contract is `docs/design/Asks.md` 18 (what was built against it is 18.8). Nothing showed the agent its own open
asks: a tool result gave their count (`totals`), `open_asks` listed them only when called, and after a compaction the
agent might not remember having asked, so an ask its later work made moot stayed until the person closed it. The
list-back hands the agent its open asks of earlier turns at the moments it can act on them, with one rule: withdraw
what you no longer need, with a note saying why, and never one because it is old. No model call anywhere; nothing new
in the store (a withdrawal is an ordinary `resolve_asks`: `resolvedBy: "agent"`, the note as `resolvedNote`).
Python side only: no JavaScript, no installer change.

### Which asks (`bin/lib/ledgr_extract.py`)

- `still_open_rows(sid, items, threshold, turn)`: the session's agent asks whose verdict (`verdict`) is `open`, so
  counted, made in a turn below `turn`; `asked_turn(it)` is `createdTurn` (it never moves; `anchor.turn` moves on a
  revision), else the anchor's turn for an item without one, else 0. Oldest first (`asked_turn`, then the handle's
  number). Candidates, suggestions, deferred, answered, rejoining and closed asks are not among them.
- `still_open_of(sid, items, threshold, turn, exclude)`: the first `STILL_OPEN_MAX` (8) as rows `{handle, level,
  asked_turn, turns_ago, text}` (level the verdict's, the text squashed and cut at `STILL_OPEN_TEXT`, 100, with no
  ellipsis, as the candidates' note cuts at 140), and the number past them.
- `still_open_lines(entries, more)`: "- A12 (needed, turn 9): <text>" per row and "- and N more: open_asks lists
  them". One function for the hooks' note and the tool results' text.
- `listback_read(sid, turn, pre=None)` and `listback_text(entries, more)`: the note's read (the rows at `turn`; a cold
  file that cannot be read gives none) and its text, `bin/lib/asks-note-open.txt` with `{items}` filled (61 words
  around the items, three lines, as 18.3 gives them).
- `note_read` returns three more keys when `snapshot.json` was readable, `items`, `threshold` (`threshold_of`) and
  `cold`, so the list-back at the same prompt reuses that read; `extract()` is untouched.

### At a prompt (`bin/adapters/claude/claude_hook.py`)

- `prompt_turn`, in the branch of a space that was on and is on, after the landing, a handoff change, the
  blocking-only text and the candidates' note: `listback_prompt`. Due (`listback_due`) when the mode is not `prose`,
  `asks.listBack` is not false (`ledgr_config.list_back`), and the prompt's turn less the later of the record's
  `listback_turn` and `last_tool_turn(sid)` is `LISTBACK_EVERY` (5) or more. `last_tool_turn` is one `os.listdir` of
  `mcp/<safe sid>/` (the folder named by the same rule as `bin/mcp` `safe()` and `ledgr_extract.safe_name`, written
  out here so the hook does not import `ledgr_extract` to name it), the highest `<n>.json`. No record value and no turn
  file read as 0, so a session gets the list at its fifth turn, or at the first prompt of a long session after the
  upgrade.
- Due: when the candidates' note read `snapshot.json` at this prompt, that read is reused (one read serves both);
  when it was due and its read failed, nothing is read again (nothing printed, nothing set, one `hook.log` line);
  when no `snapshot.json` exists, nothing is imported or read (one line); else `ledgr_extract` is imported and the
  file read once. Rows: printed, `listback_turn` set to the prompt's turn. None (or a cold file that cannot be read):
  nothing printed, `listback_turn` set all the same. Unreadable: nothing printed, nothing set. `hook.log`:
  `<t> listback <sid> turn=<n> at prompt items=<k>` (with `more=` when some were not named).
- Not due: nothing more read or imported than before, which `test-hooks.sh` holds by counting the reads of a prompt
  in a process of its own (`lbreads`).
- The prompt event's `noted` and `notes` stay the candidates' alone; a local prompt never prints it.

### At a session start

`start_session`, the space on and the mode not `prose`, after the wording and the blocking-only text, at source
`compact` or `resume` and with the switch on: `listback_start`. The rows are every open ask asked at the record's
turn or before (`listback_read` at the record's turn plus one): compaction can come in the middle of a turn, and
after a resume the next prompt is the next turn. `listback_turn` is set to the record's turn whenever the snapshot
was read, rows or none, so the next prompt is not due. `startup`, `clear` and `fork` print nothing more.

### In the tool results (`bin/mcp/ledgr_mcp.py`)

- `still_open_data(sid, sa, turn, exclude, cfg, unreadable)`: `still_open`, `still_open_more` and, only when the list
  is not empty, `still_open_rule` (`STILL_OPEN_RULE`, the contract's sentence), from the `session_asks` read each
  tool makes after its wait. `{}` with `asks.listBack` false.
- `still_open_exclude(st, rows, resolved, declared)`: what this call resolved (by name: the snapshot may lag), every
  handle in `turn_declared`, this call's item rows and the asks they name (`repeat_of`), and every entry of the turn
  file with the ask it names (`repeat_of_handle`). The last two go beyond 18.2's words: with the writer behind, a
  revision of an earlier ask has no handle yet, so `turn_declared` and the rows' `handle` do not hold it, and the
  earlier ask would be listed beside its own revision.
- `[]` when `cold_broken(sa["cold"])` (the server's read failed or the writer's fault is set) or the call's event was
  held (`kept`).
- `render_declare` and `render_resolve` add `still_open_words(data)`: "Still open from earlier turns:", the lines,
  the rule; in `declare_asks` before `do_next` and the pointer, which stays last; in `resolve_asks` at the end.
- `totals`, `notes`, `do_next`, `turn_declared`, `open_asks` and an off space's result are unchanged.

### Words

- Both instruction files, after "call resolve_asks with those handles before declaring anything new.": "Do the same,
  with a note saying why, for an ask your own work has since made moot: you no longer need its answer. Never withdraw
  one because it is old." 829 to 860 words (`ledgr`), 767 to 798 (`both`).
- `INSTRUCTIONS`, after the `resolve_asks` sentence: "Withdraw an ask your own work has since made moot the same
  way, with a note saying why: you no longer need its answer. Never withdraw one because it is old." 2,362 to 2,519
  characters (443 to 474 words), inside 4,096.
- The `resolve_asks` description, as 18.5 gives it: 572 to 674 characters, under 700.

### Tests

- `test_mcp.py` 363 to 387: `list_back_section` (the library; both tools with the fake writer applying and with no
  writer; the cap; none; an unreadable cold file; the switch off and only exactly false), and the two wording pins the
  contract's words changed (the instructions' sentence, the `resolve_asks` description word for word).
- `test-hooks.sh` 303 to 336: a section at the end (the note's file; due, not due inside five turns, not due after a
  turn file, a local prompt, both notes due and their order, the prompt event unchanged, none, the cap and the cut,
  `compact`, `resume`, `startup` and `clear`, an unreadable and a missing snapshot, the candidates' failed read not
  repeated, `prose`, an off space, the switch off, the reads and imports of five prompts, both wordings). Three
  earlier checks changed their expected output, since `snapw`'s snapshot holds an open declared ask of turn 1 (A90)
  and the list-back now names it: the compact with a mark (the instruction, then the list-back), and two prompts at
  turn 5 (the candidates' note, then the list-back; the list-back alone).
- The corpus: `listback-declare` and `listback-resolve-moot`, green from 16 (`at.json` 16): both fail on the server of
  e1c770c and pass on this build; 55 of 55 at 16.

### Limits

- It rests on the agent doing as told: nothing checks that a withdrawal was right; the person's Reopen is the way
  back.
- "Five turns since a tool call" counts any ledgr tool's turn file (`parked_questions` and `open_asks` mark the turn
  too), as 18.3 says, though `parked_questions`' result carries no list.
- Where no `snapshot.json` exists (no writer has run), a due prompt writes one `hook.log` line at every prompt until
  one does.
- The off-to-on prompt prints the mode's wording and not the list-back; the next due prompt does.
- Not seen live: the note in a real session, an agent's withdrawal under the rule, the tokens it costs.

## The hand-back

Built 2026-12-10 on branch `asks-hand-back`, the contract being `docs/design/Asks.md` 19 (19.6, the settings dialog's
two rows, is the JavaScript builder's). With `config.json` `extract.mode` `"agent"`, a reply that declared nothing goes
to no model: a pure test of its text decides whether it reads like a request to the user, and when it does, the Stop
hook's synchronous part prints Claude Code's Stop decision JSON, which hands the turn back to the agent once. With any
other value nothing of this runs and every earlier check passes unchanged. Every example in the tests and the corpus
is invented (the corpus's recipe site). Function names, not line numbers.

### Where

| Part | Where | What |
|---|---|---|
| The setting | `lib/ledgr_config.py` `turn_end(cfg)` | `"agent"` for exactly `agent`, `"none"` for exactly `block-only`, else `"model"` (block-first, always-model, missing, unknown: as `extract()` read the mode before) |
| The words | `lib/ledgr_config.py` `handback_text(cfg)`, `HANDBACK_MAX` (1,200), `HANDBACK_FILE` | `extract.handbackText` trimmed and cut, when it is a string with text; else `lib/asks-handback.txt` (unchanged) trimmed. Not among the defaults written |
| The text test | `lib/ledgr_handback.py` (new, pure, the standard library only) | `looks_like_ask`, `has_block`, `fill`, and the pieces `bounded`, `clean` (`_mask`, `_code_spans`), `units`, `sentences` (`_parts`, `_ends`), `needs`, `asks_question` (`asks_leave`) |
| The Stop | `adapters/claude/claude_hook.py` `handback`, `claim_handback`, `final_text`, `handback_out` (`HANDBACK_FORM`, `STOP_CONTEXT_SINCE`), called from `run` before the whole-turn read | below |
| The wrapper | `adapters/claude/stop.sh` | unchanged in what it runs: part A's stdout already reached Claude Code (only stderr goes to `hook.err`), and part A exits 10 on a hand-back, so the input file is removed and part B never starts; its header comment says so |
| The detached part | `lib/ledgr_extract.py` `extract()` | `reader = K.turn_end(cfg)` in place of the mode string: the audit runs only for `"model"`; step 4 gives `skip` for `"none"` (as before) and `skip` with `gate: "agent"` for `"agent"`. The tool gate, the length rule and a block come first, as before |
| The adapter contract | `adapters/README.md` (`hand_back`, optional), `adapters/claude/adapter.json` (`hand_back`) | an agent whose hooks cannot continue a turn has `block-first` and `block-only` only |

### The Stop, in agent mode (`claude_hook.handback`)

Called only for a Stop whose space is on (`run`'s `off`) and whose `turn_end` is `agent`; a subagent's Stop (`agent_id`)
never gets there (`run` returns first), nor a child's (`LEDGR_INNER`: `stop.sh` exits before Python). In this order, each
a log line `handback <sid> turn=<n> fired=0 why=<word>` when it stops the hand-back:

1. the handoff mode is `prose`, or the session has no record: no line, an ordinary Stop;
2. `stop_hook_active` is set (any true value): `continuing`;
3. the record's `handback.turn` is this turn: `again`;
4. another agent owns the terminal (`ledgr_map.owner_conflict`): no line; `handle()` ignores the Stop as before;
5. the final message (`final_text`: the input's `last_assistant_message` when it is a non-empty string, else the
   transcript's last assistant text of this turn, read backward by `last_assistant._turn_read`, and none when the
   transcript's last prompt has another `promptId` than the record's `prompt_id`) holds a ledgr-asks block at all,
   closed or not, parsed or not (`has_block`: `parse_block`'s two openings): `block`;
6. the text test is quiet (under `MIN_CHARS` included): `quiet`;
7. the turn has a turn file (`ledgr_extract.tool_declaration`, imported only here, once the test fired): `declared`;
8. the words are empty (the shipped file unreadable and no own text): `notext`;
9. `claim_handback` cannot record it (under the session's lock): `again` when the record already holds a hand-back for
   this turn (another Stop of the turn claimed it first), `stale` when the record is gone or at another turn (the
   word since the outside review; it was `again` for both).

Otherwise the record gets `handback: {turn, at, why}` first, then stdout gets `handback_out(fill(text, sentence))`, and
`hook.log` `handback <sid> turn=<n> fired=1 why=<need|question>`; `run` returns False (exit 10). Nothing else is
written: no turn text, no `pending`, no map write, the state as the prompt left it (`working`). A failure anywhere in
the decision, the reading of `extract.mode` (`K.turn_end`) included, is logged once (`handback <sid> failed: ...`) and
the Stop goes on as an ordinary one, whatever the mode (the reader sat outside the `try` until the outside review); a
print that fails leaves the claim (which only stops a second hand-back) and goes on as an ordinary Stop. Two guards
against a loop: `stop_hook_active`, and the record's turn, which also covers a Claude Code that would not set the flag
and a `!` reply's second Stop.

The output (19.4): `{"hookSpecificOutput": {"hookEventName": "Stop", "additionalContext": <text>}}`. The hooks page
(read through Context7, Stop decision control) says the conversation continues and the person sees "Stop hook says:
<text>", and names no version; Claude Code's CHANGELOG (through Context7, `anthropics/claude-code`) dates it to 2.1.163:
"Hooks: Stop and SubagentStop hooks can now return `hookSpecificOutput.additionalContext` to give Claude feedback and
keep the turn going without being labeled a hook error". `claude --version` on the build machine: 2.1.332. So the form
shipped is `additionalContext` (`HANDBACK_FORM = "context"`); `handback_out(text, "block")` gives
`{"decision": "block", "reason": text}` for an older Claude Code, chosen by editing that one constant. The installed
version is not read at run time.

Timing (the build machine, load about 5): a handed-back Stop, median 77 ms through `stop.sh` (the first
`ledgr_extract` import is in it, about 16 ms); the Stop after it, 53 ms; `looks_like_ask` on a 20 KB reply, 3 ms.

### The text test (`ledgr_handback.looks_like_ask`)

It never fires under `MIN_CHARS` (40, held equal to `ledgr_extract`'s) and returns `{fire, why, sentence}`. What it
reads is bounded first (`bounded`, since the outside review): the last `SCAN_MAX` (20,000; 60,000 as first built,
the extractor's `max_chars`, which the test no longer follows: an ask stands near a reply's end, a miss errs to
silence, and at 60,000 the worst shape cost about three times as much) characters, every run of one character longer
than `RUN_MAX` (16) cut to 16, and of what is left the last `SENTENCES_MAX` (300) sentences (`sentences` cuts units
from the last one back and reads none before). Then `clean`:
fenced blocks (``` or ~~~, closed or running to the end), indented code (a run of lines indented four spaces or a tab
after a blank line, not a list's), block-quote lines, table rows and the trailing lines that begin `ledgr:` (the
pointer) go; in each line left, inline code, double-quoted spans (straight or curly) and links' URLs are masked to
spaces of the same length, `*` too, and curly apostrophes made straight, so the sentence shown is the reply's own
words. `units` makes paragraphs and list items (a heading is a unit of its own; a unit's lines are joined once, at the
end); `sentences` cuts each after `.`, `!` or `?` and any closing marks, before whitespace, past the unit's list mark,
and a sentence is shown without its list mark, leading markup or bold marks.

Its cost is linear in what it reads, by construction, and what it reads is bounded, so no input costs more than a
few tens of milliseconds. As first built this was claimed and not true (the outside review, below): three patterns
backtracked without bound on runs of one character. Now inline code is found by one pass over the line's runs of
backticks (`_code_spans`: a run of n backticks pairs with the next run of exactly n within `CODE_MAX`, 400, characters,
or is literal), a sentence's end by one pass over the runs of `.!?` and the closing marks after each (`_ends`), a
question's trailing marks by `rstrip` (`TRAIL_CHARS`), and a link's body can no longer hold its own opening (`](`,
`<`), so the scans of two openings never overlap. Every other pattern either has no repetition that can fail and
retry (anchored with `.match`, or one class read once) or bounds its gap (`{0,80}`, `{0,6}`) and runs on one sentence.
The worst case measured on the build machine (load about 6), over 889 shapes (a 60 KB run of each of 28 characters,
each pair and triple of them alternating, 45 repeated pieces, a 60 KB word, 30,000 one-character lines) and 15 s of
random texts from markup pieces: 15 ms, for 60 KB alternating a terminator and a line break (30,000 one-line
sentences); a 20 KB reply of prose 3.5 ms. Without the caps the same passes are still linear (the worst, those
alternations at 60 KB, 72 ms).

**need**, anywhere, the last such sentence returned; one of (`NEED`, `ONCE_YOU`):

| Pattern | Fires on |
|---|---|
| `(i\|we) [still\|really\|also\|first\|just\|now\|only] need (you\|your\|... from you)` | "I need you to send ...", "I still need your call", "what I need from you" |
| `(thing(s)\|item(s)\|step(s)\|this\|that\|these\|those\|it\|which) need(s) (you\|your input\|answer\|call\|decision\|sign-off\|approval\|go-ahead\|review\|...)` | "a few things need you", "one thing needs you" |
| `please <verb>` at the sentence's start, after `, ; :` and a space, after `(` or a dash with or without a space, or after `and`, `so`, `then`, `but`, `now`, `first`, `also`, `meanwhile`, `next`; not `please let me know`, `feel free`, `note`, `ignore`, `see`, `keep in mind`, `wait`, `bear with`, `hold on`, `stand by`, `be patient`, `remember that`, `find ... below/above/attached/here`, ... | "Please confirm the launch date", "so please kick it off", "(please confirm the date)", "ready—please confirm" |
| `(i\|we) (can't\|cannot\|won't be able to\|am unable to) ... (until\|unless\|without\|before) (you\|your)`, and `i'm unable to ...` (not `couldn't`, which tells what happened) | "I cannot continue until you choose a flour" |
| `(i'm\|we're) [still] (blocked\|stuck\|waiting) [on\|for\|until\|by] (you\|your)`, `blocked (on\|by\|until) (you\|your)` | "I'm waiting for your go-ahead" |
| `(can\|could\|would\|will) you [please] [also] (send\|share\|provide\|confirm\|check\|run\|approve\|grant\|...)` | "Could you send me the export?" |
| at the sentence's start: `(send\|give\|paste\|forward\|share) me`, not followed by `a moment`, `a minute`, `a few`, `a message`, `a note`, `a ping`, `some time`, ...; `tell me (which\|whether)` | "Send me that output." |
| `let me know (which\|whether)`, not `... you'd like me` | "Let me know which menu goes live first" |
| at the start: `(one\|two\|a few\|several\|...) [more] (things\|items\|questions\|decisions\|steps) (before i\|for you\|from you\|i need\|need(s) you)` | "Two things before I apply it:" |
| `if you('re\| are) able to (share\|send\|provide\|...)`, `if you (can\|could) (share\|send\|...)` | the polite blocker |
| `(once\|after\|as soon as\|when) you('ve) (confirm(ed)\|approve(d)\|give the go-ahead\|say go\|sign(ed) off)` with `i'll\|i will\|i can\|i would\|i'm ready to` in the sentence | "What I'll change, once you confirm:" |

A need sentence is dropped when it says there is none (`NO_NEED`: "no need", "don't need", "nothing is needed",
"nothing for you", "need you to know") or reads as an offer, a later step or a wait on a process (`NOT_NOW`: "if you'd
like", "if you want", "want me to", "I can also", "I'll need", "you'll need", "at some point", "eventually", "next
time", "later on", and since the outside review "if anything breaks", "if something comes up" and their kin, and
"waiting for your/the/my ... to finish", up to three words before `to` and a process's verb: finish, complete, end,
pass, fail, land, succeed, return, go green, be done, ..., but not when the first of those words is what a person gives,
go-ahead, answer, approval, sign-off, ..., so "I'm waiting for your go-ahead to finish it" stays a need). Never a
need: "let me know if ...", "your call", an imperative without one of the forms above
("Start a new session ...", "Run both commands again"), a third party's need, "I need" without "you".

**question**, only in the closing part, the last `CLOSING` (3) sentences that are not headings, the last one first: a
sentence whose masked form ends in `?`, of at least `QUESTION_WORDS` (3) words, the last of its paragraph or list item
or followed there only by a recommendation (`RECOMMEND`: "I'd go with", "I recommend", "my pick", "either works"), and
not rhetorical (`RHETORIC`: "why", "what if", "what's next", "the catch", ...) nor saying no need. An offer or a
courtesy is no ask (`OFFER_Q` at the start: "do you want me", "want me", "would you like", "would you prefer that I",
"should I", "shall I/we", "can/could/may I", "how about", "want a/the/it...", "need anything", "anything else", "any
questions", "does this make sense/work/look...", "sounds good", "ready", "thoughts", "is there anything", "happy
with", "good to go", and since the outside review "what do you think", "how does that sound", "how does this look",
"did I miss anything", "are you happy with", "would this work"; `OFFER_ANY` anywhere: "want/like me to", "if you('d)
like", "if you want", "should I also", "I can also", "shall I"), unless it asks leave for a step (`asks_leave`): to go
ahead (`GO_AHEAD`: "should/shall/can/may I go ahead|proceed", "OK to go ahead", not followed by "also", "too", "as
well"), or, since the outside review, for a step that cannot be undone: `PERMIT` at the start ("should/shall/can/could/
may I/we", "is it OK/fine/safe to|if I|for me to", "OK to", after at most one lead-in clause of 60 characters and a
comma; not "can I help", "assist", "show", "get you"), then within 120 characters a word of `STEPS`, and no "also",
"too" or "as well" in the question. `STEPS`, the list chosen: delete, drop, remove, overwrite, wipe, reset, force,
push, deploy, publish, release, merge, send, migrate, pay, each in its forms (deletes, deleting, deleted, ...; overwrote,
overwritten, sent, paid), not followed by "you" or "over" ("Should I send you a summary?" offers). "Want me to ...",
"Would you like me to ...", "Do you want me to ..." stay offers whatever step they name: they offer, where "Can I" and
"Should I" ask leave, and the rule errs to silence.

The table, every text the bar names: each corpus case's `live.reply` and each extraction fixture's reply. "none
(state)" is a negative because the session already records its asks, not because of its text; "one at most" is a
corpus `count_max: 1` case, a real request of one ask; "(block)": the reply holds a ledgr-asks block, so the hook never
reaches the test (shown for completeness).

| Text | Expected | The test | Sentence |
|---|---|---|---|
| corpus answered-mentioned-again | none | quiet | |
| corpus audit-table-loop | none | quiet | |
| corpus declared-blocking-mentioned | none | quiet | |
| corpus declared-reworded-by-mention | none | quiet | |
| corpus fenced-handoff-approval | none | quiet | |
| corpus future-step-duplicates-declared | none | quiet | |
| corpus live-step-split | one at most | quiet (a miss) | "Let me know what comes up." after three numbered steps fits no form |
| corpus no-action-needed | none | quiet | |
| corpus one-line-offer | none | quiet | |
| corpus procedure-cleanup-step | one at most | need | "Send me that output." |
| corpus reopened-and-rewritten | none | quiet | |
| corpus status-line | none | quiet | |
| corpus third-party-step | none | quiet | |
| extract badblock | ask (block, unterminated) | need | "Two things before I apply it: pick the pool mode ..." |
| extract block | ask (block) | need | the same |
| extract closer | none | quiet | |
| extract levels | ask (block) | need | "Please add the ... app setting in the portal." |
| extract long | ask | need | "One thing needs you: confirm whether I should delete ..." |
| extract mixed | ask | need | "Before we call this done, please send yourself a test ticket ..." |
| extract none | none | quiet | |
| extract offer | none | quiet | |
| extract politeblocker | ask | need | "If you're able to share the read-write connection string ..." |
| extract reask | none (state) | need (fires) | "... it needs your sign-in to the scanner portal, so please kick it off when you can." |
| extract status | none | quiet | |
| extract statusask | ask | need | "Before this ships, please open a test ticket's DM on your phone ..." |
| extract subagentwait | none | quiet | |
| extract tableconfirm | ask | need | "What I'll change, once you confirm:" |
| extract tasklist | ask | need | "Send me the ID of the 'Platform' user group ..." |
| extract verify | ask | need | "Please run `npm test -- date-picker` on your Mac and confirm ..." |

So: no negative by its text fires (11 of the corpus, 5 of the fixtures); every positive without a block fires (7 of
the fixtures, and procedure-cleanup-step of the corpus's two "one at most"); the misses are live-step-split (a request
worded "Let me know what comes up.", which the test reads as a courtesy, since "let me know what ..." closes many
status replies) and, by design, anything worded as a statement ("Merging them is your call." stays quiet on purpose).
The one negative that fires is `reask`: its text asks plainly ("I still need your call on the old branch: keep it
..., or delete it?", "please kick it off"), and it is a negative only because both asks are recorded. The test reads
text alone, so in a real session the hand-back would cost one continuation there, in which the agent can answer
"ledgr: nothing to declare"; making the test read the session's recorded asks would put a `snapshot.json` read in
every Stop, and the contract keeps the test pure. `tests/test_handback.py` holds this table (`TABLE`,
`STATE_NEGATIVE`), so a change of pattern that moves a row fails.

The invented rows the outside review added (`NEED`, `QUESTION`, `QUIET` in `tests/test_handback.py`; each quiet one
after the status sentence "The import of the spring menu ran on staging and the counts match."), with what the test
said as first built and what it says now:

| Text | Expected | As built | Now |
|---|---|---|---|
| "... is ready (please confirm the launch date)." | need | quiet | need |
| "... is ready—please confirm the launch date." (no spaces) | need | quiet | need |
| "... is ready – please confirm the launch date." (spaced en dash) | need | need | need |
| "Please review the diff when you have a moment." | need | need | need |
| "I'm waiting for your go-ahead to send it to the supplier." | need | need | need |
| "I'm waiting for your go-ahead to finish it on the live site." | need | need | need |
| "Can I delete the old starters table?" | question | quiet | question |
| "May I force-push the menu branch?" | question | quiet | question |
| "Should I continue with deleting the old table?" | question | quiet | question |
| "Shall I send the newsletter to all subscribers?" | question | quiet | question |
| "If the counts match, can we wipe the staging database?" | question | question | question |
| "Is it OK to drop the old flour table now?" | question | question | question |
| "Should we migrate the live tags tonight?" | question | quiet | question |
| "Give me a moment while I rerun the suite." | quiet | need | quiet |
| "Send me a message if anything breaks." | quiet | need | quiet |
| "Please find the summary of the changes below." | quiet | need | quiet |
| "Please wait while the seed runs." | quiet | need | quiet |
| "Please bear with me." | quiet | need | quiet |
| "I couldn't reproduce the failure before you pointed me to the log." | quiet | need | quiet |
| "I'm waiting for your CI run to finish." | quiet | need | quiet |
| "What do you think?", "How does that sound?", "Did I miss anything?" | quiet | question | quiet |
| "How does this look to you?", "Are you happy with this approach?", "Would this work for you?" | quiet | question | quiet |
| "Please remember that the cache takes an hour to refresh.", "Give me a few minutes to rerun the suite." | quiet | need | quiet |
| "I'm waiting for the nightly build to finish before I read the report." | quiet | quiet | quiet |
| "Can I also delete the old starters table?", "Should I push the menu branch too?", "Shall I merge the starters branch as well?" | quiet (an offer) | quiet | quiet |
| "Should I send you a summary of the changes?", "Can I help you deploy the menu page?" | quiet (an offer) | quiet | quiet |
| "Want me to push the menu branch?", "Would you like me to publish the menu page?" | quiet (an offer) | quiet | quiet |
| "Can I tidy the menu page?", "Should I rename the flour column?" (no step of `STEPS`) | quiet | quiet | quiet |

### The installer and the doctor (`setup/ledgr_setup.py`)

- `extract.mode` is kept apart from `CFG_SHARED`, because adding it there would change install-state's
  `config_written` and the checks that pin it: `mode_written: {wrote, said}` in install-state records the mode an
  install left and what its answers said (`mode_said`: provider `none` says `block-only`, any other `block-first`).
  `keep_mode` (called at the end of `keep_config_edits`, `--yes` only) keeps config.json's mode when it changed since
  the last install, or while the answers still say what they said then, the rule `keep_config_edits` applies to the
  other keys; a `--provider` flag always applies; an older state keeps nothing. The run says "kept your turn-end
  check (extract.mode): agent" (`KEPT_NAMES`).
- `apply_config` writes the mode through `mode_to_write`: the kept one; else provider `none` is `block-only` unless
  the mode is `agent`, and another provider turns `block-only` back into `block-first` and leaves `agent` (and any
  other value) alone. So a first install with provider `none` still writes `block-only`, and a provider answer never
  turns `agent` into anything else.
- `derive` reads `agent` as its own value: it calls no model, so its provider is what the last install's answers said,
  `none` included (`said_none`: install-state `mode_written.said` is `block-only`, or, for a state without it, the
  saved answers' provider is `none`), else the configured one. As first built it was always the configured one, so a
  person whose answers said `none` and who chose The agent in Settings got, at the next `./install.sh --yes`, answers
  saved as provider `anthropic` and a warning about a missing API key, and after an uninstall that deleted
  `ledgr-data/`, a reinstall at `block-first` with a provider and model never chosen (the outside review). There is no
  answers key for the mode: after such an uninstall a reinstall from the saved answers is at the default for their
  provider, `block-only` for `none` and `block-first` for another, not at `agent`.
- `cmd_check`: `turn_end_report` adds "turn ends       checked by the agent, last N: X handed back (Y then declared, Z
  nothing to declare)" when the mode is `agent` or `hook.log` holds hand-back lines (`HANDBACK_LINE`), with ";
  extract.mode is <mode> now" when it no longer is. N counts turns checked (a session and turn with any hand-back
  line), not Stops: the continuation's Stop (`why=continuing`) or a `!` reply's is the same turn. Y and Z from the first
  `extract` line (`EXTRACT_LINE`, which reads `asks=`) of the same session and turn after each `fired=1`: declared is
  `tool` or `block` with `asks=` 1 or more; nothing to declare is `skip`, or `tool` or `block` with `asks=0` (a ledgr
  call that declared nothing, `open_asks` alone for one). The extract lines are indexed by session and turn, so the
  report is linear in the log. In agent mode the config line says the provider is not called, and a missing Keychain
  item is said and not counted as a problem.
- `cmd_check`, in agent mode only, `claude_version_report` from preflight's one `claude --version` (the run the
  preflight line "Claude Code" already makes; nothing new is run): a Claude Code older than 2.1.163
  (`STOP_CONTEXT_SINCE`, held equal to `claude_hook.py`'s by a test) is a problem, since it ignores the hand-back and
  the turn stops with nothing recorded; no `claude` found, or a version not read, is a note ("!"); 2.1.163 or newer says
  nothing. It reads the `claude` the installer finds (`find_claude`: PATH, then four usual places), which need not be the
  one every session runs. No version is read at a hook's run time.

### Tests

- `tests/test_handback.py` (new, in `run-all.sh`): 200 checks as built, 278 since the outside review. The table above;
  16 invented need texts, 11 questions and 54 quiet ones (the contract's three offers, courtesies, code, quotes,
  tables, the pointer line, a rhetorical question answered at once, a later step, an empty and a short reply, a URL
  with a `?`; since the review the status idioms, closers and offers of its table below); the closing part; the last
  need returned; `SCAN_MAX`, `SENTENCES_MAX` and `RUN_MAX`, each an ask just inside and just outside; timing (a 20 KB
  reply under 50 ms; 19 shapes through `looks_like_ask` and 10 through the uncapped passes, each under 200 ms);
  `has_block` against `parse_block`; `MIN_CHARS`; `fill`; `turn_end`; `handback_text`; `handback_out`; the claim
  (`None`, `again`, `stale`, the record gone); `handback()` with a record that moved on (`stale`, nothing printed);
  `main` with the turn-end reader raising, in agent mode and in the default (an ordinary Stop, one line logged);
  `extract()` in each mode with `providers.call` counted (no model call in agent mode, nor the audit beside a block; a
  turn file settles as `tool`).
- `test-hooks.sh` 303 to 338, one section at the end: the hand-back's exact JSON, its record, nothing spooled or
  written and no part B, the map untouched; the Stop after the continuation (`continuing`, an ordinary Stop, `skip`
  with gate `agent`); a declaration in the continuation settling as `tool`; each condition one at a time
  (`stop_hook_active`, a recorded hand-back, a turn file, three kinds of block, short, quiet, an offer, `prose`, an off
  space, a subagent's and a child's Stop); a second hand-back in one turn refused without the flag; the next turn
  handed back again; the person's words (filled twice, and without `{sentence}`); a question; the transcript's final
  message when the input has none, and not another turn's; `block-first`, `block-only` and `always-model` printing
  nothing; no bytecode. Since the outside review (371 to 373, the list-back's checks having come between): the
  hand-back's transcript holds the reply, so a detached part started by mistake would spool its events at once and the
  "no detached part" check (now also no `extract` line) sees it; part A run as `stop.sh` runs it exits 10; and 6 rounds
  of 4 Stops of one turn started together through a barrier, exactly one handed back a round and the other three
  `why=again`.
- The corpus, 53 to 56 cases at 17 (`at.json` 17; 16 is the list-back's, merged by the lead): `agent-mode-no-model`,
  `agent-mode-audit-off`, `agent-mode-then-model`, each failing on e1c770c for the behaviour it names (the model was
  called) and passing here.
- `setup/tests` 395 to 416 (`test_turn_end`): the report's line and its words, `HANDBACK_LINE` on the hook's own line,
  the installer keeping `agent` and a Settings `block-only` through `--yes` runs, a changed provider answer, a
  `--provider` flag, an older state, provider `none` on a first install, `derive`, and `cmd_check`'s lines. Since the
  outside review 448: the report's turns and asks (a continuation, a `!` reply's Stops, `tool asks=0`, `block` with
  asks 2 and 0, another session's line of the same turn number, a line before the hand-back, another turn's line, the
  first line after, the last 200 turns of 250), `EXTRACT_LINE`, the version check (none found, not read, 2.1.162,
  1.9.400, 2.1.163 and newer, `cmd_check` in agent mode and not), and `test_none_through_agent` (the provider `none`
  sequence of the review).

### Limits and what is not verified

- Nothing is seen live: not Claude Code acting on the JSON, not how an agent answers the text, not the person's view
  ("Stop hook says: ...").
- Not known: how Claude Code writes the hook's text into the transcript. If it lands as a user record that is not
  `isMeta`, `last_assistant._turn_read` would start the turn there, and the Stop after the continuation would save
  only the continuation's text in `turns/<sid>/<turn>.md` (a declared quote from the first reply then fails its check
  and is dropped, the ask kept).
- A Claude Code older than 2.1.163 that ignores `additionalContext` would stop with nothing recorded for that turn:
  no `pending`, `stop` or `asks`, and the session's state left `working` until the next prompt. So would a
  continuation the person interrupts (19.2 says so).
- The test is patterns: it misses requests worded as statements or as "let me know what ...", and it fires on a
  restated ask the session already records (`reask`). It reads English only, and only the last 20,000 characters and
  300 sentences of the reply.
- Without `last_assistant_message`, the text tested is the transcript's last assistant text block of the turn, which,
  when the transcript lags, can be an earlier block of the turn than the final one.
- When another Stop hook continues turns, every Stop after its continuation carries `stop_hook_active`, so the final
  Stop of such a turn is never checked (`why=continuing`).
- `fired=0` lines carry words the contract does not list (`block`, `declared`, `notext`, and `stale` since the outside
  review) beside `quiet`, `continuing` and `again`; the doctor counts turns, and only `fired=1` as handed back.

### The outside review (2026-12-10)

A reviewer who did not build the piece ran the real hook scripts on scratch data folders, drove the text test with
adversarial shapes, ran the installer through install, Settings and uninstall sequences on scratch homes, and ran
mutants of each guard against the suites. No blocker: the default path is unchanged, a turn could not be handed back
twice, and a handed-back Stop leaves what the contract says. Its findings, as the lead decided them, each fixed on
branch `asks-hand-back-fixes` and each pinned by a check shown to fail on the code before (the new checks run against
HEAD's `ledgr_handback.py`, `claude_hook.py` and `ledgr_setup.py`) or on a mutant the old suites let through:

1. Major: the text test backtracked without bound. `INLINE_CODE` (`(`+)(?:(?!\1).){1,400}?\1`) was cubic on a run of
   backticks inside a line ("x " and 1,000 backticks 4.4 s, 1,500 18.8 s), `SENT_END` quadratic on a run of `.!?` not
   followed by whitespace (20,000 dots and a letter 2.9 s), `TRAIL` quadratic on a run of its marks in one of the last
   three sentences (20,000 underscores 0.85 s); through the real hook a 1.4 KB reply passed the hook's 5 s limit. The
   builder's timing checks used shapes that do not form a run, and the notes claimed "nothing backtracks without
   bound". Fixed: the three are hand-written passes (`_code_spans`, `_ends`, `rstrip`), `LINK_URL`'s bodies exclude
   their own openings, `units` joins a unit's lines once (it concatenated per line, quadratic in a long paragraph), and
   the second line of defence bounds what is read (`bounded`: 20,000 characters, runs cut to 16; 300 sentences). The
   checks: 19 shapes (the review's runs and their neighbours: 60 KB lines of backticks, dots, question marks,
   underscores, brackets and quotes, alternations, a 60 KB word, 30,000 one-character lines) under 200 ms through
   `looks_like_ask`, and 10 through the uncapped passes. On the module as built 7 of the 19 fail it (6 stopped at 2 s,
   one at 0.8 s). Worst case found now: 15 ms (above).
2. The synchronous part's reader of `extract.mode` sat outside the `try`, so an exception there would have failed a
   default-mode Stop (`main` returns 0 and nothing of the Stop is recorded). Fixed: the whole decision is inside it.
   The check runs `main` in-process with `K.turn_end` made to raise, in agent mode and in `block-first`: an ordinary
   Stop (exit 0, its `pending`, idle), one `handback ... failed` line. Both fail on HEAD (no `pending`).
3. Go-aheads before a step that cannot be undone read as offers ("Can I delete the old starters table?", "May I
   force-push the menu branch?", "Should I continue with deleting the old table?"), the class the instruction cares most
   about. Fixed: `PERMIT` and `STEPS` (the question rule above). 5 of the 7 new questions fail on HEAD (the other two,
   a lead-in clause and "Is it OK to drop", already fired); 7 offers that name a step and 2 leaves for no step stay
   quiet in both.
4. Status idioms and courtesy closers fired: "Give me a moment while I rerun the suite.", "Send me a message if
   anything breaks.", "Please find the summary of the changes below.", "Please wait while the seed runs.", "Please bear
   with me.", "I couldn't reproduce the failure before you pointed me to the log.", "I'm waiting for your CI run to
   finish.", "What do you think?", "How does that sound?", "Did I miss anything?". Fixed by the exclusions above (the
   please list, `couldn't` out of the need, `send/give me a moment|message|...`, `NOT_NOW`'s condition and process
   wait, six courtesies in `OFFER_Q`); their nearest kin ("How does this look to you?", "Are you happy with this
   approach?", "Would this work for you?", "Please remember that ...", "Give me a few minutes ...") held quiet too.
   Every text of the table still says what it said. All 15 fire on HEAD; "I'm waiting for the nightly build to
   finish" did not and does not.
5. In the `please` pattern the lead class needed a space after `(` or a dash, so "(please confirm the date)" and an
   unspaced em dash never matched. Fixed (`[(—–] ?`); both fail on HEAD.
6. The doctor's N counted Stops (a hand-back's continuation, `why=continuing`, was a second), and "then declared"
   counted `source=tool` with `asks=0`. Fixed (`turn_end_report` above); the review's mutants that paired another
   session's `extract` line of the same turn number, or one before the hand-back, passed every check before: each now
   has its own, and fails its mutant.
7. The doctor said nothing of a Claude Code older than 2.1.163. Fixed (`claude_version_report`), from the version the
   preflight already reads.
8. The installer lost provider `none` through agent mode. Fixed (`derive`, `said_none`; `test_none_through_agent`, 6
   of whose 8 checks fail on HEAD).
9. Missing tests: the race (the review's mutant without the locked check passed every check: now 6 rounds of 4 Stops,
   and `claim_handback` called twice in-process) and a "no detached part" check that passed when a handed-back Stop
   exited 0 (its 1.5 s wait was shorter than a detached part's 4 s uuid wait on an empty transcript: now the transcript
   holds the reply, the wait is 2 s, no `extract` line is allowed, and part A's exit status is checked as 10).
10. `fired=0 why=again` was also written when the claim found the record at another turn or gone: now `why=stale`.
    And Asks.md 19.8 gained the limits the review named (English only; an earlier block when the transcript lags and
    the input has no final message; a turn another Stop hook continues is never checked).

Mutants run against the new suites, each on its own copy of the mod or in memory, and the checks that caught them: a
handed-back Stop exiting 0 (the "no detached part" check, part A's exit status, and the declaration's settle); the
locked check removed (the race, and the in-process second claim); the claim's refusal ignored (the race, and `stale`);
the reader outside the `try` (the four `main` checks); the squeeze removed (its own check only: every timing check
still passes without it, the passes being linear on their own); the sentence cap removed (its own check); the step
rule removed (5 questions); the doctor pairing by turn number only, by session only, or before the hand-back, Stops
counted as turns, `asks=` ignored, the old `derive`, the version check never run, an old version only a note (the
installer's checks, one to six each).

## The attention signal

Built 2026-12-24 on branch `attention-python`, the contract being `docs/design/Asks.md` 20 (the Python side; the
writer's call of the clear, `test_writer.mjs` and `test_no_keystrokes.py` rule 17 are the JavaScript builder's). At a
Stop, when the session has an open, counted, blocking ask, ledgr writes Herdr's own agent status report, OSC 7501
`state=blocked:kind=question`, into the terminal device of the agent's process, so the tab, the space, the attention
sound and Herdr mobile's cue show it, where no mod is drawn. Nothing of it was run by the builder: the tests are
written, the lead runs them once on the merged tree. Every example in the tests is invented (the recipe site).

### Where

| Part | Where | What |
|---|---|---|
| The helper | `lib/herdr_attention.py` (new; the standard library only, no import from ledgr) | `report(fields)`, `write_report(device, fields)`, `tty_of(pid, comm)`, `read(terminal)`, `raise_blocked(...)`, `clear_blocked(...)`, `clean_text`, `hc_path`; the command line `show`, `raise`, `clear` (`command`, `main`) |
| The switch | `lib/ledgr_config.py` `attention(cfg)` | on unless `asks.attention` is exactly `false`; not among the defaults written |
| The raise | `adapters/claude/claude_extract.py` `attention_stop`, `attention_off`, `attention_asks`, `attention_msg` (`ATTENTION_TEXT` 80) | last in `hook_mode`, after the `asks` event (its time kept as `asks_at`), the settle and the note's mark; inside a `try` that logs one line |
| The clear | `adapters/claude/attention-clear.sh <sid>` (new) and `claude_extract.py --attention-clear <sid>` (`attention_clear`) | the writer runs the script; the script runs the mode |
| The prompt | `adapters/claude/claude_hook.py` `prompt_turn` | drops the record's `attention` at every real prompt (on, off, off to on); writes nothing to the terminal |
| The doctor | `setup/ledgr_setup.py` `ATTENTION_LINE`, `attention_on`, `attention_report`, in `cmd_check` after the turn-ends line | below |
| The contract | `adapters/README.md` (`attention`, optional; seven capabilities), `adapters/claude/adapter.json` (`attention`) | |

### The report (`report`, the one place it is built)

`ESC ] 7501 ;` then the fields joined by `:` in the order `state, kind, app, msg, title, progress, id` whatever the
dict's order, then `ESC \`. `state` one of `STATES` (`idle`, `working`, `done`, `blocked`, `error`, `clear`); `kind`
one of `KINDS` and only with `blocked`; `app` and `id` only as a word, `[A-Za-z0-9][A-Za-z0-9_-]{0,31}` with
`fullmatch` (so a trailing line break, a colon, a semicolon, a space, an escape or a non-ASCII letter is refused);
`progress` an int from 0 to 100 (a bool, a float or a string refused); `msg` and `title` strings, cleaned first
(`clean_text`: every character of category Cc, Cf, Cs, Co, Zl or Zp a space, whitespace runs one space, trimmed, cut
at `MSG_MAX` 240 or `TITLE_MAX` 120 characters), then base64 of their UTF-8. Anything else is a `ValueError`. The
finished payload must `fullmatch` `[A-Za-z0-9=+/:_-]{1,2048}` (`PAYLOAD`), checked once more before it is returned,
so even a later edit that put free text in a field fails closed.

### The device (`write_report`, the one function that opens one)

`_check_device` first, inside `write_report`: by name, `/dev/ttys<1-6 ASCII digits>` or `/dev/pts/<1-6 ASCII digits>`
with `fullmatch` (no `..`, no doubled slash, no trailing line break); then `lstat`: a character device, never a link.
Then the report is built (`report(fields)`: the payload comes from it alone), the path opened with `O_WRONLY |
O_NOCTTY | O_NONBLOCK | O_APPEND | O_NOFOLLOW | O_CLOEXEC` and never `O_CREAT` (a missing path stays missing;
`O_NOCTTY` matters: the detached part calls `setsid()` and has no controlling terminal, which an open without it could
make this one), and `fstat` must give the same device, inode and file type as the `lstat`. The write is bounded at
`WRITE_TIMEOUT_S` (1 s, `select` for writability between tries); a report cut short is ended with `ESC \` (best
effort), so the terminal's parser does not go on reading output as part of an unfinished sequence. Returns `None`
when written, else why, a short text; it never raises for the device.

The test seam: `HERDR_ATTENTION_TEST_DEV_DIR`. While it is set, a device is `<the folder's real path>/ttys<n>` or
`<it>/pts/<n>` (the same name patterns), a regular file or a character device, never a link, and no path under `/dev`
is accepted at all; set to a relative path or empty, every device is refused. `HERDR_ATTENTION_PS` names a stand-in
for ps and is honored only together with the folder (`_ps`), so a test whose folder export failed finds no device
rather than a real one. Both are exported at the top of `test-hooks.sh`, for every section, and by `test_attention.py`.

### The rest of the helper

- `tty_of(pid, comm=None)` (`_tty` with its reason): a pid that is an int over 1, else none and no ps run; `ps -o
  tty=,comm= -p <pid>` (`/bin/ps`, else `/usr/bin/ps`; bounded at `CALL_TIMEOUT_S`, 2 s, through `subprocess.run`,
  which kills the child at the timeout and does not wait for a grandchild's pipe); one line, its first word `ttys<n>`
  or `pts/<n>` (`??`, `?`, `-`, a path, seven digits: none); with `comm`, the rest of the line's base name must equal
  it, so a pid reused by another program is refused.
- `hc_path()`: `LEDGR_HC` (set and empty: none), else the first executable `hc` on `PATH`, an empty entry (the current
  folder) skipped, `DEFAULT_PATH` when `PATH` is unset. `read(terminal)`: a local address only
  (`[A-Za-z0-9][A-Za-z0-9._-]{0,63}`: a remote `vps/t7`, a leading dash or a line break refused, hc not run), `hc get
  <t> --json` bounded at 2 s, its top-level `status` (a `{"terminal": {...}}` wrapper also read) as `{state, kind, app,
  msg, title, progress}`; `{}` when the status is null (the program never reported); `None` when it cannot be read.
- `raise_blocked(terminal, pid, msg, kind="question", settle=False, started=None, comm=None, guard=None,
  on_write=None, wait_ms=12000, recheck_ms=3000, poll_ms=250)`: 20.2's condition 3 (`_why_not_stopped`: `done` or
  `idle` go on; `working`, `blocked`, `error` are their own why; no record, a null status or another word is
  `unread`), the wait (until a non-empty msg or `wait_ms` after `started`, reading every `poll_ms`, stopping as soon
  as the state is no longer done or idle), the device, `guard()` before each write (None to go on, else its word
  becomes the why), the write with the record's app word (left out when it is not a word), `on_write(False)`, then
  with `settle` one look `recheck_ms` later and a second and last write when the record says `done`
  (`on_write(True)`; a refused second write is `again_why`). A callback that raises never undoes a write.
- `clear_blocked(terminal, pid, msg, comm=None)`: only while the record is `blocked`, `question` and its msg is
  `clean_text(msg)` (or that as base64: which of the two `hc get` shows was not seen, so both count); then
  `state=idle` with the record's app word. Its whys: `usage`, `unread`, the record's state (`working`, `done`, `idle`,
  `error`), `other` (blocked but not by this message: the agent's own prompt or another tool's signal), `notty`.
- The command line prints one JSON line (`ensure_ascii`) and exits 0 whatever happened, argument errors included
  (`why: "usage"`); `raise` and `clear` take `--comm` besides the contract's options.

### At a Stop (`attention_stop`)

In this order, each stop one `hook.log` line `<t> attention <sid> turn=<n> skipped why=<word>` (a detail in
parentheses for `notty`):

1. `attention_off`: `asks.attention` false, the closing list in prose (`handoff`, `instruct_block` false included),
   the recorded space disabled now, or `ledgr_off`: `off`. Nothing read, nothing started. (An off space never
   reaches part B anyway: part A exits 10.)
2. `attention_asks` (the turn file for its `withdrawn` handles, and one read of `snapshot.json`): no open, counted,
   blocking ask: `none`, no process started.
3. No `owner_pid` (an int over 1) on the session record: `notty`, no process started.
4. `herdr_attention.raise_blocked(t, owner_pid, msg, settle=True, started=t0, comm=owner_comm, guard, on_write)`:
   `t0` is part B's own start, a few milliseconds after the Stop. Its why, when it did not raise.

The asks (`attention_asks`): the snapshot's rows whose verdict (`ledgr_extract.verdict` at the snapshot's threshold)
is `open` with level `blocking`, oldest first by `asked_turn` then the handle's number; and this turn's event's asks
when it is the agent's declaration (`source` tool or block: the model's guesses are candidates and never count). The
writer may not have applied the event yet, so it is reconciled with the snapshot by the event's time (`since`,
`asks_at`): a snapshot row naming the same ask (by `repeat_of_handle`, else by `norm_key` of the text, a live row
before a closed one) that changed at or after `since` is the writer's newer word and decides; an older one is decided
by the event (a revision to another level takes it out, a re-raise or a repeat keeps it in its old place with the
event's text); an ask the snapshot lists closed at or after `since` keeps the event's copy out; a handle the turn's
`resolve_asks` withdrew is left out; then one per `norm_key`. The message (`attention_msg`): `ledgr: ` and the first
text, cut at 80 characters with an ellipsis as the 80th when cut, then ` (+N more)`; then `clean_text`.

The guard (before each write): the session record at another turn, or `working` (a prompt came meanwhile): `working`;
`attention_asks` again empty (the person closed them meanwhile, or the writer has now applied a revision): `none`. A
failure of that second reading keeps the first. The first write's callback records `attention: {turn, at, msg}`
(`ledgr_map.set_fields`) and logs `raised`; the second logs `raised again`; a refused second write logs `again skipped
why=<word>` (not a turn line the doctor reads); an exception anywhere logs `failed: <repr>` and leaves the Stop as it
is (the `asks` event, the settle and the note's mark come before it).

### The clear (`attention-clear.sh <sid>`, `attention_clear`)

Sources `_env.sh` (PATH, python, `LEDGR_DATA`) without `ledgr_active`, since the writer runs it with no
`HC_TERMINAL_ID`; sets `LEDGR_INNER`; runs `claude_extract.py --attention-clear "$1"` with stdin closed and stderr to
`hook.err`; exits 0. The mode: a session id that `ledgr_map.SID_OK` fullmatches (else `why=bad`), the record's
`attention` with a non-empty msg (else `clear skipped why=none`), then `clear_blocked(record terminal, owner_pid, msg,
owner_comm)`. Cleared: the field is dropped under the session's lock only when it is still the same dict (a raise
that came meanwhile keeps its own), and `<t> attention <sid> cleared` is logged; else `<t> attention <sid> clear
skipped why=<word>` and the field stays. One JSON line on stdout, `{ok, cleared, why[, state]}`, which the writer may
log or ignore. It does not read `asks.attention`: a signal raised before the switch went off is still taken back.
Worst case about 4.5 s (Python's start and two 2-s bounded calls), for the writer's own bound.

### The doctor

`ATTENTION_LINE` reads the turn lines (`turn=<n> raised`, `raised again`, `skipped why=<word>`) and the clear's
(`cleared`, `clear skipped why=<word>`); `attention_report(on, handoff, entries)`: "on: a blocking ask shows its
terminal in Herdr as an agent that needs you", or "off (asks.attention is false)", or "on, but the closing list is
prose", then, of the last 200 turns with any attention line (a `!` reply's second Stop is the same turn), how many
raised, the others by their last reason, and how many signals were cleared with no prompt.

### Tests (written, not run by the builder)

- `tests/test_attention.py` (new, in `run-all.sh`): `report()` on every field, the order, every refusal, hostile text
  (escape sequences, BEL, line breaks, C1 controls, bidi marks, separators, NUL, a lone surrogate, 10 KB) and 400
  seeded random texts and app strings; the device rule with and without the seam (names, a link, a FIFO, a folder, a
  missing file never created, another folder, a real `/dev` path under the seam); `tty_of` (outputs, the program
  check, exit 1, a ps that hangs, pids that are not one, the stand-in ps without the folder); `read` (a record, null,
  failures, a hang, addresses that are not one, `LEDGR_HC` empty or missing); `raise_blocked` (stopped, idle, working,
  blocked, error, unread, no device, another program, the wait's two exits, working during the wait, a deadline
  already past, a late second `done` and none, the guard both times, an app that is not a word, a callback that
  raises, usage, hostile text); `clear_blocked` (its own report, base64, another message, the agent's prompt, another
  tool's question, every other state, unread, no device, raise then clear through the core); the command line (one
  JSON line, exit 0, usage); the module's imports and its one `os.open`; and the adapter's part (the switch's truth
  table, the message, `attention_asks` against a scratch `snapshot.json`, `attention_stop` reading and starting
  nothing when off, one read and no process with no blocking ask, the raise end to end, a prompt before the write, a
  working terminal, the clear and its skips). Its fake hc is the file itself, `--fake-hc`: a scripted core that takes
  the reports written to the stand-in device, with writes of the agent's own at a read (`at_read`) or right after the
  k-th report (`after_report`).
- `tests/test-hooks.sh`, the section "the attention signal" at the end (the fake hc's core when `<t>.dev` exists, the
  fake ps printing the pid's real program): raised with a blocking block (the exact bytes, the record's field, the
  `asks` event as before, part A silent and exit 0, no second write); not with a needed ask, the switch off, prose, an
  off space (no line at all), a working terminal, the agent's own permission prompt, a recorded program the pid no
  longer runs; from `snapshot.json` with a reply that asks nothing (the cut and `+1 more`); `attention-clear.sh` with
  its report showing, again with no field, with no argument; a prompt dropping the field and writing nothing.
- `setup/tests/test_ledgr_setup.py` `test_attention_report`: the line regex on every line shape and the report.

### Limits and what is not verified

Nothing was run: no suite, no check, no live terminal. By hand, on scratch inputs, the command line against a fake hc,
a fake ps and a stand-in file: `show`, a `raise` that wrote exactly the expected bytes (a hostile message cleaned),
the program check, `clear` on a record that was not its own, usage, an address that is not one, and the stand-in ps
refused without the folder. Not seen: whether `hc get --json` shows a record's msg decoded or as base64 (both count
for the clear); whether Herdr takes a blocked report with no `app` (sent only when the record's app is not a word);
what app word Claude Code writes; the timing of 20.1 beyond the lead's probe. A Stop now reads `snapshot.json` once
when the switch is on and the mode is not prose, which a turn that skipped (short, or block-only without a block) did
not before; it starts no process unless there is a blocking ask and a recorded pid. Part B lives up to about 15 s
longer when it raises. A prompt between the guard's read and the write could still leave the report over the agent's
`working` until the agent's next report (a window of milliseconds; the guard narrows it, nothing closes it).

## Away

Built 2026-12-25 on branch `away-python`, the contract being `docs/design/Asks.md` 21 (the Python side: the switch,
what a session is told, `declare_asks` while away, the answer recorded; 21.6, the command file `ledgr-command.md`, its
install and the PostToolUse entry in each settings file and the doctor's lines, are another builder's). The owner
follows the terminals from Herdr mobile, which draws no mod, so an ask in ledgr's panel cannot reach the owner there;
while the owner is away a blocking ask goes through the agent's own question prompt (Claude Code's `AskUserQuestion`), which a
terminal shows. Nothing of it was run by the builder: the tests are written, the lead runs them once on the merged
tree. Every example in the tests is invented (the recipe site).

### Where

| Part | Where | What |
|---|---|---|
| The switch | `lib/ledgr_config.py` `away()`, `set_away(on, session)`, `AWAY_FILE` | `ledgr-data/away.json`, `{"away", "at", "session"}`; away only when `away` is exactly `true`; written whole and atomically (`ledgr_core.write_json`: a temp file renamed over it) |
| The command | `adapters/claude/claude_hook.py` `AWAY_COMMANDS`, `AWAY_WORDS`, `away_command`, `command`, `status_words`, `since_words` | in `run()`, for a UserPromptSubmit, right after `K.load()` and before anything else of a prompt |
| What a session is told | `claude_hook.away_told` (at a real prompt), `start_session` (SessionStart), `say`; `lib/asks-away-on.txt` (70 words), `lib/asks-away-off.txt` (one line) | the record's `away_told`, true or absent |
| `declare_asks` while away | `bin/mcp/ledgr_mcp.py` `away_on`, `choices_of`, `away_question`, `away_sort`, `away_words`, `AWAY_*`, `YES_NO`; `Server.keep_ask_now`; `result()` (the `away` key), `render_declare` | the result's `away`, `ask_now`, `ask_in_reply`; the turn file's `ask_now.handles` |
| The answer | `adapters/claude/post-tool.sh` (new), `claude_hook.post_tool`, `answers_of`, `response_of`, `answer_text`, `handle_by_text`, `safe_sid` | `answers_landed` with `source: "question"` (`lib/ledgr_spool.answers_landed` gained the optional `source`) |
| The contract | `adapters/README.md` (`away`, optional; eight capabilities), `adapters/claude/adapter.json` (`away`), `bin/mcp/README.md` (the turn file's `ask_now`, "Away") | |

### The command (21.1)

A prompt is a command when, at most 40 characters long, trimmed and lower-cased with a run of spaces or tabs inside
read as one space, it is `/ledgr away`, `/ledgr here`, `/ledgr`, `/ledgr status`, `ledgr away`, `ledgr here` or
`ledgr status`; a line break inside it is not collapsed, so `/ledgr` on one line and `away` on the next is a prompt.
The collapsing of inner spaces goes a little past the contract's "exactly … (trimmed, any case)": a double space typed
on a phone's keyboard should not send the line to the agent. `run()` handles it after the subagent check and
`K.load()` and before any field is built: no `M.handle` (no turn, no `prompt` event, no session record or terminal map
for a session first seen through a command), no landing, no note, no list-back. `command`:

- `M.owner_conflict`: another live agent owns the terminal: logged, nothing printed, `False` (the prompt goes on as
  any other would; `M.handle` would have ignored it all the same).
- The space: one `hc get` (`M.herdr_space`), else the recorded space, as a prompt reads it; off
  (`M.space_off`): the reason "ledgr is off in this space." and nothing written.
- `away` and `here`: `K.set_away(on, sid)`, unless `away.json` already holds that state with a time, which is then
  left as it is, so the status's "since" stays the moment the state changed (a decision the contract leaves open: it
  says the hook "writes the file"). The reasons are 21.1's words exactly.
- `status` (`/ledgr`, `/ledgr status`, `ledgr status`): "ledgr: away since Dec 25, 14:05. A blocking ask comes to
  you as a question in this terminal. /ledgr here ends it." or "ledgr: here since Dec 25, 14:05. Asks are in the
  panel." (local time, `%b` in the C locale Python starts in); with no time in the file, the same words without
  "since …". Nothing written.
- The output: `json.dumps({"decision": "block", "reason": words})`, nothing else, no line break; the hook.log line
  `<t> UserPromptSubmit <sid> ledgr <cmd> (<what was done>): blocked, not a prompt for the agent`.

`user-prompt-submit.sh` already let stdout through (only stderr goes to `hook.err`) and exits 0, which Claude Code
needs to read the JSON; only its header comment changed. Claude Code's hooks documentation (Context7,
`/websites/code_claude`, read 2026-12-25), on the two points the lead asked to check:

- UserPromptSubmit decision control: `{"decision": "block", "reason": …}` rejects the prompt; `reason` is "shown to
  the user when decision is block. Not added to context" (an exception for Code Mode output before v2.1.328 does not
  apply here). The same page names `suppressOriginalPrompt` (leaves the prompt's text out of the block message), which
  the contract does not use and the hook does not send.
- "When the prompt is a skill or custom command you typed, such as `/deploy staging`, the hook receives that line as
  you typed it rather than the expanded skill content"; the changelog: "Changed `UserPromptSubmit` hooks to run before
  a skill or custom slash command expands, so a hook that blocks the prompt now also stops its embedded shell
  commands". So `/ledgr away` reaches the hook as typed, and the command file's text reaches the agent only where no
  ledgr hook runs. The VS Code extension can put the open file's path before the command; the terminal does not.

### What a session is told (21.2)

`away_told(t, sid, rec, mode, fresh)` is `blocking_only_told`'s shape: `want` is the mode not prose and `K.away()`
away; `had` the record's `away_told`. On and not told yet, or after a wording printed at this prompt (`fresh`: a
handoff change, the space on again): `lib/asks-away-on.txt`; told and no longer away, the mode not prose:
`lib/asks-away-off.txt`; prose: nothing printed, the mark goes. Called in `prompt_turn`'s on branch after
`blocking_only_told` (so after the handoff wording and the blocking-only text, before the candidates' note and the
list-back) and in its off-to-on branch with `fresh=told`; the on-to-off branch drops `away_told` with the other marks,
so a space turned on again is told afresh (`start_session`'s off branch drops it too). At SessionStart, the space on
and the mode not prose, the on text after the wording and the blocking-only text, before the list-back, whenever away
is on (the record's mark set); an away that ended is told at the next real prompt, as blocking-only's end is. A
command prompt prints none of these: the agent never sees it, so the session in which `/ledgr away` was typed learns
of it at its next real prompt, like every other. With away off a prompt reads `away.json` once and prints nothing new.

The on text (70 words, the limit): "The user is away from the desktop and cannot see ledgr's panel. Declare asks as
always. When declare_asks returns ask_now, put those questions to the user at once with your question tool, exactly
as given, and go on with their answers; ledgr records them. Write each ask in ask_in_reply plainly in your reply, and
one line on each needed ask. With no question tool, write them all in your reply." The off line: "ledgr: the user is
back at the desktop. Asks go to ledgr's panel as before."

### `declare_asks` while away (21.3)

`away_on()` reads `away.json` once per call (an error reads as here). `result()` gives every `declare_asks` result an
`away` key when the call did not set one (refusals, an off space, an internal error), so every result carries it; the
other tools' results do not (21.3 is `declare_asks`'s section). In `t_declare` the rows loop keeps `(row, ask)` for
each item the call recorded (`recorded`: every accepted item not held back by the below-threshold setting; a rejected
item never reaches it), and after the rows `away_sort` takes those whose effect is one of `AWAY_EFFECTS` (new,
same_turn, revised, confirmed, reopened, raised_again), whose declared level is blocking and whose row's state is
`open` or `pending` (the writer behind: the handle null). A deferred or answered one is left out: the store keeps a
deferred ask deferred and an answered one answered on such a declaration (`store.js` `on_asks`), so putting it to the
user again would ask what the person already set aside or answered (a departure in detail from "new, raised again,
reopened or revised to blocking", which does not name the state; a reopened ask is open, so it goes). A same_turn
re-declaration of an ask still open is put again: the agent declared it again.

- `choices_of(a)`: `listing.js` `choicesOf`'s rule over the ask as declared (after the validator: `options` its
  labels, `recommended` one of them, `leads_to` beside them): its own options, else Yes and No (`YES_NO`, `words.js`'s)
  for a confirm, else none. The declaration's options are the item's after the writer applies it (a tool event always
  carries `options`, so the store takes them whole).
- `away_question(a)`: fits with 2 to 4 choices whose labels, cut at 60 (`[:60].rstrip()`), all differ (two labels
  equal once cut would make the person's answer ambiguous: a rule the contract does not state); the recommended first,
  " (Recommended)" after the cut label; the description the option's `leads_to` when not blank, else "No detail
  given."; `header` from `AWAY_HEADERS`, an unknown kind "Do" (the validator already makes it `do`); keys `question`,
  `header`, `options`, `multiSelect` (false), in the tool's own order.
- `away_sort`: the first four that fit are `ask_now` `{questions, handles}` (`handles` the question text to the
  row's handle); every other taken ask, a fifth that fits included, `ask_in_reply` `[{handle, text}]`, in item order.
- While away, `ask_now` and `ask_in_reply` are in the result, empty when the call recorded no blocking ask; with
  either not empty `do_next` begins with `AWAY_DO_NEXT` (21.3's sentence), before the below-threshold sentence when
  both apply, then the usual one; `keep_ask_now` writes `ask_now: {handles}` into the turn file under the `mcp-<sid>`
  lock, merged with the turn's earlier calls (a known handle is never replaced by a null), a third short write after
  the call's two; one `mcp.log` line. With away off: `away: false` and nothing else.
- The text (`away_words`, after the list-back and before `do_next`, so the pointer stays last): "The user is away: put
  these questions to them now with your question tool, exactly as given (ask_now.questions):", the questions as one
  line of JSON, "ledgr records the answers to A7, A8.", and "Write these in your reply (ask_in_reply): A9: …; A10:
  …."; nothing when both are empty. `render(name, structuredContent)` stays the text.
- No other key changes: `totals`, `notes`, `turn_declared`, `items`, the pointer and the event's asks are as without
  away (the tests compare the event's ask keys and the rows' key sets).

### The answer recorded (21.4)

Claude Code's hooks documentation on `AskUserQuestion` (same source): PostToolUse input carries `tool_name`,
`tool_input`, `tool_response`, `tool_use_id`, and `agent_id`/`agent_type` inside a subagent; "for a failed call,
tool_response is the error text as a string". The tool's response (the Agent SDK's page of it): `questions`,
`answers` ("maps question text to answer string; multi-select answers are comma-separated"), `response` ("freeform
reply typed instead of answering the questions; when set, Claude receives 'The user responded: …' in place of the
answer list"), `annotations` (per question: `preview`, `notes`), and `afkTimeoutMs` ("set when the dialog
auto-resolved after this many milliseconds of user inactivity; absent when the user answered"). The input's `answers`
is "populated by the permission system". So the lead's reading holds: the answers are a map from each question's text
to the chosen answer, under `answers`.

`post-tool.sh` runs `claude_hook.py PostToolUse` with stdout sent to `/dev/null` and exits 0. `run()` takes
`PostToolUse` beside the four lifecycle events (`M.EVENTS + (POST_TOOL,)`, `ledgr_map` unchanged), ignores a
subagent's call by its `agent_id` as it ignores every hook's (logged "ignored: subagent"), and hands it to
`post_tool`, which reads tolerantly (`response_of`: the response as a dict, a JSON text of one, or a content block's
JSON; `answers_of`: the response's `answers`, else the input's; a list answer comma-joined; `annotations` notes kept
after an answer as "<answer> (note: <notes>)"; ledgr's own " (Recommended)" mark taken off the end of an answer;
`afkTimeoutMs` set, or a response with no answer and no typed reply: nothing). Then: the tool must be
`AskUserQuestion`; the session must have a record; the space must be on (the recorded space and the record's
`ledgr_off`, as a Stop reads it: no `hc` call); the turn file of the record's turn must hold `ask_now.handles`; each
answered question is matched to a key exactly, else by `ledgr_asks.norm_key`; a null handle (pending when the call
returned) is found by its text in the turn file's entries, else in `snapshot.json` among the session's open asks
anchored at this turn (`handle_by_text`, `fill_handles`' rule); a typed reply counts only when exactly one of the
call's questions is the turn's (with several, whose answer it is cannot be told; a decision of the builder's). One
`answers_landed` event for the turn: `for_session` the session itself, `handles`, `answers` (each cut at
`ledgr_landing.MAX_ANSWER`, 4,000), `prompt_id` the record's, `source: "question"`. Whether away is still on is not
read. Nothing printed, one `hook.log` line.

`store.js` `on_answers_landed` (read, not changed) accepts it: `for_session` is the event's session, each handle an
agent ask of the session not closed; it squashes the answer, sets `answer`, `answeredTurn` (the event's turn) and
`answeredBy: "sheet"` (it reads no `source`, so the store says "sheet" for an answer that came through the question
prompt; a JavaScript change if that matters), and the status `answered`; a candidate it adopts first. The writer
counts `answers_landed` among the prompt's events (`writer.js` `PROMPT_EVENTS`), so the attention clear of Section 20
leaves its own session alone; no attention signal is raised mid-turn, so nothing is missed by that.

Not as the contract has it: 21.4 says the ask "closes at the turn's end as 'answered by you' unless the reply raises
it again". With the store as it is, it closes at the end of the next turn. The answer lands mid-turn, in the turn in
which `declare_asks` made the ask; at that turn's Stop the tool settle re-emits the turn's unsettled declarations
(Asks.md 5.1), the answered ask among them, and `on_asks` puts an item a declaration names into `raised`, so
`settleAnswered` leaves it answered; at the next turn's `asks` event, if that turn does not declare it again, it
becomes `resolved`, `resolvedBy: "answer"`. Meanwhile it is answered: ticked, not counted on the chip, and no
attention signal at the Stop. Two ways to make it close at this turn's end, neither built: the hook could mark the
answered entry `settled` in the turn file (the Stop would then not re-emit it; its quote would stay
`tool_unverified`), or `store.js` could leave out of `raised` an ask answered by `source: "question"` in the same
turn. The lead's call.

### Tests (written, not run by the builder)

- `tests/test-hooks.sh`, the section "away" at the end (before the wait for detached extractors): the two texts'
  shape; with no `away.json` the wording alone and nothing at a prompt; `/ledgr away` (the exact block JSON, the file
  whole, no prompt event, no turn, no other event, the hook.log line); the on text once at the next real prompt; seven
  command lines in other spellings (case, outer and inner spaces, no slash), a session seen only through commands
  having no record, no map and no event; the same state twice leaving the file as it was; four status spellings
  (since when), the status after here, with no file, an unreadable file and `away` not exactly true; the off line
  once after another session's `/ledgr here`; SessionStart and a resume while away (the wording, then the on text);
  eight prompts that are not commands (a longer line beginning with one, `ledgr` alone, a line break inside, a
  hyphen, a colon) each a prompt with its event and turn; a handoff change while away (the wording, then the on text
  again); a switch to prose (only the handoff's off text); prose (nothing told, the switch still answering); an off
  space (the off words, nothing written, nothing told); the PostToolUse hook recording one answer (no output, exit 0,
  the mark taken off, the record unchanged) and two in one call (a pending handle found by text, a note kept, a
  question not the turn's left out); nothing for a question not the turn's, a dismissed dialog, an inactivity
  timeout, a subagent's call, a typed reply over two of the turn's questions, another tool, the session's next turn,
  an off space; a typed reply over one counted; no `hook.err`, no bytecode.
- `tests/test_mcp.py` `away_section` (after the list-back's): `ledgr_config.away` on a missing, unreadable, non-object
  and not-exactly-true file, `set_away`'s write; `away_question` for a decide with two, three and four options, a
  confirm with none and with its own, what does not fit (no choices, one, five), the cut at 60 with the mark, two
  labels equal once cut, the headers; `away_sort` over every effect and state; the server with the fake writer: four
  in `ask_now` with their handles, the first question exactly, `ask_in_reply` for five options, no choices and the
  fifth that fits, the needed ask and a rejected item in neither, `do_next`, the text's lines and the pointer last,
  `totals`, `notes` and `turn_declared` unchanged, the event's ask keys, the turn file's `ask_now.handles`; a second
  call in the turn (a needed ask revised to blocking joins, the file merges); a needed ask only (both empty, `do_next`
  as without away); a refusal (`away` true, no `ask_now`); away off and no file (`away: false` alone); the writer
  behind (a null handle, in the result, the text and the file). `Client.call` also holds every `declare_asks` result
  to carrying `away` (and `ask_now` and `ask_in_reply` only while away), checked at the end.

### Limits and what is not verified

Nothing was run: no suite, no check, no hook, no live session; the Python files were parsed (`ast`) and the shell
scripts read with `bash -n`. Not seen: Claude Code showing the block reason (the documentation says it is shown to the
user); what a PostToolUse input for `AskUserQuestion` actually holds in this Claude Code (read from the documentation
only: if the answers arrive elsewhere, `answers_of` reads nothing and records nothing, said in `hook.log`); whether an
agent puts `ask_now.questions` to the user exactly as given; whether a dismissed dialog fires PostToolUse at all (the
documentation's failed call, an error text, records nothing either way); the question prompt in Herdr mobile (21.8).
The answer closes one turn late (above). `answeredBy` reads "sheet" (above). The command's status time is the local
time in English month names. A command typed while another agent owns the terminal goes to that agent as a prompt.

## Typed checklist lines

Built 2026-12-25 on branch `typed-checklist-store4`, the contract being `docs/design/Asks.md` 22 (the
declaration side and the store: 22.1 to 22.4; the dialog that draws a checkbox or Yes and No from `checklistTypes`,
`docs/design/Detail.md` 21, is another builder's). The owner, on the checklists answered in the dialog: many lines
are steps to perform or yes-or-no questions, and typing "done" four times is awkward. So the agent says, per line, how
it is answered, and ledgr carries that beside the lines; it guesses nothing from a line's words. The precedent is an
option's `{label, leads_to}` (Asks.md 16): the strings stay strings and the extra travels beside them in a parallel
list. Nothing of it was run by the builder: the tests are written, the lead runs them once on the merged tree.
Every example in the tests is invented (the recipe site).

### Where

| Part | Where | What |
|---|---|---|
| The reading | `lib/ledgr_asks.py` `CHECKLIST_TYPES`, `checklist_of(raw)` (now `(lines, types, problems)`), `validate(…, checklist=True)` | an entry a string or `{line, type}`; `checklist_types` beside `checklist` only when the list is not empty and a line is not text |
| The schema and the words | `bin/mcp/ledgr_mcp.py` `ITEM_SCHEMA` `checklist` (`items` `anyOf` a string and `{line, type}`), its description; the header comment | the event's ask and the turn file's entry carry `checklist_types` as `validate` gives it (nothing else in the server changed: the event is the validated ask, the turn file's entry is the event's ask) |
| The Stop | `lib/ledgr_extract.py` `tool_asks` (each typed line goes back as `{line, type}`), `snapshot_copy` (pops `checklistTypes`) | the re-emit carries the types exactly when the declaration did |
| The store | `store.js` `checklistOf(a)` (now `{hasList, checklist, types}`), `on_asks` (`fields.checklistTypes`, `take`), `on_capture`, `snapshot()` | the item's `checklistTypes`, right after `checklist` |
| The instruction | `lib/asks-instruction-ledgr.txt`, `-both.txt`: one sentence after the checklist sentence | 884 and 822 words (`wc -w`; 860 and 798 before) |

### The reading (22.1, 22.2)

`checklist_of` walks the entries in order and pairs each kept line with its type before any drop or cut, then cuts
the pairs to the first `MAX_CHECKLIST` and drops the list when fewer than `MIN_CHECKLIST` are left, so `types[i]` is
always `lines[i]`'s. An entry:

| Entry | Read as | Note (M its place as sent) |
|---|---|---|
| a string | a text line | as before (blank: "checklist line M is blank, dropped"; cut: "…cut at 160 characters") |
| `{line, type}`, `type` `step`, `yesno` or `text` | that line, that type | as a string's line |
| `{line}`, or `type` null | a text line | none |
| `type` anything else (another word, another case such as `Step`, a number, a list) | a text line | "checklist line M: unknown type 'checkbox', read as text" (the value as Python's `repr` writes it, cut at 40 characters) |
| an object whose `line` is missing, null or not a string | dropped | "checklist line M is an object without a line, dropped" |
| an object whose `line` is blank | dropped | "checklist line M is blank, dropped" (as a blank string), and no note for its type |
| neither a string nor an object (a number, null, a list, true) | dropped | "checklist line M is neither a string nor an object, dropped" |

The server prefixes "item N: " as for every item note. `types` is None unless a kept line is not text, so a list
of plain lines, or of objects all text, gives exactly what plain strings give (no `checklist_types` key: tested by
equality). A typed ninth line is cut with its type; a typed line in a checklist that is then dropped leaves no
types. The store's `checklistOf` reads the event's `checklist_types` the same way: each entry paired with its line
by index before the store's own filter (strings, squashed, not blank, the first 8), anything that is not exactly
`step`, `yesno` or `text` read as text, types longer than the lines ignored, shorter ones padded with text.

In `on_asks` a declaration's checklist puts `checklist` and, when it has types, `checklistTypes` into `fields`, and
`take` deletes `checklistTypes` when the event brings lines with no typed one, and both when it brings an empty
list; an event with no `checklist` key (or a list the store reads as none: fewer than 2 lines) keeps both. Where the
declaration lands is unchanged from 17.4 (a new item, a confirmed candidate, the same item, an open or deferred ask
it revises take the event's; an answered ask reopens as it was; a closed one raised again is a new item). A model
event sets none (its `fields` carry no checklist). A parked question's Request loses `checklistTypes` with
`checklist`. `snapshot()` and `snapshot_copy` leave it out, and `open_asks`, a block and the extractor never see it.

### Decisions the contract left open

- The note for an entry that is neither a string nor an object now says so ("is neither a string nor an object,
  dropped"); it said "is not a string, dropped", which reads wrong once objects are read. This follows the options'
  note of Asks.md 16. Asks.md 17.2's table still shows the old words.
- An object without a usable line has its own note ("is an object without a line, dropped"); an object whose line is
  blank gets the blank line's note. A line dropped for its own fault says nothing about its type.
- A type that is not a string (a number, a list, true) gets the unknown-type note too, not only an unknown word: the
  agent sent something it should hear about. A missing or null type is silent: it is a text line.
- Types are matched exactly (`Step` is unknown), as `kind` is; no case folding.
- The schema's `type` has no `enum`: an unknown type is read as text with a note, so a client that checks the schema
  must not refuse it (17.1's reason). The three words are in the property's description ("step, yesno or text.") and
  in the field's description. `line`'s description: "The line, as the user reads it."
- At the Stop, types not as long as the lines (no server writes them so) are not trusted: the lines settle alone,
  as an older server's entry does.
- The instruction's sentence, 24 words: "Mark a line step when the user only does or checks it off, yesno for a
  yes-or-no question; one that needs words stays plain." It sits after "(in a block: a numbered list in the
  summary)." and before "Keep asks separate …", so the block is not told to type anything.

### Sizes

| Text | Before | After |
|---|---|---|
| `asks-instruction-ledgr.txt` (`wc -w`) | 860 | 884 |
| `asks-instruction-both.txt` (`wc -w`) | 798 | 822 |
| The `checklist` field's description (characters) | 235 | 435 |
| The `declare_asks` description (characters) | 1,368 | 1,368 |
| The server's `INSTRUCTIONS` | unchanged | unchanged |

### Tests (written, not run by the builder)

- `tests/test_mcp.py` `typed_checklist_section` (after `checklist_section`): `CHECKLIST_TYPES`; `checklist_of`'s
  object form and a mixed list, every line text giving the plain reading, an object's line squashed and cut with its
  type kept, every malformed entry, an unknown type (another word, another case, a number, a list) and its value cut
  at 40, a blank line saying nothing of its type, the types following dropped lines, the first 8 with a typed ninth
  and eighth line, a dropped checklist with no types; `validate` without `checklist` (neither key) and with it (the
  types, the note), all-text equal to plain strings, an empty list; the schema's `items` word for word with no enum
  or length anywhere, the description at 435 characters, the server's instructions naming no type; the server: three
  items (typed, malformed and typed, plain), the notes word for word and in the text, the rows unchanged and alike,
  the event's ask with its types and its keys, the turn file equal to the event, `tool_asks` carrying the types
  through, an entry without types and one whose types are not as long as the lines settling with the lines alone,
  `snapshot_copy` leaving `checklistTypes` out. `checklist_section`'s checks now read `checklist_of`'s three parts,
  the new note for an entry neither a string nor an object, and the description's new words.
- `tests/test_store.mjs`, "Typed checklist lines" (its own count, `typedChecks`, after `checklistChecks`):
  `checklistOf` (types in order, all text, none, not a list, an unknown value, shorter and longer than the lines,
  alignment when the store's cleaning drops a line, a cut line, the first 8, a single line, an empty list, types
  alone); `on_asks`: set on a new item right after `checklist`, none for plain lines, all text byte for byte as plain
  lines, the Stop's re-emit with and without them, types without a checklist kept out, a revise with typed lines, a
  revise without a checklist, a single line, a revise to plain lines (the types go), an item gaining them, an empty
  list removing both, a guess (none on its candidate, the recorded ask byte for byte), a confirmed candidate, an
  answered ask reopened as it was, a closed one raised again; the snapshot, a round trip, a parked question. The
  checklist section's `checklistOf` checks now carry `types: null`.
- `tests/test-hooks.sh`: the checklist paragraph's check holds the new sentence word for word, and a new check holds
  the two files at 884 and 822 words.
- The corpus: `checklist-typed-lines` (green from 18; `fixtures/corpus/at.json` 18), a step, a yes-or-no and a text
  line declared as one ask (no note, the row 3, the ledger's lines and types before and after the Stop), revised
  with `repeat_of` to two plain lines (the types gone, before and after the Stop). `tests/test_corpus.mjs` derives
  `checklist_types` (the item's `checklistTypes`, null when none) for a ledger row. 59 cases.

### Limits and what is not verified

Nothing was run: no suite, no check, no live session; the Python files were parsed (`ast`), `store.js` and the
`.mjs` tests read with `node --check`, `test-hooks.sh` with `bash -n`. An older writer ignores `checklist_types` and
an older dialog draws a field per line, so nothing breaks; after a rollback an item keeps its `checklistTypes` beside
lines an older build may replace, so a reader should use the types only when they are as long as the lines (as
`leadsTo`, 16.4). Whether agents mark lines well is not seen; nothing checks that a `step` line is not really a
question, by design.
