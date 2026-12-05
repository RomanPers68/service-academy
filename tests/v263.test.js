// v263 (Доп. 589): у каждого вида свой характер, не только цвет. Владелец: «Да, продолжаем😉 Главное, что бы каждая
// темя имела индивидуальность не только в цвете но и в общем стиле😉». Форма углов, тени, подписи, полоски прогресса,
// клетки календаря, шрифт готовых стилей, герой пустого экрана, читаемость.
import { describe, it, expect, beforeEach } from "vitest";
import { readFileSync, readdirSync } from "node:fs";

const store = {}, sess = {};
globalThis.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; },
  get length() { return Object.keys(store).length; }, key: (i) => Object.keys(store)[i] ?? null };
globalThis.sessionStorage = { getItem: (k) => (k in sess ? sess[k] : null), setItem: (k, v) => { sess[k] = String(v); }, removeItem: (k) => { delete sess[k]; } };
if (typeof globalThis.window === "undefined") globalThis.window = globalThis;

const P = await import("../lib/palette.js");
const M = await import("../lib/materials.js");
const A = await import("../lib/appearance.js");
const FL = await import("../ui/look-feel.js");
const SH = await import("../ui/look-shape.js");
const HE = await import("../ui/look-hero.js");
const TK = await import("../ui/tokens.js");
const rd = (f) => readFileSync(f, "utf8");
const clear = (o) => { for (const k of Object.keys(o)) delete o[k]; };
beforeEach(() => { clear(store); clear(sess); P.paletteForTest("gold"); });
const X = FL.FEEL_X;
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\#]/g, "\\$&");
const lum = (hex) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

describe("v263 · версия и журнал", () => {
  it("сборка — последняя версия с тестом; Дополнение 589 со словами владельца и проверками, строки до 120", () => {
    const n = Number(/· сборка v(\d+)/.exec(rd("ui/menu-trainer.jsx"))[1]);
    const max = Math.max(...readdirSync("tests").map((f) => { const m = /^v(\d+)\.test\.js$/.exec(f); return m ? Number(m[1]) : 0; }));
    expect(n).toBe(max);
    expect(n).toBeGreaterThanOrEqual(263);
    const c = rd("CHANGES.md"), part = c.slice(c.indexOf("# Дополнение 589"));
    expect(part).toMatch(/^# Дополнение 589 — .*\(v263\)/);
    for (const w of ["Главное, что бы каждая темя имела индивидуальность не только в цвете но и в общем стиле😉", "Да, продолжаем😉",
      "ui/look-shape.js", "ui/look-hero.js", "Строгие углы", "Проверки"]) expect(part, w).toContain(w);
    const end = part.indexOf("\n# Дополнение", 10), own = end > 0 ? part.slice(0, end) : part;
    expect(own).not.toContain("ЗАПОЛНИТЬ");
    for (const line of own.split("\n")) expect(line.length, line).toBeLessThanOrEqual(120);
  });
});

describe("v263 · форма вида вставляется последней", () => {
  it("SHAPE_CSS — после FEEL_CSS; у правил видов — сила v262 (три :not(#…)); без undefined", () => {
    const src = rd("ui/look-skins.js");
    expect(src).toContain('import { SHAPE_CSS } from "./look-shape.js";');
    const a = src.indexOf('st.textContent += "\\n" + FEEL_CSS;'), b = src.indexOf('st.textContent += "\\n" + SHAPE_CSS;');
    expect(a).toBeGreaterThan(0);
    expect(b).toBeGreaterThan(a);
    expect(SH.SHAPE_LOOKS).toEqual(["pastel", "relief", "blot", "moss"]);
    for (const k of SH.SHAPE_LOOKS) for (const line of SH.shapeCss(k).split("\n")) expect(line, line.slice(0, 90)).toContain(X);
    expect(SH.SHAPE_CSS).not.toContain("undefined");
    expect(SH.SHAPE_CSS.length).toBeLessThan(80000);   // v264: и правки по снимкам (меню слева, график, линза)
  });
});

describe("v263 · форма углов — своя у каждого вида", () => {
  it("карточки, кнопки, кружки: облако, клавиши, наклейка, лист — четыре разные формы", () => {
    const S = SH.SHAPES;
    expect(new Set(SH.SHAPE_LOOKS.map((k) => S[k].card)).size).toBe(4);
    expect(new Set(SH.SHAPE_LOOKS.map((k) => S[k].btn)).size).toBe(4);
    expect(S.pastel.btn).toBe("999px");   // «Пастель» — всё круглое
    expect(S.relief.btn).toBe("14px");    // «Рельеф» — клавиши
    expect(S.relief.disc).toBe("32%");    // кружки — мягкие квадраты
    expect(S.blot.card).toContain(" / ");   // «Клякса» — неровные углы: свой радиус по ширине и по высоте
    expect(S.moss.card).toBe("30px 6px");   // «Мох» — лист: два угла скруглены, два почти острые
    expect(S.moss.disc).toBe("50% 14%");
    for (const k of SH.SHAPE_LOOKS) for (const key of ["card", "tile", "btn", "seg", "tab", "tag", "disc", "bar", "lens", "cell"]) expect(S[k][key], k + "." + key).toBeTruthy();
  });
  it("форма — только без строгих углов (выбор человека сильнее); лицо человека — всегда кругом", () => {
    for (const k of SH.SHAPE_LOOKS) {
      const css = SH.shapeCss(k);
      // правила одной формы углов («{border-radius:…}») — все без строгих углов
      // v265 (Доп. 591): форма — деталью вида: у вида, пока форма «как у вида», и у любого вида с этой формой
      for (const line of css.split("\n")) if (/\{border-radius:[^;]*!important\}$/.test(line)) expect(line.slice(0, 60), k).toMatch(/^html:not\(\.sa-corner-strict\):is\(\.sa-lk-/);
      expect(css).toContain("html:not(.sa-corner-strict):is(.sa-lk-" + k + ":not(.sa-d-sh),.sa-d-sh-" + SH.SHAPE_OF[k] + ") :is([data-lens-card]");
    }
    // v264: и аватар в шапке «Я»; с лишним :not(#sa-face) — иначе правило кружков (в его :is() есть класс) сильнее
    expect(SH.shapeCss("moss")).toContain(':is([data-lens="person"],[data-lens="avatar"],[data-hub-mark="avatar"])' + X + ":not(#sa-face){border-radius:50%!important}");
    expect(SH.shapeCss("relief")).toContain(':is([data-lens="person"],[data-lens="avatar"],[data-hub-mark="avatar"])' + X + ":not(#sa-face){border-radius:50%!important}");
    expect(SH.shapeCss("pastel")).not.toContain('[data-lens="avatar"])' + X + "{border-radius:50%");   // у «Пастели» и так круг
  });
  it("видимый круг кружков инструментов и SOS — в ::before и ::after: отдельные правила, не в :is()", () => {
    const r = SH.shapeCss("relief");
    expect(r).toContain(":is(.sa-look-lens [data-tool-disc],.sa-look-lens [data-sos-disc])" + X + "::before{border-radius:32%!important}");
    expect(r).toContain(":is(.sa-look-lens [data-tool-disc],.sa-look-lens [data-sos-disc])" + X + "::after{border-radius:32%!important}");
    for (const k of SH.SHAPE_LOOKS) expect(SH.shapeCss(k)).not.toMatch(/:is\([^{]*::(before|after)[^{]*\)/);
    expect(rd("ui/tabbar.jsx")).toContain('<div data-bar-lens="" style={{');
    expect(r).toContain("[data-bar-lens])" + X + "{border-radius:15px!important}");
  });
});

describe("v263 · тени: «Клякса» — наклейка, «Мох» — бумага", () => {
  it("«Клякса»: сдвинутая чернильная тень у карточек, кнопок, кружков; нажатое уходит в неё (без «Спокойного режима»)", () => {
    const b = SH.shapeCss("blot"), L = M.BLOT.line[1];
    expect(b).toContain("{box-shadow:0 0 0 2px " + L + ",4px 4px 0 2px " + L + "!important}");
    expect(b).toContain("{box-shadow:inset 0 0 0 2px " + L + ",3px 3px 0 0 " + L + "!important}");
    // v265: сдвиг — деталью «Нажатие» («Штамп»), тени — деталью «Объём» (пока как у вида)
    expect(b).toContain("html:not(.sa-calm):is(.sa-lk-blot:not(.sa-d-pr),.sa-d-pr-stamp) :is([data-lens-btn=\"main\"]");
    expect(b).toMatch(/html:not\(\.sa-calm\):is\(\.sa-lk-blot:not\(\.sa-d-pr\),\.sa-d-pr-stamp\) :is\([^{]*\):active[^{]*\{transform:translate\(3px,3px\)!important\}/);
    expect(b).toContain("html.sa-light.sa-lk-blot:not(.sa-d-dp) :is([data-lens-card]");
    expect(b).toContain("[data-now-card]>[data-now-shadow]" + X + "{box-shadow:4px 4px 0 0 " + L + "!important}");   // у билета вырезы — маской
    expect(b).toContain("[data-lens-tag]" + X + "{box-shadow:inset 0 0 0 1.5px");
  });
  it("«Мох»: без двух теней «Рельефа» — тонкая кромка и мягкая тень книзу (lib/materials.js MOSS)", () => {
    for (const i of [0, 1]) {
      for (const k of ["shadow", "drop"]) { expect(M.MOSS[k][i]).toMatch(/^0 0 0 1px rgba\(/); expect(M.MOSS[k][i]).not.toMatch(/-\d+px -\d+px/); }
      expect(M.MOSS.btnShadow[i]).toMatch(/^0 8px 18px -8px rgba\(/);
    }
    expect(M.RELIEF.shadow[1]).toMatch(/^-6px -6px 14px/);   // «Рельеф» — как был: выпуклость — его характер
    const m = SH.shapeCss("moss");
    expect(m).toContain("[data-now-card]>div:first-of-type" + X + "{box-shadow:inset 0 0 0 1px rgba(31,74,46,0.13)!important}");
  });
});

describe("v263 · полоски прогресса и календарь в характере вида", () => {
  it("метки data-prog у полосок «Моей статистики» и рейтинга; шаги треков — data-track-bar", () => {
    expect((rd("ui/screens-gamification.jsx").match(/<div data-prog="" style=\{\{/g) || []).length).toBe(4);
    expect(rd("ui/tracks-row.jsx")).toContain("data-track-bar=");
  });
  it("«Пастель» — толстая мягкая с бликом, «Рельеф» — желобок, «Клякса» — обводка и штриховка, «Мох» — стебель с листком", () => {
    const p = SH.shapeCss("pastel"), r = SH.shapeCss("relief"), b = SH.shapeCss("blot"), m = SH.shapeCss("moss");
    expect(p).toContain(":is([data-prog],[data-track-bar])" + X + "{height:7px!important;border-radius:999px!important");
    expect(r).toContain("{height:10px!important;padding:2px!important;box-sizing:border-box!important;border-radius:999px!important;overflow:hidden!important;background:" + M.RELIEF.card[1]);
    expect(b).toContain("repeating-linear-gradient(-45deg,");
    expect(m).toContain(">*::after{content:\"\";position:absolute;right:-8px;");
    expect(m).toContain("border-radius:0 100% 0 100%");
  });
  it("клетки «Моего месяца»: метки смены и сегодня; у вида своя форма и глубина", () => {
    const s = rd("ui/schedule.jsx");
    expect(s).toContain('data-cal-sh={sh ? "" : undefined} data-cal-today={isT ? "" : undefined}');
    const r = SH.shapeCss("relief");
    expect(r).toContain("[data-cal-day]:not([data-cal-sh])" + X + "{background:" + M.RELIEF.card[1] + "!important;border-color:transparent!important;box-shadow:" + M.RELIEF.inset[1]);
    expect(SH.shapeCss("blot")).toContain("[data-cal-day]" + X + "{border:2px solid " + M.BLOT.line[1] + "!important}");
    expect(SH.shapeCss("moss")).toContain(":is([data-cal-day])" + X + "{border-radius:13px 3px!important}");
  });
});

describe("v263 · подписи и шрифт", () => {
  it("labelStyle — с меткой --sa-lbl; «Рельеф» — прямые подписи, «Клякса» — от руки (Marck Script крупнее)", () => {
    expect(TK.labelStyle(13)["--sa-lbl"]).toBe("1");
    const r = SH.shapeCss("relief"), b = SH.shapeCss("blot");
    expect(r).toContain(':is([style*="--sa-lbl"],[data-now-tag],[data-shift-wish],[data-tracks-quote]>span)' + X + "{font-style:normal!important");
    expect(b).toContain("{font-family:" + SH.HAND_FAMILY + "!important;font-style:normal!important");
    expect(SH.HAND_FACE).toContain("font-family:\"SA Hand\"");
    expect(SH.HAND_FACE).toContain("size-adjust:128%");
    expect(SH.HAND_FACE).toContain("marck-script.woff");
    expect(rd("ui/table-css.js")).toContain("export const HAND_FONT_URL = new URL(\"../assets/fonts/marck-script.woff\", import.meta.url).href;");
  });
  it("готовые стили задают шрифт: «Пастель», «Рельеф», «Клякса» — без засечек; «Рассвет», «Сумерки», «Мох», «Терракота» — с ними", () => {
    const f = Object.fromEntries(A.STYLES.map((s) => [s.id, s.font]));
    for (const id of ["pastel", "pastelnight", "relief", "reliefnight", "blot", "blotnight"]) expect(f[id], id).toBe("sans");
    for (const id of ["dawn", "dusk", "moss", "mossnight", "terracotta"]) expect(f[id], id).toBe("serif");
    expect(f.brand).toBeUndefined();   // у прежних стилей шрифт — свой, как был
    const cur = { ...A.DEFAULTS, font: "sans" };
    expect(A.describeDraft(cur, A.STYLES.find((s) => s.id === "moss"))).toContain("шрифт с засечками");
  });
  it("примерка «Внешнего вида» — в форме вида: углы, кружки, тень «Кляксы»", () => {
    expect(SH.fitRadius("lens", 14)).toBe(14);
    expect(SH.fitRadius("pastel", 14)).toBe(19);
    expect(SH.fitRadius("moss", 14)).toBe("20px 4px");
    expect(SH.fitRadius("blot", 14)).toBe("18px 11px 16px 13px / 13px 17px 11px 18px");
    expect(SH.fitDisc("relief")).toBe("32%");
    expect(SH.fitDisc("frost")).toBe("50%");
    expect(SH.fitCardExtra("blot", true)).toBe(",3px 3px 0 2px " + M.BLOT.line[1]);
    expect(SH.fitCardExtra("moss", true)).toBe("");
    const ap = rd("ui/appearance.jsx");
    expect(ap).toContain("const R = (r) => (strict ? Math.min(r, 6) : fitRadius(shLook, r))");   // v265: форма — по деталям вида
    expect((ap.match(/borderRadius: discR/g) || []).length).toBe(3);
  });
});

describe("v263 · герой пустого экрана", () => {
  it("«Клякса», «Мох», «Пастель» — свой рисунок вместо значка; «Горы» — солнце над горами; «Рельеф» — выпуклый квадрат", () => {
    const css = HE.HERO_CSS;
    // v265 (Доп. 591): рисунок — деталью вида: у вида, пока рисунок «как у вида», и у любого вида с выбранным рисунком
    const PICS = "html:is(.sa-lk-pastel:not(.sa-d-ar),.sa-lk-blot:not(.sa-d-ar),.sa-lk-moss:not(.sa-d-ar),.sa-d-ar-sky,.sa-d-ar-peaks,.sa-d-ar-blots,.sa-d-ar-leaves)";
    expect(css).toContain(PICS + " [data-look-hero]{display:block!important;width:120px!important;height:90px!important;");
    expect(css).toContain(PICS + " [data-look-hero]>*{visibility:hidden!important}");
    expect(css).toContain("html.sa-light:is(.sa-lk-blot:not(.sa-d-ar),.sa-d-ar-blots) [data-look-hero]{background-image:url(\"data:image/svg+xml," + encodeURIComponent(HE.blotHero(false)) + "\")!important}");
    expect(css).toContain("html:not(.sa-light):is(.sa-wall-peaks.sa-lk-pastel:not(.sa-d-ar),.sa-d-ar-peaks) [data-look-hero]{background-image:url(\"data:image/svg+xml," + encodeURIComponent(HE.peaksHero(true)));
    expect(css).toContain("html.sa-light:is(.sa-lk-relief:not(.sa-d-ar),.sa-d-ar-key) [data-look-hero]:not([data-look-hero=\"only\"]){display:grid!important;");
    for (const f of [HE.blotHero, HE.mossHero, HE.skyHero, HE.peaksHero]) for (const d of [false, true]) expect(f(d)).toMatch(/^<svg xmlns='http:\/\/www\.w3\.org\/2000\/svg' viewBox='0 0 120 90'>.*<\/svg>$/);
    expect(SH.SHAPE_CSS).toContain(css);
  });
  it("разметка: «Работа над ошибками» (оба пустых), EmptyState, «Ничего не найдено» в глоссарии", () => {
    const l = rd("ui/screens-learning.jsx");
    expect((l.match(/data-look-hero=""/g) || []).length).toBe(2);
    expect(l).toContain('<span data-look-hero="only" aria-hidden="true" style={{ display:"none" }} />');
    expect(rd("ui/widgets.jsx")).toContain('<div data-look-hero="" style={{ width:38, height:38, borderRadius:"50%"');
  });
});

describe("v263 · читаемость", () => {
  it("стрелки «›» темнее (CLAY), стрелки месяца в светлой — тёмным золотом, пустая звезда глоссария темнее", () => {
    expect(rd("ui/tokens.js")).toContain('export const CLAY = pcolor("#8C6E3E");');
    expect(ratio("#8C6E3E", "#ECE6DC")).toBeGreaterThan(3.5);   // на льне «Рельефа»
    expect(ratio("#B09060", "#ECE6DC")).toBeLessThan(2.6);      // было
    expect(rd("ui/schedule.jsx")).toContain("fontSize:16, color: a11y ? P.acc : GOLD, fontFamily:serif,");
    const l = rd("ui/screens-learning.jsx");
    expect(l).toContain('color: fav ? color : (a11y ? "#6E5F43" : "#9A8C70") }}>');
    expect(ratio("#6E5F43", "#ECE6DC")).toBeGreaterThan(4.5);
  });
  it("«Не начато» читается; затемнение вокруг подсказки — в тон вида; голубая кнопка «Пастели» — с тенью под буквами", () => {
    const r = SH.READ_CSS;
    for (const k of SH.SHAPE_LOOKS) expect(r).toContain("html.sa-lk-" + k + " [data-lens-card][data-dim]" + X + ">*{opacity:.74!important}");
    expect(r).toContain("html.sa-light.sa-lk-pastel [data-hint-ring]{box-shadow:0 0 0 9999px rgba(30,42,74,0.5)");
    expect(r).toContain("html.sa-light.sa-lk-moss [data-hint-ring]{box-shadow:0 0 0 9999px rgba(18,36,25,0.55)");
    expect(r).toContain("html.sa-light.sa-lk-blot [data-hint-ring]{box-shadow:0 0 0 9999px rgba(25,22,43,0.62)");
    expect(r).not.toContain("sa-lk-relief [data-hint-ring]");   // у «Рельефа» тёплый лён: прежнее затемнение ему в тон
    expect(r).toContain("html.sa-light.sa-lk-pastel [data-lens-btn=\"main\"]" + X + "{text-shadow:");
    expect(rd("ui/widgets.jsx")).toContain('<div data-hint-ring="" style={{');
  });
});
