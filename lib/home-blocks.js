// lib/home-blocks.js — v241 (Доп. 567): главная под себя — скрыть ненужные блоки и поменять порядок.
// Владелец: «Главная под себя: скрыть ненужные блоки и поменять их порядок» — «Да, давай все» (последняя из девяти идей).
// Блоки главной под приветствием: полоска дня, следующий шаг, плитки «Мой график» и «Книга отзывов», инструменты с SOS.
// Порядок — у всех четырёх; скрыть можно полоску дня, следующий шаг и любую из плиток. Инструменты с SOS не прячутся:
// SOS нужен в любой момент смены. Шапка (логотип, приветствие) сверху, треки и девиз «Сервис — это забота» — снизу,
// как были. Хранится на телефоне (sa_home_blocks), меняется сразу: главная слушает BLOCKS_EVENT.
// Чистые функции — их проверяют тесты в Node.

export const BLOCKS_KEY = "sa_home_blocks";
export const BLOCKS_EVENT = "sa:home-blocks";
export const ORDERABLE = ["day", "now", "tiles", "tools"];
export const HIDEABLE = ["day", "now", "schedule", "book"];
export const BLOCK_NAMES = {
  day: "Полоска дня", now: "Следующий шаг", tiles: "График и Книга отзывов", tools: "Инструменты и SOS",
  schedule: "Мой график", book: "Книга отзывов",
};
export const BLOCK_SUBS = {
  day: "серия, цель дня и старт", now: "урок, разминка или ошибки", tiles: "две плитки в ряд", tools: "справочник, меню, бар, SOS",
};

const read = (k) => { try { return typeof localStorage !== "undefined" ? localStorage.getItem(k) : null; } catch (e) { return null; } };

/** Порядок и скрытые: из записи; неизвестное и повторы — мимо, недостающее — в конец по умолчанию. */
export function homeBlocks(get = read) {
  let raw = null;
  try { raw = JSON.parse(get(BLOCKS_KEY) || "null"); } catch (e) { raw = null; }
  const order = [];
  for (const id of (raw && Array.isArray(raw.order) ? raw.order : [])) if (ORDERABLE.includes(id) && !order.includes(id)) order.push(id);
  for (const id of ORDERABLE) if (!order.includes(id)) order.push(id);
  const hidden = (raw && Array.isArray(raw.hidden) ? raw.hidden : []).filter((id, i, a) => HIDEABLE.includes(id) && a.indexOf(id) === i);
  return { order, hidden };
}

/** Как было: порядок по умолчанию, ничего не скрыто. */
export const isDefaultBlocks = (cfg) => !!cfg && cfg.order.join() === ORDERABLE.join() && cfg.hidden.length === 0;

/** Сохранить и сказать главной. */
export function setHomeBlocks(cfg) {
  const norm = homeBlocks(() => JSON.stringify(cfg || {}));
  try { if (isDefaultBlocks(norm)) localStorage.removeItem(BLOCKS_KEY); else localStorage.setItem(BLOCKS_KEY, JSON.stringify(norm)); } catch (e) {}
  try { if (typeof window !== "undefined" && window.dispatchEvent) window.dispatchEvent(new Event(BLOCKS_EVENT)); } catch (e) {}
  return norm;
}

/** Сдвинуть блок вверх (-1) или вниз (+1); на краю — без изменений. */
export function moveBlock(order, id, dir) {
  const i = order.indexOf(id), j = i + dir;
  if (i < 0 || j < 0 || j >= order.length) return order;
  const out = order.slice();
  [out[i], out[j]] = [out[j], out[i]];
  return out;
}

/** Показать или скрыть. */
export function toggleBlock(cfg, id) {
  if (!HIDEABLE.includes(id)) return cfg;
  const hidden = cfg.hidden.includes(id) ? cfg.hidden.filter((x) => x !== id) : [...cfg.hidden, id];
  return { order: cfg.order, hidden };
}

/** CSS order блоков главной: шапка — 0, блоки — 10, 20…, треки и всё ниже — 100. */
export const blockOrder = (cfg, id) => (cfg.order.indexOf(id) + 1) * 10;
export const TAIL_ORDER = 100;
