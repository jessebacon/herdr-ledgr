// ledgr's ask dialog, the body of a checklist (body-checklist.js; docs/design/Detail.md 10.5), under Node,
// self-contained: it copies the mod's .js files into a scratch folder with stub `herdr`, `gpui-kit` and `gpui-base`
// modules (an element method gpui-kit.d.ts does not declare throws, when the typings are found) and checks
// checklistBody(host, t, it, o): the ask's lines (listing.js checklistOf: trimmed, the blank and the non-strings left
// out) as a numbered list, each line whole, markdown, selectable, its links going to o.onLink; no section label; the
// option chips after the lines when the ask also has choices; nothing for an ask with no line; the drawn one agreeing
// with detailing.js bodyOf; every text size through the theme's scale. A file of its own so the rows and fields of
// Asks-UX.md 3 can replace the stub beside the cards' work.   node tests/test_body_checklist.mjs
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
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
    if (k === "text_color") return (v) => { t._color = v; return p; };
    if (k === "border_color") return (v) => { t._border = v; return p; };
    if (k === "text_size") return (v) => { R().sizes.push(v); return p; };
    if (k === "truncate" || k === "max_h" || k === "overflow_hidden" || k === "line_clamp") return () => { t._cut = k; return p; };
    if (k.startsWith("on_")) return (f) => { t._h[k] = f; return p; };
    return () => p;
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
const colorOf = (k) => "#" + ([...String(k)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) & 0xffffff).toString(16).padStart(6, "0");
const cutAnywhere = (n) => Boolean(n) && typeof n === "object" && (Boolean(n._cut) || (n._kids ?? []).some(cutAnywhere));

try {
  const B = await import(`${dir}/body-checklist.js`), D = await import(`${dir}/detailing.js`), W = await import(`${dir}/words.js`), LK = await import(`${dir}/links.js`);
  const { withScale, scaleText } = await import(`${dir}/config.js`);
  const T = (scale = 1) => withScale(new Proxy({}, { get: (_t, k) => (typeof k === "string" ? colorOf(k) : undefined) }), scale);
  const picks = [], host = { setDraft: (it, text) => { picks.push([it.id, text]); } };
  const links = [], onLink = (url, cx) => { links.push([url, cx]); };
  const ask = (o = {}) => ({ id: "rq_c1", direction: "agent_to_human", status: "open", level: "needed", kind: "provide", text: "Before the bake: four things from the kitchen",
    anchor: { sessionId: "s1", turn: 4 }, ...o });
  const draw = (it, scale = 1, o = { onLink }) => { fresh(); return B.checklistBody(host, T(scale), it, o); };
  const LINES = ["Oven model", "  The flour brand on the bag  ", "", 7, "The proofing time in docs/proofing.md"];

  A.equal(typeof B.checklistBody, "function", "body-checklist.js exports checklistBody"); A.equal(B.checklistBody.length, 3, "checklistBody(host, t, it, o)");
  // The lines, numbered, whole; the blank line and the non-string left out (listing.js checklistOf).
  { const it = ask({ checklist: LINES }), out = draw(it);
    A.equal(D.bodyOf(it), "checklist", "detailing.js bodyOf: a checklist");
    A.equal(out.length, 1, "one element (no choices)"); A.equal(out[0]._id, "dt-checklist-rq_c1");
    A.deepEqual(kidIds(out[0]), ["dt-check-rq_c1-0", "dt-check-rq_c1-1", "dt-check-rq_c1-2"], "a row per line that holds words, in order");
    A.deepEqual([0, 1, 2].map((i) => texts(UI().ids.get(`dt-check-rq_c1-${i}`))[0]), ["1.", "2.", "3."], "numbered from 1");
    A.deepEqual([0, 1].map((i) => UI().md.get(`dt-check-text-rq_c1-${i}`)), ["Oven model", "The flour brand on the bag"], "each line whole, trimmed");
    A.equal(UI().ids.get("dt-check-rq_c1-0")._kids[0]._color, colorOf("dim"), "its number dim");
    A.equal(cutAnywhere(out[0]), false, "never cut or hidden: no truncate, max_h or overflow_hidden on the list (the summary need not repeat the lines)");
    A.equal(texts(out[0]).filter((x) => !/^\d+\.$/.test(x)).length, 3, "no word but the numbers and the lines (no label)");
    for (const label of ["WHAT TO DO", "CHECKLIST", "OPTIONS"]) A.ok(!texts(out[0]).includes(label), `no ${label}`);
    // Markdown, selectable, a path in a line linked; a click goes to the dialog's handler.
    const md = UI().md.get("dt-check-text-rq_c1-2"), tv = UI().ids.get("dt-check-text-rq_c1-2-box")._kids[0];
    A.ok(md.includes(`](${LK.linkFor({ path: "docs/proofing.md" })})`), "a path in a line is a link (links.js linkify)");
    A.equal(tv._selectable, true, "selectable");
    const cx = {}; tv._h.on_link_click("https://example.com/proof", cx); A.deepEqual(links.at(-1), ["https://example.com/proof", cx], "a link click: o.onLink"); }
  // Without o.onLink no path is made a link (a web link alone opens: views.js webOnly).
  { draw(ask({ checklist: ["The proofing time in docs/proofing.md"] }), 1, {});
    A.ok(!UI().md.get("dt-check-text-rq_c1-0").includes("ledgr.invalid"), "no handler: no path made a link"); }
  // With choices too: the lines, then today's option chips (nothing the dialog offered is lost).
  { const it = ask({ checklist: ["Oven model"], options: ["Send them now", "Later"], recommended: "Later" }), out = draw(it);
    A.equal(D.bodyOf(it), "checklist", "a checklist before options");
    A.deepEqual(out.map((x) => x._id), ["dt-checklist-rq_c1", "dt-opts-rq_c1"], "its lines, then its chips");
    A.deepEqual(texts(out[1]), ["Send them now", "Later (rec.)"]);
    UI().ids.get("dt-opt-rq_c1-0")._h.on_click({}, { stop_propagation() {} }); A.deepEqual(picks.at(-1), ["rq_c1", "Send them now"], "a chip still picks");
    const cf = draw(ask({ kind: "confirm", checklist: ["Oven model"] }));
    A.deepEqual(texts(cf[1]), [...W.YES_NO], "a confirm with a checklist: Yes and No after the lines"); }
  // No line: nothing.
  for (const it of [ask(), ask({ checklist: [] }), ask({ checklist: ["  ", 7] }), ask({ checklist: "Oven model" }), { id: "rq_q", direction: "human_to_agent", checklist: ["a"] }]) {
    A.deepEqual(draw(it), [], `no line, nothing: ${JSON.stringify(it.checklist ?? null)}`);
    A.notEqual(D.bodyOf(it), "checklist", "...and bodyOf does not name a checklist");
  }
  // A closed ask's lines are drawn as well (they are its content); its chips take no click.
  { const out = draw(ask({ status: "resolved", checklist: ["Oven model"], options: ["A", "B"] }));
    A.equal(out.length, 2); A.equal(UI().ids.get("dt-opt-rq_c1-0")._h.on_click, undefined, "a closed ask's chips: no click"); }
  // Every text size through the theme's scale.
  { const it = ask({ checklist: ["One", "Two", "Three"], options: ["A", "B"] });
    draw(it, 1); const one = [...UI().sizes]; draw(it, 1.6); const big = [...UI().sizes];
    A.ok(one.length >= 6, `${one.length} sizes drawn`); A.deepEqual(big, one.map((n) => scaleText(n, 1.6)), "every size at 160 % is its 100 % size scaled"); }
  // Only detail.js draws it, by bodyOf, with the dialog's link handler.
  { const src = fs.readFileSync(path.join(MOD, "detail.js"), "utf8");
    A.match(src, /import \{ checklistBody \} from "\.\/body-checklist\.js";/, "detail.js imports checklistBody");
    A.match(src, /if \(make\) parts\.push\(\.\.\.make\(this, t, it, \{ onLink: this\.linkFn \}\)\);/, "...drawing it with the dialog's link handler"); }
  console.log(`OK: body-checklist, ${checks} checks (the lines numbered and whole, their links, the chips after them, none without a line, bodyOf, the scale), 0 failure(s)`);
} catch (e) {
  console.error(e);
  console.log(`FAIL: body-checklist, after ${checks} checks`);
  process.exitCode = 1;
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
