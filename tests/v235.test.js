// v235 (Доп. 561): практика у стола — вопрос и ответы внизу, у большого пальца; после ответа они плавно поднимаются
// к вопросу, под ними записка наставника. Владелец: «Подписи не подходят. Поэтому только демо второго».
import { describe, it, expect } from "vitest";
import React from "react";
import { renderToString } from "react-dom/server";
import { readFileSync, readdirSync } from "node:fs";

const store = {};
globalThis.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
if (typeof globalThis.window === "undefined") globalThis.window = globalThis;
if (!globalThis.document) globalThis.document = { body: { appendChild() {} }, createElement: () => ({ style: {}, setAttribute() {}, appendChild() {} }) };
if (typeof globalThis.navigator === "undefined") globalThis.navigator = { userAgent: "node", onLine: true };

const rd = (f) => readFileSync(f, "utf8");
const h = React.createElement;
const R = (el) => renderToString(el).replace(/<!-- -->/g, "").replace(/ /g, " ");
const noop = () => {};

const TF = { genre: "truefalse", statement: "Уходить домой можно сразу, как кончилась смена.", options: ["Правда", "Миф"], correct: 1, win: "Именно так", fail: "Не совсем" };
const ACT = { genre: "action", scene: "На полу у стола лежит салфетка.", question: "Что делаешь?", options: ["Жду", "Подбираю сразу"], correct: 1, win: "Так", fail: "Не так" };
const LESSON = (sits) => ({ id: "v235-p", type: "practice", title: "Практика: проба", situations: sits });
const MOD = (sits) => ({ id: "v235", title: "Проба", lessons: [LESSON(sits)] });
const PS = (sits, extra = {}) => ({ step: 0, choice: null, isAnswered: false, results: [], done: false, lives: 3, score: 0, combo: 0, situations: sits, usedIds: [], ...extra });
const props = (sits, ps) => ({ inline: true, lesson: LESSON(sits), mod: MOD(sits), color: "#7C9E87", a11y: false, practiceState: ps, setPracticeState: noop,
  onPracticeChoice: noop, onPracticeNext: noop, onBack: noop, onComplete: noop, onClassic: noop, onAskMentor: noop, streak: { count: 1, last: "", days: [] },
  profile: null, goal: { steps: 0, goal: 2 }, mentorName: "Мария" });
const at = (html, s) => html.indexOf(s);

describe("v235 · версия и журнал", () => {
  it("сборка — последняя версия с тестом; Дополнение 561 со словами владельца, строки до 120", () => {
    const n = Number(/· сборка v(\d+)/.exec(rd("ui/menu-trainer.jsx"))[1]);
    const max = Math.max(...readdirSync("tests").map((f) => { const m = /^v(\d+)\.test\.js$/.exec(f); return m ? Number(m[1]) : 0; }));
    expect(n).toBe(max);
    expect(n).toBeGreaterThanOrEqual(235);
    const c = rd("CHANGES.md"), part = c.slice(c.indexOf("# Дополнение 561"));
    expect(part).toMatch(/^# Дополнение 561 — .*\(v235\)/);
    for (const w of ["Подписи не подходят", "большого пальца", "0,34 с", "Уменьшить движение", "полоску «домой»", "data-span", "e2e-v54 SE"]) expect(part, w).toContain(w);
    const end = part.indexOf("\n# Дополнение", 10), own = end > 0 ? part.slice(0, end) : part;
    for (const line of own.split("\n")) expect(line.length, line).toBeLessThanOrEqual(120);
  });
});

describe("v235 · сертификаты на компьютере: своя роль во всю ширину", () => {
  it("карточка своей роли на пути — data-span (сетка sa-g2 растягивает её на обе колонки); e2e-v52 знает про неё", () => {
    expect(rd("ui/screens-exam.jsx")).toContain('data-cert-mine={mine ? "1" : undefined} data-span={mine && onPath ? "" : undefined}>');
    expect(rd("ui/css.js")).toContain("html.sa-wide .sa-g2 > [data-span] { grid-column: 1 / -1; }");
    const e = rd("tools/claude/e2e-v52.mjs");
    expect(e).toContain("restC.every((k) => k.h < 120) && wideC.length <= 1 && wideC.every((k) => k.h < 200)");
  });
});

describe("v235 · ответы внизу, у большого пальца (ui/table.jsx)", () => {
  it("«Правда или миф»: сверху утверждение, пружина, внизу «Правда» и «Миф»; тело — «пока отвечают»", async () => {
    const { TablePractice } = await import("../ui/table.jsx");
    const html = R(h(TablePractice, props([TF], PS([TF]))));
    expect(html).toContain('class="tb-body tb-sitbody tb-ask"');
    expect(html).toContain('class="tb-col tb-sitcol"');
    const q = at(html, 'class="tb-sq"'), p = at(html, 'class="tb-push"'), a = at(html, 'class="tb-sa"');
    expect(q).toBeGreaterThan(0);
    expect(p).toBeGreaterThan(q);
    expect(a).toBeGreaterThan(p);
    // утверждение — в верхней части, кнопки — в нижней
    expect(at(html, 'class="tb-claim"')).toBeGreaterThan(q);
    expect(at(html, 'class="tb-claim"')).toBeLessThan(p);
    expect(at(html, 'class="tb-myth"')).toBeGreaterThan(a);
    expect(html).toContain('<div class="tb-push" aria-hidden="true"></div>');
    expect(html).not.toContain('class="tb-sf"');
  });
  it("после ответа: тело без «пока отвечают», кнопки с отметкой на месте, записка — в разборе под ними", async () => {
    const { TablePractice } = await import("../ui/table.jsx");
    const html = R(h(TablePractice, props([TF], PS([TF], { isAnswered: true, choice: 0, lives: 2 }))));
    expect(html).toContain('class="tb-body tb-sitbody"');
    expect(html).not.toContain("tb-ask");
    expect(html).toMatch(/class="wrong"[^>]*disabled=""/);
    expect(html).toMatch(/class="right"[^>]*disabled=""/);
    const f = at(html, 'class="tb-sf"');
    expect(f).toBeGreaterThan(at(html, 'class="tb-myth"'));
    expect(at(html, 'class="tb-note', f)).toBeGreaterThan(f);
  });
  it("варианты действий: сцена сверху, вопрос и варианты — внизу; ответил — вопроса и вариантов нет, твой ответ в разборе", async () => {
    const { TablePractice } = await import("../ui/table.jsx");
    const ask = R(h(TablePractice, props([ACT], PS([ACT]))));
    const p = at(ask, 'class="tb-push"'), a = at(ask, 'class="tb-sa"');
    expect(at(ask, 'class="tb-scene"')).toBeLessThan(p);
    expect(at(ask, 'class="tb-q"')).toBeGreaterThan(a);
    expect(at(ask, 'class="tb-actc"')).toBeGreaterThan(a);
    const done = R(h(TablePractice, props([ACT], PS([ACT], { isAnswered: true, choice: 1, score: 10, combo: 1 }))));
    expect(done).not.toContain('class="tb-actc"');
    expect(done).not.toContain('class="tb-q"');
    expect(done).toContain('<div class="tb-sa"></div>');
    expect(at(done, "tb-mine")).toBeGreaterThan(at(done, 'class="tb-sf"'));
  });
  it("пружина: пока отвечают — забирает свободное место; ответил — за SETTLE_MS сжимается в ноль; без движения — сразу", async () => {
    const { SETTLE_MS, usePushSettle } = await import("../ui/table.jsx");
    expect(SETTLE_MS).toBe(340);
    expect(typeof usePushSettle).toBe("function");
    const src = rd("ui/table.jsx"), a = src.indexOf("export function usePushSettle("), part = src.slice(a, a + 1400);
    expect(part).toContain('if (asking) { el.style.transition = ""; el.style.flex = ""; el.style.height = ""; el.removeAttribute("data-settling"); h.current = el.getBoundingClientRect().height; return; }');
    expect(part).toContain('if (reducedMotion() || h.current < 2) { el.style.height = "0px"; return; }');
    expect(part).toContain('el.style.transition = "height " + SETTLE_MS + "ms cubic-bezier(.2,.8,.2,1)";');
    expect(part).toContain('el.setAttribute("data-settling", "");');
    // докрутка к разбору — когда ответы встали
    expect(src).toContain('const settling = el.querySelector && el.querySelector(".tb-push[data-settling]");');
    expect(src).toContain("if (settling) setTimeout(() => requestAnimationFrame(go), SETTLE_MS + 40); else requestAnimationFrame(go);");
    // те же ситуации — в «Закрепить у стола», разминке и чеке недели
    expect(src).toContain('<div className={"tb-body tb-sitbody" + (!isBank && !isDish && c.phase === "ask" ? " tb-ask" : "")}');
  });
  it("стили: столбец во всю высоту, пружина гибкая, запас под полоску «домой», поля на стыках как раньше", async () => {
    const { TABLE_LESSON_CSS } = await import("../ui/table-css-lesson.js");
    expect(TABLE_LESSON_CSS).toContain(".tb-sitbody{display:flex;flex-direction:column}");
    expect(TABLE_LESSON_CSS).toContain(".tb-sitbody>.tb-sitcol{flex:1 0 auto;display:flex;flex-direction:column}");
    expect(TABLE_LESSON_CSS).toContain(".tb-push{flex:1 0 0;min-height:0}");
    expect(TABLE_LESSON_CSS).toContain(".tb-sitbody.tb-ask{padding-bottom:calc(22px + var(--sa-sb,env(safe-area-inset-bottom,0px)))}");
    expect(TABLE_LESSON_CSS).toContain(".tb-sa>.tb-q:first-child{margin-top:0}");
    expect(TABLE_LESSON_CSS).toContain(".tb-sf>.tb-note:first-child{margin-top:4px}");
  });
});
