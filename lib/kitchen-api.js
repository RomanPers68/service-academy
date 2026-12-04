// lib/kitchen-api.js — v247 (Доп. 573): кухня — вызовы этапа 84 (supabase/supabase-stage84-kitchen.sql).
// Ответ всегда объект: { ok: true, … } или { ok: false, error }; нет этапа на сервере — { ok: false, error: "missing" },
// нет сети — { ok: false, error: "net" }. Экраны говорят это словами (KITCHEN_ERR).
import { rpc, rpcMissing, saToken } from "./supabase.js";

export const KITCHEN_ERR = {
  missing: "Нужен этап базы 84: подскажет экран «Сервер».",
  forbidden: "Это может кухня или руководитель своего заведения.",
  not_hall: "Кухню и владельца по меню не проверяют.",
  self: "Себя проверить нельзя.",
  not_found: "Этого сотрудника уже нет в списке. Обнови экран.",
  too_many: "На сегодня уже три дегустации. Сними одну и попробуй снова.",
  time: "Время пиши так: 16:00.",
  auth: "Вход устарел. Войди заново.",
  net: "Нет связи. Попробуй ещё раз.",
};
export const kitchenErr = (code) => KITCHEN_ERR[code] || KITCHEN_ERR.net;

async function call(fn, params) {
  try {
    const r = await rpc(fn, { p_token: saToken(), ...params });
    if (rpcMissing(r)) return { ok: false, error: "missing" };
    if (r && typeof r === "object" && r.ok === true) return r;
    return { ok: false, error: (r && r.error) || "net" };
  } catch (e) { return { ok: false, error: "net" }; }
}

/** Кого проверять, печати, где путаются, дегустации сегодня */
export const kitchenPeople = () => call("kitchen_people", {});
/** Сохранить проверку: kind — check | novelty | pass | taste; items — [{ id, name, marks }] */
export const saveMenuCheck = ({ emp = null, kind, items, note = null }) => call("menu_check_save", { p_emp: emp, p_kind: kind, p_items: items, p_note: note });
/** Своя печать и последняя проверка */
export const mySeal = () => call("menu_seal_me", {});
/** Дегустация сегодня: on — назначить (time «16:00»), off — снять */
export const setTaste = ({ dish, name = "", time = null, on = true }) => call("menu_taste_set", { p_dish: String(dish), p_name: name, p_time: time, p_on: on });
