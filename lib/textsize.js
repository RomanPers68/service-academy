// lib/textsize.js — v237 (Доп. 563): размер текста — отдельно от темы.
// Владелец выбрал в кастомизации: «Размер текста отдельно от темы». Было: «Для чтения» включало сразу и светлый фон,
// и крупный текст, а тёмная тема была только с обычным. Стало две настройки: тема (тёмная или светлая) и текст
// (обычный или крупный), в любом сочетании. Размеры те же, что были: «крупный» — ровно размеры «Для чтения».
// Как работает. В коде размеры, которые зависели от темы (a11y ? 15 : 13), теперь спрашивают bigText()
// (переделку сделал tools/claude/textsize-split.mjs); стили темы (ui/styles.js themeOf) берут цвета от темы, а
// шрифты и отступы — от размера; правила CSS крупного текста — под html.sa-big. Меняется сразу, без перезапуска:
// App держит размер в состоянии и перерисовывает экран.
// Имя bigText — нарочно редкое: короткое имя в чужой функции могло бы перекрыться своим (так было с pc, v236).

// v240 (Доп. 566): третий размер — «Очень крупный». Владелец: «Текст: три размера вместо двух, ползунком и с образцом
// «Аа»» — «Да, давай все». Размеры в коде — tsize(обычный, крупный) (переделку bigText() ? b : n сделал
// tools/claude/textsize-huge.mjs); очень крупный — ещё шаг той же величины. bigText() — «крупный или больше».
export const TEXT_KEY = "sa_text";        // "normal" | "big" | "huge"
export const TEXT_EVENT = "sa:text";      // размер сменили — App перерисовывает
export const BIG_CLASS = "sa-big";        // класс на <html>: правила CSS крупного текста
export const HUGE_CLASS = "sa-huge";      // v240: и очень крупного (вместе с sa-big)
export const TEXT_LEVELS = ["normal", "big", "huge"];

const read = (k) => { try { return typeof localStorage !== "undefined" ? localStorage.getItem(k) : null; } catch (e) { return null; } };

/** Размер текста: выбранный; не выбирали — как было: «Для чтения» без «Темы как в системе» — крупный, иначе обычный. */
export function textChoice(get = read) {
  const v = get(TEXT_KEY);
  if (TEXT_LEVELS.includes(v)) return v;
  return get("sa_a11y") === "1" && get("sa_theme_auto") !== "1" ? "big" : "normal";
}

// Выбор из старого «Для чтения» запоминаем сразу: иначе, выключи человек потом «Для чтения», при следующем запуске
// крупный текст пропал бы сам
let LEVEL = (() => {
  const v = textChoice();
  try { if (read(TEXT_KEY) == null && typeof localStorage !== "undefined") localStorage.setItem(TEXT_KEY, v); } catch (e) {}
  return TEXT_LEVELS.indexOf(v);
})();
/** Крупный текст сейчас (крупный или очень крупный)? Спрашивать при отрисовке: меняется без перезапуска. */
export const bigText = () => LEVEL >= 1;
/** v240: очень крупный? */
export const hugeText = () => LEVEL === 2;
/** v240: 0 — обычный, 1 — крупный, 2 — очень крупный. */
export const textLevel = () => LEVEL;
/** v240: очень крупный по паре «обычный, крупный»: ещё шаг той же величины; пиксели — до половинки, доли (межстрочный) —
 *  до сотых. Пара без разницы — как крупный. */
export function hugeOf(n, b) {
  if (typeof n !== "number" || typeof b !== "number") return b;
  const d = b - n;
  if (!(d > 0)) return b;
  const v = b + d;
  return v < 4 ? Math.round(v * 100) / 100 : Math.round(v * 2) / 2;
}
/** v240: размер по уровню: tsize(13, 15) — 13, 15 или 17. Имя нарочно редкое (ts в коде — метки времени). */
export function tsize(n, b) { return LEVEL === 0 ? n : LEVEL === 1 ? b : hugeOf(n, b); }

/** Сохранить размер, поставить класс на <html> и сказать App (перерисовка). true/false — крупный или обычный (как было),
 *  или имя: "normal", "big", "huge". */
export function setTextSize(v) {
  const lv = v === true ? 1 : v === false || v == null ? 0 : TEXT_LEVELS.indexOf(v);
  LEVEL = lv < 0 ? 0 : lv;
  try { localStorage.setItem(TEXT_KEY, TEXT_LEVELS[LEVEL]); } catch (e) {}
  applyTextClass();
  try { if (typeof window !== "undefined" && window.dispatchEvent) window.dispatchEvent(new Event(TEXT_EVENT)); } catch (e) {}
  return LEVEL >= 1;
}
/** Классы sa-big и sa-huge на <html> — по текущему размеру (при запуске и после смены). */
export function applyTextClass() {
  try {
    if (typeof document !== "undefined" && document.documentElement) {
      document.documentElement.classList.toggle(BIG_CLASS, LEVEL >= 1);
      document.documentElement.classList.toggle(HUGE_CLASS, LEVEL === 2);
    }
  } catch (e) {}
}
/** Только для проверок: true/false или имя уровня. */
export function textForTest(v) { const lv = v === true ? 1 : v === false || v == null ? 0 : TEXT_LEVELS.indexOf(v); LEVEL = lv < 0 ? 0 : lv; }
