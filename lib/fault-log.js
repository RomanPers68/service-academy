// lib/fault-log.js — v228 (Доп. 554): журнал сбоев с телефонов.
//
// Владелец согласился на предложение: «Журнал сбоев с телефонов. Приложение само записывает, что пошло не так: видео не
// запустилось, фото не загрузилось, экран выдал ошибку. Тебе — короткий список». Повод — ролик-знакомство на iPhone
// (v226): причину искали вслепую по записи экрана.
//
// Что пишем (kind): screen — экран упал (ErrorBoundary), js — необработанная ошибка, video — ролик не пошёл или завис,
// photo — картинка не загрузилась, net — запрос к базе оборвался или отвалился по тайм-ауту, server — база вернула ошибку.
// Одинаковые сбои за 10 минут склеиваются в один со счётчиком. Очередь лежит в телефоне (не больше 40 записей) и уходит
// на сервер пачками по 10 (fault_log_add, этап 79): через 5 с после сбоя, при сворачивании и при появлении сети. Нет этапа
// на сервере — копим и не спрашиваем до перезапуска. Без сети ошибки сети не пишем: это не сбой приложения.
// Личного не пишем: только что сломалось, где (экран, адрес файла), телефон и версия сборки.

export const FAULT_KEY = "sa_faults_q";
export const FAULT_MAX = 40, FAULT_BATCH = 10, FAULT_SAME_MS = 10 * 60 * 1000, FAULT_FLUSH_MS = 5000;
export const FAULT_KINDS = ["screen", "js", "video", "photo", "net", "server"];
/* global __SA_COMMIT__ */
export const FAULT_BUILD = (() => { try { return typeof __SA_COMMIT__ !== "undefined" && __SA_COMMIT__ ? String(__SA_COMMIT__).slice(0, 7) : ""; } catch (e) { return ""; } })();

const clip = (s, n) => String(s == null ? "" : s).replace(/\s+/g, " ").trim().slice(0, n);
const store = () => { try { return typeof localStorage !== "undefined" ? localStorage : null; } catch (e) { return null; } };
export const readFaults = () => { try { const v = JSON.parse((store() && store().getItem(FAULT_KEY)) || "[]"); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
const writeFaults = (q) => { try { const s = store(); if (s) s.setItem(FAULT_KEY, JSON.stringify(q.slice(-FAULT_MAX))); } catch (e) {} };

/** Телефон коротко: «iPhone · iOS 18.2 · ярлык», «Android 14 · Chrome», «Telegram · iPhone». */
export function deviceLabel(ua = (typeof navigator !== "undefined" && navigator.userAgent) || "", standalone = null) {
  const u = String(ua);
  const ios = /iPhone|iPad|iPod/.test(u), and = /Android/.test(u);
  const osv = ios ? (/OS (\d+)[_.](\d+)/.exec(u) || []).slice(1, 3).join(".") : and ? ((/Android (\d+(?:\.\d+)?)/.exec(u) || [])[1] || "") : "";
  const dev = ios ? (/iPad/.test(u) ? "iPad" : "iPhone") : and ? "Android" : /Mac OS X/.test(u) ? "Mac" : /Windows/.test(u) ? "Windows" : "компьютер";
  let sa = standalone;
  if (sa === null) { try { sa = !!((typeof window !== "undefined" && window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || (typeof navigator !== "undefined" && navigator.standalone)); } catch (e) { sa = false; } }
  let tg = false; try { tg = !!(typeof window !== "undefined" && window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initData); } catch (e) {}
  const where = tg ? "Telegram" : sa ? "ярлык" : /CriOS|Chrome\//.test(u) && !/Edg/.test(u) ? "Chrome" : /Safari\//.test(u) ? "Safari" : "браузер";
  return [dev + (osv ? (ios ? " · iOS " : and ? " " : " ") + osv : ""), where].join(" · ");
}

let _send = null, _off = false, _timer = null, _busy = false;

// v231 (Доп. 557): приложение свернули — iOS обрывает начатые запросы и закачки («Load failed»), и при возвращении они
// падают пачкой. Это не сбой приложения: в журнале 01.12 так выглядели почти все записи «Связь». Пока свёрнуто и первые
// FAULT_BG_MS после возвращения обрывы связи, фото, роликов и частей приложения не пишем.
export const FAULT_BG_MS = 4000;
let _shownAt = 0;
export function pageAway(now = Date.now()) {
  try { if (typeof document !== "undefined" && document.visibilityState === "hidden") return true; } catch (e) {}
  return _shownAt > 0 && now - _shownAt >= 0 && now - _shownAt < FAULT_BG_MS;
}
/** Для тестов и для слушателя видимости: страницу только что вернули на экран. */
export const markShown = (now = Date.now()) => { _shownAt = now; };
const AWAY_KINDS = ["net", "photo", "video"];

/**
 * Записать сбой. kind — из FAULT_KINDS, what — что случилось (коротко, по-русски), detail — где: экран, адрес файла,
 * текст ошибки. → запись очереди (или null, если писать нечего).
 */
export function logFault(kind, what, detail = "", now = Date.now()) {
  if (!FAULT_KINDS.includes(kind) || !what) return null;
  if (AWAY_KINDS.includes(kind) && pageAway(now)) return null;   // v231: свернули — обрыв не сбой
  const w = clip(what, 120), dt = clip(detail, 300);
  const q = readFaults();
  const same = q.find((x) => x.kind === kind && x.what === w && x.detail === dt && now - (x.last || x.at) < FAULT_SAME_MS);
  let rec;
  if (same) { same.cnt = (same.cnt || 1) + 1; same.last = now; rec = same; }
  else { rec = { kind, what: w, detail: dt, at: now, last: now, cnt: 1, dev: deviceLabel(), build: FAULT_BUILD }; q.push(rec); }
  writeFaults(q);
  schedule();
  return rec;
}

const schedule = (ms = FAULT_FLUSH_MS) => {
  if (!_send || _off || _timer) return;
  try { _timer = setTimeout(() => { _timer = null; flushFaults(); }, ms); } catch (e) { _timer = null; }
};

/** Отправить очередь пачками. Ответ сервера { ok: true } — пачку убираем; функции нет — копим молча до перезапуска. */
export async function flushFaults() {
  if (!_send || _off || _busy) return 0;
  if (typeof navigator !== "undefined" && navigator.onLine === false) return 0;
  _busy = true;
  let sent = 0;
  try {
    for (let k = 0; k < 4; k++) {
      const q = readFaults(); if (!q.length) break;
      const part = q.slice(0, FAULT_BATCH);
      let r = null; try { r = await _send(part.map(({ kind, what, detail, at, last, cnt, dev, build }) => ({ kind, what, detail, at, last, cnt, dev, build }))); } catch (e) { r = null; }
      if (r && typeof r === "object" && (r.code === "PGRST202" || r.code === "42883")) { _off = true; break; }
      if (!r || r.ok !== true) break;
      const left = readFaults().filter((x) => !part.some((p) => p.at === x.at && p.kind === x.kind && p.what === x.what && p.detail === x.detail));
      writeFaults(left); sent += part.length;
    }
  } finally { _busy = false; }
  return sent;
}

/** Ресурс, который не загрузился (событие error в фазе перехвата): картинка, ролик, скрипт. */
export function resourceFault(ev) {
  const t = ev && ev.target;
  if (!t || t === (typeof window !== "undefined" ? window : null) || !t.tagName) return null;
  const tag = String(t.tagName).toUpperCase();
  const src = clip(t.currentSrc || t.src || t.href || "", 300);
  if (!src || /^(data|blob):/.test(src)) return null;
  try { if (typeof navigator !== "undefined" && navigator.onLine === false) return null; } catch (e) {}   // без сети — не сбой приложения
  if (tag === "IMG") return logFault("photo", "Фото не загрузилось", src);
  if (tag === "VIDEO" || tag === "SOURCE" || tag === "AUDIO") return logFault("video", tag === "AUDIO" ? "Запись не загрузилась" : "Ролик не загрузился", src);
  if (tag === "SCRIPT" || tag === "LINK") return pageAway() ? null : logFault("js", "Часть приложения не загрузилась", src);
  return null;
}

/**
 * Включить журнал: send(items) → Promise<ответ fault_log_add>. Ловим необработанные ошибки, отказы промисов и
 * незагрузившиеся картинки и ролики; отправляем при сворачивании и при появлении сети. Повторный вызов — только новый send.
 */
export function installFaultLog(send) {
  const first = !_send;
  _send = send; _off = false;
  if (!first || typeof window === "undefined") { schedule(1500); return; }
  try {
    window.addEventListener("error", (ev) => {
      if (ev && ev.target && ev.target !== window && ev.target.tagName) { resourceFault(ev); return; }
      const msg = (ev && (ev.message || (ev.error && ev.error.message))) || "";
      if (!msg || /^Script error\.?$/.test(msg) || /ResizeObserver loop/.test(msg)) return;
      logFault("js", "Ошибка в приложении", msg + (ev.filename ? " · " + String(ev.filename).split("/").pop() + ":" + (ev.lineno || 0) : ""));
    }, true);
    window.addEventListener("unhandledrejection", (ev) => {
      const r = ev && ev.reason, msg = (r && (r.message || r.name)) || String(r || "");
      if (!msg || /AbortError|TimeoutError|Failed to fetch|Load failed|NetworkError/i.test(msg)) return;   // сеть пишет net
      logFault("js", "Ошибка в приложении", msg);
    });
    window.addEventListener("online", () => schedule(1000));
    if (typeof document !== "undefined") document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flushFaults(); else markShown(); });
  } catch (e) {}
  schedule(3000);
}

/** Для тестов: забыть отправщик и таймер. */
export const _resetFaultLog = () => { _send = null; _off = false; _busy = false; _shownAt = 0; if (_timer) { try { clearTimeout(_timer); } catch (e) {} } _timer = null; };

// Подписи для списка у владельца
export const FAULT_LABEL = { screen: "Экран", js: "Приложение", video: "Видео", photo: "Фото", net: "Связь", server: "База" };
