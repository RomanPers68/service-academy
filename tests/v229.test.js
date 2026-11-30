// v229 (Доп. 555): уведомления на iPhone. Владелец (30.11): «Мы можем добавить возможность
// отвечать с шторки уведомления? И что бы его можно было просмотреть полностью не заходя в приложение? И нужно наделать
// его более красивым. Так же когда хостес зовет к столу, мы можем добавить в эту шторку кнопку «иду»?… Эта задача, если
// выполнима, то напоследок». Кнопок и ответа под уведомлением iPhone веб-приложениям не даёт (только Android); что можно —
// здесь: текст целиком и по строкам (этап 80, lib/push-text.js, функция push-send), строка «Нажми, чтобы ответить «Иду»»
// вместо кнопок (public/sw.js), подсказка в «Напоминаниях» (ui/push-block.jsx). Сервер — tools/claude/sql/test80.sh, в
// браузере — tools/claude/e2e-v229.mjs.
import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import vm from "node:vm";
import { pushTextOf, pushBody, PUSH_BODY } from "../lib/push-text.js";
import { makeServer } from "../tools/claude/demo-app/fake-server.js";
import { pushOnIos, PUSH_IOS_NOTE } from "../lib/push.js";
import { payloadOf, PAYLOAD_MAX } from "../supabase/functions/push-send/index.ts";

const rd = (f) => readFileSync(f, "utf8");
const bytes = (s) => new TextEncoder().encode(s).length;
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1";
const ANDROID = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36";
const MAC_SAFARI = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Safari/605.1.15";

describe("v229 · версия и журнал", () => {
  it("сборка v229, Дополнение 555 со словами владельца, строки не длиннее 120; описания проверок", () => {
    const n = Number(/· сборка v(\d+)/.exec(rd("ui/menu-trainer.jsx"))[1]);
    const max = Math.max(...readdirSync("tests").map((f) => { const m = /^v(\d+)\.test\.js$/.exec(f); return m ? Number(m[1]) : 0; }));
    expect(n).toBe(max);
    expect(max).toBeGreaterThanOrEqual(229);
    const c = rd("CHANGES.md"), part = c.slice(c.indexOf("# Дополнение 555"));
    expect(part).toMatch(/^# Дополнение 555 — .*\(v229\)/);
    for (const w of ["отвечать с шторки", "кнопку «иду»", "этап 80", "public/sw.js", "Нажми, чтобы ответить «Иду»", "push-send", "Telegram", "e2e-v229.mjs",
      "tools/claude/sql/test80.sh"]) expect(part, w).toContain(w);
    for (const line of part.split("\n")) expect(line.length, line).toBeLessThanOrEqual(120);
    const tr = rd("tools/claude/README.md");
    for (const w of ["e2e-v229.mjs", "sql/test80.sh"]) expect(tr, w).toContain(w);
    expect(rd("supabase/README.md")).toContain("| 89 | `supabase-stage80-push-full.sql` |");
  });
});

describe("v229 · текст уведомления целиком и по строкам (lib/push-text.js, как этап 80)", () => {
  it("вызов к столу — «кто зовёт» заголовком, куда — ниже", () => {
    expect(pushTextOf("Мария зовёт тебя: к столу 5")).toEqual({ t: "Мария зовёт тебя", b: "К столу 5", m: false });
    expect(pushTextOf("Ольга зовёт официанта: гость ждёт")).toEqual({ t: "Ольга зовёт официанта", b: "Гость ждёт", m: false });
    expect(pushTextOf("Итог: всё")).toEqual({ t: "Итог: всё", b: "", m: false });   // короткая строка с двоеточием — как была
  });
  it("строки остаются строками: личное, ответ, бот", () => {
    expect(pushTextOf("Анна С. пишет тебе:\nЗавтра банкет\n\n  Приходи к 10:00 ")).toEqual({ t: "Анна С.", b: "Завтра банкет\nПриходи к 10:00", m: true });
    expect(pushTextOf("Пётр О. отвечает тебе в «Вся команда»:\nДа\nвозьму").b).toBe("Пётр О. отвечает тебе: Да\nвозьму");
    expect(pushTextOf("Дарья Л. опаздывает на 20 минут: будет в 12:20 (смена с 12:00).\n«автобус сломался»").b).toBe("Будет в 12:20, смена с 12:00\n«автобус сломался»");
  });
  it("не больше 12 строк, 900 знаков и 2400 байт", () => {
    expect(PUSH_BODY).toEqual({ chars: 900, lines: 12, bytes: 2400 });
    const many = pushTextOf("Итог\n" + Array.from({ length: 15 }, (_, i) => "строка " + (i + 1)).join("\n")).b.split("\n");
    expect(many.length).toBe(12); expect(many[11]).toBe("…"); expect(many[10]).toBe("строка 11");
    const long = pushTextOf("Заголовок\n" + "слово ".repeat(200)).b;
    expect(Array.from(long).length).toBeLessThanOrEqual(900); expect(long.endsWith("слово…")).toBe(true);
    const fun = pushTextOf("Заголовок\n" + "😀 ".repeat(700)).b;
    expect(bytes(fun)).toBeLessThanOrEqual(2400); expect(fun.endsWith("…")).toBe(true);
  });
});

describe("v229 · сообщение из чата — целиком и по строкам (pushBody, как _sa_push_body этапа 80; демо-сервер)", () => {
  it("строки, пробелы, CRLF; длинное — по слову и «…»; пусто — пустая строка", () => {
    expect(pushBody("  Строка   1 \r\n\r\n Строка 2\t\tконец ", 900)).toBe("Строка 1\nСтрока 2 конец");
    const l = pushBody("слово ".repeat(200), 900);
    expect(Array.from(l).length).toBeLessThanOrEqual(900); expect(l.endsWith("слово…")).toBe(true);
    expect(pushBody(" \n ", 900)).toBe(""); expect(pushBody(null, 900)).toBe("");
  });
  it("демо: личное в три строки и вызов к столу — как на сервере", () => {
    const PEOPLE = [{ id: "u-m", name: "Мария", surname: "Ким", restaurant: "R", position: "manager", is_admin: true }, { id: "e-a", name: "Анна", surname: "Смирнова", restaurant: "R", position: "waiter" },
      { id: "e-o", name: "Ольга", surname: "Лис", restaurant: "R", position: "hostess" }];
    const pushes = [];
    const s = makeServer({ today: "2026-11-30", rest: "R", people: PEOPLE, tok: { tm: "u-m", ta: "e-a", to: "e-o" }, sstaff: [], cfg: { shifts: [], staff: [] }, plan: {}, menu: [],
      tgLinked: ["u-m", "e-a"], pushSubs: ["e-a"], push: (to, n) => pushes.push({ to, ...n }) });
    const dm = s.rpc("chat_dm", { p_token: "tm", p_emp: "e-a" });
    s.rpc("chat_send", { p_token: "tm", p_chat: dm.chat.id, p_body: "Завтра банкет.\nПриходи к 10:00\n\n  Форма — белая " });
    expect(pushes.find((x) => x.to === "e-a")).toMatchObject({ t: "Мария Ким", b: "Завтра банкет.\nПриходи к 10:00\nФорма — белая" });
    pushes.length = 0;
    s.rpc("chat_call", { p_token: "to", p_who: "person", p_emp: "e-a", p_why: "table", p_table: "5", p_text: "" });
    const c = pushes.find((x) => x.to === "e-a");
    expect(c).toMatchObject({ t: "Ольга зовёт тебя", b: "К столу 5" });
    expect(c.a).toEqual([{ a: "cg", t: "Иду" }]);
  });
});

describe("v229 · сервис-воркер: на iPhone кнопок нет — строка, что сделает касание", () => {
  const load = (ua, o = {}) => {
    const H = {}, shown = [];
    const self = {
      addEventListener: (k, f) => { H[k] = f; },
      registration: { showNotification: (t, op) => { if (o.noActions && op.actions) return Promise.reject(new TypeError("actions")); shown.push([t, op]); return Promise.resolve(); },
        getNotifications: async () => [] },
      navigator: { userAgent: ua, setAppBadge: () => Promise.resolve(), clearAppBadge: () => Promise.resolve() },
      clients: { matchAll: async () => [], openWindow: async () => {} }, location: { origin: "https://app.example" }, skipWaiting: () => {},
    };
    if (o.maxActions !== undefined) self.Notification = { maxActions: o.maxActions };
    vm.runInNewContext(rd("public/sw.js"), { self, caches: {}, fetch: async () => ({}), URL, Response, Request, console, Promise, setTimeout: (f) => f(), Math, JSON, String, Number, Array });
    const run = async (k, ev) => { let p = null; H[k]({ ...ev, waitUntil: (x) => { p = x; } }); await p; };
    return { shown, run };
  };
  const data = (o) => ({ json: () => o, text: () => JSON.stringify(o) });
  const K = "e".repeat(64), U = "https://gvx.supabase.co/functions/v1/push-send?act=1";
  const CALL = { t: "Ольга зовёт тебя", b: "К столу 5", go: "chat_1_9", badge: 1, k: K, u: U, a: [{ a: "cg", t: "Иду" }, { a: "cg", t: "Занят, передать дальше" }] };
  const MSG = { t: "Вся команда · 2 новых", b: "Пётр О.: ок", go: "chat_1_5_r", c: 1, k: K, u: U, a: [{ a: "reply", t: "Ответить" }, { a: "read", t: "Прочитано" }] };
  it("iPhone: вызов — «Нажми, чтобы ответить «Иду»», кнопок и ключа нет; касание откроет вызов", async () => {
    const s = load(IPHONE);
    await s.run("push", { data: data(CALL) });
    const [t, o] = s.shown[0];
    expect(t).toBe("Ольга зовёт тебя");
    expect(o.body).toBe("К столу 5\nНажми, чтобы ответить «Иду»");
    expect(o.actions).toBe(undefined);
    expect(o.data).toMatchObject({ go: "chat_1_9", k: "", u: "" });
  });
  it("iPhone: сообщение — «Нажми, чтобы ответить»; смена — «забрать смену», «Выйду», «Принято»; без кнопок — без строки", async () => {
    const s = load(IPHONE);
    await s.run("push", { data: data(MSG) });
    expect(s.shown[0][1].body).toBe("Пётр О.: ок\nНажми, чтобы ответить");
    await s.run("push", { data: data({ t: "Пётр О. отдаёт смену", b: "Суббота, 8 ноября", k: K, u: U, a: [{ a: "ct", t: "Забрать" }] }) });
    expect(s.shown[1][1].body).toBe("Суббота, 8 ноября\nНажми, чтобы забрать смену");
    await s.run("push", { data: data({ t: "Мария К. ищет официанта в смену", b: "Пятница", k: K, u: U, a: [{ a: "ct", t: "Выйду" }] }) });
    expect(s.shown[2][1].body).toBe("Пятница\nНажми, чтобы ответить «Выйду»");
    await s.run("push", { data: data({ t: "Дарья Л. опаздывает на 20 минут", b: "", k: K, u: U, a: [{ a: "cl", t: "Принято" }] }) });
    expect(s.shown[3][1].body).toBe("Нажми, чтобы ответить «Принято»");
    await s.run("push", { data: data({ t: "Через час смена", b: "Разминка до смены", go: "warmup" }) });
    expect(s.shown[4][1].body).toBe("Разминка до смены");
  });
  it("Safari на Mac и maxActions = 0 — так же; Android — кнопки, без строки", async () => {
    const mac = load(MAC_SAFARI);
    await mac.run("push", { data: data(CALL) });
    expect(mac.shown[0][1].actions).toBe(undefined); expect(mac.shown[0][1].body).toMatch(/\nНажми, чтобы ответить «Иду»$/);
    const zero = load(ANDROID, { maxActions: 0 });
    await zero.run("push", { data: data(CALL) });
    expect(zero.shown[0][1].actions).toBe(undefined);
    const and = load(ANDROID, { maxActions: 2 });
    await and.run("push", { data: data(CALL) });
    expect(and.shown[0][1].body).toBe("К столу 5");
    expect(and.shown[0][1].actions).toEqual([{ action: "cg", title: "Иду" }, { action: "cg", title: "Занят, передать дальше" }]);
    expect(and.shown[0][1].data).toMatchObject({ k: K, u: U });
  });
  it("кнопки не встали — текст со строкой касания; текст до 1000 знаков, переводы строк как есть", async () => {
    const s = load(ANDROID, { noActions: true });
    await s.run("push", { data: data(CALL) });
    expect(s.shown[0][1].body).toBe("К столу 5\nНажми, чтобы ответить «Иду»");
    const l = load(ANDROID);
    await l.run("push", { data: data({ t: "Т", b: "а".repeat(1500) }) });
    expect(l.shown[0][1].body.length).toBe(1000);
    await l.run("push", { data: data({ t: "Т", b: "😀".repeat(1200) }) });   // по знакам, а не по половинкам смайла
    expect(Array.from(l.shown[1][1].body).length).toBe(1000); l.shown.splice(1, 1);
    await l.run("push", { data: data({ t: "Т", b: "раз\r\nдва\rтри" }) });
    expect(l.shown[1][1].body).toBe("раз\nдва\nтри");
  });
});

describe("v229 · функция push-send: текст до 1000 знаков, всё уведомление — до 3400 байт", () => {
  it("длинный текст проходит; смайлы — короче, по слову и «…»", () => {
    expect(PAYLOAD_MAX).toBe(3400);
    const p = JSON.parse(payloadOf({ t: "Т", b: "б".repeat(900) }));
    expect(p.b.length).toBe(900);
    // иероглиф — 3 байта: 120 в заголовке и 1000 в тексте — больше 3400 байт
    const big = payloadOf({ t: "漢".repeat(120), b: "漢".repeat(1000), go: "chat_1_2", c: 1, k: "e".repeat(64), a: [{ a: "reply", t: "Ответить" }] },
      "https://x.supabase.co/functions/v1/push-send?act=1");
    expect(bytes(big)).toBeLessThanOrEqual(3400);
    expect(JSON.parse(big).b.endsWith("…")).toBe(true);
    expect(JSON.parse(big).a).toEqual([{ a: "reply", t: "Ответить" }]);
    const emo = payloadOf({ t: "Т", b: "😀".repeat(1200) });   // смайл — 4 байта: короче, и смайл не рвётся пополам
    expect(bytes(emo)).toBeLessThanOrEqual(3400); expect(JSON.parse(emo).b.endsWith("😀…")).toBe(true);
    expect(/\\ud[89ab]/i.test(emo)).toBe(false);
    expect(rd("supabase/functions/push-send/index.ts")).toContain("const p: Record<string, unknown> = { t: cp(it.t || \"Service Academy\", 120), b: cp(it.b, 1000) };");
  });
});

describe("v229 · «Напоминания» → «На телефон»: как читать уведомление на iPhone", () => {
  it("iPhone (и iPad) — подсказка; Android — нет", () => {
    expect(pushOnIos({ navigator: { userAgent: IPHONE } })).toBe(true);
    expect(pushOnIos({ navigator: { userAgent: MAC_SAFARI, maxTouchPoints: 5 } })).toBe(true);
    expect(pushOnIos({ navigator: { userAgent: ANDROID } })).toBe(false);
    expect(PUSH_IOS_NOTE).toBe("На iPhone зажми уведомление, и оно откроется целиком. Кнопок под уведомлениями iPhone не показывает: нажми на него, и ответ или «Иду» будут сразу на экране.");
    const B = rd("ui/push-block.jsx");
    expect(B).toContain("{ios ? <p data-push-ios-note=\"\" style={{ margin: \"8px 0 0\", fontSize: 13, lineHeight: 1.5, color: c.sub }}>{PUSH_IOS_NOTE}</p> : null}");
  });
});

describe("v229 · сервер: этап 80", () => {
  it("_sa_push_text по строкам, _sa_push_body для чата, права; нужен этап 48", () => {
    const S = rd("supabase/supabase-stage80-push-full.sql");
    for (const w of ["create or replace function _sa_push_text(p_text text)", "rest := coalesce(array_to_string(ls[2:array_length(ls, 1)], E'\\n'), '');",
      "if not m and (char_length(ttl) > 45 or ttl ~ '^\\S.{0,58} зовёт [^:]{1,40}: \\S') then", "while octet_length(b) > 2400 and n > 40 loop",
      "create or replace function _sa_push_body(p text, n int)", "else _sa_push_body(m.body, 900) end;", "else _sa_push_body(NEW.body, 900) end;",
      "raise exception 'Сначала этап 48 (supabase-stage48-push.sql): уведомления на телефон';",
      "revoke all on function _sa_push_text(text), _sa_push_body(text, int), _sa_chat_notify(jsonb, sa_chats, sa_chat_msgs), _sa_chat_ment_ping_trg()"])
      expect(S, w).toContain(w);
  });
  it("проверки: своя папка сборки, полная сборка базы без [а-я] в grep", () => {
    expect(rd("tools/claude/build.mjs")).toContain('const OUT = process.env.BUILD_OUT || "/home/claude/preview/site";');
    expect(rd("tools/claude/sql/full-build.sh")).toContain("FILES=$(grep -oE '^\\| *[0-9]+[^ |]? *\\| *`[^`]+\\.sql`' \"$SRC/README.md\"");
  });
});
