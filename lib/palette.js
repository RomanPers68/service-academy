// lib/palette.js — v236 (Доп. 562): палитры приложения.
// Владелец (03.12): «Насколько сложно будет добавить кастомизацию интерфейса приложения?» … «Я думал про то, что бы
// сотрудник под себя настраивал. Но и мне нравится то что ты предложил в 3 варианте. Делаем большой проект?»
// Решено: сначала настройки сотрудника (цвет из готовых палитр, размер текста, вид главной, блоки главной), потом
// стиль заведения (логотип, название, палитра), сотрудник может сменить палитру поверх стиля заведения.
//
// Как работает. Золотистые цвета интерфейса в коде обёрнуты в pcolor("#C8A96E") (обёртку ставит
// tools/claude/palette-wrap.mjs; медали, пламя свечи, вино и рисунки не трогает). pcolor() переводит цвет в оттенок
// палитры и сохраняет его относительную яркость (WCAG): контраст с фоном остаётся тем же, что у золота, и всё, что
// проверено на читаемость, читается так же. «Золото» — тот же цвет, слово в слово.
// Палитра выбирается при запуске приложения (localStorage sa_palette): модульные константы и стили собираются
// один раз, поэтому смена палитры — перезапуск (setPalette сохраняет и перезагружает страницу).
// Без зависимостей: модуль подключается раньше всех (ui/tokens.js). Имена pcolor, pcss, prgb — нарочно редкие: короткое
// pc в приложении уже есть как локальная переменная (проценты часов в графике, карточки ответа ассистента), и вызов
// цвета внутри такой функции попал бы не туда.

export const PALETTE_KEY = "sa_palette";
export const PALETTE_VENUE_KEY = "sa_palette_venue";   // стиль заведения (этап 3): сотрудник не выбирал — берём его
export const BASE_HUE = 80;   // оттенок золота #C8A96E в OKLCH
// Семья золота в OKLCH: оттенок 69,5–96 (золотые интерфейса — 76–93, тёмно-коричневые подписи светлой темы — 70–72).
// Ниже — медь, оранжевый, янтарь, выше — жёлтый и оливковый: это смысловые цвета (трек «Бар», виски, лимон,
// настроение), их не трогаем.
export const HUE_LO = 69.5, HUE_HI = 96;

// hue — оттенок OKLCH, chroma — насыщенность относительно золота. Золото без hue: цвета как есть.
export const PALETTES = [
  { id: "gold", name: "Золото", swatch: "#C8A96E" },
  { id: "champagne", name: "Шампань", hue: 88, chroma: 0.42 },
  { id: "copper", name: "Медь", hue: 52, chroma: 1.08 },
  { id: "emerald", name: "Изумруд", hue: 162, chroma: 0.82 },
  { id: "sapphire", name: "Сапфир", hue: 252, chroma: 0.78 },
  { id: "rose", name: "Роза", hue: 18, chroma: 0.9 },
];
export const PALETTE_DEFAULT = "gold";
const byId = (id) => PALETTES.find((p) => p.id === id) || null;

// ── выбор палитры ────────────────────────────────────────────────────────────────────────────────────────────
const read = (k) => { try { return typeof localStorage !== "undefined" ? localStorage.getItem(k) : null; } catch (e) { return null; } };
// страница гостя «Сказать спасибо» (?thanks=) — не сотрудника: его палитра туда не идёт, даже если ссылку
// открыли с телефона сотрудника
const guestPage = () => { try { return typeof location !== "undefined" && /[?&]thanks=/.test(location.search || ""); } catch (e) { return false; } };
/** Палитра сотрудника, иначе заведения, иначе золото. */
export function paletteChoice(get = read, guest = guestPage()) {
  const own = guest ? null : get(PALETTE_KEY), venue = get(PALETTE_VENUE_KEY);
  return byId(own) ? own : byId(venue) ? venue : PALETTE_DEFAULT;
}
let ACTIVE = byId(paletteChoice()) || byId(PALETTE_DEFAULT);
export const paletteId = () => ACTIVE.id;
export const paletteOf = (id) => byId(id);
/** Только для проверок: включить палитру без перезапуска (кэш сбрасывается). */
export function paletteForTest(id) { ACTIVE = byId(id) || byId(PALETTE_DEFAULT); memo.clear(); textMemo.clear(); }

/** Сохранить выбор и перезапустить приложение (null — вернуть стиль заведения или золото). */
export function setPalette(id, { reload = true } = {}) {
  try { if (id && byId(id)) localStorage.setItem(PALETTE_KEY, id); else localStorage.removeItem(PALETTE_KEY); } catch (e) {}
  if (reload && typeof location !== "undefined" && location.reload) location.reload();
}

// ── цвет ─────────────────────────────────────────────────────────────────────────────────────────────────────
const toLin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
const toSrgb = (x) => { const v = x <= 0.0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - 0.055; return v * 255; };
const lum = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;   // линейные r, g, b
function rgbToOklch(R, G, B) {
  const r = toLin(R), g = toLin(G), b = toLin(B);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s;
  const Bb = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
  return { L, C: Math.hypot(A, Bb), h: ((Math.atan2(Bb, A) * 180) / Math.PI + 360) % 360 };
}
/** OKLCH → линейные r, g, b (могут выйти за 0…1) */
function oklchToLin(L, C, h) {
  const a = C * Math.cos((h * Math.PI) / 180), b = C * Math.sin((h * Math.PI) / 180);
  const l = Math.pow(L + 0.3963377774 * a + 0.2158037573 * b, 3);
  const m = Math.pow(L - 0.1055613458 * a - 0.0638541728 * b, 3);
  const s = Math.pow(L - 0.0894841775 * a - 1.2914855480 * b, 3);
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s];
}
const inGamut = (v) => v.every((x) => x >= -1e-4 && x <= 1 + 1e-4);
/** Цвет с этим L и оттенком h: насыщенность — сколько влезает в sRGB (не больше C). */
function fit(L, C, h) {
  let v = oklchToLin(L, C, h);
  if (inGamut(v)) return v;
  let lo = 0, hi = C;
  for (let i = 0; i < 18; i++) { const mid = (lo + hi) / 2; if (inGamut(oklchToLin(L, mid, h))) lo = mid; else hi = mid; }
  return oklchToLin(L, lo, h).map((x) => Math.min(1, Math.max(0, x)));
}
/** Перевести золотистый цвет (r, g, b 0…255) в палитру p: оттенок и насыщенность палитры, яркость (WCAG) та же. */
export function remapRgb(R, G, B, p) {
  if (!p || p.hue == null) return null;
  const o = rgbToOklch(R, G, B);
  if (o.C < 0.055 || o.h < HUE_LO || o.h > HUE_HI) return null;   // кремовые, бежевые и серые (текст, фон) и не золотые — не трогаем
  const h = (p.hue + (o.h - BASE_HUE) * 0.5 + 360) % 360, C = Math.min(0.22, o.C * p.chroma);
  const Y = lum(toLin(R), toLin(G), toLin(B));
  let lo = 0, hi = 1, best = null;
  for (let i = 0; i < 26; i++) {
    const mid = (lo + hi) / 2, v = fit(mid, C, h), y = lum(v[0], v[1], v[2]);
    best = v;
    if (y < Y) lo = mid; else hi = mid;
  }
  return best.map((x) => Math.min(255, Math.max(0, Math.round(toSrgb(Math.min(1, Math.max(0, x)))))));
}
export const relLum = (R, G, B) => lum(toLin(R), toLin(G), toLin(B));

const hex2 = (n) => n.toString(16).padStart(2, "0").toUpperCase();
const HEX = /^#([0-9A-Fa-f]{6})([0-9A-Fa-f]{2})?$/;   // и #RRGGBBAA: прозрачность остаётся как есть
const RGB = /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*(?:,\s*([\d.]+)\s*)?\)$/;
const memo = new Map();
/** Цвет интерфейса в текущей палитре: "#RRGGBB[AA]" или "rgb(a)(r,g,b[,a])" — в том же виде. Золото — без изменений. */
export function pcolor(c) {
  if (ACTIVE.hue == null || typeof c !== "string") return c;
  const hit = memo.get(c);
  if (hit !== undefined) return hit;
  let out = c, m;
  if ((m = HEX.exec(c))) {
    const v = m[1], r = remapRgb(parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16), ACTIVE);
    if (r) out = "#" + r.map(hex2).join("") + (m[2] || "");
  } else if ((m = RGB.exec(c))) {
    const r = remapRgb(+m[1], +m[2], +m[3], ACTIVE);
    if (r) out = m[4] != null ? `rgba(${r[0]},${r[1]},${r[2]},${m[4]})` : `rgb(${r[0]},${r[1]},${r[2]})`;
  }
  memo.set(c, out);
  return out;
}
// цвета внутри строки или шаблона: pcss("1px solid #C8A96E") и тег pcss`…` (меняются только цвета в тексте шаблона,
// вставки ${…} — как есть: они уже в палитре или вовсе не цвета)
const ANY = /#[0-9A-Fa-f]{6}(?:[0-9A-Fa-f]{2})?\b|rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*(?:,\s*[\d.]+\s*)?\)/g;
const textMemo = new Map();
const mapText = (t) => {
  if (ACTIVE.hue == null || !t) return t;
  let r = textMemo.get(t);
  if (r === undefined) { r = t.replace(ANY, (m) => pcolor(m)); textMemo.set(t, r); }
  return r;
};
/** Строка или шаблон с цветами — в текущей палитре. Золото — та же строка. */
export function pcss(strings, ...vals) {
  if (typeof strings === "string") return mapText(strings);
  if (!strings || !strings.raw) return strings;
  let out = mapText(strings[0]);
  for (let i = 0; i < vals.length; i++) out += String(vals[i]) + mapText(strings[i + 1]);
  return out;
}

/** Цвет в палитре тройкой "r,g,b" — для переменных CSS вида rgba(var(--g),0.5): prgb("#D6B266") → "214,178,102". */
export function prgb(hex) {
  const v = HEX.exec(pcolor(hex));
  if (!v) return hex;
  const x = v[1];
  return [0, 2, 4].map((i) => parseInt(x.slice(i, i + 2), 16)).join(",");
}

// Опорное золото образцов на экране «Внешний вид» (ui/appearance.jsx): там цвета считаются для выбранной палитры,
// а не для текущей, поэтому пишутся здесь, без обёртки pcolor().
export const SAMPLE = {
  dark: { accent: "#C8A96E", hi: "#E4C88C", fill: "#C8A96E" },
  light: { accent: "#7A5D2A", hi: "#6B4E1A", fill: "#8B6A30" },
};
/** Цвет "#RRGGBB" в палитре id (не в текущей) — для образца на экране выбора. Золото и чужие цвета — как есть. */
export function toneOf(id, hex) {
  const p = byId(id), m = HEX.exec(hex || "");
  if (!p || p.hue == null || !m) return hex;
  const v = m[1], r = remapRgb(parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16), p);
  return r ? "#" + r.map(hex2).join("") + (m[2] || "") : hex;
}

/** Образец палитры для выбора (тёмная тема — акцент как золото #C8A96E, светлая — как #7A5D2A). */
export function swatchOf(id, light = false) {
  const p = byId(id); const base = light ? [0x7A, 0x5D, 0x2A] : [0xC8, 0xA9, 0x6E];
  if (!p || p.hue == null) return light ? "#7A5D2A" : "#C8A96E";
  const r = remapRgb(base[0], base[1], base[2], p);
  return r ? "#" + r.map(hex2).join("") : light ? "#7A5D2A" : "#C8A96E";
}
