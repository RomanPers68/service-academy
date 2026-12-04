// lib/kitchen.js — v247 (Доп. 573): кухня в приложении — шеф и су-шеф.
// Владелец (04.12): «дать доступ к приложению Шефу/Су-Шефу, что бы они заходили проверяли меню и по нему проверяли
// сотрудников». Из предложенного — «Берем все, и у Шефа/Су-шефа одинаковые права».
//   • Кто кухня (isKitchen) и кто правит меню (canEditMenu: руководитель или кухня — как на сервере _sa_menu_lead).
//   • Проверка по меню: вопросы по блюду для шефа — вопрос и что должно прозвучать (dishQuestions), наборы блюд
//     (checkSet), процент и «сдано» (как на сервере: по 2 за вопрос, 75% и выше).
//   • Печать шефа: сдал проверку по меню — печать; блюда, добавленные позже, надо подтвердить (sealState).
//   • Слабые блюда: где зал ошибается на проверках и где не уверен в «Знаю?» (kitchenWeak).
//   • Дегустация: время, что сейчас (tasteState), вопросы после неё (tasteQuiz — та же викторина меню).
// Чистые функции: их проверяют тесты в Node; это же правило — у сервера демо.
import { isFood, plural, normTastes } from "./menu-repeat.js";
import { keyIngredients, ingName, buildMenuQuiz } from "./menu-quiz.js";

export const KITCHEN = ["chef", "sous_chef"];
export const isKitchenPos = (pos) => KITCHEN.includes(String(pos || "").toLowerCase());
export const isKitchen = (p) => !!p && isKitchenPos(p.position);
export const isLeadProfile = (p) => !!p && (!!p.is_admin || ["manager", "senior"].includes(p.position));
/** Правит меню и стоп-лист: руководитель или кухня. */
export const canEditMenu = (p) => isLeadProfile(p) || isKitchen(p);
/** Кого кухня может проверить: не кухню, не владельца. */
export const isHallPos = (pos) => !isKitchenPos(pos) && !["owner", "admin"].includes(String(pos || "").toLowerCase());

export const MC_PASS = 75;
export const MC_MARKS = [{ v: 2, label: "Ответил" }, { v: 1, label: "Частично" }, { v: 0, label: "Не ответил" }];
export const MC_KIND_NAMES = { check: "Проверка по меню", novelty: "Новинки после печати", pass: "Вопрос с раздачи", taste: "После дегустации" };
export const CHECK_SIZE = 8;   // блюд в проверке по меню: 8 × 3 вопроса — минут десять
export const NOVELTY_MAX = 10;

const clean = (s) => String(s == null ? "" : s).replace(/\s+/g, " ").trim();
/** Обрезать по предложению или слову, не длиннее n */
export function cut(s, n = 170) {
  const t = clean(s);
  if (t.length <= n) return t;
  const part = t.slice(0, n);
  const dot = Math.max(part.lastIndexOf(". "), part.lastIndexOf("! "), part.lastIndexOf("? "));
  if (dot > n * 0.5) return part.slice(0, dot + 1);
  const sp = part.lastIndexOf(" ");
  return (sp > n * 0.5 ? part.slice(0, sp) : part).replace(/[,;:—–-]+$/, "") + "…";
}
const list = (v) => (Array.isArray(v) ? v.map(clean).filter(Boolean) : []);
/** «Выход 137 г» из поля или из заметки */
export function dishOut(d) {
  const own = clean(d && (d.out || d.portion));
  if (own) return own;
  const m = /Выход\s+([^.;]{1,24})/i.exec(clean(d && d.note));
  return m ? m[1].trim() : "";
}

/** Вопросы шефа по блюду: { k, q, a } — вопрос вслух и что должно прозвучать. До max, по важности. */
export function dishQuestions(d, max = 3) {
  if (!d || !clean(d.name)) return [];
  const name = clean(d.name), out = [];
  const ing = list(d.ingredients).map(ingName).filter(Boolean);
  if (ing.length) {
    const key = keyIngredients(d);
    out.push({ k: "comp", q: `Из чего «${name}»?`, a: ing.slice(0, 7).join(", ") + (ing.length > 7 ? "…" : ""), key: key.length ? key : ing.slice(0, 3) });
  }
  const al = list(d.allergens);
  if (al.length) out.push({ k: "allerg", q: `Какие аллергены в «${name}»?`, a: al.join(", ") });
  const o = dishOut(d), serve = clean(d.serve);
  if (o || serve) out.push({ k: "serve", q: `Выход и подача «${name}»?`, a: [o ? "Выход " + o.replace(/^выход\s*/i, "") : "", serve].filter(Boolean).join(" · ") });
  const tell = clean(d.desc) || clean(d.story) || clean(d.tip);
  if (tell) out.push({ k: "tell", q: `Как рассказать гостю о «${name}»?`, a: cut(tell) });
  const pair = clean(d.pairing) || clean(d.pair);
  if (pair) out.push({ k: "pair", q: `Что предложить к «${name}»?`, a: cut(pair, 120) });
  if (!out.length) out.push({ k: "tell", q: `Расскажи о «${name}»`, a: "Что знает о блюде: из чего, как подаём, кому советовать" });
  return out.slice(0, Math.max(1, max));
}

/** Блюда кухни: еда, не архив (стоп — тоже: о блюде в стопе гостю тоже рассказывают). */
export const kitchenDishes = (dishes) => (dishes || []).filter((d) => isFood(d));

const rndOf = (seed) => { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
const shuffled = (a, R) => { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };

/**
 * Набор блюд для проверки. kind: check — по меню (новинки и слабые первыми, остальное вперемешку, CHECK_SIZE блюд),
 * novelty — новинки после печати человека (seal.need), pass — одно блюдо (dishId).
 */
export function checkSet(kind, dishes, { seal = null, weakIds = [], dishId = null, seed = Date.now(), size = CHECK_SIZE, now = Date.now() } = {}) {
  const food = kitchenDishes(dishes);
  if (kind === "pass") { const d = food.find((x) => String(x.id) === String(dishId)); return d ? [d] : []; }
  if (kind === "novelty") { const st = sealState(seal, dishes, now); return st.need.slice(0, NOVELTY_MAX); }
  const R = rndOf(seed), pick = [], seen = new Set();
  const add = (d) => { if (d && !seen.has(String(d.id)) && pick.length < size) { seen.add(String(d.id)); pick.push(d); } };
  shuffled(food.filter((d) => d.isNew && d.addedAt && now - d.addedAt < 30 * 864e5), R).slice(0, 3).forEach(add);
  for (const id of weakIds.slice(0, 2)) add(food.find((x) => String(x.id) === String(id)));
  shuffled(food, R).forEach(add);
  return pick;
}

/** Процент как на сервере: сумма отметок из максимума (по 2 за вопрос). */
export function checkScore(items) {
  let sum = 0, n = 0;
  for (const it of items || []) for (const m of (it && it.marks) || []) { sum += Number(m) || 0; n++; }
  return n ? Math.round((100 * sum) / (2 * n)) : 0;
}
export const checkPassed = (score) => score >= MC_PASS;
/** Блюдо «не дотянул»: меньше 75% по его вопросам. */
export const itemMissed = (it) => { const m = (it && it.marks) || []; return m.length > 0 && m.reduce((s, x) => s + (Number(x) || 0), 0) * 4 < 3 * 2 * m.length; };

/**
 * Печать человека: seal с сервера ({ at, by, pos, score, ok: [id подтверждённых после] }) и меню →
 * { has, at, by, pos, score, need: блюда, добавленные после печати и не подтверждённые }.
 */
export function sealState(seal, dishes, now = Date.now()) {
  if (!seal || !(Number(seal.at) > 0)) return { has: false, need: [] };
  const at = Number(seal.at), ok = new Set((Array.isArray(seal.ok) ? seal.ok : []).map(String));
  const need = kitchenDishes(dishes).filter((d) => Number(d.addedAt) > at && Number(d.addedAt) <= now + 864e5 && !ok.has(String(d.id)));
  return { has: true, at, by: clean(seal.by), pos: String(seal.pos || ""), score: Number(seal.score) || 0, need };
}
export const POS_WORD = { chef: "шеф", sous_chef: "су-шеф" };
/** «Принято шефом · Алексей Громов · 4 декабря» */
export function sealLine(st) {
  if (!st || !st.has) return "";
  const who = POS_WORD[st.pos] === "су-шеф" ? "Принято су-шефом" : "Принято шефом";
  let day = "";
  try { day = new Date(st.at).toLocaleDateString("ru-RU", { day: "numeric", month: "long" }); } catch (e) { day = ""; }
  return [who, st.by, day].filter(Boolean).join(" · ");
}
/** «Подтвердить 2 новинки» */
export const needLine = (n) => (n > 0 ? "Подтвердить " + n + " " + plural(n, "новинку", "новинки", "новинок") : "");

/**
 * Слабые блюда для главной шефа: где зал ошибается на проверках (misses из kitchen_people: { id, asked, miss })
 * и где не уверен в «Знаю?» (menu_know_team: dishes { id, weak, known, seen }, n). Только живые блюда меню.
 * → [{ id, name, miss, asked, weak, line }] по убыванию.
 */
export function kitchenWeak(misses, know, dishes, max = 3) {
  const food = kitchenDishes(dishes).filter((d) => !d.stop);
  const mBy = new Map((misses || []).filter((x) => x && x.id != null).map((x) => [String(x.id), x]));
  const kBy = new Map(((know && know.dishes) || []).filter((x) => x && x.id != null).map((x) => [String(x.id), x]));
  return food.map((d) => {
    const m = mBy.get(String(d.id)) || {}, k = kBy.get(String(d.id)) || {};
    const miss = Number(m.miss) || 0, asked = Number(m.asked) || 0, weak = Number(k.weak) || 0;
    return { id: String(d.id), name: clean(d.name), miss, asked, weak, score: miss * 2 + weak };
  }).filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || b.miss - a.miss || a.name.localeCompare(b.name, "ru"))
    .slice(0, max)
    .map((r) => ({ ...r, line: [r.miss ? "на проверках не дотянули " + r.miss + " из " + r.asked : "", r.weak ? "не уверены " + r.weak : ""].filter(Boolean).join(" · ") }));
}

// ── дегустация ──
export const TASTE_MAX = 3;
export const validTime = (s) => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(s || ""));
const minOf = (s) => { const m = /^(\d{2}):(\d{2})$/.exec(String(s || "")); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
/** Дегустации с сервера → чистый список (правило — в lib/menu-repeat.js: там их копия на телефоне) */
export { normTastes };
/** soon — ещё не время; after — время пришло (можно отвечать на вопросы) */
export function tasteState(t, now = new Date()) {
  const m = minOf(t && t.at);
  if (m == null) return "soon";
  return now.getHours() * 60 + now.getMinutes() >= m ? "after" : "soon";
}
/** Ближайшее время для новой дегустации: через час, округлённое до получаса, не позже 22:30 */
export function nextTasteTime(now = new Date()) {
  let m = now.getHours() * 60 + now.getMinutes() + 60;
  m = Math.ceil(m / 30) * 30;
  if (m > 22 * 60 + 30) m = 22 * 60 + 30;
  return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
}
/** Вопросы после дегустации: та же викторина меню (с вариантами), только про это блюдо; до трёх. */
export function tasteQuiz(dishId, dishes, seed = 1) {
  if (dishId == null) return [];
  return buildMenuQuiz(dishes, { total: 3, rnd: rndOf(seed), only: dishId });
}
