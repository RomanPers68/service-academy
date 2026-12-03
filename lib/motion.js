// lib/motion.js — v240 (Доп. 566): спокойный режим — без огней, пульса и лишнего движения.
// Владелец: «Спокойный режим: без огней, пульса и лишнего движения» — «Да, давай все».
// Как работает. Приложение уже умеет быть спокойным, когда телефон просит «уменьшить движение»: проверки
// matchMedia("(prefers-reduced-motion: reduce)") в коде и такие же правила CSS. Спокойный режим включает то же самое
// своим переключателем:
// • класс sa-calm на <html>: анимации и переходы — мгновенно (конечное состояние), без бесконечного пульса;
// • matchMedia на этот запрос отвечает «да» (installCalmMatch): все проверки в коде, без правок в каждом файле;
// • вечерние огни главной гаснут (screens-roleselect.jsx).
// Меняется сразу: App перерисовывает экран.

export const CALM_KEY = "sa_calm";
export const CALM_EVENT = "sa:calm";
export const CALM_CLASS = "sa-calm";
const RM = /prefers-reduced-motion\s*:\s*reduce/;

const read = (k) => { try { return typeof localStorage !== "undefined" ? localStorage.getItem(k) : null; } catch (e) { return null; } };
let CALM = read(CALM_KEY) === "1";
/** Спокойный режим включён? */
export const calmOn = () => CALM;

/** Включить или выключить: класс на <html>, запись, сказать App. */
export function setCalm(on) {
  CALM = !!on;
  try { localStorage.setItem(CALM_KEY, CALM ? "1" : "0"); } catch (e) {}
  applyCalmClass();
  try { if (typeof window !== "undefined" && window.dispatchEvent) window.dispatchEvent(new Event(CALM_EVENT)); } catch (e) {}
  return CALM;
}
export function applyCalmClass() {
  try { if (typeof document !== "undefined" && document.documentElement) document.documentElement.classList.toggle(CALM_CLASS, CALM); } catch (e) {}
}
/** Только для проверок. */
export function calmForTest(on) { CALM = !!on; }

/** Ответ на «уменьшить движение» в спокойном режиме — «да»; остальные запросы и выключенный режим — как у браузера. */
export function installCalmMatch(win = typeof window !== "undefined" ? window : null) {
  if (!win || typeof win.matchMedia !== "function" || win.__saCalmMatch) return;
  const orig = win.matchMedia.bind(win);
  win.__saCalmMatch = true;
  win.matchMedia = (q) => {
    if (!CALM || !RM.test(String(q))) return orig(q);
    const real = orig(q);
    return { matches: true, media: real.media, onchange: null, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent() { return false; } };
  };
}

// Правила класса sa-calm (ставит App вместе с остальными стилями): всё движение — мгновенно, бесконечное — один раз.
export const CALM_CSS = "html.sa-calm *,html.sa-calm *::before,html.sa-calm *::after{animation-duration:.001ms!important;animation-delay:0s!important;"
  + "animation-iteration-count:1!important;transition-duration:.001ms!important;transition-delay:0s!important;scroll-behavior:auto!important}"
  + "html.sa-calm{scroll-behavior:auto!important}";
