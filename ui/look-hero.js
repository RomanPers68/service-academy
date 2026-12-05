// ── v263 (Доп. 589): герой пустого экрана в характере вида. Где пусто («Работа над ошибками» без ошибок, «Ничего не
// найдено» в глоссарии, пустые блоки EmptyState) — вместо маленького значка рисунок вида: «Клякса» — клякса с глазами,
// как на её картинке; «Мох» — веточка; «Пастель» — солнце за облаком (ночью — месяц), с картинкой «Горы» («Рассвет»,
// «Сумерки») — солнце над горами (ночью — две луны). «Рельеф» — значок остаётся, но в выпуклом мягком квадрате.
// Разметка: data-look-hero на обёртке значка (в прочих видах значок как был) или пустой <span data-look-hero="only">
// со style display:none — его показывают только эти виды. Рисунки — SVG прямо в правилах, без файлов.
import { RELIEF } from "../lib/materials.js";

const INK = "#19162B", MILK = "#F3EEE6";
export function blotHero(dark) {
  const body = dark ? MILK : INK, ring = dark ? " stroke='" + INK + "' stroke-width='2'" : "", smile = dark ? INK : "#FFFFFF";
  return "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 90'>" +
    "<path d='M57 9c15-1 27 8 31 20 2 7 9 10 11 18 3 12-6 21-18 23-5 1-8 6-14 7-7 1-10-3-16-4-12-1-25-5-27-18-1-8 4-12 6-19 3-15 12-26 27-27z' fill='" + body + "'/>" +
    "<path d='M42 74c0 7 2 11 4.5 11s4.5-4 4.5-11z' fill='" + body + "'/><circle cx='101' cy='19' r='4' fill='" + body + "'/><circle cx='109' cy='31' r='2.2' fill='" + body + "'/>" +
    "<circle cx='15' cy='66' r='3' fill='" + body + "'/>" +
    "<circle cx='48' cy='39' r='10.5' fill='#FFFFFF'" + ring + "/><circle cx='72' cy='39' r='10.5' fill='#FFFFFF'" + ring + "/>" +
    "<circle cx='50.5' cy='41.5' r='4.6' fill='" + INK + "'/><circle cx='74.5' cy='41.5' r='4.6' fill='" + INK + "'/>" +
    "<path d='M51 58q9 6.5 18 0' stroke='" + smile + "' stroke-width='2.6' fill='none' stroke-linecap='round'/></svg>";
}
export function mossHero(dark) {
  const st = dark ? "#B3C7A7" : "#2F5E40", fill = dark ? "rgba(179,199,167,0.2)" : "#DCE6D3";
  const leaf = (x, y, a, s = 1) => "<g transform='translate(" + x + " " + y + ") rotate(" + a + ") scale(" + s + ")'>" +
    "<path d='M0 0C7-9 20-11 29-5C21 3 8 6 0 0z' fill='" + fill + "' stroke='" + st + "' stroke-width='1.5' stroke-linejoin='round'/>" +
    "<path d='M3 -1C11-3 18-4 25-4.6' stroke='" + st + "' stroke-width='1' fill='none' stroke-linecap='round'/></g>";
  return "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 90'>" +
    "<path d='M22 84C38 72 54 56 66 36 73 23 82 14 98 7' stroke='" + st + "' stroke-width='2.2' fill='none' stroke-linecap='round'/>" +
    leaf(36, 72, -150, 0.9) + leaf(42, 67, -25, 0.95) + leaf(55, 54, -160) + leaf(61, 47, -40) + leaf(73, 28, -170, 0.9) + leaf(78, 22, -55, 0.85) + leaf(97, 7, -15, 0.7) + "</svg>";
}
export function skyHero(dark) {
  if (dark) return "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 90'><path d='M66 12a28 28 0 1 0 26 44 24 24 0 1 1-26-44z' fill='#FFF3DC'/>" +
    "<path d='M28 22l2 6 6 2-6 2-2 6-2-6-6-2 6-2z' fill='#CFE0FA'/><path d='M100 66l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z' fill='#CFE0FA'/>" +
    "<circle cx='22' cy='62' r='1.8' fill='#CFE0FA'/><circle cx='104' cy='22' r='1.5' fill='#CFE0FA'/>" +
    "<path d='M30 80c-7 0-11-4-11-9s5-9 10-9c2-7 8-11 15-11 7 0 12 4 14 10l4-.5c7 0 11 4.5 11 10s-5 9.5-11 9.5z' fill='#2F4A78' stroke='#4E6CA0' stroke-width='1.2'/></svg>";
  return "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 90'><defs><linearGradient id='s' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#FFE1CC'/>" +
    "<stop offset='1' stop-color='#F7AE92'/></linearGradient><linearGradient id='c' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#FFFFFF'/>" +
    "<stop offset='1' stop-color='#DCEAF8'/></linearGradient></defs><circle cx='76' cy='32' r='21' fill='url(#s)'/>" +
    "<path d='M28 74c-9 0-14-6-14-12s6-12 13-12c2-9 10-15 19-15 9 0 16 6 18 13 2-1 4-1 6-1 9 0 15 6 15 14 0 7-6 13-14 13z' fill='url(#c)' stroke='#C6DAF1' stroke-width='1.3'/>" +
    "<path d='M98 58l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z' fill='#9DC2EC'/></svg>";
}
export function peaksHero(dark) {
  if (dark) return "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 90'><circle cx='44' cy='30' r='15' fill='#FFE7D6'/><circle cx='80' cy='20' r='7' fill='#F6C3B6'/>" +
    "<path d='M0 90L26 54l14 14 22-34 26 40 14-14 18 30z' fill='#4A3F79'/><path d='M0 90l30-22 20 12 26-20 44 30z' fill='#6A4F86'/>" +
    "<path d='M62 34l-6 9h12z' fill='#F6C3B6' opacity='.85'/></svg>";
  return "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 90'><defs><linearGradient id='s' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#FFD8C8'/>" +
    "<stop offset='1' stop-color='#F29280'/></linearGradient></defs><circle cx='60' cy='42' r='22' fill='url(#s)'/>" +
    "<rect x='18' y='38' width='28' height='3' rx='1.5' fill='#FFFFFF'/><rect x='74' y='30' width='26' height='3' rx='1.5' fill='#FFFFFF'/>" +
    "<path d='M0 90L24 58l16 16 24-36 26 38 14-12 16 26z' fill='#E7AAB0'/><path d='M0 90l32-20 22 10 24-18 42 28z' fill='#F4C6C0'/>" +
    "<path d='M64 38l-7 10h14z' fill='#FFFFFF' opacity='.9'/></svg>";
}

const img = (svg) => "url(\"data:image/svg+xml," + encodeURIComponent(svg) + "\")";
const H = "[data-look-hero]";
// v265 (Доп. 591): рисунок — деталью вида (lib/details.js, ось «Рисунки», sa-d-ar): у вида — свой, пока рисунок «как у
// вида»; выбранный (sa-d-ar-sky…) — у любого вида. Начало правила: вид без выбранного рисунка или выбранный
const art = (looks, val, t = "") => "html" + t + ":is(" + looks.map((l) => l + ":not(.sa-d-ar)").concat(val ? [".sa-d-ar-" + val] : []).join(",") + ")";
export function heroCss() {
  const box = "{display:block!important;width:120px!important;height:90px!important;margin:0 auto 12px!important;padding:0!important;border:none!important;" +
    "border-radius:0!important;box-shadow:none!important;background-color:transparent!important;background-position:center!important;background-size:contain!important;" +
    "background-repeat:no-repeat!important}";
  const PICS = [".sa-d-ar-sky", ".sa-d-ar-peaks", ".sa-d-ar-blots", ".sa-d-ar-leaves"];
  const anyPic = "html:is(.sa-lk-pastel:not(.sa-d-ar),.sa-lk-blot:not(.sa-d-ar),.sa-lk-moss:not(.sa-d-ar)," + PICS.join(",") + ")";
  const out = [
    anyPic + " " + H + box,
    anyPic + " " + H + ">*{visibility:hidden!important}",
  ];
  for (const i of [0, 1]) {
    const t = i ? ".sa-light" : ":not(.sa-light)";
    out.push(
      art([".sa-lk-blot"], "blots", t) + " " + H + "{background-image:" + img(blotHero(!i)) + "!important}",
      art([".sa-lk-moss"], "leaves", t) + " " + H + "{background-image:" + img(mossHero(!i)) + "!important}",
      art([".sa-lk-pastel"], "sky", t) + " " + H + "{background-image:" + img(skyHero(!i)) + "!important}",
      // горы — у «Пастели» с картинкой «Горы» (сильнее неба: в :is() на класс больше) или выбранные
      art([".sa-wall-peaks.sa-lk-pastel"], "peaks", t) + " " + H + "{background-image:" + img(peaksHero(!i)) + "!important}",
      // «Рельеф»: значок — в выпуклом мягком квадрате; пустой span («only») так и остаётся скрытым
      art([".sa-lk-relief"], "key", t) + " " + H + ":not([data-look-hero=\"only\"]){display:grid!important;place-items:center!important;width:78px!important;height:78px!important;" +
        "margin:0 auto 14px!important;border:none!important;border-radius:30%!important;background:" + RELIEF.card[i] + "!important;box-shadow:" + RELIEF.shadow[i] + "!important}",
    );
  }
  return out.join("\n");
}
export const HERO_CSS = "/* ── v263: герой пустого экрана ── */\n" + heroCss();
