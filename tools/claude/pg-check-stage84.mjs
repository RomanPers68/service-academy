// tools/claude/pg-check-stage84.mjs — v247 (Доп. 573): этап 84 (кухня: шеф и су-шеф) на настоящем Postgres против сервера
// демо. Владелец (04.12): «дать доступ к приложению Шефу/Су-Шефу, что бы они заходили проверяли меню и по нему проверяли
// сотрудников» — «Берем все, и у Шефа/Су-шефа одинаковые права». Одни и те же шаги (кого проверять, проверка, печать,
// новинки после печати, где путаются, дегустация, ответ после неё, права на меню) идут в сервер демо
// (tools/claude/demo-app/fake-server.js) и в базу; ответы сходятся. До этапа функций нет; этап можно запускать повторно;
// правка одной строки в menu_set, chat_stop_note, chat_stop_set, menu_know_team, menu_focus_set и _sa_mk_state встаёт
// на функции из их последних этапов; таблицы закрыты; функции со входом — VOLATILE.
// База — все этапы до 83 (bash tools/claude/sql/full-build.sh <база> с README без этапа 84, см. PG_BASE).
// Запуск: PGHOST=<папка сокета> PGPORT=<порт> PG_BASE=<база> E2E_SRC=<исходники> node tools/claude/pg-check-stage84.mjs
import { execFileSync } from "node:child_process";
import { writeFileSync, mkdtempSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

const SRC = process.env.E2E_SRC || process.cwd();
const HOST = process.env.PGHOST || "/tmp/pgsock", PORT = process.env.PGPORT || "5433", BASE = process.env.PG_BASE || "safull83", DB = "sa_check84";
const { makeServer } = await import(SRC + "/tools/claude/demo-app/fake-server.js");
const psql = (args, input) => execFileSync("psql", ["-h", HOST, "-p", PORT, "-U", "postgres", "-v", "ON_ERROR_STOP=1", "-q", ...args], { input, encoding: "utf8", stdio: ["pipe", "pipe", "pipe"] });
const lit = (s) => "'" + String(s).replace(/'/g, "''") + "'";
try { psql(["-d", "postgres", "-c", "drop database if exists " + DB, "-c", "create database " + DB + " template " + BASE]); }
catch (e) { console.log("✗ нет базы " + BASE + " — сначала full-build.sh без этапа 84\n" + String(e.stderr || e.message).slice(0, 400)); process.exit(1); }
const q1 = (sql) => psql(["-d", DB, "-At", "-c", sql]).trim();
const J = (sql) => JSON.parse(q1(sql));

const R0 = "Два моря, Океан", R1 = "Два моря, Порт";
const PEOPLE = [
  { id: "m", name: "Мария", surname: "Ким", restaurant: R0, position: "manager", is_admin: false },
  { id: "a", name: "Анна", surname: "С", restaurant: R0, position: "waiter", is_admin: false },
  { id: "p", name: "Пётр", surname: "О", restaurant: R0, position: "waiter", is_admin: false },
  { id: "c", name: "Алексей", surname: "Громов", restaurant: R0, position: "chef", is_admin: false },
  { id: "s", name: "Ирина", surname: "Л", restaurant: R0, position: "sous_chef", is_admin: false },
  { id: "o", name: "Олег", surname: "П", restaurant: R1, position: "waiter", is_admin: false },
  { id: "r", name: "Роман", surname: "", restaurant: R0, position: "owner", is_admin: true },
];
const TOK = Object.fromEntries(PEOPLE.map((p) => ["t" + p.id, p.id]));
const UID = Object.fromEntries(PEOPLE.map((p, i) => [p.id, "00000000-0000-4000-8084-" + String(i + 1).padStart(12, "0")]));
const BACK = Object.fromEntries(Object.entries(UID).map(([k, v]) => [v, k]));
const TUID = Object.fromEntries(PEOPLE.map((p, i) => ["t" + p.id, "10000000-0000-4000-8084-" + String(i + 1).padStart(12, "0")]));
const TK = (t) => lit(TUID[t] || t);
const mk = (x = {}) => makeServer({ today: "2026-12-04", rest: R0, people: PEOPLE, tok: TOK, sstaff: [], cfg: null, plan: {}, menu: [], cheers: false, ...x });

const fails = [];
const ok = (name, cond, extra = "") => { console.log((cond ? "✓ " : "✗ ") + name + (cond || !extra ? "" : " — " + extra)); if (!cond) fails.push(name); };
const L = ["set client_min_messages = warning;", "delete from sessions; delete from employees;"];
for (const p of PEOPLE) L.push(`insert into employees (id, name, surname, restaurant, position, is_admin) values (${lit(UID[p.id])}, ${lit(p.name)}, ${lit(p.surname)}, ${lit(p.restaurant)}, ${lit(p.position)}, ${p.is_admin});`);
for (const [t, id] of Object.entries(TOK)) L.push(`insert into sessions (token, employee_id) values (${TK(t)}, ${lit(UID[id])});`);
const dir = mkdtempSync(join(tmpdir(), "pg84-"));
writeFileSync(join(dir, "fx.sql"), L.join("\n"));
psql(["-d", DB, "-f", join(dir, "fx.sql")]);
const canon = (v) => JSON.stringify(v, (k, x) => (x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x));
const items = (list) => JSON.stringify(list.map(([id, marks]) => ({ id, name: "Блюдо " + id, marks })));
const pg = {
  people: (t) => J(`select kitchen_people(${TK(t)})`),
  save: (t, emp, kind, list) => J(`select menu_check_save(${TK(t)}, ${emp ? lit(UID[emp] || emp) : "null"}, ${lit(kind)}, ${lit(items(list))}::jsonb)`),
  seal: (t) => J(`select menu_seal_me(${TK(t)})`),
  taste: (t, dish, time, on = true) => J(`select menu_taste_set(${TK(t)}, ${lit(dish)}, ${lit("Блюдо " + dish)}, ${time ? lit(time) : "null"}, ${on})`),
  focus: (t) => J(`select menu_focus_get(${TK(t)})`),
};
const fk = (srv) => ({
  people: (t) => srv.rpc("kitchen_people", { p_token: t }),
  save: (t, emp, kind, list) => srv.rpc("menu_check_save", { p_token: t, p_emp: emp, p_kind: kind, p_items: JSON.parse(items(list)) }),
  seal: (t) => srv.rpc("menu_seal_me", { p_token: t }),
  taste: (t, dish, time, on = true) => srv.rpc("menu_taste_set", { p_token: t, p_dish: dish, p_name: "Блюдо " + dish, p_time: time, p_on: on }),
  focus: (t) => srv.rpc("menu_focus_get", { p_token: t }),
});
// печать без времени (у базы и демо свои часы); ok — по порядку
const sealOf = (x) => (x ? { by: x.by, pos: x.pos, score: x.score, ok: [...(x.ok || [])].sort() } : null);
const lastOf = (x) => (x ? { kind: x.kind, score: x.score, passed: x.passed, by: x.by, items: x.items } : null);

// ── до этапа 84: функций нет (и в демо без этапа — 404) ──
let before = "";
try { q1(`select kitchen_people(${TK("tc")})`); } catch (e) { before = String(e.stderr || e.message); }
ok("до этапа 84 функции kitchen_people нет; в демо без этапа — 404 (PGRST202)", /kitchen_people/.test(before) && mk({ noStage84: true }).rpc("kitchen_people", { p_token: "tc" }).code === "PGRST202", before.slice(0, 160));
ok("до этапа 84 шеф меню не правит (forbidden), как в демо без этапа",
  J(`select menu_set(${TK("tc")}, ${lit(R0)}, '[]')`).error === "forbidden" && mk({ noStage84: true }).rpc("menu_set", { p_token: "tc", p_restaurant: R0, p_dishes: [] }).error === "forbidden");

// ── этап 84 — дважды (можно запускать повторно) ──
let out1 = "", out2 = "";
try { out1 = psql(["-d", DB, "-At", "-f", SRC + "/supabase/supabase-stage84-kitchen.sql"]); out2 = psql(["-d", DB, "-At", "-f", SRC + "/supabase/supabase-stage84-kitchen.sql"]); }
catch (e) { out1 = "ОШИБКА " + String(e.stderr || e.message).slice(0, 600); }
const want = "кухня, этап 84: функций 4 из 4 · права кухни в 5 из 5 · дегустации в ответе: да · должности: Шеф, Су-шеф";
ok("этап 84 встаёт и повторно: «" + want + "»", out1.trim().endsWith(want) && out2.trim().endsWith(want), (out1 + " | " + out2).slice(-400));
ok("функции со входом — VOLATILE", q1("select string_agg(proname || ':' || provolatile::text, ',' order by proname) from pg_proc where proname in ('kitchen_people', 'menu_check_save', 'menu_seal_me', 'menu_taste_set')")
  === "kitchen_people:v,menu_check_save:v,menu_seal_me:v,menu_taste_set:v");
ok("таблицы закрыты: anon не читает sa_menu_checks и sa_menu_tastes",
  q1("select has_table_privilege('anon', 'sa_menu_checks', 'select') or has_table_privilege('anon', 'sa_menu_tastes', 'select')") === "f");
ok("функции открыты приложению (anon), служебные — нет", q1("select has_function_privilege('anon', 'kitchen_people(text)', 'execute') and has_function_privilege('anon', 'menu_check_save(text, text, text, jsonb, text)', 'execute') and not has_function_privilege('anon', '_sa_mc_seal(text)', 'execute') and not has_function_privilege('anon', '_sa_kitchen(jsonb)', 'execute')") === "t");
ok("должности «Шеф» и «Су-шеф» встроенные; «работает как» шеф можно своей должности",
  q1("select string_agg(id || '=' || label || '/' || base || '/' || builtin, ',' order by sort) from sa_positions where id in ('chef', 'sous_chef')") === "chef=Шеф/chef/true,sous_chef=Су-шеф/sous_chef/true"
  && J(`select org_position_save(${TK("tr")}, null, 'Шеф-кондитер', 'sous_chef', false)`).ok === true);
ok("в чате новичков шеф — «шеф», су-шеф — «су-шеф»", q1("select _sa_nb_posw('chef') || ',' || _sa_nb_posw('sous_chef') || ',' || _sa_nb_posw('waiter')") === "шеф,су-шеф,официант");

// ── права на меню: руководитель или кухня ──
const srvM = mk();
ok("меню правит шеф (и в демо); официант — нет",
  J(`select menu_set(${TK("tc")}, ${lit(R0)}, '[]')`).ok === true && srvM.rpc("menu_set", { p_token: "tc", p_restaurant: R0, p_dishes: [] }).ok === true
  && J(`select menu_set(${TK("ta")}, ${lit(R0)}, '[]')`).error === "forbidden");
ok("чужое заведение шеф не правит", J(`select menu_set(${TK("tc")}, ${lit(R1)}, '[]')`).error === "forbidden");
ok("«Как команда знает меню» — су-шефу (и в демо)", J(`select menu_know_team(${TK("ts")})`).ok === true && srvM.rpc("menu_know_team", { p_token: "ts" }).ok === true);
ok("«В фокус смены» ставит шеф (и в демо)", J(`select menu_focus_set(${TK("tc")}, 'brief', 'x', 'Х', true, '')`).ok === true
  && srvM.rpc("menu_focus_set", { p_token: "tc", p_kind: "brief", p_id: "x", p_name: "Х", p_on: true }).ok === true);
ok("стоп-лист из чата: проверка «руководитель или кухня»", q1("select position('_sa_menu_lead(c)' in pg_get_functiondef('public.chat_stop_set(text, bigint, text, boolean, bigint)'::regprocedure)) > 0") === "t");

// ── кого проверять ──
const srv = mk(), F = fk(srv);
const pp = pg.people("tc"), fp = F.people("tc");
ok("кого проверять: зал своего заведения без кухни, владельца и себя (и в демо)",
  pp.ok && pp.can === true && canon(pp.people.map((x) => BACK[x.id]).sort()) === canon(["a", "m", "p"]) && canon(fp.people.map((x) => x.id).sort()) === canon(["a", "m", "p"]), JSON.stringify(pp).slice(0, 300));
ok("руководитель видит, но не проверяет; официанту нельзя", pg.people("tm").can === false && F.people("tm").can === false && pg.people("ta").error === "forbidden" && F.people("ta").error === "forbidden");

// ── проверка: ошибки одинаковы ──
const BAD = [["tm", "a", "check", [["x", [2, 2, 2]]]], ["tc", "c", "check", [["x", [2]]]], ["tc", "s", "check", [["x", [2]]]], ["tc", "r", "check", [["x", [2]]]],
  ["tc", "o", "check", [["x", [2]]]], ["tc", "a", "exam", [["x", [2]]]], ["tc", "a", "check", [["x", [3]]]], ["tc", "a", "check", []], ["tc", "nobody", "check", [["x", [2]]]]];
const be = BAD.map(([t, e, k, l]) => [pg.save(t, e, k, l).error, F.save(t, e, k, l).error]);
ok("ошибки: forbidden, self, not_hall ×2, forbidden (другое заведение), kind, bad_request ×2, not_found — в базе и в демо",
  canon(be.map((x) => x[0])) === canon(["forbidden", "self", "not_hall", "not_hall", "forbidden", "kind", "bad_request", "bad_request", "not_found"]) && be.every(([a, b]) => a === b), JSON.stringify(be));

// ── не сдал, сдал (печать), «Спросить» после печати — новинка подтверждена ──
const step = (t, e, k, l) => { const a = pg.save(t, e, k, l), b = F.save(t, e, k, l); return [a, b]; };
const [f1, f2] = step("tc", "a", "check", [["x", [2, 1, 1]], ["y", [1, 1, 1]]]);
ok("не сдал: 58%, печати нет (и в демо)", f1.ok && f1.score === 58 && f1.passed === false && f1.seal === null && f2.score === 58 && f2.seal === null, JSON.stringify(f1));
q1("select pg_sleep(0.02)");
const [s1, s2] = step("ts", "a", "check", [["x", [2, 2, 1]], ["y", [2, 2, 2]]]);
ok("сдал у су-шефа: 92%, печать «Ирина Л», sous_chef (и в демо)", s1.passed === true && s1.score === 92 && canon(sealOf(s1.seal)) === canon({ by: "Ирина Л", pos: "sous_chef", score: 92, ok: [] })
  && canon(sealOf(s1.seal)) === canon(sealOf(s2.seal)), JSON.stringify(s1.seal) + " | " + JSON.stringify(s2.seal));
q1("select pg_sleep(0.02)");
const [p1, p2] = step("tc", "a", "pass", [["n1", [2, 2, 2]]]);
ok("«Спросить» после печати: новинка в печати (ok: n1)", canon(sealOf(p1.seal)) === canon({ by: "Ирина Л", pos: "sous_chef", score: 92, ok: ["n1"] }) && canon(sealOf(p1.seal)) === canon(sealOf(p2.seal)));
const m1 = pg.seal("ta"), m2 = F.seal("ta");
ok("своя печать и последняя проверка — как в демо", canon(sealOf(m1.seal)) === canon(sealOf(m2.seal)) && canon(lastOf(m1.last)) === canon(lastOf(m2.last))
  && m1.last.kind === "pass" && m1.last.by === "Алексей Громов", JSON.stringify(m1) + " | " + JSON.stringify(m2));
const k1 = pg.people("tc"), k2 = F.people("tc");
const missOf = (r) => canon([...r.misses].sort((x, y) => (x.id < y.id ? -1 : 1)));
ok("где путаются за 30 дней: x — спросили 2, не дотянули 1; y — 2 и 1 (и в демо)", missOf(k1) === missOf(k2)
  && canon(k1.misses.find((x) => x.id === "x")) === canon({ id: "x", name: "Блюдо x", asked: 2, miss: 1 }), missOf(k1) + " | " + missOf(k2));
ok("в списке у Анны печать (score 92), у Петра нет", k1.people.find((x) => BACK[x.id] === "a").seal.score === 92 && k1.people.find((x) => BACK[x.id] === "p").seal === null);

// ── дегустация ──
psql(["-d", DB, "-c", "delete from sa_menu_checks; delete from sa_menu_tastes;"]);
const srvT = mk(), T = fk(srvT);
const tt = (t, dish, time, on = true) => [pg.taste(t, dish, time, on), T.taste(t, dish, time, on)];
const e1 = tt("ta", "a", "16:00"), e2 = tt("tc", "a", "4pm");
ok("официанту нельзя, время «4pm» — time (и в демо)", e1[0].error === "forbidden" && e1[1].error === "forbidden" && e2[0].error === "time" && e2[1].error === "time");
for (const d of ["a", "b", "c"]) tt("tc", d, "16:00");
const e3 = tt("tm", "d", "17:00");
ok("четвёртая за день — too_many, max 3 (и в демо)", canon(e3[0]) === canon({ ok: false, error: "too_many", max: 3 }) && canon(e3[1]) === canon(e3[0]), JSON.stringify(e3));
const tid = (r) => r.tastes.map((x) => x.id + "@" + x.at).join(",");
const e4 = tt("tc", "a", "15:00");
ok("перенос времени — та же дегустация, порядок по времени", tid(e4[0]) === "a@15:00,b@16:00,c@16:00" && tid(e4[1]) === tid(e4[0]), tid(e4[0]) + " | " + tid(e4[1]));
const e5 = tt("tc", "c", null, false);
ok("«Снять» (и в демо)", tid(e5[0]) === "a@15:00,b@16:00" && tid(e5[1]) === tid(e5[0]));
q1("select pg_sleep(0.02)");
const w1 = pg.save("ta", null, "taste", [["a", [2, 0, 2]]]), w2 = T.save("ta", null, "taste", [["a", [2, 0, 2]]]);
ok("ответ после дегустации — сам о себе: 67%, в печать не идёт (и в демо)", w1.ok && w1.score === 67 && w1.seal === null && w2.score === 67 && w2.seal === null, JSON.stringify(w1));
const fa = pg.focus("ta"), fb = T.focus("ta");
const tOf = (r) => canon((r.tastes || []).map(({ id, name, at, by, done, n }) => ({ id, name, at, by, done, n })));
ok("Анне в ответе о просьбах: a — ответила, n 1; b — нет (и в демо)", tOf(fa) === tOf(fb)
  && tOf(fa) === canon([{ id: "a", name: "Блюдо a", at: "15:00", by: "Алексей Громов", done: true, n: 1 }, { id: "b", name: "Блюдо b", at: "16:00", by: "Алексей Громов", done: false, n: 0 }]), tOf(fa) + " | " + tOf(fb));
ok("Петру: a — не ответил, но ответила одна", tOf(pg.focus("tp")) === tOf(T.focus("tp")) && pg.focus("tp").tastes[0].done === false && pg.focus("tp").tastes[0].n === 1);
ok("другое заведение дегустаций не видит", pg.focus("to").tastes.length === 0 && T.focus("to").tastes.length === 0);
ok("и в ответе «Знаю?» (menu_know_set) — tastes", Array.isArray(J(`select menu_know_set(${TK("ta")}, null, null)`).tastes));
ok("своё после дегустации — не проверка шефа: last нет", pg.seal("ta").last === null && T.seal("ta").last === null);

psql(["-d", "postgres", "-c", "drop database if exists " + DB]);
console.log(fails.length ? "\n✗ " + fails.length + " не сошлось" : "\nэтап 84: всё сошлось");
process.exit(fails.length ? 1 : 0);
