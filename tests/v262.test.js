// v262 (Доп. 588): характер новых видов. Владелец: «Как мы можем улучшить и сделать красивее добавленные экраны?», на
// предложенные пункты — «Да, начнем😉»: нажатие в характере вида, переключатели, «Разминка» и «Живой диалог» (ui/look-feel.js).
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
const rd = (f) => readFileSync(f, "utf8");
const clear = (o) => { for (const k of Object.keys(o)) delete o[k]; };
beforeEach(() => { clear(store); clear(sess); P.paletteForTest("gold"); });
const X = FL.FEEL_X;

describe("v262 · версия и журнал", () => {
  it("сборка — последняя версия с тестом; Дополнение 588 со словами владельца и проверками, строки до 120", () => {
    const n = Number(/· сборка v(\d+)/.exec(rd("ui/menu-trainer.jsx"))[1]);
    const max = Math.max(...readdirSync("tests").map((f) => { const m = /^v(\d+)\.test\.js$/.exec(f); return m ? Number(m[1]) : 0; }));
    expect(n).toBe(max);
    expect(n).toBeGreaterThanOrEqual(262);
    const c = rd("CHANGES.md"), part = c.slice(c.indexOf("# Дополнение 588"));
    expect(part).toMatch(/^# Дополнение 588 — .*\(v262\)/);
    for (const w of ["Как мы можем улучшить и сделать красивее добавленные экраны?", "Да, начнем😉", "ui/look-feel.js", "Спокойн", "Проверки"]) expect(part, w).toContain(w);
    const end = part.indexOf("\n# Дополнение", 10), own = end > 0 ? part.slice(0, end) : part;
    expect(own).not.toContain("ЗАПОЛНИТЬ");
    for (const line of own.split("\n")) expect(line.length, line).toBeLessThanOrEqual(120);
  });
});

describe("v262 · стили вставляются последними, сила правил", () => {
  it("FEEL_CSS — после правок v260; три :not(#…) у каждого правила", () => {
    const src = rd("ui/look-skins.js");
    expect(src).toContain('import { FEEL_CSS } from "./look-feel.js";');
    const a = src.indexOf('st.textContent += "\\n" + FIX_CSS;'), b = src.indexOf('st.textContent += "\\n" + FEEL_CSS;');
    expect(a).toBeGreaterThan(0);
    expect(b).toBeGreaterThan(a);
    expect(X).toBe(":not(#sa-f1):not(#sa-f2):not(#sa-f3)");
    for (const line of FL.FEEL_CSS.split("\n").slice(1)) expect(line, line.slice(0, 80)).toContain(X);
    expect(FL.FEEL_CSS).not.toContain("undefined");
    expect(FL.FEEL_LOOKS).toEqual(["pastel", "relief", "blot", "moss"]);
  });
});

describe("v262 · нажатие в характере вида", () => {
  it("переходы — только без «Спокойного режима»; нажатие проявляется через 70 мс, без затемнения", () => {
    for (const k of FL.FEEL_LOOKS) {
      const css = FL.feelCss(k);
      // v265 (Доп. 591): нажатие — деталью вида: правила у вида, пока нажатие «как у вида», и у выбранного значения
      expect(css, k).toContain(FL.axisScope(k, "pr", FL.PRESS_OF[k], "html:not(.sa-calm)") + " :is(");
      expect(css, k).toContain("{transition:transform .1s ease 70ms,box-shadow .1s ease 70ms!important}");
      const esc = (t) => t.replace(/[()#.:,\\-]/g, "\\$&");
      expect(css, k).toMatch(new RegExp(esc(FL.axisScope(k, "pr", FL.PRESS_OF[k])) + " :is\\([^{]*\\):active" + esc(X) + "\\{opacity:1!important\\}"));
      for (const line of css.split("\n")) if (/transition:/.test(line)) expect(line, line.slice(0, 60)).toMatch(/^html:not\(\.sa-calm\)/);
    }
  });
  it("«Рельеф» и «Мох» — вдавливаются: тень внутрь, глубже, чем в покое; «Пастель» пружинит; «Клякса» сплющивается", () => {
    const r = FL.feelCss("relief"), m = FL.feelCss("moss"), p = FL.feelCss("pastel"), b = FL.feelCss("blot");
    expect(r).toContain("{transform:scale(.975)!important}");
    expect(r).toContain("box-shadow:inset 5px 5px 12px rgba(150,128,96,0.55),inset -4px -4px 10px rgba(255,255,255,0.95)!important}");
    expect(m).toContain("box-shadow:inset 5px 5px 12px rgba(86,98,78,0.4),inset -4px -4px 10px rgba(255,255,255,0.95)!important}");
    expect(r).toContain(".sa-look-lens [data-tools-row]>div:active [data-tool-disc]" + X + "::before{box-shadow:");
    expect(r).toContain(":is([data-now-stub]:active [data-now-lens],[data-now-card]:active:not(:has([data-now-row]:active,[data-now-later]:active)) [data-now-lens])" + X + "{transform:scale(.94)!important}");
    expect(p).toContain("cubic-bezier(.34,1.56,.64,1)");
    expect(p).toContain("{transform:scale(.94)!important}");
    expect(b).toContain("{transform:scale(1.03,.9)!important}");
    expect(b).toContain("{transform:scale(1.1,.86)!important}");
    // v264 (Доп. 590): обводка при нажатии — у .sa-card (карточки-кнопки нажимаются по ui/look-shape.js, CARD_TAP)
    expect(b).toContain("html.sa-light.sa-lk-blot:not(.sa-d-dp) .sa-card:active" + X + "{box-shadow:0 0 0 2px #19162B!important}");   // v265: пока объём как у вида
    // тень нажатого — после правил ответов (сила одна, решает порядок)
    for (const css of [r, m]) {
      const light = css.slice(css.indexOf("html.sa-light"));
      expect(light.lastIndexOf(":active")).toBeGreaterThan(light.indexOf(".tb-table .tb-myth button.right"));
    }
  });
});

describe("v262 · переключатели", () => {
  it("«Рельеф»: вдавленная дорожка, выбранный — выпуклая плашка тёмной бирюзой; «Клякса» — залит чернилами", () => {
    const r = FL.feelCss("relief"), b = FL.feelCss("blot"), m = FL.feelCss("moss");
    expect(r).toContain("html.sa-light.sa-lk-relief [data-lens-seg]" + X + "{background:#ECE6DC!important;border-color:transparent!important;box-shadow:inset 2px 2px 5px rgba(150,128,96,0.3),inset -2px -2px 5px rgba(255,255,255,0.9)!important}");
    expect(r).toContain('html.sa-light.sa-lk-relief [data-lens-seg] [data-lens-btn="tab"]' + X + "{background:" + M.RELIEF.disc[1] + "!important;color:" + P.pcolor("#5C4619") + "!important;");
    expect(r).toContain('html.sa-lk-relief [data-lens-seg=""]' + X + "::after{border-color:transparent!important}");
    expect(b).toContain('html.sa-light.sa-lk-blot [data-lens-seg] [data-lens-btn="tab"]' + X + "{background:#19162B!important;color:#FFFFFF!important;box-shadow:none!important}");
    expect(m).toContain('html.sa-light.sa-lk-moss [data-lens-switch="on"]' + X + "{background:" + M.MOSS.btn[1] + "!important;");
    expect(r).toContain("html.sa-light.sa-lk-relief [data-lens-switch]" + X + ">span{background:" + M.RELIEF.disc[1] + "!important;");
    // разметка переключателей на месте: дорожка и выбранный пункт
    expect(rd("ui/bar-card.jsx")).toContain('data-lens-btn={on ? "tab" : undefined}');
    expect(rd("ui/appearance.jsx")).toContain('data-lens-switch={on ? "on" : ""}');
  });
});

describe("v262 · «Разминка», «У стола», «Живой диалог»", () => {
  it("карточка вопроса и ответы — из вида; верный и неверный — кольцом; «Дальше» — главная кнопка вида", () => {
    const r = FL.feelCss("relief"), b = FL.feelCss("blot");
    expect(r).toContain("html.sa-light.sa-lk-relief :is(.tb-table .tb-claim,.sa-dlg.dc .dc-intro,.sa-dlg.dc .dc-load)" + X + "{background:#ECE6DC!important;border-color:transparent!important;box-shadow:" + M.RELIEF.shadow[1] + "!important}");
    expect(r).toContain("html.sa-light.sa-lk-relief :is(.tb-table .tb-myth button.right,[data-lens-opt=\"ok\"])" + X + "{background:linear-gradient(rgba(62,154,106,0.1),rgba(62,154,106,0.1)),#ECE6DC!important;");
    expect(r).toContain("inset 0 0 0 2px #3E9A6A!important}");
    expect(r).toContain("inset 0 0 0 2px #C9594A!important}");
    expect(r).toContain("html.sa-light.sa-lk-relief :is(.tb-table .tb-main:not(:disabled),.sa-dlg.dc .dc-next)" + X + "{background:" + M.relief().btn[1] + "!important;color:#FFFFFF!important;");
    expect(b).toContain("html.sa-light.sa-lk-blot .sa-dlg.dc .dc-opt.pick" + X + "{background:#19162B!important;color:#FFFFFF!important;");
    // классы на месте
    const tb = rd("ui/table-css-lesson.js");
    for (const c of [".tb-claim{", ".tb-myth button{", ".tb-myth button.right{"]) expect(tb, c).toContain(c);
    expect(rd("ui/screens-dialogue.jsx")).toContain(".dc-opt:active{");
  });
});

describe("v262 · снимки владельца: контур «вкл/выкл» и плотные плашки", () => {
  it("«выключенные не видно контура» — у дорожки тонкий контур; «в графике нижние кнопки просвечиваются» — плашки плотные", () => {
    const m = FL.feelCss("moss"), b = FL.feelCss("blot"), p = FL.feelCss("pastel");
    expect(m).toContain("html.sa-light.sa-lk-moss [data-lens-switch]" + X + "{background:#F8F5EF!important;box-shadow:inset 0 0 0 1px rgba(86,98,78,0.32),");
    expect(b).toContain("html.sa-light.sa-lk-blot [data-lens-switch]" + X + "{background:#FFFFFF!important;box-shadow:inset 0 0 0 2px #19162B!important}");
    expect(m).toContain("html.sa-lk-moss :is(.sa-schedsec,.sa-schedemp,.sa-schedrow)" + X + "{background:#26342C!important;border-color:transparent!important;box-shadow:" + M.MOSS.shadow[0] + "!important}");
    expect(m).toContain("html.sa-lk-moss :is([data-ms-hero],[data-feel-solid],[data-lens-btn=\"danger\"])" + X + "{background-color:#26342C!important}");
    expect(p).toContain("html.sa-light.sa-lk-pastel [data-lens-seg]" + X + "{background:linear-gradient(rgba(" + P.prgb("#AC853C") + ",0.1),rgba(" + P.prgb("#AC853C") + ",0.1)),#FFFFFF!important;");
    // переключатель с бегущей линзой: дорожка плотная, линза — выбранная плашка, её стеклянные кромки спрятаны
    expect(m).toContain("html.sa-light.sa-lk-moss [data-seg-track]" + X + "{background:#F8F5EF!important;");
    expect(m).toContain("html.sa-light.sa-lk-moss [data-seg-lens]" + X + ">*{display:none!important}");
    expect(b).toContain("html.sa-light.sa-lk-blot [data-seg-track] [data-seg-on]" + X + "{color:#FFFFFF!important}");
    const w = rd("ui/widgets.jsx");
    for (const t of ['<div ref={trackRef} data-seg-track=""', 'data-seg-lens="" style={{', 'data-seg-on={active ? "" : undefined}']) expect(w, t).toContain(t);
    expect(rd("ui/screens-gamification.jsx")).toContain('<div data-feel-solid="" style={{ ...T.modCard, marginTop:8,');
    expect(rd("ui/screens-team.jsx")).toContain('data-lens-switch={on ? "on" : ""}');
    expect(rd("ui/schedule.jsx")).toContain('<div className="sa-schedsec" style={{');
  });
});
