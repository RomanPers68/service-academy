// lib/appearance.js — v239 (Доп. 565): готовые стили «Внешнего вида», «Вернуть как было» и примерка.
// Владелец (03.12): «Давай сделаем его более гибким и удобным. Что бы вариаций настройки было больше и разнообразнее.
// Ну и при этом должно все настраиваться интуитивно понятно» — из предложенного: «Да, давай все».
// Стиль — набор из темы, размера текста, цвета и вида. Тап по стилю не меняет приложение сразу: он встаёт в примерку
// (мини-главная наверху экрана), снизу — плашка «Применить». Тема, текст и вид по отдельности меняются сразу, как
// раньше; цвет — через примерку, потому что после него приложение перезапускается.
// Чистые функции: их проверяют тесты в Node.
import { PALETTES, CUSTOM_ID, samePalette, paletteOf } from "./palette.js";

// v240 (Доп. 566): и фон тёмной темы (bg: тёплый, графит, чёрный)
// v244 (Доп. 570): и углы с плотностью (v243) — свои стили помнят их, «Вернуть как было» возвращает
// v246 (Доп. 572): и фон светлой темы (lbg), и картинка под стеклом (wall)
export const DEFAULTS = { theme: "dark", text: "normal", palette: "gold", look: "lens", bg: "warm", corners: "soft", density: "airy", lbg: "cream", wall: "none" };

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
  // v244 (Доп. 570): владелец — «Мне вообще зашла ночь в сочетании матового стекла»: «Полночь» — чёрный фон и «Матовое
  // стекло». И ещё два с видами v243, чтобы ряды были ровные (двенадцать — 3 × 4): светлая «Бумага» и «Неон» на чёрном
  { id: "midnight", name: "Полночь", theme: "dark", text: "normal", palette: "gold", look: "frost", bg: "black" },
  { id: "bistro", name: "Бистро", theme: "light", text: "normal", palette: "copper", look: "paper" },
  { id: "sign", name: "Вывеска", theme: "dark", text: "normal", palette: "rose", look: "neon", bg: "black" },
];
// v244: углы и плотность — тоже поля; у готовых стилей их нет (не трогают), у своих и у «как было» — есть
export const FIELDS = ["theme", "text", "palette", "look", "bg", "corners", "density", "lbg", "wall"];   // v246: и lbg, wall — у готовых их нет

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
export const LOOK_WORD = { lens: "«Линза»", now: "«Классика»", frost: "«Матовое стекло»", paper: "«Бумага»", brass: "«Латунь»", neon: "«Неон»", line: "«Контур»" };   // v244: и виды v243
export const CORNER_WORD = { soft: "мягкие", strict: "строгие" }, DENSITY_WORD = { airy: "просторные", dense: "компактные" };
export const LBG_WORD = { cream: "сливки", white: "белый", linen: "лён", gray: "серый" };   // v246
export const WALL_WORD = { none: "без картинки", sea: "картинка «Море»", hall: "картинка «Зал»", sunset: "картинка «Закат»", garden: "картинка «Сад»", own: "своё фото" };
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
    if (k === "corners") parts.push("углы " + CORNER_WORD[draft.corners]);
    if (k === "density") parts.push("карточки " + DENSITY_WORD[draft.density]);
    if (k === "lbg") parts.push("светлый фон «" + LBG_WORD[draft.lbg][0].toUpperCase() + LBG_WORD[draft.lbg].slice(1) + "»");
    if (k === "wall") parts.push(WALL_WORD[draft.wall]);
  }
  return parts.join(", ");
}

/** Нужен ли перезапуск: только при смене цвета. */
export const needsRestart = (cur, draft) => draftDiff(cur, draft).includes("palette");

export { PALETTES };
