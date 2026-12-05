// v252 (Доп. 578): «Живые материалы». Владелец: «Ну давай ещё поработаем над разнообразием и красотой😉» → выбрал
// «Живые материалы», «Живые картинки», «Новые цвета»; это первое. Три новых материала поверх «Линзы» — «Мрамор»,
// «Дерево», «Бархат» (lib/materials.js, ui/look-skins.js), и раздел «Вид» живыми карточками: каждая карточка сама из
// своего материала и со своим движением (ui/appearance.jsx). Плюс три готовых стиля: «Галерея», «Камин», «Театр».
import { describe, it, expect, beforeEach } from "vitest";
import React from "react";
import { renderToString } from "react-dom/server";
import { readFileSync, existsSync, statSync } from "node:fs";

const store = {};
globalThis.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; },
  get length() { return Object.keys(store).length; }, key: (i) => Object.keys(store)[i] ?? null };
const sess = {};
globalThis.sessionStorage = { getItem: (k) => (k in sess ? sess[k] : null), setItem: (k, v) => { sess[k] = String(v); }, removeItem: (k) => { delete sess[k]; } };
if (typeof globalThis.window === "undefined") globalThis.window = globalThis;
if (typeof globalThis.navigator === "undefined") globalThis.navigator = { userAgent: "node", onLine: true };

const M = await import("../lib/materials.js");
const HL = await import("../lib/home-look.js");
const SK = await import("../ui/look-skins.js");
const B = await import("../lib/backdrop.js");
const A = await import("../lib/appearance.js");
const rd = (f) => readFileSync(f, "utf8");
const h = React.createElement;
const R = (el) => renderToString(el).replace(/<!-- -->/g, "");
const clear = (o) => { for (const k of Object.keys(o)) delete o[k]; };
const noop = () => {};
const T = { screen: {}, lessHead: {}, backBtn2: {}, lessHeadTitle: {}, modCard: {}, modTitle: { color: "#EFE4C8" }, modSub: { color: "#9C8760" }, modArrow: {}, para: {} };
const all = { T, a11y: false, look: "lens", big: false, themeAuto: false, onA11y: noop, onBig: noop, onThemeAuto: noop, level: 0, bg: "warm", calm: false, onBg: noop,
  onCalm: noop, lbg: "cream", onLbg: noop, wall: "none", onWall: noop, onWallPhoto: noop, onBack: noop };
const lastLayerIsColor = (bg) => /(#[0-9A-Fa-f]{6}|rgba?\([^()]*\)|linear-gradient\((?:[^()]|\([^()]*\))*\))$/.test(bg.trim());

beforeEach(() => { clear(store); clear(sess); });

describe("v252 · версия и журнал", () => {
  it("сборка — последняя версия с тестом; Дополнение 578 со словами владельца и проверками, строки до 120", () => {
    const c = rd("CHANGES.md"), part = c.slice(c.indexOf("# Дополнение 578"));
    expect(part).toMatch(/^# Дополнение 578 — .*\(v252\)/);
    for (const w of ["Ну давай ещё поработаем над разнообразием и красотой😉", "Живые материалы", "Мрамор", "Дерево", "Бархат", "lib/materials.js",
      "tools/claude/make-materials.mjs", "Галерея", "Камин", "Театр", "Проверки"]) expect(part, w).toContain(w);
    const end = part.indexOf("\n# Дополнение", 10), own = end > 0 ? part.slice(0, end) : part;
    expect(own).not.toContain("ЗАПОЛНИТЬ");
    for (const line of own.split("\n")) expect(line.length, line).toBeLessThanOrEqual(120);
  });
});

describe("v252 · материалы (lib/materials.js)", () => {
  it("три материала; фактуры мрамора и дерева — файлы картинок (тёмная и светлая), с номером в имени", () => {
    expect(M.MATERIALS).toEqual(["marble", "wood", "velvet"]);
    for (const k of ["marble", "wood"]) for (const th of ["dark", "light"]) {
      const u = M.MAT_IMG[k][th];
      expect(u).toMatch(new RegExp("^/assets/materials/" + k + "-" + th + "-\\d+\\.webp$"));
      const f = "public" + u;
      expect(existsSync(f), f).toBe(true);
      expect(statSync(f).size).toBeGreaterThan(1500);
      expect(statSync(f).size).toBeLessThan(80000);   // маленькие: телефон качает их один раз
    }
    // v253 (Доп. 579): фактуры считает tools/claude/make-materials.py (шум Перлина), файлы с номером -2
    const gen = rd("tools/claude/make-materials.py");
    for (const n of ["marble-dark-2", "marble-light-2", "wood-dark-2", "wood-light-2"]) expect(gen).toContain('"' + n + '"');
  });
  it("карточка, кружок и кнопка — у каждого материала в обеих темах; фон годится в background (последний слой — цвет)", () => {
    for (const k of M.MATERIALS) for (const light of [false, true]) {
      const c = M.matCard(k, light, "#C8A96E"), d = M.matDisc(k, light, "#C8A96E"), b = M.matButton(k, light, "#C8A96E");
      for (const x of [c.bg, d.bg, b.bg]) { expect(typeof x).toBe("string"); expect(lastLayerIsColor(x), k + " " + light + ": " + x.slice(-60)).toBe(true); }
      expect(c.ink).toMatch(/^#/); expect(c.sub).toMatch(/^#/);
      if (k !== "velvet") { expect(c.bg).toContain(M.MAT_IMG[k][light ? "light" : "dark"]); expect(d.bg).toContain("url(/assets/materials/"); }
      else { expect(c.bg).toContain(light ? M.PILE_LIGHT : M.PILE_DARK); }
    }
    expect(M.matCard("lens", false, "#C8A96E")).toBe(null);
    // светлый материал на тёмной теме и наоборот — у главной кнопки мрамора и дерева
    expect(M.matButton("marble", false).bg).toContain(M.MAT_IMG.marble.light);
    expect(M.matButton("wood", true).bg).toContain(M.MAT_IMG.wood.dark);
  });
  it("бархат — в цвет акцента: тона того же оттенка, тёмные в тёмной теме и светлые в светлой", () => {
    const hueOf = (rgb) => { const [r, g, b] = rgb.match(/\d+/g).slice(0, 3).map(Number); const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn || 1;
      let hh = mx === r ? (g - b) / d : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; hh *= 60; return (hh + 360) % 360; };
    const lum = (rgb) => { const [r, g, b] = rgb.match(/\d+/g).slice(0, 3).map(Number); return (r + g + b) / 3; };
    const gold = M.velvetTones("#C8A96E", false), blue = M.velvetTones("#90B0D7", false), rose = M.velvetTones("#DD9D9C", false);
    expect(Math.abs(hueOf(gold.base) - 39)).toBeLessThan(12);
    expect(Math.abs(hueOf(blue.base) - 213)).toBeLessThan(12);
    expect(hueOf(rose.base) < 20 || hueOf(rose.base) > 340).toBe(true);
    expect(lum(gold.base)).toBeLessThan(45);
    expect(lum(M.velvetTones("#C8A96E", true).base)).toBeGreaterThan(170);
  });
  it("ворс бархата — маленькая плитка SVG: без переносов строк и голых «#» в адресе", () => {
    for (const p of [M.PILE_DARK, M.PILE_LIGHT]) { expect(p).not.toMatch(/\n/); expect(p.replace(/%23/g, "")).not.toContain("#"); expect(p).toContain("width='140' height='140'"); }
  });
});

describe("v252 · виды и CSS материалов (lib/home-look.js, ui/look-skins.js)", () => {
  it("мрамор, дерево, бархат — виды поверх «Линзы»: класс sa-lk-<вид>, кружки — линзы", () => {
    for (const k of M.MATERIALS) { expect(HL.SKINS).toContain(k); expect(HL.LOOKS).toContain(k); expect(HL.lensOn(k)).toBe(true); expect(HL.skinClass(k)).toBe("sa-lk-" + k); }
    expect([HL.LOOK_NAMES.marble, HL.LOOK_NAMES.wood, HL.LOOK_NAMES.velvet]).toEqual(["Мрамор", "Дерево", "Бархат"]);
    expect(A.LOOK_WORD.marble + A.LOOK_WORD.wood + A.LOOK_WORD.velvet).toBe("«Мрамор»«Дерево»«Бархат»");
  });
  it("у каждого материала: переменные стекла (тёмная и светлая), карточки, главная кнопка, плитки главной, меню темы, ступени треков", () => {
    const css = SK.MATERIALS_CSS;
    for (const k of M.MATERIALS) {
      expect(css).toContain("html.sa-lens.sa-lk-" + k + ",html.sa-lk-" + k + " .sa-look{--lk-glass:");
      expect(css).toContain("html.sa-lens.sa-light.sa-lk-" + k + ",html.sa-light.sa-lk-" + k + " .sa-look{--lk-glass:");
      expect(css).toContain("html.sa-lk-" + k + ' [data-lens-card]:not([data-lens-float])');
      expect(css).toContain("html.sa-light.sa-lk-" + k + ' [data-lens-card]:not([data-lens-float])');
      expect(css).toContain("html.sa-lk-" + k + ' [data-lens-btn="main"]{background:');
      expect(css).toContain("html.sa-lk-" + k + " .sa-look-lens [data-tile]");
      expect(css).toContain("html.sa-lk-" + k + " .tbm-menu{background:");
      expect(css).toContain("html.sa-light.sa-lk-" + k + " .sa-step{background:");
    }
    expect(css).toContain("url(/assets/materials/marble-dark-2.webp)");   // v253: фактуры -2
    expect(css).toContain("url(/assets/materials/wood-light-2.webp)");
    expect(rd("ui/look-skins.js")).toContain('st.textContent = SKINS_CSS + "\\n" + MATERIALS_CSS;');
  });
  it("двойники фона на графите и чёрном правила видов не трогают: материал тот же", () => {
    const st = (o) => ({ getPropertyValue: (p) => o[p] || "", getPropertyPriority: () => "" });
    const css = B.bsurfCssFor([{ selectorText: "html.sa-lk-wood .tbm-menu", style: st({ "background-color": "rgb(59, 39, 22)" }) },
      { selectorText: ".plain", style: st({ "background-color": "rgb(59, 39, 22)" }) }]);
    expect(css).not.toContain("sa-lk-wood");
    expect(css).toContain("html.sa-bg-black .plain{");
  });
});

describe("v252 · карточки на стилях T — тоже материалом (lib/backdrop.js, App.jsx)", () => {
  it("bglass в тёмной теме и bglassLight в светлой — материал; стекло, неон, контур в светлой — как были", () => {
    for (const k of M.MATERIALS) {
      expect(B.bglass("G", k, true)).toBe(B.SKIN_GLASS[k]);
      expect(B.bglassLight("G", k)).toBe(B.SKIN_GLASS_LIGHT[k]);
      expect(Object.keys(B.SKIN_GLASS)).toContain(k);
    }
    expect(B.SKIN_GLASS.marble).toContain("marble-dark-2.webp");   // v253: фактуры -2
    expect(B.SKIN_GLASS_LIGHT.wood).toContain("wood-light-2.webp");
    expect(B.SKIN_GLASS.velvet).toContain("feTurbulence");
    for (const k of ["frost", "neon", "line", "lens", "paper"]) expect(B.bglassLight("G", k)).toBe("G");
  });
  it("App: в светлой теме у материалов стили modCard, lessCard, roleCard — материалом", () => {
    const app = rd("App.jsx");
    expect(app).toContain("if (a11y && SKIN_GLASS_LIGHT[look]) {");
    expect(app).toContain("background: bglassLight(t[k].background, look)");
  });
  it("обёртка цветов не трогает lib/materials.js: у мрамора и дерева свои цвета, бархат считает тона сам", () => {
    expect(rd("tools/claude/palette-wrap.mjs")).toContain('"lib/materials.js"');
  });
});

describe("v252 · «Вид» живыми карточками (ui/appearance.jsx)", () => {
  it("десять карточек, каждая — из своего материала; выбранная — с галочкой; движение — у всех, кроме «Классики»", async () => {
    const { AppearanceScreen } = await import("../ui/appearance.jsx");
    const html = R(h(AppearanceScreen, { ...all, look: "marble", initialSheet: "look" }));
    expect((html.match(/data-mat-tile=""/g) || []).length).toBe(14);   // v258: и «Пастель»; v259: «Рельеф», «Клякса», «Мох»
    expect(html).toMatch(/data-look-opt="marble" data-mat-tile="" data-on="1" data-mat-live=""/);
    expect((html.match(/data-mat-check=""/g) || []).length).toBe(1);
    for (const [v, fx] of [["lens", "sweep"], ["brass", "sweep"], ["marble", "sweep"], ["frost", "drift"], ["wood", "drift"], ["velvet", "drift"], ["paper", "drift"],
      ["neon", "flicker"], ["line", "trace"]]) expect(html, v).toMatch(new RegExp('data-look-opt="' + v + '"[^>]*>\\s*<span class="sa-mat-fx" data-fx="' + fx + '"'));
    expect(html).toMatch(/data-look-opt="now" data-mat-tile="" role="radio"/);   // «Классика» — без движения
    expect(html).toContain("marble-dark-2.webp");   // v253: фактуры -2, у дерева подпись без «ореха» (в светлой теме оно светлое)
    expect(html).toContain("wood-dark-2.webp");
    for (const w of ["Мрамор", "полированный камень с прожилками", "Дерево", "тёплое дерево, как барная стойка", "Бархат", "мягкий ворс в цвет акцента"]) expect(html, w).toContain(w);
  });
  it("спокойный режим — карточки неподвижны; движение в CSS: блик, свет, мерцание, линия; «уменьшить движение» — стоп", async () => {
    const { AppearanceScreen } = await import("../ui/appearance.jsx");
    expect(R(h(AppearanceScreen, { ...all, calm: true, initialSheet: "look" }))).not.toContain('data-mat-live=""');
    const src = rd("ui/appearance.jsx");
    for (const k of ["@keyframes saMatSweep", "@keyframes saMatDrift", "@keyframes saMatFlicker", "@keyframes saMatTrace",
      '[data-mat-live] > .sa-mat-fx[data-fx="sweep"]{animation:saMatSweep', "@media (prefers-reduced-motion:reduce){.sa-mat-fx{animation:none!important}}"]) expect(src, k).toContain(k);
    // плитки видов — не data-appear-tile: иначе «Линза» перекрасила бы их своим стеклом
    expect(src).not.toMatch(/data-look-opt=\{v\}[^>]*data-appear-tile/);
  });
  it("примерка в материале: кружки и карточка «Сейчас» — мрамор, дерево, бархат", async () => {
    const { AppearanceScreen } = await import("../ui/appearance.jsx");
    for (const [look, needle] of [["marble", "marble-dark-2.webp"], ["wood", "wood-dark-2.webp"], ["velvet", "feTurbulence"]]) {   // v253: -2
      const html = R(h(AppearanceScreen, { ...all, look }));
      const fit = html.slice(html.indexOf("data-appear-fit"), html.indexOf("data-appear-fit") + 9000);
      expect(fit, look).toContain(needle);
    }
  });
});

describe("v252 · готовые стили с материалами (lib/appearance.js)", () => {
  it("«Галерея» — светлый мрамор, «Камин» — дерево на тёплом, «Театр» — бархат цвета розы на чёрном; ряды ровные (18)", () => {
    expect(A.STYLES).toHaveLength(30);   // v258: и три пастельных, ряды ровные (3 × 7); v259: 3 × 10
    expect(A.STYLES.slice(15, 18).map(({ details, ...st }) => st)).toEqual([   // v258: за ними три пастельных; v265: детали у всех «как у вида» — без них
      { id: "gallery", name: "Галерея", theme: "light", palette: "champagne", look: "marble" },
      { id: "hearth", name: "Камин", theme: "dark", palette: "copper", look: "wood", bg: "warm" },
      { id: "theatre", name: "Театр", theme: "dark", palette: "rose", look: "velvet", bg: "black" }]);
  });
});
