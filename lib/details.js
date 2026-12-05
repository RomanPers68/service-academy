// lib/details.js — v265 (Доп. 591): детали вида — отдельными настройками. Владелец:
// «Давай в Кастомизацию добавим все элементы которые были добавлены с темами😉 что бы человек зашедший смог сделать из
// всех инструментов что-то свое😉» — из предложенного: строкой «Детали» во «Внешнем виде»; готовый стиль их сбрасывает.
//
// У видов v258–v264 свой характер (ui/look-feel.js, ui/look-shape.js, ui/look-hero.js): форма углов, объём (тени),
// подписи, нажатие, полоски прогресса и рисунок пустого экрана. Теперь каждую из шести деталей можно взять отдельно и
// смешать с любым видом: стекло «Линзы» с формой «Кляксы», подписями от руки и полосками-стебельками «Мха».
// «Как у вида» (auto) — деталь вида, как было. Выбранное, которое совпадает с родным у вида, — тоже как было.
//
// Хранение — одной строкой в памяти телефона (sa_details) и в профиле (lib/look-sync.js): «auto» — всё как у вида,
// иначе пары «ось:значение» через запятую в порядке AXES («shape:cloud,label:hand»). Поле стиля — details.
// На <html> — класс оси sa-d-<ось> (родные правила этой оси у вида выключаются) и класс значения sa-d-<ось>-<значение>
// (его правила). Классы — только у видов поверх «Линзы»: «Классика» — как была.
// Чистые функции: их проверяют тесты в Node.

export const DETAILS_KEY = "sa_details";
export const DETAILS_EVENT = "sa:details";
export const DETAILS_AUTO = "auto";
export const AXES = ["shape", "depth", "label", "press", "bar", "art"];
// значения оси; первое — «как у вида»
export const VALUES = {
  shape: ["auto", "soft", "cloud", "keys", "sticker", "leaf"],
  depth: ["auto", "flat", "glow", "keys", "sticker", "paper"],
  label: ["auto", "italic", "upright", "hand"],
  press: ["auto", "plain", "spring", "press", "stamp"],
  bar: ["auto", "thin", "cloud", "groove", "hatch", "stem"],
  art: ["auto", "none", "sky", "peaks", "key", "blots", "leaves"],
};
// короткие имена осей в классах <html>
export const AXIS_CLASS = { shape: "sh", depth: "dp", label: "lb", press: "pr", bar: "br", art: "ar" };
export const AXIS_NAMES = { shape: "Форма", depth: "Объём", label: "Подписи", press: "Нажатие", bar: "Полоски", art: "Рисунки" };
export const VALUE_NAMES = {
  shape: { auto: "Как у вида", soft: "Мягкая", cloud: "Облако", keys: "Клавиши", sticker: "Наклейка", leaf: "Лист" },
  depth: { auto: "Как у вида", own: "Свой", flat: "Плоско", glow: "Свечение", keys: "Клавиши", sticker: "Чернила", paper: "Бумага" },
  label: { auto: "Как у вида", italic: "Курсив", upright: "Прямые", hand: "От руки" },
  press: { auto: "Как у вида", plain: "Обычное", spring: "Пружинит", press: "Вдавливается", stamp: "Штамп" },
  bar: { auto: "Как у вида", thin: "Тонкие", cloud: "Облако", groove: "Желобок", hatch: "Штриховка", stem: "Стебель" },
  art: { auto: "Как у вида", none: "Без рисунка", sky: "Небо", peaks: "Горы", key: "Клавиша", blots: "Кляксы", leaves: "Листья" },
};
// что делает каждая (подпись в шторке)
export const AXIS_NOTES = {
  shape: "Углы карточек, кнопок и кружков.",
  depth: "Тени: выпуклое, плоское, наклейка или бумага.",
  label: "Маленькие подписи над блоками.",
  press: "Как кнопка отвечает пальцу.",
  bar: "Полоски прогресса в статистике и треках.",
  art: "Картинка там, где пока пусто.",
};

// родное у видов: что они делали до v265 (у прочих видов — «свой» объём, прочее — простое)
const PLAIN = { shape: "soft", depth: "own", label: "italic", press: "plain", bar: "thin", art: "none" };
const NATIVE = {
  pastel: { shape: "cloud", depth: "glow", label: "italic", press: "spring", bar: "cloud", art: "sky" },
  relief: { shape: "keys", depth: "keys", label: "upright", press: "press", bar: "groove", art: "key" },
  blot: { shape: "sticker", depth: "sticker", label: "hand", press: "stamp", bar: "hatch", art: "blots" },
  moss: { shape: "leaf", depth: "paper", label: "italic", press: "press", bar: "stem", art: "leaves" },
};
/** Родные детали вида. У «Пастели» с картинкой «Горы» («Рассвет», «Сумерки») рисунок — горы. */
export function nativeOf(look, wall = "none") {
  const n = { ...(NATIVE[look] || PLAIN) };
  if (look === "pastel" && wall === "peaks") n.art = "peaks";
  return n;
}

const blank = () => { const o = {}; for (const a of AXES) o[a] = "auto"; return o; };
/** Строка → { ось: значение }; неизвестное — «как у вида». */
export function parseDetails(s) {
  const out = blank();
  if (s && typeof s === "object") { for (const a of AXES) if (VALUES[a].includes(s[a])) out[a] = s[a]; return out; }
  if (typeof s !== "string") return out;
  for (const part of s.split(",")) {
    const i = part.indexOf(":");
    if (i < 0) continue;
    const k = part.slice(0, i).trim(), v = part.slice(i + 1).trim();
    if (VALUES[k] && VALUES[k].includes(v)) out[k] = v;
  }
  return out;
}
/** { ось: значение } → строка (только не «как у вида», в порядке AXES); всё как у вида — «auto». */
export function packDetails(o) {
  const d = parseDetails(o), parts = [];
  for (const a of AXES) if (d[a] !== "auto") parts.push(a + ":" + d[a]);
  return parts.length ? parts.join(",") : DETAILS_AUTO;
}
export const normDetails = (s) => packDetails(parseDetails(s));
/** Поменять одну деталь. */
export const withDetail = (s, axis, v) => packDetails({ ...parseDetails(s), [axis]: v });

/** Что на самом деле меняется у этого вида: { ось: значение } — только то, что не «как у вида» и не родное. */
export function overrides(look, wall, s) {
  const d = parseDetails(s), n = nativeOf(look, wall), out = {};
  for (const a of AXES) if (d[a] !== "auto" && d[a] !== n[a]) out[a] = d[a];
  return out;
}
/** Деталь, которая видна: выбранная или родная у вида. */
export function effective(look, wall, s) {
  const d = parseDetails(s), n = nativeOf(look, wall), out = {};
  for (const a of AXES) out[a] = d[a] !== "auto" ? d[a] : n[a];
  return out;
}
/** Классы на <html>: оси (родные правила выключить) и значения. */
export function detailClasses(look, wall, s) {
  const o = overrides(look, wall, s), cls = [];
  for (const a of AXES) if (o[a]) cls.push("sa-d-" + AXIS_CLASS[a], "sa-d-" + AXIS_CLASS[a] + "-" + o[a]);
  return cls;
}
/** Все классы деталей — чтобы снять лишние. */
export const ALL_DETAIL_CLASSES = AXES.flatMap((a) => ["sa-d-" + AXIS_CLASS[a], ...VALUES[a].slice(1).map((v) => "sa-d-" + AXIS_CLASS[a] + "-" + v)]);

/** Словами — для строки «Детали», «Применить» и правок поверх стиля: «форма «Облако», подписи «От руки»». */
export function describeDetails(s) {
  const d = parseDetails(s), parts = [];
  for (const a of AXES) if (d[a] !== "auto") parts.push(AXIS_NAMES[a].toLowerCase() + " «" + VALUE_NAMES[a][d[a]] + "»");
  return parts.length ? parts.join(", ") : "как у вида";
}
/** Коротко для строки списка: до двух деталей и «ещё N». */
export function shortDetails(s) {
  const d = parseDetails(s), parts = [];
  for (const a of AXES) if (d[a] !== "auto") parts.push(AXIS_NAMES[a].toLowerCase() + " " + VALUE_NAMES[a][d[a]].toLowerCase());
  if (!parts.length) return "как у вида";
  return parts.length > 2 ? parts.slice(0, 2).join(", ") + " и ещё " + (parts.length - 2) : parts.join(", ");
}

// ── память телефона ──
const store = (s) => s || (typeof localStorage !== "undefined" ? localStorage : null);
/** Детали сейчас (строка). */
export function details(storage) {
  try { const s = store(storage); return normDetails(s ? s.getItem(DETAILS_KEY) : null); } catch (e) { return DETAILS_AUTO; }
}
/** Записать (всё как у вида — ключ убирается) и сказать экранам. Ответ — что записано. */
export function setDetails(v, storage) {
  const x = normDetails(v);
  try { const s = store(storage); if (s) { if (x === DETAILS_AUTO) s.removeItem(DETAILS_KEY); else s.setItem(DETAILS_KEY, x); } } catch (e) {}
  try { if (typeof window !== "undefined" && window.dispatchEvent) window.dispatchEvent(new Event(DETAILS_EVENT)); } catch (e) {}
  return x;
}
