// lib/appearance.js — v239 (Доп. 565): готовые стили «Внешнего вида», «Вернуть как было» и примерка.
// Владелец (03.12): «Давай сделаем его более гибким и удобным. Что бы вариаций настройки было больше и разнообразнее.
// Ну и при этом должно все настраиваться интуитивно понятно» — из предложенного: «Да, давай все».
// Стиль — набор из темы, размера текста, цвета и вида. Тап по стилю не меняет приложение сразу: он встаёт в примерку
// (мини-главная наверху экрана), снизу — плашка «Применить». Тема, текст и вид по отдельности меняются сразу, как
// раньше; цвет — через примерку, потому что после него приложение перезапускается.
// Чистые функции: их проверяют тесты в Node.
import { PALETTES, CUSTOM_ID, samePalette, paletteOf } from "./palette.js";
import { normDetails, describeDetails, DETAILS_AUTO } from "./details.js";   // v265 (Доп. 591): детали вида

// v240 (Доп. 566): и фон тёмной темы (bg: тёплый, графит, чёрный)
// v244 (Доп. 570): и углы с плотностью (v243) — свои стили помнят их, «Вернуть как было» возвращает
// v246 (Доп. 572): и фон светлой темы (lbg), и картинка под стеклом (wall)
// v248 (Доп. 574): и шрифт (с засечками, без засечек), и контраст (обычный, высокий)
// v265 (Доп. 591): и детали вида (lib/details.js) — одной строкой; «auto» — всё как у вида
export const DEFAULTS = { theme: "dark", text: "normal", palette: "gold", look: "lens", bg: "warm", corners: "soft", density: "airy", lbg: "cream", wall: "none", font: "serif", contrast: "normal",
  details: DETAILS_AUTO };

// порядок — от фирменного к спокойным и светлым; у каждого стиля свой характер. У светлых фона нет: фон — тёмной темы,
// светлый стиль его не трогает.
// v248 (Доп. 574), владелец: «Не получается миксовать стили. Нажимаю на ночь, с линзой, а он переключает на полночь. В
// общем и целом редактор интерфейса должен бы гибким. Что бы сам под себя подобрал стиль. Без ограничений😉». Стиль
// задаёт только то, что делает его собой: тему, цвет, вид и фон тёмной темы. Размер текста — только у стилей про чтение
// («Для чтения», «Крупно», «Терраса»), шрифт — у «Модерна» и «Сканди», контраст — у «Террасы». Остальное — твоё и
// стилем не сбрасывается. Последний выбранный стиль — основа (BASE_KEY ниже): он остаётся отмеченным, правки поверх видны
// словами, отметка не перескакивает на другой стиль
export const STYLES = [
  { id: "brand", name: "Фирменный", theme: "dark", palette: "gold", look: "lens", bg: "warm" },
  { id: "read", name: "Для чтения", theme: "light", text: "big", palette: "gold", look: "lens" },
  { id: "strict", name: "Строгий", theme: "dark", palette: "champagne", look: "now", bg: "graphite" },
  { id: "sea", name: "Море", theme: "dark", palette: "sapphire", look: "lens", bg: "graphite" },
  { id: "sunset", name: "Закат", theme: "dark", palette: "copper", look: "lens", bg: "warm" },
  { id: "powder", name: "Пудра", theme: "light", palette: "rose", look: "now" },
  // v240: ещё три — изумруд, ночная смена на чёрном (на OLED-экранах экономит батарею) и очень крупный текст; девять — 3 × 3
  { id: "garden", name: "Сад", theme: "dark", palette: "emerald", look: "lens", bg: "warm" },
  { id: "night", name: "Ночь", theme: "dark", palette: "gold", look: "now", bg: "black" },
  { id: "large", name: "Крупно", theme: "light", text: "huge", palette: "gold", look: "now" },
  // v244 (Доп. 570): владелец — «Мне вообще зашла ночь в сочетании матового стекла»: «Полночь» — чёрный фон и «Матовое
  // стекло». И ещё два с видами v243, чтобы ряды были ровные (двенадцать — 3 × 4): светлая «Бумага» и «Неон» на чёрном
  { id: "midnight", name: "Полночь", theme: "dark", palette: "gold", look: "frost", bg: "black" },
  { id: "bistro", name: "Бистро", theme: "light", palette: "copper", look: "paper" },
  { id: "sign", name: "Вывеска", theme: "dark", palette: "rose", look: "neon", bg: "black" },
  // v248 (Доп. 574): ещё три, ряды ровные (пятнадцать — 3 × 5): «Терраса» — светлая, крупно и высокий контраст для
  // яркого света; «Модерн» и «Сканди» — без засечек, тёмный на чёрном и светлый
  { id: "terrace", name: "Терраса", theme: "light", text: "big", palette: "emerald", look: "now", contrast: "high" },
  { id: "modern", name: "Модерн", theme: "dark", palette: "champagne", look: "line", bg: "black", font: "sans" },
  { id: "nordic", name: "Сканди", theme: "light", palette: "sapphire", look: "frost", font: "sans" },
  // v252 (Доп. 578): три с новыми материалами, ряды снова ровные (восемнадцать — 3 × 6): «Галерея» — светлый мрамор,
  // «Камин» — орех на тёплом фоне, «Театр» — бархат цвета розы на чёрном
  { id: "gallery", name: "Галерея", theme: "light", palette: "champagne", look: "marble" },
  { id: "hearth", name: "Камин", theme: "dark", palette: "copper", look: "wood", bg: "warm" },
  { id: "theatre", name: "Театр", theme: "dark", palette: "rose", look: "velvet", bg: "black" },
  // v258 (Доп. 584): «Пастель» по картинкам владельца («Оба прекрасны☺️ Делаем😉») — светлая и ночная: вид «Пастель», цвет
  // «Небо», своя картинка; у ночной — синий фон. Третий — «Небо»: синий фон и «Линза» без картинки. Ряды ровные (3 × 7)
  { id: "pastel", name: "Пастель", theme: "light", palette: "sky", look: "pastel", lbg: "white", wall: "pastel", font: "sans" },
  { id: "pastelnight", name: "Ночная пастель", theme: "dark", palette: "sky", look: "pastel", bg: "navy", wall: "pastel", font: "sans" },
  { id: "sky", name: "Небо", theme: "dark", palette: "sky", look: "lens", bg: "navy" },
  // v259: розовая пастель по примеру владельца («Уж очень понравились подобные стили🥺»): «Рассвет» — светлая, «Сумерки» —
  // ночная; вид «Пастель», цвет «Коралл», картинка «Горы»
  { id: "dawn", name: "Рассвет", theme: "light", palette: "coral", look: "pastel", lbg: "white", wall: "peaks", font: "serif" },
  { id: "dusk", name: "Сумерки", theme: "dark", palette: "coral", look: "pastel", bg: "navy", wall: "peaks", font: "serif" },
  // v259: «Рельеф» — неоморфизм по примеру владельца; светлый на льне, ночной на графите; цвет «Бирюза»
  { id: "relief", name: "Рельеф", theme: "light", palette: "teal", look: "relief", lbg: "linen", font: "sans" },
  { id: "reliefnight", name: "Ночной рельеф", theme: "dark", palette: "teal", look: "relief", bg: "graphite", font: "sans" },
  // v259: «Клякса» — чернила и персик по примеру владельца; светлая и ночная, картинка «Кляксы», цвет «Медь»
  { id: "blot", name: "Клякса", theme: "light", palette: "copper", look: "blot", lbg: "white", wall: "blots", font: "sans" },
  { id: "blotnight", name: "Ночная клякса", theme: "dark", palette: "copper", look: "blot", bg: "black", wall: "blots", font: "sans" },
  // v259: «Мох» — два примера владельца в одном: слоновая кость, хвоя и медь; ночной — на тёмной хвое; «Терракота» — тот же
  // вид на льне с цветом «Медь» (бежевое и медное первого примера). Ряды ровные (3 × 10)
  { id: "moss", name: "Мох", theme: "light", palette: "forest", look: "moss", lbg: "white", wall: "leaves", font: "serif" },
  { id: "mossnight", name: "Ночной мох", theme: "dark", palette: "forest", look: "moss", bg: "forest", wall: "leaves", font: "serif" },
  { id: "terracotta", name: "Терракота", theme: "light", palette: "copper", look: "moss", lbg: "linen", font: "serif" },
  // v263 (Доп. 589): у новых стилей и свой шрифт. Владелец:
  // «Главное, что бы каждая темя имела индивидуальность не только в цвете но и в общем стиле😉»
  // «Пастель», «Рельеф», «Клякса» — без засечек; «Рассвет», «Сумерки», «Мох», «Терракота» — с засечками
];
// v265 (Доп. 591): готовый стиль сбрасывает детали — владелец выбрал «Сбрасывать»: стиль выглядит ровно как задуман,
// свою смесь можно сохранить в «Мои стили». Поэтому у каждого готового стиля детали — «как у вида»
for (const st of STYLES) st.details = DETAILS_AUTO;
// v244: углы и плотность — тоже поля; у готовых стилей их нет (не трогают), у своих и у «как было» — есть
export const FIELDS = ["theme", "text", "palette", "look", "bg", "corners", "density", "lbg", "wall", "font", "contrast", "details"];   // v246: и lbg, wall — у готовых их нет; v248: шрифт и контраст; v265: детали

// v265: детали сравниваются строкой в одном порядке (нет поля — «как у вида»)
const same = (k, a, b) => (k === "palette" ? samePalette(a, b) : k === "details" ? normDetails(a) === normDetails(b) : a === b);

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
export const BG_WORD = { warm: "тёплый", graphite: "графит", black: "чёрный", navy: "синий", forest: "хвоя" };   // v258: и синий; v259: и хвоя
export const LOOK_WORD = { lens: "«Линза»", now: "«Классика»", frost: "«Матовое стекло»", paper: "«Бумага»", brass: "«Латунь»", neon: "«Неон»", line: "«Контур»", marble: "«Мрамор»", wood: "«Дерево»", velvet: "«Бархат»", pastel: "«Пастель»", relief: "«Рельеф»", blot: "«Клякса»", moss: "«Мох»" };   // v244: и виды v243; v258: и «Пастель»
export const CORNER_WORD = { soft: "мягкие", strict: "строгие" }, DENSITY_WORD = { airy: "просторные", dense: "компактные" };
export const LBG_WORD = { cream: "сливки", white: "белый", linen: "лён", gray: "серый" };   // v246
export const WALL_WORD = { none: "без картинки", kamchatka: "картинка «Камчатка»", aurora: "картинка «Сияние»", ocean: "картинка «Тихий океан»",   // v254
  sea: "картинка «Море»", hall: "картинка «Зал»", pastel: "картинка «Пастель»", peaks: "картинка «Горы»", blots: "картинка «Кляксы»", leaves: "картинка «Листья»", sunset: "картинка «Закат»", garden: "картинка «Сад»", own: "своё фото" };
export const FONT_WORD = { serif: "шрифт с засечками", sans: "шрифт без засечек" }, CONTRAST_WORD = { normal: "контраст обычный", high: "контраст высокий" };   // v248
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
    if (k === "font") parts.push(FONT_WORD[draft.font]);
    if (k === "contrast") parts.push(CONTRAST_WORD[draft.contrast]);
    if (k === "details") parts.push(normDetails(draft.details) === DETAILS_AUTO ? "детали как у вида" : describeDetails(draft.details));   // v265
  }
  return parts.join(", ");
}

/** Нужен ли перезапуск: только при смене цвета. */
export const needsRestart = (cur, draft) => draftDiff(cur, draft).includes("palette");

// ── v248 (Доп. 574): основа и правки поверх ──────────────────────────────────────────────────────────────────────────
// Основа — последний выбранный стиль: готовый (его id) или свой («my:» + id). Она в памяти телефона и в профиле
// (lib/look-sync.js). Отмечена она, даже когда поверх что-то поменяли; правки — поля, заданные у стиля, где вид другой.
// Основы нет (до v248 или стиль удалён) — как раньше: отмечается стиль, с которым вид совпадает целиком.
export const BASE_KEY = "sa_style_base";
export const BASE_EVENT = "sa:style-base";
const readLS = (k) => { try { return typeof localStorage !== "undefined" ? localStorage.getItem(k) : null; } catch (e) { return null; } };
const okKey = (v) => typeof v === "string" && /^(my:)?[a-z0-9]{1,16}$/.test(v);
/** Основа сейчас или null. */
export const styleBase = (get = readLS) => { const v = get(BASE_KEY); return okKey(v) ? v : null; };
/** Запомнить основу (null — забыть) и сказать экранам. */
export function setStyleBase(v) {
  const k = okKey(v) ? v : null;
  try { if (k) localStorage.setItem(BASE_KEY, k); else localStorage.removeItem(BASE_KEY); } catch (e) {}
  try { if (typeof window !== "undefined" && window.dispatchEvent) window.dispatchEvent(new Event(BASE_EVENT)); } catch (e) {}
  return k;
}
/** Стиль по ключу: готовый (id) или свой («my:» + id); нет такого — null. */
export function styleByKey(key, myList = []) {
  if (!okKey(key)) return null;
  if (key.startsWith("my:")) return (myList || []).find((st) => st.id === key.slice(3)) || null;
  return STYLES.find((st) => st.id === key) || null;
}
/** Правки поверх стиля: поля, заданные у стиля, где вид другой. */
export const baseChanges = (base, view) => (base ? draftDiff(view, base) : []);
/** Правки словами — значениями вида: «вид «Линза», фон графит». */
export function describeChanges(base, view) {
  const keys = baseChanges(base, view);
  if (!keys.length) return "";
  const part = {};
  for (const k of keys) part[k] = view[k];
  return describeDraft(base, part);
}
/** Что отметить: основу (среди готовых и своих), иначе стиль, с которым вид совпадает целиком (сначала свои).
 *  Ответ: { key, style, mine, changes } или null. */
export function pickedStyle(view, baseKey, myList = []) {
  let st = styleByKey(baseKey, myList), key = st ? baseKey : null;
  if (!st) { const m = (myList || []).find((x) => matchStyle(view, x)); if (m) { st = m; key = "my:" + m.id; } }
  if (!st) { const p = styleOf(view); if (p) { st = p; key = p.id; } }
  return st ? { key, style: st, mine: key.startsWith("my:"), changes: baseChanges(st, view) } : null;
}

export { PALETTES };
