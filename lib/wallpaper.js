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
import { sceneLayers, SCENE_TOP, SCENE_IDS, LAMPS } from "./wall-scenes.js";   // v254: живые картинки
import { LIVE_WALLS } from "./live-wall.js";

// v254 (Доп. 580): «Живые картинки» — Камчатка, Сияние, Океан (рисунки кодом, lib/wall-scenes.js) и живой «Зал»; движение
// поверх — lib/live-wall.js. Живые — первыми после «Без картинки», прежние — как были. v255 (Доп. 581): вместо рисунков —
// посчитанные картинки (квадрат стоя и широкая лёжа), см. lib/wall-scenes.js.
// v258 (Доп. 584): «Пастель» — рисунок к виду «Пастель» (облака, солнце и сад; ночью — луна, горы и ели), сразу за живыми.
export const WALLS = ["none", "kamchatka", "aurora", "ocean", "hall", "pastel", "peaks", "blots", "leaves", "sea", "sunset", "garden", "own"];
export const WALL_NAMES = { none: "Без картинки", kamchatka: "Камчатка", aurora: "Сияние", ocean: "Тихий океан", sea: "Море", hall: "Зал", pastel: "Пастель", peaks: "Горы", blots: "Кляксы", leaves: "Листья", sunset: "Закат", garden: "Сад", own: "Своё фото" };
export const WALL_SUBS = { none: "только фон", kamchatka: "сопки и вулкан на рассвете", aurora: "северное сияние и звёзды", ocean: "волны и дорожка на воде",
  pastel: "облака и сад, ночью луна и горы", peaks: "розовые горы и ели, ночью две луны", blots: "чернильные подтёки и клякса с глазами", leaves: "тонкие листья и ветка, ночью на хвое", sea: "глубина и бирюза", hall: "огни вечернего зала", sunset: "тёплый вечер", garden: "зелень и свет", own: "размытое фото с телефона" };
export const WALL_KEY = "sa_wall", PHOTO_KEY = "sa_wall_photo", WALL_EVENT = "sa:wall";
// v256 (Доп. 582): сила размытия своего фото. Владелец спросил, почему фото из медиатеки в приложении размыто; ответ —
// так задумано (под стеклом чёткое фото спорит с текстом), и предложено: «могу добавить выбор: сильное размытие, лёгкое
// или без размытия». Владелец: «Да, давай добавим силу размытия😉». Чтобы менять силу без повторного выбора фото, рядом
// хранится чёткая копия (600 × 1300, только на этом телефоне); из неё и делается фото нужной силы.
export const BLURS = ["strong", "soft", "none"];
export const BLUR_NAMES = { strong: "Сильное", soft: "Лёгкое", none: "Без" };
export const SHARP_KEY = "sa_wall_photo_sharp", BLUR_KEY = "sa_wall_blur";
const blurOf = (b) => (BLURS.includes(b) ? b : "strong");
export const WALL_CLASS = "sa-wall";

const read = (k) => { try { return typeof localStorage !== "undefined" ? localStorage.getItem(k) : null; } catch (e) { return null; } };
const valid = (v) => (WALLS.includes(v) ? v : "none");
/** Своё фото из памяти: { src: data:image/jpeg…, top: "#rrggbb" } или null; v256: blur — сила, если не сильное (как у прежних). */
export function photoOf(raw) {
  try {
    const o = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (o && typeof o.src === "string" && /^data:image\/(jpeg|png|webp);base64,/.test(o.src) && o.src.length < 400000)
      return { src: o.src, top: /^#[0-9a-f]{6}$/i.test(o.top || "") ? o.top : "#3A3026", ...(blurOf(o.blur) !== "strong" ? { blur: blurOf(o.blur) } : null) };
  } catch (e) {}
  return null;
}
const sharpOf = (raw) => (typeof raw === "string" && /^data:image\/jpeg;base64,/.test(raw) && raw.length < 500000 ? raw : null);
let WALL = valid(read(WALL_KEY));
let PHOTO = photoOf(read(PHOTO_KEY));
let SHARP = sharpOf(read(SHARP_KEY));
let BLUR = blurOf(read(BLUR_KEY));

/** Выбранная картинка (и «Своё фото», даже если фото на этом телефоне нет). */
export const wall = () => WALL;
export const wallPhoto = () => PHOTO;
/** v256: чёткая копия своего фото (data:…) или null — фото выбрано до v256 или не поместилось. */
export const wallSharp = () => SHARP;
/** v256: сила размытия для нового фото (последняя выбранная). */
export const wallBlur = () => BLUR;
export function setWallBlur(b) { BLUR = blurOf(b); try { if (BLUR === "strong") localStorage.removeItem(BLUR_KEY); else localStorage.setItem(BLUR_KEY, BLUR); } catch (e) {} return BLUR; }
/** Картинка видна: выбрана, а для своего фото — фото есть на этом телефоне. */
export const wallOn = (v = WALL, photo = PHOTO) => valid(v) !== "none" && (valid(v) !== "own" || !!(photo && photo.src));

/** v257: посчитанная картинка (Камчатка, Сияние, Тихий океан) — класс на <html>: чат над ней матовый. */
export const PIC_CLASS = "sa-wall-pic";
export const wallPic = (v = WALL) => SCENE_IDS.includes(v);
/** Чат и «Живой диалог» (слои .sa-dlg во весь экран): фон — та же сцена с картинкой (App кладёт её в --sa-scene на <html>),
 *  шапка, строка очереди, закреп и строка ввода — стекло, сквозь которое видна картинка. Только пока картинка видна (класс sa-wall).
 *  v257 (Доп. 583): владелец — «Так же поппап выделяется, и в чате элементы»: вызовы и карточки смен в чате были
 *  плотными коричневыми плашками, а «без ответа» — полупрозрачными (opacity), подсказка — тёмной плашкой. На картинке они — стекло в тон:
 *  полупрозрачный тёмный (в светлой — белый) слой, рамка — своя из чата (в цвет палитры), у подсказки ещё размытие
 *  под собой (она в своём слое, внутри нет «fixed»). Над посчитанной картинкой фон чата — её матовая копия (как в сцене,
 *  lib/live-wall.js FROST_CSS).
 *  v260 (Доп. 586): подсказка над картинкой — почти плотная (0,9; в светлой 0,94), хвостик того же цвета. Размытие под ней
 *  не срабатывает (она появляется с анимацией прозрачности, телефон тогда не видит, что под ней), и при 0,58 сквозь неё
 *  читался экран: буквы подсказки ложились на заголовок и кнопки. */
export const WALL_CSS = `html.sa-wall .sa-dlg.ch,html.sa-wall .sa-dlg.dc{background:var(--sa-scene) !important}
html.sa-wall .sa-dlg.ch .ch-head,html.sa-wall .sa-dlg.ch .ch-qs,html.sa-wall .sa-dlg.ch .ch-pin,html.sa-wall .sa-dlg.ch .ch-foot,html.sa-wall .sa-dlg.ch .ch-bar,html.sa-wall .sa-dlg.dc .dc-head{background:rgba(0,0,0,0.3);-webkit-backdrop-filter:blur(16px) saturate(120%);backdrop-filter:blur(16px) saturate(120%)}
html.sa-wall .sa-dlg.ch.lt .ch-head,html.sa-wall .sa-dlg.ch.lt .ch-qs,html.sa-wall .sa-dlg.ch.lt .ch-pin,html.sa-wall .sa-dlg.ch.lt .ch-foot,html.sa-wall .sa-dlg.ch.lt .ch-bar,html.sa-wall .sa-dlg.dc.lt .dc-head,html.sa-wall.sa-light .sa-dlg.dc .dc-head{background:rgba(255,255,255,0.5)}
html.sa-wall-pic .sa-dlg.ch,html.sa-wall-pic .sa-dlg.dc{isolation:isolate}
html.sa-wall-pic .sa-dlg.ch::before,html.sa-wall-pic .sa-dlg.dc::before{content:"";position:absolute;inset:-36px;z-index:-1;pointer-events:none;background:linear-gradient(rgba(5,7,14,.32),rgba(5,7,14,.32)),var(--sa-scene);filter:blur(18px) saturate(1.08) brightness(.7)}
html.sa-wall-pic .sa-dlg.ch.lt::before,html.sa-wall-pic.sa-light .sa-dlg.dc::before{background:linear-gradient(rgba(255,255,255,.38),rgba(255,255,255,.38)),var(--sa-scene);filter:blur(18px) saturate(.94) brightness(1.03)}
html.sa-wall .sa-dlg.ch .ch-call{background:rgba(14,16,26,0.5);box-shadow:inset 0 1px 0 rgba(255,255,255,0.08),0 6px 18px rgba(0,0,0,0.28)}
html.sa-wall .sa-dlg.ch .ch-call.stale{opacity:1}
html.sa-wall .sa-dlg.ch .ch-call.stale .ch-call-t{opacity:.82}
html.sa-wall .sa-dlg.ch.lt .ch-call{background:rgba(255,255,255,0.62);box-shadow:inset 0 1px 0 rgba(255,255,255,0.9),0 6px 16px rgba(0,0,0,0.1)}
html.sa-wall .sa-dlg.ch .ch-card{background:rgba(14,16,26,0.5)}
html.sa-wall .sa-dlg.ch .ch-card::before,html.sa-wall .sa-dlg.ch .ch-card::after{background:rgba(9,11,19,0.9)}
html.sa-wall .sa-dlg.ch.lt .ch-card{background:rgba(255,255,255,0.62)}
html.sa-wall .sa-dlg.ch.lt .ch-card::before,html.sa-wall .sa-dlg.ch.lt .ch-card::after{background:rgba(236,236,244,0.92)}
html.sa-wall .sa-hintglow{background:rgba(16,18,30,0.9) !important;-webkit-backdrop-filter:blur(18px) saturate(130%);backdrop-filter:blur(18px) saturate(130%)}
html.sa-wall.sa-light .sa-hintglow{background:rgba(255,253,248,0.94) !important}
html.sa-wall [data-hint-tail] path:nth-child(1){fill:rgba(16,18,30,0.9)}
html.sa-wall [data-hint-tail] path:nth-child(3){stroke:rgba(16,18,30,0.9)}
html.sa-wall.sa-light [data-hint-tail] path:nth-child(1){fill:rgba(255,253,248,0.94)}
html.sa-wall.sa-light [data-hint-tail] path:nth-child(3){stroke:rgba(255,253,248,0.94)}`;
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
/** Сохранить своё фото (null — убрать вместе с чёткой копией). v256: p.sharp — чёткая копия (новое фото); без неё прежняя
 *  копия остаётся (та же фотография, другая сила). Ответ: удалось ли записать (память телефона может быть полна). */
export function setWallPhoto(p) {
  const x = p ? photoOf(p) : null;
  let ok = true;
  try {
    if (!x) { localStorage.removeItem(PHOTO_KEY); localStorage.removeItem(SHARP_KEY); }
    else {
      const fresh = p.sharp !== undefined, write = () => localStorage.setItem(PHOTO_KEY, JSON.stringify(x));
      // новое фото не влезло — освобождаем место прежней копией (она от прежнего фото) и пробуем ещё раз
      try { write(); } catch (e) { if (!fresh) throw e; localStorage.removeItem(SHARP_KEY); SHARP = null; write(); }
      if (fresh) { const sh = sharpOf(p.sharp); try { localStorage.removeItem(SHARP_KEY); if (sh) localStorage.setItem(SHARP_KEY, sh); SHARP = sh; } catch (e) { SHARP = null; } }
    }
  } catch (e) { ok = false; }
  if (ok) { PHOTO = x; if (!x) SHARP = null; }
  say();
  return ok;
}
/** Только для проверок. */
export function wallForTest(v, photo = null, sharp = null) { WALL = valid(v); PHOTO = photo ? photoOf(photo) : null; SHARP = sharpOf(sharp); BLUR = "strong"; }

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
// вуаль поверх своего фото: в тёмной — темнее (светлый текст читается), в светлой — светлее; v256: чем чётче фото, тем
// вуаль легче — фото видно, а текст на стекле карточек читается так же
const VEIL = { dark: [10, 8, 5, 0.52, 0.7], light: [250, 246, 238, 0.58, 0.72] };
const VEILS = { strong: VEIL, soft: { dark: [10, 8, 5, 0.44, 0.64], light: [250, 246, 238, 0.5, 0.66] }, none: { dark: [10, 8, 5, 0.36, 0.58], light: [250, 246, 238, 0.42, 0.6] } };
const veilOf = (photo, light) => VEILS[blurOf(photo && photo.blur)][light ? "light" : "dark"];
// цвет верха картинки (Telegram красит под него свою строку, браузер — полосу)
const TOP = { dark: { sea: "#0B2533", hall: "#1C130A", sunset: "#2A1020", garden: "#0C1B11", pastel: "#141F39", peaks: "#171B36", blots: "#F3EEE6", leaves: "#19231E" }, light: { sea: "#E6F0F1", hall: "#F2E7D3", sunset: "#F7E8DF", garden: "#E8F0E2", pastel: "#FDF1EB", peaks: "#FCEFEB", blots: "#19162B", leaves: "#F6F3EC" } };

// ── v258 (Доп. 584): «Пастель» — рисунки (tools/claude/pastel-art.mjs → tools/claude/make-pastel.mjs), небо сверху экрана,
// низ снизу, между ними градиент. Рисунок стоит в свободных местах главной: облака и солнце — справа от эмблемы, сад и
// горы — за треками, цитатой и панелью вкладок; под текстом ничего яркого. Ширина — по экрану, но не больше 480 точек
// и не больше 55 % высоты (лёжа небо и низ не наезжают друг на друга); прижаты вправо.
export const PASTEL_IMG = {
  light: { sky: "/assets/pastel/pastel-light-sky-1.webp", ground: "/assets/pastel/pastel-light-ground-1.webp" },
  dark: { sky: "/assets/pastel/pastel-dark-sky-1.webp", ground: "/assets/pastel/pastel-dark-ground-1.webp" },
};
const PASTEL_FILL = {
  light: "radial-gradient(70% 34% at 84% 12%, rgba(255,244,236,0.9) 0%, rgba(255,244,236,0) 70%), linear-gradient(180deg, #FDF1EB 0%, #F9E3DA 45%, #F5D6CC 100%)",
  dark: "linear-gradient(180deg, #141F39 0%, #192948 45%, #1E3156 100%)",
};
export const PASTEL_W = "min(100%, 480px, 55vh)";
// v259: «Горы» — розовая пастель (tools/claude/peaks-art.mjs): солнце в полосках облаков, ночью две луны; горы слоями,
// озеро, ели. Раскладка та же, что у «Пастели».
export const PEAKS_IMG = {
  light: { sky: "/assets/pastel/peaks-light-sky-1.webp", ground: "/assets/pastel/peaks-light-ground-1.webp" },
  dark: { sky: "/assets/pastel/peaks-dark-sky-1.webp", ground: "/assets/pastel/peaks-dark-ground-1.webp" },
};
const PEAKS_FILL = {
  light: "radial-gradient(70% 34% at 84% 12%, rgba(255,242,236,0.9) 0%, rgba(255,242,236,0) 70%), linear-gradient(180deg, #FCEFEB 0%, #F8E2DC 45%, #F2D3CE 100%)",
  dark: "radial-gradient(60% 30% at 84% 14%, rgba(160,146,224,0.16) 0%, rgba(160,146,224,0) 70%), linear-gradient(180deg, #171B36 0%, #1D2144 45%, #252751 100%)",
};
// v259: «Кляксы» — чернила по примеру владельца (tools/claude/blot-art.mjs): полоса с подтёками под строкой кнопок, волна под
// панелью вкладок, на главной из неё выглядывает клякса с глазами; ночью — молоком по чернилам. Рисунки тёмные, текст на них
// не читался бы, поэтому неподвижная сцена — только ровный цвет (и в шторках, и в чате), а рисунки держатся за своё место
// (BLOTS_CSS): полоса — фон колонки (уезжает со строкой кнопок, на экранах-окнах её нет), волна — за панелью вкладок (есть
// панель — есть волна), клякса — только на главной. В миниатюрах выбора — всё вместе.
export const BLOTS_IMG = {
  light: { sky: "/assets/pastel/blots-light-sky-1.webp", ground: "/assets/pastel/blots-light-ground-1.webp", wave: "/assets/pastel/blots-light-wave-1.webp" },
  dark: { sky: "/assets/pastel/blots-dark-sky-1.webp", ground: "/assets/pastel/blots-dark-ground-1.webp", wave: "/assets/pastel/blots-dark-wave-1.webp" },
};
export const BLOTS_INK = "#19162B", BLOTS_MILK = "#F3EEE6";
const BLOTS_FILL = { light: "#FFFFFF", dark: BLOTS_INK };
// v259: «Листья» — к «Мху» (tools/claude/leaves-art.mjs): ветка сверху, листья снизу, линией; раскладка — как у «Пастели»
export const LEAVES_IMG = {
  light: { sky: "/assets/pastel/leaves-light-sky-1.webp", ground: "/assets/pastel/leaves-light-ground-1.webp" },
  dark: { sky: "/assets/pastel/leaves-dark-sky-1.webp", ground: "/assets/pastel/leaves-dark-ground-1.webp" },
};
const LEAVES_FILL = {
  light: "radial-gradient(70% 34% at 84% 12%, rgba(255,255,250,0.9) 0%, rgba(255,255,250,0) 70%), linear-gradient(180deg, #F6F3EC 0%, #F2EFE7 50%, #ECE9DF 100%)",
  dark: "radial-gradient(60% 30% at 84% 14%, rgba(176,206,164,0.08) 0%, rgba(176,206,164,0) 70%), linear-gradient(180deg, #19231E 0%, #1C2721 50%, #202C25 100%)",
};
const IMGS = { pastel: PASTEL_IMG, peaks: PEAKS_IMG, blots: BLOTS_IMG, leaves: LEAVES_IMG }, FILLS = { pastel: PASTEL_FILL, peaks: PEAKS_FILL, blots: BLOTS_FILL, leaves: LEAVES_FILL };
const blotsCss = () => {
  const out = [];
  for (const light of [true, false]) {
    const t = light ? "light" : "dark", im = BLOTS_IMG[t], c = light ? BLOTS_INK : BLOTS_MILK, solid = light ? "#FFFFFF" : "#1F1C33";
    const h = light ? "html.sa-wall-blots.sa-light" : "html.sa-wall-blots:not(.sa-light)";
    out.push(
      // полоса: кромка — по низу строки кнопок (--sa-top), рисунок 393 точки повторяется по ширине колонки; над колонкой
      // (отступ Telegram) — цвет html: сцена начинается ниже
      h + " .sa-col{background:url(\"" + im.sky + "\") center calc(var(--sa-top, 46px) - 86px) / 393px auto repeat-x !important}",
      h + " #sa-scene{top:var(--sa-st, 0px) !important}",
      // главная: клякса справа от цитаты
      h + '[data-sa-screen="roleSelect"] #sa-scene{background:url("' + im.ground + '") right bottom / ' + PASTEL_W + " auto no-repeat, " + BLOTS_FILL[t] + " !important}",
      // волна за панелью вкладок (не у боковой — лёжа её нет), над содержимым экрана: под панелью оно и так скрыто
      h + " #sa-tabbar:not([data-nav-rail])::before{content:\"\";position:absolute;left:-10px;right:-10px;top:-12px;bottom:calc(-1 * (max(env(safe-area-inset-bottom, 0px), 8px) + 8px));" +
        "z-index:-1;pointer-events:none;background:url(\"" + im.wave + "\") center top / 393px 40px repeat-x, linear-gradient(" + c + "," + c + ") center 30px / 100% 100% no-repeat}",
      // при любом виде: на полосе и на волне — сплошные кнопки, панель и кружок чата (стекло на чернилах темнеет, значки
      // в нём не читаются); «SA» — светлое на чернилах, тёмное на молоке; линии под строкой кнопок нет
      h + " [data-sa-topbar] button," + h + " .sa-lensbar," + h + " #sa-tabbar [data-chat-disc]{background:" + solid + " !important;-webkit-backdrop-filter:none !important;backdrop-filter:none !important}",
      h + " [data-sa-topbar]{border-bottom-color:transparent !important}",
      h + " [data-sa-topbar]>span:first-child{color:" + (light ? "#FFFFFF" : BLOTS_INK) + " !important}",
    );
  }
  return out.join("\n");
};
// v259: вырезы билетов в чате — в цвет середины картинки (при любом виде; у «Пастели» в её виде — свои, ui/look-skins.js)
const NOTCH = { pastel: ["#F8E0D7", "#18284A"], peaks: ["#F8E2DC", "#1D2144"], blots: ["#FFFFFF", BLOTS_INK], leaves: ["#F2EFE7", "#1C2721"] };
const notchCss = () => Object.entries(NOTCH).map(([w, [lt, dk]]) => "html.sa-wall-" + w + " .sa-dlg.ch.lt .ch-card::before,html.sa-wall-" + w + " .sa-dlg.ch.lt .ch-card::after{background:" + lt + "}\n" +
  "html.sa-wall-" + w + " .sa-dlg.ch:not(.lt) .ch-card::before,html.sa-wall-" + w + " .sa-dlg.ch:not(.lt) .ch-card::after{background:" + dk + "}").join("\n");
/** v259: правила «Клякс» и вырезов билетов на картинках-рисунках (вставляет App вместе с WALL_CSS). */
export const BLOTS_CSS = blotsCss() + "\n" + notchCss();
/** Слои «Пастели» (и «Гор», «Клякс»): небо, низ, градиент. k < 1 — миниатюра (у «Клякс» в ней всё вместе). */
export function pastelLayers(light, id = "pastel", k = 1) {
  const t = light ? "light" : "dark", im = (IMGS[id] || PASTEL_IMG)[t];
  // миниатюра: полоса — только под строкой кнопок примерки (высота рисунка — по масштабу k), клякса и волна — снизу
  if (id === "blots") return k < 1
    ? ['url("' + im.sky + '") center top / auto ' + Math.round(160 * k * 0.86) + "px repeat-x", 'url("' + im.ground + '") right bottom / 100% auto no-repeat', 'url("' + im.wave + '") center bottom / 100% 12% no-repeat', BLOTS_FILL[t]]
    : [BLOTS_FILL[t]];
  return ['url("' + im.sky + '") right top / ' + PASTEL_W + " auto no-repeat", 'url("' + im.ground + '") right bottom / ' + PASTEL_W + " auto no-repeat", (FILLS[id] || PASTEL_FILL)[t]];
}

/** Слои картинки (значение CSS background) или null — картинки нет. k — масштаб огней (значки и примерка меньше). */
export function wallLayers(v = WALL, light = false, photo = PHOTO, k = 1) {
  const id = valid(v);
  if (!wallOn(id, photo)) return null;
  if (id === "own") {
    const [r, g, b, a0, a1] = veilOf(photo, light);
    return `linear-gradient(180deg, rgba(${r},${g},${b},${a0}) 0%, rgba(${r},${g},${b},${a1}) 100%), url("${photo.src}") center / cover no-repeat, ${light ? "#E8DEC8" : "#14110A"}`;
  }
  if (id === "pastel" || id === "peaks" || id === "blots" || id === "leaves") return pastelLayers(light, id, k).join(", ");   // v258, v259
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
  if (id === "own") { const V = veilOf(photo, light); return mix(photo.top, V, V[3]); }
  return TOP[light ? "light" : "dark"][id] || SCENE_TOP[light ? "light" : "dark"][id];
}

// ── своё фото: уменьшить и размыть на телефоне ──────────────────────────────────────────────────────────────────
// Сначала — середина фото в чёткую копию 600 × 1300 (v256: из неё потом делается фото любой силы). Сильное размытие (как
// было с v246): копия → 160 точек → крошечная картинка в 20 точек (от фото остаются цвет и пятна света) → шагами вдвое
// вверх до 270 × 585 со сглаживанием: мягкое размытие без фильтров холста (их нет в старом Safari), JPEG ~10–20 КБ.
// Лёгкое: та же дорога, но 72 точки и итог 360 × 780 — формы узнаются. Без размытия — сама копия.
export const PHOTO_W = 270, PHOTO_H = 585, SHARP_W = 600, SHARP_H = 1300;
const BLUR_STEPS = { strong: { mid: 160, small: 20, w: PHOTO_W, h: PHOTO_H, gray: 0.25, con: 0.85, q: 0.82 }, soft: { mid: 270, small: 72, w: 360, h: 780, gray: 0.15, con: 0.92, q: 0.82 } };
const loadImage = (file) => new Promise((ok, bad) => {
  const url = URL.createObjectURL(file), img = new Image();
  img.onload = () => { ok(img); setTimeout(() => URL.revokeObjectURL(url), 0); };
  img.onerror = () => { URL.revokeObjectURL(url); bad(new Error("image")); };
  img.src = url;
});
const loadSrc = (src) => new Promise((ok, bad) => { const img = new Image(); img.onload = () => ok(img); img.onerror = () => bad(new Error("image")); img.src = src; });
const canvas = (doc, w, h) => { const c = doc.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); x.imageSmoothingEnabled = true; try { x.imageSmoothingQuality = "high"; } catch (e) {} return { c, x, w, h }; };
// спокойнее: цвета — к серому, яркость — ближе к середине (под карточками пёстрое фото мешает читать)
function calm(cv, gray, con) {
  try {
    const im = cv.x.getImageData(0, 0, cv.w, cv.h), d = im.data;
    for (let i = 0; i < d.length; i += 4) {
      const y = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
      for (let k = 0; k < 3; k++) { const c = d[i + k] * (1 - gray) + y * gray; d[i + k] = 128 + (c - 128) * con; }
    }
    cv.x.putImageData(im, 0, 0);
  } catch (e) {}
}
// цвет верха: средний по верхней шестой
function topOf(cv) {
  try {
    const rows = Math.max(1, Math.round(cv.h / 6)), d = cv.x.getImageData(0, 0, cv.w, rows).data;
    let r = 0, g = 0, b = 0, n = 0;
    for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
    if (n) return "#" + hex(r / n) + hex(g / n) + hex(b / n);
  } catch (e) {}
  return "#3A3026";
}
/** Из чёткой копии (холст) — фото нужной силы: { src, top, blur }. */
function fromSharp(doc, sharp, blur) {
  const b = blurOf(blur);
  if (b === "none") {
    const small = canvas(doc, 20, Math.round(20 / (SHARP_W / SHARP_H)));
    small.x.drawImage(sharp.c, 0, 0, small.w, small.h);
    return { src: sharp.c.toDataURL("image/jpeg", 0.8), top: topOf(small), blur: b };
  }
  const st = BLUR_STEPS[b], ar = PHOTO_W / PHOTO_H;
  // шаг вниз — через промежуточную картинку (из большого фото сразу в крошечную сглаживание теряет пятна)
  const mid = canvas(doc, st.mid, Math.round(st.mid / ar));
  mid.x.drawImage(sharp.c, 0, 0, mid.w, mid.h);
  let cur = canvas(doc, st.small, Math.round(st.small / ar));
  cur.x.drawImage(mid.c, 0, 0, cur.w, cur.h);
  calm(cur, st.gray, st.con);
  const top = topOf(cur);
  while (cur.w * 2 < st.w) { const n = canvas(doc, cur.w * 2, cur.h * 2); n.x.drawImage(cur.c, 0, 0, n.w, n.h); cur = n; }
  const out = canvas(doc, st.w, st.h);
  out.x.drawImage(cur.c, 0, 0, st.w, st.h);
  return { src: out.c.toDataURL("image/jpeg", st.q), top, blur: b };
}
/** Файл с телефона → { src, top, blur, sharp } для setWallPhoto. blur — сила (по умолчанию последняя выбранная). doc — для проверок. */
export async function makeWallPhoto(file, doc = typeof document !== "undefined" ? document : null, blur = BLUR) {
  if (!file || !doc) throw new Error("no file");
  const img = await loadImage(file);
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
  if (!iw || !ih) throw new Error("image");
  const ar = SHARP_W / SHARP_H;
  let sw = iw, sh = ih, sx = 0, sy = 0;
  if (iw / ih > ar) { sw = ih * ar; sx = (iw - sw) / 2; } else { sh = iw / ar; sy = (ih - sh) / 2; }
  const sharp = canvas(doc, SHARP_W, SHARP_H);
  sharp.x.drawImage(img, sx, sy, sw, sh, 0, 0, SHARP_W, SHARP_H);
  const p = fromSharp(doc, sharp, blur);
  return { ...p, sharp: p.blur === "none" ? p.src : sharp.c.toDataURL("image/jpeg", 0.8) };
}
/** Та же фотография другой силы — из чёткой копии (без повторного выбора). Ответ — { src, top, blur } для setWallPhoto. */
export async function reblurWallPhoto(sharpSrc, blur, doc = typeof document !== "undefined" ? document : null) {
  if (!sharpSrc || !doc) throw new Error("no photo");
  const img = await loadSrc(sharpSrc);
  const sharp = canvas(doc, SHARP_W, SHARP_H);
  sharp.x.drawImage(img, 0, 0, SHARP_W, SHARP_H);
  return fromSharp(doc, sharp, blur);
}
