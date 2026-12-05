// lib/wallpaper.js — v246 (Доп. 572): картинка под стеклом.
// Владелец (04.12) из восьми идей выбрал все («По классике, все 8»); третья — картинка под стеклом: размытая картинка
// под карточками, как обои на телефоне: море, вечерний зал ресторана или своё фото.
// Готовые картинки — не фотографии, а уже «размытые» пятна света из градиентов CSS: ничего не скачивается, весят ноль,
// у каждой два варианта — для тёмной темы (глубокие цвета) и для светлой (пастель). Своё фото уменьшается и размывается
// прямо на телефоне (makeWallPhoto: холст, без сети) и хранится только на этом телефоне (sa_wall_photo, ~15 КБ) —
// в профиль уходит только выбор (lib/look-sync.js), фото на сервер не уходит.
// Картинка лежит в сцене под всем приложением (App.jsx, #sa-scene), корень приложения в это время прозрачный; поверх —
// стекло карточек. Столы и шторки остаются на своём плотном фоне: там важнее читать.
// v251 (Доп. 577): чат и «Живой диалог» — тоже на картинке (WALL_CSS ниже). Владелец: «Когда ставлю фон. В чате ничего не
// меняется. Даже выбранный стиль кнопок не ставится». Слой чата во весь экран лежит поверх экрана со своим плотным фоном,
// и стеклянные кнопки на нём выглядели иначе, чем на картинке. Сообщения в своих пузырях — читаются как раньше.
// Чистые функции: их проверяют тесты в Node.
import { sceneLayers, SCENE_TOP, LAMPS } from "./wall-scenes.js";   // v254: живые картинки
import { LIVE_WALLS } from "./live-wall.js";

// v254 (Доп. 580): «Живые картинки» — Камчатка, Сияние, Океан (рисунки кодом, lib/wall-scenes.js) и живой «Зал»; движение
// поверх — lib/live-wall.js. Живые — первыми после «Без картинки», прежние — как были. v255 (Доп. 581): вместо рисунков —
// посчитанные картинки (квадрат стоя и широкая лёжа), см. lib/wall-scenes.js.
export const WALLS = ["none", "kamchatka", "aurora", "ocean", "hall", "sea", "sunset", "garden", "own"];
export const WALL_NAMES = { none: "Без картинки", kamchatka: "Камчатка", aurora: "Сияние", ocean: "Тихий океан", sea: "Море", hall: "Зал", sunset: "Закат", garden: "Сад", own: "Своё фото" };
export const WALL_SUBS = { none: "только фон", kamchatka: "сопки и вулкан на рассвете", aurora: "северное сияние и звёзды", ocean: "волны и дорожка на воде",
  sea: "глубина и бирюза", hall: "огни вечернего зала", sunset: "тёплый вечер", garden: "зелень и свет", own: "размытое фото с телефона" };
export const WALL_KEY = "sa_wall", PHOTO_KEY = "sa_wall_photo", WALL_EVENT = "sa:wall";
export const WALL_CLASS = "sa-wall";

const read = (k) => { try { return typeof localStorage !== "undefined" ? localStorage.getItem(k) : null; } catch (e) { return null; } };
const valid = (v) => (WALLS.includes(v) ? v : "none");
/** Своё фото из памяти: { src: data:image/jpeg…, top: "#rrggbb" } или null. */
export function photoOf(raw) {
  try {
    const o = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (o && typeof o.src === "string" && /^data:image\/(jpeg|png|webp);base64,/.test(o.src) && o.src.length < 400000)
      return { src: o.src, top: /^#[0-9a-f]{6}$/i.test(o.top || "") ? o.top : "#3A3026" };
  } catch (e) {}
  return null;
}
let WALL = valid(read(WALL_KEY));
let PHOTO = photoOf(read(PHOTO_KEY));

/** Выбранная картинка (и «Своё фото», даже если фото на этом телефоне нет). */
export const wall = () => WALL;
export const wallPhoto = () => PHOTO;
/** Картинка видна: выбрана, а для своего фото — фото есть на этом телефоне. */
export const wallOn = (v = WALL, photo = PHOTO) => valid(v) !== "none" && (valid(v) !== "own" || !!(photo && photo.src));

/** Чат и «Живой диалог» (слои .sa-dlg во весь экран): фон — та же сцена с картинкой (App кладёт её в --sa-scene на <html>),
 *  шапка, строка очереди, закреп и строка ввода — стекло, сквозь которое видна картинка. Только пока картинка видна (класс sa-wall). */
export const WALL_CSS = `html.sa-wall .sa-dlg.ch,html.sa-wall .sa-dlg.dc{background:var(--sa-scene) !important}
html.sa-wall .sa-dlg.ch .ch-head,html.sa-wall .sa-dlg.ch .ch-qs,html.sa-wall .sa-dlg.ch .ch-pin,html.sa-wall .sa-dlg.ch .ch-foot,html.sa-wall .sa-dlg.ch .ch-bar,html.sa-wall .sa-dlg.dc .dc-head{background:rgba(0,0,0,0.3);-webkit-backdrop-filter:blur(16px) saturate(120%);backdrop-filter:blur(16px) saturate(120%)}
html.sa-wall .sa-dlg.ch.lt .ch-head,html.sa-wall .sa-dlg.ch.lt .ch-qs,html.sa-wall .sa-dlg.ch.lt .ch-pin,html.sa-wall .sa-dlg.ch.lt .ch-foot,html.sa-wall .sa-dlg.ch.lt .ch-bar,html.sa-wall .sa-dlg.dc.lt .dc-head,html.sa-wall.sa-light .sa-dlg.dc .dc-head{background:rgba(255,255,255,0.5)}`;
/** v254: у картинки есть движение (Камчатка, Сияние, Океан, Зал). */
export const wallLive = (v = WALL) => LIVE_WALLS.includes(v);

const say = () => { try { if (typeof window !== "undefined" && window.dispatchEvent) window.dispatchEvent(new Event(WALL_EVENT)); } catch (e) {} };
/** Выбрать картинку (как было — ключ убирается) и сказать App. */
export function setWall(v) {
  WALL = valid(v);
  try { if (WALL === "none") localStorage.removeItem(WALL_KEY); else localStorage.setItem(WALL_KEY, WALL); } catch (e) {}
  say();
  return WALL;
}
/** Сохранить своё фото (null — убрать). Ответ: удалось ли записать (память телефона может быть полна). */
export function setWallPhoto(p) {
  const x = p ? photoOf(p) : null;
  let ok = true;
  try { if (x) localStorage.setItem(PHOTO_KEY, JSON.stringify(x)); else localStorage.removeItem(PHOTO_KEY); } catch (e) { ok = false; }
  if (ok) PHOTO = x;
  say();
  return ok;
}
/** Только для проверок. */
export function wallForTest(v, photo = null) { WALL = valid(v); PHOTO = photo ? photoOf(photo) : null; }

// ── картинки: пятна света (radial-gradient) поверх основы; px — размер огней, k — масштаб для значков ──
const spot = (x, y, w, h, c, a, fall = 70) => `radial-gradient(${w}% ${h}% at ${x}% ${y}%, rgba(${c},${a}) 0%, rgba(${c},0) ${fall}%)`;
const lamp = (x, y, r, c, a, k) => { const R = Math.max(2, Math.round(r * k)); return `radial-gradient(circle ${R}px at ${x}% ${y}%, rgba(${c},${a}) 0%, rgba(${c},${(a * 0.8).toFixed(3)}) 48%, rgba(${c},0) 100%)`; };
// огни зала: [x %, y %, радиус px, цвет, яркость] — v254: в lib/wall-scenes.js (движение огней берёт те же места)

const DARK = {
  sea: (k) => [spot(50, -6, 90, 30, "150,215,220", 0.16), spot(18, 14, 78, 46, "34,122,134", 0.55), spot(86, 36, 72, 50, "26,72,124", 0.55),
    spot(28, 78, 84, 42, "38,146,146", 0.32), spot(78, 94, 70, 36, "12,44,86", 0.5), "linear-gradient(172deg, #0A2230 0%, #0B2533 46%, #06141B 100%)"],
  hall: (k) => [...LAMPS.map(([x, y, r, c, a]) => lamp(x, y, r, c, a, k)), spot(50, 4, 100, 36, "214,150,70", 0.18), spot(50, 100, 110, 40, "120,60,20", 0.25),
    "linear-gradient(172deg, #1C130A 0%, #150E07 55%, #0E0904 100%)"],
  sunset: (k) => [spot(72, 16, 70, 40, "228,112,52", 0.5), spot(38, 6, 64, 26, "244,176,76", 0.3), spot(12, 42, 70, 46, "190,62,104", 0.42),
    spot(82, 74, 76, 46, "92,52,142", 0.45), spot(30, 96, 80, 34, "60,24,56", 0.5), "linear-gradient(176deg, #2A1020 0%, #34131A 42%, #1A0B12 100%)"],
  garden: (k) => [spot(55, -4, 90, 30, "190,226,160", 0.12), spot(20, 18, 74, 44, "62,132,72", 0.5), spot(84, 34, 66, 46, "122,142,52", 0.32),
    spot(32, 80, 82, 42, "30,112,92", 0.42), spot(80, 96, 70, 34, "16,52,32", 0.5), "linear-gradient(172deg, #0C1B11 0%, #102316 48%, #08130B 100%)"],
};
const LIGHT = {
  sea: (k) => [spot(50, -4, 100, 34, "255,255,255", 0.7), spot(16, 16, 76, 44, "126,192,198", 0.42), spot(86, 40, 70, 48, "140,176,216", 0.4),
    spot(30, 80, 84, 42, "150,206,196", 0.36), spot(80, 96, 70, 34, "120,166,200", 0.3), "linear-gradient(172deg, #E6F0F1 0%, #EAF3F2 50%, #DDE9EC 100%)"],
  hall: (k) => [...LAMPS.map(([x, y, r, c, a]) => lamp(x, y, r, c, Math.min(0.55, a * 0.9), k)), spot(50, -4, 100, 34, "255,252,240", 0.8),
    "linear-gradient(172deg, #F2E7D3 0%, #EEE2CB 55%, #E7D9BF 100%)"],
  sunset: (k) => [spot(50, -4, 100, 30, "255,250,240", 0.7), spot(74, 18, 70, 40, "246,176,132", 0.45), spot(14, 40, 70, 46, "236,154,178", 0.38),
    spot(84, 76, 74, 46, "194,168,224", 0.38), spot(30, 96, 80, 34, "246,206,150", 0.34), "linear-gradient(176deg, #F7E8DF 0%, #F5E3DC 45%, #EEDDE0 100%)"],
  garden: (k) => [spot(50, -4, 100, 32, "255,255,250", 0.7), spot(18, 18, 74, 44, "156,198,142", 0.44), spot(86, 36, 66, 46, "196,206,142", 0.36),
    spot(30, 80, 82, 42, "150,204,180", 0.36), spot(80, 96, 70, 34, "176,200,150", 0.3), "linear-gradient(172deg, #E8F0E2 0%, #E5EEDF 50%, #DDE8D8 100%)"],
};
// вуаль поверх своего фото: в тёмной — темнее (светлый текст читается), в светлой — светлее
const VEIL = { dark: [10, 8, 5, 0.52, 0.7], light: [250, 246, 238, 0.58, 0.72] };
// цвет верха картинки (Telegram красит под него свою строку, браузер — полосу)
const TOP = { dark: { sea: "#0B2533", hall: "#1C130A", sunset: "#2A1020", garden: "#0C1B11" }, light: { sea: "#E6F0F1", hall: "#F2E7D3", sunset: "#F7E8DF", garden: "#E8F0E2" } };

/** Слои картинки (значение CSS background) или null — картинки нет. k — масштаб огней (значки и примерка меньше). */
export function wallLayers(v = WALL, light = false, photo = PHOTO, k = 1) {
  const id = valid(v);
  if (!wallOn(id, photo)) return null;
  if (id === "own") {
    const [r, g, b, a0, a1] = light ? VEIL.light : VEIL.dark;
    return `linear-gradient(180deg, rgba(${r},${g},${b},${a0}) 0%, rgba(${r},${g},${b},${a1}) 100%), url("${photo.src}") center / cover no-repeat, ${light ? "#E8DEC8" : "#14110A"}`;
  }
  const sc = sceneLayers(id, light, k);   // v255: Камчатка, Сияние, Океан — картинки (lib/wall-scenes.js)
  return sc ? sc.join(", ") : (light ? LIGHT : DARK)[id](k).join(", ");
}
const hex = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
const mix = (c, [r, g, b], a) => { const m = /^#?([0-9a-f]{6})$/i.exec(c || ""); const n = m ? parseInt(m[1], 16) : 0x3a3026;
  return "#" + hex(((n >> 16) & 255) * (1 - a) + r * a) + hex(((n >> 8) & 255) * (1 - a) + g * a) + hex((n & 255) * (1 - a) + b * a); };
/** Сплошной цвет верха картинки или null. Своё фото — средний цвет его верха под вуалью. */
export function wallTop(v = WALL, light = false, photo = PHOTO) {
  const id = valid(v);
  if (!wallOn(id, photo)) return null;
  if (id === "own") { const V = light ? VEIL.light : VEIL.dark; return mix(photo.top, V, V[3]); }
  return TOP[light ? "light" : "dark"][id] || SCENE_TOP[light ? "light" : "dark"][id];
}

// ── своё фото: уменьшить и размыть на телефоне ──────────────────────────────────────────────────────────────────
// Сначала — в крошечную картинку (20 точек шириной: от фото остаются цвет и пятна света), потом — шагами вдвое вверх до
// 270 × 585 со сглаживанием: получается мягкое размытие без фильтров холста (их нет в старом Safari). JPEG ~10–20 КБ.
export const PHOTO_W = 270, PHOTO_H = 585;
const loadImage = (file) => new Promise((ok, bad) => {
  const url = URL.createObjectURL(file), img = new Image();
  img.onload = () => { ok(img); setTimeout(() => URL.revokeObjectURL(url), 0); };
  img.onerror = () => { URL.revokeObjectURL(url); bad(new Error("image")); };
  img.src = url;
});
/** Файл с телефона → { src, top } для setWallPhoto. doc — для проверок (document). */
export async function makeWallPhoto(file, doc = typeof document !== "undefined" ? document : null) {
  if (!file || !doc) throw new Error("no file");
  const img = await loadImage(file);
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
  if (!iw || !ih) throw new Error("image");
  const ar = PHOTO_W / PHOTO_H;
  let sw = iw, sh = ih, sx = 0, sy = 0;
  if (iw / ih > ar) { sw = ih * ar; sx = (iw - sw) / 2; } else { sh = iw / ar; sy = (ih - sh) / 2; }
  const make = (w, h) => { const c = doc.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); x.imageSmoothingEnabled = true; try { x.imageSmoothingQuality = "high"; } catch (e) {} return { c, x, w, h }; };
  // шаг вниз — через промежуточную картинку (из большого фото сразу в 20 точек сглаживание теряет пятна)
  const mid = make(160, Math.round(160 / ar));
  mid.x.drawImage(img, sx, sy, sw, sh, 0, 0, mid.w, mid.h);
  let cur = make(20, Math.round(20 / ar));
  cur.x.drawImage(mid.c, 0, 0, cur.w, cur.h);
  // спокойнее: цвета — на четверть к серому, яркость — ближе к середине (под карточками пёстрое фото мешает читать)
  try {
    const im = cur.x.getImageData(0, 0, cur.w, cur.h), d = im.data;
    for (let i = 0; i < d.length; i += 4) {
      const y = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
      for (let k = 0; k < 3; k++) { const c = d[i + k] * 0.75 + y * 0.25; d[i + k] = 128 + (c - 128) * 0.85; }
    }
    cur.x.putImageData(im, 0, 0);
  } catch (e) {}
  // цвет верха: средний по верхней шестой
  let top = "#3A3026";
  try {
    const rows = Math.max(1, Math.round(cur.h / 6)), d = cur.x.getImageData(0, 0, cur.w, rows).data;
    let r = 0, g = 0, b = 0, n = 0;
    for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
    if (n) top = "#" + hex(r / n) + hex(g / n) + hex(b / n);
  } catch (e) {}
  while (cur.w * 2 < PHOTO_W) { const n = make(cur.w * 2, cur.h * 2); n.x.drawImage(cur.c, 0, 0, n.w, n.h); cur = n; }
  const out = make(PHOTO_W, PHOTO_H);
  out.x.drawImage(cur.c, 0, 0, PHOTO_W, PHOTO_H);
  return { src: out.c.toDataURL("image/jpeg", 0.82), top };
}
