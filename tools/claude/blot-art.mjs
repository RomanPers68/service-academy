// tools/claude/blot-art.mjs — v259: рисунки картинки «Кляксы» (стиль по примеру владельца: чёрно-белое, чернила и персик,
// «Уж очень понравились подобные стили🥺»). Сверху — чернильная полоса под строкой кнопок, с подтёками и каплями; снизу —
// чернильная волна за панелью вкладок, из неё выглядывает клякса с глазами (свой герой, не котики примера). Ночью — то же
// молочным по чернилам. Под текстом ничего: подтёки слева короткие (там шапка «‹ Название»), длинные — справа.
// tools/claude/make-pastel.mjs blots переводит в WebP.
import { Doc, f } from "./pastel-art.mjs";

export const BLOT_INK = "#19162B", BLOT_MILK = "#F3EEE6";
// подтёк: от кромки base вниз на len, ширина у кромки w, внизу — капля радиуса r
function dripPath(x, base, len, w, r) {   // обход справа налево: правый край, капля, левый край
  const y = base + len;
  return " L" + f(x + w * 1.6) + " " + f(base) + " C" + f(x + w * 0.7) + " " + f(base) + " " + f(x + r) + " " + f(base + len * 0.35) + " " + f(x + r) + " " + f(y - r) +
    " A" + f(r) + " " + f(r) + " 0 0 1 " + f(x - r) + " " + f(y - r) + " C" + f(x - r) + " " + f(base + len * 0.35) + " " + f(x - w * 0.7) + " " + f(base) + " " + f(x - w * 1.6) + " " + f(base);
}
// полоса сверху: ровная до кромки base, по кромке — подтёки (x, длина, ширина, капля)
function band(D, base, drips, col) {
  let d = "M-4 -4 L397 -4 L397 " + f(base);
  const list = drips.slice().sort((a, b) => b[0] - a[0]);   // справа налево
  for (const [x, len, w, r] of list) d += dripPath(x, base, len, w, r);
  d += " L-4 " + f(base) + "Z";
  D.add("<path d='" + d + "' fill='" + col + "'/>");
}
const drop = (x, y, r, c) => "<path d='M" + f(x) + " " + f(y - r * 2.1) + " C" + f(x + r * 0.5) + " " + f(y - r * 1.2) + " " + f(x + r) + " " + f(y - r * 0.6) + " " + f(x + r) + " " + f(y) +
  " A" + f(r) + " " + f(r) + " 0 0 1 " + f(x - r) + " " + f(y) + " C" + f(x - r) + " " + f(y - r * 0.6) + " " + f(x - r * 0.5) + " " + f(y - r * 1.2) + " " + f(x) + " " + f(y - r * 2.1) + "Z' fill='" + c + "'/>";

// верх: кромка полосы — по низу строки кнопок (y 86 на рисунке); слева подтёки не ниже y 96 (кнопка «‹» и название
// экрана), справа длиннее, но не ниже y ≈ 150: полоса — фон колонки, она уезжает вместе со строкой кнопок
const DRIPS = [[30, 6, 9, 5], [88, 9, 6, 4], [150, 5, 12, 6], [212, 8, 7, 4], [266, 24, 8, 5.5], [312, 42, 10, 7], [350, 16, 7, 4.5], [378, 32, 6, 4.5]];
function sky(col) {
  const D = new Doc(393, 160);
  band(D, 86, DRIPS, col);
  D.add(drop(266, 124, 3.4, col) + drop(312, 148, 4.4, col) + drop(378, 134, 3.2, col));
  return D.svg("xMidYMin meet");
}
export const blotsLightSky = () => sky(BLOT_INK);
export const blotsDarkSky = () => sky(BLOT_MILK);

// главная: клякса с глазами выглядывает справа от цитаты (y экрана = 632 + y; верх панели вкладок — y ≈ 145, её волна
// начинается на 12 точек выше — низ кляксы уходит под неё). Только на главной: там это место свободно.
function creature(col, eyes) {
  const D = new Doc(393, 220);
  D.add("<path d='M190 220 L190 170 C196 150 206 140 214 122 C224 98 242 86 262 86 C284 86 300 98 308 118 C316 136 326 150 334 170 L334 220Z' fill='" + col + "'/>");
  D.add(drop(198, 128, 3, col) + drop(344, 112, 2.6, col) + "<circle cx='206' cy='104' r='2.2' fill='" + col + "'/><circle cx='326' cy='100' r='1.8' fill='" + col + "'/>");
  const E = [[248, 112, 11, 13], [278, 110, 10, 12]];
  for (const [x, y, rx, ry] of E) {
    D.add("<ellipse cx='" + f(x) + "' cy='" + f(y) + "' rx='" + f(rx) + "' ry='" + f(ry) + "' fill='" + eyes.white + "'" + (eyes.ring ? " stroke='" + eyes.ring + "' stroke-width='2'" : "") + "/>");
    D.add("<ellipse cx='" + f(x - rx * 0.28) + "' cy='" + f(y - ry * 0.16) + "' rx='" + f(rx * 0.56) + "' ry='" + f(ry * 0.6) + "' fill='" + eyes.pupil + "'/>");
    D.add("<circle cx='" + f(x - rx * 0.44) + "' cy='" + f(y - ry * 0.38) + "' r='" + f(rx * 0.2) + "' fill='" + eyes.glint + "'/>");
  }
  return D.svg("xMidYMax meet");
}
export const blotsLightGround = () => creature(BLOT_INK, { white: "#FFFFFF", pupil: BLOT_INK, glint: "#FFFFFF" });
export const blotsDarkGround = () => creature(BLOT_MILK, { white: "#FFFFFF", pupil: BLOT_INK, glint: "#FFFFFF", ring: BLOT_INK });
// волна под панелью вкладок: волнистый верх, ниже сплошная (CSS доливает цветом до низа экрана)
function wave(col) {
  const D = new Doc(393, 40);
  D.add("<path d='M-4 16 C30 6 70 6 104 14 C140 22 176 22 214 12 C250 3 292 4 326 14 C352 21 374 20 397 12 L397 40 L-4 40Z' fill='" + col + "'/>");
  return D.svg("none");
}
export const blotsLightWave = () => wave(BLOT_INK);
export const blotsDarkWave = () => wave(BLOT_MILK);
export { band, drop, creature, sky, wave, DRIPS };
