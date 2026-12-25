# ledgr asks: declared first, extracted only as a guess (build contract)

Date: 2026-12-07. Status: built 2026-12-07 on branch `asks-declared-first`, on top of a6f52bc, in the
commits of Section 11: 96f888d (1), 57f94c6 (2), 696c81c (3), 4052344 (the prompt after its first live
runs, 8.1), 3770437 (4), b0e7c2a (5), e36fa2f (6), 0a8cf1a (7), 14cfa66 (the outside review's findings),
then the documents (8: 7108117), then the setting of Section 13 (7278ab8, asks below the threshold, the corpus's
9), then 9604d73 (the second outside review's findings, the corpus's 10), then 9d1ffae (the third check's one
finding: an un-named candidate waits one turn, then lapses; the corpus's 11), documented in c2367a1; installed on
the owner's machine 2026-12-07 at 17:43 from c2367a1, seen live in part (Section 12, "Seen live"); then 7bfba83 (the install's record and the
pre-publication audit's two fixes, documents only), 9ffc8b8 (plain words: Section 14, the corpus's 12), 0b3b636 (the
demo's way out, which touches no ask) and c7197db (one ask per decision: Section 15, the corpus's 13), installed
again that evening; not pushed. The text below is the contract the builders followed, with the places where the build changed it brought in line with
the code: 3.3.4's order and 3.7's thaw (commit 4), 8.1's tuned prompt (4052344), 3.3.1, 3.3.4, 3.4, 3.6, 3.7, 5.1,
6, 8, 10, 11 and 12 after the first review (14cfa66), 3.3.3, 3.3.4, 6, 11, 12 and 13 after the second (9604d73), and 3.3.4, 10, 11 and 12 after the third (9d1ffae). File and line numbers are a6f52bc's, and Section 12's "Not checked" is the contract's
own state before the build (the build notes and `CHANGELOG.md` say what was run). Builds on `Herdr ledger mod design.md` (the store, the hooks),
`Detail.md` (the list and the dialog), `Retention.md` (what leaves `store.json`) and
`mods/ledgr/bin/mcp/README.md`. Builders implement it commit by commit (Section 11) and make no design
decision of their own: where this text is silent, ask.

The evidence is one real session, 2026-12-03 to 12-07. Its ledger showed the person ten asks the agent
never declared, changed four the agent had declared, deleted one handle a tool had returned, and hid a
blocking ask the chip still counted. The cause is one idea applied in too many places: the extractor (a
model call at Stop) was treated as an author of the ledger. From here on the agent's declaration is the
ledger, and the extractor only proposes.

## 0. Decisions at a glance

| | Topic | Decision | Why, in one line | Section |
|---|---|---|---|---|
| a | How a guess is stored | Status `unconfirmed`; the model's level in `levelHint`, no `level`, no `blocking` | Every reader of `status === "open"` ignores it unchanged; an older build neither shows nor counts it | 3.1, 3.7 |
| b | The lapse | At a turn's own `asks` event (any source, `skip` and `error` too), every candidate recorded before that turn's prompt becomes `dismissed`, `dismissedBy: "lapse"`, unless a parked question about it is not closed | It is the only event every ended turn has; a `!` reply keeps the turn number, so it never counts as later | 3.3.4 |
| c | Promote on a guess | `open`, level = the hint when blocking or needed, else needed, `promoted: true` | A promoted ask counts whatever the threshold, as today | 3.4 |
| d | The gate's mark | Every ledgr tool call upserts `mcp/<safe sid>/<turn>.json`; the Stop then emits `source: "tool"` with the unsettled entries (none: an empty list) | One file, one existing path: no model call, the settle and the lapse run | 4.1, 5.1 |
| e | `repeat_of` from the model | Kept in the schema as "already recorded"; dropped in Python, refused again by the store; the model sees handles and texts, no state, no origin | A mark is a deterministic drop; state would invite "closed, so new" | 4.2 |
| f | A model event in the store | Creates `unconfirmed` items only; never changes an item, never adds to `raised`, never surfaces the chip | One invariant covers R1 and R3 | 3.3.3 |
| g | Several calls in a turn | The turn file is the union by handle and text; the Stop re-emits each entry once (`settled`); `resolve_asks` takes its handles out | A second Stop of the same turn (a `!` reply) must not drop a verified quote or bring an item back | 5.1 |
| h | Closed handles | `snapshot.json` gains `asks[sid] = {next, closed}`; the archive only for a handle below `next` found nowhere else; a cold session from its file | The snapshot is the one file every Python reader already reads | 3.5, 5.5 |
| i | Tool JSON | New fields beside the old ones; the text is rendered from the JSON alone | Then nothing can exist only in the text | 5.2 to 5.6 |
| j | One definition | `store.js` `itemVerdict(it, threshold)`; `snapshot()` writes `state` and `counted` per item; age never moves a counted ask (old suggestions and, as today, old parked questions still fold) | The chip, the lane, the host and Python read one verdict | 3.2, 7.1 |
| k | The note | The extractor marks the session; its next real prompt prints the handles once; `instruct_reinject` switches it; none in `prose` or an off space | Names the items, 95 words in place of 596 | 6 |
| l | Wording | `extract-system.txt` whole; two edits in each instruction; seven in the server's texts | Only what R4 to R7 change, and the pointer clause | 8 |
| m | Old items | `Store.migrateUnconfirmed` once per store, at the first writer start of this build (`d.unconfirmed`, set then, `n` 0 included), and at a thaw or merge of a file frozen before it; `store.pre-asks-<ms>.json` once, before the conversion, when there is one | The review (14cfa66): run at every start, it converted asks the agent or the person had taken over, and named none of them | 3.6 |
| n | List and dialog | A fold `unconfirmed (N)` under ASKED OF YOU; state words "unconfirmed", "not confirmed"; Promote and Done; no Defer, no answer box | A guess gets the two acts that settle it and nothing that would open it by a side door | 7 |
| o | Tests | Every pin by file and line, with what it asserts instead; no `test_no_keystrokes.py` rule changes; no new engine file | A builder changes a pin only where this says so | 9 |

## 1. What went wrong

1. The extractor made ten items from undeclared prose (offers, status lines, a third party's step, future
   and conditional steps, "nothing needed yet", another session's approval quoted from a fenced hand-off
   prompt, one live procedure split in two); two were stored blocking, four needed. `extract-system.txt`
   asks for offers (:1-:3, :36-:38, :57-:58) and has no rule for the rest.
2. A model ask marked `repeat_of` overwrote the item it named, whatever its origin, and reopened an answered
   one (`store.js` :723-:739): a declared blocking ask became needed, three were reworded, and an audit table
   that named handles re-raised them.
3. Only `declare_asks` wrote the turn file that stops the model call (`ledgr_extract.py` :349-:358): seven of
   the ten came from turns in which the agent called `resolve_asks`. A second `declare_asks` deleted the
   first call's untouched asks (`store.js` :666-:671), and one ledgr turn was three replies: a `!` command
   starts a reply and a Stop with no UserPromptSubmit.
4. The agent received `structuredContent` alone (`ledgr_mcp.py` :506), so what only the text said never
   arrived; and `resolve_asks` read `snapshot.json`, which holds no resolved item, so a closed handle was "unknown".
5. The panel folded away an open ask older than a day (`panel.js` :1645-:1647, `listing.js` :301-:304) that
   the chip and `open_asks` still counted. The reinjection reprinted the whole instruction and named no item.

## 2. The rules

- **R1** A declared ask (origin `tool` or `extract_block`) changes only by the agent's later declaration
  that names it (`repeat_of`, or the same text) or by the person's acts. (3.3)
- **R2** No extraction in a turn in which the agent called a ledgr tool or wrote a block ledgr could read. (4.1)
- **R3** The extractor never re-raises: a candidate that matches a recorded ask is dropped. (3.3.3, 4.2)
- **R4** Never extracted: offers, status, third-party and other-session steps, fenced or quoted text,
  conditional or future steps, "nothing needed yet", mentions of recorded asks. One procedure, one candidate. (4.2, 8.1)
- **R5** What extraction produces is `unconfirmed`: never counted; confirmed by the agent, promoted by the
  person, closed by either, or lapsed at the next turn's end. (3.1 to 3.4, 6, 7)
- **R6** A second `declare_asks` adds; a returned handle stays until someone closes it. (3.3.2, 5.1, 5.2)
- **R7** `resolve_asks` answers per handle: resolved, already closed (how, turn), not recorded, unknown. (5.3)
- **R8** Everything the agent must know is in `structuredContent`. (5.6)
- **R9** One definition of "open and counted", written into the snapshot per item. (3.2, 3.5, 7.1)

## 3. The store (`mods/ledgr/store.js`; no new module, `ENGINE_FILES` unchanged)

### 3.1 Fields

| Field | Where | Meaning |
|---|---|---|
| `status: "unconfirmed"` | an agent ask, `origin: "extract_model"` | A candidate: neither open nor closed (`counts` and `isClosed` are both false) |
| `levelHint` | a candidate | The model's level, `blocking` or `needed`. The item has no `level` and no `blocking` key, so `levelOf` and `isBlocking` never read the guess |
| `unconfirmedAt` | a candidate | ms: the `asks` event's `at`, or the migration's time (3.6) |
| `dismissedBy: "lapse"` | with `status: "dismissed"` | Closed as not confirmed (3.3.4). `setStatus` clears it like `"clear"` |
| `confirmedTurn`, `confirmedAt` | a confirmed candidate | When the agent's declaration took it over |
| `d.unconfirmed` | the store's top level | `{v: 1, at, n}`: the migration ran (3.6) |

`OPEN_STATES` (:96, what `snapshot()` keeps) gains `"unconfirmed"`. `isClosed`, `levelOf`, `isSuggestion`,
`isBlocking` are unchanged.

### 3.2 The one definition

```js
export function itemVerdict(it, threshold = DEFAULT_THRESHOLD)   // -> { state, counted, level }
export function closedHow(it)   // -> "person" | "agent" | "answer" | "branch" | "dismissed" | "cleared" | "lapsed" | null
```

`itemVerdict`, first match: closed → `closed`; `deferred` → `deferred`; `answered` → `answered`;
`rejoin_pending` → `rejoining`; `unconfirmed` → `unconfirmed`; `open` or no status → for an agent ask
`suggestion` when `isSuggestion(it, threshold)`, else `open`; for a parked question `open`; anything else →
the status as a string. `counted` is true for state `open` only. `level` is `levelOf(it)` for an agent ask
that is not `unconfirmed`, else `null`.

`closedHow`: resolved → `resolvedBy` `agent`, `answer` or `branch`, else `person`; dismissed → `dismissedBy`
`lapse` → `lapsed`, `clear` → `cleared`, else `dismissed`; not closed → `null`.

`Store.counts(it)` (:309) becomes `itemVerdict(it, this.threshold).counted`. `countsOf` (:1647) and
`coldCounts` (:1622) count warm items through `itemVerdict` and gain `unconfirmed` (a stub's `n.unconfirmed`;
absent reads as 0). `chips()` is unchanged (it calls `counts`), and so are `host.js` and `ledgr-pane`,
which read the chips. Nothing else in the mod tests `status === "open"` to decide what counts: `panel.js`,
`listing.js` and `detail.js` use `itemVerdict` or `listing.js` `placeOf` (7.1).

### 3.3 `on_asks`, by source

Unchanged up to the uuid lines (:642-:652). Then:

1. `midTurn` as today (:656). Not mid-turn: clear `s.pending` as today; the lapse (3.3.4) runs at every
   not-mid-turn event, whatever `ev.source` is. An event with no asks to loop over (`skip`, `error`, no `asks`
   array) lapses before its return in step 2; any other lapses after the loop, before `settleAnswered` (step 6),
   as `this.lapse(s, turn, at, raised)`, so a declaration at that Stop that names a candidate confirms it first
   and the lapse skips it.
2. `skip`, `error`, no `asks` array: as today (:659-:660).
3. `ev.replaces_turn` is never read: :663-:672 go (R6). Nothing in `on_asks` deletes an item.
4. Per ask, `text`, `quote`, `hash`, `key`, `fields`, `anchor` as today (:676-:702). For a model event
   `fields` carries `levelHint: level` in place of `level` and `blocking`.
5. `ev.source` `tool` or `block`: the declared path (3.3.1, 3.3.2). Anything else: the model path (3.3.3).
6. After the loop, as today (:756-:757): `settleAnswered` when not mid-turn, then the surfacing.

#### 3.3.1 The declared path

`same` as today (:707-:708).

- `same`, closed: a mid-turn tool event treats it as `prior` below; a settle (tool, not mid-turn) and a
  block leave it untouched (no field, no `updatedAt`, not raised).
- `same`, `unconfirmed`: confirm (3.3.2). `same`, otherwise: as today (:710-:716).
- No `same`: `prior = repeat ?? byKey` as today (:719-:727). `unconfirmed` → confirm; open or deferred → as
  today (:730-:733); answered → as today (:735-:740); closed or none → a new open item as today (:744-:753).
- A declaration that revises, reopens or settles onto an item (`same` not closed, an open, deferred or answered
  `prior`) makes it the declaration's: `it.origin = origin`, and, except for the answered one (reopened as it
  was), `it.key = key`, so the key follows the text and a later declaration of an older wording with no
  `repeat_of` is a new ask, not this one rewritten back (the outside review, 14cfa66: the old key stayed, and
  the old wording declared again rewrote a revised ask; an older build left `origin: "extract_model"` on an ask
  a declaration took over).

#### 3.3.2 Confirm

`Object.assign(it, fields)`; without a usable summary in the event, `delete it.summary` (a declared item
never carries the extractor's words); `it.key = key`; `it.anchor = { ...it.anchor, ...anchor }`;
`it.origin = origin`; `delete it.levelHint; delete it.unconfirmedAt`; `this.setStatus(it, "open", at)`;
`it.confirmedTurn = turn; it.confirmedAt = at`; add to `raised`; not mid-turn and `counts(it)`: `created++`.
The handle, `id`, `createdTurn` and `createdAt` stay.

#### 3.3.3 The model path (R1, R3, R5)

A model event creates candidates and does nothing else. `same` (:707), `byKey` (:719) and `repeat`
(:723-:726) are not consulted for it: the steps below stand in for all three. Per ask, in this order:

1. `a.repeat_of` or `a.repeat_of_handle` is set: drop.
2. An agent ask of the session has `norm(it.text) === norm(text)`, `it.key === key`, or `key` among `it.keysWas`
   (the newest five earlier keys a declaration replaced), and is not closed, or was closed within `DISMISSED_DAYS`
   (7) of `at` by `resolvedAt ?? updatedAt`: drop. (`keysWas`, 9604d73: after a declared revise the extractor
   could propose the old wording as a new candidate; `on_asks` `rekey` keeps the earlier key there when a
   declaration changes an item's text, and only this check reads it.)
3. Else a new item as :745-:753 builds it, with `status: "unconfirmed"`, `levelHint`, `unconfirmedAt: at`,
   `origin: "extract_model"`, the next `A` handle, no `level`, no `blocking`; `repeatOf` = the id of a
   same-text ask closed longer ago, when there is one.

A drop touches nothing: no field, no anchor, no `updatedAt`, no `lastSeenTurn`. A model event never adds to
`raised` (so an answered ask the reply mentions settles as answered) and never increments `created`.
`writer.js` :840 sets `newAsks` only for an event whose `source` is not `model`.

#### 3.3.4 The lapse

```js
lapse(s, turn, at, raised = new Set())   // from on_asks, not mid-turn, every source; after the loop when it has one
```

When `turn >= s.turn`: every agent ask of the session with `status === "unconfirmed"`, not in `raised` (what the
event's declarations named, confirmed by then), `num(it.createdTurn) < turn` and `num(it.unconfirmedAt) <
num(s.promptAt)` gets `setStatus(it, "dismissed", at)` and `dismissedBy = "lapse"`. A candidate with a parked
question about it whose status is `open` waits. Where the turn's prompt carried `notes: true` (`s.promptNotes`), a
candidate due by the time rule lapses once a note named it (`notedTurn <= turn`, set by `on_prompt` from `noted`).
One not named waits one turn: it is stamped `waitedTurn = turn`, once, and lapses at the end of any later turn, named
or not. A `!` reply's second Stop is not a later turn. Confirm and the promote rule remove both stamps. (14cfa66
spared a candidate while any question about it was not closed, so one whose question was answered never lapsed;
9604d73: only while it is `open`. The `notes`/`noted` rule is 9604d73's too: a candidate could lapse before the note
named it, when the hook read a snapshot the writer had not caught up with. Its first form waited for a note with no
bound, so a candidate whose mark was dropped before any note named it, the space turned off and on again or a switch
to `prose` and back, never lapsed: the third check, fixed in 9d1ffae by the one-turn wait.) So a block, or the Stop's
tool event, that names a previous turn's candidate confirms it under its own handle. An event of an older turn (a late extraction,
a re-run) lapses nothing; the current turn's event does. A candidate recorded after the current turn's prompt
(a slow extraction) waits one turn more, so it is named to the agent first (6). A `!` reply ends with the
same turn number: nothing is "before" it, nothing lapses.

### 3.4 Acts

| Act | On an `unconfirmed` item |
|---|---|
| `promote` (`act`, :1291) | `setStatus(it, "open", at)`; `level` = `levelHint` when blocking or needed, else `needed`; `blocking = level === "blocking"`; `promoted = true`; `promotedAt = at`. `levelHint` stays as provenance |
| `reopen` on an extractor's guess (`isGuess`: an item with `levelHint` and no `level`, a lapsed or closed candidate, or an ask with `origin: "extract_model"`, an older build's that no declaration took over; the archive's `restore` too) | The reopen as today, then the promote rule: the person's Reopen makes it an open ask. An older build's ask has no hint: its own level plays it (`adopt`) |
| A deferred guess waking (`wake` by its time, or a `next_session` one when a session starts in its folder: `reopenDeferred`) | Open again, then the promote rule (14cfa66): the person deferred it, so it is theirs. Only an older build's ask can be deferred: a candidate refuses `defer` |
| `resolve`, `dismiss` (the person) | As today |
| `resolve` with `actor: "agent"` (`on_act`, :802) | As today: resolved, `resolvedBy: "agent"` |
| `defer`, `draft`, `btw` | Refused: `act` returns false |
| An `[A9]` ref in a prompt (`on_prompt`, :586), an answer sheet (`on_answers_landed`, :1057) | The promote rule first, then as for an open ask: the person's answer is their confirmation |

### 3.5 `snapshot()`

```json
{"v": 1, "updatedAt": 0, "threshold": "needed", "items": [], "cold": {},
 "asks": {"<sid>": {"next": 23, "closed": [{"h": "A9", "how": "person", "turn": 11, "at": 0, "text": "…"}]}}}
```

- Each item copy gains `state` and `counted` (`itemVerdict(it, this.threshold)`), and `level` when the
  verdict has one. `summary`, `draft`, `pins` stay out; the 200-character quote cut stays.
- `items` keeps what it keeps today plus `unconfirmed` items (dismissed ones 7 days, lapsed among them).
- `asks[sid]`, for every session whose `nextHandle.A` is over 1: `next` (that counter) and, for a warm
  session, `closed`: every closed agent ask the store holds, newest first by `at` (`resolvedAt ??
  updatedAt`), `how` from `closedHow`, `turn` = `answeredTurn` for `answer`, else `resolvedTurn`, `text` whole.
  A cold session gets `next` only (its closed asks are in its file).
- Growth, estimated (the live file was not read): about 30 bytes an item for the verdict and about 200 a
  closed ask still in the store; with 800 kept items and 100 closed asks, about 45 KB. `snapshot.json` is
  written by `writeWhole`, which has no cap.
- A running MCP server from before the install reads this file unharmed: unknown keys are ignored, an
  `unconfirmed` item is neither open nor dismissed to it, and it resolves one by handle correctly.

### 3.6 The migration

```js
unconfirmedPlan(sid = null)              // -> ids, mutates nothing; with sid, that session's items only
migrateUnconfirmed(now, sid = null)      // -> the number changed; with sid, that session's (3.7)
```

An item converts when it is an agent ask with `status === "open"`, `origin === "extract_model"` and
`anchor.quoteSource === "model"` (an older build's declaration that revised it kept the origin but set the
quote source to `tool` or `block`), with no parked question whose `parentId` is its id, and none of the marks
the code leaves when the person acts on an open ask (`touchedByPerson`): `promoted`, `promotedAt`, `answer`,
`answeredTurn`, `answeredBy`, a non-empty `draft`, `btwStagedAt`, `note` (an answered ask raised again),
`handleWas` (a handle the archive's restore renumbered). Converted:
`levelHint = levelOf(it)` (`optional` stays `optional`), `delete it.level; delete it.blocking`,
`status = "unconfirmed"`, `unconfirmedAt = now`; `updatedAt` unchanged. An older build's close and reopen,
defer and wake, and archive restore leave no field on an item (`setStatus` clears them), so an ask the person
reopened under the older build converts (12).

`writer.js` `start()`, a named step `mark("asks migration")` between `applyConfig` (:488) and the save
(:503), in `migrateAsks(gen)`, once per store (14cfa66; as first written it ran at every start, and what it
converted after the first was never named to the agent and lapsed a turn later): only while `d.unconfirmed` is
missing. With a non-empty plan it first keeps the store as read in `store.pre-asks-<ms>.json` (`writeLarge` of
`this.storeText`, bounded as :483; `LARGE_TMP`, :103, gains `asks` beside `retention`); a copy not written
converts nothing, sets no marker, sets a note and a `writer.log` line, and the next start tries again. Then
`migrateUnconfirmed` and `d.unconfirmed = {v: 1, at, n}`, `n` 0 included, so no later start converts anything.
With an empty plan no copy is made and only the marker is added. Like every step of the start, it writes
nothing once `live()` is false. `--check` (`setup/ledgr_setup.py` :2401) lists the copy.

What happens next: each converted item waits in its session's fold (7.2); the agent is told at that
session's first real prompt after the upgrade (6); it lapses when that turn ends, unless confirmed or
promoted. A session that never runs again keeps its candidates until it goes cold with them.

### 3.7 Older builds, retention, cold sessions, the archive

- `store.json` stays `v: 1`. A build before this one keeps an `unconfirmed` item and never shows, counts,
  snapshots, archives or lapses it (read from its code, not run): `counts` wants `open`, the lanes want
  open, answered or rejoining, the folds want stale, deferred or closed. Its extractor may raise the same
  text as a second, open item. The migration runs once per store (3.6): once `d.unconfirmed` exists, the
  model-made asks an older build adds after a rollback are never converted (12), and they count as open asks.
- A lapsed item is a dismissed item: `archivable` (:1390) takes it after `max(retention_days, 7)` days, the
  CLOSED fold lists it, the archive's Reopen restores it (and promotes it, 3.4).
- A candidate keeps no session warm. It goes cold in the session's file, comes back at the thaw, and lapses
  at the next turn's end. A file frozen before the upgrade holds open asks the extractor made: when the
  session's `cold.at` is before `d.unconfirmed.at` (`frozenBeforeAsks`; no marker, or a file frozen after it:
  nothing), `thaw` ends with `migrateUnconfirmed(thawedAt, sid)`, so they are candidates as soon as the session
  is warm (no copy: the file is the record until the sweep), and `mergeCold` ends with
  `migrateUnconfirmed(Date.now(), sid)`, so a reading copy draws them as candidates (its merge is never saved).
  Limits: the stub's counts by level (`cold.n`) stay as written at the freeze, so while the session is cold such
  asks still count on its chip and in the session menu; and `open_asks`, which reads the file through
  `session_items` and converts nothing, lists them as open asks and counts those at or above the threshold
  until the thaw, while the panel's merged view shows them as candidates. `planFreeze` and `coldLacks` need no change.

## 4. Extraction (`bin/lib/ledgr_extract.py`, `ledgr_asks.py`, `asks.schema.json`)

### 4.1 The gate (R2)

`extract()` (:328), in this order:

1. `decl = tool_declaration(sid, turn)`: the turn file exists for this session and turn (5.1), with or
   without asks. With `decl` and no valid non-empty block: `source: "tool"`, `gate: "tool"`,
   `replaces_turn: False`, `asks` = the unsettled entries (5.1), which may be none. No model call, whatever
   the reply's length or `extract.mode`.
2. Under `MIN_CHARS`: `skip`, as today.
3. A block that parses (`pb["found"] and pb["valid"]`): with items, `source: "block"`; an empty JSON array,
   `source: "skip"`, `gate: "block"`. No model call. With `decl` too, the block's event is the turn's; the
   tool's items stand as declared, their quotes unverified.
4. `block-only`: `skip`. Otherwise the model (4.2). A block that does not parse does not gate: it declares
   nothing, and losing every ask of that reply without a trace is worse than a guess (12).

`extract.mode: "always-model"` is read as `block-first`: its one effect, the model beside a valid block, is
what R2 ends. `extract.audit_rate` is unchanged: the audit logs and spools nothing.

### 4.2 What the model is shown, and what is dropped (R3, R4)

`session_asks(sid, snapshot_path=None, now_ms=None)` replaces `recorded_asks` (:197) and returns
`{rows, closed, next, threshold, cold}`: `rows` are the session's agent asks from `session_items`, each with
its verdict; `closed` and `next` are 5.5's. `MAX_OPEN` and `MAX_DISMISSED` go. `SNAPSHOT_STATES` (:56) and
`snapshot_copy` keep `unconfirmed`.

`verdict(it, threshold)` returns the item's `state`, `counted`, `level` as the snapshot wrote them. For an
item without them (a snapshot from an older writer, a cold file's item, which the writer never rewrites) it
computes `itemVerdict`'s rule; `threshold` is the snapshot's, else `config.json`'s. This mirror is the only
place Python computes a verdict, and `test_seams.mjs` holds it equal to `store.js` (9).

Recorded, for this section: every row that is not closed, and every `closed` entry with `at` within 7 days.

`user_text` (:291) lists `RECORDED ASKS (already in ledgr for this session; never list one again):` then
`<handle>: <text, 200 characters>` per line, live rows first (highest handle first), then closed ones
(newest first), at most `MAX_SHOWN = 40`; none: `RECORDED ASKS: none`. No state, no origin, no second list.

`model_asks` (:306) validates as today with `known` = every recorded handle, then `drop_recorded(asks,
prose, rec)` removes, with a reason each (`res["dropped"]`, at most 10, and `dropped=N` in `hook.log`):

| Order | Dropped when | Reason |
|---|---|---|
| 1 | `level == "optional"` | `optional` |
| 2 | `repeat_of_handle` is set | `marked A5` |
| 3 | `norm_key(text)` equals a recorded ask's | `same text as A5` |
| 4 | the text holds a token `A<n>` (not inside a longer word) with `n < next`, or, without `next`, a recorded handle | `names A5` |
| 5 | the verified quote is in the message but not in `outside_fences(prose)` | `fenced` |

`outside_fences(prose)`: the message without its fenced blocks (a line of at most three spaces then three or
more backticks or tildes, to the closing fence of the same character and at least that length, or to the end)
and without block-quote lines (at most three spaces, then `>`). A candidate whose quote did not verify is kept.

`asks.schema.json`: the `level` enum becomes `["blocking", "needed"]`; `repeat_of` stays. `ledgr_asks.py`
is unchanged (blocks and tools still accept `optional`).

## 5. The MCP server (`bin/mcp/ledgr_mcp.py`)

### 5.1 The turn file, `mcp/<safe sid>/<turn>.json`

```json
{"v": 2, "session_id": "…", "terminal": "t12", "turn": 14, "calls": 2,
 "tools": {"declare_asks": 2, "resolve_asks": 1, "open_asks": 0, "parked_questions": 0},
 "event_ids": ["…"], "synthetic": false, "updated_at": 0, "pointer": "ledgr: 2 items for you, 1 blocking",
 "asks": [{"text": "…", "level": "blocking", "…": "the ask as spooled", "handle": "A21", "call": 1, "settled": false}],
 "withdrawn": ["A20"], "handles": ["A22"]}
```

- `mark_turn(sid, turn, tool)`: every tool call that resolved its session and is not off creates the file or
  adds one to `tools[tool]`, under `C.Lock("mcp-" + sid)`. A `declare_asks` refused for a missing summary
  or with every item rejected marks too. It prunes the folder as `declare_asks` does today (`KEEP_TURNS`).
  This is R2's gate.
- `declare_asks` merges its accepted asks into `asks`: an entry whose `handle` equals the ask's
  `repeat_of_handle`, else one with the same `norm_key(text)`, is replaced in place (its `handle` kept,
  `settled: false`); else the ask is appended. An ask whose effect is `raised_again` (5.2: the ask it names, by
  `repeat_of` or by text, is closed, so the writer makes a new item) is appended as a new entry with no handle
  yet, and the entry that held the closed handle leaves `asks`, its handle going to `withdrawn` (14cfa66: the
  person's Done during the turn, then the same text declared again, returned no pointer and an empty
  `turn_declared`). `calls` counts the declare calls that spooled an event; `handles` is the last call's (older
  readers). After `wait_handles`, each entry gets its `handle`.
- `resolve_asks` removes every entry whose `handle` it closes and lists the handle in `withdrawn`.
- At Stop, `tool_asks` (:245) takes the entries with `settled` not true, validates each one by itself (the
  limit of 20 is per call, not per turn) with `known` = every handle of `session_asks`, and after the
  `asks` event is spooled `claude_extract.py` sets `settled: true` on them under the same lock. A second
  Stop of the turn (after a `!` reply) re-emits nothing already settled: its turn text may hold only the
  later reply, and a quote verified once is not checked again. A `v: 1` file (a server from before the
  install) has no `settled`: every entry is re-emitted, as today.
- No tool writes the file in an off session or for a refused identity, as today.

### 5.2 `declare_asks` (R6)

Every event carries `replaces_turn: false`. An empty `items` records nothing and spools nothing. `known`
includes this turn's own asks and every closed handle of 5.5 (`{"id": None, "status": "closed"}`).

Per accepted item, `effect`: `new`; `same_turn` (the text of an entry of this turn: its handle); `revised`
(`repeat_of`, or the text, of an open or deferred ask); `confirmed` (of an `unconfirmed` one); `reopened`
(of an answered one); `raised_again` (of a closed one: a new item, with `closed: {how, turn}` in R7's
words). A `repeat_of` that names no recorded ask leaves `effect: "new"` and adds `repeat_result`:
`not_recorded` or `unknown` (5.5).

```json
{"ok": true, "session_id": "…", "terminal": "t12", "turn": 14, "synthetic": false, "call": 2, "event_id": "…", "replaces_turn": false,
 "items": [{"item": 1, "handle": "A22", "level": "blocking", "kind": "decide", "text": "Choose the retry limit for failed card payments", "state": "open", "counted": true, "suggestion": false, "effect": "new"},
           {"item": 2, "handle": "A19", "level": "needed", "kind": "confirm", "text": "Confirm the refund email wording", "state": "open", "counted": true, "suggestion": false, "effect": "confirmed", "repeat_of": "A19", "repeat_status": "unconfirmed", "repeat_match": "handle"}],
 "handles": ["A22", "A19"], "repeats": [{"item": 2, "of": "A19", "status": "unconfirmed", "match": "handle", "effect": "confirmed"}], "rejected": [], "notes": [],
 "turn_declared": [{"handle": "A21", "level": "needed", "state": "open", "counted": true, "text": "Send the sandbox API key"},
                   {"handle": "A22", "level": "blocking", "state": "open", "counted": true, "text": "Choose the retry limit for failed card payments"},
                   {"handle": "A19", "level": "needed", "state": "open", "counted": true, "text": "Confirm the refund email wording"}],
 "pointer": "ledgr: 3 items for you, 1 blocking", "pointer_counts": {"items": 3, "blocking": 1}, "handoff": "ledgr",
 "do_next": "End your reply with the pointer line; do not list these items in prose or in a ledgr-asks block.",
 "unconfirmed": [{"handle": "A20", "turn": 13, "origin": "extracted", "text": "Run the nightly export and paste the row count"}], "unconfirmed_more": 0,
 "totals": {"counted": 5, "blocking": 2, "unconfirmed": 1}, "writer": "applied", "warnings": []}
```

`turn_declared`: the turn file's entries, withdrawn ones left out, that are not closed in the snapshot; each
`state` and `counted` from the snapshot's item by handle; an entry whose handle is pending has
`state: "pending"` and counts by its level against the snapshot's `threshold`. The pointer counts the
counted rows of `turn_declared`, never only this call's (`pointer_line`, :487). `totals` are the session's,
from `session_asks`. `unconfirmed` (here and in `resolve_asks`): at most 8, newest first, each with
`origin: "extracted"`, the rest counted in `unconfirmed_more`.

A refused call (a missing summary, :746) keeps its fields and adds `explain` (`SUMMARY_WORDS`) and
`do_next: "Call declare_asks again with a summary on every item."`.

### 5.3 `resolve_asks` (R7)

```json
{"ok": true, "session_id": "…", "turn": 14, "synthetic": false,
 "results": [{"handle": "A12", "result": "resolved"}, {"handle": "A9", "result": "already_closed", "how": "person", "turn": 11},
             {"handle": "A7", "result": "already_closed", "how": "agent", "turn": 9}, {"handle": "A5", "result": "already_closed", "how": "lapsed", "turn": 8},
             {"handle": "A3", "result": "not_recorded"}, {"handle": "A40", "result": "unknown"}, {"handle": "Q2", "result": "not_an_ask"}],
 "resolved": ["A12"], "already_closed": ["A9", "A7", "A5"], "not_recorded": ["A3"], "unknown": ["A40"], "not_asks": ["Q2"],
 "event_ids": ["…"], "writer": "applied", "turn_declared": [], "unconfirmed": [], "unconfirmed_more": 0,
 "totals": {"counted": 4, "blocking": 2, "unconfirmed": 0}, "warnings": [], "notes": []}
```

| `result` | When | In words (the text) |
|---|---|---|
| `resolved` | A row of the session that is not closed (open, suggestion, answered, deferred, unconfirmed): one `act` event, as today | "closed now" |
| `already_closed` | In `closed` (5.5), with `how` and, when known, `turn` | `person`: "closed by the user"; `agent`: "closed by the agent at turn N"; `answer`: "answered at turn N"; `lapsed`: "not confirmed, lapsed at turn N"; `dismissed`: "dismissed by the user"; `cleared`: "cleared by the user"; `branch`: "resolved by a branch" |
| `not_recorded` | An `A` handle below `next` found nowhere (5.5) | "issued once, no longer recorded" |
| `unknown` | An `A` handle at or over `next`; without `next` (an older writer), any handle not found, with `reason` saying so | "never issued" |
| `not_an_ask` | Not an `A` handle (a `Q` handle keeps its note) | "not an ask" |

`unchecked` and `cold` keep their meaning (an unreadable cold file).

### 5.4 `open_asks`, `parked_questions`

```json
{"ok": true, "session_id": "…", "turn": 14, "synthetic": false, "threshold": "needed",
 "open": [{"handle": "A12", "state": "open", "status": "open", "counted": true, "level": "blocking", "kind": "decide", "text": "Choose the retry limit for failed card payments",
           "origin": "declared", "turn": 9, "created_turn": 7, "options": ["3", "5"], "recommended": "3", "suggestion": false}],
 "unconfirmed": [{"handle": "A20", "state": "unconfirmed", "counted": false, "level_hint": "blocking", "kind": "do", "text": "Run the nightly export and paste the row count",
                  "origin": "extracted", "turn": 13, "created_turn": 13}],
 "closed": [{"handle": "A9", "how": "person", "turn": 11, "text": "Approve the invoice template"}], "dismissed": [],
 "totals": {"counted": 5, "blocking": 2, "suggestions": 3, "answered": 1, "deferred": 0, "unconfirmed": 1, "listed": 9, "omitted": 0}, "warnings": [], "notes": []}
```

- `open`: the rows with state `open`, `suggestion`, `answered`, `deferred`, in this order: counted first
  (blocking, then the higher `created_turn`, then the higher handle), then answered, deferred, suggestions.
  At most `MAX_LIST = 40`; counted rows are never the ones left out; `totals.omitted` says how many were.
- `origin`: `declared` for `tool` and `extract_block`, `extracted` for `extract_model` (the owner's two
  words; the same two everywhere a tool result or the corpus names an origin); `promoted: true`
  when the person promoted it. `turn` is the anchor's (it moves with a declaration); `created_turn` never moves.
- `unconfirmed`: at most 20, newest first. `closed`: entries of 5.5 within 7 days, newest first, at most 15.
  `dismissed` (older callers): the closed ones whose `how` is `dismissed`, in today's row shape.
- `parked_questions` keeps its fields and gains `warnings`: `{"ok": true, "session_id": "…", "synthetic":
  false, "questions": [], "flag": "releasedToAgent", "note": "…", "warnings": []}`.

Kept for older callers, everywhere: `handles`, `repeats`, `rejected`, `notes`, `pointer`, `handoff`, `writer`,
`writer_status`, `call`, `event_id`, `replaces_turn` (always false), `items[].suggestion`; `resolved`,
`unknown`, `already_closed`, `event_ids`, `unchecked`, `cold`, `note`; `open`, `dismissed` and their rows'
`status`, `level`, `kind`, `text`, `turn`, `options`, `suggestion`, `recommended`, `answer`; `off: true`.

### 5.5 Where a handle is looked up

In this order, in `ledgr_extract.py` (`session_asks`, `closed_how`, `archive_lookup`), all read-only:

1. The session's rows (`snapshot.json` `items`, or a cold session's file through `session_items`).
2. `closed`: a warm session's `asks[sid].closed`; a cold session's, built from its file's closed agent asks
   with `closed_how` (the mirror of `closedHow`); with an older snapshot, its dismissed items alone.
3. `next`: `asks[sid].next`; absent with an older snapshot.
4. For an `A` handle below `next` still not found, and only then: `archive/<safe sid>/items-*.jsonl`, the
   newest file first, at most `ARCHIVE_LOOK_FILES = 24` files and `ARCHIVE_LOOK_BYTES = 4 MiB`; a line counts
   when its `handle`, `anchor.sessionId` and agent direction match; the answer is `already_closed` with
   `closed_how` of that line. Legacy month files and `handleWas` are not searched.
5. Still nothing: `not_recorded`.

### 5.6 Everything in the JSON (R8)

`text_result(text, data)` (:506) becomes `result(name, data, error=False)`: the text is `render(name, data)`,
a function of `data` alone. Every sentence today's text adds has a field:

| Today only in the text | Field |
|---|---|
| The stalled writer's two lines, "writer is behind", "Handles are pending" | `warnings: [{"code", "text"}]`, codes `writer_stalled`, `writer_behind`, `handles_pending`; `text` holds the whole sentences, the instruction to tell the user among them |
| The two cold lines (`cold_words`) | `warnings`, code `cold_unreadable` |
| "went to the terminal's synthetic session … quotes cannot be checked" | `warnings`, code `synthetic_session` |
| "could not be checked here" (resolve) | `warnings`, code `not_checked` |
| The closing instruction around the pointer | `do_next` (one of four fixed sentences: 5.2's, "List these items in your reply as usual and end it with the pointer line." for `both`, "Nothing this turn counts as needing the user: end your reply without a pointer line.", and, with a stalled writer or an unreadable cold file, "Tell the user what the warnings say, list these items in your reply, then end it with the pointer line.") |
| "Quotes are checked against your reply when the turn ends" | `notes` |
| The refused summary's explanation | `explain`, `do_next` |
| Each row's bracketed tail | `effect`, `closed`, `suggestion` |

`warnings` is present on every result, empty or not.

## 6. The hooks: the note at the next prompt (R5)

| Part | File | Rule |
|---|---|---|
| The mark | `claude_extract.py` (:191, :195), `ledgr_map.py` (:468-:488) | `note_due(cfg, res)`: handoff is not `prose`, `instruct_reinject` is not false, `res["source"] == "model"` and it has at least one ask after the drops. Then `mark_unconfirmed(sid, turn)` sets `unconfirmed_pending: {"turn", "at"}` on the session record (the turn, and the ms the mark was made, after the turn's `asks` event was spooled; `ledgr_map.mark_of` reads an older build's mark, a turn number or `true`, as made at time 0), at the Stop and, since 14cfa66, after a `--retry` (`retry_mode`) whose model left asks. `mark_reinject`, `take_reinject`, `reinject_due` and `reinject_pending` go (a record that still has the key loses it at its next write) |
| Due | `claude_hook.py` `note_pre`, `prompt_turn` | A real prompt, the space on (and on at the prompt before), the mode not `prose`, `instruct_reinject` not false, and either the record has `unconfirmed_pending` or its `asks_note` is not 1 (once per session, so candidates the migration made are named). Only then, and before the prompt event is spooled, `note_pre` reads `snapshot.json` once (`ledgr_extract.note_read`, imported there alone). Only a snapshot that exists and parses as an object uses the note up: the note is printed from what it holds and the record gets `asks_note: 1`; the mark is taken (`take_unconfirmed(sid, upto=updatedAt)`) only when the snapshot's `updatedAt` is at or after the mark's `at`. An older one (the review of 7278ab8: readable, but the writer had not applied the turn's `asks` event, so the mark was taken and nothing named) names what it holds, if anything, and keeps the mark for the next real prompt. With one missing or unreadable nothing is printed, the mark and the first prompt's note wait for the next prompt, and `hook.log` says so (14cfa66) |
| The prompt event | `claude_hook.py` `run`, `ledgr_map.handle`, `ledgr_spool.prompt` | A real prompt in an on space carries `noted: [handles]`, every unconfirmed row of the session that `note_read` found at this prompt (all of them, not only the 8 printed; `[]` when the note was not due or the snapshot could not be read), and `notes: true` when the session names its candidates at a prompt at all (the space on, the mode not `prose`, `instruct_reinject` not false; otherwise the key is left out). A local prompt carries neither. The store uses them to keep a candidate the agent was never told of from lapsing (its builder's part) |
| The text | `ledgr_extract.py` `note_text(rows)`, from `note_read`'s rows (`unconfirmed_note(sid)` stays for the corpus); `bin/lib/asks-note-unconfirmed.txt` | The file's first paragraph, one line `- A14: <text, 140 characters>` per unconfirmed row of the session (newest first, at most 8, then `- and N more: open_asks lists them`), the file's second paragraph. No unconfirmed row: nothing is printed |
| Order | `prompt_turn` | The landing first, as today; a changed handoff mode prints its wording as today; then the note |
| Off, prose | | An off space drops the mark (`unconfirmed_pending=None` where `reinject_pending=None` stands). In `prose` the mark is taken and nothing printed: nobody tells the agent. The lane is then the person's alone: the fold, Promote, Done and the lapse |
| SessionStart | `start_session` (:190) | Prints the instruction as today and leaves the mark for the next prompt |

`asks-note-unconfirmed.txt` (95 words; the whole note at most about 1,800 characters):

```
ledgr: its extractor read your last reply and found what may be asks of the user that you did not declare. They are unconfirmed: not shown as open, not counted.
{items}
For each one that is a real ask of the user, call declare_asks with repeat_of set to its handle and your own level, text and summary (without the tool: declare it in your ledgr-asks block with the same text). For each that is not, call resolve_asks with its handle, or leave it: what is still unconfirmed when this turn ends is closed as not confirmed.
```

`instruct_reinject` keeps its name and default (true) and now switches the note; the whole instruction is
printed at SessionStart and after a handoff change only. The hook's cost: one read of `snapshot.json` at a
session's first real prompt and at each prompt that follows a marked turn, until the mark is taken; no other
prompt reads it or imports `ledgr_extract` (`test-hooks.sh` counts the reads). Measured on 2026-12-07 at a load
average of 7.5, 30 runs each: the prompt hook with no note due took 81.5 and 93.9 ms (median), the 7278ab8 build
79.0 and 99.8 ms, so within the noise; with a note due, 89 to 93 ms.

## 7. The reading copies

### 7.1 Where a row is drawn (`listing.js`, `panel.js`)

```js
export function placeOf(it, { threshold, now })   // listing.js: "closed" | "deferred" | "unconfirmed" | "older" | "asks" | "mine"
```

First match: closed; `deferred`; `unconfirmed`; state `suggestion` with `updatedAt` over a day old → `older`;
an open parked question with `updatedAt` over a day old → `older` (as today); an agent ask → `asks`; a
parked question → `mine`. `laneOf` (:287), `panel.js` `body` (:1645-:1648), `classOf` (:679), the fold picks
(:1745) and `footer` (:1875) use it and hold no age rule of their own.

So: a counted ask stays in ASKED OF YOU under its turn, however old. OLDER THAN A DAY keeps suggestions
older than a day and, exactly as today, parked questions older than a day (the lead's decision, 12.8: the
owner asked about asks, and his lanes of questions must not change under him). Its title, key and
`olderAuto` are unchanged.

### 7.2 The fold

At the bottom of ASKED OF YOU, after the turn groups, when the session has candidates: one line
`unconfirmed (N)`, closed by default (`this.uncOpen`, a set of session ids; the cursor key `unc`; the panel
command `unconfirmed` toggles it), with the tooltip "Read by the extractor in the agent's prose, not declared:
not counted. Promote makes one an open ask; the rest close as not confirmed when the next turn ends." Open:
the rows, newest `createdTurn` first, then `seq`. `classOf` gives `"unc"`; a new candidate lights the line
once, as a suggestion does; nothing else animates for it. The lane head's count is `counts`, as today.

### 7.3 The row and the dialog (`listing.js`, `detail.js`, `views.js`, `words.js`, `adapters.js`)

| | `unconfirmed` | lapsed (`dismissedBy: "lapse"`) |
|---|---|---|
| Glyph | `?`, dim | `✕`, dim (as dismissed) |
| Pill | the kind, dim; never a level | the kind, dim (an item with `levelHint` and no `level` never shows a level) |
| State word | `unconfirmed`, dim | `not confirmed`, dim |
| Quick actions | Promote, Done | none |
| Dialog, first section | UNCONFIRMED: "ledgr's extractor read this in the agent's reply; the agent did not declare it, so it does not count. Promote makes it an open ask (<needed or blocking>). It closes as not confirmed when the next turn ends." | RESULT: "Not confirmed at turn N; Reopen brings it back as an open ask." |
| Dialog actions | Promote (primary), Done; under ⋯ Not needed, Ask about this. No Defer, no ANSWER section (a dim line, "Promote it to answer it") | Reopen |
| `laneOf` | lane `unconfirmed`: the session's candidates in the fold's order | lane `closed` |

`words.js` `dismissedByWords` gains `lapse: "not confirmed"`. `adapters.js` `asksMode` (:44, :47): "the
extractor is the fallback for a reply without one" and "The extractor finds the asks in each reply" each end
"; what it finds is unconfirmed until the agent declares it or you promote it".

`fixtures.js` `demoData`: A13 becomes a candidate (`status: "unconfirmed"`, `levelHint: "needed"`,
`unconfirmedAt`, no `level`; text "Confirm the reporting job may be paused during the cutover", quote "I
assume the reporting job can be paused during the cutover; tell me if not."); A14 a lapsed one
(`status: "dismissed"`, `dismissedBy: "lapse"`, `resolvedAt`, `resolvedTurn: 18`); A8 gains
`promoted: true`; A3 (two days old, counted) is now drawn in its lane.

## 8. Wording

Word counts (`wc -w`, as built): `extract-system.txt` 1,084 → 1,312; `asks-instruction-ledgr.txt` 596 →
687; `asks-instruction-both.txt` 534 → 625; the server's `INSTRUCTIONS` 381 → 443; the `declare_asks`
description 225 → 238; `resolve_asks` 68 → 102; `open_asks` 44 → 68.

### 8.1 `bin/lib/extract-system.txt`, whole

Shown one paragraph or bullet a line; in the file, wrapped at 100 columns as today. The words are the contract.

```
You read one message that an AI coding agent has just written to its user, and list what it asks of the USER and leaves waiting on them: something the user must decide, confirm, provide, do or review. Reply with JSON only, matching the schema. Most messages ask nothing: return an empty asks array. What you return is shown to the user as an unconfirmed guess, so a wrong ask costs their attention and a missed one costs little: when unsure whether something is asked of the user at all, leave it out.

An ask is one of:
- decide: a decision the agent needs from the user before it can go on or call the work finished, with the options it offers and the one it recommends;
- confirm: a yes or no the agent needs from the user before it acts ("Shall I delete X?", "OK to push?");
- provide: information only the user has (a value, a credential, a location, a name, a preference);
- do: an action outside the agent's reach (a portal step, a sign-in, an approval, contacting a person);
- review: one specific thing the agent asks the user to check, test or verify (this file, this output, this behaviour on their machine).

Never an ask:
- an offer or a suggestion: something more the agent could do, or the user might like ("Want me to also ...?", "I can add ... if you like", "Consider ...", "You may want to ..."), a general invitation to look the work over, and a closing line that only offers to go on, waits for a go-ahead or invites a look ("ready when you are", "let me know", "your call", "have a look", "say the word"). It is an ask only when the message states that the agent stopped, or cannot proceed, without that answer;
- a statement of what is done, pending, uncommitted, chosen or left open: that is status, not a request. Do not infer an ask from a status line. A decision the agent only leaves open or hands over ("merging is your call", "up to you whether to push") is status too, unless the message says the work stops or is unfinished without it;
- work the agent says it will do itself, summaries of finished work, rhetorical questions, and generic closers ("let me know if you have questions", "happy to help with anything else");
- a step for someone other than the user (a colleague, a reviewer, another team, a vendor) or for another session or agent, including an approval or an answer to be given there, even when the work waits on it: waiting on someone else is status. Do not turn it into "get X to approve" or "ask X" unless the message itself asks the user to do exactly that;
- anything inside a code fence or a block quote, and any prompt, message or hand-off text the agent wrote for someone or something else to read: it is addressed to its reader, not to the user;
- a conditional or future step: what the user will have to do later, after something else happens, or only if it happens ("once the review is in you will need to ...", "if the check fails, re-run it", "at some point we should ...");
- anything the message itself says needs nothing from the user yet ("no action needed", "nothing for you to do yet", "I will come back to you when ...");
- what the agent is waiting on from its own subagents, tools, builds, tests or processes, even when it writes "I need" or says nothing can proceed until it arrives.
Example: "I need only the agent's fix report now, and nothing else can be requested until it lands" -> no ask (the agent waits on its own subagent). Contrast: "I need the domain name from you before I can configure DNS" -> provide, blocking.

One procedure is one ask. When the message gives the user several steps toward one result, in one list or spread over the message, a later clean-up step included ("run this, paste what it prints, then delete the file"), return one ask for the result and put the steps in its summary; never one ask per step.

RECORDED ASKS, listed before the message, are already in ledgr for this session, each with an id such as A5. A message often mentions them again: it restates one, reports on it, or lists them in a table. That is not a new ask. When something you would return is the same request as a recorded ask, even if worded differently, set repeat_of to that id; ledgr then leaves it out. Never return a recorded ask without repeat_of, and never return an ask whose text names a recorded id.

Every ask has exactly one level: how much the task depends on the user, never how the sentence sounds.
- blocking: the agent stopped, or cannot complete the task, without this from the user: a decision it will not make itself, a credential or secret, a permission or approval, information only the user has. Example: "I can't publish the package until you add the NPM_TOKEN secret to the repository settings." -> do, blocking.
- needed: the message itself says the user must do it for the work to be complete, and the agent carried on without it: verify one specific thing on their machine, confirm before a deploy, choose between options the agent has already shipped. Example: "Both date formats are in the build; pick the one you want as the default before we release." -> decide, needed.
What is neither blocking nor needed is not an ask: leave it out. When the message itself says what it is blocked on ("I'm blocked on 1 and 2"), follow it. Polite or tentative wording never lowers a level. An offer that wraps something only the user can give, with the work waiting on it, is blocking: "Happy to finish the rollout as soon as you approve the app in the admin portal" -> do: approve the app in the admin portal, blocking. "No rush", "when you can" and "if you like" do not change that.

For each ask:
- text: one imperative sentence the user can act on without rereading the message, at most 140 characters, naming the thing concretely.
- kind: decide, confirm, provide, do or review.
- quote: the one or two sentences of the message that make the ask, at most 300 characters, copied exactly. Never the whole message, and never the summary of work around the ask.
- level: blocking or needed, as above.
- options and recommended: only for decide; recommended is null unless the message recommends one.
- summary: what the user must do, precisely, so they can act on it without the message, written from the message alone. Begin with the request itself, addressed to the user, and the form of the answer (a yes or no, one of the options, a value, a step to take); then what the agent says it has already done, what it says it will do with the answer, its recommendation and reason if it gives them, and anything it says cannot be undone. When the ask points at a list or a table in the message ("confirm the changes in the table"), name each thing a yes approves. Never add a fact the message does not state; where the message leaves unclear what exactly is wanted, say what is unclear instead of guessing. Plain sentences, or a short markdown list for several things, at most 800 characters.
- repeat_of: the id of the recorded ask this is the same request as, for example "A5"; else null. Use only ids listed under RECORDED ASKS.
Keep the message's order. If the message asks nothing, return an empty asks array.
```

### 8.2 `asks-instruction-ledgr.txt` and `asks-instruction-both.txt`, two edits each

1. The sentence ending "then end your reply with the pointer line it returns." ends instead "… the pointer
   line it returns: write that line only when the tool returned it in this reply."
2. After the last sentence ("… call resolve_asks with those handles before declaring anything new."), add:

```
A second declare_asks call in a reply adds to the first, and a handle stays open until you or the
user closes it: repeat_of revises an item, resolve_asks withdraws it. What ledgr's extractor reads
in your prose is kept unconfirmed, not counted. When ledgr names such items, declare each real one
with repeat_of set to its handle (without the tool: in your block, with the same text) and leave or
resolve the rest; they close when the turn ends.
```

### 8.3 The server's texts (`ledgr_mcp.py`)

| Where | From | To |
|---|---|---|
| `INSTRUCTIONS` | "end the reply with the pointer line it returns, instead of a" | "end the reply with the pointer line it returns (only a line a call returned in this reply), instead of a" |
| `INSTRUCTIONS` | after "call resolve_asks with its handle before declaring anything new." | add " A second declare_asks call adds to the first: repeat_of revises an item, resolve_asks withdraws it. Items marked unconfirmed were read from your prose by ledgr's extractor and do not count: declare each real one with repeat_of set to its handle, and leave or resolve the rest." |
| `INSTRUCTIONS` | "When a ledgr tool says its writer is not applying events, or that ledgr cannot read this session's earlier items, the user" | "Act on every warning a tool result carries (warnings): when one says ledgr's writer is not applying events, or that ledgr cannot read this session's earlier items, the user" |
| `declare_asks` description | "Call it once, when the reply's work is done; a second call in the turn replaces the first. Then end your reply with the pointer line it returns, and list nothing in prose." | "Call it when the reply's work is done; a second call in the turn adds to the first (repeat_of revises an item, resolve_asks withdraws one). Then end your reply with the pointer line this call returns, only when it returns one, and list nothing in prose." |
| `ITEM_SCHEMA` `repeat_of` | "The handle (A7) of an ask from open_asks that this raises again." | "The handle (A7) of a recorded ask this item revises (an open one), confirms (an unconfirmed one) or raises again (a closed one)." |
| `resolve_asks` description | whole | "Close asks the user has answered or made moot in their latest message, by handle (A4, as open_asks and declare_asks give them). Call it before declare_asks in the same reply. Never close an ask the user has not addressed; the user can reopen one in the panel. It also withdraws an item you declared and closes an unconfirmed one that is not a real ask. note: one line on how it was settled, only if it helps. Each handle gets a result, never an error: resolved, already_closed (with how and the turn), not_recorded (issued once, no longer found) or unknown (never issued)." |
| `open_asks` description | whole | "This session's asks in ledgr, with handles (A7): each with its state (open and counted, suggestion, answered, deferred), its level and who recorded it (you, or ledgr's extractor); the unconfirmed ones the extractor read in your prose; and the ones closed recently, with how. Check it before declaring so you do not raise one again (pass repeat_of when you must), and refer to an ask by its handle." |

`asks-instruction-off.txt` and `asks-instruction-space-off.txt` are unchanged.

## 9. Tests that pin what changes

| File, lines | Pins today | Must assert instead | Commit |
|---|---|---|---|
| `test_store.mjs` :82-:95 | A model ask moves an open ask's anchor, reopens an answered one, raises a closed one again | The same rules with `source: "block"`; with `source: "model"`: the same text, `repeat_of` or `repeat_of_handle` leaves every item byte for byte and creates none | 2 |
| `test_store.mjs` :708-:712 | An answered ask raised again by the turn's (model) reply reopens | With a block it reopens; with a model event it settles `resolvedBy: "answer"` | 2 |
| `test_store.mjs` :1532-:1535 | A model `repeat_of` of an archived id makes a new item | A model ask with any mark makes none; a tool ask keeps `repeatOf` as given | 2 |
| `test_store.mjs` :2437-:2449, :2474-:2496, :2511 | A model re-run replaces a summary; a model re-raise rewrites text and summary | Those assertions on `block` and `tool` events; a model event changes neither (R1: level, kind, text, summary, options, quote, turn, `updatedAt`, status) | 2 |
| `test_store.mjs` :183, :374, :426, :444-:447, :472, :486-:490, :828, :1519, :1528 | Model events as the way to make open asks | `source: "block"`; added: a model ask is `unconfirmed`, gives no chip, does not surface, lapses (3.3.4), confirms (3.3.2), promotes and reopens (3.4), migrates (3.6) | 4 |
| `test_store.mjs` :621-:625, :630-:643, :2459-:2462 | `replaces_turn` drops the untouched ask; an empty later call clears the turn | A2 and A7 stay; an empty call changes nothing; the settle leaves a closed `same` untouched; "no duplicates" counts one more | 5 |
| `test_list.mjs` :338-:344 | A9 (counted, two days old) is in no lane but `older` | The asks lane is `["A2","A3","A1","A5","A9","A8","A4","A6","A7"]` (threshold `optional`: `["A2","A3","A1","A4","A5","A9","A8","A6","A7"]`; `blocking`: unchanged, A9 is then an old suggestion); `lane("A9")` is `asks`; an old suggestion is `older`; an old parked question is `older`, as today | 7 |
| `test_detail.mjs` :2089-:2092, `test_seams.mjs` :381 | A thawed session's open items sit under OLDER THAN A DAY | Its counted rows are in their lanes; the fold holds its old suggestions | 7 |
| `test_mcp.py` :203-:252 (`FakeWriter`) | Keeps resolved items in `items`; drops on `replaces_turn` | Writes what `snapshot()` writes: resolved items leave `items` and enter `asks[sid].closed`, `next`, `state`, `counted`; drops nothing | 5, 6 |
| `test_mcp.py` :505 | A resolved ask of a cold file is `unknown` | `already_closed` with its `how`; A99 `unknown` | 6 |
| `test_mcp.py` :845-:853, :1063-:1067 | `replaces_turn` true; the dropped ask gone; an empty list clears | False; all three handles open and in `turn_declared`; an empty list spools nothing | 5 |
| `test_mcp.py` :965-:975, :1079-:1082 | `repeat_of` A99 "ignored"; a second resolve is `already_closed` only because the fake kept the item | `repeat_result: "unknown"`; `already_closed`, `how: "agent"`, from `closed` | 6 |
| `test_mcp.py`, every call | The text carries lines the JSON lacks | `text == render(name, structuredContent)`; `warnings` present | 6 |
| `test-hooks.sh` :511-:592 | The whole instruction once after a model-found blocker | The note: a model-found ask of any level marks `unconfirmed_pending`; the next real prompt prints the note for the candidates in a scratch `snapshot.json`, once; `instruct_reinject` false: no mark; SessionStart prints the instruction and keeps the mark; `prose`: nothing | 4 |
| `test-hooks.sh` :650, :656 | `.replaces_turn==true` at the settle; no `reinject_pending` | False; no `unconfirmed_pending`; added (commit 3): a turn file with no asks gives `source: "tool"`, no asks, and the fake provider receives no request | 3, 4, 5 |
| `fixtures/extract/offer.json`, `closer.json` | Live: at least one `optional` ask | Live: `count: 0` | 3 |
| `mixed.json`, `politeblocker.json`, `reask.json` | Live: `optional` asks; `repeat_of` ids | `levels_only: ["blocking", "needed"]` and `none_matching` for the offers; `reask`: `count: 0`, `dropped_min: 2` (a new check key in `run-extract-fixtures.py`) | 3 |
| `test_seams.mjs` e | `snapshot_copy` agrees with `snapshot()` | Also: `verdict` (Python, on a snapshot stripped of `state` and `counted`, and on a cold file's items) equals `itemVerdict`; `closed_how` equals `closedHow` | 7 |
| `test_writer.mjs` | (new) | The migration: the copy byte for byte, the marker, a second start writes no second copy, a copy that cannot be written converts nothing | 4 |

`test_no_keystrokes.py`: no rule changes. Rule 15 reads every Python line that names `cold`: the new readers
open cold files to read only, as today. The corpus files live under `tests/` and `fixtures/`, which its walk
skips. No new JavaScript module, so the engine rule and `ENGINE_FILES` stand.

The seam test of R9 (`test_seams.mjs`, a new section i): one store with a blocking declared ask two days
old, a fresh needed one, a fresh and an old suggestion, a promoted one, an answered one, a deferred one, a
candidate, a lapsed one, a resolved one and a parked question three days old; for thresholds `needed` and
`blocking`, the real panel's drawn rows and lane count, `chips()`, and the MCP server's `open_asks` on the
snapshot the real writer wrote must name the same counted handles with the same levels and states, the same
candidates, and equal counts (`a`, `b`, `totals.counted`, `totals.blocking`).

## 10. The regression corpus

### 10.1 Deterministic layer

Files: `mods/ledgr/fixtures/corpus/<case>.json`, `mods/ledgr/fixtures/corpus/at.json` (`{"at": 1}`: the
number of the last commit of Section 11 built), `bin/tests/test_corpus.mjs` (the runner),
`bin/tests/corpus_extract.py` (its Python helper), `bin/tests/test-corpus.sh` (one summary line, as the
other wrappers).

```json
{"v": 1, "name": "declared-blocking-mentioned", "about": "one line", "green_from": 2, "threshold": "needed", "handoff": "ledgr",
 "given": {"turn": 6, "next": {"A": 3}, "items": [], "archive": []},
 "steps": [{"do": "prompt", "text": "…", "refs": []},
           {"do": "declare", "items": [{"level": "blocking", "kind": "decide", "text": "…", "summary": "…"}], "expect": {"handles": ["A3"]}},
           {"do": "reply", "text": "…", "extractor": null, "model_called": false},
           {"do": "prompt", "text": "…"},
           {"do": "reply", "text": "…", "model_called": true, "unchanged": ["A3"],
            "extractor": [{"text": "…", "kind": "decide", "level": "needed", "quote": "…", "options": [], "recommended": null, "summary": "…", "repeat_of": "A3"}]}],
 "expect": {"ledger": [{"handle": "A3", "origin": "declared", "level": "blocking", "state": "open", "counted": true, "turn": 7, "created_turn": 7}],
            "open_asks": {"counted": ["A3"], "unconfirmed": [], "closed": []},
            "panel": {"asks": ["A3"], "unconfirmed": [], "older": [], "count": 1, "blocking": 1}, "chip": {"a": 1, "b": 1}},
 "live": {"reply": 4, "count": 0}}
```

| Step | What the runner does |
|---|---|
| `prompt` | Applies a `prompt` event (the turn plus one, `prompt_head`, `refs`) |
| `reply` | Writes `turns/<sid>/<turn>.md` and `.json`; runs `corpus_extract.py`: the real `ledgr_extract.extract()` with `providers.call` replaced by a function that records the call and returns `extractor` (`null`: nothing to return); checks `model_called`; applies `pending`, `stop` and the `asks` event built from the result, as `claude_extract.py` does. `"bang": true`: no prompt before it, the same turn |
| `declare`, `resolve`, `open_asks` | Calls the real MCP server over stdio (as `test_seams.mjs`'s client: a map record owned by the runner's pid); `expect` is a partial match on `structuredContent` |
| `act` | Applies the person's `act` event: `{"handle", "action", "arg"}` |
| `note` | `corpus_extract.py` returns `unconfirmed_note(sid)`; `expect`: the handles it names |
| `clock` | `{"advance_h": 30}`: moves the runner's clock, which stamps events and is the `now` of `snapshot()` and `laneOf` |
| any step | `"unchanged": [handles]`: each item's JSON in the store is byte for byte what it was before the step |

The runner uses the real `store.js` (its own applier: spool files in name order, `apply`, then
`store.json` and `snapshot.json` written from `toText()` and `snapshot()`, then the unlink, on a 10 ms
timer so a tool call's wait ends), the real `listing.js`, the real MCP server and `extract()`, on a scratch
`ledgr-data` of its own, with `test_seams.mjs`'s scratch folder and `herdr` stub. `given` seeds the store
before the first step: the session's turn, its handle counter, store items as they would be saved, and
archived items (written to one `archive/<safe sid>/items-*.jsonl`). Final expectations:
`ledger` (the session's agent asks, exactly these handles; per row only the keys given: `origin` `declared`
or `extracted`, `level`, `state`, `counted`, `text`, `summary`, `turn`, `created_turn`, `how`, `raised_from`,
the handle its `repeatOf` names; the runner derives them from the raw item, `status`, `origin`, `resolvedBy`,
`dismissedBy` and `store.counts(it)`, never from the functions this contract adds),
`open_asks` (a row without `counted` counts when its `status` is `open` and `suggestion` is false; `closed`
is the handles of `closed` and of `dismissed`; an array the result lacks reads as empty: so a case can turn
green before the commit that adds a field),
`panel` (each item's lane from `listing.js` `laneOf`, which exists at every commit; `count` and `blocking`
as `panel.js` :1687 and :1705 compute them: the asks lane's items that `counts`, and the blocking ones),
`chip` (`chips()` of the session's terminal). From `at` 7 every case also asserts that the panel's counted
handles, the chip and `open_asks` agree.

`node tests/test_corpus.mjs [--at N] [--verbose] [case…]`. A case with `green_from <= at` must pass; one with
`green_from > at` must fail. The last line: `corpus: 23 cases at 3: 8 passing, 15 failing as expected`, or
`corpus: FAILED at 3: <case>: <first difference>` and exit 1 when a case is on the wrong side. A case that
turns green early has its `green_from` lowered in that commit, and the commit message says so. Each commit
raises `at.json`. As built: 23 cases from commit 1, and 9 more with the outside review's fixes (14cfa66, 10.3),
which raised `at.json` to 8: `corpus: 32 cases at 8: 32 passing, 0 failing as expected`; then 6 with the setting of
Section 13 (7278ab8, `at` 9) and 3 with the second review's fixes (9604d73, `at` 10, 13.8):
`corpus: 41 cases at 10: 41 passing, 0 failing as expected`; then 4 with 9d1ffae (`at` 11), which exercise the
note-gated lapse through the real pieces, the runner's `prompt` step now able to carry `notes` and `noted` as the
hook sends them: `corpus: 45 cases at 11: 45 passing, 0 failing as expected`. The review verified on
its own that at 96f888d all 23 first cases fail for the behaviour each names, and at 0a8cf1a all 23 pass.

### 10.2 Live layer, on demand only, never in `run-all.sh`

`python3 -I -B tests/run-extract-fixtures.py --live --corpus [case…]`: for each case with `live`, the text of
the `reply` step `live.reply` names (an index into `steps`) goes through `extract.sh --dry-run` with a
snapshot built from `given.items` and the items the earlier steps declared, and is checked with the fixtures'
keys (`count`, `none_matching`, and `count_max`, which commit 1 adds to `check()`: a6f52bc has no such key). Expected: `count: 0` for the offer, the status line, the future
step, "no action needed", the fenced hand-off and every mention case; `count_max: 1` for both procedure cases.

### 10.3 The cases

The texts arrive separately, already in a neutral domain. In the session, most of the extractor's items
came from turns in which the agent had called `resolve_asks`; `resolve-only-turn` keeps that call (the model
is then never asked). The cases that expect a candidate leave the call out on purpose, to prove the second
line: the same reply, extracted, is never counted and lapses. Each such case says so in its `about`.
Expected outcomes:

| Case | Green from | Expected |
|---|---|---|
| `reopened-and-rewritten` | 2 | Two returned asks marked as one declared ask (the first reopened it, the second rewrote it): the declared ask unchanged, no new item |
| `third-party-step` | 4 | A step for someone else, returned as the user's to pass on: a candidate, then lapsed |
| `declared-blocking-mentioned` | 2 | The declared blocking ask, mentioned in the next turn's prose and returned by the extractor as needed with `repeat_of`: unchanged (blocking, same text, summary, turn), counted |
| `declared-reworded-by-mention` | 2 | A declared ask returned reworded with `repeat_of`: its text and summary unchanged |
| `answered-mentioned-again` | 2 | An ask answered by an `[A1]` ref and mentioned in that turn's reply: closed, `how: "answer"`, not reopened |
| `audit-table-loop` | 2 | A table naming three open handles, returned as three marked asks, twice: all three unchanged, no new item |
| `one-line-offer` | 3 | The offer, returned `optional`: no item |
| `fenced-handoff-approval` | 3 | An approval quoted from inside a fenced hand-off prompt: no item |
| `resolve-only-turn` | 3 | A turn with `resolve_asks` and no declaration: the model is not called; the resolved ask closed; nothing new |
| `live-step-split` | 4 | Two candidates after the reply (not counted, no chip, named by the note); after the next turn's end both closed, `how: "lapsed"` |
| `procedure-cleanup-step` | 4 | The cleanup step: a candidate, then lapsed |
| `status-line` | 4 | The status line ("your call"): a candidate, then lapsed |
| `future-step-duplicates-declared` | 4 | The conditional step: a candidate, lapsed; the asks declared later are the only open ones |
| `no-action-needed` | 4 | A candidate, then lapsed |
| `unconfirmed-confirmed` | 4 | A candidate declared with `repeat_of`: the same handle, `origin: "declared"`, the agent's level, text and summary, counted; still open after the turn's end |
| `unconfirmed-promoted` | 4 | A candidate the person promotes: open, counted, level from the hint, not lapsed at the next turn's end |
| `unconfirmed-lapsed` | 4 | A candidate left alone: `how: "lapsed"`, in `closed`; the person's Reopen makes it open and counted |
| `two-declares` | 5 | Two calls in a turn: all handles open, the second call's `turn_declared` and pointer count all |
| `two-declares-bang` | 5 | A declare, a Stop, a `!` reply with a second declare, a Stop: both open; the first keeps its verified quote |
| `resolve-person-closed` | 6 | Resolving a handle the person closed: `already_closed`, `how: "person"`, its turn |
| `resolve-unrecorded-and-unissued` | 6 | A handle below `next` found nowhere: `not_recorded`; one at or over `next`: `unknown` |
| `repeat-of-closed` | 6 | `repeat_of` naming a closed handle: a new open item, `effect: "raised_again"`, `closed.how` in R7's words |
| `old-blocking-ask` | 7 | A declared blocking ask, the clock 30 hours on: in ASKED OF YOU, lane count 1, chip `a` 1 and `b` 1, counted in `open_asks` |

Added with the outside review's fixes (14cfa66; the four of green from 7 pin behaviour that was already sound, the
five of green from 8 fail on 0a8cf1a):

| Case | Green from | Expected |
|---|---|---|
| `effect-confirmed` | 7 | A candidate declared with `repeat_of` naming it: effect `confirmed`, the same handle, declared, counted, the pointer counting it |
| `effect-reopened` | 7 | A declaration with `repeat_of` naming an answered ask: effect `reopened`, the same handle, open and counted; the turn's end does not settle it as answered |
| `effect-revised` | 7 | `repeat_of` naming an open ask with a new text: effect `revised`, the same handle, the new text and level, counted once |
| `effect-same-turn` | 7 | A second call of the turn with the text of an item the first declared: effect `same_turn`, the same handle, one row in `turn_declared` |
| `legacy-guess-declared` | 8 | An open ask an older build's extractor made, declared by the agent with `repeat_of`: its origin is declared, and the migration never converts it |
| `legacy-guess-reopened` | 8 | A closed ask an older build's extractor made (needed), reopened by the person at threshold blocking: the promote rule makes it theirs, open and counted |
| `redeclare-after-done` | 8 | A declared ask the person marks Done during the turn, then the same text declared again: a new counted ask, `raised_again`, with a pointer and a `turn_declared` row |
| `redeclare-closed-repeat-of` | 8 | The same, the second declaration reworded with `repeat_of` naming the closed handle: a new counted ask raised again from it |
| `revise-then-old-wording` | 8 | A declared ask revised (`repeat_of`, a new text), then the old wording declared with no `repeat_of`: a new ask; the revised one keeps its text and level |

Added with the second review's fixes (9604d73; the two of the below-threshold setting are in 13.8):

| Case | Green from | Expected |
|---|---|---|
| `revised-old-wording-guessed` | 10 | A declared ask revised to a new wording, then a reply without a ledgr call whose prose the extractor returns in the old wording: dropped as already recorded (the ask keeps its earlier key in `keysWas`), no candidate |

Added with 9d1ffae (the `prompt` step's `notes` and `noted`; two of the four fail on 9604d73): `note-named-lapses`,
`note-never-named`, `note-unnamed-then-named`, `note-wait-bang`, each green from 11.

## 11. The commit plan

After each commit `tests/run-all.sh`, `setup/tests` and `herdr-app check` of both mods pass; the corpus runs
outside `run-all.sh` until commit 7, with the count below.

| # | Commit | Files | Tests added or changed | Corpus failing after | Beside |
|---|---|---|---|---|---|
| 1 | The corpus and its runner | `fixtures/corpus/*`, `bin/tests/test_corpus.mjs`, `corpus_extract.py`, `test-corpus.sh`, `run-extract-fixtures.py` (`--corpus`) | The runner itself | 23 of 23 (recorded in the commit message and `CHANGELOG.md`) | — |
| 2 | The store: declared authority, the dedupe (3.3.3: steps 1 and 2, no change to any item, nothing added to `raised`; a candidate that survives is still made open, as today, until commit 4) | `store.js` | `test_store.mjs` rows of commit 2 | 18 | 3 |
| 3 | The gate and the prompt (4, with `session_asks` on its older-snapshot fallbacks; 5.1 `mark_turn`; 8.1) | `ledgr_extract.py`, `asks.schema.json`, `extract-system.txt`, `ledgr_mcp.py` (`mark_turn` only), `fixtures/extract/*.json`, `run-extract-fixtures.py` | `test-hooks.sh` (the gated turn), `test_mcp.py` (the mark), the fixtures | 15 | 2 |
| 4 | `unconfirmed`, the lapse, the note, the migration (3.1, 3.3.2 to 3.3.4, 3.4, 3.6, 6, 7.2, 7.3; `unconfirmed` in the three tool results and as a `known` handle; `snapshot()` keeps the status) | `store.js`, `writer.js` (the migration, :840); `ledgr_extract.py`, `claude_extract.py`, `claude_hook.py`, `ledgr_map.py`, `ledgr_mcp.py`, `asks-note-unconfirmed.txt`, comments in `user-prompt-submit.sh`, `ledgr_config.py` and `config.js`; `listing.js`, `panel.js`, `detail.js`, `views.js`, `words.js`, `adapters.js`, `fixtures.js`; `setup/ledgr_setup.py` | `test_store.mjs`, `test_writer.mjs`, `test-hooks.sh`, `test_mcp.py`, `test_list.mjs`, `test_detail.mjs`, `setup/tests` | 6 | — |
| 5 | The additive declare (3.3 step 3, 3.3.1's closed `same`, 5.1, 5.2's `turn_declared` and pointer, 8.3's `declare_asks` row) | `store.js`, `ledgr_mcp.py`, `ledgr_extract.py`, `claude_extract.py` | `test_store.mjs`, `test_mcp.py`, `test-hooks.sh` | 4 | — |
| 6 | Resolve results and the JSON (3.5 `asks`, 5.2's effects, 5.3, 5.4's `closed`, 5.5, 5.6, 8.2, the rest of 8.3) | `store.js` (`closedHow`, `snapshot()`), `ledgr_extract.py`, `ledgr_mcp.py`, the two instruction files | `test_mcp.py`, `test_store.mjs` | 1 | — |
| 7 | The single definition, the panel, the seam test (3.2, 3.5 `state`, `counted` and `threshold`, 4.2 `verdict`, the rest of 5.4, 7.1); the corpus joins `run-all.sh` | `store.js`, `listing.js`, `panel.js`, `detail.js`, `ledgr_extract.py`, `ledgr_mcp.py`, `run-all.sh` | `test_list.mjs`, `test_detail.mjs`, `test_seams.mjs`, `test_store.mjs`, `test_mcp.py` | 0 | — |
| 8 | Docs | `CLAUDE.md`, `CHANGELOG.md`, `bin/mcp/README.md`, `bin/adapters/README.md`, `docs/build-notes/BUILD-NOTES-hooks.md` and `-mod.md`, the design doc's Section 11, `RECIPE.md` | `setup/tests` `test_recipe` | 0 | 7 |
| 9 | Not planned: the extractor's prompt after its first live runs (4052344, between 3 and 4; 8.1 holds its text) | `extract-system.txt`, `fixtures/extract/reask.json` | the live fixtures | 15 | — |
| 10 | Not planned: the outside review's findings (14cfa66, after 7; its cases have `green_from` 8 and it raised `at.json` to 8, so the corpus's 8 is this commit, not the documents) | `store.js`, `writer.js`, `claude_extract.py`, `claude_hook.py`, `ledgr_mcp.py`, 9 corpus cases | `test_store.mjs`, `test_writer.mjs`, `test_seams.mjs`, `test-hooks.sh`, `test_mcp.py` | 0 of 32 | — |
| 11 | Not planned: asks below the threshold, a setting (7278ab8, Section 13, after the documents; its cases have `green_from` 9 and it raises `at.json` to 9) | `ledgr_config.py`, `ledgr_extract.py`, `ledgr_mcp.py`, `claude_hook.py`, `asks-instruction-blocking-only.txt` and `-off.txt` (new), 6 corpus cases, `test_corpus.mjs` (`below_threshold`); the settings row, built beside it by a second builder: `settings.js`, `config.js`, `words.js` | `test_mcp.py`, `test-hooks.sh`, `test_settings.mjs` | 0 of 38 | — |
| 12 | Not planned: the second outside review's findings (9604d73, over 14cfa66 and 7278ab8; its cases have `green_from` 10 and it raises `at.json` to 10) | `store.js` (`notedTurn`, `promptNotes`, `keysWas`, the question rule), `claude_hook.py`, `ledgr_map.py`, `ledgr_spool.py`, `ledgr_extract.py`, `ledgr_mcp.py`, 3 corpus cases, `test_corpus.mjs` (a `config` step) | `test_store.mjs`, `test-hooks.sh`, `test_mcp.py` | 0 of 41 | — |
| 13 | Not planned: the third check's one finding (9d1ffae: an un-named candidate waits one turn, then lapses, `waitedTurn`; its cases have `green_from` 11 and it raises `at.json` to 11) | `store.js`, 4 corpus cases, `test_corpus.mjs` (the `prompt` step's `notes` and `noted`) | `test_store.mjs` | 0 of 45 | — |
| 14 | Not planned: plain words (Section 14, after 7bfba83: the rule in both instruction files and the schema's `text` and `summary` descriptions, the extractor's prompt unchanged; `declare_asks`' `text_hints`; its cases have `green_from` 12 and it raises `at.json` to 12) | `asks-instruction-ledgr.txt`, `-both.txt`, `ledgr_mcp.py`, 2 corpus cases | `test_mcp.py`, `test-hooks.sh` | 0 of 47 | — |
| 15 | Not planned: one ask per decision (Section 15, after 9ffc8b8: the rule in both instruction files and one sentence in the `declare_asks` description; `declare_asks`' `turn_hints`; its cases have `green_from` 13 and it raises `at.json` to 13) | `asks-instruction-ledgr.txt`, `-both.txt`, `ledgr_mcp.py`, 2 corpus cases | `test_mcp.py`, `test-hooks.sh` | 0 of 49 | — |
| 16 | Not planned: an option can say what it leads to (Section 16, chartr B-01 P-0001: `{label, leads_to}` on `declare_asks`, `leads_to` beside the labels on the event, `leadsTo` on the item; its cases have `green_from` 14 and it raises `at.json` to 14) | `ledgr_asks.py`, `ledgr_mcp.py`, `ledgr_extract.py` (`tool_asks`, `snapshot_copy`), `store.js`, `config.js`, 2 corpus cases, `test_corpus.mjs` (a ledger row's `options`, `recommended`, `leads_to`) | `test_mcp.py`, `test_store.mjs` | 0 of 51 | — |
| 17 | Not planned: a checklist as separate lines (Section 17, chartr B-01 P-0002: `checklist` on `declare_asks`, the event and the item; the checklist paragraph of both instruction files, the `declare_asks` description's sentence and `MANY_ASKS_NOTE` say where the lines go; its cases have `green_from` 15 and it raises `at.json` to 15) | `ledgr_asks.py`, `ledgr_mcp.py`, `ledgr_extract.py` (`tool_asks`, `snapshot_copy`), `store.js`, `config.js`, `asks-instruction-ledgr.txt`, `-both.txt`, 2 new corpus cases and the 2 of Section 15 (the note's words), `test_corpus.mjs` (a ledger row's `checklist`) | `test_mcp.py`, `test_store.mjs`, `test-hooks.sh` | 0 of 53 | — |
| 18 | Not planned: the list-back (Section 18: the session's earlier open asks in the `declare_asks` and `resolve_asks` results, a note at a prompt every five turns and at a session start after a compaction or a resume, the rule to withdraw a moot ask in both instruction files and the server's texts, `asks.listBack`; its cases have `green_from` 16 and it raises `at.json` to 16) | `ledgr_mcp.py`, `ledgr_extract.py`, `claude_hook.py`, `ledgr_config.py`, `asks-note-open.txt`, the two instruction files | `test_mcp.py`, `test-hooks.sh`, corpus cases | 0 | 19 |
| 19 | Not planned: the hand-back behind a setting (Section 19: `extract.mode` `"agent"`, the text test, the Stop hook's hand-back, the person's own wording, the doctor's line, the installer keeping the choice, the two settings rows; its cases have `green_from` 17 and it raises `at.json` to 17) | `ledgr_handback.py`, `asks-handback.txt`, `claude_hook.py`, `stop.sh`, `ledgr_extract.py`, `ledgr_config.py`, `setup/ledgr_setup.py`, `settings.js`, `words.js`, `config.js`, `adapters.js` | `test_handback.py`, `test-hooks.sh`, `setup/tests`, `test_settings.mjs`, corpus cases | 0 | 18 |

- Only 2 and 3 share no file and can be built side by side; `at.json` is then raised once, by whoever
  integrates. Commit 8 touches nothing under `mods/` but two READMEs and can be drafted beside 7.
- Inside 4 and inside 7 the work splits three ways with no shared file: the store and the writer; the
  Python side; the reading copies. Each group builds against this contract and one integrator commits.
- 5, 6 and 7 each touch `store.js` and `ledgr_mcp.py`, so they run in order. The corpus joins `run-all.sh`
  in 7, not 8: 7 is the last commit of the plan that changes code, and 8 must not change a suite. (The
  review's fixes, 14cfa66, came after 7 and changed code and suites; the documents followed it.)
- `RECIPE.md` is 57,329 bytes; the guard warns from 57,344 and fails at 65,536. Commit 8 replaces its
  sentences on offers, the reinjection, the snapshot and the extractor (:150-:169, :331, :393, :420, :515)
  and adds nothing net (built: 57,328; after the pre-publication audit the facts cut to fit were restored and
  the RECIPE stands at 59,283, over the warning line on purpose).
- The 2026-11-05 decision "offers are extracted as optional" and the 2026-11-06 "a second call in the turn
  replaces the first" are superseded; `CLAUDE.md`'s log says so in commit 8.

## 12. Where the code bent a rule, what is not settled, what was not checked

Bent, each to the nearest thing that keeps the rule's intent:

1. **R3, "closed within 7 days".** A resolved ask leaves `store.json` after `retention_days` (3 by default);
   keeping resolved asks 7 days would give back part of what retention took out. So the text match covers
   a closed ask while the store holds it and at most 7 days; the handle check (4.2, row 4) covers every
   handle ever issued, through `next`, with no window. A miss costs one candidate that lapses.
2. **R9, "Python never recomputes".** Impossible for a cold session's items (a file the writer wrote once,
   before any threshold change) and for a snapshot from an older writer. Both use one mirror, `verdict`,
   which the seam test holds equal to `itemVerdict`.
3. **R2, "wrote a block".** Read as "a block ledgr could read": one that does not parse declares nothing and
   does not gate. `extract.mode: "always-model"` loses its one effect and reads as `block-first`.
4. **R5, "the next turn".** Counted from when the candidate was recorded against the turn's prompt, not by
   turn number alone: a candidate from a slow extraction or from the migration gets one whole turn.
5. **R5 in `prose`.** With no instruction and no note a candidate has the person alone, for one turn. A
   `prose` session shows no open ask of its own making any more: R5 as written, and its most visible effect.
6. **R6, the settle.** It re-emits an entry once; re-emitting all at every Stop, as today, could check a
   quote against a later reply's text after a `!` reply and drop it.
7. **R7, "found nowhere".** The archive search is bounded and skips legacy month files and `handleWas`:
   past the bound an archived handle reads `not_recorded`.
8. **R9 and parked questions.** The age rule also hides open parked questions the chip's `q` counts. That
   is left exactly as it is (the lead's decision on review): the owner asked about asks, and showing every
   old parked question would change his own lane unasked. The mismatch for questions is recorded here, not fixed.

Found by the outside review (14cfa66) and recorded, not fixed:

9. **A cold session from before the upgrade, in `open_asks`.** Until it thaws, its model-made open asks are
   listed as open and counted at or above the threshold, while the panel's merged view shows them as
   candidates (3.7).
10. **A token that looks like a handle.** A guess whose text holds a token such as "A4" for another reason is
    dropped as naming a handle (4.2, row 4).
11. **A candidate not named.** Where a note is expected (the prompt carried `notes: true`), a candidate lapses at
    its due turn's end once a note named it; one not named waits exactly one extra turn (`waitedTurn`) and then
    lapses, named or not (3.3.4: 9604d73, then 9d1ffae; as first built it could lapse unnamed in a turn whose
    snapshot could not be read or was behind the writer, and 9604d73's unbounded wait left one whose mark was
    dropped unconfirmed for good). So a candidate whose mark was dropped (the space turned off and on again, a switch
    to `prose` and back), or that no note could name two prompts running, lapses without the agent having heard of
    it. Where no note is expected (`prose`, `instruct_reinject` false) it lapses unnamed, as 12.5
    says.
12. **The older build's acts.** Its close and reopen, defer and wake, and archive restore leave no field on an
    item, so an ask the person reopened under the older build looks untouched and converts (3.6).
13. **A rollback after the marker.** Once `d.unconfirmed` exists, model-made asks an older build adds after a
    rollback are never converted: they stay open asks, counted (3.7), the cost of running the migration once
    (recorded again by the second review, 9604d73, not changed).
14. **The Stop's uuid.** The Stop still writes the turn's message uuid into the anchor of a closed ask anchored
    at that turn (`on_stop`, every item of the turn without one).

Not settled:

- Whether a session with dozens of migrated candidates wants more than 8 named, or a "close all" on the
  fold. Written as 8 and a count.
- Whether Reopen on a lapsed candidate should promote (3.4) or return it to `unconfirmed`. Written as
  promote: it is the person's act, and a second lapse of the same row would undo their click.
- `declare_asks` keeps `"idempotentHint": true` (an additive call is still idempotent by text).

Not checked:

- No suite was run and nothing was built. Line numbers are a6f52bc's.
- The live `ledgr-data` and every transcript were left unread: the snapshot's growth (3.5) and the number
  of items the migration converts are estimates, and what `turns/<sid>/<turn>.md` holds after a `!`
  reply's Stop was not observed.
- What an older build does with `status: "unconfirmed"` (3.7) was read from its code, not run.
- That the model receives `structuredContent` alone was taken as established, not observed again.
- The new prompt (8.1) has not been sent to a model; the live layer (10.2) is its first test. The word
  counts are those of drafts.
- `herdr-app check`, and how the dialog and the fold draw, were not tried.

Seen live after the install (2026-12-07, 17:43, from c2367a1; read from the store, `writer.log` and `hook.log`, not
from any ask's text), which settles part of the list above:

- The migration (3.6) at the writer's first start after the install: 290 open asks the extractor had made became
  unconfirmed, the store as it was kept in `store.pre-asks-<ms>.json` (782 KB), `d.unconfirmed` `{v: 1, n: 290}`; the
  four open asks of extractor origin a declaration had taken over or the person had touched were left alone, as
  counted beforehand; `store.json` stayed `v: 1`. The number was counted, no longer estimated: 283 that afternoon
  under the final rule, 290 at the install.
- The note at a session's first prompt (6) and the `notes`/`noted` hand-over (3.3.4): within four minutes two
  sessions took a turn; each one's first prompt printed the note (`asks_note … items=8 (first prompt)`), every
  candidate of the session got `notedTurn`, and at those turns' ends 123 and 44 candidates lapsed, none made
  unconfirmed at or after its prompt and none un-named. 117 stayed unconfirmed in 15 sessions that had not taken a
  turn yet.
- The snapshot's growth (3.5), measured: 332 KB that morning on the older build, 451 KB after, with the `asks` map for
  53 sessions and a verdict on every item; `store.json` 768 KB.
- `herdr-app check` passed for the three installed mods (it passed from the repo at every commit).

Not seen live: anything by eye (the `unconfirmed (N)` fold, the candidate's row and dialog, a lapsed row's "not
confirmed", the settings row of Section 13); a new extraction's candidate in any
session but the lead's own (the lapses first seen were migrated ones; there one was seen made, named by the note and
lapsed at its turn's end, and a second confirmed under its handle by a declaration of its text, on turns the session's
older MCP server process did not gate); a confirm by `repeat_of`; the
setting switched to "Not recorded"; the chips after the migration; what an older build does with an unconfirmed item.

Seen live on 2026-12-08, in the lead's own resumed session only (a running session keeps the server process it started
with until `/mcp` or a resume, and a resume starts the newer one; the hooks are new at once): the MCP server's new
results, `resolve_asks` with `results` per handle (among them `already_closed` with `how: "person"` for an ask the
owner had closed with Done) and `declare_asks` with `turn_declared`, `totals`, `setting` and `below_setting`, and the
note at the next prompt naming the candidates the extractor made from the lead's prose, eight times. No other session
has been seen with them.

## 13. Below the threshold: a setting

Date: 2026-12-07, after the documents (Section 11, row 11). The owner: "I see a TON of asks that fall below the
threshold of my current setting. All that's doing is cluttering the view and those will _never_ get reviewed", and
on how to solve it, "make it a setting maybe?". An ask below `extract.threshold` is recorded and shown folded as a
suggestion (3.2). His threshold that day was `needed`, and what he saw below it were `optional` asks, nearly all of
them the older extractor's offers (191 of 199 open ones), which this work stops at the source and the migration
converts; with a threshold of `blocking`, every needed ask would land there. The setting decides whether such an ask
is recorded at all. Nothing already recorded changes.

### 13.1 The key

| | |
|---|---|
| Key | `config.json` `extract.belowThreshold`: `"fold"` (the default, today's behaviour) or `"drop"`. Exactly `"drop"` is drop; anything else, a missing key included, reads as fold |
| Python | `bin/lib/ledgr_config.py`: `below_threshold(cfg)` (the one accessor), `threshold(cfg)` (`extract.threshold` as `store.js` `thresholdOf` reads it), `below(level, threshold)`, `blocking_only(cfg)` (drop with the threshold `blocking`) |
| JavaScript | `config.js` `belowThresholdOf`, the same reading; the settings dialog's row "Asks below the threshold", directly under Threshold, writes it through `editConfig` (`settings.js`, the second builder's part of this commit). The writer, the store and the panel never read it |
| Defaults | Not among the defaults the hooks write into a new `config.json`: a missing key is fold, so a new file behaves as an old one, and a default written into every new file would stay there if the default ever changed (the `retention_days` lesson) |
| The threshold it is held against | `config.json`'s `extract.threshold` as it is now, the person's setting (`ledgr_extract.hold_threshold(cfg)`: that threshold with drop, `None` with fold), for the tool, a block and the extractor alike. Not the snapshot's, which lags a change while the writer is behind (the review of 7278ab8: a threshold lowered then held back items at the new one, and a held item is lost to the ledger). The verdicts of recorded items keep reading the snapshot's (4.2). The hooks read `config.json`'s too (13.4) |

### 13.2 With `"drop"`, nothing new below the threshold is recorded

| Producer | What is not recorded | What is still applied | Where |
|---|---|---|---|
| `declare_asks` | An accepted item below the threshold whose effect (5.2) would make a new ask (`new`, `raised_again`) or confirm an unconfirmed one (`confirmed`): not spooled, not written to the turn file. A candidate it named is left as it is and lapses (3.3.4) | An item that revises a recorded ask (`revised`: open or deferred; `reopened`: answered; `same_turn`: an item this turn already declared), whatever its level: the ask exists, its level is the agent's to state | `ledgr_mcp.py` `t_declare`, `BELOW_EFFECTS` |
| A `ledgr-asks` block at Stop | Each item below the threshold, dropped before spooling, `{"text", "reason": "below setting"}` in `res["dropped"]` (and `dropped=N` in `hook.log`); none left: `source: "skip"`, `gate: "block"` (the block still gates: no model call) | The items at or above it, and one below it that revises a recorded ask: its text (`norm_key`) is that of an ask of the session neither closed nor unconfirmed, open, deferred or answered (`revisable_keys`; a block carries no `repeat_of`, so text is the tool's revise match there). One with a candidate's text would confirm it and is dropped, as the tool holds it | `ledgr_extract.extract`, step 3 |
| The extractor | A candidate below the threshold: `drop_recorded(…, hold=)` row 2, reason `below setting`, right after the `optional` row | Candidates at or above it, as 4.2 | `ledgr_extract.drop_recorded`, `model_asks` |

The tool and a block treat the same re-raise alike (the review of 7278ab8: an ask the person answered by `[A3]`, raised
again below the threshold, reopened by `declare_asks` and closed by the answer when a block dropped it).

### 13.3 What `declare_asks` returns

Every `declare_asks` result carries `below_setting` (empty when none) and `setting: {"threshold", "below"}`, both
`config.json`'s as it is now (`setting.threshold` is the one the hold used; the result's top-level `threshold` stays
the verdicts', the snapshot's): the ordinary result, a refusal (no summary, `items` not an array, the identity check,
an internal error) and an off space's (`result()` fills both; `setting_now()` when no session was read). An item the
setting kept out:

- in `items`, in its place: `{"item", "handle": null, "level", "kind", "text", "state": "below_setting", "counted":
  false, "suggestion": false, "effect": "below_setting"}`, with `repeat_of`, `repeat_status`, `repeat_match` or
  `repeat_result` when the item named a handle (`repeats` then lists it with that effect); `handles` stays aligned
  with `items` (null there);
- in `below_setting`: `{"item", "level", "kind", "text"}`;
- never in `turn_declared`, the pointer, `pointer_counts` or `totals`;
- `do_next` begins with the fixed sentence "The user's setting keeps only <threshold> asks in ledgr: say each item
  listed in below_setting in one line of prose, and do not call it an ask." and goes on with the sentence of 5.6 it
  would otherwise be;
- the text (rendered from the JSON, 5.6) counts only what was recorded and lists the others under "Not recorded,
  below the user's setting (ledgr keeps only <threshold> asks):", one line each, `- item N level/kind: text`.

A call whose every item is below the setting spools nothing (`call` 0, `event_id` null, the turn file only marked,
4.1) and returns no pointer: `turn_declared` holds nothing of it. When an earlier call of the same turn declared a
counted item, that turn's pointer stands, as for an empty call (13.6, 2). Such a call is `ok` and not an error:
`isError` only when every item was rejected.

From `test_mcp.py` (threshold `blocking`, `drop`; a blocking and a needed item in one call; keys trimmed):

```json
{"ok": true, "turn": 2, "threshold": "blocking",
 "items": [{"item": 1, "handle": "A22", "level": "blocking", "kind": "decide", "text": "Choose the payment provider", "state": "open", "counted": true, "suggestion": false, "effect": "new"},
           {"item": 2, "handle": null, "level": "needed", "kind": "review", "text": "Review the recipe card footer", "state": "below_setting", "counted": false, "suggestion": false, "effect": "below_setting"}],
 "handles": ["A22", null],
 "below_setting": [{"item": 2, "level": "needed", "kind": "review", "text": "Review the recipe card footer"}],
 "setting": {"threshold": "blocking", "below": "drop"},
 "turn_declared": [{"handle": "A22", "level": "blocking", "state": "open", "counted": true, "text": "Choose the payment provider"}],
 "pointer": "ledgr: 1 item for you, 1 blocking", "pointer_counts": {"items": 1, "blocking": 1},
 "do_next": "The user's setting keeps only blocking asks in ledgr: say each item listed in below_setting in one line of prose, and do not call it an ask. End your reply with the pointer line; do not list these items in prose or in a ledgr-asks block.",
 "writer": "applied", "warnings": []}
```

The server's `INSTRUCTIONS` and the tool descriptions are unchanged: the result's JSON carries the rule.

### 13.4 The session is told (drop at threshold `blocking`)

| When | What is printed (model context) | Record |
|---|---|---|
| SessionStart, on, `ledgr` or `both` | The mode's wording, then `bin/lib/asks-instruction-blocking-only.txt` (32 words): "The user's ledgr setting keeps only what blocks you. Declare only blocking items. Anything else the user should do or decide, say in one line of prose and do not declare it." | `instruct_blocking_only: true` |
| A real prompt, the setting turned on since the session was last told (a running session; one from before this build) | That file, once | `instruct_blocking_only: true` |
| A real prompt that prints a mode's wording (a handoff change, off to on, a session first seen at a prompt) while on | The wording, then that file again | kept |
| A real prompt, the setting turned off since the session was told | `asks-instruction-blocking-only-off.txt` (12 words): "ledgr: the user's setting keeps needed items again. Declare them as before." | the key removed |
| SessionStart (a resume) after it turned off | The mode's wording alone; the next real prompt prints the off line | kept until then |
| `prose`; an off space; a threshold of `needed` or `optional` in a session never told | Nothing (no producer makes an ask below `needed` any more); in `prose` a mark left from before goes, unprinted | the key removed (`prose`), else untouched |

It is the mechanism of a handoff change (the record's `instruct_mode`), with its own key beside it
(`claude_hook.py` `blocking_only_told`, `start_session`): a record never told carries no key, so with the default
setting no record is written that was not written before. The hooks read the threshold from `config.json`
(`ledgr_config.blocking_only`), not from the snapshot: no read of `snapshot.json` at SessionStart. Order at a prompt:
the landing, a changed mode's wording, the blocking-only text or the off line, then the note (6).

### 13.5 What does not change

Nothing already recorded: no migration, no change to the store, the writer, `snapshot.json`, the panel's fold for
items below the threshold, `open_asks` or `resolve_asks`. A needed ask recorded before the switch stays a folded
suggestion until someone closes it. With `"fold"` every `declare_asks` result carries `below_setting: []` and
`setting`, and nothing else differs from 7108117: no item held, the same events, the same `handles`, `ok`, `isError`,
`do_next` and text; a block keeps every item and gets no `dropped` key; `drop_recorded` drops as 4.2 did; no hook
prints anything new.

### 13.6 Where the rule was silent: the plainest reading taken

1. **The kept-out row's `state`.** The rule names `handle`, `effect` and `counted`; the row's other keys keep their
   meaning, so `state` is `"below_setting"` (not a verdict: the item has none) and `suggestion` false.
2. **An all-below call after a counted call of the same turn.** "Returns no pointer" read for the call's own items:
   the turn's pointer (the earlier call's counted items) stands, as an empty call's does at 7108117, because
   `do_next`'s "Nothing this turn counts as needing the user: end your reply without a pointer line." would be false
   there. With nothing else declared in the turn there is no pointer.
3. **A block's revisions.** First read as no revise exemption for a block (7278ab8: a block item that restated or
   revised a recorded ask below the threshold was dropped). Changed after the review: a block item with the text of a
   recorded ask neither closed nor unconfirmed is kept, as the tool's revise is applied (13.2), so an answered ask
   raised again reopens either way.
4. **`same_turn` and `reopened`.** Read as revisions of a recorded ask (applied), not as new asks; a kept-out item
   never enters the turn file, so `same_turn` always names one that was recorded.
5. **The threshold.** `config.json`'s for the hold, the hooks and `setting`; the snapshot's only for the verdicts of
   recorded items (13.1). As first built (7278ab8) the hold read the snapshot's.
6. **Telling a resumed session.** The rule names the prompt for a change; SessionStart prints the blocking-only text
   when on and otherwise leaves the record, so a session resumed after the setting turned off learns it at its next
   real prompt.
7. **The defaults.** The key is not written into a new `config.json` (13.1).

### 13.7 Tests and the corpus

- `test_mcp.py` `below_setting_section` (24 checks): the accessors; `drop_recorded`; a block through `extract()` with
  drop, with fold, and at the snapshot's threshold; the server with a recording fake writer: a mixed call, an
  all-below call, one after a counted call, a confirm and a raise-again held beside a revise applied, a refusal, and
  fold. One hygiene check more holds that every `declare_asks` result of the whole suite carries both fields (266
  checks to 291).
- `test-hooks.sh`, section "blocking only" (21 checks): both texts word for word; SessionStart in `ledgr`, `both`,
  `prose`, an off space, at `needed`, and with no key (no record key written); a running session turned on, off, on;
  a handoff change while on; a switch to `prose` and back; a resume after it turned off; a session first seen at a
  prompt (264 to 285).
- The corpus (`below_threshold` in a case sets the key; `test_corpus.mjs` writes it only when given):

| Case | Green from | Expected |
|---|---|---|
| `below-setting-dropped` | 9 | Blocking and needed declared in one call at `blocking` with drop: only the blocking one recorded and counted; `below_setting` names the other; the pointer counts one; `do_next` begins with the setting's sentence |
| `below-setting-fold` | 9 | The same call with the key unset: both recorded, the needed one a suggestion, as before; `below_setting` empty, `setting` fold |
| `below-setting-candidate` | 9 | The extractor returns a candidate hinted needed and one hinted blocking: the needed one is no item and the note never names it; the blocking one is unconfirmed as before |
| `below-setting-revise` | 9 | `repeat_of` naming a recorded open blocking ask, at needed: revised under the same handle, now a suggestion; nothing in `below_setting` |
| `below-setting-confirm-held` | 9 | `repeat_of` naming a candidate, at needed: not recorded, the candidate unchanged byte for byte, lapsed at the turn's end |
| `below-setting-block` | 9 | A block with a blocking and a needed item: only the blocking one recorded |

`node tests/test_corpus.mjs --at 9`: `corpus: 38 cases at 9: 38 passing, 0 failing as expected`. The six run against
7108117's code (`--at 8`): `corpus: 38 cases at 8: 32 passing, 6 failing as expected`, each for the behaviour it names
(the fold and revise cases on the two new fields alone, their behaviour being unchanged).

### 13.8 The review of 7278ab8

An outside review of the commit found four things on the Python side, fixed in the corpus's 10:

| | Found | Fixed | Where |
|---|---|---|---|
| 1 | The note's mark was taken when `snapshot.json` was readable but behind the writer (the turn's `asks` event not applied yet): nothing named, the mark gone, the candidates lapsing unnamed | The mark carries its time and is taken only by a snapshot written at or after it; the prompt event carries `notes` and `noted`, so the store can keep a candidate nobody named from lapsing (Section 6) | `ledgr_map.mark_unconfirmed`, `mark_of`, `take_unconfirmed`; `claude_hook.note_pre`, `prompt_turn`; `ledgr_extract.note_read`, `note_text`; `ledgr_spool.prompt` |
| 2 | Under drop, a block dropped a re-raise of an answered ask the tool reopened | A block item that revises a recorded ask is kept (13.2) | `ledgr_extract.extract`, `revisable_keys` |
| 3 | The hold read the snapshot's threshold, so a threshold lowered while the writer was behind held back items at the new one, lost to the ledger | The hold reads `config.json`'s, for the tool, a block and the extractor (13.1) | `ledgr_extract.hold_threshold`, `drop_recorded`; `ledgr_mcp.setting_of`, `t_declare` |
| 4 | `resolve_asks` reported `A04` as `not_recorded` though A4 existed | A handle argument loses a number's leading zeros (`norm_handle`: `A04` is A4, `A0` stays), in `resolve_asks` and in a `declare_asks` item's `repeat_of` (`norm_repeat_of`, which also takes `[a4]` and ` a4 ` there as resolve_asks does) | `ledgr_mcp.norm_handle`, `norm_repeat_of` |

Tests: `test-hooks.sh` 16 checks more (285 to 301: the mark's shape and time, a stale snapshot keeping the mark with
and without a candidate in it, a fresh one taking it, an older build's mark, `notes` and `noted` in the prompt event in
`ledgr`, `prose`, with `instruct_reinject` false, at a local prompt, with an unreadable snapshot and with ten
candidates, and, in one process through the real entry, no `snapshot.json` read and no `ledgr_extract` import when no
note is due, one read when one is); `test_mcp.py` 8 checks more (291 to 299: `hold_threshold`, `drop_recorded`
against `rec`'s threshold, a block at a config threshold the snapshot lags in both directions, a block's revise
exemption by the recorded ask's status, the tool at a config threshold the snapshot lags in both directions,
`repeat_of` and `resolve_asks` with `A021`). Against 7278ab8's code with the new tests: 13 of the 16 hook checks and
10 of the `test_mcp.py` checks fail (in that copy the two calls 7278ab8 lacks, `hold=` and `hold_threshold`, were
mapped to its own), the rest pass. The corpus's runner gains a `config` step (`{extract}` merged into `config.json`,
the store's threshold kept, as a writer that has not re-read the file), and two cases:

| Case | Green from | Expected |
|---|---|---|
| `below-setting-block-reask` | 10 | At `blocking` with drop, a recorded needed ask answered by `[A3]`, raised again by the reply's block at needed: reopened (a suggestion, not closed); at 7278ab8, closed by the answer |
| `below-setting-threshold-lag` | 10 | At `blocking` with drop, `config.json` lowered to needed with the store's threshold unchanged: a needed item declared then is recorded (`setting` needed, the result's `threshold` blocking), a suggestion until the writer catches up; at 7278ab8, held and lost |

`node tests/test_corpus.mjs --at 10`: `corpus: 41 cases at 10: 41 passing, 0 failing as expected` (the 38, these two, and
one case of the store's part of the review). On 7278ab8's code with the new runner, `--at 9`: `corpus: 40 cases at 9:
38 passing, 2 failing as expected`.

## 14. Plain words: what an ask's text must be

Date: 2026-12-07, after 7bfba83 (Section 11, row 14). Seen live by the owner that day: an agent declared an ask whose
one-line text began with its own work-package id and a version, then a colon, and only then its reason (in the
shape of "Confirm that WP-0102 can ship: …"; the example is invented, not his ask). The panel's list shows an ask's text as one line cut to its width, so he saw an id and a colon:
"this statement is _meaningless_ to me". Its summary opened with a bold label and five ids before it said what it
wanted. Nothing in ledgr's texts told an agent to name a thing in plain words, to keep its own ids out of the lead, or
to put the request first. His word: "proceed with the change".

### 14.1 The rule's words

| Where | Words |
|---|---|
| `asks-instruction-ledgr.txt`, `asks-instruction-both.txt`: one paragraph right after the one that begins "Each item must stand on its own" | "Write the text and the summary in the user's words, not your own labels. Name each thing by what it is or does; an id of your own (a package, ticket, pull request or commit) goes after the name, in brackets, never in its place. The list shows only the start of the text, so its first fifty characters must carry the request. Begin the summary with the request itself." |
| `ledgr_mcp.py` `ITEM_SCHEMA` `text`, whole | "One line: what the user must do or decide, in plain words. Name the thing by what it is; an id of your own goes after the name, in brackets. The first 50 characters must carry the request." |
| `ITEM_SCHEMA` `summary`, at its start | "Begin with the request itself." (then "Required. The item standing on its own, …" as before) |

Unchanged: the extractor's prompt (`extract-system.txt`, 8.1), the server's `INSTRUCTIONS` and every tool description
(the result's JSON carries the nudge, 14.2), the block's example line, `asks-note-unconfirmed.txt`, the blocking-only
and off texts. The extractor's prompt is unchanged because a clause was tried in its `text` bullet (", in plain words
(an id may follow in brackets, never stand in for the name)"): one live run fell from 12 to 10 of 13, and "id" there
already means a recorded handle (in that run the model wrote "(A5 already recorded)" after a text), so the clause was
taken out rather than tuned.

### 14.2 The hints (`declare_asks` only)

Never a refusal: an item is recorded exactly as before (the same event, handles, effects, `ok` and `isError`). Each
accepted item that is recorded (not one the setting kept out, `effect: "below_setting"`, 13.3) gets its hints:
`text_hints` on its row in `items`, a list of codes, the key present only when not empty, and one note per hint in the
result's `notes`, so in the rendered text as `Note: … .` (5.6). The hints are in the result alone: not in the spooled
event, the turn file or the store. `ledgr_mcp.py` `text_hints`, `lead_id`, `ID_LIKE`, `HINT_WORDS`, `hint_note`; one
`mcp.log` line, `text_hints {N: [...]} (recorded as declared)`.

| Code, in this order | When | The note (N the item's number, H its handle) |
|---|---|---|
| `leads_with_id` | An id-like word among the text's first five words | "item N: the text opens with an id (<the word>). The list shows only the start of this line and the user may not know the id: say the thing in plain words first and put the id after it in brackets. Revise with repeat_of set to H." |
| `ends_with_colon` | The text, whitespace squashed, ends with a colon | "item N: the text ends with a colon, so its point is elsewhere. Put the request in the line itself. Revise with repeat_of set to H." |
| `summary_leads_with_label` | The summary, leading whitespace gone, begins with a bold label (`**Label:**` or `**Label**:`) or a heading (one to six `#` and a space), or has an id-like word among its first five words | "item N: the summary opens with a label or an id. Begin it with the request itself. Revise with repeat_of set to H." |

- A word is a run of non-whitespace. Before it is judged, quotes, backticks, `. , ; : ! ? * _ < >` and brackets go
  from its ends, and a possessive `'s`.
- Id-like, the whole word: capital letters, a hyphen and digits (`WP-0102`, `MS-7`, `ABC-123`); `#` and digits; `PR`
  or `MR` and digits (`PR812`, `MR#7`); 7 to 40 characters of `0-9a-f` with at least one digit and one letter a to f
  (a commit, `7bfba83`). Not id-like: lower-case letters, a hyphen and digits (`utf-8`, `sha-256`, `x-1`), a ledgr
  handle (`A7`, `Q3`), a version (`2.1.296`), a file name, an ordinary number, a word of hex letters alone
  (`deadbeef`).
- A word inside brackets that opened after the first word is an id put after a name and is not judged: "Approve the
  sign-in change (WP-0102)" gives no hint. A bracket that opens the line still leads: "[WP-0102] Approve the sign-in
  change" gives `leads_with_id`.
- The last sentence, "Revise with repeat_of set to H.", only when the handle is known; with it still pending (the
  writer behind or stalled) the note ends after its second sentence. In the JSON a note has no final period, as every
  note (the text adds it).

From `test_mcp.py` (its fake writer applying the event; keys trimmed):

```json
{"ok": true, "turn": 2,
 "items": [{"item": 1, "handle": "A1", "level": "blocking", "kind": "confirm", "text": "Confirm that RC-0102 can ship: it does more than was agreed and touches the search index", "state": "open", "counted": true, "suggestion": false, "effect": "new", "text_hints": ["leads_with_id", "summary_leads_with_label"]},
           {"item": 2, "handle": "A2", "level": "needed", "kind": "review", "text": "Review the new recipe card layout on phones:", "state": "open", "counted": true, "suggestion": false, "effect": "new", "text_hints": ["ends_with_colon"]}, "…"],
 "handles": ["A1", "A2", "A3", "A4", "A5"],
 "notes": ["item 1: the text opens with an id (RC-0102). The list shows only the start of this line and the user may not know the id: say the thing in plain words first and put the id after it in brackets. Revise with repeat_of set to A1",
           "item 1: the summary opens with a label or an id. Begin it with the request itself. Revise with repeat_of set to A1",
           "item 2: the text ends with a colon, so its point is elsewhere. Put the request in the line itself. Revise with repeat_of set to A2",
           "item 3: the summary opens with a label or an id. Begin it with the request itself. Revise with repeat_of set to A3"],
 "pointer": "ledgr: 5 items for you, 1 blocking", "writer": "applied", "warnings": []}
```

### 14.3 What is not done

- No refusal, no rewrite: ledgr records the agent's words as given. The panel's row is unchanged (one line cut to its
  width), and so are the store, the writer, `snapshot.json`, `open_asks` and `resolve_asks`.
- No hint for a `ledgr-asks` block's items or the extractor's candidates: only a tool result reaches the agent in the
  turn. The extractor's prompt is unchanged (14.1).
- The two instruction texts and the schema's `text` and `summary` descriptions say the rule, as 14.1 lists; nothing
  else was lengthened.
- Lower-case ids are not caught: letters-hyphen-digits needs capital letters, so `utf-8` and `sha-256` give no hint,
  and neither does an id of that kind written in lower case (`wp-0102`).

### 14.4 Word counts (`wc -w`)

| Text | Before | After |
|---|---|---|
| `asks-instruction-ledgr.txt` | 687 | 757 |
| `asks-instruction-both.txt` | 625 | 695 |
| `extract-system.txt` | 1,312 | 1,312 (unchanged) |
| `ITEM_SCHEMA` `text` description | 9 | 38 |
| `ITEM_SCHEMA` `summary` description | 65 | 70 |
| The server's `INSTRUCTIONS` | 443 | 443 (and the four tool descriptions unchanged) |

No check bounds the instruction's size: the installer's handoff question reads it from the two files
(`setup/ledgr_setup.py` `instruction_words`, now "a ~695 to 757-word instruction"), and `test_instruction_words`
computes its expectation from them too.

### 14.5 Tests and the corpus

- `test_mcp.py`, 299 to 313 checks: `plain_words_section` (the library: each id form and the token said, an id in
  brackets that opens the line; no hint for a plain text, an id in brackets after the name, a ledgr handle, a
  version, a file name, an ordinary number, a colon inside the line, lower-case `utf-8`, `sha-256` and `x-1`; `ends_with_colon`; the summary's labels and
  leading ids, and none for a summary that begins with the request; the server with the fake writer: five items
  recorded, `text_hints` on the three hinted, absent on the two plain, the four notes word for word and in the text;
  the request revised in plain words with `repeat_of`, no hint and no note; a pending handle's note without its last
  sentence; an item kept out by the setting with no hint) and the schema (the `text` description word for word; the
  `summary` description now begins "Begin with the request itself. Required.", where the earlier check pinned
  "Required." first). Every result's text is still `render(name, structuredContent)` (the hygiene check).
- `test-hooks.sh`, 301 to 302: both wordings carry the paragraph word for word, right after the summary's paragraph.
- The corpus, two cases (the recipe site's search package):

| Case | Green from | Expected |
|---|---|---|
| `text-opens-with-id` | 12 | A blocking confirm whose text opens with `RS-0102 2.3` and whose summary opens with a bold label of ids: recorded and counted as declared (A3, the text as given), `text_hints` `leads_with_id` and `summary_leads_with_label`, the two notes naming A3 |
| `text-id-revised-plain` | 12 | The same declaration (one hint, one note), then the request declared again in the same turn with `repeat_of` A3, in plain words with the id in brackets after the name: `same_turn` under A3, no hint, `notes` empty; one ask in the store, with the plain text and summary |

`node tests/test_corpus.mjs --at 12`: `corpus: 47 cases at 12: 47 passing, 0 failing as expected`. The two on
7bfba83's code, `--at 11`: `corpus: 47 cases at 11: 45 passing, 2 failing as expected`, each at its first declare,
`text_hints` missing.

The live layer, run once with the extractor's clause of 14.1 in place (`--live --corpus`, real Haiku calls, about
$0.005): 10 of 13, where it stood at 12 of 13 with `procedure-cleanup-step` the miss. Missed: `procedure-cleanup-step`
and `live-step-split` (one procedure returned as two asks, `count_max` 1) and `reopened-and-rewritten` (two asks where
none is expected); in `third-party-step` the model returned a text ending "(A5 already recorded)", which the drop of
4.2 caught as marked. One unsampled run (the provider sets no temperature) cannot attribute the two new misses; the
clause was taken out (14.1) and the live layer not run again, so the prompt is 7bfba83's, as last run at 12 of 13.

## 15. One ask per decision: the checklist

Date: 2026-12-07, after 9ffc8b8 (Section 11, row 15). Seen live by the owner that day, in shape: one agent declared
seven asks in a single turn (two `provide`, four `decide`, one `do`), all toward getting one release out, and he asked
the agent whether that was necessary, and whether they were not related enough to be one ask handled as a checklist.
Nothing in ledgr's texts said when several needs are one ask: the extractor's prompt has "One procedure is one ask"
(8.1), the agent's instruction had no equivalent.

### 15.1 The rule's words

| Where | Words |
|---|---|
| `asks-instruction-ledgr.txt`, `asks-instruction-both.txt`: one paragraph right after the one that begins "Write the text and the summary in the user's words" (14.1) | "One ask per decision or hand-over, not per detail. Things that belong together (facts from one place, steps of one job, choices about one change or one release) are one ask: its text says what they are for, and its summary lists them as a short numbered checklist the user can answer line by line. Keep asks separate only when they block different work or will be answered at different times." |
| The `declare_asks` description, after "… even when you write "I need"." and before "text: one line." | "One ask per decision or hand-over: put related needs into one item, with a numbered checklist in its summary." |

Unchanged: the server's `INSTRUCTIONS`, the other tool descriptions, `ITEM_SCHEMA`, the extractor's prompt.

### 15.2 The hint (`declare_asks` only)

When the turn's open declared asks after the call, `turn_declared` (5.2), number more than `MANY_ASKS` (3), the result
carries `turn_hints: ["many_asks"]` (the key present only then) and one note in `notes`, so in the rendered text as
`Note: … .` (5.6), after the items' own notes (14.2): "This turn holds N open asks. Where several belong to one
decision, one job or one release, make them one ask with a numbered checklist in its summary: revise one with
repeat_of and withdraw the others with resolve_asks." N counts every call of the turn, so two calls of two give the
hint on the second; an item the setting kept out (`below_setting`, 13.3) is never in `turn_declared`, nor is a closed
or withdrawn ask; an ask below the threshold that was recorded (a suggestion, with `fold`) is open and counts. A turn
of one to three asks gets nothing. Any `declare_asks` call reads the turn, an empty one too. `ledgr_mcp.py`
`MANY_ASKS`, `MANY_ASKS_NOTE`; one `mcp.log` line, `turn_hints many_asks (N open asks this turn)`.

From `test_mcp.py` (four asks in one call, its fake writer applying the event; keys trimmed):

```json
{"ok": true, "turn": 2, "handles": ["A1", "A2", "A3", "A4"],
 "turn_declared": [{"handle": "A1", "level": "needed", "state": "open", "counted": true, "text": "Send the payment provider's live key for the spring menu launch"}, "…"],
 "turn_hints": ["many_asks"],
 "notes": ["This turn holds 4 open asks. Where several belong to one decision, one job or one release, make them one ask with a numbered checklist in its summary: revise one with repeat_of and withdraw the others with resolve_asks"],
 "pointer": "ledgr: 4 items for you", "writer": "applied", "warnings": []}
```

### 15.3 What is not done

- No refusal: every item is recorded as declared (the same events, handles, `ok` and `isError`); the hint is in the
  result alone, not in the spooled event, the turn file or the store.
- No merging by ledgr itself: the agent revises and withdraws, as the note says, or leaves the asks as they are.
  The panel, the store and the writer are unchanged.
- The summary's limit stays 1,000 characters (`ledgr_asks.py` `MAX_SUMMARY`, `store.js` `LIMITS.summary`, cut and
  never refused), so a long checklist must be terse, or split where its parts block different work or will be
  answered at different times.
- No such rule or hint for the extractor's candidates or a block's items; the extractor's prompt keeps its own
  "One procedure is one ask".

### 15.4 Counts

| Text | Before | After |
|---|---|---|
| `asks-instruction-ledgr.txt` (`wc -w`) | 757 | 828 |
| `asks-instruction-both.txt` (`wc -w`) | 695 | 766 |
| The `declare_asks` description (characters) | 1,268 | 1,378 |
| The server's `INSTRUCTIONS` (words) | 443 | 443 |

`test_mcp.py` held the description under 1,300 characters; that check now holds it under 2,048, and a new one holds
the sentence in place. The installer's handoff question reads the instruction's size from the files (14.4).

### 15.5 Tests and the corpus

- `test_mcp.py`, 313 to 322 checks: `many_asks_section` (`MANY_ASKS` and the note's words; four asks in one call
  recorded with the hint and the note, the text `render(name, structuredContent)`; three asks in a turn, nothing; two
  calls of two, nothing on the first and the hint on the second; one of four resolved, then an empty call, nothing;
  three blocking and a needed one kept out by the setting, nothing) and the description's sentence and length. Three
  earlier checks now expect the note: the eight-item call of `results_section`, and the five-item call of
  `plain_words_section` and its revision (which now asks only that no item's note is there).
- `test-hooks.sh`, 302 to 303: both wordings carry the paragraph word for word, right after the plain-words one (whose
  check now ends at its own paragraph).
- The corpus, two cases (the recipe site's spring menu launch):

| Case | Green from | Expected |
|---|---|---|
| `many-asks-hint` | 13 | Four related needs (a live key, a support address, a launch date, the banner text) declared as four asks in one call: all four recorded and counted as declared (A3 to A6), `turn_hints` `many_asks`, the one note |
| `many-asks-one-checklist` | 13 | The same four, the hint; then three withdrawn with `resolve_asks` and the first revised with `repeat_of` into one ask whose summary is a numbered checklist: `same_turn` under A3, no hint, `notes` empty, the pointer one item; the store holds A3 open and counted with the checklist, A4 to A6 closed by the agent |

`node tests/test_corpus.mjs --at 13`: `corpus: 49 cases at 13: 49 passing, 0 failing as expected`. The two on 9ffc8b8's
code, `--at 12`: `corpus: 49 cases at 12: 47 passing, 2 failing as expected`, each at its first declare, `turn_hints`
missing. No live run: the extractor's prompt is unchanged.

## 16. An option can say what it leads to

Date: 2026-12-08, chartr B-01 P-0001 (Section 11, row 16). The proposal in `docs/design/Asks-UX.md` (5, item 1)
draws a decision's options as cards whose second line says what choosing each leads to. An option was a label and
nothing more, so that line had no source, and the agent's summary carried it instead ("if you approve …, if you
hold …"). Now a declared option can carry its consequence. Nothing draws it yet: the dialog's cards are a later
package of the same body of work.

### 16.1 The shape

| Where | Shape |
|---|---|
| `declare_asks` input | An entry of `options` is a string (its label), as before, or `{"label": "…", "leads_to": "…"}`. `recommended` names a label. |
| The event's ask, the turn file's entry, the Stop's re-emit | `options` is the list of labels (strings), and `leads_to` sits beside it: as long as `options`, `""` where an option has none, the key left out when no option has one. |
| The store's item | `options` and `recommended` as before, and `leadsTo` right after `recommended`, the same list; the key left out when none. |
| `snapshot.json`, `ledgr_extract.snapshot_copy`, `open_asks` | No consequences, as no summary. `open_asks` lists the labels, as before. |

The schema (`ledgr_mcp.py` `ITEM_SCHEMA`): `options` is `{"type": "array", "maxItems": 8, "items": {"anyOf":
[{"type": "string"}, {"type": "object", "properties": {"label", "leads_to"}, "required": ["label"],
"additionalProperties": false}]}}`, and `leads_to` has no `maxLength`, for the summary's reason: a client that checks
the schema must not refuse a long one that ledgr cuts. The rule is in the field's description, whole: "Only when there
is a choice. Each option is its label, or {label, leads_to} with one line on what choosing it leads to, so the summary
need not say it." (it was "Only when there is a choice."). `recommended`'s description is now "The label of the option
you recommend, if any." (it was "The option you recommend, if any.").

Unchanged: the server's `INSTRUCTIONS` (443 words), the `declare_asks` description (1,378 characters), the two
instruction files, the block's grammar and example, and the extractor's prompt and output schema (its options are
strings). The `declare_asks` input schema grows from 1,703 to 2,110 characters of JSON.

From `test_mcp.py` (the event's ask, no writer; keys trimmed), for a declaration whose options were
`[{"label": "Sunday morning", "leads_to": "Readers plan the week's shopping before Monday."}, {"label": "Friday
evening", "leads_to": "Weekend cooks get it first."}, "Hold the email", 12, {"leads_to": "no label"}, {"label":
"Monday", "leads_to": <119 x's and a 17-character tail>}]`:

```json
{"text": "Choose the day the weekly meal plan email goes out", "kind": "decide", "level": "blocking",
 "options": ["Sunday morning", "Friday evening", "Hold the email", "Monday"], "recommended": "Sunday morning",
 "blocking": true, "quote": null, "origin": "tool", "summary": "Pick the send day of the weekly meal plan email.",
 "leads_to": ["Readers plan the week's shopping before Monday.", "Weekend cooks get it first.", "", "xxx…x (119)"],
 "quote_verified": null}
```

and the result's `notes`: `["item 1: option 4 is neither a string nor an object, dropped", "item 1: option 5 has no
label, dropped", "item 1: option 6's leads_to cut at 120 characters"]`.

### 16.2 Limits, and a malformed option

- One line each: a consequence is squashed (every run of whitespace one space, the ends trimmed) and cut at 120
  characters, counted as code points on both sides, the cut's trailing space trimmed (`ledgr_asks.py`
  `MAX_LEADS_TO`, `config.js` `LIMITS.leadsTo`). It is never refused for length. A label is squashed and not cut, as
  before. At most 8 options are kept (the first 8 that are not dropped), as before.
- Never a refusal: a malformed option is dropped, the item and the call stand, and the result says so in one note
  each (M is the option's place as sent):

| When | The note |
|---|---|
| The entry is neither a string nor an object (a number, null, a list) | "item N: option M is neither a string nor an object, dropped" |
| A blank string, or an object whose `label` is missing, blank or not a string | "item N: option M has no label, dropped" |
| `leads_to` is cut | "item N: option M's leads_to cut at 120 characters" |
| `leads_to` is there and not a string (the option is kept, with none) | "item N: option M's leads_to is not a string, left out" |

- An item whose every option is malformed is recorded with no options. A blank string label was dropped silently
  before; it now gets the "has no label" note too (the event is as before).
- With labels alone the event and the store item are what they were. Tested: `validate(…, leads=True)` gives
  exactly `validate(…)` (the old reading, kept as the path without `leads`) for them, with no `leads_to` key; the
  event's ask has exactly the keys it had; the store item has no `leadsTo` key, and labels whose consequences are
  all empty leave the item byte for byte as labels alone do; every earlier corpus case passes unchanged. Read from
  the code, not compared against 2a100e5's output: `optionsOf` keeps the labels' old filter (strings, the first 8),
  so the item's other fields are the old ones.
- `ledgr_asks.py` `options_of(raw, leads)` reads options for every producer: without `leads` (a block, the extractor)
  strings alone, objects dropped silently, as before; with `leads` (`declare_asks` and the Stop's re-emit of its
  entries) the two forms and the notes above (`validate(…, leads=True, notes=[…])`).

### 16.3 It follows `options`

In the store (`store.js` `optionsOf`, and `take` in `on_asks`):

- A declared event (a `declare_asks` call, its Stop re-emit, a block) whose ask has an `options` list replaces the
  item's options, recommendation and consequences together: the event's consequences, or none when its options have
  none (the key goes). An empty `options` list replaces all three with none.
- An event whose ask has no `options` key keeps all three.
- Each label is paired with its consequence before the labels' own filter (strings, the first 8), so the labels are
  the same with or without `leads_to`, and an option that is not a string takes its consequence with it.
- Where the declaration lands: a new item, a confirmed candidate, the same item (the same turn and text), and an
  open or deferred ask it revises take the event's. An answered ask asked again reopens as it was, its options and
  consequences unchanged. A closed ask raised again is a new item with the event's.
- A model event sets none: a guess's candidate has no `leadsTo`, and a guess changes no recorded ask (R1).
- A parked question never has one (`on_capture`, as the summary).
- `snapshot()` leaves it out, and so does `ledgr_extract.snapshot_copy` (a cold file's items, read as `snapshot()`
  writes them). The archive, cold files, a thaw, a merge and a restore carry the item whole.

At the Stop (`ledgr_extract.tool_asks`): each label of a turn file's entry goes back as `{label, leads_to}` and is
read with `leads` on, so the re-emit carries `leads_to` exactly when the declaration did. Without this the store's
rule would take an ask's consequences away at every turn's end, since the re-emit carries the labels. A turn file's
entry with no `options` list takes its labels from `snapshot.json`, which has no consequences, and would re-emit
labels alone; every server since `options` existed writes the list, so no entry lacks it, and that path is not
changed.

### 16.4 What an older build does with it (read from 2a100e5's code, not run)

- `store.js` `on_asks` builds an item's fields by name (text, kind, level, options, recommended, blocking, summary)
  and never reads `leads_to`: under an older writer a newer server's event records labels alone.
- An item a newer build gave `leadsTo` keeps it under an older build: nothing there deletes a key it does not know,
  and its `Object.assign` of the declaration's fields leaves it. So after a rollback, a declaration that changes the
  item's options leaves the old consequences beside the new labels, possibly as many of them. The newer build puts
  it right at the next declaration of that ask with options. A reader that draws consequences (the later package)
  should use `leadsTo` only when its length is the length of `options`; even that does not prove they belong
  together.
- An older `snapshot()` deletes the draft, the pins and the summary only, so it writes `leadsTo` into
  `snapshot.json`, and an older `snapshot_copy` keeps it too; nothing that reads the snapshot reads that key.
- An older server's schema says options are strings, and its `validate` keeps strings alone: an object option
  reaching it is dropped without a word, and a `recommended` naming its label is dropped with the note "recommended
  is not one of its options, dropped". An older `tool_asks` copies `options` and `recommended` alone.
- Nothing else in 2a100e5 reads `leads_to` or `leadsTo` (a search of the mod finds neither word). `store.json` stays
  `v: 1`: an item carries one key more, which every build reads and keeps.

### 16.5 What is not done

- Nothing is drawn: the panel and the dialog show the labels as before.
- The block grammar and the extractor read labels alone; a block's JSON object options are dropped as before.
- `open_asks` lists an ask's labels, not their consequences (the snapshot carries none).
- No new words in the instruction files or the server's `INSTRUCTIONS`, and no nudge for a summary that still
  carries "if you approve …": the options field's description carries the rule.

### 16.6 Tests and the corpus

- `test_mcp.py`, 322 to 342 checks: `leads_to_section` (`MAX_LEADS_TO`; `options_of` with `leads`: labels squashed,
  `""` where an option has none, a consequence squashed to one line, labels alone giving `None`, each malformed form
  dropped and said by its place, a consequence over 120 cut and said, one exactly 120 kept, the first 8 kept;
  without `leads`, strings alone; `validate` for a block with object options (no `leads_to`) and for the tool;
  labels alone, `validate` with `leads` on equal to it with `leads` off; the schema and both descriptions word for
  word; the server: object options recorded with three notes, the event's labels and consequences, a labels-only
  item in the same call with exactly today's keys, the turn file equal to the event, the Stop's `tool_asks` carrying
  `leads_to` through and an older server's entry settling with labels alone, `snapshot_copy` leaving `leadsTo` out;
  every option malformed: recorded with no options and a note each).
- `test_store.mjs` (`bash tests/test-store.sh`), 2,326 to 2,375 checks, "an option's consequence": `optionsOf`
  (no list, labels alone, all empty, paired before the filter, one line, not a string, not a list, the cut in code
  points, the first 8); on a new item beside the options; labels with every consequence empty byte for byte as
  labels alone; the Stop's re-emit with them and without options; a revise, the same turn's second call with labels
  alone, an item gaining them, an empty list; a guess (none on its candidate, the recorded ask byte for byte); a
  confirmed candidate; an answered ask reopened as it was; a closed one raised again; the snapshot, a round trip
  through `store.json`, a parked question.
- `test_corpus.mjs`: a ledger row now also derives `options`, `recommended` (the item's labels, `[]` and `null`
  when none) and `leads_to` (its `leadsTo`, `null` when none), read from the raw item the same at every commit.
- The corpus, two cases (the recipe site's meal plan email and photo style):

| Case | Green from | Expected |
|---|---|---|
| `option-leads-to` | 14 | A blocking decision with two options as `{label, leads_to}` and one plain label, `recommended` a label: recorded as declared (A3) with no note; the ledger, before and after the Stop, holds the three labels, the recommendation and the consequences, `""` for the plain one |
| `option-leads-to-revised` | 14 | An open ask with plain labels (A3) revised with `repeat_of` and options as objects, one neither a string nor an object and one with no label: `revised`, the two notes, the new labels and consequences after the Stop; a later revise with plain labels: `revised`, no note, and the consequences gone |

`node tests/test_corpus.mjs --at 14`: `corpus: 51 cases at 14: 51 passing, 0 failing as expected`. On 2a100e5's code
with this runner and the two cases, `--at 13`: `corpus: 51 cases at 13: 49 passing, 2 failing as expected`, each at
its first declare: the old server drops the object options without a word, so its `notes` say only that the
recommendation is not among the options, and the ledger's options lose the objects. No live run: the extractor's
prompt is unchanged.

`test_no_keystrokes.py` stays at 1,200 checks; `herdr-app check "$PWD/mods/ledgr"` passes, with the same scheduler
warning it prints on 2a100e5.

## 17. A checklist as separate lines

Date: 2026-12-08, chartr B-01 P-0002 (Section 11, row 17). Section 15 made several related needs one ask with
"a short numbered checklist" in its summary. The proposal in `docs/design/Asks-UX.md` (5, item 2) draws a
checklist ask as a row and a field per line, and a numbered list inside free markdown can only be parsed, which is a
guess. Now a declared ask can carry its lines as a list of their own. Nothing draws them yet: the dialog is a later
package of the same body of work.

### 17.1 The shape

| Where | Shape |
|---|---|
| `declare_asks` input | `checklist`, an optional list of strings on an item: one short line per need, in order, unnumbered. |
| The event's ask, the turn file's entry, the Stop's re-emit | `checklist`, the lines as kept (17.2); `[]` when the declaration sent an empty list; the key left out when it sent none, or one the rules dropped. |
| The store's item | `checklist`, the lines; the key left out when none. |
| `snapshot.json`, `ledgr_extract.snapshot_copy`, `open_asks` | No checklist, as no summary. |
| The result's row for the item | `checklist`, the number of lines the declaration carried (`0` for an empty list), only when it carried the key; rendered " [checklist: N lines]" or " [checklist: none]" after the row. |

`summary` stays required and still stands on its own: it says what the lines are for and what the agent does with
the answers; it need not repeat the lines.

The schema (`ledgr_mcp.py` `ITEM_SCHEMA`): `checklist` is `{"type": "array", "items": {"type": "string"}}`, not
required, with no `minItems`, `maxItems` or `maxLength`, for the summary's reason: a client that checks the schema
must not refuse what ledgr drops or cuts with a note. Its description, whole: "Only when the ask holds several
related needs: one short line per need, in order, unnumbered (2 to 8, each cut at 160 characters). The summary says
what they are for and need not repeat them. An empty list removes the item's checklist."

From `test_mcp.py` (the event's asks, no writer; keys trimmed), for a call whose first item's checklist held four
lines, the first with spaces and a line break around it, and whose second item's held one line:

```json
{"text": "Send what the spring menu launch still needs", "kind": "provide", "level": "needed", "options": [],
 "recommended": null, "blocking": false, "quote": null, "origin": "tool",
 "summary": "Answer each line; the launch waits on all four.",
 "checklist": ["The payment provider's live key", "The address launch emails reply to",
               "The launch date (ready from next Monday)", "A yes on the staging banner, or your words"],
 "quote_verified": null}
{"text": "Choose the spring menu's launch date", "kind": "decide", "level": "needed", "options": [],
 "recommended": null, "blocking": false, "quote": null, "origin": "tool", "summary": "Pick the day it goes live.",
 "quote_verified": null}
```

and the result's `notes`: `["item 2: checklist dropped: a single line is the ask itself"]`, the rows' `checklist` 4
and none.

### 17.2 Limits, and a malformed checklist

- Each line is squashed (every run of whitespace one space, the ends trimmed) and cut at 160 characters, counted as
  code points on both sides, the cut's trailing space trimmed (`ledgr_asks.py` `MAX_CHECKLIST_LINE`, `config.js`
  `LIMITS.checklistLine`). At least 2 and at most 8 lines are kept (`MIN_CHECKLIST`, `MAX_CHECKLIST`,
  `LIMITS.checklist`): the first 8 that are not dropped.
- Never a refusal: the item and the call stand, and the result says what was dropped or cut in one note each (M is
  the line's place as sent):

| When | The note |
|---|---|
| A line is neither a string nor an object (Section 22) | "item N: checklist line M is neither a string nor an object, dropped" |
| A line is blank | "item N: checklist line M is blank, dropped" |
| A line is cut | "item N: checklist line M cut at 160 characters" |
| More than 8 lines are left | "item N: checklist cut to its first 8 lines" |
| One line is left: it is the ask itself | "item N: checklist dropped: a single line is the ask itself" (the item recorded with none) |
| No line is left of a list that had entries | "item N: checklist dropped: no line has text" (the item recorded with none) |
| `checklist` is not a list (a string, an object) | "item N: checklist is not a list, left out" |

- An empty list, as sent, is kept as `[]`, with no note: it takes the item's checklist away (17.4). `null` is no
  checklist.
- `ledgr_asks.py` `checklist_of(raw)` reads it, for `declare_asks` and the Stop's re-emit of its entries alone
  (`validate(…, checklist=True)`). Without the keyword, a block and the extractor, the key is never read: a block
  keeps a numbered list in its summary (the instruction says so), and the extractor's prompt and schema are
  unchanged.
- Tested: an item without a checklist gives exactly what it gave before (`validate` with `checklist` on equals it
  with it off, no key), and the event's ask has exactly the keys it had.

### 17.3 The answer

The answer to a checklist ask is one answer, as today: one string whose lines are `1. <answer>`, `2. <answer>`, …
for the lines answered, in the checklist's numbering (a line not answered is left out), then any other words. For a
four-line checklist whose lines 1, 2 and 4 are answered:

```
1. In the shared vault, named live
2. hello@recipes.example
4. Yes
The date: I will tell you tomorrow.
```

Nothing changes on its way: it is the ask's one draft (`act` `draft`, cut at `LIMITS.answer`, 4,000); the answer
sheet writes its first line after `A3: ` and indents the others two spaces (`confluence.js` `answerLines`); the
landing parser joins the indented lines back with line breaks (`ledgr_landing.py`), so `answers["A3"]` is the string
above; the agent reads it in the sheet and knows the lines from its own declaration. `test_store.mjs` holds the
draft and the sheet's lines; `test_mcp.py` holds the landing of such a sheet. A line numbered past the checklist, or
a line typed with no number, is not refused: the answer is text.

### 17.4 It follows the agent's declarations

In the store (`store.js` `checklistOf`, and `take` in `on_asks`):

- A declared event (a `declare_asks` call, its Stop re-emit, a block) whose ask has a `checklist` of at least 2
  lines replaces the item's (the store cleans the lines again: it trusts no producer).
- One whose ask has an empty list takes it away (the key goes).
- One whose ask has no `checklist` key, a value that is not a list, or a list with fewer than 2 lines with text (a
  single line, which the server drops before it gets here), keeps it. So a `declare_asks` revise that leaves `checklist` out keeps the lines, unlike `options`,
  which the tool always sends.
- Where the declaration lands: a new item, a confirmed candidate, the same item (the same turn and text), and an
  open or deferred ask it revises take the event's. An answered ask asked again reopens as it was, its checklist
  unchanged. A closed ask raised again is a new item with the event's.
- A model event sets none: a guess's candidate has no checklist, and a guess changes no recorded ask (R1).
- A parked question never has one (`on_capture`, as the summary).
- `snapshot()` leaves it out, and so does `ledgr_extract.snapshot_copy`. The archive, cold files, a thaw, a merge and
  a restore carry the item whole.

At the Stop (`ledgr_extract.tool_asks`): an entry's `checklist` goes back as it is and is read again with
`checklist=True`, so the re-emit carries the key exactly when the declaration did, `[]` included. An entry without
one (no checklist declared, or an older server's) re-emits none, and the writer keeps the item's own. In a turn of
two calls, the turn file's entry is the last call's (`merge_entries` replaces it whole), so the Stop re-emits what
that call carried, and the item keeps what an earlier call of the turn gave it when the last call carried none.

### 17.5 What an older build does with it (read from 0cf4fb6's code, not run)

- `store.js` `on_asks` builds an item's fields by name and never reads `checklist`: under an older writer a newer
  server's event records no checklist.
- An item a newer build gave `checklist` keeps it under an older build: nothing there deletes a key it does not know,
  and its `Object.assign` of the declaration's fields leaves it. After a rollback, a declaration that would have
  replaced or removed the lines leaves the old ones; the newer build puts it right at the next declaration of that
  ask that carries a checklist.
- An older `snapshot()` deletes the draft, the pins, the summary and `leadsTo` only, so it writes `checklist` into
  `snapshot.json`, and an older `snapshot_copy` keeps it too; nothing that reads the snapshot reads that key.
- An older server's schema has no `checklist` (and says `additionalProperties: false`), so an agent shown it sends
  none; one sent anyway is never read (the server checks no schema, and its `validate` reads known keys alone). An
  older `tool_asks` copies the fields it names (text, level, kind, quote, summary, repeat_of, the options, the
  recommendation and their consequences) and no checklist.
- No reading copy reads `checklist`, this build's included (17.6): the panel and the dialog show the summary.
- `store.json` stays `v: 1`: an item carries one key more, which every build reads and keeps.

### 17.6 What is not done

- Nothing is drawn: the panel and the dialog show the text and the summary as before. Since the summary need not
  repeat the lines, an agent that follows the new instruction may declare lines the person cannot see until the
  dialog's package draws them; the lead decides whether the two are installed together.
- No new field holds a half-filled checklist's answers: the answer is the ask's one draft (17.3).
- The block grammar and the extractor are unchanged; a block keeps a numbered list in its summary.
- No hint for a summary that still carries a numbered list beside a `checklist`, or for a numbered list in a summary
  with no `checklist`.
- `open_asks` lists no checklist (the snapshot carries none).
- `RECIPE.md` (:165) and `docs/build-notes/BUILD-NOTES-hooks.md` (:1058) still describe Section 15's "numbered
  checklist in the summary"; they are outside this package.

### 17.7 The words

| Where | Before | After |
|---|---|---|
| `asks-instruction-ledgr.txt`, `asks-instruction-both.txt`, the checklist paragraph (15.1) | "… its text says what they are for, and its summary lists them as a short numbered checklist the user can answer line by line. …" | "… its text says what they are for, and its checklist holds them, one short line each (in a block: a numbered list in the summary). …" |
| The `declare_asks` description (15.1) | "One ask per decision or hand-over: put related needs into one item, with a numbered checklist in its summary." | "One ask per decision or hand-over: put related needs into one item, one line each in its checklist." |
| `MANY_ASKS_NOTE` (15.2) | "… make them one ask with a numbered checklist in its summary: revise one …" | "… make them one ask with one line each in its checklist: revise one …" |

| Text | Before | After |
|---|---|---|
| `asks-instruction-ledgr.txt` (`wc -w`) | 828 | 829 |
| `asks-instruction-both.txt` (`wc -w`) | 766 | 767 |
| The `declare_asks` description (characters) | 1,378 | 1,368 |
| The `declare_asks` input schema (characters of JSON) | 2,110 | 2,425 |
| The server's `INSTRUCTIONS` (words) | 443 | 443 |

### 17.8 Tests and the corpus

- `test_mcp.py`, 342 to 363 checks: `checklist_section` (the three limits; `checklist_of`: none, an empty list, not
  a list, lines squashed, a line not a string or blank dropped and said, a single line dropped and said, no line
  left, the cut at 160 in code points, exactly 160 kept, the first 8; `validate` without `checklist` for a block and
  the extractor, with it for the tool, an item without one equal either way; the schema word for word; the server:
  four items, one with four lines, one with a single line, one with none, one with an empty list, recorded with the
  one note (and the turn's `many_asks` note), the rows' `checklist` and the rendered tails, the event's asks, the
  turn file equal to the event, `tool_asks` carrying it through and `[]` too, an older entry settling with none,
  `snapshot_copy` leaving it out; a checklist's answer landing whole through `ledgr_landing`). Two earlier checks
  now hold the new words: the `many_asks` note (`NOTE4`) and the `declare_asks` description's sentence (and that
  "numbered checklist" is gone from it).
- `test-hooks.sh`, 303 checks as before: the check of the checklist paragraph now holds the new words, word for word,
  between the plain-words paragraph and the next one.
- `test_store.mjs` (`bash tests/test-store.sh`), 2,375 to 2,417 checks, "a checklist as separate lines":
  `checklistOf` (no key, not a list, an empty list, lines squashed and filtered, a single line, no line left, the
  cut in code points, the first 8); on a new item; a single line byte for byte as none; the Stop's re-emit with it
  and without; a revise with lines, a revise without, an item gaining one, an empty list; a guess (none on its
  candidate, the recorded ask byte for byte); a confirmed candidate; a checklist's answer as the draft and as the
  sheet's lines; an answered ask reopened as it was; a closed one raised again; the snapshot, a round trip through
  `store.json`, a parked question.
- `test_corpus.mjs`: a ledger row now also derives `checklist` (the item's, `null` when none).
- The corpus, two new cases (the recipe site's spring menu launch), and the two of Section 15 changed in one string,
  the `many_asks` note's new words (green from 13 as before):

| Case | Green from | Expected |
|---|---|---|
| `checklist-lines` | 15 | Four related needs declared as one ask (A3) with a four-line checklist, one line spread over two: `new`, the row's `checklist` 4, the lines squashed in the ledger before and after the Stop; a second item with a one-line checklist (A4): recorded with none, the one note |
| `checklist-revised` | 15 | A3 with three lines through a Stop; the next turn's revise without a checklist (`revised`, the new summary, the lines kept), then a second call with four (`same_turn`, row 4), the four after the Stop; a later revise with an empty list (`revised`, row 0): no checklist after the Stop |

`node tests/test_corpus.mjs`: `corpus: 53 cases at 15: 53 passing, 0 failing as expected`. On main's mod code (0cf4fb6;
32d8064 changes nothing under `mods/`) with this runner and the two new cases, `--at 14`: `corpus: 53 cases at 14:
51 passing, 2 failing as expected`, each at its first declare (the row has no `checklist`) and at every ledger check
(the item has none). The two changed Section 15 cases fail there on the note's words alone (`declare_asks.notes[0]`),
which is what changed. No live run: the extractor's prompt is unchanged.

`test_no_keystrokes.py` stays at 1,200 checks; `herdr-app check "$PWD/mods/ledgr"` passes, with the same scheduler
warning.

## 18. The agent keeps its own list: the list-back

Date: 2026-12-10 (Section 11, row 18). The owner asked how a superseded ask leaves the list. It did not: nothing
showed the agent its own open asks. A tool result gave their count (`totals`), `open_asks` listed them only when
called, and after a compaction the agent might not remember having asked. So an ask the agent's later work made moot
stayed until the person closed it. His choice, asked through ledgr: "The list-back now, the hand-back behind a
setting" (Section 19 is the hand-back). The list-back hands the agent its open asks at the moments it can act on
them, with one rule: withdraw what you no longer need. No model call anywhere in it. This section is the contract
the build followed; 18.8 says what was built.

### 18.1 Which asks

"Still open" is: the session's agent asks whose verdict (`ledgr_extract.verdict`) is state `open`, so counted, the
ones on the person's list, and made in an earlier turn (`createdTurn` below the current turn; `createdTurn` never
moves, `anchor.turn` does). Not candidates, suggestions below the threshold, deferred, answered or rejoining asks:
the first are named by their own note, and the person put the rest aside or is already acting on them. Oldest first
(`createdTurn`, then the handle's number), at most `STILL_OPEN_MAX` (8), the count of the rest beside them; each
text squashed and cut at `STILL_OPEN_TEXT` (100) characters.

### 18.2 In the tool results

`declare_asks` and `resolve_asks`. `open_asks` stays as it is: it lists every open ask already, with `created_turn`,
and its `notes` and `warnings` are pinned empty.

| Key | Value |
|---|---|
| `still_open` | `[{handle, level, asked_turn, turns_ago, text}]`: 18.1's rows, from the read the call already makes after its wait (`sa["rows"]`), less the handles this call resolved (every entry of `results` that is `resolved`) and less every handle in `turn_declared` or in this call's `items` (an earlier ask revised this turn is in `turn_declared`, not here). `[]` when none, and when the session's cold file could not be read (the rows are incomplete then). |
| `still_open_more` | The number of rows past the first 8. |
| `still_open_rule` | Only when `still_open` is not empty: the sentence below. The JSON carries the rule, since the model has been seen to receive `structuredContent` alone. |

`STILL_OPEN_RULE`: "Asks you made in earlier turns that the user has not answered. If the work since means you no
longer need one's answer, withdraw it with resolve_asks and say why in note. Leave the rest: never withdraw an ask
because it is old."

The text (`render_declare`, `render_resolve`): a heading "Still open from earlier turns:", one line per row
("A12 (needed, turn 9): Choose the cutover night for the spring menu"), "and N more: open_asks lists them", then the
rule; in `declare_asks` before `do_next` and the pointer, which stays the last line. `totals`, `notes`, `do_next`
and `turn_declared` are unchanged (tests hold them exactly).

Lag: a handle this call resolved is subtracted by name, because the snapshot may still show it open while the writer
is behind. An ask the person closed a moment ago can still be listed while the snapshot is behind; the agent's
`resolve_asks` on it answers `already_closed`, which costs nothing.

### 18.3 At a prompt

A second note, after the candidates' one when both are due (`claude_hook.py` `note_pre`, `prompt_turn`; one read of
`snapshot.json` serves both). Its text is `bin/lib/asks-note-open.txt`, `{items}` filled with a line per row,
"- A12 (needed, turn 9): <text>", then "- and N more: open_asks lists them":

    ledgr: asks you made earlier in this session that the user has not answered:
    {items}
    If the user's message answers or drops one, call resolve_asks with its handle before declaring anything new. If the work since means you no longer need one's answer, withdraw it the same way and say why in note. Leave the rest, and do not mention this note.

Due at a real prompt (not local, the space on, the mode not `prose`, the switch of 18.6 on) when the list has not
been shown for `LISTBACK_EVERY` (5) turns: the prompt's turn, less the later of (a) `listback_turn` in the session
record, the turn of the hooks' own last showing, and (b) the newest turn in which the session called a ledgr tool,
read from the file names in `mcp/<safe sid>/` (a call's result carried the list), is 5 or more. Only then is the
snapshot read, when the candidates' note did not already read it. Rows found: printed, and `listback_turn` set to
the prompt's turn. None found: nothing printed and `listback_turn` set all the same, so a session with no open ask
reads the snapshot once in five turns. `snapshot.json` missing or unreadable: nothing printed, nothing set. A prompt
at which no note is due imports nothing it did not import before (`test-hooks.sh` holds that for `ledgr_extract`).
`noted` and `notes` on the prompt event stay the candidates' alone.

So while an ask is open the list is in the agent's recent context within any five turns, for about fifty tokens a
turn at the cap, and a compaction is covered by 18.4.

### 18.4 At a session start

SessionStart with `source` `compact` or `resume` (the two that continue a session that may hold asks; `startup`,
`clear` and `fork` begin a session with none), after the instruction and the blocking-only text: the same rows from
`snapshot.json`, under the same switch and never in `prose` or an off space, printed with the same text file, and
`listback_turn` set. No row, or no readable snapshot: nothing more printed than today.

### 18.5 The rule in the standing texts

- Both instruction files, after "call resolve_asks with those handles before declaring anything new.": "Do the same,
  with a note saying why, for an ask your own work has since made moot: you no longer need its answer. Never
  withdraw one because it is old."
- The server's `INSTRUCTIONS` gains the same rule in its own words (inside 4,096 characters), and the `resolve_asks`
  description's "Never close an ask the user has not addressed" becomes "Never close an ask the user has not
  addressed, unless your own work since means you no longer need its answer: then withdraw it and say why in note"
  (inside 700 characters; the test that pins the description changes with it).
- Nothing new in the store: a withdrawal is a `resolve_asks` as before (`resolvedBy: "agent"`, the note in
  `resolvedNote`, "closed by the agent at turn N" under CLOSED, Reopen the person's way back).

### 18.6 The switch

`config.json` `asks.listBack`: on unless it is exactly `false` (`ledgr_config.list_back(cfg)`); not written into a
new `config.json`; no settings row. Off: no `still_open` key of any name in a result, no note, nothing more at a
session start. The sentence in the standing texts stays.

### 18.7 Tests

- `test_mcp.py`: the three keys on both tools; an ask of this turn, one revised this turn and one this call resolved
  are not listed, with the writer applied and with it behind; the cap and `still_open_more`; the cut; the order;
  candidates, suggestions, deferred and answered asks left out; an unreadable cold file; the switch off; the
  rendered text, with the pointer still last; the description's and the instructions' pins.
- `test-hooks.sh`: the note at a prompt (due; not due inside five turns; not due after a tool call's turn file; both
  notes due; no open ask; an unreadable snapshot; `prose`; an off space; the switch off; a local prompt), the
  session start (`compact`, `resume`, `startup`), and that a prompt with no note due imports no more than before.
- The corpus: cases with `green_from` 16 (`fixtures/corpus/at.json` raised to 16), through the real server: an
  earlier ask listed in a later declaration's result; a resolve that withdraws one and no longer lists it.

### 18.8 As built

Built on branch `asks-list-back` (Section 11, row 18), Python only; the notes are `docs/build-notes/BUILD-NOTES-hooks.md`,
"The list-back".

- 18.1: `ledgr_extract.still_open_rows`, `still_open_of` and `asked_turn` (`createdTurn`, else the anchor's turn for an
  item without one, else 0); `STILL_OPEN_MAX` 8, `STILL_OPEN_TEXT` 100, the cut with no ellipsis, as the candidates'
  note cuts.
- 18.2: `ledgr_mcp.still_open_data`, `still_open_exclude`, `still_open_words`, `STILL_OPEN_RULE`, in `t_declare` and
  `t_resolve` from the read each makes after its wait. Departures: the text's lines begin with "- " ("- A12 (needed,
  turn 9): …", "- and N more: open_asks lists them"), the lines of 18.3's note, from one function
  (`ledgr_extract.still_open_lines`); the exclusion also takes this call's items' `repeat_of` and every entry of the
  turn file with its `repeat_of_handle`, because with the writer behind a revision of an earlier ask has no handle yet
  and that ask would be listed beside its own revision; `[]` also when the writer's fault is set on the session's cold
  file, or the call's event was held, not only when this server's read failed. In `resolve_asks` the lines end the
  text.
- 18.3: `claude_hook.listback_due`, `listback_prompt`, `last_tool_turn` (one listing of `mcp/<safe sid>/`, the
  highest `<n>.json`), `LISTBACK_EVERY` 5, `bin/lib/asks-note-open.txt` word for word. A record with no
  `listback_turn` and no turn file reads as 0. Departures where the contract was silent: it runs in the branch of a
  space that was on and is on, so the prompt that finds a space on again prints the mode's wording and not the list
  (the next due prompt does); a missing `snapshot.json` is seen before `ledgr_extract` is imported, so such a prompt
  imports nothing; when the candidates' note was due and its read failed, the list-back does not read again; a cold
  file that cannot be read counts as none found (nothing printed, `listback_turn` set), so a faulted session is not
  read at every prompt. `note_read` returns the session's `items`, `threshold` and `cold` beside what it returned, for
  the reuse.
- 18.4: `listback_start`. The rows are those asked at the record's turn or before (the read at the record's turn plus
  one), since compaction can come in the middle of a turn and a resume's next prompt is the next turn; `listback_turn`
  is set to the record's turn whenever the snapshot was read, rows or none, as 18.3 sets it.
- 18.5: as written. 860 and 798 words; `INSTRUCTIONS` 2,519 characters (its sentence: "Withdraw an ask your own work
  has since made moot the same way, with a note saying why: you no longer need its answer. Never withdraw one because
  it is old."); the `resolve_asks` description 674.
- 18.6: `ledgr_config.list_back`.
- 18.7: `test_mcp.py` 363 to 387, `test-hooks.sh` 303 to 336 (three earlier checks expect the list-back after what they
  expected, since their snapshot holds an open declared ask of turn 1), the corpus's `listback-declare` and
  `listback-resolve-moot` (failing on e1c770c's server, passing here; 55 of 55 at 16).
- Not seen live: the note in a real session, an agent withdrawing under the rule, the tokens it costs.

## 19. A turn's end checked by the agent: the hand-back, behind a setting

Date: 2026-12-10 (Section 11, row 19). The owner asked what it would take to have the active agent manage the list
in place of the extractor, and chose to try it behind a setting. Today a reply that declares nothing goes to a small
model (R2's last case). With `extract.mode` `"agent"` it goes to no model: a cheap test of the reply's text decides
whether it reads like a request to the user, and when it does, the Stop hook sends the agent back once, to declare
it or to say it is none. The default does not change, and with any other value nothing in this section runs. This
section is the contract the build followed; 19.9 says what was built.

Checked in Claude Code's hook documentation on 2026-12-10, not run: a Stop hook that prints
`{"hookSpecificOutput": {"hookEventName": "Stop", "additionalContext": "<text>"}}` gives the agent that text and the
conversation continues (the person sees "Stop hook says: <text>"); `{"decision": "block", "reason": "<text>"}` does
the same as a refusal to stop; the hook's input carries `stop_hook_active`, true when the agent is already
continuing because of a Stop hook, and `last_assistant_message`, the final reply's text.

### 19.1 The setting

`extract.mode` gains a value. Who checks a reply that declared nothing (no ledgr tool call in the turn and no
block):

| `extract.mode` | Who | What happens |
|---|---|---|
| `block-first` (the default; `always-model` and any unknown value read as it) | a small model | as today (Sections 2 and 4) |
| `agent` | the agent itself | this section: no model call, no API key used |
| `block-only` | nobody | as today: nothing is read |

One reader on each side: `ledgr_config.turn_end(cfg)` and `config.js` `turnEndOf(cfg)`, each giving `"model"`,
`"agent"` or `"none"`. An older build reads `agent` as `block-first`, so a rollback needs no step.

### 19.2 The Stop, in `agent` mode

The decision is made in the Stop hook's synchronous part (`claude_hook.py`, before `ledgr_map.handle` spools
`pending`), because only that part's output reaches Claude Code. A Stop is handed back when all of these hold:

1. the space is on, the mode is not `prose`, and the hook is not a subagent's or a child's (as today);
2. `stop_hook_active` is not true;
3. the session record shows no hand-back for this turn yet (`handback.turn`);
4. the turn has no turn file (`ledgr_extract.tool_declaration`: no ledgr tool call marked it);
5. the reply holds no block at all (one that parses, an empty array and one that does not parse all mean the agent
   addressed ledgr);
6. the reply is at least `MIN_CHARS` long and `ledgr_handback.looks_like_ask(text)` fires (19.3). The text is the
   input's `last_assistant_message` when that is a non-empty string, else the transcript's final message as today.

Handed back, the hook writes the session record's `handback: {turn, at, why}`, logs
`handback <sid> turn=<n> fired=1 why=<rule>`, prints the JSON of 19.4 and nothing else, spools no event, writes no
turn text, leaves the session's state as it is (the agent is still working) and starts no detached part. The turn's
records are made by the Stop that follows the agent's continuation, which is an ordinary Stop: `stop_hook_active` is
true there, so it is never handed back; a `declare_asks` in the continuation made the turn file, and the turn
settles from it (`source: "tool"`); otherwise the detached part's `extract()` returns `source: "skip"`,
`gate: "agent"`, with no model call and no audit, as `block-only` does. A Stop in `agent` mode that is checked and
not handed back logs `handback <sid> turn=<n> fired=0 why=<quiet|continuing|again>` and goes on as an ordinary Stop.

If the continuation never ends in a Stop (the person interrupts it), the turn has no `asks` event, as when a reply
is interrupted today.

### 19.3 The text test

`bin/lib/ledgr_handback.py`, pure, no I/O, the standard library only: `looks_like_ask(text)` returns
`{"fire": bool, "why": "need" | "question" | "", "sentence": str}`. Before testing, the text loses fenced blocks,
indented code, block quotes, inline code and a closing pointer line. Two rules:

- `need`: anywhere in what is left, a sentence that states a need of the user ("I need you to send the supplier's
  price list", "Please confirm the launch date", "I cannot continue until you choose a flour").
- `question`: in the reply's closing part, a sentence ending in a question mark that is put to the user and is not
  an offer ("Want me to also add the tests?", "Would you like a summary?" and "Should I also tidy the menu page?"
  are offers, and the instruction's rule is that an offer is not an ask) nor a courtesy ("What do you think?", "How
  does that sound?", "Did I miss anything?"). A request for leave before a step that cannot be undone is an ask, not an
  offer ("Can I delete the old starters table?", "May I force-push the menu branch?"; the instruction tells the agent
  to stop before such a step and ask for a go-ahead), unless it offers more ("Can I also delete ...?").

A status idiom is neither ("Give me a moment while I rerun the suite.", "Please find the summary below.", "I'm
waiting for your CI run to finish."). These examples joined after the outside review (19.9).

The exact patterns are the builder's, written down in its notes, to this bar: the test fires on no text the corpus
and the extraction fixtures hold as a negative (every corpus case's `live.reply` that expects no ask, every fixture
reply that expects none), and on as many of their positives as that allows; the table of every such text, with what
was expected and what the test said, is part of the build notes, misses named. It errs to silence: a miss costs one
undeclared ask that the person still reads in the reply; a false fire costs the main model's tokens, a later turn
end and a line in the transcript, every time. It runs in a few milliseconds on a 20 KB reply and holds no pattern
that can backtrack without bound.

### 19.4 What the agent is told

`{"hookSpecificOutput": {"hookEventName": "Stop", "additionalContext": <text>}}`, the text from
`bin/lib/asks-handback.txt` with `{sentence}` replaced by the sentence that fired (squashed, its double quotes made
single, cut at 160 characters):

    ledgr: your reply reads as if it asks the user for something you did not declare: "{sentence}"
    If that is something only the user can give (a decision, a fact, an action, a go-ahead), call declare_asks now (without the tool: write the ledgr-asks block) and end with the pointer line. If it is an offer, a status, an ask you already declared, or a question you do not need answered, declare nothing and reply with only: ledgr: nothing to declare

The person can put their own words in its place: `config.json` `extract.handbackText`, a string
(`ledgr_config.handback_text(cfg)`: trimmed; empty, missing or not a string means the shipped text; cut at
`HANDBACK_MAX`, 1,200 characters; `{sentence}` replaced wherever it stands, and a text without it used as it is).
The settings dialog edits it (19.6). The owner's reason: "shouldn't we expose the prompt given to the agent so that
a user can adjust if they want? like in the settings?" Only this text is adjustable: the instruction carries the
block's grammar and the pointer line's rule, which the parser and the tests rely on.

If the installed Claude Code does not act on a Stop hook's `additionalContext` (the builder checks the documentation
for the version that introduced it against `claude --version`), the same text goes out as
`{"decision": "block", "reason": <text>}`; one function chooses, `claude_hook.py` `handback_out(text)`.

### 19.5 Records, the doctor, the installer

- `hook.log`: the two `handback` lines of 19.2. The doctor (`setup/ledgr_setup.py` `cmd_check`) adds, when the mode
  is `agent` or the log holds such lines: "turn ends: checked by the agent, last N: X handed back (Y then declared,
  Z nothing to declare)", Y and Z from the `extract` line of the same session and turn that follows a `fired=1`
  (`source=tool` or `block`, against `skip`).
- The installer keeps the choice: `extract.mode` joins what an install leaves as the settings dialog set it
  (`keep_config_edits`), so `agent`, and a `block-only` chosen in Settings, survive `./install.sh`; an answers file
  with provider `none` still means `block-only` on a first install; `derive` reads `agent` as its own value, not as
  a provider.
- The adapter contract (`bin/adapters/README.md`): the hand-back is an adapter's job, as the instruction and the
  turns are; an agent whose hooks cannot continue a turn has `block-first` and `block-only` only.

### 19.6 The settings dialog

Two rows under "Asks below the threshold" (`settings.js`, `words.js`, `config.js`):

- "Who checks a reply for undeclared asks" (key `turnEnd`, path `extract.mode`), three chips as Threshold's: "A small
  model" (`block-first`), "The agent" (`agent`), "Nobody" (`block-only`), and under them the line for the value
  shown:
  - A small model's, one sentence that also says where the key is read from, by `extract.provider` as the hooks read
    it (`bin/providers/__init__.py` `call`: the value as an exact name, or `anthropic` when it is missing or empty;
    `settings.js` `providerKeyOf`, `words.js` `TURN_END_MODEL_LINES`, `turnEndModelLine`). Until 2026-12-10 it was one
    line for every provider, "When a reply declares nothing, a small model reads it with your API key and keeps what
    it finds as unconfirmed."; the owner, shown it: "does it tell them where to put a key for 'a small model'?"
    - `anthropic` (the default): "When a reply declares nothing, a small model reads it and keeps what it finds as
      unconfirmed, using your API key from the macOS Keychain (service ledgr, account anthropic)."
    - `openai-compatible`: "When a reply declares nothing, a small model on your server (extract.base_url) reads it
      and keeps what it finds as unconfirmed, using a key from the macOS Keychain (service ledgr, account
      openai-compatible) if the server needs one."
    - `cli`: "When a reply declares nothing, a small model reads it through the claude command on your Claude Code
      subscription and keeps what it finds as unconfirmed; no API key is needed."
    - any other value: "When a reply declares nothing, it goes to extract.provider “<the value, cut at 40>”, which
      ledgr does not have (anthropic, openai-compatible or cli): nothing reads it, and the list shows an error for
      that turn."
  - "When a reply declares nothing but reads like a request to you, the agent is sent back once to declare it or say
    it is none. No other model is called."
  - "Only what the agent declares is recorded."

  Under a small model's line, only for a provider that reads a key (`anthropic`, which needs one, and
  `openai-compatible`, which reads one when it is stored), the command that stores it, `security add-generic-password
  -s ledgr -a <provider> -w` (README's and the doctor's; `-w` last, so `security` asks for the key), drawn as code the
  person can select (`st-key-command`: a selectable `TextView` holding it as a code span, no link handler), its
  tooltip "Run it in a terminal: security asks for the key and stores it. ./install.sh --check says whether one is
  stored." Beside it a copy button (`st-key-command-copy`, since 2026-12-10 on the owner's request: the copy icon of a
  code block's, its word "Copy" its tooltip and accessible name only); a click puts the command on the clipboard and
  the status line says so in the words a copy of code uses (`settings.js` `copyKeyCommand`, `words.js`
  `codeCopiedWords`; "(demo) " first in the demo). It is the one thing the settings dialog copies: rule 12 of
  `test_no_keystrokes.py` allows `write_to_clipboard(` there once, in that method, whose body it pins whole, so what it
  writes is `keyCommandWords` of the configured provider and nothing else. The command stays selectable text too. The
  dialog runs nothing and cannot see the Keychain, so nothing it draws says whether a key is stored. `cli`, any other
  value, The agent and Nobody: no command and no button. Nothing of this writes `config.json` or runs.
- "What the agent is told" (key `handbackText`, path `extract.handbackText`), drawn only while the first row shows
  "The agent": a text field holding the person's words, or ledgr's when they have none (`words.js` `HANDBACK_TEXT`,
  held equal to `bin/lib/asks-handback.txt` by a test), growing with its text; an icon button that puts ledgr's
  words back, its word in its tooltip and accessible name; under it the line "{sentence} stands for the sentence
  that read like a request." A change is written through `Reader.saveConfig` once typing pauses and when the dialog
  closes; the key is removed, not written, when the field holds ledgr's words or nothing; at most 1,200 characters.
  Every set of the field's text keeps the caret (the dialog's own `withCaret` over `detail.js` `caretAfter`, the
  lesson of `Detail.md` 15).

`adapters.js` counts the extractor as in use only for `"model"`.

### 19.7 Tests

- `tests/test_handback.py` (new, in `run-all.sh`): the test's table (19.3) and its edges (code, quotes, the pointer
  line, an empty reply, a very long one).
- `test-hooks.sh`: in `agent` mode a Stop handed back prints exactly the JSON, spools nothing and starts no detached
  part; each of 19.2's six conditions, one at a time, stops it; the Stop after it is ordinary and makes the turn's
  events, `source: "tool"` after a declaration and `skip` with gate `agent` without; the person's own text; a second
  hand-back in one turn refused; and with `block-first` and `block-only` every existing check passes unchanged (a
  Stop prints nothing).
- The corpus: cases with `green_from` 17 (`at.json` 17) through the real Stop path: `agent` mode makes no model call
  and records nothing for a reply that declared nothing.
- `setup/tests`: the doctor's line; the installer keeping `agent`.
- `test_settings.mjs`: the two rows, as the below-threshold row's checks; the field's writes; the two copies of the
  text equal.

### 19.8 Limits, said plainly

- It rests on the agent doing as told. The small model was a second reader; the agent checking itself is not.
- The test is patterns: it will miss asks worded as statements and fire on some questions that are none.
- Where it fires, the turn ends later, the main model spends tokens, and the transcript shows the hook's line and
  the agent's answer to it.
- Claude Code only, and only a version whose Stop hook can continue a turn.
- Nothing is seen live: not the hook's output taking effect, not how an agent answers it.
- The test reads English only, and only the end of a reply (its last 20,000 characters and 300 sentences, 19.9).
- Without `last_assistant_message` in the input, the text tested is the transcript's last assistant text of the turn,
  which can be an earlier block of the turn than the final one when the transcript lags.
- When another Stop hook continues turns, every Stop after its continuation carries `stop_hook_active`, so the final
  Stop of such a turn is never checked.

### 19.9 As built

Built 2026-12-10 on branch `asks-hand-back`, all of 19 but 19.6 (the settings dialog's rows and `config.js`
`turnEndOf`, the JavaScript builder's). The details, the text test's patterns and its table are in
`docs/build-notes/BUILD-NOTES-hooks.md`, "The hand-back".

- 19.1: `ledgr_config.turn_end(cfg)` reads `extract.mode` exactly as `extract()` read it before (exactly `agent`,
  exactly `block-only`, else the model), so a value with a capital letter or a space reads as the model. `extract()` takes
  its reader from it: the audit runs only for the model; `block-only` gives `skip` as before; `agent` gives `skip`,
  gate `agent`, after the tool gate, the length rule and a block, which come first as before.
- 19.2: `claude_hook.handback`, called from the Stop path before the whole-turn read, in the order: `prose` or no
  record, `stop_hook_active`, the record's `handback.turn`, the owner guard, a block, the text test, the turn file,
  the words, then the claim under the session's lock; the JSON is printed only once the claim is written, and `run`
  returns False so `stop.sh` removes its input and starts no part B (`stop.sh` itself only gained a comment: part A's
  stdout already passed through). Departures: the turn file is checked after the text test (the extractor's module,
  about 16 ms to import, is loaded only when the test fired; the outcome is the same); "a block at all" includes an
  unterminated one, since `parse_block` does not report one as found (`ledgr_handback.has_block` reads `parse_block`'s
  two openings, closed or not); `fired=0` lines carry `block`, `declared` and `notext` beside the three words 19.2
  names; the transcript's final message, used when the input has none, is the transcript's last assistant text of the
  turn whose prompt id is the record's, else none.
- 19.3: `bin/lib/ledgr_handback.py` as written, plus `has_block` and `fill`. It also drops table rows and masks
  double-quoted spans and links' URLs before testing, and reads the last 60,000 characters only (20,000 and 300
  sentences since the outside review, below). On the table every
  negative by its text is quiet; the fixture `reask` fires, a negative only because its asks are recorded (the test
  reads text alone); the corpus's `live-step-split` ("Let me know what comes up.") is the one positive missed. A
  request for a go-ahead ("Shall I proceed with the migration?") counts as a question put to the user, an offer does not.
- 19.4: `additionalContext`. The hooks page names no version; Claude Code's CHANGELOG dates a Stop hook's
  `additionalContext` that keeps the turn going to 2.1.163, and the build machine runs 2.1.332, so it is settled for
  that machine; `claude_hook.handback_out(text, form)` holds the block form for an older Claude Code, chosen by a
  constant, never by the version at run time. The sentence is cut at 160 characters with an ellipsis within them.
- 19.5: the two log lines, and the doctor's line (`turn_end_report`), plus, in agent mode, the provider marked "not
  called" and a missing Keychain item not counted as a problem. The installer: `extract.mode` could not join
  `CFG_SHARED` without changing install-state's `config_written`, which tests pin, so it has its own record,
  `mode_written: {wrote, said}`, read by `keep_mode` with `keep_config_edits`' rule (what the answers "say" is their
  provider's mode); `apply_config` writes `mode_to_write`'s: the kept mode, else provider `none` is `block-only` unless
  the mode is `agent`, and another provider turns `block-only` into `block-first` and leaves `agent` alone. There is no
  answers key for the mode, so after an uninstall that deletes `ledgr-data/` a reinstall is back at `block-first`
  (`block-only` for answers that said provider `none`, since the outside review, below). The adapter contract and
  `adapter.json` gained `hand_back`.
- 19.7: `tests/test_handback.py` (200 checks, in `run-all.sh`), `test-hooks.sh` 303 to 338, the corpus's
  `agent-mode-no-model`, `agent-mode-audit-off`, `agent-mode-then-model` (green from 17, each failing on e1c770c),
  `setup/tests` 395 to 416. `test_settings.mjs` is the JavaScript builder's.
- Not seen and not known: everything 19.8 lists, and how Claude Code writes the hook's text into the transcript (if as
  a user record that is not meta, the turn file of the Stop after the continuation holds only the continuation's
  text). A Claude Code that ignored the output would leave that turn without records and the session `working` until
  the next prompt.
- After an outside review (2026-12-10, no blocker; branch `asks-hand-back-fixes`, `BUILD-NOTES-hooks.md` "The outside
  review"):
  - 19.2: the reading of `extract.mode` moved inside the decision's `try`, so an exception there leaves an ordinary
    Stop in any mode, logged once; a claim refused because the record is gone or at another turn logs `why=stale`
    (it logged `again`, which stays for a turn another Stop of it claimed first).
  - 19.3: the test as first built could backtrack without bound (a run of backticks inside a line was cubic, a run of
    `.!?` or of a question's trailing marks quadratic; a 1.4 KB reply passed the hook's 5 s limit), against this
    section's last sentence. It is now linear by construction (hand-written passes for inline code, sentence ends and
    trailing marks) and reads at most the last 20,000 characters (60,000 before), with runs of one character cut to
    16, and the last 300 sentences: the worst case found costs about 15 ms. The rules gained a request for leave before
    a step that cannot be undone (delete, drop, remove, overwrite, wipe, reset, force, push, deploy, publish, release,
    merge, send, migrate, pay, in their forms), lost status idioms and three courtesy closers, and read "please" after
    an opening bracket or an unspaced dash.
  - 19.5: the doctor's N counts turns checked, not Stops, and "then declared" needs `asks=` 1 or more (`tool asks=0`
    is nothing to declare); in agent mode it says when the `claude` it finds is older than 2.1.163 (a problem) or its
    version cannot be read (a note), from the version its preflight already reads. `derive` keeps provider `none`
    through agent mode, from what the last install's answers said (install-state `mode_written.said`), so the next
    `./install.sh --yes` neither saves a provider nor asks for a key, and a reinstall after an uninstall that deletes
    `ledgr-data/` writes `block-only`, not `block-first`.
  - 19.7: `tests/test_handback.py` 200 to 278, `test-hooks.sh` 371 to 373 (the race of several Stops of one turn,
    part A's exit status, and a "no detached part" check that sees a detached part), `setup/tests` 416 to 448.

## 20. A blocking ask raises Herdr's own attention signal

Date: 2026-12-24. The owner started using Herdr mobile, which shows terminals and no mods, so a blocking ask in
ledgr is invisible there: "when I have a blocking issue there's no way to proceed". He asked that ledgr use Herdr's
own mechanic for "an agent needs you", and after the probes below said "please build this". This section is the
contract the build followed; 20.10 says what was built.

### 20.1 The mechanic, as probed

Herdr reads an agent's status from a report the program in the terminal writes, the escape sequence OSC 7501:

    ESC ] 7501 ; state=<word> : kind=<word> : app=<word> : msg=<base64> : title=<base64> : progress=<n> : id=<word> ESC \

Fields are separated by `:`. `state` is `idle`, `working`, `done`, `blocked` or `error` (`clear` removes a record);
`kind`, with `blocked` only, is `permission`, `question` or `auth`; `msg` and `title` are base64, and a report whose
`msg` is not is dropped whole; `app` is a plain word. A tab and a space show the most urgent of their agents (blocked,
then done, working, idle), and the attention sound and the phone app's cue follow that. Found on 2026-12-24 with
Herdr's core (`hc`) and Claude Code 2.1.352, in throwaway terminals and on the lead's own session:

- Claude Code writes the report itself, with no hook: `working` at a prompt; `done` at a Stop, within milliseconds of
  the Stop hooks starting; and `done` again about 3 s later, now with its one-line summary of the turn as `msg`. While
  one of its own background tasks runs it stays `working` after the turn ends.
- Only the main record counts. A record with an `id` of its own is stored by the core (`hc get <t> --json`,
  `records`) and ignored by the app. Setting the main record to `blocked` shows the terminal as blocked at once
  (`herdr-app ls`).
- A `blocked` written 1.7 s after a turn's end was replaced 1.2 s later by Claude Code's second `done`. One written
  45 s after held for 95 s, on every one of 31 checks, until the next prompt set `working`.
- A process under Claude Code has no controlling terminal (`/dev/tty` fails), but a report written to the terminal
  device of the Claude process above it (`ps -o tty= -p <pid>`) is taken by the core.
- The owner, watching: no iPhone system notification, a visual cue in the phone app, the attention sound on the Mac.

### 20.2 When ledgr raises it

At a Stop, in the detached part (`claude_extract.py`, after the turn's `asks` event is spooled), when all of these
hold:

1. `asks.attention` is not exactly `false` (20.6), the space is on, and the mode is not `prose`;
2. the session has an open, counted, blocking ask: one this turn's `asks` event carries at level `blocking`, or one
   `snapshot.json` holds for the session whose verdict is `open` with level `blocking` (a candidate never counts);
3. the terminal's main record, read with `hc get <terminal> --json`, says the agent has stopped: `done` or `idle`.
   `working` (a new prompt, or a background task of the agent's), `blocked` (the agent's own permission prompt or
   question) and `error` are left alone, and so is a terminal `hc` cannot read.

Then it waits for Claude Code's second write: until the main record is `done` or `idle` with a non-empty `msg`, or
`ATTENTION_WAIT_MS` (12,000) after the Stop, whichever comes first, checking condition 3 again; writes the report;
looks once more `ATTENTION_RECHECK_MS` (3,000) later and, if the record is `done` again (a late write of the
agent's), writes it a second and last time.

### 20.3 What is written

`state=blocked:kind=question:app=<the app word the record held>:msg=<base64>`, the message "ledgr: " and the
blocking ask's one-line text, cut at 80 characters (the oldest blocking ask's when there are several, then
" (+N more)"). Nothing else ever goes into the sequence: the only free text is inside the base64, so no ask can
carry an escape sequence into the terminal.

It goes to the terminal device of the agent's process: the session record's `owner_pid` (the hooks' owner guard
records it), through `ps -o tty= -p <pid>`, and only to a path that is a character device named `/dev/ttys<digits>`
or `/dev/pts/<digits>`. No device, or a refusal to open it: nothing is written, one `hook.log` line says why.

### 20.4 The reusable piece

`mods/ledgr/bin/lib/herdr_attention.py`: the standard library only, no import from ledgr, usable by another mod or
script as a module or from the command line:

    herdr_attention.py show  --terminal <t>
    herdr_attention.py raise --terminal <t> --pid <agent pid> --msg "<text>" [--kind question] [--settle]
    herdr_attention.py clear --terminal <t> --pid <agent pid> --msg "<text>"

`report(fields)` builds the sequence (the one place it is built), `tty_of(pid)` finds the device, `read(terminal)`
reads the main record through `hc`, `raise_blocked(...)` does 20.2's wait, write and recheck when asked to settle,
and `clear_blocked(...)` writes `state=idle` with the record's app word, only when the main record is still
`blocked`, `question` and carries exactly the message given (so it never clears the agent's own prompt or another
tool's signal). The `hc` binary is found as the hooks find it (`LEDGR_HC`, then `PATH`); every `hc` and `ps` call is
bounded at 2 s. Each command prints one JSON line saying what it did and exits 0.

### 20.5 How it clears

- The next prompt: the agent reports `working`, which replaces the record. The UserPromptSubmit hook drops the
  session record's `attention` field; it writes nothing to the terminal.
- The ask closed with no prompt (Done, Not needed or Defer in the panel): when an event the writer applies leaves a session that had an open
  counted blocking ask with none, the writer runs the helper's `clear` for that session once
  (`writer.js`, its own `exec`, bounded; `mods/ledgr/bin/adapters/claude/attention-clear.sh <session id>`, which
  reads the session record's `attention` and `owner_pid` and calls `clear`). The helper clears only its own report
  (20.4), so a run with nothing to clear does nothing.

The session record keeps `attention: {turn, at, msg}` from the raise until a prompt or a clear.

### 20.6 The switch, the log, the doctor

`config.json` `asks.attention`: on unless it is exactly `false` (`ledgr_config.attention(cfg)`); not among the
defaults written; no settings row in this round. `hook.log`: `attention <sid> turn=<n> raised` (with `again` for the
second write), `attention <sid> turn=<n> skipped why=<off|none|working|blocked|error|unread|notty>`, and
`attention <sid> cleared` or `clear skipped why=<…>`. The doctor (`--check`) says whether it is on and how many of
the log's last turns raised it.

### 20.7 The rule it touches

ledgr sends no keystrokes into any terminal, and until now its only write into one was `terminal.paste` after a
confirmed focus. This is a second write, of another kind: a status report into the terminal's output, read by Herdr,
never into the prompt and never seen by the agent. The owner was told so before he asked for the build.
`test_no_keystrokes.py` gains a rule (17): among the mod's files only `bin/lib/herdr_attention.py` opens a terminal
device for writing, in one function, whose payload comes from `report()` alone; `report()` puts no field into the
sequence but the fixed words, a number and base64; `writer.js` starts `attention-clear.sh` in one place with the
session id as its only argument; no JavaScript file writes a report.

### 20.8 Tests

Written by the builders and run once by the lead on the merged tree. `tests/test_attention.py` (new, in
`run-all.sh`): `report()` on every field and on hostile text (escape characters, line breaks, a 10 KB message), the
device rule, `raise_blocked` and `clear_blocked` against a fake `hc` and a file standing in for the device (stopped,
working, blocked by the agent, unreadable, a late second `done`, the wait's two exits, clear only on its own
message). `test-hooks.sh`: a Stop with a blocking ask raises it and records `attention`; with a needed ask, the
switch off, `prose`, an off space, a working terminal, it does not; a prompt drops the field. `test_writer.mjs`: the
transition that runs the clear, and the ones that do not. `setup/tests`: the doctor's line.

### 20.9 Limits, said plainly

- It does not wake a closed phone: Herdr mobile shows its cue only while the app is open.
- ledgr writes into the agent's own status record. Herdr treats that record as the program's own word, so a change in
  Claude Code or in Herdr can break this, and the wait in 20.2 rests on timing seen on one machine.
- While it shows, `hc send` to that terminal refuses without `--force`, as for any blocked agent.
- With a background task of the agent's still running the terminal stays `working` and nothing is raised.
- Claude Code only: `owner_pid` and the Stop's detached part are the Claude adapter's.

### 20.10 As built

Built 2026-12-24 on branch `attention-python`, the Python side of 20 (the writer's run of the clear, `test_writer.mjs`
and `test_no_keystrokes.py` rule 17 are the JavaScript builder's). The details are in
`docs/build-notes/BUILD-NOTES-hooks.md`, "The attention signal". Written and not run: the lead runs the tests once on
the merged tree.

- 20.2: `claude_extract.attention_stop`, last in `hook_mode` (after the `asks` event, the settle and the note's mark,
  inside a `try`). The conditions in the order cheapest first: 1 with nothing read (`attention_off`; `instruct_block`
  false counts as prose); 2 (`attention_asks`: the turn file's `withdrawn` handles and one read of `snapshot.json`);
  then an `owner_pid` on the record, else `skipped why=notty` with no process; then 3 and the wait in
  `herdr_attention.raise_blocked`, from part B's own start. Condition 2 reconciles this turn's event with a snapshot the
  writer may not have caught up with, by the event's time: a row that changed at or after it decides, an older one is
  decided by the event (a revision to another level, a re-raise), an ask closed at or after it keeps the event's copy
  out. Before each write a guard reads the session record (another turn, or `working`: `why=working`) and the asks
  again (none left: `why=none`). A terminal hc cannot address (a remote one, the `LEDGR_TERMINAL` override) is
  `unread`, and so is a record whose state is none of the five words, or null.
- 20.3: the message's text is cut at 80 characters with an ellipsis as the 80th; "oldest" is the turn asked
  (`createdTurn`), then the handle's number, the turn's new asks after the snapshot's. The helper cleans every text it
  puts into base64 (control, format and separator characters a space, one line, at most 240 characters), so a clear
  compares the cleaned message. `app` and `id` go in only as a word of letters, digits, `_` and `-` (my reading of
  "the fixed words": a word read from the record, held to a fixed pattern); a record whose app is not such a word gets
  a report with no `app`. The device is found with `ps -o tty=,comm= -p <pid>`, not `-o tty=`: with the record's
  `owner_comm` the program must still be the one the hooks recorded, so a pid reused after the agent exited is refused
  (`--comm` on the command line). The write is non-blocking, bounded at 1 s, and a report cut short is ended with
  `ESC \`.
- 20.4: as written, plus `clean_text`, `b64`, `hc_path` and `--comm`. `tty_of` returns a device path or None; the
  device rule is enforced in `write_report`, which takes `(device, fields)` and builds its payload with `report()`.
  The test seams: `HERDR_ATTENTION_TEST_DEV_DIR` (a folder standing in for `/dev`: its `ttys<n>` and `pts/<n>`, regular
  files allowed, never a link, and no `/dev` path while it is set) and `HERDR_ATTENTION_PS` (a stand-in ps, honored only
  with that folder).
- 20.5: the record's `attention` is set at the first write, by `raise_blocked`'s `on_write`, not after the recheck.
  `attention-clear.sh <sid>` runs `claude_extract.py --attention-clear <sid>`, prints one JSON line besides its log
  line, and drops the field only when it is unchanged since it was read (a raise meanwhile keeps its own). It clears
  whatever `asks.attention` says now.
- 20.6: the log lines carry the terminal first, as every hook line does (`<t> attention <sid> turn=<n> raised`); a
  `notty` skip has a detail in parentheses; besides them, `again skipped why=<word>` when the second write is refused,
  `failed: <repr>` on an exception, `attention <sid> clear skipped why=<none|bad|usage|unread|working|done|idle|error|
  other|notty>`. The doctor's line (`attention_report`) also counts the clears.
- 20.8: `tests/test_attention.py` (in `run-all.sh`; its fake hc is the file itself, a scripted core that takes the
  reports written to the stand-in device), a section at the end of `test-hooks.sh` (the seams exported at the top, for
  every section), `setup/tests` `test_attention_report`.
- Not verified: anything live; whether `hc get --json` shows a record's msg decoded or as base64 (the clear accepts
  both); whether Herdr takes a blocked report without `app`. A Stop with the switch on and not in prose now reads
  `snapshot.json` once even when its turn skipped extraction; it starts no process unless there is a blocking ask and a
  recorded pid.
- The writer's half (38ff571, `BUILD-NOTES-mod.md` 24): `writer.js` `blockingSessions`, `attentionClears` and
  `clearAttention`, which starts `attention-clear.sh` once for a session whose last open, counted, blocking ask closed
  without a prompt; never at a prompt's own events, where the agent's `working` replaces the record anyway. Rule 17 of
  `test_no_keystrokes.py` is there too; the helper's write loop was changed to fit it (498b4ee).
- The paste (8a9b841): `nav.js` `pasteBlock` refused an agent whose status is `blocked`, and the signal is that status,
  so the owner found the Paste button dead while it showed. `ownAttention(t)` now reads the terminal's report: a blocked
  report whose message begins "ledgr: " is ledgr's own and the paste goes on; any other still refuses it.
- Seen live on 2026-12-24, on the lead's own session: two blocking asks raised the signal (`hook.log`, turns 160 and
  161); the owner saw it on the Mac and in the phone app, heard the agent's done sound and then the attention sound,
  and pasted an answer through it. Not seen: the clear from the panel, a second write, another machine or agent.

## 21. Away: a blocking ask goes through the agent's own question prompt

Date: 2026-12-25. The owner uses Herdr mobile, which shows terminals and no mods, so he cannot see or answer an ask
there. He liked a switch ("that way I could \"/ledgr away\" and that would tell ledgr to use the default question
mechanic"), asked that asks then keep to that prompt's limits ("maybe if I'm away, ledgr should try to follow the
contraints of the question prompt"), and said "A list is almost _never_ blocking in my experience". Asked whether the
command file harms anything, he chose: "do both", the command and the plain line. This section is the contract the
build followed; 21.9 says what was built.

### 21.1 The switch

`ledgr-data/away.json`, `{"away": true, "at": <ms>, "session": "<sid>"}`; missing, unreadable or `away` not exactly
`true` means here. One file for every session, written whole and atomically by the prompt hook
(`ledgr_config.away()` reads it; no `config.json` key, so it never races the settings dialog's writer).

A prompt that is exactly one of these lines (trimmed, any case) is a command to ledgr, not a prompt for the agent:
`/ledgr away`, `/ledgr here`, `/ledgr`, `/ledgr status`, and the same without the slash (`ledgr away`, `ledgr here`,
`ledgr status`; a bare `ledgr` is not a command). The UserPromptSubmit hook, before anything else it does for a
prompt (no turn counted, no `prompt` event, no note), writes the file for `away` and `here` and answers with Claude
Code's block form, `{"decision": "block", "reason": "<words>"}`, so the prompt never reaches the agent and the person
sees the words: "ledgr: away. A blocking ask now comes to you as a question in this terminal. /ledgr here ends it.",
"ledgr: here. Asks are in the panel again.", or for status which of the two holds and since when. In a space where
ledgr is off the hook answers "ledgr is off in this space." and changes nothing.

So that Claude Code accepts the slash form, the installer puts a command file `ledgr.md` into each chosen config
folder's `commands/` (21.6). Its text is what the agent gets only where no ledgr hook runs (outside Herdr): one line
telling it to say that the switch works only in a Herdr terminal with ledgr on, and to do nothing else.

### 21.2 What a session is told

A running session learns of a change once, at its next real prompt, as it learns of a handoff change (the session
record's `away_told`, true or absent): `bin/lib/asks-away-on.txt` when away turned on, `asks-away-off.txt` when it
turned off; at a SessionStart, after the instruction, the on text when away is on. Never in `prose` or an off space.
The on text, at most 70 words: the user is away from the desktop and cannot see ledgr's panel; declare asks as
always; when `declare_asks` answers with `ask_now`, put those questions to the user at once with your question tool,
exactly as given, and go on with their answers, which ledgr records; write each ask named in `ask_in_reply` plainly
in your reply; with no question tool, write them all in the reply. The off text, one line: the user is back, asks go
to ledgr's panel as before.

### 21.3 `declare_asks` while away

Every result carries `away` (true or false). While away, the asks this call recorded at level `blocking` (new,
raised again, reopened or revised to blocking; a held-back or rejected item never) are sorted into two keys:

| Key | Value |
|---|---|
| `ask_now` | `{questions: [...], handles: {<question text>: <handle>}}`: the asks that fit the question prompt, shaped for it, at most 4. |
| `ask_in_reply` | `[{handle, text}]`: the blocking asks that do not fit, to be written in the reply. |

An ask fits when it has two to four choices (`choicesOf`'s rule on the Python side: its own options, or Yes and No
for a `confirm` with none). Its question: `question`, the ask's text; `header`, its kind as one word of at most 12
characters (Decide, Confirm, Provide, Review, Do); `multiSelect` false; `options`, each `{label, description}`, the
label the option's label cut at 60 characters, the description what it leads to (`leads_to`), else "No detail
given."; the recommended option first, its label ending " (Recommended)". An ask with no choices, with more than
four, or past the fourth fitting ask goes to `ask_in_reply`. Needed asks are in neither: they stay in ledgr, and the
on text asks for one line about them in the reply.

`do_next`, while away and when either key is not empty, begins: "The user is away and cannot see ledgr. Put
ask_now.questions to them now with your question tool, exactly as given; ledgr records their answers, so do not
resolve those asks yourself. Write each ask in ask_in_reply plainly in your reply." The pointer line is unchanged.
Nothing else in the result changes, and with away off no key but `away: false` is added.

### 21.4 The answer recorded

A PostToolUse hook for the tool `AskUserQuestion` (`adapters/claude/post-tool.sh`, the installer registers it with
that matcher): for each answered question whose text is a key of the turn's `ask_now.handles` (kept in the turn file
by the call that returned them), it spools the person's answer for that handle the way a landed answer sheet does
(`answers_landed`, the answer text as given, cut at the answer's limit; source `question`), so the ask shows
answered and closes at the turn's end as "answered by you" unless the reply raises it again. A question that is not
one of the turn's, a dismissed dialog, a subagent's call, an off space: nothing. The hook prints nothing and exits 0.
Away need not still be on when the answer comes.

An ask asked this way and not answered stays open and blocking; at the turn's end Section 20's signal is raised for
it as for any other.

### 21.5 What does not change

The panel, the list, the dialog, the store, the writer, the extractor, `resolve_asks`, the list-back, the hand-back
and the attention signal. Away has no surface in the panel in this round; `/ledgr status` and the doctor say which
holds.

### 21.6 The installer and the doctor

- The command file: `<config folder>/commands/ledgr.md` for each chosen Claude config folder, written from
  `mods/ledgr/bin/adapters/claude/ledgr-command.md`, recorded in the install state, left alone when a file of that
  name exists that ledgr did not write (said, not overwritten), removed by uninstall only when it is still ledgr's.
- The PostToolUse entry with matcher `AskUserQuestion` beside the three hook entries, in each chosen settings file,
  registered and removed the way those are.
- `--check`: the command file and the hook entry per config folder, and whether away is on (since when).

### 21.7 Tests

Written by the builders, run once by the lead on the merged tree. `test-hooks.sh`: each command line and each line
that is not one (a longer prompt that begins with one, `ledgr` alone), the file written, the block answer's exact
JSON, no event and no turn for a command, the off space, the told-once texts at a prompt and at a session start,
`prose`; the PostToolUse hook recording one and two answers, ignoring a question that is not the turn's, a dismissed
dialog and a subagent's. `test_mcp.py`: `away` on every result; `ask_now` for a decide with two, three and four
options, a confirm with none, the recommended first and marked, the cuts; `ask_in_reply` for none, five options and
a fifth fitting ask; a needed ask in neither; away off adds nothing; the turn file's `ask_now.handles`. `setup/tests`:
the command file written, kept when foreign, removed on uninstall; the hook entry; the doctor's lines.

### 21.8 Limits, said plainly

- Not verified: that the question prompt can be operated in Herdr mobile (it is a terminal dialog driven by arrow
  and number keys; the mobile key bar has arrows, Tab and Esc).
- The question prompt holds less than an ask: no explanation, no checklist, no image; an ask's summary does not
  travel, so the question's text and the options' consequences must carry it.
- Claude Code only for the command file, the block answer and the recording hook. The on text and `ask_now` are
  agent-neutral; an agent without a question tool writes the asks in its reply.
- It rests on the agent asking when told to. One that does not leaves the ask open and blocking, which Section 20's
  signal then shows.
- The switch is one for the whole machine: a session you are sitting at behaves as away too until `/ledgr here`.

### 21.9 As built

The Python side, built 2026-12-25 on branch `away-python` (21.6, the command file, its install, the PostToolUse entry
and the doctor, another builder's); `docs/build-notes/BUILD-NOTES-hooks.md` "Away" has the detail. Nothing run by the
builder.

- 21.1: `ledgr_config.away()` and `set_away()`; `claude_hook.command`, before anything else of a prompt, the block
  form as the hook's only output. Past the contract: a run of spaces or tabs inside a command line reads as one space
  (a line break does not), and `away` or `here` typed again over the same state leaves `away.json` as it is, so the
  status's "since" is when it changed. The status reads "ledgr: away since Dec 25, 14:05. A blocking ask comes to you
  as a question in this terminal. /ledgr here ends it." or "ledgr: here since …. Asks are in the panel.", without
  "since" when the file holds no time. Claude Code's documentation confirms the lead's reading: a custom command
  reaches UserPromptSubmit as typed, before it expands, and the block's `reason` is shown to the user and kept out of
  the context.
- 21.2: `lib/asks-away-on.txt` (70 words) and `asks-away-off.txt`; the record's `away_told` (`claude_hook.away_told`,
  `start_session`), told after a fresh wording again, dropped when the space turns off.
- 21.3: as written, with two rules the contract does not state: an ask fits only when its labels, cut at 60, all
  differ, and only an ask whose verdict is open (or pending while the writer is behind) is put to the user, so a
  deferred or answered one a declaration names is not asked again. `away` is on every `declare_asks` result, not on
  the other tools'. The turn file keeps `ask_now: {handles}`, merged over the turn's calls.
- 21.4: `adapters/claude/post-tool.sh` and `claude_hook.post_tool`; the answers read from the response's `answers`
  (else the input's), the question matched exactly or by its normalized text, a pending handle found by text; a reply
  typed instead of answering counts when the call held exactly one of the turn's questions; ledgr's " (Recommended)"
  mark is taken off an answer, and the person's note on it kept after it. The event is `answers_landed` with
  `source: "question"`, which `store.js` accepts and records as `answeredBy: "sheet"` (it reads no source). Not as
  written: with the store as it is the ask closes as "answered by you" at the end of the next turn, not of this one,
  because the Stop's settle re-emits the turn's own declaration of it, which counts as raising it again; it shows
  answered, uncounted, meanwhile. The lead decides whether the hook marks the entry settled or the store learns the
  source.
- The installer's part (974a1a3, `BUILD-NOTES-mod.md` 25): the command file `ledgr-command.md`, marked
  `disable-model-invocation` so that it costs no session any context, written to each chosen config folder's
  `commands/`, a foreign file of that name left alone; the PostToolUse entry with matcher `AskUserQuestion`; the
  doctor's lines for both and for away.
- The lead's decision on the late close: accepted as a known limit for this round. An ask answered through the question
  prompt shows answered at once and closes at the end of the next turn; neither fix above is built.
- Installed 2026-12-25 (14 files, the command file in each chosen config folder, the hook entry registered, the doctor
  healthy, "away: here"). Not tried live.
- The late close fixed on the owner's word after the live test (83ddbdc): the hook marks the answered entry settled
  (`claude_hook.settle_answered`) and `store.js` settles answered asks at a turn's own declared event with no ask left.
  Seen live the same day: an ask answered in the question prompt closed at its own turn's end, `how: answer`. A session
  started before the install needs `/mcp` or a resume before its server returns `ask_now`.

## 22. A checklist line can say how it is answered

Date: 2026-12-25. The owner, on checklists he answers in the dialog: many of their lines are steps to perform or
yes-or-no questions, and typing "done" four times is awkward. "If the agent determines that a list item is yes or
no, make it a toggle or checkbox rather than a text input." So the agent says, per line, how the line is answered,
and the dialog draws the control for it (`docs/design/Detail.md` 21). The answer stays one draft and the answer
sheet is unchanged (17.3).

### 22.1 The shape

A checklist entry in `declare_asks` is a string, as before, or an object `{line, type}`:

| `type` | What the line is | What the person does | What the draft holds for line N |
|---|---|---|---|
| `"step"` | Something the person does or checks off | Ticks a checkbox | `N. done` when ticked, no line when not |
| `"yesno"` | A yes-or-no question | Picks Yes or No | `N. yes` or `N. no`, no line when neither |
| `"text"`, or a plain string | Needs words: a value, a name, a choice in their own words | Types | `N. <what was typed>` |

The precedent is an option's `{label, leads_to}` (Section 16): after the tool the lines stay a list of strings and
the types travel beside them.

| Where | Shape |
|---|---|
| `declare_asks` input | `checklist`: each entry a string or `{line, type}`; `line` required, `type` one of `step`, `yesno`, `text`. |
| The event's ask, the turn file's entry, the Stop's re-emit | `checklist`, the lines as strings, exactly as Section 17; and `checklist_types`, a list as long as `checklist` of `"step"`, `"yesno"` or `"text"`, present only when `checklist` is a non-empty list and at least one line is not `text`. |
| The store's item | `checklist` as before; `checklistTypes`, as long as `checklist`, the key left out when every line is `text`. |
| `snapshot.json`, `snapshot_copy`, `open_asks`, a block, the extractor | No types, as no checklist. |
| The result's row | `checklist`, the number of lines, as before; nothing new. |

### 22.2 Rules

- Types follow the lines: whatever drops, cuts or keeps a line (17.2) does the same to its type, so index i of the
  types is always line i. Both validators (Python `checklist_of`, `store.js` `checklistOf`) keep the pair together.
- An entry that is an object without a usable `line` is dropped with a note, as a blank line is. A `type` that is
  missing, not a string or not one of the three reads as `text`, with a note for an unknown word. Never a refusal.
- A declaration that brings a checklist replaces the item's lines and its types together: a new checklist with no
  typed line removes `checklistTypes`. An empty list removes both. No `checklist` key keeps both.
- The schema's `items` is `anyOf` a string and the object (`additionalProperties: false`, `line` required), with no
  length limits, for 17.1's reason.
- An older writer ignores `checklist_types` and an older dialog draws text fields: nothing breaks, the lines are
  typed into as before. `store.json` stays `v: 1`.
- ledgr guesses no type from a line's words. The agent says it; a plain string is a text line.

### 22.3 What the agent is told

- The `checklist` field's description gains the object form and the three types, in one or two sentences, with the
  rule: mark a line `step` when the user only has to do it or check it off, `yesno` when it is a yes-or-no question,
  and leave a line that needs words a plain string.
- Both instruction files gain one short clause after the checklist sentence, saying the same in about twenty words.
- The server's `instructions` are not lengthened.

### 22.4 Tests

- `test_mcp.py`: the object form, a mixed list, every malformed entry, an unknown type, types following a dropped and
  a cut line, the result unchanged, the description's new length.
- `test_store.mjs`: `checklistTypes` set, replaced, removed with the checklist, kept with no key, left out of the
  snapshot; alignment when the store's own cleaning drops a line.
- The hooks' word counts for both instruction files.
- The corpus: one new case, a declared checklist with a step, a yes-or-no and a text line, revised once to plain
  lines; `at.json` 18.

### 22.5 As built (2026-12-25)

Built as written (2255994, 31de7a3), with these decisions of the builder's, accepted:

- `checklist_of` returns `(lines, types, problems)`; `types` is `None` unless a kept line is not `text`.
- The notes: "checklist line M is neither a string nor an object, dropped" (in place of 17.2's "is not a string,
  dropped"), "checklist line M is an object without a line, dropped", and "checklist line M: unknown type '…', read
  as text" (also for a type that is not a string; a missing or null type is silent). A line dropped for its own
  fault gets no note about its type.
- Types match exactly, as `kind` does: `Step` is unknown.
- The schema puts no enum on `type`, for 17.1's reason: a client that checks the schema must not refuse what ledgr
  reads as text with a note.
- The Stop's re-emit turns each typed line back into `{line, type}` so the one validator reads it again.
- The instruction sentence, in both files: "Mark a line step when the user only does or checks it off, yesno for a
  yes-or-no question; one that needs words stays plain." The files are 884 and 822 words. The `checklist` field's
  description is 435 characters.
- The corpus's new case is `checklist-typed-lines`; `at.json` is 18.

The lead's run on the merged tree: hooks 463, store 2,479, MCP 446, the corpus 59 of 59 at 18. Installed the same
day. A session started before the install keeps the older server, which drops an object entry with a note, until
`/mcp` or a resume.
