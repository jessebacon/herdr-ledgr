// ledgr's ask dialog, the body of a choice (2026-12-08, chartr P-0006; docs/design/Asks-UX.md 3; Detail.md 10.5):
// what an ask whose answer is one of its options shows between its quote line and its answer field. detail.js
// draws it when detailing.js bodyOf(it) is "choice" (listing.js choicesOf has options: the ask's own, or Yes and No
// for a confirm that names none). This round a stub: today's option chips (views.js optionChips: a click makes the
// option the answer's draft; a candidate's and an archived record's are shown, never picked), with no section label.
// The cards of Asks-UX.md 3 part 3 replace it here, in this file alone. Not an engine file.
import { v_flex } from "gpui-base";
import { choicesOf } from "./listing.js";
import { optionChips } from "./views.js";

// The body's elements for an ask (an array, drawn in the body's column in order): `dt-choice-<id>` holding its
// choices; none when it has none. host: the dialog (detail.js Detail), t: its theme, it: the ask; o (unused here,
// the checklist's onLink) keeps the two bodies' signatures one.
export function choiceBody(host, t, it, o = {}) {
  if (!choicesOf(it).options.length) return [];
  return [v_flex().id(`dt-choice-${it.id}`).w_full().gap(8).child(optionChips(host, t, it))];
}
