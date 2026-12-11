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
// that also has options keeps the stub's chips (body-checklist.js, views.js optionChips). Code in a card (2026-12-10,
// Detail.md 20.5): a label or a consequence that holds a code span is drawn as markdown with the dialog's link handler
// (views.js readable, o.onLink), so the span copies with a click as it does everywhere else in the dialog; one without
// is drawn as plain text, as before. Such a card's click picks only after CARD_CLICK_MS, through the dialog's timer
// (host.pickCardSoon), and not when a link of that card was clicked within that window before or after
// (host.cardLinked), so a click on its code copies and never picks, whichever handler Herdr runs first. Not an engine
// file.
import { div } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { isClosed, itemVerdict } from "./store.js";
import { choicesOf } from "./listing.js";
import { icon, readable } from "./views.js";
import { draftParts, leadsOf, FRAME } from "./detailing.js";
import { findCode, findPaths } from "./links.js";
import { CARD_WORDS, cardName } from "./words.js";

// How long a click on a card that holds a link waits before it picks (detail.js pickCardSoon), and the window around it
// in which a click on one of that card's links keeps it from picking: under what the eye tells from at once, and far
// longer than one click's handlers take to run one after the other.
export const CARD_CLICK_MS = 40;

// True when a text holds a code span the dialog's markdown makes a link: one that copies (links.js findCode) or one
// that is a path (findPaths, a whole code span), as views.js readable with an onLink draws it.
export function holdsCode(text) {
  const s = String(text ?? "");
  return s.includes("`") && (findCode(s).length > 0 || findPaths(s).some((h) => h.code));
}

// The body's elements for an ask (an array, drawn in the body's column in order): `dt-choice-<id>` holding its cards
// in rows (`dt-cards-<id>-<row>`), each card `dt-card-<id>-<i>` (i: the choice's place); none when it has no choices.
// host: the dialog (detail.js Detail: answerHead(it), the label picked now; pickChoice(it, label, cx), a click;
// pickCardSoon(it, label, key, cx) and cardLinked(key), a card with code); t: its theme; it: the ask; o.onLink: the
// dialog's link handler (detail.js openLink), as the checklist's. A host without answerHead reads the head from the
// draft; one without pickChoice gets cards that take no click; without o.onLink a card's code is plain text.
export function choiceBody(host, t, it, o = {}) {
  const { options, recommended } = choicesOf(it);
  if (!options.length) return [];
  const leads = leadsOf(it) ?? [];
  const pickable = !(isClosed(it) || Boolean(it.archiveFile) || itemVerdict(it).state === "unconfirmed") && typeof host?.pickChoice === "function";
  const head = typeof host?.answerHead === "function" ? host.answerHead(it) : draftParts(it, it.draft).head;
  const onLink = typeof o?.onLink === "function" ? o.onLink : null;
  const cards = options.map((label, i) => card(host, t, it, i, label, { leads: leads[i] ?? "", recommended: label === recommended, picked: Boolean(head) && label === head, pickable, onLink }));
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
// c: {leads, recommended, picked, pickable, onLink}.
// Code in it (holdsCode, with c.onLink): the label (`${id}-label`) or the consequence (`${id}-leads`) holds a
// readable (`${id}-label-md`, `${id}-leads-md`) at the same size and colour, whose link clicks go to c.onLink after
// host.cardLinked(id) has noted the moment; the label then takes the line's free width (flex_1, as the checklist's line
// does), so the star and the tick sit at the line's end. The card's click goes to host.pickCardSoon(it, label, id, cx),
// which picks after CARD_CLICK_MS unless a link of the card was clicked meanwhile; a host without it picks at once.
function card(host, t, it, i, label, c) {
  const id = `dt-card-${it.id}-${i}`;
  const codeLabel = Boolean(c.onLink) && holdsCode(label), codeLeads = Boolean(c.onLink) && Boolean(c.leads) && holdsCode(c.leads);
  const onLink = (url, cx) => { if (typeof host?.cardLinked === "function") host.cardLinked(id); c.onLink(url, cx); };
  const labelEl = codeLabel
    ? div().id(`${id}-label`).flex_1().min_w(0).font_semibold().child(readable(t, `${id}-label-md`, label, { size: 15, onLink }))
    : div().id(`${id}-label`).min_w(0).text_size(t.ts(15)).font_semibold().text_color(t.foreground).child(label);
  const line = h_flex().id(`${id}-head`).w_full().gap(5).items_start()
    .child(labelEl)
    .when(c.recommended, (el) => el.child(div().id(`${id}-star`).flex_none().h(t.ts(20)).flex().items_center().text_color(t.accent)
      .role("image").accessibility_label(CARD_WORDS.recommended).tooltip(CARD_WORDS.recommended).child(icon("star", t.accent))))
    .when(!codeLabel, (el) => el.child(div().flex_1().min_w(0)))
    .when(c.picked, (el) => el.child(div().id(`${id}-tick`).flex_none().size(18).rounded(9).bg(t.accent).flex().items_center().justify_center()
      .role("image").accessibility_label(CARD_WORDS.picked).tooltip(CARD_WORDS.picked).child(icon("done", t.accent_foreground, 12))));
  const soon = (codeLabel || codeLeads) && typeof host?.pickCardSoon === "function";
  return cell(v_flex().id(id)).gap(6).rounded(8)
    .border_color(c.picked ? t.accent : t.border).bg(c.picked ? t.selected : t.raised)
    .accessibility_label(cardName(label, c))
    .when(c.pickable, (el) => el.role("button").cursor_pointer().when(!c.picked, (x) => x.hover((s) => s.bg(t.hover)))
      .on_click((_e, cx) => { cx.stop_propagation(); if (soon) host.pickCardSoon(it, label, id, cx); else host.pickChoice(it, label, cx); }))
    .child(line)
    .when(Boolean(c.leads), (el) => el.child(codeLeads
      ? div().id(`${id}-leads`).w_full().min_w(0).child(readable(t, `${id}-leads-md`, c.leads, { size: 13, muted: true, onLink }))
      : div().id(`${id}-leads`).min_w(0).text_size(t.ts(13)).text_color(t.muted).child(c.leads)));
}
