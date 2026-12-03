import { pcolor } from "../lib/palette.js";   // v236 (Доп. 562): цвета в палитре сотрудника (lib/palette.js)
// ui/look-v233.js — v233 (Доп. 559): стрелки и крестики ровно по центру кружка на любом телефоне.
// Владелец (02.12): «где-то визуальный баг (по типу стрелочка или же крестик не по центру стоит)». Замер по всем экранам
// демо: стрелка «назад» (73 кнопки, data-lens="back") — буква «‹» в строке шрифта, её подгоняли отступом «0 1px 3px 0»
// под один шрифт, и на другом телефоне она уезжает (в замере — на 1 px влево); стрелки месяцев в «Графике» и листалка
// «Книги отзывов» — на 2 px ниже середины; крестик просмотра фото коллеги — буква «×» (на iPhone в Georgia сидит ниже).
// Как в v122 с крестиками «закрыть»: буква остаётся для чтения с экрана (размер 0), а значок рисует маска ровно по
// центру кружка, цветом надписи. data-lens-chev="l|r" — стрелка в кружке (месяцы, листалки); data-face-x — крестик фото.

const svg = (box, d, w, color = "black") => "data:image/svg+xml," + encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${box} ${box}'><path d='${d}' stroke='${color}' stroke-width='${w}' stroke-linecap='round' stroke-linejoin='round' fill='none'/></svg>`);
// стрелка влево: рамка рисунка (с толщиной линии) ровно по центру квадрата 12 × 12
const CHEV_D = "M7.9 2.2 4.1 6l3.8 3.8";
export const CHEV_L = svg(12, CHEV_D, 1.5);
export const X_14 = svg(14, "M3 3l8 8M11 3l-8 8", 1.5);
// «назад» — своим цветом линзы (--lk-gold): у этих кнопок ::before уже занят — это поле нажатия 44 px (.sa-hit), а
// ::after — кольцо линзы, поэтому стрелка — верхним слоем фона самой кнопки, над стеклом
export const BACK_DARK = svg(12, CHEV_D, 1.5, pcolor("#C8A96E"));
export const BACK_LIGHT = svg(12, CHEV_D, 1.5, pcolor("#7A5D2A"));

const mask = (url, px) => `-webkit-mask:url("${url}") center/${px}px ${px}px no-repeat;mask:url("${url}") center/${px}px ${px}px no-repeat`;

export const LOOK_V233_CSS = `/* ── v233 (Доп. 559): стрелки и крестики рисунком, ровно по центру ── */
html.sa-lens [data-lens="back"],html.sa-lens [data-lens-chev],html.sa-lens [data-face-x]{font-size:0!important}
html.sa-lens [data-lens="back"],html.sa-lens [data-lens-chev]{padding:0!important}
html.sa-lens [data-lens="back"] *,html.sa-lens [data-lens-chev] *{font-size:0!important}
html.sa-lens [data-lens="back"]{background:url("${BACK_DARK}") center/12px 12px no-repeat,var(--lk-glass)!important}
html.sa-lens.sa-light [data-lens="back"]{background:url("${BACK_LIGHT}") center/12px 12px no-repeat,var(--lk-glass)!important}
html.sa-lens [data-lens-chev]{position:relative}
html.sa-lens [data-lens-chev]::before{content:"";position:absolute;left:50%;top:50%;width:12px;height:12px;
  margin:-6px 0 0 -6px;background:currentColor;pointer-events:none;${mask(CHEV_L, 12)}}
html.sa-lens [data-lens-chev="r"]::before{transform:scaleX(-1)}
html.sa-lens [data-face-x]::before{content:"";position:absolute;left:50%;top:50%;width:14px;height:14px;margin:-7px 0 0 -7px;
  background:currentColor;pointer-events:none;${mask(X_14, 14)}}`;

/** Поставить правила один раз (тег sa-look-v233-css), после правил линзы. */
export function ensureLookV233Css() {
  if (typeof document === "undefined" || !document.head || !document.createElement) return;
  if (document.getElementById && document.getElementById("sa-look-v233-css")) return;
  const st = document.createElement("style"); st.id = "sa-look-v233-css"; st.textContent = LOOK_V233_CSS; document.head.appendChild(st);
}
