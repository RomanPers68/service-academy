// ── v262 (Доп. 588): характер новых видов. Владелец: «Как мы можем улучшить и сделать красивее добавленные экраны?» —
// из предложенного «Да, начнем😉»: первые три пункта.
// 1) Нажатие в характере вида. «Рельеф» и «Мох» — кнопка, кружок и карточка под пальцем вдавливаются (тень уходит внутрь);
//    «Пастель» — мягко сжимается и пружинит обратно; «Клякса» — сплющивается и пружинит. Без затемнения (opacity) общих
//    правил .sa-btn и .sa-card. Задержка нажатия 70 мс — как везде (прокрутка отменяет нажатие раньше, чем оно проявится).
//    В «Спокойном режиме» (html.sa-calm) переходов нет: нажатое состояние — сразу, без пружины.
// 2) Переключатели (data-lens-seg: «Коктейли / Вина / Крепкое», «месяц / списком», «Тёмная / Светлая / Авто»…) и
//    «вкл/выкл» (data-lens-switch). «Рельеф», «Мох»: вдавленная дорожка, выбранный пункт — выпуклая плашка; «Клякса»:
//    обведённая дорожка, выбранный залит чернилами; «Пастель»: мягкая дорожка, выбранный — белая (ночью синяя) плашка.
// 3) «Разминка» и «У стола» (.tb-table) и «Живой диалог» (.sa-dlg.dc): карточка вопроса, ответы, кружки шапки и «Дальше» —
//    из вида; верный и неверный ответ — кольцом зелёного и красного (в «Рельефе» и «Мхе» ещё и вдавлены).
// 4) По снимкам владельца, пока шли макеты: «выключенные не видно контура» — у «вкл/выкл» тонкий контур; «в графике нижние
//    кнопки просвечиваются» — разделы графика и другие полупрозрачные плашки плотные, цвета карточки вида.
// Правила с тремя :not(#…) — сильнее правил «Линзы», видов (v258–v259) и правок v260. Группы — через :is().
import { pcolor, prgb } from "../lib/palette.js";
import { pastel, relief, BLOT, blot, MOSS } from "../lib/materials.js";

export const FEEL_X = ":not(#sa-f1):not(#sa-f2):not(#sa-f3)";   // три :not(#…) — сильнее любых правил видов (у тех не больше двух)
export const FEEL_LOOKS = ["pastel", "relief", "blot", "moss"];

// словарь вида: [тёмная, светлая] → значения одной темы
function words(kind, i) {
  const ok = i ? "#3E9A6A" : "#5DBB8A", bad = i ? "#C9594A" : "#E07878";
  if (kind === "relief" || kind === "moss") {
    const R = kind === "relief" ? relief() : MOSS;
    const insetS = kind === "relief"
      ? ["inset 2px 2px 5px rgba(0,0,0,0.55),inset -2px -2px 5px rgba(255,255,255,0.045)", "inset 2px 2px 5px rgba(150,128,96,0.3),inset -2px -2px 5px rgba(255,255,255,0.9)"]
      : ["inset 2px 2px 5px rgba(0,0,0,0.45),inset -2px -2px 5px rgba(255,255,255,0.04)", "inset 2px 2px 5px rgba(86,98,78,0.2),inset -2px -2px 5px rgba(255,255,255,0.95)"];
    const dropS = kind === "relief"
      ? ["-2px -2px 5px rgba(255,255,255,0.045),3px 3px 6px rgba(0,0,0,0.5)", "-2px -2px 5px rgba(255,255,255,0.95),3px 3px 6px rgba(150,128,96,0.32)"]
      : ["-2px -2px 5px rgba(255,255,255,0.04),3px 3px 7px rgba(0,0,0,0.45)", "-2px -2px 5px rgba(255,255,255,0.95),3px 3px 6px rgba(86,98,78,0.2)"];
    // нажатое — глубже, чем вдавленное в покое (R.inset): под пальцем должно быть видно, что кнопка ушла внутрь
    const press = kind === "relief"
      ? ["inset 5px 5px 12px rgba(0,0,0,0.75),inset -3px -3px 8px rgba(255,255,255,0.05)", "inset 5px 5px 12px rgba(150,128,96,0.55),inset -4px -4px 10px rgba(255,255,255,0.95)"]
      : ["inset 5px 5px 12px rgba(0,0,0,0.65),inset -3px -3px 8px rgba(255,255,255,0.045)", "inset 5px 5px 12px rgba(86,98,78,0.4),inset -4px -4px 10px rgba(255,255,255,0.95)"];
    const swRing = kind === "relief" ? ["rgba(255,255,255,0.09)", "rgba(150,128,96,0.38)"] : ["rgba(233,226,208,0.13)", "rgba(86,98,78,0.32)"];
    return { feel: "press", card: R.card[i], solid: R.card[i], swRing: swRing[i], disc: R.disc[i], raise: R.drop[i], raiseCard: R.shadow[i], press: press[i], insetS: insetS[i], dropS: dropS[i],
      track: R.card[i], knob: R.disc[i], knobInk: kind === "relief" ? (i ? pcolor("#5C4619") : pcolor("#E8C983")) : (i ? "#2F5E40" : "#C9D8BE"),
      btn: R.btn[i], btnInk: R.btnInk[i], btnShadow: R.btnShadow[i], btnPress: "inset 2px 3px 7px rgba(0,0,0,0.35),inset -1px -1px 2px rgba(255,255,255,0.18)",
      swOn: R.btn[i], ok, bad };
  }
  if (kind === "blot") {
    const B = blot();
    return { feel: "squash", card: B.card[i], solid: B.card[i], swRing: BLOT.line[i], disc: B.disc[i], raise: B.ring[i], raiseCard: B.shadow[i], press: B.ring[i], insetS: B.ring[i], dropS: B.ring[i],
      track: B.card[i], knob: B.fill[i], knobInk: B.fillInk[i], btn: B.btn[i], btnInk: B.btnInk[i], btnShadow: "inset 0 0 0 2px " + BLOT.line[1], btnPress: "inset 0 0 0 2px " + BLOT.line[1],
      swOn: B.fill[i], line: BLOT.line[i], ok, bad };
  }
  const P = pastel(), r = prgb("#AC853C");
  const ring = "inset 0 0 0 1px var(--lk-rim),inset 0 1.5px 0 var(--lk-hl),";
  const dropS = ["0 3px 7px rgba(4,9,22,0.42)", "0 3px 7px rgba(201,124,108,0.2),0 1px 2px rgba(201,124,108,0.12)"];
  const solid = i ? "#FFFFFF" : "#28406A";
  return { feel: "spring", card: P.card[i], solid, swRing: i ? "rgba(" + r + ",0.32)" : "rgba(160,190,240,0.26)", disc: P.disc[i], raise: ring + P.drop[i], raiseCard: P.shadow[i], press: ring + P.drop[i],
    insetS: i ? "inset 0 1px 3px rgba(" + r + ",0.2)" : "inset 0 1px 3px rgba(0,0,0,0.35)", dropS: dropS[i],
    // дорожка плотная (над картинкой полупрозрачная просвечивала): оттенок поверх цвета карточки
    track: i ? "linear-gradient(rgba(" + r + ",0.1),rgba(" + r + ",0.1))," + solid : "linear-gradient(rgba(0,0,0,0.22),rgba(0,0,0,0.22))," + solid,
    knob: i ? "#FFFFFF" : "#3A5888", knobInk: i ? pcolor("#7A5D2A") : "#FFFFFF",
    btn: P.btn[i], btnInk: P.btnInk[i], btnShadow: P.btnShadow[i], btnPress: P.btnShadow[i], swOn: P.btn[i], ok, bad };
}

// что нажимается
export const MAIN = ['[data-lens-btn="main"]', ".tb-table .tb-main:not(:disabled)", ".sa-dlg.dc .dc-next"];
export const SOFT = ['[data-lens-btn="soft"]', '[data-lens-btn="tab"]', ".tb-table .tb-myth button:not(:disabled)", ".tb-table .tb-chip2", ".tb-table .tb-actc",
  ".sa-dlg.dc .dc-opt", ".sa-dlg.dc .dc-chip", ".sa-dlg.dc .dc-again"];
export const DISCS = ['[data-lens="disc"]', '[data-lens="back"]', '[data-lens="person"]', '[data-lens="mic"]', '[data-lens="avatar"]', ".tb-table .tb-x", ".tb-table .tb-tool",
  ".sa-dlg.dc .dc-back", ".sa-dlg.dc .dc-tool", ".sa-dlg.dc .dc-down"];
// варианты ответа (data-lens-opt) — сами кнопки: сжимаются, как мягкие кнопки
export const OPTS = ["[data-lens-opt]"];
// v264 (Доп. 590), владелец (видео, «Клякса»): «когда нажимаю на вкладку идет анимация нажатия, и из-за этого я не
// могу свайпать в стороны темы». Нажатие сдвигало карточку-обёртку (transform с !important): в «Стилях» лента плиток
// лежит в карточке, и iPhone обрывает прокрутку вбок, когда двигается то, что её держит; карточки колод, которые
// ведёт палец, сдвигались поверх его движения. Теперь карточка нажимается, только если она сама кнопка (role="button"
// или <button>) и в ней нет кнопок, полей и лент; сдвиг — без !important (палец и анимации компонента сильнее).
// :has() — в новых телефонах; где его нет, правило не применяется (карточка просто не нажимается)
export const CARD_TAP = ':is(.sa-card,[data-lens-card],[data-lens-edge],.sa-look-lens [data-tile]):is([role="button"],button)' +
  ':not(:has(button,a,input,select,textarea,[role="button"],[role="radio"],[role="switch"],.sa-hscroll)):not(.sa-hscroll *)';

// группа селекторов одной строкой: :is() берёт силу самого сильного из списка (как и нужно: все — не слабее «Линзы»)
const IS = (list) => ":is(" + list.join(",") + ")";
// v264: внутри ленты с прокруткой вбок (sa-hscroll: плитки стилей, чипы, ряд инструментов) — без сдвига и сжатия: лента
// должна листаться, под пальцем ничего не двигается (нажатие видно цветом и тенью)
export const NS = ":not(.sa-hscroll *)";
const PRESSABLE = IS([...MAIN, ...SOFT, ...DISCS, ...OPTS]);
const TOUCH_KIDS = IS(["[data-chat-disc]", ".sa-look-lens [data-tool-disc]", "[data-now-lens]"]);
// «Начать» в билете: нажат билет, но не его строки («Опаздываю?», «Дальше:» — у них свои действия). :has() — в новых
// телефонах; где его нет, вторая половина списка отбрасывается (:is() прощает), остаётся нажатие по корешку билета
export const NOW_ACTIVE = ":is([data-now-stub]:active [data-now-lens],[data-now-card]:active:not(:has([data-now-row]:active,[data-now-later]:active)) [data-now-lens])";
const KID_ACTIVE = IS([":active>[data-chat-disc]", ".sa-look-lens [data-tools-row]>div:active [data-tool-disc]", NOW_ACTIVE]);

// v265 (Доп. 591): детали вида (lib/details.js). Нажатие — своей осью: у вида его правила действуют, пока нажатие «как у
// вида» (на <html> нет sa-d-pr), и те же правила — у любого вида, где выбрано это нажатие (sa-d-pr-<значение>). Тени
// нажатого — осью «Объём» (sa-d-dp): выбран другой объём — родные тени нажатого выключены, свои — ui/look-details.js
export const PRESS_OF = { pastel: "spring", relief: "press", blot: "stamp" };   // «Мох» нажимается как «Рельеф»: класс — у него
/** Начало правила оси: вид, пока ось не выбрана, или выбранное значение ("" — только вид). */
export const axisScope = (kind, ax, val, pre = "html") => pre + (val ? ":is(.sa-lk-" + kind + ":not(.sa-d-" + ax + "),.sa-d-" + ax + "-" + val + ")" : ".sa-lk-" + kind + ":not(.sa-d-" + ax + ")");

export function feelCss(kind) {
  const X = FEEL_X, out = [];
  const W0 = words(kind, 0), springy = W0.feel !== "press";
  const hk = axisScope(kind, "pr", PRESS_OF[kind]), hm = axisScope(kind, "pr", PRESS_OF[kind], "html:not(.sa-calm)");
  // ── 1. нажатие: переходы (без «Спокойного режима»), без затемнения; сжатие — общее для обеих тем ──
  out.push(
    hm + " " + PRESSABLE + X + "," + hm + " " + TOUCH_KIDS + X + "{transition:transform " + (springy ? ".42s cubic-bezier(.34,1.56,.64,1)" : ".16s ease") + ",box-shadow .16s ease!important}",
    hm + " " + PRESSABLE + ":active" + X + "," + hm + " " + KID_ACTIVE + X + "{transition:transform .1s ease 70ms,box-shadow .1s ease 70ms!important}",
    hk + " " + IS([...MAIN, ...SOFT, ...OPTS, ".sa-card"]) + ":active" + X + "{opacity:1!important}",
    // карточка-кнопка: переходы без !important — у карточек, которые ведёт палец, свои
    hm + " " + CARD_TAP + X + "{transition:transform " + (springy ? ".42s cubic-bezier(.34,1.56,.64,1)" : ".16s ease") + ",box-shadow .16s ease}",
    hm + " " + CARD_TAP + ":active" + X + "{transition:transform .1s ease 70ms,box-shadow .1s ease 70ms}",
  );
  if (W0.feel === "press") out.push(
    hk + " " + IS(MAIN) + ":active" + X + NS + "{transform:scale(.975)!important}",
    hk + " " + IS(SOFT) + ":active" + X + NS + "{transform:scale(.975)!important}",
    hk + " " + IS(DISCS) + ":active" + X + NS + "," + hk + " :active>[data-chat-disc]" + X + NS + "{transform:scale(.95)!important}",
    hk + " " + IS(OPTS) + ":active" + X + NS + "{transform:scale(.985)!important}",
    hk + " " + CARD_TAP + ":active" + X + "{transform:scale(.985)}",
    hk + " " + NOW_ACTIVE + X + "{transform:scale(.94)!important}",
  );
  if (W0.feel === "spring") out.push(
    hk + " " + IS([...MAIN, ...SOFT, ...DISCS]) + ":active" + X + NS + "," + hk + " :active>[data-chat-disc]" + X + NS + "{transform:scale(.94)!important}",
    hk + " " + IS(OPTS) + ":active" + X + NS + "{transform:scale(.975)!important}",
    hk + " " + CARD_TAP + ":active" + X + "{transform:scale(.975)}",
    hk + " .sa-look-lens [data-tools-row]>div:active [data-tool-disc]" + X + NS + "," + hk + " " + NOW_ACTIVE + X + "{transform:scale(.9)!important}",
  );
  if (W0.feel === "squash") out.push(
    hk + " " + IS([...MAIN, ...SOFT]) + ":active" + X + NS + "{transform:scale(1.03,.9)!important}",
    hk + " " + IS(DISCS) + ":active" + X + NS + "," + hk + " " + KID_ACTIVE + X + NS + "{transform:scale(1.1,.86)!important}",
    hk + " " + IS(OPTS) + ":active" + X + NS + "{transform:translateY(2px)!important}",
    // карточка-кнопка «Кляксы» уходит в свою сдвинутую тень, как штамп (тень — ui/look-shape.js)
    hk + " " + CARD_TAP + ":active" + X + "{transform:translate(4px,4px)}",
  );
  for (const i of [0, 1]) {
    const W = words(kind, i), h = "html" + (i ? ".sa-light" : "") + ".sa-lk-" + kind, hd = h + ":not(.sa-d-dp)";   // v265: hd — тени, пока объём как у вида
    const all = (list, suf = "") => h + " " + (list.length > 1 ? IS(list) : list[0]) + X + suf;
    // ── 2. переключатели ──
    out.push(
      all(["[data-lens-seg]"]) + "{background:" + W.track + "!important;border-color:transparent!important;box-shadow:" + W.insetS + "!important}",
      all(['[data-lens-seg=""]'], "::after") + "{border-color:transparent!important}",
      all(['[data-lens-seg] [data-lens-btn="tab"]']) + "{background:" + W.knob + "!important;color:" + W.knobInk + "!important;box-shadow:" + (W.feel === "squash" ? "none" : W.dropS) + "!important}",
      all(['[data-lens-seg] [data-lens-btn="tab"]'], " *") + "{color:inherit!important}",
      // выбранная плашка вне дорожки («Только избранное» и т. п.): «Рельеф», «Мох» — вдавлена, «Клякса» — залита, «Пастель» — выпуклая
      all(['[data-lens-btn="tab"]:not([data-lens-seg] *)']) + "{background:" + (W.feel === "press" ? W.card : W.knob) + "!important;color:" + W.knobInk + "!important;box-shadow:" +
        (W.feel === "press" ? W.insetS : W.feel === "squash" ? "none" : W.dropS) + "!important}",
      // выключенный «вкл/выкл» — с тонким контуром: без него дорожка в цвет карточки пропадала (владелец: «выключенные не видно контура»)
      all(["[data-lens-switch]"]) + "{background:" + W.track + "!important;box-shadow:inset 0 0 0 " + (W.feel === "squash" ? 2 : 1) + "px " + W.swRing + (W.feel === "squash" ? "" : "," + W.insetS) + "!important}",
      all(['[data-lens-switch="on"]']) + "{background:" + W.swOn + "!important;box-shadow:" + (W.feel === "squash" ? "none" : W.insetS) + "!important}",
      all(["[data-lens-switch]"], ">span") + "{background:" + (W.feel === "squash" ? W.card : W.disc) + "!important;box-shadow:" + (W.feel === "squash" ? W.raise : W.dropS) + "!important}",
    );
    // ── 3. «Разминка», «У стола», «Живой диалог» ──
    const DLG_DISCS = [".tb-table .tb-x", ".tb-table .tb-av", ".tb-table .tb-tool", ".sa-dlg.dc .dc-back", ".sa-dlg.dc .dc-tool", ".sa-dlg.dc .dc-down"];
    out.push(
      all([".tb-table .tb-claim", ".sa-dlg.dc .dc-intro", ".sa-dlg.dc .dc-load"]) + "{background:" + W.card + "!important;border-color:transparent!important;box-shadow:" + W.raiseCard + "!important}",
      all([".tb-table .tb-myth button:not(.right):not(.wrong)", ".tb-table .tb-chip2", ".tb-table .tb-actc", ".sa-dlg.dc .dc-opt:not(.pick)", ".sa-dlg.dc .dc-chip", ".sa-dlg.dc .dc-again", '[data-lens-opt=""]']) +
        "{background:" + W.card + "!important;border-color:transparent!important;box-shadow:" + W.raise + "!important}",
      all([".tb-table .tb-myth button.right", '[data-lens-opt="ok"]']) + "{background:linear-gradient(rgba(62,154,106,0.1),rgba(62,154,106,0.1))," + W.card + "!important;border-color:transparent!important;box-shadow:" +
        (W.feel === "press" ? W.insetS + "," : "") + "inset 0 0 0 2px " + W.ok + "!important}",
      all([".tb-table .tb-myth button.wrong", '[data-lens-opt="bad"]']) + "{background:linear-gradient(rgba(201,89,74,0.1),rgba(201,89,74,0.1))," + W.card + "!important;border-color:transparent!important;box-shadow:" +
        (W.feel === "press" ? W.insetS + "," : "") + "inset 0 0 0 2px " + W.bad + "!important}",
      all([".sa-dlg.dc .dc-opt.pick"]) + "{background:" + (W.feel === "press" ? W.card : W.knob) + "!important;color:" + W.knobInk + "!important;border-color:transparent!important;box-shadow:" +
        (W.feel === "press" ? W.insetS : W.feel === "squash" ? "none" : W.dropS) + "!important}",
      all(DLG_DISCS) + "{background:" + W.disc + "!important;border-color:transparent!important;box-shadow:" + W.raise + "!important}",
      all(DLG_DISCS, "::after") + "{border-color:transparent!important}",
      all([".tb-table .tb-tool.on", ".sa-dlg.dc .dc-tool.on"]) + "{box-shadow:" + (W.feel === "press" ? W.insetS : W.raise) + "!important}",
      all([".tb-table .tb-main:not(:disabled)", ".sa-dlg.dc .dc-next"]) + "{background:" + W.btn + "!important;color:" + W.btnInk + "!important;border-color:transparent!important;box-shadow:" + W.btnShadow + "!important}",
      all([".tb-table .tb-main:not(:disabled)", ".sa-dlg.dc .dc-next"], "::after") + "{border-color:transparent!important}",
    );
    // ── 4. плашки, которые просвечивали картинку (владелец: «в графике нижние кнопки просвечиваются и по сути не видно
    // текста»): разделы графика, строки списков, «Главная награда», сообщения отчётов, «Выйти с этого устройства» и
    // помеченные data-feel-solid — плотные, цвета карточки вида; разделы — ещё и с тенью или обводкой вида ──
    out.push(
      all([".sa-schedsec", ".sa-schedemp", ".sa-schedrow"]) + "{background:" + W.solid + "!important;border-color:transparent!important;box-shadow:" + W.raiseCard + "!important}",
      all([".sa-schedrow.off"], ">*") + "{opacity:.62}",
      all(["[data-ms-hero]", "[data-feel-solid]", '[data-lens-btn="danger"]']) + "{background-color:" + W.solid + "!important}",
      all([".rp-msg"]) + "{background:linear-gradient(rgba(" + prgb("#C8A050") + ",0.12),rgba(" + prgb("#C8A050") + ",0.12))," + W.solid + "!important}",   // оттенок — в цвет палитры
      all([".rp-msg.bad"]) + "{background:linear-gradient(rgba(192,98,75,0.16),rgba(192,98,75,0.16))," + W.solid + "!important}",
      // переключатель с бегущей линзой (ui/widgets.jsx LiquidSegment: «Открытие / Предсмена / Закрытие», «Вся сеть / Люди»…) —
      // как остальные переключатели вида: дорожка плотная, линза — выбранная плашка
      all(["[data-seg-track]"]) + "{background:" + W.track + "!important;box-shadow:" + W.insetS + "!important}",
      all(["[data-seg-lens]"]) + "{background:" + W.knob + "!important;box-shadow:" + (W.feel === "squash" ? "none" : W.dropS) + "!important}",
      all(["[data-seg-lens]"], ">*") + "{display:none!important}",
      all(["[data-seg-track] [data-seg-on]"]) + "{color:" + W.knobInk + "!important}",
    );
    // нажатое — тенью внутрь («Рельеф», «Мох»); у «Кляксы» обводка карточки при нажатии не пропадает. Последними: сила
    // у них та же, что у правил ответов выше, — побеждает порядок
    if (W.feel === "press") out.push(
      hd + " " + IS(MAIN) + ":active" + X + "," + hd + " " + NOW_ACTIVE + X + "{box-shadow:" + W.btnPress + "!important}",
      hd + " " + IS([...SOFT, ...DISCS, ...OPTS]) + ":active" + X + "," + hd + " :active>[data-chat-disc]" + X + "," + hd + " .sa-look-lens [data-track-chip]:active" + X + " [data-orb-glass]{box-shadow:" + W.press + "!important}",
      hd + " " + CARD_TAP + ":active" + X + "{box-shadow:" + W.press + "!important}",   // отдельным правилом: в нём :has()
      hd + " .sa-look-lens [data-tools-row]>div:active [data-tool-disc]" + X + "::before{box-shadow:" + W.insetS + "!important}",
    );
    // «Клякса»: обводка карточек при нажатии не пропадает (общее правило .sa-card:active снимает тень) — у карточек-кнопок
    // тень нажатого задаёт ui/look-shape.js, у прочих .sa-card остаётся их обводка
    if (W.feel === "squash") out.push(hd + " .sa-card:active" + X + "{box-shadow:" + W.raiseCard + "!important}");
  }
  return out.join("\n");
}
export const FEEL_CSS = "/* ── v262: характер видов ── */\n" + FEEL_LOOKS.map((k) => feelCss(k)).join("\n");
