// ledgr list unit test (docs/design/Detail.md 6.1): listing.js, the panel's one-line rows and its keyboard
// cursor. firstLine; glyphOf for every status; stateOf for every row of 1.3, each kind, the first match
// winning; rowModel's handle, pill, text, quick actions and tooltip; the drafted mark (draftPending, an
// answer not sent: 2026-11-11); entryKey; moveCursor and keepPlace; laneOf and neighbors (the dialog's
// previous and next, in the panel's order); choicesOf (2026-12-08: an ask's choices, Yes and No for a confirm
// that names none). The asks in a turn's group (2026-12-08, chartr P-0011): askLook (a card for an open ask that
// blocks, one line for the rest), the tick, a checklist's segments, the words in the tooltip and the accessible
// name, the rows that stay as they were; panel.js askRow as text, and the card's cut (noteCut, rowCut) evaluated.
// The paste block and the quiet line (2026-12-08, chartr P-0013): sheetModel at none, some and all answered
// with paste into the prompt on and off, the bar agreeing with the ticks; quietOf with each part empty and not; their
// words; panel.js pasteBlock, pasteKey, quietLines and quietShown as text or evaluated; views.js
// shareBar and primaryButton line for line as askRail's; the threshold menu gone from the panel.
// ASKED OF YOU as one flat list (2026-12-10, Detail.md 19): askList (the cards first, then the rest, the newest turn
// first in each; asks of five turns all listed, none folded), manyTurns and the rows' turn tag, the one paste block
// over every turn, the below-threshold fold behind the quiet line, laneOf over the list; no turn group left.
// Candidates (2026-12-07, docs/design/Asks.md 7.2, 7.3): an `unconfirmed` ask and a lapsed one (glyph, state word,
// pill, quick actions at every threshold), candidatesOf and the `unconfirmed` lane, the panel's fold as text.
// Cold sessions (retention Phase 2, 2026-11-19): parseCold (a cold file checked as the writer's thaw checks
// it), touchedOf (the idle clock the session menu says).
// Then, as text: listing.js is pure (no herdr, no gpui), reader.js holds every Reader member of 5.2, and
// panel.js extends Reader, defines no `stage` of its own and opens the dialog with detailSpec; the cold
// reading (Reader wantCold and its kin) reads only, merges only into a store the copy owns (never the
// fallback writer's: the panel shows a clone), and merges before overlayLocal.
// Pure: no Herdr window, no files outside a temp folder.
//   node tests/test_list.mjs                 (builds its own scratch folder with a stub `herdr`)
//   node tests/test_list.mjs <folder>        (a folder holding the modules and node_modules/herdr)
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const MOD = path.resolve(HERE, "../..");                 // mods/ledgr (repo or live install)
const FILES = ["listing.js", "words.js", "store.js", "config.js", "branch.js", "confluence.js", "spool.js"];
let dir = process.argv[2] ?? null, own = false;
if (!dir) {
  own = true;
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "ledgr-list."));
  for (const f of FILES) fs.copyFileSync(path.join(MOD, f), path.join(dir, f));
  fs.writeFileSync(path.join(dir, "package.json"), '{"type":"module"}');
  fs.mkdirSync(path.join(dir, "node_modules/herdr"), { recursive: true });
  fs.writeFileSync(path.join(dir, "node_modules/herdr/package.json"), '{"name":"herdr","type":"module","main":"index.js"}');
  fs.writeFileSync(path.join(dir, "node_modules/herdr/index.js"), [
    "export const appHome = () => \"/tmp/nowhere\";", "export const readTextFile = async () => null;", "export const layout = () => null;",
    "export const run = () => null;", "export const shared = () => null;", "export const agents = () => [];", "export const terminals = () => [];",
    "export const focused = () => null;", "export const writeTextFile = async () => null;",
  ].join("\n"));
}

let checks = 0;
const A = new Proxy(assert, { get: (t, k) => (...a) => { checks++; return t[k](...a); } });
const src = (f) => fs.readFileSync(path.join(MOD, f), "utf8");
try {
  const LS = await import(`${dir}/listing.js`);
  const { Store } = await import(`${dir}/store.js`);

  // ── fixtures ─────────────────────────────────────────────────────────────
  const SID = "aaaaaaaa-1111-4222-8333-000000000001", NOW = new Date(2026, 10, 10, 12, 0).getTime(), DAY = 86400e3;
  const ask = (handle, o = {}) => ({ id: `rq_${handle.toLowerCase()}`, handle, direction: "agent_to_human", kind: "decide", status: "open", level: "needed",
    text: `Ask text ${handle}`, anchor: { sessionId: SID, turn: 7, quote: `the quote of ${handle}`, settled: true }, ...o });
  const q = (handle, o = {}) => ({ id: `rq_${handle.toLowerCase()}`, handle, direction: "human_to_agent", kind: "question", status: "open",
    text: `Question text ${handle}`, anchor: { sessionId: SID, turn: 7, settled: true }, ...o });
  const pin = (handle, o = {}) => ({ id: `pn_test-pin-000${handle.slice(1)}`, handle, sessionId: SID, status: "open", text: `Pinned passage ${handle}`, note: null,
    anchor: { sessionId: SID, turn: 5, verified: "turn" }, createdAt: NOW - 3 * DAY, usedIn: [], answeredIn: [], ...o });
  const items = {};
  const add = (it) => { items[it.id] = it; return it; };
  const qBr = add(q("Q1")), qDefBr = add(q("Q2", { status: "deferred" })), qBrBlocked = add(q("Q3")), qBrFailed = add(q("Q4"));
  const qSent = add(q("Q5", { askedAtTurn: 9 })), qPins = add(q("Q6", { pins: ["pn_test-pin-0001", "pn_test-pin-0002"], pinsAsked: { turn: 9, at: NOW } }));
  const branches = {
    br_1: { id: "br_1", requestId: qBr.id, parentSessionId: SID, name: "br-q1-aaaa", status: "running", live: "working", createdAt: NOW - 1000 },
    br_2: { id: "br_2", requestId: qDefBr.id, parentSessionId: SID, name: "br-q2-bbbb", status: "running", live: "idle", createdAt: NOW - 1000 },
    br_3: { id: "br_3", requestId: qBrBlocked.id, parentSessionId: SID, name: "br-q3-cccc", status: "running", live: "blocked", createdAt: NOW - 1000 },
    br_4a: { id: "br_4a", requestId: qBrFailed.id, parentSessionId: SID, name: "br-q4-dddd", status: "failed", live: "failed", createdAt: NOW - 500 },
    br_4b: { id: "br_4b", requestId: qBrFailed.id, parentSessionId: SID, name: "br-q4-eeee", status: "concluded", live: "concluded", createdAt: NOW - 2000 },
  };
  const pins = {};
  for (const p of [pin("P1"), pin("P2")]) pins[p.id] = p;
  const st = new Store({ v: 1, items, sessions: { [SID]: { sessionId: SID, terminal: "t3", turn: 9 } }, branches, pins });
  const ctx = { threshold: "needed", now: NOW, here: SID, store: st, branchLive: (b) => b.live ?? b.status };
  const S = (kind, x, c = ctx) => LS.stateOf(kind, x, c);
  const W = (kind, x, c) => { const r = S(kind, x, c); return `${r.word}|${r.tone}`; };

  // ── firstLine ────────────────────────────────────────────────────────────
  A.equal(LS.firstLine("\n\n   \n  Hello   there\tworld  \nsecond line"), "Hello there world", "the first non-empty line, whitespace collapsed");
  A.equal(LS.firstLine(""), ""); A.equal(LS.firstLine(null), ""); A.equal(LS.firstLine("   \n \n"), "");
  A.equal(LS.firstLine("x".repeat(160)), "x".repeat(160), "160 characters stay whole");
  const long = LS.firstLine("word ".repeat(60));
  A.equal(long.length, 160, "cut at 160 with the ellipsis inside"); A.ok(long.endsWith("…"));
  A.equal(LS.firstLine("abcdefghij", 5), "abcd…", "n given");

  // ── glyphOf ──────────────────────────────────────────────────────────────
  const G = (it, sug) => LS.glyphOf(it, sug).join("|");
  A.equal(G(ask("A1")), "●|accent", "open");
  A.equal(G(ask("A1", { status: "answered" })), "◐|accent");
  A.equal(G(ask("A1", { status: "resolved" })), "✓|done");
  A.equal(G(ask("A1", { status: "dismissed" })), "✕|dim");
  A.equal(G(ask("A1", { status: "deferred" })), "◷|muted");
  A.equal(G(q("Q1", { status: "rejoin_pending" })), "↩|accent");
  A.equal(G(ask("A1", { status: "weird" })), "·|dim", "an unknown status");
  A.equal(G(q("Q1", { anchor: { sessionId: SID, turn: 7, settled: false } })), "○|dim", "a question still anchoring");
  A.equal(G(ask("A1", { level: "blocking" })), "◆|blocked", "an open blocking ask");
  A.equal(G(ask("A1", { level: "blocking", status: "resolved" })), "✓|done", "a closed blocking ask is just closed");
  A.equal(G(ask("A1", { level: "optional" }), true), "○|dim", "a suggestion: hollow");
  A.equal(G(ask("A1", { level: "optional", status: "answered" }), true), "◐|accent", "a suggestion answered keeps its status glyph");

  // ── stateOf: asks ────────────────────────────────────────────────────────
  A.equal(W("ask", ask("A1", { status: "resolved", resolvedBy: "answer" })), "answered by you|done");
  A.equal(W("ask", ask("A1", { status: "resolved", resolvedBy: "agent" })), "closed by agent|done");
  A.equal(W("ask", ask("A1", { status: "resolved", resolvedBy: "branch" })), "resolved by branch|done");
  A.equal(W("ask", ask("A1", { status: "resolved" })), "done|done");
  A.equal(W("ask", ask("A1", { status: "dismissed", dismissedBy: "clear" })), "cleared|dim");
  A.equal(W("ask", ask("A1", { status: "dismissed" })), "not needed|dim");
  A.equal(W("ask", ask("A1", { status: "deferred", draft: "yes" })), "drafted|dim", "deferred with an answer not sent: drafted (2026-11-11; the glyph says deferred)");
  A.equal(W("ask", ask("A1", { status: "deferred" })), "deferred|muted", "deferred, no answer");
  A.equal(W("question", q("Q1", { status: "deferred", draft: "yes" })), "deferred|muted", "a question never shows drafted");
  A.equal(W("ask", ask("A1", { status: "answered", draft: "yes" })), "answered|accent", "the sheet landed");
  A.equal(W("ask", ask("A1", { level: "optional", draft: "yes", repeatOf: "rq_x" })), "drafted|dim", "below the threshold with an answer not sent: drafted (the pill and the hollow glyph say below)");
  A.equal(W("ask", ask("A1", { level: "optional", repeatOf: "rq_x" })), "below threshold|dim", "below the threshold, no answer");
  A.equal(W("ask", ask("A1", { level: "optional" }), { ...ctx, threshold: "optional" }), "open|accent", "the same ask at threshold optional is an open row");
  A.equal(W("ask", ask("A1", { draft: "  fast  ", repeatOf: "rq_x" })), "answer ready|accent", "a draft wins over raised again");
  A.equal(W("ask", ask("A1", { draft: "   " })), "open|accent", "a blank draft is no answer");
  A.equal(W("ask", ask("A1", { repeatOf: "rq_x" })), "raised again|accent");
  A.equal(W("ask", ask("A1", { level: "blocking" })), "open|blocked", "open blocking");
  A.equal(W("ask", ask("A1", { blocking: true, level: undefined })), "open|blocked", "a legacy blocking: true");
  A.equal(W("ask", ask("A1")), "open|accent");
  A.equal(W("item", ask("A1")), "open|accent", "kind item resolves an ask by its direction");

  // ── stateOf: questions ───────────────────────────────────────────────────
  A.equal(W("question", q("Q9", { status: "resolved", resolvedBy: "branch" })), "resolved by branch|done");
  A.equal(W("question", q("Q9", { status: "resolved", resolvedBy: "agent" })), "done|done", "a question has no closed-by-agent word");
  A.equal(W("question", q("Q9", { status: "resolved" })), "done|done");
  A.equal(W("question", q("Q9", { status: "dismissed", dismissedBy: "clear" })), "cleared|dim");
  A.equal(W("question", q("Q9", { status: "dismissed" })), "not needed|dim");
  A.equal(W("question", qDefBr), "deferred|muted", "a deferred question with a branch is deferred");
  A.equal(W("question", { ...qBr, status: "rejoin_pending" }), "rejoining|accent", "rejoining wins over its branch");
  A.equal(W("question", { ...qBr, status: "answered" }), "answered|accent", "answered wins over its branch");
  A.equal(W("question", qBr), "branch working|working", "its branch working");
  A.equal(W("question", qBrBlocked), "branch needs you|blocked", "its branch blocked");
  A.equal(W("question", { ...qBr }, { ...ctx, branchLive: () => "idle" }), "branch idle|accent");
  A.equal(W("question", qBrFailed), "branch concluded|accent", "a failed branch is passed over for the next one");
  A.equal(W("question", { ...qBr, askedAtTurn: 9 }), "branch working|working", "a branch wins over sent");
  A.equal(W("question", qSent), "sent at turn 9|muted");
  A.equal(W("question", q("Q9", { anchor: { sessionId: SID, turn: 7, settled: false } })), "anchoring|dim");
  A.equal(W("question", q("Q9")), "parked|accent");
  A.equal(W("question", q("Q9"), { threshold: "needed" }), "parked|accent", "no store in ctx: no branch looked up");

  // ── stateOf: pins ────────────────────────────────────────────────────────
  A.equal(W("pin", pin("P7", { status: "archived", answeredIn: [{ question: qPins.id }] })), "archived|dim", "archived first");
  A.equal(W("pin", pin("P7", { answeredIn: [{ question: qPins.id }], usedIn: [{ question: qPins.id }] })), "answered|done");
  A.equal(W("pin", pin("P7", { usedIn: [{ question: qSent.id }, { question: qPins.id }] })), "sent|muted", "a question it was used in has pinsAsked");
  A.equal(W("pin", pin("P7", { usedIn: [{ question: qSent.id }] })), "used|muted");
  A.equal(W("pin", pin("P7", { usedIn: [{ question: "rq_gone" }] })), "used|muted", "a question no longer in the store");
  A.equal(W("pin", pin("P7", { anchor: { sessionId: SID, turn: 5, verified: null } })), "unverified|dim");
  A.equal(W("pin", pin("P7")), "3 days ago|dim", "else how long ago");
  A.equal(W("pin", pin("P7", { createdAt: NOW - 30e3 })), "just now|dim");

  // ── stateOf: branches ────────────────────────────────────────────────────
  A.equal(W("branch", branches.br_1), "working|working");
  A.equal(W("branch", branches.br_3), "needs you|blocked");
  A.equal(W("branch", branches.br_4a), "launch failed|blocked");
  A.equal(W("branch", { ...branches.br_1, live: "nostart" }), "did not start|blocked", "one line: the dialog's status line keeps the toast hint");
  A.equal(S("question", qBr, { ...ctx, branchLive: () => "nostart" }).word, "branch did not start", "a question whose branch did not start");
  A.equal(W("branch", { ...branches.br_1, live: "refused" }), "refused|dim");
  A.equal(W("branch", { ...branches.br_1, live: "closed" }), "closed|dim");
  A.equal(W("branch", { ...branches.br_1, live: "done" }), "done|done");
  A.equal(W("branch", { ...branches.br_1, live: "rejoined" }), "rejoined|muted");
  A.equal(W("branch", { ...branches.br_1, live: "concluded" }), "concluded|muted");
  A.equal(W("branch", { ...branches.br_1, live: "somethingnew" }), "somethingnew|muted", "an unknown live word as it is");
  A.equal(W("branch", { id: "br_x", status: "launching" }, { now: NOW }), "launching…|muted", "no branchLive: its status");
  A.equal(LS.BR_WORD.blocked, "needs you"); A.equal(LS.BR_WORD.failed, "launch failed");

  // ── rowModel ─────────────────────────────────────────────────────────────
  const M = (kind, x, c = ctx) => LS.rowModel(kind, x, c);
  let m = M("ask", ask("A5", { level: "blocking", kind: "decide" }));
  A.deepEqual(Object.keys(m).sort(), ["bar", "drafted", "glyph", "handle", "id", "key", "kind", "look", "name", "pill", "quick", "sessionId", "state", "tag", "text", "tick", "tip"].sort(), "the model's fields (look, tick, bar and name since 2026-12-08; tag since 2026-12-10)");
  A.equal(m.key, "item:rq_a5"); A.equal(m.kind, "ask"); A.equal(m.id, "rq_a5"); A.equal(m.sessionId, SID); A.equal(m.handle, "Ask 5");
  A.deepEqual(m.pill, { text: "blocking", tone: "blocked" }, "blocking pill");
  A.deepEqual(m.glyph, ["◆", "blocked", null]);
  A.deepEqual(M("ask", ask("A5", { level: "optional", kind: "do" })).pill, { text: "optional", tone: "dim" }, "a suggestion: its level");
  A.deepEqual(M("ask", ask("A5", { level: "needed", kind: "do" }), { ...ctx, threshold: "blocking" }).pill, { text: "needed", tone: "dim" }, "needed below a blocking threshold");
  A.deepEqual(M("ask", ask("A5", { level: "optional", kind: "do", promoted: true })).pill, { text: "do", tone: "dim" }, "promoted: no longer a suggestion, its kind");
  for (const k of ["decide", "provide", "confirm", "do", "review"]) A.deepEqual(M("ask", ask("A5", { kind: k })).pill, { text: k, tone: "dim" }, `kind ${k}`);
  A.equal(M("ask", ask("A5", { kind: undefined })).pill, null, "no kind, no pill");
  A.equal(M("question", q("Q2")).handle, "Question 2");
  A.deepEqual(M("question", qPins).pill, { text: "2 pins", tone: "accent" }, "with pins");
  A.deepEqual(M("question", q("Q2", { pins: ["pn_test-pin-0001"] })).pill, { text: "1 pin", tone: "accent" });
  A.deepEqual(M("question", q("Q2", { pins: ["pn_test-pin-0001", "pn_test-pin-0099"] })).pill, { text: "1 pin", tone: "accent" }, "pins the store still has");
  A.deepEqual(M("question", q("Q2", { pins: ["a", "b", "c"] }), { threshold: "needed" }).pill, { text: "3 pins", tone: "accent" }, "no store: the ids");
  A.deepEqual(M("question", q("Q2", { kind: "bookmark", text: "", anchor: { sessionId: SID, turn: 7, quote: "  The old view\n is present.  \nmore" } })).pill, { text: "bookmark", tone: "dim" });
  A.equal(M("question", q("Q2", { kind: "bookmark", text: "", anchor: { sessionId: SID, turn: 7, quote: "  The old   view is present.  \nmore" } })).text, "“The old view is present.”", "a bookmark: the first line of its quote");
  A.deepEqual(M("question", q("Q2", { origin: "btw" })).pill, { text: "/btw", tone: "muted" });
  A.deepEqual(M("question", q("Q2", { btwStagedAt: NOW })).pill, { text: "/btw", tone: "muted" });
  A.deepEqual(M("question", { ...qPins, origin: "btw" }).pill, { text: "2 pins", tone: "accent" }, "pins win over /btw");
  A.equal(M("question", q("Q2")).pill, null, "a plain question: none");
  A.equal(M("question", q("Q2", { text: "first line\nsecond line" })).text, "first line");
  // quick actions (2026-12-08, chartr P-0011: no row pastes any more, the turn's sheet line and the dialog do; the
  // model's `paste` went with the button)
  A.deepEqual(M("ask", ask("A5")).quick, { done: true, promote: false }, "open, no answer");
  A.deepEqual(M("ask", ask("A5", { draft: "fast" })).quick, { done: true, promote: false }, "an answer ready: Done, no Paste on the row");
  // Answered (the sheet landed, the draft stays) or deferred: Done, and the state word as before.
  for (const [status, word] of [["answered", "answered|accent"], ["deferred", "drafted|dim"]]) {
    const am = M("ask", ask("A5", { draft: "fast", status }));
    A.deepEqual(am.quick, { done: true, promote: false }, `${status} with a draft: Done`);
    A.equal(`${am.state.word}|${am.state.tone}`, word, `${status} with a draft: its state word`);
  }
  A.equal(M("ask", ask("A5", { draft: "fast" })).state.word, "answer ready", "an open ask with an answer: answer ready (in its tooltip now)");
  A.deepEqual(M("ask", ask("A5", { draft: "fast", status: "resolved" })).quick, { done: false, promote: false }, "closed: nothing");
  A.deepEqual(M("ask", ask("A5", { draft: "fast", status: "dismissed" })).quick, { done: false, promote: false });
  A.deepEqual(M("ask", ask("A5", { level: "optional", draft: "fast" })).quick, { done: true, promote: true }, "below the threshold: Promote");
  A.deepEqual(M("ask", ask("A5", { level: "optional", status: "dismissed" })).quick, { done: false, promote: false });
  A.deepEqual(M("question", q("Q2", { draft: "x" })).quick, { done: true, promote: false }, "a question: Done");
  A.deepEqual(M("question", q("Q2", { status: "rejoin_pending" })).quick, { done: true, promote: false }, "rejoin_pending keeps Done");
  A.deepEqual(M("question", q("Q2", { status: "resolved" })).quick, { done: false, promote: false });
  // the tooltip (an open ask's opens with its level, kind, handle and state in words since 2026-12-08: below)
  A.equal(M("ask", ask("A5", { text: "Pick one", anchor: { sessionId: SID, turn: 7, quote: "  Which   pool mode?  " } })).tip, "Needed, a decision. Ask 5, open\nPick one\n“Which pool mode?”", "its words, the text, then the quote");
  const tl = M("ask", ask("A5", { text: "t".repeat(400), anchor: { sessionId: SID, turn: 7, quote: "q".repeat(200) } })).tip.split("\n");
  A.equal(tl[1].length, 300); A.ok(tl[1].endsWith("…")); A.equal(tl[2].length, 122, "the quote's first 120 in quotes"); A.ok(tl[2].startsWith("“") && tl[2].endsWith("”"));
  A.equal(M("question", q("Q2", { text: "Why?", anchor: { sessionId: SID, turn: 7 } })).tip, "Why?", "no quote");
  // drafted (2026-11-11): an answer typed or picked that has not reached the agent, on an open row (the tick
  // shows it, 2026-12-08), a suggestion and a deferred ask (the word "drafted", dim); gone once the sheet lands.
  const DR = (o, c = ctx) => M("ask", ask("A5", { draft: "Two lines\nof answer", ...o }), c);
  A.equal(DR({}).drafted, true, "open with a draft: drafted"); A.deepEqual(DR({}).tick, { tip: "Answered, not pasted yet" }, "...shown as the tick"); A.equal(DR({}).state.word, "answer ready", "...its state word (in the tooltip)");
  A.equal(DR({ level: "optional" }).drafted, true, "a suggestion with a draft: drafted");
  A.deepEqual(DR({ level: "optional" }).state, { word: "drafted", tone: "dim" }, "...the dim word, not accent");
  A.deepEqual([DR({ level: "optional" }).look, DR({ level: "optional" }).tick], [null, null], "...a suggestion's row as before: no tick (its word says drafted)");
  A.equal(DR({ level: "needed" }, { ...ctx, threshold: "blocking" }).state.word, "drafted", "a needed ask below a blocking threshold (the maintainer's): drafted");
  A.equal(DR({ status: "deferred" }).drafted, true, "deferred with a draft: drafted"); A.deepEqual(DR({ status: "deferred" }).state, { word: "drafted", tone: "dim" });
  for (const status of ["answered", "resolved", "dismissed"]) {
    A.equal(DR({ status }).drafted, false, `${status}: the mark clears (the draft is kept by the store)`);
    A.notEqual(DR({ status, level: "optional" }).state.word, "drafted", `${status} suggestion: no drafted word`);
  }
  A.equal(DR({ status: "resolved", resolvedBy: "answer" }).state.word, "answered by you", "the sheet landed and took: its own word");
  A.equal(DR({ draft: "   " }).drafted, false, "a blank draft is no answer");
  A.equal(M("ask", ask("A5")).drafted, false, "no draft");
  A.equal(M("question", q("Q2", { draft: "x" })).drafted, false, "a question is never drafted");
  // Reopened after its sheet landed: the draft is what landed (the store's answer, squashed, whole up to
  // LIMITS.answer), so not drafted; a new draft typed after it is, an edit that keeps the old start too
  // (review fix 4, 2026-11-11: compared whole, no longer by prefix).
  A.equal(DR({ level: "optional", answer: "Two lines of answer" }).drafted, false, "reopened, the draft is the answer that landed: not drafted");
  A.equal(DR({ level: "optional", draft: "Two lines\n\n  of answer\n", answer: "Two lines\nof answer" }).drafted, false, "...compared squashed (the sheet drops blank lines and indents)");
  A.equal(DR({ level: "optional", draft: "x".repeat(3000), answer: "x".repeat(3000) }).drafted, false, "...a long one recorded whole");
  A.equal(DR({ level: "optional", answer: "something else" }).drafted, true, "...a new answer typed since: drafted");
  A.equal(DR({ draft: "No, use the replica", answer: "No" }).drafted, true, "4: reopened, an answer edited after it landed (\"No\" landed, \"No, use the replica\" typed): drafted");
  A.equal(DR({ level: "optional", draft: "x".repeat(500), answer: "x".repeat(400) }).drafted, true, "4: ...an answer longer than the one recorded too");
  A.equal(LS.draftPending(ask("A5", { draft: "a" })), true); A.equal(LS.draftPending(null), false); A.equal(LS.draftPending(q("Q5", { draft: "a" })), false);
  A.equal(DR({ level: "optional" }).tip.split("\n").at(-1), "Your answer, not sent yet: Two lines of answer", "the tooltip ends with the answer, on one line");
  A.ok(!M("ask", ask("A5")).tip.includes("not sent"), "no draft: the tooltip as before");
  // The summary (2026-11-23): its first 300 characters after the text and the quote, line breaks kept, before
  // the answer; none, no line; a question's never (it has none).
  { const SUM = "Reply **yes** to approve:\n- the five rows of the table";
    A.equal(M("ask", ask("A5", { text: "Pick one", summary: SUM, anchor: { sessionId: SID, turn: 7, quote: "Which pool mode?" } })).tip,
      `Needed, a decision. Ask 5, open\nPick one\n“Which pool mode?”\nWhat to do: ${SUM}`, "its words, text, quote, then what to do (its line breaks kept)");
    A.equal(M("ask", ask("A5", { text: "Pick one", level: "optional", summary: SUM, anchor: { sessionId: SID, turn: 7, quote: "Which pool mode?" } })).tip,
      `Pick one\n“Which pool mode?”\nWhat to do: ${SUM}`, "a suggestion's tooltip as before: text, quote, then what to do");
    const long = M("ask", ask("A5", { text: "Pick one", summary: "s".repeat(700) })).tip.split("\n").at(-1);
    A.equal(long.length, "What to do: ".length + 300, "the summary's first 300 characters"); A.ok(long.endsWith("…"));
    const withDraft = DR({ summary: "  Say which night.  " }).tip.split("\n");
    A.deepEqual(withDraft.slice(-2), ["What to do: Say which night.", "Your answer, not sent yet: Two lines of answer"], "the summary before the answer, trimmed");
    A.ok(!M("ask", ask("A5", { summary: "   " })).tip.includes("What to do"), "a blank summary is none");
    A.ok(!M("question", q("Q2", { text: "Why?", summary: "not for a question" })).tip.includes("What to do"), "a question: no summary line");
    A.ok(M("ask", ask("A5", { summary: "Archived too", archiveFile: "items-1-abcdef.jsonl", status: "resolved" })).tip.includes("What to do: Archived too"), "an archived ask's tooltip has it too");
    A.equal(LS.summaryOf(ask("A5", { summary: "  x \n" })), "x"); A.equal(LS.summaryOf(ask("A5")), ""); A.equal(LS.summaryOf(ask("A5", { summary: 7 })), "", "not a string: none");
    A.equal(LS.summaryOf(q("Q2", { summary: "x" })), "", "summaryOf: agent asks only"); A.equal(LS.summaryOf(null), "");
    // The checklist's lines and what WHAT TO DO shows (2026-12-08, Asks.md 17).
    const CL = ["The oven's top temperature", "  Its inner width in cm ", "", 7, "Gas or electric"];
    A.deepEqual(LS.checklistOf(ask("A5", { checklist: CL })), ["The oven's top temperature", "Its inner width in cm", "Gas or electric"], "checklistOf: strings, trimmed, blanks and others out");
    A.deepEqual(LS.checklistOf(ask("A5")), []); A.deepEqual(LS.checklistOf(ask("A5", { checklist: "x" })), [], "not a list: none");
    A.deepEqual(LS.checklistOf(q("Q2", { checklist: ["a", "b"] })), [], "checklistOf: agent asks only"); A.deepEqual(LS.checklistOf(null), []);
    A.equal(LS.todoOf(ask("A5", { summary: "Three facts about your oven.", checklist: CL })),
      "Three facts about your oven.\n\n1. The oven's top temperature\n2. Its inner width in cm\n3. Gas or electric", "todoOf: the summary, a blank line, the lines numbered");
    A.equal(LS.todoOf(ask("A5", { summary: " x " })), "x", "todoOf: no checklist, the summary alone");
    A.equal(LS.todoOf(ask("A5", { checklist: ["a", "b"] })), "1. a\n2. b", "todoOf: no summary, the lines alone");
    A.equal(LS.todoOf(ask("A5")), "", "todoOf: neither, nothing"); A.equal(LS.todoOf(q("Q2", { summary: "x", checklist: ["a", "b"] })), ""); }

  // ── the asks in a turn's group (2026-12-08, chartr P-0011; Detail.md 11): a card for what blocks, one line for the
  // rest, a tick for what is answered, the words in the tooltip ──
  { const WD = await import(`${dir}/words.js`);
    const SHORT = "Choose the oven for the sourdough bake", LONG = `Choose the oven for the sourdough bake ${"and say which rack it goes on ".repeat(12)}`.trim();
    const look = (o, c = ctx) => M("ask", ask("A5", { kind: "decide", ...o }), c);
    // A blocking ask, short and long: a card; its request the first line (cut at 160 with "…", the panel cuts it at two
    // lines on screen); the words first in the tooltip, the text after them (cut at 300); its name the request, then them.
    const bs = look({ level: "blocking", blocking: true, text: SHORT });
    A.equal(bs.look, "card", "blocking: a card"); A.deepEqual(bs.glyph, ["◆", "blocked", null], "...the diamond in the blocked colour"); A.equal(bs.text, SHORT, "...its request whole");
    A.equal(bs.tip, `Blocking, a decision. Ask 5, open\n${SHORT}\n“the quote of A5”`, "...its tooltip: level, kind, handle, state, then the text and the quote");
    A.equal(bs.name, `${SHORT}. Blocking, a decision. Ask 5, open`, "...its accessible name: the request, then the words");
    A.deepEqual([bs.tick, bs.bar], [null, null], "...no answer, no checklist: no tick, no segments");
    A.deepEqual(bs.quick, { done: true, promote: false }, "...Done (on hover and the cursor)");
    const bl = look({ level: "blocking", blocking: true, text: LONG });
    A.equal(bl.look, "card"); A.equal(bl.text, LS.firstLine(LONG), "a long request: its first line cut at 160"); A.ok(bl.text.length <= 160 && bl.text.endsWith("…"));
    A.equal(bl.tip.split("\n")[1], LONG.length > 300 ? `${LONG.slice(0, 299).trimEnd()}…` : LONG, "...its tooltip has the request (its first 300)");
    A.ok(bl.name.startsWith(LONG.slice(0, 200)) && bl.name.endsWith("… Blocking, a decision. Ask 5, open"), "...and its name (the cut's \"…\" its stop)");
    A.equal(look({ level: undefined, blocking: true, text: SHORT }).look, "card", "a legacy blocking: true is a card too");
    // A needed ask: one line; its words.
    const nd = look({ kind: "provide", text: SHORT });
    A.equal(nd.look, "line", "needed: one line"); A.deepEqual(nd.glyph, ["●", "accent", null], "...its marker in its level's colour");
    A.equal(nd.tip.split("\n")[0], "Needed, something to give. Ask 5, open"); A.deepEqual([nd.tick, nd.bar], [null, null]);
    A.equal(look({ repeatOf: "rq_x" }).tip.split("\n")[0], "Needed, a decision. Ask 5, raised again", "raised again: its state in the words");
    A.equal(look({ kind: "confirm", level: "optional", promoted: true }).look, "line", "a promoted suggestion: a line");
    A.equal(look({ kind: "confirm", level: "optional", promoted: true }).tip.split("\n")[0], "Optional, a yes or no. Ask 5, open");
    A.equal(look({ kind: "weird" }).tip.split("\n")[0], "Needed, weird. Ask 5, open", "a kind with no words: as it is");
    A.equal(look({ kind: undefined }).tip.split("\n")[0], "Needed. Ask 5, open", "no kind: the level alone");
    // Drafted (an answer typed or picked, not sent): the tick, "Answered, not pasted yet"; its words "answer ready"; the
    // tooltip ends with the answer. On a card too.
    const dr = look({ draft: "The left oven, middle rack" });
    A.deepEqual(dr.tick, { tip: "Answered, not pasted yet" }, "drafted: the tick"); A.equal(dr.tip.split("\n")[0], "Needed, a decision. Ask 5, answer ready");
    A.equal(dr.tip.split("\n").at(-1), "Your answer, not sent yet: The left oven, middle rack");
    A.deepEqual([look({ level: "blocking", draft: "Yes" }).look, look({ level: "blocking", draft: "Yes" }).tick?.tip], ["card", "Answered, not pasted yet"], "a blocking ask drafted: a card with its tick");
    A.equal(look({ draft: "  \n " }).tick, null, "a blank draft: no tick");
    A.deepEqual(look({ draft: "No", answer: "No" }).tick, { tip: "Answered, not pasted yet" }, "reopened with the answer that landed as its draft: ticked, as the dialog's rail ticks it (the sheet would carry it)");
    // Answered (the sheet landed, the reply not ended): a line, ticked "sent", whatever its level.
    const an = look({ status: "answered", answer: "Yes", draft: "Yes", level: "blocking" });
    A.deepEqual([an.look, an.tick?.tip, an.glyph[0]], ["line", "Answered, sent to the agent", "◐"], "answered: a line (no longer blocking you), ticked as sent, its glyph as before");
    A.equal(an.tip.split("\n")[0], "Blocking, a decision. Ask 5, answered"); A.equal(an.drafted, false);
    A.equal(look({ status: "rejoin_pending" }).look, "line", "rejoining: a line");
    // A checklist ask: its segments, one a line (checklistOf's), as many filled as its draft answers (since 2026-12-08,
    // chartr P-0008: listing.js checklistAnswered, the dialog's reading of the draft's head); on a card too.
    const CLL = ["The oven's top temperature", "", "Its inner width in cm", "Gas or electric"];
    const cl = look({ kind: "provide", checklist: CLL });
    A.deepEqual(cl.bar, { of: 3, filled: 0, tip: "0 of 3 answered" }, "a checklist with no answer: its segments, none filled");
    A.deepEqual(look({ level: "blocking", checklist: ["a", "b"] }).bar, { of: 2, filled: 0, tip: "0 of 2 answered" }, "...on a card too");
    A.deepEqual(look({ level: "blocking", checklist: ["a", "b"], draft: "1. hot" }).tick, { tip: "Answered, not pasted yet" }, "...and its tick when drafted");
    A.deepEqual(look({ level: "blocking", checklist: ["a", "b"], draft: "1. hot" }).bar, { of: 2, filled: 1, tip: "1 of 2 answered" }, "...one line answered: one segment filled");
    for (const [draft, filled, why] of [["1. 250 °C\n3. Gas", 2, "some lines, out of a row"], ["1. 250 °C\n2. 60\n3. Gas", 3, "all"],
      ["1. 250 °C\n3. Gas\nand a stone", 2, "then words typed"], ["The oven gets to 250, gas.", 0, "a draft typed by hand that does not fit"],
      ["4. past the checklist", 0, "a line numbered past the checklist"], ["1. 250 °C\n", 0, "a head and a lone line break: none (as the dialog reads it)"],
      ["2. 60\n1. 250 °C", 1, "out of order: the first alone"], ["1. a\n\n3. c", 1, "a blank line ends it"]])
      A.deepEqual(look({ kind: "provide", checklist: CLL, draft }).bar, { of: 3, filled, tip: `${filled} of 3 answered` }, `segments filled: ${why}`);
    A.deepEqual(look({ status: "answered", answer: "x", kind: "provide", checklist: CLL, draft: "1. 250 °C\n2. 60" }).bar?.filled, 2, "an answered ask: the draft it kept");
    A.deepEqual([LS.checklistAnswered(ask("A5", { draft: "1. a" })), LS.checklistAnswered(q("Q2", { checklist: ["a", "b"], draft: "1. a" })), LS.checklistAnswered(null)], [0, 0, 0],
      "checklistAnswered: no checklist, a question, nothing: 0");
    // Unchanged: a suggestion below the threshold (its pill, its word, its tooltip), a candidate, deferred, closed and
    // archived asks, a question.
    const sg = look({ level: "optional", draft: "x", checklist: ["a", "b"] });
    A.deepEqual([sg.look, sg.tick, sg.bar, sg.name], [null, null, null, null], "a suggestion: as before (no card, line, tick or segments)");
    A.deepEqual(sg.pill, { text: "optional", tone: "dim" }); A.equal(sg.state.word, "drafted"); A.ok(!sg.tip.startsWith("Optional"), "...its tooltip without the words");
    A.equal(look({ level: "needed" }, { ...ctx, threshold: "blocking" }).look, null, "a needed ask below a blocking threshold: a suggestion, as before");
    A.equal(look({ level: "blocking" }, { ...ctx, threshold: "blocking" }).look, "card", "...and a blocking one a card at every threshold");
    A.equal(look({ level: "optional" }, { ...ctx, threshold: "optional" }).look, "line", "at threshold optional an optional ask counts: a line");
    for (const o of [{ status: "deferred", draft: "x" }, { status: "resolved" }, { status: "dismissed" }, { status: "dismissed", dismissedBy: "lapse" }])
      A.deepEqual([look(o).look, look(o).tick], [null, null], `${JSON.stringify(o)}: as before`);
    A.equal(M("question", q("Q2", { draft: "x" })).look, null, "a question: as before");
    // askLook directly, and the words.
    A.equal(LS.askLook(ask("A1", { level: "blocking" }), "needed"), "card"); A.equal(LS.askLook(ask("A1"), "needed"), "line"); A.equal(LS.askLook(ask("A1"), "blocking"), null);
    A.equal(LS.askLook(ask("A1", { status: "unconfirmed", levelHint: "blocking", level: undefined }), "optional"), null, "a candidate: none, at any threshold");
    A.equal(LS.askLook(ask("A1", { archiveFile: "items-1-aaaaaa.jsonl" }), "needed"), null, "an archived record: none"); A.equal(LS.askLook(q("Q1"), "needed"), null); A.equal(LS.askLook(null, "needed"), null);
    A.equal(WD.askRowWords({ level: "blocking", kind: "confirm", handle: "A25", state: "open" }), "Blocking, a yes or no. Ask 25, open");
    A.equal(WD.askRowWords({ kind: "review" }), "Something to review", "no level, no facts: the kind alone"); A.equal(WD.askRowWords(), "");
    A.equal(WD.askRowName("OK to bake it tonight?", "Needed, a yes or no. Ask 3, open"), "OK to bake it tonight? Needed, a yes or no. Ask 3, open", "a request that ends in its own stop keeps it");
    A.equal(WD.askRowName("", "x"), "x"); A.equal(WD.askRowName("y", null), "y");
    A.equal(WD.TICK_DRAFTED, "Answered, not pasted yet"); A.equal(WD.TICK_SENT, "Answered, sent to the agent"); A.equal(WD.checklistBarWords(1, 4), "1 of 4 answered"); }
  // ── the turn tag (2026-12-10, Detail.md 19): a card or a line names its turn when the list holds asks of more than one
  // turn (ctx.turnTag, which the panel works out over the whole list: manyTurns); its tooltip, the row's tooltip and its
  // accessible name say the same; no tag on any other row, nor when the list is of one turn ──
  { const WD = await import(`${dir}/words.js`), many = { ...ctx, turnTag: true };
    const at = (h, turn, o = {}) => ask(h, { anchor: { sessionId: SID, turn, quote: `the quote of ${h}`, settled: true }, ...o });
    const card = M("ask", at("A3", 172, { level: "blocking", kind: "confirm" }), many), line = M("ask", at("A4", 9, { kind: "provide" }), many);
    A.deepEqual(card.tag, { text: "turn 172", tip: "Asked at turn 172" }, "several turns: a card's tag names its turn, its tooltip says when");
    A.deepEqual(line.tag, { text: "turn 9", tip: "Asked at turn 9" }, "...and a line's");
    A.equal(card.tip.split("\n")[0], "Blocking, a yes or no. Ask 3, turn 172, open", "...the row's tooltip names the turn after the handle");
    A.ok(card.name.endsWith("Blocking, a yes or no. Ask 3, turn 172, open"), "...and so does its accessible name");
    A.equal(M("ask", at("A4", 9, { status: "answered", answer: "Rye", draft: "Rye" }), many).tag?.text, "turn 9", "an answered line: tagged too");
    A.equal(M("ask", at("A4", 9, { status: "rejoin_pending" }), many).tag?.text, "turn 9", "...and a rejoining one");
    const one = M("ask", at("A3", 172, { level: "blocking", kind: "confirm" }));
    A.deepEqual([one.tag, one.tip.split("\n")[0]], [null, "Blocking, a yes or no. Ask 3, open"], "one turn (no turnTag): no tag, and the words as before");
    A.equal(M("ask", at("A3", 172), { ...ctx, turnTag: false }).tag, null, "turnTag false: no tag");
    for (const [what, x] of [["a suggestion", at("A5", 4, { level: "optional" })], ["a candidate", at("A6", 4, { status: "unconfirmed", levelHint: "needed", level: undefined })],
      ["a deferred ask", at("A7", 4, { status: "deferred" })], ["a closed ask", at("A8", 4, { status: "resolved" })], ["an archived record", at("A9", 4, { archiveFile: "items-1-aaaaaa.jsonl" })]])
      A.equal(M("ask", x, many).tag, null, `${what}: no tag (it is not on the list)`);
    A.equal(M("question", q("Q2"), many).tag, null, "a question: no tag"); A.equal(M("pin", pins["pn_test-pin-0001"], many).tag, null, "a pin: none");
    A.equal(M("branch", branches.br_1, many).tag, null, "a branch: none");
    A.equal(M("ask", ask("A2", { anchor: { sessionId: SID, settled: true } }), many).tag, null, "no turn known: no tag");
    A.equal(WD.turnTagWords(17), "turn 17"); A.equal(WD.turnTagTip(17), "Asked at turn 17");
    A.equal(WD.askRowWords({ level: "needed", kind: "decide", handle: "A2", turn: 5, state: "answer ready" }), "Needed, a decision. Ask 2, turn 5, answer ready");
    A.equal(WD.askRowWords({ level: "needed", kind: "decide", handle: "A2", turn: 0, state: "open" }), "Needed, a decision. Ask 2, turn 0, open", "turn 0 is a turn"); }
  // pins
  m = M("pin", pins["pn_test-pin-0001"]);
  A.equal(m.key, "pin:pn_test-pin-0001"); A.equal(m.kind, "pin"); A.equal(m.handle, "Pin 1"); A.equal(m.pill, null); A.equal(m.text, "Pinned passage P1");
  A.deepEqual(m.quick, { done: false, promote: false }, "pins have no quick action");
  A.deepEqual([m.look, m.tick, m.bar, m.name], [null, null, null, null], "a pin's row as before");
  A.deepEqual(m.glyph, ["•", "accent", "pin"]);
  A.deepEqual(M("pin", pin("P3", { status: "archived" })).glyph, ["•", "dim", "pin"]);
  A.equal(M("pin", pin("P3", { note: "the key one" })).tip, "Pinned passage P3\nNote: the key one", "a pin's tooltip adds its note");
  // branches
  m = M("branch", branches.br_1);
  A.equal(m.key, "branch:br_1"); A.equal(m.kind, "branch"); A.equal(m.sessionId, SID);
  A.equal(m.handle, "branch of Question 1"); A.deepEqual(m.pill, { text: "br-q1-aaaa", tone: "dim" }); A.equal(m.text, "Question text Q1");
  A.deepEqual(m.state, { word: "working", tone: "working" });
  A.deepEqual(m.glyph, ["↳", "working", "spinner"], "a working branch spins");
  A.deepEqual(M("branch", branches.br_3).glyph, ["↳", "blocked", "git-branch"]);
  A.deepEqual(m.quick, { done: false, promote: false }, "branches have no quick action");
  A.deepEqual([m.look, m.tick, m.bar, m.name], [null, null, null, null], "a branch's row as before");
  A.equal(M("branch", { id: "br_z", requestId: "rq_gone", name: null, status: "launching" }).handle, "branch of a question", "its question gone");

  // ── choicesOf (2026-12-08, docs/design/Asks-UX.md 5.3): an ask's choices, one reading for the dialog's chips ──
  { const Wd = await import(`${dir}/words.js`);
    const C = LS.choicesOf, none = { options: [], recommended: null, implied: false };
    A.deepEqual([...Wd.YES_NO], ["Yes", "No"], "words.js YES_NO: the two words"); A.ok(Object.isFrozen(Wd.YES_NO), "...frozen");
    const two = ["Publish the pie recipe tonight", "Hold it for the weekend issue"];
    A.deepEqual(C(ask("A5", { options: two, recommended: two[1] })), { options: two, recommended: two[1], implied: false }, "options with a recommendation: its own, starred");
    A.deepEqual(C(ask("A5", { options: two })), { options: two, recommended: null, implied: false }, "options without one: no recommendation");
    A.deepEqual(C(ask("A5", { options: two, recommended: null })), { options: two, recommended: null, implied: false }, "...recommended null");
    A.equal(C(ask("A5", { options: two, recommended: "Neither of them" })).recommended, null, "a recommendation that names no option: none");
    const yn = { options: ["Yes", "No"], recommended: null, implied: true };
    A.deepEqual(C(ask("A5", { kind: "confirm" })), yn, "a confirm with no options: Yes and No, implied, no recommendation");
    A.deepEqual(C(ask("A5", { kind: "confirm", options: [] })), yn, "...an empty list too");
    A.deepEqual(C(ask("A5", { kind: "confirm", options: null, recommended: "Yes" })), yn, "...null too, and a stray recommendation is not starred");
    A.deepEqual(C(ask("A5", { kind: "confirm", status: "unconfirmed", levelHint: "needed", level: undefined })), yn, "a candidate confirm: Yes and No (shown, never picked: views.js)");
    A.deepEqual(C(ask("A5", { kind: "confirm", options: ["Swap in the gluten-free crust", "Keep the usual crust"], recommended: "Keep the usual crust" })),
      { options: ["Swap in the gluten-free crust", "Keep the usual crust"], recommended: "Keep the usual crust", implied: false }, "a confirm with options: its own, not implied");
    A.deepEqual(C(ask("A5")), none, "a decide with none: no choices");
    A.deepEqual(C(ask("A5", { options: [] })), none, "...an empty list");
    for (const k of ["do", "provide", "review"]) A.deepEqual(C(ask("A5", { kind: k })), none, `a ${k} with none: no choices`);
    A.deepEqual(C(ask("A5", { kind: "provide", options: two })).options, two, "a provide with options: its own (any kind)");
    A.deepEqual(C(q("Q2", { options: two, recommended: two[0] })), none, "a question: no choices, whatever it carries");
    A.deepEqual(C(q("Q2", { kind: "confirm" })), none, "...even one marked confirm");
    A.deepEqual(C(pins["pn_test-pin-0001"]), none, "a pin: no choices");
    A.deepEqual(C(branches.br_1), none, "a branch: no choices");
    A.deepEqual(C(null), none); A.deepEqual(C(undefined), none);
    const it5 = ask("A5", { options: two }), got = C(it5); got.options.push("x");
    A.deepEqual(it5.options, two, "a fresh array: the item's options untouched");
    const yes = C(ask("A5", { kind: "confirm" })); yes.options.push("Maybe");
    A.deepEqual(C(ask("A5", { kind: "confirm" })).options, ["Yes", "No"], "...and YES_NO untouched"); }

  // ── the row at 280 px (Detail.md 6.1): the state word capped and truncated, the text kept ───────
  A.deepEqual(LS.ROW, { stateMaxW: 104, textMinW: 48, stateChars: 20, cardLines: 2, cardLineH: 18, tagTextMinW: 120 }, "ROW (sheetHowMinW went with the words beside the paste button, chartr P-0013; tagTextMinW, the request's least width beside a turn tag, 2026-12-10)");
  const words = new Set();
  const addW = (kind, x, c = ctx) => words.add(S(kind, x, c).word);
  for (const status of ["open", "answered", "resolved", "dismissed", "deferred", "unconfirmed"]) {
    for (const o of [{}, { draft: "x" }, { repeatOf: "rq_x" }, { level: "blocking" }, { level: "optional" }, { resolvedBy: "answer" }, { resolvedBy: "agent" },
      { resolvedBy: "branch" }, { dismissedBy: "clear" }, { dismissedBy: "lapse" }]) addW("ask", ask("A1", { status, ...o }));
  }
  for (const status of ["open", "answered", "resolved", "dismissed", "deferred", "rejoin_pending"]) {
    for (const o of [{}, { askedAtTurn: 1234 }, { resolvedBy: "branch" }, { dismissedBy: "clear" }, { anchor: { sessionId: SID, turn: 7, settled: false } }]) addW("question", q("Q9", { status, ...o }));
  }
  for (const live of Object.keys(LS.BR_WORD)) { addW("branch", { ...branches.br_1, live }); addW("question", qBr, { ...ctx, branchLive: () => live }); }
  for (const o of [{ status: "archived" }, { answeredIn: [{ question: qPins.id }] }, { usedIn: [{ question: qPins.id }] }, { usedIn: [{ question: qSent.id }] },
    { anchor: { sessionId: SID, turn: 5, verified: null } }, { createdAt: NOW - 59 * 60e3 }, { createdAt: NOW - 23 * 3600e3 }, { createdAt: NOW - 29 * DAY }, { createdAt: NOW - 400 * DAY }]) addW("pin", pin("P7", o));
  const longest = [...words].sort((a, b) => b.length - a.length)[0];
  A.ok(words.size > 30, `the words of every known status (${words.size})`);
  A.ok(longest.length <= LS.ROW.stateChars, `every state word fits ROW.stateChars (${LS.ROW.stateChars}); the longest: “${longest}” (${longest.length})`);
  const lrow = (src("panel.js").match(/^  listRow\([^)]*\) \{[\s\S]*?^  \}$/m) ?? [""])[0];
  A.ok(/\.flex_1\(\)\.min_w\(ROW\.textMinW\)\.truncate\(\)/.test(lrow), "panel.js listRow: the text keeps ROW.textMinW");
  A.ok(/\.flex_shrink_1\(\)\.min_w\(0\)\.max_w\(ROW\.stateMaxW\)\.truncate\(\)[^\n]*m\.state\.word/.test(lrow), "panel.js listRow: the state word is capped at ROW.stateMaxW and truncates");
  A.ok(!/flex_none\(\)[^\n]*m\.state\.word/.test(lrow), "panel.js listRow: the state word is no longer flex_none");
  // The asks in a turn's group, as text (2026-12-08, chartr P-0011): listRow hands a card or a line to askRow, which
  // draws the request alone (no handle, pill or state word), the tick, a checklist's segments and Done as an icon;
  // one entry of the cursor each (rowEntry, as any row); no row pastes.
  const psrc0 = src("panel.js");
  const arow = (psrc0.match(/^  askRow\([^)]*\) \{[\s\S]*?^  \}$/m) ?? [""])[0];
  A.ok(/^    if \(m\.look\) return this\.askRow\(t, st, s, m, x, o\);$/m.test(lrow), "listRow: a card or a line is askRow's");
  A.ok(arow.length > 0, "panel.js askRow");
  A.ok(!/m\.handle|m\.pill|m\.state/.test(arow), "askRow: no handle, pill or state word on the surface");
  A.ok(/const domId = `row-\$\{m\.id\}/.test(arow), "askRow: the row's id is a row's (row-<id>)");
  A.ok(/\.tooltip\(m\.tip\)/.test(arow) && /\.role\("button"\)\.accessibility_label\(m\.name\)/.test(arow), "askRow: its tooltip and accessible name carry the words");
  A.ok(/\.role\("image"\)\.accessibility_label\(m\.tick\.tip\)\.tooltip\(m\.tick\.tip\)\.child\(frameIcon\("done", t\.done, 14\)\)/.test(arow), "askRow: the tick is the dialog's done icon in the done colour, its words its name and tooltip");
  A.ok(/m\.quick\.done && \(hov \|\| cur\)\s*\? iconButton\(t, `qdone-\$\{m\.id\}`, "done", [^\n]*\{ bare: true, word: FRAME_WORDS\.done \}\)/.test(arow), "askRow: Done as the done icon on the hovered or cursor row, its word its name and tooltip");
  A.ok(/\.max_h\(ROW\.cardLines \* L\)\.overflow_hidden\(\)\.line_height\(`\$\{L\}px`\)/.test(arow) && (arow.match(/this\.noteCut\(m\.id, "(box|text)"/g) ?? []).length === 2
    && /\.when\(cut, \(el\) => el\.child\(div\(\)\.id\(`row-more-\$\{m\.id\}`\)\.absolute\(\)\.right\(0\)\.bottom\(0\)/.test(arow), "askRow: the card's request cut at two lines by height, both heights measured, a … drawn when cut");
  A.ok(/m\.bar \? h_flex\(\)[^\n]*\n\s*\.role\("progress_indicator"\)\.accessibility_label\(m\.bar\.tip\)\.tooltip\(m\.bar\.tip\)/.test(arow), "askRow: the segments, their words their name and tooltip");
  A.ok(/this\.put\(out, this\.listRow\(t, st, s, m, x, \{ \.\.\.o, dup: this\.entrySeen\.has\(m\.key\) \}\), m\.key, /.test(psrc0), "rowEntry: a card or a line is one entry of the cursor, as any row");
  A.ok(!/qpaste|copyAnswer\(/.test((psrc0.match(/^  listRow\([\s\S]*?^  rowCut\(/m) ?? ["qpaste"])[0]), "no row pastes: no qpaste, no copyAnswer in listRow or askRow");
  // The turn tag (2026-12-10, Detail.md 19), as text: small and dim, cut first (it shrinks to nothing, min_w 0), at the
  // right of the row after Done and before the tick's column, its tooltip the model's; the request keeps
  // ROW.tagTextMinW beside it.
  A.ok(/const tag = m\.tag \? div\(\)\.id\(`row-turn-\$\{m\.id\}`\)\.flex_shrink_1\(\)\.min_w\(0\)\.h\(lineH\)\.line_height\(`\$\{lineH\}px`\)\.truncate\(\)\s*\.text_size\(t\.ts\(10\.5\)\)\.text_color\(t\.dim\)\.tooltip\(m\.tag\.tip\)\.child\(m\.tag\.text\) : null;/.test(arow),
    "askRow: the tag, its words the model's, dim at 10.5, on the first line, shrinking and cut with an ellipsis, its tooltip the model's");
  A.ok(/\.when\(Boolean\(done\), \(el\) => el\.child\(done\)\)\s*\.when\(Boolean\(tag\), \(el\) => el\.child\(tag\)\)\s*\.child\(tick\);/.test(arow), "...at the right, after Done and before the tick's column");
  A.ok(/const main = v_flex\(\)\.flex_1\(\)\.min_w\(m\.tag \? ROW\.tagTextMinW : 0\)/.test(arow), "...the request's column keeps ROW.tagTextMinW beside a tag (unscaled), so the tag gives way before the request does");
  { // ...and the row fits the panel's 280 px minimum with it, at text scale 1.6, a hovered card the widest case: the
    // panel's border (2), the list's padding (16), the card's padding and line (22), the marker (t.ts(12)), Done (24),
    // the tick (14), four gaps of 8, and the request's 120.
    const fixed = 2 + 16 + 22 + 12 * 1.6 + 24 + 14 + 4 * 8;
    A.ok(fixed + LS.ROW.tagTextMinW <= 280, `a hovered card at 280 px and text scale 1.6: ${fixed + LS.ROW.tagTextMinW} px fit, the tag cut first`); }
  A.ok(!/m\.tag/.test(lrow), "listRow draws no tag (no row of its has one)");
  { // The cut's rule, evaluated from the source: noteCut and rowCut as one class.
    const nc = (psrc0.match(/^  noteCut\(id, key, h, cx\) \{[\s\S]*?^  \}$/m) ?? [""])[0], rc = (psrc0.match(/^  rowCut\(id\) \{[^\n]*\}$/m) ?? [""])[0];
    A.ok(nc && rc, "panel.js noteCut and rowCut");
    const K = new Function(`return class { constructor() { this.cutFit = new Map(); }\n${nc}\n${rc}\n};`)();
    const k = new K(); let n = 0; const cx = { notify: () => { n++; } };
    k.noteCut("a", "box", 36, cx); A.deepEqual([k.rowCut("a"), n], [false, 0], "cut: the box alone measured, not cut");
    k.noteCut("a", "text", 54, cx); A.deepEqual([k.rowCut("a"), n], [true, 1], "...the text taller than the box: cut, one redraw");
    k.noteCut("a", "text", 54, cx); A.equal(n, 1, "...the same measure again: no redraw");
    k.noteCut("a", "text", 36.8, cx); A.deepEqual([k.rowCut("a"), n], [false, 2], "...within a pixel of the box: not cut");
    k.noteCut("a", "box", NaN, cx); k.noteCut("a", "box", -1, cx); A.equal(k.cutFit.get("a").box, 36, "...a measure that is no height is ignored");
    A.equal(k.rowCut("never"), false, "never measured: not cut");
    for (let i = 0; i < 250; i++) k.noteCut(`x${i}`, "box", 1, cx);
    A.equal(k.cutFit.size, 200, "the newest 200 cards' measures are kept"); A.ok(k.cutFit.has("x249") && !k.cutFit.has("a")); }
  // ── the paste block (2026-12-08, chartr P-0013; Detail.md 12; one for the list since 2026-12-10, section 19): the bar
  // and the one button, no words beside it ──
  // listing.js sheetModel at none, some and all answered, paste into the prompt on and off; the bar agrees with the
  // rows' ticks; the rows of several turns in one block; then panel.js pasteBlock, pasteKey and views.js shareBar /
  // primaryButton as text.
  { const WD = await import(`${dir}/words.js`), SM = LS.sheetModel;
    const open = (h, o = {}) => ask(h, { anchor: { sessionId: SID, turn: 12, settled: true }, ...o });
    const a = open("A21"), b = open("A22", { level: "blocking" }), dr = open("A23", { draft: "Reassign them to the editor" }), sent = open("A24", { status: "answered", draft: "Yes", answer: "Yes" });
    const some = SM({ rows: [b, dr, a, sent], terminal: "t3" });
    A.deepEqual([some.show, some.n, some.done, some.of], [true, 1, 2, 4], "some answered: shown; one answer to paste (the draft), two ticked (the draft and the one sent) of four");
    A.equal(some.share, 0.5); A.deepEqual(some.bar, { tip: "2 of 4 answered" }, "the bar's name and tooltip: N of M answered");
    A.deepEqual(some.button, { label: "Paste 1", name: "Paste 1 answer", keycap: "⌘↵", disabled: false, tip: "Paste 1 answer into pane t3 (⌘Enter): pasted into the prompt, never sent" },
      "the button: the dialog rail's words (Paste N, the keycap), its name the whole action, its tooltip what it does");
    const ticks = [b, dr, a, sent].filter((it) => M("ask", it, { ...ctx, threshold: "needed" }).tick).length;
    A.equal(ticks, some.done, "the bar counts exactly the rows the list ticks");
    const none = SM({ rows: [b, a], terminal: "t3" });
    A.deepEqual([none.show, none.n, none.done, none.of, none.share], [true, 0, 0, 2, 0], "none answered: shown, nothing to paste, an empty bar");
    A.deepEqual(none.bar, { tip: "0 of 2 answered" });
    A.deepEqual(none.button, { label: "Paste 0", name: "Paste 0 answers", keycap: "⌘↵", disabled: true, tip: WD.SHEET_NOTHING }, "...the button off, its tooltip why");
    A.equal(WD.SHEET_NOTHING, "No answer waiting to paste: open an ask to type one or pick an option");
    const all = SM({ rows: [dr, open("A25", { draft: "Hash it" })], terminal: "t3" });
    A.deepEqual([all.n, all.done, all.of, all.share, all.bar.tip, all.button.label, all.button.disabled], [2, 2, 2, 1, "2 of 2 answered", "Paste 2", false], "all answered: a full bar, Paste 2");
    const sentAll = SM({ rows: [sent, open("A26", { status: "answered", draft: "No", answer: "No" })], terminal: "t3" });
    A.deepEqual([sentAll.show, sentAll.n, sentAll.done, sentAll.of, sentAll.button.disabled, sentAll.button.tip], [true, 0, 2, 2, true, WD.SHEET_NOTHING],
      "all answered and sent: a full bar, nothing left to paste (the sheet landed), the button off");
    const off = SM({ rows: [b, dr, a, sent], terminal: "t3", paste: false });
    A.deepEqual(off.button, { label: "Copy 1", name: "Copy 1 answer", keycap: "⌘↵", disabled: false, tip: "Copy 1 answer for pane t3 (⌘Enter): clipboard + focus the pane; nothing is typed" },
      "paste into the prompt off: Copy N, clipboard and focus");
    A.deepEqual(SM({ rows: [b, a], paste: false }).button, { label: "Copy 0", name: "Copy 0 answers", keycap: "⌘↵", disabled: true, tip: WD.SHEET_NOTHING }, "...none answered, off");
    A.deepEqual(SM({ rows: [dr, open("A25", { draft: "x" })], paste: false }).button.label, "Copy 2", "...all answered, off");
    A.equal(SM({ rows: [dr] }).button.tip, "Paste 1 answer (⌘Enter): pasted into the prompt, never sent", "no pane known: the tooltip names none");
    // Below the threshold: its answers ride the sheet (Reader copyAnswers' rule), its rows are not on the bar.
    const sug = open("A27", { level: "optional", draft: "Keep it", updatedAt: Date.now() });
    const mixed = SM({ rows: [a], below: [sug, open("A28", { level: "optional" })] });
    A.deepEqual([mixed.n, mixed.done, mixed.of, mixed.bar.tip], [1, 0, 1, "0 of 1 answered"], "a suggestion's answer is pasted, the bar is the cards' and lines'");
    const onlyBelow = SM({ rows: [], below: [sug] });
    A.deepEqual([onlyBelow.show, onlyBelow.n, onlyBelow.bar, onlyBelow.share], [true, 1, null, 0], "no card or line, an answer below the threshold: shown, no bar");
    A.equal(SM({ rows: [], below: [open("A28", { level: "optional" })] }).show, false, "nothing drawn and nothing to paste: no block");
    A.equal(SM({ rows: [{ ...b, status: "resolved", __ghost: true }] }).show, false, "a row drawn only for its fade counts for nothing");
    A.deepEqual(SM({ rows: [open("A29", { draft: "   " })] }).n, 0, "a blank draft is no answer");
    const rj = SM({ rows: [open("A30", { status: "rejoin_pending", draft: "via the branch" })] });
    A.deepEqual([rj.n, rj.done], [0, 1], "rejoining with a draft: ticked as the row is, not pasted (not open)");
    A.deepEqual(SM(), { show: false, n: 0, done: 0, of: 0, share: 0, bar: null, button: { label: "Paste 0", name: "Paste 0 answers", keycap: "⌘↵", disabled: true, tip: WD.SHEET_NOTHING } }, "nothing given");
    A.equal(WD.sheetBarWords(3, 7), "3 of 7 answered"); A.equal(WD.sheetButtonTip(2, "t9", true), "Paste 2 answers into pane t9 (⌘Enter): pasted into the prompt, never sent");
    // One block for the list (2026-12-10, Detail.md 19): the rows of every turn, the answers of every turn. Five turns'
    // asks, two drafted in different turns, one sent, an old suggestion drafted (in OLDER THAN A DAY, its answer
    // waiting too): the bar over the five rows, the button over every waiting answer.
    const tn = (h, turn, o = {}) => ask(h, { anchor: { sessionId: SID, turn, settled: true }, ...o });
    const five = [tn("A41", 41, { level: "blocking" }), tn("A40", 40, { draft: "Bake at 220" }), tn("A39", 39), tn("A38", 38, { draft: "Rye" }),
      tn("A37", 37, { status: "answered", draft: "Yes", answer: "Yes" })];
    const oldSug = tn("A30", 30, { level: "optional", draft: "Later", updatedAt: Date.now() - 2 * DAY });
    const across = SM({ rows: five, below: [oldSug], terminal: "t3" });
    A.deepEqual([across.show, across.n, across.done, across.of, across.bar.tip, across.button.label], [true, 3, 3, 5, "3 of 5 answered", "Paste 3"],
      "five turns: one bar over the five rows (two drafted and one sent ticked), one button pasting the three answers waiting, the old suggestion's included");
    // As text: the block draws the model, nothing beside the button; the views.js parts are askRail's own.
    const ps = src("panel.js"), vs = src("views.js");
    const meth = (sig) => (ps.match(new RegExp(`^  ${sig} \\{[\\s\\S]*?^  \\}$`, "m")) ?? [""])[0];
    const pb = meth("pasteBlock\\(out, t, s, sm\\)"), bd = meth("body\\(t, st, s\\)");
    A.ok(/const below = items\.filter\(\(it\) => isAgentAsk\(it\) && isSuggestion\(it, th\) && \(placed\("asks"\)\(it\) \|\| placed\("older"\)\(it\)\)\);\s*const sm = sheetModel\(\{ rows: listed, below, paste: this\.pasteOn\(\), terminal: s\.terminal \}\);\s*if \(sm\.show\) this\.pasteBlock\(out, t, s, sm\);/.test(bd),
      "body: one paste block from sheetModel, over the listed asks (every turn's) and the answers of the asks below the threshold, the fold's and the old ones");
    A.ok(bd.indexOf("this.pasteBlock(") > bd.indexOf("for (const it of listed)") && bd.indexOf("this.pasteBlock(") < bd.indexOf("this.quietLines("), "...under the list's last row, before the quiet line");
    A.ok(!/this\.suggestions\(/.test(bd), "...no below-threshold line in the list (it is behind the quiet line)");
    A.ok(/v_flex\(\)\.id\("sheet"\)/.test(pb) && /, "sheet", paste\);/.test(pb), "pasteBlock: one block, the cursor's entry sheet (Enter pastes)");
    A.ok(/\.when\(Boolean\(sm\.bar\), \(el\) => el\.child\(shareBar\(t, "sheet-bar", sm\.share, sm\.bar\?\.tip\)\)\)/.test(pb), "...the bar (views.js shareBar) when an ask is drawn as a card or a line");
    A.ok(/primaryButton\(t, \{ \.\.\.sm\.button, id: "copy-sheet", icon: "paste", onClick: \(_e, cx\) => paste\(cx\) \}\)/.test(pb), "...the dialog rail's button (views.js primaryButton) with the paste icon");
    A.ok(/if \(sm\.n > 0\) this\.copyAnswers\(s, null, cx\);/.test(pb), "...which stages every answer waiting through Reader copyAnswers (no turn), only with something to paste");
    A.ok(!/L\.how|sheetHowMinW|flex_wrap|text_size|turn/.test(pb), "...no words of its own beside the button (the fault ROW.sheetHowMinW was for cannot recur), and no turn");
    A.ok(!/sheetHowMinW/.test(ps) && !("sheetHowMinW" in LS.ROW), "ROW.sheetHowMinW is gone (nothing in panel.js reads it)");
    const pk = meth("pasteKey\\(cx\\)");
    A.ok(/try \{ mine = this\.keys\.is_focused\(\); \}/.test(pk) && /if \(!mine\) return;/.test(pk) && pk.indexOf("if (!mine) return;") < pk.indexOf("this.copyAnswers("),
      "pasteKey: ⌘Enter pastes only while the list itself holds the keyboard");
    A.ok(/if \(!this\.answersWaiting\(st, sid\)\) \{ this\.flash = "No answer waiting to paste in this session\."; return; \}\s*this\.copyAnswers\(s, null, cx\);/.test(pk),
      "...every answer waiting, whatever its turn, through copyAnswers (as the block's click); with none, it says so");
    A.ok(/else if \(c === "btw"\) this\.pasteKey\(cx\);/.test(ps) && !/PANEL_IGNORES = new Set\(\[[^\]]*"btw"/.test(ps), "the command btw (⌘Enter) is the panel's pasteKey now, no longer ignored");
    A.ok(!/cursorTurn/.test(ps), "cursorTurn is gone: ⌘Enter no longer picks a turn");
    // The flat list as text (2026-12-10, Detail.md 19): no turn group heads, no fold by turn, store.js groupOpen gone.
    A.ok(!/grp-|`group:|groupOpen|this\.unfolded|this\.folded\b/.test(ps), "panel.js: no turn group head, no group fold state, no groupOpen");
    A.ok(!("groupOpen" in (await import(`${dir}/store.js`))), "store.js: groupOpen is gone (nothing else used it)");
    A.ok(/const \{ listed \} = askList\(\[\.\.\.asks, \.\.\.gh\.filter\(isAgentAsk\)\], th\);/.test(bd) && /this\.ctx = \{ \.\.\.this\.ctx, turnTag: manyTurns\(listed\) \};/.test(bd)
      && /for \(const it of listed\) \{\s*draw\(it\);/.test(bd), "body: every listed ask drawn in askList's order (a fading row in its place), the tag decided over the whole list");
    A.ok(bd.indexOf("this.errorLine(") > 0 && bd.indexOf("this.errorLine(") < bd.indexOf("for (const it of listed)"), "...a turn's error line, a line of its own at the top of the list, before the rows");
    A.ok(/if \(!listed\.length && !errTurns\.length\) put\(/.test(bd), "...\"Nothing asked of you\" only with no row and no error line");
    A.ok(/else if \(c === "copy-answers"\) \{[^}]*if \(s && this\.answersWaiting\(st, sid\)\) this\.copyAnswers\(s, null, cx\);/.test(ps), "the command copy-answers: every answer waiting, as the block");
    { // answersWaiting, evaluated from the source: an open ask with an answer, whatever its turn; a deferred one or a blank draft is none.
      const aw = meth("answersWaiting\\(st, sid\\)");
      const K = new Function("isAgentAsk", `return class { answerOf(it) { return String(it?.draft ?? "").replace(/\\s+/g, " ").trim(); } ${aw} };`)((it) => it?.direction === "agent_to_human");
      const k = new K(), st0 = (list) => ({ itemsOf: () => list });
      A.equal(k.answersWaiting(st0([tn("A1", 3, { draft: "Rye" }), tn("A2", 9)]), SID), true, "answersWaiting: an older turn's answer counts");
      A.equal(k.answersWaiting(st0([tn("A1", 3, { status: "deferred", draft: "Rye" }), tn("A2", 9, { draft: "  " })]), SID), false, "...a deferred one's or a blank one does not");
      A.equal(k.answersWaiting(st0([q("Q1", { draft: "x" })]), SID), false, "...nor a question's"); }
    // views.js: shareBar and primaryButton draw what askRail draws, line for line (askRail itself untouched).
    const vm = (sig) => (vs.match(new RegExp(`^export function ${sig} \\{[\\s\\S]*?^\\}$`, "m")) ?? [""])[0];
    const rail = vm("askRail\\(host, t, rail, primary\\)"), sb = vm("shareBar\\(t, id, share, tip\\)"), pbn = vm("primaryButton\\(t, p\\)");
    A.ok(rail && sb && pbn, "views.js askRail, shareBar, primaryButton");
    A.ok(sb.includes(".flex_none().w_full().h(4).rounded(2).bg(t.raised).overflow_hidden()") && rail.includes(".flex_none().w_full().h(4).rounded(2).bg(t.raised).overflow_hidden()")
      && sb.includes('.role("progress_indicator").accessibility_label(') && sb.includes(".h(4).rounded(2).bg(t.done).w(`${pct}%`)") && rail.includes(".h(4).rounded(2).bg(t.done).w(`${pct}%`)"),
      "shareBar: the rail's bar (4 px, the raised track, the done fill, a progress indicator named by its words)");
    for (const line of [".flex_none().w_full().h(t.ts(30)).px(10).gap(6).items_center().justify_center().rounded(6)", ".bg(t.solid).text_color(t.solid_foreground).text_size(t.ts(13)).font_semibold()",
      '.role("button").accessibility_label(String(p.name ?? p.label)).when(Boolean(p.tip), (el) => el.tooltip(p.tip))', ".when(off, (el) => el.opacity(0.5))",
      ".when(!off, (el) => el.cursor_pointer().hover((x) => x.opacity(0.88)).on_click((e, cx) => { cx.stop_propagation(); p.onClick(e, cx); }))",
      ".when(Boolean(p.icon), (el) => el.child(icon(p.icon)))", ".child(div().flex_none().child(p.label))",
      ".when(Boolean(p.keycap), (el) => el.child(div().flex_none().h(t.ts(16)).px(4).flex().items_center().rounded(4).border_1()", '.border_color(withAlpha(t.solid_foreground, "59")).text_size(t.ts(10.5)).font_medium().child(p.keycap))']) {
      A.ok(rail.includes(line) && pbn.includes(line), `primaryButton draws as askRail's button: ${line.slice(0, 60)}…`);
    }
    // The threshold menu left the panel (chartr P-0013): the settings dialog's Threshold row is the one place. The lane
    // head draws no menu; menu:threshold opens Settings; menu:off has nothing to close; threshold:<level> stays a
    // script's way to write it; the below-threshold line's tooltip points at Settings.
    A.ok(!/thresholdMenu|menuButton|this\.dd\b|ddFocus|ddShut|Popup/.test(ps), "panel.js: no threshold menu, no menu of its own, no Popup");
    A.ok(/"ASKED OF YOU", asks\.filter\(\(it\) => st\.counts\(it\)\)\.length, asksOpen, togAsks,\n\s*pend !== null \? `extracting turn \$\{pend\}` : null, s\.state === "working" \? "agent working" : null, null,/.test(bd),
      "the ASKED OF YOU head: no control before its count");
    A.ok(/else if \(c === "menu:threshold"\) this\.openSettings\(this\.demo, cx\);/.test(ps), "menu:threshold opens the settings dialog");
    A.ok(/else if \(c === "menu:off"\) \{ \/\* no menu in the panel \*\/ \}/.test(ps), "menu:off: nothing to close");
    A.ok(/else if \(c\.startsWith\("threshold:"\)\) \{ const lv = c\.slice\("threshold:"\.length\); if \(LEVELS\.includes\(lv\)\) this\.setThreshold\(lv, cx\);/.test(ps), "threshold:<level> still writes config.json (scripts)");
    A.ok(/set in Settings\): kept, not counted on the chip/.test(ps) && !/set on the ASKED OF YOU head/.test(ps), "the below-threshold line's tooltip: set in Settings"); }

  // ── entryKey ─────────────────────────────────────────────────────────────
  A.equal(LS.entryKey("ask", "rq_1"), "item:rq_1"); A.equal(LS.entryKey("question", "rq_1"), "item:rq_1"); A.equal(LS.entryKey("item", "rq_1"), "item:rq_1");
  A.equal(LS.entryKey("pin", "pn_1"), "pin:pn_1"); A.equal(LS.entryKey("branch", "br_1"), "branch:br_1");

  // ── moveCursor ───────────────────────────────────────────────────────────
  // The keys of a list as drawn since 2026-12-10 (Detail.md 19): an error line, the asks, the one paste block, the quiet line's
  // below-threshold fold (the turn group heads `group:<turn>` and their `sheet:<turn>`, `sug:<turn>` are gone).
  const K = ["lane:pins", "pin:a", "lane:mine", "item:1", "item:2", "branch:b", "lane:asks", "err:7", "item:3", "sheet", "sug", "item:4"];
  A.equal(LS.moveCursor(K, null, 1), "lane:pins", "down from none: the first");
  A.equal(LS.moveCursor(K, null, -1), "item:4", "up from none: the last");
  A.equal(LS.moveCursor(K, "gone", 1), "lane:pins", "a cursor no longer listed counts as none");
  A.equal(LS.moveCursor(K, "item:1", 1), "item:2"); A.equal(LS.moveCursor(K, "item:1", -1), "lane:mine");
  A.equal(LS.moveCursor(K, "lane:pins", -1), "lane:pins", "clamped at the top"); A.equal(LS.moveCursor(K, "item:4", 1), "item:4", "clamped at the bottom");
  A.equal(LS.moveCursor(K, "pin:a", 8), "sheet"); A.equal(LS.moveCursor(K, "item:2", 8), "item:4", "+8 clamped");
  A.equal(LS.moveCursor(K, "sheet", -8), "pin:a"); A.equal(LS.moveCursor(K, "item:2", -8), "lane:pins", "-8 clamped");
  A.equal(LS.moveCursor(K, "item:2", "home"), "lane:pins"); A.equal(LS.moveCursor(K, null, "end"), "item:4");
  A.equal(LS.moveCursor([], null, 1), null, "no entries"); A.equal(LS.moveCursor([], "x", "home"), null);

  // ── keepPlace ────────────────────────────────────────────────────────────
  A.equal(LS.keepPlace(K, K, "item:2"), "item:2", "still present");
  A.equal(LS.keepPlace(K, ["item:2", ...K.filter((k) => k !== "item:2")], "item:2"), "item:2", "a key that moved keeps itself");
  A.equal(LS.keepPlace(K, K.filter((k) => k !== "item:2"), "item:2"), "branch:b", "removed: the next one present");
  A.equal(LS.keepPlace(K, K.filter((k) => !["item:2", "branch:b", "lane:asks"].includes(k)), "item:2"), "err:7", "the first of the following still present");
  A.equal(LS.keepPlace(K, K.filter((k) => k !== "item:4"), "item:4"), "sug", "the last one gone: the one before");
  A.equal(LS.keepPlace(K, ["lane:pins"], "item:4"), "lane:pins", "only an earlier one left");
  A.equal(LS.keepPlace(K, [], "item:2"), null, "everything gone");
  A.equal(LS.keepPlace(K, K, null), null, "no cursor");
  A.equal(LS.keepPlace(["a"], ["b"], "zzz"), null, "a cursor never listed");
  A.equal(LS.keepPlace(["a", "zzz"], ["zzz", "b"], "zzz"), "zzz");

  // ── placeOf (docs/design/Asks.md 7.1, commit 7): where a row is drawn, the first match, the state from itemVerdict ──
  { const P = (x, th = "needed", now = NOW) => LS.placeOf(x, { threshold: th, now });
    const OLD = NOW - 2 * DAY, NEW = NOW - 3600e3;
    A.equal(P(ask("A1", { status: "resolved", updatedAt: OLD })), "closed"); A.equal(P(ask("A1", { status: "dismissed", dismissedBy: "lapse", updatedAt: NEW })), "closed", "a lapsed one: closed");
    A.equal(P(q("Q1", { status: "dismissed", updatedAt: OLD })), "closed");
    A.equal(P(ask("A1", { status: "deferred", updatedAt: OLD })), "deferred"); A.equal(P(q("Q1", { status: "deferred", updatedAt: OLD })), "deferred");
    { const c = ask("A1", { status: "unconfirmed", levelHint: "needed", updatedAt: OLD }); delete c.level; A.equal(P(c), "unconfirmed", "a candidate, however old"); }
    A.equal(P(ask("A1", { level: "optional", updatedAt: OLD })), "older", "an old suggestion: OLDER THAN A DAY");
    A.equal(P(ask("A1", { level: "optional", updatedAt: NEW })), "asks", "a fresh one: its turn's fold in ASKED OF YOU");
    for (const o of [{ level: "needed" }, { level: "blocking" }, { level: "optional", promoted: true }, { level: undefined, blocking: true }])
      A.equal(P(ask("A1", { ...o, updatedAt: OLD })), "asks", `a counted ask two days old stays in ASKED OF YOU (${JSON.stringify(o)})`);
    A.equal(P(ask("A1", { level: "needed", updatedAt: OLD }), "blocking"), "older", "...unless the threshold makes it a suggestion");
    A.equal(P(ask("A1", { level: "optional", updatedAt: OLD }), "optional"), "asks", "...and an optional one counts at threshold optional");
    A.equal(P(ask("A1", { status: "answered", level: "optional", updatedAt: OLD })), "asks", "answered (a suggestion too): its lane, however old, as before");
    A.equal(P(q("Q1", { updatedAt: OLD })), "older", "an open parked question over a day old: OLDER THAN A DAY, as before");
    A.equal(P(q("Q1", { updatedAt: NEW })), "mine");
    for (const status of ["answered", "rejoin_pending"]) A.equal(P(q("Q1", { status, updatedAt: OLD })), "mine", `a ${status} question, however old: YOUR QUESTIONS, as before`);
    A.equal(P(q("Q1", { updatedAt: NOW - DAY })), "mine", "exactly a day: not yet older (over a day, as before)");
    A.equal(P(q("Q1", { updatedAt: undefined })), "older", "no updatedAt reads as 0, as before");
    A.equal(LS.placeOf(ask("A1", { level: "optional", updatedAt: Date.now() - 2 * DAY })), "older", "no options: the default threshold and the clock now"); }

  // ── laneOf, neighbors (the dialog's previous and next, 2026-11-11) ────────
  {
    const L2 = "bbbbbbbb-1111-4222-8333-000000000002", T0 = NOW - 3600e3;
    const mk = (h, o) => ({ id: `rq_l${h.toLowerCase()}`, handle: h, direction: "agent_to_human", kind: "decide", status: "open", level: "needed", text: h,
      anchor: { sessionId: L2, turn: 9, settled: true }, createdAt: T0, updatedAt: T0, ...o });
    const mq = (h, o) => ({ ...mk(h, o), direction: "human_to_agent", kind: "question", level: undefined, ...o });
    const its = [
      mk("A1", { seq: 2 }), mk("A2", { seq: 0, level: "blocking" }), mk("A3", { seq: 1 }), mk("A4", { seq: 3, level: "optional" }), mk("A5", { seq: 4, level: "optional", promoted: true }),
      mk("A6", { seq: 0, anchor: { sessionId: L2, turn: 8, settled: true } }), mk("A7", { seq: 1, level: "optional", anchor: { sessionId: L2, turn: 8, settled: true } }),
      mk("A8", { seq: 9, status: "answered" }), mk("A9", { seq: 5, updatedAt: NOW - 2 * DAY }), mk("A10", { status: "deferred", updatedAt: T0 + 5 }),
      mk("A11", { status: "resolved", updatedAt: T0 + 9 }), mq("Q1", { createdAt: T0 + 1 }), mq("Q2", { createdAt: T0 + 3, parentId: "rq_la1" }), mq("Q3", { createdAt: T0 + 2, status: "rejoin_pending" }),
      mq("Q4", { status: "deferred", updatedAt: T0 + 7 }), mq("Q5", { status: "dismissed", updatedAt: T0 + 20 }),
      mq("Q6", { createdAt: NOW - 3 * DAY, updatedAt: NOW - 3 * DAY }),   // an open parked question three days old
    ];
    const ls = new Store({ v: 1, items: Object.fromEntries(its.map((it) => [it.id, it])), sessions: { [L2]: { sessionId: L2, turn: 9 } },
      branches: { br_a: { id: "br_a", parentSessionId: L2, requestId: "rq_lq1", status: "running", createdAt: T0 + 2 }, br_b: { id: "br_b", parentSessionId: L2, requestId: "rq_lq1", status: "refused", createdAt: T0 - DAY, updatedAt: T0 - DAY },
        br_c: { id: "br_c", parentSessionId: L2, requestId: "rq_lq1", status: "rejoined", createdAt: T0 + 1 } },
      pins: Object.fromEntries([["P1", 1], ["P2", 3], ["P3", 2]].map(([h, k]) => [`pn_lane-pin-000${h.slice(1)}`, { id: `pn_lane-pin-000${h.slice(1)}`, handle: h, sessionId: L2, status: h === "P3" ? "archived" : "open", text: h, anchor: { sessionId: L2, turn: 2 }, createdAt: T0 + k }])) });
    const H_ = (r) => r.ids.map((id) => ls.item(id)?.handle ?? ls.pin(id)?.handle ?? id);
    const lane = (h, c = { threshold: "needed", now: NOW }) => LS.laneOf(ls, "item", ls.byHandle(L2, h), c);
    A.equal(lane("A1").lane, "asks");
    // Asks.md 7.1 (commit 7): a counted ask stays in its lane however old (A9, needed, two days old); OLDER THAN A DAY
    // holds old suggestions and, as before, old parked questions.
    // One flat list (2026-12-10, Detail.md 19): the cards first, then the rest, the newest turn first in each, a turn's
    // own order inside it; the suggestions are not in it but in the one below-threshold fold ("below").
    A.deepEqual(H_(lane("A1")), ["A2", "A3", "A1", "A5", "A9", "A8", "A6"], "asks: the card first; then turn 9's in the message's order (a promoted ask counts, answered stays, A9 counted and two days old), then turn 8's; no suggestion");
    A.deepEqual([lane("A4").lane, H_(lane("A4"))], ["below", ["A4", "A7"]], "a suggestion steps through the below-threshold fold: the newest turn first, then the message's order");
    A.deepEqual(H_(lane("A1", { threshold: "optional", now: NOW })), ["A2", "A3", "A1", "A4", "A5", "A9", "A8", "A6", "A7"], "threshold optional: no suggestions, the message's order");
    A.deepEqual(H_(lane("A2", { threshold: "blocking", now: NOW })), ["A2", "A5"], "threshold blocking: the needed ones are suggestions, out of the list (A5 promoted stays); A9 is then an old suggestion, not here");
    A.deepEqual([lane("A1", { threshold: "blocking", now: NOW }).lane, H_(lane("A1", { threshold: "blocking", now: NOW }))], ["below", ["A3", "A1", "A4", "A8", "A6", "A7"]],
      "...and the needed ones (A8 answered too) in the below-threshold fold, turn 9's then turn 8's");
    A.deepEqual(H_(lane("Q1")), ["Q2", "Q3", "Q1"], "YOUR QUESTIONS: newest first, rejoin_pending and a child question too; the old Q6 not here");
    A.equal(lane("Q1").lane, "mine");
    A.equal(lane("A9").lane, "asks", "A9 (counted, two days old): ASKED OF YOU");
    A.deepEqual([lane("A9", { threshold: "blocking", now: NOW }).lane, H_(lane("A9", { threshold: "blocking", now: NOW }))], ["older", ["A9", "Q6"]], "an old suggestion (A9 below a blocking threshold): OLDER THAN A DAY, with the old parked question");
    A.deepEqual([lane("Q6").lane, H_(lane("Q6"))], ["older", ["Q6"]], "an old parked question: OLDER THAN A DAY, as before");
    for (const th of ["optional", "needed", "blocking"]) A.equal(lane("Q6", { threshold: th, now: NOW }).lane, "older", `...at every threshold (${th})`);
    A.deepEqual([lane("A10").lane, H_(lane("A10"))], ["deferred", ["Q4", "A10"]], "DEFERRED: asks and questions, most recently changed first");
    A.deepEqual([lane("Q5").lane, H_(lane("Q5"))], ["closed", ["Q5", "A11"]], "CLOSED");
    A.deepEqual(H_(LS.laneOf(ls, "pin", ls.pin("pn_lane-pin-0001"), {})), ["P2", "P1"], "pins: newest first, the archived one apart");
    A.deepEqual(H_(LS.laneOf(ls, "pin", ls.pin("pn_lane-pin-0003"), {})), ["P3"], "an archived pin: the archived ones");
    A.deepEqual(LS.laneOf(ls, "branch", ls.d.branches.br_a, { now: NOW }).ids, ["br_a", "br_c"], "branches newest first, a refused one a day old left out");
    A.deepEqual(LS.laneOf(ls, "branch", ls.d.branches.br_b, { now: NOW }).ids, ["br_a", "br_c", "br_b"], "...unless it is the one shown");
    A.deepEqual(LS.laneOf(null, "item", its[0]), { lane: null, ids: [] }); A.deepEqual(LS.laneOf(ls, "item", null), { lane: null, ids: [] });
    const ids = lane("A1").ids;
    A.deepEqual(LS.neighbors(ids, ids[2]), { at: 3, of: 7, prev: ids[1], next: ids[3] }, "the third of seven");
    A.deepEqual(LS.neighbors(ids, ids[0]), { at: 1, of: 7, prev: null, next: ids[1] }, "the first: no previous (no wrap)");
    A.deepEqual(LS.neighbors(ids, ids[6]), { at: 7, of: 7, prev: ids[5], next: null }, "the last: no next (no wrap)");
    A.deepEqual(LS.neighbors(ids, "rq_none"), { at: 0, of: 7, prev: null, next: null }, "not in the lane"); A.deepEqual(LS.neighbors(null, "x"), { at: 0, of: 0, prev: null, next: null });
  }

  // ── ASKED OF YOU as one flat list (2026-12-10, Detail.md 19): askList and manyTurns; asks of five turns all listed,
  // none folded, in order; laneOf walks the same list ──
  {
    const L5 = "dddddddd-1111-4222-8333-000000000005", T0 = NOW - 3600e3;
    const mk = (h, turn, o = {}) => ({ id: `rq_f${h.toLowerCase()}`, handle: h, direction: "agent_to_human", kind: "confirm", status: "open", level: "needed", text: `Flat ${h}`,
      anchor: { sessionId: L5, turn, settled: true }, createdAt: T0, updatedAt: T0, seq: 0, ...o });
    // Five turns, each with an open ask: the oldest (turn 3) blocks, as does one of turn 11; turn 7 holds two, in its
    // message's order; turn 9 one answered; a suggestion of turn 11 and one of turn 5.
    const its = [mk("A1", 3, { level: "blocking" }), mk("A2", 5), mk("A3", 7, { seq: 1 }), mk("A4", 7, { seq: 0 }), mk("A5", 9, { status: "answered", answer: "Yes", draft: "Yes" }),
      mk("A6", 11, { level: "blocking", seq: 1 }), mk("A7", 11, { seq: 0 }), mk("A8", 11, { level: "optional", seq: 2 }), mk("A9", 5, { level: "optional", seq: 3 })];
    const fl = LS.askList(its, "needed"), hs = (l) => l.map((it) => it.handle);
    A.deepEqual(hs(fl.listed), ["A6", "A1", "A7", "A5", "A4", "A3", "A2"],
      "five turns, every ask listed, none folded: the cards first (turn 11's, then turn 3's: the newest turn first), then the rest, newest turn first, a turn's own order inside it");
    A.deepEqual(hs(fl.below), ["A8", "A9"], "the suggestions apart (the below-threshold fold): the newest turn first");
    A.equal(new Set(fl.listed.map((it) => it.anchor.turn)).size, 5, "...asks of all five turns in the one list");
    A.deepEqual(hs(LS.askList(its, "optional").listed), ["A6", "A1", "A7", "A8", "A5", "A4", "A3", "A2", "A9"], "threshold optional: no suggestion, each counted ask in its place");
    A.deepEqual([hs(LS.askList(its, "blocking").listed), hs(LS.askList(its, "blocking").below)], [["A6", "A1"], ["A7", "A8", "A5", "A4", "A3", "A2", "A9"]],
      "threshold blocking: the cards alone listed, the rest below the threshold (A5 answered too, as a turn's fold held it)");
    // An answered blocking ask is a line, not a card: in its turn among the lines, first there (a turn's own order).
    A.deepEqual(hs(LS.askList([mk("B1", 4, { level: "blocking", status: "answered", answer: "x" }), mk("B2", 4, { seq: -1 }), mk("B3", 2, { level: "blocking" })], "needed").listed), ["B3", "B1", "B2"],
      "an answered blocking ask is a line: after the cards, first in its turn as a turn's group had it");
    A.deepEqual(hs(LS.askList([...its, { ...mk("A10", 6, { level: "blocking" }), __ghost: true }], "needed").listed).slice(0, 3), ["A6", "A10", "A1"], "a row drawn for its fade keeps its place");
    A.deepEqual(LS.askList(null, "needed"), { listed: [], below: [] }); A.deepEqual(LS.askList([q("Q1")], "needed"), { listed: [], below: [] }, "a question is not on it");
    A.equal(LS.manyTurns(fl.listed), true, "manyTurns: five turns"); A.equal(LS.manyTurns(fl.listed.filter((it) => it.anchor.turn === 7)), false, "...one turn: no");
    A.equal(LS.manyTurns([mk("C1", 3), { ...mk("C2", 4), __ghost: true }]), false, "...a row drawn for its fade counts for nothing");
    A.equal(LS.manyTurns([]), false); A.equal(LS.manyTurns(null), false);
    const fs5 = new Store({ v: 1, items: Object.fromEntries(its.map((it) => [it.id, it])), sessions: { [L5]: { sessionId: L5, turn: 12 } } });
    const fl5 = LS.laneOf(fs5, "item", fs5.byHandle(L5, "A2"), { threshold: "needed", now: NOW });
    A.deepEqual([fl5.lane, fl5.ids.map((id) => fs5.item(id).handle)], ["asks", ["A6", "A1", "A7", "A5", "A4", "A3", "A2"]], "laneOf: an ask of the list walks the whole list, every turn's, in the panel's order");
    A.deepEqual(LS.laneOf(fs5, "item", fs5.byHandle(L5, "A9"), { threshold: "needed", now: NOW }).ids.map((id) => fs5.item(id).handle), ["A8", "A9"], "...a suggestion its fold");
    // The quiet line counts the fold (quietOf "below"): the suggestions placeOf keeps in ASKED OF YOU, not the old ones.
    const qo = LS.quietOf([...its, mk("A11", 1, { level: "optional", updatedAt: NOW - 2 * DAY })], { threshold: "needed", now: NOW });
    A.deepEqual([qo.counts.below, qo.counts.older, qo.words], [2, 1, "2 below threshold · 1 older than a day"], "quietOf: two below the threshold, one older than a day");
  }

  // ── candidates (2026-12-07, docs/design/Asks.md 7.2, 7.3): an `unconfirmed` ask and a lapsed one ──
  {
    // As the store makes them (Asks.md 3.1): the model's level as levelHint, no level, no blocking key.
    const cand = (h, o = {}) => { const it = ask(h, { status: "unconfirmed", levelHint: "needed", unconfirmedAt: NOW - 60e3, origin: "extract_model", ...o }); delete it.level; return it; };
    const lapsed = (h, o = {}) => cand(h, { status: "dismissed", dismissedBy: "lapse", resolvedAt: NOW, resolvedTurn: 8, ...o });
    for (const th of ["optional", "needed", "blocking"]) {
      const c = { ...ctx, threshold: th };
      A.equal(G(cand("A1")), "?|dim", "glyph: ?, dim"); A.equal(G(cand("A1"), true), "?|dim", "...whatever the suggestion flag");
      A.equal(W("ask", cand("A1"), c), "unconfirmed|dim", `state word at threshold ${th}: unconfirmed, dim`);
      A.equal(W("ask", cand("A1", { draft: "x", repeatOf: "rq_x" }), c), "unconfirmed|dim", `...a draft or a re-raise mark changes nothing (${th})`);
      const m = M("ask", cand("A1", { kind: "confirm", levelHint: "blocking" }), c);
      A.deepEqual(m.pill, { text: "confirm", tone: "dim" }, `the pill: its kind, dim, never a level, even a blocking hint (${th})`);
      A.deepEqual(m.glyph, ["?", "dim", null]);
      A.deepEqual(m.quick, { done: true, promote: true }, `quick actions: Promote and Done (${th})`);
      A.deepEqual(M("ask", cand("A1", { draft: "an answer" }), c).quick, { done: true, promote: true }, `...a draft or not (${th})`);
      A.deepEqual([m.look, M("ask", cand("A1", { draft: "an answer" }), c).tick], [null, null], `...its row as before: no card, no line, no tick (${th})`);
      A.equal(M("ask", cand("A1", { draft: "an answer" }), c).drafted, false, "a candidate is never drafted");
      A.equal(W("ask", lapsed("A2"), c), "not confirmed|dim", `a lapsed one: not confirmed, dim (${th})`);
      const ml = M("ask", lapsed("A2", { kind: "do" }), c);
      A.deepEqual(ml.pill, { text: "do", tone: "dim" }, `a lapsed one's pill: its kind, dim, no level (${th})`);
      A.deepEqual(ml.glyph, ["✕", "dim", null], "...✕, dim, as dismissed"); A.deepEqual(ml.quick, { done: false, promote: false }, "...no quick action");
    }
    A.equal(LS.ROW.stateChars >= "not confirmed".length, true);
    // Promoted (the store's promote: level from the hint, levelHint kept as provenance): an ordinary open ask.
    const prom = { ...cand("A3", { levelHint: "blocking" }), status: "open", level: "blocking", blocking: true, promoted: true };
    A.deepEqual(M("ask", prom).pill, { text: "blocking", tone: "blocked" }, "promoted: its level shows (levelHint kept beside level)");
    A.equal(W("ask", prom), "open|blocked"); A.equal(G(prom), "◆|blocked");
    // A lapsed one the person reopened (the store's reopen promotes it): level needed, an open ask.
    A.deepEqual(M("ask", { ...cand("A4"), status: "open", level: "needed", blocking: false, promoted: true }).quick, { done: true, promote: false }, "reopened and promoted: Done, no Promote");
    A.equal(W("item", cand("A1")), "unconfirmed|dim", "kind item resolves it by its direction");
    // The helpers.
    A.equal(LS.isUnconfirmed(cand("A1")), true); A.equal(LS.isUnconfirmed(lapsed("A1")), false); A.equal(LS.isUnconfirmed(q("Q1", { status: "unconfirmed" })), false, "a question never is");
    A.equal(LS.hintOnly(cand("A1")), true); A.equal(LS.hintOnly(lapsed("A1")), true, "lapsed: its hint, no level");
    A.equal(LS.hintOnly(prom), false, "promoted: a level of its own"); A.equal(LS.hintOnly(ask("A1")), false); A.equal(LS.hintOnly(ask("A1", { level: undefined })), false, "a legacy ask with no level and no hint: needed, shown");
    A.equal(LS.shownLevel(cand("A1", { levelHint: "blocking" })), null); A.equal(LS.shownLevel(lapsed("A1")), null); A.equal(LS.shownLevel(prom), "blocking");
    A.equal(LS.shownLevel(ask("A1", { level: "optional" })), "optional"); A.equal(LS.shownLevel(q("Q1")), null, "a question: none");
    for (const [hint, lv] of [["blocking", "blocking"], ["needed", "needed"], ["optional", "needed"], [undefined, "needed"], ["weird", "needed"]])
      A.equal(LS.promoteLevel(cand("A1", { levelHint: hint })), lv, `promoteLevel: hint ${hint} -> ${lv} (Asks.md 3.4)`);
    // The fold's order and the lane: newest createdTurn first, then seq; only candidates.
    const L3 = "cccccccc-1111-4222-8333-000000000003";
    const at = (h, turn, seq, o = {}) => cand(h, { id: `rq_u${h.toLowerCase()}`, createdTurn: turn, seq, anchor: { sessionId: L3, turn, settled: true }, ...o });
    const cs = [at("A1", 4, 1), at("A2", 6, 2), at("A3", 6, 0), at("A4", 5, 0), { ...at("A5", 7, 0), createdTurn: undefined },
      lapsed("A6", { id: "rq_ua6", anchor: { sessionId: L3, turn: 7, settled: true } }), ask("A7", { id: "rq_ua7", anchor: { sessionId: L3, turn: 7, settled: true }, createdAt: NOW, updatedAt: NOW }),
      ask("A8", { id: "rq_ua8", level: "optional", anchor: { sessionId: L3, turn: 7, settled: true }, createdAt: NOW, updatedAt: NOW })];
    A.deepEqual(LS.candidatesOf(cs).map((it) => it.handle), ["A5", "A3", "A2", "A4", "A1"], "candidatesOf: newest createdTurn first (its anchor's turn without one), then seq; the lapsed and the asks left out");
    A.deepEqual(LS.candidatesOf(null), []);
    const us = new Store({ v: 1, items: Object.fromEntries(cs.map((it) => [it.id, it])), sessions: { [L3]: { sessionId: L3, turn: 8 } } });
    const uh = (r) => r.ids.map((id) => us.item(id)?.handle);
    for (const th of ["optional", "needed", "blocking"]) {
      const c = { threshold: th, now: NOW };
      A.deepEqual([LS.laneOf(us, "item", us.byHandle(L3, "A2"), c).lane, uh(LS.laneOf(us, "item", us.byHandle(L3, "A2"), c))], ["unconfirmed", ["A5", "A3", "A2", "A4", "A1"]], `laneOf: a candidate's lane is the fold, in its order (${th})`);
      A.ok(!uh(LS.laneOf(us, "item", us.byHandle(L3, "A7"), c)).some((h) => ["A1", "A2", "A3", "A4", "A5"].includes(h)), `...and no candidate is in the asks lane (${th})`);
      A.deepEqual([LS.laneOf(us, "item", us.byHandle(L3, "A6"), c).lane, uh(LS.laneOf(us, "item", us.byHandle(L3, "A6"), c))], ["closed", ["A6"]], `a lapsed one: CLOSED (${th})`);
    }
    A.deepEqual(uh(LS.laneOf(us, "item", us.byHandle(L3, "A7"), { threshold: "needed", now: NOW })), ["A7"], "the asks lane: the open ask (its suggestion in the below-threshold fold since 2026-12-10)");
    A.deepEqual(uh(LS.laneOf(us, "item", us.byHandle(L3, "A8"), { threshold: "needed", now: NOW })), ["A8"], "...the suggestion's own lane: the fold");
    // The words (words.js), as the contract writes them.
    const WD = await import(`${dir}/words.js`);
    A.equal(WD.dismissedByWords("lapse"), "not confirmed"); A.equal(WD.dismissedByWords("clear"), "cleared"); A.equal(WD.dismissedByWords(undefined), null);
    A.equal(WD.unconfirmedLineWords(3), "unconfirmed (3)");
    A.equal(WD.UNCONFIRMED_TIP, "Read by the extractor in the agent's prose, not declared: not counted. Promote makes one an open ask; the rest close as not confirmed when the next turn ends.");
    // The panel, as text: the fold behind the quiet line at the bottom of ASKED OF YOU (chartr P-0013: after the turn
    // groups and the empty line, the first fold behind the quiet line), its key, its tooltip, its per-session state
    // closed by default, its command; classOf's "unc" and the light.
    const ps = src("panel.js");
    const methodOf = (sig) => (ps.match(new RegExp(`^  ${sig} \\{[\\s\\S]*?^  \\}$`, "m")) ?? [""])[0];
    const bd = methodOf("body\\(t, st, s\\)"), uf = methodOf("unconfirmedFold\\(out, t, st, s, list\\)"), co = methodOf("classOf\\(st, it, now\\)"), ob = methodOf("observe\\(st, shown, fallback, cx\\)");
    const ql = methodOf("quietLines\\(out, t, st, s, items, at\\)");
    A.ok(bd.indexOf("this.quietLines(out, t, st, s, items, at);") > bd.indexOf('"Nothing asked of you in this session."') && bd.indexOf("this.quietLines(") > bd.lastIndexOf("if (asksOpen) {")
      && /\n    \}\n[^\n]*\n[^\n]*\n    this\.quietLines\(out, t, st, s, items, at\);\n    return out;/.test(bd), "body: the quiet line after the list and the empty line, outside the asks lane's fold (drawn whether it is open or not, as the footer was), last");
    A.ok(!/candidatesOf\(|this\.unconfirmedFold\(|"OLDER THAN A DAY"|this\.archivedLines\(|this\.suggestions\(/.test(bd), "body: no fold of its own any more (all behind the quiet line, the below-threshold one too since 2026-12-10)");
    A.ok(ql.indexOf("if (!open) return;") > 0 && ql.indexOf("const unc = candidatesOf(items);") > ql.indexOf("if (!open) return;") && ql.indexOf("if (unc.length) this.unconfirmedFold(out, t, st, s, unc);") > 0
      && ql.indexOf("this.unconfirmedFold(") < ql.indexOf('["older", placed("older")]'), "quietLines: open, the candidates' line first (only when there are candidates), then the footer's folds");
    // The below-threshold fold (2026-12-10, Detail.md 19): one per session, behind the quiet line after the candidates'
    // line and before OLDER THAN A DAY, its rows askList's below; its key `sug`, its words quietFoldWords("below").
    const sg = methodOf("suggestions\\(out, t, st, s, sug\\)");
    A.ok(/const sug = askList\(items\.filter\(placed\("asks"\)\), at\.threshold\)\.below;\s*if \(sug\.length\) this\.suggestions\(out, t, st, s, sug\);/.test(ql)
      && ql.indexOf("this.unconfirmedFold(") < ql.indexOf("this.suggestions(") && ql.indexOf("this.suggestions(") < ql.indexOf('["older", placed("older")]'),
      "quietLines: open, the below-threshold fold after the candidates' line and before the footer's folds, only when it holds an ask");
    A.ok(/this\.put\(out, h_flex\(\)\.id\("sug-line"\)/.test(sg) && /, "sug", \(\) => tog\(\)\);/.test(sg) && /quietFoldWords\("below", n\)/.test(sg)
      && /const sid = s\.sessionId, open = this\.sugOpen\.has\(sid\)/.test(sg) && /this\.fxOf\(`sug:\$\{sid\}`\)/.test(sg),
      "suggestions: one line, the cursor key sug (Enter toggles it), its words below threshold (N), per session, lit by sug:<session>");
    A.ok(/else if \(c === "suggestions" \|\| c === "below-threshold"\) \{/.test(ps) && /else \{ this\.sugOpen\.add\(sid\); this\.openQuiet\(st, st\.d\.sessions\[sid\]\); \}/.test(ps),
      "the command suggestions (below-threshold): the one fold, opening the quiet line it sits behind");
    A.ok(/this\.fx\.set\(`sug:\$\{n\.sid\}`, \{ kind: "sug"/.test(ps) && !/sug:\$\{n\.sid\}:\$\{n\.turn\}/.test(ps), "observe: a new suggestion lights the session's fold (no turn in its key)");
    // Asks.md 7.1 (commit 7): every place is placeOf's; body, classOf and the quiet line hold no age rule of their own.
    A.ok(/const at = \{ threshold: st\.threshold, now \}, placed = \(p\) => \(it\) => placeOf\(it, at\) === p;/.test(bd)
      && /const asks = items\.filter\(placed\("asks"\)\);/.test(bd) && /const mine = items\.filter\(placed\("mine"\)\);/.test(bd),
      "body: the asks lane and YOUR QUESTIONS are placeOf's asks and mine (no candidate, no old suggestion)");
    A.ok(/placed = \(p\) => \(it\) => placeOf\(it, at\) === p;/.test(ql) && /const q = quietOf\(items, \{ \.\.\.at, archived: arch\.n \}\);/.test(ql)
      && /\["older", placed\("older"\)\],\s*\["deferred", placed\("deferred"\)\],\s*\["closed", placed\("closed"\)\],/.test(ql), "quietLines: its counts (listing.js quietOf) and its folds pick by placeOf, keys unchanged");
    A.ok(/this\.put\(out, h_flex\(\)\.id\("quiet-line"\)/.test(ql) && /, "quiet", \(\) => tog\(\)\);/.test(ql) && /\.role\("button"\)\.accessibility_label\(q\.words\)\.tooltip\(QUIET_TIP\)/.test(ql)
      && /\.border_t\(1\)\.border_color\(t\.border\)/.test(ql) && /svg\(ICON\(open \? "chevron-down" : "chevron-right"\)\)\.size\(16\)/.test(ql) && /if \(!q\.any\) return;/.test(ql),
      "quietLines: one line (a 1 px line above, its words, a chevron at its right), the cursor key quiet (Enter toggles it), its name its words; none with nothing behind it");
    A.ok(/this\.put\(out, h_flex\(\)\.id\(`fold-\$\{key\}`\)/.test(ql) && /`fold:\$\{key\}`, \(\) => togF\(\)\);/.test(ql) && /quietFoldWords\(key, list\.length\)/.test(ql) && /\.tooltip\(QUIET_FOLD_TIPS\[key\]\)/.test(ql)
      && /if \(!list\.length && !\(key === "closed" && arch\.n\)\) continue;/.test(ql) && /const fold = this\.foldOpen\(key, st, s\), togF = \(\) => this\.toggleFold\(key, st, s\);/.test(ql),
      "...open, a fold line per part that holds something (CLOSED while the archive holds rows), each an entry fold:<key>, as the person left it (foldOpen, toggleFold)");
    A.ok(/if \(key === "closed"\) this\.archivedLines\(out, t, st, s\);/.test(ql) && /for \(const it of list\) this\.rowEntry\(out, t, st, s, "item", it\);/.test(ql), "...each with today's rows, CLOSED with its archived line");
    A.ok(/const open = this\.quietShown\(st, s\), f = open \? null : this\.fxOf\(`unc:\$\{sid\}`\) \?\? this\.fxOf\(`sug:\$\{sid\}`\);/.test(ql) && /this\.glow\("quiet-glow"/.test(ql),
      "...closed, it takes the candidates' light (unc:<session>) and, since 2026-12-10, a new suggestion's (sug:<session>)");
    A.ok(/this\.put\(out, h_flex\(\)\.id\("unc-line"\)/.test(uf) && /\.tooltip\(UNCONFIRMED_TIP\)/.test(uf) && /, "unc", \(\) => tog\(\)\);/.test(uf), "unconfirmedFold: one line, its tooltip, the cursor key unc (Enter toggles it)");
    A.ok(/const sid = s\.sessionId, open = this\.uncOpen\.has\(sid\);/.test(uf) && /if \(open\) for \(const it of list\) this\.rowEntry\(out, t, st, s, "item", it\);/.test(uf), "...per session, its rows only when open");
    A.ok(/this\.fxOf\(`unc:\$\{sid\}`\)/.test(uf) && /unconfirmedLineWords\(list\.length\)/.test(uf), "...lit by unc:<session>, saying unconfirmed (N)");
    A.ok(/^    this\.uncOpen = new Set\(\);/m.test(ps), "closed by default: an empty set");
    A.ok(/else if \(c === "unconfirmed"\) \{/.test(ps) && /else \{ this\.uncOpen\.add\(sid\); this\.openQuiet\(st, st\.d\.sessions\[sid\]\); \}/.test(ps), "the panel command `unconfirmed`; opening the line opens the quiet line it sits behind");
    A.ok(/else \{ this\.folds\.closed = true; this\.openQuiet\(st, st\.d\.sessions\[sid\]\);/.test(ps), "the command `archived`: CLOSED open, and the quiet line");
    A.ok(/else if \(c === "quiet"\) \{/.test(ps) && /else this\.toggleQuiet\(st, st\.d\.sessions\[sid\]\);/.test(ps), "the command `quiet`: the quiet line, as its click");
    A.ok(/^    this\.quiet = false;$/m.test(ps) && /^    this\.quietShut = new Set\(\);/m.test(ps), "the quiet line closed by default (every session), none shut");
    A.ok(!/footer\(t, st, s\)|this\.footer\(/.test(ps), "no footer: the quiet line stands in its place");
    const place = (it) => LS.placeOf(it, { threshold: "needed", now: NOW });
    A.ok(/const place = placeOf\(it, \{ threshold: st\.threshold, now \}\);/.test(co) && /if \(place === "unconfirmed"\) return "unc";/.test(co) && /if \(place === "older"\) return "stale";/.test(co)
      && co.indexOf('return "unc"') < co.indexOf('return "stale"'), "classOf: unc and stale from placeOf");
    A.ok(/else if \(n\.c === "unc" && !p\) \{\s*\/\/[^\n]*\n[^\n]*\n\s*this\.fx\.set\(`unc:\$\{n\.sid\}`, \{ kind: "sug"/.test(ob), "observe: a new candidate lights its line once, as a suggestion's");
    const qo = (src("listing.js").match(/^export function quietOf\([\s\S]*?^\}$/m) ?? [""])[0];
    A.ok(/const p = placeOf\(it, \{ threshold, now \}\);\s*if \(p === "asks"\) \{ if \(isSuggestion\(it, threshold\)\) counts\.below\+\+; \}\s*else if \(p in counts && p !== "archived"\) counts\[p\]\+\+;/.test(qo),
      "the quiet line's counts are placeOf's (no counted ask in older); in ASKED OF YOU only the suggestions count, as below (2026-12-10)");
    for (const [name, text] of [["body", bd], ["classOf", co], ["quietLines", ql], ["listing.js quietOf", qo]]) A.ok(!/now - \(?[\w.?]*updatedAt|> DAY\b|86400/.test(text), `${name}: no age rule of its own`);
    { // quietOf at each part empty and not empty (listing.js), and the words.
      const Q = (its, o = {}) => LS.quietOf(its, { threshold: "needed", now: NOW, ...o });
      const old = NOW - 2 * DAY;
      const parts = [cand("A40"), ask("A41", { level: "optional", updatedAt: old }), q("Q40", { updatedAt: old }), ask("A42", { status: "deferred", updatedAt: NOW }),
        ask("A43", { status: "resolved", updatedAt: NOW }), lapsed("A44"), ask("A45", { updatedAt: old }), ask("A46", { level: "optional", updatedAt: NOW })];
      A.deepEqual(parts.map(place), ["unconfirmed", "older", "older", "deferred", "closed", "closed", "asks", "asks"], "the fixture's places");
      const full = Q(parts, { archived: 5 });
      A.deepEqual(full.counts, { unconfirmed: 1, below: 1, older: 2, deferred: 1, closed: 2, archived: 5 }, "every part: the candidate, below the threshold (a fresh suggestion, since 2026-12-10), OLDER THAN A DAY (an old suggestion, an old question), deferred, closed (a lapsed one too), archived; not a counted ask however old");
      A.equal(full.any, true); A.equal(full.words, "1 unconfirmed · 1 below threshold · 2 older than a day · 1 deferred · 2 closed · 5 archived", "the line's words: each part with its count, in the folds' order");
      for (const [key, its, o, words] of [
        ["unconfirmed", [cand("A40")], {}, "1 unconfirmed"], ["below", [ask("A46", { level: "optional", updatedAt: NOW })], {}, "1 below threshold"],
        ["older", [ask("A41", { level: "optional", updatedAt: old })], {}, "1 older than a day"],
        ["deferred", [ask("A42", { status: "deferred", updatedAt: NOW })], {}, "1 deferred"], ["closed", [ask("A43", { status: "resolved", updatedAt: NOW }), lapsed("A44")], {}, "2 closed"],
        ["archived", [], { archived: 4 }, "4 archived"]]) {
        const r = Q(its, o);
        A.equal(r.words, words, `${key} alone: "${words}"`); A.equal(r.any, true);
        A.deepEqual(Object.entries(r.counts).filter(([k, n]) => k !== key && n).length, 0, `...the other parts empty (${key})`);
      }
      const empty = Q([ask("A45", { updatedAt: old }), q("Q41", { updatedAt: NOW }), ask("A48", { status: "answered", answer: "Yes", updatedAt: old })]);
      A.deepEqual([empty.any, empty.words], [false, ""], "nothing quiet (a counted ask, a fresh question, an answered ask): no line");
      A.deepEqual(Q([ask("A46", { level: "optional", updatedAt: NOW }), ask("A49", { level: "optional", status: "answered", answer: "x", updatedAt: old })]).counts.below, 2,
        "a fresh suggestion and an answered one below the threshold (in ASKED OF YOU however old, as before): both in the fold, which is quiet since 2026-12-10");
      A.deepEqual(Q([ask("A47", { level: "needed", updatedAt: old })], { threshold: "blocking" }).counts.older, 1, "a needed ask two days old below a blocking threshold: OLDER THAN A DAY");
      A.equal(Q(null).any, false); A.equal(Q([], { archived: -3 }).counts.archived, 0, "a count that is no count: 0");
      A.equal(WD.quietLineWords({}), ""); A.equal(WD.quietLineWords({ closed: 3, unconfirmed: 1 }), "1 unconfirmed · 3 closed", "the board's example");
      A.equal(WD.quietLineWords({ closed: "x", older: 2.7, deferred: -1 }), "2 older than a day", "...counts read as whole numbers, nothing for a bad one");
      A.deepEqual([WD.quietFoldWords("older", 2), WD.quietFoldWords("deferred", 1), WD.quietFoldWords("closed", 0), WD.quietFoldWords("unconfirmed", 3), WD.quietFoldWords("below", 2)],
        ["older than a day (2)", "deferred (1)", "closed (0)", "unconfirmed (3)", "below threshold (2)"], "a fold line's words; unconfirmed reads as unconfirmedLineWords; below as the turn group's line did");
      A.deepEqual([...WD.QUIET_PARTS], ["unconfirmed", "below", "older", "deferred", "closed", "archived"], "the parts in the folds' order, below the threshold second");
      A.equal(WD.quietFoldWords("unconfirmed", 3), WD.unconfirmedLineWords(3));
      A.ok(Object.keys(WD.QUIET_FOLD_TIPS).join() === "older,deferred,closed" && Object.values(WD.QUIET_FOLD_TIPS).every((s) => s.length > 20), "each fold line's tooltip");
      A.ok(WD.QUIET_TIP.length > 40, "the quiet line's tooltip"); }
    { // quietShown, toggleQuiet, openQuiet, evaluated from the source with olderAuto as a stub: the person's choice for
      // every session; a session whose OLDER THAN A DAY opens on its own (cold, or back within a day) has its quiet
      // line open on its own too, unless shut for that session.
      const src3 = ["quietShown\\(st, s\\)", "toggleQuiet\\(st, s\\)", "openQuiet\\(st, s\\)"].map(methodOf);
      A.ok(src3.every(Boolean), "panel.js quietShown, toggleQuiet, openQuiet");
      const K = new Function(`return class { constructor() { this.quiet = false; this.quietShut = new Set(); this.auto = new Set(); }\n  olderAuto(st, s) { return this.auto.has(s.sessionId); }\n${src3.join("\n")}\n};`)();
      const k = new K(), sa = { sessionId: "warm" }, sb = { sessionId: "cold" };
      A.equal(k.quietShown(null, sa), false, "closed by default");
      k.toggleQuiet(null, sa); A.equal(k.quietShown(null, sa), true, "a click opens it"); A.equal(k.quietShown(null, { sessionId: "other" }), true, "...for every session (as the footer's folds)");
      k.toggleQuiet(null, sa); A.equal(k.quietShown(null, sa), false, "...and closes it");
      k.auto.add("cold"); A.equal(k.quietShown(null, sb), true, "a cold session's: open on its own");
      k.toggleQuiet(null, sb); A.equal(k.quietShown(null, sb), false, "...a click shuts it for that session"); A.equal(k.quiet, false, "...the person's own choice untouched");
      k.openQuiet(null, sb); A.equal(k.quietShown(null, sb), true, "openQuiet (unconfirmed, archived) opens it again");
      k.openQuiet(null, sa); A.equal(k.quietShown(null, sa), true, "...and a warm session's"); A.equal(k.quiet, true); }
    A.ok(!/^const DAY\b/m.test(ps), "panel.js keeps no DAY constant (olderAuto's day after a thaw is its own, unchanged)");
    const lo = (src("listing.js").match(/^export function laneOf\([\s\S]*?^\}$/m) ?? [""])[0];
    A.ok(lo.includes("placeOf(x, at)") && !/it\.updatedAt \?\? 0\) > DAY|stale/.test(lo), "listing.js laneOf: placeOf, no age rule of its own");
  }

  // ── the archive (retention, 2026-11-19): the reading rule, the rows, the line's count, the lane ──
  {
    const AS = "cccccccc-1111-4222-8333-000000000003", OTHER = "dddddddd-1111-4222-8333-000000000004";
    const rec = (h, o = {}) => ({ id: `rq_ar${h.toLowerCase()}`, handle: h, direction: h.startsWith("A") ? "agent_to_human" : "human_to_agent",
      kind: h.startsWith("A") ? "decide" : "question", status: "resolved", text: `Archived ${h}`, anchor: { sessionId: AS, turn: 3, settled: true },
      createdAt: NOW - 9 * DAY, updatedAt: NOW - 8 * DAY, resolvedAt: NOW - 8 * DAY, ...o });
    const jl = (...xs) => xs.map((x) => (typeof x === "string" ? x : JSON.stringify(x))).join("\n") + "\n";
    const F1 = "items-1794700000000-aaaaaa.jsonl", F2 = "items-1794790000000-bbbbbb.jsonl", F10 = "items-1794800000000-cccccc.jsonl";
    const LEG1 = "2026-09.jsonl", LEG2 = "2026-10.jsonl";
    // A1: in F1, then again (newer) in F2: F2's line wins, whatever order the files come in. A2: twice in F1:
    // its last line wins. A3: only in a legacy file (older than any items file); a later month's line wins over
    // an earlier month's. A4: in a legacy file AND an items file: the items file wins. Q1: a question. A5: in
    // the store: the store wins. Another session's line (in a legacy file, or in this folder: two session ids
    // may name one folder), a line naming no session (in either kind of file), a corrupt line, an array, a
    // line without an id or a direction: none listed (the malformed counted). The files' shapes are spool.js's.
    const files = [
      { name: F2, text: jl(rec("A1", { status: "dismissed", resolvedAt: NOW - 2 * DAY, updatedAt: NOW - 2 * DAY, note: "the newer line" })) },
      { name: F1, text: jl(rec("A1", { note: "the older line" }), rec("A2", { note: "first" }), "{ not json", rec("A2", { note: "last", resolvedAt: NOW - 5 * DAY, updatedAt: NOW - 5 * DAY }),
        "[1, 2]", { id: "rq_noway", handle: "A9" }, { direction: "agent_to_human" }, rec("Q1", { status: "dismissed", dismissedBy: "clear", resolvedAt: NOW - 3 * DAY, updatedAt: NOW - 3 * DAY }),
        rec("A5"), { ...rec("A10"), anchor: { turn: 3 } }, rec("A11", { anchor: { sessionId: OTHER, turn: 3 } })) },
      { name: LEG2, text: jl(rec("A3", { note: "october" }), rec("A6", { anchor: { sessionId: OTHER, turn: 1 } }), { ...rec("A7"), anchor: { turn: 1 } }) },
      { name: LEG1, text: jl(rec("A3", { note: "september" }), rec("A4", { note: "legacy" })) },
      { name: F10, text: jl(rec("A4", { note: "items file", resolvedAt: NOW - 4 * DAY, updatedAt: NOW - 4 * DAY })) },
      { name: "turns-1794700000000-dddddd.jsonl", text: jl({ sessionId: AS, turn: 2, rec: { stopAt: 1 } }) },
      { name: "notes.txt", text: jl(rec("A8")) },
      { name: "items-1794900000000-eeeeee.jsonl", text: null },
    ];
    const inStore = new Set(["rq_ara5"]);
    const SP = await import(`${dir}/spool.js`), SH = { items: SP.ARCHIVE_ITEMS, legacy: SP.ARCHIVE_LEGACY };
    const got = LS.archiveRecords(files, { sessionId: AS, has: (id) => inStore.has(id), ...SH });
    const byH = Object.fromEntries(got.map((r) => [r.handle, r]));
    A.deepEqual(Object.keys(byH).sort(), ["A1", "A2", "A3", "A4", "Q1"], "the session's archived records: the store's A5 left out, other sessions' lines (A6, A11), lines of no session (A7, A10) and malformed ones too");
    A.equal(byH.A1.note, "the newer line", "newest file wins (the larger <ms>), whatever order the files are given in"); A.equal(byH.A1.archiveFile, F2, "...and names it");
    A.equal(byH.A2.note, "last", "within one file, the last line wins"); A.equal(byH.A2.archiveFile, F1);
    A.equal(byH.A3.note, "october", "legacy: a later month wins over an earlier one"); A.equal(byH.A3.archiveFile, LEG2);
    A.equal(byH.A4.note, "items file", "an items file wins over a legacy month file"); A.equal(byH.A4.archiveFile, F10);
    A.equal(byH.Q1.direction, "human_to_agent", "a closed parked question archives like an ask");
    A.equal(got.skipped, 4, "the malformed lines counted: not JSON, an array, no direction, no id");
    A.deepEqual(got.map((r) => r.handle), ["A1", "Q1", "A4", "A2", "A3"], "newest first, by when each was closed");
    A.ok(got.every((r) => typeof r.archiveFile === "string"), "each with archiveFile");
    A.equal(LS.archiveRecords(files, { sessionId: AS, ...SH }).length, 6, "without has: A5 too");
    A.equal(LS.archiveRecords(files, { sessionId: AS }).length, 0, "without the shapes (spool.js's) no file is read");
    A.deepEqual([...LS.archiveRecords([], { sessionId: AS, ...SH })], [], "no files (a missing folder): an empty archive");
    A.deepEqual([...LS.archiveRecords(null)], []); A.equal(LS.archiveRecords([{ name: F1, text: "" }], { sessionId: AS, ...SH }).skipped, 0, "an empty file: nothing");
    // A file given parsed (parseArchiveText's result, which a reading copy keeps per items file: they are
    // written once) reads as its text does (review, 2026-11-19).
    const parsedFiles = files.map((f) => (typeof f.text === "string" && /^items-/.test(f.name) ? { name: f.name, parsed: LS.parseArchiveText(f.text) } : f));
    const fromParsed = LS.archiveRecords(parsedFiles, { sessionId: AS, has: (id) => inStore.has(id), ...SH });
    A.deepEqual([...fromParsed], [...got], "parsed files: the same records"); A.equal(fromParsed.skipped, got.skipped, "...and the same skipped count");
    A.deepEqual(LS.parseArchiveText('{"id":"rq_1","direction":"agent_to_human"}\n{broken\n[1]\n\n'), { records: [{ id: "rq_1", direction: "agent_to_human" }], skipped: 2 });
    A.equal(LS.archiveRecords([{ name: LEG1, text: jl(rec("A6", { anchor: { sessionId: OTHER, turn: 1 } })) }], { sessionId: OTHER, ...SH })[0]?.handle, "A6", "a legacy file read for the other session: its line");
    A.deepEqual(LS.archiveRecords(files.slice(0, 2), { sessionId: AS, ...SH }).map((r) => r.archiveFile), LS.archiveRecords([...files.slice(0, 2)].reverse(), { sessionId: AS, ...SH }).map((r) => r.archiveFile), "the files' order given does not matter");
    // The writer reads a restore event's record from the same file by the same rule (spool.js archivedRecord):
    // what a row shows is what Reopen brings back.
    for (const r of got) { const f = files.find((x) => x.name === r.archiveFile); const w = SP.archivedRecord(f.text, AS, r.id);
      A.ok(w.record, `${r.handle}: the writer finds it in ${r.archiveFile}`); A.equal(JSON.stringify({ ...r, archiveFile: undefined }), JSON.stringify({ ...w.record, archiveFile: undefined }), `${r.handle}: the same line`); }
    A.ok(SP.ARCHIVE_ITEMS.test(F1) && !SP.ARCHIVE_ITEMS.test("items-12-ABCDEF.jsonl") && !SP.ARCHIVE_ITEMS.test("turns-1-aaaaaa.jsonl"), "spool.js ARCHIVE_ITEMS: items-<ms>-<rand>.jsonl");
    A.ok(SP.ARCHIVE_LEGACY.test(LEG1) && !SP.ARCHIVE_LEGACY.test("2026-1.jsonl"), "spool.js ARCHIVE_LEGACY: <yyyy-mm>.jsonl");
    A.equal(SP.archiveDir("ab/c d:é.x-y_z"), "ab_c_d__.x-y_z", "spool.js archiveDir: the session's folder as bin/lib safe_name names it"); A.equal(SP.archiveDir(AS), AS); A.equal(SP.archiveDir(".."), null);
    A.equal(LS.closedAtOf({ resolvedAt: 5, updatedAt: 9 }), 5); A.equal(LS.closedAtOf({ updatedAt: 9 }), 9); A.equal(LS.closedAtOf(null), 0);

    // The rows: state "archived" (dim) for both kinds, their own glyph and handle, no quick action.
    const actx = { threshold: "needed", now: NOW, here: AS, store: st, branchLive: () => null };
    A.equal(W("item", byH.A1, actx), "archived|dim", "an archived ask: archived, dim"); A.equal(W("item", byH.Q1, actx), "archived|dim", "an archived question: archived, dim");
    const mA = LS.rowModel("item", byH.A2, actx), mQ = LS.rowModel("item", byH.Q1, actx), mD = LS.rowModel("item", byH.A1, actx);
    A.equal(mA.kind, "ask"); A.equal(mA.handle, "Ask 2"); A.deepEqual(mA.glyph, ["✓", "done", null], "a resolved one keeps its ✓");
    A.equal(mQ.kind, "question"); A.equal(mQ.handle, "Question 1"); A.deepEqual(mQ.glyph, ["✕", "dim", null], "a cleared question keeps its ✕");
    A.deepEqual(mD.state, { word: "archived", tone: "dim" });
    for (const m of [mA, mQ, mD]) { A.deepEqual(m.quick, { done: false, promote: false }, `${m.handle}: no Done or Promote`); A.equal(m.look, null, `${m.handle}: an archived row as before`); A.equal(m.archived, true); A.equal(m.key, `item:${m.id}`, "its entry key is the item's (a reopened one keeps the cursor)"); }
    A.ok(mA.tip.includes("Archived"), "its tooltip says it is archived");
    { const live = LS.rowModel("item", { ...byH.A2, archiveFile: undefined, status: "open", draft: "x" }, actx);
      A.deepEqual([live.quick.done, live.look, live.tick?.tip], [true, "line", "Answered, not pasted yet"], "the same record live: Done back, a line with its tick"); }
    A.equal(W("item", { ...byH.A1, archiveFile: null }, actx), "not needed|dim", "without its file: the word it had in CLOSED");

    // CLOSED's line counts the store's count until the rows are read, then the rows (hidden at 0).
    A.equal(LS.archivedCount(3), 3); A.equal(LS.archivedCount(undefined), 0, "absent: 0 (hidden)"); A.equal(LS.archivedCount("4"), 4); A.equal(LS.archivedCount(-2), 0);
    A.equal(LS.archivedCount(2.7), 2); A.equal(LS.archivedCount(3, got), 5, "read: the rows (legacy ones included, the store's left out)"); A.equal(LS.archivedCount(0, []), 0);
    A.equal(LS.archivedCount(2, []), 2, "nothing could be read: the count stays (the panel says why below the line)");
    A.equal(LS.archivedCount(0, [byH.A3]), 1, "count 0 but a legacy file holds one: shown");

    // The lane the dialog steps through: the archived rows as read, in their order.
    const lr = LS.laneOf(st, "item", byH.A4, { archive: got });
    A.equal(lr.lane, "archive"); A.deepEqual(lr.ids, got.map((r) => r.id), "the archive lane: the rows as listed, newest first");
    A.deepEqual(LS.neighbors(lr.ids, byH.A4.id), { at: 3, of: 5, prev: byH.Q1.id, next: byH.A2.id }, "Q1 before it, A2 after it");
    A.deepEqual(LS.laneOf(st, "item", byH.A4, {}).ids, [byH.A4.id], "no rows given: the record alone");
    A.deepEqual(LS.laneOf(st, "item", byH.A4, { archive: [byH.A1] }).ids, [byH.A4.id], "rows that do not hold it: the record alone");
  }

  // ── cold sessions (retention Phase 2, 2026-11-19) ────────────────────────
  { const { COLD_FORMAT } = await import(`${dir}/store.js`);
    const CS = "cccccccc-0001-4aaa-8bbb-000000000001", FILE = `${CS}.1794700000000-abc123.json`;
    const rec = { ledgr: COLD_FORMAT, v: 1, sessionId: CS, at: 1794700000000, session: { sessionId: CS }, items: [ask("A1", { anchor: { sessionId: CS, turn: 3 } })], turns: { 3: { stopAt: 1 } }, n: { items: 1, turns: 1 } };
    const txt = JSON.stringify(rec);
    A.equal(COLD_FORMAT, "ledgr-cold", "store.js COLD_FORMAT");
    A.match(src("listing.js"), /const bad = coldRecordError\(r, sid\);/, "parseCold checks with store.js coldRecordError (the one check thaw and mergeCold make)");
    A.deepEqual(LS.parseCold(txt, CS, FILE, FILE).record, rec, "a file of the writer's shape: its record");
    A.ok(LS.parseCold(txt, CS).record, "no file names given: not checked against the stub");
    A.ok(LS.parseCold(JSON.stringify({ ...rec, turns: undefined }), CS).record, "no turn records: fine");
    for (const [t, sid, named, why] of [[null, CS, null, /empty/], ["  ", CS, null, /empty/], ["{x", CS, null, /not JSON/], ["null", CS, null, /not a cold file/],
      [JSON.stringify({ ...rec, ledgr: "ledgr-archive" }), CS, null, /not a cold file/], [JSON.stringify({ ...rec, v: "1" }), CS, null, /cold file version "1", not 1/],
      [txt, "dddddddd-0001", null, /session cccccccc-0001.*'s, not dddddddd-0001/], [txt, CS, "other.json", /names another file now/], [JSON.stringify({ ...rec, items: null }), CS, null, /no item list/],
      [JSON.stringify({ ...rec, turns: [1] }), CS, null, /turn records are not a map/],
      [JSON.stringify({ ...rec, items: [{ ...rec.items[0], anchor: { sessionId: "other" } }] }), CS, null, /another session's/]]) A.match(LS.parseCold(t, sid, FILE, named).error ?? "", why, `refused: ${why}`);
    // The idle clock as the session menu says it: the store's touchedAt when it has one, else the record's times.
    const sess = { sessionId: CS, updatedAt: 5, seenAt: 9, promptAt: 7, lastStopAt: 8, touchedAt: 6 };
    A.equal(LS.touchedOf({ touchedAt: () => 42 }, sess), 42, "store.js touchedAt");
    A.equal(LS.touchedOf({}, sess), 8, "without it: the latest of the record's own times, never seenAt (a look is not a use)");
    A.equal(LS.touchedOf({ touchedAt: () => 0 }, sess), 8, "a store that knows nothing of it: the record's");
    A.equal(LS.touchedOf(null, null), 0); }

  // ── the contract, as text (5.2) ──────────────────────────────────────────
  const lsrc = src("listing.js");
  A.ok(!/from "herdr"|from "gpui-|from "\.\/(nav|reader|panel|detail|views|fixtures|writer|spool)\.js"/.test(lsrc), "listing.js is pure: store.js and words.js only");
  for (const e of ["BR_WORD", "firstLine", "glyphOf", "stateOf", "rowModel", "entryKey", "moveCursor", "keepPlace", "draftPending", "laneOf", "neighbors", "archiveRecords", "archivedCount", "closedAtOf", "parseCold", "touchedOf",
    "isUnconfirmed", "hintOnly", "promoteLevel", "shownLevel", "candidatesOf", "placeOf"]) A.ok(new RegExp(`^export (const|function) ${e}\\b`, "m").test(lsrc), `listing.js exports ${e}`);
  A.ok(!/ARCHIVE_ITEMS =|ARCHIVE_LEGACY =|safe_name.*=>|replace\(\/\[\^A-Za-z0-9\._-\]/.test(lsrc), "listing.js keeps no copy of the archive's names (spool.js's are passed in)");
  const rsrc = src("reader.js");
  A.ok(/^export class Reader \{/m.test(rsrc), "reader.js exports class Reader");
  A.ok(/import \{ writeEvent, archiveDir, within, ARCHIVE_ITEMS, ARCHIVE_LEGACY \} from "\.\/spool\.js";/.test(rsrc), "reader.js takes the archive's folder and names from spool.js (the writer's own), and its time limit");
  for (const name of ["constructor", "startReading", "fallback", "viewStore", "reload", "bump", "overlayLocal", "watchStore", "tickRead", "post", "act", "typeDraft",
    "flushPending", "answerOf", "pasteOn", "demoHow", "stage", "stageAnswers", "copyAnswers", "copyAnswer", "trunkWord", "parentLive", "branchable", "branchLive",
    "terminalGone", "transcriptOk", "loadPassage", "pinAct", "resume", "pastePending", "sendDraft", "loadArchive", "readArchiveWithin", "demoArchiveOf",
    "ownStore", "coldOf", "coldDue", "coldLoading", "wantCold", "coldLoaded", "mergeColdAll", "dropColdUnnamed", "trimColdCache", "coldRetry", "coldReset"]) {
    A.ok(new RegExp(`^  (async )?${name}\\(`, "m").test(rsrc), `Reader.${name}`);
  }
  A.ok(/^  constructor\(_?cx, \{ demo/m.test(rsrc), "constructor(cx, {demo})");
  A.ok(/^  async startReading\(cx\)/m.test(rsrc) && /^  async flushPending\(\)/m.test(rsrc), "startReading and flushPending are async");
  A.ok(/this\.onConfig\?\.\(cx\)/.test(rsrc) && /this\.afterStage\?\.\(r, text, terminal, cx\)/.test(rsrc), "the onConfig and afterStage hooks");
  A.ok(/this\.unwritten = new Map\(\)/.test(rsrc), "unwritten: evId -> {type, payload}");
  A.ok(/^  post\(type, payload, local, cx, after = null\) \{/m.test(rsrc) && /after\?\.\(ok, cx\)/.test(rsrc), "post(type, payload, local, cx, after): after(ok, cx) once the write resolved (the dialog's closing acts)");
  A.ok(/if \(ok\) this\.staged = \{ terminal:/.test(rsrc), "stage keeps the staged terminal and words (a dialog closed mid-paste)");
  const psrc = src("panel.js");
  A.ok(/^export class Panel extends Reader \{/m.test(psrc), "Panel extends Reader");
  A.ok(!/^  stage\(/m.test(psrc), "panel.js defines no stage of its own");
  for (const name of ["post", "act", "typeDraft", "reload", "overlayLocal", "watchStore", "stageAnswers", "copyAnswers", "copyAnswer", "loadPassage", "pinAct"]) {
    A.ok(!new RegExp(`^  ${name}\\(`, "m").test(psrc), `panel.js does not define ${name} again`);
  }
  A.ok(/openOverlay\(detailSpec\(\{ session: sid, kind, id, open: o\.open \?\? null, sel, opener: this\.panelId, demo: this\.demo, archived: o\.archived \?\? null,\s+item: ask\.item, rail: ask\.rail, scale: textScaleOf\(this\.cfg\) \}\)\)/.test(psrc), "openDetail opens detailSpec with the props of 5.2 (and an archived row's file)");
  // ...an ask's with its record and its rail's (the frame's review fix 2, 2026-12-08: the dialog sized for the tallest
  // ask on its rail), worked out by the dialog's own rule: laneOf, then railOf.
  A.ok(/const ask = kind === "ask" \? this\.railFor\(st, id, sid, o\.archived \?\? null\) : \{ item: null, rail: \[\] \};/.test(psrc), "openDetail: an ask's record and rail from railFor");
  { const rf = (psrc.match(/^  railFor\(st, id, sid, archived\) \{[\s\S]*?^  \}$/m) ?? [""])[0];
    A.ok(rf.includes('railOf(laneOf(st, "ask", item, { threshold: thresholdOf(this.cfg), archive: arch }), get, id)') && rf.includes("m.entries.map((e) => get(e.id))"),
      "railFor: the rail's records by detail.js railModel's rule (laneOf, then railOf; the archived rows as read)"); }
  // The archive (retention, 2026-11-19): reader.js reads it with this copy's own reads, never the writer's; CLOSED ends with its line.
  const la = (rsrc.match(/^  async loadArchive\(sessionId\) \{[\s\S]*?^  \}$/m) ?? [""])[0];
  A.ok(la.includes("archiveRecords(") && la.includes("namesIn(own, ARCHIVE_ITEMS)") && la.includes("namesIn(root, ARCHIVE_LEGACY)") && /fs\.readFile\(path, "utf8"\)/.test(la),
    "Reader.loadArchive lists the session's folder and the legacy files and reads them with fs.readFile (past the text cap), through archiveRecords");
  A.ok(!/writeEvent|this\.post\(|setShared|writerClaim|bounded/.test(la), "loadArchive posts, claims and bounds nothing");
  A.ok(/async function namesIn\(dir, re\) \{\s*const names = await fs\.readdir\(dir\)\.catch\(\(\) => \[\]\);/.test(rsrc), "a missing folder is an empty archive (readdir's error caught)");
  const al = (psrc.match(/^  archivedLines\(out, t, st, s\) \{[\s\S]*?^  \}$/m) ?? [""])[0];
  A.ok(al.includes('"arch:items"') && al.includes("archivedLineWords(n, shown)") && al.includes('this.rowEntry(out, t, st, s, "item", r)'), "panel.js archivedLines: the line is an entry (arch:items), its rows item rows");
  A.ok(/if \(key === "closed"\) this\.archivedLines\(out, t, st, s\);/.test(psrc), "CLOSED ends with the archived line");
  A.ok(/openOf\(x\) \{ return x\?\.archiveFile \? \{ archived: x\.archiveFile \} : \{\}; \}/.test(psrc), "an archived row opens its dialog with its file");
  A.ok(/track_focus\(this\.keys\)\.on_key_down\(/.test(psrc) && /track_scroll\(this\.listScroll\)/.test(psrc), "the root tracks the list's focus, the list its scroll");
  const nd = (psrc.match(/^  noteDetail\(cx\) \{[\s\S]*?^  \}$/m) ?? [""])[0];
  A.ok(/if \(key && key !== this\.openKey && this\.detailId && open\.overlay === this\.detailId\) this\.pendingCursor = key;/.test(nd),
    "noteDetail: its dialog moving in place (⌘↓ / ⌘↑) moves the cursor (settleCursor applies it when the row is listed)");
  A.ok(/PANEL_IGNORES = new Set\(\[[^\]]*"detail-next", "detail-prev"\]\)/.test(psrc), "the panel ignores detail-next and detail-prev (the dialog's)");
  // Cold sessions (retention Phase 2): read only; merged before overlayLocal; never into the fallback writer's store.
  const meth = (text, sig) => (text.match(new RegExp(`^  ${sig} \\{[\\s\\S]*?^  \\}$`, "m")) ?? [""])[0];
  const rl = meth(rsrc, "async reload\\(\\)");
  A.ok(rl.indexOf("this.mergeColdAll(st)") > rl.indexOf("this.live = st") && rl.indexOf("this.mergeColdAll(st)") < rl.indexOf("this.overlayLocal()"), "reload: Store.fromText, then mergeColdAll, then overlayLocal");
  const wc = meth(rsrc, "wantCold\\(sid, cx, \\{ force = false \\} = \\{\\}\\)");
  A.ok(/fs\.readFile\(coldPath\(file\), "utf8"\)/.test(wc) && /within\(cx, COLD_READ_MS,/.test(wc) && /parseCold\(/.test(wc) && /FIXTURE_COLD\[file\]/.test(wc), "wantCold: fs.readFile of cold/<file>, bounded (within), checked (parseCold); the demo's fixture");
  for (const name of ["wantCold\\(sid, cx, \\{ force = false \\} = \\{\\}\\)", "coldLoaded\\(cx\\)", "mergeColdAll\\(st = this\\.ownStore\\(\\)\\)", "coldOf\\(sid, st = this\\.viewStore\\(\\)\\)", "dropColdUnnamed\\(st\\)", "trimColdCache\\(\\)"]) {
    const b = meth(rsrc, name); A.ok(b, `reader.js ${name.replace(/\\/g, "")}`);
    for (const bad of ["writeTextFile(", "writeFile(", "writeEvent(", "this.post(", "mkdir(", "unlink(", "rm(", "setShared(", "stage(", "run(", "exec("]) A.ok(!b.includes(bad), `${name.replace(/\\/g, "").split("(")[0]} only reads: no ${bad}`);
  }
  A.ok(/if \(this\.writer && st === this\.writer\.live\) return 0;/.test(meth(rsrc, "mergeColdAll\\(st = this\\.ownStore\\(\\)\\)")), "mergeColdAll refuses the fallback writer's store");
  A.ok(/^  ownStore\(\) \{ return this\.demo && this\.demoStore \? this\.demoStore : this\.live; \}$/m.test(rsrc), "ownStore: the demo's or the copy's own (never a writer's)");
  const cr = meth(rsrc, "coldRetry\\(s, cx\\)"), cz = meth(rsrc, "coldReset\\(s, cx\\)");
  A.ok(/this\.post\("cold_retry", \{ session_id: sid, file: c\.file \}, null, cx\)/.test(cr) && /if \(fault && !this\.demo\)/.test(cr), "coldRetry posts cold_retry {session_id, file} only for a faulted session");
  A.ok(/this\.post\("cold_reset", \{ session_id: sid, file: c\.file \}/.test(cz) && /COLD_ARM_MS/.test(cz) && /if \(!c\?\.file \|\| !c\.fault\) return null;/.test(cz), "coldReset: faulted only, two clicks, then cold_reset {session_id, file}");
  const vs = meth(psrc, "viewStore\\(\\)"), fv = meth(psrc, "fallbackView\\(\\)");
  A.ok(/return this\.fallbackView\(\) \?\? this\.writer\.live;/.test(vs), "panel viewStore: in fallback mode the clone when a cold record is read");
  A.ok(/Store\.fromText\(text\)/.test(fv) && /this\.mergeColdAll\(st\)/.test(fv) && !/mergeColdAll\(live\)|mergeColdAll\(w\.live\)|mergeColdAll\(this\.writer\.live\)/.test(fv), "fallbackView merges into a clone made from the writer's text, never its live store");
  A.ok(/s\.surfaced && shown && this\.seenSent/.test(psrc), "seen posted for a shown surfaced session, a cold one too (store.js: act seen needs no thaw)");

  // ── bare panel and the sheet bar's host (2026-12-03) ──────────────────────────────────────────────
  // Source checks, as above. props.bare (a layout that draws its own surface behind the column, Herdr
  // 0.1.19's sheet, as its Files and Changes panels do) drops the panel's card and its header's line; the
  // host's {bar: "sheet"} sits in the sheet tab bar's band and draws no line. Without the props, every
  // frame, line and size stays what it was (shown as text here; compared drawn against the previous
  // commit when this was built).
  let sheetNote = "";
  const rnd = meth(psrc, "render\\(cx\\)");
  A.ok(/^    const bare = props\(\)\?\.bare === true;$/m.test(rnd), "panel render: bare is read from the block's props, and only the boolean true counts");
  A.equal((rnd.match(/^    return /gm) ?? []).length, 1, "panel render: one root for every state of the list (lanes, off, no session, demo)");
  A.ok(/^    return v_flex\(\)\.id\("ledgr"\)\.track_focus\(this\.keys\)/m.test(rnd), "...the one root is the ledgr column");
  A.ok(/\.size_full\(\)\.min_h\(0\)\.overflow_hidden\(\)\n\s+\.when\(!bare, \(el\) => el\.rounded\(10\)\.bg\(t\.background\)\.border_1\(\)\.border_color\(t\.border\)\)/.test(rnd),
    "the root draws its card (rounded, background, border) only when not bare, and keeps overflow_hidden");
  A.equal((rnd.match(/\.rounded\(10\)/g) ?? []).length + (rnd.match(/\.border_1\(\)/g) ?? []).length + (rnd.match(/\.bg\(t\.background\)/g) ?? []).length, 3, "...and nowhere else in render (once each)");
  A.ok(/\.child\(this\.header\(t, st, s, off, bare\)\)/.test(rnd), "render hands bare to the header");
  const hdr = meth(psrc, "header\\(t, st, s, off = null, bare = false\\)");
  A.ok(hdr.length > 0, "panel header takes bare (false by default)");
  // Where the numbers come from (Herdr 0.1.19, read once by hand and never by this test, so a Herdr update cannot change this
  // suite's result): the shipped Files panel's bare header, mods/files/main.js render(): h_flex().h(bare ? 32 : 42).px(14),
  // text_size(12.5), the title div().font_medium(); mods/changes/main.js is the same.
  A.ok(/h_flex\(\)\.h\(bare \? Math\.max\(32, t\.ts\(26\) \+ 2\) : t\.ts\(42\)\)\.flex_none\(\)\.px\(bare \? 14 : 10\)/.test(hdr), "header: 32 px (more when its controls need it) and a 14 px inset when bare; 42 px scaled and 10 px as before");
  A.ok(/\.when\(!bare, \(el\) => el\.border_b\(1\)\.border_color\(t\.border\)\)/.test(hdr) && (hdr.match(/border_b\(/g) ?? []).length === 1, "header: the line under it only when not bare");
  A.ok(/\.child\(\(bare \? div\(\)\.font_medium\(\) : div\(\)\.font_semibold\(\)\)\.flex_none\(\)\.text_size\(t\.ts\(bare \? 12\.5 : 13\)\)\.child\("ledgr"\)\)/.test(hdr), "header: the title medium at 12.5 when bare, semibold at 13 as before");
  { // The rule itself, taken from the source: 32 at the default text size, and never shorter than the session button (t.ts(26)), the tallest control in it.
    const C = await import(`${dir}/config.js`);
    const rule = new Function("Math", "t", `return ${hdr.match(/\.h\(bare \? (Math\.max\(32, t\.ts\(26\) \+ 2\)) : t\.ts\(42\)\)/)[1]};`);
    A.equal(rule(Math, C.withScale({}, 1)), 32, "bare header: 32 px at the default text size");
    A.equal(rule(Math, C.withScale({}, 0.8)), 32, "...and at the smallest");
    for (let sc = C.TEXT_SCALE.min; sc <= C.TEXT_SCALE.max + 1e-9; sc += C.TEXT_SCALE.step) {
      const t = C.withScale({}, Number(sc.toFixed(2)));
      A.ok(rule(Math, t) >= Math.max(32, t.ts(26)), `bare header at ${sc.toFixed(2)}: holds the session button (${t.ts(26)} px)`);
    }
    A.ok(rule(Math, C.withScale({}, 1.6)) > 32, "...and grows with the text scale");
  }
  const hsrc = src("host.js");
  const hrn = meth(hsrc, "render\\(cx\\)");
  A.ok(/^    const sheet = !floating && this\.bar === "sheet";$/m.test(hrn), "host: the sheet bar is accepted (a floating host has no bar beside it)");
  A.ok(/\.when\(this\.bar === "status", \(x\) => x\.border_t\(1\)\.border_color\(t\.border\)\)/.test(hrn) && /\.when\(this\.bar === "tabs", \(x\) => x\.border_b\(1\)\.border_color\(t\.border\)\)/.test(hrn), "host: status keeps its line above, tabs its line below");
  A.equal((hrn.match(/border_/g) ?? []).length, 4, "host: no other line is drawn (two lines, each with its colour)");
  A.ok(!hrn.split("\n").some((l) => l.includes("border") && l.includes("sheet")), "host: the sheet bar draws no line");
  A.ok(/\.when\(!floating, \(el\) => el\.size_full\(\)\.bg\(t\.chrome\)/.test(hrn), "host: every bar keeps the chrome background (the sheet's too)");
  A.ok(/\.child\(this\.placed\(sheet, h_flex\(\)\n\s+\.id\("ledgr-host-button"\)/.test(hrn), "host: the button goes through placed(sheet, ...)");
  A.ok(/^  placed\(sheet, button\) \{\n    return sheet \? h_flex\(\)\.h\(SHEET_BAND\)\.flex_none\(\)\.self_end\(\)\.items_center\(\)\.child\(button\) : button;\n  \}$/m.test(hsrc),
    "host placed: the sheet bar's band at the row's bottom with the button centred in it; any other bar gets the button itself");
  // 35 is the shipped sheet tab bar's band (Herdr 0.1.19, mods/sheet-tabs/main.js: const TAB_HEIGHT = 35; its controls are
  // h(TAB_HEIGHT).self_end().flex_none().items_center() in the 46 px `tabs` block of layouts/main.json).
  A.ok(/^const SHEET_BAND = 35;$/m.test(hsrc) && /^const BAR_H = 26;$/m.test(hsrc), "host: the band is 35 px; the button's cap is as it was");
  // The sheet bar's button (2026-12-03). The numbers are sheet-tabs' own (Herdr 0.1.19, mods/sheet-tabs/main.js, read once by
  // hand and never by this test): panelButton is h_flex().h(28).px(9).gap(6).flex_none().items_center().rounded(7) with
  // text_size(12.5) and svg(icon).size(14); its right padding is `const right = compact ? 4 : 12`. Ledgr's text is scaled
  // (t.ts(12.5)) where sheet-tabs' is not; the 28 is the bar's control height and is not.
  A.ok(/^const SHEET_BTN = \{ h: 28, px: 9, gap: 6, radius: 7, text: 12\.5, icon: 14 \};$/m.test(hsrc), "host: the sheet button's metrics are the bar's panel button's (28 high, 9 padding, 6 gap, radius 7, text 12.5, icon 14)");
  A.ok(/^const SHEET_INSET = 12;$/m.test(hsrc) && /^const SHEET_HOST_W = 148;$/m.test(hsrc), "host: the inset is the bar's right padding (12); the block is 148 px until it reports its width");
  for (const [what, re] of [
    ["height", /\.h\(sheet \? SHEET_BTN\.h : Math\.min\(BAR_H, t\.ts\(floating \? 24 : 22\)\)\)/], ["padding", /\.px\(sheet \? SHEET_BTN\.px : 7\)/],
    ["gap", /\.gap\(sheet \? SHEET_BTN\.gap : 5\)/], ["radius", /\.rounded\(sheet \? SHEET_BTN\.radius : 6\)/], ["text", /\.text_size\(t\.ts\(sheet \? SHEET_BTN\.text : 12\)\)/],
    ["icon", /\.size\(sheet \? SHEET_BTN\.icon : 13\)\.flex_none\(\)/]])
    A.ok(re.test(hrn), `host: the button's ${what} is the sheet's only for a sheet bar (22/24 scaled, 7, 5, 6, 12, 13 as before for the others)`);
  A.ok(/\.when\(!sheet, \(el\) => el\.justify_center\(\)\)/.test(hrn) && /\.when\(sheet, \(el\) => el\.justify_end\(\)\.pr\(SHEET_INSET\)\.on_size_change\(\(size, cx\) => this\.noteWidth\(size\?\.width, cx\)\)\)/.test(hrn),
    "host: only a sheet bar right-aligns its button, inset, and learns its block's width; the others stay centred");
  A.ok(/^  noteWidth\(width, cx\) \{[\s\S]*?settings\(\)\?\.zoom[\s\S]*?if \(!Number\.isFinite\(w\) \|\| w <= 0 \|\| Math\.abs\(w - \(this\.blockW \?\? -1\)\) < 0\.5\) return;\n    this\.blockW = w;\n    cx\.notify\(\);\n  \}$/m.test(hsrc),
    "host noteWidth: the report divided by the zoom as sheet-tabs does, kept, and a redraw only on a change");
  A.ok(/^    const word = !sheet \|\| sheetShowsWord\(t\.scale, count, this\.blockW \?\? SHEET_HOST_W\);$/m.test(hrn) && /\.when\(word, \(el\) => el\.child\("ledgr"\)\)/.test(hrn),
    "host: the word goes only for a sheet button that does not fit (the others always draw it); the block's width is SHEET_HOST_W until reported");
  { // The estimate, evaluated from the source: the constants and both functions, as one block of text.
    const block = (hsrc.match(/^const SHEET_BAND = 35;[\s\S]*?^export function sheetShowsWord[\s\S]*?^\}/m) ?? [""])[0].replace(/^export /gm, "");
    A.ok(block.includes("function sheetButtonWidth") && block.includes("function sheetShowsWord"), "host: sheetButtonWidth and sheetShowsWord are in the file");
    const H = new Function(`${block}; return { sheetButtonWidth, sheetShowsWord, SHEET_HOST_W, SHEET_INSET };`)();
    const W = H.SHEET_HOST_W, room = W - H.SHEET_INSET, count = "15 ◆ 176", long = "1234 ◆ 1234567";
    A.equal(long.length, 14, "the fixture's long count is 14 characters");
    A.ok(H.sheetShowsWord(1, count, W) && H.sheetButtonWidth(1, count, true) <= room, `estimate: "15 ◆ 176" at 100 % shows the word in ${W} px (${H.sheetButtonWidth(1, count, true).toFixed(1)} of ${room})`);
    A.ok(!H.sheetShowsWord(1, long, W) && H.sheetButtonWidth(1, long, true) > room, "estimate: a 14-character count drops the word");
    A.ok(H.sheetButtonWidth(1, long, false) <= room, "...and its compact form (icon and count) still fits the block");
    A.ok(!H.sheetShowsWord(1.6, count, W) && H.sheetButtonWidth(1.6, count, true) > room, "estimate: \"15 ◆ 176\" at 160 % drops the word");
    A.ok(H.sheetButtonWidth(1.6, count, false) <= room, "...and its compact form fits");
    A.ok(H.sheetShowsWord(1, "", W) && H.sheetShowsWord(1.6, "", 96) && H.sheetShowsWord(1, "", 10), "estimate: with no count the word is always drawn");
    A.ok(!H.sheetShowsWord(1, count, 96), "estimate: a 96 px block would not hold \"15 ◆ 176\" with the word (why the block is 148)");
    A.ok(H.sheetButtonWidth(1, count, true) > H.sheetButtonWidth(1, count, false) && H.sheetButtonWidth(1.6, count, false) > H.sheetButtonWidth(1, count, false) && H.sheetButtonWidth(1, long, false) > H.sheetButtonWidth(1, count, false),
      "estimate: wider with the word, with the text scale and with a longer count");
    A.equal(H.sheetButtonWidth(0, count, true), H.sheetButtonWidth(1, count, true), "estimate: an unusable scale counts as 100 %");
    // The installer's block (setup/layout-blocks.json host_beside_tabs) is as wide as the host assumes; the repo only.
    const blocksPath = path.resolve(MOD, "../../setup/layout-blocks.json");
    if (fs.existsSync(blocksPath)) {
      const blocks = JSON.parse(fs.readFileSync(blocksPath, "utf8")).host_beside_tabs;
      const hostBlock = blocks?.children?.find((c) => c.id === "ledgr-host");
      A.equal(hostBlock?.size?.px, H.SHEET_HOST_W, "layout-blocks.json host_beside_tabs: the host block is SHEET_HOST_W px");
      A.equal(hostBlock?.content?.props?.bar, "sheet", "...with bar \"sheet\"");
    } else sheetNote = "; the layout-blocks.json width check skipped (not in the repo)";
  }

  console.log(`OK: list, ${checks} checks (firstLine, glyphOf, every state word, rowModel pills, text, quick actions and tooltips (the summary's line too), the drafted mark, choicesOf, the asks of ASKED OF YOU (card, line, tick, segments, the turn tag and its words; askRow as text, the card's cut evaluated), the row's widths at 280 px, the list's one paste block (sheetModel at none, some and all answered, paste on and off, five turns in one block; pasteBlock, pasteKey and answersWaiting; shareBar and primaryButton as askRail's), the flat list (askList and manyTurns: five turns all listed, none folded, the order; laneOf over it; the below-threshold fold behind the quiet line; no group head or groupOpen left), the threshold menu gone, entryKey, moveCursor, keepPlace, placeOf (the lanes' one age rule, Asks.md 7.1); laneOf and neighbors; candidates (unconfirmed and lapsed: glyph, word, pill, quick actions, the fold's order and lane, the panel's fold as text); the quiet line (quietOf at each part empty and not, its words, quietLines as text, quietShown evaluated); the archive's reading rule, rows, count and lane; parseCold and touchedOf; Reader and panel contract as text, cold reading too; the bare panel and the sheet bar's host as text, its button's estimate evaluated${sheetNote}), 0 failure(s)`);
} finally {
  if (own) fs.rmSync(dir, { recursive: true, force: true });
}
