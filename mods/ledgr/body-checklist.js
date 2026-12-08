// ledgr's ask dialog, the body of a checklist (2026-12-08, chartr P-0006; docs/design/Asks-UX.md 3; Detail.md 10.5):
// what an ask that holds several related needs shows between its quote line and its answer field. detail.js draws it
// when detailing.js bodyOf(it) is "checklist" (listing.js checklistOf has a line). This round a stub: the lines as a
// numbered list, always drawn whole (the agent's summary need not repeat them, docs/design/Asks.md 17, so they must
// never be out of sight), each line the agent's text (markdown, selectable, its links opening as the summary's do);
// then, when the ask also has choices (a confirm's Yes and No, or options of its own), today's option chips, so
// nothing the dialog offered before is lost. The rows and fields of Asks-UX.md 3 replace it here, in this file
// alone. Not an engine file.
import { div } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { checklistOf, choicesOf } from "./listing.js";
import { readable, optionChips } from "./views.js";

// The body's elements for an ask (an array, drawn in the body's column in order): `dt-checklist-<id>`, a row per line
// (`dt-check-<id>-<i>`: its number, dim, then the line), and the option chips when it has choices; none when it has
// no line. host: the dialog (detail.js Detail), t: its theme, it: the ask; o.onLink: the dialog's link handler
// (detail.js openLink), so a path or a web link in a line opens on a click.
export function checklistBody(host, t, it, o = {}) {
  const lines = checklistOf(it);
  if (!lines.length) return [];
  const list = v_flex().id(`dt-checklist-${it.id}`).w_full().gap(6).children(lines.map((line, i) => h_flex().id(`dt-check-${it.id}-${i}`).w_full().gap(8).items_start()
    .child(div().flex_none().min_w(t.ts(18)).text_size(t.ts(14)).text_color(t.dim).child(`${i + 1}.`))
    .child(div().flex_1().min_w(0).child(readable(t, `dt-check-text-${it.id}-${i}`, line, { size: 14, onLink: o.onLink })))));
  return choicesOf(it).options.length ? [list, optionChips(host, t, it)] : [list];
}
