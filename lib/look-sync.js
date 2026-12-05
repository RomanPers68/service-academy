// lib/look-sync.js — v244 (Доп. 570): «Внешний вид» — в профиле, а не только в телефоне.
// Владелец (04.12) из восьми идей выбрал все («По классике, все 8»); вторая: настройки живут только в одном телефоне —
// новый телефон или переустановка Telegram, и всё слетает. Теперь вид хранится в профиле и переходит вместе с человеком.
//
// Как работает. Всё, что выбирают во «Внешнем виде», лежит в памяти телефона под своими ключами (LOOK_KEYS). Снимок —
// эти ключи и значения без «как было» (пустой снимок — вид по умолчанию). Снимок уходит на сервер (этап 83: look_get,
// look_set) с временем изменения; побеждает более позднее.
// • Запуск (вошёл человек): сверка. На сервере новее — берём себе: вид меняется сразу, цвет — перезапуском (раз).
//   У телефона новее — отправляем. Телефон ещё не сверялся (новый или только обновился) — берёт серверное, а если
//   сервер пуст — отправляет своё (если оно не «как было»). Другой человек на этом телефоне — так же, но вид прежнего
//   ему не отправляем: на сервере у него пусто — пусть пусто.
// • Поменяли что-то — через пару секунд отправляем. Нет сети — когда появится, при возврате в приложение или при
//   следующем запуске.
// • Вернулись в приложение после перерыва — сверяемся снова: могли поменять на другом телефоне. Посреди работы цвет не
//   меняем (это перезапуск): встанет при следующем запуске.
// Без этапа 83 на сервере — молча как раньше: только телефон. Чистые функции (снимок, план сверки) проверяют тесты в Node.
import { rpc as sbRpc, saToken, rpcMissing } from "./supabase.js";
import { setTextSize, TEXT_EVENT } from "./textsize.js";
import { setBackdrop, setLightBackdrop, BG_EVENT } from "./backdrop.js";
import { setWall, WALL_EVENT } from "./wallpaper.js";
import { setCalm, CALM_EVENT } from "./motion.js";
import { setHomeLook, setCorners, setDensity, LOOK_EVENT, SHAPE_EVENT } from "./home-look.js";
import { BLOCKS_EVENT } from "./home-blocks.js";
import { MY_EVENT } from "./my-styles.js";
import { setFont, FONT_EVENT } from "./typeface.js";              // v248 (Доп. 574): шрифт
import { setContrast, CONTRAST_EVENT } from "./contrast.js";    // v248: контраст
import { BASE_EVENT } from "./appearance.js";                    // v248: основа стиля
import { TOOLS_EVENT } from "./home-tools.js";                    // v249: инструменты капсулы
import { AUTO_EVENT } from "./auto-look.js";                       // v249: стиль по расписанию
import { setDetails, DETAILS_EVENT } from "./details.js";           // v265 (Доп. 591): детали вида
import { paletteNow, paletteOf, paletteChoice, samePalette } from "./palette.js";
import { smoothly } from "./smooth.js";
import { lookDefault, writeDefault, appliedDefault, writeApplied, mergeDefault, cleanDef, DEF_EVENT } from "./look-default.js";   // v259: стиль для всех

export const LOOK_KEYS = ["sa_a11y", "sa_theme_auto", "sa_text", "sa_palette", "sa_palette_custom", "sa_bg", "sa_home_look",
  "sa_corners", "sa_density", "sa_calm", "sa_home_blocks", "sa_my_styles", "sa_bg_light", "sa_wall",   // v246: фон светлой, картинка (своё фото — нет)
  "sa_font", "sa_contrast", "sa_style_base",   // v248: шрифт, контраст и основа (последний выбранный стиль)
  "sa_home_tools", "sa_auto_look",   // v249: инструменты капсулы главной и стиль по расписанию (что ставили — только в телефоне)
  "sa_details"];   // v265: детали вида
// значения «как было»: в снимок не идут (нет ключа — то же самое). Цвет — без такого: «Золото», выбранное руками, —
// выбор поверх цвета заведения
const PLAIN = { sa_a11y: "0", sa_theme_auto: "0", sa_text: "normal", sa_bg: "warm", sa_home_look: "lens", sa_corners: "soft", sa_density: "airy", sa_calm: "0",
  sa_bg_light: "cream", sa_wall: "none", sa_font: "serif", sa_contrast: "normal", sa_details: "auto" };
export const SYNC_KEY = "sa_look_sync";     // память сверки: { who, at, snap, dirty, changed }
export const TOUCH_EVENT = "sa:look-touch"; // App: тема поменялась (её события нет — она в состоянии App)
const RELOAD_KEY = "sa_look_reload";        // перезапуск из-за цвета уже был в этот раз
export const LOOK_TOAST_KEY = "sa_look_toast";  // надпись после перезапуска (App.jsx): «Стиль «…»», «Вид из профиля»
const VAL_MAX = 4000;
export const PUSH_DELAY = 2500, POLL_MS = 15000, PULL_GAP = 60000, BOOT_WINDOW = 15000;

const rd = (s, k) => { try { return s ? s.getItem(k) : null; } catch (e) { return null; } };
const ls = () => (typeof localStorage !== "undefined" ? localStorage : null);

/** Снимок вида: ключ → значение, без «как было». В «Авто» тема — от телефона, её нет; свой цвет — только когда выбран. */
export function lookSnap(s = ls()) {
  const out = {};
  if (!s) return out;
  const auto = rd(s, "sa_theme_auto") === "1", custom = rd(s, "sa_palette") === "custom";
  const ap = appliedDefault(s);   // v259: пришедшее из закреплённого «для всех» — не выбор человека
  for (const k of LOOK_KEYS) {
    const v = rd(s, k);
    if (v == null || v === "" || PLAIN[k] === v || v.length > VAL_MAX) continue;
    if (ap[k] != null && ap[k] === v) continue;
    if ((k === "sa_a11y" && auto) || (k === "sa_palette_custom" && !custom)) continue;
    out[k] = v;
  }
  return out;
}

/** Снимок с сервера: только известные ключи-строки, по тем же правилам. */
export function cleanSnap(d) {
  const out = {};
  if (!d || typeof d !== "object" || Array.isArray(d)) return out;
  for (const k of LOOK_KEYS) { const v = d[k]; if (typeof v === "string" && v && v.length <= VAL_MAX && PLAIN[k] !== v) out[k] = v; }
  if (out.sa_theme_auto === "1") delete out.sa_a11y;
  if (out.sa_palette !== "custom") delete out.sa_palette_custom;
  return out;
}

export function sameSnap(a, b) {
  const ka = Object.keys(a || {}).sort(), kb = Object.keys(b || {}).sort();
  return ka.join("|") === kb.join("|") && ka.every((k) => a[k] === b[k]);
}

/** Что делать при сверке. st — память сверки или null, who — кто вошёл, local — снимок телефона, srv — ответ look_get
 *  ({ ok, data, at }; data: null — на сервере пусто). Ответ: "pull" — взять серверное, "push" — отправить своё,
 *  "keep" — совпадает (или отправлять нечего): только записать сверку, "none" — ничего. */
export function syncPlan(st, who, local, srv) {
  const has = !!(srv && srv.data && typeof srv.data === "object" && !Array.isArray(srv.data));
  const remote = has ? cleanSnap(srv.data) : null;
  const n = Object.keys(local || {}).length;
  if (!st || st.who !== who) {
    if (has) return sameSnap(remote, local) ? "keep" : "pull";
    return !st && n ? "push" : "keep";   // свой телефон после обновления — своё на сервер; другой человек — нет
  }
  const changed = !!st.dirty || !sameSnap(local, st.snap || {});
  if (!has) return changed || n ? "push" : "none";
  if (sameSnap(remote, local)) return "keep";
  if (!changed) return "pull";
  const at = Number(srv.at) || 0;
  if (!(at > (Number(st.at) || 0))) return "push";   // сервер не менялся после нашей сверки
  return at > (Number(st.changed) || 0) ? "pull" : "push";   // поменяли и тут, и там: более позднее
}

export function readSync(s = ls()) {
  try { const o = JSON.parse(rd(s, SYNC_KEY) || "null"); return o && typeof o === "object" && typeof o.who === "string" ? o : null; } catch (e) { return null; }
}
function writeSync(o, s = ls()) { try { if (s) s.setItem(SYNC_KEY, JSON.stringify(o)); } catch (e) {} }

/** Вид поменяли так, что приложение сейчас перезапустится (цвет): отметить, что изменение — здесь и сейчас. */
export function markLookDirty(now = Date.now(), s = ls()) {
  const st = readSync(s);
  if (st) writeSync({ ...st, dirty: true, changed: now }, s);
}

/** Цвет из памяти телефона (что будет после перезапуска) отличается от того, что сейчас? */
const paletteMoved = () => { try { return !samePalette(paletteNow(), paletteOf(paletteChoice())); } catch (e) { return false; } };

/** Положить снимок в память телефона (сразу, без отрисовки) и показать (кроме цвета): модули перечитывают и говорят
 *  экранам. Тема — через onTheme({ auto, light }), только если сменилась. show — обёртка показа (плавная смена). */
export function putSnap(data, { s = ls(), onTheme = null, show = (f) => f() } = {}) {
  if (!s) return;
  const was = { auto: rd(s, "sa_theme_auto") === "1", light: rd(s, "sa_a11y") === "1" };
  for (const k of LOOK_KEYS) {
    if (k === "sa_a11y" && data.sa_theme_auto === "1") continue;            // «Авто» — тема от телефона
    if (k === "sa_palette_custom" && data.sa_palette !== "custom") continue; // свой цвет, если не выбран, — как был
    const v = data[k] != null ? data[k] : PLAIN[k] != null ? PLAIN[k] : null;
    try { if (v == null) s.removeItem(k); else s.setItem(k, v); } catch (e) {}
  }
  const to = { auto: data.sa_theme_auto === "1", light: data.sa_a11y === "1" };
  show(() => {
    setTextSize(data.sa_text || "normal");
    setBackdrop(data.sa_bg || "warm");
    setCalm(data.sa_calm === "1");
    setHomeLook(data.sa_home_look || "lens");
    setCorners(data.sa_corners || "soft");
    setDensity(data.sa_density || "airy");
    setLightBackdrop(data.sa_bg_light || "cream");   // v246
    setWall(data.sa_wall || "none");
    setFont(data.sa_font || "serif");             // v248
    setContrast(data.sa_contrast || "normal");
    setDetails(data.sa_details || "auto");          // v265
    try { if (typeof window !== "undefined") { window.dispatchEvent(new Event(BLOCKS_EVENT)); window.dispatchEvent(new Event(MY_EVENT)); window.dispatchEvent(new Event(BASE_EVENT)); window.dispatchEvent(new Event(TOOLS_EVENT)); } } catch (e) {}
    if (onTheme && (to.auto !== was.auto || (!to.auto && to.light !== was.light))) onTheme(to);
  });
}

/** v259: положить выбранное человеком поверх закреплённого «для всех» (lib/look-default.js) и запомнить, что из
 *  памяти телефона — от закреплённого. Те же параметры, что у putSnap. */
export function putOverDefault(own, def, opts = {}) {
  const s = opts.s || ls();
  const { data, applied } = mergeDefault(def, own);
  putSnap(data, { ...opts, s });
  writeApplied(applied, s);
}

/** Сверка на этом телефоне: запускает App, когда известен человек. Ответ — остановка (выход, другой человек). */
export function startLookSync({ who, onTheme = null, rpc = sbRpc, token = saToken, s = ls(), win = typeof window !== "undefined" ? window : null,
  ss = typeof sessionStorage !== "undefined" ? sessionStorage : null, now = () => Date.now(), reload = () => { try { location.reload(); } catch (e) {} } } = {}) {
  if (!who || !s) return () => {};
  let off = false, defOff = false, busy = false, stopped = false, pushT = 0, lastPull = 0, lastTry = 0;
  let seen = lookSnap(s);
  const t0 = now();
  const st = () => readSync(s);
  const save = (o) => writeSync(o, s);

  // вид в памяти телефона сменился (событием или замеченный опросом): отметить и отправить чуть позже
  const watch = () => {
    if (off || stopped) return;
    const cur = lookSnap(s);
    if (sameSnap(cur, seen)) return;
    seen = cur;
    const o = st();
    if (!o || o.who !== who) return;   // ещё не сверялись — сверка сама решит
    save({ ...o, dirty: !sameSnap(cur, o.snap || {}), changed: now() });
    later();
  };
  const later = () => { if (win) { win.clearTimeout(pushT); pushT = win.setTimeout(() => { push(); }, PUSH_DELAY); } };

  const showOf = (boot) => (boot ? (f) => f() : (f) => { try { smoothly(f); } catch (e) { f(); } });
  // цвет сменился сразу после запуска — перезапуск (раз за сеанс); посреди работы — со следующего запуска
  const restartFor = (before, boot, toast) => {
    if (!before && paletteMoved() && boot && now() - t0 < BOOT_WINDOW) {
      let again = false; try { again = !!(ss && ss.getItem(RELOAD_KEY)); } catch (e) {}
      if (!again) { try { if (ss) { ss.setItem(RELOAD_KEY, "1"); ss.setItem(LOOK_TOAST_KEY, toast); } } catch (e) {} reload(); }
    }
  };
  const apply = (data, at, boot) => {
    const before = paletteMoved();
    // в память — сразу (снимок ниже уже новый), показ — плавно; при запуске — без перехода; v259: поверх закреплённого
    putOverDefault(data, lookDefault(s), { s, onTheme, show: showOf(boot) });
    seen = lookSnap(s);
    save({ who, at: Number(at) || now(), snap: seen, dirty: false, changed: 0 });
    restartFor(before, boot, "Вид из профиля");
  };
  // v259: закреплённое «для всех» — раньше своего: сменилось — кладём его под выбранное человеком
  const pullDefault = async (boot) => {
    if (defOff || stopped) return;
    let res = null;
    try { res = await rpc("look_default_get", { p_token: token() }); } catch (e) { return; }
    if (stopped) return;
    if (rpcMissing(res)) { defOff = true; return; }
    if (!res || res.ok !== true) return;
    const next = cleanDef(res.data);
    if (sameSnap(next, lookDefault(s))) return;
    const own = lookSnap(s), before = paletteMoved();
    writeDefault(next, res.at, s);
    putOverDefault(own, next, { s, onTheme, show: showOf(boot) });
    seen = lookSnap(s);
    try { if (win) win.dispatchEvent(new Event(DEF_EVENT)); } catch (e) {}
    restartFor(before, boot, "Стиль для всех");
  };

  const push = async () => {
    if (off || stopped || busy) return;
    const o = st();
    const snap = lookSnap(s);
    if (o && o.who === who && !o.dirty && sameSnap(snap, o.snap || {})) return;
    busy = true; lastTry = now();
    try {
      const at = o && o.who === who && o.changed ? o.changed : now();
      const res = await rpc("look_set", { p_token: token(), p_data: snap, p_at: at });
      if (stopped) return;
      if (rpcMissing(res)) { off = true; return; }
      if (!res || res.ok !== true) { if (res && (res.error === "auth" || res.error === "bad_request")) off = true; return; }
      if (res.kept) { apply(cleanSnap(res.data), res.at, false); return; }
      const cur = lookSnap(s);
      save({ who, at: Number(res.at) || at, snap, dirty: !sameSnap(cur, snap), changed: sameSnap(cur, snap) ? 0 : now() });
      if (!sameSnap(cur, snap)) later();
    } catch (e) { /* нет сети — позже */ } finally { busy = false; }
  };

  const check = async (boot) => {
    if (stopped || busy) return;
    busy = true;
    try { await pullDefault(boot); } catch (e) {}
    if (off || stopped) { busy = false; return; }
    let plan = null, res = null;
    try {
      res = await rpc("look_get", { p_token: token() });
      if (stopped) return;
      if (rpcMissing(res)) { off = true; return; }
      if (!res || res.ok !== true) { if (res && res.error === "auth") off = true; return; }
      lastPull = now();
      watch();
      const local = lookSnap(s);
      plan = syncPlan(st(), who, local, res);
      if (plan === "pull") apply(cleanSnap(res.data), res.at, boot);
      else if (plan === "keep") { seen = local; save({ who, at: res.data ? Number(res.at) || 0 : 0, snap: local, dirty: false, changed: 0 }); }
      if (boot && !paletteMoved()) { try { if (ss) ss.removeItem(RELOAD_KEY); } catch (e) {} }
    } catch (e) { /* нет сети — позже */ } finally { busy = false; }
    if (plan === "push") push();
  };

  const evs = [TEXT_EVENT, BG_EVENT, CALM_EVENT, LOOK_EVENT, SHAPE_EVENT, BLOCKS_EVENT, MY_EVENT, TOUCH_EVENT, WALL_EVENT, FONT_EVENT, CONTRAST_EVENT, BASE_EVENT, TOOLS_EVENT, AUTO_EVENT];   // v248: и шрифт с контрастом, основа; v249: инструменты, расписание
  evs.push(DETAILS_EVENT);   // v265 (Доп. 591): и детали вида
  const onEv = () => { if (win) win.setTimeout(watch, 0); };
  const onVis = () => {
    try {
      if (win.document.visibilityState === "hidden") { const o = st(); if (o && o.who === who && o.dirty) push(); }
      else if (now() - lastPull > PULL_GAP) check(false);
    } catch (e) {}
  };
  const onOnline = () => { const o = st(); if (o && o.who === who && o.dirty) push(); };
  let poll = 0;
  if (win) {
    evs.forEach((e) => win.addEventListener(e, onEv));
    try { win.document.addEventListener("visibilitychange", onVis); } catch (e) {}
    win.addEventListener("online", onOnline);
    poll = win.setInterval(() => {
      watch();
      const o = st();
      if (o && o.who === who && o.dirty && !busy && now() - lastTry > PULL_GAP) push();
    }, POLL_MS);
  }
  check(true);
  return () => {
    stopped = true;
    if (!win) return;
    win.clearTimeout(pushT); win.clearInterval(poll);
    evs.forEach((e) => win.removeEventListener(e, onEv));
    try { win.document.removeEventListener("visibilitychange", onVis); } catch (e) {}
    win.removeEventListener("online", onOnline);
  };
}
