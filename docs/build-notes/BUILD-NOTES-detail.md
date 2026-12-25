# ledgr list and detail dialog: build notes (2026-11-10)

The panel is a scan list: one line per ask, question, pin or branch. A click on a row, or Enter on
the cursor row, opens a centered detail dialog that shows the item whole, its text, quote and message
selectable, with every action the expanded row had. Esc or a click outside closes it, and the list
keeps its place. Herdr 0.1.13, hc 0.1.18, Claude Code 2.1.311. Spec: `docs/design/Detail.md`, the
contract; Section 11 of `docs/design/Herdr ledger mod design.md` points to it and lists where the
build departs. Earlier notes: `BUILD-NOTES-mod.md` (the panel as first built), `BUILD-NOTES-pins.md`
(the PINS lane, whose open row now lives in the dialog), `BUILD-NOTES-phase2.md`,
`BUILD-NOTES-phase3.md` (the confirmation and the Conclude editor, now in the dialog).

Jesse, 2026-11-10: "when trying to view the side bar entries, I can't interact with the text. what if
the sidebar was a bit more simplified list and clicking on an item opened a larger central modal". He
approved the spec's shape the same day.

The cause: a row's text was a plain `div`, which Herdr cannot select, inside the row head whose
`on_click` folded the row (panel.js:2103-2104 before this change), so a drag meant for the text folded
it. Herdr selects text only in a markdown `TextView` with `.selectable(true)` or in a read-only
Editor. `mod.json` declares one overlay (the capture box), so the dialog opens with `openOverlay` and
props; a `kind: "dialog"` overlay is centered, dims the window, takes the keyboard, and closes on Esc
or a click outside. The shipped Linear mod is the nearest pattern (a list, a detail screen with
`TextView.markdown(...).selectable(true)`, Esc back).

Status on 2026-11-10: built by three builders to the spec's ownership table (A: the list and the
Reader; B: the dialog; C: staging and the checks), after Probe P1 (section 8), integrated,
uncommitted. The offline suites pass (section 10) and `herdr-app check` passes. `panel.js` went from
2,454 to 1,592 lines. The manual live check (section 11, spec 6.5) is not done: nothing that needs
real keys, a real pane or a real selection has been tried. `preview.png` and the recipe's look at the
panel predate this change and need a retake (`docs/preview-recipe.md`), not done.

## 1. Files

Line numbers as read on 2026-11-10. None of the new files is an engine file: `ENGINE_FILES`
(`writer.js`) is unchanged and no engine file imports them, so the overlay's `my-tabs` copy is
untouched.

- `mods/ledgr/reader.js` (new, A, 350 lines): `class Reader` (:28), what every reading copy shares,
  moved out of `panel.js` nearly verbatim. `PIN_ACTS` (:26). Reading :51-147, acts :153-223, the one
  staging door `stage` (:231), `copyAnswers` (:235), `copyAnswer` (:242), `stageAnswers` (:245),
  Herdr lookups :260-349. Section 2.
- `mods/ledgr/listing.js` (new, A, pure, 190 lines): `BR_WORD` (:11), `BR_TONE` (:15), `firstLine`
  (:23), `glyphOf` (:31), `rowKind` (:41), `entryKey` (:47), `stateOf` (:59), `rowModel` (:120),
  `moveCursor` (:167), `keepPlace` (:181). Imports `store.js` predicates and `words.js` only; the
  dialog's sub-rows draw the same model.
- `mods/ledgr/panel.js` (A): `class Panel extends Reader` (:98). The list's constants `LIST_KEYS`
  (:90), `NAV_KEYS` (:91), `PANEL_IGNORES` (:94), `DEMO_DETAIL_HANDLE` (:96); the keyboard fields
  (:138-155); `command` (:245; the new and re-routed commands :258-345), `resolveHandle` (:426),
  `render` (:620), `put` (:675), `isCur` (:681), `focusList` (:683), `reveal` (:686), `settleCursor`
  (:694), `onKey` (:710), `listKey` (:721), `focusFirst` (:731), `searchSubmit` (:739), `detailOn`
  (:745), `openDetail` (:751), `closeDetail` (:764), `noteDetail` (:779), `rowEntry` (:808),
  `listRow` (:822), `quickBtn` (:875), `hoverRow` (:884), `runThen` (:1195), `body` (:1424). It keeps
  the writer fallback, the header, session menu, spaces, Clear N, the lane heads and folds, the PINS
  search and selection, motion, and drops every expanded-row renderer and its state (`expanded`,
  `whole`, `inputs`, `confirm`, `conclude`, `closeAsk`, `brOpen`, `preOpen`, `brMsg`, `gitOk`,
  `pinOpen`, `pinWhole`, `pinNote`, `pinDel`).
- `mods/ledgr/detail.js` (new, B, 1,151 lines): `class Detail extends Reader` (:54). Lifecycle:
  `constructor` (:55), `start` (:99), `buildDemo` (:110), `resolve` (:126), `prepare` (:136),
  `makeAnswer` (:145), `track` (:159), `writeOpen` (:166), `isCurrent` (:174), `applyOpen` (:180),
  `runOpenAction` (:195), `focusFirst` (:219), `close` (:231), `closeTo` (:237), `release` (:245),
  `draftsOut` (:258). `command` (:265), `isMine` (:323), `panelBranch` (:332), `tabField` (:343),
  `retarget` (:356). Acts: `postAndClose` (:371), `actClose` (:401), `setDraft` (:407). Staging and
  copies: `afterStage` (:416), `askPinsHere` (:426), `sendToTrunk` (:439), `copyConfluence` (:456),
  `copyPinsMessage` (:465), `copyPin` (:475), `copyText` (:482), `stageQuestion` (:492), `goTo`
  (:503), `goToPin` (:511), `askAbout` (:521). Branches and the confluence, moved from `panel.js`:
  `openConfirm` (:530) to `pumpBranch` (:683), with `readKept`, `saveKept`, `forgetConclude`
  (:652-662). Pins: `pinsFor` (:704), `openPinsBox` (:712), `editPinNote` (:725), `archivePin` (:736),
  `deletePin` (:742). Drawing: `render` (:756), `header` (:820), `itemParts` (:869), `aboutLines`
  (:910), `resultLines` (:930), `pinParts` (:954), `messageParts` (:991), `footer` (:1031),
  `itemActions` (:1052), `pinActions` (:1107).
- `mods/ledgr/views.js` (new, B, 371 lines): the renderers moved out of `panel.js`, each taking the
  dialog as `host`: `ICON`, `IND`, `TEXT_SCROLLABLE` (:27), `tone`, `btn`, `pill`, `badge`, `glyph`,
  `chip` (:58), `menuButton` (:69), `readable` (:103), `section` (:114), `lines`, `messageBlocks`
  (:131), `manifestView` (:146), `optionChips` (:155), `answerBox` (:168), `confirmBox` (:181),
  `confluenceView` (:211), `concludeBox` (:230), `rowCtx` (:266), `subRow` (:271), `branchBody`
  (:290), `branchActions` (:331), `pinNoteBox` (:358), `keyHints` (:367).
- `mods/ledgr/detailing.js` (new, B, pure, imports nothing, 195 lines): `DETAIL` (:10), `KINDS`,
  `VIEW_STATES`, `ACTION_STATES`, `OPEN_STATES` (:11-18), `KEEP_KEY` (:21), `detailProps` (:31),
  `detailSpec` (:45), `twoColumns`, `leftWidth` (:52-53), `kindOf` (:57), `locate` and
  `passageParts` (:72, :88, moved from `panel.js`), `MD_SYNTAX` (:114), `mdVerbatim` (:122),
  `hardBreaks` (:131), `STAGE_CLOSES` and `closesAfterStage` (:152-153), `focusAfter` (:162),
  `mergeClosed` (:170), `keptConclude` (:177), `keepConclude` (:188).
- `mods/ledgr/nav.js` (C): `stageMessage` (:158), the one caller of `stageIntoPrompt` (:122); imports
  `stagedWords` from `words.js`.
- `mods/ledgr/main.js` (B): the detail view routed before `isCapture` (:76), which takes any overlay
  without a `view`; `close` awaits `release` (:93); the header lists the view and the commands.
- `mods/ledgr/words.js` (B): `stageLabels(paste).quick` ("Paste" / "Copy", :74), `DETAIL_GONE` (:171),
  `messageGone` (:174), `PIN_MESSAGE_GONE` (:175), `copiedWords` (:179), `detailHints` (:183),
  `pinUseLines` (:196). Nothing existing changed.
- `mods/ledgr/fixtures.js` (B): an archived Pin 3 of the demo session (:163, `nextHandle.P` 4, :181),
  a pin of a forgotten session (`SIDF`, :29, :165), `DEMO_DETAIL` "A15" (:219).
- Tests: `bin/tests/test_list.mjs` (new, A), `test_detail.mjs` (new, B), `test-detail.sh` (new, C,
  runs both), `run-all.sh` (one line), `test_nav.mjs` and `test-nav.sh` (C), `test_no_keystrokes.py`
  (C, rewritten around the 11 rules), `test_compose.mjs` (one check now reads `askPinsHere` in
  `detail.js`).

`mod.json`, `keys.json`, the installer's `MOD_KEYS`, the store, the writer, the hooks and every spool
event are unchanged: the dialog posts exactly what the panel posted.

## 2. The Reader

`class Panel extends Reader` and `class Detail extends Reader`. A Reader reads `store.json` and
follows it, posts spool events, keeps drafts, stages, and asks Herdr about sessions; it never pings,
never claims `ledgr.writer` and runs no Writer (the panel adds its fallback writer on top).

| Member | Does |
|---|---|
| `constructor(cx, {demo})` | `cfg`, `demo`, `demoStore`, `live`, `liveText`, `localActs`, `drafts`, `passages`, `txCheck`, `pasting`, `flash`, `rev`, `revAt`, `rcx`, `inApp`, `unwritten` (evId to `{type, payload}`) |
| `async startReading(cx)` | `liveHome()` guard: false under `herdr-app check` (nothing read, nothing shared); else `inApp`, `loadConfig`, `reload`, `watchStore`, true |
| `fallback()`, `viewStore()` | false; the demo store, else `live`. The panel overrides both for its fallback writer |
| `reload()`, `bump()`, `overlayLocal()` | read `store.json` when it changed; apply this copy's acts and drafts not yet in it |
| `watchStore(cx)` | one `watchFolder` on `ledgr-data` per copy; a config change calls `this.onConfig?.(cx)` |
| `tickRead(cx)` | the 60 s backstop: one reload |
| `post(type, payload, local, cx, after)` | a spool event, shown at once (`overlayLocal`), kept in `unwritten` until its write resolves; `after(ok, cx)`, when given, runs in the same task once the write resolved or failed |
| `act`, `typeDraft` | an item's act; a typed answer, shown at once, posted 800 ms after the last change |
| `async flushPending()` | posts every draft still inside its 800 ms and writes again every event in `unwritten` (the same id: the store drops a second copy), awaiting each |
| `answerOf`, `pasteOn`, `demoHow` | the ask's answer (its draft); `ui.pasteIntoPrompt !== false`; the demo's words |
| `stage(msg, terminal, cx, w)` | the one staging door: `stageMessage(this, msg, terminal, cx, {...w, paste: this.pasteOn(), say})`; `say` sets the flash and, once the result is known, runs `this.afterStage?.(r, text, terminal, cx)`; a staging that went ahead is kept in `staged` (`{terminal, what, where, lead}`), and `pastePending()` says whether its paste still waits |
| `copyAnswers`, `copyAnswer`, `stageAnswers` | the turn's answer sheet, one ask's sheet; each stages through `this.stage(msg, s.terminal, cx, …)` |
| `trunkWord`, `parentLive`, `branchable`, `branchLive`, `canConclude`, `terminalGone`, `transcriptOk`, `loadPassage`, `pinAct`, `resume` | Herdr lookups and the remaining shared acts; `transcriptOk` uses the cx of the copy's last render (`this.rcx`) |

## 3. The list

### 3.1 The row

`listing.js` `rowModel(kind, x, ctx)` (`ctx = {threshold, now, here, store, branchLive}`) returns
`{key, kind, id, sessionId, handle, pill, text, state, glyph, quick, tip}`; `panel.js` `listRow` draws
it as one `h_flex`, `h(26)`, `px(6)`, `gap(6)`, `rounded(6)`, no wrap. In order: a pin's checkbox; the
glyph column (12 px: the status glyph, or the `pin`, `git-branch` or spinning `spinner` icon named in
`glyph[2]`); the handle in words (11.5, semibold, `muted`: "Ask 5", "Question 3", "Pin 4", "branch of
Question 3"); one pill (10 px on its tone at `22`); the text's first line (`firstLine`, 160
characters, `truncate`; dim when closed or a branch, `muted` for a suggestion, struck through when
dismissed; at least `ROW.textMinW`, 48 px); the state word (10.5, its tone, capped at
`ROW.stateMaxW`, 104 px, and truncated first, so a row fits at 280 px; a branch that did not start
says "did not start", the dialog keeping the toast hint), left out when Paste is shown; the quick
actions. Element ids stay `row-<id>`, `pin-<id>`, `br-<id>`; a child question drawn a second time
(under its ask and in its lane) gets `-dup` and is no entry. The tooltip: the text's first 300 characters, then the
quote's first 120 in quotes; a pin adds its note.

| Kind | Pill | Text |
|---|---|---|
| ask | `blocking` (`blocked`); a suggestion: its level (`dim`); else its kind (`dim`) | the first line |
| question | "2 pins" (`accent`); `bookmark` (`dim`); `/btw` (`muted`); else none | the first line; a bookmark: its quote's first line in quotes |
| pin | none | the passage's first line |
| branch | its hc name, `br-q3-7c1e` (`dim`) | its question's first line |

State words (`stateOf`, first match wins) are exactly the table of spec 1.3: for an ask answered by
you, closed by agent, resolved by branch, done, cleared, not needed, deferred, answered, below
threshold, answer ready, raised again, open; for a question resolved by branch, done, cleared, not
needed, deferred, rejoining, answered, branch working / needs you / idle / concluded, sent at turn N,
anchoring, parked; for a pin archived, answered, sent, used, unverified, else its age; for a branch
its live word (`BR_WORD`).

Quick actions (`quick`), small bordered buttons (`h(18)`) that stop the click's propagation:

| Action | Shown | Does |
|---|---|---|
| Done | an ask or question not closed, on the hovered row and the cursor row only | `act(id, "resolve")` |
| Paste (Copy with `ui.pasteIntoPrompt` off) | an open ask (not answered, deferred or closed: the store keeps the draft after the answer lands) not below the threshold whose answer is typed or picked; it stands for the state word | `copyAnswer`: the one-ask sheet through `Reader.stage` |
| Promote | an ask below the threshold, not closed, always | `act(id, "promote")` |

The row whose dialog is open (`shared("ledgr.detail").open`) is drawn `raised`; the cursor row,
while the list holds the keyboard, `selected` with a 2 px `accent` left edge.

### 3.2 The keyboard

- `this.keys = cx.focus_handle()` (:143); the root `v_flex().id("ledgr")` has
  `.track_focus(this.keys).on_key_down(…)`; `ledgr-list` has `.track_scroll(this.listScroll)`.
- A click on a row, a lane head or a fold line calls `focusList()` first; a row's click also moves
  the cursor to it and opens its dialog.
- Entries are recorded while `body()` builds the list (`put(out, el, key, enter, space)`): every line a
  click acts on, in drawing order, with its index among the direct children of `ledgr-list`. Keys:
  `lane:pins`, `lane:mine`, `lane:asks`, `pin:<id>`, `more:pins`, `arch:pins`, `pgroup:<sid>`,
  `item:<id>`, `branch:<id>`, `group:<turn>`, `sheet:<turn>`, `sug:<…>`, `err:<turn>`. The selection
  bar, the search box, Clear, the threshold menu and the footer are not entries.
- Keys, matched on `e.keystroke`: ↑ ↓ (one), PageUp / PageDown (eight), Home / End, Enter (what the
  entry's click does: a row opens its dialog, a head or fold line toggles, the sheet line stages the
  sheet, Retry retries), Space (a pin row: its checkbox), Esc (clears the cursor). ↑ ↓ and PageUp /
  PageDown also come up from the pins search box; the others act only when `this.keys.is_focused()`,
  so a space typed in the box never checks a pin. An open menu keeps its own keys. Enter in the search
  box opens the cursor's pin, else the first result. Tab, Shift-Tab, ⌘Enter and ⌘S are `mod:ledgr`
  commands and never reach `on_key_down`.
- The cursor is an entry key in memory, reset when the shown session changes. `moveCursor` moves it;
  `reveal` calls `listScroll.scroll_to_item(index)`, which scrolls only as much as needed.
  `settleCursor` runs after each build: a cursor a closed dialog asked for (when listed), then
  `keepPlace`, so a row that left (Done, a store change) hands the cursor to the entry after it.
- `ledgr.focus-list`, bound to no key: the list takes the keyboard, the cursor on its first row.
  `mod.json` has no `"focusable": true`: one `mod.json` serves every copy, so the host block would
  become a pane stop with nothing for the keyboard to do.
- For scripted looks: `cursor:<handle>` (the list takes the keyboard, the cursor on that row) and
  `list-key:<up|down|pageup|pagedown|home|end|enter|space|escape>`.

### 3.3 Opening and the panel's commands

`openDetail(kind, id, sid, o, cx)` (:751) closes the open dialog first (`closeDetail`: this copy's
and the one `ledgr.detail` names; their closed records then move nothing), then
`this.detailId = openOverlay(detailSpec({session: sid, kind, id, open: o.open ?? null, sel,
opener: this.panelId, demo: this.demo}))`, moves the cursor to that row and clears the flash. `sel`
is the panel's pin selection when that pin is in it. A pin opens in the shown session (`rowEntry`
:811, `listRow` :858), from the lane or from search, so a question built from it parks there.
Callers: a row's click, Enter, `open:<handle>`, `demo-detail[:<handle>]`, `runThen` (after the box
parked a question with pins: the question's dialog, or its Branch confirmation), and the re-routed
commands: `branch` (the newest open parked question, `open: "confirm"`), `go:`, `whole:`, `menu:`,
`ask-here:` (that state), `conclude`, `ask-conclusion`, `copy-confluence`, `close-branch` (the
newest fitting branch of the shown session, in state "conclude", "ask-conclusion", "again",
"close"). When the dialog is already open on that item (`detailOn`), the panel leaves the command to
it; `pick:` and `copy-answer:` do the same, else the panel posts the draft or stages the answer
itself. `expand-all` and `expand-branches` now say "Rows open in the detail dialog:
ledgr.open:<handle>"; `collapse-all` closes the open dialog and clears the cursor. `PANEL_IGNORES`
(:94) and every `detail:` and `conclude-edit:` command are the box's or the dialog's.

## 4. The dialog

### 4.1 Props, routing, lifecycle

`main.js` routes `view: "detail"` to `Detail` before `isCapture`. Props, checked by `detailProps(p,
LIMITS.pinsPerQuestion)`: `{view: "detail", session, kind, id, open, sel, opener, demo}` plus
Herdr's `overlay`; a bad view, kind or id renders "Nothing to show (<why>)" with Close; an unknown
`open` is dropped; `sel` keeps `pn_` ids, each once, at most 12; `demo` only when `true`. `kind` is a
hint: the record decides (`pn_` a pin, `br_` a branch, else an ask or a question by its
`direction`). `detailSpec` returns `{mod: "ledgr", kind: "dialog", width: 0.6, height: 0.75, props}`,
never a layout.

1. The constructor checks the props, makes the focus handles and the two `ScrollHandle`s, starts
   the 60 s `tickRead`, and spawns `start`. The demo builds its own store from `demoData()` at once,
   with the branches' manifests and preambles as the writer computes them.
2. `start`: `startReading`; when `inApp`, `writeOpen` (the open record); `prepare` (the answer
   `InputState`, the anchor turn's text); `applyOpen`; `focusFirst` (an open ask's answer, the note,
   the Conclude text, else the dialog; now and again after 400 ms unless a field has it).
3. It never pings, never claims `ledgr.writer`, runs no Writer, and writes no shared key but
   `ledgr.detail`, and that only behind `liveHome()`.
4. `close()` is `closeOverlay(this.overlay)`; `closeTo(terminal)` closes with the keyboard left in
   that pane.
5. `release()` (from `View.close`: Esc, a click outside, a closing act, a staging): writes the closed
   record first with `mergeClosed` (the open record cleared only when it names this overlay), then
   awaits `flushPending()`. `View.close` awaits `release`, since Herdr cancels the copy's tasks once
   `close()` resolves.

The record gone (session forgotten, pin deleted, item archived away): `DETAIL_GONE` and Close only;
"Reading the ledger…" until the first read.

### 4.2 Layout

Root `v_flex().id("ledgr-detail")`, `track_focus`, `on_key_down` (Esc), `on_size_change` (the width),
`popover` background, 12.5 px. Header `dt-head`, 44 px: glyph, the handle in words (13, semibold), the
pill, the facts (`decide · turn 17 · declared by the agent`; a pin's anchor words; a branch's
depth), the state word, the session (agent pill, name, pane; a forgotten pin's `source` and
"forgotten"), a `demo` pill, "Esc". Body: from 760 px wide two columns, `dt-left` at 46 % of the
width and `dt-msg` (`border_l`), each `overflow_y_scrollbar` with its own `ScrollHandle`; narrower,
one column with the message blocks last. Footer `dt-foot`: the status line, the actions (`flex_wrap`),
the key hints (`detailHints`: Esc close; Tab next field when there is a field; Enter "paste the turn's
answers" in the answer, "save the note" in the note). While a closing act is written or a paste is
pending, the body and the actions are dimmed to 0.55.

### 4.3 Readable text

`views.js` `readable(t, id, text, {mode})`: `TextView.markdown(id, md).selectable(true)`, not
scrollable (`TEXT_SCROLLABLE` false, :27: the columns scroll, spec 2.2). Mode "verbatim" (`mdVerbatim`: every ASCII punctuation
character markdown reads as syntax backslash-escaped, line breaks as hard breaks, leading spaces as
no-break spaces) for the person's and pinned text: a question's text and quote, a pin's passage and
note, an answer, `it.note`, the Conclude text. Markdown as written (`hardBreaks`: single line breaks
kept, fences untouched) for an ask's text and quote, the message, a branch's last message and its
preamble. Ids are stable per item and block (`dt-text-<id>`, `dt-quote-<id>`, `dt-pin-<id>`,
`dt-msg-b-<id>`, `dt-msg-h-<id>`, `dt-msg-a-<id>`), so a selection survives a re-render. The message
is three blocks, before (`muted`), the passage (2 px `accent` edge on an `accent` tint) and after,
from `passageParts`; the passage block is scrolled into view once per message view. A selection
cannot run across blocks, so the message head has around / whole and Copy, and TEXT, QUOTE and
PASSAGE have Copy (`copyText`, `copiedWords`: "The passage copied (412 characters); nothing was
pasted.").

### 4.4 Sections

| Kind | Left column | Right column |
|---|---|---|
| ask | TEXT, QUOTE, OPTIONS (a decide), ANSWER (`answerBox`: Answer…, Paste answer, the Enter hint), RESULT (the answer, who closed it, raised again with the earlier ask as a sub-row, the note, deferred), QUESTIONS ABOUT IT (sub-rows), the foot line | THE MESSAGE · turn N, the quote marked |
| question | TEXT, QUOTE (BOOKMARKED PASSAGE for a bookmark), ABOUT (parked at, anchoring, interrupted, re-anchored, sent, /btw; the ask it is about as a sub-row), PINS (N) and BRANCHES (sub-rows), the Branch confirmation, RESULT, the foot line | as for an ask |
| pin | PASSAGE (badges unverified, clipped, archived), NOTE (or the note editor), ANCHOR, USED IN (`pinUseLines`, newest first, each line with a question opens it), the foot line | ITS MESSAGE · turn N, the passage marked; else `PIN_MESSAGE_GONE` |
| branch | `branchBody`: status and facts, errors, QUESTION (a sub-row), MANIFEST, ASKED IN THIS BRANCH, the confluence, CONCLUSION, the Conclude editor, PREAMBLE; the foot line | THE BRANCH'S LAST MESSAGE · its turn N (its newest finished turn), its `ledgr-conclusion` block marked; before its first turn ends, "The branch has not finished a turn yet" (`BRANCH_NO_TURN`) |

A sub-row (`subRow`) is one line from `rowModel`; its click retargets the dialog in place.

### 4.5 Actions and what they post

| Action | Kind | Posts or stages | Then |
|---|---|---|---|
| Done, Not needed, Defer ▾ (Tomorrow, In a week, Next session) | ask, question | `act` resolve / dismiss / defer, through `postAndClose` | closes once written, keyboard to the list |
| Reopen, Call off the confluence, Promote | any closed or deferred; `rejoin_pending`; a suggestion | `act` reopen / promote | stays |
| An option, typing an answer | ask | `act` draft (800 ms after the last change) | stays |
| Paste answer; Enter in the answer | ask | the one-ask sheet; the turn's sheet (`Reader.stage`) | closes once the paste is decided |
| Ask about this | ask | the capture box (`openOverlay`, 600 × 320), then the close | closes, keyboard to the box |
| Copy for prompt, Stage /btw | question without pins | `stageText` (clipboard, pane focused); /btw also `act` btw | closes, keyboard in the pane |
| Copy for prompt | question with pins | clipboard only (`copyPinsMessage`) | stays |
| Ask here | question with pins | the pins message (`askPinsHere`, `Reader.stage`) | closes once decided |
| Go to anchor | ask, question, pin | `goToAnchor`: a search slice, pane focused; the message switches to whole | closes, keyboard in the pane |
| Resume session… | terminal gone | `resume` | stays |
| Branch…, Branch again…, Launch | question | nothing; then `branch` | stays (the branch shows launching) |
| Paste confluence again | `rejoin_pending` question, concluded branch | the confluence (`Reader.stage`) | closes once decided |
| Conclude…, Edit conclusion…, Paste into trunk | branch | nothing; then `conclude` posted, then the confluence staged (posted first: a staging may close the dialog at once) | Paste into trunk closes once decided |
| Ask for a conclusion, Focus the branch | branch | clipboard, branch pane focused (or `terminal.peek`) | closes, keyboard in the pane (a peek: none) |
| Close branch (two clicks) | branch | `close_branch` | stays |
| Ask here…, Branch… | pin | the capture box in pins mode (600 × 340), parking in the panel's session | closes, keyboard to the box |
| Note, Edit note | pin | `pin_note` on Enter | stays |
| Copy | pin | clipboard only (`copyPin`) | stays |
| Archive; Delete (two clicks, archived only) | pin | `pin_archive`; `pin_delete`, through `postAndClose` | closes, keyboard to the list |
| Restore | pin | `pin_restore` | stays |

`postAndClose(type, payload, local, cx)` posts through `Reader.post` (in `unwritten`, so an Esc during
the write cannot lose it) and closes from its `after` once written; a failed write keeps the dialog
open with the error in the status line. The demo applies the act to its own
store and closes at once.

### 4.6 Open states, retarget, keys

- `open` (applied once the record is found; opened before `store.json` has it, the state waits and
  render prepares the record's fields, message and state when a reload brings it): "confirm", "conclude", "note", "whole", "answer", "defer",
  "more" show something; "go", "ask-here", "ask-conclusion", "again", "close" act once in
  `cx.timer.after(0, …)` (scripted commands only; "close" arms Close branch, the next
  `close-branch` ends it).
- `retarget(kind, id, session, cx)`: a sub-row, a usage line, a branch's question. The per-item state
  (inputs, confirmation, Conclude, menus, whole) is reset, the open record rewritten, the overlay
  kept; `release` reports the last target.
- Commands: the dialog acts only when `ledgr.detail`'s open record names it (`isCurrent`), except Tab
  and Shift-Tab (`mod:ledgr` `ledgr.tab` / `ledgr.backtab`), which it takes only while it or one of its
  own fields holds the keyboard, so a Tab in a capture box opened on top is never taken. Its own:
  `detail:close`, `detail:done`, `detail:whole`, `detail:pick:<n>`, `detail:answer:<text>`,
  `launch-branch`, `branch-split`, `branch-agent`, `send-to-trunk`, `conclude-edit:<text>`; and, when
  open on that item, the panel's `pick:`, `copy-answer:`, `go:`, `whole:`, `menu:`, `ask-here:`,
  `conclude`, `ask-conclusion`, `copy-confluence`, `close-branch` (`isMine`: a branch named by its hc
  name or id, as `resolveHandle` names it). It ignores `btw`, `pin`, `submit`
  and `escape` (the box's).
- Esc: the root's `on_key_down` records `closedBy = "esc"` (unless set) and closes; Herdr closes the
  dialog on Esc in any case. A click outside sets nothing, so its record says focus null.
- Nothing typed is lost to Esc or a click outside: drafts are posted by `flushPending`; the Conclude
  text is kept in this copy's `localStorage` under `detail.conclude` (`{[branchId]: {text, at}}`) on
  every change and offered back by `openConclude` while under a day old and newer than the posted
  conclusion, cleared once Paste into trunk stages it or Cancel drops it. A pin note being edited is
  discarded, as Esc discards it.

## 5. `shared("ledgr.detail")`

`{open: {overlay, opener, session, kind, id, at} | null, closed: {overlay, opener, session, kind, id,
at, flash, focus, terminal, drafts} | null}`. The dialog writes `open` at start and on retarget,
`closed` in `release`; `focus` comes from `focusAfter(closedBy)`: "list" after Esc or a closing act,
"pane" after a staging or a pane focus (with its `terminal`), and after any close while a paste still
waits (the staged terminal; the flash says the message is on the clipboard, `pasteCutWords`), null
after a click outside, a peek or the capture box. `drafts` is `{[itemId]: text}`, the answers typed in the dialog.

The panel reads it in `render` (`noteDetail`, :779): the open record marks the raised row. A closed
record newer than the last handled brings its drafts to the rows (from any dialog, so Paste on the
row works at once); for a dialog this copy opened and did not replace, its flash goes to the status
line and the cursor to its row; for the dialog this copy has open, the keyboard: "list" focuses the
list after 30 ms and again at 300 ms if it does not have it (Herdr hands the keyboard to the focused
terminal after a close), "pane" runs `pane.focus` on that terminal after 30 ms when it is live, null
leaves it where the person put it.

## 6. Staging: one door, eleven rules

The chain: nav.js `stageIntoPrompt` (:122) is called only by nav.js `stageMessage` (:158), which only
`Reader.stage` (reader.js:231) calls; the staging methods call `this.stage(`. Neither `panel.js` nor
`detail.js` defines `stage`, and copy methods never stage. `stageMessage(gate, msg, terminal, cx, w)`
keeps one paste at a time per copy (`gate.pasting`, `PASTE.waitMs + 400`; a second call says "Still
pasting into …" and stages nothing), and says what happened through `w.say(text, r, cx)`: once with
the result when it is known at once (off, gone, plain, blocked), else twice ("copied; pasting it…"
with `r` null, then the result from the task), the gate cleared before the result is said.

The dialog stages while open, because closing cancels its tasks: `afterStage(r, text, terminal, cx)`
closes it through `this.close()` when `closesAfterStage(r)` says so (pasted, or on the clipboard with
the pane focused: off, focus, plain, blocked), keyboard in the pane; on gone, clipboard or error it
stays open with the status line saying what to do.

`bin/tests/test_no_keystrokes.py` enforces it, every check run and every failure printed:

1. The forbidden patterns everywhere (`hc keys`, `hc send`, the find bar, Enter or key names handed to
   any `run`); `terminal.paste` only in nav.js, once, with no arguments, inside `stageIntoPrompt`,
   after `focusedOn(terminal)` and the settled-focus and clipboard checks.
2. `stageIntoPrompt(` in no file but nav.js; there exactly twice: its definition and one call, inside
   `stageMessage`.
3. `stageMessage(` outside nav.js only in reader.js, once, inside `stage`, whose body holds
   `paste: this.pasteOn()`; reader.js `pasteOn` holds `pasteIntoPrompt !== false`.
4. No `stage(` method in `panel.js` or `detail.js`.
5. The staging methods stage through `this.stage(` with their target: reader.js `stageAnswers`
   (`s.terminal`); detail.js `askPinsHere` (`s.terminal`), `sendToTrunk` (`ts.terminal`),
   `copyConfluence` (`ts?.terminal`).
6. detail.js `copyPin`, `copyPinsMessage`, `copyText` write the clipboard and call none of `stage(`,
   `stageMessage(`, `stageIntoPrompt(`, `stageText(`, `stageQuestion(`, `run(`, `hc(`, `exec(`,
   `openOverlay(`; `copyPinsMessage` holds `write_to_clipboard(promptText(pinsMessage(`.
7. None of reader.js `stage`, `stageAnswers`, `copyAnswers`, `copyAnswer` and detail.js `askPinsHere`,
   `sendToTrunk`, `copyConfluence`, `copyPin`, `copyPinsMessage`, `copyText` calls `hc(`, `run(`,
   `exec(`, `openOverlay(`, `goTo` or `spawn(`.
8. One "Stage /btw", in detail.js, for a question without pins; with pins, Copy for prompt is
   `copyPinsMessage`.
9. detail.js `goTo` and `goToPin` go through `goToAnchor(` and call no `hc(`, `run(`, `exec(`.
10. `panel.js` calls none of `stageIntoPrompt(`, `stageMessage(`, `stageText(`, `goToAnchor(`.
11. detail.js `afterStage` decides with `closesAfterStage(` and closes only through `this.close(`.

## 7. Engine and imports

`listing.js` and `detailing.js` are pure (no `herdr`, no gpui; `detailing.js` imports nothing), so
both load in Node. `reader.js` imports nav, config, store, spool, fixtures, branch, confluence and
words; `views.js` imports listing, detailing, branch, confluence, words and the store's `isClosed`.
No engine file imports any of the five new modules, `words.js` or `nav.js`.

## 8. Probe P1 (2026-11-10, before the builders started)

Method, as spec 6.4 planned it: a throwaway scratch mod under `~/.config/herdr-app/mods/` (not in
the repo, removed afterwards) whose `mod.json` declared a `kind: "dialog"` overlay at 0.6 × 0.75,
with a view of a selectable TextView, a button and a log, and cat-like throwaway panes as targets.
The button writes the clipboard, runs `pane.focus`, looks at `focused()` every 50 ms, runs
`terminal.paste` after two looks on the target, and closes the overlay from the dialog's own task.

Results: the dialog stayed open through `pane.focus`; `terminal.paste` landed in the target pane while
the dialog was open (1 ms, no CR or LF: nothing submitted); `closeOverlay` from the dialog's task
works; closing cancels the dialog's pending tasks as soon as `close()` resolves, so work after a close
survives only while `close()` awaits (at most 250 ms); after a close the keyboard goes to the focused
terminal. So spec 3.1 stands (no F1 fallback): the dialog stages while open and closes once the
paste is decided; `View.close` awaits `release`; closing acts write first and close after; and the
panel takes the keyboard back itself (30 ms and 300 ms). Whether the root's `on_key_down` sees Esc
before Herdr closes the dialog, and drag-select plus ⌘C inside a dialog, are left to the live check.

## 9. Where the build departs from Detail.md (the code wins)

| Topic | Built | Spec |
|---|---|---|
| Quick actions | Promote is a third quick action, shown on every below-threshold ask row not closed (`listing.js` :119, :151; `panel.js` :840); Paste is not offered on a suggestion, nor on an answered or deferred ask | 1.4 had Done and Paste only (open question 2 recommended two), Paste on any ask not closed |
| Row glyph | `rowModel().glyph` is `[char, tone, icon]`, the icon "pin", "git-branch" or "spinner" (`listing.js` :115-117, :126, :134); `rowKind` exported | `glyphOf` `[char, tone]` |
| Entries | A row drawn twice (a child question under its ask and in its lane) is an entry once, its second drawing `-dup` (`panel.js` :675-678, :825) | not covered |
| Cursor back | The list takes the keyboard at 30 ms and again at 300 ms if it lacks it; drafts from any dialog's closed record reach the rows, flash and cursor only from this copy's own (`panel.js` :779-806) | 30 ms; every step for every record |
| `mdVerbatim` | Also turns leading spaces and tabs into no-break spaces and drops trailing line breaks (`detailing.js` :122-126) | escapes and hard breaks |
| Release order | The closed record is written first, then `flushPending` is awaited (`detail.js` :245-256) | flush first |
| Close reasons | `closedBy` "esc", "act", "stage", "pane", "box"; `focusAfter` maps them (`detailing.js` :162); a peek and the capture box give null | "list", "pane", null |
| Commands | The dialog acts on a command only when the open record names it (`isCurrent`, `detail.js` :174, :268) | not stated |
| detailing.js | Also `VIEW_STATES`, `ACTION_STATES`, `KEEP_KEY`, `STAGE_CLOSES`, `MD_SYNTAX`, `twoColumns`, `leftWidth`, `focusAfter`; `detailProps(p, maxSel = 12)` | the 2.9 list |
| Reader | Also `canConclude` (`reader.js` :287); `setDraft` is the dialog's (`detail.js` :407) | 1.11 table |
| Demo handle | `panel.js` `DEMO_DETAIL_HANDLE` (:96) repeats `fixtures.js` `DEMO_DETAIL` | one constant |
| USED IN | A pin's usage lines are their own clickable lines ("open ›"), not `subRow`s (`detail.js` :969-975) | sub-rows |
| Tests | `test-nav.sh` copies every module of the mod; `test_detail.mjs` also renders `detail.js` with stub gpui modules (every demo case in one and two columns, and the flows through its own clicks); `test_no_keystrokes.py` prints every failure instead of stopping at the first | 6.2, 6.3 |

The spec's three open questions (7), as built: staging from the dialog follows 3.1, since Probe P1
passed (no F1 fallback); Promote is a third quick action on rows below the threshold (above); the way
into the list without the pointer is the `focus-list` command, bound to no key, with no `focusable`
in `mod.json`.

## 10. Tests

All suites one at a time (never concurrently), from `mods/ledgr/bin`: `bash tests/run-all.sh`.

- `test_list.mjs` (new, run by `test-detail.sh`), 242 checks: `firstLine`; `glyphOf` for every status;
  `stateOf` for every row of spec 1.3, each kind, the first match winning; `rowModel` pills, text,
  quick actions and tooltips; `entryKey`; `moveCursor`; `keepPlace`; as text, `listing.js` pure,
  `reader.js` holding every Reader member of spec 5.2, `panel.js` extending Reader with no `stage` or
  other Reader member of its own, `openDetail` opening `detailSpec` with the props of 5.2, the root
  tracking the list's focus and the list its scroll.
- `test_detail.mjs` (new, run by `test-detail.sh`), 566 checks: `detailProps`, `detailSpec`, `kindOf`,
  `focusAfter`, `locate`, `passageParts`, `mdVerbatim` (unescaping gives the input back), `hardBreaks`,
  `closesAfterStage`, `mergeClosed`, `keptConclude`, `keepConclude`; the words.js additions; every demo
  case of spec 2.10; `main.js` as text; the views.js exports; then `detail.js` itself with stub
  `herdr`, `gpui-kit` and `gpui-base`: every demo case renders at 900 and 500 px, the sections and the
  marked passage, and the flows through its own clicks (an option, Paste answer, Done written then
  closed, Esc, a staging closing it, retarget, the Conclude editor, the closed record).
- `test_nav.mjs`, 364 checks (plus `test_compose.mjs` 221, both through `test-nav.sh`): `stageMessage`
  pasted (said twice, the gate clear before the result), known at once (said once, no task), a second
  call while pending (false, nothing written or focused), a stale gate; the global rules hold over
  these calls too.
- `test_no_keystrokes.py`, 459 checks: the 11 rules of section 6.
- Unchanged by this work: store 881, hooks 191, mcp 96, the installer's offline test 69.
- `herdr-app check mods/ledgr` passes.

## 11. Manual live check (not done)

Spec 6.5, as written. Never in a real session: scratch folders, new panes closed at the end, test
items and pins removed through the panel's own events.

1. `mkdir -p /tmp/ledgr-detail-a`; in a new pane `cd /tmp/ledgr-detail-a && claude`; ask it for three
   numbered facts about TCP, then to ask you to choose "fast" or "safe" and to give it a port number,
   and to stop until you answer.
2. The list: one line per item, Done on hover, no wrapping at the panel's width. Click the decide ask:
   the dialog opens centered at about 60 % × 75 %, the message on the right with the passage marked
   and in view. Drag-select a sentence of the message and of the ask's text, ⌘C, ⌘V into the answer
   box: it pastes.
3. Click an option, then Paste answer: the dialog closes, the sheet is in the pane's prompt and not
   sent, and the keyboard is in the pane: type a word, press Enter (the person). The ask reads
   "answered", then closes on its own at the turn's end.
4. Click the list, ↓ ↓, Enter on the other ask; type an answer; Esc: the dialog closes, the cursor is
   on that row, the row shows Paste. Paste on the row: pasted, not sent.
5. ⌘J, park a question; open it; Branch…, Launch; open its branch row; Conclude…; type a line; Esc;
   reopen the branch and Conclude…: the line is still there; Paste into trunk: lands; Close branch.
6. Select a sentence, ⌘J, ⌘S (a pin); open the pin: the passage and the message, the passage marked;
   Note, Enter; Archive (the dialog closes); "archived (1)", open it, Restore, Archive, Delete twice.
7. With a dialog open: ⌘J (does the capture box open on top, or does Herdr close the dialog? Either
   is acceptable; write down which); Tab in the answer box moves to the dialog, not into a capture
   box; ⌘S in the dialog does nothing.
8. `herdr-app status`: no mod errors. `herdr-app do ledgr.collapse-all` closes an open dialog.
9. Clean up: Forget the session after closing its pane; `rm -rf /tmp/ledgr-detail-a`.

Also worth writing down while there: whether Esc leaves the keyboard in the list (the root saw Esc)
or in the focused terminal (it did not: the record then says focus null), and how the dialog looks
at 420 × 320.

## 12. Known limits and out of scope

- One dialog at a time: a second open from the panel closes the first; a sub-row retargets in place.
- The panel does not see the dialog's local acts: its rows follow once the writer has ingested them
  (normally well under a second); typed answers come back at once through the closed record.
- A selection cannot run across the message's three blocks; Copy message copies the turn whole.
- If the live check finds selectable TextViews do not select or copy in a dialog, the spec's fallback
  is a read-only Editor for the verbatim texts (spec 2.3); not built.
- A demo dialog's acts change its own store only; the panel's demo list does not see them.
- The list and `views.js` keep their own atoms (`btn`, `pill`, `menuButton` exist twice this round);
  the meanings (glyph, state words, pills) are shared through `listing.js`.
- `preview.png`, the recipe's What you see and `docs/preview-recipe.md` (its `expand-all` step)
  need a retake against the live look.
- Out of scope (spec 7): moving between items inside the dialog; a draggable window dialog; keys for
  actions in the dialog beyond Esc, Tab and Enter in fields; pinning a selection from the dialog (no
  API reads a TextView's selection); editing a question's text; any store, event, MCP or installer
  change.

## 13. The settings dialog and the text scale (2026-11-10, after the build above)

Jesse, after the list and the dialog: "this is REALLY good. Where is the 'settings' for this? for
example font size, threshold", then "build the settings dialog with text scale". Built the same day by
one builder, uncommitted; offline tests and `herdr-app check` pass (ledgr and ledgr-pane); not tried
live.

**The dialog.** `mods/ledgr/settings.js` (new, 314 lines): `class Settings extends Reader` (:129),
props `{view: "settings", opener, demo}` checked by `detailing.js` `settingsProps` (:56) and opened with
`settingsSpec` (:64; `SETTINGS` 0.5 × 0.7, :52), `kind: "dialog"`; routed in `main.js` (:87) beside the
detail view, before `isCapture`. Opened by the panel's gear (`panel.js` :1245, at the right of the
header) and `ledgr.settings` (`panel.js` :260; `openSettings` :784), `ledgr.demo-settings` (:261), or,
with no panel shown, by the host that holds the writer (`host.js` :44). Rows in order (`SETTING_KEYS`
:36, `SETTING_PATHS` :38; label and line in `words.js` `SETTING_WORDS` :235), each with its value, a
control and one line: Text scale (`−`, the value, `+`, a `100 %` reset), Threshold (three choices,
`words.js` `THRESHOLD_WORDS` :228, which the lane head's menu now uses too: `panel.js` :82), Who owns the
closing list (ledgr / both / prose; `editFor` writes `instruct_block` with it as the installer does, so
prose turns the instruction off), Paste into the prompt, Animations, Fold asks while the agent works,
Open the panel on new asks (on / off), Branch depth (0 to 4, `DEPTH` :42; a hand-written 6 shows as 6
and steps back to 3), Off spaces (`spaceRows` :52: each space Herdr has in its order by name, "this
space" beside the focused pane's, on / off; then each id `spaces.disabled` names that Herdr no longer
has, by id, with Drop). Controls are `views.js` `segment` (:48, new) and `btn`. The footer: the status
line, then `settingsFootWords` with the path under `~`. `settingRows` (:63) reads values the way the
mod and the hooks read them (`thresholdOf`, `handoffOf`, `maxDepthOf`, `textScaleOf`).

**Writes.** Every click: `set` (:198) applies `editFor(key, value)` (:81) to a copy of the shown config
at once (`applyEdit` :103, so the next click starts from it and the dialog redraws at a new scale),
then `this.saveConfig(edit, savedLine(…), "<label> not saved", cx)`. The one writer is `reader.js`:
`editConfig` (:38) reads `config.json`, parses it (a missing or empty file starts from `DEFAULTS`; a
file that is not a JSON object, or not JSON, is refused with words), runs `edit(d)` on the parsed file
(so keys the mod does not know, such as `btw` and `nav` in the maintainer's file, stay as they are),
and writes with `writeTextFile(path, text, cur ?? null)`, Herdr's compare-and-swap. When the write
rejects it reads the file again: changed, it throws `CONFIG_STALE` (:31) with `stale: true` (nothing
written); unchanged, the original error. `Reader.saveConfig` (:257, moved from `panel.js`) queues
changes (`cfgJobs`, :77) and writes them one after another in one task, so two quick clicks never race
each other into a stale write; the flash says the saved words or `<fail>: <why>`, a failed write reads
the file again (`loadConfig`), `onConfig` runs, and once the queue is empty the copy's `cfg` is the
file's. `settleConfig` (:287) lets a closing copy wait for the queue (the dialog's `release` awaits it
before writing its closed record). The panel's `setThreshold` and `setSpaceOff` call the same
`saveConfig`; `panel.js` no longer imports `writeTextFile`. The demo writes nothing ("(demo) … Not
saved."), from `fixtures.js` `DEMO_SPACES` / `DEMO_OFF` (:223, :227).

**One dialog at a time.** The settings dialog reuses `shared("ledgr.detail")` (`writeOpen` :161,
`release` :174: kind "settings", `id: null`, `session: null`, `drafts: {}`) instead of a sibling
record. Simpler: the panel's `closeDetail` already closes whatever overlay the open record names, so
`openDetail` closes an open settings dialog and `openSettings` closes an open detail dialog with no new
code, and `noteDetail` handles its closed record unchanged (its flash goes to the panel's status line,
no cursor moves because there is no id, Esc gives the list the keyboard). `detailOn(id)` never matches
it. The host does the same by hand (it closes the open record's overlay first).

**Never stages.** `settings.js` imports no `run`, `hc`, `exec`, `openOverlay` or `writeTextFile`, and
calls no staging, clipboard, spool or command function; `test_no_keystrokes.py` rule 12 checks it
(and that `panel.js` has no `saveConfig` of its own). It reads `config.json` through `startReading`
and `watchStore`, and overrides `reload` (:147) so it never reads `store.json`.

**The scale.** `ui.textScale`, default 1 (`config.js` :41; `ledgr_config.py` :46). `TEXT_SCALE`
(:102: 0.8 to 1.6, step 0.05), `textScaleOf` (:106: a number or numeric string, clamped, rounded to the
step, two decimals; anything else 1), `stepScale` (:115), `scaleText` (:118: n × scale to a half pixel),
`withScale(t, s)` (:122: `Object.create(theme())` with `ts(n)` and `scale`, so Herdr's theme object is
not touched and a Proxy theme reads through). Every copy's render starts with `const t =
withScale(theme(), …)`: `panel.js` :629 and `detail.js` :781 (`textScaleOf(this.cfg)`), `settings.js`
render, `capture.js` :422 (`scale()`: the writer's `shared("ledgr.ui").textScale`, else the file the
box read), `host.js` :70 (the shared value, else its writer's config). All 176 `text_size(` calls go
through `t.ts(`: panel 68, views 43, detail 29, capture 21, settings 13, host 2. Also scaled, because a
17 px text in an 18 px box clips: the fixed heights of one-line rows and buttons (panel 21 including
the gear and the pin checkbox, views 10, detail 3, capture 2, settings 2), the row glyph columns
(panel 1, views 2), the pin checkbox's width and the box's quote checkbox. Left fixed: every `svg`
icon (10-14 px), paddings, gaps, indents, `listing.js` `ROW` widths and the panel's 280 px minimum. The
host's heights stop at 26 px (`BAR_H`, :21) to stay inside the 28 px host row. The writer publishes
`textScale` in `shared("ledgr.ui")` (`writer.js` :137), which `ledgr-pane` reads for its chip only
(`chipScale`, `sz`, `CHIP_H` 26 in a 30 px header, `main.js` :57-63); the pane header's own name,
folder and "Needs you" stay at Herdr's sizes, since that header is a clone of Herdr's `pane` mod
(since 2026-12-03 also of `sheet-pane`, a 32 px header, for a layout whose header has
`program_background`: `BUILD-NOTES-mod.md` 22.3). A
change reaches every copy at its next render: the panel and the dialogs reload `config.json` on change
(`watchStore`), the host, the chip and the box follow `shared("ledgr.ui")`, which the writer republishes
when the file changes. Unlike the rest of this build, two engine files changed (`config.js`: the scale
helpers and `configPath`; `writer.js`: `textScale` in `shared("ledgr.ui")`), so a host in another mod
(the overlay's `my-tabs`) runs the old pair until `install.sh` refreshes its engine copy (the panel
warns on drift meanwhile); `ENGINE_FILES` itself is unchanged and no engine file imports `settings.js`.

**Tests.** `bin/tests/test_settings.mjs` (new, 503 lines, run by `test-detail.sh`), 601 checks: the
scale (bad values, clamps, rounding, 16 steps from 80 % to 160 %, half pixels at every step,
`withScale` leaves the theme alone, the Python default); the rows (order, labels and lines, values for
the defaults and for a hand-edited file, `spaceRows` with a stale id, every `editFor` and its refusals,
`savedLine`); `settingsProps` / `settingsSpec`; `main.js` routing; `editConfig` (a missing file, unknown
keys kept, a stale file refused with nothing written, invalid JSON, not an object, another failure);
the dialog through its own clicks (every control writes its key, two quick clicks both written with no
stale, the commands, a stale write said and the file re-read, nothing staged, copied, run or opened,
Esc and the closed record, `release` waiting for a queued write, the demo writing nothing); the panel
in Node (`ledgr.settings`, a detail dialog closing the settings dialog and the other way round, the
closed record's flash, `demo-settings`, `settings:*` ignored, the gear, the threshold menu and the space
switch through `saveConfig`, a stale write from the panel); the panel's demo, the A15 detail dialog
and the settings dialog drawn at 100 % and 160 % with every size scaled; a static scan that every
`text_size(` in the mod is `text_size(t.ts(` inside a function or method that has `t`, that every
`theme()` is wrapped by `withScale`, and that the chip scales and the header's two sizes do not.
`test_detail.mjs`'s theme for `views.js` is now `withScale(…, 1)`. `test_no_keystrokes.py` 492 (rule
12). Rendered through `herdr-app check` in scratch copies (the scratchpad's `check_settings.sh`): the
settings dialog (demo at 80, 100 and 160 %, defaults, bad props), the demo panel at 100 and 160 %, the
detail dialog (A15, the Q3 branch) at 160 %, the demo host and the box (at 100 %: they read the
scale from the writer's `shared("ledgr.ui")`, which a check has not).

**Live check (not done).** Open the gear: the dialog at about 50 % × 70 %, an open detail dialog
closed first; `+` twice: the dialog, the panel, the host button and the chips grow within a second,
`config.json` holds `ui.textScale: 1.1` and every other key as it was (the maintainer's `btw` and `nav`
too); Threshold "blocking only" moves rows; Off spaces: a space off and on, matching the session
menu's switch; edit `config.json` by hand while the dialog is open: it shows the new values; Esc: the
panel's status line says what was saved. Worth writing down: the capture box (600 × 320) at 160 %
(its text grows inside a fixed box), and the host button's width (96 px in the status row) at 160 %.

## 14. Links in the dialog (2026-11-10, after the settings dialog)

Jesse: "the big modal is working GREAT! any chance it could resolve relative links or weblinks?"
Research (Herdr's typings and docs, not tried live): `TextView.markdown(…).on_link_click((url, cx) => …)`
(gpui-kit.d.ts:20704) takes the click and reports the resolved URL (the shipped Linear mod uses it);
`cx.open_url` (gpui-kit.d.ts:331-343) takes an absolute http or https URL with a host and refuses
everything else, `file://` included; only a real markdown link clicks, so a path has to be rewritten
into one before rendering; `exec(cmd, args, {cwd, on, timeout})` (herdr.d.ts:14) runs a program with
the login shell's PATH.

**Rendering.** `views.js:131` `readable`: markdown mode (never verbatim) always installs
`on_link_click`; with the dialog's handler (`o.onLink`) the text first goes through `links.js:236`
`linkify` (then `hardBreaks`, which sees the same lines) and every click goes to the handler; without
one, `views.js:120` `webOnly` opens a web link and nothing else (the preamble). `views.js:162`
`messageBlocks` passes `onLink` to its three blocks. `detail.js:1027` gives it to an ask's text and
quote, `detail.js:1175` to the message (asks, questions, pins and branches alike: the right column is
markdown for every kind). Questions' text and quote, pins, answers, conclusions and notes are
verbatim (`mdVerbatim` escapes `:` and `.`), so they get no handler and no links this round.

**Finding paths** (`links.js`, pure, imports nothing). `links.js:190` `findPaths` walks the prose
paragraphs (`proseRanges` :111: outside fences, between blank lines; an indented code paragraph is
skipped), marks the spans no path is looked in (`protectedSpans` :142: code spans by CommonMark's
backtick-run rule, `[..](..)`, `[..][..]`, a `[ref]:` definition, `<…>` autolinks and tags, `scheme://`
and `www.` URLs), links a code span whose whole content is a path (the code kept as the label; one
inside an existing link is left alone), and scans the rest with `TOKEN` (:64: an optional `~/`, `./`,
`../` or `/`, segments of `[A-Za-z0-9_.@+%~-]`, a trailing slash, an optional `:line[:col]` or
`#L12[-L20]`). A hit needs a start, a space or one of `( [ { " ' “ ‘ < > * = , ; |` before it;
trailing `. , ; : ! ?` are dropped. `classify` (:78) / `pathLike` (:86) are the policy, written in the
module's header: anchored paths always (but `/x` needs two segments or an extension, so `/btw` and
`/mcp` stay prose); a slash with an extension on the last segment, or a trailing slash with two or
more lettered segments, or three segments with a letter in the last; a bare name only with a known
extension (`KNOWN_EXT` :42) and a two-character name, and not a capitalized `X.js` in prose (Node.js,
D3.js); never a host as the first segment (github.com/x/y). Kept out, tested: and/or, TCP/IP, km/h,
w/o, 24/7, 1/2, 2026/11/10, @types/node, 1.5, v0.1.0, 127.0.0.1:8080, e.g., i.e., a.m., etc., Node.js,
example.com, an email, `/btw`, `/tmp`, `$HOME/x.js`, `…/16.md`, `x:src/a.js`. Accepted false positives:
three lowercase words joined by slashes (read/write/execute) and a lowercase `name.js` library name in
prose; a path with spaces is not linked whole.

**The private URL.** `links.js:224` `linkFor`: `https://ledgr.invalid/path/<encodeURIComponent(path),
( ) ' ! * escaped too>[?line=N[&col=M]]`. `.invalid` is reserved, so a click the handler did not take
leads nowhere. A prose label is escaped like `mdVerbatim` (`labelOf` :232: `__init__.py` is not bold).
`links.js:251` `parseLink` reads it back, and also: a web link (`web`), a `file://` URL, and a relative
or absolute path as a markdown link wrote it (`[the spec](docs/a.md#L12)`, in case the TextView hands
one over unresolved) as `path`; any other scheme is `other` and opens nothing.

**A click** (`detail.js:837` `openLink`). A web link: `cx.open_url`, the status line says so (the demo
opens it too: the person clicked it). A path: the record's folder (`detail.js:789` `cwdOf`: an item's
session's `cwd`; a pin's `source.cwd`, else its session's; a branch's own session's, else `br.cwd`,
else its trunk's); a relative path with no folder says so (`LINK_WORDS.noFolder`). The demo says where
it would look and runs nothing. Otherwise, in a task, `detail.js:811` `findLink` looks in
`links.js:295` `resolvePath`'s order: as given when absolute or under ~ (home); else `<cwd>/<p>`, then,
only if that is not there, `<git toplevel>/<p>` (`detail.js:799` `gitRootOf`, cached per folder). It
checks each with `opener.js:22` `statAt` (Herdr's `fs.stat` where it has one, else `fs.exists`; Node's
`stat`/`access` in the tests; a check that is refused is "unsure" and is tried last). Found nowhere:
"No file or folder docs/missing.md: looked for /w/docs/missing.md, /repo/docs/missing.md." Found:
`opener.js:48` `openPath` (it checks again, then runs `links.js:359` `openerArgv`'s argv with a 5 s
limit), and the status line says "Opened /w/src/app.js:12 with Zed." or why not ("zed did not start (is
it on your login shell's PATH?)"); Reveal in Finder (`detail.js:875`, `opener.js:61` `open -R`) and
Copy path (`detail.js:887`) sit beside it (`detail.js:1203`) while the status line still says it. A newer
click drops an older one's answer (`linkSeq`). The dialog never closes for a link.

**links.editor** (`config.js:52`, `ledgr_config.py:52`, default `"open"`; `links.js:316` `editorOf`).
`openerArgv`: `open` is `open <path>` (no line), but an app, package, disk image or jar is revealed
(`REVEAL_EXT` :51, `open -R`), a script, a Python or Ruby file, a `.command` or `.terminal`
(`TEXT_EXT` :52) or a file with no extension opens as text (`open -t`: an executable would run in
Terminal), a folder opens in Finder, and a path with no extension whose kind is unknown is revealed;
`zed <path>[:line[:col]]`; `code -g <path>[:line[:col]]`; a custom command (a string split at spaces with
quotes kept together, or an argv array) gets `{path}`, `{line}`, `{col}` (no line: `:{line}`, `#L{line}`,
`+{line}` and `:{col}` dropped, a lone `{line}` or `{col}` is 1; no `{path}`: the path last), and is
refused when its program is a shell, an interpreter or a terminal driver (`SHELLS` :56, AppleScript's
`osa…` runners), when any argument names a terminal app, when it holds a line break, or when its
program is the clicked file itself (`refusedCommand` :339). Your own `open {path}` without `-a`/`-b`/`-e`
is the preset, guards included. `links.js:396` `editorValue` is what the settings row may write (at
most 300 characters). The settings dialog's row "Open files with" (`settings.js:39`, `:97`, `:149`):
open | zed | code segments and a field for your own command (an InputState made in the constructor;
Enter saves; a refused one says why and writes nothing; `words.js` `SETTING_WORDS.editor`,
`EDITOR_PLACEHOLDER`, `EDITOR_CUSTOM_HINT`, `editorRefusedWords`).

**The one process door** (`opener.js`, not an engine file; `test_no_keystrokes.py:275` rule 13). Among
the reading copies `exec(` is `opener.js`'s alone, in three shapes, each with `OPEN_TIMEOUT` 5000
(`opener.js:18`): `openerArgv`'s argv (`openPath`), `open -R <path>` (`revealPath`), `git -C <cwd>
rev-parse --show-toplevel` (`gitToplevel` :70). The Branch confirmation's worktree check moved there too
(`detail.js:559` now asks `gitRootOf`); `detail.js` no longer imports `exec`. `detail.js` takes
`openPath`, `revealPath`, `gitToplevel`, `statAt` from it and calls each once, inside `openLink`,
`revealLink` and `gitRootOf`; `cx.open_url` appears only in `openLink` (and `views.js` `webOnly`); no
other file imports `opener.js`; `settings.js` still runs and opens nothing (rule 12). `writer.js` keeps
its own `exec` (the extractor, the branch launcher, `which claude`), outside this rule. CLAUDE.md's
constraint gained its one exception: a link or path the person clicks in the detail dialog opens in
the browser or the chosen editor, never on ledgr's own initiative.

**Status-line words** (`words.js:190` `LINK_WORDS`): web, webFailed, refused ("Not opened: only web
links (http, https) and file paths open from here (…)"), noFolder, looking, missing, opened, failed,
revealed, copied, demo.

**Tests.** `bin/tests/test_links.mjs` (new, run by `test-detail.sh`), 294 checks: 22 paths and 36 false
positives, fences (backtick and tilde), indented code, links, images, a reference definition, a code
span inside a link, autolinks, tags, URLs, commands in code spans, offsets; `linkify` round trips (the
label reads as written, the URL parses back, no parenthesis or space in it, line structure kept);
`parseLink` for every kind; `resolvePath` order and dedupe; `shownPath`; `editorOf`, `editorValue` and
14 refused commands; `openerArgv` per preset (the `open` guards) and custom; `opener.js` with a
recording `exec` and real temp files (`statAt` on a file, a folder and nothing; one exec per open with
the 5 s limit; none for a missing path or a refused command; the PATH message; `open -R`; git's answer,
a non-checkout, a timeout). `test_detail.mjs` 609 (its `herdr` stub's `exec` now records): the demo
A15 message links `reports/pool-settings.md`, the message, text and quote take clicks and a question's
text does not; the demo runs nothing and opens a web link; live, a path from the session's folder with
`open`, Copy path, Reveal in Finder, `zed` at the line, a path only under the git toplevel (git asked
once), a relative markdown link with `#L3`, a path found nowhere, an editor not on PATH, `mailto:`
refused, a session with no folder; the dialog never closes. `test_settings.mjs` 643 (the row, its
edits and refusals, the field's Enter). `test_no_keystrokes.py` 538 (rule 13; a mutation run on a
scratch copy, an `exec` in `detail.js`, `open -a Terminal` in `revealPath` and the shell check removed,
failed five checks). `run-all.sh`, `herdr-app check mods/ledgr` and the installer's test pass.

**Live check (not done).** In `ledgr.demo-detail` (A15): the message's `reports/pool-settings.md` draws
as a link; a click says where it would look. In a real session whose reply names a file in its folder:
the click opens it (default app), the status line says so, Reveal in Finder and Copy path work; with
`links.editor` `zed` or `code`, the editor opens at the line (both need the CLI on the login shell's
PATH: Zed's `zed`, VS Code's "Install 'code' command in PATH"). To find out: whether Herdr's markdown
autolinks a bare `https://…` (if not, wrapping URLs in `<…>` in `linkify` is the fix); whether an
agent's own `[x](docs/a.md)` reaches `on_link_click` raw, resolved against something, or not at all;
whether a click in a `selectable(true)` view fires the handler or starts a selection; whether the
private URL arrives unchanged; and whether Herdr's `fs.stat`/`fs.exists` answer for paths outside
home (an "unsure" path is still opened, and `open` then says if it is missing).

## 15. Review fixes (2026-11-10, uncommitted)

- Installer: `--yes` keeps a `CFG_SHARED` value (threshold, closing list, animations, fold) the person changed in ledgr since the last install, and keeps it while the answers say what they said then; install-state records `config_written` `{wrote, said}` (`setup/ledgr_setup.py` `keep_config_edits`; a flag still wins; the run prints "kept your threshold: …").
- The ⌘J box stops at `config.js` `BOX_SCALE_MAX` (125 %, `textScaleOf(cfg, {max})`); its title and key rows are `flex_none` and its middle (`cap-body`) scrolls, so the session switcher stays inside the 600 × 320 popup.
- `open` judges a path by where it really leads (`opener.js` `realPathOf`: Node's `fs.realpath`, else `realpath(1)`, rule 13's fourth exec shape) and by its own extension; `.pyc`, `.pyo`, `.pyz`, `.jnlp`, `.tcl`, `.exe` and the like open as text, extensions, profiles and more disk-image kinds are revealed.
- A custom `links.editor` is refused for a shell, an interpreter (versioned too: `python3.12`, `node22`) or a program that runs another (`arch`, `caffeinate`, `env`, `xcrun`) in any argument, `open -a`/`-b` naming a launcher, shell or terminal (or `{path}`), and `open --env`; the settings dialog says which part (`links.js` `editorRefusal`, `words.js` `editorRefusedWords(v, why)`).
- `reader.js` `configChanged`: the watcher leaves `cfg` alone while this copy's own writes are queued, and drops a read a click overtook (`cfgGen`), so + + + ends at 115 %.
- `linkify`: trailing `_` and `-` dropped with as many leading `_` (`_src/it.js_`, `src/a.js->src/b.js`); an absolute path with no extension needs a Mac root (`ROOTS`: `/api/v1/users` stays prose); `protectedSpans` pairs backticks and brackets in one pass (20 k unbalanced `[` in about 2 ms); the last 32 results are cached by text.
- "Open files with": `links.js` `splitCommand` splits like a shell (quotes, backslashes, joined pieces) with no shell, `joinCommand` shows an argv array quoted so it saves back the same, and the field follows `links.editor` (`Settings.onConfig`, only when it changed, so typing survives other clicks).
- `ledgr.settings` with the panel hidden: the host block opens the dialog as before; an overlay host opens it on its own command (`my-tabs.ledgr-settings`), both through `config.js` `settingsOpening` (the gear's spec, an open detail dialog closed first), since no ledgr copy is shown to take a ledgr command there.

## 16. Multiline answers, drafted mark, next question (2026-11-11, uncommitted)

Jesse, after a turn of 19 asks answered in the dialog: "usage is going well. I like this solution", then
three requests. Line numbers as of this build.

**The answer box takes several lines.**

| What | Where |
|---|---|
| The answer is a `TextareaState` (2 rows, `set_auto_grow(2, 10)`, then it scrolls); `change` is the draft (`typeDraft`), `submit` pastes only when it carries ⌘ (`e.secondary`) | `mods/ledgr/detail.js:171` `makeAnswer` |
| ⌘Enter: the turn's sheet through `copyAnswers`; the command and the box's own submit of one keypress make one paste (500 ms); an ask that is not open says so | `detail.js:186` `pasteSheet` |
| The `btw` command (keys.json `mod:ledgr` `cmd-enter`, the capture box's /btw) is the dialog's only while it holds the keyboard (`holdsKeys`: a field reported focus, or the dialog's own handle); a question or pin says ⌘Enter is for an ask | `detail.js:324`, `:417` `fieldsOf`, `:422` `holdsKeys` (`tabField` uses `fieldsOf` too) |
| Drawn as `Textarea.new(host.answer)` in a bordered `v_flex`, Paste answer beside it at the top; the hint "⌘Enter pastes the answers for turn N (Enter starts a new line)" | `mods/ledgr/views.js:200-210` `answerBox` |
| Footer hints `⌘Enter paste the turn's answers`, `Enter newline` | `mods/ledgr/words.js:210` `detailHints` |
| The sheet: an answer's blank lines left out, its next lines indented two spaces (own indentation kept, trailing spaces trimmed) | `mods/ledgr/confluence.js:100` `answerLines`, `:109` `answersSheet` |
| The landing parser: an indented line after an `A<n>:` line is that answer going on (joined with `\n`), never another `A<n>:`, a marker or a fence; an unindented one still joins with a space | `mods/ledgr/bin/lib/ledgr_landing.py:90` (`_parse`), `:119` `_indented`, `:132` (`_end`) |
| A draft is cut at `LIMITS.answer` (4,000), not `LIMITS.text` (400): a long answer kept in `store.json` survives a restart | `mods/ledgr/config.js:58`, `mods/ledgr/store.js:1118` |

Since 2026-11-23 the box is no longer 2 rows growing to 10 with Paste answer beside it: it has fixed rows
fitted to the left column's free height (at least eight, no `set_auto_grow`), and Paste answer sits under it
(section 19).

Why indent rather than keep blank lines: `_end` closes a sheet at a blank line no `A<n>:` line
follows (Jesse's prompt of 2026-11-07, where typed text ran into an answer), and that rule stays. The
recorded `answer` is squashed by the store (`on_answers_landed`), so line breaks live in the pasted
message, which is what the agent reads.

**The drafted mark.**

| What | Where |
|---|---|
| `draftPending(it)`: an agent ask, open (a suggestion too) or deferred, with a draft that is not the answer a landed sheet recorded (a reopened ask; compared whole once squashed: review fix 4) | `mods/ledgr/listing.js:34` |
| The state word "drafted" (`dim`) for a suggestion and a deferred ask, in place of "below threshold" / "deferred"; an open ask at the threshold keeps "answer ready", drawn as its Paste button | `listing.js:104`, `:108` |
| `rowModel().drafted`, and the tooltip's last line "Your answer, not sent yet: …" | `listing.js:173` |

The store keeps a draft after its sheet lands (`answers_landed` sets `answered`, then `resolved` with
`resolvedBy: "answer"`), so the mark keys on the status, as the brief asked. Suggestions were already
open: `copyAnswers` (`reader.js`) and the sheet line's count (`panel.js` `body`) take them; a deferred
ask is in neither (deferred means later), so its "drafted" is a reminder only. The panel needed no
change for the mark: `listRow` draws `m.state.word` wherever Paste is not shown.

**Next and previous.**

| What | Where |
|---|---|
| `laneOf(store, kind, x, {threshold, now})`: the ids of x's lane in the panel's drawing order (asks by turn newest first, blocking first then `seq`, suggestions last in their turn; YOUR QUESTIONS by `createdAt` newest first, child questions included; branches newest first, a refused or failed one over an hour old left out unless shown; open pins newest first, archived apart; the OLDER, DEFERRED and CLOSED folds by `updatedAt`). It mirrors `panel.js` `body`, `pinsLane`, `suggestions`, `branchVisible`; a change of order there must follow here | `listing.js:190` |
| `neighbors(ids, id)`: `{at, of, prev, next}`, no wrap | `listing.js:222` |
| `step(d, cx)`: nothing while a paste or a closing act is pending; posts the waiting draft (`sendDraft`), clears the status line, `retarget` (review fix 1: the keyboard on the dialog, below) | `detail.js:493`, `:483` `laneSpot` |
| `retarget(kind, id, session, cx)`: the keyboard on the dialog's own handle, never a field (review fix 1; the build's `o.field`, which put it in the answer box, is gone) | `detail.js:469` |
| Commands `detail-next`, `detail-prev` (keys, only while the dialog holds the keyboard: review fix 3), `detail:next`, `detail:prev` (scripts) | `detail.js:356` |
| Header controls `← prev` (`dt-prev`), `N of M` (`dt-pos`), `next →` (`dt-next`); at an end dimmed (`opacity 0.45`) with no click; none for a lane of one; the session name narrows to 120 px below 760 px | `detail.js:1043` `navBits`, `:1090`, `:1033` |
| `Reader.sendDraft(id, cx)`: one draft posted now (its 800 ms timer then posts nothing) | `mods/ledgr/reader.js:246` |
| The panel ignores `detail-next` / `detail-prev`; its cursor follows the dialog's open record when the overlay is its own (`pendingCursor`, applied by `settleCursor` when the row is listed, so a folded suggestion keeps the cursor where it was) | `mods/ledgr/panel.js:95-96`, `:803` |
| Keys `cmd-down` / `cmd-up` | `keys.json:11-12`, `setup/ledgr_setup.py:61-62` (`MOD_KEYS`, one line: `test_compose.mjs` reads it with a one-line pattern) |

Key choice: ⌘] and ⌘[ are Herdr's global `agent.next` / `agent.prev` (`~/.config/herdr-app/keys.json`);
a `mod:ledgr` binding is more specific than `global`, so it would take them whenever any ledgr copy
has the keyboard, the panel's list included. ⌘↓ / ⌘↑ are bound in no Herdr section (⌘⌥↑ / ⌘⌥↓
are `pane.go`).

**Tests.** `test_detail.mjs` (670, was 610): the TextareaState and its rows, drawn as a Textarea; line
breaks kept in the draft and the sheet; Enter pastes nothing; ⌘Enter not the dialog's without the
keyboard, one paste for its two signals, a suggestion's answer in the sheet, a question refused;
live, the sheet staged with both lines and the dialog closed; "2 of 11", the walk through turn 17's
asks with A13 and A14 last, the ends, `detail-prev` and `detail:next`, the open record, the new
answer box focused, "drafted" and "answer ready" in the header, a question's and a pin's lane, none
for a lane of one; live, the draft posted once before the move and every draft in the closed record.
`test_list.mjs` (299, was 242): "drafted" on suggestion and deferred rows, `drafted` on open ones,
cleared when answered, resolved or dismissed, a reopened ask, the tooltip; `laneOf` on every lane and
threshold; `neighbors`; the panel's `noteDetail` and ignore list as text. `test_store.mjs` and
`test-store.sh` (886): `answerLines`, the 4,000 cap, and the parser on a composed multi-line sheet
(a line reading "A2:" inside an answer, text typed below, a lead-in, a paste wrapper, a fence and a
marker inside an answer). `test-hooks.sh` (224, was 221): the multi-line sheet through the real hook,
unwrapped, wrapped under a lead-in, and before a second sheet. `test_no_keystrokes.py` (558, was 541):
`pasteSheet` and `step` run nothing; `pasteSheet` stages only through `copyAnswers`; `makeAnswer`'s
submit pastes only with ⌘.

**Not tried live.** Which of the textarea and the `mod:ledgr` section takes ⌘Enter and ⌘↓ / ⌘↑
first. gpui's multi-line input binds ⌘↓ / ⌘↑ to its caret (start and end of the text) and may insert
a line on ⌘Enter before reporting it: both paths are handled (the command and the box's submit), a
stray trailing line is dropped from the sheet, and should the box keep ⌘↓ / ⌘↑, they work from the
dialog's body and the header's controls always do. Also to see: that Enter in the box is a new line
(Herdr's typings say nothing about Enter in a `TextareaState`; gpui's multi-line input inserts one).

### 16.1 Review fixes (2026-11-11, uncommitted)

One line per behaviour change; each has its test.

1. A step (⌘↓ / ⌘↑, the header's controls) leaves the keyboard on the dialog's own handle, not the next ask's answer box, whose own ⌘↓ / ⌘↑ (caret moves) run before the dialog's and would swallow the next step; Tab enters the box (`detail.js:469` `retarget`, `:493` `step`). Test: `test_detail.mjs` (the dialog's handle focused, the box not, a second `detail-next` steps, Tab enters the box); `test_no_keystrokes.py` (`retarget` focuses `this.keys`, no `focusFirst`).
2. ⌘Enter in a deferred or answered ask's box carries that ask's own answer: `pasteSheet` passes its id to `copyAnswers(s, turn, cx, own)`, which adds it to the turn's open asks unless it is closed (`detail.js:219`, `reader.js:349`). The dialog's Paste answer already staged the ask alone whatever its status (`copyAnswer`); the panel row of a deferred ask has no Paste by design ("drafted" stands there). Test: `test_detail.mjs` (A4 deferred, A7 answered, A4's Paste answer).
3. `detail-next` / `detail-prev` (⌘↓ / ⌘↑) act only while the dialog holds the keyboard (`holdsKeys`), so a ⌘↓ in a capture box on top no longer steps the dialog behind it and posts its draft; `detail:next` / `detail:prev` and the header's controls are not guarded (`detail.js:356`). Test: `test_detail.mjs`.
4. The landed answer is recorded whole, up to `LIMITS.answer` (store `on_answers_landed`, `store.js:891`; parser `MAX_ANSWER` 4,000, `ledgr_landing.py:56`), and `draftPending` compares the squashed draft and answer for equality (`listing.js:34`), so "No" landed then "No, use the replica" typed after a reopen shows drafted. Answers recorded at 400 before this change read as drafted when their draft is longer. Tests: `test_list.mjs`, `test_store.mjs` (a 3,500-character answer whole, the 4,000 cut), `test-store.sh` (the old 400 cap cut every answer).
5. The hook's ref scan leaves out an answer sheet's lines (`ledgr_landing.py:241` `sheet_lines`, found by the landing's own scan, `_scan`; `ledgr_map.py:319` `prompt_refs(p, wrapper)`; the Claude adapter passes its paste wrapper as `fields["paste_wrapper"]`, `claude_hook.py:225`), so an `[A7]` written inside an answer no longer marks A7 answered. Tests: `test-hooks.sh` (wrapped under a lead-in and unwrapped), `test-store.sh`.
6. A sheet over 24,000 characters (`pinsCap`, the pins message's cap) is not staged: "N answers (…) not staged: the turn's answers are 25,310 characters, over the 24,000 one message carries: paste fewer at once." (`confluence.js:272` `sheetOverCap`, `reader.js:368` in `stageAnswers`, so the panel's Paste N answers too); the parser's `MAX_SCAN` is 96,000 (`ledgr_landing.py:54`), room for a 45,000-character pins message and a full sheet after it. Tests: `test_detail.mjs`, `test_store.mjs`, `test-store.sh` (six answers of about 3,800 after the long pins message land whole; at 64,000 they did not), `test_no_keystrokes.py` (the cap before the one door).
7. The answer box is cut at `LIMITS.answer` in its change handler, the status line saying "Answer cut at 4,000 characters." (`detail.js:179` `makeAnswer`, `:67`). Test: `test_detail.mjs`.
8. A pin note typed and not saved is saved when the dialog moves to another record (`retarget` calls `saveNote`, `detail.js:865`; a note left as it was posts nothing), as an ask's draft is; sub-row moves get it too. Esc still discards it. Test: `test_detail.mjs` (demo and live).
9. Defensive, unverified live: when the answer box's latest change, under 300 ms ago (`STRAY_MS`), only inserted one line break (`detailing.js:218` `strayBreak`), ⌘Enter puts the text before it back into the box and the draft before the sheet is made (`detail.js:204` `unbreak`, from `pasteSheet` on both the command and the box's submit); a one-line-break change arriving under 300 ms after the paste is put back as it arrives (the order of the two signals is not known); an Enter typed on purpose earlier stays. Tests: `test_detail.mjs` (`strayBreak`; mid-text, end and start of text, the command and the submit, the break after the paste, an Enter typed a second before).

Still to see live: whether ⌘↓ from the dialog's handle reaches `detail-next` after a step (and on open, where the keyboard still goes to the answer box first: if the box keeps ⌘↓ / ⌘↑, the first one there moves its caret, and Tab to the dialog or the header's next → steps), and whether ⌘Enter inserts a line break in the box at all, and before or after the command.

## 17. The archive in the reading copies (2026-11-19, uncommitted)

Retention Phase 1 (`docs/design/Retention.md`): closed items past `retention_days` (3 days) leave
`store.json` for `ledgr-data/archive/<session>/items-<ms>-<rand6>.jsonl`, written by the writer's
housekeeping (`BUILD-NOTES-mod.md`). Before this, an archived item vanished from CLOSED and nothing could
read or reopen it. This section is the reading copies' half: the panel lists archived items under CLOSED,
the dialog shows one whole and read-only, and Reopen asks the writer to bring it back. Built by the
reading-copies builder against the contract while the store and the writer were built beside it, then
integrated with an end-to-end test across the seam (`test_writer.mjs` section 28) and an outside review's
fixes. Line numbers are left out: the review fixes moved them.

**Reading the archive.**

| What | Where |
|---|---|
| The reading rule as a pure function: files ordered by name (legacy month files before items files, items files by `<ms>`), the newest file's last line wins for an id, other sessions' lines left out, malformed ones skipped and counted, the store's ids left out through `has`, newest closed first, each with `archiveFile` | `mods/ledgr/listing.js` `archiveRecords`, `closedAtOf` |
| The CLOSED line's number: the rows read, else the store's `session.archived` | `listing.js` `archivedCount` |
| A copy's read: both folders listed (`namesIn`), each items file read once by name (written once, never changed), a legacy month file once per copy, `fs.readFile` (a legacy file may pass 1 MiB), the store's ids left out by `viewStore()`; the panel's and the dialog's read bounded as a whole (`ARCHIVE_READ_MS`, 10 s, the copy's own timer through `spool.js` `within`), said when it fails or gets no answer, and read again after `ARCHIVE_RETRY_MS` (15 s) | `mods/ledgr/reader.js` `loadArchive`, `readArchiveWithin`, `namesIn`; `panel.js` and `detail.js` `readArchive`, `detail.js` `archiveAgain` |
| The demo's archive, at once and with no file: `fixtures.js` `demoArchive` through the same rule | `reader.js` `demoArchiveOf`; `mods/ledgr/fixtures.js` `demoArchive`, `DEMO_ARCHIVE_FILES`, the demo session's `archived: 3` |

The name shapes are the writer's (`ARCHIVE_ITEMS`, `ARCHIVE_LEGACY`, in `config.js` and re-exported by
`spool.js`), passed into `archiveRecords` so `listing.js` stays pure. A turns file is never read here.

**The list.**

| What | Where |
|---|---|
| CLOSED's last line, `archived (N) · show` / `hide`, entry `arch:items` (Enter toggles it), per session in memory (`archShown`); hidden at 0 unless the archive holds rows anyway (read once at a count of 0 to find out) | `mods/ledgr/panel.js` `archivedLines` |
| The rows read in a timer from render, read again when the count changes; meanwhile "Reading the archive…", nothing read: why | `panel.js` `readArchive`; `mods/ledgr/words.js` `ARCHIVE_READING`, `archiveEmptyWords`, `archiveFailedWords`, `archivedLineWords`, `ARCHIVED_LINE_TIP` |
| An archived row: state word "archived" (dim, before every other state), no quick action, `archived: true`, its tooltip's last line | `listing.js` `stateOf`, `rowModel` |
| A click or Enter opens the dialog with `props.archived` | `panel.js` `openOf`, `openDetail` (`o.archived`) |
| `open:<handle>` and `cursor:<handle>` reach an archived row once read; the `archived` command | `panel.js` `resolveHandle`, `command` |

**The dialog.**

| What | Where |
|---|---|
| `props.archived` checked: an ask or a question, a plain `.jsonl` name of at most 128 characters that the writer's shapes take | `mods/ledgr/detailing.js` `detailProps` (its third argument), `detailSpec`; `detail.js` constructor |
| The session's archive read by the dialog itself; `resolve` looks in the store first, then among the records read (`archRecord`); a target that leaves the store while open is looked for in the archive once | `mods/ledgr/detail.js` `readArchive`, `archiveFor`, `lookInArchive`, `resolve` |
| Read-only: no answer box whatever the status, only "whole" of the open states, no open actions; `detail:done`, `detail:pick:`, `detail:answer:` say `ARCHIVED_READONLY` | `detail.js` `prepare`, `applyOpen`, `runOpenAction`, `command` |
| The ARCHIVED section first (`archivedWords`, `archiveFileWords`, a badge), the rest as for a live item, the related ask's sub-row from the archive | `detail.js` `itemParts`, `resultLines` |
| One action, Reopen | `detail.js` `archivedActions`, `reopenArchived`, `settleReopen`; `detailing.js` `RESTORE_WAIT_MS` (15 s); `words.js` `reopeningWords`, `reopenedWords`, `restoreFailedWords` |
| A record that comes back is prepared again as the live item (`prepKey` marks an archived one apart) | `detail.js` `prepKey`, `render` |
| ⌘↓ / ⌘↑ through the archived rows as read | `listing.js` `laneOf` (lane `"archive"`, opts `archive`); `detail.js` `laneSpot`, `step`, `retarget` (its `archived` argument) |
| Why nothing shows: the ledger not read, the archive being read, no file holding the record, else `DETAIL_GONE` | `detail.js` `goneWords`; `words.js` `archiveGoneWords` |

Reopen posts one `restore` event, `{session_id, item, file, reopen: true}`, through `Reader.post` (kept in
`unwritten`, so `release()` writes it again if the dialog closes first), and says "Reopening …". Once
`store.json` holds the id, even late, "… reopened from the archive", and the live item shows. When the
writer has ingested the event and the id is not back, "… was not reopened: the archive file … could not
be read". After 15 s with neither, it keeps waiting and says the writer has not taken the event yet. The
dialog stays open throughout; the demo restores into its own store.

**Settings.** One row, "Closed items stay in the list", N days with − and + (1 to 30), after "Open the
panel on new asks", written to `retention_days` through `Reader.saveConfig`; the value shown is
`config.js` `retentionDaysOf`, the clamp the store and the writer use (`mods/ledgr/settings.js`
`SETTING_KEYS`, `editFor`, `savedLine`, the row's controls `st-days-down`, `st-days-value`,
`st-days-up`; `words.js` `SETTING_WORDS.retentionDays`, `daysWords`).

**Choices.**

- Props, not a shared request: a dialog is opened per record and reads its props once, owned by that
  copy alone; a shared key would be every copy's and racy between two opens.
- Each copy reads the archive itself, as it reads `store.json`: no writer, no claim, no request to the
  writer. An items file is never rewritten, so its parsed lines are kept by name; only new names are
  read. A legacy month file is never written again, so it is read once per copy.
- The rows are read only when shown (and once at a count of 0), never at every render.
- The CLOSED line counts what was read once it was read: the legacy files' rows have no count in the
  store.

**Tests.** `test_list.mjs` (392 checks): the reading rule (newest file, last line,
legacy order, other sessions, malformed lines, the shapes passed in), the archived row (state word, no
quick action, tooltip), `archivedCount`, the `archive` lane, a file given parsed. `test_detail.mjs` (1,003): `props.archived`;
the demo's `archived (3)`; `Reader.loadArchive` over real files in a scratch `ledgr-data/archive/` (a
missing folder, the newest file and the store winning, a legacy month file, the cache); the CLOSED line
(hidden at 0, a legacy file's rows, reading, nothing read) and its rows (no quick action, the cursor and
Enter, `open:<handle>`) and the demo's; the dialog on an archived record (read-only, marked, its lane,
its links) and Reopen (the demo's store; a live one posting exactly the contract's event;
"reopening…"; back as the live item; "could not be read"), and the review's: a slow writer ("not taken
yet", then "reopened" when it comes late), an item archived while its dialog is open, an archived line
that says open, a read that never answers (bounded, said, read again), a `herdr:` session's folder, the
panel's own store-wins filter, each items file read once. `test_settings.mjs` (800): the row, its value
and edits (one clamp: 0 is 1 day, 45 is 30), its saved line, − and +. `test_no_keystrokes.py` rule 14: `loadArchive`, `demoArchiveOf`,
`namesIn` and both `readArchive`s only read; `reopenArchived` posts one restore event and stages, copies,
runs and execs nothing. Across the seam, `test_writer.mjs` section 28: the files the writer's run writes
are exactly the files `loadArchive` reads, and the event Reopen posts is the one the writer restores
from.

**Not tried live.** Everything above (`Retention.md` 8.3): the line and the rows at the panel's width,
the keys on them, the dialog on a real archived record (selection, links, Reopen against a running
writer, the message read from a turn file whose record was cut), and a Reopen while a new reading copy
runs beside an old host engine before Herdr is relaunched (the old writer ignores a `restore`; the dialog
says it could not be read).

## 18. Cold sessions in the reading copies (2026-11-19, uncommitted)

Retention Phase 2 (`docs/design/Retention.md` 10): a session nobody touched for `retention.coldDays` (7
days) keeps only its record in `store.json`, a stub with `cold` `{file, at, n}` (`n`: its counts by level),
and its items and turn records move to `ledgr-data/cold/<safe sid>.<ms>-<rand6>.json`, written once by the
writer; the first event that needs the session warm brings it back there (`BUILD-NOTES-mod.md` 20). This
section is the reading copies' half: the session menu lists cold sessions under OLDER SESSIONS with their
counts from the stub, a shown one is read from its file and merged into the copy's own store without being
brought back, the dialog opens an item of one, and the panel offers Try again and Use without its older
items when a file cannot be read. Built by the reading-copies builder against the Phase 2 contract while the
store, the writer and the Python readers were built beside it; the integration's changes are listed apart
below, and `tests/test_seams.mjs` drives the real writer and the real panel together. Line numbers are left
out.

**Reading a cold file** (the Reader's cold half).

| What | Where |
|---|---|
| `COLD_CACHE` 12 records kept per copy; `COLD_READ_MS` 10 s for one read; `COLD_LOAD_RETRY_MS` 30 s before a failed read is tried again on its own; `COLD_DRAFT_MS` 60 s a typed answer whose item is not in the shown store is kept; `COLD_ARM_MS` 4 s for Use without its older items' second click | `mods/ledgr/reader.js` |
| The cache, file name → `{sid, file, loading, record, error, at, used}`; `coldGen` bumped on every change to it (the panel's fallback clone follows it); `coldResetAsk` `{sid, at}` while Use without is armed | `reader.js` `coldCache`, `coldGen`, `coldResetAsk` (constructor) |
| The store a copy may merge into: its demo store, else `store.json` as it read it (`live`); never a fallback writer's | `reader.js` `ownStore` |
| A session as this copy shows it: null (not cold), else `{file, state, n, error?, held?}`, `state` "fault" when `s.cold.fault` is set (never merged here), "ok" when merged into the shown store, "error" when this copy could not read it (with `retryAt`), else "loading" (being read, or not asked for yet); `n` the stub's counts | `coldOf(sid, st)` |
| Whether to read now (not merged, not faulted, and not read yet, read but not merged, or failed `COLD_LOAD_RETRY_MS` ago); whether any read is going | `coldDue`, `coldLoading` |
| The read, from a timer or a handler, never from render: a record already read is merged at once; else `fs.readFile(coldPath(file), "utf8")` (no 1 MiB cap) bounded by `spool.js` `within(cx, COLD_READ_MS, …)` on the copy's own timer, then `listing.js` `parseCold`. Only a plain name matching `config.js` `COLD_NAME`, read in `ledgr-data/cold/`; anything else is an error and no read. The demo reads `fixtures.js` `FIXTURE_COLD[file]` at once. `force` reads again now (Try again); a failed read asks for a render after `COLD_LOAD_RETRY_MS`. Returns the state | `wantCold(sid, cx, {force})` |
| A record arrived: `coldGen`, `mergeColdAll`, `overlayLocal`, `bump`, the copy's `onCold` hook, a render | `coldLoaded(cx)` |
| Every cold session whose record was read, merged into a store this copy owns (`store.js` `mergeCold`: deep copies beside the stub, the store's own ids and turn records winning, `s.cold` unchanged, the session marked merged on that instance only); a faulted one never; `this.writer.live` refused | `mergeColdAll(st = this.ownStore())` |
| A record no stub names any more (its session came back, was forgotten, or froze again under a new name) leaves the cache, a read still going excepted (not in the demo); the 12 most recently used are kept | `dropColdUnnamed(st)`, `trimColdCache` |
| `reload()`: after `Store.fromText`, `mergeColdAll(st)` then `dropColdUnnamed(st)`, then `overlayLocal` (acts and drafts posted here applied on top of merged items) | `reload` |
| A draft whose item is not in the store is kept while a cold read runs here, else until `COLD_DRAFT_MS` after its `at`, instead of being deleted (a dialog's closed record can name an item of a cold session this panel has not read) | `overlayLocal`; `at` set by `typeDraft` and the panel's `noteDetail` |
| Try again: the cache entry dropped and the file read again now; when the writer cannot read it either (`s.cold.fault`), one `cold_retry` `{session_id, file}` too | `coldRetry(s, cx)` |
| Use without its older items, a faulted session only: the first click arms it for `COLD_ARM_MS`, the second posts one `cold_reset` `{session_id, file}`, shown at once through `overlayLocal`'s `cold_reset` local act (`store.js` `on_cold_reset`: warm, empty, `coldLost` kept on the record); the demo saves nothing. The file stays in `cold/`: `coldLost.file` names it, so the writer's sweep never deletes it, and any other file of the session stays too (the sweep keeps an unnamed file it cannot prove redundant). Returns "armed", "posted" or null | `coldReset(s, cx)`; `overlayLocal` |
| A faulted session's other files in `ledgr-data/cold/` (integration, the review's blocker): names of the session's own shape (`safeName(sid)` before the time) other than the one its stub names, newest first; null until listed. Listed from a timer (never from render), bounded by `COLD_READ_MS`, at most once a minute per session and file, never in the demo; the cache is `coldOtherCache` (`"<sid>\n<file>"` → `{names, at, loading}`). Read-only (rule 15 lists it) | `coldOthers(sid, file, cx)` |

`listing.js` (pure): `parseCold(text, sid, file, named)` checks a cold file's text as the writer's thaw
does, through `store.js` `coldRecordError` (the one check `thaw` and `mergeCold` make too), and answers
`{record}` or `{error}` in words ("the file is empty", "the file is not JSON", the check's own words, "the
session names another file now"). `touchedOf(store, s)` is the idle clock the menu and the loading line say:
`store.js` `touchedAt` when the store has it, else the latest of the record's own times, never `seenAt`.

**The panel.**

| What | Where |
|---|---|
| The fallback writer's store as shown: the writer's own while no cold record read here names one of its sessions; else a clone made from `writer.storeText`, its `threshold`, `maxDepth` and `spacesOff` copied, the records merged (`dropColdUnnamed`, `mergeColdAll`) and the typed answers on top, kept in `coldClone` `{text, gen, st}` and rebuilt when that text or `coldGen` changes. Never a merge into `writer.live`: the writer saves that store, and a merged session would be saved mixed (the contract's risk 3) | `mods/ledgr/panel.js` `viewStore`, `fallbackView` |
| A merge is not a motion (`prevCls`, `obsVer` reset); a kept handle command runs (integration, 1 below) | `onCold` |
| The shown session is cold and not merged: `coldOf`'s record, else null | `coldShown` |
| Shown: its file read from a timer when `coldDue`; nothing else posted but its `seen` | `render` |
| `seen` is still posted for a surfaced cold session shown: the one act that does not thaw (`store.js` `coldOf(ev)` leaves out an act "seen"; it marks the stub's chip seen, and moves no idle clock: integration 3 below), so the host button quiets and showing stays read-only | `render` |
| The session menu: cold sessions leave the agent groups and ENDED for a folded line at the bottom, OLDER SESSIONS (N) (`lg-older`), a cold branch session under its cold parent. The fold is as the person last clicked it (`olderOpen`), until then open while the shown session is cold. Each row: the pill, the name, the pane, "N open" and "◆ b" from `store.js` `countsOf` (the stub's `n` at the panel's threshold, so no file is read for the menu), a dim "idle 9 d" (`idleWords(now - touchedOf(st, s))`), and "can't read" in `blocked` for a faulted one. Every count in the menu is `countsOf`'s | `sessionMenu`, `olderShown` |
| The header: a dim "older" pill (`lg-older-pill`) while the shown session is cold, merged or not, its tooltip naming the file | `header`; `words.js` `olderPillTip` |
| The status line: the sessions the writer cannot read (`store.js` `coldFaults`), after an urgent writer-health line and before the writer's note | `render`; `words.js` `coldFaultsLine` |
| A cold session not merged: its PINS lane (pins stay in the store), then, instead of its lanes, one of three views. Loading: one line, `cold-reading`, "Reading this session's items (idle 9 days; kept in ledgr-data/cold/)… 3 open, 1 blocking." Unreadable here: why and that nothing is lost (`cold-error`), and Try again (`cold-retry`). Faulted: the writer's words and the events it keeps (`cold-fault`, in `blocked`), with "Another file of this session is in ledgr-data/cold/ (<name>[ and N more]): it may hold what is missing; ./install.sh --check says what it holds, and Use without its older items leaves it there." when `coldOthers` lists one (`render` asks for the listing while the shown session is faulted), Try again, Use without its older items (`cold-reset`, two clicks; armed it reads "Go on without its 5 older items? Click again") and Forget (`cold-forget`, two clicks), in `cold-acts`. The buttons' line is the entry `cold:retry` (Enter is Try again). No footer while not merged | `body`, `coldLines` |
| After a `cold_reset`: a dim line above its lanes saying what was lost and when the person chose to go on (`cold-lost`) | `body`; `words.js` `coldLostWords` |
| The footer's OLDER THAN A DAY fold of a cold session opens on its own (its open items are all older than a day) unless the person shut it for that session (`olderShut`); `folds.older` stays the person's choice for every other session | `foldOpen`, `toggleFold`, `olderAuto` (integration, 2 below) |
| Commands, bound to no key: `older-sessions` (the menu opened, its OLDER SESSIONS fold opened or closed, as its click), `cold-retry` (Try again), `cold-reset` (Use without its older items: twice, arm then post); on a warm session "The shown session is not an older one." | `command` |

**The dialog.**

| What | Where |
|---|---|
| The cold session an item target needs read: its session, when cold and not merged here (loading, error or fault); never for a pin or a branch, which stay in the store | `mods/ledgr/detail.js` `coldTarget` |
| Read at the start (`start`; the demo in the constructor), and again from a timer in `render` when `coldDue` | `start`, constructor, `render` |
| No record yet: "Reading this session's items (kept in ledgr-data/cold/)…" (`coldLoadingWords()`), never `DETAIL_GONE`, and the header says "ledgr", not "Gone"; unreadable here, `coldErrorWords`; faulted, `coldFaultWords` with `others` (the session's other files in `cold/`, `coldOthers`, listed from `render` while the target's session is faulted, as the panel does); in both, Try again (`dt-cold-retry`, Reader `coldRetry`) before Close | `goneWords`, `header`, `nothing(t, words, extra)` |
| The record arrives with a render, and the late-record path prepares it (fields, the props' open state, the keyboard as on open) | `render` (`preparedFor`, `prepare`, `applyOpen`, `focusFirst`) |
| `lookInArchive` skipped while the target's session is cold and not read: its item is in the file, not archived | `lookInArchive` |
| ⌘↓ / ⌘↑ and "N of M" walk the merged items as any lane; no change | `laneSpot`, `step` |

Props are unchanged: the dialog finds the file through the stub its own `store.json` read holds.

**Settings.** One row, "Idle sessions move out of store.json", after "Closed items stay in the list" and
before Branch depth: − and + (`st-cold-down`, `st-cold-value`, `st-cold-up`), the value in words
(`coldDaysWords`: "never" or "7 days"). `SETTING_KEYS` gains `coldDays`, `SETTING_PATHS.coldDays` is
`retention.coldDays`; `COLD_RANGE` 0 to 60; `clampColdDays` (0 or less is 0, "never"; any other value
rounded, at least 1, at most 60); the value shown is `config.js` `coldDaysOf` (re-exported), the reading the
writer uses, so a hand-written 100 shows as it is and steps back into the range. `editFor("coldDays", v)`
writes `retention.coldDays` inside `retention`, `retention.turns` kept, through `Reader.saveConfig`; a word is
refused. `savedLine` says "after 7 days" or "never (the writer brings every older session back)". No spool
event: `settings.js` still posts none (rule 12). (`mods/ledgr/settings.js`.)

**Words** (`mods/ledgr/words.js`). `idleWords(ms, long)` ("idle 9 d" in the menu, "idle 9 days" in the
panel's line; minutes under an hour, hours under a day), `olderSessionsWords(n, open)` ("OLDER SESSIONS (3)
›", open "▾"), `coldCountWords` ("3 open, 1 blocking", "nothing open"), `olderPillTip(file)`,
`coldLoadingWords(idleMs, counts)` (both optional: the dialog passes neither), `coldErrorWords(why, file)`,
`coldFaultWords({error, held, file, others})` (`others`: the integration's, the session's other files in
`cold/`, the first named and "and N more"), `COLD_RETRY` ("Try again"), `coldRetryWords(file, fault)`,
`COLD_RESET` ("Use without its older items"), `coldResetConfirm(n)`, `coldResetWords(name)`,
`coldLostWords(lost)`, `coldFaultsLine(faults, nameOf)`, `coldDaysWords(n)`, `SETTING_WORDS.coldDays`; and
the integration's `coldWaitWords(h)` ("Reading this session's older items for A1…") and
`coldUnreadWords(h)`.

**The demo** (`mods/ledgr/fixtures.js`). One more session, "nightly report backfill" (`DEMO_COLD_SESSION`),
idle nine days and cold: `demoData` holds its stub (`cold: {file: DEMO_COLD_FILE, at, n}`, the counts
`demoColdRecord(now).n`) and one pin, `pn_demo-pin-000f`; its items and turn records are
`FIXTURE_COLD[DEMO_COLD_FILE]` (`demoColdRecord`: Ask 1 a blocking provide, Ask 2 a decide with options, Ask 3
optional, Question 1 parked, Ask 4 closed by the agent; turns 4 to 6), which `wantCold` reads in the demo
instead of a file. `DEMO_COLD_FILE` has `COLD_NAME`'s shape. So `ledgr.demo` ends its session menu with
OLDER SESSIONS (1), and the session opens with its lanes.

**Integration** (on top of the builder's work).

1. `panel.js` `coldWait`, called first in `command`: a command naming an item by an `A<n>` or `Q<n>` handle
   (`open:`, `cursor:`, `go:`, `whole:`, `menu:`, `ask-here:`, `act:`, `pick:`, `copy-answer:`) on a cold
   session not merged here reads the file (`wantCold`, forced after an error) and keeps the command in
   `coldThen` `{sid, c, h, at}`, saying `coldWaitWords(h)` meanwhile; `onCold` runs it once the items are
   merged, when that session is still shown and the command is under a minute old, and clears the words.
   When the writer cannot read the file, `coldUnreadWords(h)` and nothing kept. A pin's or a branch's handle
   needs no file. Before, it said "No A1 in this session."
2. `panel.js` `olderAuto`: the OLDER THAN A DAY fold stays open on its own for a cold session and for a day
   after it came back (`s.thawedAt`), unless the person shut it for that session. The first act on a cold
   session thaws it, and its rows would otherwise fold away under the person's hand (found by
   `test_seams.mjs`).
3. `seen` does not move the idle clock, warm or cold: `store.js` `touchedAt` no longer reads `seenAt`,
   `apply()` leaves `touchedAt` alone for an act "seen", and `listing.js` `touchedOf` likewise. A session only
   looked at is not in use; before, a cold session's menu row said "idle 1 min" after a look.
4. `store.js` `commitFreeze` carries the idle clock onto the stub (`touchedAt`), since the items and turn
   records it was read from leave; "idle N d" no longer counts from too early.
5. Reader `coldOthers` and `coldFaultWords`' `others` (the outside review's blocker, `BUILD-NOTES-mod.md`
   20.5): the writer's sweep now keeps for good any unnamed cold file it cannot prove redundant, so a faulted
   session may have another file on disk that holds what its missing one held (a store gone back in time, an
   earlier reset). The panel's fault view names it before the person chooses Use without its older items,
   and says that the doctor tells what it holds and that the reset leaves it there; since the second review
   round the dialog's fault words name it too (`detail.js` lists them from `render` and passes `others`).
6. Tests: `test_detail.mjs` gained the handle-command cases (`open:`, `act:<h>:resolve`, the faulted case)
   and the fault view's other file (named once listed, only the session's own other files, no sentence with
   none); `test_list.mjs`'s `touchedOf` case no longer reads `seenAt`; `test_no_keystrokes.py` rule 15; the
   new `tests/test_seams.mjs` (below).

**Choices.**

- Showing a cold session reads its file and does not bring it back (the contract's default): browsing does
  not refill the store for another week, and no copy but the writer ever thaws. The first act other than
  `seen` posts its event, and the writer thaws before it applies.
- The menu and the loading line count from the stub (`countsOf` over `s.cold.n`, kept by level so any
  threshold can be counted): the menu reads no file.
- The cache is keyed by file name, which the writer never reuses: a session that froze again names a new
  file, so an old record is never merged under it; `mergeColdAll` also checks the record's session, and
  `store.js` `mergeCold` that the stub names the file.
- A merge only into a store the copy owns; in fallback mode the panel shows a clone instead.
- A faulted session is never merged, even when this copy can read the file: what shows is the writer's
  trouble and what to do about it, since its kept events wait at the writer.

**Tests.** `test_list.mjs` (506 checks, was 392): `parseCold`, `touchedOf`, and the Reader and panel contract
as text (`wantCold` reads `cold/<file>` within `COLD_READ_MS` through `parseCold`, the demo's fixture).
`test_detail.mjs` (1,345 at the integration's last run, was 1,003): the demo's cold session and its counts at three thresholds, merged or
not; `parseCold`'s refusals; the words; `pinning.js` `pinsTarget` taking a stub; the Reader over real files in
a scratch `ledgr-data/cold/` (read once when asked twice, merged with `s.cold` kept, deep copies, merged again
from the cache after a reload, an act on a merged item shown and posted naming the cold session, the record
dropped once no stub names it, nothing written but spool events); drafts kept while a read runs and for 60 s;
missing and bad files, the 30 s retry, Try again with no event, the cache at 12, a path instead of a name
refused with no read, a read that gets no answer bounded; faults (never merged, one `cold_retry`, Use without
arming, lapsing, then one `cold_reset`, shown at once with `coldLost`); Phase 1's archive leaving out merged
ids; the fallback clone (the writer's store untouched and refused by `mergeColdAll`, a new clone when the
writer saves, a typed answer on the clone, the writer's own store once warm); the panel's menu, the cold
session shown (Reading…, its pin, no footer, the pill, then its rows under an open OLDER THAN A DAY, no
motion, nothing written), a draft handed back for an unread item, `seen` posted and needing no thaw, the
error and fault views (the fault view naming the session's other file in `cold/`), the commands, the handle commands; the live-shape fixture across `store.js`'s freeze
(OLDER SESSIONS (20)); the dialog (Reading…, never Gone, Try again, faulted). `test_settings.mjs` (864, was
800): the row, `coldDaysOf`, `clampColdDays`, `editFor("coldDays", v)` beside `retention.turns`, its
refusals and saved words, − and +. `test_no_keystrokes.py` rule 15: only `writer.js` and `spool.js` write,
unlink, make or remove anything under `cold/`; the Reader's `coldOf`, `coldDue`, `coldLoading`, `wantCold`,
`coldLoaded`, `mergeColdAll`, `dropColdUnnamed`, `trimColdCache` and `coldOthers` only read; `coldRetry` and `coldReset`
post one event each; `mergeColdAll` guards the writer's store; `wantCold` reads only a name of the writer's
shape; the Python readers open cold files to read only. Across the seam, `tests/test_seams.mjs` (run by
`tests/test-seams.sh`, in `run-all.sh`) runs the real writer and the real panel on one scratch `ledgr-data`:
on the writer's freeze of the live-shape fixture (`fixture_cold.mjs`) the panel lists OLDER SESSIONS (20),
each row with the counts and the idle clock it had warm; shown, a session is read from exactly the file the
writer wrote; the panel's Done on one of its items thaws it at the writer; and the panel then shows it warm
with the same rows and handles. Its other parts (held events, Phase 1 and Phase 2 together, `coldDays` 0,
Python and JavaScript agreeing) are the writer's side (`BUILD-NOTES-mod.md` 20).

**Known limits.**

- Showing a cold session never brings it back: it stays under OLDER SESSIONS with its "older" pill while it
  is browsed, and only an act other than `seen` thaws it.
- `pinUseWords` says "used in Q3" instead of "sent in Q3 at turn N" for a question in a cold session this
  copy has not read (the pin is in the store; the question is in the file).
- A draft for an item of a cold session not read here is kept 60 s, or while a read runs, then dropped if
  its item is still not found.
- In fallback mode, while a cold record is merged, every change of the writer's text costs one parse of it
  for the clone.

**Not tried live** (after the install; `Retention.md` 10.12 has the whole path):

1. The session menu on the live store: OLDER SESSIONS (N) at the bottom, each row's count, ◆ and "idle N d".
2. A cold session shown: "Reading this session's items…", then its lanes and the "older" pill; `store.json`
   still names it cold (nothing brought back).
3. Done on one of its items: it comes back (the pill goes, the menu lists it above OLDER SESSIONS again),
   its rows stay open under OLDER THAN A DAY.
4. The settings row: − and + write `retention.coldDays`.
5. `herdr-app do ledgr.demo`: OLDER SESSIONS (1); open it, its lanes; Enter on Ask 1 opens the dialog.
6. `herdr-app do ledgr.open:<handle>` on a cold session not read yet: "Reading this session's older items
   for …", then the dialog on that item.
7. The fault view, in a throwaway session (`Retention.md` 10.12 step 6): its words, the kept events, the three
   buttons; with a copy of another file of that session in `cold/`, its name in the words.

## 19. An ask's summary and the answer box as the main region (2026-11-23)

Jesse, on Ask 42 in the dialog: the answer box was two rows high and about 630 px wide with Paste answer
beside it and most of the left column empty below, and nothing said precisely what he was asked to do (a
five-row table in the message). Built by the dialog's builder of a three-builder change (contract: a new
optional `summary` on an agent ask, at most 1,000 characters, markdown, line breaks kept; the store keeps it
through `store.js` `cleanSummary`, `BUILD-NOTES-mod.md`; the producers write it, `BUILD-NOTES-hooks.md`).
This half only reads `item.summary`. Line numbers are left out.

**The left column of an ask**, top to bottom (`detail.js` `itemParts`):

| Part | What | Notes |
|---|---|---|
| ARCHIVED | as before | an archived record only |
| TEXT | as before | |
| WHAT TO DO | the summary (`listing.js` `summaryOf`: an agent ask's `summary`, trimmed, else ""), `readable` in markdown mode with the dialog's link handler (paths and web links as in the text: it is the agent's text), behind a 2 px accent edge (`dt-todo-edge-<id>`), the title in accent, a Copy chip (`dt-cp-todo-<id>`, "What to do copied (N characters); nothing was pasted.") | none: no section, no placeholder; shown on a closed and an archived ask too; never on a question (`summaryOf` reads agent asks only) |
| OPTIONS | as before | a decide with options |
| ANSWER | `answerSection` → `views.js` `answerBox(host, t, st, s, it, o)`: the frame (`dt-answer-frame-<id>`, the column's full width, `.h(o.frame)`, `overflow_hidden`, a click on it focuses the textarea unless it has the keyboard: `focusAnswer`), the `Textarea` inside at `.h(frame − 12)`, then `o.below` (empty: the second round's attachments row goes here), then the row `dt-answer-row-<id>`: the ⌘Enter hint (`flex_1`) and Paste answer at its right | open, not archived, its session known (as before) |
| RESULT, QUESTIONS ABOUT IT | as before, now after the answer | |
| QUOTE | after them, dim, italic, 12 px (was muted, above OPTIONS); its Copy chip kept | a question keeps its quote where it was (TEXT, QUOTE, ABOUT, PINS, BRANCHES, the confirmation, RESULT) |
| resume lines, foot | as before (the foot is the provenance line: handle, origin, level, turn, hash); the two resume lines got ids (`dt-resume-failed-<id>`, `dt-resume-note-<id>`) | |

With an answer box the column's direct children are three: `dt-above-<id>` (ARCHIVED to OPTIONS; left out
when empty), `dt-sec-ans-<id>`, `dt-below-<id>` (RESULT to the foot), each a `v_flex` with the column's gap
(`LEFT_GAP` 12) that reports its height. Without one (closed, archived, no session) the parts stay flat, in
the same order. In one column the message's blocks follow the three, and `scroll_to_item` still finds the
passage (its index counts the three).

**Sizing the box** (the pixel route: Herdr's typings say a Textarea is sized by `rows`, `set_auto_grow` or
`.h(...)`, and the app's own feedback form uses `rows` with `.h(130)`; `.h_full()` or `.flex_1()` on a
Textarea is shown nowhere, so it is not used):

| What | Where |
|---|---|
| `ANSWER_BOX` `{minRows 8, floorRows 3, shortShare 0.6, size 12.5, rowEm 1.7, frame 12, inner 8, margin 2, hysteresis 4}`; a row is 12.5 px × the text scale × 1.7 (generous, so the rows the textarea is told never overflow the height it is given) | `detailing.js` |
| `answerMinFrame(scale, col)`: eight rows plus the frame's 12 and the textarea's own 8 (190 px at scale 1, 292 at 1.6, 156 at 0.8); in a column where that is over 0.6 of its height, 0.6 of it, never under three rows | `detailing.js` |
| `answerFrame({col, used, scale, current})`: the column's free height less the margin, at least the minimum; the height drawn now kept when the change is under 4 px; nothing measured, the minimum | `detailing.js` |
| `answerRows(frame, scale)`: the rows that fill a frame, at least three (the TextareaState is made with them and told them again on every fit) | `detailing.js` |
| What is measured: `dt-left`'s height (`on_size_change`, `noteFit("col")`), the two groups (`"above"`, `"below"`) and the ANSWER section (`"ans"`: its height less the frame drawn, `fit.drawn`, is its chrome: title, gaps, the hint row and whatever round 2 puts under the box) | `detail.js` `noteFit`, `this.fit` `{col, id, above, below, chrome, gaps, drawn}` |
| The fit: once all four are in for the item drawn, `used` = 2 × `LEFT_PY` + above + below + chrome + the gaps between the groups; `frameH` set, `set_rows` told, a render; a report for an item no longer drawn is dropped; a new item's measures start again (its frame keeps the last height meanwhile) | `detail.js` `fitAnswer` (a handler, never render) |
| The TextareaState: `rows` from the frame drawn (eight at first), no `set_auto_grow` (it would fight the given height); everything else as 16 (drafts, the cut, Enter, ⌘Enter, `unbreak`, `pasteSheet`) | `detail.js` `makeAnswer` |

Why measured groups rather than a flex-grown box: a box that grows by flex inside a scrolling column sizes
by its content, so it would never shrink when the window does or the text above grows; the groups' heights do
not depend on the box, so the fit converges in one more frame and stays (the margin leaves the column 2 px
short of its viewport, so filling it never shows a scrollbar, whatever the scrollbar's width does to wrapping).

**The list.** `listing.js` `tipOf` gains the summary's first 300 characters, line breaks kept, after "What to
do:", after the text and the quote and before "Your answer, not sent yet: …"; on archived rows too. The panel
draws `m.tip` as before (no change in `panel.js`).

**Tests.** `test_detail.mjs` (1,416, was 1,345): the TextareaState at eight rows and no auto-grow; the three
parts and the order in each group; WHAT TO DO's markdown, its path linkified, selectable, a link handler, Copy;
the frame at 190 and the textarea at 178 before any measure; Paste answer in the row under the box, not beside
it; the frame's click focusing the box once; the fit (nothing on three measures of four; 280 px from a 700 px
column; the same chrome after the redraw, no notify; under the hysteresis; taller, shorter, the minimum; a
report for another item; a 160 px column; scale 1.6 at 1,000, 500 and 420 px); a step keeping the frame and
making the next box with its rows; one column; an ask without a summary; a closed ask (its summary, no
groups, RESULT before QUOTE); a question's order and no summary; an archived ask's summary. The mock records
`.h(...)` (`_hpx`) and `set_rows` (`_rows`). `test_list.mjs` (518, was 506): the tooltip's line, its cut,
its place before the answer, blank and question cases, an archived row, `summaryOf`.

**Not tried live** (nobody opened UI during this build):

1. That the Textarea honours `.h(px)` given after `rows` (the feedback form suggests so) and fills the frame;
   if it is sized by its rows instead, `set_rows` from `fitAnswer` should bring it close, and the frame's click
   focuses it from the space left.
2. That `on_size_change` reports on `dt-left`, the two groups and the section (the typings say div, h_flex and
   v_flex with a stable id), that it fires once per changed size, and that the handlers of one layout all run
   before the render they cause (a wrong order would cost one more frame, not a wrong size).
3. That `set_rows` from a size handler takes effect without a flicker, and that a click inside the text does
   not move the caret when the frame's click then runs (it calls `focus()` only when the box has not reported
   focus).
4. The wheel over a tall box: whether it scrolls the column or only the box (Detail.md 2.2 kept scroll areas
   out of the columns for this reason; the box only scrolls when the column is at its minimum or the answer is
   long).
5. How it reads: the accent edge and title of WHAT TO DO, the dim quote at the bottom, the hint wrapping beside
   Paste answer at 0.8 and 1.6, and the dialog at its 420 × 320 floor.

### 19.1 Review fixes (2026-11-23)

1. 7.7, narrow dialog: under 760 px the message and its marked passage share the scrolling column, so the box
   no longer fills it: in one column it is `answerMinFrame` (eight rows), always (`detail.js` `frameFor`,
   `fitAnswer`); the root's width report refits when the column count flips (`noteWidth`). Test: one column,
   every measure in, the frame stays 190; wider, it fills; narrow again, 190 at once.
2. 7.8, hysteresis overshoot: `answerFrame` keeps the frame drawn only while it still fits (`cur <= want`) and is
   under 4 px short; a column 1 px shorter shrinks it at once. Test: 701 keeps 280, 699 gives 279; the review's
   600/200/398 then 597 gives 395.
3. 7.9, measures by item id: `this.fit` is `{col, id, by: Map(id → {above, below, chrome, gaps, drawn, frame})}`
   (`fitOf`, the newest 32 kept); a step back to an ask draws it at its own fitted frame at once and makes its
   box with those rows, with no report from Herdr; `fitAnswer` redraws only when the frame to draw differs from
   the one drawn (`drawn`), and tells `set_rows` only when the rows change (`rowsTold`).

## 20. An image in an answer (2026-11-23)

Jesse: the answer "needs to accept a photo attachment (from clipboard)". Then, on the clipboard route: "Yes,
allow osascript on ⌘V in the answer box with the pinned exception."

**The model.** No spool event, no store field, no writer change: an attached image is a file under
`ledgr-data/attachments/` named `<yyyymmdd>-<hhmmss>-<rand6>.<ext>` (png, jpg, jpeg, gif, webp; lower case, no
space or bracket for the hook's `[A3]` scan) and one line of the answer's draft, `attached image (read this file):
<absolute path>`, which goes through `typeDraft`, the 4,000 cut, the sheet (`answerLines` indents it under the
answer) and the landing parser unchanged. The agent reads the file from the path. At most 4 images to an answer,
8 MiB each. Nothing under `attachments/` is ever deleted or written over by ledgr (a name is taken only when
nothing is there).

| What | Where |
|---|---|
| The name, the checks, the line, finding and removing lines, the app-relative path for `image()`, sizes in words; `prepareSlot` (the folder made, a free name), `copyIn` (a dropped file: stat where fs has it, else read and measured; `fs.writeFile` of the bytes; read back and compared by length; bounded 10 s by `spool.js` `within`), `fileInfo` (size and header), `imageDims`, `thumbSize`, `cutDraft` (20.1) | `mods/ledgr/attach.js` (new; not an engine file; only `detail.js` imports it) |
| The drop: `on_drop` on the answer's frame → `dropOnAnswer`, each path in turn through `attachDropped` (by its name, then `attachRoom`, then `copyIn`) | `views.js` `answerBox` (`o.onDrop`), `detail.js` |
| The clipboard: the textarea's `paste_other` (⌘V found no text) and the row's Paste image → `pasteImage`: the demo runs nothing; one at a time (`this.attaching`, shared with the drop); `attachRoom` (an open ask, under four, room in 4,000) before anything runs; `prepareSlot("png")`; `opener.js` `clipboardImage(path)` | `detail.js` `makeAnswer` (one handler, no logic), `pasteImage` |
| The seam both routes end in: `attachWritten(id, path, cx, {size, how})`: a file already written directly in `attachments/` (`isOurs`), checked again (open, under four, room), its line at the end of the draft through `setDraft`, the status words | `detail.js` |
| The row under the box (`o.below`): a chip per line the draft holds (thumbnail through `image("ledgr-data/attachments/<name>")`, both sides set, fitted in 112 × 72 from the PNG's or JPEG's header, when `ui.attachmentThumbs` is not false, the file is at most 2 MiB and its header gives at most 4,096 a side (20.1); its name, its size, Reveal (`revealLink`'s open -R), Remove (the line out; the file stays)), then Paste image ("Attaching…" while one runs). A thumbnail `image()` refuses to make is left out (`views.js` `thumb`, try/catch; `image` imported by name) | `views.js` `attachRow`, `thumb`; `detail.js` `attachRowFor`, `attachInfoOf` (size and header read once from a timer) |
| The pinned call: `clipboardImage(outPath)` refuses (runs nothing) a path not absolute, with a line break or NUL, not `.png`, or not directly in `clipDir()` (`<appHome>/ledgr-data/attachments`); then `exec("/usr/bin/osascript", ["-l", "JavaScript", "-e", CLIP_SCRIPT, outPath, String(CLIP_MAX)], { timeout: OPEN_TIMEOUT })`; `clipResult` maps the answer: written (bytes, converted), no image, too large, or why; a timeout and a runner that did not start in words; never throws | `opener.js` |
| `CLIP_SCRIPT` (JXA): the PNG flavour copied as is, else any image the pasteboard holds converted to PNG; no image, throws; over `argv[1]` bytes, throws before writing; its one write creates the file and never writes over one (`writeToFileOptionsError` with `NSDataWritingWithoutOverwriting`, 20.1); it makes no folder (`prepareSlot` does, from `attach.js`); `argv[2]`, a private pasteboard's name, only in `tests/test_clip.mjs` | `opener.js` |
| Words: `ATTACH_WORDS` (each refusal names the file and why); the hint under the box; the footer's `⌘V attach an image` | `words.js`, `views.js` |
| Rules: 1 (the literal once, as the pinned call), 13 (five shapes; the script's words; `clipRefusal` before the call; `clipboardImage` only in `pasteImage`; opener.js takes `exec` and `appHome`), 16 (only `attach.js` writes or makes under `attachments/`, nothing removes there, opener.js writes nothing, only `detail.js` imports `attach.js`, `pasteImage`'s order, `makeAnswer`'s one handler); `attach.js` in `NOT_ENGINE` | `bin/tests/test_no_keystrokes.py` |

**Tests.** `test_detail.mjs` (1,546): `attach.js`'s pure parts; the sheet carrying the line; live (a scratch
`ledgr-data`): a drop copied byte for byte, its line in the draft and the box, the chip and its thumbnail's
app-relative path, thumbnails off and over 2 MiB, a size read once; not an image, over 8 MiB, empty, unreadable,
three more in one drop, the fifth, no room (none writes a file); busy; Remove (the file stays); Reveal (open
-R); the clipboard with a stubbed exec: the exact argv and limit, the PNG named, "converted to PNG", Paste image,
no image, too large, a write error, a timeout, the fifth and no room (nothing run), the seam's refusals; the demo
(nothing copied or run). `test_links.mjs` (459): `clipboardImage`'s argv, each answer mapped, each refused path
(nothing run). `test_clip.mjs` (new, 32, in `test-detail.sh`): the shipped `CLIP_SCRIPT` run by
`/usr/bin/osascript` on private named pasteboards it seeds and releases (a PNG byte for byte, a TIFF converted to
a 16 × 16 PNG, nothing on it, over the limit, an odd path, no folder made, `clipResult` on each real answer), the
general pasteboard's change count unchanged; skipped off macOS. `test_no_keystrokes.py` (1,160; each new rule
checked against a mutation: a `clearContents`, an `Application(`, a `removeItem`, a fourth argument, the refusal
taken out, a second runner literal, an unlink, a write from views.js, a direct call from `paste_other`, a second
importer).

**Not tried live.**

1. Whether `paste_other` fires for a screenshot copied with ⌃⇧⌘4 (an image and no text), and what a browser's
   Copy Image or a Finder copy (text and an image) gives: Paste image is the way in for those.
2. Whether macOS asks for permission when a process Herdr started reads the pasteboard (a paste-permission
   prompt), and whether the first run of the runner is slow.
3. Whether ⌘V reaches the textarea while the dialog holds the keyboard (the box's own ⌘V, not a `mod:ledgr`
   binding: there is none).
4. Whether `on_drop` on the frame gets a drop made on the textarea inside it, and whether Herdr's `fs.readFile`
   reads a dropped file outside the home folder (it says "could not be read" if not).
5. Whether `image("ledgr-data/attachments/<name>")` draws (the path relative to the app's folder), at 72 px high
   with its width following, and what the host does with a picture it cannot load.
6. A paste or drop cut short by the dialog closing leaves its file unnamed in `attachments/` (nothing deletes it).

### 20.1 The second review's fixes (2026-11-23)

The review edited copies of the mod so the script ran a shell, cleared the clipboard and reached the network,
and in another pressed a key through System Events behind a `'a//b'` string, and a third ran `pasteImage` on every
resize: the suite said OK each time. Now it fails each (below).

1. 9.1, the pin. `CLIP_SCRIPT` is pinned by identity: `test_no_keystrokes.py` keeps a full copy
   (`CLIP_SCRIPT_PINNED`) and its sha256 (`CLIP_SHA256`, `9a709cc8f335…`), takes the script from `opener.js` as it
   is on disk, and requires it equal character for character, a plain template (no `${`, no backslash); the word
   checks stay as a second line (now also `setPropertyList`, `prepareForNewContents`, `releaseGlobally`, `NSURL`,
   `ContentsOfURL`, `system(`, an `ObjC.import` other than AppKit). The pinned call and the count of the literal
   `/usr/bin/osascript` (once in the whole mod, comments included) are checked on the raw text; opener.js's comment
   no longer names the runner's path. `strip_comments` respects literals: JavaScript by a small lexer (strings,
   templates with nested `${…}`, regex literals where one may start: after an operator, a bracket, a comma, a
   keyword or the start; after an identifier, a number, `)` or `]` a `/` is a division; a regex never spans a
   line), Python by `tokenize` (COMMENT tokens only), shell as before (a `#` after whitespace inside a quoted shell
   string is still cut). Self-checks of the stripper run first. What it exposed: the old block-comment regex had
   matched a `/*` inside a line comment (`turns/<sid>/*.md`, `terminals/*.json`, `adapters/*/adapter.json`) and run
   to the next `*/`, hiding 56 lines of `capture.js` (its imports and code from line 8 to 104), 7 of `spool.js`
   (381 to 389, `readMap`) and 10 of `adapters.js` (15 to 25) from every rule; no rule fails on them. An argument
   names another copy of the mod to check (`python3 -I -B tests/test_no_keystrokes.py <mod folder>`).
2. 9.2, who calls it. `pasteImage(` appears in detail.js twice (its definition, the `paste_other` handler) and in
   views.js once (Paste image in `attachRow`), nowhere else; `attachRow(` is defined in views.js and called once,
   from `answerSection`.
3. 9.3, create-only. The script writes with `writeToFileOptionsError($(out), $.NSDataWritingWithoutOverwriting,
   null)`: an existing file stays byte for byte and the run fails (`test_clip.mjs`, also when the clipboard holds
   another image); no temporary or partial file is left. Should a write fail part way, the dialog looks
   (`statAt`) and says a partial file may be left at its name, never names it, never deletes it.
   `clipRefusal` requires an attachment's own name, `^\d{8}-\d{6}-[0-9a-z]{6}\.png$` (`CLIP_NAME`). A drop's copy
   (`copyIn`) still writes with Herdr's `fs.writeFile`, which has no create-only flag: `prepareSlot` checks the
   name is free just before (a window remains there).
4. 9.4, one normalisation. `detailing.js` `appRoot(home)`: slashes made single, a trailing one dropped, null unless
   absolute, not "/" and free of "." and ".." segments. `attach.js` `attachDir`, `appRelative` and `opener.js`
   `clipDir` all use it; with no app folder every path is refused and nothing is attached. opener.js now imports
   `appRoot` from detailing.js. (`config.js` `dataDir` still joins `appHome()` as given: a trailing slash there
   gives `…//ledgr-data` for the store, not for attachments.)
5. 9.5, never locked. `pasteImage` bounds the clipboard's run with `within` (`ATTACH.clipMs`, 8 s), and
   `attachBusy()` treats a flag older than `ATTACH.staleMs` (60 s) as stale; each run clears the flag only if it
   is still its own.
6. 9.6, the line. `withAttach` adds the line and a line break after it; the line's pattern is built from the
   folder and ends at the image's extension, so words after it on the same line keep it an attachment; the box's
   cut at 4,000 (`cutDraft`) drops an image's line whole when the cut falls inside it and says so ("…the image
   line it reached was taken out whole (the file stays in ledgr-data/attachments/).").
7. 9.7, thumbnails. Both sides set (`thumbSize`: fitted in 112 × 72), and only for a PNG or JPEG whose header gives
   at most 4,096 pixels a side (`imageDims`); a GIF or WebP shows its chip alone. `fileInfo` reads the file once
   (size and header).
8. 9.8: `views.js` imports `image` by name. `test_detail.mjs` and `test_settings.mjs` stubs export it;
   `test_seams.mjs`'s stub does not (it loads `settings.js`, which imports views.js): it needs
   `export const image = (src) => el("image", { _src: src });` beside its `img`.
9. 9.9: `test_seams.mjs` line 596 writes its two no-break spaces as `\u00a0`.

Run against the review's copies (`scratchpad/review2/modcopy*/ledgr`, older than these fixes), the guard fails
each (11 to 16 failures, among them: the script not the pinned one; `pasteImage(` three times in detail.js; the
System Events words); the same edits applied to a copy of this tree fail on exactly what they change (the script
not the pinned one; `pasteImage(` counted three times in detail.js; the runner word, `Application(`, `System
Events`, `keystroke`, `doShellScript` and the pin); the repo passes.

### 20.2 The live check, and an image that arrives as its file's path (2026-11-23)

The live check, on the installed build: the new answer layout was liked ("LOVE the new answer layout"), and ⌘V
reaches the answer box while the dialog holds the keyboard. No macOS permission prompt appeared, which says
nothing yet (below). The gap: the captures come from CleanShot, not ⌃⇧⌘4, and a capture pasted into the box and a
file dropped on the text both arrived as one plain line of text, the file's absolute path (with spaces:
`…/Application Support/CleanShot/media/media_x/CleanShot 2026-11-23 at 4.09.28 PM.png`), with no attachment line,
so no chip and no thumbnail. The drop putting the file into the answer was liked ("SWEET"), and the agent could read
the file from that path. So a clipboard carrying a file reference is pasted by Herdr's textarea as the path, as
text (`paste_other` never fired and the clipboard script almost certainly never ran), and a file dropped on the
textarea is inserted by the textarea itself (the frame's `on_drop` did not get it).

**The fix: a path that arrived whole becomes an attachment** (`detail.js` `pathsIn`, `attachPathLine`; `attach.js`
`insertedSpan`, `pathOf`, `pastedPaths`, `withAttachAt`, `withoutRaw`, `OTHER_IMAGE_EXTS`).

- "Arrived whole in one change": the change handler hands `pathsIn` the draft before and the box's value after.
  What the change inserted is the new value less the longest prefix, then the longest suffix, it shares with the
  draft before (`insertedSpan`); it must be at least two characters. Each line of that inserted text, trimmed,
  that is exactly an absolute path or a `file://` URL (`file:///…`, `file://localhost/…`, percent-decoded) naming a
  file whose extension is an image's (png, jpg, jpeg, gif, webp in any case; heic, heif, tif, tiff, bmp, svg, avif,
  ico are said and not taken), outside the attachments folder, is taken. A key typed inserts one character, so a
  path typed by hand is never taken, nor one finished by a keystroke; a path pasted after words on a line is taken,
  the words keeping their own line.
- Taken: copied in as a drop is (`copyIn`, the same limits, the same one-at-a-time flag), then the attachment line
  takes the path's place (with a line break after it) and the chip and thumbnail follow; every other line stays as
  it is. Several paths in one paste are taken in order until a limit refuses the next.
- Refused (cannot be read, over 8 MiB, empty, not a type ledgr takes, the fifth, no room under 4,000 characters,
  another attach running, the copy failing): the path stays as text and the status line says why, ending "; its
  path stays in the answer as text, which the agent can read." If the path's line was changed while the file was
  copied, it is not named and the status line says so (the copy stays).
- One file, one attachment: a drop registers its sources at once (`recentSrc`); the same path arriving in the text
  while the drop copies, or within 2 s after, is not taken again: its raw text goes, or the drop's line takes its
  place. The same file dropped within 2 s of its path arriving in the text is skipped by the drop.
- Nothing here reaches the clipboard's reader or any process (rule 16: `makeAnswer` makes one call, `pathsIn`;
  `pathsIn` and `attachPathLine` copy through `copyIn` alone); the callers of `pasteImage(` are unchanged.
- The hint under the box: "pasting or dropping an image attaches it, as a picture or as its file's path".

Assumed about Herdr's textarea, not seen: that a paste or a drop arrives as one `change` holding the whole path
(were it delivered in pieces, no piece would be a whole path and the path would stay text, said by nothing); that a
path is inserted plain, not quoted or with escaped spaces; that one file per line comes when several are pasted.

**Still unseen live:** whether the clipboard script prompts when it does run (Paste image, or a clipboard holding an
image and no file reference); whether a thumbnail draws now that an attachment line exists.

## 21. Asks declared first in the reading copies (2026-12-07, branch `asks-declared-first`; installed the same day)

What the extractor's model finds in a reply the agent declared nothing in is now a candidate, `status:
"unconfirmed"` (`store.js`, `BUILD-NOTES-mod.md` 23): never counted, in no lane, with its own two acts. And a counted
ask is no longer folded away by age: in the real session behind this change a blocking ask three days old sat in the
closed OLDER THAN A DAY fold while the chip and `open_asks` counted it. Contract `docs/design/Asks.md` 7; built in
3770437 (4: the fold, the row, the dialog, the words, the demo; one of three builders against the contract) and
0a8cf1a (7: `placeOf`). Function names, not line numbers.

### 21.1 Where a row is drawn (`listing.js` `placeOf`; R9)

`placeOf(it, {threshold, now})` -> `"closed" | "deferred" | "unconfirmed" | "older" | "asks" | "mine"`, first match,
the state from `store.js` `itemVerdict` (the one definition the chip, the snapshot and the MCP server read): closed;
deferred; a candidate; a suggestion (below the threshold, not promoted) whose `updatedAt` is over a day old, and, as
before, an open parked question over a day old: `older`; any other agent ask: `asks`; any other parked question:
`mine`. `laneOf`, `panel.js` `body` (the lanes and the three footer folds), `classOf` (the motion's places: `unc`
for a candidate, `stale` for `older`) and the footer's counts use it and hold no age rule of their own. So a counted
ask stays in ASKED OF YOU under its turn however old it is; OLDER THAN A DAY keeps suggestions older than a day and,
exactly as before, parked questions older than a day (the lead's decision on review: the designer had lifted the
fold for questions too, but the owner asked about asks, and his lane of questions must not change under him). Its
title, key and `olderAuto` are unchanged; `olderAuto`'s comment now says a cold session's counted asks are in their
lane, not under the fold.

### 21.2 The candidate (`listing.js`, `panel.js`)

- `isUnconfirmed(it)` (an agent ask whose verdict is `unconfirmed`), `hintOnly(it)` (a candidate, or one closed
  before it ever had a level of its own: `levelHint` and no `level`), `promoteLevel(it)` (the hint when blocking or
  needed, else needed: what Promote gives it), `shownLevel(it)` (none for a hint-only ask: `levelOf` would read
  "needed" for it), `candidatesOf(items)` (the session's candidates, newest `createdTurn` first, its anchor's turn
  when it has none, then `seq`).
- The row (`rowModel`, `glyphOf`, `stateOf`): glyph `?` in `dim`; the pill its kind, dim, never a level (a lapsed
  one's too); state word "unconfirmed" (`dim`); a lapsed one (`dismissedBy: "lapse"`) reads "not confirmed" (`dim`,
  `words.js` `dismissedByWords`); quick actions Done and Promote (`quick.promote` for a candidate as for a
  suggestion; it is no suggestion whatever the threshold), its tooltip naming the level (`unconfirmedPromoteTip`).
- The fold (`panel.js` `unconfirmedFold`): at the bottom of ASKED OF YOU, after the turn groups, when the session has
  candidates, one line `unconfirmed (N)` (`unconfirmedLineWords`), closed by default and per session
  (`this.uncOpen`), its cursor key `unc`, the panel command `ledgr.unconfirmed` toggling it as its click does, with
  the tooltip `UNCONFIRMED_TIP` ("Read by the extractor in the agent's prose, not declared: not counted. Promote makes
  one an open ask; the rest close as not confirmed when the next turn ends."). Open: the rows in `candidatesOf`'s
  order. A new candidate lights the line once (`fx` `unc:<sid>`, as a suggestion's line); a promoted or confirmed
  one enters its lane as a promoted suggestion does; a lapse animates nothing (it never was in a lane). The lane
  head's count stays `counts`: a candidate is in no turn group and no count.
- `laneOf` gives a candidate lane `unconfirmed` (the session's candidates in the fold's order), so the dialog's ⌘↓ /
  ⌘↑ step through them; a lapsed one is in lane `closed`.
- The demo: `demo-ask:<blocking|needed|optional>` is now a declaration (a block: an open ask at that level), and
  `demo-ask:unconfirmed` the model's guess (a candidate: the line lights). `fixtures.js` `demoData`: A13 a candidate
  (`levelHint: "needed"`, no level; "Confirm the reporting job may be paused during the cutover"), A14 a lapsed one
  (closed as not confirmed at turn 18), A8 `promoted: true` (found by the extractor, adopted), and A3, two days old
  and counted, is drawn in its lane under turn 12, not under OLDER THAN A DAY.

### 21.3 The dialog (`detail.js`, `views.js`, `words.js`)

- `answerable(it)`: not closed and not a candidate. Everything that served the answer box asks it: the box is made
  but not drawn for a candidate, so a Promote shows it at once; ⌘Enter, `detail:answer:`, Copy answer and
  `setDraft` on a candidate say `unconfirmedNoAnswerWords` ("Ask 13 is unconfirmed: promote it to answer it.")
  instead; the store refuses its draft anyway.
- The left column of a candidate (`itemParts`): UNCONFIRMED first, `unconfirmedWords(promoteLevel(it))`
  ("ledgr's extractor read this in the agent's reply; the agent did not declare it, so it does not count. Promote
  makes it an open ask (needed). It closes as not confirmed when the next turn ends."); then as an ask, with a dim
  line "Promote it to answer it" (`PROMOTE_TO_ANSWER`) where ANSWER would be; its options shown, never picked
  (`views.js` `optionChips`); the foot names no level (`shownLevel`), nor does a lapsed one's.
- Actions: Promote (primary, the tooltip naming the level) and Done; under ⋯ Not needed, Ask about this and the way to
  its anchor; no Defer. A lapsed one: RESULT "Not confirmed at turn N; Reopen brings it back as an open ask."
  (`lapsedWords`), and Reopen.
- `adapters.js` `asksMode`: the two sentences on the extractor (the session menu's tooltip) each say "what it finds is
  unconfirmed until the agent declares it or you promote it".

### 21.4 Tests

`test_list.mjs` 580 to 675 (4) to 709 (7): the candidate's row, glyph, pill, state word and quick actions; the lapsed
row; `candidatesOf`; `placeOf` on every place; the asks lane `["A2","A3","A1","A5","A9","A8","A4","A6","A7"]` at
`needed` (A9, counted and two days old, in `asks`; at `optional` and `blocking` as Asks.md 9 gives them); an old
suggestion and an old parked question in `older`. `test_detail.mjs` 1,654 to 1,809 (4) to 1,822 (7): the words,
`asksMode`'s two sentences, the demo's A13, A14 and A8, the dialog of a candidate (UNCONFIRMED, no answer box, the
actions) and of a lapsed one, the refusals, the fold and its command through the panel's stubs; a thawed session's
counted rows in their lanes and its old suggestions in the fold. `test_seams.mjs` i (`BUILD-NOTES-mod.md` 23.8):
the panel's drawn rows and lane count against `chips()` and `open_asks` on one store, at two thresholds.

### 21.5 Known limits, not seen drawn

- An older turn's group still folds by default (the newest group and one holding an open blocking ask stay open), so
  a counted needed ask from an old turn is in its lane, on the chip, and one click away.
- Parked questions: OLDER THAN A DAY still folds open parked questions the chip's `q` counts (21.1). Recorded, not
  fixed.
- A cold session's stub keeps its counts as written at the freeze, so the session menu and the chip count its
  model-made open asks until it thaws; shown, its merged view already draws them as candidates (`mergeCold`
  converts a file frozen before the store's asks migration, `cold.at` before `d.unconfirmed.at`, since 14cfa66),
  while `open_asks` still counts them (the outside review's finding, recorded, not fixed).
- An older build's model-made ask the person reopens, restores or lets wake from Defer under this build is adopted
  (the promote rule, `store.js` `isGuess`, 14cfa66): it shows as an open, promoted ask with its own level, not a
  candidate.
- Not seen drawn: the fold, the candidate's row and dialog, the lapsed row. They are checked through the test stubs
  and `herdr-app check` only. Installed 2026-12-07 at 17:43 (`BUILD-NOTES-mod.md` 23.12), but nothing of it has been
  looked at by eye yet.

### 21.6 The settings row "Asks below the threshold" (2026-12-07, 7278ab8)

The settings dialog's row for `config.json` `extract.belowThreshold` (`docs/design/Asks.md` 13), directly under
Threshold: two choices, Kept, folded (`"fold"`, the default) and Not recorded (`"drop"`) (`words.js`
`BELOW_THRESHOLD_WORDS`), and a line that says what the value shown does (`BELOW_THRESHOLD_LINES`, picked by
`settings.js` `settingRows` by the value; `SETTING_WORDS.belowThreshold` carries the fold line): "An ask below the
threshold is kept and shown folded." or "An ask below the threshold is not kept: the agent is told and says it in a
line of prose. What is already recorded stays." `settings.js` adds `belowThreshold` to `SETTING_KEYS` and
`SETTING_PATHS` and writes the value inside `extract` through `editConfig`, every other key of `extract` kept;
`config.js` `belowThresholdOf` reads it (exactly `"drop"` is drop; a missing, unknown or misspelt value, or an
`extract` that is not an object, reads as fold). Only the Python side acts on the key: the writer, the store and the
panel never read it, so the lists draw as before whatever it says. Tests: `test_settings.mjs` 876 to 956 (the row's
place, its two values and lines, `belowThresholdOf` on odd inputs, `editFor` with bad values refused and an `extract`
that is not an object replaced, the saved line, a click writing that key and nothing else). Not seen drawn.

### 21.7 The demo's way out (2026-12-07, 0b3b636)

The `ledgr.demo` command is a toggle and nothing on screen said so: the owner could not get his panel back. The header's demo pill now reads "demo · leave" (`words.js` `DEMO_LEAVE_PILL`, tooltip `DEMO_LEAVE_TIP`) and a click runs `panel.js` `leaveDemo`, the code the command's second run uses; entering says once in the status line that nothing is saved and how to leave (`DEMO_ENTER`). The preview build's forced demo cannot be left and keeps the plain pill and its old line (`DEMO_PILL`, `DEMO_ENTER_FORCED`). `test_detail.mjs` 1,822 to 1,856. Not seen drawn.

## 22. Probe P2 (2026-12-08, round 1: read, nothing opened)

What Herdr lets the proposed dialog and sidebar (`docs/design/Asks-UX.md` 3 and 5, items 4 and 5) draw and size,
asked before anything is built on a guess. Round 1 had no window of time in the owner's Herdr window, so it opened no
overlay, ran no `herdr-app do`, and put nothing into Herdr's home. Its sources: Herdr 0.1.21's typings
(`~/.config/herdr-app/herdr.d.ts`; `gpui-kit.d.ts`, generated for gpui-shell 0.7.1), its manual for mod authors
(`AGENTS.md` there) and the source of Herdr's own mods under `~/.config/herdr-app/mods/` (cited below as `mods/<mod>/…`).
And a scratch mod kept outside Herdr's home, given to `herdr-app check` with `--print-spec`. A check builds the mod's element
description in a hidden window and does not lay out or paint it (`herdr-app check --help`; `AGENTS.md` 58-62), so a passing
check shows that a call exists and takes its arguments, never that it draws; `on_size_change` never fires in one. Each answer
is marked `read` (the typings, the manual or a shipped mod, with file and line) or `not tried`; nothing here is `seen`. The
second round runs the experiment at the end of this section, in a window of time the owner names.

### 22.1 Size

**A dialog takes pixels as well as shares; nothing resizes an open one; whether one with no height follows its content is
`not tried`.**

- `read`: `OverlaySpec.width` and `height` are "px, or up to 1: a share of the window" (`herdr.d.ts` 470-472). Herdr's own
  mods open dialogs in pixels: `worktree` at 460 × 280 and 560 × 480 (`mods/new-menu/main.js` 106-107), `machine-add` at
  width 560 alone (`mods/spaces/main.js` 395, and its `mod.json` overlay `{kind: "dialog", width: 560}`).
- `read`: there is no call or command that changes an open overlay: `openOverlay` returns an id and `closeOverlay` takes it
  (`herdr.d.ts` 477-482); `herdr-app commands` lists `mod.open` and `overlay.close` and no resize. `key`, which replaces an
  open overlay in its place, is documented for a `kind: "window"` only (`herdr.d.ts` 464-466). So a new size means a close and
  a second open: a new copy of the mod, whose state lives only in props or `shared`, the old copy's tasks cancelled as Probe P1
  found.
- `read`: content sizing is documented only for a window: "as big as its content unless width/height" (`herdr.d.ts` 457,
  `AGENTS.md` 1442). For a dialog it is inferred, not stated: `machine-add` gives no height, its root `v_flex` has none
  (`.w_full().min_h(0)`) and its two lists are capped at `max_h(280)` with `overflow_y_scroll()`
  (`mods/machine-add/main.js` 296-329), a shape that only makes sense if the dialog follows its content.
- `read`: measuring: `on_size_change` works on any `div`, `h_flex` or `v_flex` with a stable id, after layout and on every
  change (`gpui-kit.d.ts` 746-748; `AGENTS.md` 1282-1285), and ledgr's dialog already measures inner groups this way
  (`detail.js` `noteFit`, `fitAnswer`; seen live 2026-11-23, section 20.2). It reports after the first layout, so a dialog is
  open at some size before it knows its content's. Its sizes are window pixels, the written px times `settings().zoom`
  (`AGENTS.md` 1336-1337); overlay pixels are inferred to be written px, since Herdr 98 divides by the zoom before it passes
  them (`mods/win98/kit.js` 346-348, 366-367).
- Precedents for a height chosen before opening, from content: `sheet-tabs` opens its list of hidden tabs at
  `height: Math.min(310, hidden.length * 31 + 10)` (`mods/sheet-tabs/main.js` 328-329), and Herdr 98 sizes a menu from its
  rows (`mods/win98/kit.js` 326-344, 356-369).

The smallest practical way, by what round 2 finds:
1. If a dialog with no height follows its content while open: `openOverlay({mod: "ledgr", kind: "dialog", width: 860, props})`
   with no height, the root `v_flex().min_h(FLOOR).max_h(CEIL)`, and the ask's body in a
   `v_flex().min_h(0).flex_shrink(1).overflow_y_scroll()`, `machine-add`'s shape. The ceiling is a pixel number: a script
   cannot read the window's size (`window()` gives none, `herdr.d.ts` 338-346).
2. If it takes its content's height only at open, or never: compute a height in the opener from what the ask holds (its
   parts' known heights, an estimate for wrapped text that errs tall), clamp it between the floor and the ceiling, and pass
   it in pixels, as `sheet-tabs` does; the body scrolls when the estimate is short. ⌘↓ / ⌘↑ retarget in place, so the size
   stays the first ask's until the dialog is opened again.
3. The nearest thing if neither serves: `frame: "none"` (`herdr.d.ts` 462: no border, corners, shadow or background) at a
   share of the window's height, the mod drawing its own card at its measured height, centred, a click beside the card
   closing it. Not tried: whether the dim covers the whole window and how the empty part takes a click.

### 22.2 Icons

**`svg("mods/ledgr/icons/<name>.svg")` draws a mod's own stroked file in the element's text colour, at any size; `read`.**

- `svg(path)` resolves the path against the application root, not the file that asks, and "inherits the surrounding text
  color unless it sets its own" (`gpui-kit.d.ts` 20321-20329); in Herdr the root is `~/.config/herdr-app`, and
  `svg("mods/<name>/icon.svg")` is "tinted with the text color" (`AGENTS.md` 1157-1160).
- Herdr's own Linear mod ships the proposal's very form: `mods/linear/icons/*.svg` at `viewBox="0 0 16 16"`,
  `fill="none"`, `stroke="currentColor"`, `stroke-width="1.6"`, round caps and joins (`mods/linear/icons/check.svg`), drawn
  by ``svg(`${ICONS}/${name}.svg`).flex_none().w(size).h(size).text_color(color)`` with `ICONS = "mods/linear/icons"` and
  `size = 16` (`mods/linear/look.js` 10, 87-90). The icons ledgr draws today, `views.js` `ICON`, are Herdr's
  `mods/workspace-chrome/*.svg`, stroked the same way on a 24-unit box.
- The call: `svg("mods/ledgr/icons/close.svg").flex_none().size(16).text_color(t.muted)`, the colour set or inherited. The
  size is pixels, not `t.ts(n)`: icons keep their size under the text scale (section 13). `herdr-app check` accepts a `svg()`
  of a mod's own `icons/` path (the description keeps the path as given).
- The installer copies every file under `mods/ledgr/` but `gpui-kit.d.ts`, `jsconfig.json`, `__pycache__` and `.DS_Store`
  (`setup/ledgr_setup.py` 72, 1283-1289), so an `icons/` folder installs with no change there.
- `not tried`: the proposal's set drawn at 16 px with `stroke-width="1.5"`: sharpness, and whether a 1.5 stroke reads
  beside Linear's 1.6.

### 22.3 Icon-only buttons

**Yes: `.tooltip(text)` and `.accessibility_label(text)`, on a `Button` or a plain `div`, `h_flex` or `v_flex`; `read`.**

- `tooltip(text)` is "the label a hover shows over this element, once the pointer has rested on it for half a second", a
  string only, drawn in Herdr's own look, placed by Herdr (no side or offset to choose), "wired on a plain `div`, `h_flex` or
  `v_flex`, and on a `Button` — which is the case it exists for, an icon-only control with no text of its own"
  (`gpui-kit.d.ts` 967-989). The accessible name is `accessibility_label(text)`: "An icon-only control has no text of its own
  and announces nothing without it" (1019-1023). A `Button` announces a button role of its own; a plain `div` takes
  `.role("button")` (1024-1034).
- Herdr's sheet tab bar does exactly this: `div().id(id).size(28)…accessibility_label(label).tooltip(label)…child(icon)`
  (`mods/sheet-tabs/main.js` 262-264), the tab's close icon (297-299), and a `Button.new("restore-sidebar")` with both
  (356-359).
- `herdr-app check` accepts both forms, and warns of a tooltip on a `Toggle`: "`tooltip` is not wired on a Toggle: it needs an
  element the shell owns the hover listeners of, which today is a plain `div`, `h_flex` or `v_flex` and a `Button`. Wrap it
  and write `tooltip` on the wrapper." The same holds for any other component.
- `not tried`: the tooltip drawn over a dialog, and what VoiceOver reads for each.

### 22.4 Two-line text

**No line clamp: one line with an ellipsis, or a cut at two lines without one; `read`.**

- The style methods that take an argument are listed whole (`gpui-kit.d.ts` 1363-1484) and hold no `line_clamp`; the
  no-argument ones are "generated from GPUI's reflection table. A name here is a name the runtime dispatches" (1486-1488).
  `herdr-app check` refuses `.line_clamp(2)`: "unknown element method `line_clamp`; it is neither a style method nor one of
  child, children, when, …". No mod of Herdr's draws a two-line clamp.
- One line: `.truncate()`, which stops the wrap and ends in "…" (`gpui-kit.d.ts` 19733-19737; `sheet-tabs`, `spaces` and
  `toast` cut names this way), or `.text_ellipsis()` (19136-19141), with `_middle` and `_start` forms.
- The nearest thing to two lines and an ellipsis: a wrapping text with a line height in pixels, capped at two of them,
  `div().relative().line_height("18px").max_h(36).overflow_hidden()` (1409-1414), around an inner `div` whose
  `on_size_change` gives the text's whole height; when that passes two lines, a "…" drawn at the bottom right over the row's
  background (`absolute().right(0).bottom(0)`). The "…" then covers the end of the second line rather than following its last
  word. Under the text scale the line height is a `t.ts(n)` size, and the cap twice it.
- `not tried`: what `.text_ellipsis()` does on text that wraps (one line, two, or the whole text), and how the cut and the
  drawn "…" look.

### 22.5 A card as a toggle

**Both drawable; `read`.**

- The outline: `.rounded(8).border_1().border_color(t.accent)` (`gpui-kit.d.ts` 1369-1374, 1456, 1518). Keep the 1 px border
  in both states and change only its colour, so a pick moves nothing, as `machine-add`'s field does
  (`.rounded(8).border_1().border_color(focused ? t.accent : t.input)`, `mods/machine-add/main.js` 341-343).
- The disc: a child `div().absolute().top(-9).right(-9).size(18).rounded_full().bg(t.accent)` of a `.relative()` card
  (1494, 18119; `top` and `right` take a negative length). Herdr's Terminals bar draws this very shape: a 26 px tile, radius
  7, a 1 px border, and an 11 px disc at `absolute().top(-4).right(-4)…rounded_full()` (`mods/terminals-bar/main.js` 32-52).
  The tick on it in `t.accent_foreground` (`herdr.d.ts` 370-375), not the board's literal `#1a1b26`.
- The toggle: `Toggle.new(id).pressed(v).on_change((v, cx) => …)`, which announces a button role with its pressed state and
  has no look of its own (`gpui-kit.d.ts` 1003-1004, 21033-21041), or `Button.new(id).selected(v)` (992-993). A tooltip needs a wrapper on a
  `Toggle` (22.3). `herdr-app check` accepts the card with its disc.
- `not tried`: whether a disc that hangs 9 px out is clipped when its card is the first child of a scroll area (the dialog's
  body scrolls); if it is, the disc goes inside the corner (`top(6).right(6)`).

### 22.6 Round 2: the experiment

In a window of time the owner names, with his Herdr window in front (an inactive window does not repaint, so a shot of it
proves nothing). Put five files in `~/.config/herdr-app/mods/zz-ledgr-probe/` (`mod.json`, `main.js`, and
`icons/close.svg`, `done.svg`, `defer.svg` with the proposal's markup from `Asks-UX.md` 3 inside
`<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">`).
This `main.js` passed `herdr-app check` in round 1, in both of its branches.

`mod.json`: `{ "place": "none", "title": "zz-ledgr-probe", "overlay": { "kind": "dialog", "width": 480 } }`

```js
// zz-ledgr-probe: Probe P2's second round (BUILD-NOTES-detail.md 22). Throwaway; removed when the round ends.
// It draws its own measurements, so a shot answers each question; it writes nothing and runs nothing.
import { View, div, svg } from "gpui-kit";
import { v_flex, h_flex, Button, Toggle } from "gpui-base";
import { theme, props, settings, openOverlay, closeOverlay } from "herdr";

const ICONS = "mods/zz-ledgr-probe/icons";
const icon = (name, color, size = 16) => svg(`${ICONS}/${name}.svg`).flex_none().w(size).h(size).text_color(color);
const LONG = "Approve the new search index for the 2.4 release, which grew past what the review covered last week, and ship it with the notes as drafted";
const FLOOR = 160, CEIL = 520, LINE = 18;

export default class Probe extends View {
  init() { this.rows = 2; this.root = null; this.content = null; this.natural = null; this.picked = false; }

  note(key, size, cx) {
    const w = Math.round(size?.width ?? 0), h = Math.round(size?.height ?? 0);
    if (this[key]?.w === w && this[key]?.h === h) return;
    this[key] = { w, h };
    cx.notify();
  }

  render() {
    const t = theme(), c = props()?.case ?? "content", z = Number(settings()?.zoom) || 1;
    const btn = (id, label, fn) => div().id(id).h(26).px(8).flex().items_center().rounded(6).border_1().border_color(t.border)
      .cursor_pointer().hover((s) => s.bg(t.hover)).on_click((_e, cx) => fn(cx)).child(label);
    const open = (kase, o) => openOverlay({ mod: "zz-ledgr-probe", props: { case: kase }, ...o });
    const card = (id) => Toggle.new(id).pressed(this.picked).on_change((v, cx) => { this.picked = v; cx.notify(); })
      .relative().w(180).p(14).rounded(8).bg(this.picked ? t.selected : t.raised).border_1().border_color(this.picked ? t.accent : t.border)
      .accessibility_label("Approve")
      .child(div().text_size(15).font_semibold().child("Approve"))
      .child(div().text_size(13).text_color(t.muted).child("Merges it."))
      .when(this.picked, (el) => el.child(div().absolute().top(-9).right(-9).size(18).rounded_full().bg(t.accent)
        .flex().items_center().justify_center().child(icon("done", t.accent_foreground, 12))));
    const over = (this.natural?.h ?? 0) > 2 * LINE * z + 1;
    const body = v_flex().id("content").gap(12).on_size_change((s, cx) => this.note("content", s, cx))
      .child(div().text_size(12).text_color(t.dim).child(`case ${c} · zoom ${z} · root ${JSON.stringify(this.root)} · content ${JSON.stringify(this.content)} · text ${JSON.stringify(this.natural)}`))
      .child(h_flex().gap(8)
        .child(btn("grow", "+ row", (cx) => { this.rows += 1; cx.notify(); }))
        .child(btn("shrink", "− row", (cx) => { this.rows = Math.max(0, this.rows - 1); cx.notify(); }))
        .child(btn("fixed", "480 × 300", () => open("fixed", { kind: "dialog", width: 480, height: 300 })))
        .child(btn("bare", "frame none", () => open("bare", { kind: "dialog", frame: "none", width: 480, height: 0.9 }))))
      // Q1: rows that grow the content; past the ceiling they scroll.
      .child(v_flex().id("rows").min_h(0).flex_shrink(1).max_h(200).overflow_y_scroll().gap(4)
        .children(Array.from({ length: this.rows }, (_, i) => div().h(40).flex_none().px(10).flex().items_center().rounded(6).bg(t.raised).child(`row ${i + 1}`))))
      // Q2: the mod's own icons at 16 px in three colours, Linear's tick beside them, one on a tile.
      .child(h_flex().gap(12).items_center()
        .child(icon("close", t.muted)).child(icon("done", t.accent)).child(icon("defer", t.foreground))
        .child(svg("mods/linear/icons/check.svg").flex_none().w(16).h(16).text_color(t.accent))
        .child(div().size(28).flex().items_center().justify_center().rounded(7).bg(t.raised).child(icon("done", t.blocked))))
      // Q3: icon-only controls; hover each for a second.
      .child(h_flex().gap(8)
        .child(Button.new("q3-button").size(30).flex().items_center().justify_center().rounded(6).border_1().border_color(t.border)
          .text_color(t.muted).hover((s) => s.bg(t.hover)).accessibility_label("Defer").tooltip("Defer").on_click(() => {}).child(icon("defer", t.muted)))
        .child(div().id("q3-div").size(30).flex().items_center().justify_center().rounded(6).border_1().border_color(t.border)
          .role("button").accessibility_label("Not needed").tooltip("Not needed").on_click(() => {}).child(icon("close", t.muted))))
      // Q4: (a) cut at two lines by height, with a measured "…"; (b) text_ellipsis on wrapping text; (c) truncate.
      .child(div().relative().w(260).text_size(13).line_height(`${LINE}px`).max_h(2 * LINE).overflow_hidden()
        .child(div().id("natural").on_size_change((s, cx) => this.note("natural", s, cx)).child(LONG))
        .when(over, (el) => el.child(div().absolute().right(0).bottom(0).h(LINE).pl(12).bg(t.popover).child("…"))))
      .child(div().w(260).text_size(13).line_height(`${LINE}px`).text_ellipsis().child(LONG))
      .child(div().w(260).text_size(13).truncate().child(LONG))
      // Q5: a card as a toggle, free and as the first child of a scroll area (does the disc's overhang clip?).
      .child(h_flex().gap(16).pt(12)
        .child(card("q5-free"))
        .child(v_flex().id("q5-scroll").h(110).overflow_y_scroll().child(card("q5-in-scroll")).child(div().h(120).flex_none())));
    const root = v_flex().id("root").w_full().min_h(FLOOR).max_h(CEIL).p(16).bg(t.popover).text_color(t.foreground).text_size(13)
      .on_size_change((s, cx) => this.note("root", s, cx));
    if (c !== "bare") return root.child(body);
    // frame none at 0.9 of the window: our own card at its content's height, the rest a click that closes.
    return v_flex().id("backdrop").size_full().items_center().justify_center()
      .on_click(() => closeOverlay(props().overlay))
      .child(root.rounded(10).border_1().border_color(t.border).on_click((_e, cx) => cx.stop_propagation()).child(body));
  }
}
```

Commands, in order (the shots into a scratch folder, never the repository):

```sh
herdr-app check ~/.config/herdr-app/mods/zz-ledgr-probe
herdr-app do mod.open --name zz-ledgr-probe           # the dialog of mod.json: width 480, no height
herdr-app shot <scratch>/p2-open.png                  # again after each click below
herdr-app do overlay.close                            # closes the top dialog; again for the one under it
rm -r ~/.config/herdr-app/mods/zz-ledgr-probe && herdr-app status   # the mod gone, no error from it
```

What to look at; every click is the pointer's, no key is typed into a terminal:
1. Size. On open: does the frame hug the content (its bottom just under the cards) or take some default height? The dim
   line gives the root's and the content's sizes in window pixels and the zoom. Click "+ row" until the root reads 520 times
   the zoom, then "− row" back: does the open dialog grow and shrink with it, or keep its first height? "480 × 300": a
   second dialog over the first, at 300 px (times the zoom?). "frame none": does the dim cover the window, is the card
   centred at its content's height with nothing drawn around it, does a click beside the card close it and a click on it not?
2. Icons. The three icons at 16 px as strokes, not filled shapes, each in its colour (muted, accent, foreground), as crisp as
   Linear's tick beside them; the one on the tile in the blocked colour.
3. Icon-only buttons. Rest the pointer on each square for a second and shoot: "Defer" and "Not needed" as Herdr's tooltip.
   Then VoiceOver (⌘F5) on each: it should say "Defer, button" and "Not needed, button".
4. Two lines. (a) two lines, then "…" at the right end of the second; (b) what `text_ellipsis()` does with wrapping text;
   (c) one line ending in "…".
5. The card. Click the left card: an accent outline, the disc at its top right hanging 9 px out, a tick in the accent's ink,
   and nothing else moving. The right card, the first child of a scroll area: is the disc's overhang cut off? Click again:
   the outline back to the border's colour, the disc gone.

## 23. The ask's frame (2026-12-08, chartr P-0005; branch `p-0005-dialog-frame`)

Every ask (live, a candidate, lapsed, archived) is drawn in one frame: the rail, the ask's header, today's sections less
TEXT, and a footer of icons (`docs/design/Asks-UX.md` 3; the spec as built: `docs/design/Detail.md` 9). Questions, pins
and branches keep their dialog. Built against the brief `chartr/B-01/P-0005/brief.md`; nothing of it is seen drawn yet.

### 23.1 Where it lives

- `detailing.js` (pure, still importing nothing: `opener.js` and `attach.js` load it and `test_links.mjs` and
  `test_clip.mjs` copy it alone, so it cannot import `listing.js`): `bodyOf` (the next pieces' seam), `FRAME` and
  `askSize` (the size), `railOf` and `railDone` (the rail), `sheetCount` (the primary's number), `tileOf` and
  `KIND_ICONS` (the tile), and `detailSpec`'s px for an ask (`p.item`, `p.scale`, kept out of the props). It reads an
  item's fields itself the way `store.js` (`isAgentAsk`, `isClosed`) and `listing.js` (`choicesOf`, `checklistOf`) do;
  `test_detail.mjs` holds `bodyOf` equal to `listing.js`'s readings on eleven cases.
- `views.js`: `FRAME_ICON`, `icon` (an `icons/` file through `svg()`, px sizes, the colour given or inherited),
  `iconButton` (a `div` with `role("button")`, `accessibility_label` and `tooltip`, as `sheet-tabs` draws its icons),
  `askTile`, `askRail`; `menuButton` takes `o.icon` (its trigger that icon alone, `label` its accessible name).
- `detail.js`: `askFrame`, `railModel` (`railOf` over `laneOf`, and a `get` that finds an archived record too),
  `railView` (each entry's words), `primaryOf`, `askHead`, `noteTitle` / `titleCut`, `askFoot`, `askIcons`, `moreMenu`;
  `railTo` (a click on an entry) and `moveTo` (the move `step` made before, now shared by the two); `deferItems` and
  `anchorItems` (today's Defer menu and today's Go to anchor / Resume session / Transcript gone, moved out of
  `itemActions` so the frame and a question's footer use one copy); `withStatus` (the status line, both footers);
  `isFramed` / `twoCol` (an ask is never two columns: `frameFor`, `fitAnswer`, `noteWidth` ask it). `laneSpot` gives an
  ask's rail. `itemParts` draws no TEXT for an ask. `render` branches to `askFrame` for an ask and does not scroll its
  body to the passage.
- `words.js`: `FRAME_WORDS`, `FRAME_KEYS`, `frameTip`, `COPY_TEXT`, `KIND_WORDS`, `tileWords`, `railEntryWords`,
  `railBarWords`, `primaryPasteWords`, `PRIMARY_KEYCAP`, `NOTHING_TO_PASTE`.
- `icons/`: the sixteen shapes of Asks-UX.md 3's table (including those later pieces use: `chevron-down`, `quote`,
  `note`, `attach`, `star`), each `<svg xmlns=… width="16" height="16" viewBox="0 0 16 16" fill="none"
  stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">` around the table's markup
  (22.2), and one more, `more` (three dots, its path at stroke 2.25 so the dots read), for More.

### 23.2 UI methods ledgr did not use before

A method an installed Herdr lacks throws at render and takes the dialog down. Each is declared in Herdr 0.1.21's
`~/.config/herdr-app/gpui-kit.d.ts` (line, as read 2026-12-08), and `herdr-app check` built each (below):

| Method | Typings line | Used for |
|---|---|---|
| `accessibility_label` | 1023 `accessibility_label<Self extends Element>(this: Self, description: string): Self;` | every icon's, entry's, the bar's, the tile's and the primary's name |
| `role` | 1034 `role<Self extends Element>(this: Self, name: Role): Self;` | `"button"` (icons, entries, the primary), `"image"` (the tile), `"progress_indicator"` (the bar), `"navigation"` (the rail) |
| `line_height` | 1410 `line_height<Self extends Element>(this: Self, value: DefiniteLength): Self;` | the title's line, `` `${t.ts(24)}px` `` |
| `border_r` | 1378 `border_r<Self extends Element>(this: Self, value: AbsoluteLength): Self;` | the rail's line |
| `right` | 1454 `right<Self extends Element>(this: Self, value: Length): Self;` | the title's "…" |
| `bottom` | 1386 `bottom<Self extends Element>(this: Self, value: Length): Self;` | the title's "…" |

`tooltip` (989) was used before. `w` now takes a percentage (`LengthString`, 22123: `` `${number}%` ``) for the bar's fill.

### 23.3 Decisions (the brief left them open, or the code made them)

- The rail of an ask outside ASKED OF YOU. The brief names the turn's group; a candidate, a closed, deferred, old or
  archived ask is in no turn group. Its rail is the asks of the fold it is listed in, whatever their turn (what ⌘↓
  walked before, less the fold's questions, which open their own dialog). Alternatives: its turn's group plus itself
  (an order to invent), or a rail of it alone (⌘↓ through the candidates, the common triage, would stop working).
- Done on the rail (`railDone`): closed, answered, or an answer typed or picked; a candidate never. Within ASKED OF YOU
  there are no closed asks, so it is "has an answer"; in a fold of closed asks every entry is ticked.
- The primary's number is the sheet's (`sheetCount`, `copyAnswers`' rule with the shown ask as its own), not the bar's
  count: an ask whose answer already landed is done on the rail but not pasted again.
- The primary per state: Reopen (archived, the restore), Promote (a candidate), Reopen (closed), else Paste N. A
  deferred ask keeps Paste N (it is answerable and ⌘Enter carries it); its Reopen goes under More.
- More, a fifth icon the brief does not list. Go to anchor, Resume session and Transcript gone (under ⋯ before), a
  suggestion's Promote and a deferred ask's Reopen (buttons before) and TEXT's Copy had no place in the brief's footer,
  and the brief requires every action to stay reachable. Its menu keeps the words off the surface, as ⋯ did. Its id is
  ⋯'s (`ddt-more-<id>`), Not needed and Ask about this left it for icons (`dt-dismiss-<id>`, `dt-ask-<id>`).
- Icons an ask has no use for are not drawn (a closed ask has no Done), as today's buttons were not; the chevrons are
  drawn off at the rail's ends, as the board draws the first ask's previous.
- The tile's colour is the level only while the ask waits on the person; a suggestion, a candidate, a closed or archived
  ask is dim (a closed blocking ask in red would say something that is no longer true). A kind with no glyph in the
  table (`do`, `review`) gets a 6 px dot.
- The handle in the tooltips is said in words ("Ask 25"), as `words.js` says every handle a person reads; the board
  wrote "A25".
- The tooltip of each icon is its word, with its key in brackets where it has one ("Previous ask (⌘↑)"); today's longer
  tips for Done and Not needed ("Done: you did or decided it") are gone from the ask's footer (a question's keeps them).
- The title is the ask's text as TEXT drew it (a markdown TextView, selectable, links opening, its id `dt-text-<id>`),
  not plain text, so selecting, its links and the checks on them carry over; cut at two lines by height, with the
  measured "…" of 22.4, the box's tooltip the text whole when it is cut.
- The body is one column at any width and opens at its top: the answer region, not the passage (2.3's scroll is kept
  for questions, pins and branches). `fitAnswer`'s two-column fitting is now reached by no ask; it is kept, untouched,
  for the next pieces to remove with the answer box.
- The header's session, pane, state word and demo pill are on no surface of the frame (the brief allows the primary's
  words alone); the demo's acts still say "(demo) …" in the status line.
- The size: 860 px wide; the height estimated by `askSize` from this round's sections, 430 to 720 px. As this round
  left it, the panel (`openDetail`, outside this piece) passed no item, so every ask opened 860 × 600. The lead's
  39ddd30 then passed the ask and the text scale; the second round (24, fix 2) passes the rail's records too, so the
  dialog is sized for the tallest ask on its rail (`railSize`), an archived ask's from the archived rows the panel read.

### 23.4 Tests

`bash tests/test-detail.sh`: list 747, detail 2167 (was 1901), settings 958, links 476, clip 38, 0 failures;
`python3 -I -B tests/test_no_keystrokes.py`: 1200, unchanged; `herdr-app check` of the mod from the worktree passes,
and so does a scratch copy (outside the repo and Herdr's home) whose main view is the dialog on the demo's A15, A13,
A14, A9, A4 and the archived A16: so `herdr-app check` built the frame with each method above (it builds, it does not
lay out or paint). The stub of `test_detail.mjs` now gives each theme name its own colour (it gave one grey to all) and
records `accessibility_label`, `role`, `text_color` and `bg`.

New checks: `bodyOf` held to `listing.js`; `askSize` (width, floor, ceiling, taller for each part, scale, the guess);
`detailSpec` in px for an ask, shares for the rest, nothing new in the props; `railOf` (order, the turn's group, a
fold's asks, the current, done and open, the share, no wrap, the shown ask always on it); `railDone`; `sheetCount`;
`tileOf`; the words; the icons' files; the frame drawn (its parts, the tile's colour, glyph and words, the title's cut,
close, the rail's entries, bar and primary, the surface's words, every footer icon's name, tooltip and glyph, the
primary off at 0 and its click); every action of today's ask dialog, where it is now.

Checks changed or removed, each because the frame moves what it pinned:
- every demo case: an ask is never two columns (`dt-msg`), and has a rail;
- the passage scrolled into view: now checked on the first record of today's dialog with a marked passage (a pin), the
  index read from the column; A15 asserts nothing scrolled;
- the footer's key hints for ⌘Enter: gone, replaced by the primary's keycap and tooltip;
- an ask's column: TEXT is out of every expected order (A15, A6, a closed A15, A9, the candidate A13); the message
  follows the parts in the same column;
- the answer box fitted to a two-column dialog (the free height 280 px and 12 rows, the 4 px hysteresis on the
  instance, the taller dialog's 480, the short column, text scale 1.6's free height and short column, the step's frame
  kept and each ask's own fit, the measures kept by id and redrawn from them): removed, since no ask is drawn in two
  columns; the pure `answerFrame` and `answerMinFrame` checks stay (one added for the free height), and the instance
  now holds the least (190 at 1, 292 at 1.6) whatever is measured, before and after a step;
- one column made wider: it stays one column, nothing fitted; the passage is under the parts, not scrolled to;
- next and previous for an ask: the rail (turn 17's 9) instead of the lane (10, with turn 12's A3); the counter read
  from the rail (`railModel`) instead of the header's "2 of 10"; "drafted" and "answer ready" from the rail entry's
  tooltip instead of the header;
- the candidate: its header's "?", kind and state word → the tile's tooltip and glyph and its rail entry; Promote in the
  rail; Done, Not needed and Ask about this as icons (Not needed and Ask about this were under ⋯); its lane of one and
  of two read from the rail; after Promote, the entry's "open" and the primary pasting;
- the lapsed ask: its header → the tile and the rail entry; Reopen in the rail;
- the archived ask: its header's "archived" → the rail entry; Reopen the rail's primary; More holds Copy the text
  alone (before: no ⋯ and one action); its lane (Question 1, Ask 17, Ask 16) → the rail of the two asks, ⌘↑ stopping at
  Ask 17 (the question is not on it), the open record following Ask 17;
- the cold session's dialog: "2 of 2" from the rail instead of the header.

### 23.5 Not verified

Nothing is seen drawn: the frame's look, the rail's scroll with many asks, the title's cut (whether the TextView takes
the box's `line_height`), the tile's tint, the tooltips over a dialog, VoiceOver's reading, the Defer and More menus
opening upward from an icon, whether 860 px fits, and how near `askSize`'s estimate comes to what Herdr lays out.
`tests/run-all.sh` was not run (the lead runs it after the merge), nor `test_list.mjs`'s check of the panel's call
beyond `test-detail.sh`'s run of it.

## 24. The frame's second round: the outside review's eight fixes (2026-12-08, chartr P-0005.2; branch `p-0005-frame-fixes`)

An outside review of section 23 found no render fault and eight things to fix; this round makes those and nothing
else (the spec as it now stands: `docs/design/Detail.md` 9). Each has checks in `test_detail.mjs` (fix 2 also in
`test_list.mjs`) that fail on main and pass here: the new tests run against main's mod with a non-throwing assert gave
51 failing checks in `test_detail.mjs` and 3 in `test_list.mjs`, covering all eight; nothing fails on the branch.

1. **The body returns to its top on a move.** `detail.js` `retarget`: when the new target is an ask,
   `this.leftScroll.scroll_to_item(0)` (Herdr reveals the first part with the smallest scroll, after the next layout:
   the new ask's). A move to a question asks nothing of it there (its passage is scrolled to as before, 2.3). Rule 7 of
   `test_no_keystrokes.py` still holds (`this.keys.focus()` kept, nothing of its banned list). Checks: "1: …" (⌘↓, the
   footer's chevron, a rail entry: each records a `scroll_to_item(0)` on the body's handle).
2. **Sized for the tallest ask on the rail.** `detailing.js` `railSize(items, {scale})`: the largest `askSize` of the
   asks given (each already between the floor and the ceiling); none: the guess. `detailSpec` takes `p.rail` beside
   `p.item` and keeps both out of the props. `panel.js` `railFor` works the rail out by the dialog's own rule
   (`laneOf`, then `railOf`, both already pure; the archived rows as the panel read them, `archRows`), and `openDetail`
   passes `item`, `rail` and `scale`; so an archived ask is now sized too (before, it opened at the guess). Checks:
   `railSize` and `detailSpec` in the pure half; "2: the dialog sized for the tallest ask on its rail" (the demo
   panel opening the shortest ask of turn 17 with a taller rail-mate); "2: an archived ask's dialog sized for its
   rail"; `test_list.mjs`'s pinned call, `railFor`'s body.
3. **A cut title's text comes back.** `detail.js` `itemParts`: TEXT is drawn for an ask when `titleCut(it.id)`, first in
   the body, its TextView `dt-textbody-<id>` (the title keeps `dt-text-<id>`), with its Copy chip, as before the frame.
   Checks: "3: …" (none before a measure, TEXT once the text is taller than its box, none again when it fits).
4. **Each kind walks its own.** `detail.js` `laneSpot`: a question's lane less the asks (`isAgentAsk` on the store's
   record or the archived one). Checks: "4: …" (the demo's CLOSED made ask, Q2, ask, Q5, ask: next from Q2 and previous
   from Q5 visit the two questions alone; the archived Question 1's next is none). The pointer that two existing checks
   would move was not borne out: the questions' `pos()` checks are in YOUR QUESTIONS, which holds no ask, and the
   archive block checked only the asks' rail; both pass unchanged.
5. **The rail follows the shown ask.** A `ScrollHandle` made in the constructor (`railScroll`), tracked by
   `dt-rail-list` (`views.js` `askRail`), and in `askFrame` a `scroll_to_item(<the current entry's index>)` once per
   target (`railScrolledTo`, guarded as `scrolledTo` is). Checks: "5: …" (the list tracks the handle; opened on the
   second entry, a move to the ninth, a step back to the eighth; once per target, not per draw).
6. **`h_full()`** on `dt-rail` (`views.js` `askRail`) and `dt-ask` (`detail.js` `askFrame`). Checks: "6: …" (the stub
   now records `h_full`).
7. **An alpha only on `#rrggbb`.** `views.js` `withAlpha(color, aa)`: appended only to a colour of exactly `#` and six
   hex digits (and an alpha of two hex digits), else the colour as it is; used by `askTile`'s blocking tint and the
   rail's keycap line. Checks: `withAlpha` on six forms; the tile and the keycap drawn with a theme giving `#rgb`,
   `#rrggbbaa` and `#rrggbb` (the stub now records `border_color`).
8. **Words true to the rail.** `words.js` `railNameWords(lane)` (the rail's accessible name: "This turn's asks" in
   ASKED OF YOU, else "Unconfirmed asks", "Closed asks", "Archived asks", "Deferred asks", "Asks older than a day") and
   `railBarWords(n, of, lane)` ("… closed" in CLOSED and the archived rows, where done is closed, not answered; else
   "… answered"); `detail.js` `railView` passes `railOf`'s lane. `tileWords` puts the facts after a stop, not in
   brackets: "Blocking, a yes or no. Ask 25, turn 12, declared by the agent (tool)". Detail.md 9.5 and 23.3 above now
   say what the code does. Checks: the words' own; "8: …" on the dialogs of A15, A13, A14 and the archived A16; "the
   tile's words never nest brackets" over six origins.

Decisions: the panel's method is `railFor`, not `askRail` (that is `views.js`'s renderer); `railSize` lives in
`detailing.js` beside `askSize`, which still imports nothing; the panel calls `railOf` itself rather than a copy of its
filter, so the dialog and the panel cannot drift; the archived ask's sizing is included in fix 2 because its rail is
the one the dialog will show; a lapsed or closed rail's bar says "closed", a candidate's keeps "answered" (none is ever
done); `withAlpha` also refuses an alpha that is not two hex digits; TEXT keeps its Copy chip (More's Copy the text
stays). `askSize` does not count TEXT in the body when the title is cut: the body scrolls (not in the brief).

Tests: `node tests/test_list.mjs` 749 (was 747); `bash tests/test-detail.sh`: list 749, detail 2242 (was 2167), settings
958, links 476, clip 38, 0 failures; `python3 -I -B tests/test_no_keystrokes.py` 1200, unchanged; `herdr-app check` of
the mod passes, and so does a scratch copy whose main view is the dialog on the demo's A15, A13, A14 and A6 with the
title taken as cut (a bogus method placed after `track_scroll` on the rail list fails that check, so it renders the
frame through there).

Not verified: anything drawn. Whether `scroll_to_item(0)` leaves the body's 12 px top padding above the view (the
typings say "the smallest scroll needed"); whether the rail's reveal lands where it should in a long rail; how the TEXT
section's reappearance one draw after the title's measure looks; the sizes against what Herdr lays out.

## 25. The ask's body (2026-12-08, chartr P-0006; branch `p-0006-ask-body`)

Inside the frame of 23 and 24, an ask's body with no section label: the explanation, the quote line that opens the
whole reply, the body `bodyOf` names, the answer field that grows with its text (the spec as built: `Detail.md` 10).
Built against the brief `chartr/B-01/P-0006/brief.md`; nothing of it is seen drawn.

### 25.1 Where it lives

- `detail.js`: `askParts` (the body, in order; `render` draws it for an ask instead of `leftParts` plus the message),
  `replyHead` (the reply's controls), `toggleReply` and `replyOpen`, `toggleWhole` (`detail:whole`, `whole:<h>`),
  `resumeLines` (out of `itemParts`, shared), `BODIES` (`bodyOf`'s two bodies), `answerSection` (the field: the one
  caller of `attachRow`), `makeAnswer` (the placeholder and `set_auto_grow` from `fieldRows`). `messageParts` has an
  ask's branch (no title, `replyHead` first). `itemParts` draws questions only now (its ask path is `askParts`).
  Removed with the old box: `noteFit`, `fitAnswer`, `frameFor`, `fitOf`, `isFramed`, `twoCol`, `frameH`, `fit`,
  `rowsTold`, `FIT_KEEP`, the `on_size_change` of both `dt-left`s; `noteWidth` notes the width alone.
- `views.js`: `answerBox` (the field's frame: the note icon, the textarea, `o.attach`, Paste answer as an icon; `o.chips`
  under it), `attachRow` (returns `{chips, attach}`: the chips row only when an image is attached, the attach control an
  icon), `quoteLine` (new), `iconButton` (`o.size`, `o.on`).
- `detailing.js`: `ANSWER_FIELD`, `fieldRows`; `FRAME` and `askSize` for this body; `ANSWER_BOX`, `answerRowPx`,
  `answerMinFrame`, `answerFrame`, `answerRows` removed. It still imports nothing.
- `words.js`, right after the frame's words: `BODY_WORDS`, `fieldTip`, `attachTip`.
- `body-choice.js` (`choiceBody`) and `body-checklist.js` (`checklistBody`), new, not engine files; each imports
  `listing.js` and `views.js`, and only `detail.js` imports them.

### 25.2 UI methods

None the mod did not already call. `set_auto_grow` (`gpui-kit.d.ts` 21551, `set_auto_grow(min_rows: number, max_rows:
number): void;`) was already the Conclude editor's; `herdr-app check` ran it on the answer field (a probe that called a
method no textarea has right after it failed the check, and one without the `try` around it passed). `iconButton`'s
new `o.on` uses `bg` and `text_color`, as before.

### 25.3 Decisions (the brief left them open, or the code made them)

- The quote line's text is plain text cut by `truncate`, not a markdown TextView (one line with an ellipsis needs a
  plain element: 22.4); its links open in the reply's marked passage, and its tooltip is the quote whole.
- The reply opens in place under the quote line (a disclosure), before the body and the field, with its passage
  brought into view once per open; it closes on every move. The alternative, under the field, keeps the field in
  place but puts the reply after the answer it explains.
- The reply's controls are words (chips: around, whole, Go to anchor, three Copy actions), because no icon exists for
  them and the icon set is not this piece's to grow; they are drawn only while the reply is open. The Copy of the
  explanation (WHAT TO DO's Copy before) is among them, so no Copy the body had is lost.
- No label on any part of an ask's body, beyond the four the brief names: RESULT, QUESTIONS ABOUT IT, UNCONFIRMED and
  ARCHIVED went too (and the "archived" badge), because the brief's done-when is "no section label on the surface" and
  an open ask can carry a result (raised again, deferred) and questions; their own words say what they are. A
  question's sections keep their labels.
- The foot line ("Ask 15 · declared by the agent · blocking · turn 17 · #hash") is gone from an ask's body: the tile's
  tooltip says all of it but the passage's hash, which is on no surface now. A question keeps its foot line.
- Paste answer stays (a per-ask paste is not in the brief's "gone" list), as an icon in the field, off until there is an
  answer, so the field keeps its width as the person types.
- The attach control is the Paste image control moved into the field (the clipboard's image): `attachRow` builds it,
  so `pasteImage(` stays where rule 16 pins it. Its tooltip says what the hint said about images.
- The old hint's words went to the field icon's tooltip (`fieldTip`: what the field is, ⌘Enter and Enter, that only the
  paste reaches the agent and that Done only records), and its image clause to the attach control's (`attachTip`).
- A checklist with choices too (a confirm's Yes and No, or options of its own): the checklist body draws today's chips
  after its lines, so the stub loses no way to answer the dialog had; the next piece decides what such an ask shows.
- A free ask's field starts at three rows (the brief); when `bodyOf` changes while the dialog is open (a store reload
  that adds options), the field keeps the rows it was made with until the next move.
- `askSize` counts the field at the rows its draft already takes (up to eight) and not the reply; with this shorter body
  most asks open at the floor, 430 px.

### 25.4 Tests

`bash tests/test-detail.sh`: list 749, detail 2353 (was 2242), settings 964 (was 958: its per-file text-size checks
cover the two new files), links 476, clip 38, body-choice 29 (new), body-checklist 39 (new), 0 failures.
`python3 -I -B tests/test_no_keystrokes.py`: 1220 checks (was 1200: its per-file rules scan the two new files; no rule
changed). `herdr-app check` of the mod from the worktree passes, and so do twelve scratch copies (outside the repo and
Herdr's home) whose main view is the dialog on a demo ask: A6 (free), A15 (a choice; and with a checklist of three
lines), A13 (a candidate), the archived A16 and A9 (a confirm's Yes and No), each with its reply closed and open, A15's
whole too; a method no element has, placed in `askParts`, fails that check, so it builds the body.

New checks: the quote line (its text, tooltip, icons, the chevron's words and pressed state, opening and closing, the
passage brought into view once per open, closed on a move); the body's order for a choice, a checklist, a free ask, a
closed ask; no label on it (A15, A7, A9, A5, A13, A14, and per case); the explanation (markdown, linked, selectable,
muted); the checklist's lines numbered; the field (its icons, its tooltip words, no height of its own, raised, the
attach control and Paste answer in it, Paste answer off until an answer); the reply's controls and each Copy, Go to
anchor in it and not on an archived record; `detail:whole` and `open: "whole"` opening the reply; `fieldRows`,
`ANSWER_FIELD` and `askSize`'s rows; the two bodies' own files.

Checks changed or removed, each because this piece moves what it pinned:
- `askSize`: "a longer summary", "more checklist lines", "a second row of choices", "the title", "closed or candidate",
  "archived", "the text scale" now on an ask with an explanation of eleven lines (a bare ask now opens at the floor, so
  no part showed); "a yes or no (its two chips): taller than a free one" removed (a free ask's three-row field is as
  tall as a confirm's chips and one-row field); new ones pin the field's rows.
- The demo cases' words: A15's "OPTIONS", "ANSWER" and "THE MESSAGE · turn 17", A7's "RESULT", A5's "QUESTIONS ABOUT IT"
  and A13's "UNCONFIRMED" became checks that no label is drawn (A5 shows its question's text, A13 its words).
- "A15: its passage is the marked block" and "nothing scrolled": the passage is checked once the reply is opened.
- The answer box: "no auto-grow" and "eight rows at first" became auto-grow from one row to eight and the placeholder;
  "its hint names ⌘Enter and Enter" moved to the field icon's tooltip.
- The ask's body block (WHAT TO DO, OPTIONS, the groups above and below, QUOTE and the foot below the box, the frame at
  190 px and 292 at 1.6, the textarea's height, Paste answer and the hint in the row under the box, the measures and
  their 32-item cache, the pure `answerFrame`/`answerMinFrame`/`answerRows` checks): rewritten for the new body; the
  fitting checks removed with the code.
- A9's "above: OPTIONS" and "the section's title", "a provide with options: OPTIONS too", "a decide with none: no
  OPTIONS": the choice body's element instead of the section.
- The image: "the row under the box: Paste image, no chip yet" and "the hint" became: no row until an image is attached,
  the attach control in the field, the image clause in its tooltip. Every route's checks pass unchanged.
- Every action of today's ask dialog: the Copy chips, around and whole are checked in the reply once it is opened, with
  Go to anchor there.
- The title cut (fix 3): TEXT is the body's first part (`dt-left`'s, no `dt-above`), with no label and no Copy.
- The candidate: "UNCONFIRMED is the first section ... then its Yes and No", "no ANSWER section ... no measured
  groups", "where the box would be" (it was before `foot-`), "the foot line names no level", "then ANSWER, no
  UNCONFIRMED"; the lapsed one's "RESULT" filter and "no level in the foot": the new ids, no foot line.
- Links: the demo and the live message are read once the reply is opened; `dt-quote-<id>` (now plain text) is replaced
  by `dt-summary-<id>` among the TextViews that take link clicks.
- The archive: "marked ARCHIVED" is the label for a question and the archive file's words for an ask; the summary is
  `dt-summary-<id>`; the message's link is read with the reply opened (and no Go to anchor there).

### 25.5 Not verified

Nothing is seen drawn: the field's one row beside its 30 px icon slots, `set_auto_grow` growing it live as lines are
added, the quote line's cut at each text scale, the reply opening in place and its passage brought into view, the
tooltips over a dialog. `tests/run-all.sh` was not run (the lead runs it after the merge).

## 26. The list for orienting: a card for what blocks you, one line for the rest (2026-12-08, chartr P-0011; branch `p-0011-list-rows`)

An ask in its turn's group is drawn as its request alone: a card of up to two lines when it blocks, one line
otherwise, a tick when it is answered, a checklist's segments under it; its handle, pill and state word move into its
tooltip and accessible name; no row pastes. The spec as built: `docs/design/Detail.md` 11. Built against the brief
`chartr/B-01/P-0011/brief.md`; nothing of it is seen drawn.

### 26.1 Where it lives

- `listing.js`: `askLook(it, threshold)` ("card", "line" or null; where a row is drawn stays `placeOf`'s);
  `rowModel` gains `look`, `tick` ({tip} or null), `bar` ({of, filled, tip} or null) and `name` on every model (null
  on the rows that keep today's look), and for a card or a line a tooltip that opens with the words; `quick.paste`
  is gone (no row pastes); `ROW` gains `cardLines` (2) and `cardLineH` (18).
- `words.js`, beside the list's own words (after `dismissedByWords`): `askRowWords`, `askRowName`, `TICK_DRAFTED`,
  `TICK_SENT`, `checklistBarWords`. `askRowWords` reads `KIND_WORDS` (the frame's) at call time, so the tile and the row
  say a kind alike.
- `panel.js`: `listRow` hands a model with a look to `askRow`; `askRow`; `noteCut` and `rowCut` with `this.cutFit`
  (the card's two measures by item id, the newest 200 kept); the row's Paste button and its `L`/`ses` gone from
  `listRow`; the header comments. It imports `icon` (as `frameIcon`), `iconButton` and `withAlpha` from `views.js` and
  `FRAME_WORDS` from `words.js`.
- `views.js` is unchanged. The dialog's two-line cut is not a helper but instance state (`detail.js` `titleFit`,
  `noteTitle`, `titleCut`), so there was nothing to move; the panel keeps its own (`noteCut`, `rowCut`) the same way,
  and `detail.js` (another builder's this round) is untouched.

### 26.2 UI methods

None new to the mod. Every method `askRow` calls was already called in it on main (checked against `panel.js`,
`detail.js`, `views.js`, `host.js`, `capture.js` and `settings.js`), among them `on_size_change` (detail.js, host.js),
`line_height`, `right`, `bottom` (detail.js), `role` with "button", "image" and "progress_indicator" and
`accessibility_label` (views.js). `herdr-app check` built each (26.4).

### 26.3 Decisions (the brief left them open, or the code made them)

- Which rows. The brief names "an agent ask that is open and counted". A turn's group also holds an ask whose answer
  landed (status answered, until the reply ends) and one rejoining. Kept in today's row, the group would flip to
  handles and pills the moment the person pastes the sheet and flip back at the turn's end; so they are lines too
  (`askLook`), ticked once answered. A blocking ask whose answer landed is a line, not a card: it no longer blocks.
  An answered ask below the threshold stays in its fold, unchanged, as the brief's unchanged folds say.
- The tick's two words. The brief gives "Answered, not pasted yet" for an answer or a draft. That is true of a draft
  the sheet will carry; for an answer the sheet already took it is not, so that tick says "Answered, sent to the
  agent". When to tick is the dialog rail's rule (`railDone`: answered, or a draft not blank), so the list and the
  rail tick the same asks, including an ask reopened with its landed answer still as its draft (the sheet would carry
  it again; today's row showed Paste for it).
- The tick on a card too. The board's card had none; the brief's goal says the tick tells which are answered, and a
  blocking ask can be drafted. A blocking checklist ask's card has the segments too.
- The request's weight on the card: today's (regular), as the brief says, not the board's 600; its size today's
  12.5, not the board's 13, so a card and a line read alike.
- The segments' words: "0 of 3 answered" (as the rail's bar says "3 of 7 answered"), not the board's "0 of 4 filled".
- `quick.paste` removed from the model rather than kept false: no row has the button, and a field nothing reads would
  mislead. `words.js` `stageLabels(...).quick` ("Paste" / "Copy"), the button's label, is now read by nothing; it is
  left in place because the dialog's builder may be changing `stageLabels` this round. The `copy-answer:<handle>`
  command still pastes one answer (scripts).
- Done on a card or a line is `iconButton` bare (24 px). A line's first line is `max(t.ts(26), 26)` px and a card's
  column at least 24, so neither grows when Done shows on hover. Done sits before the tick's column, which stays at
  the right edge so ticks line up.
- The card's states: its outline takes the blocked colour whole when hovered or its dialog is open, and the accent on
  the cursor, whose background is selected; the "…" is drawn on whichever background the card has (a hover changes
  only the outline, so the "…" never sits on the wrong colour).
- The accessible name of a card or a line (`role("button")`) is the request, then the tooltip's words; not asked for,
  added because the marker's meaning is otherwise in a tooltip only.
- The inset. The board aligned the card's diamond with the rows' markers (12 px both); a line keeps the panel's 6 px,
  as every other row in every lane has it, and the card's padding is 10 (plus its 1 px outline).
- The demo has no checklist ask; `fixtures.js` is outside this piece, so the demo shows no segments until a later
  piece adds one (the check below added one in its scratch copy only).

### 26.4 Tests

`node tests/test_list.mjs` 841 (was 749); `bash tests/test-seams.sh` 240, unchanged (section i: every counted ask
drawn as `row-<id>`, the lane's count, the chip and `open_asks` agree, at needed and blocking); `node
tests/test_corpus.mjs`: 53 cases at 15, 53 passing; `python3 -I -B tests/test_no_keystrokes.py` 1200, unchanged;
`herdr-app check` of the mod from the worktree passes, and so does a scratch copy (outside the repository and Herdr's
home) with `FORCE_DEMO` on, a checklist added to the demo's A8, A15's card taken as cut (its measures seeded) and A5
hovered: its `--print-spec` holds the cards of A6 and A15 (A15 with its "…"), A5's line with Done and its tick
("Answered, not pasted yet"), A7's answered line with its tick ("Answered, sent to the agent") and A8's line with its
three segments; a second run with A15 hovered built Done on the card. `test_detail.mjs` and `test_settings.mjs`, which also draw the panel, were not run (the brief named
the four above).

New checks in `test_list.mjs`: `askLook` and the model of a blocking ask with a short and a long request, a legacy
`blocking: true`, a needed one, raised again, a promoted suggestion, a kind with no words and none, a drafted one (on a
card too), a blank draft, a reopened one with its landed answer, an answered one (blocking too), rejoining, a checklist
ask (on a card too, and drafted), a suggestion, a needed ask below a blocking threshold, an optional one at threshold
optional, deferred, closed, lapsed, archived and a question (all unchanged), each tooltip's first line and the name;
the words; `askRow` as text (no handle, pill or state word; its id; tooltip and name; the tick; Done; the cut; the
segments), `rowEntry` one entry per row, no `qpaste` or `copyAnswer(` left in `listRow` or `askRow`; `noteCut` and
`rowCut` evaluated from the source.

Checks changed, each because the change moves what it pinned:
- the model's fields: `look`, `tick`, `bar` and `name` added;
- every `quick` deepEqual (an open ask, one with an answer, answered and deferred with a draft, closed, a suggestion,
  questions, pins, branches, candidates, a lapsed and a reopened one, the archived rows): `{done, promote}`, the
  `paste` key gone; "an answer ready: Paste" now "Done, no Paste on the row";
- "Paste shows only where the word is answer ready": the state word stays "answer ready", now said in the tooltip;
- the tooltip of an open ask (text then quote; the 300 and 120 cuts; the summary's line): its words first, so each
  line index moves by one; the summary's old order kept by a new check on a suggestion;
- drafted on an open row: "shown as Paste" is now the tick; "still no Paste on a suggestion" is now "no look, no tick";
- the archived record made live again: its "quick actions back" (Paste) is now Done, a line and its tick;
- `ROW`: `cardLines` and `cardLineH` added.

### 26.5 Not verified

Nothing is seen drawn: the card's outline at 40 %, the cut at two lines (whether the box takes `line_height`, where the
"…" falls), the tick's colour in the owner's theme (the check's theme gave `done` a blue), the segments' track against
a hovered row, Done appearing without moving anything, the tooltips and VoiceOver's reading, and how a card sits
beside the turn's sheet line, which is the next piece's.

## 27. The turn's paste block and one line for the quiet folds (2026-12-08, chartr P-0013; branch `p-0013-paste-line`)

A turn's asks end with a thin bar and the dialog rail's own Paste button, nothing beside it; everything quiet (the
candidates, OLDER THAN A DAY, DEFERRED, CLOSED and its archive) is behind one closed line at the bottom of ASKED OF
YOU, in place of the footer; the threshold menu left the panel for the settings dialog. The spec as built:
`docs/design/Detail.md` 12. Built against the brief `chartr/B-01/P-0013/brief.md`; nothing of it is seen drawn.

### 27.1 Where it lives

- `listing.js`: `sheetModel({rows, below, paste, terminal})` (the block's bar and button), `quietOf(items, {threshold,
  now, archived})` (the quiet line's counts and words, by placeOf), and `ticked`, the tick's rule, which `rowModel`
  now reads too, so the bar and the ticks cannot drift apart. `ROW.sheetHowMinW` is gone.
- `words.js`, after the list's own words (`checklistBarWords`): `sheetBarWords`, `sheetButtonTip`, `SHEET_NOTHING`,
  `QUIET_PARTS`, `quietLineWords`, `quietFoldWords`, `QUIET_TIP`, `QUIET_FOLD_TIPS`. `sheetButtonTip` reads
  `stageLabels` and `FRAME_KEYS.paste` at call time; the button's label and keycap are the dialog's own
  (`primaryPasteWords`, `PRIMARY_KEYCAP`), read through `sheetModel`.
- `views.js`, after `askRail`, which is unchanged: `shareBar(t, id, share, tip)` and `primaryButton(t, p)`, askRail's
  bar and primary button as parts of their own, the same code (test_list.mjs holds them line for line).
- `panel.js`: `pasteBlock`, `pasteKey`, `cursorTurn`, `quietLines`, `quietShown`, `toggleQuiet`, `openQuiet`,
  `archivedNow` (the archived count and rows as known, read nothing; `archivedLines` reads it too); `this.quiet` and
  `this.quietShut`; the commands `quiet` and `btw`; `unconfirmed` and `archived` open the quiet line; `menu:threshold`
  opens Settings; `footer`, `thresholdMenu`, `menuButton`, `this.dd`, `ddShut`, `ddFocus` and the `Popup` import are
  gone.
- `detail.js`, `detailing.js` and `askRail` are untouched (another builder's this round).

### 27.2 UI methods

None new to the mod. Every method `pasteBlock`, `quietLines`, `shareBar` and `primaryButton` call was already called
in it on main (`askRail` calls each of the block's, `w` with a percent string included; `border_t`, `mt`, `relative`,
`role` and `accessibility_label` are the footer's, the sug line's and `askRow`'s). The panel's drawing in
`test_detail.mjs` refuses a method gpui-kit.d.ts does not name, and `herdr-app check` built each (27.4).

### 27.3 Decisions (the brief left them open, or the code made them)

- Where the quiet line sits. The board pins it at the panel's bottom; the brief says "at the bottom of ASKED OF YOU".
  It is the last line of the list, after the lane, drawn whether the lane is open or folded (as the footer was, so
  closed items stay reachable with the lane folded): its folds then open under it, and it is an entry of the cursor,
  which a line outside the list could not be. The cost: it scrolls with the list, where the footer stayed in view.
- What opens. "Opened, it shows the folds the panel has today": each fold stays a fold, a line of its own closed or
  open as the person left it (`this.folds`, `uncOpen`, `archShown` unchanged), rather than every part's rows at once,
  which could be hundreds of candidates and closed items. So seeing CLOSED takes the quiet line once and its fold once;
  the folds' states persist across sessions as the footer's did. The footer's three folds become cursor entries
  (`fold:<key>`), which they were not.
- Which parts are drawn. Only those that hold something (the board's words say only those); CLOSED also while the
  archive holds the session's rows, since its archived line lives under it. With nothing behind it, no quiet line.
- The archive in the words: "3 archived" is said, since those rows are behind the line too; the count is the archived
  line's (the store's `session.archived`, or the rows read).
- Its state: the person's, every session (`this.quiet`), as the footer's folds were. A session whose OLDER THAN A DAY
  opens on its own (cold, or back within a day: `olderAuto`) has its quiet line open on its own too, unless shut for
  that session (`quietShut`), or the rule that a cold session's older items show at once would be hidden behind it.
- The commands: `unconfirmed` and `archived` also open the quiet line, so what they open shows; `quiet` is new, for
  scripted looks. Closing the candidates' line leaves the quiet line as it is.
- The candidates' light: while the quiet line is closed a new candidate lights the quiet line (`quiet-glow`), since
  the "unconfirmed (N)" line it lit is not drawn then.
- The bar's asks: the turn's cards and lines, ticked by the tick's rule (answered, or a draft that is not blank). So
  an ask whose sheet landed counts as answered on the bar while the button no longer pastes it, and the bar never
  disagrees with the ticks above it. The brief's "the turn's open asks" was read as the asks drawn there: counting
  only status open would empty the bar the moment a sheet lands. Answers typed on asks below the threshold ride the
  sheet (the button counts them) but are not on the bar. No bar when the turn has no card or line.
- The keycap. The brief gives the button the rail's keycap; in the list ⌘Enter did nothing (`btw` was in
  `PANEL_IGNORES`), so a keycap would have been false. `pasteKey` makes it true, guarded by the list's own focus handle
  so the capture box's and the dialog's ⌘Enter stay theirs. It pastes the cursor's turn, else the newest with an
  answer. A departure in that the brief did not ask for a key; it is the smallest change that keeps the keycap honest.
- The words of the button: the dialog's own ("Paste N", ⌘↵, `primaryPasteWords`, `PRIMARY_KEYCAP`), its name the
  whole action ("Paste 2 answers"), its tooltip what the old line's words said ("pasted into the prompt, never sent"),
  so nothing that was on the surface is lost; off, "No answer waiting to paste: open an ask to type one or pick an
  option", since in the list nothing is typed (the dialog says "Type an answer or pick an option first").
- The threshold. `menu:threshold` opens Settings (the brief). `threshold:<level>` is kept as a script's way to write
  `extract.threshold` (the build notes record it in use), through the same compare-and-swap writer as the settings
  dialog; the brief's "one place" read as the one place a person sets it. `menu:off` closed the panel's menu and now
  does nothing. The panel's menu code had no other user and went with it.
- `ROW.sheetHowMinW` removed with its three checks: nothing else read it.
- Placement inside the block: the bar and the button keep the rows' 6 px inset (as the card's note in 26.3 keeps the
  panel's inset over the board's 12).

### 27.4 Tests

`node tests/test_list.mjs` 954 (was 841 at 6bbfbf1); `bash tests/test-detail.sh`: list 954, detail 2319, settings 959,
links 476, clip script 38; `bash tests/test-seams.sh` 240, unchanged (section i: every counted ask drawn as
`row-<id>`, the lane's count, the chip and `open_asks` agree, at needed and blocking); `node tests/test_corpus.mjs`: 53
cases at 15, 53 passing; `python3 -I -B tests/test_no_keystrokes.py` 1200, unchanged; `herdr-app check` of the mod from
the worktree passes, and so do two scratch copies (outside the repository and Herdr's home) with `FORCE_DEMO` on: one
as shipped (the quiet line closed, turn 17's block at some answered: "2 of 9 answered", "Paste 1", on), one with the
quiet line, its folds, the candidates' line and the archived rows open and A5's draft and A7's sent answer taken out
of the fixture (none answered: "0 of 9 answered", "Paste 0", off, half opacity, no click); each `--print-spec` holds
the block's bar, button and keycap and the quiet line's words and folds as 12 describes.

New checks in `test_list.mjs`: `sheetModel` at some, none, all, and all answered and sent, with paste into the prompt
on and off, no pane, a suggestion's answer, only answers below the threshold, a ghost row, a blank draft, rejoining,
nothing given; the bar against the rows' ticks; the words; `pasteBlock`, `pasteKey` and the `btw` command as text;
`cursorTurn` evaluated from the source; `shareBar` and `primaryButton` line for line as askRail's; the threshold menu
gone (no menu code, the head's extra null, `menu:threshold` opens Settings, `menu:off` nothing, `threshold:` kept, the
tooltip); `quietOf` with every part and each alone, nothing, a needed ask below a blocking threshold, bad counts; the
words; `quietLines` as text; `quietShown`, `toggleQuiet` and `openQuiet` evaluated from the source. New checks in
`test_detail.mjs` (the panel drawn through its recording stub): the quiet line closed by default with no candidates'
line, opened by a click, by Enter and by `archived`, its words, name and tooltip, a line per part in order and each an
entry, CLOSED opened by Enter with its archived line, deferred by a click, closed again, each part emptied in turn
and then no line at all, the light on the quiet line while it is closed; turn 17's block at some, none and all
answered and with paste off (its words, the bar's name and tooltip against the ticks, the button's name, tooltip and
click, the full bar), a click and ⌘Enter pasting (only with the list's keyboard, the cursor's turn, else the newest),
no menu drawn, `menu:threshold` opening Settings.

Checks changed, each because the change moves what it pinned:
- `test_list.mjs`: `ROW` without `sheetHowMinW`; the three sheet-line checks (the row wraps, the words keep
  `sheetHowMinW`, its range) replaced by the paste block's; the candidates' fold "after the turn groups, inside ASKED OF
  YOU, before the footer folds" now behind the quiet line, after the turn groups; "the folds pick by placeOf, title and
  key unchanged" now in `quietLines` (no titles); "the footer's counts are placeOf's" now `quietOf`'s; the age-rule
  check runs over `quietLines` and `quietOf` in place of `footer`; the `unconfirmed` command check also holds that it
  opens the quiet line.
- `test_detail.mjs`: the candidates' demo block opens the quiet line first (the candidates' line is behind it now),
  and draws before Enter on `unc`, since the line's entry exists only once the quiet line has been drawn open; the A3
  block's "older than a day (0)" in the footer is now no OLDER THAN A DAY line behind the open quiet line; the archive
  blocks' `mkPanel` and demo panel open the quiet line with CLOSED; the cold session's "OLDER THAN A DAY (2)" (a
  section title the footer's open fold drew) and "older than a day (2) ▾" (the footer's text) are now the fold line's
  "older than a day (2)" with its rows drawn and the quiet line open on its own.

### 27.5 Not verified

Nothing is seen drawn: the block's spacing under a card or a line, the bar's 4 px against the raised track in the
owner's theme, the button's keycap on the solid colour, the quiet line's 1 px line and chevron, how the open folds
read under it, and VoiceOver's reading of any of it. Not tried: whether ⌘Enter reaches the panel while its list holds
the keyboard (the `mod:ledgr` section is assumed active for the panel as for the dialog). Stale words outside this
piece's files, left for the lead: `main.js`'s command list (`menu:threshold`, `menu:off`, `threshold:`),
`settings.js`'s and `reader.js`'s headers ("the panel's threshold menu"), `writer.js` 728 ("the threshold menu"),
README.md (55, 120: "Paste N answers in the list" and "Paste on its row", 158: "also on the lane head's menu"),
RECIPE.md (66-67: the menu's words), and Detail.md 1.10's table (`menu:threshold`, `menu:off` as "panel, unchanged").

## 28. Answers as cards, and the draft's head (2026-12-08, chartr P-0007; branch `p-0007-answer-cards`)

An ask with choices is answered by picking a card: the option's label, under it what choosing it leads to, a star on
the one the agent recommends; a confirm with none shows Yes and No the same way. A picked card is the first line of
the answer's draft and the answer field shows and edits the rest, through one seam every body can own a head by (the
spec as built: `Detail.md` 13). Built against the brief `chartr/B-01/P-0007/brief.md` and the lead's addition (the
seam, so the checklist piece can plug into it); nothing of it is seen drawn.

### 28.1 Where it lives

- `body-choice.js` `choiceBody`: the cards (rows of two, `card`), replacing the stub's chips. It reads the choices
  from `listing.js` `choicesOf`, the consequences from `detailing.js` `leadsOf`, the picked label from the dialog's
  `answerHead` (a host without one: `draftParts` of the draft), and a click calls the dialog's `pickChoice`. It no
  longer imports `optionChips` (the checklist's stub still draws them).
- `detailing.js` (still importing nothing): `choiceLabels` (choicesOf's options read here, with its own copy of Yes
  and No), `leadsOf`, the seam (`SPLITTERS`, `choiceSplit`, `plainSplit`, `draftParts`, `draftJoin`), `FRAME`'s card
  numbers, `cardsHeight` and `askSize`'s use of them (the field's rows from the draft's rest).
- `detail.js`: `fieldHead` (the head the field's text follows), `makeAnswer` (the field made with the rest; its change
  handler joins the head back, ignores a field left behind), `splitDraft`, `answerHead`, `unbreak` (the break looked
  for in the field's text), `setDraft` (a whole draft split for the field), `pickChoice` (a card's click: pick or take
  back), `pickOption` (a command's pick), `setHead` (the draft with a new head, refused past the limit); `retarget`
  clears `fieldHead`; `detail:pick:<n>` and `pick:<h>:<n>` call `pickOption`.
- `words.js`, directly after `BODY_WORDS`: `CARD_WORDS` (`recommended`, `picked`), `cardName`, `pickNoRoom`.

### 28.2 UI methods

None the mod did not already call. The cards use `p`, `gap`, `rounded`, `border_1`, `border_color`, `bg`, `flex_1`,
`min_w`, `items_stretch` (detail.js), `items_start`, `font_semibold`, `size`, `justify_center`, `role`,
`accessibility_label`, `tooltip`, `cursor_pointer`, `hover`, `on_click` and `views.js` `icon` (`star`, `done`, both
already in `icons/`). No `Toggle`, no `rounded_full` (the disc is `size(18).rounded(9)`, as the rail's discs are drawn).

### 28.3 Decisions (the brief left them open, or the code made them)

- The head's rule. The lead's: the draft's first line when it is exactly one of the choices. Taken, with one refinement:
  a first line that is a choice followed by a line break and nothing ("Yes\n") is no head, because read as one it
  joins back as "Yes" and the break is lost. With it, `draftJoin(draftParts(d))` is `d` for every string, not only for
  drafts `draftJoin` made. Exact match, so " Yes", "yes" and "Yes " stay typed text (the stub's chips matched the
  trimmed draft; a draft " Rye " showed that chip chosen and now picks nothing, losing no character).
- The field's head is the dialog's (`fieldHead`), not re-read from the draft at every change. Re-reading would double a
  label typed by hand: with "Thursday night" typed into an empty field, the draft "Thursday night" re-read gives head
  "Thursday night" and rest "", and the next keystroke would join "Thursday night\nThursday night!". So the head
  changes only with the field's text: at its making (the draft's own head), by a pick, or by a whole draft written
  (`setDraft`, which keeps the field's head when the draft still begins with it, and keeps no head when the field had
  none, so nothing jumps out of the field under the caret). The cards draw the dialog's head (`answerHead`); a typed
  label is the field's until the field is made again, when the stored draft decides (the same answer either way).
- A pick past the limit is refused with a word (`pickNoRoom`), not cut: a cut takes the end of what was typed, and a
  pick should never cost typed words. Typing past the limit is cut as before, on the whole draft, the head kept.
- Commands pick, clicks toggle: `detail:pick:<n>` twice leaves the card picked (a script's pick is idempotent, as the
  old `setDraft` was); a click on the picked card takes it back (the brief). On a body that is not a choice (a
  checklist with options) the commands keep the old meaning (the option is the whole draft), because a head there
  would be in the draft with no card to show it.
- A card is a plain element announced as a button, with its state in its accessible name ("…. Picked"), not a
  `Toggle`: every control of the frame is built that way (`iconButton`, the rail's entries), a `Toggle` needs a wrapper
  for a tooltip (22.3), and the test stubs of `gpui-base` (`test_detail.mjs`, `test_settings.mjs`, which imports
  `detail.js`) export no `Toggle`: a named import of it would fail to load in both, and `test_settings.mjs` is not
  this piece's. The cost: VoiceOver reads the state as words, not as a pressed state.
- The tick sits inside the card at the end of the label's line, as the board draws it, not hanging out of the corner
  (22.5's sketch): nothing to clip in a scroll area.
- Not pickable: a candidate, a closed or dismissed ask, an archived record (the stub's rule, `isClosed`, `archiveFile`,
  unconfirmed), and a host with no `pickChoice`. Drawn the same, with no click, hover or button role; the card its
  draft names is drawn picked (an archived A16 shows "the read replica").
- `leadsTo` is used only when it is as long as the options (Asks.md 16.4) and has at least one non-empty line; a
  confirm's implied Yes and No never take it.
- An odd last card keeps a card's width beside an empty cell; a row's cards are stretched to one height.
- The seam's splitter for a body with no head (`plainSplit`) keeps a head given to `draftJoin` on a line of its own
  rather than dropping it: should `bodyOf` change while the dialog is open (a store reload that removes the options),
  the head stays in the draft.
- A change from a field that is no longer `this.answer` writes nothing. Before, such a change wrote its own ask's whole
  draft, harmless; with heads it could join one field's text to no head and drop the card's line.
- `askSize`: the cards' numbers estimate a card 276 px wide (the body's 564 px less a 12 px gap, halved), its label
  at 24 characters a line beside the star and the tick, its consequence at 36; chars per line are not scaled with the
  text, as the explanation's are not.

### 28.4 The seam, for the checklist piece

```js
// detailing.js
export const draftParts = (it, draft) => /* {head: string, rest: string} */;
export const draftJoin = (it, head, rest) => /* string */;
const SPLITTERS = Object.freeze({ choice: choiceSplit, checklist: plainSplit, free: plainSplit });
// a splitter: { parts(it, d /* a string */) => ({head, rest}), join(it, head /* string */, rest /* string */) => string }
```

The checklist piece defines its own splitter in `detailing.js` (pure: it may read the item's fields, not import
`listing.js`) and puts it in the `checklist:` entry of `SPLITTERS`; nothing in `detail.js` changes. It must keep the
three rules `test_detail.mjs` holds on every splitter (the loop over `DRAFTS` near the pure `bodyOf` checks: add its
item there): `draftJoin(it, "", r) === r`; `draftJoin(it, draftParts(it, d).head, draftParts(it, d).rest) === d` for
every string; and a head it owns, put in with any rest, comes back out with that rest. The dialog then shows its rest in
the field and keeps its head in `fieldHead`; its body reads the head with `host.answerHead(it)` and writes a new head
with `host.setHead(it, head, cx)` (the field's text kept, refused past the limit). `setDraft` (whole drafts: images,
`detail:answer`) keeps a field's head when `draftParts` of the new draft gives the same head. `askSize` counts the
field's rows from `draftParts(it, draft).rest`.

### 28.5 Tests

`bash tests/test-detail.sh`: list 841 (839 at 1e5cbbd), detail 2764 (2353), settings 966 (950), links 476, clip 38,
body-choice 86 (29), body-checklist 39, 0 failures. `python3 -I -B tests/test_no_keystrokes.py`: 1220, unchanged (rule
16's `this.pathsIn(id, before, v, cx);` kept word for word: `v` is the whole draft). `herdr-app check` of the mod from
the worktree passes (the scheduler warning it printed before), and so do seven scratch copies (outside the repo and
Herdr's home) whose main view is the dialog on a demo ask, the demo's A15 patched per case: two options with
consequences and a recommendation, three, four with consequences on two, a card picked (a draft "Thursday
night\nafter the backup finishes"), the confirm A9's Yes and No, the candidate A13, the archived A16; each case fails
the check with a method no element has put in the card, and the picked, the archived, the two-option and the four-option
cases fail it with one put in the tick, the tick, the star and the consequence's line, so the check reached each.

New checks. `test_body_choice.mjs` (rewritten for the cards): one row of two, three (two rows, an empty cell), four,
five; each card's label and consequence, consequences on some only, `leadsTo` not matching the options or blank (none
drawn), squashed; the star, its tooltip, name, icon and colour; none picked, the picked card's line, background and
tick, its tooltip and the card's name; the head from `answerHead` or, without it, from the draft (eight drafts); a click
to `pickChoice` with the label, the click stopped; Yes and No for a confirm with none, no star, no consequence; a
candidate, a closed, a dismissed, an archived ask and a host with no `pickChoice`: no click, no button; no choices:
nothing; the words and their place in `words.js`; every size scaled; detail.js's wiring, no `optionChips`.
`test_detail.mjs`: `choiceLabels` held to `choicesOf` and to `YES_NO`; `leadsOf`; `draftParts` on thirteen drafts of a
choice, a confirm's, a free ask's and a checklist's; `draftJoin`; the three rules over nineteen drafts for four bodies;
`askSize`'s cards (the numbers, a second row, four as three, a consequence's gap and line, a row as tall as its
tallest card, a wrapped consequence and label, a mismatched `leadsTo`, a confirm as two options, the text scale, a
checklist's chips as before, the field's rows from the rest); the dialog: type then pick, another card, unpick, pick
then type, an Enter, a label typed by hand never doubled, `detail:pick` twice, `detail:answer`, the sheet, ⌘Enter's
stray break with a card picked (`unbreak` and the one after the paste), the cut at 4,000 with a card, a longer pick
refused there, unpick and pick again at the limit, an image's line with a card (`attachWritten`, Remove, with words and
without), the demo's path left as text, a move along the rail and back, a field left behind writing nothing, a
retarget, and live: a drop and a pasted path with a card picked (copied in, under the card's line), a path into an
empty field under a card, Remove; closed and reopened (the whole draft posted and handed to the panel, reopened with
the card picked and the words in the field, nothing rewritten).

Checks changed, each because the cards replace the chips:
- the demo A15's option click (`dt-opt-…-1`) is a card's (`dt-card-…-1`), and "the option fills the answer field"
  is now the field empty with the card as the head;
- `detail:pick:1`'s "the answer field holds the option" is now the draft holds it and the field is empty; and
  `detail:answer`'s draft is shown in the field with no card picked;
- the choice body's element: `dt-opts-<id>` is now the row `dt-cards-<id>-0` holding `dt-card-<id>-0` and `-1`;
- A9 (a confirm's Yes and No): its chips are cards (`dt-cards-…-0`), each a button; the field stays empty after a
  pick; an unpick added; the picked card's outline and tick checked;
- A9 with its own options: "(rec.)" in the chip's text is now the star with its tooltip;
- the candidate A13, the candidate decide, the archived A16 (now with its picked card checked) and A17: the cards,
  taking no click, in place of the chips;
- "every action of today's ask dialog": `dt-opt-…-0` in the body is `dt-card-…-0`;
- the old `test_body_choice.mjs` (the stub's chips, "(rec.)", the draft's chip in accent by its trimmed draft) is
  replaced by the cards' checks above. Nothing was removed without a replacement.

### 28.6 Not verified

Nothing is seen drawn: the cards' look, two to a row stretched to one height, a long label wrapping beside the star
and the tick, the tick's disc, the hover, the tooltips over a dialog, what VoiceOver reads for a card. Not tried live:
that Herdr's textarea fires no change for our own `set_value` in a way that matters (the handler is written for either),
and how the field's caret behaves when a pick does not touch its text (it should not move: no `set_value` is made). The
checklist's splitter is the next piece's. `tests/run-all.sh` was not run (the lead runs it after the merge). Main has
moved since 1e5cbbd (the turn's paste block, `d79aebe`, at `e3c78b6`): `git merge-tree` of this branch with it
conflicts only where both appended to `Detail.md` and to this file (main's sections 12 and 27, these 13 and 28: keep
both, in that order); the code merges by itself, and on that merged tree (a scratch extract) `test-detail.sh` (list
952, detail 2841, settings 951, links 476, clip 38, body-choice 86, body-checklist 39), `test_no_keystrokes.py` (1220)
and `herdr-app check` pass.

## 29. A checklist answered line by line (2026-12-08, chartr P-0008; branch `p-0008-checklist-rows`)

An ask with a checklist is answered in place: a row per line with a field beside it, a tick once the field is filled,
the next empty field outlined, and under the title a bar of segments that fills as the rows do (the spec as built:
`Detail.md` 14). The rows own the head of the ask's one draft, through the seam of 28.4. Built against the brief
`chartr/B-01/P-0008/brief.md`; nothing of it is seen drawn.

### 29.1 Where it lives

- `detailing.js` (still importing nothing): `checkSplit`, the `checklist` entry of `SPLITTERS` (`CHECK_LINE`,
  `headLine`, `headRun`, `continuesHead`); the two pure functions, `checklistHead` (compose) and `checklistValues`
  (read back), with `checkAnswer` (a field's text as a line's answer) and `checklistCount`; `checkList` beside
  `checkLines`; `FRAME`'s row numbers (`segs`, `rowBox`, `rowSep`, `rowPad`, `rowField`, `rowLine`, `rowChars`, in place
  of the stub's `line` and `lineChars`) and `askSize`'s use of them.
- `body-checklist.js`: `checklistBody` (the box of rows: mark, line, field; the option chips after them, as the stub's)
  and `checklistSegments` (the segments under the title), `CHECK_FIELD_W`. It reads the head from the dialog
  (`host.answerHead`) and the rows' InputStates from it (`host.checkFields`); it makes no state.
- `detail.js`: `checkRows` (the rows' state), `makeRows` (called at the end of `makeAnswer`), `checkFields`, `syncRows`
  (called where `fieldHead` changes by a whole draft: `setDraft`, the answer field's cut), `rowsStale` (and render's
  remaking from a timer), `nextRow` (the keyboard on open, `focusFirst`), `fieldsOf` (the rows first in Tab's ring),
  `setHead` (a checklist's own refusal words), `retarget` (clears `checkRows`), `BODY_HEADS` and `askHead` (the
  segments under the title).
- `listing.js`: `checklistAnswered` (the list's copy of `checklistCount`) and `rowModel`'s `bar.filled`; `panel.js`: its
  comment only (it already drew `i < m.bar.filled`).
- `words.js`, directly after `pickNoRoom`: `CHECK_WORDS`, `checkRowName`, `checkNoRoom`. The segments reuse the list's
  `checklistBarWords`.

### 29.2 UI methods

None the mod did not already call. `Input.new` over an `InputState` (the pin note's, the capture box's, the settings
dialog's), `w_full`, `border_t`, `role`, `accessibility_label`, `tooltip`, `truncate`, `rounded`, `size` were all in use.
Two `Role` values are new to the mod: `"list"` on the box and `"list_item"` on each row (`gpui-kit.d.ts` 101 `| "list"`
and 85 `| "list_item"`, in `export type Role =` at 77; `role` itself at 1034, `role<Self extends Element>(this: Self,
name: Role): Self;`). `InputState.new` is called with `{ value }` alone (21500, `new: (options?: { placeholder?: string;
value?: string }) => InputState;`). `herdr-app check` built each (29.4).

### 29.3 Decisions (the brief left them open, or the code made them)

- What a head is (Detail.md 14.2): exactly `<n>. <answer>` lines from the top, n rising and at most the checklist's
  count, the answer with no whitespace at either end and no line break. Strict on purpose: then compose and read back
  are each other's inverse (`checklistHead(it, checklistValues(it, h)) === h` for every head parts gives), and every
  head line survives the sheet and the landing parser, which trim each line. A lenient reading (`1.  x`, `1. x `) would
  have changed a hand-typed line the first time a row was edited.
- The escape. Rule 3 must hold for any rest, and a greedy run cannot tell a rest whose first line reads as the head's
  next line (`3. …` typed in the answer field after the rows' `1. …`) from the head. Considered: always a blank line
  between head and rest (it changes Asks.md 17.3's format for every answer, and the sheet drops it anyway); taking such
  typed lines into the rows (text moves under the caret, the cards' builder's decision 2 rejected the same); refusing
  them (loses words). Chosen: one blank line, only where needed, taken out again by parts. The agent never sees it (the
  sheet leaves blank lines out); an older build's answer box would show it.
- A head followed by a lone line break is no head, as a choice's `"Yes\n"`: otherwise rule 2 fails (the break lost).
- A line break in a row's answer becomes one space (`checkAnswer`), the ends trimmed. Considered: keeping it, which
  would end the head and push the later rows' answers into the field; continuation lines indented under the head line,
  which the landing parser strips (the round trip would not return the same lines). The field is an `Input`, a single
  line, so a break can only arrive by a paste, and whether Herdr keeps one there is not known (29.5).
- A row whose text is only whitespace is a line not answered (no head line, no tick); its text stays in the field.
- The rows are made in a method of their own, `makeRows`, called at the end of `makeAnswer`: `makeAnswer`'s body is
  pinned by `test_no_keystrokes.py` rules 7 and 16 (one `pasteSheet(`, one `this.pathsIn(`), and a row's ⌘ submit adds
  a `pasteSheet(` of its own. The rules are unchanged and pass (1220).
- A row's change writes only while the rows take typing (`checkFields`): an open, live ask whose session is known, not
  a candidate, a closed ask or an archived record, and rows made for the lines the ask has now. Otherwise the body draws
  plain elements (no `Input`), so no change can come from the UI; the guard covers one in flight. The cards' decision 6
  (a field a move left behind writes nothing) is kept: a row checks that `checkRows` is still its own.
- A checklist declared again while the dialog is open: render sees the lines differ (`rowsStale`) and remakes the answer
  field and the rows from the draft in a timer, as a record reaching the store late is prepared. Not by folding the
  lines into `prepKey`: `lookInArchive` compares `preparedFor` with the target's id, and a changed key would stop it.
  The rows compose against the lines they were made for (`made`), so even a write in that window keeps every answer.
- `syncRows` sets a row only when its answer differs from the head's, so a whole draft written (an image, a chip,
  `detail:answer`) never moves a caret in a row whose answer did not change, and the `set_value` echo writes nothing
  (no new head).
- A row past the limit is refused, said (`checkNoRoom`) and set back to what the head holds; the answer field's text is
  never cut for it (the cards' decision 3, for the same reason).
- The keyboard on open goes to the first empty row (the outlined one), else the answer field (`focusFirst`, `nextRow`).
  This is a departure from the brief's "in `detail.js` only what the fields need to save the draft and to take Tab":
  without it the dialog opens with the keyboard in the answer field at the bottom while the outline says to type at the
  top, and Shift-Tab from there reaches the last row. One expression in `focusFirst`; taking it out leaves the rest whole.
- A row's own ⌘ submit pastes the turn's answers (`pasteSheet`), as the answer field's does, in case the `mod:ledgr`
  binding does not reach an `Input`; a plain Enter in a row does nothing (moving to the next row was not asked for).
- A field that takes no typing is a plain element showing the answer, not an `Input`: Herdr's `InputState` has no
  read-only or disabled mode in the typings.
- The segments' hook is the smallest one: `BODY_HEADS[bodyOf(it)]`, a function of the body's file, drawn under the title
  in one column only when it returns something, so every other ask's header is unchanged (the frame's checks pin its
  children: tile, title, close).
- The list fills its first N segments by count (Detail.md 11.5's "as many filled as the draft answers"); the dialog's
  fill by line (the board's: segment i is filled when field i is). The list's count is a copy (`checklistAnswered`),
  because `listing.js` may not import `detailing.js` nor it `listing.js`; `test_detail.mjs` holds the two equal.
- No number on the surface (the board draws a mark, not "1."); the numbers are the draft's. Each row's accessible name
  is its line and whether it is answered; the box is a list whose name is the count.
- The field is 220 px wide whatever the text scale (layout, as the board's), its height `t.ts(30)`.
- With no row answered, `detail:answer:1. x` (or a line `1. x` typed in the answer field) stays in the field while the
  dialog is open and is the row's once the field is made again: the same as a choice's label typed by hand (28.3).
- The round trip to the agent is checked by one `python3 -I -B` run in `test_body_checklist.mjs` (the sheet built by
  `confluence.js`, parsed by `ledgr_landing.py` `detect_all`); `test-detail.sh`'s comment now names that process.

### 29.4 Tests

`bash tests/test-detail.sh`: list 965 (was 954), detail 3642 (was 2841), settings 966, links 476, clip 38, body-choice
86, body-checklist 103 (was 39), 0 failures. `python3 -I -B tests/test_no_keystrokes.py`: 1220, unchanged. `herdr-app
check` of the mod from the worktree passes (the scheduler warning as before), and so do eight scratch copies (outside
the repo and Herdr's home) whose main view is the dialog on a demo ask given a checklist (`main.js` and `detail.js`'s
props patched, the demo store's ask, or the demo archive's A16, given its lines and draft): none, some and all
answered, the escape, eight rows, a checklist with options (A15), a candidate (A13) and the archived A16. A method no
element has, put in the row's `Input`, fails the six live cases and not the candidate or the archived one; put in the
field that takes no typing, it fails those two and not the six; put in a row or a segment, it fails all eight. So the
check reached each path.

New checks. `test_body_checklist.mjs` (rewritten for the rows): the box and its rows, a row's three parts, the lines
whole and linked, no number or label, the rings and ticks with their words, the fields that take no typing (the answer
muted and cut, its tooltip), the answers from the dialog's head or from the draft, an `Input` over each of the dialog's
states, the next empty one outlined (and none when all are answered, or when the fields are for other lines), eight
rows, the chips after the rows, a confirm's Yes and No, none without a line, a closed ask's rows, the segments (their
size, colours, name, by line), the words and their place in `words.js`, every size scaled, `detail.js`'s wiring as
text, and the draft of a filled checklist (one answer with a line break) through `answersSheet` and `ledgr_landing.py`
back as the same lines, one with the escape back as its lines less the blank one, and what landed read back into the
same rows. `test_detail.mjs`: `draftParts` on 23 checklist drafts (none, some, all, with and without words, a draft
typed by hand, out of order, past the checklist, every near miss, the lone break, the escape), eight rows, `draftJoin`'s
escape; compose and read back (none, some, all, a line break, past the lines, `checkAnswer`); a checklist that changed
after the draft (fewer lines, more, reworded, one); `checklistCount` held equal to `listing.js` `checklistAnswered` over
20 drafts and five asks; the three rules over 34 drafts and two checklists with seven heads; `askSize`'s rows (the
numbers, the sum for two lines, a third, a line beside its field, one that wraps, eight under the ceiling, the rows'
answers not the field's, the scale); the dialog: rows made when a checklist arrives while open, each field an `Input`
over its state, the segments under the title in one column, the body's order, none answered, a row typed, another,
words, a row after the words, a trailing space and an echo writing nothing, a row emptied, a line break, the escape
and its remaking, ⌘Enter from a row and a row's ⌘ submit (a plain Enter pastes nothing), Tab and Shift-Tab through
the ring, the limit refused and said, `detail:answer` with and without a row answered, an image's line and Remove, a
move along the rail and back with a row left behind, the checklist changed while open (shrunk and grown back), a closed
ask's, a candidate's and an archived record's rows, and close and reopen live (the whole draft posted and handed to the
panel, the rows and the field as they were, the keyboard in the first empty row, nothing rewritten). `test_list.mjs`:
the segments filled as the draft answers (one, some out of a row, all, with words, a draft typed by hand, past the
checklist, the lone break, out of order, the escape's blank line, an answered ask), `checklistAnswered` on no
checklist, a question and nothing.

Checks changed, each because the rows replace the stub's numbered lines:
- `test_detail.mjs` "numbered, each line whole" (`["1.", "Which night works"]`) is now "each line whole" (the line's
  markdown) and "no number drawn";
- `test_detail.mjs` "a free ask and a checklist (until its piece): no head" keeps its assertion (that draft has no
  numbered first line) under words that no longer say the checklist has no splitter;
- `test_list.mjs` "a checklist: its segments, none filled until the dialog reads its draft" keeps its assertion (that
  ask has no draft) under "a checklist with no answer";
- `test_body_checklist.mjs`'s stub checks (the numbers "1." to "3.", the number dim, "no word but the numbers and the
  lines") are replaced by the rows' above; its checks of the lines' links, the chips after them, a confirm's Yes and
  No, nothing without a line, a closed ask's chips, the scale and `detail.js`'s wiring are kept, rewritten for the rows.
Nothing was removed without a replacement.

### 29.5 Not verified

Nothing is seen drawn: the rows' look, the field's 30 px against Herdr's own `Input` frame, the outline, the ticks, the
segments under the title, the tooltips over a dialog, what VoiceOver reads for a list and its items. Not tried live:
that a row's `Input` reports focus and blur as the textarea does (Tab's ring and ⌘Enter from a row rely on it); that
`mod:ledgr`'s ⌘Enter reaches the dialog while a row holds the keyboard (a row's own ⌘ submit is the fallback); whether a
paste of several lines into a row keeps its breaks (compose makes them spaces either way); that our `set_value` on a
row fires no change that matters (the handler is written for either). `tests/run-all.sh` was not run (the lead runs it
after the merge).

## 30. The first look's fixes (2026-12-08, chartr P-0015; branch `p-0015-first-look-fixes`)

The owner's first look at the installed dialog named three faults: no division between the title and the body, a
lone third card drawn wider than the two above it, and the caret jumping to the start of the answer field after an
image is attached. Three small fixes, each with its check (the spec as built: `Detail.md` 15). Built against the brief
`chartr/B-01/P-0015/brief.md`; nothing of it is seen drawn.

### 30.1 Where it lives

- `detail.js`: `askHead` (`dt-head`: `.pb(12)`, was 2, and `.border_b(1).border_color(t.border)`); `caretAfter` and
  `lineSpan` (pure, exported, beside the module's constants), `withCaret` (the one helper); its six callers: the
  answer field's change handler (the cut, the stray break set back), `makeRows` (a row refused), `syncRows`, `unbreak`
  and `setDraft` (which takes `o.line`, the attachment line `attachWritten` names, `attach.js` `attachLine`, now
  imported).
- `body-choice.js`: `cell(el)` (the box of every cell of a row), `CARD_PAD`, `NO_LINE`; `card` builds on `cell`, and the
  empty cell is `cell(div()).border_color(NO_LINE)`.
- `detailing.js`: `FRAME.head` 34 to 45 (the size only).

### 30.2 UI methods

Element methods: none new (`border_b`, `border_color`, `pb`, `p`, `border_1`, `flex_1`, `min_w` were all in use).
State methods new to the mod, called only from `withCaret`, inside a `try`:
- `selected_range()` on the answer field's `TextareaState` (`gpui-kit.d.ts` 21541, `selected_range(): InputRange;`, in
  `export interface TextareaState` at 21534, `declare module "gpui-base"` at 20681) and on a row's `InputState` (21464,
  in `export interface InputState` at 21457); `InputRange` is `{ start: number; end: number }` (20728), UTF-16 offsets
  by the comment above each.
- `set_selected_range(range)` on the `TextareaState` (21539, `set_selected_range(range: InputRange): void;`); on an
  `InputState` (21462) it was already called (`capture.js` 72).

`herdr-app check` does not reach either: only an edit calls `withCaret`. The test stub's state answers both.

### 30.3 Decisions (the brief left them open, or the code made them)

- The helper is `withCaret(state, put).set_value(text)` rather than a method such as `setField(state, text)`:
  `test_no_keystrokes.py` rule 7 holds `unbreak`'s body to contain `set_value(` ("unbreak only sets the box and the
  draft back"), and the rules may not change; a call written `withCaret(this.answer).set_value(was)` keeps that true
  and still sets the text and the caret in one place. Rules 7 and 16 pass unchanged (1220).
- `caretAfter` lives in `detail.js`, exported: the brief allows `detailing.js` sizes only.
- The rule reads a write as one change (common prefix, then common suffix), never ending either inside a surrogate
  pair. Where the change only inserts at the caret, the caret passes it, as typing would: that is what puts the caret
  after an image's line appended at the end. An insertion after the caret leaves it; inside replaced text, the caret
  goes to the end of the replacement; at the start of replaced text, it stays.
- The brief wants the caret right after the attachment line's line break. When a path pasted mid-text is replaced,
  its line's break is the old one, and the shared suffix (".png" and what follows) leaves the caret at the end of the
  attachment line, before its break; so `put` (the line and its break, `lineSpan`) moves a caret that lands strictly
  inside it to its end. `attachWritten` names its line (`setDraft`'s `o.line`); every other write passes none.
- A caret elsewhere in the words when an image is appended at the end stays there (it is not moved to the end): the
  brief's "the caret stays where it was in the text, moved only by what was inserted or removed before it".
- A pick and an unpick set no text (the field's text is kept after the head since P-0007), so the caret is not
  touched; the checks hold that no `set_value` is made.
- The empty cell takes the card's box and paints its line in no colour (`#00000000`, a `Color` by the typings' form
  `#${string}`; `views.js` `withAlpha` already makes eight-digit colours), rather than wrapping each card in a slot
  with no padding: the cards stay direct children of the row, so `items_stretch` still gives a row's cards one height
  and every id the tests and the panel read is unchanged.
- The header's room: 12 px above the line, the body's own 12 px below it, so the line sits midway; `overflow_hidden`
  on the header was considered and left out (the body already scrolls apart and is cut at its own top).
- The Conclude editor's two `set_value` calls stay as they were: its text, not the ask's answer field.

### 30.4 Tests

`bash tests/test-detail.sh`: list 965, detail 3730 (was 3642), settings 966, links 476, clip 38, body-choice 127 (was
86), body-checklist 103, 0 failures. `python3 -I -B tests/test_no_keystrokes.py`: 1220, unchanged. `herdr-app check`
of the mod from the worktree passes (the scheduler warning as before), and so do two scratch copies (outside the repo
and Herdr's home, `main.js` constructing the dialog, its props fixed to a demo ask): A15 with three options (the third
long) and A6 given a checklist of three lines and a draft. A method no element has, put in the header, fails both; put
in the empty cell, it fails the three options and not the checklist (which draws no cards): so the check reached both.

New checks. `test_detail.mjs`: the header draws `border_b(1)` in the border colour, `pt(20)` and `pb(12)`, neither
scrolls nor shrinks; the body after it in `dt-ask`, not inside it, scrolling on its own with its 12 px; a checklist's
segments inside the header; `FRAME.head` is 34 plus the room and the line. `caretAfter` and `lineSpan`, pure: an image
appended (the caret at the end, in the words, an empty field, trailing spaces trimmed), one in a path's place in the
middle (with and without `put`, a caret at the line's start, before, after, a path between words), a pick and a
selection, the cut (at the end, inside, before, taking an image's line), the stray break (at the end, in the middle),
an insertion after, before and at the caret, a removal around it, a row rewritten and set back, an emoji before the
caret (two code units, an attachment, a stray break, an insertion before it, a shared high surrogate), out-of-range
input. The dialog (A15, a card picked): a pick and an unpick make no `set_value` and keep the caret; an image appended
puts it after the line's break (text set, then caret); Remove; a caret in the words stays; an image in a pasted path's
place mid-text; an emoji; `unbreak` and the break arriving after the paste; the cut with and without a card;
`detail:answer`. Live (A6): a path pasted mid-text, copied in through `pathsIn`, the caret right after the line's break.
A checklist's row: rewritten by `detail:answer` (its caret kept, an empty one filled), set back when refused. The
source: every `set_value(` in `detail.js` is `withCaret`'s own, a call through it, or the Conclude editor's two; no
answer field or row set otherwise; each of the six callers named; `attachWritten` names its line.
`test_body_choice.mjs`: for one to five choices, short labels and the last one long, every cell of every row (the
empty one included) the same box, `flex_1()`, `min_w(0)`, `p(14)`, `border_1()`, and nothing else that sizes it; each
row `items_stretch`; the empty cell's line no colour, nothing drawn; a long label `min_w(0)`, nothing keeping it on one
line, its line `w_full`, the star and the tick `flex_none`, its card the same box as the short one.

The checks were shown to reach the fixes on a scratch copy of the mod: the header's line taken out, the empty cell
made `div().flex_1().min_w(0)` again, `withCaret`'s `set_selected_range` skipped, or `syncRows` set back to a bare
`f.set_value(v)`: each fails `test_detail.mjs` or `test_body_choice.mjs`.

Checks changed, each because this piece moves what it pinned:
- `test_detail.mjs` "two short lines: the header and its segments, …": its header term 34 is 45.
- The stubs: `test_detail.mjs`'s state's `set_value` now puts the selection at the start (as Herdr's does) and logs,
  `selected_range` is added and `set_selected_range` records; both files' elements record every call not recorded
  otherwise (`_calls`, not enumerable). No check depended on the old stubs.
Nothing was removed.

### 30.5 Not verified

Nothing is seen drawn: the header's line and its room, the cards' widths in a row of one, a long label wrapping, the
empty cell's line painting nothing. Not tried live: that Herdr's `set_value` puts the caret at the start (the owner's
report; the stub assumes it), that `selected_range` reports the caret of a field that does not hold the keyboard, and
that `set_selected_range` on a textarea shows the caret where it is set. `tests/run-all.sh` was not run (the lead runs it
after the merge).

## 31. A checklist's rows after the owner's first use (2026-12-09; branch `checklist-rows-fixes`)

The owner answered a checklist ask for the first time, in the installed build: Tab and Shift-Tab between the rows, each
field's look, his answers kept across a close and reopen, and the numbered lines arriving all worked. Two faults: the
accent outline jumped to the next row at the first character typed, and a row's one-line field, 220 px wide beside its
line, could not show a long answer. Two fixes, each with its checks (the spec as built: `Detail.md` 16); nothing of it
is seen drawn. (Since section 32 the field is beside its line again, in a column of its own; what follows of the field
under the line, `CHECK_ROW_GAP` and the estimate under the line is this section's, not today's.)

### 31.1 Where it lives

- `detailing.js` (still importing nothing): `outlinedRow(values, focused)` (pure, the outline's rule: the focused row,
  else the first empty one, else -1), `CHECK_FIELD` `{minRows: 1, maxRows: 6}` beside `ANSWER_FIELD`; `FRAME`'s row
  numbers (`rowChars` 36 to 68, `rowField` 30 to 36, new `rowGap` 8, `rowFieldRow` 21, `rowFieldChars` 70) and
  `askSize`'s rows (the line, the gap, the field under it, grown by the answer it holds for an ask that takes one).
- `body-checklist.js`: `checklistBody` asks `outlinedRow` with the place of `host.fieldOn` among the rows' states;
  `row` is a column of the line (`-line`: the mark beside the text) and the field under it at the row's full width, a
  `Textarea` in the answer field's frame, or the read-only one-line field as before; `CHECK_ROW_GAP` (8) replaces
  `CHECK_FIELD_W` (gone).
- `detail.js`: `makeRows` (a `TextareaState` a line, `set_auto_grow` from `CHECK_FIELD`; `checkRows.shown`; the change
  handler's echo test, its line break made a space through `withCaret`, ⌘Enter's break after the paste set back,
  `rowTyped`), `unbreakRow` (new; called by `pasteSheet` after `unbreak`), `syncRows` (keeps `shown`), `nextRow`
  (through `outlinedRow`), `track(state, {redraw})` (a row's focus and blur call `cx.notify`), `BREAK`, `rowTyped`
  (cleared by `retarget`).

### 31.2 UI methods

None the mod did not already call. `TextareaState.new({ value, rows })` and `set_auto_grow` are `makeAnswer`'s
(`gpui-kit.d.ts` 21566 `new: (options?: { placeholder?: string; value?: string; rows?: number }) => TextareaState;`, 21551
`set_auto_grow(min_rows: number, max_rows: number): void;`, in `export interface TextareaState` at 21534);
`Textarea.new` is `views.js` `answerBox`'s (21570); `focus` and `blur` handlers were already registered on every field
(`track`), and their `(event, cx)` arguments are the typings' (21547, `on(event: "change" | "submit" | "focus" | "blur"
| "paste_other", handler: (event: InputEvent, cx: Context) => void): boolean;`); `cx.notify` is everywhere;
`selected_range` and `set_selected_range` on a `TextareaState` are `withCaret`'s since 30.2. Element methods on the rows
(`v_flex`, `w_full`, `min_w`, `py`, `items_start`, `flex_1`, `text_size`, `text_color`) were all in use. Not used:
`set_soft_wrap` (on by default, 21553) and `set_rows` (21549); nor `cx.bind_keys`, `key_context` or `on_action` (31.3,
Enter).

### 31.3 Decisions (the brief left them open, or the code made them)

- Enter: the fallback, not a move. The typings say a `TextareaState` emits `submit` with the key's modifiers
  (`InputEvent` `{secondary?, shift?}`) and say nothing of a plain Enter, neither that it reaches `submit` nor that a mod
  can stop the textarea putting its break in; the answer field, the precedent, treats Enter as a new line it does not
  control and its ⌘Enter handling of the break is defensive and unverified live (16.1 item 9); the capture box's Enter
  is an `Input`'s submit, a single line. The only route that might take Enter, an application-wide binding through
  `cx.bind_keys` in a key context under the row (`key_context`, `on_action`), rests on the textarea's own key context and
  on how bindings of one depth are ranked, neither in the typings, would put a binding outside `keys.json` (the
  manual's shared-mod convention, the installer's `MOD_KEYS`), and cannot be checked offline or by `herdr-app check`.
  So a typed break is set to the space it becomes through `withCaret` (shown as stored), and a plain `submit` does
  nothing, as before. If a live look shows a plain Enter reaching `submit`, moving to the next field is a few lines on
  top of `unbreakRow`.
- Only a change whose text holds a line break is rewritten (`BREAK`), never one with a space at its end: setting the
  field to `checkAnswer(text)` on every change would eat a space as it is typed.
- ⌘Enter's break in a row (`rowTyped`, `unbreakRow`, the set-back after the paste): not asked for, added because the
  brief wants ⌘Enter to behave as today. With an `Input` it put no break in; a textarea may (gpui's multi-line input
  does on its secondary Enter), and without this a ⌘Enter in the middle of a row's text would store and paste a space
  there. The same rule and window as the answer field's (`strayBreak`, `STRAY_MS`); `rowTyped` follows the latest row
  change, as `typed` follows the answer field's.
- `checkRows.shown`, each row's text as last seen, set before every `set_value` of ours: it tells a stray break from
  the text before it, and a change whose text equals it is an echo and returns at once (an echo, synchronous or late,
  can then never clear `rowTyped` or rewrite anything).
- The redraw on focus is for rows only (`track(inp, {redraw: true})`): every change of which row has the keyboard
  passes through a row's focus or blur, so the answer field, the note and the Conclude text stay as they were. A blur
  from a field that no longer has the keyboard (a late one) changes and draws nothing.
- `outlinedRow` lives in `detailing.js` (pure, importing nothing), used by `body-checklist.js` for the drawing and by
  `nextRow` for the keyboard on open, so the two cannot disagree; its rule is checked in `test_detail.mjs` beside the
  checklist's other pure functions, the drawing in `test_body_checklist.mjs`, the flow in `test_detail.mjs`.
- "The row's full width" read as the whole row inside its padding, under the mark as well (the field starts at the
  mark's left), not only under the text; the mark stays at the left of the line, centred on the text beside it as before.
- The field's frame is the answer field's (raised, a 1 px line, radius 6, `py(3)`, `items_start`, the textarea
  `flex_1` and `min_w(0)`), with 10 px at the sides as the row's field had; it has no height of its own, so the
  textarea's rows size it. Six rows is the brief's "about six".
- A field that takes no typing keeps its one line, 30 px, muted, cut, its tooltip the answer (the brief keeps the
  plain-text rows as they were); it moves under its line with the row's layout, so a candidate's and an archived
  record's rows read like a live one's.
- The estimate: `rowChars` 68 for about 498 px of text beside the mark (the old 36 for 262 px, at the same width a
  character), `rowFieldChars` 70, `rowField` 36 and `rowFieldRow` 21 taken from the answer field's numbers (the same
  frame and text size); a row's field counts the lines of the answer it holds only for an ask that takes an answer. So
  six short rows or more now open at the ceiling and scroll (eight at 651 before; 662 after 30).

### 31.4 Tests

`bash tests/test-detail.sh`: list 965, detail 3797 (was 3730), settings 966, links 476, clip 38, body-choice 127,
body-checklist 118 (was 103), 0 failures. `python3 -I -B tests/test_no_keystrokes.py`: 1220, unchanged, no rule
changed. `herdr-app check` of the mod from the worktree passes (the scheduler warning as before), and so do five
scratch copies (outside the repo and Herdr's home, `main.js` constructing the dialog, `detail.js`'s props fixed to a
demo ask given a checklist of four lines and a draft): A6 with none, some, and all answered (one answer of 171
characters), the candidate A13, and the archived A16. A method no element has, put on a row's `Textarea`, fails the
three live cases and not the candidate or the archived one; put on the field that takes no typing, it fails those two
and not the three. So the check reached both paths.

New checks. `test_detail.mjs`: `outlinedRow`, pure (none focused: the first empty, -1 when all answered; a row focused,
answered or not; a row typed in character by character keeps it; Tab, Shift-Tab, a click; a focused index out of range,
not whole, or none; no rows). `askSize`'s rows: the new numbers, `CHECK_FIELD`, `rowField` and `rowFieldRow` equal to
the answer field's, a short row's sum, two short lines whole, a third, a line of 60 characters and one of 80, five rows
against four and under the ceiling, eight at the ceiling, a row's answer of 70, 71, 150 and 3,000 characters (one, two,
three, six rows), two long answers, a candidate's, a closed ask's and an archived record's long answers (no taller), the
scale 1.6; `railSize` with a checklist and a long answer on the rail. The dialog (A6 given a checklist): each field a
`Textarea` over its row's state, no `Input`, each under its line, the state made with one row, no placeholder and
`set_auto_grow(1, 6)`, the source (`TextareaState.new`, the `try`, no `set_soft_wrap`, `track(inp, { redraw: true })`);
a row's focus and blur drawing again, the answer field's not; the first character typed in the focused row and the
rest leaving the outline there; a blur to no row (the first empty), a click into the third, a late blur moving
nothing, the answer field holding the keyboard; Tab and Shift-Tab through the rows with Herdr's events, the outline
following, an answered row outlined while focused; a line break in a row shown as its space; Enter at the end (the break
gone, the caret at the end, text then caret), Enter inside (a space, the caret after it, stored), a plain submit doing
nothing (no paste, no focus moved), a paste of several lines, a U+2028; an Enter typed earlier kept through ⌘Enter;
⌘Enter's break before the paste taken back (the row, its caret, the draft, the sheet) and after it set back as it
arrives; `withCaret`'s call sites named and counted per function. `test_body_checklist.mjs`: the row's two parts (the
line, then the field), the line's two (the mark, the text), the row a column and the line a row, their gaps and the
row's padding, each field `w_full` with no width of its own, `CHECK_ROW_GAP` equal to `FRAME.rowGap`; a field that
takes typing a `Textarea` over the dialog's state, no `Input`, its frame with no height, `py(3)`, `items_start`, the
textarea `flex_1` and `min_w(0)`; the outline on the focused row (answered, empty, the last), the first empty when the
keyboard is in a field that is not a row, all answered and focused, none for fields made for other lines even when one
of them is focused, none for a candidate; eight rows with the second focused.

The checks were shown to reach the fixes on a scratch copy of the mod, one change at a time: the outline back to the
first empty row, no redraw on a row's focus, a line break left in the field, no `unbreakRow` before the sheet, a row an
`InputState` again, the field beside the line again, the estimate without the field under the line, and the estimate
ignoring a long answer each fail `test_detail.mjs` (and the first and the sixth `test_body_checklist.mjs` too).

Checks changed, each because the field moved under its line or became a textarea:
- `test_body_checklist.mjs`: `CHECK_FIELD_W` 220 is now "no field width of its own"; "a row: its mark, its line, its
  field" is now the line then the field, and the line the mark then the text; "each field 220 px, raised, the line's
  colour" keeps the colours and adds the 30 px height (the width is the new full-width check); "no input" is now "no
  textarea, no input"; "each field an Input" is now a Textarea; "the next empty field (the second) outlined" keeps its
  assertion under "no field has the keyboard"; "fields for other lines: drawn, not typed in" looks for a textarea; the
  stub records every call it does not record otherwise (`_calls`, as `test_detail.mjs`'s since 30).
- `test_detail.mjs`: "the rows' numbers" holds the new ones; "two short lines" sums the new row; "a third short line",
  "a line of one text line" (30 characters, then 60), "a line that wraps to two" (its text taller than the field, now one
  text line taller) and the rows' answers and words typed are now measured on an explanation of four lines, since with
  eleven a third row passes the ceiling; "eight rows: four more than four" and "under the ceiling" are now five against
  four, five under the ceiling and eight at it; "each field an Input over its row's own state" and the `InputState.new`
  source match are now the textarea's; the five `dt-checklist-…` "no input" checks now look for a textarea (an `Input`
  would no longer be there either way); `withCaret`'s call sites: "a row refused" now reads `set_value(back)`, three
  sites are added, and each function's count is held.
Nothing was removed without a replacement.

### 31.5 Not verified

Nothing is seen drawn: the field under its line, its frame against the textarea's own height at one row, a long answer
wrapping and the field growing row by row, the outline staying on the row typed in. Not tried live: that Herdr reports a
row textarea's focus and blur (Tab's ring uses the same events, and the owner's Tab works, but no drawing hung on them
before); whether a frame between a blur and the next focus flashes the first empty row while Tab moves; that a plain
Enter in a row's textarea puts a break in, and whether it also reaches `submit`; that ⌘Enter puts a break in at all, and
in which order with the paste; that Tab and Shift-Tab reach `mod:ledgr` from a textarea as from an `Input`. `tests/run-all.sh`
was not run (the lead runs it after the merge).

## 32. A checklist's field beside its line again, and the body following the keyboard (2026-12-09; branch `rows-beside-and-scroll`)

The owner used section 31's build and answered a checklist with it. The outline fix stays. Two things did not: the
field under its line at the row's full width changed the look he had approved (the line at the left, its field in a
column at the right), and the body did not follow the keyboard (Tab to a row below the visible part left it out of
sight; a field growing as its text wrapped went past the body's bottom edge, the caret's line behind the footer). Two
changes, each with its checks (the spec as built: `Detail.md` 17); nothing of it is seen drawn. Another builder was
widening the dialog and making its rail collapsible at the same time: nothing here writes the dialog's width, and
`FRAME.width`, `FRAME.rail`, the rail and the footer are untouched.

### 32.1 Where it lives

- `body-checklist.js`: `checklistBody` returns a row per line (then the option chips), each its own element, with
  `o.gap` (the body's gap) and `host.fieldGrew`; `row` is a row again: the line (`-line`: the mark beside the text, in a
  band `CHECK_FIELD.band` high, `CHECK_FIELD.inset` down beside a field that takes typing) and the field in its column
  (`FIELD_W`, "40%" from `CHECK_FIELD.share`, `min_w(CHECK_FIELD.minWidth)`, `flex_none`), `items_start`; the box's
  lines and corners on the rows (`border_x`, `border_t`, the first `rounded_t(8)`, the last `border_b(1)` and
  `rounded_b(8)`), each row after the first `mt(-gap)`; a row whose field takes typing tells its size to
  `host.fieldGrew(rowId, its state, size, cx)` (`on_size_change`). `CHECK_ROW_GAP` and `v_flex` are gone from it.
- `detailing.js`: `CHECK_FIELD` gains `share` (0.4), `minWidth` (220), `band` (30), `inset` (4); `checkChars(s)` (new,
  exported, pure; `checkChars(s, width)` since the merge with section 33); `FRAME`'s row numbers: `rowChars`, `rowGap`
  and `rowFieldChars` gone, `rowSides` (78), `rowMark` (52), `rowFieldPad` (22) and `rowCharPx` (7.3) new; `askSize`'s
  rows: the taller of the line (at `checkChars`, the inset beside a live field) and the field beside it.
- `detail.js`: `reveal` and `fieldH` (the constructor, beside `rowTyped`); `track` takes `reveal` (a focus names the
  field and draws again); `makeAnswer` tracks the answer field with `{ reveal: true }`, `makeRows` each row with
  `{ redraw: true, reveal: true }`; `fieldGrew`, `revealIndex`, `revealField` (new, after `track`); `askParts` records
  `rowsAt` and `answerAt`, passes `gap: LEFT_GAP` to the body and returns `revealAt`; `answerSection` watches the answer
  field's part (`on_size_change` on what `answerBox` returns); render's ask branch names the passage's condition
  (`passage`) and calls `revealField(body.revealAt, passage)` after it; `retarget` clears `reveal` and `fieldH`.
  Touched in the frame, as the brief allowed only for the scroll handle: nothing in `askFrame`, `railView`, `askHead`
  or the footer; the body keeps its one handle, `leftScroll`, made in the constructor as before.

### 32.2 UI methods

Element methods new to the mod, on each row (`body-checklist.js` `row`), all in `export interface NativeElement` at 615
of `gpui-kit.d.ts` (`declare module "gpui-kit"` at 29):
- `border_x` (1382, `border_x<Self extends Element>(this: Self, value: AbsoluteLength): Self;`, "Sets the border width on
  the left and right."),
- `rounded_t` (1468, `rounded_t<Self extends Element>(this: Self, value: AbsoluteLength): Self;`, "Sets the corner radius
  on the two top corners."),
- `rounded_b` (1458, `rounded_b<Self extends Element>(this: Self, value: AbsoluteLength): Self;`, "Sets the corner radius
  on the two bottom corners.").

Already in use, with values new to them: `mt` with a negative number (1432, `mt<Self extends Element>(this: Self, value:
Length): Self;`; `Length` is `number | LengthString | "auto"`, 36; Herdr's `agents` and `sheet-side` mods pass `-4`);
`w` with a percentage (1484, `w<Self extends Element>(this: Self, value: Length): Self;`, `LengthString` at 22123
allows `${number}%`; `views.js` already draws `w(`${pct}%`)`). `on_size_change` (748) and `min_h`, `min_w`,
`items_start`, `flex_none` were in use. `ScrollHandle.scroll_to_item(index)` (21407, in `export interface ScrollHandle`
at 21402, `declare module "gpui-base"` at 20681) is the one the mod already calls (`retarget`, the passage, the rail);
nothing else of the handle is used (`offset`, `viewport_size`, `content_size` only read where an area is: none sets one).

### 32.3 Decisions (the brief left them open, or the code made them)

- Restructure, not compute: the handle has no setter, so an offset computed from measured sizes could not be applied,
  and `on_size_change` reports sizes, not positions. Each row became its own part of the body; the box is drawn by the
  rows. Rejected: an absolutely placed marker child at a computed offset (no positions to compute it from, and how
  Herdr counts an absolute child among the handle's children is not stated); revealing the box as a whole (a tall box
  shows its bottom, not the row); nested scroll areas (two scrollbars).
- The rows touch over the body's gap by a negative top margin (`mt(-gap)`), the gap passed in by `askParts`
  (`gap: LEFT_GAP`; `body-checklist.js` cannot import `detail.js`), rather than taking the gap out of `askFrame`'s body
  and giving every other part a margin: that would have touched the frame for more than the scroll handle, and the
  other builder's work there. A row with no gap given (a host that passes none) is not moved.
- The box's role `list` and its name had no element left to sit on; the rows stay list items, the count stays the
  segments' name. Not put on the first row or an empty element (a list holding nothing, or a row named as a count).
- The reveal is done in render, by the index of the part in that frame (`revealIndex` from `askParts`), not in the
  focus or size handler by the last frame's index: a part can be added above the rows between the two (the title
  measured as cut adds the ask's text to the body; the check holds the shifted index). Once per request; the request is
  only ever made by a focus or a growth, so the person's own scrolling is never undone by a later draw.
- A growth counts only while the field it holds has the keyboard (`fieldOn`), only past half a pixel, never on a part's
  first size, keyed by the part's element id (so a field remade with the same row keeps the row's last size).
- The answer field's part is measured whole (`dt-answer-<id>`: the frame and the images under it), so an image attached
  while the field has the keyboard brings its chip into view too. The `on_size_change` is chained in `answerSection`
  onto what `views.js` `answerBox` returns; `views.js` is unchanged.
- The passage's scroll and a reveal in one frame: the passage goes first and the reveal is dropped (the reply was
  opened on purpose, by a click or `open: "whole"`, which can come with the focus at open).
- The dialog opening is one of the brief's events, so on open the field the keyboard goes to is revealed: a tall ask
  opens scrolled as far as its first empty row or its answer field needs, where it opened at its top (the frame's
  review fix 1 still holds for a move along the rail, which leaves the keyboard on the dialog itself).
  Taken back the same day by the lead on the owner's word ("always open at the top please"): the opening's own focus
  reveals nothing (`quietFocus`, `QUIET_FOCUS_MS` in `detail.js`); two checks in `test_detail.mjs` that expected a
  reveal from the first focus after an open now expect none, then a reveal from the next focus of that field.
- The answer field's focus draws again (to reveal it); `test_detail.mjs`'s "the answer field's focus draws nothing new"
  is changed for it (32.4).
- The column: "40 % of the row" read as 40 % of the row inside its 14 px padding, which is what a percentage width
  resolves against; at the board's width the 220 px floor governs either way. (At the merge with section 33's 940 px
  the 40 % governs: about 246 px beside the open rail, 345 shut.)
- The line's band (30 px at the text scale, 4 px down beside a live field) follows the answer field's own slots (30 px
  under its 3 px padding) so a one-line line sits by the field's first row; "aligned at their tops" read as both at the
  row's top (`items_start`), the line not centred on a grown field.
- The estimate scales the characters with the text scale (`checkChars(s)`), as no other term of `askSize` does: at 1.6
  a line holds 22 characters, not 36. Its width is the ask's, given by the caller (`askSize` gives `askWidth(shut)`),
  else the open rail's from `FRAME`, so the other builder's width flows into it; the tests pin the numbers at 860 and 248
  by setting `FRAME` for the check and putting it back, and at widths given. (Corrected at the merge with section 33: it
  read `FRAME.width` less `FRAME.rail` itself, which a shut rail does not change.)
- `CHECK_FIELD` carries the column and the band (one constant for the row's field), not a new constant; `FRAME`'s
  second and third row-number lines changed (`rowChars` out of the second), the first line (width, rail) not.

### 32.4 Tests

`bash tests/test-detail.sh`: list 965, detail 3869 (was 3797), settings 966, links 476, clip 38, body-choice 127,
body-checklist 130 (was 118), 0 failures. `python3 -I -B tests/test_no_keystrokes.py`: 1220, unchanged, no rule changed.
`herdr-app check` of the mod from the worktree passes (the scheduler warning as before). Scratch copies (outside the repo
and Herdr's home; `main.js` constructing the dialog, `detail.js`'s props fixed to a demo ask found by its handle, given
eight lines of 63 characters and the draft `1. a\n2. b`): A6 (live) passes; A6 with the reveal forced in the constructor
(the eighth row's field), so render runs `revealField` and `scroll_to_item(8)`, passes; the candidate A13 passes. A method
no element has, put on a row's `Textarea`, fails A6 and passes A13 (whose fields take no typing); put on a row's size
watch (`on_size_change`'s chain in `row`), fails A6; put on the answer field's size watch (`answerSection`), fails A6;
put on the read-only field, fails A13. A method no `ScrollHandle` has, called in `revealField` after its guards with
the reveal forced, did not fail the check: the line is reached (an `Error` thrown there fails it, "the reveal's scroll
reached at 8", and `typeof` of the wrong name there is `undefined`), but the check passed it, even inside a `try` whose
`catch` throws; so the check does not show a wrong handle method, and the call there is the one the mod already makes.

New checks. `test_body_checklist.mjs`: each row its own element, no box element; the row a row (`h_flex`), its line
then its field, 16 px apart, `items_start`; the line `flex_1`, `min_w(0)`, `min_h(30)`, `items_center`, not moved beside
a field that takes no typing and 4 px down beside one that takes typing; each field `w("40%")`, `min_w(220)`,
`flex_none`, not `w_full`, live or not; the box's lines and corners per row; no `mt` without a gap, `mt(-12)` on every row
after the first with `o.gap` 12; one row the whole box; a row's size told to `fieldGrew` with its id and its own state,
none for a candidate's or without `fieldGrew`; the chips after the last row not pulled up; `CHECK_FIELD`'s share and
least width; no `CHECK_ROW_GAP`, no `FRAME.rowGap`. `test_detail.mjs`: `checkChars` at 860 and 248 (36 and 27), at 1.6
(22 and 17), at 1200 (65 and 45), with no rail (57 and 40), and a 50-character line wrapping at 860 and not at 1200;
`FRAME`'s new row numbers and the three gone; a short row 56; two short lines summed; a third; a line at its share (one
line), one more (10 px), two more; beside a field that takes no typing; five against four; eight as four plus four rows;
a field's row at its share, one more, two more, six; a two-line line beside a two-row field counted once; a candidate's,
a closed ask's, an archived record's long answers; scale 1.6; a checklist on the rail now of four lines (three open at
the floor). The dialog: the rows as parts of the body in order, each pulled over the gap, each and the answer field's part
watched, nothing scrolled on open and draw; a row's focus (one redraw, the reveal named, nothing scrolled from the
handler, the render's `scroll_to_item` of that row's index, taken once); Tab and Shift-Tab with Herdr's focus (the
eighth row, the answer field, back), a click into the first row; a row's first size, a growth while another field has
the keyboard, a growth while its own has it (revealed), the same size, smaller, under a pixel; the answer field's part
the same, and a growth with the keyboard gone; the index past a part added above (the title cut: 7, not 6); a move
dropping a reveal (only retarget's top asked), and a stale field revealing nothing; the source (three
`this.leftScroll.scroll_to_item(` in `detail.js`, `revealField`'s body, one caller right after the passage's, two places
naming a reveal); A15: its answer field revealed on focus, and with the reply opened in the same frame one scroll, the
passage's, the reveal dropped; live, reopened: the first empty row's focus as Herdr reports it after `focusFirst`, that
row revealed once.

Checks changed, each because the field moved beside its line or the rows became parts of the body:
- `test_body_checklist.mjs`: "no field width of its own" is now "no fixed field width"; "8 px between a row's line and
  its field" and "the size estimate's rowGap the same number" are now their absence; "one element (no choices)" and the
  box's id, outline, list role and name are now the rows as elements, no box, and no list role; "a row: its line, then
  its field under it" keeps its ids; "the row a column" is now a row; the gaps are now 16 and 16; "each field the row's
  full width" is now its column; "a line above each row but the first" is now every row's lines and the corners; the
  count "2 of 4 answered" and "4 of 8 answered" are now read from the segments; "eight rows" counts elements; the chips'
  index after the rows (and a confirm's Yes and No) moved from 1 to 2; a closed ask's elements are three; the wiring's
  regular expression takes `gap: LEFT_GAP`.
- `test_detail.mjs`: "the rows' numbers" holds the new ones (and the gone ones' absence); `CHECK_FIELD`'s value; `ROW1`
  and the sums are the taller of line and field; the line and field characters come from `checkChars` (not 68 and 70);
  "a line that wraps to two" is now 10 px, not a text line; "eight rows reach the ceiling" is now four plus four rows
  (710); the rail's checklist is of four lines and its long answer grows by the rows `checkChars` gives; the body's order
  lists each row where `dt-checklist-<id>` stood; the five "no textarea" checks look at the rows, not the box; "each
  under its line" is now "each beside its line" with the column; the `track(inp, { redraw: true })` match takes
  `reveal: true`, and the answer field's `track` is matched too; "the answer field's focus draws nothing new (as
  before)" is now "draws once", its blur nothing.
Nothing was removed without a replacement.

The checks were shown to reach the change on scratch copies of the mod, one part of it taken back at a time: the field
under its line again, the rows not pulled over the gap, `revealField` not called, the index of the last frame's rows
in place of this frame's, a growth naming no reveal, a growth counted with the keyboard elsewhere, a focus naming no
reveal, the passage not going first, the estimate summing the line and the field, and fixed characters (68 and 70) in
place of `checkChars`: each fails `test_detail.mjs`, and the first two `test_body_checklist.mjs` too.

### 32.5 Not verified

Nothing is seen drawn: the field beside its line, the line's band against the field's first row, the rows touching as one
box over the negative margin, their corners. Not tried live: that Herdr's `scroll_to_item` leaves a part wholly in view
where it is and reveals a partly hidden one wholly (if it treats a part partly in view as visible, a field growing past
the bottom edge would not be followed); which edge a part taller than the visible body is revealed by; that a click into
a field reaches the dialog as its focus; whether a window becoming active reports a focus again (a reveal then); that
`on_size_change` reports the part when its textarea grows by a row; what VoiceOver reads for list items with no list.
`herdr-app check` cannot show a wrong `ScrollHandle` method (32.4). `tests/run-all.sh` was not run (the lead runs it
after the merge).

## 33. The rail shut, and the dialog a little wider (2026-12-09; branch `rail-shut-and-wider`)

After a day's use of the installed dialog the owner asked for two things: a wider dialog (he types longer answers than
the frame was drawn for), and a rail that can be shut and is shut by default when it lists one ask. Both are built, each
with its checks (the spec as built: `Detail.md` 18); nothing of it is seen drawn. Built beside another builder who is
changing the checklist's rows and the body's scrolling (sections 17 and 32), so nothing inside the body is touched.

### 33.1 Where it lives

- `detailing.js` (still importing nothing): `FRAME.width` 940 (was 860; `rail` 248 kept); `FRAME` loses `titleChars`,
  `explainChars`, `fieldChars`, `cardLabelChars` and `cardLineChars`; new `askWidth(shut)`, `MEASURE` (per text: share,
  inset, px a character) and `lineChars(width)`; `askSize(it, {scale, shut})` and `cardsHeight(it, s, C)` take their counts
  from `lineChars(askWidth(shut))` (and, since the merge with section 32, a checklist's rows from `checkChars(scale,
  askWidth(shut))`); `railSize(items, {scale, shut})`; `detailSpec` passes `shut: opensShut(p.rail)`; the
  rail's state: `RAIL_KEY` ("detail.rail"), `railPref`, `railStartsShut(of, kept)`, `opensShut(rail)`.
- `detail.js`: the constructor's `railShut` (null: the default holds) and `railKept` (`readRailKept`, once); `askFrame`
  draws the rail only when it is not shut and passes the primary to the footer when it is; `railIsShut(rail)`,
  `toggleRail(cx)`, `readRailKept()`; `askHead(t, st, r, rail, shut)` draws the toggle first; `askFoot(t, st, r, busy_,
  rail, primary)` draws `primaryButton(t, primary).w_auto()` before the chevrons when given one. `retarget` is unchanged:
  the click is the dialog's, not the record's.
- `words.js`, after the frame's words: `RAIL_TOGGLE_WORDS`, `railToggleWords(lane, shut)`.
- `icons/sidebar.svg`: 16 × 16 in the set's style, a rounded rectangle (`<rect x="2" y="3" width="12" height="10"
  rx="2"/>`) and a vertical line a third of the way in (`<path d="M6 3v10"/>`).
- `views.js`: unchanged. The footer draws the rail's button through `primaryButton`, whose lines `test_list.mjs` holds
  equal to `askRail`'s own, so the two places draw the same button from one model.

### 33.2 UI methods

One element method the mod did not call before: `w_auto`, `~/.config/herdr-app/gpui-kit.d.ts` line 20021 (Herdr 0.1.21),
`w_auto<Self extends Element>(this: Self): Self;` ("Sets the width of the element … Auto"), on the footer's primary
button, after `primaryButton`'s own `w_full`, so the button takes its content's width beside the chevrons instead of the
row's. Everything else was in use: `iconButton` (`size`, `role`, `accessibility_label`, `tooltip`, `on_click`), `svg`,
`when`, `child`. `localStorage` `getItem` and `setItem` were the Conclude text's (`gpui-kit.d.ts` 20641 and 20643 in the
`Storage` interface; the global at 22382); BUILD-NOTES-mod.md 6 records that an overlay's storage is a file of its own,
apart from the panel's, and persists across opens.

`herdr-app check` reached it: scratch copies of the mod (outside the repo and Herdr's home), `main.js` constructing the
dialog and its props fixed to a demo ask, for turn 12's A3 (a rail of one: shut, the footer's primary drawn), turn 17's
A15 (a rail of several, open) and A15 with the kept choice "shut". Each passed clean. A method no element has
(`not_a_method_xyz`), put on the toggle, failed all three; put after the footer's `w_auto`, it failed A3 and the kept-shut
A15 and passed the open A15, where the footer draws no primary. So the check built `w_auto` on that path (an unknown
method fails the check, 23.2) and reached both new elements. It builds; it does not lay out or paint.

### 33.3 Decisions (the brief left them open, or the code made them)

- The line lengths: each derived count is `floor((width × share − inset) / px)`, with the inset read from the code that
  draws the text and the px calibrated so that 612 px give the old count (the title 52 with the old 124 px inset, the
  explanation 76, the field 70, a card's 24 and 36), rather than one average character width for every text. The old
  counts were not consistent with one width a character (the field's 70 and the explanation's 76 are both 14 px text), and
  calibrating each keeps every estimate's own judgement and changes it only by the room. So at 692 px: 56, 86, 82, 28, 41;
  at 940 px: 83, 120, 121, 44, 60. The text scale is still not counted in them, as before.
- The title's inset counts the toggle (24 px and its 12 px gap), so the toggle takes its room from the title: at 612 px
  the title would hold 48, not 52.
- Not derived, named for the lead: a checklist's rows' `FRAME.rowChars` (68) and `rowFieldChars` (70), hard numbers in the
  checklist rows' term of `askSize`, left as they are because that term is the other builder's; and `chipsPerRow` (4),
  a count of chips whose labels are of any length, not a line length. With the dialog wider, and more so with the rail
  shut, a row holds more than those counts say, so their part of the estimate errs tall (room to spare, never a body
  cut shorter than estimated). (At the merge with section 32 those two are gone: the rows' term takes `checkChars(scale,
  askWidth(shut))`, 43 and 31 open, 64 and 44 shut, so it no longer errs tall; `chipsPerRow` stands.)
- `explainChars: 76` was taken out of the `FRAME` line that also holds `rowChars`; the lead may meet that line in the
  merge.
- The toggle is bare (24 px, no line), as close is, not one of the footer's 30 px outlined icons: it sits in the header's
  row with the tile and close. It is never drawn pressed: the rail's presence shows the state and its name says what a
  click does. Its icon file is `sidebar.svg`, named for the mark, as `chevron-down` and `quote` are.
- The toggle's words go through `railNameWords`, its first letter lowered ("Show this turn's asks", "Hide closed asks").
- The click holds for the dialog until it closes, whatever it shows next (a step, a rail entry, a sub-row's retarget, a
  Promote that makes a rail of one a rail of two), as the brief says; `retarget` leaves `railShut` alone. Without a click,
  the default is worked out at each draw from the rail shown, so a candidate's rail that grows from one to two (another
  candidate) opens by itself.
- A click on a rail of more writes the kept choice at once (`toggleRail`), also into `railKept`, so this dialog's own
  default agrees with what it kept; a click on a rail of one keeps nothing. A value of any other shape reads as nothing
  kept (`railPref`), and a storage that throws keeps the default and the click for this dialog alone.
- The demo keeps the choice too: unlike the Conclude text (the ledger's content, not kept in the demo), it is a view's
  preference, and the demo is where the owner tries the dialog.
- The primary in the footer: drawn by `primaryButton` (the panel's paste block's, held line for line to `askRail`'s),
  not by a third copy, with `w_auto` after its `w_full`; `askRail` still draws its own and is unchanged, so
  `test_list.mjs`'s pin holds. Its id is the rail's (`dt-sheet-`, `dt-promote-`, `dt-reopen-`, `dt-restore-`), so the
  scripts and checks that name it find it in either place. It is not dimmed while a paste is pending, as the rail's is
  not.
- The size before opening: `opensShut(p.rail)` is true only when the rail the opener gives lists exactly one ask
  (counted by id, a question never counting). No rail given (an opener that passes only the item) is estimated open, as
  the brief's "more" is: the dialog works its rail out itself and may list more. The kept choice is not read there: the
  panel's copy cannot read the dialog's storage (BUILD-NOTES-mod.md 6), so a rail of more is estimated open, the narrower
  and taller case, and a rail shut by the kept choice opens with room to spare. What the panel passes is unchanged, so
  `test_list.mjs`'s pin of the call holds.

### 33.4 Tests

`bash tests/test-detail.sh`: list 965, detail 4075 (was 3797), settings 966, links 476, clip 38, body-choice 127,
body-checklist 118, 0 failures. `python3 -I -B tests/test_no_keystrokes.py`: 1220, unchanged, no rule changed.
`herdr-app check "$PWD/mods/ledgr"` from the worktree passes (the scheduler warning as before), and so do the scratch
copies of 33.2.

New checks in `test_detail.mjs`, beside the frame's:
- the pure half (after `railSize`'s): `askWidth` (692 open, 940 shut, the difference the rail's width); `MEASURE`'s keys,
  frozen, no hard line length left in `FRAME` for them; the calibration (the old counts at 612 px, the title's with the old
  inset) and each inset's sum from the drawing's numbers; `lineChars` at 692 and 940, growing with the width, at least
  one, a width that is not a number; `askSize` shut (the same width, an explanation of 800 and a title of 70 shorter by
  their lines exactly, only `true` shuts it, never taller over four shapes, a card's label and consequence that wrap only
  open, the answer field's rows); `railSize` shut; `detailSpec` over eight rails (one, the same ask twice, by id, two,
  empty, none, not a list, an ask and a question); `opensShut`; `RAIL_KEY`; `railPref`; `railStartsShut` over ten cases;
- the words and the icon: `railToggleWords` for every lane, shut and open; `RAIL_TOGGLE_WORDS`; `sidebar.svg` in the set's
  style, a rounded rectangle and a line a third of the way in, top to bottom, nothing filled;
- the dialog (a section of its own after the frame's second round): a rail of one (A3) shut by default, no bar, the ask
  alone in the frame; the toggle first in the header, its name and tooltip, its icon, bare at 24 px, a button; the primary
  in the footer, at the right end before the chevrons, off at 0 with the rail's words and tooltip, its width `w_auto`
  after `w_full`, then with an answer its model's words, keycap, name, tooltip and click (the turn's answers); nothing asked
  of the rail's scroll while shut; the toggle opening it (the primary back in the rail, the footer as before, "Hide", the
  shown entry revealed, nothing kept) and shutting it again; a rail of more (A15) open by default with the primary in the
  rail, shut by the toggle and kept, then the footer's chevrons, ⌘↓ / ⌘↑, `detail:next` / `detail:prev`, `railTo`,
  `whole:A15`, `pick:A15:1` and `copy-answer:A15` all working while shut, the rail staying shut across the moves, opened
  again with its entry revealed and "open" kept; the kept choice as the next dialog's default (shut, then open), a rail of
  one shut whatever is kept and its clicks keeping nothing, a click holding across a retarget to a rail of more against the
  kept choice, a value of no known shape, a storage that throws; never both, never neither, open and shut, for A15
  (Paste), A3, the candidate A13 (Promote), the lapsed A14 (Reopen), the deferred A4 and the archived A16 (the archive's
  Reopen), the bar with the rail;
- the panel (the frame's review fix 2's block): A3 alone on its rail sized shut; given a long explanation, shorter shut
  than open, and the panel's dialog for it 940 wide at the shut height; a rail of more at the open estimate.

The checks were shown to reach the change on scratch copies of the mod, one mutation at a time: the footer never
drawing the primary, the rail drawn while shut, no toggle in the header, a rail of one starting open, the choice never
kept, the click reset by `retarget`, `detailSpec` ignoring a rail of one, `askSize` ignoring `shut`, the width back at
860, and the field's count a hard 70 again: each fails `test_detail.mjs`.

Checks changed, each because the frame is wider or the rail can be shut:
- the widths: `FRAME.width` and every size check's 860 are 940 (`askSize(null)`, `detailSpec` for an ask and with no
  item, `railSize` four times, the panel's two dialogs, the archived ask's dialog), "the board's width" now "the dialog's";
- the cards' numbers no longer list `cardLabelChars` and `cardLineChars` (a check of `lineChars`' 28 and 41 instead); a
  consequence that wraps to three lines is 100 characters at 41 to a line (was 80 at 36); a label of 60 is "28 to a
  line" (still two lines more);
- the explanation of 800 characters is ten lines with the rail open (86 to a line), not eleven: the words of two checks,
  and the checklist's "two short lines" sum's `21 * 11` is `21 * 10` (the other builder's check; only that term moved);
- every demo case: an ask has the frame and the toggle; its rail is drawn when it lists more than one ask (was: always);
- the header's order (the frame's and the checklist's) starts with `dt-rail-toggle`;
- A3's rail of one: shut, then opened by its toggle for its one entry (was: the list read directly);
- the candidate A13 (a rail of one): its rail entry and Promote read from the rail of two once A12 is made a candidate;
  before that, the rail shut and Promote in the footer; its rail's name read after its toggle opens it (and the toggle's
  name, "Show unconfirmed asks", first);
- the panel's A3 dialog: its height `askSize(…, {shut: true})`.
Nothing was removed without a replacement.

### 33.5 Not verified

Nothing is seen drawn: the toggle beside the tile, the rail gone and the ask at 940 px, the footer's button at its
content's width (`w_auto` after `w_full`) before the chevrons, the dialog at 940 px in the owner's windows, how near the
calibrated counts come to the drawn lines at 692 and 940 px. Not tried live: that the dialog copy's `localStorage` keeps
`detail.rail` across opens (BUILD-NOTES-mod.md 6 says an overlay's does; not tried for this key), whether the toggle's
tooltip shows over a dialog. `tests/run-all.sh` was not run (the lead runs it after the merge); `node tests/test_list.mjs`
ran inside `test-detail.sh` (what the panel passes is unchanged).

## 34. ASKED OF YOU as one flat list (2026-12-10; branch `asks-flat-list`)

The owner found the older turns' open asks buried: only the newest turn's group was open, every older one folded to a
line. ASKED OF YOU is now one list with no group by turn; a row names its turn on a small dim tag when the list holds
more than one turn; one paste block under the list pastes every answer waiting, as one answer sheet naming its turns;
the asks below the threshold are one fold behind the quiet line; the dialog's rail walks the same list. The spec as
built: `Detail.md` 19. Nothing of it is seen drawn.

### 34.1 Where it lives

- `listing.js`: `askList(items, threshold)` ({listed, below}: the one order the panel draws and the rail walks) and
  `manyTurns(listed)`; `laneOf`'s asks lane is `askList`'s listed, and a suggestion's lane is the fold, "below" (its ids
  `askList`'s below); `rowModel` gains `tag` ({text, tip} on a card or a line when `ctx.turnTag`, else null) and puts the
  turn in the tooltip's first line and the name when tagged; `quietOf` counts a new part, `below` (a suggestion `placeOf`
  keeps in "asks"); `ROW.tagTextMinW` (120); `sheetModel` unchanged (its doc: rows the whole list, below every suggestion
  whose answer the sheet carries).
- `words.js`: `turnTagWords`, `turnTagTip`; `askRowWords` and `railEntryWords` take `turn`; `QUIET_PARTS` and the quiet
  words gain `below` ("below threshold"), `QUIET_TIP` names it; `FRAME_WORDS.rail` "Asks of you"; `RAIL_NAMES` gains
  `below`, "Asks below the threshold"; `fieldTip(paste)` names no turn.
- `panel.js`: `body`'s ask lane (the flat list, the error lines at its top, `ctx.turnTag`, one paste block); `askRow`
  draws the tag; `pasteBlock(out, t, s, sm)` (ids `sheet`, `sheet-bar`, `copy-sheet`, key `sheet`); `pasteKey` and the
  commands `copy-answers` and `suggestions` (alias `below-threshold`); `answersWaiting`; `suggestions(out, t, st, s, sug)`
  drawn by `quietLines`, after the candidates' line; `observe` lights `sug:<session>`, and the quiet line takes that light
  while it is closed. Gone: the group heads, `this.unfolded`, `this.folded`, `cursorTurn`, the `groupOpen` import.
- `store.js`: `groupOpen` removed (the panel was its only user; `test_store.mjs` held it).
- `reader.js`: `copyAnswers(s, turn, cx, own)` stages every open ask with an answer whatever its turn, in the order asked
  (turn, then `seq`); `stageAnswers(s, group, cx)` (no turn) hands the answers' turns to the sheet.
- `confluence.js`: `answersSheet(sessionId, turns, items)` takes a turn or a list ("from turns 12 and 17"); `sheetOverCap`
  names no turn.
- `detailing.js`: `railOf` no longer keeps only the shown ask's turn; `sheetCount(items, own)` (no turn).
- `detail.js`: `primaryOf` (sheetCount), `railView` (each entry's turn), `pasteSheet`'s and the `btw` command's words,
  comments. `views.js`: `answerBox` calls `fieldTip(paste)`. `main.js`: the command list's words.
- Tests: `test_list.mjs`, `test_detail.mjs`, `test_store.mjs`, `test_seams.mjs`, `test_corpus.mjs` (its doc), five
  corpus cases, `test-detail.sh` (its comment). `ledgr_landing.py`, the hooks, the writer and the MCP server are
  unchanged.

### 34.2 UI methods

None new to the mod. The tag is `div().id().flex_shrink_1().min_w(0).h().line_height(px).truncate().text_size()
.text_color().tooltip().child()`, each already called in `panel.js` (`listRow`'s state word: `flex_shrink_1`, `min_w(0)`,
`truncate`; `askRow`'s card: `line_height` with a px string, `h`); the paste block, the fold line and the rows are the
methods they had. `test_detail.mjs`'s stub checks every method against `~/.config/herdr-app/gpui-kit.d.ts`.

`herdr-app check` reached it: a scratch copy of the mod (in the session's scratchpad, outside the repository and Herdr's
home) with `config.js` `FORCE_DEMO` true built the panel on the demo, whose list holds two turns (turn 17's nine asks
and turn 12's A3), so ten tags are drawn: its `--print-spec` holds `row-turn-<id>` ten times ("turn 17" nine times,
"turn 12" once, each with "Asked at turn N"), the one block (`sheet`, `sheet-bar`, `copy-sheet`), the quiet line and no
`grp-` id. A method no element has (`not_a_method_xyz`), put on the tag's chain, failed the check ("unknown element
method", at `askRow` from `listRow` from `rowEntry`), so the check builds the tag. It builds; it does not lay out or paint.

### 34.3 Decisions (the brief left them open, or the code made them)

- The order. The brief: the cards first, then the rest; the newest turn first in each; inside a turn today's order. A
  card is `askLook`'s "card" (open, counted, blocking); inside a turn today's order is blocking first, then `seq`, so an
  answered ask that blocked (a line) stands first among its turn's lines, as it did in its group.
- Where the suggestions' rows belong for the rail. `placeOf` still says "asks" for a fresh suggestion, but its row is now
  drawn in a fold, so `laneOf` gives it that fold's lane, "below", and its rail is the fold's asks ("An ask in a fold keeps
  its fold's rail"). The list's rail leaves the suggestions out (they are not on the list); before, a turn's rail held its
  suggestions last. Five corpus cases read `laneOf`'s lanes as `panel.asks`; their suggestions are now `panel.below`
  (below, Tests).
- The fold's place behind the quiet line: second, after the candidates' line and before OLDER THAN A DAY, so the
  suggestions' two folds (fresh and old) sit side by side and "unconfirmed (N)" stays the first fold, as 12.3 has it. Its
  open state is per session (`sugOpen` holds session ids), as the candidates' is, since the turn groups' lines were per
  session and turn; closed by default, as they were.
- The tag decided over the whole list (`manyTurns`), handed to `rowModel` as `ctx.turnTag` (the panel sets it in `body`
  before it draws the list), so a ghost row fading out carries the same look and a row of another lane never gets one. A
  ghost does not count towards "more than one turn", so a list does not gain tags for a fading row.
- The tag's words: "turn 17", its tooltip "Asked at turn 17"; the row's tooltip and name gain ", turn 17" after the
  handle only when the tag is drawn, so a one-turn list reads as before.
- The tag's place: after Done (when shown) and before the tick's column, so the tags line up as the ticks do and Done
  takes its room from the request as before.
- Narrow rows. The tag shrinks first: it is `flex_shrink_1().min_w(0).truncate()`, and the request's column takes
  `min_w(ROW.tagTextMinW)` only while a tag is drawn (its flex basis 0 freezes it at that minimum when the row shrinks,
  so only the tag gives). First written as `t.ts(120)` (scaled with the text); changed to 120 px unscaled because at text
  scale 1.6 a hovered card at the panel's 280 px minimum would then overflow its row by about 50 px, where it fits with
  120 (a check in `test_list.mjs` adds it up). The cost: a tag cut to "tu…" at the narrowest.
- How several turns' answers travel: one sheet, one marker, its second line naming the turns, the answers in the order
  asked. `ledgr_landing.py` never reads that line and finds asks by handle, unique per session, so one `answers_landed`
  lands each once; nothing in the hook, the parser, the store or the writer changes. One sheet per turn was the brief's
  example: `detect_all` would read it as several messages and several events, and the composer, the cap and the flash's
  words would have to deal in sheets; nothing it would add.
- What "every answer waiting" holds: Reader `copyAnswers`' old rule without the turn (every open ask with an answer,
  those below the threshold too), so an old suggestion in OLDER THAN A DAY with an answer is pasted, as its turn's paste
  pasted it before. `sheetModel` is given it among `below`, so the button's N counts exactly what is pasted (before, the
  block's N left such an answer out while its paste carried it).
- `copyAnswers` keeps its `turn` argument, which now picks nothing: `test_no_keystrokes.py` rule 7 pins `pasteSheet`'s
  call as the text `this.copyAnswers(s, it.anchor?.turn, cx, id)`, and the brief forbids changing that file; the panel
  passes null. Dropping it is a one-line change there and in `detail.js`, left to the lead.
- `stageAnswers(s, group, cx)` and `sheetCount(items, own)` lose their turn (no test pinned them); `answersSheet` keeps
  taking a number, so its old callers and checks are unchanged, and takes a list too.
- The error lines: at the top of the list, newest first; the last ten turns' as before, and an older turn's whose ask is
  still in the lane (its group drew it under the head before, whatever its age).
- "Nothing asked of you in this session." when no ask is listed and no error line is drawn; with only suggestions, the
  quiet line names them.
- The command `copy-answers` pastes what the block pastes (it pasted the newest turn with a typed answer); `suggestions`
  opens or closes the one fold and, opening, the quiet line (as `unconfirmed` does), since the fold is behind it.
- The rail's names: "Asks of you" (the lane is ASKED OF YOU; the toggle reads "Show asks of you"), "Asks below the
  threshold" for a suggestion's. Every rail entry's tooltip names its turn, a fold's too, since a fold's asks were of any
  turn already.
- The tests' rail of one. Turn 12's A3 was the demo's ask alone on its rail; on the one list it has company, so the
  checks of a rail of one (shut by default, the toggle, the primary in the footer, the kept choice, the panel's sizing)
  use the deferred A4, alone in its fold; for "Paste 0" the demo's A5 draft is cleared too, since the button now counts
  every turn's answers.
- `test_detail.mjs` runs `python3 -I -B` once (the landing parser, as `test_body_checklist.mjs` does); `test-detail.sh`'s
  comment says so.

### 34.4 Tests

`node tests/test_list.mjs`: 1019 (was 965). `bash tests/test-detail.sh`: list 1019, detail 4234 (was 4172), settings 966,
links 476, clip 38, body-choice 127, body-checklist 130, 0 failures. `bash tests/test-seams.sh`: 240, unchanged (section i:
every counted ask drawn as `row-<id>`, the lane's count, the chip and `open_asks` agree at needed and blocking). `node
tests/test_corpus.mjs`: 53 cases at 15, 53 passing. `bash tests/test-store.sh`: store 2417, writer 1226. `bash
tests/test-nav.sh`: nav 364, unchanged. `python3 -I -B tests/test_no_keystrokes.py`: 1220, unchanged, no rule changed.
`herdr-app check "$PWD/mods/ledgr"` passes (the scheduler warning as before), and so does the scratch copy of 34.2.
`tests/run-all.sh` and `test-hooks.sh` were not run (the landing is unchanged).

New checks:
- `test_list.mjs`: the tag on a card and a line with several turns (its words, tooltip, the row's tooltip and name), none
  with one turn or turnTag false, none on a suggestion, candidate, deferred, closed or archived ask, a question, a pin, a
  branch, or an ask with no turn; `turnTagWords`, `turnTagTip`, `askRowWords` with a turn; the tag as text (its chain,
  after Done and before the tick, the request's minimum beside it, none in `listRow`) and the 280 px fit at scale 1.6;
  `askList` over five turns (every ask listed, none folded, the order, the suggestions apart, at three thresholds, an
  answered blocking ask, a ghost's place, nothing given), `manyTurns`, `laneOf` over five turns, `quietOf`'s `below`;
  `sheetModel` with five turns' rows and an old suggestion's answer; the body as text (no group head, no group state, no
  `groupOpen` in `store.js`, the list drawn in `askList`'s order with `ctx.turnTag`, the error lines first, the empty
  line's condition, one block over the list and its `below`, under the last row, before the quiet line); `pasteKey`,
  `copy-answers` and `answersWaiting` (evaluated); `cursorTurn` gone; the fold behind the quiet line as text (after the
  candidates', before the footer's folds, its key, words, per session, its light), the `suggestions` command, `observe`'s
  key; `QUIET_PARTS`, `quietFoldWords("below")`.
- `test_detail.mjs`: `railEntryWords` with a turn; the rail's names for `below`, no name saying "turn"; the rail of A15
  across turns (turn 17's and turn 12's A3, each entry naming its turn, ⌘↓ walking into turn 12, a click across turns);
  the suggestion A12's own rail (the fold, its name, drafted); A3 the last of ten; the deferred A4 a rail of one; the
  panel on the demo with five turns (every listed ask drawn and tagged, in `askList`'s order, one block), one turn left
  (no tag, nor in a name), A3 drawn at once with its tag, tooltip and name; the below-threshold fold drawn (out of the
  list, the quiet line's words, its line second, its tooltip, Enter, its rows newest turn first with Promote, the
  commands, its light, the quiet line's light); the panel's one block (under the last row, no turn's block, its entry,
  every turn's rows on the bar, an answer of turn 12 joining turn 17's: Paste 2, one sheet naming both turns in the order
  asked, by the click, ⌘Enter and `copy-answers`); live, ⌘Enter on A15 staging A3's, A5's and A15's answers as one sheet
  through the one door, `ledgr_landing.py` `detect_all` reading one message with each handle once and each answer whole,
  and a `Store` given that `answers_landed` marking each of the three answered once at turn 19 and nothing else.
- `test_store.mjs`: `answersSheet` with a list of turns (two, three, one, none, nothing that is a turn).

Checks changed, each because the change moves what it pinned:
- `test_list.mjs`: the model's fields (`tag`); `ROW` (`tagTextMinW`); the paste block as text (the body's `sheetModel`
  call over the list, `pasteBlock`'s ids and key, `copyAnswers(s, null, cx)`; "before the turn's below-threshold line"
  now "under the last row, before the quiet line"); `pasteKey`'s "the cursor's turn, else the newest" now every answer
  waiting; `cursorTurn`'s twelve evaluated cases removed with it (replaced by `answersWaiting`'s three); `moveCursor` and
  `keepPlace`'s keys `group:7`, `sheet:7`, `sug:7` renamed `err:7`, `sheet`, `sug` (keys the list draws now; the pure
  checks are as they were); `laneOf`'s asks lane (seven ids, the suggestions out, neighbours of seven), a suggestion's lane
  (the fold), threshold blocking (the list and the fold), the candidates' asks lane (`A7` alone, `A8` its fold); the quiet
  line's light (`sug:` too), `quietOf`'s source, its counts and words (`below`), the empty case (a fresh suggestion is
  quiet now: an answered ask in its place), the body's messages ("after the list").
- `test_detail.mjs`: `railOf` (the asks lane every turn's: five entries, the last one turn 3's); `sheetCount` (no turn;
  "another turn: none" now "another turn's answer counts"); the rail names and toggle words ("Asks of you", `below`);
  `frameTip`'s list; the field's tooltip and `fieldTip(true)`; next and previous (A3 in the suggestion A12's place on
  A15's rail, A3's rail ten, the rail of one A4's); the frame's rail order (no turn filter), its `sheetCount` and "nothing
  to paste" (every draft cleared); fix 5's ninth entry (A3); fix 8's rail name; fix 2's sizing (the rail of one A4, the
  list's asks every turn's, A3 sized for the whole list); the rail-shut section's rail of one (A4, its toggle words, A5's
  draft cleared for Paste 0, the click's sheet with A4); A15's toggle words; the sheet cap's words; a candidate's and a
  lapsed ask's rail entry (with "turn 17"); the panel's paste block (ids, rows, key, ⌘Enter's words); A3's panel block
  (drawn at once, no group to unfold); the cold session's order (no `group:6`, no `sug` key); a counted ask drawn as a row,
  not "a row or its group"; the unused stub Reader's `copyAnswers` and `stageAnswers`.
- `test_seams.mjs`: two checks that read `grp-<turn>` (each counted ask's group drawn) now read `row-<id>` (each counted
  ask drawn): stronger, since nothing folds.
- `test_store.mjs`: `groupOpen`'s seven checks (the fold rule) now two (`groupOpen` gone; turn 1 still holds the
  blocker); the import; `sheetOverCap`'s words.
- The corpus: `audit-table-loop`, `below-setting-block-reask`, `below-setting-fold`, `below-setting-revise`,
  `below-setting-threshold-lag` expected their suggestions in `panel.asks`; they are in `panel.below` now (`laneOf`'s
  lane for them), the counted asks still in `panel.asks`. Their counts, chips and `open_asks` are unchanged.
Nothing was removed without a replacement.

### 34.5 Not verified

Nothing is seen drawn: the tag beside the tick, its dim colour on a card, a tag cut to "tu…" at the narrowest, the
request's 120 px at scale 1.6 (computed, not seen), the block under a long list, the fold behind the quiet line. Not
tried live: a sheet of several turns pasted into a real Claude Code prompt and landing through the hook (the landing is
tested through `ledgr_landing.py` itself, not through `claude_hook.py`), and how an agent reads "from turns 12 and 17";
⌘Enter reaching the panel (as 27.5). Stale words outside this piece's files, left for the lead: `README.md` 99, 103, 107
and 176 ("the turn's answers", "A turn's asks end with a bar", "an ask's turn"), `RECIPE.md` 201, 227 and 470, CLAUDE.md
(Architecture line 8's turn groups, paste block, `cursorTurn`, `sheet:<turn>`; the key bindings' "the turn its cursor
stands in"; the design log's `groupOpen`), `CHANGELOG.md`, `docs/preview-recipe.md` 54 and 132 (`ledgr.below-threshold`
now opens the one fold behind the quiet line), `BUILD-NOTES-mod.md` 534 and `Herdr ledger mod design.md` 1219
(`groupOpen`).

## 35. The settings rows for a turn's end (2026-12-10; branch `settings-turn-end`)

The settings dialog's part of `docs/design/Asks.md` 19 (the hand-back behind a setting): two rows under "Asks below the
threshold", the JavaScript reading of `extract.mode` (19.1) and the adapters' tooltip (19.6's last line). The spec as
built: `Asks.md` 19.6. The Python side (the Stop hook, `ledgr_handback.py`, `ledgr_config.turn_end` and `handback_text`,
the doctor, the installer) is another piece and is not on this branch. Nothing of it is seen drawn.

### 35.1 Where it lives

- `config.js`: `EXTRACT_MODES` (`block-first`, `agent`, `block-only`: the values the row writes, in its order) and
  `turnEndOf(cfg)` (`"agent"` for exactly `agent`, `"none"` for exactly `block-only`, `"model"` for anything else,
  `always-model` included); `LIMITS.handback` (1,200).
- `words.js`: `TURN_END_WORDS` and `TURN_END_LINES` (19.6's words), `HANDBACK_TEXT` (ledgr's words: the text of
  `bin/lib/asks-handback.txt` without its last line break), `HANDBACK_LINE`, `HANDBACK_EMPTY` (the field's
  placeholder), `HANDBACK_RESET` and `HANDBACK_RESET_OFF` (the icon button's word and its tooltip while off),
  `handbackCutWords`, `handbackSavedWords`; `SETTING_WORDS.turnEnd` and `.handbackText`.
- `settings.js`: `SETTING_KEYS` and `SETTING_PATHS` gain `turnEnd` (`extract.mode`) and `handbackText`
  (`extract.handbackText`) after `belowThreshold`; `TURN_END_VALUE` (a reading of `turnEndOf` as the value its chip
  writes); `HANDBACK_FIELD` (3 to 12 rows), `HANDBACK_PAUSE_MS` (800); `cutAt`, `handbackOwn`, `handbackOwnOf`; a private
  `withCaret` over `detail.js` `caretAfter`; a private `closingCx`. `settingRows` (the turnEnd line by value; the
  handbackText row only while turnEnd is `agent`), `editFor`, `savedLine`; on `Settings`: the field made in the
  constructor (`hbInput`, a `TextareaState`), `showHandback`, `typeHandback`, `flushHandback`, `resetHandback`,
  `handbackRow`, `control`'s three chips, `set`'s `after`, `onConfig`, `start` and `release`.
- `adapters.js`: `asksMode` counts the extractor as in use only when `turnEndOf` is `"model"`; with `agent` the
  "declares asks" tooltip says a reply without a declaration that reads like a request is sent back to the agent once,
  and the "no asks" one names `agent` beside `block-only`.
- `icons/reset.svg` (new): a counter-clockwise arrow, 16 × 16, stroked in `currentColor` at 1.5, as the others.
- Tests: `test_settings.mjs`, `test_detail.mjs` (asksMode). Nothing else changed: no Python, no hook, no
  `test_no_keystrokes.py` rule.

### 35.2 UI methods

New to `settings.js`, each already used elsewhere in the mod (`views.js` `answerBox` and `iconButton`, `detail.js`
`makeAnswer`), checked against `~/.config/herdr-app/gpui-kit.d.ts`: `TextareaState.new({placeholder, value, rows})`
(21566), its `set_auto_grow` (21551), `on("change")` (21547), `value` (21543), `set_value` (21545), `selected_range`
(21541), `set_selected_range` (21539); `Textarea.new` (21570); on elements `w_full` (20027), `items_start` (5881), `pl`
(1444), `pr` (1446), with `min_w` (1426), `py` (1452), `rounded` (1456), `border_1` (1518), `border_color` (1374), `bg`
(1368), `flex_1` (2983), `text_size` (1480), `text_color` (1478); through `iconButton`, `role` (1034),
`accessibility_label` (1023), `tooltip` (989), `opacity` (1438), `size` (1474). `test_settings.mjs`'s stub checks every
element method against that file.

`herdr-app check` reached it: a scratch copy of the mod (in the session's scratchpad, outside the repository and Herdr's
home) whose `main.js` builds the settings dialog, with its props set to the demo and `demoConfig` given
`extract.mode: "agent"`, passed, and its `--print-spec` holds `st-row-turnEnd`, the three chips `st-turnEnd-*`,
`st-row-handbackText`, `st-handback-box` with a `Textarea` in it, and `st-handback-reset` (role button, its name "Put
ledgr's words back", its tooltip "These are ledgr's words", opacity 0.5, `mods/ledgr/icons/reset.svg`), then the line.
The same copy with `.not_a_method_xyz()` put on the field's chain failed ("unknown element method `not_a_method_xyz`",
at `handbackRow` from `row` from `render`). So the check builds the field. It builds; it does not lay out or paint.

### 35.3 Decisions (the brief left them open, or the code made them)

- `withCaret` and `caretAfter` live in `detail.js`, not `detailing.js` as the contract and the brief name them, and
  `withCaret` is not exported. `settings.js` imports `caretAfter` from `detail.js` (exported, pure) and keeps its own
  eight-line `withCaret` of the same shape. Moving both into `detailing.js` would be the cleaner home, and is outside
  this piece's files. (`main.js` imports `detail.js` already, so nothing more is loaded.)
- The write cadence: once typing pauses 800 ms (as an answer's draft, `Reader.typeDraft`; a later change starts the pause
  again, so one write per pause), at once on the icon button, and at the close. Nothing is written when the words come to
  what `config.json` holds already (words that trim to the stored ones, ledgr's words with the key out).
- The close: `release()` has no context (`main.js` `close` hands it none), and `saveConfig` needs one only to start its
  task and ask for a redraw, so `release` hands it `closingCx` (its `spawn` runs the task at once, its `notify` does
  nothing) and then awaits `settleConfig` as before; with a write already running, the words join that task's queue.
  So the close goes through `saveConfig` and `editConfig` like every write, inside Herdr's 250 ms for a close (not
  measured).
- A failed write (a stale file, a refused write) keeps the field's words and leaves them waiting, so the next pause or
  the close writes them again; the other rows show the file's value after a failure, but a text field that threw the
  person's words away would lose typing. The status line says it was not saved, as for every row.
- What the field shows: the person's words, trimmed and cut at 1,200 as the hooks take them, else ledgr's. Words stored
  that equal ledgr's (after trimming) count as none: the field shows ledgr's words, unoutlined, the icon button off, and
  the key stays in the file until the person types (then it is taken out). Words stored past 1,200 characters (by hand)
  show cut, and the file keeps them whole until the person types.
- The stored value is trimmed, but the field keeps what was typed (a trailing space survives the write being read
  back): the field follows `config.json` only when the stored words differ from those it last showed or wrote
  (`hbShown`), and never while words wait or are being written. A hand edit, or another copy's write, is followed with
  the caret kept.
- The key is taken out, never written, for ledgr's words, an empty field or blanks; an `extract` that is not an object
  is left as it is then (nothing to take out), and is replaced by an object when words of the person's own are written,
  as the other `extract` rows do.
- The cut counts UTF-16 units, never inside a surrogate pair; the hooks count code points, so what this side keeps is
  never cut there. A cut sets the field through `withCaret` and the status line says so.
- The row's value is the `extract.mode` its chip writes (`TURN_END_VALUE[turnEndOf(cfg)]`), so a hand-written
  `always-model` or an unknown word shows as A small model, as the hooks read it, and a click there writes nothing.
  `editFor("turnEnd")` takes only the three values. Changing the mode keeps the person's words in `config.json`.
- The field is made in the constructor whatever the mode (a state is never made in render), drawn only while the row
  shows The agent; a click on The agent shows it at once.
- The layout: the label on its line; the field the row's width under it, in a frame like the editor field's (outlined
  in the accent colour while it holds words of the person's own, as the editor field is for a command of your own); the
  icon button inside the frame at its right, bare, 24 px, as the answer field's icons; the line under the field (19.6:
  "under it the line"), where the other rows put their line under the label.
- The icon: no icon of the mod's fitted "put back", so `icons/reset.svg`, a counter-clockwise arrow. The button is off
  while the field holds ledgr's words, its tooltip then "These are ledgr's words"; its accessible name is always its
  word, "Put ledgr's words back".
- Words of mine, not in 19.6: the placeholder "Left empty, ledgr's words are used." (on the surface only when the field
  is empty; without it an empty field would not say that ledgr's words are sent), the icon's word and its off tooltip,
  the cut's line, the saved lines ("What the agent is told: your own words (extract.handbackText in
  ledgr-data/config.json)." and "...: ledgr's words (extract.handbackText taken out of ledgr-data/config.json)."), the
  adapters' tooltips. 19.6's labels, chips and lines are used as written; each label was checked against CLAUDE.md's
  Vocabulary.
- 3 to 12 rows: by an estimate (not measured), ledgr's words take about five lines at the dialog's width in a
  1,400 px window, and 1,200 characters about twelve.
- The demo: the field shows when The agent is clicked; typing changes memory only, said on the status line; the close
  writes nothing.
- `config.js` cannot import `words.js` (the engine rule: `config.js` is an engine file), so the comparison with ledgr's
  words is `settings.js` `handbackOwn`, not a `config.js` reader.
- The test's stub gained a selection (set_value puts it at the start, as Herdr's does) and records a tooltip, a role, an
  accessible name and an opacity.

### 35.4 Tests

`node tests/test_settings.mjs`: 1186 (was 966). `node tests/test_detail.mjs`: 4242 (was 4234). `node tests/test_list.mjs`:
1019, unchanged. `python3 -I -B tests/test_no_keystrokes.py`: 1220, unchanged, no rule changed (rule 12 still finds
`this.saveConfig(edit` in `set`). `herdr-app check "$PWD/mods/ledgr"` passes (the scheduler warning as before), and so
does the scratch copy of 35.2.

New checks in `test_settings.mjs`: the keys and paths; the two rows' place (directly under Asks below the threshold, the
field directly under the first, and only for `agent`); 19.6's labels, chips and lines; `turnEndOf` on the three values,
`always-model` and odd inputs (case, spaces, not a string, `extract` not an object); `EXTRACT_MODES`, `TURN_END_VALUE`;
`LIMITS.handback`; `HANDBACK_TEXT` equal to `bin/lib/asks-handback.txt` less its last line break (the file read from the
repository), no space at either end, naming `{sentence}`; `handbackOwn` (trimmed, ledgr's words and blanks none, not a
string none, the cut, a surrogate pair), `cutAt`; `editFor` for both (inside `extract`, the rest kept, the key taken out
for ledgr's words, blanks and null, nothing made for none, bad values refused) and `savedLine`. Drawn: the chips, their
words and tooltips, the line by value, no field for the small model, the field for the agent (its state, rows,
placeholder, text size, the label above and the line below, the icon button's name, role, icon and no drawn word, off
with its tooltip for ledgr's words); a click on The agent writing `extract.mode` alone; typing writing nothing at once,
one write per pause, trimmed, the field keeping its text; words that trim to the stored ones writing nothing; the cut at
1,200 with the caret kept; the icon button putting ledgr's words back (the caret not at the start) and taking the key out,
every other key kept; ledgr's words typed back or an empty field; a hand edit followed with the caret kept, the key
taken out by hand, words waiting not replaced and written after; a stale write keeping the words, which the close then
writes, the closed record's last words; words typed just before closing written by the close, once; the close with
another write running (both written, in order); the demo (shown, memory only, nothing written at the close); sizes at
100 % and 160 % (the chips as Threshold's, the field's text and its line), and the dialog with the agent drawn at both
scales. In `test_detail.mjs`: `asksMode` with `agent` (no extractor said, the hand-back said), `always-model` (the
extractor), `prose` with `agent` and `block-only` (no asks, each named), an agent ledgr cannot read.

Changed: three checks that read every row as drawn (`SETTING_KEYS`, the defaults' rows and their values, each row drawn
with its label and line) now leave What the agent is told out at the default mode and check it is not drawn there; the
odd config (`cfgX`) carries `mode: "agent"` and words of its own, so both rows' values are read there.

Each part was shown to reach its check on the worktree's `settings.js`, one change at a time and put back: no write at
the close, the caret not set, ledgr's words written as the person's, the field replaced while words wait, no cut, a
failed write's words not kept, the field drawn for every mode, a write at once with no pause: each fails the test.

### 35.5 Not verified

Nothing is seen drawn: the field's growth inside the dialog's scrolling body, the icon inside the frame, the accent
outline, the placeholder. Not tried live: whether Herdr's textarea fires `change` on a `set_value` of ours (both are
handled: the field's text is noted before the set), whether Esc inside the field closes the dialog (the editor field
has the same question), the close's write inside Herdr's 250 ms, and the hooks reading `extract.handbackText` (the
Python side is not on this branch; the reading here follows 19.4's words: trimmed, empty, missing or not a string is
ledgr's, cut at 1,200). A check holding `handbackOwn` equal to `ledgr_config.handback_text` on the same inputs belongs
with the Python piece. Stale words outside this piece's files, left for the lead: `main.js` 14 to 16 (the settings
dialog's rows).

### 35.6 Where a small model's key goes (2026-12-10; branch `settings-key-hint`)

The owner, shown the row: "does it tell them where to put a key for 'a small model'?" It did not. Now, while the row
shows A small model, its line says where the key of the provider `extract.provider` names is read from, and for a
provider that reads a key the command that stores it is drawn under the line. The spec as built: `Asks.md` 19.6.
Nothing of it is seen drawn.

- Which providers read a key, from the Python side (read, not run): `bin/providers/__init__.py` `call` takes
  `ex.get("provider") or "anthropic"`, reads a key through `ledgr_core.read_key(name)` for every provider but `cli`
  (`LEDGR_<NAME>_KEY` in the environment first, else the Keychain item, service `ledgr`, account the provider's name),
  and fails with "no credential" only where `KEY_REQUIRED` says so: `anthropic`. `openai-compatible` sends the key when
  one is stored and no `Authorization` header otherwise (a local server); `cli` runs `claude -p` on the subscription
  and reads none; any other name is "unknown provider", the turn's error in the list. The installer never writes
  provider `none` into `config.json` (it means `block-only`), so a person who installed with none and clicks A small
  model has `anthropic`, and is shown its key.
- `settings.js`: `PROVIDER_KEYS` (`required`, `optional`, `none`), `providerKeyOf(cfg)` (`{name, key, command}`: a
  missing, null, empty, false, 0 or empty object or array value is `anthropic`, as Python's `or`; any other value that
  is not exactly one of the three is `unknown`, shown as written), `settingRows`' turnEnd line by provider and its
  `command` (that row only; null for The agent, Nobody, `cli` and an unknown value), `Settings.keyCommand(t, cmd)`
  (`st-key-command`, a div with the tooltip, holding `TextView.markdown("st-key-command-md", md).selectable(true)`,
  `md` the command as one code span, no link handler), drawn by `row` under the line.
- `words.js`: `TURN_END_MODEL_LINES` (one per provider), `turnEndModelLine(provider)` (an unknown value's line, the
  value cut at 40), `keyCommandWords(account)`, `KEY_COMMAND_TIP`; `TURN_END_LINES["block-first"]` is now the
  `anthropic` line, so `SETTING_WORDS.turnEnd` carries the default's.
- The copy button the brief asked for was not built at first: rule 12 of `test_no_keystrokes.py` banned
  `write_to_clipboard(` in `settings.js`. Built the same day (branch `copy-everywhere`) once the owner asked for it and
  for the rule to be relaxed for exactly this: `keyCommand` is now a row (`st-key-command-row`) of the command
  (`st-key-command`, unchanged, still selectable) and `iconButton` `st-key-command-copy` (bare, 24 px, the `copy` icon,
  `CODE_WORDS.copy` its tooltip and name), whose click is `copyKeyCommand(cx)`: `cx.write_to_clipboard(keyCommandWords(
  providerKeyOf(this.cfg).name))` when that provider reads a key, the status line `codeCopiedWords` ("(demo) " first in
  the demo, as `detail.js` `copyCode`). Rule 12 now allows `write_to_clipboard(` once in `settings.js`, pins
  `copyKeyCommand`'s body whole (whitespace aside), requires `copyKeyCommand` named twice there (its definition and the
  button's `iconButton(…)` call, pinned as text inside `keyCommand`) and in no other file, and pins `words.js`
  `keyCommandWords`; `read_from_clipboard(` stays banned. No UI method is new to `settings.js` (`h_flex`, `gap`,
  `items_start`, `flex_1` and `iconButton` were used there already).
- The words: each line stays one sentence, what the value does first, where the key is read from after it; the
  tooltip carries the rest (`security` asks for the key; `./install.sh --check` says whether one is stored), so the
  dialog never says whether a key is there. The command is the one `README.md` and the doctor give; it does not carry
  `-U`, so it adds a key and does not replace one (`security` refuses an item that exists).
- Not on the surface, read and left: the environment variable `LEDGR_<PROVIDER>_KEY`, which wins over the Keychain;
  `extract.cli_fallback`, with which `anthropic` uses `claude -p` when no key is stored (the line still says the key
  is read from the Keychain, which is true); `extract.base_url` unset for `openai-compatible` (the line names it).

UI methods new to `settings.js`, each in Herdr's `~/.config/herdr-app/gpui-kit.d.ts` as read 2026-12-10: `TextView`
20795, `TextView.markdown` 20797, `selectable` 20786; on the div, already used in this file, `id` 1129, `w_full` 20027,
`min_w` 1426, `text_size` 1480, `text_color` 1478, `tooltip` 989. `herdr-app check` reached it: a scratch copy of the mod
(in the session's scratchpad, outside the repository and Herdr's home) whose `main.js` builds the settings dialog and
whose `settings.js` takes as its props the demo (the defaults: A small model, `anthropic`) passed, and its
`--print-spec` holds, in `st-row-turnEnd` after the three chips, the line naming the Keychain item, then the div
`st-key-command` (`w_full`, `min_w 0`, `text_size 11`, its tooltip) holding the `TextView` `st-key-command-md`,
`:selectable true`, whose markdown is the command `security add-generic-password -s ledgr -a anthropic -w` in one code
span. The same copy with `.not_a_method_xyz()` on the
div's chain failed ("unknown element method `not_a_method_xyz`", at `keyCommand` from `row` from `render`), and so did
one with it on the `TextView`'s chain. It builds; it does not lay out or paint.

Tests, before and after, each started from `mods/ledgr/bin`: `node tests/test_settings.mjs` 1186, 1342; `python3 -I -B
tests/test_no_keystrokes.py` 1236, 1236, no rule changed. `herdr-app check "$PWD/mods/ledgr"` passes before and after
(the scheduler warning as before). New checks: the providers and `KEY_REQUIRED` read from `bin/providers/__init__.py`,
the Keychain read from `ledgr_core.py`, the three known to `settings.js` and `words.js`; `providerKeyOf` on each
provider, the defaults, empty values, odd configs and names that are not providers (`Anthropic`, `constructor`,
`__proto__`, a number, a list); each provider's line and command, none for The agent and Nobody whatever the provider;
the command equal to README's; the tooltip naming the doctor and claiming nothing; each line one sentence; drawn: the
line, the command under it in one selectable `TextView` with no link handler, its tooltip, not a button, no icon in the
row, its size at 100 % and 160 %, nothing written, copied or run; per provider in config.json, its line and its
command or none; Nobody then A small model clicked (the command at once, only `extract.mode` written); the provider
edited by hand (followed); the demo. Changed: the check of `TURN_END_LINES` (its `block-first` line). Not seen drawn:
the code span's look in the dialog, its wrapping in a narrow window, the tooltip over a selectable text, and whether
Herdr's selection in a `TextView` copies with ⌘C there (the dialog relies on it and does not test it).

## 36. Code that copies with a click (2026-12-10; branch `copy-code`)

The owner: "in the 'details' pane it often asks me to 'run code' for something and since there isn't a right-click, we
should add a 'copy' button to any code snippet." In the detail dialog a code span that is not a path is now a copy link,
and a fenced block gets a copy button; a click puts the code on the clipboard and says so on the status line. The spec as
built: `Detail.md` 20. Nothing of it is seen drawn.

### 36.1 Where it lives

- `links.js` (pure, still imports nothing): `COPY_BASE` (`https://ledgr.invalid/copy/`), `copyLinkFor(code)`,
  `parseLink`'s `{kind: "copy", code}` (an empty code is `none`), `codeToCopy(code)`, `findCode(text)`, `splitFences(md)`;
  `findPaths` and `findCode` share one walk (`scan(text, copies)`); `linkify` writes a copy link for each `findCode` hit;
  `proseRanges` reads a fence after any indentation and quote markers (`FENCE_ANY`) and, as CommonMark, no backtick fence
  whose rest holds a backtick; `enc` encodes a lone surrogate as U+FFFD (`wellFormed`) where `encodeURIComponent` throws.
- `views.js`: `readable` draws a text with a top-level fenced block holding code in parts (`<id>-parts`, `<id>-<k>`),
  `codeBlock` (`<id>-<k>`, `-code`, `-md`, `-copy`), `CODE_GAP` (8 as built; 14 since the owner's first look, 36.6).
- `detail.js`: `openLink` sends a copy link to `copyCode(code, cx)` (in the copies' section, beside `copyText`).
- `words.js`: `CODE_WORDS` (`copy: "Copy"`), `CODE_CUT` (60), `codeCopiedWords(code)`.
- `icons/copy.svg` (new): two sheets, a rounded front one and the back one's edge, 16 × 16, stroked in `currentColor` at
  1.5, as the others.
- Tests: `test_links.mjs`, `test_detail.mjs`. Not changed: `fixtures.js`, `body-checklist.js`, `body-choice.js`,
  `detailing.js` (`hardBreaks`), `panel.js`, `listing.js`, any Python, `test_no_keystrokes.py`.

### 36.2 UI methods

None new to the mod. `codeBlock` is `h_flex().id().w_full().min_w(0).gap().items_start().child(div().id().flex_1()
.min_w(0).child(TextView…)).when(…, iconButton(…))`, the parts' column `v_flex().id().w_full().min_w(0).gap().children()`,
each part `TextView.markdown(id, md).selectable(true).on_link_click(…)` as `readable` drew it before; the button is
`iconButton`'s (`size`, `flex_none`, `flex`, `items_center`, `justify_center`, `rounded`, `text_color`, `role`,
`accessibility_label`, `tooltip`, `cursor_pointer`, `hover`, `on_click`, and `svg` for the icon). Each line in Herdr's
`~/.config/herdr-app/gpui-kit.d.ts` as read 2026-12-10: `v_flex` 20747, `h_flex` 20745, `div` 20319, `svg` 20329,
`TextView.markdown` 20797, `selectable` 20786, `on_link_click` 20773, `id` 1129, `child` 635, `children` 637, `when` 729,
`w_full` 20027, `min_w` 1426, `gap` 1398, `items_start` 5881, `flex_1` 2983, `size` 1474, `flex_none` 3025,
`items_center` 5869, `justify_center` 5909, `rounded` 1456, `text_color` 1478, `role` 1034, `accessibility_label` 1023,
`tooltip` 989, `cursor_pointer` 2936, `on_click` 736; the context's `write_to_clipboard` 351 (the interface whose
`open_url`, 346, `openLink` already calls). `test_detail.mjs`'s stub checks every element method against that file.

`herdr-app check` reached it. A scratch copy of the mod, in the session's scratchpad (outside the repository and Herdr's
home), whose `main.js` builds the detail dialog and whose `detail.js` takes as its props the demo's A15 (`rq_demo_3`)
with its reply open and whole; its `fixtures.js` gave A15's explanation an inline command (`` `$ npm run seed -- --menu
spring` ``) and a fenced block (`make starters`, `make mains --flour rye`) and put a fenced block (`make warm --menu
spring`) before turn 17's text. It passed, and its `--print-spec` holds `dt-summary-rq_demo_3-parts` with `-0`, `-1`
(`h_flex … .items_start`), `-1-code`, `-1-md` (the block's markdown as written, selectable, `on_link_click`), `-1-copy`
(`:role "button"`, `:accessibility_label "Copy"`, `:tooltip "Copy"`, `on_click`, `svg "mods/ledgr/icons/copy.svg"`) and
`-2`; the reply's `dt-msg-b-rq_demo_3-parts` with its own `-1-copy`; and the copy links
`https://ledgr.invalid/copy/%24%20npm%20run%20seed%20--%20--menu%20spring` and `…/copy/orders_legacy`. The same copy with
`.not_a_method_xyz()` put on `codeBlock`'s chain failed ("unknown element method `not_a_method_xyz`", at `codeBlock` from
`readable` from `askParts` from `render`). So the check builds the parts and the button. It builds; it does not lay out
or paint.

### 36.3 Decisions (the brief left them open, or the code made them)

- The block's control: the icon button, on every surface. The brief's fallback, a one-word "Copy" link under a block, is
  for a surface where splitting would break selection or the reply's marked passage; neither breaks: `readable` still
  returns one box, so the message's three blocks stay the column's children and the passage is scrolled to by the same
  index (tested), and every part stays selectable. What splitting costs: a selection no longer runs from one part into
  the next (the message's three blocks already had that limit).
- The button beside the block, not over it. The brief: at the block's top right. Laid over the block (`absolute`, as the
  title's "…" is) it would cover the end of a long first line, and the mod cannot pad inside the block's own background
  (the `TextView` draws it). Beside it, the block is 28 px narrower than the text. Laying it over is a two-call change
  (`relative()` on the row, `absolute().top(4).right(4)` on the button) should the owner prefer it after seeing it.
- One route for both: the button calls the dialog's `onLink` with the block's copy link, as a code span's link does, so
  `readable` takes no new option, `body-checklist.js` (not this piece's file) passes `onLink` already, and there is one
  door to the copy (`openLink`, `copyCode`). The button's link is built in the click and never goes through markdown or
  Herdr, so a block's length meets no URL limit; only code spans travel in markdown.
- The URL's length: markdown sets no limit on a destination and none is known in Herdr's `TextView`; a code span is one
  line. No index form was built (it would need the handler to know which text a click came from).
- What splits: only with the dialog's handler (`onLink`), only at a top-level fence as CommonMark reads one (indented at
  most three spaces; a backtick fence's info string holding no backtick; closed by the same character, at least as long,
  blanks only after it; unclosed, to the text's end), and only when a block has code in it (a text whose blocks are all
  empty is drawn whole, as before). A fence in a quote, or indented four or more under a list item, is not cut out: it
  gets no button, and since linkify skips it its code spans get no copy link either.
- The text parts are cut from the linked text before `hardBreaks`, and `hardBreaks` runs on each text part alone, so a
  block's lines reach the clipboard exactly as written even where `hardBreaks`' own fence reading would differ (a line
  starting ```` ```a``` ````).
- The fence rule for links widened (`FENCE_ANY`): a fence inside a quote or a list item is skipped too, because a code
  span linked inside one would show its link's markdown in the drawn code. Today's path links had the same hole for a
  tilde fence there; it closes with it. Reading too much as code only costs a link.
- Not linked: a code span with a line break in it (inside a container a fence's backticks pair across lines as one), a
  blank one, one of dots alone (a URL parser that follows the URL standard drops a path segment of `.` or `..`, and
  `https://ledgr.invalid/` would then read as a web link; whether Herdr's does is not known). A span inside a link, an image or an HTML tag, as for paths.
- What is copied (`codeToCopy`): line breaks as `\n`; every trailing blank line dropped, not only the last break (an
  unclosed block's text ends with one, and "a pasted command must not run by itself"); "$ " dropped from a single line
  only, once. A block's code is its content with the opening fence's indentation off each line, as markdown shows it; a
  code span's, its content with one space each side off when both are there, as markdown shows it.
- The status line: the brief's words, with no full stop after the code (a stop would read as part of it), and none after
  "Copied N lines" to match. In the demo the clipboard is written too and the line starts "(demo) ", as `copyPin` does
  (`copyText`, the Copy chips, writes no mark); out of the demo, none. A copy clears a path's Reveal and Copy path and
  drops a path lookup still running (`linkSeq`), as any other link click does.
- The button's word: "Copy", its tooltip and accessible name both (the brief), `CODE_WORDS.copy`; not a `FRAME_WORDS`
  entry (`frameTip` lists those, and the button is the body's, not the frame's). Nothing in the Vocabulary of
  `CLAUDE.md` names it otherwise.
- The demo: `fixtures.js` unchanged. Its own code spans (`orders_legacy`, `public`, `release/5.4`, `orders-ro`) are copy
  links now, so the demo shows the inline copy; no demo ask holds a fenced block, since adding one moves checks that
  pin the demo asks' summaries, sizes and rails. Whether to add one, so the button can be seen in `ledgr.demo`, is the
  lead's call.
- An answer card's label and consequence (`body-choice.js`) were plain text in a `div`, not markdown: unchanged here, no
  copy (they copy since 36.6). A checklist's line is drawn through `readable` with `onLink`: its code spans copy with no
  change to `body-checklist.js`.

### 36.4 Tests

Before, then after, each started from `mods/ledgr/bin`: `node tests/test_links.mjs` 476, 556; `node tests/test_detail.mjs`
4242, 4301; `node tests/test_list.mjs` 1019, 1019; `python3 -I -B tests/test_no_keystrokes.py` 1220, 1220, no rule
changed. `herdr-app check "$PWD/mods/ledgr"` from the worktree passes before and after (the scheduler warning as
before), and so do the scratch copy's runs of 36.2. Not run: `tests/run-all.sh`, `test_body_checklist.mjs`,
`test_body_choice.mjs` and the rest (outside the brief's list; `body-checklist.js`'s test lines hold no code span that is
not a path).

New checks:
- `test_links.mjs`: `COPY_BASE`; an inline command's copy link and label; a path's code span still a path link beside a
  command's copy link; `findCode` and `findPaths` on the same text; a double-backtick span with a backtick, the spaces
  markdown drops; brackets inside a span; no copy link inside a link, across a line break, blank, dots, in a top-level,
  tilde, list-item or quoted fence, an indented code paragraph or an HTML tag; a path in a quoted or list-item fence no
  longer linked; ```` ```a``` ```` not a fence; the links taken out again giving the text back; the round trip for
  backticks, quotes, `%`, `#`, `?`, `&`, spaces and a tab, accents, CJK and an emoji, line breaks (LF and CRLF), brackets
  and `!*'`, an encoded-looking `%20`, backslashes and a `$ ` prompt, each link only unreserved characters and `%XX`; a
  lone surrogate as U+FFFD; the scheme and host in any case; an empty copy link; a broken escape; a path named `copy/…`;
  `codeToCopy` (a final break, one prompt off one line, prompts kept on several, `$flour`, spaces, CRLF, null);
  `splitFences` (text and blocks in order and back to the text's lines, a block's md and code, a fence's indentation
  off, no fence, a block alone, an empty one, a shorter fence inside a longer, a backtick line in a tilde fence, an
  unclosed fence, ```` ```a``` ````, a quoted fence, one indented four, blanks after a closer, words after one); linkify
  with 3,000 copy links under 300 ms.
- `test_detail.mjs`: on the demo's A15 with an explanation holding an inline command and a block: drawn in parts (ids,
  order), the inline copy link, the block's markdown as written, each part selectable, the text parts' link clicks; the
  button's role, name, tooltip, icon, place (beside the block, at its top) and no word on the surface; `icons/copy.svg`'s
  form; the title's code span; the button's click (the block's content, `Copied 2 lines`, the demo's mark), the inline
  link's (`$ ` dropped), a long line cut at 60 (`CODE_CUT`), the words out of the demo; nothing staged, run, opened,
  closed or focused, no process, no Reveal or Copy path; a checklist line's code span; the reply opened with a block
  before the passage and one inside it (three blocks, the passage between, marked, scrolled to by its index, each block's
  button copying); a question's, a pin's and a branch's message (its ledgr-conclusion block, the marked passage, with its
  button); a question's verbatim text never split nor linked.

Checks changed, each because the change moves what it pinned: two in `test_detail.mjs` read a branch's marked passage
as `UI().md.get("dt-msg-h-<B3>")`; that passage is its ledgr-conclusion fence, now drawn in parts, so they read it
through a new helper, `mdOf(id)` (a readable's one TextView, or its parts' joined in order), with the same assertion.

Each new part was shown to reach its checks on the worktree, one change at a time and put back: `codeToCopy` keeping the
prompt (links and detail fail), `readable` never splitting (detail), the strict fence rule back in `proseRanges` (links),
`openLink` without its copy branch (detail), every code span linked (links), `encodeURI` for the copy link (links), and a
block drawn as text without its button (detail): each fails.

### 36.5 Not verified

Nothing is seen drawn: how Herdr's `TextView` draws a code span that is a link (its colour, an underline), the block's
row with its button beside it, the 8 px between parts against a `TextView`'s own spacing, the icon at 16 px. Not tried
live: a click on a linked span inside a selectable `TextView` (whether a press meant to start a selection copies
instead), `on_link_click` handing back the copy link exactly as written (the route the path links take), a long code span's link, the clipboard written from the button's and the link's contexts. The
demo's look changes (its code spans are links), so the preview images differ once retaken. Stale words outside this
piece's files, left for the lead: `docs/design/Detail.md` 2.3 (every reading text one `TextView`) and its links section,
`CLAUDE.md` (Architecture line 8's links, `views.js` `readable`), `README.md` and `RECIPE.md` where they describe the
dialog's links, `CHANGELOG.md`.

### 36.6 Code in an answer card (2026-12-10; branch `copy-everywhere`)

The spec as built: `Detail.md` 20.7. `body-choice.js`: `holdsCode(text)` (`links.js` `findCode`, or `findPaths` with a
whole code span), `CARD_CLICK_MS` (40); with `o.onLink`, a label or consequence that holds code is drawn through
`readable` (`<card>-label-md`, `<card>-leads-md`; the label then `flex_1` and the line's spacer dropped, as the checklist's
line sits in a `flex_1` div), its link clicks wrapped to call `host.cardLinked(<card id>)` first; such a card's click
goes to `host.pickCardSoon(it, label, <card id>, cx)` when the host has it, else `pickChoice` at once, as every card
without code does. `detail.js`: `cardLinks` (a Map), `cardLinked`, `pickCardSoon` (a `cx.timer.after(CARD_CLICK_MS)`
that picks unless a link of that card was clicked within 40 ms either side, the dialog has closed, or it no longer shows
that ask; it picks from the record shown then). Decisions: only a card with code waits, so a card without code is drawn
and picks as before and its tests are unchanged; a path span counts as code (it is a link everywhere else in the
dialog); a label with code is read as markdown, so other markdown in it (a leading `1. `, `*`) is drawn as markdown
too. No UI method is new to `body-choice.js` or `detail.js` (`flex_1`, `w_full` were in the file; `readable` is views').
Tests from `mods/ledgr/bin`, after (not run before): `test_settings.mjs` 1365, `test_body_choice.mjs` 146 (127 on the
first run, before the body's unit checks were added), `test_detail.mjs` 4330, `test_no_keystrokes.py` 1240;
`herdr-app check "$PWD/mods/ledgr"` passes (the scheduler warning as before). Not verified: nothing is seen drawn, and
which of the link's and the card's handlers Herdr runs first is not known (both orders are tested on stubs).

## 37. A checklist row that is ticked or picked (2026-12-25; branch `typed-checklist-rows9`)

The owner: a checklist's lines are often steps to perform or yes-or-no questions, and typing "done" into each row is
awkward. Since `docs/design/Asks.md` 22 an item may carry `checklistTypes`, as long as `checklist`, each `"step"`,
`"yesno"` or `"text"`. The dialog draws a step's row as a checkbox and a yes-or-no's as Yes and No; a text row is as it
was (the spec as built: `Detail.md` 21). Another builder made the store keep `checklistTypes` at the same time
(`store.js`, the Python, the instruction texts, the corpus); this piece reads the item's shape only and touches none of
those files. Nothing of it is seen drawn, and no test was run by this builder.

### 37.1 Where it lives

- `listing.js`: `CHECK_TYPES` and `checklistTypesOf(it)`, one type a line `checklistOf` keeps (index i is line i: a line
  it leaves out takes its type with it); no key, an unknown value, or a list not as long as `checklist`: `"text"`.
  `checklistAnswered` is unchanged.
- `detailing.js` (still importing nothing): `checklistTypes(it)`, a copy of `checklistTypesOf` (held equal by
  `test_detail.mjs`); `CHECK_MARKS` (`done`, `yes`, `no`), `stepTicked`, `yesNoOf`, `tickStep`, `pickYesNo` (what a row
  shows of its line's answer by its type, and what a click writes); `outlinedRow(values, focused, types)` (a third,
  optional argument: only a text row is ever named); `FRAME.rowStepMark` (36) and `checkStepChars(s, width)`;
  `askSize`'s rows by type.
- `body-checklist.js`: `checklistBody` reads the types and passes `host.tickRow` / `host.pickRow` to a row while the
  rows take typing; `row` builds the mark, the field (or none) and the name by type; the text row's field moved into
  `textField`, its calls unchanged; new `stepMark` (the checkbox) and `yesNoField` (Yes and No, `views.js` `segment`).
  New ids in the row's family: `dt-check-<id>-<i>-box` (the empty square), `-yes`, `-no`.
- `detail.js`: `rowsKey(it)` (the lines and their types: `checkFields` and `rowsStale` compare it, so a declaration that
  changes only the types makes the rows anew); `makeRows` (a `TextareaState` for a text row only, `null` in `fields` for
  the others; `checkRows` gains `types` and `values`); `rowsHead(rows)`, the one composer over every row (a text row's
  field's text, the others' kept value); `tickRow`, `pickRow` and `markRow`; `syncRows` (a step's or a yes-or-no's
  value from the head); `nextRow` (the first empty text row); `unbreakRow` and a row's change go through `rowsHead`.
- `words.js`, after `checkNoRoom`: `STEP_WORDS` (`tick` "Mark done", `untick` "Done: click to undo", `done`, `open`),
  `yesNoWords(label, picked, live)`; `checkRowName` takes an optional third argument, the state word.
- `fixtures.js`: the demo's A11 (the cutover plan, a review whose text is a sequence of steps) carries three lines, one
  of each type. No demo ask had a checklist before.

### 37.2 UI methods

New to the mod: `self_stretch` (`gpui-kit.d.ts` 18473, `self_stretch<Self extends Element>(this: Self): Self;`, "Sets this
element to stretch to fill the available space along the container's cross axis.", in `export interface NativeElement`
at 615, `declare module "gpui-kit"` at 29), on the step's checkbox column; and the `Role` value `"check_box"` (92, in
`export type Role =` at 77; `role` itself at 1034). Already in use, with values new to them: `mx` (1434) and `my`
(1436) with negative numbers (`mx(-4)`, `my(-10)`: the mod already passes `mt(-12)`, and Herdr's own `agents` and
`sheet-side` mods draw with a negative top margin, 32.2; a negative horizontal margin is new to the mod). `views.js` `segment` (the settings dialog's choice) is drawn in the detail dialog for the
first time. `cursor_pointer`, `hover`, `on_click`, `rounded`, `size`, `border_1`, `tooltip`, `accessibility_label`,
`opacity`, `font_semibold` were in use. Not used: `checked` (1002: "the controlled value of a `Checkbox`, `Switch` or
`Radio`", a component, not a plain element), `pressed` (1004, a `Toggle`'s), the gpui-base `Checkbox` component
(20754: "A controlled toggle. No styling: draw the indicator yourself."), `aria_selected` (1041, an option in a list).
`herdr-app check` was not run on it.

### 37.3 Decisions (the brief left them open, or the code made them)

- The demo's checklist ask. The brief and Detail.md 21.3 speak of "the demo's checklist ask", and there was none: earlier
  builders patched scratch copies to give a demo ask a checklist. A11 got one (its text is already four steps), with
  lines in the demo session's own invented domain (the cutover plan) rather than the recipe site, so the demo reads as
  one session. Its dialog and its list row change (segments under its line); the preview images, once retaken, would
  show it.
- Types and lines out of step. A `checklistTypes` not as long as `checklist` reads as every line text, as `leadsOf`
  reads consequences not as long as the options: an older writer that replaced the lines (it ignores
  `checklist_types`, Asks.md 22.2) would leave the old types, and text is today's row. Read by index otherwise.
- The hit area. 28 px wide over the 20 px mark's column with `mx(-4)`, so a step's line starts where a text row's does
  in a mixed list; the row's full height by `self_stretch` with `my(-10)` over the row's 10 px padding. A hover tint on
  the column, rounded 6. The empty square is 14 px, radius 3, a 1 px line in `muted` (the ring is `dim`: a control that
  takes a click is drawn a step brighter).
- Yes and No sit in the field's column (40 %, at least 220 px), left-aligned, in the line's band (30 px at the text
  scale), so a yes-or-no's line has a text row's width; drawn by `segment`, the picked one in accent with its tint and
  semibold. On a row that takes no click they are `segment`'s disabled look (half opacity, no click), which shows the
  state as a text row's read-only field shows its answer, muted.
- Words. The checkbox's name and tooltip say what a click does (21.1's "Mark done", "Done: click to undo"); on a row that
  takes no click, what it shows ("Done", "Not done yet"). Yes and No: "Answer yes", "Yes, picked: click again to take it
  back"; read-only "Yes", "Yes, picked". A row's name ends with its state word (a step's "Done" or "Not done yet", a
  yes-or-no's pick, else "Answered" or "Not answered yet"). No `checked` state: Herdr's typings give one to the
  `Checkbox` component only, so the state is in the name.
- `values` holds a step's and a yes-or-no's answer only; a text row's entry is `null` (its field holds its text), so no
  mirror goes stale. `syncRows` sets them from the head after a whole draft written; a click sets one, then
  `rowsHead` makes the head from every row and `setHead` writes it (its refusal and `checkNoRoom`); refused, the row goes
  back to what the head holds.
- `markRow` guards as `pickChoice` does (a candidate, an archived record, a closed ask: said on the status line; the
  rows draw no click for them anyway), and writes nothing from rows a move or a remaking left behind, or for a text
  row's index.
- `rowsKey` puts the types into the key the rows were made for, so the agent declaring the same lines with other types
  while the dialog is open remakes the rows (from a timer, as for changed lines); a text row's answer of `done` stays
  typed text if the types become text.
- `outlinedRow` takes the types as an optional third argument, so every call and check made without it is unchanged.
  A focused index that is a step's or a yes-or-no's row is never named (it has no field to focus); with no empty text
  row, none is outlined and the keyboard goes to the answer field (21.3).
- `checkChars` and `CHECK_FIELD` are left as they were (tests pin them whole); a step's line count is a function of its
  own, `checkStepChars`, and `FRAME` gains `rowStepMark`. The yes-or-no's buttons stand in the band, so neither a step's
  nor a yes-or-no's row counts a field (a long answer on them grows nothing) and neither takes the 4 px inset.
- No keyboard way to tick or pick: a step's and a yes-or-no's rows have no field, so Tab passes them; the brief did not
  ask for one and a plain element has no focus of its own without a `FocusHandle` per row.
- `test_no_keystrokes.py` rules: `makeAnswer` is untouched; `makeRows` keeps its three `withCaret` calls and its pinned
  `TextareaState.new` and `track` lines; `syncRows` and `unbreakRow` keep one each; no new `set_value`.

### 37.4 Tests

Written, not run (the lead runs them on the merged whole). `test_body_checklist.mjs`: a step's row (no field, its line
alone and not moved, the checkbox's role, words, hit area, square and tick, a click to `host.tickRow` stopped there,
none without fields or without the handler), a yes-or-no's (today's mark, Yes and No in the field's column and the band,
no frame, accent when picked, any case, neither for another answer, a click to `host.pickRow`, disabled when the rows
take none), the text row as before beside them (its textarea, its inset, its outline, its size watched, the others'
not), the outline never on a step or a yes-or-no, a candidate's rows, the types following the lines and every bad
type reading as text, the scale, the words and their place in `words.js`, and a mixed draft through `answersSheet` and
`ledgr_landing.py` and back (the one `python3 -I -B` run now carries three sheets). `test_detail.mjs`: `checklistTypes`
held equal to `checklistTypesOf` over twelve shapes; `stepTicked`, `yesNoOf`, `tickStep`, `pickYesNo`; one head from
mixed rows, read back, and the three rules of the seam over `DRAFTS` with four mixed heads; `checklistAnswered` held
equal to `checklistCount` on a mixed checklist; `outlinedRow` with types; `checkStepChars` (79 open, 113 shut, 49 at
1.6, 68 at 612) and `askSize`'s rows (a short step or yes-or-no 6 px under a text row, a line wrapping at its own
count, no field growing, a closed ask's, the band at 1.6); and the dialog on the demo's A11: a field for the text row
alone, the keyboard's first stop and Tab's ring, a tick and a click again, Yes, No, No again, one head from a pick, a row
typed and a tick with the answer field's words after it, an untick keeping both, the round trip through `retarget`, the
read back by type through `detail:answer`, a pick replacing another answer, an untick clearing a step answered by hand,
the refusal past the limit and a pick that fits, a text row's index and a move's rows writing nothing, a closed ask's
rows and `tickRow`'s words, the types changed while open (to text and to no text row: the answer field first), the
source (one composer, three callers, no `TextareaState` for the others, `markRow` through `setHead`), and a candidate's
step and yes-or-no. One existing check changed: `test_body_checklist.mjs` "two sheets landed" is now "three sheets
landed", the run carrying the mixed sheet too; nothing was removed.

### 37.5 Not verified

Nothing is seen drawn: the checkbox column stretched over the row's padding by a negative margin (whether Herdr's layout
stretches an item with negative cross margins as CSS does; if not, the square may sit off its line), the hover tint's
shape, Yes and No in the band at every text scale, the disabled look on a closed ask. Not tried live: what VoiceOver
reads for a plain element with the `check_box` role and no `checked` state, a click on the checkbox inside a row whose
line is a selectable `TextView` (the handler is on the mark's column, not the line). `herdr-app check` and every suite
were not run. Stale words outside this piece's files, for the lead: `CLAUDE.md` (Architecture line 8's checklist rows),
`docs/design/Detail.md` 21 if the hit area or the words above are not what was meant, `README.md` and `RECIPE.md` where
they describe a checklist's rows, `CHANGELOG.md`, `docs/preview-recipe.md` (A11 now has a checklist).
