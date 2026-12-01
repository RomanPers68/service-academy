// ui/table-load.js — формат «у стола» (ui/table.jsx) грузится фоном, один на всё приложение. Было в
// ui/screens-learning.jsx (Доп. 289–298); v232 (Доп. 558) вынесено сюда: экран урока теперь отдельная часть сборки и
// грузится после главной, а разминка до смены, чек недели и «Живой гость» (App) ждут только этот модуль.
// Пока модуль не приехал (или без сети не загрузился) — работает классический вид, ничего не ломается.
import React from "react";

let tableMod = null;
let tablePromise = null;
export function loadTable() {
  if (tableMod) return Promise.resolve(tableMod);
  if (!tablePromise) tablePromise = import("./table").then((m) => (tableMod = m)).catch(() => { tablePromise = null; return null; });
  return tablePromise;
}
/** Модуль «у стола», если уже приехал (иначе null) */
export const tableModNow = () => tableMod;
export function useTable() {
  const [m, setM] = React.useState(tableMod);
  React.useEffect(() => {
    if (m) return undefined;
    let alive = true;
    loadTable().then((x) => { if (alive && x) setM(x); });
    return () => { alive = false; };
  }, [m]);
  return m;
}
// Доп. 298: тот же модуль «у стола» нужен App (разминка до смены, чек недели)
export const useTableModule = useTable;
