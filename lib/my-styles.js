// lib/my-styles.js — v244 (Доп. 570): свои стили — сочетания под своим именем.
// Владелец (04.12): «как думаешь что мы упустили, что бы кастом интерфейса стал более гибким, удобным и красивым?» —
// из восьми предложений: «По классике, все 8». Первое — свои стили: тема, текст, цвет, фон, вид, углы и плотность
// сохраняются под именем. Во «Внешнем виде» они плитками над готовыми (тап — в примерку, «Применить»), а долгое нажатие
// на кисть наверху переключает их по кругу на любом экране (App.jsx).
// Хранятся в телефоне (sa_my_styles) и вместе с остальным видом — в профиле (lib/look-sync.js), поэтому переезжают на
// новый телефон. Чистые функции: их проверяют тесты в Node.
import { matchStyle } from "./appearance.js";
import { PALETTES, makeCustom, CUSTOM_ID } from "./palette.js";
import { LOOKS, CORNERS, DENSITIES } from "./home-look.js";
import { BACKDROPS, LIGHT_BGS } from "./backdrop.js";
import { WALLS } from "./wallpaper.js";
import { TEXT_LEVELS } from "./textsize.js";

export const MY_KEY = "sa_my_styles";
export const MY_EVENT = "sa:my-styles";
export const MY_MAX = 6;        // больше в один экран не влезает, а по кругу листать долго
export const NAME_MAX = 24;
const THEMES = ["dark", "light", "auto"];

const read = (k) => { try { return typeof localStorage !== "undefined" ? localStorage.getItem(k) : null; } catch (e) { return null; } };
const store = (s) => s || (typeof localStorage !== "undefined" ? localStorage : null);

/** Имя: пробелы схлопнуты, не длиннее NAME_MAX. */
export const cleanName = (s) => String(s == null ? "" : s).replace(/\s+/g, " ").trim().slice(0, NAME_MAX);

// цвет стиля: готовая палитра — id, свой цвет — makeCustom(оттенок, насыщенность). "custom" строкой не годится: оттенок
// неизвестен
const cleanPalette = (p) => {
  if (p && typeof p === "object" && isFinite(p.hue) && isFinite(p.chroma)) return makeCustom(p.hue, p.chroma);
  return typeof p === "string" && p !== CUSTOM_ID && PALETTES.some((x) => x.id === p) ? p : null;
};

/** Стиль из памяти или с сервера — проверенный, или null. Углы и плотность по умолчанию — как было. */
export function cleanStyle(x) {
  if (!x || typeof x !== "object") return null;
  const st = {
    id: typeof x.id === "string" && /^[a-z0-9]{1,16}$/.test(x.id) ? x.id : null,
    name: cleanName(x.name),
    theme: THEMES.includes(x.theme) ? x.theme : null,
    text: TEXT_LEVELS.includes(x.text) ? x.text : null,
    palette: cleanPalette(x.palette),
    look: LOOKS.includes(x.look) ? x.look : null,
    bg: BACKDROPS.includes(x.bg) ? x.bg : "warm",
    corners: CORNERS.includes(x.corners) ? x.corners : CORNERS[0],
    density: DENSITIES.includes(x.density) ? x.density : DENSITIES[0],
    lbg: LIGHT_BGS.includes(x.lbg) ? x.lbg : "cream",   // v246: фон светлой темы и картинка (у стилей v244 — как было)
    wall: WALLS.includes(x.wall) ? x.wall : "none",
  };
  return st.id && st.name && st.theme && st.text && st.palette && st.look ? st : null;
}

/** Свои стили: не больше MY_MAX, без повторов id. */
export function myStyles(get = read) {
  let arr = null;
  try { arr = JSON.parse(get(MY_KEY) || "null"); } catch (e) { arr = null; }
  if (!Array.isArray(arr)) return [];
  const out = [], ids = new Set();
  for (const x of arr) {
    const st = cleanStyle(x);
    if (st && !ids.has(st.id)) { ids.add(st.id); out.push(st); }
    if (out.length >= MY_MAX) break;
  }
  return out;
}

// в памяти — коротко: свой цвет — только оттенок и насыщенность
const pack = (st) => ({ id: st.id, name: st.name, theme: st.theme, text: st.text,
  palette: typeof st.palette === "object" ? { hue: st.palette.hue, chroma: st.palette.chroma } : st.palette,
  look: st.look, bg: st.bg, corners: st.corners, density: st.density, lbg: st.lbg, wall: st.wall });

/** Записать список (пустой — ключ убирается) и сказать экранам. Ответ — что записано. */
export function writeMyStyles(list, storage) {
  const arr = (list || []).map(cleanStyle).filter(Boolean).slice(0, MY_MAX);
  try { const s = store(storage); if (s) { if (arr.length) s.setItem(MY_KEY, JSON.stringify(arr.map(pack))); else s.removeItem(MY_KEY); } } catch (e) {}
  try { if (typeof window !== "undefined" && window.dispatchEvent) window.dispatchEvent(new Event(MY_EVENT)); } catch (e) {}
  return arr;
}

/** Имя по умолчанию: «Мой стиль 1», «Мой стиль 2»… — первое свободное. */
export function autoName(list) {
  const used = new Set((list || []).map((s) => s.name));
  for (let i = 1; ; i++) { const n = "Мой стиль " + i; if (!used.has(n)) return n; }
}
const newId = (list) => {
  const ids = new Set((list || []).map((s) => s.id));
  for (;;) { const id = Math.random().toString(36).slice(2, 10); if (id && !ids.has(id)) return id; }
};

/** Добавить вид (тема, текст, цвет, вид, фон, углы, плотность) под именем. Ответ — новый список или null: мест нет
 *  или вид негодный. Пустое имя — autoName. */
export function addMyStyle(list, view, name, id) {
  const cur = list || [];
  if (cur.length >= MY_MAX) return null;
  const st = cleanStyle({ ...view, id: id || newId(cur), name: cleanName(name) || autoName(cur) });
  return st ? [...cur, st] : null;
}
/** Переименовать; пустое имя — как было. */
export const renameMyStyle = (list, id, name) => { const n = cleanName(name); return n ? list.map((s) => (s.id === id ? { ...s, name: n } : s)) : list; };
export const removeMyStyle = (list, id) => list.filter((s) => s.id !== id);
/** Вернуть удалённый на его место. */
export const restoreMyStyle = (list, st, at) => (list.some((s) => s.id === st.id) || list.length >= MY_MAX ? list : [...list.slice(0, at), st, ...list.slice(at)]);

/** Какой из своих стилей сейчас в силе (совпали все поля) или null. */
export const myStyleOf = (list, view) => (list || []).find((s) => matchStyle(view, s)) || null;
/** Следующий по кругу после того, что в силе; ничего не в силе — первый. */
export function nextMyStyle(list, view) {
  if (!list || !list.length) return null;
  const i = list.findIndex((s) => matchStyle(view, s));
  return list[(i + 1) % list.length];
}
