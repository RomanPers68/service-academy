// v242 (Доп. 568): графит и чёрный — на всех экранах и слоях (владелец про «Ночь»: «не везде сработала. В графике
// и в чате особенно заметно»); кружки палитры — линзы в обеих темах; ползунок размера тянется пальцем; смена темы,
// фона, размера и вида — плавно (lib/smooth.js).
import { describe, it, expect, beforeEach } from "vitest";
import React from "react";
import { renderToString } from "react-dom/server";
import { readFileSync, readdirSync } from "node:fs";

const store = {};
globalThis.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; },
  get length() { return Object.keys(store).length; }, key: (i) => Object.keys(store)[i] ?? null };
globalThis.sessionStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
if (typeof globalThis.window === "undefined") globalThis.window = globalThis;
if (typeof globalThis.navigator === "undefined") globalThis.navigator = { userAgent: "node", onLine: true };

const BG = await import("../lib/backdrop.js");
const SM = await import("../lib/smooth.js");
const MO = await import("../lib/motion.js");
const rd = (f) => readFileSync(f, "utf8");
const h = React.createElement;
const R = (el) => renderToString(el).replace(/<!-- -->/g, "");
const T = { screen: {}, lessHead: {}, backBtn2: {}, lessHeadTitle: {}, modCard: {}, modTitle: { color: "#EFE4C8" }, modSub: { color: "#9C8760" }, modArrow: {}, para: {} };

describe("v242 · версия и журнал", () => {
  it("сборка — последняя версия с тестом; Дополнение 568 со словами владельца, строки до 120", () => {
    const n = Number(/· сборка v(\d+)/.exec(rd("ui/menu-trainer.jsx"))[1]);
    const max = Math.max(...readdirSync("tests").map((f) => { const m = /^v(\d+)\.test\.js$/.exec(f); return m ? Number(m[1]) : 0; }));
    expect(n).toBe(max);
    expect(n).toBeGreaterThanOrEqual(242);
    const c = rd("CHANGES.md"), part = c.slice(c.indexOf("# Дополнение 568"));
    expect(part).toMatch(/^# Дополнение 568 — .*\(v242\)/);
    for (const w of ["не везде сработала", "линзами", "пальцем двигать", "плавной и красивой", "lib/smooth.js", "sa-bg-black", "View Transitions"]) expect(part, w).toContain(w);
    const end = part.indexOf("\n# Дополнение", 10), own = end > 0 ? part.slice(0, end) : part;
    for (const line of own.split("\n")) expect(line.length, line).toBeLessThanOrEqual(120);
  });
});

describe("v242 · фон на всех слоях (lib/backdrop.js)", () => {
  it("surf: у тёплого — как было, слово в слово; у графита и чёрного — свои плотные поверхности", () => {
    expect(BG.surf("sheet", "#1C1710", "warm")).toBe("#1C1710");
    expect(BG.surf("scene", "W", "warm")).toBe("W");
    expect(BG.surf("scene", "W", "black")).toBe(BG.sceneOf("black"));
    expect(BG.surf("sheet", "#1C1710", "graphite")).toBe("#1E1E22");
    expect(BG.surf("sheet", "#1C1710", "black")).toBe("#141416");
    expect(BG.surf("note", null, "black")).toBe("linear-gradient(150deg, #1C1C1E 0%, #0F0F10 100%)");
    expect(BG.sheetDark("warm")).toEqual({ bg: "linear-gradient(180deg,#2E2312,#1E170C)", base: "#241B0E" });
    expect(BG.sheetDark("graphite")).toEqual({ bg: "linear-gradient(180deg,#2A2A2F,#1C1C20)", base: "#1E1E22" });
    expect(BG.sheetDark("black")).toEqual({ bg: "linear-gradient(180deg,#1E1E20,#111112)", base: "#141416" });
  });
  it("класс на <html> — только в тёмной теме и не у тёплого", () => {
    const set = new Set();
    const prev = globalThis.document;
    globalThis.document = { documentElement: { classList: { toggle: (c, on) => { if (on) set.add(c); else set.delete(c); } } } };
    try {
      BG.applyBgClass(true, "black"); expect([...set]).toEqual(["sa-bg-black"]);
      BG.applyBgClass(true, "graphite"); expect([...set]).toEqual(["sa-bg-graphite"]);
      BG.applyBgClass(false, "graphite"); expect([...set]).toEqual([]);
      BG.applyBgClass(true, "warm"); expect([...set]).toEqual([]);
    } finally { globalThis.document = prev; }
  });
  it("CSS слоёв: чат и «Живой диалог» (.sa-dlg), столы и их шторки (.tb, .tbm, .tbv) — у графита и чёрного", () => {
    const css = BG.BACKDROP_CSS;
    expect(css).toContain("html.sa-bg-graphite .sa-dlg:not(.lt){--bg:#121215;--bg-2:#1C1C20;");
    expect(css).toContain("html.sa-bg-black .sa-dlg:not(.lt){--bg:#000000;--bg-2:#000000;");
    expect(css).toContain("html.sa-bg-black .tb,html.sa-bg-black .tbm,html.sa-bg-black .tbv{--bg:#000000;");
    for (const v of ["--head:", "--in:", "--card:", "--pane:", "--sheet-bg:", "--chip-bg:"]) expect(css, v).toContain(v);
    // светлая тема и тёплый — свои переменные слоёв как были
    expect(rd("ui/chat.jsx")).toContain("const DARK = pcss`--bg:#14110A;--bg-2:#1C1509;");
    expect(rd("ui/table-css.js")).toContain(".tb,.tbm,.tbv{--bg:#14110A;--bg-2:#1C1509;");
  });
  it("App: CSS и класс — сразу при запуске и вместе с фоном сцены; пояснения в уроках — в тон фона", () => {
    const app = rd("App.jsx");
    expect(app).toContain('st.id = "sa-bg-css"; st.textContent = BACKDROP_CSS + "\\n" + LBACKDROP_CSS + "\\n" + WALL_CSS + "\\n" + BLOTS_CSS;');   // v259: и «Кляксы»   // v246: и светлые фоны; v251: картинка в чате
    // v246 (Доп. 572): и фон светлой темы — классы sa-lbg-*
    expect(app).toContain('try { applyBgClass(localStorage.getItem("sa_a11y") !== "1", backdrop(), lightBackdrop()); } catch (e) {}');
    expect(app).toContain("applyBgClass(!a11y, bgMode, lbgMode);   // v242");
    expect(app).toContain('const nb = surf("note", null, bgMode);');
    expect(app).toContain("note: { ...t.note, background: nb }, explain: { ...t.explain, background: nb }, simFb: { ...t.simFb, background: nb } };");
  });
  it("слои со стилями в коде: график, брифинг, гоу-лист, «Сборка», шторки и рассадка — через surf и sheetDark", () => {
    expect(rd("ui/schedule.jsx")).toContain(': surf("scene", pcss("radial-gradient(130% 80% at 50% -5%, rgba(214,170,80,0.10) 0%, rgba(214,170,80,0) 55%), linear-gradient(160deg, #14110A 0%, #1C1509 50%, #14110A 100%)")),');
    // v246 (Доп. 572): светлая ветка тоже через lsurf — фон светлой темы и картинка
    for (const f of ["ui/briefing.jsx", "ui/golist.jsx"]) expect(rd(f), f).toContain('background: a11y ? lsurf("scene", "#E8DEC8") : surf("scene", "linear-gradient(160deg,#1A1008 0%,#1A1008 100%)")');
    expect(rd("ui/build.jsx")).toContain('background: T.a11y ? lsurf("scene", "#E8DEC8") : surf("scene", "linear-gradient(160deg,#1A1008 0%,#1A1008 50%,#1A1008 100%)")');
    for (const f of ["ui/lesson-photo.jsx", "ui/org.jsx", "ui/ref-editor.jsx", "ui/staff-photo.jsx"]) {
      const src = rd(f);
      expect(src, f).toContain("{ ...sheetDark(), edge:");
      expect(src, f).not.toContain('bg: "linear-gradient(180deg,#2E2312,#1E170C)"');
    }
    expect(rd("ui/mastery-card.jsx")).toContain(': sheetDark().bg,');
    expect(rd("ui/newbie.jsx")).toContain('sheet: surf("sheet", "#1C1710")');
    expect((rd("ui/seating.jsx").match(/surf\("sheet", "#1F170C"\)/g) || []).length).toBe(2);
  });
});

describe("v242 · кружки палитры — линзы", () => {
  beforeEach(() => { for (const k of Object.keys(store)) delete store[k]; });
  it("в тёмной и в светлой: у каждой палитры — линза, у выбранной — «on»; кольцо и блик", async () => {
    const { AppearanceScreen } = await import("../ui/appearance.jsx");
    for (const a11y of [false, true]) {
      const html = R(h(AppearanceScreen, { T, a11y, look: "lens", onBack: () => {}, initialSheet: "color" }));   // v250: в шторке «Цвет»
      expect((html.match(/data-swatch-lens="/g) || []).length, String(a11y)).toBeGreaterThanOrEqual(7);
      expect(html).toContain('data-swatch-lens="on"');
    }
    const src = rd("ui/appearance.jsx");
    expect(src).toContain('<span style={{ position: "absolute", inset: -4, borderRadius: "50%", border: (on ? 1.8 : 1) + "px solid " + ringC, pointerEvents: "none",');
    expect(src).toContain("radial-gradient(ellipse 62% 38% at 40% 20%,");
  });
});

describe("v242 · ползунок размера тянется пальцем", () => {
  const src = rd("ui/appearance.jsx");
  it("свой ползунок: ручка role=slider, клавиши, дорожка pan-y, захват пальца", () => {
    expect(src).not.toContain('<input type="range" className="sa-ap-range sa-ap-steps" data-size-slider=""');
    expect(src).toContain("function SizeSlider({ level, light, gold, onPick, onPreview }) {");
    expect(src).toContain('touchAction: "pan-y"');
    expect(src).toContain("try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) {}");
    expect(src).toContain("if (dy > dx) { drag.current = null; return; }   // вертикально — это прокрутка страницы");
    expect(src).toContain('const r = Math.round(p); if (r !== d.last) { d.last = r; vibrate("light"); }');
    expect(src).toContain('timer.current = setTimeout(() => { setGlide(false); if (to !== level) onPick(TEXT_LEVELS[to]); else setPos(null); }, 210);');
    expect(src).toContain('k === "ArrowLeft" || k === "ArrowDown" ? near - 1 : k === "ArrowRight" || k === "ArrowUp" ? near + 1');
    // образец «Аа» и название — на ходу; строка с ним не меняет высоту (ползунок под пальцем не съезжает)
    expect(src).toContain("fontSize: 16 + 3 * sizeAt");
    expect(src).toContain('<div style={{ display: "flex", alignItems: "center", gap: 12, minHeight: 26 }}>');
    expect(src).toContain('onPick={(v) => { if (v !== current.text) smoothly(() => pickText(v), "[data-size-slider]"); }} />');
  });
  it("на экране: отметка и название — как сейчас", async () => {
    const { AppearanceScreen } = await import("../ui/appearance.jsx");
    const html = R(h(AppearanceScreen, { T, a11y: false, look: "lens", big: true, level: 1, onBig: () => {}, onA11y: () => {}, onBack: () => {} }));
    expect(html).toContain('data-size-slider="" data-level="1"');
    expect(html).toContain('aria-valuenow="1" aria-valuetext="Крупный"');
    expect(html).toContain('data-size-thumb=""');
  });
});

describe("v242 · смена вида — плавно (lib/smooth.js)", () => {
  it("canSmooth: нужен View Transitions; спокойный режим и «уменьшить движение» — сразу", () => {
    const win = { matchMedia: () => ({ matches: false }) };
    expect(SM.canSmooth({}, win)).toBe(false);
    expect(SM.canSmooth({ startViewTransition: () => {} }, win)).toBe(true);
    expect(SM.canSmooth({ startViewTransition: () => {} }, { matchMedia: () => ({ matches: true }) })).toBe(false);
    MO.calmForTest(true);
    try { expect(SM.canSmooth({ startViewTransition: () => {} }, win)).toBe(false); } finally { MO.calmForTest(false); }
  });
  it("smoothly: без View Transitions — сразу; с ним — внутри перехода; якорь возвращается на место", () => {
    const prev = globalThis.document, prevW = globalThis.window.scrollBy;
    let top = 100, scrolled = 0, vt = 0;
    const a = { getBoundingClientRect: () => ({ top }), parentElement: null };
    globalThis.document = { querySelector: () => a, documentElement: {}, body: {} };
    globalThis.window.scrollBy = (x, y) => { scrolled += y; };
    try {
      let n = 0;
      expect(SM.smoothly(() => { n++; top = 160; }, "[x]")).toBe(false);
      expect(n).toBe(1);
      expect(scrolled).toBe(60);
      globalThis.document.startViewTransition = (cb) => { vt++; cb(); return {}; };
      top = 100; scrolled = 0;
      expect(SM.smoothly(() => { n++; top = 90; }, "[x]")).toBe(true);
      expect([n, vt, scrolled]).toEqual([2, 1, -10]);
    } finally { globalThis.document = prev; globalThis.window.scrollBy = prevW; }
    expect(SM.SMOOTH_CSS).toContain("::view-transition-old(root),::view-transition-new(root){animation-duration:420ms;");
  });
  it("где плавно: тема, фон, размер, вид, «Применить»; кнопка темы в верхней строке; «Аккаунт»", () => {
    const ap = rd("ui/appearance.jsx"), app = rd("App.jsx"), team = rd("ui/screens-team.jsx");
    expect(ap).toContain(`const pickTheme = (v) => smoothly(() => {`);
    expect(ap).toContain(`const pickBg = (v) => smoothly(() => { if (onBg) onBg(v); drop("bg"); }, '[data-ql-seg="Фон"]');`);
    expect(ap).toContain(`smoothly(() => { setHomeLook(v); drop("look"); }, '[data-appear="look"]');`);
    expect(rd("lib/look-apply.js")).toContain("const run = () => { act(); if (also) also(); };\n  if (smooth) smoothly(run, anchor); else run();");   // v244: «Применить» — lib/look-apply.js
    expect(app).toContain("onClick={() => smoothly(() => setA11y(!a11y))}");
    expect(app).toContain('st.id = "sa-smooth-css"; st.textContent = SMOOTH_CSS;');
    expect(team).toContain(`smoothly(() => { if (onA11y) onA11y(!a11y); }, '[data-set="theme"]');`);
    expect(team).toContain(`smoothly(() => setTextSize(!big), '[data-set="big"]');`);
  });
});
