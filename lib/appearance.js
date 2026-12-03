// lib/appearance.js — v239 (Доп. 565): готовые стили «Внешнего вида», «Вернуть как было» и примерка.
// Владелец (03.12): «Давай сделаем его более гибким и удобным. Что бы вариаций настройки было больше и разнообразнее.
// Ну и при этом должно все настраиваться интуитивно понятно» — из предложенного: «Да, давай все».
// Стиль — набор из темы, размера текста, цвета и вида. Тап по стилю не меняет приложение сразу: он встаёт в примерку
// (мини-главная наверху экрана), снизу — плашка «Применить». Тема, текст и вид по отдельности меняются сразу, как
// раньше; цвет — через примерку, потому что после него приложение перезапускается.
// Чистые функции: их проверяют тесты в Node.
import { PALETTES, CUSTOM_ID, samePalette, paletteOf } from "./palette.js";

// v240 (Доп. 566): и фон тёмной темы (bg: тёплый, графит, чёрный)
export const DEFAULTS = { theme: "dark", text: "normal", palette: "gold", look: "lens", bg: "warm" };

// порядок — от фирменного к спокойным и светлым; у каждого стиля свой характер. У светлых фона нет: фон — тёмной темы,
// светлый стиль его не трогает
export const STYLES = [
  { id: "brand", name: "Фирменный", theme: "dark", text: "normal", palette: "gold", look: "lens", bg: "warm" },
  { id: "read", name: "Для чтения", theme: "light", text: "big", palette: "gold", look: "lens" },
  { id: "strict", name: "Строгий", theme: "dark", text: "normal", palette: "champagne", look: "now", bg: "graphite" },
  { id: "sea", name: "Море", theme: "dark", text: "normal", palette: "sapphire", look: "lens", bg: "graphite" },
  { id: "sunset", name: "Закат", theme: "dark", text: "normal", palette: "copper", look: "lens", bg: "warm" },
  { id: "powder", name: "Пудра", theme: "light", text: "normal", palette: "rose", look: "now" },
  // v240: ещё три — изумруд, ночная смена на чёрном (на OLED-экранах экономит батарею) и очень крупный текст; девять — 3 × 3
  { id: "garden", name: "Сад", theme: "dark", text: "normal", palette: "emerald", look: "lens", bg: "warm" },
  { id: "night", name: "Ночь", theme: "dark", text: "normal", palette: "gold", look: "now", bg: "black" },
  { id: "large", name: "Крупно", theme: "light", text: "huge", palette: "gold", look: "now" },
];
export const FIELDS = ["theme", "text", "palette", "look", "bg"];

const same = (k, a, b) => (k === "palette" ? samePalette(a, b) : a === b);

/** Чем черновик отличается от текущего: список полей. Тема «Авто» — не «тёмная» и не «светлая»: выбор темы руками
 *  её снимает, поэтому считается отличием. */
export function draftDiff(cur, draft) {
  if (!draft) return [];
  return FIELDS.filter((k) => draft[k] != null && !same(k, cur[k], draft[k]));
}

/** Текущие настройки совпадают со стилем? Поля, которых у стиля нет (фон у светлых), не сравниваются. */
export function matchStyle(cur, st) {
  return FIELDS.every((k) => st[k] == null || same(k, cur[k], st[k]));
}

/** Стиль, который сейчас в силе (с учётом черновика), или null. */
export function styleOf(view) {
  return STYLES.find((st) => matchStyle(view, st)) || null;
}

/** Черновик без полей, которые совпали с текущими (после «сразу»-переключателей). Пустой — null. */
export function pruneDraft(cur, draft) {
  if (!draft) return null;
  const keep = draftDiff(cur, draft);
  if (!keep.length) return null;
  const out = { label: draft.label || null };
  for (const k of keep) out[k] = draft[k];
  return out;
}

export const THEME_WORD = { dark: "тёмная", light: "светлая", auto: "как на телефоне" };
export const TEXT_WORD = { normal: "обычный", big: "крупный", huge: "очень крупный" };
export const BG_WORD = { warm: "тёплый", graphite: "графит", black: "чёрный" };
export const LOOK_WORD = { lens: "«Линза»", now: "«Классика»" };
const paletteWord = (p) => { const x = paletteOf(p); return x ? (x.id === CUSTOM_ID ? "свой" : "«" + x.name + "»") : ""; };

/** Что поменяется: «тема светлая, текст крупный, цвет «Сапфир», вид «Классика»». */
export function describeDraft(cur, draft) {
  const parts = [];
  for (const k of draftDiff(cur, draft)) {
    if (k === "theme") parts.push("тема " + THEME_WORD[draft.theme]);
    if (k === "text") parts.push("текст " + TEXT_WORD[draft.text]);
    if (k === "palette") parts.push("цвет " + paletteWord(draft.palette));
    if (k === "look") parts.push("вид " + LOOK_WORD[draft.look]);
    if (k === "bg") parts.push("фон " + BG_WORD[draft.bg]);
  }
  return parts.join(", ");
}

/** Нужен ли перезапуск: только при смене цвета. */
export const needsRestart = (cur, draft) => draftDiff(cur, draft).includes("palette");

export { PALETTES };
