// lib/samsung.js — v246 (Доп. 572): приложение открылось в Samsung Internet при тёмной теме телефона.
// Владелец (04.12): «на андроиде после установки APK, что-то сломалось» → «Когда на андроиде в системе стоит темная тема,
// приложение ломается в плане цветокоррекции. Когда меняешь на светлую все норм» → «новая ссылка не исправила проблему».
// Причина: у Samsung Internet свой тёмный режим, он перекрашивает и тёмные сайты (золото — в оранжевый, логотип и белые
// значки темнеют), и со стороны сайта это не выключить. APK с v244 открывается в Chrome, если он включён; если Chrome
// выключен или его нет, или сайт открыли прямо в Samsung Internet, — приложение подсказывает, что сделать
// (ui/samsung-hint.jsx). Чистые функции: их проверяют тесты в Node.
export const SI_KEY = "sa_si_hint";      // когда закрыли подсказку (мс): снова — через три дня, если всё ещё так
export const SI_PAUSE = 3 * 864e5;

const nav = () => (typeof navigator !== "undefined" ? navigator : null);
/** Samsung Internet (и как оболочка APK, и как браузер). */
export const isSamsung = (ua = (nav() && nav().userAgent) || "") => /SamsungBrowser\//.test(ua);
/** Тёмная тема у телефона (Samsung Internet в ней включает свой тёмный режим). */
export function prefersDark(win = typeof window !== "undefined" ? window : null) {
  try { return !!(win && win.matchMedia && win.matchMedia("(prefers-color-scheme: dark)").matches); } catch (e) { return false; }
}
/** Открыто из нашего APK (Trusted Web Activity кладёт в referrer android-app://пакет). */
export const inApk = (ref = typeof document !== "undefined" ? document.referrer || "" : "") => /^android-app:\/\/app\.serviceacademy\.twa/.test(ref);
/** Показать подсказку: Samsung Internet, тёмная тема телефона и подсказку не закрывали последние три дня. */
export function siHintDue({ ua, dark, at = null, now = Date.now() } = {}) {
  if (!isSamsung(ua)) return false;
  if (!(dark == null ? prefersDark() : dark)) return false;
  const t = Number(at == null ? readAt() : at) || 0;
  return !(t && now - t < SI_PAUSE);
}
function readAt() { try { return typeof localStorage !== "undefined" ? localStorage.getItem(SI_KEY) : null; } catch (e) { return null; } }
export function closeSiHint(now = Date.now()) { try { localStorage.setItem(SI_KEY, String(now)); } catch (e) {} }

/** Что сделать: из APK — включить Chrome и открыть заново (APK сам выберет Chrome); в браузере — открыть в Chrome.
 *  Запасной путь в обоих случаях — выключить тёмный режим в самом Samsung Internet. */
export function siSteps(apk) {
  return apk
    ? ["Включи Chrome: Настройки → Приложения → Chrome → «Включить». Если Chrome нет, поставь его из Play Маркета.",
      "Закрой SA в списке недавних приложений и открой снова: оно откроется в Chrome. Войти по коду нужно будет один раз."]
    : ["Открой приложение в Chrome: там цвета правильные, и его можно поставить на экран «Домой»."];
}
export const SI_ALT = "Или в Samsung Internet: меню ☰ → выключи «Тёмный режим».";
