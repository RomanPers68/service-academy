// e2e-sweep.mjs — v228 (Доп. 554): прогнать все e2e-*.mjs и собрать сводку: сколько проверок прошло у каждого набора,
// какие упали и какие не дошли до конца. Владелец согласился: «Старые автопроверки. Часть из них больше не запускается:
// изменились пути и экраны… Нужные починю, лишние уберу».
// Каждый набор — отдельный процесс со своим портом и папкой снимков; сборка — та, что указана в наборе по умолчанию
// (сайт или демо), её можно подменить: SWEEP_SITE и SWEEP_DEMO. Параллельно — SWEEP_JOBS (по умолчанию 2), на набор —
// SWEEP_MIN минут (по умолчанию 6).
// Запуск: node e2e-sweep.mjs [наборы…] > отчёт; итог — tools/claude/e2e-sweep.json (или SWEEP_OUT).
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { spawn } from "node:child_process";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..");
const SITE = process.env.SWEEP_SITE || "/home/claude/preview/site", DEMO = process.env.SWEEP_DEMO || "/home/claude/preview/demo";
const JOBS = Math.max(1, Number(process.env.SWEEP_JOBS) || 2), MIN = Math.max(1, Number(process.env.SWEEP_MIN) || 6);
const OUT = process.env.SWEEP_OUT || join(HERE, "e2e-sweep.json");

/** Какую сборку набор берёт по умолчанию: демо (с выдуманным сервером) или сайт (сервер — в самом наборе). */
export function siteOf(src) {
  const m = /process\.env\.E2E_SITE \|\| "([^"]+)"/.exec(src);
  if (!m) return null;
  return /\/demo[^/]*$/.test(m[1]) ? DEMO : SITE;
}
/**
 * Итог набора по его выводу. Строки итога у наборов разные: «N из M проверок прошли (пройдено)», «Итого: N из M»,
 * «проверок: T, ✓ P, ✗ F», «проверок: T, прошло P, упало F», «итог: P ✓, F ✗» (и «Итого:»), «P ✓ / F ✗», «итого: ✓ P, ✗ F».
 * Берём последнюю такую строку. → { passed, total } или null.
 */
const SUMS = [
  [/(\d+) из (\d+) проверок (?:прошли|пройдено)/g, (m) => [+m[1], +m[2]]],
  [/[Ии]того: (\d+) из (\d+)/g, (m) => [+m[1], +m[2]]],
  [/^(\d+) из (\d+)\s*$/gm, (m) => [+m[1], +m[2]]],
  [/проверок: (\d+), (?:✓|прошло) (\d+), (?:✗|упало) (\d+)/g, (m) => [+m[2], +m[1]]],
  [/[Ии]того?: (\d+) ✓, (\d+) ✗/g, (m) => [+m[1], +m[1] + +m[2]]],
  [/^(\d+) ✓ \/ (\d+) ✗/gm, (m) => [+m[1], +m[1] + +m[2]]],
  [/[Ии]того?: ✓ (\d+)(?:, ✗ (\d+))?/g, (m) => [+m[1], +m[1] + (m[2] ? +m[2] : 0)]],
];
export function summaryOf(out) {
  let best = null;
  for (const [re, pick] of SUMS) for (const m of String(out).matchAll(re)) if (!best || m.index > best.at) best = { at: m.index, v: pick(m) };
  return best ? { passed: best.v[0], total: best.v[1] } : null;
}
/**
 * Вердикт: ok — всё прошло, fail — есть ✗, crash — набор упал, не дойдя до итога, timeout — не уложился. У старых наборов
 * строки итога нет: они печатают только ✓ и ✗ — тогда, если процесс закончился сам (код 0), считаем строки.
 */
export function verdict(out, code, timedOut) {
  const lines = String(out).split("\n");
  const fails = lines.filter((l) => l.startsWith("✗")).map((l) => l.slice(0, 220));
  let m = summaryOf(out);
  if (!m && code === 0) { const p = lines.filter((l) => l.startsWith("✓")).length; if (p + fails.length) m = { passed: p, total: p + fails.length }; }
  if (timedOut) return { state: "timeout", passed: m ? m.passed : 0, total: m ? m.total : 0, fails };
  if (!m) return { state: "crash", passed: 0, total: 0, fails, tail: String(out).trim().split("\n").slice(-4).join(" | ").slice(0, 400), code };
  return { state: m.passed === m.total ? "ok" : "fail", passed: m.passed, total: m.total, fails };
}

const run = (f, port) => new Promise((resolve) => {
  const src = readFileSync(join(HERE, f), "utf8");
  const site = siteOf(src);
  const env = { ...process.env, E2E_PORT: String(port), E2E_OUT: "/tmp/sweep/" + f.replace(/\.mjs$/, ""), E2E_SRC: process.env.E2E_SRC || ROOT };
  if (site) env.E2E_SITE = site;
  mkdirSync(env.E2E_OUT, { recursive: true });
  const t0 = Date.now();
  const p = spawn(process.execPath, [join(HERE, f)], { env, cwd: HERE });
  let out = "", timedOut = false;
  p.stdout.on("data", (d) => { out += d; }); p.stderr.on("data", (d) => { out += d; });
  const kill = setTimeout(() => { timedOut = true; try { p.kill("SIGKILL"); } catch (e) {} }, MIN * 60000);
  p.on("close", (code) => { clearTimeout(kill); try { writeFileSync(env.E2E_OUT + "/out.txt", out); } catch (e) { /* */ }
    resolve({ file: f, site: site ? (site === DEMO ? "demo" : "site") : "-", sec: Math.round((Date.now() - t0) / 1000), ...verdict(out, code, timedOut) }); });
});

// Сам прогон — только при запуске файла (tests/v228.test.js берёт отсюда siteOf, summaryOf и verdict).
if (/e2e-sweep\.mjs$/.test(process.argv[1] || "")) {
  const only = process.argv.slice(2);
  const files = readdirSync(HERE).filter((f) => /^e2e-.*\.mjs$/.test(f) && f !== "e2e-sweep.mjs" && (!only.length || only.some((o) => f.includes(o)))).sort();
  const res = [];
  let next = 0, port = 7100;
  async function worker() {
    while (next < files.length) {
      const f = files[next++];
      const r = await run(f, port++);
      res.push(r);
      console.log(`${r.state === "ok" ? "✓" : "✗"} ${r.file} · ${r.state} · ${r.passed}/${r.total} · ${r.sec} с${r.fails.length ? " · " + r.fails[0] : ""}${r.tail ? " · " + r.tail : ""}`);
      writeFileSync(OUT, JSON.stringify(res.sort((a, b) => a.file.localeCompare(b.file)), null, 1));
    }
  }
  await Promise.all(Array.from({ length: JOBS }, worker));
  const by = (s) => res.filter((r) => r.state === s).length;
  console.log(`\nнаборов ${res.length}: прошли ${by("ok")}, с ошибками ${by("fail")}, не дошли до конца ${by("crash")}, по времени ${by("timeout")}`);
}
