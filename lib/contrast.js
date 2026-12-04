// lib/contrast.js — v248 (Доп. 574): контраст — обычный (как было) или высокий.
// Владелец выбрал из предложенного: «Контраст. Режим поярче для светлого зала или террасы, где текст и линии чётче» —
// «Ну и продолжаем остальное😉 Имею ввиду v248».
// Как работает. Цвета в приложении заданы в тысячах мест, поэтому контраст поднимается на всю страницу разом: класс
// sa-hc на <html> и правило HC_CSS — фильтр contrast(1.2) (светлое светлее, тёмное темнее, линии и рамки чётче) и
// чуть толще буквы (обводка 0,25 px цветом самого текста). У текста с прозрачной заливкой (золотые надписи) обводка
// тоже прозрачная. Фильтр на <html>: окна поверх (fixed) остаются на месте, стекло (backdrop-filter) работает.
// Меняется сразу, без перезапуска. Заставка index.html ставит класс сама, до приложения.

export const CONTRAST_KEY = "sa_contrast";
export const CONTRAST_EVENT = "sa:contrast";
export const CONTRASTS = ["normal", "high"];
export const CONTRAST_NAMES = { normal: "Обычный", high: "Высокий" };
export const HC_CLASS = "sa-hc";
export const HC_K = 1.2;   // во сколько раз контраст выше
export const HC_CSS = "html.sa-hc{filter:contrast(" + HC_K + ")}html.sa-hc body{-webkit-text-stroke:0.25px currentColor}";
const CSS_ID = "sa-hc-css";

const read = (k) => { try { return typeof localStorage !== "undefined" ? localStorage.getItem(k) : null; } catch (e) { return null; } };
const valid = (v) => (CONTRASTS.includes(v) ? v : "normal");
let HC = valid(read(CONTRAST_KEY));

/** Контраст сейчас. */
export const contrastNow = () => HC;
export function contrastChoice(get = read) { return valid(get(CONTRAST_KEY)); }

/** Примерка и значки стилей: фильтр для образца с контрастом want, когда у всей страницы стоит now. Фильтр страницы
 *  ложится и на образец, поэтому при высоком сейчас обычный образец получает обратный (1 / 1,2) — выходит как без него. */
export function hcFilter(want, now = HC) {
  const w = valid(want), n = valid(now);
  if (w === n) return undefined;
  return w === "high" ? "contrast(" + HC_K + ")" : "contrast(" + Math.round(1000 / HC_K) / 1000 + ")";
}

/** Цвет «#RRGGBB» таким, каким его покажет фильтр высокого контраста: для Telegram (шапка, фон, нижняя полоса), его
 *  цвета фильтр страницы не трогает, и без этого у шапки был бы шов. Обычный контраст или не #RRGGBB — как есть. */
export function hcColor(hex, v = HC) {
  const m = /^#([0-9A-Fa-f]{6})$/.exec(hex || "");
  if (valid(v) !== "high" || !m) return hex;
  const n = parseInt(m[1], 16);
  const ch = (c) => Math.max(0, Math.min(255, Math.round(((c / 255 - 0.5) * HC_K + 0.5) * 255))).toString(16).padStart(2, "0");
  return ("#" + ch(n >> 16) + ch((n >> 8) & 255) + ch(n & 255)).toUpperCase();
}

/** Поставить на страницу: правило (один раз) и класс на <html>. */
export function applyContrast(v = HC) {
  try {
    if (typeof document === "undefined") return;
    const on = valid(v) === "high";
    if (on && !document.getElementById(CSS_ID)) {
      const st = document.createElement("style");
      st.id = CSS_ID; st.textContent = HC_CSS;
      document.head.appendChild(st);
    }
    document.documentElement.classList.toggle(HC_CLASS, on);
  } catch (e) {}
}

/** Сохранить (обычный — ключ убирается, как было), поставить и сказать экранам. */
export function setContrast(v) {
  HC = valid(v);
  try { if (HC === "normal") localStorage.removeItem(CONTRAST_KEY); else localStorage.setItem(CONTRAST_KEY, HC); } catch (e) {}
  applyContrast(HC);
  try { if (typeof window !== "undefined" && window.dispatchEvent) window.dispatchEvent(new Event(CONTRAST_EVENT)); } catch (e) {}
  return HC;
}
/** Только для проверок. */
export function contrastForTest(v) { HC = valid(v); }

applyContrast(HC);
