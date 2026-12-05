// v256 (Доп. 582): сила размытия своего фото. Владелец спросил: «Почему, когда добавляешь свое фото и медиатеки оно в
// приложении блюрится? Так и задумано, верно?» — да, так задумано; предложено: «могу добавить выбор: сильное размытие,
// лёгкое или без размытия». Владелец: «Да, давай добавим силу размытия😉». lib/wallpaper.js: чёткая копия фото 600 × 1300
// (только на этом телефоне), из неё — фото нужной силы; вуаль тем легче, чем чётче фото. ui/appearance.jsx: «Размытие».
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

const W = await import("../lib/wallpaper.js");
const rd = (f) => readFileSync(f, "utf8");
const h = React.createElement;
const R = (el) => renderToString(el).replace(/<!-- -->/g, "");
const clear = (o) => { for (const k of Object.keys(o)) delete o[k]; };
const T = { screen: {}, lessHead: {}, backBtn2: {}, lessHeadTitle: {}, modCard: {}, modTitle: { color: "#EFE4C8" }, modSub: { color: "#9C8760" }, modArrow: {}, para: {} };
const SRC = "data:image/jpeg;base64,QUJD", SHARP = "data:image/jpeg;base64,U0hBUlA=";
const PHOTO = { src: SRC, top: "#c86432" };

// холст и картинка — заглушки (как в tests/v246.test.js): что и в каком размере рисуется, что отдаётся
const setup = (w, hgt) => {
  const made = [];
  const doc = { createElement: (tag) => {
    const c = { tag, width: 0, height: 0, draws: [], puts: [], url: null };
    const ctx = { imageSmoothingEnabled: false, drawImage: (...a) => c.draws.push(a),
      getImageData: (x, y, ww, hh) => ({ data: Uint8ClampedArray.from({ length: ww * hh * 4 }, (_, i) => [200, 100, 50, 255][i % 4]) }),
      putImageData: (im) => c.puts.push(im) };
    c.getContext = () => ctx;
    c.toDataURL = (type, q) => { c.url = [type, q]; return "data:image/jpeg;base64,Q" + made.indexOf(c); };
    made.push(c); return c;
  } };
  const prev = { Image: globalThis.Image, create: URL.createObjectURL, revoke: URL.revokeObjectURL };
  const loaded = [];
  globalThis.Image = class { set src(v) { this._s = v; loaded.push(v); setTimeout(() => this.onload && this.onload(), 0); } get src() { return this._s; } get naturalWidth() { return w; } get naturalHeight() { return hgt; } };
  URL.createObjectURL = () => "blob:test"; URL.revokeObjectURL = () => {};
  const done = () => { globalThis.Image = prev.Image; URL.createObjectURL = prev.create; URL.revokeObjectURL = prev.revoke; };
  return { made, doc, done, loaded };
};

beforeEach(() => { clear(store); clear(sess); W.wallForTest("none"); });

describe("v256 · версия и журнал", () => {
  it("сборка — последняя версия с тестом; Дополнение 582 со словами владельца и проверками, строки до 120", () => {
    const n = Number(/· сборка v(\d+)/.exec(rd("ui/menu-trainer.jsx"))[1]);
    const max = Math.max(...readdirSync("tests").map((f) => { const m = /^v(\d+)\.test\.js$/.exec(f); return m ? Number(m[1]) : 0; }));
    expect(n).toBe(max);
    expect(n).toBeGreaterThanOrEqual(256);
    const c = rd("CHANGES.md"), part = c.slice(c.indexOf("# Дополнение 582"));
    expect(part).toMatch(/^# Дополнение 582 — .*\(v256\)/);
    for (const w of ["Почему, когда добавляешь свое фото и медиатеки", "Да, давай добавим силу", "Сильное", "Лёгкое", "Без", "Проверки"]) expect(part, w).toContain(w);
    const end = part.indexOf("\n# Дополнение", 10), own = end > 0 ? part.slice(0, end) : part;
    expect(own).not.toContain("ЗАПОЛНИТЬ");
    for (const line of own.split("\n")) expect(line.length, line).toBeLessThanOrEqual(120);
  });
});

describe("v256 · сила размытия (lib/wallpaper.js)", () => {
  it("три силы: сильное (как было), лёгкое, без; у прежних фото силы в памяти нет — сильное", () => {
    expect(W.BLURS).toEqual(["strong", "soft", "none"]);
    expect(W.BLURS.map((b) => W.BLUR_NAMES[b])).toEqual(["Сильное", "Лёгкое", "Без"]);
    expect(W.photoOf(PHOTO)).toEqual(PHOTO);
    expect(W.photoOf({ ...PHOTO, blur: "strong" })).toEqual(PHOTO);
    expect(W.photoOf({ ...PHOTO, blur: "soft" })).toEqual({ ...PHOTO, blur: "soft" });
    expect(W.photoOf({ ...PHOTO, blur: "резко" })).toEqual(PHOTO);
  });
  it("вуаль: у сильного — как было; чем чётче фото, тем легче (и в тёмной, и в светлой)", () => {
    const a = (blur, light) => [...W.wallLayers("own", light, { ...PHOTO, blur }).matchAll(/rgba\(\d+,\d+,\d+,([\d.]+)\)/g)].map((m) => Number(m[1]));
    expect(W.wallLayers("own", false, PHOTO)).toBe('linear-gradient(180deg, rgba(10,8,5,0.52) 0%, rgba(10,8,5,0.7) 100%), url("' + SRC + '") center / cover no-repeat, #14110A');
    expect(a("soft", false)).toEqual([0.44, 0.64]); expect(a("none", false)).toEqual([0.36, 0.58]);
    expect(a("soft", true)).toEqual([0.5, 0.66]); expect(a("none", true)).toEqual([0.42, 0.6]);
    expect(W.wallTop("own", false, { ...PHOTO, blur: "none" })).not.toBe(W.wallTop("own", false, PHOTO));
  });
  it("новое фото — с чёткой копией рядом; та же фотография другой силы — копия остаётся; убрать — обе", () => {
    expect(W.setWallPhoto({ ...PHOTO, sharp: SHARP })).toBe(true);
    expect(store[W.SHARP_KEY]).toBe(SHARP); expect(W.wallSharp()).toBe(SHARP);
    expect(JSON.parse(store.sa_wall_photo)).toEqual(PHOTO);   // копия — отдельно, не в фото
    expect(W.setWallPhoto({ src: "data:image/jpeg;base64,WFla", top: "#101010", blur: "soft" })).toBe(true);
    expect(W.wallSharp()).toBe(SHARP); expect(W.wallPhoto().blur).toBe("soft");
    expect(W.setWallPhoto(null)).toBe(true);
    expect(W.SHARP_KEY in store).toBe(false); expect(W.wallSharp()).toBeNull(); expect(W.wallPhoto()).toBeNull();
  });
  it("память полна при новом фото — сначала уходит прежняя копия (она от прежнего фото), потом ещё раз", () => {
    W.setWallPhoto({ ...PHOTO, sharp: SHARP });
    const real = globalThis.localStorage.setItem;
    let n = 0;
    globalThis.localStorage.setItem = (k, v) => { if (k === "sa_wall_photo" && W.SHARP_KEY in store) throw new Error("QuotaExceededError"); n++; return real(k, v); };
    try { expect(W.setWallPhoto({ src: "data:image/jpeg;base64,TkVX", top: "#202020", sharp: "data:image/jpeg;base64,TkVXUw==" })).toBe(true); }
    finally { globalThis.localStorage.setItem = real; }
    expect(W.wallPhoto().src).toBe("data:image/jpeg;base64,TkVX");
    expect(W.wallSharp()).toBe("data:image/jpeg;base64,TkVXUw==");
  });
  it("сила для нового фото запоминается (сильное — ключа нет)", () => {
    expect(W.setWallBlur("none")).toBe("none"); expect(store[W.BLUR_KEY]).toBe("none"); expect(W.wallBlur()).toBe("none");
    expect(W.setWallBlur("strong")).toBe("strong"); expect(W.BLUR_KEY in store).toBe(false);
    expect(W.setWallBlur("x")).toBe("strong");
  });
});

describe("v256 · фото нужной силы из чёткой копии (makeWallPhoto, reblurWallPhoto)", () => {
  it("лёгкое: копия 600 × 1300 → 270 → 72 точки → вдвое вверх → 360 × 780, спокойнее чуть-чуть; копия — JPEG 0.8", async () => {
    const { made, doc, done } = setup(1000, 1000);
    try {
      const p = await W.makeWallPhoto({ name: "a.jpg" }, doc, "soft");
      expect(made.map((c) => [c.width, c.height])).toEqual([[600, 1300], [270, 585], [72, 156], [144, 312], [288, 624], [360, 780]]);
      expect(p.blur).toBe("soft");
      expect(made[5].url).toEqual(["image/jpeg", 0.82]); expect(p.src).toBe("data:image/jpeg;base64,Q5");
      expect(made[0].url).toEqual(["image/jpeg", 0.8]); expect(p.sharp).toBe("data:image/jpeg;base64,Q0");
      // 200,100,50 → яркость 117.65; к серому на 15 % и контраст 0.92 → 183,105,66
      expect([...made[2].puts[0].data.slice(0, 4)]).toEqual([183, 105, 66, 255]);
    } finally { done(); }
  });
  it("без размытия: сама копия (JPEG 0.8) — и фото, и копия одна строка; цвет верха — по маленькой", async () => {
    const { made, doc, done } = setup(800, 1600);
    try {
      const p = await W.makeWallPhoto({ name: "b.jpg" }, doc, "none");
      expect(made.map((c) => [c.width, c.height])).toEqual([[600, 1300], [20, 43]]);
      expect(p.src).toBe("data:image/jpeg;base64,Q0"); expect(p.sharp).toBe(p.src);
      expect(p.top).toBe("#c86432"); expect(p.blur).toBe("none");
    } finally { done(); }
  });
  it("по умолчанию — последняя выбранная сила; reblur — та же копия, другая сила, без нового выбора", async () => {
    W.setWallBlur("soft");
    const { made, doc, done, loaded } = setup(1000, 1000);
    try {
      expect((await W.makeWallPhoto({ name: "a.jpg" }, doc)).blur).toBe("soft");
      made.length = 0;
      const p = await W.reblurWallPhoto(SHARP, "strong", doc);
      expect(loaded.at(-1)).toBe(SHARP);
      expect(made.map((c) => [c.width, c.height])).toEqual([[600, 1300], [160, 347], [20, 43], [40, 86], [80, 172], [160, 344], [270, 585]]);
      expect(made[0].draws[0].slice(1)).toEqual([0, 0, 600, 1300]);
      expect(p.blur).toBe("strong"); expect(p.sharp).toBeUndefined();
      await expect(W.reblurWallPhoto(null, "none", doc)).rejects.toThrow("no photo");
    } finally { done(); W.setWallBlur("strong"); }
  });
});

describe("v256 · «Размытие» в шторке «Картинка» (ui/appearance.jsx)", () => {
  const base = { T, look: "lens", bg: "warm", onA11y: () => {}, onBg: () => {}, onLbg: () => {}, onWall: () => {}, onWallPhoto: () => {}, onBack: () => {} };
  it("есть фото — переключатель из трёх, выбрана сила фото; подпись говорит, какое фото сейчас", async () => {
    const { AppearanceScreen } = await import("../ui/appearance.jsx");
    const strong = R(h(AppearanceScreen, { ...base, wall: "own", wallPhoto: PHOTO, initialSheet: "wall" }));
    expect(strong).toContain('data-wall-blur=""');
    expect(strong).toContain('role="radiogroup" aria-label="Размытие"');
    for (const b of W.BLURS) expect(strong, b).toContain('data-ql="Размытие:' + b + '"');
    expect(strong).toMatch(/aria-checked="true" data-ql="Размытие:strong"/);
    expect(strong).toContain("Своё фото: размытое фото с телефона.");
    const none = R(h(AppearanceScreen, { ...base, wall: "own", wallPhoto: { ...PHOTO, blur: "none" }, initialSheet: "wall" }));
    expect(none).toMatch(/aria-checked="true" data-ql="Размытие:none"/);
    expect(none).toContain("Своё фото: фото с телефона, без размытия.");
    expect(R(h(AppearanceScreen, { ...base, wall: "own", wallPhoto: { ...PHOTO, blur: "soft" }, initialSheet: "wall" }))).toContain("Своё фото: фото с телефона, слегка размыто.");
  });
  it("фото нет — переключателя нет; у фото до v256 копии нет — подсказка выбрать фото заново (в коде экрана)", async () => {
    const { AppearanceScreen } = await import("../ui/appearance.jsx");
    expect(R(h(AppearanceScreen, { ...base, wall: "sea", wallPhoto: null, initialSheet: "wall" }))).not.toContain('data-wall-blur=""');
    const src = rd("ui/appearance.jsx");
    expect(src).toContain("Это фото сохранено уже размытым. Выбери его заново, и сила размытия применится.");
    expect(src).toContain("const p = await reblurWallPhoto(sharp, v);");
  });
});
