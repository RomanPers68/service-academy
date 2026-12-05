// v249 (Доп. 575): инструменты в капсуле главной под себя и стиль по расписанию. Владелец: «Запускай 😉» — из
// предложенного: «Инструменты под себя. Блоки главной уже переставляются, а состав капсулы (Справочник, Меню, Бар,
// Чек-лист) выбрать нельзя» и «Авто по смене. Не только «как на телефоне», а своё расписание. Например, на смене светлая
// тема и крупный текст, после 22:00 «Ночь»». lib/home-tools.js, ui/tool-icons.jsx, lib/auto-look.js, App.jsx,
// ui/appearance.jsx, ui/screens-roleselect.jsx, вид в профиле, демо.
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
const fired = [];
const realDispatch = globalThis.dispatchEvent;
globalThis.dispatchEvent = (e) => { fired.push(e.type); return realDispatch ? realDispatch.call(globalThis, e) : true; };

const HT = await import("../lib/home-tools.js");
const AL = await import("../lib/auto-look.js");
const LS = await import("../lib/look-sync.js");
const { TOOL_ICON_KEYS, toolIcon } = await import("../ui/tool-icons.jsx");
const rd = (f) => readFileSync(f, "utf8");
const h = React.createElement;
const R = (el) => renderToString(el).replace(/<!-- -->/g, "");
const clear = (o) => { for (const k of Object.keys(o)) delete o[k]; };
const noop = () => {};
const T = { screen: {}, lessHead: {}, backBtn2: {}, lessHeadTitle: {}, modCard: {}, modTitle: { color: "#EFE4C8" }, modSub: { color: "#9C8760" }, modArrow: {}, para: {},
  roleHeader: {}, roleSubtitle: {}, roleList: {}, roleCard: {}, roleAccent: {}, roleIcon: {}, roleInfo: {}, roleLabel: {}, roleSublabel: {}, roleDesc: {}, progBar: { background: "#333" }, lessCard: {}, lessTitle: {} };
const all = { T, a11y: false, look: "lens", big: false, themeAuto: false, onA11y: noop, onBig: noop, onThemeAuto: noop, level: 0, bg: "warm", calm: false, onBg: noop,
  onCalm: noop, lbg: "cream", onLbg: noop, wall: "none", onWall: noop, onWallPhoto: noop, onBack: noop };
const EMP = { staff: false, seasonal: false, newbie: false, cert: true };
const BOSS = { staff: true, seasonal: false, newbie: false, cert: true };

beforeEach(() => { clear(store); clear(sess); fired.length = 0; });

describe("v249 · версия и журнал", () => {
  it("сборка — последняя версия с тестом; Дополнение 575 со словами владельца, строки до 120", () => {
    const n = Number(/· сборка v(\d+)/.exec(rd("ui/menu-trainer.jsx"))[1]);
    const max = Math.max(...readdirSync("tests").map((f) => { const m = /^v(\d+)\.test\.js$/.exec(f); return m ? Number(m[1]) : 0; }));
    expect(n).toBe(max);
    expect(n).toBeGreaterThanOrEqual(249);
    const c = rd("CHANGES.md"), part = c.slice(c.indexOf("# Дополнение 575"));
    expect(part).toMatch(/^# Дополнение 575 — .*\(v249\)/);
    for (const w of ["Запускай 😉", "состав капсулы (Справочник, Меню, Бар, Чек-лист) выбрать нельзя", "Не только «как на телефоне», а своё расписание",
      "lib/home-tools.js", "lib/auto-look.js", "ui/tool-icons.jsx", "sa_home_tools", "sa_auto_look", "sa_auto_last", "Проверки"])
      expect(part, w).toContain(w);
    const end = part.indexOf("\n# Дополнение", 10), own = end > 0 ? part.slice(0, end) : part;
    for (const line of own.split("\n")) expect(line.length, line).toBeLessThanOrEqual(120);
  });
});

describe("v249 · инструменты капсулы (lib/home-tools.js)", () => {
  it("каталог: прежние пять и ещё девять; у каждого название и пояснение; значок у каждого и у SOS", () => {
    expect(HT.TOOL_IDS).toEqual(["sp", "menu", "bar", "gl", "cl", "skill", "cert", "daily", "mistakes", "board", "ob", "hire", "an", "ce"]);
    for (const id of HT.TOOL_IDS) { expect(HT.TOOL_NAMES[id], id).toBeTruthy(); expect(HT.TOOL_SUBS[id], id).toBeTruthy(); expect(TOOL_ICON_KEYS, id).toContain(id); }
    expect(TOOL_ICON_KEYS).toContain("sos");
    expect(HT.obName(true)).toBe("Первая неделя");
    expect(HT.obName(false)).toBe("Новички");
    expect(HT.TOOLS_MAX).toBe(8);
  });
  it("кому что: руководителю — и AI-интервью, Аналитика, Редактор, Новички; сезонному — «Первая неделя»; без сертификатов — без них", () => {
    expect(HT.availableTools(EMP)).toEqual(["sp", "menu", "bar", "gl", "cl", "skill", "cert", "daily", "mistakes", "board"]);
    expect(HT.availableTools(BOSS)).toEqual(HT.TOOL_IDS);
    expect(HT.availableTools({ seasonal: true })).toContain("ob");
    expect(HT.availableTools({ cert: false })).not.toContain("cert");
  });
  it("как было: Справочник, Меню, Бар, Глоссарий, Чек-листы; сезонному новичку «Первая неделя» вторым; руководителю AI-интервью последним", () => {
    expect(HT.defaultTools(EMP)).toEqual(["sp", "menu", "bar", "gl", "cl"]);
    expect(HT.defaultTools({ seasonal: true, newbie: true })).toEqual(["sp", "ob", "menu", "bar", "gl", "cl"]);
    expect(HT.defaultTools(BOSS)).toEqual(["sp", "menu", "bar", "gl", "cl", "hire"]);
    expect(HT.homeTools(EMP)).toEqual(["sp", "menu", "bar", "gl", "cl"]);
  });
  it("свой список: порядок свой, неизвестное и повторы — мимо, не больше восьми; чего у человека нет — не показываем", () => {
    store.sa_home_tools = JSON.stringify({ list: ["bar", "sp", "bar", "xx", "hire", "daily"] });
    expect(HT.savedTools()).toEqual(["bar", "sp", "hire", "daily"]);
    expect(HT.homeTools(EMP)).toEqual(["bar", "sp", "daily"]);
    expect(HT.homeTools(BOSS)).toEqual(["bar", "sp", "hire", "daily"]);
    store.sa_home_tools = JSON.stringify({ list: HT.TOOL_IDS });
    expect(HT.savedTools()).toHaveLength(8);
    store.sa_home_tools = JSON.stringify({ list: [] });
    expect(HT.homeTools(EMP)).toEqual([]);   // только SOS — тоже можно
    store.sa_home_tools = "{bad";
    expect(HT.homeTools(EMP)).toEqual(HT.defaultTools(EMP));
  });
  it("записать: как было — ключа нет; своё — список; событие главной; добавить, убрать, сдвинуть", () => {
    expect(HT.setHomeTools(["sp", "cl", "menu"], EMP)).toEqual(["sp", "cl", "menu"]);
    expect(JSON.parse(store.sa_home_tools)).toEqual({ list: ["sp", "cl", "menu"] });
    expect(fired).toContain(HT.TOOLS_EVENT);
    expect(HT.setHomeTools(HT.defaultTools(EMP), EMP)).toEqual(HT.defaultTools(EMP));
    expect("sa_home_tools" in store).toBe(false);
    HT.setHomeTools(["sp"], EMP); HT.setHomeTools(null, EMP);
    expect("sa_home_tools" in store).toBe(false);
    expect(HT.toggleTool(["sp", "menu"], "daily")).toEqual(["sp", "menu", "daily"]);
    expect(HT.toggleTool(["sp", "menu"], "sp")).toEqual(["menu"]);
    const eight = HT.TOOL_IDS.slice(0, 8);
    expect(HT.toggleTool(eight, "board")).toBe(eight);   // мест нет
    expect(HT.moveTool(["sp", "menu", "bar"], "bar", -1)).toEqual(["sp", "bar", "menu"]);
    expect(HT.moveTool(["sp", "menu"], "sp", -1)).toEqual(["sp", "menu"]);
    expect(HT.isDefaultTools(["sp", "menu", "bar", "gl", "cl"], EMP)).toBe(true);
    expect(HT.isDefaultTools(["sp", "bar", "menu", "gl", "cl"], EMP)).toBe(false);
  });
  it("значки: прежние рисунки слово в слово (Бар, Справочник), размер и линия как на главной", () => {
    const bar = R(toolIcon("bar", "#C8A96E"));
    expect(bar).toBe('<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#C8A96E" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h14l-7 8.5z"></path><path d="M12 12.5V20"></path><path d="M8 20h8"></path><path d="M8.5 7h7"></path></svg>');
    expect(R(toolIcon("sp", "#000", 18))).toContain('width="18" height="18"');
    expect(R(toolIcon("sp", "#000"))).toContain('<path d="M4 5a2 2 0 0 1 2-2h6v17H6a2 2 0 0 0-2 2z"></path>');
  });
});

// главная: тот же стенд, что в tests/v172.test.js
const OCEAN = "Два моря, Океан";
const waiter = { name: "Анна", surname: "Смирнова", restaurant: OCEAN, position: "waiter" };
const boss = { name: "Роман", surname: "", restaurant: OCEAN, position: "manager", is_admin: true };
const mod = { id: "cms-m-1", title: "Свой раздел", lessons: [{ id: "cms-l-1", type: "lesson", title: "Урок: встреча гостя", content: "Текст" }] };
const TOOLS = { onReference: noop, onMenuTrainer: noop, onBarCard: noop, onGlossary: noop, onChecklist: noop, onSOS: noop, onDaily: noop, onMistakes: noop, onLeaderboard: noop, onMentor: noop, onCertificates: noop };
const RH = (el) => renderToString(el).replace(/<!-- -->/g, "").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
const home = async (extra = {}) => {
  if (!globalThis.document) globalThis.document = { body: { appendChild() {} }, createElement: () => ({ style: {}, setAttribute() {}, appendChild() {} }) };
  const { RoleSelect } = await import("../ui/screens-roleselect");
  return RH(h(RoleSelect, { learnOnly: true, T, a11y: false, profile: waiter, role: "seasonal", onSelect: noop, onContinueLesson: noop, onGuestBook: noop, onSchedule: noop,
    customByRole: { seasonal: [mod] }, completed: { "cms-l-1": true }, ...TOOLS, ...extra }));
};
const row = (html) => { const a = html.indexOf('data-tools-row=""'), b = html.indexOf("data-sos-disc", a); return a < 0 ? null : [...html.slice(a, b < 0 ? undefined : b).matchAll(/ title="([^"]+)"/g)].map((m) => m[1]); };

describe("v249 · капсула на главной (ui/screens-roleselect.jsx)", () => {
  it("как было — тот же набор и порядок, хотя доступны и новые инструменты", async () => {
    expect(row(await home())).toEqual(["Справочник", "Меню", "Бар", "Глоссарий", "Чек-листы"]);
    expect(row(await home({ profile: boss, onCandidate: noop, onAnalytics: noop, onContentEditor: noop, onOnboarding: noop })))
      .toEqual(["Справочник", "Меню", "Бар", "Глоссарий", "Чек-листы", "AI-интервью"]);
  });
  it("свой список — свой порядок; новые инструменты со своими подписями; чего нет у человека — нет; SOS на месте", async () => {
    store.sa_home_tools = JSON.stringify({ list: ["bar", "daily", "sp", "mistakes", "board", "hire", "skill", "cert"] });
    const html = await home();
    expect(row(html)).toEqual(["Бар", "Задание дня", "Справочник", "Ошибки", "Рейтинг", "Допуск", "Сертификаты"]);
    expect(html).toContain("data-sos-disc");
    expect(html).toMatch(/data-tool-label=""[^>]*>Задание дня</);
    store.sa_home_tools = JSON.stringify({ list: [] });
    const only = await home();
    expect(row(only)).toEqual([]);
    expect(only).toContain("data-sos-disc");
  });
  it("новичок до первого урока — как было: только Справочник (и «Первая неделя» сезонному), свой список не мешает", async () => {
    store.sa_home_tools = JSON.stringify({ list: ["bar", "daily"] });
    const html = await home({ completed: {}, onOnboarding: noop });
    expect(row(html)).toEqual(["Справочник", "Первая неделя"]);
    expect(html).toContain("Остальные инструменты откроются после первого урока");
  });
  it("код: значки — ui/tool-icons.jsx; список — homeTools; главная слушает TOOLS_EVENT", () => {
    const rs = rd("ui/screens-roleselect.jsx");
    expect(rs).toContain('import { homeTools, TOOLS_EVENT } from "../lib/home-tools.js";');
    expect(rs).toContain('import { toolIcon } from "./tool-icons";');
    expect(rs).toContain("window.addEventListener(TOOLS_EVENT, on);");
    expect(rs).not.toMatch(/tiles\.push\(\{ key:"[a-z]+"[^\n]*\n\s*<svg/);
  });
  it("восемь на узком (320 px) не помещаются и при 26 px — ряд едет вбок, тени по краям; ничего не обрезано", () => {
    const rs = rd("ui/screens-roleselect.jsx");
    expect(rs).toContain("const slide = !labelsOn && toolsFit.w > 0 && n * (ring + 4) + Math.max(0, n - 1) * 2 > toolsFit.w + 1;");
    expect(rs).toContain('data-tools-slide={slide ? "on" : "off"} className={slide ? "sa-tilesrow sa-hscroll" : undefined}');   // v251: и пальцем
    expect(rs).toContain('overflowX: slide ? "auto" : "hidden", overflowY:"hidden",');
    expect(rs).toMatch(/toolsEdge === "start" \? "#000" : "transparent, #000 22px"/);
    expect(rs).toMatch(/toolsEdge === "end" \? "#000" : "#000 calc\(100% - 22px\), transparent"/);
    // ширина: 8 кружков 26 px с полями 2 + 2 и зазорами 2 — 254 px; на 320 ряду остаётся около 223
    expect(8 * (26 + 4) + 7 * 2).toBe(254);
  });
});

describe("v249 · «Инструменты на главной» во «Внешнем виде»", () => {
  it("шторка (v250: капсула пальцем, было — строки со стрелками): в капсуле по порядку, ниже — что можно добавить; счёт «из восьми»", async () => {
    const { AppearanceScreen } = await import("../ui/appearance.jsx");
    const html = R(h(AppearanceScreen, { ...all, toolsCtx: EMP, initialSheet: "tools" }));
    expect(html).toContain('data-appear="tools"');
    expect(html).toContain('role="dialog" aria-modal="true" aria-label="Инструменты"');
    expect(html).toContain("Тяни значок, чтобы переставить. Нажми, чтобы убрать.");
    expect([...html.matchAll(/data-cap-tool="([a-z]+)"/g)].map((m) => m[1])).toEqual(["sp", "menu", "bar", "gl", "cl"]);
    expect([...html.matchAll(/data-tool-add="([a-z]+)"/g)].map((m) => m[1])).toEqual(["skill", "cert", "daily", "mistakes", "board"]);
    expect(html).toContain('aria-label="Справочник, 1 из 5. Тяни, чтобы переставить, нажми, чтобы убрать"');
    expect(html).toContain('aria-label="Добавить: Допуск, что сдано наставнику"');
    expect(html).toContain("Справочник · Меню · Бар · Глоссарий · Чек-листы");
    expect(html).toContain('data-cap-sos="" aria-label="SOS, всегда на месте"');
    expect(html).toContain("В капсуле 5 из 8.");
    expect(R(h(AppearanceScreen, { ...all, toolsCtx: EMP }))).toContain('data-appear-row="tools" aria-label="Инструменты: Справочник, Меню, Бар, Глоссарий, Чек-листы"');
    expect(html).not.toContain("data-tools-reset");
    // примерка — капсула из списка: первый с подписью, ещё три, остальные числом
    expect(html).toContain('data-fit-tools="sp,menu,bar,gl,cl"');
    expect(html).toMatch(/data-fit-more="" style="[^"]*">\+1<\/span>/);
  });
  it("свой список: порядок, «как было»; руководителю — и его инструменты; кухне (нет toolsCtx) — карточки нет", async () => {
    const { AppearanceScreen } = await import("../ui/appearance.jsx");
    store.sa_home_tools = JSON.stringify({ list: ["daily", "sp"] });
    const html = R(h(AppearanceScreen, { ...all, toolsCtx: EMP, initialSheet: "tools" }));
    expect([...html.matchAll(/data-cap-tool="([a-z]+)"/g)].map((m) => m[1])).toEqual(["daily", "sp"]);
    expect([...html.matchAll(/data-tool-add="([a-z]+)"/g)].map((m) => m[1])[0]).toBe("menu");
    expect(html).toContain("data-tools-reset");
    expect(html).toContain('data-fit-tools="daily,sp"');
    expect(html).toMatch(/Задание дня<\/span><\/span>/);
    const bossHtml = R(h(AppearanceScreen, { ...all, toolsCtx: BOSS, initialSheet: "tools" }));
    for (const id of ["hire", "an", "ce", "ob"]) expect(bossHtml, id).toMatch(new RegExp('data-(cap-tool|tool-add)="' + id + '"'));
    expect(R(h(AppearanceScreen, { ...all, initialSheet: "tools" }))).not.toContain('data-appear="tools"');   // кухне — ни строки, ни шторки
    expect(R(h(AppearanceScreen, all))).not.toContain('data-appear-row="tools"');
  });
});

describe("v249 · стиль по расписанию (lib/auto-look.js)", () => {
  const SHIFTS = { 3: { off: false, from: 18, to: 2 }, 4: { off: false, from: 12, to: 20 }, 5: { off: true }, 6: { off: false, from: 16, to: 24 } };
  const shiftOf = (d) => (d.getMonth() === 11 ? SHIFTS[d.getDate()] || { off: true } : null);
  const at = (day, h, m = 0) => new Date(2026, 11, day, h, m);
  const ON = { ...AL.AUTO_DEFAULT, on: true };
  it("настройки: по умолчанию выключено, по графику, «Для чтения» на смене, «Ночь» вне; чужое — по умолчанию; одно время — нельзя", () => {
    expect(AL.AUTO_DEFAULT).toEqual({ on: false, mode: "shift", work: "read", rest: "night", from: "09:00", to: "22:00" });
    expect(AL.autoCfg()).toEqual(AL.AUTO_DEFAULT);
    expect(AL.autoCfg(() => JSON.stringify({ on: true, mode: "moon", work: "<x>", rest: "my:ab1", from: "25:00", to: "07:30" })))
      .toEqual({ on: true, mode: "shift", work: "read", rest: "my:ab1", from: "09:00", to: "07:30" });
    expect(AL.autoCfg(() => JSON.stringify({ from: "22:00", to: "22:00" })).to).toBe("09:00");
    expect(AL.hm("09:30")).toBe(570); expect(AL.hm("9:30")).toBeNull(); expect(AL.hmOf(570)).toBe("09:30");
  });
  it("записать: выключено и по умолчанию — ключа нет; событие App (он ставит стиль сразу)", () => {
    expect(AL.setAutoCfg({ ...ON, work: "my:u1" })).toMatchObject({ on: true, work: "my:u1" });
    expect(JSON.parse(store.sa_auto_look)).toMatchObject({ on: true, work: "my:u1" });
    expect(fired).toContain(AL.AUTO_EVENT);
    AL.setAutoCfg(AL.AUTO_DEFAULT);
    expect("sa_auto_look" in store).toBe(false);
  });
  it("по графику: на смене — с получаса до начала до конца; выходной — вне смены; смена через полночь", () => {
    expect(AL.slotAt(ON, at(4, 11, 0), shiftOf)).toMatchObject({ slot: "rest", by: "shift", since: at(4, 2).getTime(), until: at(4, 11, 30).getTime() });
    expect(AL.slotAt(ON, at(4, 11, 30), shiftOf)).toMatchObject({ slot: "work", since: at(4, 11, 30).getTime(), until: at(4, 20).getTime() });
    expect(AL.slotAt(ON, at(4, 20, 0), shiftOf)).toMatchObject({ slot: "rest", since: at(4, 20).getTime(), until: at(6, 15, 30).getTime() });
    expect(AL.slotAt(ON, at(5, 12), shiftOf).slot).toBe("rest");   // выходной
    expect(AL.slotAt(ON, at(4, 1, 0), shiftOf)).toMatchObject({ slot: "work", until: at(4, 2).getTime() });   // 3-го с 18 до 2 ночи
    expect(AL.slotAt(ON, at(6, 23, 59), shiftOf).slot).toBe("work");   // 16–24
  });
  it("графика на месяц нет — пока по времени; по времени — с from до to, через полночь тоже", () => {
    expect(AL.slotAt(ON, at(4, 12), () => null)).toMatchObject({ slot: "work", by: "time-fallback" });
    const T1 = { ...ON, mode: "time" };
    expect(AL.slotAt(T1, at(4, 8, 59)).slot).toBe("rest");
    expect(AL.slotAt(T1, at(4, 9, 0))).toMatchObject({ slot: "work", by: "time", until: at(4, 22).getTime() });
    expect(AL.slotAt(T1, at(4, 22, 0))).toMatchObject({ slot: "rest", until: at(5, 9).getTime() });
    const night = { ...ON, mode: "time", from: "22:00", to: "06:00" };
    expect(AL.slotAt(night, at(4, 23)).slot).toBe("work");
    expect(AL.slotAt(night, at(5, 5, 59)).slot).toBe("work");
    expect(AL.slotAt(night, at(5, 6)).slot).toBe("rest");
  });
  it("когда ставить: только на новом отрезке или с другим стилем; цвет, ждавший запуска, — при запуске; выключено — никогда", () => {
    const d1 = AL.autoDecide(ON, at(4, 13), shiftOf, null);
    expect(d1).toMatchObject({ key: "read", slot: "work", palOnly: false, inst: "work@" + at(4, 11, 30).getTime() });
    expect(AL.autoDecide(ON, at(4, 15), shiftOf, { inst: d1.inst, key: "read", pal: true })).toBeNull();   // правки руками до конца отрезка
    expect(AL.autoDecide({ ...ON, work: "sea" }, at(4, 15), shiftOf, { inst: d1.inst, key: "read", pal: true })).toMatchObject({ key: "sea" });
    expect(AL.autoDecide(ON, at(4, 15), shiftOf, { inst: d1.inst, key: "read", pal: false }, { boot: true })).toMatchObject({ palOnly: true });
    expect(AL.autoDecide(ON, at(4, 15), shiftOf, { inst: d1.inst, key: "read", pal: false })).toBeNull();
    expect(AL.autoDecide(ON, at(4, 21), shiftOf, { inst: d1.inst, key: "read", pal: true })).toMatchObject({ key: "night", slot: "rest" });
    expect(AL.autoDecide({ ...ON, on: false }, at(4, 13), shiftOf, null)).toBeNull();
  });
  it("слова: когда и строка «сейчас»", () => {
    const names = (k) => ({ read: "Для чтения", night: "Ночь" })[k];
    expect(AL.whenOf(at(4, 20).getTime(), at(4, 13))).toBe("20:00");
    expect(AL.whenOf(at(5, 9).getTime(), at(4, 23))).toBe("завтра в 09:00");
    expect(AL.whenOf(at(6, 15, 30).getTime(), at(4, 21))).toBe("06.12 в 15:30");
    expect(AL.autoStatus(ON, at(4, 13), shiftOf, names)).toBe("Сейчас «Для чтения»: на смене до 20:00, потом «Ночь».");
    expect(AL.autoStatus(ON, at(4, 11), shiftOf, names)).toBe("Сейчас «Ночь». На смене, с 11:30, будет «Для чтения».");
    expect(AL.autoStatus({ ...ON, mode: "time" }, at(4, 23), null, names)).toBe("Сейчас «Ночь» до завтра в 09:00, потом «Для чтения».");
    expect(AL.autoStatus(ON, at(4, 13), shiftOf, names)).not.toContain("—");
  });
});

describe("v249 · App: стиль по расписанию ставится сам", () => {
  const app = rd("App.jsx");
  it("при запуске, раз в полминуты, при возврате и по событию «Внешнего вида»; цвет посреди работы — нет", () => {
    expect(app).toContain('import { autoCfg, autoLast, writeAutoLast, autoDecide, AUTO_EVENT } from "./lib/auto-look.js";');
    expect(app).toContain('const t0 = setTimeout(() => run("boot"), 1500);');
    expect(app).toContain('const iv = setInterval(() => run("tick"), 30000);');
    expect(app).toContain('const onVis = () => { if (document.visibilityState === "visible") run("tick"); };');
    expect(app).toContain("window.addEventListener(AUTO_EVENT, onCfg);");
    expect(app).toContain("const d = autoDecide(cfg, new Date(), (dt) => myShiftOn(profile, dt), autoLast(), { boot: why === \"boot\" });");
    expect(app).toContain("const palDiff = to.palette != null && !samePalette(cur.palette, to.palette);");
    expect(app).toContain('const palOk = why !== "tick";');
    expect(app).toContain("if (!palOk && palDiff) delete to.palette;");
    // отметка «что ставили» и основа — до смены цвета (она перезапускает)
    const a = app.indexOf("writeAutoLast({ inst: d.inst, key: d.key, pal: palOk || !palDiff });"), b = app.indexOf("setStyleBase(d.key);"), c = app.indexOf("if (applyLook(cur, to, { setTheme: setThemeOf, toast: word, reopen:");
    expect(a > 0 && a < b && b < c).toBe(true);
    expect(app).toContain('const word = "По расписанию: «" + st.name + "»";');
    expect(app).toContain("shiftOf={profile ? (d) => myShiftOn(profile, d) : null}");
  });
});

describe("v249 · «Стиль по расписанию» во «Внешнем виде»", () => {
  it("выключено: переключатель и пример; включено: когда, два стиля, строка «сейчас»", async () => {
    const { AppearanceScreen } = await import("../ui/appearance.jsx");
    expect(R(h(AppearanceScreen, all))).toContain('data-appear-row="auto" aria-label="По расписанию: выключено"');   // v250: строка списка
    let html = R(h(AppearanceScreen, { ...all, initialSheet: "auto" }));   // v250: в шторке
    expect(html).toContain('data-appear="auto"');
    expect(html).toContain(">Стиль по расписанию</div>");
    expect(html).toContain('role="switch" aria-checked="false" aria-label="Менять стиль по расписанию"');
    expect(html).toContain("На смене один стиль, вне смены другой.");
    expect(html).toContain("Например, на смене «Для чтения», вечером «Ночь».");
    expect(html).not.toContain("data-auto-pick");
    store.sa_auto_look = JSON.stringify({ on: true, mode: "shift", work: "read", rest: "night" });
    expect(R(h(AppearanceScreen, all))).toContain('data-appear-row="auto" aria-label="По расписанию: на смене «Для чтения», потом «Ночь»"');
    html = R(h(AppearanceScreen, { ...all, shiftOf: () => null, initialSheet: "auto" }));
    expect(html).toContain('aria-checked="true" data-ql="Когда:shift" data-lens-btn="tab"');
    expect(html).toContain('data-auto-pick="work"');
    expect(html).toContain('data-auto-pick="rest"');
    expect(html).toMatch(/<optgroup label="Готовые стили">/);
    expect(html).toContain("Графика на этот месяц в телефоне нет, поэтому пока по времени: с 09:00 до 22:00.");
    html = R(h(AppearanceScreen, { ...all, shiftOf: () => ({ off: false, from: 12, to: 20 }), initialSheet: "auto" }));
    expect(html).toContain("«На смене» начинается за полчаса до смены и длится до её конца, по твоему графику.");
    html = R(h(AppearanceScreen, { ...all, shiftOf: () => null, initialSheet: "auto" }));
    expect(html).toMatch(/data-auto-status="" style="[^"]*">Сейчас «/);
    expect(html).toContain("Поправишь вид руками, правка продержится до следующей смены стиля.");
    // v250: строка — в конце списка разделов, перед спокойным режимом
    expect(html.indexOf('data-appear-row="home"')).toBeLessThan(html.indexOf('data-appear-row="auto"'));
  });
  it("по времени — два поля времени; свой стиль в списке; удалённый — просьба выбрать другой", async () => {
    const { AppearanceScreen } = await import("../ui/appearance.jsx");
    const MY = await import("../lib/my-styles.js");
    MY.writeMyStyles([MY.cleanStyle({ id: "u1", name: "Вечер", theme: "dark", text: "normal", palette: "gold", look: "frost", bg: "black" })]);
    store.sa_auto_look = JSON.stringify({ on: true, mode: "time", work: "my:u1", rest: "my:gone", from: "08:00", to: "23:00" });
    const html = R(h(AppearanceScreen, { ...all, initialSheet: "auto" }));
    expect(html).toContain('data-auto-time="from"');
    expect(html).toContain('value="08:00"');
    expect(html).toContain(">С 08:00 до 23:00</span>");
    expect(html).toMatch(/<optgroup label="Мои стили"><option value="my:u1" selected="">Вечер<\/option><\/optgroup>/);
    expect(html).toContain('<option value="" selected="">Стиль удалён: выбери другой</option>');
  });
  it("код: выключил — забываем, что ставили (включишь — встанет сразу)", () => {
    const src = rd("ui/appearance.jsx");
    expect(src).toContain("const changeAuto = (patch) => { vibrate(\"light\"); if (patch.on === false) writeAutoLast(null); setAuto(setAutoCfg({ ...auto, ...patch })); };");
  });
});

describe("v249 · профиль и демо", () => {
  it("в профиле: инструменты и расписание (что ставили — только в телефоне); сверка слышит их события", () => {
    expect(LS.LOOK_KEYS.slice(-3, -1)).toEqual(["sa_home_tools", "sa_auto_look"]);   // v265: за ними — детали вида
    expect(LS.LOOK_KEYS).not.toContain("sa_auto_last");
    const src = rd("lib/look-sync.js");
    expect(src).toContain("TOOLS_EVENT, AUTO_EVENT];");
    expect(src).toContain("window.dispatchEvent(new Event(TOOLS_EVENT));");
  });
  it("демо: капсула и расписание переживают смену человека", () => {
    expect(rd("tools/claude/demo-app/boot.js")).toContain('keep.add("sa_home_tools"); keep.add("sa_auto_look"); keep.add("sa_auto_last");');
  });
});
