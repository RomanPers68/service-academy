// theme-audit.mjs — v230: обход экранов демо в тёмной и светлой теме, поиск того, что «не в своей теме».
// Владелец (30.11, снимки «Часов работы» и «+ Новый урок»): «Увидел в темной теме элементы которые должны быть светлыми.
// Проверишь ещё где есть подобное?». Что ищет на каждом экране:
//   ICON  — значок, которого почти не видно на его фоне (лучший из цветов значка — контраст ниже 2), или тёмный значок
//           рядом со светлой надписью (тёмная тема) / светлый рядом с тёмной (светлая): цвет вписан руками под другой фон;
//   TEXT  — надпись с контрастом ниже 2,6 к фону под ней (фон — слои вверх по дереву, градиент — средним цветом);
//   NATIVE — поле, список, галочка с системной темой не той, что у приложения (стрелки чисел, календарь, список).
// Демо целиком (tools/claude/demo-app/build.mjs), вход — __demo_who, экран — window.__saNav. Снимки найденного — в E2E_OUT.
// Запуск: E2E_SITE=<демо> E2E_PORT=<порт> E2E_OUT=<папка> node theme-audit.mjs [roman|maria|anna] [dark|light] [экраны…]
import { createRequire } from "node:module";
import http from "node:http";
import { readFileSync, statSync, mkdirSync, writeFileSync } from "node:fs";
import { join, extname } from "node:path";
const require = createRequire(import.meta.url);
const { chromium } = require("/home/claude/.npm-global/lib/node_modules/playwright");
const SITE = process.env.E2E_SITE || "/home/claude/preview/demo", PORT = Number(process.env.E2E_PORT) || 5731;
const OUT = process.env.E2E_OUT || "/home/claude/preview/shots-theme";
mkdirSync(OUT, { recursive: true });
const ARGS = process.argv.slice(2);
const USERS = ["roman", "maria", "anna"].filter((u) => !ARGS.some((a) => /^(roman|maria|anna)$/.test(a)) || ARGS.includes(u));
const THEMES = ["dark", "light"].filter((t) => !ARGS.some((a) => /^(dark|light)$/.test(a)) || ARGS.includes(t));
const ONLY = new Set(ARGS.filter((a) => !/^(roman|maria|anna|dark|light)$/.test(a)));
const SCREENS = ["roleSelect", "home", "shift", "teamHub", "me", "reference", "glossary", "sos", "assistant", "mentor", "mistakes",
  "guestbook", "daily", "leaderboard", "league", "stats", "profile", "certificates", "weeklyGuest", "menuTrainer", "cocktails", "barLab",
  "wines", "cellar", "checklist", "schedule", "team", "analytics", "report", "morning", "newbies", "peerThanks", "thanks", "gain",
  "mastery", "cases", "exam", "search", "guide", "about", "brief", "liveCheck", "candidate", "pitch", "server",
  "contentEditor", "refEditor", "wineEditor", "ckEditor", "lcEditor"];
// подэкраны: после экрана — нажать по надписи (первое совпадение) и проверить ещё раз
const DEEP = {
  schedule: [/Настройк/, /Часы работы/],
  contentEditor: [/^Новый урок$/, /^Урок из текста$/],
  menuTrainer: [/Редактор|Изменить меню/],
};
const mime = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".json": "application/json",
  ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".mp4": "video/mp4" };
const server = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split("?")[0]); let f = join(SITE, p);
  try { if (!statSync(f).isFile()) f = join(SITE, "index.html"); } catch (e) { f = join(SITE, "index.html"); }
  r.writeHead(200, { "Content-Type": mime[extname(f)] || "application/octet-stream" }); r.end(readFileSync(f)); });
await new Promise((r) => server.listen(PORT, r));
const URL0 = "http://localhost:" + PORT + "/index.html";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Разбор в странице. dark — тема приложения; возвращает находки с подписью элемента и цветами
const ANALYZE = (dark) => {
  const parse = (c) => { const m = String(c || "").match(/rgba?\(([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+%?))?\)/);
    if (!m) return null; let a = m[4] === undefined ? 1 : m[4].endsWith("%") ? parseFloat(m[4]) / 100 : +m[4]; return { r: +m[1], g: +m[2], b: +m[3], a }; };
  const over = (fg, bg) => ({ r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a), a: 1 });
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const hex = (c) => "#" + [c.r, c.g, c.b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
  const BASE = dark ? { r: 23, g: 18, b: 8, a: 1 } : { r: 232, g: 222, b: 200, a: 1 };
  const avgOf = (str) => { const cols = [...String(str).matchAll(/rgba?\([^)]+\)/g)].map((m) => parse(m[0])).filter(Boolean); if (!cols.length) return null;
    const A = cols.reduce((s, c) => s + c.a, 0); if (A <= 0) return null;
    return { r: cols.reduce((s, c) => s + c.r * c.a, 0) / A, g: cols.reduce((s, c) => s + c.g * c.a, 0) / A, b: cols.reduce((s, c) => s + c.b * c.a, 0) / A, a: A / cols.length }; };
  const cache = new Map();
  const paintOf = (node) => { // цвет слоёв самого элемента: фон, градиент, ::before во весь элемент
    const st = getComputedStyle(node); const out = [];
    const bc = parse(st.backgroundColor); if (bc && bc.a > 0) out.push(bc);
    if (st.backgroundImage && st.backgroundImage !== "none" && !/url\(/.test(st.backgroundImage)) { const g = avgOf(st.backgroundImage); if (g) out.push(g); }
    const pb = getComputedStyle(node, "::before");
    if (pb && pb.content && pb.content !== "none" && pb.position === "absolute" && (pb.inset === "0px" || (pb.top === "0px" && pb.left === "0px" && pb.right === "0px"))) {
      const pc = parse(pb.backgroundColor); if (pc && pc.a > 0) out.push(pc);
      if (pb.backgroundImage && pb.backgroundImage !== "none" && !/url\(/.test(pb.backgroundImage)) { const g = avgOf(pb.backgroundImage); if (g) out.push(g); } }
    return out; };
  const bgOf = (el) => { if (!el || el.nodeType !== 1) return BASE; if (cache.has(el)) return cache.get(el);
    const parent = el.parentElement; const st = getComputedStyle(el);
    const fixedTop = st.position === "fixed";
    let acc = fixedTop || !parent ? BASE : bgOf(parent);
    for (const p of paintOf(el)) acc = over(p, acc);
    cache.set(el, acc); return acc; };
  const opac = (el) => { let o = 1; for (let c = el; c && c.nodeType === 1; c = c.parentElement) o *= +getComputedStyle(c).opacity || 0; return o; };
  const seen = (el) => { if (el.checkVisibility && !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
    const r = el.getBoundingClientRect(); return r.width >= 4 && r.height >= 4; };
  const sig = (el) => { const parts = []; for (let c = el, i = 0; c && c.nodeType === 1 && i < 4; c = c.parentElement, i++) {
      const ds = [...c.attributes].filter((a) => a.name.startsWith("data-") && !/^data-(audit|v-)/.test(a.name)).map((a) => "[" + a.name + (a.value && a.value.length < 14 ? "=" + a.value : "") + "]").join("");
      parts.unshift(c.tagName.toLowerCase() + (c.className && typeof c.className === "string" && c.className.trim() ? "." + c.className.trim().split(/\s+/).slice(0, 2).join(".") : "") + ds); }
    return parts.join(" > "); };
  const label = (el) => { let c = el; for (let i = 0; i < 5 && c; i++, c = c.parentElement) { const t = (c.innerText || c.getAttribute && (c.getAttribute("aria-label") || c.getAttribute("title")) || "").replace(/\s+/g, " ").trim(); if (t) return t.slice(0, 60); } return ""; };
  const found = []; let n = 0;
  const mark = (el, f) => { el.setAttribute("data-audit", String(++n)); f.id = n; found.push(f); };
  // TEXT
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const textEls = new Set();
  for (let t = walker.nextNode(); t; t = walker.nextNode()) if (t.nodeValue.trim().length >= 2 && t.parentElement) textEls.add(t.parentElement);
  for (const el of textEls) {
    if (el.closest("svg, script, style, noscript, #demo-tg, #demo-strip, #demo-tgchat, #demo-push, [aria-hidden=true]")) continue;
    if (!seen(el) || opac(el) < 0.55) continue;
    const st = getComputedStyle(el); const fg0 = parse(st.webkitTextFillColor) || parse(st.color); if (!fg0 || fg0.a < 0.05) continue;
    if (st.backgroundClip === "text" || st.webkitBackgroundClip === "text") continue;
    const bg = bgOf(el); const fg = over(fg0, bg); const r = ratio(fg, bg);
    if (r < 2.6) mark(el, { kind: "TEXT", ratio: +r.toFixed(2), fg: hex(fg), bg: hex(bg), text: el.innerText.replace(/\s+/g, " ").trim().slice(0, 60), sig: sig(el) });
  }
  // ICON
  for (const svg of document.querySelectorAll("svg")) {
    if (svg.closest("#demo-tg, #demo-strip, #demo-tgchat, #demo-push")) continue;
    if (!seen(svg) || opac(svg) < 0.55) continue;
    const r0 = svg.getBoundingClientRect(); if (r0.width > 160 && r0.height > 160) continue;   // картинки-иллюстрации — мимо
    const host = svg.parentElement; const bg = bgOf(host); const ink = parse(getComputedStyle(host).color);
    if (svg.closest("[data-track-locked], [aria-disabled=true], :disabled")) continue;   // закрытое и выключенное приглушено нарочно
    const paints = []; let gradPaint = false;
    for (const sh of svg.querySelectorAll("path, circle, rect, line, polyline, polygon, ellipse, text, use")) {
      const s = getComputedStyle(sh); if (s.display === "none" || s.visibility === "hidden") continue;
      if (/url\(/.test(s.fill) || /url\(/.test(s.stroke)) gradPaint = true;
      const so = +s.opacity * (+s.strokeOpacity || 0), fo = +s.opacity * (+s.fillOpacity || 0);
      const sc = parse(s.stroke), fc = parse(s.fill);
      if (sc && s.stroke !== "none" && parseFloat(s.strokeWidth) > 0 && so > 0.05) paints.push({ ...sc, a: sc.a * so });
      if (fc && s.fill !== "none" && fo > 0.05) paints.push({ ...fc, a: fc.a * fo });
    }
    if (!paints.length || gradPaint) continue;   // краска-градиент (url(#…)) — цвет не измерить, мимо
    const best = Math.max(...paints.map((p) => ratio(over(p, bg), bg)));
    const solid = paints.filter((p) => p.a > 0.5);
    const allDark = solid.length && solid.every((p) => lum(p) < 0.03), allLight = solid.length && solid.every((p) => lum(p) > 0.5);
    const odd = ink && (dark ? allDark && lum(ink) > 0.3 && lum(bg) < 0.25 : allLight && lum(ink) < 0.1 && lum(bg) > 0.4);
    if (best < 2 || odd) mark(svg, { kind: "ICON", ratio: +best.toFixed(2), fg: hex(over(solid[0] || paints[0], bg)), bg: hex(bg), ink: ink ? hex(ink) : "", odd: !!odd, text: label(svg), sig: sig(svg) });
  }
  // FIELD: буквы и подсказка в поле — к фону поля (фон поля свой или стекло «Линзы»)
  for (const el of document.querySelectorAll("input, textarea, select")) {
    if (!seen(el) || opac(el) < 0.55 || el.disabled) continue;
    const ty = (el.getAttribute("type") || el.tagName).toLowerCase();
    if (/^(hidden|file|submit|button|image|checkbox|radio|range|color)$/.test(ty)) continue;
    const st = getComputedStyle(el); const bg = bgOf(el);
    const fg0 = parse(st.webkitTextFillColor) || parse(st.color);
    if (fg0 && (el.value || el.tagName === "SELECT")) { const r = ratio(over(fg0, bg), bg); if (r < 3) mark(el, { kind: "FIELD", ratio: +r.toFixed(2), fg: hex(over(fg0, bg)), bg: hex(bg), text: (el.value || "").slice(0, 40) || label(el), sig: sig(el) }); }
    if (!el.value && el.placeholder) { const ph = parse(getComputedStyle(el, "::placeholder").color); if (ph) { const r = ratio(over(ph, bg), bg);
      if (r < 2.2) mark(el, { kind: "FIELD", ratio: +r.toFixed(2), fg: hex(over(ph, bg)), bg: hex(bg), text: "подсказка: " + el.placeholder.slice(0, 40), sig: sig(el) }); } }
  }
  // NATIVE: стрелки у чисел, календарь, список, галочки — системной темой
  const want = dark ? "dark" : "light";
  for (const el of document.querySelectorAll("input, select, textarea")) {
    if (!seen(el)) continue;
    const ty = (el.getAttribute("type") || el.tagName).toLowerCase();
    if (/^(hidden|file|submit|button|image)$/.test(ty)) continue;
    if (!/^(number|date|time|datetime-local|month|week|select|checkbox|radio|range|search|textarea|color)$/.test(ty)) continue;   // где браузер рисует своё
    const cs = getComputedStyle(el).colorScheme || "normal";
    const bgl = lum(bgOf(el)), isDarkBg = bgl < 0.2;
    const effective = /dark/.test(cs) && !/light/.test(cs) ? "dark" : /light/.test(cs) && !/dark/.test(cs) ? "light" : "light";
    if (effective !== (isDarkBg ? "dark" : "light")) mark(el, { kind: "NATIVE", ty, scheme: cs, want: isDarkBg ? "dark" : "light", text: label(el), sig: sig(el) });
  }
  return found;
};

const all = [];
const browser = await chromium.launch();
for (const who of USERS) for (const theme of THEMES) {
  const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: "ru-RU",
    colorScheme: theme, timezoneId: "Asia/Kamchatka" });
  const page = await ctx.newPage();
  const errs = []; page.on("pageerror", (e) => errs.push(String(e.message).slice(0, 160)));
  page.on("console", (m) => { if (m.type() === "error" && /crashed|Error/.test(m.text())) errs.push(m.text().slice(0, 160)); });   // упавший экран — тоже находка
  await page.goto(URL0, { waitUntil: "load" });
  await page.evaluate(([w, t]) => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem("__demo_who", w); localStorage.setItem("sa_a11y", t === "light" ? "1" : "0");
    localStorage.setItem("sa_theme_auto", "0"); }, [who, theme]);
  await page.goto(URL0, { waitUntil: "load" });
  await page.waitForFunction(() => !document.getElementById("sa-splash"), null, { timeout: 25000 }).catch(() => {});
  await sleep(1500);
  await page.addStyleTag({ content: "#demo-tg,#demo-strip,#demo-tgchat,#demo-push{display:none!important}" });
  // «Для чтения» — кнопкой в шапке: демо при входе возвращает хранилище человека, sa_a11y до перезагрузки не держится
  if (theme === "light") { await page.evaluate(() => { const b = document.querySelector('[aria-label^="Для чтения"]'); if (b) b.click(); }); await sleep(900);
    if (!(await page.evaluate(() => document.documentElement.classList.contains("sa-light")))) console.log("✗ «Для чтения» не включилась"); }
  const check = async (where) => {
    const found = await page.evaluate(ANALYZE, theme === "dark");
    for (const f of found) {
      f.who = who; f.theme = theme; f.where = where;
      if (all.filter((x) => x.sig === f.sig && x.theme === theme && x.kind === f.kind).length === 0 && f.kind !== "NATIVE") {
        try { const loc = page.locator(`[data-audit="${f.id}"]`).first(); await loc.scrollIntoViewIfNeeded({ timeout: 1500 });
          const box = await loc.boundingBox();
          if (box) { const pad = 26; const clip = { x: Math.max(0, box.x - pad), y: Math.max(0, box.y - pad), width: Math.min(393 - Math.max(0, box.x - pad), box.width + pad * 2), height: Math.min(852 - Math.max(0, box.y - pad), box.height + pad * 2) };
            if (clip.width > 4 && clip.height > 4) { f.shot = `${theme}-${who}-${where.replace(/[^\w-]+/g, "_")}-${f.id}.png`; await page.screenshot({ path: join(OUT, f.shot), clip }); } }
        } catch (e) { /* */ }
      }
      all.push(f);
    }
    await page.evaluate(() => document.querySelectorAll("[data-audit]").forEach((e) => e.removeAttribute("data-audit")));
    return found.length;
  };
  for (const s of SCREENS) {
    if (ONLY.size && !ONLY.has(s)) continue;
    try {
      await page.evaluate((x) => window.__saNav && window.__saNav(x), s); await sleep(1400);
      const cur = await page.evaluate(() => (window.__saScreen ? window.__saScreen() : ""));
      if (cur !== s) { console.log(`· ${theme}/${who}/${s}: не открылся (${cur})`); continue; }
      const n = await check(s);
      for (const re of DEEP[s] || []) {
        const ok = await page.evaluate((src) => { const r = new RegExp(src); const b = [...document.querySelectorAll("button, [role=button], label, a")].find((x) => r.test((x.innerText || "").replace(/\s+/g, " ").trim()) && x.getBoundingClientRect().width > 0);
          if (b) { b.scrollIntoView({ block: "center" }); b.click(); return true; } return false; }, re.source);
        if (!ok) continue; await sleep(1200); await check(s + ">" + re.source.replace(/[^А-Яа-яЁё\w ]+/g, ""));
      }
      console.log(`· ${theme}/${who}/${s}: ${n}`);
    } catch (e) { console.log(`· ${theme}/${who}/${s}: сбой ${String(e.message).split("\n")[0]}`); }
  }
  if (errs.length) console.log("ошибки страницы:", errs.slice(0, 3).join(" | "));
  await ctx.close();
}
await browser.close(); server.close();
writeFileSync(join(OUT, "audit.json"), JSON.stringify(all, null, 1));
// сводка: одно место — одна строка (по подписи), с экранами
const by = new Map();
for (const f of all) { const k = f.theme + "|" + f.kind + "|" + f.sig; const e = by.get(k) || { ...f, where: new Set() }; e.where.add(f.who + ":" + f.where); by.set(k, e); }
const rows = [...by.values()].sort((a, b) => a.theme.localeCompare(b.theme) || a.kind.localeCompare(b.kind) || (a.ratio || 0) - (b.ratio || 0));
for (const e of rows) console.log(`${e.theme} ${e.kind} ${e.ratio != null ? e.ratio : ""} ${e.fg || ""}/${e.bg || ""}${e.odd ? " тёмн/свет" : ""}${e.scheme ? " " + e.ty + " " + e.scheme + "→" + e.want : ""} «${e.text}» ${e.sig} [${[...e.where].slice(0, 4).join(", ")}${e.where.size > 4 ? " +" + (e.where.size - 4) : ""}]${e.shot ? " " + e.shot : ""}`);
console.log(`итого мест: ${rows.length} (находок ${all.length})`);
