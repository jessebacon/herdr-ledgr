// ledgr detail dialog, the pure half (docs/design/Detail.md 2.9): the dialog's props and its overlay
// spec (and the settings dialog's, settings.js: SETTINGS, settingsProps, settingsSpec), which kind a record is, the message split around its passage (moved from panel.js), text shown
// exactly as stored through a markdown TextView, and the close rules: which staging results close the
// dialog, how its closed record merges into shared("ledgr.detail"), and the Conclude text it keeps in
// localStorage. Since 2026-12-08 also the ask's frame's pure parts (Detail.md 9): the body an ask is drawn with
// (bodyOf), its size in px (FRAME, askSize, detailSpec's for an ask), the rail (railOf, railDone), the count the
// primary button pastes (sheetCount) and the header's tile (tileOf). Imports nothing (no herdr, no gpui, no other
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
// question, a pin or a branch keeps today's shares of the window.
export function detailSpec(p = {}) {
  const ask = p?.kind === "ask" ? railSize([p?.item ?? null, ...(Array.isArray(p?.rail) ? p.rail : [])], { scale: p?.scale }) : null;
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

// An open ask's answer box (2026-11-23): the left column's main region, as tall as the column leaves free,
// at least minRows rows of its text (12.5 px times the text scale, a row taken as rowEm of that: generous, so
// the rows the textarea is told never overflow the height it is given), past that it scrolls inside. In a
// short column (the minimum over shortShare of the column's height: a small window, a large text scale) the
// minimum is that share instead, never under floorRows rows. frame: the bordered frame's padding and border
// (views.js answerBox: py 5, border 1); inner: the textarea's own padding (not known: an estimate, used only
// for the rows it is told). margin: what is left free under the column's content, so filling it exactly never
// shows a scrollbar. hysteresis: a growth smaller than this is not made (no relayout for a pixel); a shrink always is.
export const ANSWER_BOX = { minRows: 8, floorRows: 3, shortShare: 0.6, size: 12.5, rowEm: 1.7, frame: 12, inner: 8, margin: 2, hysteresis: 4 };
export const answerRowPx = (scale = 1) => ANSWER_BOX.size * (Number(scale) > 0 ? Number(scale) : 1) * ANSWER_BOX.rowEm;
const rowsPx = (n, scale) => Math.round(n * answerRowPx(scale) + ANSWER_BOX.frame + ANSWER_BOX.inner);

// The frame's least height in px: minRows rows, or in a short column (col: its height, 0 when not measured
// yet) shortShare of it, never under floorRows rows.
export function answerMinFrame(scale = 1, col = 0) {
  const min = rowsPx(ANSWER_BOX.minRows, scale);
  if (!(Number(col) > 0) || min <= col * ANSWER_BOX.shortShare) return min;
  return Math.max(rowsPx(ANSWER_BOX.floorRows, scale), Math.round(col * ANSWER_BOX.shortShare));
}

// The frame's height in px from what the dialog measured (detail.js fitAnswer): col, the left column's height;
// used, everything in it but the frame (its padding, the parts above and below, the ANSWER section's title,
// hint row and the gaps). The free height less the margin, at least answerMinFrame; current (the height drawn
// now) is kept only while it still fits and is under the hysteresis short of it (review fix 7.8: a column a
// pixel shorter shrinks the frame at once, so it never overhangs), and is at least the minimum. Nothing
// measured yet: current, else the minimum.
export function answerFrame({ col = 0, used = null, scale = 1, current = null } = {}) {
  const min = answerMinFrame(scale, col);
  const cur = Number.isFinite(current) && current > 0 ? Math.round(current) : null;
  if (!(Number(col) > 0) || !Number.isFinite(used) || used < 0) return cur !== null && cur >= min ? cur : min;
  const want = Math.max(min, Math.floor(col - used - ANSWER_BOX.margin));
  if (cur !== null && cur >= min && cur <= want && want - cur < ANSWER_BOX.hysteresis) return cur;
  return want;
}

// The rows the textarea is told for a frame of that height (TextareaState set_rows: should Herdr size it by
// its rows rather than by the height it is given, it still fills about the frame), at least floorRows.
export const answerRows = (frame, scale = 1) =>
  Math.max(ANSWER_BOX.floorRows, Math.floor((Number(frame) - ANSWER_BOX.frame - ANSWER_BOX.inner) / answerRowPx(scale)));

// ── the ask's frame (2026-12-08, docs/design/Asks-UX.md 3; Detail.md 9) ─────────────────────────────────────
// One dialog for every ask: a rail at the left listing the turn's asks, the ask's header (a tile, the request as its
// title, close), the body, and a footer of icons. What it is built from, pure, so the probe's second round
// (BUILD-NOTES-detail.md 22.6) can change a rule here without touching the frame. This module imports nothing
// (opener.js and attach.js load it, and their tests copy it alone), so it reads an item's fields itself, the way
// store.js and listing.js read them; test_detail.mjs holds each reading equal to theirs.
const isAsk = (it) => it?.direction === "agent_to_human";                        // store.js isAgentAsk
const isShut = (it) => it?.status === "resolved" || it?.status === "dismissed";  // store.js isClosed
const squashed = (s) => String(s ?? "").replace(/\s+/g, " ").trim();
// Choices to draw: options of its own, or Yes and No for a confirm that names none (listing.js choicesOf).
const hasChoices = (it) => isAsk(it) && ((Array.isArray(it.options) && it.options.length > 0) || it.kind === "confirm");
// The lines of its checklist (listing.js checklistOf: the non-empty strings).
const checkLines = (it) => (isAsk(it) && Array.isArray(it.checklist) ? it.checklist.filter((l) => typeof l === "string" && l.trim()).length : 0);

// The body an ask is drawn with, the seam for the pieces after the frame: "checklist" (a checklist with a line),
// "choice" (choices: listing.js choicesOf has options), else "free". Anything but an agent ask: "free".
export function bodyOf(it) {
  if (checkLines(it)) return "checklist";
  if (hasChoices(it)) return "choice";
  return "free";
}

// The frame's size in px (the board: 860 × 430; BUILD-NOTES-detail.md 22.1: an overlay takes pixels and nothing
// resizes an open one, so the height is chosen before it opens). width: the board's; rail: the rail's width; floor
// and ceil: the least and the most height (a script cannot read the window's size, so the most is a number that fits
// a laptop's window); guess: the height when the opener gives no ask. The rest are the estimate's parts at text scale
// 1, in px: head, the header's padding and the gap under it; title, one line of the title (two at most, titleChars
// to a line); foot, the footer; pad, the body's padding; gap, between the body's parts; section, a section's title;
// line, a line of the body's text (lineChars to a line; a quote at most quoteLines); chips, a row of option chips
// (chipsPerRow to a row); answer, the ANSWER section less its box (its title, the attachments row, the hint row);
// result, the section an ask that takes no answer shows instead (UNCONFIRMED, RESULT, ARCHIVED); stamp, the foot line.
export const FRAME = { width: 860, rail: 248, floor: 430, ceil: 720, guess: 600, head: 34, title: 24, titleChars: 52, foot: 56,
  pad: 24, gap: 12, section: 18, line: 19, lineChars: 84, quoteLines: 4, chips: 30, chipsPerRow: 4, answer: 92, result: 54, stamp: 14 };

// The lines a text takes at `per` characters to a line, each of its own lines at least one; none for no text.
const linesOf = (text, per) => (String(text ?? "").trim() ? String(text).trim().split(/\r?\n/).reduce((n, l) => n + Math.max(1, Math.ceil(l.trim().length / per)), 0) : 0);

// An ask's frame, {width, height} in px (detailSpec): the header with its title's lines (one or two), the body's
// parts as this round draws them (WHAT TO DO with the summary's lines and the checklist's, the option chips' rows,
// the answer box at its least for an ask that takes an answer, else the section that says why not, the quote, the
// foot line), and the footer; every text height at the text scale. Between FRAME.floor and FRAME.ceil: a taller body
// scrolls (the message under the parts is not counted; it scrolls into view). No ask: the guess.
export function askSize(it, { scale = 1 } = {}) {
  const F = FRAME, s = Number(scale) > 0 ? Number(scale) : 1;
  if (!isAsk(it)) return { width: F.width, height: F.guess };
  const px = (n) => n * s;
  const title = Math.min(2, Math.max(1, Math.ceil(squashed(it.text).length / F.titleChars)));
  const summary = typeof it.summary === "string" ? it.summary.trim() : "", lines = checkLines(it);
  const parts = [];
  if (summary || lines) parts.push(px(F.section) + px(F.line) * (linesOf(summary, F.lineChars) + (lines ? lines + (summary ? 1 : 0) : 0)));
  if (hasChoices(it)) {
    const n = Array.isArray(it.options) && it.options.length ? it.options.length : 2;
    parts.push(px(F.section) + Math.ceil(n / F.chipsPerRow) * px(F.chips));
  }
  const takes = !it.archiveFile && (it.status === "open" || it.status === "answered" || it.status === "deferred" || it.status == null);
  parts.push(takes ? px(F.answer) + answerMinFrame(s) : px(F.result));
  const quote = squashed(it.anchor?.quote);
  if (quote) parts.push(px(F.section) + px(F.line) * Math.min(F.quoteLines, linesOf(quote, F.lineChars)));
  parts.push(px(F.stamp));
  const body = F.pad + parts.reduce((a, b) => a + b, 0) + F.gap * (parts.length - 1);
  const h = F.head + title * px(F.title) + body + F.foot;
  return { width: F.width, height: Math.round(Math.min(F.ceil, Math.max(F.floor, h))) };
}

// The frame for a rail (detailSpec; the second review's fix 2): the tallest askSize of the asks given (the shown one
// and the rail's records the opener worked out: listing.js laneOf, then railOf), so the first-opened ask's height does
// not govern the walk along the rail. Each askSize is between FRAME.floor and FRAME.ceil, so their largest is too;
// no ask among them: the guess.
export function railSize(items, { scale = 1 } = {}) {
  const asks = (Array.isArray(items) ? items : []).filter(isAsk);
  if (!asks.length) return askSize(null, { scale });
  return { width: FRAME.width, height: Math.max(...asks.map((it) => askSize(it, { scale }).height)) };
}

// A rail entry is done when nothing is left to give it this turn: closed, its answer landed (answered), or an answer
// typed or picked that the sheet would carry (a draft that is not blank; a candidate takes none).
export const railDone = (it) => isShut(it) || it?.status === "answered" || (it?.status !== "unconfirmed" && squashed(it?.draft) !== "");

// The rail (the lead's rule, chartr P-0005): the asks of the lane the shown ask is drawn in, in the panel's order
// (lane: listing.js laneOf's {lane, ids}, which the caller computes), questions left out; in the asks lane (ASKED OF
// YOU) only those of the shown ask's turn: the panel's turn group. recordOf(id): the record (the store's item, or an
// archived line). The shown ask is always on it, alone should the lane not hold it. {lane, turn, entries: [{id, done,
// current}], at (from 1), of, prev, next (null at the ends: no wrap), done (how many), share (done of `of`, 0 to 1)}.
export function railOf(lane, recordOf, current) {
  const get = typeof recordOf === "function" ? recordOf : () => null;
  const cur = get(current);
  let ids = (Array.isArray(lane?.ids) ? lane.ids : []).filter((id) => isAsk(get(id)));
  if (lane?.lane === "asks") ids = ids.filter((id) => get(id)?.anchor?.turn === cur?.anchor?.turn);
  if (!ids.includes(current)) ids = cur ? [current] : [];
  const entries = ids.map((id) => ({ id, done: railDone(get(id)), current: id === current }));
  const i = ids.indexOf(current), done = entries.filter((e) => e.done).length;
  return { lane: lane?.lane ?? null, turn: cur?.anchor?.turn ?? null, entries, at: i + 1, of: ids.length,
    prev: i > 0 ? ids[i - 1] : null, next: i >= 0 && i < ids.length - 1 ? ids[i + 1] : null, done, share: ids.length ? done / ids.length : 0 };
}

// How many answers the turn's sheet carries (the rail's primary button: Reader copyAnswers' rule, with the shown ask
// as its own): the agent asks of `items` (one session's) at `turn` that are open, or are `own` and not closed, with an
// answer typed or picked.
export function sheetCount(items, turn, own = null) {
  return (Array.isArray(items) ? items : []).filter((it) => isAsk(it) && it.anchor?.turn === turn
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
