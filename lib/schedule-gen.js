import { plural } from "./ru-num.js";   // v165 (Доп. 490): слово при числе
import { shiftFits, dayMainShift } from "./schedule-days.js";   // v216 (Доп. 542): свои часы особого дня; v227: его основная смена
import { overlap, ruleOn, aloneOn } from "./schedule-team.js";   // v220 (Доп. 546): состав смены и честный график

// Отпуска. Было одно поле на человека за всё время: vac = [с, по, месяц].
// Поставил отпуск на октябрь — сентябрьский молча пропадал, потому что поле
// перезаписывалось. Теперь список по месяцам: vacs = { "2026-09": [[10,20]] },
// и в одном месяце может быть несколько периодов. Старый формат читается
// как один период, чтобы сохранённые отпуска не потерялись.
const vacRanges = (s, mk) => {
  const out = [];
  const v2 = s && s.vacs && s.vacs[mk];
  if (Array.isArray(v2)) v2.forEach(r => { if (Array.isArray(r) && r[0]) out.push([r[0], r[1] || r[0]]); });
  else if (s && Array.isArray(s.vac) && s.vac[2] === mk && s.vac[0]) out.push([s.vac[0], s.vac[1] || s.vac[0]]);
  return out;
};

// lib/schedule-gen.js — генератор расстановки смен.
//
// Вынесен из ui/schedule.jsx в чистый модуль по двум причинам:
// 1) его можно гонять тестами в Node без браузера;
// 2) алгоритм вырос с одного жадного прохода до трёх уровней.
//
// Как думает генератор:
//   Уровень 1 — жадный проход по дням (как раньше), но все ограничения
//     проверяет единый валидатор canPlace: одна точка истины вместо
//     рассыпанных условий. Бонус: отдых теперь проверяется с ОБОИМИ
//     соседними днями, а серия «подряд» считается через день целиком.
//   Уровень 2 — мультистарт: 24 прогона с разными случайными
//     тай-брейками; побеждает расстановка с лучшим счётом
//     (недоборы → недоработки → справедливость пиков).
//   Уровень 3 — ремонт: оставшиеся дыры пробуем закрыть перестановкой —
//     снять у человека смену в соседнем дне (отдав её свободному
//     коллеге) и вывести его в день недобора. Жадный проход так не
//     умеет: он не оглядывается назад.
//
// Жёсткие правила (отпуск, выходные, цикл 2/2, отдых, «подряд»,
// выходные недели, потолок нормы) не нарушаются НИКОГДА: и жадный шаг,
// и ремонт ходят только через canPlace.

// Небольшой детерминируемый ГПСЧ: прогоны воспроизводимы внутри клика.
const mulberry32 = (seed) => () => {
  seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export function generateSchedule({ cfg, DAYS, dow, lvlOf, plan, locks, POS, mkey, wishes = {}, hardOff = {}, onlyIds = null, freezeBefore = 0, prevTail = {}, restarts = 24, repairSweeps = 2, seed = null,
  needOf: needOfIn = null, openHoursOf = null, hourPlanOf = null, prevClosed = [], dayShiftOf = null }) {
  // v227 (Доп. 553): prevClosed — закрыто ли заведение в дни хвоста prevTail (по порядку, как хвост: последний элемент —
  // последний день прошлого месяца). dayShiftOf(d) — своя смена даты из «Особых дней» (буква) или "".
  // v216 (Доп. 542): needOf — сколько людей нужно в день d (экран считает по уровню дня или по дням недели и с «Особыми
  // днями»); без него — по уровню, как раньше. openHoursOf(d) — свои часы особого дня ([с, до]) или null: в такой день
  // ставим только смены, которые приходят не раньше чем за час до открытия (lib/schedule-days.js shiftFits).
  // v219 (Доп. 545): hourPlanOf(d) — «Часы пик» дня: { должность: { by: { буква: сколько } } } (lib/schedule-hours.js);
  // для такой должности слоты дня — ровно эти смены, без разбивки: какие смены нужны, решили часы пик.
  // prevTail: { staffId: ["Д","Д","","В",…] } — буквы ПОСЛЕДНИХ дней
  // прошлого месяца (хронологически, последний элемент = последний день).
  // Шов месяцев: ритм 2/2 продолжается, «подряд» и отдых считаются
  // через границу — без сюрпризов 1-го числа (запрос владельца).
  const tailOf = (id) => Array.isArray(prevTail[id]) ? prevTail[id] : [];
  // onlyIds: назначать смены можно ТОЛЬКО этим людям (Set строковых id) —
  // остальные лишь фон занятости; нужен для «влить новенького в живой
  // месяц»: дыры достаются ему, чужие клетки не меняются вовсе.
  // hardOff: { id: [дни] } — жёсткое «не смогу выйти»: полный запрет,
  // в отличие от мягких пожеланий wishes.
  const canAssign = (s) => !onlyIds || onlyIds.has(String(s.id));
  // freezeBefore: дни МЕНЬШЕ этого числа неприкосновенны — живой месяц:
  // прошлое уже отработано (история, зарплата), люди спланировали
  // выходные; перекраивается только будущее.
  // wishes: { [staffId]: [дни, когда человек просил выходной] } — мягкое
  // правило: покрытие зала важнее, но при прочих равных пожелание уважается.
  const wished = (id, d) => Array.isArray(wishes[id]) && wishes[id].includes(d);
  const hardBan = (id, d) => Array.isArray(hardOff[id]) && hardOff[id].includes(d);
  const R = cfg.rules || {};
  // Уволенные. Метка till — последний рабочий месяц человека. Интерфейс её
  // учитывал (staffAll.filter в schedule.jsx), а в генератор уходил СЫРОЙ cfg,
  // и здесь стояло просто `cfg.staff || []`. Уволенный в июле продолжал
  // получать смены в сентябре: в таблице его строки нет (она рисуется по
  // отфильтрованному списку), но слот дня он занимал — генератор считал
  // потребность закрытой, а на экране день выглядел недобранным. Часть
  // необъяснимых дыр — отсюда. Фильтр перенесён в генератор, чтобы работал
  // во всех пяти местах вызова сразу.
  // ...и ещё не принятые: since — первый рабочий месяц. Иначе новичок,
  // заведённый заранее, получал смены в месяцах, когда его ещё не было.
  // v227 (Доп. 553): месяц — только «ГГГГ-ММ». В поле «Работает с» писали время прихода («10:00»): «20:00» оказалось бы
  // «позже» любого месяца, и человек пропал бы из графика
  const isMk = v => /^\d{4}-\d{2}$/.test(String(v || ""));
  const staff = (cfg.staff || []).filter(q => (!isMk(q.till) || mkey <= q.till) && (!isMk(q.since) || mkey >= q.since));
  const shiftOf = k => (cfg.shifts || []).find(s => s.k === k);
  const len = s => s.to - s.from;
  const needOf = needOfIn || (d => (cfg.need || {})[lvlOf(d)] || {});
  const auto = (cfg.shifts || []).filter(x => !x.extra);
  const hoursOn = (d) => (openHoursOf ? openHoursOf(d) : null);
  const fitsOn = (d, sh) => shiftFits(hoursOn(d), sh);
  if (!auto.length || !staff.length) return { plan: null, shortage: 0 };
  // Основная смена — полный день (11:00–24:00). Ходить в неё несколько дней
  // подряд нормально: это обычный рабочий день, а не перекос. Чередовать надо
  // только короткие смены — утро и вечер, они отличаются и часами, и временем.
  // v227: смена особого дня (of) основной заведения не бывает.
  const baseK = (cfg.dayShift && shiftOf(cfg.dayShift) && !shiftOf(cfg.dayShift).of) ? cfg.dayShift : ((auto.find(x => !x.of) || auto[0]).k);
  // v227 (Доп. 553): основная смена дня со своими часами — lib/schedule-days.js dayMainShift: своя смена даты, основная,
  // смена разбивки к открытию, иначе смена особого дня («День с 16»). Её нет в настройках — как раньше: самая длинная
  // из подходящих. Смену особого дня (of) ставим только в её дни: в обычный день «День с 16» никому не нужен.
  const mainMemo = new Map();
  const mainOn = (d) => {
    if (mainMemo.has(d)) return mainMemo.get(d);
    const h = hoursOn(d);
    let k = baseK;
    if (h) {
      const wh = Array.isArray(cfg.hours) ? cfg.hours[((dow(d) % 7) + 7) % 7] : null;
      const m = dayMainShift(cfg, h, wh, dayShiftOf ? (dayShiftOf(d) || "") : "");
      const q = m && m.k && shiftOf(m.k);
      if (q && !q.extra && fitsOn(d, q)) k = m.k;
      else if (!fitsOn(d, shiftOf(baseK))) k = ((auto.filter(x => !x.of && fitsOn(d, x)).sort((a, b) => len(b) - len(a))[0]) || {}).k || baseK;
    }
    mainMemo.set(d, k);
    return k;
  };
  const usableOn = (d, sh) => !!sh && (!sh.of || mainOn(d) === sh.k);

  const onVac = (s, d) => vacRanges(s, mkey).some(r => d >= r[0] && d <= r[1]);
  // Норма с учётом отпуска: иначе floor-режим трамбует отпускника в
  // оставшиеся дни до полной нормы (в рамках правил, но плотнее некуда).
  const effNorm = (s) => {
    const rs = vacRanges(s, mkey);
    if (!rs.length) return s.norm || 0;
    // Дни могут пересекаться — считаем уникальные, иначе норма съедется вдвое
    const seen = new Set();
    rs.forEach(r => { for (let d = Math.max(1, r[0]); d <= Math.min(DAYS, r[1]); d++) seen.add(d); });
    const vd = seen.size;
    return Math.round((s.norm || 0) * (DAYS - vd) / DAYS);
  };
  const offDays = s => (s.offDays && s.offDays[mkey]) || [];
  const isDayOff = (s, d) => (s.off || []).includes(dow(d)) || offDays(s).includes(d);
  const isLocked = (id, d) => !!(locks[id] && locks[id][d]);

  // ── Ритм 2/2 ──
  // v227 (Доп. 553): 2/2 идёт по календарю и сквозь закрытые дни. Владелец: «у менеджеров и хостес четко 2/2, а из-за
  // нерабочих 31 декабря и 1 января всё поломалось». Раньше точку цикла брали по последним дням хвоста: пустое 31-е
  // (заведение закрыто) читалось как выходной, и человек, у которого 31-го по ритму была смена, выходил в январе на день
  // раньше — 2/2 сдвигалось у половины должности. Теперь ритм ищется по всем дням, которые о нём что-то говорят: дни
  // хвоста, кроме закрытых, отпуска и выходных по просьбе, и дни этого месяца, которые генератор не трогает (прошлое и
  // закреплённое — их вес главный). Из четырёх точек цикла берётся та, что лучше совпала, свежие дни весят больше.
  // Ритм виден ясно — продолжаем его. Не виден (новенький, после отпуска, раньше работал «поровну») — человек встаёт в ту
  // точку цикла, где должности не хватает людей: так 2/2 у коллег не сбивается в одни и те же дни.
  const works = (o, d) => ((((d - 1 + o) % 4) + 4) % 4) < 2;
  const keyAbove = (a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] > b[i]; return false; };
  const is2x2 = (s) => { const r = (cfg.posRules || {})[s.pos]; return !!r && r.pattern === "2x2"; };
  const mk0 = String(mkey || "").split("-").map(Number);
  const prevMk = mk0[0] && mk0[1] ? (mk0[1] === 1 ? `${mk0[0] - 1}-12` : `${mk0[0]}-${String(mk0[1] - 1).padStart(2, "0")}`) : "";
  const prevDays = mk0[0] && mk0[1] ? new Date(mk0[0], mk0[1] - 1, 0).getDate() : 31;
  const closedTail = Array.isArray(prevClosed) ? prevClosed : [];
  const evidence = (s) => {
    const out = [], tl = tailOf(s.id), n = tl.length;
    const vac = vacRanges(s, prevMk), offP = (s.offDays && s.offDays[prevMk]) || [];
    for (let i = 0; i < n; i++) {
      const back = n - 1 - i;                                   // 0 — последний день прошлого месяца
      if (closedTail[closedTail.length - 1 - back]) continue;   // заведение закрыто: о ритме этот день не говорит
      const dm = prevDays - back;
      if (vac.some(r => dm >= r[0] && dm <= r[1]) || offP.includes(dm)) continue;
      out.push({ d: -back, on: !!tl[i], w: Math.pow(0.9, back) });     // свежие дни весят больше
    }
    for (let d = 1; d <= DAYS; d++) {
      if (!(d < freezeBefore || isLocked(s.id, d))) continue;
      if (lvlOf(d) === 0 || onVac(s, d) || isDayOff(s, d) || hardBan(s.id, d)) continue;
      out.push({ d, on: !!(plan && plan[s.id] && plan[s.id][d]), w: 10 });   // день этого месяца весит как весь хвост
    }
    return out;
  };
  // Ясный ритм — совпадение не меньше 85 %: на живом графике у тех, кто ходит 2/2, выходит 97–100 %, у тех, кто ходил
  // «поровну», — 55–80 %. По одной неделе их не различить, поэтому хвост — весь прошлый месяц.
  // Дни этого месяца, которые генератор не трогает, — закон: точка цикла обязана с ними совпасть (cand). Одна такая точка —
  // ритм ясен и без хвоста.
  const phaseFit = (s) => {
    const ev = evidence(s);
    if (!ev.length) return null;
    const score = (o, list) => list.reduce((a, x) => a + (works(o, x.d) === x.on ? x.w : 0), 0);
    const sc = [0, 1, 2, 3].map(o => score(o, ev));
    const cur = ev.filter(x => x.d >= 1), tl = ev.filter(x => x.d <= 0);
    let cand = [0, 1, 2, 3];
    if (cur.length) { const ok = cand.filter(o => cur.every(x => works(o, x.d) === x.on)); if (ok.length) cand = ok; }
    const best = Math.max(...cand.map(o => sc[o])), top = cand.filter(o => sc[o] === best), o = top[0];
    const tTot = tl.reduce((a, x) => a + x.w, 0);
    const clean = top.length === 1 && (cand.length === 1 || (tl.length >= 6 && score(o, tl) >= tTot * 0.85));
    return { sc, o, cand, clean };
  };
  const phase = new Map();
  {
    const byPos = {};
    staff.forEach(s => { if (is2x2(s)) (byPos[s.pos] = byPos[s.pos] || []).push(s); });
    for (const [pos, list] of Object.entries(byPos)) {
      const fits = new Map(list.map(s => [s.id, phaseFit(s)]));
      const free = list.filter(s => { const f = fits.get(s.id); if (f && f.clean) { phase.set(s.id, f.o); return false; } return true; });
      if (!free.length) continue;
      // ни у кого в должности ритм не виден — как раньше: смещения поровну по порядку, иначе вся позиция уйдёт отдыхать разом
      const spread = (s) => { const i = list.indexOf(s); return Math.round(i * 4 / list.length) % 4; };
      if (!list.some(s => fits.get(s.id))) { free.forEach(s => phase.set(s.id, spread(s))); continue; }
      const can = (s, o, d) => works(o, d) && lvlOf(d) !== 0 && !onVac(s, d) && !isDayOff(s, d) && !hardBan(s.id, d);
      const cnt = Array(DAYS + 1).fill(0);
      list.forEach(s => { if (phase.has(s.id)) for (let d = 1; d <= DAYS; d++) if (can(s, phase.get(s.id), d)) cnt[d]++; });
      const needD = (d) => (needOf(d) || {})[pos] || 0;
      free.forEach(s => {
        const f = fits.get(s.id);
        let bestO = f ? f.cand[0] : 0, bestKey = null;
        for (const o of (f ? f.cand : [0, 1, 2, 3])) {
          // сколько недобора закроет: квадрат недобора дня, чтобы дыры ровнялись, а не копились в одни дни
          let gain = 0;
          for (let d = 1; d <= DAYS; d++) if (can(s, o, d)) { const sh = needD(d) - cnt[d]; if (sh > 0) gain += 2 * sh - 1; }
          // → ближе к своему хвосту → как раньше по порядку
          const key = [gain, f ? Math.round(f.sc[o] * 1000) : 0, o === spread(s) ? 1 : 0];
          if (!bestKey || keyAbove(key, bestKey)) { bestKey = key; bestO = o; }
        }
        phase.set(s.id, bestO);
        for (let d = 1; d <= DAYS; d++) if (can(s, bestO, d)) cnt[d]++;
      });
    }
  }
  const cycleOffset = (s) => (phase.has(s.id) ? phase.get(s.id) : 0);
  const inCycle = (s, d) => !is2x2(s) || works(cycleOffset(s), d);

  // Сколько дней ТЕКУЩЕЙ календарной недели человек уже отработал: жадный
  // без этого тратил недельную квоту выходных в начале окна и оставлял
  // воскресенье пустым (сентябрь-2026, 6-е: официанты 1/5 — все упёрлись
  // в minOff к концу обрезанной первой недели).
  const weekWorked = (pm, s, d) => {
    const start = Math.max(1, d - dow(d));
    let w = 0;
    for (let i = start; i < d; i++) if (pm[s.id][i]) w++;
    return w;
  };
  const hoursOf = (pm, s) => {
    let h = 0;
    for (let d = 1; d <= DAYS; d++) { const q = shiftOf(pm[s.id][d]); if (q) h += len(q); }
    return h;
  };

  // ── Единая точка истины: можно ли поставить s в день d на смену k ──
  // Доп. 247: единственная точка истины теперь объясняет отказ словами —
  // «почему не поставили» видно и в Проверке, а не только внутри генератора.
  const whyNot = (pm, s, d, k) => {
    const sh = shiftOf(k);
    if (!sh || sh.extra) return "смены нет в списке";
    // v214 (Доп. 540): уровень 0 — заведение закрыто (каждую неделю или этой датой). Слотов там нет и так, но ремонт
    // переносами и обменами ходит по соседним дням — закрытый день он не должен занимать ни при каком раскладе.
    if (lvlOf(d) === 0) return "заведение в этот день закрыто";
    if (!usableOn(d, sh)) return "это смена особого дня, её ставим только в дни со своими часами";
    if (!fitsOn(d, sh)) return `в этот день работаем с ${hoursOn(d)[0]}:00, а смена с ${sh.from}:00`;
    if (pm[s.id][d]) return "уже в смене в этот день";
    if (onVac(s, d)) return "в отпуске";
    if (isDayOff(s, d)) return (s.off || []).includes(dow(d)) ? "постоянный выходной в этот день недели" : "выходной по просьбе";
    if (!inCycle(s, d)) return "по циклу 2/2 это выходной";
    if (hardBan(s.id, d)) return "отметил «не смогу выйти»";
    if (s.notBefore && sh.from < s.notBefore) return `работает только с ${s.notBefore}:00, а смена с ${sh.from}:00`;
    if ((R.normMode || "floor") === "cap" && hoursOf(pm, s) + len(sh) > (s.norm || 0)) return `норма ${s.norm} ч уже набрана`;
    const tl = tailOf(s.id);
    const pv = d > 1 ? shiftOf(pm[s.id][d - 1]) : shiftOf(tl[tl.length - 1] || "");
    if (pv && (24 - pv.to + sh.from) < R.minRest) return `мало отдыха после вчерашней смены (нужно ${R.minRest} ч)`;
    const nx = d < DAYS && shiftOf(pm[s.id][d + 1]);
    if (nx && (24 - sh.to + nx.from) < R.minRest) return `мало отдыха до завтрашней смены (нужно ${R.minRest} ч)`;
    let run = 1, xb = d - 1;
    while (xb >= 1 && pm[s.id][xb]) { run++; xb--; }
    if (xb === 0) { for (let i = tl.length - 1; i >= 0 && tl[i]; i--) run++; }
    for (let x = d + 1; x <= DAYS && pm[s.id][x]; x++) run++;
    if (run > R.maxRow) return `вышло бы ${run} ${plural(run, "смена", "смены", "смен")} подряд, а можно ${R.maxRow}`;
    const start = d - dow(d), end = Math.min(DAYS, start + 6);
    let n = 0, work = 1;
    for (let i = Math.max(1, start); i <= end; i++) { n++; if (i !== d && pm[s.id][i]) work++; }
    const needOffW = n >= 7 ? R.minOff : Math.round(R.minOff * n / 7);
    if ((n - work) < needOffW) return `не осталось бы ${needOffW} выходных на этой неделе`;
    return null;
  };
  const canPlace = (pm, s, d, k) => whyNot(pm, s, d, k) === null;
  // v220 (Доп. 546): новичок остался бы один — в эти часы рядом нет опытного той же должности. Мягкое правило: первым
  // ключом при раздаче (опытные — в смену первыми, новички — к ним) и штрафом в счёте; дыра всё равно хуже.
  const lonely = (pm, s, d, k) => {
    if (!s.newbie || !ruleOn(R, "newbieAlone")) return 0;
    const q = shiftOf(k);
    return staff.some(o => o.id !== s.id && !o.newbie && o.pos === s.pos && (() => { const z = shiftOf(pm[o.id][d]); return z && !z.extra && overlap(z, q); })()) ? 0 : 1;
  };
  // выходной одним днём: вчера отдыхал, позавчера работал — смена сегодня оставит вчерашний выходной одиноким
  const singleGap = (pm, s, d) => (ruleOn(R, "pairOff") && d >= 3 && !pm[s.id][d - 1] && !!pm[s.id][d - 2]) ? 1 : 0;

  // Слоты дня: потребность минус занятые вручную. Кейтеринг и прочие
  // «вручную»-смены потребность НЕ закрывают — как и в проверке-аудите.
  const daySlots = (pm, d) => {
    const need = needOf(d), slots = [];
    if (d < freezeBefore) return slots;   // прошлое не перекраиваем: дыры истории — факт, не задача
    // свои часы особого дня: основная смена дня (v227 — mainOn выше)
    const dayK = mainOn(d);
    const hp = hourPlanOf ? (hourPlanOf(d) || {}) : {};
    POS.forEach(({ id: pos }) => {
      const total = need[pos] || 0;
      if (!total) return;
      // v227 (Доп. 553): заполняем одну должность — чужие дыры не наша задача. Раньше их слоты шли в ремонт, а там
      // запасной путь брал людей без оглядки на onlyIds: «Заполнить: менеджер» ставил всем остальным утро или вечер.
      if (onlyIds && !staff.some(s => s.pos === pos && canAssign(s))) return;
      // часы пик: смены дня посчитаны заранее — ставим недостающих в каждую, замены другой сменой нет
      if (hp[pos] && hp[pos].by && Object.keys(hp[pos].by).length) {
        Object.entries(hp[pos].by).forEach(([k, n]) => {
          if (!shiftOf(k) || !usableOn(d, shiftOf(k))) return;
          const busy = staff.filter(s => s.pos === pos && pm[s.id][d] === k).length;
          for (let i = busy; i < n; i++) slots.push({ pos, k });
        });
        return;
      }
      // Разбивка бывает двух форматов:
      //  плоская { "Д":5, "В":1 } — одна структура на все дни (как раньше);
      //  по типу дня { "1": {"Д":4,"У":1}, "3": {"Д":5,"В":1} } — ключи-уровни
      //  (обычный/высокий/пик). Классика межсезонья: в будни вечер
      //  превращается в утро, в выходные вечер возвращается. Отсутствующий
      //  уровень падает на "1"; нет и его — день без структуры (всё в
      //  основную смену).
      const spRaw = (cfg.split || {})[pos];
      const spByLvl = spRaw && Object.keys(spRaw).length > 0
        && Object.keys(spRaw).every(k => k === "1" || k === "2" || k === "3");
      const sp0 = spByLvl ? (spRaw[String(lvlOf(d))] || spRaw["1"] || null) : spRaw;
      // разбивка особого дня: основная буква и смены, что не подходят под часы, уходят в основную смену дня (v227:
      // раньше они просто выпадали, и «В:1 Д:3» в день с 16 превращалась в четыре вечера с 17)
      let sp = sp0;
      if (sp0 && hoursOn(d)) {
        sp = {};
        for (const [k, n] of Object.entries(sp0)) {
          const q = shiftOf(k), to = (k === baseK || !q || !fitsOn(d, q)) ? dayK : k, q2 = shiftOf(to);
          if (!q2 || !fitsOn(d, q2) || !usableOn(d, q2)) continue;
          sp[to] = (sp[to] || 0) + (n || 0);
        }
      }
      const busyIn = k => staff.filter(s => s.pos === pos && shiftOf(pm[s.id][d])?.k === k).length;
      if (sp && Object.keys(sp).length) {
        // Разбивка — СТРУКТУРА в пределах потребности дня, а не жёсткие
        // числа поверх неё. Прод-кейс пилотного заведения: split «Д:5+В:1» строил
        // 6 слотов КАЖДЫЙ день при буднях need=5 — будни переедали (6/5),
        // квоты выходных сгорали, воскресенья вставали 1/5.
        // Правило: минорные буквы (В:1) получают свои места первыми,
        // остальное — основной букве; всего слотов ровно need. Если need
        // больше суммы разбивки — добор основной буквой (flex).
        const entries = Object.entries(sp).filter(([k]) => shiftOf(k));
        if (entries.length) {
          const mainK = entries.slice().sort((a, b) => (b[1] || 0) - (a[1] || 0))[0][0];
          const busyAll = staff.filter(x => {
            const q = x.pos === pos && shiftOf(pm[x.id][d]); return q && !q.extra;
          }).length;
          let freeTotal = Math.max(0, total - busyAll);
          // минорные буквы (В:1 и т.п.): их места первыми, с учётом занятых
          entries.filter(([k]) => k !== mainK).forEach(([k, cnt]) => {
            const seats = Math.max(0, Math.min(cnt || 0, total) - busyIn(k));
            const take = Math.min(seats, freeTotal);
            for (let i = 0; i < take; i++) slots.push({ pos, k });
            freeTotal -= take;
          });
          // основная буква добирает остаток потребности; flex — при
          // нехватке людей сработает подбор другой авто-смены
          for (let i = 0; i < freeTotal; i++) slots.push({ pos, k: mainK, flex: true });
        }
      } else {
        const already = staff.filter(s => {
          const q = s.pos === pos && shiftOf(pm[s.id][d]);
          return q && !q.extra;      // фикс: кейтеринг больше не «закрывает» зал
        }).length;
        // flex: без разбивки нужен «человек в день» — если на основную смену
        // никто не проходит, подойдёт любая другая авто-смена (так же
        // считает и проверка-аудит на экране).
        for (let i = 0; i < total - already; i++) slots.push({ pos, k: dayK, flex: true });
      }
    });
    // Устаревшее вечернее усиление (поля в настройках уже нет): работает
    // В ПРЕДЕЛАХ потребности, а не сверх неё. Прод-кейс пилотного заведения: evening
    // добавлял +1 слот КАЖДЫЙ день поверх need — будни раздувались до 6/5,
    // недельные квоты выходных сгорали к субботе, воскресенья вставали 1/5.
    // Теперь усиление ПЕРЕКРАШИВАЕТ часть дневных слотов в вечерние:
    // потребность 5 → 4 дневных + 1 вечерний, людей ровно сколько нужно.
    const ev = cfg.evening;
    if (ev && ev.count && shiftOf(ev.shift) && (ev.dows || []).includes(dow(d))
        && !((cfg.split || {})[ev.pos] && Object.keys(cfg.split[ev.pos]).length)) {
      const busy = staff.filter(s => s.pos === ev.pos && shiftOf(pm[s.id][d])?.k === ev.shift).length;
      let left = Math.max(0, ev.count - busy);
      for (const sl of slots) {
        if (!left) break;
        if (sl.pos === ev.pos && sl.flex) { sl.k = ev.shift; sl.flex = false; left--; }
      }
    }
    return slots;
  };

  const countShort = (pm) => {
    let short = 0;
    for (let d = 1; d <= DAYS; d++) short += daySlots(pm, d).length;
    return short;
  };

  // ── Один жадный прогон с джиттером тай-брейков ──
  const runOnce = (rng) => {
    const pm = {}; staff.forEach(s => { pm[s.id] = {}; });
    const hrs = {}, cnt = {}, peak = {}, jit = {}, kCnt = {};
    staff.forEach(s => { hrs[s.id] = 0; cnt[s.id] = 0; peak[s.id] = 0; jit[s.id] = rng(); kCnt[s.id] = {}; });

    for (let d = 1; d <= DAYS; d++) staff.forEach(s => {
      const keep = (d < freezeBefore || isLocked(s.id, d)) ? (plan[s.id]?.[d] || "") : "";
      pm[s.id][d] = keep;
      const sh = keep && shiftOf(keep);
      if (sh) { hrs[s.id] += len(sh); cnt[s.id]++; kCnt[s.id][keep] = (kCnt[s.id][keep] || 0) + 1; if (lvlOf(d) === 3) peak[s.id]++; }
    });

    for (let d = 1; d <= DAYS; d++) {
      const isPeak = lvlOf(d) === 3;
      const slots = daySlots(pm, d)
        .map(sl => ({ ...sl, r: rng() }))    // стабильный ключ вместо рандома в компараторе
        .sort((a, b) => (len(shiftOf(b.k)) || 0) - (len(shiftOf(a.k)) || 0) || a.r - b.r);
      slots.forEach(sl => {
        const sh = shiftOf(sl.k); if (!sh) return;
        const cand = staff.filter(s => canAssign(s) && s.pos === sl.pos && canPlace(pm, s, d, sl.k))
          .sort((a, b) => {
            const la = lonely(pm, a, d, sl.k), lb = lonely(pm, b, d, sl.k);
            if (la !== lb) return la - lb;              // v220: новичок не один — опытный в смену первым
            const wshA = wished(a.id, d) ? 1 : 0, wshB = wished(b.id, d) ? 1 : 0;
            if (wshA !== wshB) return wshA - wshB;      // пожелание — первый ключ
            // v220: пиковые дни поровну — по доле от своей нормы (полставочнику их меньше), без правила — по числу
            if (isPeak && ruleOn(R, "peakFair")) {
              const pa = peak[a.id] / Math.max(1, effNorm(a)), pb = peak[b.id] / Math.max(1, effNorm(b));
              if (Math.abs(pa - pb) > 1e-9) return pa - pb;
            } else if (isPeak && peak[a.id] !== peak[b.id]) return peak[a.id] - peak[b.id];
            // Минорная буква разбивки (В:1 — слот без flex): справедливость
            // ЭТОЙ буквы решает раньше общих ключей, иначе вечера раздаются
            // «кому достанется» — на проде у одних 2 «В» в месяц, у других 6.
            // Серия одинаковых смен подряд — РАНЬШЕ справедливости по сумме.
            // Так и была найдена прод-жалоба: человек выходит из отпуска с нулём
            // утр, у коллег их уже по три-четыре, и ключ «у кого меньше за месяц»
            // отдаёт ему утро каждый день подряд, пока он не догонит. Проверка
            // серии стояла ПОСЛЕ и до него просто не доходила: Толкачева
            // получала ДДДД·ДВВВ — три вечера подряд. Теперь серия решает
            // первой, а догонять по сумме человек будет через день.
            // Полный день не считаем: ходить в него подряд — обычный ритм.
            if (sl.k !== baseK) {
              const runK = (id) => { let n = 0; for (let x = d - 1; x >= 1 && pm[id][x] === sl.k; x--) n++; return n > 2 ? 2 : n; };
              const ra = runK(a.id), rb = runK(b.id);
              if (ra !== rb) return ra - rb;
            }
            if (!sl.flex) {
              const ea = kCnt[a.id][sl.k] || 0, eb = kCnt[b.id][sl.k] || 0;
              if (ea !== eb) return ea - eb;
            }
            if ((R.normMode || "floor") === "floor") {
              // Балансировка шла по ЧИСЛУ смен: «у кого меньше смен — тому
              // следующую». При одинаковых нормах это честно, но как только в
              // команде появляется полставочник (студент с нормой 100 против
              // 195 у полной ставки), равное число смен означает для него
              // двойную переработку. Сравниваем долю от СВОЕЙ нормы с учётом
              // длины предлагаемой смены: первым идёт тот, кто дальше от своей.
              // Допуск: разница меньше 2 % нормы (≈4 ч на ставке 195) — это
              // ничья, дальше решают общие ключи и джиттер. Без допуска
              // сравнение слишком решающее: все посевы сходятся в один и тот же
              // график, и «Перемешать» перестаёт что-либо менять.
              const na = Math.max(1, effNorm(a)), nb = Math.max(1, effNorm(b));
              const fa = (hrs[a.id] + len(sh)) / na, fb = (hrs[b.id] + len(sh)) / nb;
              if (Math.abs(fa - fb) > 0.02) return fa - fb;
              if (cnt[a.id] !== cnt[b.id]) return cnt[a.id] - cnt[b.id];
              if (hrs[a.id] !== hrs[b.id]) return hrs[a.id] - hrs[b.id];
            }
            // Справедливость типа смены ПРИ РАЗДАЧЕ: вечерний слот уходит
            // тому, у кого вечеров меньше — прод-жалоба: у одних 2 «В» за
            // месяц, у других 6. Score-штраф спреда один не справлялся.
            const ka = kCnt[a.id][sl.k] || 0, kb = kCnt[b.id][sl.k] || 0;
            if (ka !== kb) return ka - kb;
            const dh = (effNorm(b) - hrs[b.id]) - (effNorm(a) - hrs[a.id]);
            if (dh) return dh;
            // v220: выходные парами — не оставляем вчерашний выходной одиноким
            const ga = singleGap(pm, a, d), gb = singleGap(pm, b, d);
            if (ga !== gb) return ga - gb;
            // Резерв недели: кто меньше отработал в текущем окне — тот первым,
            // чтобы квота выходных не кончалась у всех разом к воскресенью
            const wwA = weekWorked(pm, a, d), wwB = weekWorked(pm, b, d);
            if (wwA !== wwB) return wwA - wwB;
            const wa = d > 1 && pm[a.id][d - 1] ? 1 : 0, wb = d > 1 && pm[b.id][d - 1] ? 1 : 0;
            if (wb - wa) return wb - wa;           // клеим выходные по два
            return jit[a.id] - jit[b.id];           // джиттер: у прогонов разные ничьи
          });
        let kUse = sl.k, chosen = cand[0] || null;
        if (!chosen && sl.flex) {
          // Основная не зашла — пробуем остальные авто-смены по убыванию длины:
          // «не раньше 14:00» спокойно выходит в Вечер и закрывает потребность.
          for (const alt of auto.filter(x => x.k !== sl.k && usableOn(d, x)).sort((a, b) => len(b) - len(a))) {
            const c2 = staff.filter(s => canAssign(s) && s.pos === sl.pos && canPlace(pm, s, d, alt.k))
              .sort((a, b) => lonely(pm, a, d, alt.k) - lonely(pm, b, d, alt.k)
                || (wished(a.id, d) ? 1 : 0) - (wished(b.id, d) ? 1 : 0)
                // Серия и набранное число ЭТОЙ смены — раньше недобора до нормы:
                // иначе утро уходило тому, кто отстал по часам, третий день подряд.
                || runOfK(pm, a.id, d, alt.k) - runOfK(pm, b.id, d, alt.k)
                || (kCnt[a.id][alt.k] || 0) - (kCnt[b.id][alt.k] || 0)
                || (effNorm(b) - hrs[b.id]) - (effNorm(a) - hrs[a.id]) || jit[a.id] - jit[b.id]);
            if (c2.length) { kUse = alt.k; chosen = c2[0]; break; }
          }
        }
        if (chosen) {
          const s = chosen, q = shiftOf(kUse);
          pm[s.id][d] = kUse; hrs[s.id] += len(q); cnt[s.id]++;
          kCnt[s.id][kUse] = (kCnt[s.id][kUse] || 0) + 1;
          if (isPeak) peak[s.id]++;
        }
      });
    }
    return pm;
  };

  // ── Ремонт: закрываем дыру перестановкой смежной смены ──
  // Кого ставить в слот. Раньше и запасной путь, и ремонт выбирали человека
  // «первым подходящим» (staff.find) или только по недобору до нормы — без
  // оглядки на то, сколько таких же смен человек уже отходил и не идёт ли
  // третья подряд. Правило чередования, добавленное в основной проход, эти
  // два пути обходили стороной — отсюда утро подряд в готовом графике.
  const runOfK = (pm, id, d, k) => {
    if (k === baseK) return 0;                      // полный день подряд — норма
    let n = 0; for (let x = d - 1; x >= 1 && pm[id] && pm[id][x] === k; x--) n++;
    return n > 2 ? 2 : n;
  };
  const kCntOf = (pm, id, k) => {
    let n = 0; for (let x = 1; x <= DAYS; x++) if (pm[id] && pm[id][x] === k) n++;
    return n;
  };
  // Очередь: сначала те, у кого нет серии, потом у кого меньше таких смен,
  // потом кто дальше от своей нормы.
  const pickFair = (pm, list, d, k) => list.slice().sort((a, b) =>
    lonely(pm, a, d, k) - lonely(pm, b, d, k)
    || (wished(a.id, d) ? 1 : 0) - (wished(b.id, d) ? 1 : 0)
    || runOfK(pm, a.id, d, k) - runOfK(pm, b.id, d, k)
    || kCntOf(pm, a.id, k) - kCntOf(pm, b.id, k)
    || (effNorm(b) - hrs0(pm, b)) - (effNorm(a) - hrs0(pm, a))
  )[0];
  const hrs0 = (pm, s) => {
    let h = 0;
    for (let x = 1; x <= DAYS; x++) { const q = shiftOf(pm[s.id] && pm[s.id][x]); if (q) h += len(q); }
    return h;
  };

  const repair = (pm) => {
    let moved = 0;
    for (let sweep = 0; sweep < repairSweeps; sweep++) {
      for (let d = 1; d <= DAYS; d++) {
        for (const sl of daySlots(pm, d)) {
          // Прямой кандидат мог освободиться после прошлых перестановок
          let s = pickFair(pm, staff.filter(x => canAssign(x) && x.pos === sl.pos && canPlace(pm, x, d, sl.k)), d, sl.k);
          let kFill = sl.k;
          if (!s && sl.flex) {
            // v227 (Доп. 553): только те, кого можно ставить (onlyIds), и смены по убыванию длины, как в жадном проходе.
            // Раньше здесь не было ни того ни другого: первым шло «Утро» из списка, и при «Заполнить: менеджер» утро
            // получали все остальные должности.
            for (const alt of auto.filter(x => x.k !== sl.k && usableOn(d, x)).sort((a, b) => len(b) - len(a))) {
              s = pickFair(pm, staff.filter(x => canAssign(x) && x.pos === sl.pos && canPlace(pm, x, d, alt.k)), d, alt.k);
              if (s) { kFill = alt.k; break; }
            }
          }
          if (s) { pm[s.id][d] = kFill; moved++; continue; }
          if (onlyIds) continue;   // при вливании новенького чужое не двигаем
          // Шаг Б — ротация внутри дня: y уже работает в d, но на другой
          // смене; переключаем его на недостающую, а его смену отдаём
          // свободному коллеге, которому она подходит (классика: универсалу
          // досталась вечерняя, а «только с 15:00» остался без утренней).
          let rotated = false;
          for (const y of staff) {
            if (y.pos !== sl.pos) continue;
            const k2 = pm[y.id][d];
            const q2 = k2 && shiftOf(k2);
            if (!q2 || q2.extra || k2 === sl.k || isLocked(y.id, d)) continue;
            pm[y.id][d] = "";
            if (canPlace(pm, y, d, sl.k)) {
              const z = staff.find(w => w.id !== y.id && w.pos === sl.pos && canPlace(pm, w, d, k2));
              if (z) { pm[y.id][d] = sl.k; pm[z.id][d] = k2; moved++; rotated = true; break; }
            }
            pm[y.id][d] = k2;
          }
          if (rotated) continue;
          // Перестановка: у кого-то из позиции снимаем смену в соседнем дне
          // (отдав её свободному коллеге) — и он проходит в день недобора.
          outer:
          for (const x of staff) {
            if (x.pos !== sl.pos || pm[x.id][d] || onVac(x, d) || isDayOff(x, d) || !inCycle(x, d)) continue;
            for (let d2 = Math.max(freezeBefore || 1, Math.max(1, d - 3)); d2 <= Math.min(DAYS, d + 3); d2++) {
              const k2 = pm[x.id][d2];
              const q2 = k2 && shiftOf(k2);
              if (!q2 || q2.extra || isLocked(x.id, d2)) continue;
              pm[x.id][d2] = "";                            // пробуем снять
              if (canPlace(pm, x, d, sl.k)) {
                const sub = staff.find(y => y.id !== x.id && y.pos === sl.pos && canPlace(pm, y, d2, k2));
                if (sub) {
                  pm[sub.id][d2] = k2;                      // коллега подхватил d2
                  pm[x.id][d] = sl.k;                       // x закрыл дыру
                  moved++;
                  break outer;
                }
              }
              pm[x.id][d2] = k2;                            // не вышло — вернули
            }
          }
          if (pm && daySlots(pm, d).every(z => z.k !== sl.k || z.pos !== sl.pos)) continue;
          // Доп. 249, шаг Г — обмен днями между двумя людьми. Перенос (шаг В)
          // требует свободного коллеги на d2; обмен обходится своими силами:
          // x не может в d (цикл/отдых/неделя), зато может y — отдаём день y,
          // а его смену в d2 забирает x. Обе стороны проверяются canPlace.
          let swapped = false;
          swapOuter:
          for (const y of staff) {
            if (y.pos !== sl.pos || pm[y.id][d] || isLocked(y.id, d)) continue;
            if (onVac(y, d) || isDayOff(y, d) || hardBan(y.id, d)) continue;
            for (let d2 = Math.max(freezeBefore || 1, Math.max(1, d - 4)); d2 <= Math.min(DAYS, d + 4); d2++) {
              if (d2 === d) continue;
              const k2 = pm[y.id][d2]; const q2 = k2 && shiftOf(k2);
              if (!q2 || q2.extra || isLocked(y.id, d2)) continue;
              for (const x of staff) {
                if (x.id === y.id || x.pos !== sl.pos || pm[x.id][d2] || isLocked(x.id, d2)) continue;
                pm[y.id][d2] = "";                            // y освободил свой день
                const okY = canPlace(pm, y, d, sl.k);
                const okX = okY && canPlace(pm, x, d2, k2);
                if (okY && okX) { pm[y.id][d] = sl.k; pm[x.id][d2] = k2; moved++; swapped = true; }
                else pm[y.id][d2] = k2;                       // вернули как было
                if (swapped) break swapOuter;
              }
            }
          }
          if (swapped) continue;
        }
      }
    }
    return moved;
  };

  // ── Счёт расстановки: чем меньше, тем лучше ──
  const score = (pm) => {
    let sc = countShort(pm) * 1000;                          // недоборы — главный грех
    if ((R.normMode || "floor") === "floor") {
      // Раньше штрафовалась ТОЛЬКО недоработка: `Math.max(0, norm - hours)`.
      // Перебор часов не стоил ничего, а раздавать его было выгодно — каждый
      // лишний час кому-то одному уменьшал недобор у другого. Отсюда прод-кейс
      // пилотного заведения: 254 ч при норме 195, и половина полосок в таблице красная.
      // Теперь час переработки дороже часа недоработки: переработка стоит и
      // денег, и людей, а недоработка — только денег. Вес правится в настройках
      // (rules.overWeight), покрытие всё равно важнее: смена ≈ 12 ч × 2.5 = 30
      // против 1000 за одну незакрытую дыру.
      const overW = typeof R.overWeight === "number" ? R.overWeight : 2.5;
      staff.forEach(s => {
        const h = hoursOf(pm, s), n = effNorm(s);
        sc += h < n ? (n - h) : (h - n) * overW;
      });
    }
    // Справедливость пиков. Минимум брался по ВСЕМ, включая отпускников с нулём
    // смен: у человека в отпуске весь месяц peaks = 0, и разброс превращался в
    // «максимум минус ноль» — метрика ничего не мерила. Считаем только тех, кто
    // реально работал, — тем же порогом, что и у справедливости типов смен.
    const peaks = [];
    staff.forEach(s => {
      let p = 0, w = 0;
      for (let d = 1; d <= DAYS; d++) {
        const k = pm[s.id][d]; if (!k) continue;
        const q = shiftOf(k); if (!q || q.extra) continue;
        w++; if (lvlOf(d) === 3) p++;
      }
      if (w >= 4) peaks.push(p);
    });
    if (peaks.length > 1) sc += (Math.max(...peaks) - Math.min(...peaks)) * 0.5;
    // Справедливость типов смен: никто не живёт в вечерах, пока коллеги
    // той же позиции ходят по утрам. Спред поздних смен внутри позиции —
    // мягкий штраф: мультистарт предпочтёт расстановку почестнее.
    // Мерился только САМЫЙ ПОЗДНИЙ тип смены — «никто не живёт в вечерах».
    // Но перекос по утрам ровно так же бьёт по деньгам: утро 6 ч против дня
    // 13 ч. Считаем спред доли по каждому авто-типу внутри позиции.
    if (auto.length > 1) {
      const byPos = {};
      staff.forEach(s => {
        let w = 0; const c = {};
        for (let d = 1; d <= DAYS; d++) {
          const k = pm[s.id][d], q = k && shiftOf(k);
          if (q && !q.extra) { w++; c[k] = (c[k] || 0) + 1; }
        }
        if (w >= 4) (byPos[s.pos] = byPos[s.pos] || []).push({ c, w });
      });
      for (const arr of Object.values(byPos)) {
        if (arr.length < 2) continue;
        auto.forEach(x => {
          const sh = arr.map(o => (o.c[x.k] || 0) / o.w);
          sc += (Math.max(...sh) - Math.min(...sh)) * 3;
        });
      }
    }
    // Серии одинаковых смен: третья подряд и каждая следующая — штраф.
    // Ключ сортировки гасит их при раздаче, счёт добивает на мультистарте.
    let runPen = 0;
    staff.forEach(s => {
      let prev = "", run = 0;
      for (let d = 1; d <= DAYS; d++) {
        const k = pm[s.id][d];
        run = (k && k === prev) ? run + 1 : (k ? 1 : 0);
        prev = k;
        // Основная смена из счёта исключена: подряд идущие полные дни — это
        // нормальный рабочий ритм, а не несправедливость.
        if (run >= 3 && k !== baseK) runPen += run - 2;
      }
    });
    sc += runPen * 4;
    // v220 (Доп. 546): новичок один — дороже нарушенного пожелания, дешевле дыры
    if (ruleOn(R, "newbieAlone") && staff.some(s => s.newbie)) {
      for (let d = 1; d <= DAYS; d++) sc += aloneOn(d, { staff, plan: pm, shiftOf }).length * 60;
    }
    // пиковые дни поровну внутри должности: у каждого — доля пиковых смен должности по числу его смен
    if (ruleOn(R, "peakFair")) {
      const byP = {};
      staff.forEach(s => {
        let w = 0, p = 0;
        for (let d = 1; d <= DAYS; d++) { const q = shiftOf(pm[s.id][d]); if (q && !q.extra) { w++; if (lvlOf(d) === 3) p++; } }
        if (w >= 4) (byP[s.pos] = byP[s.pos] || []).push({ w, p });
      });
      Object.values(byP).forEach(arr => {
        if (arr.length < 2) return;
        const W = arr.reduce((a, x) => a + x.w, 0), P = arr.reduce((a, x) => a + x.p, 0);
        if (!P) return;
        const dev = arr.map(x => x.p - P * x.w / W);
        sc += (Math.max(...dev) - Math.min(...dev)) * 4;
      });
    }
    // выходные парами: каждый выходной одним днём между сменами — штраф
    if (ruleOn(R, "pairOff")) {
      staff.forEach(s => {
        for (let d = 2; d < DAYS; d++) if (!pm[s.id][d] && pm[s.id][d - 1] && pm[s.id][d + 1] && !onVac(s, d) && lvlOf(d) !== 0) sc += 4;
      });
    }
    // Нарушенные пожелания: заметный, но не решающий штраф — мультистарт
    // предпочтёт расстановку, где просьбы о выходных уважены.
    staff.forEach(s => {
      (wishes[s.id] || []).forEach(d => {
        const q = shiftOf(pm[s.id]?.[d]);
        if (q && !q.extra) sc += 40;
      });
    });
    return sc;
  };

  let best = null, bestScore = Infinity;
  // Посев. Раньше брался Date.now(): каждое нажатие «Заполнить» давало другой
  // график, и менеджер, нажав дважды, видел разные расстановки — машина
  // выглядела бросающей кости. Теперь посев приходит снаружи (из месяца), и
  // один и тот же месяц с теми же настройками даёт один и тот же результат.
  // Другой вариант запрашивается явно — кнопкой «Перемешать».
  const baseSeed = ((seed == null ? (Date.now() & 0xffff) : (seed >>> 0)) || 1) | 0;
  for (let r = 0; r < restarts; r++) {
    const pm = runOnce(mulberry32(baseSeed + r * 7919));
    repair(pm);
    const sc = score(pm);
    if (sc < bestScore) { bestScore = sc; best = pm; }
    if (bestScore < 1) break;                                // идеал найден — дальше незачем
  }
  return { plan: best, shortage: countShort(best), canPlace, whyNot, daySlots, staffOf: () => staff };
}
