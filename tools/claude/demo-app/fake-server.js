// tools/claude/demo-app/fake-server.js — v97 (Доп. 410): сервер приложения в памяти: для демо целиком (в странице, вместо
// Supabase) и для e2e-v97 (в скрипте проверки). Те же ответы, что у этапов на сервере: вход по токену (whoami, my_state),
// меню (menu_get, menu_set), график (schedule_load, schedule_save_month), брифинг (brief_today, brief_publish) и чат
// (этап 38: переписка, смены — отдать, поменяться, «Ищем в смену», заявки на месяц для «Графика», карточка коллеги,
// задания, «Поделиться», опросы, стоп-лист из чата и из Меню, брифинг и «График готов» карточкой).
// v99 (Доп. 412): этап 39: вход через Telegram (tg_login), упоминания (mentions, ment в списке чатов, бот упомянутым),
// поиск (chat_search), «Опаздываю» (chat_late, chat_late_ok, late_month), календарь (cal_key, cal_feed) и «Сервер»
// (server_check, owner_tg_setup). Сообщения бота в Telegram — через opts.ping (демо показывает их как уведомление).
// Чего здесь нет, на то ответ «функции нет» (PGRST202): приложение прячет это, как без SQL-этапа.
// Состояние — обычный объект (JSON): демо хранит его в localStorage и переживает смену человека и перезагрузку.
import { cardSummary, shiftLogLine } from "../../../lib/chat-smart.js";
import { mentionNames } from "../../../lib/chat-mention.js";
import { lateMinText } from "../../../lib/late.js";
import { morningText, morningKb } from "../../../lib/morning.js";   // v106: «Утро руководителя» — текст, как у сервера
import { dayNeed as sdNeed } from "../../../lib/schedule-days.js";   // v216: сколько людей в день, как этапы 70 и 72
import { focusFromPayload, memoOf, NB_KEEP_DAYS, NB_STEP_IDS, NB_BUDDY_STEPS } from "../../../lib/newbie.js";   // v107: новичок, как этап 41
import { cheersDue, joinedOf, cheerDm, thxPing, cutText, THX_MAX, THX_DAY_MAX, BOT_NAME } from "../../../lib/team-warm.js";   // v108: как этап 42
import { pointsOf } from "../../../lib/activity.js";   // v109: очки дня — как _sa_day_points этапа 24
import { gainText, gainKb, monthAdd } from "../../../lib/gain.js";   // v109: «Что дало обучение», как этап 43
import { pushTextOf, pushActsOf, pushNew, pushCut, pushBody } from "../../../lib/push-text.js";   // v137: уведомление на телефон, как этап 48; v229 — этап 80
import { CN_KIND_IDS, CN_TRACKS, CN_PUBLIC, cleanQuestion } from "../../../lib/concept.js";   // v139: «О нас», как этап 49
import { orgSeed, venueOp, positionOp, cleanName } from "../../../lib/org-model.js";
import { DEMO_NET } from "./net-seed.js";
import { DEMO_NUTRITION } from "./nutrition-seed.js";   // v211: ведомость КБЖУ — у заведения на сервере   // v210: сеть демо — здесь, в приложении встроенного списка нет   // v198: заведения и должности, как этап 61
import { lcLevel, lcCan, lcScore, LC_TRACKS, pointsScore, marksOf } from "../../../lib/live-check.js";   // v200: живая проверка, как этап 63; v201 — этап 64; v202 — этап 65

const clone = (x) => JSON.parse(JSON.stringify(x));
const addD = (iso, n) => { const [y, m, d] = iso.split("-").map(Number); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); };
const dowOf = (iso) => { const [y, m, d] = iso.split("-").map(Number); return new Date(Date.UTC(y, m - 1, d)).getUTCDay(); };
const WD_S = ["вс", "пн", "вт", "ср", "чт", "пт", "сб"];
const dshort = (iso) => WD_S[dowOf(iso)] + " " + Number(iso.slice(8));
const dayN = (iso) => String(Number(iso.slice(8)));
const hh = (v) => String(v > 24 ? v - 24 : v).padStart(2, "0") + ":00";
const toks = (s) => String(s || "").toLowerCase().replace(/ё/g, "е").split(/\s+/).filter(Boolean).sort().join(" ");
const nm = (s) => { const w = String(s || "").trim().split(/\s+/); return w[1] ? w[0] + " " + w[1][0] + "." : w[0] || ""; };
// «суббота, 8 ноября» (как _sa_chat_dlong)
const WD_L = ["воскресенье", "понедельник", "вторник", "среда", "четверг", "пятница", "суббота"];
const MON_G = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"];
const dLong = (iso) => { const d = new Date(iso + "T12:00:00Z"); return WD_L[d.getUTCDay()] + ", " + d.getUTCDate() + " " + MON_G[d.getUTCMonth()]; };
const cut = (s, n) => { const t = String(s == null ? "" : s).replace(/\s+/g, " ").trim(); return t.length > n ? t.slice(0, n - 1).trimEnd() + "…" : t; };
const ID_RE = /^[A-Za-z0-9_.:-]{1,80}$/;
const lowE = (s) => String(s || "").toLowerCase().replace(/ё/g, "е");
const reEsc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const hhmm = (mins) => { const v = ((Math.round(mins) % 1440) + 1440) % 1440; return String(Math.floor(v / 60)).padStart(2, "0") + ":" + String(v % 60).padStart(2, "0"); };
const hex32 = () => Array.from({ length: 32 }, () => "0123456789abcdef"[Math.floor(Math.random() * 16)]).join("");
export const LEADS = ["manager", "senior", "owner", "admin", "service_manager", "head"];
export const isLead = (p) => !!p && (!!p.is_admin || LEADS.includes(p.position));
// v247 (Доп. 573): кухня — шеф и су-шеф (как supabase-stage84-kitchen.sql: _sa_kitchen, _sa_menu_lead): меню и стоп-лист,
// «Как команда знает меню» и просьбы — как у руководителя; график, команда и прочее — нет
export const KITCHEN = ["chef", "sous_chef"];
export const isKitchen = (p) => !!p && KITCHEN.includes(String(p.position || "").toLowerCase());
export const menuLead = (p) => isLead(p) || isKitchen(p);
export const full = (p) => (p.name + " " + (p.surname || "")).trim();
export const SPOS = { manager: ["менеджер", "менеджеры"], host: ["хостес", "хостес"], bar: ["бар", "бармены"], waiter: ["официант", "официанты"] };
const POS_OF = { manager: "manager", senior: "manager", hostess: "host", bartender: "bar", senior_bartender: "bar", waiter: "waiter" };

export const SHIFTS = [{ k: "У", name: "Утро", from: 10, to: 18 }, { k: "Д", name: "День", from: 12, to: 20 }, { k: "В", name: "Вечер", from: 16, to: 24 }];

/**
 * opts: { today: "ГГГГ-ММ-ДД", rest, people: [сотрудник], tok: { токен: id }, sstaff: [строка графика], cfg, plan: { sid: { смещение дня: буква } },
 *   menu: [блюдо], state (сохранённое S), clock: () => Date.now() }
 */
// v231 (этап 81, _sa_next_line): строка о следующем уроке — как на сервере
export function nextLineDemo(nx) {
  if (!nx || typeof nx !== "object" || nx.done || !/^[A-Za-z0-9_.:-]{1,80}$/.test(String(nx.id || "")) || !nx.t) return null;
  const what = nx.k === "quiz" ? "тест" : nx.k === "practice" ? "практика" : "урок";
  const head = nx.k === "practice" ? (nx.first ? "Первая практика ждёт: «" : "Следующая практика ждёт: «") : (nx.first ? "Первый " : "Следующий ") + what + " ждёт: «";
  const pl = (n) => { const a = n % 100, b = n % 10; return a > 10 && a < 20 ? "шагов" : b > 1 && b < 5 ? "шага" : b === 1 ? "шаг" : "шагов"; };
  let t = head + nx.t + "»" + (nx.m ? ", " + nx.m + " мин" : "") + ".";
  if (!nx.first && nx.left === 1) t += " Это последний шаг раздела.";
  else if (!nx.first && nx.left > 1) t += " До конца раздела " + nx.left + " " + pl(nx.left) + ".";
  return t;
}

export function makeServer(opts) {
  const TODAY = opts.today, D = (n) => addD(TODAY, n), R0 = opts.rest;
  const PEOPLE = opts.people, TOK = opts.tok || {}, SSTAFF = opts.sstaff, CFG = opts.cfg;
  const SH = (CFG && CFG.shifts) || SHIFTS;
  const clock = opts.clock || (() => Date.now());
  // v199 (этап 62): объявлены до всего остального — rpc зовут уже при создании сервера. У сети на один запрос org_view — выбранное заведение (как sa.lens у _sa_caller)
  let LENS = null;
  // v199: opts.net2 (__demo_net) — в сети второе заведение «Порт» и два сданных там теста
  const NET2_SCORES = [
    { id: 11, name: "Игорь", surname: "Портов", restaurant: "Порт", role: "seasonal", position: "waiter", quiz_id: "s0-q", score: 6, total: 12, updated_at: new Date(clock() - 3600e3).toISOString() },
    { id: 12, name: "Лена", surname: "Морская", restaurant: "Порт", role: "seasonal", position: "waiter", quiz_id: "s0-q", score: 12, total: 12, updated_at: new Date(clock() - 7200e3).toISOString() },
  ];
  const pingRaw = opts.ping || (() => {});   // v99: «бот пишет в Telegram»: (кому, текст, кнопки, чат, сообщение)
  const pushOut = opts.push || (() => {});   // v137: уведомление на телефон: (кому, { t, b, go, badge, c, a, k })
  // v137 (этап 48): сообщение бота — и на телефон; «только телефон» и «чат» без Telegram — Telegram молчит. Доп. 451: бот
  // написал в Telegram о переписке — просто текст боту в ближайшие 30 минут уйдёт туда (tg.quick, как sa_push_tglast);
  // написал о другом — забыть
  function ping(to, text, acts, chat, msg, o) {
    if (!pushRoute(to, text, acts, chat, msg, o)) return;
    if (chat != null) S.push.tglast[to] = { chat, msg: msg == null ? null : msg, at: clock() };
    else delete S.push.tglast[to];   // последнее сообщение бота — не о переписке: просто текст снова не уходит в чат
    pingRaw(to, text, acts, chat, msg, o);
  }
  const now = () => new Date(clock()).toISOString();
  const S = opts.state || {
    chats: [{ id: 1, kind: "team", rest: R0, pin: null }, { id: 2, kind: "leads", rest: R0, pin: null }, { id: 3, kind: "net", rest: "", pin: null }],
    msgs: [], reads: {}, photos: {}, seq: 100, pseq: 500, votes: {}, progress: clone(opts.progress || {}), quizzes: clone(opts.quizzes || {}), tg: [], menu: clone(opts.menu || []), months: {}, saved: [],
    brief: null, briefSent: 0, log: [], wishes: {},
    som: clone(opts.som || []),   // v132: журнал Сомелье (этап 47)
  };
  // v99: этап 39 (состояние из прошлых версий демо — без этих полей)
  S.late = S.late || {}; S.cal = S.cal || {}; S.seen = S.seen || {}; S.tgAuth = S.tgAuth || {}; S.allAt = S.allAt || {};
  // v141 (Доп. 458): брифинги по дням и итог гоу-листа (этап 50). opts.briefDays: { "ГГГГ-ММ-ДД" или смещение дня ("-1"): { data, author,
  // go_sold, reads } } — вчерашний брифинг с гоу-листом для «Как вчера» и «Утра руководителя». Прежний вид (v106) — массив
  // прочитавших: { "-1": [id, …] } — остаётся как был
  if (!S.briefDays) {
    S.briefDays = {};
    for (const [k, v] of Object.entries(opts.briefDays || {})) {
      const key = /^-?\d+$/.test(k) ? D(Number(k)) : k;
      S.briefDays[key] = Array.isArray(v) ? { reads: v } : { ...clone(v), reads: Array.isArray(v && v.reads) ? v.reads : [], go_at: (v && v.go_at) || (v && v.go_sold ? now() : null) };
    }
  }
  // v125 (Доп. 438): этап 44 — тренировка по винам на сервере. opts.wineProg: { id сотрудника: { passed, opened, известное…,
  // passedAt / openedAt / statsAt / quizAt — смещение в днях от сейчас } }
  // v127 (Доп. 440): этап 45 — то же для крепкого (S.spirit, opts.spiritProg)
  const seedProg = (key, prog) => {
    if (S[key]) return;
    S[key] = {};
    const t = (d) => (d == null ? null : new Date(clock() + d * 864e5).toISOString());
    for (const [id, r] of Object.entries(prog || {})) {
      const e = PEOPLE.find((x) => x.id === id); if (!e) continue;
      const at = [r.passedAt, r.openedAt, r.statsAt, r.quizAt].filter((x) => x != null);
      S[key][e.restaurant + "|" + id] = { passed: r.passed || [], passedAt: t(r.passedAt), opened: r.opened || [], openedAt: t(r.openedAt),
        known: r.known ?? null, total: r.total ?? null, glassKnown: r.glassKnown ?? null, glassTotal: r.glassTotal ?? null, statsAt: t(r.statsAt),
        quizRight: r.quizRight ?? null, quizOf: r.quizOf ?? null, quizAt: t(r.quizAt), at: at.length ? t(Math.max(...at)) : t(0) };
    }
  };
  seedProg("wine", opts.wineProg);
  seedProg("spirit", opts.spiritProg);
  S.srv = S.srv || { hook: false, last: null, app: null, code: null };
  // v106 (этап 40): «Утро руководителя»: настройки, кто подключил Telegram, «спасибо» гостей и занятия по дням (смещения от
  // сегодня), прочтения брифинга прошлых дней, чек-листы по дням. Состояние прошлых версий демо — из opts.
  S.morning = S.morning || {}; S.morningNow = S.morningNow || {}; S.nudged = S.nudged || {};
  S.tgLinked = S.tgLinked || (opts.tgLinked || []).slice();
  // v137 (Доп. 450, этап 48): уведомления на телефон — подписки (до пяти на человека), «куда присылать», «чат» без Telegram
  // (pseudo: человек в tgLinked, но Telegram у него нет), выключенные напоминания в Telegram (tgOff), пробные, время доставки
  S.push = S.push || { subs: {}, ch: {}, pseudo: {}, tgWasOff: {}, test: {}, okAt: null };
  S.push.acts = S.push.acts || {}; S.push.tglast = S.push.tglast || {};   // Доп. 451: кнопки уведомлений (ключ → что), Telegram
  S.tgOff = S.tgOff || {};
  // уже включили на телефоне (opts.pushSubs: id сотрудника); без Telegram — «чат» без Telegram
  if (!S.push.seeded) {
    S.push.seeded = 1;
    for (const id of opts.pushSubs || []) {
      S.push.subs[id] = [{ endpoint: "https://web.push.apple.com/demo-" + id, ua: "iPhone", at: new Date(clock() - 2 * 864e5).toISOString() }];
      if (!S.tgLinked.includes(id)) { S.tgLinked.push(id); S.push.pseudo[id] = true; }
    }
  }
  S.nprefs = S.nprefs || {}; S.nquiet = S.nquiet || {};
  const pushHas = (id) => !!(S.push.subs[id] && S.push.subs[id].length);
  const tokId = (id) => Object.keys(TOK).find((k) => TOK[k] === id) || null;
  function pushGo(chat, msg, o) {
    const k = o && Array.isArray(o.kb) && o.kb[0] && o.kb[0][0];
    if (k && k.go) return String(k.go);
    if (o && o.go) return String(o.go);
    return chat != null ? "chat_" + chat + (msg != null ? "_" + msg : "") : "";
  }
  // кнопки бота демо ({ text, late } — «Принято», { text, take } — «Забрать» / «Выйду», { text, go } — «Иду») → ряд кнопок Telegram
  const rowsOf = (acts) => (Array.isArray(acts) && acts.length ? [acts.map((a) => ({ text: a.text,
    callback_data: a.late ? "cl:" + a.late : a.take ? "ct:" + a.take : a.go ? "cg:" + a.go : "" }))] : null);
  const hex64 = () => Array.from({ length: 64 }, () => "0123456789abcdef"[Math.floor(Math.random() * 16)]).join("");
  // Доп. 451 (как _sa_push_send): сообщение из переписки — заголовок с числом новых, c — чат, касание — к ответу (…_r);
  // кнопки — с ключом (S.push.acts, нажатие — pushAct)
  function pushSend(id, text, go, acts) {
    const x = pushTextOf(text); if (!x) return;
    const tk = tokId(id), u = tk ? rpc("chat_unread", { p_token: tk }) : null;
    let g = go || "", c = null, t = x.t;
    if (x.m && /^chat_\d{1,12}(_\d{1,15})?$/.test(g)) c = Number(g.split("_")[1]);
    if (x.m && /^chat_\d{1,12}_\d{1,15}$/.test(g)) g += "_r";
    if (c != null) {
      const n = S.msgs.filter((m) => m.chat === c && !m.del && m.emp !== id && m.id > ((S.reads[c] || {})[id] || 0)).length;
      if (n > 1) t = pushCut(t, 64) + " · " + pushNew(n);
    }
    const out = { t, b: x.b, go: g, badge: u && u.ok ? u.unread : 0 };
    if (c != null) out.c = c;
    const a = pushActsOf(rowsOf(acts), go || "", x.m);
    if (a) { const k = hex64(); S.push.acts[k] = { emp: id, acts: a, at: clock(), used: false }; out.a = a.map((v) => ({ a: v.a, t: v.t })); out.k = k; }
    S.push.okAt = now();
    pushOut(id, out);
  }
  function pushRoute(to, text, acts, chat, msg, o) {   // → писать ли в Telegram
    if (!pushHas(to)) return !S.tgOff[to];
    const ch = S.push.ch[to] || "both", pseudo = !!S.push.pseudo[to];
    if (pseudo || ch !== "tg") pushSend(to, text, pushGo(chat, msg, o), acts);
    return !pseudo && ch !== "push";
  }
  function pushUnlink(id) {
    if (pushHas(id)) return;
    if (S.push.pseudo[id]) { S.tgLinked = S.tgLinked.filter((x) => x !== id); delete S.push.pseudo[id]; }
    if (S.push.tgWasOff[id] && S.push.ch[id] === "push") S.tgOff[id] = true;
    delete S.push.tgWasOff[id]; S.push.ch[id] = "both";
  }
  function pushState(p, ep) {
    const subs = S.push.subs[p.id] || [], pseudo = !!S.push.pseudo[p.id], linked = S.tgLinked.includes(p.id) && !pseudo;
    const r = { ok: true, key: "BDemoDemoDemoDemoDemoDemoDemoDemoDemoDemoDemoDemoDemoDemoDemoDemoDemoDemoDemoDemoDemoDemoD", bot: true, n: subs.length,
      here: !!ep && subs.some((x) => x.endpoint === ep), channel: S.push.ch[p.id] || "both", tg: linked && !S.tgOff[p.id], tg_linked: linked, pseudo };
    if (p.is_admin) {
      const all = Object.values(S.push.subs).reduce((a, l) => a + l.length, 0);
      r.srv = { subs: all, people: Object.values(S.push.subs).filter((l) => l.length).length, pseudo: Object.keys(S.push.pseudo).length, ok_at: S.push.okAt, err: null, err_at: null, url: true };
    }
    return r;
  }
  S.thanks = S.thanks || (opts.thanks || []).map((t, i) => ({ id: i + 1, emp: t.emp, day: D(t.at), text: t.text || "", hidden: !!t.hidden, at: D(t.at) + "T" + (t.time || "19:00") + ":00" }));
  S.learn = S.learn || Object.fromEntries(Object.entries(opts.learn || {}).map(([id, offs]) => [id, offs.map((n) => D(n))]));
  S.briefDays = S.briefDays || Object.fromEntries(Object.entries(opts.briefDays || {}).map(([n, reads]) => [D(Number(n)), { reads }]));
  S.cl = S.cl || Object.fromEntries(Object.entries(opts.checklists || {}).map(([n, v]) => [D(Number(n)), v]));
  // v107 (этап 41): новички — когда пришёл (смещение дня), наставник, свои шаги и подтверждения наставника, карточки
  // «Знакомьтесь» и «самостоятельная смена», памятка заведения, собеседования «Берём» (cands: aiScores или topics)
  const nbSeed = !S.nb;
  S.nb = S.nb || Object.fromEntries((opts.newbies || []).map((n) => [n.emp, { started: D(n.started || 0), added: n.added || null, cand: n.cand == null ? null : n.cand,
    buddy: n.buddy || null, buddyBy: n.buddyBy || null, checked: Object.fromEntries((n.checked || []).map((x) => [x, D(n.started || 0) + "T10:00:00Z"])),
    confirm: Object.fromEntries(Object.entries(n.confirm || {}).map(([k, v]) => [k, { by: v.by, name: v.name, at: D(v.at || 0) + "T21:00:00Z" }])),
    hello: null, helloAt: null, solo: n.solo != null ? D(n.solo) + "T12:00:00.000Z" : null, soloBy: null, soloName: null, soloMsg: null, off: false }]));   // v109: solo — давно вышел на самостоятельную
  S.nbMemo = S.nbMemo || clone(opts.nbMemo || {});
  S.cands = S.cands || (opts.cands || []).map((c) => ({ ...clone(c), date: D(c.at || 0) }));
  // v108 (этап 42): «спасибо» от коллег (строка на автора карточки и на каждого «Тоже спасибо»), праздники дня
  // («сотрудник|день|повод» → сообщение). Состояние прошлых версий демо — без этих полей: засеять (opts.peerThanks)
  const warmSeed = !S.thx;
  S.thx = S.thx || []; S.cheers = S.cheers || {}; S.thxSeq = S.thxSeq || 0;
  // v109 (этап 43): «Что дало обучение» — журнал занятий по дням (как emp_learning с телефонов: { сотрудник: { день: запись } };
  // opts.activity — смещения дней от сегодня) и ответы в тестах (как quiz_events; opts.quiz — смещение дня, урок, сколько
  // ответов и сколько из них неверных). Состояние прошлых версий демо — без этих полей.
  S.act = S.act || Object.fromEntries(Object.entries(opts.activity || {}).map(([id, days]) => [id, Object.fromEntries(Object.entries(days).map(([n, r]) => [D(Number(n)), { ...r }]))]));
  S.quiz = S.quiz || (opts.quiz || []).flatMap((q) => Array.from({ length: q.n || 1 }, (_, i) => ({ emp: q.emp, rest: (PEOPLE.find((e) => e.id === q.emp) || {}).restaurant || R0,
    lesson: q.lesson || "", day: D(q.at || 0), at: D(q.at || 0) + "T" + (q.time || "13:00") + ":00", ok: i >= (q.w || 0) })));
  S.gainNow = S.gainNow || {};
  const monOf = (iso) => { const mk = iso.slice(0, 7); return S.months[mk] || (S.months[mk] = { plan: {}, locks: {}, days: {}, facts: {} }); };
  if (!opts.state) for (const [sid, row] of Object.entries(opts.plan || {})) for (const [n, k] of Object.entries(row)) { const iso = D(Number(n)); const mo = monOf(iso); (mo.plan[sid] = mo.plan[sid] || {})[dayN(iso)] = k; }
  // пожелания: { "ГГГГ-ММ": [{ staff_id, day, kind: "off" | "hard" }] }; opts.wishes — смещение дня от сегодня
  if (!opts.state) for (const w of opts.wishes || []) { const iso = D(w.at); (S.wishes[iso.slice(0, 7)] = S.wishes[iso.slice(0, 7)] || []).push({ staff_id: w.sid, day: Number(dayN(iso)), kind: w.kind || "off" }); }
  const who = (id) => PEOPLE.find((e) => e.id === id) || null;
  const visible = (c, p) => !!c && (c.kind === "net" ? isLead(p) : c.kind === "dm" || c.kind === "group" ? c.members.includes(p.id) && (c.kind === "dm" || c.rest === p.restaurant)
    : c.rest === p.restaurant && (c.kind === "team" || isLead(p)));
  const members = (c) => PEOPLE.filter((e) => (c.kind === "net" ? isLead(e) : c.kind === "dm" || c.kind === "group" ? c.members.includes(e.id) : e.restaurant === c.rest && (c.kind === "team" || isLead(e))));
  const rd = (c, e) => ((S.reads[c.id] || {})[e] || 0);
  const setRead = (c, e, v) => { S.reads[c.id] = S.reads[c.id] || {}; S.reads[c.id][e] = Math.max(rd(c, e), v); };
  const msgOf = (id) => S.msgs.find((m) => m.id === Number(id));
  const chatOf = (id) => S.chats.find((c) => c.id === Number(id));
  const teamOf = (rest) => S.chats.find((c) => c.kind === "team" && c.rest === rest) || null;
  const quote = (q) => (q ? { id: q.id, emp: q.emp, name: q.name, kind: q.kind, body: q.del ? "" : q.body, photo: q.kind === "photo", del: q.del } : null);
  const J = (m) => ({ id: m.id, chat: m.chat, emp: m.emp, name: m.name, rest: m.rest, body: m.del ? "" : m.body, kind: m.kind, call: m.kind === "call" && !m.del ? m.call : null,
    photo: m.kind === "photo" && !m.del ? m.photo : null, reply: m.reply && !m.del ? quote(msgOf(m.reply)) : null, reacts: m.del ? [] : m.reacts.map((x) => ({ ...x })),
    at: m.at, edited: !!m.edited && !m.del, del: m.del, card: ["card", "ai", "sys"].includes(m.kind) && !m.del && m.card ? clone(m.card) : null });
  const put = (c, p, body, extra = {}) => { const t = now(); const m = { id: ++S.seq, chat: c.id, emp: p.id, name: full(p), rest: p.restaurant, body, kind: "text", call: null, photo: null, reply: null, reacts: [], edited: false, del: false, at: t, upd: t, ...extra };
    if (m.kind === "text" || m.kind === "photo") m.ment = mentionsOf(c, p, body);
    S.msgs.push(m); setRead(c, p.id, m.id); seenNow(c, p.id); if (m.ment) mentionPings(c, p, m); notifyK(c, p, m); return m; };
  // v99: упоминания — как _sa_chat_ment_parse: участники чата (кроме автора) и «all» — «@все» руководителя; в личной — никого
  function mentionsOf(c, p, body) {
    if (!c || c.kind === "dm" || String(body || "").indexOf("@") < 0) return null;
    const b = lowE(body), W = "а-яеa-z0-9_", out = [];
    for (const n of mentionNames(members(c).map((e) => ({ id: e.id, name: full(e), pos: e.position })))) {
      if (n.id === p.id) continue;
      if (new RegExp("(^|[^" + W + "])@" + reEsc(lowE(n.disp)) + "($|[^" + W + "])").test(b)) out.push(n.id);
    }
    if (isLead(p) && new RegExp("(^|[^" + W + "])@(все|всем|all)($|[^" + W + "])").test(b)) out.push("all");
    return out.length ? out : null;
  }
  // v99: кто сейчас в чате (открыт минуту назад), тому бот не пишет (как _sa_chat_pingk)
  function seenNow(c, id) { S.seen[c.id + "|" + id] = clock(); }
  function pingK(c, to, text, acts, msg) { if (!to || clock() - (S.seen[c.id + "|" + to] || 0) < 60000) return false; ping(to, text, acts || null, c.id, msg || null); return true; }
  const placeOf = (c) => ({ team: "Вся команда", leads: "Старшие", net: "Руководители сети" }[c.kind] || c.title || "Чат");
  // v137 (Доп. 451): как _sa_chat_notify этапа 38 — собеседнику в личной, в группе — автору сообщения, на которое ответили
  // (кого упомянули, тем уже написали)
  function notifyK(c, p, m) {
    if (m.kind !== "text" && m.kind !== "photo") return;
    // v229 (этап 80): сообщение — целиком, со своими строками (раньше 300 знаков одной строкой)
    const what = m.kind === "photo" ? "Фото" + (m.body ? ": " + pushBody(m.body, 880) : "") : pushBody(m.body, 900), ment = m.ment || [];
    if (c.kind === "dm") {
      const peer = (c.members || []).find((x) => x !== p.id);
      if (peer && !ment.includes(peer)) pingK(c, peer, full(p) + " пишет тебе:\n" + what, null, m.id);
      return;
    }
    const q = m.reply ? msgOf(m.reply) : null;
    if (q && q.emp !== p.id && ["text", "photo", "call"].includes(q.kind) && members(c).some((e) => e.id === q.emp) && !ment.includes(q.emp) && !ment.includes("all"))
      pingK(c, q.emp, full(p) + " отвечает тебе в «" + placeOf(c) + "»:\n" + what, null, m.id);
  }
  function mentionPings(c, p, m) {
    const what = m.kind === "photo" ? "Фото" + (m.body ? ": " + pushBody(m.body, 880) : "") : pushBody(m.body, 900);   // v229: как этап 80
    const ids = m.ment.filter((x) => x !== "all" && x !== p.id);
    ids.forEach((x) => pingK(c, x, nm(full(p)) + " упоминает тебя в «" + placeOf(c) + "»:\n" + what, null, m.id));
    if (m.ment.includes("all") && !(clock() - (S.allAt[c.id] || 0) < 600000)) {
      S.allAt[c.id] = clock();
      members(c).filter((e) => e.id !== p.id && !ids.includes(e.id)).forEach((e) => pingK(c, e.id, nm(full(p)) + " пишет всем в «" + placeOf(c) + "»:\n" + what, null, m.id));
    }
  }
  const touch = (m) => { m.upd = now(); };
  const unread = (c, p) => S.msgs.filter((m) => m.chat === c.id && !m.del && m.emp !== p.id && m.id > rd(c, p.id)).length;
  const callFor = (m, p) => m.kind === "call" && !m.del && m.emp !== p.id && (m.call.who === "person" ? m.call.emp === p.id : m.call.who === "lead" ? isLead(p) : ({ host: ["hostess"], bar: ["bartender"], waiter: ["waiter"] }[m.call.who] || []).includes(p.position));
  const calls = (p) => S.msgs.filter((m) => callFor(m, p) && !(m.call.going || []).length && !m.call.passed && !m.call.done && clock() - Date.parse(m.at) < 600000).map(J);   // v213: без переданных дальше; v215: и без «На месте»
  // v213 (Доп. 539): очередь официантов на сегодня (этап 69): [{ id, away, out }] по ресторану; opts.noStage69 — этапа нет
  // v215 (Доп. 541): очередь составляет хостес по приходу — сама утром не собирается
  // этап 71: официант для очереди — по роли в графике (sstaff.pos), а кого в графике нет — по должности
  const qWaiter = (e) => { const st = staffOf(e.id), sp = st && st.pos; return sp ? sp === "waiter" : e.position === "waiter"; };
  const qOrd = (rest) => {
    S.queue = S.queue || {};
    const ws = PEOPLE.filter((e) => e.restaurant === rest && qWaiter(e) && e.status !== "fired");
    S.queue[rest] = (S.queue[rest] || []).filter((x, i, a) => ws.some((e) => e.id === x.id) && a.findIndex((y) => y.id === x.id) === i)
      .map((x) => ({ id: x.id, away: !!x.away, out: !!x.out, stay: !!x.stay, here: !!x.here }));
    return S.queue[rest];
  };
  // этап 73: часы смены сегодня (to после полуночи — 25, 26), минуты дня заведения (с 6 утра), смена кончилась без «Остался»
  const qHrs = (e) => { const s = staffOf(e.id), sh = s ? def(code(String(s.id), TODAY)) : null;
    return sh && !sh.extra ? { from: sh.from, to: sh.to <= sh.from ? sh.to + 24 : sh.to } : { from: null, to: null }; };
  const qMin = () => { const t = new Date(clock()), m = t.getHours() * 60 + t.getMinutes(); return m < 360 ? m + 1440 : m; };
  // этап 74: вне смены — и до неё (больше чем за полчаса, без «Пришёл»)
  const qOver = (x) => { const h = qHrs(who(x.id) || { id: x.id }), m = qMin();
    return (!x.stay && h.to != null && m >= h.to * 60) || (!x.here && h.from != null && m < h.from * 60 - 30); };
  const qCan = (p) => isLead(p) || p.position === "hostess";
  const qJson = (p, rest) => {
    const ord = qOrd(rest);
    return { ok: true, day: TODAY, edit: qCan(p), min: qMin(), list: ord.map((x) => ({ id: x.id, name: full(who(x.id)), away: !!x.away, out: !!x.out, stay: !!x.stay, here: !!x.here, ...qHrs(who(x.id)) })),
      others: PEOPLE.filter((e) => e.restaurant === rest && qWaiter(e) && e.status !== "fired" && !ord.some((x) => x.id === e.id)).map((e) => ({ id: e.id, name: full(e), ...qHrs(e) }))
        .sort((a, b) => (a.from == null) - (b.from == null) || (a.from || 0) - (b.from || 0) || a.name.localeCompare(b.name, "ru")) };
  };
  const qMove = (rest, id, firstPlace) => {
    const e = who(id); if (!e || e.restaurant !== rest || !qWaiter(e)) return;
    if (!qOrd(rest).some((x) => x.id === id)) return;   // v215: кого нет в очереди — не дописываем
    const ord = qOrd(rest).filter((x) => x.id !== id), cur = qOrd(rest).find((x) => x.id === id) || {}, it = { id, away: false, out: false, stay: !!cur.stay, here: !!cur.here };
    S.queue[rest] = firstPlace ? [it, ...ord] : [...ord, it];
  };
  const view = (c, p) => {
    const last = [...S.msgs].reverse().find((m) => m.chat === c.id && !m.del);
    const peer = c.kind === "dm" ? who(c.members.find((x) => x !== p.id)) : null;
    return { id: c.id, kind: c.kind, members: members(c).length, shift: c.kind === "team" || c.kind === "leads" ? 3 : null, peer: peer ? { id: peer.id, name: full(peer), pos: peer.position, shift: true } : null,
      last: last ? J(last) : null, unread: unread(c, p), cleared: c.cleared || null, title: c.kind === "group" ? c.title : null, owner: c.kind === "group" ? c.owner : null,
      ment: S.msgs.filter((m) => m.chat === c.id && !m.del && m.emp !== p.id && m.id > rd(c, p.id) && m.ment && (m.ment.includes(p.id) || m.ment.includes("all"))).length };
  };
  // ── график: буква в клетке, почему нельзя, может ли взять, варианты обмена, запись ──
  const code = (sid, iso, over = {}) => { const key = iso + "|" + sid; if (key in over) return over[key] || ""; return ((monOf(iso).plan[sid] || {})[dayN(iso)]) || ""; };
  const def = (k) => SH.find((x) => k && x.k === k) || null;
  const staffOf = (empId) => { const e = who(empId); if (!e) return null; const t = toks(full(e)); return SSTAFF.find((s) => toks(s.name) === t) || null; };
  const why = (s, iso, k, over) => {
    const sh = def(k); if (!sh) return "смены нет в графике";
    if (def(code(s.id, iso, over))) return "в этот день уже есть смена";
    const pv = def(code(s.id, addD(iso, -1), over)); if (pv && 24 - pv.to + sh.from < 11) return "мало отдыха после смены накануне (нужно 11 ч)";
    const nx = def(code(s.id, addD(iso, 1), over)); if (nx && 24 - sh.to + nx.from < 11) return "мало отдыха перед сменой назавтра (нужно 11 ч)";
    let run = 1;
    for (let d = addD(iso, -1); run <= 5 && def(code(s.id, d, over)); d = addD(d, -1)) run++;
    for (let d = addD(iso, 1); run <= 5 && def(code(s.id, d, over)); d = addD(d, 1)) run++;
    return run > 5 ? "вышло бы больше 5 смен подряд" : null;
  };
  const check = (c, empId) => {
    if (c.date < TODAY) return { can: false, why: "Этот день уже прошёл" };
    const gs = SSTAFF.find((s) => String(s.id) === String(c.sid)), ts = staffOf(empId);
    if (!ts) return { can: false, why: "Тебя нет в графике" };
    if (!gs || ts.id === gs.id) return { can: false, why: "" };
    if (ts.pos !== gs.pos) return { can: false, why: c.mode === "swap" ? "Поменяться могут " + SPOS[gs.pos][1] : "Забрать могут " + SPOS[gs.pos][1] + ", свободные в этот день" };
    if (code(String(gs.id), c.date) !== c.k) return { can: false, why: "Этой смены уже нет в графике" };
    if (c.mode === "swap") {
      if (def(code(String(ts.id), c.date))) return { can: false, why: "В этот день у тебя своя смена" };
      const days = (c.want || []).length ? c.want.filter((x) => x >= TODAY && x !== c.date) : Array.from({ length: 32 }, (_, i) => D(i)).filter((x) => x !== c.date);
      if (!days.some((x) => def(code(String(ts.id), x)))) return { can: false, why: (c.want || []).length ? "В эти дни у тебя нет смен взамен" : "В ближайший месяц у тебя нет смен взамен" };
      return { can: true, ts, gs };
    }
    const w = why({ id: String(ts.id) }, c.date, c.k, { [c.date + "|" + gs.id]: "" });
    return w ? { can: false, why: "Не получится: " + w } : { can: true, ts, gs };
  };
  // v97: «Ищем в смену»: та же должность по графику, свободен в этот день, правила графика; уже выходит — нет
  const needCheck = (c, empId) => {
    if (c.date < TODAY) return { can: false, why: "Этот день уже прошёл" };
    if ((c.took || []).some((t) => t.id === empId)) return { can: false, why: "Ты выходишь в эту смену" };
    const ts = staffOf(empId);
    if (!ts) return { can: false, why: "Тебя нет в графике" };
    if (ts.pos !== c.posKey) return { can: false, why: "Выйти могут " + (SPOS[c.posKey] ? SPOS[c.posKey][1] : "коллеги той же должности") };
    if (c.instead && String(c.instead.sid) === String(ts.id)) return { can: false, why: "" };
    const w = why({ id: String(ts.id) }, c.date, c.k, {});
    return w ? { can: false, why: "Не получится: " + w } : { can: true, ts };
  };
  const options = (c, empId) => {
    const k0 = check(c, empId); if (!k0.can) return { shifts: [], why: k0.why || "" };
    const ts = String(k0.ts.id), gs = String(k0.gs.id), out = []; let w0 = "";
    const days = (c.want || []).length ? c.want.filter((x) => x >= TODAY && x !== c.date).sort() : Array.from({ length: 32 }, (_, i) => D(i)).filter((x) => x !== c.date);
    for (const x of days) {
      const k2 = code(ts, x), sh = def(k2); if (!sh) continue;
      const w1 = why({ id: ts }, c.date, c.k, { [x + "|" + ts]: "", [c.date + "|" + gs]: "" }), w2 = why({ id: gs }, x, k2, { [c.date + "|" + gs]: "", [x + "|" + ts]: "" });
      if (!w1 && !w2) out.push({ date: x, k: k2, label: sh.name, time: hh(sh.from) + "–" + hh(sh.to) });
      else if (!w0) w0 = dshort(x) + ", " + (w1 || "у коллеги: " + w2);
    }
    return { shifts: out, why: out.length ? "" : w0 ? "Не получится: " + w0 : "Подходящих смен взамен нет" };
  };
  const apply = (list) => { for (const x of list) { const mo = monOf(x.date), d = dayN(x.date); mo.plan[x.sid] = { ...(mo.plan[x.sid] || {}) }; if (x.k) mo.plan[x.sid][d] = x.k; else delete mo.plan[x.sid][d]; mo.locks[x.sid] = { ...(mo.locks[x.sid] || {}), [d]: true }; } };
  // руководителям — строка о каждой передаче, обмене и выходе в смену (как _sa_sh_done)
  const done = (c, m, p) => { const lc = S.chats.find((x) => x.rest === c.rest && x.kind === "leads"); if (lc && lc.id !== c.id) put(lc, p, shiftLogLine(m.card), { kind: "sys", card: { t: "log", mode: m.card.mode } }); };
  // ── задание: кому, кто прошёл ──
  const taskWho = (c, card, author) => members(c).filter((e) => e.id !== author && (c.kind === "leads" || c.kind === "net" || !isLead(e)))
    .map((e) => ({ id: e.id, name: full(e) })).sort((a, b) => a.name.localeCompare(b.name, "ru"));
  const doneOf = (ids, it) => {
    const ls = it.kind === "lesson" ? [it.id] : it.kind === "module" ? it.lessons || [] : [], qs = it.kind === "quiz" ? [it.id] : it.kind === "module" ? it.quizzes || [] : [];
    if (!ls.length && !qs.length) return [];
    return ids.filter((u) => ls.every((l) => (S.progress[u] || []).includes(l)) && qs.every((q) => (S.quizzes[u] || []).includes(q)));
  };
  const taskInfo = (c, card, author, lead) => { const w = taskWho(c, card, author), dn = doneOf(w.map((x) => x.id), card.item || {}); const o = { n: dn.length, of: w.length }; if (lead) o.left = w.filter((x) => !dn.includes(x.id)).map((x) => x.name); return o; };
  const smart = (m, p) => {
    const x = J(m);
    if (x.kind !== "card" || !x.card || x.del) return x;
    const c = x.card;
    if (c.t === "shift" && c.st === "open" && c.from !== p.id) { const k = c.mode === "need" ? needCheck(c, p.id) : check(c, p.id); c.can = !!k.can; c.why = k.why || ""; }
    if (c.t === "task") Object.assign(c, taskInfo(chatOf(m.chat), c, m.emp, isLead(p)));
    if (c.t === "poll") c.votes = (S.votes[m.id] || []).map((v) => ({ o: v.o, emp: v.emp, name: v.name }));
    return x;
  };
  const item = (x, kinds) => {
    if (!x || typeof x !== "object" || !kinds.includes(x.kind) || !ID_RE.test(String(x.id || "")) || !cut(x.title, 120)) return null;
    const o = { kind: x.kind, id: String(x.id), title: cut(x.title, 120) };
    if (cut(x.sub, 140)) o.sub = cut(x.sub, 140);
    if (/^[0-9]{1,3}$/.test(String(x.mins == null ? "" : x.mins))) o.mins = Number(x.mins);
    if (/^https:\/\/[^\s"<>]+$/.test(String(x.img || "")) && String(x.img).length <= 600) o.img = x.img;
    if (x.kind === "module" && Array.isArray(x.lessons)) o.lessons = x.lessons.map(String).filter((v) => ID_RE.test(v)).slice(0, 80);
    if (x.kind === "module" && Array.isArray(x.quizzes)) o.quizzes = x.quizzes.map(String).filter((v) => ID_RE.test(v)).slice(0, 80);
    return o;
  };
  const cardMsg = (c, p, card, extra = {}) => put(c, p, cardSummary(card), { kind: "card", card, ...extra });
  const shiftCard = (s, iso, k) => { const sh = def(k); return { date: iso, k, label: sh.name, time: hh(sh.from) + "–" + hh(sh.to), pos: SPOS[s.pos][0], posKey: s.pos }; };

  // ── v107 (этап 41): новичок — как _sa_nb_* на сервере ──
  const nbOf = (id) => S.nb[id] || null;
  const nbActive = (n) => !!n && !n.off && (!n.solo || clock() - Date.parse(n.solo) < NB_KEEP_DAYS * 864e5);
  const nbDays = (a, b) => Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 864e5);
  function nbFirst(empId, fromIso) {
    const st = staffOf(empId); if (!st) return null;
    for (let i = 0; i <= 60; i++) { const iso = addD(fromIso, i), k = code(String(st.id), iso), sh = def(k); if (sh) return { day: iso, k, name: sh.name, from: sh.from, to: sh.to }; }
    return null;
  }
  function nbCand(n, e) {
    if (n.cand != null && n.cand < 0) return null;
    let c = null, how = "set";
    if (n.cand > 0) c = S.cands.find((x) => x.id === n.cand) || null;
    else {
      const t = toks(full(e)); if (t.split(" ").length < 2) return null;
      const hits = S.cands.filter((x) => x.decision === "hire" && toks(x.name) === t && nbDays(x.date, n.started) <= 120 && nbDays(n.started, x.date) <= 7);
      if (hits.length !== 1) return null;
      c = hits[0]; how = "auto";
    }
    return c ? { id: c.id, name: c.name, date: c.date, how, focus: focusFromPayload(c) } : null;
  }
  function nbRow(empId, view) {
    const n = nbOf(empId), e = who(empId); if (!n || !e) return null;
    const cand = nbCand(n, e), b = n.buddy ? who(n.buddy) : null, hm = n.hello ? msgOf(n.hello) : null, f = nbFirst(e.id, n.started);
    const out = { emp: e.id, name: full(e), pos: e.position, rest: e.restaurant, day: TODAY, started: n.started, days: Math.max(0, nbDays(n.started, TODAY)),
      memo: memoOf(S.nbMemo), focus: (cand ? cand.focus : []).map((x) => (view === "lead" ? x : { topic: x.topic })), checked: clone(n.checked), confirm: clone(n.confirm),
      tg: S.tgLinked.includes(e.id) };
    if (f) out.first = f;
    if (b) out.buddy = { id: b.id, name: full(b), pos: b.position };
    if (n.hello) out.hello = { msg: n.hello, at: n.helloAt, n: hm && !hm.del ? ((hm.card && hm.card.greet) || []).length : 0 };
    if (n.solo) out.solo = { at: n.solo, by: n.soloBy, name: n.soloName || "" };
    if (view === "lead") { if (cand) out.cand = { id: cand.id, name: cand.name, date: cand.date, how: cand.how }; out.no_cand = n.cand != null && n.cand < 0; }
    return out;
  }
  const nbBuddyOf = (pid) => Object.entries(S.nb).filter(([id, n]) => n.buddy === pid && nbActive(n) && who(id)).sort((x, y) => (x[1].started < y[1].started ? -1 : 1))
    .map(([id]) => ({ emp: id, name: full(who(id)) }));
  const nbCan = (p, empId) => { const e = who(empId), n = nbOf(empId); return !!e && !!n && e.restaurant === p.restaurant && (isLead(p) || n.buddy === p.id); };
  function nbHelloCard(empId) {
    const n = nbOf(empId), e = who(empId), b = n.buddy ? who(n.buddy) : null, f = nbFirst(empId, n.started);
    const c = { t: "hello", emp: e.id, name: full(e), pos: e.position, greet: [] };
    if (f) c.first = { day: f.day, from: f.from, name: f.name };
    if (b) c.buddy = { id: b.id, name: full(b) };
    return c;
  }
  function nbHello(empId, author) {
    const n = nbOf(empId), c = teamOf(R0);
    if (n.hello && msgOf(n.hello) && !msgOf(n.hello).del) return msgOf(n.hello);
    const m = cardMsg(c, author, nbHelloCard(empId));
    n.hello = m.id; n.helloAt = m.at;
    return m;
  }
  function nbSolo(empId, author) {
    const n = nbOf(empId), e = who(empId), b = n.buddy ? who(n.buddy) : null, f = nbFirst(empId, n.started);
    const from = f && f.day <= TODAY ? f.day : n.started;
    const card = { t: "solo", emp: e.id, name: full(e), pos: e.position, days: Math.max(0, nbDays(from, TODAY)), greet: [] };
    if (b) card.buddy = { id: b.id, name: full(b) };
    const m = cardMsg(teamOf(R0), author, card);
    n.soloMsg = m.id;
    return m;
  }
  // карточки «Знакомьтесь», которые уже висят в «Вся команда» (вчера и раньше), с теми, кто поздоровался
  if (nbSeed) for (const x of [...(opts.newbies || [])].sort((u, v) => ((u.hello && u.hello.at) || 0) - ((v.hello && v.hello.at) || 0))) {
    const h = x.hello, by = h && who(h.by), n = S.nb[x.emp];
    if (!h || !by || !n || !teamOf(R0)) continue;
    const m = nbHello(x.emp, by);
    m.at = D(h.at || -1) + "T" + (h.time || "18:00") + ":00"; m.upd = m.at; n.helloAt = m.at;
    m.card.greet = (h.greet || []).map((id, i) => ({ id, n: full(who(id)), at: D(h.at || -1) + "T" + String(19 + Math.min(i, 4)).padStart(2, "0") + ":1" + i + ":00" }));
  }

  // ── v108 (этап 42): «Спасибо коллеге», дни рождения и годовщины — как _sa_ty_* на сервере ──
  const BOT = { id: "", name: BOT_NAME, surname: "", restaurant: R0, position: "" };   // автор карточек праздников — «Академия»
  const tsOf = (x) => { const t = Date.parse(x); return Number.isFinite(t) ? t : 0; };
  const thxAdd = (m, from, to, text, own, at, day) => S.thx.push({ id: ++S.thxSeq, msg: m.id, rest: m.rest || R0, from: from.id, fromName: full(from), to: to.id, toName: full(to),
    text: text || "", own, at, day });
  // у кого сегодня праздник: «Д.р.» и «В команде с» из графика, иначе день прихода в «Новички»; send — карточка и бот;
  // all без send — весь день вместе с уже отмеченными (posted). Часы (с 9 до 21) — у сервера: демо ставит сразу.
  function cheerDue(send, rest = null, all = false) {
    const out = [];
    for (const e of PEOPLE.filter((x) => x.restaurant && (!rest || x.restaurant === rest))) {
      const st = staffOf(e.id), nb = S.nb && S.nb[e.id];
      const joined = joinedOf(st && st.joined) || (nb && !nb.off ? nb.started : null);
      for (const x of cheersDue(TODAY, { bday: st && st.bday, joined })) {
        const key = e.id + "|" + TODAY + "|" + x.kind, done = !!S.cheers[key];
        if (done && !(all && !send)) continue;
        const card = { t: x.kind, emp: e.id, name: full(e), pos: e.position, ...(x.kind === "anniv" ? { years: x.years, since: x.since } : {}), day: TODAY, greet: [] };
        if (send) {
          const c = teamOf(e.restaurant); if (!c) continue;
          const m = cardMsg(c, BOT, card); S.cheers[key] = m.id;
          if (S.tgLinked.includes(e.id)) pingK(c, e.id, cheerDm(card), null, m.id);
        }
        out.push({ emp: e.id, name: full(e), rest: e.restaurant, kind: x.kind, years: x.years, card, text: cheerDm(card), ...(all && !send ? { posted: done } : {}) });
      }
    }
    return out;
  }
  // засев: «спасибо» прошлых дней (opts.peerThanks: { from, to, text, at — смещение дня, time, plus }) и праздники сегодня
  // (как будто расписание сервера поставило их в 9:00) — по времени, чтобы порядок в чате был как на сервере
  if (warmSeed && !opts.state) {
    const ev = [];
    for (const x of opts.peerThanks || []) ev.push({ at: D(x.at || 0) + "T" + (x.time || "12:00") + ":00", x });
    if (opts.cheers !== false) ev.push({ at: TODAY + "T09:00:00", cheer: true });
    ev.sort((a, b) => tsOf(a.at) - tsOf(b.at));
    for (const it of ev) {
      if (it.cheer) {
        const before = S.msgs.length;
        cheerDue(true);
        for (const m of S.msgs.slice(before)) { m.at = it.at; m.upd = it.at; }
        continue;
      }
      const x = it.x, from = who(x.from), to = who(x.to), c = teamOf(R0);
      if (!from || !to || !c) continue;
      const text = cutText(x.text || "", THX_MAX);
      const m = cardMsg(c, from, { t: "thx", to: { id: to.id, name: full(to), pos: to.position }, text, plus: [] });
      m.at = it.at; m.upd = it.at;
      delete S.seen[c.id + "|" + from.id];   // это было раньше: сейчас автора в чате нет (бот ему пишет)
      const day = it.at.slice(0, 10);
      thxAdd(m, from, to, text, true, it.at, day);
      (x.plus || []).forEach((id, i) => {
        const q = who(id); if (!q || id === to.id || id === from.id) return;
        const at = day + "T" + String(Math.min(23, Number(it.at.slice(11, 13)) + 1)).padStart(2, "0") + ":" + String(10 + i).padStart(2, "0") + ":00";
        m.card.plus.push({ id, n: full(q), at });
        thxAdd(m, q, to, text, false, at, day);
      });
    }
  } else if (warmSeed && opts.cheers !== false) cheerDue(true);

  // ── вход и главные экраны ──
  const stateOf = (p) => ({ ok: true, v: 2, quiz: (S.quizzes[p.id] || []).slice(), lessons: (S.progress[p.id] || []).slice(), stars: {}, roles: [], last_role: "seasonal" });

  // ── v125 (Доп. 438): этап 44 — как supabase-stage44-wines.sql ──
  const wpIds = (j) => { const out = []; (Array.isArray(j) ? j : []).slice(0, 300).forEach((x) => { if (typeof x !== "string") return; const t = x.trim().slice(0, 60); if (t && !out.includes(t)) out.push(t); }); return out; };
  const wpInt = (v) => (typeof v === "number" && isFinite(v) ? Math.max(0, Math.min(100000, Math.floor(v))) : null);
  const wpCap = (a, c) => (a == null ? null : c == null ? a : Math.min(a, c));
  const isObj = (x) => !!x && typeof x === "object" && !Array.isArray(x);
  // ── v132: «Сомелье» — журнал «взял / не взял» и сводка заведения (этап 47) ──
  function somAdd(p, b) {
    if (!p) return { ok: false, error: "auth" };
    const rest = p.restaurant || "";
    if (!rest) return { ok: false, error: "no_restaurant" };
    const ev = b.p_ev;
    if (!["run", "taken", "declined"].includes(ev)) return { ok: false, error: "ev" };
    const it = String(b.p_item == null ? "" : b.p_item).trim().slice(0, 80);
    if (ev !== "run" && !/^(wine|spirit|cocktail):.+/.test(it)) return { ok: false, error: "item" };
    S.som = S.som || [];
    const t = clock();
    if (S.som.filter((r) => r.rest === rest && r.emp === p.id && t - r.t < 864e5).length >= 300) return { ok: false, error: "limit" };
    if (ev !== "run") S.som = S.som.filter((r) => !(r.rest === rest && r.emp === p.id && r.item === it && r.ev !== "run" && t - r.t < 600e3));
    const dishes = (Array.isArray(b.p_dishes) ? b.p_dishes : []).filter((x) => String(x == null ? "" : x).trim()).slice(0, 6).map((x) => String(x).trim().slice(0, 60));
    S.som.push({ rest, emp: p.id, ev, item: ev === "run" ? "" : it, dishes, ask: String(b.p_ask == null ? "" : b.p_ask).slice(0, 300), t });
    return { ok: true };
  }
  function somStats(p, b) {
    if (!p) return { ok: false, error: "auth" };
    const rest = p.restaurant || "";
    if (!rest) return { ok: false, error: "no_restaurant" };
    const d = Math.min(Math.max(Number(b.p_days) || 90, 1), 365), t0 = clock() - d * 864e5;
    const rows = (S.som || []).filter((r) => r.rest === rest && r.t > t0);
    const cmp = (a, b2) => (a < b2 ? -1 : a > b2 ? 1 : 0);
    const by = {};
    for (const r of rows) if (r.ev !== "run") { const x = by[r.item] || (by[r.item] = { item: r.item, taken: 0, declined: 0 }); x[r.ev]++; }
    const items = Object.values(by).sort((a, b2) => b2.taken - a.taken || a.declined - b2.declined || cmp(a.item, b2.item)).slice(0, 100);
    const pb = {};
    for (const r of rows) if (r.ev === "taken") for (const dish of r.dishes) { const k = dish + "|" + r.item; (pb[k] = pb[k] || { dish, item: r.item, taken: 0 }).taken++; }
    const pairs = Object.values(pb).sort((a, b2) => b2.taken - a.taken || cmp(a.dish, b2.dish) || cmp(a.item, b2.item)).slice(0, 200);
    return { ok: true, restaurant: rest, days: d, runs: rows.filter((r) => r.ev === "run").length, taken: rows.filter((r) => r.ev === "taken").length,
      declined: rows.filter((r) => r.ev === "declined").length, items, pairs };
  }
  function wineSet(p, b, key = "wine") {
    if (!p) return { ok: false, error: "auth" };
    const rest = p.restaurant || "";
    if (!rest) return { ok: false, error: "no_restaurant" };
    const kind = b.p_kind;
    if (!["opened", "passed", "stats", "quiz"].includes(kind)) return { ok: false, error: "kind" };
    let d = b.p_data; if (typeof d === "string") { try { d = JSON.parse(d); } catch (e) { d = {}; } }
    if (!isObj(d)) d = {};
    const qz = isObj(d.quiz) ? d.quiz : {};
    if (kind === "quiz" && !(wpInt(qz.of) > 0)) return { ok: false, error: "quiz" };
    const k = rest + "|" + p.id;
    const r = S[key][k] || (S[key][k] = { passed: [], passedAt: null, opened: [], openedAt: null, known: null, total: null, glassKnown: null, glassTotal: null, statsAt: null, quizRight: null, quizOf: null, quizAt: null, at: null });
    if (kind === "opened") { r.opened = wpIds(d.ids); r.openedAt = now(); }
    else if (kind === "passed") { r.passed = wpIds(d.ids); r.passedAt = now(); }
    else if (kind === "quiz") { const of = wpInt(qz.of); r.quizRight = wpCap(wpInt(qz.right), of) ?? 0; r.quizOf = of; r.quizAt = now(); }
    const st = isObj(d.stats) ? d.stats : null;
    if (st && wpInt(st.total) != null) {
      const tot = wpInt(st.total);
      r.known = wpCap(wpInt(st.known), tot) ?? 0; r.total = tot; r.glassKnown = wpCap(wpInt(st.glassKnown), wpInt(st.glassTotal)); r.glassTotal = wpInt(st.glassTotal); r.statsAt = now();
    }
    r.at = now();
    return { ok: true };
  }
  // ── v193 (Доп. 518, этап 59): «Знаю?» меню, просьбы руководителя, «Как команда знает меню» — как
  // supabase-stage59-menu-repeat.sql. opts.noStage59 — этапа нет: функций нет. opts.menuKnow — «Знаю?» команды при старте
  // ({ сотрудник: { data, warm, at } }). Напоминание за час до смены демо не шлёт: «что назвал бот» (sent) e2e кладёт сам.
  S.mk = S.mk || { know: clone(opts.menuKnow || {}), focus: [] };
  // v247 (Доп. 573): этап 84 — проверки по меню (печать шефа) и дегустации; заготовки — один раз (в демо их кладёт вход шефа)
  S.mc = S.mc || { checks: [], tastes: [], seq: 1 };
  const mlead = (p) => isLead(p) || (!opts.noStage84 && isKitchen(p));   // без этапа 84 у кухни прав на меню нет
  if (Array.isArray(opts.menuChecks) && opts.menuChecks.length && !S.mc.seeded) { S.mc.checks.push(...clone(opts.menuChecks).map((c) => ({ ...c, id: S.mc.seq++ }))); S.mc.seeded = true; }
  const mcItems = (arr) => {
    if (!Array.isArray(arr) || !arr.length || arr.length > 30) return null;
    const out = [];
    for (const x of arr) {
      if (!x || typeof x !== "object" || !String(x.id == null ? "" : x.id).trim() || !Array.isArray(x.marks) || !x.marks.length || x.marks.length > 6) return null;
      if (x.marks.some((m) => ![0, 1, 2].includes(m))) return null;
      out.push({ id: String(x.id).trim().slice(0, 80), name: String(x.name || "").replace(/\s+/g, " ").trim().slice(0, 80), marks: x.marks.slice() });
    }
    return out;
  };
  const mcScore = (items) => { let sum = 0, n = 0; for (const it of items) for (const m of it.marks) { sum += m; n++; } return n ? Math.round((100 * sum) / (2 * n)) : 0; };
  const mcSeal = (emp) => {
    const s0 = S.mc.checks.filter((c) => c.emp === emp && c.kind === "check" && c.passed).sort((a, b) => b.at - a.at)[0];
    if (!s0) return null;
    const ok = [...new Set(S.mc.checks.filter((c) => c.emp === emp && c.passed && (c.kind === "novelty" || c.kind === "pass") && c.at > s0.at).flatMap((c) => c.items.map((it) => it.id)))];
    return { at: s0.at, by: s0.by, pos: s0.byPos, score: s0.score, ok };
  };
  const mcLast = (emp) => { const c = S.mc.checks.filter((x) => x.emp === emp && x.kind !== "taste").sort((a, b) => b.at - a.at)[0];
    return c ? { at: c.at, kind: c.kind, score: c.score, passed: c.passed, by: c.by, items: clone(c.items) } : null; };
  const tasteOf = (t) => (c) => c.kind === "taste" && c.at >= t.c && c.items.some((it) => it.id === t.id);
  const mcTastes = (rest, emp) => S.mc.tastes.filter((t) => t.rest === rest && t.day === TODAY).sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : a.c - b.c))
    .map((t) => ({ id: t.id, name: t.name, at: t.at, by: t.by, done: S.mc.checks.some((c) => c.emp === emp && tasteOf(t)(c)),
      n: new Set(S.mc.checks.filter((c) => c.rest === rest && tasteOf(t)(c)).map((c) => c.emp)).size }));
  function kitchen(fn, p, b) {
    if (opts.noStage84) return { code: "PGRST202", message: "Could not find the function" };
    if (!p) return { ok: false, error: "auth" };
    if (fn === "menu_seal_me") return { ok: true, seal: mcSeal(p.id), last: mcLast(p.id) };
    if (fn === "kitchen_people") {
      if (!mlead(p)) return { ok: false, error: "forbidden" };
      const rest = p.restaurant; if (!rest) return { ok: false, error: "no_restaurant" };
      const people = PEOPLE.filter((e) => e.restaurant === rest && (e.status || "active") === "active" && !e.is_admin && !isKitchen(e) && !["owner", "admin"].includes(e.position) && e.id !== p.id)
        .map((e) => ({ id: e.id, name: full(e), pos: String(e.position || "").toLowerCase(), title: null, seal: mcSeal(e.id), last: mcLast(e.id) }))
        .sort((x, y) => x.name.localeCompare(y.name, "ru"));
      const g = {};
      for (const c of S.mc.checks) if (c.rest === rest && clock() - c.at < 30 * 864e5) for (const it of c.items) {
        const x = g[it.id] || (g[it.id] = { id: it.id, name: it.name, asked: 0, miss: 0 }); x.asked++;
        if (it.marks.reduce((a, m) => a + m, 0) * 4 < 3 * 2 * it.marks.length) x.miss++;
      }
      return { ok: true, restaurant: rest, can: isKitchen(p), people, misses: Object.values(g).sort((x, y) => y.miss - x.miss || y.asked - x.asked), tastes: mcTastes(rest, p.id) };
    }
    if (fn === "menu_check_save") {
      const kind = b.p_kind; if (!["check", "novelty", "pass", "taste"].includes(kind)) return { ok: false, error: "kind" };
      const items = mcItems(b.p_items); if (!items) return { ok: false, error: "bad_request" };
      let e = p;
      if (kind !== "taste") {
        if (!isKitchen(p)) return { ok: false, error: "forbidden" };
        e = PEOPLE.find((x) => x.id === b.p_emp && (x.status || "active") === "active");
        if (!e) return { ok: false, error: "not_found" };
        if (e.id === p.id) return { ok: false, error: "self" };
        if (e.restaurant !== p.restaurant) return { ok: false, error: "forbidden" };
        if (e.is_admin || isKitchen(e) || ["owner", "admin"].includes(e.position)) return { ok: false, error: "not_hall" };
      }
      const score = mcScore(items), passed = score >= 75;
      const c = { id: S.mc.seq++, rest: e.restaurant || p.restaurant, emp: e.id, kind, items, score, passed, by: full(p), byPos: String(p.position || "").toLowerCase(), at: clock() };
      S.mc.checks.push(c);
      return { ok: true, id: c.id, kind, score, passed, seal: kind === "taste" ? null : mcSeal(e.id) };
    }
    if (fn === "menu_taste_set") {
      if (!mlead(p)) return { ok: false, error: "forbidden" };
      const rest = p.restaurant; if (!rest) return { ok: false, error: "no_restaurant" };
      const id = String(b.p_dish == null ? "" : b.p_dish).trim().slice(0, 80); if (!id) return { ok: false, error: "bad_request" };
      if (b.p_on !== false) {
        if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(String(b.p_time || ""))) return { ok: false, error: "time" };
        if (S.mc.tastes.filter((t) => t.rest === rest && t.day === TODAY && t.id !== id).length >= 3) return { ok: false, error: "too_many", max: 3 };
        const name = String(b.p_name || "").replace(/\s+/g, " ").trim().slice(0, 80), t = S.mc.tastes.find((x) => x.rest === rest && x.day === TODAY && x.id === id);
        if (t) Object.assign(t, { name, at: b.p_time, by: full(p) }); else S.mc.tastes.push({ rest, day: TODAY, id, name, at: b.p_time, by: full(p), c: clock() });
      } else S.mc.tastes = S.mc.tastes.filter((x) => !(x.rest === rest && x.day === TODAY && x.id === id));
      return { ok: true, tastes: mcTastes(rest, p.id) };
    }
    return undefined;
  }
  const mkDn = (iso) => { const [y, m, d] = String(iso).split("-").map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };
  const mkFocus = (rest) => S.mk.focus.filter((f) => f.rest === rest && f.until >= TODAY).sort((a, b2) => (a.kind === b2.kind ? (a.at < b2.at ? -1 : 1) : a.kind === "warm" ? -1 : 1))
    .map((f) => ({ id: f.id, kind: f.kind, name: f.name, note: f.note, until: f.until, day: mkDn(f.from), by: f.by }));
  const mkState = (p) => { const k = S.mk.know[p.id]; return { ok: true, restaurant: p.restaurant, today: TODAY, focus: mkFocus(p.restaurant), ...(opts.noStage84 ? {} : { tastes: mcTastes(p.restaurant, p.id) }), sent: k && k.sent && k.sent.day === TODAY ? clone(k.sent) : null }; };
  const mkInt = (v, hi) => (typeof v === "number" && isFinite(v) ? Math.max(0, Math.min(hi, Math.floor(v))) : null);
  function menuKnow(fn, p, b) {
    if (opts.noStage59) return { code: "PGRST202", message: "Could not find the function" };
    if (!p) return { ok: false, error: "auth" };
    if (fn === "menu_know_set") {
      if (!p.restaurant) return { ok: false, error: "no_restaurant" };
      const k = S.mk.know[p.id] || (S.mk.know[p.id] = { data: {}, warm: null, sent: null, at: null });
      if (b.p_data && typeof b.p_data === "object" && !Array.isArray(b.p_data)) {
        const out = {}; let n = 0;
        for (const [id, v] of Object.entries(b.p_data)) {
          if (n >= 400 || !id.trim() || id.length > 80 || !Array.isArray(v) || v.length < 3) continue;
          const a = [mkInt(v[0], 4), mkInt(v[1], 100000), mkInt(v[2], 100000)];
          if (a.some((x) => x === null)) continue;
          out[id] = a; n++;
        }
        k.data = out;
      }
      if (b.p_warm && typeof b.p_warm === "object") {
        const w = b.p_warm, iso = (x) => (/^\d{4}-\d{2}-\d{2}$/.test(String(x || "")) ? x : null);
        k.warm = { r: ["each", "every2", "week", "off"].includes(w.r) ? w.r : "each", n: Math.max(1, Math.min(3, Math.floor(Number(w.n) || 2))), last: iso(w.last), prev: iso(w.prev), had: w.had === true,
          next: (Array.isArray(w.next) ? w.next : []).filter((x) => x && String(x.id || "").trim() && String(x.name || "").trim()).slice(0, 6)
            .map((x) => ({ id: String(x.id).trim().slice(0, 80), name: String(x.name).replace(/\s+/g, " ").trim().slice(0, 60), why: ["asked", "new", "due", "fresh"].includes(x.why) ? x.why : "due" })) };
      }
      k.at = now();
      return mkState(p);
    }
    if (fn === "menu_focus_get") return p.restaurant ? mkState(p) : { ok: true, restaurant: null, focus: [], sent: null };
    if (fn === "menu_focus_set") {
      if (!mlead(p)) return { ok: false, error: "forbidden" };   // v247: и кухня
      if (!["warm", "brief"].includes(b.p_kind)) return { ok: false, error: "kind" };
      const id = String(b.p_id || "").trim().slice(0, 80), rest = p.restaurant;
      if (!id) return { ok: false, error: "bad_request" };
      S.mk.focus = S.mk.focus.filter((f) => !(f.rest === rest && f.kind === b.p_kind && f.id === id));
      if (b.p_on !== false) {
        if (S.mk.focus.filter((f) => f.rest === rest && f.kind === b.p_kind && f.until >= TODAY).length >= 5) return { ok: false, error: "too_many", max: 5 };
        S.mk.focus.push({ rest, kind: b.p_kind, id, name: String(b.p_name || "").replace(/\s+/g, " ").trim().slice(0, 60), note: String(b.p_note || "").replace(/\s+/g, " ").trim().slice(0, 80),
          from: TODAY, until: D(b.p_kind === "warm" ? 7 : 1), by: full(p), at: now() });
      }
      return mkState(p);
    }
    if (fn === "menu_know_team") {
      if (!mlead(p)) return { ok: false, error: "forbidden", restaurant: p.restaurant };   // v247: и кухня
      const rest = String(b.p_restaurant || "").trim() || p.restaurant;
      if (rest !== p.restaurant && !(p.is_admin || p.position === "senior")) return { ok: false, error: "forbidden", restaurant: p.restaurant };
      const tn = mkDn(TODAY), cmp = (x, y) => (x < y ? -1 : x > y ? 1 : 0), dishes = {};
      const staff = PEOPLE.filter((e) => e.restaurant === rest && !e.is_admin && (e.status || "active") === "active");
      const people = staff.map((e) => {
        const k = S.mk.know[e.id], marks = k ? Object.entries(k.data || {}) : [];
        for (const [id, [st, dd, td]] of marks) {
          const g = dishes[id] || (dishes[id] = { id, known: 0, weak: 0, seen: 0 });
          if (st > 0 && dd >= tn) g.known++; if (st === 0 && td > 0 && td >= tn - 30) g.weak++; if (td > 0) g.seen++;
        }
        return { id: e.id, name: full(e), pos: String(e.position || "").toLowerCase(), at: k ? k.at : null,
          known: marks.filter(([, a]) => a[0] > 0 && a[1] >= tn).length, weak: marks.filter(([, a]) => a[0] === 0 && a[2] > 0 && a[2] >= tn - 30).length, marked: marks.filter(([, a]) => a[2] > 0).length, _n: full(e) };
      }).sort((x, y) => (x.at == null) - (y.at == null) || cmp(x._n, y._n) || cmp(x.id, y.id)).map(({ _n, ...x }) => x);
      return { ok: true, restaurant: rest, n: people.filter((x) => x.marked > 0).length, staff: people.length, people, dishes: Object.values(dishes).sort((x, y) => cmp(x.id, y.id)),
        focus: rest === p.restaurant ? mkFocus(rest) : [] };
    }
    return undefined;
  }
  function wineTeam(p, b, key = "wine") {
    if (!p) return { ok: false, error: "auth" };
    if (!isLead(p)) return { ok: false, error: "forbidden", restaurant: p.restaurant };
    const rest = String(b.p_restaurant || "").trim() || p.restaurant;
    if (rest !== p.restaurant && !(p.is_admin || p.position === "senior")) return { ok: false, error: "forbidden", restaurant: p.restaurant };
    const cmp = (x, y) => (x < y ? -1 : x > y ? 1 : 0);
    const rows = PEOPLE.filter((e) => e.restaurant === rest && !e.is_admin && (e.status || "active") === "active").map((e) => {
      const r = S[key][rest + "|" + e.id];
      return { id: e.id, name: full(e), pos: String(e.position || "").toLowerCase(), passed: r ? r.passed : [], passedAt: r ? r.passedAt : null, opened: r ? r.opened : [], openedAt: r ? r.openedAt : null,
        known: r ? r.known : null, total: r ? r.total : null, glassKnown: r ? r.glassKnown : null, glassTotal: r ? r.glassTotal : null, statsAt: r ? r.statsAt : null,
        quizRight: r ? r.quizRight : null, quizOf: r ? r.quizOf : null, quizAt: r ? r.quizAt : null, at: r ? r.at : null, _n: e.name || "", _s: e.surname || "" };
    }).sort((x, y) => (x.at == null) - (y.at == null) || cmp(x._n, y._n) || cmp(x._s, y._s) || cmp(x.id, y.id)).map(({ _n, _s, ...x }) => x);
    return { ok: true, restaurant: rest, rows };
  }

  // ── v139 (Доп. 454, этап 49): «О нас» — концепция и стандарты сети и заведений (как supabase-stage49-concept.sql).
  // opts.concept: { net: [блок], venues: { заведение: [блок] } }; блок — { kind, title, body, photos?: [{ id, cap }], tracks?,
  // questions? }; opts.conceptPhotos: { id: { scope, thumb, full, w, h } } — фото для демо (data без префикса)
  if (!S.cn) {
    // v191: opts.cnCredit — раздел «О нас» сразу «в зачёт», как до v191 (для проверок, где он — текущая тема трека)
    S.cn = { blocks: [], seq: 0, photos: {}, pseq: 0, reads: {}, sent: {}, meta: opts.cnCredit ? { "": { title: "", sub: "", mode: "credit" } } : {} };
    const add = (scope, list) => (list || []).forEach((x, i) => { S.cn.seq++; S.cn.blocks.push({ id: S.cn.seq, scope, kind: x.kind, title: x.title, body: x.body || "",
      photos: x.photos || [], tracks: x.tracks || [], questions: x.questions || [], sort: i + 1, at: new Date(clock() - 3 * 864e5).toISOString(), by: x.by || "",
      created: new Date(clock() - 3 * 864e5).toISOString() }); });
    add("", opts.concept && opts.concept.net);
    for (const [v, list] of Object.entries((opts.concept && opts.concept.venues) || {})) add(v, list);
    for (const [id, ph] of Object.entries(opts.conceptPhotos || {})) { S.cn.photos[id] = clone(ph); S.cn.pseq = Math.max(S.cn.pseq, Number(id)); }
  }
  const cnNet = (p) => !!p && (!!p.is_admin || p.position === "senior");
  const cnCan = (p, sc) => !!p && (cnNet(p) || (sc !== "" && isLead(p) && sc === p.restaurant));
  const cnVer = (sc) => {
    const bs = S.cn.blocks.filter((x) => x.scope === sc).sort((a, b2) => a.id - b2.id);
    if (!bs.length) return "";
    const str = bs.map((x) => [x.id, x.kind, x.title, x.body, JSON.stringify(x.photos), x.tracks.join(",")].join("|")).join("#");
    let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return h.toString(16).padStart(8, "0") + str.length.toString(16).padStart(4, "0").slice(-4);
  };
  const cnList = (sc, kinds) => clone(S.cn.blocks.filter((x) => x.scope === sc && (!kinds || kinds.includes(x.kind))).sort((a, b2) => (a.sort - b2.sort) || (a.id - b2.id)));
  const cnStr = (v, n) => String(v == null ? "" : v).replace(/\r/g, "").trim().slice(0, n);
  // v191 (Доп. 516, этап 57): название раздела, «для ознакомления» или «в зачёт» (как supabase-stage57-concept-title.sql);
  // opts.noStage57 — этапа нет: concept_get без meta, concept_meta_set не найден
  const cnMeta = (sc) => { const m = (S.cn.meta || {})[sc || ""]; return m ? { title: m.title, sub: m.sub, mode: m.mode } : { title: "", sub: "", mode: "" }; };
  const cnSpace = (v, n) => String(v).replace(/\s+/g, " ").trim().slice(0, n);
  // v192 (Доп. 517, этап 58): история блоков, «Что изменилось», дата отметки, лист ознакомления, «Вернуть», билет на файл
  // (как supabase-stage58-concept-acks.sql). opts.noStage58 — этапа нет: concept_get без дат и changes, новые функции не найдены
  if (!S.cn.hist) { S.cn.hist = []; S.cn.hseq = 0; }
  const NO58 = { code: "PGRST202", message: "Could not find the function" };
  const readOf = (k) => { const r = S.cn.reads[k]; return typeof r === "string" ? { ver: r, at: null } : r || null; };
  const cnHere = (id) => S.cn.blocks.some((x) => x.id === id);
  const cnAt = (sc) => [...S.cn.blocks.filter((x) => x.scope === sc).map((x) => x.at),
    ...S.cn.hist.filter((h) => h.scope === sc && h.op === "delete" && !cnHere(h.block_id)).map((h) => h.gone_at)].filter(Boolean).sort().slice(-1)[0] || null;
  const sameBlock = (a, x) => a.kind === x.kind && a.title === x.title && a.body === x.body && JSON.stringify(a.photos) === JSON.stringify(x.photos)
    && a.tracks.join(",") === x.tracks.join(",") && JSON.stringify(a.questions) === JSON.stringify(x.questions);
  const histPush = (blk, op, by) => {
    S.cn.hseq++;
    S.cn.hist.push({ hid: S.cn.hseq, block_id: blk.id, scope: blk.scope, op, kind: blk.kind, title: blk.title, body: blk.body, photos: clone(blk.photos), tracks: [...blk.tracks],
      questions: clone(blk.questions), sort: blk.sort, created: blk.created || blk.at, made_at: blk.at, made_name: blk.by || "", gone_at: now(), gone_name: by || "" });
    const mine = S.cn.hist.filter((h) => h.block_id === blk.id && h.op === "edit").sort((a, b2) => (b2.gone_at > a.gone_at ? 1 : b2.gone_at < a.gone_at ? -1 : b2.hid - a.hid));
    if (mine.length > 20) { const cut = new Set(mine.slice(20).map((h) => h.hid)); S.cn.hist = S.cn.hist.filter((h) => !cut.has(h.hid)); }
  };
  const hrow = (h) => ({ hid: h.hid, id: h.block_id, scope: h.scope, op: h.op, kind: h.kind, title: h.title, body: h.body, photos: clone(h.photos), tracks: [...h.tracks],
    questions: clone(h.questions), made_at: h.made_at, made_name: h.made_name, gone_at: h.gone_at, gone_name: h.gone_name });
  const cnChanges = (sc, at) => {
    const was = [], fresh = [], gone = [];
    for (const blk of S.cn.blocks.filter((x) => x.scope === sc).sort((a, b2) => (a.sort - b2.sort) || (a.id - b2.id))) {
      if ((blk.created || blk.at) > at) { fresh.push(blk.id); continue; }
      const h = S.cn.hist.filter((x) => x.block_id === blk.id && x.op === "edit" && x.gone_at > at).sort((a, b2) => (a.gone_at < b2.gone_at ? -1 : a.gone_at > b2.gone_at ? 1 : a.hid - b2.hid))[0];
      if (h && !(h.kind === blk.kind && h.title === blk.title && h.body === blk.body && JSON.stringify(h.photos) === JSON.stringify(blk.photos) && h.tracks.join(",") === blk.tracks.join(",")))
        was.push({ id: blk.id, kind: h.kind, title: h.title, body: h.body, photos: clone(h.photos), tracks: [...h.tracks] });
    }
    for (const h of S.cn.hist.filter((x) => x.scope === sc && x.op === "delete" && x.gone_at > at && (x.created || x.made_at) <= at && !cnHere(x.block_id)))
      gone.push({ id: h.block_id, kind: h.kind, title: h.title, tracks: [...h.tracks], at: h.gone_at });
    return { at, was, fresh, gone };
  };
  function concept(fn, p, b) {
    if (!p) return { ok: false, error: "auth" };
    if (fn === "concept_meta_set") {
      if (opts.noStage57) return { code: "PGRST202", message: "Could not find the function" };
      const sc = String(b.p_scope || "").trim();
      if (!cnCan(p, sc)) return { ok: false, error: "forbidden" };
      if (b.p_mode != null && !["", "info", "credit"].includes(b.p_mode)) return { ok: false, error: "bad_mode" };
      S.cn.meta = S.cn.meta || {};
      const old = S.cn.meta[sc] || { title: "", sub: "", mode: "" };
      const m = { title: b.p_title == null ? old.title : cnSpace(b.p_title, 40), sub: b.p_sub == null ? old.sub : cnSpace(b.p_sub, 60), mode: b.p_mode == null ? old.mode : b.p_mode };
      if (!m.title && !m.sub && !m.mode) delete S.cn.meta[sc]; else S.cn.meta[sc] = m;
      return { ok: true, meta: cnMeta(sc) };
    }
    if (fn === "concept_get") {
      const mine = p.restaurant || null;
      let rest = String(b.p_restaurant || "").trim() || mine;
      if (rest !== mine && !cnNet(p)) rest = mine;
      const scopes = [...new Set(S.cn.blocks.filter((x) => x.scope !== "" && x.scope !== rest && CN_PUBLIC.includes(x.kind)).map((x) => x.scope))].sort();
      const venues = cnNet(p) ? [...new Set([...PEOPLE.filter((e) => (e.status || "active") === "active" && e.restaurant).map((e) => e.restaurant), ...S.cn.blocks.filter((x) => x.scope).map((x) => x.scope)])].sort() : null;
      const rn = readOf(p.id + "|"), rv = rest ? readOf(p.id + "|" + rest) : null, vn = cnVer(""), vv = rest ? cnVer(rest) : "";
      const s58 = opts.noStage58 ? {} : {
        read_at: { net: rn ? rn.at : null, venue: rv ? rv.at : null },
        changes: { net: rn && rn.at && vn && rn.ver !== vn ? cnChanges("", rn.at) : null, venue: rv && rv.at && vv && rv.ver !== vv ? cnChanges(rest, rv.at) : null } };
      return { ok: true, mine, restaurant: rest, net: { blocks: cnList(""), ver: vn, ...(opts.noStage58 ? {} : { at: cnAt("") }) },
        venue: rest ? { name: rest, blocks: cnList(rest), ver: vv, ...(opts.noStage58 ? {} : { at: cnAt(rest) }) } : null,
        others: scopes.map((sc) => ({ name: sc, blocks: cnList(sc, CN_PUBLIC) })),
        read: { net: rn ? rn.ver : null, venue: rv ? rv.ver : null }, ...s58,
        can: { net: cnCan(p, ""), venue: !!rest && cnCan(p, rest) }, venues,
        ...(opts.noStage57 ? {} : { meta: { net: cnMeta(""), venue: rest ? cnMeta(rest) : null } }) };
    }
    if (fn === "concept_save") {
      const x = b.p_block;
      if (!x || typeof x !== "object") return { ok: false, error: "bad_request" };
      const sc = String(x.scope || "").trim();
      if (!cnCan(p, sc)) return { ok: false, error: "forbidden" };
      if (!CN_KIND_IDS.includes(x.kind)) return { ok: false, error: "bad_kind" };
      const title = cnStr(x.title, 80), body = cnStr(x.body, 6000);
      if (!title) return { ok: false, error: "no_title" };
      const photos = [];
      for (const ph of (Array.isArray(x.photos) ? x.photos : []).slice(0, 8)) {
        const id = Number(ph && ph.id);
        if (Number.isInteger(id) && S.cn.photos[id] && S.cn.photos[id].scope === sc && !photos.some((y) => y.id === id)) photos.push({ id, cap: cnStr(ph.cap, 120) });
      }
      if (!body && !photos.length) return { ok: false, error: "empty" };
      const tracks = [...new Set((Array.isArray(x.tracks) ? x.tracks : []).filter((t) => CN_TRACKS.includes(t)))].sort();
      const questions = (Array.isArray(x.questions) ? x.questions : []).map(cleanQuestion).filter(Boolean).slice(0, 12);
      const sort = Number.isInteger(x.sort) ? x.sort : null;
      let blk;
      if (x.id != null && /^\d{1,15}$/.test(String(x.id))) {
        blk = S.cn.blocks.find((y) => y.id === Number(x.id) && y.scope === sc);
        if (!blk) return { ok: false, error: "not_found" };
        if (!opts.noStage58 && !sameBlock(blk, { kind: x.kind, title, body, photos, tracks, questions })) histPush(blk, "edit", full(p));   // v192: прежняя версия — в историю
        Object.assign(blk, { kind: x.kind, title, body, photos, tracks, questions, sort: sort == null ? blk.sort : sort, at: now(), by: full(p) });
      } else {
        if (S.cn.blocks.filter((y) => y.scope === sc).length >= 40) return { ok: false, error: "too_many" };
        S.cn.seq++;
        blk = { id: S.cn.seq, scope: sc, kind: x.kind, title, body, photos, tracks, questions,
          sort: sort == null ? Math.max(0, ...S.cn.blocks.filter((y) => y.scope === sc).map((y) => y.sort)) + 1 : sort, at: now(), by: full(p), created: now() };
        S.cn.blocks.push(blk);
      }
      return { ok: true, block: clone(blk), ver: cnVer(sc) };
    }
    if (fn === "concept_delete") {
      const blk = S.cn.blocks.find((y) => y.id === Number(b.p_id));
      if (!blk) return { ok: false, error: "not_found" };
      if (!cnCan(p, blk.scope)) return { ok: false, error: "forbidden" };
      S.cn.blocks = S.cn.blocks.filter((y) => y !== blk);
      if (opts.noStage58) { for (const ph of blk.photos) if (!S.cn.blocks.some((y) => y.scope === blk.scope && y.photos.some((z) => z.id === ph.id))) delete S.cn.photos[ph.id]; }
      else histPush(blk, "delete", full(p));   // v192: блок можно вернуть, фото остаются
      return { ok: true, ver: cnVer(blk.scope) };
    }
    if (fn === "concept_order") {
      const sc = String(b.p_scope || "").trim();
      if (!cnCan(p, sc)) return { ok: false, error: "forbidden" };
      (Array.isArray(b.p_ids) ? b.p_ids : []).forEach((id, i) => { const blk = S.cn.blocks.find((y) => y.id === Number(id) && y.scope === sc); if (blk) blk.sort = i + 1; });
      return { ok: true };
    }
    if (fn === "concept_photo_put") {
      const sc = String(b.p_scope || "").trim();
      if (!cnCan(p, sc)) return { ok: false, error: "forbidden" };
      const ok64 = (v) => typeof v === "string" && /^[A-Za-z0-9+/]+={0,2}$/.test(v);
      if (!ok64(b.p_full) || !ok64(b.p_thumb) || b.p_full.length > 640000 || b.p_thumb.length > 110000 || b.p_full.length < 100) return { ok: false, error: "bad_photo" };
      S.cn.pseq++;
      S.cn.photos[S.cn.pseq] = { scope: sc, full: b.p_full, thumb: b.p_thumb, w: b.p_w || null, h: b.p_h || null };
      return { ok: true, id: S.cn.pseq };
    }
    if (fn === "concept_photo") {
      const ph = S.cn.photos[Number(b.p_id)];
      if (!ph) return { ok: false, error: "not_found" };
      return { ok: true, data: b.p_full ? ph.full : ph.thumb, mime: ph.mime || "image/jpeg", w: ph.w || null, h: ph.h || null };
    }
    if (fn === "concept_read") {
      const sc = String(b.p_scope || "").trim();
      if (sc !== "" && sc !== p.restaurant) return { ok: false, error: "forbidden" };
      const v = cnVer(sc);
      if (!v) return { ok: true, ver: "" };
      const was = readOf(p.id + "|" + sc);
      // v192: дата — первая отметка этой редакции
      S.cn.reads[p.id + "|" + sc] = { ver: v, at: was && was.ver === v && was.at ? was.at : now() };
      return { ok: true, ver: v, ...(opts.noStage58 ? {} : { at: S.cn.reads[p.id + "|" + sc].at }) };
    }
    if (fn === "concept_reads") {
      if (!isLead(p)) return { ok: false, error: "forbidden" };
      const rest = String(b.p_restaurant || "").trim() || p.restaurant;
      if (rest !== p.restaurant && !cnNet(p)) return { ok: false, error: "forbidden" };
      const vn = cnVer(""), vv = cnVer(rest);
      // v192 (этап 58): и сам руководитель (me), дата отметки нынешней редакции (at) и последняя отметка вообще (was)
      const rows = PEOPLE.filter((e) => e.restaurant === rest && !e.is_admin && (e.status || "active") === "active" && (!opts.noStage58 || e.id !== p.id)).map((e) => {
        const rn = readOf(e.id + "|"), rv = readOf(e.id + "|" + rest);
        const net = vn === "" || !!(rn && rn.ver === vn), venue = vv === "" || !!(rv && rv.ver === vv);
        const ats = [vn && rn ? rn.at : null, vv && rv ? rv.at : null].filter(Boolean).sort();
        const was = [rn && rn.at, rv && rv.at].filter(Boolean).sort().slice(-1)[0] || null;
        return { id: e.id, name: full(e), pos: String(e.position || "").toLowerCase(), net, venue, at: net && venue ? ats.slice(-1)[0] || null : null,
          ...(opts.noStage58 ? {} : { was, me: e.id === p.id }) };
      }).sort((x, y) => (x.net && x.venue) - (y.net && y.venue) || x.name.localeCompare(y.name));
      return { ok: true, restaurant: rest, net_ver: vn, venue_ver: vv, rows, ...(opts.noStage58 ? {} : { net_at: cnAt(""), venue_at: cnAt(rest) }) };
    }
    if (fn === "concept_notify") {
      const sc = String(b.p_scope || "").trim();
      if (!cnCan(p, sc)) return { ok: false, error: "forbidden" };
      if (!cnVer(sc)) return { ok: false, error: "empty" };
      const txt = "Обновили «О нас»: " + (sc === "" ? "концепция и стандарты сети." : "концепция и стандарты «" + sc + "».") +
        (opts.noStage58 ? "\nОткрой и отметь «Прочитал(а)»." : "\nПосмотри, что изменилось, и отметь «Ознакомлен(а)».");   // v192: этап 58
      let n = 0, m = 0;
      for (const e of PEOPLE.filter((x) => (x.status || "active") === "active" && x.id !== p.id && (sc === "" || x.restaurant === sc))) {
        m++;
        if (!S.tgLinked.includes(e.id) || S.tgOff[e.id]) continue;
        const k = e.id + "|" + TODAY;
        if (S.cn.sent[k]) continue;
        S.cn.sent[k] = true; n++;
        ping(e.id, txt, null, null, null, { kind: "about", kb: [[{ text: "О нас", go: "about" }]] });
      }
      return { ok: true, sent: n, people: m, bot: true };
    }
    // v192 (Доп. 517, этап 58)
    if (fn === "concept_history") {
      if (opts.noStage58) return NO58;
      if (b.p_id != null) {
        const id = Number(b.p_id), blk = S.cn.blocks.find((x) => x.id === id);
        const sc = blk ? blk.scope : ((S.cn.hist.filter((h) => h.block_id === id).slice(-1)[0] || {}).scope);
        if (sc == null) return { ok: false, error: "not_found" };
        if (!cnCan(p, sc)) return { ok: false, error: "forbidden" };
        const versions = S.cn.hist.filter((h) => h.block_id === id && h.op === "edit").sort((a, b2) => (a.gone_at < b2.gone_at ? 1 : a.gone_at > b2.gone_at ? -1 : b2.hid - a.hid)).slice(0, 20).map(hrow);
        return { ok: true, id, scope: sc, versions };
      }
      const sc = String(b.p_scope || "").trim();
      if (!cnCan(p, sc)) return { ok: false, error: "forbidden" };
      const gone = S.cn.hist.filter((h) => h.scope === sc && h.op === "delete" && !cnHere(h.block_id)).sort((a, b2) => (a.gone_at < b2.gone_at ? 1 : -1)).slice(0, 30).map(hrow);
      return { ok: true, scope: sc, gone };
    }
    if (fn === "concept_revert") {
      if (opts.noStage58) return NO58;
      const h = S.cn.hist.find((x) => x.hid === Number(b.p_hid));
      if (!h) return { ok: false, error: "not_found" };
      if (!cnCan(p, h.scope)) return { ok: false, error: "forbidden" };
      const photos = h.photos.filter((ph) => S.cn.photos[ph.id] && S.cn.photos[ph.id].scope === h.scope);
      if (!String(h.body || "").trim() && !photos.length) return { ok: false, error: "empty" };
      let blk = S.cn.blocks.find((x) => x.id === h.block_id);
      const content = { kind: h.kind, title: h.title, body: h.body, photos: clone(photos), tracks: [...h.tracks], questions: clone(h.questions) };
      if (blk) {
        if (blk.scope !== h.scope) return { ok: false, error: "not_found" };
        if (!sameBlock(blk, content)) histPush(blk, "edit", full(p));
        Object.assign(blk, content, { at: now(), by: full(p) });
      } else {
        if (S.cn.blocks.filter((y) => y.scope === h.scope).length >= 40) return { ok: false, error: "too_many" };
        blk = { id: h.block_id, scope: h.scope, ...content, sort: h.sort, at: now(), by: full(p), created: h.created || now() };
        S.cn.blocks.push(blk);
        S.cn.hist = S.cn.hist.filter((x) => !(x.block_id === h.block_id && x.op === "delete"));
      }
      return { ok: true, block: clone(blk), ver: cnVer(blk.scope) };
    }
    if (fn === "concept_ticket") {
      if (opts.noStage58) return NO58;
      if (!["concept_pdf", "concept_acks_pdf"].includes(b.p_kind)) return { ok: false, error: "kind" };
      if (b.p_kind === "concept_acks_pdf" && !isLead(p)) return { ok: false, error: "forbidden" };
      if (!b.p_payload || typeof b.p_payload !== "object") return { ok: false, error: "bad" };
      if (JSON.stringify(b.p_payload).length > 3500000) return { ok: false, error: "too_big" };
      S.cn.ticket = (S.cn.ticket || 0) + 1;
      return { ok: true, ticket: (String(S.cn.ticket).padStart(4, "0") + "c").repeat(13).slice(0, 64) };
    }
    return undefined;
  }

  // ── v146 (Доп. 467, этап 51): фото урока — как supabase-stage51-lesson-photos.sql. opts.lessonPhotos: { "урок|заведение": { full,
  // thumb, w, h, by } } — снимки демо (заведение пустое — вся сеть); в состоянии (S.lp) — только поставленное и убранное в демо
  // (null — убрано), чтобы не возить снимки примера в localStorage. Права — как у «О нас» (cnCan); opts.noStage51 — этапа нет
  if (!S.lp) S.lp = {};
  const lpSeed = opts.lessonPhotos || {};
  const lpHash = (str) => { let h1 = 0x811c9dc5, h2 = 0x01000193; for (let i = 0; i < str.length; i += 7) { const c = str.charCodeAt(i); h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0; h2 = Math.imul(h2 + c, 0x9e3779b1) >>> 0; }
    return (h1.toString(16).padStart(8, "0") + h2.toString(16).padStart(8, "0")).slice(0, 12); };
  const lpAll = () => {
    const out = {};
    for (const [k, x] of Object.entries(lpSeed)) out[k] = { ...x, ver: x.ver || lpHash(x.full), at: x.at || new Date(clock() - 2 * 864e5).toISOString() };
    for (const [k, x] of Object.entries(S.lp)) { if (x) out[k] = x; else delete out[k]; }
    return out;
  };
  function lessonPhotos(fn, p, b) {
    if (!p) return { ok: false, error: "auth" };
    const rest = p.restaurant || null;
    const all = lpAll();
    if (fn === "lesson_photos") {
      const items = Object.entries(all).map(([k, x]) => { const i = k.indexOf("|"); return { lesson: k.slice(0, i), scope: k.slice(i + 1), ver: x.ver, w: x.w || null, h: x.h || null, by: x.by || "", at: x.at || null }; })
        .filter((it) => it.scope === "" || it.scope === rest).sort((a, b2) => a.lesson.localeCompare(b2.lesson) || a.scope.localeCompare(b2.scope));
      return { ok: true, restaurant: rest, items, can: { net: cnCan(p, ""), venue: !!rest && cnCan(p, rest) } };
    }
    if (fn === "lesson_photo") {
      const lesson = String(b.p_lesson || "");
      const want = b.p_scope == null ? null : String(b.p_scope).trim();
      let sc = want;
      if (want === null) sc = rest && all[lesson + "|" + rest] ? rest : "";
      else if (want !== "" && want !== rest) return { ok: false, error: "not_found" };
      const x = all[lesson + "|" + sc];
      if (!x) return { ok: false, error: "not_found" };
      return { ok: true, lesson, scope: sc, ver: x.ver, data: b.p_full ? x.full : x.thumb, mime: "image/jpeg", w: x.w || null, h: x.h || null };
    }
    if (fn === "lesson_photo_set") {
      const sc = String(b.p_scope || "").trim();
      if (!cnCan(p, sc)) return { ok: false, error: "forbidden" };
      const lesson = String(b.p_lesson || "");
      if (!ID_RE.test(lesson)) return { ok: false, error: "bad_request" };
      const ok64 = (v) => typeof v === "string" && /^[A-Za-z0-9+/]+={0,2}$/.test(v);
      if (!ok64(b.p_full) || !ok64(b.p_thumb) || b.p_full.length > 640000 || b.p_thumb.length > 110000 || b.p_full.length < 100) return { ok: false, error: "bad_photo" };
      if (Object.keys(all).filter((k) => k.endsWith("|" + sc) && k !== lesson + "|" + sc && k.slice(k.indexOf("|") + 1) === sc).length >= 600) return { ok: false, error: "too_many" };
      const ver = lpHash(b.p_full);
      const w = Number(b.p_w) >= 1 && Number(b.p_w) <= 10000 ? Number(b.p_w) : null, h = Number(b.p_h) >= 1 && Number(b.p_h) <= 10000 ? Number(b.p_h) : null;
      S.lp[lesson + "|" + sc] = { full: b.p_full, thumb: b.p_thumb, w, h, ver, by: full(p), at: new Date(clock()).toISOString() };
      return { ok: true, ver, scope: sc };
    }
    if (fn === "lesson_photo_del") {
      const sc = String(b.p_scope || "").trim();
      if (!cnCan(p, sc)) return { ok: false, error: "forbidden" };
      const k = String(b.p_lesson || "") + "|" + sc;
      const had = !!all[k];
      S.lp[k] = null;
      return { ok: true, removed: had ? 1 : 0 };
    }
    return undefined;
  }

  // ── v167 (Доп. 492, этап 53): редактор справочника — как supabase-stage53-ref-book.sql. opts.refBook: [{ id, kind, parent,
  // title, sub, body, hidden, sort }] — правки примера (по умолчанию их нет: справочник штатный). Читают все, кто вошёл;
  // пишет только владелец. Строка заменяется целиком; свой раздел («rs-…») убирают вместе с его главами. opts.noStage53 — этапа нет
  const RB_ID = /^[A-Za-z0-9_.:-]{1,60}$/;
  const rbRow = (it, at) => ({ id: String(it.id), kind: it.kind, parent: typeof it.parent === "string" ? it.parent : "", title: typeof it.title === "string" && it.title ? it.title : null,
    sub: typeof it.sub === "string" && it.sub ? it.sub : null, body: typeof it.body === "string" ? it.body : null, hidden: it.hidden === true,
    sort: typeof it.sort === "number" && Number.isFinite(it.sort) ? Math.round(it.sort) : null, at });
  if (!S.rb) { const seed = (opts.refBook || []).filter((r) => r && RB_ID.test(String(r.id || "")) && (r.kind === "sec" || r.kind === "ch"));
    S.rb = { ver: seed.length ? 1 : 0, items: Object.fromEntries(seed.map((r) => [String(r.id), rbRow(r, new Date(clock() - 864e5).toISOString())])) }; }
  function refBook(fn, p, b) {
    if (!p) return { ok: false, error: "auth" };
    if (fn === "ref_book") {
      const can = { edit: !!p.is_admin }, ver = String(S.rb.ver);
      if (b.p_have != null && String(b.p_have) === ver) return { ok: true, ver, same: true, can };
      const items = Object.values(S.rb.items).sort((x, y) => (x.kind < y.kind ? 1 : x.kind > y.kind ? -1 : 0) || (x.sort == null ? 1e9 : x.sort) - (y.sort == null ? 1e9 : y.sort) || (x.id < y.id ? -1 : 1));
      return { ok: true, ver, items: clone(items), can };
    }
    if (fn === "ref_book_save") {
      if (!p.is_admin) return { ok: false, error: "forbidden" };
      const put = b.p_items == null ? [] : b.p_items, del = b.p_del == null ? [] : b.p_del;
      if (!Array.isArray(put) || !Array.isArray(del)) return { ok: false, error: "bad_request" };
      if (put.length > 400 || del.length > 400) return { ok: false, error: "too_many" };
      const str = (v) => (v == null ? "" : String(v));
      for (const it of put) {
        const id = str(it && it.id);
        if (!it || !RB_ID.test(id) || (it.kind !== "sec" && it.kind !== "ch") || !/^[A-Za-z0-9_.:-]{0,60}$/.test(str(it.parent)) || str(it.title).length > 160 || str(it.sub).length > 240
          || str(it.body).length > 60000 || (it.sort != null && typeof it.sort !== "number") || (it.hidden != null && typeof it.hidden !== "boolean")) return { ok: false, error: "bad_item", id };
      }
      for (const d of del) if (typeof d !== "string" || !RB_ID.test(d)) return { ok: false, error: "bad_item" };
      const after = new Set(Object.keys(S.rb.items).filter((id) => !del.includes(id)));
      for (const it of put) after.add(String(it.id));
      if (after.size > 800) return { ok: false, error: "too_many" };
      for (const [id, r] of Object.entries(S.rb.items)) if (r.kind === "ch" && /^rs-/.test(r.parent) && del.includes(r.parent)) delete S.rb.items[id];
      for (const d of del) delete S.rb.items[d];
      const now = new Date(clock()).toISOString();
      for (const it of put) S.rb.items[String(it.id)] = rbRow(it, now);
      S.rb.ver += 1;
      return { ok: true, ver: String(S.rb.ver) };
    }
    return undefined;
  }

  // ── v158 (Доп. 483, этап 52): фото сотрудников — как supabase-stage52-staff-photos.sql. opts.staffPhotos: { номер сотрудника:
  // { full, thumb } } — нарисованные портреты демо; в состоянии (S.sp) — только поставленное и убранное в демо (null — убрано).
  // Своё ставит и убирает сам сотрудник; чужое — руководитель у своего заведения, сеть — у любого. opts.noStage52 — этапа нет
  if (!S.sp) S.sp = {};
  const spSeed = opts.staffPhotos || {};
  const spAll = () => {
    const out = {};
    for (const [k, x] of Object.entries(spSeed)) out[k] = { ...x, ver: x.ver || lpHash(x.full), at: x.at || new Date(clock() - 3 * 864e5).toISOString() };
    for (const [k, x] of Object.entries(S.sp)) { if (x) out[k] = x; else delete out[k]; }
    return out;
  };
  const spActive = (id) => PEOPLE.find((e) => String(e.id) === String(id) && (e.status || "active") === "active") || null;
  const spTouch = (p, t) => !!p && (cnNet(p) || (!!t && String(t.id) === String(p.id)) || (!!t && isLead(p) && t.restaurant === p.restaurant));
  function staffPhotos(fn, p, b) {
    if (!p) return { ok: false, error: "auth" };
    const all = spAll();
    if (fn === "staff_photos") {
      const items = Object.entries(all).map(([id, x]) => { const e = spActive(id); return e ? { id: String(id), name: e.name || "", surname: e.surname || "", restaurant: e.restaurant || "", position: opts.noPhotoPos ? undefined : String(e.position || "").toLowerCase(), ver: x.ver, at: x.at || null } : null; })
        .filter(Boolean).sort((a, b2) => a.restaurant.localeCompare(b2.restaurant) || a.name.localeCompare(b2.name) || a.surname.localeCompare(b2.surname));
      return { ok: true, me: String(p.id), restaurant: p.restaurant || null, items, can: { network: cnNet(p), lead: isLead(p) } };
    }
    if (fn === "staff_photo") {
      const f = !!b.p_full;
      const ids = (Array.isArray(b.p_ids) ? b.p_ids : []).slice(0, f ? 1 : 24).map(String);
      const items = ids.filter((id, i) => ids.indexOf(id) === i && all[id] && spActive(id)).sort().map((id) => ({ id, ver: all[id].ver, mime: "image/jpeg", data: f ? all[id].full : all[id].thumb }));
      return { ok: true, items };
    }
    const target = String(b.p_emp == null ? "" : b.p_emp).trim() || String(p.id);
    if (fn === "staff_photo_set") {
      if (target !== String(p.id)) {
        const t = spActive(target);
        if (!t) return { ok: false, error: "not_found" };
        if (!spTouch(p, t)) return { ok: false, error: "forbidden" };
      }
      const ok64 = (v) => typeof v === "string" && /^[A-Za-z0-9+/]+={0,2}$/.test(v);
      if (!ok64(b.p_full) || !ok64(b.p_thumb) || b.p_full.length > 200000 || b.p_thumb.length > 40000 || b.p_full.length < 100 || b.p_thumb.length < 40) return { ok: false, error: "bad_photo" };
      const ver = lpHash(b.p_full);
      S.sp[target] = { full: b.p_full, thumb: b.p_thumb, ver, by: full(p), at: new Date(clock()).toISOString() };
      return { ok: true, id: target, ver };
    }
    if (fn === "staff_photo_del") {
      if (target !== String(p.id) && !spTouch(p, spActive(target))) return { ok: false, error: "forbidden" };
      const had = !!all[target];
      S.sp[target] = null;
      return { ok: true, id: target, removed: had ? 1 : 0 };
    }
    return undefined;
  }

  // ── v198: этап 61 — заведения и должности ─────────────────────────────────────────────────────────────────────
  function orgState() {
    if (!S.org) {
      S.org = orgSeed([...DEMO_NET, ...new Set(PEOPLE.map((e) => e.restaurant))], DEMO_NET[0]); S.org.place = {}; S.org.hired = []; S.org.renamed = {}; S.org.seq = 0;
      if (opts.net2) { const v = S.org.venues.find((x) => x.name === "Порт"); if (v) v.hidden = false; }   // v199: второе заведение в списке
    }
    // v200 (этап 63): «Управляющий» — своя должность «работает как» менеджер, старше менеджера
    if (!opts.noStage63 && !S.org.positions.some((x) => x.id === "pupravl00")) {
      S.org.positions.push({ id: "pupravl00", label: "Управляющий", base: "manager", builtin: false, hidden: false, sort: S.org.positions.length, staff: 0 });
    }
    return S.org;
  }
  const restNow = (name) => { const o = orgState(); let n = name, k = 0; while (o.renamed[n] && k++ < 20) n = o.renamed[n]; return n; };
  // все сотрудники с переводами, переименованиями и новыми (сотрудники демо — в коде, правки — в S)
  function staffAll() {
    const o = orgState();
    return [...PEOPLE.map((e) => ({ ...e, ...(o.place[e.id] || {}) })), ...o.hired.map((e) => ({ ...e, ...(o.place[e.id] || {}) }))]
      .map((e) => ({ ...e, restaurant: restNow(e.restaurant) }));
  }
  function orgLists(p) {
    const o = orgState(), all = staffAll(), adm = !!p.is_admin, net = adm || p.position === "senior", lead = isLead(p);
    const me = all.find((e) => e.id === p.id) || p;
    return { ok: true, can_edit: adm,
      venues: o.venues.map((v) => ({ name: v.name, hidden: v.hidden, sort: v.sort, ...(adm ? { staff: all.filter((e) => e.restaurant === v.name).length } : {}) }))
        .sort((a, b) => (a.hidden - b.hidden) || (a.sort - b.sort) || a.name.localeCompare(b.name, "ru")),
      positions: o.positions.map((x) => ({ id: x.id, label: x.label, base: x.base, builtin: x.builtin, hidden: x.hidden, sort: x.sort,
        ...(adm ? { staff: all.filter((e) => (x.builtin ? e.position === x.id && !e.job_title : e.job_title === x.id)).length } : {}) })).sort((a, b) => a.sort - b.sort),
      titles: lead ? Object.fromEntries(all.filter((e) => e.job_title && (net || e.restaurant === me.restaurant)).map((e) => [e.id, e.job_title])) : {},
      me: { restaurant: me.restaurant, position: me.position, title: me.job_title || null } };
  }
  function org(fn, p, b) {
    if (opts.noStage61 && fn !== "admin_create_employee") return { code: "PGRST202", message: "Could not find the function" };
    if (!p) return { ok: false, error: "auth" };
    const o = orgState();
    if (fn === "org_lists") return orgLists(p);
    if (fn === "admin_create_employee" || fn === "admin_create_employee_t") {
      if (!isLead(p)) return { ok: false, error: "forbidden" };
      let pos = String(b.p_position || "waiter"), title = null;
      if (fn === "admin_create_employee_t") {
        const t = o.positions.find((x) => x.id === b.p_title && !x.hidden);
        if (!t) return { ok: false, error: "no_position" };
        if (!o.venues.some((v) => v.name === cleanName(b.p_restaurant))) return { ok: false, error: "no_venue" };
        pos = t.base; title = t.builtin ? null : t.id;
      }
      o.seq += 1;
      const e = { id: "h-" + o.seq, name: cleanName(b.p_name), surname: cleanName(b.p_surname), restaurant: cleanName(b.p_restaurant) || R0, position: pos, is_admin: false, job_title: title };
      o.hired.push(e);
      return { ok: true, code: "ДЕМО-" + String(1000 + o.seq), employee_id: e.id, job_title: title };
    }
    if (!p.is_admin) return { ok: false, error: "forbidden" };
    if (fn === "org_venue_save") {
      const r = venueOp(o, { name: b.p_name, newName: b.p_new, hidden: b.p_hidden });
      if (!r.ok) return r;
      if (r.from) o.renamed[r.from] = r.name;
      return { ...orgLists(p), done: r.done, name: r.name };
    }
    if (fn === "org_position_save") {
      const r = positionOp(o, { id: b.p_id, label: b.p_label, base: b.p_base, hidden: b.p_hidden });
      if (!r.ok) return r;
      if (r.done === "based") {   // новая «работает как» — у всех, у кого эта должность
        const t = o.positions.find((x) => x.id === r.id);
        for (const e of staffAll()) if (e.job_title === t.id) o.place[e.id] = { ...(o.place[e.id] || {}), position: t.base, job_title: t.id };
      }
      return { ...orgLists(p), done: r.done, id: r.id };
    }
    if (fn === "admin_employee_place") {
      const e = staffAll().find((x) => x.id === b.p_employee_id);
      if (!e) return { ok: false, error: "not_found" };
      const rest = cleanName(b.p_restaurant);
      if (!o.venues.some((v) => v.name === rest && !v.hidden)) return { ok: false, error: "no_venue" };
      const t = o.positions.find((x) => x.id === b.p_title && !x.hidden);
      if (!t) return { ok: false, error: "no_position" };
      const pos = e.is_admin ? e.position : t.base, title = e.is_admin ? (e.job_title || null) : (t.builtin ? null : t.id);
      o.place[e.id] = { restaurant: rest, position: pos, job_title: title };
      return { ok: true, employee: { id: e.id, restaurant: rest, position: pos, job_title: title } };
    }
    return undefined;
  }

  function rpc(fn, b) {
    b = b || {};
    const p0 = PEOPLE.find((e) => e.id === TOK[b.p_token]) || null;
    const p = p0 && LENS && (p0.is_admin || p0.position === "senior") ? { ...p0, restaurant: LENS } : p0;
    if (fn === "whoami") return p ? { ok: true, employee: clone(p) } : { ok: false, error: "auth" };
    if (fn === "my_state") return p ? stateOf(p) : { ok: false, error: "auth" };
    if (fn === "my_reset_at") return { ok: true, reset_at: null };
    if (fn === "cms_list_lessons") return [];
    // ── v200 (этап 63): живая проверка; opts.noStage63 — сервер без этапа 63; v201 (этап 64): по пунктам, блиц, cid, итог
    //    человеку (lc.sent), лучшие тесты, сводка; opts.noStage64 — сервер без этапа 64 (новый вызов сохранения и сводки нет) ──
    //    v202 (этап 65): брифинг (вид brief), вопросы о блюдах и свои (ключи «модуль#имя»), просьбы, отметки, правки вопросов,
    //    план, средний у проверяющих; opts.noStage65 — сервер без этапа 65 ──
    if (/^live_check_/.test(fn) || fn === "org_position_level") {
      if (opts.noStage63) return { code: "PGRST202", message: "Could not find the function" };
      const new64 = fn === "live_check_summary" || (fn === "live_check_save" && ["p_items", "p_kind", "p_cid", "p_title", "p_repeat"].some((k) => k in b));
      if (opts.noStage64 && new64) return { code: "PGRST202", message: "Could not find the function" };
      const new65 = ["live_check_requests", "live_check_request", "live_check_flag", "live_check_questions", "live_check_question_save", "live_check_flag_done", "live_check_plan_set"].includes(fn);
      if ((opts.noStage64 || opts.noStage65) && new65) return { code: "PGRST202", message: "Could not find the function" };
      if (!p) return { ok: false, error: "auth" };
      orgState();
      const lc = S.lc || (S.lc = { checks: [], ups: ["pupravl00"], seq: 0 });
      if (!lc.sent) lc.sent = [];
      if (!lc.req) { lc.req = []; lc.flags = []; lc.q = []; lc.qseq = 0; lc.plan = 30; lc.rseq = 0; }
      const v64 = !opts.noStage64, v65 = v64 && !opts.noStage65;
      const testsOf = (e) => { const best = {}; for (const r of opts.scores || []) {
        if (r.name !== e.name || (r.surname || "") !== (e.surname || "") || !r.total) continue;
        const pct = Math.round((100 * r.score) / r.total); if (!(r.quiz_id in best) || pct > best[r.quiz_id]) best[r.quiz_id] = pct; } return best; };
      const all = staffAll().map((e) => ({ ...e, title: e.job_title || null }));
      const me = all.find((e) => e.id === p.id) || { ...p, title: null };
      const lvl = (e) => lcLevel(e, lc.ups);
      const can = (t) => lcCan(me, t, lc.ups);
      const last = (id) => { const by = {}; lc.checks.filter((k) => k.emp === id).forEach((k) => { if (!by[k.m] || k.at > by[k.m].at) by[k.m] = k; });
        return Object.values(by).sort((a, b) => (a.at < b.at ? 1 : -1)).map((k) => ({ m: k.m, t: k.t, s: k.s, p: k.p, at: k.at, by: k.by, ...(v64 ? { k: k.kind || "module" } : {}) })); };
      if (fn === "live_check_levels") return { ok: true, level: lvl(me), ups: lc.ups.slice().sort() };
      if (fn === "org_position_level") {
        if (!p.is_admin) return { ok: false, error: "forbidden" };
        const pos = S.org.positions.find((x) => x.id === b.p_id);
        if (!pos) return { ok: false, error: "not_found" };
        if (pos.builtin) return { ok: false, error: "builtin" };
        if (pos.base !== "manager") return { ok: false, error: "bad_base" };
        lc.ups = lc.ups.filter((x) => x !== pos.id).concat(b.p_up ? [pos.id] : []);
        return { ok: true, id: pos.id, up: !!b.p_up };
      }
      if (fn === "live_check_people") {
        if (lvl(me) < 20) return { ok: false, error: "forbidden" };
        const net = !!me.is_admin || me.position === "senior";
        const rest = net && cleanName(b.p_restaurant) ? cleanName(b.p_restaurant) : me.restaurant;
        const people = all.filter((e) => (e.restaurant || "") === rest && can(e))
          .sort((a, c) => lvl(c) - lvl(a) || a.name.localeCompare(c.name, "ru"))
          .map((e) => ({ id: e.id, name: e.name, surname: e.surname || "", restaurant: e.restaurant, position: e.position, title: e.title, level: lvl(e), checks: last(e.id),
            ...(v64 ? { quiz: [...new Set(S.quizzes[e.id] || [])] } : {}) }));
        return { ok: true, restaurant: rest, me: { level: lvl(me), title: me.title }, people };
      }
      if (fn === "live_check_person") {
        const t = all.find((e) => e.id === (String(b.p_emp || "").trim() || p.id));
        if (!t) return { ok: false, error: "not_found" };
        const ok = can(t);
        if (!(t.id === p.id || ok || me.is_admin || me.position === "senior")) return { ok: false, error: "forbidden" };
        return { ok: true, can: ok, person: { id: t.id, name: t.name, surname: t.surname || "", restaurant: t.restaurant, position: t.position, title: t.title, level: lvl(t) },
          lessons: [...new Set(S.progress[t.id] || [])], quiz: [...new Set(S.quizzes[t.id] || [])], ...(v64 ? { tests: testsOf(t) } : {}),
          checks: lc.checks.filter((k) => k.emp === t.id).sort((a, c) => (a.at < c.at ? 1 : -1))
            .map((k) => ({ id: k.id, t: k.t, m: k.m, marks: k.marks.slice(), s: k.s, p: k.p, note: k.note, by: k.by, at: k.at, mine: k.byId === p.id,
              ...(v64 ? { k: k.kind || "module", it: k.items || null, ti: k.title || null, rp: k.repeat || null } : {}) })) };
      }
      if (fn === "live_check_save") {
        const t = all.find((e) => e.id === String(b.p_emp || "").trim());
        if (!t) return { ok: false, error: "not_found" };
        if (!can(t)) return { ok: false, error: "forbidden" };
        const cid = b.p_cid == null ? null : String(b.p_cid);
        if (cid !== null && !/^[A-Za-z0-9_-]{6,40}$/.test(cid)) return { ok: false, error: "bad_request" };
        const dup = cid && lc.checks.find((k) => k.byId === me.id && k.cid === cid);
        if (dup) return { ok: true, id: dup.id, score: dup.s, passed: dup.p, at: dup.at, dup: true };
        const kind = b.p_kind || "module", items = b.p_items == null ? null : b.p_items;
        const kinds = v65 ? ["module", "blitz", "brief"] : ["module", "blitz"];
        if (!LC_TRACKS.includes(b.p_track) || !/^[a-z0-9_-]{1,40}$/.test(String(b.p_module || "")) || !kinds.includes(kind)
          || (kind === "module" ? ["blitz", "brief"].includes(b.p_module) : b.p_module !== kind) || String(b.p_note || "").length > 500) return { ok: false, error: "bad_request" };
        if (kind === "brief" && !items) return { ok: false, error: "bad_request" };
        const keyRe = v65 ? /^[a-z0-9_-]{1,40}#[a-z0-9_-]{1,40}$/ : /^[a-z0-9_-]{1,40}#[0-9]{1,3}$/;
        let sc, marks;
        if (items) {
          const okIt = Array.isArray(items) && items.length >= 1 && items.length <= 8 && new Set(items.map((x) => x && x.k)).size === items.length
            && items.every((x) => x && keyRe.test(String(x.k)) && Number.isInteger(x.g) && Number.isInteger(x.o) && x.o >= 1 && x.o <= 6 && x.g >= 0 && x.g <= x.o
              && (kind !== "module" || String(x.k).split("#")[0] === b.p_module));
          sc = okIt ? pointsScore(items) : null; marks = okIt ? marksOf(items) : null;
        } else { sc = lcScore(b.p_marks); marks = Array.isArray(b.p_marks) ? b.p_marks.map(Number) : null; if (marks && marks.length > 8) sc = null; }
        if (!sc) return { ok: false, error: "bad_request" };
        const rep = Array.isArray(b.p_repeat) ? b.p_repeat.slice(0, 6).map((x) => ({ l: String(x.l), t: String(x.t || "").trim() })) : null;
        lc.seq += 1;
        const at = new Date(clock()).toISOString();
        const title = String(b.p_title || "").replace(/\s+/g, " ").trim().slice(0, 80) || null;
        lc.checks.push({ id: lc.seq, emp: t.id, t: b.p_track, m: b.p_module, marks, s: sc.score, p: sc.passed, note: String(b.p_note || "").trim() || null,
          by: full(me), byId: me.id, at, kind, items, cid, title, repeat: rep });
        // v202: проверка модуля закрывает просьбу человека
        if (v65 && kind === "module") lc.req.forEach((r) => { if (r.emp === t.id && r.m === b.p_module && !r.closed) { r.closed = at; r.check = lc.seq; } });
        // итог человеку (как этап 64: бот и телефон) — в демо записываем, что ушло бы; брифинг — только если назвал не всё
        const g = items ? items.reduce((a, x) => a + x.g, 0) : 0, o = items ? items.reduce((a, x) => a + x.o, 0) : 0;
        const head = kind === "brief" ? "Вопрос на брифинге: названо " + g + " из " + o + " пунктов."
          : "Живая проверка" + (kind === "blitz" ? ", блиц" : " «" + (title || b.p_module) + "»") + ": " + sc.score + "%, " + (sc.passed ? "зачтено." : "не зачтено.");
        if (v64 && !(kind === "brief" && g >= o)) lc.sent.push({ emp: t.id, at, text: head
          + (rep && rep.length ? "\n" + (b.p_module === "menu" ? "Повторить блюда: " : "Повторить: ") + rep.map((x) => "«" + x.t + "»").join(", ") + "." : ""),
          go: rep && rep.length && b.p_module !== "menu" ? "lesson_" + rep[0].l : "lc_me" });
        return { ok: true, id: lc.seq, score: sc.score, passed: sc.passed, at, ...(v64 ? { sent: !(kind === "brief" && g >= o) } : {}) };
      }
      if (fn === "live_check_summary") {
        if (lvl(me) < 30) return { ok: false, error: "forbidden" };
        const net = !!me.is_admin || me.position === "senior";
        const days = Math.min(365, Math.max(7, Number(b.p_days) || 30)), from = clock() - days * 864e5;
        const rest = !net ? me.restaurant : cleanName(b.p_restaurant) || null;
        const restOf = (k) => (all.find((e) => e.id === k.emp) || {}).restaurant || "";
        const rows = lc.checks.filter((k) => Date.parse(k.at) >= from && (!rest || restOf(k) === rest));
        const modRows = rows.filter((k) => (k.kind || "module") === "module");
        const avg = (a) => (a.length ? Math.round(a.reduce((x, k) => x + k.s, 0) / a.length) : 0);
        const venues = [...new Set(rows.map(restOf))].map((v) => {
          const r = rows.filter((k) => restOf(k) === v), m = r.filter((k) => (k.kind || "module") === "module");
          const by = {}; r.forEach((k) => { (by[k.by] = by[k.by] || []).push(k); });
          return { name: v, checks: m.length, blitz: r.filter((k) => k.kind === "blitz").length, ...(v65 ? { brief: r.filter((k) => k.kind === "brief").length } : {}),
            people: new Set(r.map((k) => k.emp)).size, passed: m.filter((k) => k.p).length, avg: avg(m),
            checkers: Object.entries(by).map(([name, a]) => { const mm = a.filter((k) => (k.kind || "module") === "module");
              return { name, n: a.length, ...(v65 ? { m: mm.length, avg: mm.length ? avg(mm) : null } : {}) }; }).sort((a, c) => c.n - a.n || a.name.localeCompare(c.name, "ru")) };
        }).sort((a, c) => c.checks - a.checks || a.name.localeCompare(c.name, "ru"));
        const bm = {}; modRows.forEach((k) => { const key = k.t + "|" + k.m; (bm[key] = bm[key] || []).push(k); });
        const modules = Object.entries(bm).filter(([, a]) => a.length >= 2).map(([key, a]) => ({ t: key.split("|")[0], m: key.split("|")[1], n: a.length, avg: avg(a), failed: a.filter((k) => !k.p).length }))
          .sort((a, c) => a.avg - c.avg || c.n - a.n).slice(0, 8);
        const bq = {}; rows.forEach((k) => (k.items || []).forEach((x) => { const q = bq[x.k] || (bq[x.k] = { n: 0, g: 0, o: 0 }); q.n++; q.g += x.g; q.o += x.o; }));
        const questions = Object.entries(bq).filter(([, q]) => q.n >= 3).map(([k, q]) => ({ k, n: q.n, pct: Math.round((100 * q.g) / q.o) })).sort((a, c) => a.pct - c.pct || c.n - a.n).slice(0, 10);
        const totals = { checks: modRows.length, blitz: rows.filter((k) => k.kind === "blitz").length, people: new Set(rows.map((k) => k.emp)).size,
          passed: modRows.filter((k) => k.p).length, avg: avg(modRows) };
        if (!v65) return { ok: true, days, net, restaurant: rest, totals: { ...totals, blitz: rows.length - modRows.length }, venues, modules, questions };
        // v202 (этап 65): план — кого проверить (до управляющего) и у кого за N дней была проверка модуля; средний по сети
        const pfrom = clock() - lc.plan * 864e5;
        const due = all.filter((e) => (e.status || "active") === "active" && e.restaurant && lvl(e) < 50 && (!rest || e.restaurant === rest));
        const doneOf = (e) => lc.checks.some((k) => k.emp === e.id && (k.kind || "module") === "module" && Date.parse(k.at) >= pfrom);
        const pv = [...new Set(due.map((e) => e.restaurant))].sort((a, c) => a.localeCompare(c, "ru")).map((v) => { const d = due.filter((e) => e.restaurant === v); return { name: v, due: d.length, done: d.filter(doneOf).length }; });
        const netMods = lc.checks.filter((k) => (k.kind || "module") === "module" && Date.parse(k.at) >= from);
        modules.forEach((m) => { const k = modRows.filter((x) => x.m === m.m && x.title).sort((a, c) => (a.at < c.at ? 1 : -1))[0]; if (k) m.ti = k.title; });
        return { ok: true, days, net, restaurant: rest, totals: { ...totals, brief: rows.filter((k) => k.kind === "brief").length }, net_avg: netMods.length ? avg(netMods) : null,
          venues, modules, questions, plan: { days: lc.plan, due: due.length, done: due.filter(doneOf).length, venues: pv, edit: lvl(me) >= 50 },
          requests: lc.req.filter((r) => !r.closed && (!rest || r.rest === rest)).length, flags: lvl(me) >= 50 ? new Set(lc.flags.filter((f) => !f.done).map((f) => f.k)).size : 0 };
      }
      // ── v202 (этап 65): просьбы, отметки, правки вопросов, план ──
      const TR = (x) => LC_TRACKS.includes(x), MOD = (x) => /^[a-z0-9_-]{1,40}$/.test(String(x || "")), KEY = (x) => /^[a-z0-9_-]{1,40}#[a-z0-9_-]{1,40}$/.test(String(x || ""));
      if (fn === "live_check_request") {
        if (!TR(b.p_track) || !MOD(b.p_module) || ["blitz", "brief"].includes(b.p_module) || String(b.p_title || "").length > 120) return { ok: false, error: "bad_request" };
        const open = lc.req.find((r) => r.emp === me.id && r.m === b.p_module && !r.closed);
        if (b.p_cancel) { if (open) open.closed = new Date(clock()).toISOString(); return { ok: true, cancelled: !!open }; }
        if (lc.req.filter((r) => r.emp === me.id && !r.closed && r.m !== b.p_module).length >= 10) return { ok: false, error: "too_many" };
        const lastM = lc.checks.filter((k) => k.emp === me.id && k.m === b.p_module && (k.kind || "module") === "module").sort((a, c) => (a.at < c.at ? 1 : -1))[0];
        const kind = lastM && !lastM.p ? "retake" : "check";
        if (open) { open.k = kind; if (b.p_title) open.ti = String(b.p_title).replace(/\s+/g, " ").trim().slice(0, 80); return { ok: true, id: open.id, kind, again: true }; }
        lc.rseq += 1;
        lc.req.push({ id: lc.rseq, emp: me.id, rest: me.restaurant || "", t: b.p_track, m: b.p_module, ti: String(b.p_title || "").replace(/\s+/g, " ").trim().slice(0, 80) || null, k: kind, at: new Date(clock()).toISOString(), closed: null });
        return { ok: true, id: lc.rseq, kind, again: false };
      }
      if (fn === "live_check_requests") {
        const row = (r) => ({ id: r.id, t: r.t, m: r.m, ti: r.ti, k: r.k, at: r.at });
        const mine = lc.req.filter((r) => r.emp === me.id && !r.closed).map(row);
        let people = [];
        if (lvl(me) >= 20) {
          const net = !!me.is_admin || me.position === "senior";
          const rest = net && cleanName(b.p_restaurant) ? cleanName(b.p_restaurant) : me.restaurant;
          people = lc.req.filter((r) => !r.closed).map((r) => ({ r, e: all.find((x) => x.id === r.emp) })).filter(({ e }) => e && (e.restaurant || "") === rest && can(e))
            .map(({ r, e }) => ({ ...row(r), emp: e.id, name: e.name, surname: e.surname || "" }));
        }
        return { ok: true, plan_days: lc.plan, level: lvl(me), mine, people };
      }
      if (fn === "live_check_flag") {
        if (lvl(me) < 20) return { ok: false, error: "forbidden" };
        if (!TR(b.p_track) || !KEY(b.p_key) || String(b.p_key).split("#")[0] !== b.p_module) return { ok: false, error: "bad_request" };
        const note = String(b.p_note || "").replace(/\s+/g, " ").trim().slice(0, 300) || null;
        const f = lc.flags.find((x) => x.k === b.p_key && x.by === me.id && !x.done);
        if (f) { f.note = note || f.note; f.at = new Date(clock()).toISOString(); } else lc.flags.push({ k: b.p_key, t: b.p_track, m: b.p_module, note, by: me.id, byName: full(me), at: new Date(clock()).toISOString(), done: null });
        return { ok: true };
      }
      if (fn === "live_check_questions") {
        const edit = lvl(me) >= 50;
        const rows = lc.q.slice().sort((a, c) => (a.m + "#" + a.n).localeCompare(c.m + "#" + c.n)).map((x) => ({ t: x.t, m: x.m, n: x.n, q: x.q, a: x.a, l: x.l, h: x.h, at: x.at, by: x.by }));
        const by = {}; lc.flags.filter((f) => !f.done).forEach((f) => { (by[f.k] = by[f.k] || []).push(f); });
        const flags = edit ? Object.entries(by).map(([k, a]) => ({ k, t: a[0].t, m: a[0].m, n: a.length, at: a.map((f) => f.at).sort().pop(), notes: a.map((f) => ({ note: f.note, by: f.byName, at: f.at })) }))
          .sort((a, c) => c.n - a.n || (a.at < c.at ? 1 : -1)) : [];
        return { ok: true, can_edit: edit, rows, flags };
      }
      if (fn === "live_check_question_save") {
        if (lvl(me) < 50) return { ok: false, error: "forbidden" };
        let n = b.p_n == null || b.p_n === "" ? null : String(b.p_n);
        const q = String(b.p_q || "").replace(/\s+/g, " ").trim() || null, hidden = !!b.p_hidden;
        const a = Array.isArray(b.p_a) ? b.p_a.map((x) => String(x).replace(/\s+/g, " ").trim()) : null;
        if (!TR(b.p_track) || !MOD(b.p_module) || ["blitz", "brief", "menu"].includes(b.p_module) || (n && !/^([0-9]{1,3}|c[0-9]{1,9})$/.test(n))
          || (b.p_lesson && !/^[A-Za-z0-9_.:-]{1,60}$/.test(b.p_lesson)) || (a && (!a.length || a.length > 6 || a.some((x) => !x || x.length > 200)))
          || (!hidden && (!q || q.length < 8 || q.length > 300 || !a)) || (q && q.length > 300) || (!n && hidden)) return { ok: false, error: "bad_request" };
        if (!n) { lc.qseq += 1; n = "c" + lc.qseq; }
        else if (/^c/.test(n) && !lc.q.some((x) => x.m === b.p_module && x.n === n)) return { ok: false, error: "not_found" };
        const at = new Date(clock()).toISOString();
        const old = lc.q.find((x) => x.m === b.p_module && x.n === n);
        if (old) Object.assign(old, { t: b.p_track, q: q || old.q, a: a || old.a, l: b.p_lesson || old.l, h: hidden, at, by: full(me) });
        else lc.q.push({ t: b.p_track, m: b.p_module, n, q, a, l: b.p_lesson || null, h: hidden, at, by: full(me) });
        let resolved = 0; lc.flags.forEach((f) => { if (f.k === b.p_module + "#" + n && !f.done) { f.done = at; resolved++; } });
        return { ok: true, n, at, resolved };
      }
      if (fn === "live_check_flag_done") {
        if (lvl(me) < 50) return { ok: false, error: "forbidden" };
        if (!KEY(b.p_key)) return { ok: false, error: "bad_request" };
        let resolved = 0; lc.flags.forEach((f) => { if (f.k === b.p_key && !f.done) { f.done = new Date(clock()).toISOString(); resolved++; } });
        return { ok: true, resolved };
      }
      if (fn === "live_check_plan_set") {
        if (lvl(me) < 50) return { ok: false, error: "forbidden" };
        if (![14, 30, 60, 90].includes(Number(b.p_days))) return { ok: false, error: "bad_request" };
        lc.plan = Number(b.p_days);
        return { ok: true, days: lc.plan };
      }
      if (fn === "live_check_delete") {
        const k = lc.checks.find((x) => x.id === Number(b.p_id));
        if (!k) return { ok: false, error: "not_found" };
        if (!(p.is_admin || (k.byId === p.id && clock() - Date.parse(k.at) < 864e5))) return { ok: false, error: "forbidden" };
        lc.checks = lc.checks.filter((x) => x !== k);
        return { ok: true };
      }
      return { ok: false, error: "bad_request" };
    }
    // ── v199 (этап 62): взгляд сети (org_view) и трудные вопросы одного заведения; opts.noStage62 — сервер без этапа 62 ──
    if (fn === "org_view" || fn === "quiz_hard_questions_at") {
      if (opts.noStage62) return { code: "PGRST202", message: "Could not find the function" };
      const net = !!p && (!!p.is_admin || p.position === "senior");
      if (fn === "quiz_hard_questions_at") return [];   // ответов в тестах с текстом вопроса в демо нет
      if (!p) return { ok: false, error: "auth" };
      if (!net) return { ok: false, error: "forbidden" };
      const v = cleanName(b.p_restaurant);
      if (!v) return { ok: false, error: "bad_request" };
      if (!opts.noStage61 && !orgState().venues.some((x) => x.name === v)) return { ok: false, error: "no_venue" };
      const VIEW = ["gain_month", "newbie_list", "mastery_list", "team_achievements", "candidate_list", "candidate_save", "candidate_decide", "candidate_delete", "hr_quality_get", "hr_quality_save"];
      if (!VIEW.includes(b.p_fn)) return { ok: false, error: "bad_fn" };
      const a = b.p_args && typeof b.p_args === "object" ? b.p_args : {};
      LENS = v;
      try {
        const r = rpc(b.p_fn, { ...a, p_token: b.p_token, ...(/^(candidate|hr_quality)_/.test(b.p_fn) ? { p_restaurant: v } : {}) });
        return r && r.code === "PGRST202" ? { ok: false, error: "no_stage" } : r;
      } finally { LENS = null; }
    }
    if (/^concept_/.test(fn)) { if (opts.noStage49) return { code: "PGRST202", message: "Could not find the function" }; const r = concept(fn, p, b); if (r !== undefined) return r; }   // v139: этап 49
    if (/^lesson_photo/.test(fn)) { if (opts.noStage51) return { code: "PGRST202", message: "Could not find the function" }; const r = lessonPhotos(fn, p, b); if (r !== undefined) return r; }   // v146: этап 51
    if (/^staff_photo/.test(fn)) { if (opts.noStage52) return { code: "PGRST202", message: "Could not find the function" }; const r = staffPhotos(fn, p, b); if (r !== undefined) return r; }   // v158: этап 52
    if (/^ref_book/.test(fn)) { if (opts.noStage53) return { code: "PGRST202", message: "Could not find the function" }; const r = refBook(fn, p, b); if (r !== undefined) return r; }   // v167: этап 53
    // v158: opts.scores — сданные тесты команды (рейтинг и «Лидеры ресторана»); v199 (этап 62): сеть — все заведения,
    // остальные — своё и свои прежние; без этапа 62 (opts.noStage62) — вся сеть, как раньше
    if (fn === "team_scores") {
      if (!p) return { ok: false, error: "auth" };
      const rows = clone([...(opts.scores || []), ...(opts.net2 ? NET2_SCORES : [])]);
      if (opts.noStage62) return { ok: true, rows };
      if (p.is_admin || p.position === "senior") return { ok: true, rows, scope: "all" };
      return { ok: true, scope: "restaurant", rows: rows.filter((s) => (s.restaurant || "") === (p.restaurant || "") || (s.name === p.name && (s.surname || "") === (p.surname || ""))) };
    }
    if (fn === "team_achievements") return { ok: true, rows: [] };   // v108: рекордов в демо пока нет (без ответа карточка писала «не загрузились»)
    if (fn === "team_profiles") return { ok: true, rows: [], scope: "all" };
    // v113: «Команда» у владельца — список сотрудников заведения (раньше в демо: «Не получилось загрузить список»).
    // Кто когда заходил — для подписей и итогов: Тимур ещё ждёт код, Илья не заходил больше недели
    if (fn === "admin_list_employees") {
      if (!p || !p.is_admin) return { ok: false, error: "forbidden" };
      const seen = { "e-anna": 0.1, "u-maria": 0.2, "e-olga": 1.2, "e-petr": 0.5, "e-vera": 3.4, "e-darya": 1.6, "e-ilya": 9.2, "u-roman": 0, "e-ksenia": 0.3 };
      return staffAll().map((e) => ({ id: e.id, name: e.name, surname: e.surname, restaurant: e.restaurant, position: e.position, is_admin: !!e.is_admin, status: "active",
        last_seen_at: e.id in seen ? new Date(Date.now() - seen[e.id] * 86400e3).toISOString() : null,
        has_pending_code: !(e.id in seen), has_session: e.id in seen }));
    }
    // v198 (Доп. 523): этап 61 — заведения и должности (списки, добавить, вернуть, переименовать, скрыть), перевод и новый
    // сотрудник с должностью из списка; правила — lib/org-model.js, как у сервера. opts.noStage61 — сервер без этапа 61.
    if (/^org_/.test(fn) || fn === "admin_employee_place" || fn === "admin_create_employee_t" || fn === "admin_create_employee") {
      const r = org(fn, p, b); if (r !== undefined) return r;
    }
    if (fn === "my_mentors") return { ok: true, rows: [] };
    if (fn === "qday_inbox") return { ok: true, items: [] };
    // v193 (Доп. 518): «Вопрос дня» (этапы 31, 37) — очередь с телефона, вопрос на главной и ответ, как qday_push, qday_today
    // и qday_answer: каждый второй вопрос — о блюде, в демо его видно на главной. Telegram демо не шлёт. Только с opts.qday
    // (__demo_qday = "1"): без него — как было (функций нет, на главной карточки нет).
    if (opts.qday && (fn === "qday_push" || fn === "qday_today" || fn === "qday_answer")) {
      if (!p) return { ok: false, error: "auth" };
      S.qd = S.qd || {};
      const me = S.qd[p.id] || (S.qd[p.id] = { queue: [], sent: [], seq: 0 });
      const js = (x) => ({ id: x.id, q: x.q, o: clone(x.o), t: x.t || "", r: x.r || "", day: x.day, via: "app", answer: x.answer == null ? null : x.answer, correct: x.correct == null ? null : x.correct,
        at: x.at || null, ...(x.answer == null ? {} : { c: x.c, e: x.e || "" }) });
      const streak = () => me.sent.filter((x) => x.answer != null).length;
      if (fn === "qday_push") {
        const items = (Array.isArray(b.p_items) ? b.p_items : []).filter((x) => x && x.k && String(x.q || "").trim() && Array.isArray(x.o) && x.o.length >= 2 && x.o.length <= 4
          && Number.isInteger(x.c) && x.c >= 0 && x.c < x.o.length && !me.sent.some((y) => y.k === x.k)).slice(0, 7);
        me.queue = items.map((x) => ({ k: x.k, q: String(x.q).trim(), o: x.o.map(String), c: x.c, e: String(x.e || ""), t: String(x.t || ""), r: String(x.r || "") }));
        return { ok: true, queued: me.queue.length, hour: 12 };
      }
      if (fn === "qday_today") {
        let x = me.sent.find((y) => y.day === TODAY);
        if (!x && me.queue.length) { me.seq++; x = { ...me.queue.shift(), id: me.seq, day: TODAY, answer: null, correct: null }; me.sent.push(x); }
        return { ok: true, day: TODAY, hour: 12, streak: streak(), queued: me.queue.length, item: x ? js(x) : null };
      }
      const x = me.sent.find((y) => y.id === Number(b.p_id));
      if (!x) return { ok: false, error: "not_found" };
      if (!Number.isInteger(b.p_answer) || b.p_answer < 0 || b.p_answer >= x.o.length) return { ok: false, error: "bad_request" };
      if (x.answer != null) return { ok: false, error: "again", item: js(x), streak: streak() };
      x.answer = b.p_answer; x.correct = b.p_answer === x.c; x.at = now();
      return { ok: true, item: js(x), streak: streak() };
    }
    if (fn === "menu_progress_team") return { ok: true, rows: [] };
    if (["kitchen_people", "menu_check_save", "menu_seal_me", "menu_taste_set"].includes(fn)) { const r = kitchen(fn, p, b); if (r !== undefined) return r; }   // v247: этап 84
    if (/^menu_(know|focus)_/.test(fn)) { const r = menuKnow(fn, p, b); if (r !== undefined) return r; }   // v193: этап 59
    // v132 (Доп. 445): этап 47 — «Сомелье» учится на том, что берут (как supabase-stage47-sommelier.sql: pg-check-stage47);
    // opts.noStage47 — сервер без этапа: функции нет (404), приложение пишет в журнал телефона
    if (fn === "som_log_add") return opts.noStage47 ? { code: "PGRST202", message: "Could not find the function" } : somAdd(p, b);
    if (fn === "som_stats") return opts.noStage47 ? { code: "PGRST202", message: "Could not find the function" } : somStats(p, b);
    if (fn === "wine_progress_set") return wineSet(p, b);     // v125: этап 44
    if (fn === "wine_progress_team") return wineTeam(p, b);
    if (fn === "spirit_progress_set") return wineSet(p, b, "spirit");     // v127: этап 45 — крепкое, как вина
    if (fn === "spirit_progress_team") return wineTeam(p, b, "spirit");
    if (fn === "case_list") return { ok: true, lead: isLead(p), team: 0, fresh: 0, inbox: 0, mine_new: 0, top: null };
    if (fn === "menu_get") return clone(S.menu);
    // v211 (этап 67): ведомость КБЖУ заведения — своё всем, кто вошёл, чужое — сети; opts.noStage67 — сервер без этапа
    if (fn === "nutrition_get") {
      if (opts.noStage67) return { code: "PGRST202", message: "Could not find the function" };
      if (!p) return { ok: false, error: "auth" };
      const rest = String(b.p_restaurant || "").trim() || p.restaurant || null;
      const net = !!(p0.is_admin || p0.position === "senior");
      if (rest && rest !== p.restaurant && rest !== p0.restaurant && !net) return { ok: false, error: "forbidden" };
      const t = rest === R0 ? (opts.nutrition || DEMO_NUTRITION) : null;
      return { ok: true, restaurant: rest, rows: clone(t ? t.rows : []), alias: clone(t ? t.alias : {}), tails: clone(t ? t.tails : []), updated_at: t ? TODAY + "T09:00:00Z" : null };
    }
    if (fn === "menu_set") {
      if (!mlead(p)) return { ok: false, error: "forbidden" };   // v247: и кухня
      let ds = b.p_dishes; try { if (typeof ds === "string") ds = JSON.parse(ds); } catch (e) { ds = null; }
      if (!Array.isArray(ds)) return { ok: false, error: "bad_request" };
      S.menu = ds; return { ok: true };
    }
    // v199 (этап 62): график другого заведения — свой (у сети любое, остальным — только своё); в демо он пустой, пока
    // его не заполнят. Своё заведение демо — как раньше
    const otherRest = (fn === "schedule_load" || fn === "schedule_save_month" || fn === "schedule_save_venue") && cleanName(b.p_restaurant) && cleanName(b.p_restaurant) !== R0
      ? cleanName(b.p_restaurant) : null;
    if (otherRest) {
      if (!p) return { ok: false, error: "auth" };
      if (!opts.noStage62 && !(p.is_admin || p.position === "senior") && otherRest !== cleanName(p.restaurant)) return { ok: false, error: "forbidden" };
      const o2 = (S.sched2 = S.sched2 || {})[otherRest] || (S.sched2[otherRest] = { cfg: null, months: {} });
      if (fn === "schedule_load") return { ok: true, venues: o2.cfg ? [{ venue_key: "main", config: clone(o2.cfg) }] : [],
        months: o2.months[b.p_month] ? [{ venue_key: "main", payload: clone(o2.months[b.p_month]) }] : [] };
      if (!isLead(p)) return { ok: false, error: "forbidden" };
      let v = null; try { v = JSON.parse(fn === "schedule_save_month" ? b.p_payload : b.p_config); } catch (e) {}
      if (!v) return { ok: false, error: "bad_request" };
      if (fn === "schedule_save_month") o2.months[b.p_month] = v; else o2.cfg = v;
      return { ok: true };
    }
    if (fn === "schedule_load") { const mk = b.p_month || TODAY.slice(0, 7); return { ok: true, venues: [{ venue_key: "main", config: clone(CFG) }], months: [{ venue_key: "main", payload: clone(monOf(mk + "-01")) }] }; }
    if (fn === "schedule_save_month") {
      if (!isLead(p) && !(p && ["senior_bartender"].includes(p.position))) return { ok: false, error: "forbidden" };
      let pl = null; try { pl = typeof b.p_payload === "string" ? JSON.parse(b.p_payload) : b.p_payload; } catch (e) {}
      if (!pl) return { ok: false, error: "bad_request" };
      S.months[b.p_month] = pl; S.saved.push({ month: b.p_month, at: now() }); return { ok: true };
    }
    if (fn === "schedule_wishes_get") return { ok: true, wishes: clone(S.wishes[b.p_month] || []) };
    if (fn === "schedule_wish_set") {
      if (!p) return { ok: false, error: "auth" };
      const mk = String(b.p_month || ""), list = (S.wishes[mk] = (S.wishes[mk] || []).filter((w) => !(String(w.staff_id) === String(b.p_staff_id) && w.day === Number(b.p_day))));
      if (b.p_on) list.push({ staff_id: b.p_staff_id, day: Number(b.p_day), kind: b.p_kind === "hard" ? "hard" : "off" });
      return { ok: true };
    }
    if (fn === "swap_list") return { ok: true, swaps: [] };
    if (fn === "brief_today") return { ok: true, brief: S.brief && S.brief.data && S.brief.data.day === TODAY ? clone(S.brief) : null };
    if (fn === "brief_reads") return { ok: true, brief: null, rows: [], n: 0 };
    // ── v141 (этап 50): итог гоу-листа ──
    if (fn === "brief_go_get" || fn === "brief_go_save") {
      if (opts.noStage50) return { code: "PGRST202", message: "Could not find the function" };
      if (!p) return { ok: false, error: "auth" };
      const day = b.p_day == null || String(b.p_day).trim() === "" ? TODAY : String(b.p_day).trim();
      const goIds = (data) => (data && data.on && data.on.go && data.blocks && Array.isArray(data.blocks.go) ? data.blocks.go.filter((x) => x && x.id).map((x) => String(x.id)) : []);
      if (fn === "brief_go_get") {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day > TODAY || day < D(-31)) return { ok: false, error: "bad_day" };
        const br = S.briefDays[day];
        if (!br || !goIds(br.data).length) return { ok: true, day, go: null };
        return { ok: true, day, go: clone(br.data.blocks.go), sold: clone(br.go_sold || {}), saved: !!br.go_at, at: br.go_at || null, by: br.go_by || null, author: br.author || null };
      }
      if (!isLead(p)) return { ok: false, error: "forbidden" };
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day > TODAY || day < D(-1)) return { ok: false, error: "bad_day" };
      const sold = b.p_sold;
      if (!sold || typeof sold !== "object" || Array.isArray(sold)) return { ok: false, error: "bad_request" };
      const br = S.briefDays[day];
      if (!br) return { ok: false, error: "no_brief" };
      const ids = goIds(br.data);
      if (!ids.length) return { ok: false, error: "no_go" };
      const out = {};
      for (const [k, v] of Object.entries(sold)) {
        if (!ids.includes(k)) continue;
        if (typeof v !== "number" || !Number.isInteger(v) || v < 0 || v > 99999) return { ok: false, error: "bad_request" };
        out[k] = v;
      }
      br.go_sold = out; br.go_at = now(); br.go_by = full(p);
      return { ok: true, day, sold: clone(out), at: br.go_at, by: br.go_by };
    }
    if (fn === "brief_publish") {
      if (!isLead(p)) return { ok: false, error: "forbidden" };
      const again = !!(S.brief && S.brief.data && S.brief.data.day === TODAY);
      S.brief = { data: b.p_data, author: full(p), mine: true, sent: 0, at: now() };
      const was = S.briefDays[TODAY] || {};   // v141: итог гоу-листа правка брифинга не стирает (как этап 50)
      S.briefDays[TODAY] = { data: clone(b.p_data), author: full(p), reads: was.reads || [], go_sold: was.go_sold || null, go_at: was.go_at || null, go_by: was.go_by || null };
      return { ok: true, again, sent: 0, bot: false };
    }
    // ── v99 (этап 39): вход через Telegram, отметки «Опаздываю» в графике, календарь, «Сервер» ──
    if (fn === "tg_login" || fn === "tg_auth_bind" || fn === "tg_auth_off") {
      const init = String(b.p_init_data || ""), um = /(?:^|&)user=([^&]*)/.exec(init);
      let tgId = ""; try { tgId = um ? String(JSON.parse(decodeURIComponent(um[1])).id || "") : ""; } catch (e) { tgId = ""; }
      if (!tgId || !/(?:^|&)hash=/.test(init)) return { ok: false, error: "bad_init" };
      if (fn === "tg_login") {
        const a = S.tgAuth[tgId] || (opts.tgKnown && opts.tgKnown[tgId] ? { emp: opts.tgKnown[tgId], off: false } : null);
        const e = a && !a.off ? who(a.emp) : null;
        if (!e) return { ok: false, error: "not_linked" };
        const tok = Object.keys(TOK).find((k) => TOK[k] === e.id);
        return tok ? { ok: true, token: tok, employee: clone(e), via: "telegram" } : { ok: false, error: "not_linked" };
      }
      if (!p) return { ok: false, error: "auth" };
      if (fn === "tg_auth_bind") { S.tgAuth[tgId] = { emp: p.id, off: false }; return { ok: true }; }
      if (S.tgAuth[tgId] && S.tgAuth[tgId].emp === p.id) S.tgAuth[tgId].off = true; else S.tgAuth[tgId] = { emp: p.id, off: true };
      return { ok: true };
    }
    if (fn === "late_month") {
      if (!p) return { ok: false, error: "auth" };
      if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(String(b.p_month || ""))) return { ok: false, error: "bad_request" };
      const rows = Object.values(S.late).filter((l) => l.rest === p.restaurant && l.day.slice(0, 7) === b.p_month && (isLead(p) || l.emp === p.id))
        .sort((x, y) => (x.day < y.day ? -1 : x.day > y.day ? 1 : x.name.localeCompare(y.name, "ru")))
        .map((l) => { const st = staffOf(l.emp); return { emp: l.emp, name: l.name, ...(st ? { sid: String(st.id) } : {}), day: Number(l.day.slice(8)), min: l.min, eta: l.eta, ...(l.note ? { note: l.note } : {}), ...(l.ok ? { ok: l.ok } : {}) }; });
      return { ok: true, rows };
    }
    if (fn === "cal_key") {
      if (!p) return { ok: false, error: "auth" };
      if (b.p_reset) delete S.cal[p.id];
      const k = S.cal[p.id] || (S.cal[p.id] = { k: hex32(), used: null });
      const sh = empShifts(p, 0, 13);
      return { ok: true, key: k.k, used: k.used, schedule: sh !== null, next: (sh || []).slice(0, 3) };
    }
    if (fn === "cal_feed") {
      const id = Object.keys(S.cal).find((x) => S.cal[x].k === String(b.p_key || "")), e = id ? who(id) : null;
      if (!e) return { ok: false, error: "key" };
      if (!b.p_page) S.cal[id].used = now();   // страница «Подписаться» — ещё не календарь
      return { ok: true, id: e.id, name: full(e), rest: e.restaurant, tz: "Europe/Moscow", schedule: true, shifts: empShifts(e, -31, 62) || [], app: S.srv.app };
    }
    // ── v137 (Доп. 450): этап 48 — уведомления на телефон (как supabase-stage48-push.sql: tools/claude/sql/test48.sh);
    // opts.noStage48 — этапа нет. И «Напоминания»: Telegram (tg_status, tg_set), что ещё присылать и тихие часы (этапы 25, 36)
    if (/^push_/.test(fn)) {
      if (opts.noStage48) return { code: "PGRST202", message: "Could not find the function" };
      if (!p) return { ok: false, error: "auth" };
      if (fn === "push_status") return pushState(p, b.p_endpoint);
      if (fn === "push_subscribe") {
        const sb = b.p_sub || {}, ep = String(sb.endpoint || ""), k = sb.keys || {};
        if (!/^https:\/\/\S{8,}$/.test(ep) || !k.p256dh || !k.auth) return { ok: false, error: "bad_sub" };
        for (const [id, list] of Object.entries(S.push.subs)) if (id !== p.id && list.some((x) => x.endpoint === ep)) { S.push.subs[id] = list.filter((x) => x.endpoint !== ep); pushUnlink(id); }
        S.push.subs[p.id] = [{ endpoint: ep, ua: String(b.p_ua || "").slice(0, 200), at: now() }, ...(S.push.subs[p.id] || []).filter((x) => x.endpoint !== ep)].slice(0, 5);
        if (!S.tgLinked.includes(p.id)) { S.tgLinked.push(p.id); S.push.pseudo[p.id] = true; }
        else if (S.tgOff[p.id] && !S.push.pseudo[p.id]) { delete S.tgOff[p.id]; S.push.ch[p.id] = "push"; S.push.tgWasOff[p.id] = true; }
        return pushState(p, ep);
      }
      if (fn === "push_unsubscribe") { S.push.subs[p.id] = (S.push.subs[p.id] || []).filter((x) => x.endpoint !== String(b.p_endpoint || "")); pushUnlink(p.id); return pushState(p, null); }
      if (fn === "push_channel") {
        const ch = String(b.p_channel || "");
        if (!["both", "push", "tg"].includes(ch)) return { ok: false, error: "bad_channel" };
        if (ch === "push" && !pushHas(p.id)) return { ok: false, error: "no_subs" };
        if (ch !== "push") { delete S.tgOff[p.id]; delete S.push.tgWasOff[p.id]; }
        S.push.ch[p.id] = ch;
        return pushState(p, null);
      }
      if (fn === "push_test") {
        if (!pushHas(p.id)) return { ok: false, error: "no_subs" };
        if (clock() - (S.push.test[p.id] || 0) < 15000) return { ok: false, error: "often" };
        S.push.test[p.id] = clock();
        pushSend(p.id, "Уведомления работают\nТак будут приходить сообщения: чат, смены, вопрос дня.", "remind");
        return { ok: true, n: S.push.subs[p.id].length };
      }
      return { code: "PGRST202", message: "demo: " + fn };
    }
    if (fn === "tg_status") {
      if (!p) return { ok: false, error: "auth" };
      const linked = S.tgLinked.includes(p.id);   // как этап 22б: «чат» без Telegram — тоже строка (приложение узнаёт по push_status)
      return { ok: true, bot: true, linked, remind: linked && !S.tgOff[p.id], minutes: 60 };
    }
    if (fn === "tg_set") {
      if (!p) return { ok: false, error: "auth" };
      if (!S.tgLinked.includes(p.id)) return { ok: false, error: "not_linked" };
      if (b.p_remind) delete S.tgOff[p.id]; else S.tgOff[p.id] = true;
      return { ok: true, remind: !!b.p_remind };
    }
    if (fn === "notify_prefs" || fn === "notify_set" || fn === "notify_qday_hour_set") {
      if (!p) return { ok: false, error: "auth" };
      const np = S.nprefs[p.id] || (S.nprefs[p.id] = { pair: true, quest: true, league: true, fresh: true, month: true, master: true, qday: true, brief: true, cases: true, thanks: true, seat: true, chat: true, qday_hour: null });
      if (fn === "notify_set") { if (!(String(b.p_kind || "") in np) || b.p_kind === "qday_hour") return { ok: false, error: "kind" }; np[b.p_kind] = !!b.p_on; }
      if (fn === "notify_qday_hour_set") np.qday_hour = b.p_hour == null ? null : Math.round(Number(b.p_hour));
      const { qday_hour, ...rest } = np;
      return { ok: true, ...rest, qday_hour: qday_hour == null ? 12 : qday_hour, qday_hour_default: 12, qday_hour_mine: qday_hour == null ? null : qday_hour,
        qday_ride: true };   // v231 (этап 81): в день смены вопрос дня едет с напоминанием
    }
    if (fn === "notify_quiet" || fn === "notify_quiet_set") {
      if (!p) return { ok: false, error: "auth" };
      if (fn === "notify_quiet_set") S.nquiet[p.id] = b.p_from == null || b.p_to == null ? null : { from: Number(b.p_from), to: Number(b.p_to) };
      const q = S.nquiet[p.id] || null;
      return { ok: true, from: q ? q.from : null, to: q ? q.to : null };
    }
    if (fn === "server_check" || fn === "owner_tg_setup") {
      if (!p) return { ok: false, error: "auth" };
      if (!p.is_admin) return { ok: false, error: "forbidden" };
      if (fn === "owner_tg_setup") {
        if (/^https:\/\/[^\s"<>?#]{4,190}$/.test(String(b.p_app || "")) && !S.srv.app) S.srv.app = String(b.p_app).replace(/\/+$/, "");
        S.srv.code = hex32().slice(0, 12);
        return { ok: true, code: S.srv.code, app: S.srv.app };
      }
      return { ok: true, fns: Array.isArray(b.p_fns) ? b.p_fns.filter((f) => !(opts.noStage46 && f === "_sa_chat_bar_kinds") && !(opts.noStage47 && f === "som_log_add") && !(opts.noStage48 && f === "push_subscribe") && !(opts.noStage53 && f === "ref_book")) : [], buckets: Array.isArray(b.p_buckets) ? b.p_buckets.slice() : [],
        cron: [{ name: "sa-nudges", on: true }, { name: "sa-qday", on: true }, { name: "sa-warmup-reminders", on: true }, { name: "sa-morning", on: true }, { name: "sa-newbie", on: true }], pg_net: true,
        tg: { bot: true, name: "akademiya_demo_bot", hook: !!S.srv.hook, last: S.srv.last, linked: 5, auth: Object.values(S.tgAuth).filter((a) => !a.off).length + 2 },
        app: S.srv.app, staff: PEOPLE.length, tz: "Europe/Moscow", now: now() };
    }
    // ── v244 (этап 83): «Внешний вид» в профиле — как supabase-stage83-looks.sql. В демо — только с opts.looks: без него
    //    этапа будто нет (в демо один телефон, а человека меняют строкой демо: вид — настройка телефона, как раньше) ──
    if (fn === "look_get" || fn === "look_set") {
      if (!opts.looks) return { code: "PGRST202", message: "Could not find the function public." + fn };
      if (!p) return { ok: false, error: "auth" };
      S.looks = S.looks || {};
      const r = S.looks[p.id] || null;
      if (fn === "look_get") return r ? { ok: true, data: clone(r.data), at: r.at } : { ok: true, data: null };
      const d = b.p_data;
      if (!d || typeof d !== "object" || Array.isArray(d) || JSON.stringify(d).length > 16384) return { ok: false, error: "bad_request" };
      const t = clock();
      let at = Number(b.p_at);
      if (!isFinite(at) || at > t + 300000 || at < t - 365 * 864e5) at = t;
      at = Math.floor(at);
      if (r && r.at > at) return { ok: true, kept: true, data: clone(r.data), at: r.at };
      S.looks[p.id] = { data: clone(d), at };
      return { ok: true, kept: false, at };
    }
    // ── v259 (этап 85): «Стиль для всех» — как supabase-stage85-look-default.sql: закрепляет руководитель сети ──
    if (fn === "look_default_get" || fn === "look_default_set") {
      if (!p) return { ok: false, error: "auth" };
      if (fn === "look_default_get") return S.lookDef ? { ok: true, data: clone(S.lookDef.data), at: S.lookDef.at } : { ok: true, data: null };
      if (!p.is_admin) return { ok: false, error: "forbidden" };
      const d = b.p_data, t = Math.floor(clock());
      if (d == null) { S.lookDef = null; return { ok: true, data: null, at: t }; }
      if (typeof d !== "object" || Array.isArray(d) || JSON.stringify(d).length > 4096) return { ok: false, error: "bad_request" };
      S.lookDef = { data: clone(d), at: t, by: p.id };
      return { ok: true, data: clone(d), at: t };
    }
    // ── v106 (этап 40): «Утро руководителя» и вчерашние чек-листы для него ──
    if (fn === "morning_brief") {
      if (!p) return { ok: false, error: "auth" };
      if (!isLead(p)) return { ok: false, error: "forbidden" };
      return { ...morningOf(p), prefs: morningPrefs(p) };
    }
    if (fn === "morning_set") {
      if (!p) return { ok: false, error: "auth" };
      if (!isLead(p)) return { ok: false, error: "forbidden" };
      if (b.p_hour != null && !(Number(b.p_hour) >= 6 && Number(b.p_hour) <= 12)) return { ok: false, error: "hour" };
      const cur = S.morning[p.id] || { on: true, hour: 9 };
      S.morning[p.id] = { ...cur, on: b.p_on == null ? cur.on : !!b.p_on, hour: b.p_hour == null ? cur.hour : Math.round(Number(b.p_hour)) };
      return { ok: true, prefs: morningPrefs(p) };
    }
    if (fn === "morning_shift_set") {
      if (opts.noStage75) return { code: "PGRST202", message: "Could not find the function public.morning_shift_set" };
      if (!p) return { ok: false, error: "auth" };
      if (!isLead(p)) return { ok: false, error: "forbidden" };
      const cur = S.morning[p.id] || { on: true, hour: 9 };
      S.morning[p.id] = { ...cur, shift: typeof b.p_shift === "boolean" ? b.p_shift : null };
      return { ok: true, prefs: morningPrefs(p) };
    }
    if (fn === "morning_send_now") {
      if (!p) return { ok: false, error: "auth" };
      if (!isLead(p)) return { ok: false, error: "forbidden" };
      if (!S.tgLinked.includes(p.id)) return { ok: false, error: "not_linked" };
      if (clock() - (S.morningNow[p.id] || 0) < 60000) return { ok: false, error: "too_fast" };
      S.morningNow[p.id] = clock();
      const mb = morningOf(p);
      ping(p.id, morningText(mb, p.name), null, null, null, { kind: "morning", kb: morningKb(mb) });
      return { ok: true, sent: true };
    }
    if (fn === "morning_nudge") {
      if (!p) return { ok: false, error: "auth" };
      if (!isLead(p)) return { ok: false, error: "forbidden" };
      const e = who(String(b.p_emp || ""));
      if (!e || e.restaurant !== p.restaurant || e.id === p.id) return { ok: false, error: "not_found" };
      if (!S.tgLinked.includes(e.id)) return { ok: false, error: "no_tg" };
      const k = e.id + "|" + TODAY;
      if (S.nudged[k]) return { ok: false, error: "already" };
      S.nudged[k] = full(p);
      // v231 (этап 81): к следующему уроку человека (копия данных приложения — поле next); нет — как раньше, разминка
      const nx = (S.next && S.next[e.id]) || (opts.next && opts.next[e.id]) || null;
      const nl = nextLineDemo(nx);
      if (nl) { ping(e.id, nm(full(p)) + " напоминает про учёбу. " + nl, null); return { ok: true, sent: true, lesson: true }; }
      ping(e.id, nm(full(p)) + " напоминает про разминку: 2 минуты, три ситуации из зала.", null);
      return { ok: true, sent: true };
    }
    // ── v109 (этап 43): «Что дало обучение», «Прислать в Telegram»; ответы в тестах и день журнала — как этапы 7 и 25 ──
    if (fn === "gain_month" || fn === "gain_send_now") {
      if (!p) return { ok: false, error: "auth" };
      if (!isLead(p)) return { ok: false, error: "forbidden" };
      if (!p.restaurant) return { ok: false, error: "no_rest" };
      const cur = TODAY.slice(0, 7), raw = b.p_month == null ? "" : String(b.p_month).trim();
      const month = !raw ? (Number(TODAY.slice(8)) <= 7 ? monthAdd(cur, -1) : cur) : /^\d{4}-(0[1-9]|1[0-2])$/.test(raw) ? raw : null;
      if (!month || month > cur || month < monthAdd(cur, -1)) return { ok: false, error: "month" };
      const g = gainOf(p.restaurant, month);
      if (fn === "gain_month") return { ...g, today: TODAY, months: [cur, monthAdd(cur, -1)], tg: { bot: true, linked: S.tgLinked.includes(p.id) } };
      if (!S.tgLinked.includes(p.id)) return { ok: false, error: "not_linked" };
      if (clock() - (S.gainNow[p.id] || 0) < 60000) return { ok: false, error: "too_fast" };
      S.gainNow[p.id] = clock();
      ping(p.id, gainText(g), null, null, null, { kind: "gain", kb: gainKb(g) });
      return { ok: true, sent: true, month: g.month };
    }
    if (fn === "log_quiz_answer") {
      if (!p) return { ok: false, error: "auth" };
      S.quiz.push({ emp: p.id, rest: p.restaurant, lesson: String(b.p_lesson || "").slice(0, 80), day: TODAY, at: now(), ok: !!b.p_correct });
      return { ok: true };
    }
    if (fn === "sa_day_push") {
      if (!p) return { ok: false, error: "auth" };
      const day = /^\d{4}-\d{2}-\d{2}$/.test(String(b.p_day || "")) ? b.p_day : null;
      if (!day) return { ok: false, error: "bad" };
      const rec = ((S.act[p.id] = S.act[p.id] || {})[day] = S.act[p.id][day] || {});
      for (const [k, v] of Object.entries(b.p_rec && typeof b.p_rec === "object" ? b.p_rec : {})) if (/^[a-z]{1,2}$/.test(k)) rec[k] = Math.max(Number(rec[k]) || 0, n1000(v));
      return { ok: true };
    }
    if (fn === "checklist_get") {
      if (!p) return { ok: false, error: "auth" };
      const day = /^\d{4}-\d{2}-\d{2}$/.test(String(b.p_day || "")) ? b.p_day : TODAY;
      return { ok: true, templates: {}, today: clone(S.cl[day] || {}) };
    }
    if (fn === "checklist_check") {
      if (!p) return { ok: false, error: "auth" };
      const day = /^\d{4}-\d{2}-\d{2}$/.test(String(b.p_day || "")) ? b.p_day : TODAY, kind = String(b.p_kind || "");
      if (!["open", "preshift", "close"].includes(kind)) return { ok: false, error: "bad_request" };
      const checked = Array.isArray(b.p_checked) ? b.p_checked.map(String).slice(0, 40) : [];
      const done = checked.length > 0 && checked.length >= (Number(b.p_total) || 0);
      const cur = (S.cl[day] = S.cl[day] || {})[kind] || {};
      S.cl[day][kind] = { checked, done_at: done ? cur.done_at || now() : null, by_name: done ? cur.by_name || nm(full(p)) : null };
      return { ok: true, done_at: S.cl[day][kind].done_at };
    }
    // ── v107 (этап 41): новичок ──
    if (/^newbie_/.test(fn) && !p) return { ok: false, error: "auth" };
    if (fn === "newbie_me") {
      const n = nbOf(p.id);
      if (!nbActive(n)) return { ok: true, newbie: false, lead: isLead(p), buddy_of: nbBuddyOf(p.id), day: TODAY };
      return { ...nbRow(p.id, "me"), ok: true, newbie: true, lead: isLead(p), buddy_of: nbBuddyOf(p.id) };
    }
    if (fn === "newbie_check") {
      const n = nbOf(p.id);
      if (!nbActive(n)) return { ok: false, error: "not_newbie" };
      const own = NB_STEP_IDS.filter((x) => !NB_BUDDY_STEPS.includes(x));
      for (const x of (Array.isArray(b.p_steps) ? b.p_steps : []).slice(0, 30).map(String)) {
        if (!(own.includes(x) || /^f:.{1,60}$/.test(x))) continue;
        if (b.p_on === false) delete n.checked[x]; else n.checked[x] = now();
      }
      return { ok: true, checked: clone(n.checked) };
    }
    if (fn === "newbie_list") {
      const lead = isLead(p);
      const list = Object.entries(S.nb).filter(([id, n]) => nbActive(n) && who(id) && who(id).restaurant === p.restaurant && (lead || n.buddy === p.id))
        .sort((x, y) => (x[1].started > y[1].started ? -1 : x[1].started < y[1].started ? 1 : x[0] < y[0] ? -1 : 1)).map(([id]) => nbRow(id, lead ? "lead" : "buddy"));
      const team = lead ? PEOPLE.filter((e) => e.restaurant === p.restaurant && !e.is_admin && !nbActive(nbOf(e.id)))
        .map((e) => ({ id: e.id, name: full(e), pos: e.position, leads: Object.values(S.nb).filter((n) => n.buddy === e.id && nbActive(n)).length }))
        .sort((x, y) => x.name.localeCompare(y.name, "ru")) : [];
      const cands = lead ? S.cands.filter((c) => c.decision === "hire" && nbDays(c.date, TODAY) <= 120).sort((x, y) => (x.date > y.date ? -1 : x.date < y.date ? 1 : y.id - x.id))
        .slice(0, 30).map((c) => ({ id: c.id, name: c.name, date: c.date, focus: focusFromPayload(c) })) : [];
      const led = Object.entries(S.nb).filter(([id, n]) => n.buddy === p.id && n.solo && who(id)).sort((x, y) => (x[1].solo > y[1].solo ? -1 : 1)).slice(0, 20)
        .map(([id, n]) => ({ name: full(who(id)), solo: n.solo.slice(0, 10) }));
      return { ok: true, lead, day: TODAY, memo: memoOf(S.nbMemo), list, team, cands, led };
    }
    if (fn === "newbie_set") {
      if (!isLead(p)) return { ok: false, error: "forbidden" };
      const id = String(b.p_emp || ""), n = nbOf(id);
      if (!nbActive(n) || !nbCan(p, id)) return { ok: false, error: "not_found" };
      if (b.p_buddy != null) {
        if (b.p_buddy === "") { n.buddy = null; n.buddyBy = p.id; }
        else {
          const e = who(String(b.p_buddy));
          if (!e || e.restaurant !== p.restaurant || e.id === id || nbActive(nbOf(e.id))) return { ok: false, error: "bad_buddy" };
          n.buddy = e.id; n.buddyBy = p.id;
        }
      }
      if (b.p_cand != null) {
        const cid = Number(b.p_cand);
        if (cid > 0 && !S.cands.some((c) => c.id === cid)) return { ok: false, error: "bad_cand" };
        n.cand = cid === 0 ? null : cid < 0 ? -1 : cid;
      }
      let m = null;
      if (b.p_hello) m = nbHello(id, p);
      return { ok: true, item: nbRow(id, "lead"), msg: m ? smart(m, p) : null };
    }
    if (fn === "newbie_confirm") {
      const id = String(b.p_emp || ""), st = String(b.p_step || ""), n = nbOf(id);
      if (!NB_BUDDY_STEPS.includes(st)) return { ok: false, error: "bad_step" };
      if (!nbActive(n)) return { ok: false, error: "not_found" };
      if (!nbCan(p, id) || id === p.id) return { ok: false, error: "forbidden" };
      if (b.p_on === false) {
        delete n.confirm[st];
        if (st === "d3b") { const sm = n.soloMsg && msgOf(n.soloMsg); if (sm) { sm.del = true; touch(sm); } n.solo = null; n.soloBy = null; n.soloName = null; n.soloMsg = null; }
      } else {
        if (!n.confirm[st]) n.confirm[st] = { by: p.id, name: full(p), at: now() };
        if (st === "d3b" && !n.solo) { n.solo = now(); n.soloBy = p.id; n.soloName = full(p); nbSolo(id, p); }
      }
      return { ok: true, item: nbRow(id, isLead(p) ? "lead" : "buddy") };
    }
    if (fn === "newbie_memo_set") {
      if (!isLead(p)) return { ok: false, error: "forbidden" };
      S.nbMemo = memoOf(b.p_memo && typeof b.p_memo === "object" ? b.p_memo : {});
      return { ok: true, memo: clone(S.nbMemo) };
    }
    if (fn === "newbie_add") {
      if (!isLead(p)) return { ok: false, error: "forbidden" };
      const e = who(String(b.p_emp || ""));
      if (!e || e.restaurant !== p.restaurant || e.is_admin || e.id === p.id) return { ok: false, error: "not_found" };
      const n = nbOf(e.id);
      if (b.p_on === false) { if (n) n.off = true; }
      else if (!n) S.nb[e.id] = { started: TODAY, added: p.id, cand: null, buddy: null, buddyBy: null, checked: {}, confirm: {}, hello: null, helloAt: null, solo: null, soloBy: null, soloName: null, soloMsg: null, off: false };
      else if (n.off) { n.off = false; n.started = TODAY; }
      return { ok: true, item: nbActive(nbOf(e.id)) ? nbRow(e.id, "lead") : null };
    }
    // ── v108 (этап 42): «спасибо» от коллег и праздники ──
    if ((/^thanks_/.test(fn) || fn === "cheer_poke") && !p) return { ok: false, error: "auth" };
    if (fn === "thanks_peer") {
      const mine = S.thx.filter((x) => x.to === p.id), dw = (new Date(TODAY + "T00:00:00Z").getUTCDay() + 6) % 7, mon = D(-dw), mstart = TODAY.slice(0, 8) + "01";
      const items = mine.filter((x) => x.own).sort((a, b) => tsOf(b.at) - tsOf(a.at) || b.id - a.id).slice(0, 50).map((x) => {
        const m = msgOf(x.msg);
        return { msg: x.msg, chat: m && !m.del ? m.chat : null, from: x.from, name: x.fromName, text: x.text, at: x.at,
          plus: S.thx.filter((q) => q.msg === x.msg && !q.own).sort((a, b) => tsOf(a.at) - tsOf(b.at) || a.id - b.id).map((q) => q.fromName) };
      });
      return { ok: true, day: TODAY, week: mine.filter((x) => x.day >= mon).length, month: mine.filter((x) => x.day >= mstart).length, total: mine.length, items };
    }
    if (fn === "thanks_week") {
      const first = {};
      for (const x of S.thx.filter((q) => tsOf(q.at) > clock() - 8 * 864e5)) {
        const k = x.to + "|" + x.from + "|" + x.day;
        if (!first[k] || tsOf(x.at) < tsOf(first[k].at)) first[k] = x;
      }
      const by = {};
      for (const x of Object.values(first)) (by[x.to] = by[x.to] || []).push(x.at);
      const list = Object.keys(by).sort().map((id) => who(id)).filter(Boolean).map((e) => ({ name: e.name, surname: e.surname || "", restaurant: e.restaurant,
        position: String(e.position || "").toLowerCase(), at: by[e.id].sort((a, b) => tsOf(a) - tsOf(b)) }));
      return { ok: true, list };
    }
    if (fn === "thanks_of") {
      const e = who(String(b.p_emp || ""));
      if (!e || (e.restaurant !== p.restaurant && !isLead(p))) return { ok: false, error: "not_found" };
      const mine = S.thx.filter((x) => x.to === e.id);
      return { ok: true, n: mine.length, month: mine.filter((x) => x.day >= TODAY.slice(0, 8) + "01").length };
    }
    if (fn === "cheer_poke") return { ok: true, n: p.restaurant ? cheerDue(true, p.restaurant).length : 0 };
    if (!/^(chat_|queue_)/.test(fn)) return { code: "PGRST202", message: "demo: " + fn };   // v213: и очередь официантов (queue_get, queue_set)
    S.log.push({ fn, at: now() }); if (S.log.length > 200) S.log.splice(0, S.log.length - 200);
    if (!p) return { ok: false, error: "auth" };
    if (fn === "chat_list") {
      const list = S.chats.filter((c) => visible(c, p) && (c.kind !== "dm" || S.msgs.some((m) => m.chat === c.id && !m.del))).map((c) => view(c, p));
      const ord = { team: 0, leads: 1, net: 2, group: 3, dm: 4 };
      list.sort((x, y) => ord[x.kind] - ord[y.kind]);
      return { ok: true, me: { id: p.id, name: full(p), pos: p.position, lead: isLead(p), network: !!p.is_admin || p.position === "senior", restaurant: p.restaurant }, chats: list,
        unread: list.reduce((s, c) => s + c.unread, 0), calls: calls(p) };
    }
    if (fn === "chat_unread") return { ok: true, unread: S.chats.filter((c) => visible(c, p)).reduce((s, c) => s + unread(c, p), 0), calls: calls(p) };
    if (fn === "chat_open") {
      const c = chatOf(b.p_chat); if (!visible(c, p)) return { ok: false, error: "not_found" };
      let list = S.msgs.filter((m) => m.chat === c.id), more = false;
      if (b.p_before) { list = list.filter((m) => m.id < b.p_before && !m.del); more = list.length > 40; list = list.slice(-40); }
      else if (b.p_after) list = list.filter((m) => m.id > b.p_after || (b.p_since && Date.parse(m.upd) >= Date.parse(b.p_since) - 5000));
      else { list = list.filter((m) => !m.del); more = list.length > 60; list = list.slice(-60); }
      const pin = c.pin ? msgOf(c.pin) : null;
      seenNow(c, p.id);
      return { ok: true, chat: view(c, p), msgs: list.map((m) => smart(m, p)), members: members(c).map((e) => ({ id: e.id, name: full(e), pos: e.position, rest: e.restaurant, read: rd(c, e.id) })), more,
        pin: c.kind !== "dm" && pin && !pin.del ? J(pin) : null, now: now() };
    }
    if (fn === "chat_read") { const c = chatOf(b.p_chat); if (!visible(c, p)) return { ok: false, error: "not_found" }; setRead(c, p.id, Math.min(Number(b.p_last) || 0, S.seq)); seenNow(c, p.id); return { ok: true }; }
    if (fn === "chat_send" || fn === "chat_photo_send") {
      const c = chatOf(b.p_chat); if (!visible(c, p)) return { ok: false, error: "not_found" };
      const q = b.p_reply ? msgOf(b.p_reply) : null;
      const body = String(b.p_body || "").trim().slice(0, 1000);
      if (fn === "chat_send" && !body) return { ok: false, error: "bad_request" };
      const extra = { reply: q && q.chat === c.id && !q.del ? q.id : null };
      if (fn === "chat_photo_send") {
        if (!b.p_full || !b.p_thumb || !(b.p_w > 0) || !(b.p_h > 0)) return { ok: false, error: "bad_request" };
        const pid = ++S.pseq; S.photos[pid] = { full: b.p_full, thumb: b.p_thumb, w: b.p_w, h: b.p_h };
        Object.assign(extra, { kind: "photo", photo: { id: pid, w: b.p_w, h: b.p_h } });
      }
      return { ok: true, msg: J(put(c, p, body, extra)) };
    }
    if (fn === "chat_photo") { const ph = S.photos[b.p_id]; return ph ? { ok: true, data: b.p_full ? ph.full : ph.thumb, mime: "image/jpeg", w: ph.w, h: ph.h } : { ok: false, error: "not_found" }; }
    if (fn === "chat_react") {
      const m = msgOf(b.p_msg); if (!m || m.del || !visible(chatOf(m.chat), p)) return { ok: false, error: "not_found" };
      m.reacts = m.reacts.filter((x) => x.emp !== p.id); if (b.p_r) m.reacts.push({ r: b.p_r, emp: p.id, name: full(p) }); touch(m); return { ok: true, msg: smart(m, p) };
    }
    if (fn === "chat_people") return { ok: true, people: PEOPLE.filter((e) => e.id !== p.id && e.restaurant === p.restaurant).map((e) => ({ id: e.id, name: full(e), pos: e.position, shift: !!personToday(e) })) };
    if (fn === "chat_dm") {
      const peer = who(String(b.p_emp)); if (!peer || peer.id === p.id || peer.restaurant !== p.restaurant) return { ok: false, error: "not_found" };
      let c = S.chats.find((x) => x.kind === "dm" && x.members.includes(p.id) && x.members.includes(peer.id));
      if (!c) { c = { id: Math.max(...S.chats.map((x) => x.id)) + 1, kind: "dm", rest: p.restaurant, members: [p.id, peer.id], pin: null }; S.chats.push(c); }
      return { ok: true, chat: view(c, p) };
    }
    if (fn === "chat_delete") {
      const m = msgOf(b.p_msg); if (!m) return { ok: false, error: "not_found" };
      const mc = chatOf(m.chat);
      if (m.emp !== p.id && !(mc.kind === "net" ? !!p.is_admin || p.position === "senior" : mc.kind !== "dm" && isLead(p))) return { ok: false, error: "forbidden" };
      if (m.kind === "card" && m.card && m.card.t === "shift" && m.card.st === "open") m.card.st = "off";
      m.del = true; m.body = ""; m.photo = null; m.reacts = []; touch(m); S.chats.forEach((c) => { if (c.pin === m.id) c.pin = null; });
      return { ok: true };
    }
    if (fn === "chat_edit") {
      const m = msgOf(b.p_msg); if (!m || m.del || m.emp !== p.id || m.kind !== "text") return { ok: false, error: "not_found" };
      const body = String(b.p_body || "").trim().slice(0, 1000); if (!body) return { ok: false, error: "bad_request" };
      m.body = body; m.edited = true; m.ment = mentionsOf(chatOf(m.chat), p, body); touch(m); return { ok: true, msg: smart(m, p) };
    }
    if (fn === "chat_pin") {
      const c = chatOf(b.p_chat); if (!visible(c, p) || c.kind === "dm") return { ok: false, error: "not_found" };
      if (!isLead(p)) return { ok: false, error: "forbidden" };
      c.pin = b.p_msg ? Number(b.p_msg) : null; return { ok: true, pin: c.pin ? J(msgOf(c.pin)) : null };
    }
    if (fn === "chat_call") {
      // v212 (Доп. 538): как этап 68. Чат — «Вся команда» заведения (приложение p_chat не шлёт, как и этапу 38).
      // Тот же вызов (кого, зачем, стол, свой текст) за 30 секунд — already с прошлым; больше 15 за 5 минут — too_many.
      // opts.noStage68 — сервер без этапа 68: после любого вызова 30 секунд too_fast
      const c = b.p_chat ? chatOf(b.p_chat) : S.chats.find((x) => x.kind === "team" && x.rest === p.restaurant);
      if (!visible(c, p) || c.kind !== "team") return { ok: false, error: "not_found" };
      const to = b.p_who === "person" ? who(String(b.p_emp || "")) : null;
      if (b.p_who === "person" && (!to || to.id === p.id || to.restaurant !== p.restaurant)) return { ok: false, error: "bad_request" };
      const why = b.p_why || "help";
      const k = { who: b.p_who || "waiter", why, table: why === "table" ? cut(b.p_table, 8) : "", text: why === "own" ? cut(b.p_text, 80) : "", emp: to ? to.id : null,
        to_name: to ? full(to) : "", going: [] };
      const mine = S.msgs.filter((m) => m.emp === p.id && m.kind === "call"), age = (m) => clock() - Date.parse(m.at);
      if (opts.noStage68) { if (mine.some((m) => age(m) < 30000)) return { ok: false, error: "too_fast" }; }
      else {
        const same = [...mine].reverse().find((m) => !m.del && age(m) < 30000 && m.call.who === k.who && String(m.call.emp || "") === String(k.emp || "") && m.call.why === k.why
          && String(m.call.table || "") === k.table && String(m.call.text || "") === k.text);
        if (same) return { ok: false, error: "already", msg: J(same) };
        const five = mine.filter((m) => age(m) < 300000);
        if (five.length >= 15) return { ok: false, error: "too_many", wait: Math.max(1, Math.ceil((300000 - age(five[0])) / 1000)) };
      }
      const m = put(c, p, "", { kind: "call", call: k });
      if (!opts.noStage69 && k.who === "person" && k.why === "table") qMove(p.restaurant, k.emp, false);   // v213: позвали к столу — в конец очереди
      // v229 (Доп. 555): бот и телефон тем, кого зовут, — как этапы 68 и 69: «Ольга зовёт тебя: к столу 5» и «Иду»
      const WHY = { table: "к столу " + k.table, help: "нужна помощь", come: "подойди ко мне", guest: "гость ждёт", own: k.text };
      const WHO = { lead: "менеджера", host: "хостес", bar: "бар", waiter: "официанта" };
      for (const e of PEOPLE) if (e.restaurant === p.restaurant && callFor(m, e))
        ping(e.id, p.name + " зовёт " + (k.who === "person" ? "тебя" : WHO[k.who] || "коллегу") + ": " + (WHY[k.why] || ""), [{ text: "Иду", go: m.id }], c.id, m.id);
      return { ok: true, msg: J(m) };
    }
    // v213 (Доп. 539): очередь официантов и «Занят, передать дальше» — как этап 69
    if ((fn === "queue_get" || fn === "queue_set" || fn === "chat_pass" || fn === "chat_call_state" || fn === "chat_call_done") && opts.noStage69) return { code: "PGRST202", message: "Could not find the function" };
    // v215 (Доп. 541): колокольчики — что с вызовами; «На месте» — хостес отмечает, что официант подошёл
    if (fn === "chat_call_state") {
      const ids = Array.isArray(b.p_ids) ? b.p_ids : [];
      if (ids.length > 40) return { ok: false, error: "bad_request" };
      const list = [];
      for (const id of ids) {
        let m = msgOf(id); if (!m || m.kind !== "call" || !visible(chatOf(m.chat), p)) continue;
        let hops = 0; while (m.call.passed && msgOf(m.call.passed.msg) && hops < 8) { m = msgOf(m.call.passed.msg); hops++; }
        const g = (m.call.going || [])[0] || null, dn = m.call.done || null;
        const st = g ? "going" : dn ? "done" : m.del || clock() - Date.parse(m.at) >= 600000 ? "gone" : "wait";
        list.push({ id: Number(id), msg: m.id, st, who: m.call.who, emp: m.call.emp || null, name: m.call.to_name || "", table: m.call.table || "", at: m.at,
          by: g ? g.name : dn ? dn.by_name : null, going_at: g ? g.at : dn ? dn.at : null, hops });
      }
      return { ok: true, list };
    }
    if (fn === "chat_call_done") {
      const m = msgOf(b.p_msg); if (!m || m.del || m.kind !== "call" || !visible(chatOf(m.chat), p)) return { ok: false, error: "not_found" };
      if (m.emp !== p.id && !qCan(p)) return { ok: false, error: "forbidden" };
      if (m.call.passed) return { ok: false, error: "passed", msg: J(m) };
      if (!m.call.done) { m.call.done = { by: p.id, by_name: full(p), at: now() }; touch(m); }
      return { ok: true, msg: J(m) };
    }
    if (fn === "queue_get") return qJson(p, p.restaurant);
    if (fn === "queue_set") {
      if (!qCan(p)) return { ok: false, error: "forbidden" };
      if (!Array.isArray(b.p_ord)) return { ok: false, error: "bad_request" };
      const old = qOrd(p.restaurant), seen = new Set(), nq = [];
      for (const x of b.p_ord) { const e = x && who(String(x.id)); if (e && e.restaurant === p.restaurant && qWaiter(e) && !seen.has(e.id)) { seen.add(e.id); nq.push({ id: e.id, away: x.away === true, out: x.out === true, stay: x.stay === true, here: x.here === true }); } }
      S.queue[p.restaurant] = [...nq, ...old.filter((x) => !seen.has(x.id))];
      return qJson(p, p.restaurant);
    }
    if (fn === "chat_pass") {
      const m = msgOf(b.p_msg); if (!m || m.del || m.kind !== "call" || !visible(chatOf(m.chat), p)) return { ok: false, error: "not_found" };
      const k = m.call; if (k.who !== "person" || k.why !== "table") return { ok: false, error: "bad_request" };
      const self = k.emp === p.id;
      if (!self && m.emp !== p.id && !isLead(p)) return { ok: false, error: "forbidden" };
      if (k.passed) return { ok: false, error: "passed", msg: J(m) };
      if ((k.going || []).length || k.done) return { ok: false, error: "going", msg: J(m) };
      if (clock() - Date.parse(m.at) >= 600000) return { ok: false, error: "stale" };
      const skip = [...new Set([k.emp, ...(k.skip || [])])], rest = chatOf(m.chat).rest;
      const nx = qOrd(rest).find((x) => !x.away && !x.out && !skip.includes(x.id) && !qOver(x));   // этапы 73, 74: вне смены — мимо
      if (!nx) return { ok: false, error: "nobody" };
      qMove(rest, k.emp, true); qMove(rest, nx.id, false);
      const to = who(nx.id), caller = who(m.emp) || p;
      const m2 = put(chatOf(m.chat), caller, "", { kind: "call", call: { who: "person", why: "table", table: k.table, text: "", emp: to.id, to_name: full(to), going: [], skip,
        from: { id: k.emp, name: k.to_name || "", self } } });
      k.passed = { by: p.id, by_name: full(p), to: to.id, to_name: full(to), at: now(), msg: m2.id }; touch(m);
      return { ok: true, msg: J(m), next: J(m2) };
    }
    if (fn === "chat_go") {
      const m = msgOf(b.p_msg); if (!m || m.kind !== "call") return { ok: false, error: "not_found" };
      if (m.call.passed) return { ok: false, error: "passed", msg: J(m) };   // v213: стол уже передали дальше
      m.call.going = [...(m.call.going || []).filter((x) => x.emp !== p.id), { emp: p.id, name: full(p), at: now() }]; touch(m); return { ok: true, msg: J(m) };
    }
    // ── смены ──
    const shiftMsg = () => { const m = msgOf(b.p_msg); return m && !m.del && m.kind === "card" && m.card.t === "shift" && visible(chatOf(m.chat), p) ? m : null; };
    if (fn === "chat_shift_mine") {
      const s = staffOf(p.id), out = [];
      if (s) for (let i = 0; i <= 31; i++) {
        const iso = D(i), sh = def(code(String(s.id), iso));
        if (!sh || S.msgs.some((m) => m.emp === p.id && m.kind === "card" && !m.del && m.card.t === "shift" && m.card.st === "open" && m.card.date === iso)) continue;
        out.push({ date: iso, venue: "main", k: sh.k, label: sh.name, time: hh(sh.from) + "–" + hh(sh.to), pos: SPOS[s.pos][0] });
      }
      return { ok: true, shifts: out, schedule: true };
    }
    if (fn === "chat_shift_offer") {
      const c = chatOf(b.p_chat); if (!c || c.kind === "net" || !visible(c, p)) return { ok: false, error: "not_found" };
      if (!["give", "swap"].includes(b.p_mode)) return { ok: false, error: "bad_request" };
      const s = staffOf(p.id); if (!s) return { ok: false, error: "not_in_schedule" };
      const k = code(String(s.id), b.p_date), sh = def(k); if (!sh) return { ok: false, error: "no_shift" };
      if (S.msgs.some((m) => m.emp === p.id && m.kind === "card" && !m.del && m.card.t === "shift" && m.card.st === "open" && m.card.date === b.p_date)) return { ok: false, error: "already" };
      const want = b.p_mode === "swap" ? [...new Set((b.p_want || []).filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(x) && x >= TODAY && x !== b.p_date))].sort().slice(0, 14) : [];
      const card = { t: "shift", mode: b.p_mode, ...shiftCard(s, b.p_date, k), from: p.id, fromName: full(p), sid: String(s.id), want, note: cut(b.p_note, 120), st: "open" };
      const m = cardMsg(c, p, card);
      // v137 (Доп. 451): отдаю — тем, кто может забрать, бот с кнопкой «Забрать» (как этап 38)
      if (b.p_mode === "give" && c.kind !== "dm") members(c).filter((e) => e.id !== p.id && check(card, e.id).can).forEach((e) =>
        pingK(c, e.id, nm(full(p)) + " отдаёт смену: " + dLong(b.p_date) + " · " + String(card.label).toLowerCase() + " " + card.time + ". Забрать можно прямо здесь.", [{ text: "Забрать", take: m.id }], m.id));
      return { ok: true, msg: smart(m, p) };
    }
    if (fn === "chat_shift_need") {
      if (!isLead(p)) return { ok: false, error: "forbidden" };
      const c = b.p_chat == null ? teamOf(p.restaurant) : chatOf(b.p_chat);
      if (!c || !["team", "group"].includes(c.kind) || !visible(c, p)) return { ok: false, error: "not_found" };
      const dt = String(b.p_date || ""), pos = String(b.p_pos || ""), sh = def(b.p_k);
      let n = Number(b.p_n) || 1;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dt) || dt < TODAY || dt > D(45) || !/^[a-z_]{2,20}$/.test(pos) || n < 1 || n > 5) return { ok: false, error: "bad_request" };
      if (!sh) return { ok: false, error: "no_shift" };
      let inst = null;
      if (b.p_instead != null) {
        const row = SSTAFF.find((s) => String(s.id) === String(b.p_instead));
        if (!row || row.pos !== pos || code(String(row.id), dt) !== b.p_k) return { ok: false, error: "bad_request" };
        inst = { sid: String(row.id), name: row.name.split(" ").reverse().join(" ") }; n = 1;
      }
      if (S.msgs.some((m) => m.chat === c.id && m.kind === "card" && !m.del && m.card.t === "shift" && m.card.mode === "need" && m.card.st === "open" && m.card.date === dt
        && m.card.posKey === pos && m.card.k === b.p_k && ((m.card.instead && m.card.instead.sid) || null) === (inst ? inst.sid : null))) return { ok: false, error: "already" };
      const card = { t: "shift", mode: "need", date: dt, k: b.p_k, label: sh.name, time: hh(sh.from) + "–" + hh(sh.to), pos: SPOS[pos] ? SPOS[pos][0] : pos, posKey: pos, n,
        from: p.id, fromName: full(p), ...(cut(b.p_note, 120) ? { note: cut(b.p_note, 120) } : {}), st: "open", ...(inst ? { instead: inst } : {}), took: [] };
      return { ok: true, msg: smart(cardMsg(c, p, card), p) };
    }
    if (fn === "chat_shift_take" || fn === "chat_shift_swap") {
      const m = shiftMsg(); if (!m) return { ok: false, error: "not_found" };
      if (m.card.st !== "open") return { ok: false, error: "taken", msg: smart(m, p) };
      const swap = fn === "chat_shift_swap";
      if (swap ? m.card.mode !== "swap" : !["give", "need"].includes(m.card.mode)) return { ok: false, error: "bad_request" };
      if (m.card.from === p.id) return { ok: false, error: "bad_request" };
      if (m.card.mode === "need") {
        const v = needCheck(m.card, p.id);
        if (!v.can) return { ok: false, error: "not_allowed", why: v.why || "", msg: smart(m, p) };
        const first = !(m.card.took || []).length;
        apply([{ date: m.card.date, sid: String(v.ts.id), k: m.card.k }, ...(first && m.card.instead ? [{ date: m.card.date, sid: String(m.card.instead.sid), k: null }] : [])]);
        m.card.took = [...(m.card.took || []), { id: p.id, name: full(p), sid: String(v.ts.id), at: now() }];
        if (m.card.took.length >= (m.card.n || 1)) Object.assign(m.card, { st: "done", by: p.id, byName: full(p), at: now() });
        touch(m); done(chatOf(m.chat), m, p);
        return { ok: true, msg: smart(m, p) };
      }
      const v = check(m.card, p.id);
      if (!swap) {
        if (!v.can) return { ok: false, error: "not_allowed", why: v.why || "" };
        apply([{ date: m.card.date, sid: String(v.gs.id), k: null }, { date: m.card.date, sid: String(v.ts.id), k: m.card.k }]);
        Object.assign(m.card, { st: "done", by: p.id, byName: full(p), at: now() });
      } else {
        const o = options(m.card, p.id), opt = o.shifts.find((x) => x.date === b.p_date);
        if (!opt) return { ok: false, error: "not_allowed", why: o.why || "Эта смена не подходит для обмена" };
        apply([{ date: m.card.date, sid: String(v.gs.id), k: null }, { date: m.card.date, sid: String(v.ts.id), k: m.card.k }, { date: b.p_date, sid: String(v.ts.id), k: null }, { date: b.p_date, sid: String(v.gs.id), k: opt.k }]);
        Object.assign(m.card, { st: "done", by: p.id, byName: full(p), byDate: b.p_date, byK: opt.k, byLabel: opt.label, at: now() });
      }
      touch(m); done(chatOf(m.chat), m, p);
      return { ok: true, msg: smart(m, p) };
    }
    if (fn === "chat_shift_options") {
      const m = shiftMsg(); if (!m) return { ok: false, error: "not_found" };
      if (m.card.mode !== "swap" || m.card.st !== "open" || m.card.from === p.id) return { ok: false, error: "bad_request" };
      return { ok: true, ...options(m.card, p.id) };
    }
    if (fn === "chat_shift_cancel") {
      const m = shiftMsg(); if (!m) return { ok: false, error: "not_found" };
      if (m.card.from !== p.id) return { ok: false, error: "forbidden" };
      if (m.card.st !== "open") return { ok: false, error: "taken", msg: smart(m, p) };
      m.card.st = "off"; m.card.at = now(); touch(m); return { ok: true, msg: smart(m, p) };
    }
    // v97: заявки на месяц для «Графика»: открытые, с сегодняшнего дня, в чатах заведения, где я есть
    if (fn === "chat_shift_board") {
      if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(String(b.p_month || ""))) return { ok: false, error: "bad_request" };
      const offers = S.msgs.filter((m) => !m.del && m.kind === "card" && m.card.t === "shift" && m.card.st === "open" && m.card.date.slice(0, 7) === b.p_month && m.card.date >= TODAY
        && ["team", "group"].includes((chatOf(m.chat) || {}).kind) && visible(chatOf(m.chat), p))
        .sort((x, y) => (x.card.date < y.card.date ? -1 : x.card.date > y.card.date ? 1 : x.id - y.id))
        .map((m) => ({ msg: m.id, chat: m.chat, mine: m.card.from === p.id, card: smart(m, p).card }));
      return { ok: true, offers };
    }
    // v97: карточка коллеги (нажатие на имя): должность, смена сегодня и ближайшая (две недели), есть ли личная
    if (fn === "chat_person") {
      const e = who(String(b.p_emp));
      if (!e || !(e.restaurant === p.restaurant || (isLead(p) && isLead(e)))) return { ok: false, error: "not_found" };
      const t = personToday(e), nx = personNext(e);
      const dm = S.chats.find((x) => x.kind === "dm" && x.members.includes(p.id) && x.members.includes(e.id));
      return { ok: true, person: { id: e.id, name: full(e), pos: e.position, rest: e.restaurant, me: e.id === p.id, same: e.restaurant === p.restaurant, today: t, next: t ? null : nx, dm: dm ? dm.id : null } };
    }
    // v97: стоп из Меню — карточка в «Вся команда»; «Вернуть» отмечает все открытые карточки этого блюда
    if (fn === "chat_stop_note") {
      if (!mlead(p)) return { ok: false, error: "forbidden" };   // v247: и кухня
      const c = teamOf(p.restaurant); if (!c) return { ok: false, error: "not_found" };
      const id = String(b.p_dish || ""); if (!id) return { ok: false, error: "bad_request" };
      if (b.p_on) {
        const d = S.menu.find((x) => x && String(x.id) === id && x.kind !== "cocktail"); if (!d) return { ok: false, error: "not_found" };
        const was = [...S.msgs].reverse().find((m) => m.chat === c.id && !m.del && m.kind === "card" && m.card.t === "stop" && m.card.st === "on" && m.card.dish.id === id);
        if (was) return { ok: true, again: true, msg: smart(was, p) };
        return { ok: true, msg: smart(cardMsg(c, p, { t: "stop", st: "on", from: "menu", dish: { id, name: cut(d.name, 120) } }), p) };
      }
      let last = null, n = 0;
      S.msgs.filter((m) => m.rest === p.restaurant && !m.del && m.kind === "card" && m.card.t === "stop" && m.card.st === "on" && m.card.dish.id === id).forEach((m) => {
        Object.assign(m.card, { st: "off", offBy: full(p), offAt: now() }); m.body = cardSummary(m.card); touch(m); last = m; n++; });
      return { ok: true, n, msg: last ? smart(last, p) : null };
    }
    // ── задание, поделиться, опрос, брифинг, «График готов» (p_chat null — «Вся команда») ──
    if (fn === "chat_card_send") {
      const c = b.p_chat == null ? teamOf(p.restaurant) : chatOf(b.p_chat); if (!visible(c, p)) return { ok: false, error: "not_found" };
      const pc = b.p_card || {}, t = pc.t;
      let card;
      if (t === "task") {
        if (!isLead(p)) return { ok: false, error: "forbidden" };
        if (c.kind === "net") return { ok: false, error: "bad_request" };
        const it = item(pc.item, ["lesson", "quiz", "module"]);
        if (!it || (pc.due != null && !(/^\d{4}-\d{2}-\d{2}$/.test(pc.due) && pc.due >= TODAY && pc.due <= D(60)))) return { ok: false, error: "bad_request" };
        card = { t: "task", item: it, ...(pc.due ? { due: pc.due } : {}), to: "all" };
      } else if (t === "share") {
        // v130 (Доп. 443): этап 46 — вина и крепкое там же, где блюда и коктейли (как supabase-stage46-bar-share.sql:
        // pg-check-stage46); opts.noStage46 — сервер без этапа: bad_request, как у заведения, где его ещё не запустили
        const it = item(pc.item, c.kind === "net" ? ["lesson", "quiz", "module", "ref"] : ["dish", "cocktail", ...(opts.noStage46 ? [] : ["wine", "spirit"]), "ref", "lesson", "quiz", "module"]);
        if (!it) return { ok: false, error: "bad_request" };
        card = { t: "share", item: it, ...(cut(pc.note, 200) ? { note: cut(pc.note, 200) } : {}) };
      } else if (t === "poll") {
        if (c.kind === "dm") return { ok: false, error: "bad_request" };
        const q = cut(pc.q, 200), op = (Array.isArray(pc.opts) ? pc.opts : []).map((o) => cut(o, 60)).filter(Boolean);
        if (q.length < 3 || op.length < 2 || op.length > 6 || new Set(op.map((o) => o.toLowerCase())).size !== op.length) return { ok: false, error: "bad_request" };
        card = { t: "poll", q, opts: op };
      } else if (t === "brief") {
        if (!isLead(p)) return { ok: false, error: "forbidden" };
        if (c.kind !== "team") return { ok: false, error: "bad_request" };
        const lines = (Array.isArray(pc.lines) ? pc.lines : []).map((l) => cut(l, 140)).filter(Boolean);
        if (!lines.length) return { ok: false, error: "bad_request" };
        card = { t: "brief", date: TODAY, title: cut(pc.title, 80) || "Брифинг смены", lines: lines.slice(0, 8) };
        const was = [...S.msgs].reverse().find((m) => m.chat === c.id && !m.del && m.kind === "card" && m.card.t === "brief" && m.card.date === TODAY);
        if (was) { was.card = card; was.body = cardSummary(card); was.emp = p.id; was.name = full(p); touch(was); return { ok: true, again: true, msg: smart(was, p) }; }
      } else if (t === "sched") {
        if (!isLead(p)) return { ok: false, error: "forbidden" };
        if (c.kind !== "team") return { ok: false, error: "bad_request" };
        const mk = String(pc.month || ""), cur = TODAY.slice(0, 7), max = addD(TODAY.slice(0, 7) + "-01", 100).slice(0, 7);
        if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(mk) || mk < cur || mk > max) return { ok: false, error: "bad_request" };
        if (pc.what === "wishes") {
          const u = String(pc.until || "");
          if (!/^\d{4}-\d{2}-\d{2}$/.test(u) || u < TODAY || u > D(62)) return { ok: false, error: "bad_request" };
          card = { t: "sched", what: "wishes", month: mk, until: u };
        } else card = { t: "sched", what: "ready", month: mk };
      } else return { ok: false, error: "bad_request" };
      return { ok: true, msg: smart(cardMsg(c, p, card), p) };
    }
    if (fn === "chat_task_remind") {
      const m = msgOf(b.p_msg); if (!m || m.del || m.kind !== "card" || m.card.t !== "task" || !visible(chatOf(m.chat), p)) return { ok: false, error: "not_found" };
      if (!isLead(p)) return { ok: false, error: "forbidden" };
      if (m.card.reminded && clock() - Date.parse(m.card.reminded) < 3 * 3600e3) return { ok: false, error: "too_fast" };
      const w = taskWho(chatOf(m.chat), m.card, m.emp), dn = doneOf(w.map((x) => x.id), m.card.item), left = w.filter((x) => !dn.includes(x.id));
      m.card.reminded = now(); touch(m);
      return { ok: true, n: left.length, sent: left.filter((x) => S.tg.includes(x.id)).length, msg: smart(m, p) };
    }
    if (fn === "chat_poll_vote") {
      const m = msgOf(b.p_msg); if (!m || m.del || m.kind !== "card" || m.card.t !== "poll" || !visible(chatOf(m.chat), p)) return { ok: false, error: "not_found" };
      if (!(b.p_o >= 0 && b.p_o < m.card.opts.length)) return { ok: false, error: "bad_request" };
      const vs = S.votes[m.id] || [], was = vs.find((x) => x.emp === p.id);
      S.votes[m.id] = was && was.o === b.p_o ? vs.filter((x) => x.emp !== p.id) : [...vs.filter((x) => x.emp !== p.id), { o: b.p_o, emp: p.id, name: full(p), at: now() }];
      touch(m); return { ok: true, msg: smart(m, p) };
    }
    if (fn === "chat_stop_set") {
      const c = chatOf(b.p_chat); if (!c || !["team", "leads", "group"].includes(c.kind) || !visible(c, p)) return { ok: false, error: "not_found" };
      if (!mlead(p)) return { ok: false, error: "forbidden" };   // v247: и кухня (этап 84)
      const ms = clock();
      let m = null;
      if (!b.p_on) { m = msgOf(b.p_msg); if (!m || m.chat !== c.id || m.del || m.kind !== "card" || m.card.t !== "stop") return { ok: false, error: "not_found" }; if (m.card.st === "off") return { ok: true, msg: smart(m, p) }; }
      const id = b.p_on ? b.p_dish : m.card.dish.id, d = S.menu.find((x) => x && String(x.id) === String(id) && x.kind !== "cocktail" && !x.archived);
      if (b.p_on) {
        if (!d) return { ok: false, error: "not_found" };
        if (!d.stop || typeof d.stop !== "object") { d.stop = { since: ms, by: full(p) }; d.stopAt = ms; }
        return { ok: true, msg: smart(cardMsg(c, p, { t: "stop", st: "on", dish: { id: String(d.id), name: cut(d.name, 120) } }), p) };
      }
      if (d && d.stop) { d.stop = null; d.stopAt = ms; }
      Object.assign(m.card, { st: "off", offBy: full(p), offAt: now() }); m.body = cardSummary(m.card); touch(m);
      return { ok: true, msg: smart(m, p) };
    }
    // ── v99: поиск по переписке, «Опаздываю» и «Принято» ──
    if (fn === "chat_search") {
      const q = String(b.p_q || "").replace(/\s+/g, " ").trim();
      if (q.length < 2 || q.length > 80) return { ok: false, error: "bad_request" };
      const ids = S.chats.filter((c) => visible(c, p) && (b.p_chat == null || c.id === Number(b.p_chat))).map((c) => c.id), qq = lowE(q);
      const found = S.msgs.filter((m) => ids.includes(m.chat) && !m.del && ["text", "photo", "card", "ai"].includes(m.kind) && lowE(m.body).includes(qq)).sort((x, y) => y.id - x.id).slice(0, 50);
      return { ok: true, q, msgs: found.map(J), more: found.length >= 50 };
    }
    if (fn === "chat_late") {
      const c = b.p_chat == null ? teamOf(p.restaurant) : chatOf(b.p_chat);
      if (!c || !visible(c, p) || !["team", "group"].includes(c.kind) || c.rest !== p.restaurant) return { ok: false, error: "not_found" };
      const min = Number(b.p_min);
      if (!(min >= 5 && min <= 240)) return { ok: false, error: "bad_request" };
      if (S.msgs.some((m) => m.emp === p.id && m.kind === "card" && !m.del && m.card && m.card.t === "late" && clock() - Date.parse(m.at) < 180000)) return { ok: false, error: "too_fast" };
      const t = new Date(clock()), cur = t.getHours() * 60 + t.getMinutes(), st = staffOf(p.id), sh = st ? def(code(String(st.id), TODAY)) : null;
      const eta = hhmm(Math.max(sh ? sh.from * 60 : 0, cur) + min), note = cut(b.p_note, 80);
      const card = { t: "late", min, eta, day: TODAY, ...(sh ? { from: hh(sh.from), label: sh.name.toLowerCase() } : {}), ...(note ? { note } : {}) };
      const m = put(c, p, "Опаздываю на " + lateMinText(min) + ": буду в " + eta + (note ? ". " + note : ""), { kind: "card", card });
      S.late[p.id + "|" + TODAY] = { emp: p.id, name: full(p), rest: p.restaurant, day: TODAY, min, eta, note: note || null, msg: m.id, ok: null };
      // руководители и старшие этого чата, кто сегодня в графике; никого из них в графике — все
      const leads = members(c).filter((e) => e.id !== p.id && isLead(e)), onl = leads.filter((e) => personToday(e)), to = onl.length ? onl : leads;
      const txt = nm(full(p)) + " опаздывает на " + lateMinText(min) + ": будет в " + eta + (sh ? " (смена с " + hh(sh.from) + ")" : "") + "." + (note ? "\n«" + note + "»" : "");
      let sent = 0;
      to.forEach((e) => { if (pingK(c, e.id, txt, [{ text: "Принято", late: m.id }], m.id)) sent++; });
      return { ok: true, msg: smart(m, p), sent, leads: to.length };
    }
    if (fn === "chat_late_ok") {
      const m = msgOf(b.p_msg), c = m ? chatOf(m.chat) : null;
      if (!m || m.del || m.kind !== "card" || !m.card || m.card.t !== "late" || !visible(c, p)) return { ok: false, error: "not_found" };
      if (!isLead(p)) return { ok: false, error: "forbidden" };
      if (m.card.ok) return { ok: true, again: true, msg: smart(m, p) };
      m.card.ok = { id: p.id, name: full(p), at: now() }; touch(m);
      const l = S.late[m.emp + "|" + m.card.day]; if (l && l.msg === m.id) l.ok = full(p);
      if (m.emp !== p.id) pingK(c, m.emp, nm(full(p)) + ": принято, ждём к " + (m.card.eta || "") + ".", null, m.id);
      return { ok: true, msg: smart(m, p) };
    }
    // v108 (этап 42): «Спасибо коллеге» — в «Вся команда»; тому же — раз в день, от себя — до 15 в день
    if (fn === "chat_thanks") {
      if (String(b.p_to || "") === p.id) return { ok: false, error: "self" };
      const e = who(String(b.p_to || "")), c = teamOf(p.restaurant);
      if (!e || e.restaurant !== p.restaurant || !c) return { ok: false, error: "not_found" };
      const old = S.thx.find((x) => x.own && x.from === p.id && x.to === e.id && x.day === TODAY && msgOf(x.msg) && !msgOf(x.msg).del);
      if (old) return { ok: false, error: "again", msg: smart(msgOf(old.msg), p) };
      if (S.thx.filter((x) => x.own && x.from === p.id && x.day === TODAY).length >= THX_DAY_MAX) return { ok: false, error: "limit" };
      const t = cutText(b.p_text || "", THX_MAX);
      const m = cardMsg(c, p, { t: "thx", to: { id: e.id, name: full(e), pos: e.position }, text: t, plus: [] });
      thxAdd(m, p, e, t, true, m.at, TODAY);
      const tg = S.tgLinked.includes(e.id) && pingK(c, e.id, thxPing(full(p), t), null, m.id);
      return { ok: true, msg: smart(m, p), tg: !!tg };
    }
    if (fn === "chat_cheer") {
      const m = msgOf(b.p_msg), c = m ? chatOf(m.chat) : null, t = m && m.card ? m.card.t : "";
      if (!m || m.del || m.kind !== "card" || !["thx", "bday", "anniv"].includes(t) || !visible(c, p)) return { ok: false, error: "not_found" };
      if ((t === "thx" && m.card.to && m.card.to.id === p.id) || (t !== "thx" && m.card.emp === p.id)) return { ok: false, error: "self", msg: smart(m, p) };
      if (t === "thx" && m.emp === p.id) return { ok: false, error: "own", msg: smart(m, p) };
      const k = t === "thx" ? "plus" : "greet";
      m.card[k] = Array.isArray(m.card[k]) ? m.card[k] : [];
      if (!m.card[k].some((g) => g.id === p.id) && m.card[k].length < 300) {
        const at = now();
        m.card[k].push({ id: p.id, n: full(p), at }); touch(m);
        if (t === "thx" && !S.thx.some((x) => x.msg === m.id && x.from === p.id)) thxAdd(m, p, who(m.card.to.id) || { id: m.card.to.id, name: m.card.to.name, surname: "" }, m.card.text || "", false, at, TODAY);
      }
      return { ok: true, msg: smart(m, p) };
    }
    // v107 (этап 41): «Поздороваться» и «Поздравить» на карточках новичка; «Наставник новичков» в карточке коллеги
    if (fn === "chat_greet") {
      const m = msgOf(b.p_msg), c = m ? chatOf(m.chat) : null;
      if (!m || m.del || m.kind !== "card" || !m.card || !["hello", "solo"].includes(m.card.t) || !visible(c, p)) return { ok: false, error: "not_found" };
      if (m.card.emp === p.id) return { ok: false, error: "self", msg: smart(m, p) };
      m.card.greet = Array.isArray(m.card.greet) ? m.card.greet : [];
      if (!m.card.greet.some((g) => g.id === p.id) && m.card.greet.length < 300) { m.card.greet.push({ id: p.id, n: full(p), at: now() }); touch(m); }
      return { ok: true, msg: smart(m, p) };
    }
    if (fn === "chat_newbie_mark") {
      const e = who(String(b.p_emp || ""));
      if (!e || (e.restaurant !== p.restaurant && !isLead(p))) return { ok: false, error: "not_found" };
      const mine = Object.entries(S.nb).filter(([id, n]) => n.buddy === e.id && who(id));
      return { ok: true, now: mine.filter(([, n]) => !n.solo && nbActive(n)).sort((x, y) => (x[1].started < y[1].started ? -1 : 1)).map(([id]) => ({ name: full(who(id)) })),
        led: mine.filter(([, n]) => n.solo).sort((x, y) => (x[1].solo > y[1].solo ? -1 : 1)).slice(0, 20).map(([id, n]) => ({ name: full(who(id)), solo: n.solo.slice(0, 10) })) };
    }
    // v153 (Доп. 477): Наставник в переписке — как chat_ai_post на сервере (этап 38): вопрос — своё «@Наставник …» не старше
    // 10 минут; без ответа (p_body пусто) — проверка; с ответом — сообщение kind "ai" с карточками известных видов
    if (fn === "chat_ai_post") {
      const c = chatOf(b.p_chat); if (!visible(c, p)) return { ok: false, error: "not_found" };
      const q = msgOf(b.p_reply), low = lowE(q && q.body);
      if (!q || q.chat !== c.id || q.del || q.kind !== "text" || q.emp !== p.id || Date.parse(now()) - Date.parse(q.at) > 600000
        || !(/(^|[^а-яеa-z0-9_])@наставник([^а-яеa-z0-9_]|$)/.test(low) || /^\s*наставник\s*[,:]/.test(low))) return { ok: false, error: "bad_request" };
      if (S.msgs.some((y) => y.chat === c.id && y.kind === "ai" && y.reply === q.id)) return { ok: false, error: "already" };
      if (b.p_body == null) return { ok: true, check: true, left: 30 };
      const body = String(b.p_body || "").replace(/\r\n?/g, "\n").replace(/\n{3,}/g, "\n\n").trim().slice(0, 2000);
      if (!body) return { ok: false, error: "bad_request" };
      const cards = (Array.isArray(b.p_cards) ? b.p_cards : []).slice(0, 3).map((x) => item(x, ["dish", "cocktail", "ref", "lesson", "quiz", "module"])).filter(Boolean);
      const t = now(), m = { id: ++S.seq, chat: c.id, emp: "ai", name: "Наставник", rest: c.rest || p.restaurant, body, kind: "ai", call: null, photo: null, reply: q.id, reacts: [],
        edited: false, del: false, at: t, upd: t, card: { t: "ai", cards } };
      S.msgs.push(m);
      return { ok: true, msg: smart(m, p) };
    }
    return { code: "PGRST202", message: "demo: " + fn };
  }

  // ── v106 (этап 40): «Утро руководителя» — сводка, как _sa_morning_at на сервере ──
  const MO_POS = ["manager", "host", "call", "bar", "barback", "waiter", "runner"];
  const MO_HOL = ["01-01", "01-02", "01-03", "01-04", "01-05", "01-06", "01-07", "01-08", "01-13", "02-23", "03-08", "05-01", "05-09", "06-12", "11-04"];   // v227 (этап 77): и Старый Новый год
  const MO_NEED = { 1: { manager: 1, host: 1, call: 1, bar: 1, barback: 1, waiter: 6, runner: 1 }, 2: { manager: 1, host: 1, call: 1, bar: 1, barback: 1, waiter: 6, runner: 2 },
    3: { manager: 1, host: 1, call: 1, bar: 2, barback: 1, waiter: 6, runner: 2 } };
  const moCfg = () => ({ ...CFG, rules: { peakDows: [4, 5], highDows: [3, 6], holidayPeak: true, ...((CFG && CFG.rules) || {}) }, need: { ...MO_NEED, ...((CFG && CFG.need) || {}) } });
  // v216: тип дня и сколько людей — формулой приложения (lib/schedule-days.js), как этапы 70 и 72 на сервере:
  // закрытые дни, «Особые дни» (config.dates) и люди по дням недели (rules.needMode, config.needDow)
  const moLv = (cfg) => { const r = cfg.rules, n = (l, ps) => Number((cfg.need[l] || {})[ps]) || 0;
    return r.levels === 2 || r.levels === 3 ? r.levels : MO_POS.some((ps) => n(2, ps) !== n(1, ps) && n(2, ps) !== n(3, ps)) ? 3 : 2; };
  const moCtx = (cfg, iso) => { const at = (d) => iso.slice(0, 8) + String(d).padStart(2, "0");
    return { rules: cfg.rules, days: monOf(iso).days || {}, dates: cfg.dates || {}, levels: moLv(cfg), iso: at,
      dow: (d) => (dowOf(at(d)) + 6) % 7, holName: (d) => (MO_HOL.includes(at(d).slice(5)) ? "праздник" : null) }; };
  const moStaff = (mk) => SSTAFF.filter((s) => (!s.till || mk <= s.till) && (!s.since || mk >= s.since));
  function moHoles(cfg, iso) {
    const mo = monOf(iso), dn = dayN(iso);
    if (!Object.values(mo.plan || {}).some((row) => row && row[dn])) return [];   // день ещё не расписан
    const need = sdNeed(moCtx(cfg, iso), cfg, Number(dayN(iso)));
    const out = [];
    for (const ps of MO_POS) {
      const n = Number(need[ps]) || 0; if (n <= 0) continue;
      const have = moStaff(iso.slice(0, 7)).filter((s) => s.pos === ps && (() => { const sh = def(code(String(s.id), iso)); return sh && !sh.extra; })()).length;
      if (have < n) out.push({ pos: ps, miss: n - have });
    }
    return out;
  }
  const moEmp = (s) => PEOPLE.find((e) => e.restaurant === R0 && toks(full(e)) === toks(s.name)) || null;
  const moLast = (id) => { const days = S.learn[id] || []; return days.length ? [...days].sort().pop() : null; };
  const dDiff = (a, b) => Math.round((Date.parse(a + "T00:00:00Z") - Date.parse(b + "T00:00:00Z")) / 86400e3);
  const onShift = (iso) => moStaff(iso.slice(0, 7)).filter((s) => def(code(String(s.id), iso))).map(moEmp).filter(Boolean).map((e) => e.id);
  function morningOf(p) {
    const cfg = moCfg(), Y = D(-1), lateOf = Object.values(S.late).filter((l) => l.rest === p.restaurant && l.day === TODAY).sort((x, y) => (x.at < y.at ? -1 : 1));
    const shifts = [...SH].sort((x, y) => x.from - y.from || (x.k < y.k ? -1 : 1)).map((sh) => ({ k: sh.k, name: sh.name, from: sh.from, to: sh.to,
      people: moStaff(TODAY.slice(0, 7)).filter((s) => code(String(s.id), TODAY) === sh.k)
        .sort((a, b) => (MO_POS.indexOf(a.pos) + 1 || 99) - (MO_POS.indexOf(b.pos) + 1 || 99) || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
        .map((s) => { const e = moEmp(s), l = e && lateOf.find((x) => x.emp === e.id); return { id: e ? e.id : null, n: nm(e ? full(e) : s.name), late: l ? { min: l.min, eta: l.eta } : null }; }) }))
      .filter((g) => g.people.length);
    const holes = [];
    for (let i = 0; i <= 6; i++) for (const h of moHoles(cfg, D(i))) holes.push({ ...h, day: D(i) });
    const open = S.msgs.filter((m) => m.kind === "card" && !m.del && m.card && m.card.t === "shift" && m.card.st === "open" && ["give", "swap", "need"].includes(m.card.mode)
      && m.card.date >= TODAY && m.card.date <= D(6) && (chatOf(m.chat) || {}).rest === p.restaurant)
      .sort((x, y) => (x.card.date < y.card.date ? -1 : x.card.date > y.card.date ? 1 : x.id - y.id))
      .map((m) => ({ id: m.id, chat: m.chat, mode: m.card.mode, day: m.card.date, who: nm(m.card.fromName), pos: m.card.posKey || "",
        n: Math.max(1, (Number(m.card.n) || 0) - (Array.isArray(m.card.took) ? m.card.took.length : 0)) }));
    const stopAll = (S.menu || []).filter((d) => d && d.stop && typeof d.stop === "object" && !d.archived && String(d.name || "").trim()).map((d) => String(d.name).trim()).sort();
    const ty = (S.thanks || []).filter((t) => !t.hidden && t.day === Y);
    let thanks = null;
    if (ty.length) {
      const by = {}; ty.forEach((t) => { by[t.emp] = (by[t.emp] || 0) + 1; });
      const people = Object.entries(by).map(([id, k]) => ({ id, n: nm(full(who(id) || { name: "" })), k })).filter((x) => x.n).sort((a, b) => b.k - a.k || (a.n < b.n ? -1 : a.n > b.n ? 1 : 0));
      const len = (t) => String(t.text || "").trim().length;
      const q = [...ty].filter((t) => len(t) >= 12).sort((a, b) => (len(a) <= 160 ? 0 : 1) - (len(b) <= 160 ? 0 : 1) || len(b) - len(a) || (a.at < b.at ? 1 : -1))[0];
      const qt = q ? String(q.text).replace(/\s+/g, " ").trim() : "";
      thanks = { n: ty.length, people, quote: qt.length > 160 ? qt.slice(0, 159) + "…" : qt, by: q ? nm(full(who(q.emp) || { name: "" })) : "" };
    }
    const yon = onShift(Y);
    const yr = S.briefDays[Y];
    const yreads = yr && Array.isArray(yr.reads) ? yr.reads.filter((id) => !yon.length || yon.includes(id)).length : 0;   // v141: и брифинг без отметок
    const ybrief = yreads ? { reads: yreads, of: yon.length } : null;
    const learn = yon.length ? { done: yon.filter((id) => (S.learn[id] || []).includes(Y)).length, of: yon.length } : null;
    const week = [...new Set([0, 1, 2, 3, 4, 5, 6].flatMap((i) => onShift(D(i))))];
    const slow = week.map((id) => who(id)).filter((e) => e && !isLead(e)).map((e) => { const last = moLast(e.id); return { id: e.id, n: nm(full(e)), days: last ? dDiff(TODAY, last) : null }; })
      .filter((x) => x.days == null || x.days >= 6)
      .sort((a, b) => (a.days == null ? (b.days == null ? 0 : -1) : b.days == null ? 1 : b.days - a.days) || (a.n < b.n ? -1 : a.n > b.n ? 1 : 0));
    const today = S.brief && S.brief.data && S.brief.data.day === TODAY ? S.brief : null;
    return { ok: true, day: TODAY, rest: p.restaurant, sched: true, shifts, count: shifts.reduce((s, g) => s + g.people.length, 0), holes, open,
      stop: { n: stopAll.length, names: stopAll.slice(0, 8) }, thanks, ybrief, learn,
      idle: { list: slow.slice(0, 3).map((x) => ({ ...x, tg: S.tgLinked.includes(x.id) })), more: Math.max(0, slow.length - 3) },
      brief: today ? { done: true, at: hhmm((Date.parse(today.at) - Date.parse(TODAY + "T00:00:00")) / 60000) } : { done: false },
      late: lateOf.map((l) => ({ id: l.emp, n: nm(l.name), min: l.min, eta: l.eta })) };
  }
  // этап 75 (v221): shift — только в дни смен (свой выбор, а нет — менеджеру да), today — что сегодня в графике
  const moDay = (p) => { const st = staffOf(p.id); if (!st) return "";
    if (def(code(String(st.id), TODAY))) return "shift";
    const dn = Number(TODAY.slice(8)), vac = ((st.vacs || {})[TODAY.slice(0, 7)] || []).some((r) => Array.isArray(r) && dn >= r[0] && dn <= (r[1] || r[0]));
    if (vac) return "vac";
    return Object.values(monOf(TODAY).plan[String(st.id)] || {}).some((k) => def(k)) ? "off" : ""; };
  const moShift = (p) => { const m = S.morning[p.id] || {}; return typeof m.shift === "boolean" ? m.shift : p.position === "manager" && !p.is_admin; };
  const morningPrefs = (p) => { const m = S.morning[p.id] || { on: true, hour: 9 };
    return { on: m.on !== false, hour: m.hour || 9, linked: S.tgLinked.includes(p.id), bot: true, ...(opts.noStage75 ? {} : { shift: moShift(p), today: moDay(p) }) }; };

  // ── v109 (этап 43): «Что дало обучение» — как _sa_gain_at на сервере ──
  // журнал человека: свои записи и дни занятий «Утра руководителя» (learn) — записью «урок»
  const actOf = (id) => { const out = { ...(S.act[id] || {}) }; for (const d of S.learn[id] || []) if (!out[d]) out[d] = { st: 1, l: 1 }; return out; };
  const actOn = (r) => !!r && (Number(r.st) || 0) + (Number(r.f) || 0) + (Number(r.s) || 0) > 0;
  const n1000 = (v) => Math.min(1000, Math.max(0, Number(v) || 0));
  const between = (iso, a, b) => !!iso && iso >= a && iso <= b;
  function gainRows(rest, from, to) {
    const days = []; for (let d = from; d <= to; d = addD(d, 1)) days.push(d);
    // кто пришёл позже конца периода (появился в «Новичках» позже), в команде этого периода не считается
    return PEOPLE.filter((e) => e.restaurant === rest && !e.is_admin && (e.status || "active") === "active" && !(S.nb && S.nb[e.id] && S.nb[e.id].started > to)).map((e) => {
      const a = actOf(e.id); let on = 0, l = 0, t = 0, pr = 0, g = 0, pts = 0;
      for (const d of days) { const r = a[d]; if (!r) continue; if (actOn(r)) on++; l += n1000(r.l); t += n1000(r.q) + n1000(r.x); pr += n1000(r.p); g += n1000(r.g); pts += pointsOf(r); }
      return { id: e.id, full_: full(e), days: on, lessons: l, tests: t, practice: pr, guest: g, pts };
    });
  }
  const gainSum = (rows) => ({ people: rows.filter((x) => x.days > 0).length, lessons: rows.reduce((s, x) => s + x.lessons, 0), tests: rows.reduce((s, x) => s + x.tests, 0),
    practice: rows.reduce((s, x) => s + x.practice, 0), guest: rows.reduce((s, x) => s + x.guest, 0), days: rows.reduce((s, x) => s + x.days, 0) });
  function gainQuiz(rest, from, to) {
    const ev = S.quiz.filter((q) => q.rest === rest && between(q.day, from, to)), people = {}, by = {};
    for (const q of ev) {
      const x = people[q.emp] || (people[q.emp] = [0, 0]); x[0]++; if (!q.ok) x[1]++;
      if (q.lesson) { const t = by[q.lesson] || (by[q.lesson] = { id: q.lesson, who: new Set(), a: 0, w: 0 }); t.who.add(q.emp); t.a++; if (!q.ok) t.w++; }
    }
    const topics = Object.values(by).map((t) => ({ id: t.id, n: t.who.size, a: t.a, w: t.w })).sort((x, y) => y.n - x.n || y.a - x.a || (x.id < y.id ? -1 : x.id > y.id ? 1 : 0));
    return { n: ev.length, wrong: ev.filter((q) => !q.ok).length, people, topics: topics.slice(0, 3), topicsN: topics.length };
  }
  function gainNewbies(rest, from, to) {
    let n = 0, tot = 0;
    for (const [emp, nb] of Object.entries(S.nb || {})) {
      const e = who(emp); if (!e || e.restaurant !== rest || !nb.solo) continue;
      const so = String(nb.solo).slice(0, 10); if (!between(so, from, to)) continue;
      const f = nbFirst(emp, nb.started), d0 = f && f.day <= so ? f.day : nb.started;
      n++; tot += Math.max(0, nbDays(d0, so));
    }
    return { n, days: n ? Math.round(tot / n) : 0 };
  }
  function gainOf(rest, month, today = TODAY) {
    const m0 = month + "-01", m1 = addD(monthAdd(month, 1) + "-01", -1);
    if (today < m0) return { ok: false, error: "month" };
    const part = today <= m1, vto = part ? today : m1, pf = monthAdd(month, -1) + "-01";
    const pt = part ? [addD(m0, -1), addD(pf, nbDays(m0, vto))].sort()[0] : addD(m0, -1);
    const lok = pf >= addD(today, -74);
    const cur = gainRows(rest, m0, vto), prv = lok ? gainRows(rest, pf, pt) : null;
    const q = gainQuiz(rest, m0, vto), pq = gainQuiz(rest, pf, pt);
    const thx = (a, b) => S.thanks.filter((t) => !t.hidden && between(t.day, a, b) && (who(t.emp) || {}).restaurant === rest).length;
    const peer = (a, b) => S.thx.filter((x) => x.rest === rest && between(x.day, a, b)).length;
    const nb = gainNewbies(rest, m0, vto), pnb = gainNewbies(rest, pf, pt);
    const qp = (z, id) => z.people[id] || [0, 0];
    const grew = !lok ? [] : cur.map((c) => { const pr = prv.find((x) => x.id === c.id) || { pts: 0, lessons: 0, tests: 0 }; return { c, pr, pp: pr.pts }; }).filter((x) => x.c.pts >= 50 && x.c.pts > x.pp)
      .sort((a, b) => (b.c.pts - b.pp) - (a.c.pts - a.pp) || b.c.pts - a.c.pts || (a.c.full_ < b.c.full_ ? -1 : a.c.full_ > b.c.full_ ? 1 : 0)).slice(0, 3)
      .map(({ c, pr, pp }) => ({ id: c.id, n: nm(c.full_), pts: c.pts, ppts: pp, lessons: c.lessons, tests: c.tests, plessons: pr.lessons, ptests: pr.tests,
        qn: qp(q, c.id)[0], qw: qp(q, c.id)[1], pqn: qp(pq, c.id)[0], pqw: qp(pq, c.id)[1] }));
    const idle = cur.filter((x) => x.days === 0).sort((a, b) => (a.full_ < b.full_ ? -1 : a.full_ > b.full_ ? 1 : 0));
    return { ok: true, rest, month, from: m0, to: vto, partial: part, pfrom: pf, pto: pt, team: cur.length, learn: gainSum(cur), plearn: lok ? gainSum(prv) : null,
      quiz: { n: q.n, wrong: q.wrong }, pquiz: { n: pq.n, wrong: pq.wrong }, topics: q.topics, topicsN: q.topicsN,
      thanks: { n: thx(m0, vto), prev: thx(pf, pt) }, peer: { n: peer(m0, vto), prev: peer(pf, pt) },
      newbies: { n: nb.n, days: nb.days, pn: pnb.n, pdays: pnb.days }, grew, idle: idle.slice(0, 5).map((x) => ({ id: x.id, n: nm(x.full_) })), idleMore: Math.max(0, idle.length - 5) };
  }
  // v99: смены человека по графику (как _sa_emp_shifts): со смещения from по to от сегодня
  function empShifts(e, from, to) {
    const st = staffOf(e.id); if (!st) return [];
    const out = [];
    for (let i = from; i <= to; i++) { const iso = D(i), k = code(String(st.id), iso), sh = def(k); if (sh) out.push({ date: iso, k, label: sh.name, from: sh.from, to: sh.to, time: hh(sh.from) + "–" + hh(sh.to), pos: SPOS[st.pos][0], sid: String(st.id) }); }
    return out;
  }
  // смена человека сегодня и ближайшая (для «Кто в смене» и карточки коллеги)
  function personToday(e) { const s = staffOf(e.id); const sh = s && def(code(String(s.id), TODAY)); return sh ? { label: sh.name, time: hh(sh.from) + "–" + hh(sh.to) } : null; }
  function personNext(e) { const s = staffOf(e.id); if (!s) return null; for (let i = 1; i <= 14; i++) { const iso = D(i), sh = def(code(String(s.id), iso)); if (sh) return { date: iso, label: sh.name, time: hh(sh.from) + "–" + hh(sh.to) }; } return null; }

  // ── то, что «делают коллеги» в демо: пишут, забирают смену, выходят по «Ищем в смену» ──
  const as = (id) => who(id);
  // ── v137 (Доп. 451): кнопка под уведомлением (как sa_push_act: функция push-send, ?act=1) ──
  const placeTo = (c) => (c.kind === "dm" ? "личную переписку" : "«" + placeOf(c) + "»");
  function pushAct(k, a, r) {
    if (!/^[0-9a-f]{64}$/.test(String(k || ""))) return { ok: false, error: "bad_key" };
    const x = S.push.acts[k];
    if (!x || clock() - x.at > 3 * 864e5) return { ok: false, error: "gone" };
    if (x.used) return { ok: false, error: "used" };
    const v = x.acts.find((y) => y.a === a); if (!v) return { ok: false, error: "bad_action" };
    const p = who(x.emp), tk = tokId(x.emp); if (!p || !tk) return { ok: false, error: "auth" };
    let text = null;
    if (a === "reply" || a === "read") {
      const c = chatOf(v.c); if (!c || !visible(c, p)) return { ok: false, error: "not_found" };
      if (a === "reply") {
        const body = String(r || "").trim().slice(0, 1000); if (!body) return { ok: false, error: "empty" };
        const q = msgOf(v.id), reply = c.kind !== "dm" && q && q.chat === c.id && !q.del && q.emp !== p.id ? q.id : null;
        const res = rpc("chat_send", { p_token: tk, p_chat: c.id, p_body: body, p_reply: reply });
        if (!res || !res.ok) return { ok: false, error: (res && res.error) || "send" };
        text = "Ушло в " + placeTo(c) + ".";
      } else setRead(c, p.id, Math.max(0, ...S.msgs.filter((m) => m.chat === c.id).map((m) => m.id)));
    } else {
      const m = msgOf(v.id); if (!m || m.del || !visible(chatOf(m.chat), p)) return { ok: false, error: "not_found", text: "Этого сообщения в чате уже нет." };
      if (a === "cl") {
        if (!isLead(p) || !m.card || m.card.t !== "late") return { ok: false, error: "not_allowed" };
        const res = rpc("chat_late_ok", { p_token: tk, p_msg: m.id }); if (!res || !res.ok) return { ok: false, error: (res && res.error) || "not_allowed" };
        text = "Принято.";
      } else if (a === "ct") {
        const need = m.card && m.card.mode === "need", res = rpc("chat_shift_take", { p_token: tk, p_msg: m.id });
        text = res && res.ok ? (need ? "Ты выходишь в эту смену. График обновлён." : "Смена твоя. График обновлён.")
          : res && res.error === "taken" ? (need ? "Уже нашли, кто выйдет." : "Смену уже забрали.")
          : res && res.error === "not_allowed" ? String(res.why || "Эту смену взять нельзя").replace(/\.?$/, ".") : "Не получилось. Открой чат.";
      } else {
        if (m.kind !== "call" || m.emp === p.id) return { ok: false, error: "not_allowed" };
        rpc("chat_go", { p_token: tk, p_msg: m.id }); text = "Ты идёшь.";
      }
    }
    x.used = true;
    const u = rpc("chat_unread", { p_token: tk });
    return { ok: true, text, badge: u && u.ok ? u.unread : 0 };
  }
  // ── v137 (Доп. 451): Telegram — просто текст в ближайшие 30 минут после сообщения о переписке уходит туда; «Отменить» ──
  function tgQuick(id, text) {
    const l = S.push.tglast[id], p = who(id), tk = tokId(id);
    if (!l || clock() - l.at > 30 * 60000 || !p || !tk) return { ok: false, error: "none" };
    const c = chatOf(l.chat); if (!c || !visible(c, p)) return { ok: false, error: "not_found" };
    const q = l.msg != null ? msgOf(l.msg) : null, reply = c.kind !== "dm" && q && q.chat === c.id && !q.del && q.emp !== p.id ? q.id : null;
    const res = rpc("chat_send", { p_token: tk, p_chat: c.id, p_body: String(text || ""), p_reply: reply });
    if (!res || !res.ok) return { ok: false, error: (res && res.error) || "send" };
    S.push.tglast[id] = { chat: c.id, msg: res.msg.id, at: clock() };
    return { ok: true, id: res.msg.id, chat: c.id, text: "Ушло в " + placeTo(c) + "." };
  }
  function tgUndo(id, msgId) {
    const m = msgOf(msgId), tk = tokId(id);
    if (!m || m.del || m.emp !== id || clock() - Date.parse(m.at) > 600000 || !tk) return { ok: false };
    const r = rpc("chat_delete", { p_token: tk, p_msg: m.id });
    return { ok: !!(r && r.ok) };
  }
  const bot = {
    say: (id, text, chatId = null) => { const e = as(id); const c = chatId != null ? chatOf(chatId) : teamOf(e.restaurant); return c && e ? J(put(c, e, text)) : null; },
    offer: (id, iso, mode = "give", note = "") => rpc("chat_shift_offer", { p_token: Object.keys(TOK).find((k) => TOK[k] === id), p_chat: teamOf(as(id).restaurant).id, p_date: iso, p_mode: mode, p_want: [], p_note: note }),
    need: (id, iso, pos, k, n = 1, instead = null) => rpc("chat_shift_need", { p_token: Object.keys(TOK).find((x) => TOK[x] === id), p_chat: null, p_date: iso, p_pos: pos, p_k: k, p_n: n, p_instead: instead }),
    take: (id, msg) => rpc("chat_shift_take", { p_token: Object.keys(TOK).find((k) => TOK[k] === id), p_msg: msg }),
    // кто из коллег (не я) может забрать или выйти по карточке
    taker: (m, notId) => PEOPLE.find((e) => e.id !== notId && e.id !== m.card.from && e.restaurant === R0 && (m.card.mode === "need" ? needCheck(m.card, e.id).can : check(m.card, e.id).can)) || null,
  };
  return { S, rpc, D, TODAY, bot, staffOf, code, monOf, msgOf, teamOf, chatOf, cheerDue, gainOf, actOf, tokOf: (id) => Object.keys(TOK).find((k) => TOK[k] === id) || null,
    pushAct, tg: { quick: tgQuick, undo: tgUndo, last: (id) => S.push.tglast[id] || null } };
}
