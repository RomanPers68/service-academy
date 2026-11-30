// v228 (Доп. 554): журнал сбоев с телефонов, порядок в базе, старые автопроверки и три правки вида. Владелец (30.11) на
// предложения: «Техника. Делаем все, кроме 2… И 5. Домен оставим на потом😉 Визуал. Все 3😉».
// Журнал — lib/fault-log.js, отправка — lib/supabase.js, список — ui/guide-faults.jsx, сервер — этап 79
// (tools/claude/sql/test79.sh). Обложка раздела по ширине телефона — lib/intro-video.js sectionPos, ui/module-menu.jsx;
// плавная смена кадра своим фото — ui/lesson-photo.jsx CoverPhoto; имена в графике — ui/schedule.jsx fullName.
// Старые автопроверки — tools/claude/e2e-sweep.mjs. В браузере: tools/claude/e2e-v228.mjs.
import { describe, it, expect, beforeEach } from "vitest";
import { readFileSync, readdirSync } from "node:fs";

const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), clear: () => m.clear() }; };
if (typeof globalThis.localStorage === "undefined") globalThis.localStorage = mem();
if (typeof globalThis.navigator === "undefined") globalThis.navigator = { userAgent: "node", onLine: true };

import { logFault, readFaults, flushFaults, installFaultLog, resourceFault, deviceLabel, _resetFaultLog, FAULT_KEY, FAULT_MAX, FAULT_SAME_MS, FAULT_KINDS } from "../lib/fault-log.js";
import { sectionPos, SECTION_BOX } from "../lib/intro-video.js";
import { INTRO_VIDEOS } from "../data/intro-videos.js";
import { faultWhen, faultSum, faultReader } from "../ui/guide-faults.jsx";
import { summaryOf, verdict, siteOf } from "../tools/claude/e2e-sweep.mjs";

const rd = (f) => readFileSync(f, "utf8");

describe("v228 · версия и журнал", () => {
  it("сборка v228, Дополнение 554 со словами владельца, строки не длиннее 120", () => {
    const n = Number(/· сборка v(\d+)/.exec(rd("ui/menu-trainer.jsx"))[1]);
    const max = Math.max(...readdirSync("tests").map((f) => { const m = /^v(\d+)\.test\.js$/.exec(f); return m ? Number(m[1]) : 0; }));
    expect(n).toBe(max);
    expect(max).toBeGreaterThanOrEqual(228);
    const c = rd("CHANGES.md"), part = c.slice(c.indexOf("# Дополнение 554"));
    expect(part).toMatch(/^# Дополнение 554 — .*\(v228\)/);
    for (const w of ["Делаем все, кроме 2", "lib/fault-log.js", "этап 79", "этап 78", "e2e-sweep.mjs", "Мария Ким", "e2e-v228.mjs"]) expect(part, w).toContain(w);
    for (const line of part.split("\n")) expect(line.length, line).toBeLessThanOrEqual(120);
    const tr = rd("tools/claude/README.md");
    for (const w of ["e2e-v228.mjs", "e2e-sweep.mjs", "sql/test79.sh"]) expect(tr, w).toContain(w);
  });
});

describe("v228 · журнал сбоев в телефоне (lib/fault-log.js)", () => {
  beforeEach(() => { localStorage.clear(); _resetFaultLog(); });
  it("пишем вид, что и где; чужой вид и пустой текст — нет", () => {
    expect(FAULT_KINDS).toEqual(["screen", "js", "video", "photo", "net", "server"]);
    expect(logFault("evil", "x")).toBe(null);
    expect(logFault("photo", "")).toBe(null);
    const r = logFault("photo", "Фото не загрузилось", "/storage/v1/object/public/x.jpg", 1000);
    expect(r).toMatchObject({ kind: "photo", what: "Фото не загрузилось", detail: "/storage/v1/object/public/x.jpg", at: 1000, last: 1000, cnt: 1 });
    expect(readFaults().length).toBe(1);
  });
  it("одинаковые за 10 минут — одна запись со счётчиком; позже — новая", () => {
    logFault("video", "Ролик не запустился", "host", 1000);
    logFault("video", "Ролик не запустился", "host", 2000);
    expect(readFaults()).toMatchObject([{ cnt: 2, at: 1000, last: 2000 }]);
    logFault("video", "Ролик не запустился", "host", 2000 + FAULT_SAME_MS + 1);
    expect(readFaults().length).toBe(2);
    logFault("video", "Ролик не запустился", "bar", 3000);
    expect(readFaults().length).toBe(3);
  });
  it("очередь — не больше 40, длинное обрезается", () => {
    for (let i = 0; i < 50; i++) logFault("net", "Запрос к базе оборвался", "fn" + i, i);
    expect(readFaults().length).toBe(FAULT_MAX);
    expect(readFaults()[0].detail).toBe("fn10");
    logFault("js", "x".repeat(500), "y".repeat(900), 99);
    const last = readFaults().slice(-1)[0];
    expect([last.what.length, last.detail.length]).toEqual([120, 300]);
  });
  it("отправка пачками по 10; ответ «ок» — пачку убираем; ошибка — копим", async () => {
    for (let i = 0; i < 23; i++) logFault("net", "Запрос к базе оборвался", "fn" + i, i);
    const got = [];
    installFaultLog(async (items) => { got.push(items.length); return { ok: true }; });
    expect(await flushFaults()).toBe(23);
    expect(got).toEqual([10, 10, 3]);
    expect(readFaults()).toEqual([]);
    logFault("js", "Ошибка в приложении", "a", 1);
    installFaultLog(async () => ({ ok: false, error: "auth" }));
    expect(await flushFaults()).toBe(0);
    expect(readFaults().length).toBe(1);
  });
  it("на сервере нет этапа 79 — копим и до перезапуска не спрашиваем", async () => {
    let calls = 0;
    installFaultLog(async () => { calls++; return { code: "PGRST202", message: "no function" }; });
    logFault("js", "Ошибка в приложении", "a", 1);
    await flushFaults(); await flushFaults();
    expect(calls).toBe(1);
    expect(readFaults().length).toBe(1);
  });
  it("без сети не отправляем", async () => {
    let calls = 0;
    installFaultLog(async () => { calls++; return { ok: true }; });
    logFault("js", "Ошибка в приложении", "a", 1);
    const was = navigator.onLine;
    Object.defineProperty(navigator, "onLine", { value: false, configurable: true });
    expect(await flushFaults()).toBe(0);
    Object.defineProperty(navigator, "onLine", { value: was, configurable: true });
    expect(calls).toBe(0);
  });
  it("картинка и ролик, что не загрузились, — свой вид; data: и blob: — не сбой", () => {
    expect(resourceFault({ target: { tagName: "IMG", src: "https://x/y.jpg" } })).toMatchObject({ kind: "photo", detail: "https://x/y.jpg" });
    expect(resourceFault({ target: { tagName: "VIDEO", currentSrc: "/video/intro-host.mp4" } })).toMatchObject({ kind: "video", what: "Ролик не загрузился" });
    expect(resourceFault({ target: { tagName: "SCRIPT", src: "/dist/x.js" } })).toMatchObject({ kind: "js", what: "Часть приложения не загрузилась" });
    expect(resourceFault({ target: { tagName: "IMG", src: "data:image/png;base64,xx" } })).toBe(null);
    expect(resourceFault({ target: { tagName: "VIDEO", src: "blob:https://x/1" } })).toBe(null);
    expect(resourceFault({ target: null })).toBe(null);
  });
  it("телефон коротко", () => {
    expect(deviceLabel("Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148", true)).toBe("iPhone · iOS 18.2 · ярлык");
    expect(deviceLabel("Mozilla/5.0 (iPhone; CPU iPhone OS 17_6_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.6 Mobile/15E148 Safari/604.1", false)).toBe("iPhone · iOS 17.6 · Safari");
    expect(deviceLabel("Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36", false)).toBe("Android 14 · Chrome");
    expect(deviceLabel("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36", false)).toBe("Windows · Chrome");
  });
});

describe("v228 · журнал: куда подключён", () => {
  it("запрос к базе оборвался — «Связь»; ошибка SQL — «База»; нет функции и своя отправка — не сбой", async () => {
    localStorage.clear(); _resetFaultLog();
    const { rpc } = await import("../lib/supabase.js");
    const was = globalThis.fetch;
    try {
      globalThis.fetch = () => Promise.reject(Object.assign(new Error("Load failed"), { name: "TypeError" }));
      await rpc("my_state", { p_token: "t" }).catch(() => {});
      await rpc("fault_log_add", { p_token: "t", p_items: [] }).catch(() => {});
      globalThis.fetch = () => Promise.resolve({ ok: true, status: 400, headers: { get: () => null }, json: () => Promise.resolve({ code: "P0001", message: "boom" }) });
      await rpc("chat_send", { p_token: "t" });
      globalThis.fetch = () => Promise.resolve({ ok: false, status: 404, headers: { get: () => null }, json: () => Promise.resolve({ code: "PGRST202", message: "no fn" }) });
      await rpc("new_fn", { p_token: "t" });
    } finally { globalThis.fetch = was; }
    const q = readFaults();
    expect(q.map((x) => [x.kind, x.what, x.detail.split(":")[0]])).toEqual([["net", "Запрос к базе оборвался", "my_state"], ["server", "База ответила ошибкой", "chat_send"]]);
  });
  it("экран упал — в журнал; ролик-знакомство: из памяти не пошёл, из сети завис, не запустился", () => {
    expect(rd("App.jsx")).toContain('logFault("screen", "Экран выдал ошибку", m + " · " +');
    expect(rd("main.jsx")).toContain('installFaultLog((items) => (saToken() ? rpc("fault_log_add", { p_token: saToken(), p_items: items }) : Promise.resolve(null)));');
    const V = rd("ui/intro-video.jsx");
    for (const w of ['logFault("video", "Ролик из памяти телефона не пошёл"', 'logFault("video", "Ролик из сети завис"', 'logFault("video", "Ролик не запустился"']) expect(V, w).toContain(w);
    expect(rd("vite.config.js")).toContain("define: { __SA_COMMIT__: JSON.stringify(String(process.env.VERCEL_GIT_COMMIT_SHA || \"\").slice(0, 7)) },");
  });
});

describe("v228 · «Журнал сбоев» в «Гиде» (ui/guide-faults.jsx)", () => {
  it("кому видно: администратор, старший, владелец", () => {
    expect(faultReader({ is_admin: true, position: "waiter" })).toBe(true);
    expect(faultReader({ position: "senior" })).toBe(true);
    expect(faultReader({ position: "Owner" })).toBe(true);
    expect(faultReader({ position: "manager" })).toBe(false);
    expect(faultReader(null)).toBe(false);
    expect(rd("ui/guide.jsx")).toContain("{faultReader(profile) ? <GuideFaults frost={frost} gold={gold} text={text} sub={sub} a11y={a11y} /> : null}");
  });
  it("когда и сводка", () => {
    const now = new Date(2026, 10, 30, 18, 0);
    expect(faultWhen(new Date(2026, 10, 30, 9, 5).toISOString(), now)).toBe("сегодня 9:05");
    expect(faultWhen(new Date(2026, 10, 29, 21, 40).toISOString(), now)).toBe("вчера 21:40");
    expect(faultWhen(new Date(2026, 10, 3, 14, 0).toISOString(), now)).toBe("03.11 14:00");
    expect(faultSum(null)).toBe("открой, чтобы посмотреть");
    expect(faultSum({ missing: true })).toBe("заработает после обновления базы");
    expect(faultSum({ ok: true, days: 7, total: 5, rows: [1, 2] })).toBe("за 7 дней: 5 сбоев, видов 2");
    expect(faultSum({ ok: true, days: 30, total: 0, rows: [] })).toBe("за 30 дней сбоев нет");
    expect(faultSum({ ok: false })).toBe("не загрузилось, открой ещё раз");
  });
  it("сервер: этап 79 — таблица, три функции, права; этап 78 — search_path и лишний индекс; оба в таблице этапов", () => {
    const s79 = rd("supabase/supabase-stage79-faults.sql"), s78 = rd("supabase/supabase-stage78-tidy.sql"), R = rd("supabase/README.md");
    expect(s79).toContain("create table if not exists sa_faults (");
    expect(s79).toContain("grant execute on function fault_log_add(text, jsonb), fault_log_list(text, int), fault_log_clear(text) to anon, authenticated;");
    expect(s78).toContain("alter function public._sa_queue_can(jsonb) set search_path to public;");
    expect(s78).toContain("drop index if exists public.idx_scores_user;");
    expect(rd("supabase/supabase-stage69-waiter-queue.sql")).toContain("returns boolean language sql immutable set search_path to public as $$");
    expect(R).toContain("| 87 | `supabase-stage78-tidy.sql` |");
    expect(R).toContain("| 88 | `supabase-stage79-faults.sql` |");
  });
});

describe("v228 · обложка раздела по ширине телефона", () => {
  const pct = (pos) => parseFloat(String(pos).split(" ")[1]) / 100;
  const at = (frac, w, pos) => { const hs = w * 16 / 9; return frac * hs - pct(pos) * (hs - SECTION_BOX.h); };
  it("на 360 px — как выбрал владелец; на 288–430 px глаза не ниже 102 px, подбородок не ниже 234 px", () => {
    expect(sectionPos(INTRO_VIDEOS["s0-1"])).toBe("50% 23%");
    for (const [id, v] of Object.entries(INTRO_VIDEOS)) for (const w of [288, 330, 361, 390, 398, 410, 430]) {
      const pos = sectionPos(v, w), half = (w * 16 / 9 - SECTION_BOX.h) / 200;   // положение — в целых процентах: ±полшага
      expect(at(v.face.chin, w, pos), id + " " + w).toBeLessThanOrEqual(SECTION_BOX.chin + half);
      expect(at(v.face.chin, w, pos), id + " " + w).toBeLessThan(242 - 4);   // строка «Урок 0 · 6 шагов» — на 242 px
      expect(at(v.face.eyes, w, pos), id + " " + w).toBeLessThanOrEqual(SECTION_BOX.eyes + half);
    }
    // широкий iPhone: раньше подбородок сезонного ролика был на 253 px — под строкой «Урок 0 · 6 шагов» (242 px)
    const hs0 = 360 * 16 / 9, old = (INTRO_VIDEOS["s0-1"].face.eyes * hs0 - 102) / (hs0 - 250);
    const hs = 408 * 16 / 9;
    expect(Math.round(INTRO_VIDEOS["s0-1"].face.chin * hs - old * (hs - 250))).toBeGreaterThan(242);
    expect(Math.round(at(INTRO_VIDEOS["s0-1"].face.chin, 408, sectionPos(INTRO_VIDEOS["s0-1"], 408)))).toBeLessThanOrEqual(234);
  });
  it("с печатью подбородок выше на 18 px; ширину меряем у самой обложки", () => {
    const M = rd("ui/module-menu.jsx");
    expect(M).toContain("sectionPos(introAny, coverW || SECTION_BOX.w, SECTION_BOX.h, sealed ? SECTION_BOX.chin - 18 : SECTION_BOX.chin)");
    expect(M).toContain("try { ro = new ResizeObserver(upd); ro.observe(el); } catch (e) { window.addEventListener(\"resize\", upd); }");
  });
  it("своё фото вместо кадра — одна обложка, кадр держится, пока фото едет; высота и шапка садятся плавно", () => {
    const M = rd("ui/module-menu.jsx"), P = rd("ui/lesson-photo.jsx");
    expect(M).toContain("const coverSrc = coverSrc0 || (covered ? keepSrc.current : \"\");");
    expect(M).toContain("<CoverPhoto src={coverSrc} wait={poster ? null : <PhotoWait />}");
    expect(P).toContain("style={typeof style === \"function\" ? style(l.src) : style}");
    const css = rd("ui/table-css.js");
    expect(css).toContain(".tbm-cover{transition:height .45s cubic-bezier(.25,.8,.25,1)}");
    expect(css).toContain("@media (prefers-reduced-motion:reduce){.tbm-cover,.tbm-menu.covered .tbm-head{transition:none}}");
  });
});

describe("v228 · имена в графике — как в карточке сотрудника", () => {
  it("старший смены и «кто со мной» — имя, потом фамилия", () => {
    const S = rd("ui/schedule.jsx");
    expect(S).toContain("const fullName = (full) => { const m = mateName(full, SUR_FIRST); return [m.first, m.sur].filter(Boolean).join(\" \") || String(full || \"\"); };");
    for (const w of ["lead={lead ? fullName(lead.name) : null}", "старший: {fullName(lead.name)}", "label={fullName(leadOn(d))}", "старший: {fullName(lead)}", "старший: {fullName(leadOn(today))}"]) expect(S, w).toContain(w);
    expect(S.split("label={fullName(x.name)}").length - 1).toBe(3);
  });
});

describe("v228 · старые автопроверки (tools/claude/e2e-sweep.mjs)", () => {
  it("итог набора — по любой из его строк итога", () => {
    expect(summaryOf("…\n12 из 14 проверок прошли")).toEqual({ passed: 12, total: 14 });
    expect(summaryOf("14 из 17 проверок пройдено")).toEqual({ passed: 14, total: 17 });
    expect(summaryOf("\nпроверок: 7, ✓ 7, ✗ 0")).toEqual({ passed: 7, total: 7 });
    expect(summaryOf("\nпроверок: 9, прошло 8, упало 1")).toEqual({ passed: 8, total: 9 });
    expect(summaryOf("\nитого: 6 ✓, 0 ✗")).toEqual({ passed: 6, total: 6 });
    expect(summaryOf("\nитого: ✓ 5, ✗ 2")).toEqual({ passed: 5, total: 7 });
    expect(summaryOf("\nитого: ✓ 5")).toEqual({ passed: 5, total: 5 });
    expect(summaryOf("Error: Cannot find module")).toBe(null);
    expect(verdict("✗ a\n1 из 2 проверок прошли", 0, false)).toMatchObject({ state: "fail", passed: 1, total: 2, fails: ["✗ a"] });
    expect(verdict("boom", 1, false).state).toBe("crash");
    expect(verdict("", null, true).state).toBe("timeout");
  });
  it("сборка набора — из его строки по умолчанию: демо или сайт", () => {
    expect(siteOf('const SITE = process.env.E2E_SITE || "/home/claude/preview/demo", PORT')).toMatch(/demo/);
    expect(siteOf('const SITE = process.env.E2E_SITE || "/home/claude/preview/site", PORT')).toMatch(/site/);
    expect(siteOf("нет строки")).toBe(null);
  });
});
