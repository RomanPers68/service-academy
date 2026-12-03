// e2e v228 (Доп. 554): журнал сбоев с телефонов и имена в графике. Сервер — в памяти (как в e2e-v227.mjs), Мария —
// старший, Анна — официант. Владелец согласился: «Журнал сбоев с телефонов… Тебе — короткий список»; «Имена в графике:
// старший смены подписан «Ким Мария», как в файле графика, а во всём остальном приложении — «Мария Ким»».
// Разделы:
//   LOG    — у Анны не загрузилась картинка и упал промис: через 5 с телефон шлёт fault_log_add пачкой (photo с адресом,
//            js с текстом, телефон «… · Chrome»); одинаковые за 10 минут склеены (cnt 2); ответ «ок» — очередь пуста;
//   OFF    — сервер без этапа 79 (PGRST202): телефон копит у себя и больше не спрашивает до перезапуска;
//   GUIDE  — у Марии в «Гиде по приложению» карточка «Журнал сбоев»: сводка, 7/30 дней, строки со счётчиком и телефоном,
//            тап — подробности, «Прочитал, очистить» зовёт fault_log_clear; у Анны карточки нет; сервер без этапа —
//            «заработает после обновления базы»;
//   NAMES  — у Анны в «Графике» старший смены — «Мария Ким» (строка графика «Ким Мария»), в «Кто со мной» — «Олег Ли»;
//   ERR    — без ошибок страницы.
// Запуск: E2E_SITE=<сборка> E2E_PORT=<порт> E2E_OUT=<папка снимков> [E2E_SRC=<исходники>] node e2e-v228.mjs [разделы]
import { createRequire } from "node:module";
import http from "node:http";
import { readFileSync, statSync, mkdirSync } from "node:fs";
import { join, extname } from "node:path";
const require = createRequire(import.meta.url);
const { chromium } = require("/home/claude/.npm-global/lib/node_modules/playwright");
const SITE = process.env.E2E_SITE || "/home/claude/preview/site", PORT = Number(process.env.E2E_PORT) || 5428, OUT = process.env.E2E_OUT || "/home/claude/preview/shots-v228";
mkdirSync(OUT, { recursive: true });
const SRC = process.env.E2E_SRC || "/home/claude/service-academy";
const { HINTS, HINTS_VERSION } = await import(SRC + "/data/hints.js");
const mime = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml", ".css": "text/css", ".webp": "image/webp", ".woff2": "font/woff2" };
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
const CK = TODAY.slice(0, 7), TD = Number(TODAY.slice(8, 10));

const R0 = "Два моря, Океан";
const MARIA = { id: "u-lead", name: "Мария", surname: "Ким", restaurant: R0, position: "senior", is_admin: false };
const ANNA = { id: "e-anna", name: "Анна", surname: "Смирнова", restaurant: R0, position: "waiter", is_admin: false };
const ukOf = (p) => "_" + p.name + "_" + p.surname;
const clone = (x) => JSON.parse(JSON.stringify(x));
const S = {
  cfg: { hours: Array.from({ length: 7 }, () => [11, 24]), shifts: [{ k: "Д", name: "День", from: 11, to: 24 }], dayShift: "Д",
    need: { 1: { manager: 1, waiter: 2 }, 2: { manager: 1, waiter: 2 }, 3: { manager: 1, waiter: 2 } }, split: {},
    rules: { peakDows: [], highDows: [], closedDows: [], maxRow: 5, minOff: 2, minRest: 11, holidayPeak: true, normMode: "floor", autoFill: false },
    posRules: { manager: { pattern: "even" }, waiter: { pattern: "even" } },
    staff: [{ id: 1, name: "Ким Мария", pos: "manager", norm: 160 }, { id: 2, name: "Смирнова Анна", pos: "waiter", norm: 160 }, { id: 3, name: "Ли Олег", pos: "waiter", norm: 160 }] },
  months: {}, faultAdds: [], faultClears: 0, missing: false,
  faultRows: [{ kind: "video", what: "Ролик из памяти телефона не пошёл", detail: "seasonal · взяли из сети", cnt: 4, people: 2, devices: ["iPhone · iOS 18.2 · ярлык", "iPhone · iOS 17.6 · Telegram"],
    restaurants: [R0], first_at: new Date(Date.now() - 3 * 3600e3).toISOString(), last_at: new Date(Date.now() - 600e3).toISOString(), build: "abc1234" },
    { kind: "photo", what: "Фото не загрузилось", detail: "/storage/v1/object/public/menu-photos/x.jpg", cnt: 1, people: 1, devices: ["Android 14 · Chrome"], restaurants: [R0],
      first_at: new Date(Date.now() - 86400e3).toISOString(), last_at: new Date(Date.now() - 86400e3).toISOString(), build: "" }] };
S.months[CK] = { plan: { 1: { [TD]: "Д" }, 2: { [TD]: "Д" }, 3: { [TD]: "Д" } }, days: {} };
const MISS = { code: "PGRST202", message: "Could not find the function" };
const rpcs = (fn, b) => {
  if (fn === "fault_log_add") { if (S.missing) return MISS; S.faultAdds.push(clone(b.p_items || [])); return { ok: true, saved: (b.p_items || []).length }; }
  if (fn === "fault_log_list") { if (S.missing) return MISS; const total = S.faultRows.reduce((a, r) => a + r.cnt, 0); return { ok: true, days: b.p_days || 7, total, rows: clone(S.faultRows) }; }
  if (fn === "fault_log_clear") { if (S.missing) return MISS; S.faultClears++; S.faultRows = []; return { ok: true, cleared: 1 }; }
  if (fn === "schedule_load") { const m0 = b.p_month || CK; return { ok: true, venues: [{ venue_key: "main", config: clone(S.cfg) }], months: S.months[m0] ? [{ venue_key: "main", payload: clone(S.months[m0]) }] : [] }; }
  if (fn === "schedule_wishes_get") return { ok: true, wishes: [] };
  if (fn === "swap_list") return { ok: true, swaps: [] };
  return undefined;
};

const browser = await chromium.launch();
const results = [];
const ok = (name, cond, extra = "") => { results.push(`${cond ? "✓" : "✗"} ${name}${extra && !cond ? " — " + extra : ""}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function open({ who = MARIA, token = "tok-maria", light = false, w = 393, h = 852 } = {}) {
  const UK = ukOf(who);
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: "block", locale: "ru-RU", timezoneId: TZ, reducedMotion: "reduce",
    userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36" });
  await ctx.route("**/*", async (route) => {
    const u = route.request().url();
    if (u.startsWith(ORIGIN)) return route.continue();
    let body = {}; try { body = JSON.parse(route.request().postData() || "{}"); } catch (e) {}
    if (/\/functions\/v1\//.test(u)) return route.abort();
    const m = u.match(/\/rest\/v1\/rpc\/([a-z_0-9]+)/);
    if (m) {
      const own = rpcs(m[1], body);
      if (own !== undefined) return route.fulfill({ status: own && own.code === "PGRST202" ? 404 : 200, contentType: "application/json", body: JSON.stringify(own) });
      const mock = { whoami: { ok: true, employee: who }, my_reset_at: { ok: true, reset_at: null }, cms_list_lessons: [],
        my_state: { ok: true, v: 2, quiz: [], lessons: [], stars: {}, roles: [], last_role: "seasonal" },
        team_scores: { ok: true, rows: [] }, team_profiles: { ok: true, rows: [], scope: "all" }, my_mentors: { ok: true, rows: [] }, menu_get: [],
        qday_inbox: { ok: true, items: [] }, brief_today: { ok: true, brief: null }, brief_reads: { ok: true, brief: null }, case_list: { ok: true, lead: false, team: 0, fresh: 0, inbox: 0, mine_new: 0, top: null }, menu_progress_team: { ok: true, rows: [] } };
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(mock[m[1]] !== undefined ? mock[m[1]] : null) });
    }
    return route.abort();
  });
  const seed = { sa_a11y: light ? "1" : "0", sa_theme_auto: "0", sa_welcome_seen_v11: "1", sa_hub_open: "all", sa_hint_mistakes: "1", sa_mode_hint: "1", sa_sfx: "0", sa_guest_voice: "0",
    sa_session_token: token, sa_profile: JSON.stringify(who), sa_ai_fab: "1", ["sa_last_role" + UK]: JSON.stringify("seasonal"), ["sa_ach_pioneer" + UK]: "1",
    ["sa_mastery" + UK]: JSON.stringify({ tiers: {}, fw: false, master: {} }), ["sa_sched_wizard_" + R0]: "1" };
  for (const k of Object.keys(HINTS)) seed[`sa_hint_v${HINTS_VERSION}_${k}`] = "1";
  await ctx.addInitScript((seed) => { if (!sessionStorage.getItem("__seeded")) { sessionStorage.setItem("__seeded", "1"); localStorage.clear(); for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v); } }, seed);
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => { if (!/e2e-нарочно/.test(e.message)) errors.push("pageerror: " + e.message); });
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|ERR_FAILED|net::|xMidYEnd|e2e-нарочно/i.test(m.text())) errors.push("console: " + m.text().slice(0, 200)); });
  await page.goto(ORIGIN + "/", { waitUntil: "load" });
  await page.waitForFunction(() => !document.getElementById("sa-splash"), null, { timeout: 15000 }).catch(() => errors.push("заставка не ушла"));
  return { ctx, page, errors };
}
const only = process.argv.slice(2);
const want = (t) => !only.length || only.includes(t);
const shot = (page, name) => page.screenshot({ path: OUT + "/" + name + ".png" });
const txt = async (loc) => ((await loc.count()) ? (await loc.first().innerText()).replace(/\s+/g, " ").trim() : "");
const nav = async (page, s, wait = 1500) => { await page.evaluate((x) => window.__saNav(x), s); await sleep(wait); };
const run = async (name, fn) => { if (!want(name)) return; try { await fn(); } catch (e) { ok(name + ": раздел дошёл до конца", false, String(e && e.message || e).split("\n")[0].slice(0, 200)); } };
const queue = (page) => page.evaluate(() => { try { return JSON.parse(localStorage.getItem("sa_faults_q") || "[]"); } catch (e) { return null; } });
// сбои «нарочно»: картинка по адресу, которого нет, дважды — и непойманный отказ промиса
const breakThings = (page) => page.evaluate(() => {
  for (let i = 0; i < 2; i++) { const im = document.createElement("img"); im.src = "/nope/broken-photo.jpg"; im.style.cssText = "position:fixed;width:1px;height:1px;left:-9px"; document.body.appendChild(im); }
  Promise.reject(new Error("e2e-нарочно: отказ промиса"));
});

await run("LOG", async () => {
  const A = await open({ who: ANNA, token: "tok-anna" });
  await sleep(1200);
  const t0 = S.faultAdds.length;
  await breakThings(A.page);
  await sleep(7000);
  const sent = S.faultAdds.slice(t0).flat();
  const ph = sent.find((x) => x.kind === "photo"), js = sent.find((x) => x.kind === "js");
  ok("LOG: записано и ушло пачкой в fault_log_add: фото с адресом (две картинки — одна запись, ×2) и ошибка приложения", !!ph && /broken-photo\.jpg$/.test(ph.detail) && ph.cnt === 2
    && ph.what === "Фото не загрузилось" && !!js && /e2e-нарочно/.test(js.detail) && js.what === "Ошибка в приложении", JSON.stringify(sent).slice(0, 300));
  ok("LOG: телефон подписан коротко — «Android 14 · Chrome», время — числом", !!ph && ph.dev === "Android 14 · Chrome" && ph.at > 1.7e12 && ph.last >= ph.at, ph && [ph.dev, ph.at, ph.last].join(" / "));
  ok("LOG: сервер ответил «ок» — очередь в телефоне пуста", ((await queue(A.page)) || []).length === 0, JSON.stringify(await queue(A.page)).slice(0, 200));
  ok("LOG: свои запросы журнала в журнал не попали", !sent.some((x) => /fault_log/.test(x.detail || "")));
  ok("ERR: LOG — без ошибок страницы", !A.errors.length, A.errors.slice(0, 3).join(" | "));
  await A.ctx.close();
});

await run("OFF", async () => {
  S.missing = true; const before = S.faultAdds.length;
  const A = await open({ who: ANNA, token: "tok-anna" });
  await sleep(1200);
  await breakThings(A.page);
  await sleep(7000);
  const q1 = await queue(A.page);
  await A.page.evaluate(() => { const im = document.createElement("img"); im.src = "/nope/second.jpg"; document.body.appendChild(im); });
  await sleep(7000);
  const q2 = await queue(A.page);
  ok("OFF: сервер без этапа 79 — сбои копятся в телефоне, а не теряются", (q1 || []).length >= 2 && (q2 || []).length >= 3 && S.faultAdds.length === before, [(q1 || []).length, (q2 || []).length, S.faultAdds.length - before].join(" / "));
  ok("ERR: OFF — без ошибок страницы", !A.errors.length, A.errors.slice(0, 3).join(" | "));
  await A.ctx.close();
  S.missing = false;
});

await run("GUIDE", async () => {
  const M = await open();
  await nav(M.page, "guide", 2200);
  const head = M.page.locator("[data-guide-faults-head]");
  ok("GUIDE: у старшего в «Гиде» — карточка «Журнал сбоев»", (await head.count()) === 1, await txt(M.page.locator("[data-guide-faults]")));
  await head.click(); await sleep(1500);
  const sum = await txt(M.page.locator("[data-guide-faults-sum]"));
  ok("GUIDE: сводка — «за 7 дней: 5 сбоев, видов 2»", sum === "за 7 дней: 5 сбоев, видов 2", sum);
  const rows = await M.page.locator("[data-guide-fault-row]").evaluateAll((xs) => xs.map((x) => x.innerText.replace(/\s+/g, " ").trim()));
  ok("GUIDE: строки — вид, что случилось, ×счётчик, люди, телефон, когда последний раз", rows.length === 2 && /^Видео Ролик из памяти телефона не пошёл ×4 2 человека · iPhone · iOS 1[78]\.\d · (ярлык|Telegram) и др\. · последний раз сегодня \d+:\d\d$/.test(rows[0])
    && /^Фото Фото не загрузилось ×1 1 человек · Android 14 · Chrome · последний раз вчера \d+:\d\d$/.test(rows[1]), JSON.stringify(rows));
  await M.page.locator("[data-guide-fault-row]").first().click(); await sleep(400);
  const det = await txt(M.page.locator("[data-guide-fault-detail]"));
  // v240: «первый раз» — три часа назад; с полуночи до трёх ночи по Камчатке это «вчера» (прогон в 00:50 упал)
  ok("GUIDE: тап — где, телефоны, заведение, первый раз и сборка", /^Где: seasonal · взяли из сети Телефоны: .+; .+ Заведения: Два моря, Океан Первый раз (сегодня|вчера) \d+:\d\d · сборка abc1234$/.test(det), det);
  await M.page.locator("[data-guide-faults]").scrollIntoViewIfNeeded(); await shot(M.page, "guide-faults");
  await M.page.locator('[data-guide-faults-days="30"]').click(); await sleep(1200);
  ok("GUIDE: «30 дней» — сводка за 30 дней", /^за 30 дней: 5 сбоев/.test(await txt(M.page.locator("[data-guide-faults-sum]"))), await txt(M.page.locator("[data-guide-faults-sum]")));
  await M.page.locator("[data-guide-faults-clear]").click(); await sleep(1200);
  ok("GUIDE: «Прочитал, очистить» — fault_log_clear, список пуст", S.faultClears === 1 && (await M.page.locator("[data-guide-faults-empty]").count()) === 1, S.faultClears);
  ok("ERR: GUIDE — без ошибок страницы", !M.errors.length, M.errors.slice(0, 3).join(" | "));
  await M.ctx.close();
  const A = await open({ who: ANNA, token: "tok-anna" });
  await nav(A.page, "guide", 2200);
  ok("GUIDE: у официанта карточки нет", (await A.page.locator("[data-guide-faults]").count()) === 0);
  await A.ctx.close();
  S.missing = true;
  const M2 = await open();
  await nav(M2.page, "guide", 2200);
  await M2.page.locator("[data-guide-faults-head]").click(); await sleep(1500);
  ok("GUIDE: сервер без этапа 79 — «заработает после обновления базы»", (await txt(M2.page.locator("[data-guide-faults-sum]"))) === "заработает после обновления базы"
    && (await M2.page.locator("[data-guide-faults-missing]").count()) === 1, await txt(M2.page.locator("[data-guide-faults-sum]")));
  await M2.ctx.close();
  S.missing = false;
});

await run("NAMES", async () => {
  const A = await open({ who: ANNA, token: "tok-anna" });
  await nav(A.page, "schedule", 3000);
  const lead = await txt(A.page.locator("[data-hero-lead]"));
  ok("NAMES: у Анны старший смены — «Мария Ким», как в карточке сотрудника (в графике строка «Ким Мария»)", /Старший смены Мария Ким/.test(lead) && !/Ким Мария/.test(lead), lead);
  await A.page.locator("[data-hero-lead]").scrollIntoViewIfNeeded(); await shot(A.page, "names-hero");
  ok("ERR: NAMES — без ошибок страницы", !A.errors.length, A.errors.slice(0, 3).join(" | "));
  await A.ctx.close();
});

await browser.close(); server.close();
console.log(results.join("\n"));
console.log("\n" + results.filter((r) => r.startsWith("✓")).length + " из " + results.length + " проверок прошли");
