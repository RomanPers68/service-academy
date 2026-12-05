// lib/materials.js — v252 (Доп. 578): материалы «Мрамор», «Дерево», «Бархат». Владелец: «Ну давай ещё поработаем над
// разнообразием и красотой😉» → выбрал «Живые материалы», «Живые картинки», «Новые цвета». Это первое.
// Три новых вида поверх «Линзы» (как «Матовое стекло» и другие из v243): та же раскладка и метки, свой материал.
// • Мрамор — полированный камень с прожилками: в тёмной теме чёрный (как неро маркина), в светлой белый (каррара).
// • Дерево — тёплый орех, как барная стойка; в светлой теме светлый дуб.
// • Бархат — мягкий ворс в цвет акцента: в «Золоте» коньячный, в «Розе» винный, в «Сапфире» синий, в «Изумруде» зелёный.
// Фактуры — картинки (public/assets/materials): фильтр SVG телефон считал бы на каждой карточке заново, а картинку
// декодирует один раз. Мелкий ворс бархата — маленькая плитка SVG, одна на всё приложение.
// v253 (Доп. 579), владелец о v252: «Новые элементы нужно доработать в плане визуала. Все, но в основном новые
// материалы». Фактуры v252 (шум SVG) выходили мутными: прожилки — короткие царапины, дерево — смазанные полосы, бархат
// в «Золоте» — болотный. Теперь их считает tools/claude/make-materials.py (шум Перлина, плитка без швов), плитка
// лежит в одном масштабе, а соседние карточки берут разные её места.
// Отсюда берут: CSS видов (ui/look-skins.js), стекло карточек на стилях T (lib/backdrop.js bglass), примерка и
// живые карточки материалов (ui/appearance.jsx). Чистые функции: их проверяют тесты в Node.
// v258 (Доп. 584): «Пастель» — по картинкам владельца («Оба прекрасны☺️ Делаем😉»): карточки сплошные, без фактуры —
// в светлой теме белые с мягкой тёплой тенью, в тёмной синие; кружки — такие же, с тенью под собой; главная кнопка
// залитая: синяя в светлой, молочная в тёмной. Своих картинок у пастели нет.

import { pcolor, prgb } from "./palette.js";   // v259: пастель — в цвет палитры

export const MATERIALS = ["marble", "wood", "velvet"];
// v258: виды со сплошной поверхностью из этого модуля (карточка, кружок, кнопка — те же функции, без фактуры)
export const SOLIDS = ["pastel", "relief", "blot", "moss"];   // v259: и «Рельеф», «Клякса», «Мох»
export const SURFACES = [...MATERIALS, ...SOLIDS];
// v258: «Пастель» — сплошные цвета: [тёмная, светлая]
export const PASTEL = {
  card: ["linear-gradient(180deg,#2D4673 0%,#24395F 100%)", "linear-gradient(180deg,#FFFFFF 0%,#FDFDFE 100%)"],
  edge: ["rgba(160,190,240,0.16)", "rgba(255,255,255,0.95)"],
  shadow: ["inset 0 1px 0 rgba(255,255,255,0.06),0 14px 30px rgba(4,9,22,0.5),0 2px 6px rgba(4,9,22,0.3)",
    "0 12px 28px rgba(201,124,108,0.16),0 2px 6px rgba(201,124,108,0.08)"],
  ink: ["#EEF3FB", "#233F66"], sub: ["#9CB1D0", "#516A8D"],
  disc: ["linear-gradient(180deg,#3A5888,#2C4672)", "linear-gradient(180deg,#FFFFFF,#F6F9FD)"],
  rim: ["rgba(160,190,240,0.22)", "rgba(78,143,208,0.14)"], ring: ["rgba(160,190,240,0.16)", "rgba(78,143,208,0.14)"], hl: ["rgba(255,255,255,0.12)", "rgba(255,255,255,1)"],
  drop: ["0 6px 14px rgba(4,9,22,0.45)", "0 6px 14px rgba(201,124,108,0.2),0 1px 3px rgba(201,124,108,0.12)"],
  btn: ["linear-gradient(180deg,#FFF7EA,#EBDDC3)", "linear-gradient(180deg,#80B8EC,#4A87CB)"], btnInk: ["#24395F", "#FFFFFF"],
  btnShadow: ["0 10px 22px rgba(4,9,22,0.5)", "0 10px 22px rgba(74,135,203,0.38)"],
};
// v259: розовая пастель («Рассвет», «Сумерки»): залитая кнопка, её тень и тонкие ободки светлой темы — в цвет палитры.
// Пишутся золотом через палитру: в «Небе» выходит прежний голубой (#7BB8F2 → #4987CC), в «Коралле» — коралловый,
// в «Золоте» — золотой. Тёмная тема — как была: молочная кнопка, синие карточки.
export function pastel() {
  const b = prgb("#A27F2C"), r = prgb("#AC853C");
  return { ...PASTEL,
    btn: [PASTEL.btn[0], "linear-gradient(180deg," + pcolor("#D5AC70") + "," + pcolor("#A27F2C") + ")"],
    btnShadow: [PASTEL.btnShadow[0], "0 10px 22px rgba(" + b + ",0.38)"],
    rim: [PASTEL.rim[0], "rgba(" + r + ",0.14)"], ring: [PASTEL.ring[0], "rgba(" + r + ",0.14)"], sel: ["rgba(160,190,240,0.16)", "rgba(" + r + ",0.16)"] };
}
const pv = (k, light) => pastel()[k][light ? 1 : 0];

// v259: «Рельеф» — неоморфизм по примеру владельца («Уж очень понравились подобные стили🥺»): карточки и кнопки того же
// цвета, что фон, будто выдавлены из него — свет слева сверху, тень справа снизу; нажатое и поля — вдавлены. Чтобы ничего
// не сливалось с фоном: текст тёмный (в тёмной теме светлый), главная кнопка залитая — бирюзой через палитру.
// [тёмная, светлая]
export const RELIEF = {
  card: ["#26282D", "#ECE6DC"], edge: ["rgba(255,255,255,0.035)", "rgba(255,255,255,0.55)"],
  shadow: ["-5px -5px 12px rgba(255,255,255,0.04),7px 7px 16px rgba(0,0,0,0.55)", "-6px -6px 14px rgba(255,255,255,0.92),7px 7px 16px rgba(150,128,96,0.32)"],
  ink: ["#EDE9E3", "#2A2621"], sub: ["#A7A097", "#6C655B"],
  disc: ["#282A30", "#EDE7DE"],
  drop: ["-3px -3px 8px rgba(255,255,255,0.045),4px 4px 10px rgba(0,0,0,0.55)", "-4px -4px 9px rgba(255,255,255,0.95),4px 4px 10px rgba(150,128,96,0.34)"],
  inset: ["inset 3px 3px 7px rgba(0,0,0,0.6),inset -3px -3px 7px rgba(255,255,255,0.045)", "inset 3px 3px 7px rgba(150,128,96,0.32),inset -3px -3px 7px rgba(255,255,255,0.92)"],
  btnInk: ["#0B2023", "#FFFFFF"],
};
export function relief() {
  return { ...RELIEF,
    btn: ["linear-gradient(180deg," + pcolor("#D5B689") + "," + pcolor("#BD9A64") + ")", "linear-gradient(180deg," + pcolor("#7E602B") + "," + pcolor("#5C4619") + ")"],
    btnShadow: ["-3px -3px 8px rgba(255,255,255,0.05),5px 5px 12px rgba(0,0,0,0.6)", "-4px -4px 10px rgba(255,255,255,0.9),5px 6px 14px rgba(" + prgb("#5C4619") + ",0.35)"] };
}
const rv = (k, light) => relief()[k][light ? 1 : 0];

// v259: «Клякса» — чернила и бумага по примеру владельца: карточки и кружки с толстой чернильной обводкой, без теней;
// выбранное залито чернилами; главная кнопка — персиковая (через палитру: в «Меди» — как на примере) с обводкой. Ночью
// наоборот: чернильные карточки с молочной обводкой. [тёмная, светлая]
export const BLOT = {
  card: ["#1F1C33", "#FFFFFF"], line: ["rgba(243,238,230,0.92)", "#19162B"],
  ink: ["#F5F1EA", "#19162B"], sub: ["#B7B2C4", "#5B5770"],
  disc: ["#1F1C33", "#FFFFFF"], fill: ["#F3EEE6", "#19162B"], fillInk: ["#19162B", "#FFFFFF"], btnInk: ["#19162B", "#19162B"],
};
export function blot() {
  const peach = "linear-gradient(180deg," + pcolor("#E6C07D") + "," + pcolor("#DEAE60") + ")";
  return { ...BLOT, btn: [peach, peach], peach: pcolor("#E6C07D"),
    shadow: ["0 0 0 2px " + BLOT.line[0], "0 0 0 2px " + BLOT.line[1]], ring: ["inset 0 0 0 2px " + BLOT.line[0], "inset 0 0 0 2px " + BLOT.line[1]] };
}
const bv = (k, light) => blot()[k][light ? 1 : 0];

// v259: «Мох» — два примера владельца в одном («смиксовать и сделать один в едином стиле😉»): слоновая кость и мягкие
// выпуклые карточки (как «Рельеф», но светлее и мягче), главная кнопка — хвойная (ночью — шалфей), «Начать» и кружок
// чата — медные, с бликом и тонкими кольцами, как ручки на первом примере. Цвета свои, не от палитры: это и есть «Мох».
// [тёмная, светлая]
export const MOSS = {
  card: ["#26342C", "#F8F5EF"], edge: ["rgba(233,226,208,0.06)", "rgba(255,255,255,0.85)"],
  shadow: ["-4px -4px 10px rgba(255,255,255,0.035),6px 8px 18px rgba(0,0,0,0.45)", "-5px -5px 12px rgba(255,255,255,0.92),6px 7px 16px rgba(86,98,78,0.16)"],
  ink: ["#EFE9DD", "#22291F"], sub: ["#B3B9A8", "#66705E"],
  disc: ["#2A3830", "#F8F5EF"],
  drop: ["-3px -3px 8px rgba(255,255,255,0.04),4px 5px 12px rgba(0,0,0,0.5)", "-3px -3px 8px rgba(255,255,255,0.95),4px 5px 10px rgba(86,98,78,0.2)"],
  inset: ["inset 3px 3px 7px rgba(0,0,0,0.5),inset -3px -3px 7px rgba(255,255,255,0.04)", "inset 3px 3px 7px rgba(86,98,78,0.2),inset -3px -3px 7px rgba(255,255,255,0.95)"],
  btn: ["linear-gradient(180deg,#D3DFC8,#B3C7A7)", "linear-gradient(180deg,#2F5E40,#1F4A2E)"], btnInk: ["#1B2A1F", "#F4F0E6"],
  btnShadow: ["-3px -3px 8px rgba(255,255,255,0.04),5px 6px 14px rgba(0,0,0,0.5)", "-3px -3px 8px rgba(255,255,255,0.9),5px 6px 14px rgba(31,74,46,0.28)"],
  // медь: блик слева сверху, к краю темнее, тонкие кольца — как точёная ручка
  copper: "repeating-radial-gradient(circle at 50% 50%,rgba(255,236,214,0.07) 0 1px,rgba(80,36,12,0.06) 1px 2.5px),radial-gradient(circle at 34% 28%,#F6CDA8 0%,#D9935F 34%,#B06A3C 66%,#8A4A26 100%)",
  copperInk: "#FFF8EE", ring: ["rgba(176,200,160,0.5)", "rgba(31,74,46,0.45)"],
};
const mv = (k, light) => MOSS[k][light ? 1 : 0];
// v253: фактуры с номером -2 (сервис-воркер держит /assets/* как неизменные; новая фактура — новый номер). Мрамор:
// прожилки текут и ветвятся; дерево: кольца, поры и волокна; бархат: не цвет, а свет складок (белое и чёрное с
// прозрачностью поверх цвета акцента), у тёмной и светлой темы своя сила.
export const MAT_IMG = {
  marble: { dark: "/assets/materials/marble-dark-2.webp", light: "/assets/materials/marble-light-2.webp" },
  wood: { dark: "/assets/materials/wood-dark-2.webp", light: "/assets/materials/wood-light-2.webp" },
  velvet: { dark: "/assets/materials/velvet-dark-2.webp", light: "/assets/materials/velvet-light-2.webp" },
};
// v253: плитка в одном масштабе на любой карточке (v252 растягивала картинку на карточку: на маленькой прожилки мельчали,
// на большой расплывались, а одинаковые карточки показывали один и тот же кусок). Откуда начать — у соседних карточек
// своё место (--mo, ui/look-skins.js MAT_SHIFT): плитки в ряд не повторяют друг друга.
export const MAT_TILE = { marble: 520, wood: 500, velvet: 520 };
const tex = (kind, th, size = MAT_TILE[kind], pos = "var(--mo,0px 0px)") => "url(" + MAT_IMG[kind][th] + ") " + pos + "/" + size + "px " + size + "px repeat";

// ворс бархата: мелкий шум; плитка одного размера — телефон рисует её один раз на всё приложение
const PILE = (c, a) => "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='140' height='140'><filter id='n'>" +
  "<feTurbulence type='fractalNoise' baseFrequency='1.1' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 " + c[0] + "  0 0 0 0 " + c[1] +
  "  0 0 0 0 " + c[2] + "  0 0 0 " + a + " 0'/></filter><rect width='140' height='140' filter='url(%23n)'/></svg>\")";
export const PILE_DARK = PILE([1, 0.92, 0.78], 0.07), PILE_LIGHT = PILE([0.35, 0.25, 0.12], 0.06);

// ── цвет: "#RRGGBB" ↔ HSL ──
const HEX = /^#([0-9a-fA-F]{6})/;
function hexToHsl(hex) {
  const m = HEX.exec(hex || "");
  if (!m) return { h: 40, s: 0.55, l: 0.62 };
  const n = parseInt(m[1], 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  let h = 0, s = 0;
  if (mx !== mn) {
    const d = mx - mn;
    s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h *= 60;
  }
  return { h, s, l };
}
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
function hsl(h, s, l, a) {
  const k = (n) => (n + h / 30) % 12, q = s * Math.min(l, 1 - l);
  const f = (n) => Math.round(255 * (l - q * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1))));
  const [r, g, b] = [f(0), f(8), f(4)];
  return a == null ? "rgb(" + r + "," + g + "," + b + ")" : "rgba(" + r + "," + g + "," + b + "," + a + ")";
}

// v253: оттенок бархата. Тёмный жёлтый выглядит болотным (v252: «золотой» бархат вышел оливковым), поэтому золото и
// жёлто-зелёный уходят в коньячный; остальные цвета — как у акцента.
export const velvetHue = (h) => (h >= 36 && h < 75 ? 30 + (h - 36) * 0.12 : h);

const toHex = (rgb) => "#" + rgb.match(/\d+/g).slice(0, 3).map((n) => (+n).toString(16).padStart(2, "0")).join("").toUpperCase();

/** Тона бархата от цвета акцента: основа и глубина, отлив ворса (sheen(a) — с прозрачностью), кнопка. */
export function velvetTones(acc, light) {
  const { h: h0, s } = hexToHsl(acc), h = velvetHue(h0);
  if (light) {
    const sl = clamp(s * 0.6, 0.22, 0.45);   // пастель приглушённая: цифры цвета акцента на ней читаются
    return { h, base: hsl(h, sl, 0.83), deep: hsl(h, sl, 0.75), pale: hsl(h, sl * 0.8, 0.92), sheen: (a) => "rgba(255,255,255," + a + ")", shade: (a) => hsl(h, sl, 0.38, a),
      rim: hsl(h, sl, 0.4, 0.24), ring: hsl(h, sl, 0.4, 0.14), hl: "rgba(255,255,255,0.75)",
      btn: hsl(h, clamp(s, 0.4, 0.7), 0.3), btnDeep: hsl(h, clamp(s, 0.4, 0.7), 0.21), btnInk: hsl(h, 0.6, 0.95) };
  }
  const sd = clamp(s * 1.15, 0.45, 0.8), ss = clamp(sd + 0.05, 0.5, 0.88);
  return { h, base: hsl(h, sd, 0.16), deep: hsl(h, sd, 0.085), sheen: (a) => hsl(h + 3, ss, 0.56, a), shade: (a) => "rgba(0,0,0," + a + ")",
    rim: hsl(h + 3, ss, 0.62, 0.34), ring: hsl(h + 3, ss, 0.62, 0.16), hl: hsl(h + 3, ss, 0.7, 0.3),
    btn: hsl(h, sd, 0.3), btnDeep: hsl(h, sd, 0.19), btnInk: hsl(h, 0.55, 0.93) };
}

// полировка камня: мягкий блик по диагонали; у дерева — атлас: свет сверху, тень книзу
const GLOSS_D = "linear-gradient(118deg,rgba(255,255,255,0.075) 0%,rgba(255,255,255,0.02) 28%,rgba(255,255,255,0) 46%,rgba(255,255,255,0) 72%,rgba(255,255,255,0.035) 100%)";
const GLOSS_L = "linear-gradient(118deg,rgba(255,255,255,0.6) 0%,rgba(255,255,255,0.14) 30%,rgba(255,255,255,0) 50%,rgba(255,255,255,0) 76%,rgba(255,255,255,0.25) 100%)";
const SATIN_D = "linear-gradient(180deg,rgba(255,232,196,0.08) 0%,rgba(255,232,196,0) 38%,rgba(0,0,0,0) 62%,rgba(0,0,0,0.18) 100%)";
const SATIN_L = "linear-gradient(180deg,rgba(255,255,255,0.42) 0%,rgba(255,255,255,0) 42%,rgba(120,80,30,0) 70%,rgba(120,80,30,0.07) 100%)";
// бархат: отлив по ворсу наискосок и глубина к середине (как подушка: края светлее, середина темнее)
const velvetLayers = (v, light, size) => [
  "linear-gradient(112deg," + v.sheen(light ? 0.5 : 0.2) + " 0%," + v.sheen(light ? 0.12 : 0.05) + " 24%," + v.sheen(0) + " 44%," + v.sheen(0) + " 70%," + v.sheen(light ? 0.22 : 0.09) + " 100%)",
  "radial-gradient(90% 80% at 50% 55%," + v.shade(light ? 0.07 : 0.28) + " 0%," + v.shade(light ? 0.02 : 0.1) + " 55%," + v.shade(0) + " 100%)",
  tex("velvet", light ? "light" : "dark", size), light ? PILE_LIGHT : PILE_DARK];

/**
 * Материал карточки: { bg, edge, shadow, ink, sub } — bg годится в background (последний слой — цвет).
 * kind — marble | wood | velvet; light — светлая тема; acc — цвет акцента "#RRGGBB" (нужен бархату).
 */
export function matCard(kind, light, acc) {
  if (kind === "marble") return light
    ? { bg: GLOSS_L + "," + tex("marble", "light") + ",#F5F3EF", edge: "rgba(110,98,84,0.18)",
      shadow: "inset 0 1px 0 rgba(255,255,255,0.95),inset 0 -1px 0 rgba(120,105,85,0.12),0 8px 18px rgba(70,58,42,0.13)", ink: "#26221C", sub: "#6A6156" }
    : { bg: GLOSS_D + "," + tex("marble", "dark") + ",#151518", edge: "rgba(255,255,255,0.13)",
      shadow: "inset 0 1px 0 rgba(255,255,255,0.13),inset 0 -1px 0 rgba(0,0,0,0.5),0 10px 24px rgba(0,0,0,0.45)", ink: "#F1EDE6", sub: "#B3ADA4" };
  if (kind === "wood") return light
    ? { bg: SATIN_L + "," + tex("wood", "light") + ",#E6D2B2", edge: "rgba(140,96,48,0.24)",
      shadow: "inset 0 1px 0 rgba(255,255,255,0.7),inset 0 -1px 0 rgba(120,80,30,0.12),0 8px 16px rgba(90,60,25,0.14)", ink: "#2C1D0C", sub: "#6B5133" }
    : { bg: SATIN_D + "," + tex("wood", "dark") + ",#4A3020", edge: "rgba(214,170,118,0.22)",
      shadow: "inset 0 1px 0 rgba(255,228,190,0.16),inset 0 -2px 0 rgba(0,0,0,0.28),0 10px 22px rgba(0,0,0,0.45)", ink: "#F6E8D2", sub: "#D2BB9C" };
  if (kind === "pastel") return { bg: pv("card", light), edge: pv("edge", light), shadow: pv("shadow", light), ink: pv("ink", light), sub: pv("sub", light) };   // v258
  if (kind === "relief") return { bg: rv("card", light), edge: rv("edge", light), shadow: rv("shadow", light), ink: rv("ink", light), sub: rv("sub", light) };   // v259
  if (kind === "blot") return { bg: bv("card", light), edge: "transparent", shadow: bv("shadow", light), ink: bv("ink", light), sub: bv("sub", light) };   // v259
  if (kind === "moss") return { bg: mv("card", light), edge: mv("edge", light), shadow: mv("shadow", light), ink: mv("ink", light), sub: mv("sub", light) };   // v259
  if (kind === "velvet") {
    const v = velvetTones(acc, light);
    return { bg: velvetLayers(v, light).join(",") + ",linear-gradient(180deg," + v.base + "," + v.deep + ")", edge: "transparent",
      shadow: light
        ? "inset 0 0 0 1px rgba(255,255,255,0.55),inset 0 0 18px 2px rgba(255,255,255,0.5),inset 0 -12px 22px " + v.shade(0.12) + ",0 8px 18px rgba(80,55,30,0.14)"
        : "inset 0 0 0 1px " + v.sheen(0.12) + ",inset 0 0 20px 1px " + v.sheen(0.16) + ",inset 0 -14px 26px rgba(0,0,0,0.32),0 10px 24px rgba(0,0,0,0.5)",
      ink: light ? toHex(hsl(v.h, 0.4, 0.14)) : "#F4EADA", sub: light ? toHex(hsl(v.h, 0.25, 0.33)) : "#CDBDA2" };
  }
  return null;
}

// кружок: выпуклый блик слева сверху, к краю темнее; фактура мельче (видно жилку или волокно, а не пятно)
const DOME_D = "radial-gradient(circle at 32% 26%,rgba(255,255,255,0.34),rgba(255,255,255,0.06) 34%,rgba(255,255,255,0) 52%),radial-gradient(circle at 50% 50%,rgba(0,0,0,0) 56%,rgba(0,0,0,0.36) 100%)";
const DOME_L = "radial-gradient(circle at 32% 26%,rgba(255,255,255,0.75),rgba(255,255,255,0.12) 34%,rgba(255,255,255,0) 52%),radial-gradient(circle at 50% 50%,rgba(0,0,0,0) 58%,rgba(60,45,25,0.16) 100%)";
/**
 * Кружок-линза из материала: { bg, rim, ring, hl } — bg в background, rim и hl — во внутреннюю тень, ring — кольцо.
 */
export function matDisc(kind, light, acc) {
  if (kind === "marble") return light
    ? { bg: DOME_L + "," + tex("marble", "light", 240, "46% 33%") + ",#F1EFEA", rim: "rgba(90,80,70,0.3)", ring: "rgba(90,80,70,0.16)", hl: "rgba(255,255,255,0.9)" }
    : { bg: DOME_D + "," + tex("marble", "dark", 240, "46% 33%") + ",#17171A", rim: "rgba(255,255,255,0.3)", ring: "rgba(255,255,255,0.14)", hl: "rgba(255,255,255,0.32)" };
  if (kind === "wood") return light
    ? { bg: DOME_L + "," + tex("wood", "light", 260, "30% 40%") + ",#DCC29A", rim: "rgba(120,80,40,0.4)", ring: "rgba(120,80,40,0.2)", hl: "rgba(255,255,255,0.7)" }
    : { bg: DOME_D + "," + tex("wood", "dark", 260, "30% 40%") + ",#4A3019", rim: "rgba(220,178,118,0.55)", ring: "rgba(220,178,118,0.24)", hl: "rgba(255,226,180,0.32)" };
  if (kind === "pastel") return { bg: pv("disc", light), rim: pv("rim", light), ring: pv("ring", light), hl: pv("hl", light) };   // v258
  if (kind === "relief") return { bg: rv("disc", light), rim: "transparent", ring: "transparent", hl: "transparent" };   // v259
  if (kind === "blot") return { bg: bv("disc", light), rim: bv("line", light), ring: "transparent", hl: "transparent" };   // v259
  if (kind === "moss") return { bg: mv("disc", light), rim: "transparent", ring: "transparent", hl: "transparent" };   // v259
  if (kind === "velvet") {
    const v = velvetTones(acc, light);
    return { bg: "radial-gradient(circle at 36% 28%," + v.sheen(light ? 0.85 : 0.5) + "," + v.sheen(light ? 0.2 : 0.1) + " 38%," + v.sheen(0) + " 60%)," +
      "radial-gradient(circle at 50% 50%," + v.shade(0) + " 55%," + v.shade(light ? 0.16 : 0.4) + " 100%)," + tex("velvet", light ? "light" : "dark", 200, "40% 40%") + "," +
      (light ? PILE_LIGHT : PILE_DARK) + "," + v.base, rim: v.rim, ring: v.ring, hl: v.hl };
  }
  return null;
}

/** Главная кнопка («Начать», «Продолжить»): мрамор и дерево — светлый материал на тёмной теме и наоборот, бархат — плотный;
 *  v258: пастель — залитая, синяя в светлой теме, молочная в тёмной. */
export function matButton(kind, light, acc) {
  if (kind === "pastel") return { bg: pv("btn", light), ink: pv("btnInk", light) };
  if (kind === "relief") return { bg: rv("btn", light), ink: rv("btnInk", light) };   // v259
  if (kind === "blot") return { bg: bv("btn", light), ink: bv("btnInk", light) };   // v259
  if (kind === "moss") return { bg: mv("btn", light), ink: mv("btnInk", light) };   // v259
  if (kind === "marble") return light
    ? { bg: "linear-gradient(180deg,rgba(255,255,255,0.16) 0%,rgba(255,255,255,0.02) 45%,rgba(0,0,0,0.25) 100%)," + tex("marble", "dark", 380, "30% 40%") + ",#151518", ink: "#F3EEE6" }
    : { bg: "linear-gradient(180deg,rgba(255,255,255,0.32) 0%,rgba(255,255,255,0.04) 44%,rgba(0,0,0,0) 58%,rgba(60,50,38,0.2) 100%)," + tex("marble", "light", 380, "30% 40%") + ",#E6E1D8", ink: "#2A251E" };
  if (kind === "wood") return light
    ? { bg: "linear-gradient(180deg,rgba(255,226,180,0.18) 0%,rgba(255,226,180,0.02) 45%,rgba(0,0,0,0.26) 100%)," + tex("wood", "dark", 420, "20% 30%") + ",#4A3020", ink: "#F6E8D2" }
    : { bg: "linear-gradient(180deg,rgba(255,255,255,0.42) 0%,rgba(255,255,255,0.06) 45%,rgba(120,80,30,0.16) 100%)," + tex("wood", "light", 420, "20% 30%") + ",#E3CFAD", ink: "#2C1D0C" };
  if (kind === "velvet") {
    const v = velvetTones(acc, light);
    return { bg: "linear-gradient(180deg," + (light ? "rgba(255,255,255,0.22)" : v.sheen(0.32)) + " 0%," + (light ? "rgba(255,255,255,0.03)" : v.sheen(0.07)) + " 45%,rgba(0,0,0,0.22) 100%)," +
      tex("velvet", "dark", 300, "30% 30%") + "," + PILE_DARK + ",linear-gradient(180deg," + v.btn + "," + v.btnDeep + ")", ink: v.btnInk };
  }
  return null;
}

/** Фон карточки одной строкой — для стекла на стилях T (lib/backdrop.js bglass) и правил CSS. */
export const matFill = (kind, light, acc) => { const c = matCard(kind, light, acc); return c ? c.bg : null; };
