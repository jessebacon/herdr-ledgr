// ledgr's ask dialog, the body of a choice (body-choice.js; docs/design/Detail.md 13), under Node, self-contained: it
// copies the mod's .js files into a scratch folder with stub `herdr`, `gpui-kit` and `gpui-base` modules (an element
// method gpui-kit.d.ts does not declare throws, when the typings are found) and checks choiceBody(host, t, it): the
// ask's choices (its own options; Yes and No for a confirm that names none) as cards, two to a row and more wrapping,
// each its label and, where the ask carries one, what choosing it leads to (leadsTo), a star with its tooltip on the
// recommended one; the picked card (host.answerHead, else the draft's head) outlined in accent with its tick; a click
// going to host.pickChoice; a candidate's, a closed and an archived ask's cards drawn and taking no click; nothing for
// an ask with no choices; the drawn one agreeing with detailing.js bodyOf; the words on its surface and in its
// accessible names; every text size through the theme's scale; every cell of a row (the empty one beside a last card
// alone included) one box, so every card of a set has one width, and a long label wraps (2026-12-08, chartr P-0015).
//   node tests/test_body_choice.mjs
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
    if (k === "bg") return (v) => { t._bg = v; return p; };
    if (k === "accessibility_label") return (v) => { t._label = v; return p; };
    if (k === "role") return (v) => { t._role = v; return p; };
    if (k === "text_size") return (v) => { R().sizes.push(v); return p; };
    if (k.startsWith("on_")) return (f) => { t._h[k] = f; return p; };
    // Every other call recorded with its arguments (2026-12-08, chartr P-0015: a cell's box, the label's width).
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
const svgsIn = (node, out = []) => { if (node && typeof node === "object") { if (node._kind === "svg") out.push(node._src); for (const k of node._kids ?? []) svgsIn(k, out); } return out; };
const colorOf = (k) => "#" + ([...String(k)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) & 0xffffff).toString(16).padStart(6, "0");

try {
  const B = await import(`${dir}/body-choice.js`), D = await import(`${dir}/detailing.js`), W = await import(`${dir}/words.js`);
  const { withScale } = await import(`${dir}/config.js`);
  const T = (scale = 1) => withScale(new Proxy({}, { get: (_t, k) => (typeof k === "string" ? colorOf(k) : undefined) }), scale);
  const picks = [];
  // The dialog as the cards see it: what is picked now (answerHead), and a click (pickChoice).
  const host = (head = null) => ({ answerHead: head === null ? undefined : () => head, pickChoice: (it, label, cx) => { picks.push([it.id, label, cx]); return true; } });
  const ask = (o = {}) => ({ id: "rq_b1", direction: "agent_to_human", status: "open", level: "needed", kind: "decide", text: "Which flour for the rye loaf?",
    anchor: { sessionId: "s1", turn: 4 }, ...o });
  const draw = (it, h = host(""), scale = 1) => { fresh(); return B.choiceBody(h, T(scale), it, {}); };
  const node = (id) => UI().ids.get(id);
  const card = (i, id = "rq_b1") => node(`dt-card-${id}-${i}`);

  A.equal(typeof B.choiceBody, "function", "body-choice.js exports choiceBody"); A.equal(B.choiceBody.length, 3, "choiceBody(host, t, it, o)");
  // Two options, a consequence on each, the second recommended: one row of two cards.
  { const it = ask({ options: ["Rye", "Spelt"], recommended: "Spelt", leadsTo: ["A dense, sour loaf.", "A lighter, nutty loaf."] }), out = draw(it);
    A.equal(D.bodyOf(it), "choice", "detailing.js bodyOf: a choice");
    A.equal(out.length, 1, "one element"); A.equal(out[0]._id, "dt-choice-rq_b1");
    A.deepEqual(kidIds(out[0]), ["dt-cards-rq_b1-0"], "one row");
    A.deepEqual(kidIds(node("dt-cards-rq_b1-0")), ["dt-card-rq_b1-0", "dt-card-rq_b1-1"], "two cards side by side");
    A.deepEqual([0, 1].map((i) => texts(card(i))), [["Rye", "A dense, sour loaf."], ["Spelt", "A lighter, nutty loaf."]], "each: its label, then what choosing it leads to");
    A.deepEqual(texts(out[0]), ["Rye", "A dense, sour loaf.", "Spelt", "A lighter, nutty loaf."], "no word on the surface but the options' (no OPTIONS label, no \"(rec.)\")");
    A.deepEqual(kidIds(card(1)), ["dt-card-rq_b1-1-head", "dt-card-rq_b1-1-leads"], "a card: its label's line, then its consequence");
    A.deepEqual(kidIds(node("dt-card-rq_b1-1-head")).filter(Boolean), ["dt-card-rq_b1-1-label", "dt-card-rq_b1-1-star"], "the recommended one: its star after the label");
    A.ok(!node("dt-card-rq_b1-0-star"), "...the other has none");
    const star = node("dt-card-rq_b1-1-star");
    A.deepEqual([star._tip, star._label, star._role], ["Recommended by the agent", "Recommended by the agent", "image"], "the star's tooltip and name");
    A.deepEqual(svgsIn(star), ["mods/ledgr/icons/star.svg"], "...the star icon"); A.equal(star._color, colorOf("accent"), "...in accent");
    A.equal(node("dt-card-rq_b1-0-leads")._color, colorOf("muted"), "the consequence muted");
    A.deepEqual([card(0)._border, card(0)._bg, card(1)._border, card(1)._bg], [colorOf("border"), colorOf("raised"), colorOf("border"), colorOf("raised")], "none picked: raised, a 1 px line");
    A.deepEqual([card(0)._role, card(1)._role], ["button", "button"], "each a button");
    A.deepEqual([card(0)._label, card(1)._label], ["Rye: A dense, sour loaf.", "Spelt: A lighter, nutty loaf.. Recommended by the agent"], "their names say them whole");
    A.ok(!node("dt-card-rq_b1-0-tick") && !node("dt-card-rq_b1-1-tick"), "no tick");
    // A click: the dialog's pickChoice with the card's label, nothing else.
    const cx = { stopped: 0, stop_propagation() { this.stopped++; } };
    card(1)._h.on_click({}, cx);
    A.deepEqual(picks.at(-1), ["rq_b1", "Spelt", cx], "a click: host.pickChoice(it, the label)"); A.equal(cx.stopped, 1, "...the click stops there");
    card(0)._h.on_click({}, cx); A.deepEqual(picks.at(-1).slice(0, 2), ["rq_b1", "Rye"]); }
  // The picked card (host.answerHead): the accent line, the selected background, the tick with its tooltip; its name says so.
  { draw(ask({ options: ["Rye", "Spelt"], leadsTo: ["", "Lighter."] }), host("Spelt"));
    A.deepEqual([card(0)._border, card(1)._border], [colorOf("border"), colorOf("accent")], "the picked one outlined in accent");
    A.deepEqual([card(0)._bg, card(1)._bg], [colorOf("raised"), colorOf("selected")], "...on the selected colour");
    const tick = node("dt-card-rq_b1-1-tick");
    A.ok(tick && !node("dt-card-rq_b1-0-tick"), "the tick on the picked one alone");
    A.deepEqual([tick._tip, tick._label, tick._bg], [W.CARD_WORDS.picked, W.CARD_WORDS.picked, colorOf("accent")], "the tick: an accent disc, its tooltip");
    A.deepEqual(svgsIn(tick), ["mods/ledgr/icons/done.svg"], "...holding the done mark");
    A.equal(kidIds(node("dt-card-rq_b1-1-head")).filter(Boolean).at(-1), "dt-card-rq_b1-1-tick", "...at the end of the label's line");
    A.equal(card(1)._label, "Spelt: Lighter.. Picked", "its name: picked");
    // Consequences on some options only: no second line on the others.
    A.deepEqual([node("dt-card-rq_b1-0-leads"), texts(node("dt-card-rq_b1-1-leads"))], [undefined, ["Lighter."]], "a consequence on one option only: the other card has no second line"); }
  // No answerHead on the host: the draft's head (detailing.js draftParts): its first line when that is exactly a choice.
  for (const [draft, picked] of [["Spelt", 1], ["Spelt\nwith a long rise", 1], ["Rye\n\n", 0], ["Spelt\n", null], ["Spelt, please", null], [" Spelt", null], ["", null], [undefined, null]]) {
    const h = { pickChoice() {} };
    draw(ask({ options: ["Rye", "Spelt"], draft }), h);
    A.deepEqual([0, 1].map((i) => Boolean(node(`dt-card-rq_b1-${i}-tick`))), [picked === 0, picked === 1], `the draft ${JSON.stringify(draft)}: ${picked === null ? "no card picked" : `card ${picked} picked`}`);
  }
  // Three and four options: two to a row; a last card alone keeps a card's width (an empty cell beside it).
  { draw(ask({ options: ["Rye", "Spelt", "Einkorn"] }));
    A.deepEqual(kidIds(node("dt-choice-rq_b1")), ["dt-cards-rq_b1-0", "dt-cards-rq_b1-1"], "three: two rows");
    A.deepEqual(kidIds(node("dt-cards-rq_b1-0")), ["dt-card-rq_b1-0", "dt-card-rq_b1-1"]);
    A.deepEqual(kidIds(node("dt-cards-rq_b1-1")), ["dt-card-rq_b1-2", null], "...the third beside an empty cell");
    A.equal(node("dt-cards-rq_b1-1")._kids[1]._kind, "div"); A.deepEqual(texts(node("dt-cards-rq_b1-1")._kids[1]), [], "...that holds nothing"); }
  { draw(ask({ options: ["Rye", "Spelt", "Einkorn", "Emmer"], recommended: "Einkorn", leadsTo: ["a", "b", "c", "d"] }));
    A.deepEqual(kidIds(node("dt-choice-rq_b1")), ["dt-cards-rq_b1-0", "dt-cards-rq_b1-1"], "four: two rows of two");
    A.deepEqual(kidIds(node("dt-cards-rq_b1-1")), ["dt-card-rq_b1-2", "dt-card-rq_b1-3"]);
    A.deepEqual([0, 1, 2, 3].map((i) => Boolean(node(`dt-card-rq_b1-${i}-star`))), [false, false, true, false], "the star on the recommended one, in the second row");
    A.deepEqual([0, 1, 2, 3].map((i) => texts(node(`dt-card-rq_b1-${i}-leads`)).join("")), ["a", "b", "c", "d"], "each its consequence"); }
  { draw(ask({ options: ["1", "2", "3", "4", "5"] }));
    A.deepEqual(kidIds(node("dt-choice-rq_b1")), ["dt-cards-rq_b1-0", "dt-cards-rq_b1-1", "dt-cards-rq_b1-2"], "five: three rows"); }
  // Every card of a set has one width (2026-12-08, chartr P-0015; Detail.md 15): every cell of every row, the empty one
  // beside a last card alone included, takes the same box (an equal share from a basis of 0, min_w(0), the card's padding
  // and its 1 px line), whatever the number of choices and whatever their labels' lengths, and nothing gives a cell a
  // width of its own. Before, the empty cell had neither padding nor line, so a lone card was drawn wider by its own.
  { const BOX = /^(flex|min_w|max_w|w$|w_|size|p$|px$|py$|pl$|pr$|pt$|pb$|border_(?!color)|whitespace|truncate|overflow)/;
    const box = (n) => (n?._calls ?? []).filter(([k]) => BOX.test(k)).map(([k, ...a]) => `${k}(${a.join(",")})`).sort();
    const CELL = ["border_1()", "flex_1()", "min_w(0)", "p(14)"];
    const LONG = "A much longer option label that keeps going well past what one card's line can hold at any width";
    for (const n of [1, 2, 3, 4, 5]) for (const labels of [Array.from({ length: n }, (_x, i) => `O${i + 1}`), Array.from({ length: n }, (_x, i) => (i === n - 1 ? LONG : `O${i + 1}`))]) {
      const out = draw(ask({ options: labels, leadsTo: labels.map((_l, i) => (i % 2 ? "" : "What it leads to.")) }));
      const rows = out[0]._kids, cells = rows.flatMap((r) => r._kids);
      const what = `${n} choice${n > 1 ? "s" : ""}${labels.includes(LONG) ? ", the last label long" : ""}`;
      A.equal(cells.length, rows.length * 2, `${what}: two cells to a row`);
      A.deepEqual(cells.map(box), cells.map(() => CELL), `${what}: every cell (the empty one included) the same box: an equal share, min_w(0), padding 14, a 1 px line`);
      A.ok(rows.every((r) => (r._calls ?? []).some(([k]) => k === "items_stretch")), `${what}: each row's cells stretched to one height`);
      if (n % 2) { const filler = rows.at(-1)._kids[1];
        A.deepEqual([filler._border, filler._bg, filler._role, texts(filler)], ["#00000000", undefined, undefined, []], `${what}: the empty cell's line has no colour, and it draws nothing`); }
    }
    // A long label wraps inside its card: the label may shrink to nothing (min_w(0)) and nothing keeps it on one line.
    draw(ask({ options: ["Rye", LONG], recommended: LONG }), host(LONG));
    const label = node("dt-card-rq_b1-1-label"), line = node("dt-card-rq_b1-1-head");
    A.ok((label._calls ?? []).some(([k, v]) => k === "min_w" && v === 0), "a long label: min_w(0), so it shrinks and wraps");
    A.ok(!(label._calls ?? []).some(([k]) => /^(whitespace_nowrap|truncate|flex_none|flex_shrink|w$|w_|line_clamp|text_ellipsis)/.test(k)), "...nothing keeps it on one line or gives it a width");
    A.ok((line._calls ?? []).some(([k]) => k === "w_full"), "...in a line as wide as the card");
    A.deepEqual([node("dt-card-rq_b1-1-star"), node("dt-card-rq_b1-1-tick")].map((x) => (x._calls ?? []).some(([k]) => k === "flex_none")), [true, true], "...the star and the tick keep their size beside it");
    A.deepEqual(box(card(0)), box(card(1)), "...its card the same box as the short one beside it"); }
  // leadsTo that does not match the options (an older build's, Asks.md 16.4) or is not a list: no second line at all.
  for (const leadsTo of [["only one"], ["a", "b", "c"], "a b", null, ["", "  "]]) {
    draw(ask({ options: ["Rye", "Spelt"], leadsTo }));
    A.deepEqual([0, 1].map((i) => node(`dt-card-rq_b1-${i}-leads`)), [undefined, undefined], `leadsTo ${JSON.stringify(leadsTo)}: no consequence drawn`);
  }
  // A consequence squashed to one line.
  { draw(ask({ options: ["Rye", "Spelt"], leadsTo: ["  A dense\n loaf.  ", ""] }));
    A.deepEqual(texts(node("dt-card-rq_b1-0-leads")), ["A dense loaf."], "squashed to one line"); }
  // A confirm that names none: Yes and No (listing.js choicesOf), no recommendation, no consequence (leadsTo follows
  // the ask's own options, and it has none).
  { const it = ask({ kind: "confirm", leadsTo: ["x", "y"] }), out = draw(it);
    A.equal(D.bodyOf(it), "choice");
    A.deepEqual(texts(out[0]), [...W.YES_NO], "a confirm with no options: Yes and No, nothing more");
    A.ok(!node("dt-card-rq_b1-0-star") && !node("dt-card-rq_b1-1-star"), "...no star");
    draw(it, host("No")); A.ok(node("dt-card-rq_b1-1-tick") && !node("dt-card-rq_b1-0-tick"), "...No picked"); }
  // Drawn and never picked: a candidate, a closed ask, an archived record; a host with no pickChoice.
  for (const [what, o, h] of [["a candidate", { status: "unconfirmed", level: undefined, levelHint: "needed" }], ["a closed ask", { status: "resolved", draft: "Spelt" }],
    ["a dismissed ask", { status: "dismissed" }], ["an archived record", { archiveFile: "items-1794700000000-q7w2e9.jsonl", status: "resolved", draft: "Spelt" }],
    ["a host with no pickChoice", {}, { answerHead: () => "" }]]) {
    draw(ask({ options: ["Rye", "Spelt"], ...o }), h ?? { pickChoice: () => { throw new Error("picked"); } });
    A.deepEqual([0, 1].map((i) => [card(i)?._h.on_click, card(i)?._role]), [[undefined, undefined], [undefined, undefined]], `${what}: its cards drawn, taking no click, no button`);
    if (o.draft) A.ok(node("dt-card-rq_b1-1-tick"), `${what}: the card its draft names drawn picked`);
  }
  // No choices: nothing (a free ask: a do or a decide with none; a provide; a question).
  for (const it of [ask({ kind: "do" }), ask({ options: [] }), ask({ kind: "provide" }), { id: "rq_q", direction: "human_to_agent", kind: "confirm", options: ["a"] }]) {
    A.deepEqual(draw(it), [], `no choices, nothing: ${it.kind}${it.direction === "human_to_agent" ? " (a question)" : ""}`);
    A.notEqual(D.bodyOf(it), "choice", "...and bodyOf does not name a choice");
  }
  // Code in a card (2026-12-10, Detail.md 20.7): with the dialog's link handler (o.onLink), a label or a consequence
  // holding a code span is drawn through views.js readable, its span a copy link whose click notes the card
  // (host.cardLinked) and goes to the handler; such a card's click goes to host.pickCardSoon, never straight to
  // pickChoice; a card without code is drawn and picks as before; without o.onLink the code is plain text.
  { const LK = await import(`${dir}/links.js`), linked = [], soon = [], links = [];
    const tvIn = (node, vid) => { if (!node || typeof node !== "object") return null; if (node._tv === vid) return node; for (const k of node._kids ?? []) { const f = tvIn(k, vid); if (f) return f; } return null; };
    const h = { answerHead: () => "", pickChoice: (it, label, cx) => { picks.push([it.id, label, cx]); }, pickCardSoon: (it, label, key) => soon.push([it.id, label, key]), cardLinked: (key) => linked.push(key) };
    const onLink = (url) => links.push(url), SEED = "Run `npm run seed` first", COPY = LK.copyLinkFor("npm run seed");
    const it = ask({ options: [SEED, "Skip the seed"], recommended: SEED, leadsTo: ["The menu fills with `starters`.", "An empty menu."] });
    fresh(); const out = B.choiceBody(h, T(), it, { onLink });
    A.ok(UI().md.get("dt-card-rq_b1-0-label-md")?.includes(`[\`npm run seed\`](${COPY})`), "a label with code: markdown, its span a copy link");
    A.ok(UI().md.get("dt-card-rq_b1-0-leads-md")?.includes(`[\`starters\`](${LK.copyLinkFor("starters")})`), "...and its consequence");
    A.equal(node("dt-card-rq_b1-0-leads-md-box")._color, colorOf("muted"), "...the consequence muted, as before");
    A.ok((node("dt-card-rq_b1-0-label")._calls ?? []).some(([k]) => k === "flex_1"), "...the label takes the line, the star and the tick at its end");
    A.deepEqual(kidIds(node("dt-card-rq_b1-0-head")).filter(Boolean), ["dt-card-rq_b1-0-label", "dt-card-rq_b1-0-star"], "...the star after it");
    A.deepEqual(texts(card(1)), ["Skip the seed", "An empty menu."], "a card without code: plain text, as before");
    A.ok(!UI().md.has("dt-card-rq_b1-1-label-md") && !UI().md.has("dt-card-rq_b1-1-leads-md"), "...no markdown");
    const tv = tvIn(out[0], "dt-card-rq_b1-0-label-md"), cx = { stop_propagation() {} };
    A.equal(tv?._selectable, true, "the label's code selectable");
    tv._h.on_link_click(COPY, cx);
    A.deepEqual([linked, links], [["dt-card-rq_b1-0"], [COPY]], "a click on its code: the card noted (cardLinked), then the dialog's handler");
    const n = picks.length; card(0)._h.on_click({}, cx);
    A.deepEqual(soon, [["rq_b1", SEED, "dt-card-rq_b1-0"]], "a card with code: its click to pickCardSoon, the label as declared"); A.equal(picks.length, n, "...never straight to pickChoice");
    card(1)._h.on_click({}, cx); A.deepEqual(picks.at(-1).slice(0, 2), ["rq_b1", "Skip the seed"], "a card without code: pickChoice at once");
    fresh(); B.choiceBody(h, T(), it, {});
    A.deepEqual(texts(card(0)), [SEED, "The menu fills with `starters`."], "without the dialog's handler: plain text");
    card(0)._h.on_click({}, cx); A.equal(picks.at(-1)[1], SEED, "...and its click picks at once");
    fresh(); B.choiceBody({ pickChoice: h.pickChoice }, T(), it, { onLink }); card(0)._h.on_click({}, cx); A.equal(picks.at(-1)[1], SEED, "a host without pickCardSoon: picked at once");
    fresh(); B.choiceBody(h, T(), { ...it, status: "unconfirmed", level: undefined, levelHint: "needed" }, { onLink });
    A.equal(card(0)._h.on_click, undefined, "a candidate's card with code: no click");
    A.ok(UI().md.get("dt-card-rq_b1-0-label-md")?.includes(COPY), "...its code still a copy link");
    A.deepEqual([SEED, "Edit `menu/spring.json`", "Skip", "a ` b", "", null].map(B.holdsCode), [true, true, false, false, false, false], "holdsCode: a copy span or a path span; not plain text or a lone backtick");
    A.equal(B.CARD_CLICK_MS, 40, "CARD_CLICK_MS"); }
  // The words (words.js, directly after BODY_WORDS).
  A.deepEqual(W.CARD_WORDS, { recommended: "Recommended by the agent", picked: "Picked: the first line of your answer. Click the card again to take it back." });
  A.equal(W.cardName("Rye"), "Rye"); A.equal(W.cardName("Rye", { leads: "Dense.", recommended: true, picked: true }), "Rye: Dense.. Recommended by the agent. Picked");
  A.equal(W.pickNoRoom("Spelt", "4,000"), "“Spelt” not picked: your answer would pass 4,000 characters. Shorten what you typed first.");
  { const src = fs.readFileSync(path.join(MOD, "words.js"), "utf8");
    A.ok(src.indexOf("export const CARD_WORDS") > src.indexOf("export const BODY_WORDS") && src.indexOf("export const CARD_WORDS") < src.indexOf("export const fieldTip"),
      "the cards' words sit directly after BODY_WORDS"); }
  // Every text size through the theme's scale.
  { const it = ask({ options: ["Rye", "Spelt", "Einkorn"], recommended: "Rye", leadsTo: ["a", "b", ""] });
    draw(it, host("Rye"), 1); const one = [...UI().sizes]; draw(it, host("Rye"), 1.6); const big = [...UI().sizes];
    const { scaleText } = await import(`${dir}/config.js`);
    A.ok(one.length >= 5, `${one.length} sizes drawn`); A.deepEqual(big, one.map((n) => scaleText(n, 1.6)), "every size at 160 % is its 100 % size scaled"); }
  // Only detail.js draws it, by bodyOf; the cards no longer use the chips (views.js optionChips stays the checklist's).
  { const src = fs.readFileSync(path.join(MOD, "detail.js"), "utf8"), own = fs.readFileSync(path.join(MOD, "body-choice.js"), "utf8");
    A.match(src, /import \{ choiceBody, CARD_CLICK_MS \} from "\.\/body-choice\.js";/, "detail.js imports choiceBody (and the card's wait)");
    A.match(src, /const BODIES = Object\.freeze\(\{ choice: choiceBody, checklist: checklistBody \}\);/, "...and names it as bodyOf's choice");
    A.match(src, /const make = BODIES\[bodyOf\(it\)\];/, "...drawing the body bodyOf names");
    A.ok(!own.includes("optionChips(") && !/import \{[^}]*optionChips/.test(own), "body-choice.js draws no option chips");
    A.match(own, /host\.pickChoice\(it, label, cx\)/, "a card's click is the dialog's pickChoice"); }
  console.log(`OK: body-choice, ${checks} checks (cards two to a row, three, four and five, their consequences (some, none, mismatched), the star, the picked card and its tick, the head from the dialog or the draft, a click to pickChoice, shown never picked, Yes and No, none without choices, bodyOf, the words, the scale; one box for every cell of a row, the empty one included, for one to five choices and a long label, which wraps), 0 failure(s)`);
} catch (e) {
  console.error(e);
  console.log(`FAIL: body-choice, after ${checks} checks`);
  process.exitCode = 1;
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
