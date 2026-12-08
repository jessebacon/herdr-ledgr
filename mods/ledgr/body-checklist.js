// ledgr's ask dialog, the body of a checklist (2026-12-08, chartr P-0006, then P-0008; docs/design/Asks-UX.md 3, "The
// body for a checklist"; Detail.md 14): what an ask that holds several related needs shows between its quote line and
// its answer field. detail.js draws it when detailing.js bodyOf(it) is "checklist" (listing.js checklistOf has a line).
// A row per line in one outlined box: a mark (a tick in the done colour once its field is filled, else a small ring),
// the line whole (the agent's text: markdown, selectable, its links opening as the summary's do; never cut, since the
// summary need not repeat the lines, docs/design/Asks.md 17), and a field for its answer, with no placeholder; the next
// empty field is outlined in the accent colour. The answers are the head of the ask's one draft (`1. <answer>` per line
// answered, then what the answer field holds: detailing.js draftParts, checklistHead, checklistValues); the dialog keeps
// the fields (detail.js makeRows: one InputState a line, every change a new head through host.setHead) and hands them
// here (host.checkFields). A candidate's, a closed ask's and an archived record's rows are drawn with what their draft
// answers, in fields that take no typing. When the ask also has choices (a confirm's Yes and No, or options of its own),
// today's option chips follow the rows, as the stub drew them (a pick there writes the whole draft). Under the dialog's
// title the segments, one a line, filled when its field is (checklistSegments; detail.js BODY_HEADS). Not an engine
// file.
import { div } from "gpui-kit";
import { v_flex, h_flex, Input } from "gpui-base";
import { checklistOf, choicesOf } from "./listing.js";
import { readable, optionChips, icon } from "./views.js";
import { draftParts, checklistValues } from "./detailing.js";
import { CHECK_WORDS, checkRowName, checklistBarWords } from "./words.js";

// A row's field, as the board draws it: 220 px wide (layout, not text: it keeps its width under the text scale).
export const CHECK_FIELD_W = 220;

// The answers as the dialog shows them: one per line, "" for a line not answered, read from the head the dialog holds
// (host.answerHead: what the fields wrote), or, for a host without one, from the stored draft.
const valuesOf = (host, it) => checklistValues(it, typeof host?.answerHead === "function" ? host.answerHead(it) : draftParts(it, it.draft).head);

// The body's elements for an ask (an array, drawn in the body's column in order): `dt-checklist-<id>`, the box of rows
// (`dt-check-<id>-<i>`: its mark `-mark`, its line `dt-check-text-<id>-<i>`, its field `-field`), then the option chips
// when it has choices; none when it has no line. host: the dialog (detail.js Detail: answerHead(it), the head it holds;
// checkFields(it), the rows' InputStates when they take typing, else null); t: its theme; it: the ask; o.onLink: the
// dialog's link handler (detail.js openLink), so a path or a web link in a line opens on a click.
export function checklistBody(host, t, it, o = {}) {
  const lines = checklistOf(it);
  if (!lines.length) return [];
  const values = valuesOf(host, it);
  const got = typeof host?.checkFields === "function" ? host.checkFields(it) : null;
  const fields = Array.isArray(got) && got.length === lines.length ? got : null;
  // The next field to fill: the first empty one, while the rows take typing.
  const next = fields ? values.findIndex((v) => !v) : -1;
  const done = values.filter(Boolean).length;
  const box = v_flex().id(`dt-checklist-${it.id}`).w_full().rounded(8).border_1().border_color(t.border)
    .role("list").accessibility_label(checklistBarWords(done, lines.length))
    .children(lines.map((line, i) => row(t, it, i, line, values[i] ?? "", { field: fields ? fields[i] : null, next: i === next, onLink: o.onLink })));
  return choicesOf(it).options.length ? [box, optionChips(host, t, it)] : [box];
}

// One row (the board's): 14 px at the sides, 10 above and below, a 1 px line above all but the first; the mark in a
// 20 px column, the line, the field, 16 px apart. c: {field (an InputState, or null: drawn, not typed in), next (the
// accent outline), onLink}. A field that takes no typing shows the answer muted, cut to one line, its tooltip the
// answer whole.
function row(t, it, i, line, value, c) {
  const id = `dt-check-${it.id}-${i}`, filled = Boolean(value), word = filled ? CHECK_WORDS.filled : CHECK_WORDS.empty;
  const mark = div().id(`${id}-mark`).w(20).flex_none().flex().items_center().justify_center()
    .role("image").accessibility_label(word).tooltip(word)
    .child(filled ? icon("done", t.done) : div().size(8).rounded(4).border_1().border_color(t.dim));
  const frame = h_flex().id(`${id}-field`).w(CHECK_FIELD_W).flex_none().h(t.ts(30)).px(10).items_center().rounded(6).border_1()
    .border_color(c.next ? t.accent : t.border).bg(t.raised);
  const field = c.field
    ? frame.child(Input.new(c.field).flex_1().min_w(0).h_full().text_size(t.ts(14)).text_color(t.foreground))
    : frame.when(filled, (el) => el.tooltip(value)).child(div().flex_1().min_w(0).truncate().text_size(t.ts(14)).text_color(t.muted).child(value));
  return h_flex().id(id).w_full().px(14).py(10).gap(16).items_center()
    .when(i > 0, (el) => el.border_t(1).border_color(t.border))
    .role("list_item").accessibility_label(checkRowName(line, filled))
    .child(mark)
    .child(div().flex_1().min_w(0).child(readable(t, `dt-check-text-${it.id}-${i}`, line, { size: 14, onLink: c.onLink })))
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
