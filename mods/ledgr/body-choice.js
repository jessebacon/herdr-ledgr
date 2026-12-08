// ledgr's ask dialog, the body of a choice (2026-12-08, chartr P-0006, then P-0007; docs/design/Asks-UX.md 3 part 3;
// Detail.md 13): what an ask whose answer is one of its options shows between its quote line and its answer field.
// detail.js draws it when detailing.js bodyOf(it) is "choice" (listing.js choicesOf has options: the ask's own, or Yes
// and No for a confirm that names none). The answers as cards, two side by side and more wrapping two to a row, in the
// choices' order: the option's label, under it what choosing it leads to (the store's `leadsTo`, detailing.js
// leadsOf; none, no second line), a star after the label on the one the agent recommends (its tooltip says so). A
// click picks the card (host.pickChoice): its label becomes the first line of the answer's draft and what the person
// types in the field below stays after it (detailing.js draftParts / draftJoin); a click on the picked card takes it
// back. The picked card is outlined in the accent colour, its background the selected one, with a small tick at its
// top right. A candidate's, a closed ask's and an archived record's cards are drawn and take no click. A checklist
// that also has options keeps the stub's chips (body-checklist.js, views.js optionChips). Not an engine file.
import { div } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { isClosed, itemVerdict } from "./store.js";
import { choicesOf } from "./listing.js";
import { icon } from "./views.js";
import { draftParts, leadsOf, FRAME } from "./detailing.js";
import { CARD_WORDS, cardName } from "./words.js";

// The body's elements for an ask (an array, drawn in the body's column in order): `dt-choice-<id>` holding its cards
// in rows (`dt-cards-<id>-<row>`), each card `dt-card-<id>-<i>` (i: the choice's place); none when it has no choices.
// host: the dialog (detail.js Detail: answerHead(it), the label picked now; pickChoice(it, label, cx), a click); t: its
// theme; it: the ask; o (unused here, the checklist's onLink) keeps the two bodies' signatures one. A host without
// answerHead reads the head from the draft; one without pickChoice gets cards that take no click.
export function choiceBody(host, t, it, o = {}) {
  const { options, recommended } = choicesOf(it);
  if (!options.length) return [];
  const leads = leadsOf(it) ?? [];
  const pickable = !(isClosed(it) || Boolean(it.archiveFile) || itemVerdict(it).state === "unconfirmed") && typeof host?.pickChoice === "function";
  const head = typeof host?.answerHead === "function" ? host.answerHead(it) : draftParts(it, it.draft).head;
  const cards = options.map((label, i) => card(host, t, it, i, label, { leads: leads[i] ?? "", recommended: label === recommended, picked: Boolean(head) && label === head, pickable }));
  const per = FRAME.cardsPerRow, rows = [];
  for (let r = 0; r * per < cards.length; r++) {
    const row = cards.slice(r * per, (r + 1) * per);
    // A last card alone keeps a card's width: an empty cell beside it, drawn by the same box as a card (cell).
    while (row.length < per) row.push(cell(div()).border_color(NO_LINE));
    rows.push(h_flex().id(`dt-cards-${it.id}-${r}`).w_full().gap(FRAME.cardsGap).items_stretch().children(row));
  }
  return [v_flex().id(`dt-choice-${it.id}`).w_full().gap(FRAME.cardsGap).children(rows)];
}

// A card's padding, its line's width (FRAME.cardPad counts both, both sides) and the empty cell's line: no colour.
const CARD_PAD = 14, NO_LINE = "#00000000";

// The box of every cell of a row (2026-12-08, chartr P-0015; Detail.md 15): a card, and the empty cell beside a last
// card alone. One box for both, so no cell can take more of a row than another: an equal share from a basis of 0
// (flex_1), never widened by what it holds (min_w(0): a long label wraps inside its card), the card's padding and its
// 1 px line. Before, the empty cell had neither, so a lone card kept its padding and line on top of its half and was
// drawn wider than the cards above it.
function cell(el) {
  return el.flex_1().min_w(0).p(CARD_PAD).border_1();
}

// One card (Asks-UX.md 3 part 3): raised, radius 8, padding 14, a 1 px line; its label at 15 px semibold, the star in
// accent after it when the agent recommends it, the tick (an 18 px accent disc holding a 12 px done mark in the
// accent's ink) at the right of that line when it is picked; under it at 13 px, muted, what choosing it leads to.
// Picked: the line in accent and the selected background (the line keeps its 1 px, so a pick moves nothing). Its
// accessible name says it whole (words.js cardName); pickable, it is a button whose click goes to host.pickChoice.
// c: {leads, recommended, picked, pickable}.
function card(host, t, it, i, label, c) {
  const id = `dt-card-${it.id}-${i}`;
  const line = h_flex().id(`${id}-head`).w_full().gap(5).items_start()
    .child(div().id(`${id}-label`).min_w(0).text_size(t.ts(15)).font_semibold().text_color(t.foreground).child(label))
    .when(c.recommended, (el) => el.child(div().id(`${id}-star`).flex_none().h(t.ts(20)).flex().items_center().text_color(t.accent)
      .role("image").accessibility_label(CARD_WORDS.recommended).tooltip(CARD_WORDS.recommended).child(icon("star", t.accent))))
    .child(div().flex_1().min_w(0))
    .when(c.picked, (el) => el.child(div().id(`${id}-tick`).flex_none().size(18).rounded(9).bg(t.accent).flex().items_center().justify_center()
      .role("image").accessibility_label(CARD_WORDS.picked).tooltip(CARD_WORDS.picked).child(icon("done", t.accent_foreground, 12))));
  return cell(v_flex().id(id)).gap(6).rounded(8)
    .border_color(c.picked ? t.accent : t.border).bg(c.picked ? t.selected : t.raised)
    .accessibility_label(cardName(label, c))
    .when(c.pickable, (el) => el.role("button").cursor_pointer().when(!c.picked, (x) => x.hover((s) => s.bg(t.hover)))
      .on_click((_e, cx) => { cx.stop_propagation(); host.pickChoice(it, label, cx); }))
    .child(line)
    .when(Boolean(c.leads), (el) => el.child(div().id(`${id}-leads`).min_w(0).text_size(t.ts(13)).text_color(t.muted).child(c.leads)));
}
