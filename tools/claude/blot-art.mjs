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

// верх: кромка полосы — y 86 (низ строки кнопок); слева подтёки не ниже y 96 (кнопка «‹» и название экрана), справа длинные
const DRIPS = [[30, 6, 9, 5], [88, 9, 6, 4], [150, 5, 12, 6], [212, 8, 7, 4], [266, 30, 8, 5.5], [312, 58, 10, 7], [350, 20, 7, 4.5], [378, 42, 6, 4.5]];
function sky(col) {
  const D = new Doc(393, 190);
  band(D, 86, DRIPS, col);
  D.add(drop(266, 134, 3.6, col) + drop(312, 172, 4.6, col) + drop(378, 150, 3.4, col));
  return D.svg("xMidYMin meet");
}
export const blotsLightSky = () => sky(BLOT_INK);
export const blotsDarkSky = () => sky(BLOT_MILK);

// низ: y экрана = 632 + y (картинка 393 × 220 у нижнего края). Круги треков — до y ≈ 81, цитата слева (x 30–170) — y ≈ 116,
// верх панели вкладок — y ≈ 145. Волна слева прячется за панелью; справа от цитаты поднимается, и из неё выглядывает клякса.
function ground(col, eyes) {
  const D = new Doc(393, 220);
  const d = "M-4 230 L-4 150 C40 146 110 150 168 146 C196 144 210 132 218 112 C226 92 244 84 264 84 C286 84 302 94 310 112 C318 128 332 124 352 116 C370 110 384 110 397 112 L397 230Z";
  D.add("<path d='" + d + "' fill='" + col + "'/>");
  // капли вокруг, как брызги
  D.add(drop(196, 128, 3.2, col) + drop(344, 98, 2.6, col) + "<circle cx='208' cy='100' r='2.4' fill='" + col + "'/><circle cx='326' cy='96' r='1.8' fill='" + col + "'/>");
  // глаза: белки, зрачки смотрят влево-вверх (на цитату и треки), блики
  const E = [[248, 110, 11, 13], [278, 108, 10, 12]];
  for (const [x, y, rx, ry] of E) {
    D.add("<ellipse cx='" + f(x) + "' cy='" + f(y) + "' rx='" + f(rx) + "' ry='" + f(ry) + "' fill='" + eyes.white + "'" + (eyes.ring ? " stroke='" + eyes.ring + "' stroke-width='2'" : "") + "/>");
    D.add("<ellipse cx='" + f(x - rx * 0.28) + "' cy='" + f(y - ry * 0.16) + "' rx='" + f(rx * 0.56) + "' ry='" + f(ry * 0.6) + "' fill='" + eyes.pupil + "'/>");
    D.add("<circle cx='" + f(x - rx * 0.44) + "' cy='" + f(y - ry * 0.38) + "' r='" + f(rx * 0.2) + "' fill='" + eyes.glint + "'/>");
  }
  return D.svg("xMidYMax meet");
}
export const blotsLightGround = () => ground(BLOT_INK, { white: "#FFFFFF", pupil: BLOT_INK, glint: "#FFFFFF" });
export const blotsDarkGround = () => ground(BLOT_MILK, { white: "#FFFFFF", pupil: BLOT_INK, glint: "#FFFFFF", ring: BLOT_INK });
export { band, drop, ground, sky, DRIPS };
