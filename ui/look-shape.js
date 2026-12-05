// ── v263 (Доп. 589): у каждого вида свой характер, не только цвет. Владелец:
// «Да, продолжаем😉 Главное, что бы каждая темя имела индивидуальность не только в цвете но и в общем стиле😉»
// Форма углов, тень, подписи, полоски прогресса и клетки календаря — свои у каждого вида:
//  • «Пастель» — облако: всё круглое, карточки скруглены сильнее, полоски прогресса толстые и мягкие, с бликом.
//  • «Рельеф» — клавиши: кнопки и кружки — мягкие квадраты, выдавленные из фона; полоска — желобок с выпуклой заливкой;
//    подписи прямые, без курсива.
//  • «Клякса» — наклейки: углы неровные, как вырезаны ножницами; у карточек, кнопок и кружков — сдвинутая чернильная
//    тень, нажатое уходит в неё, как штамп; подписи — от руки (Marck Script, он в приложении с Доп. 294); полоска —
//    в штриховку.
//  • «Мох» — листья: у карточек, кнопок и плашек два угла скруглены, два почти острые, как у листа; вместо выпуклости —
//    бумага: тонкая хвойная кромка и мягкая тень; полоска — тонкий стебель с листком на конце.
// Шрифт — в готовых стилях (lib/appearance.js): «Пастель», «Рельеф», «Клякса» — без засечек, «Мох», «Рассвет» — с ними.
// Строгие углы (html.sa-corner-strict) — выбор человека: форма углов вида тогда не действует, остальное — да.
// Сила правил — как у v262 (FEEL_X, три :not(#…)), стоят после них: при равной силе побеждает порядок.
import { pcolor, prgb } from "../lib/palette.js";
import { PASTEL, pastel, relief, RELIEF, BLOT, blot, MOSS } from "../lib/materials.js";
import { FEEL_X, CARD_TAP, NS, axisScope } from "./look-feel.js";
import { HAND_FONT_URL } from "./table-css.js";
import { HERO_CSS } from "./look-hero.js";

export const SHAPE_LOOKS = ["pastel", "relief", "blot", "moss"];
// углы: карточка, плитка главной, кнопка, переключатель и его пункт, метка, кружок, панель вкладок, клетка календаря
export const SHAPES = {
  pastel: { card: "28px", tile: "26px", btn: "999px", seg: "999px", tab: "999px", tag: "999px", disc: "50%", bar: "999px", lens: "999px", cell: "16px", chip: "999px", frame: "23px" },
  relief: { card: "20px", tile: "18px", btn: "14px", seg: "16px", tab: "11px", tag: "8px", disc: "32%", bar: "20px", lens: "15px", cell: "11px", chip: "15px", frame: "15px" },
  // неровные — у каждого угла свой радиус по ширине и по высоте
  blot: { card: "26px 15px 24px 18px / 18px 24px 15px 26px", tile: "22px 13px 20px 16px / 15px 21px 13px 22px", btn: "24px 15px 22px 18px / 18px 24px 15px 22px",
    seg: "22px 14px 20px 17px / 17px 22px 14px 20px", tab: "18px 11px 16px 14px / 14px 18px 11px 16px", tag: "10px 6px 9px 7px / 7px 10px 6px 9px",
    disc: "54% 46% 52% 48% / 47% 54% 46% 53%", bar: "30px 19px 28px 22px / 22px 30px 19px 28px", lens: "22px 15px 20px 17px / 17px 22px 15px 20px",
    cell: "12px 7px 11px 9px / 9px 12px 7px 11px", chip: "24px 15px 22px 18px / 18px 24px 15px 22px", frame: "21px 10px 19px 13px / 13px 19px 10px 21px" },
  // лист: левый верхний и правый нижний скруглены, два других почти острые; кружки — листком
  moss: { card: "30px 6px", tile: "26px 5px", btn: "22px 6px", seg: "20px 6px", tab: "15px 4px", tag: "11px 3px", disc: "50% 14%", bar: "30px 8px", lens: "22px 6px", cell: "13px 3px",
    chip: "22px 8px", frame: "25px 3px" },
};

// примерка «Внешнего вида» (ui/appearance.jsx): радиус r «Линзы» — в форме вида, форма кружка, сдвинутая тень «Кляксы»
export function fitRadius(look, r) {
  const m = (v) => Math.max(2, v);
  if (look === "pastel") return Math.round(r * 1.35);
  if (look === "blot") return (r + 4) + "px " + m(r - 3) + "px " + (r + 2) + "px " + m(r - 1) + "px / " + m(r - 1) + "px " + (r + 3) + "px " + m(r - 3) + "px " + (r + 4) + "px";
  if (look === "moss") return Math.round(r * 1.4) + "px " + m(Math.round(r * 0.3)) + "px";
  return r;
}
export const fitDisc = (look) => (SHAPES[look] ? SHAPES[look].disc : "50%");
export const fitCardExtra = (look, light) => (look === "blot" ? ",3px 3px 0 2px " + (light ? BLOT.line[1] : "rgba(243,238,230,0.34)") : "");

const IS = (list) => ":is(" + list.join(",") + ")";
// карточки в потоке экрана (плавающие слои и окна — свои); «кромки» — график, итоги, редакторы
export const CARDS = ['[data-lens-card]:not([data-lens-float]):not([role="dialog"]):not([role="alertdialog"]):not([role="status"])',
  '[data-lens-edge]:not([data-lens-float]):not([data-quiz-rule]):not([data-voice-rec]):not([role="note"]):not([role="dialog"])', ".sa-schedsec", ".sa-schedemp", ".tbm-menu"];
export const TILES = [".sa-look-lens .sa-dp", ".sa-look-lens [data-tile]", ".sa-look-lens [data-tools-capsule]", "[data-appear-tile]"];
const TICKET = ["[data-now-card]>div:first-of-type", "[data-now-card]>[data-now-shadow]"];   // у билета вырезы — маской: тень снаружи — у подложки
const BTNS = ['[data-lens-btn]:not([data-lens-seg] *)', '[data-sa-topbar] button[aria-label="Тёмная тема"]', '[data-sa-topbar] button[aria-label^="Для чтения"]'];
const SEGS = ["[data-lens-seg]", "[data-seg-track]"];
const TABS = ["[data-lens-seg] [data-lens-btn]", "[data-lens-seg] button", "[data-seg-lens]"];
const DISCS = ['[data-lens="disc"]', '[data-lens="back"]', '[data-lens="person"]', '[data-lens="mic"]', '[data-lens="avatar"]', "[data-lens-x]",
  ".sa-look-lens [data-tool-disc]", "[data-chat-disc]", ".sa-look-lens [data-sos-disc]", "[data-now-lens]"];
// у кружков инструментов и SOS видимый круг — в ::before и ::after (в :is() их не написать — правилом на каждый)
export const DISC_PSEUDO = [".sa-look-lens [data-tool-disc]", ".sa-look-lens [data-sos-disc]"];
export const LABELS = ['[style*="--sa-lbl"]', "[data-now-tag]", "[data-shift-wish]", "[data-tracks-quote]>span"];
// полоски прогресса: «Прогресс по ролям», «Мои тесты», «Рейтинг», шаги треков (data-prog, data-track-bar)
export const PROG = ["[data-prog]", "[data-track-bar]"];

// рукописные подписи «Кляксы»: Marck Script крупнее (у него низкие строчные), строка — не выше обычной
export const HAND_FACE = "@font-face{font-family:\"SA Hand\";src:url(" + HAND_FONT_URL + ") format(\"woff\");font-weight:400;font-style:normal;" +
  "font-display:swap;size-adjust:128%;ascent-override:70%;descent-override:24%;line-gap-override:0%}";
export const HAND_FAMILY = "\"SA Hand\",\"Marck Script\",Georgia,serif";

// тени и цвета, которые нужны форме: [тёмная, светлая]
function ink(kind, i) {
  if (kind === "blot") {
    const B = blot(), L = BLOT.line[i];
    // сдвинутая тень: светлая — чернила, ночная — молоко потише (полное молоко рядом с обводкой — двойная линия)
    const off = i ? BLOT.line[1] : "rgba(243,238,230,0.34)";
    return { L, off, card: B.card[i], peach: B.peach,
      cardS: "0 0 0 2px " + L + ",4px 4px 0 2px " + off, cardP: "0 0 0 2px " + L + ",0 0 0 2px " + off,
      btnS: "inset 0 0 0 2px " + BLOT.line[1] + ",3px 3px 0 0 " + (i ? L : "rgba(243,238,230,0.5)"), btnP: "inset 0 0 0 2px " + BLOT.line[1] + ",0 0 0 0 " + L,
      softS: "inset 0 0 0 2px " + L + ",3px 3px 0 0 " + off, softP: "inset 0 0 0 2px " + L + ",0 0 0 0 " + off,
      discS: "inset 0 0 0 2px " + L + ",2px 2px 0 0 " + off, discP: "inset 0 0 0 2px " + L + ",0 0 0 0 " + off };
  }
  if (kind === "moss") {
    // бумага (lib/materials.js MOSS): кромка — у карточек тенью в 1 px; у билета кромка внутри, тень — у подложки
    const edge = i ? "rgba(31,74,46,0.13)" : "rgba(201,216,190,0.12)";
    return { edge, card: MOSS.card[i], discS: MOSS.drop[i],
      dropS: i ? "0 10px 22px -10px rgba(31,74,46,0.3),0 2px 5px -2px rgba(31,74,46,0.1)" : "0 12px 24px -10px rgba(0,0,0,0.7),0 2px 5px -2px rgba(0,0,0,0.35)" };
  }
  return {};
}

// v265 (Доп. 591): детали вида (lib/details.js). Форма, подписи, полоски, нажатие — осями: правила вида действуют, пока
// ось «как у вида» (на <html> нет sa-d-<ось>), и те же правила формы и подписей — у любого вида, где выбрано это
// значение (sa-d-sh-cloud…). Полоски и тени — у вида только свои (их цвета — вида), выбранные — ui/look-details.js
export const SHAPE_OF = { pastel: "cloud", relief: "keys", blot: "sticker", moss: "leaf" };
export const SHAPE_LOOK = { soft: "lens", cloud: "pastel", keys: "relief", sticker: "blot", leaf: "moss" };   // форма → чьи углы (примерка)
export const LABEL_OF = { relief: "upright", blot: "hand" };
export function shapeCss(kind) {
  const X = FEEL_X, S = SHAPES[kind], out = [];
  const hs = axisScope(kind, "sh", SHAPE_OF[kind], "html:not(.sa-corner-strict)");   // форма углов — без строгих углов
  const r = (list, v, suf = "") => hs + " " + IS(list) + X + suf + "{border-radius:" + v + "!important}";
  out.push(
    r(CARDS, S.card), r(TILES, S.tile), r(TICKET, S.card), r(BTNS, S.btn), r(SEGS, S.seg), r(TABS, S.tab), r(["[data-lens-tag]"], S.tag),
    r(DISCS, S.disc), r(DISC_PSEUDO, S.disc, "::before"), r(DISC_PSEUDO, S.disc, "::after"), r([".sa-lensbar"], S.bar), r(["[data-bar-lens]"], S.lens), r(["[data-cal-day]"], S.cell),
    // кольцо главной кнопки (в «Линзе» — на 3,5 px шире кнопки) — по её форме
    r(['[data-lens-btn="main"]'], S.btn, "::after"),
    // v264, по снимку владельца: плашка подписи инструмента («Бар») — по форме кружка, а не капсулой вокруг квадрата
    hs + " .sa-look-lens [data-tools-row]" + X + ">div{border-radius:" + S.chip + "!important}",
    // рамка внутри билета — на 5 px внутри его края, той же формы (была 12 px при любой форме билета)
    r(["[data-now-frame]"], S.frame),
  );
  // фото и буквы человека — всегда кругом (листком или квадратом лицо не обрезаем)
  // v264: и кружок с инициалами или фото в шапке «Я» (data-hub-mark="avatar"). Лишний :not(#…): у :is() сила — самого
  // сильного в списке, у правила кружков в нём есть «.sa-look-lens [data-tool-disc]», и оно перебивало это
  if (S.disc !== "50%") out.push(hs + " " + IS(['[data-lens="person"]', '[data-lens="avatar"]', '[data-hub-mark="avatar"]']) + X + ":not(#sa-face){border-radius:50%!important}");
  // ── полоски прогресса ──
  if (kind === "pastel") {
    const t = prgb("#AC853C");
    out.push(
      "html.sa-lk-pastel:not(.sa-d-br) " + IS(PROG) + X + "{height:7px!important;border-radius:999px!important;overflow:hidden!important;background:rgba(160,190,240,0.16)!important}",
      "html.sa-light.sa-lk-pastel:not(.sa-d-br) " + IS(PROG) + X + "{background:rgba(" + t + ",0.12)!important}",
      "html.sa-lk-pastel:not(.sa-d-br) " + IS(PROG) + X + ">*{border-radius:999px!important;background-image:linear-gradient(180deg,rgba(255,255,255,0.5),rgba(255,255,255,0) 70%)!important}",
    );
  }
  if (kind === "relief") {
    const R = relief();
    for (const i of [0, 1]) {
      const h = "html" + (i ? ".sa-light" : "") + ".sa-lk-relief:not(.sa-d-br) ";
      out.push(h + IS(PROG) + X + "{height:10px!important;padding:2px!important;box-sizing:border-box!important;border-radius:999px!important;overflow:hidden!important;background:" +
        R.card[i] + "!important;box-shadow:" + R.inset[i] + "!important}");
    }
    out.push("html.sa-lk-relief:not(.sa-d-br) " + IS(PROG) + X + ">*{border-radius:999px!important;box-shadow:inset 1px 1px 1px rgba(255,255,255,0.45),inset -1px -1px 2px rgba(0,0,0,0.28)!important}");
  }
  if (kind === "blot") {
    for (const i of [0, 1]) {
      const h = "html" + (i ? ".sa-light" : "") + ".sa-lk-blot:not(.sa-d-br) ", K = ink("blot", i);
      out.push(h + IS(PROG) + X + "{height:11px!important;padding:2px!important;box-sizing:border-box!important;border-radius:" + S.tag + "!important;overflow:hidden!important;background:" +
        K.card + "!important;box-shadow:inset 0 0 0 2px " + K.L + "!important}");
    }
    out.push("html.sa-lk-blot:not(.sa-d-br) " + IS(PROG) + X + ">*{border-radius:6px 3px 5px 3px!important;background-image:repeating-linear-gradient(-45deg,rgba(25,22,43,0.3) 0 2px,rgba(25,22,43,0) 2px 5px)!important}");
  }
  if (kind === "moss") {
    for (const i of [0, 1]) {
      const h = "html" + (i ? ".sa-light" : "") + ".sa-lk-moss:not(.sa-d-br) ";
      out.push(h + IS(PROG) + X + "{height:3px!important;border-radius:2px!important;overflow:visible!important;margin-right:9px;background:" + (i ? "rgba(31,74,46,0.14)" : "rgba(201,216,190,0.16)") + "!important}");
    }
    // листок на конце стебля — цвета заливки (background:inherit берёт её цвет)
    out.push(
      "html.sa-lk-moss:not(.sa-d-br) " + IS(PROG) + X + ">*{position:relative;border-radius:2px!important;min-width:2px}",
      "html.sa-lk-moss:not(.sa-d-br) " + IS(PROG) + X + ">*::after{content:\"\";position:absolute;right:-8px;top:50%;width:10px;height:7px;margin-top:-5px;background:inherit;" +
        "border-radius:0 100% 0 100%;transform:rotate(-18deg);transform-origin:0 100%}",
    );
  }
  // ── клетки календаря «Мой месяц»: смены — в характере вида, сегодня — его кольцом ──
  for (const i of [0, 1]) {
    const h = "html" + (i ? ".sa-light" : "") + ".sa-lk-" + kind + " ";
    if (kind === "relief") {
      const R = relief();
      out.push(
        h + "[data-cal-day]:not([data-cal-sh])" + X + "{background:" + R.card[i] + "!important;border-color:transparent!important;box-shadow:" + R.inset[i] + "!important}",
        h + "[data-cal-day][data-cal-sh]" + X + "{border-color:transparent!important;box-shadow:" + R.drop[i] + "!important}",
        h + "[data-cal-day][data-cal-today]" + X + "{box-shadow:inset 0 0 0 2px " + (i ? pcolor("#5C4619") : pcolor("#D5B689")) + "," + R.drop[i] + "!important}",
      );
    }
    if (kind === "pastel") {
      const P = pastel();
      out.push(
        h + "[data-cal-day]:not([data-cal-sh])" + X + "{background:" + (i ? "#FFFFFF" : "#2D4673") + "!important;border-color:transparent!important;box-shadow:" + (i ? "0 3px 8px rgba(201,124,108,0.1)" : "0 3px 8px rgba(4,9,22,0.35)") + "!important}",
        h + "[data-cal-day][data-cal-sh]" + X + "{border-color:transparent!important;box-shadow:" + P.drop[i] + "!important}",
        h + "[data-cal-day][data-cal-today]" + X + "{box-shadow:inset 0 0 0 2px " + (i ? pcolor("#A27F2C") : "#FFF7EA") + "," + P.drop[i] + "!important}",
      );
    }
    if (kind === "blot") {
      const K = ink("blot", i);
      out.push(
        h + "[data-cal-day]" + X + "{border:2px solid " + K.L + "!important}",
        h + "[data-cal-day][data-cal-sh]" + X + "{box-shadow:2px 2px 0 0 " + K.off + "!important}",
        h + "[data-cal-day][data-cal-today]" + X + "{box-shadow:0 0 0 3px " + K.peach + ",2px 2px 0 3px " + K.L + "!important}",
      );
    }
    if (kind === "moss") {
      const K = ink("moss", i);
      out.push(
        h + "[data-cal-day]:not([data-cal-sh])" + X + "{background:" + K.card + "!important;border-color:" + K.edge + "!important;box-shadow:none!important}",
        h + "[data-cal-day][data-cal-sh]" + X + "{box-shadow:" + K.discS + "!important}",
        h + "[data-cal-day][data-cal-today]" + X + "{box-shadow:0 0 0 2px " + (i ? "#2F5E40" : "#B3C7A7") + "!important}",
      );
    }
  }
  // ── «Мох»: бумага вместо выпуклости (тени — lib/materials.js MOSS); плитки главной — тенью карточки, билет — кромкой
  // внутри (вырезы у него — маской, наружную тень она срезает) и тенью подложки ──
  if (kind === "moss") for (const i of [0, 1]) {
    const h = "html" + (i ? ".sa-light" : "") + ".sa-lk-moss:not(.sa-d-dp) ", K = ink("moss", i);   // v265: пока объём как у вида
    out.push(
      h + IS(TILES) + X + "{box-shadow:" + MOSS.shadow[i] + "!important}",
      h + "[data-now-card]>div:first-of-type" + X + "{box-shadow:inset 0 0 0 1px " + K.edge + "!important}",
      h + "[data-now-card]>[data-now-shadow]" + X + "{box-shadow:" + K.dropS + "!important}",
    );
  }
  // ── «Клякса»: сдвинутая чернильная тень; нажатое уходит в неё (штамп) ──
  if (kind === "blot") {
    const hm = axisScope("blot", "pr", "stamp", "html:not(.sa-calm)") + " ";   // v265: сдвиг — осью «Нажатие»
    const BTN_MAIN = ['[data-lens-btn="main"]', ".tb-table .tb-main:not(:disabled)", ".sa-dlg.dc .dc-next"];
    const BTN_SOFT = ['[data-lens-btn="soft"]:not([data-lens-hi])', ".tb-table .tb-myth button:not(.right):not(.wrong)", ".sa-dlg.dc .dc-opt:not(.pick)"];
    const DISC_B = ['[data-lens="disc"]', '[data-lens="back"]', '[data-lens="person"]', '[data-lens="avatar"]', ".sa-look-lens [data-orb-glass]", "[data-chat-disc]"];
    for (const i of [0, 1]) {
      const h = "html" + (i ? ".sa-light" : "") + ".sa-lk-blot:not(.sa-d-dp) ", K = ink("blot", i);   // v265: тени — пока объём как у вида
      out.push(
        h + IS([...CARDS, ...TILES]) + X + "{box-shadow:" + K.cardS + "!important}",
        h + "[data-now-card]>[data-now-shadow]" + X + "{box-shadow:4px 4px 0 0 " + K.off + "!important}",
        h + IS(BTN_MAIN) + X + "{box-shadow:" + K.btnS + "!important}",
        h + IS(BTN_SOFT) + X + "{box-shadow:" + K.softS + "!important}",
        h + IS(DISC_B) + X + "{box-shadow:" + K.discS + "!important}",
        h + ".sa-look-lens [data-tool-disc]" + X + "::before{box-shadow:" + K.discS + "!important}",
        h + ".sa-lensbar" + X + "{box-shadow:" + K.cardS + "!important}",
        // нажатое: тень пропадает, сама кнопка сдвигается на её место
        h + IS(BTN_MAIN) + ":active" + X + "{box-shadow:" + K.btnP + "!important}",
        h + IS(BTN_SOFT) + ":active" + X + "{box-shadow:" + K.softP + "!important}",
        h + IS(['[data-lens="disc"]', '[data-lens="back"]', '[data-lens="person"]', '[data-lens="avatar"]']) + ":active" + X + "," + h + ":active>[data-chat-disc]" + X +
          "{box-shadow:" + K.discP + "!important}",
        // карточка-кнопка уходит в тень (сдвиг — ui/look-feel.js); карточки-обёртки при касании не меняются
        h + CARD_TAP + ":active" + X + "{box-shadow:" + K.cardP + "!important}",
      );
    }
    out.push(
      hm + IS([...BTN_MAIN, ...BTN_SOFT]) + ":active" + X + NS + "{transform:translate(3px,3px)!important}",
      hm + IS(['[data-lens="disc"]', '[data-lens="back"]', '[data-lens="person"]', '[data-lens="avatar"]']) + ":active" + X + NS + "," + hm + ":active>[data-chat-disc]" + X + NS +
        "{transform:translate(2px,2px)!important}",
      // метки — штампом: чернильная обводка, чуть наискосок
      "html.sa-lk-blot:not(.sa-d-dp) [data-lens-tag]" + X + "{box-shadow:inset 0 0 0 1.5px " + BLOT.line[0] + "!important;transform:rotate(-2deg)}",
      "html.sa-light.sa-lk-blot:not(.sa-d-dp) [data-lens-tag]" + X + "{box-shadow:inset 0 0 0 1.5px " + BLOT.line[1] + "!important}",
    );
  }
  // ── подписи (ui/tokens.js labelStyle, отмечены --sa-lbl; надпись над билетом, «хорошей смены», цитата под треками):
  // «Рельеф» — прямые, «Клякса» — от руки ──
  if (kind === "relief") out.push(axisScope("relief", "lb", "upright") + " " + IS(LABELS) + X + "{font-style:normal!important;letter-spacing:.15px!important}");
  if (kind === "blot") out.push(axisScope("blot", "lb", "hand") + " " + IS(LABELS) + X + "{font-family:" + HAND_FAMILY + "!important;font-style:normal!important;letter-spacing:0!important}");
  return out.join("\n");
}

// ── v264 (Доп. 590): по снимкам владельца ──
// 1) Линза панели вкладок («Учусь»): у «Рельефа», «Мха», «Кляксы» форма линзы своя, а радужная кромка и блик внутри
//    оставались капсулой — внутри квадрата проступала вторая рамка. Теперь линза — в духе вида: вдавленная клавиша
//    («Рельеф»), бумажный лист с хвойной кромкой («Мох»), персик с чернильной обводкой («Клякса»); кромка и блик скрыты.
// 2) «В сумерках и рассвете график не подстроился🥺»: в таблице графика (неделя, месяц у руководителя) шапка с числами и
//    колонка имён были тёмно-коричневыми (в светлой — бежевыми) при любом виде. Теперь — цвета карточки вида, строки
//    должностей и выходные — оттенком палитры, линии и надписи — вида.
// 3) «В горизонте навбар не подстраивается под тему🥺»: меню слева (телефон лёжа, ui/tabbar.jsx NavRail) оставалось
//    стеклом — теперь как нижняя панель вида: сплошное, своей формы, с линзой вида; круг Наставника (AI) — кружок вида
//    и в нижней панели, и в меню слева.
const LENS = {
  relief: [["transparent", RELIEF.inset[0]], ["transparent", RELIEF.inset[1]]],   // линза поверх вкладки: без заливки, иначе прячет «Учусь»
  moss: [["rgba(179,199,167,0.12)", "inset 0 0 0 1px rgba(201,216,190,0.24)"], ["rgba(47,94,64,0.09)", "inset 0 0 0 1px rgba(31,74,46,0.24)"]],
  blot: [["rgba(" + prgb("#E6C07D") + ",0.3)", "inset 0 0 0 2px " + BLOT.line[0]], ["rgba(" + prgb("#E6C07D") + ",0.45)", "inset 0 0 0 2px " + BLOT.line[1]]],
};
const GRID = {
  pastel: () => { const r = prgb("#AC853C"); return { solid: ["#28406A", "#FFFFFF"], edge: ["rgba(160,190,240,0.16)", "rgba(" + r + ",0.16)"], ink: ["#EEF3FB", "#233F66"] }; },
  relief: () => ({ solid: RELIEF.card, edge: ["rgba(255,255,255,0.07)", "rgba(150,128,96,0.2)"], ink: RELIEF.ink }),
  blot: () => ({ solid: BLOT.card, edge: ["rgba(243,238,230,0.22)", "rgba(25,22,43,0.2)"], ink: BLOT.ink, line: BLOT.line }),
  moss: () => ({ solid: MOSS.card, edge: ["rgba(201,216,190,0.14)", "rgba(31,74,46,0.14)"], ink: MOSS.ink }),
};
// панель (нижняя и меню слева) и кружок Наставника — те же, что у панели вкладок вида (ui/look-skins.js): [тёмная, светлая]
const PANEL = {
  pastel: () => ({ bg: ["linear-gradient(180deg,#2F4A78,#263E66)", "#FFFFFF"], edge: PASTEL.edge, sh: PASTEL.shadow, disc: PASTEL.disc,
    discS: ["inset 0 0 0 1px var(--lk-rim),inset 0 1.5px 0 var(--lk-hl)," + PASTEL.drop[0], "inset 0 0 0 1px var(--lk-rim),inset 0 1.5px 0 var(--lk-hl)," + PASTEL.drop[1]] }),
  relief: () => ({ bg: RELIEF.card, edge: RELIEF.edge, sh: RELIEF.shadow, disc: RELIEF.disc, discS: RELIEF.drop }),
  blot: () => ({ bg: BLOT.card, edge: ["transparent", "transparent"], sh: [ink("blot", 0).cardS, ink("blot", 1).cardS], disc: BLOT.disc, discS: [ink("blot", 0).discS, ink("blot", 1).discS] }),
  moss: () => ({ bg: MOSS.card, edge: MOSS.edge, sh: MOSS.shadow, disc: MOSS.disc, discS: MOSS.drop }),
};
function fixCss264() {
  const X = FEEL_X, out = [], t = prgb("#C8A96E");
  for (const [k, pair] of Object.entries(LENS)) for (const i of [0, 1]) {
    const h = "html" + (i ? ".sa-light" : "") + ".sa-lk-" + k + ":not(.sa-d-dp) ";   // v265: линза — осью «Объём»
    out.push(h + IS(["[data-bar-lens]", "[data-rail-lens]"]) + X + "{background:" + pair[i][0] + "!important;box-shadow:" + pair[i][1] + "!important}",
      h + IS(["[data-bar-lens]", "[data-rail-lens]"]) + X + ">*{display:none!important}");
  }
  out.push("html.sa-lk-pastel:not(.sa-d-dp) " + IS(["[data-bar-lens]", "[data-rail-lens]"]) + X + ">*{border-radius:inherit!important}");
  for (const [k, f] of Object.entries(PANEL)) {
    const P = f(), S = SHAPES[k], hs = axisScope(k, "sh", SHAPE_OF[k], "html:not(.sa-corner-strict)") + " ";   // v265: форма — осью
    for (const i of [0, 1]) {
      const h = "html" + (i ? ".sa-light" : "") + ".sa-lk-" + k + " ";
      out.push(
        h + ".sa-railpill" + X + "{background:" + P.bg[i] + "!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;border-color:" + P.edge[i] +
          "!important;box-shadow:" + P.sh[i] + "!important}",
        h + IS(["[data-ai-disc]", "[data-rail-ai]"]) + X + "{background:" + P.disc[i] + "!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;box-shadow:" +
          P.discS[i] + "!important}",
      );
    }
    out.push(
      hs + ".sa-railpill" + X + "{border-radius:" + (k === "pastel" ? "999px" : S.bar) + "!important}",
      hs + IS(["[data-rail-lens]"]) + X + "{border-radius:" + S.lens + "!important}",
      hs + IS(["[data-ai-disc]", "[data-rail-ai]"]) + X + "{border-radius:" + S.disc + "!important}",
      hs + IS(["[data-ai-disc]", "[data-rail-ai]"]) + X + ">span{border-radius:inherit!important}",
    );
  }
  for (const [k, f] of Object.entries(GRID)) {
    const G = f();
    for (const i of [0, 1]) {
      const h = "html" + (i ? ".sa-light" : "") + ".sa-lk-" + k + " ", line = G.line ? G.line[i] : G.edge[i];
      out.push(
        h + ".sa-schedgrid td" + X + "," + h + ".sa-schedgrid th" + X + "{color:" + G.ink[i] + "}",
        h + ".sa-schedgrid tr:first-child th" + X + "{background:" + G.solid[i] + ";border-top-color:" + G.edge[i] + ";border-bottom:" + (G.line ? 2 : 1) + "px solid " + line + ";box-shadow:" +
          (i ? "0 3px 8px -4px rgba(40,30,20,0.18)" : "0 3px 8px -4px rgba(0,0,0,0.6)") + "}",
        h + ".sa-schednm" + X + "{background:" + G.solid[i] + ";border-right:" + (G.line ? 2 : 1) + "px solid " + line + ";box-shadow:none}",
        h + ".sa-schedgrp" + X + "{background:rgba(" + t + "," + (i ? 0.08 : 0.12) + ");border-top-color:" + G.edge[i] + ";border-bottom-color:" + G.edge[i] + ";box-shadow:none}",
        h + ".sa-schednm.sa-schedgrp" + X + "{background:linear-gradient(rgba(" + t + "," + (i ? 0.08 : 0.12) + "),rgba(" + t + "," + (i ? 0.08 : 0.12) + "))," + G.solid[i] + ";box-shadow:none}",
        h + ".sa-schedcell" + X + "{border-bottom-color:" + G.edge[i] + "}",
        h + ".sa-schedwe" + X + "{background:rgba(" + t + "," + (i ? 0.07 : 0.06) + ")}",
        h + ".sa-schedzeb td:not(.sa-schednm)" + X + "{background:" + (i ? "rgba(0,0,0,0.018)" : "rgba(255,255,255,0.018)") + "}",
        h + ".sa-schedzeb td.sa-schedwe" + X + "{background:rgba(" + t + "," + (i ? 0.09 : 0.08) + ")}",
        // сегодня в шапке — оттенком палитры поверх цвета карточки (было тёплое тёмное под золотом)
        h + ".sa-schedgrid [data-today-head]" + X + "{background:linear-gradient(180deg,rgba(" + t + "," + (i ? 0.3 : 0.32) + "),rgba(" + t + "," + (i ? 0.12 : 0.12) + "))," + G.solid[i] + "!important}",
      );
    }
  }
  return out.join("\n");
}
export const FIX264_CSS = fixCss264();

// ── читаемость (из прохода по новым стилям) ──
// «Не начато» (data-dim) — содержимое бледное, но читается (было .62: подписи 2,3–2,9:1); залитая голубая кнопка «Пастели»
// с белыми буквами — с лёгкой тенью под буквами; затемнение вокруг подсказки на белых стилях — в тон вида, не коричневое
const VEIL = { pastel: ["rgba(30,42,74,0.5)", "rgba(255,255,255,0.8)", "#FFFFFF"], moss: ["rgba(18,36,25,0.55)", "rgba(201,216,190,0.85)", "#C9D8BE"],
  blot: ["rgba(25,22,43,0.62)", pcolor("rgba(230,192,125,0.7)"), null] };
function readCss() {
  const X = FEEL_X, out = [];
  for (const k of SHAPE_LOOKS) out.push("html.sa-lk-" + k + " [data-lens-card][data-dim]" + X + ">*{opacity:.74!important}");
  out.push("html.sa-light.sa-lk-pastel [data-lens-btn=\"main\"]" + X + "{text-shadow:0 1px 2px rgba(20,40,80,0.28)!important}");
  for (const [k, [veil, glow, ring]] of Object.entries(VEIL)) {
    out.push("html.sa-light.sa-lk-" + k + " [data-hint-ring]{box-shadow:0 0 0 9999px " + veil + ",0 0 24px " + glow + "!important" + (ring ? ";border-color:" + ring + "!important" : "") + "}");
  }
  out.push("html.sa-light.sa-lk-blot [data-hint-ring]{border-color:" + pcolor("#E6C07D") + "!important}");
  return out.join("\n");
}
export const READ_CSS = readCss();

export const SHAPE_CSS = "/* ── v263: форма видов ── */\n" + HAND_FACE + "\n" + SHAPE_LOOKS.map((k) => shapeCss(k)).join("\n") + "\n" + READ_CSS + "\n" + HERO_CSS +
  "\n/* ── v264 ── */\n" + FIX264_CSS;
