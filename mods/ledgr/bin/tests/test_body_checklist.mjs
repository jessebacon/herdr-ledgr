// ledgr's ask dialog, the body of a checklist (body-checklist.js; docs/design/Detail.md 14, since 2026-12-08, chartr
// P-0008: the rows and their fields), under Node, self-contained: it copies the mod's .js files into a scratch folder
// with stub `herdr`, `gpui-kit` and `gpui-base` modules (an element method gpui-kit.d.ts does not declare throws, when
// the typings are found) and checks checklistBody(host, t, it, o): a row per line (listing.js checklistOf: trimmed, the
// blank and the non-strings left out), each its own element (since 2026-12-09, Detail.md 17: so the dialog's body can
// bring one into view), drawn as one outlined box by their own lines and corners, each after the first pulled up over
// the body's gap (o.gap); each a mark (a tick in the done colour when its line is answered, else a ring) beside the
// line whole (markdown, selectable, its links going to o.onLink), and beside them, in a column at the right of the row
// (40 % of it, never under 220 px; Detail.md 17, as in 14: section 16 had put it under the line), a field: a Textarea
// over the dialog's TextareaState when the rows take typing (host.checkFields), else the answer drawn in a field that
// takes none; the line and the field at the top; a row's size told to host.fieldGrew while its field takes typing; no
// placeholder; the accent outline on the row whose field has the keyboard (host.fieldOn), else on the first empty one;
// the answers read from the head the dialog holds (host.answerHead) or from the draft; no number and no label on the surface; the option chips after
// the rows when the ask also has choices; eight rows; nothing for an ask with no line. checklistSegments: one segment
// a line under the title, filled as the rows are. The words' place in words.js; every text size through the theme's
// scale; detail.js's wiring as text. And the one check across the seam to the agent: the draft a filled checklist
// makes (detailing.js checklistHead and draftJoin) goes through confluence.js answersSheet / answerLines and
// bin/lib/ledgr_landing.py detect_all (one python3 -I -B run) and comes back as the same lines.
// Since 2026-12-25 (Detail.md 21): a line the agent marked a step or a yes-or-no (the item's checklistTypes): a step's row
// with no field and its checkbox (the square, the tick, its hit area, its words, host.tickRow), a yes-or-no's Yes and No
// in the field's column (accent when picked, host.pickRow), each read back from the head by its type, no click on rows
// that take no typing, the types following the lines, the text row as before; a mixed draft through the sheet and back.
//   node tests/test_body_checklist.mjs
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const MOD = path.resolve(HERE, "../..");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ledgr-body-checklist."));
let checks = 0;
const A = new Proxy(assert, { get: (t, k) => (...a) => { checks++; return t[k](...a); } });

for (const f of fs.readdirSync(MOD)) if (f.endsWith(".js")) fs.copyFileSync(path.join(MOD, f), path.join(dir, f));
fs.writeFileSync(path.join(dir, "package.json"), '{"type":"module"}');
const nm = (name, body) => {
  fs.mkdirSync(path.join(dir, "node_modules", name), { recursive: true });
  fs.writeFileSync(path.join(dir, "node_modules", name, "package.json"), JSON.stringify({ name, type: "module", main: "index.js" }));
  fs.writeFileSync(path.join(dir, "node_modules", name, "index.js"), body);
};
// herdr: what config.js imports; nothing here reads or runs anything.
nm("herdr", `export const appHome = () => "/nonexistent-ledgr-app"; export const readTextFile = async () => null; export const layout = () => null;
export const run = () => null; export const shared = () => undefined; export const agents = () => []; export const terminals = () => [];`);
const DTS = [path.join(MOD, "gpui-kit.d.ts"), path.join(os.homedir(), ".config/herdr-app/gpui-kit.d.ts")].find((p) => fs.existsSync(p));
const methods = DTS ? [...new Set([...fs.readFileSync(DTS, "utf8").matchAll(/^\s+(\w+)<Self extends Element>\(this: Self/gm)].map((m) => m[1]))] : [];
if (DTS) methods.push("selectable", "scrollable", "on_link_click");
fs.writeFileSync(path.join(dir, "methods.json"), JSON.stringify(methods));
const UI_SRC = `
import * as fs from "node:fs";
const METHODS = new Set(JSON.parse(fs.readFileSync(${JSON.stringify(path.join(dir, "methods.json"))}, "utf8")));
const R = () => (globalThis.__ui ??= { ids: new Map(), md: new Map(), sizes: [] });
export function el(kind, extra = {}) {
  const node = { _kind: kind, _id: null, _h: {}, _kids: [], ...extra };
  const p = new Proxy(node, { get(t, k) {
    if (typeof k === "symbol" || k.startsWith("_")) return t[k];
    if (k === "then") return undefined;
    if (METHODS.size && !METHODS.has(k)) throw new Error("no element method " + k + " (gpui-kit.d.ts)");
    if (k === "selectable" || k === "scrollable") return (v) => { t["_" + k] = v; return p; };
    if (k === "when") return (c, f) => (c ? (f(p) ?? p) : p);
    if (k === "child") return (x) => { t._kids.push(x); return p; };
    if (k === "children") return (xs) => { for (const x of xs ?? []) t._kids.push(x); return p; };
    if (k === "id") return (v) => { t._id = v; R().ids.set(v, t); return p; };
    if (k === "hover") return (f) => { f(el("style")); return p; };
    if (k === "tooltip") return (v) => { t._tip = v; return p; };
    if (k === "accessibility_label") return (v) => { t._label = v; return p; };
    if (k === "role") return (v) => { t._role = v; return p; };
    if (k === "text_color") return (v) => { t._color = v; return p; };
    if (k === "border_color") return (v) => { t._border = v; return p; };
    if (k === "bg") return (v) => { t._bg = v; return p; };
    if (k === "w") return (v) => { t._wpx = v; return p; };
    if (k === "h") return (v) => { t._hpx = v; return p; };
    if (k === "text_size") return (v) => { R().sizes.push(v); return p; };
    if (k === "truncate" || k === "max_h" || k === "overflow_hidden" || k === "line_clamp") return () => { t._cut = k; return p; };
    if (k.startsWith("on_")) return (f) => { t._h[k] = f; return p; };
    // Every other call recorded with its arguments (2026-12-09, Detail.md 16: the row's layout, the field's width).
    return (...a) => { if (!t._calls) Object.defineProperty(t, "_calls", { value: [], enumerable: false }); t._calls.push([k, ...a]); return p; };
  } });
  return p;
}`;
nm("gpui-kit", `${UI_SRC}
export class View {}
export const div = () => el("div"); export const svg = (src) => el("svg", { _src: src }); export const image = (src) => el("image", { _src: src });`);
nm("gpui-base", `${UI_SRC}
export const v_flex = () => el("v_flex"); export const h_flex = () => el("h_flex");
export const Input = { new: (st) => el("input", { _state: st }) }; export const Textarea = { new: (st) => el("textarea", { _state: st }) };
export const TextView = { markdown: (id, md) => { R().md.set(id, md); return el("textview", { _md: md, _tv: id }); } };
export const Popup = { new: (id, trigger) => el("popup", { _kids: [trigger] }) };`);

const UI = () => globalThis.__ui;
const fresh = () => { globalThis.__ui = { ids: new Map(), md: new Map(), sizes: [] }; };
const texts = (node, out = []) => { if (node == null) return out; if (typeof node === "string") { out.push(node); return out; } if (node._md) out.push(node._md); for (const k of node._kids ?? []) texts(k, out); return out; };
const kidIds = (n) => (n?._kids ?? []).map((k) => k?._id ?? null);
const kinds = (n, out = []) => { if (n && typeof n === "object") { out.push(n._kind); for (const k of n._kids ?? []) kinds(k, out); } return out; };
const svgs = (n, out = []) => { if (n && typeof n === "object") { if (n._kind === "svg") out.push(n._src); for (const k of n._kids ?? []) svgs(k, out); } return out; };
const colorOf = (k) => "#" + ([...String(k)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) & 0xffffff).toString(16).padStart(6, "0");
const cutAnywhere = (n) => Boolean(n) && typeof n === "object" && (Boolean(n._cut) || (n._kids ?? []).some(cutAnywhere));

try {
  const B = await import(`${dir}/body-checklist.js`), D = await import(`${dir}/detailing.js`), W = await import(`${dir}/words.js`), LK = await import(`${dir}/links.js`);
  const CF = await import(`${dir}/confluence.js`);
  const { withScale, scaleText } = await import(`${dir}/config.js`);
  const T = (scale = 1) => withScale(new Proxy({}, { get: (_t, k) => (typeof k === "string" ? colorOf(k) : undefined) }), scale);
  const picks = [];
  // A host as the dialog is one: the head it holds (answerHead), the rows' states when they take typing (checkFields).
  const state = (v = "") => ({ _value: v, value() { return this._value; } });
  const mkHost = (o = {}) => ({ setDraft: (it, text) => { picks.push([it.id, text]); },
    ...(o.head !== undefined ? { answerHead: () => o.head } : {}), ...(o.fields ? { checkFields: () => o.fields } : {}) });
  const links = [], onLink = (url, cx) => { links.push([url, cx]); };
  const ask = (o = {}) => ({ id: "rq_c1", direction: "agent_to_human", status: "open", level: "needed", kind: "provide", text: "Before the bake: four things from the kitchen",
    anchor: { sessionId: "s1", turn: 4 }, ...o });
  const draw = (it, scale = 1, o = { onLink }, host = mkHost()) => { fresh(); return B.checklistBody(host, T(scale), it, o); };
  const LINES = ["Oven model", "  The flour brand on the bag  ", "", 7, "The proofing time in docs/proofing.md"];
  const row = (i, id = "rq_c1") => UI().ids.get(`dt-check-${id}-${i}`);
  const field = (i, id = "rq_c1") => UI().ids.get(`dt-check-${id}-${i}-field`);
  const mark = (i, id = "rq_c1") => UI().ids.get(`dt-check-${id}-${i}-mark`);
  const lineOf = (i, id = "rq_c1") => UI().ids.get(`dt-check-${id}-${i}-line`);
  const calls = (n) => n?._calls ?? [];
  const called = (n, k) => calls(n).filter(([m]) => m === k).map(([, ...a]) => a);

  A.equal(typeof B.checklistBody, "function", "body-checklist.js exports checklistBody"); A.equal(B.checklistBody.length, 3, "checklistBody(host, t, it, o)");
  A.equal(typeof B.checklistSegments, "function", "...and checklistSegments, for the title");
  // Since 2026-12-09 (Detail.md 17) the field is beside its line again, in a column of its own at the right of the row:
  // 40 % of the row and never under 220 px (detailing.js CHECK_FIELD), so it widens with the dialog; no gap under a
  // line (section 16's CHECK_ROW_GAP and FRAME.rowGap are gone with the field under it).
  A.equal(B.CHECK_FIELD_W, undefined, "no fixed field width (the column is a share of the row)");
  A.equal(B.CHECK_ROW_GAP, undefined, "no gap under a row's line (the field is beside it)"); A.equal(D.FRAME.rowGap, undefined, "...nor in the size estimate");
  A.deepEqual([D.CHECK_FIELD.share, D.CHECK_FIELD.minWidth], [0.4, 220], "the field's column: 40 % of the row, never under 220 px");

  // The rows: a row per line that holds words, in order, each its own element (the body's part); each a mark, the line
  // whole, a field beside them.
  { const it = ask({ checklist: LINES }), out = draw(it);
    A.equal(D.bodyOf(it), "checklist", "detailing.js bodyOf: a checklist");
    A.deepEqual(out.map((x) => x._id), ["dt-check-rq_c1-0", "dt-check-rq_c1-1", "dt-check-rq_c1-2"], "a row per line that holds words, in order, each one element (no choices)");
    A.equal(UI().ids.has("dt-checklist-rq_c1"), false, "no box element holding them (a row must be a part of the body to be brought into view)");
    // A row (2026-12-09, Detail.md 17): its line (the mark beside the text), then beside it, at the right, its field.
    A.deepEqual(kidIds(row(0)), ["dt-check-rq_c1-0-line", "dt-check-rq_c1-0-field"], "a row: its line, then its field");
    A.deepEqual(kidIds(lineOf(0)), ["dt-check-rq_c1-0-mark", null], "...the line: the mark at the left, beside the text (in a box of its own)");
    A.equal(holdsId(lineOf(0), "dt-check-text-rq_c1-0-box"), true, "...the line's text beside the mark");
    A.deepEqual([row(0)._kind, lineOf(0)._kind], ["h_flex", "h_flex"], "the row a row (the line, then the field beside it); the line a row (the mark, the text)");
    A.deepEqual([called(row(0), "gap"), called(lineOf(0), "gap"), called(row(0), "px"), called(row(0), "py")], [[[16]], [[16]], [[14]], [[10]]],
      "16 px between the line and the field and between the mark and the text; the row's padding as before (14 at the sides, 10 above and below)");
    A.ok([0, 1, 2].every((i) => called(row(i), "items_start").length === 1 && !called(row(i), "items_center").length),
      "the line and the field at the row's top (a short line stays by a grown field's first row)");
    A.ok([0, 1, 2].every((i) => called(lineOf(i), "flex_1").length === 1 && JSON.stringify(called(lineOf(i), "min_w")) === "[[0]]"
      && JSON.stringify(called(lineOf(i), "min_h")) === JSON.stringify([[D.CHECK_FIELD.band]]) && called(lineOf(i), "items_center").length === 1),
      "the line takes what the field leaves (flex_1, min_w(0)), in a band as high as the field's first row (30 px), its mark and text centred in it");
    A.ok([0, 1, 2].every((i) => !called(lineOf(i), "mt").length), "...beside a field that takes no typing, not moved down");
    A.ok([0, 1, 2].every((i) => field(i)._wpx === "40%" && JSON.stringify(called(field(i), "min_w")) === "[[220]]" && called(field(i), "flex_none").length === 1
      && !calls(field(i)).some(([m]) => m === "w_full")), "each field a column of its own: 40 % of the row (w), never under 220 px (min_w), not grown or shrunk (flex_none), not the row's full width");
    A.deepEqual([0, 1].map((i) => UI().md.get(`dt-check-text-rq_c1-${i}`)), ["Oven model", "The flour brand on the bag"], "each line whole, trimmed");
    A.ok(UI().md.get("dt-check-text-rq_c1-2").includes(`](${LK.linkFor({ path: "docs/proofing.md" })})`), "a path in a line is a link (links.js linkify)");
    // The box, drawn by the rows: a line at the sides of each, above each (the box's top, then the line between two rows),
    // below the last; the first rounded at its top, the last at its bottom; no gap given (o.gap), no row moved.
    A.ok([0, 1, 2].every((i) => row(i)._border === colorOf("border") && JSON.stringify(called(row(i), "border_x")) === "[[1]]" && JSON.stringify(called(row(i), "border_t")) === "[[1]]"),
      "each row: a line at its sides and above it, the line's colour");
    A.deepEqual([0, 1, 2].map((i) => [called(row(i), "rounded_t"), called(row(i), "border_b"), called(row(i), "rounded_b")]),
      [[[[8]], [], []], [[], [], []], [[], [[1]], [[8]]]], "the first rounded at its top (8), the last with the box's line below it, rounded at its bottom");
    A.ok([0, 1, 2].every((i) => !called(row(i), "mt").length), "no gap given: no row moved");
    A.deepEqual([0, 1, 2].map((i) => row(i)._role), ["list_item", "list_item", "list_item"], "each row a list item");
    A.ok(!out.some((x) => x._role === "list"), "no list element around them (the count is the segments' name under the title)");
    A.equal(cutAnywhere(UI().ids.get("dt-check-text-rq_c1-0-box")), false, "a line is never cut (the summary need not repeat the lines)");
    A.ok(!out.flatMap((x) => texts(x)).some((w) => /^\d+\.$/.test(w)), "no number on the surface");
    for (const label of ["WHAT TO DO", "CHECKLIST", "OPTIONS", "Answer", "1 of 3"]) A.ok(!out.flatMap((x) => texts(x)).includes(label), `no ${label}`);
    // Markdown, selectable; a click goes to the dialog's handler.
    const tv = UI().ids.get("dt-check-text-rq_c1-2-box")._kids[0];
    A.equal(tv._selectable, true, "selectable");
    const cx = {}; tv._h.on_link_click("https://example.com/proof", cx); A.deepEqual(links.at(-1), ["https://example.com/proof", cx], "a link click: o.onLink");
    // No answer yet, no fields the dialog gave: every mark a ring, every field shows nothing and takes no typing.
    A.deepEqual([0, 1, 2].map((i) => [mark(i)._label, mark(i)._tip, svgs(mark(i)).length]), Array(3).fill([W.CHECK_WORDS.empty, W.CHECK_WORDS.empty, 0]), "an empty line's mark: a ring, its name and tooltip");
    A.equal(mark(0)._kids[0]._border, colorOf("dim"), "...the ring in dim");
    A.ok(![0, 1, 2].some((i) => kinds(field(i)).includes("textarea") || kinds(field(i)).includes("input")), "no host's fields: no textarea, no input");
    A.deepEqual([0, 1, 2].map((i) => [field(i)._bg, field(i)._border, field(i)._hpx]), Array(3).fill([colorOf("raised"), colorOf("border"), 30]),
      "each field raised, the line's colour (nothing outlined while nothing takes typing), one line high (30 px) as before");
    A.deepEqual([0, 1, 2].map((i) => row(i)._label), ["Oven model. Not answered yet", "The flour brand on the bag. Not answered yet",
      "The proofing time in docs/proofing.md. Not answered yet"], "each row's name: its line, then whether it is answered"); }
  // Without o.onLink no path is made a link (a web link alone opens: views.js webOnly).
  { draw(ask({ checklist: ["The proofing time in docs/proofing.md", "Oven"] }), 1, {});
    A.ok(!UI().md.get("dt-check-text-rq_c1-0").includes("ledgr.invalid"), "no handler: no path made a link"); }

  // The answers: read from the head the dialog holds, or from the draft; a tick in the done colour where answered.
  const CL = ["Oven model", "The flour brand", "Proofing time", "Gas or electric"];
  { const it = ask({ checklist: CL, draft: "1. Bakewell 60\n3. Two hours\nand the rest typed" });
    draw(it);
    A.deepEqual([0, 1, 2, 3].map((i) => texts(field(i)).join("")), ["Bakewell 60", "", "Two hours", ""], "no answerHead: the answers read from the stored draft's head");
    A.deepEqual([0, 1, 2, 3].map((i) => svgs(mark(i))), [["mods/ledgr/icons/done.svg"], [], ["mods/ledgr/icons/done.svg"], []], "a tick where answered");
    A.equal(mark(0)._kids[0]._color, colorOf("done"), "...in the done colour"); A.deepEqual([mark(0)._label, mark(0)._tip], [W.CHECK_WORDS.filled, W.CHECK_WORDS.filled]);
    A.equal(field(0)._tip, "Bakewell 60", "a field that takes no typing: its tooltip the answer whole"); A.equal(field(1)._tip, undefined, "...none on an empty one");
    A.equal(field(0)._kids[0]._color, colorOf("muted"), "...the answer muted"); A.equal(cutAnywhere(field(0)), true, "...cut to one line");
    A.equal(row(0)._label, "Oven model. Answered");
    A.equal(B.checklistSegments(mkHost(), T(), it)._label, "2 of 4 answered", "how many are answered: the segments' name (no list element carries it now)");
    draw(it, 1, { onLink }, mkHost({ head: "2. Rye 1150" }));
    A.deepEqual([0, 1, 2, 3].map((i) => texts(field(i)).join("")), ["", "Rye 1150", "", ""], "with answerHead: the dialog's head, not the draft"); }

  // Fields that take typing (the dialog's TextareaStates, since 2026-12-09, Detail.md 16): a Textarea over each, no
  // placeholder, in a frame the row's full width with no height of its own (the textarea's rows size it); the outline
  // on the row whose field has the keyboard (host.fieldOn), else on the first empty one.
  { const it = ask({ checklist: CL }), fs4 = CL.map(() => state());
    const outlined = () => [0, 1, 2, 3].map((i) => field(i)._border === colorOf("accent"));
    draw(it, 1, { onLink }, mkHost({ head: "1. Bakewell 60\n3. Two hours", fields: fs4 }));
    const areas = [0, 1, 2, 3].map((i) => field(i)._kids.find((k) => k?._kind === "textarea"));
    A.ok(areas.every(Boolean), "each field a Textarea"); A.ok(![0, 1, 2, 3].some((i) => kinds(field(i)).includes("input")), "...not an Input");
    A.deepEqual(areas.map((x) => x._state), fs4, "...over the dialog's own state, in order (the body makes no state)");
    A.ok([0, 1, 2, 3].every((i) => field(i)._hpx === undefined && JSON.stringify(called(field(i), "py")) === "[[3]]" && called(field(i), "items_start").length === 1),
      "...its frame with no height of its own (one row when empty, growing with its text: the state's rows), its padding the answer field's (py 3), the text from the top");
    A.ok(areas.every((x) => called(x, "flex_1").length === 1 && called(x, "min_w").some(([v]) => v === 0)), "...the textarea taking the frame's width (flex_1, min_w(0)), so long text wraps inside it");
    A.ok([0, 1, 2, 3].every((i) => field(i)._wpx === "40%" && JSON.stringify(called(field(i), "min_w")) === "[[220]]"), "...in its column beside the line (40 %, at least 220 px), as a field that takes none");
    A.ok([0, 1, 2, 3].every((i) => JSON.stringify(called(lineOf(i), "mt")) === JSON.stringify([[D.CHECK_FIELD.inset]])),
      "the line beside a field that takes typing: 4 px down (the field's line and padding), so its band stands by the field's first row");
    A.ok([0, 1, 2, 3].every((i) => row(i)._h.on_size_change === undefined), "a host with no fieldGrew: no row measured");
    A.deepEqual(outlined(), [false, true, false, false], "no field has the keyboard: the first empty field (the second) outlined in accent, the rest the line's colour");
    A.ok(![0, 1, 2, 3].some((i) => field(i)._tip), "a field that takes typing has no tooltip");
    // The row whose field has the keyboard is the one outlined, answered or not (it does not jump away while typed in).
    draw(it, 1, { onLink }, { ...mkHost({ head: "1. Bakewell 60\n3. Two hours", fields: fs4 }), fieldOn: fs4[0] });
    A.deepEqual(outlined(), [true, false, false, false], "the first row's field has the keyboard (answered): it is the one outlined, not the next empty one");
    draw(it, 1, { onLink }, { ...mkHost({ head: "1. Bakewell 60\n3. Two hours", fields: fs4 }), fieldOn: fs4[3] });
    A.deepEqual(outlined(), [false, false, false, true], "...the last row's (empty): that one");
    draw(it, 1, { onLink }, { ...mkHost({ head: "1. Bakewell 60\n3. Two hours", fields: fs4 }), fieldOn: state() });
    A.deepEqual(outlined(), [false, true, false, false], "the keyboard in a field that is not a row (the answer field): the first empty row");
    draw(it, 1, { onLink }, { ...mkHost({ head: "1. a\n2. b\n3. c\n4. d", fields: fs4 }), fieldOn: fs4[2] });
    A.deepEqual(outlined(), [false, false, true, false], "all answered, the third row's field has the keyboard: that one");
    draw(it, 1, { onLink }, mkHost({ head: "1. a\n2. b\n3. c\n4. d", fields: fs4 }));
    A.ok([0, 1, 2, 3].every((i) => field(i)._border === colorOf("border")), "all answered and no row's field has the keyboard: none outlined");
    draw(it, 1, { onLink }, mkHost({ head: "", fields: fs4 }));
    A.equal(field(0)._border, colorOf("accent"), "none answered: the first outlined");
    draw(it, 1, { onLink }, { ...mkHost({ head: "", fields: fs4.slice(0, 2) }), fieldOn: fs4[0] });
    A.ok(![0, 1, 2, 3].some((i) => kinds(field(i)).includes("textarea")), "fields for other lines (a checklist changed under them): drawn, not typed in");
    A.ok(![0, 1, 2, 3].some((i) => field(i)._border === colorOf("accent")), "...and nothing outlined, even with one of them holding the keyboard"); }
  // A field that takes no typing (a candidate's, a closed ask's, an archived record's) is outlined never, whatever holds the keyboard.
  { fresh(); const fs2 = [state(), state()];
    B.checklistBody({ ...mkHost({ head: "1. a" }), fieldOn: fs2[0] }, T(), ask({ checklist: ["One", "Two"], status: "unconfirmed" }), { onLink });
    A.ok(![0, 1].some((i) => field(i)._border === colorOf("accent")), "no fields given (a candidate): nothing outlined"); }
  // The body's gap taken back (o.gap, detail.js LEFT_GAP): each row after the first pulled up by it, so the rows, each a
  // part of the body, touch as one box; a lone row is the whole box.
  { const it = ask({ checklist: CL });
    draw(it, 1, { onLink, gap: 12 });
    A.deepEqual([0, 1, 2, 3].map((i) => called(row(i), "mt")), [[], [[-12]], [[-12]], [[-12]]], "o.gap 12: every row after the first 12 px up (mt(-12)), the first not");
    draw(ask({ checklist: ["Only the oven"] }), 1, { onLink, gap: 12 });
    A.deepEqual([called(row(0), "mt"), called(row(0), "rounded_t"), called(row(0), "border_b"), called(row(0), "rounded_b"), called(row(0), "border_x"), called(row(0), "border_t")],
      [[], [[8]], [[1]], [[8]], [[1]], [[1]]], "one row: the whole box (its four lines, rounded above and below), not moved"); }
  // Its size told to the dialog (host.fieldGrew: the key, the row's field, the size, cx), only for a row whose field
  // takes typing: what lets the dialog bring a growing field into view (Detail.md 17).
  { const it = ask({ checklist: CL }), fs4 = CL.map(() => state()), grown = [];
    const host = { ...mkHost({ head: "", fields: fs4 }), fieldGrew: (...a) => grown.push(a) };
    draw(it, 1, { onLink }, host);
    A.ok([0, 1, 2, 3].every((i) => typeof row(i)._h.on_size_change === "function"), "a row whose field takes typing: its size watched (on_size_change)");
    const cx = {}; row(2)._h.on_size_change({ width: 500, height: 77 }, cx);
    A.deepEqual(grown, [["dt-check-rq_c1-2", fs4[2], { width: 500, height: 77 }, cx]], "...told to fieldGrew with the row's id and its own field");
    draw(ask({ checklist: CL, status: "unconfirmed" }), 1, { onLink }, { ...mkHost({ head: "" }), fieldGrew: (...a) => grown.push(a) });
    A.ok([0, 1, 2, 3].every((i) => row(i)._h.on_size_change === undefined), "a field that takes no typing (a candidate's): not watched"); }
  // Eight rows (LIMITS.checklist): each its own field, the fifth outlined when four are answered and none has the keyboard.
  { const eight = Array.from({ length: 8 }, (_, i) => `Line ${i + 1} of the bake`), fs8 = eight.map(() => state());
    const it = ask({ checklist: eight }), out = draw(it, 1, { onLink }, mkHost({ head: "1. a\n2. b\n3. c\n4. d", fields: fs8 }));
    A.equal(out.length, 8, "eight rows, eight elements");
    A.deepEqual(Array.from({ length: 8 }, (_, i) => field(i)._border === colorOf("accent")), [false, false, false, false, true, false, false, false], "...the fifth outlined");
    A.equal(B.checklistSegments(mkHost({ head: "1. a\n2. b\n3. c\n4. d" }), T(), it)._label, "4 of 8 answered");
    draw(it, 1, { onLink }, { ...mkHost({ head: "1. a\n2. b\n3. c\n4. d", fields: fs8 }), fieldOn: fs8[1] });
    A.deepEqual(Array.from({ length: 8 }, (_, i) => field(i)._border === colorOf("accent")), [false, true, false, false, false, false, false, false], "...the second, answered, while its field has the keyboard"); }

  // With choices too: the rows, then today's option chips (a pick there writes the whole draft, as before).
  { const it = ask({ checklist: ["Oven model", "Flour"], options: ["Send them now", "Later"], recommended: "Later" }), out = draw(it);
    A.equal(D.bodyOf(it), "checklist", "a checklist before options");
    A.deepEqual(out.map((x) => x._id), ["dt-check-rq_c1-0", "dt-check-rq_c1-1", "dt-opts-rq_c1"], "its rows, then its chips");
    A.deepEqual(texts(out[2]), ["Send them now", "Later (rec.)"]);
    A.deepEqual([called(row(1), "border_b"), called(out[2], "mt")], [[[1]], []], "...the box closed by its last row, the chips at the body's gap (not pulled up)");
    UI().ids.get("dt-opt-rq_c1-0")._h.on_click({}, { stop_propagation() {} }); A.deepEqual(picks.at(-1), ["rq_c1", "Send them now"], "a chip still makes its option the draft");
    const cf = draw(ask({ kind: "confirm", checklist: ["Oven model", "Flour"] }));
    A.deepEqual(texts(cf[2]), [...W.YES_NO], "a confirm with a checklist: Yes and No after the rows"); }
  // No line: nothing.
  for (const it of [ask(), ask({ checklist: [] }), ask({ checklist: ["  ", 7] }), ask({ checklist: "Oven model" }), { id: "rq_q", direction: "human_to_agent", checklist: ["a"] }]) {
    A.deepEqual(draw(it), [], `no line, nothing: ${JSON.stringify(it.checklist ?? null)}`);
    A.notEqual(D.bodyOf(it), "checklist", "...and bodyOf does not name a checklist");
    fresh(); A.equal(B.checklistSegments(mkHost(), T(), it), null, "...nor any segment");
  }
  // A closed ask's rows: drawn with its answers, no typing; its chips take no click.
  { const out = draw(ask({ status: "resolved", checklist: ["Oven model", "Flour"], options: ["A", "B"], draft: "2. Rye" }));
    A.equal(out.length, 3, "two rows and the chips"); A.equal(UI().ids.get("dt-opt-rq_c1-0")._h.on_click, undefined, "a closed ask's chips: no click");
    A.deepEqual([texts(field(0)).join(""), texts(field(1)).join("")], ["", "Rye"], "...its rows show what its draft answers"); }

  // The segments under the title: one 28 × 4 px a line, 4 apart, the done colour where answered, else raised.
  { const it = ask({ checklist: CL, draft: "1. a\n2. b" });
    fresh(); const bar = B.checklistSegments(mkHost(), T(), it);
    A.equal(bar._id, "dt-check-bar-rq_c1"); A.equal(bar._role, "progress_indicator");
    A.deepEqual([bar._label, bar._tip], ["2 of 4 answered", "2 of 4 answered"], "its name and tooltip (words.js checklistBarWords)");
    A.deepEqual(kidIds(bar), [0, 1, 2, 3].map((i) => `dt-check-seg-rq_c1-${i}`), "one segment a line");
    A.deepEqual(bar._kids.map((k) => [k._wpx, k._hpx]), Array(4).fill([28, 4]), "28 × 4 px");
    A.deepEqual(bar._kids.map((k) => k._bg), [colorOf("done"), colorOf("done"), colorOf("raised"), colorOf("raised")], "filled where answered");
    fresh(); const b2 = B.checklistSegments(mkHost({ head: "4. Gas" }), T(), it);
    A.deepEqual(b2._kids.map((k) => k._bg), [colorOf("raised"), colorOf("raised"), colorOf("raised"), colorOf("done")], "the dialog's head, by line, not by count");
    A.deepEqual([b2._label, texts(b2)], ["1 of 4 answered", []], "...no word on the surface"); }

  // ── a checklist row that is ticked or picked (2026-12-25, Detail.md 21; Asks.md 22: the item's checklistTypes, as long
  // as checklist): a step's row has no field (its line the row's whole width) and its mark is the checkbox, an empty
  // rounded square until ticked, then the done tick, a click on it host.tickRow; a yes-or-no's row keeps today's mark and
  // has Yes and No (yesNoButton) in the field's column, the picked one in accent, a click host.pickRow; a text row
  // as before; rows that take no typing take no click ──
  { const MX = ["Proof the dough overnight in the fridge", "Is the oven at the staging kitchen gas?", "The flour brand on the bag"];
    const mixed = (o = {}) => ask({ checklist: MX, checklistTypes: ["step", "yesno", "text"], ...o });
    const clicks = [], cxc = { stop_propagation() { cxc.stopped = (cxc.stopped ?? 0) + 1; } };
    const liveHost = (o = {}) => ({ ...mkHost({ head: o.head ?? "", fields: o.fields ?? [null, null, state()] }),
      tickRow: (it, i, cx) => { clicks.push(["tick", it.id, i, cx]); }, pickRow: (it, i, v, cx) => { clicks.push(["pick", it.id, i, v, cx]); }, ...o.extra });
    const yes = (i = 1) => UI().ids.get(`dt-check-rq_c1-${i}-yes`), no = (i = 1) => UI().ids.get(`dt-check-rq_c1-${i}-no`), box = (i = 0) => UI().ids.get(`dt-check-rq_c1-${i}-box`);
    // Drawn with no fields given (no host's states: a row that takes no typing).
    { const out = draw(mixed());
      A.deepEqual(out.map((x) => x._id), [0, 1, 2].map((i) => `dt-check-rq_c1-${i}`), "a row per line, whatever its type, each one element");
      A.deepEqual([kidIds(row(0)), kidIds(row(1)), kidIds(row(2))], [["dt-check-rq_c1-0-line"], ["dt-check-rq_c1-1-line", "dt-check-rq_c1-1-field"], ["dt-check-rq_c1-2-line", "dt-check-rq_c1-2-field"]],
        "a step's row: its line alone (no field, the line the row's whole width); a yes-or-no's and a text row's: the line, then the field's column");
      A.deepEqual(kidIds(lineOf(0)), ["dt-check-rq_c1-0-mark", null], "...the step's line: its mark (the checkbox) beside the text");
      A.ok(called(lineOf(0), "flex_1").length === 1 && !called(lineOf(0), "mt").length, "...the line takes the row (flex_1), not moved down (no field beside it)");
      A.deepEqual([mark(0)._role, mark(0)._label, mark(0)._tip, mark(0)._h.on_click], ["check_box", W.STEP_WORDS.open, W.STEP_WORDS.open, undefined],
        "the step's mark: announced as a checkbox, what it shows (not done yet), no click when the rows take none");
      A.ok(!called(mark(0), "cursor_pointer").length, "...no pointer");
      A.deepEqual([called(mark(0), "mx"), called(mark(0), "my"), called(mark(0), "self_stretch").length, mark(0)._wpx], [[[-4]], [[-10]], 1, 28],
        "its hit area: 28 px wide (4 px past the 20 px mark's column each side, so the line stands where a text row's does), the row's full height (stretched, over the row's 10 px padding)");
      A.ok(box() && JSON.stringify(called(box(), "size")) === "[[16]]" && JSON.stringify(called(box(), "rounded")) === "[[4]]" && box()._border === colorOf("muted") && svgs(mark(0)).length === 0,
        "not ticked: an empty rounded square (16 px, radius 4, a muted line), no tick");
      // After the owner's first look (Detail.md 21.6): the marks by the line's first line of text, bigger Yes and No.
      A.ok([0, 1].every((i) => called(lineOf(i), "items_start").length === 1 && JSON.stringify(called(lineOf(i), "pt")) === "[[4]]") && !called(lineOf(2), "items_start").length && !called(lineOf(2), "pt").length,
        "a step's and a yes-or-no's line: its mark and text from the top, 4 px down (one line of text centered in the 30 px band); the text row's line as before");
      A.deepEqual([called(mark(0), "pt"), called(mark(0), "items_start").length, called(mark(0), "items_center").length, UI().ids.get("dt-check-rq_c1-0-glyph")?._hpx, mark(1)._hpx, mark(2)._hpx], [[[10]], 1, 0, 22, 22, undefined],
        "the checkbox at the top of its hit area, in a box one line of text high (22 px); the yes-or-no's ring in the same; the text row's ring as before");
      A.deepEqual([yes()._hpx, called(yes(), "min_w"), called(yes(), "rounded"), called(field(1), "gap")], [28, [[60]], [[7]], [[8]]],
        "Yes and No: 28 px high, at least 60 wide, 8 px apart");
      A.deepEqual([mark(1)._role, mark(1)._label, svgs(mark(1)).length], ["image", W.CHECK_WORDS.empty, 0], "the yes-or-no's mark: today's ring");
      A.deepEqual([field(1)._wpx, called(field(1), "min_w"), field(1)._hpx, called(field(1), "flex_none").length], ["40%", [[220]], D.CHECK_FIELD.band, 1],
        "the yes-or-no's buttons in the field's column (40 %, at least 220 px), in the line's band (30 px)");
      A.ok(field(1)._bg === undefined && field(1)._border === undefined, "...no frame of a field around them");
      A.deepEqual(kidIds(field(1)), ["dt-check-rq_c1-1-yes", "dt-check-rq_c1-1-no"], "...Yes, then No");
      A.deepEqual([texts(yes()), texts(no())], [[W.YES_NO[0]], [W.YES_NO[1]]], "...their words words.js YES_NO's");
      A.deepEqual([yes()._h.on_click, no()._h.on_click, called(yes(), "opacity"), yes()._role, yes()._label], [undefined, undefined, [[0.5]], "button", W.yesNoWords("Yes", false, false)],
        "...no click when the rows take none (half opacity), each a button named by what it shows");
      A.ok(!called(lineOf(1), "mt").length, "the yes-or-no's line not moved down (no field that takes typing beside it)");
      A.ok(kinds(field(2)).includes("div") && field(2)._hpx === 30 && field(2)._bg === colorOf("raised"), "the text row: its field as before (one line, 30 px, raised)");
      A.deepEqual([0, 1, 2].map((i) => row(i)._label), [`${MX[0]}. ${W.STEP_WORDS.open}`, `${MX[1]} ${W.CHECK_WORDS.empty}`, `${MX[2]}. ${W.CHECK_WORDS.empty}`],
        "each row's name: its line, then its state (the step's in its own words)");
      A.ok([0, 1, 2].every((i) => row(i)._role === "list_item" && JSON.stringify(called(row(i), "py")) === "[[10]]" && JSON.stringify(called(row(i), "px")) === "[[14]]"),
        "...each a list item with the row's padding as before"); }
    // Answered: a step ticked by any answer, a yes-or-no picked by yes or no in any case, neither for another answer.
    { draw(mixed({ draft: "1. done\n2. yes\n3. Rye 1150" }));
      A.deepEqual([svgs(mark(0)), mark(0)._kids[0]._kids[0]._color, box()], [["mods/ledgr/icons/done.svg"], colorOf("done"), undefined], "ticked: the done tick in the done color, no square");
      A.deepEqual([mark(0)._label, row(0)._label], [W.STEP_WORDS.done, `${MX[0]}. ${W.STEP_WORDS.done}`], "...named done");
      A.deepEqual([yes()._border, no()._border, called(yes(), "font_semibold").length], [colorOf("accent"), colorOf("border"), 1], "Yes picked: drawn in accent, No not");
      A.deepEqual([svgs(mark(1)).length, row(1)._label, yes()._label], [1, `${MX[1]} ${W.YES_NO[0]}`, W.yesNoWords("Yes", true, false)], "...its mark ticked, its row named by the pick");
      draw(mixed({ draft: "1. Made it on Friday\n2. NO" }));
      A.deepEqual([svgs(mark(0)).length, yes()._border, no()._border], [1, colorOf("border"), colorOf("accent")], "any answer ticks a step; `NO` shows No");
      draw(mixed({ draft: "2. Maybe, ask the bakery" }));
      A.deepEqual([yes()._border, no()._border, svgs(mark(1)).length, row(1)._label], [colorOf("border"), colorOf("border"), 1, `${MX[1]} ${W.CHECK_WORDS.filled}`],
        "another answer: neither Yes nor No, the row still answered (its mark, its name)");
      A.equal(B.checklistSegments(mkHost(), T(), mixed({ draft: "1. done\n2. no" }))._label, "2 of 3 answered", "the segments count a tick and a pick as answers"); }
    // Live (the dialog's fields given: null for a step's or a yes-or-no's row): clicks to host.tickRow and host.pickRow.
    { const fs3 = [null, null, state()], it = mixed();
      draw(it, 1, { onLink }, liveHost({ fields: fs3 }));
      A.deepEqual([mark(0)._label, mark(0)._tip, called(mark(0), "cursor_pointer").length], [W.STEP_WORDS.tick, W.STEP_WORDS.tick, 1], "the checkbox while the rows take typing: what a click does, a pointer");
      const stopped = cxc.stopped ?? 0; mark(0)._h.on_click({}, cxc);
      A.deepEqual([clicks.at(-1).slice(0, 3), clicks.at(-1)[3], cxc.stopped], [["tick", "rq_c1", 0], cxc, stopped + 1], "a click on it: host.tickRow(it, 0, cx), the click stopped there");
      A.deepEqual([yes()._label, no()._label, called(yes(), "opacity")], [W.yesNoWords("Yes", false), W.yesNoWords("No", false), []], "Yes and No take clicks, named by what they do");
      yes()._h.on_click({}, cxc); A.deepEqual(clicks.at(-1).slice(0, 4), ["pick", "rq_c1", 1, "yes"], "a click on Yes: host.pickRow(it, 1, \"yes\", cx)");
      no()._h.on_click({}, cxc); A.deepEqual(clicks.at(-1).slice(0, 4), ["pick", "rq_c1", 1, "no"], "...on No: \"no\"");
      A.deepEqual([field(2)._kids.find((k) => k?._kind === "textarea")?._state, called(lineOf(2), "mt")], [fs3[2], [[D.CHECK_FIELD.inset]]], "the text row: a Textarea over its state, its line 4 px down, as before");
      A.ok(!kinds(row(0)).includes("textarea") && !kinds(row(1)).includes("textarea"), "...no textarea in a step's or a yes-or-no's row");
      A.deepEqual([field(1)._border, field(2)._border], [undefined, colorOf("accent")], "the outline: the first empty text row's field; a yes-or-no's column never outlined");
      draw(it, 1, { onLink }, liveHost({ fields: fs3, head: "3. Rye" }));
      A.equal(field(2)._border, colorOf("border"), "the text row answered, no field holding the keyboard: nothing outlined (an empty step or yes-or-no is never the outlined row)");
      draw(it, 1, { onLink }, liveHost({ fields: fs3, head: "1. done\n2. yes" }));
      A.deepEqual([mark(0)._label, yes()._label], [W.STEP_WORDS.untick, W.yesNoWords("Yes", true)], "ticked and picked: what a click on each does now (undo, take back)");
      const grown = []; draw(it, 1, { onLink }, liveHost({ fields: fs3, extra: { fieldGrew: (...a) => grown.push(a) } }));
      A.deepEqual([row(0)._h.on_size_change, row(1)._h.on_size_change, typeof row(2)._h.on_size_change], [undefined, undefined, "function"], "only the text row's size is watched (no field takes the keyboard in the others)");
      draw(it, 1, { onLink }, { ...mkHost({ head: "", fields: fs3 }) });
      A.deepEqual([mark(0)._h.on_click, yes()._h.on_click], [undefined, undefined], "a host with no tickRow or pickRow: no click"); }
    // A candidate (or a closed ask, an archived record): no fields given, so no click, whatever the host offers.
    { draw(mixed({ status: "unconfirmed", draft: "1. done" }), 1, { onLink }, { ...liveHost({ head: "1. done" }), checkFields: () => null });
      A.deepEqual([mark(0)._h.on_click, yes()._h.on_click, mark(0)._label, svgs(mark(0)).length], [undefined, undefined, W.STEP_WORDS.done, 1], "a candidate's rows: their state shown, no click"); }
    // The types follow the lines (listing.js checklistTypesOf): a line left out takes its type with it; a list not as long
    // as the checklist, a type unknown, or none: a text row.
    { draw(ask({ checklist: ["Proof the dough", "  ", 7, "Is the oven gas?"], checklistTypes: ["step", "yesno", "text", "yesno"] }));
      A.deepEqual([mark(0)._role, kidIds(field(1))], ["check_box", ["dt-check-rq_c1-1-yes", "dt-check-rq_c1-1-no"]], "a blank and a non-string line left out with their types: the step, then the yes-or-no");
      for (const [types, why] of [[["step"], "shorter than the checklist"], [["step", "yesno", "text"], "longer"], [["toggle", 7], "unknown words"], ["step", "not a list"]]) {
        draw(ask({ checklist: ["Proof the dough", "Is the oven gas?"], checklistTypes: types }));
        A.ok([0, 1].every((i) => mark(i)._role === "image" && field(i)?._hpx === 30), `types ${why}: every row a text row`);
      } }
    // Every text size through the theme's scale (the buttons' words too).
    { draw(mixed({ draft: "2. yes" }), 1); const one = [...UI().sizes]; draw(mixed({ draft: "2. yes" }), 1.6); const big = [...UI().sizes];
      A.deepEqual(big, one.map((n) => scaleText(n, 1.6)), "a mixed checklist: every size at 160 % its 100 % size scaled"); } }

  // The words (words.js, directly after the cards').
  A.deepEqual(W.CHECK_WORDS, { filled: "Answered", empty: "Not answered yet" });
  // A step's and a yes-or-no's (2026-12-25, Detail.md 21), after checkNoRoom.
  A.deepEqual(W.STEP_WORDS, { tick: "Mark done", untick: "Done: click to undo", done: "Done", open: "Not done yet" }, "STEP_WORDS: the checkbox's name and tooltip");
  A.deepEqual([W.yesNoWords("Yes", false), W.yesNoWords("No", true), W.yesNoWords("No", true, false), W.yesNoWords("Yes", false, false)],
    ["Answer yes", "No, picked: click again to take it back", "No, picked", "Yes"], "yesNoWords: what a click does, or what a button shows on a row that takes no click");
  A.deepEqual([W.checkRowName("Proof the dough", true, W.STEP_WORDS.done), W.checkRowName("Is it gas?", true, "No"), W.checkRowName("Proof the dough", false, null)],
    ["Proof the dough. Done", "Is it gas? No", "Proof the dough. Not answered yet"], "checkRowName with the row's own state word");
  A.deepEqual([W.checkRowName("Oven model", true), W.checkRowName("Gas or electric?", false), W.checkRowName("  ", false)],
    ["Oven model. Answered", "Gas or electric? Not answered yet", "Not answered yet"], "checkRowName");
  A.equal(W.checkNoRoom("4,000"), "Not added: your answer would pass 4,000 characters. Shorten what you typed first.");
  { const src = fs.readFileSync(path.join(MOD, "words.js"), "utf8"), at = (s) => src.indexOf(s);
    A.ok(at("export const pickNoRoom") < at("export const CHECK_WORDS") && at("export const CHECK_WORDS") < at("export const fieldTip"),
      "the checklist's words sit directly after the cards' (CARD_WORDS, cardName, pickNoRoom)");
    A.ok(at("export const checkNoRoom") < at("export const STEP_WORDS") && at("export const STEP_WORDS") < at("export const yesNoWords") && at("export const yesNoWords") < at("export const fieldTip"),
      "...a step's and a yes-or-no's after them (2026-12-25)"); }

  // Every text size through the theme's scale.
  { const it = ask({ checklist: ["One", "Two", "Three"], options: ["A", "B"], draft: "1. x" });
    draw(it, 1); const one = [...UI().sizes]; draw(it, 1.6); const big = [...UI().sizes];
    A.ok(one.length >= 6, `${one.length} sizes drawn`); A.deepEqual(big, one.map((n) => scaleText(n, 1.6)), "every size at 160 % is its 100 % size scaled");
    draw(it, 1.6, { onLink }, mkHost({ head: "", fields: [state(), state(), state()] })); A.ok(UI().sizes.every((n) => big.includes(n)), "...the inputs' too"); }

  // Only detail.js draws it, by bodyOf, with the dialog's link handler; the segments under the title through BODY_HEADS.
  { const src = fs.readFileSync(path.join(MOD, "detail.js"), "utf8");
    A.match(src, /import \{ checklistBody, checklistSegments \} from "\.\/body-checklist\.js";/, "detail.js imports checklistBody and checklistSegments");
    A.match(src, /if \(make\) parts\.push\(\.\.\.make\(this, t, it, \{ onLink: this\.linkFn, gap: LEFT_GAP \}\)\);/, "...drawing the body with the dialog's link handler and the body's gap (the rows take it back)");
    A.match(src, /const BODY_HEADS = Object\.freeze\(\{ checklist: checklistSegments \}\);/, "...and the segments as what a checklist draws under the title");
    A.match(src, /const under = BODY_HEADS\[bodyOf\(it\)\]\?\.\(this, t, it\) \?\? null;/, "askHead asks the body for it"); }

  // Across the seam to the agent (Asks.md 17.3): the draft a filled checklist makes, through the answer sheet
  // (confluence.js answersSheet, answerLines) and the trunk's landing parser (ledgr_landing.py detect_all), comes back
  // as the same lines; an answer typed with a line break in a row's field comes back on its line.
  { const it = ask({ handle: "A3", checklist: CL });
    const head = D.checklistHead(it, ["In the shared vault, named live", "hello@recipes.example\nor the team's", "", "  Yes  "]);
    A.equal(head, "1. In the shared vault, named live\n2. hello@recipes.example or the team's\n4. Yes", "compose: a line break in an answer a space, the ends trimmed, line 3 left out");
    const draft = D.draftJoin(it, head, "The date: I will tell you tomorrow.");
    A.equal(draft, `${head}\nThe date: I will tell you tomorrow.`, "the draft: the numbered lines, then the words typed");
    const escaped = D.draftJoin(it, head.split("\n").slice(0, 2).join("\n"), "4. Yes, as typed in the answer field");
    // A mixed checklist (2026-12-25, Detail.md 21.2): a tick, a pick and a line typed make one head of the same form.
    const mx = ask({ handle: "A5", checklist: ["Proof the dough overnight", "Is the oven gas?", "The flour brand"], checklistTypes: ["step", "yesno", "text"] });
    const mixedDraft = D.draftJoin(mx, D.checklistHead(mx, [D.tickStep(""), D.pickYesNo("", "no"), "Rye 1150"]), "and the rest after the launch");
    A.equal(mixedDraft, "1. done\n2. no\n3. Rye 1150\nand the rest after the launch", "a mixed checklist's draft: `1. done`, `2. no`, the typed line, then the words");
    const sheet = [CF.answersSheet("s1", 4, [{ ...it, draft }]), CF.answersSheet("s1", 4, [{ ...it, handle: "A4", draft: escaped }]),
      CF.answersSheet("s1", 4, [{ ...mx, draft: mixedDraft }])].join("\n\n");
    const py = spawnSync("python3", ["-I", "-B", "-c",
      "import sys, json\nsys.path.insert(0, sys.argv[1])\nimport ledgr_landing\nprint(json.dumps(ledgr_landing.detect_all(sys.stdin.read())))",
      path.join(MOD, "bin/lib")], { input: sheet, encoding: "utf8" });
    A.equal(py.status, 0, `ledgr_landing.py ran (${String(py.stderr).trim().slice(0, 200)})`);
    const got = JSON.parse(py.stdout);
    A.equal(got.length, 3, "three sheets landed");
    A.deepEqual(got[0].answers, { A3: draft }, "a filled checklist's draft lands as the same lines");
    A.deepEqual(got[1].answers, { A4: escaped.split("\n").filter(Boolean).join("\n") }, "...and one with the escape's blank line lands as its lines, the blank one left out");
    A.deepEqual(D.checklistValues(it, D.draftParts(it, got[0].answers.A3).head), ["In the shared vault, named live", "hello@recipes.example or the team's", "", "Yes"],
      "what landed reads back into the same rows");
    A.deepEqual(got[2].answers, { A5: mixedDraft }, "a mixed checklist's draft lands as the same lines");
    { const v = D.checklistValues(mx, D.draftParts(mx, got[2].answers.A5).head);
      A.deepEqual([v, D.stepTicked(v[0]), D.yesNoOf(v[1])], [["done", "no", "Rye 1150"], true, "no"], "...and reads back into the same rows: the step ticked, No picked, the line typed"); } }

  console.log(`OK: body-checklist, ${checks} checks (the rows: each its own element, the box drawn by their lines and corners, the body's gap taken back, a mark beside the line whole and linked, beside them a field in a column of 40 % and at least 220 px, at the top, a textarea over the dialog's state or one that takes no typing, a row's size told to fieldGrew, the outline on the row whose field has the keyboard, else the next empty, the answers from the dialog's head or the draft, eight rows, the chips after them, none without a line; a step's checkbox and a yes-or-no's Yes and No, read back by type, clicked or shown; the segments; the words; the scale; detail.js's wiring; the draft through the answer sheet and ledgr_landing.py), 0 failure(s)`);
} catch (e) {
  console.error(e);
  console.log(`FAIL: body-checklist, after ${checks} checks`);
  process.exitCode = 1;
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}

function holdsId(n, id) { return Boolean(n) && typeof n === "object" && (n._id === id || (n._kids ?? []).some((k) => holdsId(k, id))); }
