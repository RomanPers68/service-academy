// lib/auto-look.js — v249 (Доп. 575): стиль по расписанию — на смене один, вне смены другой.
// Владелец выбрал из предложенного: «Авто по смене. Не только «как на телефоне», а своё расписание. Например, на смене
// светлая тема и крупный текст, после 22:00 «Ночь»» — «Запускай 😉».
// Два стиля (готовые или свои): «на смене» и «вне смены». Когда переключать:
// • «По графику» — по своей смене из графика: с получаса до начала (LEAD_MIN) до конца. Выходной — весь день «вне
//   смены». Графика на этот месяц на телефоне нет — пока по времени.
// • «По времени» — с from до to каждый день (to раньше from — через полночь).
// Приложение (App.jsx) ставит стиль при запуске и раз в полминуты смотрит, не пора ли сменить. Ставит только на стыке:
// поменял что-то руками посреди смены — до её конца не тронет. Цвет посреди работы не меняет (это перезапуск): он
// встанет при следующем запуске. Поменял расписание во «Внешнем виде» — ставит сразу.
// Хранится в телефоне (sa_auto_look) и в профиле (lib/look-sync.js); что ставили в последний раз (sa_auto_last) —
// только в телефоне. Чистые функции — тесты в Node.

export const AUTO_KEY = "sa_auto_look";
export const AUTO_LAST_KEY = "sa_auto_last";
export const AUTO_EVENT = "sa:auto-look";
export const AUTO_MODES = ["shift", "time"];
export const AUTO_DEFAULT = { on: false, mode: "shift", work: "read", rest: "night", from: "09:00", to: "22:00" };
export const LEAD_MIN = 30;   // «на смене» — с получаса до начала
const MIN = 60000;

const read = (k) => { try { return typeof localStorage !== "undefined" ? localStorage.getItem(k) : null; } catch (e) { return null; } };
const okKey = (v) => typeof v === "string" && /^(my:)?[a-z0-9]{1,16}$/.test(v);
/** «09:30» → 570 минут; не время — null. */
export const hm = (s) => { const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(s || ""); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
/** 570 → «09:30». */
export const hmOf = (min) => String(Math.floor(min / 60) % 24).padStart(2, "0") + ":" + String(min % 60).padStart(2, "0");

/** Настройки: проверенные, чего нет — по умолчанию. */
export function autoCfg(get = read) {
  let r = null;
  try { r = JSON.parse(get(AUTO_KEY) || "null"); } catch (e) { r = null; }
  if (!r || typeof r !== "object" || Array.isArray(r)) r = {};
  const from = hm(r.from) != null ? r.from : AUTO_DEFAULT.from;
  const to = hm(r.to) != null && r.to !== from ? r.to : from === AUTO_DEFAULT.to ? AUTO_DEFAULT.from : AUTO_DEFAULT.to;
  return {
    on: r.on === true,
    mode: AUTO_MODES.includes(r.mode) ? r.mode : AUTO_DEFAULT.mode,
    work: okKey(r.work) ? r.work : AUTO_DEFAULT.work,
    rest: okKey(r.rest) ? r.rest : AUTO_DEFAULT.rest,
    from, to,
  };
}

/** Записать (выключено и всё по умолчанию — ключ убирается) и сказать App: он поставит стиль сразу. */
export function setAutoCfg(cfg) {
  const c = autoCfg(() => JSON.stringify(cfg || {}));
  const plain = !c.on && Object.keys(AUTO_DEFAULT).every((k) => c[k] === AUTO_DEFAULT[k]);
  try { if (plain) localStorage.removeItem(AUTO_KEY); else localStorage.setItem(AUTO_KEY, JSON.stringify(c)); } catch (e) {}
  try { if (typeof window !== "undefined" && window.dispatchEvent) window.dispatchEvent(new Event(AUTO_EVENT)); } catch (e) {}
  return c;
}

/** Что ставили в последний раз: { inst, key, pal } или null. inst — какой отрезок («work@…», «rest@…»), pal — цвет
 *  тоже встал (false — ждёт запуска). */
export function autoLast(get = read) {
  try { const o = JSON.parse(get(AUTO_LAST_KEY) || "null"); return o && typeof o.inst === "string" && okKey(o.key) ? o : null; } catch (e) { return null; }
}
export function writeAutoLast(o) { try { if (o) localStorage.setItem(AUTO_LAST_KEY, JSON.stringify(o)); else localStorage.removeItem(AUTO_LAST_KEY); } catch (e) {} }

const dayAt = (now, k) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + k);
function merge(spans) {
  const s = spans.slice().sort((x, y) => x.a - y.a), out = [];
  for (const x of s) { const l = out[out.length - 1]; if (l && x.a <= l.b) l.b = Math.max(l.b, x.b); else out.push({ a: x.a, b: x.b }); }
  return out;
}

/** Отрезки «на смене» около now, в мс по возрастанию. by: "shift" — по графику, "time" — по времени, "time-fallback" —
 *  хотели по графику, но графика на этот месяц нет. shiftOf(date) — смена в этот день (lib/streak.js myShiftOn):
 *  { off, from, to } в часах или null — графика нет. */
export function workSpans(cfg, now, shiftOf = null) {
  if (cfg.mode === "shift" && shiftOf) {
    let today = null;
    try { today = shiftOf(dayAt(now, 0)); } catch (e) { today = null; }
    if (today) {
      const spans = [];
      for (let k = -7; k <= 7; k++) {
        let sh = null;
        try { sh = k === 0 ? today : shiftOf(dayAt(now, k)); } catch (e) { sh = null; }
        if (!sh || sh.off || typeof sh.from !== "number" || typeof sh.to !== "number") continue;
        const d = dayAt(now, k);
        const a = new Date(d.getFullYear(), d.getMonth(), d.getDate(), sh.from).getTime() - LEAD_MIN * MIN;
        const b = new Date(d.getFullYear(), d.getMonth(), d.getDate(), sh.to > sh.from ? sh.to : sh.to + 24).getTime();   // конец после полуночи
        spans.push({ a, b });
      }
      return { by: "shift", spans: merge(spans) };
    }
  }
  const F = hm(cfg.from), T = hm(cfg.to), spans = [];
  for (let k = -1; k <= 1; k++) {
    const d = dayAt(now, k);
    spans.push({ a: new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, F).getTime(), b: new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, T > F ? T : T + 1440).getTime() });
  }
  return { by: cfg.mode === "shift" ? "time-fallback" : "time", spans: merge(spans) };
}

/** Какой отрезок сейчас: { slot: "work" | "rest", since, until, by } — since/until в мс или null (не видно). */
export function slotAt(cfg, now, shiftOf = null) {
  const t = now.getTime(), { by, spans } = workSpans(cfg, now, shiftOf);
  const cur = spans.find((s) => t >= s.a && t < s.b);
  if (cur) return { slot: "work", since: cur.a, until: cur.b, by };
  const prev = spans.filter((s) => s.b <= t).pop(), next = spans.find((s) => s.a > t);
  return { slot: "rest", since: prev ? prev.b : null, until: next ? next.a : null, by };
}

/** Что делать сейчас. null — ничего; иначе { key, inst, slot, until, by, palOnly }. Ставим только на новом отрезке или
 *  с другим стилем; force — человек поменял расписание (ставим и на том же). boot — запуск: если в прошлый раз цвет
 *  ждал запуска (pal: false), он встаёт сейчас (palOnly). */
export function autoDecide(cfg, now, shiftOf, last, { force = false, boot = false } = {}) {
  if (!cfg || !cfg.on) return null;
  const s = slotAt(cfg, now, shiftOf);
  const key = s.slot === "work" ? cfg.work : cfg.rest;
  const inst = s.slot + "@" + (s.since == null ? "none" : s.since);
  const same = !!last && last.inst === inst && last.key === key;
  if (same && !force) return boot && last.pal === false ? { key, inst, slot: s.slot, until: s.until, by: s.by, palOnly: true } : null;
  return { key, inst, slot: s.slot, until: s.until, by: s.by, palOnly: false };
}

/** Когда словами: сегодня — «20:00», завтра — «завтра в 11:30», дальше — «05.12 в 11:30». */
export function whenOf(ms, now) {
  const d = new Date(ms), hhmm = String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
  const day = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const k = Math.round((day(d) - day(now)) / 864e5);
  if (k === 0) return hhmm;
  if (k === 1) return "завтра в " + hhmm;
  return String(d.getDate()).padStart(2, "0") + "." + String(d.getMonth() + 1).padStart(2, "0") + " в " + hhmm;
}

/** Строка состояния для «Внешнего вида»: «Сейчас «Для чтения»: на смене до 20:00, потом «Ночь».» names — имена стилей. */
export function autoStatus(cfg, now, shiftOf, names) {
  const s = slotAt(cfg, now, shiftOf);
  const nw = names(cfg.work) || "?", nr = names(cfg.rest) || "?";
  const byShift = s.by === "shift";
  if (s.slot === "work") {
    return "Сейчас «" + nw + "»" + (byShift ? ": на смене" : "") + (s.until ? " до " + whenOf(s.until, now) : "") + ", потом «" + nr + "».";
  }
  if (s.until) return byShift ? "Сейчас «" + nr + "». На смене, с " + whenOf(s.until, now) + ", будет «" + nw + "»."
    : "Сейчас «" + nr + "» до " + whenOf(s.until, now) + ", потом «" + nw + "».";
  return "Сейчас «" + nr + "»." + (byShift ? " Смен в графике впереди пока нет." : "");
}
