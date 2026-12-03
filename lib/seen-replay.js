// lib/seen-replay.js — v233 (Доп. 559): прогресс видно движением.
// Вернулся с урока на главную — дуга серии, бокал «цели дня», лавр значков и точки шагов раздела не стоят сразу на новом
// значении, а доходят до него от того, что человек видел в прошлый раз (в этой же вкладке, sessionStorage). Число
// коротко подпрыгивает. Значение уменьшилось (новый день, другой раздел) или видим впервые — ничего не проигрываем.
// «Уменьшить движение» в настройках телефона — без проигрыша.
import { pcss } from "./palette.js";   // v236 (Доп. 562): цвета в палитре сотрудника (lib/palette.js)
import React from "react";

const KEY = "sa_seen_";

export function reducedMotion() {
  try { return !!(typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); } catch (e) { return false; }
}
export function readSeen(key) {
  try {
    if (typeof sessionStorage === "undefined") return null;
    const v = JSON.parse(sessionStorage.getItem(KEY + key) || "null");
    return v && typeof v === "object" && !Array.isArray(v) ? v : null;
  } catch (e) { return null; }
}
export function writeSeen(key, v) {
  try { if (typeof sessionStorage !== "undefined") sessionStorage.setItem(KEY + key, JSON.stringify(v)); } catch (e) {}
}

/** «Было» для проигрыша: все числа те же или выросли, и хоть одно выросло. Иначе null. */
export function grewFrom(seen, cur) {
  if (!seen || !cur) return null;
  let up = false;
  for (const k of Object.keys(cur)) {
    const a = seen[k], b = cur[k];
    if (typeof a !== "number" || typeof b !== "number" || !isFinite(a) || !isFinite(b)) return null;
    if (a > b) return null;
    if (a < b) up = true;
  }
  return up ? seen : null;
}

/** Ключи, что выросли с «было» до «стало». */
export function grownKeys(from, cur) {
  if (!from || !cur) return [];
  return Object.keys(cur).filter((k) => typeof from[k] === "number" && cur[k] > from[k]);
}

export const REPLAY_DELAY = 420;   // столько держим «было», чтобы глаз успел его увидеть
export const REPLAY_HOLD = 900;    // столько живёт подскок числа

/**
 * { from, ups, was }: from — что показать сначала (или null), ups — что выросло (на время подскока), was — каким оно
 * было до роста. key — чей и что (человек, день, раздел), пустой — без проигрыша; cur — { имя: число }.
 */
export function useSeenReplay(key, cur) {
  const sig = JSON.stringify(cur);
  const [st, setSt] = React.useState(() => ({ from: !key || reducedMotion() ? null : grewFrom(readSeen(key), cur), ups: [], was: null }));
  React.useEffect(() => {
    if (!key) return undefined;
    writeSeen(key, cur);
    const f = st.from;
    if (!f) return undefined;
    const t = setTimeout(() => setSt({ from: null, ups: grownKeys(f, cur), was: f }), REPLAY_DELAY);
    return () => clearTimeout(t);
  }, [key, sig]);   // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => {
    if (!st.ups.length) return undefined;
    const t = setTimeout(() => setSt((s) => ({ ...s, ups: [], was: null })), REPLAY_HOLD);
    return () => clearTimeout(t);
  }, [st.ups.length]);
  return st;
}

// Подскок числа и вспышка новой точки шага. Свой тег <style> один раз. v234 (Доп. 560): и для «Я» — подскок процента
// внутри кольца (svg) и дуги значков на полке
export const REPLAY_CSS = pcss`
@keyframes saSeenUp{0%{transform:scale(1)}35%{transform:scale(1.28)}70%{transform:scale(.96)}100%{transform:scale(1)}}
@keyframes saDotUp{0%{transform:scale(.4);box-shadow:0 0 0 0 rgba(232,201,131,.0)}45%{transform:scale(1.55);box-shadow:0 0 0 3px rgba(232,201,131,.35)}100%{transform:scale(1);box-shadow:0 0 0 6px rgba(232,201,131,0)}}
.sa-seen-up{display:inline-block;animation:saSeenUp .55s cubic-bezier(.3,1.4,.5,1) both;transform-origin:50% 60%}
.sa-dot-up{animation:saDotUp .6s cubic-bezier(.3,1.4,.5,1) both}
[data-step-dots] > span{transition:background-color .35s ease,border-color .35s ease}
.sa-seen-up-svg{transform-box:fill-box;transform-origin:50% 50%;animation:saSeenUp .55s cubic-bezier(.3,1.4,.5,1) both}
[data-me-badges] svg circle{transition:stroke-dasharray .7s cubic-bezier(.2,.8,.2,1)}
@media (prefers-reduced-motion: reduce){.sa-seen-up,.sa-dot-up,.sa-seen-up-svg{animation:none}[data-step-dots] > span,[data-me-badges] svg circle{transition:none}}
`;
export function ensureReplayCss() {
  if (typeof document === "undefined" || !document.head || !document.createElement) return;
  if (document.getElementById && document.getElementById("sa-replay-css")) return;
  const st = document.createElement("style"); st.id = "sa-replay-css"; st.textContent = REPLAY_CSS; document.head.appendChild(st);
}
