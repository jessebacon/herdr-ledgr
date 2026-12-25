# Changelog

## 0.1.0 (unreleased)

First public shape of the mod. Built on Herdr 0.1.13, hc 0.1.18, Claude Code 2.1.311.

### The history rewritten: one author address on every commit (2026-12-25)

The audit before the push below noticed that the ten earliest published commits carried another author address than
the rest. On the owner's word ("yes") all of `main` was rewritten so that every commit carries the one address, and
force-pushed. Every commit hash changed. In the same pass every commit hash cited in a file or a commit message was
replaced by the new hash of the same commit (382 lines in 16 files at the tip, each differing by a hash and nothing
else), so the hashes in this changelog, in `CLAUDE.md` and in the design documents name commits that exist. Checked
after the rewrite: 160 commits before and after, the same dates, names and subjects in the same order, one address,
and every hash that heads a changelog entry in the history. A clone made before that day must be reset or made
again (`README.md`, Upgrading). The old history is kept on a local branch that is never pushed.

### Pushed: the away switch and typed checklist lines

On the owner's word ("Audit on Fable, then push"): 20 commits as a fast-forward of `main` (d326c06). The lead's scan
of every added line found nothing. The independent audit found one thing: two build notes named a builder's branch by
the machine-made name its worktree had. The unpushed commits were rewritten with descriptive branch names
(`typed-checklist-store`, `typed-checklist-rows`) and the documents' cited hashes updated, so no pushed commit holds
the old names. The audit's list of stale document lines (away's same-turn close in the README and CLAUDE.md, the
corpus count, a checklist note's wording, the README's missing row) was corrected in d326c06.

### d326c06 and before: a checklist line the user ticks or picks instead of typing

The owner: a checklist's lines are often steps to perform or yes-or-no questions, and typing "done" into each row is
awkward. "If the agent determines that a list item is yes or no, make it a toggle or checkbox rather than a text
input."

- `declare_asks`: a checklist entry is a string or `{line, type}`, with `type` `step`, `yesno` or `text`
  (`docs/design/Asks.md` 22). The lines stay strings; the types travel beside them (`checklist_types`, the store
  item's `checklistTypes`). An unknown type reads as text with a note; nothing is refused. ledgr guesses no type.
- The dialog (`docs/design/Detail.md` 21): a step row is a checkbox at the row's left and its line takes the full
  width; a yes-or-no row has Yes and No buttons where the field stood; a text row is unchanged. A tick writes
  `N. done`, a pick `N. yes` or `N. no`, so the answer sheet and the landing are unchanged.
- The instruction files gain one sentence (884 and 822 words); the `checklist` field's description is 435
  characters, was 235.
- Built by two Opus builders against one contract (0d42583; 2255994, 31de7a3, 555289b), merged, tested once on the
  whole (hooks 463, store 2,479, MCP 446, detail 4,657, the checklist body 181, the corpus 59 of 59 at 18) and
  installed. The builders' decisions: types match exactly (`Step` is unknown); the schema puts no enum on `type`, so
  a client that checks it cannot refuse what ledgr reads as text; types out of step with the lines read as all text;
  the demo's cutover ask (A11) now carries a checklist with one line of each type, so the preview images will differ
  once retaken; there is no keyboard way to tick or pick.
- Seen by the owner the same day on a test ask: the rows work; the checkbox was not level with its text and the
  Yes and No buttons were too small. Fixed and installed (`Detail.md` 21.6): the marks stand by the line's first
  line of text, the square is 16 px, and Yes and No are 28 px high and at least 60 wide. Two buttons, not a switch,
  because a row can also be unanswered.

### 2cfd1ce: away seen live; an answered ask closes at its own turn's end

- The owner tried the switch on the lead's session. `/ledgr away` was answered by the hook with no turn spent, the
  session was told at its next prompt, and the question prompt took his answer. Two things showed. A session
  running since before the install keeps its older MCP server: it returned no `ask_now` and the hook recorded
  nothing until `/mcp` reconnected it; after that `declare_asks` returned the question shaped and the answer landed
  (`answers_landed`, source `question`). And the answered ask stayed answered past its turn's end, the limit the
  builder had named; the owner: it should be completed in the same turn.
- 83ddbdc: `claude_hook.settle_answered` marks the turn file's entry of an answered ask `settled`, so the Stop does
  not re-emit the turn's own declaration and the store does not read it as raised again; `store.js` `on_asks`
  settles answered asks at a turn's own `tool` or `block` event with no ask left, as it did only for `skip` (never
  when the event carries asks, where the re-raise rules decide first, and never for an error). Store 2,425 checks,
  hooks 462. Installed the same day (4 files, the engine file copied to the overlay host); the next test ask closed
  at its own turn's end as answered by the person, and the earlier one with it.
- Not tried: the question prompt in Herdr mobile, `ledgr status`, an ask that does not fit. Not pushed.

### f32dd9d: the documents for away

- No code changed. `CLAUDE.md`: a status row for away, and the attention row's last sentence corrected (it said the
  switch was not built); the architecture's lines 1 and 4 (the prompt hook answers ledgr's own command lines in Claude
  Code's block form; a fourth hook, PostToolUse for `AskUserQuestion`; the away texts among what the hooks print; the
  switch, what a session is told, `ask_now` and `ask_in_reply`, the answer recorded); the runtime locations
  (`ledgr-data/away.json`, the session record's `away_told`, the turn file's `ask_now`, the command file in each
  config folder's `commands/`, the PostToolUse entry, the install state's record of the command file); the key
  bindings' paragraph (the command lines); the vocabulary (away, `ask_now`, `ask_in_reply`); a log entry dated
  2026-12-25; and a clause in the 2026-12-24 entry, in two places, saying the switch was built the next day.
- `README.md`: a row in the status table, a paragraph "When you are away" after Herdr's own signal, and What this mod
  touches (the hooks bullet now says four entries and names the away texts, the config folders bullet names the command
  file, and the agent-install sentence that said three hook entries now says four and the command file). `RECIPE.md`:
  the fourth hook entry, the command file and the away file, in a few lines (62,364 bytes before, the gallery drops it
  at 65,536; the new size is in the commit's report).
- `docs/design/Asks.md` is not touched: its 21.9 describes the Python side as built, and says nothing of the installer's
  part, the install or the live state.
- Built and installed 2026-12-25; not pushed; nothing of it tried live (below).

### 3a77a7a: away merged, its tests' JSON built before the substitution, installed

- The two builders' branches merged (9aa5804 the hooks, the question shaping and the recorded answer; e1b0ecc the
  installer's part). By the owner's rule the builders ran no tests; the lead ran them once on the merged tree.
- One hooks check failed and the run printed JSON errors: two lines of the new tests nested JSON with braces and commas
  inside a command substitution, which this machine's bash 3.2 misreads. 3a77a7a builds the JSON in a variable first
  (`test-hooks.sh`, 5 lines added and 2 removed); no product code changed for it.
- The run on the merged tree: the whole `tests/run-all.sh` passing but that one check; then hooks 461 after the fix; MCP
  418, no keystrokes 1,432, the attention test 137, the hand-back's text test 278, the corpus 58 of 58 at 17, store
  2,417, nav 382, list 1,019, seams 240; the installer's test 546; `herdr-app check` of the mod passing.
- Installed 2026-12-25 with the maintainer's answers file: 14 files written to `mods/ledgr`, the `ledgr` command file
  added to each chosen Claude config folder's `commands/`, the PostToolUse entry (matcher `AskUserQuestion`) registered
  in each chosen settings file, the installed mod identical to the repository, the doctor healthy and saying "away:
  here".
- A running session keeps the MCP server it started with, so it gets `away` and `ask_now` after `/mcp` or a resume; the
  hooks are new at once.
- Known, accepted and not fixed in this round: an ask answered through the question prompt closes one turn later than
  `Asks.md` 21.4 says (see 9c08d1b below). Not seen live: the command's answer in Claude Code, a session told, an agent
  asking with `ask_now`, the recorded answer, the question prompt operated in Herdr mobile. Not pushed.

### 9c08d1b: away, the Python side: /ledgr away and here, the told-once texts, ask_now, the answer recorded

- `Asks.md` 21.1 to 21.4, by one Opus builder in its own worktree (the notes are `BUILD-NOTES-hooks.md` "Away"). The
  switch: `ledgr_config.away()` and `set_away()` over `ledgr-data/away.json`, away only when `away` is exactly `true`,
  written whole and atomically. The UserPromptSubmit hook takes a prompt that is exactly `/ledgr away`, `/ledgr here`,
  `/ledgr`, `/ledgr status` or the three without the slash as a command before anything else of a prompt
  (`claude_hook.py` `away_command`, `command`): no turn, no `prompt` event, no note, no record made for a session first
  seen through a command, and its only output is Claude Code's block form with the contract's words, so the agent never
  sees the line. In an off space it says so and changes nothing.
- A session is told once, at its next real prompt, that the user is away (`lib/asks-away-on.txt`, 70 words) or back
  (`asks-away-off.txt`, one line), and at a SessionStart while away; never in `prose` or an off space (the record's
  `away_told`, `claude_hook.away_told`).
- `declare_asks`: every result carries `away`. While away, the blocking asks the call recorded that fit Claude Code's
  question prompt go into `ask_now` (`questions` shaped for it, at most four, and `handles`), the other blocking asks
  into `ask_in_reply`, needed asks into neither; `do_next` begins with the away sentence; the text adds the questions
  before it; the turn file keeps `ask_now.handles`. With away off nothing but `away: false` is added.
- `adapters/claude/post-tool.sh` (PostToolUse, matcher `AskUserQuestion`) and `claude_hook.post_tool`: for each answered
  question that is one of the turn's `ask_now`, one `answers_landed` event with `source: "question"` (`ledgr_spool`'s
  `answers_landed` gained the optional `source`). The adapter contract gained an optional `away` capability.
- The builder's decisions the lead accepted, where the contract was silent or went the other way: a run of spaces or
  tabs inside a command line reads as one space (a double space typed on a phone's keyboard should not send the line to
  the agent; a line break does not collapse); `away` or `here` typed again over the same state leaves the file as it is,
  so the status's "since" is when it changed; an ask fits only when its labels, cut at 60 characters, all differ; only
  an ask that is open (or pending, the writer behind) is put to the person, so a deferred or answered one that a
  declaration names is not asked again; `away` is on every `declare_asks` result, not on the other tools'; the answers
  are read from the response's `answers`, else the input's, matched to the turn's questions exactly or by their
  normalized text, a typed reply counting only when the call held exactly one of the turn's questions, ledgr's
  " (Recommended)" mark taken off an answer and the person's note on it kept after it. Claude Code's documentation
  (read through Context7) says a hook runs before a custom command expands and gets the line as typed, and that a
  block's `reason` is shown to the user and not added to the context.
- Not as the contract has it, and not fixed: `store.js` reads no `source`, so the answer is recorded with `answeredBy:
  "sheet"`; and the ask closes one turn later than 21.4 says. The answer lands mid-turn, in the turn in which
  `declare_asks` made the ask; at that turn's Stop the tool settle re-emits the turn's unsettled declarations, the
  answered ask among them, and the store counts a declaration that names it as raising it again, so it stays answered
  (ticked, not counted on the chip, no attention signal) until the next turn's `asks` event closes it as "answered by
  you". Two ways were named and neither built: the hook marking the turn file's entry settled, or `store.js` leaving an
  ask answered by `source: "question"` in the same turn out of what it counts as raised again.
- Tests written, not run by the builder: `test-hooks.sh` (a section "away"), `test_mcp.py` (`away_section`). Not
  verified: Claude Code showing the block's reason; what a PostToolUse input for `AskUserQuestion` holds in this Claude
  Code (read from the documentation only; if the answers arrive elsewhere the hook records nothing and says so in
  `hook.log`); an agent putting `ask_now.questions` to the user as given; whether a dismissed dialog fires PostToolUse
  at all; the question prompt in Herdr mobile. A command typed while another agent owns the terminal goes to that agent
  as a prompt; the status's time is local, with English month names.

### 974a1a3: away, the installer's part: the /ledgr command file and the PostToolUse entry

- `Asks.md` 21.6, by one Opus builder in its own worktree, in `setup/ledgr_setup.py` (the notes are `BUILD-NOTES-mod.md`
  25). New `mods/ledgr/bin/adapters/claude/ledgr-command.md`: a Claude Code custom command named `ledgr`, with the
  frontmatter `description`, `argument-hint` ("away | here | status") and `disable-model-invocation: true`, then two
  sentences telling an agent that the switch works only in a Herdr terminal where ledgr is on, so it changed nothing, to
  say that in one line and do nothing else. By Claude Code's documentation the marked file keeps its description out of
  every session's context until the person types it, and the prompt hook runs before the command expands, so inside
  Herdr the body never reaches the agent.
- The file is written to `<config folder>/commands/ledgr.md` beside each settings file the hooks go into, with no
  answers key of its own. A file of that name that ledgr did not write, or one of its own that was edited, is left as it
  is and said; ledgr's own older text is rewritten after a backup; a file byte for byte ledgr's text that the install
  state does not record is recorded and not written. The install state records it (a `files` entry with `kind:
  "command"`, the sha written and `made_dir` when ledgr made `commands/`, and the path in `commands`). A write that
  fails is a warning in the summary, not a stop.
- `HOOKS` gained `("PostToolUse", "post-tool.sh", "AskUserQuestion")`, the others keeping `"*"`; ledgr's entry is found
  by its script and appended as an entry of its own, so a person's own PostToolUse entries stay, and the uninstall takes
  only entries that hold ledgr's mark. An install from before has three entries and no command: the next run adds one
  entry and the command, removes nothing, and the run after writes nothing.
- `--check`: a hooks line per settings file that names a missing PostToolUse entry as a problem, a line for the command
  file (an earlier text or a file that is not ledgr's is a note; missing is a problem only where that file carries
  ledgr's hooks), and one line on away from `ledgr-data/away.json`: here, or on with the time and the session's first 8
  characters, and a note when the closing list is `prose`, so no session is told. The uninstall removes the command file
  only while the state records it and its sha is still the one recorded (and `commands/` with it when ledgr made it and
  it is empty); otherwise it keeps it and says why.
- Tests written, not run by the builder (`setup/tests/test_ledgr_setup.py`: `test_away_command_and_hook`,
  `test_away_remove_command`, `test_away_doctor_lines`, `test_away_install_upgrade_uninstall`; `test_settings_write` now
  counts four events). Not verified: that Claude Code lists a command marked `disable-model-invocation: true` in the
  slash menu with its description; that `argument-hint` shows as written; that a `commands/` file is read from the
  folder `CLAUDE_CONFIG_DIR` names (the documentation says that folder holds the personal settings, and the hooks rest
  on the same rule).

### be51dbc: the contract for away: a blocking ask through the agent's own question prompt

- `docs/design/Asks.md` Section 21, contract only (21.9, as built, followed with the Python side in 9c08d1b). The owner
  follows his terminals from Herdr mobile, which shows terminals and no mods. On 2026-12-24 he liked a switch: "I like
  the "switch" idea. that way I could "/ledgr away" and that would tell ledgr to use the default question mechanic";
  asked that asks then keep to that prompt's limits: "maybe if I'm away, ledgr should try to follow the contraints of the
  question prompt (work limit, choice limit, etc)"; and said of lists "A list is almost _never_ blocking in my
  experience". The attention signal (below) was built first. On 2026-12-25 he tried the command and asked "so is the
  switch in place? I tried "/ledgr away" and it said unknown command": it was not built. Asked whether a command file
  does any harm to the user experience, he was told what it adds (an entry in the slash menu, and nothing in a
  session's context, since the file is marked `disable-model-invocation`) and that the plain line `ledgr away` needs no
  file; he chose both: "do both and count this as my answer to the open question."
- 21.1 to 21.8: the switch (`ledgr-data/away.json`, one file for every session, written by the prompt hook, in no
  `config.json` key so it never races the settings dialog's writer), the command lines and the block answer, the command
  file; what a session is told (70 words at most); `declare_asks` while away (`ask_now`, `ask_in_reply`; an ask fits
  with two to four choices; needed asks stay in ledgr); the answer recorded by a PostToolUse hook; what does not change
  (the panel, the store, the writer, the extractor, `resolve_asks`, the list-back, the hand-back, the attention signal);
  the installer and the doctor; the tests; and the limits said plainly: that the question prompt can be operated in
  Herdr mobile is not verified (a terminal dialog driven by arrow and number keys, where the mobile key bar has arrows,
  Tab and Esc), the prompt holds less than an ask (no explanation, checklist or image; the summary does not travel), the
  command file, the block answer and the recording hook are Claude Code only, it rests on the agent asking when told,
  and the switch is one for the whole machine, so a session the owner is sitting at behaves as away too until `/ledgr
  here`.

### 02e6203: Published: the attention signal (2026-12-25)

- No code changed. `main` pushed on the owner's word ("Audit on Fable, then push"): 11 commits as a fast-forward,
  65ed879 to b3d4ac6. Before it, the lead's scan of every added line and an independent read-only audit of the range
  (every added line, the commit messages, the lines that exist only in intermediate commits): nothing private in any
  file; one finding, a line in nine commit messages linking to a Claude session, which the lead had also seen. That
  line was taken out of the unpushed messages before the push, which changed those commits' hashes, and b3d4ac6
  updates the hashes the documents cite; the files were otherwise byte for byte the audited ones.
- The push itself was first refused: the key SSH offered signs in as another account. It went through with the key
  of the repository owner's account named for that one command; no git or SSH setting was changed.

### 9e5c365: the documents for the attention signal

- No code changed. `CLAUDE.md`: a status row for the signal, the architecture's lines 1, 4 and 6 (the Stop's detached
  part now also writes one status report to the agent's terminal device; when it is raised, what is written and how it
  clears; the paste and ledgr's own blocked report), the constraints' first bullet (writes into a terminal are now of
  two kinds, the second pinned by `test_no_keystrokes.py` rule 17), the runtime locations (`asks.attention`, the
  session record's `attention`, `hook.log`'s `attention` lines), testing (`tests/test_attention.py`; the keystroke
  test holds 17 rules, and the two places that said 16 say 17), the vocabulary (attention signal) and a log entry
  dated 2026-12-24.
- `README.md`: a row in the status table, `asks.attention` among the config keys, a paragraph under How asks are
  found, and the two statements of What this mod touches that said the one paste is all the mod does to a terminal,
  which is no longer true, now say what the signal writes and which programs a Stop runs for it (`ps`, `hc get`).
  `RECIPE.md`: the hooks' one status report and `asks.attention`, and the sentence that said the only write into a
  terminal is `terminal.paste` (62,362 bytes, from 62,124; the gallery drops it at 65,536).
- `docs/design/Asks.md` 20.10 brought up to date by the lead in the commit after this one: the writer's half, the
  loop's fix, the paste, the live result. The design doc's Section 11 has no entry for this round.
- Built, installed and seen live by the owner on 2026-12-24 (the signal on the Mac and in the phone app; the paste
  through it). Not pushed.

### 8a9b841: the paste goes through while ledgr's own attention signal shows the agent as blocked

- The owner, with his answer on the first live test: "the "paste" button no longer works". The cause: `nav.js`
  `pasteBlock` refuses an agent whose status is `blocked` (its own permission prompt or question, not its input box),
  and the attention signal is that same status.
- `nav.js` `ownAttention(t)` reads the report Herdr keeps for the terminal (`report`, or `status` when that is the
  record itself): a blocked report whose message begins "ledgr: ", as text or as base64 (`ATTENTION_PREFIX`,
  `ATTENTION_PREFIX_B64`), is ledgr's own, the agent then sitting at its input box with a blocking ask open, so the
  paste goes on. Any other blocked report still refuses it. `busy()` reads the same. A report that cannot be read
  counts as not ledgr's own. It reads the message's beginning only.
- `tests/test_nav.mjs`: 16 lines more, nav 382 checks (364 before). No other test or file changed.
- Installed the same day (2 files written). A second blocking ask raised the signal again (turn 161) and the owner
  answered "It pasted".

### 498b4ee: the attention signal merged, its write loop made to fit rule 17, installed and seen live

- The two builders' branches merged (739eaea the Python side, 8a7ddf1 the writer's clear and rule 17). By the owner's
  rule the builders ran no tests; the lead ran them once on the merged tree.
- The first full run failed three checks of rule 17, which rejected how the helper's write loop was written: what
  `write_report` writes must come from `report()` alone, through a name bound to it or a slice of that name. 498b4ee
  changed the loop to write such a name, a report cut short being ended with the report's own last two bytes (`ESC
  \`); `herdr_attention.py` only, 8 lines added and 4 removed. Four other suites each failed one to three checks in
  that run and passed alone and in the second full run; the cause was not established.
- The lead read the helper's device and sequence code himself: nothing but fixed words, a number and base64 enters the
  sequence, and only a checked terminal device is opened, never through a link, never created.
- The second full run on the merged tree: the whole `tests/run-all.sh` passing; hooks 399, the attention test 137
  (new, in `run-all.sh`), no keystrokes 1,424 (rule 17 new), the hand-back's text test 278, MCP 387, the corpus 58 of
  58 at 17, store 2,417, nav 364, list 1,019, seams 240; the installer's test 466; `herdr-app check` of the mod
  passing.
- Installed 2026-12-24 with the maintainer's answers file: 13 files written to `mods/ledgr`, 1 engine file copied to
  the overlay host, the installed mod identical to the repository, the doctor healthy and reporting attention on.
- The live test was a real blocking ask at the end of the lead's own turn: `hook.log` shows `attention … turn=160
  raised`. The owner answered "It showed", adding "ON the mac I hear the "completed" sound and then right after that
  the "needs attention" sound": the agent's own `done`, then ledgr's `blocked` a few seconds later, as built. With
  that answer he reported the paste fault, fixed in 8a9b841 above.
- Not seen: the clear from the panel (Done, Not needed or Defer with no prompt), a second write after a late report of
  the agent's, another machine or agent, a session with a background task of the agent's still running (nothing is
  raised then). Not pushed.

### 38ff571: the attention signal's clear from the writer, and test_no_keystrokes rule 17

- `Asks.md` 20.5 (its second bullet) and 20.7, the writer's half, by one Opus builder in its own worktree. When an
  event the writer applies leaves a session that had an open, counted, blocking ask with none (Done, Not needed,
  Defer, a mid-turn declaration, Forget), `writer.js` runs `bin/adapters/claude/attention-clear.sh <session id>` once,
  after the save, as its own task, bounded by `exec`'s timeout and `within` (`ATTENTION_CLEAR_MS`, 10 s); a failure is
  one `writer.log` line. `blockingSessions` and `attentionClears` are pure and exported.
- The builder's decisions the lead accepted: the pass takes `blockingSessions` before its first event and after each,
  and the clear is not run for the session whose own turn's `asks` event it is (the Stop's Python side raises or
  leaves the signal itself), for the session whose own prompt it is (the agent's `working` replaces the record and the
  prompt hook drops the field), or for a cold stub (its items are in its file); the sessions wait in `attentionDue`
  and are checked again after the save (one with a blocking ask again, or gone cold, is skipped); a save that fails
  keeps them for the next pass that saves; the session id must match `ATTENTION_SID` (no leading dash, slash or line
  break, at most 200 characters) or nothing runs; the script's path is the Claude adapter's, fixed, and a missing
  script is a non-zero exit and one log line, with no `fs.exists` first. A takeover by another host loses the pending
  clears; the next prompt replaces the record anyway.
- `tests/test_no_keystrokes.py` rule 17: only `bin/lib/herdr_attention.py` opens a terminal device for writing, in
  `write_report`, its payload from `report()` alone, `report()` the one place the sequence is built (base64 for the
  free text); no other file names a terminal device or builds an OSC sequence; no JavaScript file holds 7501;
  `writer.js` starts `attention-clear.sh` in one place with the session id as its only argument, from
  `clearAttention`, called from `clearsDue` alone, called from `applyPass` alone. The helper's and the script's checks
  are not run, and say so, in a tree without them. `test_writer.mjs` section 56. `BUILD-NOTES-mod.md` 24.
- Cost: one pass over the store's items before a batch's first event and one after each event, and one `bash` and the
  script per transition. Written and not run by the builder.

### 7d1d76b: the attention signal, the Python side: a blocking ask raises Herdr's own "an agent needs you"

- `bin/lib/herdr_attention.py` (new; the standard library only, no import from ledgr): `report(fields)`, the one place
  the OSC 7501 sequence is built (fixed words, a number and base64; the finished payload is checked against that
  alphabet); `write_report(device, fields)`, the one function that opens a terminal device (a character device named
  `/dev/ttys<n>` or `/dev/pts/<n>`, never a link, never created, `O_NOCTTY`, the write bounded); `tty_of`, `read`,
  `raise_blocked` (the wait for the agent's own second report, the write, the recheck), `clear_blocked` (only its own
  report); and a command line, `show`, `raise` and `clear`, one JSON line and exit 0 each. Every `hc` and `ps` call is
  bounded at 2 s.
- At a Stop, last in `claude_extract.py`'s detached part, `attention_stop`: off, `prose` or an off space reads
  nothing; no blocking ask is one read of `snapshot.json` and no process; no recorded pid is no process. The session
  record gets `attention: {turn, at, msg}`, one `hook.log` line is written, and the prompt hook drops the field.
  `adapters/claude/attention-clear.sh <sid>` is the writer's way back (`claude_extract.py --attention-clear`).
  `ledgr_config.attention`, the doctor's attention line, and an `attention` capability in the adapter contract
  (optional; seven capabilities).
- The builder's decisions the lead accepted: `app` and `id` go into the sequence only as a word of letters, digits,
  `_` and `-`, and a record whose app is not such a word gets a report with no `app`; the device is found with `ps -o
  tty=,comm= -p <pid>` and the recorded `owner_comm` must still be the program there, so a pid reused after the agent
  exited is refused; the write is non-blocking and bounded at 1 s, a report cut short ended with `ESC \`; every text
  is cleaned before base64 (control, format and separator characters a space, one line, at most 240 characters), so a
  clear compares the cleaned message; the ask's text is cut at 80 characters with an ellipsis as the 80th, "oldest"
  being by the turn asked and then the handle's number; this turn's `asks` event is reconciled with a snapshot the
  writer may not have caught up with, by the event's time; before each write a guard reads the session record (another
  turn, or `working`) and the asks again (none left); a terminal `hc` cannot address (a remote one, the
  `LEDGR_TERMINAL` override) is `unread`; the record's `attention` is set at the first write, not after the recheck;
  `attention-clear.sh` drops the field only when it is unchanged since it was read and clears whatever
  `asks.attention` says now; test seams `HERDR_ATTENTION_TEST_DEV_DIR` and `HERDR_ATTENTION_PS`.
- Tests written, not run by the builder: `tests/test_attention.py` (new, in `run-all.sh`), a section at the end of
  `test-hooks.sh`, `setup/tests` `test_attention_report`. `BUILD-NOTES-hooks.md` "The attention signal", `Asks.md`
  20.10.
- Cost: a Stop with the switch on and the mode not `prose` now reads `snapshot.json` once even when its turn skipped
  extraction; part B lives up to about 15 s longer when it raises.

### b608b28: the contract for a blocking ask raising Herdr's own attention signal

- `docs/design/Asks.md` Section 20, contract only, nothing of it built. The owner uses Herdr mobile, which shows
  terminals and no mods, so a blocking ask in ledgr was invisible there ("there's no way to see ledgr in it. so when I
  have a blocking issue there's no way to proceed"), and he asked that ledgr use Herdr's own mechanic for an agent
  that needs the person ("we've never done that and some of my other mods would benefit from this"). Two ideas that
  were talked through are not built: an "away" switch (`/ledgr away`) that has the agent put blocking asks through its
  platform's own question prompt, and blocking asks said in the reply.
- Probed on 2026-12-24 (20.1) with Herdr's core and Claude Code 2.1.352, in throwaway terminals and in the lead's own
  session: the status report's syntax; that Claude Code writes the report itself, `done` at a Stop and again about 3 s
  later with a summary; that only the main record counts; that a `blocked` written 1.7 s after a turn's end was
  replaced 1.2 s later while one written 45 s after held for 95 s on all 31 checks; that a report written to the
  terminal device of the Claude process is taken by the core, though a process under Claude Code has no controlling
  terminal. The owner, watching the two-minute test: "it didn't show an iphone notification but my phone definitely
  gave a visual cue of both scenarios. and I heard the signal on my mac that my attention was needed as well"; then
  "please build this - thank you!".
- 20.2 to 20.9: when it is raised (a counted blocking ask, the agent stopped, after Claude Code's second report), what
  is written, the reusable helper, how it clears (the next prompt, or the writer when the last blocking ask closes),
  the switch `asks.attention`, the rule it touches (a second kind of write into a terminal, which the owner was told
  before he asked for the build; rule 17), the tests, and the limits said plainly.

### ba07d04: Published: copy everywhere, and the preview images (2026-12-10)

- No code changed. `main` pushed on the owner's word ("Push as they are", his answer on the two images): four
  commits as a fast-forward, ee79429 to 65ed879, after the lead's scan and the independent auditor's read of the
  range and of both images (their words traced to the demo's fixtures, their edges measured, their files'
  metadata read). The auditor could not read one faint word in the header of the first, uncropped list image,
  which sat in an intermediate commit; the two image commits were folded into one before the push, so only the
  cropped image is in the history. The installed copy was brought level first (the day's fifth install, one test
  file, the installer's whole suite passing).
- Known and not fixed: in the demo, at the panel's width, the header draws the pane's label and the turn's words
  over each other.

### 65ed879: copy everywhere, and the preview images retaken

- On the owner's word, three things by one builder, the tests run once at the end.
- aeb41d2: a copy icon beside the key's command in the settings dialog (`settings.js` `copyKeyCommand`, the icon
  `copy`, its word in its tooltip and accessible name, the status line saying what was copied). `test_no_keystrokes.py`
  rule 12 is relaxed for exactly that: `settings.js` may write the clipboard once, in that method, whose body is
  pinned whole and whose only caller is the button; a clipboard read, a second write or another caller still fails
  it. And code in an answer card: a label or a consequence that holds a code span is drawn through the dialog's
  link route, so the span copies with a click; such a card's own click picks after 40 ms (`body-choice.js`
  `CARD_CLICK_MS`, `detail.js` `pickCardSoon`, `cardLinked`) and only if no link of that card was clicked within
  that time before or after, since which handler Herdr runs first is not known; a card without code is drawn and
  picks as before. The builder's decisions the lead accepted: in a card with code the label takes the line's free
  width, so the star and the tick sit at the line's end; a path in a card opens the file, as elsewhere. Settings
  1,365 checks, the cards 146, detail 4,330, no keystrokes 1,240.
- 1fb401b: the install's run of the suite failed one check the change did not touch. `test_last_assistant.py`
  also reads the newest idle transcript on the machine, and that one ended in a local command run after its last
  reply, which is not a transcript as a Stop finds it; the test now skips such a transcript. No product code
  changed.
- This commit: the preview images retaken from the demo in the owner's window, not resized
  (`docs/preview-recipe.md`, the 2026-12-10 take): `docs/preview-list.png`, the panel alone, the asks one list with
  turn tags; `preview.png`, the dialog on an ask with two answer cards, one picked. The lead looked at each frame
  before it was kept (demo content only), chose the cards' frame for the gallery, and cropped the list frame's
  header row: in the demo, at that width, the header draws the pane's label and the turn's words over each other,
  a fault not fixed here. `README.md` describes the frames as they are.
- Installed the same evening, the day's fourth install (7 files written). Not seen drawn: the copy icon in
  Settings, a card with code in it.

### 4fbb0ee: published, the agent keeping its own list and code that copies

- No code changed. `main` pushed on the owner's word ("yes", the last line of the checklist ask): 23 commits as a
  fast-forward, 368397c to ee79429. Before it, the lead's scan of every added line and an independent audit of the
  whole unpublished range; `main` had moved while the audit ran (the two fixes from the owner's look), so the
  auditor read those commits in a second pass, and the push named the audited commit itself.

### ee79429: the owner's first look: copy works; more space round a block; where a small model's key goes

- The owner answered the checklist ask the same evening. A click on inline code copied it ("it did!"); the icon
  beside a block copied the block, where he expected it ("yep!"); the two settings rows read well ("yes! but does
  it tell them where to put a key for 'a small model'?"); he did not try the hand-back; the push, "yes".
- c7fc8dc: of how text with code reads he said "it could use a bit more padding above and below". The lead took it
  as the space above and below a block: `views.js` `CODE_GAP` 14 px, was 8. If he meant the inside of a block, that
  is Herdr's to draw.
- 52bf467 (merged as 5d137c5): the row "Who checks a reply for undeclared asks" did not say where a small model's
  key goes. Its line now names the Keychain item for the provider `config.json` names (`settings.js`
  `providerKeyOf`, read as `bin/providers/__init__.py` reads it; `words.js` `TURN_END_MODEL_LINES`): for
  `anthropic`, "using your API key from the macOS Keychain (service ledgr, account anthropic)"; for
  `openai-compatible`, a key from the same place "if the server needs one"; for `cli`, no key. Under it, for a
  provider that reads a key, the command that stores one (`keyCommandWords`, the README's), as text to select, its
  tooltip naming `./install.sh --check` as the way to see whether one is stored: the dialog runs no process and
  claims nothing about the Keychain. The builder's decisions the lead accepted: the command is shown for
  `openai-compatible` though its key is optional; an unknown provider's line says nothing reads the reply; and no
  copy button, because `test_no_keystrokes.py` rule 12 keeps the settings dialog off the clipboard and the brief
  forbade changing that file. Settings 1,186 to 1,342 checks. `Asks.md` 19.6, `BUILD-NOTES-detail.md` 35.6.
- Both installed the same evening, the day's third install: 5 files written, `herdr-app check` of the three mods
  and the installer's run of the suite passing, the installed mod identical to the repository, the doctor healthy.
  The lead's run on the tree: the full `tests/run-all.sh`, settings 1,342, detail 4,301, the installer's test 448.
- Before the push an independent audit read every line the range adds, its commit messages and its intermediate
  commits, and found nothing that must not be public.
- Not seen: the wider space, the key's line and its command (whether cmd-C copies the selected command there).

### ad71a5a: installed, the agent keeping its own list and code that copies

- No code changed. Installed from ebbda8c with the maintainer's answers file, as the ask the owner answered said it
  would be once the suites passed: 36 files written to `mods/ledgr`, 1 engine file copied to the overlay host,
  `herdr-app check` of the three mods and the installer's run of the offline suite passing on the installed copy, the
  installed mod identical to the repository, the doctor healthy before and after, the writer's host restarted by
  itself. The owner was sent one checklist ask for his look (the copy controls, the two settings rows, the push).
- The documents say so: `CLAUDE.md`'s status row and log entry, the design doc's Section 11, `README.md`'s status
  table (a row for the round) and its paragraph on the dialog's links (code that copies). `Asks.md` 18 and 19 say
  where their "As built" is; the adapter contract's heading counts six capabilities.
- Not seen live or drawn: any of the round. Not pushed.

### 93e545e: the documents for the agent keeping its own list, and for code that copies

- No code changed. `CLAUDE.md`: a status row for the round (the list-back, the hand-back behind a setting, the
  settings rows, code that copies), the owner's words on the flat list at the end of the Asks UX row ("the way the
  asks list works now is FAR superior than before"), the architecture's lines 1, 4 and 8, the runtime locations
  (`asks.listBack`, `extract.mode` `"agent"`, `extract.handbackText`, the session record's `listback_turn` and
  `handback`, `hook.log`'s `listback` and `handback` lines, install-state's `mode_written`), testing
  (`tests/test_handback.py`, the corpus at 58 cases and `at` 17), the vocabulary (list-back, hand-back, still open)
  and a log entry; the log's entry before it now points to it. `README.md` and `RECIPE.md`: `extract.mode` `agent`
  and `asks.listBack` among the config keys; in `RECIPE.md` also the list-back's note among what UserPromptSubmit
  prints and the Stop's one exception to printing nothing (62,124 bytes, from 61,679; the gallery drops it at 65,536).
  `bin/adapters/README.md`: the list-back, in the manner of the hand-back. `docs/design/Detail.md` 2.3: a text that
  holds a top-level fenced block is drawn in parts (20.3). The design doc's Section 11: an entry for the round. The
  entry below for 779f59c is headed with its hash.
- The lead's run on the merged tree (ebbda8c): hooks 373, the hand-back's text test 278, MCP 387, the corpus 58 of 58
  at 17, no keystrokes 1,236 with no rule changed, links 556, detail 4,301, settings 1,186, list 1,019, the checklist
  body 130, the cards 127, store 2,417, nav 364, seams 240, the installer's test 448, `herdr-app check` of both mods
  passing; the full `tests/run-all.sh` passed.
- Not installed, not pushed. Nothing of the round seen live or drawn.

### ebbda8c: the hand-back after its outside review

- An outside reviewer (Fable), who did not build the hand-back, attacked it by running it: the real hook scripts on
  scratch data folders, the text test on adversarial shapes, the installer through install, Settings and uninstall on
  scratch homes, and mutants of each guard against the suites. No blocker: the default path identical to before,
  event by event; no way found to hand a turn back twice; a handed-back Stop leaving what the contract says.
- The major finding: the text test could backtrack without bound, which the contract's last sentence ruled out. A
  run of backticks inside a line was cubic (a line of 1,000 took 4.4 s, of 1,500 18.8 s), a run of `.!?` not
  followed by whitespace and a run of a question's trailing marks quadratic; through the real hook a 1.4 KB reply
  passed the hook's 5 s limit. It runs in agent mode only. The builder's timing checks had used shapes that form no
  run.
- The minor ones: the installer forgot a "no provider" choice once the mode was agent (the next `./install.sh --yes`
  saved provider `anthropic` and warned of a missing key); the doctor's turn-ends line counted Stops for turns (a
  continuation's Stop was a second) and any tool call as "declared" (`tool asks=0` included); tests that let mutants
  through (the race without its locked check, and a "no detached part" check that passed on a handed-back Stop
  exiting 0). And notes: go-aheads such as "Can I delete the old starters table?" read as offers and stayed silent;
  status idioms and courtesy closers fired ("Give me a moment while I rerun the suite.", "Please find the summary of
  the changes below.", "What do you think?"); English only; no warning on a Claude Code too old. Beside them: the
  reading of `extract.mode` sat outside the decision's `try`, so an exception there would have failed a default-mode
  Stop.
- e4acf78 (its documents 2d3ad3f, merged as ebbda8c; `docs/design/Asks.md` 19.3, 19.8 and 19.9,
  `BUILD-NOTES-hooks.md` "The hand-back" and "The outside review"), by a fifth builder (Opus), each fix shown to fail on
  the code as it was or on a mutant the old suites let through. The test is linear by construction: inline code by one
  pass over a line's runs of backticks (`_code_spans`), sentence ends by one pass over the runs of `.!?` (`_ends`), a
  question's trailing marks by `rstrip`, links' bodies that cannot hold their own opening, a unit's lines joined once.
  What it reads is bounded (`bounded`): the last 20,000 characters (60,000 before), every run of one character cut to
  16, the last 300 sentences. The worst case found costs about 15 ms; 19 shapes are held under 200 ms, 7 of which
  failed on the module as first built.
- The rules: a request for leave before a step that cannot be undone is a question (`PERMIT` at the start, then a word
  of `STEPS`: delete, drop, remove, overwrite, wipe, reset, force, push, deploy, publish, release, merge, send,
  migrate, pay, in their forms), unless it offers more ("Can I also delete ...?"); the status idioms and six
  courtesies are quiet; "please" after an opening bracket or an unspaced dash reads ("(please confirm the date)").
- The Stop: the reading of `extract.mode` is inside the decision's `try`, so a failure leaves an ordinary Stop in any
  mode, logged once; a claim refused because the record is gone or at another turn logs `why=stale` (`again` stays for
  a turn another Stop of it claimed first). The doctor counts turns checked, not Stops, "then declared" needs `asks=` 1
  or more, and in agent mode it says when the `claude` it finds is older than 2.1.163 (a problem) or its version is not
  read (a note), from the version its preflight already reads. `derive` keeps provider `none` through agent mode
  (install-state `mode_written.said`), so a reinstall after an uninstall that deletes `ledgr-data/` writes
  `block-only`, not `block-first`.
- Asks.md 19.8 gained the limits the review named: English only, and only the last 20,000 characters and 300
  sentences; an earlier block of the turn when the transcript lags and the input has no final message; a turn another
  Stop hook continues is never checked.
- Tests: `test_handback.py` 200 to 278, `test-hooks.sh` 371 to 373 (6 rounds of 4 Stops of one turn, exactly one
  handed back a round; part A's exit status 10; a "no detached part" check that sees one), `setup/tests` 416 to 448.
  Any `extract.mode` but `agent` behaves as before.

### e30b998: code that copies with a click in the detail dialog

- The owner: "in the 'details' pane it often asks me to 'run code' for something and since there isn't a
  right-click, we should add a 'copy' button to any code snippet". f8e4345 (its documents 1566f0d, merged as e30b998;
  `docs/design/Detail.md` 20, `BUILD-NOTES-detail.md` 36): wherever the dialog draws an agent's markdown with its link
  handler (an ask's title and text, its explanation, a checklist's lines, the reply opened under the quote line, a
  question's, a pin's and a branch's message), a code span that is not a path is a copy link
  (`https://ledgr.invalid/copy/<the code>`, `links.js` `findCode`, `copyLinkFor`), its text reading as before; a text
  that holds a top-level fenced block with code is drawn in parts (`splitFences`), each block a `TextView` of its own
  with a copy button beside its top right (`views.js` `codeBlock`, `icons/copy.svg`, its word "Copy" in its tooltip
  and accessible name only). Text shown verbatim, a branch's preamble and an answer card are unchanged.
- What is copied (`codeToCopy`): the code without its final line break or trailing blank lines, so a pasted command
  does not run by itself, and from a single line one leading `$ ` off; through `cx.write_to_clipboard`, nothing staged,
  focused or run, the dialog left open. The status line: "Copied: " and the code cut at 60 characters, or "Copied N
  lines" (`codeCopiedWords`).
- The builder's decisions the lead accepted: the icon button on every surface, the brief's fallback (a one-word link
  under a block) used nowhere, since `readable` still returns one box, so every part stays selectable and the reply's
  passage stays marked and scrolled to; the button beside the block, not over it (the mod cannot pad inside the
  block's own background, and a long first line would run under it), which leaves the block 28 px narrower, and laying
  it over is a two-call change should the owner prefer it; one route for both, the button handing `openLink` the
  block's copy link built in the click, so a block's code never travels through markdown; the fence rule for links
  widened (a fence inside a quote or a list item is skipped too, for paths as well); never linked, a span with a line
  break, a blank one, one of dots alone; the demo's `fixtures.js` unchanged, its code spans now copy links, no demo ask
  holding a fenced block.
- Its runs: links 476 to 556, detail 4,242 to 4,301, list 1,019, no keystrokes 1,220 with no rule changed, `herdr-app
  check` of the mod and of a scratch copy whose demo ask holds a command and a block, shown to fail with a wrong call
  in `codeBlock`. Not seen drawn: how Herdr draws a code span that is a link, the block's row and its button, whether a
  click meant to start a selection on a linked span copies instead.

### 5c60231: the list-back

- The owner had asked how a superseded ask leaves the list; nothing showed the agent its own open asks.
  13e8691 (merged as 5c60231; `docs/design/Asks.md` 18, its 18.8 as built, `BUILD-NOTES-hooks.md` "The list-back"):
  the session's open, counted asks of earlier turns (verdict `open`, `createdTurn` below the turn; not candidates,
  suggestions, deferred, answered or rejoining asks), oldest first, at most 8, each text cut at 100
  (`ledgr_extract.still_open_rows`, `still_open_of`, `still_open_lines`), reach the agent with one rule: withdraw by
  `resolve_asks`, with a note saying why, an ask your own work has since made moot, never one because it is old.
- Where: the `declare_asks` and `resolve_asks` results (`still_open`, `still_open_more`, and `still_open_rule` when the
  list is not empty; in the text "Still open from earlier turns:", before `do_next` and the pointer, which stays
  last); a note at a real prompt (`bin/lib/asks-note-open.txt`) when neither the hooks' last showing (`listback_turn`)
  nor the session's newest ledgr tool call is within 5 turns, after the candidates' note and from the same read of
  `snapshot.json`; and a SessionStart with source `compact` or `resume`. Never in `prose` or an off space; a prompt
  with no note due imports nothing more than before. `asks.listBack` `false` turns it off; no settings row. No model
  call, nothing new in the store: a withdrawal is an ordinary `resolve_asks`.
- The words: the rule joins both instruction files (860 words for `ledgr`, 829 before; 798 for `both`, 767), the
  server's instructions (2,519 characters, 2,362) and the `resolve_asks` description (674, 572).
- The builder's decisions the lead accepted (18.8): the result's lines begin with "- ", the lines of the note, from one
  function; a result also leaves out the asks this call's items and the turn file's entries name (`repeat_of`), since
  with the writer behind a revision has no handle yet and its ask would be listed beside it; `[]` also when the
  writer's fault is set on the session's cold file or the call's event was held; at a prompt the list-back runs only
  in a space that was on and is on, a missing `snapshot.json` is seen before `ledgr_extract` is imported, a failed read
  by the candidates' note is not repeated, and a cold file that cannot be read counts as none found (nothing printed,
  `listback_turn` set); at a session start the rows include the record's own turn, since compaction can come in the
  middle of a turn.
- Tests: `test_mcp.py` 363 to 387, `test-hooks.sh` 303 to 336 (three earlier checks now expect the list-back after what
  they expected), the corpus's `listback-declare` and `listback-resolve-moot` (failing on e1c770c's server; 55 of 55 at
  16). The merge: both builders of the hooks had added a section at the end of `test-hooks.sh` and of
  `BUILD-NOTES-hooks.md` and a paragraph to the hook's header, and both were kept; `at.json` 17.
- Not seen live: the note in a real session, an agent withdrawing under the rule, the tokens it costs.

### 4f2bf62: the hand-back's wording names an ask already declared

- The lead's change to the shipped wording (`bin/lib/asks-handback.txt`, `words.js` `HANDBACK_TEXT`, `Asks.md` 19.4):
  "If it is an offer, a status, an ask you already declared, or a question you do not need answered, declare nothing
  and reply with only: ledgr: nothing to declare". The text test reads the reply alone, so a reply that mentions an ask
  recorded earlier fires it (the builder's table: `reask`, the one known negative that fires).

### 842e96f: the hand-back behind a setting, the Python side

- ab90421 (its documents 5abc6a0, merged as 842e96f; `docs/design/Asks.md` 19, all but 19.6, as built in 19.9;
  `BUILD-NOTES-hooks.md` "The hand-back"). `extract.mode` gains `agent`, read one way (`ledgr_config.turn_end`:
  exactly `agent` is the agent, exactly `block-only` nobody, anything else the small model, so `block-first`, the
  default, `always-model` and an unknown value as before). With `agent` a reply that declared nothing goes to no model
  and no audit (`extract()` gives `skip`, gate `agent`). Instead the Stop hook's synchronous part
  (`claude_hook.handback`) runs a pure text test (`bin/lib/ledgr_handback.py` `looks_like_ask`: a need anywhere, or a
  question put to the user in the closing part that is neither an offer nor a courtesy; code, quotes, tables and the
  pointer line removed first) and, when it fires, records `handback: {turn, at, why}` on the session record and prints
  `{"hookSpecificOutput": {"hookEventName": "Stop", "additionalContext": …}}` with `asks-handback.txt` or the person's
  `extract.handbackText` (`ledgr_config.handback_text`, at most 1,200 characters), `{sentence}` filled. Nothing else of
  the turn is recorded until the Stop after the continuation, an ordinary one. Never with `stop_hook_active`, never
  twice in a turn. Any other `extract.mode` behaves exactly as before.
- The builder's decisions the lead accepted (19.9): the turn file is checked after the text test, so the extractor's
  module (about 16 ms to import) loads only when the test fired; "a block at all" includes an unterminated one
  (`has_block`); `fired=0` lines carry `block`, `declared` and `notext` beside the contract's words; with no
  `last_assistant_message`, the transcript's last assistant text of the turn whose prompt id is the record's, else
  none; the test also drops table rows and masks double-quoted spans and links' URLs; a request for a go-ahead ("Shall
  I proceed with the migration?") is a question, an offer is not. The form: the hooks page names no version, Claude
  Code's CHANGELOG dates a Stop hook's `additionalContext` that keeps the turn going to 2.1.163, and the build machine
  runs 2.1.332; `handback_out` keeps the `decision: "block"` form for an older one behind a constant, and no version is
  read at run time. The installer: `extract.mode` could not join `CFG_SHARED` without changing install-state's
  `config_written`, which tests pin, so it has its own record, `mode_written: {wrote, said}`, read by `keep_mode`;
  provider `none` still writes `block-only` on a first install. The doctor's line "turn ends checked by the agent, last
  N: X handed back (Y then declared, Z nothing to declare)". The adapter contract and `adapter.json` gained
  `hand_back`.
- The text test's table, every corpus case's `live.reply` and every extraction fixture's reply: no negative by its
  text fires; `reask`, a negative only because its asks are recorded, fires; `live-step-split` ("Let me know what comes
  up.") is the one positive missed.
- Tests: `tests/test_handback.py` (new, in `run-all.sh`, 200), `test-hooks.sh` 303 to 338, the corpus 53 to 56 at 17
  (`agent-mode-no-model`, `agent-mode-audit-off`, `agent-mode-then-model`, each failing on e1c770c), `setup/tests` 395
  to 416. Timing on the build machine: a handed-back Stop, median 77 ms through `stop.sh`; `looks_like_ask` on a 20 KB reply,
  3 ms.
- Not seen and not known: Claude Code acting on the output, how an agent answers it, how Claude Code writes the hook's
  text into the transcript; a Claude Code that ignored the output would leave that turn without records and the
  session `working` until the next prompt.

### 56e133d: the settings rows for a turn's end

- 432631f (`docs/design/Asks.md` 19.6, `BUILD-NOTES-detail.md` 35): two rows under "Asks below the threshold".
  "Who checks a reply for undeclared asks": three chips, A small model, The agent and Nobody, writing `extract.mode`
  (`block-first`, `agent`, `block-only`; `config.js` `EXTRACT_MODES`, `turnEndOf`), with a line for the value shown.
  "What the agent is told", drawn only while the first row shows The agent: a field holding the person's
  `extract.handbackText` or ledgr's words (`words.js` `HANDBACK_TEXT`, held equal to `bin/lib/asks-handback.txt` by a
  test), growing with its text, at most 1,200 characters, and an icon button that puts ledgr's words back
  (`icons/reset.svg`), its word in its tooltip and accessible name. The owner's reason for the field: "shouldn't we
  expose the prompt given to the agent so that a user can adjust if they want? like in the settings?" `adapters.js`
  counts the extractor as in use only for the small model.
- The builder's decisions the lead accepted (35.3): a write once typing pauses 800 ms, at once on the icon button, and
  at the close (through `saveConfig`, `release` handing it a context of its own); a failed write keeps the field's
  words for the next pause or the close; words that equal ledgr's after trimming count as none; the key taken out,
  never written, for ledgr's words, an empty field or blanks; the cut by UTF-16 units, never inside a surrogate pair;
  a hand-written `always-model` or unknown word shows as A small model; the field made in the constructor whatever the
  mode; the caret kept by a private `withCaret` over `detail.js` `caretAfter`, which live in `detail.js`, not
  `detailing.js` as the contract named; the placeholder "Left empty, ledgr's words are used."
- 56e133d, the lead's: `main.js`'s list of the settings dialog's rows names the two, and `Asks.md` 19.6 names the
  caret helper's real home.
- Its runs: settings 966 to 1,186, detail 4,234 to 4,242, list 1,019, no keystrokes 1,220 with no rule changed,
  `herdr-app check` of the mod and of a scratch copy with the dialog in agent mode, shown to fail with a wrong call on
  the field. Not seen drawn: the field's growth, the icon inside the frame, the accent outline, the placeholder.

### e1c770c: the contract for the list-back and the hand-back

- The owner, asked through ledgr which of three pieces to build of the lead's answer to whether the active agent can
  manage the list: "The list-back now, the hand-back behind a setting". `docs/design/Asks.md` 18 (the agent is handed
  its own open asks in the tool results, in a note at a prompt and at a session start after a compaction or a resume,
  with a rule to withdraw what its work made moot) and 19 (behind `extract.mode` `"agent"`, the Stop hook sends the
  agent back once when a reply that declared nothing reads like a request; its wording a text the person can change in
  Settings). Contract only; `bin/lib/asks-handback.txt`, the shipped wording, read by nothing yet.

### 779f59c: seen live and published: the asks as one list; two questions answered

- No code changed. The owner, in a five-line checklist ask on the installed build: every open ask showing and none
  folded by turn, "Yes it looks perfect!"; the turn tag, "looks good!"; the dialog's rail across turns, "yes this is
  fine for now"; pasting two turns' answers as one sheet, "I will try in the future"; the push, "yes". `main` pushed,
  four commits (the owner's own tab-bar commit, the flat list, its two document commits).
- He asked how a superseded ask leaves the list and how much model use the mod makes of its own; the answers are in
  `CLAUDE.md`'s log (2026-12-10). In short: nothing has the agent review its open asks, so a stale one stays until
  he closes it; and the mod's only model call is the fallback extractor, whose per-call usage the provider computes
  and nothing records.
- Open, his next question: whether the active agent can manage the list itself, in place of the extractor. The
  lead's answer is in the same log entry; nothing of it is decided or built.

### 368397c: the asks as one list, not grouped by turn

- Shown his panel with open asks from five turns of which only the newest turn's was drawn, the older four each folded
  to a line, the owner said the asks should not be grouped by turn, "because multiple turns buries the older open
  asks. If anything you can just tag/pill each ask by their turn". 86562cd (`docs/design/Detail.md` 19,
  `BUILD-NOTES-detail.md` 34, its documents dbc5b51): ASKED OF YOU is one flat list (`listing.js` `askList`), the cards
  first, then the rest, the newest turn first in each, with no group head and nothing folded by turn. When the listed
  asks come from more than one turn, each card and line carries a dim tag naming its turn ("turn 17", its tooltip
  "Asked at turn 17"; `rowModel`'s `tag`, `manyTurns`), cut down to nothing on a narrow row before the request gives up
  `ROW.tagTextMinW` (120 px). Which asks are counted and shown is unchanged (`placeOf`, `itemVerdict`), so no count,
  chip or tool result moves.
- One paste block under the last row pastes every answer waiting, whatever its turn, those typed on asks below the
  threshold too. Several turns' answers travel as one answer sheet: one marker line, a second line naming the turns
  ("Answers to your asks from turns 12 and 17:", `confluence.js` `answersSheet`), then the `A<n>:` lines, in the order
  asked. The landing parser reads only the marker and the `A<n>:` lines, so one `answers_landed` marks each ask once and
  the hooks, the parser, the store and the writer are unchanged. The dialog's rail lists the same list, and its primary
  button and cmd-Enter, in the dialog or the list, paste every answer waiting.
- The asks below the threshold, which each turn's group ended with, are one fold behind the quiet line, second after
  the candidates' ("below threshold (N)", `quietOf`'s `below`, cursor key `sug`); `ledgr.suggestions` (alias
  `ledgr.below-threshold`) opens or closes it, and the quiet line with it. Gone: the turn group heads and their fold
  state, `store.js` `groupOpen`, `cursorTurn`, and the cursor keys `group:<turn>`, `sheet:<turn>` and `sug:<turn>`
  (now `sheet` and `sug`).
- The builder's decisions the lead accepted: `Reader.copyAnswers` keeps a `turn` argument that no longer selects
  anything, because `test_no_keystrokes.py` rule 7 pins `pasteSheet`'s call as text; a suggestion's lane is the fold's,
  `below`, so five corpus cases (`audit-table-loop`, `below-setting-block-reask`, `below-setting-fold`,
  `below-setting-revise`, `below-setting-threshold-lag`) find their suggestions in `panel.below`, not `panel.asks`, their
  counts, chips and `open_asks` unchanged; the tag's 120 px minimum is not scaled with the text, so a hovered card fits
  at text scale 1.6 in the panel's 280 px.
- The builder's runs: list 1,019 checks (965), detail 4,234 (4,172), settings 966, links 476, clip 38, body-choice 127,
  body-checklist 130, seams 240, the corpus 53 of 53 at 15, store 2,417, writer 1,226, nav 364, no keystrokes 1,220
  with no rule changed, `herdr-app check` of the mod and of a scratch copy with the demo forced on (ten tags, the one
  block and the quiet line built). `tests/run-all.sh` and `test-hooks.sh` were not run. Not seen drawn: any of it. Not
  tried live: a sheet of several turns landing through the hook, how an agent reads "from turns 12 and 17", cmd-Enter
  reaching the panel.
- The lead's run on the merged tree: hooks 303, store 2,417, writer 1,226, no keystrokes 1,220, nav 364, list 1,019
  (965), detail 4,234 (4,172), settings 966, seams 240, MCP 363, the corpus 53 of 53 at 15, `herdr-app check` passing.
  Installed the same day on the owner's report (the installer's suite and the three mod checks passing, the installed
  mod identical to the repository). Not pushed; nothing of it seen drawn.

### e3915eb: the owner's tab bar drops its Quota button

- The owner's quota mod left the right-hand panel stack for a chip in his status row, so the overlay's `my-tabs`
  no longer draws a Quota panel button, no longer handles `toggle-quota`, and no longer counts `quota` among the
  panels that stay across spaces; a per-space choice recorded as `quota` before this is dropped at start
  (`RETIRED_PANELS`). The button had been removed from the installed copy only, and the install of 12:44 brought it
  back from this file, so the change is made here. Installed by copying this one file; `herdr-app check
  mods/my-tabs` passes. ledgr's own code is unchanged.

### a3d57b6: an ask opens at its top again; the owner's look at the reworked dialog

- The owner answered a seven-line checklist in the build of 238cb66, line by line: the field beside its line, "YES!
  It looks great!"; a few sentences in one row with the rail shut and then open, "this is excellent!!"; Tab scrolling
  to the later rows, "YES it does"; the rail's toggle and Paste's place, "YES!"; the width, "it's great!". So seen
  live by him: the rows' fields growing beside their lines, the body following Tab, the rail shut and opened, the
  footer's Paste, the dialog at 940 px.
- One change he asked for: "always open at the top please". The body had opened scrolled to the field the keyboard
  goes to. Now the focus the dialog gives itself on opening reveals nothing (`detail.js` `quietFocus`), and any later
  focus of that field reveals it as before. Detail 4,172 checks (4,169); two checks that expected a reveal from the
  first focus after an open now expect none.
- Not reported on: whether the body follows a field that grows past the bottom edge while he types.
- Pushed with the commits before it, on his word ("yes!").

### f6e1155: the dialog wider, its rail shut on request, the rows' fields beside their lines, the body following the keyboard

- The owner's second checklist, answered in the build of 528662f. Right: the outline stays on the row typed in. Not
  wanted: the field under its line at full width ("It really muddies the UI we had established ... maybe keep the
  original but let those text boxes grow?"). And asked for, having "been using this interface" and liking it: a
  slightly wider dialog, a body that scrolls as he tabs to rows below its edge and as a field he types in grows past
  it (his screenshot: the last line of the answer field behind the footer), and a rail that can be shut, shut by
  default for a single ask.
- 0771155 (`docs/design/Detail.md` 17, `BUILD-NOTES-detail.md` 32): a row's field is beside its line again, in a
  column 40 % of the row and at least 220 px, still a textarea growing from one row to six. Each row is its own child
  of the scrolling body, drawing its share of the box, so the body can reveal it; the body reveals the field that
  takes the keyboard (Tab, Shift-Tab, a click, the dialog opening) and the one that grows while it has it
  (`revealField`, `fieldGrew`), and scrolls at no other time. An ask taller than the dialog so opens at its first
  empty row or its answer field, where it opened at its top.
- 3c6a378 (`Detail.md` 18, `BUILD-NOTES-detail.md` 33): the dialog is 940 px wide (860), the rail's 248 unchanged. A
  toggle at the left of the header (`icons/sidebar.svg`) shuts and opens the rail: shut by default for a rail of one
  ask, open for more, a click holding until the dialog closes and, for rails of more than one, remembered for the
  next. Shut, the ask takes the whole width and the primary button stands at the right of the footer; it is always in
  exactly one place. Line lengths in the size estimate are worked out from the ask's width (`askWidth`, `lineChars`).
- 238cb66, the two joined by a third builder: the checklist rows' estimate takes the ask's real width in both rail
  states (`checkChars(s, width)`), with the numbers of the affected checks worked out again from the constants.
- Runs on the joined tree: detail 4,169 checks (3,797), the checklist's own 130, list 965, no keystrokes 1,220,
  `herdr-app check` of the mod and of scratch copies with the rail shut and open. Installed the same day (the
  installer's suite and the three mod checks passing, the installed mod identical to the repository).
- Not known until seen: whether Herdr's `scroll_to_item` follows a field that is only partly out of view (if it counts
  such a field as visible, typing past the bottom edge is still not followed, though Tab to a hidden row is); the rows
  touching as one box; the toggle beside the tile; the footer's button sized to its content; the remembered choice
  across dialogs. Not pushed, on his word ("not yet").

### c45cfde: a checklist's rows: the outline stays put, and a field for a long answer

- The first checklist ask anyone answered, the owner's, in the installed build. Seen by him: Tab and Shift-Tab move
  between the rows' fields; the fields look right, with no second frame inside; what he typed was still there after
  closing and reopening; and his answer came back through the sheet as the numbered lines of `Asks.md` 17. Of a
  checklist in a window of its own, which Herdr's overlay kind `window` would allow (read in its typings, not tried):
  "probably only when you ask for it", the dialog having been "actually pretty good" for it. Not built.
- Two faults he named, fixed in 528662f (`docs/design/Detail.md` 16, `BUILD-NOTES-detail.md` 31). The accent outline
  jumped to the next row at the first character typed, because it marked the first empty row: it now marks the row
  whose field has the keyboard, and the first empty one only when none has (`detailing.js` `outlinedRow`; a row's
  focus and blur now redraw). And a row's field was one line in a 220 px column, hard for a long answer: it is a
  textarea under its line at the row's full width, one row growing to six (`makeRows`, `CHECK_FIELD`).
- The stored answer stays one line a row, as the head's grammar needs. Enter could not be made to move to the next
  row (the typings give a textarea no way to keep its break out), so a line break typed or pasted into a row is set
  at once to the space it becomes: what is shown is what is stored.
- The builder's runs: detail 3,797 checks (3,730), the checklist's own 118 (103), no keystrokes 1,220, `herdr-app
  check` of the mod and of five scratch copies, and eight mutations each shown to fail a check. Installed the same
  day (the installer's suite and the three mod checks passing, the installed mod identical to the repository). Not
  seen drawn before that install; not tried live: Tab from a textarea row, Enter and cmd-Enter in one.
- The lead sent that checklist ask, and the one that checks these fixes, through a fresh run of the installed server
  for its own session, its session's server process being older than the `checklist` field.

### 1d33cb7: the preview images retaken

- No code changed. `preview.png` (the gallery's image) and `docs/preview-list.png` now show the ask's dialog and the
  list as rebuilt: the dialog open on a decision, with the rail of the turn's three asks, the cards and what each leads
  to, the answer field and the footer's icons; the list with two blocking asks as cards, one line for the third, the
  tick, the bar and Paste 1. Staged by `docs/preview-recipe.md` in the maintainer's window on his word ("Now"), from a
  throwaway session in a scratch folder, and undone afterwards: the session, its asks and its pin forgotten through
  the panel's own events, the space, tab, pane, text scale and clipboard as before.
- The frames are 1212 x 1041, smaller than the older 1475 x 1262, and that is wanted: "I intentionally wanted the
  window smaller so that the image was clearer". The recipe has a section for this take: no resize, the crop found by
  reading one row of the shot's pixels so the sidebar was never looked at, the commands that changed with the new list.
- Seen drawn in those frames, for the first time by anyone but in the owner's own first looks: the list's cards,
  line, tick and paste block, the rail with several asks, the tile's glyph for a decision, and cards whose second
  lines a real agent declared itself (the throwaway session's server was the installed one).
- Noticed there and not changed: the cursor card's Done tick and an answered card's tick are two marks that look
  alike; the drawn ellipsis of a cut card sits at the card's right edge, apart from the text.
- The owner saw both images before they were committed: "Commit and push".

### 8daa1d7: published

- No code changed. The owner: "Push; leave chartr's record as it is". `main` is pushed to
  `github.com/jessebacon/herdr-ledgr` as a fast-forward, 66 commits: asks declared first with its three outside
  reviews, the setting for asks below the threshold, plain words and the checklist rule, the option's consequence, the
  checklist's lines, a confirm's yes or no, the ask's dialog (the frame, the body, the cards, the checklist's rows, the
  first look's fixes), the list's card and lines, the paste block and the quiet line, and these documents.
- Before it: the outside audit of the unpublished range (the entry of 2026-12-08), the chartr record taken out of the
  unpublished history (the entry below), and a rescan of the rebuilt commits, 8,686 added lines, with no link, path,
  id or address that is not an invented one.
- Only `main` went up. The local branches (each piece's, and the two `backup/` ones) stay local.
- chartr's record of this work stays on the maintainer's disk as it is; chartr's own check wants its documents
  committed on the home branch and so no longer reads it. How chartr keeps a public repository's record is open, and
  is a question for chartr.
- Still to do: `preview.png` and `docs/preview-list.png` show the dialog and the list as they were; the retake
  (`docs/preview-recipe.md`) needs the maintainer's window. Not reported on by eye yet: the rail with several asks, a
  checklist's rows, the list's new rows, the paste block and the quiet line, cmd-Enter in the list.

### 4f6df6b: the chartr record leaves the repository

- No code changed. The audit's first open point was that a push would publish `chartr/`, the work's plan, briefs and
  log. Asked, the owner chose "Take chartr/ out first": "for a public repo like this, I would like to gitignore
  /chartr assets". It had come into the repository on the lead's reading of his word "chartr" in "update all docs,
  chartr, ledgr, etc", then his "breakdown ok" to the proposal the lead made.
- So the 57 unpublished commits after bec16a7 were rebuilt without that folder, by a script that created new commits
  and moved nothing until the result was checked: 42 commits kept with their authors, dates and messages, the 15 that
  touched only `chartr/` dropped, and every commit hash the documents and messages cite carried over to the rebuilt
  commit (a dropped commit's to its nearest kept ancestor, whose files are the same). Checked on the result: no
  commit after bec16a7 holds a `chartr` path; the six documents that differ from before differ only in hashes, 51
  lines; no hash of the old range is cited anywhere; all 38 citations of rebuilt commits are reachable from `main`;
  what is already public is untouched and still an ancestor. The old line of commits is kept on a local branch,
  `backup/pre-chartr-removal-20261209`, which is never pushed.
- `/chartr/` is in `.gitignore`: the record stays on the maintainer's disk and chartr goes on reading it there. The
  pieces' ids in this file (`chartr/B-01/P-0005` and the like) name that local record. Two sentences above that had
  cited chartr-only commits no longer carry a hash.
- The installed mod is unchanged by this (the six files are documents). Not pushed.

### 4ee8a8c: the audit before a push, and what it found

- No code changed. A reader that built none of it went over all 78 unpublished commits for anything private or
  secret, by term lists derived from the machine (never printed), by overlap with the ledger's recorded text, and by
  reading the additions. Verdict: fit to push as a fast-forward of `main`, nothing that needs history rewritten.
- Closed here: `README.md`'s and `CLAUDE.md`'s rows that still said not installed or not seen drawn; the body of work's
  and the sidebar stage's "done when", which still said a yes or no is answered in the list; the last piece's pointer
  to reports that do not exist; `.claude/` (agents' worktrees) now in `.gitignore`.
- Left to the owner, asked of him: this push is the first public mention of `chartr/` (the plan, each piece's brief,
  and a log of assignments with times, agent labels and model names); and the corpus's earliest fixtures are
  paraphrases of the one real session they came from, the domain replaced and no name, id or path kept, with runs of
  at most nine ordinary words in common.
- Noted, not in this range: ten commits already public carry an author address on another domain.
- Still to do after a push: the preview images, which show the dialog and list as they were.

### 32ed45d: seen live: the dialog and its three fixes

- No code changed. The owner, on the installed build: of the dialog, "this is looking good"; of the three fixes, once
  reinstalled, "All three are right" and "well done". So seen by him on his screen: an ask's dialog opening in its
  frame, the title on two lines, the answer cards and a pick, an image pasted into the answer field becoming an
  attachment with the caret after it, the line under the title, three cards of one width.
- Not reported on, so not known: the rail with several asks and a move along it, the footer's icons and their
  tooltips, the quote line and the reply opened, a checklist's rows (no agent has declared a checklist yet), a
  candidate's or an archived record's dialog, the list's card, lines, ticks, paste block and quiet line, cmd-Enter
  in the list, what Herdr does with a dialog larger than the window.
- The probe's second round is not run and its piece is closed (`chartr/B-01/P-0004`): a scratch dialog in his window
  would now show less than the real one does.

### 67e30d3: the first look's fixes: a line under the title, cards of one width, the caret kept

- The owner's first look at the installed dialog: "this is looking good", with three faults, two shown in screenshots.
  7cdb085 (`chartr/B-01/P-0015`, `docs/design/Detail.md` 15, `BUILD-NOTES-detail.md` 30) fixes the three.
- No division between the title and the scrolling body ("text on text"): the ask's header gets a 1 px line under it
  with room above and below (`detail.js` `askHead`; `FRAME.head` 34 to 45).
- Cards of different widths: a card alone in its row was about 15 px wider than the two above it, because a card had
  its padding and border on top of its half of the row and the empty cell beside it had neither. Every cell of a row
  now has one box, the filler included (`body-choice.js` `cell`), and a long label wraps inside its card.
- The caret jumped to the start of the answer field when an image became an attachment: the field's text was set
  again and nothing put the caret back. `detail.js` `withCaret` now sets text and caret together at every place the
  dialog rewrites a field (`caretAfter`, pure: a caret before the change stays, one after it moves by the change's
  length, one at an insertion passes it, and after an attachment line it stands behind the line's break).
- The builder's runs: detail 3,730 checks (3,642), the cards 127 (86), no keystrokes 1,220, `herdr-app check` of the
  mod and of two scratch copies, with a wrong call planted in the header and in the filler shown to fail. Installed
  the same evening: 5 files written, the installer's suite and the three mod checks passing, the installed mod
  identical to the repository. Not seen drawn before that install; whether Herdr's `set_value` moves the caret as
  assumed is taken from the owner's report.

### a265eab: installed: the new dialog and list

- No code changed. From d4d67df, on the owner's word ("when this is done - install and notify me"; back at his desk,
  "install when complete"), with the maintainer's answers file: 53 files written to `mods/ledgr` (the two body files
  and the seventeen icons among them), 3 engine files copied to the overlay host, `herdr-app check` of the three mods
  and the installer's own run of the offline suite passing, the installed mod identical to the repository, the doctor
  healthy before and after. The writer's host restarted by itself at the install. No push notification went out: he was back at the terminal,
  and the reply told him.
- What this install carries beyond the dialog and the list: the option's consequence and the checklist's lines in
  `declare_asks` (a running session's MCP server takes them after `/mcp` or a resume), the instruction's checklist
  wording (at a session's next start), a confirm's Yes and No.
- Nothing of the dialog or the list had been seen drawn before it. `CLAUDE.md`'s status row says what was run.

### d4d67df: a checklist answered line by line

- 6aa81b4 (merged as 6c74a56; `chartr/B-01/P-0008`, `docs/design/Detail.md` 14, `BUILD-NOTES-detail.md` 29). In the
  dialog a checklist ask has one outlined box with a row per line: a tick once the line is answered and a ring until
  then, the line whole, and a field. The next empty field is outlined; the keyboard starts there; Tab and Shift-Tab
  move field to field and on to the answer field; cmd-Enter in a row pastes the turn's answers. Segments under the
  title fill line by line, and the list's segments fill by the same count (`listing.js` `checklistAnswered`, held equal
  to `detailing.js` `checklistCount` by a check). No number is drawn.
- The answers are the draft's head, through the cards' seam (`checkSplit` in `SPLITTERS`): the longest run from the
  draft's first line of lines that are exactly `<n>. <answer>`, n rising and within the checklist; anything else is
  the rest, so a draft typed by hand lands whole in the answer field. A line break inside a row's answer becomes a
  space. Where the typed words would read as the head's next line, one blank line is kept between them (the answer
  sheet drops blank lines). `checklistHead` composes the head from the rows and `checklistValues` reads it back; the
  seam's three rules hold for every string (34 drafts in the checks, 200,000 random cases in the builder's run).
- A row past the answer's limit is refused with a message and set back; a row left behind by a move writes nothing; a
  candidate's and an archived record's rows are plain text.
- Its runs: detail 3,642 checks (2,841), the checklist's own 103 (39), list 965 (954), no keystrokes 1,220 with no
  rule changed, `herdr-app check` of the mod and of eight scratch copies (none, some and all answered, eight rows, with
  options, a candidate, an archived record), each path shown to fail with a wrong call. Not seen drawn: whether
  Herdr's input draws its own frame inside the field, and whether it reports focus, on which Tab depends.
- The lead's run on the merged tree, every piece of the dialog and the list in it: hooks 303, store 2,417, writer
  1,226, no keystrokes 1,220, nav 364, list 965, detail 3,642, settings 966, the cards 86, the checklist 103, seams
  240, MCP 363, the corpus 53 of 53 at 15, the installer's test 395, `herdr-app check` of both mods passing.

### 82ec27f: answers as cards, and the draft's head

- 080bd92 (merged as 94c3d59; `chartr/B-01/P-0007`, `docs/design/Detail.md` 13, `BUILD-NOTES-detail.md` 28). An ask's
  choices (`choicesOf`: its own options, or Yes and No for a confirm that names none) are cards in the dialog, two to
  a row: the label, a star on the one the agent recommends, and under it what choosing it leads to (the item's
  `leadsTo`, `Asks.md` 16). The picked card has the accent border and a tick; a click on it again unpicks it. A
  candidate's, a closed ask's and an archived record's cards are drawn and take no click.
- The seam under it, for every body: an ask's answer is still one draft string, and a body may own its head.
  `detailing.js` `draftParts(it, draft)` gives `{head, rest}` and `draftJoin(it, head, rest)` the draft, through one
  table of splitters by `bodyOf`. For a choice the head is the draft's first line when it is exactly one of the
  choices; the answer field shows and edits the rest; a pick writes the head. Everything else that touches the draft
  (the cut at the limit, the attachment lines and the three image routes, the flush on a move or a close, the answer
  sheet, the rail's done) works on the whole draft as before. Three rules hold for every string and are checked in a
  loop: joining with no head gives the rest; splitting and joining gives the draft back; a head the body owns comes
  back out with the same rest.
- The builder's decisions the lead accepted: a label followed by a lone line break is not a head (it would not join
  back the same); the head lives in the dialog and is not re-read on every keystroke (a label typed by hand would
  double); a pick that would pass the limit is refused with a message, not cut; commands pick and never unpick; a
  change event from a field that is no longer current writes nothing.
- Its runs: detail 2,764 checks (2,353), the cards' own 86, no keystrokes 1,220 with rule 16 unchanged, `herdr-app
  check` of the mod and of seven scratch copies (two, three and four options, a card picked, a yes or no, a candidate,
  an archived record), each also shown to fail with a wrong call in a card. The lead's, on the tree merged with the
  paste block: list 954, detail 2,841, settings 966. Not seen drawn.

### e3c78b6: the turn's paste block and one line for the quiet folds

- 518fd40 (merged as d79aebe; `chartr/B-01/P-0013`, `docs/design/Detail.md` 12, `BUILD-NOTES-detail.md` 27). Under a
  turn's cards and lines, where the sheet line and its sentence stood: a thin bar (N of M answered, the ticked asks of
  the turn) and one button, the dialog rail's own, "Paste N" or "Copy N" with the paste icon and its keycap, off at 0
  with a tooltip that says why (`listing.js` `sheetModel`, `panel.js` `pasteBlock`, `views.js` `shareBar` and
  `primaryButton`). `ROW.sheetHowMinW` and its checks are gone: no words stand beside the button to be squeezed.
- At the bottom of ASKED OF YOU one quiet line names what is behind it with its counts ("1 unconfirmed · 1 deferred ·
  4 closed · 3 archived") and, opened, shows today's folds, each its own line with its rows and actions; it replaces
  the footer's three folds and the `unconfirmed (N)` line's place (`quietLines`, `quietOf`). The folds are cursor
  entries now. A cold session opens it by itself, as its older items showed before.
- The threshold menu is off the panel; the settings dialog's Threshold row is the place. `menu:threshold` opens
  Settings; the script command `threshold:<level>` still writes it.
- Not asked for and kept: cmd-Enter in the list pastes the cursor's turn's answers (or the newest turn's with an
  answer) when the list holds the keyboard, since the button shows that keycap; the capture box's and the dialog's are
  untouched. Not tried live: whether the key reaches the panel.
- Still to bring in line, outside that piece's files: comments in `main.js`, `settings.js`, `reader.js` and
  `writer.js`, and the threshold menu's mentions in `README.md`, `RECIPE.md` and `Detail.md` 1.10.
- The builder's runs: list 954 checks (841), seams 240, the corpus 53 of 53, `herdr-app check` of the mod and of two
  scratch copies in the demo (the quiet line closed and open, the paste block at some and at none). The lead's, on the
  tree merged with the ask's body: list 954, detail 2,430, settings 965, no keystrokes 1,220, `herdr-app check`
  passing. Not seen drawn.

### caeadb4: the ask's body: the explanation, the quote line and the answer field

- 4ff4aae (merged as 1e5cbbd; `chartr/B-01/P-0006`, `docs/design/Detail.md` 10, `BUILD-NOTES-detail.md` 25): inside the
  frame an ask's body carries no section label. From the top: the ask's text whole, only when the title is cut; an
  archived record's or a candidate's words; the explanation (the summary, whole); the quote in one line, cut with an
  ellipsis, which opens the whole reply under it with the passage marked and, there, around and whole, Go to anchor or
  Resume, and the three Copy chips; the body `bodyOf` names; the answer field; the result lines and the questions'
  rows. Gone with the labels: the foot line (its facts are in the tile's tooltip; the hash is on no surface) and the
  hint under the box (its words are tooltips).
- The answer field is today's box with its wiring untouched (the draft, the cut, cmd-Enter, the three image routes):
  one raised frame with the placeholder "Add to your answer", the attach control and Paste answer as icons inside it,
  one row high (three for a free ask) growing to eight (`set_auto_grow`, `detailing.js` `fieldRows`). The two-column
  fitting (`noteFit`, `fitAnswer`, `answerFrame` and the rest) is removed, and `askSize` is estimated again for the
  shorter body: most asks open at the 430 px floor.
- New files `body-choice.js` and `body-checklist.js`, one function each, drawn through `bodyOf`: for now the old option
  chips, and the checklist's lines numbered and whole. The cards and the rows with fields replace them.
- The merge met the list's piece in `Detail.md` and `BUILD-NOTES-detail.md` only (both had appended a section); both
  are kept, 10 and 11, 25 and 26.
- The builder's runs: detail 2,353 checks (2,242), no keystrokes 1,220 (1,200: two more files under the per-file
  rules), `herdr-app check` of the mod and of twelve scratch copies of the dialog on a free ask, one with options, one
  with a checklist, a candidate, an archived one and a yes or no, the reply closed and open. The lead's run on the
  merged tree, with the list's rows in it: hooks 303, store 2,417, writer 1,226, no keystrokes 1,220, nav 364, list
  841, detail 2,353, settings 965, seams 240, MCP 363, the corpus 53 of 53 at 15. Not seen drawn.

### ad05cbc: the list for orienting: a card for what blocks you, one line for the rest

- 6bbfbf1 (`chartr/B-01/P-0011`, `docs/design/Detail.md` 11, `BUILD-NOTES-detail.md` 26), built to the board the owner
  leaned to. An open ask in ASKED OF YOU says what is asked and nothing else. One that blocks is a card (raised, a thin
  outline in the blocking colour, the diamond, the request on at most two lines with a drawn ellipsis, since Herdr has
  no line clamp). Any other is one line: today's marker, the request cut with an ellipsis. A tick at the right (the
  dialog's `done` icon) marks an ask that has an answer: "Answered, not pasted yet", or "Answered, sent to the agent"
  once its sheet has landed. A checklist ask has a small segment per line under its request (none filled until the
  dialog's checklist rows exist).
- Off the surface for these rows: the handle, the pill and the state word. The row's tooltip opens with them in words
  ("Needed, a decision. Ask 5, answer ready") and the row has an accessible name. Done stays on the hovered or cursor
  row as the `done` icon button; the row's own Paste answer button is gone (`listing.js` `askLook`, `rowModel`'s
  `look`, `tick`, `bar`, `name`; `panel.js` `askRow`).
- Unchanged: the turn groups, `placeOf`, every row inside a fold, questions, pins and branches, the cursor's keys, the
  chip and the counts. This reverses "one line per item" for a blocking ask only.
- The builder's decisions the lead accepted: an answered or rejoining ask is a line too, so a row does not change its
  look when its sheet is pasted; a card carries the tick and the segments; the card's text keeps today's weight.
- Its runs: list 841 checks (749), seams 240, the corpus 53 of 53, no keystrokes 1,200, `herdr-app check` of the mod
  and of a scratch copy in its demo (cards, a line with Done and its tick, an answered line, three segments); the
  lead's: detail 2,242 and settings 959 on the merged tree. Not seen drawn. The tick takes the theme's `done` colour,
  which is not green in every theme.

### 64c0b5e: the dialog's frame: the rail, the ask's header and the icon footer

- 1e67422, d4fe716, 12a3c77 (merged as 8ec4fb9; `chartr/B-01/P-0005`, `docs/design/Detail.md` 9,
  `BUILD-NOTES-detail.md` 23): an agent ask's dialog, whatever its state, is one frame. A rail at the left lists the
  turn's asks (for an ask in a fold, that fold's asks) and is the only pager: a thin bar for the share done, one entry
  per ask, and the one primary button (Paste N with its keycap, or Promote or Reopen where that is the ask's next
  step). The header is a tile (the level's colour, the kind's glyph), the ask's text as the title cut at two lines,
  and close. The footer is icon buttons: Done, Defer (today's menu), Not needed, Ask about this, More, and previous
  and next. Every icon's word is its tooltip and accessible name. The body is today's sections in one column for now.
  Pins, questions and branches keep the dialog they had.
- New with it: `mods/ledgr/icons/` (seventeen SVG files drawn in the text colour), `detailing.js` `bodyOf`, `askSize`,
  `railOf`, `railDone`, `sheetCount`, `tileOf`, and a dialog sized in pixels from the ask (860 wide, 430 to 720 high)
  where it was a share of the window. Off the surface: the header's session, pane, state word, demo pill and "3 of
  19", the footer's key hints. Not in the proposal and added: More (three dots), which holds Go to anchor, Resume
  session, a suggestion's Promote, a deferred ask's Reopen and Copy the text; and a plain dot in the tile for `do` and
  `review`, which have no glyph.
- 39ddd30, the lead's: the panel passes the ask and the text scale to `detailSpec` (without them `askSize` was never
  used and every ask opened at 860 x 600).
- An outside review (a reader that did not build it, told to attack it): no render fault. It ran `herdr-app check`
  on a scratch copy of the dialog in a dozen states and showed with wrong calls that the check does refuse them: the
  six UI methods new to the mod (`accessibility_label`, `role`, `line_height`, `border_r`, `right`, `bottom`) exist
  in Herdr 0.1.21 with the argument types used. Drafts are posted before every move, every action of the old dialog
  is reachable, pins, questions and branches draw as before. It found eight smaller faults.
- 6e917c5 (`BUILD-NOTES-detail.md` 24), the eight, each pinned by a check that fails on 39ddd30: the body returns to
  its top on a move; the dialog is sized for the tallest ask on its rail (`railSize`, the panel's `railFor`); TEXT
  returns to the body when the title is cut; in a fold that mixes them a question steps over asks, as an ask's rail
  leaves questions out; a long rail scrolls to the shown ask; `h_full()` on the rail and the ask; an alpha is
  appended to a theme colour only when it is `#rrggbb` (`views.js` `withAlpha`); the rail's names say what it holds
  and the tile's tooltip nests no brackets.
- The first builder stopped before the fixes with its context full and handed its pointers on; a second builder made
  them. Not seen drawn, any of it: how the frame lays out, the title's two lines, tooltips over a dialog, the menus
  opening from an icon, what Herdr does with a dialog larger than the window. Not installed.
- The lead's run on the merged tree: hooks 303, store 2,417, writer 1,226, no keystrokes 1,200, nav 364, list 749
  (747), detail 2,242 (1,901 before the frame), settings 958, seams 240, MCP 363, the corpus 53 of 53 at 15.
- The sidebar, the same day: shown the two redrawn boards, the owner leaned to "what blocks you first" ("I've been
  instinctively using the sidebar list to 'orient' myself and then I always open the details pane"). So nothing is
  answered in the list: the card lost its two answer buttons on the canvas, the piece that put answer chips in a row is
  dropped (`chartr/B-01/P-0012`), the threshold menu goes to Settings ("that sounds good for now"), and the two
  remaining sidebar briefs are rewritten to that. He also said: "when this is done - install and notify me".

### 26d12c6: the sidebar boards with fewer words

- Design only, no code (`chartr/B-01/P-0010`): the two proposed sidebar boards are redrawn as revision 2 on the
  owner's canvas and `docs/design/Asks-UX.md` section 4 describes them. The rule was the dialog's, fewer words and no
  mark that needs explaining, so the boards invent none: they reuse today's level markers and the dialog boards'
  tick, progress bar, segmented bar, star and Paste button.
- The first draft of the spec put a small kind tile on every row. The drawer stopped before writing: the dialog
  boards teach only two kind glyphs and none exists for `do`. Five kinds would be five glyphs to learn, so the
  sidebar has no kind tile; the kind and the handle are in the marker's tooltip.
- Proposed with them: the threshold menu leaves the panel for Settings. One request is shown cut at two lines; Herdr
  has no line clamp, so a build caps the height and draws the ellipsis itself.
- The document also says what of section 5 is built (the option's consequence, the checklist's lines, the confirm's
  yes or no) and what Probe P2 read. Not seen drawn by the lead or the drawer; the owner's pick is asked.

### 73515a8: a checklist as separate lines

- bb6fa26 (merged as dfe731d; `chartr/B-01/P-0002`, `docs/design/Asks.md` 17): `declare_asks` takes `checklist`, an
  optional list of strings on an item, one short line per need. Each line is squashed to one line and cut at 160
  characters (`ledgr_asks.py` `MAX_CHECKLIST_LINE`, `config.js` `LIMITS.checklistLine`); the first 8 are kept. A line
  that is not a string or is blank is dropped with a note, so is a checklist of one line (it is the ask itself), and
  a value that is not a list is left out with a note; nothing is refused. An empty list removes the item's checklist,
  no key keeps it. It travels on the event's ask, the turn file and the Stop's re-emit (`tool_asks`) into the store
  item's `checklist` (`store.js` `checklistOf`); `snapshot.json` leaves it out, a model event sets none, and the block
  and the extractor never read it. A result's item row carries `checklist`, the number of lines.
- The answer to a checklist ask stays one draft: `1. <answer>` per line answered, then any other words. The store's
  draft, the answer sheet and the landing parser are unchanged.
- The words: the checklist paragraph of both instruction files ends "and its checklist holds them, one short line each
  (in a block: a numbered list in the summary)", 829 words for `ledgr` (828) and 767 for `both` (766); the
  `declare_asks` description says "one line each in its checklist", 1,368 characters (1,378); the server's
  instructions are unchanged. The corpus: 53 cases at 15 (2 new, failing at 14).
- In the same commit as these documents, `listing.js` `checklistOf(it)` (an agent ask's checklist lines, trimmed) and
  `todoOf(it)` (the summary, then the lines as a numbered list): the dialog's WHAT TO DO draws `todoOf`, because the
  summary need not repeat the lines and nothing else drew them, so a checklist shows in today's dialog. The row's
  tooltip still shows the summary alone; rows and fields per line come with a later piece.
- Not seen: any agent declaring a checklist in a live session; anything drawn. Not installed.
- The lead's run on the merged tree: hooks 303, store 2,417 (2,375), writer 1,226, no keystrokes 1,200, nav 364,
  list 747 (737), detail 1,901 (1,898), settings 956, seams 240, MCP 363 (342), the corpus 53 of 53 at 15, the
  installer's test 395, `herdr-app check` of `mods/ledgr` passing. One of the builder's `test_mcp.py` runs failed 4
  checks in the off-space section, which this change does not touch, and passed on every rerun: not investigated.

### 61b5b23: an option can say what it leads to, and what Herdr lets a dialog draw

- 9ad84f6 (merged as 0cf4fb6; `chartr/B-01/P-0001`, `docs/design/Asks.md` 16): an option of `declare_asks` is its
  label, as before, or `{label, leads_to}` with one line on what choosing it leads to. After the tool, `options` stays
  the list of labels and `leads_to` travels beside it (the event, the turn file, the Stop's re-emit) into the store
  item's `leadsTo`: as long as `options`, `""` where an option has none, the key left out when none has one. One line,
  cut at 120 characters, never refused; a malformed option is dropped with a note, never the item. It follows `options`
  (an event with options replaces both, one without keeps both), a model event sets neither, and `snapshot.json`
  leaves it out. The block and the extractor stay labels only. With string options alone the event and the store item
  are what they were. Nothing draws it yet: the dialog's answer cards will.
- Outside the brief's list, and needed: `ledgr_extract.py` `tool_asks` rebuilt each declared entry from its labels at
  the Stop, which would have erased the consequences at every turn's end; `test_corpus.mjs` shows a ledger row's
  options so a case can see them. The corpus: 51 cases at 14 (2 new, failing at 13).
- Checked in Claude Code's documentation by the lead: a combinator nested inside a tool schema's `properties` is
  accepted and sent unchanged (only one at the schema's root is flattened), so the `anyOf` on an option is allowed.
  How a model fills it is not seen.
- e4c1af4 (merged as 7a6dae4; `chartr/B-01/P-0004`, round 1): Probe P2, `docs/build-notes/BUILD-NOTES-detail.md` 22.
  Read from Herdr 0.1.21's typings, manual and shipped mods, nothing opened: a mod draws SVG files from its own
  folder in the text colour; an icon-only button takes a tooltip and an accessible name; a card's accent outline and
  corner disc are drawable; there is no line clamp (two lines need a capped height and a drawn ellipsis); an overlay
  takes pixels or shares and cannot be resized once open, and whether a dialog opened with no height follows its
  content is not known. The second round, written out in 22.6, opens a scratch dialog and waits for the owner's time.
- The lead's run on the merged tree (the three pieces together): hooks 303, store 2,375 (2,326), writer 1,226, no
  keystrokes 1,200, nav 364, list 737, detail 1,898, settings 956, seams 240, MCP 342 (322), the corpus 51 of 51 at 14,
  the installer's test 395, `herdr-app check` of both mods passing. Not installed; nothing of it seen drawn.
- No builder's chartr report is in the repository: Claude Code refuses a subagent's write of a report file. Each
  builder returned its report as text. Asked how to record them, the owner first asked why a chartr file was being
  written at all ("that's for the chartr mod to manage"), then chose "Turn reports off in this repo": `chartr.toml`
  `layers = []`, a piece closes on its merge, and the first two are closed. chartr's own skill
  text has the builder write that file; a way for chartr to take a report itself would be a change in chartr.

### dbc42e2: a confirm that names no options is answered Yes or No

- dbc42e2, the first piece of the dialog work to land (`chartr/B-01/P-0003`), by a builder in its own worktree.
  `listing.js` `choicesOf(it)` is the one reading of an ask's choices, `{options, recommended, implied}`: its own
  options as stored, or Yes and No (`words.js` `YES_NO`) for a `confirm` that names none. Today's dialog draws its
  OPTIONS chips from it and both pick commands index it, so a confirm is answered with one click.
- Two things change with it: OPTIONS now shows for an ask of any kind that has options (it was drawn for a `decide`
  only), and a closed confirm shows Yes and No, not clickable, as a closed decide shows its options.
- Left as it was: the panel's own `pick:<handle>:<n>` with no dialog open still reads the stored options, so on such a
  confirm it says there is no option; the piece that puts answers in the row takes it up.
- The builder's runs: list 737 checks (712), detail 1,898 (1,856), no keystrokes 1,200, `herdr-app check` passing.
  Not seen drawn. Also at this point the work went under chartr, the owner's work-tracking contract, and
  `CLAUDE.md` says so (2a100e5); its record is local, see the entry of 2026-12-09.

### bec16a7: the turn's paste line no longer squeezes its words

- The owner's screenshot of the installed panel: beside "Paste 0 answers into pane t26" the words "type an answer or
  pick an option first" stood in a column about 65 px wide, four lines of two words, pushed to the row's right edge. The
  cause: the button keeps its own width and the words took what was left of one row (`flex_1().min_w(0)`), which in a
  340 px panel is next to nothing.
- The row now wraps (`panel.js`, the `sheet-<turn>` row) and the words keep `ROW.sheetHowMinW` (150 px at text scale 1,
  `listing.js`): where the button leaves them less they go under it at the row's full width, and beside a short button
  or in a wide panel they stay where they were. Only methods the panel already used (`flex_wrap`, `min_w`).
- `test_list.mjs` 712 checks (709): the row wraps, the words keep the constant scaled with the text, the constant's
  range. The offline suite and `herdr-app check` pass. Not seen drawn before the install that follows this commit.

### 00b33c3: the dialog and the sidebar, a UX proposal, design only

- No code, test or fixture changed. The owner, asked to look at the installed build, answered "This is looking good."
  and asked for a UX evaluation of the detail dialog and the sidebar; his `/design` command (the model cannot start it)
  made a canvas private to him with six boards from one shared spec, all content invented. The proposal is described
  in `docs/design/Asks-UX.md`; `CLAUDE.md` (status row, repo layout, the 2026-12-08 log entry, one pointer in the
  2026-12-07 entry) and `docs/design/Asks.md`'s not-seen list say so.
- Revision 1: the request first in a row and as the dialog's title, quick-answer chips for a decision's options or a
  yes or no, the agent's reply folded to its quoted passage, a rail listing the turn's asks with a checklist answered
  line by line. "This is an improvement"; then "it's very wordy".
- Revision 2: every word a shape, a colour, a position or an icon can carry came off the dialog's surface (a tile for
  level and kind, icons with tooltips, a keycap in the one primary button, no section labels): about 40 surface words
  down to 7 and 3, the dialogs 840 × 430 and 860 × 430 against today's 920 × 660 on the board.
- Revision 3, on his screenshots of the drawn boards (the first time any of it was seen drawn): the dots that stood
  for the turn's asks were not understood, so the rail is the only pager; the field reads "Add to your answer" and is
  pasted with the answer, since "note" already means a pin's note; one dialog on two kinds of ask. What it taught: a
  visual element that needs explaining is worse than the words it replaced.
- State: nothing of it built; the sidebar boards were not revised for wordiness; the owner has not chosen what to
  build. It needs what the product lacks: an option's consequence, a checklist as structured parts, a default yes and
  no for a `confirm` without options, and a check that Herdr's overlay can size to its content.
- Seen live that day, in the lead's own resumed session only: the MCP server's new results (`resolve_asks`
  `results` per handle, `declare_asks` `turn_declared`, `totals`, `setting`, `below_setting`) and the note naming
  candidates the extractor made from the lead's prose, eight times. The design doc's Section 11 status line and
  `BUILD-NOTES-hooks.md`'s not-seen list say so too. 21 commits unpublished once this one is in.
- The owner, asked whether these public documents keep the counts read from his own ledger: "Keep the counts".

### 8f4c190: asks, the documents for plain words, the checklist and the demo's way out

- The documents brought in line with 9ffc8b8, 0b3b636 and c7197db; no code, test or fixture changed: `CLAUDE.md` (status
  row, Architecture 4 and 8, Testing, the 2026-12-07 log entry), `README.md` and `RECIPE.md` (the instruction's size,
  828 words for `ledgr` and 766 for `both`, the two new rules, the demo's way out), `mods/ledgr/bin/mcp/README.md`
  (`text_hints`, `turn_hints`, 322 checks), the two build notes, and `docs/design/Asks.md`'s status line.
- Installed again after this commit.

### c7197db: asks, one ask per decision, with a checklist

- The owner, on seven asks one agent declared in a single turn toward one release, asked whether they were not related
  enough to be one ask handled as a checklist. Nothing told an agent when several needs are one ask.
- The rule, in both instruction files after the plain-words paragraph: one ask per decision or hand-over, not per
  detail; things that belong together are one ask whose text says what they are for and whose summary is a short
  numbered checklist; separate asks only for what blocks different work or is answered at different times. 757 to 828
  words (`ledgr`), 695 to 766 (`both`); one sentence of it in the `declare_asks` description (1,378 characters).
- A nudge, never a refusal: when a turn's open declared asks number more than three, the result carries `turn_hints:
  ["many_asks"]` and a note telling the agent to fold the related ones into one and withdraw the rest. ledgr merges
  nothing itself, and the summary's limit stays 1,000 characters.
- Suites: MCP 313 to 322, hooks 302 to 303; the corpus gains two cases (49 at 13). `docs/design/Asks.md` Section 15.

### 0b3b636: the demo has a way out

- The owner ran `ledgr.demo` and could not get his panel back: the only way out was to run the command again, and
  nothing on screen said so.
- The header's pill reads "demo · leave" and a click leaves the demo through the code the command's toggle uses
  (`panel.js` `leaveDemo`); its tooltip names the command too. Entering the demo says once in the status line that
  nothing is saved and how to leave (`words.js` `DEMO_LEAVE_PILL`, `DEMO_LEAVE_TIP`, `DEMO_ENTER`).
- The preview build's forced demo, which cannot be left, keeps the plain pill and the old line.
- Suites: detail 1,822 to 1,856. The pill has not been seen drawn.

### 9ffc8b8: asks, an ask's text in plain words, the request first

- The owner, on an ask an agent had declared after the install: "this statement is meaningless to me". Its one-line
  text opened with the agent's own work-package id and a version, the list shows only the start of that line, and its
  summary opened with a label and five ids. Nothing told an agent otherwise.
- The rule, in both instruction files after "each item must stand on its own": write the text and the summary in the
  user's words; name each thing by what it is or does, an id of your own after the name in brackets, never in its
  place; the first fifty characters of the text carry the request; begin the summary with the request. 687 to 757
  words (`ledgr`), 625 to 695 (`both`). The `text` and `summary` field descriptions of `declare_asks` say the same.
- A nudge, never a refusal: `text_hints` on the item (`leads_with_id`, `ends_with_colon`, `summary_leads_with_label`)
  and one note each in the result. The ask is still recorded.
- The extractor's prompt is unchanged: a clause was tried and one live run fell from 12 to 10 of 13, so it was taken
  out rather than tuned.
- Suites: MCP 299 to 313, hooks 301 to 302; the corpus gains two cases (47 at 12). `docs/design/Asks.md` Section 14.

### 7bfba83: asks, installed, seen live, and the pre-publication audit's fixes

- Installed at 17:43 from c2367a1 on the owner's word ("please install the latest, update docs and determine if this
  is fit to push public") with the maintainer's answers file: 93 files written to `mods/ledgr`, 3 engine files copied
  to the overlay host, the hooks and the MCP server already registered for both config folders, `herdr-app check` of
  the three mods passing, the installer's run of the offline suite passing on the installed copy (hooks 301, store
  2,326, MCP 299, the corpus 45 of 45; list 707 and seams 226 there against the repo's 709 and 240, by the lead's
  reading because some checks need files only the repo holds, not traced check by check), the threshold kept at
  `needed`, the installed mods identical to the repo, the doctor healthy before and after.
- Seen live in the records, without reading any ask's text: the migration at the writer's first start (17:43:02),
  290 open asks unconfirmed, `store.pre-asks-<ms>.json` 782 KB, `d.unconfirmed` `{v: 1, n: 290}`, four asks taken
  over or touched left alone; two sessions' first prompts printing the note and naming every candidate, and 123 and 44
  migrated candidates lapsing at those turns' ends, none un-named; `snapshot.json` 451 KB with the `asks` map for 53
  sessions and a verdict on every item; `store.json` 768 KB.
- Not seen: anything by eye, the MCP server's new results in a live session, a new extraction's candidate outside the
  lead's own session (there one was seen made, named and lapsed, and a second confirmed under its handle by a
  declaration of its text), a confirm by `repeat_of` through the newer server, the setting at "Not recorded", the chips after the migration. Not pushed; a pre-publication
  audit running. The documents say so: `CLAUDE.md`, `docs/design/Asks.md`, the build notes, the design doc's
  Section 11.
- The pre-publication audit, independent and read-only, of the 15 unpublished commits: no privacy or secret
  finding; two user-facing gaps, the RECIPE's "Done when" (it described a demo the build no longer draws: turn
  17's "below threshold (2)", where the demo now shows "unconfirmed (1)" and a "not confirmed" row under CLOSED)
  and the README's missing upgrade section, both closed in this commit (`RECIPE.md` "Done when", `README.md`
  "Upgrading", with a Status row, the Claude Code version the server's whole instructions need, and what `prose`
  now does).
- `RECIPE.md` is over the installer test's warning line on purpose: 59,283 bytes, under the gallery's 65,536 (the
  test warns from 57,344 and fails at 65,536). The facts the earlier passes cut to stay under the warning are
  restored (the answer and sheet limits, the capture box's off line in full, the quote's rule, the off-space
  hint, the half-pixel rounding, the second config folder, the provider's name, the server's instructions);
  `docs/publishing-requirements.md` gives the size.
- Reinstalled after this commit, so the installed mods equal the repo again: it changed two corpus fixtures (a
  gendered pronoun for an invented person made neutral) and documents, no code.

### c2367a1: asks, the documents for the setting and the two later reviews

- The documents brought in line with 7278ab8, 9604d73 and 9d1ffae; no code or test changed. `CLAUDE.md`: the status row
  (the setting, the two commits, the final numbers, the proposal no longer open, a third check in progress),
  Architecture lines 1, 4 and 8, Runtime locations (`extract.belowThreshold`, the session record's
  `instruct_blocking_only`, the two text files; the note's mark `{turn, at}`, the prompt event's `notes` and
  `noted`, `promptNotes`, `notedTurn`, `keysWas`; the maintainer's live `config.json` holds no
  `extract.belowThreshold`, so it reads as `fold`), Testing (41 cases at 10, hooks 301), Vocabulary ("below the
  setting"), and the 2026-12-07 log entry (what became of the owner's idea, the second review, the state; the limit
  of a candidate lapsing unnamed taken out of "Recorded, not fixed").
- `docs/design/Asks.md`: 3.3.3 step 2 (`keysWas`), 3.3.4 (the open question, `notes`/`notedTurn`, the one-turn
  wait, `waitedTurn`), 10 (45 cases, the `prompt` step's `notes` and `noted`), 11 (rows 12 and 13, 9604d73 and
  9d1ffae), 12 (a candidate not named waits one extra turn; the rollback limit), the status line.
- `mods/ledgr/bin/mcp/README.md`: `declare_asks`' `below_setting`, `setting`, the held item's row, `do_next`'s
  first sentence, the hold's threshold from `config.json`, a handle's leading zeros, the lapse, the tests.
  `bin/adapters/README.md`: the note's read, the mark `{turn, at}` and the prompt event's fields as an adapter's
  part. `BUILD-NOTES-hooks.md` "Asks below the threshold: a setting, the Python side" and "The second outside
  review, the Python side"; `BUILD-NOTES-mod.md` 23.11; `BUILD-NOTES-detail.md` 21.6, the settings row.
  `README.md`: the settings list, the key's row, the threshold paragraph, what reaches the model's context.
  `RECIPE.md`: the settings row, the key, the threshold sentence, the hooks' new texts and the disclosure of what
  reaches the model's context, other sentences shortened to fit (57,328 to 57,329 bytes).

### 9d1ffae: asks, an un-named candidate waits one turn, then lapses

- A third check of 9604d73 verified all five of its fixes by running them (and `run-all.sh` at that commit) and
  found one new minor fault: a candidate whose mark was dropped before any note named it (the space turned off and
  on again before the next prompt; a switch to `prose` and back) was never named, and since every later prompt
  carried `notes: true` with `noted: []` it never lapsed (still unconfirmed after seven turns in the reviewer's
  run; never counted, but in the fold and in every tool result).
- `store.js` `lapse`: where the turn's prompt carried `notes: true`, a candidate due by the time rule lapses once a
  note named it (`notedTurn <= turn`); one not named waits one turn: it is stamped `waitedTurn = turn`, once, and
  lapses at the end of any later turn, named or not; a `!` reply's second Stop is not a later turn. Confirm and the
  promote rule remove both stamps.
- The corpus's `prompt` step can carry `notes` and `noted`, and four cases exercise the note-gated rule with the
  real pieces (`note-named-lapses`, `note-never-named`, `note-unnamed-then-named`, `note-wait-bang`; two fail on
  9604d73): `45 cases at 11, 45 passing`. Suites: store 2,296 to 2,326. On 9d1ffae with the documents in the tree,
  the lead's run: hooks 301, store 2,326, writer 1,226, no keystrokes 1,200, nav 364, list 709, detail 1,822,
  settings 956, seams 240, MCP 299, corpus 45 of 45 at 11, installer 395, `herdr-app check` of both mods passing.
- Three outside review passes, each smaller than the last (one blocker, two major and three minor; then one major
  and four minor; then one minor); the review stopped there by the lead's decision.

### 9604d73: asks, the second outside review's findings

- The reviewer went back over 14cfa66 and 7278ab8. Its own scripts verified five of its six first findings fixed;
  one was half fixed and four smaller faults were new. All fixed here, each with a check that fails on 7278ab8.
- The note, half fixed before: a candidate could still lapse before the agent was told of it (the hook read a
  snapshot the writer had not caught up with, named nothing and took its mark). The mark now carries its time
  (`unconfirmed_pending: {"turn", "at"}`) and is taken only once the snapshot read is at least that new. The prompt
  event carries `notes: true` (the session names candidates at a prompt) and `noted` (every candidate handle the
  hook read for the note); the store keeps `promptNotes` per prompt and `notedTurn` per candidate, and where a note
  is expected a candidate lapses only after a note has named it. The hook reads `snapshot.json` only when the note
  is due, before it spools the prompt event (measured by the builder: no note due about 80 to 95 ms, as before; a
  note due about 90 ms).
- A candidate with an answered question about it never lapsed and was named in every later note: it is spared only
  while the question is `open`.
- After a revise the extractor could propose the old wording as a new candidate: an item keeps its last five
  earlier keys (`keysWas`) for the model path's duplicate check only.
- Under `"drop"`, a block's item below the threshold that matches a recorded ask that is open, deferred or answered
  is kept, as the tool's is (`revisable_keys`).
- The hold reads the threshold from `config.json` (`hold_threshold`), the person's setting as it is now, not from a
  snapshot that may be behind.
- A handle with leading zeros (`A04`) is read as A4, in `resolve_asks` and `repeat_of`.
- Recorded, not changed: once the migration has run, asks an older build's extractor adds after a rollback stay
  open and counted (the cost of running it once).
- Suites: hooks 285 to 301, store 2,272 to 2,296, MCP 291 to 299. The corpus gains three cases
  (`below-setting-block-reask`, `below-setting-threshold-lag`, `revised-old-wording-guessed`): `41 cases at 10, 41
  passing`. On 9604d73 with the documents in the tree, the lead's run: hooks 301, store 2,296, writer 1,226, no
  keystrokes 1,200, nav 364, list 709, detail 1,822, settings 956, seams 240, MCP 299, corpus 41 of 41 at 10,
  installer 395, `herdr-app check` of both mods passing.

### 7278ab8: asks below the threshold, a setting

- Jesse, on the asks his panel folds away: "I see a TON of asks that fall below the threshold of my current
  setting. All that's doing is cluttering the view and those will _never_ get reviewed"; and on a rule that
  nothing below the threshold be recorded: "make it a setting maybe?". So it is one: `config.json`
  `extract.belowThreshold`, `"fold"` (the default: an ask below the threshold is kept and shown folded, as
  before) or `"drop"`. The settings dialog's row "Asks below the threshold" (Kept, folded / Not recorded)
  sits under Threshold and writes it. `docs/design/Asks.md` 13.
- With `"drop"`, nothing new below the threshold is recorded. `declare_asks` holds back an item that would
  make a new ask or confirm a candidate, and its result says so in the JSON (`below_setting`, `setting`, the
  item's `effect: "below_setting"` with no handle, and a first sentence in `do_next` telling the agent to
  say it in one line of prose); an item that revises a recorded ask is applied whatever its level. A block's
  items below the threshold and the extractor's guesses below it are dropped (`below setting`). Nothing
  already recorded is touched.
- With `"drop"` and the threshold `blocking`, the session is told: 32 words after the instruction at
  SessionStart (`asks-instruction-blocking-only.txt`), once at the next prompt when the state turns on, and
  one line when it turns off. Never in `prose` or an off space, and nothing at `needed`, where no producer
  makes an ask below the threshold any more.
- The key is not written into a new `config.json`, so a later change of default is not frozen in old files.
- Suites: hooks 264 to 285, MCP 266 to 291, settings 876 to 956. The corpus gains six cases, each failing
  on 7108117's code: `38 cases at 9: 38 passing`.
- Not seen by eye: the row in the dialog.

### 7108117: asks, declared first (8 of 8), the documents

- The documents brought up to what the code commits do, the review's fixes (14cfa66) included; no code or test
  changed but one sentence of the installer's question on the closing list (`setup/ledgr_setup.py`), which
  still said "one reminder after a missed blocker" and now says that after a reply the extractor read a
  possible ask in, the next prompt names the unconfirmed items once (no test pins it). `CLAUDE.md`: the status
  row "Asks / declared first", Architecture lines 1, 4 and 8 (and the sentences of 9 and 10 the build made
  wrong: a lapsed candidate's retention, a thaw that converts, a stub's counts), Runtime locations
  (`store.pre-asks-<ms>.json`, the turn file `v: 2`, `snapshot.json`'s `asks` map and per-item verdict, the
  session record's `unconfirmed_pending` and `asks_note`; the maintainer's live `config.json`, read that day,
  says `extract.threshold` `needed` and `retention_days` 3), Testing (the corpus, its live layer, the seam
  section i, always `python3 -I -B`, a flake of the installer's test seen once), Vocabulary, a Rollback
  paragraph, and the decision log's entry.
- `mods/ledgr/bin/mcp/README.md` rewritten for the four tools as they are (every result field, the turn file,
  where a handle is looked up, the warnings and their codes); `bin/adapters/README.md` and `adapter.json`'s
  `instruction` wording (the note in place of the reminder after a missed blocker; keys unchanged).
- Build notes: `BUILD-NOTES-hooks.md` "Asks declared first", `BUILD-NOTES-mod.md` 23, `BUILD-NOTES-detail.md` 21;
  the design doc's Section 11 entry; `docs/design/Asks.md`'s status line, and its paragraphs the review's fixes
  changed (3.3.1, 3.3.4, 3.4, 3.6, 3.7, 5.1, 6, 8's word counts as built, 10 and 11 for the 32 cases and the two
  commits the plan did not name, 12 for the limits recorded).
- `RECIPE.md` and `README.md`: the sentences on offers extracted as optional, the instruction's reinjection,
  what `snapshot.json` holds, the extractor as an author of asks and a second declare replacing, replaced.
  `RECIPE.md` 57,329 to 57,328 bytes.

### 14cfa66: asks, declared first, the outside review's findings

- A reviewer who did not build the branch ran it against the owner's brief: one blocker, two major faults and
  three smaller ones, each proved, fixed and pinned by a check that fails on 0a8cf1a. It also verified on its own
  that at 96f888d all 23 corpus cases fail for the behaviour each names, and at 0a8cf1a all pass.
- Blocker, the migration. It converted asks the agent had declared (an older build left `origin:
  "extract_model"` on an ask a declaration took over) and asks the person had reopened, restored from the
  archive or deferred, and it ran at every writer start, so what it converted after the first start was never
  named to the agent and lapsed a turn later. Now it runs once: `migrateAsks` only while `d.unconfirmed` is
  missing, that start setting `{v: 1, at, n}`, `n` 0 included, and `store.pre-asks-<ms>.json` only when there is
  something to convert. An item converts when it is an open agent ask with `origin: "extract_model"` and
  `anchor.quoteSource: "model"`, no parked question about it, and none of `promoted`, `promotedAt`, `answer`,
  `answeredTurn`, `answeredBy`, a non-empty `draft`, `btwStagedAt`, `note`, `handleWas`. `thaw` and `mergeCold`
  convert a session only when its `cold.at` is before `d.unconfirmed.at`. Reopen, the archive's restore and a
  deferred guess waking (`reopenDeferred`) apply the promote rule to an extractor-made ask (an older build's has
  no hint; its own level plays it). A declaration that revises, reopens or settles onto an item sets its `origin`.
- Major: a declared revise kept the old `key`, so a later declaration of the old wording with no `repeat_of`
  rewrote the ask back. The key now follows the text: an older wording declared again is a new ask.
- Major: after a threshold change the snapshot kept the old `threshold`, `state` and `counted` until the next
  store event, so `open_asks` disagreed with the chip. The writer rewrites `snapshot.json` when what it would
  write has changed (`writeSnap`, `snapBehind`, `snapshotAgain`, from the config watch and the tick), without
  writing `store.json`.
- Smaller: `declare_asks` of a text whose ask the person had just marked Done returned no pointer and an empty
  `turn_declared` (a `raised_again` ask now gets a fresh entry in the turn file, the closed handle going to
  `withdrawn`); the note keeps its mark, and does not set `asks_note`, when `snapshot.json` is missing or does
  not parse, and `--retry` marks the session as the Stop does; a candidate with a parked question about it that
  is not closed does not lapse.
- Recorded, not fixed: `open_asks` on a session still cold from before the upgrade counts its model-made open
  asks until it thaws, while the panel's merged view shows them as candidates; a guess whose text holds a token
  such as "A4" for another reason is dropped as naming a handle; a candidate can lapse unnamed in the rare turn
  whose snapshot could not be read; an older build's close and reopen, defer and wake, and restore leave no field
  on an item, so an ask the person reopened under the older build converts; once the marker exists, model-made
  asks an older build adds after a rollback are never converted; the Stop still writes the turn's message uuid
  into the anchor of a closed ask anchored at that turn.
- The corpus gains nine cases (four pin sound behaviour, `green_from` 7; five fail on 0a8cf1a, `green_from` 8):
  `corpus: 32 cases at 8: 32 passing, 0 failing as expected`. The MCP test's fake writer writes the verdict as
  `snapshot()` does.
- The migration's count for the owner's store under the final rule, counted 2026-12-07 after the fix without
  reading text: 287 open asks of extractor origin, 283 of which convert (5 blocking, 77 needed, 201 optional; 19
  sessions, 123 in one). The 269 given to the owner earlier that day was counted before the review, under the
  looser rule and an hour or so of use earlier.
- Suites: hooks 259 to 264, store 2,233 to 2,272, writer 1,205 to 1,226, seams 224 to 240, MCP 264 to 266; on
  14cfa66 with the documents in the tree, the lead's run: hooks 264, store 2,272, writer 1,226, no keystrokes
  1,200, nav 364, list 709, detail 1,822, seams 240, MCP 266, corpus 32 of 32 at 8, installer 395, `herdr-app
  check` of both mods passing.

### 0a8cf1a: asks, declared first (7 of 8), one definition of open and counted, and the panel shows what the chip counts

- `store.js` `itemVerdict(it, threshold)` is the one definition: an item's `state` (open, suggestion,
  answered, deferred, rejoining, unconfirmed, closed), whether it is `counted` (state open only) and its
  level. `Store.counts`, `countsOf` and `coldCounts` go through it, and `snapshot()` writes `state`,
  `counted` and `level` per item and `threshold` at the top, so Python reads the verdict. Python's one
  `verdict` reads what the snapshot wrote and computes the same rule only for an item without it (an older
  snapshot, a cold file's item); its other copies of the rule (`threshold_of`, `suggestion`, `state_of`,
  `verdict_of`, `OPEN_STATES`, `recorded_asks`, the caps) are gone.
- The panel: `listing.js` `placeOf` decides where every item is drawn, and `laneOf`, `panel.js` `body`,
  `classOf`, the fold picks and the footer hold no age rule of their own. A counted ask stays in ASKED OF
  YOU under its turn however old it is; OLDER THAN A DAY keeps suggestions older than a day and, exactly
  as before, parked questions older than a day. In the session a blocking ask three days old sat in that
  closed fold while the chip and `open_asks` counted it. An older turn's group still folds by default
  (one holding a blocking ask stays open), so a needed ask from an old turn is counted and one click away.
- `open_asks` rows take state, counted and level from the verdict; its `totals` are what the chip counts.
- The seam test (`test_seams.mjs` i): on one store through the real writer, at `needed` and `blocking`,
  the panel's drawn rows and lane count, `chips()` and `open_asks` name the same counted handles with the
  same levels and states, the same candidates, and equal counts. Section e holds Python's `verdict` and
  `closed_how` equal to `itemVerdict` and `closedHow`.
- The corpus joins `tests/run-all.sh`, and from here every case also asserts that the panel's counted
  handles, the chip and `open_asks` agree: `corpus: 23 cases at 7: 23 passing, 0 failing as expected`.
- Suites: store 2,164 to 2,233, MCP 260 to 264, seams 141 to 224, list 675 to 709, detail 1,809 to 1,822.

### e36fa2f: asks, declared first (6 of 8), a closed handle is reported as closed, and everything is in the JSON

- `resolve_asks` answers per handle (`results`): `resolved`; `already_closed` with `how` (person, agent,
  answer, lapsed, dismissed, cleared, branch) and the turn when known; `not_recorded` (issued once, found
  nowhere); `unknown` (never issued); `not_an_ask`. In the session every resolved handle read as "unknown",
  because the server reads `snapshot.json`, which keeps no resolved item.
- Where a closed handle is found: `snapshot()` now writes `asks[sid] = {next, closed}` (the handle
  counter and the closed asks the store still holds; `store.js` `closedHow`); a cold session's come from
  its file; the session's archive is read only for a handle below the counter found nowhere else (the
  newest 24 files, 4 MiB). The map was 51 KB on the live-shape fixture.
- `declare_asks` says what each item did (`effect`: new, same_turn, revised, confirmed, reopened,
  raised_again with how the old one closed) and what a `repeat_of` that names nothing was (`repeat_result`:
  not_recorded or unknown). A handle made earlier in the same turn can be revised by `repeat_of`.
- `open_asks`: `closed` (the last 7 days, with how), `totals`, each row's `origin` (`declared` or
  `extracted`), `created_turn` and `promoted`; at most 40 rows, counted ones never the ones left out
  (`totals.omitted`).
- Everything the agent must know is in `structuredContent`: the text of every result is rendered from the
  JSON alone (`render`), and what only the text said has a field (`warnings` with codes on every result,
  `do_next`, `notes`, `explain`). In the session the model received the JSON alone, so the text-only
  warnings never arrived. `test_mcp.py` holds text equal to `render(name, data)` on every call (119).
- Wording: the two instruction files gain the clause that the pointer line is written only when a tool
  returned it in this reply, and five lines on the additive declare and on unconfirmed items (596 to 687
  and 534 to 625 words); the server's instructions, the `repeat_of` schema line and the `resolve_asks`
  and `open_asks` descriptions say the same. The server's instructions are now 2,362 characters: inside
  Claude Code's 4,096 limit, over the 2,048 that applied before v2.1.296, where their last sentences
  would be cut.
- The test's fake writer now writes what `snapshot()` writes; it used to keep resolved items, which let
  the suite pass on what production could not do.
- Suites: store 2,137 to 2,164, MCP 220 to 260. Corpus: `23 cases at 6: 22 passing, 1 failing as expected`.

### b0e7c2a: asks, declared first (5 of 8), a second declare adds

- A handle `declare_asks` has returned stays until the agent or the person closes it. `store.js` `on_asks`
  no longer reads `replaces_turn`, and the block that deleted a turn's untouched tool asks is gone:
  nothing in `on_asks` deletes an item. In the session a second call in one ledgr turn deleted an ask the
  first had returned, with no trace, and that "one turn" was three replies, because a `!` command starts a
  reply without a new prompt.
- The turn file (`mcp/<safe sid>/<turn>.json`, now `v: 2`) is the union of the turn's declared asks by
  handle and text. `declare_asks` merges into it; `resolve_asks` takes its handles out (`withdrawn`); the
  Stop re-emits each entry once and marks it `settled`, so a second Stop of the same turn re-emits nothing
  and a quote verified once is not checked against a later reply. A `v: 1` file still settles as before.
- The result gains `turn_declared`: every ask this turn's declarations still hold open, with its level,
  state and whether it counts. The pointer line counts those, not only this call's. An empty `items`
  records nothing.
- A settle or a block leaves a closed ask of the same turn and text untouched; a mid-turn declaration
  raises it again.
- The `declare_asks` description says "a second call in the turn adds to the first (repeat_of revises an
  item, resolve_asks withdraws one)". This supersedes 2026-11-06's "a later call replaces".
- Suites: store 2,127 to 2,137, hooks 255 to 259, MCP 203 to 220. Corpus: `23 cases at 5: 19 passing, 4
  failing as expected`.

### 3770437: asks, declared first (4 of 8), what the extractor finds is unconfirmed, for one turn

- A model-made ask is stored `unconfirmed` (`status: "unconfirmed"`, the model's level only as
  `levelHint`): not open, not counted on the chip, the host button, the lane or the pointer line, and it
  does not surface the pane.
- Its exits. The agent declares it (`repeat_of` its handle, or a block with its text): the same handle, the
  agent's level, text and summary. The person promotes it (open; the hinted level, or needed), or answers
  it by ref or sheet, which promotes it first. Either closes it. Or it lapses: when the next turn ends,
  after that turn's declarations have applied, a candidate recorded before the turn's prompt becomes
  `dismissed`, `dismissedBy: "lapse"` ("not confirmed"; Reopen brings it back as an open ask). A `!` reply
  ends no turn.
- The note. The extractor marks the session, and its next real prompt carries one short note naming the
  candidates (at most 8) in place of the whole instruction `instruct_reinject` used to reprint; none in
  `prose` or an off space. `declare_asks`, `resolve_asks` and `open_asks` list them (`unconfirmed`,
  `unconfirmed_more`, origin `extracted`), and `hook.log` says how many guesses were dropped.
- The panel: a closed fold `unconfirmed (N)` under ASKED OF YOU, a `?` row with Promote and Done, the
  dialog's UNCONFIRMED section with no answer box until it is promoted; a lapsed one reads "not confirmed".
- The migration (the owner: "Migrate them"). At a writer start, and when a cold session thaws, an open
  model-made ask nobody touched (not promoted, answered or drafted, no question about it) becomes
  `unconfirmed`, its level kept as the hint. Before the first change the store is kept once as
  `store.pre-asks-<ms>.json`, which `--check` lists. A cold session's stub keeps its old counts until it
  thaws.
- Suites: store 1,935 to 2,127, writer 1,165 to 1,205, hooks 239 to 255, MCP 189 to 203, list 580 to 675,
  detail 1,654 to 1,809, installer 391 to 395. Corpus: `23 cases at 4: 17 passing, 6 failing as expected`.
- Not seen drawn: the fold, the row and the dialog are checked through the test stubs and
  `herdr-app check` only.

### 4052344: asks, declared first, the extractor's prompt after its first live runs

- Three rules of `extract-system.txt` are tightened where the first live runs missed (1,218 to 1,312
  words; `docs/design/Asks.md` 8.1 holds the same text). `decide` is now "a decision the agent needs from
  the user before it can go on or call the work finished", and a decision the agent only leaves open or
  hands over ("merging is your call") is status. A step for someone else stays status "even when the work
  waits on it", and is not to be turned into "get X to approve". One procedure is one ask whether its
  steps are in one list or spread over the message, a later clean-up step included.
- Live after the change (four runs, under one cent): the corpus's live layer 12 of 13, the five changed
  fixtures 5 of 5, nothing that passed before failing. Still missed on every run: `procedure-cleanup-step`,
  whose numbered list of two steps comes back as two asks where one is expected. Its expectation is left
  as it is; from commit 4 such a pair is two uncounted candidates that lapse.
- `reask` requires no ask and no more: the model leaving a recorded ask out is as good as marking it.

### 696c81c: asks, declared first (3 of 8), no extraction in a turn where the agent used ledgr, and a prompt that asks for less

- The gate (`ledgr_extract.py` `extract()`): every ledgr tool call of a session now marks the turn's file
  (`ledgr_mcp.py` `mark_turn`: `resolve_asks`, `open_asks` and `parked_questions` as well as
  `declare_asks`), and a marked turn gets no model call. In the session, seven of the ten undeclared items
  came from turns in which the agent had called `resolve_asks`. A block that parses gates as before; one
  that does not parse declares nothing and does not gate. `extract.mode: "always-model"` reads as
  `block-first`.
- The model is shown RECORDED ASKS (handles and texts, open and recently closed, no state) in place of
  OPEN ASKS and RECENTLY DISMISSED.
- Dropped after the model, each with a reason (`drop_recorded`): an `optional` ask; one the model marked
  as recorded; one with a recorded ask's text; one whose text names an issued handle; one whose quote sits
  only inside a code fence or a block quote.
- `extract-system.txt`, whole: an offer or a suggestion is no longer an ask (this reverses 2026-11-05's
  "offers as optional"; the schema's levels are blocking and needed), nor is a status line, a step for
  someone else or another session, fenced or quoted text, a conditional or future step, text that says
  nothing is needed yet, or a mention of a recorded ask; one procedure is one ask.
- The fixtures `offer` and `closer` now expect no ask; `mixed`, `politeblocker` and `reask` no offer and
  no re-raise. Suites: hooks 235 to 239, MCP 181 to 189.
- Live, the new prompt's first runs (three, under one cent in all): the changed fixtures return no offer;
  of the corpus's 13 live cases, 10 pass and three still come back on every run: a status line worded
  "your call", a third party's sign-off, and one procedure returned in two parts. `reask` returns nothing
  but fails its `dropped_min`, because the model left one out where the fixture expected a mark. The
  wording is tuned in a later commit.
- Corpus: `23 cases at 3: 8 passing, 15 failing as expected`.

### 57f94c6: asks, declared first (2 of 8), the extractor can no longer change a recorded ask

- `store.js` `on_asks`: an `asks` event that is not a declaration (`tool`, `block`) now makes a new item or
  does nothing. It no longer updates an open ask in place, moves its anchor, refreshes `updatedAt` or
  reopens an answered one; an answered ask the reply only mentions settles as answered. In the session this
  path turned a declared blocking ask into a needed one and rewrote three declared asks and their summaries.
- Dropped: a model ask marked `repeat_of` or `repeat_of_handle`, and one whose text or key a recorded ask
  of the session has, unless that ask closed more than 7 days before. What survives is still made open
  (commit 4 makes it unconfirmed). Declared events behave as before.
- `test_store.mjs`: the re-raise rules are asserted on `block` events, with a model event beside each that
  changes nothing (1,900 to 1,935 checks).
- Corpus: `23 cases at 2: 5 passing, 18 failing as expected`.

### 96f888d: asks, declared first (1 of 8), the regression corpus, failing first

- One real session (2026-12-03 to 12-07) showed the ledger filling with asks the agent never declared,
  declared asks rewritten by the extractor, a handle a tool had returned deleted, and a blocking ask the
  panel hid while the chip counted it. The contract for the fix is `docs/design/Asks.md`; it is built in
  eight small commits, and this one adds only the proof.
- `mods/ledgr/fixtures/corpus/`: 23 cases, each a reply, the asks declared in and before its turn, the
  extractor's output as scripted, and the ledger, the `open_asks` result and the panel's counts expected
  after. The texts are invented (a recipe site); nothing in them is the session's own text.
- `bin/tests/test_corpus.mjs` (with `corpus_extract.py` and `test-corpus.sh`) drives the real store, the
  real MCP server over stdio and the real `extract()` with only the model call replaced, on a scratch
  `ledgr-data`. `fixtures/corpus/at.json` says which commit of the plan the code is at: a case must fail
  before its `green_from` commit and pass from it on.
- On this commit's code: `corpus: 23 cases at 1: 0 passing, 23 failing as expected`. It joins
  `tests/run-all.sh` with the last code commit.
- `tests/run-extract-fixtures.py --corpus` sends the same replies through the extractor (with `--live`,
  to the real model; on demand only), and its checks gain `count_max`.

### a6f52bc: Herdr 0.1.19's layout, a bare panel, the host in the sheet tab bar, the chip's two looks

- Jesse: "read the latest herdr release notes for layouts … See if there is anything you can take advantage of
  and make appropriate updates. Be precise as this is not an exploratory exercise". Herdr 0.1.19's `main` has no
  status row, a `sheet-tabs` tab bar, a `sheet-pane` header with `program_background: true` and height 32, and
  Files and Changes embedded `bare` in a rounded `sheet`. Built by three builders in parallel against one
  contract, integrated, one outside review and its fixes. Installed 2026-12-03 on the owner's word ("you install it"): 6 files
  written, `--check` healthy, his own layout byte for byte as before; for the live check, one scratch layout
  in his Herdr home, `layouts/ledgr-sheet.json` (the shipped 0.1.19 `main` patched by the installer's own
  functions, outside the install state). Uncommitted; the sheet look seen live in part, which led to one fix (below).
- The panel: props `{view: "panel", bare: true}`, Herdr's own word and form (`panel.js` `render`, `header`): no
  rounded card, background or border, and a 32 px header with no line (`Math.max(32, t.ts(26) + 2)`, so the
  session button fits at any text scale), the title medium at 12.5, a 14 px inset, as `mods/files/main.js`
  draws when bare. Without the prop, the card, the 42 px header and its line as before.
- The host: `bar: "sheet"` (`host.js` `SHEET_BAND` 35, `placed`): the button in the sheet tab bar's own band at
  the bottom of its 46 px row, as `sheet-tabs` places its controls (`TAB_HEIGHT` 35), on chrome with no line.
  `BAR_H` 26 unchanged; a floating host ignores `bar`.
- The live check, the same day, on the scratch layout: Herdr loads the patched clone and the bare panel's header
  sits flat on the sheet; and his screenshot, "it looks a little cramped": with "15 ◆ 176" the button, about 130
  px in its 96 px block and centred, clipped against the tab bar's Files button and reached the window's edge, 22
  px high beside the bar's 28 px buttons. Fixed for the sheet bar only: the button is one of `sheet-tabs`' panel
  buttons (`SHEET_BTN`: 28 high, 9 padding, 6 gap, radius 7, text 12.5, icon 14), right-aligned with the bar's
  right padding as inset (`SHEET_INSET` 12), learns its block's width (`on_size_change`, `noteWidth`) and drops
  the word "ledgr" when its estimated width does not fit (`sheetButtonWidth`, `sheetShowsWord`; errs wide: at
  148 px "15 ◆ 176" stays whole, a 14-character count or scale 1.6 goes compact). The installer writes the block
  148 px beside `sheet-tabs` (`HOST_W, SHEET_HOST_W = 96, 148`); a sheet host of exactly 96 converges, any other
  width stays. 57 of 58 recorded host scenarios draw as before; only `bar: "sheet"` differs. Installed the same
  day (2 files; his own layout byte for byte as before; the scratch host 96 to 148 px). Left: beside a status
  bar or an older tab bar the block stays 96 px, so counts that long overflow there too (not seen, not changed).
- `ledgr-pane`: one mod, two looks, chosen by the layout's own header (`paneFrame(layout())?.header?.
  program_background === true`): `sheetHead`, `sheet-pane`'s header as of 0.1.19 (no fill of its own, ink by
  `programInk` over a program's colour, the zoomed pill, folder · branch), else `cardHead`, `pane`'s as of 0.1.19
  (a renamed pane's name first; the line on the terminal-facing edge when the header is at the bottom). The chip
  after the folder in both; over a program's colour every chip state takes the same ink. `cloned_from` 0.1.19.
- The installer: the panel gets `bare: true` only where the stack's other blocks have it (`bare_beside`,
  `place_panel`; an earlier block with no `bare` key gains it once, an explicit false stays), and `--check`
  notes a panel without it there (`panel_bare_missing`). The host question offers `status` and `tabs` only
  where the layout has that block or the host already sits beside it (`host_choices`, `host_beside`); with no
  status bar, `tabs` is first and "recommended". Beside `sheet-tabs` the host gets `bar: "sheet"` (`host_bar`;
  the answers and `derive` still say `tabs`), an earlier `bar: "tabs"` there converges, and `place_host` keeps
  an existing host when the asked block is missing. `--yes` prints one line when the host taken is not the one
  asked (`host_source`, `host_not_offered`: "asked for" only when a flag or the answers file named it). The
  clone's file copy says why (Herdr not running, `layout.clone` refused with Herdr's own error via
  `herdr_error`, or no file within 5 s) and whether choices saved under that name in settings.json apply to it
  (`saved_layout_choices`, read only). `unpatch_layout` moved out of `cmd_uninstall` unchanged. The chip's
  choice says the header keeps its own fields. `layout-blocks.json`: `host_beside_tabs` (new), `$where` words
  for `bare`, the status-only snippet and a header that exists; `answers.example.json` explains `layout.host`.
- The review (run on copies of the real 0.1.19 `main` and a pre-0.1.19 layout with a status bar): every host ×
  chip change converges in one run, a second writes nothing, ids unique and every `options.*.set` id resolves
  once, `options` byte-identical, uninstall gives back the tree with key order, and the old trees are written
  byte for byte as before. Fixed: a builder's refusal of a clone name with saved choices stopped the reinstall
  uninstall prints (gone); the `--yes` host line said "asked for status" when nothing asked. Recorded, not
  changed: `sheet-tabs` remembers Files or Changes per space, so a space switch can hide the panel; with
  window buttons in the tab bar (Linux, Windows) the host sits to their right. A builder's own find, fixed:
  since 0.1.0 a second `--yes` run on a 0.1.19 clone with answers saying status removed the tabs host.
- Tests: `test_list.mjs` 580 (556 before the live check's fix; the bare panel and the sheet host as text, the
  width estimate, `SHEET_HOST_W` equal to `layout-blocks.json`'s; the numbers from Herdr's mods as constants,
  their source in a comment, so a Herdr update cannot fail the suite), `test_settings.mjs` 875 (the two looks),
  `test_no_keystrokes.py` 1,192, `test-hooks.sh` 235, `setup/tests` 391 (226 before, 375 before the fix;
  trimmed 0.1.19 and older layouts, `test_reinstall_after_uninstall`, `test_host_width`); `herdr-app check`
  passes for both mods from the repo. Not seen live: the fixed button (his second look is pending), the window
  drag, the bare panel in both `pane_gaps` states, the chip's contrast, `layout()` carrying `program_background`.

### 53488e9: an ask's summary, no work handed back, the answer box, an image in an answer

- Jesse, on an ask in the detail dialog that asked him to confirm the changes in a table: the answer box was
  two rows high with most of the column empty, nothing said precisely what he was to do (a five-row table in
  the message), and the prompt should make clear that ledgr is not a way for the agent to push work back to
  him but a way to cut the back and forth and clear blockers; and the answer "needs to accept a photo
  attachment (from clipboard)". Built by three builders in parallel against one contract (the Python side;
  the store and the writer; the dialog and the list), integrated, reviewed, then a second round for the
  image, a second outside review and its fixes. Built 2026-11-23; the offline suites and
  `herdr-app check mods/ledgr` pass. Installed the same day and checked live by the owner (below), which
  led to one fix, built 2026-11-23 after the live check and installed the same day.
- `summary` on an agent ask, named so at every layer: what the user must do, precisely, readable without the
  reply; at most 1,000 characters (`ledgr_asks.py` `MAX_SUMMARY`, `config.js` `LIMITS.summary`), cut, never
  refused for length; line breaks kept (CR LF read as LF), a run of blank lines made one, the outer
  whitespace dropped (JavaScript's whitespace on both sides, U+FEFF included), markdown kept; empty is none
  and the key is left out. `ledgr_asks.summary_of` and `summary_text`; `validate` keeps it and never drops
  an ask for lacking one.
- MCP `declare_asks`: `summary` joins `ITEM_SCHEMA` and its `required` (no `maxLength`, so a client that
  checks the schema does not refuse a long one). A call with an item whose summary is missing, null, blank
  or not a string is refused whole: `isError`, no spool event, no `mcp/<session>/<turn>.json`, one
  `mcp.log` line, `{ok: false, error: "every item needs a summary", missing_summary, summary_not_string,
  earlier_items_stand}` and words naming the items, saying which summary is not a string, saying when an
  earlier call of the turn stands, and saying in two sentences what a summary holds (`SUMMARY_WORDS`). An
  off space still answers `off: true` first. A summary over 1,000 is recorded cut, with a note. The Stop
  settle carries each summary through unchanged (`ledgr_extract.tool_asks`).
- The block: an optional last bullet field `summary: …` (any case) that takes the rest of the line, a " · "
  inside it included, found only after level, kind and text (a text that begins "Summary:" is the text, as
  before); one line (a line under it is a stray line, reported); the JSON form reads a `summary` key; an
  item without one is accepted (`parse_block.py` `SUMMARY`).
- The extractor: `asks.schema.json` requires `summary`; `extract-system.txt` says what it holds, from the
  message alone: the request first, addressed to the user, with the form of the answer, then what the agent
  says it did, will do with the answer, recommends and why, and what cannot be undone; for a list or table,
  each thing a yes approves; never a fact the message does not state; what is unclear said, not guessed; at
  most 800 characters, one sentence for an optional ask. Which sentences are asks and their levels are
  unchanged. `providers/anthropic.py` `MAX_TOKENS` 4000 to 8000 (the `mixed` fixture went from 487 to 772
  output tokens); `openai_compatible.py` stays at 4000. New fixture `tableconfirm` (a table of five changes
  to confirm: the summary names each, and the one that cannot be undone).
- The rule, in `asks-instruction-ledgr.txt` and `-both.txt` (the reinject prints the same files), the
  server's `instructions`, the `declare_asks` description and the `summary` property's: ledgr exists to cut
  the back and forth and to clear what blocks the agent, not to hand the user work; do all the task needs
  that you can do yourself; stop before a step the task needs that cannot be undone, and ask for a
  go-ahead; declare only what is left that only the user can give (a decision that is theirs, something
  only they know or hold, an action or check you cannot make yourself, a review they asked for, that
  go-ahead); never declare work you could do yourself or ask the user to look up, verify or summarise what
  you can; "A step beyond what you were asked is an offer: do not take it and do not declare it; a line of
  prose is enough."; give each item a summary that stands on its own. It replaces 2026-11-10's "Declare
  only what the user personally must do, decide, provide or review."; the rule on waits for the agent's
  own subagents, tools, builds and tests stays. The block's example is now a decision plainly the user's
  ("Choose how many approvals a production release needs", options one | two, with a summary). Sizes:
  `ledgr` 330 to 596 words, `both` 268 to 534, in every session's context; the server's instructions
  1,991 characters, the `declare_asks` description 1,186. The installer's handoff question counts the words
  when it runs (`instruction_words`; it said ~200 to 260).
- The store (`store.js` `cleanSummary`, `on_asks`): an item made from an `asks` event keeps `summary`,
  cleaned again; a later event for the same item (a re-run extraction, the Stop settle, a later call of the
  turn, an open ask named again) replaces it with a usable one and keeps it when the event brings none, as
  options; an answered ask raised again keeps its own; a new item for a resolved or dismissed one carries
  only the event's; a parked question has none. `snapshot()` and `snapshot_copy` leave it out; the archive,
  cold files, thaw, merge, restore and the sweep's proofs carry and compare the item whole. Demo: A15 and A8
  carry summaries (`fixtures.js` `DEMO_SUMMARY_A15`, `DEMO_SUMMARY_A8`).
- The dialog (`detail.js` `itemParts`): an ask's left column is TEXT, WHAT TO DO (the summary, `listing.js`
  `summaryOf`, markdown linkified as the text is, behind a 2 px accent edge, with Copy; none, no section; on
  a closed and an archived ask too), OPTIONS, ANSWER, RESULT, QUESTIONS ABOUT IT, QUOTE (dim, 12 px), the
  foot line. The answer box is the column's full width and, in two columns, its free height: `detail.js`
  `noteFit` and `fitAnswer` from `on_size_change` reports (the column, the groups above and below the box,
  the ANSWER section), kept per item id; `detailing.js` `ANSWER_BOX`, `answerMinFrame` (8 rows of 12.5 px ×
  the text scale × 1.7, plus the frame: 190 px at scale 1; in a short column 0.6 of it, never under 3 rows),
  `answerFrame` (the drawn height kept only while it fits and is under 4 px short), `answerRows`; the
  textarea `.h(px)` and `set_rows`, no auto-grow, so a long answer scrolls inside. In one column (under 760
  px) it stays at 8 rows, so the message and its marked passage stay in reach. Under the box: the
  attachments row, then the hint and Paste answer (no longer beside the box). A click on the frame's
  padding puts the keyboard in the box. The list's row tooltip gains "What to do:" and the summary's first
  300 characters, before the drafted answer.
- An image in an answer (`attach.js`, new, not an engine file, imported by `detail.js` alone): a file
  `ledgr-data/attachments/<yyyymmdd>-<hhmmss>-<rand6>.<ext>` (png, jpg, jpeg, gif, webp; the folder from
  Herdr's app folder normalised once, `detailing.js` `appRoot`, for `attachDir` and `clipDir` alike, and
  nothing attached when that folder is not known) and one line at the end of the draft, `attached image
  (read this file): <absolute path>`, followed by a line break (`withAttach`); its pattern ends at the
  image's extension, so words typed after it do not unmake it, and the box's cut at 4,000 never leaves part
  of one (`cutDraft`: the line goes whole, and the status line says so); no event, no store field, no writer
  change: the sheet (`answerLines` indents it), the landing
  parser and the `[A3]` ref scan take it as they are (`test-hooks.sh`), and the agent reads the file. A drop
  on the box (`on_drop`, `dropOnAnswer`, `copyIn`: `fs.readFile`, `fs.writeFile`, read back and compared by
  length, 10 s each); ⌘V in the box when the clipboard holds no text (the textarea's `paste_other`) or the
  row's Paste image (`pasteImage`, `prepareSlot`, then `opener.js` `clipboardImage`). Both end in
  `attachWritten`; the ask open, under 4 images (`ATTACH.perAnswer`) and the draft within 4,000 are checked
  before anything is written and again after; 8 MiB an image (`ATTACH.maxBytes`, `CLIP_MAX`); one at a time,
  an "attaching" older than `ATTACH.staleMs` (60 s) no longer holding the next back. The row: a chip per
  line (a thumbnail through `image("ledgr-data/attachments/<name>")`, `image` imported by name, both sides
  set, fitted in 112 × 72, only for a PNG or JPEG of at most 2 MiB whose header gives at most
  `ATTACH.thumbPx`, 4,096, pixels a side, and unless `ui.attachmentThumbs` is false, so a GIF or WebP is its
  chip alone; the name, the size, Reveal, Remove: the line out, the file kept), then Paste image. Nothing
  under `attachments/` is ever deleted by ledgr, nor written over: the clipboard's script only creates, and
  a drop's copy, through `fs.writeFile`, which has no create-only flag, takes a name `prepareSlot` found
  free just before the write. Words: `words.js` `ATTACH_WORDS`; the hint and the footer's `⌘V attach an
  image`. The demo copies and runs nothing.
- The pinned call (the owner's exception: "Yes, allow osascript on ⌘V in the answer box with the pinned
  exception."): `clipboardImage(outPath)` refuses, running nothing, a path not absolute, with a line break
  or NUL, not a `.png`, not directly in `clipDir()` or without an attachment's own name (`CLIP_NAME`), and
  everything when Herdr's app folder is not known; then `exec("/usr/bin/osascript", ["-l", "JavaScript",
  "-e", CLIP_SCRIPT, outPath, String(CLIP_MAX)], { timeout: OPEN_TIMEOUT })`, which `pasteImage` also
  bounds with `within` (`ATTACH.clipMs`, 8 s). `CLIP_SCRIPT` is a constant: the pasteboard's PNG as it is,
  else any image it holds converted to PNG; no image, or over the limit, it throws before writing; its one
  write creates the file and never writes over one (`writeToFileOptionsError` with
  `NSDataWritingWithoutOverwriting`: an existing file is left as it was and the run fails); it makes no
  folder, drives no application, presses no key and changes no pasteboard. `clipResult` words each outcome.
  `opener.js` now imports `exec` and `appHome` from herdr and `appRoot` from `detailing.js`.
- `test_no_keystrokes.py`: rule 1 lets `/usr/bin/osascript` appear once in the whole mod, counted on the
  files as they are on disk (comments included), in `opener.js`, as the pinned call; rule 13 holds five
  shapes, pins `CLIP_SCRIPT` by identity (a full copy, `CLIP_SCRIPT_PINNED`, and its sha256, `CLIP_SHA256`,
  compared with `opener.js`'s raw text character for character; the word checks kept as a second line),
  `clipRefusal` before the call and `clipboardImage` only in `pasteImage`; rule 16 (new): among the mod's
  files only `attach.js` writes or makes anything under `attachments/`, nothing removes or renames there,
  `opener.js` writes nothing itself, only `detail.js` imports `attach.js`, `pasteImage` checks before it
  reads and bounds the run, `pasteImage(` appears in `detail.js` twice (its definition, the `paste_other`
  handler) and in `views.js` once (Paste image in `attachRow`), `attachRow(` is called once, from
  `answerSection`; `attach.js` in `NOT_ENGINE`. The comment stripper respects literals (JavaScript by a
  small lexer: strings, templates with nested `${…}`, regex literals where one may start; Python by
  `tokenize`; shell as before, so a `#` after whitespace inside a quoted shell string is still cut): the old
  one cut a line at any `//` even inside a string, and its block pattern ran from a `/*` inside a line
  comment to the next `*/`, hiding lines of `capture.js`, `spool.js` and `adapters.js` from every rule; no
  rule fails on them. An argument names another copy of the mod to check.
- The installer: `--check` gains one line for `ledgr-data/attachments/` (`attachments_report`: how many
  files, their size; nothing when the folder is absent); uninstall's data question names "attached images"
  and treats the folder as the rest of `ledgr-data/`.
- `store.js` and `config.js` are engine files: until a writer's host reloads, an old writer applies new
  `asks` events and drops their summaries for good. Running sessions get the new wording at their next
  SessionStart, and the server's text and schema after `/mcp` or a resume.
- The first review (no blocker): the wording, major (it forbade a check only the user can make and left no
  door for a go-ahead before a step that cannot be undone; the example contradicted the rule); the narrow
  dialog, major (a filling box pushed the message out of view in one column); and minor ones: a "Summary:"
  text, a multi-line block summary, U+FEFF, the OpenAI-compatible cap, the refusal's words, the box's
  hysteresis overhanging a shrinking column, the fit's measures lost on ⌘↓ then ⌘↑.
- The second review (no blocker in the shipped code; three major findings, two in the guard): edited copies
  of the mod passed every check with a script that also ran a shell, cleared the clipboard and reached the
  network, with one that pressed a key through System Events behind a `//` inside a string, and with a
  dialog that ran the script on every resize (now the pin by identity, the string-aware stripper and the
  callers' counts above; the guard fails on each copy); and the wording, where "a go-ahead for such a step"
  also covered a step beyond the task, so an agent would declare a go-ahead for an unrelated refactor (now
  the step beyond the task is an offer, above; the builder's "Stop only before" lost "only", which read as
  never stopping for a decision that is the user's). Minor: the script could replace an existing
  attachment; `clipRefusal` took any `[0-9a-z-]+.png`; `clipDir` and `attachDir` disagreed on a trailing
  slash and let an empty or "/" app folder through; the "attaching" flag never expired; typing after the
  line or the cut could break it; thumbnails cropped or past a texture limit; `image` through a namespace
  import; two literal no-break spaces in `test_seams.mjs`, now escapes.
- Tests (the builders' counts; those the second review's fixes changed are left to the full run):
  `test_store.mjs` 1,900 (87 on the summary); `test_writer.mjs` 1,165 (section 53); `test_list.mjs` 518;
  `test_detail.mjs`, `test_links.mjs`, `test_seams.mjs`, `test_no_keystrokes.py` and `tests/test_clip.mjs`
  (new, in `test-detail.sh`: the shipped `CLIP_SCRIPT` under `/usr/bin/osascript` on private named
  pasteboards, an existing file left byte for byte, the general clipboard's change count unchanged; skipped
  off macOS); `test_parse_block.py` 68 (`fixtures/blocks/bullets_summary.md`); `test_mcp.py` 181;
  `test-hooks.sh` 235 (the wordings, the examples parse, the image's landing; it fails if "such a step",
  "short of a step" or "go-ahead for that" comes back); `run-extract-fixtures.py` `summary_all`,
  `summary_max`, `summary_names`; `setup/tests` 226. Two live Haiku calls passed: `--live tableconfirm`
  (one blocking confirm whose summary named all five rows and the one that cannot be undone) and `--live
  mixed` (five asks, each summary beginning with the request).
- Installed 2026-11-23 on the owner's word ("please install"), with the maintainer's answers file: 51 files
  written, the two changed engine files copied to the overlay host, the installer's own suite run and
  `--check` healthy. The writer's log shows its host restarting two seconds into the install (Herdr reloads
  a mod when its files are saved), so no relaunch was needed for the writer to start again; whether one is
  ever needed for summaries to be stored is not observed either way: relaunch only if a new ask's summary
  does not show.
- The live check, the same day, in the owner's words: the layout, "LOVE the new answer layout"; ⌘V reaching
  the box while the dialog holds the keyboard, "it does!"; no permission prompt, "I just pasted and never
  saw a permission but I think because herdr is already approved"; his capture tool, "I use cleanshot
  actually"; "I don't see a thumbnail"; a file dropped on the text, "SWEET". What his answers showed: a
  capture pasted into the box and a file dropped on its text both arrived as one plain line, the capture
  file's own absolute path (with spaces in it), because Herdr's textarea pastes a clipboard that carries a
  file reference as the file's path and inserts a file dropped on it as its path. So `paste_other` never
  fired, the frame's `on_drop` did not get the drop, no attachment line was made, and there was no chip or
  thumbnail; the agent could read the file from the raw path; and the clipboard script almost certainly
  never ran, so the permission question stays open.
- The fix, built 2026-11-23 after the live check (`docs/build-notes/BUILD-NOTES-detail.md` 20.2): an image's
  path that lands in the box in one change, a paste or a drop, is copied in through the `fs` route and
  replaced by the attachment line; a path typed by hand is left alone; any refusal leaves the raw path as
  text and the status line says why, ending "its path stays in the answer as text, which the agent can
  read". `detail.js` `pathsIn` (the change handler's one new call) and `attachPathLine`; `attach.js`
  `insertedSpan` (what one change inserted: the new text less the longest prefix, then the longest suffix,
  it shares with the text before; at least two characters, so a path typed by hand, or finished by a
  keystroke, is never taken), `pathOf` (exactly an absolute path, or a `file://` URL percent-decoded to one),
  `pastedPaths` (each line of the inserted text that is one, to a png, jpg, jpeg, gif or webp in any case,
  outside the attachments folder; heic, heif, tif, tiff, bmp, svg, avif and ico said and left,
  `OTHER_IMAGE_EXTS`), `withAttachAt` (the attachment line in the path's place, words before and after it
  on their own lines), `withoutRaw`. Copied in as a drop is (`copyIn`, the same limits and one-at-a-time
  flag); several paths in one paste are taken in order until a limit refuses one; a file dropped on the
  frame and its path arriving in the text within 2 s (`SAME_SOURCE_MS`) make one attachment; a path line
  changed while its file was copied is not named, and the status line says so (the copy stays). The hint
  under the box: "pasting or dropping an image attaches it, as a picture or as its file's path".
  `test_no_keystrokes.py` rule 16 gains three checks: `makeAnswer`'s change handler makes one call,
  `pathsIn`; `pathsIn` and `attachPathLine` reach no clipboard reader, process or write of their own;
  `attachPathLine` takes the file in through `copyIn` alone. What it pinned before is unchanged.
- Settled live: the fitted answer box and the layout, and ⌘V reaching the box.
- Later the same day, on the first installed build (before the path fix was installed): the owner attached an
  image to an answer, and the sheet he sent carried the attachment line whole as the answer's first line,
  `attached image (read this file): <his app folder>/ledgr-data/attachments/20261123-171151-ea79b7.png`,
  with "ok thumbnail worked!!!" under it. Seen live: an attachment line made by one of the first build's
  own routes (Paste image, a ⌘V with an image and no file reference, or a drop on the frame; the file's
  name is the same for all three, so which is not known), the thumbnail drawn (an 850 KB PNG), the line
  landing through the answer sheet, the file created under `attachments/` with the designed name. The
  agent then read that file from the path in the answer with its Read tool, in that one session, in the
  permission mode it was running in, with no permission prompt or refusal; another mode may still ask.
  The check of a macOS prompt when the clipboard script runs was dropped by the owner ("I don't think this
  is necessary now?"), not settled by observation.
- The fix installed: asked through ledgr whether to install it now or leave it for the next install (it is
  not needed to attach an image, only to make ⌘V and a drop on the text do it directly), the owner
  answered "install". Installed 2026-11-23, the day's second install: 6 files written, the installer's own
  suite run, `--check` healthy, the installed mod identical to the repo. (The lead's own earlier attempt,
  on the strength of the first "please install", was refused by Claude Code's permission classifier, so
  the fix waited for his word.)
- The fix seen live on the second install: asked to press ⌘V with a capture on the clipboard and,
  separately, to drop a capture file onto the text, and to say which became a chip with a thumbnail, the
  owner answered with an answer whose first line was the attachment line for a new file under
  `attachments/` (`20261123-181836-3d1f74.png`, a valid PNG on disk) and the words "Seems to work!". So an
  image that reached the box became an attachment through the installed fix, a path having arrived whole
  in one change at least once. He did not say which of the two ways he used, or whether he tried both.
- Not seen live: which of the two ways works (the paste, the drop on the text, or both); whether
  `paste_other` ever fires in his workflow; whether agents write good summaries (`docs/design/Detail.md`
  6.5 steps 12 to 14).

### 4b70d97: retention Phase 2, cold sessions

- Phase 1 cannot reach open items: a session nobody has touched for a week still carries its open asks and
  turn records in every save. On the contract's copy of that day's store, about 0.86 MB after Phase 1 and
  about 0.65 MB with cold sessions (20 sessions, 207 KB in files, the largest 37 KB): a modest gain, since
  most of what stays is the open asks of active sessions, those below the threshold above all. Spec
  `docs/design/Retention.md` 10. Built the same day as Phase 1 by four builders in parallel against one
  contract (the store; the writer and the spool; the reading copies; the Python readers, the installer and
  the doctor), then integrated and reviewed. Not installed: Phase 1 goes live first.
- What goes cold (`store.js`): a session idle more than `retention.coldDays` (default 7; 0 never, and every
  cold session comes back; `config.js` `coldDaysOf`, `COLD_DAYS`: whole days, 0 kept, a numeric string read,
  negative, over 365 or not a number 7; `ledgr_config.py` and the installer's `RETENTION_DEFAULTS` gain it)
  that holds items or turn records. The idle clock (`touchedAt(sid)`): the record's own times (never
  `seenAt`), its items' `updatedAt`, its turn records' `stopAt`, `asks.at`, `retry.at`; `apply()` moves the
  record's `touchedAt` for every event of a warm session but the pin ops and an act `seen`. Never cold
  (`freezeBlocker`): a deferred item, a confluence waiting to land, a branch launching, launched, running or
  concluded on either side, a resume launching or launched, a retry requested or running, an id whose safe
  name is empty, begins with "." or is another session's; nor (`writer.js` `canFreeze`) a session an agent
  in a live pane is mapped to, the open detail dialog's, the running pass's, one to be brought back
  (`wantThaw`), or any at `coldDays` 0. Open blocking asks do not keep a session warm.
- The file and the stub: `cold/<safe sid>.<ms>-<rand6>.json` (`config.js` `coldName`, `COLD_NAME`,
  `coldDir`, `coldPath`), one JSON document `{ledgr: "ledgr-cold", v: 1, sessionId, at, session, items,
  turns, n}`, checked one way by every reader (`store.js` `coldRecordError`, Python's `cold_record_error`),
  created once through `spool.js` `writeNew` (`writeTextFile`'s expected null; past 1 MiB, `fs.writeFile` to a
  name a listing shows free) and read back. The record stays whole in `store.json` with `cold: {file, at,
  n}` (`n` by level: `q`, `qNew`, `blocking`, `needed`, `optional`, `promoted`, `answered`, `closed`, `items`,
  `turns`, so `countsOf` and `chips()` count any threshold without the file; `chips()` equal before and after
  apart from `o`), `touchedAt`, `thawedAt`, `coldThawed` (the files its thaws read back, the newest
  `COLD_THAWED_MAX`, 8) and `coldLost`. `snapshot.json` gains `cold: {<sid>: {file, fault}}`.
- The freeze (`writer.js` `coldHouse`, `freezeRun`): from the tick's housekeeping only (`houseKick` with
  `tick`, `coldDue`), once an hour (`COLD_EVERY_MS`), after Phase 1's run and never before its first has
  finished, never in a start or a pass. The plan (`store.js` `planFreeze`, oldest idle first, `COLD_RUN_MAX`
  40), one file per session (none begun after `COLD_RUN_MS`, 60 s), `config.json` read again, then
  `commitFreeze`, which checks each session again (its record, items, turn records and counts exactly as
  planned) and in one step carries the idle clock onto the stub, takes the items and turn records out and
  names the file; the files not committed are removed at once; one save. A run given up at any await leaves
  only an unnamed file behind.
- Back before apply (`store.js` `coldOf(ev)`, `coldNeeded`, `thaw`; `writer.js` `applyPass`, `coldPhase`,
  `readCold`): a pass reads every cold session its events need (none for the pin ops, `forget`, `cold_reset`
  and an act `seen`; `branch_started` also its parent, `pins_asked` also its `for_session`) and every one in
  `wantThaw`, at most `COLD_THAW_MAX` (50) a pass, and brings it back: the store's copies win, `nextHandle` is
  raised past every handle, a file item whose handle the store's own items hold is renumbered (`handleWas`),
  and the file is listed in `coldThawed`. `apply()` throws `ColdError` rather than apply to a cold session
  (`test_store.mjs` checks every `on_*` handler against the table). `SpoolReader.poke` runs a pass on an
  empty spool; `coldTick` and `applyConfig` (at 0) poke for `wantThaw`, a due retry, a session an older build
  added items to beside its stub (`mixedCold`), or held events to replay.
- Faulted and held (`writer.js` `readCold`, `coldPhase`; `store.js` `coldFault`: `cold.fault {at, error,
  tries, held}`): only a read that gets no answer is transient (the pass waits), and the third in a row for
  one session (`COLD_TIMEOUT_MAX`, 3) faults it; any other read error, an unparseable file or one not the
  session's faults that session alone, and every other session's events in the pass apply. The words say
  "cold/<file> is missing" only when a listing (`spool.js` `isThere`) shows the file gone, else "cold/<file>
  is there but could not be read (<why>)". Each event that needs a faulted session is copied create-only, under its spool name, to `cold/held/<safe sid>/`
  (`holdEvent`) and leaves the spool, so nothing waits and the watchdog sees no stall. The tick tries the file
  every `COLD_RETRY_MS` (10 min); Try again (`cold_retry {session_id, file}`) at once; Use without its older
  items (`cold_reset {session_id, file}`, two clicks: `on_cold_reset` keeps `coldLost {file, at, frozenAt,
  n, error}` and leaves the session warm and empty, `nextHandle` kept) or Forget; then the held events replay
  in name order, once (`heldEvents`, `heldIn`, `coldDone`).
- The sweep (`coldSweep`, after the freeze; `store.js` `coldGarbage`, `coldUnproven`, `coldLacks`,
  `trimThawed`): `store.json` is read again first, and nothing is saved or deleted that run unless it is the
  text the writer last read or wrote (a store replaced by hand while Herdr runs); memory ahead of disk is
  then saved first and the decision made on the text written. A cold file goes only when provably
  redundant: by name, one its session's record lists as thawed, `COLD_GRACE_MS` (1 h) after the thaw, or a
  forgotten session's, `COLD_KEEP_MS` (1 day) after the Forget; any other unnamed file of one recorded
  session that is not faulted, over a day old, at most `COLD_CHECK_MAX` (4) a run, is read and deleted only
  when the proof holds version by version (`coldLacks`, `archiveCopies`): each item has an identical copy
  of the same session in `store.json` on disk, the session's named cold file or its archive, never merely a
  later one (a store put back from a backup and touched once is stamped later while holding less); each turn record an identical copy in the store, the named file or the turns
  archive, or a store copy that differs only by a head the archive holds. An id or a turn number alone, or a
  record older than the oldest kept, proves nothing. Otherwise the file is kept for good (`keepCold`: said once in `writer.log`, listed by
  `--check`; `Retention.md` 10.8 has the manual way back). A file a record names (`cold.file`,
  `coldLost.file`), `cold/held/`, and a file whose safe name matches no session or several are never deleted.
- The reading copies: the session menu ends with a folded OLDER SESSIONS (N) (`panel.js` `sessionMenu`,
  `olderShown`), each row's "N open", "◆ b" and "idle 9 d" from the stub (`countsOf`, `words.js`
  `idleWords`), "can't read" for a faulted one. Shown, a cold session's file is read (`reader.js` `wantCold`:
  from a timer, `COLD_READ_MS` 10 s, `COLD_CACHE` 12 records, a failure tried again after
  `COLD_LOAD_RETRY_MS` 30 s; `listing.js` `parseCold`) and merged into the copy's own store (`store.js`
  `mergeCold`: copies beside the stub, out of `toText()` and `snapshot()`; never the fallback writer's live
  store, the panel then showing a clone, `viewStore`), "Reading this session's items…" meanwhile; a dim
  "older" pill; its OLDER THAN A DAY fold open on its own, and for a day after it comes back (`olderAuto`);
  the fault view, with Try again, Use without its older items and Forget, names the session's other files in
  `cold/` (`Reader.coldOthers`); the status line names a session the writer cannot read (`coldFaultsLine`); a
  handle command on a cold session not read yet waits for the read (`coldWait`); the dialog on one of its
  items says "Reading…", never Gone (`detail.js` `coldTarget`). Showing a session never brings it back, nor
  moves its clock. Commands `ledgr.older-sessions`, `ledgr.cold-retry`, `ledgr.cold-reset`, bound to no key.
  Settings: "Idle sessions move out of store.json", 0 ("never") to 60 days (`settings.js` `COLD_RANGE`,
  `clampColdDays`, `retention.coldDays`). The demo has one cold session, "nightly report backfill"
  (`fixtures.js` `FIXTURE_COLD`).
- The Python readers: `ledgr_extract.session_items(sid)` reads a cold session's items from its file, filtered
  as `snapshot()` filters (`snapshot_copy`), for `recorded_asks`, `tool_asks` and every MCP tool, so a resumed
  cold session's `open_asks` answers as a warm one's. On a session whose file cannot be read, `declare_asks`
  and `resolve_asks` stay `ok`, add `cold` and two lines telling the agent to tell the user and list the
  items; `writer: "held"` only when the server finds its own event's copy in `cold/held/` (`held_ids`,
  `cold_now`).
- The installer: `--check`'s `cold_report` (the cold sessions, their files and held events,
  `retention.coldDays`; problems: a faulted session with what to do and its other files, a stub naming a
  missing file, files naming sessions the store does not know, files the writer keeps for good, held events
  not replayed for an hour); `./install.sh --thaw-all` (`cmd_thaw_all`): backs up `config.json`, writes
  `retention.coldDays` 0, waits up to 120 s, and says "no cold sessions" only once the writer's claim shows
  it took the 0 (`writer_settled`) and it has seen none cold twice, 2 s apart.
- Rollback: `store.json` stays `v: 1` (an older writer sets aside a store of any other version and starts
  empty). Before installing a build older than this: `./install.sh --thaw-all` (with `--yes` when there is
  no terminal) until "no cold sessions"; a session it lists as unable to come back first needs Try again,
  Use without its older items or Forget in the panel; then the older build; after upgrading again, the days
  in Settings (`--thaw-all` leaves 0). Skipped, nothing is lost, but meanwhile cold sessions show empty, an
  `[A1]` answer to a cold ask is dropped and an ask raised again becomes a duplicate after the merge
  (`CLAUDE.md`, Rollback past cold sessions).
- Caught before the review: the contract's sweep would have deleted at once a day-old file whose session had
  just been thawed, and would never have run (memory is always ahead of disk: `publish()` adds the chips'
  diagnostics after every save), so it saves first; the idle clock read `seenAt`, so a glance made a cold
  session's row say "idle 1 min"; a stub counted its idle days from its record alone. The outside review
  (one blocker): the sweep deleted a file once no record named it, which loses the only copy after a corrupt
  store's restart, a store put back from a backup, or a reset with another file on disk (now "provably
  redundant", above); a safe name beginning with "." could be frozen and never read back; any fs error
  faulted a session as missing; wanted thaws could hold a pass for minutes (one that gets no answer now stops
  the others); `--thaw-all` could report "no cold sessions" while a freeze commit was saving; two guards
  masked by others, now tested alone. A second review round: the first fix for fs errors made every error but
  "not found" wait, which would have held every session's events behind one unreadable file (now only a
  read with no answer waits, three in a row fault, and any other error faults that session alone); the
  sweep's proof matched ids and turn numbers, counted a turn record older than the oldest kept as cut, and
  took other sessions' archive lines (now version by version, per session); the sweep decided from the text
  last written, not `store.json` as on disk (now read again first). The detail dialog's fault view names the
  session's other files too.
- A dry run on a newer copy of the live `store.json` (offline, read-only): 1.95 MB; Phase 1 at 3 days,
  1.01 MB; Phase 2 at 7 days, 0.84 MB (15 sessions, 181 KB in files, the largest 39.5 KB), 0.78 MB with every
  mapped terminal treated as gone (21 sessions); nothing threw, and every session thawed back gave the store
  again item for item and handle for handle.
- Tests: `test_store.mjs` 1,809 checks (+689: the freeze's rules one by one, the idle clock and its carry,
  `commitFreeze` refusing every change, `coldNeeded` against every handler, the round trip, `mergeCold`,
  faults and resets, the sweep's proof, the live-shape fixture `fixture_cold.mjs`: 0.81 MB to 0.61 MB);
  `test_writer.mjs` 1,151 (+437, sections 30 to 52: freeze runs given up at every await, thaws, holds and
  replays, faults, the sweep in both "memory ahead of disk" orders, takeovers, a 1.2 MiB file, the review's
  findings, 52f the second round's); `tests/test_seams.mjs` 136, new (`tests/test-seams.sh`, in `run-all.sh`: the real writer, panel,
  settings writer, MCP server, Python readers and doctor on one scratch `ledgr-data`; 143 with
  `LEDGR_OLD_BUILD`, a Phase 1 build's round trip); `test_list.mjs` 506 (+114), `test_detail.mjs` 1,345
  (+342), `test_settings.mjs` 864 (+64); `test_no_keystrokes.py` 1,082 (+290, rule 15: only `writer.js` and
  `spool.js` write, unlink, make or remove anything under `cold/`; the reading copies and the Python readers
  only read); `test_mcp.py` 162; `setup/tests` 217 (+53); `test-store.sh` (the Python default `coldDays` 7).

### 210c819: retention, closed items and old turn records leave store.json

- `store.json` had reached 1.76 MB and grew about 100 KB a day, so every save went through `writeLarge`,
  the path the writer stalled on (2026-11-12, twice on 2026-11-19). Measured: closed items 46 %, turn
  records 30 %, open asks below the threshold 18 %. The old archive (`writer.js` `housekeep`, 14 days,
  `archive/<yyyy-mm>.jsonl`) had two defects: nothing read it, so an archived item left Closed and could
  not be reopened, and its month file, appended through the capped write, would have passed 1 MiB; with
  14 days nothing on the live store was ever old enough. Spec `docs/design/Retention.md`. Built by three
  builders in parallel against one contract, then integrated.
- What leaves the store (`store.js`): a closed item past `retention_days` (default 3, was 14; whole days
  1 to 30, one reading for the store, the writer and the settings row, `config.js` `retentionDays`; a
  dismissed one never before 7 days, as far as the extractor's dismissed list and `snapshot()` look back),
  as a copy (`archivable`); `removeItems` takes only one still closed and still the planned JSON, and
  counts it on `session.archived`; turn records past the newest `retention.turns` (default 12) per session, and the
  `textHead` of each kept record past the newest `LIMITS.turnHeads` (2) (`planSlim`, `applySlim`, which
  cuts only what is still as planned). Records are leaner from now on (`leanTurn`: no default `textPath`,
  no null field; every reader falls back to the default turn file), and `applySlim` makes the old ones so,
  losslessly. Pins never leave; open items are never touched; handles are never reused.
- The archive files (`spool.js`): `archive/<session>/items-<ms>-<rand6>.jsonl` (an item per line, as it
  was) and `turns-<ms>-<rand6>.jsonl` (a cut record or a moved head), each at most 512 KiB, created once
  and never written again (`writeNew`: `writeTextFile`'s expected null, then read back whole). The folder
  is the session id through `config.js` `safeName`, the one mapping `bin/lib` `safe_name` and the MCP
  server use too (per code point). The legacy month files are read, never written. Reading rule: an id
  the store holds wins; among lines for one id, the newest file's last line.
- Housekeeping (`writer.js` `houseDue`, `houseKick`, `housekeep`, `archiveLines`): the holder runs it at
  the first start after the upgrade, once a day, and within the hour once the saved store passes
  `HOUSE_SIZE` (768 KiB) and has grown `HOUSE_GROWTH` (64 KiB) since the last run ended (on the live data
  the store stays over 768 KiB after its trim; a change of retention lets it run again); as its own task, kicked from the start and the tick and never awaited, so the
  writer keeps answering pings. The first run keeps the store as it was in
  `store.pre-retention-<ms>.json` (through `writeLarge`) and archives nothing without it; then files per
  session, each a named step the watchdog sees (kind `house`), and only after a file is confirmed are its
  items removed and its records cut (one `applySlim` per run), then one save. Drains run meanwhile:
  `removeItems` and `applySlim` check again. A run whose generation was given up writes and removes nothing
  more; a run that found nothing writes and saves nothing; a run whose config is not `config.json` as read
  archives no item. `d.retention` `{v: 1, at}` is set once the first run has finished; `writer.log` says
  what each run did.
- Restore (the dialog's Reopen on an archived item): one spool event `{type: "restore", session_id, item,
  file, reopen: true}`. The writer reads the line before the batch applies (`fs.readFile`, bounded: a
  legacy month file may pass the cap) and attaches `record` or `record_error`; `store.js` puts the item
  back under its own id and handle (`restoreItem`; a handle another item holds now, or one the session's
  counter could hand out again, gives way to the next one, the old kept as `handleWas`), always reopens it
  through the reopen act, lowers `session.archived` for an items file's line (a legacy line was never
  counted), and returns `restore: {item, ok, error?}`. The event is always consumed (a waiting event is
  what the watchdog calls a stall); a failure is the writer's note, and so is an act for an item a run has
  just taken.
- The reading copies: `Reader.loadArchive` (the session's items files and the legacy month files, through
  `listing.js` `archiveRecords`; each items file read and parsed once, by name; the panel's and the
  dialog's read bounded, said and read again after a failure); the CLOSED fold ends with
  `archived (N) · show` and, shown, the archived rows (state word "archived", dim, no quick action; the
  cursor and Enter work on them); the dialog opens one read-only (props `archived`: its file), marked
  ARCHIVED with when and how it closed, its one action Reopen ("reopening…", then back in the list, or
  "could not be read" once the writer took the event without bringing it back; after 15 s with neither, it
  says the writer has not taken it yet and keeps waiting). A dialog open on an item a run archives shows
  it archived. Settings: "Closed items stay in the
  list", 1 to 30 days (`retention_days`). Commands `ledgr.archived` and the dialog's `detail:reopen`; the
  demo counts three archived items (`fixtures.js` `demoArchive`).
- The old default left behind: the hooks (`ledgr_config.load`, on a first run) and the installer
  (`apply_config`) wrote every default into a new `config.json`, so an older install holds
  `"retention_days": 14`, which wins over 3; on the live store nothing would have been archived and the
  store stays past 1 MiB. The installer moves 14 to 3 once (`migrate_retention`; no dialog ever offered
  the value before), says so in the Plan and the summary, and records it in install-state
  (`migrations.retention_days`), so a 14 chosen in Settings later stays. Both config merges fill
  `retention.turns` into a file that lacks it.
- The doctor (`setup/ledgr_setup.py` `retention_report`): `retention_days` and `retention.turns` as
  configured, `store.json` against the 1 MiB cap and `HOUSE_SIZE` (read from `writer.js`), when
  housekeeping last ran and whether the first run has finished, the archive (files, bytes, the archived
  count) and the one-time copy; the old 14 that no install has moved is a problem, with what to do.
- A dry run on a copy of the live store (offline, `store.js` functions only): 1.80 MB to 0.87 MB, 387
  closed items archived, 442 turn records cut and 210 heads moved, in 48 files for 29 sessions (918 KB,
  the largest 116 KB); every `textPath` was the default turn file; nothing threw; the reading rule gave
  every archived item back. At 14 days nothing would have been archived.
- An outside review of the integrated code (no blocker, two major, eleven minor), fixed with a test each:
  the dialog's wait for a slow writer (it said "could not be read" and kept saying it after the item came
  back); the size trigger writing small files every hour (`HOUSE_GROWTH`; each items file read once by the
  readers); one clamp of `retention_days` and no item archived on a config read that failed; a handle
  issued twice after a session record was made again; a change without `updatedAt` lost at removal; a
  legacy restore lowering the count; a closed restore archived again (a restore always reopens); a dialog
  showing "gone" for an item archived while open; an archived line that says open getting an answer box;
  reads with no time limit; a turn key "07". `spool.js` `within` no longer leaves its limit unhandled.
  Documented as known limits: an act for an item a run has just taken (now said in the writer's note),
  Forget leaving `archive/<session>/` (an open question), a new reading copy beside an old host engine
  before a relaunch.
- Tests: `test_store.mjs` 1,120 checks (+226: the floor and the clamp, the re-check by JSON, plan and slim
  with keys, leaner records, restore with handles and the legacy count, a re-raise after archiving, a
  store of realistic size slimmed by exactly what goes; one safe name, the timestamps `applySlim` keeps,
  no `updatedAt` set, `retention.turns` merged in); `test_writer.mjs` 714 (+462: the first run on a 1.7 MB
  store, create-only names, a given-up run, a late write, an item reopened meanwhile, the triggers with
  `HOUSE_GROWTH`, restore, no run in a non-holder or a check copy; section 28 across the seam: the run's
  files read back by `Reader.loadArchive`, the dialog's Reopen event restored by the writer, the item
  archived again in a newer file whose line wins; section 29, the review's: a failed config read, an act
  for an archived item, an archive write timed out on a timer that fires); `test_list.mjs` 392 (+90),
  `test_detail.mjs` 1,003 (+277), `test_settings.mjs` 800 (+63); `test_no_keystrokes.py` 792 (+208, rule
  14: only the writer writes under `archive/`, through `writeNew` in `archiveLines`; the readers only
  read; Reopen posts one event); `test-store.sh` (the hooks' retention defaults and merge, `safe_name`
  agreeing with `safeName`); `setup/tests` 164 (+45: the migration through a whole install, the doctor's
  lines, `retention_days` as the mod reads it).

### 3ded529: a writer that holds its claim but does not move

- ledgr stopped applying the spool at 09:46:20 and stayed so for hours, the second silent freeze in a
  week. One drain applied its events and saved `store.json` (1.63 MB, through `writeLarge`) but never
  returned, so its `running` flag stayed set and every later drain returned at once; the tick still
  renewed the claim, so no host and no panel took over; the MCP server answered `ok: true` with "they
  appear in the panel"; `./install.sh --check` said healthy. 103 events queued, none lost. Which
  await hung is unknown (Herdr leaves a cancelled task's promise pending for ever, and the writer
  kept no diagnostics); the change is for the class of failure, not that one await.
- Progress in the claim: `shared("ledgr.writer")` now carries `pass` (the running pass or start: its
  start, the step it waits in, since when), `done` (when the last pass ended) and `stall` (the
  watchdog's last finding). Every drain is a pass with named steps (`spool.js`: list, read, apply,
  unlink; `writer.js`: apply: config.json, re-anchor, decisions.md, save: store.json writeTextFile /
  temporary copy / read back / mv, snapshot.json; a start's steps).
- The watchdog (`writer.js` `watchdog`, `unstick`, from the 60 s tick): a pass or a start that has
  waited in one step longer than `PASS_STUCK_MS` (90 s), or a spool event older than that while no
  pass runs, is stuck. The holder says so (`fault` and `stall` in the claim, the panel's status line,
  `ledgr-data/log/writer.log` with the step, the pass and what the save chain waits in), gives the pass
  up and starts again from `store.json` on disk. A new generation (`gen`, `SpoolReader.epoch`):
  nothing the given-up pass awaits can apply, save, record or unlink anything when it settles, if
  ever; a start removes the `.store.json.large-*` copies an earlier save left before it reads, so a
  late `mv` finds nothing to move, and fails (the watchdog starts again) unless a second listing proves
  none is left; the `ingested` ids keep an event applied twice from counting twice. After
  `MAX_UNSTICKS` (3) restarts with no pass finished, the copy backs off (`backOff`, `cooling`: 5 min,
  then twice that each time up to 30 min) and keeps the claim, which says it is stuck and when it tries
  again; it never gives the role up on its own, since with one host nobody else would take it. Another
  host takes over a claim that has not moved for `TAKEOVER_STUCK_MS` (240 s), and so does a shown
  panel.
- Limits on the save chain (`SAVE_TIMEOUT_MS`, 20 s per await, `spool.js` `within` on a `cx.timer`;
  the `mv` also with exec's own `timeout`): `writeTextFile`, the temporary copy, its read-back, the
  `mv`, `snapshot.json`, re-anchoring's turn reads, `decisions.md`, the start's reads. A save that gets
  no answer is a fault ("store.json not written: mv: no answer in 22 s"), never a hang, and the store
  stays whole: only the `mv` touches it, one rename, asked `ok()` right before.
- The panel (`panel.js`): it ticks its fallback writer whenever it is there and not retired (its
  watchdog runs while it restarts or backs off), replaces a fallback that is neither writing, starting
  nor backing off (`writer.js` `fallbackDead`), and looks for a writer from render whenever the claim is
  gone or has not moved (`writerWanted`, every `WRITER_CHECK_MS`, 15 s), not only when it is shown.
- The status line (`words.js` `writerHealthWords`, `NO_WRITER`): "ledgr writer stuck 95 s in save:
  store.json mv; restarting it", "… 3 restarts in a row did not help; it tries again in 5 min, or
  relaunch Herdr", an event that waits and is not applied, "no progress for 3 min" from a claim's own
  pass, "none holds the role" when there is no claim, then "restarted 2 min ago after 95 s stuck in …"
  for ten minutes; a fault or a stall before the fallback's own note.
- The MCP server (`ledgr_mcp.py` `writer_state`): the spool's times, `store.json`'s and the claim in
  Herdr's `shared.json` decide ok, behind (`writer: "idle"`, not waited for) or stalled (`writer:
  "stalled"`). An event *waits* when it is over 5 s old and `store.json` has not been written since it
  arrived; only then does the claim count, since a claim is as old as the last beat (hours old after the
  machine slept, while the writer works). Waiting with a writer at work (a fresh claim whose pass or
  start is in a step for under 90 s: starting, or draining a backlog after a relaunch) is behind;
  otherwise stalled when the event has waited over 90 s, or the claim is gone, not renewed for 3 min,
  stuck in one step, or backing off. A `shared.json` caught mid-write counts as not known. Stalled,
  `declare_asks` and `resolve_asks` stay `ok: true` and
  say plainly that the items (or closures) are queued, not shown, and that the agent should tell the
  user the writer is not applying events and list the items in its reply; `writer_status` gives the
  numbers. The server's instructions gain one sentence for it.
- The doctor (`setup/ledgr_setup.py` `writer_report`): the claim's step, last pass and last restart,
  the spool's count and oldest event against `store.json`'s time, by the same rule (the claim counts
  only when an event waits; a writer at work on a backlog is not a problem); a stall (or an event the
  writer does not apply) is a problem with the numbers and what to do (relaunch Herdr).
- From the review, also: `start` writes nothing to the store or the config after an await unless it is
  still the latest, and sweeps only once it knows it still holds the claim (a copy that lost the race no
  longer removes the holder's copy); the tick checks its generation after every await; the config and
  identity-map watch is one per generation with limited reads, and the tick reads every map record's
  space again once a minute; `decisions.md` and `archive/*.jsonl` are appended through
  `spool.js` `writeAtomicWith`, which makes the text again from each read (`writeAtomic`'s retry wrote
  the first read's text over lines that landed meanwhile), and an archived item's line is never added
  twice. Known limit, documented (BUILD-NOTES-mod.md 18.5): a batch's branch launch, close, resume or
  retry is not started again when its pass dies after its save.
- Tests: `test_writer.mjs` 252 checks (+186: a pass whose mv ran and never answered, seen, restarted,
  nothing applied twice; a given-up save whose mv runs late and lands nothing; the reader's
  `abandon` and a role lost between unlinks; a timed-out large write; an event that waits; the
  back-off, doubling, then a restart that works; a takeover with the old pass settling late; writer.log's
  bound; and the review's: a sweep that cannot list fails the start and no event is lost, an old pass
  whose copy lands after the generation changed moves nothing in, a lost start race, the config watch
  and the map rescan, appends kept, a panel's fallback restarted by its own tick); `test_settings.mjs`
  743 (+31: the panel ticks, replaces and looks for its fallback, its status line); `test_mcp.py` 118
  (+20: behind, stalled, an old event while the writer moves, resolve stalled and behind, the claim
  counted only when an event waits: after a sleep, a relaunch backlog, a half-written `shared.json`, a
  stuck pass, a stale, missing or backing-off claim; the instruction, the constant); `setup/tests` 119
  (+22, the same cases for the doctor). The guards were mutated one at a time and a test failed for each
  (BUILD-NOTES-mod.md 18.6).

### b0ae9e2: the writer past 1 MiB

- ledgr froze for every session at 15:35: Herdr's `writeTextFile` refuses a file over 1 MiB, and a
  nine-item `asks` event took `store.json` from 1,041,470 to 1,049,830 bytes. The writer caught the
  error into a note nobody showed, kept the events in memory, published chips from them and left
  every spool file in place. Fix: a store or snapshot over 1 MiB is written through `fs.writeFile`
  to a temp file, read back, then moved into place (`writer.js` `writeLarge`); an event that throws
  is quarantined to `spool/failed/` with its error and the batch applied without it; the writer's
  claim renews every tick and carries `fault` and `failed`, which the panel's status line shows.
  Fixture `bin/tests/fixtures/spool-stall/`, writer tests 66.

### dd6a94b: dialog frame as the gallery image

- `preview.png` is now the detail dialog frame (the gallery and the mod page show one image per
  mod, and the page strips images from the recipe body); the scan-list frame is
  `docs/preview-list.png`, linked from the README. Jesse's choice.

### 92a19da: recipe within the gallery's limit

- ledgr dropped off herdr.dev/mods: the gallery's index (`assets.herdr.dev/mods/index.json`) skips a
  `RECIPE.md` of 64 KiB (65,536 bytes) or more, and ours had grown to 66,294. The recipe is
  rewritten to the manual's form, 47,986 bytes: `# ledgr`, one paragraph, the preview, then exactly
  What you see, How it behaves, Built from, Watch out and Done when. The first two parts are prose
  with no code (key names and labels as words); the 9.3 KB "Before you add it (disclosure)" section
  is folded into the opening of Watch out ("what it assumes about the setup"); repetition, history
  and most of the shot-command list are cut, with the build spec, `Detail.md`, `Pins.md`, the build
  notes and `docs/preview-recipe.md` named in Built from for the detail. No rename: the manual needs
  no match between the mod folder and the repository's name.
- The guard: `setup/ledgr_setup.py` `recipe_check` (`RECIPE_LIMIT` 64 KiB fails, `RECIPE_WARN` 56
  KiB warns) also checks the form (the title first, one paragraph and the image, the five `##` parts
  in order and no others, no code in the opening, What you see or How it behaves). `test_recipe` in
  `setup/tests/test_ledgr_setup.py` runs it on the repo's file and on scratch recipes (+15, 97), and
  `./install.sh --check` prints the recipe's size against the limit (reported, not counted as a
  problem). `docs/publishing-requirements.md` gains the limit's row.

### bb7b0e3: multiline answers, drafted mark, next question

- The detail dialog's answer box takes several lines: a `Textarea`, two lines growing to ten, then it
  scrolls (`detail.js` `makeAnswer`, `views.js` `answerBox`). Enter is a new line; the paste of the
  turn's answers moved to ⌘Enter, the `mod:ledgr` `btw` command, which in the dialog (while it holds
  the keyboard on an ask) means the turn's answers; the box's own ⌘ submit does the same, one paste
  per keypress (`pasteSheet`). Footer hints "⌘Enter paste the turn's answers", "Enter newline". In the
  sheet an answer's blank lines are left out and its next lines indented two spaces (`confluence.js`
  `answerLines`); the landing parser reads an indented line as the same answer, joined by a line
  break, never as another `A<n>:`, a marker or a fence (`ledgr_landing.py`). A draft is cut at
  `LIMITS.answer` (4,000) instead of 400. Tests: detail +60 (670), store +5 with the parser on a
  multi-line sheet (886), hooks +3 (224), no keystrokes +17 (558: `pasteSheet` and `step` run
  nothing; `makeAnswer` pastes only with ⌘).
- An answer typed or picked and not sent shows on its row (`listing.js` `draftPending`): an open ask
  keeps its Paste button; an ask below the threshold or deferred says "drafted" in `dim` in place of
  its state word, and the row's tooltip ends with the answer. It follows the status (answered or
  resolved: gone), since the store keeps the draft after the sheet lands; an ask reopened after its
  sheet landed is drafted again only for a new answer. Suggestions with answers already count in
  Paste N answers and go into the sheet (`copyAnswers` takes every open ask of the turn). Tests: list
  +57 (299, with `laneOf` below).
- Next and previous in the dialog: ⌘↓ / ⌘↑ (`ledgr.detail-next`, `ledgr.detail-prev`, added to
  `keys.json` `mod:ledgr` and the installer's `MOD_KEYS`; ⌘] and ⌘[ stay Herdr's `agent.next` /
  `agent.prev`) and the header's `← prev`, `3 of 19`, `next →`, dimmed at either end (no wrap). The
  order is the panel's (`listing.js` `laneOf`: the session's asks by turn, newest first, blocking first,
  those below the threshold last; YOUR QUESTIONS; the pins; a fold's items). A move posts the waiting
  draft (`Reader.sendDraft`), shows the record in place (`retarget`), leaves the keyboard on the dialog
  (Tab enters the answer box) and rewrites `ledgr.detail`'s open record, so the panel's cursor follows (`noteDetail`). Tests:
  detail (the order with suggestions, the ends, the draft posted once before a move), list (`laneOf`
  on every lane, `neighbors`). Not tried live yet: which of the textarea and the `mod:ledgr` section
  takes ⌘Enter and ⌘↓ / ⌘↑ first.
- Review fixes (`docs/build-notes/BUILD-NOTES-detail.md` 16.1): a step leaves the keyboard on the dialog;
  ⌘Enter carries a deferred or answered ask's own answer; ⌘↓ / ⌘↑ only while the dialog holds the
  keyboard; the landed answer recorded whole (4,000) and compared whole for "drafted"; an `[A7]` inside a
  sheet is no ref (`ledgr_landing.sheet_lines`); a sheet over 24,000 refused, `MAX_SCAN` 96,000; the box
  cut at 4,000 with a word; a pin note saved on a move; ⌘Enter's own line break put back (defensive).

### ab68fce: preview retake and whole-turn text

- Preview retaken for the list and the dialog: `preview.png` is the scan list (a pin, Ask 1 and Ask 2
  as one-line rows, Ask 3 below the threshold) and `docs/preview-dialog.png` the same state with the
  detail dialog open on Ask 2, linked from the README; both from a throwaway Claude Code session on
  Haiku in a neutral folder, on the tool path (`docs/preview-recipe.md`, with the steps for the pin,
  the picked option, the cursor row, the window size and the crop).
- The saved turn text is the whole turn. Found in that retake: on the tool path (text, the
  `declare_asks` call, the pointer line) `turns/<sid>/<turn>.md` held only Stop's
  `last_assistant_message`, the text after the last tool call, so the dialog's THE MESSAGE showed only
  `ledgr: 3 items for you, 2 blocking` with no passage marked, and a pin from the plan was verified
  from the screen instead of the saved turn. Stop part A now writes every main-thread assistant text
  block since the prompt, a blank line between them, with `last_assistant_message` as the last part
  (`last_assistant.py` `whole_turn`, which reads the transcript backward from its end and parses only
  text and prompt lines; about 2 ms on a 5 MB transcript whose last turn has 40 tool calls), and
  `last_assistant_message` alone when the transcript cannot be read. `turns/<sid>/<turn>.json` beside
  it keeps the final message (what `--retry` extracts from, so a retried turn sees what its Stop saw),
  the source and one `{uuid, message_id}` per part; the turn's `passage_hash` stays the final
  message's. A declared turn's quotes are checked against the turn file, the final message added only
  when it is not in it (`ledgr_extract.whole_text`). No reader changed: the file is still plain text.
  Takes effect from the next Stop in any session after `./install.sh`. Tests: last_assistant +12,
  hooks +11 (203), detail +1 (610).
- The race in that retake (one run in four saved only the pointer line and dropped all three quotes:
  Claude Code writes the turn's records after Stop fires, and `whole_turn` read a transcript that held
  the prompt but not the plan) is closed: part A writes the whole turn only when the transcript
  already holds `last_assistant_message` (`last_assistant.holds_final`, and the turn's prompt is this
  turn's), else the final message alone with `lagged: true`; part B re-reads on the uuid lookup's
  schedule (0, 1, 2, 4 s), rewrites both turn files once the transcript catches up, before it emits
  `stop`, and a declared turn that never catches up checks its quotes against the final message plus
  this turn's partial text, so a quote in the final message is never dropped. Tests: last_assistant
  +9, hooks +18 (221).

### 52d98e1: list and detail dialog, settings, links

- Jesse: "when trying to view the side bar entries, I can't interact with the text. what if the
  sidebar was a bit more simplified list and clicking on an item opened a larger central modal".
  The cause: a row's text was a plain element, which Herdr cannot select, inside the row head whose
  click folded the row. Herdr selects text only in a markdown view with `.selectable(true)` or a
  read-only Editor. Spec: `docs/design/Detail.md`; notes: `docs/build-notes/BUILD-NOTES-detail.md`.
- The panel is a scan list: one line per ask, question, pin or branch (glyph, handle, one pill, the
  text's first line, a state word such as "answer ready", "sent at turn 14" or "branch working";
  `listing.js` `rowModel`). Only Done (on the hovered and the cursor row), Paste answer (an answer is
  ready) and Promote (a row below the threshold) stay on a row. A click gives the list the keyboard:
  ↑ ↓, PageUp / PageDown, Home / End move a cursor over every line a click acts on, Enter does what
  its click does, Space checks a pin, Esc clears. `ledgr.focus-list` (bound to no key) does the same
  without the pointer; `mod.json` gains no `focusable`, so the host block is no pane stop.
- A click on a row, or Enter, opens the detail dialog (`detail.js`, props `{view: "detail", session,
  kind, id, …}`, opened with `openOverlay`; `mod.json` still declares one overlay): centered, 0.6 ×
  0.75 of the window, the window dimmed, two scrolling columns from 760 px (the item; the message with
  the passage marked and scrolled into view). Every reading text is a selectable, scrollable markdown
  view, the person's and pinned text escaped so it shows as stored, with Copy beside it. It holds
  every action the expanded row had: answering, Defer, Branch… and its manifest, Conclude… and Paste
  into trunk, a pin's Ask here…, Note, Archive, Delete. One at a time: a second open replaces the
  first; a sub-row retargets it in place. Esc or a click outside closes it, and nothing typed is
  lost (drafts flushed, the Conclude text kept in `localStorage` `detail.conclude`).
- The dialog is its own copy of the mod. `reader.js` `Reader` is the panel's reading and acting half
  moved out (store.json reading, acts, drafts, `flushPending`, staging, Herdr lookups), extended by
  `Panel` and by `Detail`, which reads store.json and the turn files itself and never pings or claims
  the writer. It writes `shared("ledgr.detail")` on open and close, so the panel draws the open row
  raised, restores its cursor, shows the dialog's last words and takes the keyboard back (30 ms, again
  at 300 ms). The renderers moved to `views.js`, the pure parts to `listing.js` and `detailing.js`;
  `panel.js` went from 2,454 to 1,592 lines. No engine file, store, spool event or key changed.
- One staging door: nav.js `stageIntoPrompt` is called only by nav.js `stageMessage` (one paste at a
  time, the words of what happened), which only `Reader.stage` calls; neither `panel.js` nor
  `detail.js` defines `stage`, and copy methods never stage. The dialog stays open until the paste is
  decided, then closes and leaves the keyboard in the pane; acts that close it (Done, Not needed,
  Defer, Archive, Delete) write their spool event first. `test_no_keystrokes.py` enforces 11 rules
  and prints every failure.
- Probe P1 first, on a throwaway scratch mod and cat-like panes: a dialog survives `pane.focus`,
  `terminal.paste` lands while it is open (1 ms, no CR or LF), `closeOverlay` from the dialog's own
  task works, closing cancels the dialog's pending tasks once `close()` resolves (work after a close
  lives only while `close()` awaits, at most 250 ms; `main.js` now awaits `release`), and the keyboard
  goes to the focused terminal after a close.
- Tests: list 242 and detail 609 (new `test_list.mjs`, `test_detail.mjs`, run by the new
  `test-detail.sh` in `run-all.sh`), nav 364 plus compose 221, no keystrokes 541, store 881, hooks
  191, mcp 96, installer 69. `herdr-app check` passes. The live check (`Detail.md` 6.5, the parts
  that need real keys, panes and selection) is not done.
- `preview.png`, the recipe's look at the panel and `docs/preview-recipe.md` (its `expand-all` step,
  which now only says where rows open) show the expanded rows; a retake is pending.
- Asks of the user only. Jesse's panel showed Ask 50 (provide, blocking, found by the extractor)
  built from "I need only the agent's fix report now, and nothing else can be requested until it
  lands": an orchestrator waiting on its own subagent. "The agent didn't need something _from me_ it
  was just stating that it was waiting on something." Both instruction wordings
  (`asks-instruction-ledgr.txt`, `-both.txt`), the MCP server's `instructions` and the `declare_asks`
  description now say to declare only what the user personally must do, decide, provide or review:
  a wait on the agent's own subagents, tools, builds, tests or processes is not an ask, even when it
  writes "I need". `extract-system.txt` gives the fallback model the same rule, with that sentence as
  the worked example (no ask) against "I need the domain name from you before I can configure DNS"
  (provide, blocking); the JSON schema is unchanged. New fixture `subagentwait` (an orchestrator's
  reply waiting on a fix agent's report, paraphrased, "I need" in it): offline PASS; live, one call,
  zero asks (2,500 in, 9 out, $0.00025). Hooks 192, mcp 98. After an install, a running session gets
  the wording at its next SessionStart (resume, clear, compact) and the server's text after `/mcp`.
- Settings dialog. Jesse, after "this is REALLY good. Where is the 'settings' for this? for example
  font size, threshold": "build the settings dialog with text scale". `settings.js` (`class Settings
  extends Reader`, props `{view: "settings", opener, demo}`, `kind: "dialog"`, 0.5 × 0.7) opens from a
  gear at the right of the panel's header, `ledgr.settings` (the host opens it when no panel is shown)
  and `ledgr.demo-settings`. Rows, each with its value, a control and one line (`words.js`
  `SETTING_WORDS`): Text scale (− 120 % + and 100 %), Threshold (the lane head's three words), Who owns
  the closing list (ledgr / both / prose, writing `instruct_block` as the installer does; running
  sessions follow at their next prompt), Paste into the prompt, Animations, Fold asks while the agent
  works, Open the panel on new asks (on / off), Branch depth (0 to 4), and Off spaces (on / off per
  space Herdr has, by name; an off id Herdr no longer has, by id, with Drop); the footer names
  `config.json` for everything else. Every click writes at once through `Reader.saveConfig`, now the
  one writer of `config.json` (`reader.js` `editConfig`, moved from the panel's `saveConfig`, which
  the lane head's threshold menu and the space switch now share): changes queue so quick clicks never
  collide, and a write that finds the file changed under it writes nothing, reads it again and says
  so. One dialog at a time: it writes `shared("ledgr.detail")` like the detail dialog (kind
  "settings", no id), so whichever is open closes before the other opens, and its closed record puts
  its last words in the panel's status line. It stages, copies, runs and opens nothing
  (`test_no_keystrokes.py` rule 12).
- `ui.textScale` (default 1, 0.8 to 1.6 in steps of 0.05; `config.js`, `ledgr_config.py`): every
  copy draws with `withScale(theme(), textScaleOf(cfg))`, whose `t.ts(n)` is n times the scale to a
  half pixel. All 176 `text_size(` calls go through it (panel 68, views 43, detail 29, capture 21,
  settings 13, host 2), and so do the heights of the rows and buttons that hold a line of text, the
  row glyph column and the checkboxes; icons keep their size. The writer publishes the scale as
  `shared("ledgr.ui").textScale` for the host button, the pane chip (ledgr-pane scales its chip only;
  the header's own text stays Herdr's) and the ⌘J box; the host's and the chip's heights stop at 26 px
  to stay inside their bars. A change shows at the next render of every copy.
- Tests: settings 711 (new `test_settings.mjs`, run by `test-detail.sh`: the clamp and step, half
  pixels, rows and edits, `editConfig` with a stale file, every control through its click, the demo,
  the panel's gear and one dialog at a time, the panel, detail and settings dialogs drawn at 100 and
  160 % with every size scaled, and a static scan that every `text_size(` goes through `t.ts(` with `t`
  in scope), no keystrokes 492 (rule 12). `herdr-app check` passes for ledgr and ledgr-pane; in
  scratch copies it also rendered the settings dialog (80, 100 and 160 %), the demo panel (100 and
  160 %), the detail dialog (160 %), the demo host and the box (both at 100 %: they take the scale
  from the writer's `shared("ledgr.ui")`, which a check has not). Not tried live.
- Links. Jesse: "the big modal is working GREAT! any chance it could resolve relative links or
  weblinks?" In the dialog's message (the whole turn, every block) and an ask's text and quote, a web
  link opens in the browser (`on_link_click` in `views.js` `readable`, `cx.open_url`: http and https
  only), and a file path becomes a link: `links.js` `findPaths` / `linkify` (pure) rewrite
  `src/app.js:12`, `./x`, `~/x`, `/abs/x`, `docs/a.md`, `#L12` and a code span that is exactly a path
  to `https://ledgr.invalid/path/<the path, encoded>[?line=N&col=M]` (never fetched: the handler
  takes the click), and leave fences, indented code, existing links and URLs alone; the false
  positives kept out are listed in its header (and/or, 1.5, e.g., Node.js, /btw, github.com/a/b, …).
  A click (`detail.js` `openLink`) looks for the path as given when absolute or under ~, else in the
  record's folder (the session's `cwd`; a pin's `source.cwd`; a branch's own session), then in its
  git toplevel, and opens the first that exists with `links.editor` (new, default `"open"`; also
  `"zed"`, `"code"` at the line, or a command of your own with `{path}`, `{line}`, `{col}`; a row in
  the settings dialog, "Open files with"; `config.js`, `ledgr_config.py`). The `open` preset never
  launches: an app, package, disk image or jar is revealed, a script or a file with no extension opens
  as text (`open -t`). Found nowhere, the status line names the places it looked; found, it offers
  Reveal in Finder (`open -R`) and Copy path. `opener.js` holds the mod's reading copies' only process
  calls (`openPath`, `revealPath`, and `gitToplevel`, which the Branch confirmation's worktree check
  now uses too), each with a 5 s limit; a custom command naming a shell, an interpreter, a terminal or
  the file itself is refused. This carves one exception into "no other applications": a link or path
  the person clicks in the dialog opens in the browser or the chosen editor, never on ledgr's own
  initiative. Pins, questions, answers and conclusions render verbatim (escaped), so they stay
  unlinked this round.
- Tests: links 436 (new `test_links.mjs`, run by `test-detail.sh`: the path corpus and its false
  positives, `linkify` round trips, `parseLink`, `resolvePath`, `openerArgv` per preset and custom,
  `opener.js` through a recording `exec`), detail 609 (the handler: a web link, a path from the
  folder and from the git toplevel with `open` and `zed`, a path found nowhere, Reveal, Copy path, the
  demo running nothing), settings 643 (the new row), no keystrokes 538 (rule 13: `exec(` only in
  `opener.js` among the reading copies, in three argv shapes; `detail.js` reaches it only through
  `openPath`, `revealPath`, `gitToplevel`). `run-all.sh`, `herdr-app check` and the installer's test
  pass. Not tried live: whether Herdr's markdown autolinks a bare URL, how a relative markdown link
  reaches `on_link_click`, whether a click in a selectable view fires it, `zed` and `code` on the
  login shell's PATH, and Herdr's `fs.stat` / `fs.exists` on paths outside home.
- An independent review of the settings, scale and links found two medium and six low issues, all
  fixed: the installer no longer reverts what the settings dialog or the threshold menu wrote (it
  keeps a value config.json changed since the last install and says so); the ⌘J box caps its scale
  at 125 % and scrolls its middle; the `open` preset judges by where a path really leads and opens
  byte-code and scripts as text; the custom editor command is checked in every argument, with
  shell-style quoting in the field; fast stepper clicks are not lost; `linkify` strips trailing `_`
  and `-`, needs a known root for bare absolute paths, is linear and cached; the overlay's tab bar
  gets `my-tabs.ledgr-settings` for a hidden panel. Setup 82 checks.

### 945dfb1: pins

- A pin is a passage kept verbatim from an agent's reply before any question exists (Jesse: pins
  "should actually live"; Claude Code deletes transcripts after about a month). Pins live in their
  own `pins` map in `store.json`, beside `items`, so chips, counts, the snapshot (extractor and MCP
  server), refs, the daily archive and Forget never touch one. Each keeps its text (line breaks
  kept, at most 4,000 characters, `clipped` beyond), a one-line note, an anchor (turn and passage
  hash, uuid when known, never a position) and its session's `source`, so it outlives Forget and the
  transcript. Handles `P1`, `P2`… per session ("Pin 4"). Archived only by the person, deleted only
  once archived (two clicks). Spec: `docs/design/Pins.md`; notes:
  `docs/build-notes/BUILD-NOTES-pins.md`.
- Taking one: select the passage, ⌘J, then ⌘S in the box (`mod:ledgr` `"cmd-s": "ledgr.pin"`, in
  `keys.json` and the installer's `MOD_KEYS`); the box's line becomes the note. The passage is looked
  for in the session's saved turns (that turn is the anchor), else on its screen (`hc read`, read
  only); found nowhere, a second ⌘S within 5 s pins it "unverified". The same passage again in the
  same session makes no second pin. A screen pin taken mid-turn settles at Stop and the writer
  re-anchors it to the saved turn that holds it. A clipboard over 600 characters can now be pinned,
  never attached as a question's quote.
- The PINS lane, above YOUR QUESTIONS: the shown session's pins, newest first, five then "N more",
  "archived (N)" with Restore and Delete; per pin Ask here…, Branch…, Note, Copy, and in ⋯ Go to
  anchor and Archive; a usage line ("answered in Question 3 (turn 14)"). One search box over every
  session's pins, in memory: literal terms and "quoted phrases" over text, note, session name, repo
  and folder, newest first, grouped by session, "archived too" and "this session only" toggles, a
  forgotten session still named. Checkboxes gather up to 12 pins from any session; "Ask about these…"
  opens the box in pins mode, where the typed question is parked with `request.pins`.
- Ask here: a question with pins pastes one message into its trunk's prompt (never sent): the marker
  `ledgr pins <session> <item>`, the question, each pin quoted line by line with `> ` and where it
  came from (another session's pin says "you did not write this in this conversation"), and a
  closing line in the person's voice. The UserPromptSubmit hook emits `pins_asked`; the question
  shows "sent at turn N", is answered at that turn's Stop, and each pin records `answeredIn`. Quoted
  lines land nothing and are left out of the prompt's `[A3]` / `[Q3]` refs (`ledgr_map.prompt_refs`).
- Ask in a branch: the preamble carries the pins verbatim with provenance and asks for one `pin i:`
  line per pin in the conclusion; the manifest's Given row says "2 pins, verbatim in the preamble";
  over 24,000 pinned characters the branch is refused. Conclude without a block prefills one entry
  per pin, the confluence names the pins, and a landed confluence records `answeredIn` via the
  branch. No new `config.json` key: five `LIMITS` in `config.js`. No MCP `pins` tool this round.
- The header's session pin is now "hold" / "held" (text only), so "pin" means one thing; the
  `localStorage` key stays "pinned". The demo gains three pins and Q9, asked with two of them.
- An independent review found two medium seams and five low ones, all fixed: pin ids are checked
  against the store's own keys (a `__proto__` id used to reach `Object.prototype`); the box in pins
  mode never falls back to another session (an ended session parks from its store record, trunk
  refused, branch allowed); a `then` carries the box's own time; a branch keeps its pin ids so the
  numbers match the confluence ("pin 2: (deleted)"); Ask here and Copy for prompt share the
  branch's size cap and the landing parser scans 64,000 characters; search caches folded text;
  settled pins get the turn's uuid; a question with pins has no `/btw` and its Copy carries the pins.
- The box key was ⌘P (`cmd-p`) as built. In his live check the same day the maintainer found it in
  conflict with Herdr's own global ⌘P (`mod.open:picker`), so it switched to the planned fallback
  ⌘S (`cmd-s`, bound in no shipped Herdr section, global or terminal; ⌘⇧P is Herdr's palette) in
  `pinning.js` `PIN_KEY`, `keys.json`, `MOD_KEYS`, `words.js` `PINS_EMPTY` and the docs. The same
  check found the ⌘J box cramped: it is now 600 × 320 (was 236; the panel's Ask about this the same,
  pins mode 340, was 300), with more padding (20 by 18, was 16), a 10 px gap (was 8) and three lines
  of the clipboard quote (was two). Behaviour unchanged.
- Tests: store 881 checks (307 pins), hooks 191, no keystrokes 347, nav 269 plus compose 221 (new
  `test_compose.mjs`, run by `test-nav.sh`), mcp 96, installer 69. `herdr-app check` passes. Of the manual
  live check (spec 8.4), step 3 settled the key (above); the other steps are not recorded yet.

### 832c62d: no names in the repo

- The example of a second Claude config folder is neutral everywhere: `~/.claude-work`, profile
  `claude · work` (docs, comments, tests; two tests that compare two folders use `.claude-alt` for
  the other). Nothing in the code ever depended on the literal name: the profile label is derived
  from the folder name.
- The maintainer's real install answers moved to a gitignored `examples/personal-overlay/
  answers.local.json` (`*.local.json` is ignored); the shipped `answers.json` names only
  `~/.claude/settings.json`. CLAUDE.md, the overlay README and the RECIPE point at the local file.

### 2c34983: ready for the public repo

- `preview.png` retaken on the tool path from a throwaway `claude --model haiku` session in a neutral
  folder: the reply ends with the pointer line and no block, the panel shows the three asks
  "declared by the agent (tool)", the chip reads `2 blocking`. `docs/preview-recipe.md` describes
  that state as the current one and keeps the block path for a machine without the server. Found on
  the way: the pointer line `declare_asks` returns counts only items at or above `extract.threshold`
  (with `blocking`, "2 items for you" for three declared); the frame's "3 items" line is the model's
  own wording.
- Personal paths are gone from the design doc, the research report and the primitives note (`~`
  paths and neutral example folders; `file://` links became code paths), and from the build notes;
  the one employer and project name left in notes and a test fixture are neutral now. The exported
  conversation stays gitignored.
- The two config keys nothing read, `btw.autoSend` and `nav.autoSearch`, are removed from the
  defaults, the README table and the design doc (Section 5.5, 6.6, Q5, Appendix B).
- README: the clone line; the public repository is `github.com/jessebacon/herdr-ledgr` (topic
  `herdr-mod`).

### 51fe630: off per space, Clear all questions, room between pastes

- Off per space (Jesse: "enable/disable per space"; he chose the full version). `config.json`
  `spaces.disabled` lists Herdr space ids (default `[]`; names change, ids do not; defaults in
  `config.js` and `ledgr_config.py`). The session menu's first row, "ledgr off in this space" or
  "ledgr on in this space" beside the space's name, writes it with the threshold menu's
  compare-and-swap (`panel.js` `saveConfig`, now shared). Where the focused pane's space is off the
  panel shows an `off` pill and "ledgr is off in this space" with a button to turn it on, instead of
  the lanes; a session pinned or picked in another space still shows, and the session list marks
  sessions in an off space "off". Items are kept, only hidden. The writer draws no chip for a
  terminal in an off space (its space as the hooks recorded it, else live from `agents()` or the
  terminal's `herdr.space` label), publishes the list as `shared("ledgr.ui").off`, does not open
  the panel on asks from such a session (`offEvent`), and takes a terminal's new space from its
  rewritten identity-map record. ⌘J over an off pane says "ledgr is off in this space" and parks
  nothing; sessions in off spaces are not offered as targets. Commands `ledgr.space:<off|on|toggle>`.
- The hooks in an off space behave as if ledgr were not installed. `ledgr_map.herdr_space()` runs
  one `hc get $HC_TERMINAL_ID --json` (`posix_spawn`, 300 ms limit) at SessionStart and each prompt
  and records `space` on the session record and the map; no space (no terminal id, no `hc`, no
  label) counts as on, and a failed lookup (timeout, bad exit, bad JSON) keeps the recorded value.
  Off: no spool event at all, no instruction, no landing; Stop part A only marks the session idle and
  exits 10, so no `pending`, extraction, settlement or reinject (one `hook.log` line per off
  period). A running session is told once, at a real prompt: on to off prints the new
  `lib/asks-instruction-space-off.txt` (to a session that had a wording), off to on the mode's
  wording; a SessionStart while off prints nothing, except the off text at a resume or compact of a
  session that had a wording. The record keeps `ledgr_off`. Medians: SessionStart 43-45 to 51-52 ms,
  UserPromptSubmit 42-45 to 52-54 ms, Stop unchanged.
- The MCP server, for a calling session in an off space: `declare_asks` and `resolve_asks` write
  nothing and answer `off: true` with a note to list needs in prose; `open_asks` and
  `parked_questions` answer empty with `off: true`. Known limits: a branch launched into an off space
  records its lineage but sends no `branch_started`; the capture box over an off pane stays until
  dismissed (Esc, Enter or a click).
- Clear all questions (Jesse; scope as he chose: "shown session, skip branched and rejoining
  questions"). The YOUR QUESTIONS head shows "Clear N" while the shown session has open or deferred
  parked questions; a first click arms it for 4 s ("Clear N questions? M branched kept"), a second
  posts one `clear_questions {session_id, keep: ["branched", "rejoin_pending"]}` event ("Clearing
  N…" until the store has it). The writer dismisses each open or deferred parked question with no
  branch (a refused or failed launch counts as none), with `dismissedBy: "clear"` and `clearedAt`;
  branched and `rejoin_pending` ones always stay. Closed rows read "cleared", Reopen works per item
  (`setStatus` drops both marks), and the archive treats them as dismissed. Status line "N questions
  cleared, M branched kept"; command `ledgr.clear-questions`.
- A blank line after every staged message (Jesse: "when pasting an answer, you should add an empty
  line. When I'm trying to paste multiple answers, they run together"). `nav.js` `promptText` ends
  the text `stageIntoPrompt` handles (one answer, the answer sheet, the confluence) with exactly one
  empty line, pasted or not, and demo copies the same; the marker line stays first and the stored
  conclude message is unchanged. The clipboard check before the paste ignores trailing line breaks.
- Landing fix, found in Jesse's own prompt of the day: two answer sheets in one prompt were misread.
  Wrapped, only the first landed; unwrapped, A11's answer swallowed the second marker line and A12's
  took the sentence he typed below the sheets. `ledgr_landing.detect_all()` ends a sheet at a paste
  wrapper line, the next marker, or a blank line not followed by an `A<n>:` line, and follows one
  message to the next; the hook sends one landing event per message, 1 ms apart. `detect()` still
  returns the first.
- Tests: store 574 checks (spaces off and Clear all), nav 256 (`promptText`), no keystrokes 313,
  hooks 169 (a fake `hc` through `LEDGR_HC`; 30 disabled-space checks; two sheets wrapped, two
  unwrapped with a blank line, a trailing blank line, a one-line lead-in, prose between sheets, a
  confluence then a sheet), mcp 76 plus the off checks. `herdr-app check` passes.

### 33925d1: blocking survives working, the agent closes answered asks, paste into the prompt

- The pane chip keeps its `blocking` state while the agent works: an open blocking ask at or above
  `extract.threshold` no longer yields to `working` on every prompt and through every permission
  wait. A working chip stays in `blocked` beside Herdr's own spinner and does not pulse; it pulses
  once the turn ends still blocking. The chip record gains `w: 1` for a working session, the tooltip
  adds "agent working", and `ledgr-pane.demo-chip:blocking-working` draws the look. (The host
  button's `◆` count reads `b`, which was never muted, and is unchanged.)
- ASKED OF YOU: a turn group holding an open blocking ask stays unfolded with its `◆` rows, as the
  newest group does; the person's own click still wins (`groupOpen()` in `store.js`), and a folded
  group that still holds a blocker shows "◆ N blocking" in `blocked`.
- `resolve_asks`, a fourth MCP tool, loaded upfront like `declare_asks`: `{handles: ["A4", …],
  note?}` maps handles to this session's agent asks through `snapshot.json`, as `open_asks` does, and
  drops one `act` spool event per ask still open, deferred or answered (`action: "resolve"`,
  `actor: "agent"`, `handle`, `turn`, `note`; built by `ledgr_spool.act()`); it returns `resolved`,
  `unknown` and `already_closed`. The writer's `on_act` takes only `resolve` from the agent and sets
  `resolvedBy: "agent"` and `resolvedNote`; the Closed list reads "closed by the agent at turn N ·
  note". Done stays the person's override and Reopen still works. Both instruction wordings and the
  server's `instructions` gain one sentence: when the user's message answers or drops an open ask,
  call `resolve_asks` with its handles before declaring anything new.
- Answered, then settled: an ask marked answered (an `[A3]` ref in a prompt, which now records
  `answeredTurn`, or the answer sheet) becomes `resolved` with `resolvedBy: "answer"` ("answered by
  you at turn N") when the writer applies that turn's `asks` event, after the re-raise rules; a reply
  that raised it again reopens it in place, as before. `skip` settles too; `pending`, a mid-turn tool
  call and `error` do not. Parked questions are untouched. `setStatus` clears `resolvedBy` and
  `resolvedNote` on every status change, so a reopened item no longer keeps "resolved by its branch".
- Installer: `MCP_TOOLS` gains `mcp__ledgr__resolve_asks`, appended last so an earlier install's
  settings file gains it in place (install, `--check` and uninstall follow). `--check` counts a
  settings file whose server is registered but lacks an allow entry as a problem, whatever the
  answers say, with the remedy "run ./install.sh again with --mcp on". Running sessions see the new
  tool after `/mcp` reconnects the server, or a restart; the new instruction sentence reaches a
  session at its next SessionStart.
- Paste into the prompt (Jesse, 2026-11-06: "yes, build it: focus the pane, confirm focus, paste, no
  Enter, lead-in kept"). The answer sheet, one answer and the confluence are now pasted into the
  target's prompt instead of left on the clipboard. `nav.js` `stageIntoPrompt` writes the clipboard,
  runs `pane.focus`, then looks at Herdr's `focused()` every 50 ms for up to 600 ms and runs
  `terminal.paste` (the command behind ⌘V; no arguments) once the target terminal has had the focus,
  with no other terminal shown in its pane, on two looks in a row (100 ms at the earliest) and the
  clipboard still holds the same text. It pastes nothing into a terminal that is not live, runs no
  agent (a shell could run a pasted line) or whose agent waits on its own prompt (`blocked`, a
  permission menu), nor when the focus is not confirmed in time; the text then stays on the
  clipboard. Enter is never sent, and `hc keys`, `hc send` and `terminal.search` stay banned. The
  panel's `stage()` is the only caller and ignores a second click while a paste is pending.
- Words and the switch: the buttons read "Paste 2 answers into pane t3", "Paste answer", "Paste into
  trunk" and "Paste confluence again" (`words.js` `stageLabels`), and the status line says what
  happened (`stagedWords`): "Answer for Ask 2 pasted into the prompt in pane t3, not sent: add a word
  of your own, such as “My answer to A2:”, then press Enter.", with its own wording for each case
  that pasted nothing (not live, no agent, waiting on its own prompt, focus not confirmed, clipboard
  changed, an error). The lead-in stays (Claude Code presents a paste as possibly not the person's
  words), and the person sends the prompt. `ui.pasteIntoPrompt` (`config.js`, `ledgr_config.py`;
  default `true`, no installer question) set to `false` brings back clipboard plus focus and the old
  labels ("Copy answers", "Copy answer", "Send to trunk", "Copy confluence again"). Go to anchor,
  Copy for prompt, `/btw` and Ask for a conclusion stay clipboard plus focus.
- Paste tests and the live probe: `test_nav.mjs` 233 checks (the focus confirmed at once, late,
  flickering or never; another terminal shown in the pane; the clipboard changed; a look that throws;
  every case that pastes nothing; over every call, no `hc`, no Enter or line break in any argument,
  `terminal.paste` only without arguments); `test_no_keystrokes.py` 313 (`terminal.paste` only in
  `stageIntoPrompt`, after its focus check, reached only from the panel's `stage`;
  `terminal.paste_image` banned); `test_store.mjs` the default and the words. `herdr-app check`
  passes. Live, on throwaway panes: `pane.focus` returned in 15 ms, the focus was confirmed at 24 ms,
  `terminal.paste` succeeded and `hc read` showed the probe once, not submitted; a raw-byte probe
  received exactly `ESC[200~ … \n … ESC[201~`, so a line break stays inside the bracketed paste. A
  paste joins a draft already in the prompt (known and accepted: the person still presses Enter).
- Tests: store 478 checks (69 new: blocking while working, the fold rule, closed by the agent,
  answered then settled; 20 for the paste default and words), nav 233, no keystrokes 313, mcp 76,
  hooks 127, installer 69.

### f099093: who owns the closing list, declare by tool, honest profiles

- `asks.handoff` (`ledgr` default, `both`, `prose`; installer: "Who owns the closing list the agent
  gives you?", `--asks-handoff`, answers key `asks_handoff`): in `ledgr` mode the agent keeps blocking
  and needed items out of its prose and ends with one line, `ledgr: N items for you, M blocking`;
  `prose` injects nothing; a change reaches running sessions at their next prompt. `instruct_block`
  stays the master switch.
- The block has a readable bullet form (`- blocking · decide · text · "quote" · options: a | b`); the
  JSON array still parses, a block mixing both is rejected, malformed bullets are dropped with reasons.
  `bin/lib/parse_block.py` also reads the block written as a `<ledgr-asks>` line closed by a
  `</ledgr-asks>` line (seen live from Haiku). The extractor's `asks` event carries `block_form`
  (bullets, json or mixed) and `pointer` (the reply's `ledgr: N items for you` line).
- An MCP server (`mods/ledgr/bin/mcp/`, `declare_asks`, `open_asks`, `parked_questions`) lets an agent
  declare without printing a block; the writer labels such asks "declared by the agent (tool)" and
  the Stop hook settles them (quotes checked against the whole turn, message uuid). The installer
  offers to register it (`claude mcp add --scope user`) with three allow entries; `--check` and
  `uninstall.sh` follow, and both answers files (`setup/answers.example.json`,
  `examples/personal-overlay/answers.json`) set `mcp: true`. `--check` also tallies how the last
  turns' asks arrived (block, tool, model, skipped, failed) from `ledgr-data/log/hook.log`.
- Sessions name their Claude profile: `claude · work` for a Claude Code started with
  `CLAUDE_CONFIG_DIR=~/.claude-work`, `claude` for `~/.claude`, in the header, the session menu, the
  capture box and the branch manifest; Branch and Resume use the recorded config folder.
- The session menu says how each agent's asks arrive from the effective `asks.handoff`, and the asks
  lane head's "agent working" tooltip names the mode. The chip's tooltip says when its asks were
  declared by tool.
- The offline suite (`bin/tests/run-all.sh`) runs the MCP server's test (`test_mcp.py`); the installer
  test covers the handoff question and the MCP step (with a fake `claude`).
- `preview.png` retaken in authoritative mode from a real throwaway session (`docs/preview-recipe.md`
  rewritten). The exported design conversation stays local and gitignored (`docs/history/`, not in the
  repo). Docs audited against the code and the live install (README status, MCP section and full
  configuration table; RECIPE disclosure; the design spec's Section 11). The earlier sections of this
  file are headed by their commit hash, and 447e30e got its section after the fact.

### 5170296: asks declared first, adapter contract, multi-config installer

- The agent-declared `ledgr-asks` block is the primary channel, the model extractor the fallback.
  `instruct_block` defaults on with a new, shorter instruction (blocking and needed items only, never
  suggestions or offers); a blocking ask the extractor found in a reply without a block puts the
  instruction into that session's next prompt once (`instruct_reinject`, default on).
- `mods/ledgr/bin/adapters/README.md` defines the adapter contract (identity, turn signal, instruction
  injection, turn text, optional fork and resume); `adapters/claude/adapter.json` is its manifest, and
  the session menu groups sessions by agent with "declares asks", "extractor only" or "no asks".
- The panel follows the focused pane across spaces and says "no ledgr session yet" for an agent pane
  the hooks have not reported, instead of keeping another session; pinning shows as a "pinned" pill.
- The owner's overlay uses the public `ledgr-pane`; `my-pane` is gone. `install.sh` retires a mod an
  earlier install deployed that the answers no longer want, and every JSON file it writes ends with a
  newline (a missing one in its own earlier write of `~/.claude/settings.json` is restored).
- `install.sh` hooks more than one Claude config: `~/.claude/settings.json` plus each other config
  folder it finds (`~/.claude-*`, `CLAUDE_CONFIG_DIR=` in `~/.local/bin` wrappers and shell start-up
  files) or is given (`--claude-settings` repeats; `claude_settings` in an answers file is a list),
  asked and consented per file; `--check` and `uninstall.sh` cover every file. Branch and Resume keep
  a session's `CLAUDE_CONFIG_DIR`; the session-name fallback reads that folder.
- The installer's offline test (`setup/tests/test_ledgr_setup.py`, scratch folders only). A first
  `preview.png` candidate (demo mode) and `docs/preview-recipe.md`.

### 447e30e: never send keystrokes

- Go to anchor no longer presses `ctrl+o /` in a Claude pane (`hc keys`): `ctrl+o` toggles Claude
  Code's transcript viewer, so the same keys could leave a pane in transcript mode. Every keystroke
  path (`hc keys`, `terminal.search`) is removed. Go to anchor opens the row's whole message with the
  passage marked, focuses the pane, copies a search slice, and says how to search by hand.
- Tests: `test_no_keystrokes.py` (no keystroke call anywhere in the mod source) and `test_nav.mjs`
  (copy and go-to produce only a clipboard write and `pane.focus`), both in `run-all.sh`. Disclosure
  updated.

### 8f79c84: packaging

- The `ledgr` mod installs on its own. A host view inside the mod (props `{view: "host"}`, a 96 px
  ledgr button beside the status bar, the tab bar, or floating) runs the writer, so no personal tab
  bar is needed and no engine copy either; `ledgr.toggle` shows and hides the panel. Writers elect
  one holder among hosts, take the role back from a panel fallback or a holder that stopped
  answering, and release it on close. `herdr-app check` no longer claims or pings.
- The pane-header chip moved to an optional mod, `ledgr-pane` (a clone of Herdr's `pane` 0.1.13).
- The owner's tab bar (`my-tabs`) and pane header (`my-pane`) moved to `examples/personal-overlay/`
  as an example integration; the installer deploys an overlay as one answer to the host and chip
  questions.
- Where the panel lives is configurable (`config.json` `ui.panel`), published to the chip and host.
- `install.sh` rewritten: preflight, questions with reasons and current values as defaults, `--yes`
  with an answers file, a flag per question, Keychain storage of the key through stdin, key-clash
  detection, layout patching that never edits a shipped layout (clone first), hook entries printed
  before they are written, `herdr-app check` and offline tests, a summary. `--check` is a doctor.
  `uninstall.sh` saves the current answers, restores the pre-ledgr files where only ledgr's entries
  differ, removes only ledgr's entries otherwise, keeps `ledgr-data/` unless asked, never touches the
  Keychain item.
- Hooks and tests find python3 (Homebrew, `/usr/local`, system, or `LEDGR_PYTHON`; 3.9+) and the data
  folder beside the mods folder they are installed in, instead of fixed paths.
- `RECIPE.md` moved to the repo root in the manual's six-part order with a disclosure; README,
  LICENSE (MIT), this changelog, `keys.json` at the root, layout snippets in `setup/`; build notes
  moved to `docs/build-notes/`; demo and test fixtures made generic.

### 9d0cda7: ask severity and threshold, user-owned fold, animations, polish

- Every ask has one level (blocking, needed, optional) with a decision order and a politeness rule in
  the extraction prompt; status lines are never asks. A threshold menu on the lane head writes
  `extract.threshold`; asks below it fold and do not count; blocking asks sort first and give the
  chip its own state.
- The asks lane's fold is the person's alone (`ui.foldAsksWhileWorking` restores the old rule).
- Motion only on state changes (row enter and leave, answered glow, chip pulse); `ui.animations`.
- Names in words (Ask 9, Question 1, pane t3), Resume session when a terminal is gone, the whole
  message at full height, a smaller action row (Done, Defer menu, overflow menu); new extraction
  fixtures for mixed levels, polite blockers, closers, verification and pure status.

### d71249f: panel layout fixes; per-item Copy answer

- Ask text no longer cut at a 34 px cap; meta on its own line, text and options wrap at full width;
  one indent constant and looser spacing; preview boxes scroll.
- Demo cases for a 600-character ask, a 120-character token, a long URL and a long option.
- Copy answer per ask, with the same marker and landing detection as Copy answers.

### f7b6d47: research, design, and phases 1 to 3

- Phase 1: identity map through Claude Code hooks, ⌘J park, the two-lane panel, the pane-header chip,
  Haiku extraction of the agent's asks at Stop.
- Phase 2: Branch a parked question into a forked session with lineage, a context manifest, a depth
  cap, and placement beside the trunk.
- Phase 3: the Conclude editor, the clipboard-staged confluence detected by the UserPromptSubmit hook,
  `decisions.md`, Close branch, the answer sheet.
- The deep-research report and notes, the build spec with its deviations log, an outside critique.
