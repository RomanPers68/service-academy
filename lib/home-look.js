// lib/home-look.js — v101 (Доп. 414): вид главной «Линза» — общий элемент на весь экран. Владелец (29.10) про новую главную
// (сеть одним экраном, лига, сетка инструментов): «твой вариант мне не понравился. Если это будет приближенно к тому, что
// есть, но более красиво, с каким-то общим элементом, который будет роднить весь экран, и будет радовать глаз, то
// возможно». Раскладка и содержимое прежние, меняется только вид. Из показанных вариантов («Линза», «Строчка», «Меню»,
// потом ещё «Хрусталь» и «Оправа») выбрана «Линза»: всё круглое на главной (медальоны дня, инструменты, SOS, треки,
// «Начать» в приглашении) — одно матовое золотистое стекло с золотым ободком и тонким кольцом, как кнопка AI; карточки —
// тем же стеклом с той же кромкой и тёплым светом слева сверху. Стили — ui/home-look.jsx.
// «Как сейчас» (now) остаётся запасным видом: localStorage sa_home_look = "now" — прежний вид главной (в демо —
// переключатель «Вид»). Подгонка главной под экран (lib/home-fit.js) — в обоих видах.
// v243 (Доп. 569): ещё пять видов — владелец: «нужно добавить больше вариаций вида» → «Все 5». Это «Линза» с другим
// материалом: та же раскладка и те же метки (data-lens…), класс sa-lens на <html> остаётся, сверху — sa-lk-<вид>, он
// меняет переменные стекла и добавляет своё (ui/look-skins.js). «Классика» (now) — без линз, как была.
// v252 (Доп. 578): ещё три материала — «Мрамор», «Дерево», «Бархат» (lib/materials.js). Владелец: «Ну давай ещё
// поработаем над разнообразием и красотой😉» → «Живые материалы».
// v258 (Доп. 584): «Пастель» — по картинкам владельца: сплошные карточки, круглые кнопки с мягкой тенью, синие акценты
// (lib/materials.js PASTEL, ui/look-skins.js pastelCss); текст в ней — холодными чернилами (lib/ink.js).
export const SKINS = ["frost", "paper", "brass", "neon", "line", "marble", "wood", "velvet", "pastel", "relief", "blot", "moss"];   // v259: и «Рельеф», «Клякса», «Мох»
export const LOOKS = ["now", "lens", ...SKINS];
export const LOOK_NAMES = { now: "как сейчас", lens: "Линза", frost: "Матовое стекло", paper: "Бумага", brass: "Латунь", neon: "Неон", line: "Контур",
  marble: "Мрамор", wood: "Дерево", velvet: "Бархат", pastel: "Пастель", relief: "Рельеф", blot: "Клякса", moss: "Мох" };
export const LOOK_KEY = "sa_home_look";
export const LOOK_DEFAULT = "lens";
export const LOOK_EVENT = "sa:home-look";

const store = (s) => s || (typeof localStorage !== "undefined" ? localStorage : null);

/** Вид главной: один из LOOKS; неизвестное или пустое — LOOK_DEFAULT. */
export function homeLook(storage) {
  try { const v = store(storage) ? store(storage).getItem(LOOK_KEY) : null; return LOOKS.includes(v) ? v : LOOK_DEFAULT; }
  catch (e) { return LOOK_DEFAULT; }
}
export function setHomeLook(v, storage) {
  const x = LOOKS.includes(v) ? v : LOOK_DEFAULT;
  try { const s = store(storage); if (s) s.setItem(LOOK_KEY, x); } catch (e) {}
  try { if (typeof window !== "undefined" && window.dispatchEvent) window.dispatchEvent(new Event(LOOK_EVENT)); } catch (e) {}
  return x;
}
/** Следующий вид по кругу. */
export const nextLook = (v) => LOOKS[(LOOKS.indexOf(LOOKS.includes(v) ? v : LOOK_DEFAULT) + 1) % LOOKS.length];
/** Классы на корне главной: «Линза» — sa-look sa-look-lens; «как сейчас» — без класса (прежний вид). */
export const lookClass = (v) => (lensOn(v) ? " sa-look sa-look-lens" : "");   // v243: и у видов поверх «Линзы»
// v102 (Доп. 415): «Линза» на всех экранах — класс sa-lens на <html> (ставит App): что на экранах уже круглое (кнопка
// «назад», поиск, стрелки, кружки значков, номера, аватарки) — то же стекло с золотым ободком и тонким кольцом, что на
// главной. Новых плашек под значками нет: значки без плашек убраны намеренно (v78). Стили — ui/home-look.jsx.
export const LENS_CLASS = "sa-lens";
/** Линза на всех экранах — в виде «Линза» и в видах поверх неё (v243); «как сейчас» — экраны прежние. */
export function lensOn(v) { return v === "lens" || SKINS.includes(v); }
/** v243: класс материала на <html> (sa-lk-frost…) или null — у «Линзы» и «Классики» его нет. */
export const skinClass = (v) => (SKINS.includes(v) ? "sa-lk-" + v : null);

// ── v243 (Доп. 569): углы и плотность — две строки к виду («И 2 строки к виду») ────────────────────────────────────
// Углы: мягкие (как было) или строгие — карточки, плитки и кнопки скруглены меньше; кружки остаются кругами.
// Плотность: просторно (как было) или компактно — меньше воздуха в карточках и между ними, на экран влезает больше.
// Это настройки телефона, как вид: localStorage, событие — и App сразу ставит класс на <html> (ui/look-skins.js).
export const CORNERS = ["soft", "strict"], DENSITIES = ["airy", "dense"];
export const CORNER_KEY = "sa_corners", DENSITY_KEY = "sa_density", SHAPE_EVENT = "sa:shape";
const pick = (key, list, storage) => { try { const v = store(storage) ? store(storage).getItem(key) : null; return list.includes(v) ? v : list[0]; } catch (e) { return list[0]; } };
const put = (key, list, v, storage) => {
  const x = list.includes(v) ? v : list[0];
  try { const s = store(storage); if (s) { if (x === list[0]) s.removeItem(key); else s.setItem(key, x); } } catch (e) {}
  try { if (typeof window !== "undefined" && window.dispatchEvent) window.dispatchEvent(new Event(SHAPE_EVENT)); } catch (e) {}
  return x;
};
export const corners = (storage) => pick(CORNER_KEY, CORNERS, storage);
export const density = (storage) => pick(DENSITY_KEY, DENSITIES, storage);
export const setCorners = (v, storage) => put(CORNER_KEY, CORNERS, v, storage);
export const setDensity = (v, storage) => put(DENSITY_KEY, DENSITIES, v, storage);
export const CORNER_CLASS = "sa-corner-strict", DENSE_CLASS = "sa-dense";
