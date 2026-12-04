// v245 (Доп. 571): без VPN приложение снова открывается. Скрипт Telegram (telegram-web-app.js) — со своего сайта:
// /tg/telegram-web-app.js, vercel.json пересылает его в telegram.org. telegram.org с осени 2026 режут у Ростелекома и МТС:
// скрипт в <head> висел, и страница не шла дальше. Владелец: «без vpn перестал грузить приложение🤦‍♂️».
import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";

const rd = (f) => readFileSync(f, "utf8");
const TAG = '<script src="/tg/telegram-web-app.js"></script>';
const STRIP = /<script src="[^"]*telegram-web-app\.js"><\/script>/;

describe("v245 · версия и журнал", () => {
  it("сборка — последняя версия с тестом; Дополнение 571 со словами владельца, строки до 120", () => {
    const n = Number(/· сборка v(\d+)/.exec(rd("ui/menu-trainer.jsx"))[1]);
    const max = Math.max(...readdirSync("tests").map((f) => { const m = /^v(\d+)\.test\.js$/.exec(f); return m ? Number(m[1]) : 0; }));
    expect(n).toBe(max);
    expect(n).toBeGreaterThanOrEqual(245);
    const c = rd("CHANGES.md"), part = c.slice(c.indexOf("# Дополнение 571"));
    expect(part).toMatch(/^# Дополнение 571 — .*\(v245\)/);
    for (const w of ["без vpn перестал грузить приложение", "telegram.org", "/tg/telegram-web-app.js", "vercel.json", "Ростелеком", "v246"])
      expect(part, w).toContain(w);
    const end = part.indexOf("\n# Дополнение", 10), own = end > 0 ? part.slice(0, end) : part;
    for (const line of own.split("\n")) expect(line.length, line).toBeLessThanOrEqual(120);
  });
});

describe("v245 · скрипт Telegram со своего сайта", () => {
  it("index.html: тег один, со своего адреса, обычный (без async и defer); на telegram.org страница не ходит", () => {
    const html = rd("index.html");
    expect(html).toContain(TAG);
    expect(html.split("telegram-web-app.js").length - 1).toBe(1);
    expect(html).not.toContain("https://telegram.org");
    expect(html).not.toMatch(/<script[^>]*telegram-web-app\.js[^>]*(async|defer)/);
  });
  it("порядок прежний: после ранних настроек и preconnect, до Telegram-инициализации; без скрипта она молча выходит", () => {
    const html = rd("index.html"), at = html.indexOf(TAG);
    expect(at).toBeGreaterThan(html.indexOf("if (navigator.standalone === true)"));
    expect(at).toBeGreaterThan(html.indexOf('<link rel="preconnect" href="https://gvxhgdynjuaisswplroh.supabase.co" crossorigin>'));
    expect(at).toBeLessThan(html.indexOf("// Telegram-инициализация"));
    expect(html).toContain("var tg = window.Telegram && window.Telegram.WebApp;\n          if (!tg) return;");
  });
  it("vercel.json: /tg/telegram-web-app.js → telegram.org (как /sb/ → Supabase); браузер держит его сутки", () => {
    const v = JSON.parse(rd("vercel.json"));
    expect(v.rewrites).toContainEqual({ source: "/tg/telegram-web-app.js", destination: "https://telegram.org/js/telegram-web-app.js" });
    // других пересылок, которые перехватили бы /tg/, нет
    for (const r of v.rewrites) if (r.source !== "/tg/telegram-web-app.js") expect(r.source.startsWith("/tg") || r.source === "/(.*)", r.source).toBe(false);
    const all = v.headers.findIndex((h) => h.source === "/(.*)"), tg = v.headers.findIndex((h) => h.source === "/tg/(.*)");
    expect(tg).toBeGreaterThan(all);   // позже общего «no-cache» — его Cache-Control главнее
    expect(v.headers[tg].headers).toEqual([{ key: "Cache-Control", value: "public, max-age=86400" }]);
  });
  it("сервис-воркер не трогает /tg/: свой адрес, не сборка, не картинка — браузер берёт сам (из сети или кэша)", () => {
    const sw = rd("public/sw.js");
    expect(sw).toContain('const isAsset = (u) => u.origin === self.location.origin && u.pathname.startsWith("/assets/");');
    expect(sw).toContain("const isImage = (u) => /\\.(png|jpe?g|webp|gif|svg|ico)$/i.test(u.pathname)");
    expect(sw).not.toContain("/tg/");
  });
  it("сборки для проверок и демо убирают и новый тег", () => {
    for (const f of ["tools/claude/build.mjs", "tools/claude/build-prod.mjs", "tools/claude/demo-app/build.mjs"])
      expect(rd(f), f).toContain('html.replace(/<script src="[^"]*telegram-web-app\\.js"><\\/script>/, "")');
    const html = rd("index.html").replace(STRIP, "");
    expect(html).not.toContain("telegram-web-app.js\"></script>");
    expect(html).toContain("// Telegram-инициализация");
  });
});
