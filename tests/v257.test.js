// v257 (Доп. 583): на посчитанных картинках всё читается. Владелец (запись экрана с Сиянием): «Элементы еле уловимы и почти
// не читабельны. Это касается всем живых фонов. Так же поппап выделяется, и в чате элементы😉». Над картинкой и движением —
// её размытая приглушённая копия (lib/live-wall.js FROST_CSS, mountFrost), в чате — она же (lib/wallpaper.js WALL_CSS);
// вызовы и карточки в чате, подсказка — стекло в тон, «без ответа» больше не просвечивает.
import { describe, it, expect, beforeEach } from "vitest";
import { readFileSync, readdirSync } from "node:fs";

const store = {};
globalThis.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; },
  get length() { return Object.keys(store).length; }, key: (i) => Object.keys(store)[i] ?? null };
if (typeof globalThis.window === "undefined") globalThis.window = globalThis;

const W = await import("../lib/wallpaper.js");
const S = await import("../lib/wall-scenes.js");
const L = await import("../lib/live-wall.js");
const rd = (f) => readFileSync(f, "utf8");
const clear = (o) => { for (const k of Object.keys(o)) delete o[k]; };
beforeEach(() => { clear(store); W.wallForTest("none"); });

describe("v257 · версия и журнал", () => {
  it("сборка — последняя версия с тестом; Дополнение 583 со словами владельца и проверками, строки до 120", () => {
    const n = Number(/· сборка v(\d+)/.exec(rd("ui/menu-trainer.jsx"))[1]);
    const max = Math.max(...readdirSync("tests").map((f) => { const m = /^v(\d+)\.test\.js$/.exec(f); return m ? Number(m[1]) : 0; }));
    expect(n).toBe(max);
    expect(n).toBeGreaterThanOrEqual(257);
    const c = rd("CHANGES.md"), part = c.slice(c.indexOf("# Дополнение 583"));
    expect(part).toMatch(/^# Дополнение 583 — .*\(v257\)/);
    for (const w of ["Элементы еле уловимы и почти не читабельны", "поппап выделяется", "FROST_CSS", "Проверки"]) expect(part, w).toContain(w);
    const end = part.indexOf("\n# Дополнение", 10), own = end > 0 ? part.slice(0, end) : part;
    expect(own).not.toContain("ЗАПОЛНИТЬ");
    for (const line of own.split("\n")) expect(line.length, line).toBeLessThanOrEqual(120);
  });
});

describe("v257 · матовая копия над картинкой (lib/live-wall.js)", () => {
  it("та же картинка (--sa-scene), размыта и приглушена: в тёмной темнее, в светлой светлее; выше движения", () => {
    const css = L.FROST_CSS;
    expect(css).toContain(".sa-live{z-index:0}");
    expect(css).toContain(".sa-frost{position:absolute;inset:-36px;z-index:1;pointer-events:none;background:linear-gradient(rgba(5,7,14,.3),rgba(5,7,14,.3)),var(--sa-scene);");
    expect(css).toContain("filter:blur(18px) saturate(1.08) brightness(.72)");
    expect(css).toContain("html.sa-light .sa-frost{background:linear-gradient(rgba(255,255,255,.26),rgba(255,255,255,.26)),var(--sa-scene);filter:blur(18px) saturate(1) brightness(1.01)}");
  });
  it("сверху прозрачнее (картинку видно над шапкой), ниже почти сплошная: под карточками — мягкое пятно цвета", () => {
    const m = /-webkit-mask-image:linear-gradient\(180deg,rgba\(0,0,0,([\d.]+)\) 0%,rgba\(0,0,0,([\d.]+)\) 14%,rgba\(0,0,0,([\d.]+)\) 34%\)/.exec(L.FROST_CSS);
    expect(m).toBeTruthy();
    const [a, b, c] = m.slice(1).map(Number);
    expect(a).toBeLessThan(b); expect(b).toBeLessThan(c); expect(c).toBeGreaterThanOrEqual(0.9);
    expect(L.FROST_CSS).toContain("\nmask-image:linear-gradient(180deg,rgba(0,0,0," + m[1] + ") 0%");
  });
  it("без размытия под карточками (backdrop-filter): оно делает карточку рамкой для «fixed»-слоёв внутри", () => {
    expect(L.FROST_CSS).not.toContain("backdrop-filter");
    expect(W.WALL_CSS).not.toMatch(/data-lens-card[^}]*backdrop-filter/);
  });
  it("mountFrost: у посчитанных картинок — слой в сцене (один), у остальных — убирает; CSS — вместе с движением", () => {
    const made = [];
    const sc = { children: [], appendChild: (c) => sc.children.push(c) };
    const doc = { createElement: () => { const o = { attrs: {}, classList: { contains: (c) => (o.className || "").split(" ").includes(c) }, setAttribute: (k, v) => { o.attrs[k] = v; },
      remove: () => { sc.children = sc.children.filter((x) => x !== o); } }; made.push(o); return o; } };
    for (const v of S.SCENE_IDS) { const el = L.mountFrost(sc, v, doc); expect(el.className, v).toBe("sa-frost"); expect(el.attrs["aria-hidden"]).toBe("true"); }
    expect(sc.children.length).toBe(1); expect(made.length).toBe(1);
    for (const v of ["hall", "sea", "own", "none"]) { L.mountFrost(sc, "kamchatka", doc); expect(L.mountFrost(sc, v, doc), v).toBeNull(); expect(sc.children.length, v).toBe(0); }
    const st = []; L.ensureLiveCss({ head: { appendChild: (e) => st.push(e) }, getElementById: () => null, createElement: () => ({}) });
    expect(st[0].textContent).toBe(L.LIVE_CSS + "\n" + S.SCENE_CSS + "\n" + L.FROST_CSS);
  });
  it("App: копия — сразу после движения; класс посчитанной картинки на <html>", () => {
    const app = rd("App.jsx");
    expect(app).toContain('mountLive(sc, wallVisible ? wallSt.v : "none", a11y);   // v254: движение живой картинки — поверх неё, в той же сцене\n        mountFrost(sc, wallVisible ? wallSt.v : "none");');
    expect(app).toContain("document.documentElement.classList.toggle(PIC_CLASS, wallVisible && wallPic(wallSt.v));");
    expect(W.PIC_CLASS).toBe("sa-wall-pic");
    expect(S.SCENE_IDS.map((v) => W.wallPic(v))).toEqual([true, true, true]);
    expect(["hall", "sea", "own", "none"].map((v) => W.wallPic(v))).toEqual([false, false, false, false]);
  });
});

describe("v257 · чат и подсказка на картинке (lib/wallpaper.js WALL_CSS)", () => {
  const css = () => W.WALL_CSS;
  it("фон чата над посчитанной картинкой — та же матовая копия (под содержимым)", () => {
    expect(css()).toContain("html.sa-wall-pic .sa-dlg.ch,html.sa-wall-pic .sa-dlg.dc{isolation:isolate}");
    expect(css()).toContain("html.sa-wall-pic .sa-dlg.ch::before,html.sa-wall-pic .sa-dlg.dc::before{content:\"\";position:absolute;inset:-36px;z-index:-1;pointer-events:none;");
    expect(css()).toContain("var(--sa-scene);filter:blur(18px) saturate(1.08) brightness(.7)}");
  });
  it("вызовы — одного вида (стекло в тон), «без ответа» не просвечивает: тусклее только текст", () => {
    expect(css()).toContain("html.sa-wall .sa-dlg.ch .ch-call{background:rgba(14,16,26,0.5);");
    expect(css()).toContain("html.sa-wall .sa-dlg.ch .ch-call.stale{opacity:1}");
    expect(css()).toContain("html.sa-wall .sa-dlg.ch .ch-call.stale .ch-call-t{opacity:.82}");
    expect(css()).toContain("html.sa-wall .sa-dlg.ch.lt .ch-call{background:rgba(255,255,255,0.62);");
    expect(rd("ui/chat.jsx")).toContain(".ch-call.stale{border-color:var(--edge);opacity:.82}");   // без картинки — как было
  });
  it("рамки вызовов — свои из чата (var(--edge-gold), var(--edge)): в синей и других палитрах — в цвет палитры", () => {
    expect(rd("ui/chat.jsx")).toContain("border:1px solid var(--edge-gold)");
    for (const line of css().split("\n").filter((l) => l.includes(".ch-call"))) expect(line).not.toContain("border-color");
  });
  it("карточки смен в чате — тем же стеклом, вырезы — в цвет фона", () => {
    expect(css()).toContain("html.sa-wall .sa-dlg.ch .ch-card{background:rgba(14,16,26,0.5)}");
    expect(css()).toContain("html.sa-wall .sa-dlg.ch .ch-card::before,html.sa-wall .sa-dlg.ch .ch-card::after{background:rgba(9,11,19,0.9)}");
  });
  it("подсказка — стекло с размытием под собой (она в своём слое, внутри нет «fixed»); в светлой — светлое", () => {
    // v260 (Доп. 586): плотнее — 0,58 и 0,72 пропускали экран сквозь подсказку (размытие под ней не срабатывает)
    expect(css()).toContain("html.sa-wall .sa-hintglow{background:rgba(16,18,30,0.9) !important;-webkit-backdrop-filter:blur(18px) saturate(130%);backdrop-filter:blur(18px) saturate(130%)}");
    expect(css()).toContain("html.sa-wall.sa-light .sa-hintglow{background:rgba(255,253,248,0.94) !important}");
    expect(rd("ui/widgets.jsx")).toContain('<div className="sa-hintglow"');
  });
  it("каждая строка — только при картинке (html.sa-wall…)", () => {
    for (const line of css().split("\n")) expect(line.startsWith("html.sa-wall")).toBe(true);
  });
});
