// ledgr panel (spec 6): a layout block, props {view: "panel"}, by default a child of the right-hand
// `panel-body` stack (config.json ui.panel says where; config.js panelPlace).
// A reader (reader.js Reader, which this class extends): it loads ledgr-data/store.json and follows it
// with watchFolder. The writer (spool ingest, store.json, chips) runs in an always-shown host copy
// (writer.js: the ledgr host block, or an overlay's tab bar); every act here (resolve, promote, draft,
// seen, retry, clear, the pin events) is posted as a spool event. Only when no host writer answers does
// this copy run a fallback Writer. localStorage holds UI prefs only.
// It follows the focused agent's session unless held (the header's hold control, 2026-11-07: it was
// "pinned" before pins existed; localStorage keeps the key "pinned"); lanes: pins, your questions
// (parked human asks, then the session's branches) and asks of you (agent asks, one flat list since 2026-12-10:
// docs/design/Detail.md 19; grouped by turn before, which folded the older turns' open asks out of sight).
// The list and the detail dialog (2026-11-10, docs/design/Detail.md 1): one line per item, pin or
// branch (listing.js rowModel: glyph, handle, one pill, the text's first line, a state word). Done (on
// the hovered row and the cursor row; Promote on a row below the threshold and on a candidate) is the only
// button on a row. An ask of ASKED OF YOU (2026-12-08, chartr P-0011: askRow) shows its request alone, a
// card when it blocks, one line otherwise, with a tick when it is answered and, when the list holds asks of more
// than one turn, a small dim tag naming its turn; its words are in its tooltip. The
// list is for orienting: nothing is answered or pasted from a row. A click on a row, or Enter on it, opens the detail dialog
// (detail.js, its own copy of ledgr: openOverlay with {view: "detail", …}), which shows the item whole,
// its text selectable, with every action the expanded rows had: answering, Branch… and the manifest,
// Conclude… and Paste into trunk, the pins' Ask here…, Note, Archive, Delete. When the dialog closes,
// its record in shared("ledgr.detail") brings the cursor back to that row, its last words to the
// status line and its typed answers to the rows, and gives the keyboard back to the list (or leaves it
// in the pane a message was pasted into). Keyboard: a click gives the list the keyboard (so does the
// unbound ledgr.focus-list); ↑ ↓, PageUp/PageDown, Home/End move a cursor over every line a click acts
// on, Enter does what its click does, Space checks a pin, Esc clears the cursor.
// Phase 2 and 3 (branches, the confluence) live in the dialog: the panel lists a session's branches
// under its questions (one line each, with their live word from Herdr), and ledgr.branch, conclude,
// ask-conclusion, copy-confluence and close-branch open the dialog in that state. The session menu
// nests branch sessions under their parent and offers Forget for sessions whose terminal is gone.
// The paste block (2026-12-08, chartr P-0013; docs/design/Detail.md 12; one for the list since 2026-12-10, section
// 19) under the list's asks: a thin bar (how many of the cards and lines are answered, said by its tooltip and name)
// and the dialog rail's own button, "Paste N" with its keycap, which stages one answer sheet of every answer
// waiting, whatever its turn, through Reader.stage (the clipboard, the pane focused, `terminal.paste` once Herdr
// reports that pane focused; never Enter); no words beside it. ⌘Enter while the list holds the keyboard does the
// same. ui.pasteIntoPrompt false: "Copy N", clipboard plus focus only (words.js stageLabels).
// Severity: asks below extract.threshold (config.json; set in the settings dialog, the one place since chartr
// P-0013) sit, uncounted, in one folded "below threshold (N)" line behind the quiet line (each turn's group ended
// with one before 2026-12-10), each with Promote. The list (listing.js askList): the cards first (each a blocking
// ask with its ◆), then the rest, the newest turn first in each; nothing folds by turn.
// A closed row's state word says who closed it when it was not the person's Done: its branch, the
// agent (resolve_asks), or "answered by you" (the answer took at the next turn's end).
// Motion (ui.animations): only on state transitions, found by comparing the classes of the store's
// items before and after a change (observe): a row entering its lane fades and slides in under a
// highlight that decays over about a second; a row leaving (resolved, dismissed, deferred) fades,
// and collapses when its height is known; an answered ask glows in `done`; a new suggestion lights its
// fold line (the quiet line while that is closed). All of it native (`transition`): no timer redraws, and an idle panel does not render
// (ledgr.render-stats counts renders).
// Spaces (2026-11-07): the session menu's first row turns ledgr off (or on) in the focused pane's space
// (config.json spaces.disabled, setSpaceOff). Where it is off, the panel shows "ledgr is off in this
// space" with the switch instead of that session's lanes (offState); a session picked in another space
// (held, or from the menu) still shows. Items are kept, only hidden.
// Clear N (2026-11-07): the YOUR QUESTIONS head clears the shown session's open and deferred parked
// questions in two clicks (one `clear_questions` event); branched and rejoin_pending ones stay, the rest
// go to Closed as "cleared", each reopenable from its dialog.
// Pins (2026-11-07, docs/design/Pins.md 4): the PINS lane, above YOUR QUESTIONS, lists the shown
// session's pins (passages kept verbatim with ⌘J, ⌘S), newest first, five then "N more", archived ones
// behind "archived (N)". Its head holds a search box over every session's pins (store.js searchPins, in
// memory: nothing is read or posted while typing). Checkboxes gather pins from any session into a
// selection (pinSel, at most LIMITS.pinsPerQuestion); Ask about these… opens the capture box in pins
// mode (props.pins, props.then); a pin's dialog carries the selection when the pin is in it.
// The archive (retention, 2026-11-19): closed asks and questions past retention_days leave store.json for
// ledgr-data/archive/ (the writer's housekeeping); the CLOSED fold ends with "archived (N) · show" (N: the
// store's count for the session until the archive is read). Shown, the rows are read back (Reader
// loadArchive) and listed below it, state word "archived", dim, no quick action; the cursor and the list's
// keys work on them as on any row, and a click or Enter opens the dialog read-only on the record
// (props.archived: its file), whose one action is Reopen.
// Cold sessions (retention Phase 2, 2026-11-19): a session nobody touched for retention.coldDays keeps only its
// record in store.json (a stub with its counts) and its items in ledgr-data/cold/. The session menu lists such
// sessions under a folded "OLDER SESSIONS (N)" at its bottom (counts from the stub, store.js countsOf; "idle
// 9 d"; "can't read" when the writer cannot read the file). Shown, its file is read (Reader wantCold, from a
// timer) and merged into this copy's store, never the fallback writer's (viewStore shows a clone then), so its
// lanes show as usual; meanwhile one line says so, and a read that failed says why with Try again. When the
// writer cannot read it (s.cold.fault): its words, the events it keeps, Try again, Use without its older items
// (two clicks: cold_reset) and Forget. Showing one never brings it back (its `seen` is the one act the writer
// applies to the stub alone); the first other act on it does, at the writer. The header marks it with a dim
// "older" pill; the status line names a session the writer cannot read, and its view names the session's other
// files in cold/ (Reader coldOthers), one of which may hold what is missing.
// Candidates (2026-12-07, docs/design/Asks.md 7.2, 7.3): what ledgr's extractor read in the agent's prose and
// the agent did not declare is `unconfirmed`, never counted, and in no lane: one folded line, "unconfirmed (N)"
// (per session, closed by default: uncOpen; its cursor key `unc`; the command `unconfirmed`), lit once when a
// new one arrives; open, its rows (listing.js candidatesOf), each with Promote and Done. One that lapsed (closed
// as not confirmed when the next turn ended) is in CLOSED.
// The quiet line (2026-12-08, chartr P-0013; Detail.md 12): everything quiet is behind one closed line at the
// bottom of ASKED OF YOU, its words what is there ("1 unconfirmed · 3 closed", listing.js quietOf), a chevron at
// its right (its cursor key `quiet`, the command `quiet`). Open, the folds the footer held before, each a line of
// its own with today's rows and actions: "unconfirmed (N)", "below threshold (N)" (since 2026-12-10, Detail.md 19:
// the asks below the threshold, which each turn's group folded before), "older than a day (N)", "deferred (N)",
// "closed (N)" with its archived rows; only the parts that hold something. It stands in place of the footer.
import { div, svg } from "gpui-kit";
import { v_flex, h_flex, InputState, Input, ScrollHandle } from "gpui-base";
import { theme, props, shared, setShared, focused, run, openOverlay, closeOverlay, agents, panes, spaces, home } from "herdr";
import * as fs from "fs/promises";
import { randomUUID } from "crypto";
import { FORCE_DEMO, LIMITS, loadConfig, dataDir, agentLabel, panelPlace, panelShown, handoffOf, HANDOFF_WORDS, spaceOff, withSpaceOff, terminalSpace, textScaleOf, withScale } from "./config.js";
import { Store, isAgentAsk, isHuman, isClosed, isSuggestion, isBlocking, thresholdOf, LEVELS } from "./store.js";
import { Writer, writerClaim, claimStuck, engineDrift, fallbackDead, writerWanted, TAKEOVER_STUCK_MS, PASS_STUCK_MS, WRITER_CHECK_MS } from "./writer.js";
import { isLive } from "./nav.js";
import { demoData, DEMO_SESSION } from "./fixtures.js";
import { THRESHOLD_WORDS, itemWords as H, paneWords as P, sessionWords, stageLabels, clearLabel, clearConfirm, clearedWords, OFF_HERE, spaceToggleWords, handleWords,
  pinsWords, PINS_EMPTY, pinsSearchEmpty, pinsSelectedWords, askAboutPinsWords, pinNameWords, pinLabel, writerHealthWords, NO_WRITER,
  archivedLineWords, ARCHIVED_LINE_TIP, ARCHIVE_READING, archiveEmptyWords, archiveFailedWords,
  olderSessionsWords, idleWords, olderPillTip, coldLoadingWords, coldErrorWords, coldFaultWords, COLD_RETRY, COLD_RESET, coldResetConfirm, coldLostWords,
  coldFaultsLine, coldWaitWords, coldUnreadWords, UNCONFIRMED_TIP, unconfirmedLineWords, unconfirmedPromoteTip, unconfirmedNoAnswerWords,
  DEMO_PILL, DEMO_LEAVE_PILL, DEMO_LEAVE_TIP, DEMO_ENTER, DEMO_ENTER_FORCED, FRAME_WORDS, QUIET_TIP, QUIET_FOLD_TIPS, quietFoldWords } from "./words.js";
import { loadAdapters, adapterOf, asksMode } from "./adapters.js";
import { thenRequest, thenStale } from "./pinning.js";
import { Reader, ARCHIVE_RETRY_MS, COLD_ARM_MS } from "./reader.js";
import { rowModel, entryKey, moveCursor, keepPlace, ROW, archivedCount, touchedOf, candidatesOf, promoteLevel, isUnconfirmed, placeOf, laneOf, sheetModel, quietOf,
  askList, manyTurns } from "./listing.js";
import { detailSpec, settingsSpec, railOf } from "./detailing.js";
import { icon as frameIcon, iconButton, withAlpha, shareBar, primaryButton } from "./views.js";

const ICON = (n) => `mods/workspace-chrome/${n}.svg`;
// The panel's one indent: a child question's row (under the ask it is about) hangs here, the status
// glyph's width plus its gap.
const IND = 18;
const squash = (s) => String(s ?? "").replace(/\s+/g, " ").trim();
const HOUR = 3600e3;
// The three thresholds in words (words.js THRESHOLD_WORDS: the settings dialog names them alike), as the
// "below threshold (N)" line's tooltip and the `threshold:` command's words say them.
const TH_WORDS = THRESHOLD_WORDS;
const DONE_TIP = "Done: you did or decided it";
// How long Clear N waits for its second click.
const CLEAR_ARM_MS = 4000;
// The PINS lane shows this many open pins before "N more".
const PINS_SHOWN = 5;
const obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});
// The list's keys (docs/design/Detail.md 1.6), as GPUI spells e.keystroke. ↑ ↓ and PageUp/PageDown also
// reach the list from the pins search box; the others act only while the list itself has the keyboard.
const LIST_KEYS = new Set(["up", "down", "pageup", "pagedown", "home", "end", "enter", "space", "escape"]);
const NAV_KEYS = new Set(["up", "down", "pageup", "pagedown"]);
// Commands every shown copy gets that are not the panel's: the capture box's keys (keys.json mod:ledgr)
// and the detail dialog's own (they need its state). detail:* and conclude-edit:* too (command()). `btw` (⌘Enter)
// is the panel's too since chartr P-0013, only while the list holds the keyboard (pasteKey).
const PANEL_IGNORES = new Set(["tab", "backtab", "pin", "submit", "escape", "launch-branch", "branch-split", "branch-agent", "send-to-trunk",
  "detail-next", "detail-prev"]);
// ledgr.demo-detail without a handle opens the dialog on this demo ask (fixtures.js DEMO_DETAIL).
const DEMO_DETAIL_HANDLE = "A15";

export class Panel extends Reader {
  constructor(view, cx) {
    const p = props() ?? {};
    super(cx, { demo: FORCE_DEMO || p.demo === true });
    this.view = view;
    this.panelId = randomUUID();
    this.writer = null;            // a fallback Writer, only when no host writer answers
    // Sessions whose "below threshold (N)" fold, behind the quiet line, is open (closed by default; one per session
    // since 2026-12-10, Detail.md 19: a turn group's until then).
    this.sugOpen = new Set();
    this.uncOpen = new Set();      // sessions whose "unconfirmed (N)" line is open (closed by default)
    // The folds behind the quiet line (chartr P-0013): each open or closed by the person, every session, as the
    // footer's were; the quiet line itself the same (closed by default), save where it opens on its own (quietShown).
    this.folds = { older: false, deferred: false, closed: false };
    this.quiet = false;
    this.quietShut = new Set();    // sessions whose quiet line opens on its own (olderAuto) that the person shut
    // Lane folds are the person's alone: changed only by a click (or the fold-* commands), kept
    // across reloads. ui.foldAsksWhileWorking brings back the Phase 1 auto-fold (asksOpen).
    this.collapsed = { pins: false, asks: false, mine: false };
    try {
      const saved = JSON.parse(localStorage.getItem("lanes") || "{}");
      for (const k of ["pins", "asks", "mine"]) if (typeof saved?.[k] === "boolean") this.collapsed[k] = saved[k];
    } catch { /* defaults */ }
    this.forgetAsk = null;         // session id awaiting a second click on Forget
    this.clearAsk = null;          // {sid, at}: Clear N armed, awaiting its second click
    this.clearing = null;          // {sid, evId, at, n}: a clear_questions event not yet in store.json
    this.demoOff = false;          // demo only: draw the "ledgr is off in this space" state
    this.menu = false;
    this.seenSent = new Map();
    this.override = null;
    this.last = null;
    this.wasShown = false;
    this.checkedAt = 0;
    // Motion state (observe): `fx` id -> {kind: enter|answered|sug, at, k, phase}; `ghosts` id -> {item
    // (as it was), at, h, phase} for rows that just left a lane; `rowH` id -> {h, at}, a row's height
    // from the pointer passing over it (so a row the person closes can collapse).
    this.fx = new Map();
    this.ghosts = new Map();
    this.rowH = new Map();
    // A blocking ask's card (askRow, 2026-12-08): its request's two measures by item id ({box, text}: noteCut), so a
    // request taller than two lines is drawn cut with a "…" (rowCut).
    this.cutFit = new Map();
    this.prevCls = null;           // id -> {c, status, sid, turn} as last observed; null: record only
    this.obsVer = undefined;
    this.renders = 0;
    // The list's keyboard (docs/design/Detail.md 1.6-1.9): its focus handle (the root tracks it), the
    // scroll handle of `ledgr-list` (the cursor row revealed), the cursor (an entry key, per session, in
    // memory), the entries of the last render ({key, index among ledgr-list's children, enter, space}),
    // the hovered row (its Done), the dialog this copy opened (its overlay id), the overlay ids it closed
    // to open another (their closed records move nothing), and the newest closed record handled.
    this.keys = cx.focus_handle();
    this.listScroll = ScrollHandle.new();
    this.cursor = null;
    this.cursorSid = null;
    this.pendingCursor = null;
    this.entries = [];
    this.entryKeys = [];
    this.entrySeen = new Set();
    this.listFocused = false;
    this.hoverKey = null;
    this.openKey = null;
    this.detailId = null;
    this.replaced = new Set();
    this.closedAt = Number(shared("ledgr.detail")?.closed?.at) || 0;
    this.ctx = { threshold: "needed", now: Date.now(), here: null, store: null, branchLive: (b) => this.branchLive(b) };
    // Pins (docs/design/Pins.md 4): the selection (pin ids, any session; in memory only: the overlay's
    // and the panel's localStorage are separate files), "N more" and "archived (N)" open, the search (its
    // InputState is made here, never in render; Enter opens the cursor's pin, else the first result),
    // its "archived too" and "this session only" toggles, and a focus request's `then` waiting for its
    // question ({item, then, at, pins}).
    this.pinSel = new Set();
    this.pinsMore = false;
    this.pinsArch = false;
    this.pinQuery = "";
    this.pinArchToo = false;
    this.pinHereOnly = false;
    this.thenReq = null;
    // The archive (retention, 2026-11-19): the sessions whose archived rows are shown under CLOSED (per
    // session, in memory, as the other folds), and each session's rows as read: {list, count, loading, error}
    // (count: session.archived when the read started; list null until the first read ends).
    this.archShown = new Set();
    this.archRows = new Map();
    // Cold sessions (retention Phase 2): the session menu's OLDER SESSIONS fold (null: open while the shown
    // session is one of them; a click decides from then on), and the fallback writer's store as shown with
    // cold records merged ({text, gen, st}: a clone, never the writer's own; viewStore).
    this.olderOpen = null;
    this.coldClone = null;
    // Cold sessions whose OLDER THAN A DAY fold the person shut (it opens on its own for them: foldOpen).
    this.olderShut = new Set();
    // A command that named an item of a cold session not read here yet ({sid, c, at}: coldWait), run once its
    // items are merged (onCold).
    this.coldThen = null;
    this.pinSearch = InputState.new({ placeholder: "Search pins, every session" });
    this.pinSearch.on("change", (_e, cx) => { this.pinQuery = this.pinSearch.value(); cx.notify(); });
    this.pinSearch.on("submit", (_e, cx) => { this.searchSubmit(cx); cx.notify(); });
    // The header's hold: the panel stays on one session instead of following the focused pane.
    try { this.held = localStorage.getItem("pinned") || null; } catch { this.held = null; }
    // A focus request older than this copy is not a request to it.
    this.focusAt = Number(shared("ledgr.focus")?.at) || 0;
    if (this.demo) this.enterDemo();
    if (!FORCE_DEMO) cx.spawn(async (cx) => this.start(cx));
    cx.timer.every(60000, (cx) => this.tick(cx));
  }

  // ── reader lifecycle ─────────────────────────────────────────────────
  // The panel reads ledgr-data/store.json and follows it with watchFolder (Reader); the writer is a
  // host copy (writer.js). If none answers a ping within 4 s, this copy runs a fallback writer, and
  // hands the role back as soon as a host writer claims it.
  async start(cx) {
    if (!(await this.startReading(cx))) return;   // herdr-app check: no ping, no fallback writer
    this.adapters = await loadAdapters();
    try { localStorage.removeItem("store"); } catch { /* the pre-store.json cache, unused now */ }
    this.checkWriter(cx);
    const drift = await engineDrift();
    if (drift.length) {
      const warn = this.flash = `An engine copy differs from mods/ledgr/ (${drift.join(", ")}): run install.sh again so every writer runs the same code.`;
      // install.sh syncs mods/ledgr (which reloads this copy) a moment before it copies the engine
      // into a host's ledgr/ folder: look once more before keeping the warning.
      cx.timer.after(5000, (cx) => cx.spawn(async (cx) => {
        if (this.flash === warn && !(await engineDrift()).length) { this.flash = ""; cx.notify(); }
      }));
    }
    cx.notify();
  }

  fallback() { return Boolean(this.writer?.amWriter()); }

  viewStore() {
    if (this.demo && this.demoStore) return this.demoStore;
    if (!this.fallback()) return this.live;
    return this.fallbackView() ?? this.writer.live;
  }

  // The fallback writer's store as this panel shows it (retention Phase 2, the contract's risk 3): the writer's
  // own while none of its cold sessions has a record read here; else a clone made from the text the writer
  // last saved or read (writer.storeText), the records merged into it (Reader mergeColdAll) and the typed
  // answers on top, rebuilt when that text or the records change. Never a merge into writer.live: the writer
  // saves that store, and a merged session would be saved mixed (items beside its stub).
  fallbackView() {
    const w = this.writer, text = w?.storeText, live = w?.live;
    if (typeof text !== "string" || !live || typeof live.coldSessions !== "function") { this.coldClone = null; return null; }
    const want = live.coldSessions().some((sid) => { const c = live.d.sessions[sid]?.cold; const e = c && !c.fault ? this.coldCache.get(c.file) : null; return Boolean(e?.record); });
    if (!want) { this.coldClone = null; return null; }
    const k = this.coldClone;
    if (k && k.text === text && k.gen === this.coldGen) { k.st.threshold = live.threshold; return k.st; }
    let st;
    try { st = Store.fromText(text); } catch { this.coldClone = null; return null; }
    st.threshold = live.threshold;
    st.maxDepth = live.maxDepth;
    st.spacesOff = live.spacesOff;
    this.dropColdUnnamed(st);
    this.mergeColdAll(st);
    for (const [id, v] of this.drafts) { const it = st.item(id); if (it && !(it.draft === v.text && v.sent)) it.draft = v.text; }
    this.coldClone = { text, gen: this.coldGen, st };
    return st;
  }

  // A cold record was merged (Reader coldLoaded): rows that appear are not a motion. A command kept for that
  // session's items (coldWait) runs now, when the session is still the one shown and it was given less than a
  // minute ago; a file that could not be read leaves it (the panel's lines say why, with Try again).
  onCold(cx) {
    this.prevCls = null;
    this.obsVer = undefined;
    const w = this.coldThen;
    if (!w) return;
    const st = this.viewStore(), c = this.coldOf(w.sid, st);
    if (c && c.state === "loading") return;
    this.coldThen = null;
    if (this.flash === coldWaitWords(w.h)) this.flash = "";
    if (c && c.state !== "ok") return;
    if (Date.now() - w.at > 60000 || this.current(st) !== w.sid || !cx?.timer) return;
    cx.timer.after(0, (cx) => { this.command(w.c, cx); cx.notify(); });
  }

  // A command that names an item of the shown session by its handle (open:, cursor:, go:, whole:, menu:,
  // ask-here:, act:, pick:, copy-answer:) while that session is cold and its items are not in the shown store
  // yet (retention Phase 2): rather than "No A3 in this session", its file is read (Reader wantCold) and the
  // command kept, to run once the items are merged (onCold); when the writer cannot read the file, why. A pin's
  // or a branch's handle needs no file (both stay in the store). True when it took the command.
  coldWait(c, cx) {
    const m = /^(open|cursor|go|whole|menu|ask-here|act|pick|copy-answer):\[?([AQ]\d+)\]?(?::|$)/i.exec(c);
    if (!m) return false;
    const st = this.viewStore(), sid = this.current(st), s = sid ? st.d.sessions[sid] : null;
    const cold = s ? this.coldShown(st, s) : null, h = m[2].toUpperCase();
    if (!cold || st.byHandle(sid, h)) return false;
    if (cold.state === "fault") { this.flash = coldUnreadWords(h); return true; }
    this.coldThen = { sid, c, h, at: Date.now() };
    this.flash = coldWaitWords(h);
    this.wantCold(sid, cx, { force: cold.state === "error" });
    return true;
  }

  // The shown session is cold and its items are not in the shown store yet (its file being read, unreadable
  // here, or unreadable by the writer): Reader coldOf's record, else null.
  coldShown(st, s) {
    const c = s ? this.coldOf(s.sessionId, st) : null;
    return c && c.state !== "ok" ? c : null;
  }

  // config.json changed (Reader.watchStore): the fallback writer follows it, and a new threshold moves
  // rows between lanes, which is not a motion.
  onConfig(_cx) {
    if (this.fallback()) this.writer.applyConfig(this.cfg);
    this.prevCls = null;
    this.obsVer = undefined;
  }

  // Ask whether a host writer is alive (it re-claims on a newer ping); none in 4 s: fallback. A host
  // that answers but whose claim has not moved for TAKEOVER_STUCK_MS (writer.js claimStuck: alive, not
  // applying, and its own watchdog did not restart it) counts as none. A fallback of this panel's that is
  // neither writing, starting nor backing off (writer.js fallbackDead: its start threw, or its watchdog gave
  // a start up while another copy held the role) is retired and replaced; a live one is kept. Run at the
  // panel's start, when it is shown again, and from render whenever the claim is gone or stuck
  // (writerWanted, at most every WRITER_CHECK_MS).
  checkWriter(cx) {
    if (FORCE_DEMO || this.fallback() || !this.inApp) return;
    const at = Date.now();
    this.checkedAt = at;
    setShared("ledgr.ping", { at, id: this.panelId });
    cx.timer.after(4000, (cx) => {
      const w = writerClaim();
      if (w && w.by !== "panel" && Number(w.at) >= at && claimStuck(w) <= TAKEOVER_STUCK_MS) { this.writerNote = null; cx.notify(); return; }
      if (this.writer && !this.writer.retired && !fallbackDead(this.writer)) return;
      this.writer?.retire();
      this.writer = new Writer("panel");
      this.writerNote = "No host writer answered: this panel is ingesting (fallback writer). Add the ledgr host block to the layout for live chips.";
      cx.spawn(async (cx) => { await this.writer.start(cx); cx.notify(); });
    });
  }

  // The fallback writer's tick whenever it is there and not retired, not only while it writes: its
  // watchdog must run while it restarts or backs off (2026-11-19 review). Not the writer: this copy reads.
  tick(cx) {
    if (FORCE_DEMO) return;
    if (this.writer && !this.writer.retired) {
      this.writer.tick(cx);
      if (this.writer.amWriter()) return;
    }
    this.tickRead(cx);
  }

  // ── commands (`herdr-app do ledgr.<command>`, shown copies only) ────
  // Every command reaches every shown copy, the detail dialog's too (docs/design/Detail.md 1.10): the
  // panel leaves the capture box's keys and the dialog's own commands alone, and hands an item's actions
  // to the dialog: it opens the dialog on that item in a state, or, when the dialog is already open on
  // it, leaves the command to the dialog.
  command(c, cx) {
    if (PANEL_IGNORES.has(c) || c.startsWith("detail:") || c.startsWith("conclude-edit:") || c.startsWith("settings:")) return;
    // An item of a cold session this copy has not read yet: read first, then the command (coldWait).
    if (this.coldWait(c, cx)) return;
    if (c === "demo") {
      if (this.demo && !FORCE_DEMO) this.leaveDemo(cx);
      else this.enterDemo();
    }
    else if (c === "capture") run("mod.open", { name: "ledgr" });
    // The settings dialog (settings.js), as the header's gear opens it; demo-settings: with the defaults
    // and sample spaces, nothing saved (the panel's own demo is left as it is).
    else if (c === "settings") this.openSettings(this.demo, cx);
    else if (c === "demo-settings") this.openSettings(true, cx);
    else if (c === "rescan") { if (this.fallback()) this.writer.tick(cx); else cx.spawn(async (cx) => { await this.reload(); cx.notify(); }); }
    else if (c === "check-writer") this.checkWriter(cx);
    // Rows no longer open in place.
    else if (c === "expand-all" || c === "expand-branches") this.flash = "Rows open in the detail dialog: ledgr.open:<handle>";
    // The Branch confirmation on the newest open parked question of the shown session, in its dialog.
    else if (c === "branch") {
      const st = this.viewStore(), sid = this.current(st), s = sid ? st.d.sessions[sid] : null;
      const it = s ? st.itemsOf(sid).filter((x) => isHuman(x) && !isClosed(x)).sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0))[0] : null;
      if (it) this.openDetail("question", it.id, sid, { open: "confirm" }, cx); else this.flash = "No open parked question to branch from in this session.";
    }
    // Phase 3, on the newest branch of the shown session that fits: its dialog, in that state (Conclude…,
    // Ask for a conclusion, Paste confluence again, Close branch armed). The dialog already open on that
    // branch does it itself (close-branch twice: arm, then end).
    else if (c === "conclude" || c === "ask-conclusion" || c === "copy-confluence" || c === "close-branch") {
      const st = this.viewStore(), sid = this.current(st), brs = sid ? st.branchesOf(sid) : [];
      const [fits, open, none] = {
        "conclude": [(b) => this.canConclude(st, b), "conclude", "No branch to conclude in this session."],
        "ask-conclusion": [(b) => this.canConclude(st, b) && Boolean(b.terminal), "ask-conclusion", "No running branch to ask in this session."],
        "copy-confluence": [(b) => b.status === "concluded", "again", "No staged confluence in this session."],
        "close-branch": [(b) => b.status === "rejoined" && !b.closedAt, "close", "No rejoined branch to close in this session."],
      }[c];
      const br = brs.find(fits);
      if (!br) this.flash = none;
      else if (!this.detailOn(br.id)) this.openDetail("branch", br.id, sid, { open }, cx);
    }
    // `copy-answers`: what the list's paste block pastes, every answer waiting whatever its turn (the newest turn's with
    // a typed answer until 2026-12-10, Detail.md 19).
    else if (c === "copy-answers") {
      const st = this.viewStore(), sid = this.current(st), s = sid ? st.d.sessions[sid] : null;
      if (s && this.answersWaiting(st, sid)) this.copyAnswers(s, null, cx); else this.flash = "No typed answers in this session.";
    }
    else if (c === "sessions") this.menu = !this.menu;
    // `older-sessions`: the session menu open, its OLDER SESSIONS fold opened or closed (as its click).
    else if (c === "older-sessions") { const st = this.viewStore(); this.menu = true; this.olderOpen = !this.olderShown(st, this.current(st)); }
    // `cold-retry`, `cold-reset` (twice: arm, then post): the shown cold session's Try again and Use without its
    // older items, as their clicks.
    else if (c === "cold-retry" || c === "cold-reset") {
      const st = this.viewStore(), sid = this.current(st), s = sid ? st.d.sessions[sid] : null;
      if (!s || !this.coldOf(sid, st)) this.flash = "The shown session is not an older one.";
      else if (c === "cold-retry") this.coldRetry(s, cx);
      else if (!this.coldReset(s, cx)) this.flash = "Use without its older items is for a session the ledgr writer cannot read.";
    }
    // `session:<terminal or session id prefix>`: show that session, as a click in the session menu does.
    else if (c.startsWith("session:")) {
      const k = c.slice("session:".length), st = this.viewStore();
      const s = st.sessionsList().find((x) => x.terminal === k || x.sessionId.startsWith(k));
      if (s) { this.menu = false; this.override = { sid: s.sessionId, terminal: focused()?.terminal ?? null }; } else this.flash = `No session ${k}.`;
    }
    // For scripted looks at the lower lane: fold or unfold a lane.
    else if (c === "fold-mine") this.setCollapsed("mine", !this.collapsed.mine);
    // `archived` (retention, 2026-11-19): CLOSED open, the shown session's archived rows shown or hidden, as
    // its line's click does.
    // Since chartr P-0013 CLOSED is behind the quiet line, which it opens too.
    else if (c === "archived") {
      const st = this.viewStore(), sid = this.current(st);
      if (!sid) this.flash = "No session shown.";
      else { this.folds.closed = true; this.openQuiet(st, st.d.sessions[sid]); if (this.archShown.has(sid)) this.archShown.delete(sid); else this.archShown.add(sid); }
    }
    // `quiet` (chartr P-0013): the quiet line at the bottom of ASKED OF YOU opened or closed, as its click.
    else if (c === "quiet") {
      const st = this.viewStore(), sid = this.current(st);
      if (!sid) this.flash = "No session shown."; else this.toggleQuiet(st, st.d.sessions[sid]);
    }
    // `btw` (keys.json: ⌘Enter): the paste block's keycap, only while the list holds the keyboard (pasteKey).
    else if (c === "btw") this.pasteKey(cx);
    // `pick:<handle>:<n>` posts option n (from 0) of that ask as its answer; `copy-answer:<handle>` pastes its
    // answer alone (Copy answer when ui.pasteIntoPrompt is off), what the row's Paste button did before
    // 2026-12-08. The dialog open on that ask does both.
    else if (c.startsWith("pick:") || c.startsWith("copy-answer:")) {
      const st = this.viewStore(), sid = this.current(st), s = sid ? st.d.sessions[sid] : null;
      const [, h, n] = c.split(":");
      const it = s ? st.byHandle(sid, h) : null;
      if (!it || !isAgentAsk(it)) this.flash = `No ask ${h} in this session.`;
      else if (this.detailOn(it.id)) { /* the dialog does it */ }
      else if (isUnconfirmed(it)) this.flash = unconfirmedNoAnswerWords(it);
      else if (c.startsWith("pick:")) { const o = (it.options ?? [])[Number(n)]; if (o === undefined) this.flash = `${h} has no option ${n}.`; else this.typeDraft(it.id, o, cx); }
      else this.copyAnswer(it, s, cx);
    }
    // `open:<handle>`: the dialog on that item or pin of the shown session (A3, Q2, P4) or branch (its hc
    // name, br-q3-7c1e). `cursor:<handle>`: the list takes the keyboard, its cursor on that row.
    else if (c.startsWith("open:") || c.startsWith("cursor:")) {
      const st = this.viewStore(), sid = this.current(st), h = c.slice(c.indexOf(":") + 1), r = this.resolveHandle(st, sid, h);
      if (!r) this.flash = `No ${h} in this session.`;
      else if (c.startsWith("open:")) this.openDetail(r.kind, r.id, r.sid, r.archived ? { archived: r.archived } : {}, cx);
      else { this.focusList(); this.cursor = entryKey(r.kind, r.id); this.reveal(this.cursor); }
    }
    // `list-key:<up|down|pageup|pagedown|home|end|enter|space|escape>`: the list's keys, for scripted
    // looks (whatever has the keyboard); `focus-list` (no key bound): the list takes the keyboard.
    else if (c.startsWith("list-key:")) {
      const k = c.slice("list-key:".length);
      if (LIST_KEYS.has(k)) this.listKey(k, cx); else this.flash = `No list-key:${k}; one of ${[...LIST_KEYS].join(", ")}.`;
    }
    else if (c === "focus-list") this.focusFirst();
    // `demo-detail[:<handle>]`: the demo (entered if it is off), then the dialog on that demo item.
    else if (c === "demo-detail" || c.startsWith("demo-detail:")) {
      const h = c.startsWith("demo-detail:") ? c.slice("demo-detail:".length) : DEMO_DETAIL_HANDLE;
      if (!this.demo) this.enterDemo();
      const r = this.resolveHandle(this.demoStore, DEMO_SESSION, h);
      if (r) this.openDetail(r.kind, r.id, r.sid, {}, cx); else this.flash = `No ${h} in the demo.`;
    }
    // menu:threshold opened the ASKED OF YOU head's threshold menu; since chartr P-0013 the threshold is set in the
    // settings dialog alone, so it opens Settings. menu:off closed that menu: the panel has none now, so it does nothing.
    else if (c === "menu:threshold") this.openSettings(this.demo, cx);
    else if (c === "menu:off") { /* no menu in the panel */ }
    // go:<handle>, whole:<handle>, menu:<handle>:<defer|more>, ask-here:<Q handle> (a question with pins):
    // the dialog on that item with Go to anchor done, the whole message, that menu open, or Ask here
    // done; the dialog already open on it does it itself.
    else if (/^(go|whole|menu|ask-here):/.test(c)) {
      const [kind, h, which] = c.split(":");
      const st = this.viewStore(), sid = this.current(st), r = this.resolveHandle(st, sid, h);
      const it = r && r.kind !== "pin" && r.kind !== "branch" ? st.item(r.id) : null;
      if (!r) this.flash = `No ${h} in this session.`;
      else if (kind === "ask-here" && (!it || !isHuman(it) || !st.pinsOf(it).length)) this.flash = `No question ${h} with pins in this session.`;
      else if (!this.detailOn(r.id)) this.openDetail(r.kind, r.id, r.sid, { open: kind === "menu" ? (which === "defer" ? "defer" : "more") : kind, archived: r.archived ?? null }, cx);
    }
    else if (c === "fold-asks") { const st = this.viewStore(), sid = this.current(st), s = sid ? st.d.sessions[sid] : null; if (s) this.setAsksOpen(s, !this.asksOpen(s)); }
    // Closes the open dialog and clears the cursor.
    else if (c === "collapse-all") { this.closeDetail(); this.cursor = null; this.flash = ""; }
    // Demo only, for a staged shot: hide-branch:<hc name> (br-q2-a41b) drops that branch from the demo store.
    else if (this.demo && c.startsWith("hide-branch:")) {
      const name = c.slice("hide-branch:".length), st = this.demoStore;
      const id = Object.keys(st.d.branches).find((k) => st.d.branches[k].name === name);
      if (id) { delete st.d.branches[id]; this.bump(); } else this.flash = `No branch ${name} in the demo.`;
    }
    // For scripted checks of the severity and motion paths, the same code as the clicks:
    // act:<handle>:<resolve|dismiss|reopen|promote> on the shown session; suggestions (every
    // "below threshold (N)" line of the shown session, open or fold); demo only: demo-ask:<level>
    // (a new ask on the newest turn), demo-answer:<handle> (as if its answer sheet landed).
    else if (c.startsWith("act:")) {
      const [, h, action] = c.split(":");
      const st = this.viewStore(), sid = this.current(st), it = sid ? st.byHandle(sid, h) : null;
      if (!it || !["resolve", "dismiss", "reopen", "promote"].includes(action)) this.flash = `No ${h} in this session, or not one of resolve, dismiss, reopen, promote.`;
      else this.act(it.id, action, null, cx);
    }
    // threshold:<blocking|needed|optional>: writes config.json, for scripts (the lane head's menu, which made the same
    // choice, left the panel in chartr P-0013: the settings dialog's Threshold row is where a person sets it).
    else if (c.startsWith("threshold:")) { const lv = c.slice("threshold:".length); if (LEVELS.includes(lv)) this.setThreshold(lv, cx); else this.flash = `No threshold ${lv}.`; }
    // `unconfirmed`: the shown session's "unconfirmed (N)" line opened or closed, as its click; opening it opens the
    // quiet line it sits behind (chartr P-0013).
    else if (c === "unconfirmed") {
      const st = this.viewStore(), sid = this.current(st);
      if (!sid) this.flash = "No session shown.";
      else if (this.uncOpen.has(sid)) this.uncOpen.delete(sid); else { this.uncOpen.add(sid); this.openQuiet(st, st.d.sessions[sid]); }
    }
    // `suggestions` (alias `below-threshold`): the shown session's one "below threshold (N)" fold opened or closed, as its
    // click (2026-12-10, Detail.md 19: every turn group's line before); opening it opens the quiet line it sits behind.
    else if (c === "suggestions" || c === "below-threshold") {
      const st = this.viewStore(), sid = this.current(st);
      if (!sid) this.flash = "No session shown.";
      else if (this.sugOpen.has(sid)) this.sugOpen.delete(sid); else { this.sugOpen.add(sid); this.openQuiet(st, st.d.sessions[sid]); }
    }
    // demo-ask:<blocking|needed|optional> is declared (a block: an open ask at that level); demo-ask:unconfirmed
    // is the extractor's guess (a candidate: the "unconfirmed (N)" line lights).
    else if (this.demo && c.startsWith("demo-ask:")) {
      const st = this.demoStore, s = st.d.sessions[DEMO_SESSION], level = c.slice("demo-ask:".length);
      const turn = Math.max(...st.itemsOf(DEMO_SESSION).filter(isAgentAsk).map((it) => it.anchor?.turn ?? 0));
      const n = s.nextHandle.A;
      const text = { blocking: `Send the staging database password (demo ask ${n})`, optional: `Decide whether the agent should also tidy the old migrations (demo ask ${n})` }[level] ?? `Confirm the maintenance window for the cutover (demo ask ${n})`;
      st.apply({ v: 1, id: `demo-${n}`, type: "asks", at: Date.now(), terminal: s.terminal, session_id: DEMO_SESSION, turn, source: level === "unconfirmed" ? "model" : "block",
        asks: [{ text, kind: level === "blocking" ? "provide" : "confirm", level: ["blocking", "needed", "optional"].includes(level) ? level : "needed", options: [], recommended: null, quote: null }] });
      this.bump();
    }
    else if (this.demo && c.startsWith("demo-answer:")) {
      const st = this.demoStore, it = st.byHandle(DEMO_SESSION, c.slice("demo-answer:".length));
      if (it && isAgentAsk(it) && !isClosed(it)) { it.answer = squash(it.draft) || "yes"; it.answeredBy = "sheet"; st.setStatus(it, "answered"); this.bump(); }
    }
    // Writes ledgr-data/log/panel-renders-<copy>.json: how many times this copy rendered, and its motion
    // state (an idle panel shows the same count twice, give or take the command's own render).
    else if (c === "render-stats") {
      const out = { at: Date.now(), renders: this.renders, fx: this.fx.size, ghosts: this.ghosts.size, animations: this.animOn(), shown: this.isShown(),
        transcripts: Object.fromEntries([...this.txCheck].map(([k, v]) => [k.slice(0, 24), v])) };
      // One file per copy (several shown copies can answer the same command).
      out.copy = this.panelId.slice(0, 8);
      cx.spawn(async () => { await fs.mkdir(`${dataDir()}/log`, { recursive: true }).catch(() => {}); await fs.writeFile(`${dataDir()}/log/panel-renders-${out.copy}.json`, JSON.stringify(out) + "\n").catch(() => {}); });
    }
    // space:<off|on|toggle>: the session menu's switch for the focused pane's space (writes
    // spaces.disabled; demo: draws the off state, nothing saved).
    else if (c.startsWith("space:")) {
      const want = c.slice("space:".length), fsp = focused()?.space ?? null;
      if (!["off", "on", "toggle"].includes(want)) this.flash = `No space:${want}; space:off, space:on or space:toggle.`;
      else this.setSpaceOff(fsp, want === "toggle" ? !(this.demo ? this.demoOff : spaceOff(this.cfg, fsp)) : want === "off", cx);
    }
    // clear-questions: the YOUR QUESTIONS head's Clear N, as a click (twice: arm, then clear).
    else if (c === "clear-questions") {
      const st = this.viewStore(), sid = this.current(st), s = sid ? st.d.sessions[sid] : null;
      if (s) this.clearQuestions(s, cx); else this.flash = "No session shown.";
    }
    // Pins (docs/design/Pins.md 4.8), the same code as the clicks, on the shown session: fold-pins;
    // pins-search:<text> (empty clears); pin-select:<P handle>; ask-pins (Ask about these…);
    // pin-note:<P handle>:<text>; pin-archive / pin-restore:<P handle> (posted without any UI).
    else if (c === "fold-pins") this.setCollapsed("pins", !this.collapsed.pins);
    else if (c.startsWith("pins-search:")) this.setPinQuery(c.slice("pins-search:".length));
    else if (c === "ask-pins" || /^(pin-select|pin-note|pin-archive|pin-restore):/.test(c)) {
      const st = this.viewStore(), sid = this.current(st), s = sid ? st.d.sessions[sid] : null;
      const [kind, h, ...rest] = c.split(":");
      if (!s) this.flash = "No session shown.";
      else if (kind === "ask-pins") this.askAboutSelection(st, s, cx);
      else {
        const p = st.pinByHandle(sid, h);
        if (!p) this.flash = `No pin ${h} in this session.`;
        else if (kind === "pin-select") this.togglePinSel(st, p);
        else if (kind === "pin-note") this.pinAct("pin_note", p, { note: rest.join(":") }, cx);
        else if (kind === "pin-archive") this.pinAct("pin_archive", p, {}, cx);
        else this.pinAct("pin_restore", p, {}, cx);
      }
    }
  }

  // A handle of the shown session (A3, Q2, P4) or a branch's hc name (br-q3-7c1e, or its id): {kind, id,
  // sid} (the record's own session) or null. An ask or question no longer in the store is looked for among
  // the session's archived rows as last read (shown under CLOSED): then `archived` names its file.
  resolveHandle(st, sid, h) {
    const k = String(h ?? "").trim();
    if (!st || !k) return null;
    if (/^\[?[AQ]\d+\]?$/i.test(k)) {
      const it = sid ? st.byHandle(sid, k) : null;
      if (it) return { kind: isAgentAsk(it) ? "ask" : "question", id: it.id, sid: it.anchor?.sessionId ?? sid };
      const want = k.replace(/[[\]]/g, "").toUpperCase();
      const rec = sid ? (this.archRows.get(sid)?.list ?? []).find((r) => String(r.handle ?? "").toUpperCase() === want && !st.item(r.id)) : null;
      return rec ? { kind: isAgentAsk(rec) ? "ask" : "question", id: rec.id, sid: rec.anchor?.sessionId ?? sid, archived: rec.archiveFile } : null;
    }
    if (/^\[?P\d+\]?$/i.test(k)) {
      const p = sid ? st.pinByHandle(sid, k) : null;
      return p ? { kind: "pin", id: p.id, sid: p.sessionId } : null;
    }
    const br = Object.values(st.d.branches).find((b) => b.name === k || b.id === k);
    return br ? { kind: "branch", id: br.id, sid: br.parentSessionId } : null;
  }

  enterDemo() {
    this.demo = true;
    this.prevCls = null;
    this.demoStore = new Store(demoData());
    this.override = null;
    this.cursor = null;
    this.archRows.clear();
    this.flash = FORCE_DEMO ? DEMO_ENTER_FORCED : DEMO_ENTER;
    this.asksManual = { sid: DEMO_SESSION, stopAt: this.demoStore.d.sessions[DEMO_SESSION]?.lastStopAt ?? 0, open: true };
  }

  // Out of the demo: the `demo` command's second run and the header's "demo · leave" click, one code path.
  leaveDemo(cx) {
    if (this.detailId) this.closeDetail();
    this.demo = false; this.demoStore = null; this.flash = ""; this.prevCls = null; this.cursor = null;
    this.pinSel.clear(); this.thenReq = null; this.archRows.clear();
    // A threshold picked in the demo was held in memory only: read config.json again.
    cx.spawn(async (cx) => { this.cfg = await loadConfig(); this.obsVer = undefined; cx.notify(); });
    cx.notify();
  }

  // ── which session ────────────────────────────────────────────────────
  current(st) {
    const f = shared("ledgr.focus");
    const ft = focused()?.terminal ?? null;
    this.away = null;
    if (f?.session && Number(f.at) > this.focusAt) {
      this.focusAt = Number(f.at);
      this.override = { sid: f.session, terminal: ft };
      // The box parked a question with pins: the selection is spent; `then` (trunk, branch) waits for
      // the question to reach the store (runThen).
      if (f.item && Number(f.pins) > 0) this.pinSel.clear();
      // Timed by the box's message itself (f.at), so a copy that notices it late lets it go stale.
      const tr = thenRequest(f);
      if (tr) this.thenReq = tr;
    }
    if (this.held && st.d.sessions[this.held]) return this.held;
    if (this.override && st.d.sessions[this.override.sid]) {
      if (!ft || ft === this.override.terminal) return this.override.sid;
      this.override = null;
    }
    if (this.demo) return DEMO_SESSION;
    const sid = ft ? st.sessionForTerminal(ft) : null;
    if (sid && st.d.sessions[sid]) { this.last = sid; return sid; }
    const keep = this.last && st.d.sessions[this.last] ? this.last
      : st.sessionsList().find((s) => s.state !== "ended")?.sessionId ?? st.sessionsList()[0]?.sessionId ?? null;
    // The focused pane has no ledgr session: its hooks have not reported it yet (it joins at its
    // next prompt or turn end), or never will (a Claude Code with another CLAUDE_CONFIG_DIR). An agent
    // pane, or any pane in another space, says so instead of showing a session from elsewhere; a
    // shell or editor in the same space as the last session keeps that session.
    if (ft && !this.besides(ft, keep ? st.d.sessions[keep] : null)) { this.away = this.awayOf(ft); return null; }
    return keep;
  }

  // Whether the focused pane ft (no ledgr session of its own) may keep showing session s: only a
  // pane that runs no agent, in the same space as s's terminal.
  besides(ft, s) {
    if (this.awayOf(ft).agent || !s?.terminal) return false;
    const space = focused()?.space ?? null;
    const home = agents().find((a) => a.address === s.terminal)?.space ?? null;
    return Boolean(space && home && space === home);
  }

  // The focused pane as the header names it when it has no session: its agent's name, if any.
  awayOf(ft) {
    const a = agents().find((x) => x.address === ft);
    const p = panes().find((x) => x.terminal === ft);
    const prog = a?.program ?? p?.program ?? null;
    const agent = Boolean(a || p?.status || prog?.agent);
    return { terminal: ft, agent, name: agent ? (prog?.name || a?.app || "agent") : null };
  }

  isShown() {
    return panelShown(panelPlace(this.cfg)) !== false;
  }

  // The View's close: a fallback writer gives the role up so a host takes it at once.
  release() {
    try { this.writer?.release(); } catch { /* closing */ }
  }

  // Asks the writer to re-run extraction for a turn (a `retry` spool event; the writer runs the
  // hooks agent's --retry and the new `asks` event arrives through the spool).
  retry(s, turn, cx) {
    if (this.demo) return;
    this.post("retry", { session_id: s.sessionId, turn, terminal: s.terminal ?? null }, { action: "retry", sid: s.sessionId, turn }, cx);
  }

  forget(s, cx) {
    if (this.demo) { this.flash = "(demo) Would forget the session."; this.forgetAsk = null; cx.notify(); return; }
    this.forgetAsk = null;
    this.post("forget", { session_id: s.sessionId }, { action: "forget", sid: s.sessionId }, cx);
    if (this.held === s.sessionId) { this.held = null; try { localStorage.setItem("pinned", ""); } catch { /* none */ } }
    if (this.override?.sid === s.sessionId) this.override = null;
    this.flash = `Forgot ${s.sessionName || s.sessionId.slice(0, 8)} and its branches.`;
  }

  branchVisible(b) {
    return !((b.status === "refused" || b.status === "failed") && Date.now() - (b.updatedAt ?? b.createdAt ?? 0) > HOUR);
  }

  // ── motion (ui.animations) ───────────────────────────────────────────
  animOn() { return this.cfg.ui?.animations !== false; }

  // Where an item is drawn: in its lane, as a suggestion, answered, a candidate (the "unconfirmed (N)" line),
  // or out of the lanes (listing.js placeOf: closed, deferred, OLDER THAN A DAY as "stale"). Staleness (an old
  // suggestion or parked question) moves rows by the clock, not by a state change: it never animates.
  classOf(st, it, now) {
    const place = placeOf(it, { threshold: st.threshold, now });
    if (place === "closed" || place === "deferred") return place;
    if (place === "unconfirmed") return "unc";
    if (place === "older") return "stale";
    if (isAgentAsk(it) && isSuggestion(it, st.threshold)) return "sug";
    if (it.status === "answered") return "answered";
    return "lane";
  }

  // Called from render only when the shown store changed (this.rev, or the fallback writer's text).
  // Compares every item's class with the last observation; a change is a transition, and only a
  // transition starts motion. The first look, a store read while the panel was hidden (not fresh),
  // demo on or off and a config change record without moving anything.
  observe(st, shown, fallback, cx) {
    const now = Date.now();
    const cls = new Map();
    for (const it of st.items()) cls.set(it.id, { c: this.classOf(st, it, now), status: it.status, sid: it.anchor?.sessionId, turn: it.anchor?.turn });
    const prev = this.prevCls;
    this.prevCls = cls;
    this.pruneFx(now);
    if (!prev || !shown || !this.animOn() || !(fallback || now - this.revAt < 1500)) return;
    let k = 0, phase = false;
    const ends = new Set();       // when a render is needed after the motion: a ghost goes
    for (const [id, n] of cls) {
      const p = prev.get(id);
      if (p && p.c === n.c) continue;
      if (n.c === "stale" || p?.c === "stale") continue;
      // A candidate promoted or confirmed enters its lane as a promoted suggestion does.
      if (n.c === "lane" && (!p || p.c === "sug" || p.c === "unc" || p.c === "closed" || p.c === "deferred")) {
        if (k < 8) { this.fx.set(id, { kind: "enter", at: now, k: k++, phase: 0 }); phase = true; }
      } else if (n.c === "answered" && p?.c === "lane") {
        this.fx.set(id, { kind: "answered", at: now, k: 0, phase: 0 });
        phase = true;
      } else if (n.c === "sug" && !p) {
        // A new suggestion: its session's "below threshold (N)" fold lights once (the quiet line while it is closed).
        this.fx.set(`sug:${n.sid}`, { kind: "sug", at: now, k: 0, phase: 0 });
        phase = true;
      } else if (n.c === "unc" && !p) {
        // A new candidate: its session's "unconfirmed (N)" line lights once, as a suggestion's does; nothing
        // else moves for it (a lapse is no ghost: it never was in a lane).
        this.fx.set(`unc:${n.sid}`, { kind: "sug", at: now, k: 0, phase: 0 });
        phase = true;
      } else if ((n.c === "closed" || n.c === "deferred") && (p?.c === "lane" || p?.c === "answered")) {
        const it = st.item(id), r = this.rowH.get(id);
        // Collapse from the height the pointer last measured, if it is fresh; otherwise fade only.
        const h = r && now - r.at < 15000 ? r.h : null;
        this.ghosts.set(id, { item: { ...it, status: p.status, __ghost: true }, at: now, h, phase: 0 });
        phase = true;
        ends.add(h ? 380 : 200);
      }
    }
    // The second frame sets the targets the transitions run to (they are attached in the first).
    if (phase) cx.timer.after(16, (cx) => { for (const f of [...this.fx.values(), ...this.ghosts.values()]) f.phase = 1; cx.notify(); });
    // One render when a motion is over: ghosts go (the list closes up). The highlights need none:
    // they end at opacity 0, and their entries lapse after 1.5 s.
    for (const ms of ends) cx.timer.after(ms + 20, (cx) => { this.pruneFx(); cx.notify(); });
  }

  pruneFx(now = Date.now()) {
    for (const [id, g] of this.ghosts) if (now - g.at >= (g.h ? 380 : 200)) this.ghosts.delete(id);
    for (const [id, f] of this.fx) if (now - f.at >= 1500) this.fx.delete(id);
    if (this.rowH.size > 300) this.rowH.clear();
  }

  fxOf(id) {
    const f = this.fx.get(id);
    return f && Date.now() - f.at < 1500 ? f : null;
  }

  // A tint over a row (first child, under its content) that holds briefly and decays over ~0.9 s.
  glow(id, color, f, radius) {
    const hold = f.kind === "enter" ? 220 + f.k * 45 : 120;
    return div().id(id).absolute().top(0).left(0).size_full().rounded(radius).bg(color)
      .opacity(f.phase ? 0 : 1).transition("opacity", { duration: 900, delay: hold, easing: "ease-out" });
  }

  // A row that just left its lane, drawn as it was: it fades, then (height known) collapses.
  ghostRow(t, st, s, it) {
    const g = this.ghosts.get(it.id);
    return div().id(`ghost-${it.id}`).flex_none().overflow_hidden()
      .opacity(g?.phase ? 0 : 1).transition("opacity", { duration: 160, easing: "ease-out" })
      .when(g?.h != null, (el) => el.h(g.phase ? 0 : g.h).transition("height", { duration: 220, delay: 110, easing: "ease-in-out" }))
      .child(this.listRow(t, st, s, rowModel("item", it, this.ctx), it, { inert: true }));
  }

  ghostItems(sid) {
    const now = Date.now();
    return [...this.ghosts.values()].filter((g) => g.item.anchor?.sessionId === sid && now - g.at < 400).map((g) => g.item);
  }

  // ── render ───────────────────────────────────────────────────────────
  render(cx) {
    this.renders++;
    this.rcx = cx;
    // The theme with this config's text scale (config.js withScale: t.ts(n) is every text size).
    const t = withScale(theme(), textScaleOf(this.cfg));
    // A fallback writer steps down when a host writer claims the role.
    if (this.writer && this.writer.started && !this.writer.holds() && !this.writer.retired) {
      this.writer.retire();
      this.writerNote = null;
      cx.timer.after(0, (cx) => cx.spawn(async (cx) => { this.liveText = null; await this.reload(); cx.notify(); }));
    }
    if (this.writer?.amWriter()) this.writer.track(cx);
    const shown = this.isShown();
    // Shown again after a while: make sure a writer is alive (at most once a minute).
    if (shown && !this.wasShown && !this.demo && !FORCE_DEMO && Date.now() - this.checkedAt > 60000) cx.timer.after(0, (cx) => this.checkWriter(cx));
    this.wasShown = shown;
    // No claim holds the role, or its holder has not moved: look for a writer (its fallback at worst), at
    // most every WRITER_CHECK_MS, whether or not the panel was just shown.
    const claim = writerClaim(), now = Date.now();
    if (this.inApp && !this.demo && !FORCE_DEMO && writerWanted(claim, this.writer, now) && now - this.checkedAt > WRITER_CHECK_MS) {
      this.checkedAt = now;
      cx.timer.after(0, (cx) => this.checkWriter(cx));
    }
    const st = this.viewStore();
    st.threshold = thresholdOf(this.cfg);   // the writer applies the same value to the chips
    // Motion starts only here, and only when the store changed since the last look.
    const ver = this.fallback() ? this.writer.storeText : `${this.demo ? "d" : "r"}${this.rev}`;
    if (ver !== this.obsVer) { this.obsVer = ver; this.observe(st, shown, this.fallback(), cx); }
    const sid = this.current(st);
    const s = sid ? st.d.sessions[sid] : null;
    // The cursor belongs to one session's list: another session starts without one.
    if (sid !== this.cursorSid) { this.cursorSid = sid; this.cursor = null; this.entryKeys = []; }
    this.noteDetail(cx);
    // ledgr off in this space (spaces.disabled): the lanes are hidden, nothing is marked seen.
    const off = this.offState(st, s);
    // A cold session too: `seen` is the one act that does not bring it back (store.js coldOf(ev) leaves it out; it
    // marks the stub's chip seen), so showing one stays read-only and the host button quiets.
    if (s && !off && !this.demo && s.surfaced && shown && this.seenSent.get(sid) !== (s.lastStopAt ?? 0)) {
      this.seenSent.set(sid, s.lastStopAt ?? 0);
      cx.timer.after(0, (cx) => this.post("act", { session_id: sid, action: "seen" }, { action: "seen", sid }, cx));
    }
    if (this.thenReq) this.runThen(st, cx);
    // A cold session shown: its file is read (Reader wantCold, from a timer, never from render).
    const cold = off ? null : this.coldShown(st, s);
    if (cold && this.coldDue(sid, st)) cx.timer.after(0, (cx) => this.wantCold(sid, cx));
    // The writer cannot read it: its other files in cold/, if any, are named in its words (Reader coldOthers).
    if (cold?.state === "fault") this.coldOthers(sid, cold.file, cx);
    try { this.listFocused = this.keys.is_focused(); } catch { this.listFocused = false; }
    this.ctx = { threshold: st.threshold, now: Date.now(), here: sid, store: st, branchLive: (b) => this.branchLive(b) };
    this.entries = [];
    this.entrySeen = new Set();
    const list = off ? [this.offView(t, off)] : s ? this.body(t, st, s)
      : [this.away && st.sessionsList().length ? this.awayState(t, this.away) : this.emptyState(t)];
    this.settleCursor(cx);
    // The writer's health (its claim: store.json not written, stuck, events kept in spool/failed), or that no
    // claim holds the role: a fault or a stall before the fallback's note, the rest after it.
    const health = claim ? writerHealthWords(claim, now) : this.inApp && !this.demo && !FORCE_DEMO ? NO_WRITER : null;
    const urgent = !claim || Boolean(claim.fault) || (claim.stall && !claim.stall.ok) || claimStuck(claim, now) > PASS_STUCK_MS;
    // A session whose cold file the writer cannot read (store.js coldFaults): named after the writer's own trouble.
    const faults = typeof st.coldFaults === "function" ? st.coldFaults() : [];
    const coldNote = faults.length ? coldFaultsLine(faults, (x) => sessionWords(st.d.sessions[x] ?? { sessionId: x })) : null;
    const note = this.flash || (urgent ? health : null) || coldNote || this.writerNote || health || (this.fallback() ? this.writer.note : null);
    // props {view: "panel", bare: true} (2026-12-03): the shipped Files and Changes panels' `bare`, for a
    // layout that draws its own surface behind the panel column (Herdr 0.1.19's sheet): no rounded
    // corners, background or border here, and a 32 px header with no line under it (header()). One root
    // for every state of the list (the lanes, off in this space, no session yet, the demo), so this is
    // the only place the frame is drawn. Without the prop the card is drawn as it always was.
    const bare = props()?.bare === true;
    return v_flex().id("ledgr").track_focus(this.keys).on_key_down((e, cx) => this.onKey(e, cx))
      .size_full().min_h(0).overflow_hidden()
      .when(!bare, (el) => el.rounded(10).bg(t.background).border_1().border_color(t.border))
      .text_color(t.foreground).text_size(t.ts(12.5))
      .child(this.header(t, st, s, off, bare))
      .when(this.menu, (el) => el.child(this.sessionMenu(t, st, sid)))
      .child(v_flex().id("ledgr-list").track_scroll(this.listScroll).flex_1().min_h(0).overflow_y_scrollbar().px(8).py(8).gap(4).children(list))
      .when(Boolean(note), (el) => el.child(
        div().flex_none().px(12).py(6).border_t(1).border_color(t.border).text_size(t.ts(11)).text_color(t.muted).child(note)));
  }

  // ── the list's keyboard and the detail dialog (docs/design/Detail.md 1.6-1.9) ──
  // A line of the list (a direct child of `ledgr-list`), and, with a key, an entry of the cursor: Enter
  // runs `enter` (what its click does), Space `space` (a pin's checkbox). A key drawn twice (a child
  // question under its ask and in its own lane) is an entry once, where it is first drawn.
  put(out, el, key = null, enter = null, space = null) {
    if (key && !this.entrySeen.has(key)) { this.entrySeen.add(key); this.entries.push({ key, index: out.length, enter, space }); }
    out.push(el);
  }

  // The cursor row or line, drawn as such only while the list itself has the keyboard.
  isCur(key) { return this.listFocused === true && this.cursor === key; }

  focusList() { try { this.keys.focus(); } catch { /* no keyboard: clicks still work */ } }

  // Brings an entry into view with only the scroll needed (a visible one stays where it is).
  reveal(key) {
    const e = key ? this.entries.find((x) => x.key === key) : null;
    if (e) try { this.listScroll.scroll_to_item(e.index); } catch { /* not laid out yet */ }
  }

  // After the list is built: the cursor a closed dialog asked for (when its row is listed), then
  // keepPlace (a row that left hands the cursor to the entry that followed it). A moved cursor is
  // revealed and drawn at the next frame.
  settleCursor(cx) {
    const keys = this.entries.map((e) => e.key);
    let want = this.cursor;
    if (this.pendingCursor && keys.includes(this.pendingCursor)) want = this.pendingCursor;
    this.pendingCursor = null;
    const next = keepPlace(this.entryKeys, keys, want);
    this.entryKeys = keys;
    if (next === this.cursor) return;
    this.cursor = next;
    this.reveal(next);
    cx.timer.after(0, (cx) => cx.notify());
  }

  // The root's keys (1.6). ↑ ↓ and PageUp/PageDown also come up from the pins search box; Home, End,
  // Enter, Space and Esc only while the list itself has the keyboard (typing a space in the box never
  // checks a pin). (An open menu kept its own keys; the panel has none since chartr P-0013.)
  onKey(e, cx) {
    const k = String(e?.keystroke ?? "");
    if (!LIST_KEYS.has(k)) return;
    let mine = false;
    try { mine = this.keys.is_focused(); } catch { /* none */ }
    if (!mine && !NAV_KEYS.has(k)) return;
    cx.stop_propagation();
    this.listKey(k, cx);
    cx.notify();
  }

  listKey(k, cx) {
    if (k === "escape") { this.cursor = null; return; }
    const delta = { up: -1, down: 1, pageup: -8, pagedown: 8, home: "home", end: "end" }[k];
    if (delta !== undefined) { this.cursor = moveCursor(this.entries.map((e) => e.key), this.cursor, delta); this.reveal(this.cursor); return; }
    const e = this.entries.find((x) => x.key === this.cursor);
    if (k === "enter") e?.enter?.(cx);
    else if (k === "space") e?.space?.(cx);
  }

  // ledgr.focus-list: the list takes the keyboard, the cursor on its first row.
  focusFirst() {
    this.focusList();
    const first = this.entries.find((e) => /^(item|pin|branch):/.test(e.key)) ?? this.entries[0] ?? null;
    this.cursor = first?.key ?? null;
    this.reveal(this.cursor);
  }

  // Enter in the pins search box: the cursor's pin opens, else the first result.
  searchSubmit(cx) {
    const e = this.entries.find((x) => x.key === this.cursor && x.key.startsWith("pin:")) ?? this.entries.find((x) => x.key.startsWith("pin:"));
    e?.enter?.(cx);
  }

  // Whether the detail dialog is open on that item, pin or branch (its commands are then the dialog's).
  detailOn(id) { return Boolean(id) && shared("ledgr.detail")?.open?.id === id; }

  // The detail dialog (detail.js, its own copy of ledgr) on one item, pin or branch (1.8); the open one,
  // if any, is closed first. o.open: a state the dialog applies once after it loads (detailing.js
  // OPEN_STATES). A pin in the selection carries the whole selection (props.sel). o.archived: an archived
  // row's file (the dialog reads the record from the archive, read-only). From a handler or a timer, never
  // from render. The demo dialog builds its own demo store.
  openDetail(kind, id, sid, o = {}, cx) {
    const st = this.viewStore();
    this.closeDetail();
    const sel = kind === "pin" && this.pinSel.has(id) ? this.selPins(st).map((p) => p.id) : [];
    // item, rail and scale: an ask's dialog is sized in px for the tallest ask on the rail it will show (detailing.js
    // railSize, 2026-12-08; railFor below); an archived record from the archived rows as read here.
    const ask = kind === "ask" ? this.railFor(st, id, sid, o.archived ?? null) : { item: null, rail: [] };
    this.detailId = openOverlay(detailSpec({ session: sid, kind, id, open: o.open ?? null, sel, opener: this.panelId, demo: this.demo, archived: o.archived ?? null,
      item: ask.item, rail: ask.rail, scale: textScaleOf(this.cfg) }));
    this.cursor = entryKey(kind, id);
    this.reveal(this.cursor);
    this.flash = "";
    cx?.notify();
  }

  // The ask a dialog opens on and the records of the rail it will show, by the dialog's own rule (detail.js
  // railModel: listing.js laneOf, then detailing.js railOf; an archived record's lane the archived rows as read here,
  // the store's ids left out): {item, rail}. An ask found nowhere: none (the dialog opens at the guess).
  railFor(st, id, sid, archived) {
    const arch = archived ? (this.archRows.get(sid)?.list ?? []).filter((r) => !st.item(r.id)) : null;
    const recs = new Map((arch ?? []).map((r) => [r.id, r]));
    const item = st.item(id) ?? recs.get(id) ?? null;
    if (!item) return { item: null, rail: [] };
    const get = (k) => st.item(k) ?? recs.get(k) ?? null;
    const m = railOf(laneOf(st, "ask", item, { threshold: thresholdOf(this.cfg), archive: arch }), get, id);
    return { item, rail: m.entries.map((e) => get(e.id)).filter(Boolean) };
  }

  // Closes the dialog this copy opened and the one shared("ledgr.detail") says is open (closing a gone
  // overlay is harmless). Their closed records then move no cursor and no keyboard.
  closeDetail() {
    const open = shared("ledgr.detail")?.open?.overlay ?? null;
    for (const id of new Set([this.detailId, open].filter(Boolean))) {
      if (this.replaced.size > 50) this.replaced.clear();
      this.replaced.add(id);
      try { closeOverlay(id); } catch { /* already gone */ }
    }
    this.detailId = null;
  }

  // The settings dialog (settings.js, its own copy of ledgr), from the header's gear or ledgr.settings. One
  // dialog at a time: whatever shared("ledgr.detail") says is open (a detail dialog, or settings already) is
  // closed first, and its closed record comes back here as a detail dialog's does (the panel's status line
  // shows its last words; after Esc the list takes the keyboard). From a handler, never from render.
  openSettings(demo, cx) {
    this.closeDetail();
    this.detailId = openOverlay(settingsSpec({ opener: this.panelId, demo: demo === true }));
    this.flash = "";
    cx?.notify();
  }

  // What the dialog left in shared("ledgr.detail") (1.9): the row whose dialog is open is drawn raised;
  // a closed record newer than the last one handled brings its typed answers to the rows (every one),
  // and, for a dialog this copy opened, its last words to the status line, the cursor to its row, and
  // the keyboard: back to the list ("list": after Herdr hands it to the focused terminal), into the pane
  // a message was pasted into ("pane", when it is live), or left where a click outside put it (null).
  noteDetail(cx) {
    const d = shared("ledgr.detail");
    const open = d?.open && typeof d.open === "object" ? d.open : null;
    const key = open?.id ? entryKey(open.kind, open.id) : null;
    // This copy's dialog moved to another record in place (⌘↓ / ⌘↑, a sub-row, 2026-11-11): the cursor
    // follows it when its row is listed (settleCursor), and the list scrolls to it.
    if (key && key !== this.openKey && this.detailId && open.overlay === this.detailId) this.pendingCursor = key;
    this.openKey = key;
    const c = d?.closed && typeof d.closed === "object" ? d.closed : null;
    const at = Number(c?.at) || 0;
    if (!c || at <= this.closedAt) return;
    this.closedAt = at;
    if (!this.demo && c.drafts && typeof c.drafts === "object") {
      let n = 0;
      // `at`: an item not in this copy's store (a cold session it has not read) keeps its answer a while (overlayLocal).
      for (const [id, text] of Object.entries(c.drafts)) if (typeof text === "string") { this.drafts.set(id, { text, sent: true, seq: 0, at: Date.now() }); n++; }
      if (n) { this.overlayLocal(); this.bump(); }
    }
    if (c.opener !== this.panelId || this.replaced.has(c.overlay)) return;
    if (c.flash) this.flash = String(c.flash);
    if (c.id) this.pendingCursor = entryKey(c.kind, c.id);
    if (!this.detailId || c.overlay !== this.detailId) return;
    this.detailId = null;
    if (c.focus === "list") {
      cx.timer.after(30, (cx) => { this.focusList(); cx.notify(); });
      cx.timer.after(300, (cx) => { let has = false; try { has = this.keys.is_focused(); } catch { /* none */ } if (!has) { this.focusList(); cx.notify(); } });
    } else if (c.focus === "pane" && c.terminal && isLive(c.terminal)) {
      const terminal = c.terminal;
      cx.timer.after(30, () => run("pane.focus", { terminal }));
    }
  }

  // One row (1.2), its model from listing.js, its entry recorded: a click or Enter opens its dialog;
  // Space (and the checkbox) puts a pin in the selection.
  rowEntry(out, t, st, s, kind, x, o = {}) {
    const m = rowModel(kind, x, this.ctx);
    // A pin opens in the shown session (spec 1.8): a question built from it parks there, even from search.
    const sid = m.kind === "pin" ? s.sessionId : (m.sessionId ?? s.sessionId);
    // A second drawing of the same row (a child question also in its lane) is no entry: not the cursor.
    this.put(out, this.listRow(t, st, s, m, x, { ...o, dup: this.entrySeen.has(m.key) }), m.key, (cx) => this.openDetail(m.kind, m.id, sid, this.openOf(x), cx),
      m.kind === "pin" ? () => this.togglePinSel(st, x) : null);
  }

  // How a row's dialog opens: an archived record (retention, 2026-11-19) names its archive file, so the
  // dialog reads it from there, read-only.
  openOf(x) { return x?.archiveFile ? { archived: x.archiveFile } : {}; }

  // The row: one line, h(26). A pin's checkbox; the glyph (a pin, a branch's icon or spinner); the handle
  // in words; one pill; the text's first line; the state word; the quick actions: Done (hovered or cursor
  // row), Promote (below the threshold, a candidate). No row pastes (2026-12-08: the turn's sheet line and
  // the dialog do). The row whose dialog is open is raised; the cursor row is `selected` with an accent
  // edge. At the 280 px minimum the text keeps ROW.textMinW and the state word, capped at ROW.stateMaxW,
  // truncates first. `o.child`: a question about the ask above it (indented); `o.inert`: a ghost. An ask of
  // ASKED OF YOU's list (m.look, listing.js askLook) is drawn by askRow instead: its request alone.
  listRow(t, st, s, m, x, o = {}) {
    if (m.look) return this.askRow(t, st, s, m, x, o);
    const inert = Boolean(o.inert), isItem = m.kind === "ask" || m.kind === "question";
    // A second drawing of a row (a child question also in its lane) gets an id of its own.
    const domId = `${m.kind === "pin" ? "pin" : m.kind === "branch" ? "br" : "row"}-${m.id}${o.dup ? "-dup" : ""}`;
    const cur = !inert && !o.dup && this.isCur(m.key), open = !inert && this.openKey === m.key, hov = !inert && this.hoverKey === m.key;
    const f = inert || !isItem ? null : this.fxOf(m.id);
    const closed = isItem && isClosed(x);
    // A candidate (unconfirmed): muted as a suggestion is; its Promote names the level it would get.
    const guess = m.kind === "ask" && isUnconfirmed(x);
    const sug = m.kind === "ask" && (guess || isSuggestion(x, st.threshold));
    const dimmed = m.kind === "ask" && x.origin === "extract_model" && this.cfg.extract?.mode === "always-model";
    const tone = (n) => t[n] ?? t.muted;
    const [ch, gt, icon] = m.glyph;
    const glyph = div().w(t.ts(12)).flex_none().flex().items_center().text_size(t.ts(11)).text_color(tone(gt))
      .child(icon === "spinner" ? svg(ICON("spinner")).size(11).text_color(t.working).when(this.animOn(), (y) => y.spin(900))
        : icon ? svg(ICON(icon)).size(11).text_color(tone(gt)) : ch);
    const quick = [];
    if (!inert && isItem) {
      if (m.quick.done && (hov || cur)) quick.push(this.quickBtn(t, `qdone-${m.id}`, "Done", DONE_TIP, (cx) => this.act(m.id, "resolve", null, cx)));
      if (m.quick.promote) quick.push(this.quickBtn(t, `promote-${m.id}`, "Promote",
        guess ? unconfirmedPromoteTip(promoteLevel(x)) : "Make it an open ask: it leaves the below-threshold line and counts on the chip",
        (cx) => this.act(m.id, "promote", null, cx)));
    }
    // Motion: entering, the row fades in from 6 px above (staggered when several arrive) under a
    // highlight (blocked colour for a blocking ask, else accent); answered, a `done` highlight. The
    // pointer passing over records the row's height, so a row closed by a click can collapse from it.
    const glowColor = f?.kind === "answered" ? t.done + "2e" : isBlocking(x) ? t.blocked + "2e" : t.accent + "26";
    const ease = (ms) => ({ duration: ms, delay: (f?.k ?? 0) * 45, easing: "ease-out" });
    return h_flex().id(domId).flex_none().relative().h(t.ts(26)).px(6).gap(6).items_center().rounded(6)
      .when(Boolean(o.child), (el) => el.ml(IND).border_l(1.5).border_color(t.input))
      .when(open, (el) => el.bg(t.raised))
      .when(cur, (el) => el.bg(t.selected).border_l(2).border_color(t.accent))
      .when(!inert && !open && !cur, (el) => el.hover((y) => y.bg(t.hover)))
      .when(Boolean(m.tip), (el) => el.tooltip(m.tip))
      .when(!inert, (el) => el.cursor_pointer()
        .on_click((_e, cx) => { this.focusList(); this.openDetail(m.kind, m.id, m.kind === "pin" ? s.sessionId : (m.sessionId ?? s.sessionId), this.openOf(x), cx); })
        .on_hover((on, cx) => this.hoverRow(m.key, on, cx)))
      .when(!inert && isItem && this.animOn(), (el) => el.on_mouse_move((e) => { const h = e?.bounds?.height; if (h > 0) this.rowH.set(m.id, { h, at: Date.now() }); }))
      .when(f?.kind === "enter", (el) => el.opacity(f.phase ? 1 : 0).top(f.phase ? 0 : -6).transition("opacity", ease(200)).transition("top", ease(260)))
      .when(Boolean(f), (el) => el.child(this.glow(`glow-${m.id}`, glowColor, f, 6)))
      .when(m.kind === "pin" && !inert, (el) => el.child(this.pinCheck(t, st, x, m.key)))
      .child(glyph)
      .child(div().flex_none().font_semibold().text_size(t.ts(11.5)).text_color(t.muted).child(m.handle))
      .when(Boolean(m.pill), (el) => el.child(div().flex_none().px(5).rounded(4).bg(tone(m.pill.tone) + "22").text_size(t.ts(10)).text_color(tone(m.pill.tone)).child(m.pill.text)))
      .child(div().flex_1().min_w(ROW.textMinW).truncate().text_size(t.ts(12.5))
        .text_color(m.kind === "branch" || closed ? t.dim : dimmed || sug ? t.muted : t.foreground)
        .when(isItem && x.status === "dismissed", (y) => y.line_through()).child(m.text || " "))
      .child(div().flex_shrink_1().min_w(0).max_w(ROW.stateMaxW).truncate().text_size(t.ts(10.5)).text_color(tone(m.state.tone)).child(m.state.word))
      .children(quick);
  }

  // An ask of ASKED OF YOU's list (2026-12-08, chartr P-0011; docs/design/Detail.md 11): the list is for orienting and
  // the dialog for deciding, so the row is the request alone. m.look "card" (an open ask that blocks): raised, a thin
  // outline in the blocked colour, the diamond and the request on at most ROW.cardLines lines (cut by height, a
  // measured "…" over the end of the last: noteCut, rowCut, as the dialog's title is cut); "line": the marker in its
  // level's colour and the request on one line, cut with an ellipsis. Under the request a checklist's segments
  // (m.bar: as many filled as its draft answers, listing.js checklistAnswered). At the right the tick (m.tick: an answer typed,
  // picked or sent; views.js icon "done" in the done colour, its tooltip and name its words) and, on the hovered or
  // cursor row, Done as an icon (views.js iconButton, "Done" its name and tooltip). The handle, pill and state word
  // are not drawn: the row's tooltip (m.tip) opens with them in words, and its accessible name (m.name) is the
  // request, then those words. The id is a row's (`row-<id>`); one entry of the cursor; a click or Enter opens the
  // dialog; the motion (entering, the answered glow, the ghost) as any row's.
  askRow(t, st, s, m, x, o = {}) {
    const inert = Boolean(o.inert), card = m.look === "card";
    const domId = `row-${m.id}${o.dup ? "-dup" : ""}`;
    const cur = !inert && !o.dup && this.isCur(m.key), open = !inert && this.openKey === m.key, hov = !inert && this.hoverKey === m.key;
    const f = inert ? null : this.fxOf(m.id);
    const dimmed = x.origin === "extract_model" && this.cfg.extract?.mode === "always-model";
    const fg = dimmed ? t.muted : t.foreground;
    // One line of the request (ROW.cardLineH at the text scale); a line row's first line at least as tall as today's
    // row and as the Done icon (24 px), so the row does not grow when Done shows.
    const L = t.ts(ROW.cardLineH), top = Math.max(t.ts(26), 26);
    const marker = div().w(t.ts(12)).h(card ? L : top).flex_none().flex().items_center().text_size(t.ts(11)).text_color(t[m.glyph[1]] ?? t.muted).child(m.glyph[0]);
    const tick = div().id(`tick-${m.id}`).w(14).h(card ? L : top).flex_none().flex().items_center().justify_center()
      .when(Boolean(m.tick), (el) => el.role("image").accessibility_label(m.tick.tip).tooltip(m.tick.tip).child(frameIcon("done", t.done, 14)));
    const done = !inert && m.quick.done && (hov || cur)
      ? iconButton(t, `qdone-${m.id}`, "done", (_e, cx) => { this.act(m.id, "resolve", null, cx); cx.notify(); }, { bare: true, word: FRAME_WORDS.done }) : null;
    // What the card's "…" is drawn on: the card's own background, the cursor's when it is the cursor.
    const under = cur ? t.selected : t.raised;
    const cut = card && this.rowCut(m.id);
    const request = card
      ? div().id(`row-cut-${m.id}`).relative().w_full().min_w(0).max_h(ROW.cardLines * L).overflow_hidden().line_height(`${L}px`)
        .text_size(t.ts(12.5)).text_color(fg)
        .when(!inert, (el) => el.on_size_change((size, cx) => this.noteCut(m.id, "box", size?.height, cx)))
        .child(div().id(`row-text-${m.id}`).when(!inert, (el) => el.on_size_change((size, cx) => this.noteCut(m.id, "text", size?.height, cx))).child(m.text || " "))
        .when(cut, (el) => el.child(div().id(`row-more-${m.id}`).absolute().right(0).bottom(0).h(L).pl(12).bg(under).text_size(t.ts(12.5)).child("…")))
      : h_flex().h(top).w_full().min_w(0).items_center()
        .child(div().flex_1().min_w(ROW.textMinW).truncate().text_size(t.ts(12.5)).text_color(fg).child(m.text || " "));
    // The segments' track: raised on a plain row, the line's colour where the row itself is raised or selected.
    const track = card || cur || open ? t.border : t.raised;
    const bar = m.bar ? h_flex().id(`row-bar-${m.id}`).flex_none().gap(4).items_center()
      .role("progress_indicator").accessibility_label(m.bar.tip).tooltip(m.bar.tip)
      .children(Array.from({ length: m.bar.of }, (_, i) => div().w(16).h(4).flex_none().rounded(2).bg(i < m.bar.filled ? t.done : track))) : null;
    // A card's column at least as tall as the Done icon (24 px), so a one-line request's card does not grow when Done shows.
    // With a turn tag the column keeps ROW.tagTextMinW px before anything else gives: its flex basis is 0, so it never
    // shrinks below that, and the tag, which may shrink to nothing, gives way first. Not scaled with the text: at the
    // panel's 280 px minimum a hovered card at text scale 1.6 still fits its marker, the 120 px, Done and the tick.
    const main = v_flex().flex_1().min_w(m.tag ? ROW.tagTextMinW : 0).when(card, (el) => el.gap(6).min_h(24)).child(request).when(Boolean(bar), (el) => el.child(bar));
    // The turn tag (2026-12-10, Detail.md 19; m.tag, only when the list holds asks of more than one turn): "turn 17",
    // small and dim, on the first line, at the right before the tick's column (Done, when shown, stands before it, so
    // the tags line up as the ticks do); its tooltip says when the ask was made. Cut with an ellipsis, down to nothing,
    // where the row is too narrow (flex_shrink_1, min_w 0): the row's tooltip and name still name the turn.
    const lineH = card ? L : top;
    const tag = m.tag ? div().id(`row-turn-${m.id}`).flex_shrink_1().min_w(0).h(lineH).line_height(`${lineH}px`).truncate()
      .text_size(t.ts(10.5)).text_color(t.dim).tooltip(m.tag.tip).child(m.tag.text) : null;
    // Motion, as listRow's: entering, a fade from 6 px above under a highlight (the blocked colour on a card); answered,
    // a `done` highlight; the pointer passing over records the height, so a row closed by a click can collapse.
    const glowColor = f?.kind === "answered" ? t.done + "2e" : card ? t.blocked + "2e" : t.accent + "26";
    const ease = (ms) => ({ duration: ms, delay: (f?.k ?? 0) * 45, easing: "ease-out" });
    return h_flex().id(domId).flex_none().relative().gap(card ? 8 : 6).items_start()
      .when(card, (el) => el.my(2).p(10).rounded(8).bg(under).border_1()
        .border_color(cur ? t.accent : open ? t.blocked : withAlpha(t.blocked, "66"))
        .when(!inert && !cur && !open, (y) => y.hover((z) => z.border_color(t.blocked))))
      .when(!card, (el) => el.px(6).rounded(6).when(Boolean(m.bar), (y) => y.pb(6))
        .when(open, (y) => y.bg(t.raised))
        .when(cur, (y) => y.bg(t.selected).border_l(2).border_color(t.accent))
        .when(!inert && !open && !cur, (y) => y.hover((z) => z.bg(t.hover))))
      .when(Boolean(m.tip), (el) => el.tooltip(m.tip))
      .when(Boolean(m.name), (el) => el.role("button").accessibility_label(m.name))
      .when(!inert, (el) => el.cursor_pointer()
        .on_click((_e, cx) => { this.focusList(); this.openDetail(m.kind, m.id, m.sessionId ?? s.sessionId, this.openOf(x), cx); })
        .on_hover((on, cx) => this.hoverRow(m.key, on, cx)))
      .when(!inert && this.animOn(), (el) => el.on_mouse_move((e) => { const h = e?.bounds?.height; if (h > 0) this.rowH.set(m.id, { h, at: Date.now() }); }))
      .when(f?.kind === "enter", (el) => el.opacity(f.phase ? 1 : 0).top(f.phase ? 0 : -6).transition("opacity", ease(200)).transition("top", ease(260)))
      .when(Boolean(f), (el) => el.child(this.glow(`glow-${m.id}`, glowColor, f, card ? 8 : 6)))
      .child(marker)
      .child(main)
      .when(Boolean(done), (el) => el.child(done))
      .when(Boolean(tag), (el) => el.child(tag))
      .child(tick);
  }

  // A card's request, its two measures (on_size_change, from a handler): "box", the cut box's height, and "text",
  // the request's own; a redraw only when whether it is cut changes (rowCut). The dialog's title does the same
  // (detail.js noteTitle, titleCut). The newest 200 cards' measures are kept.
  noteCut(id, key, h, cx) {
    const v = Number(h);
    if (!Number.isFinite(v) || v < 0) return;
    const was = this.rowCut(id);
    const f = this.cutFit.get(id) ?? { box: 0, text: 0 };
    f[key] = v;
    this.cutFit.delete(id);
    this.cutFit.set(id, f);
    if (this.cutFit.size > 200) this.cutFit.delete(this.cutFit.keys().next().value);
    if (this.rowCut(id) !== was) cx.notify();
  }
  rowCut(id) { const f = this.cutFit.get(id); return Boolean(f && f.box > 0 && f.text > f.box + 1); }

  // A row's quick action: a small bordered button whose click never opens the dialog.
  quickBtn(t, id, label, tip, fn, strong = false) {
    return div().id(id).flex_none().h(t.ts(18)).px(5).flex().items_center().rounded(5).border_1()
      .border_color(strong ? t.accent : t.border).bg(t.background).text_size(t.ts(10.5)).text_color(strong ? t.accent : t.foreground)
      .cursor_pointer().hover((y) => y.bg(t.hover)).tooltip(tip)
      .on_click((_e, cx) => { cx.stop_propagation(); fn(cx); cx.notify(); })
      .child(label ?? "");
  }

  // The hovered row (its Done shows); a render only when it changes.
  hoverRow(key, on, cx) {
    const next = on ? key : this.hoverKey === key ? null : this.hoverKey;
    if (next === this.hoverKey) return;
    this.hoverKey = next;
    cx.notify();
  }

  // The threshold (extract.threshold), from the `threshold:<level>` command only: the ASKED OF YOU head's menu that
  // also called it left the panel in chartr P-0013, and a person sets it in the settings dialog's Threshold row.
  // Written to ledgr-data/config.json through Reader saveConfig (reader.js editConfig, the compare-and-swap writer
  // the settings dialog uses too); the writer watches the file (chips) and this panel re-reads it. Not a motion:
  // rows just move. The demo keeps it in memory.
  setThreshold(level, cx) {
    if (!LEVELS.includes(level)) return;
    this.cfg = { ...this.cfg, extract: { ...(this.cfg.extract ?? {}), threshold: level } };
    this.prevCls = null;
    this.obsVer = undefined;
    if (this.demo) { this.flash = `(demo) Threshold: ${TH_WORDS[level]}; not saved.`; cx.notify(); return; }
    this.saveConfig((d) => { d.extract = { ...obj(d.extract), threshold: level }; },
      `Threshold: ${TH_WORDS[level]} (extract.threshold "${level}" in ledgr-data/config.json).`, "Threshold not saved", cx);
  }

  // ── spaces where ledgr is off (config.json spaces.disabled) ──────────
  // A session's space: as the hooks recorded it, else live from Herdr (config.js terminalSpace).
  sessionSpace(st, s) { return s ? st.spaceOf(s.terminal, s, terminalSpace) : null; }

  // A space as the person reads it: its name from spaces() (names change; the id is the key).
  spaceName(id) {
    if (!id) return "this space";
    try { const sp = spaces().find((x) => x.id === id); if (sp?.name) return sp.name; } catch { /* none */ }
    return `space ${String(id).slice(0, 10)}`;
  }

  // What the panel shows instead of lanes ({space, here}), or null: the shown session's space is off;
  // else, unless that session was picked (held, or from the session menu), the focused pane's space
  // is off. `here`: the off space is the focused pane's.
  offState(st, s) {
    if (this.demo) return this.demoOff ? { space: null, here: true } : null;
    const fsp = focused()?.space ?? null;
    if (s) {
      const sp = this.sessionSpace(st, s);
      if (spaceOff(this.cfg, sp)) return { space: sp, here: !fsp || sp === fsp };
      if (this.held === s.sessionId || this.override?.sid === s.sessionId) return null;
    }
    return spaceOff(this.cfg, fsp) ? { space: fsp, here: true } : null;
  }

  // The session menu's switch and the off state's button: spaces.disabled in ledgr-data/config.json,
  // the same compare-and-swap as the threshold. The writer follows the file (no chip there), the hooks
  // read it at every run (no instruction, no extraction), this panel re-reads it. Demo: memory only.
  setSpaceOff(space, off, cx) {
    if (this.demo) { this.demoOff = off; this.flash = `(demo) ${off ? OFF_HERE : "ledgr is on in this space again"}; not saved.`; cx.notify(); return; }
    if (!space) { this.flash = "No space to switch: Herdr names no focused space."; cx.notify(); return; }
    const name = this.spaceName(space);
    this.cfg = { ...this.cfg, spaces: { ...obj(this.cfg.spaces), disabled: withSpaceOff(this.cfg, space, off) } };
    this.prevCls = null;
    this.obsVer = undefined;
    const ok = off ? `ledgr is off in ${name}: no chips, no ⌘J, no instruction or extraction for its agents. Their items are kept; the session menu turns it on again.`
      : `ledgr is on in ${name} again.`;
    this.saveConfig((d) => { d.spaces = { ...obj(d.spaces), disabled: withSpaceOff(d, space, off) }; }, ok, "Not saved", cx);
  }

  // ── Clear all questions ──────────────────────────────────────────────
  // The YOUR QUESTIONS head's Clear N: every open or deferred parked question of the shown session that
  // has no branch goes to Closed by one `clear_questions` event (store.js on_clear_questions); branched
  // and rejoin_pending ones stay. Two clicks: the first arms it for CLEAR_ARM_MS ("Clear 3 questions? 1
  // branched kept"), the second sends it; "Clearing…" until store.json has it. Reopen works per item.
  clearQuestions(s, cx) {
    const st = this.viewStore(), now = Date.now();
    const { clear, kept } = st.clearable(s.sessionId);
    if (!clear.length) { this.clearAsk = null; this.flash = "No open or deferred parked question to clear in this session."; cx.notify(); return; }
    const armed = this.clearAsk?.sid === s.sessionId && now - this.clearAsk.at < CLEAR_ARM_MS;
    if (!armed) {
      const ask = this.clearAsk = { sid: s.sessionId, at: now };
      cx.timer.after(CLEAR_ARM_MS + 50, (cx) => { if (this.clearAsk === ask) { this.clearAsk = null; cx.notify(); } });
      cx.notify();
      return;
    }
    this.clearAsk = null;
    const words = clearedWords(clear.length, kept.length);
    if (this.demo) { st.on_clear_questions({}, st.d.sessions[s.sessionId], now); this.bump(); this.flash = `(demo) ${words}; not saved.`; cx.notify(); return; }
    const evId = this.post("clear_questions", { session_id: s.sessionId, keep: ["branched", "rejoin_pending"] }, { action: "clear_questions", sid: s.sessionId }, cx);
    this.clearing = { sid: s.sessionId, evId, at: now, n: clear.length };
    this.flash = words;
    cx.notify();
  }

  // The Clear control for the lane head: idle "Clear N", armed "Clear N questions? M branched kept",
  // pending "Clearing N…"; null when nothing is clearable.
  clearButton(t, st, s) {
    const now = Date.now(), c = this.clearing;
    if (c && c.sid === s.sessionId && now - c.at < 15000 && !st.d.ingested.includes(c.evId)) {
      return div().id("clear-q").flex_none().h(t.ts(18)).px(5).flex().items_center().rounded(5).text_size(t.ts(10.5)).text_color(t.dim).child(`Clearing ${c.n}…`);
    }
    const { clear, kept } = st.clearable(s.sessionId);
    if (!clear.length) return null;
    const armed = this.clearAsk?.sid === s.sessionId && now - this.clearAsk.at < CLEAR_ARM_MS;
    return div().id("clear-q").flex_none().h(t.ts(18)).px(5).flex().items_center().rounded(5).text_size(t.ts(10.5)).cursor_pointer()
      .when(armed, (el) => el.font_semibold().bg(t.blocked + "26").text_color(t.blocked))
      .when(!armed, (el) => el.text_color(t.dim).hover((x) => x.bg(t.hover).text_color(t.foreground)))
      .tooltip(armed ? "Click again to clear them; each one can be reopened from closed"
        : `Close the ${clear.length} open or deferred parked question${clear.length === 1 ? "" : "s"} of this session${kept.length ? `; ${kept.length} with a branch stay` : ""}. Reopen any from closed.`)
      .on_click((_e, cx) => { cx.stop_propagation(); this.clearQuestions(s, cx); })
      .child(armed ? clearConfirm(clear.length, kept.length) : clearLabel(clear.length));
  }

  // ── pins (docs/design/Pins.md 4) ─────────────────────────────────────
  // The PINS lane: its head (fold, search box, "N pins"), the selection bar while anything is
  // selected, then the shown session's open pins (five, then "N more"), "archived (N)", or, while a
  // query is typed, the search results of every session instead. One line per pin: a click (or Enter)
  // opens it in the detail dialog; its checkbox (or Space) puts it in the selection.
  pinsLane(out, t, st, s) {
    const open = !this.collapsed.pins;
    const mine = st.pinsIn(s.sessionId);
    const tog = (o) => this.setCollapsed("pins", !o);
    this.put(out, this.laneHead(t, "pins", "PINS", mine.length, open, tog, null, null, this.pinSearchBox(t), null, pinsWords, true),
      "lane:pins", () => tog(this.collapsed.pins));
    if (this.selPins(st).length) this.put(out, this.pinSelBar(t, st, s));
    if (!open) return;
    const q = this.pinQuery.trim();
    if (q) { this.pinResults(out, t, st, s, q); return; }
    for (const p of this.pinsMore ? mine : mine.slice(0, PINS_SHOWN)) this.rowEntry(out, t, st, s, "pin", p);
    if (!mine.length) this.put(out, div().px(6).py(3).text_size(t.ts(11.5)).text_color(t.dim).child(PINS_EMPTY));
    if (mine.length > PINS_SHOWN) this.pinFoldLine(out, t, "pins-more", "more:pins", this.pinsMore ? "fewer ‹" : `${mine.length - PINS_SHOWN} more ›`, () => { this.pinsMore = !this.pinsMore; });
    const arch = st.pinsIn(s.sessionId, { archived: true });
    if (arch.length) {
      this.pinFoldLine(out, t, "pins-arch", "arch:pins", `archived (${arch.length}) ${this.pinsArch ? "▾" : "›"}`, () => { this.pinsArch = !this.pinsArch; });
      if (this.pinsArch) for (const p of arch) this.rowEntry(out, t, st, s, "pin", p);
    }
  }

  pinFoldLine(out, t, id, key, label, fn) {
    this.put(out, div().id(id).flex_none().px(6).py(2).text_size(t.ts(11)).text_color(t.dim).cursor_pointer().rounded(5)
      .when(this.isCur(key), (el) => el.bg(t.selected))
      .hover((x) => x.bg(t.hover).text_color(t.foreground)).on_click((_e, cx) => { this.focusList(); fn(); cx.notify(); }).child(label), key, () => fn());
  }

  // The search box in the lane head: typing filters at once (the store is in memory; nothing is read or
  // posted). A click in it does not fold the lane; Esc clears the query.
  pinSearchBox(t) {
    return h_flex().id("pins-search").flex_1().min_w(80).h(t.ts(20)).px(5).gap(4).items_center().rounded(5).border_1().border_color(t.input).bg(t.background)
      .on_click((_e, cx) => cx.stop_propagation())
      .on_key_down((e, cx) => { if (e.key === "escape" && this.pinQuery) { this.setPinQuery(""); cx.stop_propagation(); cx.notify(); } })
      .child(svg(ICON("search")).size(10).flex_none().text_color(t.dim))
      .child(Input.new(this.pinSearch).flex_1().h_full().text_size(t.ts(11)).text_color(t.foreground));
  }

  setPinQuery(q) {
    this.pinQuery = String(q ?? "");
    try { this.pinSearch.set_value(this.pinQuery); } catch { /* the box follows at its next change */ }
  }

  // The selection, as pins that still exist, in pin creation order.
  selPins(st) {
    return [...this.pinSel].map((id) => st.pin(id)).filter(Boolean).sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0));
  }

  togglePinSel(st, p) {
    if (this.pinSel.has(p.id)) { this.pinSel.delete(p.id); return; }
    if (this.selPins(st).length >= LIMITS.pinsPerQuestion) { this.flash = `A question carries at most ${LIMITS.pinsPerQuestion} pins: ${handleWords(p.handle)} was not added.`; return; }
    this.pinSel.add(p.id);
  }

  // "3 selected · Ask about these 3 pins… · clear".
  pinSelBar(t, st, s) {
    const n = this.selPins(st).length;
    return h_flex().id("pins-sel").flex_none().flex_wrap().px(6).gap(8).items_center()
      .child(div().flex_none().text_size(t.ts(11)).text_color(t.accent).child(pinsSelectedWords(n)))
      .child(this.btn(t, "pins-ask", askAboutPinsWords(n), (_e, cx) => this.askAboutSelection(st, s, cx),
        { primary: true, tip: `Opens the capture box: the question you type there is parked here with the ${pinsWords(n)} as its context` }))
      .child(div().id("pins-sel-x").flex_none().px(4).rounded(4).text_size(t.ts(10.5)).text_color(t.dim).cursor_pointer()
        .hover((x) => x.bg(t.hover).text_color(t.foreground)).on_click((_e, cx) => { this.pinSel.clear(); cx.notify(); }).child("clear"));
  }

  // While a query is typed: every session's matches (store.js searchPins), grouped by session, the
  // shown one first; two toggles (archived too, this session only) and the count. The results are pin
  // rows like the lane's; a group head's Enter is its "open session".
  pinResults(out, t, st, s, q) {
    const scope = this.pinHereOnly ? "here" : "all";
    const r = st.searchPins(q, { here: s.sessionId, scope, archived: this.pinArchToo, limit: LIMITS.pinSearch });
    const tog = (id, label, on, fn) => div().id(id).flex_none().px(5).rounded(4).text_size(t.ts(10.5)).cursor_pointer()
      .when(on, (x) => x.bg(t.accent + "22").text_color(t.accent)).when(!on, (x) => x.text_color(t.dim).hover((y) => y.bg(t.hover)))
      .on_click((_e, cx) => { fn(); cx.notify(); }).child(label);
    const shown = r.groups.reduce((n, g) => n + g.pins.length, 0);
    this.put(out, h_flex().id("pins-found").flex_none().flex_wrap().px(6).gap(6).items_center()
      .child(div().flex_1().min_w(0).text_size(t.ts(10.5)).text_color(t.dim).child(r.total > shown ? `first ${shown} of ${r.total}` : `${r.total} match${r.total === 1 ? "" : "es"}`))
      .child(tog("pins-arch-too", "archived too", this.pinArchToo, () => { this.pinArchToo = !this.pinArchToo; }))
      .child(tog("pins-here-only", "this session only", this.pinHereOnly, () => { this.pinHereOnly = !this.pinHereOnly; })));
    if (!r.total) {
      const n = scope === "here" ? 1 : new Set(st.pins().filter((p) => p.status === "open" || (this.pinArchToo && p.status === "archived")).map((p) => p.sessionId)).size;
      this.put(out, div().px(6).py(3).text_size(t.ts(11.5)).text_color(t.dim).child(pinsSearchEmpty(q, n)));
    }
    for (const g of r.groups) {
      const x = st.d.sessions[g.sessionId] ?? null, here = g.sessionId === s.sessionId;
      this.put(out, this.pinGroupHead(t, st, s, g), `pgroup:${g.sessionId}`, () => { if (x && !here) this.showSession(g.sessionId); });
      for (const p of g.pins) this.rowEntry(out, t, st, s, "pin", p);
    }
  }

  // A search group's head: the session's name and agent label, "forgotten" when it is gone (the pins'
  // own `source` names it), and "open session" (as the session menu's click; it clears the query).
  pinGroupHead(t, st, s, g) {
    const x = st.d.sessions[g.sessionId] ?? null, src = g.pins[0]?.source ?? {};
    const here = g.sessionId === s.sessionId;
    return h_flex().id(`pins-g-${g.sessionId}`).flex_none().px(6).pt(4).gap(6).items_center().rounded(5)
      .when(this.isCur(`pgroup:${g.sessionId}`), (el) => el.bg(t.selected))
      .child(this.pill(t, agentLabel(x?.agent ?? src.agent, x?.profile ?? src.profile)))
      .child(div().flex_1().min_w(0).truncate().text_size(t.ts(11)).font_semibold().text_color(t.muted)
        .child(`${sessionWords(x ?? { ...src, sessionId: g.sessionId })}${here ? " (this session)" : ""}`))
      .when(!x, (el) => el.child(div().flex_none().text_size(t.ts(10.5)).text_color(t.dim).child("forgotten")))
      .when(Boolean(x) && !here, (el) => el.child(div().id(`pins-go-${g.sessionId}`).flex_none().px(5).rounded(4).text_size(t.ts(10.5)).text_color(t.accent).cursor_pointer()
        .hover((y) => y.bg(t.hover)).tooltip("Show that session in the panel, as the session menu does")
        .on_click((_e, cx) => { cx.stop_propagation(); this.showSession(g.sessionId); cx.notify(); }).child("open session")));
  }

  // What a click in the session menu does: show that session (held: hold it instead); clears the query.
  showSession(sid) {
    this.menu = false;
    if (this.held) { this.held = sid; try { localStorage.setItem("pinned", sid); } catch { /* none */ } }
    else this.override = { sid, terminal: focused()?.terminal ?? null };
    this.setPinQuery("");
  }

  // A pin row's checkbox: in or out of the selection (any session; at most LIMITS.pinsPerQuestion). Its
  // click gives the list the keyboard with the cursor on that row, and never opens the dialog.
  pinCheck(t, st, p, key) {
    const on = this.pinSel.has(p.id);
    return div().id(`pinc-${p.id}`).w(t.ts(12)).h(t.ts(12)).flex_none().flex().items_center().justify_center().rounded(3).border_1()
      .border_color(on ? t.accent : t.border).bg(on ? t.accent : t.background).text_size(t.ts(9)).text_color(t.solid_foreground ?? t.background).cursor_pointer()
      .tooltip(on ? "In the selection: click to take it out" : `Add it to a question (${LIMITS.pinsPerQuestion} pins at most)`)
      .on_click((_e, cx) => { cx.stop_propagation(); this.focusList(); this.cursor = key; this.togglePinSel(st, p); cx.notify(); })
      .when(on, (x) => x.child("✓"));
  }

  // Ask about these… (the selection), Ask here… and Branch… (a pin row): the capture box in pins mode
  // (docs/design/Pins.md 3.4) for the shown session; the box composes nothing about pins but the labels
  // given here. `then` ("trunk", "branch" or null) comes back through shared("ledgr.focus") (runThen).
  openPinsBox(st, s, pins, then, cx) {
    const list = [...pins].sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0)).slice(0, LIMITS.pinsPerQuestion);
    if (!list.length) { this.flash = "No pins selected."; cx.notify(); return; }
    if (then === "branch" && !this.branchable(s)) { this.flash = "Branching needs a Claude Code session with the ledgr hooks."; cx.notify(); return; }
    if (this.demo) { this.flash = `(demo) Would open the capture box to ask about ${list.map((p) => pinNameWords(p, s.sessionId)).join(", ")}${then === "branch" ? ", then the Branch confirmation" : ""}.`; cx.notify(); return; }
    openOverlay({ mod: "ledgr", kind: "dialog", width: 600, height: 340,
      props: { view: "capture", session: s.sessionId, terminal: s.terminal, pins: list.map((p) => ({ id: p.id, label: pinLabel(p, s.sessionId) })), then: then ?? null } });
  }

  askAboutSelection(st, s, cx) {
    const sel = this.selPins(st);
    if (!sel.length) { this.flash = "No pins selected: check one or more in the PINS lane or in a search."; cx.notify(); return; }
    this.openPinsBox(st, s, sel, null, cx);
  }

  // A question parked from the box with `then` (Ask here…, Branch… on a pin): once it is in the store
  // (within pinning.js THEN_MS of the box's message), its dialog opens; "trunk" says how to send it,
  // "branch" opens the dialog on its Branch confirmation.
  runThen(st, cx) {
    const r = this.thenReq;
    if (thenStale(r)) { this.thenReq = null; return; }
    const it = st.item(r.item), s = it ? st.d.sessions[it.anchor?.sessionId] : null;
    if (!it || !s) return;
    this.thenReq = null;
    cx.timer.after(0, (cx) => {
      if (r.then === "branch") this.openDetail("question", it.id, s.sessionId, { open: "confirm" }, cx);
      else {
        this.openDetail("question", it.id, s.sessionId, {}, cx);
        const n = st.pinsOf(it).length || r.pins, L = stageLabels(this.pasteOn());
        this.flash = `${H(it)} parked with ${pinsWords(n)}. ${L.ask} ${this.pasteOn() ? "pastes it into the prompt" : "copies it and focuses the pane"}; nothing is sent.`;
      }
      cx.notify();
    });
  }

  pill(t, text, color) {
    return div().flex_none().px(5).py(0.5).rounded(4).border_1().border_color(t.border).text_size(t.ts(10)).text_color(color ?? t.muted).child(text);
  }

  // bare (2026-12-03, props.bare, see render): what Files and Changes do when bare, a 32 px header with no
  // line under it, the title medium at 12.5, and their 14 px inset so the titles line up when the person
  // switches panels. 32 px is the height at the default text size; the tallest control here is the
  // session button (t.ts(26)), so at a larger ui.textScale the header grows to that plus 2 px and no more,
  // which keeps every control inside it (Files has one text size and a fixed 32). Not bare: 42 px, a
  // line, the title semibold at 13, a 10 px inset, as before.
  header(t, st, s, off = null, bare = false) {
    const away = !s ? this.away : null;
    const name = s ? sessionWords(s) : away ? (away.agent ? "no ledgr session yet" : "no agent here") : "no session";
    const held = Boolean(this.held && s && this.held === s.sessionId);
    return h_flex().h(bare ? Math.max(32, t.ts(26) + 2) : t.ts(42)).flex_none().px(bare ? 14 : 10).gap(6).items_center()
      .when(!bare, (el) => el.border_b(1).border_color(t.border))
      .child((bare ? div().font_medium() : div().font_semibold()).flex_none().text_size(t.ts(bare ? 12.5 : 13)).child("ledgr"))
      .child(h_flex().id("lg-session").flex_1().min_w(0).h(t.ts(26)).px(6).gap(5).items_center().rounded(6).cursor_pointer()
        .hover((x) => x.bg(t.hover)).on_click((_e, cx) => { this.menu = !this.menu; cx.notify(); })
        .when(Boolean(s), (el) => el.child(div().id("lg-agent").flex_none().tooltip(this.asksTip(s)).child(this.pill(t, agentLabel(s.agent, s.profile)))))
        .when(Boolean(away?.agent), (el) => el.child(this.pill(t, away.name)))
        .when(Boolean(s?.parentSessionId), (el) => el.child(h_flex().id("lg-br-pill").flex_none().gap(3).px(5).py(0.5).rounded(4).items_center().bg(t.accent + "22")
          .tooltip(`Branch of ${st.d.sessions[s.parentSessionId]?.sessionName || String(s.parentSessionId).slice(0, 8)}${s.forkTurn !== undefined && s.forkTurn !== null ? `, forked at its turn ${s.forkTurn}` : ""}`)
          .child(svg(ICON("git-branch")).size(10).text_color(t.accent)).child(div().text_size(t.ts(10)).text_color(t.accent).child(`branch · depth ${s.depth ?? 1}`))))
        .child(div().flex_1().min_w(0).truncate().text_size(t.ts(12)).text_color(t.muted).child(name))
        .when(Boolean(s?.terminal || away), (el) => el.child(div().flex_none().text_size(t.ts(10.5)).text_color(t.dim).child(P(s?.terminal ?? away.terminal))))
        .child(svg(ICON(this.menu ? "chevron-down" : "chevron-right")).size(11).flex_none().text_color(t.dim)))
      // Held: an accent "held" pill, unmistakable. Following focus: a faint "hold". Text only: the pin
      // icon belongs to the PINS lane (docs/design/Pins.md 4.9).
      .when(Boolean(s), (el) => el.child(h_flex().id("lg-hold").h(t.ts(22)).flex_none().px(6).items_center().justify_center().rounded(6).cursor_pointer()
        .when(held, (x) => x.bg(t.accent + "26"))
        .when(!held, (x) => x.opacity(0.6))
        .tooltip(held ? "Held on this session; click to follow focus" : "Following the focused pane; click to hold this session")
        .hover((x) => x.bg(t.hover).opacity(1))
        .on_click((_e, cx) => {
          this.held = held ? null : s.sessionId;
          try { localStorage.setItem("pinned", this.held ?? ""); } catch { /* none */ }
          cx.notify();
        })
        .child(div().text_size(t.ts(10.5)).when(held, (x) => x.font_semibold()).text_color(held ? t.accent : t.dim).child(held ? "held" : "hold"))))
      .when(Boolean(s), (el) => el.child(div().flex_none().text_size(t.ts(11)).text_color(s.state === "working" ? t.working : t.dim)
        .child(`turn ${s.turn}${s.state === "working" ? " · working" : s.state === "ended" ? " · ended" : ""}`)))
      .when(Boolean(off), (el) => el.child(this.pill(t, "off", t.dim)))
      // A cold session (retention Phase 2): a dim "older" pill, its tooltip naming the file.
      .when(Boolean(s?.cold?.file) && Boolean(this.coldOf(s?.sessionId, st)), (el) => el.child(div().id("lg-older-pill").flex_none().tooltip(olderPillTip(s.cold.file)).child(this.pill(t, "older", t.dim))))
      // The demo: a pill that leaves it (the command's second run, leaveDemo); the preview build's forced demo
      // cannot be left, so there it stays the plain pill.
      .when(this.demo, (el) => el.child(FORCE_DEMO ? this.pill(t, DEMO_PILL, t.accent)
        : div().id("lg-demo").flex_none().rounded(4).cursor_pointer().tooltip(DEMO_LEAVE_TIP).hover((x) => x.bg(t.hover))
          .on_click((_e, cx) => { cx.stop_propagation(); this.leaveDemo(cx); })
          .child(this.pill(t, DEMO_LEAVE_PILL, t.accent))))
      // The settings dialog (text scale, threshold, closing list, the switches, branch depth, off spaces).
      .child(div().id("lg-settings").flex_none().w(t.ts(24)).h(t.ts(22)).flex().items_center().justify_center().rounded(6).cursor_pointer()
        .tooltip("Settings: text size, threshold, closing list, paste, motion, branch depth, off spaces")
        .hover((x) => x.bg(t.hover))
        .on_click((_e, cx) => { cx.stop_propagation(); this.openSettings(this.demo, cx); })
        .child(svg(ICON("settings")).size(13).text_color(t.dim)));
  }

  // How this session's agent declares or yields its asks (adapters.js): a tooltip line, then the
  // config folder the hooks recorded for it (the profile in "claude · work").
  asksTip(s) {
    const m = asksMode(adapterOf(this.adapters, s), this.cfg);
    const h = String(home() ?? ""), d = s?.configDir ? String(s.configDir) : "";
    const dir = d && h && d.startsWith(`${h}/`) ? `~${d.slice(h.length)}` : d;
    return `${m.word}: ${m.tip}${dir ? ` Config folder: ${dir} (profile ${s.profile ?? "unknown"}).` : ""}`;
  }

  // Branch sessions are listed under their parent, indented, not at the top level. Live sessions are
  // grouped by agent, each group headed by how that agent's asks arrive (declares asks, extractor
  // only, no asks). Sessions whose terminal is gone offer Forget (two clicks): the session, its items
  // and its branches go. Cold sessions (retention Phase 2) leave the groups and ENDED for a folded
  // "OLDER SESSIONS (N)" line at the bottom (olderShown): each row with its counts from the stub (store.js
  // countsOf: "N open", "◆ b" when b), a dim "idle 9 d", or "can't read" when the writer cannot read its
  // file. Every count in the menu is countsOf's.
  sessionMenu(t, st, sid) {
    const all = st.sessionsList();
    const isCold = (s) => Boolean(this.coldOf(s.sessionId, st));
    const list = all.filter((s) => !isCold(s)), older = all.filter(isCold);
    const ids = new Set(list.map((s) => s.sessionId));
    const kids = new Map();
    for (const s of list) if (s.parentSessionId && ids.has(s.parentSessionId)) kids.set(s.parentSessionId, [...(kids.get(s.parentSessionId) ?? []), s]);
    const flat = (s, d) => [[s, d], ...(d < 6 ? (kids.get(s.sessionId) ?? []).flatMap((c) => flat(c, d + 1)) : [])];
    const roots = list.filter((s) => !(s.parentSessionId && ids.has(s.parentSessionId)));
    const groups = [];
    for (const s of roots.filter((x) => x.state !== "ended")) {
      const k = `${String(s.sessionId).startsWith("herdr:") ? "herdr:" : ""}${agentLabel(s.agent, s.profile)}`;
      let g = groups.find((x) => x.k === k);
      if (!g) groups.push(g = { k, s, rows: [] });
      g.rows.push(...flat(s, 0));
    }
    const groupHead = (g) => {
      const m = asksMode(adapterOf(this.adapters, g.s), this.cfg);
      return h_flex().id(`lg-g-${g.k}`).px(8).pt(6).pb(2).gap(6).items_center().tooltip(m.tip)
        .child(div().text_size(t.ts(10.5)).font_semibold().text_color(t.dim).child(`${agentLabel(g.s.agent, g.s.profile).toUpperCase()}${g.k.startsWith("herdr:") ? " (NO HOOKS)" : ""}`))
        .child(div().text_size(t.ts(10.5)).text_color(m.word === "declares asks" ? t.accent : t.dim).child(m.word));
    };
    const ended = roots.filter((s) => s.state === "ended").flatMap((s) => flat(s, 0));
    // OLDER SESSIONS: a cold branch session under its cold parent, the rest at the top of the fold.
    const oIds = new Set(older.map((s) => s.sessionId)), oKids = new Map();
    for (const s of older) if (s.parentSessionId && oIds.has(s.parentSessionId)) oKids.set(s.parentSessionId, [...(oKids.get(s.parentSessionId) ?? []), s]);
    const oFlat = (s, d) => [[s, d], ...(d < 6 ? (oKids.get(s.sessionId) ?? []).flatMap((c) => oFlat(c, d + 1)) : [])];
    const olderRows = older.filter((s) => !(s.parentSessionId && oIds.has(s.parentSessionId))).flatMap((s) => oFlat(s, 0));
    const olderOpen = this.olderShown(st, sid);
    const now = Date.now();
    const row = ([s, depth], cold = false) => {
      const c = typeof st.countsOf === "function" ? st.countsOf(s.sessionId) : null;
      const open = c ? c.open : st.itemsOf(s.sessionId).filter((it) => st.counts(it)).length;
      const offThere = !this.demo && spaceOff(this.cfg, this.sessionSpace(st, s));
      const gone = !this.demo && !this.parentLive(s);
      const asking = this.forgetAsk === s.sessionId;
      const fault = cold && Boolean(s.cold?.fault);
      return h_flex().id(`lg-s-${s.sessionId}`).h(t.ts(26)).pr(8).pl(8 + depth * 14).gap(6).items_center().rounded(6).cursor_pointer()
        .when(s.sessionId === sid, (el) => el.bg(t.selected)).hover((x) => x.bg(t.hover))
        .on_click((_e, cx) => {
          this.menu = false;
          if (this.held) { this.held = s.sessionId; try { localStorage.setItem("pinned", s.sessionId); } catch { /* none */ } }
          else this.override = { sid: s.sessionId, terminal: focused()?.terminal ?? null };
          cx.notify();
        })
        .when(depth > 0, (el) => el.child(svg(ICON("git-branch")).size(11).flex_none().text_color(t.accent)))
        .child(this.pill(t, agentLabel(s.agent, s.profile)))
        .child(div().flex_1().min_w(0).truncate().text_size(t.ts(12)).child(sessionWords(s)))
        .when(Boolean(s.terminal), (el) => el.child(div().flex_none().text_size(t.ts(10.5)).text_color(t.dim).child(P(s.terminal))))
        .when(!cold, (el) => el.child(div().flex_none().text_size(t.ts(11)).text_color(open && !offThere ? t.accent : t.dim).child(offThere ? "off" : open ? `${open} open` : gone ? "gone" : s.state)))
        // An older session: its counts from the stub (or "can't read"), and how long it has been idle.
        .when(cold && fault, (el) => el.child(div().flex_none().text_size(t.ts(11)).text_color(t.blocked).child("can't read")))
        .when(cold && !fault && open > 0, (el) => el.child(div().flex_none().text_size(t.ts(11)).text_color(offThere ? t.dim : t.accent).child(offThere ? "off" : `${open} open`)))
        .when(cold && !fault && Number(c?.b) > 0, (el) => el.child(div().flex_none().text_size(t.ts(11)).font_semibold().text_color(t.blocked).child(`◆ ${c.b}`)))
        .when(cold, (el) => el.child(div().flex_none().text_size(t.ts(10.5)).text_color(t.dim).child(idleWords(now - touchedOf(st, s)))))
        .when(gone && !asking, (el) => el.child(div().id(`lg-f-${s.sessionId}`).flex_none().px(5).rounded(4).text_size(t.ts(10.5)).text_color(t.dim)
          .hover((x) => x.bg(t.hover).text_color(t.foreground)).tooltip("Forget this session, its items and its branches")
          .on_click((_e, cx) => { cx.stop_propagation(); this.forgetAsk = s.sessionId; cx.notify(); }).child("forget")))
        .when(asking, (el) => el
          .child(div().id(`lg-fy-${s.sessionId}`).flex_none().px(5).rounded(4).text_size(t.ts(10.5)).bg(t.blocked + "26").text_color(t.blocked)
            .on_click((_e, cx) => { cx.stop_propagation(); this.forget(s, cx); this.menu = false; cx.notify(); }).child("forget + branches"))
          .child(div().id(`lg-fn-${s.sessionId}`).flex_none().px(5).rounded(4).text_size(t.ts(10.5)).text_color(t.dim)
            .on_click((_e, cx) => { cx.stop_propagation(); this.forgetAsk = null; cx.notify(); }).child("keep")));
    };
    const sw = this.spaceSwitch(t);
    return v_flex().flex_none().max_h(220).id("lg-menu").overflow_y_scrollbar().px(6).py(4).gap(1).border_b(1).border_color(t.border).bg(t.surface)
      .when(Boolean(sw), (el) => el.child(sw))
      .children(groups.flatMap((g) => [groupHead(g), ...g.rows.map((r) => row(r))]))
      .when(ended.length > 0, (el) => el.child(div().px(8).pt(6).pb(2).text_size(t.ts(10.5)).font_semibold().text_color(t.dim).child("ENDED SESSIONS")))
      .children(ended.map((r) => row(r)))
      .when(older.length > 0, (el) => el.child(div().id("lg-older").px(8).pt(6).pb(2).rounded(5).cursor_pointer().text_size(t.ts(10.5)).font_semibold().text_color(t.dim)
        .hover((x) => x.bg(t.hover).text_color(t.foreground))
        .tooltip("Sessions nobody touched for a while: store.json keeps their record, their items wait in ledgr-data/cold/ and are read when you show one")
        .on_click((_e, cx) => { cx.stop_propagation(); this.olderOpen = !olderOpen; cx.notify(); })
        .child(olderSessionsWords(older.length, olderOpen))))
      .when(olderOpen, (el) => el.children(olderRows.map((r) => row(r, true))))
      .when(!all.length, (el) => el.child(div().px(8).py(6).text_size(t.ts(11.5)).text_color(t.dim).child("No sessions yet.")));
  }

  // The OLDER SESSIONS fold: as the person last clicked it; until then open while the shown session is cold.
  olderShown(st, sid) {
    if (this.olderOpen !== null) return this.olderOpen;
    return Boolean(sid && this.coldOf(sid, st));
  }

  // The focused pane has no ledgr session (current()): say so, and why it may not have one yet.
  awayState(t, away) {
    const line = (s) => div().text_size(t.ts(11.5)).text_color(t.dim).child(s);
    return away.agent
      ? v_flex().p(8).gap(6)
        .child(div().text_size(t.ts(12.5)).text_color(t.muted).child(`No ledgr session for ${P(away.terminal)} (${away.name}) yet.`))
        .child(line("It joins at its next prompt or turn end, when ledgr's hooks report it. ⌘J already parks a question for it."))
        .child(line("Still nothing after a turn? That agent may read another settings file than the one ledgr's hooks are in: a Claude Code started with its own CLAUDE_CONFIG_DIR (a second account, say) needs the three hook entries in that folder's settings.json: ./install.sh offers each Claude config folder it finds."))
        .child(line("The session menu (›) shows the others."))
      : v_flex().p(8).gap(6)
        .child(div().text_size(t.ts(12.5)).text_color(t.muted).child(`${P(away.terminal)} runs no agent ledgr knows.`))
        .child(line("Focus an agent's pane, or pick a session from the menu (›)."));
  }

  // The session menu's first row: ledgr off (or on) in the focused pane's space, by its name.
  spaceSwitch(t) {
    const fsp = this.demo ? null : focused()?.space ?? null;
    if (!fsp && !this.demo) return null;
    const isOff = this.demo ? this.demoOff : spaceOff(this.cfg, fsp), name = this.demo ? "demo space" : this.spaceName(fsp);
    return h_flex().id("lg-space").h(t.ts(26)).px(8).gap(6).items_center().rounded(6).cursor_pointer().hover((x) => x.bg(t.hover))
      .tooltip(isOff ? `Turn ledgr on again in ${name}: chips, ⌘J, the instruction and extraction come back, with the items kept`
        : `Turn ledgr off in ${name}: no chips, no ⌘J, no instruction or extraction for its agents; items are kept (ledgr-data/config.json spaces.disabled)`)
      .on_click((_e, cx) => { this.menu = false; this.setSpaceOff(fsp, !isOff, cx); })
      .child(div().flex_1().min_w(0).text_size(t.ts(12)).text_color(isOff ? t.accent : t.foreground).child(spaceToggleWords(isOff)))
      .child(div().flex_none().max_w(140).truncate().text_size(t.ts(10.5)).text_color(t.dim).child(name));
  }

  // ledgr is off where the panel looks (offState): the state, and the switch to turn it on.
  offView(t, off) {
    const line = (x) => div().text_size(t.ts(11.5)).text_color(t.dim).child(x);
    const name = this.spaceName(off.space);
    return v_flex().p(8).gap(6)
      .child(div().text_size(t.ts(12.5)).text_color(t.muted).child(off.here ? OFF_HERE : `ledgr is off in ${name}`))
      .child(line(`${off.here ? `In this space${off.space ? ` (${name})` : ""}` : `In ${name}`}: no chips, no ⌘J, and no ledgr instruction or extraction for the agents. Items recorded before are kept and show again when it is on.`))
      .child(h_flex().gap(6).items_center()
        .child(this.btn(t, "space-on", spaceToggleWords(true, off.here), (_e, cx) => this.setSpaceOff(off.space, false, cx),
          { primary: true, tip: `Take ${name} out of spaces.disabled in ledgr-data/config.json` })))
      .child(line("The session menu (›) has the same switch and the sessions in other spaces."));
  }

  emptyState(t) {
    const line = (s) => div().text_size(t.ts(11.5)).text_color(t.dim).child(s);
    return v_flex().p(8).gap(6)
      .child(div().text_size(t.ts(12.5)).text_color(t.muted).child("No ledgr sessions yet."))
      .child(line(this.liveText === null && !this.fallback()
        ? "ledgr-data/store.json does not exist yet: no writer has run. ⌘J still parks a question for any agent pane."
        : "Sessions appear when a Claude session with the ledgr hooks starts, prompts or stops."))
      .child(line("⌘J park a question · ⌘⇧J this panel · herdr-app do ledgr.demo shows sample data"));
  }

  // `note`: extraction running (spinner). `status`: a quiet word in the header, never a fold
  // (the asks lane says "agent working" while the turn runs).
  // `extra`: a control drawn before the count (YOUR QUESTIONS' Clear N). `statusTip`: the
  // status word's tooltip (the asks lane: who owns the closing list, asks.handoff). `countWord`: how
  // the count reads ("N open" by default; the PINS lane's "N pins"); `grow`: the extra, not the title,
  // takes the free width (the PINS lane's search box). A click gives the list the keyboard; the cursor
  // on a lane head (`lane:<key>`) draws it `selected`, and Enter folds it as the click does.
  laneHead(t, key, title, count, open, onToggle, note, status, extra, statusTip, countWord = (n) => `${n} open`, grow = false) {
    return h_flex().id(`lane-${key}`).flex_none().h(t.ts(24)).px(4).mt(4).gap(6).items_center().rounded(5).cursor_pointer()
      .when(this.isCur(`lane:${key}`), (el) => el.bg(t.selected))
      .on_click((_e, cx) => { this.focusList(); onToggle(!open); cx.notify(); })
      .child(svg(ICON(open ? "chevron-down" : "chevron-right")).size(11).flex_none().text_color(t.dim))
      .child(div().when(!grow, (x) => x.flex_1()).when(grow, (x) => x.flex_none()).text_size(t.ts(10.5)).font_semibold().text_color(t.dim).child(title))
      .when(Boolean(note), (el) => el.child(h_flex().flex_none().gap(4).items_center()
        .child(svg(ICON("spinner")).size(11).text_color(t.working).when(this.animOn(), (x) => x.spin(900)))
        .child(div().text_size(t.ts(10.5)).text_color(t.working).child(note))))
      .when(!note && Boolean(status), (el) => el.child(div().id(`lane-${key}-status`).flex_none().text_size(t.ts(10.5)).text_color(t.working).opacity(0.75)
        .when(Boolean(statusTip), (x) => x.tooltip(statusTip)).child(status)))
      .when(Boolean(extra), (el) => el.child(extra))
      .child(div().flex_none().text_size(t.ts(11)).text_color(count ? t.accent : t.dim).child(countWord(count)));
  }

  // The asks lane's fold belongs to the person: only a click (or ledgr.fold-asks) changes it, and it
  // is kept across reloads. ui.foldAsksWhileWorking: true restores the Phase 1 rule (folded while
  // the agent works, open at each stop; a click holds until the next stop).
  asksOpen(s) {
    if (this.cfg.ui?.foldAsksWhileWorking !== true) return !this.collapsed.asks;
    const m = this.asksManual;
    if (m && m.sid === s.sessionId && m.stopAt === (s.lastStopAt ?? 0)) return m.open;
    return s.state !== "working";
  }

  setAsksOpen(s, open) {
    if (this.cfg.ui?.foldAsksWhileWorking === true) this.asksManual = { sid: s.sessionId, stopAt: s.lastStopAt ?? 0, open };
    else this.setCollapsed("asks", !open);
  }

  setCollapsed(key, folded) {
    this.collapsed[key] = Boolean(folded);
    try { localStorage.setItem("lanes", JSON.stringify(this.collapsed)); } catch { /* memory only */ }
  }

  // The lanes (docs/design/Detail.md 1.5): every line is a direct child of `ledgr-list`, and every line a
  // click acts on is an entry of the keyboard cursor (put): lane heads, rows, fold lines, a turn's error line, the
  // list's paste block (`sheet`), the quiet line and the fold lines behind it ("unconfirmed (N)", "below threshold
  // (N)" and the rest: quietLines). ASKED OF YOU is one flat list since 2026-12-10 (Detail.md 19): no turn group
  // heads (their cursor key, "group" and the turn, is gone), one paste block (`sheet`, was `sheet:<turn>`), one
  // below-threshold fold (`sug`, was `sug:<turn>`).
  body(t, st, s) {
    const now = Date.now();
    const items = st.itemsOf(s.sessionId);
    // Where each item is drawn (listing.js placeOf, Asks.md 7.1): the lanes' one age rule. A counted ask stays
    // in ASKED OF YOU however old; OLDER THAN A DAY holds old suggestions and old parked questions.
    const at = { threshold: st.threshold, now }, placed = (p) => (it) => placeOf(it, at) === p;
    const asks = items.filter(placed("asks"));
    const mine = items.filter(placed("mine"));
    // Rows that just left a lane are drawn in place for their fade (ghostRow), never counted.
    const gh = this.ghostItems(s.sessionId);
    const out = [];
    const put = (el, key, enter) => this.put(out, el, key, enter);
    const draw = (it, child = false) => (it.__ghost ? put(this.ghostRow(t, st, s, it)) : this.rowEntry(out, t, st, s, "item", it, { child }));
    const rule = () => put(div().h(1).mx(4).my(6).bg(t.border));

    this.pinsLane(out, t, st, s);
    rule();
    // A cold session whose items are not in the shown store yet: what is happening instead of its lanes (its
    // pins above are in the store and show as usual).
    const cold = this.coldShown(st, s);
    if (cold) { this.coldLines(out, t, st, s, cold); return out; }
    // Gone on without its older items (cold_reset): said, dim, above its lanes.
    if (s.coldLost && typeof s.coldLost === "object") put(div().id("cold-lost").px(6).py(3).text_size(t.ts(11)).text_color(t.dim).child(coldLostWords(s.coldLost)));
    const togMine = (open) => this.setCollapsed("mine", !open);
    put(this.laneHead(t, "mine", "YOUR QUESTIONS", mine.filter((it) => it.status === "open").length,
      !this.collapsed.mine, togMine, null, null, this.clearButton(t, st, s)), "lane:mine", () => togMine(this.collapsed.mine));
    if (!this.collapsed.mine) {
      const sorted = [...mine, ...gh.filter(isHuman)].sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
      for (const it of sorted) draw(it);
      if (!sorted.length) put(div().px(6).py(3).text_size(t.ts(11.5)).text_color(t.dim).child("No parked questions. ⌘J parks one, even mid-stream."));
      const brs = st.branchesOf(s.sessionId).filter((b) => this.branchVisible(b));
      if (brs.length) {
        const live = brs.filter((b) => !["refused", "failed", "closed", "ended", "nostart"].includes(this.branchLive(b))).length;
        put(h_flex().id("lane-branches").flex_none().h(t.ts(22)).px(6).mt(6).gap(6).items_center()
          .child(svg(ICON("git-branch")).size(11).flex_none().text_color(t.dim))
          .child(div().flex_1().text_size(t.ts(10.5)).font_semibold().text_color(t.dim).child("BRANCHES"))
          .child(div().flex_none().text_size(t.ts(11)).text_color(live ? t.accent : t.dim).child(`${live} live`)));
        for (const br of brs) this.rowEntry(out, t, st, s, "branch", br);
      }
    }

    rule();
    const pend = st.pendingTurn(s.sessionId);
    const asksOpen = this.asksOpen(s);
    const togAsks = (open) => this.setAsksOpen(s, open);
    put(this.laneHead(t, "asks", "ASKED OF YOU", asks.filter((it) => st.counts(it)).length, asksOpen, togAsks,
      pend !== null ? `extracting turn ${pend}` : null, s.state === "working" ? "agent working" : null, null,
      HANDOFF_WORDS[handoffOf(this.cfg)]), "lane:asks", () => togAsks(!this.asksOpen(s)));
    if (asksOpen) {
      const th = st.threshold;
      // One flat list (2026-12-10, Detail.md 19; listing.js askList): no group by turn, so an open ask of an older turn
      // is never folded under its turn's head. The cards first (what blocks), then the lines, the newest turn first in
      // each; the asks below the threshold are the one "below threshold (N)" fold behind the quiet line (quietLines).
      const { listed } = askList([...asks, ...gh.filter(isAgentAsk)], th);
      // A turn whose asks were not extracted: its error line, naming its turn, with Retry, a line of its own at the top
      // of the list, newest first: each of the last ten turns', and an older turn's that still has an ask here.
      const turnsRec = st.d.turns[s.sessionId] ?? {}, askTurns = new Set(asks.map((it) => Number(it.anchor?.turn)));
      const errTurns = Object.entries(turnsRec).filter(([n, r]) => r?.asks?.source === "error" && (Number(n) >= s.turn - 10 || askTurns.has(Number(n))))
        .map(([n]) => Number(n)).sort((a, b) => b - a);
      for (const turn of errTurns) this.errorLine(out, t, s, turn, st.turnInfo(s.sessionId, turn));
      // Each row's turn tag, drawn only when the listed asks come from more than one turn (rowModel reads ctx.turnTag).
      this.ctx = { ...this.ctx, turnTag: manyTurns(listed) };
      for (const it of listed) {
        draw(it);
        for (const c of items.filter((c) => c.parentId === it.id && isHuman(c) && !isClosed(c))) draw(c, true);
      }
      if (!listed.length && !errTurns.length) put(div().px(6).py(3).text_size(t.ts(11.5)).text_color(t.dim).child("Nothing asked of you in this session."));
      // The one paste block (listing.js sheetModel) under the last row: the share of the listed asks that are answered,
      // and the button that pastes every answer waiting, whatever its turn: the listed asks', and those of the asks
      // below the threshold, the fold's and the old ones in OLDER THAN A DAY (Reader copyAnswers' rule).
      const below = items.filter((it) => isAgentAsk(it) && isSuggestion(it, th) && (placed("asks")(it) || placed("older")(it)));
      const sm = sheetModel({ rows: listed, below, paste: this.pasteOn(), terminal: s.terminal });
      if (sm.show) this.pasteBlock(out, t, s, sm);
    }
    // Everything quiet (the candidates, the asks below the threshold, OLDER THAN A DAY, DEFERRED, CLOSED and its archived
    // rows): one line at the bottom of ASKED OF YOU, drawn whether the lane is open or not, as the footer was.
    this.quietLines(out, t, st, s, items, at);
    return out;
  }

  // The list's paste block (2026-12-08, chartr P-0013; docs/design/Detail.md 12; one for the list since 2026-12-10,
  // section 19), listing.js sheetModel's: a thin bar, the share of the cards and lines that are answered (its name and
  // tooltip "N of M answered"; none when no ask is drawn as a card or a line), then the dialog rail's own button
  // (views.js shareBar, primaryButton): the paste icon, "Paste N" ("Copy N" with ui.pasteIntoPrompt off), the keycap
  // ⌘↵; off with nothing to paste, its tooltip saying why. No words beside it. One entry of the cursor (`sheet`, was
  // `sheet:<turn>`): Enter, a click or ⌘Enter (pasteKey) stages one answer sheet of every answer waiting, whatever its
  // turn (Reader copyAnswers).
  pasteBlock(out, t, s, sm) {
    const paste = (cx) => { if (sm.n > 0) this.copyAnswers(s, null, cx); };
    this.put(out, v_flex().id("sheet").flex_none().px(6).pt(4).pb(6).gap(8).rounded(6)
      .when(this.isCur("sheet"), (el) => el.bg(t.selected))
      .when(Boolean(sm.bar), (el) => el.child(shareBar(t, "sheet-bar", sm.share, sm.bar?.tip)))
      .child(primaryButton(t, { ...sm.button, id: "copy-sheet", icon: "paste", onClick: (_e, cx) => paste(cx) })), "sheet", paste);
  }

  // ⌘Enter (keys.json mod:ledgr `btw`) while the list itself holds the keyboard (chartr P-0013: the paste block's
  // keycap): every answer waiting, whatever its turn (2026-12-10, Detail.md 19; the cursor's turn's before), through
  // Reader copyAnswers as the block's click. Every shown copy gets the command: the capture box's ⌘Enter is its
  // /btw and the dialog's pastes from its own answer box, and neither leaves the keyboard with the list.
  pasteKey(cx) {
    let mine = false;
    try { mine = this.keys.is_focused(); } catch { /* none */ }
    if (!mine) return;
    const st = this.viewStore(), sid = this.current(st), s = sid ? st.d.sessions[sid] : null;
    if (!s || this.offState(st, s) || this.coldShown(st, s)) return;
    if (!this.answersWaiting(st, sid)) { this.flash = "No answer waiting to paste in this session."; return; }
    this.copyAnswers(s, null, cx);
  }

  // Whether the session has an answer the sheet would carry (Reader copyAnswers' rule: an open ask with an answer
  // typed or picked, whatever its turn).
  answersWaiting(st, sid) { return st.itemsOf(sid).some((it) => isAgentAsk(it) && it.status === "open" && this.answerOf(it)); }

  // The quiet line (2026-12-08, chartr P-0013; docs/design/Detail.md 12): one closed line at the bottom of ASKED OF YOU
  // naming what is behind it with its counts (listing.js quietOf: "1 unconfirmed · 3 closed"), a 1 px line above it
  // and a chevron at its right; none when nothing is behind it. Its click, Enter on it (cursor key `quiet`) and the
  // command `quiet` open or close it (quietShown). Lit once, while closed, when a new candidate arrives (the
  // candidates' light, unc:<session>, which lights "unconfirmed (N)" when it is open). Open, the folds the footer held
  // and the candidates' line, each a line of its own, closed or open as the person left it, with today's rows and
  // actions: "unconfirmed (N)" (unconfirmedFold: per session), "below threshold (N)" (suggestions: per session; since
  // 2026-12-10, Detail.md 19, the one fold of the asks below the threshold, each turn's group's before), "older than a
  // day (N)", "deferred (N)" and "closed (N)" with its archived rows (this.folds, every session; OLDER THAN A DAY opens
  // on its own for a cold session: foldOpen); a part with nothing is not drawn, but CLOSED is while the archive holds
  // the session's rows. A new suggestion lights it while it is closed, as a new candidate does (sug:<session>).
  quietLines(out, t, st, s, items, at) {
    const sid = s.sessionId, arch = this.archivedNow(st, s), placed = (p) => (it) => placeOf(it, at) === p;
    const q = quietOf(items, { ...at, archived: arch.n });
    if (!q.any) return;
    const open = this.quietShown(st, s), f = open ? null : this.fxOf(`unc:${sid}`) ?? this.fxOf(`sug:${sid}`);
    const tog = () => this.toggleQuiet(st, s);
    this.put(out, h_flex().id("quiet-line").flex_none().relative().h(t.ts(32)).mt(4).px(6).gap(8).items_center().border_t(1).border_color(t.border).cursor_pointer()
      .when(this.isCur("quiet"), (el) => el.bg(t.selected))
      .hover((x) => x.bg(t.hover))
      .role("button").accessibility_label(q.words).tooltip(QUIET_TIP)
      .on_click((_e, cx) => { this.focusList(); tog(); cx.notify(); })
      .when(Boolean(f), (el) => el.child(this.glow("quiet-glow", t.accent + "26", f, 0)))
      .child(div().flex_1().min_w(0).truncate().text_size(t.ts(11.5)).text_color(t.dim).child(q.words))
      .child(svg(ICON(open ? "chevron-down" : "chevron-right")).size(16).flex_none().text_color(t.dim)), "quiet", () => tog());
    if (!open) return;
    const unc = candidatesOf(items);
    if (unc.length) this.unconfirmedFold(out, t, st, s, unc);
    const sug = askList(items.filter(placed("asks")), at.threshold).below;
    if (sug.length) this.suggestions(out, t, st, s, sug);
    for (const [key, pick] of [
      ["older", placed("older")],
      ["deferred", placed("deferred")],
      ["closed", placed("closed")],
    ]) {
      const list = items.filter(pick).sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0));
      if (!list.length && !(key === "closed" && arch.n)) continue;
      const fold = this.foldOpen(key, st, s), togF = () => this.toggleFold(key, st, s);
      this.put(out, h_flex().id(`fold-${key}`).flex_none().h(t.ts(24)).px(6).gap(6).items_center().rounded(5).cursor_pointer().hover((x) => x.bg(t.hover))
        .when(this.isCur(`fold:${key}`), (el) => el.bg(t.selected))
        .tooltip(QUIET_FOLD_TIPS[key])
        .on_click((_e, cx) => { this.focusList(); togF(); cx.notify(); })
        .child(svg(ICON(fold ? "chevron-down" : "chevron-right")).size(10).flex_none().text_color(t.dim))
        .child(div().flex_1().text_size(t.ts(11)).text_color(t.dim).child(quietFoldWords(key, list.length))), `fold:${key}`, () => togF());
      if (!fold) continue;
      for (const it of list) this.rowEntry(out, t, st, s, "item", it);
      if (key === "closed") this.archivedLines(out, t, st, s);
    }
  }

  // The quiet line, open: the person's choice (this.quiet, every session), save for a session whose OLDER THAN A DAY
  // opens on its own (olderAuto: cold, or brought back within a day), whose quiet line opens on its own too, so its
  // older items show as the menu's count promised, unless the person shut it for that session (quietShut).
  quietShown(st, s) {
    if (s && this.olderAuto(st, s)) return !this.quietShut.has(s.sessionId);
    return this.quiet;
  }

  toggleQuiet(st, s) {
    if (s && this.olderAuto(st, s)) { if (this.quietShut.has(s.sessionId)) this.quietShut.delete(s.sessionId); else this.quietShut.add(s.sessionId); return; }
    this.quiet = !this.quiet;
  }

  // Opened by a command that reaches a fold behind it (`unconfirmed`, `archived`).
  openQuiet(st, s) {
    if (s && this.olderAuto(st, s)) this.quietShut.delete(s.sessionId); else this.quiet = true;
  }

  // ── cold sessions (retention Phase 2, 2026-11-19) ────────────────────
  // The shown session is cold and its items are not merged (Reader coldOf: c.state "loading", "error" or
  // "fault"). Loading: one line, how long it has been idle and its counts from the stub (store.js countsOf).
  // Unreadable here: why, that nothing is lost, and Try again (Reader coldRetry; Enter on the line too). The
  // writer cannot read it: its words and the events it keeps aside, Try again (cold_retry), Use without its
  // older items (two clicks: Reader coldReset, cold_reset) and Forget (two clicks, as in the session menu).
  coldLines(out, t, st, s, c) {
    const sid = s.sessionId, counts = typeof st.countsOf === "function" ? st.countsOf(sid) : null;
    const line = (id, words, color) => div().id(id).px(6).py(3).text_size(t.ts(11.5)).text_color(color).child(words);
    if (c.state === "loading") { this.put(out, line("cold-reading", coldLoadingWords(Date.now() - touchedOf(st, s), counts), t.muted)); return; }
    const retry = (cx) => this.coldRetry(s, cx);
    if (c.state === "error") {
      this.put(out, line("cold-error", coldErrorWords(c.error, c.file), t.muted));
      this.put(out, h_flex().id("cold-acts").flex_none().px(6).gap(6).items_center()
        .child(this.btn(t, "cold-retry", COLD_RETRY, (_e, cx) => retry(cx), { primary: true, tip: `Read ledgr-data/cold/${c.file} again now` })), "cold:retry", retry);
      return;
    }
    this.put(out, line("cold-fault", coldFaultWords({ error: c.error, held: c.held, file: c.file, others: this.coldOthers(sid, c.file, null) ?? [] }), t.blocked));
    const now = Date.now(), armed = this.coldResetAsk?.sid === sid && now - this.coldResetAsk.at < COLD_ARM_MS, forgetting = this.forgetAsk === sid;
    this.put(out, h_flex().id("cold-acts").flex_none().flex_wrap().px(6).gap(6).items_center()
      .child(this.btn(t, "cold-retry", COLD_RETRY, (_e, cx) => retry(cx), { primary: true, tip: "Read the file again here, and ask the ledgr writer to try at once" }))
      .child(this.btn(t, "cold-reset", armed ? coldResetConfirm(c.n?.items) : COLD_RESET, (_e, cx) => { this.coldReset(s, cx); cx.notify(); },
        { primary: armed, tip: armed ? "Click again: the session goes on, warm and empty; the kept events apply to it; the file stays in ledgr-data/cold/" : "The session goes on without the items in its file (two clicks)" }))
      .child(this.btn(t, "cold-forget", forgetting ? "Forget it and its branches" : "Forget", (_e, cx) => { if (forgetting) this.forget(s, cx); else this.forgetAsk = sid; cx.notify(); },
        { primary: forgetting, tip: forgetting ? "Click again: the session, its items and its branches go; the kept events are dropped" : "Forget this session (two clicks)" })),
    "cold:retry", retry);
  }

  // ── the archive (retention, 2026-11-19) ──────────────────────────────
  // CLOSED's last line, "archived (N) · show": N is the store's count for the session (session.archived)
  // until its archive is read, then the rows read (listing.js archivedCount: the legacy month files' rows
  // included, which no count holds; the store's ids left out; none read: the count, and a note says why).
  // Hidden at 0, unless the archive holds rows anyway: at count 0 it is read once (cheap: no folder, or only
  // legacy files) to find out. A click or Enter shows or hides the rows below it (per session); shown, the
  // archive is read, and read again when the count changes. Each row is an item row, state "archived", dim,
  // with no quick action: a click or Enter opens the dialog read-only on it (openOf: props.archived).
  // Reading: "Reading the archive…"; nothing read: why.
  archivedLines(out, t, st, s) {
    const sid = s.sessionId, count = archivedCount(s.archived), a = this.archRows.get(sid) ?? null, shown = this.archShown.has(sid);
    // Read when shown (or to learn whether a count of 0 hides legacy rows), when the count moved, and again
    // ARCHIVE_RETRY_MS after a read that failed or got no answer (readArchive is bounded).
    if ((shown || !count) && !a?.loading && (!a || a.count !== count || (a.error && Date.now() >= (a.retryAt ?? 0)))) this.readArchive(sid, count);
    const { list, n } = this.archivedNow(st, s);
    if (!n) return;
    const tog = () => { if (shown) this.archShown.delete(sid); else this.archShown.add(sid); };
    this.put(out, div().id("arch-items").flex_none().px(6).py(2).text_size(t.ts(11)).text_color(t.dim).cursor_pointer().rounded(5)
      .when(this.isCur("arch:items"), (el) => el.bg(t.selected)).tooltip(ARCHIVED_LINE_TIP)
      .hover((x) => x.bg(t.hover).text_color(t.foreground)).on_click((_e, cx) => { this.focusList(); tog(); cx.notify(); })
      .child(archivedLineWords(n, shown)), "arch:items", () => tog());
    if (!shown) return;
    const note = (w) => this.put(out, div().id("arch-note").px(6).py(3).text_size(t.ts(11.5)).text_color(t.dim).child(w));
    if (a?.error && !list?.length) return note(archiveFailedWords(a.error));
    if (!list) return note(ARCHIVE_READING);
    if (!list.length) return note(archiveEmptyWords(count));
    for (const r of list) this.rowEntry(out, t, st, s, "item", r);
  }

  // The session's archived rows as this copy knows them, read nothing: {list, n}. Rows read for another count are
  // kept on screen while shown (read again meanwhile); hidden, the count says it (listing.js archivedCount: the
  // rows read, the store's ids left out, else session.archived). archivedLines draws them; the quiet line counts n.
  archivedNow(st, s) {
    const sid = s.sessionId, count = archivedCount(s.archived), a = this.archRows.get(sid) ?? null, shown = this.archShown.has(sid);
    const list = a?.list && (shown || a.count === count) ? a.list.filter((r) => !st.item(r.id)) : null;
    return { list, n: archivedCount(count, list) };
  }

  // Reads a session's archive (Reader readArchiveWithin: loadArchive, at most ARCHIVE_READ_MS) in a task:
  // started from render, so through a timer (as the panel's other reads); the rows already read stay shown
  // meanwhile. count: session.archived now (a change reads it again). A read that failed or got no answer
  // keeps its error (the line says it) and is tried again after ARCHIVE_RETRY_MS.
  readArchive(sid, count) {
    const prev = this.archRows.get(sid) ?? null;
    const job = { list: prev?.list ?? null, count, loading: true, error: null, retryAt: 0 };
    this.archRows.set(sid, job);
    const cx = this.rcx;
    if (!cx) { this.archRows.delete(sid); return; }
    cx.timer.after(0, (cx) => cx.spawn(async (cx) => {
      try { job.list = await this.readArchiveWithin(sid, cx); }
      catch (e) {
        job.error = String(e?.message ?? e); job.retryAt = Date.now() + ARCHIVE_RETRY_MS;
        try { cx.timer.after(ARCHIVE_RETRY_MS + 50, (cx) => cx.notify()); } catch { /* the next render retries */ }
      }
      job.loading = false;
      cx.notify();
    }));
  }

  // The asks below the threshold (placeOf keeps the fresh ones in ASKED OF YOU): one folded line behind the quiet line,
  // "below threshold (N)" (2026-12-10, Detail.md 19; a line at the bottom of each turn's group before), after the
  // candidates' line; open, its rows in listing.js askList's order (the newest turn first, then the message's), each
  // offering Promote (one click: an open row that counts). Per session (sugOpen), closed by default; its cursor key
  // `sug` (was `sug:<turn>`), the command `suggestions` (alias `below-threshold`). A new suggestion lights it once.
  suggestions(out, t, st, s, sug) {
    const sid = s.sessionId, open = this.sugOpen.has(sid), th = st.threshold;
    const f = this.fxOf(`sug:${sid}`);   // a suggestion just arrived: the line lights up once
    const n = sug.filter((it) => !it.__ghost).length;
    const tog = () => { if (open) this.sugOpen.delete(sid); else this.sugOpen.add(sid); };
    this.put(out, h_flex().id("sug-line").flex_none().h(t.ts(24)).px(6).gap(6).items_center().rounded(5).relative().cursor_pointer().hover((x) => x.bg(t.hover))
      .when(this.isCur("sug"), (el) => el.bg(t.selected))
      .tooltip(`Asks below the threshold (now ${TH_WORDS[th]}, set in Settings): kept, not counted on the chip`)
      .on_click((_e, cx) => { this.focusList(); tog(); cx.notify(); })
      .when(Boolean(f), (el) => el.child(this.glow("sug-glow", t.accent + "26", f, 5)))
      .child(svg(ICON(open ? "chevron-down" : "chevron-right")).size(10).flex_none().text_color(t.dim))
      .child(div().flex_1().text_size(t.ts(11)).text_color(t.dim).child(quietFoldWords("below", n))), "sug", () => tog());
    if (open) for (const it of sug) { if (it.__ghost) this.put(out, this.ghostRow(t, st, s, it)); else this.rowEntry(out, t, st, s, "item", it); }
  }

  // The candidates (2026-12-07, docs/design/Asks.md 7.2): what the extractor read in the agent's prose and the
  // agent did not declare. One line, the first behind the quiet line (chartr P-0013), "unconfirmed (N)", closed by default (per
  // session: uncOpen; its cursor key `unc`; the command `unconfirmed`), with its tooltip; lit once when a new
  // candidate arrives (observe, as a suggestion's line). Open: the rows in listing.js candidatesOf's order
  // (newest createdTurn first, then seq), each with Promote and Done. Never counted.
  unconfirmedFold(out, t, st, s, list) {
    const sid = s.sessionId, open = this.uncOpen.has(sid);
    const f = this.fxOf(`unc:${sid}`);
    const tog = () => { if (open) this.uncOpen.delete(sid); else this.uncOpen.add(sid); };
    this.put(out, h_flex().id("unc-line").flex_none().h(t.ts(24)).px(6).gap(6).items_center().rounded(5).relative().cursor_pointer().hover((x) => x.bg(t.hover))
      .when(this.isCur("unc"), (el) => el.bg(t.selected))
      .tooltip(UNCONFIRMED_TIP)
      .on_click((_e, cx) => { this.focusList(); tog(); cx.notify(); })
      .when(Boolean(f), (el) => el.child(this.glow("unc-glow", t.accent + "26", f, 5)))
      .child(svg(ICON(open ? "chevron-down" : "chevron-right")).size(10).flex_none().text_color(t.dim))
      .child(div().flex_1().text_size(t.ts(11)).text_color(t.dim).child(unconfirmedLineWords(list.length))), "unc", () => tog());
    if (open) for (const it of list) this.rowEntry(out, t, st, s, "item", it);
  }

  // A turn whose asks were not extracted: why, and Retry (Enter on the line retries too).
  errorLine(out, t, s, turn, ti) {
    const r = ti.retry;
    const busyRetry = Boolean(r && (r.state === "requested" || r.state === "running") && Date.now() - (r.at ?? 0) < 60000);
    const why = r?.state === "failed" && r.note ? ` (retry: ${r.note})` : "";
    const retry = (cx) => { if (!busyRetry) this.retry(s, turn, cx); };
    this.put(out, h_flex().id(`errl-${turn}`).flex_none().px(6).py(3).gap(8).items_center().rounded(5)
      .when(this.isCur(`err:${turn}`), (el) => el.bg(t.selected))
      .child(div().id(`err-${turn}`).flex_1().min_w(0).text_size(t.ts(11)).text_color(t.dim).when(Boolean(ti.asks.errorDetail), (el) => el.tooltip(String(ti.asks.errorDetail)))
        .child(`asks not extracted for turn ${turn}${ti.asks.error ? `: ${ti.asks.error}` : ""}${why}`))
      .when(!this.demo, (el) => el.child(this.btn(t, `retry-${turn}`, busyRetry ? "Retrying…" : "Retry", (_e, cx) => retry(cx), { disabled: busyRetry }))), `err:${turn}`, retry);
  }

  // A fold behind the quiet line (the footer's until chartr P-0013), open: the person's choice (this.folds, every
  // session). A cold session's open suggestions and
  // parked questions are all older than a day (it went cold for being untouched; its counted asks are in ASKED OF
  // YOU, placeOf), so its OLDER THAN A DAY fold is open unless the person shut it for that session (olderShut):
  // showing one shows its items, as the menu's count promised. The same
  // for a day after it came back (s.thawedAt; integration, 2026-11-19): the first act on a cold session thaws it,
  // and its rows must not fold away under the person's hand.
  olderAuto(st, s) {
    return Boolean(s) && (Boolean(this.coldOf(s.sessionId, st)) || Date.now() - (Number(s.thawedAt) || 0) < 86400e3);
  }

  foldOpen(key, st, s) {
    if (key === "older" && this.olderAuto(st, s)) return !this.olderShut.has(s.sessionId);
    return Boolean(this.folds[key]);
  }

  toggleFold(key, st, s) {
    if (key === "older" && this.olderAuto(st, s)) { if (this.olderShut.has(s.sessionId)) this.olderShut.delete(s.sessionId); else this.olderShut.add(s.sessionId); return; }
    this.folds[key] = !this.folds[key];
  }

  btn(t, id, label, onClick, o = {}) {
    const off = Boolean(o.disabled);
    return div().id(id).flex_none().h(t.ts(22)).px(7).flex().items_center().rounded(6).border_1()
      .border_color(o.primary && !off ? t.solid : t.border).bg(o.primary && !off ? t.solid : t.background)
      .text_size(t.ts(11)).text_color(o.primary && !off ? t.solid_foreground : off ? t.dim : t.foreground)
      .when(off, (el) => el.opacity(0.5))
      .when(Boolean(o.tip), (el) => el.tooltip(o.tip))
      .when(!off, (el) => el.cursor_pointer().hover((x) => x.opacity(0.85)).on_click((e, cx) => { cx.stop_propagation(); onClick(e, cx); }))
      .child(label);
  }
}
