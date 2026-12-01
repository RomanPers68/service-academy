// v232 (Доп. 558): вторая часть ответа на разбор 01.12 — визуал и техника. Подписи от 13 px на главной, «Смене», «Команде»
// и «Я»; треки обучения на низком экране над нижним меню; частые дела смены кнопками в карточке; разделы группы в две
// строки; экраны урока своей частью сборки (фоном после главной); второй пакет старта (этап 82). Владелец: «Обучение,
// визуал, техника. Все три подходят… Если то что ты предложил ничего не поломает, то давай сделаем».
import { describe, it, expect, beforeEach } from "vitest";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { look232Css, V232_SCREENS, V232_SIZES, V232_KEEP, LOOK_V232_CSS, ensureLookV232Css } from "../ui/look-v232.js";
import { FIT_ITEMS, fitNext, FIT_ABOVE } from "../lib/home-fit.js";
import { ShiftQuick, ShiftHero } from "../ui/home-hubs.jsx";
import { rpc, startBoot, bootActive, BOOT_FNS, BOOT_MORE_FNS, BOOT_TTL_MS, _resetBoot } from "../lib/supabase.js";

const rd = (f) => readFileSync(f, "utf8");

// ── стенд для второго пакета: память телефона и сеть (как в v64) ────────────────────────────────────────────
const store = new Map();
globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
let calls = [], answers = {};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
globalThis.fetch = async (url, init) => {
  const fn = String(url).split("/rpc/")[1];
  const body = init && init.body ? JSON.parse(init.body) : {};
  calls.push({ fn, body });
  await sleep(2);
  const a = answers[fn];
  const res = typeof a === "function" ? a(body) : a;
  if (res === "http500") return { ok: false, status: 500, json: async () => ({ message: "boom" }) };
  return { ok: true, status: 200, json: async () => (res === undefined ? null : res) };
};
const sent = (fn) => calls.filter((c) => c.fn === fn).length;
const MORE = {
  cms_list_lessons: [{ id: "c1", title: "Как мы встречаем", restaurant: "Тест" }],
  concept_get: { ok: true, items: [{ id: 1, title: "О нас" }] },
  staff_photos: { ok: true, items: [{ id: "u1", ver: "v1" }] },
  lesson_photos: { ok: true, items: [] },
  chat_unread: { ok: false, error: "boot", message: "boom" },   // часть упала на сервере
  // qday_inbox — части нет (функции нет на сервере)
};
beforeEach(() => {
  store.clear(); calls = []; _resetBoot();
  answers = {
    app_bootstrap: { ok: true, v: 1, at: "2026-12-01T00:00:00Z", parts: { whoami: { ok: true, employee: { id: "u1" } }, my_state: { ok: true, v: 2 } } },
    app_boot_more: { ok: true, v: 1, at: "2026-12-01T00:00:00Z", parts: MORE },
    cms_list_lessons: [{ id: "direct" }], concept_get: { ok: true, direct: true }, staff_photos: { ok: true, direct: true },
    chat_unread: { ok: true, direct: true }, qday_inbox: { ok: true, direct: true }, lesson_photos: { ok: true, direct: true },
  };
});

describe("v232 · версия и журнал", () => {
  it("сборка v232, Дополнение 558 со словами владельца, строки не длиннее 120", () => {
    // видимая сборка — последняя версия с тестом (как в v230): следующая версия поднимет её, этот тест не сломается
    const n = Number(/· сборка v(\d+)/.exec(rd("ui/menu-trainer.jsx"))[1]);
    const max = Math.max(...readdirSync("tests").map((f) => { const m = /^v(\d+)\.test\.js$/.exec(f); return m ? Number(m[1]) : 0; }));
    expect(n).toBe(max);
    expect(n).toBeGreaterThanOrEqual(232);
    const c = rd("CHANGES.md"), part = c.slice(c.indexOf("# Дополнение 558"));
    expect(part).toMatch(/^# Дополнение 558 — .*\(v232\)/);
    for (const w of ["Все три подходят", "ничего не поломает", "13 px", "этап 82", "Пожелания", "Отдать смену", "app_boot_more", "фоном"]) expect(part, w).toContain(w);
    const own = part.slice(0, part.indexOf("\n# Дополнение", 10) > 0 ? part.indexOf("\n# Дополнение", 10) : part.length);
    for (const line of own.split("\n")) expect(line.length, line).toBeLessThanOrEqual(120);
  });
});

describe("v232 · подписи от 13 px на вкладках (ui/look-v232.js)", () => {
  it("четыре вкладки, только внутри экрана, мелкие размеры поднимаются, значки в кружках — нет", () => {
    expect(V232_SCREENS).toEqual(["roleSelect", "shift", "teamHub", "me"]);
    const css = look232Css();
    for (const s of V232_SCREENS) expect(css).toContain(`html[data-sa-screen="${s}"] .sa-tabpad [style*="font-size: 11px"]`);
    expect(css).toContain("{font-size:13px!important}");
    expect(css).toContain("{font-size:11px!important}");   // 10 → 11: счётчики и дни недели — на пиксель
    // 13 px и крупнее не трогаем
    expect(V232_SIZES.map((x) => x[0])).not.toContain("13px");
    for (const [from, to] of V232_SIZES) expect(parseFloat(to)).toBeGreaterThan(parseFloat(from));
    for (const k of ["[data-stop-badge]", "[data-track-pct]", "[data-step-dots] *", "[data-when]"]) {
      expect(V232_KEEP).toContain(k);
      expect(css).toContain(":not(" + k + ")");
    }
    // нижнее меню и «Для чтения» (свои размеры от 13,5) правила не задевают
    expect(css).not.toMatch(/sa-tabbar|data-tab-bar/);
    expect(LOOK_V232_CSS).toContain(css);
  });
  it("тег ставится один раз; App ставит экран атрибутом на <html>; правила подключены рядом с v146", () => {
    const added = [];
    const doc = { getElementById: (id) => added.find((x) => x.id === id) || null, createElement: () => ({}), head: { appendChild: (x) => added.push(x) } };
    globalThis.document = doc;
    ensureLookV232Css(); ensureLookV232Css();
    delete globalThis.document;
    expect(added.length).toBe(1);
    expect(added[0].id).toBe("sa-look-v232-css");
    const app = rd("App.jsx");
    expect(app).toContain('document.documentElement.setAttribute("data-sa-screen", screen)');
    // и в запасном виде «как сейчас» (без ensureLookCss): размер текста от вида не зависит
    expect(app).toContain('import { ensureLookV232Css } from "./ui/look-v232";');
    expect(app).toMatch(/if \(on\) ensureLookCss\(\);[\s\S]{0,260}\n\s*ensureLookV232Css\(\);/);
    const L = rd("ui/home-look.jsx");
    expect(L).toContain('import { ensureLookV232Css } from "./look-v232";');
    expect(L).toMatch(/ensureLookV146Css\(\);[\s\S]{0,200}ensureLookV232Css\(\);/);
  });
});

describe("v232 · главная на низком экране (lib/home-fit.js)", () => {
  it("логотип сжимается до 56 px; не влезает и при k = 1 — остаётся компактной (k = 1), а не прежней", () => {
    expect(FIT_ITEMS.logoH).toEqual([121, 56]);
    expect(fitNext(0, 400)).toBe(1);
    expect(fitNext(0.6, 300)).toBe(1);
    expect(fitNext(0, FIT_ABOVE / 2)).toBe(0.5);
    // влезает с запасом — разжимаемся, как раньше
    expect(fitNext(1, -40)).toBeLessThan(1);
  });
});

describe("v232 · частые дела смены кнопками (ShiftQuick)", () => {
  const Q = [{ key: "sch", label: "График", onClick: () => {} }, { key: "wish", label: "Пожелания", onClick: () => {} },
    { key: "swap", label: "Отдать смену", onClick: () => {} }, null];
  it("кнопки в карточке смены, пустые пропускаются; без списка — ничего", () => {
    const html = renderToStaticMarkup(React.createElement(ShiftQuick, { a11y: false, quick: Q }));
    expect(html).toContain('data-shift-quick="3"');
    for (const k of ["sch", "wish", "swap"]) expect(html).toContain(`data-shift-quick-btn="${k}"`);
    expect(html).toContain("Отдать смену");
    expect(html).toContain('aria-label="Частые дела смены"');
    expect(renderToStaticMarkup(React.createElement(ShiftQuick, { quick: [] }))).toBe("");
    expect(renderToStaticMarkup(React.createElement(ShiftQuick, { quick: [{ key: "x", label: "Без действия" }] }))).toBe("");
    const hero = renderToStaticMarkup(React.createElement(ShiftHero, { a11y: false, onOpen: () => {}, quick: Q }));
    expect(hero).toContain("data-shift-quick");
    expect(renderToStaticMarkup(React.createElement(ShiftHero, { a11y: false, onOpen: () => {} }))).not.toContain("data-shift-quick");
  });
  it("App: «Пожелания» открывает график на пожеланиях, «Отдать смену» — на «Сегодня», «Опаздываю» — только в день смены", () => {
    const app = rd("App.jsx");
    expect(app).toContain('{ key: "wish", label: "Пожелания", onClick: () => { setSchedWish(true); navigate("schedule"); } }');
    expect(app).toContain('{ key: "swap", label: "Отдать смену", onClick: () => { setSchedToday(true); navigate("schedule"); } }');
    expect(app).toContain('lateOn && shiftToday && !shiftToday.off ? { key: "late", label: "Опаздываю", onClick: openLate } : null');
    expect(app).toContain("startWish={schedWish}");
    expect(app).toContain('if (screen !== "schedule") { setSchedToday(false); setSchedWish(false); }');
    const sch = rd("ui/schedule.jsx");
    expect(sch).toContain("startToday = false, startWish = false }) {");
    expect(sch).toContain("React.useState(!!startWish)");
    expect(sch).toContain('if (startWish) return "list";');
    // вид «списком» только на этот заход: свой выбор не перезаписываем
    expect(sch).not.toMatch(/startWish[^\n]*localStorage\.setItem\("sa_sched_view"/);
    expect(sch).toContain('data-wish-card=""');
  });
  it("разделы свёрнутой группы — до двух строк, без обрыва посреди слова в одну строку", () => {
    const h = rd("ui/home-hubs.jsx");
    expect(h).toMatch(/data-hub-preview="" style=\{\{ display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: 2, fontSize: 12\.5/);
  });
});

describe("v232 · экраны урока своей частью сборки (App.jsx, ui/table-load.js)", () => {
  it("урок, трек, раздел, ошибки, глоссарий — лениво, под Suspense; основной код их не тянет", () => {
    const app = rd("App.jsx");
    expect(app).not.toMatch(/import \{[^}]*LessonScreen[^}]*\} from "\.\/ui\/screens-learning"/);
    expect(app).toContain('const learnScreens = () => retryImport(() => import("./ui/screens-learning"));');
    for (const n of ["MistakesScreen", "HomeScreen", "LessonScreen", "GlossaryScreen", "ModuleScreen"]) {
      expect(app).toContain(`const ${n} = lazy(() => learnScreens().then(m => ({ default: m.${n} })));`);
      expect(app).toMatch(new RegExp(`<Suspense fallback=\\{<ScreenLoader T=\\{T\\} />\\}><${n} `));
    }
  });
  it("фоном через 2,5 с после входа, на бережной сети — нет; «у стола» — отдельным модулем", () => {
    const app = rd("App.jsx");
    expect(app).toMatch(/setTimeout\(\(\) => \{ try \{ if \(!leanNet\(\)\) prefetchLearn\(\); \} catch \(e\) \{\} \}, 2500\)/);
    expect(app).toContain('import { loadTable, useTableModule } from "./ui/table-load";');
    expect(existsSync("ui/table-load.js")).toBe(true);
    const tl = rd("ui/table-load.js");
    expect(tl).toContain('import("./table")');
    expect(rd("ui/screens-learning.jsx")).toContain('import { loadTable, useTable, useTableModule, tableModNow } from "./table-load";');
  });
});

describe("v232 · второй пакет старта (lib/supabase.js, этап 82)", () => {
  it("списки: первый пакет без своих уроков, второй — шесть функций главной", () => {
    expect(BOOT_FNS).not.toContain("cms_list_lessons");
    expect(BOOT_MORE_FNS).toEqual(["cms_list_lessons", "concept_get", "staff_photos", "lesson_photos", "chat_unread", "qday_inbox"]);
    for (const f of BOOT_MORE_FNS) expect(BOOT_FNS).not.toContain(f);
  });
  it("старт: оба пакета уходят сразу, рядом; части второго — без своих запросов", async () => {
    startBoot("tok");
    const [cms, con, sp] = await Promise.all([rpc("cms_list_lessons", { p_token: "tok" }), rpc("concept_get", { p_token: "tok" }), rpc("staff_photos", { p_token: "tok" })]);
    expect(calls.slice(0, 2).map((c) => c.fn)).toEqual(["app_bootstrap", "app_boot_more"]);
    expect(calls[1].body).toEqual({ p_token: "tok" });
    expect(cms[0].title).toBe("Как мы встречаем");
    expect(con.items[0].title).toBe("О нас");
    expect(sp.items[0].ver).toBe("v1");
    expect(sent("cms_list_lessons") + sent("concept_get") + sent("staff_photos")).toBe(0);
  });
  it("свои уроки больше не ждут первый пакет", async () => {
    const orig = globalThis.fetch;
    let release = null;
    globalThis.fetch = async (url, init) => {
      if (String(url).endsWith("/rpc/app_bootstrap")) {
        calls.push({ fn: "app_bootstrap", body: {} });
        await new Promise((r) => { release = r; });
        return { ok: true, status: 200, json: async () => null };
      }
      return orig(url, init);
    };
    try {
      startBoot("tok");
      const cms = await rpc("cms_list_lessons", { p_token: "tok" });
      expect(cms[0].id).toBe("c1");
      expect(release).not.toBe(null);   // первый пакет ещё в пути, а свои уроки уже здесь
    } finally { if (release) release(); globalThis.fetch = orig; }
  });
  it("часть упала, части нет — функция зовётся напрямую; каждая часть выдаётся один раз", async () => {
    startBoot("tok");
    const [cu, qi] = await Promise.all([rpc("chat_unread", { p_token: "tok" }), rpc("qday_inbox", { p_token: "tok" })]);
    expect(cu.direct).toBe(true); expect(qi.direct).toBe(true);
    await rpc("lesson_photos", { p_token: "tok" });
    const again = await rpc("lesson_photos", { p_token: "tok" });
    expect(again.direct).toBe(true);
    expect(sent("lesson_photos")).toBe(1);
  });
  it("«О нас» другого заведения (второй параметр) — мимо пакета; чужой токен и срок — тоже", async () => {
    startBoot("tok");
    expect(bootActive("concept_get", { p_token: "tok", p_restaurant: "Другое" })).toBe(false);
    expect(bootActive("concept_get", { p_token: "other" })).toBe(false);
    expect(bootActive("concept_get", { p_token: "tok" }, Date.now() + BOOT_TTL_MS + 1)).toBe(false);
    expect(bootActive("concept_get", { p_token: "tok" })).toBe(true);
    const r = await rpc("concept_get", { p_token: "tok", p_restaurant: "Другое" });
    expect(r.direct).toBe(true);
  });
  it("этапа 82 нет (PGRST202): всё по сети, отметка sa_boot_more_missing, сутки второй пакет не зовём; первый — как был", async () => {
    answers.app_boot_more = { code: "PGRST202", message: "Could not find the function" };
    startBoot("tok");
    expect((await rpc("cms_list_lessons", { p_token: "tok" }))[0].id).toBe("direct");
    expect(Number(store.get("sa_boot_more_missing"))).toBeGreaterThan(0);
    expect(store.get("sa_boot_missing")).toBe(undefined);
    calls = []; _resetBoot();
    startBoot("tok");
    await rpc("whoami", { p_token: "tok" });
    expect(sent("app_bootstrap")).toBe(1);
    expect(sent("app_boot_more")).toBe(0);
    expect(bootActive("staff_photos", { p_token: "tok" })).toBe(false);   // пакета нет — функция по сети сразу
    _resetBoot(); calls = [];
    startBoot("tok", Date.now() + 86400000 + 1);   // через сутки — снова пробуем
    await sleep(5);
    expect(sent("app_boot_more")).toBe(1);
  });
  it("второй пакет ответил ошибкой HTTP — откат на отдельные запросы, первый пакет не страдает", async () => {
    answers.app_boot_more = "http500";
    startBoot("tok");
    const [who, sp] = await Promise.all([rpc("whoami", { p_token: "tok" }), rpc("staff_photos", { p_token: "tok" })]);
    expect(who.employee.id).toBe("u1");
    expect(sp.direct).toBe(true);
    expect(sent("whoami")).toBe(0);
  });
});

describe("v232 · этап 82 на сервере", () => {
  it("app_boot_more: права того, кто зовёт, шесть частей, свои уроки массивом, ошибка части — boot, права anon", () => {
    const sql = rd("supabase/supabase-stage82-boot-more.sql");
    expect(sql).toContain("create or replace function public.app_boot_more(p_token text)");
    expect(sql).toContain("security invoker");
    expect(sql).not.toContain("security definer");
    expect(sql).toContain("array['cms_list_lessons','concept_get','staff_photos','lesson_photos','chat_unread','qday_inbox']");
    for (const f of BOOT_MORE_FNS) expect(sql).toContain(`'${f}'`);
    expect(sql).toContain("coalesce(json_agg(t), ''[]''::json)::jsonb from public.cms_list_lessons($1::%s) t");
    expect(sql).toContain("p.pronargs - p.pronargdefaults <= 1");
    expect(sql).toContain("'error', 'boot'");
    expect(sql).toContain("grant execute on function public.app_boot_more(text) to anon, authenticated;");
    expect(sql).toContain("notify pgrst, 'reload schema';");
    // первый пакет (этап 27) не меняется
    expect(sql).not.toContain("function public.app_bootstrap");
  });
  it("README, «Сервер» и проверка на базе", () => {
    const md = rd("supabase/README.md");
    expect(md).toMatch(/^\| 91 \| `supabase-stage82-boot-more\.sql` \|/m);
    expect(md).toContain("**Этап 82** (`supabase-stage82-boot-more.sql`, v232)");
    expect(rd("lib/server-check.js")).toContain('{ n: "82", file: "supabase-stage82-boot-more.sql"');
    expect(rd("lib/server-check.js")).toContain('fn: "app_boot_more" }');
    const t = rd("tools/claude/sql/test82.sh");
    expect(t).toContain("app_boot_more");
    expect(t).toContain("как прямой вызов");
    // стенд e2e знает второй пакет: свои уроки едут в нём
    expect(rd("tools/claude/e2e-v64.mjs")).toContain('if (fn === "app_boot_more")');
  });
});
