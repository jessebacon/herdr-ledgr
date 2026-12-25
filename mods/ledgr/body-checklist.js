// ledgr's ask dialog, the body of a checklist (2026-12-08, chartr P-0006, then P-0008; docs/design/Asks-UX.md 3, "The
// body for a checklist"; Detail.md 14): what an ask that holds several related needs shows between its quote line and
// its answer field. detail.js draws it when detailing.js bodyOf(it) is "checklist" (listing.js checklistOf has a line).
// A row per line, the rows drawn as one outlined box: a mark (a tick in the done colour once its field is filled, else
// a small ring) beside the line whole (the agent's text: markdown, selectable, its links opening as the summary's do;
// never cut, since the summary need not repeat the lines, docs/design/Asks.md 17), and beside them, in a column at the
// right of the row, a field for its answer, with no placeholder (2026-12-09, Detail.md 17: the column
// detailing.js CHECK_FIELD.share of the row and never under its minWidth, a textarea that wraps and grows with its
// text from one row to six, then scrolls; section 16 had put it under the line at the row's full width). Each row is
// its own element in the dialog's scrolling body (not one box holding them), so the body can bring the row whose field
// has the keyboard into view (detail.js: ScrollHandle.scroll_to_item reveals a direct child); the box is drawn by the
// rows' own lines and corners, each row after the first pulled up over the body's gap (o.gap). The accent outline
// marks the row whose field has the keyboard, else the first empty one (detailing.js outlinedRow over host.fieldOn).
// The answers are the head of the ask's one draft (`1. <answer>` per line answered, then what the answer field holds:
// detailing.js draftParts, checklistHead, checklistValues); the dialog keeps the fields (detail.js makeRows: one
// TextareaState a line, every change a new head through host.setHead) and hands them here (host.checkFields). A
// candidate's, a closed ask's and an archived record's rows are drawn with what their draft answers, in fields that
// take no typing. When the ask also has choices (a confirm's Yes and No, or options of its own), today's option chips
// follow the rows, as the stub drew them (a pick there writes the whole draft). Under the dialog's title the segments,
// one a line, filled when its field is (checklistSegments; detail.js BODY_HEADS). Not an engine file.
// A line that is ticked or picked (2026-12-25, Detail.md 21; docs/design/Asks.md 22: listing.js checklistTypesOf, one
// type a line): a step's row has no field, its line the row's whole width, and its mark is the checkbox (an empty
// rounded square, then the tick in the done color), a click on it ticking or unticking the line (host.tickRow); a
// yes-or-no's row keeps today's mark and has, in the field's column, two buttons, Yes and No (yesNoButton),
// the picked one in accent, a click on it again taking the answer back, on the other changing it (host.pickRow). Both
// write through the dialog's one door for the head (detail.js markRow, setHead), as a row's typing does. A text row is
// as it was. Rows that take no typing take no click either: they show their state.
import { div } from "gpui-kit";
import { h_flex, Textarea } from "gpui-base";
import { checklistOf, checklistTypesOf, choicesOf } from "./listing.js";
import { readable, optionChips, icon } from "./views.js";
import { draftParts, checklistValues, outlinedRow, stepTicked, yesNoOf, CHECK_FIELD, CHECK_MARKS } from "./detailing.js";
import { CHECK_WORDS, STEP_WORDS, YES_NO, checkRowName, checklistBarWords, yesNoWords } from "./words.js";

// The field's column: CHECK_FIELD.share of the row's width as a percentage (layout, not text).
const FIELD_W = `${Math.round(CHECK_FIELD.share * 100)}%`;
// A row's padding above and below; the mark's column; a step's checkbox, at least STEP_HIT px wide (Detail.md 21.1),
// reaching STEP_OVER px past the mark's column on each side (so its line stands where a text row's does) and ROW_PY over
// the row's padding above and below (so it is the row's full height). Layout px, kept at any text scale.
const ROW_PY = 10, MARK_W = 20, STEP_HIT = 28, STEP_OVER = (STEP_HIT - MARK_W) / 2;
// A step's and a yes-or-no's row after the owner's first look (2026-12-25, Detail.md 21.6): the mark stands by the
// line's first line of text, not by the middle of a line that wraps. LINE_H: one line of the row's 14 px text, at the
// text scale; linePad: what centers one such line in the band, so a one-line row stands exactly where it stood. The
// square is STEP_BOX px; Yes and No are YESNO_H px high and at least YESNO_W wide (at the text scale), their text 13.
const LINE_H = 22, STEP_BOX = 16, YESNO_H = 28, YESNO_W = 60;
const linePad = (t) => Math.max(0, Math.round((t.ts(CHECK_FIELD.band) - t.ts(LINE_H)) / 2));

// The answers as the dialog shows them: one per line, "" for a line not answered, read from the head the dialog holds
// (host.answerHead: what the fields wrote), or, for a host without one, from the stored draft.
const valuesOf = (host, it) => checklistValues(it, typeof host?.answerHead === "function" ? host.answerHead(it) : draftParts(it, it.draft).head);

// The body's elements for an ask (an array, drawn in the body's column in order): a row per line, `dt-check-<id>-<i>`
// (its line `-line`: the mark `-mark` beside the text `dt-check-text-<id>-<i>`; then its field `-field`), each one
// element of the body, then the option chips when it has choices; none when it has no line. host: the dialog
// (detail.js Detail: answerHead(it), the head it holds; checkFields(it), the rows' TextareaStates when they take typing,
// else null; fieldOn, the field that has the keyboard; fieldGrew(key, state, size, cx), told a row's size when its
// field takes typing); t: its theme; it: the ask; o.onLink: the dialog's link handler (detail.js openLink), so a path
// or a web link in a line opens on a click; o.gap: the body's gap between its elements, which each row after the first
// takes back (a negative top margin), so the rows touch as one box. Since 2026-12-25 (Detail.md 21) checkFields gives,
// while the rows take typing, one entry a line: a text row's TextareaState, null for a step's or a yes-or-no's row,
// which takes clicks then (host.tickRow(it, i, cx), host.pickRow(it, i, "yes" | "no", cx)).
export function checklistBody(host, t, it, o = {}) {
  const lines = checklistOf(it);
  if (!lines.length) return [];
  const types = checklistTypesOf(it), values = valuesOf(host, it);
  const got = typeof host?.checkFields === "function" ? host.checkFields(it) : null;
  const fields = Array.isArray(got) && got.length === lines.length ? got : null;
  // The outlined row, while the rows take typing: the text row whose field has the keyboard, else the first empty text
  // row (a step's or a yes-or-no's row is never outlined: Detail.md 21.3).
  const lit = fields ? outlinedRow(values, host?.fieldOn ? fields.indexOf(host.fieldOn) : -1, types) : -1;
  const gap = Number(o.gap) > 0 ? Number(o.gap) : 0;
  const grew = typeof host?.fieldGrew === "function" ? (key, f, size, cx) => host.fieldGrew(key, f, size, cx) : null;
  // A step's tick and a yes-or-no's pick, only while the rows take typing (the dialog gave its fields: an open, live ask).
  const tick = fields && typeof host?.tickRow === "function" ? (i, cx) => host.tickRow(it, i, cx) : null;
  const pick = fields && typeof host?.pickRow === "function" ? (i, v, cx) => host.pickRow(it, i, v, cx) : null;
  const rows = lines.map((line, i) => row(t, it, i, line, values[i] ?? "",
    { type: types[i] ?? "text", field: fields ? fields[i] : null, outlined: i === lit, onLink: o.onLink, first: i === 0, last: i === lines.length - 1, gap, grew, tick, pick }));
  return choicesOf(it).options.length ? [...rows, optionChips(host, t, it)] : rows;
}

// One row: 14 px at the sides, 10 above and below; the line (`-line`: the mark in a 20 px column beside the text, 16 px
// apart) and, 16 px to its right, the field in its column (FIELD_W of the row, at least CHECK_FIELD.minWidth px), the
// two at the top (2026-12-09, Detail.md 17). The box's lines: at the sides of every row, above every row (the box's top
// above the first, the line between two rows above the rest), below the last; the first rounded at its top, the last
// at its bottom; each row after the first c.gap px up. c: {field (a TextareaState, or null: drawn, not typed in),
// outlined (the accent line), onLink, first, last, gap, grew (the dialog's fieldGrew, told this row's size while its
// field takes typing)}. A field that takes typing is a Textarea in a raised frame (the answer field's: views.js
// answerBox), its height the textarea's own: one row when empty, growing with its text to six, then it scrolls
// (detail.js makeRows, CHECK_FIELD). A field that takes no typing shows the answer muted, cut to one line, its tooltip
// the answer whole, as before. The line sits in a band as high as the field's first row (CHECK_FIELD.band, at the text
// scale; CHECK_FIELD.inset down beside a field that takes typing), its mark and text centred in it: a short line stands
// by the field's first row and stays there as the field grows; a line of several lines grows the band.
// c.type (2026-12-25, Detail.md 21.1): "text", as above; "step", no field (the line the row's whole width) and the mark
// the checkbox (stepMark), c.tick(i, cx) its click while the rows take typing; "yesno", today's mark and, in the
// field's column, Yes and No (yesNoField), c.pick(i, "yes" | "no", cx) their click. Neither is ever outlined, neither is
// measured for the dialog (no field takes the keyboard there), and the line is not moved down beside them.
function row(t, it, i, line, value, c) {
  const id = `dt-check-${it.id}-${i}`, filled = Boolean(value), word = filled ? CHECK_WORDS.filled : CHECK_WORDS.empty;
  const step = c.type === "step", yesno = c.type === "yesno", typed = !step && !yesno && Boolean(c.field);
  const ticked = step && stepTicked(value), picked = yesno ? yesNoOf(value) : null;
  const mark = step ? stepMark(t, id, ticked, c.tick ? (cx) => c.tick(i, cx) : null)
    : div().id(`${id}-mark`).w(MARK_W).flex_none().flex().items_center().justify_center()
      .when(yesno, (el) => el.h(t.ts(LINE_H)))
      .role("image").accessibility_label(word).tooltip(word)
      .child(filled ? icon("done", t.done) : div().size(8).rounded(4).border_1().border_color(t.dim));
  const field = step ? null : yesno ? yesNoField(t, id, picked, c.pick ? (v, cx) => c.pick(i, v, cx) : null) : textField(t, id, value, filled, c);
  const name = step ? checkRowName(line, ticked, ticked ? STEP_WORDS.done : STEP_WORDS.open)
    : picked ? checkRowName(line, true, YES_NO[picked === CHECK_MARKS.no ? 1 : 0]) : checkRowName(line, filled);
  return h_flex().id(id).w_full().px(14).py(ROW_PY).gap(16).items_start()
    .border_x(1).border_t(1).border_color(t.border)
    .when(c.first, (el) => el.rounded_t(8))
    .when(!c.first && c.gap > 0, (el) => el.mt(-c.gap))
    .when(c.last, (el) => el.border_b(1).rounded_b(8))
    .role("list_item").accessibility_label(name)
    .when(Boolean(typed && c.grew), (el) => el.on_size_change((size, cx) => c.grew(id, c.field, size, cx)))
    .child(h_flex().id(`${id}-line`).flex_1().min_w(0).min_h(t.ts(CHECK_FIELD.band)).gap(16).items_center()
      .when(typed, (el) => el.mt(CHECK_FIELD.inset))
      .when(step || yesno, (el) => el.items_start().pt(linePad(t)))
      .child(mark)
      .child(div().flex_1().min_w(0).child(readable(t, `dt-check-text-${it.id}-${i}`, line, { size: 14, onLink: c.onLink }))))
    .when(Boolean(field), (el) => el.child(field));
}

// A text row's field (Detail.md 14, 16, 17): a Textarea over the dialog's state in a raised frame while the rows take
// typing, else the answer muted on one line, its tooltip the answer whole; outlined in accent when c.outlined.
function textField(t, id, value, filled, c) {
  const frame = h_flex().id(`${id}-field`).flex_none().w(FIELD_W).min_w(CHECK_FIELD.minWidth).px(10).rounded(6).border_1()
    .border_color(c.outlined ? t.accent : t.border).bg(t.raised);
  return c.field
    ? frame.py(3).items_start().child(Textarea.new(c.field).flex_1().min_w(0).text_size(t.ts(14)).text_color(t.foreground))
    : frame.h(t.ts(30)).items_center().when(filled, (el) => el.tooltip(value)).child(div().flex_1().min_w(0).truncate().text_size(t.ts(14)).text_color(t.muted).child(value));
}

// A step's checkbox (Detail.md 21.1), in the mark's place: an empty rounded square (1 px, muted) until its line is
// ticked, then the done icon in the done color. Its column is the hit area: STEP_HIT px wide (STEP_OVER past the
// mark's column each side, so the line beside it stands where a text row's does) and the row's full height (stretched
// over the line, ROW_PY over the row's padding above and below). Announced as a checkbox, its name and tooltip what a
// click does (STEP_WORDS tick, untick). onTick(cx): its click, or null (a row that takes no click: the words say what
// it shows, done or not yet; no pointer).
function stepMark(t, id, ticked, onTick) {
  const live = typeof onTick === "function";
  const word = live ? (ticked ? STEP_WORDS.untick : STEP_WORDS.tick) : ticked ? STEP_WORDS.done : STEP_WORDS.open;
  // The square or the tick in a box as high as one line of text, at the top of the hit area (under the ROW_PY the hit
  // area reaches up), so it stands by the line's first line (Detail.md 21.6).
  return div().id(`${id}-mark`).w(STEP_HIT).mx(-STEP_OVER).my(-ROW_PY).pt(ROW_PY).self_stretch().flex_none().flex().items_start().justify_center().rounded(6)
    .role("check_box").accessibility_label(word).tooltip(word)
    .when(live, (el) => el.cursor_pointer().hover((x) => x.bg(t.hover)).on_click((_e, cx) => { cx.stop_propagation(); onTick(cx); }))
    .child(div().id(`${id}-glyph`).h(t.ts(LINE_H)).flex().items_center().justify_center()
      .child(ticked ? icon("done", t.done) : div().id(`${id}-box`).size(STEP_BOX).rounded(4).border_1().border_color(t.muted)));
}

// A yes-or-no's two buttons (Detail.md 21.1), Yes then No (words.js YES_NO), in the field's column at the right of the
// row (FIELD_W, at least CHECK_FIELD.minWidth px), standing in the line's band: yesNoButton, the picked one
// (picked: "yes", "no" or null, detailing.js yesNoOf) in accent. onPick(v, cx): a click, v "yes" or "no" (the dialog
// takes the answer back when v is the pick already: detailing.js pickYesNo); null: shown, no click (half opacity).
// Each `${id}-yes` and `${id}-no`, a button named by what a click does (words.js yesNoWords).
function yesNoField(t, id, picked, onPick) {
  const live = typeof onPick === "function";
  return h_flex().id(`${id}-field`).flex_none().w(FIELD_W).min_w(CHECK_FIELD.minWidth).h(t.ts(CHECK_FIELD.band)).gap(8).items_center()
    .children([CHECK_MARKS.yes, CHECK_MARKS.no].map((v, k) => {
      const on = picked === v, word = yesNoWords(YES_NO[k], on, live);
      return yesNoButton(t, `${id}-${v}`, YES_NO[k], on, live ? (_e, cx) => onPick(v, cx) : null, word);
    }));
}

// One of a yes-or-no's two buttons (2026-12-25, Detail.md 21.6: the owner found views.js segment's 22 px too small
// here): YESNO_H high and at least YESNO_W wide at the text scale, its word centered at 13; the picked one an accent
// line, tint and word; onClick null: shown at half opacity, no click.
function yesNoButton(t, id, label, on, onClick, word) {
  const live = typeof onClick === "function";
  return div().id(id).flex_none().h(t.ts(YESNO_H)).min_w(t.ts(YESNO_W)).px(14).flex().items_center().justify_center().rounded(7).border_1()
    .border_color(on ? t.accent : t.border).bg(on ? t.accent + "2e" : t.raised).text_size(t.ts(13))
    .text_color(on ? t.accent : live ? t.foreground : t.dim).when(on, (el) => el.font_semibold())
    .tooltip(word).role("button").accessibility_label(word)
    .when(!live, (el) => el.opacity(0.5))
    .when(live, (el) => el.cursor_pointer().hover((x) => x.bg(t.hover)).on_click((e, cx) => { cx.stop_propagation(); onClick(e, cx); }))
    .child(label);
}

// The segments under the dialog's title (Asks-UX.md 3: "a bar of segments sits under the title"), where "2 of 4" would be
// written: one 28 × 4 px segment a line, radius 2, 4 px apart, in the done colour when its field is filled, raised when
// empty; its name and tooltip "2 of 4 answered" (words.js checklistBarWords). `dt-check-bar-<id>`, each segment
// `dt-check-seg-<id>-<i>`. null when the ask has no line. host and it as checklistBody's; detail.js askHead draws it.
export function checklistSegments(host, t, it) {
  const lines = checklistOf(it);
  if (!lines.length) return null;
  const values = valuesOf(host, it), tip = checklistBarWords(values.filter(Boolean).length, lines.length);
  return h_flex().id(`dt-check-bar-${it.id}`).flex_none().gap(4).items_center()
    .role("progress_indicator").accessibility_label(tip).tooltip(tip)
    .children(lines.map((_l, i) => div().id(`dt-check-seg-${it.id}-${i}`).w(28).h(4).flex_none().rounded(2).bg(values[i] ? t.done : t.raised)));
}
