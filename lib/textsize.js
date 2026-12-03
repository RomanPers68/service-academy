// lib/textsize.js — v237 (Доп. 563): размер текста — отдельно от темы.
// Владелец выбрал в кастомизации: «Размер текста отдельно от темы». Было: «Для чтения» включало сразу и светлый фон,
// и крупный текст, а тёмная тема была только с обычным. Стало две настройки: тема (тёмная или светлая) и текст
// (обычный или крупный), в любом сочетании. Размеры те же, что были: «крупный» — ровно размеры «Для чтения».
// Как работает. В коде размеры, которые зависели от темы (a11y ? 15 : 13), теперь спрашивают bigText()
// (переделку сделал tools/claude/textsize-split.mjs); стили темы (ui/styles.js themeOf) берут цвета от темы, а
// шрифты и отступы — от размера; правила CSS крупного текста — под html.sa-big. Меняется сразу, без перезапуска:
// App держит размер в состоянии и перерисовывает экран.
// Имя bigText — нарочно редкое: короткое имя в чужой функции могло бы перекрыться своим (так было с pc, v236).

export const TEXT_KEY = "sa_text";        // "normal" | "big"
export const TEXT_EVENT = "sa:text";      // размер сменили — App перерисовывает
export const BIG_CLASS = "sa-big";        // класс на <html>: правила CSS крупного текста

const read = (k) => { try { return typeof localStorage !== "undefined" ? localStorage.getItem(k) : null; } catch (e) { return null; } };

/** Размер текста: выбранный; не выбирали — как было: «Для чтения» без «Темы как в системе» — крупный, иначе обычный. */
export function textChoice(get = read) {
  const v = get(TEXT_KEY);
  if (v === "big" || v === "normal") return v;
  return get("sa_a11y") === "1" && get("sa_theme_auto") !== "1" ? "big" : "normal";
}

// Выбор из старого «Для чтения» запоминаем сразу: иначе, выключи человек потом «Для чтения», при следующем запуске
// крупный текст пропал бы сам
let BIG = (() => {
  const v = textChoice();
  try { if (read(TEXT_KEY) == null && typeof localStorage !== "undefined") localStorage.setItem(TEXT_KEY, v); } catch (e) {}
  return v === "big";
})();
/** Крупный текст сейчас? Спрашивать при отрисовке: меняется без перезапуска. */
export const bigText = () => BIG;

/** Сохранить размер, поставить класс на <html> и сказать App (перерисовка). */
export function setTextSize(big) {
  BIG = !!big;
  try { localStorage.setItem(TEXT_KEY, BIG ? "big" : "normal"); } catch (e) {}
  applyTextClass();
  try { if (typeof window !== "undefined" && window.dispatchEvent) window.dispatchEvent(new Event(TEXT_EVENT)); } catch (e) {}
  return BIG;
}
/** Класс sa-big на <html> — по текущему размеру (при запуске и после смены). */
export function applyTextClass() {
  try { if (typeof document !== "undefined" && document.documentElement) document.documentElement.classList.toggle(BIG_CLASS, BIG); } catch (e) {}
}
/** Только для проверок. */
export function textForTest(big) { BIG = !!big; }
