// v265 (Доп. 591): детали вида — отдельными настройками. Владелец: «Давай в Кастомизацию добавим все элементы которые были
// добавлены с темами😉 что бы человек зашедший смог сделать из всех инструментов что-то свое😉» — строка «Детали» во
// «Внешнем виде»: форма, объём, подписи, нажатие, полоски, рисунки; «как у вида» — как было; готовый стиль их сбрасывает.
import { describe, it, expect, beforeEach } from "vitest";
import { readFileSync, readdirSync } from "node:fs";

const store = {}, sess = {};
globalThis.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; },
  get length() { return Object.keys(store).length; }, key: (i) => Object.keys(store)[i] ?? null };
globalThis.sessionStorage = { getItem: (k) => (k in sess ? sess[k] : null), setItem: (k, v) => { sess[k] = String(v); }, removeItem: (k) => { delete sess[k]; } };
if (typeof globalThis.window === "undefined") globalThis.window = globalThis;
const heard = [];
const ev0 = globalThis.window.dispatchEvent;
globalThis.window.dispatchEvent = (e) => { heard.push(e && e.type); return ev0 ? ev0.call(globalThis.window, e) : true; };
if (typeof globalThis.window.addEventListener !== "function") { globalThis.window.addEventListener = () => {}; globalThis.window.removeEventListener = () => {}; }

const P = await import("../lib/palette.js");
const D = await import("../lib/details.js");
const A = await import("../lib/appearance.js");
const MY = await import("../lib/my-styles.js");
const LS = await import("../lib/look-sync.js");
const LD = await import("../lib/look-default.js");
const FL = await import("../ui/look-feel.js");
const SH = await import("../ui/look-shape.js");
const HE = await import("../ui/look-hero.js");
const LDT = await import("../ui/look-details.js");
const rd = (f) => readFileSync(f, "utf8");
const clear = (o) => { for (const k of Object.keys(o)) delete o[k]; };
beforeEach(() => { clear(store); clear(sess); heard.length = 0; P.paletteForTest("gold"); });

describe("v265 · версия и журнал", () => {
  it("сборка — последняя версия с тестом; Дополнение 591 со словами владельца и проверками, строки до 120", () => {
    const n = Number(/· сборка v(\d+)/.exec(rd("ui/menu-trainer.jsx"))[1]);
    const max = Math.max(...readdirSync("tests").map((f) => { const m = /^v(\d+)\.test\.js$/.exec(f); return m ? Number(m[1]) : 0; }));
    expect(n).toBe(max);
    expect(n).toBeGreaterThanOrEqual(265);
    const c = rd("CHANGES.md"), part = c.slice(c.indexOf("# Дополнение 591"));
    expect(part).toMatch(/^# Дополнение 591 — .*\(v265\)/);
    for (const w of ["Давай в Кастомизацию добавим все элементы которые были добавлены с темами😉", "Сбрасывать", "Строкой «Детали»",
      "Форма", "Объём", "Подписи", "Нажатие", "Полоски", "Рисунки", "Проверки"]) expect(part, w).toContain(w);
    const end = part.indexOf("\n# Дополнение", 10), own = end > 0 ? part.slice(0, end) : part;
    expect(own).not.toContain("ЗАПОЛНИТЬ");
    for (const line of own.split("\n")) expect(line.length, line).toBeLessThanOrEqual(120);
  });
});

describe("v265 · детали — строкой (lib/details.js)", () => {
  it("шесть осей; у каждой первое — «как у вида»; имена для экрана", () => {
    expect(D.AXES).toEqual(["shape", "depth", "label", "press", "bar", "art"]);
    for (const a of D.AXES) {
      expect(D.VALUES[a][0], a).toBe("auto");
      for (const v of D.VALUES[a]) expect(D.VALUE_NAMES[a][v], a + ":" + v).toBeTruthy();
      expect(D.AXIS_NAMES[a]).toBeTruthy();
      expect(D.AXIS_NOTES[a]).toBeTruthy();
    }
    expect(D.VALUES.shape).toEqual(["auto", "soft", "cloud", "keys", "sticker", "leaf"]);
    expect(D.VALUES.depth).toEqual(["auto", "flat", "glow", "keys", "sticker", "paper"]);
    expect(D.VALUES.art).toEqual(["auto", "none", "sky", "peaks", "key", "blots", "leaves"]);
  });
  it("строка: пары «ось:значение» в порядке осей; неизвестное и «как у вида» не пишутся; пусто — «auto»", () => {
    expect(D.normDetails(null)).toBe("auto");
    expect(D.normDetails("")).toBe("auto");
    expect(D.normDetails("label:hand,shape:cloud")).toBe("shape:cloud,label:hand");
    expect(D.normDetails("shape:auto,depth:wood,foo:bar,art:none")).toBe("art:none");
    expect(D.normDetails({ press: "stamp", bar: "stem" })).toBe("press:stamp,bar:stem");
    expect(D.withDetail("shape:cloud", "shape", "auto")).toBe("auto");
    expect(D.withDetail("auto", "depth", "keys")).toBe("depth:keys");
    expect(D.parseDetails("depth:paper")).toEqual({ shape: "auto", depth: "paper", label: "auto", press: "auto", bar: "auto", art: "auto" });
  });
  it("родное у видов — то, что они делали до v265; у «Пастели» с «Горами» — горы", () => {
    expect(D.nativeOf("blot")).toEqual({ shape: "sticker", depth: "sticker", label: "hand", press: "stamp", bar: "hatch", art: "blots" });
    expect(D.nativeOf("relief")).toEqual({ shape: "keys", depth: "keys", label: "upright", press: "press", bar: "groove", art: "key" });
    expect(D.nativeOf("moss")).toEqual({ shape: "leaf", depth: "paper", label: "italic", press: "press", bar: "stem", art: "leaves" });
    expect(D.nativeOf("pastel")).toMatchObject({ shape: "cloud", depth: "glow", press: "spring", bar: "cloud", art: "sky" });
    expect(D.nativeOf("pastel", "peaks").art).toBe("peaks");
    expect(D.nativeOf("lens")).toEqual({ shape: "soft", depth: "own", label: "italic", press: "plain", bar: "thin", art: "none" });
  });
  it("классы на <html>: только то, что отличается от вида; ось и значение", () => {
    expect(D.detailClasses("lens", "none", "auto")).toEqual([]);
    expect(D.detailClasses("blot", "blots", "shape:sticker,label:hand")).toEqual([]);   // как у вида — без классов
    expect(D.detailClasses("lens", "none", "shape:soft,press:plain")).toEqual([]);
    expect(D.detailClasses("lens", "none", "shape:cloud,depth:keys,label:hand")).toEqual(["sa-d-sh", "sa-d-sh-cloud", "sa-d-dp", "sa-d-dp-keys", "sa-d-lb", "sa-d-lb-hand"]);
    expect(D.detailClasses("blot", "none", "label:italic,art:none")).toEqual(["sa-d-lb", "sa-d-lb-italic", "sa-d-ar", "sa-d-ar-none"]);
    expect(D.detailClasses("pastel", "peaks", "art:peaks")).toEqual([]);
    expect(D.detailClasses("pastel", "none", "art:peaks")).toEqual(["sa-d-ar", "sa-d-ar-peaks"]);
    for (const c of D.detailClasses("moss", "leaves", "shape:cloud,depth:flat,label:upright,press:spring,bar:hatch,art:key")) expect(D.ALL_DETAIL_CLASSES).toContain(c);
    expect(D.effective("moss", "none", "shape:cloud")).toMatchObject({ shape: "cloud", depth: "paper", bar: "stem" });
  });
  it("словами: для строки и для «Применить»", () => {
    expect(D.describeDetails("auto")).toBe("как у вида");
    expect(D.describeDetails("shape:cloud,label:hand")).toBe("форма «Облако», подписи «От руки»");
    expect(D.shortDetails("auto")).toBe("как у вида");
    expect(D.shortDetails("shape:cloud,depth:keys,label:hand")).toBe("форма облако, объём клавиши и ещё 1");
  });
  it("память телефона: «как у вида» — ключа нет; запись говорит экранам", () => {
    expect(D.setDetails("label:hand,shape:leaf")).toBe("shape:leaf,label:hand");
    expect(store.sa_details).toBe("shape:leaf,label:hand");
    expect(D.details()).toBe("shape:leaf,label:hand");
    expect(heard).toContain(D.DETAILS_EVENT);
    D.setDetails("auto");
    expect(store.sa_details).toBeUndefined();
    expect(D.details()).toBe("auto");
  });
});

describe("v265 · поле стиля, свои стили, профиль, стиль для всех", () => {
  it("поле details: «как было» — «auto»; готовый стиль сбрасывает детали (владелец: «Сбрасывать»)", () => {
    expect(A.FIELDS).toContain("details");
    expect(A.DEFAULTS.details).toBe("auto");
    for (const st of A.STYLES) expect(st.details, st.id).toBe("auto");
    const view = { theme: "light", text: "normal", palette: "copper", look: "blot", lbg: "white", wall: "blots", font: "sans", bg: "warm", corners: "soft", density: "airy", contrast: "normal" };
    const blot = A.STYLES.find((s) => s.id === "blot");
    expect(A.matchStyle({ ...view, details: "auto" }, blot)).toBe(true);
    expect(A.matchStyle(view, blot)).toBe(true);   // нет поля — как у вида
    expect(A.matchStyle({ ...view, details: "shape:cloud" }, blot)).toBe(false);
    expect(A.draftDiff({ ...view, details: "shape:cloud" }, blot)).toEqual(["details"]);
    expect(A.describeDraft({ ...view, details: "shape:cloud" }, blot)).toBe("детали как у вида");
    expect(A.describeDraft(view, { details: "label:hand,shape:cloud" })).toBe("форма «Облако», подписи «От руки»");
    expect(A.describeChanges(blot, { ...view, details: "depth:keys" })).toBe("объём «Клавиши»");
  });
  it("свои стили помнят детали; стили до v265 — «как у вида»", () => {
    const view = { theme: "dark", text: "normal", palette: "gold", look: "lens", bg: "warm", corners: "soft", density: "airy", lbg: "cream", wall: "none", font: "serif", contrast: "normal" };
    const l = MY.addMyStyle([], { ...view, details: "label:hand,shape:sticker" }, "Мой", "m1");
    expect(l[0].details).toBe("shape:sticker,label:hand");
    MY.writeMyStyles(l);
    expect(JSON.parse(store.sa_my_styles)[0].details).toBe("shape:sticker,label:hand");
    expect(MY.cleanStyle({ ...view, id: "o1", name: "Старый" }).details).toBe("auto");
    expect(MY.myStyleOf(l, { ...view, details: "shape:sticker,label:hand" })).toBeTruthy();
    expect(MY.myStyleOf(l, { ...view, details: "auto" })).toBe(null);
  });
  it("в профиле: ключ sa_details; «как у вида» в снимок не идёт; с сервера — ставится; сверка слышит событие", () => {
    expect(LS.LOOK_KEYS).toContain("sa_details");
    store.sa_details = "auto";
    expect(LS.lookSnap()).not.toHaveProperty("sa_details");
    store.sa_details = "shape:cloud";
    expect(LS.lookSnap().sa_details).toBe("shape:cloud");
    LS.putSnap({ sa_details: "depth:paper" });
    expect(store.sa_details).toBe("depth:paper");
    LS.putSnap({});
    expect(store.sa_details).toBeUndefined();
    const src = rd("lib/look-sync.js");
    expect(src).toContain("evs.push(DETAILS_EVENT);");
    expect(src).toContain('setDetails(data.sa_details || "auto");');
  });
  it("стиль для всех: детали закрепляются вместе с видом; «как у вида» — тоже явно", () => {
    expect(LD.DEF_KEYS).toContain("sa_details");
    expect(LD.DEF_PLAIN.sa_details).toBe("auto");
    expect(LD.pinSnap().sa_details).toBe("auto");
    expect(LD.defView({ sa_details: "art:leaves" }, A.DEFAULTS).details).toBe("art:leaves");
  });
  it("«Применить», кисть и расписание ставят детали (lib/look-apply.js, App.jsx)", () => {
    expect(rd("lib/look-apply.js")).toContain('if (diff.includes("details")) setDetails(to.details);');
    const app = rd("App.jsx");
    expect(app).toContain("v.details = det;");
    expect(app).toContain('const cls = lensOn(look) ? detailClasses(look, wallVisible ? wallSt.v : "none", det) : [];');
    expect(app).toContain("for (const c of ALL_DETAIL_CLASSES) document.documentElement.classList.toggle(c, cls.includes(c));");
    expect(app).toContain("if (cls.length) ensureSkinsCss();");
  });
});

describe("v265 · правила видов — осями деталей", () => {
  const X = FL.FEEL_X;
  it("форма, подписи, нажатие, рисунок: правила вида — пока ось «как у вида», те же — у выбранного значения", () => {
    expect(FL.axisScope("blot", "pr", "stamp")).toBe("html:is(.sa-lk-blot:not(.sa-d-pr),.sa-d-pr-stamp)");
    expect(FL.axisScope("moss", "pr", undefined)).toBe("html.sa-lk-moss:not(.sa-d-pr)");
    expect(SH.SHAPE_OF).toEqual({ pastel: "cloud", relief: "keys", blot: "sticker", moss: "leaf" });
    for (const k of SH.SHAPE_LOOKS) expect(SH.shapeCss(k), k).toContain("html:not(.sa-corner-strict):is(.sa-lk-" + k + ":not(.sa-d-sh),.sa-d-sh-" + SH.SHAPE_OF[k] + ") ");
    expect(SH.shapeCss("blot")).toContain("html:is(.sa-lk-blot:not(.sa-d-lb),.sa-d-lb-hand) :is(");
    expect(SH.shapeCss("relief")).toContain("html:is(.sa-lk-relief:not(.sa-d-lb),.sa-d-lb-upright) :is(");
    expect(FL.feelCss("pastel")).toContain("html:is(.sa-lk-pastel:not(.sa-d-pr),.sa-d-pr-spring) ");
    expect(FL.feelCss("moss")).toContain("html.sa-lk-moss:not(.sa-d-pr) ");
    expect(HE.HERO_CSS).toContain("html.sa-light:is(.sa-lk-moss:not(.sa-d-ar),.sa-d-ar-leaves) [data-look-hero]");
    expect(HE.HERO_CSS).toContain("html:not(.sa-light):is(.sa-lk-pastel:not(.sa-d-ar),.sa-d-ar-sky) [data-look-hero]");
  });
  it("тени и полоски вида — только пока свои: выбран другой объём или полоска — правила вида молчат", () => {
    const b = SH.shapeCss("blot"), m = SH.shapeCss("moss"), r = SH.shapeCss("relief"), p = SH.shapeCss("pastel");
    expect(b).toContain("html.sa-light.sa-lk-blot:not(.sa-d-dp) :is([data-lens-card]");
    expect(b).toContain("html.sa-lk-blot:not(.sa-d-dp) [data-lens-tag]");
    expect(m).toContain("html.sa-light.sa-lk-moss:not(.sa-d-dp) :is(.sa-look-lens .sa-dp");
    for (const [k, css] of [["blot", b], ["moss", m], ["relief", r], ["pastel", p]]) {
      for (const line of css.split("\n")) if (/:is\(\[data-prog\],\[data-track-bar\]\)/.test(line)) expect(line, k).toContain(":not(.sa-d-br)");
    }
    expect(FL.feelCss("relief")).toContain("html.sa-light.sa-lk-relief:not(.sa-d-dp) :is([data-lens-btn=\"main\"]");
    expect(SH.FIX264_CSS).toContain("html.sa-lk-moss:not(.sa-d-dp) :is([data-bar-lens],[data-rail-lens])");
  });
  it("выбранный объём: переменные на <html> для тёмной и светлой, правила — одни; сильнее правил видов", () => {
    const css = LDT.DETAIL_CSS;
    expect(LDT.DET_X).toBe(X + ":not(#sa-d1)");
    for (const v of LDT.DEPTHS) {
      expect(css, v).toContain("html:not(.sa-light).sa-d-dp-" + v + "{--dk-card:");
      expect(css, v).toContain("html.sa-light.sa-d-dp-" + v + "{--dk-card:");
    }
    expect(css).not.toContain("undefined");
    expect(css).toContain("html.sa-d-dp :is(.sa-lensbar,.sa-railpill)" + LDT.DET_X + "{box-shadow:var(--dk-card)!important}");
    expect(css).toContain("html.sa-d-dp :is([data-bar-lens],[data-rail-lens])" + LDT.DET_X + ">*{display:none!important}");
    expect(css).toContain("html.sa-d-dp " + FL.CARD_TAP + ":active" + LDT.DET_X + "{box-shadow:var(--dk-cardP)!important}");
    expect(css).toContain("html.sa-light.sa-d-dp-sticker [data-lens-tag]" + LDT.DET_X + "{box-shadow:inset 0 0 0 1.5px #19162B!important;transform:rotate(-2deg)}");
    // выделенные карточки («hi», «ok») рамку не теряют
    expect(css).toMatch(/html:is\(\.sa-d-dp-keys,\.sa-d-dp-sticker\) :is\(\[data-lens-card\][^{]*:not\(\[data-lens-card="hi"\]\):not\(\[data-lens-card="ok"\]\)/);
    expect(css.length).toBeLessThan(40000);
  });
  it("выбранные полоски: облако, желобок, штриховка, стебель — у любого вида", () => {
    const css = LDT.DETAIL_CSS;
    for (const v of LDT.BARS) for (const t of [":not(.sa-light)", ".sa-light"]) expect(css, v + t).toContain("html" + t + ".sa-d-br-" + v + " :is([data-prog],[data-track-bar])" + LDT.DET_X + "{");
    expect(css).toContain("border-radius:0 100% 0 100%;transform:rotate(-18deg)");   // листок стебля
  });
  it("в наборе стилей видов — последними (ui/look-skins.js)", () => {
    const s = rd("ui/look-skins.js");
    expect(s.indexOf('st.textContent += "\\n" + DETAIL_CSS;')).toBeGreaterThan(s.indexOf('st.textContent += "\\n" + SHAPE_CSS;'));
  });
});

describe("v265 · «Внешний вид»: строка «Детали»", () => {
  const noop = () => {};
  const T = { screen: {}, lessHead: {}, backBtn2: {}, lessHeadTitle: {}, modCard: {}, modTitle: { color: "#EFE4C8" }, modSub: { color: "#9C8760" }, modArrow: {}, para: {} };
  const props = { T, a11y: false, look: "lens", big: false, themeAuto: false, onA11y: noop, onBig: noop, onThemeAuto: noop, level: 0,
    bg: "warm", calm: false, onBg: noop, onCalm: noop, lbg: "cream", onLbg: noop, wall: "none", onWall: noop, onWallPhoto: noop, onBack: noop };
  it("строка в списке и шторка: шесть рядов плиток, первая — «как у вида» с тем, что у вида", async () => {
    const { renderToStaticMarkup: R } = await import("react-dom/server");
    const React = (await import("react")).default;
    const AP = await import("../ui/appearance.jsx");
    store.sa_details = "shape:cloud,label:hand";
    const list = R(React.createElement(AP.AppearanceScreen, props));
    expect(list).toContain('data-appear-row="details"');
    expect(list).toContain("форма облако, подписи от руки");
    const sh = R(React.createElement(AP.AppearanceScreen, { ...props, look: "blot", initialSheet: "details" }));
    for (const a of ["shape", "depth", "label", "press", "bar", "art"]) expect(sh, a).toContain('data-det-axis="' + a + '"');
    expect(sh).toContain('data-det-opt="shape:cloud" data-on="1"');
    expect(sh).toContain('data-det-opt="depth:auto" data-on="1"');
    expect(sh).toContain('aria-label="Объём: Как у вида (чернила)"');
    expect(sh).toContain("data-det-reset");
    expect((sh.match(/data-det-check=/g) || []).length).toBe(6);   // выбранная плитка — с галочкой, по одной в ряду
    expect((sh.match(/data-det-thumb=/g) || []).length).toBe(D.AXES.reduce((n, a) => n + D.VALUES[a].length, 0));
    delete store.sa_details;
    const none = R(React.createElement(AP.AppearanceScreen, { ...props, look: "now", initialSheet: "details" }));
    expect(none).toContain("data-det-classic");
    expect(none).not.toContain("data-det-reset");
  });
  it("выбор — сразу и плавно; форма при строгих углах их снимает; примерка — в форме деталей", () => {
    const src = rd("ui/appearance.jsx");
    expect(src).toContain('if (a === "shape" && v !== "auto" && shape.c === "strict") setCorners("soft"); setDetails(withDetail(det, a, v)); drop("details");');
    expect(src).toContain('const eff = effective(look, wall, lensOn(look) ? det : "auto"), shLook = SHAPE_LOOK[eff.shape] || look;');
    expect(src).toContain('fitCardExtra(eff.depth === "sticker" ? "blot" : "", light)');
    expect(src).toContain("fitProps.det = view.details;");
    expect(src).toContain("details: secDetails");
    expect(SH.SHAPE_LOOK).toEqual({ soft: "lens", cloud: "pastel", keys: "relief", sticker: "blot", leaf: "moss" });
  });
});
