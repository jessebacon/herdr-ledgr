// ledgr detail dialog, the pure half (docs/design/Detail.md 2.9): the dialog's props and its overlay
// spec (and the settings dialog's, settings.js: SETTINGS, settingsProps, settingsSpec), which kind a record is, the message split around its passage (moved from panel.js), text shown
// exactly as stored through a markdown TextView, and the close rules: which staging results close the
// dialog, how its closed record merges into shared("ledgr.detail"), and the Conclude text it keeps in
// localStorage. Since 2026-12-08 also the ask's frame's pure parts (Detail.md 9): the body an ask is drawn with
// (bodyOf), its answer field's rows (ANSWER_FIELD, fieldRows; Detail.md 10), its size in px (FRAME, askSize,
// detailSpec's for an ask; since 2026-12-09, Detail.md 18, the line lengths from the ask's width, askWidth, MEASURE,
// lineChars), the rail (railOf, railDone; shut or open: RAIL_KEY, railPref, railStartsShut, opensShut), the count the
// primary button pastes (sheetCount) and the header's tile (tileOf); and the seam by which a body owns the head of
// the answer's draft (draftParts, draftJoin; Detail.md 13), with a choice's labels and consequences as the cards
// read them (choiceLabels, leadsOf) and a checklist's answers as its rows read and write them (checklistHead,
// checklistValues, checkAnswer, checklistCount; Detail.md 14; since 2026-12-25, Detail.md 21, how each line is
// answered and what a step's tick or a yes-or-no's pick writes: checklistTypes, stepTicked, yesNoOf, tickStep,
// pickYesNo). Imports nothing (no herdr, no gpui, no other
// module of the mod: opener.js and attach.js load it and their tests copy it alone): it loads in Node
// (bin/tests/test_detail.mjs) as in Herdr. Not an engine file.

// The dialog's size (shares of the window; Herdr has no minimum), where it turns into two columns, the
// left column's share of the width then, and the narrowest width it is laid out for.
export const DETAIL = { width: 0.6, height: 0.75, twoColumnsAt: 760, leftShare: 0.46, minWidth: 420 };
export const KINDS = ["ask", "question", "pin", "branch"];
// Opened in a state (2.8), applied once after load. The view states show something (the Branch
// confirmation, the Conclude editor, the note editor, the whole message, the answer focused, a menu
// open); the action states act once (scripted commands only): Go to anchor, Ask here, Ask for a
// conclusion, the confluence again, Close branch armed.
export const VIEW_STATES = ["confirm", "conclude", "note", "whole", "answer", "defer", "more"];
export const ACTION_STATES = ["go", "ask-here", "ask-conclusion", "again", "close"];
export const OPEN_STATES = [...VIEW_STATES, ...ACTION_STATES];
// The dialog copy's localStorage key for unsent Conclude texts ({[branchId]: {text, at}}). Keys start
// with "detail.": the capture box is also an overlay of ledgr and keeps "lastClip" (BUILD-NOTES-mod.md).
export const KEEP_KEY = "detail.conclude";

const PIN_ID = /^pn_[A-Za-z0-9-]{8,64}$/;   // store.js PIN_ID (this module imports nothing)
// An archive file's name, when the caller gives no check of its own: a plain .jsonl name (no separator, not
// hidden), never a path. detail.js passes the writer's exact shapes (spool.js ARCHIVE_ITEMS, ARCHIVE_LEGACY).
const PLAIN_JSONL = /^[A-Za-z0-9][A-Za-z0-9_-]*(?:\.[A-Za-z0-9_-]+)*\.jsonl$/;
const DAY = 86400e3;
const str = (v, max = 128) => (typeof v === "string" && v.length >= 1 && v.length <= max ? v : null);
// How long the dialog says "reopening…" for an archived record before it says the writer has not taken the
// event yet (retention, 2026-11-19); the record still shows "reopened" when the id comes back later, and the
// archive file is said to be unreadable only once the writer took the event and the id did not come back.
// The panel's Clear N waits as long for its event.
export const RESTORE_WAIT_MS = 15000;

// The dialog's props as given to openOverlay (plus Herdr's `overlay`), checked: {ok: true, session, kind,
// id, open, sel, opener, demo, overlay, archived} or {ok: false, error}. A bad view, kind or id refuses; an
// unknown `open` is dropped; `sel` keeps pin ids only, each once, at most maxSel (LIMITS.pinsPerQuestion,
// passed in); `demo` only when it is true; `archived` (retention, 2026-11-19: the record is read from that
// archive file, not the store), on an ask or a question, only a name isArchiveFile(name) takes (detail.js:
// the writer's shapes; else a plain .jsonl name, never a path), else null.
export function detailProps(p, maxSel = 12, isArchiveFile = null) {
  if (!p || typeof p !== "object" || Array.isArray(p)) return { ok: false, error: "no props" };
  if (p.view !== "detail") return { ok: false, error: `not a detail view (${String(p.view ?? "none").slice(0, 20)})` };
  if (!KINDS.includes(p.kind)) return { ok: false, error: `unknown kind ${String(p.kind ?? "none").slice(0, 20)}` };
  const id = str(p.id);
  if (!id) return { ok: false, error: "no id, or one longer than 128 characters" };
  const max = Math.max(0, Math.floor(Number(maxSel) || 0));
  const sel = [];
  for (const x of Array.isArray(p.sel) ? p.sel : []) if (typeof x === "string" && PIN_ID.test(x) && !sel.includes(x)) sel.push(x);
  const fileOk = (f) => f.length <= 128 && PLAIN_JSONL.test(f) && (typeof isArchiveFile === "function" ? isArchiveFile(f) === true : true);
  const archived = typeof p.archived === "string" && fileOk(p.archived) && (p.kind === "ask" || p.kind === "question") ? p.archived : null;
  return { ok: true, session: str(p.session), kind: p.kind, id, open: OPEN_STATES.includes(p.open) ? p.open : null,
    sel: sel.slice(0, max), opener: str(p.opener), demo: p.demo === true, overlay: str(p.overlay, 256), archived };
}

// The OverlaySpec the panel opens the dialog with (2.2): a centered dialog of this mod, never a layout.
// p.archived (an archived row's file, retention 2026-11-19) goes into the props only when given. An ask (2026-12-08,
// the ask's frame, Detail.md 9) opens in pixels, sized for the tallest ask on the rail it will show (railSize over
// p.item, the record, and p.rail, the rail's records, with p.scale, the text scale, when the opener gives them; none
// of them goes into the props), since nothing resizes an open dialog and a walk along the rail stays in it; a
// question, a pin or a branch keeps today's shares of the window. The height is estimated for the width the ask will
// have (2026-12-09, Detail.md 18): the whole dialog's when the rail it gives lists one ask (it starts shut), else the
// open rail's, the taller case (opensShut).
export function detailSpec(p = {}) {
  const ask = p?.kind === "ask" ? railSize([p?.item ?? null, ...(Array.isArray(p?.rail) ? p.rail : [])], { scale: p?.scale, shut: opensShut(p?.rail) }) : null;
  return { mod: "ledgr", kind: "dialog", width: ask ? ask.width : DETAIL.width, height: ask ? ask.height : DETAIL.height,
    props: { view: "detail", session: p?.session ?? null, kind: p?.kind ?? null, id: p?.id ?? null, open: p?.open ?? null,
      sel: Array.isArray(p?.sel) ? [...p.sel] : [], opener: p?.opener ?? null, demo: p?.demo === true,
      ...(typeof p?.archived === "string" && p.archived ? { archived: p.archived } : {}) } };
}

// The settings dialog (settings.js, 2026-11-10): half the window's width, 0.7 of its height.
export const SETTINGS = { width: 0.5, height: 0.7 };

// Its props as given to openOverlay (plus Herdr's `overlay`), checked: {ok: true, opener, demo, overlay}
// or {ok: false, error}.
export function settingsProps(p) {
  if (!p || typeof p !== "object" || Array.isArray(p)) return { ok: false, error: "no props" };
  if (p.view !== "settings") return { ok: false, error: `not the settings view (${String(p.view ?? "none").slice(0, 20)})` };
  return { ok: true, opener: str(p.opener), demo: p.demo === true, overlay: str(p.overlay, 256) };
}

// The OverlaySpec the panel's gear, ledgr.settings and ledgr.demo-settings open it with: a centered
// dialog of this mod (Esc or a click outside closes it), never a layout.
export function settingsSpec(p = {}) {
  return { mod: "ledgr", kind: "dialog", width: SETTINGS.width, height: SETTINGS.height,
    props: { view: "settings", opener: p?.opener ?? null, demo: p?.demo === true } };
}

// Two columns from this width up (2.2); the left column's width then.
export const twoColumns = (width) => Number(width) >= DETAIL.twoColumnsAt;
export const leftWidth = (width) => Math.round(Math.max(DETAIL.minWidth, Number(width) || 0) * DETAIL.leftShare);

// ── the ask's frame (2026-12-08, docs/design/Asks-UX.md 3; Detail.md 9) ─────────────────────────────────────
// One dialog for every ask: a rail at the left listing the asks of the list (every turn's since 2026-12-10, Detail.md
// 19) or of a fold, the ask's header (a tile, the request as its
// title, close), the body, and a footer of icons. What it is built from, pure, so the probe's second round
// (BUILD-NOTES-detail.md 22.6) can change a rule here without touching the frame. This module imports nothing
// (opener.js and attach.js load it, and their tests copy it alone), so it reads an item's fields itself, the way
// store.js and listing.js read them; test_detail.mjs holds each reading equal to theirs.
const isAsk = (it) => it?.direction === "agent_to_human";                        // store.js isAgentAsk
const isShut = (it) => it?.status === "resolved" || it?.status === "dismissed";  // store.js isClosed
const squashed = (s) => String(s ?? "").replace(/\s+/g, " ").trim();
// Choices to draw: options of its own, or Yes and No for a confirm that names none (listing.js choicesOf).
const hasChoices = (it) => isAsk(it) && ((Array.isArray(it.options) && it.options.length > 0) || it.kind === "confirm");
// The two words of a confirm that names no options (words.js YES_NO; this module imports nothing, so a copy that
// test_detail.mjs holds equal to it).
const YES_NO_COPY = Object.freeze(["Yes", "No"]);
// An ask's choices as labels, in order (listing.js choicesOf(it).options, read here as test_detail.mjs holds it): its
// own options, else Yes and No for a confirm that names none, else none. A fresh array every call.
export const choiceLabels = (it) => (!isAsk(it) ? [] : Array.isArray(it.options) && it.options.length ? [...it.options]
  : it.kind === "confirm" ? [...YES_NO_COPY] : []);
// What choosing each of an ask's own options leads to (the store's `leadsTo`, docs/design/Asks.md 16): a list as long
// as its options, each squashed to one line ("" where an option has none), or null when it has none, when the list is
// not as long as the options (Asks.md 16.4: an older build may have left consequences that no longer match) or for a
// confirm's implied Yes and No.
export function leadsOf(it) {
  if (!isAsk(it) || !Array.isArray(it.options) || !it.options.length || !Array.isArray(it.leadsTo) || it.leadsTo.length !== it.options.length) return null;
  const out = it.leadsTo.map((l) => (typeof l === "string" ? squashed(l) : ""));
  return out.some(Boolean) ? out : null;
}
// The lines of its checklist (listing.js checklistOf: the non-empty strings), and how many.
const checkList = (it) => (isAsk(it) && Array.isArray(it.checklist) ? it.checklist.filter((l) => typeof l === "string" && l.trim()) : []);
const checkLines = (it) => checkList(it).length;
// How each of those lines is answered (2026-12-25, docs/design/Asks.md 22, Detail.md 21): "step", "yesno" or "text",
// one per line checkList keeps (a left-out line's type goes with it); no key, any other value, or a list not as long as
// the item's `checklist`: "text". A copy of listing.js checklistTypesOf (this module imports nothing), held equal to it
// by test_detail.mjs.
const checkTypeOf = (x) => (x === "step" || x === "yesno" ? x : "text");
export function checklistTypes(it) {
  if (!isAsk(it) || !Array.isArray(it.checklist)) return [];
  const types = Array.isArray(it.checklistTypes) && it.checklistTypes.length === it.checklist.length ? it.checklistTypes : [];
  return it.checklist.flatMap((l, i) => (typeof l === "string" && l.trim() ? [checkTypeOf(types[i])] : []));
}

// The body an ask is drawn with, the seam for the pieces after the frame: "checklist" (a checklist with a line),
// "choice" (choices: listing.js choicesOf has options), else "free". Anything but an agent ask: "free".
export function bodyOf(it) {
  if (checkLines(it)) return "checklist";
  if (hasChoices(it)) return "choice";
  return "free";
}

// The answer field (2026-12-08, chartr P-0006; Detail.md 10): a textarea that grows with its text between two row
// counts, then scrolls (TextareaState set_auto_grow). It starts at one row, beside the body that carries the answer
// (a choice's options, a checklist's lines), and at three for a free ask, where it is the whole answer; it grows to
// eight. fieldRows(it): {min, max} for that ask.
export const ANSWER_FIELD = Object.freeze({ minRows: 1, freeRows: 3, maxRows: 8 });
export const fieldRows = (it) => ({ min: bodyOf(it) === "free" ? ANSWER_FIELD.freeRows : ANSWER_FIELD.minRows, max: ANSWER_FIELD.maxRows });
// A checklist row's field (2026-12-09, Detail.md 16): a textarea that wraps and grows with its text from one row when
// empty to six, then scrolls (detail.js makeRows: set_auto_grow). The wrapping is the field's: the answer it stores
// stays one line (checkAnswer). Since section 17 (2026-12-09) it sits beside its line again, in a column at the right
// of the row (body-checklist.js): `share` of the row's width (inside its padding), never under `minWidth` px, so it
// widens with the dialog (layout px, not text: kept at any text scale). The line beside it sits in a band `band` px
// high (at the text scale), its mark and text centred in it, `inset` px down when the field takes typing (the field's
// 1 px line and 3 px padding), so a short line stands by the field's first row and stays at the top as the field grows.
export const CHECK_FIELD = Object.freeze({ minRows: 1, maxRows: 6, share: 0.4, minWidth: 220, band: 30, inset: 4 });

// The row the accent outline marks (2026-12-09, Detail.md 16; body-checklist.js, detail.js nextRow): the row whose
// field has the keyboard (focused: its index, -1 when no row's field has it), else the first row not answered (the
// invitation to type there), else none (-1). values: the rows' answers, "" for a line not answered. So the outline
// stays on the row being typed in, whatever its text, and follows Tab, Shift-Tab and a click from row to row.
// types (2026-12-25, Detail.md 21.3; checklistTypes, one per row, none: every row "text"): the outline is a text row's
// field's alone, so a step's or a yes-or-no's row is never named: neither as focused (it has no field) nor as the first
// empty one, and a checklist with no empty text row has none (the keyboard then goes to the answer field: detail.js
// nextRow).
export function outlinedRow(values, focused = -1, types = null) {
  const v = Array.isArray(values) ? values : [], ty = Array.isArray(types) ? types : [];
  const text = (i) => checkTypeOf(ty[i]) === "text";
  if (Number.isInteger(focused) && focused >= 0 && focused < v.length && text(focused)) return focused;
  return v.findIndex((x, i) => !x && text(i));
}

// ── the answer's draft, shared by a body and the field (2026-12-08, chartr P-0007; Detail.md 13) ─────────────────
// An ask's answer stays one draft string (the store's `draft`: what the answer sheet pastes, what the rail counts as
// done, what the cut at LIMITS.answer and the attachment lines work on). A body may own its head: a choice's picked
// card is the draft's first line, a checklist's answered lines its first lines (checkSplit, below), and the answer
// field shows and edits only the rest (attachment lines included). draftParts(it, draft) reads a draft into {head,
// rest}; draftJoin(it, head, rest) makes the draft from them. Both go by bodyOf(it) through SPLITTERS, one {parts,
// join} per body; a body with no head of its own ("free") reads every draft as head "" and the whole draft as the
// rest. Every splitter keeps three rules (test_detail.mjs holds them on each): draftJoin(it, "", rest) is
// rest; draftJoin(it, head, rest) of draftParts(it, d) is d, for every string d, so nothing typed by hand is lost or
// doubled; and a head draftJoin put in comes back out of draftParts with the same rest.

// The choice's splitter: the head is the draft's first line when that line is exactly one of its choices
// (choiceLabels) and is either the whole draft or followed by a line break and more; the rest is what follows that
// line break. A first line that is a choice followed by a line break and nothing ("Yes\n") is no head: read as one,
// it would come back as "Yes" and lose the break. join: the head alone, the rest alone, or the two on lines of their
// own.
const choiceSplit = Object.freeze({
  parts(it, d) {
    const i = d.indexOf("\n"), first = i < 0 ? d : d.slice(0, i);
    if (first && choiceLabels(it).includes(first) && (i < 0 || i < d.length - 1)) return { head: first, rest: i < 0 ? "" : d.slice(i + 1) };
    return { head: "", rest: d };
  },
  join: (it, head, rest) => (head ? (rest ? `${head}\n${rest}` : head) : rest),
});
// A body with no head: the whole draft is the rest. A head given to join anyway is kept, on a line of its own.
const plainSplit = Object.freeze({
  parts: (it, d) => ({ head: "", rest: d }),
  join: (it, head, rest) => (head ? (rest ? `${head}\n${rest}` : head) : rest),
});

// ── a checklist's answers (2026-12-08, chartr P-0008; docs/design/Asks.md 17.3, Detail.md 14) ─────────────────────
// The answer to a checklist ask stays one draft: `1. <answer>`, `2. <answer>`, … for the lines answered, in the
// checklist's numbering, then any other words. Its head is that block of numbered lines, what the rows' fields hold;
// the rest is what the answer field holds.
// A head line is exactly `<n>. <answer>`: n written without a leading zero, greater than the line before it and at
// most the checklist's number of lines (checkLines), one space, then an answer that starts and ends with a character
// that is not whitespace and holds no line break. The head is the longest run of head lines from the draft's first
// line. Anything else (a line numbered past the checklist or out of order, "1.x", " 1. x", "1. x " with its space,
// a blank line) ends the head, and what follows is the rest: a draft typed by hand that does not fit goes whole, or
// from its first line that does not fit, into the answer field, and loses nothing.
// Two cases keep draftJoin(draftParts(d)) === d for every string d:
// - a head followed by a line break and nothing ("1. 41 GB\n") is no head: read as one it would come back without
//   the break (as a choice's "Yes\n");
// - the escape: when the rest's first line that is not blank would itself read as the head's next line ("3. …"
//   typed in the answer field after the rows' "1. …"), join puts one blank line between the head and the rest, and
//   parts takes that one blank line out again. So a head put in comes back out with exactly its rest, whatever was
//   typed. The blank line is the draft's alone: the answer sheet leaves blank lines out (confluence.js answerLines).
const CHECK_LINE = /^([1-9]\d*)\. (\S(?:.*\S)?)$/;
// {n, answer} when `line` is a head line after number `after` in a checklist of `of` lines; else null.
const headLine = (line, after, of) => {
  const m = CHECK_LINE.exec(line);
  if (!m) return null;
  const n = Number(m[1]);
  return n > after && n <= of ? { n, answer: m[2] } : null;
};
// The head lines from the top of `lines`: {k, last}, k how many, last the last one's number (0: none).
const headRun = (lines, of) => {
  let k = 0, last = 0;
  for (; k < lines.length; k++) { const h = headLine(lines[k], last, of); if (!h) break; last = h.n; }
  return { k, last };
};
// Whether `text`'s first line that is not blank would read as a head line after number `last`.
const continuesHead = (text, last, of) => Boolean(headLine(String(text).replace(/^\n+/, "").split("\n")[0], last, of));
const checkSplit = Object.freeze({
  parts(it, d) {
    const of = checkLines(it), lines = d.split("\n"), { k, last } = headRun(lines, of);
    if (!k) return { head: "", rest: d };
    const head = lines.slice(0, k).join("\n");
    if (k === lines.length) return { head, rest: "" };
    const after = lines.slice(k).join("\n");
    if (after === "") return { head: "", rest: d };
    if (after.startsWith("\n") && continuesHead(after, last, of)) return { head, rest: after.slice(1) };
    return { head, rest: after };
  },
  join(it, head, rest) {
    if (!head) return rest;
    if (!rest) return head;
    const of = checkLines(it), { last } = headRun(head.split("\n"), of);
    return continuesHead(rest, last, of) ? `${head}\n\n${rest}` : `${head}\n${rest}`;
  },
});
// A field's text as a line's answer: every line break, with the whitespace around it, one space; the ends trimmed.
// "" is a line not answered.
// The breaks: CR, LF and the two Unicode line terminators (U+2028, U+2029), which a regex's "." does not cross either.
const BREAKS = new RegExp(`\\s*[\\r\\n${String.fromCharCode(0x2028, 0x2029)}]+\\s*`, "g");
export const checkAnswer = (v) => String(v ?? "").replace(BREAKS, " ").trim();
// The head the rows' fields make ("compose"): values, one per line of the ask's checklist in order (a missing or
// blank one is a line not answered), each read by checkAnswer; `<n>. <answer>` for each line answered. Always a head
// checkSplit reads back whole.
export function checklistHead(it, values) {
  const of = checkLines(it), v = Array.isArray(values) ? values : [], out = [];
  for (let i = 0; i < of; i++) { const a = checkAnswer(v[i]); if (a) out.push(`${i + 1}. ${a}`); }
  return out.join("\n");
}
// The rows' values a head holds ("read back"): one per line of the ask's checklist, "" for a line not answered. Read
// from the head's top as checkSplit reads it: checklistHead(it, checklistValues(it, h)) === h for every head h
// draftParts gives. A whole draft: pass draftParts(it, draft).head.
export function checklistValues(it, head) {
  const of = checkLines(it), out = Array(of).fill("");
  let last = 0;
  for (const line of String(head ?? "").split("\n")) { const h = headLine(line, last, of); if (!h) break; out[h.n - 1] = h.answer; last = h.n; }
  return out;
}
// How many of an ask's checklist lines its draft answers (the dialog's segments under the title read the head it holds;
// the panel's row reads the stored draft: listing.js checklistAnswered, a copy test_detail.mjs holds equal to this).
export const checklistCount = (it, draft) => checklistValues(it, draftParts(it, draft).head).filter(Boolean).length;

// ── a step's tick and a yes-or-no's pick (2026-12-25, docs/design/Asks.md 22.1, Detail.md 21.2) ───────────────────
// Nothing new in the draft's form: a ticked step is the line `N. done`, a yes-or-no `N. yes` or `N. no`, and a row
// not ticked or picked has no line, so the one composer (checklistHead) makes the head from every row whatever its
// type, and checklistValues reads it back. What a row shows of its line's answer, by its type:
// - a step is ticked when its line has any answer (a draft typed before the ask was declared again with types still
//   shows as done; unticking clears it): stepTicked;
// - a yes-or-no shows "yes" for `yes` and "no" for `no`, in any case, and neither (null) for any other answer, which
//   still counts as answered (its mark, the segments, the rail) until a pick replaces it: yesNoOf.
// What a click writes, from the line's answer before it: tickStep, "done" when not ticked, "" (no line) when ticked;
// pickYesNo, the pick ("yes" or "no"), or "" when the row already shows that pick (a click again takes it back); a pick
// that is neither changes nothing.
export const CHECK_MARKS = Object.freeze({ done: "done", yes: "yes", no: "no" });
export const stepTicked = (v) => checkAnswer(v) !== "";
export function yesNoOf(v) {
  const a = checkAnswer(v).toLowerCase();
  return a === CHECK_MARKS.yes || a === CHECK_MARKS.no ? a : null;
}
export const tickStep = (v) => (stepTicked(v) ? "" : CHECK_MARKS.done);
export function pickYesNo(v, pick) {
  if (pick !== CHECK_MARKS.yes && pick !== CHECK_MARKS.no) return checkAnswer(v);
  return yesNoOf(v) === pick ? "" : pick;
}

// One per body bodyOf names.
const SPLITTERS = Object.freeze({ choice: choiceSplit, checklist: checkSplit, free: plainSplit });
const splitterOf = (it) => SPLITTERS[bodyOf(it)] ?? plainSplit;

// {head, rest} of an ask's draft (a string; anything else reads as ""): head what its body owns ("" for none), rest
// what the answer field shows.
export const draftParts = (it, draft) => splitterOf(it).parts(it, typeof draft === "string" ? draft : String(draft ?? ""));
// The draft made from a head and the field's rest (either may be "").
export const draftJoin = (it, head, rest) => splitterOf(it).join(it, String(head ?? ""), String(rest ?? ""));

// The frame's size in px (the board: 860 × 430; BUILD-NOTES-detail.md 22.1: an overlay takes pixels and nothing
// resizes an open one, so the height is chosen before it opens). width: the dialog's (the board's 860 until
// 2026-12-09, Detail.md 18: 940, since the owner types longer answers than the board was drawn for; the rail keeps
// its width, so the ask gets the gain); rail: the rail's width; floor
// and ceil: the least and the most height (a script cannot read the window's size, so the most is a number that fits
// a laptop's window); guess: the height when the opener gives no ask. The rest are the estimate's parts at text scale
// 1, in px (Detail.md 10.6): head, the header's padding, its line and the gap under it (2026-12-08, chartr P-0015,
// Detail.md 15: 34 before the header took a 1 px line under it and 12 px of room above that line, where it had 2, so
// 34 + 10 + 1); title, one line of the title (two at
// most; the characters a line of it holds, as of every text whose line spans the ask's width, come from that width:
// lineChars, MEASURE, below); segs, a checklist's segments under the title and the gap above them (Detail.md 14);
// foot, the footer; pad, the body's padding; gap, between the body's parts; explain, a line of the agent's explanation;
// quote, the quote line; a checklist's rows (Detail.md 14) in their box (rowBox, its line
// above and below), rowSep apart (the line between two rows), each rowPad (its padding, above and below) plus the
// taller of its line's text (rowLine a line) and its field beside it (since 2026-12-09, Detail.md 17, as in 14; in 16
// the field was under the line): rowField at one row (its padding and line), and for an ask that takes an answer
// rowFieldRow each row more of the answer it holds, up to CHECK_FIELD.maxRows. How many characters a line or a field's
// row holds comes from the share of the row each has (checkChars): the row is the ask's width (askWidth: the rail open
// or shut, Detail.md 18) less rowSides (the body's padding, the box's line, the row's padding), the field
// CHECK_FIELD.share of it and at least CHECK_FIELD.minWidth, the line what is left less rowMark (the mark and the two
// gaps), a field's row its width less rowFieldPad (its line and padding), at rowCharPx a character of 14 px text times
// the text scale. Since 2026-12-25 (Detail.md 21.3) a step's row has no field: its line holds the row less
// rowStepMark (the mark's column and the one gap beside the text; checkStepChars), and the row is its padding plus the
// taller of its line's text and the line's band (CHECK_FIELD.band); a yes-or-no's row has its two buttons in the
// field's column, so its line holds what a text row's does (checkChars' line), and the row is its padding plus the
// taller of that text and the band (the buttons stand in the band); chips, a row of option chips (chipsPerRow to a
// row; a checklist's, after its rows); a choice's cards (Detail.md 13), two to a row (cardsPerRow) cardsGap apart: a card's padding and border, both sides
// told (cardPad), its label's lines (cardLabel a line, beside the star and the tick), then, when it has a
// consequence, the gap under the label (cardGap) and the consequence's lines (cardLine a line), a row as tall as its
// taller card; field, the answer field at one row, and fieldRow, each row more (of what it shows: the draft less a
// picked card's line); result, what an ask that takes no answer shows instead (an unconfirmed ask's words, a closed
// one's result, an archived one's). The characters a line holds of the title, the explanation, the answer field and a
// card's label and consequence: lineChars (below), from the ask's width.
export const FRAME = { width: 940, rail: 248, floor: 430, ceil: 720, guess: 600, head: 45, title: 24, segs: 12, foot: 56,
  pad: 24, gap: 12, explain: 21, quote: 32, rowBox: 2, rowSep: 1, rowPad: 20, rowLine: 21,
  rowField: 36, rowFieldRow: 21, rowSides: 78, rowMark: 52, rowFieldPad: 22, rowCharPx: 7.3, rowStepMark: 36,
  chips: 30, chipsPerRow: 4,
  cardsPerRow: 2, cardsGap: 12, cardPad: 30, cardLabel: 20, cardGap: 6, cardLine: 18,
  field: 36, fieldRow: 21, result: 54 };

// The ask's width in px (2026-12-09, Detail.md 18): the dialog's less the rail while the rail is drawn, the dialog's
// whole width when the rail is shut (the dialog's own width does not change).
export const askWidth = (shut = false) => FRAME.width - (shut === true ? 0 : FRAME.rail);

// How many characters a line of each of the ask's texts holds, from the ask's width (2026-12-09, Detail.md 18; they were
// numbers for the 612 px the 860 px dialog left beside its rail). A text's room is the ask's width × share less its
// inset, the px of its line that hold no text of it (paddings, lines, gaps, the icons and controls beside it, read from
// the code that draws it); px is what one of its characters takes on average at text scale 1, each calibrated so that
// the old ask's 612 px give the old counts (the title 52, with the header's 124 px as they were before the rail's toggle
// joined it; the explanation 76; the answer field 70; a card's label 24 and its consequence 36). The text scale is not
// counted here, as it was not before. A checklist's rows are measured from the same width by checkChars (below), which
// counts the text scale.
export const MEASURE = Object.freeze({
  // The title (detail.js askHead): the header's padding (24 + 24); the rail's toggle (24), the tile (28) and close (24),
  // each with the 12 px gap beside it. 18 px, semibold.
  title: Object.freeze({ share: 1, inset: 160, px: 9.38 }),
  // The explanation: the body's padding (24 + 24). 14 px.
  explain: Object.freeze({ share: 1, inset: 48, px: 7.42 }),
  // The answer field's text (views.js answerBox): the body's padding, then the field's frame: its line (1 + 1), its
  // padding (12 + 3), the note icon (16), the attach control and Paste answer (28 each) and the three 10 px gaps. 14 px.
  field: Object.freeze({ share: 1, inset: 167, px: 6.35 }),
  // A card's label (body-choice.js): half the body less half the 12 px between two cards (the body's padding and that
  // gap, 60, halved: 30), the card's padding and line (30), then the star (16) and the tick (18) with the three 5 px
  // gaps beside them (49). 15 px, semibold.
  cardLabel: Object.freeze({ share: 0.5, inset: 109, px: 8.2 }),
  // A card's consequence: the card's whole inner width (30 + 30). 13 px.
  cardLine: Object.freeze({ share: 0.5, inset: 60, px: 6.83 }),
});
// {title, explain, field, cardLabel, cardLine}: the characters to a line of each at an ask `width` px wide (askWidth;
// the open rail's when none is given), at least one.
export function lineChars(width = askWidth()) {
  const w = Number(width) > 0 ? Number(width) : askWidth(), out = {};
  for (const [k, m] of Object.entries(MEASURE)) out[k] = Math.max(1, Math.floor((w * m.share - m.inset) / m.px));
  return out;
}

// The lines a text takes at `per` characters to a line, each of its own lines at least one; none for no text.
const linesOf = (text, per) => (String(text ?? "").trim() ? String(text).trim().split(/\r?\n/).reduce((n, l) => n + Math.max(1, Math.ceil(l.trim().length / per)), 0) : 0);

// A checklist row's line and its field side by side (2026-12-09, Detail.md 17): the characters of 14 px text at text
// scale s that a line holds beside the mark and the field, and that one row of the field holds, in an ask `width` px
// wide (askWidth: since Detail.md 18 the rail can be shut, so the caller gives the width the rows will have; the open
// rail's when none is given), so it follows the dialog's width and the rail's state (at the board's 612 px, 860 less
// 248: the field its least, 220 px; the line 262 px, 36 characters; a field's row 198 px, 27; at 692 px, 940 less the
// open rail: 43 and 31; at 940 px, the rail shut: 64 and 44). {line, field}, each at least 1.
export function checkChars(s = 1, width = askWidth()) {
  const F = FRAME, per = F.rowCharPx * (Number(s) > 0 ? Number(s) : 1), row = (Number(width) > 0 ? Number(width) : askWidth()) - F.rowSides;
  const field = Math.max(CHECK_FIELD.minWidth, CHECK_FIELD.share * row);
  return { line: Math.max(1, Math.round((row - field - F.rowMark) / per)), field: Math.max(1, Math.round((field - F.rowFieldPad) / per)) };
}
// A step's row (2026-12-25, Detail.md 21.3): no field beside its line, so the characters of 14 px text at text scale s
// its line holds at the row's whole width, less the mark's column and the one gap beside the text (FRAME.rowStepMark),
// in an ask `width` px wide (as checkChars). At least 1. (A yes-or-no's line is beside its buttons in the field's
// column: checkChars(s, width).line.)
export function checkStepChars(s = 1, width = askWidth()) {
  const F = FRAME, per = F.rowCharPx * (Number(s) > 0 ? Number(s) : 1), row = (Number(width) > 0 ? Number(width) : askWidth()) - F.rowSides;
  return Math.max(1, Math.round((row - F.rowStepMark) / per));
}

// The height of a choice's cards (Detail.md 13) at text scale s, C the line lengths at the ask's width (lineChars):
// rows of FRAME.cardsPerRow, each as tall as its tallest card. 0 for an ask with no choices.
function cardsHeight(it, s, C = lineChars()) {
  const F = FRAME, labels = choiceLabels(it), leads = leadsOf(it) ?? [], px = (n) => n * s;
  const card = (i) => F.cardPad + px(F.cardLabel) * Math.max(1, linesOf(labels[i], C.cardLabel))
    + (leads[i] ? F.cardGap + px(F.cardLine) * linesOf(leads[i], C.cardLine) : 0);
  let h = 0;
  for (let r = 0; r * F.cardsPerRow < labels.length; r++) {
    const row = labels.slice(r * F.cardsPerRow, (r + 1) * F.cardsPerRow).map((_l, k) => card(r * F.cardsPerRow + k));
    h += (r ? F.cardsGap : 0) + Math.max(...row);
  }
  return h;
}

// An ask's frame, {width, height} in px (detailSpec): the header with its title's lines (one or two) and a checklist's
// segments, the body's parts as Detail.md 10, 13 and 14 draw them (the explanation's lines, the quote line, a
// checklist's rows, a choice's cards or a checklist's option chips, the answer field at the rows what it shows takes, between fieldRows' least and
// most, for an ask that takes an answer, else what says why not), and the footer; every text height at the text
// scale. Between FRAME.floor and FRAME.ceil: a taller body scrolls (the whole reply, opened from the quote line, is not
// counted). No ask: the guess. shut (2026-12-09, Detail.md 18): the rail shut, so the ask has the dialog's whole width
// and its lines hold more (lineChars of askWidth(shut), and a checklist's rows checkChars of the same width); by default
// the rail is open, the narrower ask and so the taller estimate. The width is the dialog's either way.
export function askSize(it, { scale = 1, shut = false } = {}) {
  const F = FRAME, s = Number(scale) > 0 ? Number(scale) : 1, W = askWidth(shut === true), C = lineChars(W);
  if (!isAsk(it)) return { width: F.width, height: F.guess };
  const px = (n) => n * s;
  const title = Math.min(2, Math.max(1, Math.ceil(squashed(it.text).length / C.title)));
  const summary = typeof it.summary === "string" ? it.summary.trim() : "";
  const parts = [];
  if (summary) parts.push(px(F.explain) * linesOf(summary, C.explain));
  parts.push(px(F.quote));
  const takes = !it.archiveFile && (it.status === "open" || it.status === "answered" || it.status === "deferred" || it.status == null);
  // A checklist's rows (Detail.md 14; since 2026-12-09, 17): each the taller of its line's text (at the characters its
  // share of the row holds at the ask's width W, checkChars; CHECK_FIELD.inset lower when the field takes typing) and
  // its field beside it, one row high, or for an ask that takes an answer as many rows as the answer it holds takes, up
  // to CHECK_FIELD.maxRows (a field that takes no typing shows its answer on one line). Since 2026-12-25 (Detail.md 21.3)
  // a step's row is the taller of its line's text at the row's whole width (checkStepChars) and the line's band, and a
  // yes-or-no's the taller of its line's text beside its buttons (checkChars' line) and the band; neither has a field.
  const rows = checkList(it);
  if (rows.length) {
    const answers = checklistValues(it, draftParts(it, typeof it.draft === "string" ? it.draft : "").head), per = checkChars(s, W);
    const types = checklistTypes(it), stepPer = checkStepChars(s, W);
    const fieldOf = (i) => (takes ? Math.min(CHECK_FIELD.maxRows, Math.max(CHECK_FIELD.minRows, linesOf(answers[i], per.field))) : CHECK_FIELD.minRows);
    const lineOf = (l) => (takes ? CHECK_FIELD.inset : 0) + px(F.rowLine) * Math.max(1, linesOf(l, per.line));
    const banded = (l, chars) => Math.max(px(CHECK_FIELD.band), px(F.rowLine) * Math.max(1, linesOf(l, chars)));
    const rowOf = (l, i) => (types[i] === "step" ? banded(l, stepPer) : types[i] === "yesno" ? banded(l, per.line)
      : Math.max(lineOf(l), px(F.rowField) + (fieldOf(i) - 1) * px(F.rowFieldRow)));
    parts.push(F.rowBox + F.rowSep * (rows.length - 1) + rows.reduce((h, l, i) => h + F.rowPad + rowOf(l, i), 0));
  }
  if (bodyOf(it) === "choice") parts.push(cardsHeight(it, s, C));
  else if (hasChoices(it)) {
    const n = Array.isArray(it.options) && it.options.length ? it.options.length : 2;
    parts.push(Math.ceil(n / F.chipsPerRow) * px(F.chips));
  }
  if (takes) {
    const rows = fieldRows(it), drafted = linesOf(draftParts(it, typeof it.draft === "string" ? it.draft : "").rest, C.field);
    parts.push(px(F.field) + (Math.min(rows.max, Math.max(rows.min, drafted)) - 1) * px(F.fieldRow));
  } else parts.push(px(F.result));
  const body = F.pad + parts.reduce((a, b) => a + b, 0) + F.gap * (parts.length - 1);
  const h = F.head + title * px(F.title) + (rows.length ? F.segs : 0) + body + F.foot;
  return { width: F.width, height: Math.round(Math.min(F.ceil, Math.max(F.floor, h))) };
}

// The frame for a rail (detailSpec; the second review's fix 2): the tallest askSize of the asks given (the shown one
// and the rail's records the opener worked out: listing.js laneOf, then railOf), so the first-opened ask's height does
// not govern the walk along the rail. Each askSize is between FRAME.floor and FRAME.ceil, so their largest is too;
// no ask among them: the guess. shut: each estimated with the rail shut (askSize's; detailSpec says when, opensShut).
export function railSize(items, { scale = 1, shut = false } = {}) {
  const asks = (Array.isArray(items) ? items : []).filter(isAsk);
  if (!asks.length) return askSize(null, { scale });
  return { width: FRAME.width, height: Math.max(...asks.map((it) => askSize(it, { scale, shut }).height)) };
}

// ── the rail shut or open (2026-12-09, Detail.md 18) ──────────────────────────────────────────────────────────────
// The rail can be shut (the toggle at the left end of the ask's header; then it is not drawn and the ask takes the
// dialog's whole width), and is shut by default when it lists one ask: it would say nothing the title does not. A
// rail of more starts as the person last left a rail of more (the dialog's localStorage under RAIL_KEY, "shut" or
// "open"; railPref reads it), open when nothing is kept. A click overrides the default for that dialog until it closes
// (detail.js railShut); only a click on a rail of more is kept for the next one.
export const RAIL_KEY = "detail.rail";
// A kept choice as read back: "shut", "open", or null for anything else (nothing kept, a value of another build).
export const railPref = (v) => (v === "shut" || v === "open" ? v : null);
// Whether a rail of `of` asks starts shut, `kept` the choice kept from a rail of more: one ask (or none), shut, always;
// more, shut only when the kept choice says so.
export const railStartsShut = (of, kept = null) => !(Number(of) > 1) || railPref(kept) === "shut";
// The rail the opener sizes the dialog for (detailSpec): shut when the rail it gives (the panel's railFor: the rail's
// records, the shown ask among them) lists exactly one ask, as railStartsShut has it. Given no rail, the dialog works
// its rail out itself and may list more; given more, the kept choice decides, which the opener cannot read (a dialog's
// localStorage is its own copy's): both are sized for the open rail, the narrower ask and so the taller estimate, so
// a rail shut there leaves room to spare rather than a body that scrolls.
export const opensShut = (rail) => Array.isArray(rail) && new Set(rail.filter(isAsk).map((it) => it.id ?? it)).size === 1;

// A rail entry is done when nothing is left to give it: closed, its answer landed (answered), or an answer
// typed or picked that the sheet would carry (a draft that is not blank; a candidate takes none).
export const railDone = (it) => isShut(it) || it?.status === "answered" || (it?.status !== "unconfirmed" && squashed(it?.draft) !== "");

// The rail (the lead's rule, chartr P-0005): the asks of the lane the shown ask is drawn in, in the panel's order
// (lane: listing.js laneOf's {lane, ids}, which the caller computes), questions left out. In the asks lane (ASKED OF
// YOU) that is the panel's one flat list, every turn's asks (2026-12-10, Detail.md 19; the shown ask's turn group
// before), so paging walks every listed ask; a fold's lane is that fold's asks, whatever their turn. recordOf(id): the
// record (the store's item, or an archived line). The shown ask is always on it, alone should the lane not hold it.
// {lane, turn (the shown ask's), entries: [{id, done, current}], at (from 1), of, prev, next (null at the ends: no
// wrap), done (how many), share (done of `of`, 0 to 1)}.
export function railOf(lane, recordOf, current) {
  const get = typeof recordOf === "function" ? recordOf : () => null;
  const cur = get(current);
  let ids = (Array.isArray(lane?.ids) ? lane.ids : []).filter((id) => isAsk(get(id)));
  if (!ids.includes(current)) ids = cur ? [current] : [];
  const entries = ids.map((id) => ({ id, done: railDone(get(id)), current: id === current }));
  const i = ids.indexOf(current), done = entries.filter((e) => e.done).length;
  return { lane: lane?.lane ?? null, turn: cur?.anchor?.turn ?? null, entries, at: i + 1, of: ids.length,
    prev: i > 0 ? ids[i - 1] : null, next: i >= 0 && i < ids.length - 1 ? ids[i + 1] : null, done, share: ids.length ? done / ids.length : 0 };
}

// How many answers the sheet carries (the rail's primary button: Reader copyAnswers' rule, with the shown ask as its
// own): the agent asks of `items` (one session's), whatever their turn (2026-12-10, Detail.md 19: what the list's paste
// block pastes), that are open, or are `own` and not closed, with an answer typed or picked.
export function sheetCount(items, own = null) {
  return (Array.isArray(items) ? items : []).filter((it) => isAsk(it)
    && (it.status === "open" || (it.id === own && !isShut(it))) && squashed(it.draft) !== "").length;
}

// The header's tile (Asks-UX.md 3): its glyph is the kind (an icon of mods/ledgr/icons, or null: a kind without one
// gets a dot), its tone the level while the ask waits on the person (blocking "blocked", needed "accent"); anything
// else (a suggestion, a candidate, a closed or archived ask, no level) "dim". level: the level shown (listing.js
// shownLevel); waiting: open, answered or deferred, not below the threshold.
export const KIND_ICONS = Object.freeze({ confirm: "kind-confirm", decide: "kind-decide", provide: "kind-provide" });
export function tileOf({ kind = null, level = null, waiting = false } = {}) {
  const tone = waiting && level === "blocking" ? "blocked" : waiting && level === "needed" ? "accent" : "dim";
  return { icon: Object.prototype.hasOwnProperty.call(KIND_ICONS, String(kind)) ? KIND_ICONS[kind] : null, tone };
}

// Herdr's app folder as ledgr names paths under it (2026-11-23, the second review's 9.4: one normalisation for
// attach.js attachDir and opener.js clipDir, so the two always agree): runs of slashes made one, a trailing slash
// dropped; null unless it is absolute, is not "/" and has no "." or ".." segment (then no path is ledgr's).
export function appRoot(home) {
  const h = typeof home === "string" ? home.replace(/\/+/g, "/").replace(/\/$/, "") : "";
  if (!h.startsWith("/") || h.split("/").slice(1).some((seg) => seg === "" || seg === "." || seg === "..")) return null;
  return h;
}

// What a record is, whatever the props' hint said (2.1): a pin by its pn_ id, a branch by br_, an item by
// its direction. null: nothing known.
export function kindOf(id, item = null) {
  const s = String(id ?? "");
  if (s.startsWith("pn_")) return "pin";
  if (s.startsWith("br_")) return "branch";
  if (item?.direction === "agent_to_human") return "ask";
  if (item?.direction === "human_to_agent") return "question";
  return null;
}

// ── the message and its passage (moved from panel.js, unchanged) ─────────
const squash = (s) => String(s ?? "").replace(/\s+/g, " ").trim();
const plain = (s) => squash(String(s ?? "").replace(/[`*_#>]+/g, ""));
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// [start, end) of the quote in the message text, tolerant of whitespace and markdown marks.
export function locate(text, quote) {
  if (!text || !quote) return null;
  const q = String(quote).trim();
  const i = text.indexOf(q);
  if (i >= 0) return [i, i + q.length];
  const words = plain(q).split(" ").filter(Boolean).slice(0, 25);
  if (!words.length) return null;
  try {
    const m = new RegExp(words.map(escapeRe).join("[\\s`*_#>]+")).exec(text);
    return m ? [m.index, m.index + m[0].length] : null;
  } catch { return null; }
}

// The anchoring message split around the paragraph that holds the quote, so that paragraph can
// be drawn highlighted (TextView's bold is not visibly heavier at panel sizes). Not whole: about
// 600 characters of context either side, cut at paragraph breaks.
export function passageParts(text, quote, whole) {
  const span = locate(text, quote);
  if (!span) return { before: whole || text.length <= 1400 ? text : text.slice(0, 1400) + "\n\n…", hit: null, after: "" };
  const [a, b] = span;
  const pa = text.lastIndexOf("\n\n", a);
  let start = pa < 0 ? 0 : pa + 2;
  const pb = text.indexOf("\n\n", b);
  let end = pb < 0 ? text.length : pb;
  // A long paragraph with line breaks (a list): highlight only the lines that hold the quote.
  if (end - start > 300 && text.slice(start, end).includes("\n")) {
    start = Math.max(start, text.lastIndexOf("\n", a - 1) + 1);
    const nl = text.indexOf("\n", b);
    end = nl < 0 || nl > end ? end : nl;
  }
  let before = text.slice(0, start), after = text.slice(end);
  if (!whole) {
    if (before.length > 600) { const c = before.indexOf("\n\n", before.length - 600); before = "…\n\n" + before.slice(c < 0 ? before.length - 600 : c + 2); }
    if (after.length > 600) { const c = after.lastIndexOf("\n\n", 600); after = after.slice(0, c > 0 ? c : 600) + "\n\n…"; }
  }
  return { before: before.trim(), hit: text.slice(start, end).trim(), after: after.trim() };
}

// ── text through a markdown TextView (2.3) ───────────────────────────────
// The ASCII punctuation markdown (CommonMark and GFM) reads as syntax somewhere: emphasis, code, links,
// images, headings, lists, quotes, tables, strikethrough, entities, autolinks, setext lines, math.
// CommonMark lets a backslash escape any ASCII punctuation, so each one shows as itself.
export const MD_SYNTAX = /[\\`*_{}[\]()#+\-.!|<>~=&$^:@]/g;
const NBSP = " ";

// The person's text, a pin's passage and note, a question's quote, an answer, a conclusion: shown
// exactly as stored. Every syntax character backslash-escaped, each line break a hard break (a
// backslash at the end of the line), leading spaces as no-break spaces (markdown would strip them, or
// read four as code; a tab counts four). Trailing line breaks are dropped (a last hard break would show
// its backslash).
export function mdVerbatim(text) {
  const t = String(text ?? "").replace(/\r\n?/g, "\n").replace(/\n+$/, "");
  return t.split("\n").map((l) => l.replace(MD_SYNTAX, "\\$&")
    .replace(/^[ \t]+/, (w) => w.replace(/ /g, NBSP).replace(/\t/g, NBSP.repeat(4)))).join("\\\n");
}

// Markdown as written (an ask's text and quote, the message, a branch's last message and preamble) with
// its single line breaks kept: two spaces end every line that another line of the same paragraph
// follows. Blank lines, lines already ending in a hard break and fenced code are left alone.
export function hardBreaks(text) {
  const lines = String(text ?? "").replace(/\r\n?/g, "\n").split("\n");
  let fence = null;   // {ch, n}: inside a fenced block opened by n of ch
  return lines.map((l, i) => {
    const f = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(l);
    if (f) {
      if (!fence) fence = { ch: f[1][0], n: f[1].length };
      else if (f[1][0] === fence.ch && f[1].length >= fence.n && !f[2].trim()) fence = null;
      return l;
    }
    if (fence) return l;
    const next = lines[i + 1];
    if (next === undefined || !l.trim() || !next.trim() || /^ {0,3}(`{3,}|~{3,})/.test(next)) return l;
    return / {2}$|\\$/.test(l) ? l : `${l}  `;
  }).join("\n");
}

// ── closing (2.1, 2.7, 3.1) ──────────────────────────────────────────────
// After a staging (nav.js stageIntoPrompt's result r): pasted, or on the clipboard with the target's
// pane focused (off, focus, plain, blocked), the dialog closes and the pane keeps the keyboard; gone,
// clipboard and error focused nothing, so it stays open with the status line saying what to do.
export const STAGE_CLOSES = { pasted: true, off: true, focus: true, plain: true, blocked: true, gone: false, clipboard: false, error: false };
export function closesAfterStage(r) {
  if (!r || typeof r !== "object") return false;
  if (r.pasted === true) return true;
  return STAGE_CLOSES[r.why] === true;
}

// Where the keyboard goes after the dialog closed, by what closed it: Esc and a closing act give it back
// to the list ("list"); a staging or a pane focused leave it in that pane ("pane"); anything else (a
// click outside, the capture box opened) leaves it where the person put it (null).
export function focusAfter(by) {
  if (by === "esc" || by === "act") return "list";
  if (by === "stage" || by === "pane") return "pane";
  return null;
}

// shared("ledgr.detail") after this dialog closed: its closed record, and the open record cleared only
// when it names this dialog, so a newer dialog's open record survives an older one closing.
export function mergeClosed(cur, mine) {
  const open = cur && typeof cur === "object" && cur.open && typeof cur.open === "object" ? cur.open : null;
  return { open: open && open.overlay !== mine?.overlay ? open : null, closed: mine ?? null };
}

// The Conclude text kept for a branch (localStorage KEEP_KEY, the plain object read from it): offered
// back when it is under a day old and newer than the branch's posted conclusion (postedAt), else null.
export function keptConclude(kept, branchId, now = Date.now(), postedAt = null) {
  const k = kept && typeof kept === "object" ? kept[branchId] : null;
  if (!k || typeof k.text !== "string" || !k.text.trim()) return null;
  const at = Number(k.at);
  if (!Number.isFinite(at) || now - at >= DAY) return null;
  if (postedAt !== null && postedAt !== undefined && Number(postedAt) >= at) return null;
  return k.text;
}

// The kept texts with this branch's set to `text` (at `now`), or dropped when the text is empty; entries
// a day old or more go.
export function keepConclude(kept, branchId, text, now = Date.now()) {
  const out = {};
  for (const [k, v] of Object.entries(kept && typeof kept === "object" ? kept : {})) {
    if (k !== branchId && v && typeof v.text === "string" && Number.isFinite(Number(v.at)) && now - Number(v.at) < DAY) out[k] = v;
  }
  if (typeof text === "string" && text.trim()) out[branchId] = { text, at: now };
  return out;
}

// ⌘Enter's own line break (2026-11-11, defensive: gpui's multi-line Enter handler may insert one at the
// caret before the paste fires): true when `now` is `before` with exactly one "\n" inserted anywhere
// (the start, the middle, the end). The dialog then puts `before` back before the sheet is made.
export function strayBreak(before, now) {
  const a = String(before ?? ""), b = String(now ?? "");
  if (b.length !== a.length + 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return b[i] === "\n" && b.slice(i + 1) === a.slice(i);
}
