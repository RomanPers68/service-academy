// e2e v229 (Доп. 555): уведомления на iPhone. Владелец (30.11): «Мы можем добавить возможность отвечать с шторки
// уведомления? И что бы его можно было просмотреть полностью не заходя в приложение?… когда хостес зовет к столу, мы можем
// добавить в эту шторку кнопку «иду»?». Кнопок и ответа в шторке iPhone веб-приложениям не даёт; что можно — сделано:
// текст целиком и по строкам (этап 80), строка «Нажми, чтобы ответить «Иду»» вместо кнопок (public/sw.js), подсказка в
// окне «Напоминания». Голова — из e2e-v137.mjs (свои Push API, демо-сервер с этапом 48).
// Разделы:
//   IOSNOTE — на iPhone с включёнными уведомлениями в «Напоминания» → «На телефон» — как читать уведомление (зажми — целиком,
//             нажми — ответ или «Иду» сразу на экране); на Android подсказки нет;
//   TEXT    — демо-сервер шлёт уведомление, как этап 80: сообщение в несколько строк — по строкам, вызов к столу — «Ольга
//             зовёт тебя» и «К столу 5» с кнопкой «Иду»;
//   ERR     — без ошибок страницы.
// Запуск: E2E_SITE=<сборка> E2E_PORT=<порт> E2E_OUT=<папка снимков> [E2E_SRC=<исходники>] node e2e-v229.mjs [разделы]
import { createRequire } from "node:module";
import http from "node:http";
import { readFileSync, statSync, mkdirSync } from "node:fs";
import { join, extname } from "node:path";
const require = createRequire(import.meta.url);
const { chromium } = require("/home/claude/.npm-global/lib/node_modules/playwright");
const SITE = process.env.E2E_SITE || "/home/claude/preview/site", PORT = Number(process.env.E2E_PORT) || 5429, OUT = process.env.E2E_OUT || "/home/claude/preview/shots-v229";
mkdirSync(OUT, { recursive: true });
const SRC = process.env.E2E_SRC || "/home/claude/service-academy";
const { HINTS, HINTS_VERSION } = await import(SRC + "/data/hints.js");
const { makeServer, SHIFTS } = await import(SRC + "/tools/claude/demo-app/fake-server.js");
const mime = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml", ".woff": "font/woff", ".woff2": "font/woff2", ".ttf": "font/ttf", ".webp": "image/webp" };
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(req.url.split("?")[0]);
  let f = join(SITE, p);
  try { if (!statSync(f).isFile()) f = join(SITE, "index.html"); } catch (e) { f = join(SITE, "index.html"); }
  res.writeHead(200, { "Content-Type": mime[extname(f)] || "application/octet-stream" }); res.end(readFileSync(f));
});
await new Promise((r) => server.listen(PORT, r));
const ORIGIN = "http://localhost:" + PORT;

const TZ = "Asia/Kamchatka";
const TODAY = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
const R0 = "Два моря, Океан";
const P = (id, name, surname, position, x = {}) => ({ id, name, surname, restaurant: R0, position, is_admin: false, ...x });
const MARIA = P("u-maria", "Мария", "Ким", "manager"), ANNA = P("e-anna", "Анна", "Смирнова", "waiter"), PETR = P("e-petr", "Пётр", "Орлов", "waiter");
const OLGA = P("e-olga", "Ольга", "Ли", "hostess"), ROMAN = P("u-roman", "Роман", "", "owner", { is_admin: true });
const PEOPLE = [MARIA, ANNA, PETR, OLGA, ROMAN];
const TOK = Object.fromEntries(PEOPLE.map((p) => ["tok-" + p.id, p.id]));
const tok = (p) => "tok-" + p.id;
const SSTAFF = [{ id: 1, name: "Ким Мария", pos: "manager", norm: 160 }, { id: 2, name: "Смирнова Анна", pos: "waiter", norm: 160 }, { id: 3, name: "Орлов Пётр", pos: "waiter", norm: 160 }, { id: 4, name: "Ли Ольга", pos: "host", norm: 160 }];
const CFG = { hours: Array.from({ length: 7 }, () => [12, 24]), shifts: SHIFTS, need: { 1: { waiter: 2 } }, split: {}, rules: { peakDows: [], highDows: [] }, staff: SSTAFF };
const plan = () => { const o = {}; for (let i = -3; i <= 20; i++) for (const sid of [1, 2, 3, 4]) if ((i + sid) % 3) (o[sid] = o[sid] || {})[i] = "Д"; return o; };
const KEYB = "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4";
function srvOf(extra = {}) {
  const pings = [], pushes = [];
  const s = makeServer({ today: TODAY, rest: R0, people: PEOPLE, tok: TOK, sstaff: SSTAFF, cfg: CFG, plan: plan(), menu: [], tgLinked: ["u-maria", "e-anna", "e-petr", "u-roman"],
    progress: { "e-anna": ["s0-1", "s0-2"] }, ping: (to, text) => pings.push({ to, text }), push: (to, n) => pushes.push({ to, ...n }), ...extra });
  s.calls = []; s.pings = pings; s.pushes = pushes;
  return s;
}

const browser = await chromium.launch();
const results = [];
const ok = (name, cond, extra = "") => { results.push(`${cond ? "✓" : "✗"} ${name}${extra && !cond ? " — " + extra : ""}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const IPHONE = (v) => "Mozilla/5.0 (iPhone; CPU iPhone OS " + v + " like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/" + v.replace("_", ".") + " Mobile/15E148 Safari/604.1";
const ANDROID = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36";

// браузер с уведомлениями: сервис-воркер, PushManager, Notification, число на иконке (window.__push — что звали)
const PUSH_INIT = (cfg) => {
  const log = window.__push = { subscribe: [], unsub: 0, badges: [], answer: cfg.answer || "yes" };
  let perm = cfg.perm || "default";
  const mkSub = (ep, key) => ({ endpoint: ep, options: { applicationServerKey: key || null },
    toJSON() { return { endpoint: ep, keys: { p256dh: cfg.p256dh, auth: "BTBZMqHH6r4Tts7J_aSIgg" } }; },
    unsubscribe: async () => { log.unsub++; sub = null; return true; } });
  let sub = cfg.sub ? mkSub(cfg.sub) : null;
  const pm = { getSubscription: async () => sub, subscribe: async (o) => {
    log.subscribe.push({ uvo: o.userVisibleOnly, key: Array.from(new Uint8Array(o.applicationServerKey)) });
    if (perm === "default") perm = log.answer === "yes" ? "granted" : "denied";
    if (perm !== "granted") { const e = new Error("denied"); e.name = "NotAllowedError"; throw e; }
    sub = mkSub("https://fcm.googleapis.com/fcm/send/e2e-" + (log.subscribe.length), o.applicationServerKey); return sub; } };
  const reg = { active: {}, pushManager: pm };
  const et = new EventTarget();
  const sw = { getRegistration: async () => reg, register: async () => reg, ready: Promise.resolve(reg), controller: null,
    addEventListener: (...a) => et.addEventListener(...a), removeEventListener: (...a) => et.removeEventListener(...a), dispatchEvent: (e) => et.dispatchEvent(e) };
  Object.defineProperty(Navigator.prototype, "serviceWorker", { get: () => sw, configurable: true });
  window.__swGo = (go) => sw.dispatchEvent(new MessageEvent("message", { data: { type: "sa-go", go } }));
  window.PushManager = function PushManager() {};
  window.Notification = { get permission() { return perm; }, requestPermission: async () => perm };
  Navigator.prototype.setAppBadge = async (n) => { log.badges.push(n); };
  Navigator.prototype.clearAppBadge = async () => { log.badges.push(0); };
  if (cfg.standalone) {
    const mm = window.matchMedia.bind(window);
    window.matchMedia = (q) => (/display-mode: standalone/.test(q) ? { matches: true, media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} } : mm(q));
    Object.defineProperty(Navigator.prototype, "standalone", { get: () => true, configurable: true });
  }
  if (cfg.tg) {
    window.Telegram = { WebApp: { initData: "query_id=x&user=%7B%22id%22%3A111%7D&auth_date=1&hash=abc", platform: "ios", initDataUnsafe: {}, ready() {}, expand() {}, setBackgroundColor() {}, setHeaderColor() {}, setBottomBarColor() {},
      openTelegramLink() {}, requestWriteAccess(cb) { setTimeout(() => cb && cb(true), 30); }, HapticFeedback: { impactOccurred() {}, notificationOccurred() {}, selectionChanged() {} },
      BackButton: { show() {}, hide() {}, onClick() {}, offClick() {} } } };
  }
};

async function open({ who = ANNA, srv, rpcs = () => undefined, fn = null, light = false, w = 393, h = 852, path = "/", ua = ANDROID, push = {}, seedExtra = {}, safe = null } = {}) {
  const UK = "_" + who.name + "_" + who.surname;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: "block", locale: "ru-RU", timezoneId: TZ, reducedMotion: "reduce", userAgent: ua });
  await ctx.route("**/*", async (route) => {
    const u = route.request().url();
    if (u.startsWith(ORIGIN)) return route.continue();
    let body = {}; try { body = JSON.parse(route.request().postData() || "{}"); } catch (e) {}
    if (/\/functions\/v1\/push-send/.test(u)) {
      srv.calls.push({ fn: "push-send", url: u, h: route.request().headers() });
      const r = fn ? fn(u) : { status: 404, body: { error: "not found" } };
      return route.fulfill({ status: r.status, contentType: "application/json", body: JSON.stringify(r.body) });
    }
    if (/\/functions\/v1\//.test(u)) return route.abort();
    const m = u.match(/\/rest\/v1\/rpc\/([a-z_0-9]+)/);
    if (m) {
      srv.calls.push({ fn: m[1], body, who: who.id, t: Date.now() });
      let own = rpcs(m[1], body);
      if (own === undefined) own = srv.rpc(m[1], body);
      return route.fulfill({ status: own && own.code === "PGRST202" ? 404 : 200, contentType: "application/json", body: JSON.stringify(own === undefined ? null : own) });
    }
    return route.abort();
  });
  const seed = { sa_a11y: light ? "1" : "0", sa_theme_auto: "0", sa_welcome_seen_v11: "1", sa_hint_mistakes: "1", sa_mode_hint: "1", sa_sfx: "0", sa_guest_voice: "0",
    sa_session_token: tok(who), sa_profile: JSON.stringify(who), sa_ai_fab: "1", ["sa_last_role" + UK]: JSON.stringify("seasonal"), ["sa_ach_pioneer" + UK]: "1",
    ["sa_mastery" + UK]: JSON.stringify({ tiers: {}, fw: false, master: {} }), sa_boot_missing: String(Date.now()), sa_hub_open: "all", ...seedExtra };
  for (const k of Object.keys(HINTS)) seed[`sa_hint_v${HINTS_VERSION}_${k}`] = "1"; seed[`sa_hint_v${HINTS_VERSION}_track_orb`] = "1";
  await ctx.addInitScript((seed) => { if (!sessionStorage.getItem("__seeded")) { sessionStorage.setItem("__seeded", "1"); localStorage.clear(); for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v); } }, seed);
  await ctx.addInitScript(PUSH_INIT, { p256dh: KEYB, ...push });
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  // v137 (Доп. 452): вырезы экрана, как у iPhone (env(safe-area-inset-*)): Chromium отдаёт их по просьбе DevTools
  if (safe) { const cdp = await ctx.newCDPSession(page); await cdp.send("Emulation.setSafeAreaInsetsOverride", { insets: { top: 0, bottom: 0, left: 0, right: 0, ...safe } }); }
  const errors = [];
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|ERR_FAILED|net::|xMidYEnd/i.test(m.text())) errors.push("console: " + m.text().slice(0, 200)); });
  await page.goto(ORIGIN + path, { waitUntil: "load", timeout: 30000 });
  await page.waitForFunction(() => !document.getElementById("sa-splash"), null, { timeout: 15000 }).catch(() => errors.push("заставка не ушла"));
  await sleep(900);
  return { ctx, page, errors };
}
const only = process.argv.slice(2);
const want = (t) => !only.length || only.includes(t);
const shot = (page, name) => page.screenshot({ path: OUT + "/" + name + ".png" });
const txt = async (loc) => ((await loc.count()) ? (await loc.first().innerText()).replace(/\s+/g, " ").trim() : "");
const nav = async (page, s, wait = 1300) => { await page.evaluate((x) => window.__saNav(x), s); await sleep(wait); };
const until = async (fn, ms = 9000, step = 250) => { const t0 = Date.now(); for (;;) { let v = false; try { v = await fn(); } catch (e) { v = false; } if (v || Date.now() - t0 > ms) return v; await sleep(step); } };
const noErr = (...xs) => [!xs.some((x) => x.errors.length), xs.flatMap((x) => x.errors).slice(0, 3).join(" | ")];
const run = async (name, fn) => { if (!want(name)) return; try { await fn(); } catch (e) { ok(name + ": раздел дошёл до конца", false, String(e && e.message || e).split("\n")[0].slice(0, 200)); } };
const SHEET = '[role="dialog"][aria-label="Напоминания"]';
const block = (page) => page.evaluate(() => (document.querySelector("[data-push-block]") || { getAttribute: () => "" }).getAttribute("data-push-block"));
const keyBytes = (k) => Array.from(Buffer.from(k.replace(/-/g, "+").replace(/_/g, "/"), "base64"));
const openPushFromMe = async (page) => { await nav(page, "me"); await page.locator('.sa-card[aria-label="Уведомления на телефон"]').first().click(); await until(() => page.locator(SHEET).count()); await sleep(900); };
const openRemindFromShift = async (page) => { await nav(page, "shift"); await page.locator('.sa-card[aria-label="Напоминания"]').first().click(); await until(() => page.locator(SHEET).count()); await sleep(900); };
// подсказка — из lib/push.js (сам модуль в node не открыть: импорт без «.js»)
const PUSH_IOS_NOTE = (() => { const m = readFileSync(SRC + "/lib/push.js", "utf8").match(/export const PUSH_IOS_NOTE = "([^"]+)"\s*\+\s*"([^"]+)";/); return m ? m[1] + m[2] : "нет подсказки в lib/push.js"; })();

await run("IOSNOTE", async () => {
  for (const [name, ua, ep, note] of [["iPhone", IPHONE("18_2"), "https://web.push.apple.com/e2e-ios", true], ["Android", ANDROID, "https://fcm.googleapis.com/fcm/send/e2e-and", false]]) {
    const srv = srvOf();
    srv.rpc("push_subscribe", { p_token: tok(ANNA), p_sub: { endpoint: ep, keys: { p256dh: KEYB, auth: "BTBZMqHH6r4Tts7J_aSIgg" } } });
    const o = await open({ who: ANNA, srv, ua, push: { perm: "granted", sub: ep, standalone: true } });
    await openPushFromMe(o.page);
    const on = await until(async () => (await block(o.page)) === "on");
    const got = await txt(o.page.locator("[data-push-ios-note]"));
    if (note) {
      ok("IOSNOTE: iPhone, уведомления включены — подсказка: зажми — целиком, нажми — ответ или «Иду» на экране", on && got === PUSH_IOS_NOTE, got || String(await block(o.page)));
      await o.page.locator("[data-push-block]").scrollIntoViewIfNeeded(); await shot(o.page, "ios-note");
    } else ok("IOSNOTE: Android — подсказки нет (кнопки под уведомлением есть)", on && !got, got);
    const [e1, e2] = noErr(o); ok("ERR: IOSNOTE " + name + " — без ошибок страницы", e1, e2);
    await o.ctx.close();
  }
});

await run("TEXT", async () => {
  const srv = srvOf({ pushSubs: ["e-anna"] });
  srv.pushes.length = 0;
  // сообщение в несколько строк — Анне лично
  const dm = srv.rpc("chat_dm", { p_token: tok(MARIA), p_emp: ANNA.id });
  const chat = dm && (dm.chat_id || (dm.chat && dm.chat.id) || dm.id);
  const sent = chat ? srv.rpc("chat_send", { p_token: tok(MARIA), p_chat: chat, p_body: "Завтра банкет на 40 гостей.\nПриходи к 10:00\nФорма — белая" }) : null;
  const m1 = srv.pushes.find((x) => x.to === ANNA.id && /банкет/.test(String(x.b || "")));
  ok("TEXT: сообщение в три строки — в уведомлении три строки, а не одна", !!m1 && m1.b === "Завтра банкет на 40 гостей.\nПриходи к 10:00\nФорма — белая",
    JSON.stringify({ chat, sent: sent && sent.ok, push: m1 || srv.pushes.slice(-2) }).slice(0, 300));
  // вызов к столу — от хостес Анне
  srv.pushes.length = 0;
  const call = srv.rpc("chat_call", { p_token: tok(OLGA), p_who: "person", p_emp: ANNA.id, p_why: "table", p_table: "5", p_text: "" });
  const c1 = srv.pushes.find((x) => x.to === ANNA.id);
  ok("TEXT: вызов к столу — «Ольга зовёт тебя» и «К столу 5», кнопка «Иду»", !!c1 && c1.t === "Ольга зовёт тебя" && c1.b === "К столу 5"
    && Array.isArray(c1.a) && c1.a.some((x) => x.a === "cg" && x.t === "Иду"), JSON.stringify({ call: call && call.ok, push: c1 || srv.pushes }).slice(0, 300));
});

await browser.close(); server.close();
console.log(results.join("\n"));
const bad = results.filter((r) => r.startsWith("✗")).length;
console.log(`\n${results.length - bad} из ${results.length} проверок прошли`);
process.exit(bad ? 1 : 0);
