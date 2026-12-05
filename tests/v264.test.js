// v264 (Доп. 590): правки по видео и снимкам владельца после v263. «когда нажимаю на вкладку идет анимация нажатия, и из-за
// этого я не могу свайпать в стороны темы» — карточки больше не сдвигаются под пальцем, если сами не кнопка; линза панели
// вкладок и плашка подписи инструмента — по форме вида; таблица графика и меню слева (телефон лёжа) — в цветах вида.
import { describe, it, expect, beforeEach } from "vitest";
import { readFileSync, readdirSync } from "node:fs";

const store = {}, sess = {};
globalThis.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; },
  get length() { return Object.keys(store).length; }, key: (i) => Object.keys(store)[i] ?? null };
globalThis.sessionStorage = { getItem: (k) => (k in sess ? sess[k] : null), setItem: (k, v) => { sess[k] = String(v); }, removeItem: (k) => { delete sess[k]; } };
if (typeof globalThis.window === "undefined") globalThis.window = globalThis;

const P = await import("../lib/palette.js");
const M = await import("../lib/materials.js");
const FL = await import("../ui/look-feel.js");
const SH = await import("../ui/look-shape.js");
const rd = (f) => readFileSync(f, "utf8");
const clear = (o) => { for (const k of Object.keys(o)) delete o[k]; };
beforeEach(() => { clear(store); clear(sess); P.paletteForTest("gold"); });
const X = FL.FEEL_X;
const rules = (css) => css.split("\n").filter((l) => l.includes("{"));
// список селекторов по запятым верхнего уровня (внутри :is(…) и :not(…) запятые свои)
const parts = (sel) => { const out = []; let d = 0, cur = ""; for (const ch of sel) { if (ch === "(") d++; if (ch === ")") d--; if (ch === "," && !d) { out.push(cur); cur = ""; } else cur += ch; } out.push(cur); return out; };

describe("v264 · версия и журнал", () => {
  it("сборка — последняя версия с тестом; Дополнение 590 со словами владельца и проверками, строки до 120", () => {
    const n = Number(/· сборка v(\d+)/.exec(rd("ui/menu-trainer.jsx"))[1]);
    const max = Math.max(...readdirSync("tests").map((f) => { const m = /^v(\d+)\.test\.js$/.exec(f); return m ? Number(m[1]) : 0; }));
    expect(n).toBe(max);
    expect(n).toBeGreaterThanOrEqual(264);
    const c = rd("CHANGES.md"), part = c.slice(c.indexOf("# Дополнение 590"));
    expect(part).toMatch(/^# Дополнение 590 — .*\(v264\)/);
    for (const w of ["когда нажимаю на вкладку идет анимация нажатия, и из-за этого я не могу свайпать в стороны темы",
      "Обрати внимание на визуальные огрехи, в выделенном особенно видно😉", "В сумерках и рассвете график не подстроился🥺",
      "В горизонте навбар не подстраивается под тему🥺", "Проверки"]) expect(part, w).toContain(w);
    const end = part.indexOf("\n# Дополнение", 10), own = end > 0 ? part.slice(0, end) : part;
    expect(own).not.toContain("ЗАПОЛНИТЬ");
    for (const line of own.split("\n")) expect(line.length, line).toBeLessThanOrEqual(120);
  });
});

describe("v264 · свайпы: карточки под пальцем не сдвигаются", () => {
  it("карточка нажимается, только если она сама кнопка, без кнопок, полей и лент внутри; не внутри ленты", () => {
    expect(FL.CARD_TAP).toBe(':is(.sa-card,[data-lens-card],[data-lens-edge],.sa-look-lens [data-tile]):is([role="button"],button)' +
      ':not(:has(button,a,input,select,textarea,[role="button"],[role="radio"],[role="switch"],.sa-hscroll)):not(.sa-hscroll *)');
    // «Стили» во «Внешнем виде» — карточка-обёртка ленты, не кнопка: под пальцем не двигается
    expect(rd("ui/appearance.jsx")).toContain('<div data-lens-card="" data-appear="styles" style={{ ...card, paddingBottom: 12 }}>');
  });
  it("сдвиг (transform) у карточек — только у карточек-кнопок и без !important (палец и анимации компонента сильнее)", () => {
    const css = FL.FEEL_CSS + "\n" + SH.SHAPE_CSS;
    for (const line of rules(css)) {
      if (!/transform:/.test(line)) continue;
      const sel = line.slice(0, line.indexOf("{")), body = line.slice(line.indexOf("{"));
      if (/\[data-lens-card\]|\[data-lens-edge\]|\.sa-card|\[data-tile\]/.test(sel)) {
        expect(sel, sel.slice(0, 80)).toContain(FL.CARD_TAP);
        expect(body, sel.slice(0, 80)).not.toMatch(/transform:[^;}]*!important/);
      }
    }
    expect(css).not.toContain("translate(4px,4px)!important");
    for (const k of FL.FEEL_LOOKS) expect(FL.feelCss(k), k).toContain(FL.CARD_TAP + ":active" + X + "{transform:");
  });
  it("кнопки, кружки и варианты ответа внутри ленты с прокруткой вбок — без сдвига и сжатия", () => {
    expect(FL.NS).toBe(":not(.sa-hscroll *)");
    for (const k of FL.FEEL_LOOKS) {
      for (const line of rules(FL.feelCss(k))) {
        if (!/\{transform:/.test(line) || line.includes(FL.CARD_TAP) || line.includes("[data-now-lens]")) continue;
        for (const part of parts(line.slice(0, line.indexOf("{")))) expect(part, k + ": " + part.slice(0, 60)).toMatch(/:not\(\.sa-hscroll \*\)$/);
      }
    }
    expect(SH.shapeCss("blot")).toContain(X + FL.NS + "{transform:translate(3px,3px)!important}");
  });
  it("переходы карточек-кнопок — без !important; у прочих карточек их нет", () => {
    for (const k of FL.FEEL_LOOKS) {
      const css = FL.feelCss(k);
      const hm = FL.axisScope(k, "pr", FL.PRESS_OF[k], "html:not(.sa-calm)");   // v265: нажатие — деталью вида
      expect(css).toContain(hm + " " + FL.CARD_TAP + X + "{transition:transform ");
      expect(css).toContain(hm + " " + FL.CARD_TAP + ":active" + X + "{transition:transform .1s ease 70ms,box-shadow .1s ease 70ms}");
      for (const line of rules(css)) if (/transition:/.test(line) && /!important/.test(line)) expect(line.slice(0, line.indexOf("{"))).not.toMatch(/\.sa-card|\[data-lens-card\]|\[data-tile\]/);
    }
  });
});

describe("v264 · линза панели, меню слева, кружок Наставника", () => {
  it("линза («Учусь») — в духе вида, радужная кромка и блик внутри скрыты; у «Рельефа» без заливки (иначе прячет вкладку)", () => {
    const f = SH.FIX264_CSS;
    // v265 (Доп. 591): линза — деталью «Объём»: у вида, пока объём как у вида
    expect(f).toContain("html.sa-light.sa-lk-relief:not(.sa-d-dp) :is([data-bar-lens],[data-rail-lens])" + X + "{background:transparent!important;box-shadow:" + M.RELIEF.inset[1] + "!important}");
    for (const k of ["relief", "moss", "blot"]) expect(f).toContain("html.sa-lk-" + k + ":not(.sa-d-dp) :is([data-bar-lens],[data-rail-lens])" + X + ">*{display:none!important}");
    expect(f).toContain("html.sa-lk-pastel:not(.sa-d-dp) :is([data-bar-lens],[data-rail-lens])" + X + ">*{border-radius:inherit!important}");
    expect(rd("ui/tabbar.jsx")).toContain('<div data-bar-lens="" style={{');
  });
  it("меню слева (телефон лёжа) — сплошное, как нижняя панель вида, своей формы; круг Наставника — кружок вида", () => {
    const f = SH.FIX264_CSS;
    expect(f).toContain("html.sa-light.sa-lk-moss .sa-railpill" + X + "{background:" + M.MOSS.card[1] + "!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;");
    // v265: форма — деталью вида (у вида, пока форма «как у вида», и у выбранной формы)
    expect(f).toContain("html:not(.sa-corner-strict):is(.sa-lk-relief:not(.sa-d-sh),.sa-d-sh-keys) .sa-railpill" + X + "{border-radius:20px!important}");
    expect(f).toContain("html:not(.sa-corner-strict):is(.sa-lk-pastel:not(.sa-d-sh),.sa-d-sh-cloud) .sa-railpill" + X + "{border-radius:999px!important}");
    expect(f).toContain("html.sa-lk-relief :is([data-ai-disc],[data-rail-ai])" + X + "{background:" + M.RELIEF.disc[0] + "!important;");
    expect(f).toContain("html:not(.sa-corner-strict):is(.sa-lk-moss:not(.sa-d-sh),.sa-d-sh-leaf) :is([data-ai-disc],[data-rail-ai])" + X + "{border-radius:50% 14%!important}");
    const t = rd("ui/tabbar.jsx");
    for (const m of ['className="sa-railpill"', "data-rail-lens={restIdx}", 'data-rail-ai=""', '<span data-ai-disc=""']) expect(t, m).toContain(m);
  });
});

describe("v264 · формы по снимкам: плашка подписи, рамка билета, лица", () => {
  it("плашка подписи инструмента («Бар») — по форме кружка; рамка внутри билета — на 5 px внутри его края", () => {
    expect(SH.SHAPES.relief.chip).toBe("15px");
    expect(SH.SHAPES.moss.chip).toBe("22px 8px");
    expect(SH.shapeCss("relief")).toContain("html:not(.sa-corner-strict):is(.sa-lk-relief:not(.sa-d-sh),.sa-d-sh-keys) .sa-look-lens [data-tools-row]" + X + ">div{border-radius:15px!important}");   // v265
    expect(SH.SHAPES.relief.frame).toBe("15px");   // билет 20 px
    expect(SH.SHAPES.pastel.frame).toBe("23px");   // билет 28 px
    expect(rd("ui/now-hero.jsx")).toContain('data-now-frame="" style={{ position: "absolute", inset: 5, borderRadius: 12,');
    expect(SH.shapeCss("moss")).toContain(":is([data-now-frame])" + X + "{border-radius:25px 3px!important}");
  });
  it("аватар в шапке «Я» — кругом в любом виде", () => {
    expect(SH.shapeCss("relief")).toContain('[data-hub-mark="avatar"])' + X + ":not(#sa-face){border-radius:50%!important}");
    expect(rd("ui/home-hubs.jsx")).toContain('data-hub-mark={meMark ? "avatar" : hubId} data-lens="disc"');
  });
});

describe("v264 · таблица графика в цветах вида", () => {
  it("шапка с числами и колонка имён — цвета карточки вида; строки должностей и выходные — оттенком палитры", () => {
    const f = SH.FIX264_CSS;
    expect(f).toContain("html.sa-lk-pastel .sa-schednm" + X + "{background:#28406A;");
    expect(f).toContain("html.sa-light.sa-lk-pastel .sa-schedgrid tr:first-child th" + X + "{background:#FFFFFF;");
    expect(f).toContain("html.sa-lk-blot .sa-schednm" + X + "{background:" + M.BLOT.card[0] + ";border-right:2px solid " + M.BLOT.line[0] + ";box-shadow:none}");
    expect(f).toContain("html.sa-light.sa-lk-moss .sa-schedgrid td" + X + ",html.sa-light.sa-lk-moss .sa-schedgrid th" + X + "{color:" + M.MOSS.ink[1] + "}");
    expect(f).toMatch(/html\.sa-lk-relief \.sa-schedgrp:not\(#sa-f1\):not\(#sa-f2\):not\(#sa-f3\)\{background:rgba\(\d+,\d+,\d+,0\.12\)/);
    expect(f).toContain("html.sa-lk-pastel .sa-schedgrid [data-today-head]" + X + "{background:linear-gradient(180deg,");
    expect(rd("ui/schedule.jsx")).toContain('data-today-head={d === today ? "" : undefined}');
  });
});

describe("v264 · примерка: имя того, кто меняет стиль", () => {
  it("приветствие — по часам, как на главной; имя — из профиля (без профиля — «Анна»)", async () => {
    const AP = await import("../ui/appearance.jsx");
    expect(AP.fitHello(3)).toBe("Доброй ночи");
    expect(AP.fitHello(9)).toBe("Доброе утро");
    expect(AP.fitHello(15)).toBe("Добрый день");
    expect(AP.fitHello(23)).toBe("Добрый вечер");
    const src = rd("ui/appearance.jsx");
    expect(src).toContain('const nm = String(who || "").trim() || "Анна", hi = fitHello();');
    expect(src).toContain("{hi}, <span style={{ color: acc }}>{nm}</span>");
    expect(src).not.toContain("Доброе утро, <span");
    expect(rd("App.jsx")).toContain("who={profile ? profile.name : null} pinOk={isAdmin} />");
    const { renderToStaticMarkup: R } = await import("react-dom/server");
    const React = (await import("react")).default;
    const noop = () => {};
    const T = { screen: {}, lessHead: {}, backBtn2: {}, lessHeadTitle: {}, modCard: {}, modTitle: { color: "#EFE4C8" }, modSub: { color: "#9C8760" }, modArrow: {}, para: {} };
    const html = R(React.createElement(AP.AppearanceScreen, { T, a11y: false, look: "lens", big: false, themeAuto: false, onA11y: noop, onBig: noop, onThemeAuto: noop, level: 0,
      bg: "warm", calm: false, onBg: noop, onCalm: noop, lbg: "cream", onLbg: noop, wall: "none", onWall: noop, onWallPhoto: noop, onBack: noop, who: "Роман" }));
    expect(html).toMatch(/data-fit-hello="".*?(Доброй ночи|Доброе утро|Добрый день|Добрый вечер), <span[^>]*>Роман<\/span>/);
    expect(html).not.toContain(">Анна</span>");
  });
});

