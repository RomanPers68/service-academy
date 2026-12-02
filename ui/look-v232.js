// ui/look-v232.js — v232 (Доп. 558): подписи крупнее на главной, «Смене», «Команде» и «Я».
// Разбор 01.12: на главной три четверти надписей мельче 13 px (11–12,9), во «Я» — 29 из 46. Телефон читают на ходу, в
// полутёмном зале и на улице: мелкое серое на тёмном читается хуже всего. Владелец: «Обучение, визуал, техника. Все три
// подходят» (предложение: «подписи и пояснения поднять до 13»).
// Как: размеры в приложении пишутся прямо в style (fontSize: 11 → «font-size: 11px»). Правила ниже поднимают мелкие
// размеры (до 13 px; счётчики и дни недели — на пиксель) только на четырёх экранах-вкладках (App ставит <html data-sa-screen>), только внутри экрана (.sa-tabpad:
// нижнее меню не меняется от вкладки к вкладке) и не трогают значки-счётчики в кружках, где места ровно под число.
// !important нужен: правило перекрывает размер, вписанный в style. Отдельный тег <style> (ensureLookV232Css), как v146.
// «Для чтения» не меняется: там свои размеры, крупнее (13,5 и выше), правила их не задевают.

export const V232_SCREENS = ["roleSelect", "shift", "teamHub", "me"];
// было → стало
export const V232_SIZES = [["10px", "11px"], ["10.5px", "11.5px"], ["11px", "13px"], ["11.5px", "13px"], ["12px", "13px"], ["12.5px", "13px"]];
// где число стоит в кружке своего размера: счётчики, стоп-лист на «Меню», процент трека, SOS, печати и бейджи
export const V232_KEEP = ["[data-stop-badge]", "[data-track-pct]", "[data-hub-badge]", "[data-badge]", "[data-sos-disc] *", "[data-tool-label]",
  "[data-step-dots] *", "[data-pulse-leader]",
  // плитка «Мой график» на главной: «День · 12:00–20:00» должно оставаться одной строкой
  "[data-when]", "[data-when] *",
  // v233 (Доп. 559): «Пульс недели» у владельца — одна строка (v159); в «Для чтения» на 13 px она переносилась на две
  "[data-pulse]", "[data-pulse] *"];

export function look232Css(screens = V232_SCREENS, sizes = V232_SIZES, keep = V232_KEEP) {
  const not = keep.map((k) => ":not(" + k + ")").join("");
  return sizes.map(([from, to]) => screens.map((s) => `html[data-sa-screen="${s}"] .sa-tabpad [style*="font-size: ${from}"]${not}`).join(",\n")
    + `{font-size:${to}!important}`).join("\n");
}

export const LOOK_V232_CSS = `/* ── v232 (Доп. 558): подписи от 13 px на вкладках «Учусь», «Смена», «Команда», «Я» ── */
${look232Css()}`;

/** Поставить правила один раз (тег sa-look-v232-css). */
export function ensureLookV232Css() {
  if (typeof document === "undefined") return;
  if (document.getElementById && document.getElementById("sa-look-v232-css")) return;
  const st = document.createElement("style"); st.id = "sa-look-v232-css"; st.textContent = LOOK_V232_CSS; document.head.appendChild(st);
}
