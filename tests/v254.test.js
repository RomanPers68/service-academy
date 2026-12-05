// v254 (Доп. 580): «Живые картинки» под стеклом. Владелец: «Ну давай ещё поработаем над разнообразием и красотой😉» →
// выбрал «Живые материалы», «Живые картинки», «Новые цвета»; это второе (после доводки материалов в v253). Обещано:
// «Картинки под стеклом в медленном движении: Камчатка (сопки и вулкан на рассвете), северное сияние, океан, огни зала.
// Рисую их кодом, без чужих фото. В спокойном режиме они стоят на месте.» Рисунки — lib/wall-scenes.js, движение —
// lib/live-wall.js, выбор — lib/wallpaper.js и шторка «Картинка» (ui/appearance.jsx), сцена — App.jsx.
import { describe, it, expect, beforeEach } from "vitest";
import React from "react";
import { renderToString } from "react-dom/server";
import { readFileSync, readdirSync } from "node:fs";

const store = {};
globalThis.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; },
  get length() { return Object.keys(store).length; }, key: (i) => Object.keys(store)[i] ?? null };
const sess = {};
globalThis.sessionStorage = { getItem: (k) => (k in sess ? sess[k] : null), setItem: (k, v) => { sess[k] = String(v); }, removeItem: (k) => { delete sess[k]; } };
if (typeof globalThis.window === "undefined") globalThis.window = globalThis;
if (typeof globalThis.navigator === "undefined") globalThis.navigator = { userAgent: "node", onLine: true };

const W = await import("../lib/wallpaper.js");
const S = await import("../lib/wall-scenes.js");
const L = await import("../lib/live-wall.js");
const A = await import("../lib/appearance.js");
const rd = (f) => readFileSync(f, "utf8");
const h = React.createElement;
const R = (el) => renderToString(el).replace(/<!-- -->/g, "");
const clear = (o) => { for (const k of Object.keys(o)) delete o[k]; };
const noop = () => {};
const T = { screen: {}, lessHead: {}, backBtn2: {}, lessHeadTitle: {}, modCard: {}, modTitle: { color: "#EFE4C8" }, modSub: { color: "#9C8760" }, modArrow: {}, para: {} };
const all = { T, a11y: false, look: "lens", big: false, themeAuto: false, onA11y: noop, onBig: noop, onThemeAuto: noop, level: 0, bg: "warm", calm: false, onBg: noop,
  onCalm: noop, lbg: "cream", onLbg: noop, wall: "none", onWall: noop, onWallPhoto: noop, onBack: noop };
const NEW = ["kamchatka", "aurora", "ocean"];
const dataUrls = (css) => [...css.matchAll(/url\("data:image\/svg\+xml,([^"]*)"\)/g)].map((m) => m[1]);

beforeEach(() => { clear(store); clear(sess); W.wallForTest("none"); });

describe("v254 · версия и журнал", () => {
  it("сборка — последняя версия с тестом; Дополнение 580 со словами владельца и проверками, строки до 120", () => {
    const n = Number(/· сборка v(\d+)/.exec(rd("ui/menu-trainer.jsx"))[1]);
    const max = Math.max(...readdirSync("tests").map((f) => { const m = /^v(\d+)\.test\.js$/.exec(f); return m ? Number(m[1]) : 0; }));
    expect(n).toBe(max);
    expect(n).toBeGreaterThanOrEqual(254);
    const c = rd("CHANGES.md"), part = c.slice(c.indexOf("# Дополнение 580"));
    expect(part).toMatch(/^# Дополнение 580 — .*\(v254\)/);
    for (const w of ["Ну давай ещё поработаем над разнообразием и красотой😉", "Рисую их кодом, без чужих фото. В спокойном режиме они стоят на месте.",
      "lib/wall-scenes.js", "lib/live-wall.js", "Камчатка", "Сияние", "Тихий океан", "Зал", "Проверки"]) expect(part, w).toContain(w);
    const end = part.indexOf("\n# Дополнение", 10), own = end > 0 ? part.slice(0, end) : part;
    expect(own).not.toContain("ЗАПОЛНИТЬ");
    for (const line of own.split("\n")) expect(line.length, line).toBeLessThanOrEqual(120);
  });
});

describe("v254 · картинки (lib/wallpaper.js)", () => {
  it("живые — сразу после «Без картинки»: Камчатка, Сияние, Тихий океан, за ними живой «Зал»; прежние — как были", () => {
    expect(W.WALLS).toEqual(["none", "kamchatka", "aurora", "ocean", "hall", "sea", "sunset", "garden", "own"]);
    expect(NEW.map((v) => W.WALL_NAMES[v])).toEqual(["Камчатка", "Сияние", "Тихий океан"]);
    expect(NEW.map((v) => W.WALL_SUBS[v])).toEqual(["сопки и вулкан на рассвете", "северное сияние и звёзды", "волны и дорожка на воде"]);
    expect(W.WALLS.filter((v) => W.wallLive(v))).toEqual(["kamchatka", "aurora", "ocean", "hall"]);
    expect(L.LIVE_WALLS).toEqual(["kamchatka", "aurora", "ocean", "hall"]);
    for (const v of NEW) expect(A.WALL_WORD[v], v).toMatch(/^картинка «/);
  });
  it("выбор запоминается, как у прежних; незнакомое — «без картинки»", () => {
    W.setWall("aurora"); expect(store.sa_wall).toBe("aurora"); expect(W.wall()).toBe("aurora");
    expect(W.wallOn("kamchatka", null)).toBe(true);
    W.setWall("вулкан"); expect(W.wall()).toBe("none");
  });
  it("рисунки кодом: у тёмной и светлой темы свои, ничего не скачивается (только data:), адреса без голых # и <", () => {
    for (const v of NEW) for (const light of [false, true]) {
      const css = W.wallLayers(v, light, null, 1);
      expect(css, v).toBeTruthy();
      expect(css.replace(/url\("data:image\/svg\+xml,[^"]*"\)/g, "")).not.toContain("url(");
      for (const u of dataUrls(css)) { expect(u).not.toMatch(/[#<>\n]/); expect(decodeURIComponent(u)).toMatch(/^<svg xmlns='http:\/\/www\.w3\.org\/2000\/svg'/); }
    }
    for (const v of NEW) expect(W.wallLayers(v, false), v).not.toBe(W.wallLayers(v, true));
    // последний слой — небо (градиент), сверху вниз — рисунки
    for (const v of NEW) expect(S.sceneLayers(v, false).at(-1), v).toMatch(/^linear-gradient\(180deg,/);
  });
  it("цвет верха картинки — небо (Telegram красит строку под него)", () => {
    for (const v of NEW) {
      expect(W.wallTop(v, false), v).toBe(S.SCENE_TOP.dark[v]);
      expect(W.wallTop(v, true), v).toBe(S.SCENE_TOP.light[v]);
      expect(S.sceneLayers(v, false).at(-1)).toContain(S.SCENE_TOP.dark[v] + " 0%");
    }
    expect(W.wallTop("sea", false)).toBe("#0B2533");   // прежние — как были
  });
  it("названия картинок — не названия заведений (короткие — только словами, не в кавычках)", () => {
    for (const f of ["lib/wallpaper.js", "lib/appearance.js", "lib/wall-scenes.js", "lib/live-wall.js"]) expect(rd(f), f).not.toMatch(/«Океан»|"Океан"/);
  });
});

describe("v254 · рисунки (lib/wall-scenes.js)", () => {
  it("рисунок держит высоту и стоит по центру: позиция по вертикали считается от свободного места", () => {
    expect(S.posY(0.05, 0.46)).toBeCloseTo(9.259, 2);
    expect(S.posY(0, 0.56)).toBe(0);
    const k = S.sceneLayers("kamchatka", false).join(","), G = S.GEO.kamchatka;
    expect(k).toContain(" 50% " + S.posY(G.volc.top, G.volc.h) + "%/auto 46% no-repeat");
    expect(G.volc.ar).toBeCloseTo(1000 / 460, 5);
    expect(G.crater.x).toBeGreaterThan(0.55); expect(G.crater.x).toBeLessThan(0.73);   // на телефоне кратер в кадре (видна середина рисунка)
  });
  it("вулканы: Корякская и Авачинская со снегом, языками снега и паром; освещённый склон гаснет книзу (маска)", () => {
    for (const light of [false, true]) {
      const v = S.volcanoSvg(light);
      expect(v).toMatch(/^<svg xmlns='http:\/\/www\.w3\.org\/2000\/svg' width='1000' height='460'/);
      for (const w of ["id='kr'", "id='ks'", "id='ar'", "id='as'", "mask='url(#km)'", "mask='url(#am)'", "filter='url(#bl)'", "filter='url(#tb)'"]) expect(v, w).toContain(w);
      expect((v.match(/opacity='0\.\d+'\/>/g) || []).length).toBeGreaterThan(30);   // языки снега
    }
  });
  it("холмы и тундра — плитка вбок без шва: гребень начинается и кончается на одной высоте", () => {
    for (const svg of [S.footSvg(false), S.nearSvg(true), S.tundraSvg(false, true), S.tundraSvg(true, false)]) {
      const d = /<path d='(M0 [\d.]+[^']*)'/.exec(svg)[1], y0 = d.split(" ")[1];
      expect(d, svg.slice(0, 80)).toMatch(new RegExp(" 1200 " + y0 + " L1200 "));
    }
  });
  it("сияние: лучи с градиентом, кромка складками; разные рисунки по seed; светлое — пастель", () => {
    const a = S.curtainSvg(false, 1), b = S.curtainSvg(false, 2);
    expect(a).not.toBe(b);
    expect((a.match(/fill='url\(#g\)'/g) || []).length).toBeGreaterThan(100);
    expect(a).toContain("stop-color='#5ED6A6'");
    expect(S.curtainSvg(true, 1)).toContain("stop-color='#9FE8CB'");
  });
  it("океан: луна (в светлой — солнце), дорожка тянется на свою полосу и гаснет к нам; звёзд в светлой нет", () => {
    const d = S.sceneLayers("ocean", false).join(","), l = S.sceneLayers("ocean", true).join(",");
    expect(d).toContain("radial-gradient(circle 16px at 70% 15%,#F7F0DC 0");
    expect(l).toContain("radial-gradient(circle 16px at 70% 15%,#FFFDF4 0");
    expect(S.glitterSvg(false, 1)).toContain("preserveAspectRatio='none'");
    const alphas = [...S.glitterSvg(false, 1).matchAll(/cy='([\d.]+)'[^>]*fill-opacity='([\d.]+)'/g)].map((m) => [Number(m[1]), Number(m[2])]);
    expect(Math.max(...alphas.filter(([y]) => y > 450).map(([, a]) => a))).toBeLessThan(0.2);
    expect(d).toContain("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='360' height='260'");
    expect(l).not.toContain("width='360' height='260'");
  });
  it("масштаб k: у плиток звёзды и огни мельче, но не исчезают", () => {
    expect(S.sceneLayers("ocean", false, 0.3).join(",")).toContain("radial-gradient(circle 5px at 70% 15%");
    expect(S.sceneLayers("kamchatka", false, 0.3).join(",")).toContain(" 0 0/180px 130px repeat");
  });
});

describe("v254 · движение (lib/live-wall.js)", () => {
  it("у живых — части с анимацией, у прежних — ничего; в светлой нет мерцающих звёзд и падающей звезды", () => {
    for (const v of ["kamchatka", "aurora", "ocean", "hall"]) {
      const d = L.liveHtml(v, false), l = L.liveHtml(v, true);
      expect(d, v).toMatch(/^<span class="lw/);
      expect((d.match(/animation:lw[A-Z]\w+ /g) || []).length, v).toBeGreaterThanOrEqual(4);
      expect(l, v).not.toContain("lwTwinkle");
      expect(l, v).not.toContain("lwMeteor");
      for (const m of d.matchAll(/style="([^"]*)"/g)) expect(m[1]).not.toMatch(/url\('/);   // фон — url(&quot;…&quot;): внутри рисунка свои одинарные
      if (/url\(/.test(d)) expect(d).toContain("url(&quot;data:image/svg+xml,");
    }
    for (const v of ["none", "sea", "sunset", "garden", "own", "x"]) expect(L.liveHtml(v, false)).toBe("");
    expect(L.liveHtml("kamchatka", false)).toContain("lwTwinkle");
    expect(L.liveHtml("aurora", false)).toContain("lwMeteor");
  });
  it("Камчатка: пар — в рамке точно по рисунку вулканов, над кратером Авачинской; облака плывут, бухта мерцает", () => {
    const k = L.liveHtml("kamchatka", false), G = S.GEO.kamchatka;
    expect(k).toContain('<span class="lw-box" style="top:5%;height:46%;left:50%;aspect-ratio:2.1739;transform:translateX(-50%)">');
    expect((k.match(/lwPuff 15s linear/g) || []).length).toBe(3);
    expect(k).toContain("left:" + +(G.crater.x * 100).toFixed(3) + "%;top:" + +(G.crater.y * 100).toFixed(3) + "%");
    expect((k.match(/lwDrift/g) || []).length).toBe(2);
    expect((k.match(/lwShimmer/g) || []).length).toBe(2);
  });
  it("сияние: занавес колышется (наклон от нижней кромки); океан: дорожка переливается тремя слоями, волны дышат слоем", () => {
    expect(L.liveHtml("aurora", false)).toContain("transform-origin:50% 100%");
    expect(L.liveHtml("aurora", false)).toContain("lwSway 13s");
    const o = L.liveHtml("ocean", false);
    expect((o.match(/lwShimmer/g) || []).length).toBe(3);
    expect((o.match(/lwBob/g) || []).length).toBe(1);
  });
  it("зал: огни дышат на тех же местах, что на картинке; боке всплывают", () => {
    const hh = L.liveHtml("hall", false);
    expect((hh.match(/lwBreath/g) || []).length).toBe(S.LAMPS.length);
    for (const [x, y] of S.LAMPS) expect(hh).toContain("left:calc(" + x + "% - ");
    expect((hh.match(/lwBokeh/g) || []).length).toBe(6);
  });
  it("CSS: только прозрачность и сдвиг; спокойный режим и «уменьшить движение» — слоя нет; пауза без касаний", () => {
    const css = L.LIVE_CSS;
    for (const k of ["@keyframes lwTwinkle", "@keyframes lwPuff", "@keyframes lwSway", "@keyframes lwMeteor", "@keyframes lwBokeh", "@keyframes lwBob"]) expect(css, k).toContain(k);
    for (const m of css.matchAll(/@keyframes \w+\{(.*)\}$/gm)) expect(m[1].replace(/opacity:[\d.]+|transform:[^;}]+|[\d.]+%|[{};]/g, "").trim(), m[0].slice(0, 30)).toBe("");
    expect(css).toContain("html.sa-calm .sa-live{display:none!important}");
    expect(css).toContain("@media (prefers-reduced-motion:reduce){.sa-live{display:none!important}}");
    expect(css).toContain("html.sa-live-rest #sa-live .lw{animation-play-state:paused!important}");
    expect(L.REST_MS).toBe(90000);
  });
  it("mountLive: кладёт слой в сцену, ту же картинку не трогает, смену — перерисовывает, без живой — убирает", () => {
    const made = [];
    const el = () => { const o = { attrs: {}, children: [], classList: { contains: (c) => (o.className || "").split(" ").includes(c) },
      setAttribute: (k, v) => { o.attrs[k] = v; }, getAttribute: (k) => o.attrs[k], remove: () => { sc.children = sc.children.filter((x) => x !== o); }, set innerHTML(v) { o.html = v; o.writes = (o.writes || 0) + 1; }, get innerHTML() { return o.html; } }; made.push(o); return o; };
    const doc = { createElement: el, head: { appendChild: noop }, getElementById: () => ({}) };
    const sc = { children: [], appendChild: (c) => sc.children.push(c) };
    const a = L.mountLive(sc, "aurora", false, doc);
    expect(sc.children.length).toBe(1); expect(a.getAttribute("data-live")).toBe("aurora|d"); expect(a.id).toBe("sa-live");
    expect(a.innerHTML).toBe(L.liveHtml("aurora", false, 1));
    L.mountLive(sc, "aurora", false, doc); expect(a.writes).toBe(1);
    L.mountLive(sc, "aurora", true, doc); expect(a.writes).toBe(2); expect(a.getAttribute("data-live")).toBe("aurora|l");
    L.mountLive(sc, "sea", false, doc); expect(sc.children.length).toBe(0);
  });
  it("пауза без касаний: через срок — класс на <html>, касание снимает", async () => {
    const cls = new Set(), ev = {};
    const win = { document: { documentElement: { classList: { contains: (c) => cls.has(c), add: (c) => cls.add(c), remove: (c) => cls.delete(c) } } },
      addEventListener: (e, f) => { ev[e] = f; } };
    expect(L.armLiveRest(win, 20)).toBe(true);
    expect(L.armLiveRest(win, 20)).toBe(false);   // один раз
    expect(Object.keys(ev).sort()).toEqual(["keydown", "pointerdown", "scroll", "touchstart", "wheel"]);
    await new Promise((r) => setTimeout(r, 60));
    expect(cls.has("sa-live-rest")).toBe(true);
    ev.pointerdown(); expect(cls.has("sa-live-rest")).toBe(false);
  });
});

describe("v254 · App и «Картинка» (App.jsx, ui/appearance.jsx)", () => {
  it("App: CSS движения при запуске, слой в сцене, пауза без касаний; фон сцены кладётся только при смене", () => {
    const app = rd("App.jsx");
    expect(app).toContain('import { mountLive, armLiveRest, ensureLiveCss } from "./lib/live-wall.js";');
    expect(app).toContain("try { ensureLiveCss(); } catch (e) {}");
    expect(app).toContain('mountLive(sc, wallVisible ? wallSt.v : "none", a11y);');
    expect(app).toContain("React.useEffect(() => { armLiveRest(window); }, []);");
    expect(app).toContain("if (sc.__saScene !== scene) {");
  });
  it("шторка «Картинка»: девять плиток, у живых — движение (кроме спокойного режима); подпись выбранной живой", async () => {
    const { AppearanceScreen } = await import("../ui/appearance.jsx");
    const html = R(h(AppearanceScreen, { ...all, wall: "kamchatka", initialSheet: "wall" }));
    for (const v of W.WALLS) expect(html, v).toContain('data-wall-opt="' + v + '"');
    expect((html.match(/data-wall-live=""/g) || []).length).toBe(4);
    expect(html).toContain("Камчатка: сопки и вулкан на рассвете, медленно движется.");
    const calm = R(h(AppearanceScreen, { ...all, wall: "ocean", calm: true, initialSheet: "wall" }));
    expect(calm).not.toContain('data-wall-live=""');
    expect(calm).toContain("Тихий океан: волны и дорожка на воде. В спокойном режиме стоит на месте.");
    expect(R(h(AppearanceScreen, { ...all, wall: "sea", initialSheet: "wall" }))).toContain("Море: глубина и бирюза.");
  });
  it("обёртка цветов не трогает рисунки: у рассвета, огней и звёзд свои цвета", () => {
    const pw = rd("tools/claude/palette-wrap.mjs");
    expect(pw).toContain('"lib/wall-scenes.js"'); expect(pw).toContain('"lib/live-wall.js"');
  });
});
