// e2e v230 (Доп. 556): тёмная тема без «светлых» частей и файлы в редакторе контента. Демо целиком
// (tools/claude/demo-app/build.mjs), экран — window.__saNav. Разделы:
//   SCHEME — системная тема как у приложения: в тёмной у <html> и у поля чисел в «Настройках» графика color-scheme dark
//            (стрелки чисел, календарь, списки браузер рисует светлыми), в «Для чтения» — light, экран входа — dark;
//   PLUS   — «+ Новый урок» в тёмной «Линзе»: «+» цветом надписи, не тёмным;
//   PIN    — «Сохранить» у PIN наставника, пока PIN не набран: буквы не тёмные на тёмном стекле;
//   LIST   — «Урок из файла» на первом экране: Word → новый урок, панель «Урок из текста» с текстом документа перед глазами,
//            «Собрать урок» шлёт текст (не PDF); PDF → прикреплён; старый .doc — причина словами;
//   INS    — «Из файла» у текста урока: Word встаёт в текст урока как есть (заголовок **…**, пункты «• ») на место курсора;
//            PDF — в панель ассистента с пояснением;
//   AIFILE — «Урок из файла» в блоке ассистента; длинный документ — предупреждение про 30 000 знаков;
//   REF    — справочник: «Главы из документа» и «Глава из материала» принимают Word, текст — в поле;
//   ERR    — ни одной ошибки страницы.
// Запуск: E2E_SITE=<демо> E2E_PORT=<порт> E2E_OUT=<снимки> node e2e-v230.mjs [разделы]
import { createRequire } from "node:module";
import http from "node:http";
import { readFileSync, statSync, mkdirSync } from "node:fs";
import { join, extname } from "node:path";
import { deflateRawSync } from "node:zlib";
const require = createRequire(import.meta.url);
const { chromium } = require("/home/claude/.npm-global/lib/node_modules/playwright");
const SITE = process.env.E2E_SITE || "/home/claude/preview/demo", PORT = Number(process.env.E2E_PORT) || 5730, OUT = process.env.E2E_OUT || "/home/claude/preview/shots-v230";
mkdirSync(OUT, { recursive: true });
const ONLY = new Set(process.argv.slice(2));
const want = (k) => !ONLY.size || ONLY.has(k);
const mime = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg",
  ".webp": "image/webp", ".woff2": "font/woff2", ".woff": "font/woff", ".svg": "image/svg+xml", ".mp4": "video/mp4" };
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(req.url.split("?")[0]);
  let f = join(SITE, p);
  try { if (!statSync(f).isFile()) f = join(SITE, "index.html"); } catch (e) { f = join(SITE, "index.html"); }
  const buf = readFileSync(f);
  res.writeHead(200, { "Content-Type": mime[extname(f)] || "application/octet-stream", "Content-Length": buf.length }); res.end(buf);
});
await new Promise((r) => server.listen(PORT, r));
const URL0 = "http://localhost:" + PORT + "/index.html";
let pass = 0, fail = 0;
const ok = (name, cond, extra = "") => { if (cond) { pass++; console.log("✓ " + name); } else { fail++; console.log("✗ " + name + (extra ? " — " + String(extra).slice(0, 300) : "")); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ── .docx руками: ZIP с word/document.xml (сжатие deflate, как у Word) — как в e2e-v209 ──
function zip(files) {
  const parts = [], dir = []; let off = 0;
  for (const [name, text] of files) {
    const nb = Buffer.from(name, "utf8"), raw = Buffer.from(text, "utf8"), data = deflateRawSync(raw);
    const lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(8, 8); lh.writeUInt32LE(data.length, 18); lh.writeUInt32LE(raw.length, 22); lh.writeUInt16LE(nb.length, 26);
    const ch = Buffer.alloc(46); ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(8, 10); ch.writeUInt32LE(data.length, 20); ch.writeUInt32LE(raw.length, 24); ch.writeUInt16LE(nb.length, 28); ch.writeUInt32LE(off, 42);
    parts.push(lh, nb, data); dir.push(Buffer.concat([ch, nb])); off += 30 + nb.length + data.length;
  }
  const cd = Buffer.concat(dir), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(off, 16);
  return Buffer.concat([...parts, cd, end]);
}
const P = (t, style = "") => `<w:p>${style ? `<w:pPr><w:pStyle w:val="${style}"/></w:pPr>` : ""}<w:r><w:t xml:space="preserve">${t}</w:t></w:r></w:p>`;
const LI = (t) => `<w:p><w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr></w:pPr><w:r><w:t xml:space="preserve">${t}</w:t></w:r></w:p>`;
const docx = (body) => zip([["[Content_Types].xml", "<Types/>"], ["word/document.xml", `<?xml version="1.0"?><w:document><w:body>${body}</w:body></w:document>`]]);
const DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const MEET = { name: "Встреча гостя.docx", mimeType: DOCX_MIME, buffer: docx(P("Стандарт встречи гостя", "Heading1") + P("Встречаем гостя у входа за десять секунд.")
  + LI("Здороваемся и называем заведение") + LI("Уточняем, есть ли бронь") + LI("Провожаем к столу и подаём меню")) };
const LONG = { name: "Регламент целиком.docx", mimeType: DOCX_MIME, buffer: docx(P("Регламент зала", "Heading1")
  + Array.from({ length: 330 }, (_, i) => P("Пункт " + (i + 1) + ": официант держит зону чистой, проверяет столы и приборы перед посадкой гостя, отмечает в журнале.")).join("")) };
const PDF = { name: "e2e-стандарт.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF\n") };
const OLD = { name: "Старый.doc", mimeType: "application/msword", buffer: Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1, 0, 0, 0, 0]) };

const browser = await chromium.launch();
const allErrs = [];
async function open(who, theme = "dark") {
  const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: "ru-RU", colorScheme: theme, timezoneId: "Asia/Kamchatka" });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => allErrs.push(String(e.message).slice(0, 200)));
  await page.goto(URL0, { waitUntil: "load" });
  await page.evaluate(([w, t]) => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem("__demo_who", w); localStorage.setItem("sa_a11y", t === "light" ? "1" : "0"); localStorage.setItem("sa_theme_auto", "0"); }, [who, theme]);
  await page.goto(URL0, { waitUntil: "load" });
  await page.waitForFunction(() => !document.getElementById("sa-splash"), null, { timeout: 25000 }).catch(() => {});
  await sleep(1300);
  await page.evaluate(() => { setInterval(() => { const b = document.querySelector("[data-ms-moment] [data-sa-back], .ms-toast [data-lens-x]"); if (b) b.click();
    const g = [...document.querySelectorAll("#demo-tgchat button, #demo-tgchat [role=button]")].find((x) => /Готово/.test(x.textContent)); if (g) g.click(); }, 150); });
  await page.addStyleTag({ content: "#demo-tg,#demo-strip,#demo-tgchat,#demo-push{display:none!important}" });
  // «Для чтения» — кнопкой в шапке: демо при входе возвращает хранилище человека, sa_a11y до перезагрузки не держится
  if (theme === "light") { await page.evaluate(() => { const b = document.querySelector('[aria-label^="Для чтения"]'); if (b) b.click(); }); await sleep(900);
    if (!(await page.evaluate(() => document.documentElement.classList.contains("sa-light")))) console.log("✗ «Для чтения» не включилась"); }
  return { ctx, page };
}
const nav = async (page, s, sel) => { await page.evaluate((x) => window.__saNav(x), s); if (sel) await page.waitForSelector(sel, { timeout: 15000 }); await sleep(500); };
const until = async (fn, ms = 10000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { const v = await fn(); if (v) return v; } catch (e) { /* */ } await sleep(120); } return null; };
const val = (page, sel) => page.evaluate((s) => { const el = document.querySelector(s); return el ? el.value : null; }, sel);
const text = (page, sel) => page.evaluate((s) => { const el = document.querySelector(s); return el ? el.innerText.replace(/\s+/g, " ").trim() : ""; }, sel);
const calls = (page) => page.evaluate(() => (window.__demoLessonCalls || []).slice());
const run = async (key, fn) => { if (!want(key)) return; try { await fn(); } catch (e) { ok(key + ": сценарий дошёл до конца", false, String(e && e.message || e).split("\n")[0]); } };
// яркость цвета rgb(...) по WCAG
const L = (c) => { const m = String(c).match(/[\d.]+/g); if (!m) return 0; const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(+m[0]) + 0.7152 * f(+m[1]) + 0.0722 * f(+m[2]); };
const listScreen = async (page) => { await nav(page, "contentEditor"); await until(() => page.locator("[data-ce-from-file]").count()); };
const pickIn = (page, sel, file) => page.setInputFiles(sel + " input[type=file]", file);

// v244 (Доп. 570): с «only» (тёмный режим браузера не перекрашивает) — браузер пишет «dark only» / «light only»
const isDark = (v) => v === "dark" || v === "dark only", isLight = (v) => v === "light" || v === "light only";
await run("SCHEME", async () => {
  const { ctx, page } = await open("maria", "dark");
  ok("SCHEME: тёмная — у <html> color-scheme dark", isDark(await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme)));
  await nav(page, "schedule");
  const tapText = (re) => page.evaluate((src) => { const r = new RegExp(src); const b = [...document.querySelectorAll("button, [role=button], label, a")]
    .find((x) => r.test((x.innerText || "").replace(/\s+/g, " ").trim()) && x.getBoundingClientRect().width > 0); if (b) { b.scrollIntoView({ block: "center" }); b.click(); return true; } return false; }, re.source);
  await until(() => page.locator("button.sa-btn", { hasText: "Настройки" }).count()); await sleep(1200);
  const clicked = await tapText(/^Настройки$/);
  await sleep(1300);
  if (!(await page.locator("input[type=number]").count())) { await tapText(/Часы работы/); await sleep(900); }
  const num = await until(() => page.evaluate(() => { const i = document.querySelector("input[type=number]"); return i ? getComputedStyle(i).colorScheme : null; }), 6000);
  ok("SCHEME: «Настройки» графика — поле чисел в тёмной схеме (стрелки светлые)", clicked && isDark(num), num);
  await page.screenshot({ path: OUT + "/scheme-dark-hours.png" });
  await ctx.close();
  const l = await open("maria", "light");
  ok("SCHEME: «Для чтения» — color-scheme light", isLight(await l.page.evaluate(() => getComputedStyle(document.documentElement).colorScheme)));
  const login = await l.page.evaluate(() => { const d = document.createElement("div"); d.setAttribute("data-lens-dark", ""); d.innerHTML = "<input type=number>"; document.body.appendChild(d);
    const v = getComputedStyle(d.firstChild).colorScheme; d.remove(); return v; });
  ok("SCHEME: экран входа (всегда тёмный) и в «Для чтения» — dark", isDark(login), login);
  await l.ctx.close();
});

await run("PLUS", async () => {
  const { ctx, page } = await open("maria", "dark");
  await listScreen(page);
  const c = await page.evaluate(() => { const b = [...document.querySelectorAll("button[data-lens-btn=main]")].find((x) => /Новый урок/.test(x.innerText)); if (!b) return null;
    const p = b.querySelector("svg path"); return { ink: getComputedStyle(b).color, stroke: getComputedStyle(p).stroke, lens: document.documentElement.classList.contains("sa-lens") }; });
  ok("PLUS: «Линза» включена", c && c.lens);
  ok("PLUS: «+» у «Новый урок» — цветом надписи и светлый", c && c.stroke === c.ink && L(c.stroke) > 0.3, JSON.stringify(c));
  await page.locator("[data-ce-from-file]").first().scrollIntoViewIfNeeded();
  await page.screenshot({ path: OUT + "/plus-dark.png" });
  await ctx.close();
});

await run("PIN", async () => {
  const { ctx, page } = await open("maria", "dark");
  await nav(page, "profile");
  const c = await until(() => page.evaluate(() => { const b = [...document.querySelectorAll("button[data-lens-btn]")].find((x) => /^Сохранить$/.test((x.innerText || "").trim()) && x.closest("[data-lens-card], div"));
    return b ? { lens: b.getAttribute("data-lens-btn"), ink: getComputedStyle(b).color } : null; }), 8000);
  ok("PIN: пока PIN не набран — «Сохранить» не тёмными буквами", c && c.lens === "soft" && L(c.ink) > 0.15, JSON.stringify(c));
  await ctx.close();
});

await run("LIST", async () => {
  const { ctx, page } = await open("maria", "dark");
  await listScreen(page);
  const acc = await page.evaluate(() => { const i = document.querySelector("[data-ce-from-file] input[type=file]"); return i ? i.accept : ""; });
  ok("LIST: на первом экране — «Урок из файла · PDF или Word», файл: PDF, Word, текст", /Урок из файла · PDF или Word/.test(await text(page, "[data-ce-from-file]")) && /\.pdf/.test(acc) && /\.docx/.test(acc) && /\.txt/.test(acc), acc);
  ok("LIST: пустой список зовёт прикрепить регламент в PDF или Word", /прикрепить регламент в PDF или Word/.test(await page.evaluate(() => document.body.innerText)));
  await pickIn(page, "[data-ce-from-file]", MEET);
  await until(() => page.locator("[data-ce-ai-lesson] textarea").count());
  const mat = await val(page, "[data-ce-ai-lesson] textarea");
  ok("LIST: Word → новый урок, в панели «Урок из текста» — текст документа", /\*\*Стандарт встречи гостя\*\*/.test(mat || "") && /• Здороваемся и называем заведение/.test(mat || ""), (mat || "").slice(0, 160));
  ok("LIST: сказано, из какого файла текст", /Текст из «Встреча гостя\.docx» в поле выше: его можно поправить/.test(await text(page, "[data-ce-doc-note]")));
  await sleep(900);
  const seen = await page.evaluate(() => { const r = document.querySelector("[data-ce-ai-lesson]").getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; });
  ok("LIST: панель сразу перед глазами (прокручено к ней)", seen);
  await page.screenshot({ path: OUT + "/list-word.png" });
  const go = page.locator("[data-ce-ai-lesson] button", { hasText: "Собрать урок" }).first();
  await go.click();
  const res = await until(() => page.evaluate(() => /Стандарт встречи гостя/.test(document.body.innerText) && !!document.querySelector("[data-ce-ai-lesson]") === false));
  const k = (await calls(page)).pop() || {};
  ok("LIST: «Собрать урок» — ассистенту ушёл текст Word, без PDF", k.mode === "lesson" && !k.pdf && /Стандарт встречи гостя/.test(k.text), JSON.stringify(k));
  ok("LIST: ассистент ответил уроком", !!res);
  // PDF с первого экрана
  await nav(page, "home"); await listScreen(page);
  await pickIn(page, "[data-ce-from-file]", PDF);
  await until(() => page.locator("[data-ce-doc]").count());
  ok("LIST: PDF → прикреплён к «Урок из текста» (имя файла на кнопке)", /e2e-стандарт\.pdf/.test(await text(page, "[data-ce-doc]")));
  await page.locator("[data-ce-ai-lesson] button", { hasText: "Собрать урок" }).first().click();
  await until(async () => (await calls(page)).length >= 2);
  const k2 = (await calls(page)).pop() || {};
  ok("LIST: с PDF ассистенту уходит файл", k2.mode === "lesson" && k2.pdf, JSON.stringify(k2));
  // старый Word
  await nav(page, "home"); await listScreen(page);
  await pickIn(page, "[data-ce-from-file]", OLD);
  const err = await until(async () => { const t = await page.evaluate(() => document.body.innerText); return /Старый формат Word \(\.doc\) не открыть/.test(t) ? t : null; }, 5000);
  ok("LIST: старый .doc — причина словами, урок не открылся", !!err && (await page.locator("[data-ce-from-file]").count()) > 0);
  await ctx.close();
});

await run("INS", async () => {
  const { ctx, page } = await open("maria", "dark");
  await listScreen(page);
  await page.locator("button", { hasText: "Новый урок" }).first().click();
  await until(() => page.locator("[data-ce-ins-file]").count());
  ok("INS: у текста урока — «Из файла» рядом с «Ж», «Список», «Заголовок»", /Из файла/.test(await text(page, "[data-ce-ins-file]")));
  const ta = page.locator("textarea").first();
  // курсор между двумя абзацами
  await page.evaluate(() => { const t = [...document.querySelectorAll("textarea")].find((x) => !x.closest("[data-ce-ai-lesson]")); const set = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set;
    set.call(t, "Начало урока.\n\nКонец урока."); t.dispatchEvent(new Event("input", { bubbles: true })); });
  await sleep(200);
  await page.evaluate(() => { const t = [...document.querySelectorAll("textarea")].find((x) => !x.closest("[data-ce-ai-lesson]")); t.focus(); const at = t.value.indexOf("Конец"); t.setSelectionRange(at, at); t.dispatchEvent(new Event("select", { bubbles: true })); });
  await sleep(150);
  await pickIn(page, "[data-ce-ins-file]", MEET);
  const v = await until(async () => { const x = await page.evaluate(() => [...document.querySelectorAll("textarea")].find((t) => !t.closest("[data-ce-ai-lesson]")).value); return /Стандарт встречи/.test(x) ? x : null; });
  ok("INS: Word встал в текст урока на место курсора: «Начало», документ, «Конец»", !!v && /^Начало урока\.\n\n\*\*Стандарт встречи гостя\*\*\n/.test(v) && /• Провожаем к столу и подаём меню\n\nКонец урока\.$/.test(v), JSON.stringify((v || "").slice(0, 220)));
  ok("INS: подпись — из какого файла и сколько знаков", /Вставлен текст из «Встреча гостя\.docx»: \d+ знак/.test(await text(page, "[data-ce-ins-note]")));
  await page.screenshot({ path: OUT + "/ins-word.png" });
  await ta.type(" ");
  ok("INS: подпись уходит, когда правишь текст", !(await page.locator("[data-ce-ins-note]").count()));
  await pickIn(page, "[data-ce-ins-file]", PDF);
  await until(() => page.locator("[data-ce-ins-note]").count());
  ok("INS: PDF — сказано, что его читает ассистент, и он прикреплён к «Урок из текста»", /PDF телефон сам не читает/.test(await text(page, "[data-ce-ins-note]"))
    && /e2e-стандарт\.pdf/.test(await text(page, "[data-ce-doc]")));
  await pickIn(page, "[data-ce-ins-file]", OLD);
  ok("INS: старый .doc — причина словами", !!(await until(async () => /Старый формат Word/.test(await text(page, "[data-ce-ins-note]")), 4000)));
  await ctx.close();
});

await run("AIFILE", async () => {
  const { ctx, page } = await open("roman", "dark");
  await listScreen(page);
  await page.locator("button", { hasText: "Новый урок" }).first().click();
  await until(() => page.locator("[data-ce-ai-file]").count());
  ok("AIFILE: в блоке ассистента — «Урок из файла» рядом с «Урок из текста»", /Урок из файла/.test(await text(page, "[data-ce-ai-file]")));
  await pickIn(page, "[data-ce-ai-file]", LONG);
  const mat = await until(async () => { const v = await val(page, "[data-ce-ai-lesson] textarea"); return v && v.length > 1000 ? v : null; });
  ok("AIFILE: Word → текст в панели «Урок из текста»", !!mat && /^\*\*Регламент зала\*\*/.test(mat));
  ok("AIFILE: длинный документ — сказано, что урок соберётся из первых 30 000 знаков", /Урок соберётся из первых 30\s000 знаков, а в тексте 3\d\s\d{3}/.test(await text(page, "[data-ce-doc-note]")), await text(page, "[data-ce-doc-note]"));
  await page.screenshot({ path: OUT + "/aifile-long.png" });
  await ctx.close();
});

await run("REF", async () => {
  const { ctx, page } = await open("roman", "dark");
  await nav(page, "refEditor", "[data-re-screen='list']");
  await page.locator("[data-re-sec='coffee']").first().click(); await sleep(400);
  await page.waitForSelector("[data-rs-open]", { timeout: 10000 });
  await page.locator("[data-rs-open]").first().click(); await sleep(400);
  const acc = await page.evaluate(() => (document.querySelector("[data-rs-pdf] input[type=file]") || {}).accept || "");
  ok("REF: «Главы из документа» — «PDF или Word», Word принимается", /PDF или Word/.test(await text(page, "[data-rs-pdf]")) && /\.docx/.test(acc), acc);
  ok("REF: подсказка — «прикрепи PDF или Word»", /Вставь документ целиком или прикрепи PDF или Word\./.test(await page.evaluate(() => document.body.innerText)));
  await pickIn(page, "[data-rs-pdf]", MEET);
  const t = await until(async () => { const v = await val(page, "[data-rs-text]"); return v && /Стандарт встречи/.test(v) ? v : null; });
  ok("REF: Word → текст документа в поле", !!t && /• Уточняем, есть ли бронь/.test(t));
  ok("REF: «Предложить главы» открыта", !(await page.evaluate(() => document.querySelector("[data-rs-plan]").disabled)));
  await page.locator("[data-rs-cancel]").first().click(); await sleep(300);
  await page.locator("[data-re-new-ch]").first().click(); await page.waitForSelector("[data-ra]");
  await page.locator('[data-ra-btn="doc"]').first().click(); await sleep(300);
  ok("REF: «Глава из материала» — «PDF или Word»", /PDF или Word/.test(await text(page, "[data-ra-pdf]")));
  await pickIn(page, "[data-ra-pdf]", MEET);
  const m = await until(async () => { const v = await val(page, "[data-ra-material]"); return v && /Стандарт встречи/.test(v) ? v : null; });
  ok("REF: Word → текст в поле материала главы", !!m);
  await ctx.close();
});

ok("ERR: ни одной ошибки страницы", !allErrs.length, allErrs.slice(0, 3).join(" | "));
await browser.close(); server.close();
console.log(`\nИтого: ${pass} из ${pass + fail}`);
process.exit(fail ? 1 : 0);
