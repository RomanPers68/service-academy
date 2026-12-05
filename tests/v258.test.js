// v258 (Доп. 584): «Пастель» — стиль по картинкам владельца, светлый и ночной. Владелец о макетах: «Оба прекрасны☺️
// Делаем😉». Вид «Пастель» (сплошные карточки, круглые кнопки с мягкой тенью — lib/materials.js PASTEL, ui/look-skins.js
// pastelCss), цвет «Небо» (lib/palette.js), картинка «Пастель» (tools/claude/pastel-art.mjs → public/assets/pastel),
// синий фон тёмной темы (lib/backdrop.js), холодные чернила (lib/ink.js) и три готовых стиля: «Пастель», «Ночная
// пастель», «Небо».
import { describe, it, expect, beforeEach } from "vitest";
import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";

const store = {};
globalThis.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; },
  get length() { return Object.keys(store).length; }, key: (i) => Object.keys(store)[i] ?? null };
if (typeof globalThis.window === "undefined") globalThis.window = globalThis;

const P = await import("../lib/palette.js");
const BG = await import("../lib/backdrop.js");
const M = await import("../lib/materials.js");
const HL = await import("../lib/home-look.js");
const SK = await import("../ui/look-skins.js");
const W = await import("../lib/wallpaper.js");
const A = await import("../lib/appearance.js");
const INK = await import("../lib/ink.js");
const ART = await import("../tools/claude/pastel-art.mjs");
const rd = (f) => readFileSync(f, "utf8");
const clear = (o) => { for (const k of Object.keys(o)) delete o[k]; };
const rgb = (s) => s.match(/\d+(\.\d+)?/g).map(Number);
function webp(file) {
  const b = readFileSync(file);
  expect(b.toString("latin1", 0, 4) + b.toString("latin1", 8, 12), file).toBe("RIFFWEBP");
  const kind = b.toString("latin1", 12, 16);
  if (kind === "VP8X") return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3), alpha: !!(b[20] & 0x10) };
  if (kind === "VP8L") { const v = b.readUInt32LE(21); return { w: (v & 0x3fff) + 1, h: ((v >> 14) & 0x3fff) + 1, alpha: !!((v >> 28) & 1) }; }
  return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff, alpha: false };
}
beforeEach(() => { clear(store); W.wallForTest("none"); });

describe("v258 · версия и журнал", () => {
  it("сборка — последняя версия с тестом; Дополнение 584 со словами владельца и проверками, строки до 120", () => {
    const n = Number(/· сборка v(\d+)/.exec(rd("ui/menu-trainer.jsx"))[1]);
    const max = Math.max(...readdirSync("tests").map((f) => { const m = /^v(\d+)\.test\.js$/.exec(f); return m ? Number(m[1]) : 0; }));
    expect(n).toBe(max);
    expect(n).toBeGreaterThanOrEqual(258);
    const c = rd("CHANGES.md"), part = c.slice(c.indexOf("# Дополнение 584"));
    expect(part).toMatch(/^# Дополнение 584 — .*\(v258\)/);
    for (const w of ["Оба прекрасны☺️ Делаем😉", "Ночная пастель", "Небо", "lib/ink.js", "public/assets/pastel", "Проверки"]) expect(part, w).toContain(w);
    const end = part.indexOf("\n# Дополнение", 10), own = end > 0 ? part.slice(0, end) : part;
    expect(own).not.toContain("ЗАПОЛНИТЬ");
    for (const line of own.split("\n")) expect(line.length, line).toBeLessThanOrEqual(120);
  });
});

describe("v258 · цвет «Небо» (lib/palette.js)", () => {
  it("ясный голубой: оттенок 250, насыщенность — самая сочная, какую можно и своим цветом; заставка знает его цвета", () => {
    const sky = P.PALETTES.find((p) => p.id === "sky");
    expect(sky).toEqual({ id: "sky", name: "Небо", hue: 250, chroma: 1.15 });
    expect(sky.chroma).toBeLessThanOrEqual(P.CHROMA_MAX);
    const html = rd("index.html"), m = /var SA_PAL=(\{[^;]*\});/.exec(html);
    expect(JSON.parse(m[1]).sky).toEqual(P.splashOf("sky"));
    const [r, , b] = rgb("rgb(" + parseInt(P.toneOf("sky", "#C8A96E").slice(1, 3), 16) + ",0," + parseInt(P.toneOf("sky", "#C8A96E").slice(5, 7), 16) + ")");
    expect(b).toBeGreaterThan(r + 60);   // золото стало голубым
  });
});

describe("v258 · синий фон тёмной темы (lib/backdrop.js)", () => {
  it("четвёртый фон: сцена, сплошной цвет, образец, плотные слои, класс", () => {
    expect(BG.BACKDROPS).toContain("navy");
    expect(BG.BG_NAMES.navy).toBe("Синий");
    expect(BG.solidOf("navy")).toBe("#141F36");
    expect(BG.sceneOf("navy")).toContain("linear-gradient(160deg, #16213A 0%, #1A2846 50%, #131C33 100%)");
    expect(BG.SWATCH.navy).toEqual({ a: "#22314F", b: "#121B30" });
    expect(BG.surf("sheet", "#241B0E", "navy")).toBe("#1E2C48");
    expect(BG.sheetDark("navy").bg).toBe("linear-gradient(180deg,#2A3B5E,#1B2843)");
    expect(BG.BG_CLASSES.navy).toBe("sa-bg-navy");
    expect(A.BG_WORD.navy).toBe("синий");
  });
  it("плотные тёплые цвета в коде — синие той же светлоты; прозрачное и светлое — как было", () => {
    const out = BG.bsurf("linear-gradient(180deg,#2E2312,#1E170C)", "navy", true);
    for (const [, hx] of out.matchAll(/#([0-9A-F]{6})/g)) { const n = parseInt(hx, 16); expect((n & 255) - (n >> 16), hx).toBeGreaterThan(8); }
    expect(BG.bsurf("rgba(46,35,18,0.2)", "navy", true)).toBe("rgba(46,35,18,0.2)");
    expect(BG.bsurf("#F0E8D8", "navy", true)).toBe("#F0E8D8");
    expect(BG.bsurf("#2E2312", "navy", false)).toBe("#2E2312");   // светлая тема — как было
  });
  it("слои на переменных CSS (чат, столы) и двойники правил с тёплым фоном; заставка и шапка Telegram", () => {
    expect(BG.BACKDROP_CSS).toContain("html.sa-bg-navy .sa-dlg:not(.lt){--bg:#141F36;");
    expect(BG.BACKDROP_CSS).toContain("html.sa-bg-navy .tb,html.sa-bg-navy .tbm,html.sa-bg-navy .tbv{--bg:#141F36;");
    const twin = BG.bsurfCssFor([{ selectorText: ".x", style: { getPropertyValue: (p) => (p === "background-color" ? "#2E2312" : ""), getPropertyPriority: () => "" } }]);
    expect(twin).toContain("html.sa-bg-navy .x{background-color:");
    const html = rd("index.html");
    expect(html).toContain('dk = { graphite: "#121215", black: "#000000", navy: "#141F36", forest: "#1A241F" }');   // v259: и хвоя
    expect(html).toContain('var sbg={graphite:"#121215",black:"#000000",navy:"#141F36",forest:"#1A241F"}');
  });
});

describe("v258 · вид «Пастель» (lib/materials.js, lib/home-look.js, ui/look-skins.js)", () => {
  it("сплошная поверхность: карточка, кружок, кнопка — в обеих темах; фактурные материалы — как были", () => {
    expect(M.MATERIALS).toEqual(["marble", "wood", "velvet"]);
    expect(M.SOLIDS).toEqual(["pastel", "relief", "blot", "moss"]);   // v259: и «Рельеф», «Клякса», «Мох»
    expect(M.SURFACES).toEqual(["marble", "wood", "velvet", "pastel", "relief", "blot", "moss"]);   // v259
    expect(M.matCard("pastel", true)).toMatchObject({ bg: "linear-gradient(180deg,#FFFFFF 0%,#FDFDFE 100%)", ink: "#233F66" });
    expect(M.matCard("pastel", false)).toMatchObject({ bg: "linear-gradient(180deg,#2D4673 0%,#24395F 100%)", ink: "#EEF3FB" });
    expect(M.matButton("pastel", true)).toEqual({ bg: "linear-gradient(180deg,#D5AC70,#A27F2C)", ink: "#FFFFFF" });   // v259: в цвет палитры (тут — золото)
    expect(M.matButton("pastel", false)).toEqual({ bg: "linear-gradient(180deg,#FFF7EA,#EBDDC3)", ink: "#24395F" });
    for (const light of [false, true]) { const d = M.matDisc("pastel", light); expect(d.bg && d.rim && d.ring && d.hl, String(light)).toBeTruthy(); }
    expect(BG.SKIN_GLASS.pastel).toBe(M.PASTEL.card[0]);   // и карточки на стилях T
    expect(BG.SKIN_GLASS_LIGHT.pastel).toBe(M.PASTEL.card[1]);
  });
  it("вид поверх «Линзы»: класс sa-lk-pastel, название, слово, место в списке, движение плитки", () => {
    expect(HL.SKINS).toContain("pastel");
    expect(HL.LOOK_NAMES.pastel).toBe("Пастель");
    expect(HL.lensOn("pastel")).toBe(true);
    expect(HL.skinClass("pastel")).toBe("sa-lk-pastel");
    expect(A.LOOK_WORD.pastel).toBe("«Пастель»");
    const ap = rd("ui/appearance.jsx");
    expect(ap).toContain('pastel: { name: "Пастель", sub: "мягкие карточки, круглые кнопки" },');
    expect(ap).toContain('const LOOK_ORDER = ["lens", "frost", "marble", "wood", "velvet", "pastel", "relief", "blot", "moss", "paper", "brass", "neon", "line", "now"];');
    expect(ap).toContain('pastel: "drift"');
  });
  it("CSS: материал (переменные стекла, карточки, кнопка, плитки) и своё сверху — тени, залитые кнопки, сплошные панель и кружки", () => {
    const css = SK.PASTEL_CSS;
    expect(css).toContain("html.sa-lens.sa-lk-pastel,html.sa-lk-pastel .sa-look{--lk-glass:linear-gradient(180deg,#3A5888,#2C4672);");
    expect(css).toContain("html.sa-lens.sa-light.sa-lk-pastel,html.sa-light.sa-lk-pastel .sa-look{--lk-glass:linear-gradient(180deg,#FFFFFF,#F6F9FD);");
    expect(css).toContain('html.sa-light.sa-lk-pastel [data-lens-btn="main"]:not(#sa-v258){box-shadow:0 10px 22px rgba(162,127,44,0.38)!important}');
    expect(css).toContain("html.sa-light.sa-lk-pastel [data-now-stub] [data-now-lens]:not(#sa-v146):not(#sa-v258){background:linear-gradient(180deg,#D5AC70,#A27F2C)!important;");   // v259: в цвет палитры (в тестах — золото; в «Небе» — прежний голубой)
    expect(css).toContain("html.sa-lk-pastel [data-now-stub] [data-now-lens]:not(#sa-v146):not(#sa-v258) svg{stroke:#24395F!important}");
    expect(css).toContain("html.sa-light.sa-lk-pastel .sa-lensbar:not(#sa-v258){background:#FFFFFF!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;");
    expect(css).toContain("html.sa-lk-pastel .sa-look-lens [data-track-chip]:not(#sa-v146):not(#sa-v258) [data-orb-glass]{background:linear-gradient(180deg,#3A5888,#2C4672)!important;");
    expect(css).toContain("html.sa-lk-pastel .sa-look-lens [data-track-chip][data-track-locked]>span:not(#sa-v258){opacity:1!important}");
    expect(css).toContain("html.sa-light.sa-lk-pastel [data-lens-card][data-dim]:not(#sa-v258)>*{opacity:.62}");   // v260: было .45
    expect(css).toContain("html.sa-lk-pastel [data-lens-edge]:not([data-lens-float])");
    expect(css).toContain("html.sa-wall-pastel.sa-light.sa-lk-pastel .sa-dlg.ch.lt .ch-card:not(#sa-v258)::before");
    expect(css).toContain('html.sa-light.sa-lk-pastel [data-sa-topbar] button[aria-label="Тёмная тема"]:not(#sa-v258)');
    expect(SK.MATERIALS_CSS).not.toContain("sa-lk-pastel");   // фактурные — отдельно, как были
    expect(rd("ui/look-skins.js")).toContain('st.textContent += "\\n" + PASTEL_CSS;');
    expect(rd("ui/screens-gamification.jsx")).toContain('data-dim={done || hasAnyProgress ? undefined : ""}>');
  });
});

describe("v258 · картинка «Пастель» (lib/wallpaper.js, public/assets/pastel)", () => {
  it("сразу за живыми; название и подпись; слои — небо сверху, низ снизу, градиент; верх для Telegram", () => {
    expect(W.WALLS.slice(0, 6)).toEqual(["none", "kamchatka", "aurora", "ocean", "hall", "pastel"]);
    expect(W.WALL_NAMES.pastel).toBe("Пастель");
    expect(W.WALL_SUBS.pastel).toBe("облака и сад, ночью луна и горы");
    expect(A.WALL_WORD.pastel).toBe("картинка «Пастель»");
    for (const light of [false, true]) {
      const t = light ? "light" : "dark", lay = W.wallLayers("pastel", light);
      expect(lay).toContain('url("/assets/pastel/pastel-' + t + '-sky-1.webp") right top / min(100%, 480px, 55vh) auto no-repeat');
      expect(lay).toContain('url("/assets/pastel/pastel-' + t + '-ground-1.webp") right bottom / min(100%, 480px, 55vh) auto no-repeat');
    }
    expect(W.wallTop("pastel", true)).toBe("#FDF1EB");
    expect(W.wallTop("pastel", false)).toBe("#141F39");
    expect(W.wallPic("pastel")).toBe(false);   // не посчитанная: матовой копии над ней нет — рисунок стоит в свободных местах
    expect(W.wallLive("pastel")).toBe(false);
    expect(rd("App.jsx")).toContain('classList.toggle("sa-wall-pastel", wallVisible && wallSt.v === "pastel")');
  });
  it("четыре картинки с прозрачностью, втрое крупнее экрана в 393 точки, лёгкие; других в папке нет", () => {
    const want = ["pastel-dark-ground-1.webp", "pastel-dark-sky-1.webp", "pastel-light-ground-1.webp", "pastel-light-sky-1.webp"];
    expect(readdirSync("public/assets/pastel").filter((f) => f.startsWith("pastel-")).sort()).toEqual(want);   // v259: рядом — «Горы», «Кляксы», «Листья»
    for (const f of want) {
      const p = "public/assets/pastel/" + f, m = webp(p);
      expect(m.alpha, f).toBe(true);
      expect(m.w, f).toBe(1179);
      expect(statSync(p).size, f).toBeLessThan(120 * 1024);
    }
  });
  it("рисунки — кодом (tools/claude/pastel-art.mjs), в картинки — tools/claude/make-pastel.mjs", () => {
    for (const [fn, w, h] of [[ART.lightSky, 393, 240], [ART.lightGround, 393, 300], [ART.darkSky, 393, 300], [ART.darkGround, 393, 360]]) {
      const svg = fn();
      expect(svg).toContain("viewBox='0 0 " + w + " " + h + "'");
      expect(svg.length).toBeGreaterThan(4000);
    }
    const mk = rd("tools/claude/make-pastel.mjs");
    for (const w of ['join(ROOT, "public/assets/pastel")', "omitBackground: true", "pastel-light-sky-1.webp", "quality=84"]) expect(mk, w).toContain(w);
    expect(existsSync("tools/claude/pastel-art.mjs")).toBe(true);
  });
});

describe("v258 · готовые стили (lib/appearance.js)", () => {
  it("«Пастель», «Ночная пастель», «Небо» — в конце; ряды ровные (3 × 7)", () => {
    expect(A.STYLES).toHaveLength(30);   // v259: 3 × 10
    expect(A.STYLES.slice(18, 21).map(({ details, ...st }) => st)).toEqual([   // v259: за ними — ещё девять; v265: детали у всех «как у вида» — без них
      { id: "pastel", name: "Пастель", theme: "light", palette: "sky", look: "pastel", lbg: "white", wall: "pastel", font: "sans" },   // v263: и шрифт
      { id: "pastelnight", name: "Ночная пастель", theme: "dark", palette: "sky", look: "pastel", bg: "navy", wall: "pastel", font: "sans" },
      { id: "sky", name: "Небо", theme: "dark", palette: "sky", look: "lens", bg: "navy" }]);
    const cur = { ...A.DEFAULTS };
    expect(A.describeDraft(cur, A.STYLES.find((s) => s.id === "pastelnight"))).toBe("цвет «Небо», вид «Пастель», фон синий, картинка «Пастель», шрифт без засечек");   // v263: и шрифт
    expect(A.needsRestart(cur, A.STYLES.find((s) => s.id === "pastel"))).toBe(true);   // цвет — перезапуск, как у всех
  });
});

describe("v258 · холодные чернила (lib/ink.js)", () => {
  const hex = (h) => { const n = parseInt(h.slice(1), 16); return "rgb(" + (n >> 16) + ", " + ((n >> 8) & 255) + ", " + (n & 255) + ")"; };
  it("тёплый тёмный текст светлой темы — тёмно-синий; кремовый тёмной — голубовато-белый; той же светлоты", () => {
    for (const c of ["#2A1F0E", "#1A1008", "#6B5B40", "#948872", "#3A2E1C"]) {
      const [r, g, b] = rgb(INK.inkFor(hex(c), false));
      expect(b - r, c).toBeGreaterThan(25);
    }
    for (const c of ["#EFE4C8", "#F0E8D8", "#B8B0A0", "#A09080"]) {
      const [r, g, b] = rgb(INK.inkFor(hex(c), true));
      expect(b - r, c).toBeGreaterThan(8);
      const [R, G, B] = rgb(hex(c));
      expect(Math.abs((r + g + b) - (R + G + B)) / 3, c).toBeLessThan(16);   // светлота почти та же
    }
    expect(INK.inkHex("#2A1F0E", false)).toBe("#152F55");
    expect(INK.inkHex("#EFE4C8", true)).toBe("#E2EAF6");
  });
  it("цветное, чисто белое и чисто чёрное — свои; прозрачность — та же", () => {
    for (const c of ["#C8A96E", "#7A5D2A", "#8A4A36", "#33573E", "#E07878", "#527296", "#FFFFFF", "#000000"]) expect(INK.inkFor(hex(c), false), c).toBeNull();
    for (const c of ["#C8A96E", "#90B0D7", "#5DBB8A", "#FFFFFF"]) expect(INK.inkFor(hex(c), true), c).toBeNull();
    expect(INK.inkFor("rgba(42, 31, 14, 0.6)", false)).toMatch(/^rgba\(\d+, \d+, \d+, 0\.6\)$/);
    expect(INK.inkFor("rgba(42, 31, 14, 0)", false)).toBeNull();
    expect(INK.inkFor("none", false)).toBeNull();
  });
  it("когда: вид «Пастель» и цвет «Небо»; App включает по виду, теме и цвету; примерка красит себя сама", () => {
    expect(INK.inkLook("pastel")).toBe("sky");   // v259: тон, а не да/нет
    expect(INK.inkLook("lens", "sky")).toBe("sky");
    expect(INK.inkLook("lens", "gold")).toBe(null);
    expect(INK.inkLook("marble", "sapphire")).toBe(null);
    const app = rd("App.jsx");
    expect(app).toContain('React.useLayoutEffect(() => { const tone = inkLook(look, paletteNow().id); if (tone && !(tone === "blot" && !a11y)) startInk(!a11y, tone); else stopInk(); }, [look, a11y]);');   // v259: и тон «Кляксы»
    const ap = rd("ui/appearance.jsx");
    expect(ap).toContain("const cool = inkLook(look, (paletteOf(pal) || {}).id);");
    expect(ap).toContain('data-fit-contrast={m(hc)} data-ink-keep=""');
    const ink = rd("lib/ink.js");
    for (const w of ["MutationObserver", 'attributeFilter: ["style", "class", "stroke", "fill"]', "MO.takeRecords()", '"[data-ink-keep],[data-emb],.de-medal,img,video,canvas,iframe"']) expect(ink, w).toContain(w);
  });
  it("без страницы — ничего не делает и не падает", () => {
    expect(INK.startInk(true)).toBe(false);
    expect(() => INK.stopInk()).not.toThrow();
    expect(INK.inkOn()).toBe(false);
  });
});
