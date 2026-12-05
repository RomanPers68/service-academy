// ── v265 (Доп. 591): детали вида — свои правила для объёма и полосок. Владелец: «Давай в Кастомизацию добавим все
// элементы которые были добавлены с темами😉 что бы человек зашедший смог сделать из всех инструментов что-то свое😉».
// Что выбрано, — lib/details.js; классы на <html> ставит App. Форма, подписи, нажатие и рисунок — те же правила, что у
// видов (ui/look-shape.js, ui/look-feel.js, ui/look-hero.js: у них начало правила — вид или выбранное значение). Объём и
// полоски у видов в их цветах (синие карточки «Пастели», хвоя «Мха»), поэтому выбранные — здесь, общими цветами: тень,
// чернила и бумага — от темы, оттенок — от палитры. Так выпуклые клавиши встают и на стекло «Линзы», и на чёрный фон.
// Объём — только тени (box-shadow): поверхность (фон карточек и кнопок) остаётся у вида. У «Клякс» — ещё чернильные
// рамки календаря и метки-штампы. Родные тени вида выключены классом sa-d-dp (ui/look-shape.js, ui/look-feel.js).
// Сила: четыре :not(#…) — сильнее правил видов (у них до трёх), стоят после них.
import { prgb } from "../lib/palette.js";
import { RELIEF, relief, BLOT } from "../lib/materials.js";
import { FEEL_X, CARD_TAP, MAIN, NOW_ACTIVE } from "./look-feel.js";
import { CARDS, TILES, PROG } from "./look-shape.js";

export const DET_X = FEEL_X + ":not(#sa-d1)";
export const DEPTHS = ["flat", "glow", "keys", "sticker", "paper"];
export const BARS = ["cloud", "groove", "hatch", "stem"];
const IS = (list) => ":is(" + list.join(",") + ")";
const Z = "0 0 0 0 transparent";
const A = (a) => "rgba(" + prgb("#C8A96E") + "," + a + ")";   // оттенок палитры

// что получает тень: карточки и плитки (с рамкой вида — её не трогаем), билет «Сейчас», кнопки, кружки, переключатели
const CARD_LIKE = [...CARDS, ...TILES, ".sa-schedrow", ".tb-table .tb-claim", ".sa-dlg.dc .dc-intro", ".sa-dlg.dc .dc-load", ".sa-dlg.ch .ch-card", ".sa-dlg.ch .ch-call"];
const PANELS = [".sa-lensbar", ".sa-railpill"];
const BTN_MAIN = [...MAIN, "[data-now-stub] [data-now-lens]"];
const BTN_SOFT = ['[data-lens-btn="soft"]:not([data-lens-hi])', ".tb-table .tb-myth button:not(.right):not(.wrong)", ".tb-table .tb-chip2", ".tb-table .tb-actc",
  ".sa-dlg.dc .dc-opt:not(.pick)", ".sa-dlg.dc .dc-chip", ".sa-dlg.dc .dc-again", '[data-lens-opt=""]'];
const BTN_SEL = ['[data-lens-btn="soft"][data-lens-hi]', '[data-lens-btn="tab"]:not([data-lens-seg] *)', ".sa-dlg.dc .dc-opt.pick", ".tb-table .tb-tool.on", ".sa-dlg.dc .dc-tool.on"];
const DISC = ['[data-lens="disc"]', '[data-lens="back"]', '[data-lens="person"]', '[data-lens="mic"]', '[data-lens="avatar"]', "[data-lens-x]", ".tbp-view", ".tg-more",
  ".sa-look-lens [data-track-chip] [data-orb-glass]", "[data-chat-disc]", '[data-sa-topbar] button[aria-label="Тёмная тема"]', '[data-sa-topbar] button[aria-label^="Для чтения"]',
  ".tb-table .tb-x", ".tb-table .tb-av", ".tb-table .tb-tool:not(.on)", ".sa-dlg.dc .dc-back", ".sa-dlg.dc .dc-tool:not(.on)", ".sa-dlg.dc .dc-down", "[data-ai-disc]", "[data-rail-ai]"];
// кольцо вокруг кружков и главной кнопки (линза — рамкой ::after): у клавиш и наклеек его нет, как у их видов
const RINGS = ['[data-lens]:not([data-lens="glyph"]):not([data-lens="sos"])', '[data-lens-btn="main"]', ".sa-look-lens [data-tool-disc]"];

/** Тени объёма для темы: i = 0 — тёмная, 1 — светлая. */
export function depthTok(v, i) {
  if (v === "flat") {
    const hair = i ? "rgba(60,45,25,0.16)" : "rgba(255,255,255,0.12)", tint = "inset 0 0 0 100vmax " + (i ? "rgba(60,45,25,0.06)" : "rgba(255,255,255,0.06)");
    const cin = "inset 0 0 0 1px " + hair;
    return { card: Z, cardP: tint, cin: Z, cout: Z, btn: Z, btnP: "inset 0 0 0 100vmax rgba(0,0,0,0.12)", soft: cin, softP: cin + "," + tint,
      sel: "inset 0 0 0 1.5px " + A(0.75), disc: "inset 0 0 0 1px var(--lk-rim," + hair + ")", discP: cin + "," + tint, discOut: Z,
      segIn: cin, knob: "inset 0 0 0 1px " + A(0.55), swRing: hair, lensBg: A(i ? 0.12 : 0.14), lensS: Z, cellIn: Z, cellOut: Z, rings: true };
  }
  if (v === "glow") {
    const rim = "inset 0 0 0 1px var(--lk-rim," + (i ? "rgba(255,255,255,0.9)" : "rgba(255,255,255,0.08)") + ")";
    const cout = i ? "0 12px 28px -10px " + A(0.3) + ",0 2px 6px " + A(0.12) : "0 14px 30px -12px " + A(0.3) + ",0 2px 8px rgba(0,0,0,0.38)";
    const small = i ? "0 6px 14px -5px " + A(0.32) : "0 6px 14px -5px rgba(0,0,0,0.55)", tiny = i ? "0 2px 5px -1px " + A(0.28) : "0 2px 5px -1px rgba(0,0,0,0.5)";
    return { card: cout, cardP: tiny, cin: Z, cout, btn: i ? "0 10px 22px -6px " + A(0.5) : "0 10px 24px -8px " + A(0.5) + ",0 2px 6px rgba(0,0,0,0.4)", btnP: tiny,
      soft: rim + "," + small, softP: rim + "," + tiny, sel: "inset 0 0 0 1.5px " + A(0.7) + "," + small, disc: rim + "," + small, discP: rim + "," + tiny, discOut: small,
      segIn: i ? "inset 0 1px 3px " + A(0.22) : "inset 0 1px 3px rgba(0,0,0,0.4)", knob: i ? "0 3px 7px " + A(0.25) : "0 3px 7px rgba(0,0,0,0.45)",
      swRing: i ? A(0.3) : "rgba(255,255,255,0.16)", lensBg: A(i ? 0.14 : 0.16), lensS: "0 4px 12px -4px " + A(0.45), cellIn: i ? "0 3px 8px " + A(0.1) : "0 3px 8px rgba(0,0,0,0.35)",
      cellOut: small, rings: true };
  }
  if (v === "keys") {
    const R = relief();
    const insetS = i ? "inset 2px 2px 5px rgba(150,128,96,0.3),inset -2px -2px 5px rgba(255,255,255,0.9)" : "inset 2px 2px 5px rgba(0,0,0,0.55),inset -2px -2px 5px rgba(255,255,255,0.045)";
    const press = i ? "inset 5px 5px 12px rgba(150,128,96,0.55),inset -4px -4px 10px rgba(255,255,255,0.95)" : "inset 5px 5px 12px rgba(0,0,0,0.75),inset -3px -3px 8px rgba(255,255,255,0.05)";
    const dropS = i ? "-2px -2px 5px rgba(255,255,255,0.95),3px 3px 6px rgba(150,128,96,0.32)" : "-2px -2px 5px rgba(255,255,255,0.045),3px 3px 6px rgba(0,0,0,0.5)";
    return { card: RELIEF.shadow[i], cardP: press, cin: Z, cout: RELIEF.shadow[i], btn: R.btnShadow[i], btnP: "inset 2px 3px 7px rgba(0,0,0,0.35),inset -1px -1px 2px rgba(255,255,255,0.18)",
      soft: RELIEF.drop[i], softP: press, sel: RELIEF.inset[i], disc: RELIEF.drop[i], discP: press, discOut: RELIEF.drop[i], segIn: insetS, knob: dropS,
      swRing: i ? "rgba(150,128,96,0.38)" : "rgba(255,255,255,0.09)", lensBg: "transparent", lensS: RELIEF.inset[i], cellIn: RELIEF.inset[i], cellOut: RELIEF.drop[i], noBorder: true };
  }
  if (v === "sticker") {
    const L = BLOT.line[i], off = i ? BLOT.line[1] : "rgba(243,238,230,0.34)", offB = i ? L : "rgba(243,238,230,0.5)", ring = "0 0 0 2px " + L;
    return { card: ring + ",4px 4px 0 2px " + off, cardP: ring + ",1px 1px 0 2px " + off, cin: "inset 0 0 0 2px " + L, cout: "4px 4px 0 0 " + off,
      btn: "inset 0 0 0 2px " + BLOT.line[1] + ",3px 3px 0 0 " + offB, btnP: "inset 0 0 0 2px " + BLOT.line[1] + ",1px 1px 0 0 " + offB,
      soft: "inset 0 0 0 2px " + L + ",3px 3px 0 0 " + off, softP: "inset 0 0 0 2px " + L + ",1px 1px 0 0 " + off, sel: "inset 0 0 0 2px " + L + ",inset 0 0 0 100vmax " + A(i ? 0.28 : 0.26),
      disc: "inset 0 0 0 2px " + L + ",2px 2px 0 0 " + off, discP: "inset 0 0 0 2px " + L + "," + Z, discOut: "2px 2px 0 0 " + off,
      segIn: "inset 0 0 0 2px " + L, knob: "inset 0 0 0 2px " + L, swRing: L, lensBg: A(i ? 0.3 : 0.26), lensS: "inset 0 0 0 2px " + L, cellIn: Z, cellOut: "2px 2px 0 0 " + off,
      cellBorder: "2px solid " + L, tag: "inset 0 0 0 1.5px " + L, ink: L, noBorder: true };
  }
  // бумага: тонкая кромка оттенком палитры и мягкая тень снизу; нажатое — чуть вдавлено
  const edge = i ? "rgba(" + prgb("#8B6A30") + ",0.2)" : "rgba(255,255,255,0.1)", cin = "inset 0 0 0 1px " + edge;
  const cout = i ? "0 10px 22px -10px rgba(60,45,25,0.3),0 2px 5px -2px rgba(60,45,25,0.1)" : "0 12px 24px -10px rgba(0,0,0,0.7),0 2px 5px -2px rgba(0,0,0,0.35)";
  const small = i ? "0 4px 10px -5px rgba(60,45,25,0.32)" : "0 4px 10px -5px rgba(0,0,0,0.65)", sunk = "inset 0 2px 6px " + (i ? "rgba(60,45,25,0.16)" : "rgba(0,0,0,0.42)");
  return { card: cout, cardP: sunk, cin, cout, btn: (i ? "0 8px 16px -8px rgba(60,45,25,0.45)" : "0 8px 18px -8px rgba(0,0,0,0.75)") + ",inset 0 1px 0 rgba(255,255,255,0.2)",
    btnP: "inset 0 2px 5px rgba(0,0,0,0.3)", soft: cin + "," + small, softP: cin + "," + sunk, sel: cin + "," + sunk + ",inset 0 0 0 100vmax " + A(0.08),
    disc: cin + "," + small, discP: cin + "," + sunk, discOut: small, segIn: "inset 0 1px 3px " + (i ? "rgba(60,45,25,0.18)" : "rgba(0,0,0,0.4)") + "," + cin,
    knob: cin + "," + (i ? "0 2px 5px rgba(60,45,25,0.22)" : "0 2px 6px rgba(0,0,0,0.5)"), swRing: edge, lensBg: A(i ? 0.1 : 0.12), lensS: "inset 0 0 0 1px " + A(0.3),
    cellIn: cin, cellOut: cin + "," + small, rings: true };
}

// тени — переменными на <html> (по значению и теме), правила — одни на все значения: так короче в разы
const TOK = ["card", "cardP", "cin", "cout", "btn", "btnP", "soft", "softP", "sel", "disc", "discP", "discOut", "segIn", "knob", "swRing", "lensBg", "lensS", "cellIn", "cellOut"];
const V = (k) => "var(--dk-" + k + ")";
export function depthVars(v) {
  return [0, 1].map((i) => { const T = depthTok(v, i);
    return "html" + (i ? ".sa-light" : ":not(.sa-light)") + ".sa-d-dp-" + v + "{" + TOK.map((k) => "--dk-" + k + ":" + T[k]).join(";") + "}"; }).join("\n");
}
export function depthRules() {
  const X = DET_X, h = "html.sa-d-dp ";
  const sh = (list, val, suf = "") => h + IS(list) + X + suf + "{box-shadow:" + val + "!important}";
  const flag = (f) => DEPTHS.filter((v) => depthTok(v, 0)[f]).map((v) => ".sa-d-dp-" + v);
  const out = [
    sh(CARD_LIKE, V("card")), sh(PANELS, V("card")),
    // билет: вырезы — маской, наружная тень — у подложки
    sh(["[data-now-card]>div:first-of-type"], V("cin")), sh(["[data-now-card]>[data-now-shadow]"], V("cout")),
    sh(BTN_MAIN, V("btn")), sh(BTN_SOFT, V("soft")), sh(BTN_SEL, V("sel")), sh(DISC, V("disc")),
    sh([".sa-look-lens [data-tool-disc]"], V("disc"), "::before"),
    sh([".sa-look-lens [data-sos-disc]"], "inset 0 0 0 1.5px rgba(var(--lk-sos),0.55)," + V("discOut")),
    sh([".sa-look-lens [data-track-chip][data-track-sel] [data-orb-glass]"], "inset 0 0 0 1.5px var(--tc,var(--lk-hi)),0 0 0 3px var(--tc-a," + A(0.2) + ")," + V("discOut")),
    // переключатели: дорожка, выбранный пункт, «вкл/выкл»
    sh(["[data-lens-seg]", "[data-seg-track]"], V("segIn")), sh(['[data-lens-seg] [data-lens-btn="tab"]', "[data-seg-lens]"], V("knob")),
    sh(["[data-lens-switch]"], "inset 0 0 0 1px " + V("swRing") + "," + V("segIn")), sh(['[data-lens-switch="on"]'], V("segIn")),
    sh(["[data-lens-switch]"], V("knob"), ">span"),
    // линза панели вкладок и меню слева: без радужной кромки и блика внутри (иначе вторая рамка), заливка — оттенком
    h + IS(["[data-bar-lens]", "[data-rail-lens]"]) + X + "{background:" + V("lensBg") + "!important;box-shadow:" + V("lensS") + "!important}",
    h + IS(["[data-bar-lens]", "[data-rail-lens]"]) + X + ">*{display:none!important}",
    // календарь «Мой месяц»: пустые дни, смены, сегодня
    sh(["[data-cal-day]:not([data-cal-sh])"], V("cellIn")), sh(["[data-cal-day][data-cal-sh]"], V("cellOut")),
    sh(["[data-cal-day][data-cal-today]"], "inset 0 0 0 2px " + A(0.9) + "," + V("cellOut")),
    // нажатое: карточка-кнопка, кнопки, кружки
    h + CARD_TAP + ":active" + X + "{box-shadow:" + V("cardP") + "!important}",
    h + IS(BTN_MAIN) + ":active" + X + "," + h + NOW_ACTIVE + X + "{box-shadow:" + V("btnP") + "!important}",
    h + IS([...BTN_SOFT, ...BTN_SEL]) + ":active" + X + "{box-shadow:" + V("softP") + "!important}",
    h + IS(DISC) + ":active" + X + "," + h + ":active>[data-chat-disc]" + X + "{box-shadow:" + V("discP") + "!important}",
    h + ".sa-look-lens [data-tools-row]>div:active [data-tool-disc]" + X + "::before{box-shadow:" + V("discP") + "!important}",
  ];
  // у клавиш и наклеек нет кольца вокруг кружков и главной кнопки, рамок у карточек и клеток календаря — как у их видов;
  // у выделенных карточек («hi», «ok») рамка — смысл, она остаётся
  const noRing = DEPTHS.filter((v) => !depthTok(v, 0).rings).map((v) => ".sa-d-dp-" + v), noBorder = flag("noBorder");
  out.push(
    "html:is(" + noRing.join(",") + ") " + IS(RINGS) + X + "::after{border-color:transparent!important}",
    "html:is(" + noBorder.join(",") + ") " + IS([CARDS[0] + ':not([data-lens-card="hi"]):not([data-lens-card="ok"])', ...CARD_LIKE.slice(1), ...PANELS]) + X + "{border-color:transparent!important}",
    "html:is(" + noBorder.join(",") + ") [data-cal-day]" + X + "{border-color:transparent!important}",
  );
  // наклейка: кружок SOS — с плотной обводкой, клетки календаря — чернильной рамкой, метки — штампом наискосок
  for (const i of [0, 1]) {
    const T = depthTok("sticker", i), hs = "html" + (i ? ".sa-light" : ":not(.sa-light)") + ".sa-d-dp-sticker ";
    out.push(
      hs + ".sa-look-lens [data-sos-disc]" + X + "{box-shadow:inset 0 0 0 2px rgba(var(--lk-sos),0.9)," + T.discOut + "!important}",
      hs + "[data-cal-day]" + X + ":not(#sa-d2){border:" + T.cellBorder + "!important}",
      hs + "[data-lens-tag]" + X + "{box-shadow:" + T.tag + "!important;transform:rotate(-2deg)}",
      hs + "[data-lens-switch]" + X + ":not(#sa-d2){box-shadow:inset 0 0 0 2px " + T.swRing + "!important}",
    );
  }
  return out.join("\n");
}

// ── полоски прогресса (data-prog, data-track-bar): облако, желобок, штриховка, стебель — общими цветами ──
export function barCss(v) {
  const X = DET_X, out = [];
  for (const i of [0, 1]) {
    const h = "html" + (i ? ".sa-light" : ":not(.sa-light)") + ".sa-d-br-" + v + " ", P = h + IS(PROG) + X;
    if (v === "cloud") out.push(
      P + "{height:7px!important;border-radius:999px!important;overflow:hidden!important;background:" + (i ? A(0.14) : "rgba(255,255,255,0.12)") + "!important}",
      P + ">*{border-radius:999px!important;background-image:linear-gradient(180deg,rgba(255,255,255,0.5),rgba(255,255,255,0) 70%)!important}");
    if (v === "groove") out.push(
      P + "{height:10px!important;padding:2px!important;box-sizing:border-box!important;border-radius:999px!important;overflow:hidden!important;background:" +
        (i ? "rgba(255,255,255,0.55)" : "rgba(0,0,0,0.28)") + "!important;box-shadow:" + RELIEF.inset[i] + "!important}",
      P + ">*{border-radius:999px!important;box-shadow:inset 1px 1px 1px rgba(255,255,255,0.45),inset -1px -1px 2px rgba(0,0,0,0.28)!important}");
    if (v === "hatch") out.push(
      P + "{height:11px!important;padding:2px!important;box-sizing:border-box!important;border-radius:10px 6px 9px 7px / 7px 10px 6px 9px!important;overflow:hidden!important;" +
        "background:transparent!important;box-shadow:inset 0 0 0 2px " + BLOT.line[i] + "!important}",
      P + ">*{border-radius:6px 3px 5px 3px!important;background-image:repeating-linear-gradient(-45deg,rgba(25,22,43,0.3) 0 2px,rgba(25,22,43,0) 2px 5px)!important}");
    if (v === "stem") out.push(
      P + "{height:3px!important;border-radius:2px!important;overflow:visible!important;margin-right:9px;background:" + (i ? A(0.18) : "rgba(255,255,255,0.16)") + "!important}",
      P + ">*{position:relative;border-radius:2px!important;min-width:2px}",
      P + ">*::after{content:\"\";position:absolute;right:-8px;top:50%;width:10px;height:7px;margin-top:-5px;background:inherit;border-radius:0 100% 0 100%;" +
        "transform:rotate(-18deg);transform-origin:0 100%}");
  }
  return out.join("\n");
}

export const DETAIL_CSS = "/* ── v265: детали вида ── */\n" + DEPTHS.map((v) => depthVars(v)).join("\n") + "\n" + depthRules() + "\n" + BARS.map((v) => barCss(v)).join("\n");
