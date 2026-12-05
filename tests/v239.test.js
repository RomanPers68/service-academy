// v239 (Доп. 565): «Внешний вид» гибче и понятнее — примерка, готовые стили, свой цвет, тема «Авто», «Вернуть как
// было»; весь экран в «Линзе». Владелец: «Давай сделаем его более гибким и удобным. Что бы вариаций настройки было
// больше и разнообразнее. Ну и при этом должно все настраиваться интуитивно понятно» — «Да, давай все»; и «появились
// элементы без эффекта линзы» (переключатели «Тема» и «Текст»).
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

const P = await import("../lib/palette.js");
const A = await import("../lib/appearance.js");
const rd = (f) => readFileSync(f, "utf8");
const h = React.createElement;
const R = (el) => renderToString(el).replace(/<!-- -->/g, "");
const getOf = (o) => (k) => (k in o ? o[k] : null);
const T = { screen: {}, lessHead: {}, backBtn2: {}, lessHeadTitle: {}, modCard: {}, modTitle: { color: "#EFE4C8" }, modSub: { color: "#9C8760" }, modArrow: {}, para: {} };

describe("v239 · версия и журнал", () => {
  it("сборка — последняя версия с тестом; Дополнение 565 со словами владельца, строки до 120", () => {
    const n = Number(/· сборка v(\d+)/.exec(rd("ui/menu-trainer.jsx"))[1]);
    const max = Math.max(...readdirSync("tests").map((f) => { const m = /^v(\d+)\.test\.js$/.exec(f); return m ? Number(m[1]) : 0; }));
    expect(n).toBe(max);
    expect(n).toBeGreaterThanOrEqual(239);
    const c = rd("CHANGES.md"), part = c.slice(c.indexOf("# Дополнение 565"));
    expect(part).toMatch(/^# Дополнение 565 — .*\(v239\)/);
    for (const w of ["более гибким и удобным", "Да, давай все", "без эффекта линзы", "Примерка", "Готовые стили", "Свой цвет", "Авто",
      "Вернуть как было", "data-lens-seg", "lib/appearance.js"]) expect(part, w).toContain(w);
    const end = part.indexOf("\n# Дополнение", 10), own = end > 0 ? part.slice(0, end) : part;
    for (const line of own.split("\n")) expect(line.length, line).toBeLessThanOrEqual(120);
  });
});

describe("v239 · свой цвет (lib/palette.js)", () => {
  beforeEach(() => { for (const k of Object.keys(store)) delete store[k]; P.paletteForTest("gold"); });
  it("оттенок по кругу 0…359, насыщенность 0,25…1,15; мусор — к разумному", () => {
    expect(P.makeCustom(-10, 3)).toEqual({ id: "custom", name: "Свой", hue: 350, chroma: 1.15 });
    expect(P.makeCustom(725.4, 0.1)).toMatchObject({ hue: 5, chroma: 0.25 });
    expect(P.makeCustom("x", "y")).toMatchObject({ hue: 0, chroma: 0.8 });
    expect([P.CHROMA_MIN, P.CHROMA_MAX]).toEqual([0.25, 1.15]);
  });
  it("выбор: свой цвет сотрудника сильнее заведения; без записи оттенка — мимо; у заведения свой цвет не берётся", () => {
    const cust = JSON.stringify({ hue: 200, chroma: 0.7 });
    expect(P.paletteChoice(getOf({ sa_palette: "custom", sa_palette_custom: cust, sa_palette_venue: "rose" }), false)).toBe("custom");
    expect(P.paletteChoice(getOf({ sa_palette: "custom", sa_palette_venue: "rose" }), false)).toBe("rose");
    expect(P.paletteChoice(getOf({ sa_palette: "custom", sa_palette_custom: "{oops" }), false)).toBe("gold");
    expect(P.paletteChoice(getOf({ sa_palette_venue: "custom", sa_palette_custom: cust }), false)).toBe("gold");
    expect(P.paletteChoice(getOf({ sa_palette: "custom", sa_palette_custom: cust }), true)).toBe("gold");   // страница гостя
  });
  it("свой цвет с оттенком и насыщенностью готовой палитры — те же цвета, слово в слово", () => {
    for (const p of P.PALETTES.filter((x) => x.hue != null)) {
      const c = P.makeCustom(p.hue, p.chroma);
      for (const hex of ["#C8A96E", "#E4C88C", "#7A5D2A", "#8B6A30", "#D6B266"]) expect(P.toneOf(c, hex), p.id + " " + hex).toBe(P.toneOf(p.id, hex));
      expect(P.swatchOf(c)).toBe(P.swatchOf(p.id));
      expect(P.splashOf(c)).toEqual(P.splashOf(p.id));
    }
  });
  it("яркость (WCAG) своего цвета — как у золота при любом оттенке: контраст тот же", () => {
    const lumOf = (hex) => { const v = /^#(..)(..)(..)/.exec(hex).slice(1).map((x) => parseInt(x, 16)); return P.relLum(v[0], v[1], v[2]); };
    for (let hue = 0; hue < 360; hue += 15) {
      for (const ch of [0.25, 0.8, 1.15]) {
        const c = P.makeCustom(hue, ch);
        for (const hex of ["#C8A96E", "#7A5D2A"]) expect(Math.abs(lumOf(P.toneOf(c, hex)) - lumOf(hex)), hue + "/" + ch + " " + hex).toBeLessThan(0.006);
      }
    }
  });
  it("«Применить» своего цвета: сохраняет оттенок, насыщенность и цвета заставки; выбор — custom", () => {
    P.setPalette("custom", { reload: false, spec: P.makeCustom(205.6, 0.734) });
    expect(store.sa_palette).toBe("custom");
    const saved = JSON.parse(store.sa_palette_custom);
    expect(saved).toEqual({ hue: 206, chroma: 0.73, splash: P.splashOf(P.makeCustom(206, 0.73)) });
    expect(P.paletteOf("custom")).toMatchObject({ id: "custom", hue: 206, chroma: 0.73 });
    P.setPalette("sapphire", { reload: false });
    expect(store.sa_palette).toBe("sapphire");
    P.setPalette(null, { reload: false });
    expect(store.sa_palette).toBeUndefined();
  });
  it("одинаковые ли палитры: готовые — по id, свои — по оттенку и насыщенности", () => {
    expect(P.samePalette("sapphire", "sapphire")).toBe(true);
    expect(P.samePalette(P.makeCustom(252, 0.78), "sapphire")).toBe(false);
    expect(P.samePalette(P.makeCustom(252, 0.78), P.makeCustom(252, 0.78))).toBe(true);
    expect(P.samePalette(P.makeCustom(252, 0.78), P.makeCustom(253, 0.78))).toBe(false);
  });
  it("заставка: свой цвет — из сохранённых цветов; своё «Золото» не перебивается заведением", () => {
    const html = rd("index.html");
    expect(html).toContain('var own=localStorage.getItem("sa_palette"),pal=SA_PAL[own]||null;');
    expect(html).toContain('if(!pal&&own==="custom"){try{var cp=JSON.parse(localStorage.getItem("sa_palette_custom")||"null");if(cp&&cp.splash&&cp.splash.length===3)pal=cp.splash;}catch(e){}}');
    expect(html).toContain('if(!pal&&!own)pal=SA_PAL[localStorage.getItem("sa_palette_venue")]||null;');
    // цвета заставки готовых палитр — те же, что считает splashOf
    const pal = JSON.parse(/var SA_PAL=(\{[^;]*\});/.exec(html)[1]);
    for (const [id, cols] of Object.entries(pal)) expect(cols, id).toEqual(P.splashOf(id));
  });
  it("демо хранит свой цвет при смене человека", () => {
    expect(rd("tools/claude/demo-app/boot.js")).toContain('keep.add("sa_palette_custom");');
  });
});

describe("v239 · готовые стили и черновик (lib/appearance.js)", () => {
  const cur = { theme: "dark", text: "normal", palette: "gold", look: "lens", bg: "warm", font: "serif", contrast: "normal" };   // v240: и фон; v248: шрифт и контраст
  it("шесть стилей с характером; поля — только допустимые; «Фирменный» — то же, что «как было»", () => {
    expect(A.STYLES.map((s) => s.name).slice(0, 6)).toEqual(["Фирменный", "Для чтения", "Строгий", "Море", "Закат", "Пудра"]);   // v240: и ещё три
    expect(new Set(A.STYLES.map((s) => s.id)).size).toBe(A.STYLES.length);
    for (const s of A.STYLES) {
      expect(["dark", "light"]).toContain(s.theme);
      if (s.text != null) expect(["normal", "big", "huge"]).toContain(s.text);   // v248: размер текста — только у стилей про чтение
      expect(["lens", "now", "frost", "paper", "neon", "line", "marble", "wood", "velvet", "pastel", "relief", "blot", "moss"]).toContain(s.look);   // v258: и «Пастель»; v259: и ещё три   // v244: «Полночь», «Бистро», «Вывеска» — виды v243; v248: «Модерн» — «Контур»
      expect(P.paletteOf(s.palette), s.id).toBeTruthy();
    }
    expect(A.DEFAULTS).toMatchObject({ theme: "dark", text: "normal", palette: "gold", look: "lens" });
    expect(A.matchStyle(A.DEFAULTS, A.STYLES[0])).toBe(true);
    expect(A.styleOf(cur).id).toBe("brand");
    expect(A.styleOf({ ...cur, look: "now" })).toBeNull();
  });
  it("черновик: что поменяется — только отличия; «Авто» не равно тёмной; перезапуск — только из-за цвета", () => {
    const sea = A.STYLES.find((s) => s.id === "sea");
    expect(A.draftDiff(cur, sea)).toEqual(["palette", "bg"]);   // v240: у «Моря» фон графит
    expect(A.describeDraft(cur, sea)).toBe("цвет «Сапфир», фон графит");
    expect(A.needsRestart(cur, sea)).toBe(true);
    const read = A.STYLES.find((s) => s.id === "read");
    expect(A.draftDiff(cur, read)).toEqual(["theme", "text"]);
    expect(A.describeDraft(cur, read)).toBe("тема светлая, текст крупный");
    expect(A.needsRestart(cur, read)).toBe(false);
    // v244: у «как было» и углы с плотностью; v246: и светлый фон с картинкой
    expect(A.draftDiff({ ...cur, corners: "soft", density: "airy", lbg: "cream", wall: "none", theme: "auto" }, A.DEFAULTS)).toEqual(["theme"]);
    expect(A.describeDraft(cur, { palette: P.makeCustom(120, 0.5) })).toBe("цвет свой");
    expect(A.describeDraft(cur, { look: "now", palette: "rose" })).toBe("цвет «Роза», вид «Классика»");
    expect(A.draftDiff(cur, null)).toEqual([]);
  });
  it("черновик без совпавших полей; пустой — null", () => {
    expect(A.pruneDraft(cur, { theme: "dark", palette: "gold", label: "x" })).toBeNull();
    expect(A.pruneDraft(cur, { theme: "light", palette: "gold", label: "Для чтения" })).toEqual({ label: "Для чтения", theme: "light" });
  });
});

describe("v239 · экран «Внешний вид» (ui/appearance.jsx)", () => {
  beforeEach(() => { for (const k of Object.keys(store)) delete store[k]; P.paletteForTest("gold"); });
  const all = { T, a11y: false, look: "lens", big: false, themeAuto: false, onA11y: () => {}, onBig: () => {}, onThemeAuto: () => {}, onBack: () => {} };
  it("сверху вниз (v250): примерка, тема и текст, стили лентой, список разделов — цвет, вид, шрифт; в покое — без плашки и без «Вернуть как было»", async () => {
    const { AppearanceScreen } = await import("../ui/appearance.jsx");
    const html = R(h(AppearanceScreen, all));
    const at = (s) => html.indexOf(s);
    const order = ['data-appear="preview"', 'data-appear="text"', 'data-appear="styles"', 'data-appear="list"', 'data-appear-row="color"', 'data-appear-row="look"', 'data-appear-row="font"'].map(at);
    expect(order.every((x) => x > 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(html).not.toContain('data-appear="color"');   // v250: сами настройки — в шторке, она закрыта
    expect(html).toContain("Примерка");
    expect(html).toContain("так выглядит главная");
    expect(html).toMatch(/data-appear-fit="" data-fit-theme="dark" data-fit-text="normal" data-fit-look="lens" (data-fit-bg="warm" )?aria-hidden="true"/);
    expect(html).not.toContain("data-appear-apply");
    expect(html).not.toContain("data-appear-reset");
    expect(html).not.toContain("data-appear-custom");
  });
  it("готовые стили: шесть плиток со значком, текущий отмечен «сейчас»", async () => {
    const { AppearanceScreen } = await import("../ui/appearance.jsx");
    const html = R(h(AppearanceScreen, all));
    for (const s of A.STYLES) expect(html, s.id).toContain('data-style="' + s.id + '"');
    expect(html).toMatch(/data-style="brand" data-on="1" role="radio" aria-checked="true" aria-label="Фирменный, сейчас"/);
    expect(html).toMatch(/data-style="sea" role="radio" aria-checked="false" aria-label="Море"/);
    expect(html).toContain('data-style-strip=""');   // v250 (Доп. 576): лента — свой «+», свои, готовые; пояснение короче
    expect(html).toContain("нажми, чтобы примерить");
  });
  it("цвет: шесть готовых и «Свой цвет»; ползунки — когда свой цвет в силе", async () => {
    const { AppearanceScreen } = await import("../ui/appearance.jsx");
    let html = R(h(AppearanceScreen, { ...all, initialSheet: "color" }));   // v250: в шторке «Цвет»
    for (const p of P.PALETTES) expect(html, p.id).toContain('data-palette="' + p.id + '"');
    expect(html).toMatch(/data-palette="custom" role="radio" aria-checked="false" aria-label="Свой цвет"/);
    expect(html).toContain("любой оттенок");
    P.paletteForTest(P.makeCustom(205, 0.6));
    html = R(h(AppearanceScreen, { ...all, initialSheet: "color" }));
    expect(html).toMatch(/data-palette="custom" data-on="1" role="radio" aria-checked="true" aria-label="Свой цвет, сейчас"/);
    expect(html).toContain("data-appear-custom");
    // значение React на сервере пишет в конце тега
    expect(html).toMatch(/<input type="range" class="sa-ap-range" data-hue-slider="" min="0" max="359" step="1" aria-label="Оттенок"[^>]* value="205"\/>/);
    expect(html).toMatch(/<input type="range" class="sa-ap-range" data-chroma-slider="" min="25" max="115" step="1" aria-label="Насыщенность: спокойный или сочный"[^>]* value="60"\/>/);
    expect(html).toContain("Спокойный");
    expect(html).toContain("Сочный");
    expect(html).toContain("Яркость как у золота: текст читается при любом цвете.");   // v250: короче
    expect(html).toContain('data-appear-reset=""');   // свой цвет — не как было
  });
  it("тема: Тёмная, Светлая, Авто; «Авто» в силе — выбрана, с пояснением", async () => {
    const { AppearanceScreen } = await import("../ui/appearance.jsx");
    let html = R(h(AppearanceScreen, all));
    expect(html).toContain('role="radio" aria-checked="true" data-ql="Тема:dark"');
    expect(html).toContain('role="radio" aria-checked="false" data-ql="Тема:auto"');
    expect(html).not.toContain("Как на телефоне");
    html = R(h(AppearanceScreen, { ...all, themeAuto: true, a11y: true }));
    expect(html).toContain('role="radio" aria-checked="true" data-ql="Тема:auto"');
    expect(html).toContain("Как на телефоне: светлая днём, тёмная вечером, если так настроен телефон.");
    expect(html).toContain('data-appear-reset=""');   // «Авто» — не как было
    // без обработчика «Авто» — две кнопки, как было
    html = R(h(AppearanceScreen, { ...all, onThemeAuto: null }));
    expect(html).not.toContain('data-ql="Тема:auto"');
  });
  it("«Линза» на всём экране: переключатели — капсула с кольцом и стеклянная плашка выбранного, плитки — стекло", async () => {
    const { AppearanceScreen } = await import("../ui/appearance.jsx");
    const html = R(h(AppearanceScreen, all));
    expect((html.match(/data-lens-seg=""/g) || []).length).toBe(2);   // v250: на экране — «Тема» и «Текст»; остальные — в шторках
    const look = R(h(AppearanceScreen, { ...all, initialSheet: "look" })), font = R(h(AppearanceScreen, { ...all, initialSheet: "font" }));
    expect((look.match(/data-lens-seg=""/g) || []).length).toBe(4);   // v243: «Углы», «Плотность»
    expect((font.match(/data-lens-seg=""/g) || []).length).toBe(4);   // v248: «Шрифт», «Контраст»
    expect((look.match(/data-appear-tile=""/g) || []).length).toBe(A.STYLES.length);   // v243: видов семь; v252: виды — живые карточки (data-mat-tile)
    expect((look.match(/data-mat-tile=""/g) || []).length).toBe(14);   // v258: и «Пастель»; v259: и ещё три
    expect((R(h(AppearanceScreen, { ...all, initialSheet: "color" })).match(/data-appear-tile=""/g) || []).length).toBe(A.STYLES.length + 11);   // v259: +3 цвета;   // v258: цветов семь (и «Небо») + свой
    expect(html).toContain('aria-checked="true" data-ql="Тема:dark" data-lens-btn="tab"');
    expect(html).toContain('aria-checked="true" data-ql="Размер текста:normal" data-lens-btn="tab"');
    expect(html).not.toMatch(/aria-checked="false" data-ql="[^"]*" data-lens-btn/);
    expect((html.match(/data-appear-tile=""/g) || []).length).toBe(A.STYLES.length);   // v250: на экране — плитки стилей
    const src = rd("ui/appearance.jsx");
    expect(src).toContain('html.sa-lens [data-appear-tile]{background:var(--lk-glass)!important;border-color:transparent!important;');
    expect(src).toContain("html.sa-lens .sa-ap-range::-webkit-slider-thumb{box-shadow:0 0 0 3.5px var(--lk-ring)");
    expect(src).toContain("const CSS = pcss`");
  });
  it("«Вернуть как было» — когда что-то не как было; плашка «Применить»: что поменяется и перезапуск только из-за цвета", async () => {
    const { AppearanceScreen } = await import("../ui/appearance.jsx");
    const html = R(h(AppearanceScreen, { ...all, look: "now" }));
    expect(html).toContain('data-appear-reset=""');
    expect(html).toContain("Вернуть как было");
    const src = rd("ui/appearance.jsx");
    // v243 (Доп. 569): «Вернуть как было» — и углы с плотностью; v244 (Доп. 570): всё через примерку (углы и плотность — поля)
    expect(src).toContain('const reset = () => { vibrate("light"); if (!matchStyle(current, stock)) setDraft({ ...stock, label: "Как было", base: def.sa_style_base || "brand" }); };');   // v248: основа
    expect(src).toContain('{needsRestart(current, draft) ? " Приложение перезапустится, это пара секунд, всё сохранится." : ""}');
    // тема пишется до перезапуска (App сохраняет её после отрисовки — перезапуск бы опередил)
    // v244: «Применить» — lib/look-apply.js; там же тема пишется до перезапуска
    const la = rd("lib/look-apply.js");
    expect(la).toContain('else { localStorage.setItem("sa_theme_auto", "0"); localStorage.setItem("sa_a11y", to.theme === "light" ? "1" : "0"); }');
    expect(src).toContain('applyLook(current, to, { setTheme, also: () => setDraft(null), reopen: "appearance" });');
    // «сразу»-переключатели убирают своё поле из черновика
    // v242 (Доп. 568): то же, но плавно (smoothly) и с якорем на переключателе темы
    expect(src).toContain('const pickTheme = (v) => smoothly(() => { if (v === "auto") { if (onThemeAuto) onThemeAuto(true); } else if (onA11y) onA11y(v === "light"); drop("theme"); }, \'[data-ql-seg="Тема"]\');');
  });
  it("App передаёт «Авто»", () => {
    expect(rd("App.jsx")).toContain('<AppearanceScreen T={T} a11y={a11y} look={look} big={big} themeAuto={themeAuto} onA11y={setA11y} onBig={setTextSize} onThemeAuto={setAutoTheme} ');   // v240: и фон, размер, режим
  });
});
