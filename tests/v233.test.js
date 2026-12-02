// v233 (Доп. 559): визуал по разбору 02.12. Стрелки и крестики — рисунком ровно по центру кружка на любом телефоне;
// серые подписи «Смены», «Команды», «Я» и номера тем трека — светлее (контраст от 4,5); прогресс видно движением: вернулся
// с урока — свеча загорается, бокал цели доливается, число подпрыгивает, точка шага загорается. Владелец: «Ты что-то ещё
// заметил в плане визуала? Может добавить анимацию, цветокоррекцию, или же где-то визуальный баг».
import { describe, it, expect, beforeEach } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync, readdirSync } from "node:fs";
import { LOOK_V233_CSS, CHEV_L, X_14, BACK_DARK, BACK_LIGHT, ensureLookV233Css } from "../ui/look-v233.js";
import { grewFrom, grownKeys, readSeen, writeSeen, REPLAY_DELAY, REPLAY_HOLD, REPLAY_CSS } from "../lib/seen-replay.js";
import { StepDots } from "../ui/now-hero.jsx";
import { DayChips } from "../ui/day-cards.jsx";

const rd = (f) => readFileSync(f, "utf8");
const ss = new Map();
globalThis.sessionStorage = { getItem: (k) => (ss.has(k) ? ss.get(k) : null), setItem: (k, v) => ss.set(k, String(v)), removeItem: (k) => ss.delete(k) };
beforeEach(() => ss.clear());

// контраст по WCAG
const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const lum = (h) => { const n = parseInt(h.slice(1), 16); return 0.2126 * lin(n >> 16) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255); };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

describe("v233 · версия и журнал", () => {
  it("сборка — последняя версия с тестом; Дополнение 559 со словами владельца, строки до 120", () => {
    const n = Number(/· сборка v(\d+)/.exec(rd("ui/menu-trainer.jsx"))[1]);
    const max = Math.max(...readdirSync("tests").map((f) => { const m = /^v(\d+)\.test\.js$/.exec(f); return m ? Number(m[1]) : 0; }));
    expect(n).toBe(max);
    expect(n).toBeGreaterThanOrEqual(233);
    const c = rd("CHANGES.md"), part = c.slice(c.indexOf("# Дополнение 559"));
    expect(part).toMatch(/^# Дополнение 559 — .*\(v233\)/);
    for (const w of ["крестик не по цетру", "73", "2 px", "4,2", "seen-replay", "свеча загорается"]) expect(part, w).toContain(w);
    const end = part.indexOf("\n# Дополнение", 10), own = end > 0 ? part.slice(0, end) : part;
    for (const line of own.split("\n")) expect(line.length, line).toBeLessThanOrEqual(120);
  });
});

describe("v233 · стрелки и крестики ровно по центру (ui/look-v233.js)", () => {
  it("рисунок стрелки: рамка вместе с толщиной линии — ровно по центру квадрата 12 × 12, крестик — 14 × 14", () => {
    const path = decodeURIComponent(CHEV_L).match(/d='([^']+)'/)[1];
    const nums = path.match(/-?\d+(\.\d+)?/g).map(Number);
    // M x0 y0 x1 y1 l dx dy
    const [x0, y0, x1, y1, dx, dy] = nums;
    const xs = [x0, x1, x1 + dx], ys = [y0, y1, y1 + dy], w = Number(decodeURIComponent(CHEV_L).match(/stroke-width='([\d.]+)'/)[1]);
    expect((Math.min(...xs) - w / 2 + Math.max(...xs) + w / 2) / 2).toBeCloseTo(6, 5);
    expect((Math.min(...ys) - w / 2 + Math.max(...ys) + w / 2) / 2).toBeCloseTo(6, 5);
    expect(decodeURIComponent(X_14)).toContain("M3 3l8 8M11 3l-8 8");
    // «назад» — цветом линзы: золото тёмной темы и «Для чтения»
    expect(decodeURIComponent(BACK_DARK)).toContain("stroke='#C8A96E'");
    expect(decodeURIComponent(BACK_LIGHT)).toContain("stroke='#7A5D2A'");
  });
  it("правила: буква скрыта (размер 0), «назад» — верхним слоем фона над стеклом, стрелки в кружках и крестик фото — маской", () => {
    const css = LOOK_V233_CSS;
    expect(css).toContain('html.sa-lens [data-lens="back"],html.sa-lens [data-lens-chev],html.sa-lens [data-face-x]{font-size:0!important}');
    // у «назад» ::before — поле нажатия 44 px (.sa-hit), ::after — кольцо линзы: их не трогаем
    expect(css).not.toMatch(/\[data-lens="back"\]::before/);
    expect(css).not.toMatch(/\[data-lens="back"\]::after/);
    expect(css).toContain(`html.sa-lens [data-lens="back"]{background:url("${BACK_DARK}") center/12px 12px no-repeat,var(--lk-glass)!important}`);
    expect(css).toContain(`html.sa-lens.sa-light [data-lens="back"]{background:url("${BACK_LIGHT}") center/12px 12px no-repeat,var(--lk-glass)!important}`);
    expect(css).toContain("html.sa-lens [data-lens-chev]::before{");
    expect(css).toContain('html.sa-lens [data-lens-chev="r"]::before{transform:scaleX(-1)}');
    expect(css).toContain("html.sa-lens [data-face-x]::before{");
    expect(css).toMatch(/margin:-6px 0 0 -6px;background:currentColor/);
  });
  it("тег ставится один раз; линза подключает его после v232", () => {
    const added = [];
    globalThis.document = { getElementById: (id) => added.find((x) => x.id === id) || null, createElement: () => ({}), head: { appendChild: (x) => added.push(x) } };
    ensureLookV233Css(); ensureLookV233Css();
    delete globalThis.document;
    expect(added.length).toBe(1);
    expect(added[0].id).toBe("sa-look-v233-css");
    expect(rd("ui/home-look.jsx")).toMatch(/ensureLookV232Css\(\);[^\n]*\n\s*ensureLookV233Css\(\);/);
  });
  it("кнопки помечены: месяцы и недели «Графика», листалка «Книги отзывов» (круг 36 px), «Свернуть» в моментах блюда — крестик", () => {
    const sch = rd("ui/schedule.jsx");
    expect(sch).toContain('data-month-arrow={dir} data-lens="disc" data-lens-chev={dir < 0 ? "l" : "r"}');
    expect(sch).toContain('data-lens-btn="soft" data-lens-chev="l" aria-label="Предыдущий месяц"');
    expect(sch).toContain('data-lens-btn="soft" data-lens-chev="r" aria-label="Следующий месяц"');
    expect(sch).toContain('data-lens="disc" data-lens-chev="l" aria-label="Предыдущая неделя"');
    expect(sch).toContain('data-lens="disc" data-lens-chev="r" aria-label="Следующая неделя"');
    const gb = rd("ui/guestbook.jsx");
    expect(gb).toContain('data-lens-chev="l" aria-label="Предыдущая страница"');
    expect(gb).toContain('data-lens-chev="r" aria-label="Следующая страница"');
    expect((gb.match(/width: 36, height: 36, boxSizing: "border-box", display: "grid", placeItems: "center" \}\}>[‹›]/g) || []).length).toBe(2);
    expect(rd("ui/dish-moments.jsx")).toContain('aria-label="Свернуть" data-lens="disc" data-lens-x=""');
    expect(rd("ui/dish-moments.jsx")).not.toContain('aria-label="Свернуть" data-lens="back"');
  });
});

describe("v233 · «Пульс недели» снова одной строкой", () => {
  it("v232 поднимал его подписи до 13 px, и в «Для чтения» строка переносилась: теперь он в исключениях", async () => {
    const { V232_KEEP, look232Css } = await import("../ui/look-v232.js");
    expect(V232_KEEP).toContain("[data-pulse]");
    expect(V232_KEEP).toContain("[data-pulse] *");
    expect(look232Css()).toContain(":not([data-pulse]):not([data-pulse] *)");
  });
});

describe("v233 · серые подписи светлее", () => {
  it("«Смена», «Команда», «Я»: #A29679 (как MUTED_3 во всём приложении) — от 5:1 на карточке; было 4,2", () => {
    const h = rd("ui/home-hubs.jsx");
    expect(h).toContain('const SUB_DARK = "#A29679";');
    expect(h).not.toContain('sub = a11y ? "#6B5B40" : "#9C8760"');
    expect((h.match(/sub = a11y \? "#6B5B40" : SUB_DARK/g) || []).length).toBe(7);
    expect(rd("ui/tokens.js")).toContain('export const MUTED_3 = "#A29679"');
    expect(ratio("#9C8760", "#302714")).toBeLessThan(4.5);
    expect(ratio("#A29679", "#302714")).toBeGreaterThanOrEqual(5);
  });
  it("номера тем трека: #B3A586 — 4,7:1 на полосе (было 3,5)", () => {
    const t = rd("ui/table-css.js");
    expect(t).toContain("gap:3px;color:#B3A586;font:400 14px/1 Georgia,serif;");
    expect(ratio("#9C8D70", "#3f3a24")).toBeLessThan(3.6);
    expect(ratio("#B3A586", "#3f3a24")).toBeGreaterThan(4.6);
    // «в работе» светлее «не начато» — порядок сохранён
    expect(lum("#CFC2A4")).toBeGreaterThan(lum("#B3A586"));
  });
});

describe("v233 · прогресс видно движением (lib/seen-replay.js)", () => {
  it("было → стало: только рост, хоть одно число больше, все числа сравнимы", () => {
    expect(grewFrom({ n: 2, sx: 0 }, { n: 3, sx: 0 })).toEqual({ n: 2, sx: 0 });
    expect(grewFrom({ n: 3, sx: 1 }, { n: 3, sx: 1 })).toBe(null);
    expect(grewFrom({ n: 3, sx: 2 }, { n: 3, sx: 0 })).toBe(null);   // новый день: цель обнулилась — не проигрываем
    expect(grewFrom({ n: 2 }, { n: 3, sx: 1 })).toBe(null);          // нечего сравнить
    expect(grewFrom(null, { n: 3 })).toBe(null);
    expect(grownKeys({ lit: 0, n: 2, sx: 0, have: 1 }, { lit: 1, n: 3, sx: 1, have: 1 })).toEqual(["lit", "n", "sx"]);
    expect(REPLAY_DELAY).toBeGreaterThanOrEqual(300);
    expect(REPLAY_HOLD).toBeGreaterThanOrEqual(REPLAY_DELAY);
  });
  it("память — вкладки (sessionStorage), ключ sa_seen_…; «уменьшить движение» — без анимаций", () => {
    writeSeen("dp|x", { n: 1 });
    expect(ss.get("sa_seen_dp|x")).toBe('{"n":1}');
    expect(readSeen("dp|x")).toEqual({ n: 1 });
    ss.set("sa_seen_bad", "[1,2]");
    expect(readSeen("bad")).toBe(null);
    // v234 (Доп. 560): в том же правиле и подскок процента в кольце «Я» (.sa-seen-up-svg)
    expect(REPLAY_CSS).toMatch(/@media \(prefers-reduced-motion: reduce\)\{\.sa-seen-up,\.sa-dot-up(,\.sa-seen-up-svg)?\{animation:none\}/);
    expect(rd("lib/seen-replay.js")).toContain("!key || reducedMotion() ? null :");
  });
  it("точки шагов: сначала «было» (2 из 6), раздел — свой ключ; без раздела — сразу как есть", () => {
    ss.set("sa_seen_dots|m1|6", JSON.stringify({ d: 2 }));
    const lit = (h) => (h.match(/background:#D9B87C/g) || []).length;
    expect(lit(renderToStaticMarkup(React.createElement(StepDots, { done: 3, total: 6, id: "m1", color: "#D9B87C", empty: "#555" })))).toBe(2);
    expect(lit(renderToStaticMarkup(React.createElement(StepDots, { done: 3, total: 6, id: "m2", color: "#D9B87C", empty: "#555" })))).toBe(3);
    expect(lit(renderToStaticMarkup(React.createElement(StepDots, { done: 3, total: 6, color: "#D9B87C", empty: "#555" })))).toBe(3);
    // подпись для проверок — сразу «стало»
    expect(renderToStaticMarkup(React.createElement(StepDots, { done: 3, total: 6, id: "m1", color: "#D9B87C", empty: "#555" }))).toContain('data-step-dots="3/6"');
  });
  it("табличка дня: на миг «было» (свеча не горит, 2 дня, 0/2), а для чтения с экрана — сразу «стало»", () => {
    const today = "2026-12-02";
    ss.set("sa_seen_dp|_Анна_Смирнова|" + today, JSON.stringify({ lit: 0, n: 2, sx: 0, have: 1 }));
    const props = { a11y: false, streak: { count: 3, last: today }, steps: 1, goal: 2, today, who: "_Анна_Смирнова", mastery: { have: 1, total: 7, text: "1/7", aria: "Путь мастера" } };
    const h = renderToStaticMarkup(React.createElement(DayChips, props));
    expect(h).toContain('aria-label="Серия 3 дня, сегодня свеча горит"');
    expect(h).toContain('aria-label="Цель дня: 1 из 2. Изменить цель"');
    expect(h).not.toContain('class="de-flame lit');   // свеча ещё не горит
    expect(h).toContain('data-emb="flame" data-lit="0"');
    expect(h).toMatch(/<span data-val="" [^>]*><span [^>]*>2<\/span>/);
    // дуга серии — к вехе: всегда по настоящему числу (3 из 7), не проигрывается
    expect(h).toContain('data-medal="43"');
    // другой человек или другой день — без проигрыша
    const h2 = renderToStaticMarkup(React.createElement(DayChips, { ...props, who: "_Мария_Ким" }));
    expect(h2).toMatch(/<span data-val="" [^>]*><span [^>]*>3<\/span>/);
    const src = rd("ui/day-cards.jsx");
    expect(src).toContain('useSeenReplay(firstDay || !who ? "" : "dp|" + who + "|" + (today || ""), { lit: liveLit, n: liveN, sx: liveSx, have: liveHave })');
    expect(rd("App.jsx")).toContain("firstDay={firstDay} who={ukP}");
    expect(rd("ui/screens-roleselect.jsx")).toContain('dots: ns && !ns.first ? { done: ns.done, total: ns.total, id: (ns.mod && ns.mod.id) || "" } : null,');
  });
});
