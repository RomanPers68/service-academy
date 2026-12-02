// v231 (Доп. 557): одно сообщение в день по графику, следующий урок в боте, «Дальше» с минутами и концом раздела, журнал
// сбоев без обрывов в свёрнутом приложении, confirm_skill с проверкой входа. Разбор 01.12 по данным заведения: учатся
// залпом, разминок 4 на 179 напоминаний, вопрос дня в 12:00 — в первый час обеда. Владелец: «Обучение, визуал, техника.
// Все три подходят».
import { describe, it, expect } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync, readdirSync } from "node:fs";
import { nextStep, nextSummary, finishText, finishShort, cleanStepTitle, stepKind } from "../lib/next-step.js";
import { estMins, fmtMins } from "../lib/lesson-mins.js";
import { learningSnapshot, nextSnap } from "../lib/learning-sync.js";
import { prefRows, qdayOwn } from "../ui/day-cards.jsx";
import { logFault, readFaults, pageAway, markShown, FAULT_KEY, FAULT_BG_MS, _resetFaultLog } from "../lib/fault-log.js";
import { StepDots } from "../ui/now-hero.jsx";

const rd = (f) => readFileSync(f, "utf8");
const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };

const MODS = [
  { id: "m0", title: "Первый день", lessons: [
    { id: "a1", type: "lesson", title: "Урок: нормально бояться", content: "x".repeat(1800) },
    { id: "a2", type: "lesson", title: "Первые шаги", content: "x".repeat(900) },
    { id: "a3", type: "practice", title: "Практика: зал", situations: [{}, {}] },
    { id: "a4", type: "quiz", title: "Тест: первый день", questions: [{}, {}, {}] },
    { id: "a5", type: "result", title: "Итог" },
  ] },
  { id: "m1", title: "Мышление", lessons: [
    { id: "b1", type: "lesson", title: "Три принципа", content: "x".repeat(2700) },
    { id: "b2", type: "quiz", title: "Тест: мышление", questions: [{}] },
  ] },
];

describe("v231 · версия и журнал", () => {
  it("сборка v231, Дополнение 557 со словами владельца, строки не длиннее 120", () => {
    // видимая сборка — последняя версия с тестом (как в v230): следующая версия поднимет её, этот тест не сломается
    const n = Number(/· сборка v(\d+)/.exec(rd("ui/menu-trainer.jsx"))[1]);
    const max = Math.max(...readdirSync("tests").map((f) => { const m = /^v(\d+)\.test\.js$/.exec(f); return m ? Number(m[1]) : 0; }));
    expect(n).toBe(max);
    expect(n).toBeGreaterThanOrEqual(231);
    const c = rd("CHANGES.md"), part = c.slice(c.indexOf("# Дополнение 557"));
    expect(part).toMatch(/^# Дополнение 557 — .*\(v231\)/);
    for (const w of ["Все три подходят", "179", "12:00", "этап 81", "Продолжить урок", "confirm_skill"]) expect(part, w).toContain(w);
    const own = part.slice(0, part.indexOf("\n# Дополнение", 10) > 0 ? part.indexOf("\n# Дополнение", 10) : part.length);
    for (const line of own.split("\n")) expect(line.length, line).toBeLessThanOrEqual(120);
  });
});

describe("v231 · следующий шаг трека (lib/next-step.js)", () => {
  it("первый непройденный шаг, сколько до конца раздела, итог раздела шагом не считается", () => {
    const s = nextStep(MODS, { a1: true }, {});
    expect(s.lesson.id).toBe("a2");
    expect([s.left, s.done, s.total, s.first]).toEqual([3, 1, 4, false]);
    expect(nextStep(MODS, {}, {}).first).toBe(true);
    // тест считается сданным по quizDone, а не по completed
    const t = nextStep(MODS, { a1: true, a2: true, a3: true, a4: true }, {});
    expect(t.lesson.id).toBe("a4");
    expect(t.left).toBe(1);
    expect(nextStep(MODS, { a1: true, a2: true, a3: true }, { a4: true }).lesson.id).toBe("b1");
    expect(nextStep(MODS, { a1: true, a2: true, a3: true, b1: true }, { a4: true, b2: true })).toBeNull();
  });
  it("тот же шаг, что «Дальше» на главной (nextLessonOf)", () => {
    const home = rd("ui/screens-roleselect.jsx");
    expect(home).toContain("const ns = next ? nextStep(mods, completed, quizDone) : null;");
    expect(home).toContain('import { nextStep, finishText, finishShort } from "../lib/next-step";');
  });
  it("слова: конец раздела, вид шага, название без приставки", () => {
    expect(finishText(1)).toBe("последний шаг раздела");
    expect(finishText(2)).toBe("до конца раздела 2 шага");
    expect(finishText(5)).toBe("до конца раздела 5 шагов");
    expect(finishText(21)).toBe("до конца раздела 21 шаг");
    expect(finishText(0)).toBe("");
    expect(finishShort(1)).toBe("последний шаг");
    expect(finishShort(3)).toBe("ещё 3 шага");
    expect(finishShort(7)).toBe("ещё 7 шагов");
    expect(stepKind(MODS[0].lessons[2])).toBe("practice");
    expect(stepKind(MODS[0].lessons[3])).toBe("quiz");
    expect(stepKind(MODS[0].lessons[0])).toBe("lesson");
    expect(cleanStepTitle("Урок: нормально бояться")).toBe("Нормально бояться");
    expect(cleanStepTitle("тест · итог")).toBe("Итог");
  });
  it("копия для сервера: короткие поля, пройдено всё — done, уроков нет — null", () => {
    expect(nextSummary(MODS, { a1: true }, {})).toEqual({ id: "a2", t: "Первые шаги", k: "lesson", m: 1, left: 3, first: false });
    expect(nextSummary(MODS, {}, {})).toMatchObject({ id: "a1", t: "Нормально бояться", m: 2, first: true });
    expect(nextSummary(MODS, { a1: true, a2: true, a3: true, b1: true }, { a4: true, b2: true })).toEqual({ done: true });
    expect(nextSummary([], {}, {})).toBeNull();
    expect(nextSummary([{ id: "x", lessons: [{ id: "bad id!", type: "lesson", title: "Т" }] }], {}, {})).toBeNull();
  });
  it("минуты — прежняя формула, только в lib (экран урока отдаёт её под старыми именами)", () => {
    expect(estMins({ content: "x".repeat(900) })).toBe(1);
    expect(estMins({ content: "x".repeat(2700), questions: [{}, {}] })).toBe(4);
    expect(estMins({})).toBe(1);
    expect(fmtMins(45)).toBe("45 мин");
    expect(fmtMins(130)).toBe("2 ч 10 мин");
    expect(fmtMins(120)).toBe("2 ч");
    const sl = rd("ui/screens-learning.jsx");
    expect(sl).toContain("export const _estMins = estMins;");
    expect(sl).toContain("export const _fmtMins = fmtMins;");
    expect(rd("ui/screens-roleselect.jsx")).not.toContain('from "./screens-learning"');
  });
});

describe("v231 · копия на сервер: поле next", () => {
  it("nextSnap — только известные поля и разумные пределы", () => {
    expect(nextSnap({ id: "s1-2", t: "  3 главных\nпринципа ", k: "lesson", m: 2, left: 3, first: false, evil: "<x>" }))
      .toEqual({ id: "s1-2", t: "3 главных принципа", k: "lesson", m: 2, left: 3, first: false });
    expect(nextSnap({ done: true, id: "x" })).toEqual({ done: true });
    expect(nextSnap({ id: "a b", t: "т" })).toBeNull();
    expect(nextSnap({ id: "a1", t: "" })).toBeNull();
    expect(nextSnap({ id: "a1", t: "т", k: "spam", m: 999, left: -4 })).toEqual({ id: "a1", t: "т", k: "lesson", first: false, m: 60, left: 0 });
    expect(nextSnap(null)).toBeNull();
    expect(nextSnap([1])).toBeNull();
  });
  it("learningSnapshot кладёт next из sa_next<uk>; нет — поля нет", () => {
    const st = mem();
    expect(learningSnapshot("_А_Б", { name: "А", surname: "Б" }, st).next).toBeUndefined();
    st.setItem("sa_next_А_Б", JSON.stringify({ id: "a2", t: "Первые шаги", k: "lesson", m: 1, left: 3, first: false }));
    expect(learningSnapshot("_А_Б", { name: "А", surname: "Б" }, st).next).toEqual({ id: "a2", t: "Первые шаги", k: "lesson", first: false, m: 1, left: 3 });
  });
  it("App пишет следующий шаг и зовёт отправку копии", () => {
    const app = rd("App.jsx");
    expect(app).toContain("const sum = nextSummary(nextTrackMods, completed, quizDone);");
    expect(app).toContain('localStorage.setItem("sa_next" + ukP, sig)');
    expect(app).toContain("countable([...modules, ...(customByRole[role] || [])])");
  });
});

describe("v231 · «Дальше» на главной: минуты и конец раздела", () => {
  it("строка «Дальше» — вторая строчка с минутами, точки раздела, диктору словами", () => {
    const home = rd("ui/screens-roleselect.jsx");
    expect(home).toContain('sub: _estMins(next.lesson) + " мин" + (ns && !ns.first && ns.left ? " · " + finishShort(ns.left) : "")');
    // v233 (Доп. 559): у точек ещё и раздел (id) — чтобы новая точка загоралась на глазах только в своём разделе
    expect(home).toMatch(/dots: ns && !ns\.first \? \{ done: ns\.done, total: ns\.total(, id: [^}]+)? \} : null/);
    expect(home).toContain('aria: "Дальше: " + nextTitle');
    // карточка трека (обычный день): вместо числа вопросов — конец раздела
    expect(home).toContain("fin || null,");
  });
  it("точки раздела: пройденные залиты, оставшиеся пустые; меньше двух шагов — точек нет", () => {
    const h = renderToStaticMarkup(React.createElement(StepDots, { done: 2, total: 5, color: "#D9B87C", empty: "#555" }));
    expect(h).toContain('data-step-dots="2/5"');
    expect((h.match(/border-radius:50%/g) || []).length).toBe(5);
    expect((h.match(/background:#D9B87C/g) || []).length).toBe(2);
    expect(renderToStaticMarkup(React.createElement(StepDots, { done: 0, total: 1 }))).toBe("");
    expect(renderToStaticMarkup(React.createElement(StepDots, { done: 30, total: 40, color: "#fff" }))).toContain('data-step-dots="12/12"');
  });
});

describe("v231 · «Что присылать в Telegram»: вопрос дня", () => {
  const P = { qday: true, qday_hour: 12, qday_hour_default: 12, qday_hour_mine: null };
  it("с этапом 81 и часом заведения — в день смены с напоминанием, в выходной в свой час", () => {
    expect(prefRows({ ...P, qday_ride: true }).find((r) => r[0] === "qday")[2])
      .toBe("в день смены вместе с напоминанием за час до неё, в выходной в 12:00. Ответ кнопкой прямо в сообщении: из твоих ошибок и пройденных тем");
  });
  it("свой час — каждый день в него; без этапа 81 — прежняя подпись", () => {
    expect(prefRows({ ...P, qday_ride: true, qday_hour: 18, qday_hour_mine: 18 }).find((r) => r[0] === "qday")[2]).toBe("в 18:00 вопрос с кнопками ответа: из твоих ошибок и пройденных тем");
    expect(prefRows({ ...P }).find((r) => r[0] === "qday")[2]).toBe("в 12:00 вопрос с кнопками ответа: из твоих ошибок и пройденных тем");
    expect(qdayOwn({ qday_hour: 18, qday_hour_default: 12 })).toBe(true);
    expect(qdayOwn({ qday_hour: 12, qday_hour_default: 12, qday_hour_mine: null })).toBe(false);
    expect(qdayOwn({ qday_hour: 12, qday_hour_default: 12, qday_hour_mine: 12 })).toBe(true);
  });
  it("подпись под часами — про день смены только с этапом 81 и без своего часа; без тире", () => {
    const dc = rd("ui/day-cards.jsx");
    expect(dc).toContain('p.qday_ride && !qdayOwn(p) ? ", а в день смены вопрос приходит вместе с напоминанием. Свой час: вопрос каждый день в него" : ""');
    expect(rd("tools/claude/demo-app/fake-server.js")).toContain("qday_ride: true");
  });
});

describe("v231 · журнал сбоев: обрывы в свёрнутом приложении не пишем", () => {
  it("сразу после возвращения на экран — обрыв связи, фото и ролик не пишутся; потом — как раньше", () => {
    const st = mem(); global.localStorage = st;
    _resetFaultLog();
    const t0 = 1_000_000;
    markShown(t0);
    expect(pageAway(t0 + 100)).toBe(true);
    expect(logFault("net", "Запрос к базе оборвался", "whoami: Load failed", t0 + 100)).toBeNull();
    expect(logFault("photo", "Фото не загрузилось", "/a.jpg", t0 + 200)).toBeNull();
    expect(logFault("screen", "Экран упал", "x", t0 + 300)).not.toBeNull();   // падение экрана пишем всегда
    expect(pageAway(t0 + FAULT_BG_MS + 1)).toBe(false);
    expect(logFault("net", "Запрос к базе оборвался", "whoami: Load failed", t0 + FAULT_BG_MS + 1)).not.toBeNull();
    expect(readFaults().map((x) => x.kind)).toEqual(["screen", "net"]);
    st.removeItem(FAULT_KEY); _resetFaultLog(); delete global.localStorage;
  });
  it("слушатель видимости отмечает возвращение; части приложения при возвращении не пишем", () => {
    const f = rd("lib/fault-log.js");
    expect(f).toContain('if (document.visibilityState === "hidden") flushFaults(); else markShown();');
    expect(f).toContain('pageAway() ? null : logFault("js", "Часть приложения не загрузилась", src)');
  });
});

describe("v231 · этап 81 в репозитории", () => {
  const sql = rd("supabase/supabase-stage81-day-message.sql"), readme = rd("supabase/README.md");
  it("файл этапа: напоминание с вопросом, строка об уроке, ответ с шапкой, флаг для приложения, confirm_skill", () => {
    for (const w of ["create or replace function _sa_day_send(", "create or replace function _sa_qday_ride(", "create or replace function _sa_learn_line(",
      "create or replace function _sa_next_line(", "create or replace function _sa_staff_emp(", "_sa_qday_after_kb(v_ok, nx.btns)",
      "'qday_ride', true", "create or replace function confirm_skill(", "_sa_caller(p_token) is null", "'learn_week'",
      "replace(pg_get_functiondef('public._sa_warmup_due(boolean)'::regprocedure), E'\\r\\n', E'\\n')"]) expect(sql, w).toContain(w);
    // служебные функции закрыты от клиента
    expect(sql).toMatch(/revoke all on function _sa_staff_emp\(text, text\)[\s\S]*_sa_day_send\(text, bigint, text, date, text\)[\s\S]*from public, anon, authenticated;/);
  });
  it("в порядке этапов README — строкой 90; на экране «Сервер» — узнаётся по _sa_day_send", () => {
    expect(readme).toMatch(/\| 90 \| `supabase-stage81-day-message\.sql` \|/);
    expect(rd("lib/server-check.js")).toContain('{ n: "81", file: "supabase-stage81-day-message.sql"');
  });
  it("проверка этапа на чистой базе — tools/claude/sql/test81.sh", () => {
    const t = rd("tools/claude/sql/test81.sh");
    for (const w of ["Анне — одно сообщение", "в 12:05 Анне второй вопрос не уходит", "кнопки после ответа", "confirm_skill без сессии — auth", "notify_prefs: qday_ride"]) expect(t, w).toContain(w);
  });
  it("демо: «Напомнить» у руководителя — к следующему уроку, как на сервере", () => {
    const fs = rd("tools/claude/demo-app/fake-server.js");
    expect(fs).toContain(" напоминает про учёбу. ");
    expect(fs).toContain("export function nextLineDemo(nx)");
    expect(rd("tools/claude/demo-app/boot.js")).toContain('"e-darya": { id: "s0-1"');
  });
});
