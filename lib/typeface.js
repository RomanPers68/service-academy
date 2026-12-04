// lib/typeface.js — v248 (Доп. 574): шрифт приложения — с засечками (как было) или без засечек.
// Владелец выбрал из предложенного: «Шрифт. Сейчас везде с засечками. Вариант без засечек, современный и строгий, сильно
// меняет характер приложения» — «Ну и продолжаем остальное😉 Имею ввиду v248».
// Как работает. Приложение пишет шрифтами «Georgia» (текст) и «Piazzolla» (заголовки и цифры) — это сотни мест в коде.
// Их не трогаем: без засечек — те же имена, но на других файлах. В конец <head> встаёт <style id="sa-font-sans"> с
// @font-face «Georgia» и «Piazzolla» на Fira Sans (Mozilla, OFL — /assets/fonts/Fira-Sans-OFL.txt). Для каждого знака
// браузер берёт последнее объявленное правило, в диапазон которого знак входит, поэтому наши побеждают и Georgia в
// iPhone, и PT Serif с нашего сервера (index.html). Знаки вне диапазона (галочки, звёзды) — как были.
// Fira Sans по ширине как PT Serif (≈ 1 %): строки переносятся там же. Полужирный — SemiBold (600, объявлен как 700):
// жирный Fira Sans для кнопок тяжёл. Файлы — только кириллица, латиница и нужные знаки (₽, №, стрелки), ~35 КБ каждый.
// Меняется сразу, без перезапуска: правило вставили или убрали — браузер перерисовал текст. Заставка index.html ставит
// правило сама, до приложения: текст там тот же (tests/v248.test.js сверяет).
// Примерка во «Внешнем виде» показывает шрифт черновика, какой бы ни стоял сейчас: у неё свои имена «SA Sans» и
// «SA Serif» (PREVIEW_FACES) — их правила всегда на месте, а файлы качаются, только когда шрифт виден.

export const FONT_KEY = "sa_font";
export const FONT_EVENT = "sa:font";
export const FONTS = ["serif", "sans"];
export const FONT_NAMES = { serif: "С засечками", sans: "Без засечек" };
export const SANS_ID = "sa-font-sans", SANS_CLASS = "sa-sans";
const PV_ID = "sa-font-pv";

const read = (k) => { try { return typeof localStorage !== "undefined" ? localStorage.getItem(k) : null; } catch (e) { return null; } };
const valid = (v) => (FONTS.includes(v) ? v : "serif");
let FONT = valid(read(FONT_KEY));

/** Шрифт сейчас. */
export const fontNow = () => FONT;
export function fontChoice(get = read) { return valid(get(FONT_KEY)); }

// диапазон Fira Sans: кириллица и латиница PT Serif (index.html) и ещё ₽, стрелки, ≈ ≤ ≥
export const SANS_RANGE = "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0301,U+0304,U+0308,U+0329,U+0400-045F,U+0490-0491," +
  "U+04B0-04B1,U+2000-206F,U+20AC,U+20BD,U+2116,U+2122,U+2190-2193,U+2212,U+2215,U+2248,U+2264-2265,U+FEFF,U+FFFD";
const FIRA = (w, s) => "url(/assets/fonts/fira-sans-" + w + "-" + s + ".woff2) format(\"woff2\")";
const face = (fam, style, weight, file) => "@font-face{font-family:\"" + fam + "\";font-style:" + style + ";font-weight:" + weight +
  ";font-display:swap;src:" + file + ";unicode-range:" + SANS_RANGE + "}";

/** Правила «без засечек»: Georgia (обычный, курсив, полужирный, полужирный курсив) и Piazzolla (полужирный и курсив). */
export function sansFaces() {
  return [
    face("Georgia", "normal", 400, FIRA(400, "normal")),
    face("Georgia", "italic", 400, FIRA(400, "italic")),
    face("Georgia", "normal", 700, FIRA(600, "normal")),
    face("Georgia", "italic", 700, FIRA(600, "italic")),
    face("Piazzolla", "normal", 700, FIRA(600, "normal")),
    face("Piazzolla", "italic", 700, FIRA(600, "italic")),
  ].join("");
}

// примерка: «SA Sans» — Fira Sans, «SA Serif» — своя Georgia, где она есть, иначе PT Serif (как index.html)
const CYR = "U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116";
const LAT = "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD";
const PT = (part, w, s) => "url(/assets/fonts/pt-serif-" + part + "-" + w + "-" + s + ".woff2) format(\"woff2\")";
const serifFace = (style, weight, local, part, range) => "@font-face{font-family:\"SA Serif\";font-style:" + style + ";font-weight:" + weight +
  ";font-display:swap;src:" + local + "," + PT(part, weight, style) + ";unicode-range:" + range + "}";
export const PREVIEW_FACES = [
  face("SA Sans", "normal", 400, FIRA(400, "normal")),
  face("SA Sans", "italic", 400, FIRA(400, "italic")),
  face("SA Sans", "normal", 700, FIRA(600, "normal")),
  serifFace("normal", 400, "local(\"Georgia\")", "cyrillic", CYR),
  serifFace("normal", 400, "local(\"Georgia\")", "latin", LAT),
  serifFace("normal", 700, "local(\"Georgia Bold\"),local(\"Georgia-Bold\")", "cyrillic", CYR),
  serifFace("normal", 700, "local(\"Georgia Bold\"),local(\"Georgia-Bold\")", "latin", LAT),
  serifFace("italic", 400, "local(\"Georgia Italic\"),local(\"Georgia-Italic\")", "cyrillic", CYR),
  serifFace("italic", 400, "local(\"Georgia Italic\"),local(\"Georgia-Italic\")", "latin", LAT),
].join("");
export const SANS_FAMILY = "\"SA Sans\", \"Fira Sans\", sans-serif";
export const SERIF_FAMILY = "\"SA Serif\", Georgia, serif";
/** Семейство для образца шрифта (примерка, кнопки строки «Шрифт»). */
export const familyOf = (v) => (valid(v) === "sans" ? SANS_FAMILY : SERIF_FAMILY);

/** Правила примерки — один раз. */
export function ensurePreviewFaces() {
  try {
    if (typeof document === "undefined" || document.getElementById(PV_ID)) return;
    const st = document.createElement("style");
    st.id = PV_ID; st.textContent = PREVIEW_FACES;
    document.head.appendChild(st);
  } catch (e) {}
}

/** Поставить шрифт на страницу: правило «без засечек» — в конец <head> (после правил index.html), класс sa-sans на
 *  <html>. С засечками — правило убирается. */
export function applyFont(v = FONT) {
  try {
    if (typeof document === "undefined") return;
    const on = valid(v) === "sans";
    let st = document.getElementById(SANS_ID);
    if (on && !st) {   // в конец <head>: правила index.html — выше (стили приложения своих @font-face для этих имён не имеют)
      st = document.createElement("style"); st.id = SANS_ID; st.textContent = sansFaces();
      document.head.appendChild(st);
    } else if (!on && st) st.remove();
    document.documentElement.classList.toggle(SANS_CLASS, on);
  } catch (e) {}
}

/** Сохранить (с засечками — ключ убирается, как было), поставить и сказать экранам. */
export function setFont(v) {
  FONT = valid(v);
  try { if (FONT === "serif") localStorage.removeItem(FONT_KEY); else localStorage.setItem(FONT_KEY, FONT); } catch (e) {}
  applyFont(FONT);
  try { if (typeof window !== "undefined" && window.dispatchEvent) window.dispatchEvent(new Event(FONT_EVENT)); } catch (e) {}
  return FONT;
}
/** Только для проверок. */
export function fontForTest(v) { FONT = valid(v); }

// при загрузке модуля: заставка уже поставила правило, здесь — то же самое на случай, если её скрипт не сработал
applyFont(FONT);
