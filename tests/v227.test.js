// v227 (Доп. 553): график собирается одной кнопкой. Владелец (30.11): «у менеджеров и хостес четко 2/2, а из-за того, что
// я поставил нерабочие дни (31 декабря и 1 января), поломался смысл»; «если ты выбираешь день, с которого ресторан
// работает с 16:00… он автоматически ставит гастроужин»; «график не учитывает новогодние праздники… Рождество и старый
// Новый год»; «генератор заполняет смены остальным, даже когда заполняешь конкретную должность, и ставит всем утро или
// вечер». И следом: «2/2 должно продолжаться, даже если ресторан не работает».
// 2/2 по календарю сквозь закрытые дни и смены особого дня — lib/schedule-gen.js, lib/schedule-days.js; праздники — там
// же и в ui/schedule.jsx, на сервере — этап 77 (tools/claude/sql/test77.sh). В браузере: tools/claude/e2e-v227.mjs.
import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { generateSchedule } from "../lib/schedule-gen.js";
import { dayLevel, dayNeed, dayHours, coreShifts, shiftMatches, dayVariantSpec, dayMainShift, variantLetter, withDayShifts, baseShiftOf } from "../lib/schedule-days.js";
import { hourPlan } from "../lib/schedule-hours.js";
import { inMonth } from "../lib/schedule-sync.js";

const rd = (f) => readFileSync(f, "utf8");

// Заведение владельца, как в базе 30.11: «День» 11–24, «Утро» 11–17, «Вечер» 17–24, «Гастроужин» 16–24 (авто), 2 января
// работаем с 16. Должности на 2/2 — менеджеры и хостес.
const SHIFTS = [{ k: "У", name: "Утро", from: 11, to: 17 }, { k: "Д", name: "День", from: 11, to: 24 }, { k: "В", name: "Вечер", from: 17, to: 24 },
  { k: "Г", name: "Гастроужин ", from: 16, to: 24 }];
const CFG = {
  hours: Array.from({ length: 7 }, () => [11, 24]), shifts: SHIFTS, dayShift: "Д",
  need: { 1: { manager: 1, host: 1, waiter: 3 }, 2: { manager: 1, host: 1, waiter: 3 }, 3: { manager: 1, host: 1, waiter: 4 } },
  split: { manager: { "Д": 1 }, host: { "Д": 1 }, waiter: { 1: { "Д": 3 }, 3: { "В": 1, "Д": 3 } } },
  rules: { peakDows: [4, 5], highDows: [], closedDows: [], maxRow: 4, minOff: 2, minRest: 11, holidayPeak: true, normMode: "floor", needMode: "levels" },
  posRules: { manager: { pattern: "2x2" }, host: { pattern: "2x2" }, waiter: { pattern: "even" } },
  dates: { "2027-01-02": { hours: [16, 24] } },
  staff: [{ id: 2, name: "Лучко", pos: "manager", norm: 195 }, { id: 3, name: "Старостина", pos: "manager", norm: 195 },
    { id: 25, name: "Финько", pos: "host", norm: 195 }, { id: 28, name: "Ангелова", pos: "host", norm: 195 },
    ...[10, 11, 14, 17, 19].map((id) => ({ id, name: "Официант " + id, pos: "waiter", norm: 195 }))],
};
const Y = 2027, DAYS = 31, mkey = "2027-01";
const dow = (d) => (new Date(Y, 0, d).getDay() + 6) % 7;
const HOL = { "01-01": 1, "01-02": 1, "01-03": 1, "01-04": 1, "01-05": 1, "01-06": 1, "01-07": 1, "01-08": 1, "01-13": 1 };
const ctxOf = (cfg, days = { 1: { closed: true } }) => ({ rules: cfg.rules, days, dates: cfg.dates || {}, iso: (d) => `2027-01-${String(d).padStart(2, "0")}`, dow,
  holName: (d) => HOL["01-" + String(d).padStart(2, "0")], levels: 2 });
// декабрь 2026 у тех, кто ходит 2/2, как в базе: 31-е закрыто, у Старостиной и Финько по ритму это рабочий день
const dec = (on) => Array.from({ length: 31 }, (_, i) => (i + 1 === 31 ? "" : on(i + 1) ? "Д" : ""));
const TAIL = { 2: dec((d) => (d - 1) % 4 < 2), 3: dec((d) => (d - 1) % 4 >= 2), 25: dec((d) => d % 4 >= 2), 28: dec((d) => d % 4 < 2) };
const CLOSED = Array.from({ length: 31 }, (_, i) => i === 30);
const gen = (cfg = CFG, extra = {}) => {
  const x = ctxOf(cfg, extra.days);
  return generateSchedule({ cfg, DAYS, dow, lvlOf: (d) => dayLevel(x, d), needOf: (d) => dayNeed(x, cfg, d), openHoursOf: (d) => dayHours(x, d),
    plan: {}, locks: {}, POS: [{ id: "manager" }, { id: "host" }, { id: "waiter" }], mkey, prevTail: TAIL, prevClosed: CLOSED, restarts: 4, seed: 7, ...extra });
};
const row = (res, id) => Array.from({ length: DAYS }, (_, i) => res.plan[id][i + 1] || "·").join("");
const daysOf = (res, id, n = 12) => Array.from({ length: n }, (_, i) => i + 1).filter((d) => res.plan[id][d]);

describe("v227 · версия и журнал", () => {
  it("сборка v227, Дополнение 553 со словами владельца, строки не длиннее 120", () => {
    const n = Number(/· сборка v(\d+)/.exec(rd("ui/menu-trainer.jsx"))[1]);
    const max = Math.max(...readdirSync("tests").map((f) => { const m = /^v(\d+)\.test\.js$/.exec(f); return m ? Number(m[1]) : 0; }));
    expect(n).toBe(max);
    expect(max).toBeGreaterThanOrEqual(227);
    const c = rd("CHANGES.md"), part = c.slice(c.indexOf("# Дополнение 553"));
    expect(part).toMatch(/^# Дополнение 553 — .*\(v227\)/);
    for (const w of ["поломался смысл", "ставит, почему-то, гастроужин", "Рождество и старый", "ставит всем утро", "e2e-v227.mjs", "этап 77"]) expect(part, w).toContain(w);
    for (const line of part.split("\n")) expect(line.length, line).toBeLessThanOrEqual(120);
    expect(rd("tools/claude/README.md")).toContain("e2e-v227.mjs");
    expect(rd("tools/claude/README.md")).toContain("test77.sh");
  });
});

describe("v227 · 2/2 по календарю сквозь закрытые дни", () => {
  it("31 декабря закрыто — менеджеры и хостес продолжают ритм: Старостина 4–5, 8–9, Лучко 2–3, 6–7; дня без менеджера нет", () => {
    const res = gen();
    expect(daysOf(res, 3)).toEqual([4, 5, 8, 9, 12]);          // 31-го и 1-го — её пара, оба дня закрыты: дальше 2 выходных
    expect(daysOf(res, 2)).toEqual([2, 3, 6, 7, 10, 11]);
    expect(daysOf(res, 25)).toEqual([3, 4, 7, 8, 11, 12]);      // Финько: 31-е по ритму рабочее — 1–2 отдыхает
    expect(daysOf(res, 28)).toEqual([2, 5, 6, 9, 10]);          // Ангелова: 1-е закрыто, 2-е — её
    for (let d = 2; d <= DAYS; d++) {
      expect([2, 3].filter((id) => res.plan[id][d]).length, "менеджер " + d).toBe(1);
      expect([25, 28].filter((id) => res.plan[id][d]).length, "хостес " + d).toBe(1);
    }
  });
  it("ритм ищется по всему месяцу: и без пометки закрытого дня одно пустое 31-е ритм не сбивает", () => {
    expect(daysOf(gen(CFG, { prevClosed: [] }), 3)).toEqual([4, 5, 8, 9, 12]);
  });
  it("хвост в неделю (как раньше) с пометкой закрытого 31-го — тот же ритм", () => {
    const week = Object.fromEntries(Object.entries(TAIL).map(([id, a]) => [id, a.slice(24)]));
    const res = gen(CFG, { prevTail: week, prevClosed: CLOSED.slice(24) });
    expect(daysOf(res, 3)).toEqual([4, 5, 8, 9, 12]);
    expect(daysOf(res, 25)).toEqual([3, 4, 7, 8, 11, 12]);
  });
  it("закреплённые дни этого месяца — закон: ритм от них, а не от хвоста", () => {
    const res = gen(CFG, { plan: { 3: { 6: "Д", 7: "Д" } }, locks: { 3: { 6: true, 7: true } } });
    expect(daysOf(res, 3)).toEqual(expect.arrayContaining([6, 7]));
    expect(daysOf(res, 3).every((d) => [2, 3, 6, 7, 10, 11].includes(d)), daysOf(res, 3).join()).toBe(true);   // не 4–5 и 8–9 из хвоста
  });
  it("ритм не виден (раньше «поровну», новенький) — человек встаёт туда, где людей не хватает: у коллег 2/2 не сбивается", () => {
    const cfg = { ...CFG, posRules: { ...CFG.posRules, waiter: { pattern: "2x2" } } };
    const tail = { ...TAIL, 10: dec((d) => d % 3 !== 0), 11: dec((d) => d % 5 < 3), 14: dec((d) => d % 2 === 0) };
    const res = gen(cfg, { prevTail: tail });
    const ids = [10, 11, 14, 17, 19];
    const per = Array.from({ length: 28 }, (_, i) => ids.filter((id) => res.plan[id][i + 2]).length);
    expect(Math.min(...per)).toBeGreaterThanOrEqual(2);       // раньше бывали дни с одним официантом и дни с тремя
    expect(Math.max(...per) - Math.min(...per)).toBeLessThanOrEqual(1);
  });
  it("никто в должности не виден в хвосте — как раньше: смещения поровну по порядку", () => {
    const res = gen(CFG, { prevTail: {} });
    for (let d = 2; d <= DAYS; d++) expect([2, 3].filter((id) => res.plan[id][d]).length, "менеджер " + d).toBe(1);
  });
});

describe("v227 · смена особого дня вместо «Гастроужина»", () => {
  it("основные буквы дня: основная, разбивка и вечернее усиление", () => {
    expect([...coreShifts(CFG)].sort()).toEqual(["В", "Д"]);
    expect([...coreShifts({ dayShift: "Д", split: { waiter: { "Д": 5, "В": 1 } }, evening: { shift: "У", count: 1 } })].sort()).toEqual(["В", "Д", "У"]);
    expect(baseShiftOf(CFG).k).toBe("Д");
  });
  it("подходит ли основная под часы даты целиком", () => {
    const D = SHIFTS[1];
    expect(shiftMatches([16, 24], D, [11, 24])).toBe(false);   // приходит раньше чем за час
    expect(shiftMatches([11, 18], D, [11, 24])).toBe(false);   // уходит на 6 часов позже закрытия
    expect(shiftMatches([11, 26], D, [11, 24])).toBe(true);    // открыты дольше — основная та же
    expect(shiftMatches([10, 24], D, [11, 24])).toBe(true);
  });
  it("часы и имя смены особого дня", () => {
    const D = SHIFTS[1];
    expect(dayVariantSpec(D, [16, 24], [11, 24])).toEqual({ from: 16, to: 24, of: "Д", name: "День с 16" });
    expect(dayVariantSpec(D, [11, 18], [11, 24])).toEqual({ from: 11, to: 18, of: "Д", name: "День до 18" });
    expect(dayVariantSpec({ k: "Д", name: "День", from: 10, to: 25 }, [16, 22], [11, 24])).toEqual({ from: 15, to: 23, of: "Д", name: "День 15–23" });
    expect(dayVariantSpec(D, [16, 24], null)).toEqual({ from: 16, to: 24, of: "Д", name: "День с 16" });   // обычных часов не знаем
  });
  it("основная смена 2 января: «Гастроужин» сам не ставится — нужна «День с 16»; есть в настройках — она; свой выбор даты — главнее", () => {
    expect(dayMainShift(CFG, [16, 24], [11, 24])).toEqual({ want: { from: 16, to: 24, of: "Д", name: "День с 16" } });
    const withV = { ...CFG, shifts: [...SHIFTS, { k: "16", name: "День с 16", from: 16, to: 24, of: "Д" }] };
    expect(dayMainShift(withV, [16, 24], [11, 24])).toEqual({ k: "16" });
    expect(dayMainShift(withV, [16, 24], [11, 24], "Г")).toEqual({ k: "Г" });
    expect(dayMainShift(withV, [16, 24], [11, 24], "У")).toEqual({ k: "16" });   // «Утро» с 11 в день с 16 не подходит — выбор не в счёт
    expect(dayMainShift(withV, null, [11, 24])).toEqual({ k: "Д" });
    const manual = { ...CFG, shifts: [...SHIFTS, { k: "16", name: "День с 16", from: 16, to: 24, of: "Д", extra: 1 }] };
    expect(dayMainShift(manual, [16, 24], [11, 24])).toEqual({ k: null });       // помечена «вручную» — человек решил сам
  });
  it("заготовка заведения: «Вечер» 16–24 из разбивки встречает открытие в 16 — новая смена не нужна", () => {
    const c = { shifts: [{ k: "У", name: "Утро", from: 10, to: 18 }, { k: "Д", name: "День", from: 12, to: 20 }, { k: "В", name: "Вечер", from: 16, to: 24 }],
      dayShift: "Д", split: { waiter: { "Д": 5, "В": 1 } } };
    expect(dayMainShift(c, [16, 24], [12, 24])).toEqual({ k: "В" });
  });
  it("буква — час прихода, занята — основная с цифрой; добавить один раз", () => {
    expect(variantLetter(SHIFTS, 16)).toBe("16");
    expect(variantLetter([...SHIFTS, { k: "16", name: "x", from: 16, to: 26 }], 16)).toBe("У1");
    const x = withDayShifts(CFG, [{ hours: [16, 24], weekHours: [11, 24] }, { hours: [16, 24], weekHours: [11, 24] }]);
    expect(x.added).toEqual([{ k: "16", name: "День с 16", from: 16, to: 24, of: "Д" }]);
    expect(x.cfg.shifts.length).toBe(SHIFTS.length + 1);
    expect(CFG.shifts.length).toBe(SHIFTS.length);                              // исходные настройки не тронуты
    expect(withDayShifts(x.cfg, [{ hours: [16, 24], weekHours: [11, 24] }]).added).toEqual([]);
    expect(withDayShifts(CFG, [{ hours: [16, 24], weekHours: [11, 24], pick: "Г" }]).added).toEqual([]);
  });
  it("генератор: 2 января все в «День с 16», официанты — «Вечер» по разбивке и «День с 16»; «Гастроужина» нет нигде", () => {
    const cfg = withDayShifts(CFG, [{ hours: [16, 24], weekHours: [11, 24] }]).cfg;
    const res = gen(cfg);
    const on2 = Object.values(res.plan).map((r) => r[2] || "").filter(Boolean);
    expect(on2.length).toBeGreaterThan(3);
    expect(on2.every((k) => k === "16" || k === "В")).toBe(true);
    expect(Object.values(res.plan).some((r) => Object.values(r).includes("Г"))).toBe(false);
    for (let d = 3; d <= DAYS; d++) for (const r of Object.values(res.plan)) expect(r[d] === "16", "день " + d).toBe(false);   // в обычный день — никогда
    expect(res.whyNot(res.plan, cfg.staff[4], 5, "16")).toBe("это смена особого дня, её ставим только в дни со своими часами");
  });
  it("своя смена даты «Гастроужин» — генератор ставит её", () => {
    const cfg = { ...CFG, dates: { "2027-01-02": { hours: [16, 24], shift: "Г" } } };
    const x = ctxOf(cfg);
    const res = generateSchedule({ cfg, DAYS, dow, lvlOf: (d) => dayLevel(x, d), needOf: (d) => dayNeed(x, cfg, d), openHoursOf: (d) => dayHours(x, d),
      dayShiftOf: (d) => ((cfg.dates[`2027-01-${String(d).padStart(2, "0")}`] || {}).shift || ""), plan: {}, locks: {}, POS: [{ id: "manager" }, { id: "host" }, { id: "waiter" }],
      mkey, prevTail: TAIL, prevClosed: CLOSED, restarts: 2, seed: 7 });
    expect(res.plan[2][2]).toBe("Г");
  });
  it("смены особого дня в настройках нет — как раньше: самая длинная из подходящих (обратная совместимость)", () => {
    const res = gen();
    expect(res.plan[2][2]).toBe("Г");
  });
  it("«Часы пик» знают основную смену дня: в день с 16 — «День с 16», а не «Гастроужин»", () => {
    const cfg = { ...withDayShifts(CFG, [{ hours: [16, 24], weekHours: [11, 24] }]).cfg, hourNeed: { manager: [{ from: 16, to: 20, n: 1 }] } };
    const hp = hourPlan(ctxOf(cfg), cfg, 2);
    expect(Object.keys(hp.manager.by)).toEqual(["16"]);
  });
});

describe("v227 · «Заполнить: должность» не трогает остальных", () => {
  it("только менеджеры: остальным — ни одной смены, недобор считается только по менеджерам", () => {
    const res = gen(CFG, { onlyIds: new Set(["2", "3"]) });
    for (const s of CFG.staff) if (s.pos !== "manager") expect(row(res, s.id), s.name).toBe("·".repeat(DAYS));
    expect(res.shortage).toBe(0);
  });
  it("запасная смена — по убыванию длины и только тем, кого можно ставить: «Утро» не раздаётся всем подряд", () => {
    const src = rd("lib/schedule-gen.js");
    expect(src).toContain("for (const alt of auto.filter(x => x.k !== sl.k && usableOn(d, x)).sort((a, b) => len(b) - len(a))) {\n              s = pickFair(pm, staff.filter(x => canAssign(x) && x.pos === sl.pos && canPlace(pm, x, d, alt.k)), d, alt.k);");
    expect(src).toContain("if (onlyIds && !staff.some(s => s.pos === pos && canAssign(s))) return;");
  });
});

describe("v227 · праздники", () => {
  it("по дням недели праздник не в пиковый день недели — как самый загруженный день недели; по типу дня — пик, как было", () => {
    const cfg = { ...CFG, rules: { ...CFG.rules, needMode: "dows" }, needDow: { manager: [1, 1, 1, 1, 1, 1, 1], waiter: [3, 3, 3, 3, 4, 5, 3] } };
    const x = ctxOf(cfg);
    expect(dayNeed(x, cfg, 5)).toEqual({ manager: 1, waiter: 5 });             // 5 января, вторник — праздник
    expect(dayNeed(x, cfg, 12)).toEqual({ manager: 1, waiter: 3 });            // 12-е, обычный вторник
    expect(dayNeed(x, cfg, 13)).toEqual({ manager: 1, waiter: 5 });            // Старый Новый год
    expect(dayNeed(x, cfg, 8)).toEqual({ manager: 1, waiter: 4 });             // праздник в пятницу — число пятницы
    expect(dayNeed(ctxOf(CFG), CFG, 5)).toEqual({ manager: 1, host: 1, waiter: 4 });
    const off = { ...cfg, rules: { ...cfg.rules, holidayPeak: false } };
    expect(dayNeed(ctxOf(off), off, 5)).toEqual({ manager: 1, waiter: 3 });
  });
  it("экран: Старый Новый год — как праздник, в норму часов не идёт; подсказка со списком", () => {
    const S = rd("ui/schedule.jsx");
    expect(S).toContain('const BUSY_DAYS = { "01-13":"Старый Новый год" };');
    expect(S).toContain("const dayHoliday = (mmdd) => HOLIDAYS[mmdd] || BUSY_DAYS[mmdd] || \"\";");
    expect(S).toContain("const w = dow(d), hol = !!offHol(d);");
    expect(S).toContain("dow: () => isoDow(iso), holName: () => dayHoliday(iso.slice(5)), levels });");
    expect(S).toContain('<div data-holidays="" style={hintStyle}>График знает праздники сам: 1–8 января с Рождеством, Старый Новый год 13 января,');
    expect(rd("supabase/supabase-stage77-holidays.sql")).toContain("'01-08', '01-13', '02-23'");
    expect(rd("tools/claude/demo-app/fake-server.js")).toContain('"01-08", "01-13", "02-23", "03-08", "05-01", "05-09", "06-12", "11-04"];   // v227 (этап 77)');
  });
});

describe("v227 · экран графика (ui/schedule.jsx)", () => {
  const S = rd("ui/schedule.jsx");
  it("всем семи вызовам генератора — закрытые дни хвоста и своя смена даты; хвост — весь прошлый месяц", () => {
    expect(S.split("prevTail, prevClosed, dayShiftOf: dateShiftOf, freezeBefore").length - 1).toBe(7);
    expect(S).toContain("for (let d = 1; d <= pdays; d++) arr.push((ds || {})[d] || \"\");");
    expect(S).toContain("for (let d = 1; d <= pdays; d++) { let c0 = false; try { c0 = isClosed(pctx, d); } catch (e8) {} closedP.push(c0); }");
    expect(S).toContain("setPrevTail(tail); setPrevClosed(closedP);");
  });
  it("автосборка и «Заполнить» ждут хвост прошлого месяца; без сети — не ждут", () => {
    expect(S).toContain("if (!tailReady) return;                                  // v227");
    expect(S).toContain("}, [state, isAdmin, mkey, cfg, staff.length, plan, dirty, tailReady]);");
    expect(S).toContain("if (!tailReady) { pendingGen.current = { scope: scopePos }; setMsg(\"Секунду: смотрю конец прошлого месяца\"); return; }");
    expect(S).toContain("setState(\"ok\"); setTailReady(true);   // v227: без сети хвоста не будет");
  });
  it("смены особого дня — в настройки перед «Заполнить» и при сохранении даты; в выборе основной и в разбивке их нет", () => {
    expect(S).toContain("const res = generateSchedule({ cfg: cfgForGen(), DAYS,");
    expect(S).toContain("const cfg2 = { ...cfgForGen(), staff: staff.filter(x => String(x.id) !== String(staffId)) };");
    expect(S).toContain("if (o.hours && !o.closed) withDayShifts(c, [{ hours: o.hours, weekHours: c.hours?.[isoDow(de.iso)], pick: o.shift || \"\" }])");
    expect(S).toContain("{(cfg.shifts || []).filter(x => !x.extra && !x.of).map(sh => (   // v227");
    expect(S).toContain("const letters = (cfg.shifts || []).filter(x => !x.extra && !x.of);");
    expect(S).toContain('<div data-date-shift="" role="radiogroup" aria-label="Смена в этот день"');
    expect(S).toContain("if (i >= 0 && list[i].of) { const j = list.findIndex(x => x.k === list[i].of && !x.of); if (j >= 0) i = j; }");
  });
  it("«В штате с месяца» — выбор месяца; время в поле не отсекает человека", () => {
    expect(S).toContain('<input type="month" data-staff-since={sf.id} data-lens-field=""');
    const st = { since: "10:00", till: "" };
    expect(inMonth(st, "2027-01")).toBe(true);
    expect(inMonth({ since: "20:00" }, "2027-01")).toBe(true);                 // раньше «20:00» было «позже» любого месяца
    expect(inMonth({ since: "2027-02" }, "2027-01")).toBe(false);
    const res = gen({ ...CFG, staff: CFG.staff.map((s) => (s.pos === "manager" ? { ...s, since: "20:00" } : s)) }, { onlyIds: new Set(["2", "3"]) });
    expect(daysOf(res, 3).length).toBeGreaterThan(0);
  });
  it("итог «Заполнить» объясняет дыры от 2/2: людей меньше, чем просит потребность", () => {
    expect(S).toContain("out.push(`${posName(pos)}: по 2/2 выходит ${got} в день, а нужно ${lo === hi ? lo : lo + \"–\" + hi}`);");
    expect(S).toContain("const capNote = res.shortage ? capacityNote(scope) : \"\";");
  });
});
