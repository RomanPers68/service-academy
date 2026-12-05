// v243 (Доп. 569): пять новых видов поверх «Линзы» (Матовое стекло, Бумага, Латунь, Неон, Контур) и две строки к виду —
// «Углы» и «Плотность». Владелец: «нужно добавить больше вариаций вида» → «Все 5😉 И 2 строки к виду😉».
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

const HL = await import("../lib/home-look.js");
const SK = await import("../ui/look-skins.js");
const rd = (f) => readFileSync(f, "utf8");
const h = React.createElement;
const R = (el) => renderToString(el).replace(/<!-- -->/g, "");
const mem = (init = {}) => { const m = { ...init }; return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: (k) => { delete m[k]; }, m }; };
const T = { screen: {}, lessHead: {}, backBtn2: {}, lessHeadTitle: {}, modCard: {}, modTitle: { color: "#EFE4C8" }, modSub: { color: "#9C8760" }, modArrow: {}, para: {} };

describe("v243 · версия и журнал", () => {
  it("сборка — последняя версия с тестом; Дополнение 569 со словами владельца, строки до 120", () => {
    const n = Number(/· сборка v(\d+)/.exec(rd("ui/menu-trainer.jsx"))[1]);
    const max = Math.max(...readdirSync("tests").map((f) => { const m = /^v(\d+)\.test\.js$/.exec(f); return m ? Number(m[1]) : 0; }));
    expect(n).toBe(max);
    expect(n).toBeGreaterThanOrEqual(243);
    const c = rd("CHANGES.md"), part = c.slice(c.indexOf("# Дополнение 569"));
    expect(part).toMatch(/^# Дополнение 569 — .*\(v243\)/);
    for (const w of ["Все 5", "И 2 строки к виду", "Матовое стекло", "Бумага", "Латунь", "Неон", "Контур", "Углы", "Плотность", "ui/look-skins.js", "sa-lk-"])
      expect(part, w).toContain(w);
    const end = part.indexOf("\n# Дополнение", 10), own = end > 0 ? part.slice(0, end) : part;
    for (const line of own.split("\n")) expect(line.length, line).toBeLessThanOrEqual(120);
  });
});

describe("v243 · виды (lib/home-look.js)", () => {
  it("семь видов: пять — поверх «Линзы» (класс sa-lens остаётся, сверху — sa-lk-<вид>); «Классика» — без линз", () => {
    expect(HL.SKINS).toEqual(["frost", "paper", "brass", "neon", "line", "marble", "wood", "velvet", "pastel", "relief", "blot", "moss"]);   // v252: и материалы; v258: и «Пастель»; v259: «Рельеф», «Клякса», «Мох»
    expect(HL.LOOKS).toEqual(["now", "lens", ...HL.SKINS]);
    for (const v of HL.SKINS) { expect(HL.lensOn(v), v).toBe(true); expect(HL.skinClass(v)).toBe("sa-lk-" + v); expect(HL.lookClass(v)).toBe(" sa-look sa-look-lens"); }
    expect([HL.lensOn("lens"), HL.lensOn("now"), HL.skinClass("lens"), HL.skinClass("now")]).toEqual([true, false, null, null]);
    expect(HL.homeLook(mem({ sa_home_look: "neon" }))).toBe("neon");
  });
  it("углы и плотность: по умолчанию мягкие и просторно; «как было» не хранится; событие — сразу", () => {
    let n = 0; const on = () => { n++; };
    window.addEventListener && window.addEventListener(HL.SHAPE_EVENT, on);
    const s = mem();
    expect([HL.corners(s), HL.density(s)]).toEqual(["soft", "airy"]);
    expect(HL.setCorners("strict", s)).toBe("strict"); expect(s.m.sa_corners).toBe("strict");
    expect(HL.setDensity("dense", s)).toBe("dense"); expect(s.m.sa_density).toBe("dense");
    expect([HL.corners(s), HL.density(s)]).toEqual(["strict", "dense"]);
    expect(HL.setCorners("soft", s)).toBe("soft"); expect("sa_corners" in s.m).toBe(false);
    expect(HL.setDensity("??", s)).toBe("airy"); expect("sa_density" in s.m).toBe(false);
    expect(HL.corners(mem({ sa_corners: "round" }))).toBe("soft");
    if (window.addEventListener) { expect(n).toBe(4); window.removeEventListener(HL.SHAPE_EVENT, on); }
    expect([HL.CORNER_CLASS, HL.DENSE_CLASS]).toEqual(["sa-corner-strict", "sa-dense"]);
  });
});

describe("v243 · стили видов (ui/look-skins.js)", () => {
  const css = SK.SKINS_CSS;
  it("каждый вид — свои переменные стекла в тёмной и в светлой теме, и на главной (.sa-look) тоже", () => {
    for (const v of ["frost", "paper", "brass", "neon", "line"]) {
      expect(css, v).toContain("html.sa-lens.sa-lk-" + v + ",html.sa-lk-" + v + " .sa-look{");
      expect(css, v).toContain("html.sa-lens.sa-light.sa-lk-" + v + ",html.sa-light.sa-lk-" + v + " .sa-look{");
    }
  });
  it("карточки — в потоке экрана; шторки, тосты, баннеры и диалоги со своим фоном не трогаются", () => {
    expect(css).toContain('html.sa-lk-line [data-lens-card]:not([data-lens-float]):not([role="dialog"]):not([role="alertdialog"]):not([role="status"]){background-color:transparent!important;');
    expect(css).not.toContain("backdrop-filter");   // матовое стекло — без размытия (прокрутка на слабых телефонах)
    expect(css).toContain("inset 0 0 26px rgba(255,255,255,0.035)");
    expect(css).toContain("outline-offset:-5px");   // бумага: вторая рамка
    expect(css).toContain("border-style:double!important");   // бумага: двойное кольцо
    expect(css).toContain("background:linear-gradient(180deg,#F2DA9E 0%,#D3AE63 46%,#A27A36 100%)!important;color:#2A1C08!important;");   // латунь: кнопка
    expect(css).toContain("text-shadow:0 0 8px rgba(244,206,120,0.65)");   // неон: свечение
  });
  it("углы строгие и «компактно»: классы на <html>; плотные стили экранов (denseT)", () => {
    expect(css).toContain("html.sa-corner-strict [data-lens-card],html.sa-corner-strict .sa-card,html.sa-corner-strict [data-appear-tile]{border-radius:6px!important}");
    expect(css).toContain("html.sa-dense [data-hub-toggle]{padding-top:10px!important;padding-bottom:10px!important;min-height:50px!important}");
    const t = SK.denseT({ modCard: { padding: "11px 14px", color: "x" }, homeHead: {}, modHead: {}, lessHead: {}, para: { lineHeight: 1.85, marginBottom: 5 } });
    expect(t.modCard).toEqual({ padding: "8px 12px", color: "x" });
    expect([t.homeHead.padding, t.modHead.padding, t.lessHead.padding, t.para.lineHeight, t.para.marginBottom]).toEqual(["24px 16px 8px", "30px 16px 12px", "10px 16px 10px", 1.7, 3]);
  });
});

describe("v243 · App", () => {
  const app = rd("App.jsx");
  it("класс материала, углы и плотность — на <html>; плотность — в T до поправки «телефон лёжа»", () => {
    expect(app).toContain('try { for (const v of SKINS) document.documentElement.classList.toggle("sa-lk-" + v, "sa-lk-" + v === sk); } catch (e) {}');
    expect(app).toContain('document.documentElement.classList.toggle(CORNER_CLASS, shape.c === "strict"); document.documentElement.classList.toggle(DENSE_CLASS, shape.d === "dense");');
    expect(app).toContain('const T1 = shape.d === "dense" ? denseT(T0) : T0;');
    expect(app).toContain("}, [T0, vp.short, a11y, bgMode, lbgMode, wallVisible, shape.d, look]);");   // v246: светлый фон и картинка; v250: вид (bglass)
    expect(rd("tools/claude/demo-app/boot.js")).toContain('keep.add("sa_corners"); keep.add("sa_density");');
    expect(rd("ui/screens-roleselect.jsx")).toContain("lens={lensOn(look)}");
  });
});

describe("v243 · «Внешний вид»: семь видов, «Углы», «Плотность»", () => {
  beforeEach(() => { for (const k of Object.keys(store)) delete store[k]; });
  it("сетка видов с образцами; две строки; примерка — в выбранном виде", async () => {
    const { AppearanceScreen } = await import("../ui/appearance.jsx");
    const html = R(h(AppearanceScreen, { T, a11y: false, look: "neon", onBack: () => {}, initialSheet: "look" }));   // v250: в шторке «Вид»
    for (const v of HL.LOOKS) expect(html, v).toContain('data-look-opt="' + v + '"');
    expect(html).toMatch(/data-look-opt="neon" data-mat-tile="" data-on="1"[^>]*role="radio" aria-checked="true" aria-label="Неон"/);   // v252: живая карточка
    for (const w of ["Матовое стекло", "Бумага", "Латунь", "Контур", "светящийся контур, как вывеска"]) expect(html, w).toContain(w);
    expect(html).toContain('data-ql-seg="Углы"');
    expect(html).toContain('data-ql-seg="Плотность"');
    expect(html).toContain('aria-checked="true" data-ql="Углы:soft"');
    expect(html).toContain('aria-checked="true" data-ql="Плотность:airy"');
    expect(html).toContain('data-fit-look="neon"');
  });
  it("строгие углы и компактно: в примерке и в «Вернуть как было»", async () => {
    store.sa_corners = "strict"; store.sa_density = "dense";
    const { AppearanceScreen } = await import("../ui/appearance.jsx");
    const html = R(h(AppearanceScreen, { T, a11y: false, look: "lens", onBack: () => {}, initialSheet: "look" }));
    expect(html).toContain('aria-checked="true" data-ql="Углы:strict"');
    expect(html).toContain("Меньше воздуха: на экран влезает больше.");   // v250: короче
    expect(html).toContain("Линза, строгие углы, компактно");   // v250: строка списка — что стоит
    expect(html).toMatch(/data-fit-block="now" style="margin-top:5px;border-radius:6px;padding:6px 9px/);
    expect(html).toContain("Вернуть как было");
  });
});
