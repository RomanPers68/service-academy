// v246 (Доп. 572): картинка под стеклом (море, зал, закат, сад, своё фото — lib/wallpaper.js), фон светлой темы (сливки,
// белый, лён, серый — lib/backdrop.js) и подсказка про Samsung Internet в тёмной теме телефона (lib/samsung.js,
// ui/samsung-hint.jsx). Владелец: «И да, запускаем 245😉»; про Android — «новая ссылка не исправила проблему».
// Номер v245 заняла срочная правка (скрипт Telegram через свой сайт, Доп. 571), поэтому эта версия — v246.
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
// события — считаем, какие ушли (setWall, setLightBackdrop)
const fired = [];
const realDispatch = globalThis.dispatchEvent;
globalThis.dispatchEvent = (e) => { fired.push(e.type); return realDispatch ? realDispatch.call(globalThis, e) : true; };

const W = await import("../lib/wallpaper.js");
const BG = await import("../lib/backdrop.js");
const A = await import("../lib/appearance.js");
const MY = await import("../lib/my-styles.js");
const LS = await import("../lib/look-sync.js");
const LA = await import("../lib/look-apply.js");
const SI = await import("../lib/samsung.js");
const rd = (f) => readFileSync(f, "utf8");
const h = React.createElement;
const R = (el) => renderToString(el).replace(/<!-- -->/g, "");
const clear = (o) => { for (const k of Object.keys(o)) delete o[k]; };
const T = { screen: {}, lessHead: {}, backBtn2: {}, lessHeadTitle: {}, modCard: {}, modTitle: { color: "#EFE4C8" }, modSub: { color: "#9C8760" }, modArrow: {}, para: {} };
const PHOTO = { src: "data:image/jpeg;base64,QUJD", top: "#c86432" };
const SAMSUNG = "Mozilla/5.0 (Linux; Android 14; SM-A546B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/31.0 Chrome/130.0.0.0 Mobile Safari/537.36";
const CHROME = "Mozilla/5.0 (Linux; Android 14; SM-A546B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";
const OLD_LIGHT = "radial-gradient(130% 80% at 50% -5%, rgba(255,251,240,0.9) 0%, rgba(255,251,240,0) 55%), #E8DEC8";

beforeEach(() => { clear(store); clear(sess); fired.length = 0; W.wallForTest("none"); BG.lightBackdropForTest("cream"); BG.backdropForTest && BG.backdropForTest("warm"); });

describe("v246 · версия и журнал", () => {
  it("сборка — последняя версия с тестом; Дополнение 572 со словами владельца, строки до 120", () => {
    const n = Number(/· сборка v(\d+)/.exec(rd("ui/menu-trainer.jsx"))[1]);
    const max = Math.max(...readdirSync("tests").map((f) => { const m = /^v(\d+)\.test\.js$/.exec(f); return m ? Number(m[1]) : 0; }));
    expect(n).toBe(max);
    expect(n).toBeGreaterThanOrEqual(246);
    const c = rd("CHANGES.md"), part = c.slice(c.indexOf("# Дополнение 572"));
    expect(part).toMatch(/^# Дополнение 572 — .*\(v246\)/);
    for (const w of ["запускаем 245", "новая ссылка не исправила", "Картинка под стеклом", "Сливки", "Лён", "Своё фото", "Samsung Internet",
      "lib/wallpaper.js", "lib/samsung.js", "ui/samsung-hint.jsx", "sa_bg_light", "sa_wall", "sa_wall_photo"])
      expect(part, w).toContain(w);
    const end = part.indexOf("\n# Дополнение", 10), own = end > 0 ? part.slice(0, end) : part;
    for (const line of own.split("\n")) expect(line.length, line).toBeLessThanOrEqual(120);
  });
});

describe("v246 · картинка под стеклом (lib/wallpaper.js)", () => {
  it("шесть вариантов с названиями; выбор — в памяти телефона, «без картинки» — ключа нет; событие App", () => {
    // v254 (Доп. 580): живые картинки — Камчатка, Сияние, Океан — сразу после «Без картинки», живой «Зал» за ними
    expect(W.WALLS).toEqual(["none", "kamchatka", "aurora", "ocean", "hall", "pastel", "peaks", "blots", "leaves", "sea", "sunset", "garden", "own"]);   // v258: и «Пастель»; v259: «Горы», «Кляксы», «Листья»
    expect(W.WALLS.map((v) => W.WALL_NAMES[v])).toEqual(["Без картинки", "Камчатка", "Сияние", "Тихий океан", "Зал", "Пастель", "Горы", "Кляксы", "Листья", "Море", "Закат", "Сад", "Своё фото"]);
    for (const v of W.WALLS) expect(W.WALL_SUBS[v], v).toBeTruthy();
    expect(W.wall()).toBe("none");
    expect(W.setWall("sea")).toBe("sea");
    expect(store.sa_wall).toBe("sea");
    expect(W.wall()).toBe("sea");
    expect(fired).toContain(W.WALL_EVENT);
    expect(W.setWall("что-то")).toBe("none");
    expect("sa_wall" in store).toBe(false);
    W.setWall("hall"); W.setWall("none");
    expect("sa_wall" in store).toBe(false);
  });
  it("видна: выбрана, а своё фото — только если фото есть на этом телефоне", () => {
    expect(W.wallOn("none", PHOTO)).toBe(false);
    expect(W.wallOn("sea", null)).toBe(true);
    expect(W.wallOn("own", null)).toBe(false);
    expect(W.wallOn("own", PHOTO)).toBe(true);
    expect(W.wallOn("чужое", PHOTO)).toBe(false);
    W.wallForTest("own"); expect(W.wallOn()).toBe(false);
    W.wallForTest("own", PHOTO); expect(W.wallOn()).toBe(true);
  });
  it("своё фото в памяти: только картинка data:, не больше 400 КБ; цвет верха — #rrggbb или запасной", () => {
    expect(W.photoOf(JSON.stringify(PHOTO))).toEqual(PHOTO);
    expect(W.photoOf({ src: PHOTO.src, top: "red" })).toEqual({ src: PHOTO.src, top: "#3A3026" });
    expect(W.photoOf({ src: "https://example.com/a.jpg", top: "#000000" })).toBeNull();
    expect(W.photoOf({ src: "data:text/html;base64,PGI+", top: "#000000" })).toBeNull();
    expect(W.photoOf({ src: "data:image/jpeg;base64," + "A".repeat(400000) })).toBeNull();
    expect(W.photoOf("не json")).toBeNull();
    expect(W.photoOf(null)).toBeNull();
  });
  it("сохранить фото: запись и событие; память полна — false, прежнее фото остаётся; null — убрать", () => {
    expect(W.setWallPhoto(PHOTO)).toBe(true);
    expect(JSON.parse(store.sa_wall_photo)).toEqual(PHOTO);
    expect(W.wallPhoto()).toEqual(PHOTO);
    expect(fired).toContain(W.WALL_EVENT);
    const real = globalThis.localStorage.setItem;
    globalThis.localStorage.setItem = () => { throw new Error("QuotaExceededError"); };
    try { expect(W.setWallPhoto({ src: "data:image/jpeg;base64,WFla", top: "#101010" })).toBe(false); }
    finally { globalThis.localStorage.setItem = real; }
    expect(W.wallPhoto()).toEqual(PHOTO);
    expect(W.setWallPhoto(null)).toBe(true);
    expect("sa_wall_photo" in store).toBe(false);
    expect(W.wallPhoto()).toBeNull();
  });
  it("слои: у тёмной и светлой темы свои цвета; без картинки — null; своё фото — под вуалью и с цветом под ним", () => {
    expect(W.wallLayers("none", false)).toBeNull();
    expect(W.wallLayers("own", false, null)).toBeNull();
    const sea = W.wallLayers("sea", false), seaL = W.wallLayers("sea", true);
    expect(sea.endsWith("linear-gradient(172deg, #0A2230 0%, #0B2533 46%, #06141B 100%)")).toBe(true);
    expect(seaL.endsWith("linear-gradient(172deg, #E6F0F1 0%, #EAF3F2 50%, #DDE9EC 100%)")).toBe(true);
    for (const v of ["sea", "hall", "sunset", "garden"]) {
      expect(W.wallLayers(v, false), v).toMatch(/^radial-gradient\(/);
      expect(W.wallLayers(v, false), v).not.toBe(W.wallLayers(v, true));
      expect(W.wallLayers(v, false), v).not.toContain("url(");   // ничего не скачивается: только градиенты
    }
    const own = W.wallLayers("own", false, PHOTO), ownL = W.wallLayers("own", true, PHOTO);
    expect(own).toBe('linear-gradient(180deg, rgba(10,8,5,0.52) 0%, rgba(10,8,5,0.7) 100%), url("data:image/jpeg;base64,QUJD") center / cover no-repeat, #14110A');
    expect(ownL).toBe('linear-gradient(180deg, rgba(250,246,238,0.58) 0%, rgba(250,246,238,0.72) 100%), url("data:image/jpeg;base64,QUJD") center / cover no-repeat, #E8DEC8');
  });
  it("огни зала: тринадцать, размер по масштабу (значки меньше), не меньше 2 px", () => {
    const full = W.wallLayers("hall", false, null, 1);
    expect(full.match(/radial-gradient\(circle \d+px/g)).toHaveLength(13);
    expect(full).toContain("radial-gradient(circle 30px at 12% 9%, rgba(246,196,112,0.42) 0%");
    expect(W.wallLayers("hall", false, null, 0.5)).toContain("radial-gradient(circle 15px at 12% 9%");
    expect(new Set(W.wallLayers("hall", false, null, 0.01).match(/circle \d+px/g))).toEqual(new Set(["circle 2px"]));
    // в светлой огни тише: не ярче 0.55
    for (const m of W.wallLayers("hall", true).matchAll(/circle \d+px at [\d.]+% [\d.]+%, rgba\(\d+,\d+,\d+,([\d.]+)\)/g)) expect(Number(m[1])).toBeLessThanOrEqual(0.55);
  });
  it("цвет верха (Telegram, полоса браузера): у готовых — свой, у своего фото — его верх под вуалью", () => {
    expect(W.wallTop("none", false)).toBeNull();
    expect(W.wallTop("sea", false)).toBe("#0B2533");
    expect(W.wallTop("sea", true)).toBe("#E6F0F1");
    expect(W.wallTop("hall", false)).toBe("#1C130A");
    expect(W.wallTop("own", false, null)).toBeNull();
    expect(W.wallTop("own", false, PHOTO)).toBe("#65341b");
    expect(W.wallTop("own", true, PHOTO)).toBe("#e5b99f");
  });
});

describe("v246 · своё фото: уменьшить и размыть на телефоне (makeWallPhoto)", () => {
  // холст и картинка — заглушки: проверяем, что и в каком размере рисуется, и что отдаётся
  const setup = (w, hgt, fail = false) => {
    const made = [];
    const doc = { createElement: (tag) => {
      const c = { tag, width: 0, height: 0, draws: [], puts: [], url: null };
      const ctx = { imageSmoothingEnabled: false, drawImage: (...a) => c.draws.push(a),
        getImageData: (x, y, ww, hh) => ({ data: Uint8ClampedArray.from({ length: ww * hh * 4 }, (_, i) => [200, 100, 50, 255][i % 4]), args: [x, y, ww, hh] }),
        putImageData: (im) => c.puts.push(im) };
      c.getContext = () => ctx;
      c.toDataURL = (type, q) => { c.url = [type, q]; return "data:image/jpeg;base64,QUJD"; };
      made.push(c); return c;
    } };
    const prev = { Image: globalThis.Image, create: URL.createObjectURL, revoke: URL.revokeObjectURL };
    globalThis.Image = class { set src(v) { this._s = v; setTimeout(() => (fail ? this.onerror && this.onerror() : this.onload && this.onload()), 0); } get src() { return this._s; } get naturalWidth() { return w; } get naturalHeight() { return hgt; } };
    URL.createObjectURL = () => "blob:test"; URL.revokeObjectURL = () => {};
    const done = () => { globalThis.Image = prev.Image; URL.createObjectURL = prev.create; URL.revokeObjectURL = prev.revoke; };
    return { made, doc, done };
  };
  it("квадратное фото: середина по ширине; 160 → 20 точек → вдвое вверх → 270 × 585, JPEG 0.82 (v256: сначала чёткая копия 600 × 1300)", async () => {
    const { made, doc, done } = setup(1000, 1000);
    try {
      const p = await W.makeWallPhoto({ name: "a.jpg" }, doc);
      expect(p.src).toBe("data:image/jpeg;base64,QUJD");
      expect(made.map((c) => [c.width, c.height])).toEqual([[600, 1300], [160, 347], [20, 43], [40, 86], [80, 172], [160, 344], [270, 585]]);
      const [, sx, sy, sw, sh, dx, dy, dw, dh] = made[0].draws[0];
      expect(sw).toBeCloseTo(1000 * 270 / 585, 3);
      expect(sx).toBeCloseTo((1000 - 1000 * 270 / 585) / 2, 3);
      expect([sy, sh, dx, dy, dw, dh]).toEqual([0, 1000, 0, 0, 600, 1300]);
      expect(made[1].draws[0]).toEqual([made[0], 0, 0, 160, 347]);
      expect(made[2].draws[0]).toEqual([made[1], 0, 0, 20, 43]);
      expect(made[6].draws[0]).toEqual([made[5], 0, 0, 270, 585]);
      expect(made[6].url).toEqual(["image/jpeg", 0.82]);
    } finally { done(); }
  });
  it("высокое фото — середина по высоте; спокойнее: на четверть к серому, яркость к середине; цвет верха — средний", async () => {
    const { made, doc, done } = setup(1000, 4000);
    try {
      const p = await W.makeWallPhoto({ name: "b.jpg" }, doc);
      const [, sx, sy, sw, sh] = made[0].draws[0];
      expect(sx).toBe(0); expect(sw).toBe(1000);
      expect(sh).toBeCloseTo(1000 * 585 / 270, 3);
      expect(sy).toBeCloseTo((4000 - 1000 * 585 / 270) / 2, 3);
      // 200,100,50 → яркость 117.65; к серому на четверть и контраст 0.85 → 172,108,76
      expect([...made[2].puts[0].data.slice(0, 4)]).toEqual([172, 108, 76, 255]);
      expect(p.top).toBe("#c86432");
    } finally { done(); }
  });
  it("нет файла или не картинка — ошибка (экран скажет «Не получилось открыть это фото»)", async () => {
    await expect(W.makeWallPhoto(null, {})).rejects.toThrow("no file");
    const { doc, done } = setup(10, 10, true);
    try { await expect(W.makeWallPhoto({ name: "x.heic" }, doc)).rejects.toThrow("image"); } finally { done(); }
  });
});

describe("v246 · фон светлой темы (lib/backdrop.js)", () => {
  it("четыре: сливки (как был), белый, лён, серый; сливки — ключа нет; событие то же, что у тёмной", () => {
    expect(BG.LIGHT_BGS).toEqual(["cream", "white", "linen", "gray"]);
    expect(BG.LIGHT_BGS.map((v) => BG.LBG_NAMES[v])).toEqual(["Сливки", "Белый", "Лён", "Серый"]);
    expect(BG.lightBackdrop()).toBe("cream");
    expect(BG.setLightBackdrop("linen")).toBe("linen");
    expect(store.sa_bg_light).toBe("linen");
    expect(fired).toContain(BG.BG_EVENT);
    expect(BG.setLightBackdrop("cream")).toBe("cream");
    expect("sa_bg_light" in store).toBe(false);
    expect(BG.setLightBackdrop("розовый")).toBe("cream");
  });
  it("сливки — как было, слово в слово; лён — с фактурой; сплошные цвета и образцы", () => {
    expect(BG.lightSceneOf("cream")).toBe(OLD_LIGHT);
    expect(BG.lightSceneOf("нет такого")).toBe(OLD_LIGHT);
    expect(BG.lightSceneOf("white")).toBe("radial-gradient(130% 80% at 50% -5%, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0) 55%), #F3F1EC");
    expect(BG.lightSceneOf("linen")).toContain("repeating-linear-gradient(0deg, rgba(110,92,64,0.035)");
    expect(BG.lightSceneOf("linen").endsWith("#E4DED2")).toBe(true);
    expect(BG.lightSceneOf("gray")).not.toContain("repeating");
    expect(BG.LIGHT_BGS.map(BG.lightSolidOf)).toEqual(["#E8DEC8", "#F3F1EC", "#E4DED2", "#E2E3E3"]);
    expect(BG.LSWATCH.cream).toEqual({ a: "#F5EEDF", b: "#E8DEC8" });   // как было у примерки
    for (const v of BG.LIGHT_BGS) expect(BG.LSWATCH[v].a, v).toMatch(/^#[0-9A-F]{6}$/);
  });
  it("lsurf: у сливок — как было; у остальных — свои слои; с картинкой — картинка во весь экран", () => {
    expect(BG.lsurf("scene", "C", "cream")).toBe("C");
    expect(BG.lsurf("bar", "C", "cream")).toBe("C");
    expect(BG.lsurf("scene", "C", "white")).toBe(BG.lightSceneOf("white"));
    expect(BG.lsurf("bg", "C", "gray")).toBe("#E2E3E3");
    expect(BG.lsurf("bar", "C", "white")).toBe("#FAF9F6");
    expect(BG.lsurf("нет", "C", "linen")).toBe("C");
    W.wallForTest("sea");
    expect(BG.lsurf("scene", "C", "cream")).toBe(W.wallLayers("sea", true));
    expect(BG.surf("scene", "W", "warm")).toBe(W.wallLayers("sea", false));
    expect(BG.lsurf("bar", "C", "white")).toBe("#FAF9F6");   // плотные полосы — свои и с картинкой
    expect(BG.surf("sheet", "#1C1710", "warm")).toBe("#1C1710");
  });
  it("sceneNow: картинка, иначе фон темы (тёмной — как в v240, светлой — свой)", () => {
    expect(BG.sceneNow(false, "black", "linen")).toBe(BG.sceneOf("black"));
    expect(BG.sceneNow(true, "black", "linen")).toBe(BG.lightSceneOf("linen"));
    expect(BG.sceneNow(true, "warm", "cream")).toBe(OLD_LIGHT);
    W.wallForTest("garden");
    expect(BG.sceneNow(false, "black", "linen")).toBe(W.wallLayers("garden", false));
    expect(BG.sceneNow(true, "black", "linen")).toBe(W.wallLayers("garden", true));
    W.wallForTest("own");   // выбрано своё фото, но его нет на этом телефоне — фон темы
    expect(BG.sceneNow(true, "warm", "gray")).toBe(BG.lightSceneOf("gray"));
  });
  it("класс на <html>: sa-lbg-* — только в светлой теме и не у сливок; тёмные — только в тёмной", () => {
    const set = new Set();
    const prev = globalThis.document;
    globalThis.document = { documentElement: { classList: { toggle: (c, on) => { if (on) set.add(c); else set.delete(c); } } } };
    try {
      BG.applyBgClass(false, "black", "linen"); expect([...set]).toEqual(["sa-lbg-linen"]);
      BG.applyBgClass(true, "black", "linen"); expect([...set]).toEqual(["sa-bg-black"]);
      BG.applyBgClass(false, "graphite", "white"); expect([...set]).toEqual(["sa-lbg-white"]);
      BG.applyBgClass(false, "graphite", "cream"); expect([...set]).toEqual([]);
    } finally { globalThis.document = prev; }
  });
  it("CSS слоёв на переменных: чат и «Живой диалог» (.sa-dlg.lt), столы — у белого, льна и серого; у сливок нет", () => {
    for (const k of ["white", "linen", "gray"]) {
      expect(BG.LBACKDROP_CSS, k).toContain("html.sa-light.sa-lbg-" + k + " .sa-dlg.lt{--bg:" + BG.lightSolidOf(k) + ";");
      expect(BG.LBACKDROP_CSS, k).toContain("html.sa-light.sa-lbg-" + k + " .tb,html.sa-light.sa-lbg-" + k + " .tbm,html.sa-light.sa-lbg-" + k + " .tbv{--bg:" + BG.lightSolidOf(k) + ";");
    }
    expect(BG.LBACKDROP_CSS).not.toContain("cream");
    expect(BG.LBG_CLASSES).toEqual({ white: "sa-lbg-white", linen: "sa-lbg-linen", gray: "sa-lbg-gray" });
  });
  it("слои со стилями в коде — светлая ветка через lsurf: график, брифинг, гоу-лист, «Сборка»", () => {
    for (const f of ["ui/schedule.jsx", "ui/briefing.jsx", "ui/golist.jsx", "ui/build.jsx"]) {
      const src = rd(f);
      expect(src, f).toMatch(/import \{ surf, lsurf(, bsurf)? \} from "\.\.\/lib\/backdrop\.js";/);   // v250: и bsurf (плотные тёплые фоны)
      expect(src, f).toContain('lsurf("scene", ');
    }
  });
});

describe("v246 · примерка, свои стили, «Применить», вид в профиле", () => {
  const cur = { theme: "dark", text: "normal", palette: "gold", look: "lens", bg: "warm", corners: "soft", density: "airy", lbg: "cream", wall: "none", font: "serif", contrast: "normal" };   // v248: и шрифт с контрастом
  it("поля lbg и wall: «как было» — сливки и без картинки; плашка говорит, что поменяется; перезапуска нет", () => {
    expect(A.DEFAULTS).toMatchObject({ lbg: "cream", wall: "none" });
    expect(A.FIELDS.slice(-5, -3)).toEqual(["lbg", "wall"]);   // v248: за ними — шрифт и контраст; v265: и детали
    expect(A.draftDiff(cur, { lbg: "linen", wall: "sea" })).toEqual(["lbg", "wall"]);
    expect(A.describeDraft(cur, { lbg: "linen" })).toBe("светлый фон «Лён»");
    expect(A.describeDraft(cur, { lbg: "white", wall: "hall" })).toBe("светлый фон «Белый», картинка «Зал»");
    expect(A.describeDraft(cur, { wall: "own" })).toBe("своё фото");
    expect(A.describeDraft({ ...cur, wall: "sea" }, { wall: "none" })).toBe("без картинки");
    expect(A.needsRestart(cur, { lbg: "gray", wall: "garden" })).toBe(false);
    // у готовых стилей этих полей нет: они их не трогают и совпадают при любой картинке; v258 (Доп. 584): кроме пастельных —
    // их картинка «Пастель» и есть их лицо (у светлой — и белый фон)
    for (const s of A.STYLES.filter((x) => !/^pastel|^(dawn|dusk|blot|blotnight|moss|mossnight|relief|terracotta)$/.test(x.id))) { expect(s.lbg, s.id).toBeUndefined(); expect(s.wall, s.id).toBeUndefined(); }
    expect(A.styleOf({ ...cur, wall: "sea", lbg: "gray" }).id).toBe("brand");
  });
  it("свои стили помнят светлый фон и картинку; стили v244 без них — как было; чужие значения — как было", () => {
    const l = MY.addMyStyle([], { ...cur, lbg: "linen", wall: "sunset" }, "Вечер", "s1");
    expect(l[0]).toMatchObject({ lbg: "linen", wall: "sunset" });
    MY.writeMyStyles(l);
    expect(JSON.parse(store.sa_my_styles)[0]).toMatchObject({ lbg: "linen", wall: "sunset" });
    expect(MY.cleanStyle({ id: "a", name: "Старый", theme: "dark", text: "normal", palette: "gold", look: "lens", bg: "warm" })).toMatchObject({ lbg: "cream", wall: "none" });
    expect(MY.cleanStyle({ id: "a", name: "Б", theme: "dark", text: "normal", palette: "gold", look: "lens", lbg: "pink", wall: "moon" })).toMatchObject({ lbg: "cream", wall: "none" });
    // свой стиль с картинкой — не «сейчас», пока картинка другая
    expect(MY.myStyleOf(l, cur)).toBeNull();
    expect(MY.myStyleOf(l, { ...cur, lbg: "linen", wall: "sunset" }).id).toBe("s1");
  });
  it("«Применить» (кисть и плашка): светлый фон и картинка — сразу, без перезапуска", () => {
    const r = LA.applyLook(cur, { ...cur, lbg: "gray", wall: "hall" }, { smooth: false });
    expect(r).toBe("done");
    expect(store.sa_bg_light).toBe("gray");
    expect(store.sa_wall).toBe("hall");
    expect(W.wall()).toBe("hall");
    expect(BG.lightBackdrop()).toBe("gray");
    expect(LA.applyLook({ ...cur, lbg: "gray", wall: "hall" }, { ...cur }, { smooth: false })).toBe("done");
    expect("sa_bg_light" in store || "sa_wall" in store).toBe(false);
  });
  it("вид в профиле: выбор картинки и светлый фон — в снимке; само фото — нет (только на этом телефоне)", () => {
    expect(LS.LOOK_KEYS).toContain("sa_bg_light");
    expect(LS.LOOK_KEYS).toContain("sa_wall");
    expect(LS.LOOK_KEYS).not.toContain("sa_wall_photo");
    store.sa_bg_light = "white"; store.sa_wall = "own"; store.sa_wall_photo = JSON.stringify(PHOTO);
    expect(LS.lookSnap()).toEqual({ sa_bg_light: "white", sa_wall: "own" });
    store.sa_bg_light = "cream"; store.sa_wall = "none";
    expect(LS.lookSnap()).toEqual({});
    expect(LS.cleanSnap({ sa_bg_light: "linen", sa_wall: "sea", sa_wall_photo: "x" })).toEqual({ sa_bg_light: "linen", sa_wall: "sea" });
  });
  it("взять вид из профиля: светлый фон и картинка ставятся; в профиле их нет — как было", () => {
    LS.putSnap({ sa_bg_light: "linen", sa_wall: "garden" });
    expect(BG.lightBackdrop()).toBe("linen");
    expect(W.wall()).toBe("garden");
    expect(store.sa_bg_light).toBe("linen");
    LS.putSnap({});
    expect(BG.lightBackdrop()).toBe("cream");
    expect(W.wall()).toBe("none");
    expect("sa_wall" in store).toBe(false);
  });
  it("сверка слышит картинку: WALL_EVENT в списке событий; события фона светлой — те же, что у тёмной", () => {
    const src = rd("lib/look-sync.js");
    expect(src).toContain("const evs = [TEXT_EVENT, BG_EVENT, CALM_EVENT, LOOK_EVENT, SHAPE_EVENT, BLOCKS_EVENT, MY_EVENT, TOUCH_EVENT, WALL_EVENT, FONT_EVENT, CONTRAST_EVENT, BASE_EVENT, TOOLS_EVENT, AUTO_EVENT];");   // v249: и инструменты, расписание   // v248: и шрифт с контрастом, основа стиля
  });
});

describe("v246 · Samsung Internet в тёмной теме телефона (lib/samsung.js)", () => {
  it("кто: Samsung Internet — да, Chrome — нет; из APK — по referrer android-app://app.serviceacademy.twa", () => {
    expect(SI.isSamsung(SAMSUNG)).toBe(true);
    expect(SI.isSamsung(CHROME)).toBe(false);
    expect(SI.isSamsung("")).toBe(false);
    expect(SI.inApk("android-app://app.serviceacademy.twa/")).toBe(true);
    expect(SI.inApk("android-app://com.android.chrome/")).toBe(false);
    expect(SI.inApk("https://service-academy.vercel.app/")).toBe(false);
    expect(SI.prefersDark({ matchMedia: (q) => ({ matches: q === "(prefers-color-scheme: dark)" }) })).toBe(true);
    expect(SI.prefersDark({ matchMedia: () => ({ matches: false }) })).toBe(false);
    expect(SI.prefersDark(null)).toBe(false);
  });
  it("когда показать: Samsung и тёмная тема телефона; «Понятно» — на три дня", () => {
    const now = 1_765_000_000_000;
    expect(SI.siHintDue({ ua: SAMSUNG, dark: true, at: 0, now })).toBe(true);
    expect(SI.siHintDue({ ua: SAMSUNG, dark: false, at: 0, now })).toBe(false);
    expect(SI.siHintDue({ ua: CHROME, dark: true, at: 0, now })).toBe(false);
    expect(SI.siHintDue({ ua: SAMSUNG, dark: true, at: now - 864e5, now })).toBe(false);
    expect(SI.siHintDue({ ua: SAMSUNG, dark: true, at: now - 4 * 864e5, now })).toBe(true);
    SI.closeSiHint(now);
    expect(store[SI.SI_KEY]).toBe(String(now));
    expect(SI.siHintDue({ ua: SAMSUNG, dark: true, now: now + 864e5 })).toBe(false);   // память телефона
    expect(SI.siHintDue({ ua: SAMSUNG, dark: true, now: now + SI.SI_PAUSE + 1 })).toBe(true);
  });
  it("что сделать: из APK — включить Chrome и открыть заново; в браузере — открыть в Chrome; запасной путь — в Samsung", () => {
    const apk = SI.siSteps(true), web = SI.siSteps(false);
    expect(apk).toHaveLength(2);
    expect(apk[0]).toContain("Включи Chrome");
    expect(apk[0]).toContain("Play Маркета");
    expect(apk[1]).toContain("недавних приложений");
    expect(apk[1]).toContain("Войти по коду нужно будет один раз");
    expect(web).toEqual(["Открой приложение в Chrome: там цвета правильные, и его можно поставить на экран «Домой»."]);
    expect(SI.SI_ALT).toBe("Или в Samsung Internet: меню ☰ → выключи «Тёмный режим».");
  });
  it("карточка: заголовок, шаги, запасной путь, «Понятно»; в APK — шаги про Chrome", async () => {
    const { SamsungHint } = await import("../ui/samsung-hint.jsx");
    const web = R(h(SamsungHint, { a11y: false }));
    expect(web).toContain('role="note"');
    expect(web).toContain('data-si-hint="web"');
    expect(web).toContain("Цвета не те? Это Samsung Internet");
    expect(web).toContain("золото становится оранжевым");
    expect(web).toContain("Открой приложение в Chrome");
    expect(web).toContain("выключи «Тёмный режим»");
    expect(web).toContain('data-si-close=""');
    expect(web).toContain("Понятно");
    const prev = globalThis.document;
    globalThis.document = { referrer: "android-app://app.serviceacademy.twa/" };
    try {
      const apk = R(h(SamsungHint, { a11y: true }));
      expect(apk).toContain('data-si-hint="apk"');
      expect(apk).toContain("Включи Chrome");
      expect(apk).toContain("недавних приложений");
    } finally { globalThis.document = prev; }
  });
  it("где: на главной (App, пока не закрыли) и всегда на «Внешнем виде», пока так", () => {
    const app = rd("App.jsx");
    expect(app).toContain('import { siHintDue } from "./lib/samsung.js";');
    expect(app).toContain("const [siHint, setSiHint] = useState(() => siHintDue());");
    // v247 (Доп. 573): между подсказкой и RoleSelect — карточка дегустации
    expect(app).toContain("{siHint && profile ? <SamsungHint a11y={a11y} onClose={() => setSiHint(false)} /> : null}{tasteN && profile ?");
    const ap = rd("ui/appearance.jsx");
    expect(ap).toContain("const [siHere, setSiHere] = React.useState(() => isSamsung() && prefersDark());");
    expect(ap).toContain("{siHere ? <SamsungHint a11y={light} onClose={() => setSiHere(false)} /> : null}");
  });
});

describe("v246 · экран «Внешний вид»", () => {
  const base = { T, look: "lens", bg: "warm", onA11y: () => {}, onBg: () => {}, onLbg: () => {}, onWall: () => {}, onWallPhoto: () => {}, onBack: () => {} };
  it("карточка «Картинка под стеклом»: шесть плиток со значками, выбранная отмечена, подпись выбранной", async () => {
    const { AppearanceScreen } = await import("../ui/appearance.jsx");
    const html = R(h(AppearanceScreen, { ...base, a11y: false, wall: "sea", initialSheet: "wall" }));   // v250: в шторке «Картинка под стеклом»
    expect(html).toContain('data-appear="wall"');
    expect(html).toContain("Картинка под стеклом");
    expect(R(h(AppearanceScreen, { ...base, a11y: false, wall: "sea" }))).toContain('data-appear-row="wall" aria-label="Картинка: Море"');   // строка списка
    expect(html).toContain('role="radiogroup" aria-label="Картинка под стеклом"');
    for (const v of W.WALLS) expect(html, v).toContain('data-wall-opt="' + v + '"');
    expect(html).toContain('data-wall-opt="sea" data-on="1"');
    expect(html).toContain("Море: глубина и бирюза.");
    expect(html).toContain('data-fit-wall="sea"');
    expect(html).toContain('type="file" accept="image/*" data-wall-file=""');
    expect(html).not.toContain("data-wall-own");   // фото нет и оно не выбрано — кнопок фото нет
  });
  it("своё фото: нет на телефоне — «Выбрать фото» и пояснение; есть — «Другое фото», «Убрать фото», хранится только здесь", async () => {
    const { AppearanceScreen } = await import("../ui/appearance.jsx");
    const none = R(h(AppearanceScreen, { ...base, a11y: false, wall: "own", wallPhoto: null, initialSheet: "wall" }));
    expect(none).toContain('aria-label="Своё фото, выбрать фото"');
    expect(none).toContain("Выбрать фото");
    expect(none).toContain("Фото на этом телефоне нет: выбери его здесь.");
    expect(none).not.toContain("data-fit-wall");
    const has = R(h(AppearanceScreen, { ...base, a11y: false, wall: "own", wallPhoto: PHOTO, initialSheet: "wall" }));
    expect(has).toContain('data-fit-wall="own"');
    expect(has).toContain("Другое фото");
    expect(has).toContain('data-wall-remove=""');
    expect(has).toContain("Фото хранится только на этом телефоне.");
    expect(has).toContain("Своё фото: размытое фото с телефона.");
  });
  it("строка «Фон»: в светлой — сливки, белый, лён, серый; в тёмной — свои; у каждой темы свой фон", async () => {
    const { AppearanceScreen } = await import("../ui/appearance.jsx");
    const light = R(h(AppearanceScreen, { ...base, a11y: true, lbg: "linen", initialSheet: "font" }));   // v250: в шторке «Шрифт и фон»
    for (const w of ["Сливки", "Белый", "Лён", "Серый"]) expect(light, w).toContain(w);
    expect(light).toContain("У тёмной темы фон свой.");
    expect(light).toContain('data-fit-lbg="linen"');
    expect(light).not.toContain("Фон виден в тёмной теме.");
    const dark = R(h(AppearanceScreen, { ...base, a11y: false, initialSheet: "font" }));
    expect(dark).toContain("Графит");
    expect(dark).toContain("У светлой темы фон свой.");
    expect(dark).not.toContain("Сливки");
    // без onLbg (старый вызов) — как было
    const legacy = R(h(AppearanceScreen, { T, a11y: true, look: "lens", onA11y: () => {}, onBg: () => {}, onBack: () => {}, initialSheet: "font" }));
    expect(legacy).toContain("Фон виден в тёмной теме.");
    expect(legacy).not.toContain('data-appear="wall"');
  });
  it("код экрана: картинка — сразу и плавно; фото — с телефона, ошибки словами; примерка своих стилей — с полями", () => {
    const src = rd("ui/appearance.jsx");
    expect(src).toContain("if (v === \"own\" && !hasPhoto) { vibrate(\"light\"); openPicker(); return; }");
    expect(src).toContain("smoothly(() => { if (onWall) onWall(v); drop(\"wall\"); }, '[data-appear=\"wall\"]');");
    expect(src).toContain("const p = await makeWallPhoto(f);");
    expect(src).toContain('if (onWallPhoto && onWallPhoto(p) === false) { setPhotoErr("Фото не поместилось в память телефона. Попробуй другое."); return; }');
    expect(src).toContain('catch (err) { setPhotoErr("Не получилось открыть это фото. Попробуй другое."); }');
    expect(src).toContain("const pickLbg = (v) => smoothly(() => { if (onLbg) onLbg(v); drop(\"lbg\"); }, '[data-ql-seg=\"Фон\"]');");
    expect(src).toContain("const current = { theme: themeAuto ? \"auto\" : light ? \"light\" : \"dark\", text: TEXT_LEVELS[lv], palette: curPal, look, bg, corners: shape.c, density: shape.d, lbg, wall,\n    font: tc.f, contrast: tc.c };");   // v248: и шрифт с контрастом
  });
});

describe("v246 · App, заставка, демо", () => {
  it("App: фон светлой темы и картинка — в состоянии, сразу по событиям; корень прозрачный под картинкой", () => {
    const app = rd("App.jsx");
    expect(app).toContain("useEffect(() => { const on = () => { setBgMode(backdrop()); setLbgMode(lightBackdrop()); }; window.addEventListener(BG_EVENT, on);");
    expect(app).toContain("useEffect(() => { const on = () => setWallSt({ v: wallNow(), p: wallPhoto() }); window.addEventListener(WALL_EVENT, on);");
    expect(app).toContain("try { document.documentElement.classList.toggle(WALL_CLASS, wallVisible); } catch (e) {}");
    expect(app).toContain('document.body.style.background = wallVisible ? "transparent" : bg;');
    expect(app).toContain('if (a11y && lbgMode !== "cream") t = { ...t, app: { ...t.app, background: lightSceneOf(lbgMode) } };');
    expect(app).toContain('if (wallVisible) t = { ...t, app: { ...t.app, background: "transparent" } };');
    expect(app).toContain("lbg={lbgMode} onLbg={setLightBackdrop} wall={wallSt.v} wallPhoto={wallSt.p} onWall={setWall} onWallPhoto={setWallPhoto}");
    // долгое нажатие на кисть: «сейчас» — и с фоном светлой и картинкой (проба поймала: свой стиль с картинкой
    // не узнавался, и круг стоял на нём)
    expect(app).toContain('palette: p.id === CUSTOM_ID ? p : p.id, look, bg: bgMode, corners: shape.c, density: shape.d, lbg: lbgMode, wall: wallSt.v,\n      font: fontNow(), contrast: contrastNow() };');   // v248: и шрифт с контрастом
  });
  it("заставка и шапка Telegram знают фон светлой темы — те же цвета, что lightSolidOf", () => {
    const html = rd("index.html");
    const m = /var lt = "#E8DEC8"; try \{ lt = (\{[^}]+\})\[localStorage\.getItem\("sa_bg_light"\)\] \|\| lt; \} catch \(e\) \{\}/.exec(html);
    expect(m).toBeTruthy();
    const map = JSON.parse(m[1].replace(/(\w+):/g, '"$1":'));
    for (const k of ["white", "linen", "gray"]) expect(map[k], k).toBe(BG.lightSolidOf(k));
    expect(html).toContain("if (tg.setBackgroundColor) tg.setBackgroundColor(light ? lt : dk);");
    const s = /var slb=(\{[^}]+\})\[localStorage\.getItem\("sa_bg_light"\)\];if\(slb&&localStorage\.getItem\("sa_a11y"\)==="1"\)/.exec(html);
    expect(s).toBeTruthy();
    expect(JSON.parse(s[1].replace(/(\w+):/g, '"$1":'))).toEqual(map);
  });
  it("демо хранит фон светлой, картинку и фото при смене человека", () => {
    expect(rd("tools/claude/demo-app/boot.js")).toContain('keep.add("sa_bg_light"); keep.add("sa_wall"); keep.add("sa_wall_photo");');
  });
});
