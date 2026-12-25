// ledgr detail dialog (docs/design/Detail.md 6.2), under Node, self-contained: it copies the mod's .js files
// into a scratch folder with stub `herdr`, `gpui-kit` and `gpui-base` modules and checks
//   the pure half: detailing.js (detailProps, detailSpec, kindOf, locate, passageParts, mdVerbatim,
//     hardBreaks, closesAfterStage, focusAfter, mergeClosed, keptConclude, keepConclude), the new words.js
//     keys (stageLabels().quick, pinUseLines, copiedWords, detailHints), fixtures.js (every demo case of
//     2.10, P3 archived, the forgotten-session pin, DEMO_DETAIL), main.js as text (the detail view before
//     isCapture, close awaits release);
//   the dialog itself (detail.js with views.js): every demo case renders in one and two columns (each
//     element method is checked against gpui-kit.d.ts when it is found), the sections and the marked
//     passage, and the flows through its own clicks: an option, Paste answer, Done (the act written, then
//     the close), Esc, a staging closing it, retargeting, the Conclude editor, the closed record; Esc while
//     a paste or a closing act's write is pending, Paste into trunk closing at once, a record that reaches
//     the store after the dialog opened, a branch in its first turn, commands naming a branch by hc name;
//   the answer box (2026-11-11): a Textarea (since 2026-12-08 growing with its text, one row or three to eight,
//     "Add to your answer" its placeholder), its line breaks
//     kept in the draft and in the sheet, Enter a new line, ⌘Enter (the btw command or the box's own submit,
//     one paste for both) the turn's sheet with a suggestion's answer, only while the dialog holds the
//     keyboard; next and previous: "2 of 11", the lane in the panel's order, no wrap, the draft posted before
//     a move, the open record following;
//   an ask's body (2026-12-08, chartr P-0006, Detail.md 10): no section label; the explanation (the summary whole:
//     markdown, linkified, selectable, muted), the quote line (one line, its tooltip the quote whole, its chevron
//     opening the whole reply under it: the passage marked and brought into view once per open, around and whole,
//     Go to anchor and the Copy actions there; closed on a move), the body bodyOf names (a choice's cards, a
//     checklist's numbered lines), the answer field (the note icon with the old hint as its tooltip, the textarea,
//     the attach control and Paste answer in one frame, no height of its own, a click on it focusing the box), then
//     its result and its questions; a closed or archived ask's explanation and choices, no field; a question's
//     sections and labels as before; askSize's estimate of that body and fieldRows;
//   the draft's head (2026-12-08, chartr P-0007, Detail.md 13): detailing.js draftParts and draftJoin (a choice's
//     splitter, the plain one, their three rules over drafts typed by hand), choiceLabels and leadsOf held to their
//     sources, askSize's cards; the dialog's field showing the draft less a picked card's line: a card picked before
//     and after typing, another, unpicked, a label typed by hand (never doubled), the commands, the sheet, ⌘Enter's
//     stray break, the cut at 4,000 and a pick refused there, an image's line (attachWritten, a drop and a pasted
//     path, Remove), a move along the rail and back, a field left behind writing nothing, closed and reopened (live);
//   a checklist answered line by line (2026-12-08, chartr P-0008, Detail.md 14): its splitter (the numbered head, the
//     escape, a draft typed by hand, eight rows, a checklist changed after the draft), compose and read back
//     (checklistHead, checklistValues, checkAnswer), checklistCount held equal to listing.js checklistAnswered, the
//     three rules over a checklist's heads, askSize's rows and segments; the dialog: rows made with the field (and
//     anew when the checklist changes while open), each change one head with the field's text kept, an echo or a
//     trailing space writing nothing, the escape and its read back, ⌘Enter and a row's ⌘ submit, Tab and Shift-Tab
//     through the rows to the field, the limit refused, a whole draft written, an image, a move and back, a closed
//     ask's, a candidate's and an archived record's rows taking no typing, closed and reopened (live, the keyboard
//     in the first empty row); since 2026-12-09 (Detail.md 17) each field beside its line again and each row a part of
//     the body, which brings the field that has the keyboard into view on its focus and its growth (revealField);
//   an image in an answer (2026-11-23): attach.js's pure parts; a drop copied into a scratch ledgr-data byte for
//     byte and named in the draft, its chip and thumbnail; every refusal writing nothing; busy; Remove, Reveal;
//     the clipboard's PNG through a stubbed exec (paste_other and Paste image), its answers, the fifth and no
//     room running nothing; the demo running nothing; an image's path that arrives in the box as text (a capture
//     tool's paste, a drop on the text): taken in when it arrived whole in one change (spaces, file://, two in one
//     paste, among other lines, after words on a line), never when typed, one attachment for a drop and its text,
//     every refusal leaving the path and saying so;
//   candidates (2026-12-07, docs/design/Asks.md 7.2, 7.3): the words, asksMode's two sentences (and, 2026-12-10, its
//     tips with extract.mode agent, Asks.md 19.6: no extractor, the hand-back said), the demo's A13
//     (a candidate), A14 (lapsed), A8 (promoted); the dialog on a candidate (UNCONFIRMED first, no answer box, no
//     level, Promote and Done, ⋯ Not needed and Ask about this, no Defer, every way to answer refused, its lane)
//     and on a lapsed one (RESULT, Reopen); the act each button posts; the panel's fold (closed by default, its
//     rows, Promote, the command, Enter, the light) and a candidate in no other lane or count;
//   the ask's frame (2026-12-08, Detail.md 9): detailing.js bodyOf (held to listing.js's readings), askSize, railOf,
//     railDone, sheetCount, tileOf and detailSpec's px for an ask; words.js tileWords, railEntryWords, railBarWords,
//     primaryPasteWords, frameTip; the icons' files; every ask (live, a candidate, lapsed, archived) drawn in it: the rail
//     (its turn's group, the bar, each entry's tooltip and tick, a click retargeting, the primary button: Paste N,
//     Promote, Reopen), the header (the tile's colour, glyph and words, the title cut at two lines, close), the body (one
//     column, no TEXT, the box at its least, nothing scrolled), the footer (each icon's name and tooltip, More); the
//     surface's words; every action of today's ask dialog reachable; the stub records tooltips, accessible names,
//     roles and colours (each theme name its own colour); its second round (the outside review's eight fixes,
//     BUILD-NOTES-detail.md 24): the body back at its top on a move, railSize and the panel sizing for the tallest ask
//     on the rail, TEXT back when the title is cut, a question's steps over a mixed fold's asks, the rail following the
//     shown ask, h_full, withAlpha, the rail's and the tile's words;
//   the rail shut and the dialog wider (2026-12-09, Detail.md 18): FRAME.width 940, askWidth, MEASURE and lineChars (the
//     old counts back at 612 px, the new ones at 692 and 940), askSize and railSize shut, a checklist's rows at the ask's
//     width too (checkChars given askWidth(shut): 43 and 31 open, 64 and 44 shut), detailSpec's estimate by the
//     rail it is given (opensShut), railPref and railStartsShut, the toggle's words and icon; in the dialog the toggle first
//     in the header, a rail of one shut by default, one of more open, shut by a click and kept in localStorage for the next
//     dialog, the primary button in the footer while shut and in the rail while open (never both, never neither: Paste,
//     Promote, Reopen, the archive's Reopen), previous, next and the commands the same either way; the body's reveal
//     (Detail.md 17) by the same index with the rail shut, the title cut or not;
//   ASKED OF YOU as one flat list (2026-12-10, Detail.md 19): the rail of an ask of the list is the whole list, every
//     turn's, paging across turns, each entry's tooltip naming its turn, "Asks of you" its name; a suggestion's rail its
//     fold's; sheetCount and the primary over every answer waiting; the panel drawing asks of five turns, none folded,
//     each tagged with its turn (none with one turn), one paste block for all of them, the below-threshold fold behind
//     the quiet line; live, ⌘Enter staging the answers of two turns as one sheet through the one door, the real landing
//     parser (one python3 -I -B run of bin/lib/ledgr_landing.py) reading each handle once and the store marking each
//     answered once;
//   links (2026-11-10): the message's paths linked and every markdown TextView taking the click, a question's
//     verbatim text taking none; a web link to cx.open_url; a path found in the session's folder, then the
//     repository's top (git's answer), opened with links.editor (open, zed) through a recording exec; a
//     path found nowhere says where it looked; Reveal in Finder and Copy path; the demo runs nothing;
//   code that copies with a click (2026-12-10, Detail.md 20): an explanation holding a fenced block drawn in parts
//     (the text, the block in a TextView of its own with its copy button beside its top right, the text), each part
//     selectable; the button's icon, name and tooltip; its click, and a code span's link, copying the code (no final
//     line break, one "$ " off a single line) with the status line's words, the demo's mark, a long line cut, and
//     nothing staged, run, opened, closed or focused; the title's and a checklist line's code spans; the reply with a
//     block before the passage and one in it (three blocks as before, the passage marked and scrolled to by its index);
//     a question's, a pin's and a branch's message; a question's verbatim text never split;
//   the archive (retention, 2026-11-19): props.archived; the demo's archived (3); Reader.loadArchive over real
//     files in the scratch ledgr-data/archive/ (a missing folder, the newest file and the store winning, a
//     legacy month file, the cache by count and listing); the panel's CLOSED line ("archived (N) · show",
//     hidden at 0, a legacy file's rows, reading, nothing read), its rows (no quick action, the cursor and
//     Enter, open:<handle>) and the demo's; the dialog on an archived record (read-only, marked, its lane,
//     its links) and Reopen: the demo's own store, a live one posting exactly the contract's restore event,
//     "reopening…", back as the live item, or "could not be read" (the writer took it); the review's (2026-11-19):
//     a slow writer ("not taken yet", then "reopened" when it comes late), an item archived while its dialog is
//     open (read from the archive once, shown archived), an archived line that says open (no answer box), a
//     read that never answers (bounded, said, read again), a herdr: session's folder (safeName), the panel's
//     own store-wins filter before any re-read, each items file read once;
//   the first look's fixes (2026-12-08, chartr P-0015, Detail.md 15): the ask's header draws a line under it with room
//     above it and the body scrolls apart below it (FRAME.head counts it); caretAfter, pure, over an image appended,
//     one in a path's place, a pick, an unpick, the cut, the stray break, an insertion after the caret and an emoji
//     (UTF-16); in the dialog, every text it sets in the answer field or a row keeps the caret (withCaret, the only
//     place such a text is set);
//   a checklist's rows, the owner's first use (2026-12-09, Detail.md 16): outlinedRow, pure (the row whose field has the
//     keyboard, else the first empty one); in the dialog the outline following a row's focus and blur (drawn again),
//     never jumping away while that row is typed in, following Tab and Shift-Tab; each field a TextareaState under its
//     line, one row to six; a line break typed or pasted shown as the space it is stored as, a plain Enter's submit
//     doing nothing, ⌘Enter's stray break in a row taken back before and after the paste; askSize's rows (the line,
//     then the field, grown by a long answer to six rows) and railSize with a checklist; withCaret's call sites counted;
//   a checklist row that is ticked or picked (2026-12-25, Detail.md 21): the types (detailing.js checklistTypes held
//     equal to listing.js checklistTypesOf), what a row shows and a click writes (stepTicked, yesNoOf, tickStep,
//     pickYesNo), one head from mixed rows and its three rules, the list's count, outlinedRow with types, askSize's step
//     and yes-or-no rows (checkStepChars); in the dialog, on the demo's A11: a field for the text row alone, the
//     keyboard's first stop, a tick and a pick through setHead, the round trip with the answer field's text, the read
//     back per type, the refusal, a closed ask's and a candidate's rows taking no click, the types changed while open;
//   cold sessions (retention Phase 2, 2026-11-19): the demo's cold session (its stub, its counts, its file);
//     parseCold and the words; pinsTarget takes a stub; Reader over real files in the scratch ledgr-data/cold/
//     (read once, bounded, merged into the copy's own store with s.cold kept, merged again from the cache after
//     a reload, acts shown on merged items, the record dropped once no stub names it, a draft kept while a
//     cold file is read, errors and Try again, the 12-record cache, a name not of the writer's shape refused);
//     a faulted session (never merged, Try again posts cold_retry, two clicks post cold_reset); Phase 1's
//     archive leaving out merged ids; fallback mode (a clone, never the writer's store: the contract's risk 3);
//     the panel (OLDER SESSIONS with countsOf at three thresholds, Reading…, the older pill, no footer, then
//     the lanes; no `seen` posted; the error and fault views, the status line, Forget); the dialog (Reading…,
//     never Gone, then the late record path, its lane, an act naming the cold session; the error and fault
//     words); the demo (OLDER SESSIONS (1), its rows, its dialog, pin search finding its pin); across the seam,
//     builder A's live-shape fixture (fixture_cold.mjs) frozen by store.js and listed by the panel.
// reader.js and listing.js are Builder A's: when one is not in the mod yet, a stub with the contract of
// Detail.md 5.2 stands in, and the summary line says so.
//   node tests/test_detail.mjs
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const MOD = path.resolve(HERE, "../..");                 // mods/ledgr (repo or live install)
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ledgr-detail."));
const DAY = 86400e3;
let checks = 0;
const A = new Proxy(assert, { get: (t, k) => (...a) => { checks++; return t[k](...a); } });
const stubs = [];

// ── the scratch folder ─────────────────────────────────────────────────────
for (const f of fs.readdirSync(MOD)) if (f.endsWith(".js")) fs.copyFileSync(path.join(MOD, f), path.join(dir, f));
fs.writeFileSync(path.join(dir, "package.json"), '{"type":"module"}');
const nm = (name, body) => {
  fs.mkdirSync(path.join(dir, "node_modules", name), { recursive: true });
  fs.writeFileSync(path.join(dir, "node_modules", name, "package.json"), JSON.stringify({ name, type: "module", main: "index.js" }));
  fs.writeFileSync(path.join(dir, "node_modules", name, "index.js"), body);
};
const APP = path.join(dir, "app");
fs.mkdirSync(path.join(APP, "ledgr-data"), { recursive: true });

// herdr: every export of herdr.d.ts, recording what a test looks at (globalThis.__herdr).
nm("herdr", `
const H = () => (globalThis.__herdr ??= { props: {}, shared: {}, runs: [], overlays: [], closed: [], writes: [], agents: [], terminals: [], panes: [], focus: null, files: {}, n: 0 });
const never = () => new Promise(() => {});
export const props = () => H().props;
export const shared = (k) => H().shared[k];
export const setShared = (k, v) => { H().shared[k] = v; return null; };
export const run = (name, args) => { H().runs.push([name, args ?? null]); return null; };
export const openOverlay = (spec) => { const id = "ov-" + (++H().n + 100); H().overlays.push([id, spec]); return id; };
export const closeOverlay = (id) => { H().closed.push(id); return null; };
export const focused = () => H().focus;
export const agents = () => H().agents;
export const terminals = () => H().terminals;
export const panes = () => H().panes;
export const spaces = () => [];
export const machines = () => [];
export const layout = () => null;
export const layouts = () => [];
export const commands = () => [];
export const keys = () => [];
export const settings = () => ({});
export const window = () => ({ platform: "macos", titlebar: "system", buttons: false, maximized: false, fullscreen: false, active: true });
export const placement = () => null;
// Each colour its own hex (2026-12-08: so a test can tell the tile's tone), stable per name: test COLOR is its twin.
const colorOf = (k) => "#" + ([...String(k)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) & 0xffffff).toString(16).padStart(6, "0");
export const theme = () => new Proxy({}, { get: (_t, k) => (typeof k === "string" ? colorOf(k) : undefined) });
export const themes = () => [];
export const fonts = () => [];
export const updates = () => ({});
export const presentUpdateNotes = () => null;
export const telemetry = () => ({});
export const notify = () => "n1";
export const home = () => ${JSON.stringify(path.join(dir, "home"))};
export const appHome = () => ${JSON.stringify(APP)};
export const readTextFile = async (p) => (p in H().files ? H().files[p] : null);
export const writeTextFile = async (p, text) => { if (H().failWrites) throw new Error("disk full"); H().writes.push([p, text]); return null; };
export const exec = async (cmd, args, o) => { (H().execs ??= []).push([cmd, args ?? [], o ?? null]); return H().execFn ? H().execFn(cmd, args ?? [], o) : { code: 1, stdout: "", stderr: "" }; };
export const hc = async () => ({ code: 1, stdout: "", stderr: "" });
export const knownAgents = async () => [];
export const pickFolder = async () => null;
export const playSound = () => null;
export const setAgentOrder = () => null;
export const nextCommand = never;
export const watchFolder = never;
export const sendFeedback = async () => null;
export const feedbackPreview = () => ({ body: null, available: false });
export const feedbackPasteImage = () => null;
export const feedbackPickImages = async () => [];
export const feedbackAttachImages = () => [];
export const feedbackClearImages = () => null;
`);

// gpui-kit / gpui-base: elements that record ids, handlers, children and the markdown a TextView gets; an
// element method gpui-kit.d.ts does not declare throws (when the typings are found).
const DTS = [path.join(MOD, "gpui-kit.d.ts"), path.join(os.homedir(), ".config/herdr-app/gpui-kit.d.ts")].find((p) => fs.existsSync(p));
const methods = DTS ? [...new Set([...fs.readFileSync(DTS, "utf8").matchAll(/^\s+(\w+)<Self extends Element>\(this: Self/gm)].map((m) => m[1]))] : [];
if (DTS) methods.push("selectable", "scrollable", "on_link_click");
fs.writeFileSync(path.join(dir, "methods.json"), JSON.stringify(methods));
const UI_SRC = `
import * as fs from "node:fs";
const METHODS = new Set(JSON.parse(fs.readFileSync(${JSON.stringify(path.join(dir, "methods.json"))}, "utf8")));
const R = () => (globalThis.__ui ??= { ids: new Map(), md: new Map(), scrolls: [] });
export function el(kind, extra = {}) {
  const node = { _kind: kind, _id: null, _h: {}, _kids: [], ...extra };
  const p = new Proxy(node, { get(t, k) {
    if (typeof k === "symbol" || k.startsWith("_")) return t[k];
    if (k === "then") return undefined;
    if (METHODS.size && !METHODS.has(k)) throw new Error("no element method " + k + " (gpui-kit.d.ts)");
    if (k === "selectable" || k === "scrollable") return (v) => { t["_" + k] = v; return p; };
    if (k === "when") return (c, f) => (c ? (f(p) ?? p) : p);
    if (k === "child" || k === "content") return (x) => { t._kids.push(x); return p; };
    if (k === "children") return (xs) => { for (const x of xs ?? []) t._kids.push(x); return p; };
    if (k === "id") return (v) => { t._id = v; R().ids.set(v, t); return p; };
    if (k === "hover") return (f) => { f(el("style")); return p; };
    if (k === "tooltip") return (v) => { t._tip = v; return p; };
    if (k === "accessibility_label") return (v) => { t._label = v; return p; };
    if (k === "role") return (v) => { t._role = v; return p; };
    if (k === "text_color") return (v) => { t._color = v; return p; };
    if (k === "bg") return (v) => { t._bg = v; return p; };
    if (k === "border_color") return (v) => { t._border = v; return p; };
    if (k === "track_scroll") return (v) => { t._track = v; return p; };
    if (k === "h_full") return () => { t._hfull = true; return p; };
    if (k === "h") return (v) => { t._hpx = v; return p; };
    if (k === "w") return (v) => { t._wpx = v; return p; };
    if (k.startsWith("on_")) return (f) => { t._h[k] = f; return p; };
    // Every other call recorded with its arguments (2026-12-08, chartr P-0015: the header's line and padding).
    return (...a) => { if (!t._calls) Object.defineProperty(t, "_calls", { value: [], enumerable: false }); t._calls.push([k, ...a]); return p; };
  } });
  return p;
}
`;
nm("gpui-kit", `${UI_SRC}
export class View {}
export const div = () => el("div");
export const svg = (src) => el("svg", { _src: src });
export const img = (src) => el("img", { _src: src });
export const image = (src) => el("image", { _src: src });
`);
nm("gpui-base", `${UI_SRC}
export const v_flex = () => el("v_flex");
export const h_flex = () => el("h_flex");
// The selection (2026-12-08, chartr P-0015): set_value puts the caret at the start, as Herdr's does; selected_range and
// set_selected_range read and set it (UTF-16 offsets); _log keeps every set_value and set_selected_range in order.
const state = (o = {}) => { const s = { _value: String(o.value ?? ""), _on: {}, _focused: 0, _sel: { start: 0, end: 0 }, _log: [] };
  return Object.assign(s, { value: () => s._value, set_value: (v) => { s._value = String(v); s._sel = { start: 0, end: 0 }; s._log.push(["value", s._value]); }, on: (e, f) => { s._on[e] = f; return true; },
    focus: () => { s._focused++; }, release: () => true, set_auto_grow: (a, b) => { s._grow = [a, b]; }, set_rows: (r) => { s._rows = r; }, set_soft_wrap() {},
    selected_range: () => ({ ...s._sel }), set_selected_range(r) { s._sel = { start: r.start, end: r.end }; s._log.push(["sel", { ...s._sel }]); }, replace(v) { s._value = String(v); } }); };
export const InputState = { new: (o) => state(o) };
export const TextareaState = { new: (o) => Object.assign(state(o), { _textarea: true, _opts: o ?? {} }) };
export const EditorState = { new: (o) => state(o) };
export const Input = { new: (st) => el("input", { _state: st }) };
export const Textarea = { new: (st) => el("textarea", { _state: st }) };
export const Editor = { new: (st) => el("editor", { _state: st }) };
export const TextView = { markdown: (id, md) => { R().md.set(id, md); return el("textview", { _md: md, _tv: id }); },
  html: (id, html) => { R().md.set(id, html); return el("textview", { _md: html, _tv: id }); } };
export const Popup = { new: (id, trigger) => el("popup", { _kids: [trigger] }) };
export const ScrollHandle = { new: () => { const h = { _to: [] }; return Object.assign(h, { scroll_to_item: (i) => { h._to.push(i); R().scrolls.push(i); }, release: () => true }); } };
export const VirtualListScrollHandle = ScrollHandle;
export const Scrollbar = { new: () => el("scrollbar") };
export const v_virtual_list = () => el("list");
`);

// reader.js and listing.js: Builder A's. Missing, a stub with the 5.2 contract (the panel's code of today).
if (!fs.existsSync(path.join(MOD, "listing.js"))) {
  stubs.push("listing.js");
  fs.writeFileSync(path.join(dir, "listing.js"), `
import { isHuman, isBlocking, isClosed } from "./store.js";
export const BR_WORD = { working: "working", blocked: "needs you", done: "done", idle: "idle", starting: "starting", launching: "launching…",
  launched: "starting", running: "running", closed: "closed", ended: "ended", failed: "launch failed", refused: "refused",
  nostart: "did not start", concluded: "concluded", rejoined: "rejoined" };
export const firstLine = (text, n = 160) => { const l = String(text ?? "").split("\\n").find((x) => x.trim()) ?? ""; const s = l.replace(/\\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1) + "…" : s; };
export function glyphOf(it, sug = false) {
  let g = { open: ["●", "accent"], answered: ["◐", "accent"], resolved: ["✓", "done"], dismissed: ["✕", "dim"], deferred: ["◷", "muted"], rejoin_pending: ["↩", "accent"] }[it?.status] ?? ["·", "dim"];
  if (isHuman(it) && it.status === "open" && it.anchor && !it.anchor.settled) g = ["○", "dim"];
  else if (it?.status === "open" && isBlocking(it) && !sug) g = ["◆", "blocked"];
  else if (it?.status === "open" && sug) g = ["○", "dim"];
  return g;
}
export function stateOf(kind, x, ctx) {
  if (kind === "branch") return { word: BR_WORD[ctx.branchLive(x)] ?? String(ctx.branchLive(x)), tone: "muted" };
  if (kind === "pin") return { word: x.status === "archived" ? "archived" : "pinned", tone: "dim" };
  return { word: isClosed(x) ? "done" : x.status, tone: isClosed(x) ? "done" : "accent" };
}
export const entryKey = (kind, id) => (kind === "pin" ? "pin:" : kind === "branch" ? "branch:" : "item:") + id;
export function rowModel(kind, x, ctx) {
  const handle = kind === "branch" ? "branch of " + (ctx.store.item(x.requestId)?.handle ?? "?") : String(x.handle ?? "");
  return { key: entryKey(kind, x.id), kind, id: x.id, sessionId: x.sessionId ?? x.anchor?.sessionId ?? x.parentSessionId ?? null, handle,
    pill: kind === "branch" ? { text: x.name, tone: "dim" } : null, text: firstLine(kind === "branch" ? ctx.store.item(x.requestId)?.text : x.text),
    state: stateOf(kind, x, ctx), glyph: kind === "pin" || kind === "branch" ? null : glyphOf(x, false), quick: { done: false, paste: false }, tip: "" };
}
export const moveCursor = (keys, cursor) => cursor ?? keys[0] ?? null;
export const keepPlace = (_p, keys, cursor) => (keys.includes(cursor) ? cursor : null);
`);
}
if (!fs.existsSync(path.join(MOD, "reader.js"))) {
  stubs.push("reader.js");
  fs.writeFileSync(path.join(dir, "reader.js"), `
import * as fs from "fs/promises";
import { randomUUID } from "crypto";
import { agents, terminals, readTextFile } from "herdr";
import { DEFAULTS, loadConfig, liveHome, dataDir, turnPath, storePath } from "./config.js";
import { Store, isAgentAsk, isClosed } from "./store.js";
import { writeEvent } from "./spool.js";
import { FIXTURE_TURNS } from "./fixtures.js";
import { liveStatus } from "./branch.js";
import { answersSheet, answersLeadIn } from "./confluence.js";
import { promptText } from "./nav.js";
const squash = (s) => String(s ?? "").replace(/\\s+/g, " ").trim();
export class Reader {
  constructor(cx, { demo = false } = {}) {
    Object.assign(this, { cfg: DEFAULTS, demo, demoStore: null, live: new Store(null), liveText: null, localActs: [], drafts: new Map(), passages: new Map(),
      txCheck: new Map(), pasting: 0, flash: "", rev: 0, revAt: 0, rcx: null, inApp: false, unwritten: new Map() });
  }
  async startReading(cx) { if (!(await liveHome())) return false; this.inApp = true; this.cfg = await loadConfig(); await this.reload(); return true; }
  fallback() { return false; }
  viewStore() { return this.demo && this.demoStore ? this.demoStore : this.live; }
  async reload() { const text = await fs.readFile(storePath(), "utf8").catch(() => null); if (text === null || text === this.liveText) return false; this.liveText = text; this.live = Store.fromText(text); this.overlayLocal(); this.bump(); return true; }
  bump() { this.rev++; this.revAt = Date.now(); }
  overlayLocal() { for (const a of this.localActs) if (a.item && a.action) this.live.act(a.item, a.action, a.arg, a.at); }
  watchStore() {}
  tickRead() {}
  post(type, payload, local, cx) {
    const evId = randomUUID(), at = Date.now();
    if (local) { this.localActs.push({ evId, at, ...local }); this.overlayLocal(); }
    this.unwritten.set(evId, { type, payload });
    cx.spawn(async (cx) => { await writeEvent(type, { id: evId, terminal: null, ...payload }); this.unwritten.delete(evId); cx.notify(); });
    return evId;
  }
  async flushPending() {
    for (const [id, e] of this.unwritten) { await writeEvent(e.type, { id, terminal: null, ...e.payload }); this.unwritten.delete(id); }
    for (const [id, d] of this.drafts) if (!d.sent) { d.sent = true; const it = this.viewStore().item(id); await writeEvent("act", { id: randomUUID(), terminal: null, session_id: it?.anchor?.sessionId, item: id, action: "draft", arg: d.text }); }
  }
  act(id, action, arg, cx) { const st = this.viewStore(); if (this.demo) { if (st.act(id, action, arg)) this.bump(); return; } const it = st.item(id); if (it) this.post("act", { session_id: it.anchor?.sessionId, item: id, action, arg: arg ?? null }, { item: id, action, arg }, cx); }
  typeDraft(id, text, cx) { const it = this.viewStore().item(id); if (!it) return; it.draft = text; if (this.demo) return; this.drafts.set(id, { text, sent: false, seq: 1 }); }
  answerOf(it) { return squash(it?.draft); }
  pasteOn() { return this.cfg.ui?.pasteIntoPrompt !== false; }
  demoHow(lead) { return "in a session it would be pasted (" + lead + ")"; }
  stage(msg, terminal, cx, w) {
    (globalThis.__staged ??= []).push({ msg, terminal, w });
    cx.write_to_clipboard(promptText(msg));
    const text = w.what + " pasted (stub)"; this.flash = text;
    this.afterStage?.({ pasted: true, ms: 100 }, text, terminal, cx);
    return true;
  }
  copyAnswers(s, turn, cx, own = null) { const g = this.viewStore().itemsOf(s.sessionId).filter((it) => isAgentAsk(it) && (it.status === "open" || (it.id === own && !isClosed(it)))); this.stageAnswers(s, g, cx); }
  copyAnswer(it, s, cx) { this.stageAnswers(s, [it], cx); }
  stageAnswers(s, group, cx) {
    const items = group.filter((it) => this.answerOf(it)), msg = answersSheet(s.sessionId, items.map((it) => it.anchor?.turn), items);
    if (!msg) { this.flash = "no answer"; return; }
    if (this.demo) { cx.write_to_clipboard(promptText(msg)); this.flash = "(demo) answers copied"; return; }
    this.stage(msg, s.terminal, cx, { what: "Answer", where: "pane " + s.terminal, lead: answersLeadIn(items.map((i) => i.handle)), word: "idle" });
  }
  trunkWord() { return "idle"; }
  parentLive(s) { return Boolean(s?.terminal && terminals().some((k) => k.address === s.terminal)); }
  branchable(s) { return Boolean(s) && (s.agent === "claude-code" || s.agent === "claude") && !String(s.sessionId).startsWith("herdr:"); }
  branchLive(b) { return this.demo ? b.demoStatus ?? b.status : liveStatus(b, agents(), terminals()); }
  terminalGone(st, s) { return this.demo ? false : !s?.terminal || !agents().some((a) => a.address === s.terminal); }
  transcriptOk() { return true; }
  loadPassage(sid, turn, cx) {
    const k = sid + ":" + turn;
    if (this.demo) { this.passages.set(k, FIXTURE_TURNS[k] ?? null); return; }
    if (this.passages.has(k)) return;
    this.passages.set(k, undefined);
    cx.spawn(async (cx) => { this.passages.set(k, await readTextFile(turnPath(sid, turn)).catch(() => null)); cx.notify(); });
  }
  pinAct(type, p, extra, cx) { if (this.demo) { this.demoStore["on_" + type]({ pin: p.id, ...extra }, Date.now(), {}); this.bump(); return; } this.post(type, { session_id: p.sessionId, pin: p.id, ...extra }, { action: type, pin: p.id, ...extra }, cx); }
  resume(s, cx) { this.flash = "resume " + s.sessionId; }
}
`);
}

// A context as Herdr hands one to a handler: tasks and timers are queued and run by the test.
function mkcx() {
  const cx = { tasks: [], timers: [], clip: null, notified: 0 };
  Object.assign(cx, {
    focus_handle: () => { const h = { _f: 0 }; return Object.assign(h, { focus: () => { h._f++; }, is_focused: () => false, release: () => true }); },
    spawn: (f) => { cx.tasks.push(f); }, timer: { after: (ms, f) => { cx.timers.push([ms, f]); }, every: () => {} },
    notify: () => { cx.notified++; }, write_to_clipboard: (s) => { cx.clip = s; }, read_from_clipboard: () => cx.clip,
    stop_propagation: () => {}, sleep: async () => {},
  });
  return cx;
}
// Runs the queued tasks (each one started, none awaited past a short wait: a watchFolder loop never ends)
// and the timers due within upTo ms, until nothing new is queued. A task that throws fails the test.
async function drain(cx, upTo = 1000) {
  const running = [], errors = [];
  for (let i = 0; i < 50; i++) {
    const due = cx.timers.filter(([ms]) => ms <= upTo);
    if (!cx.tasks.length && !due.length) {
      await Promise.race([Promise.all(running), new Promise((r) => setTimeout(r, 30))]);
      if (!cx.tasks.length && !cx.timers.some(([ms]) => ms <= upTo)) break;
      continue;
    }
    while (cx.tasks.length) { const f = cx.tasks.shift(); running.push(Promise.resolve().then(() => f(cx)).catch((e) => errors.push(e))); }
    cx.timers = cx.timers.filter(([ms]) => ms > upTo);
    for (const [, f] of due) f(cx);
    await Promise.race([Promise.all(running), new Promise((r) => setTimeout(r, 30))]);
  }
  if (errors.length) throw errors[0];
}
const UI = () => globalThis.__ui;
const H = () => globalThis.__herdr;
const click = (id, cx) => { const n = UI().ids.get(id); A.ok(n, `the element ${id} is drawn`); A.ok(n._h.on_click, `${id} has a click`); n._h.on_click({}, cx); };
const texts = (node, out = []) => { if (node == null) return out; if (typeof node === "string") { out.push(node); return out; } if (node._md) out.push(node._md); for (const k of node._kids ?? []) texts(k, out); return out; };
// The stub theme's colour of a name (the herdr stub's colorOf), and the tone a tile is drawn in.
const COLOR = (k) => "#" + ([...String(k)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) & 0xffffff).toString(16).padStart(6, "0");
const tileTone = (node) => ["blocked", "accent", "dim"].find((k) => node?._color === COLOR(k)) ?? null;
// The icons drawn in a subtree (svg() paths), in order.
const svgsIn = (node, out = []) => { if (node && typeof node === "object") { if (node._kind === "svg") out.push(node._src); for (const k of node._kids ?? []) svgsIn(k, out); } return out; };
// The markdown a readable text was drawn with (2026-12-10, Detail.md 20): its one TextView's, or, when it holds a fenced
// block and was drawn in parts, its parts' (`${id}-${k}`, a block's `${id}-${k}-md`) joined by line breaks, in order.
const mdOf = (id) => {
  const md = globalThis.__ui?.md;
  if (md?.has(id)) return md.get(id);
  const parts = [...(md?.keys() ?? [])].filter((k) => k.startsWith(`${id}-`) && /^-\d+(?:-md)?$/.test(k.slice(id.length)))
    .sort((a, b) => Number(a.slice(id.length + 1).split("-")[0]) - Number(b.slice(id.length + 1).split("-")[0]));
  return parts.length ? parts.map((k) => md.get(k)).join("\n") : undefined;
};

try {
  const D = await import(`${dir}/detailing.js`);
  const W = await import(`${dir}/words.js`);
  const FX = await import(`${dir}/fixtures.js`);
  const { Store } = await import(`${dir}/store.js`);

  // ── detailProps ────────────────────────────────────────────────────────
  const pn = (i) => `pn_00000000-aaaa-4bbb-8ccc-${String(i).padStart(12, "0")}`;
  for (const kind of D.KINDS) {
    const r = D.detailProps({ view: "detail", session: "s1", kind, id: "rq_1", overlay: "ov-1" });
    A.equal(r.ok, true, `kind ${kind}`); A.equal(r.kind, kind); A.equal(r.id, "rq_1"); A.equal(r.session, "s1"); A.equal(r.overlay, "ov-1");
    A.equal(r.open, null); A.deepEqual(r.sel, []); A.equal(r.demo, false); A.equal(r.opener, null);
  }
  A.equal(D.detailProps({ view: "detail", kind: "item", id: "rq_1" }).ok, false, "a bad kind refuses");
  A.equal(D.detailProps({ view: "detail", kind: "ask", id: "" }).ok, false, "an empty id refuses");
  A.equal(D.detailProps({ view: "detail", kind: "ask", id: "x".repeat(200) }).ok, false, "a 200-character id refuses");
  A.equal(D.detailProps({ view: "detail", kind: "ask", id: "x".repeat(128) }).ok, true, "128 characters is fine");
  A.equal(D.detailProps({ view: "panel", kind: "ask", id: "rq_1" }).ok, false, "another view refuses");
  A.equal(D.detailProps(null).ok, false); A.equal(typeof D.detailProps(null).error, "string");
  A.equal(D.detailProps({ view: "detail", kind: "ask", id: "rq_1", open: "explode" }).open, null, "an unknown open is dropped");
  for (const o of D.OPEN_STATES) A.equal(D.detailProps({ view: "detail", kind: "ask", id: "rq_1", open: o }).open, o);
  const sel13 = Array.from({ length: 13 }, (_, i) => pn(i + 1));
  A.deepEqual(D.detailProps({ view: "detail", kind: "pin", id: pn(1), sel: sel13 }).sel, sel13.slice(0, 12), "sel cut at 12");
  A.deepEqual(D.detailProps({ view: "detail", kind: "pin", id: pn(1), sel: sel13 }, 3).sel, sel13.slice(0, 3), "sel cut at the limit passed in");
  A.deepEqual(D.detailProps({ view: "detail", kind: "pin", id: pn(1), sel: ["rq_1", pn(2), 7, "pn_x", pn(2), "br_1"] }).sel, [pn(2)], "non-pin ids dropped, each once");
  A.equal(D.detailProps({ view: "detail", kind: "ask", id: "rq_1", demo: "true" }).demo, false, "demo only when true");
  A.equal(D.detailProps({ view: "detail", kind: "ask", id: "rq_1", demo: true }).demo, true);
  A.equal(D.detailProps({ view: "detail", kind: "ask", id: "rq_1", opener: "panel-uuid" }).opener, "panel-uuid");

  // ── detailSpec, kindOf, layout, focusAfter ─────────────────────────────
  const spec = D.detailSpec({ session: "s1", kind: "pin", id: pn(1), open: "note", sel: [pn(1)], opener: "p", demo: true });
  A.equal(spec.mod, "ledgr"); A.equal(spec.kind, "dialog"); A.equal(spec.width, 0.6); A.equal(spec.height, 0.75);
  A.equal(spec.props.view, "detail"); A.ok(!("layout" in spec), "never a layout");
  A.deepEqual(spec.props, { view: "detail", session: "s1", kind: "pin", id: pn(1), open: "note", sel: [pn(1)], opener: "p", demo: true });
  A.equal(D.detailSpec({ kind: "ask", id: "rq_1" }).props.demo, false); A.deepEqual(D.detailSpec({ kind: "ask", id: "rq_1" }).props.sel, []);
  A.equal(D.detailProps({ ...D.detailSpec({ session: "s", kind: "ask", id: "rq_1" }).props, overlay: "ov" }).ok, true, "a spec's props pass detailProps");
  // An archived row's dialog (retention, 2026-11-19): props.archived names its archive file, never a path.
  { const AF = "items-1794700000000-q7w2e9.jsonl", SPd = await import(`${dir}/spool.js`);
    const SHAPE = (f) => SPd.ARCHIVE_ITEMS.test(f) || SPd.ARCHIVE_LEGACY.test(f);   // what detail.js passes: the writer's shapes
    A.equal(D.detailProps({ view: "detail", kind: "ask", id: "rq_1" }).archived, null, "no archived: null");
    A.equal(D.detailProps({ view: "detail", kind: "ask", id: "rq_1", archived: AF }, 12, SHAPE).archived, AF, "an items file");
    A.equal(D.detailProps({ view: "detail", kind: "question", id: "rq_1", archived: "2026-10.jsonl" }, 12, SHAPE).archived, "2026-10.jsonl", "a legacy month file");
    for (const bad of ["../store.json", "a/items-1-aaaaaa.jsonl", "items-1-ABCDEF.jsonl", "turns-1794700000000-q7w2e9.jsonl", "2026-1.jsonl", "", 7, null])
      A.equal(D.detailProps({ view: "detail", kind: "ask", id: "rq_1", archived: bad }, 12, SHAPE).archived, null, `not an archive file name: ${JSON.stringify(bad)}`);
    A.equal(D.detailProps({ view: "detail", kind: "ask", id: "rq_1", archived: AF }).archived, AF, "no check given: a plain .jsonl name");
    for (const bad of ["../store.json", "a/b.jsonl", ".hidden.jsonl", "store.json", "x".repeat(130) + ".jsonl"])
      A.equal(D.detailProps({ view: "detail", kind: "ask", id: "rq_1", archived: bad }).archived, null, `no check given, still never a path or another file: ${bad.slice(0, 30)}`);
    A.match(fs.readFileSync(path.join(MOD, "detail.js"), "utf8"), /detailProps\(raw, LIMITS\.pinsPerQuestion, \(f\) => ARCHIVE_ITEMS\.test\(f\) \|\| ARCHIVE_LEGACY\.test\(f\)\)/, "detail.js checks the file against the writer's shapes (spool.js)");
    A.equal(D.detailProps({ view: "detail", kind: "pin", id: pn(1), archived: AF }).archived, null, "only asks and questions are archived");
    const as = D.detailSpec({ session: "s1", kind: "ask", id: "rq_1", archived: AF });
    A.equal(as.props.archived, AF, "detailSpec carries the file"); A.equal(D.detailProps({ ...as.props, overlay: "ov" }).archived, AF, "...and detailProps reads it back");
    A.equal("archived" in D.detailSpec({ kind: "ask", id: "rq_1", archived: null }).props, false, "no file: no archived key (the props as before)");
    A.equal(D.RESTORE_WAIT_MS, 15000, "the usual wait: as long as Clear N's"); }
  A.deepEqual(D.DETAIL, { width: 0.6, height: 0.75, twoColumnsAt: 760, leftShare: 0.46, minWidth: 420 });

  // ── the ask's frame, the pure half (2026-12-08, Detail.md 9: detailing.js bodyOf, askSize, railOf, railDone,
  // sheetCount, tileOf; words.js tileWords, railEntryWords, railBarWords, primaryPasteWords, frameTip) ──
  { const LS = await import(`${dir}/listing.js`);
    const ask = (o = {}) => ({ id: "rq_x", direction: "agent_to_human", status: "open", kind: "do", text: "Bake the rye loaf", anchor: { sessionId: "s1", turn: 4 }, ...o });
    // bodyOf: a checklist first, then a choice, else free; held to listing.js's own readings (checklistOf, choicesOf).
    const cases = [ask(), ask({ kind: "confirm" }), ask({ kind: "decide", options: ["Rye", "Spelt"] }), ask({ kind: "decide", options: [] }),
      ask({ checklist: ["Oven model", "Flour brand"] }), ask({ kind: "confirm", checklist: ["  ", 7] }), ask({ kind: "provide", options: ["A"], checklist: ["One line"] }),
      ask({ kind: "review", options: "not a list" }), { id: "rq_q", direction: "human_to_agent", kind: "confirm", options: ["a"], checklist: ["b"] }, null, {}];
    for (const it of cases) {
      const want = LS.checklistOf(it).length ? "checklist" : LS.choicesOf(it).options.length ? "choice" : "free";
      A.equal(D.bodyOf(it), want, `bodyOf ${String(JSON.stringify(it)).slice(0, 70)}: ${want}, as listing.js reads it`);
    }
    A.equal(D.bodyOf(ask({ kind: "confirm" })), "choice", "a confirm with no options: Yes and No, a choice");
    A.equal(D.bodyOf(ask({ checklist: ["x"], options: ["a", "b"] })), "checklist", "a checklist before options");
    // The draft's head (2026-12-08, chartr P-0007, Detail.md 13): draftParts / draftJoin by bodyOf, one splitter a body.
    // choiceLabels is listing.js choicesOf's options, read here (detailing.js imports nothing); its Yes and No words.js's.
    for (const it of cases) A.deepEqual(D.choiceLabels(it), LS.choicesOf(it).options, `choiceLabels ${String(JSON.stringify(it)).slice(0, 60)}: listing.js's choices`);
    { const W0 = await import(`${dir}/words.js`); A.deepEqual(D.choiceLabels(ask({ kind: "confirm" })), [...W0.YES_NO], "a confirm's two words: words.js YES_NO's"); }
    { const o = ["Rye"], it = ask({ options: o }); D.choiceLabels(it).push("x"); A.deepEqual(it.options, ["Rye"], "choiceLabels: a fresh array"); }
    // leadsOf: the store's leadsTo, as long as the options, squashed; none for anything else (Asks.md 16.4).
    A.deepEqual(D.leadsOf(ask({ options: ["Rye", "Spelt"], leadsTo: [" A dense\nloaf. ", ""] })), ["A dense loaf.", ""], "leadsOf: each squashed, \"\" where none");
    for (const [o, why] of [[{ options: ["Rye", "Spelt"], leadsTo: ["a"] }, "shorter than the options"], [{ options: ["Rye"], leadsTo: ["a", "b"] }, "longer"],
      [{ options: ["Rye", "Spelt"], leadsTo: ["", " "] }, "all empty"], [{ options: ["Rye"], leadsTo: "a" }, "not a list"], [{ kind: "confirm", leadsTo: ["a", "b"] }, "a confirm's implied Yes and No"],
      [{ options: ["Rye"] }, "none"]]) A.equal(D.leadsOf(ask(o)), null, `leadsOf: null, ${why}`);
    A.deepEqual(D.leadsOf(ask({ options: ["Rye", "Spelt"], leadsTo: [7, "b"] })), ["", "b"], "leadsOf: one not a string is none");
    const ch = ask({ kind: "decide", options: ["Rye", "Spelt", "Rye and spelt"] }), yn = ask({ kind: "confirm" }), free = ask(), cl = ask({ checklist: ["Oven model"], options: ["Rye"] });
    const P_ = (it, d) => D.draftParts(it, d), J_ = (it, h, r) => D.draftJoin(it, h, r);
    for (const [d, head, rest, why] of [["", "", "", "empty"], ["Rye", "Rye", "", "a label alone"], ["Rye\nwith seeds", "Rye", "with seeds", "a label, then words"],
      ["Rye\n\n", "Rye", "\n", "a label, then a blank line"], ["Rye and spelt\nok", "Rye and spelt", "ok", "the longer label"], ["Rye\nSpelt", "Rye", "Spelt", "a label after it is the rest's"],
      ["Rye\n", "", "Rye\n", "a label and a lone line break: no head (it would come back without the break)"], ["rye", "", "rye", "case counts"], [" Rye", "", " Rye", "a space before"],
      ["Rye ", "", "Rye ", "a space after"], ["Spelt, please", "", "Spelt, please", "a label in a sentence"], ["x\nRye", "", "x\nRye", "a label on a later line"],
      ["attached image (read this file): /a/b.png\n", "", "attached image (read this file): /a/b.png\n", "an image's line"]])
      A.deepEqual(P_(ch, d), { head, rest }, `draftParts, a choice: ${why}`);
    A.deepEqual([P_(yn, "Yes"), P_(yn, "No\nbut after lunch"), P_(yn, "yes")], [{ head: "Yes", rest: "" }, { head: "No", rest: "but after lunch" }, { head: "", rest: "yes" }], "draftParts, a confirm's Yes and No");
    A.deepEqual([P_(free, "Rye\nmore"), P_(cl, "Rye\nmore")], [{ head: "", rest: "Rye\nmore" }, { head: "", rest: "Rye\nmore" }], "a free ask, and a checklist's draft with no numbered line first: no head, the whole draft the rest");
    A.deepEqual([P_(ch, undefined), P_(ch, null), P_(ch, 7)], [{ head: "", rest: "" }, { head: "", rest: "" }, { head: "", rest: "7" }], "draftParts: not a string reads as its text, or \"\"");
    A.deepEqual([J_(ch, "Rye", ""), J_(ch, "Rye", "x"), J_(ch, "", "x"), J_(ch, "", ""), J_(ch, "Rye", "\n"), J_(ch, null, undefined)], ["Rye", "Rye\nx", "x", "", "Rye\n\n", ""], "draftJoin, a choice");
    // A checklist's head (2026-12-08, chartr P-0008; Asks.md 17.3, Detail.md 14): the numbered lines it answers, from the
    // draft's first line, numbers rising, at most its count, each `<n>. <answer>` with no space at either end of the answer.
    const CK = ["The oven's top temperature", "Its inner width in cm", "Gas or electric", "The flour brand"];
    const ck = ask({ kind: "provide", checklist: CK }), ck8 = ask({ kind: "provide", checklist: Array.from({ length: 8 }, (_, i) => `Line ${i + 1}`) });
    for (const [d, head, rest, why] of [["", "", "", "empty"], ["1. 250 °C", "1. 250 °C", "", "one line answered, nothing typed"],
      ["1. 250 °C\n3. Gas", "1. 250 °C\n3. Gas", "", "some answered"], ["1. 250 °C\n2. 60\n3. Gas\n4. Rye 1150", "1. 250 °C\n2. 60\n3. Gas\n4. Rye 1150", "", "all answered"],
      ["1. 250 °C\n3. Gas\nand a pizza stone", "1. 250 °C\n3. Gas", "and a pizza stone", "some answered, then words typed"],
      ["and a pizza stone", "", "and a pizza stone", "none answered, words typed"],
      ["1. 250 °C\nand\n2. 60", "1. 250 °C", "and\n2. 60", "a numbered line after words is the words'"],
      ["2. 60\n1. 250 °C", "2. 60", "1. 250 °C", "out of order: the head ends"], ["1. a\n1. b", "1. a", "1. b", "a number again: the head ends"],
      ["5. past the checklist", "", "5. past the checklist", "a line numbered past the checklist is text"], ["1. a\n5. b", "1. a", "5. b", "...after the head too"],
      ["1.x", "", "1.x", "no space"], [" 1. a", "", " 1. a", "a space before"], ["1. a ", "", "1. a ", "a space after the answer"], ["1.  a", "", "1.  a", "two spaces"],
      ["1. ", "", "1. ", "no answer"], ["01. a", "", "01. a", "a leading zero"], ["1) a", "", "1) a", "another mark"],
      ["1. a\n", "", "1. a\n", "a head, then a lone line break: no head (it would come back without the break)"],
      ["1. a\n\nwords", "1. a", "\nwords", "a blank line after the head is the rest's"],
      ["1. a\n\n3. c", "1. a", "3. c", "the escape: one blank line before what would read as the head's next line, taken out"],
      ["1. a\n\n\n3. c", "1. a", "\n3. c", "...only one"], ["1. a\n\n2. b\nx", "1. a", "2. b\nx", "...whatever follows it"]])
      A.deepEqual(P_(ck, d), { head, rest }, `draftParts, a checklist: ${why}`);
    A.deepEqual(P_(ck8, Array.from({ length: 8 }, (_, i) => `${i + 1}. ${i}`).join("\n")).head.split("\n").length, 8, "eight rows: all eight read");
    A.deepEqual([J_(ck, "1. a", "3. c"), J_(ck, "1. a", "\n3. c"), J_(ck, "1. a", "x"), J_(ck, "1. a", "1. again"), J_(ck, "3. c", "2. b"), J_(ck, "1. a", ""), J_(ck, "", "3. c")],
      ["1. a\n\n3. c", "1. a\n\n\n3. c", "1. a\nx", "1. a\n1. again", "3. c\n2. b", "1. a", "3. c"], "draftJoin, a checklist: the escape only where the rest would read as the head's next line");
    // Compose and read back (checklistHead, checklistValues): none, some and all rows filled, with and without words.
    A.deepEqual([D.checklistHead(ck, []), D.checklistHead(ck, ["", " ", "\n"]), D.checklistHead(ck, null)], ["", "", ""], "compose: no row filled, no head");
    A.equal(D.checklistHead(ck, ["250 °C", "", "Gas"]), "1. 250 °C\n3. Gas", "compose: some, a line not answered left out");
    A.equal(D.checklistHead(ck, ["250 °C", "60", "Gas", "Rye 1150"]), "1. 250 °C\n2. 60\n3. Gas\n4. Rye 1150", "compose: all");
    A.equal(D.checklistHead(ck, ["  250 °C ", "60\nor 62", "Gas\r\n", `a${String.fromCharCode(0x2028)}b`]), "1. 250 °C\n2. 60 or 62\n3. Gas\n4. a b", "compose: the ends trimmed, a line break with its whitespace one space");
    A.equal(D.checklistHead(ck, ["a", "b", "c", "d", "past the checklist"]), "1. a\n2. b\n3. c\n4. d", "compose: a value past the checklist's lines left out");
    A.deepEqual([D.checkAnswer(" x\n\n y "), D.checkAnswer(null), D.checkAnswer(7), D.checkAnswer("a  b")], ["x y", "", "7", "a  b"], "checkAnswer: breaks one space, ends trimmed, inner spaces kept");
    A.deepEqual(D.checklistValues(ck, ""), ["", "", "", ""], "read back: none");
    A.deepEqual(D.checklistValues(ck, "1. 250 °C\n3. Gas"), ["250 °C", "", "Gas", ""], "read back: some");
    A.deepEqual(D.checklistValues(ck, "1. a\n2. b\n3. c\n4. d"), ["a", "b", "c", "d"], "read back: all");
    A.deepEqual(D.checklistValues(ck, P_(ck, "1. 250 °C\n3. Gas\nand a pizza stone").head), ["250 °C", "", "Gas", ""], "read back a draft with words: its head");
    A.deepEqual(D.checklistValues(ck, P_(ck, "The oven gets to 250, gas.").head), ["", "", "", ""], "a draft typed by hand that does not fit: no row filled (the field holds it)");
    A.deepEqual(D.checklistValues(ck8, Array.from({ length: 8 }, (_, i) => `${i + 1}. v${i}`).join("\n")), Array.from({ length: 8 }, (_, i) => `v${i}`), "eight rows: read back");
    for (const vals of [["a", "", "c", ""], ["a", "b", "c", "d"], ["", "", "", "d"], ["x y", "z\nw", "", "  q  "]]) {
      const h = D.checklistHead(ck, vals);
      A.deepEqual(D.checklistValues(ck, h), vals.map(D.checkAnswer), `read back what compose made: ${JSON.stringify(vals)}`);
      A.equal(D.checklistHead(ck, D.checklistValues(ck, h)), h, "...and compose of that is the head again");
    }
    // The row the outline marks (2026-12-09, Detail.md 16; detailing.js outlinedRow, pure): the row whose field has the
    // keyboard, answered or not; with none, the first row not answered; all answered and none, no row (-1).
    { const O = D.outlinedRow;
      A.deepEqual([O(["", "", "", ""]), O(["250 °C", "", "", ""]), O(["250 °C", "60", "", "Rye"]), O(["a", "b", "c", "d"])], [0, 1, 2, -1],
        "no row's field has the keyboard: the first empty row, none when all are answered");
      A.deepEqual([O(["250 °C", "", "", ""], 0), O(["", "", "", ""], 0), O(["a", "b", "c", "d"], 2), O(["a", "", "", ""], 3)], [0, 0, 2, 3],
        "a row's field has the keyboard: that row, answered or not (the outline does not jump to the next empty one)");
      // Typing in the focused row: the first character makes it answered, and the outline stays.
      let vals = ["", "", "", ""]; const seen = [];
      for (const v of ["2", "25", "250", "250 °C"]) { vals = [v, "", "", ""]; seen.push(O(vals, 0)); }
      A.deepEqual(seen, [0, 0, 0, 0], "a row typed in, character by character: the outline stays on it");
      A.deepEqual([O(vals, 1), O(vals, 0), O(vals, 3), O(vals, -1)], [1, 0, 3, 1], "Tab, Shift-Tab, a click: it follows the field that has the keyboard; none, the first empty");
      A.deepEqual([O(["a", ""], 2), O(["a", ""], 1.5), O(["a", ""], "0"), O(["a", ""], null), O(["a", ""])], [1, 1, 1, 1, 1], "a focused index out of range, not a whole number, or none: the first empty");
      A.deepEqual([O([]), O(null), O(undefined, 0), O([], 0)], [-1, -1, -1, -1], "no rows: none"); }
    // A checklist that changed after its draft was written: fewer lines (a line answered past the new count goes to the
    // rest, nothing lost), more lines (the answers keep their numbers), each line a different text (the numbers stand).
    { const d = "1. 250 °C\n2. 60\n4. Rye 1150\nand a stone", fewer = ask({ checklist: CK.slice(0, 2) }), more = ask({ checklist: [...CK, "The proofing time", "The pan size"] });
      A.deepEqual(P_(fewer, d), { head: "1. 250 °C\n2. 60", rest: "4. Rye 1150\nand a stone" }, "a checklist cut to two lines: the line answered past it goes to the field");
      A.equal(J_(fewer, P_(fewer, d).head, P_(fewer, d).rest), d, "...nothing lost");
      A.deepEqual(D.checklistValues(more, P_(more, d).head), ["250 °C", "60", "", "Rye 1150", "", ""], "a checklist grown to six: the answers kept by number");
      A.deepEqual(P_(ask({ checklist: ["A", "B", "C", "D"] }), d).head, "1. 250 °C\n2. 60\n4. Rye 1150", "lines reworded: the numbers stand");
      A.deepEqual(P_(ask({ checklist: ["Only one"] }), "1. x\n2. y"), { head: "1. x", rest: "2. y" }, "a single line (a store that kept one): its number alone"); }
    // How many lines a draft answers: detailing.js checklistCount, and listing.js checklistAnswered (the list's copy, since
    // neither module may import the other) held equal to it.
    A.deepEqual([D.checklistCount(ck, ""), D.checklistCount(ck, "1. a\n3. c\nwords"), D.checklistCount(ck, "1. a\n"), D.checklistCount(free, "1. a")], [0, 2, 0, 0], "checklistCount");
    { const CKD = ["", "1. a", "1. a\n", "1. a\n2. b", "1. a\n2. b\n", "1. a\n\n3. c", "2. b\n1. a", "1. a\n5. e", "5. e", " 1. a", "1. a ", "1.  a", "words\n1. a",
        "1. a\n2. b\n3. c\n4. d", "1. a\n2. b\n3. c\n4. d\nmore", "01. a", "1. a\r", "3. c", "1. a\n3. c\n\n4. d", "x".repeat(50)];
      for (const it of [ck, ck8, ask({ checklist: ["A", "  ", 7, "B"] }), free, ch])
        for (const d of CKD) A.equal(LS.checklistAnswered({ ...it, draft: d }), D.checklistCount(it, d), `listing.js checklistAnswered equals detailing.js checklistCount (${String(it.checklist?.length ?? 0)} lines, ${JSON.stringify(d).slice(0, 24)})`);
      A.equal(LS.checklistAnswered({ ...ck, draft: 7 }), D.checklistCount(ck, 7), "...a draft that is not a string"); }
    // The three rules every splitter keeps, over drafts typed by hand and heads put in.
    const DRAFTS = ["", "Rye", "Rye\n", "Rye\n\n", "\nRye", "Rye\nwith seeds\n", "Spelt", "Spelt, please", "Rye and spelt", "x\nRye", "Yes", "No\n", "Yes\nNo", " ", "\n", "\n\n",
      "attached image (read this file): /a/b.png\n", "Rye\nattached image (read this file): /a/b.png\n", "y".repeat(4000),
      "1. a", "1. a\n", "1. a\n3. c", "3. c", "\n3. c", "\n\n4. d", "2. b\n1. a", "5. e", "1.x", " 1. a", "1. a ", "01. a", "1. a\n\n3. c", "4. d\nwords", "x\n2. b"];
    // A checklist's heads put in: what its rows compose, none, some and all filled, one at the last line.
    const CK_HEADS = [["a"], ["", "b"], ["a", "", "c"], ["", "", "", "d"], ["a", "b", "c", "d"], ["x y"]].map((v) => D.checklistHead(ck, v));
    for (const [what, it] of [["a choice", ch], ["a confirm", yn], ["a free ask", free], ["a checklist", cl], ["a checklist of four", ck], ["a checklist of eight", ck8]]) {
      for (const d of DRAFTS) {
        A.equal(J_(it, "", d), d, `${what}, rule 1: an empty head joins to the rest unchanged (${JSON.stringify(d).slice(0, 30)})`);
        const p = P_(it, d); A.equal(J_(it, p.head, p.rest), d, `${what}, rule 2: nothing lost or doubled (${JSON.stringify(d).slice(0, 30)})`);
      }
      const heads = D.bodyOf(it) === "choice" ? D.choiceLabels(it) : it === ck ? CK_HEADS : it === ck8 ? [D.checklistHead(ck8, ["a", "", "", "", "", "", "", "h"])] : [];
      for (const h of heads) for (const r of DRAFTS)
        A.deepEqual(P_(it, J_(it, h, r)), { head: h, rest: r }, `${what}, rule 3: the head ${JSON.stringify(h).slice(0, 24)} put in comes back out with its rest (${JSON.stringify(r).slice(0, 30)})`);
    }
    // askSize: the board's width; within the floor and the ceiling; taller with more to draw; no ask: the guess.
    const F = D.FRAME;
    A.deepEqual([F.width, F.rail, F.floor, F.ceil], [940, 248, 430, 720], "the dialog's width (2026-12-09: 940, was the board's 860) and the rail's (kept); the floor and the ceiling");
    A.deepEqual(D.askSize(null), { width: 940, height: F.guess }, "no ask: the dialog's width, the guess");
    // A little wider (2026-12-09, Detail.md 18): the rail keeps its width, so the ask gets the gain; shut, the ask has the
    // dialog's whole width. The characters a line of each text holds come from the ask's width (lineChars, MEASURE).
    A.deepEqual([D.askWidth(), D.askWidth(false), D.askWidth(true)], [692, 692, 940], "askWidth: 940 less the rail's 248 while it is open (612 before), the whole 940 when it is shut");
    A.equal(D.askWidth(true) - D.askWidth(false), F.rail, "...the rail's width is what shutting it gives the ask");
    A.deepEqual(Object.keys(D.MEASURE), ["title", "explain", "field", "cardLabel", "cardLine"], "MEASURE: the title, the explanation, the answer field, a card's label and its consequence");
    A.ok(["titleChars", "explainChars", "fieldChars", "cardLabelChars", "cardLineChars"].every((k) => !(k in F)), "...no hard line length left in FRAME for them");
    A.ok(Object.isFrozen(D.MEASURE) && Object.values(D.MEASURE).every(Object.isFrozen), "...frozen");
    // Their calibration: at the old ask's 612 px (and the title's 124 px of header before the rail's toggle joined it)
    // they give the counts the estimate had: the title 52, the explanation 76, the answer field 70, a card's 24 and 36.
    { const at612 = D.lineChars(612), M = D.MEASURE;
      A.equal(Math.floor((612 - (M.title.inset - 36)) / M.title.px), 52, "the title at 612 px with the old header (no toggle: 36 px less): 52, as before");
      A.deepEqual([at612.explain, at612.field, at612.cardLabel, at612.cardLine], [76, 70, 24, 36], "at 612 px: the explanation 76, the field 70, a card's label 24 and its consequence 36, as before");
      A.equal(M.title.inset, 24 + 24 + 24 + 12 + 28 + 12 + 24 + 12, "the title's inset: the header's padding, the toggle, the tile and close with their gaps");
      A.equal(M.explain.inset, 24 + 24, "the explanation's: the body's padding");
      A.equal(M.field.inset, 48 + 2 + 12 + 3 + 16 + 28 + 28 + 3 * 10, "the field's: the body's padding, the frame's line and padding, the note icon, two 28 px controls, three gaps");
      A.equal(M.cardLabel.inset, (48 + F.cardsGap) / 2 + F.cardPad + (16 + 18 + 3 * 5), "a card's label: half the body's padding and the gap between two cards, the card's padding and line, the star and the tick with their gaps");
      A.equal(M.cardLine.inset, (48 + F.cardsGap) / 2 + F.cardPad, "its consequence: the card's inner width");
      A.deepEqual(D.lineChars(), D.lineChars(D.askWidth()), "lineChars with no width: the open rail's ask");
      A.deepEqual(D.lineChars(), { title: 56, explain: 86, field: 82, cardLabel: 28, cardLine: 41 }, "the rail open (692 px): the title 56, the explanation 86, the field 82, a card's 28 and 41");
      A.deepEqual(D.lineChars(D.askWidth(true)), { title: 83, explain: 120, field: 121, cardLabel: 44, cardLine: 60 }, "the rail shut (940 px): 83, 120, 121, 44 and 60");
      for (const k of Object.keys(M)) A.ok(D.lineChars(D.askWidth(true))[k] > D.lineChars()[k] && D.lineChars()[k] > at612[k], `${k}: more to a line as the ask widens (612, 692, 940 px)`);
      A.deepEqual(D.lineChars(10), { title: 1, explain: 1, field: 1, cardLabel: 1, cardLine: 1 }, "a width too narrow for any: one, never none or less");
      A.deepEqual(D.lineChars("x"), D.lineChars(), "a width that is not a number: the open rail's"); }
    const h = (o, s) => D.askSize(ask(o), { scale: s }).height;
    A.ok(h({}) >= F.floor && h({}) <= F.ceil && Number.isInteger(h({})), `a bare do: within the floor and the ceiling, whole px (${h({})})`);
    // The body of Detail.md 10 (2026-12-08, chartr P-0006): a bare ask is short, so it opens at the floor; on an ask with
    // an explanation of ten lines (above the floor; 800 characters, 86 to a line with the rail open since 2026-12-09, 76
    // and eleven lines before) each part's height shows.
    A.equal(h({}), F.floor, "a bare free ask: its body is short, the floor");
    const LONG = "x".repeat(800), hl = (o, s) => h({ summary: LONG, ...o }, s);
    A.ok(hl({}) > F.floor && hl({}) < F.ceil, `an explanation of ten lines: above the floor (${hl({})})`);
    A.ok(h({ summary: "x".repeat(1000) }) > hl({}), "a longer explanation: taller");
    A.ok(hl({ checklist: ["a", "b", "c", "d", "e", "f"] }) > hl({ checklist: ["a"] }), "more checklist lines: taller");
    A.ok(hl({ checklist: ["x".repeat(200)] }) > hl({ checklist: ["a"] }), "a checklist line that wraps: taller");
    // A checklist's rows (2026-12-08, chartr P-0008, Detail.md 14), in an outlined box, a line between two rows; the
    // segments under the title. Since 2026-12-09 (Detail.md 17, as in 14; in 16 the field was under the line) a row is
    // the taller of its line's text and its field beside it: one row (rowField) for an answer that fits a row,
    // rowFieldRow each row more of a longer one up to CHECK_FIELD's six. How many characters a line and a field's row
    // hold comes from the share of the row each has (checkChars), so from the ask's width (askWidth: FRAME's width less
    // the rail while it is open, since Detail.md 18 the whole width when it is shut), never a fixed count.
    A.deepEqual([F.segs, F.rowBox, F.rowSep, F.rowPad, F.rowLine, F.rowField, F.rowFieldRow, F.rowSides, F.rowMark, F.rowFieldPad, F.rowCharPx],
      [12, 2, 1, 20, 21, 36, 21, 78, 52, 22, 7.3], "the rows' numbers");
    A.deepEqual([F.rowChars, F.rowGap, F.rowFieldChars], [undefined, undefined, undefined], "...no fixed characters to a line or a field's row, no gap under the line (section 16's)");
    A.deepEqual(D.CHECK_FIELD, { minRows: 1, maxRows: 6, share: 0.4, minWidth: 220, band: 30, inset: 4 },
      "a row's field: one row when empty, to six, then it scrolls; its column 40 % of the row, at least 220 px; the line's band 30 px, 4 px down beside a field that takes typing");
    A.equal(F.rowField, F.field, "a row's field at one row: the answer field's one row (the same frame: its padding and line)");
    A.equal(F.rowFieldRow, F.fieldRow, "...and each row more, the answer field's");
    // checkChars: the row is the ask's width less rowSides (the body's 24 px a side, the box's line, the row's 14 px a
    // side); the field 40 % of it, at least 220; the line what is left less the mark and two gaps (52); at the board's
    // 860 and 248 the field is its least and the line 262 px, 36 characters, a field's row 198 px, 27. Given no width it
    // takes the open rail's ask (askWidth()), so a FRAME of another width and rail moves it as below.
    { const at = (o, fn) => { const was = { width: F.width, rail: F.rail }; Object.assign(F, o); try { return fn(); } finally { Object.assign(F, was); } };
      const hm2 = (o) => h({ summary: "x".repeat(300), ...o });
      A.equal(F.rowSides, 2 * 24 + 2 * 1 + 2 * 14, "rowSides: the body's padding, the box's line, the row's padding");
      A.equal(F.rowMark, 20 + 2 * 16, "rowMark: the mark's column and the gaps beside the text");
      A.equal(F.rowFieldPad, 2 * 1 + 2 * 10, "rowFieldPad: the field's line and its padding at the sides");
      A.deepEqual(at({ width: 860, rail: 248 }, () => D.checkChars(1)), { line: 36, field: 27 }, "at 860 and 248: a line 36 characters beside the mark and the field at its least, a field's row 27");
      A.deepEqual(at({ width: 860, rail: 248 }, () => D.checkChars(1.6)), { line: 22, field: 17 }, "...at text scale 1.6 fewer (the text larger, the widths the same)");
      A.deepEqual(at({ width: 1200, rail: 248 }, () => D.checkChars(1)), { line: 65, field: 45 }, "a wider dialog: the field 40 % of the row (350 px), the line wider too");
      A.deepEqual(at({ width: 860, rail: 0 }, () => D.checkChars(1)), { line: 57, field: 40 }, "...the rail's width given back (a rail folded away): the same rule");
      A.ok(at({ width: 1200, rail: 248 }, () => hm2({ checklist: ["a", "x".repeat(50)] })) < at({ width: 860, rail: 248 }, () => hm2({ checklist: ["a", "x".repeat(50)] })),
        "a line of 50 characters wraps at 860 and not at 1200: the estimate follows the dialog's width");
      // Since the rail can be shut (2026-12-09, Detail.md 18) the rows have the ask's width, askWidth(shut), which the
      // caller gives (askSize gives its own); given a width, FRAME's width and rail are not read.
      A.deepEqual([D.checkChars(1, 612), D.checkChars(1.6, 612), D.checkChars(1, 952), D.checkChars(1, 860)],
        [{ line: 36, field: 27 }, { line: 22, field: 17 }, { line: 65, field: 45 }, { line: 57, field: 40 }], "...the same counts given the ask's width (612, 952 and 860 px)");
      A.deepEqual(at({ width: 2000, rail: 0 }, () => D.checkChars(1, 612)), { line: 36, field: 27 }, "...whatever FRAME holds: checkChars is pure in a width given");
      A.deepEqual(D.checkChars(1), D.checkChars(1, D.askWidth()), "checkChars with no width: the open rail's ask");
      A.deepEqual(D.checkChars(1, D.askWidth()), { line: 43, field: 31 },
        "the rail open (692 px): the row 614 px, the field 40 % of it (245.6 px), the line 316.4 px, 43 characters; a field's row 223.6 px, 31");
      A.deepEqual(D.checkChars(1, D.askWidth(true)), { line: 64, field: 44 },
        "the rail shut (940 px): the row 862 px, the field 344.8 px, the line 465.2 px, 64 characters; a field's row 322.8 px, 44");
      A.deepEqual([D.checkChars(1.6, D.askWidth()), D.checkChars(1.6, D.askWidth(true))], [{ line: 27, field: 19 }, { line: 40, field: 28 }],
        "...at text scale 1.6 (11.68 px a character): 27 and 19 open, 40 and 28 shut");
      A.deepEqual(D.checkChars(1, "x"), D.checkChars(1), "a width that is not a number: the open rail's");
      A.deepEqual(D.checkChars(1, 100), { line: 1, field: 27 }, "a width too narrow for the line: one character, the field at its least (220 px, 27)"); }
    // The header's room (2026-12-08, chartr P-0015): 34 before it took a line under it (1 px) and 12 px above that line
    // where it had 2; the drawn header is held to the same numbers in the frame's checks.
    A.equal(F.head, 34 + (12 - 2) + 1, "FRAME.head counts the header's line and the room above it");
    const ROW1 = F.rowPad + Math.max(D.CHECK_FIELD.inset + F.rowLine, F.rowField), LC = D.checkChars(1, D.askWidth()).line, FC = D.checkChars(1, D.askWidth()).field;
    A.equal(ROW1, 20 + 36, "a short row: its padding and the taller of its line (4 + 21) and its field at one row (36)");
    A.equal(hl({ checklist: ["a", "b"] }), 45 + 24 + 12 + 24 + (21 * 10 + 32 + (2 + 1 + 2 * (20 + 36)) + 36) + 12 * 3 + 56,
      "two short lines: the header and its segments, the explanation (ten lines with the rail open), the quote line, the box of two rows (padding and the field beside the line each), the field at one row, the gaps, the footer");
    // The differences on an explanation of four lines (hm), so three rows stay under the ceiling.
    const hm = (o, s) => h({ summary: "x".repeat(300), ...o }, s);
    A.equal(hm({ checklist: ["a", "b", "c"] }) - hm({ checklist: ["a", "b"] }), F.rowSep + ROW1, "a third short line: one row (its padding, its line beside its field), and a line above it");
    A.equal(hm({ checklist: ["a", "x".repeat(LC)] }), hm({ checklist: ["a", "b"] }), `a line of ${LC} characters (its share of the row): one line, no taller`);
    A.equal(hm({ checklist: ["a", "x".repeat(LC + 1)] }) - hm({ checklist: ["a", "b"] }), D.CHECK_FIELD.inset + 2 * F.rowLine - F.rowField,
      "a line that wraps to two: the row as tall as its two text lines (taller than the field at one row beside it)");
    A.equal(hm({ checklist: ["a", "x".repeat(2 * LC + 1)] }) - hm({ checklist: ["a", "b"] }), D.CHECK_FIELD.inset + 3 * F.rowLine - F.rowField, "...three lines");
    A.equal(hm({ checklist: ["a", "x".repeat(LC + 1)], status: "resolved" }) - hm({ checklist: ["a", "b"], status: "resolved" }), 2 * F.rowLine - F.rowField,
      "...beside a field that takes no typing (a closed ask's), not moved down");
    A.equal(h({ checklist: Array(5).fill("l") }) - h({ checklist: Array(4).fill("l") }), F.rowSep + ROW1, "five rows (no explanation): one more than four");
    A.ok(h({ checklist: Array(5).fill("l") }) < F.ceil, `...five under the ceiling (${h({ checklist: Array(5).fill("l") })})`);
    A.equal(h({ checklist: Array(8).fill("l") }), Math.min(F.ceil, h({ checklist: Array(4).fill("l") }) + 4 * (F.rowSep + ROW1)), `eight short rows: four more than four (${h({ checklist: Array(8).fill("l") })})`);
    A.equal(hm({ checklist: ["a", "b"], draft: "1. x\n2. y" }), hm({ checklist: ["a", "b"] }), "short answers in the rows: each row's field at one row, the answer field too");
    A.ok(hm({ checklist: ["a", "b"], draft: "1. x\nfirst\nsecond" }) > hm({ checklist: ["a", "b"] }), "...words typed are the answer field's");
    // A row's field grows with the answer it holds (the rows' own, never the answer field's), to six rows, at the
    // characters its column holds (FC).
    { const two = hm({ checklist: ["a", "b"] }), long = (n) => `1. ${"w".repeat(n)}`;
      A.equal(hm({ checklist: ["a", "b"], draft: long(FC) }), two, `an answer of ${FC} characters: one row`);
      A.equal(hm({ checklist: ["a", "b"], draft: long(FC + 1) }) - two, F.rowFieldRow, `${FC + 1}: its field two rows`);
      A.equal(hm({ checklist: ["a", "b"], draft: long(2 * FC + 1) }) - two, 2 * F.rowFieldRow, `${2 * FC + 1}: three rows`);
      A.equal(hm({ checklist: ["a", "b"], draft: long(5000).slice(0, 3000) }) - two, (D.CHECK_FIELD.maxRows - 1) * F.rowFieldRow, "a very long answer: six rows, no more (then the field scrolls)");
      A.equal(hm({ checklist: ["a", "b"], draft: `${long(2 * FC + 1)}\n2. ${"v".repeat(2 * FC + 1)}` }) - two, 4 * F.rowFieldRow, "two long answers: each row its own");
      A.equal(hm({ checklist: ["a", "x".repeat(LC + 1)], draft: `2. ${"w".repeat(FC + 1)}` }) - two,
        Math.max(D.CHECK_FIELD.inset + 2 * F.rowLine, F.rowField + F.rowFieldRow) - F.rowField, "a line of two text lines beside a field of two rows: the row the taller of the two (the field, 57 against 46), never their sum");
      A.equal(hm({ checklist: ["a", "b"], draft: long(150), status: "unconfirmed" }), hm({ checklist: ["a", "b"], status: "unconfirmed" }),
        "a candidate (its fields take no typing, the answer on one line): no taller for a long answer");
      A.equal(hm({ checklist: ["a", "b"], draft: long(150), status: "resolved" }), hm({ checklist: ["a", "b"], status: "resolved" }), "...a closed ask: the same");
      A.equal(D.askSize(ask({ summary: "x".repeat(300), checklist: ["a", "b"], draft: long(150), archiveFile: "items-1-aaaaaa.jsonl" })).height,
        D.askSize(ask({ summary: "x".repeat(300), checklist: ["a", "b"], archiveFile: "items-1-aaaaaa.jsonl" })).height, "...an archived record: the same");
      const n16 = Math.min(D.CHECK_FIELD.maxRows, Math.ceil(80 / D.checkChars(1.6).field));
      A.ok(Math.abs((h({ checklist: ["a", "b"], draft: long(80) }, 1.6) - h({ checklist: ["a", "b"] }, 1.6)) - 1.6 * (n16 - 1) * F.rowFieldRow) <= 1,
        `at text scale 1.6 the field's rows are scaled (to the px), and a row holds fewer characters (80: ${n16} rows)`); }
    A.ok(hl({ checklist: ["a", "b"] }, 1.2) > hl({ checklist: ["a", "b"] }), "the text scale: taller");
    // ── a checklist row that is ticked or picked (2026-12-25, Detail.md 21; Asks.md 22.1), the pure half ──
    // The types (detailing.js checklistTypes, a copy of listing.js checklistTypesOf, held equal): one per line kept, a
    // left-out line's going with it; none, an unknown word, or a list not as long as the checklist: "text".
    { const TC = [ask({ checklist: ["Proof the dough", "Is the oven gas?"], checklistTypes: ["step", "yesno"] }),
        ask({ checklist: ["Proof the dough", "  ", 7, "Is the oven gas?"], checklistTypes: ["step", "yesno", "text", "yesno"] }),
        ask({ checklist: ["a", "b"], checklistTypes: ["step"] }), ask({ checklist: ["a", "b"], checklistTypes: ["step", "yesno", "text"] }),
        ask({ checklist: ["a", "b", "c"], checklistTypes: ["toggle", 7, null] }), ask({ checklist: ["a", "b"], checklistTypes: "step" }), ask({ checklist: ["a", "b"] }),
        ask(), ask({ checklist: "a" }), { id: "rq_q", direction: "human_to_agent", checklist: ["a", "b"], checklistTypes: ["step", "step"] }, null, {}];
      for (const it of TC) A.deepEqual(D.checklistTypes(it), LS.checklistTypesOf(it), `checklistTypes ${String(JSON.stringify(it?.checklistTypes ?? null)).slice(0, 40)}: listing.js's reading`);
      A.deepEqual(TC.slice(0, 7).map((it) => D.checklistTypes(it)), [["step", "yesno"], ["step", "yesno"], ["text", "text"], ["text", "text"], ["text", "text", "text"], ["text", "text"], ["text", "text"]],
        "one type a line kept: a left-out line's type gone with it; shorter, longer, unknown words, not a list, none: text");
      A.ok(TC.every((it) => D.checklistTypes(it).length === LS.checklistOf(it).length), "...always as long as the lines listing.js keeps");
      A.deepEqual(LS.CHECK_TYPES, ["step", "yesno", "text"], "the three types"); }
    // What a row shows of its line's answer, and what a click writes (Detail.md 21.2).
    A.deepEqual(D.CHECK_MARKS, { done: "done", yes: "yes", no: "no" }, "what a tick and a pick write");
    A.deepEqual(["", " ", "\n", "done", "Done", "made it on Friday", null, undefined].map(D.stepTicked), [false, false, false, true, true, true, false, false],
      "stepTicked: any answer is ticked");
    A.deepEqual(["yes", "Yes", " YES ", "no", "No", "nO", "", "yes please", "maybe", "y", null].map(D.yesNoOf), ["yes", "yes", "yes", "no", "no", "no", null, null, null, null, null],
      "yesNoOf: yes or no in any case; neither for any other answer");
    A.deepEqual(["", "done", "made it", " "].map(D.tickStep), ["done", "", "", "done"], "tickStep: done when not ticked, nothing (untick) when ticked, whatever ticked it");
    A.deepEqual([["", "yes"], ["", "no"], ["yes", "yes"], ["Yes", "yes"], ["no", "yes"], ["NO", "no"], ["Maybe", "yes"], ["Maybe", "no"], ["x", "maybe"], ["", 7]].map(([v, p]) => D.pickYesNo(v, p)),
      ["yes", "no", "", "", "yes", "", "yes", "no", "x", ""], "pickYesNo: the pick; nothing when it is the pick already (in any case); another answer replaced; a pick that is neither changes nothing");
    // One composer whatever the type: a mixed checklist's head is of the same form, and reads back and round-trips.
    { const mx = ask({ checklist: ["Proof the dough overnight", "Is the oven at the staging kitchen gas?", "The flour brand"], checklistTypes: ["step", "yesno", "text"] });
      A.deepEqual([D.checklistHead(mx, ["done", "yes", "Rye 1150"]), D.checklistHead(mx, [D.tickStep(""), D.pickYesNo("", "no"), ""]), D.checklistHead(mx, ["", "", ""])],
        ["1. done\n2. yes\n3. Rye 1150", "1. done\n2. no", ""], "compose: `N. done`, `N. yes` or `N. no`, a row not ticked or picked no line");
      A.deepEqual(D.checklistValues(mx, "1. done\n2. yes\n3. Rye 1150"), ["done", "yes", "Rye 1150"], "read back: each row's value");
      A.deepEqual(P_(mx, "1. done\n2. no\nafter the menu page is live"), { head: "1. done\n2. no", rest: "after the menu page is live" }, "draftParts: the rows' head, the field's rest");
      const MH = [["done", "", ""], ["", "yes", ""], ["done", "no", "Rye"], ["", "", "Rye"]].map((v) => D.checklistHead(mx, v));
      for (const d of DRAFTS) { A.equal(J_(mx, "", d), d, `a mixed checklist, rule 1 (${JSON.stringify(d).slice(0, 30)})`); const p = P_(mx, d); A.equal(J_(mx, p.head, p.rest), d, `a mixed checklist, rule 2 (${JSON.stringify(d).slice(0, 30)})`); }
      for (const hd of MH) for (const r of DRAFTS) A.deepEqual(P_(mx, J_(mx, hd, r)), { head: hd, rest: r }, `a mixed checklist, rule 3: ${JSON.stringify(hd)} with ${JSON.stringify(r).slice(0, 30)}`);
      for (const d of ["", "1. done", "1. done\n2. yes", "2. no\n3. Rye", "1. made it\n2. Maybe", "1. done\n2. yes\n3. Rye\nwords", "3. Rye\n1. done"])
        A.equal(LS.checklistAnswered({ ...mx, draft: d }), D.checklistCount(mx, d), `listing.js checklistAnswered equals checklistCount, a mixed checklist (${JSON.stringify(d)})`);
      // The outline (Detail.md 21.3): a text row's alone; a step's or a yes-or-no's row is never named, focused or empty.
      const O = D.outlinedRow, TY = ["step", "yesno", "text"];
      A.deepEqual([O(["", "", ""], -1, TY), O(["", "", "Rye"], -1, TY), O(["", "", ""], 0, TY), O(["", "", ""], 1, TY), O(["done", "yes", "Rye"], 2, TY), O(["", ""], -1, ["step", "yesno"])],
        [2, -1, 2, 2, 2, -1], "outlinedRow with types: the first empty text row; none when every text row is answered or there is none; a step or a yes-or-no never, focused or not");
      A.deepEqual([O(["", ""], -1, ["toggle", 7]), O(["", ""], -1, null), O(["", ""], -1, []), O(["a", ""], 0)], [0, 0, 0, 0], "...an unknown type or none: a text row, as before"); }
    // The size (Detail.md 21.3): a step's row its line at the row's whole width (checkStepChars) or the band; a
    // yes-or-no's its line beside its buttons (checkChars' line) or the band; neither has a field.
    { A.equal(F.rowStepMark, 20 + 16, "rowStepMark: the mark's column and the one gap beside the text (no field, no second gap)");
      A.deepEqual([D.checkStepChars(1, D.askWidth()), D.checkStepChars(1, D.askWidth(true)), D.checkStepChars(1.6, D.askWidth()), D.checkStepChars(1, 612), D.checkStepChars(1, 100)],
        [79, 113, 49, 68, 1], "checkStepChars: 79 characters with the rail open (614 px less 36), 113 shut, 49 at 1.6, 68 at the board's 612, at least one");
      A.deepEqual(D.checkStepChars(1), D.checkStepChars(1, D.askWidth()), "...no width: the open rail's");
      const SC = D.checkStepChars(1, D.askWidth()), typed = (types, o = {}) => hm({ checklist: ["a", "b"], checklistTypes: types, ...o });
      const two = typed(["text", "text"]), STEP1 = F.rowPad + Math.max(D.CHECK_FIELD.band, F.rowLine);
      A.equal(STEP1, 20 + 30, "a short step's or yes-or-no's row: its padding and the band (30), no field (36) beside it");
      A.deepEqual([typed(["step", "text"]) - two, typed(["yesno", "text"]) - two, typed(["step", "yesno"]) - two], [STEP1 - ROW1, STEP1 - ROW1, 2 * (STEP1 - ROW1)],
        "a short step or yes-or-no instead of a text row: 6 px less each");
      A.equal(hm({ checklist: ["a", "x".repeat(SC)], checklistTypes: ["text", "step"] }), typed(["text", "step"]), `a step's line of ${SC} characters: one line, at the row's whole width`);
      A.equal(hm({ checklist: ["a", "x".repeat(LC + 1)], checklistTypes: ["text", "step"] }), typed(["text", "step"]), `...one of ${LC + 1} (two lines beside a field): still one`);
      A.equal(hm({ checklist: ["a", "x".repeat(SC + 1)], checklistTypes: ["text", "step"] }) - typed(["text", "step"]), 2 * F.rowLine - D.CHECK_FIELD.band, `...one of ${SC + 1}: two text lines (42 px against the band's 30)`);
      A.equal(hm({ checklist: ["a", "x".repeat(LC)], checklistTypes: ["text", "yesno"] }), typed(["text", "yesno"]), `a yes-or-no's line of ${LC} characters (beside its buttons): one line`);
      A.equal(hm({ checklist: ["a", "x".repeat(LC + 1)], checklistTypes: ["text", "yesno"] }) - typed(["text", "yesno"]), 2 * F.rowLine - D.CHECK_FIELD.band, `...one of ${LC + 1}: two`);
      A.equal(typed(["step", "yesno"], { draft: `1. ${"w".repeat(300)}\n2. ${"v".repeat(300)}` }), typed(["step", "yesno"], { draft: "1. done\n2. yes" }), "a long answer on a step or a yes-or-no: no field grows (its answer is not shown in a field)");
      A.equal(typed(["step", "yesno"], { status: "resolved" }) - typed(["text", "text"], { status: "resolved" }), 2 * (STEP1 - (F.rowPad + F.rowField)), "a closed ask's: the same rows, beside no field (a text row's read-only field still 36)");
      A.ok(h({ checklist: ["a", "b"], checklistTypes: ["step", "yesno"] }, 1.6) > F.floor
        && Math.abs((h({ checklist: ["a", "b"], checklistTypes: ["step", "yesno"] }, 1.6) - h({ checklist: ["a", "b"] }, 1.6)) - 2 * 1.6 * (D.CHECK_FIELD.band - F.rowField)) <= 1,
        "at text scale 1.6: the band scaled, as a text row's field is (to the px)"); }
    A.ok(hl({ kind: "decide", options: ["1", "2", "3", "4", "5"] }) > hl({ kind: "decide", options: ["1", "2"] }), "a second row of choices: taller");
    // A choice's cards (2026-12-08, chartr P-0007; Detail.md 13): two to a row, a row as tall as its tallest card (its
    // padding and line, its label's lines, then a consequence's gap and lines); a checklist's options keep the chips.
    A.deepEqual([F.cardsPerRow, F.cardsGap, F.cardPad, F.cardLabel, F.cardGap, F.cardLine], [2, 12, 30, 20, 6, 18], "the cards' numbers");
    A.deepEqual([D.lineChars().cardLabel, D.lineChars().cardLine], [28, 41], "...the characters to a line of a card's label and of its consequence, from the ask's width (24 and 36 at 860 px)");
    { const dec = (o = {}) => hl({ kind: "decide", options: ["Rye", "Spelt"], ...o }), two = dec();
      A.equal(hl({ kind: "decide", options: ["1", "2", "3"] }) - two, F.cardsGap + F.cardPad + F.cardLabel, "three options: a second row, its gap and one card");
      A.equal(hl({ kind: "decide", options: ["1", "2", "3", "4"] }), hl({ kind: "decide", options: ["1", "2", "3"] }), "four: the same two rows");
      A.equal(dec({ leadsTo: ["A dense loaf.", "A light loaf."] }) - two, F.cardGap + F.cardLine, "a consequence of one line on each: its gap and its line");
      A.equal(dec({ leadsTo: ["A dense loaf.", ""] }), dec({ leadsTo: ["A dense loaf.", "A light loaf."] }), "a consequence on one card of a row: the row as tall as that card");
      A.equal(dec({ leadsTo: ["x".repeat(100), ""] }) - two, F.cardGap + 3 * F.cardLine, "a consequence that wraps (100 characters, 41 to a line): three lines");
      A.equal(dec({ leadsTo: ["only one"] }), two, "leadsTo not as long as the options: none counted");
      A.equal(hl({ kind: "decide", options: ["Rye", "x".repeat(60)] }) - two, 2 * F.cardLabel, "a label that wraps (60 characters, 28 to a line): two lines more");
      A.equal(hl({ kind: "confirm" }), two, "a confirm's Yes and No: one row, as two options");
      A.ok(F.cardPad + F.cardLabel > F.chips, "a card is taller than a chip was");
      A.equal(hl({ checklist: ["a"], options: ["Rye", "Spelt", "Einkorn"] }) - hl({ checklist: ["a"] }), F.chips + F.gap, "a checklist with options: its chips' row, as before (body-checklist.js)");
      { const mid = (o, s) => h({ kind: "decide", options: ["Rye", "Spelt"], summary: "x".repeat(300), ...o }, s), base = mid({}, 1.6);
        A.ok(base > F.floor && mid({ leadsTo: ["A dense loaf.", "b"] }, 1.6) < F.ceil, `between the floor and the ceiling at 1.6 (${base})`);
        A.ok(Math.abs(mid({ leadsTo: ["A dense loaf.", "b"] }, 1.6) - base - (F.cardGap + 1.6 * F.cardLine)) <= 1, "at text scale 1.6 the consequence's line is scaled, its gap is not (to the px)"); }
      // The field counts what it shows: the draft less a picked card's line.
      A.equal(dec({ draft: "Rye\nfirst\nsecond" }), dec({ draft: "first\nsecond" }), "a picked card's line is the card's, not the field's");
      A.ok(dec({ draft: "x\nfirst\nsecond" }) > dec({ draft: "first\nsecond" }), "...a line typed is the field's"); }
    // The answer field (Detail.md 10.4): three rows for a free ask, one beside a choice or a checklist, growing with the
    // draft to eight.
    A.deepEqual(D.ANSWER_FIELD, { minRows: 1, freeRows: 3, maxRows: 8 });
    A.deepEqual([D.fieldRows(ask()), D.fieldRows(ask({ kind: "confirm" })), D.fieldRows(ask({ kind: "decide", options: ["A", "B"] })), D.fieldRows(ask({ checklist: ["a"] }))],
      [{ min: 3, max: 8 }, { min: 1, max: 8 }, { min: 1, max: 8 }, { min: 1, max: 8 }], "fieldRows: a free ask three rows to eight; a choice or a checklist one to eight");
    A.equal(hl({ draft: "a\nb" }), hl({}), "a free ask's field starts at three rows: a draft of two lines takes no more");
    A.ok(hl({ draft: "a\nb\nc\nd" }) > hl({}), "...one of four lines does");
    A.equal(hl({ draft: Array(12).fill("l").join("\n") }), hl({ draft: Array(8).fill("l").join("\n") }), "the field grows to eight rows, no more");
    A.equal(hl({ kind: "confirm", draft: "Yes" }), hl({ kind: "confirm" }), "beside a yes or no it starts at one row: a one-line draft takes no more");
    A.ok(hl({ kind: "confirm", draft: "Yes\nand\nmore" }) > hl({ kind: "confirm" }), "...a draft of three lines does");
    A.ok(hl({ text: "y".repeat(120) }) > hl({ text: "y".repeat(20) }) && hl({ text: "y".repeat(400) }) === hl({ text: "y".repeat(120) }), "the title: one line or two, never more");
    A.ok(hl({ status: "resolved" }) < hl({}) && hl({ status: "unconfirmed" }) < hl({}), "a closed ask or a candidate (no answer field): shorter");
    A.ok(D.askSize(ask({ summary: LONG, archiveFile: "items-1-aaaaaa.jsonl" })).height < hl({}), "an archived line, even one that says open: no answer field");
    A.ok(hl({}, 1.6) > hl({}, 1) && hl({}, 0.8) < hl({}, 1), "the text scale: taller at 1.6, shorter at 0.8");
    A.equal(h({ summary: "z\n".repeat(200), checklist: Array(40).fill("line") }), F.ceil, "never past the ceiling: the body scrolls");
    A.equal(D.askSize(ask(), { scale: "x" }).height, h({}), "a scale that is not a number: 1");
    // detailSpec: an ask in px (from the item and the scale when the opener gives them; neither in the props), the rest in shares.
    const sp = D.detailSpec({ session: "s1", kind: "ask", id: "rq_x", item: ask({ summary: "Pick one." }), scale: 1.2 });
    A.deepEqual([sp.width, sp.height], [940, D.askSize(ask({ summary: "Pick one." }), { scale: 1.2 }).height], "an ask: its size in px");
    A.ok(!("item" in sp.props) && !("scale" in sp.props), "...the item and the scale stay out of the props");
    A.deepEqual([D.detailSpec({ kind: "ask", id: "rq_1" }).width, D.detailSpec({ kind: "ask", id: "rq_1" }).height], [940, F.guess], "no item: the guess");
    for (const kind of ["question", "pin", "branch"]) { const s2 = D.detailSpec({ kind, id: kind === "pin" ? pn(1) : "x", item: ask() }); A.deepEqual([s2.width, s2.height], [0.6, 0.75], `a ${kind}: today's shares`); }
    // The frame's review fix 2: sized for the tallest ask on the rail it will show (railSize), not the first-opened one.
    { const short = ask({ id: "rq_s" }), tall = ask({ id: "rq_t", summary: "w".repeat(600), kind: "decide", options: ["1", "2", "3", "4", "5"] });
      const hs = D.askSize(short).height, ht = D.askSize(tall).height;
      A.ok(ht > hs, `a taller rail-mate (${ht} over ${hs})`);
      A.deepEqual(D.railSize([short, tall]), { width: 940, height: ht }, "railSize: the tallest ask's height, the dialog's width");
      A.deepEqual(D.railSize([short, tall], { scale: 1.4 }), { width: 940, height: D.askSize(tall, { scale: 1.4 }).height }, "...at the text scale");
      A.deepEqual(D.railSize([short]), D.askSize(short), "one ask: its own size");
      A.deepEqual(D.railSize([]), { width: 940, height: F.guess }, "none: the guess"); A.deepEqual(D.railSize([null, { id: "q", direction: "human_to_agent" }]), { width: 940, height: F.guess }, "...nor a question");
      A.equal(D.railSize([ask({ summary: "z\n".repeat(200) }), short]).height, F.ceil, "never past the ceiling");
      const sp2 = D.detailSpec({ session: "s1", kind: "ask", id: "rq_s", item: short, rail: [tall, short] });
      A.deepEqual([sp2.width, sp2.height], [940, ht], "detailSpec: the shown ask short, its rail's tallest governs");
      A.ok(!("rail" in sp2.props), "...the rail stays out of the props");
      A.equal(D.detailSpec({ kind: "ask", id: "rq_s", item: short, rail: "not a list" }).height, hs, "a rail that is not a list: the ask's own size");
      // A checklist on the rail (2026-12-09, Detail.md 16; since 17 each field beside its line again): its rows, and a
      // row's field grown by a long answer, count in the frame's height as the shown ask's would.
      const ck = ask({ id: "rq_c", checklist: ["Oven model", "Flour brand", "Proofing time", "Gas or electric"] }), ckLong = { ...ck, draft: `1. ${"w".repeat(150)}` };
      const grown = Math.min(D.CHECK_FIELD.maxRows, Math.ceil(150 / D.checkChars(1, D.askWidth()).field)) - 1;
      A.ok(D.askSize(ck).height > hs, `a checklist of four short lines: taller than a bare ask (${D.askSize(ck).height} over ${hs}; three short rows beside their fields now open at the floor)`);
      A.equal(D.askSize(ckLong).height - D.askSize(ck).height, grown * F.rowFieldRow, `...its first row's field grown by 150 characters: ${grown} rows taller`);
      A.deepEqual(D.railSize([short, ckLong, ck]), { width: 940, height: D.askSize(ckLong).height }, "railSize: the checklist with the long answer governs"); }
    // The rail shut (2026-12-09, Detail.md 18): the ask has the dialog's whole width, so its lines hold more and the
    // estimate is shorter or the same; the dialog's width does not change.
    { const C0 = D.lineChars(), C1 = D.lineChars(D.askWidth(true)), short = ask({ id: "rq_s" });
      const long = ask({ id: "rq_l", summary: "x".repeat(800), text: "y".repeat(70) });
      A.deepEqual(D.askSize(long), D.askSize(long, { shut: false }), "askSize: the rail open by default");
      A.equal(D.askSize(long, { shut: true }).width, 940, "...shut: the same dialog width");
      A.equal(D.askSize(long).height - D.askSize(long, { shut: true }).height,
        F.explain * (Math.ceil(800 / C0.explain) - Math.ceil(800 / C1.explain)) + F.title * (2 - 1),
        `...shut: the explanation's 800 characters on ${Math.ceil(800 / C1.explain)} lines, not ${Math.ceil(800 / C0.explain)}, and a title of 70 on one line, not two`);
      A.equal(D.askSize(long, { shut: "yes" }).height, D.askSize(long).height, "...only true shuts it");
      A.equal(D.askSize(ask(), { shut: true }).height, F.floor, "a bare ask shut: still the floor");
      for (const o of [{ summary: "x".repeat(300) }, { kind: "decide", options: ["Rye", "x".repeat(40)], leadsTo: ["y".repeat(50), ""] }, { draft: "z".repeat(400) }, { checklist: ["a", "b"] }])
        A.ok(D.askSize(ask(o), { shut: true }).height <= D.askSize(ask(o)).height, `shut never taller (${Object.keys(o).join(", ")})`);
      const dec = ask({ kind: "decide", options: ["Rye", "x".repeat(40)], leadsTo: ["y".repeat(50), ""], summary: "x".repeat(800) });
      A.ok(D.askSize(dec).height - D.askSize(dec, { shut: true }).height > F.explain * (Math.ceil(800 / C0.explain) - Math.ceil(800 / C1.explain)),
        "...a card's label of 40 and a consequence of 50 wrap with the rail open, not shut: more than the explanation's lines");
      // A checklist's rows at the ask's width too (checkChars of askWidth(shut); the reconciliation of Detail.md 17 and
      // 18): a line, or a row's answer, that wraps with the rail open and not with it shut.
      { const K0 = D.checkChars(1, D.askWidth()), K1 = D.checkChars(1, D.askWidth(true)), two = D.CHECK_FIELD.inset + 2 * F.rowLine - F.rowField;
        const ckh = (o, shut) => D.askSize(ask({ summary: "x".repeat(300), checklist: ["a", "b"], ...o }), { shut }).height;
        const dh = (o, shut) => ckh(o, shut) - ckh({}, shut);
        A.equal(two, 10, "a row whose line takes two text lines: 4 + 2 × 21 beside the field's 36, 10 px taller");
        A.equal(dh({ checklist: ["a", "x".repeat(K0.line + 1)] }, false), two, `a line of ${K0.line + 1} characters: two text lines with the rail open`);
        A.equal(dh({ checklist: ["a", "x".repeat(K0.line + 1)] }, true), 0, "...one with the rail shut, no taller");
        A.equal(dh({ checklist: ["a", "x".repeat(K1.line + 1)] }, true), two, `...one of ${K1.line + 1}: two shut as well`);
        A.equal(dh({ draft: `1. ${"w".repeat(K0.field + 1)}` }, false), F.rowFieldRow, `an answer of ${K0.field + 1} characters in a row: its field two rows with the rail open`);
        A.equal(dh({ draft: `1. ${"w".repeat(K0.field + 1)}` }, true), 0, "...one row with the rail shut");
        A.equal(dh({ draft: `1. ${"w".repeat(K1.field + 1)}` }, true), F.rowFieldRow, `...one of ${K1.field + 1}: two rows shut as well`);
        const ck4 = ask({ id: "rq_c4", checklist: Array(4).fill("y".repeat(50)) });
        A.deepEqual([D.askSize(ck4).height, D.askSize(ck4, { shut: true }).height],
          [45 + 24 + 12 + 24 + 32 + (2 + 3 + 4 * (20 + 4 + 2 * 21)) + 36 + 12 * 2 + 56, 45 + 24 + 12 + 24 + 32 + (2 + 3 + 4 * (20 + 36)) + 36 + 12 * 2 + 56],
          "four lines of 50 characters: two text lines each beside the open rail (522), one beside the shut (482)");
        A.equal(D.detailSpec({ kind: "ask", id: "rq_c4", item: ck4, rail: [ck4] }).height, D.askSize(ck4, { shut: true }).height, "detailSpec, a rail of one checklist: its rows at the shut rail's width");
        A.equal(D.detailSpec({ kind: "ask", id: "rq_c4", item: ck4, rail: [ck4, short] }).height, D.askSize(ck4).height, "...a rail of two: at the open rail's"); }
      const typed = ask({ summary: "a\n".repeat(8), draft: "z".repeat(400) });
      A.equal(D.askSize(typed).height - D.askSize(typed, { shut: true }).height, F.fieldRow * (Math.ceil(400 / C0.field) - Math.ceil(400 / C1.field)), "...the answer field's 400 characters: fewer rows shut");
      A.equal(D.railSize([long, short], { shut: true }).height, D.askSize(long, { shut: true }).height, "railSize: shut, each estimated shut");
      // detailSpec: the rail the opener gives lists one ask (it starts shut): the shut estimate; more, or none given: the
      // open rail's, the taller.
      for (const [rail, shut, what] of [[[long], true, "a rail of one"], [[long, long], true, "the shown ask given twice: still one"], [[{ ...long }], true, "...one by id"],
        [[long, short], false, "a rail of two"], [[], false, "an empty rail: none given"], [undefined, false, "no rail"], ["x", false, "not a list"],
        [[long, { id: "q", direction: "human_to_agent" }], true, "one ask and a question (never on a rail): one"]]) {
        const sp3 = D.detailSpec({ kind: "ask", id: "rq_l", item: long, rail });
        A.deepEqual([sp3.width, sp3.height, D.opensShut(rail)], [940, Math.max(D.askSize(long, { shut }).height, ...(Array.isArray(rail) && rail.includes(short) ? [D.askSize(short).height] : [])), shut],
          `detailSpec, ${what}: ${shut ? "the rail shut" : "the rail open"}`);
      }
      A.equal(D.opensShut([short]), true); A.equal(D.opensShut([null]), false, "opensShut: no ask, not one"); A.equal(D.opensShut(null), false); }
    // The rail's default (railStartsShut): one ask (or none) shut, always; more, as the person last left a rail of more
    // (RAIL_KEY in the dialog's localStorage: "shut" or "open"; railPref reads anything else as nothing kept), open by default.
    A.equal(D.RAIL_KEY, "detail.rail", "the kept choice's key, a detail. key as the Conclude text's");
    A.deepEqual(["shut", "open", null, undefined, "", "Shut", "1", true].map(D.railPref), ["shut", "open", null, null, null, null, null, null], "railPref: shut, open, else nothing kept");
    for (const [of, kept, want] of [[1, null, true], [1, "open", true], [1, "shut", true], [0, null, true], [undefined, null, true], [2, null, false], [2, "open", false], [2, "shut", true], [9, "bogus", false], [9, "shut", true]])
      A.equal(D.railStartsShut(of, kept), want, `railStartsShut(${of}, ${kept}): ${want ? "shut" : "open"}`);
    // railOf: the lane's asks in its order (a question out), every turn's in the asks lane since 2026-12-10 (Detail.md 19:
    // the panel's one flat list; the shown ask's turn only before); the current, done and open; the bar's share; the
    // shown ask always on it; no wrap.
    const recs = new Map(), put = (o) => { const it = ask(o); recs.set(it.id, it); return it.id; };
    put({ id: "a1" }); put({ id: "a2", draft: "Rye" }); put({ id: "a3", status: "answered" }); put({ id: "a4", anchor: { sessionId: "s1", turn: 3 } });
    put({ id: "a5", draft: "   " }); put({ id: "a6", status: "unconfirmed", draft: "x" });
    recs.set("q1", { id: "q1", direction: "human_to_agent", status: "open", anchor: { sessionId: "s1", turn: 4 } });
    const get = (id) => recs.get(id) ?? null, lane = { lane: "asks", ids: ["a2", "a1", "q1", "a3", "a5", "a4"] };
    const r1 = D.railOf(lane, get, "a1");
    A.deepEqual(r1.entries.map((e) => e.id), ["a2", "a1", "a3", "a5", "a4"], "the asks lane: the list in the lane's order, every turn's (turn 3's a4 too), the question out");
    A.deepEqual(r1.entries.map((e) => e.done), [true, false, true, false, false], "done: an answer typed, an answer landed; open: none, a blank one");
    A.deepEqual(r1.entries.map((e) => e.current), [false, true, false, false, false], "the current entry");
    A.deepEqual([r1.at, r1.of, r1.prev, r1.next, r1.done, r1.share, r1.turn, r1.lane], [2, 5, "a2", "a3", 2, 0.4, 4, "asks"], "where it stands, its neighbours, 2 of 5 done, its own turn");
    const first = D.railOf(lane, get, "a2"), last = D.railOf(lane, get, "a4");
    A.deepEqual([first.prev, first.next, last.prev, last.next], [null, "a1", "a5", null], "no wrap at either end");
    A.deepEqual([D.railOf(lane, get, "a4").entries.map((e) => e.id), D.railOf(lane, get, "a4").turn], [["a2", "a1", "a3", "a5", "a4"], 3], "another turn's ask: the same list, every turn's (2026-12-10), its own turn said");
    A.deepEqual(D.railOf({ lane: "closed", ids: ["q1", "a4", "a1"] }, get, "a1").entries.map((e) => e.id), ["a4", "a1"], "a fold's lane: its asks, whatever their turn");
    A.deepEqual(D.railOf({ lane: "asks", ids: ["a2"] }, get, "a1").entries.map((e) => e.id), ["a1"], "the shown ask not in the lane: it alone");
    A.deepEqual(D.railOf(null, get, "zz"), { lane: null, turn: null, entries: [], at: 0, of: 0, prev: null, next: null, done: 0, share: 0 }, "nothing known: an empty rail");
    A.equal(D.railDone(recs.get("a6")), false, "a candidate is never done (it takes no answer)");
    A.ok(D.railDone({ status: "dismissed" }) && D.railDone({ status: "resolved" }), "closed: done");
    // sheetCount: Reader copyAnswers' rule (the open asks with an answer, whatever their turn since 2026-12-10, Detail.md
    // 19, the shown ask's own if not closed).
    const items = [...recs.values(), ask({ id: "b1", status: "deferred", draft: "later" }), ask({ id: "b2", status: "resolved", draft: "old" })];
    A.equal(D.sheetCount(items), 1, "open with an answer: a2 (an answered one is not pasted again; a blank draft is none; a candidate's is none)");
    A.equal(D.sheetCount(items, "b1"), 2, "...and the shown deferred ask's own"); A.equal(D.sheetCount(items, "b2"), 1, "...never a closed one's");
    A.equal(D.sheetCount([...items, ask({ id: "c1", anchor: { sessionId: "s1", turn: 3 }, draft: "Spelt" })]), 2, "another turn's answer counts too (2026-12-10)"); A.equal(D.sheetCount(null), 0);
    // tileOf: the kind's glyph, the level's tone while it waits on the person.
    A.deepEqual(D.tileOf({ kind: "confirm", level: "blocking", waiting: true }), { icon: "kind-confirm", tone: "blocked" });
    A.deepEqual(D.tileOf({ kind: "decide", level: "needed", waiting: true }), { icon: "kind-decide", tone: "accent" });
    A.deepEqual(D.tileOf({ kind: "provide", level: "optional", waiting: true }), { icon: "kind-provide", tone: "dim" });
    A.deepEqual(D.tileOf({ kind: "do", level: "blocking", waiting: false }), { icon: null, tone: "dim" }, "a kind with no glyph: none (a dot); not waiting: dim");
    A.equal(D.tileOf({ kind: "constructor" }).icon, null, "a name Object has is no kind");
    for (const n of Object.values(D.KIND_ICONS)) A.ok(fs.existsSync(path.join(MOD, "icons", `${n}.svg`)), `icons/${n}.svg is there`);
    // The words (words.js): the tile's, a rail entry's, the bar's, the primary's, every icon's name and tooltip.
    // The frame's review fix 8: the facts after a stop, not in brackets, since the origin's words may hold brackets.
    A.equal(W.tileWords({ level: "blocking", kind: "confirm", handle: "A25", turn: 12, origin: "tool" }), "Blocking, a yes or no. Ask 25, turn 12, declared by the agent (tool)");
    A.equal(W.tileWords({ level: null, kind: "provide", handle: "A3", turn: 2, origin: "extract_model" }), "Unconfirmed, something to give. Ask 3, turn 2, found by the extractor");
    for (const origin of ["tool", "btw", "extract_block", "extract_model", "capture", null]) {
      const w = W.tileWords({ level: "needed", kind: "decide", handle: "A1", turn: 1, origin }); let depth = 0, max = 0;
      for (const c of w) { if (c === "(") max = Math.max(max, ++depth); else if (c === ")") depth--; }
      A.ok(max <= 1 && depth === 0, `the tile's words never nest brackets (origin ${origin}: ${w})`);
    }
    A.equal(W.tileWords({ level: "needed", kind: "do" }), "Needed, something to do", "no facts: none said");
    A.equal(W.tileWords({ level: "optional", kind: "constructor" }), "Optional, constructor", "an unknown kind as it is");
    A.equal(W.railEntryWords("Pick the flour", { handle: "A2", level: "needed", state: "answer ready", current: true }), "Pick the flour (Ask 2, needed, answer ready, current)");
    A.equal(W.railEntryWords("Pick the flour", { state: "open" }), "Pick the flour (open)");
    A.equal(W.railEntryWords("Pick the flour", { handle: "A2", turn: 17, level: "needed", state: "open" }), "Pick the flour (Ask 2, turn 17, needed, open)", "an entry names its turn (2026-12-10: the rail lists every turn's)");
    A.equal(W.railBarWords(3, 7), "3 of 7 answered"); A.equal(W.primaryPasteWords(3), "Paste 3"); A.equal(W.primaryPasteWords(1, false), "Copy 1");
    // ...the rail's name and its bar's words by what the rail holds (railOf's lane): ASKED OF YOU's asks, every turn's
    // (2026-12-10, Detail.md 19: "This turn's asks" before), or a fold's (the asks below the threshold one since then);
    // in a fold of closed asks done means closed, not answered.
    A.deepEqual(["asks", "below", "unconfirmed", "closed", "archive", "deferred", "older", null, "constructor"].map(W.railNameWords),
      ["Asks of you", "Asks below the threshold", "Unconfirmed asks", "Closed asks", "Archived asks", "Deferred asks", "Asks older than a day", "Asks of you", "Asks of you"], "the rail's name by its lane");
    A.ok(!["asks", "below", null].map(W.railNameWords).some((n) => /turn/i.test(n)), "...no rail's name says \"this turn's\" any more");
    A.deepEqual(["asks", "below", "unconfirmed", "closed", "archive", "deferred", "older"].map((l) => W.railBarWords(2, 3, l)),
      ["2 of 3 answered", "2 of 3 answered", "2 of 3 answered", "2 of 3 closed", "2 of 3 closed", "2 of 3 answered", "2 of 3 answered"], "the bar's words by its lane");
    A.deepEqual(Object.keys(W.FRAME_WORDS).map(W.frameTip), ["Done", "Defer", "Not needed", "Ask about this", "More", "Previous ask (⌘↑)", "Next ask (⌘↓)", "Close (Esc)", "Paste the answers (⌘Enter)", "Asks of you"],
      "every icon's tooltip: its word, with its key when it has one");
    for (const n of ["done", "defer", "not-needed", "ask-about", "more", "chevron-left", "chevron-right", "close", "paste", "kind-confirm", "kind-decide", "kind-provide", "sidebar"]) {
      const svgText = fs.readFileSync(path.join(MOD, "icons", `${n}.svg`), "utf8");
      A.ok(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1\.5" stroke-linecap="round" stroke-linejoin="round">/.test(svgText),
        `icons/${n}.svg: 16 × 16, stroked in currentColor (BUILD-NOTES-detail.md 22.2)`);
    }
    // The rail's toggle (2026-12-09, Detail.md 18): its icon, the common mark for a side panel (a rounded rectangle, a
    // vertical line a third of the way in), and its words: what a click does, by what the rail holds.
    { const sb = fs.readFileSync(path.join(MOD, "icons", "sidebar.svg"), "utf8");
      const rect = /<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)" rx="([\d.]+)"\/>/.exec(sb), line = /<path d="M([\d.]+) ([\d.]+)v([\d.]+)"\/>/.exec(sb);
      A.ok(rect && Number(rect[5]) > 0, "icons/sidebar.svg: a rounded rectangle");
      A.ok(line && Number(line[1]) === Number(rect[1]) + Number(rect[3]) / 3 && Number(line[2]) === Number(rect[2]) && Number(line[3]) === Number(rect[4]), "...and a vertical line a third of the way in, top to bottom");
      A.ok(sb.endsWith("</svg>\n") && !/fill="(?!none)/.test(sb) && !/stroke-width="(?!1\.5)/.test(sb), "...nothing filled, one stroke width"); }
    A.deepEqual(["asks", "below", "unconfirmed", "closed", "archive", "deferred", "older", null].map((l) => W.railToggleWords(l, true)),
      ["Show asks of you", "Show asks below the threshold", "Show unconfirmed asks", "Show closed asks", "Show archived asks", "Show deferred asks", "Show asks older than a day", "Show asks of you"], "the toggle on a shut rail: Show, and the rail's name");
    A.deepEqual(["asks", "closed", "older"].map((l) => W.railToggleWords(l, false)), ["Hide asks of you", "Hide closed asks", "Hide asks older than a day"], "...on an open one: Hide");
    A.deepEqual(W.RAIL_TOGGLE_WORDS, { show: "Show", hide: "Hide" }); }
  A.equal(D.kindOf(pn(1), null), "pin"); A.equal(D.kindOf("br_demo_q3_7c1e", null), "branch");
  A.equal(D.kindOf("rq_1", { direction: "agent_to_human" }), "ask"); A.equal(D.kindOf("rq_1", { direction: "human_to_agent" }), "question");
  A.equal(D.kindOf("rq_1", null), null);
  A.equal(D.twoColumns(760), true); A.equal(D.twoColumns(759), false); A.equal(D.leftWidth(1000), 460);
  A.equal(D.focusAfter("esc"), "list"); A.equal(D.focusAfter("act"), "list"); A.equal(D.focusAfter("stage"), "pane"); A.equal(D.focusAfter("pane"), "pane");
  A.equal(D.focusAfter(null), null); A.equal(D.focusAfter("box"), null);

  // ── locate, passageParts ───────────────────────────────────────────────
  A.deepEqual(D.locate("one two three", "two"), [4, 7], "exact");
  A.equal(D.locate("one two", ""), null); A.equal(D.locate("", "x"), null);
  const T = "Intro line.\n\nThe quote is here, in the middle.\n\nClosing line.";
  A.deepEqual(D.passageParts(T, "The quote is here", false), { before: "Intro line.", hit: "The quote is here, in the middle.", after: "Closing line." }, "exact: the paragraph");
  A.equal(D.passageParts(T, "The  quote\n is   here", false).hit, "The quote is here, in the middle.", "whitespace-tolerant");
  const MDT = "Before.\n\n**What I found.** The `orders` migration finished cleanly.\n\nAfter.";
  A.equal(D.passageParts(MDT, "What I found. The orders migration finished", false).hit, "**What I found.** The `orders` migration finished cleanly.", "markdown marks ignored");
  const items = Array.from({ length: 8 }, (_, i) => `${i + 1}. ${"filler words ".repeat(4)}item ${i + 1}${i === 4 ? " HOLDS THE QUOTE" : ""}`);
  const LIST = `Head.\n\n${items.join("\n")}\n\nTail.`;
  A.equal(D.passageParts(LIST, "HOLDS THE QUOTE", false).hit, items[4], "a long list paragraph: only the line that holds the quote");
  const LONG = `${"word ".repeat(200).trim()}\n\n${"more ".repeat(200).trim()}\n\nThe passage.\n\n${"after ".repeat(300).trim()}`;
  const around = D.passageParts(LONG, "The passage.", false), whole = D.passageParts(LONG, "The passage.", true);
  A.ok(around.before.startsWith("…"), "around: the context before is cut, with …"); A.ok(around.before.length < 700);
  const MID = `${"a ".repeat(100)}\n\n${"b ".repeat(100)}\n\n${"c ".repeat(100)}\n\n${"d ".repeat(100)}\n\nThe passage.\n\ntail`;
  A.ok(D.passageParts(MID, "The passage.", false).before.startsWith("…\n\n"), "around: cut at a paragraph break");
  A.ok(D.passageParts(MID, "The passage.", false).before.includes("d d d"), "around: the paragraphs just before kept");
  A.ok(whole.before.startsWith("word word"), "whole: everything before"); A.equal(whole.hit, "The passage.");
  A.ok(around.after.endsWith("…") || around.after.length <= 600, "around: the context after is cut");
  A.equal(D.passageParts("short text", "absent", false).hit, null); A.equal(D.passageParts("short text", "absent", false).before, "short text");
  A.ok(D.passageParts("x".repeat(2000), "absent", false).before.endsWith("…"), "no match: a long text is cut");
  A.equal(D.passageParts("x".repeat(2000), "absent", true).before.length, 2000, "no match, whole: all of it");
  // The turn file holds the whole turn since 2026-11-10 (Stop joins every text block, a blank line between):
  // on the declare_asks path a quote written before the tool call is found, the pointer line after it.
  const TURN = "Start by confirming the docs source. Add the custom domain once you supply it, since I cannot finish the CNAME without that name.\n\nledgr: 3 items for you, 2 blocking";
  A.deepEqual(D.passageParts(TURN, "Add the custom domain once you supply it", false),
    { before: "", hit: "Start by confirming the docs source. Add the custom domain once you supply it, since I cannot finish the CNAME without that name.", after: "ledgr: 3 items for you, 2 blocking" },
    "whole turn: a quote from the text before the tool call is marked, the final message after it");

  // ── mdVerbatim, hardBreaks ─────────────────────────────────────────────
  const unescape = (s) => s.split("\\\n").map((l) => l.replace(/^ +/, (m) => " ".repeat(m.length)).replace(/\\([\\`*_{}[\]()#+\-.!|<>~=&$^:@])/g, "$1")).join("\n");
  const CASES = ["# h", "1. x", "- x", "> q", "use `code` here", "*x*", "_x_", "[a](b)", "<b>bold</b>", "a | b | c", "ends with a backslash \\", "  indented two",
    "line one\nline two\n\nafter a blank", "https://example.com/a_b?x=1&y=2", "~~gone~~ $x$ ^1 a=b !img", "---", "***", "    four spaces"];
  for (const c of CASES) {
    const v = D.mdVerbatim(c);
    A.equal(unescape(v), c, `mdVerbatim round-trips ${JSON.stringify(c)}`);
    A.ok(!/(^|[^\\])[#*_`[\]<>|]/.test(v.replace(/\\\\/g, "")), `every syntax mark escaped in ${JSON.stringify(v)}`);
  }
  A.equal(D.mdVerbatim("# h"), "\\# h"); A.equal(D.mdVerbatim("1. x"), "1\\. x"); A.equal(D.mdVerbatim("*x*"), "\\*x\\*");
  A.equal(D.mdVerbatim("a\nb"), "a\\\nb", "a line break is a hard break");
  A.equal(D.mdVerbatim("a\n\nb"), "a\\\n\\\nb", "a blank line stays a line");
  A.equal(D.mdVerbatim("ends \\"), "ends \\\\", "a trailing backslash shows as itself");
  A.equal(D.mdVerbatim("a\n"), "a", "trailing line breaks dropped");
  A.equal(D.mdVerbatim("  x"), "  x", "leading spaces kept as no-break spaces");
  A.equal(D.mdVerbatim(null), "");
  A.equal(D.hardBreaks("a\nb\n\nc"), "a  \nb\n\nc", "single breaks kept, paragraphs left alone");
  A.equal(D.hardBreaks("x\n```js\nconst a = 1;\nconst b = 2;\n```\ny"), "x\n```js\nconst a = 1;\nconst b = 2;\n```\ny", "fenced code untouched");
  A.equal(D.hardBreaks("a  \nb"), "a  \nb", "an existing hard break is kept");

  // ── closing ────────────────────────────────────────────────────────────
  A.equal(D.closesAfterStage({ pasted: true, ms: 100 }), true, "pasted: closes");
  for (const why of ["off", "focus", "plain", "blocked"]) A.equal(D.closesAfterStage({ pasted: false, why }), true, `${why}: closes (pane focused)`);
  for (const why of ["gone", "clipboard", "error"]) A.equal(D.closesAfterStage({ pasted: false, why }), false, `${why}: stays open`);
  A.equal(D.closesAfterStage(null), false, "the pending report (no r) never closes"); A.equal(D.closesAfterStage({ pasted: false, why: "?" }), false);
  const mine = { overlay: "ov-1", id: "rq_1", at: 5 };
  A.deepEqual(D.mergeClosed({ open: { overlay: "ov-1", id: "rq_1" }, closed: null }, mine), { open: null, closed: mine }, "its own open record cleared");
  A.deepEqual(D.mergeClosed({ open: { overlay: "ov-2", id: "rq_2" }, closed: { overlay: "ov-0" } }, mine), { open: { overlay: "ov-2", id: "rq_2" }, closed: mine }, "a newer dialog's open record kept");
  A.deepEqual(D.mergeClosed(undefined, mine), { open: null, closed: mine });
  const now = 1_800_000_000_000;
  const kept = D.keepConclude({}, "br_1", "my edit", now);
  A.deepEqual(kept, { br_1: { text: "my edit", at: now } }, "kept");
  A.equal(D.keptConclude(kept, "br_1", now + 1000, null), "my edit", "offered back");
  A.equal(D.keptConclude(kept, "br_1", now + 1000, now - 10), "my edit", "newer than the posted conclusion");
  A.equal(D.keptConclude(kept, "br_1", now + 1000, now + 10), null, "older than the posted conclusion: ignored");
  A.equal(D.keptConclude(kept, "br_1", now + DAY, null), null, "expired after a day");
  A.equal(D.keptConclude(kept, "br_2", now, null), null, "another branch has none");
  A.deepEqual(D.keepConclude(kept, "br_1", "  ", now), {}, "an empty text drops it");
  A.deepEqual(Object.keys(D.keepConclude({ old: { text: "x", at: now - 2 * DAY }, br_9: { text: "y", at: now - 10 } }, "br_1", "z", now)).sort(), ["br_1", "br_9"], "day-old entries go");
  A.equal(D.KEEP_KEY, "detail.conclude");

  // ── words ──────────────────────────────────────────────────────────────
  A.equal(W.stageLabels(true).quick, "Paste"); A.equal(W.stageLabels(false).quick, "Copy");
  A.equal(W.stageLabels(true).one, "Paste answer", "existing labels unchanged");
  A.equal(W.copiedWords("The passage", 412), "The passage copied (412 characters); nothing was pasted.");
  A.equal(W.messageGone(16), "Passage not saved for turn 16 (ledgr-data/turns/…/16.md).");
  A.equal(W.PIN_MESSAGE_GONE, "That message is no longer saved; the pin keeps the passage.");
  A.ok(W.DETAIL_GONE.length > 10);
  A.deepEqual(W.detailHints({}), [["Esc", "close"]]);
  A.deepEqual(W.detailHints({ answer: true }), [["Esc", "close"], ["Tab", "next field"], ["⌘Enter", "paste the turn's answers"], ["Enter", "newline"], ["⌘V", "attach an image"]], "the answer box: ⌘Enter pastes, Enter is a new line (2026-11-11), ⌘V attaches an image (2026-11-23)");
  A.deepEqual(W.detailHints({ answer: true, paste: false })[2], ["⌘Enter", "copy the turn's answers"]);
  A.deepEqual(W.detailHints({ note: true, paste: false }).map((h) => h[0]), ["Esc", "Tab", "Enter"]);
  const PS = "aaaa", OS = "bbbb";
  const ustore = { d: { sessions: { [OS]: { sessionId: OS, sessionName: "billing-api" } } },
    item: (id) => (id === "q_sent" ? { id, pinsAsked: { turn: 14, at: 300 } } : null) };
  const upin = { sessionId: PS, usedIn: [
    { question: "q_used", handle: "Q3", session: PS, at: 100 }, { question: "q_sent", handle: "Q4", session: PS, at: 200 },
    { question: "q_br", handle: "Q5", session: OS, at: 150 }],
    answeredIn: [{ question: "q_br", handle: "Q5", session: OS, turn: 16, via: "branch", branchName: "br-q5-1a2b", at: 400 }] };
  A.deepEqual(W.pinUseLines(upin, ustore).map((l) => [l.question, l.words]), [
    ["q_br", "answered in Question 5 of billing-api (branch br-q5-1a2b, turn 16)"],
    ["q_sent", "sent in Question 4 at turn 14"],
    ["q_used", "used in Question 3"]], "pinUseLines: every use, newest first, the furthest each got");
  A.deepEqual(W.pinUseLines({ usedIn: [], answeredIn: [] }), []);
  A.equal(W.pinUseWords(upin, ustore), "answered in Question 5 of billing-api (branch br-q5-1a2b, turn 16) · sent in Question 4 at turn 14 · +1 more", "pinUseWords unchanged");
  // Candidates (2026-12-07, docs/design/Asks.md 7.3): the dialog's words, as the contract writes them.
  A.equal(W.dismissedByWords("lapse"), "not confirmed"); A.equal(W.dismissedByWords("clear"), "cleared"); A.equal(W.dismissedByWords(null), null);
  A.equal(W.unconfirmedWords("needed"), "ledgr's extractor read this in the agent's reply; the agent did not declare it, so it does not count. Promote makes it an open ask (needed). It closes as not confirmed when the next turn ends.");
  A.ok(W.unconfirmedWords("blocking").includes("Promote makes it an open ask (blocking)."), "the level Promote would give it");
  A.equal(W.lapsedWords(18), "Not confirmed at turn 18; Reopen brings it back as an open ask."); A.equal(W.lapsedWords(undefined), "Not confirmed; Reopen brings it back as an open ask.");
  A.equal(W.PROMOTE_TO_ANSWER, "Promote it to answer it"); A.equal(W.unconfirmedNoAnswerWords({ handle: "A13" }), "Ask 13 is unconfirmed: promote it to answer it.");
  // adapters.js asksMode (Asks.md 7.3): each sentence on the extractor ends saying what it finds is unconfirmed.
  { const AD = await import(`${dir}/adapters.js`), END = "; what it finds is unconfirmed until the agent declares it or you promote it";
    const declares = AD.asksMode({ turn_text: true, instruction: "SessionStart" }, { instruct_block: true, asks: { handoff: "ledgr" } });
    A.equal(declares.word, "declares asks"); A.ok(declares.tip.includes(`the extractor is the fallback for a reply without one${END}. extract.threshold applies to both.`), "declares asks: the fallback sentence ends so");
    const only = AD.asksMode({ turn_text: true, instruction: false }, {});
    A.equal(only.word, "extractor only"); A.ok(only.tip.startsWith(`The extractor finds the asks in each reply${END}.`), "extractor only: so does its first sentence");
    A.ok(!AD.asksMode({ turn_text: true, instruction: "SessionStart" }, { instruct_block: true, extract: { mode: "block-only" } }).tip.includes("unconfirmed"), "no extractor (block-only): not said");
    // extract.mode agent (Asks.md 19.6, 2026-12-10): the extractor counts as in use only when config.js turnEndOf is
    // "model"; with the agent no model reads a reply, and the tips say what does.
    const M = { turn_text: true, instruction: "SessionStart" }, ON = { instruct_block: true, asks: { handoff: "ledgr" } };
    const agent = AD.asksMode(M, { ...ON, extract: { mode: "agent" } });
    A.equal(agent.word, "declares asks"); A.ok(!agent.tip.includes("extractor") && !agent.tip.includes("unconfirmed"), "the agent checks a reply: no extractor said");
    A.ok(agent.tip.includes("; a reply without one that reads like a request to you is sent back to the agent once, to declare it or say it is none (extract.mode agent; no model reads it). extract.threshold applies to both."), "...the hand-back said instead");
    A.ok(AD.asksMode(M, { ...ON, extract: { mode: "always-model" } }).tip.includes(`the extractor is the fallback for a reply without one${END}`), "always-model: the extractor, as turnEndOf reads it");
    const prose = AD.asksMode(M, { instruct_block: false, extract: { mode: "agent" } });
    A.equal(prose.word, "no asks", "the agent checks a reply, but the agent is not told to declare: no asks");
    A.equal(prose.tip, "Neither declared nor extracted: asks.handoff is prose (or instruct_block off) and extract.mode is agent, which sends a reply back only to an agent told to declare its asks.");
    A.equal(AD.asksMode(M, { instruct_block: false, extract: { mode: "block-only" } }).tip, "Neither declared nor extracted: asks.handoff is prose (or instruct_block off) and extract.mode is block-only.", "block-only: as before");
    A.equal(AD.asksMode({ turn_text: false }, { extract: { mode: "agent" } }).word, "no asks", "an agent ledgr cannot read: no asks, whatever the mode"); }

  // ── fixtures (2.10) ────────────────────────────────────────────────────
  const demo = new Store(FX.demoData()), SID = FX.DEMO_SESSION;
  A.equal(FX.DEMO_DETAIL, "A15");
  const by = (h) => demo.byHandle(SID, h);
  A.ok(by("A15") && by("A15").kind === "decide" && by("A15").level === "blocking" && by("A15").options.length === 2, "A15: a blocking decide with options");
  A.ok(FX.FIXTURE_TURNS[`${SID}:${by("A15").anchor.turn}`].includes(by("A15").anchor.quote.slice(0, 40)), "A15: its passage is in turn 17");
  A.equal(by("A7").status, "answered"); A.ok(by("A9").repeatOf, "A9 raised again");
  // Candidates (2026-12-07, docs/design/Asks.md 7.3): A13 a candidate, A14 a lapsed one, A8 promoted, A3 as it was.
  { const a13 = by("A13"), a14 = by("A14");
    A.equal(a13.status, "unconfirmed"); A.equal(a13.levelHint, "needed"); A.ok(Number(a13.unconfirmedAt) > 0, "A13: unconfirmedAt");
    A.ok(!("level" in a13) && !("blocking" in a13), "A13: no level, no blocking key"); A.equal(a13.origin, "extract_model");
    A.equal(a13.text, "Confirm the reporting job may be paused during the cutover");
    A.equal(a13.anchor.quote, "I assume the reporting job can be paused during the cutover; tell me if not.");
    A.ok(FX.FIXTURE_TURNS[`${SID}:17`].includes(a13.anchor.quote), "A13: its passage is in turn 17");
    A.equal(a14.status, "dismissed"); A.equal(a14.dismissedBy, "lapse"); A.ok(Number(a14.resolvedAt) > 0); A.equal(a14.resolvedTurn, 18);
    A.ok(!("level" in a14) && a14.levelHint === "needed", "A14: its hint kept, no level");
    A.equal(by("A8").promoted, true, "A8: promoted"); A.equal(by("A8").status, "open"); A.equal(by("A8").origin, "extract_model");
    A.equal(by("A3").status, "open"); A.ok(Date.now() - by("A3").updatedAt > 2 * DAY, "A3: open, two days old"); }
  A.ok(demo.branchesFor(by("Q3").id).some((b) => b.status === "running"), "Q3: a running branch");
  A.ok(FX.FIXTURE_TURNS[`${demo.d.branches.br_demo_q3_7c1e.sessionId}:1`].includes("```ledgr-conclusion"), "Q3's branch has a ledgr-conclusion");
  A.equal(by("Q2").resolvedBy, "branch"); A.equal(demo.d.branches.br_demo_q2_a41b.status, "rejoined");
  A.equal(FX.FIXTURE_TURNS[`${SID}:${by("Q5").anchor.turn}`], undefined, "Q5: its message not saved");
  A.equal(by("Q6").kind, "bookmark"); A.equal(demo.pinsOf(by("Q9")).length, 2); A.equal(by("Q9").status, "answered");
  const P2 = demo.pinByHandle(SID, "P2"), P3 = demo.pinByHandle(SID, "P3");
  A.ok(P2?.note, "P2 has a note"); A.equal(P3?.status, "archived", "P3 archived"); A.equal(demo.d.sessions[SID].nextHandle.P, 4);
  const lost = demo.pins().filter((p) => !demo.d.sessions[p.sessionId]);
  A.equal(lost.length, 1, "one pin of a forgotten session"); A.ok(lost[0].source?.sessionName, "it keeps its session's name");
  A.ok(demo.searchPins("retries capped", { here: SID }).groups.some((g) => g.sessionId === lost[0].sessionId), "search finds it");
  A.deepEqual(demo.pinsIn(SID, { archived: true }).map((p) => p.handle), ["P3"], "archived (1)");
  // The archive (retention, 2026-11-19): the demo session counts three, and demoArchive holds them as files.
  A.equal(demo.d.sessions[SID].archived, 3, "the demo session: archived (3)"); A.equal(demo.d.sessions[SID].nextHandle.A, 18, "A16 and A17 were given before");
  const LSm = await import(`${dir}/listing.js`);
  { const da = FX.demoArchive();
    A.deepEqual(da.sessions[SID].map((f) => f.name), FX.DEMO_ARCHIVE_FILES, "two items files, fixed names"); A.deepEqual(da.legacy, []);
    const SPm = await import(`${dir}/spool.js`);
    const recs = LSm.archiveRecords([...da.sessions[SID], ...da.legacy], { sessionId: SID, has: (id) => Boolean(demo.item(id)), items: SPm.ARCHIVE_ITEMS, legacy: SPm.ARCHIVE_LEGACY });
    A.ok(FX.DEMO_ARCHIVE_FILES.every((n) => SPm.ARCHIVE_ITEMS.test(n)), "the writer would take the demo's file names");
    A.ok(recs.every((r) => /^rq_[A-Za-z0-9_-]{1,80}$/.test(r.id)), "rq_ ids (what restoreItem takes)");
    A.deepEqual(recs.map((r) => r.handle), ["Q1", "A17", "A16"], "Question 1, Ask 17, Ask 16: newest closed first");
    const r17 = recs.find((r) => r.handle === "A17");
    A.equal(r17.status, "resolved", "Ask 17: the newer file's line wins"); A.equal(r17.resolvedBy, "agent"); A.equal(r17.archiveFile, FX.DEMO_ARCHIVE_FILES[1]);
    A.ok(recs.every((r) => !demo.item(r.id)), "none of them is in the demo store");
    A.ok(FX.FIXTURE_TURNS[`${SID}:6`].includes(recs.find((r) => r.handle === "A16").anchor.quote), "Ask 16: its passage in turn 6"); }

  // ── main.js, as text ───────────────────────────────────────────────────
  const main = fs.readFileSync(path.join(MOD, "main.js"), "utf8");
  const ctl = main.split("\n").find((l) => l.includes("this.ctl =")) ?? "";
  A.ok(ctl.includes('p.view === "detail"') && ctl.indexOf('p.view === "detail"') < ctl.indexOf("isCapture(p)"), "main.js: the detail view is tested before isCapture");
  A.ok(/import \{ Detail \} from "\.\/detail\.js";/.test(main), "main.js imports Detail");
  A.match(main, /async close\(_cx\) \{\s*try \{ await this\.ctl\?\.release\?\.\(\); \}/, "main.js: close awaits release");

  // ── views.js exports (2.9) ─────────────────────────────────────────────
  const V = await import(`${dir}/views.js`);
  const sig = { ICON: 1, btn: 4, pill: 3, badge: 3, glyph: 2, menuButton: 5, readable: 3, messageBlocks: 4, manifestView: 2, optionChips: 3, answerBox: 5,
    confirmBox: 5, confluenceView: 5, concludeBox: 5, branchBody: 5, branchActions: 6, pinNoteBox: 3, subRow: 3, keyHints: 2 };
  for (const [name, n] of Object.entries(sig)) { A.equal(typeof V[name], "function", `views.js exports ${name}`); A.equal(V[name].length, n, `${name} takes ${n} parameters before its options`); }
  A.equal(V.IND, 18);
  // A theme as the dialog draws with it: config.js withScale's (every text size through t.ts).
  const t0 = (await import(`${dir}/config.js`)).withScale(new Proxy({}, { get: () => "#778899" }), 1);
  globalThis.__ui = { ids: new Map(), md: new Map(), scrolls: [] };
  V.readable(t0, "rv", "# not a heading", { mode: "verbatim" });
  A.equal(UI().md.get("rv"), "\\# not a heading", "readable verbatim escapes");
  V.readable(t0, "rm", "**bold**\nnext");
  A.equal(UI().md.get("rm"), "**bold**  \nnext", "readable markdown keeps its line breaks");
  A.equal(V.TEXT_SCROLLABLE, false, "TEXT_SCROLLABLE false (2.2: the dialog's columns scroll)");
  { const tv = V.readable(t0, "rs", "text")._kids[0];
    A.equal(tv._tv, "rs", "readable draws a TextView"); A.equal(tv._selectable, true, "selectable");
    A.equal(tv._scrollable, undefined, "not scrollable: no scroll area nested in a column"); }
  const mb = V.messageBlocks(t0, "x", T, "The quote is here", { whole: false });
  A.equal(mb.length, 3); A.equal(mb.hitAt, 1); A.equal(UI().md.get("dt-msg-h-x"), "The quote is here, in the middle.");
  A.equal(V.messageBlocks(t0, "y", "nothing", "absent").hitAt, -1);
  // The frame's review fix 7: an alpha is appended only to a colour of exactly # and six hex digits; any other form a
  // theme may give (#rrggbbaa, #rgb, a name) is used as it is, in the tile's tint and the rail's keycap alike.
  A.equal(V.withAlpha("#a1B2c3", "22"), "#a1B2c322"); A.equal(V.withAlpha("#a1b2c3ff", "22"), "#a1b2c3ff"); A.equal(V.withAlpha("#f00", "59"), "#f00");
  A.equal(V.withAlpha("red", "22"), "red"); A.equal(V.withAlpha(undefined, "22"), undefined); A.equal(V.withAlpha("#a1b2c3", "zz"), "#a1b2c3", "an alpha that is not two hex digits: the colour as it is");
  { const { withScale } = await import(`${dir}/config.js`);
    for (const [form, blocked, fg] of [["#rgb", "#e33", "#fff"], ["#rrggbbaa", "#ee3333cc", "#ffffffee"], ["#rrggbb", "#ee3333", "#ffffff"]]) {
      const tt = withScale(new Proxy({}, { get: (_t, k) => (k === "blocked" ? blocked : k === "solid_foreground" ? fg : "#778899") }), 1);
      globalThis.__ui = { ids: new Map(), md: new Map(), scrolls: [] };
      const tile = V.askTile(tt, "tile-x", { icon: null, tone: "blocked" }, "Blocking");
      A.equal(tile._bg, form === "#rrggbb" ? `${blocked}22` : blocked, `the tile's tint, ${form}: ${form === "#rrggbb" ? "its alpha appended" : "the colour as it is"}`);
      V.askRail({ railTo() {}, railScroll: null }, tt, { share: 0, barTip: "0 of 1 answered", name: "This turn's asks", entries: [] },
        { id: "pb", label: "Paste 1", keycap: "⌘↵", onClick() {} });
      const cap = (UI().ids.get("pb")?._kids ?? []).find((k) => k?._border !== undefined);
      A.equal(cap?._border, form === "#rrggbb" ? `${fg}59` : fg, `the rail's keycap line, ${form}: ${form === "#rrggbb" ? "its alpha appended" : "the colour as it is"}`);
    } }

  // ── the dialog (detail.js) ─────────────────────────────────────────────
  const { Detail, caretAfter, lineSpan } = await import(`${dir}/detail.js`);

  // ── the caret when the dialog sets a field's text (2026-12-08, chartr P-0015; Detail.md 15): caretAfter, pure, in UTF-16
  // offsets; the caret stays where it was in the text, moved only by what was inserted or removed before it, and never
  // inside an attachment line the write put in ──
  { const AT1 = await import(`${dir}/attach.js`), P = `${AT1.attachDir()}/20261208-121212-c0ffee.png`, L = AT1.attachLine(P);
    const at = (n) => ({ start: n, end: n }), C = (was, now, n, put = null) => caretAfter(was, now, at(n), put);
    // An attachment appended at the end (attach.js withAttach), the caret at the end: right after its line's line break.
    { const was = "Thursday night.", now = AT1.withAttach(was, P), put = lineSpan(now, L);
      A.deepEqual(put, { start: was.length + 1, end: now.length }, "lineSpan: the attachment line and the line break after it");
      A.deepEqual(C(was, now, was.length, put), at(now.length), "an image appended, the caret at the end: right after its line's line break");
      A.deepEqual(C(was, now, 4, put), at(4), "...the caret in the words: stays (nothing inserted before it)");
      A.deepEqual(C("", AT1.withAttach("", P), 0, lineSpan(AT1.withAttach("", P), L)), at(L.length + 1), "...an empty field: after the line's break");
      A.deepEqual(C("words  \n", AT1.withAttach("words  \n", P), 8), at(AT1.withAttach("words  \n", P).length), "...trailing spaces trimmed before the line: still after its break"); }
    // One put in a path's place in the middle (withAttachAt), the caret just after the pasted path: after the line's break.
    { const path_ = "/Users/x/Shots/mid shot.png", was = `intro\n${path_}\nmore`, f = { raw: path_, text: path_, at: 1, src: path_, ext: "png" };
      const now = AT1.withAttachAt(was, f, P), put = lineSpan(now, L);
      A.equal(now, `intro\n${L}\nmore`, "withAttachAt: the path's line replaced");
      A.deepEqual(C(was, now, `intro\n${path_}`.length), at(`intro\n${L}`.length), "without put: the end of the line (where the path ended)");
      A.deepEqual(C(was, now, `intro\n${path_}`.length, put), at(`intro\n${L}\n`.length), "in a path's place in the middle: right after the attachment line's line break");
      A.deepEqual(C(was, now, `intro\n`.length, put), at(`intro\n`.length), "...a caret at the start of the path's line: stays before the line");
      A.deepEqual(C(was, now, 2, put), at(2), "...one before it: stays");
      A.deepEqual(C(was, now, was.length, put), at(now.length), "...one after it: moved by what changed before it");
      const mid = `see ${path_} here`, f2 = { ...f, raw: mid, at: 0 }, now2 = AT1.withAttachAt(mid, f2, P);
      A.deepEqual(C(mid, now2, `see ${path_}`.length, lineSpan(now2, L)), at(`see\n${L}\n`.length), "a path between words: right after the line's break, before the words after it"); }
    // A pick with text typed, an unpick: the field's text does not change, so neither does the caret.
    A.deepEqual(C("after the backup", "after the backup", 6), at(6), "a pick (the field's text kept): the caret where it was");
    A.deepEqual(caretAfter("after the backup", "after the backup", { start: 2, end: 9 }), { start: 2, end: 9 }, "...a selection too");
    // The cut at the limit (cutDraft): a caret past the cut goes to its end; one before it stays.
    { const long = "y".repeat(4100), cut = "y".repeat(4000);
      A.deepEqual(C(long, cut, 4100), at(4000), "the cut, the caret at the end: the cut's end");
      A.deepEqual(C(long, cut, 4050), at(4000), "...inside the cut text: its end");
      A.deepEqual(C(long, cut, 10), at(10), "...before it: stays");
      const withLine = `${"x".repeat(3990)}\n${L}`, cut2 = AT1.cutDraft(withLine, 4000).text;
      A.deepEqual(C(withLine, cut2, withLine.length), at(cut2.length), "...a cut that took an image's line whole: the end of what is left"); }
    // The stray line break taken back after ⌘Enter: the caret back where it was before the break.
    A.deepEqual(C("abc\n", "abc", 4), at(3), "the stray break at the end taken back: the caret at the end");
    A.deepEqual(C("ab\nc", "abc", 3), at(2), "...one in the middle: where the break was");
    A.deepEqual(C("ab\nc", "abc", 4), at(3), "...the caret after the text: moved back by one");
    // An insertion after the caret does not move it; one before moves it by its length; one at it passes it.
    A.deepEqual(C("abcd", "abXYcd", 1), at(1), "an insertion after the caret: it does not move");
    A.deepEqual(C("abcd", "XYabcd", 1), at(3), "an insertion before the caret: moved by its length");
    A.deepEqual(C("abcd", "abXYcd", 2), at(4), "an insertion at the caret: passed, as typing it would be");
    A.deepEqual(C("ab cd", "ab", 4), at(2), "a removal around the caret: where the removal began");
    // A checklist row rewritten from the head (syncRows) or set back when refused.
    A.deepEqual(C("250", "250 °C", 1), at(1), "a row rewritten, the caret inside: stays");
    A.deepEqual(C("zzzQzzz", "zzzzzz", 4), at(3), "a row set back (a typed character refused): the caret back before it");
    // UTF-16: an emoji before the caret counts two.
    { const was = "😀 see this", now = AT1.withAttach(was, P);
      A.equal(was.length, 11, "the emoji is two UTF-16 code units");
      A.deepEqual(C(was, now, 11, lineSpan(now, L)), at(now.length), "an emoji before the caret, an image appended: after the line's break, in UTF-16 offsets");
      A.deepEqual(C("😀a\nb", "😀ab", 5), at(4), "an emoji before a stray break taken back: one less, in UTF-16");
      A.deepEqual(C("😀ab", "X😀ab", 4), at(5), "an insertion before an emoji and the caret: moved by its length");
      A.deepEqual(C("x😀y", "x😁y", 4), at(4), "an emoji replaced by another (they share a high surrogate): the caret after them stays");
      const c = C("x😀y", "x😁y", 2).start; A.ok(c === 1 || c === 3, `...a change never leaves the caret inside a surrogate pair (${c})`); }
    // Out of range and odd inputs: clamped, never thrown.
    A.deepEqual(C("abc", "ab", 99), at(2), "a caret past the text: the end"); A.deepEqual(C("abc", "abc", -5), at(0), "...before it: the start");
    A.deepEqual(caretAfter("abc", "abcd", {}), at(4), "no range given: the end of the text");
    A.deepEqual(caretAfter("abc", "abc", { start: 3, end: 1 }), { start: 3, end: 3 }, "a range given backwards: never end before start");
    A.equal(lineSpan("abc", L), null, "lineSpan: none when the line is not there");
    A.deepEqual(lineSpan(`a\n${L}`, L), { start: 2, end: 2 + L.length }, "...a line at the very end, with no break after it"); }
  const ids = { A15: by("A15").id, A7: by("A7").id, A9: by("A9").id, A5: by("A5").id, A13: by("A13").id, A14: by("A14").id, Q3: by("Q3").id, Q2: by("Q2").id, Q5: by("Q5").id,
    Q6: by("Q6").id, Q7: by("Q7").id, Q8: by("Q8").id, Q9: by("Q9").id, Q4: by("Q4").id, P1: demo.pinByHandle(SID, "P1").id, P2: P2.id, P3: P3.id, LOST: lost[0].id,
    B3: "br_demo_q3_7c1e", B2: "br_demo_q2_a41b", BR: "br_demo_refused" };
  const kindFor = (id) => (id.startsWith("pn_") ? "pin" : id.startsWith("br_") ? "branch" : demo.item(id)?.direction === "agent_to_human" ? "ask" : "question");
  const reset = (o = {}) => {
    globalThis.__herdr = { props: {}, shared: {}, runs: [], overlays: [], closed: [], writes: [], agents: [], terminals: [], panes: [], focus: null, files: {}, n: 0, ...o };
    globalThis.__ui = { ids: new Map(), md: new Map(), scrolls: [] };
    globalThis.__staged = [];
    globalThis.localStorage = (() => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; })();
  };
  const open = async (id, o = {}) => {
    H().props = { view: "detail", session: SID, kind: o.kind ?? kindFor(id), id, demo: o.demo ?? true, overlay: o.overlay ?? "ov-1", opener: "panel-1", open: o.open ?? null,
      ...(o.archived ? { archived: o.archived } : {}) };
    const cx = mkcx(), d = new Detail({}, cx);
    if (o.width) d.width = o.width;
    await drain(cx, o.upTo ?? 1000);
    return { d, cx };
  };
  const draw = (d, cx) => { globalThis.__ui = { ids: new Map(), md: new Map(), scrolls: [] }; const tree = d.render(cx); return { tree, all: texts(tree).join("\n") }; };

  // Every demo case, one and two columns.
  reset();
  for (const [h, id] of Object.entries(ids)) {
    for (const width of [900, 500]) {
      const { d, cx } = await open(id, { width });
      let r;
      A.doesNotThrow(() => { r = draw(d, cx); }, `${h} renders at ${width} px`);
      A.ok(UI().ids.has("ledgr-detail") && UI().ids.has("dt-head") && UI().ids.has("dt-foot"), `${h}: root, header, footer`);
      // An ask is drawn in the ask's frame (2026-12-08): the rail, one column whatever the width; the rest as before.
      // Since 2026-12-09 (Detail.md 18) its rail is drawn when it lists more than one ask (it starts shut for one), and
      // the rail's toggle is in its header either way.
      const ask = kindFor(id) === "ask", of = ask ? d.railModel(d.viewStore(), d.resolve(d.viewStore())).of : 0;
      A.equal(UI().ids.has("dt-frame") && UI().ids.has("dt-rail-toggle"), ask, `${h}: ${ask ? "the ask's frame, the rail's toggle" : "no frame"}`);
      A.equal(UI().ids.has("dt-rail"), ask && of > 1, `${h}: ${!ask ? "no rail" : of > 1 ? `its rail (${of} asks)` : "a rail of one: shut"}`);
      A.equal(UI().ids.has("dt-msg"), width >= 760 && !ask, `${h}: ${width >= 760 && !ask ? "two columns" : "one column"}`);
      if (width === 900) ids[`${h}:text`] = r.all;
    }
  }
  const has = (h, s) => A.ok(ids[`${h}:text`].includes(s), `${h} shows “${s}”`);
  has("A15", "Choose the cutover night");
  // An ask's body (2026-12-08, chartr P-0006; Detail.md 10): no section label on it, and its reply closed until the
  // quote line's chevron opens it (it was TEXT, WHAT TO DO, OPTIONS, ANSWER, QUOTE, RESULT, QUESTIONS ABOUT IT, the
  // message's title).
  for (const h of ["A15", "A7", "A9", "A5", "A13", "A14"]) {
    const words = ids[`${h}:text`].split("\n");
    for (const label of ["TEXT", "WHAT TO DO", "OPTIONS", "ANSWER", "QUOTE", "RESULT", "QUESTIONS ABOUT IT", "UNCONFIRMED", "ARCHIVED"]) A.ok(!words.includes(label), `${h}: no ${label} label`);
    A.ok(!ids[`${h}:text`].includes("THE MESSAGE"), `${h}: the message not drawn until the quote line opens it`);
  }
  has("A7", "Yes, drop it\\."); has("A9", "Raised again"); has("A5", "re [A5] does transaction pooling break prepared statements?");
  has("Q3", "BRANCHES"); has("Q2", "resolved by its branch"); has("Q5", "Passage not saved for turn 16"); has("Q6", "BOOKMARKED PASSAGE");
  has("Q9", "PINS (2)"); has("Q4", "anchors at end of turn"); has("Q7", "re \\[A5\\]"); has("Q8", "https\\://grafana\\.example\\.com");
  has("P2", "NOTE"); has("P2", "the claim turn 16 overturned"); has("P3", "Restore"); has("P3", "Delete"); has("LOST", "forgotten"); has("LOST", "That message is no longer saved");
  has("B3", "MANIFEST"); has("B3", "CONCLUSION"); has("B3", "THE BRANCH'S LAST MESSAGE · its turn 1"); has("B2", "REJOINED"); has("BR", "Refused");
  A.ok(!ids["A15:text"].includes("Stage /btw"), "no /btw on an ask");
  has("A13", W.unconfirmedWords("needed")); has("A13", "Promote it to answer it"); has("A14", "Not confirmed at turn 18; Reopen brings it back as an open ask.");

  // The marked passage scrolled into view (two columns: the message column's third child).
  reset();
  // An ask's frame (2026-12-08) opens at its body's top, scrolling to nothing, its reply closed under its quote line
  // (chartr P-0006, Detail.md 10.3); the line's chevron opens it: the message with its passage marked, brought into
  // view once per open. A pin, in today's dialog, still scrolls to its passage (the checks A15 made before the frame).
  { const id = ids.A15, { d, cx } = await open(id, { width: 900 }); draw(d, cx);
    const leftIds = () => (UI().ids.get("dt-left")?._kids ?? []).map((k) => k?._id ?? null);
    A.ok(!UI().ids.has(`dt-msg-hw-${id}`) && !UI().ids.has("dt-msg-head") && d.replyOpen === false, "A15: its reply closed by default");
    A.deepEqual([d.msgScroll._to, d.leftScroll._to], [[], []], "the ask's frame: nothing scrolled, its body opens at its top");
    draw(d, cx); A.deepEqual(d.leftScroll._to, [], "...on a second draw too");
    const q = String(d.viewStore().item(id).anchor.quote).replace(/\s+/g, " ").trim(), qline = UI().ids.get(`dt-quote-${id}`);
    A.deepEqual([texts(qline).join(""), qline._tip], [q, q], "the quote line: the quoted sentence on one line, its tooltip the quote whole");
    A.deepEqual(svgsIn(UI().ids.get(`dt-quote-row-${id}`)), ["mods/ledgr/icons/quote.svg", "mods/ledgr/icons/chevron-down.svg"], "...the quote icon, the chevron");
    A.deepEqual([UI().ids.get(`dt-quote-icon-${id}`)._label, UI().ids.get(`dt-quote-icon-${id}`)._tip], [W.BODY_WORDS.quote, W.BODY_WORDS.quote], "the icon's name: the agent's words");
    { const chev = UI().ids.get(`dt-reply-${id}`); A.deepEqual([chev._label, chev._tip, chev._role], ["Show the whole reply", "Show the whole reply", "button"], "the chevron: Show the whole reply"); }
    click(`dt-reply-${id}`, cx); A.equal(d.replyOpen, true); draw(d, cx);
    A.equal(UI().md.get(`dt-msg-h-${id}`)?.includes("Choose the cutover night"), true, "opened: the reply under the line, its passage the marked block");
    const kids = leftIds(), at = kids.indexOf(`dt-msg-hw-${id}`);
    A.equal(kids.indexOf("dt-msg-head"), kids.indexOf(`dt-quote-row-${id}`) + 1, "...right under the quote line: its controls, then the message");
    A.ok(at > kids.indexOf("dt-msg-head") && at < kids.indexOf(`dt-answer-${id}`), "...before the choices and the answer field");
    A.deepEqual(d.leftScroll._to, [at], "the passage brought into view"); draw(d, cx); A.deepEqual(d.leftScroll._to, [at], "...once per open");
    A.deepEqual([UI().ids.get(`dt-reply-${id}`)._label, UI().ids.get(`dt-reply-${id}`)._bg], ["Hide the reply", COLOR("selected")], "the chevron now: Hide the reply, drawn pressed");
    click(`dt-reply-${id}`, cx); draw(d, cx); A.ok(!UI().ids.has(`dt-msg-hw-${id}`) && !UI().ids.has("dt-msg-head"), "a second click closes it");
    click(`dt-reply-${id}`, cx); draw(d, cx); A.deepEqual(d.leftScroll._to, [at, at], "opened again: the passage brought into view again");
    d.step(1, cx); draw(d, cx); A.ok(d.replyOpen === false && !UI().ids.has("dt-msg-head"), "a move to another ask: its reply closed"); }
  let marked = null;
  for (const h of ["P1", "P3", "Q3", "Q2", "Q7", "Q8", "Q9", "Q4"]) { const { d, cx } = await open(ids[h], { width: 900 }); draw(d, cx); if (UI().ids.has(`dt-msg-hw-${ids[h]}`)) { marked = h; break; } }
  A.ok(marked, "a record of today's dialog with a marked passage");
  { const { d, cx } = await open(ids[marked], { width: 900 }); draw(d, cx);
    const at = (UI().ids.get("dt-msg")?._kids ?? []).findIndex((k) => k?._id === `dt-msg-hw-${ids[marked]}`);
    A.ok(at > 0); A.deepEqual(d.msgScroll._to, [at], `${marked}, two columns: the passage block scrolled into view (after the head)`);
    draw(d, cx); A.deepEqual(d.msgScroll._to, [at], "once per message view"); }
  { const { d, cx } = await open(ids[marked], { width: 500 }); draw(d, cx);
    A.equal(d.leftScroll._to.length, 1, "one column: the left column scrolls to it"); A.ok(d.leftScroll._to[0] > 3); }
  { const { d, cx } = await open(ids.B3, { width: 900 }); draw(d, cx);
    A.ok(mdOf(`dt-msg-h-${ids.B3}`)?.includes("ledgr-conclusion"), "a branch: its ledgr-conclusion block is the marked passage"); }

  // A demo ask: an option, Paste answer, Done (the dialog closes), the closed record.
  reset({ files: { [`${APP}/AGENTS.md`]: "x" } });
  { const { d, cx } = await open(ids.A15);
    A.equal(d.inApp, true, "in the app (AGENTS.md read)");
    A.equal(H().shared["ledgr.detail"]?.open?.overlay, "ov-1", "the open record names this dialog"); A.equal(H().shared["ledgr.detail"].open.id, ids.A15);
    draw(d, cx);
    A.ok(d.answer && d.answerFor === ids.A15, "the answer field was made (not in render)");
    click(`dt-card-${ids.A15}-1`, cx);
    // 2026-12-08 (chartr P-0007, Detail.md 13): a card picked is the draft's first line; the field shows the rest (it
    // was the whole draft, the option's label in the field).
    A.equal(d.viewStore().item(ids.A15).draft, "Thursday night"); A.equal(d.answer.value(), "", "the card is the answer's head: the field holds the rest, nothing");
    draw(d, cx); click(`dt-copy1-${ids.A15}`, cx);
    A.ok(String(cx.clip).startsWith("ledgr answers"), "Paste answer (demo): the sheet on the clipboard");
    draw(d, cx); click(`dt-done-${ids.A15}`, cx);
    A.equal(d.viewStore().item(ids.A15).status, "resolved", "Done (demo): its own store"); A.deepEqual(H().closed, ["ov-1"], "Done closes the dialog");
    await d.release();
    const rec = H().shared["ledgr.detail"];
    A.equal(rec.open, null, "its open record cleared"); A.equal(rec.closed.id, ids.A15); A.equal(rec.closed.focus, "list", "a closing act: the list takes the keyboard");
    A.match(rec.closed.flash, /Ask 15 done/); A.equal(rec.closed.overlay, "ov-1"); A.equal(rec.closed.opener, "panel-1"); }

  // Live (not demo): Done writes its act, then closes; Paste answer stages and closes into the pane; Esc.
  const storeText = JSON.stringify(FX.demoData());
  fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), storeText);
  const agentsLive = [{ address: "t21", status: "idle", app: "claude-code", agent: "claude-code" }];
  reset({ files: { [`${APP}/AGENTS.md`]: "x" }, agents: agentsLive, terminals: [{ address: "t21", state: "live" }], panes: [{ terminal: "t21" }], focus: { terminal: "t21", shown: null } });
  { const { d, cx } = await open(ids.A6 ?? by("A6").id, { demo: false });
    A.equal(d.demo, false); A.ok(d.resolve(d.viewStore()), "the record read from store.json");
    draw(d, cx); click(`dt-done-${by("A6").id}`, cx);
    A.deepEqual(H().closed, [], "Done: not closed before its act is written");
    await drain(cx);
    const w = H().writes.find(([p]) => p.includes("/spool/") && p.includes("-act-"));
    A.ok(w, "the act went to the spool"); const ev = JSON.parse(w[1]);
    A.equal(ev.action, "resolve"); A.equal(ev.item, by("A6").id); A.equal(ev.session_id, SID);
    A.deepEqual(H().closed, ["ov-1"], "then the dialog closed");
    await d.release(); A.equal(H().shared["ledgr.detail"].closed.focus, "list"); }
  reset({ files: { [`${APP}/AGENTS.md`]: "x" }, agents: agentsLive, terminals: [{ address: "t21", state: "live" }], panes: [{ terminal: "t21" }], focus: { terminal: "t21", shown: null } });
  { const { d, cx } = await open(ids.A15, { demo: false });
    draw(d, cx);
    d.setDraft(d.viewStore().item(ids.A15), "Thursday night", cx);
    draw(d, cx); click(`dt-copy1-${ids.A15}`, cx);
    await drain(cx);
    A.ok(String(cx.clip ?? "").includes("ledgr answers"), "Paste answer: the sheet staged");
    A.deepEqual(H().closed, ["ov-1"], "the paste decided: the dialog closed");
    await d.release();
    const rec = H().shared["ledgr.detail"].closed;
    A.equal(rec.focus, "pane", "a staging: the pane keeps the keyboard"); A.equal(rec.terminal, "t21");
    A.equal(rec.drafts[ids.A15], "Thursday night", "the draft typed here goes to the panel");
    A.ok(H().writes.some(([p, txt]) => p.includes("-act-") && JSON.parse(txt).action === "draft"), "release wrote the waiting draft"); }
  reset({ files: { [`${APP}/AGENTS.md`]: "x" } });
  { const { d, cx } = await open(ids.Q8, { demo: false });
    const { tree } = draw(d, cx);
    tree._h.on_key_down({ keystroke: "escape" }, cx);
    A.deepEqual(H().closed, ["ov-1"], "Esc closes");
    await d.release(); A.equal(H().shared["ledgr.detail"].closed.focus, "list", "Esc: the list takes the keyboard"); }
  reset({ files: { [`${APP}/AGENTS.md`]: "x" } });
  { const { d, cx } = await open(ids.Q8, { demo: false });
    d.close(); await d.release();
    A.equal(H().shared["ledgr.detail"].closed.focus, null, "a click outside: nothing takes the keyboard"); }
  // A newer dialog's open record survives an older one closing.
  reset({ files: { [`${APP}/AGENTS.md`]: "x" } });
  { const one = await open(ids.A15, { overlay: "ov-1" }), two = await open(ids.A7, { overlay: "ov-2" });
    await one.d.release();
    A.equal(H().shared["ledgr.detail"].open?.overlay, "ov-2", "the newer open record kept"); A.equal(H().shared["ledgr.detail"].closed.overlay, "ov-1");
    A.equal(one.d.isCurrent(), false); A.equal(two.d.isCurrent(), true); }

  // Retarget: a sub-row shows that record in place; the open record follows.
  reset({ files: { [`${APP}/AGENTS.md`]: "x" } });
  { const { d, cx } = await open(ids.Q9);
    draw(d, cx);
    const sub = [...UI().ids.keys()].find((k) => k.startsWith("dt-sub-") && k.includes(ids.P1));
    A.ok(sub, "Q9 lists its pins as sub-rows"); click(sub, cx);
    A.equal(d.target.id, ids.P1); A.equal(d.target.kind, "pin"); A.equal(H().shared["ledgr.detail"].open.id, ids.P1, "the open record follows");
    const { all } = draw(d, cx); A.ok(all.includes("PASSAGE") && all.includes("USED IN"), "the pin's sections");
    A.deepEqual(H().closed, [], "in place: the overlay stays"); }

  // Commands: only for this item; detail:pick; Tab only while the dialog holds the keyboard.
  reset({ files: { [`${APP}/AGENTS.md`]: "x" } });
  { const { d, cx } = await open(ids.A15);
    d.command("pick:A15:0", cx); A.equal(d.viewStore().item(ids.A15).draft, "Tonight, after the deploy", "pick: on this item");
    d.command("pick:A10:0", cx); A.equal(d.viewStore().item(ids.A15).draft, "Tonight, after the deploy", "pick: on another item is the panel's");
    d.command("detail:pick:1", cx); A.equal(d.viewStore().item(ids.A15).draft, "Thursday night"); A.equal(d.answer.value(), "", "detail:pick: the card picked, the field's text kept (none)");
    d.command("detail:pick:1", cx); A.equal(d.viewStore().item(ids.A15).draft, "Thursday night", "detail:pick again: still picked (a command picks, a click toggles)");
    d.command("detail:answer:Thursday, after the backup", cx); A.equal(d.viewStore().item(ids.A15).draft, "Thursday, after the backup");
    A.deepEqual([d.answer.value(), d.answerHead(d.viewStore().item(ids.A15))], ["Thursday, after the backup", ""], "detail:answer: the whole draft, in the field (no card picked)");
    d.command("detail:whole", cx); A.equal(d.whole, true); A.equal(d.replyOpen, true, "detail:whole on an ask: its reply opened under the quote line, whole");
    d.command("detail:whole", cx); A.deepEqual([d.whole, d.replyOpen], [false, true], "...again: around the passage, the reply still open");
    const before = d.answer._focused; d.fieldOn = null; d.command("tab", cx); await drain(cx);
    A.equal(d.answer._focused, before, "Tab: ignored while the dialog does not hold the keyboard");
    d.fieldOn = d.answer; d.command("tab", cx); await drain(cx); A.equal(d.keys._f > 0, true, "Tab from the answer: the dialog itself");
    d.command("pin", cx); A.deepEqual(H().closed, [], "⌘S does nothing here");
    d.command("detail:close", cx); A.deepEqual(H().closed, ["ov-1"], "detail:close"); }

  // ── the answer box: several lines; ⌘Enter pastes the turn's answers (2026-11-11) ──
  const kinds = (n, out = []) => { if (n && typeof n === "object") { out.push(n._kind); for (const k of n._kids ?? []) kinds(k, out); } return out; };
  const pos = () => texts(UI().ids.get("dt-pos")).join("");
  reset({ files: { [`${APP}/AGENTS.md`]: "x" } });
  { const { d, cx } = await open(ids.A15);
    A.equal(d.answer?._textarea, true, "the answer box is a TextareaState");
    // 2026-12-08 (chartr P-0006, Detail.md 10.4): it grows with its text, from one row beside A15's choices to eight
    // (it was eight fixed rows with no auto-grow, fitted to the column); "Add to your answer" its placeholder.
    A.deepEqual([d.answer._grow, d.answer._opts.rows], [[1, 8], 1], "auto-grow from one row (a choice beside it) to eight");
    A.equal(d.answer._opts.placeholder, "Add to your answer", "its placeholder (no key hints in it)");
    draw(d, cx);
    const box = UI().ids.get(`dt-answer-${ids.A15}`);
    A.ok(kinds(box).includes("textarea") && !kinds(box).includes("input"), "drawn as a Textarea, not an Input");
    A.ok(!texts(box).join(" ").includes("⌘Enter") && UI().ids.get(`dt-answer-icon-${ids.A15}`)._tip.includes("⌘Enter pastes every answer waiting, whatever its turn (Enter starts a new line)"),
      "no hint drawn: ⌘Enter and Enter in the field icon's tooltip (every answer waiting since 2026-12-10, no turn named)");
    // The ask's frame (2026-12-08) has no key strip: ⌘Enter is the primary button's keycap and tooltip.
    A.ok(!texts(UI().ids.get("dt-foot")).join("|").includes("⌘Enter"), "no key hints in the ask's footer");
    { const pb = UI().ids.get(`dt-sheet-${ids.A15}`); A.ok(texts(pb).includes(W.PRIMARY_KEYCAP) && /\(⌘Enter\)$/.test(pb._tip ?? ""), "⌘Enter: the primary button's keycap and the end of its tooltip"); }
    d.answer.set_value("Thursday night.\n\nAfter the backup finishes."); d.answer._on.change({}, cx);
    A.equal(d.viewStore().item(ids.A15).draft, "Thursday night.\n\nAfter the backup finishes.", "the draft keeps its line breaks");
    // A suggestion of turn 17 (2026-12-07: the demo's A13 and A14 are a candidate and a lapsed one now, so A12 is
    // put below the threshold here); a candidate's draft, should one reach the store, is never in the sheet.
    d.viewStore().item(by("A12").id).level = "optional";
    d.typeDraft(by("A12").id, "Fine, add it\nafter the cutover", cx);
    d.typeDraft(ids.A13, "not an answer: a candidate", cx);
    cx.clip = null; d.answer._on.submit({}, cx); A.equal(cx.clip, null, "Enter in the box (a submit without ⌘): a new line, nothing pasted");
    d.fieldOn = null; d.command("btw", cx); A.equal(cx.clip, null, "⌘Enter while the dialog does not hold the keyboard (a capture box on top): not the dialog's");
    d.fieldOn = d.answer;
    let n = 0; const orig = d.copyAnswers.bind(d); d.copyAnswers = (...a) => { n++; return orig(...a); };
    d.command("btw", cx); d.answer._on.submit({ secondary: true }, cx);
    A.equal(n, 1, "⌘Enter: one paste for its two signals (the mod:ledgr command and the box's own submit)");
    const sheet = String(cx.clip);
    A.ok(sheet.startsWith("ledgr answers"), "the turn's sheet (demo: on the clipboard)");
    A.ok(sheet.includes("\nA15: Thursday night.\n  After the backup finishes.\n"), "the second paragraph goes on indented, the blank line left out");
    A.ok(sheet.includes("\nA5: Transaction pooling"), "with the turn's other answers");
    A.ok(sheet.includes("\nA12: Fine, add it\n  after the cutover"), "a suggestion's answer too (below the threshold, still open)");
    A.ok(!sheet.includes("\nA13:"), "a candidate's is not (it is not open: Promote it to answer it)");
    d.sheetAt = 0; d.answer._on.submit({ secondary: true }, cx); A.equal(n, 2, "the box's own ⌘Enter alone pastes too");
    A.deepEqual(H().closed, [], "the demo stays open"); }
  { const { d, cx } = await open(ids.Q8);
    d.keys.is_focused = () => true; cx.clip = null; d.command("btw", cx);
    A.equal(cx.clip, null, "⌘Enter on a question: nothing pasted"); A.match(d.flash, /not an ask/); }
  // Live: ⌘Enter stages the sheet with both lines, the dialog closes once the paste is decided, and the
  // draft goes to the panel with its line break.
  fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), storeText);
  reset({ files: { [`${APP}/AGENTS.md`]: "x" }, agents: agentsLive, terminals: [{ address: "t21", state: "live" }], panes: [{ terminal: "t21" }], focus: { terminal: "t21", shown: null } });
  { const { d, cx } = await open(ids.A15, { demo: false });
    d.answer.set_value("line one\nline two"); d.answer._on.change({}, cx);
    d.fieldOn = d.answer; d.command("btw", cx); await drain(cx);
    A.ok(String(cx.clip ?? "").includes("A15: line one\n  line two"), "live: the sheet staged, both lines");
    A.deepEqual(H().closed, ["ov-1"], "the paste decided: the dialog closed");
    await d.release(); A.equal(H().shared["ledgr.detail"].closed.drafts[ids.A15], "line one\nline two", "the draft reaches the panel with its line break"); }
  // Live, answers of two turns (2026-12-10, Detail.md 19): ⌘Enter on turn 17's A15 stages every answer waiting, turn
  // 12's A3 with turn 17's, as one sheet through the one door (Reader.stage); the trunk's landing parser
  // (bin/lib/ledgr_landing.py detect_all) reads one message carrying each handle once, and the store (store.js
  // on_answers_landed) marks each answered once, from one answers_landed event.
  { const live = JSON.parse(storeText), a3 = Object.values(live.items).find((x) => x.handle === "A3" && x.anchor?.sessionId === SID);
    a3.draft = "svc-staging-reader";
    fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), JSON.stringify(live));
    reset({ files: { [`${APP}/AGENTS.md`]: "x" }, agents: agentsLive, terminals: [{ address: "t21", state: "live" }], panes: [{ terminal: "t21" }], focus: { terminal: "t21", shown: null } });
    const { d, cx } = await open(ids.A15, { demo: false });
    d.answer.set_value("Thursday, after the load test"); d.answer._on.change({}, cx);
    d.fieldOn = d.answer; d.command("btw", cx); await drain(cx);
    const sheet = String(cx.clip ?? ""), lines = sheet.split("\n");
    A.deepEqual(lines.slice(0, 2), [`ledgr answers ${SID}`, "Answers to your asks from turns 12 and 17:"], "live, two turns: one sheet (one marker), its line naming both turns");
    A.deepEqual(lines.filter((l) => /^A\d+: /.test(l)), ["A3: svc-staging-reader", "A5: Transaction pooling, as you recommended.", "A15: Thursday, after the load test"],
      "...turn 12's answer and turn 17's, each once, in the order asked");
    A.deepEqual(H().closed, ["ov-1"], "...staged through the one door: the paste decided, the dialog closed");
    const py = spawnSync("python3", ["-I", "-B", "-c",
      "import sys, json\nsys.path.insert(0, sys.argv[1])\nimport ledgr_landing\nprint(json.dumps(ledgr_landing.detect_all(sys.stdin.read())))",
      path.join(MOD, "bin/lib")], { input: `My answers to A3, A5, A15:\n${sheet}`, encoding: "utf8" });
    A.equal(py.status, 0, `ledgr_landing.py ran (${String(py.stderr).trim().slice(0, 200)})`);
    const got = JSON.parse(py.stdout || "[]");
    A.equal(got.length, 1, "the landing parser: one message, under the lead-in the person types");
    A.deepEqual([got[0]?.kind, got[0]?.for_session, got[0]?.handles], ["answers", SID, ["A3", "A5", "A15"]], "...an answer sheet for this session, each handle once, both turns'");
    A.deepEqual(got[0]?.answers, { A3: "svc-staging-reader", A5: "Transaction pooling, as you recommended.", A15: "Thursday, after the load test" }, "...each answer whole");
    const landed = new Store(JSON.parse(JSON.stringify(live)));
    landed.apply({ v: 1, id: "land-two-turns", type: "answers_landed", at: Date.now(), terminal: "t21", session_id: SID, turn: 19, for_session: SID, handles: got[0].handles, answers: got[0].answers });
    for (const [h, want, turn] of [["A3", "svc-staging-reader", 12], ["A5", "Transaction pooling, as you recommended.", 17], ["A15", "Thursday, after the load test", 17]]) {
      const x = landed.byHandle(SID, h);
      A.deepEqual([x.status, x.answer, x.answeredTurn, x.answeredBy, x.anchor.turn], ["answered", want, 19, "sheet", turn], `${h} (turn ${turn}): landed once, answered at turn 19`);
    }
    A.equal(landed.itemsOf(SID).filter((x) => x.answeredTurn === 19).length, 3, "...and nothing else marked");
    await d.release();
    fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), storeText); }

  // ── an ask's body (2026-12-08, chartr P-0006; Detail.md 10): no section label; the explanation (the summary whole),
  // the quote line, the body bodyOf names (a choice's chips, a checklist's lines), the answer field ("Add to your
  // answer", growing with its text), then what became of it; the text is the frame's title. Before it (2026-11-23):
  // TEXT, WHAT TO DO, OPTIONS, ANSWER, RESULT, QUOTE and the foot, the box fitted to the column, the message under all.
  const ids_ = (n) => (n?._kids ?? []).map((k) => k?._id ?? null);
  const holds = (n, id) => Boolean(n) && typeof n === "object" && (n._id === id || (n._kids ?? []).some((k) => holds(k, id)));
  // A checklist's rows as drawn (since 2026-12-09, Detail.md 17: each a part of the body, no box element around them),
  // and whether any of them holds a textarea (takes typing).
  const rowsOf = (id) => { const out = []; for (let i = 0; UI().ids.has(`dt-check-${id}-${i}`); i++) out.push(UI().ids.get(`dt-check-${id}-${i}`)); return out; };
  const rowsTyped = (id) => rowsOf(id).some((r) => kinds(r).includes("textarea"));
  const LABELS = ["TEXT", "WHAT TO DO", "OPTIONS", "ANSWER", "QUOTE", "RESULT", "QUESTIONS ABOUT IT", "UNCONFIRMED", "ARCHIVED", "Answer…"];
  const noLabel = (id, what) => { const w = texts(UI().ids.get(id)); A.deepEqual(LABELS.filter((l) => w.includes(l)), [], `${what}: no section label on the body`); };
  const SUM = "Pick the night. **Thursday** is safer.\n\n- Read docs/cutover.md first\n- Reply with one option";
  reset({ files: { [`${APP}/AGENTS.md`]: "x" } });
  { const { d, cx } = await open(ids.A15, { width: 900 });
    const id = ids.A15, it = d.viewStore().item(id);
    it.summary = SUM;
    draw(d, cx);
    const col = ids_(UI().ids.get("dt-left"));
    A.deepEqual(col.slice(0, 4), [`dt-summary-${id}-box`, `dt-quote-row-${id}`, `dt-choice-${id}`, `dt-answer-${id}`],
      "the body: the explanation, the quote line, the choices, the answer field");
    A.ok(!col.includes("dt-msg-head") && !col.includes(`foot-${id}`), "...no message under them (its quote line opens it) and no foot line (the tile's tooltip says it)");
    noLabel("dt-left", "a choice (A15)");
    A.ok(!UI().ids.has(`dt-sec-text-${id}`) && UI().ids.has(`dt-title-${id}`) && holds(UI().ids.get("dt-head"), `dt-text-${id}-box`),
      "the text is the header's title, its TextView id kept");
    A.ok(UI().md.get(`dt-text-${id}`)?.includes("Choose the cutover night"), "...as markdown");
    A.equal(UI().ids.get("dt-left")._h.on_size_change, undefined, "nothing in the body is measured (the field sizes itself by its text)");
    // The explanation: the summary whole, markdown, linkified as the text is, selectable, muted; no label, no Copy chip.
    const md = UI().md.get(`dt-summary-${id}`);
    A.ok(md.includes("**Thursday**") && md.includes("](https://ledgr.invalid/path/"), "the explanation: the summary as markdown, its path linkified as the text's are");
    const tv = UI().ids.get(`dt-summary-${id}-box`)?._kids?.[0];
    A.equal(tv?._selectable, true, "selectable"); A.ok(tv?._h?.on_link_click, "its links take clicks (openLink)");
    A.equal(UI().ids.get(`dt-summary-${id}-box`)._color, COLOR("muted"), "muted");
    A.ok(!UI().ids.has(`dt-cp-todo-${id}`) && !UI().ids.has(`dt-sec-todo-${id}`), "no WHAT TO DO section, no Copy beside it");
    // The choice body (body-choice.js; since 2026-12-08, chartr P-0007, the cards): a row of two cards, no label.
    A.deepEqual(ids_(UI().ids.get(`dt-choice-${id}`)), [`dt-cards-${id}-0`], "the choice body: its cards, one row of two");
    A.deepEqual(ids_(UI().ids.get(`dt-cards-${id}-0`)), [`dt-card-${id}-0`, `dt-card-${id}-1`], "...a card per option");
    // A checklist (Asks.md 17): its lines numbered in the checklist body, never in the explanation (summaryOf, not todoOf);
    // its options still there after them (body-checklist.js keeps what the dialog offered).
    it.checklist = ["Which night works", "Who signs it off"];
    draw(d, cx);
    A.ok(!/\n1\. /.test(UI().md.get(`dt-summary-${id}`)), "the explanation: the summary alone, no numbered lines");
    // Since 2026-12-09 (Detail.md 17) each row is a part of the body itself (no box element holds them), so the body can
    // bring the one whose field has the keyboard into view.
    A.deepEqual(ids_(UI().ids.get("dt-left")).slice(0, 6), [`dt-summary-${id}-box`, `dt-quote-row-${id}`, `dt-check-${id}-0`, `dt-check-${id}-1`, `dt-opts-${id}`, `dt-answer-${id}`],
      "a checklist: its lines (a row per line, each a part of the body), then the choices, then the field");
    A.ok(!UI().ids.has(`dt-checklist-${id}`), "...no box element around the rows");
    // Since 2026-12-08 (chartr P-0008, Detail.md 14) a row is a mark, the line and a field, with no number on the surface.
    A.deepEqual([0, 1].map((i) => UI().md.get(`dt-check-text-${id}-${i}`)), ["Which night works", "Who signs it off"], "each line whole");
    A.ok(![0, 1].some((i) => texts(UI().ids.get(`dt-check-${id}-${i}`)).some((w) => /^\d+\.$/.test(w))), "...no number drawn");
    noLabel("dt-left", "a checklist");
    A.deepEqual(d.answer._grow, [1, 8], "beside a checklist the field starts at one row");
    delete it.checklist;
    draw(d, cx);
    // The Copy actions are in the reply, under the quote line: the quote, the explanation, the reply.
    click(`dt-reply-${id}`, cx); draw(d, cx);
    A.deepEqual(["dt-cp-quote", "dt-cp-summary", "dt-cp-msg"].map((k) => texts(UI().ids.get(`${k}-${id}`)).join("")), ["Copy the quote", "Copy the explanation", "Copy the reply"], "the reply's Copy actions");
    click(`dt-cp-summary-${id}`, cx); A.equal(cx.clip, SUM, "Copy the explanation: the summary as stored"); A.equal(d.flash, W.copiedWords("The explanation", SUM.length));
    click(`dt-reply-${id}`, cx); draw(d, cx);
    // The answer field: the note icon, the textarea, the attach control and Paste answer in one frame; no height of its
    // own (the textarea grows by its rows); nothing under it until an image is attached.
    const frame0 = UI().ids.get(`dt-answer-frame-${id}`);
    A.ok(holds(frame0, `dt-answer-icon-${id}`) && holds(frame0, `dt-att-paste-${id}`) && holds(frame0, `dt-copy1-${id}`) && kinds(frame0).includes("textarea"),
      "the field: its icon, the textarea, the attach control, Paste answer");
    A.equal(frame0._hpx, undefined, "the frame has no fixed height"); A.equal(frame0._kids.find((k) => k?._kind === "textarea")?._hpx, undefined, "...nor the textarea");
    A.equal(frame0._bg, COLOR("raised"), "the frame raised");
    A.deepEqual(svgsIn(frame0), ["mods/ledgr/icons/note.svg", "mods/ledgr/icons/attach.svg", "mods/ledgr/icons/paste.svg"], "its icons: note, attach, paste");
    { const ic = UI().ids.get(`dt-answer-icon-${id}`); A.deepEqual([ic._label, ic._tip], ["Add to your answer", W.fieldTip(true)], "the note icon: its name, the old hint as its tooltip"); }
    { const at = UI().ids.get(`dt-att-paste-${id}`); A.deepEqual([at._label, at._tip, at._role], ["Attach an image", W.attachTip(false), "button"], "the attach control: an icon, Attach an image"); }
    A.ok(!UI().ids.has(`dt-answer-row-${id}`) && !UI().ids.has(`dt-att-row-${id}`), "no hint row, no attachments row");
    A.deepEqual(ids_(UI().ids.get(`dt-answer-${id}`)), [`dt-answer-frame-${id}`], "the field alone");
    // Paste answer: an icon, off until there is an answer, then this ask's answer alone.
    { const p0 = UI().ids.get(`dt-copy1-${id}`); A.deepEqual([p0._label, p0._tip, p0._h.on_click], ["Paste answer", W.NOTHING_TO_PASTE, undefined], "Paste answer: off with no answer"); }
    // A click on the frame puts the keyboard in the textarea, unless it has it.
    d.fieldOn = null; let f0 = d.answer._focused; frame0._h.on_click({}, cx); A.equal(d.answer._focused, f0 + 1, "a click on the frame: the textarea focused");
    d.fieldOn = d.answer; f0 = d.answer._focused; frame0._h.on_click({}, cx); A.equal(d.answer._focused, f0, "...not again when it has the keyboard (its caret kept)");
    // A step along the rail: the next ask's field, with its own rows; back, A15's.
    A.equal(d.step(1, cx), true); const id2 = d.target.id, it2 = d.viewStore().item(id2); A.notEqual(id2, id);
    A.deepEqual(d.answer._grow, [D.fieldRows(it2).min, 8], `the next ask's field: its own rows (${D.bodyOf(it2)})`);
    A.equal(d.step(-1, cx), true); A.equal(d.target.id, id); A.deepEqual(d.answer._grow, [1, 8], "back: A15's"); }
  // Opened "whole" (the panel's whole:<handle>, Detail.md 2.8): an ask's reply open, the message whole.
  { const { d, cx } = await open(ids.A15, { width: 900, open: "whole" }); draw(d, cx);
    A.deepEqual([d.replyOpen, d.whole], [true, true], "open: whole: the reply opened, whole");
    A.ok(UI().ids.has("dt-msg-head") && UI().ids.get(`dt-whole-${ids.A15}`)._border === COLOR("accent"), "...its controls drawn, whole the chosen one"); }
  // Narrow or wide, the same body: no width makes two columns; nothing scrolled.
  { const { d, cx } = await open(ids.A15, { width: 500 });
    draw(d, cx);
    const root = () => draw(d, cx).tree;
    root()._h.on_size_change({ width: 900, height: 800 }, cx); A.equal(d.width, 900);
    draw(d, cx); A.ok(!UI().ids.has("dt-msg"), "no message column");
    const kids = ids_(UI().ids.get("dt-left"));
    A.deepEqual(kids.slice(0, 4), [`dt-summary-${ids.A15}-box`, `dt-quote-row-${ids.A15}`, `dt-choice-${ids.A15}`, `dt-answer-${ids.A15}`], "the ask's parts, as at 500 px");
    A.equal(d.leftScroll._to.length, 0, "...nothing scrolled"); }
  // A free ask (A6, a do): no body of its own, the field is the whole answer and starts at three rows.
  { const { d, cx } = await open(by("A6").id, { width: 900 });
    const id = by("A6").id; delete d.viewStore().item(id).summary;
    draw(d, cx);
    A.deepEqual(ids_(UI().ids.get("dt-left")).slice(0, 2), [`dt-quote-row-${id}`, `dt-answer-${id}`], "no summary: no explanation; a free ask: the quote line, then the field");
    A.deepEqual([D.bodyOf(d.viewStore().item(id)), d.answer._grow, d.answer._opts.rows], ["free", [3, 8], 3], "three rows to eight");
    noLabel("dt-left", "a free ask (A6)");
    A.ok(!texts(UI().ids.get("dt-left")).includes("WHAT TO DO"), "no WHAT TO DO"); }
  // A closed ask shows its explanation and its choices; no answer field; its result under them, no label.
  { const { d, cx } = await open(ids.A15, { width: 900 });
    const id = ids.A15, it = d.viewStore().item(id);
    it.summary = SUM; it.status = "resolved"; it.resolvedBy = "agent";
    draw(d, cx);
    const kids = ids_(UI().ids.get("dt-left"));
    A.ok(!UI().ids.has(`dt-answer-${id}`), "closed: no answer field");
    A.deepEqual(kids.slice(0, 4), [`dt-summary-${id}-box`, `dt-quote-row-${id}`, `dt-choice-${id}`, `dt-sec-res-${id}`], "the explanation, the quote line, the choices, then its result");
    { const w = texts(UI().ids.get(`dt-sec-res-${id}`)); A.ok(w.length > 0 && !w.includes("RESULT"), `the result's words, no RESULT label (${w.join(" ")})`); }
    noLabel("dt-left", "a closed ask"); }
  // A question keeps its order (TEXT, QUOTE, ABOUT…) and its labels, and never shows a summary.
  { const { d, cx } = await open(ids.Q6, { width: 900 });
    d.viewStore().item(ids.Q6).summary = "not for a question";
    const { all } = draw(d, cx);
    const kids = ids_(UI().ids.get("dt-left"));
    A.deepEqual(kids.slice(0, 2), [`dt-sec-quote-${ids.Q6}`, `dt-sec-about-${ids.Q6}`], "a question (a bookmark: no text): its quote, then ABOUT, as before");
    A.ok(all.includes("BOOKMARKED PASSAGE") && all.includes("ABOUT") && !all.includes("not for a question"), "its labels as before; no summary"); }

  // ── a confirm that names no options (2026-12-08, listing.js choicesOf; Asks-UX.md 5.3): Yes and No as its cards
  // (chartr P-0007, Detail.md 13; they were option chips), a pick making the word the head of the answer as an
  // option's does; a candidate's shown, never picked ──
  reset({ files: { [`${APP}/AGENTS.md`]: "x" } });
  { const id = ids.A9, { d, cx } = await open(id, { width: 900 }), it = () => d.viewStore().item(id);
    A.equal(it().kind, "confirm"); A.equal((it().options ?? []).length, 0, "A9: a confirm that names no options");
    draw(d, cx);
    A.equal(D.bodyOf(it()), "choice", "A9: a choice (Yes and No)");
    A.deepEqual(ids_(UI().ids.get(`dt-choice-${id}`)), [`dt-cards-${id}-0`], "the choice body: its cards in one row, no OPTIONS label (2026-12-08, Detail.md 10)");
    A.ok(!texts(UI().ids.get(`dt-choice-${id}`)).includes("OPTIONS"), "...no title");
    const cards = ids_(UI().ids.get(`dt-cards-${id}-0`));
    A.deepEqual(cards, [`dt-card-${id}-0`, `dt-card-${id}-1`], "two cards");
    A.deepEqual(cards.map((k) => texts(UI().ids.get(k)).join("")), W.YES_NO, "Yes and No (words.js), no star, no second line");
    A.deepEqual(cards.map((k) => typeof UI().ids.get(k)._h.on_click), ["function", "function"], "both take a click");
    A.deepEqual(cards.map((k) => UI().ids.get(k)._role), ["button", "button"], "...each a button");
    click(`dt-card-${id}-1`, cx);
    A.equal(it().draft, "No", "a click: the word is the draft"); A.equal(d.answer.value(), "", "...its head: the field holds the rest, nothing");
    draw(d, cx); A.deepEqual(cards.map((k) => UI().ids.get(k)._border), [COLOR("border"), COLOR("accent")], "the picked card outlined in accent");
    A.ok(UI().ids.has(`dt-card-${id}-1-tick`) && !UI().ids.has(`dt-card-${id}-0-tick`), "...with its tick");
    click(`dt-card-${id}-0`, cx); A.equal(it().draft, "Yes", "the other card: Yes"); A.equal(d.answer.value(), "");
    draw(d, cx); click(`dt-card-${id}-0`, cx); A.equal(it().draft, "", "a click on the picked card: unpicked, no answer"); A.equal(d.answer.value(), "");
    d.command("detail:pick:1", cx); A.equal(it().draft, "No", "detail:pick:1: No"); A.equal(d.answer.value(), "");
    d.command("pick:A9:0", cx); A.equal(it().draft, "Yes", "pick:A9:0 (this dialog open on it): Yes");
    d.flash = ""; d.command("detail:pick:2", cx); A.equal(d.flash, "No such option here.", "no third choice"); A.equal(it().draft, "Yes", "...the draft kept");
    d.flash = ""; d.command("pick:A9:2", cx); A.equal(d.flash, "A9 has no option 2."); A.equal(it().draft, "Yes");
    draw(d, cx); A.ok(UI().ids.has(`dt-copy1-${id}`) && typeof UI().ids.get(`dt-copy1-${id}`)._h.on_click === "function", "Paste answer enabled by the pick"); }
  // A confirm that names its own options: those, not Yes and No (any kind with options draws them now).
  { const id = ids.A9, { d, cx } = await open(id, { width: 900 }), it = () => d.viewStore().item(id);
    Object.assign(it(), { options: ["Bake it at 200 °C", "Keep 180 °C"], recommended: "Keep 180 °C" }); draw(d, cx);
    const cards = ids_(UI().ids.get(`dt-cards-${id}-0`));
    A.deepEqual(cards.map((k) => texts(UI().ids.get(k)).join("")), ["Bake it at 200 °C", "Keep 180 °C"], "its own options, as cards (the label alone: no \"(rec.)\")");
    A.deepEqual([UI().ids.has(`dt-card-${id}-0-star`), UI().ids.get(`dt-card-${id}-1-star`)?._tip], [false, "Recommended by the agent"], "the recommended one's star, its tooltip");
    click(`dt-card-${id}-1`, cx); A.equal(it().draft, "Keep 180 °C", "a click: that option");
    d.command("detail:pick:0", cx); A.equal(it().draft, "Bake it at 200 °C");
    Object.assign(it(), { kind: "provide", options: ["The rye loaf", "The sourdough"], recommended: null }); draw(d, cx);
    A.ok(UI().ids.has(`dt-choice-${id}`) && UI().ids.has(`dt-card-${id}-0`), "a provide with options: its choices too");
    Object.assign(it(), { kind: "decide", options: [] }); draw(d, cx);
    A.ok(!UI().ids.has(`dt-choice-${id}`) && !UI().ids.has(`dt-card-${id}-0`), "a decide with none: no choices (a free ask)"); }
  // A candidate confirm (A13, no options): Yes and No shown, never picked.
  { const id = ids.A13, { d, cx } = await open(id, { width: 900 }), it = () => d.viewStore().item(id);
    A.equal(it().kind, "confirm"); A.equal((it().options ?? []).length, 0);
    draw(d, cx);
    const cards = ids_(UI().ids.get(`dt-cards-${id}-0`));
    A.deepEqual(cards.map((k) => texts(UI().ids.get(k)).join("")), W.YES_NO, "a candidate confirm: Yes and No shown");
    A.ok(cards.every((k) => UI().ids.get(k)._h.on_click === undefined && UI().ids.get(k)._role === undefined), "...taking no click, no button");
    d.command("detail:pick:0", cx); A.equal(it().draft, undefined, "detail:pick: no draft"); A.equal(d.flash, W.unconfirmedNoAnswerWords(it()), "...said");
    d.flash = ""; A.equal(d.pickChoice(it(), "Yes", cx), false, "pickChoice refuses it too"); A.equal(it().draft, undefined); A.equal(d.flash, W.unconfirmedNoAnswerWords(it())); }

  // ── the draft's head and the field (2026-12-08, chartr P-0007; Detail.md 13): a picked card is the draft's first
  // line and the field shows and edits the rest; the whole draft is what the store, the sheet, the cut and the images
  // see. Nothing typed is lost or doubled, whichever of the two changes first ──
  reset({ files: { [`${APP}/AGENTS.md`]: "x" } });
  { const id = ids.A15, { d, cx } = await open(id, { width: 900 }), it = () => d.viewStore().item(id);
    const [TONIGHT, THURSDAY] = it().options;
    A.deepEqual([TONIGHT, THURSDAY], ["Tonight, after the deploy", "Thursday night"], "A15's two options");
    const type = (v) => { d.answer.set_value(v); d.answer._on.change({}, cx); };
    const pick = (i) => { draw(d, cx); click(`dt-card-${id}-${i}`, cx); };
    const state = () => [it().draft, d.answer.value(), d.answerHead(it())];
    const ticks = () => { draw(d, cx); return [0, 1].map((i) => UI().ids.has(`dt-card-${id}-${i}-tick`)); };
    d.setDraft(it(), "", cx);
    // Type, then pick: the words kept after the card's line.
    type("after the backup finishes");
    A.deepEqual(state(), ["after the backup finishes", "after the backup finishes", ""], "typed: the draft is the field's text");
    pick(1); A.deepEqual(state(), [`${THURSDAY}\nafter the backup finishes`, "after the backup finishes", THURSDAY], "then a card: its label first, the words kept after it, the field as typed");
    A.deepEqual(ticks(), [false, true], "...that card drawn picked");
    // Another card: the head changes, the words stay.
    pick(0); A.deepEqual(state(), [`${TONIGHT}\nafter the backup finishes`, "after the backup finishes", TONIGHT], "another card: its label in place of the first");
    // Unpick: a click on the picked card; the words alone.
    pick(0); A.deepEqual(state(), ["after the backup finishes", "after the backup finishes", ""], "a click on the picked card: unpicked, the words alone");
    A.deepEqual(ticks(), [false, false], "...no card picked");
    // Pick, then type: each change joins the field's text to the head.
    d.setDraft(it(), "", cx); pick(1);
    A.deepEqual(state(), [THURSDAY, "", THURSDAY], "a card on an empty answer: the label alone, the field empty");
    type("a"); A.deepEqual(state(), [`${THURSDAY}\na`, "a", THURSDAY], "then typed: on the next line");
    type("ab"); A.equal(it().draft, `${THURSDAY}\nab`, "...and on");
    type(""); A.deepEqual(state(), [THURSDAY, "", THURSDAY], "the field emptied: the label alone again");
    type("\n"); A.deepEqual(state(), [`${THURSDAY}\n\n`, "\n", THURSDAY], "an Enter in the field: kept, the head kept");
    type("");
    // A label typed by hand stays where it was typed: no card picked, and more typed after it is not doubled.
    d.setDraft(it(), "", cx); type(THURSDAY);
    A.deepEqual(state(), [THURSDAY, THURSDAY, ""], "a label typed in the field: the field's, no card picked");
    A.deepEqual(ticks(), [false, false], "...drawn so");
    type(`${THURSDAY}!`); A.deepEqual(state(), [`${THURSDAY}!`, `${THURSDAY}!`, ""], "...typing on: one copy of it, never two");
    // Commands: detail:pick picks (and keeps the field's text); detail:answer writes the whole draft.
    d.command("detail:pick:1", cx); A.deepEqual(state(), [`${THURSDAY}\n${THURSDAY}!`, `${THURSDAY}!`, THURSDAY], "detail:pick: the card picked, the typed words kept after it");
    d.command("detail:answer:Tonight, after the deploy\nand tell ops", cx);
    A.deepEqual(state(), [`${TONIGHT}\nand tell ops`, "and tell ops", TONIGHT], "detail:answer: the whole draft, its first line read as the card (the field had a head)");
    d.setDraft(it(), "", cx); A.deepEqual(state(), ["", "", ""], "setDraft \"\": nothing picked, the field empty");
    // The sheet carries the whole draft: the label, then the words indented under it.
    pick(1); type("after the backup");
    d.fieldOn = d.answer; d.sheetAt = 0; cx.clip = null; d.command("btw", cx);
    A.ok(String(cx.clip).includes(`\nA15: ${THURSDAY}\n  after the backup\n`), "⌘Enter: the sheet carries the card's label, then the words");
    // ⌘Enter's stray line break with a card picked: looked for in the field, the draft put back with its head.
    type("abc"); d.sheetAt = 0; type("abc\n"); A.equal(it().draft, `${THURSDAY}\nabc\n`, "the keypress's line break reached the draft");
    cx.clip = null; d.command("btw", cx);
    A.deepEqual(state(), [`${THURSDAY}\nabc`, "abc", THURSDAY], "unbreak: the break taken out of the field, the head kept");
    A.ok(String(cx.clip).includes(`\nA15: ${THURSDAY}\n  abc\n`), "...the sheet whole");
    type("abc\n"); A.deepEqual(state(), [`${THURSDAY}\nabc`, "abc", THURSDAY], "a break arriving just after the paste: set back, the head kept");
    d.sheetAt = 0;
    // The length limit: the whole draft is cut at LIMITS.answer, the head kept; a pick that would pass it is refused.
    d.setDraft(it(), "", cx); pick(1); type("y".repeat(4100));
    A.equal(it().draft.length, 4000, "typed past the limit: the draft cut at 4,000"); A.ok(it().draft.startsWith(`${THURSDAY}\nyyy`), "...its card's line kept");
    A.deepEqual([d.answer.value().length, d.answerHead(it())], [4000 - THURSDAY.length - 1, THURSDAY], "...the field holds the rest, cut"); A.equal(d.flash, "Answer cut at 4,000 characters.");
    const full = it().draft; d.flash = "";
    pick(0); A.equal(it().draft, full, "a longer card at the limit: refused, nothing changed"); A.equal(d.flash, W.pickNoRoom(TONIGHT, "4,000"), "...said");
    A.equal(d.answerHead(it()), THURSDAY, "...the card picked before still picked");
    pick(1); A.deepEqual([it().draft.length, d.answerHead(it())], [4000 - THURSDAY.length - 1, ""], "unpicked at the limit: the field's text alone");
    pick(1); A.equal(it().draft, full, "picked again: it fits, the draft as before");
    // An image with a card picked: its line is the field's (the rest), the head kept; Remove takes it out again.
    { const AT0 = await import(`${dir}/attach.js`), P0 = `${AT0.attachDir()}/20261208-101010-abc123.png`, L0 = `attached image (read this file): ${P0}`;
      d.setDraft(it(), "", cx); pick(1); type("see the chart");
      d.attachWritten(id, P0, cx);
      A.deepEqual(state(), [`${THURSDAY}\nsee the chart\n${L0}\n`, `see the chart\n${L0}\n`, THURSDAY], "an image attached with a card picked: its line after the words, in the field");
      draw(d, cx); A.ok(UI().ids.has(`dt-att-${id}-0`), "...its chip"); A.deepEqual(ticks(), [false, true], "...the card still picked");
      d.removeAttach(id, P0, cx); A.deepEqual(state(), [`${THURSDAY}\nsee the chart`, "see the chart", THURSDAY], "Remove: the line out, the rest as typed, the card kept");
      d.setDraft(it(), "", cx); pick(1); d.attachWritten(id, P0, cx);
      A.deepEqual(state(), [`${THURSDAY}\n${L0}\n`, `${L0}\n`, THURSDAY], "an image on a card alone: the line under it");
      d.removeAttach(id, P0, cx); A.deepEqual(state(), [THURSDAY, "", THURSDAY], "...removed: the card alone");
      // The demo's path route says it copies nothing: the path stays as typed, after the head.
      type("/Users/x/Shots/shot.png"); await drain(cx);
      A.deepEqual(state(), [`${THURSDAY}\n/Users/x/Shots/shot.png`, "/Users/x/Shots/shot.png", THURSDAY], "a path pasted with a card picked (demo): stays as text, the card kept");
      A.equal(d.flash, W.ATTACH_WORDS.demoPath("shot.png")); }
    // A move along the rail and back: the field remade from the draft, its head the card; a change from the field left
    // behind writes nothing.
    d.setDraft(it(), "", cx); pick(1); type("tell ops");
    const left = d.answer;
    A.equal(d.step(1, cx), true); const other = d.target.id, otherDraft = d.viewStore().item(other).draft;
    left.set_value("stale"); left._on.change({}, cx);
    A.deepEqual([it().draft, d.viewStore().item(other).draft], [`${THURSDAY}\ntell ops`, otherDraft], "a change from the field a move left behind: nothing written");
    A.equal(d.step(-1, cx), true); A.equal(d.target.id, id);
    A.deepEqual(state(), [`${THURSDAY}\ntell ops`, "tell ops", THURSDAY], "back: the field holds the words, the card picked");
    A.deepEqual(ticks(), [false, true]);
    // The field remade on the same ask (a retarget) from an empty draft: nothing picked.
    d.setDraft(it(), "", cx); d.retarget("ask", id, SID, cx);
    A.deepEqual(state(), ["", "", ""], "retargeted on an empty draft: nothing picked");
    // The caret (2026-12-08, chartr P-0015; Detail.md 15): every text the dialog sets in the field keeps the caret where it
    // was in the text (withCaret, caretAfter); the stub's set_value puts it at the start, as Herdr's does.
    { const AT2 = await import(`${dir}/attach.js`), P1 = `${AT2.attachDir()}/20261208-131313-f00d01.png`, L1 = AT2.attachLine(P1);
      const caret = () => d.answer.selected_range(), at = (n) => ({ start: n, end: n });
      const typeAt = (v, n) => { d.answer.set_value(v); d.answer.set_selected_range(at(n)); d.answer._on.change({}, cx); };
      const sets = () => d.answer._log.filter(([k]) => k === "value").length;
      const lastTwo = () => d.answer._log.slice(-2).map(([k]) => k);
      d.setDraft(it(), "", cx); typeAt("see the chart", 13);
      // A pick and an unpick with text typed: no text set in the field, the caret untouched.
      const n0 = sets(); pick(1);
      A.deepEqual([it().draft, sets(), caret()], [`${THURSDAY}\nsee the chart`, n0, at(13)], "a pick with text typed: the field's text not set, the caret where it was");
      pick(1); A.deepEqual([it().draft, sets(), caret()], ["see the chart", n0, at(13)], "an unpick: the same");
      // An image appended at the end (attachWritten, the seam of every route), the caret at the end: after its line's break.
      pick(1); d.answer.set_selected_range(at(13)); d.attachWritten(id, P1, cx);
      A.deepEqual([d.answer.value(), caret()], [`see the chart\n${L1}\n`, at(`see the chart\n${L1}\n`.length)], "an image attached: the caret right after its line's line break, not at the start");
      A.deepEqual(lastTwo(), ["value", "sel"], "...the text set, then the caret");
      d.removeAttach(id, P1, cx); A.deepEqual([d.answer.value(), caret()], ["see the chart", at(13)], "Remove, the caret after the line: back to the end of the words");
      d.answer.set_selected_range(at(4)); d.attachWritten(id, P1, cx); A.deepEqual(caret(), at(4), "an image appended with the caret in the words: the caret stays there");
      d.removeAttach(id, P1, cx);
      // One put in a path's place in the middle (attachWritten's replace, as attachPathLine calls it): after its line's break.
      { const p_ = "/Users/x/Shots/mid shot.png", v = `see the chart\n${p_}\nand the table`, f = { raw: p_, text: p_, at: 1, src: p_, ext: "png" };
        typeAt(v, `see the chart\n${p_}`.length); d.attachWritten(id, P1, cx, { replace: f });
        A.deepEqual([d.answer.value(), caret()], [`see the chart\n${L1}\nand the table`, at(`see the chart\n${L1}\n`.length)], "an image in a pasted path's place, mid-text: the caret right after its line's line break");
        A.equal(d.answerHead(it()), THURSDAY, "...the card kept"); d.removeAttach(id, P1, cx); }
      // An emoji before the caret: UTF-16 offsets.
      typeAt("😀 see", 6); d.attachWritten(id, P1, cx);
      A.deepEqual(caret(), at(`😀 see\n${L1}\n`.length), "an emoji before the caret: after the line's break, counted in UTF-16"); d.removeAttach(id, P1, cx);
      // ⌘Enter's stray line break taken back (unbreak, and the one arriving after the paste): the caret before the break.
      typeAt("abc", 3); d.sheetAt = 0; typeAt("abc\n", 4); d.fieldOn = d.answer; cx.clip = null; d.command("btw", cx);
      A.deepEqual([d.answer.value(), caret()], ["abc", at(3)], "unbreak: the break taken back, the caret at the end of the words");
      A.deepEqual(lastTwo(), ["value", "sel"], "...the text set, then the caret");
      typeAt("ab\nc", 3); A.deepEqual([d.answer.value(), caret()], ["abc", at(2)], "a break arriving just after the paste: set back, the caret where the break was");
      d.sheetAt = 0;
      // The cut at LIMITS.answer, typed at the end: the caret at the cut's end, never the start.
      d.setDraft(it(), "", cx); typeAt("y".repeat(4100), 4100);
      A.deepEqual([d.answer.value().length, caret()], [4000, at(4000)], "the cut: the caret at the end of what is left");
      d.setDraft(it(), "", cx); pick(1); typeAt("y".repeat(4100), 4100);
      A.deepEqual([d.answer.value().length, caret()], [4000 - THURSDAY.length - 1, at(4000 - THURSDAY.length - 1)], "...with a card picked: the same, in the field's own text");
      // A whole draft written (detail:answer) with the caret in the words: it stays.
      d.setDraft(it(), "", cx); pick(1); typeAt("tell ops first", 4); d.command("detail:answer:Thursday night\ntell ops first, then QA", cx);
      A.deepEqual([d.answer.value(), caret()], ["tell ops first, then QA", at(4)], "detail:answer: the caret where it was in the words");
      d.setDraft(it(), "", cx); }
    // The helper is the only place the dialog sets a field the person types in: every set_value of detail.js is
    // withCaret's own, a call through it, or the Conclude editor's (its own text, not a field's under the person's hands).
    { const src = fs.readFileSync(path.join(MOD, "detail.js"), "utf8"), def = /^function withCaret\(state, put = null\) \{$[\s\S]*?^\}$/m.exec(src);
      A.ok(def && def[0].includes("state.set_value(now);") && def[0].includes("state.set_selected_range(caretAfter(was, now, range, put))")
        && def[0].indexOf("state.selected_range()") < def[0].indexOf("state.set_value(now);"), "withCaret reads the caret, sets the text, then the caret (caretAfter)");
      const rest = src.replace(def?.[0] ?? "", "").split("\n").filter((l) => l.includes(".set_value("));
      const others = rest.filter((l) => !/withCaret\([^]*?\)\.set_value\(/.test(l));
      A.deepEqual(others.map((l) => l.match(/[\w.]+\.set_value\(/)?.[0]), ["k.input.set_value(", "k.input.set_value("], "every other set_value in detail.js is the Conclude editor's");
      A.ok(!rest.some((l) => /(?:\binp|\bf|this\.answer|\.fields\[\w+\])\.set_value\(/.test(l)), "...no answer field or row set but through withCaret");
      for (const [where, call] of [["the cut", "withCaret(inp).set_value(field)"], ["the stray break", "withCaret(inp).set_value(was)"], ["a row refused", "withCaret(inp).set_value(back)"],
        ["syncRows", "withCaret(f).set_value(v)"], ["unbreak", "withCaret(this.answer).set_value(was)"], ["setDraft", "withCaret(this.answer, o.line ? lineSpan(sp.rest, o.line) : null).set_value(sp.rest)"],
        // 2026-12-09 (Detail.md 16): a row's line break shown as the space it becomes; ⌘Enter's stray break in a row, after
        // the paste (set back as it arrives) and before it (unbreakRow).
        ["a row's line break, a space", "withCaret(inp).set_value(shown)"], ["a row's stray break after the paste", "withCaret(inp).set_value(before)"],
        ["unbreakRow", "withCaret(f).set_value(k.was)"]])
        A.ok(src.includes(call), `${where}: through withCaret`);
      // Each function that sets a row's text, and how many times (so a new call site has to be named here).
      const bodyOf_ = (name) => new RegExp(`^  ${name}\\([^)]*\\) \\{$[\\s\\S]*?^  \\}$`, "m").exec(src)?.[0] ?? "";
      A.deepEqual(["makeAnswer", "makeRows", "syncRows", "unbreakRow", "unbreak", "setDraft"].map((n) => (bodyOf_(n).match(/withCaret\(/g) ?? []).length), [2, 3, 1, 1, 1, 1],
        "withCaret's callers: makeAnswer two (the cut, the stray break), makeRows three (a line break, the stray break after the paste, a row refused), syncRows, unbreakRow, unbreak and setDraft one each");
      A.equal(src.split("\n").filter((l) => !l.trim().startsWith("//")).join("\n").match(/withCaret\(/g)?.length, 1 + 2 + 3 + 1 + 1 + 1 + 1,
        "...and no other in the code (its definition the one more)");
      A.match(src, /this\.setDraft\(it, next, cx, \{ line: attachLine\(path\) \}\);/, "attachWritten names its line, so the caret never lands inside it"); } }
  // Close and reopen (live): the whole draft posted and handed to the panel; reopened, the field holds the rest and the
  // card its line.
  { const live = JSON.parse(storeText);
    fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), storeText);
    reset({ files: { [`${APP}/AGENTS.md`]: "x" }, agents: agentsLive, terminals: [{ address: "t21", state: "live" }], panes: [{ terminal: "t21" }] });
    const id = ids.A15, { d, cx } = await open(id, { demo: false, width: 900 }), it = () => d.viewStore().item(id);
    draw(d, cx); click(`dt-card-${id}-1`, cx); d.answer.set_value("tell ops first"); d.answer._on.change({}, cx);
    A.equal(it().draft, "Thursday night\ntell ops first");
    d.close(); await d.release();
    A.equal(H().shared["ledgr.detail"].closed.drafts[id], "Thursday night\ntell ops first", "closed: the panel gets the whole draft");
    const ev = H().writes.map(([p, t]) => (p.includes("-act-") ? JSON.parse(t) : null)).filter((e) => e?.action === "draft" && e.item === id).at(-1);
    A.equal(ev?.arg, "Thursday night\ntell ops first", "...and the draft posted is whole");
    const items = Array.isArray(live.items) ? live.items : Object.values(live.items ?? {});
    const rec = items.find((x) => x.id === id); A.ok(rec, "A15 in the store's text"); rec.draft = "Thursday night\ntell ops first";
    fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), JSON.stringify(live));
    reset({ files: { [`${APP}/AGENTS.md`]: "x" }, agents: agentsLive, terminals: [{ address: "t21", state: "live" }], panes: [{ terminal: "t21" }] });
    const again = await open(id, { demo: false, width: 900 });
    A.deepEqual([again.d.answer.value(), again.d.answerHead(again.d.viewStore().item(id))], ["tell ops first", "Thursday night"], "reopened: the field holds the words, the card its line");
    draw(again.d, again.cx); A.ok(UI().ids.has(`dt-card-${id}-1-tick`) && !UI().ids.has(`dt-card-${id}-0-tick`), "...drawn picked");
    again.d.close(); await again.d.release();
    A.equal(H().writes.filter(([p, t]) => p.includes("-act-") && JSON.parse(t).action === "draft").length, 0, "...and nothing rewritten by opening it");
    fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), storeText); }

  // ── a checklist answered line by line (2026-12-08, chartr P-0008; Detail.md 14): a row and a field per line; the
  // draft's head the numbered lines the rows answer, the answer field the rest; the segments under the title; Tab
  // through the rows to the field; nothing typed lost or doubled by a redraw, an echo, the limit, a whole draft
  // written, an image, a move along the rail and back, a checklist changed while open, a close and reopen ──
  reset({ files: { [`${APP}/AGENTS.md`]: "x" } });
  const CKL = ["The oven's top temperature", "Its inner width in cm", "Gas or electric", "The flour brand"];
  { const id = by("A6").id, { d, cx } = await open(id, { width: 900 }), it = () => d.viewStore().item(id);
    A.deepEqual([D.bodyOf(it()), d.checkRows], ["free", null], "A6: a free ask, no rows");
    it().checklist = [...CKL]; d.setDraft(it(), "", cx);
    draw(d, cx);
    A.ok(rowsOf(id).length === 4 && !rowsTyped(id), "a checklist arriving while open: its rows drawn, not typed in yet");
    await drain(cx);
    A.equal(d.checkRows?.fields?.length, 4, "...then the rows made, from a timer (rowsStale, makeAnswer): one field a line");
    const rows = () => d.checkRows.fields;
    const typeRow = (i, v) => { rows()[i].set_value(v); rows()[i]._on.change({}, cx); };
    const type = (v) => { d.answer.set_value(v); d.answer._on.change({}, cx); };
    const state = () => [it().draft, d.answer.value(), d.answerHead(it()), rows().map((f) => f.value())];
    const look = () => { draw(d, cx); const f = (i) => UI().ids.get(`dt-check-${id}-${i}-field`);
      return { segs: [0, 1, 2, 3].map((i) => UI().ids.get(`dt-check-seg-${id}-${i}`)._bg === COLOR("done")), outlined: [0, 1, 2, 3].map((i) => f(i)._border === COLOR("accent")),
        ticks: [0, 1, 2, 3].map((i) => svgsIn(UI().ids.get(`dt-check-${id}-${i}-mark`)).length === 1), bar: UI().ids.get(`dt-check-bar-${id}`)._label }; };
    draw(d, cx);
    // Each field a Textarea (2026-12-09, Detail.md 16; it was a one-line Input), beside its line again since Detail.md 17
    // (section 16 had put it under the line).
    const areas = [0, 1, 2, 3].map((i) => UI().ids.get(`dt-check-${id}-${i}-field`)._kids.find((k) => k?._kind === "textarea"));
    A.deepEqual(areas.map((x) => x?._state), rows(), "each field a Textarea over its row's own state");
    A.ok(![0, 1, 2, 3].some((i) => kinds(UI().ids.get(`dt-check-${id}-${i}-field`)).includes("input")), "...no Input left in a row");
    A.deepEqual([0, 1, 2, 3].map((i) => ids_(UI().ids.get(`dt-check-${id}-${i}`))), [0, 1, 2, 3].map((i) => [`dt-check-${id}-${i}-line`, `dt-check-${id}-${i}-field`]), "...each beside its line");
    A.ok([0, 1, 2, 3].every((i) => UI().ids.get(`dt-check-${id}-${i}`)._kind === "h_flex" && UI().ids.get(`dt-check-${id}-${i}-field`)._wpx === "40%"),
      "...the row a row, the field in its column at the right (40 % of the row)");
    A.ok(rows().every((f) => f._textarea === true && f._opts.rows === 1 && f._opts.placeholder === undefined && JSON.stringify(f._grow) === "[1,6]"),
      "...a TextareaState made with one row and no placeholder, growing with its text to six rows (set_auto_grow), then it scrolls");
    { const src = fs.readFileSync(path.join(MOD, "detail.js"), "utf8");
      A.match(src, /const inp = TextareaState\.new\(\{ value: values\[i\] \?\? "", rows: CHECK_FIELD\.minRows \}\);/, "...made with its value (detail.js makeRows)");
      A.match(src, /try \{ inp\.set_auto_grow\(CHECK_FIELD\.minRows, CHECK_FIELD\.maxRows\); \} catch/, "...set_auto_grow as the answer field's, in a try");
      A.ok(!src.includes("set_soft_wrap("), "...its soft wrap left on (Herdr's default): the wrapping is the field's");
      A.match(src, /this\.track\(inp, \{ redraw: true, reveal: true \}\);/, "...its focus tracked with a redraw (the outline follows it) and a reveal (Detail.md 17: brought into view)");
      A.match(src, /this\.track\(inp, \{ reveal: true \}\);\n    this\.answer = inp;/, "...the answer field's with a reveal only"); }
    A.ok(holds(UI().ids.get(`dt-title-col-${id}`), `dt-title-${id}`) && holds(UI().ids.get(`dt-title-col-${id}`), `dt-check-bar-${id}`), "under the title, in one column: the segments");
    A.deepEqual(ids_(UI().ids.get("dt-head")), ["dt-rail-toggle", `dt-tile-${id}`, `dt-title-col-${id}`, "dt-esc"], "...the header otherwise as before (the rail's toggle first since 2026-12-09)");
    A.ok(holds(UI().ids.get("dt-head"), `dt-check-bar-${id}`) && (UI().ids.get("dt-head")._calls ?? []).some(([k, v]) => k === "border_b" && v === 1),
      "the segments stay above the header's line, with the title (P-0015)");
    A.deepEqual(ids_(UI().ids.get("dt-left")).slice(0, 6), [`dt-quote-row-${id}`, ...[0, 1, 2, 3].map((i) => `dt-check-${id}-${i}`), `dt-answer-${id}`], "the body: the quote line, the rows (each a part of the body), the answer field");
    A.deepEqual([state(), look()], [["", "", "", ["", "", "", ""]], { segs: [false, false, false, false], outlined: [true, false, false, false], ticks: [false, false, false, false], bar: "0 of 4 answered" }],
      "none answered: an empty draft, no segment filled, the first field outlined");
    // The outline (2026-12-09, Detail.md 16): on the row whose field has the keyboard (its focus, as Herdr reports it),
    // never jumping away while that row is typed in; with no row's field holding the keyboard, the first empty row.
    { const focusRow = (f) => { const n = cx.notified; f._on.focus({}, cx); return cx.notified - n; };
      const blurRow = (f) => { const n = cx.notified; f._on.blur({}, cx); return cx.notified - n; };
      A.equal(focusRow(rows()[0]), 1, "a row's field takes the keyboard: the dialog draws again"); A.equal(d.fieldOn, rows()[0], "...and knows it has it");
      typeRow(0, "2"); A.deepEqual(look().outlined, [true, false, false, false], "its first character typed: the outline stays on it (it used to jump to the next empty row)");
      typeRow(0, "250 °C"); A.deepEqual([look().outlined, look().ticks], [[true, false, false, false], [true, false, false, false]], "...and while the rest is typed; its tick shows it answered");
      A.equal(blurRow(rows()[0]), 1, "it gives the keyboard up: drawn again"); A.equal(d.fieldOn, null);
      A.deepEqual(look().outlined, [false, true, false, false], "no row's field has the keyboard: the first empty row, as the invitation");
      focusRow(rows()[2]); A.deepEqual(look().outlined, [false, false, true, false], "a click into the third row (its focus): the third outlined");
      blurRow(rows()[0]); A.deepEqual([d.fieldOn, look().outlined], [rows()[2], [false, false, true, false]], "a late blur from a row that no longer has it: nothing moves");
      blurRow(rows()[2]); focusRow(d.answer); A.deepEqual(look().outlined, [false, true, false, false], "the keyboard in the answer field: the first empty row");
      // Since 2026-12-09 (Detail.md 17) the answer field's focus draws once, to bring it into view; its blur draws nothing.
      { const n = cx.notified; d.answer._on.focus({}, cx); A.equal(cx.notified, n + 1, "the answer field's focus draws once (to bring it into view)");
        d.answer._on.blur({}, cx); A.equal(cx.notified, n + 1, "...its blur draws nothing"); d.reveal = null; }
      // Tab and Shift-Tab move the keyboard (tabField: focus()); Herdr reports the blur and the focus; the outline follows.
      const tabTo = async (from, dir) => { focusRow(from); const was = [...rows(), d.answer].map((f) => f._focused); d.command(dir, cx); await drain(cx);
        const to = [...rows(), d.answer].find((f, k) => f._focused > was[k]) ?? null; blurRow(from); if (to) focusRow(to); return to; };
      A.equal(await tabTo(rows()[0], "tab"), rows()[1], "Tab from the first row: the second"); A.deepEqual(look().outlined, [false, true, false, false], "...outlined (empty)");
      A.equal(await tabTo(rows()[1], "tab"), rows()[2]); A.deepEqual(look().outlined, [false, false, true, false], "Tab again: the third");
      A.equal(await tabTo(rows()[2], "backtab"), rows()[1]); A.deepEqual(look().outlined, [false, true, false, false], "Shift-Tab: back to the second");
      A.equal(await tabTo(rows()[1], "backtab"), rows()[0]); A.deepEqual(look().outlined, [true, false, false, false], "Shift-Tab: the first, answered, outlined while its field has the keyboard");
      blurRow(rows()[0]); d.fieldOn = null; d.setDraft(it(), "", cx);
      A.deepEqual([state(), look().outlined], [["", "", "", ["", "", "", ""]], [true, false, false, false]], "(set back: no answer, no field holding the keyboard)"); }
    // Some rows, then words typed, then another row: each change one head, the field's text kept after it.
    typeRow(0, "250 °C");
    A.deepEqual(state(), ["1. 250 °C", "", "1. 250 °C", ["250 °C", "", "", ""]], "a row typed: its numbered line is the draft");
    A.deepEqual(look(), { segs: [true, false, false, false], outlined: [false, true, false, false], ticks: [true, false, false, false], bar: "1 of 4 answered" }, "...its tick and segment, the next field outlined");
    typeRow(2, "Gas"); A.equal(it().draft, "1. 250 °C\n3. Gas", "another row: line 2 left out");
    type("and a pizza stone"); A.deepEqual(state(), ["1. 250 °C\n3. Gas\nand a pizza stone", "and a pizza stone", "1. 250 °C\n3. Gas", ["250 °C", "", "Gas", ""]], "words typed: after the rows' lines");
    typeRow(1, "60"); A.deepEqual(state().slice(0, 2), ["1. 250 °C\n2. 60\n3. Gas\nand a pizza stone", "and a pizza stone"], "a row after the words: its line in its place, the words kept");
    typeRow(1, "60 "); A.equal(it().draft, "1. 250 °C\n2. 60\n3. Gas\nand a pizza stone", "a space at a row's end: nothing written (no head changes)"); A.equal(rows()[1].value(), "60 ", "...the field keeps it");
    rows()[2].set_value("Gas"); rows()[2]._on.change({}, cx); A.equal(it().draft, "1. 250 °C\n2. 60\n3. Gas\nand a pizza stone", "a set_value echoing back: nothing written");
    typeRow(0, ""); A.deepEqual(state().slice(0, 3), ["2. 60\n3. Gas\nand a pizza stone", "and a pizza stone", "2. 60\n3. Gas"], "a row emptied: its line out");
    A.deepEqual(look().outlined, [true, false, false, false], "...outlined again");
    typeRow(3, "Rye\n1150"); A.equal(it().draft, "2. 60\n3. Gas\n4. Rye 1150\nand a pizza stone", "a line break in a row: one space (the answer on its line)");
    A.equal(rows()[3].value(), "Rye 1150", "...and the field shows that space (2026-12-09, Detail.md 16): what is shown is what is stored");
    // Words typed that would read as the head's next line: the escape, then read back where they were typed.
    typeRow(3, ""); type("4. Rye, as typed here");
    A.deepEqual(state().slice(0, 3), ["2. 60\n3. Gas\n\n4. Rye, as typed here", "4. Rye, as typed here", "2. 60\n3. Gas"], "\"4. …\" typed in the field: one blank line keeps it the field's");
    d.retarget("ask", id, SID, cx);
    A.deepEqual(state(), ["2. 60\n3. Gas\n\n4. Rye, as typed here", "4. Rye, as typed here", "2. 60\n3. Gas", ["", "60", "Gas", ""]], "...remade from the draft: the field and the rows as they were");
    // ⌘Enter from a row (the dialog holds the keyboard there), and a row's own ⌘ submit: the turn's sheet, the blank line out.
    d.fieldOn = rows()[0]; d.sheetAt = 0; cx.clip = null; d.command("btw", cx);
    A.ok(String(cx.clip).includes(`\nA6: 2. 60\n  3. Gas\n  4. Rye, as typed here\n`), "⌘Enter in a row: the sheet, its lines indented, the blank line left out");
    d.sheetAt = 0; cx.clip = null; rows()[1]._on.submit({ secondary: true }, cx); A.ok(String(cx.clip).includes("\nA6: 2. 60"), "a row's ⌘ submit: the same");
    d.sheetAt = 0; cx.clip = null; rows()[1]._on.submit({}, cx); A.equal(cx.clip, null, "...a plain Enter in a row pastes nothing");
    // Tab and Shift-Tab: the rows in order, then the answer field, then the dialog; back the other way.
    const focusOf = () => [...rows(), d.answer].map((f) => f._focused);
    const tab = async (from, dir) => { d.fieldOn = from; const was = focusOf(); d.command(dir, cx); await drain(cx); return focusOf().map((n, i) => n - was[i]); };
    A.deepEqual(d.fieldsOf(d.resolve(d.viewStore())), [...rows(), d.answer], "the dialog's fields: the rows, then the answer");
    A.deepEqual(await tab(rows()[0], "tab"), [0, 1, 0, 0, 0], "Tab in the first row: the second");
    A.deepEqual(await tab(rows()[3], "tab"), [0, 0, 0, 0, 1], "Tab in the last row: the answer field");
    A.deepEqual(await tab(d.answer, "backtab"), [0, 0, 0, 1, 0], "Shift-Tab in the answer field: the last row");
    A.deepEqual(await tab(rows()[0], "backtab"), [0, 0, 0, 0, 0], "Shift-Tab in the first row: the dialog itself");
    { const k = d.keys._f; await tab(d.answer, "tab"); A.equal(d.keys._f, k + 1, "Tab in the answer field: the dialog itself"); }
    d.fieldOn = null;
    // The caret in a row (2026-12-08, chartr P-0015; Detail.md 15): a row rewritten from the head (a whole draft written:
    // syncRows) or set back (refused at the limit) keeps its caret where it was in its text, through withCaret.
    { const at = (n) => ({ start: n, end: n }), typeRowAt = (i, v, n) => { rows()[i].set_value(v); rows()[i].set_selected_range(at(n)); rows()[i]._on.change({}, cx); };
      d.setDraft(it(), "", cx); typeRowAt(0, "250", 1);
      d.command("detail:answer:1. 250 °C\n2. 60", cx);
      A.deepEqual([rows()[0].value(), rows()[0].selected_range(), rows()[0]._log.slice(-2).map(([k]) => k)], ["250 °C", at(1), ["value", "sel"]],
        "a row rewritten by a whole draft: its text set, then its caret where it was (1), not at the start");
      A.deepEqual([rows()[1].value(), rows()[1].selected_range()], ["60", at(2)], "...an empty row filled (an insertion at its caret): the caret after it, as at the end of the answer field");
      d.setDraft(it(), "", cx); type("y".repeat(3990)); typeRowAt(0, "zzzzzz", 6); A.equal(it().draft, `1. zzzzzz\n${"y".repeat(3990)}`, "six fit");
      typeRowAt(0, "zzzQzzz", 4);
      A.deepEqual([rows()[0].value(), rows()[0].selected_range(), d.flash], ["zzzzzz", at(3), W.checkNoRoom("4,000")], "a row refused at the limit: set back, its caret before the refused character");
      d.setDraft(it(), "", cx);
      // Enter in a row (2026-12-09, Detail.md 16): the textarea puts a line break in, which the answer keeps as one space
      // (checkAnswer); the field is set to that at once, through withCaret, so what is shown is what is stored.
      typeRowAt(0, "250", 3); typeRowAt(0, "250\n", 4);
      A.deepEqual([rows()[0].value(), rows()[0].selected_range(), it().draft, rows()[0]._log.slice(-2).map(([k]) => k)], ["250", at(3), "1. 250", ["value", "sel"]],
        "Enter at the end of a row's text: the break goes (the answer had none to keep), the caret at the end");
      typeRowAt(0, "25\n0", 3);
      A.deepEqual([rows()[0].value(), rows()[0].selected_range(), it().draft], ["25 0", at(3), "1. 25 0"], "Enter inside it: the space it becomes, shown and stored, the caret after it");
      { const f0 = [...rows(), d.answer].map((f) => f._focused), k0 = d.keys._f; cx.clip = null; d.sheetAt = 0; rows()[0]._on.submit({}, cx); await drain(cx);
        A.deepEqual([cx.clip, [...rows(), d.answer].map((f) => f._focused), d.keys._f, rows()[0].value()], [null, f0, k0, "25 0"],
          "a plain Enter's submit, should one come: nothing (no paste, no move: the mod cannot take Enter from a textarea, Detail.md 16.3)"); }
      typeRowAt(1, "In the shared vault\nnamed live\n", 31);
      A.deepEqual([rows()[1].value(), rows()[1].selected_range(), it().draft], ["In the shared vault named live", at(30), "1. 25 0\n2. In the shared vault named live"],
        "a paste of several lines into a row: one line, its breaks spaces, the last one gone, the caret at the end");
      typeRowAt(2, `Gas${String.fromCharCode(0x2028)}or electric`, 3);
      A.deepEqual([rows()[2].value(), it().draft.split("\n")[2]], ["Gas or electric", "3. Gas or electric"], "a U+2028 line separator: a space too");
      A.equal(d.rowTyped, null, "(neither change was one line break typed: nothing for ⌘Enter to take back)");
      // An Enter typed on purpose (over STRAY_MS before a ⌘Enter) stays the space it became.
      typeRowAt(0, "250", 2); typeRowAt(0, "25\n0", 3); A.equal(d.rowTyped?.was, "250", "(one line break typed in the first row)");
      d.rowTyped.at -= 1000; d.fieldOn = rows()[0]; d.sheetAt = 0; cx.clip = null; d.command("btw", cx);
      A.ok(String(cx.clip).includes("\nA6: 1. 25 0\n") && rows()[0].value() === "25 0", "an Enter typed earlier, then ⌘Enter: the space it became stays, in the row and in the sheet");
      // ⌘Enter's own line break in a row, should the textarea put one in (the answer field's rule, STRAY_MS): before the
      // paste, the row's text before it goes back and the head is made again before the sheet is made (unbreakRow) ...
      d.sheetAt = 0; d.setDraft(it(), "", cx); typeRowAt(0, "250", 2); typeRowAt(0, "25\n0", 3);
      A.deepEqual([rows()[0].value(), it().draft], ["25 0", "1. 25 0"], "(the break arrives first: a space for now)");
      d.fieldOn = rows()[0]; d.sheetAt = 0; cx.clip = null; d.command("btw", cx);
      A.deepEqual([rows()[0].value(), rows()[0].selected_range(), it().draft, d.rowTyped], ["250", at(2), "1. 250", null], "⌘Enter's break before its paste: taken back, the caret where it was");
      A.ok(String(cx.clip).includes("\nA6: 1. 250\n") && !String(cx.clip).includes("25 0"), "...the sheet carries the row as it was typed");
      // ... and after the paste (the command came first), it goes back as it arrives.
      typeRowAt(0, "25\n0", 3);
      A.deepEqual([rows()[0].value(), rows()[0].selected_range(), it().draft], ["250", at(2), "1. 250"], "⌘Enter's break after its paste: put back as it arrives, nothing written");
      d.sheetAt = 0; d.rowTyped = null; d.fieldOn = null; d.setDraft(it(), "", cx); }
    // The limit: a row that would take the draft past LIMITS.answer is refused, said, and goes back.
    d.setDraft(it(), "", cx); type("y".repeat(3990)); d.flash = "";
    typeRow(0, "z".repeat(20));
    A.deepEqual([it().draft, rows()[0].value(), d.flash], ["y".repeat(3990), "", W.checkNoRoom("4,000")], "a row past the limit: refused, said, the field back to what the head holds");
    typeRow(0, "z"); A.equal(it().draft, `1. z\n${"y".repeat(3990)}`, "...one that fits is written");
    // A whole draft written (detail:answer, a chip, an image): the rows shown what its head holds.
    d.setDraft(it(), "", cx); typeRow(1, "60");
    d.command("detail:answer:1. 250 °C\n4. Rye 1150\nand a stone", cx);
    A.deepEqual(state(), ["1. 250 °C\n4. Rye 1150\nand a stone", "and a stone", "1. 250 °C\n4. Rye 1150", ["250 °C", "", "", "Rye 1150"]], "detail:answer with rows answered: the rows follow its head");
    d.setDraft(it(), "", cx); A.deepEqual(state(), ["", "", "", ["", "", "", ""]], "setDraft \"\": every row empty");
    d.command("detail:answer:1. 250 °C", cx);
    A.deepEqual(state(), ["1. 250 °C", "1. 250 °C", "", ["", "", "", ""]], "detail:answer with no row answered: the field's, as a choice's label typed by hand is (the answer the same)");
    d.retarget("ask", id, SID, cx); A.deepEqual(state(), ["1. 250 °C", "", "1. 250 °C", ["250 °C", "", "", ""]], "...remade: the row holds it");
    { const AT0 = await import(`${dir}/attach.js`), P0 = `${AT0.attachDir()}/20261208-111111-abc123.png`, L0 = `attached image (read this file): ${P0}`;
      type("see the photo"); d.attachWritten(id, P0, cx);
      A.deepEqual(state(), [`1. 250 °C\nsee the photo\n${L0}\n`, `see the photo\n${L0}\n`, "1. 250 °C", ["250 °C", "", "", ""]], "an image with a row answered: its line in the field, the rows kept");
      d.removeAttach(id, P0, cx); A.deepEqual(state().slice(0, 3), ["1. 250 °C\nsee the photo", "see the photo", "1. 250 °C"], "Remove: the line out, the rows kept"); }
    // A move along the rail and back: a row left behind writes nothing; back, the rows remade from the draft.
    const left = rows()[0], before = it().draft;
    A.equal(d.step(1, cx), true); const other = d.target.id, otherDraft = d.viewStore().item(other).draft;
    left.set_value("stale"); left._on.change({}, cx);
    A.deepEqual([it().draft, d.viewStore().item(other).draft], [before, otherDraft], "a change from a row a move left behind: nothing written");
    A.equal(d.step(-1, cx), true); A.equal(d.target.id, id);
    A.deepEqual(state(), [before, "see the photo", "1. 250 °C", ["250 °C", "", "", ""]], "back: the rows and the field as they were");
    // The checklist changed while open: the rows take no typing until made anew, and nothing answered is lost.
    d.setDraft(it(), "", cx); typeRow(0, "250 °C"); typeRow(1, "60"); typeRow(3, "Rye 1150"); type("words");
    it().checklist = CKL.slice(0, 2);
    draw(d, cx); A.ok(rowsOf(id).length === 2 && !rowsTyped(id), "two lines now: the rows drawn, not typed in");
    A.equal(d.fieldsOf(d.resolve(d.viewStore())).length, 1, "...and out of Tab's ring (the answer field alone)");
    typeRow(1, "61"); A.equal(it().draft, "1. 250 °C\n2. 60\n4. Rye 1150\nwords", "a change meanwhile (not drawn as a field): nothing written, nothing lost");
    await drain(cx);
    A.deepEqual(state(), ["1. 250 °C\n2. 60\n4. Rye 1150\nwords", "4. Rye 1150\nwords", "1. 250 °C\n2. 60", ["250 °C", "60"]], "made anew: two rows, the line past them in the field, nothing lost");
    typeRow(1, "61"); A.equal(it().draft, "1. 250 °C\n2. 61\n4. Rye 1150\nwords", "...typed in again: the field's \"4. …\" kept after the two rows' lines");
    it().checklist = [...CKL]; draw(d, cx); await drain(cx);
    A.deepEqual(state(), ["1. 250 °C\n2. 61\n4. Rye 1150\nwords", "words", "1. 250 °C\n2. 61\n4. Rye 1150", ["250 °C", "61", "", "Rye 1150"]], "four again: the draft read anew, line 4 back in its row");
    // A closed ask's rows: drawn, no typing, nothing outlined, out of Tab's ring.
    it().status = "resolved"; it().resolvedBy = "agent"; draw(d, cx);
    A.ok(rowsOf(id).length === 4 && !rowsTyped(id) && !look().outlined.some(Boolean), "a closed ask: its rows drawn with no typing, nothing outlined");
    A.deepEqual(d.checkFields(it()), null); it().status = "open"; delete it().resolvedBy; draw(d, cx); }
  // ── a checklist row that is ticked or picked (2026-12-25, Detail.md 21): the demo's A11 carries a step, a yes-or-no and
  // a text line (fixtures.js); a tick writes `N. done`, a pick `N. yes` or `N. no`, each through setHead with its refusal;
  // the one head made from every row whatever its type (rowsHead), the answer field's text kept after it; read back per
  // type; the keyboard's first stop the first empty text row; read-only rows show their state and take no click ──
  { const id = by("A11").id, { d, cx } = await open(id, { width: 900 }), it = () => d.viewStore().item(id);
    A.deepEqual([it().checklist.length, it().checklistTypes, D.bodyOf(it())], [3, ["step", "yesno", "text"], "checklist"], "the demo's A11: three lines, one of each type");
    const rows = () => d.checkRows.fields;
    A.deepEqual([rows().length, rows()[0], rows()[1], rows()[2]?._textarea === true], [3, null, null, true], "rows made on open: a TextareaState for the text line alone, null for the step and the yes-or-no");
    A.deepEqual([d.checkRows.types, d.checkRows.values], [["step", "yesno", "text"], ["", "", null]], "...their types, and the values a step and a yes-or-no keep (a text row's is its field's)");
    A.ok(rows()[2]._focused > 0 && d.answer._focused === 0, "the keyboard's first stop: the first empty text row (the third), not the answer field");
    A.deepEqual(d.fieldsOf(d.resolve(d.viewStore())), [rows()[2], d.answer], "Tab's ring: the text row, then the answer field (a step's and a yes-or-no's row have no field)");
    const typeRow = (i, v) => { rows()[i].set_value(v); rows()[i]._on.change({}, cx); };
    const type = (v) => { d.answer.set_value(v); d.answer._on.change({}, cx); };
    const g = (s) => UI().ids.get(`dt-check-${id}-${s}`);
    const look = () => { draw(d, cx);
      return { box: Boolean(g("0-box")), tick: svgsIn(g("0-mark")).length === 1, yes: g("1-yes")?._border === COLOR("accent"), no: g("1-no")?._border === COLOR("accent"),
        mark1: svgsIn(g("1-mark")).length === 1, bar: UI().ids.get(`dt-check-bar-${id}`)._label, outlined: g("2-field")._border === COLOR("accent") }; };
    A.deepEqual(look(), { box: true, tick: false, yes: false, no: false, mark1: false, bar: "0 of 3 answered", outlined: true },
      "none answered: the step's empty square, neither Yes nor No in accent, the text row outlined");
    A.deepEqual([g("0-mark")._role, g("0-mark")._label, typeof g("0-mark")._h.on_click, g("0-field")], ["check_box", W.STEP_WORDS.tick, "function", undefined],
      "the step: a checkbox named by what a click does, taking a click; no field in its row");
    A.deepEqual([texts(g("1-yes")), texts(g("1-no")), g("1-yes")._label, ids_(g("1-field"))], [["Yes"], ["No"], W.yesNoWords("Yes", false), [`dt-check-${id}-1-yes`, `dt-check-${id}-1-no`]],
      "the yes-or-no: Yes and No in the field's column, each named by what a click does");
    // The step: a tick, then a click again.
    click(`dt-check-${id}-0-mark`, cx);
    A.deepEqual([it().draft, d.answerHead(it()), d.checkRows.values[0]], ["1. done", "1. done", "done"], "a tick: the line `1. done`, the draft's head");
    { const l = look(); A.deepEqual([l.tick, l.box, l.bar, g("0-mark")._label], [true, false, "1 of 3 answered", W.STEP_WORDS.untick], "...drawn ticked, its segment filled, its name what a click now undoes"); }
    click(`dt-check-${id}-0-mark`, cx);
    A.deepEqual([it().draft, look().tick, d.checkRows.values[0]], ["", false, ""], "a click again: unticked, its line gone");
    // The yes-or-no: Yes, No, No again, then Yes.
    click(`dt-check-${id}-1-yes`, cx);
    { const l = look(); A.deepEqual([it().draft, l.yes, l.no, l.mark1], ["2. yes", true, false, true], "Yes picked: `2. yes`, Yes in accent, the row's mark ticked"); }
    click(`dt-check-${id}-1-no`, cx);
    { const l = look(); A.deepEqual([it().draft, l.yes, l.no], ["2. no", false, true], "a click on No: the answer changed"); }
    click(`dt-check-${id}-1-no`, cx);
    { const l = look(); A.deepEqual([it().draft, l.no, l.mark1], ["", false, false], "a click on No again: taken back, its line gone"); }
    // One head from every row, whatever its type; the answer field's text kept after it.
    click(`dt-check-${id}-1-yes`, cx); typeRow(2, "Step three"); look(); click(`dt-check-${id}-0-mark`, cx);
    A.equal(it().draft, "1. done\n2. yes\n3. Step three", "a pick, a row typed and a tick: one head, in the checklist's numbering");
    type("after the menu page is live");
    A.deepEqual([it().draft, d.answer.value()], ["1. done\n2. yes\n3. Step three\nafter the menu page is live", "after the menu page is live"], "words typed: after the rows' lines");
    look(); click(`dt-check-${id}-0-mark`, cx);
    A.deepEqual([it().draft, d.answer.value(), rows()[2].value()], ["2. yes\n3. Step three\nafter the menu page is live", "after the menu page is live", "Step three"],
      "the step unticked: its line out, the text row and the words kept");
    typeRow(2, "Step three, the gateway"); A.equal(it().draft, "2. yes\n3. Step three, the gateway\nafter the menu page is live", "the text row typed in again: the pick kept in the head it makes");
    // The round trip: the rows made again from the draft (a move along the rail and back does the same).
    d.retarget("ask", id, SID, cx);
    A.deepEqual([d.checkRows.values, rows()[2].value(), d.answer.value()], [["", "yes", null], "Step three, the gateway", "after the menu page is live"],
      "remade from the draft: each row as it was, the words in the answer field");
    { const l = look(); A.deepEqual([l.tick, l.yes, l.no], [false, true, false], "...drawn as it was"); }
    // Read back by type: a step ticked by any answer; a yes-or-no shows Yes or No in any case, neither for another answer.
    d.command("detail:answer:1. made it on Friday\n2. NO\nwords", cx);
    { const l = look(); A.deepEqual([d.checkRows.values, rows()[2].value(), l.tick, l.no, l.yes, d.answer.value()], [["made it on Friday", "NO", null], "", true, true, false, "words"],
      "a whole draft written (syncRows): a step with any answer ticked, `NO` shows No, the text row emptied, the words in the field"); }
    d.command("detail:answer:1. made it on Friday\n2. Maybe, ask the bakery", cx);
    { const l = look(); A.deepEqual([l.yes, l.no, l.mark1, l.bar], [false, false, true, "2 of 3 answered"], "another answer: neither Yes nor No, still answered (its mark, the segments)"); }
    click(`dt-check-${id}-1-yes`, cx); A.equal(it().draft, "1. made it on Friday\n2. yes", "...until a pick replaces it");
    look(); click(`dt-check-${id}-0-mark`, cx); A.equal(it().draft, "2. yes", "a step answered by hand: unticking clears it");
    // The refusal past LIMITS.answer (setHead, as a row's typing): said, the row as the head holds it, nothing typed cut.
    d.setDraft(it(), "", cx); type("y".repeat(3994)); d.flash = "";
    look(); click(`dt-check-${id}-0-mark`, cx);
    A.deepEqual([it().draft, d.checkRows.values[0], d.flash, look().tick], ["y".repeat(3994), "", W.checkNoRoom("4,000"), false], "a tick past the limit (8 characters more): refused, said, the row not ticked");
    d.flash = ""; look(); click(`dt-check-${id}-1-no`, cx);
    A.deepEqual([it().draft.length, it().draft.slice(0, 6), d.flash], [4000, "2. no\n", ""], "...a pick that fits (6 more, 4,000 in all): written");
    d.setDraft(it(), "", cx);
    // A text row's index and a step's after a move: nothing written.
    A.equal(d.tickRow(it(), 2, cx), false, "tickRow on a text row: nothing (it is typed in)"); A.equal(it().draft, "");
    A.equal(d.step(1, cx), true); A.equal(d.tickRow(it(), 0, cx), false, "a click from rows a move left behind: nothing written"); A.equal(it().draft, "");
    A.equal(d.step(-1, cx), true); A.equal(d.target.id, id);
    // A closed ask's rows: their state shown, no click; tickRow says why.
    look(); click(`dt-check-${id}-0-mark`, cx); look(); click(`dt-check-${id}-1-yes`, cx); A.equal(it().draft, "1. done\n2. yes", "(ticked and picked)");
    it().status = "resolved"; it().resolvedBy = "agent"; draw(d, cx);
    A.deepEqual([g("0-mark")._h.on_click, g("1-yes")._h.on_click, g("0-mark")._label, g("1-yes")._label, svgsIn(g("0-mark")).length], [undefined, undefined, W.STEP_WORDS.done, W.yesNoWords("Yes", true, false), 1],
      "a closed ask: the step shown done, Yes shown picked, neither takes a click");
    d.flash = ""; A.equal(d.tickRow(it(), 0, cx), false, "...tickRow refuses"); A.match(d.flash, /is closed: Reopen it to answer it\./, "...saying why");
    it().status = "open"; delete it().resolvedBy; draw(d, cx);
    // The types changed while open (the agent declared it again): the rows made anew, the draft kept.
    it().checklistTypes = ["text", "text", "text"]; draw(d, cx);
    A.ok(!rowsTyped(id) && !g("0-mark")._h.on_click, "the types changed under the rows: drawn, no field typed in and no click, until made anew");
    await drain(cx);
    A.deepEqual([d.checkRows.fields.map((f) => f?._textarea === true), rows().map((f) => f.value()), it().draft], [[true, true, true], ["done", "yes", ""], "1. done\n2. yes"],
      "...made anew: three text rows holding `done` and `yes` as typed answers, the draft unchanged");
    it().checklistTypes = ["step", "yesno", "yesno"]; draw(d, cx); await drain(cx);
    A.deepEqual([d.checkRows.fields, d.nextRow(it()), d.fieldsOf(d.resolve(d.viewStore()))], [[null, null, null], null, [d.answer]],
      "no text row: no field, the keyboard's first stop the answer field, Tab's ring the answer field alone");
    { const l = look(); A.deepEqual([l.tick, l.yes], [true, true], "...the draft read back by the new types"); }
    it().checklistTypes = ["step", "yesno", "text"]; d.setDraft(it(), "", cx); draw(d, cx); await drain(cx);
    // The source: one composer, used wherever the head is made from the rows; a TextareaState only for a text row.
    { const src = fs.readFileSync(path.join(MOD, "detail.js"), "utf8"), code = src.split("\n").filter((l) => !l.trim().startsWith("//")).join("\n");
      A.equal((code.match(/checklistHead\(/g) ?? []).length, 1, "detail.js composes the rows' head in one place (rowsHead)");
      A.match(src, /rowsHead\(rows\) \{\n    return checklistHead\(rows\.made, rows\.fields\.map\(\(f, i\) => \(f \? f\.value\(\) : rows\.values\[i\] \?\? ""\)\)\);/, "...from a text row's field or a step's and a yes-or-no's kept value");
      A.equal((code.match(/this\.rowsHead\(rows\)/g) ?? []).length, 3, "...called by a row's typing, unbreakRow and markRow");
      A.match(src, /if \(types\[i\] !== "text"\) return null;/, "makeRows: no TextareaState for a step's or a yes-or-no's row");
      A.match(src, /if \(!this\.setHead\(cur, head, cx\)\) \{ rows\.values\[i\] = checklistValues\(rows\.made, this\.fieldHead\)\[i\] \?\? ""/, "markRow writes through setHead; refused, the row back to what the head holds"); } }
  // A candidate's step and yes-or-no (A13): drawn, never clicked; a pick that came would not reach its draft.
  { const id = ids.A13, { d, cx } = await open(id, { width: 900 }), it = () => d.viewStore().item(id);
    it().checklist = ["Proof the dough overnight", "Is the oven at the staging kitchen gas?"]; it().checklistTypes = ["step", "yesno"]; draw(d, cx); await drain(cx); draw(d, cx);
    const m = UI().ids.get(`dt-check-${id}-0-mark`), y = UI().ids.get(`dt-check-${id}-1-yes`);
    A.deepEqual([m._role, m._h.on_click, y._h.on_click, m._label], ["check_box", undefined, undefined, W.STEP_WORDS.open], "a candidate's step and yes-or-no: drawn, no click");
    d.flash = ""; A.equal(d.pickRow(it(), 1, "yes", cx), false); A.equal(it().draft, undefined, "...nothing reaches its draft");
    A.equal(d.flash, W.unconfirmedNoAnswerWords(it()), "...said as a pick on its cards is"); }
  // ── the body keeps the field that has the keyboard in view (2026-12-09, Detail.md 17): each row a part of the body;
  // its focus (Tab, Shift-Tab, a click, the dialog opening) or its growth while it has the keyboard asks the next render
  // to reveal its part (ScrollHandle.scroll_to_item, this frame's index), once; nothing else scrolls the body ──
  { const id = by("A6").id, { d, cx } = await open(id, { width: 900 }), it = () => d.viewStore().item(id);
    const EIGHT = Array.from({ length: 8 }, (_, i) => `Line ${i + 1} of the bake, with words enough to read`);
    it().checklist = [...EIGHT]; d.setDraft(it(), "", cx); draw(d, cx); await drain(cx);
    const rows = () => d.checkRows.fields, to = () => [...d.leftScroll._to];
    const at = (eid) => ids_(UI().ids.get("dt-left")).indexOf(eid);
    const focus = (f) => { const n = cx.notified; f._on.focus({}, cx); return cx.notified - n; };
    const size = (eid, h) => { const n = cx.notified; UI().ids.get(eid)._h.on_size_change({ width: 400, height: h }, cx); return cx.notified - n; };
    draw(d, cx);
    A.equal(rows().length, 8, "eight rows made");
    A.deepEqual(ids_(UI().ids.get("dt-left")).slice(1, 9), EIGHT.map((_l, i) => `dt-check-${id}-${i}`), "each row a part of the body, in order (what scroll_to_item addresses)");
    A.ok(EIGHT.every((_l, i) => (UI().ids.get(`dt-check-${id}-${i}`)._calls ?? []).some(([k, v]) => k === "mt" && v === (i ? -12 : undefined)) || i === 0),
      "...each after the first pulled up over the body's gap (LEFT_GAP 12): one box");
    A.ok(EIGHT.every((_l, i) => typeof UI().ids.get(`dt-check-${id}-${i}`)._h.on_size_change === "function") && typeof UI().ids.get(`dt-answer-${id}`)._h.on_size_change === "function",
      "each row's size watched, and the answer field's part");
    A.deepEqual(to(), [], "opened and drawn: nothing asked of the body's scroll");
    // Its focus: the row's part revealed at the next render, once.
    A.equal(focus(rows()[6]), 1, "the seventh row's field takes the keyboard (a click): one redraw"); A.equal(d.reveal, rows()[6], "...a reveal asked for");
    A.deepEqual(to(), [], "...nothing scrolled from the handler itself");
    draw(d, cx); A.deepEqual(to(), [at(`dt-check-${id}-6`)], "the render: scroll_to_item of that row's part (its index in this frame's body)");
    A.equal(d.reveal, null, "...taken once"); draw(d, cx); A.equal(to().length, 1, "...a second render asks nothing more");
    // Tab and Shift-Tab: tabField focuses the next field; Herdr reports its focus; the render reveals it.
    { d.fieldOn = rows()[6]; d.command("tab", cx); await drain(cx); A.ok(rows()[7]._focused > 0, "Tab from the seventh row: the eighth focused");
      A.deepEqual(to().length, 1, "...nothing scrolled before Herdr reports the focus"); rows()[6]._on.blur({}, cx); focus(rows()[7]); draw(d, cx);
      A.equal(to().at(-1), at(`dt-check-${id}-7`), "...its focus reported: the eighth row revealed");
      d.command("tab", cx); await drain(cx); rows()[7]._on.blur({}, cx); focus(d.answer); draw(d, cx);
      A.equal(to().at(-1), at(`dt-answer-${id}`), "Tab from the last row: the answer field's part revealed");
      d.command("backtab", cx); await drain(cx); d.answer._on.blur({}, cx); focus(rows()[7]); draw(d, cx);
      A.equal(to().at(-1), at(`dt-check-${id}-7`), "Shift-Tab back: the last row revealed");
      rows()[7]._on.blur({}, cx); focus(rows()[0]); draw(d, cx); A.equal(to().at(-1), at(`dt-check-${id}-0`), "a click into the first row: it revealed (scroll_to_item leaves one wholly in view where it is)"); }
    // Its growth: a row's part taller than last measured while its field has the keyboard.
    { const n0 = to().length, row3 = `dt-check-${id}-3`;
      A.equal(size(row3, 56), 0, "a row's first size: noted, nothing asked"); draw(d, cx); A.equal(to().length, n0, "...nothing scrolled");
      A.equal(size(row3, 77), 0, "it grew while another field (the first row's) has the keyboard: nothing asked"); draw(d, cx); A.equal(to().length, n0);
      rows()[0]._on.blur({}, cx); focus(rows()[3]); draw(d, cx); A.equal(to().length, n0 + 1, "(its field takes the keyboard: revealed once)");
      A.equal(size(row3, 98), 1, "it grew (its text wrapped onto another row) while its field has the keyboard: one redraw"); A.equal(d.reveal, rows()[3]);
      draw(d, cx); A.deepEqual([to().length, to().at(-1)], [n0 + 2, at(row3)], "...its part revealed (its bottom edge brought into view)");
      A.equal(size(row3, 98), 0, "the same size again: nothing"); A.equal(size(row3, 77), 0, "smaller: nothing"); draw(d, cx); A.equal(to().length, n0 + 2, "...nothing scrolled");
      A.equal(size(row3, 77.4), 0, "less than a pixel more: nothing"); }
    // The answer field's part: its growth while it has the keyboard, the same.
    { const n0 = to().length, ans = `dt-answer-${id}`;
      A.equal(size(ans, 38), 0, "the answer field's first size: noted");
      rows()[3]._on.blur({}, cx); focus(d.answer); draw(d, cx); A.equal(to().length, n0 + 1, "(the answer field takes the keyboard: revealed once)");
      A.equal(size(ans, 59), 1, "it grew while it has the keyboard (typed past a row, or an image's chip under it)"); draw(d, cx);
      A.deepEqual([to().length, to().at(-1)], [n0 + 2, at(ans)], "...its part revealed");
      d.answer._on.blur({}, cx); A.equal(size(ans, 80), 0, "it grew with the keyboard gone (a whole draft written): nothing"); draw(d, cx); A.equal(to().length, n0 + 2); }
    // The index is the frame's own: a part added above the rows since the focus (the title's text in the body, when the
    // title is cut) moves it.
    { focus(rows()[5]); d.titleFit = { id, box: 48, text: 72 }; draw(d, cx);
      A.ok(UI().ids.has(`dt-sec-text-${id}`), "(the title cut: the text whole is the body's first part)");
      A.equal(to().at(-1), at(`dt-check-${id}-5`), "the row revealed by its index in the frame that draws it, past the added part"); A.equal(at(`dt-check-${id}-5`), 7);
      d.titleFit = null; rows()[5]._on.blur({}, cx); }
    // The rail shut (Detail.md 18; checked at the merge of 17 and 18): the rail and its toggle are outside the body (the
    // frame's first child, the header's first), so the index is the same as with the rail open, the title cut or not.
    { d.railShut = true; focus(rows()[5]); draw(d, cx);
      A.ok(!UI().ids.has("dt-rail") && UI().ids.has("dt-rail-toggle"), "(the rail shut, as a click leaves it: not drawn, its toggle in the header)");
      A.deepEqual([to().at(-1), at(`dt-check-${id}-5`)], [6, 6], "the rail shut: the row revealed by the same index as open (6: the quote line, then the rows)");
      rows()[5]._on.blur({}, cx); focus(rows()[5]); d.titleFit = { id, box: 48, text: 72 }; draw(d, cx);
      A.deepEqual([to().at(-1), at(`dt-check-${id}-5`)], [7, 7], "...and with the title cut (the text whole the body's first part): 7");
      d.titleFit = null; rows()[5]._on.blur({}, cx); d.railShut = null; draw(d, cx); A.ok(UI().ids.has("dt-rail"), "(the rail open again: its default for a rail of more)"); }
    // A move along the rail drops a reveal not yet drawn (the body opens at its top, as before); a field that is not this
    // ask's reveals nothing.
    { focus(rows()[2]); A.equal(d.reveal, rows()[2]); const n0 = to().length;
      d.step(1, cx); A.equal(d.reveal, null, "a move: the reveal dropped"); A.deepEqual(to().slice(n0), [0], "...the body asked only for its top (retarget, as before)");
      draw(d, cx); A.equal(to().length, n0 + 1, "...and nothing more drawn"); d.step(-1, cx); await drain(cx);
      d.reveal = { stale: true }; draw(d, cx); A.equal(d.reveal, null, "a field the ask does not have: dropped"); A.equal(to().length, n0 + 2, "...nothing revealed (only the move back's top)"); }
    // The source: the reveal's scroll_to_item is revealField's, called from render once, after the passage's.
    { const src = fs.readFileSync(path.join(MOD, "detail.js"), "utf8");
      A.equal((src.match(/this\.leftScroll\.scroll_to_item\(/g) ?? []).length, 3, "detail.js asks the body's scroll in three places: retarget's top, the passage, revealField");
      A.match(src, /revealField\(at, passage\) \{\n    if \(!this\.reveal\) return;\n    this\.reveal = null;\n    if \(passage \|\| !\(at >= 0\)\) return;\n    try \{ this\.leftScroll\.scroll_to_item\(at\); \}/, "revealField: once, dropped beside the passage's, only a part drawn");
      A.equal((src.match(/this\.revealField\(/g) ?? []).length, 1, "...called from one place (render)");
      A.match(src, /if \(passage\) \{ this\.scrolledTo = view; try \{ this\.leftScroll\.scroll_to_item\(body\.hitAt\);[^\n]*\n[^\n]*\n      this\.revealField\(body\.revealAt, passage\);/, "...right after the passage's");
      A.equal((src.match(/this\.reveal = state;/g) ?? []).length, 2, "a reveal asked for in two places: a focus (track) and a growth (fieldGrew)"); } }
  // The reply opened in the same frame as a focus (A15, whose passage the demo's turn holds): the marked passage's own
  // scroll goes first, and the reveal is dropped; a free ask's answer field revealed alone otherwise.
  { const id = ids.A15, { d, cx } = await open(id, { width: 900 }); draw(d, cx);
    d.answer._on.focus({}, cx); draw(d, cx);
    A.deepEqual(d.leftScroll._to, [], "A15: the opening's own focus of its answer field reveals nothing (the ask opens at its top)");
    d.answer._on.blur({}, cx); d.answer._on.focus({}, cx); draw(d, cx);
    const ans = ids_(UI().ids.get("dt-left")).indexOf(`dt-answer-${id}`);
    A.deepEqual(d.leftScroll._to, [ans], "A15: its answer field takes the keyboard again: its part revealed");
    d.answer._on.blur({}, cx); d.answer._on.focus({}, cx); click(`dt-reply-${id}`, cx); draw(d, cx);
    const hit = d.leftScroll._to.at(-1), msgAt = ids_(UI().ids.get("dt-left")).indexOf(`dt-answer-${id}`);
    A.equal(d.leftScroll._to.length, 2, "a focus and the reply opened in one frame: one scroll"); A.notEqual(hit, msgAt, "...the passage's, not the answer field's");
    A.equal(d.reveal, null, "...the reveal dropped"); }
  // A candidate's rows (A13): drawn, never typed in; its answer never written by them.
  { const id = ids.A13, { d, cx } = await open(id, { width: 900 }), it = () => d.viewStore().item(id);
    it().checklist = ["The oven's top temperature", "Gas or electric"]; draw(d, cx); await drain(cx);
    draw(d, cx);
    A.ok(rowsOf(id).length === 2 && !rowsTyped(id), "a candidate: its rows drawn, no field takes typing");
    A.ok(UI().ids.has(`dt-check-bar-${id}`), "...its segments under the title");
    A.deepEqual([d.checkFields(it()), d.fieldsOf(d.resolve(d.viewStore()))], [null, []], "...out of Tab's ring");
    d.checkRows.fields[0].set_value("250 °C"); d.checkRows.fields[0]._on.change({}, cx); A.equal(it().draft, undefined, "nothing reaches its draft from a row"); }
  // Close and reopen (live): the rows' answers and the words posted as one draft, handed to the panel; reopened, the rows
  // hold their answers, the field the words, the keyboard in the first empty row, nothing rewritten.
  { const live = JSON.parse(storeText), id = by("A6").id;
    const items = Array.isArray(live.items) ? live.items : Object.values(live.items ?? {});
    const rec = items.find((x) => x.id === id); rec.checklist = [...CKL];
    fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), JSON.stringify(live));
    reset({ files: { [`${APP}/AGENTS.md`]: "x" }, agents: agentsLive, terminals: [{ address: "t21", state: "live" }], panes: [{ terminal: "t21" }] });
    const { d, cx } = await open(id, { demo: false, width: 900 }), it = () => d.viewStore().item(id);
    A.equal(d.checkRows?.fields?.length, 4, "live: the rows made on open");
    A.ok(d.checkRows.fields[0]._focused > 0 && d.answer._focused === 0, "...the keyboard in the first empty row (the outlined one), not the answer field");
    d.checkRows.fields[0].set_value("250 °C"); d.checkRows.fields[0]._on.change({}, cx);
    d.checkRows.fields[2].set_value("Gas"); d.checkRows.fields[2]._on.change({}, cx);
    d.answer.set_value("and a stone"); d.answer._on.change({}, cx);
    A.equal(it().draft, "1. 250 °C\n3. Gas\nand a stone");
    d.close(); await d.release();
    A.equal(H().shared["ledgr.detail"].closed.drafts[id], "1. 250 °C\n3. Gas\nand a stone", "closed: the panel gets the whole draft");
    const ev = H().writes.map(([p, t]) => (p.includes("-act-") ? JSON.parse(t) : null)).filter((e) => e?.action === "draft" && e.item === id).at(-1);
    A.equal(ev?.arg, "1. 250 °C\n3. Gas\nand a stone", "...and the draft posted is whole");
    rec.draft = ev.arg;
    fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), JSON.stringify(live));
    reset({ files: { [`${APP}/AGENTS.md`]: "x" }, agents: agentsLive, terminals: [{ address: "t21", state: "live" }], panes: [{ terminal: "t21" }] });
    const again = await open(id, { demo: false, width: 900 });
    A.deepEqual([again.d.checkRows.fields.map((f) => f.value()), again.d.answer.value()], [["250 °C", "", "Gas", ""], "and a stone"], "reopened: the rows hold their answers, the field the words");
    A.ok(again.d.checkRows.fields[1]._focused > 0, "...the keyboard in the first empty row");
    draw(again.d, again.cx); A.equal(UI().ids.get(`dt-check-bar-${id}`)._label, "2 of 4 answered", "...the segments as the rows");
    // The dialog opening (Detail.md 17, changed the same day on the owner's word, "always open at the top please"):
    // Herdr reports the focus focusFirst gave, and nothing is revealed; the ask stays at its top.
    A.deepEqual(again.d.leftScroll._to, [], "(nothing scrolled before Herdr reports the focus)");
    again.d.checkRows.fields[1]._on.focus({}, again.cx); draw(again.d, again.cx);
    A.deepEqual(again.d.leftScroll._to, [], "...reported: the opening's own focus reveals nothing, the ask stays at its top");
    A.equal(again.d.fieldOn, again.d.checkRows.fields[1], "...the keyboard is still in the first empty row");
    // A later focus of the same row (Tab away and back, a click) reveals it, as any other does.
    again.d.checkRows.fields[1]._on.blur({}, again.cx); again.d.checkRows.fields[1]._on.focus({}, again.cx); draw(again.d, again.cx);
    A.deepEqual(again.d.leftScroll._to, [ids_(UI().ids.get("dt-left")).indexOf(`dt-check-${id}-1`)], "...a later focus of that row: revealed, once");
    again.d.close(); await again.d.release();
    A.equal(H().writes.filter(([p, t]) => p.includes("-act-") && JSON.parse(t).action === "draft").length, 0, "...and nothing rewritten by opening it");
    fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), storeText); }

  // ── an image in an answer (2026-11-23): a drop copied in by fs, the clipboard's PNG through the pinned call ──
  {
    const ATT = path.join(APP, "ledgr-data/attachments"), SRC = path.join(dir, "drops");
    fs.mkdirSync(SRC, { recursive: true });
    // A file of n bytes with a PNG's header for w × h pixels (the rest filler: only the header is read).
    const png = (n, w = 64, h = 48) => { const b = Buffer.alloc(Math.max(n, 33), 7); b.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
      b.writeUInt32BE(13, 8); b.write("IHDR", 12, "latin1"); b.writeUInt32BE(w, 16); b.writeUInt32BE(h, 20); return b; };
    // A JPEG's start: SOI, an APP0 of 16, then SOF0 with h × w.
    const jpeg = (w, h) => Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, ...Array(14).fill(0), 0xff, 0xc0, 0x00, 0x11, 0x08, h >> 8, h & 255, w >> 8, w & 255, 3, ...Array(12).fill(0)]);
    const put = (name, bytes) => { const p = path.join(SRC, name); fs.writeFileSync(p, bytes); return p; };
    const inAtt = () => (fs.existsSync(ATT) ? fs.readdirSync(ATT).sort() : []);
    const NAME = /^\d{8}-\d{6}-[0-9a-z]{6}\.(png|jpe?g|gif|webp)$/;
    const AT = await import(`${dir}/attach.js`), OP = await import(`${dir}/opener.js`);
    // attach.js, the pure parts.
    A.equal(AT.attachDir(), ATT); A.equal(AT.extOf("/a/B.JPEG"), "jpeg"); A.equal(AT.extOf("/a/b.heic"), null); A.equal(AT.extOf("/a/png"), null);
    A.match(AT.attachName("png", new Date(2026, 10, 23, 15, 1, 2), "a1b2c3"), /^20261123-150102-a1b2c3\.png$/);
    const P1 = `${ATT}/20261123-150102-a1b2c3.png`, L1 = `attached image (read this file): ${P1}`;
    A.equal(AT.withAttach("", P1), `${L1}\n`); A.equal(AT.withAttach("Yes.\n\n", P1), `Yes.\n${L1}\n`, "on a line of its own after the text, a line break after it (review 9.6)");
    A.deepEqual(AT.attachLines(`Yes.\n${L1}\n  ${L1}\nattached image (read this file): /tmp/x.png`), [{ path: P1, name: "20261123-150102-a1b2c3.png", at: 1 }, { path: P1, name: "20261123-150102-a1b2c3.png", at: 2 }],
      "ledgr's own files only (a path elsewhere is text)");
    A.deepEqual(AT.attachLines(`${L1} and the second one`).map((a) => a.path), [P1], "words typed after the path on its line do not unmake it (the match ends at the extension)");
    A.deepEqual(AT.attachLines(`${L1.slice(0, -4)}.pngx`), [], "...but a longer extension is no attachment's");
    A.equal(AT.withoutAttach(`Yes.\n${L1}`, P1), "Yes."); A.equal(AT.withoutAttach(`${L1}\nThen this.`, P1), "Then this."); A.equal(AT.withoutAttach("Yes.", P1), "Yes.");
    A.equal(AT.withoutAttach(`Yes.\n${L1}\n`, P1), "Yes.", "the line break added after it goes with it"); A.equal(AT.withoutAttach(`Yes.\n${L1} words\nMore.`, P1), "Yes.\nMore.");
    // A cut never leaves part of an attachment line (review 9.6).
    { const head = "x".repeat(3950);
      A.deepEqual(AT.cutDraft(`${head}\n${L1}`, 4000), { text: head, dropped: true }, "the cut inside an image's line: the line goes whole");
      A.deepEqual(AT.cutDraft(`${head}\n${L1} words`, 3951 + L1.length + 2), { text: head, dropped: true }, "...also inside the words after its path");
      A.deepEqual(AT.cutDraft(`${L1}\n${"y".repeat(4000)}`, 4000), { text: `${L1}\n${"y".repeat(4000 - L1.length - 1)}`, dropped: false }, "a cut in plain text after it: as before");
      A.deepEqual(AT.cutDraft("short", 4000), { text: "short", dropped: false }); }
    A.equal(AT.appRelative(P1), "ledgr-data/attachments/20261123-150102-a1b2c3.png", "image()'s path: relative to the app's folder");
    A.equal(AT.appRelative(P1, `${APP}/`), "ledgr-data/attachments/20261123-150102-a1b2c3.png", "an app folder with a trailing slash: the same (review 9.4)");
    A.equal(AT.appRelative(P1, "/"), null, "no app folder known: none");
    // The one normalisation (detailing.js appRoot) behind attachDir and opener.js clipDir: they agree.
    A.equal(AT.attachDir(), OP.clipDir(), "attachDir and clipDir agree");
    // Pixel sizes from the header: PNG and JPEG only; a thumbnail fitted in 112 × 72, both sides; none past 4,096.
    A.deepEqual(AT.imageDims(png(40, 64, 48)), { w: 64, h: 48, kind: "png" }); A.deepEqual(AT.imageDims(jpeg(640, 480)), { w: 640, h: 480, kind: "jpeg" });
    A.equal(AT.imageDims(Buffer.from("GIF89a....")), null, "a GIF: no thumbnail"); A.equal(AT.imageDims(null), null);
    A.deepEqual(AT.thumbSize({ w: 64, h: 48 }), { w: 96, h: 72 }); A.deepEqual(AT.thumbSize({ w: 1600, h: 400 }), { w: 112, h: 28 });
    A.equal(AT.thumbSize({ w: 1000, h: 5000 }), null, "over 4,096 a side: none"); A.equal(AT.thumbSize(null), null);
    A.equal(AT.appRelative("/elsewhere/x.png"), null); A.equal(AT.isOurs(P1), true); A.equal(AT.isOurs(`${ATT}/x.png`), false); A.equal(AT.isOurs(`${ATT}/sub/20261123-150102-a1b2c3.png`), false);
    A.equal(AT.sizeWords(300), "1 KiB"); A.equal(AT.sizeWords(3 * 1024 * 1024 + 300000), "3.3 MiB");
    // The answer sheet carries the line as the answer going on (confluence.js answerLines, unchanged).
    { const C = await import(`${dir}/confluence.js`); A.deepEqual(C.answerLines("A15", `Thursday.\n${L1}`), ["A15: Thursday.", `  ${L1}`], "the sheet: the line indented under the answer"); }

    fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), storeText);
    reset({ files: { [`${APP}/AGENTS.md`]: "x" } });
    const { d, cx } = await open(ids.A15, { demo: false, width: 900 });
    const id = ids.A15, it = () => d.viewStore().item(id);
    d.transcriptOk = () => true;   // Reader's transcript check uses Herdr's fs.exists (Node has none); not this test's
    d.setDraft(it(), "Thursday night.", cx);
    draw(d, cx);
    // 2026-12-08 (Detail.md 10.4): the attach control is an icon in the field's frame; the row under it holds chips only.
    A.ok(!UI().ids.has(`dt-att-row-${id}`) && holds(UI().ids.get(`dt-answer-frame-${id}`), `dt-att-paste-${id}`), "no image yet: no row under the field; the attach control in the field");
    A.ok(W.attachTip().includes("pasting or dropping an image file attaches it too") && UI().ids.get(`dt-att-paste-${id}`)._tip === W.attachTip(), "the attach control's tooltip: a paste or a drop attaches, whichever way the image arrives");
    const frame = UI().ids.get(`dt-answer-frame-${id}`); A.ok(frame._h.on_drop, "the frame takes a drop");
    // A drop: copied in (bytes equal), its line at the end of the draft and in the box, the row shows it.
    const s1 = put("shot one.png", png(300));
    frame._h.on_drop({ paths: [s1] }, cx); A.match(d.flash, /^Copying the image into ledgr-data\/attachments\//);
    await drain(cx);
    let files_ = inAtt(); A.equal(files_.length, 1); A.match(files_[0], NAME, "named <yyyymmdd>-<hhmmss>-<rand6>.png");
    const c1 = path.join(ATT, files_[0]);
    A.deepEqual(fs.readFileSync(c1), fs.readFileSync(s1), "the copy's bytes are the file's");
    A.equal(it().draft, `Thursday night.\nattached image (read this file): ${c1}\n`, "the line at the end of the draft, a line break after it");
    A.equal(d.answer.value(), it().draft, "...and in the box");
    A.equal(d.flash, W.ATTACH_WORDS.attached(files_[0], "Ask 15"));
    A.ok(d.drafts.get(id), "the draft posted as typing is (Reader typeDraft)");
    draw(d, cx);
    A.ok(texts(UI().ids.get(`dt-att-${id}-0`)).includes(files_[0]), "its chip: the name");
    const th = UI().ids.get(`dt-att-th-${id}-0`)?._kids?.[0];
    A.equal(th?._kind, "image"); A.equal(th?._src, `ledgr-data/attachments/${files_[0]}`, "the thumbnail: image() of the app-relative path");
    A.equal(th?._wpx, 96); A.equal(th?._hpx, 72, "both sides set: 64 × 48 fitted in 112 × 72 (review 9.7)");
    A.equal(UI().ids.get(`dt-att-th-${id}-0`)._wpx, 96, "its frame the same size");
    // Typing after it starts a new line; words typed onto its line keep it (review 9.6).
    d.answer.set_value(`${it().draft}And one more thing.`); d.answer._on.change({}, cx);
    A.equal(AT.attachLines(it().draft).length, 1, "typed after it: on the next line, the line kept");
    d.answer.set_value(it().draft.replace(`${c1}\n`, `${c1} (the second screen)\n`)); d.answer._on.change({}, cx); draw(d, cx);
    A.equal(AT.attachLines(it().draft).length, 1, "words on its line: still an image"); A.ok(UI().ids.has(`dt-att-${id}-0`), "...its chip kept");
    d.setDraft(it(), `Thursday night.\nattached image (read this file): ${c1}\n`, cx); draw(d, cx);
    // Thumbnails off, or a file over 2 MiB: the chip alone.
    d.cfg = { ...d.cfg, ui: { ...(d.cfg?.ui ?? {}), attachmentThumbs: false } }; draw(d, cx);
    A.ok(UI().ids.has(`dt-att-${id}-0`) && !UI().ids.has(`dt-att-th-${id}-0`), "ui.attachmentThumbs false: no thumbnail");
    d.cfg = { ...d.cfg, ui: { ...(d.cfg?.ui ?? {}), attachmentThumbs: true } };
    d.attachInfo.set(c1, { size: 3 * 1024 * 1024, dims: { w: 64, h: 48 }, gone: false }); draw(d, cx);
    A.ok(!UI().ids.has(`dt-att-th-${id}-0`) && texts(UI().ids.get(`dt-att-${id}-0`)).includes("3 MiB"), "over 2 MiB: no thumbnail, its size said");
    d.attachInfo.set(c1, { size: 300, dims: { w: 600, h: 4200 }, gone: false }); draw(d, cx);
    A.ok(!UI().ids.has(`dt-att-th-${id}-0`), "a tall capture over 4,096 pixels: no thumbnail");
    d.attachInfo.set(c1, { size: 300, dims: null, gone: false }); draw(d, cx);
    A.ok(!UI().ids.has(`dt-att-th-${id}-0`), "no PNG or JPEG header read: no thumbnail");
    d.attachInfo.delete(c1); draw(d, cx); await drain(cx); draw(d, cx);
    A.deepEqual(d.attachInfo.get(c1), { size: 300, dims: { w: 64, h: 48, kind: "png" }, gone: false }, "a file not attached here: its size and header read once (from a timer)");
    A.ok(UI().ids.has(`dt-att-th-${id}-0`));
    // Refusals: nothing written for any of them.
    const refuse = async (p, re, why) => { const before = inAtt(); UI().ids.get(`dt-answer-frame-${id}`)._h.on_drop({ paths: [p] }, cx); await drain(cx); draw(d, cx);
      A.match(d.flash, re, why); A.deepEqual(inAtt(), before, `${why}: nothing written`); };
    await refuse(put("notes.txt", "hi"), /^notes\.txt not attached: ledgr takes png, jpg, gif and webp images/, "not an image by its name");
    await refuse(put("big.png", Buffer.alloc(8 * 1024 * 1024 + 1)), /^big\.png not attached: it is 8,388,609 bytes, over the 8 MiB an image may be\.$/, "over 8 MiB");
    await refuse(put("empty.png", Buffer.alloc(0)), /^empty\.png not attached: the file is empty\.$/, "an empty file");
    await refuse(path.join(SRC, "gone.png"), /^gone\.png not attached: it could not be read \(/, "a file that cannot be read");
    // Three more in one drop (four in all), then the fifth.
    frame._h.on_drop({ paths: [put("a.jpg", png(10)), put("b.gif", png(11)), put("c.webp", png(12))] }, cx); await drain(cx);
    A.equal(AT.attachLines(it().draft).length, 4, "four attached"); A.equal(inAtt().length, 4);
    A.equal(d.flash.split(" attached to Ask 15").length - 1, 3, "the status line says what became of each");
    await refuse(put("d.png", png(13)), /^d\.png not attached: an answer takes at most 4 images\.$/, "the fifth");
    // The answer's room: no file for an image whose line would pass 4,000 characters.
    const keep = it().draft; d.setDraft(it(), "x".repeat(3990), cx);
    await refuse(put("e.png", png(14)), /^e\.png not attached: the answer would pass 4,000 characters\.$/, "no room left in the answer");
    d.setDraft(it(), keep, cx); draw(d, cx);
    // The box's own cut never leaves part of an image's line: it goes whole, and the status line says so.
    { const long = `${"x".repeat(3990)}\nattached image (read this file): ${c1}`;
      d.answer.set_value(long); d.answer._on.change({}, cx);
      A.equal(d.answer.value(), "x".repeat(3990), "the cut reached the image's line: the line went whole"); A.match(d.flash, /the image line it reached was taken out whole/);
      d.setDraft(it(), keep, cx); draw(d, cx); }
    // One at a time; a flag older than a minute holds nothing back (review 9.5).
    d.attaching = { id, at: Date.now() };
    UI().ids.get(`dt-answer-frame-${id}`)._h.on_drop({ paths: [put("f.png", png(15))] }, cx); A.equal(d.flash, W.ATTACH_WORDS.busy, "a drop while one is attached: busy");
    H().execs = []; d.pasteImage(id, cx); A.equal(d.flash, W.ATTACH_WORDS.busy, "a paste too"); A.deepEqual(H().execs, [], "...nothing run");
    d.attaching = { id, at: Date.now() - 61000 }; A.equal(d.attachBusy(), false, "a minute old: stale");
    H().execFn = () => ({ code: 1, stdout: "", stderr: "execution error: Error: Error: no image on the clipboard (-2700)" });
    { const four = it().draft; d.setDraft(it(), "Thursday night.", cx);
      d.pasteImage(id, cx); A.equal(d.flash, W.ATTACH_WORDS.reading, "...the paste runs"); await drain(cx); A.equal(d.attaching, null); H().execFn = null;
      d.setDraft(it(), four, cx); }
    // Remove: the line out, the file kept; Reveal: open -R through the status line's reveal.
    const firstPath = AT.attachLines(it().draft)[0].path;
    draw(d, cx); click(`dt-att-rm-${id}-0`, cx);
    A.ok(!it().draft.includes(firstPath) && it().draft.startsWith("Thursday night."), "Remove: its line out of the draft"); A.ok(fs.existsSync(firstPath), "...the file stays");
    A.equal(d.flash, W.ATTACH_WORDS.removed(path.basename(firstPath)));
    draw(d, cx); H().execs = []; click(`dt-att-rev-${id}-0`, cx); await drain(cx);
    A.deepEqual(H().execs[0]?.slice(0, 2), ["open", ["-R", AT.attachLines(it().draft)[0].path]], "Reveal in Finder: open -R");

    // The clipboard (the owner's pinned exception): paste_other and Paste image run the one call; what it writes is named.
    let ran = [];
    const clip = (fn) => { H().execFn = (cmd, args, o) => { ran.push([cmd, args, o]); return fn(args); }; };
    d.setDraft(it(), "See the screenshot.", cx); draw(d, cx); ran = [];
    clip((args) => { fs.writeFileSync(args[4], png(222)); return { code: 0, stdout: '{"how":"converted","bytes":222}\n', stderr: "" }; });
    d.answer._on.paste_other({}, cx); A.equal(d.flash, W.ATTACH_WORDS.reading); await drain(cx);
    A.equal(ran.length, 1, "⌘V with an image and no text: one run");
    A.deepEqual(ran[0][0], "/usr/bin/osascript"); A.deepEqual(ran[0][1].slice(0, 4), ["-l", "JavaScript", "-e", OP.CLIP_SCRIPT]);
    A.equal(ran[0][1].length, 6, "the path and the limit, no pasteboard name"); A.equal(ran[0][1][5], String(8 * 1024 * 1024)); A.deepEqual(ran[0][2], { timeout: 5000 });
    const out = ran[0][1][4]; A.equal(path.dirname(out), ATT); A.match(path.basename(out), /^\d{8}-\d{6}-[0-9a-z]{6}\.png$/);
    A.equal(it().draft, `See the screenshot.\nattached image (read this file): ${out}\n`, "the PNG named in the answer");
    A.equal(d.flash, W.ATTACH_WORDS.attached(path.basename(out), "Ask 15", "converted to PNG"));
    draw(d, cx); await drain(cx); draw(d, cx); A.ok(UI().ids.has(`dt-att-th-${id}-0`), "its thumbnail (222 bytes, its header read)");
    // Paste image in the row: the same call (a clipboard holding text and an image fires no paste_other).
    ran = []; clip((args) => { fs.writeFileSync(args[4], png(50)); return { code: 0, stdout: '{"how":"png","bytes":50}', stderr: "" }; });
    click(`dt-att-paste-${id}`, cx); await drain(cx); A.equal(ran.length, 1, "Paste image: the same one run"); A.equal(AT.attachLines(it().draft).length, 2);
    A.equal(d.flash, W.ATTACH_WORDS.attached(path.basename(ran[0][1][4]), "Ask 15"));
    // No image, too large, failed: their words, nothing named.
    const draftNow = it().draft;
    for (const [res, words] of [[{ code: 1, stdout: "", stderr: "execution error: Error: Error: no image on the clipboard (-2700)" }, W.ATTACH_WORDS.noImage],
      [{ code: 1, stdout: "", stderr: "execution error: Error: Error: too large: 9437184 bytes (-2700)" }, W.ATTACH_WORDS.clipLarge("9 MiB", "8 MiB")],
      [{ code: 1, stdout: "", stderr: "execution error: Error: Error: the file could not be written (it is there already, or its folder is not) (-2700)" },
        W.ATTACH_WORDS.clipFailed("the file could not be written (it is there already, or its folder is not)")]]) {
      clip(() => res); d.pasteImage(id, cx); await drain(cx);
      A.equal(d.flash, words); A.equal(it().draft, draftNow, "nothing named");
    }
    // A write that failed part way and left a file: said, never named, never deleted.
    clip((args) => { fs.writeFileSync(args[4], "part"); return { code: 1, stdout: "", stderr: "execution error: Error: Error: the file could not be written (it is there already, or its folder is not) (-2700)" }; });
    d.pasteImage(id, cx); await drain(cx);
    A.equal(d.flash, `${W.ATTACH_WORDS.clipFailed("the file could not be written (it is there already, or its folder is not)")} ${W.ATTACH_WORDS.partial(path.basename(ran.at(-1)[1][4]))}`, "a partial file: said");
    A.ok(fs.existsSync(ran.at(-1)[1][4]) && it().draft === draftNow, "...kept, not named");
    clip(() => { throw new Error("timed out"); }); d.pasteImage(id, cx); await drain(cx);
    A.equal(d.flash, W.ATTACH_WORDS.clipFailed("the clipboard reader did not finish within 5 s"), "a timeout"); A.equal(d.attaching, null, "...and the next may run");
    // A run that never comes back (a host call left pending): bounded at 8 s (within), the next may run (review 9.5).
    { const cx2 = mkcx(); cx2.timer.after = (ms, f) => { cx2.timers.push([ms, f]); return { cancel() {} }; };
      clip(() => new Promise(() => {})); d.pasteImage(id, cx2); await drain(cx2, 9000);
      A.equal(d.flash, W.ATTACH_WORDS.clipFailed("it did not finish within 8 s"), "a run that never answers: said after 8 s"); A.equal(d.attaching, null, "...the row free again"); }
    // Already at four: refused before anything runs.
    d.setDraft(it(), draftNow, cx);
    while (AT.attachLines(it().draft).length < 4) d.setDraft(it(), AT.withAttach(it().draft, c1), cx);
    ran = []; d.pasteImage(id, cx); A.equal(d.flash, "The image on the clipboard not attached: an answer takes at most 4 images."); A.deepEqual(ran, [], "the fifth: nothing run");
    d.setDraft(it(), "x".repeat(3990), cx); ran = []; d.pasteImage(id, cx);
    A.equal(d.flash, "The image on the clipboard not attached: the answer would pass 4,000 characters."); A.deepEqual(ran, [], "no room: nothing run");
    // The seam refuses a path that is not ledgr's, or an ask no longer open.
    A.equal(d.attachWritten(id, "/tmp/x.png", cx), W.ATTACH_WORDS.notOurs("/tmp/x.png"));
    it().status = "resolved"; A.equal(d.attachWritten(id, c1, cx), W.ATTACH_WORDS.closed(path.basename(c1))); d.pasteImage(id, cx); A.match(d.flash, /no longer open/);
    H().execFn = null;
    // Nothing under attachments/ was ever removed or written over: every file written is still there.
    A.ok(inAtt().length >= 6 && inAtt().every((f) => NAME.test(f)), "every file kept, each a name of ledgr's shape");
  }
  // ── an image that reaches the box as its file's path (2026-11-23, the live check: a capture tool's clipboard and
  // a drop on the text both insert the file's path as text) ──
  {
    const ATT = path.join(APP, "ledgr-data/attachments"), SRC = path.join(dir, "shots", "media_x");
    fs.mkdirSync(SRC, { recursive: true });
    const png = (n, w = 64, h = 48) => { const b = Buffer.alloc(Math.max(n, 33), 7); b.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
      b.writeUInt32BE(13, 8); b.write("IHDR", 12, "latin1"); b.writeUInt32BE(w, 16); b.writeUInt32BE(h, 20); return b; };
    const put = (name, bytes) => { const p = path.join(SRC, name); fs.writeFileSync(p, bytes); return p; };
    const inAtt = () => (fs.existsSync(ATT) ? fs.readdirSync(ATT).sort() : []);
    const AT = await import(`${dir}/attach.js`);
    const LEAD = "attached image (read this file): ";
    // The pure rule: what one change inserted, and the lines that are an image's path and came whole in it.
    A.deepEqual(AT.insertedSpan("abc", "abXYc"), { start: 2, end: 4 }); A.deepEqual(AT.insertedSpan("ab", "abc"), { start: 2, end: 3 });
    A.equal(AT.pathOf("  /a/b c.png "), "/a/b c.png"); A.equal(AT.pathOf("file:///a/b%20c.PNG"), "/a/b c.PNG"); A.equal(AT.pathOf("file://localhost/a/x.png"), "/a/x.png");
    A.equal(AT.pathOf("a/b.png"), null); A.equal(AT.pathOf("//srv/x.png"), null); A.equal(AT.pathOf("file:///a/%E0%A4%A.png"), null, "a bad escape: none");
    A.deepEqual(AT.pastedPaths("Hi", "Hi\n/x/y.png").map((f) => f.src), ["/x/y.png"]);
    A.deepEqual(AT.pastedPaths("Hi\n/x/y.pn", "Hi\n/x/y.png"), [], "the last key of a typed path: never");
    A.deepEqual(AT.pastedPaths("", "See /x/y.png here"), [], "a path inside a pasted sentence: text");
    A.deepEqual(AT.pastedPaths("Here it is: ", "Here it is: /x/a b.png"), [{ raw: "Here it is: /x/a b.png", text: "/x/a b.png", at: 0, src: "/x/a b.png", ext: "png" }],
      "a path pasted alone at the end of a line of words: taken (the paste was exactly a path)");
    A.deepEqual(AT.pastedPaths("", "/x/notes.md"), [], "not an image: plain text, nothing said");
    A.deepEqual(AT.pastedPaths("", "/x/y.HEIC").map((f) => [f.src, f.ext]), [["/x/y.HEIC", null]], "an image ledgr does not take: found, to be said");
    A.deepEqual(AT.pastedPaths("", `${ATT}/20261123-150102-a1b2c3.png`), [], "already in attachments/: left alone");
    A.deepEqual(AT.pastedPaths("/x/y.png", "/x/y.png\n/x/y.png"), [{ raw: "/x/y.png", text: "/x/y.png", at: 1, src: "/x/y.png", ext: "png" }], "only what this change inserted (the second line)");
    { const f = AT.pastedPaths("/x/y.png", "/x/y.png\n/x/y.png")[0];
      A.equal(AT.withAttachAt("/x/y.png\n/x/y.png", f, "/A/p.png"), "/x/y.png\nattached image (read this file): /A/p.png\n", "the line it arrived on is the one replaced"); }
    { const f = AT.pastedPaths("Here it is: ", "Here it is: /x/a b.png")[0];
      A.equal(AT.withAttachAt("Here it is: /x/a b.png", f, "/A/p.png"), "Here it is:\nattached image (read this file): /A/p.png\n", "mid-line: the words keep their line, the attachment line its own");
      A.equal(AT.withAttachAt("Here it is: /x/a b.png and more", { ...f, raw: "Here it is: /x/a b.png and more" }, "/A/p.png"), "Here it is:\nattached image (read this file): /A/p.png\nand more");
      A.equal(AT.withoutRaw("Here it is: /x/a b.png", f), "Here it is:"); A.equal(AT.withAttachAt("changed", f, "/A/p.png"), null, "the line changed: none"); }

    fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), storeText);
    reset({ files: { [`${APP}/AGENTS.md`]: "x" } });
    const { d, cx } = await open(by("A6").id, { demo: false, width: 900 });
    const id = by("A6").id, it = () => d.viewStore().item(id);
    d.transcriptOk = () => true;
    const type = (v) => { d.answer.set_value(v); d.answer._on.change({}, cx); };
    const lines = () => AT.attachLines(it().draft);
    // A capture tool's paste: one line, its path with spaces. It becomes the attachment line and a chip.
    const shot = put("CleanShot 2026-11-23 at 4.09.28 PM.png", png(500));
    d.setDraft(it(), "Here it is:", cx);
    const n0 = inAtt().length;
    type(`Here it is:\n${shot}`); A.equal(d.flash, W.ATTACH_WORDS.copying(1)); await drain(cx);
    A.equal(inAtt().length, n0 + 1, "copied into attachments/");
    A.equal(lines().length, 1); const c1 = lines()[0].path;
    A.deepEqual(fs.readFileSync(c1), fs.readFileSync(shot), "byte for byte");
    A.equal(it().draft, `Here it is:\n${LEAD}${c1}\n`, "its raw line replaced by the attachment line, a line break after it; the rest as it was");
    A.equal(d.answer.value(), it().draft, "...and in the box");
    A.equal(d.flash, W.ATTACH_WORDS.attached(path.basename(c1), "Ask 6", "from its path"));
    draw(d, cx); A.ok(UI().ids.has(`dt-att-${id}-0`) && UI().ids.has(`dt-att-th-${id}-0`), "its chip and thumbnail");
    // Pasted at the end of a line of words: the words keep their line.
    { const sm = put("mid line.png", png(77)); d.setDraft(it(), "Look: ", cx); type(`Look: ${sm}`); await drain(cx);
      const l = lines(); A.equal(l.length, 1); A.equal(it().draft, `Look:\n${LEAD}${l[0].path}\n`, "a path pasted after words on a line: taken, the words kept"); }
    // Pasted mid-text, the caret right after the path (2026-12-08, chartr P-0015): once the copy is in, the caret stands
    // right after the attachment line's line break, before the words that followed, never at the start of the field.
    { const sp = put("caret shot.png", png(78)); d.setDraft(it(), "Before.\nAfter.", cx);
      const v = `Before.\n${sp}\nAfter.`; d.answer.set_value(v); d.answer.set_selected_range({ start: `Before.\n${sp}`.length, end: `Before.\n${sp}`.length });
      d.answer._on.change({}, cx); await drain(cx);
      const l = lines(); A.equal(l.length, 1, "a path pasted mid-text: taken in");
      A.deepEqual([d.answer.value(), d.answer.selected_range()], [`Before.\n${LEAD}${l[0].path}\nAfter.`, { start: `Before.\n${LEAD}${l[0].path}\n`.length, end: `Before.\n${LEAD}${l[0].path}\n`.length }],
        "...the caret right after its line's line break"); }
    // Typed one character at a time: stays text.
    d.setDraft(it(), "", cx); const n1 = inAtt().length;
    let acc = ""; for (const ch of shot) { acc += ch; type(acc); } await drain(cx);
    A.equal(it().draft, shot, "a path typed by hand stays as typed"); A.equal(inAtt().length, n1, "nothing copied"); A.equal(lines().length, 0);
    // A file:// URL.
    d.setDraft(it(), "", cx);
    type(`file://${encodeURI(shot)}`); await drain(cx);
    A.equal(lines().length, 1, "a file:// URL, percent-decoded: taken"); A.equal(it().draft, `${LEAD}${lines()[0].path}\n`);
    // Two paths in one paste, in order; a path among other pasted text on a line of its own.
    const a2 = put("one.png", png(40)), b2 = put("two.jpg", png(41));
    d.setDraft(it(), "Start.", cx);
    type(`Start.\nLook at these:\n${a2}\nand\n${b2}\nthanks`); await drain(cx);
    const two = lines(); A.equal(two.length, 2, "two paths: two attachments"); A.match(two[0].name, /\.png$/); A.match(two[1].name, /\.jpg$/, "in order");
    A.equal(it().draft, `Start.\nLook at these:\n${LEAD}${two[0].path}\nand\n${LEAD}${two[1].path}\nthanks`, "every other line as it was");
    // The same file by a drop on the frame and by its path in the text within a second: one attachment.
    d.setDraft(it(), "", cx); draw(d, cx);
    const s3 = put("both ways.png", png(42)), n3 = inAtt().length;
    UI().ids.get(`dt-answer-frame-${id}`)._h.on_drop({ paths: [s3] }, cx); type(s3); await drain(cx);
    A.equal(inAtt().length, n3 + 1, "drop then text: one copy"); A.equal(lines().length, 1, "...one attachment"); A.ok(!it().draft.includes(s3), "...and the raw path gone");
    d.setDraft(it(), "", cx); draw(d, cx);
    const s4 = put("text first.png", png(43)), n4 = inAtt().length;
    type(s4); UI().ids.get(`dt-answer-frame-${id}`)._h.on_drop({ paths: [s4] }, cx); await drain(cx);
    A.equal(inAtt().length, n4 + 1, "text then drop: one copy"); A.equal(lines().length, 1, "...one attachment"); A.ok(!it().draft.includes(s4));
    d.setDraft(it(), "", cx); draw(d, cx);
    const s5 = put("drop done.png", png(44)), n5 = inAtt().length;
    UI().ids.get(`dt-answer-frame-${id}`)._h.on_drop({ paths: [s5] }, cx); await drain(cx); type(`${it().draft}${s5}`); await drain(cx);
    A.equal(inAtt().length, n5 + 1, "the drop done first, its path in the text after: one copy"); A.equal(lines().length, 1); A.ok(!it().draft.includes(s5), "...the raw path taken out");
    // Refusals: the raw path stays and the status line says why.
    const stays = async (p, re, why) => { d.setDraft(it(), "", cx); const n = inAtt().length; type(p); await drain(cx);
      A.equal(it().draft, p, `${why}: the path stays as text`); A.equal(inAtt().length, n, `${why}: nothing copied`); A.match(d.flash, re, why);
      A.ok(d.flash.endsWith("its path stays in the answer as text, which the agent can read."), `${why}: it says the path stays`); };
    await stays(path.join(SRC, "gone.png"), /^gone\.png not attached: it could not be read \(/, "a file that cannot be read");
    await stays(put("huge.png", Buffer.alloc(8 * 1024 * 1024 + 1)), /^huge\.png not attached: it is 8,388,609 bytes, over the 8 MiB an image may be/, "over 8 MiB");
    await stays(put("photo.heic", png(45)), /^photo\.heic not attached: ledgr takes png, jpg, gif and webp images/, "an image type ledgr does not take");
    { d.setDraft(it(), "", cx); for (const f of ["f1.png", "f2.png", "f3.png", "f4.png"]) { type(`${it().draft}${put(f, png(46))}`); await drain(cx); }
      A.equal(lines().length, 4, "four taken one paste at a time");
      const fifth = put("f5.png", png(47)), before5 = it().draft, n = inAtt().length; type(`${before5}${fifth}`); await drain(cx);
      A.equal(it().draft, `${before5}${fifth}`, "the fifth: its path stays"); A.equal(inAtt().length, n); A.match(d.flash, /^f5\.png not attached: an answer takes at most 4 images; its path stays/); }
    { d.setDraft(it(), "x".repeat(3900), cx); const p6 = put("room.png", png(48)), n = inAtt().length; type(`${"x".repeat(3900)}\n${p6}`); await drain(cx);
      A.equal(it().draft, `${"x".repeat(3900)}\n${p6}`, "no room for the attachment line: the path stays"); A.equal(inAtt().length, n);
      A.match(d.flash, /^room\.png not attached: the answer would pass 4,000 characters; its path stays/); }
    // Busy: another attach running; the path stays, said.
    d.setDraft(it(), "", cx); d.attaching = { id, at: Date.now() }; const p7 = put("busy.png", png(49)); type(p7);
    A.equal(it().draft, p7); A.match(d.flash, /^busy\.png: An image is still being attached; try again when it is done; its path stays/); d.attaching = null;
    // Never the clipboard's reader, never a process.
    A.deepEqual((H().execs ?? []).filter(([c]) => c === "/usr/bin/osascript"), [], "the path route runs nothing");

    // With a card picked (2026-12-08, chartr P-0007, Detail.md 13): a drop and a path pasted into the field each become an
    // attachment line in the field's text, the card's line kept first; the store, the copy and the line as before.
    fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), storeText);
    reset({ files: { [`${APP}/AGENTS.md`]: "x" } });
    { const { d, cx } = await open(ids.A15, { demo: false, width: 900 }), id = ids.A15, it = () => d.viewStore().item(id);
      d.transcriptOk = () => true;
      draw(d, cx); click(`dt-card-${id}-1`, cx); A.deepEqual([it().draft, d.answer.value()], ["Thursday night", ""], "a card picked, nothing typed");
      const n = inAtt().length, s1 = put("with a card.png", png(60));
      draw(d, cx); UI().ids.get(`dt-answer-frame-${id}`)._h.on_drop({ paths: [s1] }, cx); await drain(cx);
      const l1 = AT.attachLines(it().draft); A.equal(l1.length, 1); A.equal(inAtt().length, n + 1, "dropped: copied in");
      A.deepEqual([it().draft, d.answer.value(), d.answerHead(it())], [`Thursday night\n${LEAD}${l1[0].path}\n`, `${LEAD}${l1[0].path}\n`, "Thursday night"],
        "a drop with a card picked: its line in the field, under the card's");
      // Its path pasted into the field (the textarea inserts a capture's path): taken in, the card kept.
      const s2 = put("pasted with a card.png", png(61));
      d.answer.set_value(`${d.answer.value()}${s2}`); d.answer._on.change({}, cx); await drain(cx);
      const l2 = AT.attachLines(it().draft); A.equal(l2.length, 2, "a path pasted with a card picked: taken in");
      A.deepEqual([it().draft, d.answer.value()], [`Thursday night\n${LEAD}${l1[0].path}\n${LEAD}${l2[1].path}\n`, `${LEAD}${l1[0].path}\n${LEAD}${l2[1].path}\n`], "...its line in place of the path, the card's line first");
      // A path pasted into an empty field under a card (the change inserts the line break the card's line takes too).
      d.setDraft(it(), "", cx); draw(d, cx); click(`dt-card-${id}-0`, cx);
      const s3 = put("under the card.png", png(62)); d.answer.set_value(s3); d.answer._on.change({}, cx); await drain(cx);
      const l3 = AT.attachLines(it().draft); A.equal(l3.length, 1, "a path pasted into an empty field under a card: taken in");
      A.deepEqual([it().draft, d.answer.value(), d.answerHead(it())], [`Tonight, after the deploy\n${LEAD}${l3[0].path}\n`, `${LEAD}${l3[0].path}\n`, "Tonight, after the deploy"], "...the card kept");
      draw(d, cx); click(`dt-att-rm-${id}-0`, cx); A.deepEqual([it().draft, d.answer.value()], ["Tonight, after the deploy", ""], "Remove: the card alone again");
      d.close(); await d.release(); }
  }
  // The demo: a path pasted copies nothing and says so; the path stays.
  reset({ files: { [`${APP}/AGENTS.md`]: "x" } });
  { const { d, cx } = await open(ids.A15, { width: 900 }); draw(d, cx);
    const it = d.viewStore().item(ids.A15), v = `${it.draft ?? ""}\n/Users/x/Shots/CleanShot 1.png`;
    d.answer.set_value(v); d.answer._on.change({}, cx); await drain(cx);
    A.equal(d.flash, W.ATTACH_WORDS.demoPath("CleanShot 1.png")); A.equal(d.viewStore().item(ids.A15).draft, v, "the demo: the path stays as text"); }
  // The demo: nothing copied, nothing run, it says so.
  reset({ files: { [`${APP}/AGENTS.md`]: "x" } });
  { const { d, cx } = await open(ids.A15, { width: 900 }); draw(d, cx); H().execs = [];
    UI().ids.get(`dt-answer-frame-${ids.A15}`)._h.on_drop({ paths: ["/tmp/shot.png"] }, cx);
    A.equal(d.flash, W.ATTACH_WORDS.demo("shot.png")); d.answer._on.paste_other({}, cx); A.equal(d.flash, W.ATTACH_WORDS.demo("The image on the clipboard"));
    await drain(cx); A.deepEqual(H().execs ?? [], [], "the demo runs nothing"); A.ok(!String(d.viewStore().item(ids.A15).draft ?? "").includes("attached image"), "...and names nothing"); }

  // ── next and previous (2026-11-11; for an ask, its rail since 2026-12-08): an ask's are the asks of the panel's list
  // in its order (every turn's since 2026-12-10, Detail.md 19; its turn's group before), the rest keep their lane; in
  // place, no wrap ──
  const railPos = (d) => { const st = d.viewStore(), m = d.railModel(st, d.resolve(st)); return `${m.at} of ${m.of}`; };
  reset({ files: { [`${APP}/AGENTS.md`]: "x" } });
  { const { d, cx } = await open(ids.A15);
    // A12 below the threshold (2026-12-07: the demo's A13 is a candidate in its own fold and A14 a lapsed one in
    // CLOSED, so turn 17 has no suggestion of its own): in the below-threshold fold, not on the list's rail.
    d.viewStore().item(by("A12").id).level = "optional";
    // The rail is ASKED OF YOU's one list (2026-12-10): the cards first (turn 17's A6 and A15), then the rest, turn 17's
    // then turn 12's A3 (two days old and counted, in the same lane: Asks.md 7.1), which a turn's group kept off it
    // before (and until 2026-12-08 ⌘↓ went on to it).
    const order = ["A6", "A15", "A5", "A7", "A8", "A9", "A10", "A11", "A3"].map((h) => by(h).id);
    draw(d, cx);
    A.deepEqual(ids_(UI().ids.get("dt-rail-list")), order.map((x) => `dt-rail-${x}`), "the rail: the list's asks in the panel's order, the cards first, then turn 17's and turn 12's A3; the suggestion A12 not on it");
    A.equal(railPos(d), "2 of 9", "A15 is the second of 9 (the suggestion A12, the candidate A13 and the lapsed A14 are not on it)");
    A.ok(UI().ids.get(`dt-rail-${by("A3").id}`)._tip.includes("turn 12") && UI().ids.get(`dt-rail-${ids.A15}`)._tip.includes("turn 17"), "each entry's tooltip names its turn");
    A.ok(UI().ids.get("dt-prev")._h.on_click && UI().ids.get("dt-next")._h.on_click, "the footer's previous and next both live in the middle");
    click("dt-prev", cx); A.equal(d.target.id, order[0], "previous: Ask 6");
    draw(d, cx); A.equal(railPos(d), "1 of 9"); A.equal(UI().ids.get("dt-prev")._h.on_click, undefined, "the first: previous off, no click");
    A.equal(UI().ids.get("dt-prev")._label, W.FRAME_WORDS.prev, "...still named");
    A.equal(d.step(-1, cx), false, "the first: it stops (no wrap)"); A.equal(d.target.id, order[0]);
    const seen = [d.target.id];
    while (d.step(1, cx)) seen.push(d.target.id);
    A.deepEqual(seen, order, "⌘↓ walks the rail across turns: turn 17's asks, then turn 12's A3, and stops there");
    draw(d, cx); A.equal(railPos(d), "9 of 9"); A.equal(UI().ids.get("dt-next")._h.on_click, undefined, "the last: next off, no click");
    A.equal(d.step(1, cx), false, "the last: it stops");
    d.keys.is_focused = () => true;   // the dialog holds the keyboard (a step puts it there)
    d.command("detail-prev", cx); A.equal(d.target.id, order[7], "detail-prev (⌘↑)");
    d.command("detail:next", cx); A.equal(d.target.id, order[8], "detail:next (a script)");
    A.equal(H().shared["ledgr.detail"].open.id, order[8], "the open record follows (the panel's cursor with it)");
    A.equal(d.answerFor, order[8], "the new ask's answer box made"); await drain(cx); A.equal(d.answer._focused, 0, "...but the keyboard stays on the dialog (Tab enters the box)");
    // A click on an entry: that ask, in place, the open record following; on the one shown, nothing.
    draw(d, cx); click(`dt-rail-${order[3]}`, cx); A.equal(d.target.id, order[3], "a click on an entry shows that ask in place");
    A.equal(H().shared["ledgr.detail"].open.id, order[3], "...the open record follows");
    const n0 = cx.notified; draw(d, cx); click(`dt-rail-${order[3]}`, cx); A.equal(d.target.id, order[3], "...a click on the one shown does nothing"); A.equal(cx.notified, n0);
    A.equal(d.railTo(by("A12").id, cx), false, "an ask not on the rail (the suggestion A12, in its fold): railTo shows nothing"); A.equal(d.target.id, order[3]);
    A.equal(d.railTo(order[8], cx), true); A.equal(d.target.id, order[8], "a click across turns: turn 12's A3");
    // A12's own rail: the below-threshold fold's (2026-12-10), here it alone; with an answer not sent its entry says drafted.
    A.equal(d.railTo(by("A12").id, cx), false);
    d.retarget("ask", by("A12").id, SID, cx); d.setDraft(d.viewStore().item(by("A12").id), "maybe later", cx); draw(d, cx);
    { const m = d.railModel(d.viewStore(), d.resolve(d.viewStore()));
      A.deepEqual([m.lane, m.entries.map((e) => e.id)], ["below", [by("A12").id]], "the suggestion A12's rail: the below-threshold fold's asks"); }
    click("dt-rail-toggle", cx); draw(d, cx); A.ok(UI().ids.get(`dt-rail-${by("A12").id}`)._tip.includes("drafted"), "a suggestion with an answer not sent: its entry says drafted");
    A.equal(UI().ids.get("dt-rail")._label, "Asks below the threshold", "...its rail named for its fold");
    d.retarget("ask", order[8], SID, cx); draw(d, cx);
    d.step(-8, cx); A.equal(d.target.id, order[7], "a step is one record whatever the sign's size");
    A.deepEqual(H().closed, [], "in place: the overlay stays"); }
  { const { d, cx } = await open(by("A5").id); draw(d, cx);
    A.ok(UI().ids.get(`dt-rail-${by("A5").id}`)._tip.includes("answer ready"), "an open ask with an answer: its entry says answer ready"); }
  { const { d, cx } = await open(by("A3").id); draw(d, cx);
    A.equal(railPos(d), "10 of 10", "turn 12's A3: the last of the list's ten (2026-12-10: every turn's asks on one rail; its own turn's group, alone, before)");
    A.ok(UI().ids.has("dt-rail"), "...a rail of more: open"); }
  { const { d, cx } = await open(by("A4").id); draw(d, cx);
    A.equal(railPos(d), "1 of 1", "the deferred A4: its fold's asks, alone");
    // A rail of one starts shut (2026-12-09, Detail.md 18); its toggle opens it, its one entry.
    A.ok(!UI().ids.has("dt-rail"), "...a rail of one: shut, not drawn");
    click("dt-rail-toggle", cx); draw(d, cx); A.deepEqual(ids_(UI().ids.get("dt-rail-list")), [`dt-rail-${by("A4").id}`], "...opened by its toggle: its one entry"); }
  { const { d, cx } = await open(ids.Q3); draw(d, cx);
    A.equal(pos(), "7 of 7", "a question: YOUR QUESTIONS, newest first"); d.step(-1, cx); A.equal(d.target.id, ids.Q5); A.equal(d.target.kind, "question"); }
  { const { d, cx } = await open(ids.P1); draw(d, cx);
    A.equal(pos(), "2 of 2", "a pin: its session's pins"); d.step(-1, cx); A.equal(d.target.id, ids.P2); A.equal(d.target.kind, "pin"); }
  { const { d, cx } = await open(ids.P3); draw(d, cx); A.equal(UI().ids.has("dt-pos"), false, "a lane of one (the archived pin): no controls"); }
  // Review fixes (2026-11-11). 1: a step leaves the keyboard on the dialog's own handle, not in the next ask's
  // answer box (whose own ⌘↓ / ⌘↑ move its caret and run before the dialog's), so a second ⌘↓ steps again;
  // Tab enters the box. 3: ⌘↓ / ⌘↑ are the dialog's only while it holds the keyboard (a capture box on top
  // has it then); detail:next / detail:prev and the header's controls always (an ask's: the footer's, since 2026-12-08).
  reset({ files: { [`${APP}/AGENTS.md`]: "x" } });
  { const { d, cx } = await open(ids.A15);
    d.keys.is_focused = () => true; d.fieldOn = null;
    const f0 = d.keys._f;
    A.equal(d.step(1, cx), true); A.equal(d.target.id, by("A5").id);
    const box = d.answer; await drain(cx);
    A.ok(d.keys._f > f0, "1: after a step the dialog's own handle is focused");
    A.equal(box._focused, 0, "1: ...not the next ask's answer box");
    d.command("detail-next", cx); A.equal(d.target.id, by("A7").id, "1: ...so a second ⌘↓ steps again");
    d.command("tab", cx); await drain(cx); A.ok(d.answer._focused > 0, "1: Tab enters the answer box");
    d.keys.is_focused = () => false; d.fieldOn = null;
    const at = d.target.id;
    d.command("detail-next", cx); d.command("detail-prev", cx);
    A.equal(d.target.id, at, "3: detail-next / detail-prev ignored while the dialog does not hold the keyboard (a capture box on top)");
    d.command("detail:next", cx); A.equal(d.target.id, by("A8").id, "3: ...detail:next (a script) still steps");
    draw(d, cx); click("dt-prev", cx); A.equal(d.target.id, at, "3: ...and the footer's previous (the header's ← prev before the frame)");
    d.fieldOn = d.answer; d.command("detail-next", cx); A.equal(d.target.id, by("A8").id, "3: a field of the dialog holding the keyboard: ⌘↓ steps"); }
  // 8: a pin note typed and not saved is saved by the move (as an ask's draft is); one left as it was posts nothing.
  { const { d, cx } = await open(ids.P1);
    d.editPinNote(d.viewStore().pin(ids.P1), cx); d.note.input.set_value("the claim to check first");
    A.equal(d.step(-1, cx), true); A.equal(d.target.id, ids.P2);
    A.equal(d.viewStore().pin(ids.P1).note, "the claim to check first", "8: the note typed for Pin 1 saved by the step");
    A.equal(d.note, null, "8: the editor closed with it"); }
  fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), storeText);
  reset({ files: { [`${APP}/AGENTS.md`]: "x" }, agents: agentsLive, terminals: [{ address: "t21", state: "live" }], panes: [{ terminal: "t21" }] });
  { const { d, cx } = await open(ids.P1, { demo: false });
    d.editPinNote(d.viewStore().pin(ids.P1), cx); d.note.input.set_value("first, live");
    d.step(-1, cx);
    const ev = [...d.unwritten.values()].find((e) => e.type === "pin_note");
    A.ok(ev && ev.payload.pin === ids.P1 && ev.payload.note === "first, live", "8: live, a pin_note event for Pin 1 before the move");
    const n0 = [...d.unwritten.values()].filter((e) => e.type === "pin_note").length;
    d.editPinNote(d.viewStore().pin(ids.P2), cx); d.step(1, cx);
    A.equal([...d.unwritten.values()].filter((e) => e.type === "pin_note").length, n0, "8: a note left as it was: nothing posted"); }

  // ── the ask's frame (2026-12-08, Asks-UX.md 3; Detail.md 9): the rail, the ask's header and the icon footer drawn;
  // no word on the frame's surface but the primary button's; every action today's ask dialog had still reachable ──
  reset({ files: { [`${APP}/AGENTS.md`]: "x" } });
  { const id = ids.A15, { d, cx } = await open(id, { width: 900 }); draw(d, cx);
    const st = d.viewStore(), it = st.item(id);
    A.deepEqual(ids_(UI().ids.get("ledgr-detail")), ["dt-frame"], "the root holds the frame alone (no header row across the dialog)");
    A.deepEqual(ids_(UI().ids.get("dt-frame")), ["dt-rail", "dt-ask"], "the frame: the rail, then the ask");
    A.deepEqual(ids_(UI().ids.get("dt-ask")), ["dt-head", "dt-left", "dt-foot"], "the ask: its header, its body, its footer");
    // The header: the tile, the title, close; no word of its own.
    A.deepEqual(ids_(UI().ids.get("dt-head")), ["dt-rail-toggle", `dt-tile-${id}`, `dt-title-${id}`, "dt-esc"], "the header: the rail's toggle (2026-12-09), tile, title, close");
    // A line under the header (2026-12-08, chartr P-0015; Detail.md 15): 1 px in the theme's border colour, 12 px of room
    // above it (2 before), the body's own 12 px below it; the body a separate scrolling element under the header, never
    // inside it, so its text scrolls under the line and never under the title.
    { const head = UI().ids.get("dt-head"), body = UI().ids.get("dt-left"), calls = (n) => (n._calls ?? []).map(([k, ...a]) => `${k}(${a.join(",")})`);
      A.ok(calls(head).includes("border_b(1)") && head._border === COLOR("border"), "the header draws its bottom line: 1 px, the border colour");
      A.ok(calls(head).includes("pt(20)") && calls(head).includes("pb(12)") && !calls(head).includes("pb(2)"), "...12 px of room above the line");
      A.equal(D.FRAME.head - 34, (12 - 2) + 1, "...and askSize counts that room and the line (FRAME.head)");
      A.ok(calls(head).includes("flex_none()") && !calls(head).some((c) => /^overflow_/.test(c)), "...the header itself does not scroll or shrink");
      A.ok(calls(body).includes("overflow_y_scrollbar()") && body._track === d.leftScroll && calls(body).includes("py(12)"), "the body scrolls on its own, 12 px of room under the line");
      const order = ids_(UI().ids.get("dt-ask"));
      A.ok(!holds(head, "dt-left") && order.indexOf("dt-left") === order.indexOf("dt-head") + 1, "...the element after the header, not inside it"); }
    const tile = UI().ids.get(`dt-tile-${id}`), tip = W.tileWords({ level: "blocking", kind: "decide", handle: "A15", turn: 17, origin: it.origin });
    A.ok(tip.startsWith("Blocking, a decision. Ask 15, turn 17, ") && tip.endsWith(W.originWords(it.origin)), `the tile's tooltip: level, kind, handle, turn, origin (${tip})`);
    A.deepEqual([tile._tip, tile._label, tile._role], [tip, tip, "image"], "...its tooltip and its accessible name");
    A.equal(tileTone(tile), "blocked", "its colour: the level (blocking)"); A.deepEqual(svgsIn(tile), ["mods/ledgr/icons/kind-decide.svg"], "its glyph: the kind (a decision)");
    A.deepEqual(texts(UI().ids.get("dt-head")).filter((x) => x !== UI().md.get(`dt-text-${id}`)), [], "the header draws no word but the ask's text");
    const esc = UI().ids.get("dt-esc");
    A.deepEqual([esc._label, esc._tip, esc._role, svgsIn(esc)[0]], ["Close", "Close (Esc)", "button", "mods/ledgr/icons/close.svg"], "close: an icon, its word its name, its key in its tooltip");
    // The title: two lines at most: a text taller than its box gets a "…" and the box's tooltip is the text whole.
    A.ok(!UI().ids.has(`dt-title-more-${id}`) && UI().ids.get(`dt-title-${id}`)._tip === undefined, "not measured yet: no …");
    const n0 = cx.notified;
    UI().ids.get(`dt-title-${id}`)._h.on_size_change({ width: 500, height: 48 }, cx); UI().ids.get(`dt-text-${id}-box`)._h.on_size_change({ width: 500, height: 72 }, cx);
    A.equal(cx.notified, n0 + 1, "cut: one redraw"); draw(d, cx);
    A.equal(texts(UI().ids.get(`dt-title-more-${id}`)).join(""), "…", "a text of three lines in a box of two: …");
    A.equal(UI().ids.get(`dt-title-${id}`)._tip, it.text, "...and the box's tooltip, the text whole");
    UI().ids.get(`dt-text-${id}-box`)._h.on_size_change({ width: 500, height: 48 }, cx); draw(d, cx);
    A.ok(!UI().ids.has(`dt-title-more-${id}`), "two lines: no …");
    // The rail: the bar, an entry per ask of the list (every turn's since 2026-12-10, Detail.md 19; the turn's group
    // before: its first line; its tooltip and name the ask whole with its handle, turn, level and state), the primary button.
    const m = d.railModel(st, d.resolve(st));
    const order = LSm.laneOf(st, "ask", it, { threshold: "needed" }).ids;
    A.ok(new Set(order.map((x) => st.item(x)?.anchor?.turn)).size > 1, "the list holds asks of more than one turn (turn 17's and turn 12's A3)");
    A.deepEqual(ids_(UI().ids.get("dt-rail-list")), order.map((x) => `dt-rail-${x}`), "the rail: the list's asks, every turn's, in the panel's order");
    const bar = UI().ids.get("dt-rail-bar"), share = W.railBarWords(m.done, m.of);
    A.ok(m.done > 0 && m.done < m.of, `some answered (${share})`);
    A.deepEqual([bar._role, bar._label, bar._tip], ["progress_indicator", share, share], "the bar: how many have an answer, as its name and tooltip, no words drawn");
    A.equal(UI().ids.get("dt-rail-fill")._wpx, `${Math.round((m.done / m.of) * 100)}%`, "...filled by that share");
    for (const e of m.entries) {
      const n = UI().ids.get(`dt-rail-${e.id}`), x = st.item(e.id);
      A.ok(n._tip.startsWith(`${x.text.replace(/\s+/g, " ").trim()} (${W.handleWords(x.handle)}`) && n._label === n._tip && n._role === "button", `${x.handle}'s entry: the ask whole, its handle, as tooltip and name`);
      A.equal(/, current\)$/.test(n._tip), e.current, `${x.handle}: "current" only on the one shown`);
      A.ok(texts(n).includes(LSm.firstLine(x.text)), `${x.handle}: its first line drawn`);
      A.deepEqual(svgsIn(n), e.done ? ["mods/ledgr/icons/done.svg"] : [], `${x.handle}: ${e.done ? "a tick" : "no tick (a ring or the shown one's disc)"}`);
      A.equal(typeof n._h.on_click, "function", `${x.handle}: a button`);
    }
    A.ok(m.entries.find((e) => e.id === by("A5").id)?.done, "A5 (an answer typed) is done");
    const pn0 = D.sheetCount(st.itemsOf(SID), id), pb = UI().ids.get(`dt-sheet-${id}`);
    A.ok(pn0 > 0 && holds(UI().ids.get("dt-rail"), `dt-sheet-${id}`), "the primary button, at the rail's bottom");
    A.deepEqual(texts(pb), [W.primaryPasteWords(pn0), W.PRIMARY_KEYCAP], `its words: ${W.primaryPasteWords(pn0)}, and the keycap`);
    A.deepEqual(svgsIn(pb), ["mods/ledgr/icons/paste.svg"]); A.equal(pb._label, `Paste ${pn0} answer${pn0 === 1 ? "" : "s"}`, "its name: what it pastes");
    // The surface: the rail draws the asks' first lines and the primary's words, nothing else; the footer draws none.
    A.deepEqual(texts(UI().ids.get("dt-rail")).filter((x) => !order.some((y) => LSm.firstLine(st.item(y).text) === x)), [W.primaryPasteWords(pn0), W.PRIMARY_KEYCAP],
      "the rail's words: the asks' own and the primary button's");
    A.deepEqual(texts(UI().ids.get("dt-foot")), [], "the footer draws no word (no status yet)");
    // The footer: Done, Defer, Not needed, Ask about this, More, then previous and next; each an icon, its word its
    // accessible name and tooltip (with its key when it has one).
    for (const [eid, k, icon] of [[`dt-done-${id}`, "done", "done"], [`ddt-defer-${id}`, "defer", "defer"], [`dt-dismiss-${id}`, "dismiss", "not-needed"],
      [`dt-ask-${id}`, "ask", "ask-about"], [`ddt-more-${id}`, "more", "more"], ["dt-prev", "prev", "chevron-left"], ["dt-next", "next", "chevron-right"]]) {
      const n = UI().ids.get(eid);
      A.ok(holds(UI().ids.get("dt-foot"), eid), `${eid}: in the footer`);
      A.deepEqual([n._label, n._tip, n._role, svgsIn(n)], [W.FRAME_WORDS[k], W.frameTip(k), "button", [`mods/ledgr/icons/${icon}.svg`]], `${eid}: ${W.frameTip(k)}`);
    }
    A.deepEqual([UI().ids.get("dt-prev")._tip, UI().ids.get("dt-next")._tip], ["Previous ask (⌘↑)", "Next ask (⌘↓)"]);
    // Nothing to paste: the primary drawn off, its tooltip says why (no answer waiting in any turn: 2026-12-10).
    for (const x of st.itemsOf(SID)) x.draft = "";
    draw(d, cx); const off = UI().ids.get(`dt-sheet-${id}`);
    A.deepEqual([texts(off)[0], off._h.on_click, off._tip], [W.primaryPasteWords(0), undefined, W.NOTHING_TO_PASTE], "nothing to paste: Paste 0, off");
    A.equal(UI().ids.get("dt-rail-fill")._wpx, `${Math.round((d.railModel(st, d.resolve(st)).done / m.of) * 100)}%`, "the bar follows");
    d.setDraft(it, "Thursday night", cx); draw(d, cx); click(`dt-sheet-${id}`, cx);
    A.ok(String(cx.clip).startsWith("ledgr answers") && String(cx.clip).includes("\nA15: Thursday night"), "a click on it: the turn's answers (demo: on the clipboard), as ⌘Enter");
    A.ok(svgsIn(UI().ids.get(`dt-rail-${id}`)).includes("mods/ledgr/icons/done.svg"), "the shown ask, answered: its tick"); }
  // Every action today's ask dialog offered, and where it is now (Detail.md 9.4).
  { const id = ids.A15, { d, cx } = await open(id, { width: 900 }); draw(d, cx);
    // In the body: the cards (the option chips before chartr P-0007), the answer field with Paste answer and the attach
    // control (Paste image); and, in the reply its quote line opens (2026-12-08, Detail.md 10.3), around and whole, Go to
    // anchor and the Copy actions.
    for (const eid of [`dt-card-${id}-0`, `dt-answer-${id}`, `dt-copy1-${id}`, `dt-att-paste-${id}`])
      A.ok(holds(UI().ids.get("dt-left"), eid), `${eid}: in the body`);
    A.ok(!UI().ids.has(`dt-cp-msg-${id}`), "the reply's controls: not drawn while it is closed");
    click(`dt-reply-${id}`, cx); draw(d, cx);
    for (const eid of [`dt-cp-quote-${id}`, `dt-cp-summary-${id}`, `dt-cp-msg-${id}`, `dt-around-${id}`, `dt-whole-${id}`, `dt-go-${id}`])
      A.ok(holds(UI().ids.get("dt-msg-head"), eid), `${eid}: in the reply, under the quote line`);
    click(`dt-whole-${id}`, cx); A.equal(d.whole, true, "whole"); click(`dt-around-${id}`, cx); A.equal(d.whole, false, "around");
    click(`dt-cp-msg-${id}`, cx); A.equal(d.flash, W.copiedWords("The message", cx.clip.length), "Copy the reply: the message as stored");
    click(`dt-cp-quote-${id}`, cx); A.equal(cx.clip, d.viewStore().item(id).anchor.quote.trim(), "Copy the quote");
    draw(d, cx); click(`dt-go-${id}`, cx); A.match(d.flash, /^\(demo\) Would focus the agent's pane/, "Go to anchor, in the reply");
    click(`dt-reply-${id}`, cx); draw(d, cx);
    // Defer: its icon opens today's menu.
    click(`ddt-defer-${id}`, cx); A.equal(d.dd, `defer-${id}`, "Defer: its menu opens"); draw(d, cx);
    A.deepEqual(["tomorrow", "week", "next"].map((k) => UI().ids.has(`ddi-defer-${id}-${k}`)), [true, true, true], "...Tomorrow, In a week, Next session");
    // More: Go to anchor and Copy the text (nothing of a suggestion's or a deferred ask's here).
    d.dd = `more-${id}`; draw(d, cx);
    A.deepEqual([...UI().ids.keys()].filter((k) => k.startsWith(`ddi-more-${id}-`)), [`ddi-more-${id}-go`, `ddi-more-${id}-copy`], "More: Go to anchor, Copy the text");
    click(`ddi-more-${id}-copy`, cx); A.equal(cx.clip, d.viewStore().item(id).text, "Copy the text: the text as stored"); A.equal(d.flash, W.copiedWords("The text", cx.clip.length));
    d.dd = `more-${id}`; draw(d, cx); click(`ddi-more-${id}-go`, cx); A.match(d.flash, /^\(demo\) Would focus the agent's pane/, "Go to anchor");
    draw(d, cx); click(`dt-ask-${id}`, cx); A.match(d.flash, /^\(demo\) Would open the capture box with “re \[A15\] ”/, "Ask about this");
    draw(d, cx); A.deepEqual(ids_(UI().ids.get("dt-foot")), ["dt-flash", "dt-foot-row"], "the status line, on top of the footer");
    A.ok(texts(UI().ids.get("dt-flash")).includes(d.flash)); }
  { const { d, cx } = await open(ids.A15); draw(d, cx); click(`dt-dismiss-${ids.A15}`, cx);
    A.equal(d.viewStore().item(ids.A15).status, "dismissed", "Not needed: dismissed"); A.deepEqual(H().closed, ["ov-1"], "...the dialog closes"); }
  reset({ files: { [`${APP}/AGENTS.md`]: "x" } });
  { const { d, cx } = await open(ids.A15); d.dd = `defer-${ids.A15}`; draw(d, cx); click(`ddi-defer-${ids.A15}-week`, cx);
    A.equal(d.viewStore().item(ids.A15).status, "deferred", "Defer, In a week: deferred"); A.deepEqual(H().closed, ["ov-1"], "...the dialog closes"); }
  // A suggestion: Promote under More.
  reset({ files: { [`${APP}/AGENTS.md`]: "x" } });
  { const id = by("A12").id, { d, cx } = await open(id); d.viewStore().item(id).level = "optional"; draw(d, cx);
    A.equal(tileTone(UI().ids.get(`dt-tile-${id}`)), "dim", "a suggestion's tile: dim (it does not count)");
    d.dd = `more-${id}`; draw(d, cx); A.ok(UI().ids.has(`ddi-more-${id}-promote`), "More: Promote"); click(`ddi-more-${id}-promote`, cx);
    A.equal(d.viewStore().item(id).promoted, true, "Promote: promoted"); A.deepEqual(H().closed, [], "...the dialog stays"); }
  // A deferred ask (A4): no Defer; Reopen under More; its answer and the turn's paste as before.
  { const id = by("A4").id, { d, cx } = await open(id); draw(d, cx);
    A.ok(!UI().ids.has(`ddt-defer-${id}`) && UI().ids.has(`dt-done-${id}`) && UI().ids.has(`dt-sheet-${id}`), "deferred: no Defer; Done; the primary pastes");
    d.dd = `more-${id}`; draw(d, cx); click(`ddi-more-${id}-reopen`, cx); A.equal(d.viewStore().item(id).status, "open", "More, Reopen: open"); }
  // A closed ask: Reopen is the primary button; no Done, Defer, Not needed or Ask about this.
  { const id = ids.A7, { d, cx } = await open(id); Object.assign(d.viewStore().item(id), { status: "resolved", resolvedBy: "answer" }); draw(d, cx);
    A.ok(holds(UI().ids.get("dt-rail"), `dt-reopen-${id}`) && !UI().ids.has(`dt-sheet-${id}`), "closed: Reopen in the rail, no paste");
    for (const b of ["done", "dismiss", "ask"]) A.ok(!UI().ids.has(`dt-${b}-${id}`), `no ${b}`);
    A.ok(!UI().ids.has(`ddt-defer-${id}`) && UI().ids.has(`ddt-more-${id}`), "no Defer; More (Go to anchor, Copy the text)");
    click(`dt-reopen-${id}`, cx); A.equal(d.viewStore().item(id).status, "open", "Reopen: open"); }
  // Live, its terminal gone: Resume session… under More, as under ⋯ before.
  fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), storeText);
  reset({ files: { [`${APP}/AGENTS.md`]: "x" } });
  { const id = ids.A15, { d, cx } = await open(id, { demo: false }); d.transcriptOk = () => true; d.dd = `more-${id}`; draw(d, cx);
    A.ok(UI().ids.has(`ddi-more-${id}-resume`) && !UI().ids.has(`ddi-more-${id}-go`), "its terminal gone: Resume session… in More");
    A.equal(typeof UI().ids.get(`ddi-more-${id}-resume`)._h.on_click, "function", "...live"); }

  // ── the frame's second round (2026-12-08, the outside review's eight fixes; BUILD-NOTES-detail.md 24) ──
  // 1: a move to another ask brings the body back to its top (the body keeps one scroll handle).
  reset({ files: { [`${APP}/AGENTS.md`]: "x" } });
  { const { d, cx } = await open(ids.A15); draw(d, cx);
    A.deepEqual(d.leftScroll._to, [], "1: opened, nothing asked of the body's scroll");
    d.step(1, cx); A.deepEqual(d.leftScroll._to, [0], "1: ⌘↓ to the next ask: its body revealed from its first part, its top");
    draw(d, cx); click("dt-next", cx); A.deepEqual(d.leftScroll._to, [0, 0], "1: the footer's chevron too");
    const other = d.railModel(d.viewStore(), d.resolve(d.viewStore())).entries.find((e) => !e.current).id;
    draw(d, cx); click(`dt-rail-${other}`, cx); A.deepEqual(d.leftScroll._to, [0, 0, 0], "1: a click on a rail entry too");
    d.retarget("question", ids.Q3, SID, cx); A.deepEqual(d.leftScroll._to, [0, 0, 0], "1: a move to a question asks nothing of it here (its passage is scrolled to as before)"); }
  // 6: the rail and the ask take the frame's height by h_full as well as items_stretch.
  { const { d, cx } = await open(ids.A15); draw(d, cx);
    A.equal(UI().ids.get("dt-rail")._hfull, true, "6: the rail: h_full"); A.equal(UI().ids.get("dt-ask")._hfull, true, "6: the ask's column: h_full"); }
  // 5: the rail follows the shown ask: its list keeps a scroll handle, brought to the current entry once per target.
  // (The ninth entry: turn 12's A3 since 2026-12-10, the list holding every turn's asks; the suggestion A12 is in its fold.)
  { const { d, cx } = await open(ids.A15); d.viewStore().item(by("A12").id).level = "optional";
    const order = ["A6", "A15", "A5", "A7", "A8", "A9", "A10", "A11", "A3"].map((h) => by(h).id);
    draw(d, cx); A.equal(UI().ids.get("dt-rail-list")._track, d.railScroll, "5: the rail's list tracks the dialog's rail handle");
    A.deepEqual(d.railScroll._to, [1], "5: opened on the second entry: the rail brought to it");
    draw(d, cx); A.deepEqual(d.railScroll._to, [1], "5: ...once per target, not at every draw");
    d.railTo(order[8], cx); draw(d, cx); A.deepEqual(d.railScroll._to, [1, 8], "5: a move to the ninth: the rail brought to it");
    d.step(-1, cx); draw(d, cx); draw(d, cx); A.deepEqual(d.railScroll._to, [1, 8, 7], "5: a step back: to the eighth, once"); }
  // 3: a text cut at two lines in the title comes back whole in the body, as TEXT (its own TextView id); not cut, none.
  { const id = ids.A15, { d, cx } = await open(id); draw(d, cx);
    A.ok(!UI().ids.has(`dt-sec-text-${id}`), "3: not measured yet: no TEXT in the body");
    UI().ids.get(`dt-title-${id}`)._h.on_size_change({ width: 500, height: 48 }, cx); UI().ids.get(`dt-text-${id}-box`)._h.on_size_change({ width: 500, height: 96 }, cx);
    draw(d, cx);
    A.ok(holds(UI().ids.get("dt-left"), `dt-sec-text-${id}`), "3: the title cut: TEXT in the body");
    A.ok(UI().md.get(`dt-textbody-${id}`)?.includes("Choose the cutover night") && holds(UI().ids.get(`dt-sec-text-${id}`), `dt-textbody-${id}-box`), "3: ...the text whole, under its own id");
    A.ok(holds(UI().ids.get("dt-head"), `dt-text-${id}-box`) && !holds(UI().ids.get("dt-left"), `dt-text-${id}-box`), "3: ...the title keeps dt-text-<id>");
    A.equal(ids_(UI().ids.get("dt-left"))[0], `dt-sec-text-${id}`, "3: ...first in the body, where TEXT stood before the frame");
    A.ok(!texts(UI().ids.get(`dt-sec-text-${id}`)).includes("TEXT") && !UI().ids.has(`dt-cp-text-${id}`), "3: ...with no TEXT label and no Copy beside it (2026-12-08: More's Copy the text stays)");
    A.ok(UI().ids.get(`dt-textbody-${id}-box`)?._kids?.[0]?._selectable === true && UI().ids.get(`dt-textbody-${id}-box`)._kids[0]._h.on_link_click, "3: ...selectable, its links taking clicks");
    UI().ids.get(`dt-text-${id}-box`)._h.on_size_change({ width: 500, height: 48 }, cx); draw(d, cx);
    A.ok(!UI().ids.has(`dt-sec-text-${id}`), "3: two lines that fit: no TEXT"); }
  // 8: the rail's name and its bar's words say what it holds: ASKED OF YOU's asks (every turn's since 2026-12-10,
  // Detail.md 19; "This turn's asks" before), or a fold's.
  { const { d, cx } = await open(ids.A15); draw(d, cx);
    const m = d.railModel(d.viewStore(), d.resolve(d.viewStore()));
    A.deepEqual([UI().ids.get("dt-rail")._label, UI().ids.get("dt-rail-bar")._label], ["Asks of you", `${m.done} of ${m.of} answered`], "8: in ASKED OF YOU: the asks of you, answered"); }
  { const { d, cx } = await open(ids.A13); draw(d, cx);
    // The demo's one candidate: its rail of one starts shut (2026-12-09, Detail.md 18); its toggle says the fold's name.
    A.ok(!UI().ids.has("dt-rail") && UI().ids.get("dt-rail-toggle")._label === "Show unconfirmed asks", "8: a candidate's rail of one: shut, its toggle naming the unconfirmed asks");
    click("dt-rail-toggle", cx); draw(d, cx);
    A.equal(UI().ids.get("dt-rail")._label, "Unconfirmed asks", "8: a candidate's rail: the unconfirmed asks"); }
  { const { d, cx } = await open(ids.A14); draw(d, cx);
    const m = d.railModel(d.viewStore(), d.resolve(d.viewStore()));
    A.deepEqual([m.lane, UI().ids.get("dt-rail")._label, UI().ids.get("dt-rail-bar")._label], ["closed", "Closed asks", `${m.done} of ${m.of} closed`], "8: a lapsed ask's rail: the closed asks, closed"); }
  // 4: a question in a fold that mixes asks and questions walks its own kind; an ask's rail holds no question.
  // The demo's CLOSED holds Question 2 among closed asks; Question 5 closed too, the fold reads ask, Q2, ask, Q5, ask.
  { const mixClosed = (st) => {
      const asks = LSm.laneOf(st, "question", st.item(ids.Q2), { threshold: "needed" }).ids.filter((x) => st.item(x)?.direction === "agent_to_human");
      A.ok(asks.length >= 3, `4: the demo's CLOSED holds closed asks (${asks.length})`);
      st.item(ids.Q5).status = "resolved";
      const order = [asks[0], ids.Q2, asks[1], ids.Q5, asks[2]], now = Date.now();
      order.forEach((x, i) => { st.item(x).updatedAt = now - (i + 1) * 1000; });
      return order;
    };
    for (const [from, dir, want] of [[ids.Q2, 1, [ids.Q2, ids.Q5]], [ids.Q5, -1, [ids.Q5, ids.Q2]]]) {
      const { d, cx } = await open(from), order = mixClosed(d.viewStore());
      A.deepEqual(LSm.laneOf(d.viewStore(), "question", d.viewStore().item(from), { threshold: "needed" }).ids, order, "4: the fold as the panel lists it: ask, Q2, ask, Q5, ask");
      draw(d, cx);
      const seen = [d.target.id];
      while (d.step(dir, cx)) { seen.push(d.target.id); draw(d, cx); }
      A.deepEqual(seen, want, `4: ${dir > 0 ? "next" : "previous"} from a closed question: the fold's questions alone, the asks stepped over, no wrap`);
      A.equal(d.target.kind, "question", "4: ...still a question's dialog"); } }
  // ...and in CLOSED's archived rows (Question 1, Ask 17, Ask 16): the archived question is alone in its kind.
  { const { d, cx } = await open("rq_demo_q1", { kind: "question", archived: FX.DEMO_ARCHIVE_FILES[0] }); draw(d, cx);
    A.ok(d.resolve(d.viewStore())?.archived, "4: the archived question, read from the archive");
    A.equal(d.step(1, cx), false, "4: next from the archived question: none (Ask 17 is an ask: its own rail)"); A.equal(d.target.id, "rq_demo_q1"); }
  // 2: the panel opens an ask's dialog sized for the tallest ask on its rail, not the one clicked.
  { const { Panel: PanelX } = await import(`${dir}/panel.js`), { textScaleOf } = await import(`${dir}/config.js`);
    H().props = { view: "panel", demo: true }; const cx = mkcx(), pn = new PanelX({}, cx); await drain(cx);
    const st = pn.viewStore(), sc = textScaleOf(pn.cfg), size = (id) => D.askSize(st.item(id), { scale: sc }).height;
    // The shortest ask of the list opened; another of the list made the tallest (the list is every turn's since
    // 2026-12-10, Detail.md 19: turn 17's asks and turn 12's A3).
    const group = ["A6", "A15", "A5", "A7", "A8", "A9", "A10", "A11", "A12", "A3"].map((h) => by(h).id);
    const low = group.reduce((a, b) => (size(b) < size(a) ? b : a)), mate = group.find((x) => x !== low);
    Object.assign(st.item(mate), { summary: "Say which flour the loaf uses and why it suits a long proof.\n".repeat(14), options: ["Rye", "Spelt", "Wheat", "Oat", "Barley"] });
    const own = size(low), tall = Math.max(...group.map(size));
    A.ok(tall > own, `2: a rail-mate taller than the ask opened (${tall} over ${own})`);
    pn.openDetail("ask", low, SID, {}, cx);
    const spec = H().overlays.at(-1)[1];
    A.deepEqual([spec.props.id, spec.width, spec.height], [low, 940, tall], "2: the dialog sized for the tallest ask on its rail");
    A.ok(!("rail" in spec.props) && !("item" in spec.props), "2: ...nothing of it in the props");
    // An ask alone on its rail: the deferred A4, alone in its fold (turn 12's A3 was alone in its turn's group until
    // 2026-12-10; on the one list it has company now).
    pn.openDetail("ask", by("A4").id, SID, {}, cx);
    A.equal(H().overlays.at(-1)[1].height, D.askSize(st.item(by("A4").id), { scale: sc, shut: true }).height, "2: an ask alone on its rail (the deferred A4): its own size, its rail shut (2026-12-09)");
    // Since 2026-12-09 (Detail.md 18): a rail of one starts shut, so its ask is sized for the dialog's whole width; a
    // rail of more for the open rail (the narrower ask, the taller estimate), whatever the person kept.
    Object.assign(st.item(by("A4").id), { summary: "Say how long the dough rests before it is shaped, and where it rests.\n".repeat(8), text: "Pick the resting time for the dough before shaping it on the bench" });
    const a3open = D.askSize(st.item(by("A4").id), { scale: sc }).height, a3shut = D.askSize(st.item(by("A4").id), { scale: sc, shut: true }).height;
    A.ok(a3shut < a3open, `2: ...a long explanation: shorter with the rail shut (${a3shut} under ${a3open})`);
    pn.openDetail("ask", by("A4").id, SID, {}, cx);
    A.deepEqual([H().overlays.at(-1)[1].width, H().overlays.at(-1)[1].height], [940, a3shut], "2: ...the panel's dialog for it: 940 wide, the shut estimate's height");
    pn.openDetail("ask", by("A3").id, SID, {}, cx);
    A.equal(H().overlays.at(-1)[1].height, Math.max(...group.map((x) => D.askSize(st.item(x), { scale: sc, shut: false }).height)), "2: turn 12's A3, on the one list: sized for the tallest of every turn's asks, the rail open");
    pn.openDetail("ask", low, SID, {}, cx);
    A.equal(H().overlays.at(-1)[1].height, Math.max(...group.map((x) => D.askSize(st.item(x), { scale: sc, shut: false }).height)), "2: a rail of more: the open rail's estimate"); }

  // ── the rail shut, the dialog wider (2026-12-09, Detail.md 18): the rail's toggle at the left end of the ask's header,
  // in both states; a rail of one starts shut, one of more as the person last left a rail of more (localStorage
  // detail.rail), a click holding for that dialog until it closes; shut, no rail and no bar, the ask the frame's whole
  // width, and the primary button (the same model) at the footer's right end before the chevrons: never both, never
  // neither; previous, next and the commands that name an ask the same in both states ──
  reset({ files: { [`${APP}/AGENTS.md`]: "x" } });
  { const placesOf = (pid) => [holds(UI().ids.get("dt-rail"), pid), holds(UI().ids.get("dt-foot"), pid)];
    const footRow = () => ids_(UI().ids.get("dt-foot-row"));
    const model = (d) => { const st = d.viewStore(), r = d.resolve(st); return { st, r, rail: d.railModel(st, r), p: d.primaryOf(st, r) }; };
    // A rail of one (the deferred A4, alone in its fold; turn 12's A3 until 2026-12-10, when ASKED OF YOU became one list):
    // shut by default; the toggle first in the header; the primary in the footer.
    { const id = by("A4").id, { d, cx } = await open(id); draw(d, cx);
      let { st, rail, p } = model(d);
      A.equal(rail.of, 1, "A4: a rail of one");
      A.ok(!UI().ids.has("dt-rail") && !UI().ids.has("dt-rail-bar") && !UI().ids.has("dt-rail-list"), "a rail of one: shut by default, its bar with it");
      A.deepEqual(ids_(UI().ids.get("dt-frame")), ["dt-ask"], "...the ask alone in the frame (flex_1: its whole width)");
      const tg = UI().ids.get("dt-rail-toggle"), tcalls = (tg._calls ?? []).map(([k, ...a]) => `${k}(${a.join(",")})`);
      A.equal(ids_(UI().ids.get("dt-head"))[0], "dt-rail-toggle", "the toggle: the header's first, before the tile");
      A.deepEqual([tg._label, tg._tip, tg._role, svgsIn(tg)], ["Show deferred asks", "Show deferred asks", "button", ["mods/ledgr/icons/sidebar.svg"]],
        "...its name and tooltip say what a click does; its icon the side panel's mark");
      A.ok(tcalls.includes("size(24)") && !tcalls.includes("border_1()") && typeof tg._h.on_click === "function", "...a bare icon button, 24 px, as close is");
      // Nothing waiting: the primary pastes every answer waiting whatever its turn (2026-12-10), so the demo's A5 draft goes too.
      st.item(id).draft = ""; st.item(by("A5").id).draft = ""; draw(d, cx); ({ p } = model(d));
      A.deepEqual(placesOf(p.id), [false, true], "the primary button: in the footer, not in a rail");
      A.deepEqual(footRow(), ["dt-acts", p.id, "dt-prev", "dt-next"], "...at its right end, before the chevrons");
      { const pb = UI().ids.get(p.id), calls = (pb._calls ?? []).map(([k]) => k);
        A.deepEqual([texts(pb), pb._label, pb._tip, pb._h.on_click, svgsIn(pb)], [[W.primaryPasteWords(0), W.PRIMARY_KEYCAP], p.name, W.NOTHING_TO_PASTE, undefined, ["mods/ledgr/icons/paste.svg"]],
          "...nothing to paste: Paste 0 with its keycap, off, its tooltip why, as the rail's");
        A.ok(calls.includes("w_full") && calls.lastIndexOf("w_auto") > calls.lastIndexOf("w_full"), "...its width its own (w_auto after primaryButton's w_full)"); }
      d.setDraft(st.item(id), "svc-staging-reader", cx); draw(d, cx); ({ p } = model(d));
      { const pb = UI().ids.get(p.id);
        A.deepEqual([texts(pb), pb._label, pb._tip, typeof pb._h.on_click], [[p.label, p.keycap], p.name, p.tip, "function"], "...an answer typed: the model's words, keycap, name and tooltip, and its click");
        A.equal(p.label, W.primaryPasteWords(1)); }
      click(p.id, cx); A.ok(String(cx.clip).startsWith("ledgr answers") && String(cx.clip).includes("\nA4: svc-staging-reader"), "...a click: the answers waiting (here its own), as ⌘Enter");
      A.deepEqual(d.railScroll._to, [], "shut: nothing asked of the rail's scroll");
      // A click on the toggle opens it, for this dialog; a rail of one keeps nothing for the next dialog.
      draw(d, cx); click("dt-rail-toggle", cx); draw(d, cx);
      A.ok(UI().ids.has("dt-rail") && UI().ids.has("dt-rail-bar"), "the toggle: the rail of one opened, its bar with it");
      A.deepEqual(placesOf(p.id), [true, false], "...the primary back in the rail, none in the footer");
      A.deepEqual(footRow(), ["dt-acts", "dt-prev", "dt-next"], "...the footer's row as before the frame took the toggle");
      A.equal(UI().ids.get("dt-rail-toggle")._label, "Hide deferred asks", "...the toggle now hides it");
      A.deepEqual(d.railScroll._to, [0], "...its shown entry revealed");
      A.equal(localStorage.getItem("detail.rail"), null, "...a rail of one keeps nothing");
      click("dt-rail-toggle", cx); draw(d, cx); A.ok(!UI().ids.has("dt-rail") && holds(UI().ids.get("dt-foot"), p.id), "a second click: shut again, the primary in the footer"); }
    // A rail of more (the list, from A15): open by default; shut by its toggle and kept; the moves the same.
    { const id = ids.A15, { d, cx } = await open(id); draw(d, cx);
      let { rail, p } = model(d);
      A.ok(rail.of > 1 && UI().ids.has("dt-rail") && UI().ids.has("dt-rail-bar"), `a rail of ${rail.of}: open by default, its bar with it`);
      A.deepEqual(ids_(UI().ids.get("dt-frame")), ["dt-rail", "dt-ask"]);
      A.deepEqual(placesOf(p.id), [true, false], "the primary button: in the rail; the footer has none");
      A.deepEqual(footRow(), ["dt-acts", "dt-prev", "dt-next"]);
      A.equal(UI().ids.get("dt-rail-toggle")._label, "Hide asks of you", "the toggle hides it");
      A.deepEqual(d.railScroll._to, [rail.at - 1], "open: the rail brought to the shown entry");
      click("dt-rail-toggle", cx); draw(d, cx);
      A.ok(!UI().ids.has("dt-rail") && !UI().ids.has("dt-rail-bar"), "shut by its toggle: no rail, no bar");
      A.deepEqual(ids_(UI().ids.get("dt-frame")), ["dt-ask"], "...the ask the frame's whole width");
      A.deepEqual(placesOf(p.id), [false, true], "...the primary button in the footer");
      A.deepEqual(footRow(), ["dt-acts", p.id, "dt-prev", "dt-next"]);
      A.equal(UI().ids.get("dt-rail-toggle")._label, "Show asks of you");
      A.equal(localStorage.getItem("detail.rail"), "shut", "...kept for the next dialog on a rail of more");
      // Previous and next, the same while it is shut: the chevrons, ⌘↓ / ⌘↑, the scripts' commands; it stays shut.
      const order = rail.entries.map((e) => e.id), at = order.indexOf(id);
      click("dt-next", cx); A.equal(d.target.id, order[at + 1], "shut: the footer's next, along the rail's order"); draw(d, cx);
      A.ok(!UI().ids.has("dt-rail") && holds(UI().ids.get("dt-foot"), model(d).p.id), "...still shut after the move (the click holds for the dialog), its primary in the footer");
      click("dt-prev", cx); A.equal(d.target.id, id, "shut: the footer's previous");
      d.keys.is_focused = () => true;
      d.command("detail-next", cx); A.equal(d.target.id, order[at + 1], "⌘↓"); d.command("detail-prev", cx); A.equal(d.target.id, id, "⌘↑");
      d.command("detail:next", cx); A.equal(d.target.id, order[at + 1], "detail:next"); d.command("detail:prev", cx); A.equal(d.target.id, id, "detail:prev");
      A.equal(d.railTo(order[at + 2], cx), true, "railTo (a rail entry's click) still moves while the rail is shut"); A.equal(d.target.id, order[at + 2]);
      d.railTo(id, cx); draw(d, cx);
      // A command that names the shown ask, while shut: whole:<h>, pick:<h>:<n>, copy-answer:<h>.
      d.command("whole:A15", cx); A.equal(d.whole, true, "whole:A15: the reply whole"); d.command("whole:A15", cx);
      d.command("pick:A15:1", cx); A.equal(d.viewStore().item(id).draft.split("\n")[0], LSm.choicesOf(d.viewStore().item(id)).options[1], "pick:A15:1: the second card, as with the rail open");
      cx.clip = null; d.command("copy-answer:A15", cx); A.ok(String(cx.clip ?? "").includes("\nA15: "), "copy-answer:A15: its answer");
      A.deepEqual(d.railScroll._to, [rail.at - 1], "shut: the rail's scroll asked nothing more through the moves");
      // Opened again: the shown entry revealed, the choice kept as open.
      draw(d, cx); click("dt-rail-toggle", cx); draw(d, cx);
      A.ok(UI().ids.has("dt-rail") && holds(UI().ids.get("dt-rail"), model(d).p.id) && !holds(UI().ids.get("dt-foot"), model(d).p.id), "opened again: the rail with the primary, the footer without");
      A.deepEqual(d.railScroll._to, [rail.at - 1, rail.at - 1], "...the shown entry revealed again");
      A.equal(localStorage.getItem("detail.rail"), "open", "...kept: open");
      click("dt-rail-toggle", cx); A.equal(localStorage.getItem("detail.rail"), "shut"); }
    // The kept choice is the next dialog's default on a rail of more; a rail of one starts shut whatever is kept.
    { const { d, cx } = await open(ids.A15); draw(d, cx);
      A.ok(d.railKept === "shut" && !UI().ids.has("dt-rail") && holds(UI().ids.get("dt-foot"), `dt-sheet-${ids.A15}`), "kept shut: the next dialog on a rail of more starts shut, its primary in the footer");
      click("dt-rail-toggle", cx); draw(d, cx); A.ok(UI().ids.has("dt-rail"), "...its toggle opens it"); A.equal(localStorage.getItem("detail.rail"), "open"); }
    { const { d, cx } = await open(ids.A15); draw(d, cx); A.ok(UI().ids.has("dt-rail"), "kept open: the next starts open"); }
    { const { d, cx } = await open(by("A4").id); draw(d, cx);
      A.ok(!UI().ids.has("dt-rail"), "a rail of one with open kept: shut all the same");
      click("dt-rail-toggle", cx); click("dt-rail-toggle", cx); A.equal(localStorage.getItem("detail.rail"), "open", "...its clicks keep nothing"); }
    // A click holds for the dialog until it closes, whatever it shows next: shut kept, a rail of one opened by its
    // toggle, then a move to a rail of more (a sub-row's retarget) keeps it open, where the kept choice would shut it.
    localStorage.setItem("detail.rail", "shut");
    { const { d, cx } = await open(by("A4").id); draw(d, cx); click("dt-rail-toggle", cx);
      d.retarget("ask", ids.A15, SID, cx); draw(d, cx);
      A.ok(model(d).rail.of > 1 && UI().ids.has("dt-rail"), "a click holds for the dialog: a rail of more shown after it stays open, the kept shut notwithstanding");
      A.equal(localStorage.getItem("detail.rail"), "shut", "...and the kept choice is unchanged (the click was on a rail of one)"); }
    localStorage.setItem("detail.rail", "sideways");
    { const { d, cx } = await open(ids.A15); draw(d, cx); A.ok(d.railKept === null && UI().ids.has("dt-rail"), "a kept value of no known shape: nothing kept, open"); }
    // A copy whose localStorage refuses: the default holds, and a click still shuts the rail for that dialog.
    { const was = globalThis.localStorage;
      globalThis.localStorage = { getItem() { throw new Error("storage blocked"); }, setItem() { throw new Error("storage blocked"); }, removeItem() {} };
      const { d, cx } = await open(ids.A15); draw(d, cx); A.ok(UI().ids.has("dt-rail"), "no storage: the default, open");
      A.doesNotThrow(() => click("dt-rail-toggle", cx), "...a click does not throw"); draw(d, cx); A.ok(!UI().ids.has("dt-rail"), "...and shuts it for this dialog");
      globalThis.localStorage = was; }
    localStorage.removeItem("detail.rail");
    // Never both, never neither: the primary button in exactly one place, open and shut, for each kind of primary (Paste,
    // Promote on a candidate, Reopen on a lapsed ask, Reopen on an archived record, Paste on a deferred ask).
    for (const [h, o] of [["A15", {}], ["A3", {}], ["A13", {}], ["A14", {}], ["A4", {}], ["A16", { kind: "ask", archived: FX.DEMO_ARCHIVE_FILES[0] }]]) {
      const id = h === "A16" ? "rq_demo_a16" : by(h).id, { d, cx } = await open(id, o); draw(d, cx);
      for (const turn of [0, 1]) {
        const { rail, p } = model(d), shut = !UI().ids.has("dt-rail");
        A.ok(p && UI().ids.has(p.id), `${h}: its primary (${p?.label}) drawn`);
        A.deepEqual(placesOf(p.id), shut ? [false, true] : [true, false], `${h}, the rail ${shut ? "shut" : "open"} (${rail.of} on it): the primary ${shut ? "in the footer" : "in the rail"}, never both`);
        A.equal(UI().ids.has("dt-rail-bar"), !shut, `${h}: the bar ${shut ? "gone with the rail" : "with the rail"}`);
        A.equal(shut, turn === 0 ? rail.of < 2 : rail.of >= 2, `${h}: ${turn === 0 ? "the default" : "after a click"}: ${shut ? "shut" : "open"}`);
        click("dt-rail-toggle", cx); draw(d, cx);
      }
    }
    localStorage.removeItem("detail.rail"); }

  // 2: ⌘Enter in a deferred or answered ask's box carries that ask's own answer (copyAnswers keeps only the
  // open asks of the turn otherwise); its Paste answer stages it alone, whatever its status.
  reset({ files: { [`${APP}/AGENTS.md`]: "x" } });
  { const { d, cx } = await open(by("A4").id);
    A.equal(d.viewStore().item(by("A4").id).status, "deferred"); A.ok(d.answer, "a deferred ask shows its answer box");
    d.answer.set_value("INC-2019-0412"); d.answer._on.change({}, cx);
    d.fieldOn = d.answer; cx.clip = null; d.command("btw", cx);
    A.ok(String(cx.clip ?? "").includes("\nA4: INC-2019-0412\n"), "2: ⌘Enter on a deferred ask: its own answer in the sheet");
    d.sheetAt = 0; cx.clip = null; draw(d, cx); click(`dt-copy1-${by("A4").id}`, cx);
    A.ok(String(cx.clip ?? "").includes("\nA4: INC-2019-0412\n"), "2: ...and its Paste answer stages it alone"); }
  { const { d, cx } = await open(ids.A7);
    d.answer.set_value("Yes, drop it, and its index."); d.answer._on.change({}, cx);
    d.fieldOn = d.answer; cx.clip = null; d.command("btw", cx);
    const sh = String(cx.clip ?? "");
    A.ok(sh.includes("\nA7: Yes, drop it, and its index.\n"), "2: an answered ask's new answer is in its turn's sheet");
    A.ok(sh.includes("\nA5: Transaction pooling"), "2: ...with the turn's open answers"); }

  // 6: a sheet over the pins message's cap (24,000) is not staged (the hook reads 96,000 characters of a
  // prompt); 7: the answer box is cut at LIMITS.answer, with a word on the status line.
  { const { d, cx } = await open(ids.A15);
    d.answer.set_value("y".repeat(4100)); d.answer._on.change({}, cx);
    A.equal(d.answer.value().length, 4000, "7: the box cut at 4,000 characters"); A.equal(d.viewStore().item(ids.A15).draft.length, 4000, "7: ...the draft too");
    A.equal(d.flash, "Answer cut at 4,000 characters.", "7: ...and the status line says so");
    for (const h of ["A6", "A5", "A8", "A9", "A10", "A11"]) d.typeDraft(by(h).id, `${h} ${"x".repeat(3990)}`, cx);
    d.fieldOn = d.answer; cx.clip = null; d.command("btw", cx);
    A.equal(cx.clip, null, "6: a sheet over 24,000 characters: nothing staged");
    A.match(d.flash, /not staged: the answers are 2\d,\d{3} characters, over the 24,000 one message carries: paste fewer at once\.$/, "6: ...in the pins' wording"); }

  // 9: ⌘Enter's own line break (gpui's multi-line Enter may put one at the caret before the paste fires): when
  // the box's latest change, a moment ago, only inserted one "\n", the text before it goes back (box and
  // draft) before the sheet is made; one arriving just after the paste is put back too; an Enter typed on
  // purpose earlier is kept.
  A.equal(D.strayBreak("ab", "a\nb"), true); A.equal(D.strayBreak("ab", "ab\n"), true); A.equal(D.strayBreak("ab", "\nab"), true);
  A.equal(D.strayBreak("", "\n"), true); A.equal(D.strayBreak("ab", "a\n\nb"), false); A.equal(D.strayBreak("ab", "axb"), false);
  A.equal(D.strayBreak("ab", "ab"), false); A.equal(D.strayBreak("a b", "a\nb"), false, "a space replaced is not an insert");
  { const { d, cx } = await open(ids.A15);
    const type = (v) => { d.answer.set_value(v); d.answer._on.change({}, cx); };
    const draft = () => d.viewStore().item(ids.A15).draft;
    d.fieldOn = d.answer;
    for (const [where, broken, via] of [["mid-text", "Thursday\n night", "btw"], ["end-of-text", "Thursday night\n", "submit"], ["start", "\nThursday night", "btw"]]) {
      type("Thursday night"); d.sheetAt = 0; cx.clip = null;
      type(broken); A.equal(draft(), broken, `9 (${where}): the keypress's line break reached the draft`);
      if (via === "btw") d.command("btw", cx); else d.answer._on.submit({ secondary: true }, cx);
      const sh = String(cx.clip ?? "");
      A.ok(sh.includes("\nA15: Thursday night\n") && !sh.includes("A15: Thursday\n"), `9 (${where}, ${via}): the sheet carries the answer whole`);
      A.equal(d.answer.value(), "Thursday night", `9 (${where}): the box set back`); A.equal(draft(), "Thursday night", `9 (${where}): the draft too`);
    }
    // The command first, the line break after it: put back as it arrives.
    type("Thursday night"); d.sheetAt = 0; cx.clip = null; d.command("btw", cx);
    A.ok(String(cx.clip ?? "").includes("\nA15: Thursday night\n")); type("Thursday\n night");
    A.equal(d.answer.value(), "Thursday night", "9: a line break just after the paste: the box set back"); A.equal(draft(), "Thursday night", "9: ...the draft unchanged");
    // An Enter typed on purpose, then ⌘Enter a while later: kept.
    d.sheetAt = 0; type("Thursday\n night"); d.typed.at -= 1000; cx.clip = null; d.command("btw", cx);
    A.ok(String(cx.clip ?? "").includes("\nA15: Thursday\n   night\n"), "9: an Enter typed earlier is the answer's own line");
    A.equal(d.answer.value(), "Thursday\n night", "9: ...and stays in the box"); }

  // Live: the draft typed here is posted before the move, once; every draft typed in the dialog reaches the
  // panel; the closed record names the last record shown.
  fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), storeText);
  reset({ files: { [`${APP}/AGENTS.md`]: "x" }, agents: agentsLive, terminals: [{ address: "t21", state: "live" }], panes: [{ terminal: "t21" }] });
  { const { d, cx } = await open(ids.A15, { demo: false });
    d.answer.set_value("Thursday,\nafter the backup"); d.answer._on.change({}, cx);
    A.equal(d.unwritten.size, 0, "typed: the draft waits for its 800 ms");
    A.equal(d.step(1, cx), true, "⌘↓");
    const ev = [...d.unwritten.values()].find((e) => e.payload.action === "draft");
    A.ok(ev && ev.payload.item === ids.A15 && ev.payload.arg === "Thursday,\nafter the backup", "the draft posted before the move, its line break kept");
    A.equal(d.target.id, by("A5").id, "then the next ask shown");
    await drain(cx, 2000);
    const drafts = () => H().writes.map(([p, t]) => (p.includes("-act-") ? JSON.parse(t) : null)).filter((e) => e?.action === "draft" && e.item === ids.A15);
    A.equal(drafts().length, 1, "written once: its 800 ms timer posts nothing more");
    d.answer.set_value("pooling"); d.answer._on.change({}, cx);
    d.close(); await d.release();
    const rec = H().shared["ledgr.detail"].closed;
    A.equal(rec.drafts[ids.A15], "Thursday,\nafter the backup"); A.equal(rec.drafts[by("A5").id], "pooling", "every draft typed in the dialog goes to the panel");
    A.equal(rec.id, by("A5").id, "the closed record names the last record shown (the panel's cursor goes there)");
    A.equal(drafts().length, 1, "release did not write the moved draft again"); }

  // The Conclude editor (demo): prefilled from the block, edited, staged; its text kept meanwhile (live).
  reset({ files: { [`${APP}/AGENTS.md`]: "x" } });
  { const { d, cx } = await open(ids.B3, { open: "conclude" });
    A.ok(d.conclude, "open: conclude"); A.equal(d.conclude.source, "block", "prefilled from the ledgr-conclusion block");
    draw(d, cx); A.ok(UI().ids.has(`brk-box-${ids.B3}`), "the Conclude editor drawn");
    d.command("conclude-edit:one more line", cx); A.ok(d.conclude.input.value().endsWith("one more line"));
    d.command("send-to-trunk", cx); A.ok(String(cx.clip).startsWith("ledgr confluence"), "send-to-trunk (demo): the confluence on the clipboard"); A.equal(d.conclude, null); }
  fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), storeText);
  reset({ files: { [`${APP}/AGENTS.md`]: "x" } });
  { const { d, cx } = await open(ids.B3, { demo: false, open: "conclude" });
    A.ok(d.conclude, "live: the editor opens");
    d.conclude.input.set_value("my own conclusion"); d.conclude.input._on.change({}, cx);
    A.equal(JSON.parse(localStorage.getItem("detail.conclude"))[ids.B3].text, "my own conclusion", "each change kept in localStorage");
    await d.release();
    const again = await open(ids.B3, { demo: false, open: "conclude", overlay: "ov-3" });
    A.equal(again.d.conclude.input.value(), "my own conclusion", "reopened: the kept text offered back"); A.equal(again.d.conclude.source, "edited"); }

  // The pins: Archive closes; Delete takes two clicks; a pin's Copy only copies.
  reset({ files: { [`${APP}/AGENTS.md`]: "x" } });
  { const { d, cx } = await open(ids.P2);
    draw(d, cx); click(`dt-pincopy-${ids.P2}`, cx);
    A.ok(String(cx.clip).includes("The orders migration finished"), "Copy: the pin quoted"); A.deepEqual(H().closed, [], "Copy keeps the dialog");
    d.archivePin(d.viewStore().pin(ids.P2), cx); A.equal(d.viewStore().pin(ids.P2).status, "archived"); A.deepEqual(H().closed, ["ov-1"], "Archive closes"); }
  reset({ files: { [`${APP}/AGENTS.md`]: "x" } });
  { const { d, cx } = await open(ids.P3);
    draw(d, cx); click(`pindel-${ids.P3}`, cx); A.deepEqual(H().closed, [], "Delete: the first click arms");
    draw(d, cx); click(`pindel-${ids.P3}`, cx); A.equal(d.viewStore().pin(ids.P3), null, "the second deletes"); A.deepEqual(H().closed, ["ov-1"]); }

  // Esc while a paste waits for the focus (it never comes here): the close cancels the paste, but the sheet
  // is on the clipboard and pane t21 focused, so the record says focus "pane" and to paste with ⌘V.
  fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), storeText);
  reset({ files: { [`${APP}/AGENTS.md`]: "x" }, agents: agentsLive, terminals: [{ address: "t21", state: "live" }], panes: [{ terminal: "t21" }], focus: null });
  { const { d, cx } = await open(ids.A15, { demo: false });
    draw(d, cx);
    d.setDraft(d.viewStore().item(ids.A15), "Thursday night", cx);
    draw(d, cx); click(`dt-copy1-${ids.A15}`, cx);
    A.equal(d.pastePending(), true, "the paste is pending (its task not run)"); A.match(d.flash, /pasting it into the prompt/);
    A.ok(H().runs.some(([n, a]) => n === "pane.focus" && a?.terminal === "t21"), "its pane was focused");
    A.equal(d.staged?.terminal, "t21", "Reader stage keeps the staged terminal");
    const { tree } = draw(d, cx);
    tree._h.on_key_down({ keystroke: "escape" }, cx);
    A.deepEqual(H().closed, ["ov-1"], "Esc closes");
    await d.release();
    const rec = H().shared["ledgr.detail"].closed;
    A.equal(rec.focus, "pane", "a paste pending: the keyboard stays in its pane, not pulled back to the list"); A.equal(rec.terminal, "t21");
    A.ok(!/pasting it/.test(rec.flash), "the flash no longer says pasting…");
    A.match(rec.flash, /on the clipboard and pane t21 is focused/); A.match(rec.flash, /paste with ⌘V/);
    A.equal(W.pasteCutWords({ what: "X", where: "pane t9", lead: "L" }), "X is on the clipboard and pane t9 is focused; the dialog closed before the paste was confirmed. If it is not in the prompt there, paste with ⌘V, add a word of your own such as “L”, then Enter."); }
  // Not pending (the paste decided): Esc says focus "list" as before.
  reset({ files: { [`${APP}/AGENTS.md`]: "x" } });
  { const { d, cx } = await open(ids.Q8, { demo: false });
    d.staged = { terminal: "t21", what: "x", where: "pane t21", lead: "" }; d.pasting = 0;
    const { tree } = draw(d, cx); tree._h.on_key_down({ keystroke: "escape" }, cx); await d.release();
    A.equal(H().shared["ledgr.detail"].closed.focus, "list", "no paste pending: Esc gives the list the keyboard"); }

  // Esc while a closing act's write is pending: Done went through Reader post, so release() writes it.
  reset({ files: { [`${APP}/AGENTS.md`]: "x" }, agents: agentsLive, terminals: [{ address: "t21", state: "live" }], panes: [{ terminal: "t21" }] });
  { const { d, cx } = await open(by("A6").id, { demo: false });
    draw(d, cx); click(`dt-done-${by("A6").id}`, cx);
    A.equal([...d.unwritten.values()].filter((e) => e.type === "act" && e.payload.action === "resolve").length, 1, "Done: its act kept in unwritten until written");
    A.deepEqual(H().closed, [], "not closed before the write");
    const { tree } = draw(d, cx); tree._h.on_key_down({ keystroke: "escape" }, cx);
    await d.release();   // the write task never ran: Herdr cancels it once close() resolves
    const w = H().writes.map(([p, txt]) => (p.includes("-act-") ? JSON.parse(txt) : null)).filter(Boolean);
    A.ok(w.some((e) => e.action === "resolve" && e.item === by("A6").id), "release wrote the Done the Esc interrupted");
    A.equal(d.unwritten.size, 0, "nothing left unwritten"); A.equal(H().shared["ledgr.detail"].closed.focus, "list"); }
  // A failed write keeps the dialog open, the act still unwritten (release writes it again).
  reset({ files: { [`${APP}/AGENTS.md`]: "x" }, agents: agentsLive, terminals: [{ address: "t21", state: "live" }], panes: [{ terminal: "t21" }] });
  { const { d, cx } = await open(by("A6").id, { demo: false });
    H().failWrites = true;
    draw(d, cx); click(`dt-done-${by("A6").id}`, cx); await drain(cx);
    A.deepEqual(H().closed, [], "the write failed: the dialog stays open"); A.equal(d.closing, false, "no longer dimmed");
    A.match(d.flash, /^Not sent to the ledgr writer: disk full/); A.equal(d.unwritten.size, 1, "the act kept for release to write again");
    H().failWrites = false; d.close(); await d.release();
    A.ok(H().writes.some(([p, txt]) => p.includes("-act-") && JSON.parse(txt).action === "resolve"), "release wrote it"); }

  // Paste into trunk with paste off (the trunk's pane focused, nothing pasted): the staging closes the dialog
  // at once, so the conclude event is posted first, already in unwritten when the close comes.
  fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), storeText);
  reset({ files: { [`${APP}/AGENTS.md`]: "x" }, agents: agentsLive, terminals: [{ address: "t21", state: "live" }], panes: [{ terminal: "t21" }], focus: { terminal: "t21", shown: null } });
  { const { d, cx } = await open(ids.B3, { demo: false, open: "conclude" });
    A.ok(d.conclude, "the Conclude editor");
    d.cfg = { ...d.cfg, ui: { ...(d.cfg.ui ?? {}), pasteIntoPrompt: false } };
    d.conclude.input.set_value("answer: the pool is capped at 20.");
    d.pasting = Date.now(); d.staged = { terminal: "t21", what: "x", where: "the trunk (pane t21)", lead: "" };
    d.command("send-to-trunk", cx);
    A.equal(d.unwritten.size, 0, "another paste pending: nothing posted"); A.match(d.flash, /^Still pasting into the trunk \(pane t21\)…$/); A.ok(d.conclude, "the editor stays");
    d.pasting = 0;
    let atClose = null; const close = d.close.bind(d);
    d.close = () => { atClose = [...d.unwritten.values()].map((e) => e.type); close(); };
    d.command("send-to-trunk", cx);
    A.deepEqual(H().closed, ["ov-1"], "paste off: the staging closed the dialog at once");
    A.deepEqual(atClose, ["conclude"], "the conclude event was posted before the close");
    A.ok(String(cx.clip).startsWith("ledgr confluence"), "the confluence on the clipboard");
    await d.release();
    const ev = H().writes.map(([p, txt]) => (p.includes("-conclude-") ? JSON.parse(txt) : null)).find(Boolean);
    A.ok(ev, "release wrote the conclude event"); A.equal(ev.branch_id, ids.B3); A.equal(ev.text, "answer: the pool is capped at 20.");
    A.equal(H().shared["ledgr.detail"].closed.focus, "pane"); }

  // Opened before store.json has the record (a question just parked): open "confirm" is kept, then applied
  // once a reload brings it, with its message loaded (not left at "Loading the message…").
  { const early = JSON.parse(storeText); delete early.items[ids.Q3];
    fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), JSON.stringify(early)); }
  reset({ files: { [`${APP}/AGENTS.md`]: "x" }, agents: agentsLive, terminals: [{ address: "t21", state: "live" }], panes: [{ terminal: "t21" }] });
  { const { d, cx } = await open(ids.Q3, { demo: false, open: "confirm" });
    A.equal(d.resolve(d.viewStore()), null, "not in the store yet");
    A.equal(d.p.open, "confirm", "the open state is kept until the record resolves"); A.equal(d.confirm, null);
    const q3 = demo.item(ids.Q3), { turnPath } = await import(`${dir}/config.js`);
    H().files[turnPath(SID, q3.anchor.turn)] = FX.FIXTURE_TURNS[`${SID}:${q3.anchor.turn}`] ?? "The turn's text.";
    fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), storeText);
    A.equal(await d.reload(), true, "the reload brings it");
    draw(d, cx); await drain(cx);
    A.equal(d.confirm?.itemId, ids.Q3, "then the Branch confirmation opens"); A.equal(d.p.open, null, "applied once");
    A.equal(d.preparedFor, ids.Q3);
    const { all } = draw(d, cx);
    A.ok(!all.includes("Loading the message…"), "the question's message is read"); A.ok(UI().md.has(`dt-msg-h-${ids.Q3}`), "its message, the passage marked"); }

  // A branch in its first turn: its message column says it has not finished a turn yet; with turn 2
  // running, the newest finished turn (1) shows.
  { const first = JSON.parse(storeText), bsid = first.branches[ids.B3].sessionId;
    delete first.turns[bsid][1].stopAt;
    fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), JSON.stringify(first)); }
  reset({ files: { [`${APP}/AGENTS.md`]: "x" }, agents: agentsLive, terminals: [{ address: "t21", state: "live" }], panes: [{ terminal: "t21" }] });
  { const { d, cx } = await open(ids.B3, { demo: false });
    draw(d, cx); await drain(cx);
    const { all } = draw(d, cx);
    A.ok(all.includes(W.BRANCH_NO_TURN), "first turn running: not finished a turn yet"); A.ok(!all.includes("Loading the message…"), "not Loading the message…"); }
  { const second = JSON.parse(storeText), bsid = second.branches[ids.B3].sessionId;
    second.sessions[bsid].turn = 2; second.turns[bsid][2] = { textHead: null };
    fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), JSON.stringify(second));
    const { turnPath } = await import(`${dir}/config.js`);
    reset({ files: { [`${APP}/AGENTS.md`]: "x", [turnPath(bsid, 1)]: FX.FIXTURE_TURNS[`${bsid}:1`] }, agents: agentsLive, terminals: [{ address: "t21", state: "live" }], panes: [{ terminal: "t21" }] }); }
  { const { d, cx } = await open(ids.B3, { demo: false });
    draw(d, cx); await drain(cx);
    const { all } = draw(d, cx);
    A.ok(all.includes("THE BRANCH'S LAST MESSAGE · its turn 1"), "turn 2 running: its turn 1 shows"); A.ok(mdOf(`dt-msg-h-${ids.B3}`)?.includes("ledgr-conclusion"), "with its conclusion marked"); }
  fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), storeText);

  // Commands naming a branch by its hc name (or id) reach the dialog open on that branch, and only it.
  reset({ files: { [`${APP}/AGENTS.md`]: "x" } });
  { const { d, cx } = await open(ids.B3);
    d.command("menu:br-q3-7c1e:more", cx); A.equal(d.dd, `brmore-${ids.B3}`, "menu:<hc name>: this branch's menu");
    d.command("whole:br-q3-7c1e", cx); A.equal(d.whole, true, "whole:<hc name>");
    d.command(`whole:${ids.B3}`, cx); A.equal(d.whole, false, "whole:<branch id>");
    d.dd = null; d.command("menu:br-q2-a41b:more", cx); A.equal(d.dd, null, "another branch's name: the panel's");
    d.command("whole:A15", cx); A.equal(d.whole, false, "an item handle is not this branch"); }

  // Bad props, a gone record.
  reset();
  { H().props = { view: "detail", kind: "nope", id: "rq_1", overlay: "ov-9" }; const cx = mkcx(), d = new Detail({}, cx); const { all } = draw(d, cx);
    A.ok(all.includes("Nothing to show (unknown kind nope)"), "bad props: Nothing to show (why)"); }
  { const { d, cx } = await open("rq_gone", { kind: "ask" }); const { all } = draw(d, cx); A.ok(all.includes(W.DETAIL_GONE), "a gone record: DETAIL_GONE");
    click("dt-x", cx); A.deepEqual(H().closed, ["ov-1"], "and only Close"); }

  // ── candidates (2026-12-07, docs/design/Asks.md 7.2, 7.3): an `unconfirmed` ask and a lapsed one ──
  // The dialog (in the ask's frame since 2026-12-08): UNCONFIRMED first, no answer box (a dim line), no option to
  // pick, no Defer; Promote the rail's primary button, Done, Not needed and Ask about this icons in the footer (under
  // ⋯ until then); no level named anywhere; its rail the fold's. A lapsed one: its RESULT line and Reopen. Then the
  // acts each button posts (the store's promote, resolve, dismiss, reopen), and the panel's fold.
  reset({ files: { [`${APP}/AGENTS.md`]: "x" } });
  { const id = ids.A13;
    for (const width of [900, 500]) {
      const { d, cx } = await open(id, { width }); draw(d, cx);
      const kids = ids_(UI().ids.get("dt-left"));
      A.deepEqual(kids.slice(0, 3), [`dt-sec-unc-${id}`, `dt-quote-row-${id}`, `dt-choice-${id}`], `${width} px: what it is first (the text is the title), the quote line, then its Yes and No`);
      A.ok(!texts(UI().ids.get(`dt-sec-unc-${id}`)).includes("UNCONFIRMED"), "...no UNCONFIRMED label (2026-12-08: its words say it)");
      A.equal(texts(UI().ids.get(`dt-unc-${id}`)).join(""), W.unconfirmedWords("needed"), "its words, with the level Promote gives it (the hint)");
      A.ok(!UI().ids.has(`dt-answer-${id}`), "no answer field");
      A.equal(texts(UI().ids.get(`dt-unc-noanswer-${id}`)).join(""), W.PROMOTE_TO_ANSWER, "a dim line in its place");
      A.equal(kids.indexOf(`dt-unc-noanswer-${id}`), kids.indexOf(`dt-choice-${id}`) + 1, "...where the field would be, after its choices");
    }
    const { d, cx } = await open(id, { width: 900 }); draw(d, cx);
    const tile = UI().ids.get(`dt-tile-${id}`);
    A.ok(/^Unconfirmed, a yes or no\. Ask 13, turn \d+, found by the extractor$/.test(tile._tip) && tile._label === tile._tip, `the tile: no level, its kind, handle, turn, origin (${tile._tip})`);
    A.equal(svgsIn(tile)[0], "mods/ledgr/icons/kind-confirm.svg", "...a yes or no's glyph");
    // The only candidate: its rail of one starts shut (2026-12-09, Detail.md 18), so Promote is at the footer's right end.
    A.ok(!UI().ids.has("dt-rail"), "its rail of one: shut");
    A.ok(!UI().ids.has(`foot-${id}`) && !/\b(needed|blocking)\b/.test(texts(UI().ids.get("dt-left")).filter((x) => x !== W.unconfirmedWords("needed")).join(" ")), "no foot line; the body names no level (but in what Promote gives it)");
    A.ok(holds(UI().ids.get("dt-foot"), `dt-promote-${id}`) && texts(UI().ids.get(`dt-promote-${id}`)).includes("Promote"), "Promote: the primary button, in the footer while the rail is shut");
    A.deepEqual(ids_(UI().ids.get("dt-acts")).slice(0, 3), [`dt-done-${id}`, `dt-dismiss-${id}`, `dt-ask-${id}`], "the footer: Done, Not needed, Ask about this");
    A.ok(!UI().ids.has(`ddt-defer-${id}`) && UI().ids.has(`ddt-more-${id}`), "no Defer; More for the rest");
    d.dd = `more-${id}`; draw(d, cx);
    A.ok(UI().ids.has(`ddi-more-${id}-go`) && UI().ids.has(`ddi-more-${id}-copy`), "More: Go to anchor, Copy the text");
    A.ok(!UI().ids.has(`ddi-more-${id}-prompt`) && !UI().ids.has(`ddi-more-${id}-btw`) && !UI().ids.has(`ddi-more-${id}-promote`), "...nothing of a question's, no second Promote");
    d.dd = null;
    A.deepEqual(d.fieldsOf(d.resolve(d.viewStore())), [], "no answer field to Tab into");
    const it = () => d.viewStore().item(id);
    d.command("detail:answer:yes", cx); A.equal(it().draft, undefined, "detail:answer: no draft"); A.equal(d.flash, W.unconfirmedNoAnswerWords(it()), "...said");
    d.flash = ""; d.setDraft(it(), "yes", cx); A.equal(it().draft, undefined, "setDraft refuses it too"); A.equal(d.flash, "Ask 13 is unconfirmed: promote it to answer it.");
    d.keys.is_focused = () => true; cx.clip = null; d.command("btw", cx); A.equal(cx.clip, null, "⌘Enter: nothing staged"); A.match(d.flash, /unconfirmed: promote it/);
    d.flash = ""; d.command("copy-answer:A13", cx); A.equal(cx.clip, null, "copy-answer: nothing staged"); A.match(d.flash, /unconfirmed: promote it/);
    A.equal(d.viewStore().act(id, "draft", "x"), false, "(the store refuses a candidate's draft)");
    // A decide candidate's options are shown, never picked.
    Object.assign(it(), { kind: "decide", options: ["Pause it", "Keep it running"], recommended: null }); draw(d, cx);
    A.ok(UI().ids.has(`dt-card-${id}-0`) && UI().ids.get(`dt-card-${id}-0`)._h.on_click === undefined, "its options' cards take no click");
    // Its rail: the session's candidates in the fold's order (alone: both chevrons off; with A12 made one: 2 of 2).
    A.equal(railPos(d), "1 of 1", "the only candidate: a rail of one");
    A.ok(UI().ids.get("dt-prev")._h.on_click === undefined && UI().ids.get("dt-next")._h.on_click === undefined, "...previous and next off");
    { const a12 = d.viewStore().item(by("A12").id); Object.assign(a12, { status: "unconfirmed", levelHint: "needed", unconfirmedAt: Date.now() }); delete a12.level; }
    draw(d, cx); A.equal(railPos(d), "2 of 2", "the unconfirmed fold: A12 (seq 7) then A13, both of turn 17");
    A.deepEqual(ids_(UI().ids.get("dt-rail-list")), [`dt-rail-${by("A12").id}`, `dt-rail-${id}`], "...a rail of two: open by default, drawn");
    A.ok(/\(Ask 13, turn 17, unconfirmed, current\)$/.test(UI().ids.get(`dt-rail-${id}`)._tip), "its rail entry: its turn, unconfirmed, no level");
    A.ok(holds(UI().ids.get("dt-rail"), `dt-promote-${id}`) && !holds(UI().ids.get("dt-foot"), `dt-promote-${id}`), "...Promote back in the rail, not in the footer");
    A.equal(d.step(-1, cx), true); A.equal(d.target.id, by("A12").id, "⌘↑: the other candidate"); d.step(1, cx); A.equal(d.target.id, id);
    // Promote (demo: its own store): an open ask at the hint's level; the answer box shows at once, the dialog stays.
    draw(d, cx); click(`dt-promote-${id}`, cx);
    A.equal(it().status, "open", "Promote: open"); A.equal(it().level, "needed", "...at the hint's level"); A.equal(it().promoted, true);
    draw(d, cx);
    A.ok(UI().ids.has(`dt-answer-${id}`) && !UI().ids.has(`dt-sec-unc-${id}`) && !UI().ids.has(`dt-unc-noanswer-${id}`), "then an open ask's body: its answer field, not what a candidate is");
    A.ok(UI().ids.has(`dt-sheet-${id}`) && !UI().ids.has(`dt-promote-${id}`), "the primary button pastes the turn's answers now");
    A.ok(/, open, current\)$/.test(UI().ids.get(`dt-rail-${id}`)._tip), "its rail entry: open"); A.deepEqual(H().closed, [], "Promote leaves the dialog open");
    A.deepEqual(d.fieldsOf(d.resolve(d.viewStore())), [d.answer], "its answer box is a field now"); }
  { const { d, cx } = await open(ids.A13); draw(d, cx); click(`dt-done-${ids.A13}`, cx);
    A.equal(d.viewStore().item(ids.A13).status, "resolved", "Done: resolved"); A.deepEqual(H().closed, ["ov-1"], "...and the dialog closes"); }
  reset({ files: { [`${APP}/AGENTS.md`]: "x" } });
  { const { d, cx } = await open(ids.A13); draw(d, cx); click(`dt-dismiss-${ids.A13}`, cx);
    A.equal(d.viewStore().item(ids.A13).status, "dismissed", "Not needed: dismissed"); A.deepEqual(H().closed, ["ov-1"]); }
  // The lapsed one: RESULT, Reopen; no Done, Promote or Defer; no level. Reopen (demo) makes it an open ask.
  reset({ files: { [`${APP}/AGENTS.md`]: "x" } });
  { const id = ids.A14, { d, cx } = await open(id, { width: 900 }); draw(d, cx);
    A.equal(texts(UI().ids.get(`dt-sec-res-${id}`)).join(""), W.lapsedWords(18), "its result: not confirmed at turn 18, Reopen (no RESULT label)");
    const tip = UI().ids.get(`dt-tile-${id}`)._tip, entry = UI().ids.get(`dt-rail-${id}`)._tip;
    A.ok(/^Unconfirmed, something to do\. Ask 14, /.test(tip) && /\(Ask 14, turn 17, not confirmed, current\)$/.test(entry), `the tile: no level, its kind; its rail entry: not confirmed (${tip} / ${entry})`);
    A.equal(tileTone(UI().ids.get(`dt-tile-${id}`)), "dim", "...the tile dim (closed)");
    A.ok(!UI().ids.has(`foot-${id}`), "...and no foot line");
    A.ok(holds(UI().ids.get("dt-rail"), `dt-reopen-${id}`), "Reopen: the rail's primary button");
    for (const b of ["done", "promote", "copy1"]) A.ok(!UI().ids.has(`dt-${b}-${id}`), `no ${b}`);
    A.ok(!UI().ids.has(`ddt-defer-${id}`) && !UI().ids.has(`dt-answer-${id}`) && !UI().ids.has(`dt-sec-unc-${id}`), "no Defer, no answer field, not what a candidate is");
    A.equal(LSm.laneOf(d.viewStore(), "ask", d.viewStore().item(id), { threshold: "needed" }).lane, "closed", "its lane: CLOSED");
    click(`dt-reopen-${id}`, cx);
    const it = d.viewStore().item(id);
    A.equal(it.status, "open", "Reopen: open"); A.equal(it.level, "needed", "...an open ask at its hint's level (the promote rule)"); A.equal(it.dismissedBy, undefined); }
  // Live: each button posts the store's act, nothing else.
  fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), storeText);
  const actsOut = () => H().writes.filter(([p]) => p.includes("/spool/") && p.includes("-act-")).map(([, t]) => JSON.parse(t));
  for (const [hid, button, action, closes] of [["A13", "promote", "promote", false], ["A13", "done", "resolve", true], ["A14", "reopen", "reopen", false]]) {
    reset({ files: { [`${APP}/AGENTS.md`]: "x" }, agents: agentsLive, terminals: [{ address: "t21", state: "live" }], panes: [{ terminal: "t21" }] });
    const { d, cx } = await open(ids[hid], { demo: false }); draw(d, cx);
    click(`dt-${button}-${ids[hid]}`, cx); await drain(cx);
    const evs = actsOut().filter((e) => e.action !== "draft");
    A.equal(evs.length, 1, `live ${hid} ${button}: one act`);
    A.deepEqual({ action: evs[0].action, item: evs[0].item, session_id: evs[0].session_id }, { action, item: ids[hid], session_id: SID }, `...{action: ${action}} on ${hid}`);
    A.deepEqual(H().closed, closes ? ["ov-1"] : [], closes ? "...and the dialog closes once it is written" : "...the dialog stays");
    await d.release();
    A.equal(actsOut().filter((e) => e.action === "draft").length, 0, `${hid}: no draft posted on close`);
  }
  // The panel (demo): the fold behind the quiet line at the bottom of ASKED OF YOU (chartr P-0013), closed by default;
  // its rows, Promote, Done; the command and Enter on the line; a new candidate lights it once; a candidate in no
  // other lane or count.
  { const PNm = await import(`${dir}/panel.js`);
    const mkDemo = async () => { reset(); H().props = { view: "panel", demo: true }; const cx = mkcx(), pn = new PNm.Panel({}, cx); await drain(cx); return { pn, cx }; };
    const DS = FX.DEMO_SESSION, A13 = ids.A13, A14 = ids.A14;
    const laneCount = () => Number((texts(UI().ids.get("lane-asks")).find((x) => /^\d+ open$/.test(x)) ?? "").split(" ")[0]);
    { const { pn, cx } = await mkDemo(); draw(pn, cx);
      // Behind the quiet line (chartr P-0013): closed by default, the candidates' line is not drawn until it opens.
      A.ok(UI().ids.has("quiet-line") && !UI().ids.has("unc-line"), "the quiet line closed: no unconfirmed line yet");
      click("quiet-line", cx); draw(pn, cx);
      A.equal(texts(UI().ids.get("unc-line")).join(""), "unconfirmed (1)", "the demo: unconfirmed (1)");
      A.ok(!UI().ids.has(`row-${A13}`), "closed by default: its row not drawn");
      const keys = pn.entries.map((e) => e.key), at = keys.indexOf("unc");
      A.ok(at > 0, "the line is an entry (unc)");
      A.ok(at > Math.max(...keys.map((k, i) => (/^(group|sheet|sug):/.test(k) || (k.startsWith("item:") && pn.demoStore.item(k.slice(5))?.anchor?.turn === 17) ? i : -1))), "...after the turn groups");
      const n0 = laneCount();
      pn.folds = { older: true, deferred: true, closed: true }; draw(pn, cx);
      A.ok(!UI().ids.has(`row-${A13}`), "a candidate is in no turn group and no footer fold");
      A.ok(UI().ids.has(`row-${A14}`) && texts(UI().ids.get(`row-${A14}`)).includes("not confirmed"), "the lapsed one: in CLOSED, not confirmed");
      A.ok(!texts(UI().ids.get(`row-${A14}`)).some((x) => /^(needed|blocking|optional)$/.test(x)), "...its pill no level");
      click("unc-line", cx); draw(pn, cx);
      A.equal(pn.uncOpen.has(DS), true, "a click opens it (per session)"); A.ok(UI().ids.has(`row-${A13}`), "its row");
      const row = texts(UI().ids.get(`row-${A13}`));
      A.ok(row.includes("?") && row.includes("Ask 13") && row.includes("confirm") && row.includes("unconfirmed"), "the row: ?, handle, its kind, unconfirmed");
      A.ok(UI().ids.has(`promote-${A13}`) && !UI().ids.has(`qpaste-${A13}`), "Promote on the row, no Paste");
      A.equal(UI().ids.get("unc-line") !== undefined && pn.entries.filter((e) => e.key === `item:${A13}`).length, 1, "the row is an entry once");
      pn.hoverKey = `item:${A13}`; draw(pn, cx); A.ok(UI().ids.has(`qdone-${A13}`), "Done on the hovered row");
      A.equal(laneCount(), n0, "the lane's count does not take it");
      click(`promote-${A13}`, cx); draw(pn, cx);
      A.equal(pn.demoStore.item(A13).status, "open", "Promote (demo): an open ask"); A.equal(pn.demoStore.item(A13).level, "needed");
      A.ok(!UI().ids.has("unc-line"), "no candidate left: no line"); A.ok(UI().ids.has(`row-${A13}`), "its row now in its turn group");
      A.equal(laneCount(), n0 + 1, "...and counted"); }
    { const { pn, cx } = await mkDemo(); draw(pn, cx);
      pn.command("unconfirmed", cx); A.equal(pn.uncOpen.has(DS), true, "ledgr.unconfirmed opens it"); A.equal(pn.quiet, true, "...and the quiet line it sits behind (chartr P-0013)");
      pn.command("unconfirmed", cx); A.equal(pn.uncOpen.has(DS), false, "...and closes it"); A.equal(pn.quiet, true, "...the quiet line left open");
      pn.focusList(); draw(pn, cx); pn.cursor = "unc"; pn.listKey("enter", cx); A.equal(pn.uncOpen.has(DS), true, "Enter on the line toggles it"); draw(pn, cx);
      pn.cursor = `item:${A13}`; pn.listKey("enter", cx);
      const sp = H().overlays.at(-1)[1].props; A.deepEqual({ k: sp.kind, i: sp.id, s: sp.session }, { k: "ask", i: A13, s: DS }, "Enter on its row: its dialog");
      // A new candidate lights the line once; a new declared ask does not join it.
      draw(pn, cx); pn.fx.clear();
      pn.command("demo-ask:unconfirmed", cx); draw(pn, cx);
      A.ok(pn.fx.has(`unc:${DS}`) && UI().ids.has("unc-glow"), "a new candidate: the line lit");
      A.equal(texts(UI().ids.get("unc-line")).join(""), "unconfirmed (2)");
      pn.fx.clear(); pn.command("demo-ask:needed", cx); draw(pn, cx);
      A.equal(texts(UI().ids.get("unc-line")).join(""), "unconfirmed (2)", "demo-ask:needed is declared: an open ask, not a candidate");
      A.ok(!pn.fx.has(`unc:${DS}`), "...and the line is not lit again");
      // Closed, the quiet line takes the light itself (its candidates' line is not drawn).
      pn.command("quiet", cx); draw(pn, cx); pn.fx.clear(); pn.command("demo-ask:unconfirmed", cx); draw(pn, cx);
      A.ok(pn.fx.has(`unc:${DS}`) && UI().ids.has("quiet-glow") && !UI().ids.has("unc-line"), "the quiet line closed: a new candidate lights it"); }

    // The list's one paste block, drawn (2026-12-08, chartr P-0013; Detail.md 12; one for the list since 2026-12-10,
    // section 19): the demo's list (turn 17's asks and turn 12's A3) at some, none and all answered, paste into the
    // prompt on and off; ⌘Enter on the list; answers of two turns in one paste.
    { const { pn, cx } = await mkDemo(); draw(pn, cx);
      const ds = pn.demoStore, th = "needed", rows = ds.itemsOf(DS).filter((it) => LSm.placeOf(it, { threshold: th, now: Date.now() }) === "asks" && LSm.askLook(it, th));
      A.deepEqual([...new Set(rows.map((it) => it.anchor.turn))].sort(), [12, 17], "the demo's list: asks of two turns, 17 and 12");
      const blk = () => UI().ids.get("sheet"), bar = () => UI().ids.get("sheet-bar"), btn = () => UI().ids.get("copy-sheet");
      const ticked = () => rows.filter((it) => UI().ids.get(`tick-${it.id}`)?._role === "image").length;
      A.ok(blk() && bar() && btn(), "the list: one paste block, its bar and its button");
      A.ok(![...UI().ids.keys()].some((k) => /^(sheet|copy|sheet-bar)-\d+$/.test(k)), "...no turn's block of its own");
      A.ok(ids_(UI().ids.get("ledgr-list")).indexOf("sheet") > Math.max(...rows.map((it) => ids_(UI().ids.get("ledgr-list")).indexOf(`row-${it.id}`))), "...under the list's last row");
      A.deepEqual(texts(blk()), ["Paste 1", "⌘↵"], "some answered: no word on the block but the button's, Paste 1 and the keycap");
      A.equal(bar()._role, "progress_indicator"); A.equal(bar()._label, `2 of ${rows.length} answered`, "the bar's name: A5 drafted, A7 sent, of every turn's asks"); A.equal(bar()._tip, bar()._label, "...its tooltip the same");
      A.equal(ticked(), 2, "...as many as the rows' ticks");
      A.equal(UI().ids.get("sheet-bar-fill")?._bg !== undefined, true, "the bar's fill");
      A.equal(btn()._role, "button"); A.equal(btn()._label, "Paste 1 answer"); A.equal(btn()._tip, "Paste 1 answer into pane t21 (⌘Enter): pasted into the prompt, never sent");
      A.ok(btn()._h.on_click, "...on: a click"); A.ok(pn.entries.some((e) => e.key === "sheet") && !pn.entries.some((e) => /^(sheet|group|sug):\d+$/.test(e.key)), "...the block one entry of the cursor, `sheet` (Enter pastes); no entry names a turn");
      click("copy-sheet", cx); A.match(pn.flash, /^\(demo\) Answer for Ask 5 copied to the clipboard/, "a click: the sheet (the demo copies it)");
      // ⌘Enter (btw): only while the list holds the keyboard; every answer waiting, wherever the cursor stands.
      pn.flash = ""; pn.command("btw", cx); A.equal(pn.flash, "", "⌘Enter while the list does not hold the keyboard: nothing (the capture box's or the dialog's)");
      pn.keys.is_focused = () => true; pn.cursor = "sheet"; pn.command("btw", cx); A.match(pn.flash, /^\(demo\) Answer for Ask 5 copied/, "⌘Enter on the list: the sheet");
      pn.cursor = "lane:pins"; pn.flash = ""; pn.command("btw", cx); A.match(pn.flash, /^\(demo\) Answer for Ask 5 copied/, "...the cursor elsewhere: the same sheet");
      // An answer of another turn joins the same paste: turn 12's A3 with turn 17's A5, one sheet naming both turns.
      ds.byHandle(DS, "A3").draft = "svc-staging-reader"; pn.bump(); draw(pn, cx);
      A.deepEqual([texts(blk()), bar()._label, ticked()], [["Paste 2", "⌘↵"], `3 of ${rows.length} answered`, 3], "an answer typed in turn 12 too: Paste 2, three ticked");
      cx.clip = null; click("copy-sheet", cx); A.match(pn.flash, /^\(demo\) 2 answers \(Ask 3, Ask 5\) copied/, "...a click: both answers, whatever their turn");
      A.ok(String(cx.clip ?? "").startsWith(`ledgr answers ${DS}\nAnswers to your asks from turns 12 and 17:\nA3: svc-staging-reader\nA5: `), "...one sheet, its line naming both turns, turn 12's answer first (the order asked)");
      cx.clip = null; pn.cursor = "sheet"; pn.command("btw", cx); A.ok(String(cx.clip ?? "").includes("\nA3: svc-staging-reader\nA5: "), "...⌘Enter the same");
      cx.clip = null; pn.command("copy-answers", cx); A.ok(String(cx.clip ?? "").includes("\nA3: svc-staging-reader\nA5: "), "...and the command copy-answers (every answer waiting, not the newest turn's)");
      ds.byHandle(DS, "A3").draft = "";
      pn.keys.is_focused = () => false;
      // None answered: the bar empty, the button off, its tooltip why.
      const was = rows.map((it) => [it, it.status, it.draft]);
      for (const it of rows) { it.draft = ""; if (it.status === "answered") it.status = "open"; }
      pn.bump(); draw(pn, cx);
      A.deepEqual(texts(blk()), ["Paste 0", "⌘↵"], "none answered: Paste 0"); A.equal(bar()._label, `0 of ${rows.length} answered`); A.equal(ticked(), 0);
      A.equal(btn()._h.on_click, undefined, "...off: no click"); A.equal(btn()._tip, W.SHEET_NOTHING, "...its tooltip why"); A.equal(btn()._label, "Paste 0 answers");
      // All answered.
      for (const it of rows) it.draft = "Yes";
      pn.bump(); draw(pn, cx);
      A.deepEqual(texts(blk()), [`Paste ${rows.length}`, "⌘↵"], `all answered: Paste ${rows.length}`); A.equal(bar()._label, `${rows.length} of ${rows.length} answered`); A.equal(ticked(), rows.length);
      A.equal(UI().ids.get("sheet-bar-fill")._wpx, "100%", "...a full bar");
      // Paste into the prompt off: Copy N.
      pn.cfg = { ...pn.cfg, ui: { ...(pn.cfg.ui ?? {}), pasteIntoPrompt: false } }; draw(pn, cx);
      A.deepEqual(texts(blk()), [`Copy ${rows.length}`, "⌘↵"], "paste off: Copy N"); A.equal(btn()._label, `Copy ${rows.length} answers`);
      A.equal(btn()._tip, `Copy ${rows.length} answers for pane t21 (⌘Enter): clipboard + focus the pane; nothing is typed`);
      for (const it of rows) it.draft = "";
      pn.bump(); draw(pn, cx);
      A.deepEqual(texts(blk()), ["Copy 0", "⌘↵"], "paste off, none answered: Copy 0"); A.equal(btn()._h.on_click, undefined);
      for (const [it, status, draft] of was) { it.status = status; it.draft = draft; }
      // The threshold menu is not drawn (chartr P-0013: the settings dialog's Threshold row is the one place).
      A.ok(![...UI().ids.keys()].some((k) => k.startsWith("ddt-") || k.startsWith("ddp-")), "no menu on the panel");
      const nOv = H().overlays.length; pn.command("menu:threshold", cx);
      A.equal(H().overlays.length, nOv + 1); A.equal(H().overlays.at(-1)[1].props.view, "settings", "menu:threshold opens the settings dialog"); }

    // The quiet line, drawn: closed and open, each part empty and not (the demo; then parts emptied one by one).
    { const { pn, cx } = await mkDemo(); draw(pn, cx);
      const ds = pn.demoStore, at = () => ({ threshold: "needed", now: Date.now() });
      const words = () => texts(UI().ids.get("quiet-line")).join("");
      const q0 = LSm.quietOf(ds.itemsOf(DS), { ...at(), archived: ds.d.sessions[DS].archived });
      A.equal(words(), q0.words, `closed: its words (${q0.words})`); A.ok(/^1 unconfirmed · /.test(words()) && / closed · 3 archived$/.test(words()), "...the candidate first, the archive last");
      A.equal(UI().ids.get("quiet-line")._label, q0.words, "...its name"); A.equal(UI().ids.get("quiet-line")._tip, W.QUIET_TIP, "...its tooltip");
      for (const id of ["unc-line", "fold-older", "fold-deferred", "fold-closed", "arch-items"]) A.ok(!UI().ids.has(id), `closed: no ${id}`);
      const ks = pn.entries.map((e) => e.key);
      A.equal(ks.at(-1), "quiet", "the quiet line: the list's last entry while closed");
      pn.focusList(); pn.cursor = "quiet"; pn.listKey("enter", cx); draw(pn, cx);
      A.equal(pn.quiet, true, "Enter on it opens it");
      const parts = (["unc-line", "fold-older", "fold-deferred", "fold-closed"]).filter((id) => UI().ids.has(id));
      A.deepEqual(parts, ["unc-line", ...(q0.counts.older ? ["fold-older"] : []), ...(q0.counts.deferred ? ["fold-deferred"] : []), "fold-closed"], "open: a line per part that holds something");
      A.equal(texts(UI().ids.get("fold-closed")).join(""), `closed (${q0.counts.closed})`); A.equal(UI().ids.get("fold-closed")._tip, W.QUIET_FOLD_TIPS.closed);
      const ks2 = pn.entries.map((e) => e.key), iq = ks2.indexOf("quiet");
      A.deepEqual(ks2.slice(iq, iq + parts.length + 1), ["quiet", "unc", ...(q0.counts.older ? ["fold:older"] : []), ...(q0.counts.deferred ? ["fold:deferred"] : []), "fold:closed"], "...each an entry, in order");
      A.ok(!UI().ids.has("arch-items"), "CLOSED shut: its rows and its archived line not drawn");
      pn.cursor = "fold:closed"; pn.listKey("enter", cx); draw(pn, cx);
      A.equal(pn.folds.closed, true, "Enter on closed opens it"); A.ok(UI().ids.has("arch-items"), "...its archived line under its rows");
      A.ok(UI().ids.has(`row-${A14}`), "...its rows (the lapsed candidate)");
      if (q0.counts.deferred) { click("fold-deferred", cx); draw(pn, cx); A.equal(pn.folds.deferred, true, "a click on deferred opens it"); A.ok(UI().ids.has(`row-${by("A4").id}`), "...its row"); }
      click("quiet-line", cx); draw(pn, cx); A.equal(pn.quiet, false, "a click closes the quiet line");
      for (const id of ["unc-line", "fold-closed", `row-${A14}`]) A.ok(!UI().ids.has(id), `closed again: no ${id}`);
      pn.command("archived", cx); draw(pn, cx); A.equal(pn.quiet, true, "ledgr.archived opens it, CLOSED and its archived rows"); A.ok(UI().ids.has("arch-items"));
      // Each part empty in turn: its line goes; nothing behind it at all: no quiet line.
      ds.d.sessions[DS].archived = 0; pn.archRows.set(DS, { list: [], count: 0, loading: false, error: null });
      for (const it of ds.itemsOf(DS)) if (LSm.placeOf(it, at()) === "unconfirmed") ds.setStatus(it, "dismissed");
      pn.bump(); draw(pn, cx); A.ok(!UI().ids.has("unc-line") && !/unconfirmed/.test(words()), "no candidate: no unconfirmed line, not in the words");
      for (const it of ds.itemsOf(DS)) if (LSm.placeOf(it, at()) === "deferred") { it.status = "open"; it.updatedAt = Date.now(); }
      pn.bump(); draw(pn, cx); A.ok(!UI().ids.has("fold-deferred") && !/deferred/.test(words()), "nothing deferred: no deferred line");
      A.ok(UI().ids.has("fold-closed") && /closed$/.test(words()), "closed items left: closed alone");
      for (const it of ds.itemsOf(DS)) if (LSm.placeOf(it, at()) === "closed" || LSm.placeOf(it, at()) === "older") delete ds.d.items[it.id];
      pn.bump(); draw(pn, cx); A.ok(!UI().ids.has("quiet-line") && !pn.entries.some((e) => e.key === "quiet"), "nothing behind it: no quiet line, no entry"); }
  }

  // A3 (two days old, counted: Asks.md 7.1 and 7.3, commit 7): drawn in ASKED OF YOU, never under OLDER THAN A DAY, whose
  // fold the demo's open items no longer reach. Since 2026-12-10 (Detail.md 19) ASKED OF YOU is one flat list: A3 is
  // drawn at once, after turn 17's asks, its turn on its tag (folded under turn 12's group head before).
  { const PNm = await import(`${dir}/panel.js`); reset(); H().props = { view: "panel", demo: true };
    const cx = mkcx(), pn = new PNm.Panel({}, cx); await drain(cx); pn.folds.older = true; pn.quiet = true;
    const A3 = by("A3").id, at = { threshold: "needed", now: Date.now() }, ds = pn.demoStore, DS = FX.DEMO_SESSION;
    A.equal(LSm.placeOf(ds.item(A3), at), "asks", "A3: placeOf asks");
    draw(pn, cx);
    const ks = pn.entries.map((e) => e.key), t17 = ds.itemsOf(DS).filter((it) => it.anchor?.turn === 17 && LSm.placeOf(it, at) === "asks" && LSm.askLook(it, "needed"));
    A.ok(UI().ids.has(`row-${A3}`) && ks.includes(`item:${A3}`), "A3 drawn at once: nothing folds it");
    A.ok(!ks.some((k) => /^(group|sheet|sug):/.test(k)) && ![...UI().ids.keys()].some((k) => /^grp-/.test(k)), "...no turn group head, no entry that names a turn");
    A.ok(t17.length > 1 && t17.every((it) => ks.indexOf(`item:${it.id}`) >= 0 && ks.indexOf(`item:${it.id}`) < ks.indexOf(`item:${A3}`)), "...after every one of turn 17's (the newest turn first)");
    A.deepEqual([texts(UI().ids.get(`row-turn-${A3}`)), UI().ids.get(`row-turn-${A3}`)?._tip], [["turn 12"], "Asked at turn 12"], "...its tag: turn 12, its tooltip when it was asked");
    A.ok(t17.every((it) => texts(UI().ids.get(`row-turn-${it.id}`)).join("") === "turn 17"), "...and each of turn 17's rows its own: the list holds two turns");
    A.ok(String(UI().ids.get(`row-${A3}`)?._label).includes("Ask 3, turn 12, open") && String(UI().ids.get(`row-${A3}`)?._tip).startsWith("Needed, something to give. Ask 3, turn 12, open"),
      "...its accessible name and its tooltip name the turn too");
    A.ok(!UI().ids.has(`row-turn-${by("A13").id}`) && !UI().ids.has(`row-turn-${by("Q8").id}`), "no tag outside the list (a candidate, a question)");
    // Behind the quiet line (chartr P-0013) a part with nothing is not drawn: no OLDER THAN A DAY line, none in its words.
    A.ok(UI().ids.has("quiet-line") && !UI().ids.has("fold-older") && !/older/.test(texts(UI().ids.get("quiet-line")).join("")), "OLDER THAN A DAY: nothing of the demo's (A3 was its one item)");
    const laneN = Number((texts(UI().ids.get("lane-asks")).find((x) => /^\d+ open$/.test(x)) ?? "").split(" ")[0]);
    A.equal(laneN, ds.itemsOf(DS).filter((it) => ds.counts(it) && LSm.placeOf(it, at) === "asks").length, "the lane's count is counts' over the lane (A3 in it)");
    A.ok(ds.counts(ds.item(A3)), "A3 counts");
    // Five turns: an open ask declared at each of turns 13, 14 and 15 besides turn 17's and turn 12's. Every one drawn,
    // none folded, each tagged with its turn; the cards first (turn 17's A6 and A15), then the rest, newest turn first.
    const s0 = ds.d.sessions[DS];
    for (const turn of [13, 14, 15]) ds.apply({ v: 1, id: `five-${turn}`, type: "asks", at: Date.now(), terminal: s0.terminal, session_id: DS, turn, source: "block",
      asks: [{ text: `Confirm the proofing time for batch ${turn}`, kind: "confirm", level: "needed", options: [], recommended: null, quote: null }] });
    pn.bump(); draw(pn, cx);
    const listed = LSm.askList(ds.itemsOf(DS).filter((it) => LSm.placeOf(it, at) === "asks"), "needed").listed, k5 = pn.entries.map((e) => e.key);
    A.deepEqual([...new Set(listed.map((it) => it.anchor.turn))], [17, 15, 14, 13, 12], "five turns on the list, the newest first after the cards");
    A.ok(listed.every((it) => UI().ids.has(`row-${it.id}`) && texts(UI().ids.get(`row-turn-${it.id}`)).join("") === `turn ${it.anchor.turn}`), `every listed ask drawn and tagged with its turn (${listed.length}), none folded`);
    A.deepEqual(k5.filter((k) => listed.some((it) => k === `item:${it.id}`)), listed.map((it) => `item:${it.id}`), "...in askList's order (the dialog's rail walks the same)");
    A.equal(k5.filter((k) => k === "sheet").length, 1, "...one paste block for all five turns");
    // One turn left (every other turn's closed): no row carries a tag.
    for (const it of listed) if (it.anchor.turn !== 17) ds.d.items[it.id].status = "resolved";
    pn.bump(); draw(pn, cx);
    A.ok(t17.every((it) => UI().ids.has(`row-${it.id}`) && !UI().ids.has(`row-turn-${it.id}`)), "one turn left on the list: no tag on any row");
    A.ok(!String(UI().ids.get(`row-${ids.A15}`)?._label).includes("turn 17"), "...nor in its name"); }
  // The asks below the threshold (2026-12-10, Detail.md 19): one "below threshold (N)" fold behind the quiet line, after
  // the candidates' line, in place of a line at the bottom of each turn's group; its rows with Promote; its key `sug`.
  { const PNm = await import(`${dir}/panel.js`); reset(); H().props = { view: "panel", demo: true };
    const cx = mkcx(), pn = new PNm.Panel({}, cx); await drain(cx);
    const ds = pn.demoStore, DS = FX.DEMO_SESSION, A12 = by("A12").id, A3 = by("A3").id;
    ds.item(A12).level = "optional"; Object.assign(ds.item(A3), { level: "optional", updatedAt: Date.now() }); pn.bump(); draw(pn, cx);
    A.ok(!UI().ids.has(`row-${A12}`) && !UI().ids.has(`row-${A3}`) && !UI().ids.has("sug-line"), "two suggestions (turn 17's A12, turn 12's A3): out of the list, the quiet line closed");
    A.ok(/^1 unconfirmed · 2 below threshold\b/.test(texts(UI().ids.get("quiet-line")).join("")), "...the quiet line names them: 2 below threshold, after the candidates");
    click("quiet-line", cx); draw(pn, cx);
    const ks = pn.entries.map((e) => e.key);
    A.deepEqual(texts(UI().ids.get("sug-line")), ["below threshold (2)"], "open: one below-threshold line for every turn's");
    A.ok(ks.indexOf("unc") < ks.indexOf("sug") && ks.indexOf("sug") < ks.indexOf("fold:closed") && !ks.some((k) => /^sug:/.test(k)), "...after the candidates' line, before the footer's folds; its key `sug`");
    A.ok(/set in Settings\): kept, not counted on the chip/.test(UI().ids.get("sug-line")._tip), "...its tooltip the old line's");
    pn.focusList(); pn.cursor = "sug"; pn.listKey("enter", cx); draw(pn, cx);
    const k2 = pn.entries.map((e) => e.key);
    A.ok(pn.sugOpen.has(DS) && UI().ids.has(`row-${A12}`) && UI().ids.has(`row-${A3}`) && k2.indexOf(`item:${A12}`) < k2.indexOf(`item:${A3}`), "Enter opens it: its rows, the newest turn first");
    A.ok(UI().ids.has(`promote-${A12}`) && UI().ids.has(`promote-${A3}`), "...each with Promote");
    pn.command("suggestions", cx); A.equal(pn.sugOpen.has(DS), false, "the command suggestions closes it");
    pn.quiet = false; pn.command("below-threshold", cx); A.ok(pn.sugOpen.has(DS) && pn.quiet, "...below-threshold opens it, and the quiet line it sits behind");
    // A new suggestion lights the fold, the quiet line while it is closed.
    draw(pn, cx); pn.fx.clear(); pn.command("demo-ask:optional", cx); draw(pn, cx);
    A.ok(pn.fx.has(`sug:${DS}`) && UI().ids.has("sug-glow"), "a new suggestion: the fold lit");
    pn.command("quiet", cx); draw(pn, cx); pn.fx.clear(); pn.command("demo-ask:optional", cx); draw(pn, cx);
    A.ok(pn.fx.has(`sug:${DS}`) && UI().ids.has("quiet-glow") && !UI().ids.has("sug-line"), "...the quiet line closed: it takes the light"); }

  // ── links (2026-11-10) ─────────────────────────────────────────────────
  const LK = await import(`${dir}/links.js`);
  const tvOf = (id) => UI().ids.get(`${id}-box`)?._kids?.[0];
  const withUrls = (cx) => { cx.opened = []; cx.open_url = (u) => { cx.opened.push(u); }; return cx; };
  // The demo: A15's turn 17 holds `reports/pool-settings.md`, a link under the private form; the message (its reply,
  // opened under the quote line: 2026-12-08, Detail.md 10.3), the ask's text and its explanation take link clicks; a
  // question's verbatim text takes none. The demo runs nothing.
  reset();
  { const { d, cx } = await open(ids.A15, { width: 900 }); withUrls(cx); draw(d, cx); click(`dt-reply-${ids.A15}`, cx); draw(d, cx);
    A.ok(UI().md.get(`dt-msg-b-${ids.A15}`).includes(`[\`reports/pool-settings.md\`](${LK.linkFor({ path: "reports/pool-settings.md" })})`), "the message's code span path is a link, the code kept as its label");
    for (const id of [`dt-msg-b-${ids.A15}`, `dt-msg-h-${ids.A15}`, `dt-text-${ids.A15}`, `dt-summary-${ids.A15}`]) A.equal(typeof tvOf(id)?._h.on_link_click, "function", `${id} takes link clicks`);
    tvOf(`dt-msg-b-${ids.A15}`)._h.on_link_click(LK.linkFor({ path: "reports/pool-settings.md" }), cx);
    A.equal(d.flash, W.LINK_WORDS.demo("reports/pool-settings.md", ["/Users/example/src/shop-api/reports/pool-settings.md"], "the default app"), "the demo says where it would look");
    await drain(cx); A.deepEqual(H().execs ?? [], [], "the demo runs nothing");
    tvOf(`dt-msg-b-${ids.A15}`)._h.on_link_click("https://example.com/runbook", cx);
    A.deepEqual(cx.opened, ["https://example.com/runbook"], "a web link: cx.open_url"); A.equal(d.flash, W.LINK_WORDS.web("https://example.com/runbook")); }
  { const { d, cx } = await open(ids.Q8, { width: 900 }); draw(d, cx);
    A.equal(tvOf(`dt-text-${ids.Q8}`)?._h.on_link_click, undefined, "a question's text is verbatim: no links");
    A.ok(!UI().md.get(`dt-text-${ids.Q8}`).includes("ledgr.invalid"), "and no path made a link"); }
  // Live: the session's folder holds src/app.js; the repository's top (git's answer) holds lib/root.js.
  const WK = path.join(dir, "work"), REPO = path.join(dir, "repo");
  fs.mkdirSync(path.join(WK, "src"), { recursive: true }); fs.writeFileSync(path.join(WK, "src/app.js"), "x");
  fs.mkdirSync(path.join(REPO, "lib"), { recursive: true }); fs.writeFileSync(path.join(REPO, "lib/root.js"), "x");
  { const live = JSON.parse(storeText); live.sessions[SID].cwd = WK; fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), JSON.stringify(live)); }
  { const a15 = demo.item(ids.A15), { turnPath } = await import(`${dir}/config.js`);
    const MSG = `Changed \`src/app.js:12\` and lib/root.js; see https://example.com/pr/7 and docs/missing.md.\n\n${a15.anchor.quote}`;
    reset({ files: { [`${APP}/AGENTS.md`]: "x", [turnPath(SID, a15.anchor.turn)]: MSG }, agents: agentsLive, terminals: [{ address: "t21", state: "live" }], panes: [{ terminal: "t21" }] });
    H().execFn = (cmd) => (cmd === "git" ? { code: 0, stdout: `${REPO}\n`, stderr: "" } : { code: 0, stdout: "", stderr: "" }); }
  { const { d, cx } = await open(ids.A15, { demo: false, width: 900 }); withUrls(cx);
    draw(d, cx); click(`dt-reply-${ids.A15}`, cx); draw(d, cx);
    const md = UI().md.get(`dt-msg-b-${ids.A15}`), click1 = (url) => { draw(d, cx); tvOf(`dt-msg-b-${ids.A15}`)._h.on_link_click(url, cx); };
    for (const [p, line] of [["src/app.js", 12], ["lib/root.js", null], ["docs/missing.md", null]]) A.ok(md.includes(`](${LK.linkFor({ path: p, line })})`), `${p} linked`);
    A.ok(md.includes("https://example.com/pr/7"), "a URL left as written");
    click1("https://example.com/pr/7"); A.deepEqual(cx.opened, ["https://example.com/pr/7"]); A.deepEqual(H().execs ?? [], [], "a web link starts no process");
    // A path in the session's folder, with open (the default).
    click1(LK.linkFor({ path: "src/app.js", line: 12 })); A.equal(d.flash, W.LINK_WORDS.looking("src/app.js:12")); await drain(cx);
    A.deepEqual(H().execs, [["open", [`${WK}/src/app.js`], { timeout: 5000 }]], "found in the session's folder: open <path>, 5 s");
    A.equal(d.flash, W.LINK_WORDS.opened(`${WK}/src/app.js:12`, "the default app"));
    draw(d, cx); A.ok(UI().ids.has("dt-link-reveal") && UI().ids.has("dt-link-copy"), "Reveal in Finder and Copy path on the status line");
    click("dt-link-copy", cx); A.equal(cx.clip, `${WK}/src/app.js`, "Copy path: the absolute path"); A.equal(d.flash, W.LINK_WORDS.copied(`${WK}/src/app.js`));
    draw(d, cx); click("dt-link-reveal", cx); await drain(cx);
    A.deepEqual(H().execs.at(-1), ["open", ["-R", `${WK}/src/app.js`], { timeout: 5000 }], "Reveal in Finder: open -R"); A.equal(d.flash, W.LINK_WORDS.revealed(`${WK}/src/app.js`));
    // zed at the line; a path only under the repository's top (git asked once); a relative markdown link as
    // a TextView may hand it over raw.
    d.cfg = { ...d.cfg, links: { editor: "zed" } }; H().execs = [];
    click1(LK.linkFor({ path: "src/app.js", line: 12 })); await drain(cx); A.deepEqual(H().execs, [["zed", [`${WK}/src/app.js:12`], { timeout: 5000 }]], "zed <path>:<line>");
    H().execs = []; click1(LK.linkFor({ path: "lib/root.js" })); await drain(cx);
    A.deepEqual(H().execs.map((e) => e.slice(0, 2)), [["git", ["-C", WK, "rev-parse", "--show-toplevel"]], ["zed", [`${REPO}/lib/root.js`]]], "not in the folder: the repository's top, then opened");
    A.equal(d.flash, W.LINK_WORDS.opened(`${REPO}/lib/root.js`, "Zed"));
    H().execs = []; click1("src/app.js#L3"); await drain(cx); A.deepEqual(H().execs, [["zed", [`${WK}/src/app.js:3`], { timeout: 5000 }]], "a relative markdown link, #L3");
    // Found nowhere: where it looked, no process, no chips.
    H().execs = []; click1(LK.linkFor({ path: "docs/missing.md" })); await drain(cx);
    A.equal(d.flash, W.LINK_WORDS.missing("docs/missing.md", [`${WK}/docs/missing.md`, `${REPO}/docs/missing.md`]), "the status line names the places looked");
    A.deepEqual(H().execs, [], "git answered once (cached); nothing opened"); draw(d, cx); A.ok(!UI().ids.has("dt-link-reveal"), "no chips for a path not found");
    // The editor not on PATH: said, and the chips still offered.
    H().execFn = () => { throw new Error("program not found"); };
    click1(LK.linkFor({ path: "src/app.js" })); await drain(cx);
    A.equal(d.flash, W.LINK_WORDS.failed(`${WK}/src/app.js`, "zed did not start (is it on your login shell's PATH?)")); draw(d, cx); A.ok(UI().ids.has("dt-link-copy"));
    // Other schemes open nothing; the dialog stayed open throughout.
    H().execs = []; click1("mailto:a@b.c"); A.equal(d.flash, W.LINK_WORDS.refused("mailto:a@b.c")); await drain(cx); A.deepEqual(H().execs, []);
    A.deepEqual(H().closed, [], "a link never closes the dialog"); H().execFn = null; }
  fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), storeText);
  // A session with no folder recorded: a relative path cannot be looked for.
  { const nf = JSON.parse(storeText); nf.sessions[SID].cwd = ""; fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), JSON.stringify(nf)); }
  reset({ files: { [`${APP}/AGENTS.md`]: "x" }, agents: agentsLive, terminals: [{ address: "t21", state: "live" }], panes: [{ terminal: "t21" }] });
  { const { d, cx } = await open(ids.A15, { demo: false }); d.openLink(LK.linkFor({ path: "src/app.js" }), cx);
    A.equal(d.flash, W.LINK_WORDS.noFolder("src/app.js")); await drain(cx); A.deepEqual(H().execs ?? [], []); }
  fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), storeText);

  // ── code that copies with a click (2026-12-10, Detail.md 20) ───────────
  // Wherever the dialog draws an agent's markdown with links (an ask's text, its explanation, its reply, a checklist's
  // line; a question's, a pin's and a branch's message), a code span that is not a path copies on a click (a copy link,
  // the span as written its label), and a text holding a fenced block is drawn in parts, the block in a part of its
  // own with a copy button beside its top right. A copy writes the clipboard and the status line only: nothing staged,
  // focused, pasted, run, opened or closed. The reply's passage stays one block, marked, brought into view by its index.
  { const findTv = (node, vid) => { if (!node || typeof node !== "object") return null; if (node._tv === vid) return node; for (const k of node._kids ?? []) { const f = findTv(k, vid); if (f) return f; } return null; };
    const CMD = "npm run seed -- --menu spring", BLOCK = "make starters\nmake mains --flour rye";
    const SUM = `Seed the spring menu and tell me what it prints: run \`$ ${CMD}\` in the shop folder.\n\nIf it fails, run these and paste what they print:\n\n\`\`\`sh\n${BLOCK}\n\`\`\`\n\nThen I can set the launch date.`;
    reset();
    const id = ids.A15, { d, cx } = await open(id, { width: 900 }), it = d.viewStore().item(id);
    it.summary = SUM; it.text = "Seed the spring menu with `make seed` and say what it prints"; const { tree } = draw(d, cx);
    const col = UI().ids.get(`dt-summary-${id}-box`)?._kids?.[0];
    A.equal(col?._id, `dt-summary-${id}-parts`, "an explanation with a fenced block: drawn in parts, in one column inside its box");
    A.deepEqual((col?._kids ?? []).map((k) => k?._id ?? k?._tv), [`dt-summary-${id}-0`, `dt-summary-${id}-1`, `dt-summary-${id}-2`], "...the text before, the block, the text after");
    A.ok(UI().md.get(`dt-summary-${id}-0`).includes(`[\`$ ${CMD}\`](${LK.copyLinkFor(`$ ${CMD}`)})`), "...the inline command a copy link, the code span as written its label");
    A.equal(UI().md.get(`dt-summary-${id}-1-md`), `\`\`\`sh\n${BLOCK}\n\`\`\``, "the block drawn as its markdown, exactly as written, in a TextView of its own");
    A.equal(UI().md.get(`dt-summary-${id}-2`).trim(), "Then I can set the launch date.", "the text after it (its lines as written)");
    for (const k of [`dt-summary-${id}-0`, `dt-summary-${id}-1-md`, `dt-summary-${id}-2`]) A.equal(findTv(tree, k)?._selectable, true, `${k}: selectable`);
    for (const k of [`dt-summary-${id}-0`, `dt-summary-${id}-2`]) A.equal(typeof findTv(tree, k)?._h.on_link_click, "function", `${k}: its links take clicks`);
    const blk = UI().ids.get(`dt-summary-${id}-1`), btn = UI().ids.get(`dt-summary-${id}-1-copy`);
    A.deepEqual([btn?._role, btn?._label, btn?._tip, svgsIn(btn)], ["button", W.CODE_WORDS.copy, W.CODE_WORDS.copy, ["mods/ledgr/icons/copy.svg"]], "its copy button: an icon, its word Copy its tooltip and name only");
    A.equal(W.CODE_WORDS.copy, "Copy");
    A.ok(blk._kids.at(-1)?._id === `dt-summary-${id}-1-copy` && blk._kids[0]?._id === `dt-summary-${id}-1-code` && blk._calls.some((c) => c[0] === "items_start"), "...beside the block, at its top");
    A.ok(!texts(blk).includes(W.CODE_WORDS.copy), "...no word on the surface");
    { const svgText = fs.readFileSync(path.join(MOD, "icons", "copy.svg"), "utf8");
      A.ok(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1\.5" stroke-linecap="round" stroke-linejoin="round">/.test(svgText)
        && svgText.endsWith("</svg>\n") && /<rect [^>]*rx="[\d.]+"\/>/.test(svgText) && /<path d="M[^"]+"\/>/.test(svgText), "icons/copy.svg: 16 × 16, stroked in currentColor, two sheets (a rounded front sheet, the back one's edge)"); }
    A.ok(UI().md.get(`dt-text-${id}`).includes(`[\`make seed\`](${LK.copyLinkFor("make seed")})`), "the ask's title: its code span a copy link");
    const before = JSON.stringify([globalThis.__staged.length, H().runs, H().overlays, H().closed, H().focus, H().shared["ledgr.detail"]?.closed ?? null]);
    click(`dt-summary-${id}-1-copy`, cx);
    A.equal(cx.clip, BLOCK, "the block's button: its content, no fence line, no final line break");
    A.equal(d.flash, `(demo) ${W.codeCopiedWords(BLOCK)}`, "the status line says it (the demo's mark first)"); A.equal(W.codeCopiedWords(BLOCK), "Copied 2 lines");
    findTv(tree, `dt-summary-${id}-0`)._h.on_link_click(LK.copyLinkFor(`$ ${CMD}`), cx);
    A.equal(cx.clip, CMD, "the inline command's link: the code, its one shell prompt dropped"); A.equal(d.flash, `(demo) Copied: ${CMD}`);
    const LONG = `bake --at 220 --steam --flour rye --starter levain --hydration 78 --loaves 12`;
    d.openLink(LK.copyLinkFor(LONG), cx); A.equal(cx.clip, LONG, "a long line copied whole");
    A.equal(d.flash, `(demo) Copied: ${LONG.slice(0, W.CODE_CUT - 1).trimEnd()}…`, "...the status line cuts it at 60 characters"); A.equal(W.CODE_CUT, 60);
    A.equal(W.codeCopiedWords("x".repeat(60)), `Copied: ${"x".repeat(60)}`, "60 characters: whole");
    d.demo = false; d.openLink(LK.copyLinkFor("make mains"), cx); A.equal(d.flash, "Copied: make mains", "out of the demo: no mark"); d.demo = true;
    await drain(cx);
    A.equal(JSON.stringify([globalThis.__staged.length, H().runs, H().overlays, H().closed, H().focus, H().shared["ledgr.detail"]?.closed ?? null]), before, "a copy stages nothing, runs no command, opens or closes nothing, focuses no pane");
    A.deepEqual(H().execs ?? [], [], "...and starts no process");
    draw(d, cx); A.ok(!UI().ids.has("dt-link-reveal") && !UI().ids.has("dt-link-copy"), "...and offers no Reveal or Copy path");
    // A checklist's line is drawn as markdown: its code span copies too.
    it.checklist = ["Run `make starters` in the shop folder", "Say what it printed"]; d.setDraft(it, "", cx); draw(d, cx);
    A.ok(UI().md.get(`dt-check-text-${id}-0`).includes(`[\`make starters\`](${LK.copyLinkFor("make starters")})`), "a checklist's line: its code span a copy link");
    delete it.checklist; d.setDraft(it, "", cx);
    // The reply, opened: a block before the passage and one inside it; the passage is still one block, marked, and
    // brought into view by its index among the body's parts.
    const key = `${it.anchor.sessionId}:${it.anchor.turn}`, Q = it.anchor.quote;
    d.passages.set(key, `Before the cutover, warm the cache:\n\n\`\`\`sh\nmake warm --menu spring\n\`\`\`\n\n${Q}\n\`\`\`\nbake --at 220\n\`\`\`\n\nAfter that, \`make launch\`.`);
    draw(d, cx); click(`dt-reply-${id}`, cx); draw(d, cx);
    const kids = (UI().ids.get("dt-left")?._kids ?? []).map((k) => k?._id ?? null), at = kids.indexOf(`dt-msg-hw-${id}`);
    A.ok(at > 0 && kids[at - 1] === `dt-msg-bw-${id}` && kids[at + 1] === `dt-msg-aw-${id}`, "the reply with blocks: three blocks as before, the passage between");
    A.deepEqual(d.leftScroll._to, [at], "the passage brought into view by its index, as before");
    A.equal(UI().ids.get(`dt-msg-hw-${id}`)._border, COLOR("accent"), "...marked by its accent edge");
    A.ok(mdOf(`dt-msg-h-${id}`).includes(String(Q).slice(0, 40)), "...holding the quote");
    A.ok(UI().ids.has(`dt-msg-b-${id}-1-copy`) && UI().ids.has(`dt-msg-h-${id}-1-copy`), "a block before the passage and one inside it, each with its button");
    click(`dt-msg-h-${id}-1-copy`, cx); A.equal(cx.clip, "bake --at 220", "the passage's block copied");
    click(`dt-msg-b-${id}-1-copy`, cx); A.equal(cx.clip, "make warm --menu spring", "the block before it copied");
    A.ok(UI().md.get(`dt-msg-a-${id}`).includes(LK.copyLinkFor("make launch")), "the text after: one TextView, its code span a copy link"); }
  // A question's, a pin's and a branch's message: the same renderer, the same button.
  for (const h of ["Q3", "P1"]) {
    reset();
    const xid = ids[h], { d, cx } = await open(xid, { width: 900 }), x = h === "P1" ? d.viewStore().pin(xid) : d.viewStore().item(xid);
    const key = h === "P1" ? `${x.sessionId}:${x.anchor?.turn}` : `${x.anchor?.sessionId}:${x.anchor?.turn}`;
    d.passages.set(key, "Proof the dough first:\n\n```\nproof --hours 12\n```");
    draw(d, cx);
    A.ok(UI().ids.has(`dt-msg-b-${xid}-1-copy`), `${h}: its message's block has its button`);
    click(`dt-msg-b-${xid}-1-copy`, cx); A.equal(cx.clip, "proof --hours 12", `${h}: the block copied`);
  }
  { reset(); const { d, cx } = await open(ids.B3, { width: 900 }); draw(d, cx);
    A.ok(svgsIn(UI().ids.get(`dt-msg-hw-${ids.B3}`)).includes("mods/ledgr/icons/copy.svg"), "a branch: its ledgr-conclusion block, the marked passage, has its button");
    const b = [...UI().ids.keys()].find((k) => k.startsWith(`dt-msg-h-${ids.B3}-`) && k.endsWith("-copy"));
    click(b, cx); A.ok(String(cx.clip).startsWith("answer: The failure is real"), "...and copies the block's content"); }
  // Verbatim text (a question's own words, an answer, a pin's passage) is never split and takes no click.
  { reset(); const { d, cx } = await open(ids.Q8, { width: 900 }); d.viewStore().item(ids.Q8).text = "Run `x`\n\n```\ny\n```"; draw(d, cx);
    A.ok(UI().md.has(`dt-text-${ids.Q8}`) && !UI().ids.has(`dt-text-${ids.Q8}-parts`) && !UI().md.get(`dt-text-${ids.Q8}`).includes("ledgr.invalid"), "a question's verbatim text: one TextView, no copy link, no block of its own"); }
  // Code in an answer card (2026-12-10, Detail.md 20.5): a label or a consequence holding a code span is drawn as
  // markdown with the dialog's link handler, so the span copies (copyCode) and the status line says so; the card's click
  // picks CARD_CLICK_MS later through the dialog's timer, and not at all when a link of that card was clicked within that
  // window, before or after it; a card without code is drawn as before and picks at once; what a pick writes is the label
  // as declared.
  { const BC = await import(`${dir}/body-choice.js`), LKc = await import(`${dir}/links.js`);
    const tvIn = (node, vid) => { if (!node || typeof node !== "object") return null; if (node._tv === vid) return node; for (const k of node._kids ?? []) { const f = tvIn(k, vid); if (f) return f; } return null; };
    const SEED = "Run `npm run seed` first", COPY = LKc.copyLinkFor("npm run seed");
    reset(); const id = ids.A15, { d, cx } = await open(id, { width: 900 }), it = () => d.viewStore().item(id);
    it().options = [SEED, "Skip the seed"]; it().leadsTo = ["The menu fills with `starters`.", "An empty menu."]; delete it().recommended; d.setDraft(it(), "", cx);
    let { tree } = draw(d, cx);
    A.ok(UI().md.get(`dt-card-${id}-0-label-md`)?.includes(`[\`npm run seed\`](${COPY})`), "a label with code: drawn as markdown, its code span a copy link");
    A.ok(UI().md.get(`dt-card-${id}-0-leads-md`)?.includes(`[\`starters\`](${LKc.copyLinkFor("starters")})`), "...and a consequence with code too");
    A.ok(!UI().md.has(`dt-card-${id}-1-label-md`) && !UI().md.has(`dt-card-${id}-1-leads-md`), "a card without code: plain text, as before");
    A.equal(tvIn(tree, `dt-card-${id}-0-label-md`)?._selectable, true, "...the label selectable");
    // A click on the code: copied, said, nothing picked, whichever handler runs first.
    const tv = () => tvIn(draw(d, cx).tree, `dt-card-${id}-0-label-md`);
    tv()._h.on_link_click(COPY, cx); click(`dt-card-${id}-0`, cx); await drain(cx);
    A.equal(cx.clip, "npm run seed", "the link first, then the card: the code copied"); A.equal(d.flash, `(demo) ${W.codeCopiedWords("npm run seed")}`, "...the status line says so");
    A.equal(it().draft ?? "", "", "...and the card not picked");
    cx.clip = null; click(`dt-card-${id}-0`, cx); A.equal(it().draft ?? "", "", "the card first: nothing picked at once");
    A.ok(cx.timers.some(([ms]) => ms === BC.CARD_CLICK_MS), `...its pick waits CARD_CLICK_MS (${BC.CARD_CLICK_MS} ms) on the dialog's timer`); A.equal(BC.CARD_CLICK_MS, 40);
    tv()._h.on_link_click(COPY, cx); await drain(cx);
    A.equal(cx.clip, "npm run seed", "...then the link: copied"); A.equal(it().draft ?? "", "", "...and still not picked");
    // A plain click on that card: picked once the wait is over, its label as declared; a link click long before does not stop it.
    d.cardLinks.set(`dt-card-${id}-0`, Date.now() - 10 * BC.CARD_CLICK_MS);
    draw(d, cx); click(`dt-card-${id}-0`, cx); A.equal(it().draft ?? "", "", "a plain click on a card with code: not yet");
    await drain(cx); A.equal(it().draft, SEED, "...picked once the wait is over: its label as declared (backticks kept)");
    draw(d, cx); A.ok(UI().ids.has(`dt-card-${id}-0-tick`), "...drawn picked");
    // A card without code picks at once.
    draw(d, cx); click(`dt-card-${id}-1`, cx); A.equal(it().draft, "Skip the seed", "a card without code: picked at once");
    // The dialog moved on before the wait was over: nothing picked.
    d.setDraft(it(), "", cx); draw(d, cx); click(`dt-card-${id}-0`, cx); d.target = { ...d.target, id: "rq_gone" }; await drain(cx);
    A.equal(it().draft ?? "", "", "the dialog no longer showing that ask when the wait ends: nothing picked"); }
  // A candidate's cards take no click; their code still copies.
  { const LKc = await import(`${dir}/links.js`);
    reset(); const id = ids.A15, { d, cx } = await open(id, { width: 900 }), it = d.viewStore().item(id);
    Object.assign(it, { options: ["Run `npm run seed` first", "Skip the seed"], status: "unconfirmed", levelHint: it.level, unconfirmedAt: Date.now() }); delete it.level;
    const { tree } = draw(d, cx);
    A.equal(UI().ids.get(`dt-card-${id}-0`)?._h.on_click, undefined, "a candidate's card with code: no click");
    const find = (node) => { if (!node || typeof node !== "object") return null; if (node._tv === `dt-card-${id}-0-label-md`) return node; for (const k of node._kids ?? []) { const f = find(k); if (f) return f; } return null; };
    find(tree)?._h.on_link_click(LKc.copyLinkFor("npm run seed"), cx); A.equal(cx.clip, "npm run seed", "...its code still copies"); }

  // ── the archive (retention, 2026-11-19) ────────────────────────────────
  // Reader.loadArchive over real files (the scratch ledgr-data/archive/), the panel's CLOSED line and its rows
  // (the cursor, Enter), and the dialog on an archived record: read-only, Reopen posting the contract's event,
  // "reopening…", back as the live item, or "could not be read".
  const ARCH = path.join(APP, "ledgr-data/archive"), ASID = path.join(ARCH, SID), DA = FX.demoArchive();
  const [F0, F1] = FX.DEMO_ARCHIVE_FILES, LEG = "2026-10.jsonl";
  const A16 = "rq_demo_a16", A17 = "rq_demo_a17", Q1 = "rq_demo_q1";
  const legacyRec = { ...JSON.parse(DA.sessions[SID][0].text.split("\n")[0]), id: "rq_demo_old", handle: "A0", text: "Archived by the old month file",
    resolvedAt: Date.now() - 40 * DAY, updatedAt: Date.now() - 40 * DAY };
  const writeArch = ({ legacy = false, items = true } = {}) => {
    fs.rmSync(ARCH, { recursive: true, force: true });
    fs.mkdirSync(ASID, { recursive: true });
    if (items) for (const f of DA.sessions[SID]) fs.writeFileSync(path.join(ASID, f.name), f.text);
    if (legacy) fs.writeFileSync(path.join(ARCH, LEG), [JSON.stringify(legacyRec), JSON.stringify({ ...legacyRec, id: "rq_other", anchor: { ...legacyRec.anchor, sessionId: "someone-else" } }),
      "{ broken", JSON.stringify({ ...by("A15"), status: "resolved" })].join("\n") + "\n");
  };
  const RD = await import(`${dir}/reader.js`), { Reader } = RD;
  const storeWith = (f) => { const d = JSON.parse(storeText); f(d); fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), JSON.stringify(d)); };
  const handlesOf = (list) => list.map((r) => r.handle);
  // Real file reads may outlast drain's short waits on a busy machine: drain until cond() holds (10 s at most).
  const until = async (cx, cond, ms = 10000) => { const end = Date.now() + ms; await drain(cx); while (!cond() && Date.now() < end) { await new Promise((r) => setTimeout(r, 10)); await drain(cx); } A.ok(cond(), "settled in time"); };
  // A live dialog on an archived record, its store and archive read.
  const openA = async (id, o) => { const r = await open(id, o); await until(r.cx, () => r.d.loaded && Boolean(r.d.arch) && !r.d.arch.loading); return r; };

  // Reader.loadArchive: a missing folder; the session's files and a legacy file; the cache; the store wins.
  reset({ files: { [`${APP}/AGENTS.md`]: "x" } });
  fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), storeText);
  { const cx = mkcx(), rd = new Reader(cx, {}); await rd.reload();
    fs.rmSync(ARCH, { recursive: true, force: true });
    A.deepEqual([...(await rd.loadArchive(SID))], [], "no archive folder: an empty archive, not an error");
    A.deepEqual([...(await rd.loadArchive(null))], [], "no session: nothing");
    writeArch({ legacy: true });
    rd.live.d.sessions[SID].archived = 3;
    let got = await rd.loadArchive(SID);
    A.deepEqual(handlesOf(got), ["Q1", "A17", "A16", "A0"], "the session's items files and the legacy file's line for it, newest closed first");
    A.equal(got.find((r) => r.id === A17).archiveFile, F1, "Ask 17: the newer file's line"); A.equal(got.find((r) => r.id === "rq_demo_old").archiveFile, LEG);
    A.ok(!got.some((r) => r.id === by("A15").id), "a legacy line of an id the store holds: the store wins"); A.ok(!got.some((r) => r.id === "rq_other"), "another session's legacy line: left out");
    A.equal(got.skipped, 1, "the broken line skipped");
    // Cached: an items file is written once, so it is read and parsed once per copy, by name (review,
    // 2026-11-19: the hourly and daily runs add files and never rewrite one); a new count or listing works the
    // rows out again, reading only the names not seen before.
    fs.writeFileSync(path.join(ASID, F1), DA.sessions[SID][1].text.replace("closed by the agent at turn 9", "CHANGED"));
    A.equal((await rd.loadArchive(SID)).find((r) => r.id === A17).resolvedNote, "closed by the agent at turn 9", "same count, same listing: the cached read");
    rd.live.d.sessions[SID].archived = 4;
    A.equal((await rd.loadArchive(SID)).find((r) => r.id === A17).resolvedNote, "closed by the agent at turn 9", "the store's count moved: worked out again, the file already read not read again");
    A.ok(rd.archiveFiles.has(`${SID}/${F1}`) && rd.archiveFiles.has(`${SID}/${F0}`), "each items file kept parsed, by name");
    fs.writeFileSync(path.join(ASID, "items-1794990000000-zzzzzz.jsonl"), JSON.stringify({ ...JSON.parse(DA.sessions[SID][1].text), resolvedNote: "newest file" }) + "\n");
    A.equal((await rd.loadArchive(SID)).find((r) => r.id === A17).resolvedNote, "newest file", "a new file in the listing: read again, the newest file wins");
    fs.writeFileSync(path.join(ARCH, LEG), "");
    rd.live.d.sessions[SID].archived = 5;
    A.ok((await rd.loadArchive(SID)).some((r) => r.id === "rq_demo_old"), "a legacy file is read once per copy (never written again)");
    rd.live.d.items[A16] = { ...got.find((r) => r.id === A16), status: "open" }; delete rd.live.d.items[A16].archiveFile;
    A.ok(!(await rd.loadArchive(SID)).some((r) => r.id === A16), "back in the store (reopened): the store wins");
    A.equal(H().writes.length, 0, "reading the archive writes nothing"); A.equal(H().shared["ledgr.writer"], undefined, "...and claims nothing"); }
  // A session id that is no UUID (a herdr:<terminal> session): its folder is the id made safe (config.js
  // safeName, the writer's archiveDir), never the raw id (review, 2026-11-19).
  { const HS = "herdr:t3/x", cx = mkcx(), rd = new Reader(cx, {}); await rd.reload();
    fs.rmSync(ARCH, { recursive: true, force: true });
    const line = JSON.stringify({ ...JSON.parse(DA.sessions[SID][0].text.split("\n")[0]), id: "rq_hs1", anchor: { sessionId: HS, turn: 1 } });
    fs.mkdirSync(path.join(ARCH, "herdr_t3_x"), { recursive: true });
    fs.writeFileSync(path.join(ARCH, "herdr_t3_x", "items-1794700000000-hhhhhh.jsonl"), line + "\n");
    fs.mkdirSync(path.join(ARCH, "herdr:t3"), { recursive: true });
    fs.writeFileSync(path.join(ARCH, "herdr:t3", "items-1794700000001-rawraw.jsonl"), JSON.stringify({ ...JSON.parse(line), id: "rq_raw" }) + "\n");
    rd.live.d.sessions[HS] = { sessionId: HS, archived: 1 };
    const got = await rd.loadArchive(HS);
    A.deepEqual(got.map((r) => [r.id, r.archiveFile]), [["rq_hs1", "items-1794700000000-hhhhhh.jsonl"]], "herdr:t3/x reads archive/herdr_t3_x/, not a folder of the raw id");
    fs.rmSync(ARCH, { recursive: true, force: true }); }
  // A read that never answers: readArchiveWithin rejects on the copy's own timer (within), never hangs.
  { const cx = mkcx(); cx.timer.after = (ms, f) => { cx.timers.push([ms, f]); return { cancel() {} }; };
    const rd = new Reader(cx, {}); rd.loadArchive = () => new Promise(() => {});
    let err = null; const pr = rd.readArchiveWithin(SID, cx).catch((e) => { err = e; });
    A.ok(cx.timers.some(([ms]) => ms === RD.ARCHIVE_READ_MS), `a limit of ARCHIVE_READ_MS (${RD.ARCHIVE_READ_MS} ms) set`);
    for (const [, f] of cx.timers.splice(0)) f(cx); await pr;
    A.match(String(err?.message), /^reading the archive: no answer in /, "the read gave up, with words"); }
  { const cx = mkcx(), rd = new Reader(cx, { demo: true }); rd.demoStore = new Store(FX.demoData());
    fs.rmSync(ARCH, { recursive: true, force: true });
    A.deepEqual(handlesOf(await rd.loadArchive(SID)), ["Q1", "A17", "A16"], "the demo: fixtures.js demoArchive, no file read"); }

  // The panel: CLOSED ends with "archived (3) · show"; shown, the rows (cursor, keys, Enter) open the dialog read-only.
  const { Panel } = await import(`${dir}/panel.js`);
  // CLOSED open, behind the quiet line open too (chartr P-0013).
  const mkPanel = async () => { H().props = { view: "panel" }; const cx = mkcx(), pn = new Panel({}, cx); await until(cx, () => pn.liveText !== null); pn.held = SID; pn.folds.closed = true; pn.quiet = true; return { pn, cx }; };
  const lineText = () => texts(UI().ids.get("arch-items")).join("");
  writeArch();
  fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), storeText);
  reset({ files: { [`${APP}/AGENTS.md`]: "x" } });
  { const { pn, cx } = await mkPanel();
    A.equal(pn.inApp, true);
    draw(pn, cx);
    A.equal(lineText(), "archived (3) · show", "CLOSED's last line: the store's count (session.archived), hidden rows");
    A.ok(pn.entries.some((e) => e.key === "arch:items"), "the line is an entry of the cursor");
    A.equal(pn.archRows.size, 0, "not shown, count above 0: nothing read yet");
    click("arch-items", cx);
    draw(pn, cx);
    A.equal(lineText(), "archived (3) · hide");
    A.equal(texts(UI().ids.get("arch-note")).join(""), W.ARCHIVE_READING, "while it is read: Reading the archive…");
    await until(cx, () => pn.archRows.get(SID)?.loading === false);
    const { all } = draw(pn, cx);
    for (const id of [A16, A17, Q1]) A.ok(UI().ids.has(`row-${id}`), `the archived row ${id}`);
    A.ok(!UI().ids.has("arch-note"), "read: no note");
    A.ok(all.includes("Ask 16") && all.includes("Question 1") && all.includes("archived"), "both kinds, by handle, state archived");
    A.equal(texts(UI().ids.get(`row-${A17}`)).filter((x) => x === "archived").length, 1, "a row's state word: archived");
    pn.hoverKey = `item:${A16}`; draw(pn, cx);
    for (const id of [A16, A17, Q1]) for (const q of ["qdone", "qpaste", "promote"]) A.ok(!UI().ids.has(`${q}-${id}`), `no ${q} on archived ${id}`);
    const keys = pn.entries.map((e) => e.key), at = keys.indexOf("arch:items");
    A.deepEqual(keys.slice(at, at + 4), ["arch:items", `item:${Q1}`, `item:${A17}`, `item:${A16}`], "the line, then the rows newest first, each an entry");
    pn.cursor = "arch:items"; pn.listKey("down", cx); A.equal(pn.cursor, `item:${Q1}`, "↓ from the line: the first archived row");
    pn.listKey("down", cx); A.equal(pn.cursor, `item:${A17}`); pn.listKey("end", cx); A.equal(pn.cursor, keys.at(-1));
    pn.listKey("up", cx); A.equal(pn.cursor, keys.at(-2), "↑");
    pn.cursor = `item:${A17}`; pn.listKey("enter", cx);
    const sp = H().overlays.at(-1)[1].props;
    A.deepEqual({ view: sp.view, kind: sp.kind, id: sp.id, session: sp.session, archived: sp.archived }, { view: "detail", kind: "ask", id: A17, session: SID, archived: F1 },
      "Enter on an archived row: its dialog, with its file");
    A.equal(pn.cursor, `item:${A17}`);
    draw(pn, cx); click(`row-${Q1}`, cx); A.equal(H().overlays.at(-1)[1].props.archived, F0, "a click on one: the same"); A.equal(H().overlays.at(-1)[1].props.kind, "question");
    pn.command(`open:A16`, cx); A.equal(H().overlays.at(-1)[1].props.id, A16, "open:<handle> finds an archived row"); A.equal(H().overlays.at(-1)[1].props.archived, F0);
    pn.cursor = "arch:items"; pn.listKey("enter", cx); draw(pn, cx);
    A.equal(lineText(), "archived (3) · show", "Enter on the line hides the rows"); A.ok(!UI().ids.has(`row-${A16}`));
    A.equal(pn.archShown.has(SID), false); pn.listKey("enter", cx); A.equal(pn.archShown.has(SID), true, "...and shows them again (per session)");
    pn.folds.closed = false; pn.command("archived", cx); A.equal(pn.folds.closed, true, "ledgr.archived: CLOSED open"); A.equal(pn.archShown.has(SID), false, "...its rows toggled");
    // Hidden, the store's count moves (more archived): the line says the count, not the rows read before.
    pn.live.d.sessions[SID].archived = 7; draw(pn, cx); A.equal(lineText(), "archived (7) · show", "hidden: the new count, not the old rows'");
    pn.live.d.sessions[SID].archived = 3;
    pn.command("archived", cx); A.equal(pn.archShown.has(SID), true);
    // The id back in the store before the count moved (a Reopen applied, the archive not read again yet): the
    // panel's own filter drops the stale row at once (review, 2026-11-19).
    { const was = pn.live.d.items[A16]; const before = pn.archRows.get(SID);
      pn.live.d.items[A16] = { ...JSON.parse(DA.sessions[SID][0].text.split("\n")[0]), status: "open" };
      draw(pn, cx); const ks0 = pn.entries.map((e) => e.key);
      A.equal(pn.archRows.get(SID), before, "no read again (the count did not move)");
      A.ok(!ks0.slice(ks0.indexOf("arch:items") + 1).includes(`item:${A16}`), "the stale archived row is gone at once");
      A.equal(lineText(), "archived (2) · hide", "...and the line counts the rows left");
      if (was) pn.live.d.items[A16] = was; else delete pn.live.d.items[A16]; draw(pn, cx); }
    // Reopened (the id back in the store): the row leaves the archived ones; the count follows the store.
    storeWith((d) => { d.items[A16] = { ...JSON.parse(DA.sessions[SID][0].text.split("\n")[0]), status: "open" }; d.sessions[SID].archived = 2; });
    await pn.reload(); draw(pn, cx); await until(cx, () => pn.archRows.get(SID)?.loading === false && pn.archRows.get(SID)?.count === 2); draw(pn, cx);
    A.equal(lineText(), "archived (2) · hide", "one reopened: archived (2)");
    const ks = pn.entries.map((e) => e.key);
    A.deepEqual(ks.slice(ks.indexOf("arch:items") + 1), [`item:${Q1}`, `item:${A17}`], "Ask 16 left the archived rows (the store wins)"); }
  // Hidden at 0; shown at 0 when a legacy file holds the session's rows; the empty and failed states.
  storeWith((d) => { d.sessions[SID].archived = 0; });
  fs.rmSync(ARCH, { recursive: true, force: true });
  reset({ files: { [`${APP}/AGENTS.md`]: "x" } });
  { const { pn, cx } = await mkPanel(); draw(pn, cx); await until(cx, () => pn.archRows.get(SID)?.loading === false); draw(pn, cx);
    A.equal(UI().ids.has("arch-items"), false, "archived 0 and nothing in the archive: no line"); A.equal(pn.archRows.get(SID)?.list?.length, 0, "...looked once (cheap: no folder)"); }
  writeArch({ items: false, legacy: true });
  reset({ files: { [`${APP}/AGENTS.md`]: "x" } });
  { const { pn, cx } = await mkPanel(); draw(pn, cx); await until(cx, () => pn.archRows.get(SID)?.loading === false); draw(pn, cx);
    A.equal(lineText(), "archived (1) · show", "count 0 but a legacy file holds one of its items: shown, counted from the rows"); }
  storeWith((d) => { d.sessions[SID].archived = 2; });
  fs.rmSync(ARCH, { recursive: true, force: true });
  reset({ files: { [`${APP}/AGENTS.md`]: "x" } });
  { const { pn, cx } = await mkPanel(); draw(pn, cx);
    A.equal(lineText(), "archived (2) · show"); click("arch-items", cx); draw(pn, cx); await until(cx, () => pn.archRows.get(SID)?.loading === false); draw(pn, cx);
    A.equal(texts(UI().ids.get("arch-note")).join(""), W.archiveEmptyWords(2), "shown, nothing could be read: it says so");
    A.equal(lineText(), "archived (2) · hide", "...the line keeps the store's count"); }
  // A read that never answers (a bounded read on a timer that fires): the line says it, and the next render
  // after ARCHIVE_RETRY_MS reads again (review, 2026-11-19).
  writeArch();
  reset({ files: { [`${APP}/AGENTS.md`]: "x" } });
  { const { pn, cx } = await mkPanel(); cx.timer.after = (ms, f) => { cx.timers.push([ms, f]); return { cancel() {} }; };
    const real = pn.loadArchive.bind(pn); pn.loadArchive = () => new Promise(() => {});
    draw(pn, cx); click("arch-items", cx); draw(pn, cx);
    await drain(cx);   // the read's task, to its await; then only the read's own limit fires (not the panel's other timers)
    const lim = cx.timers.filter(([ms]) => ms === RD.ARCHIVE_READ_MS); cx.timers = cx.timers.filter(([ms]) => ms !== RD.ARCHIVE_READ_MS);
    A.equal(lim.length, 1, "one limit on the read"); for (const [, f] of lim) f(cx);
    await new Promise((r) => setTimeout(r, 30));   // the rejection reaches the read's catch
    await drain(cx); draw(pn, cx);
    const job = pn.archRows.get(SID);
    A.ok(job && !job.loading && /no answer in/.test(job.error ?? ""), "the read gave up after ARCHIVE_READ_MS");
    A.match(texts(UI().ids.get("arch-note")).join(""), /^The archive could not be read: reading the archive: no answer in .*It is read again in a moment\.$/, "the line says so");
    A.ok(cx.timers.some(([ms]) => ms === RD.ARCHIVE_RETRY_MS + 50), "a redraw is asked for after ARCHIVE_RETRY_MS");
    draw(pn, cx); A.equal(pn.archRows.get(SID), job, "not again before ARCHIVE_RETRY_MS");
    pn.loadArchive = real; job.retryAt = Date.now() - 1; draw(pn, cx);
    await until(cx, () => pn.archRows.get(SID)?.loading === false && !pn.archRows.get(SID)?.error); draw(pn, cx);
    for (const id of [A16, A17, Q1]) A.ok(UI().ids.has(`row-${id}`), `read again: ${id}`); }
  // The demo: archived (3), its rows from fixtures.js, no file read.
  fs.rmSync(ARCH, { recursive: true, force: true });
  reset();
  { H().props = { view: "panel", demo: true }; const cx = mkcx(), pn = new Panel({}, cx); await drain(cx); pn.folds.closed = true; pn.quiet = true; const DS = FX.DEMO_SESSION;
    draw(pn, cx); A.equal(lineText(), "archived (3) · show", "the demo: archived (3)");
    click("arch-items", cx); draw(pn, cx); await until(cx, () => pn.archRows.get(DS)?.loading === false); draw(pn, cx);
    for (const id of [A16, A17, Q1]) A.ok(UI().ids.has(`row-${id}`), `the demo's archived ${id}`);
    pn.cursor = `item:${A16}`; pn.listKey("enter", cx);
    A.equal(H().overlays.at(-1)[1].props.demo, true); A.equal(H().overlays.at(-1)[1].props.archived, F0, "the demo dialog on it");
    // The frame's review fix 2: sized for the archived rows' asks (Ask 17, Ask 16) as read here, not the guess.
    { const { textScaleOf } = await import(`${dir}/config.js`), recs = pn.archRows.get(DS).list.filter((r) => r.id === A16 || r.id === A17);
      const want = D.railSize(recs, { scale: textScaleOf(pn.cfg) }).height, spec = H().overlays.at(-1)[1];
      A.equal(recs.length, 2); A.ok(want !== D.FRAME.guess, `2: the archived asks' size is not the guess (${want})`);
      A.deepEqual([spec.width, spec.height], [940, want], "2: an archived ask's dialog sized for its rail, the archived rows' asks"); } }

  // The dialog, demo: every archived case renders; read-only; the lane; Reopen restores it in its own store.
  reset({ files: { [`${APP}/AGENTS.md`]: "x" } });
  for (const [id, f, kind] of [[A16, F0, "ask"], [A17, F1, "ask"], [Q1, F0, "question"]]) {
    for (const width of [900, 500]) {
      const { d, cx } = await open(id, { kind, archived: f, width });
      let r; A.doesNotThrow(() => { r = draw(d, cx); }, `archived ${id} renders at ${width} px`);
      // An ask's body (2026-12-08, Detail.md 10) says it in its words, with no ARCHIVED label; a question keeps its label.
      A.ok(UI().ids.has(`dt-sec-arch-${id}`) && texts(UI().ids.get(`dt-arch-file-${id}`)).join("").includes(f) && r.all.split("\n").includes("ARCHIVED") === (kind === "question"),
        `${id}: marked archived${kind === "question" ? " (ARCHIVED)" : ", its words alone"}`);
    }
  }
  { const { d, cx } = await open(A16, { kind: "ask", archived: F0 });
    A.ok(d.resolve(d.viewStore())?.archived, "the record from the archive (not the store)");
    const { all } = draw(d, cx);
    A.ok(/, archived, current\)$/.test(UI().ids.get(`dt-rail-${A16}`)._tip), "its rail entry's state: archived (the header had it before the frame)");
    A.equal(tileTone(UI().ids.get(`dt-tile-${A16}`)), "dim", "the tile dim: nothing waits on it");
    A.match(texts(UI().ids.get(`dt-arch-when-${A16}`)).join(""), /^Closed 5 days ago \(.+\) · answered by you\.$/, "when it was closed (its date), and how");
    A.ok(texts(UI().ids.get(`dt-arch-file-${A16}`)).join("").includes(F0), "where it is kept");
    A.ok(all.includes("Choose where the nightly report reads from") && all.includes("→"), "the item whole: its text and its answer");
    const tv = UI().ids.get(`dt-text-${A16}-box`)?._kids?.[0]; A.equal(tv?._selectable, true, "its text selectable");
    click(`dt-reply-${A16}`, cx); draw(d, cx);
    A.ok(String(UI().md.get(`dt-msg-a-${A16}`) ?? UI().md.get(`dt-msg-h-${A16}`) ?? "").includes("ledgr.invalid"), "its reply, opened: its message's file path linked (links working)");
    A.ok(!UI().ids.has(`dt-go-${A16}`) && UI().ids.has(`dt-cp-msg-${A16}`), "...no Go to anchor there (read-only), the Copy actions"); click(`dt-reply-${A16}`, cx); draw(d, cx);
    A.ok(tv?._h?.on_link_click, "an ask's text takes link clicks");
    A.ok(!UI().ids.has(`dt-answer-${A16}`) && d.answer === null, "no answer box");
    { const rec = d.arch.list.find((x) => x.id === A16), had = rec.summary; rec.summary = "Say which **replica** the report reads from.";
      draw(d, cx); A.ok(UI().ids.has(`dt-summary-${A16}-box`) && UI().md.get(`dt-summary-${A16}`).includes("**replica**"), "an archived ask shows its summary, its explanation (2026-11-23)");
      A.ok(!UI().ids.has(`dt-answer-${A16}`), "...read-only: no answer field");
      if (had === undefined) delete rec.summary; else rec.summary = had; draw(d, cx); }
    // An archived checklist (2026-12-08, chartr P-0008): its rows drawn with what its draft answers, no field typed in.
    { const rec = d.arch.list.find((x) => x.id === A16), had = { checklist: rec.checklist, draft: rec.draft };
      rec.checklist = ["Which replica", "How stale it may be"]; rec.draft = "2. An hour at most";
      draw(d, cx);
      A.ok(rowsOf(A16).length > 0 && !rowsTyped(A16), "an archived checklist: its rows drawn, no field takes typing");
      A.deepEqual([texts(UI().ids.get(`dt-check-${A16}-0-field`)).join(""), texts(UI().ids.get(`dt-check-${A16}-1-field`)).join("")], ["", "An hour at most"], "...what its draft answers shown");
      A.equal(UI().ids.get(`dt-check-bar-${A16}`)?._label, "1 of 2 answered", "...its segments under the title");
      A.equal(d.checkFields(rec), null, "...no fields handed to it");
      for (const [k, v] of Object.entries(had)) { if (v === undefined) delete rec[k]; else rec[k] = v; }
      draw(d, cx); }
    for (const b of ["done", "reopen", "promote", "branch", "askhere", "dismiss", "ask", "sheet"]) A.ok(!UI().ids.has(`dt-${b}-${A16}`), `no ${b}`);
    A.ok(![...UI().ids.keys()].some((k) => k.startsWith("ddt-defer-")), "no Defer");
    A.ok(holds(UI().ids.get("dt-rail"), `dt-restore-${A16}`), "Reopen: the rail's primary button, its one action");
    A.equal(UI().ids.get("dt-acts")._kids.length, 1, "the footer: More alone"); d.dd = `more-${A16}`; draw(d, cx);
    A.deepEqual([...UI().ids.keys()].filter((k) => k.startsWith(`ddi-more-${A16}-`)), [`ddi-more-${A16}-copy`], "...holding Copy the text alone"); d.dd = null;
    A.ok(UI().ids.has(`dt-card-${A16}-0`) && UI().ids.get(`dt-card-${A16}-0`)._h.on_click === undefined, "its options' cards take no click");
    A.ok(UI().ids.has(`dt-card-${A16}-0-tick`) && UI().ids.get(`dt-card-${A16}-0`)._border === COLOR("accent"), "...the one its draft names drawn picked (chartr P-0007)");
    d.command("detail:done", cx); A.equal(d.flash, W.ARCHIVED_READONLY, "detail:done: read-only");
    d.command("detail:answer:no", cx); d.command("pick:A16:1", cx); A.equal(d.viewStore().item(A16), null, "nothing written into the store");
    d.keys.is_focused = () => true; cx.clip = null; d.command("btw", cx); A.equal(cx.clip, null, "⌘Enter stages nothing");
    d.command("detail:whole", cx); A.equal(d.whole, true, "the whole message, still");
    // The rail: the asks of CLOSED's archived rows (Ask 17, Ask 16; Question 1 is a question, in today's dialog),
    // stepped in place.
    draw(d, cx); A.equal(railPos(d), "2 of 2", "the archive's asks"); A.deepEqual(ids_(UI().ids.get("dt-rail-list")), [`dt-rail-${A17}`, `dt-rail-${A16}`]);
    A.deepEqual([UI().ids.get("dt-rail")._label, UI().ids.get("dt-rail-bar")._label], ["Archived asks", "2 of 2 closed"], "8: the rail's name and its bar: the archived asks, closed");
    A.equal(d.step(-1, cx), true); A.equal(d.target.id, A17); A.equal(d.target.archived, F1, "a step carries the next record's file"); A.equal(d.target.kind, "ask");
    draw(d, cx); A.equal(railPos(d), "1 of 2"); A.equal(d.step(-1, cx), false, "no wrap (the archived question is not on the rail)");
    A.equal(H().shared["ledgr.detail"].open.id, A17, "the open record follows (the panel's cursor with it)");
    d.step(1, cx); A.equal(d.target.id, A16);
    // Reopen in the demo: its own store, at once; the live item shows.
    draw(d, cx); click(`dt-restore-${A16}`, cx);
    const back = d.viewStore().item(A16);
    A.equal(back?.status, "open", "the demo: restored and reopened in its own store"); A.equal(back.archiveFile, undefined, "the record as it was, without its file");
    A.equal(d.viewStore().d.sessions[SID].archived, 2, "the count lowered (restoreItem)"); A.match(d.flash, /^\(demo\) Ask 16 reopened from the archive/);
    await drain(cx); draw(d, cx);
    A.ok(!UI().ids.has(`dt-sec-arch-${A16}`) && UI().ids.has(`dt-answer-${A16}`) && UI().ids.has(`dt-done-${A16}`), "the live item, as usual: its answer box and Done");
    A.equal(H().writes.length, 0, "the demo writes nothing"); }
  { const { d, cx } = await open(A16, { kind: "ask", archived: F0 });
    d.arch.list = d.arch.list.map((r) => (r.id === A16 ? { ...r, status: "open" } : r));   // a line that says open
    draw(d, cx);
    A.ok(UI().ids.has(`dt-sec-arch-${A16}`) && !UI().ids.has(`dt-sec-ans-${A16}`) && !UI().ids.has(`dt-answer-${A16}`), "an archived line that says open: still no answer box");
    A.ok(UI().ids.has(`dt-card-${A16}-0`) && UI().ids.get(`dt-card-${A16}-0`)._h.on_click === undefined, "...nor an option to pick"); A.ok(UI().ids.has(`dt-restore-${A16}`), "Reopen only"); }
  // An archived confirm that names no options (Ask 17, 2026-12-08, listing.js choicesOf): Yes and No shown, never picked.
  { const { d, cx } = await open(A17, { kind: "ask", archived: F1 });
    const rec = d.resolve(d.viewStore())?.x;
    A.equal(rec?.kind, "confirm"); A.equal((rec?.options ?? []).length, 0, "Ask 17: an archived confirm with no options");
    draw(d, cx);
    const cards = ids_(UI().ids.get(`dt-cards-${A17}-0`));
    A.deepEqual(cards.map((k) => texts(UI().ids.get(k)).join("")), W.YES_NO, "Yes and No shown, as cards");
    A.ok(cards.every((k) => UI().ids.get(k)._h.on_click === undefined), "...taking no click");
    d.command("detail:pick:0", cx); A.equal(d.flash, W.ARCHIVED_READONLY, "detail:pick: read-only");
    d.command("pick:A17:0", cx); A.equal(d.viewStore().item(A17), null, "nothing written into the store"); }

  // A branch whose question was archived since (br.requestId names no item in the store): its dialog and its
  // list row still draw, and nothing that needs the question runs (Conclude, Paste into trunk say why).
  reset({ files: { [`${APP}/AGENTS.md`]: "x" } });
  for (const [b, q] of [[ids.B3, ids.Q3], [ids.B2, ids.Q2]]) {
    for (const width of [900, 500]) {
      const { d, cx } = await open(b, { width });
      delete d.demoStore.d.items[q];
      let r; A.doesNotThrow(() => { r = draw(d, cx); }, `${b}, its question archived: renders at ${width} px`);
      A.ok(r.all.includes("branch of a question"), `${b}: named without its question`); A.ok(!UI().ids.has(`dt-sec-q-${b}`), `${b}: no QUESTION sub-row`);
      if (b === ids.B3 && width === 900) {
        d.openConclude(d.viewStore(), d.viewStore().d.branches[b], cx); A.match(d.flash, /cannot conclude/, "Conclude… refuses, and says why"); A.equal(d.conclude, null);
        d.sendToTrunk(d.viewStore(), d.viewStore().d.branches[b], cx); A.ok(d.flash.length > 0 && cx.clip === null, "Paste into trunk stages nothing");
        d.askForConclusion(d.viewStore(), d.viewStore().d.branches[b], cx); A.match(String(cx.clip), /the question/, "Ask for a conclusion: no handle to name");
        click(`ddt-brmore-${b}`, cx); draw(d, cx); }
    }
  }
  { H().props = { view: "panel", demo: true }; const cx = mkcx(), pn = new Panel({}, cx); await drain(cx);
    delete pn.demoStore.d.items[ids.Q3]; delete pn.demoStore.d.items[ids.Q2];
    A.doesNotThrow(() => draw(pn, cx), "the panel lists a branch whose question is archived");
    A.ok(UI().ids.has(`br-${ids.B3}`), "its row"); A.ok(texts(UI().ids.get(`br-${ids.B3}`)).includes("branch of a question")); }

  // The dialog, live: the record read from the archive files; Reopen posts exactly the contract's restore event.
  writeArch();
  fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), storeText);
  const restoreWrites = () => H().writes.filter(([p]) => p.includes("/spool/") && p.includes("-restore-")).map(([, t]) => JSON.parse(t));
  reset({ files: { [`${APP}/AGENTS.md`]: "x" }, agents: agentsLive, terminals: [{ address: "t21", state: "live" }], panes: [{ terminal: "t21" }] });
  { const { d, cx } = await openA(A16, { kind: "ask", archived: F0, demo: false });
    A.equal(d.demo, false); A.deepEqual(handlesOf(d.arch.list), ["Q1", "A17", "A16"], "the dialog read the session's archive itself");
    draw(d, cx); A.ok(UI().ids.has(`dt-sec-arch-${A16}`)); A.equal(railPos(d), "2 of 2", "its rail: the archive's two asks");
    click(`dt-restore-${A16}`, cx); await until(cx, () => restoreWrites().length > 0);
    const evs = restoreWrites();
    A.equal(evs.length, 1, "one restore event");
    const ev = evs[0];
    A.deepEqual(Object.keys(ev).sort(), ["at", "file", "id", "item", "reopen", "session_id", "terminal", "type", "v"], "the contract's event, in the spool envelope");
    A.deepEqual({ type: ev.type, session_id: ev.session_id, item: ev.item, file: ev.file, reopen: ev.reopen }, { type: "restore", session_id: SID, item: A16, file: F0, reopen: true });
    A.equal(d.flash, W.reopeningWords("Ask 16", F0), "reopening…"); draw(d, cx);
    A.equal(texts(UI().ids.get(`dt-restore-${A16}`)).join(""), "Reopening…", "the button waits"); A.equal(UI().ids.get(`dt-restore-${A16}`)._h.on_click, undefined);
    d.reopenArchived(d.resolve(d.viewStore()).x, cx); await drain(cx); A.equal(restoreWrites().length, 1, "a second Reopen while waiting posts nothing");
    A.deepEqual(H().closed, [], "the dialog stays open");
    // The writer brings it back: store.json holds the id again; the dialog shows the live item.
    storeWith((dd) => { dd.items[A16] = { ...JSON.parse(DA.sessions[SID][0].text.split("\n")[0]), status: "open", updatedAt: Date.now() }; delete dd.items[A16].resolvedBy; dd.sessions[SID].archived = 2; dd.ingested.push(ev.id); });
    await d.reload(); draw(d, cx);
    A.equal(d.flash, W.reopenedWords("Ask 16"), "back: reopened from the archive"); A.equal(d.reopening, null);
    await drain(cx); draw(d, cx);
    A.ok(!UI().ids.has(`dt-sec-arch-${A16}`) && UI().ids.has(`dt-answer-${A16}`), "the live item as usual (its answer box)"); }
  // The writer took the event and the id did not come back: the archive file could not be read.
  fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), storeText);
  reset({ files: { [`${APP}/AGENTS.md`]: "x" }, agents: agentsLive, terminals: [{ address: "t21", state: "live" }], panes: [{ terminal: "t21" }] });
  { const { d, cx } = await openA(Q1, { kind: "question", archived: F0, demo: false });
    draw(d, cx); click(`dt-restore-${Q1}`, cx); await until(cx, () => restoreWrites().length > 0);
    const ev = restoreWrites()[0]; A.equal(ev.item, Q1); A.equal(ev.reopen, true);
    storeWith((dd) => { dd.ingested.push(ev.id); });
    await d.reload(); draw(d, cx);
    A.equal(d.flash, W.restoreFailedWords("Question 1", F0), "ingested, not back: the archive file could not be read"); A.match(d.flash, /could not be read/);
    A.equal(texts(UI().ids.get(`dt-restore-${Q1}`)).join(""), "Reopen", "Reopen offered again"); }
  // Nothing came back within the usual wait (RESTORE_WAIT_MS): the writer has not taken it yet (not "could not
  // be read": nothing is known to be wrong); the job is kept, so a late apply still says reopened (review,
  // 2026-11-19), and Reopen can be pressed again.
  fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), storeText);
  reset({ files: { [`${APP}/AGENTS.md`]: "x" }, agents: agentsLive, terminals: [{ address: "t21", state: "live" }], panes: [{ terminal: "t21" }] });
  { const { d, cx } = await openA(A17, { kind: "ask", archived: F1, demo: false });
    draw(d, cx); click(`dt-restore-${A17}`, cx); await until(cx, () => restoreWrites().length > 0);
    A.equal(d.flash, W.reopeningWords("Ask 17", F1));
    await drain(cx, D.RESTORE_WAIT_MS);
    A.equal(d.flash, W.reopenSlowWords("Ask 17"), "after the usual wait: the writer has not taken it yet"); A.doesNotMatch(d.flash, /could not be read/);
    A.equal(d.reopening?.slow, true, "the job kept, marked slow");
    draw(d, cx); A.equal(texts(UI().ids.get(`dt-restore-${A17}`)).join(""), "Reopen", "Reopen offered again"); A.ok(UI().ids.get(`dt-restore-${A17}`)._h.on_click);
    const ev = restoreWrites()[0];
    storeWith((dd) => { dd.items[A17] = { ...JSON.parse(DA.sessions[SID][1].text.split("\n")[0]), status: "open", updatedAt: Date.now() }; dd.sessions[SID].archived = 2; dd.ingested.push(ev.id); });
    await d.reload(); draw(d, cx);
    A.equal(d.flash, W.reopenedWords("Ask 17"), "the writer applied it late: reopened, not a stale failure"); A.equal(d.reopening, null); }
  // The item shown, live, archived while the dialog is open: the dialog reads the archive once and shows the
  // record archived, read-only, with Reopen, instead of "gone" (review, 2026-11-19).
  { const a1 = by("A1"), FA = "items-1794600000000-bbbbbb.jsonl";
    fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), storeText);
    reset({ files: { [`${APP}/AGENTS.md`]: "x" }, agents: agentsLive, terminals: [{ address: "t21", state: "live" }], panes: [{ terminal: "t21" }] });
    const { d, cx } = await open(a1.id, { demo: false });
    await until(cx, () => d.loaded && d.preparedFor === a1.id); draw(d, cx);
    A.ok(!UI().ids.has(`dt-sec-arch-${a1.id}`), "live first");
    writeArch(); fs.writeFileSync(path.join(ASID, FA), JSON.stringify(a1) + "\n");
    storeWith((dd) => { delete dd.items[a1.id]; dd.sessions[SID].archived = 4; });
    await d.reload(); draw(d, cx);
    A.equal(d.archLooked, a1.id, "it left the store: looked for in the archive, once");
    await until(cx, () => Boolean(d.arch) && !d.arch.loading && Boolean(d.resolve(d.viewStore())?.archived)); draw(d, cx);
    A.ok(UI().ids.has(`dt-sec-arch-${a1.id}`) && UI().ids.has(`dt-restore-${a1.id}`), "shown archived, with Reopen");
    A.equal(d.resolve(d.viewStore()).x.archiveFile, FA, "...from its file");
    A.ok(!UI().ids.has(`dt-answer-${a1.id}`), "...read-only"); }
  fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), storeText);
  // A live ask raised again of an ask archived since: its "raised again" sub-row comes from the archive and
  // opens it read-only (its file carried).
  { const a1 = by("A1"), FA = "items-1794600000000-aaaaaa.jsonl";
    writeArch(); fs.writeFileSync(path.join(ASID, FA), JSON.stringify(a1) + "\n");
    storeWith((dd) => { delete dd.items[a1.id]; });
    reset({ files: { [`${APP}/AGENTS.md`]: "x" }, agents: agentsLive, terminals: [{ address: "t21", state: "live" }], panes: [{ terminal: "t21" }] });
    const { d, cx } = await open(ids.A9, { demo: false });
    await until(cx, () => Boolean(d.arch) && !d.arch.loading);
    draw(d, cx); const sub = `dt-sub-item:${a1.id}`;
    A.ok(UI().ids.has(sub), "the earlier ask, archived: its sub-row, read from the archive");
    A.ok(d.answer && d.answerFor === ids.A9, "A9's own answer box kept");
    click(sub, cx); A.equal(d.target.id, a1.id); A.equal(d.target.archived, FA, "its sub-row opens it with its file");
    draw(d, cx); A.ok(UI().ids.has(`dt-sec-arch-${a1.id}`) && UI().ids.has(`dt-restore-${a1.id}`), "read-only, with Reopen"); }
  fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), storeText);

  // Opened on an archived record that no archive file holds (the files gone): said, with Close only.
  fs.rmSync(ARCH, { recursive: true, force: true });
  reset({ files: { [`${APP}/AGENTS.md`]: "x" }, agents: agentsLive, terminals: [{ address: "t21", state: "live" }], panes: [{ terminal: "t21" }] });
  { const { d, cx } = await openA(A16, { kind: "ask", archived: F0, demo: false });
    const { all } = draw(d, cx); A.ok(all.includes(W.archiveGoneWords(F0)), "no archive file holds it: said so"); A.ok(UI().ids.has("dt-x"), "Close"); }
  fs.rmSync(ARCH, { recursive: true, force: true });
  fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), storeText);

  // ── cold sessions (retention Phase 2, 2026-11-19) ──────────────────────
  // A session nobody touched for retention.coldDays keeps only its record in store.json (a stub with `cold`
  // {file, at, n}); its items and turn records are in ledgr-data/cold/<file>. The demo's "nightly report
  // backfill" (fixtures.js DEMO_COLD_SESSION) is one, its file FIXTURE_COLD[DEMO_COLD_FILE]: here written to the
  // scratch ledgr-data/cold/ for the live copies, read from the fixture in the demo.
  const CSID = FX.DEMO_COLD_SESSION, CF = FX.DEMO_COLD_FILE, COLDDIR = path.join(APP, "ledgr-data/cold"), coldRec = FX.FIXTURE_COLD[CF];
  const C1 = "rq_demo_c1", C2 = "rq_demo_c2", C3 = "rq_demo_c3", CQ = "rq_demo_c4", C5 = "rq_demo_c5";
  const CFG_M = await import(`${dir}/config.js`), PG = await import(`${dir}/pinning.js`);
  const writeCold = (rec = coldRec, name = CF) => { fs.mkdirSync(COLDDIR, { recursive: true }); fs.writeFileSync(path.join(COLDDIR, name), typeof rec === "string" ? rec : JSON.stringify(rec)); };
  const spoolOf = (type) => H().writes.filter(([p]) => p.includes("/spool/") && p.includes(`-${type}-`)).map(([, t]) => JSON.parse(t));
  const touch = (d) => { d.sessions[SID].updatedAt = Date.now() + Math.random(); };
  const AG = { [`${APP}/AGENTS.md`]: "x" };

  // The fixture: a stub in the demo store (its counts, its pin), a file of the writer's shape; the counts the
  // stub carries are the file's items' own (store.js countsOf before and after a merge, at all three thresholds).
  { const st = new Store(FX.demoData()), stub = st.d.sessions[CSID];
    A.ok(CFG_M.COLD_NAME.test(CF), "the demo's file name has the writer's shape (config.js COLD_NAME)"); A.equal(CF, CFG_M.coldName(CSID, stub.cold.at, "c0ld0a"), "...coldName(sid, at, rand6)");
    A.equal(st.isCold(CSID), true, "the demo has a cold session"); A.equal(st.itemsOf(CSID).length, 0, "its items are not in the store");
    A.equal(st.coldSessions().length, 1); A.deepEqual(stub.cold.n, coldRec.n, "the stub's counts are its file's");
    A.equal(st.pinsIn(CSID).length, 1, "its pin stays in the store"); A.ok(FX.FIXTURE_TURNS[`${CSID}:6`].includes(coldRec.items[0].anchor.quote), "Ask 1's passage is in its turn 6");
    A.ok(LSm.parseCold(JSON.stringify(coldRec), CSID, CF, CF).record, "the file passes the thaw's check");
    const before = {};
    for (const th of ["blocking", "needed", "optional"]) { st.threshold = th; before[th] = st.countsOf(CSID); }
    A.deepEqual([before.blocking.open, before.needed.open, before.optional.open], [2, 3, 4], "open at blocking, needed, optional: from the stub");
    A.deepEqual({ q: before.needed.q, a: before.needed.a, b: before.needed.b }, { q: 1, a: 2, b: 1 });
    A.equal(st.mergeCold(CSID, JSON.parse(JSON.stringify(coldRec)), CF), true); A.equal(st.isMerged(CSID), true);
    for (const th of ["blocking", "needed", "optional"]) { st.threshold = th; const c = st.countsOf(CSID); A.deepEqual({ q: c.q, a: c.a, b: c.b, open: c.open }, { q: before[th].q, a: before[th].a, b: before[th].b, open: before[th].open }, `merged, at ${th}: the same counts from the items`); } }

  // parseCold: the thaw's checks, in words.
  { const ok = JSON.stringify(coldRec);
    A.ok(LSm.parseCold(ok, CSID, CF).record); A.equal(LSm.parseCold(ok, CSID, CF).record.items.length, 5);
    for (const [text, sid, named, why] of [["", CSID, null, /empty/], ["{ nope", CSID, null, /not JSON/], ["[1]", CSID, null, /not a cold file/],
      [JSON.stringify({ ...coldRec, ledgr: "x" }), CSID, null, /not a cold file/], [JSON.stringify({ ...coldRec, v: 2 }), CSID, null, /version 2/],
      [ok, "someone-else", null, /'s, not someone-else/], [ok, CSID, "other.json", /names another file/], [JSON.stringify({ ...coldRec, items: {} }), CSID, null, /no item list/]])
      A.match(LSm.parseCold(text, sid, CF, named).error ?? "", why, `refused: ${why}`); }

  // The words.
  { const D9 = 9 * DAY + 3600e3;
    A.equal(W.idleWords(D9), "idle 9 d"); A.equal(W.idleWords(D9, true), "idle 9 days"); A.equal(W.idleWords(3 * 3600e3), "idle 3 h"); A.equal(W.idleWords(1 * DAY, true), "idle 1 day");
    A.equal(W.idleWords(5 * 60e3), "idle 5 min"); A.equal(W.idleWords(0), "idle 1 min");
    A.equal(W.olderSessionsWords(3), "OLDER SESSIONS (3) ›"); A.equal(W.olderSessionsWords(3, true), "OLDER SESSIONS (3) ▾");
    A.equal(W.coldCountWords({ open: 3, b: 1 }), "3 open, 1 blocking"); A.equal(W.coldCountWords({ open: 0, b: 0 }), "nothing open");
    A.equal(W.coldLoadingWords(D9, { open: 3, b: 1 }), "Reading this session's items (idle 9 days; kept in ledgr-data/cold/)… 3 open, 1 blocking.", "the panel's line, with the counts");
    A.equal(W.coldLoadingWords(), "Reading this session's items (kept in ledgr-data/cold/)…", "the dialog's");
    A.ok(W.coldErrorWords("the file is missing", CF).includes("Nothing is lost") && W.coldErrorWords("x", CF).includes(`ledgr-data/cold/${CF}: x`), "an error here: the file, why, nothing lost");
    A.match(W.coldFaultWords({ error: "the file is missing", held: 2, file: CF }), /cannot read this session's older items \(ledgr-data\/cold\/.+: the file is missing\)\. 2 new events kept: they apply/);
    A.match(W.coldFaultWords({ error: "x", held: 1, file: CF }), /1 new event kept: it applies/);
    A.equal(W.coldResetConfirm(5), "Go on without its 5 older items? Click again"); A.equal(W.coldResetConfirm(1), "Go on without its 1 older item? Click again");
    A.match(W.coldLostWords({ file: CF, at: Date.now() - 2 * DAY, n: { items: 5 }, error: "the file is missing" }), /^5 older items could not be read \(ledgr-data\/cold\/.+: the file is missing\); you chose to go on without them 2 days ago\.$/);
    A.equal(W.coldFaultsLine([]), null);
    A.match(W.coldFaultsLine([{ sid: CSID, held: 2 }], () => "nightly report backfill"), /^ledgr cannot read the older items of nightly report backfill \(2 new events kept\): show it from OLDER SESSIONS/);
    A.match(W.olderPillTip(CF), new RegExp(`ledgr-data/cold/${CF.replace(/\./g, "\\.")}`), "the pill's tooltip names the file"); }

  // pinsTarget takes a stub: a question parked with pins in a cold session parks there (the writer thaws it).
  { const stub = JSON.parse(storeText).sessions[CSID], pt = PG.pinsTarget({ session: CSID, records: [], stored: stub });
    A.deepEqual(pt.add && { s: pt.add.session_id, a: pt.add.agent, n: pt.add.session_name, c: pt.add.cwd, r: pt.add.repo, t: pt.add.turn, st: pt.add.stored, term: pt.add.terminal },
      { s: CSID, a: "claude-code", n: "nightly report backfill", c: "/Users/example/src/reports", r: "reports", t: 6, st: true, term: null }, "pinsTarget builds the box's record from the stub"); }

  // Reader over real files: shown, its file is read (bounded, once), merged into the copy's own store (s.cold
  // kept), merged again from the cache after a reload; acts shown at once on merged items; the record dropped
  // once no stub names its file; nothing written but the act's spool event.
  fs.rmSync(COLDDIR, { recursive: true, force: true });
  fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), storeText);
  writeCold();
  reset({ files: AG });
  { const cx = mkcx(), rd = new Reader(cx, {}); await rd.reload();
    A.equal(rd.live.isCold(CSID), true); A.equal(rd.live.isMerged(CSID), false); A.equal(rd.live.itemsOf(CSID).length, 0, "store.json: a stub");
    A.equal(rd.coldOf(CSID).state, "loading", "not read yet"); A.equal(rd.coldDue(CSID), true); A.equal(rd.coldOf(SID), null, "a warm session: not cold");
    const rev0 = rd.rev;
    A.equal(rd.wantCold(CSID, cx), "loading"); A.equal(rd.wantCold(CSID, cx), "loading"); A.equal(cx.tasks.length, 1, "asked twice: one read");
    A.equal(rd.coldDue(CSID), false, "being read: not due");
    await until(cx, () => rd.live.isMerged(CSID));
    A.equal(rd.coldOf(CSID).state, "ok"); A.ok(rd.rev > rev0, "a render asked for");
    A.deepEqual(rd.live.itemsOf(CSID).map((it) => it.id).sort(), coldRec.items.map((it) => it.id).sort(), "its items, merged into the copy's own store");
    A.deepEqual(rd.live.item(C2), coldRec.items[1], "each as the file holds it"); A.deepEqual(Object.keys(rd.live.d.turns[CSID]).sort(), ["4", "5", "6"], "its turn records");
    A.deepEqual(rd.live.d.sessions[CSID].cold, JSON.parse(storeText).sessions[CSID].cold, "the stub's cold left as it is");
    rd.live.item(C2).text = "changed in memory"; A.equal(coldRec.items[1].text, "Choose the backfill window", "a deep copy: the cached record unchanged");
    fs.rmSync(path.join(COLDDIR, CF));
    storeWith(touch); await rd.reload();
    A.equal(rd.live.isMerged(CSID), true, "a new store.json: merged again from the cache (the file is gone: not read again)"); A.equal(rd.live.item(C2).text, "Choose the backfill window");
    // An act on a merged item: shown at once, and again after a reload (merge first, then overlayLocal); its
    // event names the cold session (the writer thaws it), and nothing is written under cold/.
    rd.act(C1, "resolve", null, cx); A.equal(rd.live.item(C1).status, "resolved", "Done on a merged item: shown at once");
    storeWith(touch); await rd.reload(); A.equal(rd.live.item(C1).status, "resolved", "...still, after a reload");
    await drain(cx);
    const acts = spoolOf("act"); A.equal(acts.length, 1); A.deepEqual({ s: acts[0].session_id, i: acts[0].item, a: acts[0].action }, { s: CSID, i: C1, a: "resolve" }, "the act names the cold session");
    A.ok(H().writes.every(([p]) => p.includes("/spool/")), "nothing written but spool events (never under cold/, never store.json)");
    A.equal(H().shared["ledgr.writer"], undefined, "...and nothing claimed");
    // The writer thawed it: no stub names the file, the record leaves the cache.
    storeWith((d) => { delete d.sessions[CSID].cold; for (const it of coldRec.items) d.items[it.id] = it; d.turns[CSID] = coldRec.turns; });
    await rd.reload(); A.equal(rd.coldCache.has(CF), false, "no stub names the file: the record dropped"); A.equal(rd.coldOf(CSID), null, "warm again");
    A.equal(rd.live.item(C1).status, "resolved", "the act still shown until store.json has it"); }

  // A typed answer whose item is not in the store: kept while a cold file is read here, and 60 s in any case.
  writeCold(); fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), storeText); reset({ files: AG });
  { const cx = mkcx(), rd = new Reader(cx, {}); await rd.reload(); const old = Date.now() - 5 * 60e3;
    rd.drafts.set(C2, { text: "Next weekend", sent: false, seq: 1, at: old }); rd.drafts.set("rq_gone_x", { text: "x", sent: true, seq: 0, at: old });
    rd.wantCold(CSID, cx); A.equal(rd.coldLoading(), true);
    rd.overlayLocal();
    A.ok(rd.drafts.has(C2), "a draft for a cold item still loading: kept (older than 60 s)"); A.ok(rd.drafts.has("rq_gone_x"), "...any such draft, while a cold read is going");
    await until(cx, () => rd.live.isMerged(CSID));
    A.equal(rd.live.item(C2).draft, "Next weekend", "read: the draft on its item");
    rd.overlayLocal(); A.ok(!rd.drafts.has("rq_gone_x"), "no read going and older than 60 s: a draft whose item is nowhere goes");
    rd.drafts.set("rq_gone_y", { text: "y", sent: true, seq: 0, at: Date.now() }); rd.overlayLocal(); A.ok(rd.drafts.has("rq_gone_y"), "a young one stays (60 s)");
    A.equal(RD.COLD_DRAFT_MS, 60000); }

  // Unreadable here: missing, bad; said, tried again after 30 s or at once on Try again (no event: the writer has
  // no trouble with it); a read that gets no answer is bounded; the cache keeps the 12 most recently used.
  fs.rmSync(COLDDIR, { recursive: true, force: true }); reset({ files: AG });
  { const cx = mkcx(), rd = new Reader(cx, {}); await rd.reload(); const s = () => rd.live.d.sessions[CSID];
    rd.wantCold(CSID, cx); await until(cx, () => rd.coldOf(CSID).state === "error");
    A.equal(rd.coldOf(CSID).error, "the file is missing"); A.equal(rd.live.itemsOf(CSID).length, 0);
    A.equal(rd.coldDue(CSID), false, "not again before 30 s"); A.equal(rd.wantCold(CSID, cx), "error", "asked again: the error, no read");
    A.ok(cx.timers.some(([ms]) => ms === RD.COLD_LOAD_RETRY_MS + 50), "a render asked for after 30 s"); A.equal(RD.COLD_LOAD_RETRY_MS, 30000);
    rd.coldCache.get(CF).at -= RD.COLD_LOAD_RETRY_MS; A.equal(rd.coldDue(CSID), true, "30 s later: due again");
    for (const [bad, why] of [["{ nope", /not JSON/], [JSON.stringify({ ...coldRec, sessionId: "someone-else" }), /the file is session someone-else's/], [JSON.stringify({ ...coldRec, v: 2 }), /version 2/]]) {
      writeCold(bad); rd.coldRetry(s(), cx); await until(cx, () => rd.coldOf(CSID).state === "error");
      A.match(rd.coldOf(CSID).error, why, `a bad file: ${why}`); A.equal(rd.live.isMerged(CSID), false, "nothing merged");
    }
    A.equal(spoolOf("cold_retry").length, 0, "Try again for a file only this copy could not read: no event");
    writeCold(); rd.coldRetry(s(), cx); A.equal(rd.flash, W.coldRetryWords(CF, false)); await until(cx, () => rd.live.isMerged(CSID));
    A.equal(rd.coldOf(CSID).state, "ok", "Try again: read now, merged");
    // The cache: the 12 most recently used; a read still going is never dropped.
    for (let i = 0; i < 14; i++) rd.coldCache.set(`x${i}.json`, { sid: `s${i}`, file: `x${i}.json`, loading: false, record: {}, at: 0, used: i });
    rd.trimColdCache(); A.equal(rd.coldCache.size, RD.COLD_CACHE, "12 kept"); A.ok(rd.coldCache.has(CF) && !rd.coldCache.has("x0.json") && rd.coldCache.has("x13.json"), "the most recently used"); }
  // A stub naming something that is not a cold file of the writer's shape (a hand-edited store): nothing read.
  { const d = JSON.parse(storeText); d.sessions[CSID].cold.file = "../store.1794700000000-abcdef.json"; fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), JSON.stringify(d));
    const cx = mkcx(), rd = new Reader(cx, {}); await rd.reload();
    A.equal(rd.wantCold(CSID, cx), "error"); A.equal(cx.tasks.length, 0, "no read started");
    A.match(rd.coldOf(CSID).error, /names no cold file of ledgr's shape/, "a path, not a name: refused");
    fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), storeText); }
  { const cx = mkcx(); cx.timer.after = (ms, f) => { if (ms === RD.COLD_READ_MS) { f(cx); return { cancel() {} }; } cx.timers.push([ms, f]); return { cancel() {} }; };
    writeCold(); const rd = new Reader(cx, {}); await rd.reload();
    rd.wantCold(CSID, cx); await until(cx, () => rd.coldOf(CSID)?.state === "error");
    A.match(rd.coldOf(CSID).error, /^reading cold\/.+: no answer in /, "a read that gets no answer: bounded (COLD_READ_MS), said"); A.equal(RD.COLD_READ_MS, 10000); }

  // The writer cannot read it (s.cold.fault): never merged; Try again reads here and posts cold_retry; Use
  // without its older items posts cold_reset on its second click only.
  const faultText = (() => { const d = JSON.parse(storeText); d.sessions[CSID].cold.fault = { at: Date.now() - 60e3, error: "the file is missing", tries: 3, held: 2 }; return JSON.stringify(d); })();
  writeCold(); fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), faultText); reset({ files: AG });
  { const cx = mkcx(), rd = new Reader(cx, {}); await rd.reload(); const s = rd.live.d.sessions[CSID];
    const c = rd.coldOf(CSID); A.equal(c.state, "fault"); A.equal(c.held, 2); A.equal(c.error, "the file is missing"); A.equal(c.file, CF);
    A.equal(rd.coldDue(CSID), false, "faulted: not read on its own");
    rd.wantCold(CSID, cx); await until(cx, () => !rd.coldLoading()); A.equal(rd.live.isMerged(CSID), false, "faulted: never merged, even when this copy can read it");
    rd.coldRetry(s, cx); await drain(cx, 0);
    const rt = spoolOf("cold_retry"); A.equal(rt.length, 1, "Try again: one cold_retry");
    A.deepEqual({ type: rt[0].type, s: rt[0].session_id, f: rt[0].file }, { type: "cold_retry", s: CSID, f: CF }); A.equal(rd.flash, W.coldRetryWords(CF, true));
    A.equal(rd.coldReset(s, cx), "armed"); await drain(cx, 0); A.equal(spoolOf("cold_reset").length, 0, "one click: armed, nothing posted");
    const armedTimer = cx.timers.filter(([ms]) => ms === RD.COLD_ARM_MS + 50).at(-1); A.ok(armedTimer, "the arm lapses after COLD_ARM_MS"); armedTimer[1](cx); A.equal(rd.coldResetAsk, null);
    A.equal(rd.coldReset(s, cx), "armed", "lapsed: the next click arms again");
    A.equal(rd.coldReset(s, cx), "posted"); await drain(cx, 0);
    const rs = spoolOf("cold_reset"); A.equal(rs.length, 1, "the second: one cold_reset");
    A.deepEqual({ type: rs[0].type, s: rs[0].session_id, f: rs[0].file }, { type: "cold_reset", s: CSID, f: CF }); A.equal(rd.flash, W.coldResetWords("nightly report backfill"));
    const after = rd.live.d.sessions[CSID];
    A.equal(after.cold, undefined, "shown at once (store.js on_cold_reset): warm, without its older items"); A.equal(after.coldLost?.file, CF, "...what was lost kept on the record");
    A.equal(rd.coldOf(CSID), null); A.equal(rd.coldReset(after, cx), null, "nothing more to reset");
    A.equal(rd.coldReset(rd.live.d.sessions[SID], cx), null, "not for a warm session"); }
  writeCold(); fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), storeText); reset({ files: AG });
  { const cx = mkcx(), rd = new Reader(cx, {}); await rd.reload(); A.equal(rd.coldReset(rd.live.d.sessions[CSID], cx), null, "not for a cold session the writer can read"); }

  // Phase 1's archive leaves out the ids the shown store holds, merged cold items included.
  { fs.rmSync(ARCH, { recursive: true, force: true }); fs.mkdirSync(path.join(ARCH, CSID), { recursive: true });
    const arch = (it, o = {}) => JSON.stringify({ ...it, ...o });
    fs.writeFileSync(path.join(ARCH, CSID, "items-1794600000000-cccccc.jsonl"), [arch(coldRec.items[4]), arch(coldRec.items[4], { id: "rq_demo_c9", handle: "A0" })].join("\n") + "\n");
    writeCold(); reset({ files: AG }); const cx = mkcx(), rd = new Reader(cx, {}); await rd.reload();
    A.deepEqual((await rd.loadArchive(CSID)).map((r) => r.id).sort(), [C5, "rq_demo_c9"], "not merged: both archived lines");
    rd.wantCold(CSID, cx); await until(cx, () => rd.live.isMerged(CSID));
    A.deepEqual((await rd.loadArchive(CSID)).map((r) => r.id), ["rq_demo_c9"], "merged: the id its cold file holds is the store's (the store wins)");
    fs.rmSync(ARCH, { recursive: true, force: true }); }

  // Fallback mode (the panel runs the writer): a cold record is never merged into the writer's store, which the
  // writer saves (risk 3). The panel shows a clone of the writer's saved text, merged, rebuilt when that text
  // changes, and the writer's own store once the session is warm again.
  writeCold(); fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), storeText); reset({ files: AG });
  { const { pn, cx } = await mkPanel();
    const wlive = Store.fromText(storeText), w0 = wlive.toText();
    pn.writer = { id: "fb-1", live: wlive, storeText, amWriter: () => true, holds: () => true, started: true, retired: false, track() {}, tick() {}, applyConfig() {}, release() {}, retire() {}, note: null };
    A.equal(pn.fallback(), true); A.equal(pn.viewStore(), wlive, "nothing cold read yet: the writer's own store");
    pn.held = CSID; draw(pn, cx);
    A.ok(UI().ids.has("cold-reading"), "Reading… on the writer's store");
    await until(cx, () => Boolean(pn.coldCache.get(CF)?.record));
    const v = pn.viewStore();
    A.notEqual(v, wlive, "a cold record read: a clone is shown, not the writer's store"); A.equal(v.isMerged(CSID), true); A.equal(v.itemsOf(CSID).length, coldRec.items.length);
    A.equal(wlive.itemsOf(CSID).length, 0, "the writer's store holds no item of the cold session"); A.equal(wlive.isMerged(CSID), false, "...is not marked merged");
    A.equal(wlive.toText(), w0, "...and is exactly as it was (it would be saved)");
    A.equal(pn.mergeColdAll(wlive), 0, "mergeColdAll refuses the writer's store");
    A.equal(pn.viewStore(), v, "the same clone while the writer's text stays");
    draw(pn, cx); A.ok(UI().ids.has(`row-${C1}`) && UI().ids.has(`row-${CQ}`), "its rows drawn from the clone");
    A.equal(wlive.toText(), w0, "drawing changed nothing in the writer's store");
    const t2 = JSON.stringify({ ...JSON.parse(storeText), houseAt: 5 }); pn.writer.storeText = t2; pn.writer.live = Store.fromText(t2);
    const v2 = pn.viewStore(); A.notEqual(v2, v, "the writer saved: a new clone"); A.equal(v2.isMerged(CSID), true); A.equal(pn.writer.live.itemsOf(CSID).length, 0);
    pn.typeDraft(C2, "This weekend", cx); A.equal(pn.writer.live.item(C2), null, "a typed answer: on the clone, never the writer's store");
    const t3 = JSON.stringify(((d) => { delete d.sessions[CSID].cold; for (const it of coldRec.items) d.items[it.id] = it; return d; })(JSON.parse(storeText)));
    pn.writer.storeText = t3; pn.writer.live = Store.fromText(t3);
    A.equal(pn.viewStore(), pn.writer.live, "warm again (thawed by the writer): the writer's own store"); }

  // The panel: the session menu's OLDER SESSIONS (counts from the stub, idle, folded unless the shown session is
  // cold), the cold session shown (Reading…, its pins, no footer, the older pill), then its lanes as usual; no
  // `seen` posted for it; unreadable here (Try again); the writer cannot read it (Try again, Use without, Forget,
  // the status line).
  const menuIndex = (id) => (UI().ids.get("lg-menu")?._kids ?? []).findIndex((k) => k?._id === id);
  writeCold(); fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), storeText); reset({ files: AG });
  { const { pn, cx } = await mkPanel();
    pn.menu = true; draw(pn, cx);
    A.equal(texts(UI().ids.get("lg-older")).join(""), W.olderSessionsWords(1, false), "OLDER SESSIONS (1) ›: folded while a warm session is shown");
    A.ok(!UI().ids.has(`lg-s-${CSID}`), "folded: its row not drawn"); A.ok(UI().ids.has(`lg-s-${SID}`), "the warm sessions as before");
    click("lg-older", cx); draw(pn, cx);
    A.equal(texts(UI().ids.get("lg-older")).join(""), W.olderSessionsWords(1, true), "a click opens it");
    const rowT = () => texts(UI().ids.get(`lg-s-${CSID}`));
    A.ok(rowT().includes("nightly report backfill") && rowT().includes("3 open") && rowT().includes("◆ 1") && rowT().includes("idle 9 d"), `its row: name, 3 open, ◆ 1, idle 9 d (${rowT().join("|")})`);
    A.ok(menuIndex(`lg-s-${CSID}`) > menuIndex("lg-older") && menuIndex("lg-older") > 0, "listed under the fold, at the bottom, out of the agent groups and ENDED");
    for (const [th, n] of [["blocking", "2 open"], ["optional", "4 open"], ["needed", "3 open"]]) { pn.cfg = { ...pn.cfg, extract: { ...pn.cfg.extract, threshold: th } }; draw(pn, cx); A.ok(rowT().includes(n), `at ${th}: ${n} (countsOf)`); }
    A.equal(pn.live.itemsOf(CSID).length, 0, "the menu's counts read nothing: still a stub");
    // Shown: Reading… with its counts, its pin, no footer, the older pill; nothing posted.
    click(`lg-s-${CSID}`, cx);
    let r = draw(pn, cx);
    A.equal(texts(UI().ids.get("cold-reading")).join(""), W.coldLoadingWords(Date.now() - pn.live.d.sessions[CSID].touchedAt, pn.live.countsOf(CSID)), "Reading this session's items (idle 9 days; …)… 3 open, 1 blocking.");
    A.ok(UI().ids.has("pin-pn_demo-pin-000f"), "its pins show at once (they are in the store)"); A.ok(!UI().ids.has("fold-closed"), "no footer while it is read");
    A.ok(UI().ids.has("lg-older-pill") && texts(UI().ids.get("lg-older-pill")).includes("older"), "the header's older pill");
    A.ok(!UI().ids.has("lane-mine") && !UI().ids.has("lane-asks"), "no lanes yet");
    await until(cx, () => pn.live.isMerged(CSID)); r = draw(pn, cx);
    for (const id of [C1, C2, C3, CQ]) A.ok(UI().ids.has(`row-${id}`), `merged: its row ${id}`);
    // Asks.md 7.1 (commit 7): its counted asks (C1 blocking, C2 needed) in ASKED OF YOU under their turn, however old;
    // OLDER THAN A DAY holds its old suggestion (C3) and, as before, its old parked question (CQ).
    // Behind the quiet line, which opens on its own for a cold session as its OLDER THAN A DAY fold does (chartr P-0013).
    A.ok(r.all.includes("older than a day (2)") && pn.quietShown(pn.viewStore(), pn.live.d.sessions[CSID]), "its old suggestion and old parked question under OLDER THAN A DAY, open on its own, the quiet line too");
    { const ks = pn.entries.map((e) => e.key), ix = (id) => ks.indexOf(`item:${id}`);
      A.ok(ks.indexOf("lane:asks") < ix(C1) && ix(C1) < ix(C2) && !ks.some((k) => /^group:/.test(k)), "its counted rows in ASKED OF YOU, blocking first (the card), no turn group (2026-12-10)");
      A.ok(!ks.some((k) => /^sug/.test(k)) && ix(C2) < ix(C3) && ix(C3) < ix(CQ) && ks.indexOf("lane:mine") < ix(C1), "...the old suggestion and question after them, in the fold (not in turn 6, not in YOUR QUESTIONS)"); }
    A.ok(UI().ids.has("fold-closed") && texts(UI().ids.get("fold-closed")).join("").includes("closed (1)"), "the footer counts the merged items");
    A.ok(texts(UI().ids.get("fold-older")).join("") === "older than a day (2)" && UI().ids.has(`row-${C3}`), "...its OLDER THAN A DAY fold open");
    A.equal(pn.folds.older, false, "the person's own fold for every other session unchanged");
    click("fold-older", cx); r = draw(pn, cx); A.ok(!UI().ids.has(`row-${C3}`) && !UI().ids.has(`row-${CQ}`) && pn.olderShut.has(CSID), "a click shuts it for this session");
    A.ok(UI().ids.has(`row-${C1}`) && UI().ids.has(`row-${C2}`), "...its counted asks stay in their lane");
    click("fold-older", cx); r = draw(pn, cx); A.ok(UI().ids.has(`row-${C3}`), "...and opens it again");
    A.ok(UI().ids.has("lg-older-pill"), "still marked older (read, not brought back)"); A.equal(pn.fx.size, 0, "a merge is not a motion");
    A.ok(!UI().ids.has("cold-reading"));
    A.equal(H().writes.length, 0, "showing it wrote nothing (no event: not brought back)");
    pn.menu = true; draw(pn, cx); A.equal(texts(UI().ids.get("lg-older")).join(""), W.olderSessionsWords(1, true), "the fold open while the shown session is cold");
    A.ok(rowT().includes("3 open"), "merged: the same count from its items"); }
  // A typed answer the dialog hands back (its closed record) for an item of a cold session this panel has not read:
  // kept (60 s, and while a cold read is going), then on its item once the panel reads the file.
  writeCold(); fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), storeText); reset({ files: AG });
  { const { pn, cx } = await mkPanel();
    H().shared["ledgr.detail"] = { open: null, closed: { overlay: "ov-x", opener: "another-panel", at: Date.now() + 1, drafts: { [C2]: "This weekend" } } };
    draw(pn, cx); A.equal(pn.drafts.get(C2)?.text, "This weekend", "an answer for an item of a cold session not read here: kept");
    pn.overlayLocal(); A.ok(pn.drafts.has(C2), "...across a reload of the store");
    pn.held = CSID; draw(pn, cx); await until(cx, () => pn.live.isMerged(CSID));
    A.equal(pn.live.item(C2).draft, "This weekend", "read: the answer on its item"); }
  // A surfaced cold session shown: its `seen` posted, the one act that does not bring it back (store.js coldOf(ev)
  // leaves it out), so the host button quiets; any other act needs it warm.
  { const d = JSON.parse(storeText); d.sessions[CSID].surfaced = true; d.sessions[SID].surfaced = true; d.sessions[SID].lastStopAt = Date.now(); fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), JSON.stringify(d)); }
  writeCold(); reset({ files: AG });
  { const { pn, cx } = await mkPanel(); pn.held = CSID; draw(pn, cx); await drain(cx); draw(pn, cx); await drain(cx);
    const seen = spoolOf("act").filter((e) => e.action === "seen");
    A.deepEqual(seen.map((e) => e.session_id), [CSID], "a cold session shown, surfaced: its seen, once");
    A.equal(pn.live.coldNeeded(seen).size, 0, "...which needs no thaw (store.js)"); A.equal(pn.live.coldNeeded([{ ...seen[0], id: "x1", action: "resolve", item: C1 }]).size, 1, "...where any other act does");
    pn.held = SID; draw(pn, cx); await drain(cx);
    A.deepEqual(spoolOf("act").filter((e) => e.action === "seen").map((e) => e.session_id), [CSID, SID], "a warm one: its seen, as before"); }
  // Unreadable here: why, nothing lost, Try again.
  fs.rmSync(COLDDIR, { recursive: true, force: true }); fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), storeText); reset({ files: AG });
  { const { pn, cx } = await mkPanel(); pn.held = CSID; draw(pn, cx);
    await until(cx, () => pn.coldOf(CSID)?.state === "error"); draw(pn, cx);
    A.equal(texts(UI().ids.get("cold-error")).join(""), W.coldErrorWords("the file is missing", CF)); A.ok(UI().ids.has("cold-retry"), "Try again"); A.ok(!UI().ids.has("cold-reset"), "no Use without: the writer has no trouble with it");
    A.ok(!UI().ids.has("fold-closed"), "no footer"); A.ok(pn.entries.some((e) => e.key === "cold:retry"), "Try again is an entry of the cursor (Enter)");
    writeCold(); pn.cursor = "cold:retry"; pn.focusList(); pn.listKey("enter", cx); await until(cx, () => pn.live.isMerged(CSID)); draw(pn, cx);
    A.ok(UI().ids.has(`row-${C1}`), "Enter on Try again: read, its lanes"); A.equal(spoolOf("cold_retry").length, 0); }
  // The writer cannot read it: its words, the events it keeps, the three actions; the status line names it.
  writeCold(); fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), faultText); reset({ files: AG, shared: { "ledgr.writer": { id: "w-1", by: "host", at: Date.now() } } });
  { const { pn, cx } = await mkPanel(); pn.held = CSID; let r = draw(pn, cx);
    A.equal(texts(UI().ids.get("cold-fault")).join(""), W.coldFaultWords({ error: "the file is missing", held: 2, file: CF }), "the writer's words and the 2 events kept");
    for (const b of ["cold-retry", "cold-reset", "cold-forget"]) A.ok(UI().ids.has(b), `${b}`);
    A.ok(r.all.includes(W.coldFaultsLine([{ sid: CSID, held: 2 }], () => "nightly report backfill")), "the status line names it");
    await drain(cx); A.equal(pn.live.isMerged(CSID), false, "not read on its own, never merged");
    pn.menu = true; pn.olderOpen = true; draw(pn, cx); A.ok(texts(UI().ids.get(`lg-s-${CSID}`)).includes("can't read"), "its menu row: can't read");
    pn.menu = false; draw(pn, cx);
    click("cold-retry", cx); await drain(cx, 0); A.deepEqual(spoolOf("cold_retry").map((e) => [e.session_id, e.file]), [[CSID, CF]], "Try again: cold_retry");
    draw(pn, cx); A.ok(UI().ids.has("cold-fault"), "still the writer's words until it reads the file");
    click("cold-reset", cx); r = draw(pn, cx); A.equal(texts(UI().ids.get("cold-reset")).join(""), W.coldResetConfirm(5), "one click: armed, asks again");
    await drain(cx, 0); A.equal(spoolOf("cold_reset").length, 0);
    click("cold-reset", cx); await drain(cx, 0);
    A.deepEqual(spoolOf("cold_reset").map((e) => [e.session_id, e.file]), [[CSID, CF]], "the second click: cold_reset {session_id, file}");
    r = draw(pn, cx);
    A.ok(!UI().ids.has("cold-fault") && UI().ids.has("lane-asks"), "shown at once: the session goes on, warm, its lanes empty");
    A.ok(texts(UI().ids.get("cold-lost")).join("").startsWith("5 older items could not be read (ledgr-data/cold/"), "what was lost, said above its lanes (coldLost)");
    A.ok(!UI().ids.has("lg-older-pill") && !r.all.includes("cannot read the older items"), "no older pill, nothing on the status line"); }
  writeCold(); fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), faultText); reset({ files: AG });
  { const { pn, cx } = await mkPanel(); pn.held = CSID; draw(pn, cx);
    click("cold-forget", cx); await drain(cx, 0); A.equal(spoolOf("forget").length, 0, "Forget: one click arms it");
    draw(pn, cx); A.equal(texts(UI().ids.get("cold-forget")).join(""), "Forget it and its branches");
    click("cold-forget", cx); await drain(cx, 0); A.deepEqual(spoolOf("forget").map((e) => e.session_id), [CSID], "the second: forget (no file read: the writer needs none)");
    A.equal(pn.live.d.sessions[CSID], undefined, "shown at once: gone"); }
  // Integration (2026-11-19, the review's blocker): another file of a faulted session on disk is named in its words
  // (Reader coldOthers: listed from a timer), before the person chooses Use without its older items.
  writeCold(); fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), faultText); reset({ files: AG });
  { const other = CFG_M.coldName(CSID, 1794999999999, "zz0001");
    writeCold(coldRec, other);
    const { pn, cx } = await mkPanel(); pn.held = CSID; draw(pn, cx);
    await until(cx, () => (pn.coldOthers(CSID, CF, null) ?? []).length > 0); draw(pn, cx);
    const words = texts(UI().ids.get("cold-fault")).join("");
    A.ok(words.includes(`Another file of this session is in ledgr-data/cold/ (${other}): it may hold what is missing`), `the fault view names the other file: ${words}`);
    A.deepEqual(pn.coldOthers(CSID, CF, null), [other], "...only the session's own other files, not the named one");
    A.equal(W.coldFaultWords({ error: "x", held: 0, file: CF }).includes("Another file"), false, "none: no such sentence");
    fs.rmSync(path.join(COLDDIR, other), { force: true }); }
  // The commands: older-sessions, cold-retry, cold-reset (twice).
  writeCold(); fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), faultText); reset({ files: AG });
  { const { pn, cx } = await mkPanel();
    pn.command("older-sessions", cx); A.equal(pn.menu, true); A.equal(pn.olderOpen, true, "older-sessions: the menu, the fold opened");
    pn.command("older-sessions", cx); A.equal(pn.olderOpen, false, "...and closed");
    pn.command("cold-retry", cx); A.match(pn.flash, /not an older one/, "a warm session shown: said");
    pn.held = CSID; pn.command("cold-reset", cx); pn.command("cold-reset", cx); await drain(cx, 0); A.equal(spoolOf("cold_reset").length, 1, "cold-reset twice: posted once"); }
  // Integration (2026-11-19): open:<handle> (and the other handle commands) on a cold session this panel has not
  // read yet: its file is read first and the command runs then, never "No A1 in this session"; the writer unable
  // to read it: said, with what to do. A pin's handle needs no file.
  writeCold(); fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), storeText); reset({ files: AG });
  { const { pn, cx } = await mkPanel(); pn.held = CSID;
    const h = coldRec.items.find((it) => it.id === C1).handle, n0 = H().overlays.length;
    A.equal(pn.live.isMerged(CSID), false, "not read yet");
    pn.command(`open:${h}`, cx);
    A.equal(pn.flash, W.coldWaitWords(h), "open: on a cold item not read yet: Reading…, never No A1"); A.ok(!/^No /.test(pn.flash));
    await until(cx, () => pn.live.isMerged(CSID)); await drain(cx, 0);
    A.equal(H().overlays.length, n0 + 1, "...then the dialog opens on it");
    const sp = H().overlays.at(-1)[1].props; A.deepEqual({ s: sp.session, k: sp.kind, i: sp.id }, { s: CSID, k: "ask", i: C1 }, "on that item, in its cold session");
    A.equal(pn.flash, "", "the Reading… words cleared"); A.equal(pn.coldThen, null);
    A.equal(H().writes.filter(([p]) => !p.includes("/spool/")).length, 0, "nothing written but spool events");
    pn.command("open:A99", cx); A.equal(pn.flash, "No A99 in this session.", "merged: a handle it does not hold is said as before"); }
  writeCold(); fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), storeText); reset({ files: AG });
  { const { pn, cx } = await mkPanel(); pn.held = CSID;
    pn.command(`act:${coldRec.items.find((it) => it.id === C1).handle}:resolve`, cx);
    await until(cx, () => pn.live.isMerged(CSID)); await drain(cx, 0);
    const acts = spoolOf("act").filter((e) => e.action === "resolve");
    A.deepEqual(acts.map((e) => [e.session_id, e.item]), [[CSID, C1]], "act:<handle>:resolve on a cold item: read, then one act naming it (the writer thaws)"); }
  writeCold(); fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), faultText); reset({ files: AG });
  { const { pn, cx } = await mkPanel(); pn.held = CSID; const n0 = H().overlays.length;
    pn.command("open:A1", cx); A.equal(pn.flash, W.coldUnreadWords("A1"), "the writer cannot read it: said, with what to do");
    await drain(cx); A.equal(H().overlays.length, n0, "no dialog"); A.equal(pn.coldThen, null, "nothing kept"); A.equal(pn.live.isMerged(CSID), false); }

  // Across the seam, on the live store's shape (builder A's fixture_cold.mjs: 42 sessions, 20 idle a week with
  // something to move): store.js freezes them (planFreeze, commitFreeze; the files written here as the writer
  // would); the panel's session menu lists exactly those under OLDER SESSIONS (20), each with the counts and the
  // idle clock it had warm; shown, one is read from its file and counts the same from its items.
  if (fs.existsSync(path.join(HERE, "fixture_cold.mjs"))) {
    const { liveShape } = await import(path.join(HERE, "fixture_cold.mjs"));
    const now = Date.now(), { data, sids } = liveShape({ now }), st = new Store(data);
    st.threshold = "needed";
    const before = Object.fromEntries(Object.keys(st.d.sessions).map((sid) => [sid, st.countsOf(sid)])), idle = Object.fromEntries(Object.keys(st.d.sessions).map((sid) => [sid, st.touchedAt(sid)]));
    const done = st.planFreeze(7, now).map((x) => ({ ...x, file: CFG_M.coldName(x.sid, x.record.at, "abc123") }));
    const frozen = st.commitFreeze(done, now);
    A.deepEqual([...frozen].sort(), [...sids.cold].sort(), "store.js froze the 20 sessions idle a week with something to move");
    fs.rmSync(COLDDIR, { recursive: true, force: true }); fs.mkdirSync(COLDDIR, { recursive: true });
    for (const x of done) fs.writeFileSync(path.join(COLDDIR, x.file), JSON.stringify(x.record));
    fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), st.toText()); reset({ files: AG });
    const { pn, cx } = await mkPanel(); pn.held = sids.active[0]; pn.menu = true; pn.olderOpen = true; draw(pn, cx);
    A.equal(texts(UI().ids.get("lg-older")).join(""), W.olderSessionsWords(20, true), "OLDER SESSIONS (20)");
    let rowsOk = 0;
    for (const sid of sids.cold) {
      const tx = texts(UI().ids.get(`lg-s-${sid}`)), c = before[sid];
      const want = [...(c.open ? [`${c.open} open`] : []), ...(c.b ? [`◆ ${c.b}`] : []), W.idleWords(Date.now() - idle[sid])];
      if (want.every((w) => tx.includes(w)) && menuIndex(`lg-s-${sid}`) > menuIndex("lg-older")) rowsOk++;
      else A.fail(`${sid}: ${tx.join("|")} lacks ${want.join(", ")}`);
    }
    A.equal(rowsOk, 20, "each row: its counts as they were warm (countsOf from the stub), ◆ when blocking, its idle clock");
    A.ok([...sids.active, ...sids.empty].every((sid) => menuIndex(`lg-s-${sid}`) >= 0 && menuIndex(`lg-s-${sid}`) < menuIndex("lg-older")), "the 22 others above the fold, as before");
    A.equal(pn.live.d.items && Object.keys(pn.live.d.items).length, Object.keys(st.d.items).length, "nothing read for the menu");
    const big = sids.cold[0]; pn.held = big; pn.menu = false; draw(pn, cx);
    await until(cx, () => pn.live.isMerged(big)); draw(pn, cx);
    A.equal(pn.live.itemsOf(big).length, done.find((x) => x.sid === big).record.items.length, "shown: its 34 items read from its file");
    A.deepEqual(pn.live.countsOf(big), before[big], "...counting as they did warm");
    // Asks.md 7.1 (commit 7): an old suggestion or parked question is a row of OLDER THAN A DAY (open on its own); a
    // counted ask is in ASKED OF YOU under its turn, a row when its turn group is open, else in that group, folded.
    { const at = { threshold: pn.viewStore().threshold, now: Date.now() }, ks = pn.entries.map((e) => e.key), open = pn.live.itemsOf(big).filter((it) => it.status === "open");
      const olderOnes = open.filter((it) => LSm.placeOf(it, at) === "older"), asked = open.filter((it) => LSm.placeOf(it, at) === "asks");
      A.equal(olderOnes.length + asked.length + open.filter((it) => LSm.placeOf(it, at) === "mine").length, open.length, "...each open one placed: older, asks or mine");
      A.ok(olderOnes.every((it) => UI().ids.has(`row-${it.id}`)), `...each old suggestion and parked question a row of OLDER THAN A DAY (${olderOnes.length})`);
      A.ok(asked.every((it) => it.direction === "agent_to_human" && UI().ids.has(`row-${it.id}`)), `...each counted ask drawn in ASKED OF YOU, no turn folding it (${asked.length})`);
      A.ok(asked.length > 0, "...the fixture has counted asks idle a week"); }
    A.equal(JSON.parse(fs.readFileSync(path.join(APP, "ledgr-data/store.json"), "utf8")).sessions[big].cold.file, done.find((x) => x.sid === big).file, "store.json untouched: still cold");
    fs.rmSync(COLDDIR, { recursive: true, force: true }); fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), storeText);
  } else stubs.push("fixture_cold.mjs missing: the live-shape seam check skipped");

  // The dialog on an item of a cold session: "Reading this session's items…", never Gone; then the item as usual
  // (the late record path: its answer box), its lane from the merged items; an act posts for the cold session.
  writeCold(); fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), storeText);
  reset({ files: AG, agents: agentsLive, terminals: [{ address: "t21", state: "live" }], panes: [{ terminal: "t21" }] });
  { H().props = { view: "detail", session: CSID, kind: "ask", id: C2, demo: false, overlay: "ov-1", opener: "panel-1" };
    const cx = mkcx(), d = new Detail({}, cx), asked = [];
    d.transcriptOk = () => true;   // its pane is gone: the Resume check would ask Herdr's fs.exists, which Node has not
    d.wantCold = (sid) => { asked.push(sid); return "loading"; };   // held back: the read starts below
    await drain(cx);
    A.deepEqual(asked, [CSID], "its start asks for the cold session's file");
    let r = draw(d, cx);
    A.ok(r.all.includes(W.coldLoadingWords()), "Reading this session's items…"); A.ok(!r.all.includes(W.DETAIL_GONE) && !texts(UI().ids.get("dt-head")).includes("Gone"), "never Gone");
    A.ok(!UI().ids.has("dt-cold-retry"), "no Try again while it is read");
    delete d.wantCold; draw(d, cx);
    await until(cx, () => { draw(d, cx); return d.live.isMerged(CSID) && d.preparedFor === C2; }); r = draw(d, cx);
    A.ok(UI().ids.has(`dt-answer-${C2}`) && d.answerFor === C2, "read: the item as usual, its answer box made (late record path)");
    A.ok(r.all.includes("Choose the backfill window") && r.all.includes("Next weekend, after the quarter closes"), "its text and options");
    A.deepEqual(LSm.laneOf(d.viewStore(), "ask", d.viewStore().item(C2), { threshold: "needed" }), { lane: "asks", ids: [C1, C2] }, "its lane, from the merged items: ASKED OF YOU (counted, however old: Asks.md 7.1)");
    A.deepEqual(LSm.laneOf(d.viewStore(), "ask", d.viewStore().item(C3), { threshold: "needed" }), { lane: "older", ids: [C3, CQ] }, "its old suggestion's: OLDER THAN A DAY, with the old parked question");
    A.equal(railPos(d), "2 of 2", "its rail says where it stands (the header did before the frame)");
    A.equal(d.step(1, cx), false, "the last of its lane"); A.equal(d.step(-1, cx), true); A.equal(d.target.id, C1, "⌘↑: Ask 1");
    d.step(1, cx); draw(d, cx); click(`dt-done-${C2}`, cx); await drain(cx);
    const acts = spoolOf("act").filter((e) => e.action === "resolve"); A.deepEqual(acts.map((e) => [e.session_id, e.item]), [[CSID, C2]], "Done: its act names the cold session (the writer brings it back)");
    A.ok(H().writes.every(([p]) => p.includes("/spool/")), "nothing else written"); }
  // Unreadable here: said, with Try again (which reads it); the writer cannot read it: its words.
  fs.rmSync(COLDDIR, { recursive: true, force: true }); fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), storeText); reset({ files: AG });
  { H().props = { view: "detail", session: CSID, kind: "ask", id: C1, demo: false, overlay: "ov-1", opener: "panel-1" };
    const cx = mkcx(), d = new Detail({}, cx); d.transcriptOk = () => true; await until(cx, () => d.coldOf(CSID)?.state === "error");
    let r = draw(d, cx); A.ok(r.all.includes(W.coldErrorWords("the file is missing", CF)), "the error, nothing lost"); A.ok(UI().ids.has("dt-cold-retry"), "Try again");
    A.ok(!texts(UI().ids.get("dt-head")).includes("Gone"));
    writeCold(); click("dt-cold-retry", cx); await until(cx, () => { draw(d, cx); return d.preparedFor === C1; }); draw(d, cx); A.ok(UI().ids.has(`dt-answer-${C1}`), "Try again: read, the item shown"); }
  writeCold(); fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), faultText); reset({ files: AG });
  { H().props = { view: "detail", session: CSID, kind: "ask", id: C1, demo: false, overlay: "ov-1", opener: "panel-1" };
    const cx = mkcx(), d = new Detail({}, cx); d.transcriptOk = () => true; await drain(cx);
    const r = draw(d, cx); A.ok(r.all.includes(W.coldFaultWords({ error: "the file is missing", held: 2, file: CF })), "the writer cannot read it: its words");
    A.equal(d.live.isMerged(CSID), false, "never merged"); click("dt-cold-retry", cx); await drain(cx, 0); A.equal(spoolOf("cold_retry").length, 1, "Try again: cold_retry"); }
  fs.writeFileSync(path.join(APP, "ledgr-data/store.json"), storeText);

  // The demo: OLDER SESSIONS (1); the session shown: its file is the fixture's, read at once; Enter opens its
  // dialog, which reads the fixture too; pin search finds the cold session's pin.
  fs.rmSync(COLDDIR, { recursive: true, force: true }); reset();
  { H().props = { view: "panel", demo: true }; const cx = mkcx(), pn = new Panel({}, cx); await drain(cx);
    pn.menu = true; draw(pn, cx); A.equal(texts(UI().ids.get("lg-older")).join(""), "OLDER SESSIONS (1) ›", "the demo: OLDER SESSIONS (1)");
    click("lg-older", cx); draw(pn, cx); click(`lg-s-${CSID}`, cx); draw(pn, cx);
    A.ok(UI().ids.has("cold-reading"), "shown: Reading… for a moment");
    await drain(cx); draw(pn, cx);
    for (const id of [C1, C2, C3, CQ]) A.ok(UI().ids.has(`row-${id}`), `the demo's cold row ${id}`);
    A.equal(pn.demoStore.isCold(CSID), true, "still cold (read, not brought back)");
    pn.cursor = `item:${C1}`; pn.focusList(); pn.listKey("enter", cx);
    const sp = H().overlays.at(-1)[1].props; A.deepEqual({ s: sp.session, k: sp.kind, i: sp.id, d: sp.demo }, { s: CSID, k: "ask", i: C1, d: true }, "Enter: its dialog");
    pn.setPinQuery("credentials"); draw(pn, cx); A.ok(UI().ids.has(`pins-g-${CSID}`) && UI().ids.has("pin-pn_demo-pin-000f"), "pin search finds the cold session's pin"); }
  reset();
  { H().props = { view: "detail", session: CSID, kind: "ask", id: C1, demo: true, overlay: "ov-1", opener: "panel-1" };
    const cx = mkcx(), d = new Detail({}, cx);
    A.ok(d.resolve(d.viewStore()), "the demo dialog: the fixture read at once (herdr-app check renders it)");
    let r; A.doesNotThrow(() => { r = draw(d, cx); }); A.ok(r.all.includes("Send the read-only credentials for the reporting replica"), "its text");
    A.ok(r.all.includes("I cannot start the backfill without them"), "its message from FIXTURE_TURNS"); }

  // ── the demo's way out (2026-12-07) ─────────────────────────────────────────
  // `herdr-app do ledgr.demo` toggles the demo and nothing on screen said so: the header's pill is now the way
  // out ("demo · leave", the command's second run through leaveDemo), the status line says so on entering, and
  // the preview build's forced demo (config.js FORCE_DEMO, which cannot be left) keeps the plain pill.
  reset();
  { A.equal(W.DEMO_LEAVE_PILL, "demo · leave", "words: the pill that leaves");
    A.equal(W.DEMO_LEAVE_TIP, "Leave the demo and show your own sessions again (or run ledgr.demo once more)", "words: its tooltip");
    A.equal(W.DEMO_ENTER, "Demo: sample items, nothing is saved. Click \"demo · leave\" in the header to leave.", "words: the status line on entering");
    const ps = fs.readFileSync(path.join(MOD, "panel.js"), "utf8");
    A.ok(/this\.pill\(t, DEMO_LEAVE_PILL, t\.accent\)/.test(ps) && /this\.pill\(t, DEMO_PILL, t\.accent\)/.test(ps), "panel.js: both demo pills are the header's own pill(), in the accent colour (size and colour as the others)");
    A.ok(/if \(this\.demo && !FORCE_DEMO\) this\.leaveDemo\(cx\);/.test(ps) && /this\.leaveDemo\(cx\); \}\)/.test(ps) && (ps.match(/this\.leaveDemo\(/g) ?? []).length === 2 && !/this\.demo = false/.test(ps.replace(/^  leaveDemo\(cx\) \{[\s\S]*?^  \}$/m, "")),
      "panel.js: the command and the pill's click both call leaveDemo, the one place that turns the demo off");
    H().props = { view: "panel", demo: true }; const cx = mkcx(), pn = new Panel({}, cx); await drain(cx);
    A.equal(pn.flash, W.DEMO_ENTER, "entering the demo: the status line names the control, once");
    let r = draw(pn, cx); const pill = UI().ids.get("lg-demo");
    A.ok(pill, "the header draws the demo pill as a control");
    A.equal(texts(pill).join(""), "demo · leave", "its words: demo · leave"); A.equal(pill._tip, W.DEMO_LEAVE_TIP, "its tooltip");
    A.ok(r.all.includes("demo · leave") && !/(^|\n)demo(\n|$)/.test(r.all), "no plain \"demo\" pill beside it");
    // A click leaves the demo, as the command's second run does: the flag off, the store gone, the status line cleared.
    const n0 = cx.notified; pn.cursor = "item:x"; click("lg-demo", cx);
    A.equal(pn.demo, false, "a click: the demo flag is off"); A.equal(pn.demoStore, null, "...the demo store is gone");
    A.equal(pn.flash, "", "...the status line is cleared"); A.equal(pn.cursor, null, "...the cursor too"); A.ok(cx.notified > n0, "...and the panel redrawn");
    await drain(cx); r = draw(pn, cx);
    A.ok(!UI().ids.has("lg-demo") && !r.all.includes("demo · leave"), "no demo pill once left");
    // The command still toggles, and enters again with the same line; entering and leaving by the command end as the click does.
    pn.command("demo", cx); A.equal(pn.demo, true, "ledgr.demo: in again"); A.ok(pn.demoStore, "...with its store"); A.equal(pn.flash, W.DEMO_ENTER, "...and the same line");
    draw(pn, cx); A.ok(UI().ids.has("lg-demo"), "...and the pill again");
    pn.command("demo", cx); A.equal(pn.demo, false, "ledgr.demo once more: out"); A.equal(pn.demoStore, null); A.equal(pn.flash, "");
    await drain(cx); }
  // The forced demo: the plain pill, no control, no way out, the old words.
  reset();
  { const dir2 = fs.mkdtempSync(path.join(os.tmpdir(), "ledgr-detail-forced."));
    try {
      for (const f of fs.readdirSync(dir)) if (f.endsWith(".js") || f === "package.json") fs.copyFileSync(path.join(dir, f), path.join(dir2, f));
      fs.cpSync(path.join(dir, "node_modules"), path.join(dir2, "node_modules"), { recursive: true });
      const cfgText = fs.readFileSync(path.join(dir2, "config.js"), "utf8");
      A.ok(/^export const FORCE_DEMO = false;$/m.test(cfgText), "config.js: FORCE_DEMO is a plain constant, false in the mod");
      fs.writeFileSync(path.join(dir2, "config.js"), cfgText.replace(/^export const FORCE_DEMO = false;$/m, "export const FORCE_DEMO = true;"));
      const { Panel: ForcedPanel } = await import(`${dir2}/panel.js`);
      H().props = { view: "panel" }; const cx = mkcx(), pn = new ForcedPanel({}, cx); await drain(cx);
      A.equal(pn.demo, true, "forced: the panel is in the demo without a prop"); A.equal(pn.flash, W.DEMO_ENTER_FORCED, "forced: the status line has no word about leaving");
      const { tree, all } = draw(pn, cx);
      A.ok(!UI().ids.has("lg-demo"), "forced: no control for the pill"); A.ok(!all.includes("demo · leave"), "forced: it does not say leave");
      const found = [], walk = (n, up) => { if (n == null || typeof n === "string") return; if ((n._kids ?? []).includes("demo")) found.push([n, up]); for (const k of n._kids ?? []) walk(k, [...up, n]); };
      walk(tree, []);
      A.equal(found.length, 1, "forced: the plain \"demo\" pill is drawn once");
      A.ok(!found[0][0]._h.on_click && !found[0][1].some((a) => a._h.on_click), "forced: nothing on or above it takes a click");
      pn.command("demo", cx); A.equal(pn.demo, true, "forced: the command cannot leave it (it only enters again)"); A.ok(pn.demoStore, "...the demo store stays");
      await drain(cx);
    } finally { fs.rmSync(dir2, { recursive: true, force: true }); } }

  // The source: no stage method of its own, copies only copy.
  const src = fs.readFileSync(path.join(MOD, "detail.js"), "utf8");
  A.ok(!/^ {2}(async )?stage\(/m.test(src), "detail.js defines no stage method (Reader's is the one door)");
  A.ok(!src.includes("stageIntoPrompt(") && !src.includes("stageMessage("), "detail.js never calls nav.js's paste itself");
  A.ok(!fs.readFileSync(path.join(MOD, "views.js"), "utf8").includes("terminal.paste"), "views.js runs nothing");

  console.log(`OK: detail, ${checks} checks (props, spec, passage, verbatim, close rules, kept Conclude, words, fixtures, main.js, views, the dialog in every demo case and its flows, the multi-line answer box and ⌘Enter, an ask's body (no label: the explanation, the quote line and its reply, the choices or the checklist, the answer field growing with its text), the draft's head (draftParts and draftJoin and their three rules; a card picked before or after typing, another, unpicked, a label typed by hand, at the limit, with images, across a move, closed and reopened; the cards' size), a checklist answered line by line (its head and the escape, compose and read back, the list's copy of the count, its rows typed, Tab through them, the limit, a whole draft, an image, a move and back, a checklist changed while open, read-only rows, closed and reopened; the rows' size), an image in an answer (a drop copied in, the clipboard through a stubbed exec, the row, every refusal, the demo; an image's path pasted or dropped into the text taken in, typed ones left, one file one attachment), next and previous (an ask's: its rail, the list, every turn's); the ask's frame (bodyOf, askSize, railOf, sheetCount, tileOf and their words; the rail, the header, the icon footer, the surface's words, every action of today's ask dialog reachable), candidates (the words, the demo's, the dialog on an unconfirmed and a lapsed ask, the acts posted, the panel's fold), its links, the archive (loadArchive over real files, the CLOSED line and rows, the read-only dialog and Reopen; the review's: a slow writer, archived while open, a bounded read and its retry, a herdr: session's folder); cold sessions (the demo's, Reader over real files, faults, the fallback clone, the panel's menu and views (its counted asks in their lane, the fold its old suggestions and question: Asks.md 7.1), the live shape across store.js's freeze, the dialog), the demo's way out (the header's "demo · leave", the command's second run, the forced demo's plain pill), the first look's fixes (the header's line and its room, the caret kept where it was through withCaret: caretAfter's cases, an image appended and in a path's place, a pick, the cut, the stray break, a row, UTF-16), a checklist's rows after the owner's first use (the outline on the row whose field has the keyboard: outlinedRow, focus and blur, Tab; a textarea in each row, one row to six; a line break shown as the space it is stored as; ⌘Enter's stray break in a row; the rows' size), the field beside its line again and the body keeping the field that has the keyboard in view (each row a part of the body; its focus, Tab, Shift-Tab, the dialog opening and its growth revealed once by this frame's index; the reply's passage first; nothing else scrolled; checkChars and the rows' size beside their fields), the rail shut and the dialog wider (the line lengths from the ask's width, a checklist's rows at it too, the size by the rail given, the toggle, the primary in the footer while shut, the kept choice), ASKED OF YOU as one flat list (the rail the whole list, paging across turns, entries naming their turn; five turns drawn, none folded, each tagged; one paste block; the below-threshold fold behind the quiet line; answers of two turns staged as one sheet and landed through ledgr_landing.py, each once), code that copies with a click (a code span's copy link, a fenced block in a part of its own with its copy button, in the explanation, the title, a checklist's line, the reply with its passage still marked and brought into view, a question's, a pin's and a branch's message; the clipboard and the status line only), a checklist row that is ticked or picked (the types, what a tick and a pick write and how a head reads back by type, one head from mixed rows, the size; in the dialog a tick and a pick through setHead, the refusal, read-only rows, the types changed while open)${DTS ?"; element methods checked against gpui-kit.d.ts" : "; gpui-kit.d.ts not found: element methods unchecked"}${stubs.length ? `; stub ${stubs.join(" and ")} (Builder A's, not in the mod yet)` : ""}), 0 failure(s)`);
} catch (e) {
  console.log(String(e?.stack ?? e).split("\n").slice(0, 8).join("\n"));
  console.log(`FAIL: detail, after ${checks} checks${stubs.length ? ` (stub ${stubs.join(" and ")})` : ""}`);
  process.exitCode = 1;
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
