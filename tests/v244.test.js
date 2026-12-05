// v244 (Доп. 570): свои стили (сохранить вид под именем, плитки во «Внешнем виде», долгое нажатие на кисть — по кругу),
// «Полночь» в готовых, вид — в профиле (этап 83: look_get / look_set, lib/look-sync.js). Владелец: «По классике, все 8😉😅».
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

const A = await import("../lib/appearance.js");
const MY = await import("../lib/my-styles.js");
const LS = await import("../lib/look-sync.js");
const LA = await import("../lib/look-apply.js");
const P = await import("../lib/palette.js");
const HL = await import("../lib/home-look.js");
const { makeServer } = await import("../tools/claude/demo-app/fake-server.js");
const rd = (f) => readFileSync(f, "utf8");
const h = React.createElement;
const R = (el) => renderToString(el).replace(/<!-- -->/g, "");
const clear = (o) => { for (const k of Object.keys(o)) delete o[k]; };
const T = { screen: {}, lessHead: {}, backBtn2: {}, lessHeadTitle: {}, modCard: {}, modTitle: { color: "#EFE4C8" }, modSub: { color: "#9C8760" }, modArrow: {}, para: {} };
const tick = () => new Promise((r) => setTimeout(r, 0));
const VIEW = { theme: "dark", text: "normal", palette: "gold", look: "frost", bg: "black", corners: "soft", density: "airy", lbg: "cream", wall: "none", font: "serif", contrast: "normal" };   // v246: и светлый фон с картинкой; v248: шрифт, контраст

describe("v244 · версия и журнал", () => {
  it("сборка — последняя версия с тестом; Дополнение 570 со словами владельца, строки до 120", () => {
    const n = Number(/· сборка v(\d+)/.exec(rd("ui/menu-trainer.jsx"))[1]);
    const max = Math.max(...readdirSync("tests").map((f) => { const m = /^v(\d+)\.test\.js$/.exec(f); return m ? Number(m[1]) : 0; }));
    expect(n).toBe(max);
    expect(n).toBeGreaterThanOrEqual(244);
    const c = rd("CHANGES.md"), part = c.slice(c.indexOf("# Дополнение 570"));
    expect(part).toMatch(/^# Дополнение 570 — .*\(v244\)/);
    for (const w of ["По классике, все 8", "Мои стили", "Полночь", "кист", "look_get", "look_set", "lib/my-styles.js", "lib/look-sync.js", "lib/look-apply.js", "этап 83"])
      expect(part, w).toContain(w);
    const end = part.indexOf("\n# Дополнение", 10), own = end > 0 ? part.slice(0, end) : part;
    for (const line of own.split("\n")) expect(line.length, line).toBeLessThanOrEqual(120);
  });
});

describe("v244 · готовые стили и поля (lib/appearance.js)", () => {
  it("двенадцать стилей: «Полночь» — чёрный фон и «Матовое стекло»; «Бистро» и «Вывеска» — виды v243", () => {
    expect(A.STYLES.map((s) => s.name)).toEqual(["Фирменный", "Для чтения", "Строгий", "Море", "Закат", "Пудра", "Сад", "Ночь", "Крупно", "Полночь", "Бистро", "Вывеска", "Терраса", "Модерн", "Сканди",
      "Галерея", "Камин", "Театр", "Пастель", "Ночная пастель", "Небо", "Рассвет", "Сумерки", "Рельеф", "Ночной рельеф", "Клякса", "Ночная клякса", "Мох", "Ночной мох", "Терракота"]);   // v252   // v248: и ещё три; v258: и три пастельных
    expect(A.STYLES.find((s) => s.id === "midnight")).toEqual({ id: "midnight", name: "Полночь", theme: "dark", palette: "gold", look: "frost", bg: "black", details: "auto" });   // v248: текст стиль не трогает; v265: детали сбрасывает
    expect(A.STYLES.find((s) => s.id === "bistro")).toMatchObject({ theme: "light", look: "paper", palette: "copper" });
    expect(A.STYLES.find((s) => s.id === "sign")).toMatchObject({ theme: "dark", look: "neon", palette: "rose", bg: "black" });
    for (const s of A.STYLES) { expect(HL.LOOKS, s.id).toContain(s.look); expect(s.corners, s.id).toBeUndefined(); expect(s.density, s.id).toBeUndefined(); }
  });
  it("углы и плотность — поля: у готовых их нет (не трогают), у «как было» — есть; слова для плашки", () => {
    expect(A.FIELDS).toEqual(["theme", "text", "palette", "look", "bg", "corners", "density", "lbg", "wall", "font", "contrast", "details"]);   // v246; v248: шрифт, контраст; v265: детали
    const cur = { ...A.DEFAULTS, corners: "strict", density: "dense" };
    expect(A.draftDiff(cur, A.STYLES[0])).toEqual([]);   // «Фирменный» углы не трогает
    expect(A.draftDiff(cur, A.DEFAULTS)).toEqual(["corners", "density"]);
    expect(A.describeDraft(cur, A.DEFAULTS)).toBe("углы мягкие, карточки просторные");
    expect(A.describeDraft(A.DEFAULTS, { look: "frost", bg: "black", density: "dense" })).toBe("вид «Матовое стекло», фон чёрный, карточки компактные");
    for (const v of HL.LOOKS) expect(A.LOOK_WORD[v], v).toMatch(/^«.+»$/);
  });
});

describe("v244 · свои стили (lib/my-styles.js)", () => {
  it("сохранить: имя по умолчанию — первое свободное; не больше шести; негодный вид — нет", () => {
    let l = MY.addMyStyle([], VIEW, "", "a1");
    expect(l).toEqual([{ id: "a1", name: "Мой стиль 1", ...VIEW, details: "auto" }]);   // v265: у стилей до v265 детали — «как у вида»
    l = MY.addMyStyle(l, { ...VIEW, theme: "light" }, "  Смена   днём ", "a2");
    expect(l[1].name).toBe("Смена днём");
    expect(MY.autoName([{ name: "Мой стиль 1" }, { name: "Мой стиль 3" }])).toBe("Мой стиль 2");
    expect(MY.addMyStyle(l, { ...VIEW, look: "glass" }, "x")).toBeNull();
    expect(MY.addMyStyle(l, VIEW, "Очень длинное название для своего стиля", "a3")[2].name).toBe("Очень длинное название д");
    let six = []; for (let i = 0; i < 6; i++) six = MY.addMyStyle(six, VIEW, "", "s" + i);
    expect(six.map((s) => s.name)).toEqual(["Мой стиль 1", "Мой стиль 2", "Мой стиль 3", "Мой стиль 4", "Мой стиль 5", "Мой стиль 6"]);
    expect(MY.addMyStyle(six, VIEW, "седьмой")).toBeNull();
    expect(MY.MY_MAX).toBe(6);
  });
  it("свой цвет — оттенком и насыщенностью; в памяти коротко; пустой список — ключа нет", () => {
    clear(store);
    const l = MY.addMyStyle([], { ...VIEW, palette: P.makeCustom(205.6, 0.734) }, "Бирюза", "c1");
    expect(l[0].palette).toEqual({ id: "custom", name: "Свой", hue: 206, chroma: 0.73 });
    MY.writeMyStyles(l);
    // v246: и светлый фон с картинкой
    expect(JSON.parse(store.sa_my_styles)).toEqual([{ id: "c1", name: "Бирюза", theme: "dark", text: "normal", palette: { hue: 206, chroma: 0.73 }, look: "frost", bg: "black", corners: "soft", density: "airy", lbg: "cream", wall: "none", font: "serif", contrast: "normal",
      details: "auto" }]);   // v248: и шрифт с контрастом; v265: и детали
    expect(MY.myStyles()[0].palette).toEqual(P.makeCustom(206, 0.73));
    MY.writeMyStyles([]);
    expect("sa_my_styles" in store).toBe(false);
    expect(MY.cleanStyle({ ...VIEW, id: "x", name: "y", palette: "custom" })).toBeNull();   // «custom» строкой — оттенок неизвестен
    expect(MY.myStyles(() => "[{\"id\":\"ok\",\"name\":\"А\",\"theme\":\"dark\",\"text\":\"big\",\"palette\":\"rose\",\"look\":\"now\"},{\"id\":\"ok\"},5,null]"))
      .toEqual([{ id: "ok", name: "А", theme: "dark", text: "big", palette: "rose", look: "now", bg: "warm", corners: "soft", density: "airy", lbg: "cream", wall: "none", font: "serif", contrast: "normal", details: "auto" }]);   // v246; v248; v265
    expect(MY.myStyles(() => "{bad")).toEqual([]);
  });
  it("переименовать (пустое — как было), удалить и вернуть на место", () => {
    const l = [MY.cleanStyle({ ...VIEW, id: "a", name: "А" }), MY.cleanStyle({ ...VIEW, id: "b", name: "Б" }), MY.cleanStyle({ ...VIEW, id: "c", name: "В" })];
    expect(MY.renameMyStyle(l, "b", "  Бар ").map((s) => s.name)).toEqual(["А", "Бар", "В"]);
    expect(MY.renameMyStyle(l, "b", "   ")).toBe(l);
    const gone = MY.removeMyStyle(l, "b");
    expect(gone.map((s) => s.id)).toEqual(["a", "c"]);
    expect(MY.restoreMyStyle(gone, l[1], 1).map((s) => s.id)).toEqual(["a", "b", "c"]);
    expect(MY.restoreMyStyle(l, l[1], 1)).toBe(l);   // уже есть — не дублируем
  });
  it("какой в силе и следующий по кругу; ничего не в силе — первый", () => {
    const a = MY.cleanStyle({ ...VIEW, id: "a", name: "Полночь" });
    const b = MY.cleanStyle({ ...VIEW, id: "b", name: "День", theme: "light", look: "paper", corners: "strict" });
    const c = MY.cleanStyle({ ...VIEW, id: "c", name: "Свой", palette: P.makeCustom(120, 0.5) });
    const l = [a, b, c];
    expect(MY.myStyleOf(l, VIEW).id).toBe("a");
    expect(MY.nextMyStyle(l, VIEW).id).toBe("b");
    expect(MY.nextMyStyle(l, { ...VIEW, theme: "light", look: "paper", corners: "strict" }).id).toBe("c");
    expect(MY.nextMyStyle(l, { ...VIEW, palette: P.makeCustom(120, 0.5) }).id).toBe("a");
    expect(MY.myStyleOf(l, { ...VIEW, density: "dense" })).toBeNull();   // плотность — тоже поле
    expect(MY.nextMyStyle(l, { ...VIEW, density: "dense" }).id).toBe("a");
    expect(MY.nextMyStyle([], VIEW)).toBeNull();
  });
});

describe("v244 · применить вид (lib/look-apply.js)", () => {
  beforeEach(() => { clear(store); clear(sess); });
  it("без цвета — сразу: тема через setTheme, остальное — модулями; ничего не поменялось — «same»", () => {
    const themes = []; let also = 0;
    const cur = { theme: "dark", text: "normal", palette: P.paletteNow().id, look: "lens", bg: "warm", corners: "soft", density: "airy" };
    expect(LA.applyLook(cur, { ...cur }, { setTheme: (t) => themes.push(t), also: () => also++ })).toBe("same");
    expect(also).toBe(1);
    const to = { theme: "light", text: "huge", palette: cur.palette, look: "paper", bg: "black", corners: "strict", density: "dense" };
    expect(LA.applyLook(cur, to, { setTheme: (t) => themes.push(t), also: () => also++ })).toBe("done");
    expect(themes).toEqual(["light"]);
    expect([store.sa_text, store.sa_home_look, store.sa_bg, store.sa_corners, store.sa_density, also]).toEqual(["huge", "paper", "black", "strict", "dense", 2]);
    HL.setCorners("soft"); HL.setDensity("airy");
  });
  it("с цветом — перезапуск: цвет и тема в памяти до него, экран и надпись после, сверка помечена", () => {
    store.sa_look_sync = JSON.stringify({ who: "e1", at: 5, snap: {}, dirty: false, changed: 0 });
    const cur = { theme: "dark", text: "normal", palette: "gold", look: "lens", bg: "warm", corners: "soft", density: "airy" };
    const r = LA.applyLook(cur, { ...cur, theme: "auto", palette: "sapphire" }, { setTheme: () => {}, reopen: "appearance", toast: "Стиль «Море»" });
    expect(r).toBe("restart");
    expect([store.sa_palette, store.sa_theme_auto, sess.sa_reopen, sess.sa_look_toast]).toEqual(["sapphire", "1", "appearance", "Стиль «Море»"]);
    expect(JSON.parse(store.sa_look_sync)).toMatchObject({ who: "e1", dirty: true });
    expect(LA.takeLookToast()).toBe("Стиль «Море»");
    expect(LA.takeLookToast()).toBeNull();
    LA.applyLook(cur, { ...cur, theme: "light", palette: P.makeCustom(10, 0.9) }, {});
    expect([store.sa_palette, store.sa_theme_auto, store.sa_a11y, JSON.parse(store.sa_palette_custom).hue]).toEqual(["custom", "0", "1", 10]);
  });
});

describe("v244 · вид в профиле: снимок и план (lib/look-sync.js)", () => {
  const mem = (o) => ({ getItem: (k) => (k in o ? o[k] : null), setItem: (k, v) => { o[k] = String(v); }, removeItem: (k) => { delete o[k]; } });
  it("снимок — без «как было»; в «Авто» без темы; свой цвет — только когда выбран; лишние ключи мимо", () => {
    const o = { sa_a11y: "0", sa_text: "normal", sa_bg: "black", sa_home_look: "frost", sa_palette: "rose", sa_palette_custom: "{\"hue\":1}", sa_corners: "strict",
      sa_calm: "1", sa_home_blocks: "{\"order\":[\"now\"]}", sa_my_styles: "[]", sa_streak: "9", sa_profile: "x" };
    expect(LS.lookSnap(mem(o))).toEqual({ sa_bg: "black", sa_home_look: "frost", sa_palette: "rose", sa_corners: "strict", sa_calm: "1", sa_home_blocks: "{\"order\":[\"now\"]}", sa_my_styles: "[]" });
    expect(LS.lookSnap(mem({ sa_theme_auto: "1", sa_a11y: "1" }))).toEqual({ sa_theme_auto: "1" });
    expect(LS.lookSnap(mem({ sa_a11y: "1", sa_palette: "custom", sa_palette_custom: "{\"hue\":1}" }))).toEqual({ sa_a11y: "1", sa_palette: "custom", sa_palette_custom: "{\"hue\":1}" });
    expect(LS.lookSnap(mem({}))).toEqual({});
    expect(LS.cleanSnap({ sa_text: "huge", sa_bg: "warm", sa_x: "1", sa_calm: 1, sa_theme_auto: "1", sa_a11y: "1", sa_palette_custom: "{}" })).toEqual({ sa_text: "huge", sa_theme_auto: "1" });
    expect(LS.cleanSnap([1])).toEqual({});
    expect(LS.sameSnap({ a: "1", b: "2" }, { b: "2", a: "1" })).toBe(true);
    expect(LS.sameSnap({ a: "1" }, { a: "1", b: "2" })).toBe(false);
  });
  it("план сверки: новый телефон, другой человек, свой — без изменений, с изменениями, оба поменяли", () => {
    const loc = { sa_bg: "black" }, srv = (data, at) => ({ ok: true, data, at });
    // ещё не сверялся: на сервере есть — берём; пусто — отправляем своё (если не «как было»)
    expect(LS.syncPlan(null, "e1", loc, srv({ sa_bg: "graphite" }, 10))).toBe("pull");
    expect(LS.syncPlan(null, "e1", loc, srv({ sa_bg: "black" }, 10))).toBe("keep");
    expect(LS.syncPlan(null, "e1", loc, srv(null))).toBe("push");
    expect(LS.syncPlan(null, "e1", {}, srv(null))).toBe("keep");
    // вошёл другой человек: его вид — с сервера; у него пусто — вид прежнего ему не отправляем
    const other = { who: "e2", at: 50, snap: loc, dirty: false };
    expect(LS.syncPlan(other, "e1", loc, srv({ sa_text: "big" }, 10))).toBe("pull");
    expect(LS.syncPlan(other, "e1", loc, srv(null))).toBe("keep");
    // свой: ничего не менял — серверное (поменяли на другом телефоне); совпадает — keep
    const mine = { who: "e1", at: 50, snap: loc, dirty: false, changed: 0 };
    expect(LS.syncPlan(mine, "e1", loc, srv({ sa_bg: "graphite" }, 80))).toBe("pull");
    expect(LS.syncPlan(mine, "e1", loc, srv({ sa_bg: "black" }, 50))).toBe("keep");
    expect(LS.syncPlan(mine, "e1", {}, srv(null))).toBe("push");   // на сервере пропало — отправить снова
    expect(LS.syncPlan({ ...mine, snap: {} }, "e1", {}, srv(null))).toBe("none");
    // поменял здесь: сервер не менялся после сверки — отправляем; оба поменяли — более позднее
    const ch = { sa_bg: "warm" === "x" ? "" : "graphite" };
    expect(LS.syncPlan(mine, "e1", ch, srv({ sa_bg: "black" }, 50))).toBe("push");
    expect(LS.syncPlan({ ...mine, dirty: true, changed: 100 }, "e1", ch, srv({ sa_text: "big" }, 90))).toBe("push");
    expect(LS.syncPlan({ ...mine, dirty: true, changed: 100 }, "e1", ch, srv({ sa_text: "big" }, 120))).toBe("pull");
  });
});

describe("v244 · вид в профиле: сверка на телефоне (startLookSync)", () => {
  const fakeWin = () => {
    const on = {}, timers = new Map(); let id = 0;
    return {
      addEventListener: (e, f) => { (on[e] = on[e] || []).push(f); }, removeEventListener: (e, f) => { on[e] = (on[e] || []).filter((x) => x !== f); },
      fire: (e) => (on[e] || []).slice().forEach((f) => f()), n: (e) => (on[e] || []).length,
      setTimeout: (f, ms) => { timers.set(++id, { f, ms }); return id; }, clearTimeout: (i) => timers.delete(i),
      setInterval: () => 0, clearInterval: () => {},
      flush: () => { for (const [i, t] of [...timers]) { timers.delete(i); t.f(); } },
      document: { visibilityState: "visible", addEventListener: (e, f) => { (on["doc:" + e] = on["doc:" + e] || []).push(f); }, removeEventListener: (e, f) => { on["doc:" + e] = (on["doc:" + e] || []).filter((x) => x !== f); } },
    };
  };
  const server = (init = null) => {
    const S = { row: init, calls: [] };
    S.rpc = async (fn, b) => {
      if (fn === "look_default_get") return { ok: true, data: null };   // v259: стиль для всех — не закреплён (в счёт не идёт)
      S.calls.push([fn, b]);
      if (fn === "look_get") return S.row ? { ok: true, data: S.row.data, at: S.row.at } : { ok: true, data: null };
      if (S.row && S.row.at > b.p_at) return { ok: true, kept: true, data: S.row.data, at: S.row.at };
      S.row = { data: b.p_data, at: b.p_at }; return { ok: true, kept: false, at: b.p_at };
    };
    return S;
  };
  beforeEach(() => { clear(store); clear(sess); });

  it("телефон обновился, на сервере пусто — отправляет своё; потом изменение уходит через пару секунд", async () => {
    store.sa_bg = "black"; store.sa_home_look = "frost";
    const S = server(), w = fakeWin(); let t = 1000;
    const stop = LS.startLookSync({ who: "e1", rpc: S.rpc, token: () => "tok", win: w, ss: sessionStorage, now: () => t, reload: () => { throw new Error("no reload"); } });
    await tick(); await tick();
    expect(S.calls.map((c) => c[0])).toEqual(["look_get", "look_set"]);
    expect(S.calls[1][1]).toEqual({ p_token: "tok", p_data: { sa_bg: "black", sa_home_look: "frost" }, p_at: 1000 });
    expect(JSON.parse(store.sa_look_sync)).toMatchObject({ who: "e1", at: 1000, dirty: false });
    // поменяли размер текста — событие, отметка, отправка по таймеру
    t = 5000; store.sa_text = "big"; w.fire("sa:text"); w.flush();
    expect(JSON.parse(store.sa_look_sync)).toMatchObject({ dirty: true, changed: 5000 });
    w.flush(); await tick(); await tick();
    expect(S.calls.length).toBe(3);
    expect(S.calls[2][1]).toMatchObject({ p_data: { sa_bg: "black", sa_home_look: "frost", sa_text: "big" }, p_at: 5000 });
    expect(JSON.parse(store.sa_look_sync)).toMatchObject({ dirty: false, at: 5000 });
    stop();
    expect(w.n("sa:text")).toBe(0);
  });
  it("новый телефон: вид с сервера — сразу (тема через App), цвет — перезапуском один раз, надпись после", async () => {
    store.sa_text = "normal";
    const S = server({ data: { sa_bg: "graphite", sa_text: "big", sa_a11y: "1", sa_palette: "emerald", sa_my_styles: "[]", sa_corners: "strict" }, at: 700 });
    const w = fakeWin(), themes = []; let reloads = 0;
    LS.startLookSync({ who: "e1", rpc: S.rpc, token: () => "tok", win: w, ss: sessionStorage, now: () => 2000, onTheme: (x) => themes.push(x), reload: () => reloads++ });
    await tick(); await tick();
    expect(S.calls.map((c) => c[0])).toEqual(["look_get"]);
    expect([store.sa_bg, store.sa_text, store.sa_a11y, store.sa_palette, store.sa_corners, store.sa_my_styles]).toEqual(["graphite", "big", "1", "emerald", "strict", "[]"]);
    expect(themes).toEqual([{ auto: false, light: true }]);
    expect(reloads).toBe(1);
    expect([sess.sa_look_reload, sess.sa_look_toast]).toEqual(["1", "Вид из профиля"]);
    expect(JSON.parse(store.sa_look_sync)).toMatchObject({ who: "e1", at: 700, dirty: false });
    // второй раз в этот сеанс (перезапуск не помог) — не перезапускаем
    clear(store); store.sa_look_sync = "x";
    LS.startLookSync({ who: "e1", rpc: S.rpc, token: () => "tok", win: fakeWin(), ss: sessionStorage, now: () => 2100, reload: () => reloads++ });
    await tick(); await tick();
    expect(reloads).toBe(1);
    HL.setCorners("soft");
  });
  it("на сервере нет этапа 83 — молча, больше не спрашивает; «auth» — тоже стоп", async () => {
    const calls = [];
    const w = fakeWin();
    LS.startLookSync({ who: "e1", rpc: async (fn) => { calls.push(fn); return { code: "PGRST202", message: "Could not find the function" }; }, token: () => "t", win: w, ss: sessionStorage });
    await tick();
    store.sa_bg = "black"; w.fire("sa:bg"); w.flush(); w.flush(); await tick();
    expect(calls).toEqual(["look_default_get", "look_get"]);   // v259: сначала стиль для всех
    const c2 = [];
    LS.startLookSync({ who: "e1", rpc: async (fn) => { c2.push(fn); return { ok: false, error: "auth" }; }, token: () => "t", win: fakeWin(), ss: sessionStorage });
    await tick();
    expect(c2).toEqual(["look_default_get", "look_get"]);
  });
  it("на сервере новее, чем отправленное (поменяли на другом телефоне позже) — сервер отвечает своим, телефон берёт его", async () => {
    store.sa_look_sync = JSON.stringify({ who: "e1", at: 100, snap: {}, dirty: true, changed: 150 });
    store.sa_bg = "black";
    const S = server({ data: { sa_home_look: "neon" }, at: 100 });
    let n = 0; const rpc = async (fn, b) => { n++; if (fn === "look_set") { S.row = { data: { sa_home_look: "paper" }, at: 200 }; } return S.rpc(fn, b); };
    LS.startLookSync({ who: "e1", rpc, token: () => "tok", win: fakeWin(), ss: sessionStorage, now: () => 300 });
    await tick(); await tick(); await tick();
    expect(n).toBe(3);   // v259: и стиль для всех
    expect([store.sa_home_look, store.sa_bg]).toEqual(["paper", "warm"]);   // фона в снимке нет — «как было»
    expect(JSON.parse(store.sa_look_sync)).toMatchObject({ at: 200, dirty: false, snap: { sa_home_look: "paper" } });
    HL.setHomeLook("lens");
  });
});

describe("v244 · «Внешний вид»: мои стили", () => {
  beforeEach(() => { clear(store); });
  it("пусто (v250): в ленте первой — плитка «+ Мой стиль», потом готовые; подсказка про кисть — при сохранении", async () => {
    const { AppearanceScreen } = await import("../ui/appearance.jsx");
    const html = R(h(AppearanceScreen, { T, a11y: false, look: "lens", onBack: () => {} }));
    expect(html.indexOf('data-style-strip=""')).toBeGreaterThan(html.indexOf('data-appear="preview"'));
    expect(html.indexOf('data-my-save=""')).toBeGreaterThan(html.indexOf('data-style-strip=""'));
    expect(html.indexOf('data-my-save=""')).toBeLessThan(html.indexOf('data-style="brand"'));
    expect(html).toContain('aria-label="Сохранить как мой стиль"');
    expect(html).toContain("Мой стиль");
    expect(html).not.toContain("data-my-edit");
    for (const st of A.STYLES) expect(html, st.id).toContain('data-style="' + st.id + '"');
    expect(html).toContain('data-style="midnight"');
    expect((html.match(/data-fit-mini=""/g) || []).length).toBe(A.STYLES.length);   // v250: у каждой — живая мини-главная
    expect(rd("ui/appearance.jsx")).toContain("Свои стили потом переключаются долгим нажатием на кисть наверху.");
  });
  it("со своими: плитки, в силе — отмечен, «Изменить»; вид уже сохранён — вместо кнопки пометка", async () => {
    store.sa_home_look = "frost"; store.sa_bg = "black";
    MY.writeMyStyles([MY.cleanStyle({ ...VIEW, id: "m1", name: "Полночь моя" }), MY.cleanStyle({ ...VIEW, id: "m2", name: "Утро", theme: "light", look: "paper", corners: "strict" })]);
    const { AppearanceScreen } = await import("../ui/appearance.jsx");
    const html = R(h(AppearanceScreen, { T, a11y: false, look: "frost", bg: "black", onBack: () => {} }));
    expect(html).toContain('data-my-style="m1" data-on="1" role="radio" aria-checked="true" aria-label="Полночь моя, сейчас"');
    expect(html).toContain('data-my-style="m2" role="radio" aria-checked="false" aria-label="Утро"');
    expect(html).toContain('data-my-edit=""');
    expect(html).toContain("Мои стили");   // v250: «Изменить» — шторка «Мои стили»
    expect(html).toContain("Сейчас твой стиль «Полночь моя».");
    expect(html).toContain('data-my-save=""');   // v250: «+» в ленте — сохранить ещё один
    const mine = R(h(AppearanceScreen, { T, a11y: false, look: "frost", bg: "black", onBack: () => {}, initialSheet: "mine" }));
    expect(mine).toContain("переключает свои стили по кругу");
    expect(mine).toContain('data-my-rename="m2"');
    // значок помнит строгие углы
    expect(mine).toMatch(/data-thumb-look="paper" style="display:block;position:relative;height:38px;border-radius:4px/);
    HL.setHomeLook("lens");
  });
  it("код экрана: сохранить, правка (имя, удалить, «Вернуть»), примерка своего стиля; «Применить» — lib/look-apply.js", () => {
    const src = rd("ui/appearance.jsx");
    expect(src).toContain("const saveMine = () => { const l = addMyStyle(myList, view, naming); if (l) { vibrate(\"success\"); writeMy(l); if (!pending) commitBase(\"my:\" + l[l.length - 1].id); } setNaming(null); };");   // v248: и он — основа
    expect(src).toContain("const pickMy = (st) => { vibrate(\"light\"); setDraft(fromStyle(st, \"my:\" + st.id)); };");   // v246; v248: все поля своего стиля (fromStyle), основа — он
    expect(src).toContain('data-my-rename={st.id} defaultValue={st.name} maxLength={NAME_MAX}');
    expect(src).toContain("goneT.current = setTimeout(() => setGone(null), 6000);");
    expect(src).toContain("writeMy(restoreMyStyle(myList, gone.st, gone.at));");
    // v250: свойства примерки — одним набором (большая, мини в шторке, полоска)
    expect(src).toContain('const fitProps = { light: vLight, level: Math.max(0, TEXT_LEVELS.indexOf(view.text)), look: view.look, pal: vPal, pending, bg: view.bg, blocks, shape: { c: view.corners, d: view.density },');
    expect(src).toContain("lbg: view.lbg, wall: view.wall, photo: wallPhoto, font: view.font, hc: view.contrast, hcNow: tc.c, tools: toolsCtx ? tools : null, seasonal: !!tctx.seasonal };");   // v249: и капсула   // v246: и светлый фон с картинкой; v248: шрифт, контраст
    expect(src).toContain("<Fitting {...fitProps} />");
    expect(src).toContain("fontFamily: \"Georgia, serif\", fontSize: 16 };");   // iPhone не приближает при вводе
    expect(src).toContain('pending ? "Сохранить примерку как мой стиль" : "Сохранить как мой стиль"');
  });
});

describe("v244 · App: кисть, сверка, надпись", () => {
  const app = rd("App.jsx");
  it("долгое нажатие на кисть — свои стили по кругу; после него обычное нажатие не срабатывает", () => {
    expect(app).toContain("clearTimeout(h.t); h.t = setTimeout(() => { h.fired = true; brushBlockClick(); cycleMyStyle(); }, 480);");
    // щелчок после долгого нажатия не попадает в то, что встало под палец (поиск на месте кисти)
    expect(app).toContain('document.addEventListener("click", block, true);');
    expect(app).toContain("onPointerDown={brushDown} onPointerMove={brushMove} onPointerUp={brushUp} onPointerCancel={brushUp} onPointerLeave={brushUp} onContextMenu={(e) => e.preventDefault()}");
    expect(app).toContain('WebkitTouchCallout: "none", WebkitUserSelect: "none", userSelect: "none", touchAction: "manipulation",');
    expect(app).toContain("const st = nextMyStyle(list, cur, styleBase());");   // v248: после основы
    expect(app).toContain('if (!list.length) { vibrate("light"); setLookToast("Своих стилей пока нет"); navigate("appearance"); return; }');
    expect(app).toContain('const setThemeOf = (t) => (t === "auto" ? setAutoTheme(true) : setA11y(t === "light"));');   // v249: одно место с расписанием
    expect(app).toContain('if (applyLook(cur, st, { setTheme: setThemeOf, toast: word }) !== "restart") setLookToast(word);');
  });
  it("сверка — когда известен человек; тема говорит сверке сама; надпись — на пару секунд", () => {
    expect(app).toContain("return startLookSync({ who: profile.id, onTheme: (t) => { if (t.auto) setAutoTheme(true); else setA11y(t.light); } });");
    expect(app).toContain("}, [storageLoaded, profile && profile.id]);");
    expect(app).toContain("useEffect(() => { try { window.dispatchEvent(new Event(TOUCH_EVENT)); } catch (e) {} }, [a11y, themeAuto]);");
    expect(app).toContain("const [lookToast, setLookToast] = useState(() => takeLookToast());");
    expect(app).toContain('role="status" aria-live="polite" data-look-toast=""');
  });
});

describe("v244 · Android: тёмный режим браузера не перекрашивает приложение", () => {
  it("APK открывает в Chrome, если он есть (Samsung Internet перекрашивает); значок и ссылки — под прежним именем", () => {
    const java = rd("android/app/src/main/java/app/serviceacademy/twa/SaLauncherActivity.java");
    expect(java).toContain("public class SaLauncherActivity extends LauncherActivity {");
    expect(java).toContain('"com.android.chrome", "com.chrome.beta", "com.chrome.dev", "com.chrome.canary"');
    expect(java).toContain("String chrome = CustomTabsClient.getPackageName(this, CHROME, true);");
    expect(java).toContain("if (chrome == null) return super.createTwaLauncher();");
    const man = rd("android/app/src/main/AndroidManifest.xml");
    expect(man).toContain('android:name=".SaLauncherActivity"');
    expect(man).toContain('<activity-alias\n            android:name="com.google.androidbrowserhelper.trusted.LauncherActivity"\n            android:targetActivity=".SaLauncherActivity"');
    // настройки — и у самого экрана, и у alias (запущенный через alias экран читает их у alias)
    expect((man.match(/android.support.customtabs.trusted.DEFAULT_URL/g) || []).length).toBe(2);
    expect((man.match(/android.intent.category.LAUNCHER/g) || []).length).toBe(1);
    expect(man).not.toContain('<activity\n            android:name="com.google.androidbrowserhelper.trusted.LauncherActivity"');
    expect(rd("docs/android-apk.md")).toContain("Samsung Internet");
  });
  it("сайт: color-scheme с «only» в обеих темах и у страницы гостя; строка color-scheme в index.html", () => {
    const css = rd("ui/css.js");
    expect(css).toContain("html { color-scheme: only dark; }");
    expect(css).toContain("html.sa-light { color-scheme: only light; }");
    expect(rd("index.html")).toContain('<meta name="color-scheme" content="dark light" />');
    expect(rd("ui/guest-thanks.jsx")).toContain('document.documentElement.style.colorScheme = "only light";');
  });
});

describe("v244 · сервер (этап 83) и демо", () => {
  it("SQL: таблица без доступа, только свои по токену; более позднее побеждает; время телефона проверяется", () => {
    const sql = rd("supabase/supabase-stage83-looks.sql");
    expect(sql).toContain("create table if not exists sa_looks (");
    expect(sql).toContain("revoke all on sa_looks from public, anon, authenticated;");
    expect(sql).toContain("if found and r.at > v_at then");
    expect(sql).toContain("if v_at is null or v_at > now() + interval '5 minutes' or v_at < now() - interval '365 days' then v_at := now(); end if;");
    expect(sql).toContain("length(p_data::text) > 16384");
    expect(sql).toContain("grant execute on function look_set(text, jsonb, bigint) to anon, authenticated;");
  });
  it("демо: как этап 83 — только с флажком; без него функций будто нет", () => {
    const people = [{ id: "e-anna", name: "Анна", surname: "С", restaurant: "Р", position: "waiter" }];
    const mk = (looks) => makeServer({ today: "2026-12-04", rest: "Р", people, tok: { t1: "e-anna" }, sstaff: [], cfg: { shifts: [], staff: [] }, plan: {}, menu: [], looks, clock: () => 1e12 });
    expect(mk(false).rpc("look_get", { p_token: "t1" })).toMatchObject({ code: "PGRST202" });
    const s = mk(true);
    expect(s.rpc("look_get", { p_token: "zz" })).toEqual({ ok: false, error: "auth" });
    expect(s.rpc("look_get", { p_token: "t1" })).toEqual({ ok: true, data: null });
    expect(s.rpc("look_set", { p_token: "t1", p_data: { sa_bg: "black" }, p_at: 1e12 - 5000 })).toEqual({ ok: true, kept: false, at: 1e12 - 5000 });
    expect(s.rpc("look_set", { p_token: "t1", p_data: { sa_bg: "warm" }, p_at: 1e12 - 9000 })).toEqual({ ok: true, kept: true, data: { sa_bg: "black" }, at: 1e12 - 5000 });
    expect(s.rpc("look_set", { p_token: "t1", p_data: { sa_bg: "graphite" }, p_at: 9e15 })).toEqual({ ok: true, kept: false, at: 1e12 });   // из будущего — серверное время
    expect(s.rpc("look_get", { p_token: "t1" })).toEqual({ ok: true, data: { sa_bg: "graphite" }, at: 1e12 });
    expect(s.rpc("look_set", { p_token: "t1", p_data: [1] })).toEqual({ ok: false, error: "bad_request" });
    const boot = rd("tools/claude/demo-app/boot.js");
    expect(boot).toContain('looks: lsGet("__demo_looks") === "1",');
    expect(boot).toContain('keep.add("sa_my_styles"); keep.add("__demo_looks");');
  });
});
