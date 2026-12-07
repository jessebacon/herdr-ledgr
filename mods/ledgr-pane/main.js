// A pane's header, for layouts that frame their panes:
//   { "tab": "active", "pane": { "header": { "content": { "mod": "ledgr-pane" } } } }
//   { "tab": "active", "pane": { "header": { "content": { "mod": "ledgr-pane" }, "program_background": true, "height": 32 } } }
// Shows the program's icon (the app's program table), the agent's name or
// the terminal's title, the folder, and the agent's status; buttons split, zoom and close
// this pane. Props from the app: { pane, terminal }. Click: focus the pane.
//
// ledgr-pane: a clone of two of Herdr's shipped pane headers as of 0.1.19, `pane` (the card) and
// `sheet-pane` (the sheet), plus the ledgr chip (ledgr spec 6.5). Optional: ledgr works without it.
// It only reads shared state and runs no writer.
// One mod, two looks, chosen from the layout's own header declaration (2026-12-03): paneFrame(layout())
// .header.program_background === true draws sheet-pane's header (no fill and no border of its own, ink
// chosen to contrast with the program's colour when Herdr reports one, the zoomed pill, folder · branch),
// anything else draws pane's (a filled card, its divider on the terminal-facing edge). The layout is read
// and not p.program_background because that field is null on the normal screen even when the header opted
// in, and the sheet look has to apply there too (its ink is then the theme's). ledgr's installer swaps only
// the header's `content.mod` to ledgr-pane, so a 0.1.19 layout keeps its own program_background and height.
// Older Herdr: p.name, p.branch and p.program_background are undefined and the layout may have no pane
// frame; the card look then draws as 0.1.13's did.
// The chip reads shared("ledgr.chips")[terminal] = { s, q, a, st, t, ag, b, o, w }, written only by
// the ledgr writer: hidden with nothing open; "blocking" (`blocked` colour, "1 blocking · 2 asks")
// while an ask the agent stopped on is open (`b` of the `a` asks), also while the agent works (`w`:
// the header's own spinner shows beside it, and the chip does not pulse); "collecting" (dim "? 2")
// while the agent works and questions were parked this turn; "surfaced" (accent "2 parked ·
// 3 asks") after a turn ends with something new; "seen" (muted "? 2 · 3"). `a` leaves out asks below
// ledgr's extract.threshold (suggestions). `p` (a turn number) means the asks
// of that turn are being extracted: a small native spinner shows until they land (or 30 s).
// When the chip turns loud (surfaced or blocking, or a later turn ends loud) it pulses once: a
// halo under it fades out over ~0.9 s, natively. The pulse fires on that transition only (the
// previous chip is kept per pane); shared("ledgr.ui").animations false (ledgr's ui.animations)
// turns the pulse and the spinner's motion off. No toast, no sound, no periodic timers.
// shared("ledgr.ui").textScale (ledgr's ui.textScale, 0.8 to 1.6) scales the chip's text, and its height up
// to CHIP_H so it stays inside the 30 px header (the sheet's is 32); the header's own text (Herdr's pane
// header, either look) keeps its size. The chip draws with the look's colours: in the sheet look over a
// program's colour that is the contrast ink for every state (programInk), so blocking and surfaced differ by
// their words, not their hue.
// Click: show the ledgr panel on that session (where the panel is: shared("ledgr.ui").panel, from
// ledgr's config.json ui.panel; default the `panel` column's `panel-body` stack, child `ledgr`).
// `herdr-app do ledgr-pane.demo-chip:<surfaced|blocking|blocking-working|seen|collecting|off>` draws that chip state on
// every shown header (a scripted look at the states and the pulse; nothing is read or published).

import { View, div, svg, image } from "gpui-kit";
import { h_flex } from "gpui-base";
import { panes, props, run, theme, home, shared, setShared, nextCommand, layout } from "herdr";

// Match the first visible tab frame, including the active child of a stack (Herdr's pane, 0.1.19).
function paneFrame(node) {
  if (!node || node.hidden) return null;
  if (node.content?.tab && node.content.pane) return node.content.pane;
  let children = node.children ?? [];
  if (node.type === "stack") {
    const visible = children.filter(child => !child.hidden);
    children = [visible.find(child => child.id === node.active) ?? visible[0]];
  }
  for (const child of children) {
    const frame = paneFrame(child);
    if (frame) return frame;
  }
  return null;
}

// The ink for a header drawn over the program's own colour (Herdr's sheet-pane, 0.1.19).
function programInk(theme, background) {
  const rgb = [1, 3, 5].map(i => parseInt(background.slice(i, i + 2), 16));
  const linear = channel => {
    const srgb = channel / 255;
    return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  };
  const light = 0.2126 * linear(rgb[0]) + 0.7152 * linear(rgb[1]) + 0.0722 * linear(rgb[2]);
  const black = (light + 0.05) / 0.05;
  const white = 1.05 / (light + 0.05);
  const ink = black >= white ? 0 : 255;
  const mix = weight => "#" + rgb.map(channel =>
    Math.round(channel + (ink - channel) * weight).toString(16).padStart(2, "0")
  ).join("");
  const foreground = mix(1);
  return {
    ...theme, foreground, muted: foreground, dim: mix(0.78), hover: mix(0.12),
    accent: foreground, working: foreground, blocked: foreground, done: foreground,
  };
}

function icon(p, size, color) {
  if (!p?.icon) return null;
  return p.tint ? svg(p.icon).size(size).flex_none().text_color(color) : image(p.icon).w(size).h(size).flex_none();
}

function folder(cwd) {
  if (!cwd) return "";
  const h = home();
  return cwd === h ? "~" : cwd.startsWith(h + "/") ? "~" + cwd.slice(h.length) : cwd;
}

// true: panes show the four chip states in turn, with sample counts (for checks and shots).
const DEMO_CHIPS = false;
const DEMO_STATES = [{ q: 2, a: 3, st: "surfaced" }, { q: 2, a: 0, st: "collecting" }, { q: 1, a: 3, b: 1, st: "blocking" }, { q: 1, a: 2, st: "seen", p: 18 }, null];

function ledgrChip(p) {
  if (DEMO_CHIPS) {
    const i = panes().findIndex((x) => x.pane === p.pane);
    const d = DEMO_STATES[(i < 0 ? 0 : i) % DEMO_STATES.length];
    return d ? { s: "demo", t: 17, ag: "claude", ...d } : null;
  }
  const c = p?.terminal ? shared("ledgr.chips")?.[p.terminal] : null;
  return c && (c.q || c.a || c.p != null) ? c : null;
}

// ledgr's text scale for the chip (ledgr's config.js textScaleOf and scaleText: a mod cannot import another
// mod's files): shared("ledgr.ui").textScale clamped to 0.8-1.6, else 1; a size rounded to a half pixel.
const CHIP_H = 26;
function chipScale() {
  const v = Number(shared("ledgr.ui")?.textScale);
  return Number.isFinite(v) && v > 0 ? Math.min(1.6, Math.max(0.8, v)) : 1;
}
const sz = (n, s) => Math.round(n * s * 2) / 2;

// How the asks arrived (the chip's `o`), the words the ledgr panel uses (mods/ledgr/words.js originWords).
const ORIGIN = { tool: "declared by the agent (tool)", extract_block: "declared by the agent", extract_model: "found by the extractor" };
const loud = (c) => Boolean(c) && (c.st === "surfaced" || (c.st === "blocking" && c.b > 0));

// Where ledgr's panel lives (ledgr's config.js panelPlace; a mod cannot import another mod's files).
function showLedgrPanel() {
  const p = shared("ledgr.ui")?.panel ?? {};
  const column = typeof p.column === "string" && p.column ? p.column : "panel";
  const stack = p.stack === null ? null : typeof p.stack === "string" && p.stack ? p.stack : "panel-body";
  const child = typeof p.child === "string" && p.child ? p.child : "ledgr";
  if (stack) run("layout.select", { stack, child });
  run("layout.show", { id: column });
}

export default class Pane extends View {
  init(_props, cx) {
    this.hovered = false; this.lastChip = undefined; this.pulse = null; this.demoChip = null;
    cx.spawn(async (cx) => { for (;;) { const c = await nextCommand(); this.command(c); cx.notify(); } });
  }

  command(c) {
    if (!String(c).startsWith("demo-chip:")) return;
    const arg = String(c).slice("demo-chip:".length);
    const w = arg === "blocking-working", st = w ? "blocking" : arg;
    this.demoChip = st === "off" ? null
      : { s: "demo", q: 1, a: st === "blocking" ? 3 : 2, ...(st === "blocking" ? { b: 1 } : {}), st, t: (this.demoChip?.t ?? 17) + 1, ag: "claude", ...(w ? { w: 1 } : {}) };
  }

  // The chip's one pulse: compares this render's chip with the last one this pane drew. Quiet to
  // loud, or loud again for a later turn, starts it; the second frame (16 ms later) sets the halo's
  // target, and the transition does the rest without the script. A working chip (`w`) stays loud
  // without pulsing (a prompt does not end a turn); the turn ending loud pulses as before.
  pulseFor(c, cx) {
    const prev = this.lastChip;
    this.lastChip = c ? { st: c.st, t: c.t ?? 0, b: c.b ?? 0, w: Boolean(c.w) } : null;
    if (prev === undefined || shared("ledgr.ui")?.animations === false) return;
    if (loud(c) && !c.w && (!loud(prev) || prev.w || (c.t ?? 0) > prev.t)) {
      const p = this.pulse = { at: Date.now(), phase: 0, color: c.st === "blocking" ? "blocked" : "accent" };
      cx.timer.after(16, (cx) => { if (this.pulse === p) { p.phase = 1; cx.notify(); } });
    }
  }

  button(t, id, icon, command, args) {
    return div()
      .id(id)
      .p(3)
      .rounded(4)
      .text_color(t.dim)
      .hover((s) => s.bg(t.hover).text_color(t.foreground))
      .on_click((_e, cx) => {
        cx.stop_propagation();
        run(command, args);
      })
      .child(svg(`mods/ledgr-pane/${icon}.svg`).size(14));
  }

  chip(t, c, pane) {
    const motion = shared("ledgr.ui")?.animations !== false;
    const z = chipScale();
    const pu = this.pulse && Date.now() - this.pulse.at < 1200 ? this.pulse : null;
    const surfaced = c.st === "surfaced", collecting = c.st === "collecting", blocking = c.st === "blocking" && c.b > 0;
    const pending = c.p != null;
    const more = (c.a ?? 0) - (c.b ?? 0);
    const label = !c.q && !c.a ? "asks" : blocking
      ? [`${c.b} blocking`, more ? `${more} ask${more === 1 ? "" : "s"}` : null, c.q ? `${c.q} parked` : null].filter(Boolean).join(" · ")
      : surfaced
      ? [c.q ? `${c.q} parked` : null, c.a ? `${c.a} ask${c.a === 1 ? "" : "s"}` : null].filter(Boolean).join(" · ")
      : collecting ? `? ${c.q}` : `? ${c.q} · ${c.a}`;
    return div()
      .id(`ledgr-chip-${pane}`)
      .flex_none()
      .relative()
      .px(6)
      .h(Math.min(CHIP_H, sz(18, z)))
      .flex()
      .items_center()
      .rounded(5)
      .text_size(sz(10.5, z))
      .when(blocking, (el) => el.bg(t.blocked + "26").text_color(t.blocked).font_semibold())
      .when(surfaced && !blocking, (el) => el.bg(t.accent + "26").text_color(t.accent).font_semibold())
      .when(collecting, (el) => el.text_color(t.dim))
      .when(!surfaced && !collecting && !blocking, (el) => el.text_color(t.muted))
      .cursor_pointer()
      .hover((s) => s.bg(t.hover))
      .gap(4)
      .tooltip(`ledgr: ${c.q} parked, ${c.a} asked of you${c.b ? ` (${c.b} blocking: the agent waits on ${c.b === 1 ? "it" : "them"})` : ""}${c.a && ORIGIN[c.o] ? `, ${ORIGIN[c.o]}` : ""} · turn ${c.t ?? "?"}${c.w ? " · agent working" : ""}${pending ? ` · extracting turn ${c.p}` : ""}`)
      .on_click((_e, cx) => {
        cx.stop_propagation();
        showLedgrPanel();
        if (c.s && c.s !== "demo") setShared("ledgr.focus", { session: c.s, at: Date.now() });
      })
      .when(Boolean(pu), (el) => el.child(div().id(`ledgr-chip-pulse-${pane}`).absolute().top(0).left(0).size_full().rounded(5)
        .bg(t[pu.color] + "66").opacity(pu.phase ? 0 : 1).transition("opacity", { duration: 900, easing: "ease-out" })))
      .when(pending, (el) => el.child(svg("mods/workspace-chrome/spinner.svg").size(10).flex_none().text_color(t.working).when(motion, (x) => x.spin(900))))
      .child(label);
  }

  render(cx) {
    const hdr = paneFrame(layout())?.header;
    const sheet = hdr?.program_background === true;
    const all = panes();
    const p = all.find((o) => o.pane === props()?.pane);
    if (!p) return div();
    const chip = this.demoChip ?? ledgrChip(p);
    this.pulseFor(chip, cx);
    return sheet ? this.sheetHead(p, all, chip) : this.cardHead(p, hdr, chip);
  }

  // Herdr's `pane` render (0.1.19), the chip after the folder.
  cardHead(p, hdr, chip) {
    const t = theme();
    const name = p.name || ((p.program?.agent || p.program?.shell) && p.program.name) || p.title || p.program?.name || "shell";
    const pic = icon(p.program, 14, t.dim);
    const st = p.status;
    const pane = p.pane;
    const bottom = hdr?.position === "bottom";
    return h_flex()
      .id(`pane-head-${pane}`)
      .size_full()
      .px(10)
      .gap(8)
      .items_center()
      .bg(t.background)
      .when(bottom, el => el.border_t(1))
      .when(!bottom, el => el.border_b(1))
      .border_color(t.border)
      .text_size(12)
      .on_hover((hovered, cx) => { this.hovered = hovered; cx.notify(); })
      .on_click(() => run("pane.focus", { pane }))
      .when(Boolean(pic), (el) => el.child(pic))
      .child(div().flex_none().truncate().max_w(260).font_medium().text_color(t.foreground).child(name))
      .child(div().flex_1().truncate().text_color(t.dim).child(folder(p.cwd)))
      .when(Boolean(chip), (el) => el.child(this.chip(t, chip, pane)))
      .when(st === "working", el => el.child(svg("mods/workspace-chrome/spinner.svg").size(12).flex_none().text_color(t.working).spin(900)))
      .when(st === "blocked", el => el.child(div().flex_none().px(6).h(18).flex().items_center().rounded(5).bg(t.blocked + "26").text_size(10.5).font_semibold().text_color(t.blocked).child("Needs you")))
      .when(st === "done", el => el.child(div().size(7).flex_none().rounded(4).bg(t.done)))
      .when(this.hovered, el => el
        .child(this.button(t, `ph-r-${pane}`, "split-right", "pane.split", { direction: "right", pane }))
        .child(this.button(t, `ph-d-${pane}`, "split-down", "pane.split", { direction: "down", pane }))
        .child(this.button(t, `ph-z-${pane}`, p.zoomed ? "unzoom" : "zoom", "pane.zoom", { pane }))
        .child(this.button(t, `ph-x-${pane}`, "close", "pane.close", { pane })));
  }

  // Herdr's `sheet-pane` render (0.1.19), the chip after the folder.
  sheetHead(p, all, chip) {
    const pane = p.pane;
    const base = theme();
    const background = p.program_background;
    const t = background ? programInk(base, background) : base;
    // A program that sets no title leaves the terminal's address ("t16"): that isn't a name.
    const title = p.title && p.title !== p.terminal && !/^t\d+$/.test(p.title) ? p.title : null;
    const name = p.name || ((p.program?.agent || p.program?.shell) && p.program.name) || title || p.program?.name || "terminal";
    const pic = icon(p.program, 14, p.focused ? t.foreground : t.dim);
    const st = p.status;
    return h_flex()
      .id(`pane-head-${pane}`)
      .size_full()
      .px(14)
      .gap(8)
      .items_center()
      .when(!background, el => el.bg(t.background))
      .text_size(12.5)
      .on_hover((hovered, cx) => { this.hovered = hovered; cx.notify(); })
      .on_click(() => run("pane.focus", { pane }))
      .when(Boolean(pic), (el) => el.child(div().flex_none().opacity(p.focused || background ? 1 : 0.6).child(pic)))
      .child(div().flex_none().truncate().max_w(260).font_medium().text_color(p.focused ? t.foreground : t.muted).child(name))
      .when(p.zoomed, el => el.child(h_flex().id(`ph-zoomed-${pane}`).flex_none().h(20).px(7).gap(5).items_center().rounded(6)
        .bg(t.accent + "24").text_size(11).font_medium().text_color(t.accent).cursor_pointer()
        .hover(s => s.bg(t.accent + "38")).tooltip("Show all panes")
        .on_click((_e, cx) => { cx.stop_propagation(); run("pane.zoom", { pane }); })
        .child(svg("mods/ledgr-pane/unzoom.svg").size(12))
        .child(`Zoomed · ${all.filter(o => o.tab === p.tab).length} panes`)))
      .child(div().flex_1().truncate().text_color(t.dim).child(p.branch ? `${folder(p.cwd)} · ${p.branch}` : folder(p.cwd)))
      .when(Boolean(chip), (el) => el.child(this.chip(t, chip, pane)))
      .when(st === "working", el => el.child(svg("mods/workspace-chrome/spinner.svg").size(12).flex_none().text_color(t.working).spin(900)))
      .when(st === "blocked", el => el.child(div().flex_none().px(6).h(18).flex().items_center().rounded(5).bg(t.blocked + "26").text_size(10.5).font_semibold().text_color(t.blocked).child("Needs you")))
      .when(st === "done", el => el.child(div().size(7).flex_none().rounded(4).bg(t.done)))
      .when(this.hovered, el => el
        .child(this.button(t, `ph-r-${pane}`, "split-right", "pane.split", { direction: "right", pane }))
        .child(this.button(t, `ph-d-${pane}`, "split-down", "pane.split", { direction: "down", pane }))
        .child(this.button(t, `ph-z-${pane}`, p.zoomed ? "unzoom" : "zoom", "pane.zoom", { pane }))
        .child(this.button(t, `ph-x-${pane}`, "close", "pane.close", { pane })));
  }
}
