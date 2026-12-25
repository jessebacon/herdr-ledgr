// ledgr identifiers as a person reads them. "A9" read as "asks-9" and "t3" as "turn 3", so
// everything the panel and the capture box show uses words: "Ask 9", "Question 1", "Pin 4", "pane t3",
// "branch of Question 1". The short forms stay in every machine format, unchanged: the answer sheet's
// "A9: ..." lines, the confluence and answer markers, `[A9]` / `[Q1]` refs in a prompt, the lead-ins
// the person types, store keys and hc names (br-q1-c51e). Pure; not an engine file (the writer
// never shows text).

// "A9" -> "Ask 9", "Q1" -> "Question 1", "P4" -> "Pin 4"; anything else as it is.
export function handleWords(handle) {
  const m = /^([AQP])(\d+)$/.exec(String(handle ?? ""));
  if (!m) return handle ? String(handle) : "?";
  return `${{ A: "Ask", Q: "Question", P: "Pin" }[m[1]]} ${m[2]}`;
}

export const itemWords = (it) => handleWords(it?.handle);

// A Herdr terminal address as a secondary word: "pane t3" (never a bare "t3").
export const paneWords = (t, none = "its pane") => (t ? `pane ${t}` : none);

// The trunk, with its pane when known: "the trunk (pane t3)".
export const trunkWords = (t) => (t ? `the trunk (pane ${t})` : "the trunk");

// Where an item came from.
export function originWords(origin) {
  return {
    extract_model: "found by the extractor",
    extract_block: "declared by the agent",
    tool: "declared by the agent (tool)",
    capture: "parked by you",
    btw: "parked by you (/btw)",
  }[origin] ?? (origin ? String(origin).replace(/_/g, " ") : "");
}

// Who closed an item (its `resolvedBy`), for the Closed list: "resolved by its branch" (the panel adds
// the branch's name), "closed by the agent" (resolve_asks), "answered by you" (the answer took: the
// agent's next reply did not raise it again). None (the person's Done) has no words.
export function resolvedByWords(by) {
  return { branch: "resolved by its branch", agent: "closed by the agent", answer: "answered by you" }[by] ?? null;
}

// Why a dismissed item was closed, when it was not the person's own Not needed: "cleared" (the
// questions lane's Clear N, store.js on_clear_questions), "not confirmed" (a candidate the agent never
// declared and the person never promoted, closed when the next turn ended: store.js lapse, 2026-12-07). None
// for Not needed.
export function dismissedByWords(by) {
  return { clear: "cleared", lapse: "not confirmed" }[by] ?? null;
}

// ── the list's rows of the asks in a turn's group (2026-12-08, chartr P-0011; Detail.md 11) ──────────
// Such a row shows the request alone (a card when it blocks, one line otherwise): its level, kind, handle and
// state leave the surface for its tooltip, which opens with them in words (askRowWords: "Blocking, a decision.
// Ask 15, open"; no level, for an ask whose only level is the extractor's guess: its kind first), and for its accessible name,
// which puts the request first (askRowName). The tick says why it is there: an answer typed or picked that the
// turn's sheet will carry (TICK_DRAFTED, the board's words), or one the sheet already took to the agent
// (TICK_SENT). A checklist's segments say how many of its lines are answered (checklistBarWords, as the rail's
// bar says its asks). turn (2026-12-10, Detail.md 19): named after the handle when the row carries its turn tag
// ("Blocking, a decision. Ask 15, turn 17, open"), so the tooltip and the accessible name say what the tag says.
export function askRowWords({ level = null, kind = null, handle = null, turn = null, state = null } = {}) {
  const up = (s) => (s ? `${s[0].toUpperCase()}${s.slice(1)}` : s);
  const said = Object.prototype.hasOwnProperty.call(KIND_WORDS, String(kind)) ? KIND_WORDS[kind] : kind ? String(kind) : null;
  const what = level ? [up(level), said].filter(Boolean).join(", ") : up(said);
  const facts = [handle ? handleWords(handle) : null, turn != null ? turnTagWords(turn) : null, state].filter(Boolean).join(", ");
  return [what, facts].filter(Boolean).join(". ");
}
// A row's turn tag (2026-12-10, Detail.md 19): the turn the ask was made in, drawn small and dim at the right of the row
// when the listed asks come from more than one turn; its tooltip says when.
export const turnTagWords = (turn) => `turn ${turn}`;
export const turnTagTip = (turn) => `Asked at turn ${turn}`;
export function askRowName(text, head) {
  const t = String(text ?? "").trim();
  if (!t || !head) return t || head || "";
  return `${t}${/[.?!…:]$/.test(t) ? "" : "."} ${head}`;
}
export const TICK_DRAFTED = "Answered, not pasted yet";
export const TICK_SENT = "Answered, sent to the agent";
export const checklistBarWords = (n, of) => `${n} of ${of} answered`;

// ── the paste block and the quiet line (2026-12-08, chartr P-0013; Detail.md 12; one block for the list since
// 2026-12-10, section 19) ──────────────────────────────────────────────────────────────────────────────
// The paste block under the list's asks says nothing beside its button: its bar's name and tooltip say how many of
// the asks drawn there are answered (sheetBarWords, as the rail's bar says it), and the button is the dialog
// rail's own (primaryPasteWords, PRIMARY_KEYCAP; its name stageLabels(paste).sheet(n)), its tooltip what a click
// does and how (sheetButtonTip), or, with nothing to paste, why (SHEET_NOTHING).
export const sheetBarWords = (n, of) => `${n} of ${of} answered`;
export const sheetButtonTip = (n, terminal = null, paste = true) => {
  const L = stageLabels(paste);
  return `${L.sheet(n, terminal)} (${FRAME_KEYS.paste}): ${L.how}`;
};
export const SHEET_NOTHING = "No answer waiting to paste: open an ask to type one or pick an option";
// The quiet line at the bottom of ASKED OF YOU: what is behind it, each part with its count, in the order its folds
// are drawn ("1 unconfirmed · 3 closed"; a part with none is not said). Opened, a fold line per part that has some
// (quietFoldWords: "closed (3)"), each with its tooltip. Since 2026-12-10 (Detail.md 19) the asks below the threshold
// are one of its parts ("2 below threshold"), the fold each turn's group ended with before.
export const QUIET_PARTS = Object.freeze(["unconfirmed", "below", "older", "deferred", "closed", "archived"]);
const QUIET_SAID = Object.freeze({ unconfirmed: "unconfirmed", below: "below threshold", older: "older than a day", deferred: "deferred", closed: "closed", archived: "archived" });
export function quietLineWords(counts = {}) {
  return QUIET_PARTS.map((k) => [k, Math.max(0, Math.floor(Number(counts?.[k]) || 0))]).filter(([, n]) => n > 0)
    .map(([k, n]) => `${n} ${QUIET_SAID[k]}`).join(" · ");
}
export const quietFoldWords = (key, n) => `${QUIET_SAID[key] ?? key} (${Math.max(0, Math.floor(Number(n) || 0))})`;
export const QUIET_TIP = "Out of the way: the extractor's unconfirmed guesses, the asks below the threshold, suggestions and parked questions untouched for over a day, deferred and closed items, and the archive. A click shows or hides them.";
export const QUIET_FOLD_TIPS = Object.freeze({
  older: "Suggestions below the threshold and parked questions untouched for over a day",
  deferred: "Put off until later: each comes back on its own",
  closed: "Done, answered, not needed, cleared, closed by the agent or a branch, or not confirmed; each one's dialog can reopen it",
});

// ── candidates (2026-12-07, docs/design/Asks.md 7.2, 7.3) ──────────────────
// What ledgr's extractor read in the agent's prose and the agent did not declare: an `unconfirmed` item,
// never counted. The fold at the bottom of ASKED OF YOU, its tooltip; the dialog's first section (level: the
// one Promote would give it, listing.js promoteLevel); a lapsed one's RESULT line; the row's and the
// dialog's Promote tooltip; what stands where an answer box would be.
export const unconfirmedLineWords = (n) => `unconfirmed (${n})`;
export const UNCONFIRMED_TIP = "Read by the extractor in the agent's prose, not declared: not counted. Promote makes one an open ask; the rest close as not confirmed when the next turn ends.";
export const unconfirmedWords = (level) => `ledgr's extractor read this in the agent's reply; the agent did not declare it, so it does not count. Promote makes it an open ask (${level}). It closes as not confirmed when the next turn ends.`;
export const lapsedWords = (turn) => `Not confirmed${turn ? ` at turn ${turn}` : ""}; Reopen brings it back as an open ask.`;
export const unconfirmedPromoteTip = (level) => `Make it an open ask (${level}): it leaves the unconfirmed line and counts on the chip`;
export const PROMOTE_TO_ANSWER = "Promote it to answer it";
export const unconfirmedNoAnswerWords = (it) => `${itemWords(it)} is unconfirmed: promote it to answer it.`;

// The two choices of a confirm that names no options (2026-12-08, docs/design/Asks-UX.md 5.3; listing.js
// choicesOf): the dialog draws them as its option chips, and a pick makes the word the answer, as an option's.
export const YES_NO = Object.freeze(["Yes", "No"]);

// The questions lane's Clear button (two clicks): "Clear 3"; armed, "Clear 3 questions? 1 branched
// kept"; after, "3 questions cleared, 1 branched kept". The kept part only when something is kept.
const qs = (n) => `${n} question${n === 1 ? "" : "s"}`;
export const clearLabel = (n) => `Clear ${n}`;
export const clearConfirm = (n, kept = 0) => `Clear ${qs(n)}?${kept ? ` ${kept} branched kept` : ""}`;
export const clearedWords = (n, kept = 0) => `${qs(n)} cleared${kept ? `, ${kept} branched kept` : ""}`;

// ledgr off in a space (config.json spaces.disabled): the session menu's toggle for the focused pane's
// space, and the state the panel and the capture box show there.
export const OFF_HERE = "ledgr is off in this space";

// The writer's health on the panel's status line, from its claim (writer.js claim: `fault` while
// store.json cannot be written, `failed` = the events it moved to ledgr-data/spool/failed because
// their apply threw; since 2026-11-19 `stall`, the watchdog's last finding, and `pass`, the step the
// writer waited in at its last beat). In order: stuck now (restarting, or an event the passes do not
// apply), a save fault, no progress by the claim's own pass (an engine copy without the watchdog), a
// restart in the last STALL_SHOWN_MS; then the failed events.
export const WRITER_STUCK_MS = 90000;      // writer.js PASS_STUCK_MS (test_writer.mjs checks they agree)
// No claim holds the role (the panel's status line, 2026-11-19 review): the panel looks for a writer itself.
export const NO_WRITER = "ledgr writer: none holds the role, so new events wait in the spool; this panel takes it over in a few seconds";
export const STALL_SHOWN_MS = 600000;      // a restart the writer came back from stays said this long
export const failedEventsWords = (n) => `${n} event${n === 1 ? "" : "s"} failed, see spool/failed`;
// "20 s", "4 min", "3 h 12 min": how long something waited (writer.js says it the same way, spool.js spanWords).
export function waitWords(ms) {
  const s = Math.max(0, Number(ms) || 0) / 1000;
  if (s < 10) return `${Math.round(s * 10) / 10} s`;
  if (s < 120) return `${Math.round(s)} s`;
  const m = Math.round(s / 60);
  return m < 120 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}`;
}
export function writerHealthWords(w, now = Date.now()) {
  if (!w || typeof w !== "object") return null;
  const out = [];
  const st = w.stall && typeof w.stall === "object" ? w.stall : null;
  const step = (s) => String(s ?? "?").slice(0, 120);
  const sinceStep = w.pass && Number(w.pass.since) ? now - Number(w.pass.since) : 0;
  if (st && !st.ok) {
    out.push(st.kind === "spool"
      ? `ledgr writer: ${step(st.name ?? "a spool event")} has waited ${waitWords(st.ms)} in the spool and is not applied (log/writer.log)`
      : st.retryAt
        ? `ledgr writer stuck in ${step(st.step)}: ${st.tries} restarts in a row did not help; it tries again in ${waitWords(Number(st.retryAt) - now)}, or relaunch Herdr (log/writer.log); new events wait in the spool`
        : `ledgr writer stuck ${waitWords(st.ms)} in ${step(st.step)}; restarting it (log/writer.log); new events wait in the spool`);
  } else if (w.fault) out.push(`ledgr writer: ${String(w.fault).slice(0, 200)}; new events wait in the spool`);
  else if (sinceStep > WRITER_STUCK_MS) out.push(`ledgr writer: no progress for ${waitWords(sinceStep)} (in ${step(w.pass.step)}); new events wait in the spool`);
  else if (st?.ok && now - Number(st.back ?? st.at) < STALL_SHOWN_MS) {
    out.push(`ledgr writer restarted ${agoWords(st.back ?? st.at, now)} after ${waitWords(st.ms)} stuck in ${step(st.step)} (log/writer.log)`);
  }
  const n = Math.max(0, Math.floor(Number(w.failed) || 0));
  if (n) out.push(failedEventsWords(n));
  return out.length ? out.join(" · ") : null;
}
export const spaceToggleWords = (off, here = true) => `ledgr ${off ? "on" : "off"} in ${here ? "this space" : "that space"}`;

// A branch by what it is for: "branch of Question 1". Its hc name (br-q1-c51e) is the short id
// shown beside it, small.
export const branchWords = (item) => `branch of ${item ? itemWords(item) : "a question"}`;

// A session by its name; the id prefix only when it has none.
export const sessionWords = (s) => s?.sessionName || s?.repo || (s?.sessionId ? `session ${String(s.sessionId).slice(0, 8)}` : "no session");

// The three actions that stage a message for a prompt (the answer sheet, one answer, the
// confluence), by ui.pasteIntoPrompt: "Paste …" when on (nav.js stageIntoPrompt pastes it, never
// sends it), the older "Copy …" / "Send to trunk" when off (clipboard plus focus). `quick`: the list
// row's own button for an answer that is ready (docs/design/Detail.md 1.4).
export function stageLabels(paste) {
  const n_ = (n) => `${n} answer${n === 1 ? "" : "s"}`;
  return paste
    ? { sheet: (n, t) => `Paste ${n_(n)}${t ? ` into ${paneWords(t)}` : ""}`, one: "Paste answer", send: "Paste into trunk",
        again: "Paste confluence again", againMenu: "Paste the confluence again", how: "pasted into the prompt, never sent", ask: "Ask here", quick: "Paste" }
    : { sheet: (n, t) => `Copy ${n_(n)}${t ? ` for ${paneWords(t)}` : ""}`, one: "Copy answer", send: "Send to trunk",
        again: "Copy confluence again", againMenu: "Copy the confluence again", how: "clipboard + focus the pane; nothing is typed", ask: "Copy to ask here", quick: "Copy" };
}

// ── the ask's frame (2026-12-08, docs/design/Asks-UX.md 3; Detail.md 9) ──────────────────────────
// Its surface carries no word of its own but the primary button's; every icon-only control has its word as its
// accessible name, and as its tooltip with its key when it has one. FRAME_WORDS: the names; frameTip: the tooltip.
export const FRAME_WORDS = Object.freeze({ done: "Done", defer: "Defer", dismiss: "Not needed", ask: "Ask about this", more: "More",
  prev: "Previous ask", next: "Next ask", close: "Close", paste: "Paste the answers", rail: "Asks of you" });
export const FRAME_KEYS = Object.freeze({ prev: "⌘↑", next: "⌘↓", close: "Esc", paste: "⌘Enter" });
export const frameTip = (k) => (FRAME_KEYS[k] ? `${FRAME_WORDS[k]} (${FRAME_KEYS[k]})` : FRAME_WORDS[k] ?? "");
// What More holds that no icon does (the actions today's dialog had as buttons or under ⋯): the text copied whole.
export const COPY_TEXT = "Copy the text";
// The kinds as a person says them (the tile's tooltip).
export const KIND_WORDS = Object.freeze({ confirm: "a yes or no", decide: "a decision", provide: "something to give", do: "something to do", review: "something to review" });
const cap = (s) => (s ? `${s[0].toUpperCase()}${s.slice(1)}` : s);
// The tile's tooltip and name: the level and the kind, then the handle, the turn and where it came from, after a
// stop rather than in brackets, since an origin's words may hold brackets of their own (the frame's review fix 8: no
// nested brackets). "Blocking, a yes or no. Ask 25, turn 12, declared by the agent (tool)"; no level (a candidate):
// "Unconfirmed, …".
export function tileWords({ level = null, kind = null, handle = null, turn = null, origin = null } = {}) {
  const said = Object.prototype.hasOwnProperty.call(KIND_WORDS, String(kind)) ? KIND_WORDS[kind] : kind ? String(kind) : null;
  const what = [cap(level ?? "unconfirmed"), said].filter(Boolean).join(", ");
  const facts = [handle ? handleWords(handle) : null, turn != null ? `turn ${turn}` : null, originWords(origin) || null].filter(Boolean).join(", ");
  return facts ? `${what}. ${facts}` : what;
}
// A rail entry's tooltip and name: the ask whole, then its handle, its turn (2026-12-10, Detail.md 19: the rail lists
// every turn's asks), level and state, and "current" on the one shown.
export function railEntryWords(text, { handle = null, turn = null, level = null, state = null, current = false } = {}) {
  const facts = [handle ? handleWords(handle) : null, turn != null ? turnTagWords(turn) : null, level, state, current ? "current" : null].filter(Boolean).join(", ");
  const what = String(text ?? "").trim();
  return facts ? `${what} (${facts})` : what;
}
// The rail's name (its accessible name), by what it holds (detailing.js railOf's lane, the frame's review fix 8): in
// ASKED OF YOU its asks, every turn's since 2026-12-10 (Detail.md 19; "This turn's asks" before), else the asks of the
// fold it was opened from (listing.js laneOf's lanes; "below", the asks below the threshold, since then too).
const RAIL_NAMES = Object.freeze({ asks: FRAME_WORDS.rail, below: "Asks below the threshold", unconfirmed: "Unconfirmed asks", closed: "Closed asks",
  archive: "Archived asks", deferred: "Deferred asks", older: "Asks older than a day" });
export const railNameWords = (lane) => (Object.prototype.hasOwnProperty.call(RAIL_NAMES, String(lane)) ? RAIL_NAMES[lane] : FRAME_WORDS.rail);
// The rail's bar (its name and tooltip): how many of the rail's asks are done (detailing.js railDone), said by what
// done means there: answered, or closed in a fold of closed asks (CLOSED, the archived rows), where an ask closed as not
// needed is done but not answered.
export const railBarWords = (n, of, lane = "asks") => `${n} of ${of} ${lane === "closed" || lane === "archive" ? "closed" : "answered"}`;
// The primary button's words when it pastes the turn's answers: "Paste 3" (ui.pasteIntoPrompt off: "Copy 3"); its key
// as a keycap beside them.
export const primaryPasteWords = (n, paste = true) => `${paste ? "Paste" : "Copy"} ${n}`;
export const PRIMARY_KEYCAP = "⌘↵";
export const NOTHING_TO_PASTE = "Type an answer or pick an option first";
// The rail's toggle (2026-12-09, Detail.md 18): an icon at the left end of the ask's header whose name and tooltip say
// what a click does, by what the rail holds (railNameWords): "Show asks of you", "Hide asks of you" ("this turn's asks"
// before 2026-12-10, Detail.md 19); for a fold's rail its own name, "Show closed asks", "Hide asks older than a day".
export const RAIL_TOGGLE_WORDS = Object.freeze({ show: "Show", hide: "Hide" });
export function railToggleWords(lane, shut) {
  const n = railNameWords(lane);
  return `${shut ? RAIL_TOGGLE_WORDS.show : RAIL_TOGGLE_WORDS.hide} ${n.charAt(0).toLowerCase()}${n.slice(1)}`;
}

// ── the ask's body (2026-12-08, chartr P-0006; Asks-UX.md 3; Detail.md 10) ──────────────────────────
// No section label on its surface: the agent's explanation, its quote in one line, the body (a choice's options, a
// checklist's lines) and the answer field. What a label or the hint under the old box said is in a tooltip here.
// field: the answer field's placeholder (and its icon's name); attach: the attach control's name; quote: the quote
// line's icon; reply / replyOpen: the chevron that opens and closes the whole reply under the quote line; the
// reply's own controls once it is open (around, whole, and the three Copy actions).
export const BODY_WORDS = Object.freeze({ field: "Add to your answer", attach: "Attach an image", quote: "The agent's words",
  reply: "Show the whole reply", replyOpen: "Hide the reply", around: "around", whole: "whole",
  copyReply: "Copy the reply", copyQuote: "Copy the quote", copySummary: "Copy the explanation" });
// A choice's cards (2026-12-08, chartr P-0007; Asks-UX.md 3 part 3; Detail.md 13): on the surface only the option's
// label and what choosing it leads to. recommended: the star's name and tooltip; picked: the tick's, on the picked
// card. cardName: a card's accessible name, everything its look says (the label, its consequence, the star, the
// tick). pickNoRoom: the status line when a pick would take the answer past its limit (nothing is changed then).
export const CARD_WORDS = Object.freeze({ recommended: "Recommended by the agent",
  picked: "Picked: the first line of your answer. Click the card again to take it back." });
export const cardName = (label, { leads = "", recommended = false, picked = false } = {}) =>
  [`${label}${leads ? `: ${leads}` : ""}`, recommended ? CARD_WORDS.recommended : "", picked ? "Picked" : ""].filter(Boolean).join(". ");
export const pickNoRoom = (label, max) => `“${label}” not picked: your answer would pass ${max} characters. Shorten what you typed first.`;
// A checklist's rows (2026-12-08, chartr P-0008; Asks-UX.md 3, "The body for a checklist"; Detail.md 14): on the
// surface only the checklist's lines and what is typed in their fields. CHECK_WORDS: a row's mark's name and tooltip,
// the tick (filled) or the ring (empty). checkRowName: a row's accessible name, its line, then whether it is
// answered. checkNoRoom: the status line when what a row's field holds would take the whole answer past its limit
// (the field goes back to what the answer holds). The segments under the title say how many lines are answered as
// the list's do (checklistBarWords).
export const CHECK_WORDS = Object.freeze({ filled: "Answered", empty: "Not answered yet" });
// word (2026-12-25, Detail.md 21): what to say in place of "Answered" or "Not answered yet" (a step's STEP_WORDS, a
// yes-or-no's pick).
export const checkRowName = (line, filled, word = null) => {
  const t = String(line ?? "").trim(), w = word ? String(word) : filled ? CHECK_WORDS.filled : CHECK_WORDS.empty;
  return t ? `${t}${/[.?!…:]$/.test(t) ? "" : "."} ${w}` : w;
};
export const checkNoRoom = (max) => `Not added: your answer would pass ${max} characters. Shorten what you typed first.`;
// A checklist row that is ticked or picked (2026-12-25, Detail.md 21.1): on the surface only the line, the step's
// checkbox (a square, then the tick) and a yes-or-no's two buttons (YES_NO's words). STEP_WORDS: the checkbox's name and
// tooltip, what a click does (tick, untick) or, on a row that takes no click, what it shows (done, open).
// yesNoWords(label, picked, live): a Yes or No button's name and tooltip.
export const STEP_WORDS = Object.freeze({ tick: "Mark done", untick: "Done: click to undo", done: "Done", open: "Not done yet" });
export const yesNoWords = (label, picked, live = true) => {
  const l = String(label ?? "");
  if (picked) return live ? `${l}, picked: click again to take it back` : `${l}, picked`;
  return live ? `Answer ${l.toLowerCase()}` : l;
};
// The answer field's icon's tooltip: what the old hint under the box said, less the image's (the attach control's).
// Since 2026-12-10 (Detail.md 19) ⌘Enter pastes every answer waiting, whatever its turn, so the tooltip names no turn.
export const fieldTip = (paste = true) => `${BODY_WORDS.field}: what you type, or the option you pick, is your answer. ⌘Enter ${paste ? "pastes" : "copies"} every answer waiting, whatever its turn (Enter starts a new line); answers reach the agent only that way, and Done only records it here.`;
// The attach control's tooltip (the clipboard's image, as Paste image did; the other ways an image arrives).
export const attachTip = (busy = false) => (busy ? "Attaching…"
  : "Attach the image on the clipboard: saved as a PNG in ledgr-data/attachments/ and named in the answer. ⌘V in the box does the same when the clipboard holds no text; pasting or dropping an image file attaches it too.");

// ── pins (docs/design/Pins.md 4.7) ──────────────────────────────────────
export const pinsWords = (n) => `${n} pin${n === 1 ? "" : "s"}`;
export const PINS_EMPTY = "No pins in this session. Select a passage in the agent's pane, ⌘J, then ⌘S.";
export const pinsSearchEmpty = (q, n) => `No pin matches “${q}” in ${n} session${n === 1 ? "" : "s"}.`;
export const pinsSelectedWords = (n) => `${n} selected`;
export const askAboutPinsWords = (n) => (n === 1 ? "Ask about this pin…" : `Ask about these ${n} pins…`);

// A pin's passage as one short line: whitespace collapsed, cut at n characters with "…".
export function pinHead(text, n = 40) {
  const s = String(text ?? "").replace(/\s+/g, " ").trim();
  return s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s;
}

// Where a pin came from, seen from the shown session `here` (its id): "this session", else that
// session's name (from the pin's own `source`, so a forgotten session still has one).
export const pinSourceWords = (pin, here) => (pin?.sessionId && pin.sessionId === here ? "this session" : sessionWords({ ...(pin?.source ?? {}), sessionId: pin?.sessionId }));

// How long ago: "just now", "5 min ago", "3 hours ago", "3 days ago", then the date.
export function agoWords(ms, now = Date.now()) {
  const d = Math.max(0, Number(now) - Number(ms));
  if (!Number.isFinite(d)) return "";
  const n = (v, w) => `${v} ${w}${v === 1 ? "" : "s"} ago`;
  if (d < 60e3) return "just now";
  if (d < 3600e3) return `${Math.floor(d / 60e3)} min ago`;
  if (d < 86400e3) return n(Math.floor(d / 3600e3), "hour");
  if (d < 30 * 86400e3) return n(Math.floor(d / 86400e3), "day");
  const t = new Date(Number(ms));
  return `on ${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
}

// A pin's anchor as a person reads it: "turn 12 · 3 days ago", "around turn 12 · …" (approx: the
// session's turn when it was taken, not the turn the passage was found in).
export const pinAnchorWords = (pin, now = Date.now()) =>
  `${pin?.anchor?.approx ? "around turn" : "turn"} ${pin?.anchor?.turn ?? "?"} · ${agoWords(pin?.createdAt, now)}`;

// "Pin 4", or "Pin 2 of billing-api" for a pin of another session than `here`.
export const pinNameWords = (pin, here) => `${handleWords(pin?.handle)}${pin?.sessionId === here ? "" : ` of ${pinSourceWords(pin, here)}`}`;

// The box's label for a pin (the panel composes it; the box has no pin words): "Pin 4 · “The gateway
// retries each…”", "Pin 2 of billing-api · “…”".
export const pinLabel = (pin, here) => `${pinNameWords(pin, here)} · “${pinHead(pin?.text, 40)}”`;

// A pin's usage line: per question that used it, the furthest it got ("used in Question 3", "sent in
// Question 3 at turn 14", "answered in Question 3 (turn 14)", "answered in Question 5 (branch
// br-q5-1a2b, turn 16)"), newest first, two at most, then "+N more". A question of another session
// than the pin's adds that session's name. `store` (optional) tells whether a question was sent.
export function pinUseWords(pin, store = null) {
  const used = Array.isArray(pin?.usedIn) ? pin.usedIn : [], answered = Array.isArray(pin?.answeredIn) ? pin.answeredIn : [];
  const of = (sid) => {
    if (!sid || sid === pin.sessionId) return "";
    const s = store?.d?.sessions?.[sid];
    return s ? ` of ${sessionWords(s)}` : "";
  };
  const qs = new Map();
  for (const u of used) if (u?.question && !qs.has(u.question)) qs.set(u.question, { handle: u.handle, session: u.session, at: Number(u.at) || 0 });
  for (const a of answered) if (a?.question && !qs.has(a.question)) qs.set(a.question, { handle: a.handle, session: a.session, at: Number(a.at) || 0 });
  const lines = [...qs].map(([id, q]) => {
    const name = `${handleWords(q.handle)}${of(q.session)}`;
    const a = answered.filter((x) => x?.question === id).sort((x, y) => (Number(y.at) || 0) - (Number(x.at) || 0))[0];
    if (a) return { at: Number(a.at) || q.at, w: a.via === "branch" ? `answered in ${name} (branch ${a.branchName ?? "?"}, turn ${a.turn ?? "?"})` : `answered in ${name} (turn ${a.turn ?? "?"})` };
    const it = typeof store?.item === "function" ? store.item(id) : null;
    if (it?.pinsAsked) return { at: Number(it.pinsAsked.at) || q.at, w: `sent in ${name} at turn ${it.pinsAsked.turn}` };
    return { at: q.at, w: `used in ${name}` };
  }).sort((x, y) => y.at - x.at);
  if (!lines.length) return null;
  return [...lines.slice(0, 2).map((l) => l.w), ...(lines.length > 2 ? [`+${lines.length - 2} more`] : [])].join(" · ");
}

// What a staging did and what is left to the person, from stageIntoPrompt's result r ({pasted} or
// {pasted: false, why}). what: "Answer for Ask 2"; where: "pane t3" or "the trunk (pane t3)"; lead:
// the lead-in suggestion (confluence.js leadIn, answersLeadIn); word: the target's live word
// (working, blocked, gone, idle...). A paste is never sent: the person adds a word and presses Enter.
export function stagedWords(r, { what, where, lead, word }) {
  const typeLead = `type “${lead}”, then ⌘V, Enter`;
  if (r?.pasted) {
    const wait = word === "working" ? " (working: press Enter once it is idle; a prompt sent now joins the running turn)" : "";
    return `${what} pasted into the prompt in ${where}, not sent${wait}: add a word of your own, such as “${lead}”, then press Enter.`;
  }
  switch (r?.why) {
    case "gone": return `${what} copied; ${where} is not live: when it is back, ${typeLead}.`;
    case "plain": return `${what} copied and ${where} focused, not pasted (no agent runs there): ${typeLead}.`;
    case "blocked": return `${what} copied and ${where} focused, not pasted (it waits on its own prompt): answer that first, then type “${lead}”, ⌘V, Enter.`;
    case "focus": return `${what} copied; nothing was pasted (the focus did not reach ${where} in time): paste with ⌘V in the pane, add a word of your own such as “${lead}”, then Enter.`;
    case "clipboard": return `${what} not pasted: the clipboard changed before the paste. Click again to stage it.`;
    case "error": return `${what} copied; nothing was pasted (${String(r.error ?? "error").slice(0, 120)}): paste with ⌘V in ${where}, add a word of your own such as “${lead}”, then Enter.`;
    default: return `${what} copied and ${where} focused${word === "working" ? " (working: wait for idle)" : ""}: ${typeLead}.`;
  }
}

// ── the detail dialog (docs/design/Detail.md 2) ─────────────────────────
// The dialog's item is no longer in the store (its session forgotten, the pin deleted, the item archived
// away by the daily housekeeping): the body says so and offers only Close.
export const DETAIL_GONE = "This is no longer in the ledger: its session was forgotten, or it was deleted or archived away.";

// The anchor turn's text was never saved, or is gone (the dialog's message column).
export const messageGone = (turn) => `Passage not saved for turn ${turn ?? "?"} (ledgr-data/turns/…/${turn ?? "?"}.md).`;
export const PIN_MESSAGE_GONE = "That message is no longer saved; the pin keeps the passage.";

// A Copy button in the dialog (the text, the quote, the message, a passage): what went to the clipboard,
// and that nothing was pasted. what: "The passage", "The quote", "The message"...
export const copiedWords = (what, n) => `${what} copied (${n} character${n === 1 ? "" : "s"}); nothing was pasted.`;

// Code that copies with a click (2026-12-10, Detail.md 20). CODE_WORDS.copy: a fenced block's copy button's word, its
// tooltip and accessible name only (the button is an icon). codeCopiedWords: the status line after a copy (of a code
// span or a block), code what went to the clipboard (links.js codeToCopy): one line, "Copied: " and the code cut at
// CODE_CUT characters with "…"; several, "Copied N lines".
export const CODE_WORDS = Object.freeze({ copy: "Copy" });
export const CODE_CUT = 60;
export function codeCopiedWords(code) {
  const s = String(code ?? ""), n = s.split("\n").length;
  if (n > 1) return `Copied ${n} lines`;
  return `Copied: ${s.length > CODE_CUT ? `${s.slice(0, CODE_CUT - 1).trimEnd()}…` : s}`;
}

// The dialog closed (Esc, a click outside) while its paste waited for the focus: closing cancels the
// paste, but the message is on the clipboard and its pane was focused (it may also have landed in the
// last moment, hence "if it is not in the prompt"). staged: Reader `staged` ({what, where, lead}).
export const pasteCutWords = ({ what, where, lead } = {}) =>
  `${what || "The message"} is on the clipboard and ${where || "its pane"} is focused; the dialog closed before the paste was confirmed. If it is not in the prompt there, paste with ⌘V, add a word of your own${lead ? ` such as “${lead}”` : ""}, then Enter.`;

// A link clicked in the dialog's message or an ask's text (2026-11-10; detail.js openLink): what the status
// line says. shown: the path as a person reads it (links.js shownPath: ~/…, :line); tried: the places looked.
const clipUrl = (u) => { const s = String(u ?? ""); return s.length > 120 ? `${s.slice(0, 119)}…` : s; };
export const LINK_WORDS = {
  web: (url) => `Opened ${clipUrl(url)} in the browser.`,
  webFailed: (url, why) => `${clipUrl(url)} did not open in the browser: ${why}.`,
  refused: (url) => `Not opened: only web links (http, https) and file paths open from here (${clipUrl(url)}).`,
  noFolder: (p) => `${p}: no folder is recorded for this session to look in; a path from / or ~ opens anyway.`,
  looking: (p) => `Looking for ${p}…`,
  missing: (p, tried) => (tried?.length ? `No file or folder ${p}: looked for ${tried.join(", ")}.` : `No file or folder ${p}.`),
  opened: (shown, how) => `Opened ${shown} with ${how}.`,
  failed: (shown, why) => `${shown} did not open: ${why}.`,
  revealed: (shown) => `Revealed ${shown} in Finder.`,
  copied: (abs) => `${abs} copied; nothing was pasted.`,
  demo: (p, tried, how) => `(demo) Would open ${p} with ${how}${tried?.length ? `, looking for ${tried.join(", ")}` : ""}; nothing is opened in the demo.`,
};

// ── an image in an answer (2026-11-23: attach.js; detail.js dropOnAnswer, pasteImage, attachWritten) ──
// The status line's words for each outcome. base: the dropped file's name; name: the copy's name in
// ledgr-data/attachments/; handle: the ask's handle in words; size: sizeWords.
export const ATTACH_WORDS = {
  attached: (name, handle, how = "") => `${name}${how ? ` (${how})` : ""} attached to ${handle}: the answer names the file, and the agent reads it once the answer is pasted.`,
  notImage: (base) => `${base} not attached: ledgr takes png, jpg, gif and webp images (by the file's name).`,
  tooMany: (base, n) => `${base} not attached: an answer takes at most ${n} images.`,
  tooLarge: (base, size, max) => `${base} not attached: it is ${size}, over the ${max} an image may be.`,
  empty: (base) => `${base} not attached: the file is empty.`,
  unreadable: (base, why) => `${base} not attached: it could not be read (${why}).`,
  copyFailed: (base, why) => `${base} not attached: it could not be copied into ledgr-data/attachments/ (${why}).`,
  backShort: (base) => `${base} not attached: its copy in ledgr-data/attachments/ did not read back whole (the copy is left there).`,
  tooLong: (base, max) => `${base} not attached: the answer would pass ${max} characters.`,
  notOurs: (p) => `Not attached: ${p} is not a file ledgr saved in ledgr-data/attachments/.`,
  closed: (base) => `${base} not attached: this ask is no longer open.`,
  noFolder: (base) => `${base} not attached: Herdr's app folder is not known, so there is no ledgr-data/attachments/ to keep it in.`,
  // An image's path that arrived in the box as text (detail.js pathsIn): what is said when it is not taken in.
  stays: (words) => `${String(words).replace(/\.$/, "")}; its path stays in the answer as text, which the agent can read.`,
  pathGone: (name) => `${name} was copied into ledgr-data/attachments/, but its path was changed in the answer meanwhile, so it is not named (the copy stays).`,
  pathEdited: (base) => `${base}: its path was changed before it could be taken in; it stays in the answer as text.`,
  demoPath: (names) => `(demo) ${names} would be copied into ledgr-data/attachments/ and its path become an attachment; nothing is saved in the demo, and the path stays as text.`,
  partial: (name) => `A partial file may be left at ledgr-data/attachments/${name}; it is not named in the answer.`,
  busy: "An image is still being attached; try again when it is done.",
  copying: (n) => `Copying ${n === 1 ? "the image" : `${n} images`} into ledgr-data/attachments/…`,
  reading: "Reading the image on the clipboard…",
  noImage: "No image on the clipboard: copy one (a screenshot with ⌃⇧⌘4, or Copy Image in a browser), then ⌘V in the answer or Paste image.",
  clipLarge: (size, max) => `The image on the clipboard is ${size} as a PNG, over the ${max} an image may be: nothing attached.`,
  clipFailed: (why) => `The image on the clipboard was not attached: ${why}.`,
  removed: (name) => `${name} taken out of the answer; the file stays in ledgr-data/attachments/.`,
  revealGone: (name) => `${name} is no longer in ledgr-data/attachments/.`,
  demo: (what) => `(demo) ${what} would be saved in ledgr-data/attachments/ and named in the answer; nothing is saved in the demo.`,
};

// ── the archive (retention, 2026-11-19) ─────────────────────────────────
// Closed items past retention_days leave store.json for ledgr-data/archive/<sid>/; the Closed fold ends with
// one line for them, and each opens read-only in the dialog, with Reopen.
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
export const daysWords = (n) => plural(n, "day");
// The Closed fold's last line: "archived (3) · show", "archived (3) · hide".
export const archivedLineWords = (n, shown) => `archived (${n}) · ${shown ? "hide" : "show"}`;
export const ARCHIVED_LINE_TIP = "Closed items past their days in the list (settings: Closed items stay in the list), kept in ledgr-data/archive/: read them here, reopen one from its dialog";
export const ARCHIVE_READING = "Reading the archive…";
// Shown, and nothing could be read: none of the count (n) or no file left for the session.
export const archiveEmptyWords = (n) => (n ? `None of the ${plural(n, "archived item")} could be read from ledgr-data/archive/.` : "Nothing archived for this session.");
// The archive could not be listed or read at all (the panel's line, the dialog).
export const archiveFailedWords = (why) => `The archive could not be read: ${String(why ?? "unknown error").slice(0, 160)}. It is read again in a moment.`;
// The dialog's ARCHIVED section: when it was closed and how ("answered by you", "not needed", …), and where
// it is kept. how: listing.js stateOf's word for the record as it was.
export function archivedWords(it, how, now = Date.now()) {
  const at = Number(it?.resolvedAt ?? it?.updatedAt) || 0;
  const day = at ? new Date(at).toLocaleDateString() : null;
  return `Closed ${at ? `${agoWords(at, now)}${day ? ` (${day})` : ""}` : "at a time not recorded"}${how ? ` · ${how}` : ""}.`;
}
// dir: the session's folder under archive/ (spool.js archiveDir: its id made safe), shortened past 12
// characters; a legacy month file sits at the archive's top.
export const archiveFileWords = (dir, file) => {
  const d = String(dir ?? ""), at = /^\d{4}-\d{2}\.jsonl$/.test(String(file ?? "")) ? "" : `${d.length > 12 ? `${d.slice(0, 8)}…` : d}/`;
  return `Archived: out of the list and the chips, kept in ledgr-data/archive/${at}${file ?? "?"}. Read-only here; Reopen brings it back, open.`;
};
// Reopen on an archived record: waiting for the writer, done, or not done.
export const reopeningWords = (h, file) => `Reopening ${h}: the ledgr writer brings it back from ${file ?? "the archive"}…`;
export const reopenedWords = (h, was = null) => `${h} reopened from the archive: it is back in the list, open.${was ? ` It was ${was}; that handle is another item's now.` : ""}`;
// The usual wait passed and the writer has not taken the restore event yet: nothing is known to be wrong.
export const reopenSlowWords = (h) => `Reopening ${h}: the ledgr writer has not taken it yet; it comes back once the writer applies it (the panel's status line says when the writer is stuck). Reopen sends it again.`;
export const restoreFailedWords = (h, file) => `${h} was not reopened: the archive file ${file ?? "?"} could not be read (ledgr-data/archive/). It stays archived.`;
// Opened on an archived record that is in no archive file the dialog could read.
export const archiveGoneWords = (file) => `This archived item could not be read from ${file ?? "the archive"} (ledgr-data/archive/): the file is gone, or no line of it holds this item.`;
// A command that would change an archived record (Done, an answer): it is read-only.
export const ARCHIVED_READONLY = "Archived: read-only here; Reopen brings it back to the list.";

// ── cold sessions (retention Phase 2, 2026-11-19) ──────────────────────
// A session nobody touched for retention.coldDays keeps only its record in store.json (a stub with its counts);
// its items and turn records live in ledgr-data/cold/<file> and come back into the store the moment anything
// happens to it. The reading copies read that file when the session is shown (reader.js wantCold), never
// bringing it back themselves; the session menu lists such sessions under OLDER SESSIONS.
// How long a session has been idle: "idle 9 d" (the session menu), "idle 9 days" (long: the panel's line).
export function idleWords(ms, long = false) {
  const m = Math.max(0, Number(ms) || 0) / 60000;
  if (m < 60) return `idle ${Math.max(1, Math.round(m))} min`;
  const h = m / 60;
  if (h < 24) { const v = Math.round(h); return long ? `idle ${plural(v, "hour")}` : `idle ${v} h`; }
  const d = Math.floor(h / 24);
  return long ? `idle ${plural(d, "day")}` : `idle ${d} d`;
}
// The session menu's folded line at its bottom: "OLDER SESSIONS (3) ›", open "OLDER SESSIONS (3) ▾".
export const olderSessionsWords = (n, open = false) => `OLDER SESSIONS (${n}) ${open ? "▾" : "›"}`;
// A session's counts (store.js countsOf) in short: "3 open, 1 blocking", "nothing open".
export const coldCountWords = (c) => (c && Number(c.open) > 0 ? `${c.open} open${Number(c.b) > 0 ? `, ${c.b} blocking` : ""}` : "nothing open");
// The demo (`herdr-app do ledgr.demo`, 2026-12-07): the header's pill is the way out, so it says so; the forced
// demo of a preview build cannot be left and keeps the plain pill and the old words. The status line on entering
// (the panel's flash) names the control.
export const DEMO_PILL = "demo";
export const DEMO_LEAVE_PILL = "demo · leave";
export const DEMO_LEAVE_TIP = "Leave the demo and show your own sessions again (or run ledgr.demo once more)";
export const DEMO_ENTER = "Demo: sample items, nothing is saved. Click \"demo · leave\" in the header to leave.";
export const DEMO_ENTER_FORCED = "Demo data: nothing here is saved or sent.";
// The header's dim "older" pill: its tooltip names the file.
export const olderPillTip = (file) => `An older session: nobody touched it for a while, so its items are kept in ledgr-data/cold/${file ?? "?"} and read from there while it is shown. Anything you do here brings it back into store.json.`;
// While its file is read (the panel's line, the dialog): idleMs and counts optional.
export const coldLoadingWords = (idleMs = null, counts = null) =>
  `Reading this session's items (${idleMs === null || idleMs === undefined ? "" : `${idleWords(idleMs, true)}; `}kept in ledgr-data/cold/)…${counts ? ` ${coldCountWords(counts)}.` : ""}`;
// This copy could not read the file (it is read again in 30 s, or now with Try again): nothing is lost.
export const coldErrorWords = (why, file = null) =>
  `This session's items could not be read here (ledgr-data/cold/${file ?? "…"}: ${String(why ?? "unknown error").slice(0, 160)}). Nothing is lost: the file stays, and the ledgr writer reads it again when anything happens to this session. Try again reads it now.`;
// The writer could not read it (store.js s.cold.fault): its events are kept aside (cold/held/) until it can.
// others (integration, 2026-11-19): other files of this session in ledgr-data/cold/ (Reader coldOthers), one of
// which may hold what the missing one held; said before the person chooses Use without its older items.
export const coldFaultWords = ({ error = null, held = 0, file = null, others = [] } = {}) => {
  const n = Math.max(0, Math.floor(Number(held) || 0)), o = Array.isArray(others) ? others : [];
  const also = o.length ? ` Another file of this session is in ledgr-data/cold/ (${o[0]}${o.length > 1 ? ` and ${o.length - 1} more` : ""}): it may hold what is missing; ./install.sh --check says what it holds, and Use without its older items leaves it there.` : "";
  return `The ledgr writer cannot read this session's older items (ledgr-data/cold/${file ?? "…"}: ${String(error ?? "unknown error").slice(0, 160)}). ${plural(n, "new event")} kept: ${n === 1 ? "it applies" : "they apply"} once the file can be read, or once you go on without its older items or forget the session.${also}`;
};
export const COLD_RETRY = "Try again";
// A command naming an item of a cold session this copy has not read yet (ledgr.open:A3 and the like): it runs
// once the file is read (panel.js coldWait); the writer cannot read the file: what to do instead.
export const coldWaitWords = (h) => `Reading this session's older items for ${h}…`;
export const coldUnreadWords = (h) => `${h} is among this session's older items, which the ledgr writer cannot read: Try again, Use without its older items, or Forget (below).`;
// Try again, clicked: read here again, and (fault) the writer asked to try at once (a cold_retry event).
export const coldRetryWords = (file, fault = false) => (fault
  ? `Trying again: the ledgr writer reads ledgr-data/cold/${file ?? "…"} now; the kept events apply once it can.`
  : `Reading ledgr-data/cold/${file ?? "…"} again…`);
export const COLD_RESET = "Use without its older items";
// Use without its older items, armed (its second click posts cold_reset): n, the items the file holds.
export const coldResetConfirm = (n) => `Go on without ${Number(n) > 0 ? `its ${plural(Number(n), "older item")}` : "its older items"}? Click again`;
// Posted: what the person chose.
export const coldResetWords = (name) => `${name}: going on without its older items. The file stays in ledgr-data/cold/; the kept events apply to the session as it is now.`;
// After a cold_reset (store.js s.coldLost {file, at, n, error}): a dim line in that session's list.
export function coldLostWords(lost, now = Date.now()) {
  const n = Math.max(0, Math.floor(Number(lost?.n?.items) || 0));
  return `${n ? plural(n, "older item") : "Its older items"} could not be read (ledgr-data/cold/${lost?.file ?? "?"}: ${String(lost?.error ?? "unknown error").slice(0, 120)}); you chose to go on without them ${agoWords(lost?.at, now)}.`;
}
// The status line when the writer cannot read one or more sessions' files (store.js coldFaults): names them.
export function coldFaultsLine(faults, nameOf = (sid) => `session ${String(sid).slice(0, 8)}`) {
  const list = Array.isArray(faults) ? faults : [];
  if (!list.length) return null;
  const held = list.reduce((k, f) => k + (Math.max(0, Math.floor(Number(f?.held) || 0))), 0);
  const names = list.slice(0, 2).map((f) => nameOf(f.sid)).join(", ") + (list.length > 2 ? ` +${list.length - 2} more` : "");
  return `ledgr cannot read the older items of ${names}${held ? ` (${plural(held, "new event")} kept)` : ""}: show ${list.length === 1 ? "it" : "them"} from OLDER SESSIONS for Try again`;
}
// The settings row's value: "never" or "7 days".
export const coldDaysWords = (n) => (Number(n) === 0 ? "never" : daysWords(Number(n)));

// A branch whose session has not finished a turn yet (its first one is running): the dialog's message column.
export const BRANCH_NO_TURN = "The branch has not finished a turn yet: its last message shows here once a turn ends.";

// The dialog's key hints, at the right of its footer: [key, what] pairs. Esc always; Tab when the dialog
// has a field; the answer box (a Textarea since 2026-11-11): ⌘Enter for the turn's answers, Enter a new
// line; the note: Enter saves it.
export function detailHints({ answer = false, note = false, conclude = false, paste = true } = {}) {
  const out = [["Esc", "close"]];
  if (answer || note || conclude) out.push(["Tab", "next field"]);
  if (answer) out.push(["⌘Enter", paste ? "paste the turn's answers" : "copy the turn's answers"], ["Enter", "newline"], ["⌘V", "attach an image"]);
  if (note) out.push(["Enter", "save the note"]);
  return out;
}

// Every use of a pin, newest first, one line each (the dialog's USED IN; pinUseWords is the row's two
// line summary): {question, session, handle, at, words}, where words is the furthest that question got
// ("used in Question 3", "sent in Question 3 at turn 14", "answered in Question 3 (turn 14)", "answered
// in Question 5 (branch br-q5-1a2b, turn 16)"), a question of another session than the pin's naming that
// session. `store` (optional) tells whether a question was sent and names the other sessions.
export function pinUseLines(pin, store = null) {
  const used = Array.isArray(pin?.usedIn) ? pin.usedIn : [], answered = Array.isArray(pin?.answeredIn) ? pin.answeredIn : [];
  const of = (sid) => {
    if (!sid || sid === pin.sessionId) return "";
    const s = store?.d?.sessions?.[sid];
    return s ? ` of ${sessionWords(s)}` : "";
  };
  const qs = new Map();
  for (const u of used) if (u?.question && !qs.has(u.question)) qs.set(u.question, { handle: u.handle, session: u.session, at: Number(u.at) || 0 });
  for (const a of answered) if (a?.question && !qs.has(a.question)) qs.set(a.question, { handle: a.handle, session: a.session, at: Number(a.at) || 0 });
  return [...qs].map(([id, q]) => {
    const name = `${handleWords(q.handle)}${of(q.session)}`;
    const line = { question: id, session: q.session ?? null, handle: q.handle ?? null };
    const a = answered.filter((x) => x?.question === id).sort((x, y) => (Number(y.at) || 0) - (Number(x.at) || 0))[0];
    if (a) return { ...line, at: Number(a.at) || q.at, words: a.via === "branch" ? `answered in ${name} (branch ${a.branchName ?? "?"}, turn ${a.turn ?? "?"})` : `answered in ${name} (turn ${a.turn ?? "?"})` };
    const it = typeof store?.item === "function" ? store.item(id) : null;
    if (it?.pinsAsked) return { ...line, at: Number(it.pinsAsked.at) || q.at, words: `sent in ${name} at turn ${it.pinsAsked.turn}` };
    return { ...line, at: q.at, words: `used in ${name}` };
  }).sort((x, y) => y.at - x.at);
}

// ── the settings dialog (settings.js, 2026-11-10) ───────────────────────
// The three thresholds, as the ASKED OF YOU head's menu and the settings dialog both name them.
export const THRESHOLD_WORDS = { blocking: "blocking only", needed: "blocking + needed", optional: "everything" };

// The two things extract.belowThreshold can say (config.js belowThresholdOf), as the settings row's choices and
// as its line in words (settings.js settingRows picks the line by the value).
export const BELOW_THRESHOLD_WORDS = { fold: "Kept, folded", drop: "Not recorded" };
export const BELOW_THRESHOLD_LINES = {
  fold: "An ask below the threshold is kept and shown folded.",
  drop: "An ask below the threshold is not kept: the agent is told and says it in a line of prose. What is already recorded stays.",
};

// Who checks a reply that declared nothing (extract.mode, read by config.js turnEndOf; docs/design/Asks.md 19.6): the
// settings row's three choices, by the value each writes, and its line for the value shown (settings.js settingRows
// picks the line by the value, as Asks below the threshold's). A small model's line also says where its key is read
// from, for the provider config.json names (TURN_END_MODEL_LINES, below); TURN_END_LINES["block-first"] is the default
// provider's.
export const TURN_END_WORDS = { "block-first": "A small model", agent: "The agent", "block-only": "Nobody" };
// A small model's line by extract.provider (2026-12-10, the owner: "does it tell them where to put a key for 'a small
// model'?"; settings.js providerKeyOf reads the provider as bin/providers/__init__.py call does): anthropic reads its key
// from the macOS Keychain, service ledgr, account anthropic (ledgr_core read_key), and needs one; openai-compatible
// reads one there (account openai-compatible) only if it is stored, for a server that needs one; cli runs the claude
// command on the Claude Code subscription and needs none. turnEndModelLine: any other value, which no provider of
// ledgr's takes (the extractor's call fails, and the list shows the turn's error).
export const TURN_END_MODEL_LINES = {
  anthropic: "When a reply declares nothing, a small model reads it and keeps what it finds as unconfirmed, using your API key from the macOS Keychain (service ledgr, account anthropic).",
  "openai-compatible": "When a reply declares nothing, a small model on your server (extract.base_url) reads it and keeps what it finds as unconfirmed, using a key from the macOS Keychain (service ledgr, account openai-compatible) if the server needs one.",
  cli: "When a reply declares nothing, a small model reads it through the claude command on your Claude Code subscription and keeps what it finds as unconfirmed; no API key is needed.",
};
export const turnEndModelLine = (provider) => (typeof provider === "string" && Object.prototype.hasOwnProperty.call(TURN_END_MODEL_LINES, provider) ? TURN_END_MODEL_LINES[provider]
  : `When a reply declares nothing, it goes to extract.provider “${String(provider ?? "").slice(0, 40)}”, which ledgr does not have (anthropic, openai-compatible or cli): nothing reads it, and the list shows an error for that turn.`);
export const TURN_END_LINES = {
  "block-first": TURN_END_MODEL_LINES.anthropic,
  agent: "When a reply declares nothing but reads like a request to you, the agent is sent back once to declare it or say it is none. No other model is called.",
  "block-only": "Only what the agent declares is recorded.",
};
// The command that stores a provider's key in the Keychain (the one README.md and the doctor give; `-w` last, so
// security asks for the key rather than taking it on the command line), shown under a small model's line for a
// provider that reads one, as code the person can select; its tooltip says what it does and where to see whether a key
// is stored, since the dialog runs nothing and cannot look. account: a provider's name from TURN_END_MODEL_LINES' keys.
export const keyCommandWords = (account) => `security add-generic-password -s ledgr -a ${account} -w`;
export const KEY_COMMAND_TIP = "Run it in a terminal: security asks for the key and stores it. ./install.sh --check says whether one is stored.";
// What the agent is told when a reply is sent back to it (Asks.md 19.4): ledgr's own words, the text of
// bin/lib/asks-handback.txt without its last line break (test_settings.mjs holds the two equal), where {sentence} stands
// for the sentence that read like a request. The settings field "What the agent is told" shows them when config.json
// holds no words of the person's own (extract.handbackText).
export const HANDBACK_TEXT = "ledgr: your reply reads as if it asks the user for something you did not declare: \"{sentence}\"\n"
  + "If that is something only the user can give (a decision, a fact, an action, a go-ahead), call declare_asks now (without the tool: write the ledgr-asks block) and end with the pointer line. If it is an offer, a status, an ask you already declared, or a question you do not need answered, declare nothing and reply with only: ledgr: nothing to declare";
// The line under the field, its placeholder (shown only when it is empty), and the icon button's word (its tooltip
// and accessible name; off, its tooltip says why).
export const HANDBACK_LINE = "{sentence} stands for the sentence that read like a request.";
export const HANDBACK_EMPTY = "Left empty, ledgr's words are used.";
export const HANDBACK_RESET = "Put ledgr's words back";
export const HANDBACK_RESET_OFF = "These are ledgr's words";
// The field keeps at most LIMITS.handback characters (config.js; the hooks cut there too).
export const handbackCutWords = (n) => `What the agent is told keeps at most ${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",")} characters: the rest was cut.`;
// The status line once the field's words are saved: the person's own written, or ledgr's back (the key taken out).
export const handbackSavedWords = (own) => (own ? "What the agent is told: your own words (extract.handbackText in ledgr-data/config.json)."
  : "What the agent is told: ledgr's words (extract.handbackText taken out of ledgr-data/config.json).");

// A text scale as a person reads it: 1.2 -> "120 %".
export const scaleWords = (s) => `${Math.round(Number(s) * 100)} %`;

// Each row of the dialog, in its order: [label, one line on what it does]. The keys are settings.js
// SETTINGS' keys.
export const SETTING_WORDS = {
  textScale: ["Text scale", "Every text ledgr draws, times this: the panel, its dialogs, the ⌘J box, the host button and the pane chip. Icons keep their size."],
  threshold: ["Threshold", "Which asks are open rows and count on the chip; the rest wait below the threshold, each one click from Promote."],
  belowThreshold: ["Asks below the threshold", BELOW_THRESHOLD_LINES.fold],
  turnEnd: ["Who checks a reply for undeclared asks", TURN_END_LINES["block-first"]],
  handbackText: ["What the agent is told", HANDBACK_LINE],
  handoff: ["Who owns the closing list", "ledgr: the agent declares blocking and needed items here and ends its reply with one pointer line; both: its reply lists them too; prose: no instruction, the extractor reads each reply. A running session gets the new wording at its next prompt."],
  pasteIntoPrompt: ["Paste into the prompt", "Paste answers, Paste answer and Paste into trunk put the message into the agent's prompt once its pane has the focus, never pressing Enter; off, they copy it and focus the pane, and you paste."],
  animations: ["Animations", "Rows fade in and out, highlights decay, the chip pulses once; off, nothing ledgr draws moves."],
  foldAsksWhileWorking: ["Fold asks while the agent works", "The ASKED OF YOU lane folds while the agent works and opens when its turn ends; off, only your clicks fold it."],
  openPanelOnAsks: ["Open the panel on new asks", "When a turn ends with new asks and the panel is hidden, show it."],
  retentionDays: ["Closed items stay in the list", "After that they move under Closed, archived, where they can still be read and reopened; one closed as not needed stays at least 7 days."],
  coldDays: ["Idle sessions move out of store.json", "After this many days nobody touched a session, its items and turn records move to a file of their own (ledgr-data/cold/) and come back the moment anything happens to it; it is listed under Older sessions. Set to never, every one comes back."],
  maxDepth: ["Branch depth", "How deep branches of branches may go; 0 turns Branch off."],
  editor: ["Open files with", "A file path you click in the detail dialog's message opens here: open (the system's default app; a script opens as text, never run), zed or code at its line, or your own command with {path}, {line} and {col}. Web links open in the browser."],
  spaces: ["Off spaces", "Where ledgr does nothing: no chip, no ⌘J, no instruction or extraction for its agents. Their items are kept."],
};

// A config.json change the dialog wrote: "Text scale: 120 % (ui.textScale in ledgr-data/config.json)."
export const savedWords = (label, value, key) => `${label}: ${value} (${key} in ledgr-data/config.json).`;
// The closing list's mode changed: when the running sessions follow.
export const handoffSavedWords = (mode) => `Closing list: ${mode} (asks.handoff in ledgr-data/config.json). A running session gets the new wording at its next prompt.`;
// Open files with (links.editor): the custom command's field, and a command it refuses.
export const EDITOR_PLACEHOLDER = "your own: subl {path}:{line}:{col}";
export const EDITOR_CUSTOM_HINT = "Enter saves your own command; {path}, {line} and {col} are put in; quote an argument with spaces (\"/Apps/My Editor\"). Refused: a shell, an interpreter or a program that runs another (env, arch, sudo, python3.12), a terminal, open -a or -b with a launcher, shell or terminal.";
// why: links.js editorRefusal's words (which part of the command is refused), else the rules in short.
export const editorRefusedWords = (v, why = null) => `Open files with not saved: “${String(v ?? "").slice(0, 80)}”: ${why || "not a command ledgr runs (no shell, no interpreter, no terminal, no program that is the file itself, at most 300 characters)"}.`;
// An off space by id that Herdr no longer has (spaces.disabled keeps it until it is dropped).
export const staleSpaceWords = (id) => `${String(id ?? "").slice(0, 12)}… (no longer in Herdr)`;
export const droppedSpaceWords = (id) => `Dropped ${String(id ?? "").slice(0, 12)}… from spaces.disabled (ledgr-data/config.json).`;
// No spaces at all (Herdr reports none, as under herdr-app check).
export const NO_SPACES = "Herdr reports no spaces.";
// The footer: where the file is, and that the rest is edited there.
export const settingsFootWords = (path) => `${path}: edit anything else there; it applies within a second.`;
// In the demo nothing is written.
export const SETTINGS_DEMO = "(demo) Nothing here is saved; the dialog shows the defaults and two sample spaces.";
