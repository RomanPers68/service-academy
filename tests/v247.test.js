// v247 (Доп. 573): кухня в приложении — шеф и су-шеф. Владелец: «дать доступ к приложению Шефу/Су-Шефу, что бы они
// заходили проверяли меню и по нему проверяли сотрудников»; из предложенного — «Берем все, и у Шефа/Су-шефа одинаковые
// права». Должности, права меню и стоп-листа, главная «Кухня», проверка по меню и печать шефа, «Спросить по блюду»,
// дегустация (главная зала, брифинг), где зал путается; этап базы 84 и демо.
import { describe, it, expect, beforeEach } from "vitest";
import React from "react";
import { renderToString } from "react-dom/server";
import { readFileSync, readdirSync } from "node:fs";

const store = {};
globalThis.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; },
  get length() { return Object.keys(store).length; }, key: (i) => Object.keys(store)[i] ?? null };
if (typeof globalThis.window === "undefined") globalThis.window = globalThis;
if (typeof globalThis.navigator === "undefined") globalThis.navigator = { userAgent: "node", onLine: true };
// сеть: что спросили у сервера (rpc) и что он ответит
const NET = { calls: [], reply: {} };
const send = (data, status = 200) => ({ ok: status >= 200 && status < 300, status, headers: { get: () => null }, json: async () => data, text: async () => JSON.stringify(data) });
globalThis.fetch = async (url, init = {}) => {
  const m = /\/rest\/v1\/rpc\/([a-z0-9_]+)/.exec(String(url));
  if (!m) return send(null, 404);
  const body = init.body ? JSON.parse(init.body) : {};
  NET.calls.push({ fn: m[1], body });
  const r = NET.reply[m[1]];
  if (r instanceof Error) throw r;
  return r === undefined ? send({ code: "PGRST202", message: "Could not find the function" }, 404) : send(typeof r === "function" ? r(body) : r);
};

const K = await import("../lib/kitchen.js");
const KA = await import("../lib/kitchen-api.js");
const MR = await import("../lib/menu-repeat.js");
const BR = await import("../lib/briefing.js");
const { buildMenuQuiz } = await import("../lib/menu-quiz.js");
const { POSITION_LABEL, POSITIONS, positionLabel } = await import("../data/positions.js");
const { BASES, BASE_HINT, orgFallback, pickPositions, positionOp, orgSeed } = await import("../lib/org-model.js");
const { posWord } = await import("../lib/newbie.js");
const { POSN } = await import("../ui/chat-kit.jsx");
const { STAGES } = await import("../lib/server-check.js");
const CS = await import("../lib/chat-smart.js");
const { DEMO_MENUS } = await import("../tools/claude/demo-app/menu-seed.js");
const { makeServer, isKitchen, menuLead } = await import("../tools/claude/demo-app/fake-server.js");
const rd = (f) => readFileSync(f, "utf8");
const h = React.createElement;
const R = (el) => renderToString(el).replace(/<!-- -->/g, "");
const clear = (o) => { for (const k of Object.keys(o)) delete o[k]; };
const T = { screen: {}, lessHead: {}, backBtn2: {}, lessHeadTitle: {}, modCard: {}, modTitle: { color: "#EFE4C8" }, modSub: { color: "#9C8760" }, modArrow: {}, para: {} };
const Head = (t) => h("h1", { "data-head": t }, t);
const REST = "Два моря, Океан";
const MENU = DEMO_MENUS[REST];
const DAY = 864e5, NOW = Date.now();
const noon = (y, m, d) => new Date(y, m - 1, d, 12, 0).getTime();   // полдень по часам телефона: дата одна во всех поясах

beforeEach(() => { clear(store); NET.calls.length = 0; clear(NET.reply); store.sa_session_token = "tok"; });

describe("v247 · версия и журнал", () => {
  it("сборка — последняя версия с тестом; Дополнение 573 со словами владельца, строки до 120", () => {
    const n = Number(/· сборка v(\d+)/.exec(rd("ui/menu-trainer.jsx"))[1]);
    const max = Math.max(...readdirSync("tests").map((f) => { const m = /^v(\d+)\.test\.js$/.exec(f); return m ? Number(m[1]) : 0; }));
    expect(n).toBe(max);
    expect(n).toBeGreaterThanOrEqual(247);
    const c = rd("CHANGES.md"), part = c.slice(c.indexOf("# Дополнение 573"));
    expect(part).toMatch(/^# Дополнение 573 — .*\(v247\)/);
    for (const w of ["дать доступ к приложению Шефу/Су-Шефу", "Берем все, и у Шефа/Су-шефа одинаковые права", "Да, норм как ты предлагаешь",
      "Печать шефа", "Спросить по блюду", "Дегустация", "Где зал путается", "этап 84", "supabase-stage84-kitchen.sql", "lib/kitchen.js",
      "ui/menu-check.jsx", "ui/kitchen-home.jsx", "ui/taste-card.jsx", "ui/seal-card.jsx", "VOLATILE", "__demo_no84"])
      expect(part, w).toContain(w);
    const end = part.indexOf("\n# Дополнение", 10), own = end > 0 ? part.slice(0, end) : part;
    for (const line of own.split("\n")) expect(line.length, line).toBeLessThanOrEqual(120);
  });
});

describe("v247 · кто кухня и что ей можно (lib/kitchen.js, data/, lib/org-model.js)", () => {
  it("шеф и су-шеф — кухня; меню правят руководитель и кухня; проверяют только зал", () => {
    expect(K.KITCHEN).toEqual(["chef", "sous_chef"]);
    expect(K.isKitchen({ position: "chef" })).toBe(true);
    expect(K.isKitchen({ position: "SOUS_CHEF" })).toBe(true);
    expect(K.isKitchen({ position: "manager" })).toBe(false);
    expect(K.isKitchen(null)).toBe(false);
    expect(K.canEditMenu({ position: "chef" })).toBe(true);
    expect(K.canEditMenu({ position: "sous_chef" })).toBe(true);
    expect(K.canEditMenu({ position: "manager" })).toBe(true);
    expect(K.canEditMenu({ position: "waiter", is_admin: true })).toBe(true);
    expect(K.canEditMenu({ position: "waiter" })).toBe(false);
    expect(K.canEditMenu({ position: "senior_bartender" })).toBe(false);
    expect(["waiter", "hostess", "bartender", "manager"].every(K.isHallPos)).toBe(true);
    expect(["chef", "sous_chef", "owner", "admin"].some(K.isHallPos)).toBe(false);
  });
  it("должности: «Шеф» и «Су-шеф» в словаре и в выборе; «работает как» — с подсказкой; в чате и у новичков — так же", () => {
    expect(POSITION_LABEL.chef).toBe("Шеф");
    expect(POSITION_LABEL.sous_chef).toBe("Су-шеф");
    expect(positionLabel("sous_chef")).toBe("Су-шеф");
    expect(POSITIONS.slice(-2)).toEqual(["chef", "sous_chef"]);
    expect(pickPositions(orgFallback()).map((p) => p.label).slice(-2)).toEqual(["Шеф", "Су-шеф"]);
    expect(BASES.slice(-2)).toEqual(["chef", "sous_chef"]);
    expect(BASE_HINT.chef).toBe("Кухня: меню и стоп-лист, проверяет зал по меню, печать шефа");
    expect(BASE_HINT.sous_chef).toBe("Как у шефа: меню и стоп-лист, проверяет зал по меню");
    const st = orgSeed(["Океан"]);
    expect(positionOp(st, { label: "Шеф-кондитер", base: "sous_chef" }, "pk1").ok).toBe(true);
    expect(POSN.chef).toBe("Шеф");
    expect(POSN.sous_chef).toBe("Су-шеф");
    expect(posWord("chef")).toBe("шеф");
    expect(posWord("sous_chef")).toBe("су-шеф");
  });
  it("фото и голос к блюду (функции Supabase) — и кухне", () => {
    for (const f of ["supabase/functions/photo-upload/index.ts", "supabase/functions/voice-upload/index.ts"])
      expect(rd(f), f).toContain('const allowed = !!emp.is_admin || ["manager", "senior", "chef", "sous_chef"].includes(String(emp.position || ""));');
  });
});

describe("v247 · вопросы шефа по блюду (dishQuestions)", () => {
  const D = { id: "t1", name: "Тартар из говядины", ingredients: ["Говядина (вырезка)", "Желток", "Каперсы (мелко)", "Лук шалот", "Горчица", "Тост"],
    allergens: ["Яйца", "Горчица", "Глютен"], out: "180 г", serve: "На холодной тарелке, тост отдельно", desc: "Рубленая вырезка с желтком. Гостю: сытно и свежо.",
    pairing: "Пино нуар, сухой сидр" };
  it("по важности: состав, аллергены, выход и подача; что должно прозвучать — рядом", () => {
    const q = K.dishQuestions(D);
    expect(q.map((x) => x.k)).toEqual(["comp", "allerg", "serve"]);
    expect(q[0]).toMatchObject({ q: "Из чего «Тартар из говядины»?", a: "Говядина, Желток, Каперсы, Лук шалот, Горчица, Тост" });
    expect(q[1]).toEqual({ k: "allerg", q: "Какие аллергены в «Тартар из говядины»?", a: "Яйца, Горчица, Глютен" });
    expect(q[2]).toEqual({ k: "serve", q: "Выход и подача «Тартар из говядины»?", a: "Выход 180 г · На холодной тарелке, тост отдельно" });
    expect(K.dishQuestions(D, 5).map((x) => x.k)).toEqual(["comp", "allerg", "serve", "tell", "pair"]);
    expect(K.dishQuestions(D, 5)[3].a).toBe("Рубленая вырезка с желтком. Гостю: сытно и свежо.");
  });
  it("выход — из поля или из заметки; о блюде ничего — один общий вопрос; без названия — ничего", () => {
    expect(K.dishOut({ note: "Выход 137 г. Подаём горячим" })).toBe("137 г");
    expect(K.dishOut({ portion: "250 мл" })).toBe("250 мл");
    expect(K.dishOut({})).toBe("");
    expect(K.dishQuestions({ id: 1, name: "Хлеб" })).toEqual([{ k: "tell", q: "Расскажи о «Хлеб»", a: "Что знает о блюде: из чего, как подаём, кому советовать" }]);
    expect(K.dishQuestions({ id: 1, name: "  " })).toEqual([]);
    expect(K.dishQuestions(null)).toEqual([]);
  });
  it("демо-меню: у каждого блюда три вопроса, выход из заметки", () => {
    for (const d of MENU) expect(K.dishQuestions(d).length, d.name).toBe(3);
    expect(K.dishOut(MENU.find((d) => d.id === "ok2602"))).toBe("137 г");
  });
  it("длинный рассказ — до предложения или слова", () => {
    const long = "Первое предложение про блюдо и его историю. " + "Второе очень длинное ".repeat(12);
    expect(K.cut(long, 60)).toBe("Первое предложение про блюдо и его историю.");
    expect(K.cut("слово ".repeat(40), 50).endsWith("…")).toBe(true);
    expect(K.cut("коротко")).toBe("коротко");
  });
});

describe("v247 · набор блюд, процент, печать (checkSet, checkScore, sealState)", () => {
  const menu = [
    { id: "n1", name: "Новинка 1", isNew: true, addedAt: NOW - 2 * DAY }, { id: "n2", name: "Новинка 2", isNew: true, addedAt: NOW - 5 * DAY },
    { id: "old", name: "Старая новинка", isNew: true, addedAt: NOW - 40 * DAY },
    ...Array.from({ length: 10 }, (_, i) => ({ id: "d" + i, name: "Блюдо " + i })),
    { id: "w1", name: "Вино", kind: "wine" }, { id: "ar", name: "Архив", archived: true }, { id: "st", name: "В стопе", stop: true },
  ];
  it("по меню: новинки месяца и слабые — первыми, всего восемь, без повторов, без напитков и архива", () => {
    const set = K.checkSet("check", menu, { weakIds: ["d7", "d8", "d9"], seed: 5, now: NOW });
    expect(set.length).toBe(K.CHECK_SIZE);
    expect(set.slice(0, 2).map((d) => d.id).sort()).toEqual(["n1", "n2"]);
    expect(set.slice(2, 4).map((d) => d.id)).toEqual(["d7", "d8"]);
    expect(new Set(set.map((d) => d.id)).size).toBe(8);
    expect(set.some((d) => ["w1", "ar"].includes(d.id))).toBe(false);
    expect(K.checkSet("check", menu, { seed: 5, now: NOW }).map((d) => d.id)).toEqual(K.checkSet("check", menu, { seed: 5, now: NOW }).map((d) => d.id));
  });
  it("одно блюдо — только еда; новинки — после печати и не подтверждённые", () => {
    expect(K.checkSet("pass", menu, { dishId: "d3" }).map((d) => d.id)).toEqual(["d3"]);
    expect(K.checkSet("pass", menu, { dishId: "w1" })).toEqual([]);
    expect(K.checkSet("pass", menu, { dishId: "нет" })).toEqual([]);
    const seal = { at: NOW - 3 * DAY, by: "Алексей Громов", pos: "chef", score: 88, ok: [] };
    expect(K.checkSet("novelty", menu, { seal, now: NOW }).map((d) => d.id)).toEqual(["n1"]);
    expect(K.checkSet("novelty", menu, { seal: { ...seal, ok: ["n1"] }, now: NOW })).toEqual([]);
    expect(K.checkSet("novelty", menu, { seal: null, now: NOW })).toEqual([]);
  });
  it("процент как на сервере: по 2 за вопрос; 75 — сдано; блюдо «не дотянул» — меньше 75% по нему", () => {
    expect(K.checkScore([{ marks: [2, 2, 1] }, { marks: [2, 1, 1] }])).toBe(75);
    expect(K.checkPassed(75)).toBe(true);
    expect(K.checkPassed(74)).toBe(false);
    expect(K.checkScore([])).toBe(0);
    expect(K.itemMissed({ marks: [2, 1, 1] })).toBe(true);
    expect(K.itemMissed({ marks: [2, 2, 1] })).toBe(false);
    expect(K.itemMissed({ marks: [] })).toBe(false);
    expect(K.MC_MARKS.map((m) => m.label)).toEqual(["Ответил", "Частично", "Не ответил"]);
  });
  it("печать: кто и когда; шеф или су-шеф; новинки подтвердить — словами", () => {
    expect(K.sealState(null, menu)).toEqual({ has: false, need: [] });
    expect(K.sealState({ at: 0 }, menu).has).toBe(false);
    const at = noon(2026, 12, 4);
    const st = K.sealState({ at, by: " Алексей  Громов ", pos: "chef", score: 88, ok: [] }, [], at + DAY);
    expect(st).toEqual({ has: true, at, by: "Алексей Громов", pos: "chef", score: 88, need: [] });
    expect(K.sealLine(st)).toBe("Принято шефом · Алексей Громов · 4 декабря");
    expect(K.sealLine({ ...st, pos: "sous_chef", by: "Ирина" })).toBe("Принято су-шефом · Ирина · 4 декабря");
    expect(K.sealLine({ has: false })).toBe("");
    expect([K.needLine(1), K.needLine(3), K.needLine(5), K.needLine(0)]).toEqual(["Подтвердить 1 новинку", "Подтвердить 3 новинки", "Подтвердить 5 новинок", ""]);
  });
});

describe("v247 · где зал путается (kitchenWeak)", () => {
  it("промахи на проверках весят вдвое, «не уверены» — сверху; стоп и чужие блюда — нет; строка словами", () => {
    const menu = [{ id: "a", name: "Тартар" }, { id: "b", name: "Салат" }, { id: "c", name: "Суп" }, { id: "s", name: "Краб", stop: true }, { id: "d", name: "Десерт" }];
    const w = K.kitchenWeak([{ id: "a", asked: 4, miss: 1 }, { id: "c", asked: 3, miss: 2 }, { id: "s", asked: 5, miss: 5 }, { id: "zz", asked: 2, miss: 2 }],
      { dishes: [{ id: "b", weak: 3 }, { id: "a", weak: 1 }] }, menu);
    expect(w.map((r) => r.id)).toEqual(["c", "a", "b"]);
    expect(w[0].line).toBe("на проверках не дотянули 2 из 3");
    expect(w[1].line).toBe("на проверках не дотянули 1 из 4 · не уверены 1");
    expect(w[2].line).toBe("не уверены 3");
    expect(K.kitchenWeak([], null, menu)).toEqual([]);
    expect(K.kitchenWeak(null, null, null)).toEqual([]);
  });
});

describe("v247 · дегустация (время, вопросы, копия на телефоне)", () => {
  it("время «16:00»; до него — soon, с него — after; новая — через час, по получасам, не позже 22:30", () => {
    expect(["16:00", "09:30", "23:59"].every(K.validTime)).toBe(true);
    expect(["9:30", "24:00", "16:60", "", null].some(K.validTime)).toBe(false);
    const at = (hh, mm) => new Date(2026, 11, 4, hh, mm);
    expect(K.tasteState({ at: "16:00" }, at(15, 59))).toBe("soon");
    expect(K.tasteState({ at: "16:00" }, at(16, 0))).toBe("after");
    expect(K.tasteState({ at: "плохо" }, at(16, 0))).toBe("soon");
    expect(K.nextTasteTime(at(11, 10))).toBe("12:30");
    expect(K.nextTasteTime(at(11, 0))).toBe("12:00");
    expect(K.nextTasteTime(at(22, 0))).toBe("22:30");
    expect(K.TASTE_MAX).toBe(3);
  });
  it("вопросы после дегустации — про это блюдо, до трёх: состав первым; блюда нет — вопросов нет", () => {
    const q = K.tasteQuiz("ok2602", MENU, 3);
    expect(q.length).toBe(3);
    expect(q.every((x) => x.dish === "ok2602")).toBe(true);
    expect(q[0].type).toBe("A");
    expect(q.every((x) => x.options.length === 4 && x.correct >= 0 && x.correct < 4)).toBe(true);
    for (const d of MENU) expect(K.tasteQuiz(d.id, MENU, 1).length, d.name).toBeGreaterThanOrEqual(2);
    expect(K.tasteQuiz("нет", MENU, 1)).toEqual([]);
    expect(K.tasteQuiz(null, MENU, 1)).toEqual([]);
    // обычная викторина меню не изменилась: блюдо — не чаще раза
    const all = buildMenuQuiz(MENU, { total: 10, rnd: () => 0.3 });
    expect(new Set(all.map((x) => x.dish)).size).toBe(all.length);
  });
  it("копия просьб на телефоне: дегустации сегодня (день сохранения), мусор отброшен", () => {
    const v = MR.saveFocus("_t", REST, { ok: true, focus: [], sent: null,
      tastes: [{ id: "ok2602", name: " Креветка   темпура ", at: "16:00", by: "Алексей Громов", done: false, n: 2 }, { id: "x", at: "4pm" }, { at: "12:00" }, { id: 7, at: "12:30", done: true }] });
    expect(v.tday).toBe(MR.isoOf(MR.localDay(Date.now())));
    const f = MR.readFocus("_t", REST);
    expect(f.tastes).toEqual([{ id: "ok2602", name: "Креветка темпура", at: "16:00", by: "Алексей Громов", done: false, n: 2 },
      { id: "7", name: "", at: "12:30", by: "", done: true, n: 0 }]);
    expect(f.tday).toBe(v.tday);
    expect(MR.readFocus("_t", "Порт")).toMatchObject({ tastes: [], tday: "" });
    expect(K.normTastes).toBe(MR.normTastes);
    // ответ без дегустаций (сервер без этапа 84) — сегодняшние остаются; пустой список с сервера — сняты
    expect(MR.saveFocus("_t", REST, { ok: true, focus: [], sent: null }).tastes.length).toBe(2);
    store.sa_menu_focus_t = JSON.stringify({ ...JSON.parse(store.sa_menu_focus_t), tday: "2000-01-01" });
    expect(MR.saveFocus("_t", REST, { ok: true, focus: [] }).tastes).toEqual([]);
    MR.saveFocus("_t", REST, { ok: true, focus: [], tastes: [{ id: "a", at: "16:00" }] });
    expect(MR.saveFocus("_t", REST, { ok: true, focus: [], tastes: [] }).tastes).toEqual([]);
  });
});

describe("v247 · вызовы этапа 84 (lib/kitchen-api.js)", () => {
  it("кого проверять: ok — как есть; нет функции — missing; ошибка — словами; нет сети — net", async () => {
    NET.reply.kitchen_people = { ok: true, can: true, people: [], misses: [], tastes: [] };
    expect(await KA.kitchenPeople()).toEqual({ ok: true, can: true, people: [], misses: [], tastes: [] });
    expect(NET.calls[0]).toEqual({ fn: "kitchen_people", body: { p_token: "tok" } });
    clear(NET.reply);
    expect(await KA.kitchenPeople()).toEqual({ ok: false, error: "missing" });
    NET.reply.kitchen_people = { ok: false, error: "forbidden" };
    expect(await KA.kitchenPeople()).toEqual({ ok: false, error: "forbidden" });
    NET.reply.kitchen_people = new Error("offline");
    expect(await KA.kitchenPeople()).toEqual({ ok: false, error: "net" });
    expect(KA.kitchenErr("missing")).toBe("Нужен этап базы 84: подскажет экран «Сервер».");
    expect(KA.kitchenErr("not_hall")).toBe("Кухню и владельца по меню не проверяют.");
    expect(KA.kitchenErr("что-то")).toBe(KA.KITCHEN_ERR.net);
  });
  it("сохранить проверку, своя печать, дегустация — с теми параметрами, что ждёт сервер", async () => {
    NET.reply.menu_check_save = (b) => ({ ok: true, id: 1, kind: b.p_kind, score: 100, passed: true, seal: null });
    NET.reply.menu_seal_me = { ok: true, seal: null, last: null };
    NET.reply.menu_taste_set = { ok: true, tastes: [] };
    const items = [{ id: "a", name: "Тартар", marks: [2, 2, 2] }];
    expect((await KA.saveMenuCheck({ emp: "e1", kind: "check", items })).kind).toBe("check");
    await KA.saveMenuCheck({ kind: "taste", items });
    await KA.mySeal();
    await KA.setTaste({ dish: 42, name: "Тартар", time: "16:00" });
    await KA.setTaste({ dish: "a", on: false });
    expect(NET.calls.map((c) => c.fn)).toEqual(["menu_check_save", "menu_check_save", "menu_seal_me", "menu_taste_set", "menu_taste_set"]);
    expect(NET.calls[0].body).toEqual({ p_token: "tok", p_emp: "e1", p_kind: "check", p_items: items, p_note: null });
    expect(NET.calls[1].body).toEqual({ p_token: "tok", p_emp: null, p_kind: "taste", p_items: items, p_note: null });
    expect(NET.calls[3].body).toEqual({ p_token: "tok", p_dish: "42", p_name: "Тартар", p_time: "16:00", p_on: true });
    expect(NET.calls[4].body).toEqual({ p_token: "tok", p_dish: "a", p_name: "", p_time: null, p_on: false });
  });
});

describe("v247 · экраны (что видно сразу)", () => {
  const share = (dishes) => { store.sa_menu_shared = JSON.stringify({ [REST]: dishes }); };
  it("проверка по меню: сначала — кого проверить (пока грузится — заглушки); из карточки блюда — «Спросить по блюду»", async () => {
    const { MenuCheck } = await import("../ui/menu-check.jsx");
    const html = R(h(MenuCheck, { T, a11y: false, gold: "#D2A85A", green: "#8FCB8F", red: "#E07878", Head, dishes: MENU }));
    expect(html).toContain("data-mc-people");
    expect(html).toContain('data-head="Проверка по меню"');
    const ask = R(h(MenuCheck, { T, a11y: true, gold: "#7A5D2A", green: "#2F6B3A", red: "#9A3A2A", Head, dishes: MENU, startDish: "ok2602" }));
    expect(ask).toContain('data-head="Спросить по блюду"');
    const src = rd("ui/menu-check.jsx");
    for (const s of ['data-mc-mark={m.v}', "Что должно прозвучать", '"Сдано. Печать шефа поставлена"', '"Не сдано: нужно " + MC_PASS + "%"',
      '"Проверяет кухня: шеф или су-шеф. Здесь видно, у кого печать и как прошла последняя проверка."', 'data-mc-retry=""', ">Другой человек</button>",
      '"До трёх вопросов по блюду, как с раздачи"'])
      expect(src, s).toContain(s);
  });
  it("главная кухни: стоп-лист с телефона, дегустацию можно назначить, слабые блюда собираются", async () => {
    share([...MENU.slice(0, 4), { ...MENU[4], stop: true }, ...MENU.slice(5)]);
    const { KitchenHero } = await import("../ui/kitchen-home.jsx");
    const html = R(h(KitchenHero, { T, a11y: false, profile: { restaurant: REST, position: "chef" }, onCheck: () => {}, onEditor: () => {} }));
    expect(html).toContain('data-kitchen-stop="1"');
    expect(html).toContain(MENU[4].name);
    expect(html).toContain("data-kitchen-edit");
    expect(html).toContain('data-kitchen-taste="0"');
    expect(html).toContain("data-kitchen-taste-add");
    expect(html).toContain("Собираю…");
    expect(html).not.toContain("data-kitchen-seals");   // печати — когда пришёл ответ сервера
    clear(store);
    const empty = R(h(KitchenHero, { T, a11y: true, profile: { restaurant: REST, position: "sous_chef" } }));
    expect(empty).toContain("Всё в меню, в стопе ничего.");
    expect(empty).not.toContain("data-kitchen-taste-add");   // меню пустое — назначать нечего
    expect(empty).not.toContain("data-kitchen-edit");
  });
  it("дегустация у зала: до времени — «Сегодня дегустация», после — вопросы по блюду; ответил — карточки нет", async () => {
    share(MENU);
    const { TasteCard, todayTastes } = await import("../ui/taste-card.jsx");
    MR.saveFocus("_t", REST, { ok: true, focus: [], tastes: [{ id: "ok2602", name: "Креветка темпура", at: "00:00", by: "Алексей Громов", done: false }] });
    expect(todayTastes("_t", REST).length).toBe(1);
    const after = R(h(TasteCard, { a11y: false, uk: "_t", restaurant: REST }));
    expect(after).toContain('data-taste-card="quiz"');
    expect(after).toContain("3 вопроса по блюду «Креветка темпура»: проверь, что запомнил.");
    expect(after).toContain("data-taste-start");
    const m = new Date(); const late = m.getHours() * 60 + m.getMinutes() >= 23 * 60 + 58;
    if (!late) {
      MR.saveFocus("_t", REST, { ok: true, focus: [], tastes: [{ id: "ok2602", name: "Креветка темпура", at: "23:59", by: "Алексей Громов", done: false }] });
      const soon = R(h(TasteCard, { a11y: true, uk: "_t", restaurant: REST }));
      expect(soon).toContain('data-taste-card="soon"');
      expect(soon).toContain("Сегодня дегустация");
      expect(soon).toContain("В 23:59: «Креветка темпура»");
    }
    MR.saveFocus("_t", REST, { ok: true, focus: [], tastes: [{ id: "ok2602", name: "Креветка темпура", at: "00:00", done: true }] });
    expect(R(h(TasteCard, { a11y: false, uk: "_t", restaurant: REST }))).toBe("");
    // вчерашняя копия — не сегодня
    store.sa_menu_focus_t = JSON.stringify({ ...JSON.parse(store.sa_menu_focus_t), tday: "2000-01-01" });
    expect(todayTastes("_t", REST)).toEqual([]);
  });
  it("печать шефа во «Я»: есть печать, новинки подтвердить, не сдал — что повторить; ничего не было — карточки нет", async () => {
    const { SealView } = await import("../ui/seal-card.jsx");
    const at = noon(2026, 12, 1);
    const dishes = [{ id: "n1", name: "Тартар", isNew: true, addedAt: at + DAY }, { id: "a", name: "Салат" }];
    const ok = R(h(SealView, { a11y: false, res: { ok: true, seal: { at, by: "Алексей Громов", pos: "chef", score: 90, ok: [] }, last: { score: 90, passed: true, items: [] } }, dishes, onMenu: () => {} }));
    expect(ok).toContain('data-seal-card="need"');
    expect(ok).toContain("Принято шефом · Алексей Громов · 1 декабря");
    expect(ok).toContain("Новинки после печати, подтверди у шефа: Тартар");
    expect(ok).toContain("data-seal-menu");
    expect(ok).not.toContain("data-seal-last");
    const fail = R(h(SealView, { a11y: true, res: { ok: true, seal: null, last: { score: 60, passed: false, items: [{ id: "a", name: "Салат", marks: [1, 1, 0] }, { id: "b", name: "Суп", marks: [2, 2, 2] }] } }, dishes }));
    expect(fail).toContain('data-seal-card="none"');
    expect(fail).toContain("Ещё нет: шеф проверит тебя по меню, с 75% ставит печать.");
    expect(fail).toContain("Последняя проверка: 60%. Повторить: Салат");
    expect(R(h(SealView, { a11y: false, res: { ok: true, seal: null, last: null }, dishes }))).toBe("");
    expect(R(h(SealView, { a11y: false, res: null, dishes }))).toBe("");
  });
});

describe("v247 · дегустация в брифинге (lib/briefing.js, ui/briefing.jsx)", () => {
  const menu = [{ id: "a", name: "Тартар", ingredients: ["Говядина", "Желток"], allergens: ["Яйца"], cat: "Закуски" }, { id: "b", name: "Салат", cat: "Салаты" }];
  it("в «Фокусе смены» — первой, по времени, до трёх; блюда нет в меню — по названию от шефа; время кривое — мимо", () => {
    const t = BR.briefTastes([{ id: "b", name: "Салат", at: "17:30", by: "Алексей" }, { id: "a", name: "", at: "16:00" }, { id: "z", name: "Новое", at: "18:00" },
      { id: "q", name: "Плохо", at: "4pm" }, { id: "a", name: "Повтор", at: "19:00" }, { id: "y", name: "", at: "19:00" }], menu);
    expect(t.map((x) => x.id)).toEqual(["a", "b", "z"]);
    expect(t[0]).toEqual({ kind: "taste", id: "a", at: "16:00", q: "Тартар", right: "Говядина, Желток", why: "", topic: "Меню", note: "", pct: 0, n: 0 });
    expect(t[1].note).toBe("Алексей");
    expect(t[2]).toMatchObject({ q: "Новое", right: "" });
    const b = BR.buildBrief({ menu, tastes: [{ id: "a", at: "16:00", by: "Алексей" }], dishFocus: [{ id: "b", kind: "brief" }], restaurant: "Океан", now: new Date(2026, 11, 4, 11, 0) });
    expect(b.blocks.focus.map((f) => f.kind)).toEqual(["taste", "dish"]);
    expect(BR.briefShown(b, "focus")).toBe(true);
    expect(BR.briefLines(b)).toContain("Фокус смены: дегустация в 16:00, «Тартар»");
    expect(BR.briefText(b)).toContain("Фокус смены: дегустация в 16:00, «Тартар». После неё: вопросы по блюду в приложении");
    expect(BR.buildBrief({ menu, restaurant: "Океан", now: new Date(2026, 11, 4, 11, 0) }).blocks.focus).toEqual([]);
  });
  it("экран брифинга: дегустации берёт из menu_focus_get и рисует строкой со временем", () => {
    const ui = rd("ui/briefing.jsx");
    expect(ui).toContain("if (alive && r && r.ok && Array.isArray(r.tastes)) setTastes(r.tastes); }).catch(() => {});");
    expect(ui).toContain("restaurant, author, note, go, dishFocus, tastes }),");
    expect(ui).toContain("[src, restaurant, author, note, go, contentVer, dishFocus, tastes]);");
    expect(ui).toContain('<div key={i} data-brief-taste={f.id} style={{ marginBottom: big ? 18 : 10 }}>');
    expect(ui).toContain("<div style={row}><span style={{ color: c.gold }}>{f.at}</span> Дегустация: «{f.q}»</div>");
  });
});

describe("v247 · этап 84 (supabase/supabase-stage84-kitchen.sql)", () => {
  const sql = rd("supabase/supabase-stage84-kitchen.sql");
  it("слова владельца, что нужно до этапа; ничего не удаляет", () => {
    expect(sql).toContain("«дать доступ к приложению Шефу/Су-Шефу, что бы они заходили проверяли меню и по нему проверяли");
    expect(sql).toContain("raise exception 'Сначала этап 21 (supabase-stage21-private-data.sql): нужна функция _sa_caller';");
    expect(sql).toContain("raise exception 'Сначала этап 59 (supabase-stage59-menu-repeat.sql): меню в повторе';");
    expect(sql).toContain("raise exception 'Сначала этап 61 (supabase-stage61-places.sql): заведения и должности';");
    expect(sql).not.toMatch(/drop table|drop function|delete from sa_menu_checks|truncate/i);
  });
  it("должности: «работает как» шеф и су-шеф; встроенные «Шеф» и «Су-шеф»; в чате новичков — «шеф»", () => {
    expect(sql).toContain("check (base in ('waiter', 'hostess', 'bartender', 'senior_bartender', 'manager', 'senior', 'chef', 'sous_chef'));");
    expect(sql).toContain("select v.id, v.label, v.base, true, coalesce((select max(sort) from sa_positions), 5) + v.n, 'этап 84'");
    expect(sql).toContain("from (values ('chef', 'Шеф', 'chef', 1), ('sous_chef', 'Су-шеф', 'sous_chef', 2)) v(id, label, base, n)");
    expect(sql).toContain("to_ text := 'v_base not in (''waiter'', ''hostess'', ''bartender'', ''senior_bartender'', ''manager'', ''senior'', ''chef'', ''sous_chef'')';");
    expect(sql).toContain("when 'chef' then 'шеф' when 'sous_chef' then 'су-шеф'");
    // путь закреплён у всех функций этапа (замечание Supabase «Function Search Path Mutable»)
    const fns = sql.match(/create or replace function [a-z_]+\([^)]*\)\s*returns [^$]*\$\$/g) || [];
    expect(fns.length).toBe(12);
    for (const f of fns) expect(f, f).toMatch(/set search_path to public/);
    expect(sql).toContain("returns text language sql immutable set search_path to public, extensions as $$");
    // список «работает как» в этапе 61 — тот, что правим
    expect(rd("supabase/supabase-stage61-places.sql")).toContain("if v_base is not null and v_base not in ('waiter', 'hostess', 'bartender', 'senior_bartender', 'manager', 'senior') then");
  });
  it("права кухни: одна строка проверки руководителя в пяти функциях — та, что есть в их последних этапах", () => {
    expect(sql).toContain("from_ text := 'if not coalesce((c->>''lead'')::boolean, false) then';");
    expect(sql).toContain("to_ text := 'if not _sa_menu_lead(c) then';");
    expect(sql).toContain("p.proname in ('menu_set', 'chat_stop_note', 'chat_stop_set', 'menu_know_team', 'menu_focus_set') loop");
    expect(sql).toContain("and position('_sa_menu_lead(c)' in pg_get_functiondef(p.oid)) > 0) || ' из 5' ||");
    expect(sql).toContain("select c is not null and lower(coalesce(c->>'position', '')) in ('chef', 'sous_chef')");
    expect(sql).toContain("select c is not null and (coalesce((c->>'lead')::boolean, false) or _sa_kitchen(c))");
    const fn = (file, name) => { const s = rd(file), i = s.indexOf("create or replace function " + name + "("); return s.slice(i, s.indexOf("$$;", i)); };
    expect(fn("supabase/supabase-stage62-venue-walls.sql", "menu_set")).toContain("if not coalesce((c->>'lead')::boolean, false) then");
    expect(fn("supabase/supabase-stage38-chat.sql", "chat_stop_note")).toContain("if not coalesce((c->>'lead')::boolean, false) then");
    expect(fn("supabase/supabase-stage38-chat.sql", "chat_stop_set")).toContain("if not coalesce((c->>'lead')::boolean, false) then");
    expect(fn("supabase/supabase-stage59-menu-repeat.sql", "menu_know_team")).toContain("if not coalesce((c->>'lead')::boolean, false) then");
    expect(fn("supabase/supabase-stage59-menu-repeat.sql", "menu_focus_set")).toContain("if not coalesce((c->>'lead')::boolean, false) then");
    // кухне «lead» не дают: график, команда и прочее — по-прежнему руководителю
    expect(rd("supabase/supabase-stage62-venue-walls.sql")).toContain("'lead', v_admin or v_pos in ('manager', 'senior', 'owner', 'head', 'admin', 'service_manager'));");
  });
  it("таблицы закрыты; функции со входом — VOLATILE (v91); проверяет только кухня, человека своего заведения, не кухню", () => {
    for (const t of ["sa_menu_checks", "sa_menu_tastes"]) {
      expect(sql).toContain("alter table " + t + " enable row level security;");
      expect(sql).toContain("revoke all on table " + t + " from public, anon, authenticated;");
    }
    expect(sql).toContain("kind         text not null check (kind in ('check', 'novelty', 'pass', 'taste')),");
    expect(sql).toContain("primary key (restaurant, day, dish_id)");
    const heads = sql.match(/create or replace function [a-z_]+\(p_token[^$]*\$\$/g) || [];
    expect(heads.length).toBe(4);
    for (const hd of heads) expect(hd, hd).toContain("volatile security definer set search_path to public");
    expect(sql).toContain("if not _sa_kitchen(c) then return jsonb_build_object('ok', false, 'error', 'forbidden'); end if;");
    expect(sql).toContain("if e.id::text = c->>'id' then return jsonb_build_object('ok', false, 'error', 'self'); end if;");
    expect(sql).toContain("if coalesce(e.is_admin, false) or pos in ('chef', 'sous_chef', 'owner', 'admin') then");
    expect(sql).toContain("ok_ := sc >= 75;");
    expect(sql).toContain("if not _sa_menu_lead(c) then return jsonb_build_object('ok', false, 'error', 'forbidden'); end if;");
    expect(sql).toContain("if n >= 3 then return jsonb_build_object('ok', false, 'error', 'too_many', 'max', 3); end if;");
    // дегустации — в каждом ответе о просьбах (_sa_mk_state этапа 59: menu_focus_get, menu_focus_set, menu_know_set)
    expect(sql).toContain("from_ text := '''sent'', case when s is not null and s->>''day'' = d then s else null end);';");
    expect(sql).toContain("to_ text := '''sent'', case when s is not null and s->>''day'' = d then s else null end, ''tastes'', _sa_mc_tastes(p_rest, p_emp));';");
    expect(rd("supabase/supabase-stage59-menu-repeat.sql")).toContain("    'sent', case when s is not null and s->>'day' = d then s else null end);");
    expect(sql).not.toContain("create or replace function menu_focus_get");
    expect(sql).toContain("' · дегустации в ответе: ' || case when position('_sa_mc_tastes' in pg_get_functiondef('public._sa_mk_state(text,text)'::regprocedure)) > 0");
    expect(sql).toContain("revoke all on function _sa_mc_items(jsonb), _sa_mc_score(jsonb), _sa_mc_seal(text), _sa_mc_last(text), _sa_mc_tastes(text, text)");
    for (const g of ["menu_check_save(text, text, text, jsonb, text)", "kitchen_people(text)", "menu_seal_me(text)", "menu_taste_set(text, text, text, text, boolean)"])
      expect(sql, g).toContain("grant execute on function " + g + " to anon, authenticated;");
    expect(sql).toContain("notify pgrst, 'reload schema';");
    expect(sql).toContain("select 'кухня, этап 84: функций ' ||");
  });
  it("экран «Сервер» знает этапы 83 и 84", () => {
    expect(STAGES.find((s) => s.n === "83")).toMatchObject({ file: "supabase-stage83-looks.sql", fn: "look_get" });
    expect(STAGES.find((s) => s.n === "84")).toMatchObject({ file: "supabase-stage84-kitchen.sql", fn: "kitchen_people" });
    expect(sql).toContain("create or replace function kitchen_people(p_token text)");
    expect(rd("supabase/supabase-stage83-looks.sql")).toContain("look_get(");
  });
});

describe("v247 · сервер в демо (как этап 84)", () => {
  const people = [{ id: "m", name: "Мария", surname: "Ким", restaurant: "Океан", position: "manager" }, { id: "a", name: "Анна", surname: "С", restaurant: "Океан", position: "waiter" },
    { id: "p", name: "Пётр", surname: "О", restaurant: "Океан", position: "waiter" }, { id: "c", name: "Алексей", surname: "Громов", restaurant: "Океан", position: "chef" },
    { id: "s", name: "Ирина", surname: "Л", restaurant: "Океан", position: "sous_chef" }, { id: "o", name: "Олег", surname: "П", restaurant: "Порт", position: "waiter" },
    { id: "r", name: "Роман", surname: "", restaurant: "Океан", position: "owner", is_admin: true }];
  let now = Date.UTC(2026, 11, 4, 2, 0);
  const mk = (x = {}) => makeServer({ today: "2026-12-04", rest: "Океан", people, tok: { tm: "m", ta: "a", tp: "p", tc: "c", ts: "s", to: "o", tr: "r" }, sstaff: [], cfg: { shifts: [] },
    plan: {}, menu: [], clock: () => now, ...x });
  const it3 = (id, marks) => ({ id, name: "Блюдо " + id, marks });
  it("кто кухня; меню правит и кухня", () => {
    expect(isKitchen({ position: "sous_chef" })).toBe(true);
    expect(menuLead({ position: "chef" })).toBe(true);
    expect(menuLead({ position: "waiter" })).toBe(false);
    const srv = mk();
    expect(srv.rpc("menu_set", { p_token: "tc", p_restaurant: "Океан", p_dishes: [] }).ok).toBe(true);
    expect(srv.rpc("menu_set", { p_token: "ta", p_restaurant: "Океан", p_dishes: [] }).error).toBe("forbidden");
    expect(srv.rpc("menu_know_team", { p_token: "ts" }).ok).toBe(true);
    expect(srv.rpc("menu_focus_set", { p_token: "tc", p_kind: "brief", p_id: "x", p_name: "Х", p_on: true }).ok).toBe(true);
    // без этапа 84 у кухни прав на меню нет (как в базе без него)
    expect(mk({ noStage84: true }).rpc("menu_set", { p_token: "tc", p_restaurant: "Океан", p_dishes: [] }).error).toBe("forbidden");
    expect(mk({ noStage84: true }).rpc("menu_set", { p_token: "tm", p_restaurant: "Океан", p_dishes: [] }).ok).toBe(true);
  });
  it("кого проверять: зал своего заведения без кухни, владельца и себя; проверяет только кухня", () => {
    const srv = mk();
    const r = srv.rpc("kitchen_people", { p_token: "tc" });
    expect(r.ok).toBe(true);
    expect(r.can).toBe(true);
    expect(r.people.map((p) => p.id).sort()).toEqual(["a", "m", "p"]);
    expect(srv.rpc("kitchen_people", { p_token: "tm" }).can).toBe(false);
    expect(srv.rpc("kitchen_people", { p_token: "ta" }).error).toBe("forbidden");
    expect(mk({ noStage84: true }).rpc("kitchen_people", { p_token: "tc" }).code).toBe("PGRST202");
  });
  it("проверка: сдал по меню — печать; новинки после неё — в ok; не тот человек — ошибка словами-кодами", () => {
    const srv = mk();
    expect(srv.rpc("menu_check_save", { p_token: "tm", p_emp: "a", p_kind: "check", p_items: [it3("x", [2, 2, 2])] }).error).toBe("forbidden");
    expect(srv.rpc("menu_check_save", { p_token: "tc", p_emp: "c", p_kind: "check", p_items: [it3("x", [2])] }).error).toBe("self");
    expect(srv.rpc("menu_check_save", { p_token: "tc", p_emp: "s", p_kind: "check", p_items: [it3("x", [2])] }).error).toBe("not_hall");
    expect(srv.rpc("menu_check_save", { p_token: "tc", p_emp: "r", p_kind: "check", p_items: [it3("x", [2])] }).error).toBe("not_hall");
    expect(srv.rpc("menu_check_save", { p_token: "tc", p_emp: "o", p_kind: "check", p_items: [it3("x", [2])] }).error).toBe("forbidden");
    expect(srv.rpc("menu_check_save", { p_token: "tc", p_emp: "a", p_kind: "exam", p_items: [it3("x", [2])] }).error).toBe("kind");
    expect(srv.rpc("menu_check_save", { p_token: "tc", p_emp: "a", p_kind: "check", p_items: [it3("x", [3])] }).error).toBe("bad_request");
    expect(srv.rpc("menu_check_save", { p_token: "tc", p_emp: "a", p_kind: "check", p_items: [] }).error).toBe("bad_request");
    const fail = srv.rpc("menu_check_save", { p_token: "tc", p_emp: "a", p_kind: "check", p_items: [it3("x", [2, 1, 1]), it3("y", [1, 1, 1])] });
    expect(fail).toMatchObject({ ok: true, kind: "check", score: 58, passed: false, seal: null });
    now += 3600e3;
    const ok = srv.rpc("menu_check_save", { p_token: "ts", p_emp: "a", p_kind: "check", p_items: [it3("x", [2, 2, 1]), it3("y", [2, 2, 2])] });
    expect(ok).toMatchObject({ ok: true, score: 92, passed: true, seal: { at: now, by: "Ирина Л", pos: "sous_chef", score: 92, ok: [] } });
    now += 3600e3;
    expect(srv.rpc("menu_check_save", { p_token: "tc", p_emp: "a", p_kind: "pass", p_items: [it3("n1", [2, 2, 2])] }).seal.ok).toEqual(["n1"]);
    const me = srv.rpc("menu_seal_me", { p_token: "ta" });
    expect(me.seal).toMatchObject({ by: "Ирина Л", pos: "sous_chef", ok: ["n1"] });
    expect(me.last).toMatchObject({ kind: "pass", score: 100, passed: true, by: "Алексей Громов" });
    // где путаются: «x» не дотянули в первый раз
    const r = srv.rpc("kitchen_people", { p_token: "tc" });
    expect(r.misses.find((m) => m.id === "x")).toEqual({ id: "x", name: "Блюдо x", asked: 2, miss: 1 });
    expect(r.people.find((p) => p.id === "a").seal.score).toBe(92);
  });
  it("дегустация: назначает кухня или руководитель, до трёх в день; время «16:00»; видят все; ответил — done и n", () => {
    const srv = mk();
    expect(srv.rpc("menu_taste_set", { p_token: "ta", p_dish: "a", p_name: "А", p_time: "16:00", p_on: true }).error).toBe("forbidden");
    expect(srv.rpc("menu_taste_set", { p_token: "tc", p_dish: "a", p_name: "А", p_time: "4pm", p_on: true }).error).toBe("time");
    for (const d of ["a", "b", "c"]) expect(srv.rpc("menu_taste_set", { p_token: "tc", p_dish: d, p_name: "Блюдо " + d, p_time: "16:00", p_on: true }).ok).toBe(true);
    expect(srv.rpc("menu_taste_set", { p_token: "tm", p_dish: "d", p_name: "Д", p_time: "17:00", p_on: true })).toEqual({ ok: false, error: "too_many", max: 3 });
    expect(srv.rpc("menu_taste_set", { p_token: "tc", p_dish: "a", p_name: "Блюдо a", p_time: "15:00", p_on: true }).tastes.map((t) => t.id)).toEqual(["a", "b", "c"]);
    expect(srv.rpc("menu_taste_set", { p_token: "tc", p_dish: "c", p_on: false }).tastes.map((t) => t.id)).toEqual(["a", "b"]);
    now += 60e3;
    expect(srv.rpc("menu_check_save", { p_token: "ta", p_kind: "taste", p_items: [it3("a", [2, 0, 2])] })).toMatchObject({ ok: true, kind: "taste", score: 67, seal: null });
    const fa = srv.rpc("menu_focus_get", { p_token: "ta" });
    expect(fa.tastes).toEqual([{ id: "a", name: "Блюдо a", at: "15:00", by: "Алексей Громов", done: true, n: 1 }, { id: "b", name: "Блюдо b", at: "16:00", by: "Алексей Громов", done: false, n: 0 }]);
    expect(srv.rpc("menu_focus_get", { p_token: "tp" }).tastes[0]).toMatchObject({ id: "a", done: false, n: 1 });
    expect(srv.rpc("menu_focus_get", { p_token: "to" }).tastes).toEqual([]);   // другое заведение
    expect(srv.rpc("menu_seal_me", { p_token: "ta" }).last).toBe(null);   // своё после дегустации — не проверка шефа
    expect(mk({ noStage84: true }).rpc("menu_focus_get", { p_token: "ta" }).tastes).toBe(undefined);
  });
});

describe("v247 · чат: стоп-лист и у кухни, без смен (lib/chat-smart.js)", () => {
  const chef = { id: "c", pos: "chef", lead: false }, sous = { id: "s", pos: "sous_chef", lead: false }, waiter = { id: "a", pos: "waiter", lead: false };
  const lead = { id: "m", pos: "manager", lead: true };
  it("«краб закончился» — кухне и руководителю подсказка «В стоп-лист», официанту нет; смен у кухни нет — «Отдать смену» не подсказываем", () => {
    expect(CS.isKitchenMe(chef) && CS.isKitchenMe(sous)).toBe(true);
    expect(CS.isKitchenMe(lead) || CS.isKitchenMe(null)).toBe(false);
    expect(CS.intents("краб закончился на сегодня", chef)).toContain("stop");
    expect(CS.intents("краб закончился на сегодня", lead)).toContain("stop");
    expect(CS.intents("краб закончился на сегодня", waiter)).not.toContain("stop");
    expect(CS.intents("кто может выйти в субботу за меня на смену?", waiter)).toContain("give");
    expect(CS.intents("кто может выйти в субботу за меня на смену?", chef)).not.toContain("give");
  });
  it("«+» в чате команды: у кухни «Стоп-лист», но нет «Опаздываю», «Отдать смену», «Поменяться»", () => {
    const ids = (me, kind = "team") => CS.actTiles(me, { kind }).map((t) => t.id);
    expect(ids(chef)).toContain("stop");
    expect(ids(chef)).not.toContain("late");
    expect(ids(chef)).not.toContain("give");
    expect(ids(chef)).not.toContain("swap");
    expect(ids(chef)).not.toContain("task");
    expect(ids(chef, "dm")).not.toContain("stop");
    expect(ids(lead)).toEqual(expect.arrayContaining(["stop", "late", "give", "swap", "task", "brief"]));
    expect(ids(waiter)).not.toContain("stop");
    expect(ids(waiter)).toContain("give");
  });
});

describe("v247 · приложение (App.jsx, меню)", () => {
  const app = rd("App.jsx");
  it("кухня: главная «Кухня» с разделами; вкладка «Кухня»; в «Смене» — без графика, рассадки и тренажёров зала", () => {
    expect(app).toContain('const KitchenHero = lazy(() => retryImport(() => import("./ui/kitchen-home")).then(m => ({ default: m.KitchenHero })));');
    expect(app).toContain('const kitchenP = !!profile && ["chef", "sous_chef"].includes(String(profile.position || "").toLowerCase());');
    expect(app).toContain('{screen === "roleSelect" && kitchenP && <div className="sa-tabpad"><HubScreen T={T} a11y={a11y} title="Кухня"');
    expect(app).toContain('hero={<Suspense fallback={null}><KitchenHero T={T} a11y={a11y} profile={profile} onCheck={openKitchen("check")} onEditor={openKitchen("edit")} /></Suspense>}');
    for (const k of ['key:"kcheck"', 'key:"kedit"', 'key:"kmenu"', 'key:"kknow"']) expect(app, k).toContain(k);
    expect(app).toContain('{ id:"roleSelect", icon:"home",  label: kitchenP ? "Кухня" : "Учусь" },');
    expect(app).toContain("hero={<>{kitchenP ? null : <ShiftHero a11y={a11y} shift={shiftToday} mates={shiftCrew}");
    expect(app).toContain("{kitchenP ? null : <ShiftRoleCard");
    expect(app).toContain("{kitchenP ? null : <Suspense fallback={null}><QuestCard");
    for (const k of ["late", "seat", "sch", "cl", "daily", "lg", "wg", "rd"]) expect(app, k).toMatch(new RegExp('!kitchenP && (\\w+ && )*\\{ key:"' + k + '"'));
    expect(app).toContain('!kitchenP && profile.restaurant && { key:"cal"');
    expect(app).toContain('!kitchenP && casesOn && { key:"cases"');
  });
  it("зал: дегустация на главной — под подсказкой Samsung; печать шефа во «Я» — над полкой значков", () => {
    expect(app).toContain("{tasteN && profile ? <Suspense fallback={null}><TasteCard a11y={a11y} uk={ukP} restaurant={menuRest} /></Suspense> : null}<RoleSelect");
    expect(app).toContain("const tasteN = useMemo(() => { const f = readFocus(ukP, menuRest); return f.tday === isoOf(localDay(Date.now())) ? f.tastes.length : 0; }");
    expect(app).toContain('{!kitchenP && profile.restaurant ? <Suspense fallback={null}><SealCard a11y={a11y} restaurant={profile.restaurant} onMenu={() => { setMenuStart(null); setMenuMode(null); navigate("menuTrainer"); }} /></Suspense> : null}\n            {mShown ? <MeShelf');
    expect(app).toContain('{screen === "roleSelect" && !kitchenP && <div className={vp.wide ? "sa-tabpad sa-tabpad-w" : "sa-tabpad"}>');
  });
  it("меню: правит и кухня; проверка по меню; «Спросить по блюду» — у кухни и только у еды", () => {
    const mt = rd("ui/menu-trainer.jsx");
    expect(mt).toContain("const canEdit = canEditMenu(profile);");
    expect(mt).toContain('else if ((startMode === "know" || startMode === "check") && canEdit) setMode(startMode);');
    expect(mt).toContain("onAsk={kitchen ? (d) => { setCheckDish(d.id); setMode(\"check\"); } : null} />;");
    expect(mt).toContain('if (mode === "check") return <MenuCheck T={T} a11y={a11y} gold={gold} green={green} red={red} Head={Head} dishes={dishes} startDish={checkDish}');
    expect(mt).toContain('{kitchen ? "Проверить зал по меню" : "Печать шефа"}');
    expect(mt).not.toContain('const canEdit = ["manager", "senior"].includes(profile?.position) || profile?.is_admin;');
    const deck = rd("ui/menu-deck.jsx");
    expect(deck).toContain("{onAsk && isFood(d) ? <button type=\"button\" className=\"sa-btn\" data-lens-btn=\"soft\" data-menu-ask={d.id}");
    expect(deck).toContain(">Спросить по блюду</button> : null}");
  });
  it("без длинных тире в новых надписях на экране", () => {
    for (const f of ["ui/menu-check.jsx", "ui/kitchen-home.jsx", "ui/taste-card.jsx", "ui/seal-card.jsx", "lib/kitchen-api.js"]) {
      const strings = rd(f).split("\n").filter((l) => !/^\s*(\/\/|\/\*|\*)/.test(l)).join("\n").match(/"[^"\n]*"|>[^<>{}\n]+</g) || [];
      for (const s of strings) expect(s.includes("—"), f + ": " + s).toBe(false);
    }
  });
});

describe("v247 · демо: шеф Алексей", () => {
  const boot = rd("tools/claude/demo-app/boot.js");
  it("в команде — только когда выбрали шефа (у остальных демо прежнее); заготовки проверок; сервер без этапа 84 — флажком", () => {
    expect(boot).toContain('const CHEF = { id: "e-aleksey", name: "Алексей", surname: "Громов", restaurant: R0, position: "chef", is_admin: false };');
    expect(boot).toContain("...(WANT_CHEF ? [CHEF] : []),   // v247");
    expect(boot).toContain('return /^(anna|maria|roman|ksenia|chef)$/.test(h) ? h : null;');
    expect(boot).toContain('for (const k of ["anna", "maria", "roman", "ksenia", "chef", "phone"]) {');
    expect(boot).toContain('menuChecks: MC_SEED, noStage84: lsGet("__demo_no84") === "1",');
    expect(boot).toContain('keep.add("__demo_chef"); keep.add("__demo_no84");');
    expect(boot).toContain('mk("e-anna", "check", 3 * DD,');
    expect(boot).toContain('mk("e-vera", "pass", 5 * H, [["ok2602", [2, 2, 1]]]),');
  });
  it("заготовки ложатся один раз: печать у Анны, Пётр не сдал", () => {
    const at = Date.now();
    const seed = [{ rest: "Океан", emp: "a", kind: "check", items: [{ id: "x", name: "Х", marks: [2, 2, 2] }], score: 100, passed: true, by: "Алексей Громов", byPos: "chef", at: at - DAY },
      { rest: "Океан", emp: "p", kind: "check", items: [{ id: "x", name: "Х", marks: [1, 0, 1] }], score: 33, passed: false, by: "Алексей Громов", byPos: "chef", at: at - DAY }];
    const people = [{ id: "a", name: "Анна", surname: "", restaurant: "Океан", position: "waiter" }, { id: "p", name: "Пётр", surname: "", restaurant: "Океан", position: "waiter" },
      { id: "c", name: "Алексей", surname: "Громов", restaurant: "Океан", position: "chef" }];
    const srv = makeServer({ today: "2026-12-04", rest: "Океан", people, tok: { tc: "c", ta: "a" }, sstaff: [], cfg: { shifts: [] }, plan: {}, menu: [], clock: () => at, menuChecks: seed });
    const r = srv.rpc("kitchen_people", { p_token: "tc" });
    expect(r.people.find((p) => p.id === "a").seal).toMatchObject({ by: "Алексей Громов", pos: "chef", score: 100 });
    expect(r.people.find((p) => p.id === "p").seal).toBe(null);
    expect(r.people.find((p) => p.id === "p").last).toMatchObject({ score: 33, passed: false });
    expect(srv.S.mc.checks.length).toBe(2);
  });
});
