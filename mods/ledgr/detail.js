// ledgr detail dialog (docs/design/Detail.md 2): one ask, question, pin or branch shown whole, in a
// centered dialog of this mod (props {view: "detail", session, kind, id, open, sel, opener, demo}; the
// panel's openDetail opens it with detailing.js detailSpec, 0.6 × 0.75 of the window). The text, the
// quote and the message are selectable; every action an expanded panel row offered is here.
// Its own copy of the mod: a Reader (reader.js) that reads store.json and the turn files itself and posts
// spool events. It never pings, never claims ledgr.writer, runs no Writer, and writes no shared key but
// ledgr.detail ({open, closed}: the panel draws the open row raised, and when the dialog closes it moves
// its cursor, shows the dialog's last words and takes the keyboard back).
// Staging (3.1): the dialog stays open, dimmed, until nav.js has decided the paste (Reader `stage`, the one
// door), then afterStage closes it (detailing.js closesAfterStage) and the pane keeps the keyboard; closed
// while the paste still waits (Esc, a click outside), its record says focus "pane" and that the message is
// on the clipboard. A posting act that closes it (Done, Not needed, Defer, Archive, Delete) posts through
// Reader `post` and closes once that write resolved (postAndClose): closing cancels the copy's tasks once
// close() resolves, and release() writes again whatever is still unwritten. Nothing typed is lost to Esc
// or a click outside: release() posts waiting drafts (Reader flushPending) and the Conclude text is kept
// in this copy's localStorage (detail.conclude) on every change.
// Keys: Esc closes (Herdr's, and the root's on_key_down); Tab and Shift-Tab (mod:ledgr ledgr.tab /
// ledgr.backtab) move between the dialog's own fields only while it holds the keyboard. ⌘Enter
// (ledgr.btw, the capture box's /btw) means here, while the dialog holds the keyboard on an ask: paste
// every answer waiting, whatever its turn (pasteSheet; 2026-11-11, since the answer box is a Textarea whose Enter is
// a new line; its turn's answers until 2026-12-10, Detail.md 19). ⌘↓ / ⌘↑ (ledgr.detail-next, ledgr.detail-prev, also only while it holds the keyboard) and the
// header's next → / ← prev show the next or previous record of its lane in the panel's order, in place
// (step; "3 of 19" beside them), the keyboard left on the dialog itself. ⌘S
// (ledgr.pin) is the capture box's and is ignored here.
// The ask's frame (2026-12-08, docs/design/Asks-UX.md 3, Detail.md 9): every ask (live, a candidate, lapsed,
// archived) is drawn in one frame (askFrame): a rail at the left listing the asks of the panel's list, every turn's
// (railModel: detailing.js railOf over listing.js laneOf, the one flat list since 2026-12-10, Detail.md 19; a fold's
// asks for one outside the list), the only pager (a click
// on an entry, railTo; ⌘↓ / ⌘↑ and the footer's chevrons, step), with a bar of the share answered and one primary
// button (primaryOf: Paste N, every answer waiting, as ⌘Enter; Promote on a candidate; Reopen on a closed or archived
// one); the ask's header (askHead: a tile whose colour is the level and glyph the kind, the text as the title cut at
// two lines, close); the body (askParts, below); the footer (askFoot: Done, Defer, Not needed, Ask about this and
// More as icons, previous and next). Since 2026-12-09 (Detail.md 18) the rail can be shut by the toggle before the
// tile (toggleRail), and is shut by default when it lists one ask; shut, the ask takes the dialog's whole width and
// the primary button moves to the footer's right end. No word on its surface but the primary button's: every icon's
// word is its tooltip and accessible name (words.js FRAME_WORDS). Questions, pins and branches keep the header, the two columns
// and the footer described above.
// An ask's body (2026-12-08, chartr P-0006; Detail.md 10), with no section label: the agent's explanation (its
// `summary`, whole), its quote in one line whose chevron opens the whole reply under it (the passage marked, Go to
// anchor and the Copy actions there), the body detailing.js bodyOf names (a choice's cards, body-choice.js; a
// checklist's rows, body-checklist.js: a field a line, kept here, makeRows, each change the draft's numbered head,
// the segments under the title, Tab through the rows to the answer field; Detail.md 14; since Detail.md 16 each field a
// textarea that grows with its text, the outline on the row whose field has the keyboard; since Detail.md 17 the field
// beside its line again, in a column at the right of the row, and each row one part of the body, so the body brings the
// field that has the keyboard into view when it takes the keyboard or grows: track's reveal, fieldGrew, revealField;
// since Detail.md 21 a line the agent marked a step is ticked by its checkbox and a yes-or-no picked by Yes or No,
// tickRow, pickRow, markRow, the one head made from every row by rowsHead), and the answer field ("Add
// to your answer": today's answer box, growing with
// its text from one row, three for a free ask, to eight; its note icon's tooltip says what the hint under the box
// said). An image in the answer (2026-11-23, attach.js): a file dropped on the field (dropOnAnswer: copied into
// ledgr-data/attachments/ by fs), an image's path that a paste or a drop puts into it whole (pathsIn), or the
// clipboard's image on ⌘V with no text, or the field's attach control (pasteImage: opener.js clipboardImage, the
// owner's pinned exception), named by one line of the draft (attachWritten, the one seam they end in); the row
// under the field shows each, with Reveal and Remove (the line out; the file stays).
// A candidate (2026-12-07, docs/design/Asks.md 7.3: `unconfirmed`, what the extractor read in the agent's prose
// and the agent did not declare): what it is first, no answer field ("Promote it to answer it"), no option to
// pick, no Defer; Promote (the rail's primary) and Done, Not needed and Ask about this as icons. A lapsed one
// (dismissedBy "lapse"): its result line says so, and Reopen.
// Commands (every shown copy gets them; this copy takes only these): detail:close, detail:done,
// detail:whole, detail:pick:<n>, detail:answer:<text>, detail-next and detail-prev (detail:next,
// detail:prev for scripts), btw; launch-branch, branch-split, branch-agent,
// send-to-trunk, conclude-edit:<text>; and, when this dialog is open on that item, pick:<h>:<n>,
// copy-answer:<h>, go:<h>, whole:<h>, menu:<h>:<defer|more>, ask-here:<Q>, and conclude, ask-conclusion,
// copy-confluence, close-branch (twice: arm, then end) on the branch the panel would pick.
// Demo (2.10): its own store from fixtures.js demoData (the demo ids are fixed, so the panel's demo row
// and this record are the same item); acts change that store only.
// Links (2026-11-10): in the message and an ask's text and quote, a web link opens in the browser and a file
// path (links.js linkify) opens with links.editor, found from the record's folder, then its repository's
// top (openLink); Reveal in Finder and Copy path follow on the status line. Only on a click: opener.js is
// the one place a process starts, and this file reaches it through openPath, revealPath and gitToplevel.
// Code (2026-12-10, Detail.md 20): wherever the dialog draws an agent's markdown with links, a click on a code span
// that is not a path, or on a fenced block's copy button, copies the code (openLink, copyCode): the clipboard only,
// nothing focused, nothing pasted.
// Archived records (retention, 2026-11-19): props.archived names the archive file of a row the panel listed
// under CLOSED; the record is not in store.json, so this copy reads it itself (Reader loadArchive: the
// session's archive, by the same reading rule as the panel, which also gives the lane ⌘↓ / ⌘↑ step
// through). Why props and not a shared request: a dialog is opened per record with its props (openOverlay),
// read once at its start and owned by this copy alone, where a shared key would be every copy's and racy
// between two opens. Shown whole, its text selectable and its links working, marked ARCHIVED with when and
// how it was closed, and read-only: no answer box, no Done, no Defer, no note; one action, Reopen, which posts
// a `restore` event ({session_id, item, file, reopen: true}) through Reader post and says "reopening…" until
// the id is back in store.json (then the live item shows as usual), or that the archive file could not be read.
// Cold sessions (retention Phase 2, 2026-11-19): an item of a session whose items wait in ledgr-data/cold/ is
// not in store.json; this copy reads that session's file itself (Reader wantCold) and merges it into its own
// store, saying "Reading this session's items…" meanwhile, never Gone, then shows the item as usual (the late
// record path), with its lane for ⌘↓ / ⌘↑ from the merged items. Reading never brings the session back; the
// first act here posts its event and the writer does. A file this copy cannot read is said, with Try again; one
// the writer cannot read, its words (the panel offers what to do).
import { div, svg } from "gpui-kit";
import { v_flex, h_flex, InputState, TextareaState, ScrollHandle } from "gpui-base";
import { theme, props, shared, setShared, closeOverlay, openOverlay, run, panes, readTextFile, home } from "herdr";
import { randomUUID } from "crypto";
import { Reader, ARCHIVE_RETRY_MS } from "./reader.js";
import { ARCHIVE_ITEMS, ARCHIVE_LEGACY, archiveDir, within } from "./spool.js";
import { FORCE_DEMO, LIMITS, agentLabel, dataDir, turnPath, textScaleOf, withScale } from "./config.js";
import { Store, isAgentAsk, isHuman, isClosed, isSuggestion, thresholdOf } from "./store.js";
import { goToAnchor, stageText, promptText, busy, btwText, isLive } from "./nav.js";
import { demoData, FIXTURE_TURNS } from "./fixtures.js";
import { manifest, maxDepthOf, preamble, branchName, transcriptPathOf } from "./branch.js";
import { confluenceMessage, conclusionRequest, extractConclusion, leadIn, pinsMessage, pinsLeadIn, pinQuote, pinsConcludeSkeleton,
  pinsChars, pinsOverCap } from "./confluence.js";
import { itemWords as H, paneWords as P, trunkWords, originWords, branchWords, sessionWords, resolvedByWords, dismissedByWords, stageLabels,
  handleWords, pinsWords, pinSourceWords, pinAnchorWords, pinNameWords, pinLabel, pinUseLines, DETAIL_GONE, messageGone, PIN_MESSAGE_GONE,
  copiedWords, codeCopiedWords, detailHints, pasteCutWords, ATTACH_WORDS, BRANCH_NO_TURN, LINK_WORDS, ARCHIVE_READING, archivedWords, archiveFileWords, reopeningWords, reopenedWords,
  restoreFailedWords, archiveGoneWords, ARCHIVED_READONLY, reopenSlowWords, archiveFailedWords, coldLoadingWords, coldErrorWords, coldFaultWords, COLD_RETRY,
  unconfirmedWords, lapsedWords, unconfirmedPromoteTip, PROMOTE_TO_ANSWER, unconfirmedNoAnswerWords, FRAME_WORDS, FRAME_KEYS, frameTip, COPY_TEXT, tileWords,
  railEntryWords, railBarWords, railNameWords, primaryPasteWords, PRIMARY_KEYCAP, NOTHING_TO_PASTE, BODY_WORDS, pickNoRoom, checkNoRoom, railToggleWords } from "./words.js";
import { rowModel, stateOf, laneOf, neighbors, archivedCount, summaryOf, isUnconfirmed, promoteLevel, shownLevel, choicesOf, firstLine, checklistOf,
  checklistTypesOf } from "./listing.js";
import { detailProps, kindOf, closesAfterStage, focusAfter, mergeClosed, keptConclude, keepConclude, KEEP_KEY, twoColumns, leftWidth,
  ACTION_STATES, strayBreak, RESTORE_WAIT_MS, railOf, sheetCount, tileOf, bodyOf, fieldRows, draftParts, draftJoin, checklistHead, checklistValues,
  checkAnswer, CHECK_FIELD, outlinedRow, tickStep, pickYesNo, RAIL_KEY, railPref, railStartsShut } from "./detailing.js";
import { ICON, btn, pill, badge, glyph, tone, chip, menuButton, readable, section, messageBlocks, answerBox, confirmBox,
  branchBody, branchActions, pinNoteBox, subRow, keyHints, rowCtx, attachRow, iconButton, askTile, askRail, quoteLine, primaryButton } from "./views.js";
import { choiceBody, CARD_CLICK_MS } from "./body-choice.js";
import { checklistBody, checklistSegments } from "./body-checklist.js";
import { parseLink, resolvePath, isRelative, shownPath, editorOf, openerArgv, codeToCopy } from "./links.js";
import { openPath, revealPath, gitToplevel, statAt, clipboardImage } from "./opener.js";
import { ATTACH, attachDir, attachName, attachLines, withAttach, withoutAttach, isOurs, baseName, extOf, appRelative, sizeWords, copyIn, prepareSlot,
  fileInfo, thumbSize, cutDraft, pastedPaths, withAttachAt, withoutRaw, attachLine } from "./attach.js";

const DAY = 86400e3;
const squash = (s) => String(s ?? "").replace(/\s+/g, " ").trim();
const DONE_TIP = "Done: you did or decided it";
const NOT_NEEDED_TIP = "Not needed: close it; the agent may raise it again";
// How long a pin's Delete waits for its second click (the panel's CLEAR_ARM_MS).
const ARM_MS = 4000;
// The answer box's cap (LIMITS.answer, the store's cut of a draft) on the status line.
const ANSWER_CUT = `Answer cut at ${String(LIMITS.answer).replace(/\B(?=(\d{3})+(?!\d))/g, ",")} characters.`;
// The cut reached an image's line (attach.js cutDraft): that line went whole, never a part of its path.
const ANSWER_CUT_IMAGE = `${ANSWER_CUT.slice(0, -1)}; the image line it reached was taken out whole (the file stays in ledgr-data/attachments/).`;
// How close to a ⌘Enter a one-line-break change counts as that keypress's own (unbreak, unbreakRow).
const STRAY_MS = 300;
// How long after focusFirst a field's focus counts as the opening's own (it then reveals nothing: track).
const QUIET_FOCUS_MS = 1500;
// A line break in a checklist row's text (CR, LF, U+2028, U+2029: the breaks detailing.js checkAnswer makes a space).
const BREAK = /[\r\n\u2028\u2029]/;
// What a checklist's rows were made for (makeRows, checkFields, rowsStale): its lines and how each is answered
// (2026-12-25, Detail.md 21: listing.js checklistTypesOf), so a declaration that changes either makes the rows anew.
const rowsKey = (it) => `${checklistOf(it).join("\n")}\u0000${checklistTypesOf(it).join(",")}`;
// How long a source taken in by one route (a drop on the frame, its path pasted or dropped into the text) is not
// taken again by the other: one file, one attachment, whichever way Herdr delivers it, or both.
const SAME_SOURCE_MS = 2000;
// A number as the status line writes it (4,000).
const thousands = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
// A size over the image limit, in words that differ from the limit's own ("8,388,609 bytes", not "8 MiB").
const overWords = (n) => (sizeWords(n) === sizeWords(ATTACH.maxBytes) ? `${thousands(n)} bytes` : sizeWords(n));
// The left column's (an ask's body's) vertical padding and the gap between its parts.
const LEFT_PY = 12, LEFT_GAP = 12;
// An item the answer box serves: not closed, and not a candidate (unconfirmed, 2026-12-07: it takes no answer
// until promoted; its box is made but not drawn, so a Promote shows it at once).
const answerable = (it) => !isClosed(it) && !isUnconfirmed(it);
// The body an ask is drawn with, by detailing.js bodyOf (2026-12-08, chartr P-0006; Detail.md 10.5): each file exports
// one function that returns the body's elements; a free ask has none (its answer field is the whole answer).
const BODIES = Object.freeze({ choice: choiceBody, checklist: checklistBody });
// What a body draws under the ask's title (2026-12-08, chartr P-0008; Detail.md 14): a checklist's segments, one a line,
// filled as its rows are (body-checklist.js checklistSegments). askHead draws the one bodyOf names, if any.
const BODY_HEADS = Object.freeze({ checklist: checklistSegments });

// ── the caret when the dialog sets a field's text (2026-12-08, chartr P-0015; Detail.md 15) ──────────────────
// Herdr's set_value puts the caret at the start of the text. Every time the dialog sets the text of a field the person
// types in (the answer field: an image's line added or taken out, a whole draft written, the cut at LIMITS.answer, the
// stray line break taken back after ⌘Enter; a checklist's row: rewritten from the head, or set back when refused), it
// goes through withCaret, which sets the text and then the caret, where caretAfter says. A pick or an unpick of a card
// sets no text (the field's text is kept after the head), so its caret does not move at all.

const isHigh = (c) => c >= 0xd800 && c <= 0xdbff;
const isLow = (c) => c >= 0xdc00 && c <= 0xdfff;

// The caret after a write that changes a field's text from was to now (pure; offsets in UTF-16 code units, as the
// state's selected_range gives them and as JavaScript indexes a string). The write is read as one change: now less the
// longest prefix it shares with was, then the longest suffix of what is left, neither ending inside a surrogate pair.
// An offset stays where it was in the text, moved only by what was inserted or removed before it: before the change,
// it stays; at the start of text the change replaced or removed, it stays; after the change, it moves by the change's
// length, and so does one where the change only inserted (a line appended at the caret is passed, as typing it would
// be; an insertion after the caret does not move it); inside text the change replaced or removed, it goes to the end
// of what replaced it. put ({start, end} in now, or null): text the write put in as a whole (an image's attachment
// line with its line break, lineSpan); an offset that would land inside it goes to its end, so typing goes on after
// the line, never in it. range: {start, end}; both ends are moved; the result is {start, end}.
export function caretAfter(was, now, range, put = null) {
  const a = String(was ?? ""), b = String(now ?? ""), max = Math.min(a.length, b.length);
  let p = 0;
  while (p < max && a.charCodeAt(p) === b.charCodeAt(p)) p++;
  if (p > 0 && isHigh(a.charCodeAt(p - 1))) p--;
  let s = 0;
  while (s < max - p && a.charCodeAt(a.length - 1 - s) === b.charCodeAt(b.length - 1 - s)) s++;
  if (s > 0 && isLow(a.charCodeAt(a.length - s))) s--;
  const aEnd = a.length - s, bEnd = b.length - s;
  const span = put && Number.isInteger(put.start) && Number.isInteger(put.end) && put.start < put.end ? put : null;
  const move = (x) => {
    const o = Math.min(a.length, Math.max(0, Number.isFinite(Number(x)) ? Math.trunc(Number(x)) : a.length));
    let c;
    if (o < p || (o === p && aEnd > p)) c = o;
    else if (o >= aEnd) c = o + (b.length - a.length);
    else c = bEnd;
    if (span && c > span.start && c < span.end) c = span.end;
    return Math.min(b.length, Math.max(0, c));
  };
  const start = move(range?.start), end = move(range?.end ?? range?.start);
  return { start, end: Math.max(start, end) };
}

// Where line stands in text with the line break after it, as caretAfter's put ({start, end}), or null when it is not there.
export function lineSpan(text, line) {
  const t = String(text ?? ""), l = String(line ?? ""), at = l ? t.indexOf(l) : -1;
  if (at < 0) return null;
  return { start: at, end: at + l.length + (t[at + l.length] === "\n" ? 1 : 0) };
}

// The one place the dialog sets the text of a field the person types in: withCaret(state, put).set_value(text) sets
// the text, then puts the caret (the selection) where caretAfter says, from the text and the caret before. A state
// that cannot report or take a selection gets the text alone.
function withCaret(state, put = null) {
  return { set_value(text) {
    const now = String(text ?? "");
    let was = null, range = null;
    try { was = String(state.value() ?? ""); range = state.selected_range(); } catch { range = null; }
    state.set_value(now);
    if (range) try { state.set_selected_range(caretAfter(was, now, range, put)); } catch { /* the text is set; the caret where Herdr left it */ }
  } };
}

export class Detail extends Reader {
  constructor(view, cx) {
    const raw = props() ?? {};
    // An archived row's file: one of the two names the writer reads a restore event's record from (spool.js).
    const p = detailProps(raw, LIMITS.pinsPerQuestion, (f) => ARCHIVE_ITEMS.test(f) || ARCHIVE_LEGACY.test(f));
    super(cx, { demo: FORCE_DEMO || (p.ok && p.demo) });
    this.view = view;
    this.p = p;
    this.overlay = p.ok ? p.overlay : typeof raw.overlay === "string" ? raw.overlay : null;
    // What is shown: the props' target, then whatever a sub-row retargets to. `session`: the session the
    // panel showed (pin words, where a pin's question parks, the panel's own lookups). `archived`: the archive
    // file of an archived record (read from there, read-only), else null.
    this.target = p.ok ? { kind: p.kind, id: p.id, session: p.session, archived: p.archived ?? null } : null;
    this.arch = null;              // the target session's archive as read: {sid, list, count, loading, error?} (readArchive)
    this.archLooked = null;        // the id of a live record looked for in the archive after it left the store (lookInArchive)
    this.reopening = null;         // Reopen on an archived record, waiting for the writer: {id, file, at, evId}
    this.keys = cx.focus_handle();
    this.ddFocus = cx.focus_handle();
    this.dd = null;                // the open dropdown's key (views.js menuButton)
    this.ddShut = null;
    this.leftScroll = ScrollHandle.new();
    this.msgScroll = ScrollHandle.new();
    this.railScroll = ScrollHandle.new();   // the ask's rail (views.js askRail): brought to the shown ask once per target (railScrolledTo)
    this.railScrolledTo = null;
    // The rail shut or open (2026-12-09, Detail.md 18): railShut is null while the default holds (detailing.js
    // railStartsShut: shut for a rail of one ask, else as the person last left a rail of more, railKept, read once here
    // from this copy's localStorage), else the person's click (true: shut), which holds for this dialog until it closes,
    // whatever it shows next.
    this.railShut = null;
    this.railKept = this.readRailKept();
    this.width = 900;              // from on_size_change; two columns from 760 px (questions, pins, branches)
    this.answer = null;            // the ask's answer TextareaState (made in start or retarget, never in render)
    this.answerFor = null;
    // The head of the draft the answer field's text follows (2026-12-08, chartr P-0007; Detail.md 13): what the ask's
    // body owns of it (a choice's picked card), "" for none. The draft is always draftJoin(it, fieldHead, the field's
    // text); set with the field (makeAnswer), by a pick (setHead) and by a whole draft written (setDraft).
    this.fieldHead = "";
    // A checklist's rows (2026-12-08, chartr P-0008; Detail.md 14): {id, key (its lines as made for), made (the ask's
    // shape the rows compose against), fields (one TextareaState a line since 2026-12-09, Detail.md 16), shown (each
    // field's text as last seen: what a stray line break is told from)}, made with the answer field (makeRows), never in
    // render; null for an ask with no checklist.
    this.checkRows = null;
    // A row's latest change that only inserted one line break, made a space: {rows, i, was, at} (unbreakRow: ⌘Enter's
    // own break, taken back before the sheet is made, as the answer field's is).
    this.rowTyped = null;
    // The field that has the keyboard, kept in view in the ask's body (2026-12-09, Detail.md 17): `reveal`, the field
    // (a row's TextareaState or the answer's) the next render brings into view, set by its focus (track) or its growth
    // (fieldGrew) and taken once (revealField); `fieldH`, each such field's part as last measured (its element id ->
    // its height), what growth is told by.
    this.reveal = null;
    this.fieldH = new Map();
    // The ask's whole reply, opened under its quote line (2026-12-08, Detail.md 10.3): closed on open and on every
    // move to another record (retarget).
    this.replyOpen = false;
    // An image in an answer (2026-11-23, attach.js): the drop or paste being attached ({id, at}: one at a time),
    // and each attachment's size and presence as read (path -> {size, gone} | {loading}).
    this.attaching = null;
    this.attachInfo = new Map();
    // A source taken in lately: path -> {at, route: "drop" | "text", path (its copy, once done), raw (the text
    // route's line, when it arrived while the drop was still copying)} (SAME_SOURCE_MS).
    this.recentSrc = new Map();
    this.sheetAt = 0;              // the last ⌘Enter paste of the answers waiting (one per keypress: pasteSheet)
    this.typed = null;             // the answer box's latest change: {id, before, at} (unbreak)
    this.note = null;              // the pin note editor: {pinId, input}
    this.confirm = null;           // the Branch confirmation: {itemId, placement, isolate}
    this.conclude = null;          // the Conclude editor: {branchId, input, text, source, turn, prefill, edited}
    this.closeAsk = null;          // branch id awaiting Close branch's second click
    this.pinDel = null;            // {pinId, at}: Delete armed
    this.gitOk = new Map();        // cwd -> is a git checkout (the worktree toggle)
    this.gitRoot = new Map();      // cwd -> its git toplevel (null: none) or the lookup's promise
    this.linkHit = null;           // the path a link click found: {path, shown, flash} (Reveal, Copy path)
    this.linkSeq = 0;              // the newest link click (an older one's answer is dropped)
    this.linkFn = (url, cx) => this.openLink(url, cx);
    this.cardLinks = new Map();    // a choice's card id -> when a link in it was last clicked (cardLinked, pickCardSoon)
    this.brMsg = new Map();        // branch id -> {k, turn, text}: its newest finished turn
    this.preOpen = new Set();      // branches showing their preamble
    this.whole = false;            // the message whole, else around the passage
    this.titleFit = null;          // the ask's title as measured: {id, box, text} (noteTitle: is it cut at two lines?)
    this.fieldOn = null;           // the field (InputState, TextareaState) that reported focus last (Tab moves from it)
    this.closedBy = null;          // "esc" | "act" | "stage" | "pane" | "box": what the closed record says (focusAfter)
    this.closedTerminal = null;
    this.closing = false;          // a closing act is being written
    this.released = false;
    this.scrolledTo = null;        // the message view whose passage was last scrolled into view
    this.loaded = this.demo;       // store.json read (the demo store is built at once)
    this.preparing = false;
    this.preparedFor = null;       // the record prepare() last made fields for (null: not found yet)
    if (this.demo) this.buildDemo();
    if (!p.ok) return;
    if (this.demo) {
      // The demo store and its archive are here at once (herdr-app check renders them), and so is a cold
      // session's file (fixtures.js FIXTURE_COLD).
      if (this.target.archived) this.arch = { sid: this.target.session, list: this.demoArchiveOf(this.target.session), count: 0, loading: false };
      const cs = this.coldTarget();
      if (cs) this.wantCold(cs, cx);
      this.prepare(cx);
    }
    cx.spawn(async (cx) => this.start(cx));
    cx.timer.every(60000, (cx) => this.tickRead(cx));
  }

  // ── lifecycle (2.1) ──────────────────────────────────────────────────
  async start(cx) {
    await this.startReading(cx);
    this.loaded = this.loaded || Boolean(this.inApp);
    // An item of a cold session: its file read now (the record comes with a render: the late record path).
    const cs = this.inApp && !this.demo ? this.coldTarget() : null;
    if (cs) this.wantCold(cs, cx);
    if (this.inApp && !this.demo && this.target.archived) await this.readArchive(this.target.session, cx);
    if (this.inApp) this.writeOpen();
    if (!this.demo) this.prepare(cx);
    this.applyOpen(cx);
    this.focusFirst(cx);
    cx.notify();
  }

  // The demo store, with the branches' manifests and preambles as the writer computes them at launch.
  buildDemo() {
    const st = new Store(demoData());
    for (const b of Object.values(st.d.branches)) {
      const it = st.item(b.requestId);
      if (!it) continue;
      const m = manifest(st, it, { now: b.createdAt, maxDepth: 2 });
      m.forkTurn = b.forkTurn; m.later = Math.max(0, b.forkTurn - m.anchorTurn);
      const pins = st.pinsOf(it);
      b.manifest = m; b.preamble = preamble(it, m, b.name, pins);
      if (pins.length) b.pins = pins.map((x) => x.id);
    }
    this.demoStore = st;
  }

  // The record shown: {kind, x} (x the item, pin or branch; the record decides the kind), or null
  // when it is gone. An item the store does not hold is looked for in the archive as read (readArchive):
  // then {kind, x, archived: true}, x the archived record (with its archiveFile). The store wins: an id
  // that is back (Reopen) shows live.
  resolve(st) {
    const tg = this.target;
    if (!tg) return null;
    if (tg.id.startsWith("pn_")) { const p = st.pin(tg.id); return p ? { kind: "pin", x: p } : null; }
    if (tg.id.startsWith("br_")) { const b = st.d.branches[tg.id]; return b ? { kind: "branch", x: b } : null; }
    const it = st.item(tg.id), kind = it ? kindOf(tg.id, it) : null;
    if (kind) return { kind, x: it };
    const rec = it ? null : this.archRecord(tg.id);
    const ak = rec ? kindOf(tg.id, rec) : null;
    return ak ? { kind: ak, x: rec, archived: true } : null;
  }

  // The cold session an item target needs read (retention Phase 2): its session, when that session is cold and
  // its items are not in this copy's store yet (Reader coldOf: loading, error or fault); else null. A pin or a
  // branch is in the store whatever its session is.
  coldTarget() {
    const tg = this.target;
    if (!tg || !tg.session || tg.id.startsWith("pn_") || tg.id.startsWith("br_")) return null;
    const c = this.coldOf(tg.session);
    return c && c.state !== "ok" ? tg.session : null;
  }

  // An archived record of the archive as read, by id (null: none read, or not in it).
  archRecord(id) { return (this.arch?.list ?? []).find((r) => r.id === id) ?? null; }

  // A session's archive (Reader readArchiveWithin: loadArchive, the panel's reading rule, at most
  // ARCHIVE_READ_MS), kept in this.arch: {sid, list, count (session.archived when read), loading, error?,
  // retryAt?}. The rows read before stay meanwhile (the lane does not jump). A read that failed or got no
  // answer keeps them, says why (error) and is read again after ARCHIVE_RETRY_MS (render).
  async readArchive(sid, cx) {
    if (!sid) { this.arch = { sid: null, list: [], count: 0, loading: false }; return; }
    const count = archivedCount(this.viewStore().d.sessions[sid]?.archived);
    const job = { sid, list: this.arch?.sid === sid ? this.arch.list : null, count, loading: true };
    this.arch = job;
    let list = null, error = null;
    try { list = await this.readArchiveWithin(sid, cx); } catch (e) { error = String(e?.message ?? e); }
    if (this.arch !== job) return;
    if (error) {
      job.error = error; job.retryAt = Date.now() + ARCHIVE_RETRY_MS; job.list = job.list ?? [];
      try { cx?.timer?.after?.(ARCHIVE_RETRY_MS + 50, (cx) => { if (!this.released) cx.notify(); }); } catch { /* the next render retries */ }
    } else job.list = list;
    job.loading = false;
  }

  // A session's archive when it is not read yet (a retarget to an archived record; a live item whose earlier
  // ask is archived; the record shown archived while the dialog was open): the demo's at once, a live one in
  // a task; then, with `again` (the record shown is the archived one), the record prepared once it is read,
  // else only redrawn (a live ask's answer box stays).
  archiveFor(sid, cx, again = false) {
    if (this.demo) { this.arch = { sid, list: this.demoArchiveOf(sid), count: 0, loading: false }; return; }
    cx.spawn(async (cx) => { await this.readArchive(sid, cx); if (this.released) return; if (again) this.prepare(cx); cx.notify(); });
  }

  // The live item shown left the store while the dialog was open (housekeeping archived it): the session's
  // archive is read once for it, so the record shows archived, read-only, with Reopen, instead of "gone".
  // From render: through a timer. Only for a record this dialog prepared as a live item.
  lookInArchive(st, cx) {
    const tg = this.target;
    if (!tg || this.demo || !this.loaded || this.released || tg.archived || this.archLooked === tg.id) return;
    // Its session went cold meanwhile (its file not read here yet): not archived, only elsewhere (render reads it).
    if (this.coldTarget()) return;
    if (tg.id.startsWith("pn_") || tg.id.startsWith("br_") || st.item(tg.id) || this.preparedFor !== tg.id) return;
    this.archLooked = tg.id;
    const sid = tg.session;
    cx.timer.after(0, (cx) => this.archiveFor(sid, cx, true));
  }

  // What prepare() last made the fields for: the record's id, an archived one's marked apart, so a record
  // that comes back to the store (Reopen) is prepared again as the live item.
  prepKey(r) { return r ? `${r.archived ? "archived:" : ""}${r.x.id}` : null; }

  // The target's retained state (made here: the start task, a handler or a timer) and its message. false:
  // the record is not in the store yet (render prepares it once a reload brings it). An archived record is
  // read-only: no answer box.
  prepare(cx) {
    const r = this.resolve(this.viewStore());
    if (!r) return false;
    this.preparedFor = this.prepKey(r);
    this.target.kind = r.kind;
    if (r.kind === "ask" && !r.archived) this.makeAnswer(r.x);
    // The ask it repeats or is about, archived since: its sub-row comes from the archive (read once).
    const st = this.viewStore(), rel = [r.x.repeatOf, r.x.parentId].filter(Boolean);
    if ((r.kind === "ask" || r.kind === "question") && !this.arch && rel.some((id) => !st.item(id))) this.archiveFor(r.x.anchor?.sessionId ?? this.target.session, cx);
    if (r.kind === "ask" || r.kind === "question") this.loadPassage(r.x.anchor?.sessionId, r.x.anchor?.turn, cx);
    if (r.kind === "pin") this.loadPassage(r.x.sessionId, r.x.anchor?.turn, cx);
    return true;
  }

  // The ask's answer field (2026-11-11: several lines; 2026-12-08, Detail.md 10.4: "Add to your answer", growing
  // with its text): a TextareaState that grows between two row counts and then scrolls (set_auto_grow; detailing.js
  // fieldRows: from one row beside a choice or a checklist, from three for a free ask, where it is the whole answer,
  // to eight). Each change is the draft (Reader typeDraft: posted 800 ms after the last one; flushPending on
  // close, sendDraft on a move), cut at LIMITS.answer with a word on the status line (the store keeps no
  // more). Enter is a new line; ⌘Enter pastes the answers waiting: the mod:ledgr `btw` command (command),
  // or the textarea's own submit when it carries ⌘ (secondary). pasteSheet takes the first of the two, so
  // one keypress is one paste. `typed` keeps the draft before the latest change and when it came, for
  // unbreak (a line break ⌘Enter itself may have put in).
  // The field shows the draft less the head its body owns (2026-12-08, chartr P-0007; Detail.md 13: a choice's picked
  // card is the draft's first line; detailing.js draftParts), and a change writes the whole draft back
  // (draftJoin(it, fieldHead, the field's text)): the cut, the stray line break, the paths taken in and the draft
  // posted all work on the whole draft as before. A change from a field that is no longer the dialog's (one a move
  // left behind) writes nothing, so no draft is joined to another field's head.
  makeAnswer(it) {
    const id = it.id, rows = fieldRows(it), parts = draftParts(it, it.draft ?? "");
    const inp = TextareaState.new({ placeholder: BODY_WORDS.field, value: parts.rest, rows: rows.min });
    try { inp.set_auto_grow(rows.min, rows.max); } catch { /* it keeps its least rows, and scrolls */ }
    inp.on("change", (_e, cx) => {
      if (this.answer !== inp) return;
      const cur = this.viewStore().item(id) ?? it;
      let field = inp.value(), v = draftJoin(cur, this.fieldHead, field);
      if (v.length > LIMITS.answer) {
        const c = cutDraft(v, LIMITS.answer), sp = this.splitDraft(cur, c.text);
        this.fieldHead = sp.head; field = sp.rest; v = draftJoin(cur, sp.head, field); withCaret(inp).set_value(field); this.syncRows(cur);
        this.flash = c.dropped ? ANSWER_CUT_IMAGE : ANSWER_CUT; cx.notify();
      }
      const before = String(this.viewStore().item(id)?.draft ?? "");
      if (v === before) return;                       // nothing new (a set_value of ours echoing back)
      // The field's text before this change (the draft less the same head).
      const was = this.splitDraft(cur, before).rest;
      // ⌘Enter's line break arriving after its paste (the command came first): the text goes back.
      if (Date.now() - this.sheetAt < STRAY_MS && strayBreak(was, field)) { withCaret(inp).set_value(was); return; }
      this.typed = { id, before, rest: was, at: Date.now() };
      this.typeDraft(id, v, cx);
      this.pathsIn(id, before, v, cx);
    });
    inp.on("submit", (e, cx) => { if (e?.secondary) this.pasteSheet(id, cx); });
    // ⌘V with no text on the clipboard (gpui-kit.d.ts: a paste that found no text): its image, if it holds one.
    inp.on("paste_other", (_e, cx) => this.pasteImage(id, cx));
    this.track(inp, { reveal: true });
    this.answer = inp;
    this.answerFor = id;
    this.fieldHead = parts.head;
    this.typed = null;
    this.makeRows(it);
  }

  // A checklist's rows (2026-12-08, chartr P-0008; body-checklist.js, Detail.md 14), made with the answer field (never
  // in render): one TextareaState a line (since 2026-12-09, Detail.md 16: it wraps and grows with its text, one row when
  // empty to six, then scrolls: CHECK_FIELD; it was a one-line InputState), with no placeholder, each holding that
  // line's answer as the draft's head has it (detailing.js checklistValues of fieldHead). A change makes the head from
  // every row (checklistHead) and writes it with setHead, the answer field's text kept after it; a head that would take
  // the draft past LIMITS.answer is refused (the status line says so) and that row goes back to what the head holds. A
  // change from a row a move or a remaking left behind, from rows that take no typing now (a candidate, a closed ask, a
  // checklist declared again while the dialog is open: checkFields; render makes them anew, rowsStale), or one that
  // changes no head (a set_value of ours echoing back, a space at a line's end), writes nothing.
  // A line break in a row (Enter, or a paste of several lines): the answer keeps it as one space (checkAnswer), so the
  // field is set to that at once (through withCaret), and what is shown is what is stored; the mod cannot keep the
  // textarea from putting the break in (Detail.md 16.3). ⌘Enter's own break, should the textarea put one in: arriving
  // after the paste it goes back as it arrives, and arriving before it unbreakRow takes it back before the sheet is made
  // (the answer field's rule, STRAY_MS). ⌘ with Enter in a row pastes the answers waiting, as the answer field's own
  // submit does; a plain Enter's submit, if one comes, does nothing. A row whose field takes the keyboard, or grows while
  // it has it, is brought into view in the body (2026-12-09, Detail.md 17: track's reveal; body-checklist.js tells
  // fieldGrew the row's size).
  // A line that is ticked or picked (2026-12-25, Detail.md 21; listing.js checklistTypesOf): a step's or a yes-or-no's
  // row gets no TextareaState (its entry in `fields` is null) and keeps its value, its line's answer, in `values` (a text
  // row's entry there is null: its field holds its text); a tick or a pick sets it (markRow), a whole draft written sets
  // it from the head (syncRows), and every change of any row makes the one head from them all (rowsHead).
  makeRows(it) {
    this.checkRows = null;
    const lines = checklistOf(it);
    if (bodyOf(it) !== "checklist" || !lines.length) return;
    const types = checklistTypesOf(it);
    const id = it.id, made = { direction: it.direction, checklist: [...lines], checklistTypes: [...types] }, values = checklistValues(made, this.fieldHead);
    const rows = { id, key: rowsKey(it), made, types, fields: [], values: lines.map((_l, i) => (types[i] === "text" ? null : values[i] ?? "")),
      shown: lines.map((_l, i) => values[i] ?? "") };
    rows.fields = lines.map((_l, i) => {
      if (types[i] !== "text") return null;            // a step's or a yes-or-no's row: clicks, no field
      const inp = TextareaState.new({ value: values[i] ?? "", rows: CHECK_FIELD.minRows });
      try { inp.set_auto_grow(CHECK_FIELD.minRows, CHECK_FIELD.maxRows); } catch { /* it keeps one row, and scrolls */ }
      inp.on("change", (_e, cx) => {
        const cur = this.viewStore().item(id) ?? it;
        if (this.checkRows !== rows || !this.checkFields(cur)) return;
        const text = inp.value(), before = rows.shown[i] ?? "";
        if (text === before) return;                  // nothing new (a set_value of ours echoing back)
        const stray = strayBreak(before, text);
        // ⌘Enter's line break arriving after its paste (the command came first): the text goes back.
        if (stray && Date.now() - this.sheetAt < STRAY_MS) { withCaret(inp).set_value(before); return; }
        this.rowTyped = stray ? { rows, i, was: before, at: Date.now() } : null;
        // A line break (Enter, a paste of several lines): the space the answer keeps it as, shown at once.
        const shown = BREAK.test(text) ? checkAnswer(text) : text;
        rows.shown[i] = shown;
        if (shown !== text) withCaret(inp).set_value(shown);
        const head = this.rowsHead(rows);
        if (head === this.fieldHead) return;
        if (!this.setHead(cur, head, cx)) { const back = checklistValues(made, this.fieldHead)[i] ?? ""; rows.shown[i] = back; withCaret(inp).set_value(back); }
      });
      inp.on("submit", (e, cx) => { if (e?.secondary) this.pasteSheet(id, cx); });
      this.track(inp, { redraw: true, reveal: true });
      return inp;
    });
    this.checkRows = rows;
  }

  // The head the rows make, whatever each row's type (2026-12-25, Detail.md 21.2): the one composer (detailing.js
  // checklistHead) over one value a line, a text row's field's text, a step's or a yes-or-no's value as kept.
  rowsHead(rows) {
    return checklistHead(rows.made, rows.fields.map((f, i) => (f ? f.value() : rows.values[i] ?? "")));
  }

  // A step's checkbox clicked, or a yes-or-no's Yes or No (2026-12-25, Detail.md 21; body-checklist.js): the row's new
  // value is what the click writes from its value now (detailing.js tickStep: "done", or "" to untick; pickYesNo: the
  // pick, or "" when it is the pick already), then the head is made from every row (rowsHead) and written through
  // setHead, the door a row's typing takes, with its refusal past LIMITS.answer and its status words (checkNoRoom);
  // refused, the row goes back to what the head holds. A candidate, a closed ask and an archived record take no click
  // (their rows draw none; this says why should one come); a click from rows a move or a remaking left behind, or on a
  // text row, writes nothing. true when it was written.
  tickRow(it, i, cx) {
    return this.markRow(it, i, (v) => tickStep(v), cx);
  }
  pickRow(it, i, pick, cx) {
    return this.markRow(it, i, (v) => pickYesNo(v, pick), cx);
  }
  markRow(it, i, next, cx) {
    if (!it) return false;
    if (isUnconfirmed(it)) { this.flash = unconfirmedNoAnswerWords(it); cx.notify(); return false; }
    if (it.archiveFile) { this.flash = ARCHIVED_READONLY; cx.notify(); return false; }
    if (!answerable(it)) { this.flash = `${H(it)} is closed: Reopen it to answer it.`; cx.notify(); return false; }
    const rows = this.checkRows, cur = this.viewStore().item(it.id) ?? it;
    if (!rows || rows.id !== cur.id || !this.checkFields(cur) || !Number.isInteger(i) || i < 0 || i >= rows.types.length || rows.types[i] === "text") return false;
    rows.values[i] = next(rows.values[i] ?? "");
    rows.shown[i] = rows.values[i];
    const head = this.rowsHead(rows);
    if (head === this.fieldHead) { cx.notify(); return true; }
    if (!this.setHead(cur, head, cx)) { rows.values[i] = checklistValues(rows.made, this.fieldHead)[i] ?? ""; rows.shown[i] = rows.values[i]; return false; }
    return true;
  }

  // ⌘Enter's own line break in a row (makeRows; the answer field's is unbreak's): when a row's latest change, under
  // STRAY_MS ago, did nothing but insert one "\n" (made a space then), the row's text before it goes back and the head is
  // made again, before the sheet is made. A break typed on purpose earlier stays the space it became. true when it did.
  unbreakRow(id, cx) {
    const k = this.rowTyped, rows = this.checkRows;
    if (!k || k.rows !== rows || rows?.id !== id || Date.now() - k.at > STRAY_MS) return false;
    this.rowTyped = null;
    const f = rows.fields[k.i], it = this.viewStore().item(id);
    if (!f || !it) return false;
    rows.shown[k.i] = k.was;
    withCaret(f).set_value(k.was);
    const head = this.rowsHead(rows);
    if (head !== this.fieldHead) this.setHead(it, head, cx);
    return true;
  }

  // The rows' TextareaStates for checklistBody when they take typing (the answer field is drawn: an open, live ask whose
  // session is known; not a candidate, a closed ask or an archived record) and were made for the lines the ask has
  // now, and for how each is answered (rowsKey); else null (the body draws the answers in fields that take no typing).
  // One entry a line: a text row's TextareaState, null for a step's or a yes-or-no's row (2026-12-25, Detail.md 21),
  // which takes clicks while this is not null.
  checkFields(it) {
    const rows = this.checkRows;
    if (!it || !rows || rows.id !== it.id || this.answerFor !== it.id || !this.answer) return null;
    if (!answerable(it) || it.archiveFile || rows.key !== rowsKey(it)) return null;
    return this.viewStore().d.sessions[it.anchor?.sessionId] ? rows.fields : null;
  }

  // The rows shown what the head holds now, after the head changed by a whole draft (setDraft: an image's line, a chip,
  // detail:answer) or the cut: a row is set only when its answer differs (checkAnswer), so a row typed in keeps its
  // text and its caret. A step's or a yes-or-no's row takes the head's value as its own (it has no text to keep).
  syncRows(it) {
    const rows = this.checkRows;
    if (!rows || rows.id !== it?.id) return;
    const values = checklistValues(rows.made, this.fieldHead);
    rows.fields.forEach((f, i) => {
      const v = values[i] ?? "";
      if (!f) { rows.values[i] = v; rows.shown[i] = v; return; }
      if (checkAnswer(f.value()) !== v) { rows.shown[i] = v; withCaret(f).set_value(v); }
    });
  }

  // A checklist ask whose rows are missing or were made for other lines, or for other types (the agent declared it again
  // while the dialog is open): render makes the field and the rows anew from the draft (makeAnswer, from a timer).
  rowsStale(it) {
    if (!it || this.answerFor !== it.id || !this.answer || bodyOf(it) !== "checklist") return false;
    return this.checkRows?.id !== it.id || this.checkRows.key !== rowsKey(it);
  }

  // The row to type in first, on open (the one the body outlines while no row's field has the keyboard: detailing.js
  // outlinedRow): the first text row whose answer is empty, while the rows take typing (2026-12-25, Detail.md 21.3: a
  // step's or a yes-or-no's row has no field; none, and the keyboard goes to the answer field: focusFirst).
  nextRow(it) {
    const fields = this.checkFields(it);
    if (!fields) return null;
    const i = outlinedRow(checklistValues(it, this.fieldHead), -1, checklistTypesOf(it));
    return i >= 0 ? fields[i] ?? null : null;
  }

  // A whole draft split for the answer field (Detail.md 13): the head the field follows now kept when the draft still
  // begins with it, else the draft's own (draftParts); a field with no head keeps none, so text typed into it that
  // happens to read as a head (a line that is exactly a choice) stays in the field where it was typed rather than
  // jumping into a card. Either way draftJoin of the two is the draft.
  splitDraft(it, text) {
    const t = String(text ?? "");
    if (!this.fieldHead) return { head: "", rest: t };
    return draftParts(it, t);
  }

  // The head of an ask's draft as the dialog shows it (a body's picked part: body-choice.js reads it for its cards):
  // the field's when the field is this ask's, else the draft's own (draftParts).
  answerHead(it) {
    if (!it) return "";
    return this.answerFor === it.id && this.answer ? this.fieldHead : draftParts(it, it.draft ?? "").head;
  }

  // A line break ⌘Enter itself put into the answer box (gpui's multi-line Enter may insert one at the caret
  // before the paste fires; unverified live, so defensive): when the box's latest change, under STRAY_MS
  // ago, did nothing but insert one "\n" (detailing.js strayBreak), the text before it goes back into the
  // box and the draft, so the sheet is not split. An Enter typed on purpose earlier is kept. The box's text is the
  // draft less its head (Detail.md 13): the break is looked for there, and the draft put back joins the head of now.
  unbreak(id, cx) {
    const k = this.typed;
    if (!k || k.id !== id || this.answerFor !== id || !this.answer || Date.now() - k.at > STRAY_MS) return false;
    const was = k.rest ?? k.before, it = this.viewStore().item(id);
    if (!strayBreak(was, this.answer.value())) return false;
    this.typed = null;
    this.typeDraft(id, it ? draftJoin(it, this.fieldHead, was) : k.before, cx);
    withCaret(this.answer).set_value(was);
    return true;
  }

  // ⌘Enter on an ask: the answer sheet (Reader copyAnswers: every answer waiting, whatever its turn since 2026-12-10,
  // Detail.md 19: every open ask with an answer typed or picked, those below the threshold too, and this ask whatever
  // its status, deferred or answered, when it has one: its box is what ⌘Enter was pressed in), staged as the list's
  // Paste N. The two signals one ⌘Enter may send (the command and the textarea's submit) make
  // one paste: a second within 500 ms is dropped. true when it staged.
  pasteSheet(id, cx) {
    const now = Date.now();
    if (now - this.sheetAt < 500) return false;
    const st = this.viewStore(), it = st.item(id), s = it ? st.d.sessions[it.anchor?.sessionId] ?? null : null;
    if (!it || !s || !isAgentAsk(it) || !answerable(it)) { this.flash = isUnconfirmed(it) ? unconfirmedNoAnswerWords(it) : "⌘Enter pastes the answers waiting from an open ask: there is none here."; cx.notify(); return false; }
    this.sheetAt = now;
    this.unbreak(id, cx);
    this.unbreakRow(id, cx);
    this.copyAnswers(s, it.anchor?.turn, cx, id);
    return true;
  }

  // The dialog's width (the root's on_size_change): a question, a pin or a branch is drawn in two columns from 760 px.
  // An ask is one column at any width (its frame, Detail.md 9.3), and its answer field sizes itself by its text
  // (makeAnswer), so nothing is fitted to a column (2026-12-08: the measured fitting of 2026-11-23 is gone with the box).
  noteWidth(size, cx) {
    const w = Number(size?.width) || 0;
    if (!w || Math.abs(w - this.width) <= 4) return;
    this.width = w;
    cx.notify();
  }

  // A click on the answer frame outside the textarea (its padding, its icon): the keyboard into the textarea,
  // unless it has it already (a click in the text keeps its caret).
  focusAnswer(id) {
    if (this.answerFor !== id || !this.answer || this.fieldOn === this.answer || this.released) return;
    try { this.answer.focus(); } catch { /* typing still needs a click in the text */ }
  }

  // ── an image in an answer (2026-11-23: attach.js; the file under ledgr-data/attachments/, one line of the
  // draft naming it) ──
  // An open agent ask of this dialog's store that can take an image now (not closed, not archived), else null.
  attachTarget(id) {
    const it = this.viewStore().item(id);
    return it && isAgentAsk(it) && answerable(it) && !it.archiveFile ? it : null;
  }

  // The checks made before any file is written, so none is written for an image that would be refused: an open
  // ask, under ATTACH.perAnswer images, and room in LIMITS.answer for the line (its length is known before the
  // name is drawn: attachName's shape). null: it may be attached; else the status words. base: what is attached.
  attachRoom(id, base, ext) {
    const it = this.attachTarget(id);
    if (!it) return ATTACH_WORDS.closed(base);
    if (!attachDir()) return ATTACH_WORDS.noFolder(base);
    const draft = String(it.draft ?? "");
    if (attachLines(draft).length >= ATTACH.perAnswer) return ATTACH_WORDS.tooMany(base, ATTACH.perAnswer);
    if (withAttach(draft, `${attachDir()}/${attachName(ext)}`).length > LIMITS.answer) return ATTACH_WORDS.tooLong(base, thousands(LIMITS.answer));
    return null;
  }

  // Another image still being attached (one at a time), unless it began over ATTACH.staleMs ago: a run that never
  // came back (a host call left pending) does not lock the row until the dialog closes (review 9.5).
  attachBusy() {
    return Boolean(this.attaching) && Date.now() - (this.attaching.at ?? 0) < ATTACH.staleMs;
  }

  // The seam both routes end in (and any later one): a file already written directly in ledgr-data/attachments/
  // named in ask id's answer. Its line goes at the end of the draft (setDraft: the draft, the box, the Paste
  // buttons), checked again first (an open ask, the fifth image, the answer's room: the draft may have changed
  // while the file was written; refused, the file stays). o.size: its bytes (the thumbnail rule); o.how: words
  // after its name ("converted to PNG"). Sets the status line; returns its words.
  attachWritten(id, path, cx, o = {}) {
    const name = baseName(path), it = this.attachTarget(id);
    let words;
    if (!isOurs(path)) words = ATTACH_WORDS.notOurs(path);
    else if (!it) words = ATTACH_WORDS.closed(name);
    else {
      // o.replace: the image's path that arrived in the box as text (attach.js pastedPaths: {raw, text, at}), whose
      // place the attachment line takes;
      // when that line is no longer there, o.orAppend (a drop) names it at the end, else it is not named.
      const draft = String(it.draft ?? "");
      let next = o.replace ? withAttachAt(draft, o.replace, path) : withAttach(draft, path);
      if (next === null && o.orAppend) next = withAttach(draft, path);
      if (next === null) words = ATTACH_WORDS.pathGone(name);
      else if (attachLines(draft).length >= ATTACH.perAnswer) words = ATTACH_WORDS.tooMany(name, ATTACH.perAnswer);
      else if (next.length > LIMITS.answer) words = ATTACH_WORDS.tooLong(name, thousands(LIMITS.answer));
      else {
        this.setDraft(it, next, cx, { line: attachLine(path) });
        if (Number(o.size) > 0 && o.dims) this.attachInfo.set(path, { size: Number(o.size), dims: o.dims, gone: false });
        words = ATTACH_WORDS.attached(name, H(it), o.how ?? "");
      }
    }
    this.flash = words;
    cx.notify();
    return words;
  }

  // Files dropped on the answer's frame (views.js answerBox, on_drop: absolute paths): each one in turn checked,
  // copied in (attach.js copyIn: fs only, bounded) and named in the answer (attachWritten); the status line then
  // says what became of each. One attaching at a time. The demo copies nothing.
  dropOnAnswer(id, ev, cx) {
    // A file the text route took in lately (Herdr's textarea put its path into the box too): not again.
    const paths = (Array.isArray(ev?.paths) ? ev.paths : []).filter((p) => typeof p === "string" && p && !this.tookLately(p, "text"));
    if (!paths.length || this.released) return;
    if (this.demo) { this.flash = ATTACH_WORDS.demo(paths.map((p) => baseName(p) || p).join(", ")); cx.notify(); return; }
    if (this.attachBusy()) { this.flash = ATTACH_WORDS.busy; cx.notify(); return; }
    const mine = this.attaching = { id, at: Date.now() };
    // Known at once, so its path arriving in the text in the same moment is not taken a second time.
    for (const p of paths) this.recentSrc.set(p, { at: Date.now(), route: "drop", path: null, raw: null });
    this.flash = ATTACH_WORDS.copying(paths.length);
    cx.notify();
    cx.spawn(async (cx) => {
      const words = [];
      try { for (const p of paths) { try { words.push(await this.attachDropped(id, p, cx)); } finally { this.settledSrc(p); } } }
      catch (e) { words.push(ATTACH_WORDS.copyFailed(baseName(paths[words.length]) || "The file", String(e?.message ?? e).slice(0, 160))); }
      finally {
        if (this.attaching === mine) this.attaching = null;
        if (!this.released) { this.flash = words.join(" "); cx.notify(); }
      }
    });
  }

  // One dropped file: what needs no file first (an image by its name, attachRoom), then the copy, then
  // attachWritten. Its status words.
  async attachDropped(id, src, cx) {
    const base = baseName(src) || String(src), ext = extOf(src);
    if (!ext) return ATTACH_WORDS.notImage(base);
    const pre = this.attachRoom(id, base, ext);
    if (pre) return pre;
    const seen = this.recentSrc.get(src) ?? { at: Date.now(), route: "drop", path: null, raw: null };
    this.recentSrc.set(src, seen);
    const r = await copyIn(src, cx);
    if (!r.ok) {
      if (r.kind === "type") return ATTACH_WORDS.notImage(base);
      if (r.kind === "large") return ATTACH_WORDS.tooLarge(base, overWords(r.size), sizeWords(ATTACH.maxBytes));
      if (r.kind === "empty") return ATTACH_WORDS.empty(base);
      if (r.kind === "read") return ATTACH_WORDS.unreadable(base, r.why);
      if (r.kind === "back") return ATTACH_WORDS.backShort(base);
      return ATTACH_WORDS.copyFailed(base, r.why ?? "unknown error");
    }
    seen.path = r.path;
    // Its path reached the text meanwhile (the textarea's own insert): the attachment line takes that line's place
    // (or, that line gone, goes at the end as for any drop).
    return this.attachWritten(id, r.path, cx, { size: r.size, dims: r.dims, replace: seen.raw ?? undefined, orAppend: true });
  }

  // Is src being taken in by route, or was it within SAME_SOURCE_MS?
  tookLately(src, route) {
    const r = this.recentSrc.get(src);
    return Boolean(r) && r.route === route && (!r.done || Date.now() - r.at < SAME_SOURCE_MS);
  }

  // A source's attach finished (taken in or refused): its window runs from now; entries a minute old go.
  settledSrc(src) {
    const r = this.recentSrc.get(src);
    if (r) { r.done = true; r.at = Date.now(); }
    for (const [k, v] of this.recentSrc) if (v.done && Date.now() - v.at > 60000) this.recentSrc.delete(k);
  }

  // An image's path that arrived in the answer box in one change (a capture tool's clipboard or a file copied in
  // Finder, pasted; a file dropped on the text: Herdr's textarea inserts its path; attach.js pastedPaths): each
  // copied in as a drop is (copyIn: fs only, the same limits, one at a time) and its line replaced by the
  // attachment line; on any refusal the path stays as text (the agent can read it) and the status line says why.
  // A path typed by hand is never taken. The same file just dropped on the frame is one attachment: its raw line
  // goes, or the drop's line takes its place. Never the clipboard's reader, never a process.
  pathsIn(id, before, now, cx) {
    const found = pastedPaths(before, now);
    if (!found.length || this.released) return;
    const todo = [];
    for (const f of found) {
      const d = this.recentSrc.get(f.src);
      if (d && this.tookLately(f.src, "drop")) {
        if (d.path) { const it = this.attachTarget(id), next = it ? withoutRaw(String(it.draft ?? ""), f) : null; if (next !== null) this.setDraft(it, next, cx); }
        else d.raw = f;
        continue;
      }
      todo.push(f);
    }
    if (!todo.length) return;
    const names = todo.map((f) => baseName(f.src)).join(", ");
    if (this.demo) { this.flash = ATTACH_WORDS.demoPath(names); cx.notify(); return; }
    if (this.attachBusy()) { this.flash = ATTACH_WORDS.stays(`${names}: ${ATTACH_WORDS.busy}`); cx.notify(); return; }
    const mine = this.attaching = { id, at: Date.now() };
    for (const f of todo) this.recentSrc.set(f.src, { at: Date.now(), route: "text", path: null, raw: f });
    this.flash = ATTACH_WORDS.copying(todo.length);
    cx.notify();
    cx.spawn(async (cx) => {
      const words = [];
      try { for (const f of todo) { try { words.push(await this.attachPathLine(id, f, cx)); } finally { this.settledSrc(f.src); } } }
      catch (e) { words.push(ATTACH_WORDS.stays(ATTACH_WORDS.copyFailed(baseName(todo[words.length]?.src) || "The file", String(e?.message ?? e).slice(0, 160)))); }
      finally {
        if (this.attaching === mine) this.attaching = null;
        if (!this.released) { this.flash = words.join(" "); cx.notify(); }
      }
    });
  }

  // One path line (pathsIn): checked (an image ledgr takes, an open ask, the fifth, the answer's room with the
  // attachment line in its place), copied in, then named in place of the line (attachWritten's replace). Its
  // words; every refusal says the path stays as text.
  async attachPathLine(id, f, cx) {
    const base = baseName(f.src) || f.src;
    if (!f.ext) return ATTACH_WORDS.stays(ATTACH_WORDS.notImage(base));
    const it = this.attachTarget(id);
    if (!it) return ATTACH_WORDS.stays(ATTACH_WORDS.closed(base));
    if (!attachDir()) return ATTACH_WORDS.stays(ATTACH_WORDS.noFolder(base));
    const draft = String(it.draft ?? "");
    if (attachLines(draft).length >= ATTACH.perAnswer) return ATTACH_WORDS.stays(ATTACH_WORDS.tooMany(base, ATTACH.perAnswer));
    const probe = withAttachAt(draft, f, `${attachDir()}/${attachName(f.ext)}`);
    if (probe === null) return ATTACH_WORDS.pathEdited(base);
    if (probe.length > LIMITS.answer) return ATTACH_WORDS.stays(ATTACH_WORDS.tooLong(base, thousands(LIMITS.answer)));
    const r = await copyIn(f.src, cx);
    if (!r.ok) {
      if (r.kind === "type") return ATTACH_WORDS.stays(ATTACH_WORDS.notImage(base));
      if (r.kind === "large") return ATTACH_WORDS.stays(ATTACH_WORDS.tooLarge(base, overWords(r.size), sizeWords(ATTACH.maxBytes)));
      if (r.kind === "empty") return ATTACH_WORDS.stays(ATTACH_WORDS.empty(base));
      if (r.kind === "read") return ATTACH_WORDS.stays(ATTACH_WORDS.unreadable(base, r.why));
      if (r.kind === "back") return ATTACH_WORDS.stays(ATTACH_WORDS.backShort(base));
      return ATTACH_WORDS.stays(ATTACH_WORDS.copyFailed(base, r.why ?? "unknown error"));
    }
    const seen = this.recentSrc.get(f.src);
    if (seen) seen.path = r.path;
    const words = this.attachWritten(id, r.path, cx, { size: r.size, dims: r.dims, replace: f, how: "from its path" });
    return / not attached: /.test(words) ? ATTACH_WORDS.stays(words) : words;
  }

  // ⌘V in the answer box with no text on the clipboard (the textarea's paste_other), or the row's Paste image:
  // the clipboard's image written as a PNG in ledgr-data/attachments/ (opener.js clipboardImage, the one process
  // this starts, on the person's paste or click) and named in the answer (attachWritten). One at a time; the
  // fifth image and the answer's room are checked before anything runs, so no file is written for an image that
  // would be refused; the demo runs nothing.
  pasteImage(id, cx) {
    if (this.released) return;
    const what = "The image on the clipboard";
    if (this.demo) { this.flash = ATTACH_WORDS.demo(what); cx.notify(); return; }
    if (this.attachBusy()) { this.flash = ATTACH_WORDS.busy; cx.notify(); return; }
    const pre = this.attachRoom(id, what, "png");
    if (pre) { this.flash = pre; cx.notify(); return; }
    const mine = this.attaching = { id, at: Date.now() };
    this.flash = ATTACH_WORDS.reading;
    cx.notify();
    cx.spawn(async (cx) => {
      let words = null, slot = null;
      try {
        slot = await prepareSlot("png", cx);
        if (!slot.ok) words = ATTACH_WORDS.clipFailed(`ledgr-data/attachments/ could not be made ready (${slot.why})`);
        else {
          // Bounded here too (review 9.5): exec has Herdr's own limit, but a host call can be left pending.
          const r = await within(cx, ATTACH.clipMs, clipboardImage(slot.path), "the clipboard reader")
            .catch((e) => ({ ok: false, why: e?.timedOut ? `it did not finish within ${ATTACH.clipMs / 1000} s` : String(e?.message ?? e).slice(0, 160) }));
          if (r.ok) { if (this.attaching === mine) this.attaching = null; if (!this.released) this.attachWritten(id, slot.path, cx, { size: r.bytes, how: r.converted ? "converted to PNG" : "" }); }
          else if (r.none) words = ATTACH_WORDS.noImage;
          else if (r.large) words = ATTACH_WORDS.clipLarge(overWords(r.bytes), sizeWords(ATTACH.maxBytes));
          else {
            words = ATTACH_WORDS.clipFailed(r.why ?? "unknown error");
            // A write that failed part way may have left a file under that name (the script never writes over
            // one, and nothing here deletes): say so.
            const at = r.refused ? null : await statAt(slot.path).catch(() => null);
            if (at?.exists) words = `${words} ${ATTACH_WORDS.partial(baseName(slot.path))}`;
          }
        }
      } catch (e) { words = ATTACH_WORDS.clipFailed(String(e?.message ?? e).slice(0, 160)); }
      finally {
        if (this.attaching === mine) this.attaching = null;
        if (words && !this.released) { this.flash = words; cx.notify(); }
      }
    });
  }

  // Remove on an attachment's chip: its line out of the draft (the rest as typed). The file stays.
  removeAttach(id, path, cx) {
    const it = this.viewStore().item(id);
    if (!it) return;
    this.setDraft(it, withoutAttach(String(it.draft ?? ""), path), cx);
    this.flash = ATTACH_WORDS.removed(baseName(path));
    cx.notify();
  }

  // Reveal in Finder on an attachment's chip: through the status line's own reveal (revealLink, open -R).
  revealAttach(path, cx) {
    if (this.attachInfo.get(path)?.gone) { this.flash = ATTACH_WORDS.revealGone(baseName(path)); cx.notify(); return; }
    this.linkHit = { path, shown: baseName(path), flash: null };
    this.revealLink(cx);
  }

  // The images the answer names, for the row under the box: [{path, name, rel, tw, th, sizeText, gone}]. rel
  // (image()'s path, relative to the app's folder) and its size tw × th only when thumbnails are on
  // (ui.attachmentThumbs, default on), the file is at most ATTACH.thumbBytes and its header gives a PNG's or a
  // JPEG's size of at most ATTACH.thumbPx a side.
  attachRowFor(it) {
    const thumbs = this.cfg?.ui?.attachmentThumbs !== false;
    return attachLines(it?.draft).map((a) => {
      const info = this.attachInfoOf(a.path);
      const small = Boolean(info) && !info.gone && info.size > 0 && info.size <= ATTACH.thumbBytes;
      // A thumbnail only for a PNG or JPEG whose header gives its size, at most thumbPx a side, both sides set.
      const tz = thumbs && small ? thumbSize(info.dims) : null, rel = tz ? appRelative(a.path) : null;
      return { ...a, rel, tw: rel ? tz.w : 0, th: rel ? tz.h : 0, gone: Boolean(info?.gone), sizeText: info?.size > 0 ? sizeWords(info.size) : "" };
    });
  }

  // An attachment's size, pixel size and presence (attach.js fileInfo), read once from a timer (from render: never awaited
  // there); null until then. The demo reads nothing.
  attachInfoOf(path) {
    const got = this.attachInfo.get(path);
    if (got) return got.loading ? null : got;
    this.attachInfo.set(path, { loading: true });
    const cx = this.rcx;
    if (this.demo || !cx) return null;
    cx.timer.after(0, (cx) => cx.spawn(async (cx) => {
      const r = await fileInfo(path, cx).catch(() => ({ size: null, dims: null, gone: false }));
      this.attachInfo.set(path, r);
      if (!this.released) cx.notify();
    }));
    return null;
  }

  // Which of the dialog's fields has the keyboard (Tab moves from it). o.redraw: a field whose focus the drawing shows
  // (a checklist's row: the accent outline marks the row whose field has the keyboard, detailing.js outlinedRow;
  // 2026-12-09, Detail.md 16), so its focus and its blur draw again (cx.notify, as the changes mod's commit field does).
  // o.reveal: a field of the ask's body (a checklist's row, the answer field; 2026-12-09, Detail.md 17) brought into
  // view when it takes the keyboard (Tab, Shift-Tab, a click, the dialog opening: each reaches here as its focus), so its
  // focus draws again too (once); its blur draws nothing for it.
  track(state, o = {}) {
    state.on("focus", (_e, cx) => {
      this.fieldOn = state;
      // The focus the dialog gave itself on opening reveals nothing: an ask opens at its top (the owner, 2026-12-09:
      // "always open at the top please"). Any later focus of the same field does.
      const q = this.quietFocus; this.quietFocus = null;
      const quiet = Boolean(q) && q.state === state && Date.now() - q.at < QUIET_FOCUS_MS;
      if (o.reveal && !quiet) this.reveal = state;
      if (o.redraw || (o.reveal && !quiet)) cx?.notify?.();
    });
    state.on("blur", (_e, cx) => { if (this.fieldOn !== state) return; this.fieldOn = null; if (o.redraw) cx?.notify?.(); });
  }

  // A part of the ask's body that holds a field measured (on_size_change: a checklist's row, the answer field's part;
  // 2026-12-09, Detail.md 17): key, the part's element id; state, its field. When it grew while its field has the
  // keyboard (the field's text wrapped onto another row, an image's chip under the answer field), the next render brings
  // it into view. Its first size, a shrink, or a growth while the keyboard is elsewhere: noted, nothing scrolled.
  fieldGrew(key, state, size, cx) {
    const h = Number(size?.height);
    if (!key || !state || !Number.isFinite(h) || this.released) return;
    const was = this.fieldH.get(key);
    this.fieldH.set(key, h);
    if (was === undefined || h <= was + 0.5 || this.fieldOn !== state) return;
    this.reveal = state;
    cx?.notify?.();
  }

  // The index of the body's part to bring into view for the field `reveal` names (askParts: rowsAt, where a checklist's
  // rows begin among the parts, a row each; answerAt, the answer field's part, -1 when none is drawn), or -1.
  revealIndex(it, rowsAt, answerAt) {
    const f = this.reveal;
    if (!f || !it) return -1;
    if (f === this.answer) return this.answerFor === it.id ? answerAt : -1;
    const i = bodyOf(it) === "checklist" ? (this.checkFields(it) ?? []).indexOf(f) : -1;
    return i >= 0 && rowsAt >= 0 ? rowsAt + i : -1;
  }

  // The field that has the keyboard brought into view (2026-12-09, Detail.md 17), from render, once per request (a
  // focus or a growth: track, fieldGrew): at, its part's index among this frame's parts of the body (revealIndex), so a
  // part added or taken away above it since the request (the title's text, the reply opened) cannot point it elsewhere.
  // ScrollHandle.scroll_to_item reveals that part with the smallest scroll and leaves one already wholly in view where
  // it is. The marked passage's own scroll in the same frame (the reply opened) goes first: the request is dropped.
  revealField(at, passage) {
    if (!this.reveal) return;
    this.reveal = null;
    if (passage || !(at >= 0)) return;
    try { this.leftScroll.scroll_to_item(at); } catch { /* it stays where it is */ }
  }

  // shared("ledgr.detail").open names this dialog and its target; the closed record already there stays
  // (the panel acts on a closed record once, by its `at`).
  writeOpen() {
    if (!this.inApp || !this.overlay || !this.target) return;
    const cur = shared("ledgr.detail"), tg = this.target;
    setShared("ledgr.detail", { open: { overlay: this.overlay, opener: this.p.opener ?? null, session: tg.session ?? null, kind: tg.kind, id: tg.id, at: Date.now() },
      closed: cur && typeof cur === "object" ? cur.closed ?? null : null });
  }

  // This dialog is the one the panel last opened (outside the app: always).
  isCurrent() {
    if (!this.inApp) return true;
    return shared("ledgr.detail")?.open?.overlay === this.overlay;
  }

  // The `open` state of the props, once the record is found (2.8): a dialog opened before store.json has
  // the record (a question just parked) keeps it until a reload brings the record (render).
  applyOpen(cx) {
    const o = this.p.open;
    const st = this.viewStore(), r = this.resolve(st);
    if (!o || !r) return;
    this.p.open = null;
    const x = r.x;
    // "whole" shows the message whole; an ask's under its quote line, opened (Detail.md 10.3).
    if (o === "whole" && r.kind === "ask") this.replyOpen = true;
    if (r.archived) { if (o === "whole") this.whole = true; return; }   // read-only: only the whole message
    if (o === "whole") this.whole = true;
    else if (o === "defer" || o === "more") this.dd = this.menuKey(r, o);
    else if (o === "confirm" && r.kind === "question") { const s = st.d.sessions[x.anchor?.sessionId]; if (s) this.openConfirm(x, s, cx); }
    else if (o === "conclude" && r.kind === "branch") this.openConclude(st, x, cx);
    else if (o === "note" && r.kind === "pin") this.editPinNote(x, cx);
    else if (ACTION_STATES.includes(o)) cx.timer.after(0, (cx) => this.runOpenAction(o, cx));
  }

  // The action states: Go to anchor, Ask here, Ask for a conclusion, the confluence again, Close branch armed.
  runOpenAction(o, cx) {
    const st = this.viewStore(), r = this.resolve(st);
    if (!r || this.released || r.archived) return;
    const x = r.x, s = r.kind === "pin" ? st.d.sessions[x.sessionId] ?? null : r.kind === "branch" ? st.d.sessions[x.parentSessionId] : st.d.sessions[x.anchor?.sessionId];
    if (o === "go" && r.kind === "pin") { if (s) this.goToPin(x, s, cx); }
    else if (o === "go" && s && r.kind !== "branch") this.goTo(x, s, cx);
    else if (o === "ask-here" && r.kind === "question" && s && st.pinsOf(x).length) this.askPinsHere(x, s, cx);
    else if (o === "ask-conclusion" && r.kind === "branch") this.askForConclusion(st, x, cx);
    else if (o === "again") {
      const br = r.kind === "branch" ? x : r.kind === "question" ? st.d.branches[x.rejoin?.branchId] ?? null : null;
      if (br) this.copyConfluence(st, br, cx);
    } else if (o === "close" && r.kind === "branch") this.closeAsk = x.id;
    cx.notify();
  }

  menuKey(r, which) {
    if (r.kind === "pin") return `pinmore-${r.x.id}`;
    if (r.kind === "branch") return `brmore-${r.x.id}`;
    return `${which === "defer" ? "defer" : "more"}-${r.x.id}`;
  }

  // The keyboard on open (2.7): the note or the Conclude text when opened on them, an open ask's answer (a
  // checklist's: its first empty row, the one the body outlines, Detail.md 14; all filled, the answer field),
  // else the dialog itself. Once now and once after 400 ms (as the capture box does), unless a field of
  // the dialog has it by then.
  focusFirst(cx) {
    const pick = (late) => {
      if (this.released) return;
      if (late && (this.fieldOn || this.keys.is_focused())) return;
      const st = this.viewStore(), r = this.resolve(st);
      const field = this.note?.input ?? this.conclude?.input ?? (r?.kind === "ask" && answerable(r.x) && this.answerFor === r.x.id ? this.nextRow(r.x) ?? this.answer : null);
      if (field) this.quietFocus = { state: field, at: Date.now() };   // the opening's own focus: no reveal (track)
      try { (field ?? this.keys).focus(); } catch { /* clicks still work */ }
    };
    cx.timer.after(0, () => pick(false));
    cx.timer.after(400, () => pick(true));
  }

  close() {
    if (this.overlay) closeOverlay(this.overlay);
  }

  // Close with the keyboard left in a pane (a staging, a pane focused): the panel focuses it again if
  // Herdr gave the keyboard back to the panel.
  closeTo(terminal) {
    this.closedBy = "pane";
    this.closedTerminal = terminal ?? null;
    this.close();
  }

  // From the View's close (Esc, a click outside, a closing act, a staging): the closed record first (the
  // panel's cursor, its flash, the drafts typed here), then every event and draft not yet written. A paste
  // still waiting for the focus is cancelled by the close, but its message is on the clipboard and its
  // pane was focused: the record says focus "pane" (that terminal) and to paste with ⌘V there.
  async release() {
    if (this.released) return;
    this.released = true;
    const cut = this.pastePending() && this.staged ? this.staged : null;
    if (cut) {
      const words = pasteCutWords(cut);
      this.flash = this.closedBy === "act" && this.flash ? `${this.flash} ${words}` : words;
      this.closedBy = "stage";
      this.closedTerminal = cut.terminal;
    }
    if (this.inApp && this.p.ok && this.target) {
      const tg = this.target;
      const mine = { overlay: this.overlay, opener: this.p.opener ?? null, session: tg.session ?? null, kind: tg.kind, id: tg.id, at: Date.now(),
        flash: this.flash || null, focus: focusAfter(this.closedBy), terminal: this.closedTerminal ?? null, drafts: this.draftsOut() };
      try { setShared("ledgr.detail", mergeClosed(shared("ledgr.detail"), mine)); } catch { /* closing */ }
    }
    try { await this.flushPending(); } catch { /* closing */ }
  }

  // The answers typed here, {[itemId]: text} (the panel shows them at once, until store.json has them).
  draftsOut() {
    const out = {};
    if (this.drafts instanceof Map) for (const [id, d] of this.drafts) if (typeof d?.text === "string") out[id] = d.text;
    return out;
  }

  // ── commands ─────────────────────────────────────────────────────────
  command(c, cx) {
    if (!this.p.ok || this.released || typeof c !== "string") return;
    if (c === "tab" || c === "backtab") { this.tabField(c === "tab" ? 1 : -1, cx); return; }
    if (!this.isCurrent()) return;
    if (c === "detail:close") { this.closedBy = "esc"; this.close(); return; }
    const st = this.viewStore(), r = this.resolve(st);
    // ⌘↓ / ⌘↑ (keys.json mod:ledgr): the next or previous record in place, only while the dialog holds the
    // keyboard (a capture box opened on top of it has it then, as for ⌘Enter); detail:next and
    // detail:prev (scripts) and the header's controls always.
    if (c === "detail-next" || c === "detail-prev") { if (this.holdsKeys(st, r)) this.step(c === "detail-next" ? 1 : -1, cx); return; }
    if (c === "detail:next" || c === "detail:prev") { this.step(c === "detail:next" ? 1 : -1, cx); return; }
    if (!r) return;
    // An archived record is read-only: the whole message, and Reopen (detail:reopen, for scripts); anything
    // that would change it says so (no answer, no Done); the panel's per-item commands are not for it.
    if (r.archived) {
      if (c === "detail:whole") this.toggleWhole(r);
      else if (c === "detail:reopen") this.reopenArchived(r.x, cx);
      else if (c === "detail:done" || c.startsWith("detail:pick:") || c.startsWith("detail:answer:")) this.flash = ARCHIVED_READONLY;
      return;
    }
    // ⌘Enter: the capture box's /btw, here every answer waiting (2026-12-10, Detail.md 19; the turn's before), only
    // while the dialog holds the keyboard (a capture box opened on top of it has it then, and its ⌘Enter is its own).
    if (c === "btw") {
      if (!this.holdsKeys(st, r)) return;
      if (r.kind === "ask") this.pasteSheet(r.x.id, cx);
      else this.flash = "⌘Enter pastes the answers waiting from an ask; this is not an ask.";
      return;
    }
    const x = r.x;
    const s = r.kind === "pin" ? st.d.sessions[x.sessionId] ?? null : r.kind === "branch" ? st.d.sessions[x.parentSessionId] ?? null : st.d.sessions[x.anchor?.sessionId] ?? null;
    const item = r.kind === "ask" || r.kind === "question";
    if (c === "detail:done") {
      if (item && !isClosed(x)) this.actClose(x, "resolve", null, cx); else this.flash = "Nothing to mark done here.";
    } else if (c === "detail:whole") this.toggleWhole(r);
    else if (c.startsWith("detail:pick:")) {
      const o = r.kind === "ask" ? choicesOf(x).options[Number(c.slice("detail:pick:".length))] : undefined;
      if (o === undefined) this.flash = "No such option here."; else this.pickOption(x, o, cx);
    } else if (c.startsWith("detail:answer:")) {
      if (r.kind === "ask" && answerable(x)) this.setDraft(x, c.slice("detail:answer:".length), cx); else this.flash = isUnconfirmed(x) ? unconfirmedNoAnswerWords(x) : "No open ask here.";
    } else if (c === "branch-split" || c === "branch-agent") {
      if (this.confirm) { this.confirm.placement = c === "branch-agent" ? "agent" : "split"; this.confirm.isolate = false; }
    } else if (c === "launch-branch") {
      const it = this.confirm ? st.item(this.confirm.itemId) : null, is = it ? st.d.sessions[it.anchor?.sessionId] : null;
      if (it && is) this.launch(it, is, cx); else this.flash = "No Branch confirmation is open.";
    } else if (c === "send-to-trunk") {
      const br = this.conclude ? st.d.branches[this.conclude.branchId] : null;
      if (br) this.sendToTrunk(st, br, cx); else this.flash = "No Conclude editor is open.";
    } else if (c.startsWith("conclude-edit:")) {
      const k = this.conclude;
      if (k) {
        k.text = `${k.input.value().trimEnd()}\n${c.slice("conclude-edit:".length).replace(/\\n/g, "\n")}`;
        k.input.set_value(k.text);
        k.edited = true;
        this.saveKept(k.branchId, k.text);
      } else this.flash = "No Conclude editor is open.";
    }
    // The panel's commands on one item: this dialog does them when it is open on that item (the panel
    // resolves the handle in its shown session, the one it opened this dialog from).
    else if (/^(pick|copy-answer|go|whole|menu|ask-here):/.test(c)) {
      const [kind, h, arg] = c.split(":");
      if (!this.isMine(st, r, h)) return;
      if (kind === "pick" && r.kind === "ask") { const o = choicesOf(x).options[Number(arg)]; if (o === undefined) this.flash = `${h} has no option ${arg}.`; else this.pickOption(x, o, cx); }
      else if (kind === "copy-answer" && r.kind === "ask" && isUnconfirmed(x)) this.flash = unconfirmedNoAnswerWords(x);
      else if (kind === "copy-answer" && r.kind === "ask" && s) this.copyAnswer(x, s, cx);
      else if (kind === "go" && r.kind === "pin") { if (s) this.goToPin(x, s, cx); }
      else if (kind === "go" && item && s) this.goTo(x, s, cx);
      else if (kind === "whole") this.toggleWhole(r);
      else if (kind === "menu") this.dd = this.menuKey(r, arg);
      else if (kind === "ask-here" && r.kind === "question" && s && st.pinsOf(x).length) this.askPinsHere(x, s, cx);
    } else if (c === "conclude" || c === "ask-conclusion" || c === "copy-confluence" || c === "close-branch") {
      if (r.kind !== "branch" || this.panelBranch(st, c)?.id !== x.id) return;
      if (c === "conclude") this.openConclude(st, x, cx);
      else if (c === "ask-conclusion") this.askForConclusion(st, x, cx);
      else if (c === "copy-confluence") this.copyConfluence(st, x, cx);
      else if (this.closeAsk === x.id) this.closeBranch(x, cx);
      else this.closeAsk = x.id;
    }
  }

  // The message whole, or around the passage (detail:whole, whole:<h>): an ask's reply, under its quote line, is
  // opened when it turns whole, so the command shows what it says (Detail.md 10.3).
  toggleWhole(r) {
    this.whole = !this.whole;
    if (this.whole && r?.kind === "ask") this.replyOpen = true;
  }

  // The chevron of an ask's quote line (views.js quoteLine): its whole reply opened under it, or closed. Opened, the
  // marked passage is brought into view once (render: scrolledTo).
  toggleReply(cx) {
    this.replyOpen = !this.replyOpen;
    if (this.replyOpen) this.scrolledTo = null;
    cx.notify();
  }

  // Whether handle h, looked up as the panel looks it up (panel.js resolveHandle), is this dialog's record:
  // a branch by its hc name (br-q3-7c1e) or id; an item or pin by its handle in the panel's session.
  isMine(st, r, h) {
    const k = String(h ?? "").trim();
    if (!k) return false;
    if (r.kind === "branch") return k === r.x.name || k === r.x.id;
    const sid = this.target.session ?? (r.kind === "pin" ? r.x.sessionId : r.x.anchor?.sessionId);
    if (!sid) return false;
    const hit = /^\[?P\d+\]?$/i.test(k) ? st.pinByHandle(sid, k) : st.byHandle(sid, k);
    return hit?.id === r.x.id;
  }

  // The branch the panel's conclude, ask-conclusion, copy-confluence and close-branch pick: the newest of
  // the shown session's branches that fits (as the panel finds it).
  panelBranch(st, c) {
    const brs = this.target.session ? st.branchesOf(this.target.session) : [];
    if (c === "conclude") return brs.find((b) => this.canConclude(st, b)) ?? null;
    if (c === "ask-conclusion") return brs.find((b) => this.canConclude(st, b) && b.terminal) ?? null;
    if (c === "copy-confluence") return brs.find((b) => b.status === "concluded") ?? null;
    return brs.find((b) => b.status === "rejoined" && !b.closedAt) ?? null;
  }

  // Tab / Shift-Tab: the next or previous field of the dialog (a checklist's rows, the answer, the note, the
  // Conclude text, then the dialog itself), only while the dialog or one of its fields holds the keyboard, so a
  // Tab in a capture box opened on top is never taken.
  tabField(d, cx) {
    const st = this.viewStore(), r = this.resolve(st);
    const fields = this.fieldsOf(r);
    const inField = Boolean(this.fieldOn) && fields.includes(this.fieldOn);
    if (!inField && !this.keys.is_focused()) return;
    const ring = [...fields, this.keys];
    const i = inField ? ring.indexOf(this.fieldOn) : ring.length - 1;
    const next = ring[(i + d + ring.length) % ring.length];
    cx.timer.after(0, () => { try { next.focus(); } catch { /* a click still reaches it */ } });
  }

  // The dialog's fields for record r: the open ask's checklist rows (when they take typing: checkFields) and its
  // answer, the pin note, the Conclude text.
  fieldsOf(r) {
    const ask = r?.kind === "ask" && answerable(r.x) && this.answerFor === r.x.id;
    return [...(ask ? this.checkFields(r.x) ?? [] : []), ask ? this.answer : null, this.note?.input ?? null, this.conclude?.input ?? null].filter(Boolean);
  }

  // The dialog, or one of its fields, holds the keyboard (a field reported focus more recently than blur).
  holdsKeys(st, r) {
    if (Boolean(this.fieldOn) && this.fieldsOf(r ?? this.resolve(st ?? this.viewStore())).includes(this.fieldOn)) return true;
    try { return this.keys.is_focused(); } catch { return false; }
  }

  // Sub-rows, usage lines, the question of a branch, ⌘↓ / ⌘↑: the dialog shows that record instead, in
  // place (2.8). A pin note typed and not saved is saved first (saveNote); the rest of the per-item state
  // goes; the open record follows (the panel's cursor with it). The keyboard goes to the dialog itself,
  // never to a field: the answer box's own bindings (⌘↓ / ⌘↑ move its caret) run before the dialog's, so a
  // second ⌘↓ from inside it would not step. Tab enters it. archived: an archived record's file (a step
  // through CLOSED's archived rows); its session's archive is read first when it is not read yet.
  retarget(kind, id, session, cx, archived = null) {
    if (!id) return;
    const was = this.resolve(this.viewStore());
    if (was?.kind === "pin") this.saveNote(was.x, cx);
    this.target = { kind, id, session: session ?? this.target?.session ?? null, archived: archived ?? null };
    this.answer = null; this.answerFor = null; this.fieldHead = ""; this.checkRows = null; this.rowTyped = null; this.typed = null; this.note = null; this.confirm = null; this.conclude = null; this.closeAsk = null;
    this.pinDel = null; this.whole = false; this.replyOpen = false; this.dd = null; this.scrolledTo = null; this.fieldOn = null; this.linkHit = null; this.reopening = null;
    this.reveal = null; this.fieldH.clear();   // no field of the last record is brought into view (Detail.md 17)
    if (archived && this.arch?.sid !== this.target.session) this.archiveFor(this.target.session, cx, true);
    // An ask's body opens at its top (the frame's review fix 1, 2026-12-08): the body keeps one scroll handle, so the
    // offset the last ask was read at would otherwise hide the next one's summary and answer box. Its first part
    // revealed is its top (the request is consumed after the next layout, the new ask's).
    if (kind === "ask") { try { this.leftScroll.scroll_to_item(0); } catch { /* it stays where it was */ } }
    this.prepare(cx);
    if (this.inApp) this.writeOpen();
    cx.timer.after(0, () => { try { this.keys.focus(); } catch { /* clicks still work */ } });
    cx.notify();
  }

  // The lane this record is drawn in, in the panel's order (listing.js laneOf), and where it stands there.
  // An archived record's: the archived rows as read (the store's ids left out, as the panel lists them).
  // An ask's (2026-12-08): its rail (railModel), the only pager of the ask's frame. A question's: its lane's questions
  // (the frame's review fix 4): in a fold that mixes them (closed, the archived rows, older than a day, deferred) the
  // asks are stepped over, as an ask's rail leaves the questions out, so each kind walks its own and a step never
  // crosses into the other kind's dialog with no way back.
  laneSpot(st, r) {
    if (!r) return neighbors([], null);
    if (r.kind === "ask") { const m = this.railModel(st, r); return { at: m.at, of: m.of, prev: m.prev, next: m.next }; }
    const archive = r.archived ? (this.arch?.list ?? []).filter((x) => !st.item(x.id)) : null;
    const ids = laneOf(st, r.kind, r.x, { threshold: thresholdOf(this.cfg), archive }).ids;
    if (r.kind !== "question") return neighbors(ids, r.x.id);
    const recs = new Map((archive ?? []).map((x) => [x.id, x]));
    return neighbors(ids.filter((id) => !isAgentAsk(st.item(id) ?? recs.get(id))), r.x.id);
  }

  // An ask's rail (detailing.js railOf): the asks of the lane it is drawn in, in the panel's order (listing.js
  // laneOf), in ASKED OF YOU the one flat list, every turn's (Detail.md 19); an archived record's from the Closed fold's archived rows as read
  // (the store's ids left out, as the panel lists them). Its `get` finds a record by id (the store, then the
  // archive as read). null for anything but an ask.
  railModel(st, r) {
    if (r?.kind !== "ask") return null;
    const archive = r.archived ? (this.arch?.list ?? []).filter((x) => !st.item(x.id)) : null;
    const recs = new Map((archive ?? []).map((x) => [x.id, x]));
    const get = (id) => st.item(id) ?? recs.get(id) ?? (id === r.x.id ? r.x : null);
    return { ...railOf(laneOf(st, "ask", r.x, { threshold: thresholdOf(this.cfg), archive }), get, r.x.id), get };
  }

  // Next (d 1) or previous (d -1), from ⌘↓ / ⌘↑, the footer's chevrons (an ask) or the header (the rest): the
  // neighbouring record of its lane (an ask's: its rail), shown in place (moveTo). At either end nothing happens (no
  // wrap); nor while a paste or a closing act is pending (the dialog closes when it is decided). true when it moved.
  step(d, cx) {
    const st = this.viewStore(), r = this.resolve(st);
    if (!r || this.closing || this.pastePending()) return false;
    const nb = this.laneSpot(st, r), id = d > 0 ? nb.next : nb.prev;
    if (!id) return false;
    return this.moveTo(st, r, id, cx);
  }

  // A click on an entry of the rail (2026-12-08): that ask, in place; nothing for the one shown, nor while a paste or a
  // closing act is pending. true when it moved.
  railTo(id, cx) {
    const st = this.viewStore(), r = this.resolve(st);
    if (!r || r.kind !== "ask" || !id || id === r.x.id || this.closing || this.pastePending()) return false;
    if (!this.railModel(st, r).entries.some((e) => e.id === id)) return false;
    return this.moveTo(st, r, id, cx);
  }

  // The record `id` shown in place of r (retarget), the keyboard on the dialog itself so the next ⌘↓ steps again (Tab
  // enters the answer box). What was typed here goes first: the ask's draft (Reader sendDraft), a pin's note typed and
  // not saved (retarget, saveNote).
  moveTo(st, r, id, cx) {
    if (r.kind === "ask" && !r.archived) this.sendDraft(r.x.id, cx);
    // In CLOSED's archived rows the next one is an archived record too (its own file).
    const rec = r.archived && !st.item(id) ? this.archRecord(id) : null;
    const kind = id.startsWith("pn_") ? "pin" : id.startsWith("br_") ? "branch" : kindOf(id, st.item(id) ?? rec) ?? r.kind;
    this.flash = "";
    this.retarget(kind, id, this.target.session, cx, rec?.archiveFile ?? null);
    return true;
  }

  // ── acts ─────────────────────────────────────────────────────────────
  // A posting act that closes the dialog (2.5): posted through Reader `post` (kept in `unwritten`, so an
  // Esc during the write cannot lose it: release() writes it again), and the dialog closes once that
  // write resolved (a close cancels the copy's tasks, so it cannot come first). A failed write keeps the
  // dialog open with the error. The demo applies it to its own store and closes at once.
  postAndClose(type, payload, local, cx) {
    if (this.demo) {
      const st = this.demoStore;
      if (type === "act") st.act(payload.item, payload.action, payload.arg);
      else if (typeof st[`on_${type}`] === "function") st[`on_${type}`]({ pin: payload.pin, note: payload.note }, Date.now(), {});
      this.bump();
      if (this.flash) this.flash = `(demo) ${this.flash} Nothing is saved.`;
      this.closedBy = "act";
      this.close();
      cx.notify();
      return;
    }
    this.closing = true;
    this.post(type, payload, local, cx, (ok) => {
      if (!ok) { this.closing = false; return; }   // post put the error in the status line
      if (this.released) return;
      this.closedBy = "act";
      this.close();
    });
  }

  // Done, Not needed, Defer: the item's act, then the dialog closes (the list keeps its place).
  actClose(it, action, arg, cx) {
    const when = arg === "next_session" ? "to the next session" : typeof arg === "number" ? `until ${new Date(arg).toLocaleString()}` : "";
    this.flash = { resolve: `${H(it)} done.`, dismiss: `${H(it)}: not needed.`, defer: `${H(it)} deferred ${when}.`.replace(" .", ".") }[action] ?? "";
    this.postAndClose("act", { session_id: it.anchor?.sessionId, item: it.id, action, arg: arg ?? null }, { item: it.id, action, arg }, cx);
  }

  // A whole draft, typed, picked or given by a command, or an image's line added or taken out (attachWritten, pathsIn,
  // removeAttach). A candidate takes none (the store refuses its draft): said. The field shows the draft less the
  // head the field follows, kept when the draft still begins with it (splitDraft; Detail.md 13). The caret stays where
  // it was in the field's text (withCaret; Detail.md 15); o.line: an attachment line this write put in, which the caret
  // never lands inside (it stands after the line's line break).
  setDraft(it, text, cx, o = {}) {
    if (isUnconfirmed(it)) { this.flash = unconfirmedNoAnswerWords(it); cx.notify(); return; }
    this.typeDraft(it.id, text, cx);
    if (this.answerFor === it.id && this.answer) {
      const sp = this.splitDraft(it, text);
      this.fieldHead = sp.head;
      withCaret(this.answer, o.line ? lineSpan(sp.rest, o.line) : null).set_value(sp.rest);
      this.syncRows(it);
    }
    cx.notify();
  }

  // A choice's card clicked (2026-12-08, chartr P-0007; body-choice.js, Detail.md 13): it becomes the head of the
  // answer's draft, what the field holds kept after it; a click on the card already picked takes it back (the field's
  // text alone is the draft then). A candidate, a closed ask and an archived record take no pick (their cards take no
  // click; this says why should one come).
  pickChoice(it, label, cx) {
    if (!it) return false;
    if (isUnconfirmed(it)) { this.flash = unconfirmedNoAnswerWords(it); cx.notify(); return false; }
    if (it.archiveFile) { this.flash = ARCHIVED_READONLY; cx.notify(); return false; }
    if (!answerable(it)) { this.flash = `${H(it)} is closed: Reopen it to answer it.`; cx.notify(); return false; }
    return this.setHead(it, this.answerHead(it) === label ? "" : label, cx);
  }

  // A card whose label or consequence holds code (2026-12-10, body-choice.js, Detail.md 20.5): a click on its code is a
  // link click (copyCode, through openLink) and may also reach the card, in an order Herdr does not say. cardLinked notes
  // when a link of the card was clicked; pickCardSoon picks CARD_CLICK_MS after the card's click, through this dialog's
  // timer, unless a link of that card was clicked within CARD_CLICK_MS before or after it, the dialog has closed, or it
  // no longer shows that ask (then the record shown now is the one picked from, as a click would).
  cardLinked(key) {
    this.cardLinks.set(key, Date.now());
  }
  pickCardSoon(it, label, key, cx) {
    const at = Date.now(), id = it?.id;
    cx.timer.after(CARD_CLICK_MS, (cx) => {
      const l = this.cardLinks.get(key);
      if (this.released || (l !== undefined && Math.abs(l - at) <= CARD_CLICK_MS)) return;
      const r = this.resolve(this.viewStore());
      if (!r || r.x?.id !== id) return;
      this.pickChoice(r.x, label, cx);
    });
  }

  // A command's pick (detail:pick:<n>, the panel's pick:<h>:<n>): a choice's card picked, not toggled, so a second
  // command leaves it picked; any other body's option is the whole draft, as before the cards (a checklist's chips).
  pickOption(it, label, cx) {
    if (bodyOf(it) !== "choice") { this.setDraft(it, label, cx); return; }
    if (isUnconfirmed(it)) { this.flash = unconfirmedNoAnswerWords(it); cx.notify(); return; }
    this.setHead(it, label, cx);
  }

  // The draft with a new head and the field's text kept (draftJoin): the field's own text when the field is this ask's,
  // else the rest of its draft. A draft that would pass LIMITS.answer is not written and the status line says so, so a
  // pick never cuts what was typed (a checklist's row: its own words, checkNoRoom). true when it was written.
  setHead(it, head, cx) {
    const mine = this.answerFor === it.id && this.answer;
    const rest = mine ? this.answer.value() : draftParts(it, it.draft ?? "").rest, text = draftJoin(it, head, rest);
    if (text.length > LIMITS.answer) { this.flash = bodyOf(it) === "checklist" ? checkNoRoom(thousands(LIMITS.answer)) : pickNoRoom(head, thousands(LIMITS.answer)); cx.notify(); return false; }
    if (mine) this.fieldHead = head;
    this.typeDraft(it.id, text, cx);
    cx.notify();
    return true;
  }

  // Reopen, the one action on an archived record (retention, 2026-11-19): one `restore` spool event,
  // {session_id, item, file, reopen: true}, through Reader post (kept in `unwritten` until written, so
  // release() writes it again if the dialog closes first). The writer reads the record from that archive file,
  // puts it back under its own id and handle, and reopens it. Until store.json holds the id again the dialog
  // says "reopening…"; then the live item shows as usual (render). When the writer took the event and the id
  // did not come back (it could not read the file), or nothing came back within RESTORE_WAIT_MS, it says the
  // archive file could not be read. The dialog stays open either way. The demo restores it in its own store.
  reopenArchived(it, cx) {
    const file = it?.archiveFile ?? null, sid = it?.anchor?.sessionId ?? this.target?.session ?? null;
    if (!file || !sid || (this.reopening?.id === it.id && !this.reopening.slow)) return;
    if (this.demo) {
      const rec = { ...it };
      delete rec.archiveFile;
      this.demoStore.restoreItem(rec);
      this.demoStore.act(it.id, "reopen", null);
      this.bump();
      this.flash = `(demo) ${reopenedWords(H(it))} Nothing is saved.`;
      cx.notify();
      return;
    }
    const job = { id: it.id, file, at: Date.now(), evId: null };
    this.reopening = job;
    this.flash = reopeningWords(H(it), file);
    job.evId = this.post("restore", { session_id: sid, item: it.id, file, reopen: true }, null, cx, (ok) => { if (!ok && this.reopening === job) this.reopening = null; });
    // The usual wait passed and the writer has not taken the event (it is slow, or not running): the job is
    // kept, marked slow, so a late apply still says "reopened"; only the writer's taking the event without
    // bringing the id back says the file could not be read (settleReopen). Reopen can be pressed again.
    cx.timer.after(RESTORE_WAIT_MS, (cx) => {
      if (this.reopening !== job || this.released || this.viewStore().item(it.id)) return;
      job.slow = true;
      this.flash = reopenSlowWords(H(it));
      cx.notify();
    });
    cx.notify();
  }

  // Where a Reopen stands, at each render: the id is back in store.json (the live item shows from here on),
  // however late; or the writer took the event and it is not back (the record could not be read from its
  // file, or the store refused it: the writer's note says why).
  settleReopen(st) {
    const rj = this.reopening;
    if (!rj) return;
    const back = st.item(rj.id);
    if (back) { this.reopening = null; this.flash = reopenedWords(H(back), back.handleWas ? handleWords(back.handleWas) : null); }
    else if (rj.evId && (st.d.ingested ?? []).includes(rj.evId)) { this.reopening = null; this.flash = restoreFailedWords(H(this.archRecord(rj.id)), rj.file); }
  }

  // ── staging (3.1) ────────────────────────────────────────────────────
  // Reader `stage` reports the decided paste here: pasted, or on the clipboard with the pane focused,
  // closes the dialog and leaves the keyboard in that pane; otherwise it stays open and says why.
  afterStage(r, text, terminal, cx) {
    if (!closesAfterStage(r)) { cx.notify(); return; }
    this.flash = text;
    this.closedBy = "stage";
    this.closedTerminal = terminal ?? null;
    this.close();
  }

  // A question with pins, asked in its trunk: the pins message (confluence.js pinsMessage) staged like the
  // answer sheet. Nothing is posted: the hook's pins_asked is the record.
  askPinsHere(it, s, cx) {
    const st = this.viewStore(), pins = st.pinsOf(it);
    const over = pinsOverCap(pinsChars(pins));
    if (over) { this.flash = `${H(it)} not staged: ${over}.`; cx.notify(); return; }
    const msg = pinsMessage({ sessionId: s.sessionId, item: it, pins });
    if (this.demo) { cx.write_to_clipboard(promptText(msg)); this.flash = `(demo) ${H(it)} with ${pinsWords(pins.length)} copied; ${this.demoHow(pinsLeadIn(it))}.`; cx.notify(); return; }
    this.stage(msg, s.terminal, cx, { what: `${H(it)} with ${pinsWords(pins.length)}`, where: P(s.terminal, "the pane"),
      lead: pinsLeadIn(it), word: this.trunkWord(s), tail: `${H(it)} shows sent once that prompt is sent, answered when the reply ends.` });
  }

  // Paste into trunk (Send to trunk with ui.pasteIntoPrompt off): the `conclude` event first (Reader post,
  // in `unwritten` before the staging can close the dialog: paste off, no agent, or an agent at its own
  // prompt close it at once, and release() writes it again), then the confluence staged for the trunk's
  // prompt. Nothing while another paste still waits. Never sent: the person adds a word and presses Enter.
  sendToTrunk(st, br, cx) {
    const k = this.conclude?.branchId === br.id ? this.conclude : null;
    const text = String(k ? k.input.value() : br.conclusion?.text ?? "").trim();
    const it = st.item(br.requestId), ts = st.d.sessions[br.parentSessionId];
    if (!text) { this.flash = "Write the conclusion first: an empty confluence is not staged."; cx.notify(); return; }
    if (!it || !ts) { this.flash = "The question or its trunk session is no longer in the ledger."; cx.notify(); return; }
    const msg = confluenceMessage({ branch: br, item: it, text, pins: st.branchPins(br) });
    if (this.demo) { this.conclude = null; cx.write_to_clipboard(promptText(msg)); this.flash = `(demo) Confluence for ${H(it)} copied; nothing is saved.`; cx.notify(); return; }
    const w = { what: `Confluence for ${H(it)}`, where: trunkWords(ts.terminal), lead: leadIn(it), word: this.trunkWord(ts), tail: `${H(it)} resolves when that prompt is sent.` };
    if (this.pastePending()) { this.flash = `Still pasting into ${this.staged?.where ?? w.where}…`; cx.notify(); return; }
    this.post("conclude", { session_id: ts.sessionId, branch_id: br.id, item: it.id, text, message: msg, source: k?.source ?? "edited", source_turn: k?.turn ?? null },
      { action: "conclude", sid: ts.sessionId, branchId: br.id, text, message: msg, source: k?.source ?? "edited" }, cx);
    this.conclude = null;
    this.saveKept(br.id, "");
    this.stage(msg, ts.terminal, cx, w);
  }

  // The staged confluence again (a paste that was cleared, or a trunk that was busy): staged the same way.
  copyConfluence(st, br, cx) {
    const ts = st.d.sessions[br.parentSessionId], msg = br.conclusion?.message, it = st.item(br.requestId);
    if (!msg) { this.flash = "No staged confluence for this branch."; cx.notify(); return; }
    if (this.demo) { cx.write_to_clipboard(promptText(msg)); this.flash = `(demo) Confluence copied again; ${this.demoHow(leadIn(it))}.`; cx.notify(); return; }
    this.stage(msg, ts?.terminal, cx, { what: `Confluence for ${it ? H(it) : "the question"} (again)`, where: trunkWords(ts?.terminal), lead: leadIn(it), word: this.trunkWord(ts) });
  }

  // ── copies: the clipboard only, nothing focused, nothing pasted ──────
  // Copy for prompt on a question with pins: the whole pins message, as Ask here would paste it.
  copyPinsMessage(it, s, cx) {
    const pins = this.viewStore().pinsOf(it);
    const over = pinsOverCap(pinsChars(pins));
    if (over) { this.flash = `${H(it)} not copied: ${over}.`; cx.notify(); return; }
    cx.write_to_clipboard(promptText(pinsMessage({ sessionId: s.sessionId, item: it, pins })));
    this.flash = `${this.demo ? "(demo) " : ""}${H(it)} with ${pinsWords(pins.length)} copied, quoted with where each came from; nothing was pasted: in its pane, type “${pinsLeadIn(it)}”, then ⌘V, Enter.`;
    cx.notify();
  }

  // A pin, quoted, with where it came from (confluence.js pinQuote).
  copyPin(p, s, cx) {
    cx.write_to_clipboard(pinQuote(p, { sessionId: s?.sessionId }));
    this.flash = `${this.demo ? "(demo) " : ""}${pinNameWords(p, s?.sessionId)} copied, quoted with where it came from; nothing was pasted.`;
    cx.notify();
  }

  // A text as stored (the ask's text, a quote, a passage, the message).
  copyText(text, what, cx) {
    const s = String(text ?? "");
    cx.write_to_clipboard(s);
    this.flash = copiedWords(what, s.length);
    cx.notify();
  }

  // Code an agent wrote (2026-12-10, Detail.md 20): a code span's link or a fenced block's copy button, both through
  // openLink. What goes to the clipboard is links.js codeToCopy (no final line break; one "$ " dropped from a single
  // line); the status line says it (words.js codeCopiedWords), "(demo) " first in the demo, as a pin's copy does.
  copyCode(code, cx) {
    const s = codeToCopy(code);
    if (!s) return;
    cx.write_to_clipboard(s);
    this.flash = `${this.demo ? "(demo) " : ""}${codeCopiedWords(s)}`;
    cx.notify();
  }

  // ── clipboard plus focus ─────────────────────────────────────────────
  // Copy for prompt and Stage /btw on a question without pins: clipboard plus the pane focused (nav.js
  // stageText); the dialog closes and the pane keeps the keyboard.
  stageQuestion(it, s, btw, cx) {
    const text = btw ? btwText(it.text, it.anchor?.quote) : `[${it.handle}] ${it.text}`;
    if (this.demo) cx.write_to_clipboard(text); else stageText(text, s.terminal, cx);
    if (btw) this.act(it.id, "btw", null, cx);
    this.flash = `${this.demo ? "(demo) " : ""}Copied ${btw ? "/btw" : "question"} for ${P(s.terminal, "the session")}: ⌘V, Enter.`;
    if (!this.demo && s.terminal && isLive(s.terminal)) this.closeTo(s.terminal);
    cx.notify();
  }

  // Go to anchor: a search slice of the quote on the clipboard and the pane focused (nav.js goToAnchor;
  // no keys are sent). The dialog closes when the pane was focused.
  goTo(it, s, cx) {
    this.whole = true;
    if (isAgentAsk(it)) this.replyOpen = true;   // an ask's passage is shown under its quote line (Detail.md 10.3)
    const t = s?.terminal ?? it.terminal ?? null;
    this.flash = this.demo ? "(demo) Would focus the agent's pane and copy a search slice of the quote; the passage is shown here." : goToAnchor(it, s, cx);
    if (!this.demo && t && isLive(t)) this.closeTo(t);
    cx.notify();
  }

  goToPin(p, ps, cx) {
    this.whole = true;
    const t = ps?.terminal ?? p.anchor?.terminal ?? null;
    this.flash = this.demo ? "(demo) Would focus the agent's pane and copy a slice of the passage; the message is shown here."
      : goToAnchor({ anchor: { quote: p.text }, terminal: p.anchor?.terminal }, ps, cx);
    if (!this.demo && t && isLive(t)) this.closeTo(t);
    cx.notify();
  }

  // Ask about this: the capture box over the dialog's place, then the dialog closes (focus: the box's).
  askAbout(it, s, cx) {
    if (this.demo) { this.flash = `(demo) Would open the capture box with “re [${it.handle}] ”.`; cx.notify(); return; }
    openOverlay({ mod: "ledgr", kind: "dialog", width: 600, height: 320,
      props: { view: "capture", parent: it.id, session: s.sessionId, terminal: s.terminal, prefill: `re [${it.handle}] ` } });
    this.closedBy = "box";
    this.close();
  }

  // ── branches (Phase 2) ───────────────────────────────────────────────
  openConfirm(it, s, cx) {
    this.confirm = { itemId: it.id, placement: "split", isolate: false };
    if (!this.demo && s?.cwd && !this.gitOk.has(s.cwd)) {
      this.gitOk.set(s.cwd, undefined);
      cx.spawn(async (cx) => {
        this.gitOk.set(s.cwd, Boolean(await this.gitRootOf(s.cwd)));
        cx.notify();
      });
    }
    cx.notify();
  }

  confirmManifest(st, it, s) {
    return manifest(st, it, { maxDepth: maxDepthOf(this.cfg), isolate: Boolean(this.confirm?.isolate), parentLive: this.demo ? true : this.parentLive(s) });
  }

  // Launch: one `branch` spool event; the writer re-checks the depth cap and starts the process. The
  // dialog stays: the question's BRANCHES shows it launching.
  launch(it, s, cx) {
    const st = this.viewStore();
    const m = this.confirmManifest(st, it, s);
    if (m.refused) { this.flash = `Branch refused: ${m.refused}.`; cx.notify(); return; }
    const c = this.confirm ?? { placement: "split", isolate: false };
    this.confirm = null;
    if (this.demo) { this.flash = "(demo) Would start claude --resume … --fork-session as a sub-agent of the trunk."; cx.notify(); return; }
    const branchId = `br_${randomUUID()}`, name = branchName(it.handle, branchId);
    this.post("branch", { session_id: s.sessionId, item: it.id, branch_id: branchId, placement: c.placement, isolate: c.isolate === true },
      { action: "branch", sid: s.sessionId, item: it.id, branchId, name, manifest: m, placement: c.placement }, cx);
    this.flash = `The ${branchWords(it)} (${name}) is asked for: the writer starts it ${c.isolate ? "in a new worktree and space" : c.placement === "split" ? "beside the trunk" : "as a sub-agent of the trunk (peek it from the agents list)"}.`;
    cx.notify();
  }

  // Focus: the branch's pane if it has one (the dialog closes, the pane keeps the keyboard), else a peek.
  focusBranch(br, cx) {
    const t = br?.terminal;
    if (!t || this.demo) { this.flash = this.demo ? "(demo) Would focus the branch's pane." : "The branch has no terminal yet."; cx.notify(); return; }
    if (panes().some((p) => p.terminal === t)) { run("pane.focus", { terminal: t }); this.closeTo(t); }
    else { run("terminal.peek", { terminal: t }); this.closedBy = null; this.close(); }
  }

  // ── confluence (Phase 3) ─────────────────────────────────────────────
  // The trunk's status plus how the message gets there (panel.js before the dialog): a lead-in typed
  // before ⌘V (paste off), or a word added to the pasted message before Enter (paste on).
  trunkLine(ts, it, staged = false) {
    const w = this.trunkWord(ts), t = trunkWords(ts?.terminal).replace(/^t/, "T"), L = stageLabels(this.pasteOn());
    const how = !this.pasteOn() ? `type a one-line lead-in such as “${leadIn(it)}”, then ⌘V, Enter`
      : staged ? `the message waits in its prompt (if not, ${L.again}); add a word of your own such as “${leadIn(it)}”, then Enter`
      : `${L.send} puts the message in its prompt without sending it; add a word of your own such as “${leadIn(it)}”, then Enter`;
    if (w === "gone") return !this.pasteOn() ? `${t} is not live: the message stays on the clipboard; when it is back, ${how}.`
      : `${t} is not live: when it is back, ${staged ? L.again : L.send}, add a word of your own and press Enter.`;
    if (w === "working") return !this.pasteOn() ? `${t} is working: wait until it is idle (a paste now joins the running turn), then ${how}.`
      : `${t} is working: a prompt sent now joins the running turn; wait until it is idle. ${how[0].toUpperCase()}${how.slice(1)}.`;
    if (w === "blocked") return `${t} is waiting on its own prompt: answer that first${this.pasteOn() ? " (nothing is pasted while it waits)" : ""}, then ${how}.`;
    return `${t} is ${w}: ${how}.`;
  }

  // The prefill: the newest ledgr-conclusion block in the branch's last 10 turns, else its last message,
  // else nothing; a question with pins and no block, one entry per pin (pinsConcludeSkeleton).
  async branchText(st, br) {
    const c = br.sessionId ? st.d.sessions[br.sessionId] : null;
    const it = st.item(br.requestId), pins = st.branchPins(br);
    const withPins = (last) => ({ source: "pins", turn: last?.turn ?? null,
      text: `${pinsConcludeSkeleton(pins, { sessionId: it?.anchor?.sessionId ?? br.parentSessionId })}${last ? `\n\nFrom the branch's last reply:\n${last.text.trim().slice(0, 4000)}` : ""}` });
    if (!c || !c.turn) return pins.length ? withPins(null) : { source: "empty", turn: null, text: "" };
    let last = null;
    for (let n = c.turn; n >= Math.max(1, c.turn - 10); n--) {
      const ti = st.turnInfo(c.sessionId, n);
      let txt;
      if (this.demo) txt = FIXTURE_TURNS[`${c.sessionId}:${n}`] ?? null;
      else {
        const p = ti?.textPath ? (ti.textPath.startsWith("/") ? ti.textPath : `${dataDir()}/${ti.textPath}`) : turnPath(c.sessionId, n);
        txt = await readTextFile(p).catch(() => null);
      }
      if (!txt) continue;
      last ??= { turn: n, text: txt };
      const block = extractConclusion(txt);
      if (block) return { source: "block", turn: n, text: block };
    }
    if (pins.length) return withPins(last);
    return last ? { source: "last", turn: last.turn, text: last.text.trim().slice(0, 4000) } : { source: "empty", turn: null, text: "" };
  }

  // Conclude… / Edit conclusion…: the editor, prefilled with the text kept here when it is newer than
  // the posted conclusion (an earlier edit the dialog closed on), else the posted one, else the branch's
  // block or last message once read.
  openConclude(st, br, cx) {
    if (!this.canConclude(st, br)) { this.flash = "This branch cannot conclude: its question is closed or the branch never started."; cx.notify(); return; }
    const kept = this.demo ? null : keptConclude(this.readKept(), br.id, Date.now(), br.conclusion?.at ?? null);
    const prior = kept ?? String(br.conclusion?.text ?? "");
    const k = this.concludeEditor(br, prior, prior ? "edited" : "loading", br.conclusion?.sourceTurn ?? null);
    this.closeAsk = null;
    cx.spawn(async (cx) => {
      const r = await this.branchText(st, br);
      if (this.conclude !== k) return;
      k.found = r;
      if (!prior) { k.source = r.source; k.turn = r.turn; k.prefill = r.text; k.text = r.text; k.input.set_value(r.text); k.edited = false; }
      cx.notify();
    });
    cx.timer.after(30, () => { try { k.input.focus(); } catch { /* a click still reaches it */ } });
    cx.notify();
  }

  // The editor's state (a TextareaState: made in a handler or a task, never in render). Each change is
  // kept in localStorage until it is staged (2.7).
  concludeEditor(br, text, source, turn) {
    const inp = TextareaState.new({ placeholder: "What the trunk should hear: the answer, and any facts or decisions it should update.", value: text, rows: 6 });
    try { inp.set_auto_grow(4, 14); } catch { /* fixed rows */ }
    const k = { branchId: br.id, input: inp, text, source, turn, prefill: text, edited: false };
    inp.on("change", (_e, cx) => {
      if (this.conclude !== k) return;
      k.text = inp.value();
      k.edited = k.text !== k.prefill;
      this.saveKept(br.id, k.edited || k.source === "edited" ? k.text : "");
      cx.notify();
    });
    this.track(inp);
    this.conclude = k;
    return k;
  }

  readKept() {
    try { const v = JSON.parse(localStorage.getItem(KEEP_KEY) || "{}"); return v && typeof v === "object" ? v : {}; } catch { return {}; }
  }

  saveKept(branchId, text) {
    if (this.demo) return;
    try { localStorage.setItem(KEEP_KEY, JSON.stringify(keepConclude(this.readKept(), branchId, text, Date.now()))); } catch { /* memory only */ }
  }

  // The Conclude editor's Cancel: the kept text goes too.
  forgetConclude(branchId) { this.saveKept(branchId, ""); }

  // The branch has no conclusion block: a short request for one on the clipboard, its pane focused.
  askForConclusion(st, br, cx) {
    const it = st.item(br.requestId);
    cx.write_to_clipboard(conclusionRequest(it));
    this.flash = `${this.demo ? "(demo) " : ""}Request copied for the ${branchWords(it)} (${br.name}): ⌘V, Enter in its pane${busy(br.terminal) ? " once it is idle" : ""}; Conclude again when it answers.`;
    if (!this.demo) this.focusBranch(br, cx);
    cx.notify();
  }

  closeBranch(br, cx) {
    this.closeAsk = null;
    if (this.demo) { this.flash = "(demo) Would end the branch terminal (hc kill, hc rm) and keep its record."; cx.notify(); return; }
    this.post("close_branch", { session_id: br.parentSessionId, branch_id: br.id }, { action: "close_branch", branchId: br.id }, cx);
    this.flash = `Closing the ${branchWords(this.viewStore().item(br.requestId))} (${br.name}): the writer ends ${P(br.terminal, "its terminal")}; the record and its conclusion stay.`;
    cx.notify();
  }

  // The branch session's newest finished turn (the last 10 looked at), read once per stop (guarded: a read
  // starts only when that turn's stop time changes). None finished yet (its first turn running, or none
  // begun): {waiting: true}, and the message column says so instead of "Loading the message…".
  pumpBranch(st, br, cx) {
    if (!br?.sessionId) return;
    const c = st.d.sessions[br.sessionId];
    const cur = this.brMsg.get(br.id);
    let n = 0, ti = null;
    if (c?.turn && this.demo) { n = c.turn; ti = st.turnInfo(c.sessionId, n); }
    else if (c?.turn) {
      for (let j = c.turn; j >= Math.max(1, c.turn - 10); j--) { const x = st.turnInfo(c.sessionId, j); if (x?.stopAt) { n = j; ti = x; break; } }
    }
    if (!n) {
      const w = `${br.sessionId}:wait:${c?.turn ?? 0}`;
      if (cur?.k !== w) this.brMsg.set(br.id, { k: w, turn: null, text: null, waiting: true });
      return;
    }
    const k = `${c.sessionId}:${n}:${ti?.stopAt ?? 0}`;
    if (cur?.k === k || cur?.loading === k) return;
    if (this.demo) { this.brMsg.set(br.id, { k, turn: n, text: FIXTURE_TURNS[`${c.sessionId}:${n}`] ?? ti?.textHead ?? null }); return; }
    this.brMsg.set(br.id, { ...(cur?.waiting ? {} : cur ?? {}), loading: k });
    cx.timer.after(0, (cx) => cx.spawn(async (cx) => {
      const p = ti.textPath ? (ti.textPath.startsWith("/") ? ti.textPath : `${dataDir()}/${ti.textPath}`) : turnPath(c.sessionId, n);
      const text = await readTextFile(p).catch(() => null);
      this.brMsg.set(br.id, { k, turn: n, text: text ?? ti.textHead ?? null });
      cx.notify();
    }));
  }

  // ── pins ─────────────────────────────────────────────────────────────
  // This pin, or the panel's whole selection when it was in it (props.sel), in pin creation order.
  pinsFor(st, p) {
    const sel = this.p.sel ?? [];
    if (!sel.includes(p.id)) return [p];
    return sel.map((id) => st.pin(id)).filter(Boolean).sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0));
  }

  // Ask here… and Branch… on a pin: the capture box in pins mode for the panel's session (the question
  // parks there), then the dialog closes.
  openPinsBox(st, s, pins, then, cx) {
    const list = [...pins].sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0)).slice(0, LIMITS.pinsPerQuestion);
    if (!list.length) { this.flash = "No pins to ask about."; cx.notify(); return; }
    if (!s) { this.flash = "No session to park the question in: open a session in the panel first."; cx.notify(); return; }
    if (then === "branch" && !this.branchable(s)) { this.flash = "Branching needs a Claude Code session with the ledgr hooks."; cx.notify(); return; }
    if (this.demo) { this.flash = `(demo) Would open the capture box to ask about ${list.map((p) => pinNameWords(p, s.sessionId)).join(", ")}${then === "branch" ? ", then the Branch confirmation" : ""}.`; cx.notify(); return; }
    openOverlay({ mod: "ledgr", kind: "dialog", width: 600, height: 340,
      props: { view: "capture", session: s.sessionId, terminal: s.terminal, pins: list.map((p) => ({ id: p.id, label: pinLabel(p, s.sessionId) })), then: then ?? null } });
    this.closedBy = "box";
    this.close();
  }

  // A note typed for pin p and not saved yet (the editor open on it, its text not the pin's note), saved now
  // as Enter would: a move to another record (step) keeps it. true when one was posted.
  saveNote(p, cx) {
    const k = this.note;
    if (!k || k.pinId !== p.id) return false;
    const text = k.input.value();
    this.note = null;
    if (squash(text) === squash(p.note)) return false;
    this.pinAct("pin_note", p, { note: text }, cx);
    return true;
  }

  // The note editor: its InputState is made here (a click), never in render. Enter saves; Esc discards.
  editPinNote(p, cx) {
    const input = InputState.new({ placeholder: "A one-line note: Enter saves, Esc cancels", value: p.note ?? "" });
    const k = { pinId: p.id, input };
    input.on("submit", (_e, cx) => { if (this.note !== k) return; this.note = null; this.pinAct("pin_note", p, { note: input.value() }, cx); cx.notify(); });
    this.track(input);
    this.note = k;
    cx.timer.after(30, () => { try { input.focus(); } catch { /* a click still reaches it */ } });
    cx.notify();
  }

  // Archive: out of the lane; the dialog closes.
  archivePin(p, cx) {
    this.flash = `${handleWords(p.handle)} archived: “archived” in the PINS lane brings it back.`;
    this.postAndClose("pin_archive", { session_id: p.sessionId, pin: p.id }, { action: "pin_archive", pin: p.id }, cx);
  }

  // Delete (archived pins only): the first click arms it for ARM_MS, the second posts pin_delete and closes.
  deletePin(p, cx) {
    const now = Date.now();
    if (this.pinDel?.pinId === p.id && now - this.pinDel.at < ARM_MS) {
      this.pinDel = null;
      this.flash = `${handleWords(p.handle)} deleted.`;
      this.postAndClose("pin_delete", { session_id: p.sessionId, pin: p.id }, { action: "pin_delete", pin: p.id }, cx);
      return;
    }
    const ask = this.pinDel = { pinId: p.id, at: now };
    cx.timer.after(ARM_MS + 50, (cx) => { if (this.pinDel === ask) { this.pinDel = null; cx.notify(); } });
    cx.notify();
  }

  // ── links (2026-11-10) ───────────────────────────────────────────────
  // The folder a path in this record is found from: an item's session's; a pin's own (source.cwd, else its
  // session's); a branch's own session's (a worktree branch has its own), else its record's, else its
  // trunk's. null: none recorded.
  cwdOf(st, r) {
    if (!r) return null;
    const x = r.x, ses = (sid) => (sid ? st.d.sessions[sid] ?? null : null);
    if (r.kind === "pin") return x.source?.cwd || ses(x.sessionId)?.cwd || null;
    if (r.kind === "branch") return ses(x.sessionId)?.cwd || x.cwd || ses(x.parentSessionId)?.cwd || null;
    return ses(x.anchor?.sessionId)?.cwd || null;
  }

  // The git toplevel of cwd (opener.js gitToplevel), asked once per folder; null: not a checkout. The demo
  // asks nothing.
  async gitRootOf(cwd) {
    if (this.demo || !cwd) return null;
    if (!this.gitRoot.has(cwd)) this.gitRoot.set(cwd, gitToplevel(cwd).catch(() => null));
    const v = await this.gitRoot.get(cwd);
    this.gitRoot.set(cwd, Promise.resolve(v));
    return v;
  }

  // Where the clicked path is: the first place it exists, in links.js resolvePath's order (as given when
  // absolute or under ~; else the record's folder, then its repository's top, asked only when the folder
  // has no such path). {path, dir, tried}; path null when nothing is there. A place that could not be looked
  // at (the check refused) is opened anyway when nothing else was found (the opener then says).
  async findLink(p, cwd) {
    const h = home(), tried = [];
    let unsure = null;
    const look = async (cands) => {
      for (const c of cands) {
        if (tried.includes(c)) continue;
        tried.push(c);
        const at = await statAt(c);
        if (at.exists === true) return { path: c, dir: at.dir };
        if (at.exists === null) unsure ??= { path: c, dir: null };
      }
      return null;
    };
    let hit = await look(resolvePath(p, { cwd, home: h }));
    if (!hit && cwd && isRelative(p)) {
      const root = await this.gitRootOf(cwd);
      if (root) hit = await look(resolvePath(p, { cwd, root, home: h }));
    }
    return { ...(hit ?? unsure ?? { path: null, dir: null }), tried };
  }

  // A link clicked in the message or an ask's text or quote (views.js readable): a web link opens in the
  // browser (cx.open_url: http and https only); a file path (the private form linkify wrote, a relative
  // markdown link, a file:// URL) is looked for (findLink) and opened with links.editor (opener.js
  // openPath); anything else opens nothing. The status line says what happened, or which places were
  // looked in; a path found offers Reveal in Finder and Copy path there. The dialog stays open. A copy link (a code
  // span's, or a fenced block's copy button: 2026-12-10, Detail.md 20) copies the code (copyCode) and nothing else.
  openLink(url, cx) {
    const l = parseLink(url), seq = ++this.linkSeq;
    this.linkHit = null;
    if (l.kind === "copy") { this.copyCode(l.code, cx); return; }
    if (l.kind === "web") {
      try { cx.open_url(l.url); this.flash = LINK_WORDS.web(l.url); } catch (e) { this.flash = LINK_WORDS.webFailed(l.url, String(e?.message ?? e)); }
      cx.notify();
      return;
    }
    if (l.kind !== "path") { this.flash = LINK_WORDS.refused(url); cx.notify(); return; }
    const st = this.viewStore(), r = this.resolve(st), cwd = this.cwdOf(st, r), h = home();
    const asked = shownPath(l.path, { line: l.line, col: l.col });
    if (isRelative(l.path) && !cwd) { this.flash = LINK_WORDS.noFolder(asked); cx.notify(); return; }
    const setting = editorOf(this.cfg);
    if (this.demo) {
      const how = openerArgv(setting, { path: "/x.txt" }).how ?? String(setting);
      this.flash = LINK_WORDS.demo(asked, resolvePath(l.path, { cwd, home: h }).map((c) => shownPath(c, { home: h })), how);
      cx.notify();
      return;
    }
    this.flash = LINK_WORDS.looking(asked);
    cx.notify();
    cx.spawn(async (cx) => {
      const found = await this.findLink(l.path, cwd);
      if (seq !== this.linkSeq || this.released) return;
      if (!found.path) { this.flash = LINK_WORDS.missing(asked, found.tried.map((c) => shownPath(c, { home: h }))); cx.notify(); return; }
      const shown = shownPath(found.path, { line: l.line, col: l.col, home: h });
      const res = await openPath(found.path, setting, { line: l.line, col: l.col });
      if (seq !== this.linkSeq || this.released) return;
      if (res.missing) this.flash = LINK_WORDS.missing(asked, found.tried.map((c) => shownPath(c, { home: h })));
      else {
        this.flash = res.ok ? LINK_WORDS.opened(shown, res.how) : LINK_WORDS.failed(shown, res.why);
        this.linkHit = { path: found.path, shown: shownPath(found.path, { home: h }), flash: this.flash };
      }
      cx.notify();
    });
  }

  // Reveal in Finder (the status line, after a path was found): open -R, nothing launched.
  revealLink(cx) {
    const hit = this.linkHit;
    if (!hit) return;
    cx.spawn(async (cx) => {
      const r = await revealPath(hit.path);
      this.flash = r.ok ? LINK_WORDS.revealed(hit.shown) : LINK_WORDS.failed(hit.shown, r.why);
      this.linkHit = { ...hit, flash: this.flash };
      cx.notify();
    });
  }

  // Copy path (the status line, after a path was found): the absolute path to the clipboard; nothing pasted.
  copyLinkPath(cx) {
    const hit = this.linkHit;
    if (!hit) return;
    cx.write_to_clipboard(hit.path);
    this.flash = LINK_WORDS.copied(hit.path);
    this.linkHit = { ...hit, flash: this.flash };
    cx.notify();
  }

  // ── render ───────────────────────────────────────────────────────────
  render(cx) {
    this.rcx = cx;
    // The theme with this config's text scale (config.js withScale: t.ts(n) is every text size).
    const t = withScale(theme(), textScaleOf(this.cfg));
    const root = v_flex().id("ledgr-detail").track_focus(this.keys)
      .on_key_down((e, cx) => {
        if ((e?.keystroke ?? e?.key) !== "escape") return;
        this.closedBy ??= "esc";
        this.close();
        cx.stop_propagation();
      })
      .on_size_change((size, cx) => this.noteWidth(size, cx))
      .size_full().min_h(0).bg(t.popover).text_color(t.foreground).text_size(t.ts(12.5));
    if (!this.p.ok) return root.child(this.nothing(t, `Nothing to show (${this.p.error}).`));
    const st = this.viewStore();
    st.threshold = thresholdOf(this.cfg);
    this.settleReopen(st);
    this.lookInArchive(st, cx);
    const r = this.resolve(st);
    this.archiveAgain(st, r, cx);
    if (!r) {
      // An item of a cold session not read here yet: read now (from a timer), "Reading…" meanwhile; unreadable
      // (here, or by the writer), its words and Try again.
      const cs = this.coldTarget(), c = cs ? this.coldOf(cs) : null;
      if (cs && this.loaded && this.coldDue(cs)) cx.timer.after(0, (cx) => { if (!this.released) this.wantCold(cs, cx); });
      if (c?.state === "fault" && !this.released) this.coldOthers(cs, c.file, cx);   // its other files, named in its words
      const retry = c && c.state !== "loading" ? btn(t, "dt-cold-retry", COLD_RETRY, (_e, cx) => { const s = this.viewStore().d.sessions[cs]; if (s) this.coldRetry(s, cx); cx.notify(); }) : null;
      return root.child(this.header(t, st, null)).child(this.nothing(t, this.goneWords(), retry));
    }
    if (r.kind === "branch") this.pumpBranch(st, r.x, cx);
    // A record that reached the store after the start task (a reload): its fields, its message and the
    // props' open state, made in a timer (never in render); the keyboard as on open, the first time. An
    // archived record that came back (Reopen) is prepared again as the live item.
    if (this.preparedFor !== this.prepKey(r) && !this.preparing) {
      this.preparing = true;
      cx.timer.after(0, (cx) => {
        this.preparing = false;
        const now = this.resolve(this.viewStore());
        if (this.released || !now || this.preparedFor === this.prepKey(now)) return;
        const first = !this.preparedFor;
        this.prepare(cx);
        this.applyOpen(cx);
        if (first) this.focusFirst(cx);
        cx.notify();
      });
    }
    // An ask (live, a candidate, lapsed, archived: 2026-12-08) is drawn in the ask's frame (askFrame) with its body
    // (askParts, Detail.md 10); the rest as before.
    const busy_ = this.closing || this.pastePending();
    if (r.kind === "ask") {
      // A checklist whose lines changed under its rows (rowsStale): the field and the rows made anew from the draft, in
      // a timer (never in render); the rows meanwhile take no typing (checkFields).
      if (!r.archived && this.rowsStale(r.x)) cx.timer.after(0, (cx) => {
        const now = this.resolve(this.viewStore());
        if (this.released || now?.kind !== "ask" || now.archived || !this.rowsStale(now.x)) return;
        this.makeAnswer(now.x);
        cx.notify();
      });
      const body = this.askParts(t, st, r);
      // Its reply opened under the quote line: the marked passage scrolled into view once per open view (toggleReply
      // clears the mark); closed, the body opens at its top (the frame's review fix 1), scrolled to nothing.
      const view = `${r.x.id}:reply:${this.whole}:${body.size}`;
      const passage = Boolean(this.replyOpen && body.hitAt >= 0 && body.size && this.scrolledTo !== view);
      if (passage) { this.scrolledTo = view; try { this.leftScroll.scroll_to_item(body.hitAt); } catch { /* stays where it is */ } }
      // The field that has the keyboard, when its focus or its growth asked for it (Detail.md 17): its part revealed.
      this.revealField(body.revealAt, passage);
      return root.child(this.askFrame(t, st, r, body.parts, busy_));
    }
    const two = twoColumns(this.width);
    const left = this.leftParts(t, st, r);
    const msg = this.messageParts(t, st, r);
    // The marked passage, scrolled into view once per message view.
    const hitIdx = msg.hitAt < 0 ? -1 : two ? msg.hitAt : left.length + msg.hitAt;
    const view = `${r.x.id}:${this.whole}:${two}:${msg.size}`;
    if (hitIdx >= 0 && msg.size && this.scrolledTo !== view) { this.scrolledTo = view; try { (two ? this.msgScroll : this.leftScroll).scroll_to_item(hitIdx); } catch { /* stays at the top */ } }
    const leftCol = v_flex().id("dt-left").min_h(0).h_full().overflow_y_scrollbar().track_scroll(this.leftScroll).px(16).py(LEFT_PY).gap(LEFT_GAP)
      .when(two, (el) => el.flex_none().w(leftWidth(this.width)))
      .when(!two, (el) => el.flex_1().min_w(0))
      .children(two ? left : [...left, ...msg.parts]);
    return root
      .child(this.header(t, st, r))
      .child(h_flex().id("dt-body").flex_1().min_h(0).items_stretch().when(busy_, (el) => el.opacity(0.55))
        .child(leftCol)
        .when(two, (el) => el.child(v_flex().id("dt-msg").flex_1().min_w(0).min_h(0).h_full().overflow_y_scrollbar().track_scroll(this.msgScroll)
          .border_l(1).border_color(t.border).px(16).py(12).gap(6).children(msg.parts))))
      .child(this.footer(t, st, r, busy_));
  }

  // The archive as read, read again for a record shown from it (or looked for in it, lookInArchive): when the
  // session's count moved (an item archived or reopened elsewhere), or ARCHIVE_RETRY_MS after a read that
  // failed or got no answer. From render: through a timer; the next render prepares what it finds.
  archiveAgain(st, r, cx) {
    const a = this.arch, tg = this.target;
    if (!a || a.loading || this.demo || !a.sid || this.released) return;
    if (!(r?.archived || (!r && (tg?.archived || this.archLooked === tg?.id)))) return;
    const moved = a.count !== archivedCount(st.d.sessions[a.sid]?.archived);
    if (!moved && !(a.error && Date.now() >= (a.retryAt ?? 0))) return;
    a.loading = true;
    const sid = a.sid;
    cx.timer.after(0, (cx) => cx.spawn(async (cx) => { await this.readArchive(sid, cx); if (!this.released) cx.notify(); }));
  }

  // Why no record shows: the ledger not read yet; an archived record (or one looked for in the archive after
  // it left the store) whose archive is being read, could not be read, or holds no line for it; else it is gone.
  goneWords() {
    if (!this.loaded) return "Reading the ledger…";
    const tg = this.target;
    // Its session's items wait in ledgr-data/cold/ (retention Phase 2): read here, or why they cannot be.
    const cs = this.coldTarget(), c = cs ? this.coldOf(cs) : null;
    if (c) return c.state === "fault" ? coldFaultWords({ error: c.error, held: c.held, file: c.file, others: this.coldOthers(cs, c.file, null) ?? [] }) : c.state === "error" ? coldErrorWords(c.error, c.file) : coldLoadingWords();
    if (tg?.archived || (tg && this.archLooked === tg.id)) {
      const a = this.arch;
      if (!a || a.loading || a.sid !== tg.session) return ARCHIVE_READING;
      if (a.error) return archiveFailedWords(a.error);
      return tg.archived ? archiveGoneWords(tg.archived) : DETAIL_GONE;
    }
    return DETAIL_GONE;
  }

  // A bad shape or a record that is gone: one line and Close (and `extra`, a button before it: a cold
  // session's Try again).
  nothing(t, words, extra = null) {
    return v_flex().id("dt-nothing").flex_1().min_h(0).px(20).py(18).gap(12)
      .child(div().text_size(t.ts(12.5)).text_color(t.muted).child(words))
      .child(h_flex().gap(8).items_center()
        .when(Boolean(extra), (el) => el.child(extra))
        .child(btn(t, "dt-x", "Close", (_e, cx) => { this.closedBy = "esc"; this.close(); cx.notify(); }, { primary: !extra }))
        .child(div().flex_1())
        .child(keyHints(t, [["Esc", "close"]])));
  }

  // The session's own words in the header: its agent label, name and pane; a pin of a forgotten session
  // names it from the pin's source and says "forgotten".
  sessionBits(t, s, src = null, sid = null) {
    const w = this.width < 760 ? 120 : 220;   // narrow: room for ← prev, "3 of 19", next →
    if (s) return [pill(t, agentLabel(s.agent, s.profile)), div().flex_none().max_w(w).truncate().text_size(t.ts(11.5)).text_color(t.muted).child(sessionWords(s)),
      s.terminal ? div().flex_none().text_size(t.ts(10.5)).text_color(t.dim).child(P(s.terminal)) : null];
    if (src) return [pill(t, agentLabel(src.agent, src.profile)), div().flex_none().max_w(w).truncate().text_size(t.ts(11.5)).text_color(t.muted).child(sessionWords({ ...src, sessionId: sid })),
      div().flex_none().text_size(t.ts(10.5)).text_color(t.dim).child("forgotten")];
    return [];
  }

  // ← prev, "3 of 19", next → (2026-11-11): where this record stands in its lane (laneSpot) and the way to
  // its neighbours (step). At an end its control is dimmed and takes no click; a lane of one shows none.
  navBits(t, st, r) {
    const nb = this.laneSpot(st, r);
    if (!nb.at || nb.of < 2) return [];
    const ctl = (id, label, to, d, tip) => div().id(id).flex_none().px(5).rounded(4).text_size(t.ts(11))
      .when(Boolean(to), (x) => x.text_color(t.muted).cursor_pointer().hover((y) => y.bg(t.hover).text_color(t.foreground)).tooltip(tip)
        .on_click((_e, cx) => { cx.stop_propagation(); this.step(d, cx); cx.notify(); }))
      .when(!to, (x) => x.text_color(t.dim).opacity(0.45))
      .child(label);
    return [ctl("dt-prev", "← prev", nb.prev, -1, "The previous one in the list (⌘↑)"),
      div().id("dt-pos").flex_none().text_size(t.ts(11)).text_color(t.dim).child(`${nb.at} of ${nb.of}`),
      ctl("dt-next", "next →", nb.next, 1, "The next one in the list (⌘↓); what you typed here is kept")];
  }

  header(t, st, r) {
    const el = h_flex().id("dt-head").h(t.ts(44)).flex_none().px(16).gap(8).items_center().border_b(1).border_color(t.border);
    const esc = div().id("dt-esc").flex_none().px(5).rounded(4).text_size(t.ts(11)).text_color(t.dim).cursor_pointer().hover((x) => x.bg(t.hover).text_color(t.foreground))
      .tooltip("Close (Esc)").on_click((_e, cx) => { cx.stop_propagation(); this.closedBy = "esc"; this.close(); }).child("Esc");
    const demo = this.demo ? pill(t, "demo", t.accent) : null;
    if (!r) return el.child(div().flex_1().min_w(0).font_semibold().text_size(t.ts(13)).text_color(t.muted).child(this.loaded && !this.coldTarget() ? "Gone" : "ledgr")).when(Boolean(demo), (x) => x.child(demo)).child(esc);
    const x = r.x, here = this.target.session, ctx = rowCtx(this, st, here);
    const state = stateOf(r.kind, x, ctx), model = rowModel(r.kind, x, ctx);
    let mark, name, facts, sess;
    if (r.kind === "ask" || r.kind === "question") {
      const sug = r.kind === "ask" && isSuggestion(x, st.threshold);
      mark = glyph(t, x, sug);
      name = H(x);
      facts = [x.kind, `turn ${x.anchor?.turn ?? "?"}`, originWords(x.origin)].filter(Boolean).join(" · ");
      sess = this.sessionBits(t, st.d.sessions[x.anchor?.sessionId] ?? null);
    } else if (r.kind === "pin") {
      mark = svg(ICON("pin")).size(12).flex_none().text_color(x.status === "archived" ? t.dim : t.accent);
      name = handleWords(x.handle);
      facts = pinAnchorWords(x);
      sess = this.sessionBits(t, st.d.sessions[x.sessionId] ?? null, x.source ?? {}, x.sessionId);
    } else {
      mark = svg(ICON("git-branch")).size(12).flex_none().text_color(t.accent);
      name = branchWords(st.item(x.requestId));
      facts = `depth ${x.depth ?? "?"}`;
      sess = this.sessionBits(t, st.d.sessions[x.parentSessionId] ?? null);
    }
    return el
      .child(div().w(14).flex_none().flex().items_center().child(mark))
      .child(div().flex_none().font_semibold().text_size(t.ts(13)).child(name))
      .when(Boolean(model?.pill?.text), (y) => y.child(badge(t, model.pill.text, tone(t, model.pill.tone))))
      .child(div().flex_1().min_w(0).truncate().text_size(t.ts(11)).text_color(t.dim).child(facts))
      .when(Boolean(state?.word), (y) => y.child(div().flex_none().text_size(t.ts(11)).text_color(tone(t, state.tone)).child(state.word)))
      .children(sess.filter(Boolean))
      .when(Boolean(demo), (y) => y.child(demo))
      .children(this.navBits(t, st, r))
      .child(esc);
  }

  // ── the ask's frame (2026-12-08, docs/design/Asks-UX.md 3; Detail.md 9) ──────────────────────────────
  // Every ask (live, a candidate, lapsed, archived) in one frame: the rail at the left (askRail: the bar, an entry per
  // ask of the list or of its fold, the primary button), then the ask: its header (askHead: the tile, the request as the title, at
  // most two lines, close), the body (`dt-left`: askParts, Detail.md 10, one column opening at its top), and the
  // footer (askFoot: the status line, then Done, Defer, Not needed, Ask about this and More as icons, previous and
  // next at the right). The surface carries no word of its own but the primary button's: every icon's word is its
  // tooltip and accessible name (words.js). Questions, pins and branches keep their dialog.
  // The rail can be shut (2026-12-09, Detail.md 18; railIsShut, toggleRail): shut, it is not drawn (nor its bar) and
  // the ask takes the frame's whole width, and the one primary button (primaryOf, the same model) is drawn at the
  // right end of the footer, before the chevrons; open, the rail draws it and the footer has none. Never both, never
  // neither. The toggle is the header's first icon, in both states.
  askFrame(t, st, r, parts, busy_) {
    const rail = this.railView(st, r), shut = this.railIsShut(rail), primary = this.primaryOf(st, r);
    // The rail follows the shown ask (the frame's review fix 5): its entry revealed once per target, with the smallest
    // scroll (an entry already in sight stays put), so a long rail opened far down shows where it stands. Shut, nothing
    // is asked of it; opened again, the shown entry is revealed then (toggleRail).
    const at = rail.entries.findIndex((e) => e.current);
    if (!shut && at >= 0 && this.railScrolledTo !== r.x.id) { this.railScrolledTo = r.x.id; try { this.railScroll.scroll_to_item(at); } catch { /* it stays at its top */ } }
    const body = v_flex().id("dt-left").flex_1().min_h(0).w_full().overflow_y_scrollbar().track_scroll(this.leftScroll).px(24).py(LEFT_PY).gap(LEFT_GAP)
      .when(busy_, (el) => el.opacity(0.55))
      .children(parts);
    // dt-ask takes the frame's height by h_full as well as items_stretch (fix 6), as the dialog's columns before it did.
    return h_flex().id("dt-frame").flex_1().min_h(0).w_full().items_stretch()
      .when(!shut, (el) => el.child(askRail(this, t, rail, primary)))
      .child(v_flex().id("dt-ask").flex_1().min_w(0).min_h(0).h_full()
        .child(this.askHead(t, st, r, rail, shut))
        .child(body)
        .child(this.askFoot(t, st, r, busy_, rail, shut ? primary : null)));
  }

  // Whether the rail is shut (2026-12-09, Detail.md 18): the person's click in this dialog (railShut), else the default
  // for a rail of rail.of asks (detailing.js railStartsShut: one, shut; more, as the person last left a rail of more).
  railIsShut(rail) { return this.railShut ?? railStartsShut(rail?.of, this.railKept); }

  // The rail's toggle (the first icon of the ask's header): shuts the rail or opens it, for this dialog until it closes,
  // whatever it shows next. A click on a rail of more than one ask is also kept (localStorage RAIL_KEY, as the Conclude
  // text is kept) as the next dialog's default for a rail of more; a rail of one always starts shut, so a click there is
  // this dialog's alone. Opened, the shown entry is revealed again. true when it changed.
  toggleRail(cx) {
    const st = this.viewStore(), r = this.resolve(st);
    if (r?.kind !== "ask") return false;
    const rail = this.railModel(st, r), shut = !this.railIsShut(rail);
    this.railShut = shut;
    if (rail.of > 1) { this.railKept = shut ? "shut" : "open"; try { localStorage.setItem(RAIL_KEY, this.railKept); } catch { /* this dialog only */ } }
    if (!shut) this.railScrolledTo = null;
    cx.notify();
    return true;
  }

  // The choice kept from the last click on a rail of more ("shut", "open"), or null.
  readRailKept() {
    try { return railPref(localStorage.getItem(RAIL_KEY)); } catch { return null; }
  }

  // The rail as drawn (railModel, then each entry's words): its first line, and its tooltip and name, the ask whole
  // with its handle, its turn (2026-12-10, Detail.md 19: the rail lists every turn's asks), level and state (words.js
  // railEntryWords); the rail's name and the bar's words by what the rail holds, the list's asks or a fold's
  // (railNameWords, railBarWords: the frame's review fix 8).
  railView(st, r) {
    const m = this.railModel(st, r), ctx = rowCtx(this, st, this.target.session);
    return { ...m, name: railNameWords(m.lane), barTip: railBarWords(m.done, m.of, m.lane), entries: m.entries.map((e) => {
      const it = m.get(e.id);
      return { ...e, text: firstLine(it?.text) || H(it),
        tip: railEntryWords(squash(it?.text) || H(it), { handle: it?.handle, turn: it?.anchor?.turn ?? null, level: shownLevel(it), state: stateOf("ask", it, ctx).word, current: e.current }) };
    }) };
  }

  // The rail's one primary button: Reopen on an archived record (the restore, as before), Promote on a candidate,
  // Reopen on a closed ask (a lapsed one too), else every answer waiting pasted (pasteSheet: what ⌘Enter does and what
  // the list's paste block pastes, whatever its turn since 2026-12-10, Detail.md 19), "Paste
  // N" with N the answers the sheet carries (detailing.js sheetCount; "Copy N" with ui.pasteIntoPrompt off), a keycap
  // beside the words, at 0 drawn off. null when the ask's session is not known (nothing to paste into).
  primaryOf(st, r) {
    const it = r.x, id = it.id;
    if (r.archived) {
      const busy = this.reopening?.id === id && !this.reopening.slow;   // slow: Reopen can be pressed again
      return { id: `dt-restore-${id}`, label: busy ? "Reopening…" : "Reopen", disabled: busy, onClick: (_e, cx) => this.reopenArchived(it, cx),
        tip: `Back to the list, open: the ledgr writer reads ${H(it)} from ${it.archiveFile} and puts it back under its own handle` };
    }
    if (isUnconfirmed(it)) return { id: `dt-promote-${id}`, label: "Promote", tip: unconfirmedPromoteTip(promoteLevel(it)), onClick: (_e, cx) => this.act(id, "promote", null, cx) };
    if (isClosed(it)) return { id: `dt-reopen-${id}`, label: "Reopen", onClick: (_e, cx) => this.act(id, "reopen", null, cx) };
    const s = st.d.sessions[it.anchor?.sessionId] ?? null;
    if (!s) return null;
    const n = sheetCount(st.itemsOf(s.sessionId), id), paste = this.pasteOn(), L = stageLabels(paste);
    return { id: `dt-sheet-${id}`, label: primaryPasteWords(n, paste), icon: "paste", keycap: PRIMARY_KEYCAP, name: L.sheet(n), disabled: n === 0,
      tip: n ? `${L.sheet(n, s.terminal)} (${FRAME_KEYS.paste})` : NOTHING_TO_PASTE, onClick: (_e, cx) => this.pasteSheet(id, cx) };
  }

  // The ask's header: the tile (detailing.js tileOf: its glyph the kind, its colour the level while the ask waits on
  // the person; its tooltip and name the level, the kind, the handle, the turn and the origin), the ask's text as the
  // title (markdown, selectable, its links opening as the old TEXT section's did; at most two lines: the box is cut at
  // two of its lines and, when the text is taller, a "…" covers the end of the second and the box's tooltip is the text
  // whole: noteTitle), and close. Under the title, what the body draws there (BODY_HEADS: a checklist's segments,
  // 2026-12-08, Detail.md 14): the title and it in one column, 8 px apart; any other ask's header is as before. First,
  // before the tile, the rail's toggle (2026-12-09, Detail.md 18; toggleRail): a bare icon like close, its name and
  // tooltip what a click does (words.js railToggleWords: "Show asks of you", "Hide asks of you", a fold's by
  // its name). rail: railView's; shut: whether the rail is shut now (railIsShut).
  askHead(t, st, r, rail = null, shut = false) {
    const it = r.x, id = it.id, L = t.ts(24), level = shownLevel(it);
    const waiting = !r.archived && !isClosed(it) && !isUnconfirmed(it) && !isSuggestion(it, st.threshold);
    const tip = tileWords({ level, kind: it.kind, handle: it.handle, turn: it.anchor?.turn, origin: it.origin });
    const cut = this.titleCut(id);
    const under = BODY_HEADS[bodyOf(it)]?.(this, t, it) ?? null;
    const text = readable(t, `dt-text-${id}`, it.text ?? "", { size: 18, onLink: this.linkFn })
      .on_size_change((size, cx) => this.noteTitle(id, "text", size?.height, cx));
    const title = div().id(`dt-title-${id}`).relative().when(!under, (el) => el.flex_1()).when(Boolean(under), (el) => el.w_full()).min_w(0).mt(2).max_h(2 * L).overflow_hidden()
      .line_height(`${L}px`).text_size(t.ts(18)).font_semibold()
      .on_size_change((size, cx) => this.noteTitle(id, "box", size?.height, cx))
      .when(cut, (el) => el.tooltip(squash(it.text)))
      .child(text)
      .when(cut, (el) => el.child(div().id(`dt-title-more-${id}`).absolute().right(0).bottom(0).h(L).pl(12).bg(t.popover).text_size(t.ts(18)).child("…")));
    // A 1 px line under the header (2026-12-08, chartr P-0015; Detail.md 15), 12 px of room above it, the body's own
    // 12 px of padding below it: the body (dt-left) scrolls under the line, never under the title. FRAME.head counts it.
    const toggle = rail ? iconButton(t, "dt-rail-toggle", "sidebar", (_e, cx) => this.toggleRail(cx), { bare: true, word: railToggleWords(rail.lane, shut) }) : null;
    return h_flex().id("dt-head").flex_none().w_full().pt(20).pb(12).px(24).gap(12).items_start().border_b(1).border_color(t.border)
      .when(Boolean(toggle), (el) => el.child(toggle))
      .child(askTile(t, `dt-tile-${id}`, tileOf({ kind: it.kind, level, waiting }), tip))
      .child(under ? v_flex().id(`dt-title-col-${id}`).flex_1().min_w(0).gap(8).child(title).child(under) : title)
      .child(iconButton(t, "dt-esc", "close", () => { this.closedBy = "esc"; this.close(); }, { bare: true, word: FRAME_WORDS.close, tip: frameTip("close") }));
  }

  // The title's two measures (on_size_change, from a handler): "box", the cut box's height, and "text", the text's
  // own; a redraw only when whether the text is cut changes (titleCut).
  noteTitle(id, key, h, cx) {
    const v = Number(h);
    if (!Number.isFinite(v) || v < 0 || this.released) return;
    const was = this.titleCut(id);
    if (this.titleFit?.id !== id) this.titleFit = { id, box: 0, text: 0 };
    this.titleFit[key] = v;
    if (this.titleCut(id) !== was) cx.notify();
  }
  titleCut(id) { const f = this.titleFit; return Boolean(f && f.id === id && f.box > 0 && f.text > f.box + 1); }

  // The ask's footer: the status line (withStatus), then the icons at the left (askIcons, and More) and the previous
  // and next ask at the right (the rail's neighbours; off at either end). primary (2026-12-09, Detail.md 18): the
  // rail's one primary button while the rail is shut (primaryOf's model, drawn by views.js primaryButton as the rail
  // draws it, its width its own), at the right end before the chevrons; null while the rail draws it.
  askFoot(t, st, r, busy_, rail, primary = null) {
    const it = r.x, s = st.d.sessions[it.anchor?.sessionId] ?? null;
    const icons = r.archived || !s ? [] : this.askIcons(t, s, it);
    const nav = (id, name, to, d, k) => iconButton(t, id, name, (_e, cx) => { this.step(d, cx); cx.notify(); }, { word: FRAME_WORDS[k], tip: frameTip(k), disabled: !to });
    return this.withStatus(t, v_flex().id("dt-foot").flex_none().border_t(1).border_color(t.border).px(24).py(12).gap(8))
      .child(h_flex().id("dt-foot-row").w_full().gap(8).items_center()
        .child(h_flex().id("dt-acts").flex_1().min_w(0).gap(8).items_center().when(busy_, (el) => el.opacity(0.55))
          .children([...icons, this.moreMenu(t, st, s, r)].filter(Boolean)))
        .when(Boolean(primary), (el) => el.child(primaryButton(t, primary).w_auto()))
        .child(nav("dt-prev", "chevron-left", rail.prev, -1, "prev"))
        .child(nav("dt-next", "chevron-right", rail.next, 1, "next")));
  }

  // The footer's icons, as today's buttons offered them: Done (not closed), Defer (open, not a candidate: today's
  // menu, Tomorrow, In a week, Next session), Not needed and Ask about this (not closed). Each closes the dialog as
  // before (actClose, askAbout).
  askIcons(t, s, it) {
    const closed = isClosed(it), guess = isUnconfirmed(it), out = [];
    const ic = (k, name, fn) => out.push(iconButton(t, `dt-${k}-${it.id}`, name, fn, { word: FRAME_WORDS[k], tip: frameTip(k) }));
    if (!closed) ic("done", "done", (_e, cx) => this.actClose(it, "resolve", null, cx));
    if (!closed && !guess && it.status !== "deferred") out.push(menuButton(this, t, `defer-${it.id}`, FRAME_WORDS.defer, this.deferItems(it),
      { width: 150, anchor: "bottom_left", icon: "defer", tip: frameTip("defer") }));
    if (!closed) ic("dismiss", "not-needed", (_e, cx) => this.actClose(it, "dismiss", null, cx));
    if (!closed) ic("ask", "ask-about", (_e, cx) => this.askAbout(it, s, cx));
    return out;
  }

  // More (an icon, its menu's words off the surface): what today's dialog offered that no icon carries. Promote (a
  // suggestion, below the threshold), Reopen (a deferred ask), the way to its anchor (anchorItems: Go to anchor, or
  // Resume session when its terminal is gone), and Copy the text (the title's text whole, as the TEXT section's Copy
  // did). An archived record: Copy the text alone.
  moreMenu(t, st, s, r) {
    const it = r.x, closed = isClosed(it), guess = isUnconfirmed(it), items = [];
    if (!r.archived && !closed && !guess && isSuggestion(it, st.threshold)) items.push(["promote", "Promote", (_e, cx) => this.act(it.id, "promote", null, cx), { tip: "Make it an open ask that counts on the chip" }]);
    if (!r.archived && it.status === "deferred") items.push(["reopen", "Reopen", (_e, cx) => this.act(it.id, "reopen", null, cx)]);
    if (!r.archived && s) items.push(...this.anchorItems(st, s, it));
    if (it.text) items.push(["copy", COPY_TEXT, (_e, cx) => this.copyText(it.text, "The text", cx), { tip: "The ask's text as stored, to the clipboard; nothing is pasted" }]);
    if (!items.length) return null;
    return menuButton(this, t, `more-${it.id}`, FRAME_WORDS.more, items, { anchor: "bottom_left", icon: "more", tip: frameTip("more") });
  }

  // Defer's menu (an ask's or a question's): Tomorrow, In a week, Next session; each closes the dialog (actClose).
  deferItems(it) {
    return [
      ["tomorrow", "Tomorrow", (_e, cx) => this.actClose(it, "defer", Date.now() + DAY, cx)],
      ["week", "In a week", (_e, cx) => this.actClose(it, "defer", Date.now() + 7 * DAY, cx)],
      ["next", "Next session", (_e, cx) => this.actClose(it, "defer", "next_session", cx), { tip: "Opens again when a session starts in the same folder" }],
    ];
  }

  // The way to an item's anchor, as menu items: Go to anchor while its terminal is there; when it is gone, Resume
  // session for a Claude Code session whose transcript is there (Transcript gone, off, when it is not), else Go to
  // anchor, off (the saved message is in the dialog either way).
  anchorItems(st, s, it) {
    const gone = this.terminalGone(st, s), rs = s.resume;
    const resuming = Boolean(rs && (rs.state === "launching" || rs.state === "launched") && Date.now() - (rs.at ?? 0) < 60000);
    if (!gone) return [["go", "Go to anchor", (_e, cx) => this.goTo(it, s, cx), { tip: "Focus the agent's pane and copy a slice of the quote to search for there (no keys are sent); the dialog closes" }]];
    if (!this.branchable(s)) return [["go", "Go to anchor", () => {}, { disabled: true, tip: `Its terminal${s.terminal ? ` (${P(s.terminal)})` : ""} is gone, and only a Claude Code session can be resumed. The saved message is here.` }]];
    const tx = this.transcriptOk(s);
    if (tx === false) return [["resume", "Transcript gone", () => {}, { disabled: true, tip: `No transcript at ${transcriptPathOf(s, home())}: nothing to resume. The saved message is here.` }]];
    return [["resume", resuming ? "Resuming…" : "Resume session…", (_e, cx) => this.resume(s, cx),
      { disabled: resuming || tx !== true, tip: tx === undefined ? "Checking the transcript…" : `Its terminal${s.terminal ? ` (${P(s.terminal)})` : ""} is gone: start claude --resume ${String(s.sessionId).slice(0, 8)} in ${s.cwd || "its folder"}, in a new pane` }]];
  }

  // The status line on top of a footer (this.flash), and, while it says where a link click found a path, Reveal in
  // Finder and Copy path beside it.
  withStatus(t, el) {
    const hit = this.linkHit && this.flash === this.linkHit.flash ? this.linkHit : null;
    return el.when(Boolean(this.flash) && !hit, (x) => x.child(div().id("dt-flash").text_size(t.ts(11)).text_color(t.muted).child(this.flash)))
      .when(Boolean(hit), (x) => x.child(h_flex().id("dt-flash-row").gap(6).items_center()
        .child(div().id("dt-flash").flex_1().min_w(0).text_size(t.ts(11)).text_color(t.muted).child(this.flash))
        .child(chip(t, "dt-link-reveal", "Reveal in Finder", (_e, cx) => this.revealLink(cx), { tip: `Show ${hit.shown} in its folder (open -R); nothing is launched` }))
        .child(chip(t, "dt-link-copy", "Copy path", (_e, cx) => this.copyLinkPath(cx), { tip: `${hit.path} to the clipboard; nothing is pasted` }))));
  }

  // ── the left column (2.4) ────────────────────────────────────────────
  leftParts(t, st, r) {
    if (r.kind === "ask" || r.kind === "question") return this.itemParts(t, st, r.kind, r.x);
    if (r.kind === "pin") return this.pinParts(t, st, r.x);
    const ts = st.d.sessions[r.x.parentSessionId] ?? null;
    return [...branchBody(this, t, st, ts, r.x), this.branchFoot(t, st, r.x)];
  }

  // A Copy chip: o's label, "Copy" when none given (the reply's own controls name what they copy: words.js BODY_WORDS).
  copyChip(t, id, text, what, label = "Copy") {
    return chip(t, id, label, (_e, cx) => this.copyText(text, what, cx), { tip: `${what} as stored, to the clipboard; nothing is pasted` });
  }

  // The left column of a question (2.4), in its order: ARCHIVED (an archived record), TEXT, QUOTE, ABOUT, PINS,
  // BRANCHES, the Branch confirmation, then RESULT and the foot line (who parked it, its turn). An ask is drawn in its
  // frame with its own body (askParts, 2026-12-08), never here.
  itemParts(t, st, kind, it) {
    const closed = isClosed(it), here = this.target.session ?? it.anchor?.sessionId, ctx = rowCtx(this, st, here);
    const s = st.d.sessions[it.anchor?.sessionId] ?? null;
    const quote = it.anchor?.quote ? String(it.anchor.quote).trim() : "";
    const mode = "verbatim";
    const out = [];
    // An archived record (retention, 2026-11-19): marked first, with when and how it was closed (its state word
    // as it was in the list) and where it is kept; read-only below.
    const archived = Boolean(it.archiveFile);
    if (archived) {
      const how = stateOf(kind, { ...it, archiveFile: null }, ctx).word;
      out.push(section(t, `dt-sec-arch-${it.id}`, "ARCHIVED", [
        div().id(`dt-arch-when-${it.id}`).text_size(t.ts(12)).text_color(t.foreground).child(archivedWords(it, how)),
        div().id(`dt-arch-file-${it.id}`).text_size(t.ts(11)).text_color(t.dim).child(archiveFileWords(archiveDir(it.anchor?.sessionId), it.archiveFile)),
      ], { extra: badge(t, "archived", t.dim) }));
    }
    if (it.text) out.push(section(t, `dt-sec-text-${it.id}`, "TEXT",
      readable(t, `dt-text-${it.id}`, it.text, { mode, size: 13 }), { extra: this.copyChip(t, `dt-cp-text-${it.id}`, it.text, "The text") }));
    if (quote) out.push(section(t, `dt-sec-quote-${it.id}`, it.kind === "bookmark" ? "BOOKMARKED PASSAGE" : "QUOTE",
      readable(t, `dt-quote-${it.id}`, quote, { mode, italic: true, muted: true }), { extra: this.copyChip(t, `dt-cp-quote-${it.id}`, quote, "The quote") }));
    const about = this.aboutLines(t, st, it);
    if (about.length) out.push(section(t, `dt-sec-about-${it.id}`, "ABOUT", about));
    const pins = st.pinsOf(it);
    if (pins.length) out.push(section(t, `dt-sec-pins-${it.id}`, `PINS (${pins.length})`,
      pins.map((p) => subRow(t, rowModel("pin", p, ctx), (cx) => this.retarget("pin", p.id, here, cx)))));
    const brs = st.branchesFor(it.id);
    if (brs.length) out.push(section(t, `dt-sec-brs-${it.id}`, "BRANCHES",
      brs.map((b) => subRow(t, rowModel("branch", b, ctx), (cx) => this.retarget("branch", b.id, here, cx)))));
    if (this.confirm?.itemId === it.id && !closed && s) out.push(confirmBox(this, t, st, s, it));
    const res = this.resultLines(t, st, s, it, ctx);
    if (res.length) out.push(section(t, `dt-sec-res-${it.id}`, "RESULT", res));
    out.push(...this.resumeLines(t, st, s, it, archived));
    out.push(div().id(`foot-${it.id}`).text_size(t.ts(10)).text_color(t.dim)
      .child([H(it), originWords(it.origin), `turn ${it.anchor?.turn ?? "?"}`, it.anchor?.hash ? `#${it.anchor.hash}` : null].filter(Boolean).join(" · ")));
    return out;
  }

  // Resume's lines under a record whose terminal is gone: why it did not start, or the note it started with.
  resumeLines(t, st, s, it, archived = false) {
    const gone = !archived && s && this.terminalGone(st, s), rs = s?.resume, out = [];
    if (gone && rs?.state === "failed") out.push(div().id(`dt-resume-failed-${it.id}`).text_size(t.ts(10.5)).text_color(t.blocked).child(`Resume did not start: ${rs.error ?? "unknown error"}`));
    if (gone && rs?.state === "launched" && rs.note) out.push(div().id(`dt-resume-note-${it.id}`).text_size(t.ts(10.5)).text_color(t.dim).child(`Resumed in ${P(rs.terminal)}: ${rs.note}`));
    return out;
  }

  // ── the ask's body (2026-12-08, chartr P-0006; docs/design/Asks-UX.md 3; Detail.md 10) ───────────────────────
  // An ask's body in its frame, top to bottom, with no section label on it: the ask's text whole when the title is
  // cut at two lines (titleCut: the frame's review fix 3); an archived record's words (when and how it closed, where
  // it is kept) or a candidate's (what it is, the level Promote gives it); the agent's explanation (its summary whole,
  // muted: listing.js summaryOf; none, no part); the quote line (views.js quoteLine), with the whole reply under it
  // while it is open (messageParts: around or whole, the passage marked, Go to anchor and the Copy actions); the body
  // bodyOf names (a choice's options, body-choice.js; a checklist's lines, body-checklist.js; a free ask, none);
  // the answer field (answerSection: an open, live ask whose session is known), or "Promote it to answer it" on a
  // candidate; then what became of it (resultLines), the person's questions about it (sub-rows) and Resume's lines.
  // {parts, hitAt (the marked passage's index among the parts, -1: none or closed), size (the message's length),
  // revealAt (the part that holds the field to bring into view, -1: none; revealIndex, Detail.md 17)}.
  askParts(t, st, r) {
    const it = r.x, id = it.id, here = this.target.session ?? it.anchor?.sessionId, ctx = rowCtx(this, st, here);
    const s = st.d.sessions[it.anchor?.sessionId] ?? null;
    const archived = Boolean(r.archived || it.archiveFile), closed = isClosed(it), guess = isUnconfirmed(it) && !archived;
    const quote = it.anchor?.quote ? String(it.anchor.quote).trim() : "";
    const parts = [];
    if (it.text && this.titleCut(id)) parts.push(div().id(`dt-sec-text-${id}`).w_full().min_w(0)
      .child(readable(t, `dt-textbody-${id}`, it.text, { size: 14, onLink: this.linkFn })));
    if (archived) {
      const how = stateOf("ask", { ...it, archiveFile: null }, ctx).word;
      parts.push(v_flex().id(`dt-sec-arch-${id}`).w_full().gap(3)
        .child(div().id(`dt-arch-when-${id}`).text_size(t.ts(12)).text_color(t.muted).child(archivedWords(it, how)))
        .child(div().id(`dt-arch-file-${id}`).text_size(t.ts(11)).text_color(t.dim).child(archiveFileWords(archiveDir(it.anchor?.sessionId), it.archiveFile))));
    }
    if (guess) parts.push(div().id(`dt-sec-unc-${id}`).w_full()
      .child(div().id(`dt-unc-${id}`).text_size(t.ts(12)).text_color(t.muted).child(unconfirmedWords(promoteLevel(it)))));
    const summary = summaryOf(it);
    if (summary) parts.push(readable(t, `dt-summary-${id}`, summary, { size: 14, muted: true, onLink: this.linkFn }));
    const text = this.passages.get(`${it.anchor?.sessionId}:${it.anchor?.turn}`);
    parts.push(quoteLine(t, id, quote || firstLine(text ?? ""), { open: this.replyOpen, onToggle: (cx) => this.toggleReply(cx) }));
    let hitAt = -1, size = 0;
    if (this.replyOpen) {
      const msg = this.messageParts(t, st, r);
      if (msg.hitAt >= 0) hitAt = parts.length + msg.hitAt;
      size = msg.size;
      parts.push(...msg.parts);
    }
    // The body's own elements: a checklist's rows, each one part (body-checklist.js, Detail.md 17: the rows pulled over
    // the body's gap, LEFT_GAP, into one box), so the field that has the keyboard can be brought into view (revealField).
    const make = BODIES[bodyOf(it)];
    const rowsAt = parts.length;
    if (make) parts.push(...make(this, t, it, { onLink: this.linkFn, gap: LEFT_GAP }));
    let answerAt = -1;
    if (guess) parts.push(div().id(`dt-unc-noanswer-${id}`).text_size(t.ts(11.5)).text_color(t.dim).child(PROMOTE_TO_ANSWER));
    else if (!closed && !archived && s) { answerAt = parts.length; parts.push(this.answerSection(t, st, s, it)); }
    const res = this.resultLines(t, st, s, it, ctx);
    if (res.length) parts.push(v_flex().id(`dt-sec-res-${id}`).w_full().gap(5).children(res));
    const kids = st.itemsOf(it.anchor?.sessionId).filter((c) => c.parentId === id && isHuman(c));
    if (kids.length) parts.push(v_flex().id(`dt-sec-kids-${id}`).w_full().gap(2)
      .children(kids.map((c) => subRow(t, rowModel("question", c, ctx), (cx) => this.retarget("question", c.id, here, cx)))));
    parts.push(...this.resumeLines(t, st, s, it, archived));
    return { parts, hitAt, size, revealAt: this.revealIndex(it, rowsAt, answerAt) };
  }

  // The answer field of an open ask (views.js answerBox, Detail.md 10.4): the textarea, the attach control and the
  // attached images (attachRow, called here alone), a drop on the frame going to dropOnAnswer, a click on it to the
  // textarea. It sizes itself by its text (makeAnswer); its size is only watched (2026-12-09, Detail.md 17: fieldGrew),
  // so that when it grows while it has the keyboard the body brings it into view.
  answerSection(t, st, s, it) {
    const id = it.id, inp = this.answer, att = attachRow(this, t, it, this.attachRowFor(it), { busy: this.attachBusy() });
    return answerBox(this, t, st, s, it, { attach: att.attach, chips: att.chips, onFrame: () => this.focusAnswer(id),
      onDrop: (ev, cx) => this.dropOnAnswer(id, ev, cx) })
      .when(Boolean(inp), (el) => el.on_size_change((size, cx) => this.fieldGrew(`dt-answer-${id}`, inp, size, cx)));
  }

  // A question's about lines: when it was parked and anchors, what it is about, its turn's fate.
  aboutLines(t, st, it) {
    const line = (w) => div().text_size(t.ts(11.5)).text_color(t.muted).child(w);
    const out = [];
    if (it.status === "open" && it.anchor && !it.anchor.settled) out.push(line(`parked during turn ${it.anchor.turn}; anchors at end of turn`));
    else {
      const bits = [`parked at turn ${it.anchor?.turn ?? "?"}`];
      if (it.anchor?.interrupted) bits.push("turn interrupted");
      if (it.anchor?.reanchoredFrom !== undefined) bits.push(`re-anchored from turn ${it.anchor.reanchoredFrom}`);
      if (it.askedAtTurn) bits.push(`sent at turn ${it.askedAtTurn}`);
      if (it.origin === "btw" || it.btwStagedAt) bits.push("staged as /btw");
      out.push(line(bits.join(" · ")));
    }
    // The ask it is about; archived with it, from the archive as read (its sub-row opens it read-only).
    const parent = it.parentId ? st.item(it.parentId) ?? this.archRecord(it.parentId) : null;
    if (parent) out.push(subRow(t, rowModel(kindOf(parent.id, parent) ?? "ask", parent, rowCtx(this, st, this.target.session)),
      (cx) => this.retarget(kindOf(parent.id, parent) ?? "ask", parent.id, this.target.session, cx, parent.archiveFile ?? null)));
    return out;
  }

  // What became of it: the answer, who closed it and when, a staged confluence, raised again, its note,
  // deferred.
  resultLines(t, st, s, it, ctx) {
    const out = [], dim = (w) => div().text_size(t.ts(11.5)).text_color(t.dim).child(w);
    if (isAgentAsk(it) && it.answer && (it.status === "answered" || (it.status === "resolved" && it.resolvedBy === "answer"))) {
      out.push(h_flex().gap(6).items_start().child(div().flex_none().text_size(t.ts(12)).text_color(t.accent).child("→"))
        .child(readable(t, `dt-answer-text-${it.id}`, it.answer, { mode: "verbatim", size: 12 })));
    }
    if (it.status === "rejoin_pending") {
      const rb = st.d.branches[it.rejoin?.branchId];
      out.push(dim(`The confluence from its branch${rb?.name ? ` (${rb.name})` : ""} is staged for ${trunkWords(s?.terminal)}: it resolves when it is sent there.`));
    }
    if (it.status === "resolved" && it.resolvedBy === "branch") { const rn = st.d.branches[it.resolution?.branchId]?.name; out.push(dim(`${resolvedByWords("branch")}${rn ? ` (${rn})` : ""} at turn ${it.resolvedTurn ?? "?"}`)); }
    else if (it.status === "resolved" && resolvedByWords(it.resolvedBy)) out.push(dim(`${resolvedByWords(it.resolvedBy)} at turn ${(it.resolvedBy === "answer" ? it.answeredTurn : null) ?? it.resolvedTurn ?? "?"}${it.resolvedNote ? ` · ${it.resolvedNote}` : ""}`));
    else if (it.status === "resolved") out.push(dim(`Done${it.resolvedTurn ? ` at turn ${it.resolvedTurn}` : ""}.`));
    // A lapsed candidate (dismissedBy "lapse", 2026-12-07): not confirmed, and Reopen makes it an open ask.
    if (it.status === "dismissed" && it.dismissedBy === "lapse") out.push(dim(lapsedWords(it.resolvedTurn)));
    else if (it.status === "dismissed") out.push(dim(`${dismissedByWords(it.dismissedBy) ?? "Not needed"}${it.resolvedTurn ? ` at turn ${it.resolvedTurn}` : ""}; Reopen brings it back.`));
    if (isAgentAsk(it) && it.repeatOf) {
      const prev = st.item(it.repeatOf) ?? this.archRecord(it.repeatOf);   // the earlier ask may be archived
      out.push(dim(`Raised again: the agent asked this before${prev?.status === "dismissed" ? " and it was closed as not needed" : ""}.`));
      if (prev) out.push(subRow(t, rowModel("ask", prev, ctx), (cx) => this.retarget("ask", prev.id, this.target.session, cx, prev.archiveFile ?? null)));
    }
    if (it.note) out.push(readable(t, `dt-note-${it.id}`, it.note, { mode: "verbatim", muted: true, size: 11.5 }));
    if (it.status === "deferred") out.push(dim(it.deferUntil === "next_session" ? "Deferred to the next session." : typeof it.deferUntil === "number" ? `Deferred until ${new Date(it.deferUntil).toLocaleString()}.` : "Deferred."));
    return out;
  }

  pinParts(t, st, p) {
    const out = [], here = this.target.session;
    const badges = [];
    if (!p.anchor?.verified) badges.push(badge(t, "unverified", t.dim));
    if (p.clipped) badges.push(badge(t, "clipped", t.dim));
    if (p.status === "archived") badges.push(badge(t, "archived", t.dim));
    out.push(section(t, `dt-sec-pass-${p.id}`, "PASSAGE", readable(t, `dt-pin-${p.id}`, p.text, { mode: "verbatim", size: 13 }),
      { extra: [...badges, this.copyChip(t, `dt-cp-pin-${p.id}`, p.text, "The passage")] }));
    const nb = pinNoteBox(this, t, p);
    if (nb) out.push(section(t, `dt-sec-note-${p.id}`, "NOTE", nb));
    else if (p.note) out.push(section(t, `dt-sec-note-${p.id}`, "NOTE", readable(t, `dt-pinnote-${p.id}`, p.note, { mode: "verbatim", italic: true, muted: true })));
    out.push(section(t, `dt-sec-anchor-${p.id}`, "ANCHOR", div().text_size(t.ts(11.5)).text_color(t.muted)
      .child(`${p.sessionId !== here ? `${pinSourceWords(p, here)} · ` : ""}${pinAnchorWords(p)}${st.d.sessions[p.sessionId] ? "" : " · its session was forgotten"}`)));
    const uses = pinUseLines(p, st);
    if (uses.length) out.push(section(t, `dt-sec-used-${p.id}`, "USED IN", uses.map((u) => {
      const q = st.item(u.question);
      if (!q) return div().text_size(t.ts(11.5)).text_color(t.dim).child(u.words);
      return h_flex().id(`dt-use-${p.id}-${q.id}`).flex_none().h(t.ts(26)).px(6).gap(6).items_center().rounded(6).cursor_pointer().hover((x) => x.bg(t.hover))
        .tooltip("Open that question in this dialog").on_click((_e, cx) => { cx.stop_propagation(); this.retarget("question", q.id, u.session ?? q.anchor?.sessionId, cx); })
        .child(div().flex_none().text_size(t.ts(11.5)).text_color(t.foreground).child(u.words))
        .child(div().flex_1().min_w(0).truncate().text_size(t.ts(11.5)).text_color(t.dim).child(`“${squash(q.text)}”`))
        .child(div().flex_none().text_size(t.ts(10.5)).text_color(t.accent).child("open ›"));
    })));
    out.push(div().id(`pinf-${p.id}`).text_size(t.ts(10)).text_color(t.dim)
      .child(`${handleWords(p.handle)} · pinned by you · ${p.anchor?.approx ? "around turn" : "turn"} ${p.anchor?.turn ?? "?"}${p.anchor?.hash ? ` · #${p.anchor.hash}` : ""}${p.anchor?.reanchoredFrom !== undefined ? ` · re-anchored from turn ${p.anchor.reanchoredFrom}` : ""}`));
    return out;
  }

  branchFoot(t, st, br) {
    const it = st.item(br.requestId);
    return div().id(`dt-brfoot-${br.id}`).text_size(t.ts(10)).text_color(t.dim)
      .child([branchWords(it), br.name, `depth ${br.depth ?? "?"}`, br.id].filter(Boolean).join(" · "));
  }

  // ── the message column (2.3) ─────────────────────────────────────────
  // {parts: [head, ...blocks], hitAt: the passage block's index in parts (-1: none), size: the text's
  // length (0 while loading)}.
  messageParts(t, st, r) {
    let title, text, quote, gone;
    if (r.kind === "ask" || r.kind === "question") {
      const it = r.x, turn = it.anchor?.turn;
      title = `THE MESSAGE · turn ${turn ?? "?"}`;
      text = this.passages.get(`${it.anchor?.sessionId}:${turn}`);
      quote = it.anchor?.quote;
      gone = messageGone(turn);
    } else if (r.kind === "pin") {
      const p = r.x;
      title = `ITS MESSAGE · turn ${p.anchor?.turn ?? "?"}`;
      text = this.passages.get(`${p.sessionId}:${p.anchor?.turn}`);
      quote = p.text;
      gone = PIN_MESSAGE_GONE;
    } else {
      const br = r.x, m = this.brMsg.get(br.id);
      title = `THE BRANCH'S LAST MESSAGE${m?.turn ? ` · its turn ${m.turn}` : ""}`;
      if (!br.sessionId) return this.messageNote(t, title, "This branch has no session of its own recorded: its conclusion and manifest are on the left.");
      if (m?.waiting) return this.messageNote(t, title, BRANCH_NO_TURN);
      text = m && "text" in m ? m.text : undefined;
      quote = text ? extractConclusion(text) : null;
      gone = messageGone(m?.turn);
    }
    // An ask's whole reply, open under its quote line (2026-12-08, Detail.md 10.3): no title (the quote line says what
    // it is), its controls first (replyHead), then the message with its passage marked, or why there is none.
    if (r.kind === "ask") {
      const head = this.replyHead(t, st, r, text || null);
      if (!text) return { parts: [head, div().id("dt-msg-note").text_size(t.ts(11.5)).text_color(t.dim).child(text === undefined ? "Loading the message…" : gone)], hitAt: -1, size: 0 };
      const blocks = messageBlocks(t, r.x.id, text, quote, { whole: this.whole, onLink: this.linkFn });
      return { parts: [head, ...blocks], hitAt: blocks.hitAt < 0 ? -1 : 1 + blocks.hitAt, size: text.length };
    }
    if (text === undefined) return this.messageNote(t, title, "Loading the message…");
    if (!text) return this.messageNote(t, title, gone);
    const id = r.x.id;
    const head = h_flex().id("dt-msg-head").flex_none().gap(6).items_center()
      .child(div().flex_1().min_w(0).truncate().text_size(t.ts(10.5)).font_semibold().text_color(t.dim).child(title))
      .child(chip(t, `dt-around-${id}`, "around", (_e, cx) => { this.whole = false; cx.notify(); }, { on: !this.whole, tip: "The passage with about 600 characters either side" }))
      .child(chip(t, `dt-whole-${id}`, "whole", (_e, cx) => { this.whole = true; cx.notify(); }, { on: this.whole, tip: "The whole message" }))
      .child(this.copyChip(t, `dt-cp-msg-${id}`, text, "The message"));
    const blocks = messageBlocks(t, id, text, quote, { whole: this.whole, onLink: this.linkFn });
    return { parts: [head, ...blocks], hitAt: blocks.hitAt < 0 ? -1 : 1 + blocks.hitAt, size: text.length };
  }

  // The controls of an ask's whole reply (Detail.md 10.3), what the message column's head and its Copy chips were:
  // around and whole (the passage with about 600 characters either side, or the message whole); Go to anchor on a
  // live ask whose terminal is there (or Resume session…, as More offers it: anchorItems; nothing when that is off);
  // then the Copy actions: the quote, the explanation (the summary) and the reply (text: the message, null when none
  // was read). An archived record: around, whole and the Copy actions.
  replyHead(t, st, r, text) {
    const it = r.x, id = it.id, s = st.d.sessions[it.anchor?.sessionId] ?? null;
    const quote = it.anchor?.quote ? String(it.anchor.quote).trim() : "", summary = summaryOf(it);
    const go = !r.archived && s ? this.anchorItems(st, s, it)[0] ?? null : null, goOn = Boolean(go) && !go[3]?.disabled;
    return h_flex().id("dt-msg-head").flex_none().w_full().flex_wrap().gap(6).items_center()
      .child(chip(t, `dt-around-${id}`, BODY_WORDS.around, (_e, cx) => { this.whole = false; cx.notify(); }, { on: !this.whole, tip: "The passage with about 600 characters either side" }))
      .child(chip(t, `dt-whole-${id}`, BODY_WORDS.whole, (_e, cx) => { this.whole = true; cx.notify(); }, { on: this.whole, tip: "The whole message" }))
      .child(div().flex_1())
      .when(goOn, (el) => el.child(chip(t, `dt-${go[0]}-${id}`, go[1], go[2], { tip: go[3]?.tip })))
      .when(Boolean(quote), (el) => el.child(this.copyChip(t, `dt-cp-quote-${id}`, quote, "The quote", BODY_WORDS.copyQuote)))
      .when(Boolean(summary), (el) => el.child(this.copyChip(t, `dt-cp-summary-${id}`, summary, "The explanation", BODY_WORDS.copySummary)))
      .when(Boolean(text), (el) => el.child(this.copyChip(t, `dt-cp-msg-${id}`, text, "The message", BODY_WORDS.copyReply)));
  }

  messageNote(t, title, words) {
    return { parts: [div().id("dt-msg-head").flex_none().text_size(t.ts(10.5)).font_semibold().text_color(t.dim).child(title),
      div().id("dt-msg-note").text_size(t.ts(11.5)).text_color(t.dim).child(words)], hitAt: -1, size: 0 };
  }

  // ── the footer: the status line, the actions, the key hints ──────────
  footer(t, st, r, busy_) {
    const s = r.kind === "pin" ? null : r.kind === "branch" ? st.d.sessions[r.x.parentSessionId] ?? null : st.d.sessions[r.x.anchor?.sessionId] ?? null;
    let acts = [];
    if (r.archived) acts = this.archivedActions(t, r.x);
    else if (r.kind === "ask" || r.kind === "question") acts = s ? this.itemActions(t, st, s, r.x) : [];
    else if (r.kind === "pin") acts = this.pinActions(t, st, r.x);
    else {
      const br = r.x, live = this.branchLive(br), it = st.item(br.requestId);
      const msg = this.brMsg.get(br.id), concl = msg?.text ? extractConclusion(msg.text) : null;
      const focusOk = Boolean(br.terminal) && !["closed", "ended", "failed", "refused", "nostart"].includes(live);
      acts = [branchActions(this, t, st, s, br, { canC: this.canConclude(st, br), concl, staged: br.status === "concluded" || br.status === "rejoined", focusOk, live, it, anchor: "bottom_right" })];
    }
    const field = { answer: r.kind === "ask" && answerable(r.x) && this.answerFor === r.x.id, note: this.note?.pinId === r.x.id, conclude: this.conclude?.branchId === r.x.id };
    // A path a link click found: Reveal in Finder and Copy path beside the status line, while it says so (withStatus).
    return this.withStatus(t, v_flex().id("dt-foot").flex_none().border_t(1).border_color(t.border).px(16).py(8).gap(6))
      .child(h_flex().gap(10).items_center()
        .child(h_flex().id("dt-acts").flex_1().min_w(0).flex_wrap().gap(6).items_center().when(busy_, (el) => el.opacity(0.55)).children(acts))
        .child(keyHints(t, detailHints({ ...field, paste: this.pasteOn() }))));
  }

  // An archived record's one action (retention, 2026-11-19): Reopen, "Reopening…" while the writer brings it
  // back (reopenArchived). Nothing else: no Done, Defer, Not needed, staging or Go to anchor.
  archivedActions(t, it) {
    const busy = this.reopening?.id === it.id && !this.reopening.slow;   // slow: Reopen can be pressed again
    return [btn(t, `dt-restore-${it.id}`, busy ? "Reopening…" : "Reopen", (_e, cx) => this.reopenArchived(it, cx),
      { primary: true, disabled: busy, tip: `Back to the list, open: the ledgr writer reads ${H(it)} from ${it.archiveFile} and puts it back under its own handle` })];
  }

  // An ask's or a question's buttons (the expanded row's, before the dialog): the primary step, Done,
  // Defer ▾, the kind's own, ⋯ for the rest. Done, Not needed and Defer close the dialog. A candidate
  // (unconfirmed, 2026-12-07): Promote (primary) and Done; under ⋯ Not needed, Ask about this and the way to
  // its anchor; no Defer.
  itemActions(t, st, s, it) {
    const agent = isAgentAsk(it), L = stageLabels(this.pasteOn()), closed = isClosed(it), guess = isUnconfirmed(it);
    const a = [], more = [];
    const b = (id, label, fn, o) => a.push(btn(t, `dt-${id}-${it.id}`, label, fn, o));
    const m = (id, label, fn, o) => more.push([id, label, fn, o]);
    const pend = it.status === "rejoin_pending";
    const pendBr = pend ? st.d.branches[it.rejoin?.branchId] ?? null : null;
    if (pend && pendBr?.conclusion?.message) b("again", L.again, (_e, cx) => this.copyConfluence(st, pendBr, cx), { primary: true });
    const qPins = isHuman(it) ? st.pinsOf(it) : [];
    if (qPins.length && !closed && !pend) b("askhere", L.ask, (_e, cx) => this.askPinsHere(it, s, cx), { primary: true,
      tip: `${H(it)} and its ${pinsWords(qPins.length)}, quoted with where each came from: ${this.pasteOn() ? `pasted into the prompt in ${P(s.terminal, "the pane")} once it has the focus; never sent` : `clipboard + focus ${P(s.terminal, "the pane")}`}` });
    if (closed || it.status === "deferred") b("reopen", "Reopen", (_e, cx) => this.act(it.id, "reopen", null, cx));
    if (guess) b("promote", "Promote", (_e, cx) => this.act(it.id, "promote", null, cx), { primary: true, tip: unconfirmedPromoteTip(promoteLevel(it)) });
    if (!closed) b("done", "Done", (_e, cx) => this.actClose(it, "resolve", null, cx), { tip: DONE_TIP });
    if (!closed && !guess && it.status !== "deferred" && !pend) a.push(menuButton(this, t, `defer-${it.id}`, "Defer ▾", this.deferItems(it), { width: 150, anchor: "bottom_left" }));
    if (agent && !closed && !guess && isSuggestion(it, st.threshold)) b("promote", "Promote", (_e, cx) => this.act(it.id, "promote", null, cx), { tip: "Make it an open ask that counts on the chip" });
    if (isHuman(it) && !closed && !pend) {
      const ok = this.branchable(s);
      const again = st.branchesFor(it.id).some((x) => x.status !== "refused" && x.status !== "failed");
      b("branch", again ? "Branch again…" : "Branch…", (_e, cx) => this.openConfirm(it, s, cx),
        { disabled: !ok, tip: ok ? "Fork this session into a new Claude session to settle this question" : "Branching needs a Claude Code session with the ledgr hooks" });
    }
    if (!closed && !pend) m("dismiss", "Not needed", (_e, cx) => this.actClose(it, "dismiss", null, cx), { tip: NOT_NEEDED_TIP });
    if (pend) m("calloff", "Call off the confluence", (_e, cx) => this.act(it.id, "reopen", null, cx), { tip: "Back to open; the branch keeps your edited conclusion for the next Conclude" });
    if (agent && !closed) m("ask", "Ask about this", (_e, cx) => this.askAbout(it, s, cx));
    // With pins, Copy for prompt copies the whole pins message (the question alone would leave its pins
    // behind), and there is no /btw: a /btw line cannot carry them.
    if (isHuman(it) && !closed && !pend && it.text && qPins.length) {
      m("prompt", "Copy for prompt", (_e, cx) => this.copyPinsMessage(it, s, cx), { tip: `Copies ${H(it)} with its ${pinsWords(qPins.length)}, quoted, as Ask here would paste it; nothing is focused or pasted` });
    } else if (isHuman(it) && !closed && !pend && it.text) {
      m("prompt", "Copy for prompt", (_e, cx) => this.stageQuestion(it, s, false, cx), { tip: `Copies “[${it.handle}] …”: that tag in a prompt marks ${H(it)} sent` });
      m("btw", "Stage /btw", (_e, cx) => this.stageQuestion(it, s, true, cx));
    }
    // Go to anchor needs the session's terminal; when it is gone, a Claude session can be resumed in a new
    // pane instead (the saved message stays on the right either way): anchorItems.
    more.push(...this.anchorItems(st, s, it));
    if (more.length) a.push(menuButton(this, t, `more-${it.id}`, "⋯", more, { anchor: "bottom_right", tip: "More actions" }));
    return a;
  }

  // A pin's buttons: Ask here… (primary), Branch…, Note, Copy, ⋯ (Go to anchor or Resume, Archive); an
  // archived pin: Restore and Delete (two clicks). Archive and Delete close the dialog.
  pinActions(t, st, p) {
    const archived = p.status === "archived", L = stageLabels(this.pasteOn());
    const here = this.target.session, hs = here ? st.d.sessions[here] ?? null : null;
    const ps = st.d.sessions[p.sessionId] ?? null;   // null: the session was forgotten
    const s = hs ?? ps;                              // where a question about it parks: the panel's session
    const a = [], more = [];
    const b = (id, label, fn, o) => a.push(btn(t, `dt-${id}-${p.id}`, label, fn, o));
    const m = (id, label, fn, o) => more.push([id, label, fn, o]);
    if (archived) {
      b("pinrs", "Restore", (_e, cx) => this.pinAct("pin_restore", p, {}, cx), { tip: "Back to the lane" });
      const armed = this.pinDel?.pinId === p.id && Date.now() - this.pinDel.at < ARM_MS;
      a.push(div().id(`pindel-${p.id}`).flex_none().h(t.ts(22)).px(7).flex().items_center().rounded(6).border_1().text_size(t.ts(11)).cursor_pointer()
        .when(armed, (x) => x.border_color(t.blocked).bg(t.blocked + "26").text_color(t.blocked))
        .when(!armed, (x) => x.border_color(t.border).bg(t.background).text_color(t.foreground).hover((y) => y.opacity(0.85)))
        .tooltip(armed ? "Click again to delete it for good" : "Delete this pin (two clicks); nothing else ever removes one")
        .on_click((_e, cx) => { cx.stop_propagation(); this.deletePin(p, cx); })
        .child(armed ? `Delete ${handleWords(p.handle)}? It cannot come back` : "Delete"));
    } else {
      const sel = this.pinsFor(st, p);
      const what = sel.length > 1 ? `the ${pinsWords(sel.length)} selected` : "this pin";
      b("pinask", "Ask here…", (_e, cx) => this.openPinsBox(st, s, sel, "trunk", cx),
        { primary: true, disabled: !s, tip: s ? `Type a question about ${what}; it is parked in ${sessionWords(s)}, then ${L.ask} stages it with the passages for ${P(s.terminal, "the pane")}` : "No session to park a question in" });
      const ok = this.branchable(s);
      b("pinbr", "Branch…", (_e, cx) => this.openPinsBox(st, s, sel, "branch", cx),
        { disabled: !ok, tip: ok ? `Type a question about ${what}; it is parked and its Branch confirmation opens` : "Branching needs a Claude Code session with the ledgr hooks" });
      b("pinnote", p.note ? "Edit note" : "Note", (_e, cx) => this.editPinNote(p, cx));
    }
    b("pincopy", "Copy", (_e, cx) => this.copyPin(p, hs, cx), { tip: "The passage, quoted, with where it came from, to the clipboard; nothing is pasted" });
    const gone = !ps || this.terminalGone(st, ps);
    const rs = ps?.resume;
    const resuming = Boolean(rs && (rs.state === "launching" || rs.state === "launched") && Date.now() - (rs.at ?? 0) < 60000);
    if (!gone) m("go", "Go to anchor", (_e, cx) => this.goToPin(p, ps, cx), { tip: "Focus its pane and copy a slice of the passage to search for there (no keys are sent); the dialog closes" });
    else if (!ps) m("go", "Go to anchor", () => {}, { disabled: true, tip: "Its session was forgotten: the pin keeps the passage" });
    else if (!this.branchable(ps)) m("go", "Go to anchor", () => {}, { disabled: true, tip: `Its terminal${ps.terminal ? ` (${P(ps.terminal)})` : ""} is gone, and only a Claude Code session can be resumed: the pin keeps the passage` });
    else {
      const tx = this.transcriptOk(ps);
      if (tx === false) m("resume", "Transcript gone", () => {}, { disabled: true, tip: "Transcript gone: the pin keeps the passage" });
      else m("resume", resuming ? "Resuming…" : "Resume session…", (_e, cx) => this.resume(ps, cx),
        { disabled: resuming || tx !== true, tip: tx === undefined ? "Checking the transcript…" : `Its terminal is gone: start claude --resume ${String(ps.sessionId).slice(0, 8)} in ${ps.cwd || "its folder"}, in a new pane` });
    }
    if (!archived) m("pinarch", "Archive", (_e, cx) => this.archivePin(p, cx), { tip: "Out of the lane, into archived (Restore brings it back); the dialog closes" });
    if (more.length) a.push(menuButton(this, t, `pinmore-${p.id}`, "⋯", more, { anchor: "bottom_right", tip: "More actions" }));
    return a;
  }
}
