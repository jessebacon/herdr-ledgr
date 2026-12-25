// ledgr list rows (docs/design/Detail.md 1.2-1.7): what one line of the panel's list says about an
// ask, a question, a pin or a branch (rowModel: handle, one pill, the text's first line, a state word,
// the quick actions), and the keyboard cursor over the list's entries (moveCursor, keepPlace). Pure: no
// Herdr, no gpui, nothing read or written; the panel draws the model, and the detail dialog's sub-rows
// (views.js subRow) draw the same one. Tones are theme() color names ("accent", "dim", …), never
// colors. The archive's reading rule (retention, 2026-11-19: archiveRecords) is here too, so the panel's
// archived rows and the dialog's archived record are read the same way (reader.js loadArchive reads the
// files; this decides which line counts). Not an engine file.
import { isAgentAsk, isHuman, isClosed, isSuggestion, isBlocking, levelOf, coldRecordError, itemVerdict } from "./store.js";
import { handleWords, branchWords, agoWords, pinsWords, dismissedByWords, YES_NO, askRowWords, askRowName, TICK_DRAFTED, TICK_SENT, checklistBarWords,
  sheetBarWords, sheetButtonTip, SHEET_NOTHING, primaryPasteWords, PRIMARY_KEYCAP, stageLabels, quietLineWords, turnTagWords, turnTagTip } from "./words.js";

// A branch's live word (branch.js liveStatus, or the demo's), as the list and the dialog say it.
export const BR_WORD = { working: "working", blocked: "needs you", done: "done", idle: "idle", starting: "starting", launching: "launching…",
  launched: "starting", running: "running", closed: "closed", ended: "ended", failed: "launch failed", refused: "refused",
  nostart: "did not start", concluded: "concluded", rejoined: "rejoined" };
// A branch row's tone by its live word (the old row's color map).
const BR_TONE = { working: "working", blocked: "blocked", done: "done", failed: "blocked", nostart: "blocked", refused: "dim", closed: "dim", ended: "dim" };
// A branch still starting or running: its glyph is the spinner.
const BR_SPIN = new Set(["working", "launching", "launched", "starting"]);
// The row at the panel's 280 px minimum (Detail.md 6.1): the state word is capped at stateMaxW and
// truncates; the text's first line keeps at least textMinW. stateChars: the longest word stateOf gives
// for a known status (bin/tests/test_list.mjs holds every word to it).
// cardLines, cardLineH (2026-12-08, chartr P-0011): a blocking ask's card shows its request on at most cardLines lines of
// cardLineH px at text scale 1 (t.ts(cardLineH)); Herdr has no line clamp, so the panel caps the height at that and
// draws the "…" itself (panel.js askRow, rowCut). (sheetHowMinW, the least width the words beside a turn's Paste
// button kept, went with those words: chartr P-0013's paste block has none beside its button.)
// tagTextMinW (2026-12-10, Detail.md 19): with a row's turn tag drawn, its request keeps at least this many px before
// the tag gives way: the tag shrinks and is cut first, so it never pushes the request narrower. Not scaled with the text,
// so the row still fits the panel's 280 px minimum at text scale 1.6 (panel.js askRow).
export const ROW = { stateMaxW: 104, textMinW: 48, stateChars: 20, cardLines: 2, cardLineH: 18, tagTextMinW: 120 };

const squash = (s) => String(s ?? "").replace(/\s+/g, " ").trim();
const cut = (s, n) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
const DAY = 86400e3, HOUR = 3600e3;

// An agent ask's summary (2026-11-23: what the user must do, precisely; store.js cleanSummary kept it):
// its text, trimmed, or "" (none, or not an agent ask: questions, pins and branches have none). The
// dialog's WHAT TO DO and the row's tooltip read it here.
export const summaryOf = (it) => (isAgentAsk(it) && typeof it.summary === "string" ? it.summary.trim() : "");

// An agent ask's checklist (2026-12-08, docs/design/Asks.md 17; store.js checklistOf kept it): its lines, each a
// non-empty string, trimmed; none for anything else. todoOf: what the dialog's WHAT TO DO shows, the summary and
// then the lines as a numbered list. The summary need not repeat the lines (Asks.md 17), so until the checklist has
// rows of its own in the dialog this is the only place the person sees them.
export const checklistOf = (it) => (isAgentAsk(it) && Array.isArray(it.checklist)
  ? it.checklist.filter((l) => typeof l === "string" && l.trim()).map((l) => l.trim()) : []);
// How each of those lines is answered (2026-12-25, docs/design/Asks.md 22, Detail.md 21; the store's `checklistTypes`,
// as long as `checklist`): "step" (ticked), "yesno" (Yes or No picked) or "text" (typed), one per line checklistOf
// keeps, so index i is line i: the type of a line it leaves out (blank, not a string) goes with it. No key, any other
// value, or a list not as long as `checklist` (an older writer may have replaced the lines and left the types): every
// line "text", today's row. detailing.js checklistTypes is a copy (neither module may import the other), held equal to
// this by test_detail.mjs.
export const CHECK_TYPES = Object.freeze(["step", "yesno", "text"]);
const checkTypeOf = (x) => (x === "step" || x === "yesno" ? x : "text");
export function checklistTypesOf(it) {
  if (!isAgentAsk(it) || !Array.isArray(it.checklist)) return [];
  const types = Array.isArray(it.checklistTypes) && it.checklistTypes.length === it.checklist.length ? it.checklistTypes : [];
  return it.checklist.flatMap((l, i) => (typeof l === "string" && l.trim() ? [checkTypeOf(types[i])] : []));
}
export const todoOf = (it) => [summaryOf(it), checklistOf(it).map((l, i) => `${i + 1}. ${l}`).join("\n")].filter(Boolean).join("\n\n");
// How many lines of an ask's checklist its draft answers (2026-12-08, chartr P-0008; Detail.md 14): the head of the
// draft as the dialog reads it (detailing.js draftParts' checklist splitter, then checklistCount): from the draft's
// first line, lines `<n>. <answer>` with n rising, at most the checklist's count, the answer starting and ending with a
// character that is not whitespace; a head followed by a lone line break counts none. A copy of detailing.js
// checklistCount (this module may not import detailing.js, nor it this one), held equal to it by test_detail.mjs.
const CHECK_LINE = /^([1-9]\d*)\. (\S(?:.*\S)?)$/;
export function checklistAnswered(it) {
  const of = checklistOf(it).length;
  if (!of) return 0;
  const lines = String(it.draft ?? "").split("\n");
  let k = 0, last = 0;
  for (; k < lines.length; k++) {
    const m = CHECK_LINE.exec(lines[k]), n = m ? Number(m[1]) : 0;
    if (!m || n <= last || n > of) break;
    last = n;
  }
  return k && k === lines.length - 1 && lines[k] === "" ? 0 : k;
}

// An ask's choices (2026-12-08, docs/design/Asks-UX.md 5.3), the one reading of them: the dialog's option chips
// draw them and its pick commands index them, and the dialog's cards and the sidebar's chips are to read the
// same. {options, recommended, implied}: an agent ask's own options, as stored, with its recommendation when that
// names one of them (else null), implied false; a confirm with none, Yes and No (words.js YES_NO), no
// recommendation, implied true; anything else (an ask of another kind with none, a question, a pin, a branch,
// nothing) no options. A fresh array every call.
export function choicesOf(it) {
  const own = isAgentAsk(it) && Array.isArray(it.options) ? it.options : [];
  if (own.length) return { options: [...own], recommended: own.includes(it.recommended) ? it.recommended : null, implied: false };
  if (isAgentAsk(it) && it.kind === "confirm") return { options: [...YES_NO], recommended: null, implied: true };
  return { options: [], recommended: null, implied: false };
}

// ── candidates (2026-12-07, docs/design/Asks.md 3.1, 7.2, 7.3) ───────────
// A candidate: an agent ask in status `unconfirmed`, what ledgr's extractor read in the agent's prose and
// the agent did not declare. Neither open nor closed; never counted; no answer, no Defer; Promote and Done
// settle it. It carries the model's level as `levelHint` and no `level` of its own.
export const isUnconfirmed = (it) => isAgentAsk(it) && itemVerdict(it).state === "unconfirmed";
// An agent ask whose only level is the model's guess: a candidate, or one closed (lapsed, done, not needed)
// before it ever had a level of its own (`levelHint`, no `level`). Its level is never shown (store.js levelOf
// would read "needed" for it).
export const hintOnly = (it) => isAgentAsk(it) && (isUnconfirmed(it) || (it.levelHint != null && it.level == null));
// The level Promote gives a candidate (Asks.md 3.4): its hint when blocking or needed, else needed.
export const promoteLevel = (it) => (it?.levelHint === "blocking" || it?.levelHint === "needed" ? it.levelHint : "needed");
// The level a row or the dialog may name for an agent ask: none for one whose level is only the model's guess.
export const shownLevel = (it) => (!isAgentAsk(it) || hintOnly(it) ? null : levelOf(it));
// Where a row is drawn (docs/design/Asks.md 7.1, R9): "closed" | "deferred" | "unconfirmed" | "older" | "asks" |
// "mine", the first match, the state from store.js itemVerdict (the one definition the chip, the snapshot and the
// MCP server read): closed; deferred; a candidate; a suggestion (below the threshold, not promoted) whose
// updatedAt is over a day old, and, as before, an open parked question over a day old: OLDER THAN A DAY; any
// other agent ask: ASKED OF YOU; any other parked question: YOUR QUESTIONS. A counted ask stays in ASKED OF YOU
// under its turn however old it is (it is on the chip). The only age rule of the lanes (laneOf, panel.js body,
// classOf, the quiet line's folds and counts: quietOf); `now` is the caller's clock.
export function placeOf(it, { threshold, now = Date.now() } = {}) {
  const v = itemVerdict(it, threshold);
  if (v.state === "closed") return "closed";
  if (v.state === "deferred") return "deferred";
  if (v.state === "unconfirmed") return "unconfirmed";
  const old = now - (Number(it?.updatedAt) || 0) > DAY;
  if (v.state === "suggestion" && old) return "older";
  if (isHuman(it) && v.state === "open" && old) return "older";
  return isAgentAsk(it) ? "asks" : "mine";
}
// A session's candidates in the order the fold lists them (and the dialog steps through them): newest
// createdTurn first (its anchor's turn when it has none), then the message's order (seq).
export function candidatesOf(items) {
  const turnOf = (it) => Number(it?.createdTurn ?? it?.anchor?.turn) || 0;
  return (Array.isArray(items) ? items : []).filter(isUnconfirmed).sort((a, b) => turnOf(b) - turnOf(a) || (a.seq ?? 0) - (b.seq ?? 0));
}

// An agent ask with an answer typed or picked that has not reached the agent (2026-11-11, "answered but
// not sent to prompt"): open (a suggestion below the threshold too) or deferred, with a draft that is not
// the answer a landed sheet recorded. The store keeps the draft after the sheet lands, so the mark keys
// on the status (answered, resolved: gone) and, for an ask reopened after its sheet landed, on the
// recorded answer (store.js on_answers_landed keeps it squashed, whole up to LIMITS.answer, the draft's
// own cap): equal once both are squashed (the sheet drops blank lines and indents), so an answer edited
// after it landed ("No" landed, "No, use the replica" typed) is drafted again.
export function draftPending(it) {
  if (!isAgentAsk(it) || (it.status !== "open" && it.status !== "deferred")) return false;
  const d = squash(it.draft);
  if (!d) return false;
  return d !== squash(it.answer);
}

// The first non-empty line of a text, whitespace collapsed, cut at n characters (the last one "…").
export function firstLine(text, n = 160) {
  const line = String(text ?? "").split(/\r?\n/).map(squash).find(Boolean) ?? "";
  return cut(line, n);
}

// An item's status glyph as [char, tone]: the old row's mapping, as data. `sug`: drawn as a suggestion
// (an ask below the threshold): hollow. An open blocking ask: ◆ in `blocked`. A parked question whose
// anchor waits for its turn's end: hollow. A candidate (unconfirmed): ?, dim.
export function glyphOf(it, sug = false) {
  let g = { open: ["●", "accent"], answered: ["◐", "accent"], resolved: ["✓", "done"], dismissed: ["✕", "dim"], deferred: ["◷", "muted"],
    rejoin_pending: ["↩", "accent"], unconfirmed: ["?", "dim"] }[it?.status] ?? ["·", "dim"];
  if (isHuman(it) && it.status === "open" && it.anchor && !it.anchor.settled) g = ["○", "dim"];
  else if (it?.status === "open" && isBlocking(it) && !sug) g = ["◆", "blocked"];
  else if (it?.status === "open" && sug) g = ["○", "dim"];
  return [...g];
}

// The kind of a store record as the list names it: "ask", "question", "pin" or "branch".
export function rowKind(x, kind = "item") {
  if (kind === "pin" || kind === "branch") return kind;
  return isAgentAsk(x) ? "ask" : "question";
}

// The entry key of a row (1.7): items by id (an ask and a question are both `item:`), pins, branches.
export function entryKey(kind, id) {
  if (kind === "ask" || kind === "question" || kind === "item") return `item:${id}`;
  return `${kind}:${id}`;
}

// The branch that speaks for a question in its state word: its newest that was not refused and did
// not fail (branchesFor sorts newest first).
const branchOf = (it, store) => (typeof store?.branchesFor === "function" ? store.branchesFor(it.id) : [])
  .find((b) => b.status !== "refused" && b.status !== "failed") ?? null;
const liveOf = (br, ctx) => (typeof ctx?.branchLive === "function" ? ctx.branchLive(br) : br?.status) ?? null;

// The state word and its tone (1.3); the first match wins. ctx: {threshold, now, here, store, branchLive}.
export function stateOf(kind, x, ctx = {}) {
  const k = rowKind(x, kind);
  const w = (word, tone) => ({ word, tone });
  if (k === "pin") {
    if (x?.status === "archived") return w("archived", "dim");
    if (Array.isArray(x?.answeredIn) && x.answeredIn.length) return w("answered", "done");
    const used = Array.isArray(x?.usedIn) ? x.usedIn : [];
    if (used.some((u) => (typeof ctx.store?.item === "function" ? ctx.store.item(u?.question) : null)?.pinsAsked)) return w("sent", "muted");
    if (used.length) return w("used", "muted");
    if (!x?.anchor?.verified) return w("unverified", "dim");
    return w(agoWords(x?.createdAt, ctx.now ?? Date.now()), "dim");
  }
  if (k === "branch") {
    const live = liveOf(x, ctx);
    return w(BR_WORD[live] ?? live ?? "?", BR_TONE[live] ?? "muted");
  }
  // An item read back from the archive (archiveRecords marks it with its file): out of the list, under Closed.
  if (x?.archiveFile) return w("archived", "dim");
  const it = x ?? {};
  if (it.status === "resolved") {
    if (it.resolvedBy === "branch") return w("resolved by branch", "done");
    if (k === "ask" && it.resolvedBy === "answer") return w("answered by you", "done");
    if (k === "ask" && it.resolvedBy === "agent") return w("closed by agent", "done");
    return w("done", "done");
  }
  // Cleared (Clear N), not confirmed (a candidate lapsed), else the person's Not needed.
  if (it.status === "dismissed") return w(dismissedByWords(it.dismissedBy) ?? "not needed", "dim");
  // An answer typed or picked and not sent (draftPending): "drafted", dim, where no Paste button stands
  // for it (a deferred ask, a suggestion: Promote is their quick action); the glyph and the pill still say
  // deferred or below the threshold.
  if (it.status === "deferred") return k === "ask" && draftPending(it) ? w("drafted", "dim") : w("deferred", "muted");
  if (k === "ask") {
    if (isUnconfirmed(it)) return w("unconfirmed", "dim");
    if (it.status === "answered") return w("answered", "accent");
    if (it.status === "open") {
      if (isSuggestion(it, ctx.threshold)) return draftPending(it) ? w("drafted", "dim") : w("below threshold", "dim");
      if (squash(it.draft)) return w("answer ready", "accent");
      if (it.repeatOf) return w("raised again", "accent");
      return w("open", isBlocking(it) ? "blocked" : "accent");
    }
    return w(String(it.status ?? "?"), "dim");
  }
  if (it.status === "rejoin_pending") return w("rejoining", "accent");
  if (it.status === "answered") return w("answered", "accent");
  const br = branchOf(it, ctx.store);
  if (br) {
    const live = liveOf(br, ctx);
    return w(`branch ${BR_WORD[live] ?? live ?? "?"}`, live === "working" ? "working" : live === "blocked" ? "blocked" : "accent");
  }
  if (it.askedAtTurn) return w(`sent at turn ${it.askedAtTurn}`, "muted");
  if (it.status === "open") return it.anchor && !it.anchor.settled ? w("anchoring", "dim") : w("parked", "accent");
  return w(String(it.status ?? "?"), "dim");
}

// The row's tooltip: the text's first 300 characters, then the quote's first 120 in quotes; a pin's
// adds its note; an ask with a summary (2026-11-23) its first 300 characters, line breaks kept, after
// "What to do:" (the drafted answer, when there is one, comes after it: rowModel).
function tipOf(text, quote, note, summary = "") {
  const t = String(text ?? "").trim(), q = squash(quote), w = String(summary ?? "").trim();
  return [t ? cut(t, 300) : null, q ? `“${cut(q, 120)}”` : null, note ? `Note: ${cut(squash(note), 200)}` : null,
    w ? `What to do: ${cut(w, 300)}` : null].filter(Boolean).join("\n");
}

// The look of an agent ask's row in ASKED OF YOU's list (2026-12-08, chartr P-0011; docs/design/Detail.md 11; one
// flat list since 2026-12-10, section 19: askList): the list
// is for orienting and the dialog for deciding, so such a row says what is asked and whether it is answered, nothing
// else. "card": an open ask that blocks (counted, blocking): its request on at most two lines. "line": any other
// ask drawn in the list, an open one that counts, or one whose answer landed (answered) or that is rejoining:
// its request on one line. null: every other row, drawn as before (a suggestion below the threshold, a candidate, a
// deferred, closed or archived ask, a question, a pin, a branch): where a row is drawn stays placeOf's, and these
// are the asks placeOf puts in ASKED OF YOU that are no suggestion, so they never sit in a fold.
export function askLook(it, threshold) {
  if (!isAgentAsk(it) || it.archiveFile || isSuggestion(it, threshold)) return null;
  const v = itemVerdict(it, threshold);
  if (v.state === "open") return isBlocking(it) ? "card" : "line";
  return v.state === "answered" || v.state === "rejoining" ? "line" : null;
}

// One list row (1.2). kind: "ask", "question", "pin", "branch" ("item": an ask or a question by its
// direction). ctx: {threshold, now, here, store, branchLive: (br) => live word}. Returns {key, kind, id,
// sessionId, handle, pill: {text, tone} | null, text, state: {word, tone}, glyph: [char, tone, icon],
// quick: {done, promote}, drafted, tip, look, tick, bar, name}. glyph[2] names an icon the drawer may use
// instead of the char ("pin", "git-branch", "spinner"; null for items). quick.done: an ask or question not
// closed (shown on hover and on the cursor row); quick.promote: an ask below the threshold, not closed, or a
// candidate (a candidate takes no answer). No row has a Paste button any more (2026-12-08, chartr P-0011: the
// turn's paste line and the dialog paste). The pill: blocking, else a suggestion's level, else the kind; an
// ask whose level is only the model's guess (hintOnly: a candidate, a lapsed one) never shows a level.
// drafted: an answer typed or picked and not sent (draftPending): the word "drafted" (a suggestion, a deferred
// ask) or the tick (an ask in its turn's group) shows it, and the tooltip ends with the answer.
// look (askLook): "card", "line" or null. For a card or a line the handle, the pill and the state word are not
// drawn: the tooltip opens with them in words (words.js askRowWords: level, kind, handle, state), then the text,
// the quote, the summary and the answer as before, and `name` (its accessible name) is the request, then the
// same words. tick: {tip} on a card or a line that has an answer (its sheet landed: answered) or a draft that is
// not blank (the turn's sheet carries it), as detailing.js railDone ticks the dialog's rail; else null. bar:
// {of, filled, tip} on a card or a line whose ask has a checklist (checklistOf): one segment a line, `filled`
// how many lines the draft answers (checklistAnswered: the dialog's reading of its head); else null. The
// pill, handle and state word stay in the model: the dialog's sub-rows (views.js subRow) and the other rows
// draw them.
// tag (2026-12-10, Detail.md 19): {text, tip} on a card or a line when ctx.turnTag says the listed asks come from more
// than one turn (the panel works that out over the whole list), naming the ask's turn ("turn 172"; its tooltip
// "Asked at turn 172"); else null. With a tag the tooltip's first line and the accessible name name the turn too
// (askRowWords), so the row still says it where the panel is too narrow for the tag.
export function rowModel(kind, x, ctx = {}) {
  const k = rowKind(x, kind);
  const none = { done: false, promote: false };
  const plain = { look: null, tick: null, bar: null, name: null, tag: null };
  if (k === "pin") {
    const p = x ?? {};
    return { key: entryKey("pin", p.id), kind: "pin", id: p.id, sessionId: p.sessionId ?? null, handle: handleWords(p.handle), pill: null,
      text: firstLine(p.text), state: stateOf("pin", p, ctx), glyph: ["•", p.status === "archived" ? "dim" : "accent", "pin"],
      quick: { ...none }, drafted: false, tip: tipOf(p.text, null, p.note), ...plain };
  }
  if (k === "branch") {
    const br = x ?? {}, it = typeof ctx.store?.item === "function" ? ctx.store.item(br.requestId) : null;
    const st = stateOf("branch", br, ctx), live = liveOf(br, ctx);
    return { key: entryKey("branch", br.id), kind: "branch", id: br.id, sessionId: br.parentSessionId ?? null, handle: branchWords(it),
      pill: br.name ? { text: br.name, tone: "dim" } : null, text: it ? itemText(it) : "", state: st,
      glyph: ["↳", st.tone, BR_SPIN.has(live) ? "spinner" : "git-branch"], quick: { ...none }, drafted: false,
      tip: tipOf(it?.text || it?.anchor?.quote || "", null, null), ...plain };
  }
  const it = x ?? {}, ask = k === "ask", closed = isClosed(it);
  // A candidate (unconfirmed) is no suggestion whatever the threshold: its own fold, its own Promote.
  const guess = ask && isUnconfirmed(it);
  const sug = ask && !guess && isSuggestion(it, ctx.threshold);
  let pill = null;
  if (ask) {
    const level = shownLevel(it);
    // An ask whose level is only the model's guess (a candidate, a lapsed one): its kind, never a level.
    pill = level === "blocking" ? { text: "blocking", tone: "blocked" } : sug && level ? { text: level, tone: "dim" } : it.kind ? { text: it.kind, tone: "dim" } : null;
  } else {
    const n = typeof ctx.store?.pinsOf === "function" ? ctx.store.pinsOf(it).length : Array.isArray(it.pins) ? it.pins.length : 0;
    if (n) pill = { text: pinsWords(n), tone: "accent" };
    else if (it.kind === "bookmark") pill = { text: "bookmark", tone: "dim" };
    else if (it.origin === "btw" || it.btwStagedAt) pill = { text: "/btw", tone: "muted" };
  }
  // An archived record (archiveRecords) is read-only: no quick action; its dialog offers Reopen alone.
  if (it.archiveFile) {
    return { key: entryKey(k, it.id), kind: k, id: it.id, sessionId: it.anchor?.sessionId ?? null, handle: handleWords(it.handle), pill,
      text: itemText(it), state: stateOf(k, it, ctx), glyph: [...glyphOf(it, sug), null], quick: { ...none }, drafted: false, archived: true,
      tip: [tipOf(it.text, it.anchor?.quote, null, summaryOf(it)), "Archived: out of the list; its dialog reads it and can reopen it."].filter(Boolean).join("\n"), ...plain };
  }
  const drafted = ask && draftPending(it);
  const state = stateOf(k, it, ctx), text = itemText(it);
  const look = ask ? askLook(it, ctx.threshold) : null;
  // The turn tag: only on a card or a line, and only when the list says its asks come from more than one turn.
  const turn = it.anchor?.turn ?? null, tagged = Boolean(look && ctx.turnTag && turn != null);
  // A card or a line: the level, kind, handle (its turn when tagged) and state in words, first in the tooltip (askRowWords).
  const head = look ? askRowWords({ level: shownLevel(it), kind: it.kind, handle: it.handle, turn: tagged ? turn : null, state: state.word }) : null;
  const tip = [head, tipOf(it.text, it.anchor?.quote, null, summaryOf(it)), drafted ? `Your answer, not sent yet: ${cut(squash(it.draft), 120)}` : null].filter(Boolean).join("\n");
  const answered = look && ticked(it);
  const lines = look ? checklistOf(it).length : 0, answeredLines = lines ? checklistAnswered(it) : 0;
  return { key: entryKey(k, it.id), kind: k, id: it.id, sessionId: it.anchor?.sessionId ?? null, handle: handleWords(it.handle), pill,
    text, state, glyph: [...glyphOf(it, sug), null],
    quick: { done: !closed, promote: ask && !closed && (sug || guess) },
    drafted, tip, look,
    tick: answered ? { tip: it.status === "answered" ? TICK_SENT : TICK_DRAFTED } : null,
    bar: lines ? { of: lines, filled: answeredLines, tip: checklistBarWords(answeredLines, lines) } : null,
    name: look ? askRowName(cut(squash(it.text), 300) || text, head) : null,
    tag: tagged ? { text: turnTagWords(turn), tip: turnTagTip(turn) } : null };
}

// Whether an ask drawn as a card or a line has an answer (the tick, and the paste block's bar): its sheet landed
// (answered), or an answer typed or picked that is not blank, which the sheet carries (detailing.js railDone,
// the dialog rail's rule, less the closed asks, which are never in the list).
const ticked = (it) => it?.status === "answered" || Boolean(squash(it?.draft));

// ── ASKED OF YOU as one flat list (2026-12-10, docs/design/Detail.md 19) ──────────────────────────────
// The asks placeOf puts in "asks" (and a row the panel draws only for its fade, __ghost, where it stood), as the panel
// lists them and the dialog's rail walks them: no group by turn, so an older open ask is never folded under its
// turn's head. {listed, below}. listed: the asks drawn as cards and lines (no suggestion): the cards first (askLook
// "card": open, counted, blocking), then the rest; inside each the newest turn first, and inside a turn the order a
// turn's group had (blocking first, then the message's order, seq). below: the suggestions (below the threshold, not
// promoted; open, answered or rejoining), the one "below threshold (N)" fold behind the quiet line: the newest turn
// first, then the message's order. Where an item belongs stays placeOf's; this is only the order it is drawn in.
export function askList(items, threshold) {
  const asks = (Array.isArray(items) ? items : []).filter(isAgentAsk);
  const turnOf = (it) => Number(it?.anchor?.turn) || 0, seqOf = (it) => it?.seq ?? 0;
  const card = (it) => (askLook(it, threshold) === "card" ? 1 : 0);
  const listed = asks.filter((it) => !isSuggestion(it, threshold))
    .sort((a, b) => card(b) - card(a) || turnOf(b) - turnOf(a) || (isBlocking(b) ? 1 : 0) - (isBlocking(a) ? 1 : 0) || seqOf(a) - seqOf(b));
  const below = asks.filter((it) => isSuggestion(it, threshold)).sort((a, b) => turnOf(b) - turnOf(a) || seqOf(a) - seqOf(b));
  return { listed, below };
}
// Whether the listed asks come from more than one turn (the rows' turn tag is drawn only then), a row drawn only for its
// fade counting for nothing.
export const manyTurns = (listed) => new Set((Array.isArray(listed) ? listed : []).filter((it) => it && !it.__ghost).map((it) => Number(it.anchor?.turn) || 0)).size > 1;

// ── the list's paste block (2026-12-08, chartr P-0013; docs/design/Detail.md 12; one block for the list since
// 2026-12-10, section 19) ──────────────────────────────────────────────────────────────────────────────
// What the block under the list's last row shows: a thin bar, the share of the asks drawn as cards and lines that
// are answered (the ticked ones: the bar agrees with the ticks above it), and the one button, the dialog rail's own,
// that pastes every answer waiting, whatever its turn. rows: the asks drawn as cards and lines (askList's listed);
// below: the session's asks below the threshold, whose answers the sheet carries too (the "below threshold (N)" fold's
// and the old ones in OLDER THAN A DAY); a row the panel draws only for its fade (__ghost) counts for nothing. paste:
// ui.pasteIntoPrompt; terminal: the session's pane. {show, n, done, of, share, bar: {tip} | null, button: {label, name,
// keycap, tip, disabled}}: show as the sheet line was (a row not closed, or an answer below the threshold); n the
// answers the sheet carries (Reader copyAnswers: the session's open asks with an answer typed or picked, every one
// of them in rows or below); no bar when no ask is drawn as a card or a line; with nothing to paste the button is
// off and its tooltip says why. No word stands beside the button.
export function sheetModel({ rows = [], below = [], paste = true, terminal = null } = {}) {
  const real = (l) => (Array.isArray(l) ? l : []).filter((it) => it && !it.__ghost);
  const r = real(rows), b = real(below);
  const show = r.some((it) => !isClosed(it)) || b.some((it) => squash(it.draft));
  const n = [...r, ...b].filter((it) => it.status === "open" && squash(it.draft)).length;
  const done = r.filter(ticked).length, of = r.length;
  return { show, n, done, of, share: of ? done / of : 0, bar: of ? { tip: sheetBarWords(done, of) } : null,
    button: { label: primaryPasteWords(n, paste), name: stageLabels(paste).sheet(n), keycap: PRIMARY_KEYCAP, disabled: n === 0,
      tip: n ? sheetButtonTip(n, terminal, paste) : SHEET_NOTHING } };
}

// ── the quiet line (2026-12-08, chartr P-0013; docs/design/Detail.md 12) ──────────────────────────────
// What sits behind the one line at the bottom of ASKED OF YOU, counted by where placeOf draws each item: the
// candidates ("unconfirmed"), the asks below the threshold that placeOf keeps in ASKED OF YOU ("below": the one fold
// they are drawn in since 2026-12-10, Detail.md 19, askList's below), OLDER THAN A DAY ("older"), "deferred" and
// "closed"; and the archive's rows (`archived`: the caller's count, the store's or the rows read: archivedCount).
// {counts, any, words}: any, whether anything is behind it (none: no line); words, quietLineWords (a part with none is
// not said).
export function quietOf(items, { threshold, now = Date.now(), archived = 0 } = {}) {
  const counts = { unconfirmed: 0, below: 0, older: 0, deferred: 0, closed: 0, archived: Math.max(0, Math.floor(Number(archived) || 0)) };
  for (const it of Array.isArray(items) ? items : []) {
    const p = placeOf(it, { threshold, now });
    if (p === "asks") { if (isSuggestion(it, threshold)) counts.below++; }
    else if (p in counts && p !== "archived") counts[p]++;
  }
  return { counts, any: Object.values(counts).some((n) => n > 0), words: quietLineWords(counts) };
}

// ── the archive (retention, 2026-11-19) ──────────────────────────────────
// What housekeeping moved out of store.json (writer.js housekeep): closed items, one JSON line each (the
// item exactly as it was in the store), in files written once and never again. A session's are
// ledgr-data/archive/<sid>/items-<ms>-<rand6>.jsonl (<sid>: spool.js archiveDir, as bin/lib safe_name names
// it); the legacy ledgr-data/archive/<yyyy-mm>.jsonl hold any session's. A turns-*.jsonl file holds turn
// records, not items, and is never read here. The names' shapes are spool.js ARCHIVE_ITEMS and
// ARCHIVE_LEGACY (the writer's own, which it checks a restore event's file against): the caller passes
// them in, since this module stays pure (no herdr).
// When an item was closed (what the archive sorts by, newest first, and the dialog says).
export const closedAtOf = (it) => Number(it?.resolvedAt ?? it?.updatedAt) || 0;

// A file's place in time, by its name's shape (items, legacy: the two patterns): a legacy month file is
// older than every items file (the old housekeeping wrote them before the first items file), a later month
// newer (the names sort by month); items files by their <ms>, then name. null: neither shape.
const fileOrder = (name, items, legacy) => {
  if (items?.test(name)) return [1, Number(/^items-(\d+)-/.exec(name)?.[1]) || 0, name];
  return legacy?.test(name) ? [0, 0, name] : null;
};
const byOrder = (a, b) => a.o[0] - b.o[0] || a.o[1] - b.o[1] || (a.o[2] < b.o[2] ? -1 : a.o[2] > b.o[2] ? 1 : 0);

// An archive file's text as records: {records, skipped}, its lines in order, each an object with a string id
// and an item's direction; a line that is not JSON, or not such an object, counted in `skipped`. What
// archiveRecords reads a file's text with, and what a reading copy keeps per file name (reader.js
// loadArchive: an items file is written once, so it is parsed once).
export function parseArchiveText(text) {
  const records = [];
  let skipped = 0;
  for (const line of String(text ?? "").split("\n")) {
    if (!line.trim()) continue;
    let it;
    try { it = JSON.parse(line); } catch { skipped++; continue; }
    if (!it || typeof it !== "object" || Array.isArray(it) || typeof it.id !== "string" || !it.id
      || (it.direction !== "agent_to_human" && it.direction !== "human_to_agent")) { skipped++; continue; }
    records.push(it);
  }
  return { records, skipped };
}

// The reading rule every reader keeps (the contract of 2026-11-19): an id the store holds wins over any
// archive line (has(id) true: left out); among the lines for one id, the one in the newest file wins, the
// last line of it. files: [{name, text}] (or {name, parsed}: parseArchiveText's result) in any order (a
// session's items files and the legacy month files; a name of neither shape (items, legacy: spool.js
// ARCHIVE_ITEMS, ARCHIVE_LEGACY) is skipped; text null: a file that could not be read). A line that is not JSON, or not an object with a string id and an item's
// direction, is skipped and counted (the result's `skipped`); a line whose anchor.sessionId is not
// sessionId is left out, in every file (a legacy file holds every session's, and two session ids may name
// one folder), as the writer's own read of a restore event leaves it out (spool.js archivedRecord). Returns
// the records newest first (closed last, first: closedAtOf), each a copy of the item with `archiveFile`,
// the name a restore event sends back.
export function archiveRecords(files, { sessionId = null, has = () => false, items = null, legacy = null } = {}) {
  const list = (Array.isArray(files) ? files : []).map((f) => ({ f, o: fileOrder(String(f?.name ?? ""), items, legacy) })).filter((x) => x.o).sort(byOrder);
  const won = new Map();
  let skipped = 0;
  for (const { f } of list) {
    // A file as text, or already parsed (f.parsed: parseArchiveText's result, kept by the reading copy).
    const p = f.parsed && Array.isArray(f.parsed.records) ? f.parsed : typeof f.text === "string" ? parseArchiveText(f.text) : null;
    if (!p) continue;
    skipped += Number(p.skipped) || 0;
    for (const it of p.records) {
      // Another session's line, or one naming none: the writer would not restore it from this file.
      if (sessionId && it.anchor?.sessionId !== sessionId) continue;
      won.set(it.id, { ...it, archiveFile: f.name });
    }
  }
  const out = [...won.values()].filter((r) => !has(r.id))
    .sort((a, b) => closedAtOf(b) - closedAtOf(a) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  out.skipped = skipped;
  return out;
}

// The Closed fold's last line counts (panel.js): the archived rows once read (the store's ids left out,
// the legacy month files' rows included, which no count holds), else the store's count for the session
// (session.archived; absent: 0), also when nothing could be read (the line stays, and says so below it).
export function archivedCount(count, list = null) {
  if (Array.isArray(list) && list.length) return list.length;
  return Math.max(0, Math.floor(Number(count) || 0));
}

// ── the panel's lanes as sequences (the dialog's previous and next, 2026-11-11) ──
// The record ids of the lane x is drawn in, in the order panel.js draws them (body, pinsLane,
// suggestions), whatever is folded there: the asks lane as one flat list (2026-12-10, Detail.md 19: askList's listed,
// the cards first, then the rest, the newest turn first in each), and an ask below the threshold the one fold its kind
// is drawn in ("below": askList's below, the newest turn first); YOUR QUESTIONS newest first; the
// session's branches newest first (a refused or failed one an hour old is not drawn); a session's pins
// newest first, the archived ones apart; the OLDER THAN A DAY, DEFERRED and CLOSED folds, asks and
// questions together, the most recently changed first. Which lane an item is in is placeOf's (Asks.md 7.1). Child questions are in YOUR QUESTIONS only. An
// archived record (archiveFile, retention 2026-11-19): the Closed fold's archived rows, as read (opts.archive,
// archiveRecords' order: newest first; without it, the record alone). A candidate (unconfirmed, 2026-12-07):
// the session's candidates in the fold's order (candidatesOf); a lapsed one is closed.
// {lane, ids}: lane "asks", "below", "mine", "branches", "pins", "archived", "older", "deferred", "unconfirmed",
// "closed", "archive", or null (nothing to step through). opts: {threshold, now, archive}.
export function laneOf(store, kind, x, { threshold, now = Date.now(), archive = null } = {}) {
  if (!store || !x) return { lane: null, ids: [] };
  const k = rowKind(x, kind);
  const ids = (list) => list.map((r) => r.id);
  if (x.archiveFile && (k === "ask" || k === "question")) return { lane: "archive", ids: ids(Array.isArray(archive) && archive.some((r) => r?.id === x.id) ? archive : [x]) };
  if (k === "pin") {
    const archived = x.status === "archived";
    return { lane: archived ? "archived" : "pins", ids: ids(store.pinsIn(x.sessionId, { archived })) };
  }
  if (k === "branch") {
    const shown = (b) => b.id === x.id || !((b.status === "refused" || b.status === "failed") && now - (b.updatedAt ?? b.createdAt ?? 0) > HOUR);
    return { lane: "branches", ids: ids(store.branchesOf(x.parentSessionId).filter(shown)) };
  }
  const items = store.itemsOf(x.anchor?.sessionId);
  // Where each item is drawn (placeOf, Asks.md 7.1: the lanes' one age rule); an item's lane is its place's.
  const at = { threshold, now }, place = placeOf(x, at), inPlace = (p) => items.filter((it) => placeOf(it, at) === p);
  const changed = (a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0);
  if (place === "older" || place === "deferred" || place === "closed") return { lane: place, ids: ids(inPlace(place).sort(changed)) };
  if (place === "unconfirmed") return { lane: "unconfirmed", ids: ids(candidatesOf(items)) };
  if (place === "mine") return { lane: "mine", ids: ids(inPlace("mine").sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0))) };
  const { listed, below } = askList(inPlace("asks"), threshold);
  return isSuggestion(x, threshold) ? { lane: "below", ids: ids(below) } : { lane: "asks", ids: ids(listed) };
}

// Where id stands in a lane's ids: {at, of, prev, next} (at counts from 1; prev and next null at the
// ends: no wrap). An id not in the list: at 0, no neighbours.
export function neighbors(ids, id) {
  const list = Array.isArray(ids) ? ids : [], i = list.indexOf(id);
  if (i < 0) return { at: 0, of: list.length, prev: null, next: null };
  return { at: i + 1, of: list.length, prev: i > 0 ? list[i - 1] : null, next: i < list.length - 1 ? list[i + 1] : null };
}

// ── cold sessions (retention Phase 2, 2026-11-19) ────────────────────────
// A session nobody touched for retention.coldDays keeps only its record in store.json (a stub: the record as
// it was, plus `cold` {file, at, n, fault?}); its items and turn records are in ledgr-data/cold/<file>, one
// JSON document {ledgr: "ledgr-cold", v: 1, sessionId, at, session, items, turns, n}, written once by the
// writer. A reading copy reads it when the session is shown (reader.js wantCold) and merges it into its own
// store (store.js mergeCold), never bringing the session back itself: the first act on it does, at the writer.
// A cold file's text, checked as the writer's thaw checks it before anything of it is shown (store.js
// coldRecordError, the one check thaw and mergeCold make too): {record} or {error} (in words). sid: the session
// it must hold; file: the name read; named: the file the session's stub names now (when given, they must
// agree). Pure.
export function parseCold(text, sid, file = null, named = null) {
  if (typeof text !== "string" || !text.trim()) return { error: "the file is empty" };
  let r;
  try { r = JSON.parse(text); } catch { return { error: "the file is not JSON" }; }
  const bad = coldRecordError(r, sid);
  if (bad) return { error: bad };
  if (named !== null && named !== undefined && file !== named) return { error: "the session names another file now" };
  return { record: r };
}

// When a session was last touched (the idle clock: store.js touchedAt, which a stub carries forward), in ms;
// without it, the latest of the record's own times. Never seenAt: looking at a session does not move it.
export function touchedOf(store, s) {
  if (!s) return 0;
  if (typeof store?.touchedAt === "function") { const v = Number(store.touchedAt(s.sessionId)); if (Number.isFinite(v) && v > 0) return v; }
  return Math.max(0, ...[s.touchedAt, s.updatedAt, s.thawedAt, s.promptAt, s.lastStopAt].map((v) => Number(v) || 0));
}

// An item's one line: its text's first line; a bookmark (no text), the first line of its quote in quotes.
function itemText(it) {
  if (it.kind === "bookmark" || !squash(it.text)) {
    const q = firstLine(it.anchor?.quote);
    if (q) return `“${q}”`;
  }
  return firstLine(it.text);
}

// The cursor after a key (1.7): delta ±1, ±8, "home" or "end" over the entry keys in drawing order.
// From no cursor (or one no longer listed), down goes to the first entry and up to the last; it stops
// at both ends. No entries: null.
export function moveCursor(keys, cursor, delta) {
  const list = Array.isArray(keys) ? keys : [];
  if (!list.length) return null;
  if (delta === "home") return list[0];
  if (delta === "end") return list[list.length - 1];
  const d = Number(delta) || 0;
  const i = cursor == null ? -1 : list.indexOf(cursor);
  if (i < 0) return d < 0 ? list[list.length - 1] : list[0];
  return list[Math.max(0, Math.min(list.length - 1, i + d))];
}

// The cursor after a render (1.7): a key still listed stays, wherever it moved; a key that left goes to
// the entry that followed it (the first of those still listed), else to the one before it; nothing
// left, or a cursor that was never listed: null.
export function keepPlace(prevKeys, keys, cursor) {
  if (cursor == null) return null;
  const now = Array.isArray(keys) ? keys : [], prev = Array.isArray(prevKeys) ? prevKeys : [];
  if (now.includes(cursor)) return cursor;
  const here = new Set(now), i = prev.indexOf(cursor);
  if (i < 0) return null;
  for (let j = i + 1; j < prev.length; j++) if (here.has(prev[j])) return prev[j];
  for (let j = i - 1; j >= 0; j--) if (here.has(prev[j])) return prev[j];
  return null;
}
