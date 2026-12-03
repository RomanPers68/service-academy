// lib/smooth.js — v242 (Доп. 568): плавная смена вида всего экрана — тема, фон, размер текста, вид, стиль.
// Владелец: «анимацию переключения нужно сделать плавной и красивой». Раньше экран менялся рывком: текст разом
// вырастал, и всё ниже переключателя прыгало.
// Как: View Transitions. Браузер снимает кадр «до», мы меняем всё разом (flushSync — React дорисовывает сразу), и новый
// вид проявляется поверх старого за 0,42 с. Якорь — то, что под пальцем (ползунок, переключатель): после смены
// размера всё выше него растёт, и без поправки он уезжал вниз; теперь прокрутка возвращает его на то же место экрана.
// Нет поддержки (старые телефоны), спокойный режим или «уменьшить движение» — сразу, как было; якорь держится и так.
import { flushSync } from "react-dom";
import { calmOn } from "./motion.js";

export const SMOOTH_MS = 420;
export const SMOOTH_CSS = `::view-transition-old(root),::view-transition-new(root){animation-duration:${SMOOTH_MS}ms;animation-timing-function:cubic-bezier(.4,0,.2,1)}`;

/** Ближайший предок с прокруткой (или null — тогда прокручивается окно). */
function scrollerOf(el) {
  for (let p = el && el.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement) {
    const cs = getComputedStyle(p);
    if (/(auto|scroll)/.test(cs.overflowY) && p.scrollHeight > p.clientHeight + 1) return p;
  }
  return null;
}

/** Плавно ли сейчас: есть View Transitions, не спокойный режим и не «уменьшить движение». */
export function canSmooth(doc = typeof document !== "undefined" ? document : null, win = typeof window !== "undefined" ? window : null) {
  if (!doc || typeof doc.startViewTransition !== "function") return false;
  try { if (calmOn()) return false; } catch (e) {}
  try { if (win && win.matchMedia && win.matchMedia("(prefers-reduced-motion: reduce)").matches) return false; } catch (e) {}
  return true;
}

/** Поменять вид (fn) плавно; якорь (селектор) остаётся на том же месте экрана. Вернёт true, если плавно. */
export function smoothly(fn, anchor = null) {
  let top0 = null;
  try { const a = anchor && document.querySelector(anchor); if (a) top0 = a.getBoundingClientRect().top; } catch (e) {}
  const run = () => {
    try { flushSync(fn); } catch (e) { fn(); }
    if (top0 == null) return;
    try {
      const a = document.querySelector(anchor);
      if (!a) return;
      const d = a.getBoundingClientRect().top - top0;
      if (Math.abs(d) < 1) return;
      const sc = scrollerOf(a);
      if (sc) sc.scrollTop += d; else window.scrollBy(0, d);
    } catch (e) {}
  };
  if (canSmooth()) { try { document.startViewTransition(run); return true; } catch (e) {} }
  run();
  return false;
}
