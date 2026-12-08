// ledgr's ask dialog, the body of a choice (body-choice.js; docs/design/Detail.md 10.5), under Node, self-contained:
// it copies the mod's .js files into a scratch folder with stub `herdr`, `gpui-kit` and `gpui-base` modules (an element
// method gpui-kit.d.ts does not declare throws, when the typings are found) and checks choiceBody(host, t, it): the
// ask's choices (its own options, the recommended marked; Yes and No for a confirm that names none) as today's chips
// with no section label, a click making the option the draft (host.setDraft), a candidate's, a closed and an archived
// ask's shown and never picked, nothing for an ask with no choices, the drawn one agreeing with detailing.js bodyOf,
// every text size through the theme's scale. A file of its own so the cards (Asks-UX.md 3 part 3) can replace the stub
// beside the checklist's work.   node tests/test_body_choice.mjs
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const MOD = path.resolve(HERE, "../..");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ledgr-body-choice."));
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

try {
  const B = await import(`${dir}/body-choice.js`), D = await import(`${dir}/detailing.js`), W = await import(`${dir}/words.js`);
  const { withScale } = await import(`${dir}/config.js`);
  const T = (scale = 1) => withScale(new Proxy({}, { get: (_t, k) => (typeof k === "string" ? colorOf(k) : undefined) }), scale);
  const picks = [], host = { setDraft: (it, text, cx) => { picks.push([it.id, text, cx]); } };
  const ask = (o = {}) => ({ id: "rq_b1", direction: "agent_to_human", status: "open", level: "needed", kind: "decide", text: "Which flour for the rye loaf?",
    anchor: { sessionId: "s1", turn: 4 }, ...o });
  const draw = (it, scale = 1) => { fresh(); return B.choiceBody(host, T(scale), it, {}); };

  A.equal(typeof B.choiceBody, "function", "body-choice.js exports choiceBody"); A.equal(B.choiceBody.length, 3, "choiceBody(host, t, it, o)");
  // An ask with options of its own: one element, its chips, the recommended one marked; no section label.
  { const it = ask({ options: ["Rye", "Spelt"], recommended: "Spelt" }), out = draw(it);
    A.equal(D.bodyOf(it), "choice", "detailing.js bodyOf: a choice");
    A.equal(out.length, 1, "one element"); A.equal(out[0]._id, "dt-choice-rq_b1");
    A.deepEqual(kidIds(out[0]), ["dt-opts-rq_b1"], "holding today's option chips");
    A.deepEqual(kidIds(UI().ids.get("dt-opts-rq_b1")), ["dt-opt-rq_b1-0", "dt-opt-rq_b1-1"], "a chip per option");
    A.deepEqual(["dt-opt-rq_b1-0", "dt-opt-rq_b1-1"].map((k) => texts(UI().ids.get(k)).join("")), ["Rye", "Spelt (rec.)"], "its labels, the recommended marked");
    A.deepEqual(texts(out[0]), ["Rye", "Spelt (rec.)"], "no word but the options' (no OPTIONS label)");
    // A click: the option becomes the draft (the dialog's setDraft), nothing else.
    const cx = { stop_propagation() {} };
    UI().ids.get("dt-opt-rq_b1-1")._h.on_click({}, cx);
    A.deepEqual(picks.at(-1), ["rq_b1", "Spelt", cx], "a click: host.setDraft(it, the option)"); }
  // The chosen one (the draft) drawn in accent.
  { draw(ask({ options: ["Rye", "Spelt"], draft: " Rye " }));
    A.deepEqual(["dt-opt-rq_b1-0", "dt-opt-rq_b1-1"].map((k) => UI().ids.get(k)._border), [colorOf("accent"), colorOf("border")], "the draft's option in accent"); }
  // A confirm that names none: Yes and No (listing.js choicesOf), no recommendation.
  { const it = ask({ kind: "confirm" }), out = draw(it);
    A.equal(D.bodyOf(it), "choice");
    A.deepEqual(texts(out[0]), [...W.YES_NO], "a confirm with no options: Yes and No"); }
  // Shown and never picked: a candidate, a closed ask, an archived record.
  for (const [what, o] of [["a candidate", { status: "unconfirmed", level: undefined, levelHint: "needed" }], ["a closed ask", { status: "resolved" }],
    ["an archived record", { archiveFile: "items-1794700000000-q7w2e9.jsonl" }]]) {
    draw(ask({ options: ["Rye", "Spelt"], ...o }));
    A.deepEqual(["dt-opt-rq_b1-0", "dt-opt-rq_b1-1"].map((k) => UI().ids.get(k)?._h.on_click), [undefined, undefined], `${what}: its chips shown, taking no click`);
  }
  // No choices: nothing (a free ask: a do or a decide with none; a provide; a question).
  for (const it of [ask({ kind: "do" }), ask({ options: [] }), ask({ kind: "provide" }), { id: "rq_q", direction: "human_to_agent", kind: "confirm", options: ["a"] }]) {
    A.deepEqual(draw(it), [], `no choices, nothing: ${it.kind}${it.direction === "human_to_agent" ? " (a question)" : ""}`);
    A.notEqual(D.bodyOf(it), "choice", "...and bodyOf does not name a choice");
  }
  // Every text size through the theme's scale.
  { const it = ask({ options: ["Rye", "Spelt", "Einkorn"] });
    draw(it, 1); const one = [...UI().sizes]; draw(it, 1.6); const big = [...UI().sizes];
    const { scaleText } = await import(`${dir}/config.js`);
    A.ok(one.length >= 3, `${one.length} sizes drawn`); A.deepEqual(big, one.map((n) => scaleText(n, 1.6)), "every size at 160 % is its 100 % size scaled"); }
  // Only detail.js draws it, by bodyOf.
  { const src = fs.readFileSync(path.join(MOD, "detail.js"), "utf8");
    A.match(src, /import \{ choiceBody \} from "\.\/body-choice\.js";/, "detail.js imports choiceBody");
    A.match(src, /const BODIES = Object\.freeze\(\{ choice: choiceBody, checklist: checklistBody \}\);/, "...and names it as bodyOf's choice");
    A.match(src, /const make = BODIES\[bodyOf\(it\)\];/, "...drawing the body bodyOf names"); }
  console.log(`OK: body-choice, ${checks} checks (the chips, the recommended, the draft's in accent, Yes and No, shown never picked, none without choices, bodyOf, the scale), 0 failure(s)`);
} catch (e) {
  console.error(e);
  console.log(`FAIL: body-choice, after ${checks} checks`);
  process.exitCode = 1;
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
