// v234 (Доп. 560): плашка «Новый значок» уходит через 6 секунд и при переходах по вкладкам; «Сертификаты» показывают
// путь к каждому сертификату; пустая «Работа над ошибками» ведёт к ближайшему тесту; «Я» доигрывает прогресс после урока.
// Владелец: «Может где-то ещё можно подправить. И по красоте интерфейса, как думаешь что можно улучшить?»
import { describe, it, expect, beforeEach } from "vitest";
import React from "react";
import { renderToString } from "react-dom/server";
import { readFileSync, readdirSync } from "node:fs";
import { TOAST_MS } from "../ui/mastery-card.jsx";
import { certPath, certOrder, CertificatesScreen } from "../ui/screens-exam.jsx";
import { MistakesScreen } from "../ui/screens-learning.jsx";
import { MeHero, MeShelf, shelfBadges, badgeScore } from "../ui/home-hubs.jsx";
import { MODULES_INDEX, programIndexOf } from "../data/modules.js";
import { countable } from "../lib/info-topics.js";
import { REPLAY_CSS } from "../lib/seen-replay.js";
import { ymd } from "../lib/streak.js";
import { S } from "../ui/styles.js";

const rd = (f) => readFileSync(f, "utf8");
const h = React.createElement;
const R = (el) => renderToString(el).replace(/<!-- -->/g, "");
const plain = (html) => html.replace(/<[^>]+>/g, "");   // текст без тегов: хвост подписи недели — в своём span
const ss = new Map();
globalThis.sessionStorage = { getItem: (k) => (ss.has(k) ? ss.get(k) : null), setItem: (k, v) => ss.set(k, String(v)), removeItem: (k) => ss.delete(k) };
beforeEach(() => ss.clear());

describe("v234 · версия и журнал", () => {
  it("сборка — последняя версия с тестом; Дополнение 560 со словами владельца, строки до 120", () => {
    const n = Number(/· сборка v(\d+)/.exec(rd("ui/menu-trainer.jsx"))[1]);
    const max = Math.max(...readdirSync("tests").map((f) => { const m = /^v(\d+)\.test\.js$/.exec(f); return m ? Number(m[1]) : 0; }));
    expect(n).toBe(max);
    expect(n).toBeGreaterThanOrEqual(234);
    const c = rd("CHANGES.md"), part = c.slice(c.indexOf("# Дополнение 560"));
    expect(part).toMatch(/^# Дополнение 560 — .*\(v234\)/);
    for (const w of ["Может где-то ещё можно подправить", "6,3 с", "Твой трек", "Продолжить тему", "сегодня уже есть", "holidayPeak",
      "добавленные кнопки были линзами", "ничего не просвечивает"]) expect(part, w).toContain(w);
    const end = part.indexOf("\n# Дополнение", 10), own = end > 0 ? part.slice(0, end) : part;
    for (const line of own.split("\n")) expect(line.length, line).toBeLessThanOrEqual(120);
  });
});

describe("v234 · плашка «Новый значок» уходит вовремя (ui/mastery-card.jsx)", () => {
  it("6 секунд от появления: отсчёт не зависит от того, что App перерисовал значок новым объектом", () => {
    expect(TOAST_MS).toBe(6000);
    const src = rd("ui/mastery-card.jsx");
    const a = src.indexOf("function TierToast("), part = src.slice(a, a + 2400);
    expect(part).toContain("const itemRef = React.useRef(item);");
    expect(part).toContain("itemRef.current = item;");
    // finish без зависимостей: значок берётся из ref
    expect(part).toMatch(/if \(f\) f\(itemRef\.current\); \}, open \? 0 : 200\);\n {2}\}, \[\]\);/);
    // таймер зависит только от «тянут ли пальцем», а не от объекта перетаскивания и значка
    expect(part).toContain("const dragging = !!drag;");
    expect(part).toContain("const tm = setTimeout(() => finish(false), TOAST_MS);");
    expect(part).toContain("}, [dragging, finish]);");
    expect(part).not.toContain("}, [item]);");
    expect(part).not.toContain("}, [drag, finish]);");
  });
});

describe("v234 · путь к сертификату (ui/screens-exam.jsx)", () => {
  const indexCount = (id) => countable(MODULES_INDEX[id] || []).flatMap((m) => m.lessons || []).filter((l) => l.type !== "result");
  it("счёт по роли: уроки без итоговых, тест — по quizDone, остальное — по completed; темы для ознакомления не считаются", () => {
    // в тестах роли не загружены: счёт идёт по MODULES_INDEX
    const ls = indexCount("seasonal");
    expect(ls.length).toBeGreaterThan(40);
    expect(programIndexOf("seasonal").length).toBe(countable(MODULES_INDEX.seasonal).length);
    const quiz = ls.find((l) => l.type === "quiz"), plain = ls.filter((l) => l.type !== "quiz").slice(0, 3);
    const completed = Object.fromEntries(plain.map((l) => [l.id, true]));
    completed[quiz.id] = true;   // тест засчитывается только по quizDone
    expect(certPath("seasonal", completed, {})).toEqual({ done: 3, total: ls.length, pct: Math.round((3 / ls.length) * 100) });
    expect(certPath("seasonal", completed, { [quiz.id]: true }).done).toBe(4);
    expect(certPath("bar", {}, {})).toEqual({ done: 0, total: indexCount("bar").length, pct: 0 });
    // темы для ознакомления (info) в счёт не идут
    const info = (MODULES_INDEX.bar || []).filter((m) => m.info).flatMap((m) => m.lessons);
    expect(info.length).toBeGreaterThan(0);
    expect(certPath("bar", Object.fromEntries(info.map((l) => [l.id, true])), {}).done).toBe(0);
    expect(certPath("nope", {}, {})).toEqual({ done: 0, total: 0, pct: 0 });
  });
  it("своя роль — первой, остальные в прежнем порядке", () => {
    const base = ["spg", "bar", "seasonal", "core", "manager", "service_manager"];
    expect(certOrder(null)).toEqual(base);
    expect(certOrder("seasonal")).toEqual(["seasonal", "spg", "bar", "core", "manager", "service_manager"]);
    expect(certOrder("spg")).toEqual(base);
    expect(certOrder("admin")).toEqual(base);
  });
  it("экран: «Твой трек · 3 из N уроков», полоска, «ещё … уроков», «Продолжить»; не начатая — «Не начато · N уроков»", () => {
    const ls = indexCount("seasonal"), plain = ls.filter((l) => l.type !== "quiz").slice(0, 3);
    const completed = Object.fromEntries(plain.map((l) => [l.id, true]));
    const html = R(h(CertificatesScreen, { T: S, a11y: false, profile: { name: "Анна", surname: "С", position: "waiter" }, completed, quizDone: {}, role: "seasonal",
      onContinue() {}, onExam() {}, onCertificate() {}, onExit() {} }));
    const first = html.indexOf("data-cert-role=");
    expect(html.slice(first, first + 40)).toContain('data-cert-role="seasonal"');
    expect(html).toContain('data-cert-mine="1"');
    const total = ls.length, left = total - 3;
    const gen = total % 10 === 1 && total % 100 !== 11 ? "урока" : "уроков";
    expect(html).toContain(`Твой трек · 3 из ${total} ${gen}`);
    expect(html).toContain(`aria-valuenow="3"`);
    expect(html).toContain(`aria-valuemax="${total}"`);
    expect(html).toMatch(new RegExp(`Экзамен откроется, когда пройдёшь весь трек: ещё\u00A0${left}\u00A0урок(а|ов)?\\.`));
    expect(html).toContain('data-cert-continue=""');
    expect(html).toMatch(/class="sa-btn" data-lens-btn="main" data-cert-continue=""/);
    expect(html).toContain("Продолжить ›");
    // «Хостес» не начата: без полоски, «Не начато · N уроков»
    const spg = indexCount("spg").length;
    expect(html).toMatch(new RegExp(`Не начато · ${spg} урок(а|ов)?`));
    expect((html.match(/data-cert-bar=""/g) || []).length).toBe(1);
    expect((html.match(/data-cert-continue=""/g) || []).length).toBe(1);
    expect(html).not.toContain("Сначала пройди роль");
    // без своей роли — порядок прежний, «Продолжить» нет
    const none = R(h(CertificatesScreen, { T: S, a11y: true, profile: null, completed: {}, quizDone: {}, onExit() {} }));
    expect(none.slice(none.indexOf("data-cert-role="), none.indexOf("data-cert-role=") + 30)).toContain('data-cert-role="spg"');
    expect(none).not.toContain("data-cert-continue");
    expect(none).not.toContain("Твой трек");
  });
});

describe("v234 · пустая «Работа над ошибками» ведёт дальше (ui/screens-learning.jsx)", () => {
  const base = { T: S, a11y: false, mistakeBank: [], onResolve() {}, onFail() {}, onBack() {} };
  it("тема не пройдена — «Продолжить тему», пройдена — «Пройти тест»; тестов не осталось — кнопки нет", () => {
    const go = R(h(MistakesScreen, { ...base, noTests: true, nextTest: { title: "Мышление сервиса", ready: false, onOpen() {} } }));
    expect(go).toContain("Пока пусто");
    expect(go).toContain("Ближайший тест в конце темы «Мышление сервиса»");
    expect(go).toContain('data-mistakes-go="lesson"');
    expect(go).toContain(">Продолжить тему</button>");
    const test = R(h(MistakesScreen, { ...base, nextTest: { title: "Мышление сервиса", ready: true, onOpen() {} } }));
    expect(test).toContain("Ошибок нет");
    expect(test).toContain("Тема «Мышление сервиса» пройдена, осталось сдать тест");
    expect(test).toContain('data-mistakes-go="test"');
    expect(test).toContain(">Пройти тест</button>");
    // владелец: «добавленные кнопки были линзами» — главная линза, как остальные главные кнопки
    expect(test).toMatch(/class="sa-btn" data-lens-btn="main" data-mistakes-go="test"/);
    expect(go).toMatch(/class="sa-btn" data-lens-btn="main" data-mistakes-go="lesson"/);
    expect(R(h(MistakesScreen, { ...base, nextTest: null }))).not.toContain("data-mistakes-next");
    expect(R(h(MistakesScreen, { ...base, noTests: true }))).not.toContain("data-mistakes-next");
  });
  it("App: ближайший тест — первый несданный по порядку; уроки его темы не пройдены — ведём в первый из них", () => {
    const app = rd("App.jsx");
    expect(app).toContain('for (const m of programModules) for (const l of (m.lessons || [])) if (l && l.type === "quiz" && !quizDone[l.id]) {');
    expect(app).toContain('const todo = (m.lessons || []).find((x) => x && x.type !== "quiz" && x.type !== "result" && !completed[x.id]);');
    expect(app).toContain("return { mod: m, lesson: todo || l, ready: !todo };");
    expect(app).toContain("nextTest={nextQuiz ? { title: nextQuiz.mod.title, ready: nextQuiz.ready, onOpen: () => { setActiveModule(nextQuiz.mod); openLesson(nextQuiz.lesson); } } : null}");
    expect(app).toMatch(/role=\{role\} onContinue=\{\(\) => \{ const nx = nextLessonOf\(programModules, completed, quizDone\); if \(nx && nx\.lesson\) \{ setActiveModule\(nx\.mod\); openLesson\(nx\.lesson\); \} else navigate\("home"\); \}\} \/>/);
  });
});

describe("v234 · «Я» доигрывает прогресс (ui/home-hubs.jsx)", () => {
  const today = ymd(new Date());
  it("кольцо и число: сначала «было» (6 из 85, 7%, свеча не горит), видим впервые — сразу новое", () => {
    const streak = { count: 4, last: today, days: [today] };
    const fresh = R(h(MeHero, { a11y: false, done: 7, total: 85, streak, roleLabel: "Новичок", who: "_А_С" }));
    expect(fresh).toContain(">8%</text>");
    expect(fresh).toMatch(/data-me-done=""[^>]*><span>7<\/span> из 85 уроков/);
    expect(fresh).toContain('data-me-streak="lit"');
    // «было» в памяти вкладки — первый кадр показывает его
    ss.set("sa_seen_me|_А_С|" + today + "|85", JSON.stringify({ done: 6, days: 3, lit: 0 }));
    const was = R(h(MeHero, { a11y: false, done: 7, total: 85, streak, roleLabel: "Новичок", who: "_А_С" }));
    expect(was).toContain(">7%</text>");
    expect(was).toMatch(/data-me-done=""[^>]*><span>6<\/span> из 85 уроков/);
    expect(was).toContain('data-me-streak=""');
    expect(was).toMatch(/<span>3<\/span> дня/);
    // у другого человека — своё
    expect(R(h(MeHero, { a11y: false, done: 7, total: 85, streak, who: "_Б_В" }))).toContain(">8%</text>");
    // без who — без проигрыша
    expect(R(h(MeHero, { a11y: false, done: 7, total: 85, streak }))).toContain(">8%</text>");
  });
  it("полка: значок — одно растущее число; «было» — дуга короче, сегодня ещё не отмечен, подпись прежняя", () => {
    expect(badgeScore({ tier: 1, pct: 0.5 })).toBe(1050);
    expect(badgeScore({ tier: 2, pct: 0 })).toBeGreaterThan(badgeScore({ tier: 1, pct: 0.99 }));
    expect(badgeScore(null)).toBe(0);
    const DAY = new Date(2026, 10, 14, 12), key = "2026-11-14";
    const fam = (id, title, tier, pct) => ({ id, title, tier, pct });
    const state = { bronze: 2, total: 14, families: [fam("dialogue", "Живой диалог", 2, 0.1), fam("streak", "Свеча", 1, 0.5), fam("track", "Трек", 0, 0.2)] };
    const streak = { count: 4, last: key, days: ["2026-11-12", "2026-11-13", key] };
    const now = R(h(MeShelf, { a11y: false, state, streak, now: DAY, who: "_А_С" }));
    expect(now).toContain(`data-me-day="done"`);
    expect(plain(now)).toContain("сегодня уже есть");
    const cur = { b: 2, today: 1 };
    shelfBadges(state).forEach((f) => { cur["f_" + f.id] = badgeScore(f); });
    ss.set("sa_seen_shelf|_А_С|" + key, JSON.stringify({ ...cur, today: 0, f_streak: cur.f_streak - 20 }));
    const was = R(h(MeShelf, { a11y: false, state, streak, now: DAY, who: "_А_С" }));
    // суббота 14.11 — ещё «сегодня» (кружок без галочки), подпись — «сегодня будет 4-й подряд»
    expect(was.match(/data-me-day="today"/g).length).toBe(1);
    expect(plain(was)).toContain("сегодня будет 4-й\u00A0подряд");
    expect(plain(was)).not.toContain("сегодня уже есть");
    // ступени те же, у «Свечи» путь короче: дуга 30% вместо 50%
    const arc = (html) => { const i = html.indexOf('data-me-badge="streak"'); return html.slice(i, i + 4000).match(/stroke-dasharray="([\d.]+) /)[1]; };
    expect(Number(arc(was))).toBeLessThan(Number(arc(now)));
    // одно уменьшилось (новый день, другая полка) — без проигрыша
    ss.set("sa_seen_shelf|_А_С|" + key, JSON.stringify({ ...cur, b: 3 }));
    expect(plain(R(h(MeShelf, { a11y: false, state, streak, now: DAY, who: "_А_С" })))).toContain("сегодня уже есть");
  });
  it("App передаёт who; стили: подскок процента в кольце и плавная дуга значков, «Уменьшить движение» — без них", () => {
    const app = rd("App.jsx");
    expect(app).toContain('onOpen={() => navigate("stats")} who={ukP} />');
    expect(app).toContain('<MeShelf a11y={a11y} state={mShown} streak={streakLive} onOpen={() => navigate("mastery")} who={ukP} />');
    expect(REPLAY_CSS).toContain(".sa-seen-up-svg{transform-box:fill-box;transform-origin:50% 50%;animation:saSeenUp");
    expect(REPLAY_CSS).toContain("[data-me-badges] svg circle{transition:stroke-dasharray .7s");
    expect(REPLAY_CSS).toContain("@media (prefers-reduced-motion: reduce){.sa-seen-up,.sa-dot-up,.sa-seen-up-svg{animation:none}[data-step-dots] > span,[data-me-badges] svg circle{transition:none}}");
  });
});

describe("v234 · автопроверки не зависят от даты и часа", () => {
  it("e2e-v215: «сейчас» в заведении — с сервера, 17:00; e2e-v219: праздники в проверке не пик", () => {
    const q = rd("tools/claude/e2e-v215.mjs");
    expect(q).toContain("const QMIN = 17 * 60;");
    expect(q).toContain('const qJson = (p) => ({ ok: true, day: "x", min: QMIN,');
    const g = rd("tools/claude/e2e-v219.mjs");
    expect(g).toContain("holidayPeak: false");
    expect(g).not.toContain("holidayPeak: true");
    // буква стрелки размером 0 (v233) — не мелкая надпись; NO51 у первого раздела с роликом — в известных
    expect(rd("tools/claude/e2e-v58.mjs")).toContain("if (fs === 0) continue;");
    const known = JSON.parse(rd("tools/claude/e2e-known.json"))["e2e-v163.mjs"];
    expect(known.some((g) => g.includes("NO51: раздел трека — без обложки и без места под неё"))).toBe(true);
  });
});
