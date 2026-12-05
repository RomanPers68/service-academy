// lib/look-default.js — v259: стиль для всех. Владелец: «И нужно добавить мне возможность закреплять выбранную мной тему,
// что бы она отображалась у всех как стоковая. Я имею ввиду для тех кто только зашел или же не менял ещё интерфейс».
//
// Как работает. Руководитель сети (is_admin) во «Внешнем виде» закрепляет свой вид «для всех»: тема, цвет, вид, фоны,
// картинка, шрифт, контраст, углы и плотность (DEF_KEYS; размер текста, спокойный режим, главная и свои стили — личное,
// их нет). Сервер хранит одну запись (этап 85: look_default_get, look_default_set). У каждого телефона она — основа:
// чего человек сам не выбирал, то берётся из неё. Кто только пришёл или ничего не менял — видит закреплённое целиком;
// кто что-то поменял — своё поверх него. Сменили закреплённое — у всех меняется то, что они не трогали; сняли — то, что
// не трогали, возвращается к виду приложения.
// Что человек выбрал сам, видно по его снимку (lib/look-sync.js lookSnap): там нет значений «как было» и значений,
// которые пришли из закреплённого (они записаны в APPLIED_KEY). Поэтому закреплённое не уходит на сервер как его выбор.
// Чистые функции — для тестов в Node.

export const DEF_KEYS = ["sa_a11y", "sa_theme_auto", "sa_palette", "sa_bg", "sa_home_look", "sa_corners", "sa_density", "sa_bg_light", "sa_wall",
  "sa_font", "sa_contrast", "sa_style_base", "sa_details"];   // v265 (Доп. 591): и детали вида
export const DEF_KEY = "sa_look_def";          // закреплённое (память телефона): { data, at }
export const APPLIED_KEY = "sa_look_def_on";   // что из закреплённого лежит сейчас в памяти телефона: ключ → значение
export const DEF_EVENT = "sa:look-def";        // закреплённое пришло или сменилось
const VAL_MAX = 200;

const rd = (s, k) => { try { return s ? s.getItem(k) : null; } catch (e) { return null; } };
const ls = () => (typeof localStorage !== "undefined" ? localStorage : null);
const parse = (v) => { try { const o = JSON.parse(v || "null"); return o && typeof o === "object" && !Array.isArray(o) ? o : null; } catch (e) { return null; } };

/** Только известные ключи-строки; «Авто» — без темы; свой цвет не закрепляется (у остальных его оттенка нет). */
export function cleanDef(d) {
  const out = {};
  if (!d || typeof d !== "object" || Array.isArray(d)) return out;
  for (const k of DEF_KEYS) { const v = d[k]; if (typeof v === "string" && v && v.length <= VAL_MAX) out[k] = v; }
  if (out.sa_theme_auto === "1") delete out.sa_a11y;
  if (out.sa_palette === "custom") delete out.sa_palette;
  return out;
}
/** Закреплённое в памяти телефона ({} — нет). */
export function lookDefault(s = ls()) { const o = parse(rd(s, DEF_KEY)); return cleanDef(o && o.data); }
export function lookDefaultAt(s = ls()) { const o = parse(rd(s, DEF_KEY)); return o && Number(o.at) || 0; }
export function writeDefault(data, at = 0, s = ls()) {
  try { if (!s) return; const d = cleanDef(data); if (Object.keys(d).length) s.setItem(DEF_KEY, JSON.stringify({ data: d, at: Number(at) || 0 })); else s.removeItem(DEF_KEY); } catch (e) {}
}
export function appliedDefault(s = ls()) { const o = parse(rd(s, APPLIED_KEY)); const out = {}; if (o) for (const k of DEF_KEYS) if (typeof o[k] === "string") out[k] = o[k]; return out; }
export function writeApplied(o, s = ls()) { try { if (!s) return; if (o && Object.keys(o).length) s.setItem(APPLIED_KEY, JSON.stringify(o)); else s.removeItem(APPLIED_KEY); } catch (e) {} }

/** Что положить в память телефона: закреплённое, поверх — выбранное человеком. И что из этого — от закреплённого. */
export function mergeDefault(def, own) {
  const d = cleanDef(def), o = own || {};
  const data = { ...d, ...o };
  if (o.sa_theme_auto === "1" || (data.sa_theme_auto === "1" && o.sa_a11y == null)) delete data.sa_a11y;   // «Авто» — тема от телефона
  if (o.sa_a11y != null && o.sa_theme_auto == null) delete data.sa_theme_auto;   // тему человек выбрал сам — «Авто» закреплённого не мешает
  const applied = {};
  for (const k of DEF_KEYS) if (d[k] != null && o[k] == null && data[k] === d[k]) applied[k] = d[k];
  return { data, applied };
}

// вид приложения «как было» по этим ключам (как PLAIN в lib/look-sync.js): закрепляется и он — иначе у тех, кто
// ничего не менял, остался бы прежний закреплённый
export const DEF_PLAIN = { sa_bg: "warm", sa_home_look: "lens", sa_corners: "soft", sa_density: "airy", sa_bg_light: "cream", sa_wall: "none", sa_font: "serif", sa_contrast: "normal", sa_details: "auto" };
/** Снимок для закрепления: текущий вид этого телефона по DEF_KEYS — всё явно (и «как было», и цвет, даже «Золото»). */
export function pinSnap(s = ls(), palette = null) {
  const out = { ...DEF_PLAIN };
  for (const k of DEF_KEYS) { const v = rd(s, k); if (typeof v === "string" && v) out[k] = v; }
  if (palette) out.sa_palette = palette;
  if (out.sa_theme_auto !== "1") { out.sa_theme_auto = "0"; out.sa_a11y = out.sa_a11y === "1" ? "1" : "0"; }
  return cleanDef(out);
}

/** Закреплённое — полями «Внешнего вида» (для «Вернуть как было» и сравнения): тема, цвет, вид, фоны, картинка… */
export function defView(def, base) {
  const d = cleanDef(def), v = { ...base };
  if (d.sa_theme_auto === "1") v.theme = "auto"; else if (d.sa_a11y != null) v.theme = d.sa_a11y === "1" ? "light" : "dark";
  const map = { sa_palette: "palette", sa_home_look: "look", sa_bg: "bg", sa_corners: "corners", sa_density: "density", sa_bg_light: "lbg", sa_wall: "wall", sa_font: "font", sa_contrast: "contrast", sa_details: "details" };
  for (const [k, f] of Object.entries(map)) if (d[k] != null) v[f] = d[k];
  return v;
}
