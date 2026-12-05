// v236 (Доп. 562): сотрудник настраивает приложение под себя — цвет из готовых палитр и вид «Линза» или «Классика».
// Владелец: «Я думал про то, что бы сотрудник под себя настраивал. Но и мне нравится то что ты предложил в 3 варианте».
import { describe, it, expect } from "vitest";
import React from "react";
import { renderToString } from "react-dom/server";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { PALETTES, PALETTE_KEY, PALETTE_VENUE_KEY, HUE_LO, HUE_HI, BASE_HUE, paletteChoice, paletteForTest, paletteId, pcolor, pcss, prgb,
  remapRgb, relLum, toneOf, swatchOf, SAMPLE } from "../lib/palette.js";

const store = {};
globalThis.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
if (typeof globalThis.window === "undefined") globalThis.window = globalThis;
if (typeof globalThis.navigator === "undefined") globalThis.navigator = { userAgent: "node", onLine: true };

const rd = (f) => readFileSync(f, "utf8");
const h = React.createElement;
const R = (el) => renderToString(el).replace(/<!-- -->/g, "");
const hx = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
const ratio = (a, b) => { const [x, y] = [relLum(...hx(a)), relLum(...hx(b))].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
const hueOf = (s) => { const [r, g, b] = hx(s).map(lin);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), q = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * q, B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * q;
  return ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360; };
const ACCENTS = ["#C8A96E", "#C8A050", "#D4A85A", "#7A5D2A", "#8B6A30", "#E8C56A", "#D6B266", "#5C3D10", "#F4E2AE"];
const OTHER = ["#5DBB8A", "#E07878", "#EFE4C8", "#B5A78A", "#C98A3A", "#E0956B", "#D9C75B", "#9B8FC4", "#14110A", "#FFFFFF"];
const COLORED = PALETTES.filter((p) => p.hue != null);

describe("v236 · версия и журнал", () => {
  it("сборка — последняя версия с тестом; Дополнение 562 со словами владельца, строки до 120", () => {
    const n = Number(/· сборка v(\d+)/.exec(rd("ui/menu-trainer.jsx"))[1]);
    const max = Math.max(...readdirSync("tests").map((f) => { const m = /^v(\d+)\.test\.js$/.exec(f); return m ? Number(m[1]) : 0; }));
    expect(n).toBe(max);
    expect(n).toBeGreaterThanOrEqual(236);
    const c = rd("CHANGES.md"), part = c.slice(c.indexOf("# Дополнение 562"));
    expect(part).toMatch(/^# Дополнение 562 — .*\(v236\)/);
    for (const w of ["сотрудник под себя настраивал", "Внешний вид", "Золото", "Шампань", "Медь", "Изумруд", "Сапфир", "Роза",
      "контраст", "Классика", "перезапуск", "заставка", "tools/claude/palette-wrap.mjs"]) expect(part, w).toContain(w);
    const end = part.indexOf("\n# Дополнение", 10), own = end > 0 ? part.slice(0, end) : part;
    for (const line of own.split("\n")) expect(line.length, line).toBeLessThanOrEqual(120);
  });
});

describe("v236 · палитры (lib/palette.js)", () => {
  it("шесть палитр, золото первое и без оттенка; названия по-русски, ключи хранения", () => {
    expect(PALETTES.map((p) => p.id)).toEqual(["gold", "champagne", "copper", "emerald", "sapphire", "rose", "sky", "coral", "teal", "forest"]);   // v258: и «Небо»; v259: «Коралл», «Бирюза», «Хвоя»
    expect(PALETTES.map((p) => p.name)).toEqual(["Золото", "Шампань", "Медь", "Изумруд", "Сапфир", "Роза", "Небо", "Коралл", "Бирюза", "Хвоя"]);   // v258; v259
    expect(PALETTES[0].hue).toBeUndefined();
    expect([PALETTE_KEY, PALETTE_VENUE_KEY]).toEqual(["sa_palette", "sa_palette_venue"]);
    expect([HUE_LO, HUE_HI, BASE_HUE]).toEqual([69.5, 96, 80]);
  });
  it("выбор: своя палитра, иначе заведения, иначе золото; неизвестное — мимо; на странице гостя своя не идёт", () => {
    const get = (o) => (k) => (k in o ? o[k] : null);
    expect(paletteChoice(get({}), false)).toBe("gold");
    expect(paletteChoice(get({ sa_palette_venue: "emerald" }), false)).toBe("emerald");
    expect(paletteChoice(get({ sa_palette: "sapphire", sa_palette_venue: "emerald" }), false)).toBe("sapphire");
    expect(paletteChoice(get({ sa_palette: "neon", sa_palette_venue: "emerald" }), false)).toBe("emerald");
    expect(paletteChoice(get({ sa_palette: "gold", sa_palette_venue: "emerald" }), false)).toBe("gold");
    expect(paletteChoice(get({ sa_palette: "sapphire", sa_palette_venue: "copper" }), true)).toBe("copper");
    expect(paletteChoice(get({ sa_palette: "sapphire" }), true)).toBe("gold");
  });
  it("золото — те же строки, слово в слово (вид без палитры не меняется)", () => {
    paletteForTest("gold");
    expect(paletteId()).toBe("gold");
    for (const c of [...ACCENTS, ...OTHER, "rgba(200,169,110,0.35)", "#D4A85A44", "1px solid #C8A96E"]) expect(pcolor(c)).toBe(c);
    expect(pcss("0 0 0 1px rgba(214,178,102,0.55), 0 4px 12px #C8A96E")).toBe("0 0 0 1px rgba(214,178,102,0.55), 0 4px 12px #C8A96E");
    const v = "#123456";
    expect(pcss`a #C8A96E ${v} b rgba(139,106,48,.3)`).toBe(`a #C8A96E ${v} b rgba(139,106,48,.3)`);
    expect(prgb("#D6B266")).toBe("214,178,102");
    expect(prgb("#8B6A30")).toBe("139,106,48");
  });
  it("цветные палитры: яркость (WCAG) та же — контраст с тёмным и светлым фоном не меняется; оттенок — палитры", () => {
    for (const p of COLORED) {
      paletteForTest(p.id);
      for (const c of ACCENTS) {
        const m = pcolor(c);
        expect(m, p.id + " " + c).toMatch(/^#[0-9A-F]{6}$/);
        expect(m, p.id + " " + c).not.toBe(c);
        expect(Math.abs(relLum(...hx(m)) - relLum(...hx(c))) / relLum(...hx(c)), p.id + " " + c).toBeLessThan(0.02);
        for (const bg of ["#14110A", "#EFE6D2", "#FBF5E8"]) expect(Math.abs(ratio(m, bg) - ratio(c, bg)), p.id + " " + c + " " + bg).toBeLessThan(0.12);
      }
      const d = Math.abs(((hueOf(pcolor("#C8A96E")) - p.hue + 540) % 360) - 180);
      expect(d, p.id).toBeLessThan(14);
    }
    paletteForTest("gold");
  });
  it("смысловые цвета не меняются ни в одной палитре: зелёный, красный, крем, медь, янтарь, жёлтый, сиреневый, фон", () => {
    for (const p of COLORED) {
      paletteForTest(p.id);
      for (const c of OTHER) expect(pcolor(c), p.id + " " + c).toBe(c);
      expect(remapRgb(...hx("#C98A3A"), p)).toBeNull();   // виски, 69,4 — ниже семьи золота
      expect(remapRgb(...hx("#D9C75B"), p)).toBeNull();   // жёлтый, 99,9 — выше
    }
    paletteForTest("gold");
  });
  it("форма записи сохраняется: прозрачность rgba и #RRGGBBAA, цвета внутри строки, тег шаблона не трогает вставки", () => {
    paletteForTest("sapphire");
    const g = pcolor("#C8A96E");
    expect(pcolor("#C8A96E55")).toBe(g + "55");
    expect(pcolor("rgba(200,169,110,0.35)")).toBe(`rgba(${hx(g).join(",")},0.35)`);
    expect(pcolor("rgb(200,169,110)")).toBe(`rgb(${hx(g).join(",")})`);
    expect(pcss("1px solid #C8A96E")).toBe("1px solid " + g);
    expect(pcss`border:1px solid #C8A96E;color:${"#C8A96E"}`).toBe("border:1px solid " + g + ";color:#C8A96E");
    expect(prgb("#C8A96E")).toBe(hx(g).join(","));
    paletteForTest("gold");
  });
  it("образцы для экрана выбора: toneOf — та же переделка, что у палитры, золото — как есть; swatchOf — акцент темы", () => {
    for (const p of COLORED) {
      for (const c of [SAMPLE.dark.accent, SAMPLE.light.accent, SAMPLE.dark.fill, SAMPLE.light.fill, SAMPLE.dark.hi, SAMPLE.light.hi]) {
        const r = remapRgb(...hx(c), p);
        expect(toneOf(p.id, c)).toBe("#" + r.map((n) => n.toString(16).padStart(2, "0").toUpperCase()).join(""));
      }
      expect(swatchOf(p.id)).toBe(toneOf(p.id, "#C8A96E"));
      expect(swatchOf(p.id, true)).toBe(toneOf(p.id, "#7A5D2A"));
    }
    expect(toneOf("gold", "#C8A96E")).toBe("#C8A96E");
    expect(toneOf("нет", "#C8A96E")).toBe("#C8A96E");
  });
});

describe("v236 · обёртка цветов (tools/claude/palette-wrap.mjs)", () => {
  it("цвета интерфейса обёрнуты: токены, правки, CSS-переменные линзы; повторный запуск ничего не меняет", () => {
    const t = rd("ui/tokens.js");
    for (const w of ['export const GOLD = pcolor("#C8A96E");', 'export const GOLD_INK = pcolor("#7A5D2A");', "sp:   { dark: GOLD,      light: GOLD_INK },"]) expect(t, w).toContain(w);
    const look = rd("ui/home-look.jsx");
    expect(look).toContain('html.sa-lens [data-lens="glyph"]{--g:${prgb("#D6B266")};');
    expect(look).toContain('html.sa-lens.sa-light [data-lens="glyph"]{--g:${prgb("#8B6A30")}}');
    expect(look).toContain('[data-glyph-kind="warn"]{--g:228,179,106}');   // внимание — янтарь, как был
    expect(rd("ui/screens-roleselect.jsx")).toContain('return a11y ? `rgba(${prgb("#8B6A30")},${0.30 * k})` :');
    // обёртка нужна TypeScript из песочницы; на GitHub его нет — там проверка пропускается
    if (!existsSync("/home/claude/.npm-global/lib/node_modules/typescript")) return;
    const r = spawnSync(process.execPath, ["tools/claude/palette-wrap.mjs", ".", "--dry"], { encoding: "utf8" });
    expect(r.stdout).toContain("[проба] обёрнуто цветов: 0, файлов: 0");
  });
  it("смысловое не тронуто: медали, треки, вино, смены, настроение, предупреждения, наборы цветов людей и столов", () => {
    expect(rd("lib/tracks.js")).not.toContain("lib/palette");
    expect(rd("lib/bottle-art.js")).not.toContain("lib/palette");
    const mc = rd("ui/mastery-card.jsx");
    expect(mc).toContain('["#8C7F66", "#C98B5F", "#C9CED6", "#E8C56A"]');   // tierColor — металлы как есть
    expect(rd("ui/screens-dialogue.jsx")).toContain('const MOOD_C = ["#E07878", "#C8905A", "#C8A96E", "#8FB890", "#5DBB8A"];');
    expect(rd("ui/together.jsx")).toContain('const PC_DARK = ["#E8C56A", "#9CC7A8",');
    expect(rd("ui/wine-train.jsx")).toContain('const TINT = { sparkling: "#E8D9A4", white: "#E6CF7E",');
    expect(rd("ui/server.jsx")).toMatch(/warn: "#E4B36A"/);
    expect(rd("ui/schedule.jsx")).not.toMatch(/SHIFT_COLORS[^\n]*(pcolor|pcss)\(/);
  });
  it("имена палитры нигде не перекрыты своими: вызов цвета внутри функции с локальным pcolor ушёл бы не туда", () => {
    // так было с коротким pc: в графике pc — проценты часа, и цвет в листе дня становился NaN (e2e-v219 GEN)
    const files = [];
    const walk = (d) => { for (const f of readdirSync(d, { withFileTypes: true })) { const p = d + "/" + f.name; if (f.isDirectory()) walk(p); else if (/\.(js|jsx)$/.test(f.name)) files.push(p); } };
    walk("ui"); walk("lib"); files.push("App.jsx");
    const bad = [];
    for (const f of files) {
      if (f === "lib/palette.js") continue;
      rd(f).split("\n").forEach((ln, i) => {
        if (/^import /.test(ln)) return;
        if (/\b(const|let|var|function)\s+(pcolor|pcss|prgb)\b|[(,{]\s*(pcolor|pcss|prgb)\s*(=|[,)}](?!\s*from))/.test(ln)) bad.push(f + ":" + (i + 1));
      });
    }
    expect(bad).toEqual([]);
    expect(rd("ui/schedule.jsx")).toContain("pc = (h) => +(((h - H0) / span) * 100).toFixed(3);");   // своё pc графика на месте
  });
  it("ни одного золотого rgba(…, ${…}) мимо палитры: разорванный цвет обёртка не видит", () => {
    const files = [];
    const walk = (d) => { for (const f of readdirSync(d, { withFileTypes: true })) { const p = d + "/" + f.name; if (f.isDirectory()) walk(p); else if (/\.(js|jsx)$/.test(f.name)) files.push(p); } };
    walk("ui"); walk("lib"); files.push("App.jsx");
    const bad = [];
    for (const f of files) {
      if (/^(lib\/palette|lib\/tracks|lib\/bottle-art)\.js$/.test(f) || /(print|pdf|-image)\.(js|jsx)$/.test(f)) continue;
      for (const m of rd(f).matchAll(/rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*\$\{/g)) {
        if (COLORED.some((p) => remapRgb(+m[1], +m[2], +m[3], p))) bad.push(f + ": " + m[0]);
      }
    }
    expect(bad).toEqual([]);
  });
});

describe("v236 · «Внешний вид» (ui/appearance.jsx)", () => {
  const T = { screen: {}, lessHead: {}, backBtn2: {}, lessHeadTitle: {}, modCard: {}, modTitle: { color: "#EFE4C8" }, modSub: { color: "#9C8760" }, modArrow: {}, para: {} };
  it("шесть цветов кружками, выбран текущий, образец; «Применить» — только когда выбран другой", async () => {
    const { AppearanceScreen } = await import("../ui/appearance.jsx");
    // v250 (Доп. 576): цвет — в шторке раздела «Цвет» (строка списка; initialSheet — открыть её сразу)
    const html = R(h(AppearanceScreen, { T, a11y: false, look: "lens", onBack: () => {}, initialSheet: "color" }));
    expect(html).toContain("Внешний вид");
    expect(html).toContain('data-appear-sheet="color"');
    expect(html).toContain('aria-label="Цвет приложения"');
    for (const p of PALETTES) expect(html, p.id).toContain('data-palette="' + p.id + '"');
    expect((html.match(/role="radio"/g) || []).length).toBe(41);   // v259: 29 + три цвета и девять стилей; v239: 6 цветов + свой + готовые стили (v248: 15; v252: 18); v250: виды, углы и плотность — в своей шторке; v258: 7 цветов, 21 стиль
    expect(html).toMatch(/data-palette="gold" data-on="1" role="radio" aria-checked="true" aria-label="Золото, сейчас"/);
    expect(html).toContain('data-appear-fit=""');   // v239: вместо образца — примерка (мини-главная)
    expect(html).not.toContain("data-appear-apply");
    expect(html).toContain("Медали, треки и вино остаются своими.");   // v250: короче, в шапке шторки
  });
  it("вид: «Линза» и «Классика», выбран текущий; меняется сразу", async () => {
    const { AppearanceScreen } = await import("../ui/appearance.jsx");
    const lens = R(h(AppearanceScreen, { T, a11y: true, look: "lens", onBack: () => {}, initialSheet: "look" }));   // v250: вид — в шторке «Вид»
    expect(lens).toMatch(/data-look-opt="lens" data-mat-tile="" data-on="1"[^>]*role="radio" aria-checked="true" aria-label="Линза"/);   // v252: живая карточка
    expect(lens).toMatch(/data-look-opt="now" data-mat-tile=""[^>]*role="radio" aria-checked="false" aria-label="Классика"/);
    const now = R(h(AppearanceScreen, { T, a11y: false, look: "now", onBack: () => {}, initialSheet: "look" }));
    expect(now).toMatch(/data-look-opt="now" data-mat-tile="" data-on="1"[^>]*role="radio" aria-checked="true"/);
    expect(now).toContain("Материал кнопок и карточек на всех экранах.");
    const src = rd("ui/appearance.jsx");
    // v244 (Доп. 570): «Применить» — lib/look-apply.js (то же, что у кисти): перезапуск с возвратом сюда
    expect(src).toContain('applyLook(current, to, { setTheme, also: () => setDraft(null), reopen: "appearance" });');
    expect(src).toContain('try { if (sheet && needsRestart(current, draft)) sessionStorage.setItem(SHEET_KEY, sheet); } catch (e) {}');   // v250: и та же шторка
    const la = rd("lib/look-apply.js");
    expect(la).toContain("try { if (reopen) sessionStorage.setItem(REOPEN_KEY, reopen); if (toast) sessionStorage.setItem(LOOK_TOAST_KEY, toast); } catch (e) {}");
    expect(la).toContain("if (p && p.id === CUSTOM_ID) setPalette(CUSTOM_ID, { spec: p }); else setPalette(p ? p.id : null);");   // v239: и свой цвет
    expect(src).toContain("setHomeLook(v);");
  });
  it("вход — карточка в «Аккаунте»; экран в App; после перезапуска — снова «Внешний вид»; меню пишет «Цвет и вид»", () => {
    const team = rd("ui/screens-team.jsx");
    expect(team).toMatch(/export \{ AppearanceScreen(, QuickLook)? \} from "\.\/appearance";/);
    expect(team).toContain("onTrainingCard, onAppearance = null, a11y = false");
    expect(team).toContain('data-account-appearance=""');
    expect(team).toContain(">Тема, текст, шрифт, цвет и вид</div>");   // v237: и тема с размером текста; v248: и шрифт, в одну строку
    const app = rd("App.jsx");
    expect(app).toContain('const AppearanceScreen = lazyOf(loadTeamScreens, "AppearanceScreen");');
    expect(app).toContain('onAppearance={() => navigate("appearance")}');
    expect(app).toMatch(/<AppearanceScreen T=\{T\} a11y=\{a11y\} look=\{look\} [^>]*onBack=\{\(\) => goBack\("profile"\)\}\s+shiftOf=\{/);   // v237: и тема с размером текста; v249: и капсула (toolsCtx)
    expect(app).toContain('if (sessionStorage.getItem("sa_reopen") === "appearance") { sessionStorage.removeItem("sa_reopen"); screenRef.current = "appearance"; setScreen("appearance"); }');
    expect(app).toContain('sub:"Цвет, текст и вид, «Для чтения», карта обучения, выход"');   // v237
  });
});

describe("v236 · заставка в палитре (index.html)", () => {
  it("цвета «SA» на заставке посчитаны заранее и совпадают с lib/palette.js; на странице гостя — золото", () => {
    const html = rd("index.html");
    const m = /var SA_PAL=(\{[^;]*\});/.exec(html);
    expect(m).not.toBeNull();
    const pal = JSON.parse(m[1]);
    expect(Object.keys(pal).sort()).toEqual(COLORED.map((p) => p.id).sort());
    for (const p of COLORED) expect(pal[p.id], p.id).toEqual(["#C8A96E", "#8B6A30", "#5A431B"].map((c) => toneOf(p.id, c)));
    expect(html).toContain('if(!/[?&]thanks=/.test(location.search)){var SA_PAL=');
    // v239 (Доп. 565): свой цвет и своё «Золото» сильнее стиля заведения
    expect(html).toContain('var own=localStorage.getItem("sa_palette"),pal=SA_PAL[own]||null;');
    expect(html).toContain('if(!pal&&!own)pal=SA_PAL[localStorage.getItem("sa_palette_venue")]||null;');
    expect(html).toContain('(light ? (window.__saPal ? window.__saPal[2] : "#5A431B") : (window.__saPal ? window.__saPal[0] : "#C8A96E"))');
  });
});

describe("v236 · демо", () => {
  it("цвет — настройка телефона: смена человека в демо его не сбрасывает; строка «Вид» следит за приложением", () => {
    const b = rd("tools/claude/demo-app/boot.js");
    expect(b).toContain('keep.add("sa_palette"); keep.add("sa_palette_venue");');
    expect(b).toContain("window.addEventListener(LOOK_EVENT, lookUpd);");
  });
});
