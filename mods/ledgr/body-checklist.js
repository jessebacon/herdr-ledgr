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
import { div } from "gpui-kit";
import { h_flex, Textarea } from "gpui-base";
import { checklistOf, choicesOf } from "./listing.js";
import { readable, optionChips, icon } from "./views.js";
import { draftParts, checklistValues, outlinedRow, CHECK_FIELD } from "./detailing.js";
import { CHECK_WORDS, checkRowName, checklistBarWords } from "./words.js";

// The field's column: CHECK_FIELD.share of the row's width as a percentage (layout, not text).
const FIELD_W = `${Math.round(CHECK_FIELD.share * 100)}%`;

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
// takes back (a negative top margin), so the rows touch as one box.
export function checklistBody(host, t, it, o = {}) {
  const lines = checklistOf(it);
  if (!lines.length) return [];
  const values = valuesOf(host, it);
  const got = typeof host?.checkFields === "function" ? host.checkFields(it) : null;
  const fields = Array.isArray(got) && got.length === lines.length ? got : null;
  // The outlined row, while the rows take typing: the one whose field has the keyboard, else the first empty one.
  const lit = fields ? outlinedRow(values, host?.fieldOn ? fields.indexOf(host.fieldOn) : -1) : -1;
  const gap = Number(o.gap) > 0 ? Number(o.gap) : 0;
  const grew = typeof host?.fieldGrew === "function" ? (key, f, size, cx) => host.fieldGrew(key, f, size, cx) : null;
  const rows = lines.map((line, i) => row(t, it, i, line, values[i] ?? "",
    { field: fields ? fields[i] : null, outlined: i === lit, onLink: o.onLink, first: i === 0, last: i === lines.length - 1, gap, grew }));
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
function row(t, it, i, line, value, c) {
  const id = `dt-check-${it.id}-${i}`, filled = Boolean(value), word = filled ? CHECK_WORDS.filled : CHECK_WORDS.empty;
  const mark = div().id(`${id}-mark`).w(20).flex_none().flex().items_center().justify_center()
    .role("image").accessibility_label(word).tooltip(word)
    .child(filled ? icon("done", t.done) : div().size(8).rounded(4).border_1().border_color(t.dim));
  const frame = h_flex().id(`${id}-field`).flex_none().w(FIELD_W).min_w(CHECK_FIELD.minWidth).px(10).rounded(6).border_1()
    .border_color(c.outlined ? t.accent : t.border).bg(t.raised);
  const field = c.field
    ? frame.py(3).items_start().child(Textarea.new(c.field).flex_1().min_w(0).text_size(t.ts(14)).text_color(t.foreground))
    : frame.h(t.ts(30)).items_center().when(filled, (el) => el.tooltip(value)).child(div().flex_1().min_w(0).truncate().text_size(t.ts(14)).text_color(t.muted).child(value));
  return h_flex().id(id).w_full().px(14).py(10).gap(16).items_start()
    .border_x(1).border_t(1).border_color(t.border)
    .when(c.first, (el) => el.rounded_t(8))
    .when(!c.first && c.gap > 0, (el) => el.mt(-c.gap))
    .when(c.last, (el) => el.border_b(1).rounded_b(8))
    .role("list_item").accessibility_label(checkRowName(line, filled))
    .when(Boolean(c.field && c.grew), (el) => el.on_size_change((size, cx) => c.grew(id, c.field, size, cx)))
    .child(h_flex().id(`${id}-line`).flex_1().min_w(0).min_h(t.ts(CHECK_FIELD.band)).gap(16).items_center()
      .when(Boolean(c.field), (el) => el.mt(CHECK_FIELD.inset))
      .child(mark)
      .child(div().flex_1().min_w(0).child(readable(t, `dt-check-text-${it.id}-${i}`, line, { size: 14, onLink: c.onLink }))))
    .child(field);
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
