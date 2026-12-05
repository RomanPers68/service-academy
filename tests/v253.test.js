// v253 (Доп. 579): материалы доведены. Владелец о v252: «Новые элементы нужно доработать в плане визуала. Все, но в
// основном новые материалы😉». Было: фактуры из шума SVG мутные (прожилки мрамора — короткие царапины, дерево — смазанные
// полосы), картинка растягивалась на каждую карточку (на маленьких прожилки мельчали, на больших расплывались), соседние
// карточки показывали один и тот же кусок, «золотой» бархат выходил болотным, а всплывающее на мраморе оставалось
// коричневым стеклом. Стало: фактуры считает tools/claude/make-materials.py (шум Перлина, плитка без швов), плитка лежит
// в одном масштабе, у соседних карточек — своё место плитки (--mo), бархат с отливом по краю и в коньячном тоне, тосты и
// шторки — в тон материала, билет главной — из материала.
import { describe, it, expect, beforeEach } from "vitest";
import React from "react";
import { renderToString } from "react-dom/server";
import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";

const store = {};
globalThis.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; },
  get length() { return Object.keys(store).length; }, key: (i) => Object.keys(store)[i] ?? null };
const sess = {};
globalThis.sessionStorage = { getItem: (k) => (k in sess ? sess[k] : null), setItem: (k, v) => { sess[k] = String(v); }, removeItem: (k) => { delete sess[k]; } };
if (typeof globalThis.window === "undefined") globalThis.window = globalThis;
if (typeof globalThis.navigator === "undefined") globalThis.navigator = { userAgent: "node", onLine: true };

const M = await import("../lib/materials.js");
const SK = await import("../ui/look-skins.js");
const B = await import("../lib/backdrop.js");
const rd = (f) => readFileSync(f, "utf8");
const h = React.createElement;
const R = (el) => renderToString(el).replace(/<!-- -->/g, "");
const clear = (o) => { for (const k of Object.keys(o)) delete o[k]; };
const noop = () => {};
const T = { screen: {}, lessHead: {}, backBtn2: {}, lessHeadTitle: {}, modCard: {}, modTitle: { color: "#EFE4C8" }, modSub: { color: "#9C8760" }, modArrow: {}, para: {} };
const all = { T, a11y: false, look: "lens", big: false, themeAuto: false, onA11y: noop, onBig: noop, onThemeAuto: noop, level: 0, bg: "warm", calm: false, onBg: noop,
  onCalm: noop, lbg: "cream", onLbg: noop, wall: "none", onWall: noop, onWallPhoto: noop, onBack: noop };
const hslOf = (rgb) => { const [r, g, b] = rgb.match(/\d+/g).slice(0, 3).map((n) => Number(n) / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return { h: 0, s: 0, l }; const s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  let hh = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return { h: hh * 60, s, l }; };

beforeEach(() => { clear(store); clear(sess); });

describe("v253 · версия и журнал", () => {
  it("сборка — последняя версия с тестом; Дополнение 579 со словами владельца и проверками, строки до 120", () => {
    const n = Number(/· сборка v(\d+)/.exec(rd("ui/menu-trainer.jsx"))[1]);
    const max = Math.max(...readdirSync("tests").map((f) => { const m = /^v(\d+)\.test\.js$/.exec(f); return m ? Number(m[1]) : 0; }));
    expect(n).toBe(max);
    expect(n).toBeGreaterThanOrEqual(253);
    const c = rd("CHANGES.md"), part = c.slice(c.indexOf("# Дополнение 579"));
    expect(part).toMatch(/^# Дополнение 579 — .*\(v253\)/);
    for (const w of ["Новые элементы нужно доработать в плане визуала. Все, но в основном новые материалы😉", "tools/claude/make-materials.py",
      "--mo", "Бархат", "Мрамор", "Дерево", "Проверки"]) expect(part, w).toContain(w);
    const end = part.indexOf("\n# Дополнение", 10), own = end > 0 ? part.slice(0, end) : part;
    expect(own).not.toContain("ЗАПОЛНИТЬ");
    for (const line of own.split("\n")) expect(line.length, line).toBeLessThanOrEqual(120);
  });
});

describe("v253 · фактуры (tools/claude/make-materials.py, public/assets/materials)", () => {
  it("новые файлы -2 у мрамора, дерева и бархата (тёмные и светлые), лёгкие; старые -1 и генератор на SVG убраны", () => {
    for (const k of M.MATERIALS) for (const th of ["dark", "light"]) {
      const u = M.MAT_IMG[k][th];
      expect(u, k + " " + th).toBe("/assets/materials/" + k + "-" + th + "-2.webp");
      const f = "public" + u;
      expect(existsSync(f), f).toBe(true);
      expect(statSync(f).size, f).toBeGreaterThan(4000);
      expect(statSync(f).size, f).toBeLessThan(40000);   // телефон качает их один раз
    }
    for (const n of ["marble-dark-1", "marble-light-1", "wood-dark-1", "wood-light-1"]) expect(existsSync("public/assets/materials/" + n + ".webp"), n).toBe(false);
    expect(existsSync("tools/claude/make-materials.mjs")).toBe(false);
  });
  it("генератор: шум Перлина на торе (плитка без швов), прожилки мрамора, кольца, поры и волокна дерева, свет складок бархата", () => {
    const g = rd("tools/claude/make-materials.py");
    for (const w of ["class Perlin", "% self.fx", "% self.fy", "def marble(", "def wood(", "def velvet(", "ring_dark", "pores", "fib", "creases",
      '"marble-dark-2"', '"marble-light-2"', '"wood-dark-2"', '"wood-light-2"', '"velvet-dark-2"', '"velvet-light-2"', "alpha_quality"]) expect(g, w).toContain(w);
  });
});

describe("v253 · плитка в одном масштабе и с разных мест (lib/materials.js, ui/look-skins.js)", () => {
  it("карточки: фактура плиткой фиксированного размера со сдвигом --mo, а не растянутая на карточку", () => {
    expect(M.MAT_TILE).toEqual({ marble: 520, wood: 500, velvet: 520 });
    for (const k of M.MATERIALS) for (const light of [false, true]) {
      const c = M.matCard(k, light, "#D6B266"), th = light ? "light" : "dark", t = M.MAT_TILE[k];
      expect(c.bg, k + " " + th).toContain("url(" + M.MAT_IMG[k][th] + ") var(--mo,0px 0px)/" + t + "px " + t + "px repeat");
      expect(c.bg).not.toContain("center/cover");
    }
  });
  it("кружки и кнопка — тоже плиткой (мельче, со своим местом), без «center/cover»", () => {
    for (const k of M.MATERIALS) for (const light of [false, true]) {
      const d = M.matDisc(k, light, "#D6B266"), b = M.matButton(k, light, "#D6B266");
      expect(d.bg, k).toMatch(/url\(\/assets\/materials\/[a-z]+-(dark|light)-2\.webp\) \d+% \d+%\/\d+px \d+px repeat/);
      expect(b.bg, k).toMatch(/url\(\/assets\/materials\/[a-z]+-(dark|light)-2\.webp\) \d+% \d+%\/\d+px \d+px repeat/);
      expect(d.bg + b.bg).not.toContain("center/cover");
    }
    // главная кнопка мрамора на тёмной — светлый камень, но приглушённый (не белая заплатка на тёмном экране)
    expect(M.matButton("marble", false).bg).toContain(M.MAT_IMG.marble.light);
    expect(M.matButton("marble", false).bg).toMatch(/,#E6E1D8$/);
  });
  it("сдвиги --mo: у семи соседей подряд семь разных мест плитки, правило на всех элементах (карточки бывают разной разметки)", () => {
    expect(SK.MAT_SHIFT.map(([n]) => n)).toEqual(["7n+1", "7n+2", "7n+3", "7n+4", "7n+5", "7n+6", "7n+7"]);
    const xy = SK.MAT_SHIFT.map(([, v]) => v);
    expect(new Set(xy).size).toBe(7);
    for (const v of xy) for (const p of v.split(" ")) { const n = -parseInt(p, 10); expect(n).toBeGreaterThan(0); for (const t of [500, 520]) expect(n % t).not.toBe(0); }
    for (const [n, v] of SK.MAT_SHIFT) expect(SK.MATERIALS_CSS).toContain(":nth-child(" + n + "){--mo:" + v + "}");
    expect(SK.MATERIALS_CSS.indexOf(":nth-child(7n+1)")).toBe(0);
    // на стилях T (bglass) — та же строка: сдвиг берётся у самого элемента
    expect(B.SKIN_GLASS.marble).toContain("var(--mo,0px 0px)");
  });
});

describe("v253 · бархат (lib/materials.js)", () => {
  it("тёмный жёлтый не болотный: золото и жёлто-зелёный уходят в коньячный, остальные оттенки — как у акцента", () => {
    expect(M.velvetHue(42)).toBeGreaterThan(29); expect(M.velvetHue(42)).toBeLessThan(32);
    expect(M.velvetHue(70)).toBeLessThan(36);
    for (const hh of [0, 20, 150, 215, 340]) expect(M.velvetHue(hh)).toBe(hh);
    const gold = hslOf(M.velvetTones("#D6B266", false).base);
    expect(gold.h).toBeGreaterThan(25); expect(gold.h).toBeLessThan(36);
    expect(gold.l).toBeLessThan(0.2);
  });
  it("светлый бархат — приглушённая пастель (цифры цвета акцента на нём читаются)", () => {
    for (const acc of ["#D6B266", "#5B8FD4", "#C77D8E", "#4FA37A"]) {
      const v = hslOf(M.velvetTones(acc, true).base);
      expect(v.s, acc).toBeLessThanOrEqual(0.46);
      expect(v.l, acc).toBeGreaterThan(0.8);
    }
  });
  it("отлив по краю и глубина к середине; свет складок — своя плитка поверх цвета; мелкий ворс остался", () => {
    for (const light of [false, true]) {
      const c = M.matCard("velvet", light, "#D6B266");
      expect(c.bg).toContain("linear-gradient(112deg,");
      expect(c.bg).toContain("radial-gradient(90% 80% at 50% 55%,");
      expect(c.bg).toContain(M.MAT_IMG.velvet[light ? "light" : "dark"]);
      expect(c.bg).toContain(light ? M.PILE_LIGHT : M.PILE_DARK);
      expect(c.shadow).toMatch(/inset 0 0 (1[6-9]|2[0-4])px/);   // отлив по краю
      expect(c.ink).toMatch(/^#[0-9A-F]{6}$/i);
    }
  });
});

describe("v253 · всплывающее и билет главной в тон материала (ui/look-skins.js)", () => {
  it("тосты, шторки и окна — без фактуры, но цветом материала (на мраморе не коричневое стекло)", () => {
    const css = SK.MATERIALS_CSS;
    expect(css).toContain("html.sa-lens.sa-lk-marble [data-lens-card][data-lens-float]{background-color:#1A1A1E!important}");
    expect(css).toContain("html.sa-lens.sa-light.sa-lk-marble [data-lens-card][data-lens-float]{background-color:#F7F5F1!important}");
    expect(css).toContain("html.sa-lens.sa-lk-wood [data-lens-card][data-lens-float]{background-color:#2B1D13!important}");
    expect(css).toMatch(/html\.sa-lens\.sa-lk-velvet \[data-lens-card\]\[data-lens-float\]\{background-color:rgb\(\d+,\d+,\d+\)!important\}/);
    // специфичнее, чем прежний тон «Нового значка» (html.sa-lens .ms-toast[data-lens-card])
  });
  it("билет «сейчас» на главной — из материала в обеих темах", () => {
    for (const k of M.MATERIALS) {
      expect(SK.MATERIALS_CSS).toContain("html.sa-lk-" + k + " [data-now-card]>div:first-of-type{background:" + M.matCard(k, false, "#D6B266").bg.slice(0, 40));
      expect(SK.MATERIALS_CSS).toContain("html.sa-light.sa-lk-" + k + " [data-now-card]>div:first-of-type{background:");
    }
  });
  it("главная кнопка: свет по верхней кромке и тень по нижней, у светлой темы — своя тень", () => {
    expect(SK.MATERIALS_CSS).toContain("inset 0 1px 0 rgba(255,255,255,0.5),inset 0 -2px 0 rgba(0,0,0,0.18),0 6px 16px rgba(0,0,0,0.45)");
    expect(SK.MATERIALS_CSS).toContain("inset 0 1px 0 rgba(255,255,255,0.28),inset 0 -2px 0 rgba(0,0,0,0.3),0 6px 14px rgba(60,40,20,0.25)");
  });
});

describe("v253 · «Вид» (ui/appearance.jsx)", () => {
  it("подпись дерева без «ореха» (в светлой теме оно светлое); карточки видов — с новыми фактурами", async () => {
    const { AppearanceScreen } = await import("../ui/appearance.jsx");
    const html = R(h(AppearanceScreen, { ...all, look: "wood", initialSheet: "look" }));
    expect(html).toContain("тёплое дерево, как барная стойка");
    expect(html).not.toContain("тёплый орех");
    expect(html).toContain("wood-dark-2.webp");
    expect(html).toContain("velvet-dark-2.webp");
  });
});
