// ledgr asks: the regression corpus, deterministic layer (docs/design/Asks.md 10.1). One case per file,
// mods/ledgr/fixtures/corpus/<case>.json; fixtures/corpus/at.json ({"at": N}) is the number of the last commit
// of the plan (Asks.md 11) built. A case with green_from <= at must pass, one with green_from > at must fail.
//   node tests/test_corpus.mjs [--at N] [--verbose] [case…]        (tests/test-corpus.sh; from mods/ledgr/bin)
// Last line: "corpus: 23 cases at 1: 0 passing, 23 failing as expected", or "corpus: FAILED at 1: <case>: <first
// difference>" and exit 1 when a case is on the wrong side of `at` (or the harness itself broke on it).
//
// What runs, per case, on a scratch ledgr-data of its own (a temp folder, removed at the end; nothing under the
// live Herdr home is read or written, and no model or Keychain is reached):
//   - the real store.js, with this runner as its writer: spool files in name order, apply, then store.json and
//     snapshot.json written from toText() and snapshot(now), then the unlink, on a 10 ms timer, so a tool call's
//     wait for the writer ends; and the real listing.js (laneOf). Both from a scratch copy of the mod's modules
//     with a stub `herdr`.
//   - the real MCP server (bin/mcp/ledgr_mcp.py) over stdio, its terminal mapped (terminals/<t>.json) to the
//     case's session and owned by this process's pid, the map's turn moved at every prompt as the hooks move it.
//   - the real Stop path: corpus_extract.py writes the turn files (ledgr_map.write_turn) and `pending`, then runs
//     claude_extract.hook_mode itself (ledgr_extract.extract(), the `stop` and `asks` events, and whatever else
//     that adapter does at a Stop), with providers.call replaced by the case's scripted extractor output and the
//     transcript lookup by a fixed message uuid. Python always runs as python3 -I -B.
//
// A case: {v, name, about, green_from, threshold, handoff, below_threshold, given, steps, expect, live}.
//   below_threshold: config.json's extract.belowThreshold ("fold" or "drop", Asks.md 13), written only when given.
//   given: {turn, next: {A}, items, archive}. The session's turn and handle counter; items in a compact form the
//     runner fills to the shape store.js saves: {handle, text, kind="do", level="needed", status="open",
//     origin="tool", turn, created_turn=turn, summary?, options?, recommended?, quote?, promoted?, answer?,
//     answered_turn?, resolved_by?, resolved_turn?, dismissed_by?}; `archive` the same, written as one
//     archive/<safe sid>/items-<ms>-c0rpus.jsonl (the session's `archived` count set to match).
//   steps, in order:
//     prompt     a `prompt` event (the session's turn plus one, prompt_head = text, refs as given, else none; `notes`
//                and `noted` passed into it only when the step gives them)
//     reply      the Stop: turn files, pending, stop, asks (corpus_extract.py); `extractor` is what the fake
//                model returns when called (null: no asks); `model_called` (true | false) is checked when given;
//                "bang": true is a `!` reply: no prompt before it, the same turn
//     declare, resolve, open_asks   the MCP tools (`items`; `handles`, `note`); `expect` is a partial match on
//                structuredContent: an object's keys given must match, an array matches one of the same length
//                whose elements match the expected ones in any order, anything else is equal
//     act        the person's act: {handle, action, arg}
//     note       corpus_extract.py returns ledgr_extract.unconfirmed_note(sid); `expect`: the handles it names
//     clock      {advance_h}: moves the runner's clock (it stamps the runner's events and is snapshot()'s and
//                laneOf's now)
//     check      `expect` as the case's own, at that point (this runner's addition: what the case's table says
//                holds between two turns, such as "not counted, no chip")
//     config     {extract}: these keys merged into config.json's `extract`; the store keeps its threshold (a writer
//                that has not re-read the file)
//     any step   "unchanged": [handles]: each item's JSON in the store is byte for byte what it was before
//   expect: ledger, open_asks, panel, chip; only the keys given are checked.
//     ledger     the session's agent asks, exactly these handles; per row only the keys given, derived from the raw
//                item and functions every commit has: origin (tool, extract_block: declared; extract_model:
//                extracted), level (levelOf; null for an item with a levelHint and no level), state (resolved or
//                dismissed: closed; deferred, answered; rejoin_pending: rejoining; unconfirmed; open or none: an
//                agent ask isSuggestion at the threshold is a suggestion, else open), counted (store.counts), text,
//                summary, turn (the anchor's), created_turn, how (resolved: resolvedBy agent, answer or branch,
//                else person; dismissed: dismissedBy lapse: lapsed, clear: cleared, else dismissed), raised_from
//                (the handle the item's repeatOf names), options and recommended (the item's labels, [] and null
//                when it has none), leads_to (the item's leadsTo, Asks.md 16; null when it has none), checklist (the
//                item's checklist, Asks.md 17; null when it has none), checklist_types (the item's checklistTypes,
//                Asks.md 22; null when it has none)
//     open_asks  {counted, unconfirmed, closed}: handles. A row of `open` counts by its `counted`, else when its
//                status is open and suggestion is false; closed is the handles of `closed` and of `dismissed`; an
//                array the result lacks reads as empty
//     panel      a lane name ("asks", "below", "unconfirmed", "older", "closed", …): the handles of the session's items
//                that listing.js laneOf puts there ("below" since 2026-12-10, docs/design/Detail.md 19: the asks
//                below the threshold that placeOf keeps in ASKED OF YOU, drawn in one fold of their own, not on the
//                list); count and blocking: the asks lane's items that store.counts, and the blocking ones among them
//                (as panel.js draws the lane head and its cards)
//     chip       store.chips(now) for the session's terminal (a, b, q; none: zero)
//   From at 7 every case also asserts that the panel's counted handles, the chip and open_asks agree.
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const MOD = path.resolve(HERE, "../..");                 // mods/ledgr
const BIN = path.join(MOD, "bin");
const FIX = path.join(MOD, "fixtures", "corpus");
const HELPER = path.join(HERE, "corpus_extract.py");
const PY = [process.env.LEDGR_PYTHON, "/opt/homebrew/bin/python3", "/usr/local/bin/python3", "/usr/bin/python3"].find((p) => p && fs.existsSync(p));
const T = "t1";
const HOUR = 3600e3, MIN = 60e3;

// ── arguments ──────────────────────────────────────────────────────────────
const argv = process.argv.slice(2);
let atArg = null, verbose = false;
const only = [];
for (let i = 0; i < argv.length; i++) {
  if (argv[i] === "--at") atArg = Number(argv[++i]);
  else if (argv[i].startsWith("--at=")) atArg = Number(argv[i].slice(5));
  else if (argv[i] === "--verbose" || argv[i] === "-v") verbose = true;
  else only.push(argv[i]);
}
const atFile = JSON.parse(fs.readFileSync(path.join(FIX, "at.json"), "utf8"));
const AT = Number.isFinite(atArg) && atArg !== null ? atArg : Number(atFile.at);
if (!PY) { console.log("corpus: FAILED: no python3 found"); process.exit(1); }

// ── the scratch folder: the mod's modules and a stub herdr (no window, no Herdr state) ──
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ledgr-corpus."));
const APP = path.join(dir, "app"), DATA = path.join(APP, "ledgr-data"), HOME = path.join(dir, "home");
const SPOOL = path.join(DATA, "spool");
for (const f of fs.readdirSync(MOD)) if (f.endsWith(".js")) fs.copyFileSync(path.join(MOD, f), path.join(dir, f));
fs.writeFileSync(path.join(dir, "package.json"), '{"type":"module"}');
const nm = (name, body) => {
  fs.mkdirSync(path.join(dir, "node_modules", name), { recursive: true });
  fs.writeFileSync(path.join(dir, "node_modules", name, "package.json"), JSON.stringify({ name, type: "module", main: "index.js" }));
  fs.writeFileSync(path.join(dir, "node_modules", name, "index.js"), body);
};
nm("herdr", `
import * as fs from "node:fs";
const never = () => new Promise(() => {});
export const appHome = () => ${JSON.stringify(APP)};
export const home = () => ${JSON.stringify(HOME)};
export const readTextFile = async (p) => (fs.existsSync(p) ? fs.readFileSync(p, "utf8") : null);
export const writeTextFile = async () => { throw new Error("not in the corpus runner"); };
export const exec = async () => ({ code: 1, stdout: "", stderr: "not run in the corpus" });
export const hc = async () => ({ code: 1, stdout: "", stderr: "" });
export const layout = () => null;
export const placement = () => null;
export const run = () => null;
export const shared = () => null;
export const setShared = () => null;
export const props = () => ({});
export const openOverlay = () => null;
export const closeOverlay = () => null;
export const focused = () => null;
export const agents = () => [];
export const terminals = () => [];
export const panes = () => [];
export const spaces = () => [];
export const theme = () => ({});
export const watchFolder = never;
export const nextCommand = never;
`);
const ui = `const el = () => new Proxy(function () {}, { get: (_t, k) => (k === "then" ? undefined : () => el()) });
export class View {}
export const div = el, svg = el, img = el, image = el, v_flex = el, h_flex = el, v_virtual_list = el;
const st = () => ({ value: () => "", set_value() {}, on() {}, focus() {}, release: () => true });
export const InputState = { new: st }, TextareaState = { new: st }, EditorState = { new: st };
export const Input = { new: el }, Textarea = { new: el }, Editor = { new: el }, Scrollbar = { new: el }, Popup = { new: el };
export const TextView = { markdown: el, html: el };
export const ScrollHandle = { new: () => ({ scroll_to_item() {}, release: () => true }) }, VirtualListScrollHandle = ScrollHandle;
`;
nm("gpui-kit", ui);
nm("gpui-base", ui);
fs.mkdirSync(HOME, { recursive: true });

const S = await import(`${dir}/store.js`);
const L = await import(`${dir}/listing.js`);
const CF = await import(`${dir}/config.js`);
const { Store, isAgentAsk, isClosed, isSuggestion, isBlocking, levelOf, LEVELS, norm, passageHash, thresholdOf } = S;

// ── small helpers ─────────────────────────────────────────────────────────
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const hnum = (h) => Number(String(h ?? "").replace(/^[A-Z]/, "")) || 0;
const byHandleOrder = (a, b) => String(a).charAt(0).localeCompare(String(b).charAt(0)) || hnum(a) - hnum(b);
const sortH = (list) => [...list].sort(byHandleOrder);
const cutS = (v, n = 70) => { const s = typeof v === "string" ? JSON.stringify(v) : JSON.stringify(v ?? null); return s.length > n ? `${s.slice(0, n - 1)}…` : s; };
const show = (list) => `[${list.join(", ")}]`;
const sameList = (a, b) => JSON.stringify(sortH(a)) === JSON.stringify(sortH(b));
// An invented, stable session id per case (the shape of a Claude session id).
function sidOf(name) {
  const h = createHash("sha1").update(`ledgr-corpus:${name}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
}
function writeAtomic(p, text) {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  const tmp = path.join(path.dirname(p), `.tmp.corpus.${process.pid}.${Math.random().toString(16).slice(2)}`);
  fs.writeFileSync(tmp, text);
  fs.renameSync(tmp, p);
}
const writeJson = (p, o) => writeAtomic(p, JSON.stringify(o));

// The runner's clock: real time plus what the clock steps added; every stamp is later than the one before.
class Clock {
  constructor() { this.offset = 0; this.last = 0; }
  now() { return Math.max(this.last, Date.now() + this.offset); }
  stamp() { this.last = Math.max(this.last + 1, Date.now() + this.offset); return this.last; }
  see(ms) { if (Number.isFinite(ms) && ms > this.last) this.last = ms; }
  advance(ms) { this.offset += ms; this.last += ms; }
}

// A harness failure (the runner, the MCP process, the helper): never "failing as expected".
class Harness extends Error {}

// ── partial match (declare, resolve, open_asks): the first difference, or null ──
function pmatch(actual, want, at) {
  if (Array.isArray(want)) {
    if (!Array.isArray(actual)) return `${at}: ${actual === undefined ? "missing" : `not a list (${cutS(actual)})`}, want ${cutS(want, 120)}`;
    if (actual.length !== want.length) return `${at}: ${actual.length} element(s) ${cutS(actual, 160)}, want ${want.length} ${cutS(want, 160)}`;
    const used = new Set();
    for (let i = 0; i < want.length; i++) {
      const j = actual.findIndex((a, k) => !used.has(k) && pmatch(a, want[i], "") === null);
      if (j < 0) {
        const k = actual.findIndex((_a, k2) => !used.has(k2));
        return pmatch(actual[k < 0 ? i : k], want[i], `${at}[${i}]`) ?? `${at}[${i}]: no element matches ${cutS(want[i], 120)}`;
      }
      used.add(j);
    }
    return null;
  }
  if (want !== null && typeof want === "object") {
    if (actual === null || typeof actual !== "object" || Array.isArray(actual)) return `${at}: ${actual === undefined ? "missing" : cutS(actual)}, want ${cutS(want, 120)}`;
    for (const k of Object.keys(want)) {
      const p = at ? `${at}.${k}` : k;
      if (!(k in actual)) return `${p}: missing (want ${cutS(want[k], 100)})`;
      const d = pmatch(actual[k], want[k], p);
      if (d) return d;
    }
    return null;
  }
  return JSON.stringify(actual) === JSON.stringify(want) ? null : `${at}: got ${cutS(actual)}, want ${cutS(want)}`;
}

// ── the given state, filled to what store.js saves ─────────────────────────
function fillItem(g, sid, given, t0) {
  const turn = Number(g.turn ?? given.turn ?? 0);
  const at = t0 - Math.max(1, Number(given.turn ?? turn) - turn + 1) * 10 * MIN;
  const origin = g.origin ?? "tool";
  const level = g.level ?? "needed";
  const quote = g.quote ?? null;
  const it = {
    id: `rq_corpus_${String(g.handle).toLowerCase()}`, key: `${sid}|a|${norm(g.text)}`, handle: g.handle, direction: "agent_to_human",
    text: g.text, kind: g.kind ?? "do", level, options: g.options ?? [], recommended: g.recommended ?? null, blocking: level === "blocking",
  };
  if (g.summary) it.summary = g.summary;
  it.anchor = { sessionId: sid, turn, promptId: `p${turn}`, uuid: `corpus-u${turn}-0`, apiMessageId: null, quote,
    quoteSource: origin === "tool" ? "tool" : origin === "extract_block" ? "block" : "model", hash: passageHash(quote || g.text), settled: true };
  it.status = g.status ?? "open";
  it.origin = origin;
  it.terminal = T;
  it.createdTurn = Number(g.created_turn ?? turn);
  it.createdAt = at;
  it.updatedAt = at;
  it.seq = 0;
  if (g.promoted) { it.promoted = true; it.promotedAt = at; }
  if (g.answer !== undefined) { it.answer = g.answer; it.answeredTurn = Number(g.answered_turn ?? turn + 1); }
  if (it.status === "resolved" || it.status === "dismissed") {
    const rt = Number(g.resolved_turn ?? turn);
    it.resolvedTurn = rt;
    it.resolvedAt = t0 - Math.max(1, Number(given.turn ?? rt) - rt + 1) * 10 * MIN + MIN;
    it.updatedAt = it.resolvedAt;
    if (it.status === "resolved" && g.resolved_by) it.resolvedBy = g.resolved_by;
    if (it.status === "dismissed" && g.dismissed_by) it.dismissedBy = g.dismissed_by;
  }
  return it;
}

// ── one case ──────────────────────────────────────────────────────────────
class Case {
  constructor(c) {
    this.c = c;
    this.sid = sidOf(c.name);
    this.clk = new Clock();
    this.diffs = [];
    this.requests = [];
    this.evn = 0;
    this.nreply = 0;
    this.where = "given";
  }
  diff(msg) { this.diffs.push(`${this.where}: ${msg}`); }

  // The spool, as the writer applies it.
  putEvent(ev) { writeJson(path.join(SPOOL, `${ev.at}-${ev.type}-corpus-${String(++this.evn).padStart(5, "0")}.json`), ev); }
  drain(force = false) {
    let names;
    try { names = fs.readdirSync(SPOOL).filter((n) => n.endsWith(".json") && !n.startsWith(".")).sort(); } catch { return; }
    if (!names.length && !force) return;
    for (const n of names) {
      let ev = null;
      try { ev = JSON.parse(fs.readFileSync(path.join(SPOOL, n), "utf8")); } catch (e) { throw new Harness(`spool file ${n} does not parse: ${e.message}`); }
      try { this.st.apply(ev); } catch (e) { this.diff(`store.apply threw on its ${ev?.type} event: ${e.message}`); }
    }
    writeAtomic(path.join(DATA, "store.json"), this.st.toText());
    writeJson(path.join(DATA, "snapshot.json"), this.st.snapshot(this.clk.now()));
    for (const n of names) { try { fs.unlinkSync(path.join(SPOOL, n)); } catch { /* gone */ } }
  }

  // The hooks' records the MCP server and the Stop path read: the terminal's map and the session's record.
  writeRecords(turn, state) {
    const at = this.clk.now();
    writeJson(path.join(DATA, "terminals", `${T}.json`), { v: 1, terminal: T, agent: "claude-code", session_id: this.sid, turn, prompt_id: `p${turn}`,
      state, owner_pid: process.pid, cwd: "/corpus/recipes-site", session_name: "corpus", updated_at: at });
    writeJson(path.join(DATA, "sessions", `${this.sid}.json`), { v: 1, session_id: this.sid, terminal: T, agent: "claude-code", turn, prompt_id: `p${turn}`,
      state, cwd: "/corpus/recipes-site", session_name: "corpus", repo: "recipes-site", transcript_path: null, started_at: at, updated_at: at });
  }

  seed() {
    const c = this.c, g = c.given ?? {};
    fs.rmSync(DATA, { recursive: true, force: true });
    fs.mkdirSync(SPOOL, { recursive: true });
    this.cfg = { v: 1, instruct_block: c.handoff !== "prose", instruct_reinject: true, asks: { handoff: c.handoff ?? "ledgr" },
      extract: { mode: "block-first", provider: "anthropic", threshold: c.threshold ?? "needed", ...(c.below_threshold !== undefined ? { belowThreshold: c.below_threshold } : {}) },
      retention_days: 3, retention: { turns: 12, coldDays: 7 } };
    writeJson(path.join(DATA, "config.json"), this.cfg);
    const t0 = this.clk.stamp();
    const st = this.st = Store.fromText(null);
    st.threshold = thresholdOf(this.cfg);
    const turn = Number(g.turn ?? 0);
    const s = st.session(this.sid, { at: t0 - 6 * HOUR, terminal: T, agent: "claude-code" });
    Object.assign(s, { terminal: T, cwd: "/corpus/recipes-site", sessionName: "corpus", repo: "recipes-site", turn, state: "idle",
      promptAt: t0 - 20 * MIN, lastStopAt: t0 - 15 * MIN, seenAt: t0 - 15 * MIN, updatedAt: t0 - 15 * MIN });
    const items = (g.items ?? []).map((x) => fillItem(x, this.sid, g, t0));
    const maxA = Math.max(0, ...items.map((it) => hnum(it.handle)), ...(g.archive ?? []).map((x) => hnum(x.handle)));
    s.nextHandle = { A: Number(g.next?.A ?? maxA + 1), Q: 1, P: 1 };
    for (const it of items) st.d.items[it.id] = it;
    st.d.terminals[T] = { sessionId: this.sid, agent: "claude-code", updatedAt: t0 - 15 * MIN };
    const arch = (g.archive ?? []).map((x) => fillItem(x, this.sid, g, t0));
    if (arch.length) {
      const d = path.join(DATA, "archive", CF.safeName(this.sid));
      fs.mkdirSync(d, { recursive: true });
      fs.writeFileSync(path.join(d, `items-${t0}-c0rpus.jsonl`), arch.map((it) => JSON.stringify(it)).join("\n") + "\n");
      s.archived = arch.length;
    }
    this.turn = turn;
    this.writeRecords(turn, "idle");
    this.drain(true);
  }

  async run() {
    this.seed();
    this.mcp = new Mcp(T);
    this.timer = setInterval(() => { try { this.drain(); } catch (e) { this.harness ??= e; } }, 10);
    try {
      await this.mcp.init();
      for (const [i, step] of (this.c.steps ?? []).entries()) {
        this.where = `step ${i + 1} (${step.do})`;
        const before = new Map((step.unchanged ?? []).map((h) => [h, this.itemJson(h)]));
        this.later = null;
        await this.step(step);
        this.drain();
        if (this.harness) throw this.harness;
        for (const [h, was] of before) this.compareUnchanged(h, was);
        if (this.later) this.diff(this.later);
      }
      this.where = "expect";
      this.drain(true);
      await this.check(this.c.expect ?? {}, true);
      if (this.harness) throw this.harness;
    } finally {
      clearInterval(this.timer);
      await this.mcp.close();
    }
  }

  itemOf(h) { return this.st.itemsOf(this.sid).find((it) => it.handle === h) ?? null; }
  itemJson(h) { const it = this.itemOf(h); return it ? JSON.stringify(it) : null; }
  compareUnchanged(h, was) {
    const now = this.itemOf(h);
    if (was === null) { this.diff(`${h} named unchanged but it was not in the store before the step`); return; }
    if (!now) { this.diff(`${h} was removed from the store`); return; }
    const after = JSON.stringify(now);
    if (after === was) return;
    const a = JSON.parse(was), b = now, out = [];
    const first = ["status", "level", "text", "summary", "kind"];
    const keys = [...new Set([...first, ...Object.keys(a), ...Object.keys(b)])];
    for (const k of keys) {
      if (JSON.stringify(a[k]) === JSON.stringify(b[k])) continue;
      if (k === "anchor" && a[k] && b[k]) {
        for (const ak of [...new Set([...Object.keys(a[k]), ...Object.keys(b[k])])]) {
          if (JSON.stringify(a[k][ak]) !== JSON.stringify(b[k][ak])) out.push(`anchor.${ak} ${cutS(a[k][ak], 40)} -> ${cutS(b[k][ak], 40)}`);
        }
      } else out.push(`${k} ${cutS(a[k], 50)} -> ${cutS(b[k], 50)}`);
    }
    this.diff(`${h} changed: ${out.slice(0, 6).join("; ")}${out.length > 6 ? `; and ${out.length - 6} more` : ""}`);
  }

  async step(step) {
    const sid = this.sid;
    switch (step.do) {
      case "prompt": {
        const turn = Number(this.st.d.sessions[sid]?.turn ?? this.turn) + 1;
        this.turn = turn;
        const at = this.clk.stamp();
        this.putEvent({ v: 1, id: `corpus-ev-${at}-${this.evn}`, type: "prompt", at, terminal: T, session_id: sid, turn, prompt_id: `p${turn}`, local: false,
          prompt_head: String(step.text ?? "").slice(0, 2000), refs: Array.isArray(step.refs) ? step.refs : [], config_dir: null, profile: null,
          // The hook's note (Asks.md 3.3.4, 6), only when the case gives it: `notes` and the handles it `noted`.
          ...(step.notes !== undefined ? { notes: step.notes } : {}), ...(Array.isArray(step.noted) ? { noted: step.noted } : {}) });
        this.writeRecords(turn, "working");
        this.drain();
        return;
      }
      case "reply": {
        if (!step.bang && this.repliedTurn === this.turn) throw new Harness(`${this.where}: a second reply in turn ${this.turn} without "bang": true`);
        if (step.bang && this.repliedTurn !== this.turn) throw new Harness(`${this.where}: a "bang" reply with no reply before it in turn ${this.turn}`);
        this.repliedTurn = this.turn;
        const r = await python({ mode: "reply", sid, terminal: T, now: this.clk.stamp(), message: String(step.text ?? ""),
          extractor: step.extractor ?? null, uuid: `corpus-u${this.turn}-${++this.nreply}` });
        this.clk.see(r.now);
        this.drain();
        if (!r.ok) { this.diff(`the Stop path failed: ${r.error}`); return; }
        if (r.requests?.length) this.requests.push(...r.requests.map((q) => `${this.where}: ${q}`));
        if (step.model_called === true && !r.called) this.diff("the model was not called (the case expects a call)");
        const src = this.st.d.turns?.[sid]?.[this.turn]?.asks?.source ?? "none";
        if (step.model_called === false && r.called) this.diff(`the model was called (the case expects none); the turn's asks event: source ${src}`);
        return;
      }
      case "declare": case "resolve": case "open_asks": {
        const name = { declare: "declare_asks", resolve: "resolve_asks", open_asks: "open_asks" }[step.do];
        const args = step.do === "declare" ? { items: step.items ?? [] }
          : step.do === "resolve" ? { handles: step.handles ?? [], ...(step.note ? { note: step.note } : {}) } : {};
        const r = await this.mcp.call(name, args);
        this.drain();
        if (r.error) { this.diff(`${name} answered a protocol error: ${cutS(r.error, 200)}`); return; }
        const sc = r.structuredContent ?? {};
        if (verbose) this.requests.push(`${this.where}: ${name} -> ${cutS(sc, 600)}`);
        // Said after the step's "unchanged" (run): what happened to the store comes first.
        if (step.expect) { const d = pmatch(sc, step.expect, name); if (d) this.later = d; }
        return;
      }
      case "act": {
        const it = this.itemOf(step.handle);
        if (!it) { this.diff(`no item ${step.handle} to act on`); return; }
        const at = this.clk.stamp();
        this.putEvent({ v: 1, id: `corpus-ev-${at}-${this.evn}`, type: "act", at, session_id: sid, item: it.id, action: step.action, arg: step.arg ?? null });
        this.drain();
        return;
      }
      case "note": {
        const r = await python({ mode: "note", sid, terminal: T, now: this.clk.stamp() });
        this.clk.see(r.now);
        if (!r.ok) { this.diff(r.error); return; }
        const named = [...String(r.text ?? "").matchAll(/^- (A\d+):/gm)].map((m) => m[1]);
        if (!sameList(named, step.expect ?? [])) this.diff(`the note names ${show(sortH(named))}, want ${show(sortH(step.expect ?? []))}${r.text ? "" : " (it printed nothing)"}`);
        return;
      }
      case "clock": {
        this.clk.advance(Number(step.advance_h ?? 0) * HOUR);
        this.drain(true);
        return;
      }
      case "check": await this.check(step.expect ?? {}, false); return;
      case "config": {
        // The person changes config.json's `extract` keys; the store keeps its threshold, as a writer that has not
        // re-read the file yet (Asks.md 13: the hold reads config.json, the verdicts the snapshot).
        this.cfg = { ...this.cfg, extract: { ...this.cfg.extract, ...(step.extract ?? {}) } };
        writeJson(path.join(DATA, "config.json"), this.cfg);
        return;
      }
      default: throw new Harness(`unknown step ${JSON.stringify(step.do)}`);
    }
  }

  // ── what is derived for the expectations (raw fields and functions every commit has) ──
  ledgerRow(it) {
    const th = this.st.threshold;
    const st = it.status;
    const state = isClosed(it) ? "closed" : st === "deferred" ? "deferred" : st === "answered" ? "answered" : st === "rejoin_pending" ? "rejoining"
      : st === "unconfirmed" ? "unconfirmed" : st === "open" || st === undefined || st === null ? (isAgentAsk(it) && isSuggestion(it, th) ? "suggestion" : "open") : String(st);
    const how = st === "resolved" ? (["agent", "answer", "branch"].includes(it.resolvedBy) ? it.resolvedBy : "person")
      : st === "dismissed" ? (it.dismissedBy === "lapse" ? "lapsed" : it.dismissedBy === "clear" ? "cleared" : "dismissed") : null;
    const level = !LEVELS.includes(it.level) && it.blocking !== true && it.levelHint !== undefined ? null : levelOf(it);
    const rep = it.repeatOf ? (this.st.item(it.repeatOf)?.handle ?? (/^A\d+$/.test(it.repeatOf) ? it.repeatOf : null)) : null;
    return { handle: it.handle, origin: { tool: "declared", extract_block: "declared", extract_model: "extracted" }[it.origin] ?? it.origin ?? null,
      level, state, counted: this.st.counts(it), text: it.text ?? null, summary: it.summary ?? null, turn: it.anchor?.turn ?? null,
      created_turn: it.createdTurn ?? null, how, raised_from: rep,
      options: it.options ?? [], recommended: it.recommended ?? null, leads_to: it.leadsTo ?? null, checklist: it.checklist ?? null,
      checklist_types: it.checklistTypes ?? null };
  }
  panelOf() {
    const now = this.clk.now(), lanes = {}, asks = [];
    for (const it of this.st.itemsOf(this.sid)) {
      const lane = L.laneOf(this.st, "item", it, { threshold: this.st.threshold, now }).lane ?? "none";
      (lanes[lane] ??= []).push(it.handle);
      if (lane === "asks") asks.push(it);
    }
    const counted = asks.filter((it) => this.st.counts(it));
    return { lanes, counted: counted.map((it) => it.handle), count: counted.length, blocking: counted.filter((it) => isBlocking(it)).length };
  }
  chipOf() { const c = this.st.chips(this.clk.now())[T] ?? {}; return { ...c, a: c.a ?? 0, b: c.b ?? 0, q: c.q ?? 0 }; }
  async openAsks() {
    const r = await this.mcp.call("open_asks", {});
    if (r.error) { this.diff(`open_asks answered a protocol error: ${cutS(r.error, 200)}`); return null; }
    const sc = r.structuredContent ?? {};
    const rows = Array.isArray(sc.open) ? sc.open : [];
    const hs = (l) => (Array.isArray(l) ? l.map((x) => x?.handle).filter(Boolean) : []);
    return { sc, counted: rows.filter((x) => (typeof x.counted === "boolean" ? x.counted : (x.status ?? "open") === "open" && x.suggestion === false)).map((x) => x.handle),
      unconfirmed: hs(sc.unconfirmed), closed: [...new Set([...hs(sc.closed), ...hs(sc.dismissed)])] };
  }

  async check(exp, final) {
    let oa = null, pn = null, chip = null;
    for (const k of Object.keys(exp)) {
      const want = exp[k];
      if (k === "ledger") {
        const rows = this.st.itemsOf(this.sid).filter(isAgentAsk).map((it) => this.ledgerRow(it));
        const got = rows.map((r) => r.handle), wantH = want.map((r) => r.handle);
        if (!sameList(got, wantH)) { this.diff(`ledger: the session's asks are ${show(sortH(got))}, want ${show(sortH(wantH))}`); continue; }
        for (const w of want) {
          const r = rows.find((x) => x.handle === w.handle);
          for (const f of Object.keys(w)) {
            if (f === "handle") continue;
            if (!(f in r)) throw new Harness(`ledger key ${f} is not one the runner derives`);
            if (JSON.stringify(r[f]) !== JSON.stringify(w[f])) this.diff(`ledger ${w.handle}.${f}: got ${cutS(r[f])}, want ${cutS(w[f])}`);
          }
        }
      } else if (k === "open_asks") {
        oa ??= await this.openAsks();
        if (!oa) continue;
        for (const f of Object.keys(want)) {
          if (!(f in oa) || f === "sc") throw new Harness(`open_asks key ${f} is not one the runner derives`);
          if (!sameList(oa[f], want[f])) this.diff(`open_asks.${f}: got ${show(sortH(oa[f]))}, want ${show(sortH(want[f]))}`);
        }
      } else if (k === "panel") {
        pn ??= this.panelOf();
        for (const f of Object.keys(want)) {
          if (f === "count" || f === "blocking") { if (pn[f] !== want[f]) this.diff(`panel.${f}: got ${pn[f]}, want ${want[f]} (counted in the asks lane: ${show(sortH(pn.counted))})`); continue; }
          const got = pn.lanes[f] ?? [];
          if (!sameList(got, want[f])) this.diff(`panel.${f}: got ${show(sortH(got))}, want ${show(sortH(want[f]))} (lanes: ${cutS(pn.lanes, 200)})`);
        }
      } else if (k === "chip") {
        chip ??= this.chipOf();
        for (const f of Object.keys(want)) if (JSON.stringify(chip[f]) !== JSON.stringify(want[f])) this.diff(`chip.${f}: got ${cutS(chip[f])}, want ${cutS(want[f])}`);
      } else throw new Harness(`unknown expectation ${JSON.stringify(k)}`);
    }
    if (final && AT >= 7) {
      oa ??= await this.openAsks();
      pn ??= this.panelOf();
      chip ??= this.chipOf();
      if (oa && !sameList(pn.counted, oa.counted)) this.diff(`agreement: the panel counts ${show(sortH(pn.counted))}, open_asks ${show(sortH(oa.counted))}`);
      if (chip.a !== pn.count || chip.b !== pn.blocking) this.diff(`agreement: the chip says a ${chip.a}, b ${chip.b}; the panel ${pn.count}, ${pn.blocking}`);
      // Asks.md 5.4: open_asks' totals are what the chip counts.
      const tt = oa?.sc?.totals;
      if (oa && tt && (tt.counted !== chip.a || tt.blocking !== chip.b)) this.diff(`agreement: open_asks totals counted ${tt.counted}, blocking ${tt.blocking}; the chip a ${chip.a}, b ${chip.b}`);
    }
  }
}

// ── the MCP server over stdio (as tests/test_seams.mjs drives it) ──
class Mcp {
  constructor(terminal) {
    this.p = spawn(PY, ["-I", "-B", path.join(BIN, "mcp", "ledgr_mcp.py")], { stdio: ["pipe", "pipe", "pipe"], env: env({ HC_TERMINAL_ID: terminal, LEDGR_MCP_WAIT_MS: "4000" }) });
    this.buf = ""; this.waiters = new Map(); this.nid = 0; this.err = ""; this.dead = null;
    this.p.stderr.on("data", (d) => { this.err += d; });
    this.p.on("exit", (code) => { this.dead = `the MCP server exited (${code}): ${this.err.slice(-400)}`; for (const [, w] of this.waiters) w.reject(new Harness(this.dead)); this.waiters.clear(); });
    this.p.stdin.on("error", () => {});
    this.p.stdout.on("data", (d) => {
      this.buf += d;
      for (let i; (i = this.buf.indexOf("\n")) >= 0;) {
        const line = this.buf.slice(0, i); this.buf = this.buf.slice(i + 1);
        let m; try { m = JSON.parse(line); } catch { continue; }
        const w = this.waiters.get(m.id);
        if (w) { this.waiters.delete(m.id); w.resolve(m); }
      }
    });
  }
  req(method, params, ms = 30000) {
    if (this.dead) return Promise.reject(new Harness(this.dead));
    const id = ++this.nid;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { this.waiters.delete(id); reject(new Harness(`the MCP server did not answer ${method} in ${ms / 1000} s`)); }, ms);
      this.waiters.set(id, { resolve: (m) => { clearTimeout(timer); resolve(m); }, reject: (e) => { clearTimeout(timer); reject(e); } });
      this.p.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n");
    });
  }
  async init() {
    await this.req("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "claude-code", version: "corpus" } });
    this.p.stdin.write(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) + "\n");
  }
  async call(name, args = {}) { const m = await this.req("tools/call", { name, arguments: args }); return m.result ?? { error: m.error ?? m }; }
  // Ends the server and waits for it to exit (its last log line lands before the case's folder is reused).
  close() {
    if (this.dead || this.p.exitCode !== null) return Promise.resolve();
    return new Promise((resolve) => {
      const timer = setTimeout(() => { try { this.p.kill(); } catch { /* gone */ } resolve(); }, 3000);
      this.p.once("exit", () => { clearTimeout(timer); resolve(); });
      try { this.p.stdin.end(); } catch { /* gone */ }
    });
  }
}

function env(extra = {}) {
  return { PATH: "/usr/bin:/bin:/usr/sbin:/sbin", HOME, LEDGR_DATA: DATA, LEDGR_PYTHON: PY, LEDGR_KEYCHAIN_SERVICE: "ledgr-test-missing-service", ...extra };
}

// corpus_extract.py: one JSON request on stdin, one JSON answer on its last stdout line.
function python(req) {
  return new Promise((resolve, reject) => {
    const p = spawn(PY, ["-I", "-B", HELPER], { stdio: ["pipe", "pipe", "pipe"], env: env({ HC_TERMINAL_ID: req.terminal }) });
    let out = "", err = "";
    const timer = setTimeout(() => { p.kill(); reject(new Harness("corpus_extract.py ran over 60 s")); }, 60000);
    p.stdout.on("data", (d) => { out += d; });
    p.stderr.on("data", (d) => { err += d; });
    p.on("exit", (code) => {
      clearTimeout(timer);
      const line = out.trim().split("\n").pop() ?? "";
      try { resolve(JSON.parse(line)); } catch { reject(new Harness(`corpus_extract.py (exit ${code}) printed no answer: ${(err || out).slice(-600)}`)); }
    });
    p.stdin.on("error", () => {});
    p.stdin.end(JSON.stringify(req));
  });
}

// ── all cases ─────────────────────────────────────────────────────────────
const names = fs.readdirSync(FIX).filter((n) => n.endsWith(".json") && n !== "at.json").sort();
const cases = names.map((n) => JSON.parse(fs.readFileSync(path.join(FIX, n), "utf8")));
for (const c of cases) if (`${c.name}.json` !== names[cases.indexOf(c)]) { console.log(`corpus: FAILED at ${AT}: ${names[cases.indexOf(c)]}: its name is ${JSON.stringify(c.name)}`); process.exit(1); }
const unknown = only.filter((n) => !cases.some((c) => c.name === n));
if (unknown.length) { console.log(`corpus: FAILED: no such case: ${unknown.join(", ")}`); process.exit(1); }
const run = only.length ? cases.filter((c) => only.includes(c.name)) : cases;

let passing = 0, failing = 0;
const wrong = [];
try {
  for (const c of run) {
    const k = new Case(c);
    let harness = null;
    try { await k.run(); } catch (e) { harness = e instanceof Harness ? e.message : `${e?.stack ?? e}`; }
    const pass = !harness && !k.diffs.length;
    const greenFrom = Number(c.green_from);
    const ok = !harness && pass === (greenFrom <= AT);
    if (pass) passing++; else failing++;
    const first = harness ? `harness: ${harness}` : pass ? "passes" : k.diffs[0];
    if (!ok) wrong.push(`${c.name}: ${pass ? `passes, but green_from is ${greenFrom}` : first}`);
    if (verbose) {
      console.log(`${ok ? (pass ? "pass    " : "fail ok ") : "WRONG   "} ${c.name} (green from ${greenFrom}): ${first}`);
      for (const d of (harness ? [] : k.diffs.slice(1))) console.log(`           ${d}`);
      for (const q of k.requests) console.log(`         · ${q.replace(/\n/g, "\n           ")}`);
    }
  }
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
if (wrong.length) {
  console.log(`corpus: FAILED at ${AT}: ${wrong[0]}${wrong.length > 1 ? ` (and ${wrong.length - 1} more case(s) on the wrong side)` : ""}`);
  process.exit(1);
}
console.log(`corpus: ${run.length} cases at ${AT}: ${passing} passing, ${failing} failing as expected`);
process.exit(0);
