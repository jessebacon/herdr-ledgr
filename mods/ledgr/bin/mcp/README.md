# ledgr MCP server

`ledgr_mcp.py` is a stdio MCP server, the third spool producer after the hooks and the capture box.
With it, an agent declares its asks by calling a tool instead of printing a fenced `ledgr-asks`
block. The server checks the items with the shared validator (`lib/ledgr_asks.py`), links repeats
against the session's recorded asks (`lib/ledgr_extract.session_asks`: `snapshot.json`'s items and its
`asks` map, a cold session's file, the archive), and writes one `asks` spool event with
`source: "tool"` through `lib/ledgr_spool.py`. It uses the Python standard library only and runs on
Python 3.9 or newer. It never writes into the mod folder (no bytecode; the log and its state live in
`ledgr-data`).

Since 2026-12-07 (`docs/design/Asks.md`) the agent's declaration is the ledger and the extractor only
proposes: every call of these tools marks the turn so that it is never extracted, a second
`declare_asks` adds to the first, `resolve_asks` answers per handle, and everything a result says is in
its JSON.

| Tool (Claude Code name) | What it does |
|---|---|
| `declare_asks(items)` (`mcp__ledgr__declare_asks`) | records blocking and needed items for the user; returns each item's handle, state and effect, the turn's declarations still open, the pointer line, the session's unconfirmed asks and what to do next |
| `resolve_asks(handles, note?)` (`mcp__ledgr__resolve_asks`) | closes the asks the user answered or made moot in their latest message, by handle; one result per handle: `resolved`, `already_closed` (how, turn), `not_recorded`, `unknown`, `not_an_ask` |
| `open_asks()` (`mcp__ledgr__open_asks`) | this session's asks with handles (`A7`): the open ones with their state and whether they count, the unconfirmed ones, and the ones closed in the last 7 days with how |
| `parked_questions()` (`mcp__ledgr__parked_questions`) | the user's parked questions that are released to the agent (see "Parked questions") |

## Register it (for the installer)

Register it once per Claude config folder that gets the hooks, which is the same list as the answers
key `claude_settings`. Claude Code keeps user-scope servers in `<config folder>/.claude.json`:
`~/.claude.json` for the default folder, and `~/.claude-work/.claude.json` when
`CLAUDE_CONFIG_DIR=~/.claude-work`. For each folder, use the installed path (never the repo) and the
same `python3` the hooks use (`setup/ledgr_setup.py` finds it: `LEDGR_PYTHON`, then
`/opt/homebrew/bin/python3`, `/usr/local/bin/python3`, `/usr/bin/python3`):

```sh
# default config folder (~/.claude): run without CLAUDE_CONFIG_DIR
claude mcp add --scope user --transport stdio ledgr -- /opt/homebrew/bin/python3 -I -B /Users/<you>/.config/herdr-app/mods/ledgr/bin/mcp/ledgr_mcp.py
# every other chosen config folder, for example ~/.claude-work
CLAUDE_CONFIG_DIR=/Users/<you>/.claude-work claude mcp add --scope user --transport stdio ledgr -- /opt/homebrew/bin/python3 -I -B /Users/<you>/.config/herdr-app/mods/ledgr/bin/mcp/ledgr_mcp.py
```

- `--` separates Claude's own options from the server command. `-I -B` go to python: isolated mode,
  and no bytecode. The server also turns bytecode off itself.
- Idempotent re-install: check first with `claude mcp get ledgr` (with the same `CLAUDE_CONFIG_DIR`).
  When the entry exists with another command or path, run `claude mcp remove --scope user ledgr`
  first, then add it again.
- Uninstall: `claude mcp remove --scope user ledgr`, once per config folder.
- No `-e` is needed. The server finds `ledgr-data` the way the hooks do (`LEDGR_DATA`, else beside the
  mods folder it is installed in, else `~/.config/herdr-app/ledgr-data`). It gets `HC_TERMINAL_ID` by
  inheriting the agent's environment; see "Identity".
- If the installer edits `.claude.json` itself (with its backup) instead of running the CLI, this is
  the equivalent entry under the top-level `mcpServers`:

  ```json
  "ledgr": {"type": "stdio", "command": "/opt/homebrew/bin/python3",
            "args": ["-I", "-B", "/Users/<you>/.config/herdr-app/mods/ledgr/bin/mcp/ledgr_mcp.py"], "env": {}}
  ```

- A running session does not pick up a newly added server until it restarts (or `/mcp` reconnects
  it). `--check` can run `claude mcp get ledgr` per folder to report it.
- `declare_asks` and `resolve_asks` set `_meta["anthropic/alwaysLoad"]: true`, so Claude Code loads
  them upfront instead of behind tool search: both are called at the moment a reply is being written,
  when a search would be skipped. `open_asks` and `parked_questions` stay deferred. A user who sets
  `"alwaysLoad": false` on the server entry defers all four.

### Permission entries

So that a call never prompts, add these to `permissions.allow` in every settings file the installer
hooks (the same `claude_settings` list), idempotently, with the usual backup:

```json
"permissions": { "allow": ["mcp__ledgr__declare_asks", "mcp__ledgr__open_asks", "mcp__ledgr__parked_questions",
                           "mcp__ledgr__resolve_asks"] }
```

`"mcp__ledgr__*"` covers the same four tools, and any tool added later. The explicit names are
narrower. Uninstall removes exactly these entries. `mcp__ledgr__resolve_asks` came after the first
three: a settings file from an earlier install lacks it, so `resolve_asks` would prompt. `--check`
reports such a file ("the server is registered, but calls to mcp__ledgr__resolve_asks would
prompt"), and running `./install.sh` again with `--mcp on` appends the entry and leaves the rest
alone. A running session sees the new tool after `/mcp` reconnects the server, or a restart.

## Identity

The server reads `HC_TERMINAL_ID` (else `LEDGR_TERMINAL`) and `CLAUDE_CONFIG_DIR` at start, and its
own ancestry from one `ps` call. Claude Code passes its environment to stdio servers, so a Claude Code
started in a Herdr pane hands the server its terminal id. At every call, not only at start (the
SessionStart hook may map the session after the server started, and `/clear` changes it), the server
reads `terminals/<t>.json`:

- When the entry's `owner_pid` (the agent process the hooks recorded) is one of the server's
  ancestors, the server uses that `session_id`, its `turn` and `prompt_id`.
- When that process is alive but is not our agent, or a nearer ancestor runs the same program (a child
  `claude -p` run from the agent's shell inherits `HC_TERMINAL_ID` and starts its own copy of this
  server), the call is refused and nothing is written.
- When there is no entry, or the recorded process is gone, or there is no pid to compare and the
  entry names another config folder than our `CLAUDE_CONFIG_DIR`, the server uses the terminal's
  synthetic session `herdr:<t>`, the same id the capture box uses. The turn comes from that session in
  `store.json`, else 0. The result says so (`note`, and a `synthetic_session` warning).
- With no terminal id, or with `LEDGR_INNER` set (a process a ledgr hook started, such as the `cli`
  provider's `claude -p`), `tools/list` is empty and the server gives no instructions. A Claude Code
  outside Herdr sees no ledgr tools.

## Disabled spaces

ledgr can be off per Herdr space (`config.json` `spaces.disabled`, written by the panel's session
menu). The server asks, at every call, after the identity check: the session is off when its record
(`sessions/<sid>.json`) has `ledgr_off: true` (the hooks set it at the prompt that finds the space
disabled, so a turn that began off stays off) or its `space` is in `spaces.disabled` (a missing key is
`[]`). The space is the record's, else the map entry's; a synthetic `herdr:<t>` session with none
recorded gets one live `hc get` (`ledgr_map.herdr_space`, 0.3 s at most), the lookup the panel makes
for it. When off, every tool answers `ok: true` and `off: true` with its usual fields empty, and writes
nothing: no spool event, no `mcp/<session>/<turn>.json` (not even the turn's mark). `declare_asks`
returns `pointer: null`, `items: []`, `handles: []`, `turn_declared: []` and the note `ledgr is off in
this space: declared nothing; list what you need from the user in your reply`; `resolve_asks` closes
nothing (`results` and its lists empty); `open_asks` and `parked_questions` list nothing. Each such call
logs one `off <tool> <sid> turn=… space=… by=ledgr_off|spaces.disabled` line. The tools stay listed (a
space can be switched on mid-session), and the server's `instructions` say: when a ledgr tool answers
`off: true`, list what you need from the user in your reply instead. Their last sentence covers a writer
that is not applying events and a cold session whose file cannot be read (2026-11-19; since 2026-12-07
it points at the result's `warnings`): "Act on every warning a tool result carries (warnings): when one
says ledgr's writer is not applying events, or that ledgr cannot read this session's earlier items, the
user cannot see these items in ledgr yet: say so and list them in your reply as well." It is in the
server's instructions only, not in `lib/asks-instruction-*.txt`: only a tool result can say the writer
is stalled or a session's file cannot be read, and it says what to do itself; the sentence keeps the
instructions' "instead of a closing list" from contradicting that result.

## Cold sessions

A session nobody touched for `retention.coldDays` (7 days by default; retention Phase 2) has its items
and turn records in `ledgr-data/cold/<safe sid>.<ms>-<rand6>.json`, named by `snapshot.json`'s `cold`
map (`{"<sid>": {"file", "fault"}}`), while its record stays in `store.json`. Every read here goes through
`lib/ledgr_extract.session_items(sid)` (and `session_asks`, which builds on it), which reads that file
when the map names the session (checked as the writer checks it: `ledgr: "ledgr-cold"`, `v: 1`, the
session's id) and filters it as the snapshot is filtered, so `open_asks`, the repeats, `resolve_asks`'
lookups and the handles after a wait are the same as for a warm session, with no wait: the writer thaws
the session in the pass that applies the event, and keeps the file at least an hour after. A cold
session's closed asks come from its file (`snapshot.json`'s `asks` map gives it `next` only), and an item
the file holds carries no verdict, so `ledgr_extract.verdict` computes `store.js` `itemVerdict`'s rule for
it. When the file cannot be read (the map's `fault`, the writer's error, or this server's own read, in
the writer's words: `cold/<file> is missing`, `… does not parse`, `cold/<file>: <store.js
coldRecordError>`), the tools still send their events, which the writer holds in
`cold/held/<safe sid>/` and applies once the session is read again (Try again in the panel), used
without its older items, or forgotten: nothing is lost, and a retry changes nothing. `declare_asks` and
`resolve_asks` then stay `ok: true`, add `cold: {file, fault, error}` to the data, `writer: "held"` once
the writer has held the event (found in `cold/held/` by event id: the writer confirms that copy before
the spool file goes, and only a replay that applied it removes it), and a `cold_unreadable` warning:
"ledgr cannot read this session's earlier items (cold/<file>: <why>); what you sent is kept and applied
once that is fixed (the user's panel offers Try again). Tell the user in your reply, and list these
items there." (for `resolve_asks`: "…and list there the asks you closed."); `do_next` is then the
warned sentence (below). A handle `resolve_asks` cannot look up there is sent by handle (`item: null`,
listed in `unchecked`, a `not_checked` warning; `store.js` `on_act` finds it by handle when the event is
applied). `open_asks` gives the same warning, says what it could not list, and leaves out "No open or
recently closed asks for this session." An event gone from the spool and not in `cold/held/` was
applied: a `snapshot.json` the writer could not write after the thaw may still name the session cold
(the writer tries it twice, and its status line says so), and the result then says `writer: "applied"`,
with handles possibly pending, never the cold warning (integration, 2026-11-19: it used to read that as
held). A known limit: while the file cannot be read here, a `repeat_of` cannot be linked to the earlier
ask it names (it is reported in `repeat_result` and the item is recorded as new); once the session is
back, the writer still merges one whose text matches an earlier ask of the session (`store.js`
`on_asks`, by key), but a reworded repeat arrives as a new ask. Another, recorded by the outside review
(14cfa66), not fixed: a session still cold from before the 2026-12-07 upgrade holds open asks the older
build's extractor made, which the migration converts only at the thaw (or in a reading copy's merged
view); until then `open_asks` lists them as open and counts those at or above the threshold, while the
panel shows them as candidates.

## The gate: every call marks the turn

`m_tools_call` runs `mark_turn(sid, turn, tool)` before the tool itself, for every call of a session
that resolved and is not off (a `declare_asks` that is then refused for a missing summary, or whose every
item is rejected, is marked too): under the lock `C.Lock("mcp-" + sid)` it creates
`ledgr-data/mcp/<safe sid>/<turn>.json` or adds one to its `tools[<tool>]`, keeping everything else a
call of the same turn wrote, and prunes the folder to the newest 50 files (`KEEP_TURNS`). The Stop hook
finds the file (`ledgr_extract.tool_declaration`) and makes no model call for that turn, whatever the
reply's length or `extract.mode` (`docs/design/Asks.md` 4.1, R2). Until 2026-12-07 only `declare_asks`
wrote the file, so a turn in which the agent only called `resolve_asks` went to the model: in the real
session behind that change, seven of the ten asks the extractor made came from such turns.

## The turn file, `mcp/<safe sid>/<turn>.json`

`v: 2` (Asks.md 5.1):

```json
{"v": 2, "session_id": "…", "terminal": "t12", "turn": 14, "calls": 2,
 "tools": {"declare_asks": 2, "resolve_asks": 1, "open_asks": 0, "parked_questions": 0},
 "event_ids": ["…", "…"], "synthetic": false, "updated_at": 0, "pointer": "ledgr: 2 items for you, 1 blocking",
 "asks": [{"text": "…", "level": "blocking", "…": "the ask as spooled", "handle": "A21", "call": 1, "settled": false}],
 "withdrawn": ["A20"], "handles": ["A22"]}
```

- `asks` is the union of the turn's declarations. Each entry is an ask exactly as its event sent it,
  every field included (`text`, `kind`, `level`, `options`, `recommended`, `blocking`, `quote`,
  `repeat_of`, `repeat_of_handle`, `hash`, `origin`, `quote_verified`, `summary`, `leads_to` when an option
  has a consequence, `checklist` when the declaration carried one, `checklist_types` beside it when a line is
  typed (Asks.md 22), and on a repeat
  `repeat_status` and `repeat_match`), plus `handle` (null until the writer's handle is read), `call`
  (the call that last wrote it) and `settled`. A `declare_asks` merges its accepted asks in
  (`merge_entries`): the entry whose `handle` is the ask's `repeat_of_handle`, else the one with the
  same `norm_key(text)`, is replaced in place, its handle kept and `settled` false again; else the ask
  is appended. An ask whose effect is `raised_again` (the ask it names, by `repeat_of` or by text, is
  closed, so the writer makes a new item) is appended as a fresh entry with no handle yet, and the entry
  that held the closed handle leaves `asks`, that handle going to `withdrawn` (14cfa66: a text declared
  again after the person's Done returned no pointer and an empty `turn_declared`). An entry whose handle
  was pending gets it at a later call once the writer has applied it (`fill_handles`). The Stop hook re-validates and re-emits the entries from here without reading the
  summary from `snapshot.json` (which carries none).
- `calls` counts the declare calls that spooled an event; `tools` counts every call, the mark's;
  `event_ids` the declare events; `pointer` the last declare's pointer line; `handles` the last call's
  handles, for older readers.
- `withdrawn`: handles `resolve_asks` closed that an entry held (`withdraw`), and the closed handle an
  entry held when the same ask was raised again; the entry leaves `asks`, so the Stop re-emits it never.
- `ask_now` (only while the user is away, Asks.md 21.3): `{"handles": {"<question text>": "A21"}}`, the
  questions `declare_asks` calls of the turn put to the user through the agent's question prompt and the
  handle each answers (null while the writer had not applied it; a later call never replaces a known
  handle with null). Written by the call that returned them (`keep_ask_now`), read by the PostToolUse hook
  for `AskUserQuestion` (`adapters/claude/post-tool.sh`, `claude_hook.post_tool`). Nothing else reads it.
- A `v: 1` file (a server from before 2026-12-07 still running) has no `settled` and its handles only
  in `handles`: it is read as `v: 2` (`turn_entries`), its entries re-emitted at every Stop as before,
  and a later call of this server writes it back as `v: 2`.

## declare_asks

Input: `{"items": [{level, kind, text, summary, quote?, options?, recommended?, checklist?, repeat_of?}]}`. This is the
ledgr-asks item schema. `level` is `blocking` or `needed` (the schema's enum; an `optional` item still
passes the shared validator, is kept as a suggestion and is not counted). `kind` is one of decide,
confirm, do, provide, review. `repeat_of` takes the handle of a recorded ask: one this item revises (an
open one), confirms (an unconfirmed one) or raises again (a closed one); it is read as `resolve_asks` reads a handle
(`norm_repeat_of`, 9604d73: `A04`, ` a4 ` and `[A4]` name A4). There are at most 20 items a
call, not a turn.

- `summary` (2026-11-23) is required on every item: what the user must do, precisely, readable without
  the reply (exactly what is needed and in what form, what the agent already did or ruled out, what it
  will do with each answer, its recommendation and why, anything that cannot be undone). Markdown; it
  goes through `ledgr_asks.summary_of`: line breaks kept (CR LF read as LF), a run of blank lines made
  one, the outer whitespace dropped (JavaScript's whitespace, U+FEFF included, as `store.js`
  `cleanSummary` reads it), cut at 1,000 characters (`MAX_SUMMARY`; a note says so), never refused for
  length. The schema has no `maxLength`, so a client that checks it does not refuse a long one. A call
  with an item (an object, within the 20) whose summary is missing, null, blank or not a string is
  refused whole, unlike the per-item rejections below: `isError`, nothing spooled and no declaration
  written (the gate's mark stands), `{ok: false, error: "every item needs a summary", missing_summary:
  [2, 3, 4], summary_not_string: [4], earlier_items_stand: false, explain, do_next}` (`explain` says in
  two sentences what a summary holds, `do_next` is "Call declare_asks again with a summary on every
  item."), and a text rendered from them that names the items and says when an earlier call of the turn
  stands ("ledgr recorded nothing (earlier items of this turn stand): …").
- `text` and `summary` in plain words (2026-12-07, `docs/design/Asks.md` 14): `text` is one line, what the user
  must do or decide, in plain words; the thing is named by what it is, an id of the agent's own goes after the
  name in brackets, and its first 50 characters carry the request. The `summary` begins with the request itself
  (its schema description now starts "Begin with the request itself."). The two instruction files say the same
  in one paragraph.
- `text_hints` (Asks.md 14.2): a nudge on an accepted item's row in `items`, never a refusal. The item is recorded
  exactly as before, with the same event, handles and `ok`; the key is present only when there is a hint, and one
  note per hint is added to `notes`, ending "Revise with repeat_of set to <handle>" once the handle is known. The
  hints are in the result alone: not in the spooled event, the turn file or the store. An item the user's setting
  kept out (`below_setting`) gets none. In this order: `leads_with_id` (an id-like word among the text's first five
  words: `WP-0102`, `#12`, `PR 12`, a commit hash; an id in brackets after a plain name is not judged),
  `ends_with_colon` (the text ends with a colon, so its point is elsewhere) and `summary_leads_with_label` (the
  summary opens with a bold label, a heading, or an id-like word among its first five words). A lower-case id
  (`wp-0102`) is not caught. `ledgr_mcp.py` `text_hints`, `lead_id`, `ID_LIKE`, `HINT_WORDS`.
- `turn_hints` (Asks.md 15, 2026-12-07): when the turn's open declared asks after the call number more than
  `MANY_ASKS` (3), the result carries `turn_hints: ["many_asks"]` (the key present only then) and one note after the
  items' own: "This turn holds N open asks. Where several belong to one decision, one job or one release, make
  them one ask with one line each in its checklist: revise one with repeat_of and withdraw the others with
  resolve_asks." (Asks.md 17: it said "a numbered checklist in its summary" before the `checklist` field.) `N`
  counts every call of the turn; a closed or withdrawn ask and an item the setting kept out do not count. Also a
  nudge: nothing is refused and ledgr merges nothing itself.
- `options` (`docs/design/Asks.md` 16): an option is its label (a string), or `{label, leads_to}`, `leads_to` one
  line on what choosing it leads to, so the summary need not carry "if you approve …, if you hold …". After the
  tool `options` stays the list of labels, and `leads_to` travels beside it on the event's ask and the turn file's
  entry: as long as `options`, `""` where an option has none, the key left out when no option has one (so a
  declaration of labels alone is exactly what it was). A consequence is squashed to one line and cut at 120
  characters (`ledgr_asks.MAX_LEADS_TO`; a note says so), never refused for length (the schema has no
  `maxLength`). A malformed option is dropped with a note, never the item or the call: "item N: option M is
  neither a string nor an object, dropped", "item N: option M has no label, dropped" (a label missing, blank or
  not a string, or a blank string), "item N: option M's leads_to is not a string, left out" (the option kept),
  M its place as sent. `recommended` still names a label. `ledgr_asks.options_of`, `validate(…, leads=True,
  notes=…)`; a block and the extractor read labels alone, as before.
- `checklist` (`docs/design/Asks.md` 17): the ordered lines of an ask that folds several related needs into one,
  so the dialog can draw a row and a field per line without parsing the summary. A list of strings: each line
  squashed to one line and cut at 160 characters (`ledgr_asks.MAX_CHECKLIST_LINE`), the first 8 kept
  (`MAX_CHECKLIST`), each said in a note; a line that is not a string or is blank is dropped with a note; fewer
  than 2 lines left (`MIN_CHECKLIST`) and the checklist is dropped with a note, the item recorded without one ("item
  N: checklist dropped: a single line is the ask itself", or "…: no line has text"); a value that is not a list is
  left out with a note. Never a refusal, and the schema has no `minItems`, `maxItems` or `maxLength`. An empty list
  is kept as `[]` and takes the item's checklist away; no key keeps it. The event's ask and the turn file's entry
  carry it as kept; the result's row for the item carries `checklist`, the number of lines (`0` for an empty
  list), rendered " [checklist: N lines]" or " [checklist: none]". The summary stays required and says what the
  lines are for and what the agent does with the answers; it need not repeat them. The answer is one string,
  `1. <answer>` per line answered, then any other words (Asks.md 17.3). `ledgr_asks.checklist_of`,
  `validate(…, checklist=True)`; a block and the extractor never read the key (a block keeps a numbered list in
  its summary).
- A checklist line can say how it is answered (`docs/design/Asks.md` 22): an entry is a string, as before, or
  `{line, type}`, `type` one of `step` (the user does it or checks it off: the dialog draws a checkbox, the draft
  holds `N. done` when ticked), `yesno` (a yes-or-no question: Yes or No, `N. yes` or `N. no`) or `text` (typed, as
  a plain string is). The schema's `items` is `anyOf` a string and that object (`additionalProperties: false`,
  `line` required, `type` a string with no enum and nothing has a length limit, for the reason above). After the tool
  `checklist` stays the list of lines as strings and `checklist_types` travels beside it on the event's ask and the
  turn file's entry: as long as `checklist`, `"step"`, `"yesno"` or `"text"` per line, present only when the list
  is not empty and a line is not text (so plain lines give exactly what they gave before). Each type is paired
  with its line before any drop or cut (`ledgr_asks.checklist_of`, which now returns `(lines, types, problems)`),
  so index i of the types is always line i. Never a refusal: an object without a usable `line` (missing, null or not
  a string) is dropped, "item N: checklist line M is an object without a line, dropped"; one whose line is blank is
  "…is blank, dropped", as a blank string; an entry neither a string nor an object, "item N: checklist line M is
  neither a string nor an object, dropped" (it said "is not a string" before objects were read); a `type` that is
  missing or null reads as `text` with no note, and any other value that is not one of the three (another word,
  another case, a number) reads as `text`, "item N: checklist line M: unknown type 'checkbox', read as text" (the
  value as Python writes it, cut at 40 characters). ledgr guesses no type from a line's words. The result's row is
  unchanged (`checklist`, the number of lines). The field's description says it in two sentences; the server's
  instructions are not lengthened.
- Every item goes through `ledgr_asks.validate`. Items rejected with a reason (`rejected: [{item,
  reason}]`): not an object, empty text, an unknown level, the same text as an earlier item of the call,
  and anything past 20. The rest is recorded. An empty `items` records and spools nothing (`ok: true`);
  when every item is rejected, the result is `isError` and nothing is spooled.
- Quotes cannot be checked when the tool is called, because the reply is not finished. They are kept
  as given (`quote_verified: false`), and the event says `quotes: "unverified"`. The Stop hook checks
  them once (below); `notes` says so.
- Repeats (Asks.md 5.2, 5.5). The known handles are every agent ask of the session (`session_asks`'
  rows, this turn's own included, so a `repeat_of` naming one revises it) and every closed one
  (`snapshot.json` `asks[sid].closed`, a cold session's file); a `repeat_of` naming none of them is
  looked up (`lookup_handle`), and one the archive holds counts as closed. An item whose text
  normalises (`ledgr_asks.norm_key`, the same as `store.js` `norm()`) to a known ask's is linked to it
  too (`repeat_match: "text"`): an ask not closed wins over a closed one, and a closed one is matched by
  text only within 7 days of its closing (by handle, always).
- Each accepted item gets an `effect`: `new`; `same_turn` (a handle or text an entry of this turn's file
  already holds); `revised` (an open or deferred ask); `confirmed` (an unconfirmed one: the writer makes
  it a declared ask under the same handle, `store.js` `confirm`); `reopened` (an answered one); or
  `raised_again` (a closed one: a new item, with `closed: {how, turn}` in R7's words). A `repeat_of` that
  names no recorded ask leaves `effect: "new"` and adds `repeat_result`: `not_recorded` (issued once,
  found nowhere) or `unknown` (never issued, or no counter to tell).
- Handles are assigned by the writer, not here. After emitting, the server waits up to
  `LEDGR_MCP_WAIT_MS` (default 2500) for its spool file to disappear. The writer unlinks a file only
  after saving `store.json` and `snapshot.json`. The server then reads the handles from
  `snapshot.json` by normalised text, preferring this turn's anchor. Before it waits, `writer_state`
  reads what the spool's file times, `store.json`'s time and the writer's claim (as Herdr keeps it in
  `shared.json`, in Herdr's home beside `ledgr-data`) say (2026-11-19, when a writer held a fresh claim
  and applied nothing for hours):
  An event *waits* when it is over 5 s old (not counting this call's own file) and `store.json` has not
  been written since it arrived. Only then does the claim count: a claim is as old as the writer's last
  beat, so after the machine slept it is hours old while the writer works (2026-11-19 review: a claim
  2 h old over an empty spool read as stalled). A `shared.json` that does not parse (caught mid-write)
  counts as not known.
  - `ok`: no event waits. The server waits; `writer` is `applied` or `timeout` (a `handles_pending`
    warning: "Handles are pending: ledgr's writer has not applied the event yet; they appear in the
    panel.").
  - `behind`: an event waits, and either the claim shows a writer at work (fresh, its pass or start in
    a step for under 90 s: starting, or draining a backlog after a relaunch) or nothing says more yet.
    No wait; `writer: "idle"`; a `writer_behind` warning: "Handles are pending: ledgr's writer is behind
    (the oldest queued event is 20 s old); they appear in the panel once it applies them."
  - `stalled`: an event waits and no writer is at work: it has waited over `WRITER_STALL_S` (90 s, the
    writer's `PASS_STUCK_MS`); or `shared.json` holds no claim, or one nobody renewed for 3 minutes, or
    one whose pass has waited 90 s in one step, or one that says the writer is stuck with nothing
    running (backing off). After a wait that timed out, the same test with this call's own event. No wait;
    `writer: "stalled"`. The result stays `ok: true` (a retry changes nothing; the event waits in the
    spool and is applied once a writer runs) and says it plainly in a `writer_stalled` warning:
    "ledgr's writer is not applying events (3 events queued, the oldest for 5 min, and store.json last
    written 7 min ago). These items are queued, not shown to the user: the panel does not have them.
    Tell the user in your reply that ledgr's writer is not applying events (relaunching Herdr restarts
    it; nothing queued is lost), and list these items in your reply this time."
  A cold session whose file cannot be read gives `writer: "held"` (see "Cold sessions").
  Unless `writer` is `applied` or `held`, the result carries `writer_status`: `{state, queued, oldest_s, store_s,
  why?, claim?: {by, age_s, step?, step_s?, fault?}}`. The server's instructions say what to do with a
  warning in one sentence: say so and list the items in the reply as well.
- After the wait the server reads the session again (`session_asks`) and gives each item of this call
  its handle, its `state` and whether it is `counted` (`ledgr_extract.verdict` of the session's row with
  that handle: the snapshot's own verdict, `store.js` `itemVerdict`; with no handle yet, `state:
  "pending"` and counted as an open ask of its level would be at the snapshot's `threshold`).
- `turn_declared` lists every entry of the turn file still open, in the file's order, as `{handle,
  level, state, counted, text}`: left out are the entries `resolve_asks` withdrew and those whose ask is
  closed (dismissed in the snapshot, or a handle the snapshot no longer holds while it could be read).
- The pointer line uses the same wording as `lib/asks-instruction-ledgr.txt`: `ledgr: N items for
  you, M blocking`, singular `1 item`, and no `, 0 blocking`. N counts the counted rows of
  `turn_declared` (every declaration of the turn, never only this call's: Asks.md 5.2), which is what
  the chip counts; none, `pointer: null`. `pointer_counts: {items, blocking}` gives the numbers.
- `do_next`, one of four fixed sentences: `ledgr` mode, "End your reply with the pointer line; do not
  list these items in prose or in a ledgr-asks block."; `both`, "List these items in your reply as
  usual and end it with the pointer line."; no pointer, "Nothing this turn counts as needing the user:
  end your reply without a pointer line."; a stalled writer or an unreadable cold file, "Tell the user
  what the warnings say, list these items in your reply, then end it with the pointer line."
- The user's setting (2026-12-07, `docs/design/Asks.md` 13): `config.json` `extract.belowThreshold`,
  `"fold"` (the default; a missing or unknown value reads so) or `"drop"`. With `"drop"`, an accepted item
  below the threshold (`config.json`'s `extract.threshold` as it is now, the person's setting: `hold_threshold`;
  as first built, 7278ab8, the snapshot's, which lags a change while the writer is behind, so a threshold just
  lowered held back items at the new one) whose effect would be `new`, `raised_again` or
  `confirmed` (`BELOW_EFFECTS`) is held back: not spooled, not written to the turn file, a candidate it named
  left as it is (it lapses). An item that revises a recorded ask (`revised`, `reopened`, `same_turn`) is
  applied whatever its level. A held item stays in `items`, in its place, as `{item, handle: null, level,
  kind, text, state: "below_setting", counted: false, suggestion: false, effect: "below_setting"}` (with its
  `repeat_of` fields when it named a handle), `handles` null there; it is listed in `below_setting` (`{item,
  level, kind, text}`) and never in `turn_declared`, the pointer, `pointer_counts` or `totals`; `do_next`
  begins with "The user's setting keeps only <threshold> asks in ledgr: say each item listed in
  below_setting in one line of prose, and do not call it an ask." and goes on with its usual sentence; the
  text lists them under "Not recorded, below the user's setting (ledgr keeps only <threshold> asks):". A
  call whose every item is held back spools nothing (`call` 0, `event_id` null, the turn only marked) and
  returns no pointer of its own; when an earlier call of the turn declared a counted item, the turn's pointer
  stands. Such a call is `ok`, not an error. Every `declare_asks` result, refusals and an off space's included, carries
  `below_setting` (empty when none) and `setting: {threshold, below}`, both `config.json`'s as it is now
  (`setting.threshold` is the one the hold used; the result's top-level `threshold` stays the verdicts', the
  snapshot's; `result()` fills both, `setting_now()` when no session was read). The server's instructions and the tool descriptions are unchanged: the result
  carries the rule. With `"fold"` nothing else differs from before.
- `unconfirmed` and `unconfirmed_more`: the session's unconfirmed asks as they stand after the call (one
  this call confirmed is gone), at most 8, newest first, each `{handle, turn, origin: "extracted",
  text}`, and how many more. `totals: {counted, blocking, unconfirmed}`: the session's, as the chip
  counts them.
- The list-back (Asks.md 18, 2026-12-10): `still_open`, the session's own open asks of earlier turns, so the agent
  can withdraw one its work since made moot: every agent ask whose verdict is `open` (so counted: not a candidate,
  a suggestion, a deferred, answered or rejoining ask) and whose `createdTurn` (which never moves, unlike the
  anchor's turn) is below the call's turn, oldest first (`createdTurn`, then the handle's number), at most 8
  (`ledgr_extract.STILL_OPEN_MAX`), each `{handle, level, asked_turn, turns_ago, text}` with the text squashed and cut
  at 100 (`STILL_OPEN_TEXT`); `still_open_more`, the rest; and, only when `still_open` is not empty,
  `still_open_rule`, the sentence "Asks you made in earlier turns that the user has not answered. If the work since
  means you no longer need one's answer, withdraw it with resolve_asks and say why in note. Leave the rest: never
  withdraw an ask because it is old." (`STILL_OPEN_RULE`). Read from what the call already read after its wait
  (`still_open_data`), less every handle in `turn_declared`, this call's item rows and the asks they name
  (`repeat_of`), and every entry of the turn file with the ask it names (`repeat_of_handle`), so an earlier ask
  revised this turn is not listed while its handle is pending (`still_open_exclude`). `[]` when the session's
  cold file cannot be read (the rows would be incomplete). The text: "Still open from earlier turns:", a line per
  row ("- A12 (needed, turn 9): <text>", the lines the hooks' note prints, `ledgr_extract.still_open_lines`), "- and
  N more: open_asks lists them", then the rule, before `do_next` and the pointer, which stays the last line. With
  `config.json` `asks.listBack` exactly `false` no key of these names. `totals`, `notes`, `do_next` and
  `turn_declared` are unchanged.

The result:

```json
{"ok": true, "session_id": "…", "terminal": "t12", "turn": 14, "synthetic": false, "call": 2, "event_id": "…",
 "replaces_turn": false, "threshold": "needed",
 "items": [{"item": 1, "handle": "A22", "level": "blocking", "kind": "decide", "text": "Choose the retry limit for failed card payments",
            "state": "open", "counted": true, "suggestion": false, "effect": "new"},
           {"item": 2, "handle": "A19", "level": "needed", "kind": "confirm", "text": "Confirm the refund email wording",
            "state": "open", "counted": true, "suggestion": false, "effect": "confirmed",
            "repeat_of": "A19", "repeat_status": "unconfirmed", "repeat_match": "handle"}],
 "handles": ["A22", "A19"], "repeats": [{"item": 2, "of": "A19", "status": "unconfirmed", "match": "handle", "effect": "confirmed"}],
 "rejected": [], "notes": [], "earlier_items_stand": true,
 "turn_declared": [{"handle": "A21", "level": "needed", "state": "open", "counted": true, "text": "Send the sandbox API key"},
                   {"handle": "A22", "level": "blocking", "state": "open", "counted": true, "text": "Choose the retry limit for failed card payments"},
                   {"handle": "A19", "level": "needed", "state": "open", "counted": true, "text": "Confirm the refund email wording"}],
 "pointer": "ledgr: 3 items for you, 1 blocking", "pointer_counts": {"items": 3, "blocking": 1}, "handoff": "ledgr",
 "do_next": "End your reply with the pointer line; do not list these items in prose or in a ledgr-asks block.",
 "unconfirmed": [{"handle": "A20", "turn": 13, "origin": "extracted", "text": "Run the nightly export and paste the row count"}],
 "unconfirmed_more": 0, "totals": {"counted": 5, "blocking": 2, "unconfirmed": 1}, "writer": "applied", "warnings": [],
 "below_setting": [], "setting": {"threshold": "needed", "below": "fold"}}
```

`writer_status`, `note` (a synthetic session) and `cold` are added when they apply. The text is rendered
from this alone: one line per item with its effect in words ("[confirms unconfirmed A19: now declared,
under the same handle]", "[raises A20 again (closed by the agent at turn 9): a new item]", "[below the
needed threshold: kept as a suggestion, not counted]"), the rejected items, the notes, the warnings, the
turn's other open declarations, the unconfirmed handles, `do_next` and the pointer.

The event (`ledgr_spool.asks`, so the envelope and the order rules are the usual ones):

```json
{"v": 1, "id": "<uuid>", "type": "asks", "at": 1793993068292, "terminal": "t5", "session_id": "<sid>",
 "turn": 14, "prompt_id": "<from the map>", "message_uuid": null, "api_message_id": null, "passage_hash": null,
 "source": "tool", "asks": [{"text": "Choose the retry policy", "kind": "decide", "level": "blocking",
   "options": ["fast", "safe"], "recommended": "safe", "blocking": true, "quote": "I stopped here.",
   "repeat_of": null, "repeat_of_handle": null, "hash": "111b4f0d27af", "origin": "tool", "quote_verified": false,
   "summary": "Answer fast or safe. The client is built; I stopped before wiring its retries. Fast retries 5 times in 2 s, safe 3 times over 30 s. I recommend safe: the API rate-limits bursts."}],
 "model": null, "provider": "mcp", "usage": null, "ms": 3, "error": null, "block_error": null,
 "extract_request_id": null, "replaces_turn": false, "tool_call": 1, "quotes": "unverified",
 "synthetic": false, "client": {"name": "claude-code", "version": "…"},
 "rejected": ["ask 2: unknown level 'urgent' (use blocking or needed)"]}
```

`rejected` is present only when items were rejected. `agent` (the MCP client's name) is present only
when the event creates a synthetic session that `store.json` does not have yet. An ask that repeats a
recorded one also carries `repeat_status` (that ask's status: open, answered, deferred, unconfirmed,
dismissed, or `closed` for one known only from the closed list or the archive) and `repeat_match`
(`handle` or `text`).

A second call in the same turn writes a new event with `tool_call: 2` and its own asks only, and
`replaces_turn` stays false: it adds to the first call (Asks.md R6). A handle the tool has returned stays
until the agent (`resolve_asks`, which also withdraws it from the turn file) or the person closes it;
`repeat_of` revises one. Until 2026-12-07 a later call carried `replaces_turn: true` and the writer deleted
the earlier call's untouched asks; in the real session behind the change, a second call deleted a handle
the first had returned, in a ledgr turn that was three replies (a `!` command starts a reply without a new
prompt).

### Away: a blocking ask through the agent's question prompt (Asks.md 21.3)

The user switches away with `/ledgr away` in any Herdr terminal (the UserPromptSubmit hook writes
`ledgr-data/away.json`; `/ledgr here` ends it), for when they follow the terminals from Herdr mobile and
see no mod. Every `declare_asks` result carries `away` (true or false; `ledgr_config.away`). While away,
the asks the call recorded at level `blocking` (effect `new`, `same_turn`, `revised`, `confirmed`,
`reopened` or `raised_again`, its state `open`, or `pending` while the writer is behind; a deferred or
answered one, a held-back or rejected item never) are sorted into two more keys:

```json
{"away": true,
 "ask_now": {"questions": [{"question": "Pick the flour for the sourdough starter", "header": "Decide",
                            "options": [{"label": "Rye (Recommended)", "description": "A sour loaf by Friday."},
                                        {"label": "Spelt", "description": "No detail given."}],
                            "multiSelect": false}],
             "handles": {"Pick the flour for the sourdough starter": "A7"}},
 "ask_in_reply": [{"handle": "A8", "text": "Send the supplier's flour price list"}]}
```

- An ask fits the question prompt when it has two to four choices: its own options, or Yes and No for a
  `confirm` that names none (`choices_of`, `listing.js` `choicesOf`'s rule), whose labels, cut at 60
  characters, all differ. Its question: the ask's text; `header` its kind as one word; each option's
  label cut at 60, its description what it leads to (`leads_to`), else "No detail given."; the recommended
  option first, its label ending " (Recommended)" (the hook takes that mark off the answer). At most four
  questions (`away_question`, `away_sort`).
- `ask_in_reply`: every other blocking ask (no choices, more than four, the fifth fitting one and after).
  Needed asks are in neither: they stay in ledgr, and the session's on text asks for one line about them.
- `do_next` begins with "The user is away and cannot see ledgr. Put ask_now.questions to them now with your
  question tool, exactly as given; ledgr records their answers, so do not resolve those asks yourself.
  Write each ask in ask_in_reply plainly in your reply." when either key is not empty; the text adds the
  questions as one line of JSON and the asks to write, before `do_next`; the pointer stays the last line.
- The turn file keeps `ask_now.handles`; the PostToolUse hook for `AskUserQuestion` spools each answer to
  one of those questions as an `answers_landed` event (`source: "question"`), so the ask shows answered.
- Nothing else in the result changes. With away off, no key but `away: false`.

## resolve_asks

Input: `{"handles": ["A4", …], "note"?: "one line"}`. A handle is matched the way `store.js`
`byHandle` matches it (brackets and spaces dropped, upper case, so `[a4]` is `A4`), and since 9604d73 a number's
leading zeros are dropped too (`norm_handle`: `A04` is A4, `A0` stays; before, `A04` read as `not_recorded`); duplicates count
once, and at most 30 are read (a note says so). A single string, or the array sent as JSON text, is read
as the list.

- Where a handle is looked up (Asks.md 5.5, `ledgr_extract.lookup_handle`, read-only, in this order):
  1. the session's agent asks (`snapshot.json` `items`, or a cold session's file through
     `session_items`): one not closed (open, a suggestion, answered, deferred, rejoining, unconfirmed)
     is closed: one `act` spool event (`ledgr_spool.act`, action `resolve`, `actor: "agent"`, the
     handle, the turn, the note); result `resolved`;
  2. the session's closed asks: a warm session's `snapshot.json` `asks[sid].closed` (every closed agent
     ask the store holds), a cold session's built from its file (`closed_how`, the mirror of `store.js`
     `closedHow`); with a snapshot from an older writer, its dismissed rows alone: result
     `already_closed` with `how` (`person`, `agent`, `answer`, `lapsed`, `dismissed`, `cleared`,
     `branch`) and, when known, `turn`; no event;
  3. the session's handle counter, `asks[sid].next`: an `A` handle at or past it was never issued,
     `unknown`;
  4. below the counter and still not found, and only then, `archive/<safe sid>/items-*.jsonl`, the
     newest file first, at most 24 files and 4 MiB (`ARCHIVE_LOOK_FILES`, `ARCHIVE_LOOK_BYTES`), a line
     counting when its handle, its session and its agent direction match: `already_closed` with that
     line's how and turn. Legacy month files and `handleWas` are not searched;
  5. still nothing: `not_recorded` (issued once, no longer recorded).
  Without a counter (a snapshot from an older writer) a handle not found is `unknown` with a `reason`
  saying why. Anything but an `A` handle is `not_an_ask`; a `Q` handle adds the note "Q3 is a parked
  question, not an ask; resolve_asks closes asks only". None of these is an error: the result is
  `isError` only when `handles` is not an array of strings, `note` is not a string, or the identity
  check refuses the call. Until 2026-12-07 the server read only `snapshot.json`'s items, which keep no
  resolved ask, so every handle already resolved read "unknown".
- A handle this turn's declarations hold that the call closes is withdrawn from the turn file (above).
- `note` is squashed to one line and cut at 200 characters. It goes on each event only when given.
- The server then waits for the writer the way `declare_asks` does (`LEDGR_MCP_WAIT_MS`, no wait when
  `writer_state` says behind or stalled) and says `writer`: `applied`, `timeout`, `idle` (behind),
  `stalled`, or `held` (a cold session's file cannot be read: see "Cold sessions") (null when nothing
  was sent), with `writer_status` unless applied or held. Timeout or behind, a `writer_behind` warning
  says the panel shows the asks closed once the writer applies them; stalled, a `writer_stalled` warning
  that the closures are queued, the panel still shows the asks open, and to tell the user the writer is
  not applying events.
- One `mcp.log` line per call: `resolve <sid> turn=… resolved=[…] already_closed=[…] not_recorded=[…]
  unknown=[…] not_asks=[…] withdrawn=[…] note=yes|no events=N writer=…`.

The result:

```json
{"ok": true, "session_id": "…", "turn": 14, "synthetic": false,
 "results": [{"handle": "A12", "result": "resolved"}, {"handle": "A9", "result": "already_closed", "how": "person", "turn": 11},
             {"handle": "A5", "result": "already_closed", "how": "lapsed", "turn": 8},
             {"handle": "A3", "result": "not_recorded"}, {"handle": "A40", "result": "unknown"}, {"handle": "Q2", "result": "not_an_ask"}],
 "resolved": ["A12"], "already_closed": ["A9", "A5"], "not_recorded": ["A3"], "unknown": ["A40"], "not_asks": ["Q2"],
 "event_ids": ["…"], "writer": "applied", "turn_declared": [], "unconfirmed": [], "unconfirmed_more": 0,
 "totals": {"counted": 4, "blocking": 2, "unconfirmed": 0}, "warnings": [], "notes": ["Q2 is a parked question, not an ask; resolve_asks closes asks only"]}
```

`writer_status`, `cold`, `unchecked` and `note` are added when they apply; `turn` is null on a synthetic
session the store does not have yet. `turn_declared`, `unconfirmed` and `totals` are as `declare_asks`
gives them, as they stand after the call, and so are `still_open`, `still_open_more` and `still_open_rule` (Asks.md
18.2), less the handles this call resolved, by name, since the snapshot may still show them open while the writer
is behind; their lines end the text. A withdrawal of an ask the agent's own work made moot is an ordinary
`resolve_asks` with the reason in `note` (`resolvedBy: "agent"`, the note kept as `resolvedNote`). The text: "ledgr closed A12 as resolved by the agent (turn 14);
the user can reopen any of them in the panel.", then "Already closed: A9 (closed by the user), A5 (not
confirmed, lapsed at turn 8)." and the other groups in R7's words.

The event, one per ask closed (`turn` is null on a synthetic session the store does not have yet):

```json
{"v": 1, "id": "<uuid>", "type": "act", "at": 1794001021161, "terminal": "t5", "session_id": "<sid>",
 "item": "rq_…", "action": "resolve", "arg": null, "actor": "agent", "handle": "A4", "turn": 12,
 "note": "The user picked safe."}
```

The writer applies it like the panel's Done (`on_act`, which checks that the item belongs to the
event's session) and, because `actor` is `"agent"`, sets `resolvedBy: "agent"` on the item, so the
panel can say who closed it. That holds for an unconfirmed ask too: the agent closes one that is not a
real ask. The panel stays the person's override: Done closes an ask whatever the agent did, and Reopen
brings back one the agent closed, which `open_asks` then lists as open again.

## open_asks

```json
{"ok": true, "session_id": "…", "turn": 14, "synthetic": false, "threshold": "needed",
 "open": [{"handle": "A12", "state": "open", "status": "open", "counted": true, "level": "blocking", "kind": "decide",
           "text": "Choose the retry limit for failed card payments", "origin": "declared", "turn": 9, "created_turn": 7,
           "options": ["3", "5"], "recommended": "3", "suggestion": false}],
 "unconfirmed": [{"handle": "A20", "state": "unconfirmed", "counted": false, "level_hint": "blocking", "kind": "do",
                  "text": "Run the nightly export and paste the row count", "origin": "extracted", "turn": 13, "created_turn": 13}],
 "unconfirmed_more": 0,
 "closed": [{"handle": "A9", "how": "person", "turn": 11, "text": "Approve the invoice template"}], "dismissed": [],
 "totals": {"counted": 5, "blocking": 2, "suggestions": 3, "answered": 1, "deferred": 0, "unconfirmed": 1, "listed": 9, "omitted": 0},
 "warnings": [], "notes": []}
```

- `open`: the session's asks whose verdict (`ledgr_extract.verdict`: the snapshot's own, `store.js`
  `itemVerdict`) is `open`, `suggestion`, `answered` or `deferred`, in this order: the counted first
  (blocking, then the higher `created_turn`, then the higher handle), then answered, deferred,
  suggestions. At most 40 (`MAX_LIST`); a counted row is never the one left out, and `totals.omitted`
  says how many were. Each row's `state`, `counted` and `level` are its verdict, so `totals.counted` and
  `totals.blocking` are what the chip counts. `status` is the store's; `origin` is `declared` (a tool or
  a block) or `extracted` (the extractor's model); `promoted: true` when the person promoted it; `turn`
  is the anchor's (it moves with a declaration), `created_turn` never moves; `answer` (an answered
  ask's, 300 characters).
- `unconfirmed`: what the extractor read in the agent's prose and the agent did not declare (below), at
  most 20, newest first, the rest counted in `unconfirmed_more`; never among `open`.
- `closed`: the session's closed asks of the last 7 days, newest first, at most 15, with `how` and
  `turn` in R7's words in the text. `dismissed` keeps the older row shape for older callers: the asks
  the user dismissed in the last 7 days.
- The text: "Open asks for this session (turn 14):" with one line per row, then the unconfirmed ones
  with what to do about them, then "Closed in the last 7 days (raise one again only if it truly blocks
  you, with repeat_of):".

## parked_questions

`{ok, session_id, synthetic, questions, flag: "releasedToAgent", warnings, [note], [cold]}`; see
"Parked questions".

## Unconfirmed asks

What the extractor's model finds in a reply the agent declared nothing in is stored `unconfirmed`
(`store.js`: the model's level only as `levelHint`, no `level`), never counted and never among `open`.
Its handle is known to every tool. `declare_asks` with `repeat_of` naming it (or with its text) confirms
it: the writer makes it a declared ask under the same handle, with the agent's level, text and summary
(`effect: "confirmed"`). `resolve_asks` closes one that is not a real ask. Left alone, it lapses when the
next turn ends (`already_closed`, `how: "lapsed"`), unless the person has a parked question about it that is
still open; where the session names candidates at a prompt, once a note has named it (9604d73), or, not named,
one turn later (9d1ffae). The session's next real prompt carries a short note
naming the candidates (the hooks; `lib/asks-note-unconfirmed.txt`); the three tools list them as they
stand after the call.

## Everything in the JSON

Every result is `result(name, data)`: `structuredContent` is the whole answer, and the text is
`render(name, data)`, a function of the data alone (Asks.md 5.6, R8). In the real session behind
2026-12-07, the model received `structuredContent` alone, so every sentence that only the text carried
(the stalled writer, the cold file, pending handles, what to do next) never reached it. What the text
says beyond the rows has a field:

| Field | What |
|---|---|
| `warnings` | present on every result, empty or not: `[{code, text}]`, codes `writer_stalled`, `writer_behind`, `handles_pending`, `cold_unreadable`, `synthetic_session`, `not_checked`; `text` holds the whole sentences, the instruction to tell the user among them |
| `do_next` | `declare_asks`' closing instruction, one of the four fixed sentences above; on a refused call, "Call declare_asks again with a summary on every item." |
| `notes` | "quotes are checked against your reply when the turn ends, so keep them verbatim", a cut text or summary, an unknown kind, a malformed option dropped or an option's `leads_to` cut or left out (Asks.md 16), a checklist line dropped or cut and a checklist dropped (Asks.md 17), a checklist line's unknown type read as text (Asks.md 22), a recommendation not among the options, a `Q` handle |
| `explain` | why a call was refused |
| `effect`, `closed`, `suggestion`, `repeat_result` | what each row's bracketed tail says |
| `below_setting`, `setting` | on every `declare_asks` result (2026-12-07): the items the user's setting kept out, and `{threshold, below}` |
| `text_hints`, `turn_hints` | `declare_asks` only, present only when there is one (2026-12-07, `declare_asks` above): a code list on an item's row, and on the result |
| `still_open`, `still_open_more`, `still_open_rule` | `declare_asks` and `resolve_asks` (2026-12-10, Asks.md 18): the session's open asks of earlier turns, the count past the 8, and the rule (only when the list is not empty); none of the three with `asks.listBack` false |

Kept for older callers: `handles`, `repeats`, `rejected`, `notes`, `pointer`, `handoff`, `writer`,
`writer_status`, `call`, `event_id`, `replaces_turn` (always false), `items[].suggestion`; `resolved`,
`unknown`, `already_closed`, `event_ids`, `unchecked`, `cold`, `note`; `open`, `dismissed` and their rows'
`status`, `level`, `kind`, `text`, `turn`, `options`, `suggestion`, `recommended`, `answer`; `off: true`.
`tests/test_mcp.py` holds the text equal to `render(name, structuredContent)` on every call it makes.

## For the writer's maintainer (store.js)

The writer applies a `source: "tool"` event as a declaration (`store.js` `on_asks`'s declared path,
beside a block's; `docs/design/Asks.md` 3.3):

1. **Origin.** `origin: "tool"`, `quoteSource: "tool_unverified"` while `a.quote_verified === false`,
   else `"tool"`. The panel says "declared by the agent (tool)".
2. **Mid-turn.** An event with `tool_call` over 0 is a call during the turn: it settles nothing,
   lapses nothing and does not surface the chip. `replaces_turn` is never read, and nothing in
   `on_asks` deletes an item.
3. **A declaration changes a recorded ask.** The same turn and text: the same item (`same`). A
   `repeat_of` (an id), `repeat_of_handle` or the same key: an open or deferred ask is updated in place;
   an unconfirmed one is confirmed (`confirm`: the declaration's fields, no extractor's summary left,
   `origin` the declaration's, `levelHint` and `unconfirmedAt` gone, open, `confirmedTurn`,
   `confirmedAt`); an answered one reopens as it was; a closed one is raised again as a new item. A
   settle (a tool event at Stop) or a block leaves a closed ask of the same turn and text untouched; a
   mid-turn declaration raises it again. Since 14cfa66 a declaration that revises an item or settles onto
   it sets its `key` from the new text and its `origin` to the declaration's (one that reopens an answered
   ask, its `origin`): a later declaration of an older wording with no `repeat_of` is a new ask.
4. **`act` from the agent.** `resolve_asks` writes the panel's `act` event with `actor: "agent"`,
   `handle` and `turn` (and `note` when given); `on_act` resolves the item and sets `resolvedBy:
   "agent"`.
5. **`summary`** (2026-11-23). Every tool ask carries one. `on_asks` keeps it on a new item (cleaned
   again by `store.js` `cleanSummary`), a later event for the same item replaces it with a non-empty one
   and keeps it when the event has none, and `snapshot()` leaves it out.
5a. **`leads_to`** (Asks.md 16). An ask's `leads_to` becomes the item's `leadsTo` (`store.js` `optionsOf`: each
   label paired with its consequence before the labels' own filter, one line, cut at `LIMITS.leadsTo`, 120, the
   key left out when none has one). It follows `options`: an event with `options` replaces both (labels alone
   take an item's consequences away), one without keeps both, a model event sets neither, and `snapshot()`
   leaves it out, as the summary.
5b. **`checklist`** (Asks.md 17). An ask's `checklist` becomes the item's (`store.js` `checklistOf`: the lines
   cleaned again, 2 to `LIMITS.checklist`, each cut at `LIMITS.checklistLine`). An event that brings one replaces
   it, an empty list takes it away, one without the key (or with a single line) keeps it; a model event sets none,
   a parked question never has one, and `snapshot()` leaves it out, as the summary.
5c. **`checklist_types`** (Asks.md 22). An ask's `checklist_types` becomes the item's `checklistTypes`, right after
   `checklist` (`store.js` `checklistOf` returns `{hasList, checklist, types}`: each type paired with its line
   before the store's own cleaning, anything but `step`, `yesno` or `text` read as `text`, `types` null when every
   kept line is text). It follows `checklist`: an event that brings a checklist replaces the lines and their types
   together (lines with no typed one take the types away), an empty list removes both, one without the key (or
   with a single line) keeps both; a model event sets none, a parked question never has one, and `snapshot()` and
   `ledgr_extract.snapshot_copy` leave it out. The answer stays one draft (`N. done`, `N. yes`, `N. no`, `N.
   <words>`), so the answer sheet and the landing are unchanged.
6. **What the server reads back.** `snapshot()` writes each item's verdict (`state`, `counted`, `level`
   when it has one) and `threshold` at the top, and `asks[sid] = {next, closed}` per session that has
   issued an `A` handle (a cold session `next` only).

Ordering is unchanged. A tool event's `<ms>` file name is later than the turn's `prompt` and earlier
than its `pending`, `stop` and final `asks`. `on_stop` already puts the message uuid on every item
anchored to the turn that has none, tool asks included.

## The Stop hook (for the hook and extractor maintainer)

The agent calls `declare_asks` (or any ledgr tool), then ends its reply with the pointer line when the
tool returned one, and no block. At Stop, `ledgr_extract.extract()`:

- The turn file exists for this session and turn (any tool call marked it) and the reply has no valid
  non-empty block: `source: "tool"`, `gate: "tool"`, `replaces_turn: false`, no model call and no note,
  whatever the reply's length or `extract.mode`. Its asks are the file's entries not yet settled
  (`unsettled`; none: an empty list), each validated by itself (`tool_asks`: the limit of 20 is per
  call) with `known` = every handle of `session_asks`, quotes checked against the whole turn's assistant
  text (`last_assistant_message` is only the text after the last tool call, and the agent may have
  written the quoted sentence before calling `declare_asks`). A quote that does not verify is dropped,
  as it is for a block. An entry's `leads_to` goes back beside its labels (each label rebuilt as `{label,
  leads_to}` and read by the same validator, Asks.md 16), so the re-emit carries the consequences exactly when the
  declaration did; without that the writer, which replaces both with `options`, would drop them at every Stop.
  An entry's `checklist` goes back as it is (validated again with `checklist=True`), so the re-emit carries the key
  exactly when the declaration did, `[]` included; an entry without one re-emits none and the writer keeps the
  item's own. Its `checklist_types` go back with the lines (each typed line rebuilt as `{line, type}` and read by the
  same validator, Asks.md 22), so the re-emit carries the types exactly when the declaration did; types not as long
  as the lines (no server writes them so) are not trusted, and the lines settle alone.
- The result carries `settle` (the entries it re-emitted); the adapter (`claude_extract.py`) takes the
  key out, spools the `asks` event with the resolved `message_uuid`, then `settle_declared` marks those
  entries `settled: true` under the same lock. A second Stop of the turn (after a `!` reply, which starts
  a reply without a prompt) re-emits nothing already settled: its turn text may hold only the later
  reply, and a quote verified once is not checked again. An entry a later call replaced meanwhile stays
  unsettled. A `v: 1` file is re-emitted whole at every Stop, as before.
- A reply with a valid non-empty block as well: the block's event is the turn's (`source: "block"`, the
  newer statement); the tool's items stand as declared, their quotes unverified.
- In the writer the Stop's tool event (no `tool_call`) is the turn's own: it settles answered asks and
  lapses the candidates recorded before the turn's prompt that no declaration named and no open parked
  question is about.

## Instruction text (for its maintainer)

When this server is registered, the SessionStart instruction says: "If the ledgr `declare_asks` tool
is available, call it instead of writing the block, then end the reply with the pointer line it
returns." The server's own `instructions` field says the same for clients that show it. Since
2026-11-23 the server's `instructions`, the `declare_asks` description, the `summary` property's
description and both `lib/asks-instruction-*.txt` also carry one rule in one wording family: ledgr
exists to cut the back and forth and to clear what blocks the agent, never to hand work to the user, so
the agent first does all the task needs that it can do itself, declares only what is left that only
the user can give, never declares work it could do itself or asks the user to look up, verify or
summarise what it can, and gives each item a summary that stands on its own. It stops before a step
the task needs that cannot be undone and asks for a go-ahead, which is one of the things only the user
can give; a step beyond what it was asked is an offer, neither taken nor declared, a line of prose at most.
(Two reviews the same day: 7.1 found that the first wording forbade "check the DM link on your phone"
and left no door for a go-ahead before a destructive step; 10.1 found that the second, "a go-ahead
for such a step", also covered a step beyond the task, so an agent would declare a go-ahead for an
unrelated refactor.) Both `lib/asks-instruction-ledgr.txt` and `-both.txt` carry the `resolve_asks`
line: "When the user's message answers or drops an open ask (open_asks lists them with handles such as
A4), call resolve_asks with those handles before declaring anything new."

Since 2026-12-07 (Asks.md 8.2, 8.3) the two instruction files and the server's instructions say that
the pointer line is written only when a call returned it in this reply; that a second `declare_asks`
call adds to the first (`repeat_of` revises an item, `resolve_asks` withdraws it); and that what the
extractor reads in the agent's prose is kept unconfirmed and not counted, so the agent declares each
real one with `repeat_of` set to its handle and leaves or resolves the rest. The server's instructions
also say to act on every warning a result carries. The `declare_asks` description says that a second
call adds and to end with the pointer line only when the call returns one; the `repeat_of` property
names what it does to an open, an unconfirmed and a closed ask; the `resolve_asks` description names
its results and that it withdraws a declared item or closes an unconfirmed one; the `open_asks`
description names the states, who recorded each ask, the unconfirmed ones and the closed. Since 2026-12-10
(Asks.md 18.5, the list-back) both instruction files say, after the `resolve_asks` line, "Do the same, with a note
saying why, for an ask your own work has since made moot: you no longer need its answer. Never withdraw one because
it is old."; the server's instructions say "Withdraw an ask your own work has since made moot the same way, with a
note saying why: you no longer need its answer. Never withdraw one because it is old."; and the `resolve_asks`
description's "Never close an ask the user has not addressed" goes on ", unless your own work since means you no
longer need its answer: then withdraw it and say why in note". Since 2026-12-25 (Asks.md 22.3) both instruction files say, after the checklist sentence, "Mark a line step when the
user only does or checks it off, yesno for a yes-or-no question; one that needs words stays plain." Sizes: the
`ledgr` wording 884 words, `both` 822 (`wc -w`; 860 and 798 before the typed lines' sentence, 829 and 767 before the list-back's sentence, 828 and 766 before the checklist's lines got their own field, 757 and 695 before the checklist rule, 687 and 625 before the plain-words rule, 596 and 534 before 2026-12-07); the server's
instructions 2,519 characters (474 words; 2,362 and 443 before the list-back's sentence), inside the 4,096 Claude
Code keeps and over the 2,048 it kept before v2.1.296, where its last sentences would be cut (`test_mcp.py` holds
it under 4,096); the
`declare_asks` description 1,368 characters (1,378 before the checklist's lines got their own field, 1,268 before the checklist sentence), `resolve_asks` 674 (572 before the list-back; held under 700), `open_asks` 397. A running session gets
the new wording at its next SessionStart (a new session, `/clear`, resume or compact), and the server's
texts after `/mcp` or a resume; the hooks print a wording again only when the mode changes.

## Parked questions

The store has no release flag yet. `parked_questions()` returns `[]` with a note until one exists, and
needs no change once it does. The expected shape, on a human item (`direction: "human_to_agent"`):

- `releasedToAgent: true` and `releasedAt: <ms>`, set and cleared by the panel through the usual act
  event: `{type: "act", session_id, item, action: "release" | "withhold"}`.
- `snapshot.json` copies items whole, so the flag reaches the server without a writer change.
- Listed: this session's released questions with status `open` or `deferred`, as `{handle, text, kind,
  turn, quote, released_at}`.

## Other agents

Any MCP client works. Identity needs `HC_TERMINAL_ID` in the server's environment, which an agent
started in a Herdr pane passes on if its client hands its environment to stdio servers. Outside
Herdr, `LEDGR_TERMINAL=<name>` stands in. Without a hook adapter mapping the terminal, the asks go to
the synthetic session `herdr:<t>`. The panel shows that session and its turns follow Herdr's agent
status, but no turn text exists, so quotes stay unverified. Codex
(`~/.codex/config.toml` `[mcp_servers.ledgr] command = "/opt/homebrew/bin/python3"`, `args = ["-I",
"-B", "<abs>/ledgr_mcp.py"]`) and Gemini CLI (`mcpServers` in `settings.json`) register it the same
way. Both are unverified. A client that strips the environment (Claude Code with
`CLAUDE_CODE_MCP_ALLOWLIST_ENV=1`) leaves the server with no terminal id, so no tools appear.

## Protocol

Newline-delimited JSON-RPC 2.0. The server supports both protocol eras, because Claude Code's v2 MCP
runtime first probes stdio servers for revision 2026-07-28, and the v1 runtime (`MCP_SDK_GENERATION=v1`,
`MCP_PROTOCOL_NEGOTIATION=legacy`) uses the older handshake:

- Legacy: `initialize` answers the requested version when it is 2025-11-25, 2025-06-18, 2025-03-26 or
  2024-11-05, and otherwise answers 2025-11-25. Then `notifications/initialized` and `ping`.
- 2026-07-28: `server/discover`. Every request carries `_meta` `io.modelcontextprotocol/protocolVersion`
  and `clientCapabilities`; a missing `clientCapabilities` is -32602. Results carry `resultType:
  "complete"` and `serverInfo` in `_meta`. An unknown version is -32022 with `{supported, requested}`.
- Both: `tools/list` and `tools/call`. An unknown method is -32601, an unknown tool -32602, bad JSON
  -32700, and an invalid request -32600. Notifications and client responses get no answer. A batch is
  answered with an array. Tool failures come back as `isError` results, so the model can correct
  itself.
- Stdout carries protocol messages only: the server keeps a private copy of fd 1 and points fd 1 at
  stderr. The log is `ledgr-data/log/mcp.log`.

## Tests

`tests/test_mcp.py` (387 checks, in `tests/run-all.sh`) spawns the server over real stdio with a
scratch `LEDGR_DATA` and covers the following:

- both handshakes, `tools/list`, the error codes, a batch;
- a valid declaration and its event;
- the summary (2026-11-23): the schema (required, no `maxLength`) and the rule's wording in the
  instructions and descriptions; a call with an item whose summary is missing, blank or not a string
  refused whole (nothing spooled, the items named, one not a string said so, an earlier call of the
  turn said to stand, U+FEFF alone as none, the two sentences); one cleaned (CR LF, blank-line
  runs, outer space) and one cut at 1,000 with a note, on the event and the turn file; `tool_asks`
  carrying both through unchanged, and none from an older declaration; an off space answering off
  before asking for one; `snapshot_copy` leaving it out. The test client adds a summary to every other
  section's items (`Client.call`, unless `raw`);
- plain words (`plain_words_section`) and the checklist (`many_asks_section`): each id form and the hint a text or
  summary gets, none for a plain one, an id in brackets after the name, a handle, a version or a lower-case id; the
  notes word for word and in the rendered text; a revision with `repeat_of` with no hint; four asks in one call,
  three in a turn, two calls of two, one of four resolved and an item the setting kept out for `many_asks`; the
  `text` and `summary` descriptions and the sentence in the `declare_asks` description (under 2,048 characters);
- a checklist as separate lines (`checklist_section`, Asks.md 17): `checklist_of` (none, an empty list, not a
  list, lines squashed, a line not a string or blank dropped, a single line dropped, the cut at 160 in code points,
  the first 8), `validate` with and without `checklist`, the schema word for word, the server's notes, rows,
  rendered tails, event and turn file, `tool_asks` carrying it through (an older entry without one), `snapshot_copy`
  leaving it out, and a checklist's answer landing whole through `ledgr_landing`;
- typed checklist lines (`typed_checklist_section`, Asks.md 22): `checklist_of`'s object form, a mixed list, every
  line text giving the plain reading, every malformed entry and an unknown type (another word, another case, a
  number, a list; its value cut at 40), the types following a dropped and a cut line and the first 8, a dropped
  checklist with none; `validate` with and without `checklist`; the schema's `items` word for word (no enum, no
  length), the field's description at 435 characters; the server's notes, rows (unchanged), event, turn file,
  `tool_asks` carrying the types through (an older entry without them, types not as long as the lines),
  `snapshot_copy` leaving `checklistTypes` out;
- rejected items, and every item rejected;
- the gate's mark: `resolve_asks` alone makes the turn file with no asks, `open_asks` and
  `parked_questions` mark it too, `tool_declaration` finds it and `extract()` makes no model call; a
  declaration after the marks keeps them;
- the turn file `v: 2`: a second call adds (all handles open, `turn_declared` and the pointer counting
  the whole turn), an empty call spools nothing, a pending handle filled at the next call, `resolve_asks`
  withdrawing an entry, a text declared again after the person's Done (`raised_again` under a new handle,
  a fresh entry, the closed one withdrawn, the pointer counting the new one, the Stop re-emitting it
  alone), the Stop re-emitting the unsettled entries once and `settle_declared` marking
  exactly those, a second Stop re-emitting nothing, a `v: 1` file;
- repeats by text and by handle, and each item's `effect` (`revised`, `confirmed`, `same_turn`,
  `raised_again` with `closed`, `new` with `repeat_result`);
- where a handle is looked up (`session_asks`, `lookup_handle`, `archive_lookup` within its bounds,
  `closed_entry`, `closed_how`) and `resolve_asks`' result per handle, a second resolve of one handle
  reading `already_closed` from the closed list;
- the unconfirmed asks: `snapshot_copy` and `verdict` on them, `unconfirmed_rows`, each tool's list and
  its cut (8, 20), `repeat_of` and the text of a candidate;
- `open_asks`' rows, order, the 40 and `totals`; `parked_questions` without and with the flag;
- every result's text equal to `render(name, structuredContent)`, with `warnings`, on every call (Asks.md
  5.6); the four `do_next` sentences and the refusal's;
- handles through a fake writer that writes what `snapshot()` writes (resolved items leave `items` and
  enter `asks[sid].closed`, `next`, and, since 14cfa66, each item's verdict, `state`, `counted` and
  `level`, as `snapshot()` writes them); until 2026-12-07 it kept resolved items, which let the suite pass on what
  production could not do;
- the writer not applying events (2026-11-19): behind (not waited for, said as behind), stalled by the
  spool (ok, not an error, `writer: "stalled"`, `writer_status` with the numbers, the warning that says
  the items are queued and to tell the user and list them), an old event while `store.json` moves on
  (waited for as usual), `resolve_asks` stalled and behind, and by the claim in a scratch `shared.json`,
  counted only when an event waits; `WRITER_STALL_S` agrees with `writer.js` `PASS_STUCK_MS`; the
  instructions' sentence and their length under 4,096;
- the no-map fallback, and the map appearing later;
- a live other owner, a child agent, a dead owner, another config folder;
- `LEDGR_INNER`, no terminal id, `LEDGR_TERMINAL`;
- disabled spaces: all four tools off by the record's `ledgr_off`, by the record's `space` in
  `spaces.disabled` (no `ledgr_off`), by the map entry's space, and for a synthetic session by a live
  lookup (a fake `hc`), each writing nothing and logging one line; the same server back on records
  as before;
- cold sessions (retention Phase 2), in process and over stdio with a fake writer that thaws and holds:
  `session_items` from the snapshot and from a cold file (each of the snapshot's filters), every
  unreadable case, `open_asks`, `declare_asks` and `resolve_asks` warm, cold, thawed and held (ok,
  `writer: "held"`, `cold`, the warning, the pointer; `resolve_asks` by handle, `item: null`), a resolved
  ask of a cold file reading `already_closed`;
- the user's setting (`below_setting_section`, 2026-12-07): the accessors, `drop_recorded`, a block through
  `extract()` with drop, with fold and at the snapshot's threshold, and the server with a recording fake writer
  (a mixed call, an all-below call, one after a counted call, a confirm and a raise-again held beside a revise
  applied, a refusal, fold); and that every `declare_asks` result of the whole suite carries both fields; since
  9604d73 `hold_threshold`, a block and the tool at a `config.json` threshold the snapshot lags in both
  directions, a block's revise exemption by the recorded ask's status, `repeat_of` and `resolve_asks` with `A021`;
- the list-back (`list_back_section`, Asks.md 18, 2026-12-10): `still_open_rows` (which asks, `createdTurn` and not
  the anchor's turn, the order, at threshold `blocking`), `still_open_of` (the rows, the exclusions, the cut at 100,
  the 8 and the count of the rest), `still_open_lines`, `asked_turn`; both tools with a fake writer applying (an ask
  of this call, one revised this turn, one resolved by the call and one asked this turn not listed; each row's keys;
  `totals`, `notes` and `turn_declared` unchanged; the text's heading, lines and rule before `do_next` and the
  pointer, the pointer last; `open_asks` with no such key) and with no writer (the handles pending: the revised ask
  and the resolved one still left out); twelve open asks; none; a cold file that cannot be read; `asks.listBack`
  false, and only exactly false; the instructions' and the `resolve_asks` description's words;
- stdout purity, exit on EOF, no bytecode, the log.

```sh
python3 -I -B tests/test_mcp.py
```

Always with `-I -B`: the suite fails ("no bytecode in the mod folder") on any `__pycache__` or `.pyc`
under `bin/`, which a run of a `bin/lib` module without `-B` leaves there.
