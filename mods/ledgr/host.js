// ledgr host (props {view: "host"}): a small block that is always on screen and hosts the writer
// (writer.js, role "host"): spool ingest, store.json, the chips. A panel block's copy starts only
// the first time it is shown, so without a host the writer would wait for the panel. Put it where
// it never hides: beside the status bar ({bar: "status"}), beside the tab bar ({bar: "tabs"}), beside
// Herdr 0.1.19's sheet tab bar ({bar: "sheet"}), or as a floating block. It shows "ledgr" and what is
// open across sessions (asks that count at extract.threshold plus parked questions; blocking in
// `blocked`, new in `accent`); a click, or `ledgr.toggle` from keys.json, shows or hides the panel
// (config.json ui.panel says where it is).
// props {view: "host", demo: true}: sample counts, no writer (for shots and checks).
// Its text follows ui.textScale (shared("ledgr.ui").textScale, which the writer publishes), its heights
// capped (BAR_H) so it stays inside the bar the installer gives it: 28 px beside the status bar or the tab
// bar. Beside a sheet tab bar the block is SHEET_HOST_W wide (96 px elsewhere) and the button is one of that
// bar's own panel buttons (28 px high, SHEET_BTN), in the 35 px band that bar keeps its controls in, at its
// 46 px row's bottom (SHEET_BAND), right-aligned and inset from the window's edge by SHEET_INSET. It learns
// its block's width (on_size_change) and, when "ledgr" plus the count would not fit, draws the icon and the
// count alone (sheetShowsWord). `ledgr.settings` with the panel hidden opens the settings dialog from here
// (the host holding the writer only; a shown panel opens it): config.js settingsOpening, which an overlay
// host (my-tabs.ledgr-settings) uses too, since a ledgr command reaches no ledgr copy there while the panel
// is hidden.
import { div, svg } from "gpui-kit";
import { h_flex } from "gpui-base";
import { theme, props, shared, settings, placement, openOverlay, closeOverlay } from "herdr";
import { Writer } from "./writer.js";
import { panelPlace, panelShown, togglePanel, textScaleOf, withScale, settingsOpening } from "./config.js";

const DEMO_CHIPS = { t21: { q: 2, a: 3, b: 1, st: "blocking" }, t27: { q: 1, a: 1, st: "seen" } };
// The tallest the button may grow with the text scale beside the status bar, the tab bar or floating: the host
// row is 28 px (setup/layout-blocks.json). The sheet bar's button is a fixed 28 (SHEET_BTN) in a taller band.
const BAR_H = 26;
// The sheet tab bar (Herdr 0.1.19's `sheet-tabs`, mods/sheet-tabs/main.js TAB_HEIGHT) draws no line under
// itself and keeps its buttons in a band this high, bottom-aligned in its 46 px row, each centred in the
// band (h(TAB_HEIGHT).self_end().items_center()). {bar: "sheet"} puts the host's button in the same band
// (2026-12-03), so its centre is theirs and not the row's.
const SHEET_BAND = 35;
// The block the installer gives the host beside a sheet tab bar (setup/layout-blocks.json host_beside_tabs;
// 96 px beside the other bars). What the button is laid out in until the block reports its own width.
const SHEET_HOST_W = 148;
// The space the button keeps from the window's right edge: sheet-tabs' own right padding (its `right`,
// 12 when the bar is not compact), which the host, the last block of the row, must keep too.
const SHEET_INSET = 12;
// The button in a sheet bar is one of that bar's panel buttons (sheet-tabs panelButton: h(28).px(9).gap(6)
// .rounded(7), text 12.5, icon 14). The height is the bar's control height and is not scaled with the text;
// the text is (t.ts(12.5)), as the rest of ledgr's.
const SHEET_BTN = { h: 28, px: 9, gap: 6, radius: 7, text: 12.5, icon: 14 };
// How wide the sheet button is drawn, in px, for the text scale, the count's text ("" for none) and with or
// without the word "ledgr". An estimate, because a script cannot measure text before drawing it, and it errs
// wide: a character is a share of its text size (a digit .6, a space .28, a letter .52, any other character,
// the ◆, .85; the count is semibold, 4 % wider), the count's pill has its 5 px padding each side
// (.px(5), 10.5 px text), and the button its 9 px padding each side and 6 px between its children
// (the icon 14 px, the word at 12.5 px, the pill). With "15 ◆ 176" at scale 1: 134.7 with the word,
// 96.2 without; at 1.6: 183.1 and 125.1; with no count and the word: 70.5.
const EM = { digit: 0.6, space: 0.28, letter: 0.52, other: 0.85, bold: 1.04 };
const emOf = (text) => {
  let w = 0;
  for (const c of String(text ?? "")) w += /[0-9]/.test(c) ? EM.digit : c === " " ? EM.space : /\p{L}/u.test(c) ? EM.letter : EM.other;
  return w;
};
export function sheetButtonWidth(scale, countText, withWord) {
  const sc = Number(scale) > 0 ? Number(scale) : 1;
  const parts = [SHEET_BTN.icon];
  if (withWord) parts.push(emOf("ledgr") * SHEET_BTN.text * sc);
  if (countText) parts.push(2 * 5 + emOf(countText) * 10.5 * sc * EM.bold);
  return 2 * SHEET_BTN.px + parts.reduce((a, b) => a + b, 0) + SHEET_BTN.gap * (parts.length - 1);
}
// Whether the sheet button shows the word "ledgr": always with no count (the word is all there is), else
// when the full button fits the block's width less SHEET_INSET. Too narrow, it is the icon and the count,
// which is as little as it draws (a very long count can still be wider than a very narrow block).
export function sheetShowsWord(scale, countText, blockWidth) {
  return !countText || sheetButtonWidth(scale, countText, true) <= blockWidth - SHEET_INSET;
}

export class Host {
  constructor(view, cx) {
    const p = props() ?? {};
    this.demo = p.demo === true;
    this.bar = p.bar ?? null;
    this.blockW = null;            // a sheet bar's block width, from on_size_change (SHEET_HOST_W before it)
    this.writer = null;
    this.note = null;
    if (this.demo) return;
    this.writer = new Writer("host");
    cx.spawn(async (cx) => {
      try { await this.writer.start(cx); }
      catch (e) { this.note = `writer: ${String(e?.message ?? e)}`; }
      cx.notify();
    });
    cx.timer.every(60000, (cx) => { try { this.writer?.tick(cx); } catch { /* the writer notes its own faults */ } });
  }

  command(c) {
    if (c === "toggle" || c === "toggle-ledgr") togglePanel(panelPlace());
    // The settings dialog when no panel is shown to open it (one host: the writer's); an open detail
    // dialog closes first (one dialog at a time, shared("ledgr.detail")).
    else if ((c === "settings" || c === "demo-settings") && this.writer?.holds?.() && panelShown(panelPlace()) !== true) {
      const o = settingsOpening(shared("ledgr.detail"), { demo: c === "demo-settings" });
      if (o.close) { try { closeOverlay(o.close); } catch { /* already gone */ } }
      openOverlay(o.spec);
    }
  }

  release() {
    try { this.writer?.release(); } catch { /* closing */ }
  }

  // The block's width, learned as sheet-tabs learns its row's: the root's on_size_change, kept, and a
  // redraw only when it changed. The report is in window px, so it is divided by settings().zoom, as
  // sheet-tabs does; under half a pixel of change is not one.
  noteWidth(width, cx) {
    const zoom = Number(settings()?.zoom);
    const w = Number(width) / (zoom > 0 ? zoom : 1);
    if (!Number.isFinite(w) || w <= 0 || Math.abs(w - (this.blockW ?? -1)) < 0.5) return;
    this.blockW = w;
    cx.notify();
  }

  totals() {
    const chips = this.demo ? DEMO_CHIPS : shared("ledgr.chips") ?? {};
    const out = { a: 0, b: 0, q: 0, loud: false, sessions: 0 };
    for (const c of Object.values(chips)) {
      if (!c || typeof c !== "object") continue;
      out.a += Number(c.a) || 0; out.b += Number(c.b) || 0; out.q += Number(c.q) || 0;
      if (c.st === "surfaced") out.loud = true;
      if (c.a || c.q) out.sessions++;
    }
    return out;
  }

  render(cx) {
    try { this.writer?.respond(cx); this.writer?.track(cx); } catch { /* ledgr only */ }
    // ui.textScale as the writer publishes it (this copy's writer's own config before the first publish).
    const t = withScale(theme(), textScaleOf({ ui: { textScale: shared("ledgr.ui")?.textScale ?? this.writer?.cfg?.ui?.textScale } }));
    const n = this.totals();
    const open = n.a + n.q;
    const on = panelShown(panelPlace()) === true;
    const floating = Boolean(placement());
    const tone = n.b ? t.blocked : n.loud ? t.accent : t.muted;
    // Beside a sheet tab bar: the chrome and no line (the sheet bar has none under it, so neither of the
    // two lines below applies), the button in the bar's own band. A floating host has no bar to sit
    // beside, whatever its props say (as with the lines of status and tabs).
    const sheet = !floating && this.bar === "sheet";
    const count = open > 0 ? (n.b ? `${n.b} ◆ ${open}` : String(open)) : "";
    // A sheet button too wide for its block loses the word (its tooltip says it all), not its place.
    const word = !sheet || sheetShowsWord(t.scale, count, this.blockW ?? SHEET_HOST_W);
    const tip = [`ledgr: ${n.a} ask${n.a === 1 ? "" : "s"} of you${n.b ? ` (${n.b} blocking)` : ""}, ${n.q} parked question${n.q === 1 ? "" : "s"}`,
      n.sessions > 1 ? ` across ${n.sessions} sessions` : "", " · click to show or hide the panel",
      this.note ? ` · ${this.note}` : ""].join("");
    return h_flex()
      .id("ledgr-host")
      .when(!floating, (el) => el.size_full().bg(t.chrome)
        .when(this.bar === "status", (x) => x.border_t(1).border_color(t.border))
        .when(this.bar === "tabs", (x) => x.border_b(1).border_color(t.border)))
      .when(!sheet, (el) => el.justify_center())
      .when(sheet, (el) => el.justify_end().pr(SHEET_INSET).on_size_change((size, cx) => this.noteWidth(size?.width, cx)))
      .items_center()
      .child(this.placed(sheet, h_flex()
        .id("ledgr-host-button")
        .h(sheet ? SHEET_BTN.h : Math.min(BAR_H, t.ts(floating ? 24 : 22)))
        .px(sheet ? SHEET_BTN.px : 7)
        .gap(sheet ? SHEET_BTN.gap : 5)
        .items_center()
        .rounded(sheet ? SHEET_BTN.radius : 6)
        .text_size(t.ts(sheet ? SHEET_BTN.text : 12))
        .when(sheet, (el) => el.flex_none())
        .cursor_pointer()
        .bg(on ? t.selected : t.chrome)
        .text_color(on ? t.foreground : t.muted)
        .hover((s) => s.bg(t.hover))
        .tooltip(tip)
        .on_click((_e, cx) => { togglePanel(panelPlace()); cx.notify(); })
        .child(svg("mods/ledgr/ledgr.svg").size(sheet ? SHEET_BTN.icon : 13).flex_none().text_color(open ? tone : t.dim))
        .when(word, (el) => el.child("ledgr"))
        .when(open > 0, (el) => el.child(div()
          .flex_none()
          .px(5)
          .h(Math.min(BAR_H - 6, t.ts(16)))
          .flex()
          .items_center()
          .rounded(4)
          .text_size(t.ts(10.5))
          .when(n.b > 0 || n.loud, (x) => x.font_semibold().bg(tone + "26"))
          .text_color(tone)
          .child(count)))));
  }

  // The button as it is, or (a sheet bar) in a SHEET_BAND-high band at the bottom of the row with the button
  // centred in the band, which is how sheet-tabs places its own controls; the root puts the band at the
  // right end of the block, inset from the window's edge.
  placed(sheet, button) {
    return sheet ? h_flex().h(SHEET_BAND).flex_none().self_end().items_center().child(button) : button;
  }
}
