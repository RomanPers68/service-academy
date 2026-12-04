// lib/home-tools.js — v249 (Доп. 575): инструменты в капсуле главной под себя — какие и в каком порядке.
// Владелец выбрал из предложенного: «Инструменты под себя. Блоки главной уже переставляются, а состав капсулы
// (Справочник, Меню, Бар, Чек-лист) выбрать нельзя» — «Запускай 😉» (после v248).
// Капсула на главной: инструменты слева, SOS справа. SOS не прячется и не двигается: он нужен в любой момент смены.
// Остальное — свой список: какие инструменты показывать и в каком порядке. Кроме прежних (Справочник, Меню, Бар,
// Глоссарий, Чек-листы) можно взять и другие экраны: Допуск, Сертификаты, Задание дня, Ошибки, Рейтинг; руководителю —
// Новички, AI-интервью, Аналитика, Редактор. До восьми: больше рядом с SOS не помещается.
// Хранится в телефоне (sa_home_tools) и в профиле (lib/look-sync.js). Нет записи — как было (defaultTools). Новичок до
// первого урока видит, как раньше, только самое нужное (ui/screens-roleselect.jsx). Чистые функции — тесты в Node.

export const TOOLS_KEY = "sa_home_tools";
export const TOOLS_EVENT = "sa:home-tools";
export const TOOLS_MAX = 8;
// каталог в порядке показа в настройках
export const TOOL_IDS = ["sp", "menu", "bar", "gl", "cl", "skill", "cert", "daily", "mistakes", "board", "ob", "hire", "an", "ce"];
export const TOOL_NAMES = {
  sp: "Справочник", menu: "Меню", bar: "Бар", gl: "Глоссарий", cl: "Чек-листы", skill: "Допуск", cert: "Сертификаты",
  daily: "Задание дня", mistakes: "Ошибки", board: "Рейтинг", ob: "Новички", hire: "AI-интервью", an: "Аналитика", ce: "Редактор",
};
export const TOOL_SUBS = {
  sp: "сервировка, вина, кофе, стандарты", menu: "блюда, стоп-лист, тренажёры", bar: "коктейли, вина, крепкое",
  gl: "слова ресторана", cl: "открытие, смена, закрытие", skill: "что сдано наставнику", cert: "свои сертификаты",
  daily: "три задания на сегодня", mistakes: "вопросы, где ошибся", board: "лига и рейтинг команды",
  ob: "новички и их первая неделя", hire: "собеседование с кандидатом", an: "как учится команда", ce: "уроки и справочник заведения",
};
// у сезонного сотрудника «ob» — его «Первая неделя»
export const obName = (seasonal) => (seasonal ? "Первая неделя" : TOOL_NAMES.ob);
export const obSub = (seasonal) => (seasonal ? "план первых дней" : TOOL_SUBS.ob);
const STAFF_ONLY = ["hire", "an", "ce"];

/** Какие инструменты есть у человека. staff — руководитель (менеджер, старший, владелец), seasonal — сезонный
 *  сотрудник; cert — сертификаты включены. */
export function availableTools({ staff = false, seasonal = false, cert = true } = {}) {
  return TOOL_IDS.filter((id) => {
    if (STAFF_ONLY.includes(id)) return !!staff;
    if (id === "ob") return !!staff || !!seasonal;
    if (id === "cert") return !!cert;
    return true;
  });
}

/** Как было (до v249): Справочник, Меню, Бар, Глоссарий, Чек-листы; сезонному новичку — «Первая неделя» вторым,
 *  руководителю — AI-интервью последним. */
export function defaultTools({ staff = false, seasonal = false, newbie = false } = {}) {
  return ["sp", ...(seasonal && newbie ? ["ob"] : []), "menu", "bar", "gl", "cl", ...(staff ? ["hire"] : [])];
}

const read = (k) => { try { return typeof localStorage !== "undefined" ? localStorage.getItem(k) : null; } catch (e) { return null; } };

/** Свой список из записи: только известные, без повторов, не больше TOOLS_MAX; нет записи или она негодная — null. */
export function savedTools(get = read) {
  let raw = null;
  try { raw = JSON.parse(get(TOOLS_KEY) || "null"); } catch (e) { raw = null; }
  if (!raw || !Array.isArray(raw.list)) return null;
  const out = [];
  for (const id of raw.list) if (TOOL_IDS.includes(id) && !out.includes(id) && out.length < TOOLS_MAX) out.push(id);
  return out;
}

/** Что показать в капсуле: свой список (то, чего у человека нет, — мимо), иначе как было. */
export function homeTools(ctx = {}, get = read) {
  const avail = availableTools(ctx);
  const mine = savedTools(get);
  return (mine || defaultTools(ctx)).filter((id) => avail.includes(id));
}

/** Сохранить список (null или как было — ключ убирается) и сказать главной. Ответ — что в силе. */
export function setHomeTools(list, ctx = {}) {
  const clean = list == null ? null : savedTools(() => JSON.stringify({ list }));
  const same = !clean || clean.join() === defaultTools(ctx).filter((id) => availableTools(ctx).includes(id)).join();
  try { if (same) localStorage.removeItem(TOOLS_KEY); else localStorage.setItem(TOOLS_KEY, JSON.stringify({ list: clean })); } catch (e) {}
  try { if (typeof window !== "undefined" && window.dispatchEvent) window.dispatchEvent(new Event(TOOLS_EVENT)); } catch (e) {}
  return homeTools(ctx);
}

/** Показать или убрать: новый — в конец (если есть место). */
export function toggleTool(list, id) {
  if (list.includes(id)) return list.filter((x) => x !== id);
  return list.length >= TOOLS_MAX ? list : [...list, id];
}

/** Сдвинуть влево (-1) или вправо (+1); на краю — как было. */
export function moveTool(list, id, dir) {
  const i = list.indexOf(id), j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return list;
  const out = list.slice();
  [out[i], out[j]] = [out[j], out[i]];
  return out;
}

/** Как было? (для кнопки «Как было») */
export const isDefaultTools = (list, ctx = {}) => list.join() === defaultTools(ctx).filter((id) => availableTools(ctx).includes(id)).join();
