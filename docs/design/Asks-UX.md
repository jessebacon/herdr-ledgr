# ledgr asks: the detail dialog and the sidebar, a proposal

Date: 2026-12-08. Status: a proposal. The data the boards need is built and merged (section 5, items 1 to 3) and the dialog's frame
is being built; the drawing of the dialog's bodies and all of the sidebar are not. Made on a design canvas private to the owner (no
link is given here); every name, ask and number on it is invented: a recipe-sharing site's release 2.4, turn 12, seven asks (A20,
A21, A24 to A28) and, once the agent follows the checklist rule, one more (A30). Builds on `Detail.md` (the list and the dialog as
built) and `Asks.md` (the asks' contract). The six boards, by their titles: Sidebar today; Sidebar proposed: the request first;
Sidebar variant: what blocks you first; Dialog today; Dialog proposed: a yes or no; Dialog proposed: a checklist.

Sizes are px as drawn on boards of 360 × 900 (the sidebar) and 960 × 700 (a dialog on its backdrop). The product sizes the dialog as
a share of the window (0.6 × 0.75 today), so only ratios carry over. Colours are the boards' token names: window `#1a1b26`, panel
`#1e2030`, dialog `#282a3e`, raised `#32354b`, raised-2 and line `#3b3f58`, text `#dfe3f5`, muted `#a9afcd`, dim `#9096b8`, accent
`#7aa2f7`, blocking `#f7768e` on blocking-bg `#47293a`, teal `#73daca`, yellow `#e0af68`, green `#9ece6a`, primary-bg `#dfe3f5`
with ink `#1a1b26`.

## 1. What today's UI costs

From the two "today" boards, which follow `panel.js`, `listing.js`, `detail.js` and `views.js`. The sidebar:

- A row spends about 130 of its 330 px on the glyph, the handle (`Ask 25`), one pill and the state word, so the request is cut
  after about 40 characters. The seven requests are 52 to 71 characters long; all seven end in an ellipsis.
- Every open row ends in the word "open" (teal; blocking on the blocking row): seven times a word the lane's name already says.
  A blocking ask's pill reads "blocking" in place of its kind, so A25 does not show that it is a `confirm`; the other six show theirs.
- A row answers nothing: its buttons are Done (on hover) and Paste answer (once a draft exists). The answer chips (the dialog's
  OPTIONS) exist only for a `decide`, so a `confirm` (A25, A27) has no quick answer, and Paste answer stays disabled until
  something is typed. The turn already ends with a sheet line: "Paste 0 answers", disabled, "type an answer or pick an option first".
- Seven asks of one turn are seven equal rows under "turn 12 · 7 asks"; only sort order and a marker colour put the blocking one
  first. The seven rows take 182 px (206 with the 4 px gaps).

The dialog (920 × 660):
- The header holds eleven things: ◆, "Ask 25", the pill, "confirm · turn 12 · declared by the agent (tool)", "open", the agent's
  pill, the session's name, "← prev", "1 of 7", "next →" and "Esc".
- The ask column (423 px, 46 % of the width) runs TEXT, WHAT TO DO, OPTIONS (drawn for a `decide` only, so not for A25), ANSWER,
  QUOTE and a foot line; THE MESSAGE fills the rest. The request is read in TEXT and again in WHAT TO DO's first sentence ("Say
  approve or hold."); the quoted sentence is on screen twice, in QUOTE and, marked, in the message.
- What ⌘Enter does is written three times: in the answer box's placeholder, in the 40-word hint under it, and in the footer's key
  strip. The footer is Done, Defer ▾, ⋯ and five key hints (Esc close, Tab next field, ⌘Enter paste the turn's answers, Enter
  newline, ⌘V attach an image).
- To say "approve" the person reads WHAT TO DO, types a word into a box of at least eight rows and presses ⌘Enter; nothing offers
  the answer. "← prev 1 of 7 next →" says where the person is and nothing about the other six.

## 2. The rule the owner set

On the first proposals (an answer-first dialog and a batch dialog, with section labels, a counter and a key strip) Jesse said:
"one pattern I'm noticing with AI agents that do design: it's very wordy". He named the dialog's header, where the paging is, the
footer and the title, and asked for visual elements in their place.

It became (revision 2): every word that a shape, a colour, a position or an icon can carry comes off the surface. What stays as
words: the ask (the title), the agent's own explanation, the answers, and what the person types. So: no section labels; no words for
paging, progress, closing or the secondary actions; no key-hint strip (one keycap sits inside the primary button); every icon-only
control is a real button whose accessible name and tooltip say the word, so nothing is lost, only moved off the surface; and, apart
from the ask's own content, a board carries fewer than ten words.

The limit he found at once: revision 2 stood a row of seven small marks in the header for the turn's asks (a disc for answered, a
ring for open, a diamond for the blocking one, a ring round the current one). He asked what they meant. A visual element that needs
explaining is worse than the words it replaced: a legend is words again, and a mark without one is a puzzle. Revision 3 drops the
marks and lists the asks in a rail, each with its request in words. The same test is still open for what revision 3 leaves to
colour and icons: the tile, the star and the footer's four icons (section 5).

## 3. The dialog, as proposed (revision 3)

One dialog for every ask: a rail on the left, the ask on the right, one footer under the ask. A yes or no, a decision and a
checklist are bodies in that one frame. Dialogs for pins, questions and branches are not drawn and stay as `Detail.md` has them.

**The frame.** 860 × 430, radius 10, dialog background, 1 px line, centred on the 960 × 700 backdrop; today's board is 920 × 660.
That is 93 % of the width, 65 % of the height and 61 % of the area. No header row across the dialog, no message column, no key strip.

**The rail** (248 px, background `#232538`, a 1 px line at its right, padding 16 10 12), top to bottom:

- A bar, 4 px high, radius 2, track raised, fill green at the share answered (43 % for 3 of 7 on the yes or no board, 40 % for 2 of
  5 on the checklist board). No label; its accessible name is "3 of 7 answered".
- 12 px under it, one entry per ask of the turn, the blocking one first: 34 px high, radius 6, 2 px apart; a 16 px mark
  and the request at 13 px, cut with an ellipsis. No handle and no number; each entry is a button whose tooltip names the ask
  ("... (A25, blocking, answered, current)"). Answered: a green `done` tick, text muted. Open: an 8 px ring (1.5 px dim), text
  `text`. Current: background raised, text weight 500, and its own mark (a tick if answered, an 8 px teal disc if open).
- Pinned at the bottom, the board's one primary button: full width, 30 px, primary-bg, the `paste` icon, "Paste 3" (the number of
  asks answered; "Paste 2" on the checklist board) and a keycap, `⌘↵` (16 px high, 1 px border at 35 % opacity, radius 4, 10.5 px).
  Its tooltip is "Paste 3 answers (⌘Enter)".

**The ask's header** (padding 20 24 0), one row:

- The kind tile, 28 × 28, radius 7, a 16 px glyph. Its colour is the level: blocking is `blocking` on blocking-bg, needed is teal
  on raised. Its glyph is the kind: a circle with a question mark for a yes or no (`confirm`), a tray for `provide`, a fork for
  `decide` (defined, not drawn). Its tooltip says both: "Blocking: a yes or no (A25, turn 12)", "Needed, provide".
- The title: the ask's text, 18 / 24, weight 600, up to two lines, aligned to the tile's first line.
- Close: an icon button, 24 × 24, no border, muted, tooltip "Close (Esc)".

On the checklist board a bar of segments sits under the title: one 28 × 4 segment per item, radius 2, 4 px apart, green when its
field is filled, raised when empty (2 of 4); it stands where "2 of 4" would be.

**The body for a yes or no or a decision** (the yes or no board), 14 px under the header, each part 12 to 16 px under the last:

1. The agent's explanation, no label, 14 / 21 muted. On the board it is A25's summary without its first sentence (the title says
   it) and without its two consequences (the cards carry them): why the change grew, and that the agent recommends approving.
2. The agent's quote in one line: a 32 px row, raised, radius 6, a `quote` icon in accent, the sentence at 13 px cut with an
   ellipsis, and at the right a `chevron-down` button (24 × 24, tooltip "Show the whole reply"). It replaces today's QUOTE section
   and the message column.
3. The answers as cards, two equal columns 12 px apart, one per option (A25: Approve, Hold). A card is raised, radius 8, padding
   14, 1 px line: the option's label at 15 px, weight 600, and under it at 13 px muted its consequence ("Merges it. 2.4 ships with
   it." / "Parks it. 2.4 ships with the old index."). The recommended option carries a `star` in accent after its label (tooltip
   "Recommended by the agent"). The picked card is raised-2 with a 1 px accent outline and, at its top right, an 18 px accent disc
   holding a `done` tick at 12 px in `#1a1b26`. Cards are toggle buttons. Only a two-option ask is drawn.
4. The field "Add to your answer": 36 px high, raised, 1 px line, radius 6; a `note` icon in dim at its left, the words as an
   overlay (muted, 14 px), and an `attach` button at its right (28 × 28, tooltip "Attach an image"). What is typed here is pasted
   with the answer: the chosen option first, then the typed words, then any image (as an attachment line is today). It is not
   called "note", because in ledgr a note is a pin's private line and one word should not mean both.

**The body for a checklist** (the checklist board), 20 px under the header: an outlined box (1 px line, radius 8) of rows 1 px
apart. A row is a grid of 20 px, the item and 220 px, 16 px apart, padding 10 14: a mark (a green `done` tick when its field is
filled, an 8 px dim ring when empty), the item at 14 px, and a field 220 × 30 (raised, 1 px line, radius 6, no placeholder). Rows 1
and 2 hold "41 GB" and "22.3"; the next field to fill has a 1 px accent outline. No "2 of 4" is written. Under the box, 16 px
down, the same "Add to your answer" field.

**The footer** (padding 12 24, a 1 px line above), the same on both boards. At the left, four icon buttons 30 × 30, radius 6, 1 px
line, icon muted, 8 px apart: done, defer, not needed, ask about this (today's Done, Defer, Not needed and Ask about this, the last
two from ⋯ today). At the right, `chevron-left` and `chevron-right`, the same buttons: the previous and next ask (the previous is
drawn disabled, at half opacity, on the first ask). Each has the word as its accessible name and tooltip. Surface words apart
from the ask's content, the answers and what is typed: "Add to your answer" and "Paste 3" (or "Paste 2").

**The icon set.** All 16 × 16, `viewBox="0 0 16 16"`, `fill="none"`, `stroke="currentColor"`, `stroke-width="1.5"`, round caps and
joins, coloured by their parent's `color`. Markup inside the `<svg>`:

| Name | Stands for | Used for | Markup |
|---|---|---|---|
| chevron-left | previous | footer | `<path d="M10 3.5L5.5 8 10 12.5"/>` |
| chevron-right | next | footer | `<path d="M6 3.5L10.5 8 6 12.5"/>` |
| chevron-down | show more | the quote row | `<path d="M3.5 6L8 10.5 12.5 6"/>` |
| close | close the dialog | ask header | `<path d="M4 4l8 8M12 4l-8 8"/>` |
| done | answered, filled, done | rail, checklist, picked card, footer | `<path d="M3.5 8.5l3 3 6-7"/>` |
| defer | defer | footer | `<circle cx="8" cy="8" r="5.5"/><path d="M8 5v3l2 1.5"/>` |
| not-needed | not needed | footer | `<circle cx="8" cy="8" r="5.5"/><path d="M4.2 11.8l7.6-7.6"/>` |
| ask-about | ask about this | footer | `<path d="M2.5 3.5h11v7h-6l-3 2.5v-2.5h-2z"/><path d="M6.7 6.2a1.3 1.3 0 1 1 1.9 1.1c-.4.3-.6.5-.6.9"/><path d="M8 9.4v.1"/>` |
| paste | paste the answers | primary button | `<path d="M3.5 3.5v4a2 2 0 0 0 2 2h7"/><path d="M9.5 6.5l3 3-3 3"/>` |
| quote | the agent's own words | quote row | `<path d="M3.5 10c0-2.6 1-4.2 3-5.2M9 10c0-2.6 1-4.2 3-5.2"/>` |
| note | the field for typed words | answer field | `<path d="M3 13l.6-2.8L10.9 3a1.2 1.2 0 0 1 1.7 0l.4.4a1.2 1.2 0 0 1 0 1.7L5.8 12.4z"/>` |
| attach | attach an image | answer field | `<path d="M11.5 7.5l-4 4a2.1 2.1 0 0 1-3-3l5-5a1.4 1.4 0 0 1 2 2l-5 5a.7.7 0 0 1-1-1l4.2-4.2"/>` |
| star | the agent recommends it | a card | `<path d="M8 2.5l1.7 3.4 3.8.6-2.7 2.7.6 3.8L8 11.2l-3.4 1.8.6-3.8L2.5 6.5l3.8-.6z"/>` |
| kind-confirm | a yes or no | tile | `<circle cx="8" cy="8" r="5.5"/><path d="M6.5 6.4a1.6 1.6 0 1 1 2.4 1.4c-.6.3-.9.7-.9 1.2"/><path d="M8 10.9v.1"/>` |
| kind-decide | a choice | tile (not drawn) | `<path d="M8 13.5V8.5"/><path d="M8 8.5C8 6 5 6 5 3M8 8.5C8 6 11 6 11 3"/>` |
| kind-provide | something to give | tile | `<path d="M2.5 9.5l2-5.5h7l2 5.5v3h-11z"/><path d="M2.5 9.5h3l.8 1.5h3.4l.8-1.5h3"/>` |

`kind-confirm` is the glyph the yes or no board draws; the working spec drew a tick in the circle, and the board is followed. The
set has glyphs for three of the five kinds (`do` and `review` have none).

## 4. The sidebar, as proposed (revision 2)

Revision 1 had a quiet meta line under each request (the kind word, the handle, "drafted"), count chips with words, "Answer all",
an "Answer" link on a free ask, "2 of 7 answered" beside "Paste answers", "More: 1 unconfirmed · 3 closed" and, on the variant, two
section labels. Revision 2 applies the dialog's rule (section 2): fewer words, and no mark that needs explaining. So it invents no
mark. It reuses today's level markers (the diamond and the disc) and the dialog boards' tick, progress bar, segmented bar, star and
Paste button with its keycap. A first draft of the spec put a small kind tile on every row; the drawer stopped, because the dialog
boards teach only two kind glyphs and none exists for `do`, and five kinds would be five glyphs to learn, a legend. So there is no
kind tile: the kind and the handle are in the marker's tooltip. The threshold menu is on neither board: the proposal is that it
lives in Settings, behind the header's gear (today it is a text menu on the panel; the settings dialog has a Threshold row already).
One request on the request-first board (A24, 137 characters) is lengthened to show a request cut at two lines. The board cuts it
with the browser's line clamp; Herdr has none (`BUILD-NOTES-detail.md` 22.4), so a build caps the height and draws the ellipsis itself.

Both boards are 360 × 900 and share these parts:

- The header, 42 px, as today and not part of the proposal: `ledgr`, the agent's pill with the session's name, `hold`, `turn 12`, the
  gear (tooltip "Settings"). PINS and YOUR QUESTIONS are closed 24 px lines ("1 pin", "1 open"), as today.
- **The markers.** A 14 px column at the row's left holds today's level marker at 11 px, on the request's first line: ◆ in `blocking`,
  ● in teal. Its tooltip says level, kind and handle: "Blocking: a yes or no (A25)", "Needed: a choice (A21)", "Needed: something
  to give (A24)", "Needed: something to do (A26)". A 14 px column at the right holds, on an answered ask, the `done` tick at 14 px in
  green, tooltip "Answered, not pasted yet". An option's star is 10 px, accent, after its label, tooltip "Recommended by the agent".
- **The paste block**, 8 px under the last ask, padding 8 12, 8 px between its two parts: a bar (4 px, radius 2, track raised, green
  fill, accessible name and tooltip "2 of 7 answered") and under it the Paste button, 30 px, full width, the `paste` icon, "Paste 2" and
  the keycap `⌘↵`, tooltip "Paste 2 answers (⌘Enter)". These are the words on the block.
- **The quiet line**, pinned at the bottom, 32 px, a 1 px line above: "1 unconfirmed · 3 closed" in dim and a `chevron-right` at the
  right. It stands in place of today's three footer folds and `unconfirmed (1)`. These words stay: they are states the person must be
  able to name, and no mark says them.

**Sidebar proposed: the request first.** Under the shared lines, from the top:

- ASKED OF YOU (a 26 px line) and, after the label, two count pills with a number only: `1` in `blocking` on blocking-bg and `6` in teal
  on raised, 18 px high, padding 0 6, radius 4, 11 px; tooltips "1 blocking" and "6 needed". No threshold glyph. Under it "turn 12" on a
  24 px line, 11 px dim (the header says it too, as today).
- Seven asks, blocking first (A25, A20, A21, A24, A26, A27, A28). A row has padding 8 0, a 1 px line above, and a grid of 14 px, the
  request and 14 px, 10 px apart, aligned to the top. The request is 13 / 18, weight 600 for the blocking one, and at most two lines.
  On a row with no chips the whole row is the button; on the others the request is. A24's row carries its whole request as its tooltip.
- Under the request, 6 px down, for an ask with a closed answer, its chips: 24 px high, min width 48, padding 0 10, 11.5 px, raised,
  1 px line, radius 6, text muted, 6 px apart across and 4 px down; a picked chip is raised-2 with a 1 px accent outline and text colour
  `text`. The recommended option comes first, with its star. A25: Approve (starred), Hold. A21: Reassign to the editor (starred, picked),
  Keep as drafts, Delete after 30 days. A27: Yes (picked), No, no star. A28: Hash it (starred), Keep it, Drop it. A21 and A27 carry the
  tick. A20, A24 and A26 have a free answer: no chips and nothing in their place.
- The paste block with its bar at 29 % (2 of 7) and the primary button; the quiet line.

**Sidebar variant: what blocks you first.** The turn after the agent followed the checklist rule: five asks (A25, A30, A21, A27, A28),
A20, A24 and A26 having become the checklist ask A30 ("Before 2.4 ships: four things I need from the live server"). ASKED OF YOU is a
bare 26 px line, with no pills and no turn line, and the two section labels of revision 1 are gone: position and the card say it.

- A25 is a card, 6 px under the line: raised, a 1 px outline in `blocking` at 40 % opacity, radius 8, padding 12, 12 px between its parts.
  The diamond and the request (13 / 18, weight 600, two lines); the marker's tooltip adds "the agent stopped at turn 12". Nothing else:
  the two answer buttons it had (Approve, Hold) went on the owner's word (section 7), and a click on the card opens the dialog.
- 12 px under the card, four one-line rows (padding 7 12, a 1 px line between): the disc, the request cut with an ellipsis (a single
  line, so this one is a plain ellipsis), and the tick column. A30 comes first and has a second line, 6 px under its request: four 16 × 4
  segments, radius 2, 4 px apart, all raised, tooltip "0 of 4 filled". Then A21, A27 (ticked) and A28. No row has a handle, a kind
  word or chips: a click opens the dialog. Nothing is answered in the list, and A27's answer shows as its tick alone.
- The paste block with its bar at 20 % (1 of 5) and the board's one primary button, "Paste 1"; the quiet line.

**What they cost.** Estimated from the markup; nothing was rendered, and text widths are guessed from character counts. The
request-first board's seven rows take about 520 px where today's take 182 (206 with gaps) and revision 1's took about 650. With the
header, the lane lines, the paste block and the quiet line its content is about 778 of 900 px, leaving about 120. The variant's five
asks take about 245 px (the card about 102, the rows about 141), and its content is about 494 of 900. Rows of two lines with chips
reverse part of the 2026-11-10 decision "one line per item" (`Detail.md` section 0): the list stops being a scan list in return for
answers given in place. The variant reverses less: one line per row but for the card and A30's bar, with only the blocking ask
answered in place. A chip does what the `pick` command does today, post the option as the ask's draft; nothing new reaches the store.

## 5. What it needs that the product does not have

1. **An option's consequence.** An option is a label today (`options` on `declare_asks` is a list of strings), so the card's second
   line has no source. Proposed: an option may be a label alone or a label with a one-line consequence. `recommended` is already a
   field of a declared item and gives the star. The agent's summary then stops carrying "If you approve ... If you hold ...",
   which is where A25's consequences live today. Built by c052e23 (`Asks.md` 16).
2. **A checklist as structured parts.** Today it is a numbered list in the free markdown of the summary (`Asks.md` 15), so the
   dialog cannot draw rows, fields, ticks and segments without parsing prose, and a parse is a guess. Prefer a field on
   `declare_asks` items: an ordered list of items, one line each. Not designed: where a half-filled checklist's answers live (an ask
   has one draft string today) and how the answer sheet lays one out. A checklist only in a summary stays as today. Built by 4f552c7
   (`Asks.md` 17).
3. **A default yes and no for a `confirm` with no options.** A27 has none, so today it has no chip. A `confirm` with no `options`
   is drawn with Yes and No (as the sidebar board does for A27), pasted as that word, with no star. Built by 3ec8135 (`listing.js`
   `choicesOf`).
4. **Whether Herdr's overlay can size to its content.** Unchecked. The dialog's 430 px suits a yes or no; a six-row checklist or a
   long explanation is taller, and `openOverlay` takes shares of the window today. If a size cannot follow the content, one share
   is chosen for the tallest body and a yes or no sits in more room than drawn. Probe P2's first round (`BUILD-NOTES-detail.md` 22)
   read the answers and saw nothing drawn: a dialog takes pixels as well as shares, nothing resizes an open one, and whether one
   given no height follows its content is not tried.
5. **Whether the four footer icons read without their tooltips.** Not tested; nor the tile's colour and glyph, nor the star. Also
   unchecked: whether a mod can draw these shapes or only Herdr's own named icons. Probe P2's first round read that a mod can draw its
   own stroked icon files and give any button a tooltip, and saw nothing drawn.

## 6. Considered and not taken

- **Free-text answers typed in the sidebar.** 330 px is too narrow for a text box with an attach control, and a row that grows a box
  reflows the list under the person's hands. The sidebar answers what is closed (chips); a free answer opens the dialog.
- **Dropping handles.** The agent, the answer sheet (`[A3]` refs, `A3:` lines) and the landing parser all name asks by them. The
  boards move the handle to a tooltip (the sidebar's marker, the rail, the tile) and keep it.
- **The row of dots as a pager** (the dialog's revision 2 marks). Jesse could not read it. The rail says the same, in words, and needs no legend.
- **Keeping one-line rows and moving the handle to the right.** It gains about 15 characters; a yes or no still needs the dialog.

## 7. Open

- What the owner chose (2026-12-08). The order: "As recommended: dialog first", the sidebar after its boards had the "fewer
  words" pass. The sidebar, once he had the revision 2 boards on his canvas: "What blocks you first is where I'm leaning
  because lately, I've been instinctively using the sidebar list to 'orient' myself and then I always open the details pane
  because the amount of context necessary for me to make a decision usually requires a larger amount of screen real estate".
  So the list is for orienting and the dialog for deciding. The lead's reading of what follows: nothing is answered in the
  list, so the variant's card loses its two answer buttons and a click on it opens the dialog, the piece that put answer
  chips in a row is dropped, and the threshold menu moves to Settings. Asked, he answered "that sounds good for now", and
  the variant board is redrawn so. He named no mark on the boards as unreadable. What the build keeps that the board
  does not show: the turn groups (the answer sheet is one turn's, so the card and the rows sit inside their turn's group,
  the newest open), and today's rows inside the quiet folds.
- One state the lead chose and has not seen drawn: with an answer picked, the rail's current entry shows a tick while still raised.
  The yes or no board's markup contains it (A25, Approve picked, counted in the 3 of 7).
- Seen on the boards, not decided:
  - "Add to your answer" is one line (36 px). Today's box is at least eight rows and takes line breaks, and an ask with no options
    and no checklist (A20, A26) would have only this field.
  - What the quote row's chevron opens is not drawn. The message column (the passage marked) goes, and so do Go to anchor, the
    Copy buttons and the per-ask Paste answer button; no icon stands for any of them.
  - The rail does not mark blocking; only the sort order and the tile do (the dialog's revision 2 red diamond went with the marks).
  - Defer is a menu today ("Defer ▾"); the footer's icon is one button. "Declared by the agent" is on no surface now.
  - The sidebar: an answered row keeps the normal text colour and only gains the tick (the dialog's rail also dims it). The
    request-first board answers nothing for a free ask in the row (A20, A24, A26: a click opens the dialog). `listing.js` `choicesOf`
    now exists (a confirm with no options has Yes and No), so the chips have their source.
