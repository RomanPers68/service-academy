// ui/look-skins.js — v243 (Доп. 569): ещё пять видов приложения поверх «Линзы» + углы и плотность.
// Владелец: «мне кажется нужно добавить больше вариаций вида» → на предложение (Матовое стекло, Бумага, Латунь, Неон,
// Контур; «Углы» и «Плотность») — «Все 5😉 И 2 строки к виду😉».
// Как. Раскладка и метки — те же, что у «Линзы» (data-lens…, data-lens-card, data-lens-btn, .sa-look на главной):
// класс sa-lens на <html> остаётся, и сверху ставится sa-lk-<вид>. Вид меняет переменные стекла (--lk-glass, --lk-rim,
// --lk-glow, --lk-hl, --lk-ring, --lk-edge, --lk-light, --lk-cglow, --lk-shadow) на <html> и на .sa-look (главная
// объявляет их у себя заново) и добавляет немного своего: двойную рамку бумаги, металл латуни, свечение неона.
// Плотные фоны карточек и слоёв не трогаем: шторки, тосты и диалоги должны оставаться читаемыми в любом виде.
// Без размытия под карточками (backdrop-filter): на десятке карточек сразу прокрутка на слабых телефонах дёргалась бы,
// а фон под карточками ровный — молочное стекло видно и без него.
// Углы строгие — карточки, плитки и кнопки скруглены меньше (кружки и линзы — круги). Плотность «компактно» — меньше
// воздуха у карточек (App: T) и в карточках «Внешнего вида».
import { pcss, pcolor, prgb } from "../lib/palette.js";
import { MATERIALS, SOLIDS, matCard, matDisc, matButton, velvetTones, PASTEL, pastel, RELIEF, relief, BLOT, blot, MOSS } from "../lib/materials.js";   // v258: и пастель; v259: и рельеф, клякса
import { FEEL_CSS } from "./look-feel.js";   // v262 (Доп. 588): нажатие, переключатели, «Разминка» и «Живой диалог» в характере вида
import { SHAPE_CSS } from "./look-shape.js";   // v263 (Доп. 589): форма, подписи, полоски и календарь — свои у вида
import { DETAIL_CSS } from "./look-details.js";   // v265 (Доп. 591): детали вида — объём и полоски для любого вида

// карточки в потоке экрана; плавающие слои (data-lens-float: шторки, тосты, баннеры) и диалоги — со своим плотным
// фоном, их вид не трогает: поверх экрана они должны читаться
const CARD = '[data-lens-card]:not([data-lens-float]):not([role="dialog"]):not([role="alertdialog"]):not([role="status"])';
// бумажная фактура (как у карты «Приглашения», ui/now-hero.jsx): шум поверх цвета, едва заметный
const GRAIN_DARK = "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 0.94  0 0 0 0 0.82  0 0 0 .09 0'/></filter><rect width='160' height='160' filter='url(%23n)'/></svg>\")";
const GRAIN = "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.35  0 0 0 0 0.25  0 0 0 0 0.1  0 0 0 .5 0'/></filter><rect width='160' height='160' filter='url(%23n)' opacity='.35'/></svg>\")";

export const SKINS_CSS = pcss`
/* ── Матовое стекло: стекло молочное, без бликов и полосок света, кромки мягче ── */
html.sa-lens.sa-lk-frost,html.sa-lk-frost .sa-look{--lk-glass:rgba(255,250,240,0.085);--lk-rim:rgba(255,250,240,0.22);--lk-glow:rgba(255,250,240,0.06);
  --lk-hl:rgba(255,255,255,0.06);--lk-ring:rgba(255,250,240,0.16);--lk-card:rgba(255,250,240,0.06);--lk-edge:rgba(255,250,240,0.15);
  --lk-light:rgba(255,250,240,0.05);--lk-cglow:rgba(255,250,240,0.05);--lk-shadow:0 6px 18px rgba(0,0,0,0.32)}
html.sa-lens.sa-light.sa-lk-frost,html.sa-light.sa-lk-frost .sa-look{--lk-glass:rgba(255,255,255,0.55);--lk-rim:rgba(139,106,48,0.2);--lk-glow:rgba(255,255,255,0.35);
  --lk-hl:rgba(255,255,255,0.55);--lk-ring:rgba(139,106,48,0.16);--lk-card:rgba(255,255,255,0.5);--lk-edge:rgba(139,106,48,0.18);
  --lk-light:rgba(255,255,255,0.3);--lk-cglow:rgba(255,255,255,0.3);--lk-shadow:0 4px 14px rgba(120,85,25,0.12)}
html.sa-lk-frost ${CARD}{background-color:rgba(255,255,255,0.06)!important;background-image:linear-gradient(180deg,rgba(255,255,255,0.05),rgba(255,255,255,0.012))!important;
  border-color:rgba(255,255,255,0.13)!important;
  box-shadow:inset 0 0 0 0.5px rgba(255,255,255,0.05),inset 0 0 26px rgba(255,255,255,0.035),0 8px 24px rgba(0,0,0,0.28)!important}
html.sa-light.sa-lk-frost ${CARD}{background-color:rgba(255,255,255,0.5)!important;background-image:linear-gradient(180deg,rgba(255,255,255,0.45),rgba(255,255,255,0.08))!important;
  border-color:rgba(255,255,255,0.75)!important;box-shadow:0 6px 18px rgba(120,85,25,0.1)!important}
html.sa-lk-frost [data-lens-btn="main"]{background:rgba(255,250,240,0.1)!important;color:#F3E9D2!important;
  box-shadow:inset 0 0 0 1px rgba(255,250,240,0.26),inset 0 0 18px rgba(255,250,240,0.06),0 4px 14px rgba(0,0,0,0.25)!important}
html.sa-light.sa-lk-frost [data-lens-btn="main"]{background:rgba(255,255,255,0.7)!important;color:#5C4419!important;
  box-shadow:inset 0 0 0 1px rgba(139,106,48,0.3),0 3px 10px rgba(120,85,25,0.12)!important}
html.sa-lk-frost [data-lens-btn="main"]::after{border-color:rgba(255,250,240,0.16)!important}
/* v250 (Доп. 576): меню темы с уроками на главной (.tbm-menu) и карточки столов — то же молочное стекло. Владелец: «Ну и
   уроки тоже остаются в золоте😉» (золото оставалось в --glass у .tb, .tbm, .tbv, ui/table-css.js) */
html.sa-lk-frost:not(.sa-light) .tb,html.sa-lk-frost:not(.sa-light) .tbm,html.sa-lk-frost:not(.sa-light) .tbv{--glass:rgba(255,255,255,0.045);--glass-2:rgba(255,255,255,0.085)}
html.sa-lk-frost:not(.sa-light) .sa-step{background:linear-gradient(180deg,rgba(255,255,255,0.05),rgba(255,255,255,0.012)),rgba(255,255,255,0.06)}

/* ── Бумага: как карта меню — матовая, без свечения; у карточек тонкая вторая рамка внутри, у кружков — двойное кольцо ── */
html.sa-lens.sa-lk-paper,html.sa-lk-paper .sa-look{--lk-glass:rgba(226,186,116,0.05);--lk-rim:rgba(214,178,102,0.42);--lk-glow:transparent;
  --lk-hl:transparent;--lk-ring:rgba(214,178,102,0.32);--lk-card:rgba(226,186,116,0.06);--lk-edge:rgba(214,178,102,0.36);
  --lk-light:transparent;--lk-cglow:transparent;--lk-shadow:0 1px 2px rgba(0,0,0,0.4)}
html.sa-lens.sa-light.sa-lk-paper,html.sa-light.sa-lk-paper .sa-look{--lk-glass:rgba(139,106,48,0.05);--lk-rim:rgba(139,106,48,0.46);--lk-glow:transparent;
  --lk-hl:transparent;--lk-ring:rgba(139,106,48,0.32);--lk-card:rgba(251,246,234,0.86);--lk-edge:rgba(139,106,48,0.36);
  --lk-light:transparent;--lk-cglow:transparent;--lk-shadow:0 1px 3px rgba(120,85,25,0.16)}
html.sa-lk-paper ${CARD}{background-image:${GRAIN_DARK}!important;border-color:rgba(214,178,102,0.42)!important;
  box-shadow:0 1px 2px rgba(0,0,0,0.45)!important;outline:1px solid rgba(214,178,102,0.34);outline-offset:-5px}
html.sa-light.sa-lk-paper ${CARD}{background-color:#FBF6EA!important;background-image:${GRAIN}!important;border-color:rgba(139,106,48,0.34)!important;
  box-shadow:0 1px 3px rgba(120,85,25,0.18)!important;outline-color:rgba(139,106,48,0.32)}
html.sa-lk-paper [data-lens]::after,html.sa-lk-paper [data-lens-btn="main"]::after{border-style:double!important;border-width:3px!important;inset:-5px!important}
html.sa-lk-paper [data-lens-btn="main"]{background:rgba(226,186,116,0.1)!important;box-shadow:inset 0 0 0 1px var(--lk-rim)!important}
html.sa-light.sa-lk-paper [data-lens-btn="main"]{background:rgba(251,246,234,0.95)!important;color:#5C4419!important}

/* ── Латунь: металл с отливом — у линз и кнопок градиент латуни, чёткое кольцо, буквы на кнопке как гравировка ── */
html.sa-lens.sa-lk-brass,html.sa-lk-brass .sa-look{--lk-glass:linear-gradient(155deg,rgba(240,212,150,0.28),rgba(150,110,45,0.12) 50%,rgba(232,200,130,0.24));
  --lk-rim:rgba(236,206,140,0.72);--lk-glow:rgba(255,226,160,0.1);--lk-hl:rgba(255,244,214,0.5);--lk-ring:rgba(226,190,120,0.66);
  --lk-card:rgba(226,186,116,0.1);--lk-edge:rgba(226,190,120,0.46);--lk-light:rgba(240,212,150,0.14);--lk-cglow:rgba(255,240,200,0.06)}
html.sa-lens.sa-light.sa-lk-brass,html.sa-light.sa-lk-brass .sa-look{--lk-glass:linear-gradient(155deg,rgba(255,246,222,0.95),rgba(214,180,110,0.45) 52%,rgba(250,234,196,0.9));
  --lk-rim:rgba(139,106,48,0.62);--lk-glow:rgba(255,255,255,0.4);--lk-hl:rgba(255,255,255,0.95);--lk-ring:rgba(139,106,48,0.5);
  --lk-card:rgba(250,242,222,0.66);--lk-edge:rgba(139,106,48,0.42);--lk-light:rgba(255,255,255,0.6);--lk-cglow:rgba(255,255,255,0.45)}
html.sa-lk-brass [data-lens-btn="main"],html.sa-light.sa-lk-brass [data-lens-btn="main"]{background:linear-gradient(180deg,#F2DA9E 0%,#D3AE63 46%,#A27A36 100%)!important;color:#2A1C08!important;
  text-shadow:0 1px 0 rgba(255,240,200,0.55);box-shadow:inset 0 1px 0 rgba(255,250,230,0.75),inset 0 -1px 0 rgba(90,60,20,0.45),0 4px 12px rgba(0,0,0,0.3)!important}
html.sa-lk-brass [data-lens-btn="main"]::after{border-color:rgba(226,190,120,0.7)!important}
html.sa-lk-brass ${CARD}{border-color:transparent!important;
  background-image:linear-gradient(160deg,rgba(240,212,150,0.11),rgba(150,110,45,0.03) 42%,rgba(240,212,150,0.08))!important;
  box-shadow:inset 0 0 0 1.5px rgba(214,178,102,0.55),inset 0 2px 0 rgba(255,236,190,0.22),inset 0 -2px 0 rgba(0,0,0,0.25),0 6px 18px rgba(0,0,0,0.4)!important}
html.sa-light.sa-lk-brass ${CARD}{background-image:linear-gradient(160deg,rgba(255,246,222,0.7),rgba(214,180,110,0.16) 45%,rgba(250,234,196,0.6))!important;
  box-shadow:inset 0 0 0 1.5px rgba(139,106,48,0.5),inset 0 2px 0 rgba(255,255,255,0.9),inset 0 -2px 0 rgba(120,85,25,0.15),0 4px 12px rgba(120,85,25,0.16)!important}

/* ── Неон: тёмное стекло и светящиеся контуры, как вывеска бара; лучше всего на чёрном фоне ── */
html.sa-lens.sa-lk-neon,html.sa-lk-neon .sa-look{--lk-glass:rgba(0,0,0,0.24);--lk-rim:rgba(244,206,120,0.86);--lk-glow:rgba(244,206,120,0.1);
  --lk-hl:transparent;--lk-ring:rgba(244,206,120,0.56);--lk-card:rgba(0,0,0,0.2);--lk-edge:rgba(244,206,120,0.44);
  --lk-light:transparent;--lk-cglow:rgba(244,206,120,0.04);--lk-shadow:0 0 14px rgba(244,206,120,0.1)}
html.sa-lens.sa-light.sa-lk-neon,html.sa-light.sa-lk-neon .sa-look{--lk-glass:rgba(255,255,255,0.4);--lk-rim:rgba(160,110,30,0.78);--lk-glow:rgba(214,170,80,0.1);
  --lk-hl:transparent;--lk-ring:rgba(160,110,30,0.5);--lk-card:rgba(255,252,244,0.55);--lk-edge:rgba(160,110,30,0.42);
  --lk-light:transparent;--lk-cglow:rgba(214,170,80,0.06);--lk-shadow:0 0 12px rgba(214,170,80,0.16)}
html.sa-lk-neon [data-lens]::after,html.sa-lk-neon [data-lens-btn="main"]::after{box-shadow:0 0 7px rgba(244,206,120,0.55)}
html.sa-light.sa-lk-neon [data-lens]::after,html.sa-light.sa-lk-neon [data-lens-btn="main"]::after{box-shadow:0 0 6px rgba(214,170,80,0.45)}
html.sa-lk-neon:not(.sa-light) .tb,html.sa-lk-neon:not(.sa-light) .tbm,html.sa-lk-neon:not(.sa-light) .tbv{--glass:rgba(0,0,0,0.3);--glass-2:rgba(0,0,0,0.38)}
html.sa-lk-neon:not(.sa-light) .sa-step{background:rgba(0,0,0,0.34)}
html.sa-lk-neon ${CARD}{background-color:rgba(0,0,0,0.34)!important;background-image:none!important;border-color:rgba(244,206,120,0.62)!important;
  box-shadow:0 0 10px rgba(244,206,120,0.24),inset 0 0 12px rgba(244,206,120,0.07)!important}
html.sa-light.sa-lk-neon ${CARD}{background-color:rgba(255,255,255,0.55)!important;border-color:rgba(160,110,30,0.62)!important;
  box-shadow:0 0 10px rgba(214,170,80,0.28),inset 0 0 10px rgba(214,170,80,0.06)!important}
html.sa-lk-neon [data-lens-btn="main"]{background:rgba(0,0,0,0.25)!important;text-shadow:0 0 8px rgba(244,206,120,0.65);
  box-shadow:inset 0 0 0 1px rgba(244,206,120,0.85),0 0 12px rgba(244,206,120,0.3),inset 0 0 12px rgba(244,206,120,0.12)!important}
html.sa-light.sa-lk-neon [data-lens-btn="main"]{background:rgba(255,255,255,0.6)!important;text-shadow:0 0 6px rgba(214,170,80,0.5);
  box-shadow:inset 0 0 0 1px rgba(160,110,30,0.8),0 0 10px rgba(214,170,80,0.3)!important}

/* ── Контур: только тонкие линии и воздух — без стекла, свечения и теней ── */
html.sa-lens.sa-lk-line,html.sa-lk-line .sa-look{--lk-glass:transparent;--lk-rim:rgba(214,178,102,0.58);--lk-glow:transparent;--lk-hl:transparent;
  --lk-ring:transparent;--lk-card:transparent;--lk-edge:rgba(214,178,102,0.32);--lk-light:transparent;--lk-cglow:transparent;--lk-shadow:0 0 0 transparent}
html.sa-lens.sa-light.sa-lk-line,html.sa-light.sa-lk-line .sa-look{--lk-rim:rgba(139,106,48,0.6);--lk-edge:rgba(139,106,48,0.32)}
html.sa-lk-line:not(.sa-light) .tb,html.sa-lk-line:not(.sa-light) .tbm,html.sa-lk-line:not(.sa-light) .tbv{--glass:transparent;--glass-2:transparent}
html.sa-lk-line:not(.sa-light) .sa-step{background:transparent}
html.sa-lk-line ${CARD}{background-color:transparent!important;background-image:none!important;box-shadow:none!important;border-color:rgba(214,178,102,0.36)!important}
html.sa-light.sa-lk-line ${CARD}{border-color:rgba(139,106,48,0.36)!important}
html.sa-lk-line [data-lens-btn="main"],html.sa-light.sa-lk-line [data-lens-btn="main"]{background:transparent!important;box-shadow:inset 0 0 0 1px var(--lk-rim)!important}

/* ── Углы строгие: карточки, плитки, плашки и кнопки скруглены меньше; кружки и линзы — круги ── */
html.sa-corner-strict [data-lens-card],html.sa-corner-strict .sa-card,html.sa-corner-strict [data-appear-tile]{border-radius:6px!important}
html.sa-corner-strict [data-lens-btn],html.sa-lens.sa-corner-strict [data-lens-btn]{border-radius:8px!important}
html.sa-corner-strict [data-lens-btn="main"]::after{border-radius:11px!important}
html.sa-corner-strict [data-lens-seg]{border-radius:10px!important}
html.sa-corner-strict [data-lens-seg] [data-lens-btn],html.sa-corner-strict [data-lens-seg] button{border-radius:7px!important}

/* ── Плотность «компактно»: меньше воздуха в строках вкладок, настроек и карточках «Внешнего вида» (остальное — T) ── */
html.sa-dense [data-hub-toggle]{padding-top:10px!important;padding-bottom:10px!important;min-height:50px!important}
html.sa-dense [data-set][role="switch"]{padding-top:9px!important;padding-bottom:9px!important}
html.sa-dense [data-appear][data-lens-card]{padding-top:10px!important;padding-bottom:11px!important;margin-bottom:9px!important}
`;

// ── v252 (Доп. 578): Мрамор, Дерево, Бархат — материал целиком (lib/materials.js): карточки, кружки-линзы, главная
// кнопка, плитки и капсула главной, меню темы с уроками, ступени треков. Бархат — в цвет акцента палитры.
// Правила с классом sa-lk-… двойники фона (lib/backdrop.js) не трогают: на графите и чёрном материал тот же.
const MAT_EXTRA = {
  marble: { solid: ["#1B1B1E", "#F3F1EC"], light: ["rgba(255,255,255,0.06)", "rgba(255,255,255,0.6)"], shadow: ["0 6px 18px rgba(0,0,0,0.4)", "0 4px 12px rgba(60,50,40,0.12)"],
    float: ["#1A1A1E", "#F7F5F1"] },
  wood: { solid: ["#4A3020", "#E6D2B2"], light: ["rgba(255,226,180,0.08)", "rgba(255,255,255,0.4)"], shadow: ["0 6px 18px rgba(0,0,0,0.42)", "0 4px 12px rgba(90,60,25,0.14)"],
    float: ["#2B1D13", "#F3E8D4"] },
  velvet: { solid: null, light: null, shadow: ["0 8px 20px rgba(0,0,0,0.45)", "0 4px 12px rgba(90,60,25,0.14)"], float: null },
  pastel: { solid: ["#28406A", "#FFFFFF"], light: ["transparent", "transparent"], shadow: PASTEL.shadow, float: ["#24395F", "#FFFFFF"] },   // v258
  relief: { solid: RELIEF.card, light: ["transparent", "transparent"], shadow: RELIEF.drop, float: ["#2A2C32", "#F1ECE4"] },   // v259
  blot: { solid: BLOT.card, light: ["transparent", "transparent"], shadow: ["none", "none"], float: ["#1F1C33", "#FFFFFF"] },   // v259
  moss: { solid: MOSS.card, light: ["transparent", "transparent"], shadow: MOSS.drop, float: ["#2A3830", "#FAF8F3"] },   // v259
};
// v253 (Доп. 579): соседние карточки начинают плитку фактуры с разных мест (lib/materials.js, var(--mo)): в ряду плиток
// «Моей статистики» v252 показывал шесть одинаковых кусков мрамора. Правило на всех элементах (карточки бывают разметкой
// data-lens-card, data-lens-edge или просто стилем с материалом): у семи соседей подряд семь разных мест. Сдвиги — не
// кратные плитке и друг другу.
export const MAT_SHIFT = [["7n+1", "-29px -211px"], ["7n+2", "-187px -131px"], ["7n+3", "-353px -277px"], ["7n+4", "-71px -389px"], ["7n+5", "-269px -43px"],
  ["7n+6", "-421px -173px"], ["7n+7", "-131px -313px"]];
const SHIFT_CSS = MAT_SHIFT.map(([n, xy]) => ":nth-child(" + n + "){--mo:" + xy + "}").join("\n");
export function materialCss(kind, accDark = pcolor("#D6B266"), accLight = pcolor("#8B6A30")) {
  const cd = matCard(kind, false, accDark), cl = matCard(kind, true, accLight), dd = matDisc(kind, false, accDark), dl = matDisc(kind, true, accLight);
  const bd = matButton(kind, false, accDark), bl = matButton(kind, true, accLight), x = MAT_EXTRA[kind];
  const vd = kind === "velvet" ? velvetTones(accDark, false) : null, vl = kind === "velvet" ? velvetTones(accLight, true) : null;
  const solidD = x.solid ? x.solid[0] : vd.base, solidL = x.solid ? x.solid[1] : vl.base;
  const liteD = x.light ? x.light[0] : vd.sheen(0.14), liteL = x.light ? x.light[1] : "rgba(255,255,255,0.5)";
  const edgeD = cd.edge === "transparent" ? dd.rim : cd.edge, edgeL = cl.edge === "transparent" ? dl.rim : cl.edge;
  const floatD = x.float ? x.float[0] : vd.deep, floatL = x.float ? x.float[1] : vl.pale;
  const h = "html.sa-lk-" + kind, hl = "html.sa-light.sa-lk-" + kind;
  const tiles = (pre) => [".sa-dp", "[data-tile]", "[data-tools-capsule]"].map((t) => pre + " .sa-look-lens " + t).join(",");
  // главная кнопка — как отполированная плашка: свет по верхней кромке, тень по нижней
  const btnD = "inset 0 1px 0 rgba(255,255,255,0.5),inset 0 -2px 0 rgba(0,0,0,0.18),0 6px 16px rgba(0,0,0,0.45)";
  const btnL = "inset 0 1px 0 rgba(255,255,255,0.28),inset 0 -2px 0 rgba(0,0,0,0.3),0 6px 14px rgba(60,40,20,0.25)";
  return [
    "html.sa-lens.sa-lk-" + kind + "," + h + " .sa-look{--lk-glass:" + dd.bg + ";--lk-rim:" + dd.rim + ";--lk-glow:transparent;--lk-hl:" + dd.hl + ";--lk-ring:" + dd.ring +
      ";--lk-card:" + solidD + ";--lk-edge:" + edgeD + ";--lk-light:" + liteD + ";--lk-cglow:transparent;--lk-shadow:" + x.shadow[0] + "}",
    "html.sa-lens.sa-light.sa-lk-" + kind + "," + hl + " .sa-look{--lk-glass:" + dl.bg + ";--lk-rim:" + dl.rim + ";--lk-glow:transparent;--lk-hl:" + dl.hl + ";--lk-ring:" + dl.ring +
      ";--lk-card:" + solidL + ";--lk-edge:" + edgeL + ";--lk-light:" + liteL + ";--lk-cglow:transparent;--lk-shadow:" + x.shadow[1] + "}",
    h + " " + CARD + "{background:" + cd.bg + "!important;border-color:" + cd.edge + "!important;box-shadow:" + cd.shadow + "!important}",
    hl + " " + CARD + "{background:" + cl.bg + "!important;border-color:" + cl.edge + "!important;box-shadow:" + cl.shadow + "!important}",
    h + ' [data-lens-btn="main"]{background:' + bd.bg + "!important;color:" + bd.ink + "!important;text-shadow:none!important;box-shadow:" + btnD + "!important}",
    hl + ' [data-lens-btn="main"]{background:' + bl.bg + "!important;color:" + bl.ink + "!important;text-shadow:none!important;box-shadow:" + btnL + "!important}",
    h + ' [data-lens-btn="main"]::after{border-color:' + dd.ring + "!important}",
    tiles(h) + "{background:" + cd.bg + "!important}",
    tiles(hl) + "{background:" + cl.bg + "!important}",
    h + " .tbm-menu{background:" + cd.bg + "!important;border-color:" + edgeD + "!important}",
    hl + " .tbm-menu{background:" + cl.bg + "!important;border-color:" + edgeL + "!important}",
    h + " .sa-step{background:" + cd.bg + "}",
    hl + " .sa-step{background:" + cl.bg + "}",
    // v253: билет «сейчас» на главной (ui/now-hero.jsx) — тоже из материала: на мраморе он оставался коричневым стеклом
    h + " [data-now-card]>div:first-of-type{background:" + cd.bg + "!important}",
    hl + " [data-now-card]>div:first-of-type{background:" + cl.bg + "!important}",
    // v253: всплывающее (тосты, шторки, окна) — без фактуры, но в тон материала: на мраморе не коричневое стекло
    "html.sa-lens" + h.slice(4) + " [data-lens-card][data-lens-float]{background-color:" + floatD + "!important}",
    "html.sa-lens" + hl.slice(4) + " [data-lens-card][data-lens-float]{background-color:" + floatL + "!important}",
    h + ":not(.sa-light) .tb," + h + ":not(.sa-light) .tbm," + h + ":not(.sa-light) .tbv{--glass:rgba(255,255,255,0.05);--glass-2:rgba(255,255,255,0.09)}",
  ].join("\n");
}
export const MATERIALS_CSS = SHIFT_CSS + "\n" + MATERIALS.map((k) => "/* ── " + k + " ── */\n" + materialCss(k, pcolor("#D6B266"), pcolor("#8B6A30"))).join("\n");

// ── v258 (Доп. 584): «Пастель» сверх материала — по макетам, которые владелец принял («Оба прекрасны☺️ Делаем😉»).
// Кружки и кнопки — с мягкой тенью под собой и без тонкого кольца линзы; главная кнопка и «Начать» в приглашении —
// залитые (синяя в светлой теме, молочная в тёмной); панель вкладок и кружок чата — сплошные, без размытия под собой.
// Правила с :not(#sa-v258) — сильнее правил «Линзы» и look-v146 (у тех по одному :not(#…)).
export const PASTEL_X = ":not(#sa-v258)";
const PASTEL_EDGE = '[data-lens-edge]:not([data-lens-float]):not([data-quiz-rule]):not([data-voice-rec]):not([data-ms-hero]):not([role="note"]):not([role="dialog"])';
export function pastelCss() {
  const X = PASTEL_X, out = [], PASTEL = pastel();   // v259: в цвет палитры
  for (const i of [0, 1]) {
    const h = i ? "html.sa-light.sa-lk-pastel" : "html.sa-lk-pastel", drop = PASTEL.drop[i], sh = PASTEL.shadow[i];
    const bar = i ? "#FFFFFF" : "linear-gradient(180deg,#2F4A78,#263E66)";
    const ring = "inset 0 0 0 1px var(--lk-rim),inset 0 1.5px 0 var(--lk-hl),";
    out.push(
      // кружки-линзы, мягкие кнопки и кружки инструментов — с тенью; кольцо линзы — прозрачное
      [h + ' [data-lens="disc"]', h + ' [data-lens="back"]', h + ' [data-lens="person"]', h + ' [data-lens="mic"]', h + ' [data-lens="avatar"]', h + " .tbp-view", h + " .tg-more"]
        .map((x) => x + X).join(",") + "{box-shadow:" + ring + drop + "!important}",
      h + ' [data-lens]:not([data-lens="glyph"]):not([data-lens="sos"])' + X + "::after," + h + ' [data-lens-btn="main"]' + X + "::after," + h + " .sa-look-lens [data-tool-disc]" + X + "::after{border-color:transparent!important}",
      h + ' [data-lens-btn="soft"]' + X + "{box-shadow:" + ring + drop + "!important}",
      h + ' [data-lens-btn="soft"][data-lens-hi]' + X + "{box-shadow:inset 0 0 0 1px var(--lk-hi),inset 0 1.5px 0 var(--lk-hl)," + drop + "!important}",
      h + " .sa-look-lens [data-tool-disc]" + X + "::before{box-shadow:" + ring + drop + "!important}",
      h + " .sa-look-lens [data-orb-glass]" + X + "{box-shadow:" + ring + drop + "!important}",
      h + " .sa-look-lens [data-sos-disc]" + X + "{background:" + PASTEL.disc[i] + "!important;box-shadow:inset 0 0 0 1.5px rgba(var(--lk-sos),0.55)," + drop + "!important}",
      // кружки треков — сплошные, цвет трека — в значке, кольце и ободке (в «Линзе» они из цветного стекла: на картинке
      // сквозь них было видно сад и горы); у закрытых — без прозрачности
      h + " .sa-look-lens [data-track-chip]:not(#sa-v146)" + X + " [data-orb-glass]{background:" + PASTEL.disc[i] + "!important;box-shadow:inset 0 0 0 1px var(--tc-r,var(--lk-rim)),inset 0 1.5px 0 var(--lk-hl)," + drop + "!important}",
      h + " .sa-look-lens [data-track-chip][data-track-sel]:not(#sa-v146)" + X + " [data-orb-glass]{box-shadow:inset 0 0 0 1.5px var(--tc,var(--lk-hi)),0 0 0 3px var(--tc-a," + PASTEL.sel[i] + ")," + drop + "!important}",
      h + " .sa-look-lens [data-track-chip][data-track-locked]>span" + X + "{opacity:1!important}",
      // кнопка темы наверху — такой же кружок-капсула
      h + ' [data-sa-topbar] button[aria-label="Тёмная тема"]' + X + "," + h + ' [data-sa-topbar] button[aria-label^="Для чтения"]' + X + "{background:" + PASTEL.disc[i] + "!important;box-shadow:inset 0 0 0 1px var(--lk-rim)," + drop + "!important}",
      // карточки-«кромки» (data-lens-edge: график, итоги статистики, редакторы) — тоже сплошные; свои особые (окна, заметки,
      // запись голоса, «Мастер роли») — как были
      h + " " + PASTEL_EDGE + X + "{background:" + PASTEL.card[i] + "!important;border-color:" + PASTEL.edge[i] + "!important}",
      // бледная карточка («Не начато» в «Моей статистике», data-dim): сама сплошная, бледнее — её содержимое
      h + " [data-lens-card][data-dim]" + X + "{opacity:1!important}",
      h + " [data-lens-card][data-dim]" + X + ">*{opacity:.62}",   // v260: было .45 — «Не начато» читалось с трудом
      // главная кнопка — залитая, с тенью; «Начать» в приглашении — так же
      h + ' [data-lens-btn="main"]' + X + "{box-shadow:" + PASTEL.btnShadow[i] + "!important}",
      h + " [data-now-stub] [data-now-lens]:not(#sa-v146)" + X + "{background:" + PASTEL.btn[i] + "!important;box-shadow:" + PASTEL.btnShadow[i] + "!important}",
      h + " [data-now-stub] [data-now-lens]:not(#sa-v146)" + X + " svg{stroke:" + PASTEL.btnInk[i] + "!important}",
      // чат: карточки смен и вызовы — сплошные, как карточки (на картинке «Пастель» вырезы билета — в цвет её середины)
      h + " .sa-dlg.ch" + (i ? ".lt" : ":not(.lt)") + " .ch-card" + X + "," + h + " .sa-dlg.ch" + (i ? ".lt" : ":not(.lt)") + " .ch-call" + X + "{background:" + PASTEL.card[i] + "!important;box-shadow:" + sh + "!important}",
      "html.sa-wall-pastel" + h.slice(4) + " .sa-dlg.ch" + (i ? ".lt" : ":not(.lt)") + " .ch-card" + X + "::before,html.sa-wall-pastel" + h.slice(4) + " .sa-dlg.ch" + (i ? ".lt" : ":not(.lt)") + " .ch-card" + X + "::after{background:" + (i ? "#F8E0D7" : "#18284A") + "!important}",
      "html.sa-wall-peaks" + h.slice(4) + " .sa-dlg.ch" + (i ? ".lt" : ":not(.lt)") + " .ch-card" + X + "::before,html.sa-wall-peaks" + h.slice(4) + " .sa-dlg.ch" + (i ? ".lt" : ":not(.lt)") + " .ch-card" + X + "::after{background:" + (i ? "#F8E2DC" : "#1D2144") + "!important}",
      // панель вкладок и кружок чата — сплошные
      h + " .sa-lensbar" + X + "{background:" + bar + "!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;border-color:" + PASTEL.edge[i] + "!important;box-shadow:" + sh + "!important}",
      h + " [data-chat-disc]" + X + "{background:" + bar + "!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;box-shadow:inset 0 0 0 1px " + PASTEL.edge[i] + "," + sh + "!important}",
    );
  }
  return out.join("\n");
}
export const PASTEL_CSS = "/* ── pastel ── */\n" + materialCss("pastel") + "\n" + pastelCss();

// ── v259: «Рельеф» сверх материала (неоморфизм). Всё выпуклое — с двумя тенями (свет слева сверху, тень справа снизу),
// кольца линз прозрачные; нажатое (выбранная мягкая кнопка, выбранный трек) — вдавлено; главная кнопка и «Начать» —
// залитые бирюзой; панель вкладок и кружок чата — сплошные, выпуклые.
export function reliefCss() {
  const X = PASTEL_X, out = [], R = relief();
  for (const i of [0, 1]) {
    const h = i ? "html.sa-light.sa-lk-relief" : "html.sa-lk-relief", drop = R.drop[i], ins = R.inset[i], sh = R.shadow[i], card = R.card[i], disc = R.disc[i];
    out.push(
      [h + ' [data-lens="disc"]', h + ' [data-lens="back"]', h + ' [data-lens="person"]', h + ' [data-lens="mic"]', h + ' [data-lens="avatar"]', h + " .tbp-view", h + " .tg-more"]
        .map((x) => x + X).join(",") + "{box-shadow:" + drop + "!important}",
      h + ' [data-lens]:not([data-lens="glyph"]):not([data-lens="sos"])' + X + "::after," + h + ' [data-lens-btn="main"]' + X + "::after," + h + " .sa-look-lens [data-tool-disc]" + X + "::after{border-color:transparent!important}",
      h + ' [data-lens-btn="soft"]' + X + "{box-shadow:" + drop + "!important}",
      h + ' [data-lens-btn="soft"][data-lens-hi]' + X + "{box-shadow:" + ins + "!important}",
      h + " .sa-look-lens [data-tool-disc]" + X + "::before{background:" + disc + "!important;box-shadow:" + drop + "!important}",
      h + " .sa-look-lens [data-orb-glass]" + X + "{background:" + disc + "!important;box-shadow:" + drop + "!important}",
      h + " .sa-look-lens [data-sos-disc]" + X + "{background:" + disc + "!important;box-shadow:inset 0 0 0 1.5px rgba(var(--lk-sos),0.55)," + drop + "!important}",
      h + " .sa-look-lens [data-track-chip]:not(#sa-v146)" + X + " [data-orb-glass]{background:" + disc + "!important;box-shadow:" + drop + "!important}",
      h + " .sa-look-lens [data-track-chip][data-track-sel]:not(#sa-v146)" + X + " [data-orb-glass]{box-shadow:inset 0 0 0 1.5px var(--tc,var(--lk-hi))," + ins + "!important}",
      h + " .sa-look-lens [data-track-chip][data-track-locked]>span" + X + "{opacity:1!important}",
      h + ' [data-sa-topbar] button[aria-label="Тёмная тема"]' + X + "," + h + ' [data-sa-topbar] button[aria-label^="Для чтения"]' + X + "{background:" + disc + "!important;box-shadow:" + drop + "!important}",
      h + " " + PASTEL_EDGE + X + "{background:" + card + "!important;border-color:" + R.edge[i] + "!important;box-shadow:" + sh + "!important}",
      h + " [data-lens-card][data-dim]" + X + "{opacity:1!important}",
      h + " [data-lens-card][data-dim]" + X + ">*{opacity:.62}",   // v260: было .5
      h + ' [data-lens-btn="main"]' + X + "{box-shadow:" + R.btnShadow[i] + "!important}",
      h + " [data-now-stub] [data-now-lens]:not(#sa-v146)" + X + "{background:" + R.btn[i] + "!important;box-shadow:" + R.btnShadow[i] + "!important}",
      h + " [data-now-stub] [data-now-lens]:not(#sa-v146)" + X + " svg{stroke:" + R.btnInk[i] + "!important}",
      h + " .sa-dlg.ch" + (i ? ".lt" : ":not(.lt)") + " .ch-card" + X + "," + h + " .sa-dlg.ch" + (i ? ".lt" : ":not(.lt)") + " .ch-call" + X + "{background:" + card + "!important;box-shadow:" + sh + "!important}",
      h + " .sa-lensbar" + X + "{background:" + card + "!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;border-color:" + R.edge[i] + "!important;box-shadow:" + sh + "!important}",
      h + " [data-chat-disc]" + X + "{background:" + card + "!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;box-shadow:" + drop + "!important}",
    );
  }
  return out.join("\n");
}
export const RELIEF_CSS = "/* ── relief ── */\n" + materialCss("relief") + "\n" + reliefCss();

// ── v259: «Клякса» сверх материала: обводки вместо теней, выбранное залито, главная и «Начать» — персиковые (картинка
// «Кляксы» — своими правилами, lib/wallpaper.js BLOTS_CSS).
export function blotCss() {
  const X = PASTEL_X, out = [], B = blot();
  for (const i of [0, 1]) {
    const h = i ? "html.sa-light.sa-lk-blot" : "html.sa-lk-blot", ring = B.ring[i], line = B.line[i], card = B.card[i], disc = B.disc[i], fill = B.fill[i], fink = B.fillInk[i];
    out.push(
      [h + ' [data-lens="disc"]', h + ' [data-lens="back"]', h + ' [data-lens="person"]', h + ' [data-lens="mic"]', h + ' [data-lens="avatar"]', h + " .tbp-view", h + " .tg-more"]
        .map((x) => x + X).join(",") + "{box-shadow:" + ring + "!important}",
      h + ' [data-lens]:not([data-lens="glyph"]):not([data-lens="sos"])' + X + "::after," + h + ' [data-lens-btn="main"]' + X + "::after," + h + " .sa-look-lens [data-tool-disc]" + X + "::after{border-color:transparent!important}",
      h + ' [data-lens-btn="soft"]' + X + "{box-shadow:" + ring + "!important}",
      h + ' [data-lens-btn="soft"][data-lens-hi]' + X + "{background:" + fill + "!important;color:" + fink + "!important;box-shadow:none!important}",
      h + " .sa-look-lens [data-tool-disc]" + X + "::before{background:" + disc + "!important;box-shadow:" + ring + "!important}",
      h + " .sa-look-lens [data-orb-glass]" + X + "{background:" + disc + "!important;box-shadow:" + ring + "!important}",
      h + " .sa-look-lens [data-sos-disc]" + X + "{background:" + disc + "!important;box-shadow:inset 0 0 0 2px rgba(var(--lk-sos),0.9)!important}",
      h + " .sa-look-lens [data-track-chip]:not(#sa-v146)" + X + " [data-orb-glass]{background:" + disc + "!important;box-shadow:" + ring + "!important}",
      h + " .sa-look-lens [data-track-chip][data-track-sel]:not(#sa-v146)" + X + " [data-orb-glass]{box-shadow:" + ring + ",0 0 0 3px " + B.peach + "!important}",
      h + " .sa-look-lens [data-track-chip][data-track-locked]>span" + X + "{opacity:1!important}",
      h + ' [data-sa-topbar] button[aria-label="Тёмная тема"]' + X + "," + h + ' [data-sa-topbar] button[aria-label^="Для чтения"]' + X + "{background:" + disc + "!important;box-shadow:" + ring + "!important}",
      h + " " + PASTEL_EDGE + X + "{background:" + card + "!important;border-color:transparent!important;box-shadow:" + B.shadow[i] + "!important}",
      h + " [data-lens-card][data-dim]" + X + "{opacity:1!important}",
      h + " [data-lens-card][data-dim]" + X + ">*{opacity:.62}",   // v260: было .5
      h + ' [data-lens-btn="main"]' + X + "{box-shadow:inset 0 0 0 2px " + BLOT.line[1] + "!important}",
      h + " [data-now-card]>div:first-of-type" + X + "{box-shadow:inset 0 0 0 2px " + line + "!important}",
      h + " [data-now-card]>[data-now-shadow]" + X + "{box-shadow:none!important}",
      h + " [data-now-stub] [data-now-lens]:not(#sa-v146)" + X + "{background:" + B.btn[i] + "!important;box-shadow:inset 0 0 0 2px " + BLOT.line[1] + "!important}",
      h + " [data-now-stub] [data-now-lens]:not(#sa-v146)" + X + " svg{stroke:" + B.btnInk[i] + "!important}",
      h + " .sa-dlg.ch" + (i ? ".lt" : ":not(.lt)") + " .ch-card" + X + "," + h + " .sa-dlg.ch" + (i ? ".lt" : ":not(.lt)") + " .ch-call" + X + "{background:" + card + "!important;box-shadow:" + B.shadow[i] + "!important}",
      h + " .sa-lensbar" + X + "{background:" + card + "!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;border-color:transparent!important;box-shadow:0 0 0 2px " + line + "!important}",
      h + " [data-chat-disc]" + X + ":not(#sa-v259){background:" + B.peach + "!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;box-shadow:inset 0 0 0 2px " + BLOT.line[1] + "!important}",
      h + " [data-chat-disc]" + X + " svg{stroke:" + BLOT.line[1] + "!important}",
    );
  }
  return out.join("\n");
}
export const BLOT_CSS = "/* ── blot ── */\n" + materialCss("blot") + "\n" + blotCss();

// ── v259: «Мох» сверх материала: как «Рельеф» (выпуклое — двумя тенями, выбранное — вдавлено), главная кнопка хвойная
// (ночью шалфей). v261 (Доп. 587), владелец про медные «Начать» и кружок чата: «Ну и мне не нравятся эти кнопки🥺».
// «Начать» теперь залит, как главная кнопка (хвоя, ночью шалфей), кружок чата — выпуклый в цвет панели вкладок, как в «Рельефе».
export function mossCss() {
  const X = PASTEL_X, out = [], M = MOSS;
  for (const i of [0, 1]) {
    const h = i ? "html.sa-light.sa-lk-moss" : "html.sa-lk-moss", drop = M.drop[i], ins = M.inset[i], sh = M.shadow[i], card = M.card[i], disc = M.disc[i];
    out.push(
      [h + ' [data-lens="disc"]', h + ' [data-lens="back"]', h + ' [data-lens="person"]', h + ' [data-lens="mic"]', h + ' [data-lens="avatar"]', h + " .tbp-view", h + " .tg-more"]
        .map((x) => x + X).join(",") + "{box-shadow:" + drop + "!important}",
      h + ' [data-lens]:not([data-lens="glyph"]):not([data-lens="sos"])' + X + "::after," + h + ' [data-lens-btn="main"]' + X + "::after," + h + " .sa-look-lens [data-tool-disc]" + X + "::after{border-color:transparent!important}",
      h + ' [data-lens-btn="soft"]' + X + "{box-shadow:" + drop + "!important}",
      h + ' [data-lens-btn="soft"][data-lens-hi]' + X + "{box-shadow:inset 0 0 0 1px " + M.ring[i] + "," + ins + "!important}",
      h + " .sa-look-lens [data-tool-disc]" + X + "::before{background:" + disc + "!important;box-shadow:" + drop + "!important}",
      h + " .sa-look-lens [data-sos-disc]" + X + "{background:" + disc + "!important;box-shadow:inset 0 0 0 1.5px rgba(var(--lk-sos),0.55)," + drop + "!important}",
      h + " .sa-look-lens [data-track-chip]:not(#sa-v146)" + X + " [data-orb-glass]{background:" + disc + "!important;box-shadow:" + drop + "!important}",
      h + " .sa-look-lens [data-track-chip][data-track-sel]:not(#sa-v146)" + X + " [data-orb-glass]{box-shadow:inset 0 0 0 1.5px var(--tc,var(--lk-hi))," + ins + "!important}",
      h + " .sa-look-lens [data-track-chip][data-track-locked]>span" + X + "{opacity:1!important}",
      h + ' [data-sa-topbar] button[aria-label="Тёмная тема"]' + X + "," + h + ' [data-sa-topbar] button[aria-label^="Для чтения"]' + X + "{background:" + disc + "!important;box-shadow:" + drop + "!important}",
      h + " " + PASTEL_EDGE + X + "{background:" + card + "!important;border-color:" + M.edge[i] + "!important;box-shadow:" + sh + "!important}",
      h + " [data-lens-card][data-dim]" + X + "{opacity:1!important}",
      h + " [data-lens-card][data-dim]" + X + ">*{opacity:.62}",   // v260: было .5
      h + ' [data-lens-btn="main"]' + X + "{box-shadow:" + M.btnShadow[i] + "!important}",
      h + " [data-now-stub] [data-now-lens]:not(#sa-v146)" + X + "{background:" + M.btn[i] + "!important;box-shadow:inset 0 1px 0 rgba(255,255,255,0.22)," + M.btnShadow[i] + "!important}",
      h + " [data-now-stub] [data-now-lens]:not(#sa-v146)" + X + " svg{stroke:" + M.btnInk[i] + "!important}",
      h + " .sa-dlg.ch" + (i ? ".lt" : ":not(.lt)") + " .ch-card" + X + "," + h + " .sa-dlg.ch" + (i ? ".lt" : ":not(.lt)") + " .ch-call" + X + "{background:" + card + "!important;box-shadow:" + sh + "!important}",
      h + " .sa-lensbar" + X + "{background:" + card + "!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;border-color:" + M.edge[i] + "!important;box-shadow:" + sh + "!important}",
      h + " [data-chat-disc]" + X + ":not(#sa-v259){background:" + card + "!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;box-shadow:" + drop + "!important}",
    );
  }
  return out.join("\n");
}
export const MOSS_CSS = "/* ── moss ── */\n" + materialCss("moss") + "\n" + mossCss();

// ── v260 (Доп. 586): правки по снимкам владельца («Давай пройдемся по всем добавленным экранам. Улучшим их и исправим
// визуальные баги😉»).
// 1) Главная кнопка у видов из материала и у сплошных — своего цвета везде. Правила «Линзы» светлой темы красят надпись
//    главной кнопки в тёмное золото там, где кнопка стеклянная (карточка трека, подсказка, «Дальше» урока), и они сильнее
//    правил материала: на залитой кнопке «Открыть ›» и «Дальше» пропадали (тёмное на тёмном).
// 2) Подсказка в сплошных видах — сплошная карточка вида с хвостиком того же цвета. Над картинкой она была полупрозрачной
//    (lib/wallpaper.js), и сквозь неё читался экран.
// 3) Капсула инструментов на главной: тени кружков обрезались краем ряда (светлый прямоугольник с прямыми углами внутри
//    капсулы), подпись («Справочник») лежала на серой плашке. Теперь у кружков тень поменьше и ряду есть где её показать,
//    а плашка подписи — в духе вида: выпуклая (пастель), вдавленная (рельеф, мох) или персиковая (клякса).
// 4) Карточка открытого трека на главной — сплошная, как карточки вида.
const SOLID_FIX = {
  pastel: () => {
    const r = prgb("#AC853C"), dropS = ["0 3px 7px rgba(4,9,22,0.42)", "0 3px 7px rgba(201,124,108,0.2),0 1px 2px rgba(201,124,108,0.12)"];
    return { tip: ["#2A426C", "#FFFFFF"], edge: ["rgba(160,190,240,0.24)", "rgba(" + r + ",0.24)"], line: 1, dropS, card: ["#28406A", "#FFFFFF"],
      pill: [[PASTEL.disc[0], dropS[0]], [PASTEL.disc[1], dropS[1]]] };
  },
  relief: () => ({ tip: RELIEF.card, edge: ["rgba(255,255,255,0.08)", "rgba(255,255,255,0.75)"], line: 1, card: RELIEF.card,
    dropS: ["-2px -2px 5px rgba(255,255,255,0.045),3px 3px 6px rgba(0,0,0,0.5)", "-2px -2px 5px rgba(255,255,255,0.95),3px 3px 6px rgba(150,128,96,0.32)"],
    pill: [["transparent", "inset 2px 2px 5px rgba(0,0,0,0.55),inset -2px -2px 5px rgba(255,255,255,0.045)"],
      ["transparent", "inset 2px 2px 5px rgba(150,128,96,0.3),inset -2px -2px 5px rgba(255,255,255,0.9)"]] }),
  blot: () => { const p = prgb("#E6C07D");   // персик «Кляксы» (через палитру): плашка подписи — его тоном, без второго кольца
    return { tip: BLOT.card, edge: BLOT.line, line: 2, dropS: null, card: BLOT.card, pill: [["rgba(" + p + ",0.24)", "none"], ["rgba(" + p + ",0.4)", "none"]] }; },
  moss: () => ({ tip: MOSS.card, edge: ["rgba(233,226,208,0.1)", "rgba(255,255,255,0.9)"], line: 1, card: MOSS.card,
    dropS: ["-2px -2px 5px rgba(255,255,255,0.04),3px 3px 7px rgba(0,0,0,0.45)", "-2px -2px 5px rgba(255,255,255,0.95),3px 3px 6px rgba(86,98,78,0.2)"],
    pill: [["transparent", "inset 2px 2px 5px rgba(0,0,0,0.45),inset -2px -2px 5px rgba(255,255,255,0.04)"],
      ["transparent", "inset 2px 2px 5px rgba(86,98,78,0.2),inset -2px -2px 5px rgba(255,255,255,0.95)"]] }),
};
export function fixCss() {
  const X = PASTEL_X, out = [];
  for (const kind of [...MATERIALS, ...SOLIDS]) {
    for (const i of [0, 1]) {
      const h = i ? "html.sa-light.sa-lk-" + kind : "html.sa-lk-" + kind, b = matButton(kind, !!i, i ? pcolor("#8B6A30") : pcolor("#D6B266"));
      out.push(h + ' [data-lens-btn="main"]' + X + "{background:" + b.bg + "!important;color:" + b.ink + "!important}");
    }
  }
  for (const kind of SOLIDS) {
    const F = SOLID_FIX[kind]();
    for (const i of [0, 1]) {
      const h = i ? "html.sa-light.sa-lk-" + kind : "html.sa-lk-" + kind, tip = F.tip[i], edge = F.edge[i], [pill, pillSh] = F.pill[i];
      out.push(
        h + " .sa-hintglow" + X + "{background:" + tip + "!important;border:" + F.line + "px solid " + edge + "!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}",
        h + " [data-hint-tail]" + X + " path:nth-child(1){fill:" + tip + "}",
        h + " [data-hint-tail]" + X + " path:nth-child(2){stroke:" + edge + ";stroke-width:" + F.line + "px}",
        h + " [data-hint-tail]" + X + " path:nth-child(3){stroke:" + tip + "}",
        h + " .sa-look-lens [data-tools-row]" + X + ">div{transition:background .45s ease,box-shadow .45s ease!important}",
        h + " .sa-look-lens [data-tools-row]" + X + ">[data-tool-on]{background:" + pill + "!important;box-shadow:" + pillSh + "!important}",
        // карточка открытого трека на главной — сплошная (была стеклом: в «Кляксе» сквозь неё проступал зверёк с картинки)
        h + " [data-track-panel]" + X + "{background-color:" + F.card[i] + "!important" + (F.line > 1 ? ";box-shadow:inset 0 0 0 2px " + edge + "!important" : "") + "}",
      );
      if (F.dropS) out.push(
        h + " .sa-look-lens [data-tools-capsule] [data-tools-row]" + X + "{padding:7px 8px!important;margin:-7px -8px!important}",
        h + " .sa-look-lens [data-tools-capsule] [data-tool-disc]" + X + "::before{box-shadow:" + F.dropS[i] + "!important}",
      );
    }
  }
  return out.join("\n");
}
export const FIX_CSS = "/* ── v260 ── */\n" + fixCss();

/** v243: «компактно» — стили экранов плотнее: карточки, шапки, абзацы. Прочие отступы экранов — как были. */
export function denseT(t) {
  const out = { ...t };
  if (t.modCard) out.modCard = { ...t.modCard, padding: "8px 12px" };
  if (t.homeHead) out.homeHead = { ...t.homeHead, padding: "24px 16px 8px" };
  if (t.modHead) out.modHead = { ...t.modHead, padding: "30px 16px 12px" };
  if (t.lessHead) out.lessHead = { ...t.lessHead, padding: "10px 16px 10px" };
  if (t.para) out.para = { ...t.para, lineHeight: 1.7, marginBottom: 3 };
  return out;
}

/** Вставить стили видов (один раз). */
export function ensureSkinsCss() {
  try {
    if (typeof document === "undefined" || document.getElementById("sa-skins-css")) return;
    const st = document.createElement("style"); st.id = "sa-skins-css"; st.textContent = SKINS_CSS + "\n" + MATERIALS_CSS;
    st.textContent += "\n" + PASTEL_CSS;   // v258 (Доп. 584): «Пастель» — материал и своё сверху
    st.textContent += "\n" + RELIEF_CSS;   // v259: «Рельеф»
    st.textContent += "\n" + BLOT_CSS;   // v259: «Клякса»
    st.textContent += "\n" + MOSS_CSS;   // v259: «Мох»
    st.textContent += "\n" + FIX_CSS;   // v260 (Доп. 586): правки по снимкам владельца — после всех видов
    st.textContent += "\n" + FEEL_CSS;   // v262 (Доп. 588): характер видов
    st.textContent += "\n" + SHAPE_CSS;   // v263 (Доп. 589): форма видов
    st.textContent += "\n" + DETAIL_CSS;   // v265 (Доп. 591): детали вида — последними
    document.head.appendChild(st);
  } catch (e) {}
}
