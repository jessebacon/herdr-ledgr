// ledgr settings dialog and text scale (2026-11-10), under Node, self-contained: it copies the mod's .js files
// into a scratch folder with stub `herdr`, `gpui-kit` and `gpui-base` modules (writeTextFile keeps Herdr's
// compare-and-swap: a write whose `expected` is not the file's text is refused) and checks
//   the scale: config.js textScaleOf (the clamp to 0.8-1.6 and the 0.05 step), stepScale, scaleText (half
//     pixels), withScale (Herdr's theme left as it is), the default in config.js and ledgr_config.py;
//   the rows: settings.js settingRows (order, labels, values), spaceRows (Herdr's spaces by name, then an
//     off id Herdr no longer has), editFor (each row's change to config.json, bad values refused; Asks below the
//     threshold, extract.belowThreshold, 2026-12-07: config.js belowThresholdOf, its place under Threshold, its two
//     values and their lines, the click that writes it and nothing else, a stale file refused; Who checks a reply
//     for undeclared asks, extract.mode, and What the agent is told, extract.handbackText, 2026-12-10 (Asks.md 19.6):
//     config.js turnEndOf, the three values and their lines, the field shown only for the agent, its words written
//     once typing pauses and at the close, the key taken out for ledgr's words or none, the cut at 1,200, the icon
//     button, the caret kept, a hand edit followed, a stale write kept and written again, the demo, the two copies
//     of ledgr's words (words.js and bin/lib/asks-handback.txt) equal; Open files
//     with, links.editor, 2026-11-10: the presets, a command of your own, a shell or a terminal refused; Idle
//     sessions move out of store.json, retention.coldDays, retention Phase 2: 0 "never" to 60, retention.turns
//     kept, its words, its − and +);
//   the one writer: reader.js editConfig (a missing file, unknown keys kept, a stale file refused and
//     nothing written, invalid JSON, another failure) and Reader saveConfig (queued clicks, a stale write
//     read again and said);
//   the dialog (settings.js): rows drawn, every control writes config.json through its own clicks, the
//     demo writes nothing, its commands, Esc and its closed record, and it never stages or runs, and copies only
//     the command that stores a small model's key, on its copy button (2026-12-10);
//   the panel (panel.js): the gear and ledgr.settings open it with an open detail dialog closed first, a
//     detail dialog opened closes it, its closed record comes back, the threshold and the space switch
//     write through the same saveConfig;
//   every text size: the panel, the detail dialog and the settings dialog drawn at 1 and at 1.6 give the
//     same sizes scaled (scaleText), and, statically, every text_size( in the mod goes through t.ts( in a
//     function that has t; ledgr-pane's chip scales its own text only.
//   node tests/test_settings.mjs
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const MOD = path.resolve(HERE, "../..");                 // mods/ledgr (repo or live install)
const PANE = path.resolve(MOD, "../ledgr-pane/main.js");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ledgr-settings."));
let checks = 0;
const A = new Proxy(assert, { get: (t, k) => (...a) => { checks++; return t[k](...a); } });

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
const CFG_PATH = `${APP}/ledgr-data/config.json`;

// herdr: every export of herdr.d.ts. Files live in H().files; writeTextFile is Herdr's compare-and-swap (the
// write happens only if the file still holds `expected`, null for a new file); H().beforeWrite(path) runs
// first (another writer, for a stale file); H().failWrites refuses every write with another error.
nm("herdr", `
const H = () => (globalThis.__herdr ??= { props: {}, shared: {}, runs: [], overlays: [], closed: [], writes: [], agents: [], terminals: [], panes: [], spaces: [], focus: null, files: {}, n: 0 });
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
export const spaces = () => H().spaces;
export const machines = () => [];
export const layout = () => H().layout ?? null;
export const layouts = () => [];
export const commands = () => [];
export const keys = () => [];
export const settings = () => ({});
export const window = () => ({ platform: "macos", titlebar: "system", buttons: false, maximized: false, fullscreen: false, active: true });
export const placement = () => null;
export const theme = () => new Proxy({}, { get: (_t, k) => (typeof k === "string" ? "#778899" : undefined) });
export const themes = () => [];
export const fonts = () => [];
export const updates = () => ({});
export const presentUpdateNotes = () => null;
export const telemetry = () => ({});
export const notify = () => "n1";
export const home = () => ${JSON.stringify(path.join(dir, "home"))};
export const appHome = () => ${JSON.stringify(APP)};
export const readTextFile = async (p) => (p in H().files ? H().files[p] : null);
export const writeTextFile = async (p, text, expected) => {
  H().beforeWrite?.(p);
  if (H().failWrites) throw new Error("disk full");
  const cur = p in H().files ? H().files[p] : null;
  if (cur !== (expected ?? null)) throw new Error("stale snapshot");
  H().files[p] = text; H().writes.push([p, text]); return null;
};
export const exec = async () => ({ code: 1, stdout: "", stderr: "" });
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

// gpui-kit / gpui-base: elements that record ids, handlers, children and every text_size given (in draw
// order); an element method gpui-kit.d.ts does not declare throws (when the typings are found).
const DTS = [path.join(MOD, "gpui-kit.d.ts"), path.join(os.homedir(), ".config/herdr-app/gpui-kit.d.ts")].find((p) => fs.existsSync(p));
const methods = DTS ? [...new Set([...fs.readFileSync(DTS, "utf8").matchAll(/^\s+(\w+)<Self extends Element>\(this: Self/gm)].map((m) => m[1]))] : [];
if (DTS) methods.push("selectable", "scrollable", "on_link_click");
fs.writeFileSync(path.join(dir, "methods.json"), JSON.stringify(methods));
const UI_SRC = `
import * as fs from "node:fs";
const METHODS = new Set(JSON.parse(fs.readFileSync(${JSON.stringify(path.join(dir, "methods.json"))}, "utf8")));
const R = () => (globalThis.__ui ??= { ids: new Map(), md: new Map(), scrolls: [], sizes: [] });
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
    if (k === "text_size") return (v) => { R().sizes.push(v); t._size = v; return p; };
    if (k === "tooltip" || k === "role" || k === "opacity") return (v) => { t["_" + k] = v; return p; };
    if (k === "accessibility_label") return (v) => { t._label = v; return p; };
    if (k === "hover") return (f) => { f(el("style")); return p; };
    if (k.startsWith("on_")) return (f) => { t._h[k] = f; return p; };
    return () => p;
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
const state = (o = {}) => { const s = { _value: String(o.value ?? ""), _on: {}, _focused: 0, _o: o, _grow: null };
  s._sel = { start: s._value.length, end: s._value.length };
  return Object.assign(s, { value: () => s._value, set_value: (v) => { s._value = String(v); s._sel = { start: 0, end: 0 }; }, on: (e, f) => { s._on[e] = f; return true; },
    focus: () => { s._focused++; }, release: () => true, set_auto_grow(a, b) { s._grow = [a, b]; }, set_rows() {}, set_soft_wrap() {},
    selected_range: () => ({ ...s._sel }), set_selected_range(r) { s._sel = { start: r.start, end: r.end }; }, replace(v) { s._value = String(v); } }); };
export const InputState = { new: (o) => state(o) };
export const TextareaState = { new: (o) => state(o) };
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
// Runs the queued tasks (a watchFolder loop never ends: none is awaited past a short wait) and the timers
// due within upTo ms, until nothing new is queued. A task that throws fails the test.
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
const cfgFile = () => JSON.parse(H().files[CFG_PATH]);
const reset = (o = {}) => {
  globalThis.__herdr = { props: {}, shared: {}, runs: [], overlays: [], closed: [], writes: [], agents: [], terminals: [], panes: [], spaces: [], focus: null, files: {}, n: 0, ...o };
  globalThis.__ui = { ids: new Map(), md: new Map(), scrolls: [], sizes: [] };
  globalThis.localStorage = (() => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; })();
};
const draw = (v, cx) => { globalThis.__ui = { ids: new Map(), md: new Map(), scrolls: [], sizes: [] }; const tree = v.render(cx); return { tree, all: texts(tree).join("\n"), sizes: [...UI().sizes] }; };

try {
  reset();
  const C = await import(`${dir}/config.js`);
  const R = await import(`${dir}/reader.js`);
  const S = await import(`${dir}/settings.js`);
  const D = await import(`${dir}/detailing.js`);
  const W = await import(`${dir}/words.js`);
  const FX = await import(`${dir}/fixtures.js`);

  // ── the scale ──────────────────────────────────────────────────────────
  const of = (v) => C.textScaleOf({ ui: { textScale: v } });
  A.deepEqual(C.TEXT_SCALE, { min: 0.8, max: 1.6, step: 0.05, def: 1 });
  A.equal(C.DEFAULTS.ui.textScale, 1, "ui.textScale defaults to 1");
  A.equal(C.textScaleOf(C.DEFAULTS), 1); A.equal(C.textScaleOf(null), 1); A.equal(C.textScaleOf({}), 1);
  for (const bad of [undefined, null, "", "  ", "big", NaN, Infinity, {}, [], true]) A.equal(of(bad), 1, `${JSON.stringify(bad)} is 1`);
  A.equal(of(0.5), 0.8, "clamped up to 0.8"); A.equal(of(0), 0.8); A.equal(of(-3), 0.8);
  A.equal(of(2), 1.6, "clamped down to 1.6"); A.equal(of(99), 1.6);
  A.equal(of(1.234), 1.25, "rounded to the 0.05 step"); A.equal(of(1.17), 1.15); A.equal(of(1.03), 1.05); A.equal(of(1.02), 1);
  A.equal(of("1.3"), 1.3, "a numeric string"); A.equal(of(1.15), 1.15, "no float tail");
  let s = 0.8; const seen = [s];
  for (let i = 0; i < 20; i++) { s = C.stepScale(s, 1); seen.push(s); }
  A.equal(seen.indexOf(1.6), 16, "16 steps from 80 % to 160 %"); A.equal(seen.at(-1), 1.6, "and no further");
  A.ok(seen.every((v) => Number(v.toFixed(2)) === v), "every step a clean two-decimal value");
  A.equal(C.stepScale(0.8, -1), 0.8, "not below 80 %"); A.equal(C.stepScale(1, -1), 0.95); A.equal(C.stepScale(1.6, 1), 1.6);
  A.equal(C.scaleText(12.5, 1), 12.5); A.equal(C.scaleText(12.5, 1.15), 14.5, "rounded to a half pixel"); A.equal(C.scaleText(11, 1.6), 17.5);
  A.equal(C.scaleText(10.5, 0.8), 8.5); A.equal(C.scaleText(13, 1.25), 16.5);
  for (const v of seen) for (const n of [9, 10, 10.5, 11, 11.5, 12, 12.5, 12.8, 13, 14]) A.ok(Number.isInteger(C.scaleText(n, v) * 2), `${n} at ${v}: a half pixel`);
  { const base = { accent: "#123456" }, t = C.withScale(base, 1.2);
    A.equal(t.ts(10), 12); A.equal(t.scale, 1.2); A.equal(t.accent, "#123456", "the theme's colours read through");
    A.ok(!("ts" in base), "Herdr's theme object is not changed");
    const px = C.withScale(new Proxy({}, { get: () => "#778899" }), 1.6);
    A.equal(px.ts(10), 16); A.equal(px.border, "#778899", "a proxy theme reads through too"); }
  A.match(fs.readFileSync(path.join(MOD, "bin/lib/ledgr_config.py"), "utf8"), /"textScale": 1\}/, "ledgr_config.py mirrors ui.textScale: 1");
  A.deepEqual(C.DEFAULTS.links, { editor: "open" }, "links.editor defaults to open");
  A.match(fs.readFileSync(path.join(MOD, "bin/lib/ledgr_config.py"), "utf8"), /"links": \{"editor": "open"\}/, "ledgr_config.py mirrors links.editor: open");

  // ── the rows ───────────────────────────────────────────────────────────
  A.deepEqual(S.SETTING_KEYS, ["textScale", "threshold", "belowThreshold", "turnEnd", "handbackText", "handoff", "pasteIntoPrompt", "animations", "foldAsksWhileWorking", "openPanelOnAsks", "retentionDays", "coldDays", "maxDepth", "editor", "spaces"], "the rows in the dialog's order (Closed items stay in the list with the list's rows, 2026-11-19; Idle sessions move out of store.json after it, Phase 2; Asks below the threshold directly under Threshold, 2026-12-07; Who checks a reply and What the agent is told under it, 2026-12-10)");
  for (const k of S.SETTING_KEYS) { A.ok(Array.isArray(W.SETTING_WORDS[k]) && W.SETTING_WORDS[k][0] && W.SETTING_WORDS[k][1].length > 20, `${k}: a label and a line in words.js`); A.ok(S.SETTING_PATHS[k], `${k}: its config.json path`); }
  const rows0 = S.settingRows(C.DEFAULTS, []);
  const row0 = (k) => rows0.find((r) => r.key === k);
  A.deepEqual(rows0.map((r) => r.key), S.SETTING_KEYS.filter((k) => k !== "handbackText"), "every row but What the agent is told (a small model checks a reply by default)");
  A.deepEqual(Object.fromEntries(rows0.map((r) => [r.key, r.value])), { textScale: 1, threshold: "needed", belowThreshold: "fold", turnEnd: "block-first", handoff: "ledgr", pasteIntoPrompt: true, animations: true,
    foldAsksWhileWorking: false, openPanelOnAsks: false, retentionDays: S.clampDays(C.DEFAULTS.retention_days), coldDays: 7, maxDepth: 2, editor: "open", spaces: [] }, "the defaults' values");
  A.equal(rows0[0].label, "Text scale"); A.equal(row0("handoff").label, "Who owns the closing list"); A.equal(row0("editor").label, "Open files with"); A.equal(row0("editor").path, "links.editor");
  A.equal(row0("spaces").path, "spaces.disabled");
  // Asks below the threshold (extract.belowThreshold, 2026-12-07): directly under Threshold, two values, a line
  // in words for each; config.js belowThresholdOf is the one reading (only exactly "drop" is drop).
  A.equal(rows0.findIndex((r) => r.key === "belowThreshold"), rows0.findIndex((r) => r.key === "threshold") + 1, "directly under Threshold");
  A.equal(row0("belowThreshold").label, "Asks below the threshold"); A.equal(row0("belowThreshold").path, "extract.belowThreshold");
  A.deepEqual(C.BELOW_THRESHOLD_MODES, ["fold", "drop"]); A.deepEqual(W.BELOW_THRESHOLD_WORDS, { fold: "Kept, folded", drop: "Not recorded" }, "the two values as the row names them");
  A.equal(row0("belowThreshold").words, "An ask below the threshold is kept and shown folded.", "fold: its line");
  A.equal(S.settingRows({ extract: { belowThreshold: "drop" } }, []).find((r) => r.key === "belowThreshold").words,
    "An ask below the threshold is not kept: the agent is told and says it in a line of prose. What is already recorded stays.", "drop: its line");
  A.equal(W.SETTING_WORDS.belowThreshold[1], W.BELOW_THRESHOLD_LINES.fold, "words.js SETTING_WORDS carries the fold line (the default)");
  A.equal(C.belowThresholdOf({ extract: { belowThreshold: "drop" } }), "drop"); A.equal(C.belowThresholdOf({ extract: { belowThreshold: "fold" } }), "fold");
  A.equal(C.belowThresholdOf({ extract: { threshold: "needed" } }), "fold", "a missing key: fold"); A.equal(C.belowThresholdOf({}), "fold"); A.equal(C.belowThresholdOf(null), "fold"); A.equal(C.belowThresholdOf(undefined), "fold");
  A.equal(C.belowThresholdOf({ extract: null }), "fold"); A.equal(C.belowThresholdOf({ extract: "drop" }), "fold", "extract that is not an object");
  for (const bad of ["DROP", " drop", "drop ", "Drop", "dropped", "keep", "", "none", true, 1, null, {}, ["drop"]]) A.equal(C.belowThresholdOf({ extract: { belowThreshold: bad } }), "fold", `${JSON.stringify(bad)}: fold`);
  A.equal(C.belowThresholdOf(C.DEFAULTS), "fold", "the defaults: fold");
  // Who checks a reply for undeclared asks (extract.mode, 2026-12-10, Asks.md 19.6): directly under Asks below the
  // threshold, three values (the extract.mode each chip writes), a line for each; config.js turnEndOf is the one
  // reading (exactly "agent" is the agent, exactly "block-only" nobody, anything else the small model).
  A.equal(rows0.findIndex((r) => r.key === "turnEnd"), rows0.findIndex((r) => r.key === "belowThreshold") + 1, "directly under Asks below the threshold");
  A.equal(row0("turnEnd").label, "Who checks a reply for undeclared asks"); A.equal(row0("turnEnd").path, "extract.mode");
  A.deepEqual(C.EXTRACT_MODES, ["block-first", "agent", "block-only"], "the three values, in the row's order");
  A.deepEqual(W.TURN_END_WORDS, { "block-first": "A small model", agent: "The agent", "block-only": "Nobody" }, "the three values as the row names them");
  A.deepEqual(W.TURN_END_LINES, {
    "block-first": "When a reply declares nothing, a small model reads it and keeps what it finds as unconfirmed, using your API key from the macOS Keychain (service ledgr, account anthropic).",
    agent: "When a reply declares nothing but reads like a request to you, the agent is sent back once to declare it or say it is none. No other model is called.",
    "block-only": "Only what the agent declares is recorded." }, "each value's line, as Asks.md 19.6 words it (a small model's for the default provider, anthropic)");
  A.equal(W.SETTING_WORDS.turnEnd[1], W.TURN_END_LINES["block-first"], "words.js SETTING_WORDS carries the small model's line (the default)");
  for (const m of C.EXTRACT_MODES) {
    const rw = S.settingRows({ extract: { mode: m } }, []), r = rw.find((x) => x.key === "turnEnd");
    A.equal(r.value, m, `${m}: the row shows it`); A.equal(r.words, W.TURN_END_LINES[m], `${m}: its line`);
    A.equal(rw.some((x) => x.key === "handbackText"), m === "agent", `${m}: What the agent is told ${m === "agent" ? "is" : "is not"} a row`);
    A.equal(r.command, m === "block-first" ? "security add-generic-password -s ledgr -a anthropic -w" : null, `${m}: ${m === "block-first" ? "the command that stores the key" : "no command (no model reads a reply)"}`);
  }
  A.ok(rows0.filter((r) => r.key !== "turnEnd").every((r) => !("command" in r)), "only Who checks a reply carries a command");
  // A small model's key (2026-12-10): where it is read from, by extract.provider as the hooks read it
  // (bin/providers/__init__.py: KEY_REQUIRED, `ex.get("provider") or "anthropic"`), and the command that stores it.
  { const prov = fs.readFileSync(path.join(MOD, "bin/providers/__init__.py"), "utf8");
    A.match(prov, /^MODULES = \{"anthropic": anthropic, "openai-compatible": openai_compatible, "cli": cli\}$/m, "the providers the hooks have: anthropic, openai-compatible, cli");
    A.match(prov, /^KEY_REQUIRED = \{"anthropic": True, "openai-compatible": False, "cli": False\}$/m, "anthropic alone requires a key");
    A.match(prov, /name = ex\.get\("provider"\) or "anthropic"/, "a missing or empty provider is anthropic");
    A.match(prov, /if name != "cli":\n\s+key, why = C\.read_key\(name\)/, "every provider but cli reads its key (account: its name)");
    A.match(fs.readFileSync(path.join(MOD, "bin/lib/ledgr_core.py"), "utf8"), /\[SECURITY, "find-generic-password", "-s", KEYCHAIN_SERVICE, "-a", account, "-w"\]/, "read from the Keychain, service and account");
    A.match(fs.readFileSync(path.join(MOD, "bin/lib/ledgr_core.py"), "utf8"), /^KEYCHAIN_SERVICE = os\.environ\.get\("LEDGR_KEYCHAIN_SERVICE"\) or "ledgr"$/m, "service ledgr");
    A.deepEqual(Object.keys(S.PROVIDER_KEYS), ["anthropic", "openai-compatible", "cli"], "settings.js knows the same three");
    A.deepEqual(Object.keys(W.TURN_END_MODEL_LINES), Object.keys(S.PROVIDER_KEYS), "a small model's line for each"); }
  A.equal(W.keyCommandWords("anthropic"), "security add-generic-password -s ledgr -a anthropic -w", "the command README.md and the doctor give");
  { const readme = path.join(MOD, "../../README.md");   // the repository's (a live install has none there)
    A.ok(!fs.existsSync(readme) || fs.readFileSync(readme, "utf8").includes(W.keyCommandWords("anthropic")), "README.md gives the same command"); }
  A.match(W.KEY_COMMAND_TIP, /\.\/install\.sh --check/, "its tooltip names the doctor as the way to see whether a key is stored");
  A.ok(!/\b(is|are) (stored|there|missing)\b/i.test(W.KEY_COMMAND_TIP.replace("whether one is stored", "")), "the tooltip claims nothing about the Keychain");
  { const line = (p) => S.settingRows({ extract: { provider: p } }, []).find((r) => r.key === "turnEnd");
    const ANT = W.TURN_END_MODEL_LINES.anthropic;
    A.deepEqual(S.providerKeyOf({ extract: { provider: "anthropic" } }), { name: "anthropic", key: "required", command: "security add-generic-password -s ledgr -a anthropic -w" });
    A.deepEqual(S.providerKeyOf({ extract: { provider: "openai-compatible" } }), { name: "openai-compatible", key: "optional", command: "security add-generic-password -s ledgr -a openai-compatible -w" });
    A.deepEqual(S.providerKeyOf({ extract: { provider: "cli" } }), { name: "cli", key: "none", command: null });
    A.deepEqual(S.providerKeyOf(C.DEFAULTS), S.providerKeyOf({ extract: { provider: "anthropic" } }), "the defaults: anthropic");
    for (const empty of [undefined, null, "", false, 0, [], {}]) A.equal(S.providerKeyOf({ extract: { provider: empty } }).name, "anthropic", `${JSON.stringify(empty)}: anthropic, as Python's \`or\` reads it`);
    for (const odd of [undefined, null, {}, { extract: null }, { extract: "x" }]) A.equal(S.providerKeyOf(odd).name, "anthropic", `providerKeyOf(${JSON.stringify(odd)}): anthropic`);
    for (const bad of ["Anthropic", " anthropic", "openai", "none", "constructor", "toString", "__proto__", 7, true, ["cli"], { name: "cli" }]) {
      const k = S.providerKeyOf({ extract: { provider: bad } });
      A.equal(k.key, "unknown", `${JSON.stringify(bad)}: no provider of ledgr's`); A.equal(k.command, null, `${JSON.stringify(bad)}: no command`);
      A.equal(line(bad).words, W.turnEndModelLine(k.name), `${JSON.stringify(bad)}: the line says so`); A.equal(line(bad).command, null);
    }
    A.equal(line("anthropic").words, ANT); A.equal(line(undefined).words, ANT, "no provider: anthropic's line");
    A.ok(ANT.includes("macOS Keychain (service ledgr, account anthropic)") && /API key/.test(ANT), "anthropic: where the key is read from");
    A.equal(line("openai-compatible").words, W.TURN_END_MODEL_LINES["openai-compatible"]);
    A.ok(line("openai-compatible").words.includes("macOS Keychain (service ledgr, account openai-compatible) if the server needs one") && line("openai-compatible").words.includes("extract.base_url"), "openai-compatible: a key only if the server needs one, read from its own account");
    A.equal(line("openai-compatible").command, "security add-generic-password -s ledgr -a openai-compatible -w", "...and the command for its account");
    A.equal(line("cli").words, W.TURN_END_MODEL_LINES.cli); A.ok(/no API key is needed/.test(line("cli").words) && /claude command/.test(line("cli").words), "cli: the claude command, no key");
    A.equal(line("cli").command, null, "cli: no command");
    A.equal(W.turnEndModelLine("ollama"), "When a reply declares nothing, it goes to extract.provider “ollama”, which ledgr does not have (anthropic, openai-compatible or cli): nothing reads it, and the list shows an error for that turn.");
    A.equal(W.turnEndModelLine("x".repeat(90)).match(/“(x+)”/)[1].length, 40, "an unknown value cut at 40 characters");
    for (const m of ["agent", "block-only"]) for (const p of ["anthropic", "openai-compatible", "cli", "ollama"]) {
      const r = S.settingRows({ extract: { mode: m, provider: p } }, []).find((x) => x.key === "turnEnd");
      A.equal(r.words, W.TURN_END_LINES[m], `${m} with ${p}: its own line, no provider named`); A.equal(r.command, null, `${m} with ${p}: no command`);
    }
    for (const line1 of Object.values(W.TURN_END_MODEL_LINES)) A.equal(line1.split(/[.;:] (?=[A-Z])/).length, 1, `one sentence: ${line1.slice(0, 50)}`); }
  A.equal(S.settingRows({ extract: { mode: "always-model" } }, []).find((r) => r.key === "turnEnd").value, "block-first", "always-model shows as the small model, as the hooks read it");
  A.deepEqual([C.turnEndOf({ extract: { mode: "agent" } }), C.turnEndOf({ extract: { mode: "block-only" } }), C.turnEndOf({ extract: { mode: "block-first" } }), C.turnEndOf({ extract: { mode: "always-model" } })],
    ["agent", "none", "model", "model"], "turnEndOf: agent, none, model, and always-model is the model");
  for (const odd of [undefined, null, {}, { extract: null }, { extract: "agent" }, { extract: {} }, { extract: { mode: null } }, C.DEFAULTS])
    A.equal(C.turnEndOf(odd), "model", `turnEndOf(${JSON.stringify(odd)?.slice(0, 40)}): the model`);
  for (const bad of ["AGENT", " agent", "agent ", "Agent", "agents", "Block-Only", "block-only ", "none", "", true, 1, ["agent"], { mode: "agent" }])
    A.equal(C.turnEndOf({ extract: { mode: bad } }), "model", `${JSON.stringify(bad)}: the model`);
  A.deepEqual(Object.values(S.TURN_END_VALUE).sort(), [...C.EXTRACT_MODES].sort(), "each reading shows as one of the row's values");
  // What the agent is told (extract.handbackText): directly under Who checks a reply, only while it shows the agent;
  // its value the person's own words (trimmed, cut at 1,200), "" for none or for ledgr's own.
  { const ra = S.settingRows({ extract: { mode: "agent" } }, []), hb = ra.find((r) => r.key === "handbackText");
    A.equal(ra.findIndex((r) => r.key === "handbackText"), ra.findIndex((r) => r.key === "turnEnd") + 1, "directly under Who checks a reply");
    A.equal(hb.label, "What the agent is told"); A.equal(hb.path, "extract.handbackText"); A.equal(hb.value, "", "no words of the person's own");
    A.equal(hb.words, "{sentence} stands for the sentence that read like a request.", "its line, as Asks.md 19.6 words it");
    A.equal(W.SETTING_WORDS.handbackText[1], W.HANDBACK_LINE); }
  A.equal(C.LIMITS.handback, 1200, "at most 1,200 characters (ledgr_config.py HANDBACK_MAX)");
  // ledgr's words: words.js HANDBACK_TEXT is bin/lib/asks-handback.txt without its last line break.
  { const file = fs.readFileSync(path.join(MOD, "bin/lib/asks-handback.txt"), "utf8");
    A.equal(W.HANDBACK_TEXT, file.replace(/\r?\n$/, ""), "words.js HANDBACK_TEXT is bin/lib/asks-handback.txt");
    A.ok(file.endsWith("\n") && !file.endsWith("\n\n"), "the file ends with one line break");
    A.equal(W.HANDBACK_TEXT, W.HANDBACK_TEXT.trim(), "ledgr's words have no space at either end (the field compares them trimmed)");
    A.ok(W.HANDBACK_TEXT.includes("{sentence}") && W.HANDBACK_TEXT.length < C.LIMITS.handback, "they name {sentence} and fit the limit"); }
  { const own = (v) => S.handbackOwnOf({ extract: { handbackText: v } });
    A.equal(own("  Tell me what you need: {sentence}  \n"), "Tell me what you need: {sentence}", "trimmed");
    A.equal(own(W.HANDBACK_TEXT), "", "ledgr's own words: none of the person's"); A.equal(own(`  ${W.HANDBACK_TEXT}\n`), "", "...trimmed too");
    for (const none of ["", "   \n ", null, 7, true, [], {}, undefined]) A.equal(own(none), "", `${JSON.stringify(none)}: none`);
    A.equal(S.handbackOwnOf({}), ""); A.equal(S.handbackOwnOf(null), ""); A.equal(S.handbackOwnOf({ extract: "x" }), "");
    A.equal(own("f".repeat(1500)).length, 1200, "cut at 1,200");
    A.equal(own(`${"f".repeat(1199)}\u{1F35E}`), "f".repeat(1199), "never inside a surrogate pair");
    A.equal(S.cutAt("starter", 3), "sta"); A.equal(S.cutAt("ab", 5), "ab"); A.equal(S.cutAt(null, 3), ""); }
  // Idle sessions move out of store.json (retention.coldDays, retention Phase 2): 0 "never" to 60 here, the
  // reading the writer uses (config.js coldDaysOf), its line in words.
  A.equal(row0("coldDays").label, "Idle sessions move out of store.json"); A.equal(row0("coldDays").path, "retention.coldDays");
  A.ok(/ledgr-data\/cold\//.test(row0("coldDays").words) && /Set to never, every one comes back/.test(row0("coldDays").words), "its line: where they go, and that never brings every one back");
  A.equal(C.DEFAULTS.retention.coldDays, 7, "the default: 7 days"); A.equal(C.DEFAULTS.retention.turns, 12, "beside retention.turns");
  A.deepEqual(S.COLD_RANGE, { min: 0, max: 60 }, "the row's range (config.js reads up to 365)");
  A.equal(S.coldDaysOf, C.coldDaysOf, "one reading of retention.coldDays (config.js)");
  A.equal(S.coldDaysOf({ retention: { coldDays: 0 } }), 0, "0 is kept: never"); A.equal(S.coldDaysOf({ retention: { coldDays: "14" } }), 14, "a numeric string");
  A.equal(S.coldDaysOf({ retention: { coldDays: 100 } }), 100, "a hand-written 100 shows as it is (stepped back into 0..60 here)");
  for (const bad of [-1, 400, "x", null, true, {}]) A.equal(S.coldDaysOf({ retention: { coldDays: bad } }), 7, `${JSON.stringify(bad)}: the default`);
  A.equal(S.coldDaysOf({}), 7, "missing: the default");
  A.equal(S.clampColdDays(-3), 0); A.equal(S.clampColdDays(61), 60); A.equal(S.clampColdDays(6.6), 7); A.equal(S.clampColdDays("x"), 0);
  A.equal(S.clampColdDays(0.4), 1, "a part of a day is a day (as config.js coldDaysOf reads it), only 0 is never"); A.equal(S.coldDaysOf({ retention: { coldDays: 0.4 } }), 1);
  // Closed items stay in the list (retention_days, 2026-11-19): 1 to 30 days, its one line in words.
  A.equal(row0("retentionDays").label, "Closed items stay in the list"); A.equal(row0("retentionDays").path, "retention_days");
  A.ok(row0("retentionDays").words.startsWith("After that they move under Closed, archived, where they can still be read and reopened"), "its line: where they go and that they can be read and reopened");
  A.deepEqual(S.RETENTION, { min: 1, max: 30 });
  A.equal(S.retentionDaysOf({ retention_days: 5 }), 5); A.equal(S.retentionDaysOf({ retention_days: "7" }), 7, "a numeric string");
  A.equal(S.retentionDaysOf({ retention_days: 45 }), 30, "a hand-written 45 reads as 30, as the store and the writer read it (config.js retentionDays)");
  A.equal(S.retentionDaysOf, C.retentionDaysOf, "one reading of retention_days (config.js)");
  A.equal(S.retentionDaysOf({ retention_days: 2.6 }), 3, "rounded");
  for (const low of [0, -3, 0.4, 0.5]) A.equal(S.retentionDaysOf({ retention_days: low }), 1, `${low}: one day, never "archive at once"`);
  for (const bad of ["x", null, undefined, {}, true, false, ""]) A.equal(S.retentionDaysOf({ retention_days: bad }), S.clampDays(C.DEFAULTS.retention_days), `${JSON.stringify(bad)}: the default`);
  A.equal(S.clampDays(0), 1); A.equal(S.clampDays(31), 30); A.equal(S.clampDays(12.4), 12); A.equal(S.clampDays("x"), 1);
  const cfgX = { ...C.DEFAULTS, instruct_block: false, extract: { threshold: "BLOCKING", belowThreshold: "drop", mode: "agent", handbackText: "  Did you mean to ask: {sentence}?\n" }, ui: { textScale: 7, pasteIntoPrompt: false, animations: false, foldAsksWhileWorking: true },
    surface: { openPanelOnAsks: true }, branch: { maxDepth: 6 }, links: { editor: "  ZED " }, retention_days: 9, retention: { turns: 12, coldDays: "0" } };
  A.deepEqual(Object.fromEntries(S.settingRows(cfgX, []).filter((r) => r.key !== "spaces").map((r) => [r.key, r.value])), { textScale: 1.6, threshold: "blocking", belowThreshold: "drop",
    turnEnd: "agent", handbackText: "Did you mean to ask: {sentence}?", handoff: "prose",
    pasteIntoPrompt: false, animations: false, foldAsksWhileWorking: true, openPanelOnAsks: true, retentionDays: 9, coldDays: 0, maxDepth: 6, editor: "zed" }, "values read as the mod and the hooks read them (instruct_block false is prose)");
  A.equal(S.settingRows({ links: { editor: "subl {path}:{line}" } }, []).find((r) => r.key === "editor").value, "subl {path}:{line}", "a command of your own, as written");
  A.equal(S.settingRows({ links: { editor: 7 } }, []).find((r) => r.key === "editor").value, "open", "anything else is the default");
  A.equal(W.THRESHOLD_WORDS.needed, "blocking + needed", "the threshold's words");
  A.match(fs.readFileSync(path.join(MOD, "panel.js"), "utf8"), /const TH_WORDS = THRESHOLD_WORDS;/, "the lane head's menu uses the same words");

  // The off spaces: Herdr's in its order, by name; then an off id Herdr no longer has.
  const SA = "sp" + "a".repeat(32), SB = "sp" + "b".repeat(32), SZ = "sp" + "f".repeat(32);
  const live = [{ id: SA, index: 1, name: "billing" }, { id: SB, index: 0, name: "shop-api" }, { id: "", name: "x" }, null];
  A.deepEqual(S.spaceRows({ spaces: { disabled: [SA, SZ, SA, 7] } }, live), [
    { id: SB, name: "shop-api", off: false, stale: false }, { id: SA, name: "billing", off: true, stale: false }, { id: SZ, name: SZ, off: true, stale: true }],
  "each space Herdr has by name, then the stale id");
  A.deepEqual(S.spaceRows({}, []), [], "no spaces, none off"); A.deepEqual(S.spaceRows({ spaces: { disabled: [SZ] } }, null), [{ id: SZ, name: SZ, off: true, stale: true }]);

  // Each row's change to config.json.
  const ed = (k, v, d = {}) => { const e = S.editFor(k, v); if (!e) return null; e(d); return d; };
  A.deepEqual(ed("textScale", 1.2), { ui: { textScale: 1.2 } }); A.deepEqual(ed("textScale", 9), { ui: { textScale: 1.6 } }, "written clamped"); A.equal(S.editFor("textScale", "x"), null);
  A.deepEqual(ed("textScale", 1.1, { ui: { panel: { column: "c" }, animations: false }, btw: { autoSend: false } }), { ui: { panel: { column: "c" }, animations: false, textScale: 1.1 }, btw: { autoSend: false } }, "other keys kept");
  A.deepEqual(ed("threshold", "blocking", { extract: { model: "m" } }), { extract: { model: "m", threshold: "blocking" } }); A.equal(S.editFor("threshold", "loud"), null);
  // Asks below the threshold: "fold" or "drop" inside `extract`, every other key of `extract` kept, nothing outside it touched.
  A.deepEqual(ed("belowThreshold", "drop", { extract: { model: "m", threshold: "blocking" }, ui: { textScale: 1.1 } }), { extract: { model: "m", threshold: "blocking", belowThreshold: "drop" }, ui: { textScale: 1.1 } }, "written inside extract, the rest kept");
  A.deepEqual(ed("belowThreshold", "fold", { extract: { threshold: "blocking", belowThreshold: "drop" } }), { extract: { threshold: "blocking", belowThreshold: "fold" } }, "back to fold");
  A.deepEqual(ed("belowThreshold", "drop"), { extract: { belowThreshold: "drop" } }, "no extract yet: made");
  A.deepEqual(ed("belowThreshold", "drop", { extract: "x" }), { extract: { belowThreshold: "drop" } }, "an extract that is not an object is replaced by one");
  for (const bad of ["DROP", "Fold", "off", "", null, true, 0, {}, ["drop"], undefined]) A.equal(S.editFor("belowThreshold", bad), null, `refused: ${JSON.stringify(bad)}`);
  A.match(S.savedLine("belowThreshold", "drop"), /^Asks below the threshold: Not recorded \(extract\.belowThreshold in ledgr-data\/config\.json\)\.$/);
  A.match(S.savedLine("belowThreshold", "fold"), /^Asks below the threshold: Kept, folded \(extract\.belowThreshold in ledgr-data\/config\.json\)\.$/);
  // Who checks a reply: extract.mode inside `extract`, every other key of `extract` kept, nothing outside it touched.
  A.deepEqual(ed("turnEnd", "agent", { extract: { model: "m", threshold: "blocking", belowThreshold: "drop" }, ui: { textScale: 1.1 } }),
    { extract: { model: "m", threshold: "blocking", belowThreshold: "drop", mode: "agent" }, ui: { textScale: 1.1 } }, "extract.mode written inside extract, the rest kept");
  A.deepEqual(ed("turnEnd", "block-only", { extract: { mode: "agent", handbackText: "x" } }), { extract: { mode: "block-only", handbackText: "x" } }, "the person's words kept when the mode changes");
  A.deepEqual(ed("turnEnd", "block-first"), { extract: { mode: "block-first" } }, "no extract yet: made");
  A.deepEqual(ed("turnEnd", "agent", { extract: 7 }), { extract: { mode: "agent" } }, "an extract that is not an object is replaced by one");
  for (const bad of ["always-model", "AGENT", "model", "none", "", null, true, 0, {}, ["agent"], undefined]) A.equal(S.editFor("turnEnd", bad), null, `refused: ${JSON.stringify(bad)}`);
  A.match(S.savedLine("turnEnd", "agent"), /^Who checks a reply for undeclared asks: The agent \(extract\.mode in ledgr-data\/config\.json\)\.$/);
  A.match(S.savedLine("turnEnd", "block-first"), /: A small model \(extract\.mode /); A.match(S.savedLine("turnEnd", "block-only"), /: Nobody \(extract\.mode /);
  // What the agent is told: the person's own words written inside `extract` (trimmed, cut at 1,200); ledgr's words,
  // nothing or null take the key out and touch nothing else (an extract that is not an object stays as it is).
  A.deepEqual(ed("handbackText", " Tell me plainly: {sentence}\n", { extract: { mode: "agent", model: "m" }, ui: { textScale: 1 } }),
    { extract: { mode: "agent", model: "m", handbackText: "Tell me plainly: {sentence}" }, ui: { textScale: 1 } }, "the person's words, trimmed, inside extract");
  A.deepEqual(ed("handbackText", "f".repeat(1300)), { extract: { handbackText: "f".repeat(1200) } }, "cut at 1,200");
  for (const none of [W.HANDBACK_TEXT, `${W.HANDBACK_TEXT}\n`, "", "  \n", null])
    A.deepEqual(ed("handbackText", none, { extract: { mode: "agent", handbackText: "old words" }, v: 1 }), { extract: { mode: "agent" }, v: 1 }, `${JSON.stringify(none)?.slice(0, 20)}: the key taken out, the rest kept`);
  A.deepEqual(ed("handbackText", "", {}), {}, "no extract: nothing made"); A.deepEqual(ed("handbackText", "", { extract: "x" }), { extract: "x" }, "an extract that is not an object: left as it is");
  for (const bad of [7, true, {}, ["x"], undefined]) A.equal(S.editFor("handbackText", bad), null, `refused: ${JSON.stringify(bad)}`);
  A.equal(S.savedLine("handbackText", "Tell me plainly: {sentence}"), "What the agent is told: your own words (extract.handbackText in ledgr-data/config.json).");
  for (const none of [W.HANDBACK_TEXT, "", null]) A.equal(S.savedLine("handbackText", none), "What the agent is told: ledgr's words (extract.handbackText taken out of ledgr-data/config.json).");
  A.deepEqual(ed("handoff", "prose"), { asks: { handoff: "prose" }, instruct_block: false }, "prose turns the instruction off, as the installer writes it");
  A.deepEqual(ed("handoff", "both", { instruct_block: false }), { asks: { handoff: "both" }, instruct_block: true }, "ledgr and both turn it on");
  A.equal(S.editFor("handoff", "loud"), null);
  A.deepEqual(ed("pasteIntoPrompt", false), { ui: { pasteIntoPrompt: false } }); A.deepEqual(ed("animations", true), { ui: { animations: true } });
  A.deepEqual(ed("foldAsksWhileWorking", true), { ui: { foldAsksWhileWorking: true } }); A.deepEqual(ed("openPanelOnAsks", true), { surface: { openPanelOnAsks: true } });
  A.equal(S.editFor("animations", "yes"), null, "a switch takes a boolean only");
  A.deepEqual(ed("maxDepth", 3), { branch: { maxDepth: 3 } }); A.deepEqual(ed("maxDepth", 9), { branch: { maxDepth: 4 } }, "0 to 4 here"); A.deepEqual(ed("maxDepth", -2), { branch: { maxDepth: 0 } });
  A.deepEqual(ed("retentionDays", 5, { ui: { animations: false } }), { ui: { animations: false }, retention_days: 5 }, "retention_days written at the top level, other keys kept");
  A.deepEqual(ed("retentionDays", 0), { retention_days: 1 }, "at least a day"); A.deepEqual(ed("retentionDays", 99), { retention_days: 30 }, "at most 30");
  A.deepEqual(ed("retentionDays", "12"), { retention_days: 12 }); A.deepEqual(ed("retentionDays", 6.6), { retention_days: 7 });
  for (const bad of ["x", "", null, true, {}]) A.equal(S.editFor("retentionDays", bad), null, `refused: ${JSON.stringify(bad)}`);
  A.match(S.savedLine("retentionDays", 5), /^Closed items stay in the list: 5 days \(retention_days in ledgr-data\/config\.json\)\.$/);
  A.match(S.savedLine("retentionDays", 1), /: 1 day \(/); A.match(S.savedLine("retentionDays", 40), /: 30 days \(/);
  // retention.coldDays: inside `retention`, retention.turns and the rest kept; clamped to 0..60; a word refused.
  A.deepEqual(ed("coldDays", 14, { retention: { turns: 12 }, retention_days: 3 }), { retention: { turns: 12, coldDays: 14 }, retention_days: 3 }, "written beside retention.turns, the rest kept");
  A.deepEqual(ed("coldDays", 0), { retention: { coldDays: 0 } }, "0: never"); A.deepEqual(ed("coldDays", 99), { retention: { coldDays: 60 } }, "at most 60 here");
  A.deepEqual(ed("coldDays", -4), { retention: { coldDays: 0 } }); A.deepEqual(ed("coldDays", "9"), { retention: { coldDays: 9 } }); A.deepEqual(ed("coldDays", 2.4), { retention: { coldDays: 2 } });
  A.deepEqual(ed("coldDays", 5, { retention: 7 }), { retention: { coldDays: 5 } }, "a retention that is not an object is replaced by one");
  for (const bad of ["x", "", null, true, {}]) A.equal(S.editFor("coldDays", bad), null, `refused: ${JSON.stringify(bad)}`);
  A.match(S.savedLine("coldDays", 7), /^Idle sessions move out of store\.json: after 7 days \(retention\.coldDays in ledgr-data\/config\.json\)\.$/);
  A.match(S.savedLine("coldDays", 0), /: never \(the writer brings every older session back\) \(retention\.coldDays/); A.match(S.savedLine("coldDays", 1), /: after 1 day \(/);
  A.equal(W.coldDaysWords(0), "never"); A.equal(W.coldDaysWords(1), "1 day"); A.equal(W.coldDaysWords(7), "7 days");
  A.deepEqual(ed("spaces", { id: SA, off: true }, { spaces: { disabled: [SB] } }), { spaces: { disabled: [SB, SA] } });
  A.deepEqual(ed("spaces", { id: SB, off: false }, { spaces: { disabled: [SB, SA] } }), { spaces: { disabled: [SA] } });
  A.deepEqual(ed("spaces", { id: SZ, drop: true }, { spaces: { disabled: [SZ, SA] } }), { spaces: { disabled: [SA] } }, "Drop takes a stale id out");
  A.equal(S.editFor("spaces", {}), null); A.equal(S.editFor("nope", 1), null);
  // Open files with (links.editor): a preset, a command of your own, the default for an empty one; a shell, a
  // terminal, the file as the program, a line break or 301 characters refused.
  A.deepEqual(ed("editor", "zed", { links: { editor: "open" }, ui: { textScale: 1 } }), { links: { editor: "zed" }, ui: { textScale: 1 } });
  A.deepEqual(ed("editor", "CODE"), { links: { editor: "code" } }, "a preset in any case");
  A.deepEqual(ed("editor", "  subl {path}:{line}:{col} "), { links: { editor: "subl {path}:{line}:{col}" } }, "your own, trimmed");
  A.deepEqual(ed("editor", ""), { links: { editor: "open" } }, "empty: back to open");
  A.deepEqual(ed("editor", ["idea", "--line", "{line}", "{path}"]), { links: { editor: ["idea", "--line", "{line}", "{path}"] } }, "an argv array");
  for (const bad of ["bash -c {path}", "/bin/zsh {path}", "open -a Terminal {path}", "{path}", "osa" + "script {path}", "subl\n{path}", "x".repeat(301), 7, null])
    A.equal(S.editFor("editor", bad), null, `refused: ${String(bad).slice(0, 30)}`);
  A.match(S.savedLine("editor", "zed"), /^Open files with: zed \(links\.editor in ledgr-data\/config\.json\)\.$/);
  A.match(S.savedLine("editor", "subl {path}"), /^Open files with: subl \{path\} /);
  A.deepEqual(S.applyEdit({ ui: { textScale: 1 } }, S.editFor("textScale", 1.4)), { ui: { textScale: 1.4 } }, "applyEdit: on a copy");
  A.match(S.savedLine("textScale", 1.2), /^Text scale: 120 % \(ui\.textScale in ledgr-data\/config\.json\)\.$/);
  A.match(S.savedLine("handoff", "prose"), /next prompt/, "the closing list says when running sessions follow");
  A.match(S.savedLine("spaces", { id: SA, off: true }, "billing"), /ledgr is off in billing/); A.match(S.savedLine("spaces", { id: SZ, drop: true }), /^Dropped /);

  // ── settingsProps, settingsSpec ────────────────────────────────────────
  A.deepEqual(D.SETTINGS, { width: 0.5, height: 0.7 });
  A.deepEqual(D.settingsSpec({ opener: "p1", demo: true }), { mod: "ledgr", kind: "dialog", width: 0.5, height: 0.7, props: { view: "settings", opener: "p1", demo: true } });
  A.deepEqual(D.settingsSpec().props, { view: "settings", opener: null, demo: false });
  A.deepEqual(D.settingsProps({ view: "settings", opener: "p1", overlay: "ov-1" }), { ok: true, opener: "p1", demo: false, overlay: "ov-1" });
  A.equal(D.settingsProps({ view: "detail" }).ok, false); A.equal(D.settingsProps(null).ok, false);
  A.equal(D.settingsProps({ view: "settings", demo: "true" }).demo, false, "demo only when true");
  const main = fs.readFileSync(path.join(MOD, "main.js"), "utf8");
  const ctl = main.split("\n").find((l) => l.includes("this.ctl =")) ?? "";
  A.ok(ctl.includes('p.view === "settings"') && ctl.indexOf('p.view === "settings"') < ctl.indexOf("isCapture(p)"), "main.js: the settings view is tested before isCapture");
  A.ok(/import \{ Settings \} from "\.\/settings\.js";/.test(main), "main.js imports Settings");
  A.ok(/\bsettings \(the panel's gear/.test(main) && /settings:scale:/.test(main), "main.js lists ledgr.settings and the dialog's commands");

  // ── the one writer: editConfig ─────────────────────────────────────────
  reset();
  { const got = await R.editConfig((d) => { d.ui.textScale = 1.3; });
    A.equal(got.ui.textScale, 1.3, "a missing file: the defaults with the change, merged back");
    const f = cfgFile(); A.equal(f.ui.textScale, 1.3); A.equal(f.extract.threshold, "needed", "the defaults written whole"); A.ok(H().files[CFG_PATH].endsWith("}\n"), "ends with a newline"); }
  reset({ files: { [CFG_PATH]: JSON.stringify({ v: 1, btw: { autoSend: false }, ui: { animations: false } }) } });
  { const got = await R.editConfig((d) => { d.extract = { threshold: "blocking" }; });
    A.deepEqual(cfgFile(), { v: 1, btw: { autoSend: false }, ui: { animations: false }, extract: { threshold: "blocking" } }, "keys it does not know are kept; nothing else added");
    A.equal(H().files[CFG_PATH].split("\n")[1], '  "v": 1,', "two-space indent"); A.equal(got.ui.animations, false); A.equal(got.ui.pasteIntoPrompt, true, "merged over the defaults"); }
  reset({ files: { [CFG_PATH]: '{"v":1}' } });
  H().beforeWrite = (p) => { if (p === CFG_PATH) { H().files[p] = '{"v":1,"other":"writer"}'; H().beforeWrite = null; } };
  { let err = null; try { await R.editConfig((d) => { d.ui = { textScale: 1.2 }; }); } catch (e) { err = e; }
    A.ok(err?.stale === true, "a file changed between the read and the write: refused as stale"); A.equal(err.message, R.CONFIG_STALE);
    A.equal(H().files[CFG_PATH], '{"v":1,"other":"writer"}', "nothing written over the other writer's file"); }
  reset({ files: { [CFG_PATH]: "{ not json" } });
  { let err = null; try { await R.editConfig(() => {}); } catch (e) { err = e; } A.match(String(err?.message), /not valid JSON/); A.equal(H().writes.length, 0, "nothing written"); }
  reset({ files: { [CFG_PATH]: "[1, 2]" } });
  { let err = null; try { await R.editConfig(() => {}); } catch (e) { err = e; } A.match(String(err?.message), /not a JSON object/); }
  reset({ files: { [CFG_PATH]: "{}" }, failWrites: true });
  { let err = null; try { await R.editConfig((d) => { d.v = 2; }); } catch (e) { err = e; } A.equal(err?.message, "disk full", "another failure is said as it is"); A.equal(err.stale, undefined); }

  // ── the dialog ─────────────────────────────────────────────────────────
  const AGENTS = { [`${APP}/AGENTS.md`]: "x" };
  const open = async (o = {}) => {
    H().props = { view: "settings", overlay: o.overlay ?? "ov-1", opener: "panel-1", demo: o.demo ?? false };
    const cx = mkcx(), v = new S.Settings({}, cx);
    await drain(cx);
    return { v, cx };
  };
  reset({ files: { ...AGENTS, [CFG_PATH]: JSON.stringify({ v: 1, ui: { textScale: 1.1 }, extract: { threshold: "blocking" }, spaces: { disabled: [SA, SZ] } }) },
    spaces: [{ id: SB, index: 0, name: "shop-api" }, { id: SA, index: 1, name: "billing" }], focus: { space: SB } });
  { const { v, cx } = await open();
    A.equal(v.inApp, true); A.equal(v.cfg.ui.textScale, 1.1, "config.json read");
    A.deepEqual(H().shared["ledgr.detail"]?.open, { overlay: "ov-1", opener: "panel-1", session: null, kind: "settings", id: null, at: H().shared["ledgr.detail"].open.at }, "its open record (one dialog at a time)");
    let r = draw(v, cx);
    for (const k of S.SETTING_KEYS.filter((x) => x !== "handbackText")) A.ok(UI().ids.has(`st-row-${k}`), `row ${k} drawn`);
    for (const [k, [label, words]] of Object.entries(W.SETTING_WORDS)) {
      if (k === "handbackText") { A.ok(!r.all.includes(label) && !UI().ids.has("st-row-handbackText") && !UI().ids.has("st-handback-box"), "What the agent is told: not drawn while a small model checks a reply"); continue; }
      A.ok(r.all.includes(label), `“${label}” shown`); A.ok(r.all.includes(words), `${label}: its line shown`); }
    A.ok(r.all.includes("110 %"), "the scale's value"); A.ok(r.all.includes("shop-api") && r.all.includes("billing"), "spaces by name");
    A.ok(r.all.includes(W.staleSpaceWords(SZ)), "the stale id, by id"); A.ok(UI().ids.has(`st-drop-${SZ}`), "with Drop"); A.ok(!UI().ids.has(`st-drop-${SA}`), "a live space has no Drop");
    A.ok(r.all.includes("this space"), "the focused pane's space named");
    A.ok(r.all.includes(W.settingsFootWords(`${APP}/ledgr-data/config.json`)), "the footer: the path, edit anything else there");
    A.equal(UI().ids.get("st-threshold-blocking")._size, C.scaleText(11, 1.1), "the dialog draws at the file's scale (a choice's 11 at 110 %: 12)");
    A.equal(UI().ids.get("st-belowThreshold-drop")._size, C.scaleText(11, 1.1), "Asks below the threshold: its choices at the file's scale too");
    A.ok(r.all.includes("Kept, folded") && r.all.includes("Not recorded"), "both of its values named");

    // Text scale: + twice quickly (queued, both written, no stale), then −, then the reset.
    click("st-scale-up", cx); r = draw(v, cx); click("st-scale-up", cx);
    A.equal(v.cfg.ui.textScale, 1.2, "shown at once, the second click from the first");
    await drain(cx);
    A.equal(cfgFile().ui.textScale, 1.2, "written: 120 %"); A.equal(cfgFile().extract.threshold, "blocking", "the rest of the file kept");
    A.equal(v.flash, S.savedLine("textScale", 1.2)); A.ok(!v.flash.includes("not saved"), "no collision between the two clicks");
    draw(v, cx); click("st-scale-down", cx); await drain(cx); A.equal(cfgFile().ui.textScale, 1.15);
    draw(v, cx); click("st-scale-reset", cx); await drain(cx); A.equal(cfgFile().ui.textScale, 1);
    r = draw(v, cx); A.ok(r.all.includes("100 %"));
    // The others, each through its own control.
    click("st-threshold-optional", cx); await drain(cx); A.equal(cfgFile().extract.threshold, "optional");
    // Asks below the threshold: a click writes extract.belowThreshold and nothing else in the file.
    { const before = cfgFile(), n0 = H().writes.length;
      r = draw(v, cx); A.ok(r.all.includes(W.BELOW_THRESHOLD_LINES.fold) && !r.all.includes(W.BELOW_THRESHOLD_LINES.drop), "fold: its line shown, not drop's");
      A.ok(UI().ids.has("st-ctl-belowThreshold") && UI().ids.has("st-belowThreshold-fold") && UI().ids.has("st-belowThreshold-drop"), "its control: one choice per value");
      click("st-belowThreshold-fold", cx); await drain(cx); A.equal(H().writes.length, n0, "the value already shown: nothing written");
      draw(v, cx); click("st-belowThreshold-drop", cx);
      A.equal(S.settingRows(v.cfg, []).find((x) => x.key === "belowThreshold").value, "drop", "shown at once");
      await drain(cx);
      A.deepEqual(cfgFile(), { ...before, extract: { ...before.extract, belowThreshold: "drop" } }, "only extract.belowThreshold added; every other key as it was");
      A.equal(cfgFile().extract.threshold, "optional", "Threshold untouched"); A.equal(H().writes.length, n0 + 1, "one write");
      A.equal(v.flash, S.savedLine("belowThreshold", "drop"));
      r = draw(v, cx); A.ok(r.all.includes(W.BELOW_THRESHOLD_LINES.drop) && !r.all.includes(W.BELOW_THRESHOLD_LINES.fold), "drop: its line shown instead");
      click("st-belowThreshold-fold", cx); await drain(cx);
      A.deepEqual(cfgFile(), { ...before, extract: { ...before.extract, belowThreshold: "fold" } }, "back to fold: written as fold");
      A.ok(H().writes.slice(n0).every(([p]) => p === CFG_PATH), "only config.json written"); }
    draw(v, cx); click("st-handoff-prose", cx); await drain(cx); A.equal(cfgFile().asks.handoff, "prose"); A.equal(cfgFile().instruct_block, false); A.match(v.flash, /next prompt/);
    draw(v, cx); click("st-handoff-ledgr", cx); await drain(cx); A.equal(cfgFile().instruct_block, true);
    for (const k of ["pasteIntoPrompt", "animations", "foldAsksWhileWorking", "openPanelOnAsks"]) {
      const was = S.settingRows(v.cfg, []).find((x) => x.key === k).value;
      draw(v, cx); click(`st-${k}-${was ? "off" : "on"}`, cx); await drain(cx);
      A.equal(S.settingRows(v.cfg, []).find((x) => x.key === k).value, !was, `${k} switched`);
      A.equal(k === "openPanelOnAsks" ? cfgFile().surface.openPanelOnAsks : cfgFile().ui[k], !was, `${k} written`);
    }
    // Open files with: a preset by its segment; your own by the field's Enter; a refused one is not written.
    draw(v, cx); click("st-editor-zed", cx); await drain(cx); A.equal(cfgFile().links.editor, "zed"); A.match(v.flash, /^Open files with: zed/);
    r = draw(v, cx); A.ok(UI().ids.has("st-editor-box"), "the field for your own command"); A.ok(r.all.includes(W.EDITOR_CUSTOM_HINT), "and its hint");
    v.editorInput.set_value("subl {path}:{line}"); v.editorInput._on.submit({}, cx); await drain(cx);
    A.equal(cfgFile().links.editor, "subl {path}:{line}", "Enter in the field writes it"); r = draw(v, cx); A.ok(r.all.includes("Now your own: subl {path}:{line}"), "shown as your own");
    v.editorInput.set_value("bash -c {path}"); v.editorInput._on.submit({}, cx); await drain(cx);
    A.equal(cfgFile().links.editor, "subl {path}:{line}", "a shell is not written");
    A.equal(v.flash, W.editorRefusedWords("bash -c {path}", "bash is a shell, an interpreter or a program that runs another, and ledgr runs none"), "the status line says what is refused");
    for (const [bad, why] of [["arch sh -c x", /”: arch is a shell/], ["python3.12 {path}", /”: python3\.12 is a shell/], ["open -a 'Python Launcher' {path}", /names Python Launcher, a launcher/],
      ["open -b dev.warp.Warp-Stable {path}", /names a terminal/]]) {
      v.editorInput.set_value(bad); v.editorInput._on.submit({}, cx); await drain(cx);
      A.equal(cfgFile().links.editor, "subl {path}:{line}", `not written: ${bad}`); A.match(v.flash, why, `the dialog says why: ${bad}`);
    }
    // The field follows links.editor: a preset clicked empties it; a hand edit of config.json shows there;
    // an argv array is shown quoted and saved back as the same argv (/Apps/My Ed stays one argument).
    v.editorInput.set_value("half typed");
    draw(v, cx); click("st-threshold-needed", cx); await drain(cx);
    A.equal(v.editorInput.value(), "half typed", "another row's click leaves what is typed in the field");
    draw(v, cx); click("st-threshold-optional", cx); await drain(cx); A.equal(cfgFile().extract.threshold, "optional");
    draw(v, cx); click("st-editor-zed", cx);
    A.equal(v.editorInput.value(), "", "a preset clicked: the field is emptied at once"); await drain(cx);
    H().files[CFG_PATH] = JSON.stringify({ ...cfgFile(), links: { editor: ["/Apps/My Ed", "-g", "{path}:{line}"] } });
    A.equal(await v.configChanged(cx), true, "config.json edited by hand: read again");
    A.equal(v.editorInput.value(), "'/Apps/My Ed' -g {path}:{line}", "the field shows the argv array quoted");
    r = draw(v, cx); A.ok(r.all.includes("Now your own: '/Apps/My Ed' -g {path}:{line}"), "and the hint the same");
    v.editorInput._on.submit({}, cx); await drain(cx);
    { const L = await import(`${dir}/links.js`);
      A.deepEqual(L.openerArgv(cfgFile().links.editor, { path: "/r/a.js", line: 3 }).argv, ["/Apps/My Ed", "-g", "/r/a.js:3"], "saved back: still one argument with its space"); }
    draw(v, cx); click("st-editor-open", cx); await drain(cx); A.equal(cfgFile().links.editor, "open", "back to open");
    draw(v, cx); click("st-depth-up", cx); await drain(cx); A.equal(cfgFile().branch.maxDepth, 3);
    // Closed items stay in the list: − and + write retention_days, 1 to 30.
    { const d0 = S.retentionDaysOf(v.cfg);
      r = draw(v, cx); A.ok(UI().ids.has("st-days-value") && r.all.includes(W.daysWords(d0)), "the days shown");
      click("st-days-up", cx); await drain(cx); A.equal(cfgFile().retention_days, Math.min(30, d0 + 1), "+ one day, written"); A.match(v.flash, /^Closed items stay in the list: /);
      draw(v, cx); click("st-days-down", cx); draw(v, cx); click("st-days-down", cx); await drain(cx); A.equal(cfgFile().retention_days, Math.max(1, d0 - 1), "− twice");
      v.set("retentionDays", 1, cx); await drain(cx); r = draw(v, cx); A.equal(UI().ids.get("st-days-down")._h.on_click, undefined, "at 1 day: − is off");
      A.ok(r.all.includes("1 day"), "1 day");
      v.set("retentionDays", 30, cx); await drain(cx); draw(v, cx); A.equal(UI().ids.get("st-days-up")._h.on_click, undefined, "at 30 days: + is off");
      A.equal(cfgFile().retention_days, 30); }
    // Idle sessions move out of store.json: − and + write retention.coldDays, 0 ("never") to 60; nothing else.
    { const c0 = S.coldDaysOf(v.cfg), writesBefore = H().writes.length;
      r = draw(v, cx); A.ok(UI().ids.has("st-cold-value") && r.all.includes(W.coldDaysWords(c0)), "the days shown");
      click("st-cold-up", cx); await drain(cx); A.equal(cfgFile().retention.coldDays, c0 + 1, "+ one day, written"); A.match(v.flash, /^Idle sessions move out of store\.json: after /);
      draw(v, cx); click("st-cold-down", cx); draw(v, cx); click("st-cold-down", cx); await drain(cx); A.equal(cfgFile().retention.coldDays, c0 - 1, "− twice");
      v.set("coldDays", 0, cx); await drain(cx); r = draw(v, cx); A.equal(UI().ids.get("st-cold-down")._h.on_click, undefined, "at 0: − is off");
      A.ok(texts(UI().ids.get("st-cold-value")).includes("never"), "0 reads never"); A.equal(cfgFile().retention.coldDays, 0);
      v.set("coldDays", 60, cx); await drain(cx); draw(v, cx); A.equal(UI().ids.get("st-cold-up")._h.on_click, undefined, "at 60: + is off");
      A.equal(cfgFile().retention.coldDays, 60);
      A.ok(H().writes.slice(writesBefore).every(([p]) => p === CFG_PATH), "only config.json written (no spool event: rule 12)");
      v.set("coldDays", 7, cx); await drain(cx); }
    draw(v, cx); click("st-depth-down", cx); draw(v, cx); click("st-depth-down", cx); draw(v, cx); click("st-depth-down", cx); await drain(cx); A.equal(cfgFile().branch.maxDepth, 0, "down to 0: Branch off");
    r = draw(v, cx); A.ok(r.all.includes("0 (off)"));
    click(`st-space-off-${SB}`, cx); await drain(cx); A.deepEqual(cfgFile().spaces.disabled, [SA, SZ, SB], "shop-api off"); A.match(v.flash, /ledgr is off in shop-api/);
    draw(v, cx); click(`st-space-on-${SA}`, cx); await drain(cx); A.deepEqual(cfgFile().spaces.disabled, [SZ, SB], "billing on again");
    draw(v, cx); click(`st-drop-${SZ}`, cx); await drain(cx); A.deepEqual(cfgFile().spaces.disabled, [SB], "the stale id dropped");
    // Commands.
    v.command("settings:scale:1.37", cx); await drain(cx); A.equal(cfgFile().ui.textScale, 1.35, "settings:scale:<n>, on the step");
    v.command("settings:scale:up", cx); await drain(cx); A.equal(cfgFile().ui.textScale, 1.4);
    v.command("settings:scale:bogus", cx); A.match(v.flash, /No text scale bogus/);
    v.command("threshold:needed", cx); v.command("demo", cx); A.equal(cfgFile().extract.threshold, "optional", "the panel's commands are not the dialog's");
    // A stale write: another writer changed the file between the read and the write.
    H().beforeWrite = (p) => { if (p === CFG_PATH) { H().files[p] = JSON.stringify({ v: 1, ui: { textScale: 0.9 } }); H().beforeWrite = null; } };
    draw(v, cx); click("st-scale-up", cx); await drain(cx);
    A.ok(v.flash.startsWith("Text scale not saved: ") && v.flash.includes(R.CONFIG_STALE), "a stale write says so");
    A.equal(v.cfg.ui.textScale, 0.9, "and the file is read again (the other writer's value shows)"); A.equal(cfgFile().ui.textScale, 0.9, "nothing written over it");
    // Asks below the threshold, a stale file: refused as the other rows' writes are; it shows the click at once,
    // then the file as the other writer left it; nothing written over that.
    { const theirs = JSON.stringify({ v: 1, extract: { threshold: "needed" } });
      H().beforeWrite = (p) => { if (p === CFG_PATH) { H().files[p] = theirs; H().beforeWrite = null; } };
      draw(v, cx); click("st-belowThreshold-drop", cx); await drain(cx);
      A.ok(v.flash.startsWith("Asks below the threshold not saved: ") && v.flash.includes(R.CONFIG_STALE), "a stale write says so");
      A.equal(H().files[CFG_PATH], theirs, "nothing written over the other writer's file");
      A.equal(S.settingRows(v.cfg, []).find((x) => x.key === "belowThreshold").value, "fold", "and the file is read again: its value shows"); }
    // Never staged, copied or run; only config.json written.
    A.equal(cx.clip, null, "nothing on the clipboard"); A.deepEqual(H().runs, [], "no command run");
    A.ok(H().writes.every(([p]) => p === CFG_PATH), "config.json is the only file written"); A.deepEqual(H().overlays, [], "nothing opened");
    // Esc: closed; the closed record (kind settings, the list takes the keyboard, its last words).
    const { tree } = draw(v, cx); tree._h.on_key_down({ keystroke: "escape" }, cx);
    A.deepEqual(H().closed, ["ov-1"], "Esc closes");
    await v.release();
    const rec = H().shared["ledgr.detail"];
    A.equal(rec.open, null, "its open record cleared"); A.equal(rec.closed.kind, "settings"); A.equal(rec.closed.id, null); A.equal(rec.closed.focus, "list");
    A.equal(rec.closed.opener, "panel-1"); A.equal(rec.closed.flash, v.flash); A.deepEqual(rec.closed.drafts, {}); }
  // The watcher while clicks are queued (2026-11-10): + + + ends at 115 %, never 110 %. A config.json change
  // seen while this copy's own writes are queued leaves the value shown ahead alone; a read that started
  // before a click is dropped; with nothing queued, a hand edit is read.
  reset({ files: { ...AGENTS, [CFG_PATH]: JSON.stringify({ v: 1, ui: { textScale: 1 } }) } });
  { const { v, cx } = await open();
    draw(v, cx); click("st-scale-up", cx);
    A.equal(v.cfgBusy, true, "the first click is queued");
    A.equal(await v.configChanged(cx), false, "the watcher's reload while the queue is busy: skipped");
    A.equal(v.cfg.ui.textScale, 1.05, "the value shown ahead stays");
    draw(v, cx); click("st-scale-up", cx); draw(v, cx); click("st-scale-up", cx);
    A.equal(v.cfg.ui.textScale, 1.15, "the third click starts from the second");
    await drain(cx); A.equal(cfgFile().ui.textScale, 1.15, "+ + + written: 115 %");
    const late = v.configChanged(cx);
    draw(v, cx); click("st-scale-up", cx);
    A.equal(await late, false, "a read that started before a click is dropped"); A.equal(v.cfg.ui.textScale, 1.2);
    await drain(cx); A.equal(cfgFile().ui.textScale, 1.2);
    H().files[CFG_PATH] = JSON.stringify({ v: 1, ui: { textScale: 0.9 } });
    A.equal(await v.configChanged(cx), true, "nothing queued: a hand edit is read"); A.equal(v.cfg.ui.textScale, 0.9); }
  // ── Who checks a reply for undeclared asks, What the agent is told (2026-12-10, Asks.md 19.6) ─────────
  // The three chips write extract.mode and nothing else; the field shows only for the agent, holds ledgr's words or
  // the person's, and is written once typing pauses and when the dialog closes; the key is taken out for ledgr's words
  // or none; at most 1,200 characters; the icon button puts ledgr's words back; every set keeps the caret.
  const kidsOf = (n, kind, out = []) => { if (n && typeof n === "object") { if (n._kind === kind) out.push(n); for (const k of n._kids ?? []) kidsOf(k, kind, out); } return out; };
  const typeIn = (v, cx, text, caret = text.length) => { v.hbInput._value = text; v.hbInput._sel = { start: caret, end: caret }; v.hbInput._on.change({}, cx); };
  const MINE = "Tell me plainly what you need from the cook: {sentence}";
  reset({ files: { ...AGENTS, [CFG_PATH]: JSON.stringify({ v: 1, extract: { threshold: "needed", model: "m" }, ui: { textScale: 1 } }) } });
  { const { v, cx } = await open();
    let r = draw(v, cx);
    A.ok(UI().ids.has("st-ctl-turnEnd") && C.EXTRACT_MODES.every((m) => UI().ids.has(`st-turnEnd-${m}`)), "Who checks a reply: one chip per value");
    A.deepEqual(C.EXTRACT_MODES.map((m) => texts(UI().ids.get(`st-turnEnd-${m}`)).join("")), ["A small model", "The agent", "Nobody"], "the chips' words");
    A.deepEqual(C.EXTRACT_MODES.map((m) => UI().ids.get(`st-turnEnd-${m}`)._tooltip), ['extract.mode "block-first"', 'extract.mode "agent"', 'extract.mode "block-only"'], "each chip's tooltip: what it writes");
    A.ok(r.all.includes(W.TURN_END_LINES["block-first"]) && !r.all.includes(W.TURN_END_LINES.agent) && !r.all.includes(W.TURN_END_LINES["block-only"]), "a small model: its line alone");
    A.ok(!UI().ids.has("st-row-handbackText") && !r.all.includes(W.HANDBACK_LINE), "no field while a small model checks a reply");
    // A small model's key (2026-12-10): the line says where it is read from; under it the command that stores it, as
    // code to select (a TextView, selectable, no link click), its tooltip the doctor; beside it a copy button whose
    // click copies that command and nothing else.
    { const KC = "security add-generic-password -s ledgr -a anthropic -w", cmd = () => UI().ids.get("st-key-command");
      A.ok(r.all.includes("using your API key from the macOS Keychain (service ledgr, account anthropic)"), "the line names the Keychain item");
      A.ok(cmd(), "the command drawn"); const tv = kidsOf(cmd(), "textview");
      A.equal(tv.length, 1, "...in one TextView"); A.equal(tv[0]._tv, "st-key-command-md"); A.equal(tv[0]._md, `\`${KC}\``, "...as a code span holding the command");
      A.equal(tv[0]._selectable, true, "...selectable"); A.equal(tv[0]._h.on_link_click, undefined, "...with no link handler (nothing in it opens)");
      A.equal(cmd()._tooltip, W.KEY_COMMAND_TIP, "its tooltip: what it does and ./install.sh --check");
      A.equal(cmd()._h.on_click, undefined, "the command is not a button"); A.equal(cmd()._size, C.scaleText(11, 1), "its text at the scale");
      const row = UI().ids.get("st-row-turnEnd"), kids = (row._kids ?? []).filter((k) => k && typeof k === "object");
      A.equal(kids.length, 3, "the row: its head, its line, the command"); A.ok(texts(kids[1]).includes(W.TURN_END_LINES["block-first"]), "...the line second"); A.equal(kids[2]?._id, "st-key-command-row", "...the command under it");
      A.deepEqual((kids[2]._kids ?? []).map((k) => k?._id), ["st-key-command", "st-key-command-copy"], "...the command, then its copy button beside it");
      // The copy button (2026-12-10, Asks.md 19.6): the copy icon, its word Copy its tooltip and accessible name only.
      const btn = UI().ids.get("st-key-command-copy");
      A.deepEqual([btn?._role, btn?._label, btn?._tooltip], ["button", W.CODE_WORDS.copy, W.CODE_WORDS.copy], "its copy button: a button, Copy its tooltip and name");
      A.deepEqual(kidsOf(btn, "svg").map((s) => s._src), ["mods/ledgr/icons/copy.svg"], "...the copy icon"); A.ok(!texts(btn).includes(W.CODE_WORDS.copy), "...no word on the surface");
      A.deepEqual(kidsOf(row, "svg").length, 1, "the button's icon the row's only one");
      A.equal(cx.clip, null, "nothing on the clipboard before a click"); A.deepEqual(H().runs, [], "nothing run");
      const n = H().writes.length; v.flash = "";
      click("st-key-command-copy", cx); await drain(cx);
      A.equal(cx.clip, KC, "a click copies the command"); A.equal(v.flash, W.codeCopiedWords(KC), "...and the status line says so (codeCopiedWords)");
      A.deepEqual(H().runs, [], "...nothing run"); A.equal(H().writes.length, n, "...nothing written"); A.deepEqual(H().overlays, [], "...nothing opened");
      A.equal(tv[0]._selectable, true, "the command stays selectable text");
      // Its command is the configured provider's, read from config.json, never typed: openai-compatible's account.
      const cfg0 = v.cfg;
      v.cfg = { ...cfg0, extract: { ...cfg0.extract, provider: "openai-compatible" } }; draw(v, cx); click("st-key-command-copy", cx);
      A.equal(cx.clip, W.keyCommandWords("openai-compatible"), "openai-compatible: its account's command");
      // A provider that reads no key: no command, no button, and the method copies nothing.
      v.cfg = { ...cfg0, extract: { ...cfg0.extract, provider: "cli" } }; draw(v, cx); cx.clip = null; v.copyKeyCommand(cx);
      A.ok(!UI().ids.has("st-key-command-copy"), "cli: no button"); A.equal(cx.clip, null, "...and copyKeyCommand copies nothing");
      v.cfg = cfg0; cx.clip = null; r = draw(v, cx); }
    A.deepEqual(v.hbInput._grow, [S.HANDBACK_FIELD.minRows, S.HANDBACK_FIELD.maxRows], "it grows with its text (set_auto_grow)"); A.deepEqual(S.HANDBACK_FIELD, { minRows: 3, maxRows: 12 });
    A.equal(v.hbInput._o.placeholder, W.HANDBACK_EMPTY, "its placeholder says what an empty field means"); A.equal(v.hbInput._o.rows, 3);
    const n0 = H().writes.length;
    click("st-turnEnd-block-first", cx); await drain(cx); A.equal(H().writes.length, n0, "the value shown: nothing written");
    // The agent: shown at once with its field, written inside extract, nothing else touched.
    const before = cfgFile();
    draw(v, cx); click("st-turnEnd-agent", cx);
    A.equal(S.settingRows(v.cfg, []).find((x) => x.key === "turnEnd").value, "agent", "shown at once");
    r = draw(v, cx); A.ok(UI().ids.has("st-row-handbackText") && UI().ids.has("st-handback-box"), "What the agent is told drawn at once");
    await drain(cx);
    A.deepEqual(cfgFile(), { ...before, extract: { ...before.extract, mode: "agent" } }, "only extract.mode added; every other key as it was");
    A.equal(H().writes.length, n0 + 1, "one write"); A.equal(v.flash, S.savedLine("turnEnd", "agent"));
    r = draw(v, cx);
    A.ok(r.all.includes(W.TURN_END_LINES.agent) && !r.all.includes(W.TURN_END_LINES["block-first"]), "the agent: its line instead");
    A.ok(!UI().ids.has("st-key-command") && !r.all.includes("add-generic-password"), "the agent: no key, no command");
    A.ok(r.all.includes("What the agent is told") && r.all.includes(W.HANDBACK_LINE), "the field's label and its line");
    { const kids = (UI().ids.get("st-row-handbackText")._kids ?? []).filter((k) => k && typeof k === "object");
      A.equal(kids[1]?._id, "st-handback-box", "the field under the label"); A.ok(texts(kids[2]).includes(W.HANDBACK_LINE), "...and the line under the field"); }
    const box = () => UI().ids.get("st-handback-box"), area = () => kidsOf(box(), "textarea")[0], rb = () => UI().ids.get("st-handback-reset");
    A.equal(area()?._state, v.hbInput, "the field is the dialog's own state"); A.equal(area()._size, C.scaleText(11.5, 1), "its text at the scale");
    A.deepEqual([rb()._label, rb()._role, kidsOf(rb(), "svg").map((x) => x._src)], [W.HANDBACK_RESET, "button", ["mods/ledgr/icons/reset.svg"]], "the icon button: its word its name, an icon, no word drawn");
    A.ok(!texts(box()).includes(W.HANDBACK_RESET), "...the word only in its tooltip and name");
    A.equal(rb()._h.on_click, undefined, "off while the field holds ledgr's words"); A.equal(rb()._tooltip, W.HANDBACK_RESET_OFF, "...its tooltip says so");
    // Typing: nothing written until it pauses; one write for the last change; the person's words, trimmed.
    const n1 = H().writes.length;
    typeIn(v, cx, "Tell me plainly what");
    A.equal(H().writes.length, n1, "a change writes nothing at once"); A.ok(cx.timers.some(([ms]) => ms === S.HANDBACK_PAUSE_MS), `a pause of ${S.HANDBACK_PAUSE_MS} ms`);
    typeIn(v, cx, `${MINE}  `);
    r = draw(v, cx); A.equal(typeof rb()._h.on_click, "function", "the icon button on once the field holds other words"); A.equal(rb()._tooltip, W.HANDBACK_RESET);
    await drain(cx);
    A.equal(H().writes.length, n1 + 1, "one write once typing paused (the first pause dropped)");
    A.equal(cfgFile().extract.handbackText, MINE, "the person's words written, trimmed"); A.equal(cfgFile().extract.mode, "agent", "extract.mode kept");
    A.equal(v.flash, "What the agent is told: your own words (extract.handbackText in ledgr-data/config.json).");
    A.equal(v.hbInput.value(), `${MINE}  `, "the field keeps its text as typed (config.json read back does not trim it)");
    typeIn(v, cx, `${MINE} `); await drain(cx);
    A.equal(H().writes.length, n1 + 1, "words that trim to what config.json holds: nothing written");
    // The cut at 1,200, the caret where it was (Herdr's set_value puts it at the start).
    { const long = `Menu ${"f".repeat(1295)}`;
      typeIn(v, cx, long, 3);
      A.equal(v.hbInput.value(), long.slice(0, 1200), "cut at 1,200"); A.deepEqual(v.hbInput._sel, { start: 3, end: 3 }, "the caret kept where it was");
      A.equal(v.flash, W.handbackCutWords(1200)); A.match(v.flash, /at most 1,200 characters/);
      await drain(cx); A.equal(cfgFile().extract.handbackText, long.slice(0, 1200), "the cut written"); }
    // The icon button: ledgr's words back, the key taken out, nothing else touched.
    { const was = cfgFile(); draw(v, cx); click("st-handback-reset", cx);
      A.equal(v.hbInput.value(), W.HANDBACK_TEXT, "ledgr's words back in the field");
      A.notDeepEqual(v.hbInput._sel, { start: 0, end: 0 }, "the caret not thrown to the start");
      await drain(cx);
      const ex = { ...was.extract }; delete ex.handbackText;
      A.deepEqual(cfgFile(), { ...was, extract: ex }, "the key taken out, every other key as it was"); A.equal("handbackText" in cfgFile().extract, false);
      A.equal(v.flash, "What the agent is told: ledgr's words (extract.handbackText taken out of ledgr-data/config.json).");
      draw(v, cx); A.equal(rb()._h.on_click, undefined, "the icon button off again"); }
    // ledgr's words typed back, or nothing: the key stays out (nothing written when it is out already).
    typeIn(v, cx, "Ask me only what you cannot settle: {sentence}"); await drain(cx); A.equal(cfgFile().extract.handbackText, "Ask me only what you cannot settle: {sentence}");
    typeIn(v, cx, ""); await drain(cx); A.equal("handbackText" in cfgFile().extract, false, "an empty field: the key taken out");
    A.equal(v.hbInput.value(), "", "the field stays empty (its placeholder says ledgr's words are used)");
    { const n2 = H().writes.length; typeIn(v, cx, ` ${W.HANDBACK_TEXT}\n`); await drain(cx); A.equal(H().writes.length, n2, "ledgr's words with the key out already: nothing written"); }
    // config.json edited by hand: the field follows it, the caret kept; words typed and not yet written win.
    { typeIn(v, cx, "Say it plainly: {sentence}"); await drain(cx);
      v.hbInput._sel = { start: 4, end: 4 };
      H().files[CFG_PATH] = JSON.stringify({ ...cfgFile(), extract: { ...cfgFile().extract, handbackText: "Say it simply: {sentence}" } });
      A.equal(await v.configChanged(cx), true, "a hand edit read");
      A.equal(v.hbInput.value(), "Say it simply: {sentence}", "the field follows config.json"); A.deepEqual(v.hbInput._sel, { start: 4, end: 4 }, "...the caret kept");
      H().files[CFG_PATH] = JSON.stringify({ ...cfgFile(), extract: { ...cfgFile().extract, handbackText: undefined } });
      await v.configChanged(cx); A.equal(v.hbInput.value(), W.HANDBACK_TEXT, "the key taken out by hand: ledgr's words shown");
      typeIn(v, cx, "Words typed, not yet written");
      H().files[CFG_PATH] = JSON.stringify({ ...cfgFile(), other: "by hand", extract: { ...cfgFile().extract, handbackText: "From the editor" } });
      await v.configChanged(cx); A.equal(v.hbInput.value(), "Words typed, not yet written", "words typed and not yet written are not replaced");
      await drain(cx); A.equal(cfgFile().extract.handbackText, "Words typed, not yet written", "...and written once the pause ends"); A.equal(cfgFile().other, "by hand", "the hand edit's other keys kept"); }
    // A stale write: the field keeps its words, which wait, and the close writes them again.
    { const theirs = JSON.stringify({ v: 1, extract: { mode: "agent", threshold: "needed" } });
      H().beforeWrite = (p) => { if (p === CFG_PATH) { H().files[p] = theirs; H().beforeWrite = null; } };
      typeIn(v, cx, "Ask me about the flour: {sentence}"); await drain(cx);
      A.ok(v.flash.startsWith("What the agent is told not saved: ") && v.flash.includes(R.CONFIG_STALE), "a stale write says so");
      A.equal(H().files[CFG_PATH], theirs, "nothing written over the other writer's file");
      A.equal(v.hbInput.value(), "Ask me about the flour: {sentence}", "the field keeps the words typed");
      A.equal(v.hbTyped?.text, "Ask me about the flour: {sentence}", "...and they wait to be written again");
      await v.release();
      A.equal(cfgFile().extract.handbackText, "Ask me about the flour: {sentence}", "the close writes them"); A.equal(cfgFile().extract.threshold, "needed", "over the other writer's file, its keys kept");
      A.equal(H().shared["ledgr.detail"].closed.flash, S.savedLine("handbackText", "Ask me about the flour: {sentence}"), "the closed record's last words");
      A.ok(H().writes.every(([p]) => p === CFG_PATH), "only config.json written"); A.equal(cx.clip, null); A.deepEqual(H().runs, []); } }
  // Words typed just before closing: written by the close, through saveConfig; and with another write still running.
  reset({ files: { ...AGENTS, [CFG_PATH]: JSON.stringify({ v: 1, extract: { mode: "agent" } }) } });
  { const { v, cx } = await open();
    A.equal(v.hbInput.value(), W.HANDBACK_TEXT); draw(v, cx); A.ok(UI().ids.has("st-handback-box"), "the agent read from config.json: the field drawn");
    typeIn(v, cx, "Closing soon: {sentence}");
    const n0 = H().writes.length;
    await v.release();
    A.equal(H().writes.length, n0 + 1, "the close writes the words inside their pause"); A.equal(cfgFile().extract.handbackText, "Closing soon: {sentence}");
    A.equal(H().shared["ledgr.detail"].closed.flash, S.savedLine("handbackText", "Closing soon: {sentence}"));
    await drain(cx); A.equal(H().writes.length, n0 + 1, "the pause ending later writes nothing more"); }
  reset({ files: { ...AGENTS, [CFG_PATH]: JSON.stringify({ v: 1, extract: { mode: "agent" } }) } });
  { const { v, cx } = await open();
    draw(v, cx); click("st-scale-up", cx);
    typeIn(v, cx, "While the scale is written: {sentence}");
    const task = cx.tasks.shift(); const running = task(cx);
    await v.release(); await running;
    A.equal(cfgFile().ui.textScale, 1.05, "the write already running"); A.equal(cfgFile().extract.handbackText, "While the scale is written: {sentence}", "...and the field's words after it, in the same queue"); }
  // The demo: the field shown for the agent, nothing written, not even at the close.
  reset({ files: { ...AGENTS } });
  { const { v, cx } = await open({ demo: true });
    draw(v, cx); click("st-turnEnd-agent", cx); await drain(cx);
    A.match(v.flash, /^\(demo\) Who checks a reply for undeclared asks: The agent/); draw(v, cx); A.ok(UI().ids.has("st-handback-box"), "the demo: the field drawn");
    typeIn(v, cx, "Demo words: {sentence}"); await drain(cx);
    A.equal(v.flash, `(demo) ${S.savedLine("handbackText", "Demo words: {sentence}")} Not saved.`, "the demo says nothing is saved");
    A.equal(S.handbackOwnOf(v.cfg), "Demo words: {sentence}", "kept in memory");
    typeIn(v, cx, "More demo words: {sentence}"); await v.release();
    A.equal(H().writes.length, 0, "the demo writes nothing, the close included"); }
  // A small model's key, by provider (2026-12-10): the line for config.json's extract.provider; the command only for a
  // provider that reads a key; none for the agent or nobody; a hand edit of the provider followed; nothing written,
  // copied or run by any of it.
  for (const [prov, account] of [["anthropic", "anthropic"], ["openai-compatible", "openai-compatible"], ["cli", null], ["ollama", null]]) {
    reset({ files: { ...AGENTS, [CFG_PATH]: JSON.stringify({ v: 1, extract: { provider: prov } }) } });
    const { v, cx } = await open(); const r = draw(v, cx);
    A.ok(r.all.includes(W.turnEndModelLine(prov)), `${prov}: its line`);
    const tv = UI().ids.has("st-key-command") ? kidsOf(UI().ids.get("st-key-command"), "textview")[0] : null;
    A.equal(tv?._md ?? null, account ? `\`security add-generic-password -s ledgr -a ${account} -w\`` : null, `${prov}: ${account ? "the command for its account" : "no command"}`);
    A.equal(H().writes.length, 0, `${prov}: nothing written by drawing it`); A.equal(cx.clip, null); A.deepEqual(H().runs, []);
  }
  reset({ files: { ...AGENTS, [CFG_PATH]: JSON.stringify({ v: 1, extract: { mode: "block-only" } }) } });
  { const { v, cx } = await open(); let r = draw(v, cx);
    A.ok(!UI().ids.has("st-key-command") && r.all.includes(W.TURN_END_LINES["block-only"]), "nobody: no command, its own line");
    click("st-turnEnd-block-first", cx); r = draw(v, cx);
    A.ok(UI().ids.has("st-key-command") && r.all.includes(W.TURN_END_LINES["block-first"]), "A small model clicked: the line and the command at once");
    await drain(cx); A.deepEqual(cfgFile().extract, { mode: "block-first" }, "only extract.mode written (the provider left as it was)");
    H().files[CFG_PATH] = JSON.stringify({ ...cfgFile(), extract: { ...cfgFile().extract, provider: "cli" } });
    A.equal(await v.configChanged(cx), true); r = draw(v, cx);
    A.ok(!UI().ids.has("st-key-command") && r.all.includes(W.TURN_END_MODEL_LINES.cli), "the provider edited by hand to cli: its line, no command");
    H().files[CFG_PATH] = JSON.stringify({ ...cfgFile(), extract: { ...cfgFile().extract, provider: "openai-compatible" } });
    await v.configChanged(cx); r = draw(v, cx);
    A.equal(kidsOf(UI().ids.get("st-key-command"), "textview")[0]?._md, "`security add-generic-password -s ledgr -a openai-compatible -w`", "...then openai-compatible: the command for its account");
    A.equal(cx.clip, null); A.deepEqual(H().runs, []); }
  // The demo (the defaults): the command drawn.
  reset({ files: { ...AGENTS } });
  { const { v, cx } = await open({ demo: true }); draw(v, cx);
    A.equal(kidsOf(UI().ids.get("st-key-command"), "textview")[0]?._md, "`security add-generic-password -s ledgr -a anthropic -w`", "the demo: anthropic's command");
    // Its copy button copies as the detail dialog's code does in the demo: the clipboard, "(demo) " first on the line.
    click("st-key-command-copy", cx); await drain(cx);
    A.equal(cx.clip, W.keyCommandWords("anthropic"), "the demo's button copies the command"); A.equal(v.flash, `(demo) ${W.codeCopiedWords(W.keyCommandWords("anthropic"))}`, "...the demo's mark first");
    A.equal(H().writes.length, 0, "...nothing written"); A.deepEqual(H().runs, [], "...nothing run"); }
  // release waits for a write still queued.
  reset({ files: { ...AGENTS, [CFG_PATH]: "{}" } });
  { const { v, cx } = await open();
    draw(v, cx); click("st-scale-up", cx);
    const task = cx.tasks.shift(); const running = task(cx);
    await v.release(); await running;
    A.equal(cfgFile().ui.textScale, 1.05, "a click just before closing is written before the closed record"); A.equal(H().shared["ledgr.detail"].closed.flash, S.savedLine("textScale", 1.05)); }
  // The demo: the defaults and the demo spaces; a click changes memory only.
  reset({ files: { ...AGENTS } });
  { const { v, cx } = await open({ demo: true });
    let r = draw(v, cx);
    A.ok(r.all.includes("demo") && r.all.includes(W.SETTINGS_DEMO), "the demo says nothing is saved");
    for (const sp of FX.DEMO_SPACES) A.ok(r.all.includes(sp.name), `demo space ${sp.name}`);
    A.ok(UI().ids.has(`st-drop-${FX.DEMO_OFF[1]}`), "the demo's stale id, with Drop");
    click("st-scale-up", cx); await drain(cx);
    A.equal(v.cfg.ui.textScale, 1.05); A.match(v.flash, /^\(demo\) Text scale: 105 %/); A.equal(H().writes.length, 0, "the demo writes nothing");
    r = draw(v, cx); A.equal(UI().ids.get("st-scale-value")._size, C.scaleText(12, 1.05), "the dialog itself redrawn at the new scale"); }
  // Bad props.
  reset();
  { H().props = { view: "settings", overlay: 7 }; const cx = mkcx(), v = new S.Settings({}, cx); A.equal(v.p.ok, true, "an overlay id that is not a string is dropped, the dialog still opens"); }

  // ── the panel: the gear, ledgr.settings, one dialog at a time ──────────
  reset({ files: {} });
  { const P = await import(`${dir}/panel.js`);
    H().props = { view: "panel" };
    const cx = mkcx(), panel = new P.Panel({}, cx);
    await drain(cx);
    panel.command("settings", cx);
    A.equal(H().overlays.length, 1); const [ov1, spec1] = H().overlays[0];
    A.deepEqual(spec1, D.settingsSpec({ opener: panel.panelId, demo: false }), "ledgr.settings: the settings dialog, opened by this panel");
    A.equal(panel.detailId, ov1);
    // The dialog's open record is up; a row's dialog opened now closes it first.
    H().shared["ledgr.detail"] = { open: { overlay: ov1, opener: panel.panelId, session: null, kind: "settings", id: null, at: 1 }, closed: null };
    panel.openDetail("ask", "rq_x", "s1", {}, cx);
    A.ok(H().closed.includes(ov1), "opening a detail dialog closes the settings dialog");
    const ov2 = panel.detailId; A.equal(H().overlays.at(-1)[1].props.view, "detail");
    H().shared["ledgr.detail"] = { open: { overlay: ov2, opener: panel.panelId, session: "s1", kind: "ask", id: "rq_x", at: 2 }, closed: null };
    panel.openSettings(false, cx);
    A.ok(H().closed.includes(ov2), "and the settings dialog closes an open detail dialog"); A.equal(H().overlays.at(-1)[1].props.view, "settings");
    // Its closed record: the status line shows its last words; no row is the cursor's.
    const ov3 = panel.detailId;
    H().shared["ledgr.detail"] = { open: null, closed: { overlay: ov3, opener: panel.panelId, session: null, kind: "settings", id: null, at: Date.now() + 5, flash: "Text scale: 120 % (ui.textScale in ledgr-data/config.json).", focus: "list", terminal: null, drafts: {} } };
    panel.noteDetail(cx);
    A.equal(panel.flash, "Text scale: 120 % (ui.textScale in ledgr-data/config.json).", "the settings' last words in the panel's status line");
    A.equal(panel.pendingCursor, null, "no row to put the cursor on"); A.equal(panel.detailId, null, "the dialog it opened is closed");
    panel.command("demo-settings", cx); A.equal(H().overlays.at(-1)[1].props.demo, true, "demo-settings: the dialog's demo");
    const nOv = H().overlays.length; panel.command("settings:scale:up", cx); A.equal(H().overlays.length, nOv, "settings:* is the dialog's, not the panel's");
    // The header's gear.
    const { all } = draw(panel, cx);
    A.ok(UI().ids.has("lg-settings"), "the header's gear"); const before = H().overlays.length; click("lg-settings", cx);
    A.equal(H().overlays.length, before + 1); A.equal(H().overlays.at(-1)[1].props.view, "settings", "the gear opens the settings dialog");
    A.ok(typeof all === "string");
    // The lane head's threshold and the space switch write through the same saveConfig.
    H().files[CFG_PATH] = JSON.stringify({ v: 1, extract: { threshold: "needed" } });
    panel.setThreshold("blocking", cx); await drain(cx);
    A.equal(cfgFile().extract.threshold, "blocking", "the threshold menu writes through Reader saveConfig");
    panel.setSpaceOff(SA, true, cx); await drain(cx);
    A.deepEqual(cfgFile().spaces.disabled, [SA], "the space switch too");
    H().beforeWrite = (p) => { if (p === CFG_PATH) { H().files[p] = '{"v":1}'; H().beforeWrite = null; } };
    panel.setThreshold("optional", cx); await drain(cx);
    A.ok(panel.flash.includes(R.CONFIG_STALE), "a stale write from the panel says so too"); A.equal(cfgFile().extract?.threshold, undefined, "nothing written over it"); }

  // ── the panel's fallback writer (2026-11-19 review) ─────────────────────
  // The panel ticks its fallback whenever it is there and not retired (its watchdog runs while it restarts
  // or backs off), replaces one that is neither writing, starting nor backing off, says so when no claim
  // holds the role, and looks for a writer from render when the claim is gone or stuck (not only when shown).
  reset({ files: {} });
  { const P = await import(`${dir}/panel.js`), WRm = await import(`${dir}/writer.js`);
    H().props = { view: "panel" };
    const cx = mkcx(), panel = new P.Panel({}, cx);
    await drain(cx);
    panel.inApp = true;                                   // as in the app (startReading found Herdr's home)
    let reads = 0; panel.tickRead = () => { reads++; };
    const fake = (o = {}) => ({ id: "fb-" + Math.random(), role: "panel", retired: false, started: false, starting: false, coolUntil: 0, ticks: 0, writing: false, note: null,
      tick() { this.ticks++; }, amWriter() { return this.writing; }, holds() { return false; }, retire() { this.retired = true; }, track() {}, release() {}, ...o });
    const fb = fake({ starting: true });
    panel.writer = fb;
    panel.tick(cx);
    A.equal(fb.ticks, 1, "a restarting fallback is ticked (its watchdog runs)"); A.equal(reads, 1, "...and the panel reads, since it is not the writer");
    fb.writing = true; panel.tick(cx);
    A.equal(fb.ticks, 2, "a writing fallback is ticked"); A.equal(reads, 1, "...and the panel does not read besides");
    fb.writing = false; fb.retired = true; panel.tick(cx);
    A.equal(fb.ticks, 2, "a retired fallback is not ticked"); A.equal(reads, 2);
    // checkWriter: a dead fallback replaced; one starting or backing off kept.
    const dead = fake();
    A.equal(WRm.fallbackDead(dead), true); A.equal(WRm.fallbackDead(fake({ starting: true })), false); A.equal(WRm.fallbackDead(fake({ started: true })), false);
    A.equal(WRm.fallbackDead(fake({ coolUntil: Date.now() + 60000 })), false); A.equal(WRm.fallbackDead(fake({ retired: true })), false); A.equal(WRm.fallbackDead(null), false);
    panel.writer = dead; H().shared["ledgr.writer"] = null;
    panel.checkWriter(cx);
    A.ok(H().shared["ledgr.ping"]?.at, "checkWriter pings");
    await drain(cx, 5000);
    A.equal(dead.retired, true, "a fallback neither writing, starting nor backing off is retired");
    A.ok(panel.writer instanceof WRm.Writer && panel.writer.role === "panel" && panel.writer !== dead, "...and replaced by a new fallback writer");
    for (const keep of [fake({ starting: true }), fake({ coolUntil: Date.now() + 60000 })]) {
      panel.writer = keep; panel.checkWriter(cx); await drain(cx, 5000);
      A.equal(panel.writer, keep, `a fallback ${keep.starting ? "starting" : "backing off"} is kept`); A.equal(keep.retired, false);
    }
    // render: a fresh claim, nothing; no claim, the status line says so and the panel looks for a writer.
    panel.writer = null;
    const fresh = { id: "h1", by: "host", at: Date.now() };
    H().shared["ledgr.writer"] = fresh; panel.checkedAt = Date.now();
    draw(panel, cx); cx.timers = []; cx.tasks = [];
    let r = draw(panel, cx);
    A.equal(cx.timers.length, 0, "a fresh claim: no writer check"); A.ok(!r.all.includes(W.NO_WRITER));
    H().shared["ledgr.writer"] = null; panel.checkedAt = 0;
    r = draw(panel, cx);
    A.ok(r.all.includes(W.NO_WRITER), "no claim holds the role: the status line says so");
    A.equal(cx.timers.length, 1, "...and the panel looks for a writer, though it was not just shown");
    draw(panel, cx); A.equal(cx.timers.length, 1, `not again within WRITER_CHECK_MS (${WRm.WRITER_CHECK_MS} ms)`);
    // A claim that has not moved past TAKEOVER_STUCK_MS: a check, and its words before the fallback's note.
    cx.timers = []; panel.checkedAt = 0; panel.writerNote = "No host writer answered: this panel is ingesting (fallback writer).";
    const t0 = Date.now();
    H().shared["ledgr.writer"] = { id: "h1", by: "host", at: t0, pass: { at: t0 - 300000, step: "save: store.json mv", since: t0 - 300000 } };
    r = draw(panel, cx);
    A.equal(cx.timers.length, 1, "a claim stuck past TAKEOVER_STUCK_MS: the panel looks for a writer");
    A.ok(r.all.includes("ledgr writer: no progress for 5 min (in save: store.json mv)") && !r.all.includes("No host writer answered"), "...its words shown before the fallback's note");
    // The panel's own fallback, stuck: its watchdog's (ticked), no check of the panel's.
    cx.timers = []; panel.checkedAt = 0; panel.writerNote = null;
    const own = fake({ id: "fb-own", coolUntil: Date.now() + 60000 });
    panel.writer = own;
    H().shared["ledgr.writer"] = { id: "fb-own", by: "panel", at: t0, stall: { at: t0 - 600000, step: "save: store.json mv", ms: 95000, ok: false, kind: "pass", retryAt: t0 + 60000, tries: 3 } };
    r = draw(panel, cx);
    A.equal(cx.timers.length, 0, "its own fallback's claim: left to that fallback's watchdog");
    A.ok(r.all.includes("ledgr writer stuck in save: store.json mv: 3 restarts in a row did not help; it tries again in 60 s"), "...and the status line says it backs off");
    A.equal(WRm.writerWanted(null, null), true); A.equal(WRm.writerWanted(fresh, null), false);
    A.equal(WRm.writerWanted(null, fake({ starting: true })), false, "a fallback starting: wait for it"); }

  // ── ledgr.settings with the panel hidden (2026-11-10) ───────────────────
  // A ledgr command reaches shown copies only: the host block (the public install) opens the dialog when it
  // holds the writer and the panel is hidden; an overlay host with an engine copy (my-tabs) does it on its
  // own command. Both through config.js settingsOpening, the same spec as the panel's gear.
  { const Hst = await import(`${dir}/host.js`);
    A.deepEqual(C.settingsOpening(null), { close: null, spec: D.settingsSpec({ opener: null }) }, "settingsOpening: the gear's spec, no opener");
    A.deepEqual(C.settingsOpening(undefined, { demo: true }).spec, D.settingsSpec({ opener: null, demo: true }), "and the demo's");
    A.equal(C.settingsOpening({ open: { overlay: "ov-9", kind: "ask" }, closed: null }).close, "ov-9", "an open detail dialog is closed first");
    A.equal(C.settingsOpening({ open: { overlay: 7 } }).close, null); A.equal(C.settingsOpening("x").close, null);
    const host = (o = {}) => { reset({ shared: o.shared ?? {}, layout: o.layout ?? null }); H().props = { view: "host", demo: true };
      const h = new Hst.Host({}, mkcx()); h.writer = { holds: () => o.holds !== false, release() {} }; return h; };
    let h = host({ shared: { "ledgr.detail": { open: { overlay: "ov-det", kind: "ask" }, closed: null } } });
    h.command("settings");
    A.deepEqual(H().closed, ["ov-det"], "host: the open detail dialog closed first"); A.deepEqual(H().overlays.map(([, sp]) => sp), [D.settingsSpec({ opener: null })], "host: the settings dialog opened, panel hidden");
    h = host(); h.command("demo-settings"); A.equal(H().overlays[0]?.[1].props.demo, true, "host: demo-settings, the demo");
    h = host({ holds: false }); h.command("settings"); A.deepEqual(H().overlays, [], "host: a copy that does not hold the writer opens nothing");
    const shown = { id: "root", children: [{ id: "panel", hidden: false, children: [{ id: "panel-body", active: "ledgr", children: [] }] }] };
    h = host({ layout: shown }); h.command("settings"); A.deepEqual(H().overlays, [], "host: the panel shown opens it, not the host");
    const TABS = path.resolve(MOD, "../../examples/personal-overlay/mods/my-tabs/main.js");
    if (fs.existsSync(TABS)) {
      const tabs = fs.readFileSync(TABS, "utf8");
      A.match(tabs, /^import \{ settingsOpening \} from "\.\/ledgr\/config\.js";$/m, "my-tabs takes settingsOpening from its engine copy");
      const branch = (tabs.match(/if \(c === "ledgr-settings" \|\| c === "ledgr-demo-settings"\) \{[\s\S]*?continue;\n\s*\}/) ?? [""])[0];
      A.ok(branch.includes("this.ledgr?.holds?.()") && branch.includes("settingsOpening(shared(\"ledgr.detail\")") && branch.includes("closeOverlay(o.close)")
        && branch.includes("openOverlay(o.spec)"), "my-tabs.ledgr-settings: the writer's tab bar closes an open detail dialog and opens the settings dialog");
    } }

  // ── every text size goes through the scale ─────────────────────────────
  // Drawn at 1 and at 1.6: the same elements, every size scaled (the panel's demo, the detail dialog, the
  // settings dialog).
  const at = async (scale, make) => {
    reset({ files: { ...AGENTS, [CFG_PATH]: JSON.stringify({ v: 1, ui: { textScale: scale } }) } });
    const { v, cx } = await make();
    v.cfg = { ...v.cfg, ui: { ...(v.cfg.ui ?? {}), textScale: scale } };
    return draw(v, cx).sizes;
  };
  const same = async (what, make) => {
    const one = await at(1, make), big = await at(1.6, make);
    A.ok(one.length > 10, `${what}: ${one.length} text sizes drawn`);
    A.deepEqual(big, one.map((n) => C.scaleText(n, 1.6)), `${what}: every size at 160 % is its 100 % size scaled`);
  };
  const P = await import(`${dir}/panel.js`), DT = await import(`${dir}/detail.js`);
  await same("the panel (demo)", async () => { H().props = { view: "panel", demo: true }; const cx = mkcx(), v = new P.Panel({}, cx); await drain(cx); return { v, cx }; });
  await same("the detail dialog (A15)", async () => {
    H().props = { view: "detail", session: FX.DEMO_SESSION, kind: "ask", id: "rq_demo_15", demo: true, overlay: "ov-1" };
    const cx = mkcx(), v = new DT.Detail({}, cx); v.width = 900; await drain(cx); return { v, cx }; });
  await same("the settings dialog", async () => { H().props = { view: "settings", overlay: "ov-1" }; H().spaces = [{ id: SA, index: 0, name: "billing" }]; const cx = mkcx(), v = new S.Settings({}, cx); await drain(cx); return { v, cx }; });
  await same("the settings dialog (the agent checks a reply)", async () => {
    H().files[CFG_PATH] = JSON.stringify({ v: 1, extract: { mode: "agent" } });
    H().props = { view: "settings", overlay: "ov-1" }; const cx = mkcx(), v = new S.Settings({}, cx); await drain(cx); return { v, cx }; });
  // Who checks a reply and What the agent is told at 100 % and 160 %: the chips are Threshold's; the field's text and
  // its line at the scale.
  for (const scale of [1, 1.6]) {
    reset({ files: { ...AGENTS, [CFG_PATH]: JSON.stringify({ v: 1, ui: { textScale: scale }, extract: { mode: "agent" } }) } });
    H().props = { view: "settings", overlay: "ov-1" }; const cx = mkcx(), v = new S.Settings({}, cx); await drain(cx); draw(v, cx);
    for (const m of C.EXTRACT_MODES) A.equal(UI().ids.get(`st-turnEnd-${m}`)._size, UI().ids.get("st-threshold-needed")._size, `st-turnEnd-${m} at ${scale * 100} %: the size of Threshold's choices`);
    A.equal(UI().ids.get("st-turnEnd-agent")._size, C.scaleText(11, scale));
    const row = UI().ids.get("st-row-handbackText");
    A.equal(kidsOf(row, "textarea")[0]._size, C.scaleText(11.5, scale), `the field's text at ${scale * 100} %`);
    A.ok(row._kids.filter((k) => k && typeof k === "object").at(-1)._size === C.scaleText(11, scale), `its line at ${scale * 100} %`);
  }
  // Asks below the threshold at 160 %: its choices are Threshold's, at the scale (11 at 1.6: 17.5). A small model's
  // command at the size of its line.
  for (const scale of [1, 1.6]) {
    reset({ files: { ...AGENTS, [CFG_PATH]: JSON.stringify({ v: 1, ui: { textScale: scale } }) } });
    H().props = { view: "settings", overlay: "ov-1" }; const cx = mkcx(), v = new S.Settings({}, cx); await drain(cx); draw(v, cx);
    for (const id of ["st-belowThreshold-fold", "st-belowThreshold-drop"]) A.equal(UI().ids.get(id)._size, C.scaleText(11, scale), `${id} at ${scale * 100} %: its 11 scaled`);
    A.equal(UI().ids.get("st-belowThreshold-fold")._size, UI().ids.get("st-threshold-needed")._size, `at ${scale * 100} %: the same size as Threshold's choices`);
    A.equal(UI().ids.get("st-key-command")._size, C.scaleText(11, scale), `the key's command at ${scale * 100} %: its 11 scaled`);
  }

  // The ⌘J box (2026-11-10): its popup has a fixed size, so its scale stops at BOX_SCALE_MAX (125 %); the
  // title and key rows keep their height and the middle scrolls.
  A.equal(C.BOX_SCALE_MAX, 1.25);
  A.equal(C.textScaleOf({ ui: { textScale: 1.6 } }, { max: C.BOX_SCALE_MAX }), 1.25, "capped at 125 %");
  A.equal(C.textScaleOf({ ui: { textScale: 1.1 } }, { max: C.BOX_SCALE_MAX }), 1.1, "below the cap: as set");
  A.equal(C.textScaleOf({ ui: { textScale: 0.5 } }, { max: C.BOX_SCALE_MAX }), 0.8, "the floor stays");
  A.equal(C.textScaleOf({ ui: { textScale: 1.6 } }, { max: "x" }), 1.6, "a max that is not a number: the range's own");
  { const CAP = await import(`${dir}/capture.js`);
    const box = async (scale) => {
      reset({ files: { ...AGENTS }, shared: { "ledgr.ui": { textScale: scale } } });
      H().props = { overlay: "ov-cap" };
      const cx = mkcx(), v = new CAP.Capture({}, cx); await drain(cx);
      return { v, cx, scale: v.scale(), ...draw(v, cx) };
    };
    const small = await box(1), big = await box(1.6);
    A.equal(big.scale, 1.25, "the box at 160 %: drawn at 125 %"); A.equal(small.scale, 1);
    A.equal(big.sizes.length, small.sizes.length, "the same text drawn at both scales");
    A.ok(big.sizes.every((n, i) => Math.abs(n - small.sizes[i] * 1.25) <= 0.5), `every size in the box at 160 % is its 100 % size at 125 % (${small.sizes} / ${big.sizes})`);
    A.ok(big.sizes.every((n, i) => n < C.scaleText(small.sizes[i], 1.6) || small.sizes[i] < 2), "and smaller than at 160 %");
    const kinds = (n, out = []) => { if (n && typeof n === "object") { out.push(n._kind); for (const k of n._kids ?? []) kinds(k, out); } return out; };
    const kids = big.tree._kids.filter((k) => k && typeof k === "object");
    A.deepEqual(kids.map((k) => k._id), ["cap-head", "cap-body", "cap-keys"], "the box: a title row, the middle, the key row last");
    A.ok(kinds(UI().ids.get("cap-body")).includes("input"), "the field is in the middle");
    A.ok(!kinds(UI().ids.get("cap-keys")).includes("input") && texts(UI().ids.get("cap-keys")).some((x) => x === "park"), "the keys are in the last row");
    const src = fs.readFileSync(path.join(MOD, "capture.js"), "utf8");
    A.match(src, /\.id\("cap-body"\)\.flex_1\(\)\.min_h\(0\)\.overflow_y_scrollbar\(\)/, "the middle takes the rest and scrolls");
    A.match(src, /\.id\("cap-keys"\)\.flex_none\(\)/, "the key row keeps its height"); A.match(src, /\.id\("cap-head"\)\.flex_none\(\)/, "and the title row");
    A.match(src, /textScaleOf\(\{ ui: \{ textScale: live \?\? this\.cfg\?\.ui\?\.textScale \} \}, \{ max: BOX_SCALE_MAX \}\)/, "the box's scale goes through the cap"); }

  // Statically: every text_size( in the mod is text_size(t.ts(, in a function or method that has t (a
  // parameter or a const); every theme() a copy draws with is withScale(theme(), …).
  const HEAD = /^(?: {2}(?:async )?(\w+)\(([^)]*)\) \{|export function (\w+)\(([^)]*)\) \{|function (\w+)\(([^)]*)\) \{)/gm;
  let calls = 0;
  for (const f of fs.readdirSync(MOD).filter((x) => x.endsWith(".js"))) {
    const src = fs.readFileSync(path.join(MOD, f), "utf8");
    const all = [...src.matchAll(/text_size\(/g)].length, scaled = [...src.matchAll(/text_size\(t\.ts\(/g)].length;
    calls += all;
    A.equal(scaled, all, `${f}: every text_size( goes through t.ts( (${all - scaled} do not)`);
    if (!scaled) continue;
    const heads = [...src.matchAll(HEAD)];
    heads.forEach((m, i) => {
      const body = src.slice(m.index + m[0].length, i + 1 < heads.length ? heads[i + 1].index : src.length);
      if (!body.includes("t.ts(")) return;
      const params = (m[2] ?? m[4] ?? m[6] ?? "").split(",").map((a) => a.split("=")[0].trim());
      A.ok(params.includes("t") || /\bconst t = /.test(body), `${f}: ${m[1] ?? m[3] ?? m[5]} calls t.ts( with t in scope`);
    });
    for (const m of src.matchAll(/\btheme\(\)/g)) {
      const line = src.slice(src.lastIndexOf("\n", m.index) + 1, src.indexOf("\n", m.index));
      if (/^\s*\/\//.test(line)) continue;
      A.ok(/withScale\(theme\(\), /.test(line), `${f}: theme() drawn through withScale: ${line.trim().slice(0, 80)}`);
    }
  }
  A.ok(calls > 150, `${calls} text sizes in the mod, all scaled`);
  if (fs.existsSync(PANE)) {
    const pane = fs.readFileSync(PANE, "utf8");
    const chip = (pane.match(/^ {2}chip\(t, c, pane\) \{[\s\S]*?^ {2}\}$/m) ?? [""])[0];
    A.ok(chip.includes("const z = chipScale();") && /\.text_size\(sz\(10\.5, z\)\)/.test(chip), "ledgr-pane: the chip's text through its scale (shared(\"ledgr.ui\").textScale)");
    A.ok(!/\.text_size\(\d/.test(chip), "ledgr-pane: no fixed text size in the chip");
    A.equal([...pane.matchAll(/\.text_size\(\d/g)].length, 5, "ledgr-pane: the headers' own five sizes stay Herdr's (the card's 12 and 10.5, the sheet's 12.5, 11 and 10.5)");
    A.match(pane, /shared\("ledgr\.ui"\)\?\.textScale/);
    // Two looks in one mod (Herdr's pane and sheet-pane, 0.1.19), chosen by the layout's own header, the chip in both.
    A.match(pane, /^function paneFrame\(node\) \{/m, "ledgr-pane: paneFrame is Herdr's own");
    A.match(pane, /^function programInk\(theme, background\) \{/m, "ledgr-pane: programInk is Herdr's own");
    A.ok(/paneFrame\(layout\(\)\)\?\.header/.test(pane) && /const sheet = hdr\?\.program_background === true;/.test(pane), "ledgr-pane: the look is chosen by program_background === true on the layout's header");
    A.ok(!/const sheet = [^\n]*\bp\.program_background/.test(pane), "ledgr-pane: not by the pane's live program_background (null on the normal screen)");
    A.ok(/programInk\(base, background\)/.test(pane), "ledgr-pane: the sheet look takes programInk over a program background");
    A.equal([...pane.matchAll(/this\.chip\(/g)].length, 2, "ledgr-pane: the chip is drawn in two places");
    for (const head of ["cardHead", "sheetHead"]) {
      const body = (pane.match(new RegExp(`^ {2}${head}\\([^)]*\\) \\{[\\s\\S]*?^ {2}\\}$`, "m")) ?? [""])[0];
      A.ok(body.includes(".when(Boolean(chip), (el) => el.child(this.chip(t, chip, pane)))"), `ledgr-pane: ${head} draws the chip`);
    }
    A.ok(!/mods\/pane\//.test(pane), "ledgr-pane: no asset path names mods/pane/ (the svgs are its own)");
  }
  A.match(fs.readFileSync(path.join(MOD, "writer.js"), "utf8"), /textScale: textScaleOf\(cfg\)/, "the writer publishes ui.textScale in shared(\"ledgr.ui\")");

  console.log(`OK: settings, ${checks} checks (the scale's clamp, step and half pixels; rows, values and edits (retention.coldDays too); editConfig's compare-and-swap with a stale file; the dialog's controls, commands, demo and closed record; the panel's gear and one dialog at a time; every text size scaled at 160 %${DTS ? "; element methods checked against gpui-kit.d.ts" : ""}), 0 failure(s)`);
} catch (e) {
  console.log(String(e?.stack ?? e).split("\n").slice(0, 8).join("\n"));
  console.log(`FAIL: settings, after ${checks} checks`);
  process.exitCode = 1;
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
