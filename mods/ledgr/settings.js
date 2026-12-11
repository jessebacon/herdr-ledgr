// ledgr settings dialog (2026-11-10, Jesse: "build the settings dialog with text scale"): a centered dialog
// of this mod (props {view: "settings", opener, demo}; the panel's gear, `ledgr.settings` and
// `ledgr.demo-settings` open it with detailing.js settingsSpec, 0.5 × 0.7 of the window) with the choices a
// person changes most, in this order, each with its current value, a control and one line in words
// (words.js SETTING_WORDS): Text scale (ui.textScale, 80 % to 160 %), Threshold (extract.threshold), Asks below
// the threshold (extract.belowThreshold, 2026-12-07: "fold", kept and shown folded, or "drop", not recorded:
// only the Python side acts on it), Who checks a reply for undeclared asks (extract.mode, docs/design/Asks.md 19.6,
// 2026-12-10: a small model, the agent or nobody; only the Python side acts on it; while it shows a small model, its
// line says where the key of the provider extract.provider names is read from, and for one that reads a key the
// command that stores it is drawn under it as code to select, with a copy button: providerKeyOf, keyCommand,
// copyKeyCommand) and, while that row shows the
// agent, What the agent is told (extract.handbackText: the person's own words for the hand-back, else ledgr's, in a
// field that grows with its text; written once typing pauses and when the dialog closes), Who owns the closing
// list (asks.handoff, with instruct_block as the installer writes it), Paste into the prompt, Animations, Fold asks while the agent works (ui.*), Open the panel on new asks (surface.openPanelOnAsks),
// Closed items stay in the list (retention_days, 1 to 30 days, retention 2026-11-19: after that the writer
// moves them under Closed, archived, where they can still be read and reopened), Idle sessions move out of
// store.json (retention.coldDays, retention Phase 2: 0 "never" to 60 days; a session nobody touched that long
// keeps only its record in store.json, its items in ledgr-data/cold/; set to never, every one comes back),
// Branch depth (branch.maxDepth, 0 to 4), Open files with (links.editor, 2026-11-10: open, zed, code, or a
// command of your own typed in its field with shell-style quoting, no shell (links.js splitCommand; an argv
// array is shown quoted, joinCommand), Enter saves; links.js editorValue refuses a shell, an interpreter, a
// program that runs another or a terminal, and the status line says which; the field follows config.json)
// and the Off spaces (spaces.disabled: one switch per space Herdr has, by name, then each off id Herdr no
// longer has, by id, with Drop). The footer names config.json for the rest.
// Its own copy of the mod: a Reader (reader.js) that reads config.json (startReading, and again whenever it
// changes: watchStore) and writes it only through Reader saveConfig (reader.js editConfig, the one
// compare-and-swap writer the panel's space switch and threshold: command use too). Every click writes at once and
// shows at once; a write that finds the file changed under it writes nothing, reads the file again and says
// so. It reads no store.json, posts no spool event, stages nothing, copies to the clipboard only the command that
// stores a small model's key (copyKeyCommand, on its button) and runs no command (bin/tests/test_no_keystrokes.py
// holds it to that).
// One dialog at a time: it writes shared("ledgr.detail") as the detail dialog does (open, then closed, kind
// "settings", no id), so whoever opens one dialog closes the other first (the panel's closeDetail), and its
// closed record gives the list the keyboard back and the panel's status line its last words.
// Esc or a click outside closes it. Commands (this copy takes only these): settings:close,
// settings:scale:<up|down|reset|0.8…1.6>. Demo (props demo): the defaults, fixtures.js DEMO_SPACES and
// DEMO_OFF; a change stays in memory.
import { div, svg } from "gpui-kit";
import { v_flex, h_flex, ScrollHandle, Input, InputState, Textarea, TextareaState, TextView } from "gpui-base";
import { theme, props, shared, setShared, closeOverlay, spaces, focused, home } from "herdr";
import { Reader } from "./reader.js";
import { FORCE_DEMO, DEFAULTS, TEXT_SCALE, textScaleOf, stepScale, withScale, handoffOf, HANDOFF_MODES, disabledSpaces, withSpaceOff, configPath, liveHome,
  RETENTION_DAYS, retentionDays, retentionDaysOf, coldDaysOf, BELOW_THRESHOLD_MODES, belowThresholdOf, EXTRACT_MODES, turnEndOf, LIMITS } from "./config.js";
import { LEVELS, thresholdOf } from "./store.js";
import { maxDepthOf } from "./branch.js";
import { EDITOR_PRESETS, editorOf, editorValue, editorRefusal, editorWords, isPreset } from "./links.js";
import { settingsProps, mergeClosed, focusAfter } from "./detailing.js";
import { DEMO_SPACES, DEMO_OFF } from "./fixtures.js";
import { THRESHOLD_WORDS, BELOW_THRESHOLD_WORDS, BELOW_THRESHOLD_LINES, SETTING_WORDS, scaleWords, savedWords, handoffSavedWords, staleSpaceWords, droppedSpaceWords, NO_SPACES,
  settingsFootWords, SETTINGS_DEMO, EDITOR_PLACEHOLDER, EDITOR_CUSTOM_HINT, editorRefusedWords, daysWords, coldDaysWords,
  TURN_END_WORDS, TURN_END_LINES, turnEndModelLine, keyCommandWords, KEY_COMMAND_TIP, HANDBACK_TEXT, HANDBACK_EMPTY, HANDBACK_RESET, HANDBACK_RESET_OFF,
  handbackCutWords, handbackSavedWords, CODE_WORDS, codeCopiedWords } from "./words.js";
import { ICON, btn, pill, segment, keyHints, iconButton } from "./views.js";
// The caret after a write of a field's text (Detail.md 15): the detail dialog's own reading, pure, kept in detail.js.
import { caretAfter } from "./detail.js";

// The rows, in the dialog's order (words.js SETTING_WORDS has a label and a line for each). Closed items
// stay in the list (retentionDays) sits with the rows about what the list shows.
export const SETTING_KEYS = ["textScale", "threshold", "belowThreshold", "turnEnd", "handbackText", "handoff", "pasteIntoPrompt", "animations", "foldAsksWhileWorking", "openPanelOnAsks", "retentionDays", "coldDays", "maxDepth", "editor", "spaces"];
// Where each lives in config.json.
export const SETTING_PATHS = { textScale: "ui.textScale", threshold: "extract.threshold", belowThreshold: "extract.belowThreshold", turnEnd: "extract.mode",
  handbackText: "extract.handbackText", handoff: "asks.handoff", pasteIntoPrompt: "ui.pasteIntoPrompt",
  animations: "ui.animations", foldAsksWhileWorking: "ui.foldAsksWhileWorking", openPanelOnAsks: "surface.openPanelOnAsks", retentionDays: "retention_days",
  coldDays: "retention.coldDays", maxDepth: "branch.maxDepth", editor: "links.editor", spaces: "spaces.disabled" };
// Branch depth offered here (config.json may hold more by hand; it is shown as it is and stepped back in).
export const DEPTH = { min: 0, max: 4 };
// Days a closed item stays in the list before the writer archives it (retention_days), 1 to 30: the row
// shows and writes config.js retentionDays, the one reading the store's archivable and the writer use too
// (a hand-written 0 or 45 reads as 1 or 30 everywhere, a word or true as the default).
export const RETENTION = RETENTION_DAYS;
export const clampDays = (n) => retentionDays(Number.isFinite(Number(n)) ? Number(n) : RETENTION.min);
export { retentionDaysOf };
// Days a session nobody touched stays in store.json before the writer moves its items to ledgr-data/cold/
// (retention.coldDays, retention Phase 2): 0 ("never": the writer brings every cold session back) to 60 here.
// The row shows config.js coldDaysOf, the reading the writer uses (a hand-written 100 shows as it is, as Branch
// depth does, and steps back into the range; a word, a negative or past 365 reads as the default, 7).
export const COLD_RANGE = { min: 0, max: 60 };
export const clampColdDays = (n) => { const v = Number(n); return !Number.isFinite(v) || v <= 0 ? 0 : Math.min(COLD_RANGE.max, Math.max(1, Math.round(v))); };
export { coldDaysOf };
// The three thresholds, strictest first, as the lane head's menu lists them.
const TH_ORDER = ["blocking", "needed", "optional"];
const BOOLS = new Set(["pasteIntoPrompt", "animations", "foldAsksWhileWorking", "openPanelOnAsks"]);

const objIn = (d, k) => (d[k] = d[k] && typeof d[k] === "object" && !Array.isArray(d[k]) ? d[k] : {});
export const clampDepth = (n) => Math.min(DEPTH.max, Math.max(DEPTH.min, Math.floor(Number(n) || 0)));

// Who checks a reply for undeclared asks (extract.mode, docs/design/Asks.md 19.6): the row shows config.js turnEndOf
// as the value of extract.mode its chip writes (a hand-written "always-model" or a word shows as A small model, as the
// hooks read it).
export const TURN_END_VALUE = Object.freeze({ model: "block-first", agent: "agent", none: "block-only" });

// The small model's provider and its key (2026-12-10, the owner: "does it tell them where to put a key for 'a small
// model'?"), read as the hooks read extract.provider (bin/providers/__init__.py call: the value as an exact name, or
// "anthropic" when it is missing or empty, Python's `or`): {name, key, command}. key: "required" (anthropic: the
// Keychain item, service ledgr, account anthropic, which ledgr_core read_key reads; without it the call fails with "no
// credential"), "optional" (openai-compatible: the item for its account is read when it is stored, for a server that
// needs one), "none" (cli: the claude command on the Claude Code subscription) or "unknown" (any other value: no provider
// of ledgr's takes it; name is then that value as written). command: the command that stores the key (words.js
// keyCommandWords) for a provider that reads one, else null. Whether a key is stored is not known here: the dialog runs
// no process (bin/tests/test_no_keystrokes.py rule 12), so nothing it draws says.
export const PROVIDER_KEYS = Object.freeze({ anthropic: "required", "openai-compatible": "optional", cli: "none" });
export function providerKeyOf(cfg) {
  const v = cfg?.extract?.provider;
  const empty = v === undefined || v === null || v === "" || v === false || v === 0 || (typeof v === "object" && Object.keys(v).length === 0);
  const name = empty ? "anthropic" : v;
  if (typeof name !== "string" || !Object.prototype.hasOwnProperty.call(PROVIDER_KEYS, name)) {
    return { name: typeof name === "string" ? name : String(JSON.stringify(name)), key: "unknown", command: null };
  }
  const key = PROVIDER_KEYS[name];
  return { name, key, command: key === "none" ? null : keyCommandWords(name) };
}

// What the agent is told (extract.handbackText, Asks.md 19.4 and 19.6). The field grows with its text between these row
// counts, then scrolls; a change is handed to saveConfig once typing pauses this long (as an answer's draft is posted,
// Reader typeDraft) and when the dialog closes (release).
export const HANDBACK_FIELD = Object.freeze({ minRows: 3, maxRows: 12 });
export const HANDBACK_PAUSE_MS = 800;
// A text cut at n UTF-16 units, never inside a surrogate pair (the field counts as JavaScript does; the hooks count code
// points, so what is kept here is never cut there).
export function cutAt(s, n) {
  const t = String(s ?? "");
  if (t.length <= n) return t;
  const c = t.charCodeAt(n - 1);
  return t.slice(0, c >= 0xd800 && c <= 0xdbff ? n - 1 : n);
}
// The person's own words for the hand-back, as the hooks take extract.handbackText (bin/lib ledgr_config.py
// handback_text): a string trimmed and cut at LIMITS.handback; "" when there are none (missing, not a string, blank)
// or when they are ledgr's own (words.js HANDBACK_TEXT), which are then not written, so a later wording of ledgr's
// reaches a person who never changed it.
export function handbackOwn(v) {
  if (typeof v !== "string") return "";
  const s = cutAt(v.trim(), LIMITS.handback).trimEnd();
  return s === HANDBACK_TEXT ? "" : s;
}
export const handbackOwnOf = (cfg) => handbackOwn(cfg?.extract?.handbackText);

// The one place this dialog sets the field's text, as detail.js withCaret is the detail dialog's: the text, then the
// caret where detail.js caretAfter says from the text and the caret before (Herdr's set_value puts it at the start:
// Detail.md 15). A state that cannot report or take a selection gets the text alone.
function withCaret(state) {
  return { set_value(text) {
    const now = String(text ?? "");
    let was = null, range = null;
    try { was = String(state.value() ?? ""); range = state.selected_range(); } catch { range = null; }
    state.set_value(now);
    if (range) try { state.set_selected_range(caretAfter(was, now, range)); } catch { /* the text is set; the caret where Herdr left it */ }
  } };
}

// release() runs from the View's close, which hands it no context (main.js close). saveConfig needs one only to start
// its task and to ask for a redraw: this one starts the task at once (release then awaits it: Reader settleConfig) and
// redraws nothing, since the dialog is going.
function closingCx() {
  const cx = { notify() {}, spawn(f) { Promise.resolve().then(() => f(cx)).catch(() => {}); } };
  return cx;
}

// The off-spaces list: every space Herdr has, in its order, by name, with ledgr's state there; then each id
// spaces.disabled names that Herdr no longer has ({stale: true}, shown by id, offered Drop).
export function spaceRows(cfg, live) {
  const off = disabledSpaces(cfg);
  const rows = (Array.isArray(live) ? live : []).filter((sp) => sp && typeof sp.id === "string" && sp.id)
    .sort((a, b) => (Number(a.index) || 0) - (Number(b.index) || 0))
    .map((sp) => ({ id: sp.id, name: String(sp.name || sp.id), off: off.includes(sp.id), stale: false }));
  const known = new Set(rows.map((r) => r.id));
  for (const id of off) if (!known.has(id)) rows.push({ id, name: id, off: true, stale: true });
  return rows;
}

// The rows as shown, from the merged config and Herdr's spaces: {key, path, label, words, value}; Who checks a reply
// also carries `command`, the command that stores the small model's key while the row shows a small model and its
// provider reads a key (providerKeyOf), else null.
export function settingRows(cfg, live) {
  const value = {
    textScale: textScaleOf(cfg),
    threshold: thresholdOf(cfg),
    belowThreshold: belowThresholdOf(cfg),
    turnEnd: TURN_END_VALUE[turnEndOf(cfg)],
    handbackText: handbackOwnOf(cfg),
    handoff: handoffOf(cfg),
    pasteIntoPrompt: cfg?.ui?.pasteIntoPrompt !== false,
    animations: cfg?.ui?.animations !== false,
    foldAsksWhileWorking: cfg?.ui?.foldAsksWhileWorking === true,
    openPanelOnAsks: cfg?.surface?.openPanelOnAsks === true,
    retentionDays: retentionDaysOf(cfg),
    coldDays: coldDaysOf(cfg),
    maxDepth: maxDepthOf(cfg),
    editor: editorOf(cfg),
    spaces: spaceRows(cfg, live),
  };
  // Asks below the threshold and Who checks a reply: each line says what the value it shows does (the other rows'
  // lines are fixed); a small model's line, also where its provider's key is read from. What the agent is told is a
  // row only while Who checks a reply shows the agent.
  const model = value.turnEnd === "block-first", prov = providerKeyOf(cfg);
  const words = (key) => (key === "belowThreshold" ? BELOW_THRESHOLD_LINES[value.belowThreshold]
    : key === "turnEnd" ? (model ? turnEndModelLine(prov.name) : TURN_END_LINES[value.turnEnd]) : SETTING_WORDS[key][1]);
  return SETTING_KEYS.filter((key) => key !== "handbackText" || value.turnEnd === "agent")
    .map((key) => ({ key, path: SETTING_PATHS[key], label: SETTING_WORDS[key][0], words: words(key), value: value[key],
      ...(key === "turnEnd" ? { command: model ? prov.command : null } : {}) }));
}

// The change to config.json that gives one row a value (an `edit(d)` for editConfig), or null for a value
// that row does not take. Spaces: {id, off} switches ledgr off (or on) there, {id, drop: true} drops a
// stale id. The closing list writes instruct_block with it, as the installer does (prose: false).
export function editFor(key, value) {
  if (key === "textScale") {
    const v = Number(value);
    return Number.isFinite(v) ? (d) => { objIn(d, "ui").textScale = textScaleOf({ ui: { textScale: v } }); } : null;
  }
  if (key === "threshold") return LEVELS.includes(value) ? (d) => { objIn(d, "extract").threshold = value; } : null;
  // extract.belowThreshold: "fold" or "drop", written inside `extract`, every other key of it kept.
  if (key === "belowThreshold") return BELOW_THRESHOLD_MODES.includes(value) ? (d) => { objIn(d, "extract").belowThreshold = value; } : null;
  // extract.mode: block-first, agent or block-only, written inside `extract`, every other key of it kept.
  if (key === "turnEnd") return EXTRACT_MODES.includes(value) ? (d) => { objIn(d, "extract").mode = value; } : null;
  // extract.handbackText: the person's own words (handbackOwn: trimmed, cut at LIMITS.handback), written inside
  // `extract`; ledgr's words, nothing or null take the key out (an `extract` that is not an object is left as it is).
  if (key === "handbackText") {
    if (typeof value !== "string" && value !== null) return null;
    const own = handbackOwn(value);
    if (own) return (d) => { objIn(d, "extract").handbackText = own; };
    return (d) => { const ex = d.extract; if (ex && typeof ex === "object" && !Array.isArray(ex)) delete ex.handbackText; };
  }
  if (key === "handoff") return HANDOFF_MODES.includes(value) ? (d) => { objIn(d, "asks").handoff = value; d.instruct_block = value !== "prose"; } : null;
  if (BOOLS.has(key)) {
    if (typeof value !== "boolean") return null;
    return key === "openPanelOnAsks" ? (d) => { objIn(d, "surface").openPanelOnAsks = value; } : (d) => { objIn(d, "ui")[key] = value; };
  }
  if (key === "maxDepth") return Number.isFinite(Number(value)) ? (d) => { objIn(d, "branch").maxDepth = clampDepth(value); } : null;
  if (key === "retentionDays") {
    const v = typeof value === "number" ? value : typeof value === "string" && value.trim() ? Number(value) : NaN;
    return Number.isFinite(v) ? (d) => { d.retention_days = clampDays(v); } : null;
  }
  // retention.coldDays: a number (or a numeric string), clamped to 0..60; retention.turns and the rest kept.
  if (key === "coldDays") {
    const v = typeof value === "number" ? value : typeof value === "string" && value.trim() ? Number(value) : NaN;
    return Number.isFinite(v) ? (d) => { objIn(d, "retention").coldDays = clampColdDays(v); } : null;
  }
  if (key === "editor") { const v = editorValue(value); return v === null ? null : (d) => { objIn(d, "links").editor = v; }; }
  if (key === "spaces") {
    const id = typeof value?.id === "string" && value.id ? value.id : null;
    if (!id) return null;
    if (value.drop === true) return (d) => { objIn(d, "spaces").disabled = disabledSpaces(d).filter((x) => x !== id); };
    return (d) => { objIn(d, "spaces").disabled = withSpaceOff(d, id, value.off === true); };
  }
  return null;
}

// The same change on a copy of the shown config (the dialog shows it at once; the next click starts from it).
export function applyEdit(cfg, edit) {
  const next = JSON.parse(JSON.stringify(cfg ?? DEFAULTS));
  edit(next);
  return next;
}

// What the status line says once a row's value is saved.
export function savedLine(key, value, name = null) {
  const label = SETTING_WORDS[key]?.[0] ?? key, path = SETTING_PATHS[key] ?? key;
  if (key === "textScale") return savedWords(label, scaleWords(textScaleOf({ ui: { textScale: value } })), path);
  if (key === "threshold") return savedWords(label, THRESHOLD_WORDS[value] ?? value, path);
  if (key === "belowThreshold") return savedWords(label, BELOW_THRESHOLD_WORDS[value] ?? value, path);
  if (key === "turnEnd") return savedWords(label, TURN_END_WORDS[value] ?? value, path);
  if (key === "handbackText") return handbackSavedWords(Boolean(handbackOwn(value)));
  if (key === "handoff") return handoffSavedWords(value);
  if (BOOLS.has(key)) return savedWords(label, value ? "on" : "off", path);
  if (key === "maxDepth") { const n = clampDepth(value); return savedWords(label, n === 0 ? "0 (Branch is off)" : String(n), path); }
  if (key === "retentionDays") return savedWords(label, daysWords(clampDays(value)), path);
  if (key === "coldDays") { const n = clampColdDays(value); return savedWords(label, n === 0 ? "never (the writer brings every older session back)" : `after ${daysWords(n)}`, path); }
  if (key === "editor") return savedWords(label, editorWords(editorValue(value) ?? value), path);
  if (key === "spaces") {
    if (value?.drop) return droppedSpaceWords(value.id);
    return value?.off ? `ledgr is off in ${name ?? "that space"}: no chips, no ⌘J, no instruction or extraction for its agents. Their items are kept.`
      : `ledgr is on in ${name ?? "that space"} again.`;
  }
  return savedWords(label, String(value), path);
}

// The config the demo shows: the defaults, with ledgr off in the second demo space and in one Herdr no
// longer has.
export const demoConfig = () => ({ ...JSON.parse(JSON.stringify(DEFAULTS)), spaces: { disabled: [...DEMO_OFF] }, _source: "demo" });

export class Settings extends Reader {
  constructor(view, cx) {
    const raw = props() ?? {};
    const p = settingsProps(raw);
    super(cx, { demo: FORCE_DEMO || (p.ok && p.demo) });
    this.view = view;
    this.p = p;
    this.overlay = p.ok ? p.overlay : typeof raw.overlay === "string" ? raw.overlay : null;
    this.keys = cx.focus_handle();
    this.scroll = ScrollHandle.new();
    this.closedBy = null;          // "esc": the closed record gives the list the keyboard back (focusAfter)
    this.released = false;
    if (this.demo) this.cfg = demoConfig();
    // Open files with: the field for a command of your own (made here, never in render); Enter saves it.
    this.editorInput = InputState.new({ placeholder: EDITOR_PLACEHOLDER, value: "" });
    this.editorShown = undefined;  // the links.editor the field last showed (showEditor): typing survives other changes
    this.editorInput.on("submit", (_e, cx) => this.setEditor(this.editorInput.value(), cx));
    this.showEditor();
    // What the agent is told (Asks.md 19.6): the field, made here (never in render) whatever the mode and drawn only
    // while Who checks a reply shows the agent. hbText: its text as last seen (render reads it, not the state);
    // hbShown: the person's words in config.json the field last showed or handed to a write (showHandback follows
    // config.json only when they changed since); hbTyped: {text, seq}, typed and not yet handed to saveConfig
    // (flushHandback); hbWriting: its writes not yet settled (config.json read back meanwhile leaves the field alone).
    this.hbInput = TextareaState.new({ placeholder: HANDBACK_EMPTY, value: "", rows: HANDBACK_FIELD.minRows });
    try { this.hbInput.set_auto_grow(HANDBACK_FIELD.minRows, HANDBACK_FIELD.maxRows); } catch { /* it keeps its least rows, and scrolls */ }
    this.hbText = "";
    this.hbShown = undefined;
    this.hbTyped = null;
    this.hbSeq = 0;
    this.hbWriting = 0;
    this.hbInput.on("change", (_e, cx) => this.typeHandback(cx));
    this.showHandback();
    if (!p.ok) return;
    cx.spawn(async (cx) => this.start(cx));
  }

  // It reads config.json (Reader startReading and watchStore), never store.json.
  async reload() { return false; }

  async start(cx) {
    if (this.demo) this.inApp = await liveHome();
    else await this.startReading(cx);
    this.showEditor();
    this.showHandback();
    if (this.inApp) this.writeOpen();
    const pick = (late) => { if (this.released || (late && this.keys.is_focused())) return; try { this.keys.focus(); } catch { /* clicks still work */ } };
    cx.timer.after(0, () => pick(false));
    cx.timer.after(400, () => pick(true));
    cx.notify();
  }

  // shared("ledgr.detail").open names this dialog (kind "settings", no id): the panel closes it before it
  // opens a detail dialog, and the other way round. The closed record already there stays.
  writeOpen() {
    if (!this.inApp || !this.overlay) return;
    const cur = shared("ledgr.detail");
    setShared("ledgr.detail", { open: { overlay: this.overlay, opener: this.p.opener ?? null, session: null, kind: "settings", id: null, at: Date.now() },
      closed: cur && typeof cur === "object" ? cur.closed ?? null : null });
  }

  close() {
    if (this.overlay) closeOverlay(this.overlay);
  }

  // From the View's close (Esc, a click outside): the writes still queued go first (Reader settleConfig),
  // then the closed record (its last words for the panel's status line; Esc gives the list the keyboard).
  // Words typed in the field inside their pause go first, through saveConfig as every change does (the demo saves
  // nothing).
  async release() {
    if (this.released) return;
    this.released = true;
    if (!this.demo) try { this.flushHandback(closingCx()); } catch { /* closing */ }
    try { await this.settleConfig(); } catch { /* closing */ }
    if (this.inApp && this.p.ok) {
      const mine = { overlay: this.overlay, opener: this.p.opener ?? null, session: null, kind: "settings", id: null, at: Date.now(),
        flash: this.flash || null, focus: focusAfter(this.closedBy), terminal: null, drafts: {} };
      try { setShared("ledgr.detail", mergeClosed(shared("ledgr.detail"), mine)); } catch { /* closing */ }
    }
  }

  // ── commands (this copy takes only its own) ──────────────────────────
  command(c, cx) {
    if (!this.p.ok || this.released || typeof c !== "string") return;
    if (c === "settings:close") { this.closedBy = "esc"; this.close(); return; }
    if (c.startsWith("settings:scale:")) {
      const v = c.slice("settings:scale:".length), cur = textScaleOf(this.cfg);
      const next = v === "up" ? stepScale(cur, 1) : v === "down" ? stepScale(cur, -1) : v === "reset" ? TEXT_SCALE.def : Number(v);
      if (Number.isFinite(next) && v !== "") this.set("textScale", next, cx); else this.flash = `No text scale ${v}: up, down, reset or ${TEXT_SCALE.min} to ${TEXT_SCALE.max}.`;
    }
  }

  // ── changing a value ─────────────────────────────────────────────────
  // One row's new value: shown at once, written through Reader saveConfig (the demo keeps it in memory). after(written,
  // cx), when given, once the write is done or failed (saveConfig's own).
  set(key, value, cx, name = null, after = null) {
    const edit = editFor(key, value);
    if (!edit) return;
    this.cfg = applyEdit(this.cfg, edit);
    if (key === "editor") this.showEditor();
    const words = savedLine(key, value, name);
    if (this.demo) { this.flash = `(demo) ${words} Not saved.`; cx.notify(); return; }
    this.saveConfig(edit, words, `${SETTING_WORDS[key]?.[0] ?? key} not saved`, cx, after);
  }

  // The field shows the custom command when links.editor is one (a preset leaves it empty), quoted so it
  // reads back as the same argv (links.js editorWords). Only when links.editor changed since the field last
  // showed it (a preset clicked, Enter, config.json edited by hand), so typing survives other rows' clicks.
  showEditor() {
    const v = editorOf(this.cfg), key = JSON.stringify(v);
    if (key === this.editorShown) return;
    this.editorShown = key;
    try { this.editorInput?.set_value(isPreset(v) ? "" : editorWords(v)); } catch { /* the field keeps its text */ }
  }

  // config.json changed (the watcher, or this dialog's own write): the fields follow links.editor and
  // extract.handbackText.
  onConfig(_cx) { this.showEditor(); this.showHandback(); }

  // ── What the agent is told (extract.handbackText, Asks.md 19.6) ──────
  // The field follows config.json: the person's words, or ledgr's when there are none (handbackOwnOf); only when they
  // changed since the field last showed or wrote them (a hand edit, another copy, a write that failed and read the
  // file again while nothing waits), never over words typed and not yet written or being written. Every set keeps the
  // caret (withCaret).
  showHandback() {
    if (!this.hbInput || this.hbTyped || this.hbWriting) return;
    const own = handbackOwnOf(this.cfg), key = JSON.stringify(own);
    if (key === this.hbShown) return;
    this.hbShown = key;
    const text = own || HANDBACK_TEXT;
    if (text === this.hbText) return;
    this.hbText = text;
    try { withCaret(this.hbInput).set_value(text); } catch { /* the field keeps its text */ }
  }

  // A change in the field: cut at LIMITS.handback (the status line says so), then handed to saveConfig once typing has
  // paused HANDBACK_PAUSE_MS (a later change starts the pause again). A set of ours echoing back changes nothing.
  typeHandback(cx) {
    let text = "";
    try { text = String(this.hbInput.value() ?? ""); } catch { return; }
    if (text === this.hbText) return;
    if (text.length > LIMITS.handback) {
      text = cutAt(text, LIMITS.handback);
      this.hbText = text;
      try { withCaret(this.hbInput).set_value(text); } catch { /* the cut is still what is written */ }
      this.flash = handbackCutWords(LIMITS.handback);
    }
    this.hbText = text;
    const seq = ++this.hbSeq;
    this.hbTyped = { text, seq };
    cx.timer.after(HANDBACK_PAUSE_MS, (cx) => { if (this.hbTyped?.seq === seq) this.flushHandback(cx); });
    cx.notify();
  }

  // The field's words handed to saveConfig (Reader: the one compare-and-swap writer of config.json), once typing
  // pauses, at the icon button and when the dialog closes (release, with closingCx), unless config.json holds them
  // already (nothing written then). The person's own words are written; ledgr's or none take the key out (editFor).
  // A write that fails keeps the field's text and leaves it waiting, so the next pause or the close writes it again.
  // true when a write was asked for.
  flushHandback(cx) {
    const typed = this.hbTyped;
    if (!typed) return false;
    this.hbTyped = null;
    const own = handbackOwn(typed.text);
    if (own === handbackOwnOf(this.cfg)) return false;
    this.hbShown = JSON.stringify(own);
    if (this.demo) { this.set("handbackText", typed.text, cx); return true; }
    this.hbWriting++;
    this.set("handbackText", typed.text, cx, null, (written) => {
      this.hbWriting = Math.max(0, this.hbWriting - 1);
      if (!written && !this.hbTyped) this.hbTyped = { text: this.hbText, seq: ++this.hbSeq };
    });
    return true;
  }

  // The icon button: ledgr's words back in the field (the caret kept) and written at once (the key taken out).
  resetHandback(cx) {
    this.hbText = HANDBACK_TEXT;
    try { withCaret(this.hbInput).set_value(HANDBACK_TEXT); } catch { /* still written */ }
    this.hbTyped = { text: HANDBACK_TEXT, seq: ++this.hbSeq };
    this.flushHandback(cx);
    cx.notify();
  }

  // Enter in the field: the typed command, when links.js editorValue takes it (empty: back to open); else
  // the status line says why (links.js editorRefusal).
  setEditor(text, cx) {
    if (editorValue(text) === null) { this.flash = editorRefusedWords(text, editorRefusal(text)); cx.notify(); return; }
    this.set("editor", text, cx);
    cx.notify();
  }

  // The spaces Herdr has now (the demo's own).
  liveSpaces() {
    if (this.demo) return DEMO_SPACES;
    try { return spaces() ?? []; } catch { return []; }
  }

  // config.json as a person finds it: under ~ when it is.
  pathWords() {
    const p = configPath();
    let h = "";
    try { h = String(home() ?? ""); } catch { /* none */ }
    return h && p.startsWith(`${h}/`) ? `~${p.slice(h.length)}` : p;
  }

  // ── render ───────────────────────────────────────────────────────────
  render(cx) {
    this.rcx = cx;
    const t = withScale(theme(), textScaleOf(this.cfg));
    const root = v_flex().id("ledgr-settings").track_focus(this.keys)
      .on_key_down((e, cx) => {
        if ((e?.keystroke ?? e?.key) !== "escape") return;
        this.closedBy = "esc";
        this.close();
        cx.stop_propagation();
      })
      .size_full().min_h(0).bg(t.popover).text_color(t.foreground).text_size(t.ts(12.5));
    if (!this.p.ok) return root.child(this.header(t)).child(div().id("st-nothing").px(18).py(14).text_size(t.ts(12.5)).text_color(t.muted).child(`Nothing to show (${this.p.error}).`));
    const rows = settingRows(this.cfg, this.liveSpaces());
    return root
      .child(this.header(t))
      .child(v_flex().id("st-body").flex_1().min_h(0).overflow_y_scrollbar().track_scroll(this.scroll).px(18).py(12).gap(16)
        .children(rows.map((r) => this.row(t, r))))
      .child(this.footer(t));
  }

  header(t) {
    return h_flex().id("st-head").h(t.ts(44)).flex_none().px(16).gap(8).items_center().border_b(1).border_color(t.border)
      .child(svg(ICON("settings")).size(13).flex_none().text_color(t.accent))
      .child(div().flex_none().font_semibold().text_size(t.ts(13)).child("ledgr settings"))
      .when(this.demo, (el) => el.child(pill(t, "demo", t.accent)))
      .child(div().flex_1())
      .child(div().id("st-esc").flex_none().px(5).rounded(4).text_size(t.ts(11)).text_color(t.dim).cursor_pointer().hover((x) => x.bg(t.hover).text_color(t.foreground))
        .tooltip("Close (Esc)").on_click((_e, cx) => { cx.stop_propagation(); this.closedBy = "esc"; this.close(); }).child("Esc"));
  }

  // One row: its label and control on one line (wrapping when narrow), its line in words below; the off
  // spaces list one line per space under that.
  row(t, r) {
    if (r.key === "handbackText") return this.handbackRow(t, r);
    const el = v_flex().id(`st-row-${r.key}`).flex_none().gap(5)
      .child(h_flex().flex_wrap().gap(10).items_center()
        .child(div().flex_1().min_w(160).font_semibold().text_size(t.ts(12.5)).child(r.label))
        .when(r.key !== "spaces", (x) => x.child(this.control(t, r))))
      .child(div().text_size(t.ts(11)).text_color(t.dim).child(r.words))
      .when(Boolean(r.command), (x) => x.child(this.keyCommand(t, r.command)))
      .when(r.key === "editor", (x) => x.child(div().id("st-editor-hint").text_size(t.ts(10.5)).text_color(t.dim)
        .child(isPreset(r.value) ? EDITOR_CUSTOM_HINT : `Now your own: ${editorWords(r.value)}. ${EDITOR_CUSTOM_HINT}`)));
    return r.key === "spaces" ? el.child(this.spacesList(t, r.value)) : el;
  }

  // A small model's key (2026-12-10): under its line, the command that stores it (settingRows' `command`), as code the
  // person can select, in a TextView as the detail dialog's reading text is (Herdr's own selection copies it); its
  // tooltip says what it does and that ./install.sh --check says whether a key is stored. Beside it the copy button
  // (the owner, the same day: the icon a fenced block's has, words.js CODE_WORDS.copy its tooltip and accessible name,
  // no word on the surface), whose click is copyKeyCommand. The dialog cannot see the Keychain, so it never says
  // whether a key is there. cmd is words.js keyCommandWords of a provider's name, never typed text.
  keyCommand(t, cmd) {
    return h_flex().id("st-key-command-row").w_full().min_w(0).gap(4).items_start()
      .child(div().id("st-key-command").flex_1().min_w(0).text_size(t.ts(11)).text_color(t.foreground).tooltip(KEY_COMMAND_TIP)
        .child(TextView.markdown("st-key-command-md", `\`${cmd}\``).selectable(true)))
      .child(iconButton(t, "st-key-command-copy", "copy", (_e, cx) => this.copyKeyCommand(cx), { size: 24, bare: true, word: CODE_WORDS.copy }));
  }

  // The one thing this dialog puts on the clipboard (bin/tests/test_no_keystrokes.py rule 12, relaxed for it alone): the
  // command that stores the configured provider's key, built here from words.js keyCommandWords and the provider
  // config.json names (providerKeyOf), nothing typed or read; none when that provider reads no key. The status line says
  // so as the detail dialog's copy of code does (words.js codeCopiedWords, "(demo) " first in the demo).
  copyKeyCommand(cx) {
    const prov = providerKeyOf(this.cfg);
    if (!prov.command) return;
    cx.write_to_clipboard(keyCommandWords(prov.name));
    this.flash = `${this.demo ? "(demo) " : ""}${codeCopiedWords(keyCommandWords(prov.name))}`;
    cx.notify();
  }

  // What the agent is told: its label; the field the row's width, outlined in the accent colour while it holds words of
  // the person's own, the icon button that puts ledgr's words back inside its frame (as the answer field's icons are;
  // off while the field holds them, its tooltip saying so); the line under it.
  handbackRow(t, r) {
    const text = this.hbText, own = Boolean(handbackOwn(text)), ledgrs = text.trim() === HANDBACK_TEXT;
    return v_flex().id(`st-row-${r.key}`).flex_none().gap(5)
      .child(h_flex().gap(10).items_center()
        .child(div().flex_1().min_w(160).font_semibold().text_size(t.ts(12.5)).child(r.label)))
      .child(h_flex().id("st-handback-box").w_full().min_w(0).items_start().gap(6).pl(8).pr(3).py(3).rounded(6).border_1()
        .border_color(own ? t.accent : t.input).bg(t.background)
        .child(Textarea.new(this.hbInput).flex_1().min_w(0).text_size(t.ts(11.5)).text_color(t.foreground))
        .child(iconButton(t, "st-handback-reset", "reset", (_e, cx) => this.resetHandback(cx),
          { size: 24, bare: true, word: HANDBACK_RESET, tip: ledgrs ? HANDBACK_RESET_OFF : HANDBACK_RESET, disabled: ledgrs })))
      .child(div().text_size(t.ts(11)).text_color(t.dim).child(r.words));
  }

  control(t, r) {
    const seg = (id, label, on, value, tip) => segment(t, `st-${r.key}-${id}`, label, on, (_e, cx) => { if (!on) this.set(r.key, value, cx); cx.notify(); }, { tip });
    const group = (kids) => h_flex().id(`st-ctl-${r.key}`).flex_none().flex_wrap().gap(4).items_center().children(kids);
    if (r.key === "textScale") {
      const v = r.value;
      return group([
        btn(t, "st-scale-down", "−", (_e, cx) => this.set("textScale", stepScale(v, -1), cx), { disabled: v <= TEXT_SCALE.min, tip: `Smaller (down to ${scaleWords(TEXT_SCALE.min)})` }),
        div().id("st-scale-value").flex_none().min_w(t.ts(44)).flex().justify_center().text_size(t.ts(12)).font_semibold().text_color(t.accent).child(scaleWords(v)),
        btn(t, "st-scale-up", "+", (_e, cx) => this.set("textScale", stepScale(v, 1), cx), { disabled: v >= TEXT_SCALE.max, tip: `Larger (up to ${scaleWords(TEXT_SCALE.max)})` }),
        btn(t, "st-scale-reset", scaleWords(TEXT_SCALE.def), (_e, cx) => this.set("textScale", TEXT_SCALE.def, cx), { disabled: v === TEXT_SCALE.def, tip: "Back to the default size" }),
      ]);
    }
    if (r.key === "threshold") return group(TH_ORDER.map((lv) => seg(lv, THRESHOLD_WORDS[lv], r.value === lv, lv, `extract.threshold "${lv}"`)));
    if (r.key === "belowThreshold") return group(BELOW_THRESHOLD_MODES.map((m) => seg(m, BELOW_THRESHOLD_WORDS[m], r.value === m, m, `extract.belowThreshold "${m}"`)));
    if (r.key === "turnEnd") return group(EXTRACT_MODES.map((m) => seg(m, TURN_END_WORDS[m], r.value === m, m, `extract.mode "${m}"`)));
    if (r.key === "handoff") return group(HANDOFF_MODES.map((m) => seg(m, m, r.value === m, m, `asks.handoff "${m}"`)));
    if (BOOLS.has(r.key)) return group([seg("on", "on", r.value === true, true, `${r.path} true`), seg("off", "off", r.value === false, false, `${r.path} false`)]);
    if (r.key === "maxDepth") {
      const n = r.value;
      return group([
        btn(t, "st-depth-down", "−", (_e, cx) => this.set("maxDepth", Math.min(DEPTH.max, n) - 1, cx), { disabled: n <= DEPTH.min, tip: "Shallower" }),
        div().id("st-depth-value").flex_none().min_w(t.ts(44)).flex().justify_center().text_size(t.ts(12)).font_semibold().text_color(n ? t.accent : t.dim).child(n ? String(n) : "0 (off)"),
        btn(t, "st-depth-up", "+", (_e, cx) => this.set("maxDepth", n + 1, cx), { disabled: n >= DEPTH.max, tip: `Deeper (up to ${DEPTH.max} here)` }),
      ]);
    }
    if (r.key === "retentionDays") {
      const n = r.value;
      return group([
        btn(t, "st-days-down", "−", (_e, cx) => this.set("retentionDays", Math.min(RETENTION.max, n) - 1, cx), { disabled: n <= RETENTION.min, tip: `Fewer days (down to ${RETENTION.min})` }),
        div().id("st-days-value").flex_none().min_w(t.ts(56)).flex().justify_center().text_size(t.ts(12)).font_semibold().text_color(t.accent).child(daysWords(n)),
        btn(t, "st-days-up", "+", (_e, cx) => this.set("retentionDays", n + 1, cx), { disabled: n >= RETENTION.max, tip: `More days (up to ${RETENTION.max} here)` }),
      ]);
    }
    if (r.key === "coldDays") {
      const n = r.value;
      return group([
        btn(t, "st-cold-down", "−", (_e, cx) => this.set("coldDays", Math.min(COLD_RANGE.max, n) - 1, cx), { disabled: n <= COLD_RANGE.min, tip: "Fewer days (0: never, and every older session comes back)" }),
        div().id("st-cold-value").flex_none().min_w(t.ts(56)).flex().justify_center().text_size(t.ts(12)).font_semibold().text_color(n ? t.accent : t.dim).child(coldDaysWords(n)),
        btn(t, "st-cold-up", "+", (_e, cx) => this.set("coldDays", n + 1, cx), { disabled: n >= COLD_RANGE.max, tip: `More days (up to ${COLD_RANGE.max} here)` }),
      ]);
    }
    if (r.key === "editor") {
      const custom = !isPreset(r.value);
      return group([
        ...EDITOR_PRESETS.map((m) => seg(m, m, r.value === m, m, `links.editor "${m}"`)),
        h_flex().id("st-editor-box").flex_none().w(t.ts(220)).h(t.ts(24)).px(6).items_center().rounded(6).border_1()
          .border_color(custom ? t.accent : t.input).bg(t.background)
          .child(Input.new(this.editorInput).flex_1().h_full().text_size(t.ts(11.5)).text_color(t.foreground)),
      ]);
    }
    return div();
  }

  // One line per space: its name ("this space" for the focused pane's), and on | off for ledgr there; an off
  // id Herdr no longer has, by id, with Drop.
  spacesList(t, list) {
    if (!list.length) return div().id("st-spaces-none").text_size(t.ts(11.5)).text_color(t.dim).child(NO_SPACES);
    let here = null;
    try { here = this.demo ? DEMO_SPACES[0].id : focused()?.space ?? null; } catch { /* none */ }
    return v_flex().id("st-spaces").gap(2).children(list.map((sp) => {
      const line = h_flex().id(`st-space-${sp.id}`).flex_none().h(t.ts(28)).px(8).gap(8).items_center().rounded(6).hover((x) => x.bg(t.hover))
        .child(div().flex_1().min_w(0).truncate().text_size(t.ts(12)).text_color(sp.stale ? t.dim : t.foreground).child(sp.stale ? staleSpaceWords(sp.id) : sp.name))
        .when(sp.id === here, (x) => x.child(div().flex_none().text_size(t.ts(10.5)).text_color(t.dim).child("this space")));
      if (sp.stale) return line.child(btn(t, `st-drop-${sp.id}`, "Drop", (_e, cx) => this.set("spaces", { id: sp.id, drop: true }, cx), { tip: `Take ${sp.id} out of spaces.disabled` }));
      const sw = (on) => segment(t, `st-space-${on ? "on" : "off"}-${sp.id}`, on ? "on" : "off", on ? !sp.off : sp.off,
        (_e, cx) => { if (on === sp.off) this.set("spaces", { id: sp.id, off: !on }, cx, sp.name); cx.notify(); },
        { tip: on ? `ledgr on in ${sp.name}` : `ledgr off in ${sp.name}: no chips, no ⌘J, no instruction or extraction; items kept` });
      return line.child(h_flex().flex_none().gap(4).child(sw(true)).child(sw(false)));
    }));
  }

  footer(t) {
    return v_flex().id("st-foot").flex_none().border_t(1).border_color(t.border).px(16).py(8).gap(6)
      .when(Boolean(this.flash) || this.demo, (el) => el.child(div().id("st-flash").text_size(t.ts(11)).text_color(t.muted).child(this.flash || SETTINGS_DEMO)))
      .child(h_flex().gap(10).items_center()
        .child(div().id("st-path").flex_1().min_w(0).text_size(t.ts(11)).text_color(t.dim).child(settingsFootWords(this.pathWords())))
        .child(keyHints(t, [["Esc", "close"]])));
  }
}
