// v240 (Доп. 566): «Внешний вид», вторая версия — фон тёмной темы (тёплый, графит, чёрный), текст в три размера
// ползунком с образцом «Аа», спокойный режим; стилей девять. Владелец: «Да, давай все» (идеи 6–8).
import { describe, it, expect, beforeEach } from "vitest";
import React from "react";
import { renderToString } from "react-dom/server";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { spawnSync } from "node:child_process";

const store = {};
globalThis.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; },
  get length() { return Object.keys(store).length; }, key: (i) => Object.keys(store)[i] ?? null };
globalThis.sessionStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
if (typeof globalThis.window === "undefined") globalThis.window = globalThis;
if (typeof globalThis.navigator === "undefined") globalThis.navigator = { userAgent: "node", onLine: true };

const TS = await import("../lib/textsize.js");
const BG = await import("../lib/backdrop.js");
const MO = await import("../lib/motion.js");
const AP = await import("../lib/appearance.js");
const { S, A, themeOf } = await import("../ui/styles");
const rd = (f) => readFileSync(f, "utf8");
const h = React.createElement;
const R = (el) => renderToString(el).replace(/<!-- -->/g, "");
const getOf = (o) => (k) => (k in o ? o[k] : null);
const T = { screen: {}, lessHead: {}, backBtn2: {}, lessHeadTitle: {}, modCard: {}, modTitle: { color: "#EFE4C8" }, modSub: { color: "#9C8760" }, modArrow: {}, para: {} };
const UIF = () => ["App.jsx", ...readdirSync("ui").filter((f) => /\.(jsx|js)$/.test(f)).map((f) => "ui/" + f)];

describe("v240 · версия и журнал", () => {
  it("сборка — последняя версия с тестом; Дополнение 566 со словами владельца, строки до 120", () => {
    const n = Number(/· сборка v(\d+)/.exec(rd("ui/menu-trainer.jsx"))[1]);
    const max = Math.max(...readdirSync("tests").map((f) => { const m = /^v(\d+)\.test\.js$/.exec(f); return m ? Number(m[1]) : 0; }));
    expect(n).toBe(max);
    expect(n).toBeGreaterThanOrEqual(240);
    const c = rd("CHANGES.md"), part = c.slice(c.indexOf("# Дополнение 566"));
    expect(part).toMatch(/^# Дополнение 566 — .*\(v240\)/);
    for (const w of ["Да, давай все", "графит", "чёрный", "Очень крупный", "Спокойный режим", "tools/claude/textsize-huge.mjs", "lib/backdrop.js",
      "lib/motion.js", "data-lens-switch"]) expect(part, w).toContain(w);
    const end = part.indexOf("\n# Дополнение", 10), own = end > 0 ? part.slice(0, end) : part;
    for (const line of own.split("\n")) expect(line.length, line).toBeLessThanOrEqual(120);
  });
});

describe("v240 · три размера текста (lib/textsize.js)", () => {
  beforeEach(() => { for (const k of Object.keys(store)) delete store[k]; TS.textForTest(false); });
  it("выбор: обычный, крупный, очень крупный; старое «Для чтения» — крупный, как было", () => {
    expect(TS.TEXT_LEVELS).toEqual(["normal", "big", "huge"]);
    expect(TS.textChoice(getOf({ sa_text: "huge" }))).toBe("huge");
    expect(TS.textChoice(getOf({ sa_text: "big" }))).toBe("big");
    expect(TS.textChoice(getOf({ sa_text: "giant" }))).toBe("normal");
    expect(TS.textChoice(getOf({ sa_a11y: "1" }))).toBe("big");
  });
  it("очень крупный — ещё шаг той же величины: 13 → 15 → 17; пиксели до половинки, доли — до сотых; без разницы — как крупный", () => {
    expect(TS.hugeOf(13, 15)).toBe(17);
    expect(TS.hugeOf(12.5, 13.5)).toBe(14.5);
    expect(TS.hugeOf(12, 13.25)).toBe(14.5);
    expect(TS.hugeOf(1.5, 1.6)).toBe(1.7);
    expect(TS.hugeOf(14, 14)).toBe(14);
    expect(TS.hugeOf(15, 13)).toBe(13);
    for (const [lv, want] of [[false, 13], [true, 15], ["huge", 17]]) { TS.textForTest(lv); expect(TS.tsize(13, 15)).toBe(want); }
  });
  it("смена: true/false — как было, имя — любой из трёх; классы sa-big и sa-huge", () => {
    const cls = new Set();
    globalThis.document = { documentElement: { classList: { toggle: (c, on) => (on ? cls.add(c) : cls.delete(c)) } } };
    try {
      TS.setTextSize("huge");
      expect([store.sa_text, TS.textLevel(), TS.bigText(), TS.hugeText()]).toEqual(["huge", 2, true, true]);
      expect([...cls].sort()).toEqual(["sa-big", "sa-huge"]);
      TS.setTextSize(true);
      expect([store.sa_text, TS.textLevel(), TS.hugeText()]).toEqual(["big", 1, false]);
      expect([...cls]).toEqual(["sa-big"]);
      TS.setTextSize(false);
      expect([store.sa_text, TS.textLevel(), TS.bigText()]).toEqual(["normal", 0, false]);
      expect([...cls]).toEqual([]);
    } finally { delete globalThis.document; }
  });
  it("переделка размеров: пары bigText() ? b : n → tsize(n, b); повторный запуск — 0; имя tsize нигде не перекрыто", () => {
    const left = [];
    for (const f of UIF()) { const m = rd(f).match(/bigText\(\) \? -?\d+(?:\.\d+)? : -?\d+(?:\.\d+)?/g); if (m) left.push(f + ":" + m.length); }
    expect(left).toEqual([]);
    expect(rd("ui/appearance.jsx")).toContain("labelStyle(tsize(13, 14))");
    expect(rd("App.jsx")).toMatch(/import \{ bigText, setTextSize, TEXT_EVENT, applyTextClass, tsize, textLevel \} from "\.\/lib\/textsize\.js";/);
    const r = spawnSync(process.execPath, ["tools/claude/textsize-huge.mjs", ".", "--dry"], { encoding: "utf8" });
    expect(r.stdout).toContain("[проба] размеров: 0, файлов: 0");
    const bad = [];
    for (const f of UIF()) rd(f).split("\n").forEach((ln, i) => { if (!/^import /.test(ln) && /\b(const|let|var|function)\s+tsize\b|[(,{]\s*tsize\s*(=|[,)}](?!\s*from))/.test(ln)) bad.push(f + ":" + (i + 1)); });
    expect(bad).toEqual([]);
  });
  it("CSS: у каждого правила крупного текста есть очень крупное — на 12 % больше", () => {
    let big = 0, huge = 0;
    for (const f of UIF()) { const s = rd(f); big += (s.match(/html\.sa-big [^{]+\{[^}]*font-size/g) || []).length; huge += (s.match(/html\.sa-huge [^{]+\{[^}]*font-size/g) || []).length; }
    expect(big).toBe(31);
    expect(huge).toBe(31);
    expect(rd("ui/table-css.js")).toContain("html.sa-big .tbm-act-s{font-size:13px}html.sa-huge .tbm-act-s{font-size:14.5px}");
    expect(rd("ui/mastery.jsx")).toContain("html.sa-huge .ms-hero-t{font-size:clamp(21.5px,6.6vw,24.5px)}");
  });
  it("стили темы: очень крупный — шрифты ещё на шаг; сочетания «как было» — те же S и A", () => {
    expect(themeOf(false, false)).toBe(S);
    expect(themeOf(true, true)).toBe(A);
    const hd = themeOf(false, true, true), hl = themeOf(true, true, true);
    let n = 0;
    for (const k of Object.keys(A)) {
      const a = A[k], s = S[k];
      if (!a || !s || typeof a.fontSize !== "number" || typeof s.fontSize !== "number") continue;
      if (a.fontSize > s.fontSize) { n++; expect(hd[k].fontSize, k).toBe(TS.hugeOf(s.fontSize, a.fontSize)); expect(hl[k].fontSize, k).toBe(TS.hugeOf(s.fontSize, a.fontSize)); }
      else expect(hd[k].fontSize, k).toBe(themeOf(false, true)[k].fontSize);
    }
    expect(n).toBeGreaterThan(10);
    expect(hd.app.background).toBe(S.app.background);   // цвета — от темы
    expect(themeOf(false, true, true)).toBe(hd);          // собирается один раз
  });
});

describe("v240 · фон тёмной темы (lib/backdrop.js)", () => {
  it("тёплый, графит, чёрный; неизвестное — тёплый; выбор пишется и сообщается", () => {
    expect(BG.BACKDROPS).toEqual(["warm", "graphite", "black", "navy", "forest"]);   // v258: и синий; v259: и хвоя
    expect(BG.BG_NAMES).toEqual({ warm: "Тёплый", graphite: "Графит", black: "Чёрный", navy: "Синий", forest: "Хвоя" });   // v258; v259: и хвоя
    expect(BG.backdropChoice(getOf({ sa_bg: "graphite" }))).toBe("graphite");
    expect(BG.backdropChoice(getOf({ sa_bg: "pink" }))).toBe("warm");
    BG.setBackdrop("black");
    expect([store.sa_bg, BG.backdrop()]).toEqual(["black", "black"]);
    BG.setBackdrop("nope");
    expect(BG.backdrop()).toBe("warm");
  });
  it("тёплый — тот же фон, что был; графит — серый без коричневого; чёрный — чёрный", () => {
    expect(BG.sceneOf("warm")).toContain("linear-gradient(160deg, #171208 0%, #1C1509 50%, #14110A 100%)");
    expect(BG.sceneOf("graphite")).toContain("linear-gradient(160deg, #19191C 0%, #1C1C20 50%, #121215 100%)");
    expect(BG.sceneOf("black")).toMatch(/#000000$/);
    expect([BG.solidOf("warm"), BG.solidOf("graphite"), BG.solidOf("black")]).toEqual(["#14110A", "#121215", "#000000"]);
  });
  it("App: фон сразу — сцена, корень, Telegram; заставка и шапка Telegram в index.html знают выбор", () => {
    const app = rd("App.jsx");
    // v246 (Доп. 572): картинка под стеклом и светлые фоны — цвет корня от них
    expect(app).toContain('const bg = (wallVisible && wallTop(wallSt.v, a11y, wallSt.p)) || (a11y ? lightSolidOf(lbgMode) : solidOf(bgMode));');
    // v246: сцена — sceneNow (тёмный фон, светлый фон или картинка под стеклом)
    expect(app).toContain("const scene = sceneNow(a11y, bgMode, lbgMode);");
    expect(app).toContain("}, [a11y, bgMode, lbgMode, wallSt, wallVisible, hcMode]);");   // v248: и контраст (цвета Telegram)
    // v242 (Доп. 568): и пояснения в уроках — в тон фона (блок с nb)
    expect(app).toContain('if (!a11y && bgMode !== "warm") {   // v240: фон тёмной темы; v242: и пояснения в уроках');
    expect(app).toContain("t = { ...t, app: { ...t.app, background: sceneOf(bgMode) }, note:");
    const html = rd("index.html");
    expect(html).toContain('try{var sbg={graphite:"#121215",black:"#000000",navy:"#141F36",forest:"#1A241F"}[localStorage.getItem("sa_bg")];if(sbg&&localStorage.getItem("sa_a11y")!=="1")document.getElementById("sa-splash").style.background=sbg;}catch(e){}');
    expect(html).toContain('var dk = "#14110A"; try { dk = { graphite: "#121215", black: "#000000", navy: "#141F36", forest: "#1A241F" }[localStorage.getItem("sa_bg")] || dk; } catch (e) {}');   // v258: и синий
  });
});

describe("v240 · спокойный режим (lib/motion.js)", () => {
  it("класс sa-calm, запись; «уменьшить движение» — да только в режиме и только на этот запрос", () => {
    const calls = [];
    const win = { matchMedia: (q) => { calls.push(q); return { matches: false, media: q, addEventListener() {} }; } };
    MO.calmForTest(false);
    MO.installCalmMatch(win);
    MO.installCalmMatch(win);   // второй раз не оборачивает
    expect(win.matchMedia("(prefers-reduced-motion: reduce)").matches).toBe(false);
    MO.calmForTest(true);
    expect(win.matchMedia("(prefers-reduced-motion: reduce)").matches).toBe(true);
    expect(win.matchMedia("(prefers-reduced-motion:reduce)").matches).toBe(true);
    expect(win.matchMedia("(prefers-color-scheme: light)").matches).toBe(false);
    expect(() => win.matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", () => {})).not.toThrow();
    MO.calmForTest(false);
    const cls = new Set();
    globalThis.document = { documentElement: { classList: { toggle: (c, on) => (on ? cls.add(c) : cls.delete(c)) } } };
    try { MO.setCalm(true); expect([store.sa_calm, [...cls]]).toEqual(["1", ["sa-calm"]]); MO.setCalm(false); expect([store.sa_calm, [...cls]]).toEqual(["0", []]); }
    finally { delete globalThis.document; }
  });
  it("правила: всё движение мгновенно, бесконечное — один раз; App ставит их при запуске; огни главной гаснут", () => {
    expect(MO.CALM_CSS).toContain("html.sa-calm *,html.sa-calm *::before,html.sa-calm *::after{animation-duration:.001ms!important;");
    expect(MO.CALM_CSS).toContain("animation-iteration-count:1!important;transition-duration:.001ms!important;");
    const app = rd("App.jsx");
    expect(app).toContain('installCalmMatch(); applyCalmClass();');
    expect(app).toContain('st.id = "sa-calm-css"; st.textContent = CALM_CSS;');
    expect(app).toContain('(a11y ? "|r" : "|d") + (big ? "+" : "") + (tlev === 2 ? "+" : "") + (calm ? "~" : "")');
    expect(rd("ui/screens-roleselect.jsx")).toContain("const eveLights = calmOn() ? null : eveLightsMode(new Date().getHours(), a11y);");
    expect(rd("tools/claude/demo-app/boot.js")).toContain('keep.add("sa_bg"); keep.add("sa_calm");');
  });
});

describe("v240 · стили и экран «Внешний вид»", () => {
  it("девять стилей; у тёмных — фон, у светлых фона нет (его не трогают)", () => {
    expect(AP.STYLES.map((s) => s.name).slice(0, 9)).toEqual(["Фирменный", "Для чтения", "Строгий", "Море", "Закат", "Пудра", "Сад", "Ночь", "Крупно"]);   // v244: и ещё три
    for (const s of AP.STYLES) { if (s.theme === "light") expect(s.bg, s.id).toBeUndefined(); else expect(BG.BACKDROPS, s.id).toContain(s.bg); }
    expect(AP.STYLES.find((s) => s.id === "night")).toMatchObject({ bg: "black", look: "now" });
    expect(AP.STYLES.find((s) => s.id === "large")).toMatchObject({ theme: "light", text: "huge" });
    const cur = { theme: "light", text: "big", palette: "gold", look: "lens", bg: "graphite", font: "serif", contrast: "normal" };   // v248: и шрифт с контрастом
    expect(AP.matchStyle(cur, AP.STYLES[1])).toBe(true);   // «Для чтения» не смотрит на фон
    expect(AP.describeDraft({ ...cur, theme: "dark", text: "normal" }, { bg: "black", text: "huge" })).toBe("текст очень крупный, фон чёрный");
    expect(AP.DEFAULTS).toEqual({ theme: "dark", text: "normal", palette: "gold", look: "lens", bg: "warm", corners: "soft", density: "airy", lbg: "cream", wall: "none", font: "serif", contrast: "normal",
      details: "auto" });   // v244: и углы с плотностью; v246: светлый фон и картинка; v248: шрифт, контраст; v265: детали вида
  });
  it("экран: фон — три варианта; текст — ползунок на три шага с образцом «Аа»; «Удобство» — спокойный режим", async () => {
    const { AppearanceScreen } = await import("../ui/appearance.jsx");
    const props = { T, a11y: false, look: "lens", big: true, themeAuto: false, onA11y: () => {}, onBig: () => {}, onThemeAuto: () => {},
      level: 2, bg: "graphite", calm: true, onBg: () => {}, onCalm: () => {}, onBack: () => {} };
    const html = R(h(AppearanceScreen, props));
    const fontSh = R(h(AppearanceScreen, { ...props, initialSheet: "font" }));   // v250 (Доп. 576): фон — в шторке «Шрифт и фон»
    for (const v of ["warm", "graphite", "black", "navy", "forest"]) expect(fontSh, v).toContain('data-ql="Фон:' + v + '"');   // v258: и синий
    expect(fontSh).toContain('role="radio" aria-checked="true" data-ql="Фон:graphite" data-lens-btn="tab"');
    expect(html).toContain("С засечками, фон графит");   // строка списка: что стоит
    // v242 (Доп. 568): ползунок — свой, тянется пальцем (SizeSlider): ручка role="slider" на третьей отметке
    expect(html).toContain('data-size-slider="" data-level="2"');
    expect(html).toContain('role="slider" tabindex="0" aria-label="Размер текста" aria-valuemin="0" aria-valuemax="2" aria-valuenow="2" aria-valuetext="Очень крупный"');
    expect(html).toContain('data-appear-aa=""');
    for (const w of ["Обычный", "Крупный", "Очень крупный", "Спокойный режим", "без огней и лишнего движения"]) expect(html, w).toContain(w);   // v250: переключатель — в списке
    expect(html).toContain('data-set="calm" role="switch" aria-checked="true" aria-label="Спокойный режим"');
    expect(html).toContain('data-lens-switch="on"');
    expect(html).toMatch(/data-appear-fit="" data-fit-theme="dark" data-fit-text="huge" data-fit-look="lens" data-fit-bg="graphite"/);
    expect((html.match(/data-style="/g) || []).length).toBe(30);   // v259: 30; v244: «Полночь», «Бистро», «Вывеска»; v248: «Терраса», «Модерн», «Сканди»; v252: «Галерея», «Камин», «Театр»; v258: «Пастель», «Ночная пастель», «Небо»
    // светлая тема: фон запоминается до тёмной
    const lt = R(h(AppearanceScreen, { ...props, a11y: true, initialSheet: "font" }));
    expect(lt).toContain("Фон виден в тёмной теме.");
    // без новых обработчиков — как в v239 (два размера кнопками, без фона и удобства)
    const old = R(h(AppearanceScreen, { ...props, level: null, onBg: null, onCalm: null, initialSheet: "font" }));
    expect(old).not.toContain("data-size-slider");
    expect(old).not.toContain('data-ql="Фон:');
    expect(old).not.toContain("Спокойный режим");
    expect(old).toContain('data-ql="Размер текста:big"');
  });
  it("стиль ставит в примерку и фон (у тёмных); «Вернуть как было» — тоже с фоном", () => {
    const src = rd("ui/appearance.jsx");
    // v248: стиль ставит в примерку свои поля — какие у него есть (фон — у тёмных)
    expect(src).toContain("const fromStyle = (st, base) => { const d = { label: st.name, base }; for (const k of FIELDS) if (st[k] != null) d[k] = st[k]; return d; };");
    expect(src).toContain("const pickStyle = (st) => { vibrate(\"light\"); setDraft(fromStyle(st, st.id)); };");
    expect(src).toContain('setDraft({ ...stock, label: "Как было", base: def.sa_style_base || "brand" })');   // v248: основа — «Фирменный»
    expect(rd("lib/look-apply.js")).toContain('if (diff.includes("bg")) setBackdrop(to.bg);');   // v244: «Применить» — lib/look-apply.js
  });
  it("переключатели в «Линзе» — стекло: «Аккаунт» и «Удобство»; App передаёт фон, размер и режим", () => {
    expect(rd("ui/home-look.jsx")).toContain('html.sa-lens [data-lens-switch]{background:var(--lk-glass)!important;');
    expect(rd("ui/screens-team.jsx")).toContain('<span aria-hidden="true" data-lens-switch={on ? "on" : ""} style={{ position:"relative", width:46, height:28,');
    expect(rd("App.jsx")).toContain("level={tlev} bg={bgMode} calm={calm} onBg={setBackdrop} onCalm={setCalm}");
  });
});
