// ui/drag-sort.js — v250 (Доп. 576): переставить пальцем. Владелец: «Давай подумаем как теперь это все сделать более
// удобно и красиво» — «Да, запускай». Инструменты капсулы и блоки главной во «Внешнем виде» теперь не стрелками, а
// пальцем, как в Пункте управления на iPhone.
// Как: нажал на элемент (или на ручку у строк) и повёл — он едет за пальцем, остальные расступаются, на каждом новом
// месте лёгкий отклик. Отпустил — порядок сохраняется (onOrder). Нажал и не повёл — это касание (onTap): у капсулы
// оно убирает инструмент. Клавишами: ← ↑ раньше, → ↓ позже, Enter и пробел — касание.
// Режимы: "slots" — одинаковые кружки в ряд (и в два ряда, если не влезли): место — ближайшее по центру;
// "list" — строки разной высоты сверху вниз: место — сколько строк выше пальца, строки сдвигаются на высоту.
import React from "react";
import { vibrate } from "../lib/utils";

/** Список, где id стоит на месте at (остальные по порядку). */
export function placeAt(list, id, at) {
  const rest = list.filter((x) => x !== id);
  const i = Math.max(0, Math.min(rest.length, at));
  return list.includes(id) ? [...rest.slice(0, i), id, ...rest.slice(i)] : list;
}

/** "slots": место — слот с ближайшим центром к центру того, что тянут. rects — центры слотов {x, y}. */
export function slotTarget(rects, from, dx, dy) {
  const me = rects[from];
  if (!me) return from;
  const cx = me.x + dx, cy = me.y + dy;
  let best = from, bd = Infinity;
  rects.forEach((r, i) => { if (!r) return; const d = (r.x - cx) * (r.x - cx) + (r.y - cy) * (r.y - cy); if (d < bd) { bd = d; best = i; } });
  return best;
}

/** "list": место — сколько других строк своим центром выше центра той, что тянут. rects — {t, h}. */
export function listTarget(rects, from, dy) {
  const me = rects[from];
  if (!me) return from;
  const cy = me.t + me.h / 2 + dy;
  let n = 0;
  rects.forEach((r, i) => { if (i !== from && r && r.t + r.h / 2 < cy) n += 1; });
  return n;
}

/** "list": где окажется верх каждой строки при порядке order (сдвиг от исходного места). */
export function listShifts(ids, rects, order) {
  if (!rects.length || !rects[0]) return ids.map(() => 0);
  const gap = rects.length > 1 && rects[1] ? Math.max(0, rects[1].t - (rects[0].t + rects[0].h)) : 0;
  let top = rects[0].t;
  const at = {};
  for (const id of order) { const i = ids.indexOf(id); at[id] = top; top += (rects[i] ? rects[i].h : 0) + gap; }
  return ids.map((id, i) => (rects[i] ? at[id] - rects[i].t : 0));
}

/** Перетаскивание. ids — порядок сейчас; onOrder(новый) — отпустили на новом месте; onTap(id) — коснулись, не ведя.
 *  Возвращает item(id) — свойства элемента (ref, жесты, стиль сдвига), handle(id) — для ручки (mode "list"),
 *  dragging — id того, что тянут сейчас (или null), preview — порядок, каким он будет, если отпустить. */
// Пальцем на телефоне: в приложении стоит общее «* { touch-action: pan-y !important }» (ui/css.js), оно перебивает
// touchAction: "none" в style, и вертикальный сдвиг пальца прокручивал экран: браузер отменял жест (pointercancel), строка
// главной за ручку не ехала. Класс sa-drag (там же: touch-action: none !important) отдаёт жест перетаскиванию целиком.
export const DRAG_CLASS = "sa-drag";
export function useDragSort({ ids, onOrder, onTap = null, mode = "slots" }) {
  const els = React.useRef(new Map());
  const g = React.useRef(null);
  const [st, setSt] = React.useState(null);   // { id, dx, dy, to, rects }
  const measure = () => ids.map((x) => {
    const el = els.current.get(x); if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, l: r.left, t: r.top, w: r.width, h: r.height };
  });
  const down = (id) => (e) => {
    if (e.button != null && e.button > 0) return;
    g.current = { id, pid: e.pointerId, x0: e.clientX, y0: e.clientY, from: ids.indexOf(id), to: ids.indexOf(id), on: false, rects: measure() };
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) {}
  };
  const move = (e) => {
    const d = g.current; if (!d || d.pid !== e.pointerId) return;
    const dx = e.clientX - d.x0, dy = e.clientY - d.y0;
    if (!d.on) { if (dx * dx + dy * dy < 36) return; d.on = true; vibrate("light"); }
    const to = mode === "list" ? listTarget(d.rects, d.from, dy) : slotTarget(d.rects, d.from, dx, dy);
    if (to !== d.to) { d.to = to; vibrate("light"); }
    setSt({ id: d.id, dx: mode === "list" ? 0 : dx, dy, to, rects: d.rects });
  };
  const up = (e) => {
    const d = g.current; if (!d || d.pid !== e.pointerId) return;
    g.current = null; setSt(null);
    if (!d.on) { if (onTap) onTap(d.id); return; }
    if (d.to !== d.from) onOrder(placeAt(ids, d.id, d.to));
  };
  const cancel = (e) => { const d = g.current; if (!d || d.pid !== e.pointerId) return; g.current = null; setSt(null); };
  const key = (id) => (e) => {
    const k = e.key, i = ids.indexOf(id);
    if ((k === "Enter" || k === " ") && onTap) { e.preventDefault(); onTap(id); return; }
    const dir = k === "ArrowLeft" || k === "ArrowUp" ? -1 : k === "ArrowRight" || k === "ArrowDown" ? 1 : 0;
    if (!dir) return;
    e.preventDefault();
    const j = i + dir; if (j < 0 || j >= ids.length) return;
    vibrate("light"); onOrder(placeAt(ids, id, j));
  };
  const preview = st ? placeAt(ids, st.id, st.to) : ids;
  const shifts = st && mode === "list" ? listShifts(ids, st.rects, preview) : null;
  const styleOf = (id) => {
    if (!st) return { transition: "transform .18s cubic-bezier(.2,.8,.2,1)" };
    const i = ids.indexOf(id);
    if (id === st.id) return { transform: "translate(" + st.dx + "px," + st.dy + "px) scale(1.06)", transition: "none", zIndex: 5, position: "relative" };
    if (mode === "list") return { transform: shifts[i] ? "translateY(" + shifts[i] + "px)" : "none", transition: "transform .18s cubic-bezier(.2,.8,.2,1)" };
    const j = preview.indexOf(id), a = st.rects[i], b = st.rects[j];
    return { transform: a && b && j !== i ? "translate(" + (b.l - a.l) + "px," + (b.t - a.t) + "px)" : "none", transition: "transform .18s cubic-bezier(.2,.8,.2,1)" };
  };
  const gestures = (id) => ({ onPointerDown: down(id), onPointerMove: move, onPointerUp: up, onPointerCancel: cancel });
  const item = (id, withGestures = true) => ({
    ref: (el) => { if (el) els.current.set(id, el); else els.current.delete(id); },
    ...(withGestures ? { ...gestures(id), onKeyDown: key(id), tabIndex: 0 } : null),
    "data-dragging": st && st.id === id ? "1" : undefined,
    ...(withGestures ? { className: DRAG_CLASS } : null),
    style: { ...styleOf(id), ...(withGestures ? { touchAction: "none", userSelect: "none", WebkitUserSelect: "none" } : null) },
  });
  const handle = (id) => ({ ...gestures(id), onKeyDown: key(id), tabIndex: 0, className: DRAG_CLASS, style: { touchAction: "none", userSelect: "none", WebkitUserSelect: "none", cursor: "grab" } });
  return { item, handle, dragging: st ? st.id : null, preview };
}
