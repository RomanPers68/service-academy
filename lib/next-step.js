// lib/next-step.js — v231 (Доп. 557): следующий шаг трека и сколько до конца его раздела.
//
// Разбор 01.12: учатся залпом, а потом пропадают; трек «Новичок» начали шестеро, дальше второго раздела идут двое.
// Главная показывает следующий шаг с минутами и «до конца раздела N шагов» (финишная черта рядом — легче вернуться),
// а копия на сервер (lib/learning-sync.js, поле next) даёт боту то же самое: «Продолжить урок» в сообщении дня и
// «Напомнить» у руководителя ведут прямо в этот урок (этап 81).
// Шаг — как у nextLessonOf (ui/screens-roleselect.jsx): первый непройденный по порядку разделов; итог раздела («result»)
// шагом не считается, тест пройден, когда сдан. Чистые функции. «.js» в путях — модуль читают и тесты в Node.
import { estMins } from "./lesson-mins.js";

const isStep = (l) => !!l && l.type !== "result";
const isDone = (l, completed, quizDone) => (l.type === "quiz" ? !!(quizDone && quizDone[l.id]) : !!(completed && completed[l.id]));

/** Вид шага словом для подписи: тест, практика или урок (как карточка «Твой трек» на главной) */
export const stepKind = (l) => (!l ? null : l.type === "quiz" ? "quiz" : (l.situations && l.situations.length) ? "practice" : "lesson");
export const STEP_WORD = { quiz: "Тест", practice: "Практика", lesson: "Урок" };

/** Название шага без приставки «Тест:», «Практика:», «Урок:» и с заглавной */
export const cleanStepTitle = (t) => String(t || "").replace(/^(Тест|Практика|Урок)\s*[:·—-]\s*/i, "").replace(/^./, (c) => c.toUpperCase());

/**
 * Следующий шаг: { lesson, mod, left — шагов до конца раздела вместе с этим, done — пройдено в разделе, total — шагов
 * в разделе, first — в треке ещё ничего не пройдено } или null — пройдено всё.
 */
export function nextStep(mods = [], completed = {}, quizDone = {}) {
  let doneAll = 0;
  for (const m of mods || []) for (const l of (m && m.lessons) || []) if (isStep(l) && isDone(l, completed, quizDone)) doneAll++;
  for (const m of mods || []) {
    const items = ((m && m.lessons) || []).filter(isStep);
    const i = items.findIndex((l) => !isDone(l, completed, quizDone));
    if (i < 0) continue;
    const done = items.filter((l) => isDone(l, completed, quizDone)).length;
    return { lesson: items[i], mod: m, left: items.length - done, done, total: items.length, first: doneAll === 0 };
  }
  return null;
}

const plural = (n, one, few, many) => {
  const a = Math.abs(n) % 100, b = a % 10;
  return a > 10 && a < 20 ? many : b > 1 && b < 5 ? few : b === 1 ? one : many;
};

/** «до конца раздела 2 шага», «последний шаг раздела» */
export function finishText(left) {
  const n = Math.max(0, Math.floor(Number(left) || 0));
  if (!n) return "";
  return n === 1 ? "последний шаг раздела" : "до конца раздела " + n + " " + plural(n, "шаг", "шага", "шагов");
}

/** Коротко, для строчки под «Дальше» рядом с точками раздела: «последний шаг», «ещё 3 шага» */
export function finishShort(left) {
  const n = Math.max(0, Math.floor(Number(left) || 0));
  if (!n) return "";
  return n === 1 ? "последний шаг" : "ещё " + n + " " + plural(n, "шаг", "шага", "шагов");
}

/**
 * Для копии на сервер: { id, t, k, m, left, first } или { done: true } — трек пройден; null — уроков роли ещё нет
 * (не загрузились) или роль не выбрана. Короткие строки и числа в разумных пределах.
 */
export function nextSummary(mods = [], completed = {}, quizDone = {}) {
  if (!Array.isArray(mods) || !mods.length) return null;
  const s = nextStep(mods, completed, quizDone);
  if (!s) return { done: true };
  const id = String(s.lesson.id || "");
  if (!/^[A-Za-z0-9_.:-]{1,80}$/.test(id)) return null;
  return {
    id,
    t: cleanStepTitle(s.lesson.title).slice(0, 120),
    k: stepKind(s.lesson),
    m: Math.min(60, estMins(s.lesson)),
    left: Math.min(99, s.left),
    first: !!s.first,
  };
}
