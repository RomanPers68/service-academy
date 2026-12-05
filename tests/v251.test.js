// v251 (Доп. 577): пальцем на телефоне. Владелец (видео с iPhone, Telegram): «Стили не свайпаются в стороны🥺 и такое
// ощущение, что исчезла функция добавить свой стиль», следом — «Свой цвет я не могу свайпать. Только нажимать🤦‍♂️».
// В приложении на телефоне стоят «* { touch-action: pan-y !important }» и запрет жеста вбок у touchmove (ui/css.js);
// вбок можно только в лентах с классом sa-hscroll. Лента стилей и капсула главной на узком телефоне без него не листались;
// ползунки <input type="range"> теряли движение пальца; перетаскивание блоков за ручку и шторка «смахнуть вниз» на
// телефоне срывались (touchAction: "none" в style перебивался общим pan-y). Теперь: sa-hscroll у лент, поля и ползунки —
// мимо запрета, sa-drag у перетаскиваемого (touch-action: none !important), «+ Мой стиль» — в шапке, если плитка за краем.
import { describe, it, expect, beforeEach } from "vitest";
import React from "react";
import { renderToString } from "react-dom/server";
import { readFileSync, readdirSync } from "node:fs";

const store = {};
globalThis.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; },
  get length() { return Object.keys(store).length; }, key: (i) => Object.keys(store)[i] ?? null };
const sess = {};
globalThis.sessionStorage = { getItem: (k) => (k in sess ? sess[k] : null), setItem: (k, v) => { sess[k] = String(v); }, removeItem: (k) => { delete sess[k]; } };
if (typeof globalThis.window === "undefined") globalThis.window = globalThis;
if (typeof globalThis.navigator === "undefined") globalThis.navigator = { userAgent: "node", onLine: true };

const DS = await import("../ui/drag-sort.js");
const SH = await import("../ui/appear-sheet.jsx");
const rd = (f) => readFileSync(f, "utf8");
const h = React.createElement;
const R = (el) => renderToString(el).replace(/<!-- -->/g, "");
const clear = (o) => { for (const k of Object.keys(o)) delete o[k]; };
const noop = () => {};
const T = { screen: {}, lessHead: {}, backBtn2: {}, lessHeadTitle: {}, modCard: {}, modTitle: { color: "#EFE4C8" }, modSub: { color: "#9C8760" }, modArrow: {}, para: {} };
const all = { T, a11y: false, look: "lens", big: false, themeAuto: false, onA11y: noop, onBig: noop, onThemeAuto: noop, level: 0, bg: "warm", calm: false, onBg: noop,
  onCalm: noop, lbg: "cream", onLbg: noop, wall: "none", onWall: noop, onWallPhoto: noop, onBack: noop };
const src = rd("ui/appearance.jsx"), css = rd("ui/css.js");

beforeEach(() => { clear(store); clear(sess); });

describe("v251 · версия и журнал", () => {
  it("сборка — последняя версия с тестом; Дополнение 577 со словами владельца и проверками, строки до 120", () => {
    const n = Number(/· сборка v(\d+)/.exec(rd("ui/menu-trainer.jsx"))[1]);
    const max = Math.max(...readdirSync("tests").map((f) => { const m = /^v(\d+)\.test\.js$/.exec(f); return m ? Number(m[1]) : 0; }));
    expect(n).toBe(max);
    expect(n).toBeGreaterThanOrEqual(251);
    const c = rd("CHANGES.md"), part = c.slice(c.indexOf("# Дополнение 577"));
    expect(part).toMatch(/^# Дополнение 577 — .*\(v251\)/);
    for (const w of ["Стили не свайпаются в стороны🥺 и такое ощущение, что исчезла функция добавить свой стиль", "Свой цвет я не могу свайпать. Только нажимать🤦‍♂️",
      "Когда ставлю фон. В чате ничего не меняется. Даже выбранный стиль кнопок не ставится", "WALL_CSS", "--sa-scene",
      "sa-hscroll", "sa-drag", "+ Мой стиль", "Проверки"]) expect(part, w).toContain(w);
    const end = part.indexOf("\n# Дополнение", 10), own = end > 0 ? part.slice(0, end) : part;   // v252: только своя запись
    expect(own).not.toContain("ЗАПОЛНИТЬ");
    for (const line of own.split("\n")) expect(line.length, line).toBeLessThanOrEqual(120);
  });
});

describe("v251 · жест вбок на телефоне (ui/css.js)", () => {
  it("общие правила на месте: вниз — везде, вбок — только в лентах sa-hscroll, перетаскивание — sa-drag, поля — свои", () => {
    expect(css).toContain("* { touch-action: pan-y !important; }");
    expect(css).toContain(".sa-hscroll, .sa-hscroll * { touch-action: pan-x pan-y !important; }");
    expect(css).toContain(".sa-drag, .sa-drag * { touch-action: none !important; }");
    expect(css).toContain("input, textarea, .sa-field { touch-action: auto !important;");
  });
  it("запрет жеста вбок не трогает ленты, поля и ползунки: ручку <input type=\"range\"> ведёт палец", () => {
    expect(css).toContain('const FREE_X = ".sa-hscroll, input, textarea, select";');
    expect(css).toContain("inHScroll = !!(e.target && e.target.closest && e.target.closest(FREE_X));");
    expect(css).toContain("if (inHScroll) return; // внутри горизонтальной ленты жест отдаём браузеру");
    expect(css).toContain("if (dx > dy) e.preventDefault();");
    // ползунки, которым это нужно: «Свой цвет» (оттенок, спокойный — сочный)
    expect(src).toContain('<input type="range" className="sa-ap-range" data-hue-slider=""');
    expect(src).toContain('<input type="range" className="sa-ap-range" data-chroma-slider=""');
  });
  it("каждая лента вбок в коде экранов (overflowX: auto) помечена sa-hscroll — иначе на телефоне её не пролистать", () => {
    const files = ["App.jsx", ...readdirSync("ui").filter((f) => /\.(jsx|js)$/.test(f)).map((f) => "ui/" + f)];
    const miss = [];
    for (const f of files) {
      const s = rd(f), re = /overflowX:\s*(?:[^,}]*\?\s*)?"(?:auto|scroll)"/g;
      let m;
      while ((m = re.exec(s))) { const around = s.slice(Math.max(0, m.index - 900), m.index + 900); if (!around.includes("sa-hscroll")) miss.push(f + ":" + s.slice(0, m.index).split("\n").length); }
    }
    expect(miss).toEqual([]);
  });
});

describe("v251 · лента стилей (ui/appearance.jsx)", () => {
  it("листается пальцем: sa-hscroll, края — по прокрутке; без лишнего — затухания нет", async () => {
    const { AppearanceScreen, stripFade } = await import("../ui/appearance.jsx");
    const html = R(h(AppearanceScreen, all));
    expect(html).toContain('data-strip-edge="none" class="sa-tilesrow sa-hscroll" role="radiogroup" aria-label="Стили"');
    expect(src).toContain('className="sa-tilesrow sa-hscroll" role="radiogroup" aria-label="Стили" onScroll={syncStrip}');
    expect(stripFade("none")).toEqual({});
    expect(stripFade("start").maskImage).toBe("linear-gradient(to right, #000, #000 calc(100% - 26px), transparent)");
    expect(stripFade("end").maskImage).toBe("linear-gradient(to right, transparent, #000 26px, #000)");
    const mid = stripFade("mid");
    expect(mid.maskImage).toBe("linear-gradient(to right, transparent, #000 26px, #000 calc(100% - 26px), transparent)");
    expect(mid.WebkitMaskImage).toBe(mid.maskImage);
  });
  it("«+ Мой стиль» уехал за край — та же кнопка в шапке; на виду — кнопки нет; одно действие на обе", async () => {
    const { AppearanceScreen } = await import("../ui/appearance.jsx");
    expect(R(h(AppearanceScreen, all))).not.toContain("data-my-save-head");   // сначала плитка «+» на виду
    expect(src).toContain("const out = !!plus && plus.getBoundingClientRect().right < el.getBoundingClientRect().left + 24;");
    expect(src).toContain('<button type="button" data-my-save-head="" aria-label={plusLabel} onClick={plusGo} className="sa-fadein"');
    expect(src).toContain('{myFull ? "6 из 6" : "+ Мой стиль"}');
    expect(src).toContain("onClick={plusGo} onKeyDown={onActivate(plusGo).onKeyDown}");
    expect(src).toContain("syncStrip();\n    const t = setTimeout(syncStrip, 300);");
  });
});

describe("v251 · перетаскивание пальцем (ui/drag-sort.js, ui/appear-sheet.jsx)", () => {
  it("значок капсулы и ручка блока — с классом sa-drag; строка без жестов — без него", () => {
    expect(DS.DRAG_CLASS).toBe("sa-drag");
    const C = () => { const d = DS.useDragSort({ ids: ["a", "b"], onOrder: noop, mode: "slots" });
      return h("div", null, h("span", { ...d.item("a"), "data-x": "a" }), h("span", { ...d.item("b", false), "data-x": "b" }), h("span", { ...d.handle("a"), "data-h": "a" })); };
    const html = R(h(C));
    const tagOf = (attr) => (html.match(new RegExp("<span[^>]*" + attr + "[^>]*>")) || [""])[0];
    expect(tagOf('data-x="a"')).toContain('class="sa-drag"');
    expect(tagOf('data-h="a"')).toContain('class="sa-drag"');
    expect(tagOf('data-x="b"')).not.toContain("sa-drag");
  });
  it("шторка: затемнение и шапка — sa-drag (смахнуть вниз пальцем, фон не прокручивается)", () => {
    const html = R(h(SH.AppearSheet, { id: "tools", title: "Инструменты", light: false, onClose: noop }, h("div", null, "x")));
    expect(html).toContain('class="sa-ap-veil sa-drag"');
    expect(html).toContain('data-sheet-head="" class="sa-drag"');
  });
  it("капсула главной на узком телефоне (едет вбок, v249) — листается пальцем", () => {
    expect(rd("ui/screens-roleselect.jsx")).toContain('className={slide ? "sa-tilesrow sa-hscroll" : undefined}');
  });
});

// «Когда ставлю фон. В чате ничего не меняется. Даже выбранный стиль кнопок не ставится»
describe("v251 · картинка под стеклом — и в чате, и в «Живом диалоге» (lib/wallpaper.js)", () => {
  it("слои .sa-dlg во весь экран — на той же сцене (--sa-scene); шапка, очередь, закреп, строка ввода — стекло", async () => {
    const W = await import("../lib/wallpaper.js");
    expect(W.WALL_CSS).toContain("html.sa-wall .sa-dlg.ch,html.sa-wall .sa-dlg.dc{background:var(--sa-scene) !important}");
    for (const b of [".ch-head", ".ch-qs", ".ch-pin", ".ch-foot", ".ch-bar"]) {
      expect(W.WALL_CSS).toContain("html.sa-wall .sa-dlg.ch " + b + ",");
      expect(W.WALL_CSS).toContain("html.sa-wall .sa-dlg.ch.lt " + b + ",");
    }
    expect(W.WALL_CSS).toContain("html.sa-wall .sa-dlg.dc .dc-head{background:rgba(0,0,0,0.3);-webkit-backdrop-filter:blur(16px) saturate(120%);backdrop-filter:blur(16px) saturate(120%)}");
    expect(W.WALL_CSS).toContain("html.sa-wall.sa-light .sa-dlg.dc .dc-head{background:rgba(255,255,255,0.5)}");
    // без картинки — правил нет: только класс sa-wall их включает
    for (const line of W.WALL_CSS.split("\n")) expect(line.startsWith("html.sa-wall")).toBe(true);
  });
  it("App: CSS — вместе с фонами, сцену с картинкой кладёт в --sa-scene на <html>, без картинки — убирает", () => {
    const app = rd("App.jsx");
    expect(app).toContain('st.textContent = BACKDROP_CSS + "\\n" + LBACKDROP_CSS + "\\n" + WALL_CSS + "\\n" + BLOTS_CSS;');   // v259: и «Кляксы»
    expect(app).toContain('if (wallVisible && scene) rs.setProperty("--sa-scene", scene); else rs.removeProperty("--sa-scene");');
  });
});
