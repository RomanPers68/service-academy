// e2e v227 (Доп. 553): график одной кнопкой. Владелец (30.11): «у менеджеров и хостес четко 2/2, а из-за того, что я
// поставил нерабочие дни… поломался смысл»; «с 16:00… он автоматически ставит гастроужин»; «не учитывает новогодние
// праздники… Рождество и старый Новый год»; «заполняет смены остальным, даже когда заполняешь конкретную должность, и
// ставит всем утро или вечер». Сервер графика в памяти, руководитель Мария. Месяцы — следующий за сегодняшним (PREV:
// в нём 2/2 у менеджеров и хостес, последний день закрыт) и тот, что за ним (GEN: его и собираем).
// Разделы:
//   SEAM  — «Заполнить черновик» в GEN: менеджеры и хостес продолжают 2/2 по календарю сквозь закрытый последний день PREV
//           (у Борисовой и Власовой он по ритму рабочий); в каждый день ровно один менеджер и одна хостес;
//   DAY   — 2-е число GEN работаем с 16: у всех смена «16» («День с 16», цвет основной), «Гастроужина» нет; смена
//           особого дня на сервере в config.shifts (of: «Д») и в «Сменах» с подписью; форма даты: «Смена в этот день» —
//           «День с 16 до 24» выбрана, «Гастроужин 16–24» — на выбор; выбрал «Гастроужин» — config.dates[2-е].shift, после
//           очистки и «Заполнить» 2-го — «Г»;
//   SCOPE — очистил месяц, фильтр «Менеджер», «Заполнить: Менеджер»: смены только у менеджеров, «Утро» не появилось;
//   HOL   — в «Правилах смен» список праздников; в листе 13 января (если GEN — январь) — Старый Новый год;
//   SINCE — в поле «В штате с месяца» выбор месяца; у кого там записано «10:00», тот в таблице;
//   AUTO  — «Собирать сам»: конец PREV отвечает через 2,5 с — автосборка ждёт его, 2/2 менеджеров продолжается;
//   ERR   — без ошибок в консоли.
// Запуск: E2E_SITE=<сборка> E2E_PORT=<порт> E2E_OUT=<папка снимков> [E2E_SRC=<исходники>] node e2e-v227.mjs [разделы]
import { createRequire } from "node:module";
import http from "node:http";
import { readFileSync, statSync, mkdirSync } from "node:fs";
import { join, extname } from "node:path";
const require = createRequire(import.meta.url);
const { chromium } = require("/home/claude/.npm-global/lib/node_modules/playwright");
const SITE = process.env.E2E_SITE || "/home/claude/preview/site", PORT = Number(process.env.E2E_PORT) || 5427, OUT = process.env.E2E_OUT || "/home/claude/preview/shots-v227";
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
const [TY, TM] = TODAY.split("-").map(Number);
const PY = TM === 12 ? TY + 1 : TY, PM = TM === 12 ? 1 : TM + 1;                 // PREV — следующий месяц, 1–12
const GY = PM === 12 ? PY + 1 : PY, GM = PM === 12 ? 1 : PM + 1;                 // GEN — месяц после него
const mk = (y, m) => y + "-" + String(m).padStart(2, "0");
const PK = mk(PY, PM), GK = mk(GY, GM), CK = mk(TY, TM);
const PDAYS = new Date(Date.UTC(PY, PM, 0)).getUTCDate(), GDAYS = new Date(Date.UTC(GY, GM, 0)).getUTCDate();
const iso = (y, m, d) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
const G2 = iso(GY, GM, 2);

const R0 = "Два моря, Океан";
const MARIA = { id: "u-lead", name: "Мария", surname: "Ким", restaurant: R0, position: "senior", is_admin: false };
const ukOf = (p) => "_" + p.name + "_" + p.surname;
const clone = (x) => JSON.parse(JSON.stringify(x));
const ZERO = { call: 0, bar: 0, barback: 0, runner: 0 };
const STAFF = [{ id: 1, name: "Акимов Антон", pos: "manager", norm: 160 }, { id: 2, name: "Борисова Бэлла", pos: "manager", norm: 160 },
  { id: 3, name: "Власова Вера", pos: "host", norm: 160 }, { id: 4, name: "Громов Глеб", pos: "host", norm: 160, since: "10:00" },
  { id: 5, name: "Дёмина Дина", pos: "waiter", norm: 160 }, { id: 6, name: "Ершов Егор", pos: "waiter", norm: 160 },
  { id: 7, name: "Жукова Жанна", pos: "waiter", norm: 160 }, { id: 8, name: "Зотов Захар", pos: "waiter", norm: 160 }];
const CFG0 = { hours: Array.from({ length: 7 }, () => [11, 24]),
  shifts: [{ k: "У", name: "Утро", from: 11, to: 17 }, { k: "Д", name: "День", from: 11, to: 24 }, { k: "В", name: "Вечер", from: 17, to: 24 },
    { k: "Г", name: "Гастроужин", from: 16, to: 24 }], dayShift: "Д",
  need: { 1: { ...ZERO, manager: 1, host: 1, waiter: 2 }, 2: { ...ZERO, manager: 1, host: 1, waiter: 2 }, 3: { ...ZERO, manager: 1, host: 1, waiter: 3 } },
  split: { manager: { "Д": 1 }, host: { "Д": 1 }, waiter: { 1: { "Д": 2 }, 3: { "В": 1, "Д": 2 } } },
  rules: { peakDows: [4, 5], highDows: [], closedDows: [], maxRow: 4, minOff: 2, minRest: 11, holidayPeak: true, normMode: "floor", autoFill: false },
  posRules: { manager: { pattern: "2x2" }, host: { pattern: "2x2" }, waiter: { pattern: "even" } },
  dates: { [G2]: { hours: [16, 24] } }, staff: STAFF };
// PREV: Акимов и Громов — дни 1–2, 5–6…; Борисова и Власова — 3–4, 7–8…; последний день закрыт; официанты — по чётным
const on1 = (d) => (d - 1) % 4 < 2;
const prevPlan = () => {
  const pl = {};
  for (const s of STAFF) { pl[s.id] = {}; for (let d = 1; d <= PDAYS; d++) {
    const w = s.pos === "waiter" ? (d + s.id) % 2 === 0 : (s.id === 1 || s.id === 4) ? on1(d) : !on1(d);
    pl[s.id][d] = d < PDAYS && w ? "Д" : ""; } }
  return { plan: pl, days: { [PDAYS]: { closed: true, note: "Закрыто" } } };
};
// этот месяц — по смене на должность, чтобы «Собирать сам» его не трогал
const curPlan = () => ({ plan: { 1: { 1: "Д" }, 3: { 1: "Д" }, 5: { 1: "Д" } }, days: {} });
// рабочий ли день по календарю: g — номер дня от начала PREV
const calOn = (id, d) => { const g = PDAYS + d; return (id === 1 || id === 4) ? on1(g) : !on1(g); };
const expectDays = (id, n = 12) => [...Array(n)].map((_, i) => i + 1).filter((d) => calOn(id, d));
const S = { cfg: clone(CFG0), months: { [PK]: prevPlan(), [CK]: curPlan() }, savedCfg: [], savedMonth: [], delayPrev: 0 };
const rpcs = async (fn, b) => {
  if (fn === "schedule_load") {
    const m0 = b.p_month || TODAY.slice(0, 7);
    if (m0 === PK && S.delayPrev) await new Promise((r) => setTimeout(r, S.delayPrev));
    return { ok: true, venues: [{ venue_key: "main", config: clone(S.cfg) }], months: S.months[m0] ? [{ venue_key: "main", payload: clone(S.months[m0]) }] : [] };
  }
  if (fn === "schedule_save_venue") { let v = null; try { v = JSON.parse(b.p_config); } catch (e) {} if (!v) return { ok: false, error: "bad_request" }; S.cfg = v; S.savedCfg.push(clone(v)); return { ok: true }; }
  if (fn === "schedule_save_month") { let v = null; try { v = JSON.parse(b.p_payload); } catch (e) {} if (!v) return { ok: false, error: "bad_request" }; S.months[b.p_month] = v; S.savedMonth.push({ month: b.p_month, payload: clone(v) }); return { ok: true }; }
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
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: "block", locale: "ru-RU", timezoneId: TZ, reducedMotion: "reduce" });
  await ctx.route("**/*", async (route) => {
    const u = route.request().url();
    if (u.startsWith(ORIGIN)) return route.continue();
    let body = {}; try { body = JSON.parse(route.request().postData() || "{}"); } catch (e) {}
    if (/\/functions\/v1\//.test(u)) return route.abort();
    const m = u.match(/\/rest\/v1\/rpc\/([a-z_0-9]+)/);
    if (m) {
      const own = await rpcs(m[1], body);
      if (own !== undefined) return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(own) });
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
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|ERR_FAILED|net::|xMidYEnd/i.test(m.text())) errors.push("console: " + m.text().slice(0, 200)); });
  await page.goto(ORIGIN + "/", { waitUntil: "load" });
  await page.waitForFunction(() => !document.getElementById("sa-splash"), null, { timeout: 15000 }).catch(() => errors.push("заставка не ушла"));
  return { ctx, page, errors };
}
const only = process.argv.slice(2);
const want = (t) => !only.length || only.includes(t);
const shot = (page, name) => page.screenshot({ path: OUT + "/" + name + ".png" });
const txt = async (loc) => ((await loc.count()) ? (await loc.first().innerText()).replace(/\s+/g, " ").trim() : "");
const nav = async (page, s, wait = 1500) => { await page.evaluate((x) => window.__saNav(x), s); await sleep(wait); };
const noErr = (...xs) => [!xs.some((x) => x.errors.length), xs.flatMap((x) => x.errors).slice(0, 3).join(" | ")];
const run = async (name, fn) => { if (!want(name)) return; try { await fn(); } catch (e) { ok(name + ": раздел дошёл до конца", false, String(e && e.message || e).split("\n")[0].slice(0, 200)); } };
// строки таблицы: { фамилия: [буква дня 1, буква дня 2, …] }
const rows = (page) => page.evaluate(() => {
  const days = [...document.querySelectorAll("[data-day-open]")].map((e) => Number(e.getAttribute("data-day-open")));
  const out = {};
  document.querySelectorAll("tr").forEach((tr) => {
    const nm = tr.querySelector("td.sa-schednm"), cells = [...tr.querySelectorAll("td.sa-schedcell")];
    if (!nm || cells.length !== days.length) return;
    const key = (nm.innerText || "").trim().split(/\s+/)[0];
    out[key] = {}; cells.forEach((td, i) => { const t = (td.innerText || "").trim(); out[key][days[i]] = /^[·×✕\-–—]?$/.test(t) ? "" : t; });   // «·» — пусто, «×» — постоянный выходной
  });
  return out;
});
const daysOf = (r, who, n = 12) => [...Array(n)].map((_, i) => i + 1).filter((d) => r[who] && r[who][d]);
const toNext = async (page) => { await page.locator('[data-month-arrow="1"]').first().click(); await sleep(1800); };
const fill = async (page) => { await page.locator('[data-sched-actions] button', { hasText: "Заполнить" }).first().click(); await sleep(2600); };
const openDay = async (page, d) => { await page.locator(`[data-day-open="${d}"]`).first().click(); await sleep(700); };
const closeSheet = async (page) => { await page.mouse.click(196, 40); await sleep(500); };
const openSec = async (page, title) => { await page.getByText(title, { exact: true }).first().click(); await sleep(600); };
const setupTab = async (page) => { await page.locator("[data-sched-tabs] button", { hasText: "Настройки" }).click(); await sleep(900); };
const planTab = async (page) => { await page.locator("[data-sched-tabs] button", { hasText: "График" }).click(); await sleep(1200); };
const form = (page) => page.locator("[data-date-form]");
const clearMonth = async (page) => {
  await page.locator("[data-sched-more]").first().click(); await sleep(400);
  await page.getByText("Очистить месяц", { exact: true }).first().click(); await sleep(500);
  await page.locator("button", { hasText: "Стереть весь месяц" }).first().click(); await sleep(900);
};
const lastCfg = () => S.savedCfg[S.savedCfg.length - 1] || null;
const MANAGERS = ["Акимов", "Борисова"], HOSTS = ["Власова", "Громов"], WAITERS = ["Дёмина", "Ершов", "Жукова", "Зотов"];

let M = null;
await run("SEAM", async () => {
  M = await open();
  await nav(M.page, "schedule", 2600);
  await toNext(M.page); await toNext(M.page);
  await fill(M.page);
  const r = await rows(M.page);
  const ids = { "Акимов": 1, "Борисова": 2, "Власова": 3, "Громов": 4 };
  for (const [nm, id] of Object.entries(ids)) {
    ok(`SEAM: ${nm} — 2/2 по календарю сквозь закрытый ${PDAYS}-й: ${expectDays(id).join(", ")}`, JSON.stringify(daysOf(r, nm)) === JSON.stringify(expectDays(id)),
      daysOf(r, nm).join(", "));
  }
  const bad = [];
  for (let d = 1; d <= GDAYS; d++) {
    const m = MANAGERS.filter((n) => r[n] && r[n][d]).length, h = HOSTS.filter((n) => r[n] && r[n][d]).length;
    if (m !== 1 || h !== 1) bad.push(`${d}: ${m}/${h}`);
  }
  ok("SEAM: каждый день — ровно один менеджер и одна хостес", !bad.length, bad.slice(0, 6).join(" · "));
  await shot(M.page, "seam");
});

await run("DAY", async () => {
  if (!M) return ok("DAY: нужен раздел SEAM", false);
  const r = await rows(M.page);
  const on2 = Object.values(r).map((x) => x[2]).filter(Boolean);
  ok("DAY: 2-е (с 16) — у всех «16» или «В» по разбивке, «Г» нигде", on2.length >= 3 && on2.every((k) => k === "16" || k === "В")
    && !Object.values(r).some((x) => Object.values(x).includes("Г")), JSON.stringify(on2));
  ok("DAY: «16» — только 2-го числа", !Object.values(r).some((x) => Object.entries(x).some(([d, k]) => k === "16" && Number(d) !== 2)));
  const colors = await M.page.evaluate(() => {
    const days = [...document.querySelectorAll("[data-day-open]")].map((e) => Number(e.getAttribute("data-day-open")));
    const i2 = days.indexOf(2), i3 = days.indexOf(3), out = {};
    document.querySelectorAll("tr").forEach((tr) => { const c = [...tr.querySelectorAll("td.sa-schedcell")]; if (c.length !== days.length) return;
      for (const [i, key] of [[i2, "a"], [i3, "b"]]) { const t = (c[i].innerText || "").trim(), box = c[i].firstElementChild; if (t === (key === "a" ? "16" : "Д") && box) out[key] = getComputedStyle(box).backgroundColor; } });
    return out;
  });
  ok("DAY: «16» — цветом основной смены «Д»", !!colors.a && colors.a === colors.b, JSON.stringify(colors));
  await sleep(1300);
  const sh = ((lastCfg() || S.cfg).shifts || []).find((x) => x.k === "16");
  ok("DAY: на сервере в config.shifts — «16 · День с 16», 16–24, of «Д»", !!sh && sh.name === "День с 16" && sh.from === 16 && sh.to === 24 && sh.of === "Д", JSON.stringify(sh));
  await setupTab(M.page);
  await openSec(M.page, "Смены");
  const note = await txt(M.page.locator('[data-shift-of="16"]'));
  ok("DAY: в «Сменах» у «16» подпись — смена особого дня и дата", /^Смена особого дня: её ставим только в даты со своими часами, где «День» не подходит · 2 /.test(note), note);
  await shot(M.page, "day-shifts");
  await openSec(M.page, "Смены");
  if (!(await M.page.locator("[data-closed-dows]").count())) await openSec(M.page, "Часы работы");
  await M.page.locator(`[data-date-row="${G2}"] [role=button]`).click(); await sleep(500);
  const picks = await M.page.locator("[data-date-shift] [data-date-shift-pick]").evaluateAll((xs) => xs.map((x) => (x.getAttribute("aria-checked") === "true" ? "*" : "") + x.innerText.trim()));
  ok("DAY: форма 2-го — «Смена в этот день»: «День с 16 до 24» выбрана, «Гастроужин 16–24» на выбор", picks[0] === "*День с 16 до 24" && picks.includes("Гастроужин 16–24") && !picks.some((p) => /Утро|^День 11/.test(p)),
    JSON.stringify(picks));
  await form(M.page).scrollIntoViewIfNeeded(); await shot(M.page, "day-form");
  await M.page.locator('[data-date-shift-pick="Г"]').click(); await sleep(250);
  await form(M.page).locator("[data-date-save]").click(); await sleep(1500);
  const c = lastCfg();
  ok("DAY: выбрал «Гастроужин» — config.dates[2-е].shift «Г», строка «… · смена «Гастроужин»»", !!c && c.dates[G2] && c.dates[G2].shift === "Г"
    && /смена «Гастроужин»/.test(await txt(M.page.locator(`[data-date-row="${G2}"] [data-date-text]`))), JSON.stringify(c && c.dates[G2]));
  await planTab(M.page);
  await clearMonth(M.page);
  await fill(M.page);
  const r2 = await rows(M.page);
  const on22 = Object.values(r2).map((x) => x[2]).filter(Boolean);
  ok("DAY: после очистки и «Заполнить» 2-го — «Г» (и «В» по разбивке)", on22.length >= 3 && on22.every((k) => k === "Г" || k === "В") && on22.includes("Г"), JSON.stringify(on22));
});

await run("SCOPE", async () => {
  if (!M) return ok("SCOPE: нужен раздел SEAM", false);
  await clearMonth(M.page);
  const r0 = await rows(M.page);
  ok("SCOPE: месяц очищен", !Object.values(r0).some((x) => Object.values(x).some(Boolean)), JSON.stringify(r0).slice(0, 200));
  await M.page.locator(".sa-hscroll span", { hasText: /^Менеджер/ }).first().click(); await sleep(700);
  const btn = await txt(M.page.locator('[data-sched-actions] button', { hasText: "Заполнить" }));
  ok("SCOPE: кнопка — «Заполнить: Менеджер»", btn === "Заполнить: Менеджер", btn);
  await fill(M.page);
  await M.page.locator(".sa-hscroll span", { hasText: /^Все/ }).first().click(); await sleep(800);
  const r = await rows(M.page);
  const others = [...HOSTS, ...WAITERS].filter((n) => r[n] && Object.values(r[n]).some(Boolean));
  ok("SCOPE: смены — только у менеджеров, у хостес и официантов пусто", MANAGERS.every((n) => daysOf(r, n, GDAYS).length > 5) && !others.length, others.join(", "));
  ok("SCOPE: «Утро» не появилось ни у кого", !Object.values(r).some((x) => Object.values(x).includes("У")));
  await shot(M.page, "scope");
});

await run("HOL", async () => {
  if (!M) return ok("HOL: нужен раздел SEAM", false);
  const busy = GM === 1 ? [13, "Старый Новый год"] : null;
  if (busy) {
    await openDay(M.page, busy[0]);
    const t = await txt(M.page.locator(`[data-boss-day="${busy[0]}"]`));
    ok(`HOL: лист ${busy[0]}-го — «${busy[1]}», тип «Праздник»`, t.includes(busy[1]) && /Праздник/.test(t), t.slice(0, 160));
    await closeSheet(M.page);
  } else ok("HOL: месяц GEN не январь — лист Старого Нового года не проверяем", true);
  await setupTab(M.page);
  await openSec(M.page, "Правила смен");
  const h = await txt(M.page.locator("[data-holidays]"));
  ok("HOL: в «Правилах смен» — список праздников со Старым Новым годом", /^График знает праздники сам: 1–8 января с Рождеством, Старый Новый год 13 января/.test(h), h);
  await M.page.locator("[data-holidays]").scrollIntoViewIfNeeded(); await shot(M.page, "holidays");
  await openSec(M.page, "Правила смен");
});

await run("SINCE", async () => {
  if (!M) return ok("SINCE: нужен раздел SEAM", false);
  await openSec(M.page, "Сотрудники");
  await M.page.getByText("Громов", { exact: false }).first().click(); await sleep(600);
  const inp = M.page.locator('[data-staff-since="4"]');
  ok("SINCE: «В штате с месяца» — выбор месяца, «10:00» не показано как месяц", (await inp.count()) === 1 && (await inp.getAttribute("type")) === "month" && (await inp.inputValue()) === "",
    (await inp.count()) + " " + (await inp.getAttribute("type").catch(() => "")));
  await planTab(M.page);
  const r = await rows(M.page);
  ok("SINCE: Громов («10:00» в поле месяца) — в таблице", !!r["Громов"]);
  const [e1, e2] = noErr(M);
  ok("ERR: без ошибок в консоли", e1, e2);
});

await run("AUTO", async () => {
  S.cfg = clone({ ...CFG0, rules: { ...CFG0.rules, autoFill: true } }); S.months = { [PK]: prevPlan(), [CK]: curPlan() }; S.delayPrev = 2500;
  const A = await open();
  await nav(A.page, "schedule", 2600);
  await toNext(A.page);
  await toNext(A.page);
  await sleep(4500);
  const r = await rows(A.page);
  ok("AUTO: «Собирать сам» дождался конца прошлого месяца — Борисова и Власова продолжают 2/2", JSON.stringify(daysOf(r, "Борисова")) === JSON.stringify(expectDays(2))
    && JSON.stringify(daysOf(r, "Власова")) === JSON.stringify(expectDays(3)), daysOf(r, "Борисова").join(",") + " | " + daysOf(r, "Власова").join(","));
  const [e1, e2] = noErr(A);
  ok("AUTO: без ошибок в консоли", e1, e2);
  await A.ctx.close();
});

if (M) await M.ctx.close();
await browser.close(); server.close();
console.log(results.join("\n"));
console.log("\n" + results.filter((r) => r.startsWith("✓")).length + " из " + results.length + " проверок прошли");
