// ui/tool-icons.jsx — v249 (Доп. 575): значки инструментов капсулы главной — одно место для главной
// (ui/screens-roleselect.jsx) и «Внешнего вида» (список и примерка). Рисунки прежних инструментов — те же, что были
// на главной, линия 1,8 в поле 24 × 24. Новые (Задание дня, Ошибки, Рейтинг) — в том же духе.
import React from "react";

const P = {
  sp: <><path d="M4 5a2 2 0 0 1 2-2h6v17H6a2 2 0 0 0-2 2z" /><path d="M20 5a2 2 0 0 0-2-2h-6v17h6a2 2 0 0 1 2 2z" /></>,
  hire: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M16 3.5a4 4 0 0 1 0 7" /><path d="M19 8h4M21 6v4" /></>,
  sos: <><path d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6l7-3z" /><path d="M12 8.5v4" /><path d="M12 15.6v.1" /></>,
  cl: <><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 4h6v2H9z" /><path d="M8.5 12l2 2 3.5-3.5" /></>,
  ob: <><path d="M3 9l9-4 9 4-9 4-9-4z" /><path d="M7 11v4c0 1.4 2.5 2.4 5 2.4s5-1 5-2.4v-4" /></>,
  an: <><path d="M4 5v14h16" /><path d="M8 15l3-4 3 2 4-6" /></>,
  menu: <><path d="M7 3v7a2 2 0 0 0 2 2h0V3" /><path d="M11 3v18" /><path d="M7 12v9" /><path d="M17 3c-1.7 0-3 2.2-3 5s1.3 5 3 5v8" /></>,
  bar: <><path d="M5 4h14l-7 8.5z" /><path d="M12 12.5V20" /><path d="M8 20h8" /><path d="M8.5 7h7" /></>,
  skill: <><path d="M12 2l2.4 4.9 5.4.8-3.9 3.8.9 5.4-4.8-2.5-4.8 2.5.9-5.4L4.2 7.7l5.4-.8z" /><path d="M9.5 12l1.8 1.8 3.2-3.3" /></>,
  cert: <><circle cx="12" cy="8" r="5" /><path d="M9 12.8L8 22l4-2.2L16 22l-1-9.2" /></>,
  ce: <><path d="M4 20l1-4L16.5 4.5a2.12 2.12 0 0 1 3 3L8 19l-4 1z" /><path d="M14.5 6.5l3 3" /></>,
  gl: <><path d="M4 19V5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z" /><path d="M8 7h7M8 11h5" /></>,
  // v249: новые — мишень (как «Задание дня» в нижнем меню), стрелка «ещё раз» с отметкой, кубок
  daily: <><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.5" /><path d="M12 12h.01" /></>,
  mistakes: <><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3" /><path d="M4.5 4.5v4h4" /><path d="M12 8.5v4" /><path d="M12 15.6v.1" /></>,
  board: <><path d="M8 4h8v5a4 4 0 0 1-8 0z" /><path d="M8 6H5.5a2.5 2.5 0 0 0 2.6 3.9" /><path d="M16 6h2.5a2.5 2.5 0 0 1-2.6 3.9" /><path d="M12 13v4" /><path d="M8.5 20.5h7" /><path d="M10 17h4" /></>,
};

/** Значок инструмента: тот же <svg>, что на главной (22 px, линия 1,8); size — свой размер. */
export function toolIcon(key, color, size = 22) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{P[key] || P.sp}</svg>
  );
}
export const TOOL_ICON_KEYS = Object.keys(P);
