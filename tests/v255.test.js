// v255 (Доп. 581): живые картинки — посчитанные, а не нарисованные фигурами; у каждой — квадрат и широкая.
// Владелец о v254: «По поводу живых, задумка хорошая, но нужно сделать более красивее😉 А то похоже на нейрослоп, особенно
// видно по вулканам Камчатки😉». Картинки считает tools/claude/make-scenes.py (рельеф со светом, снег по ложбинам,
// дымка, отражения, занавес сияния, волны с лунной дорожкой) → public/assets/scenes/*.webp. По черновику: «Дым как будто
// обрезается в конце» — пар тает плавно. И: «И давай добавим горизонтальную ориентацию. Что бы в горизонте ничего не
// обрезалось и выглядело красиво😉» — широкие картинки 2:1, какая видна — решает экран (SCENE_CSS), движение — в двух
// рамках по своей картинке (lib/live-wall.js, @container).
import { describe, it, expect, beforeEach } from "vitest";
import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";

const store = {};
globalThis.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; },
  get length() { return Object.keys(store).length; }, key: (i) => Object.keys(store)[i] ?? null };
if (typeof globalThis.window === "undefined") globalThis.window = globalThis;

const W = await import("../lib/wallpaper.js");
const S = await import("../lib/wall-scenes.js");
const L = await import("../lib/live-wall.js");
const rd = (f) => readFileSync(f, "utf8");
const NEW = ["kamchatka", "aurora", "ocean"];
const clear = (o) => { for (const k of Object.keys(o)) delete o[k]; };
/** Размер WebP (VP8 — с потерями, VP8X — с прозрачностью) и есть ли прозрачность. */
function webp(file) {
  const b = readFileSync(file);
  expect(b.toString("latin1", 0, 4) + b.toString("latin1", 8, 12), file).toBe("RIFFWEBP");
  const kind = b.toString("latin1", 12, 16);
  if (kind === "VP8 ") return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff, alpha: false };
  if (kind === "VP8X") return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3), alpha: !!(b[20] & 0x10) };
  throw new Error(file + ": " + kind);
}

beforeEach(() => { clear(store); W.wallForTest("none"); });

describe("v255 · версия и журнал", () => {
  it("сборка — последняя версия с тестом; Дополнение 581 со словами владельца и проверками, строки до 120", () => {
    const n = Number(/· сборка v(\d+)/.exec(rd("ui/menu-trainer.jsx"))[1]);
    const max = Math.max(...readdirSync("tests").map((f) => { const m = /^v(\d+)\.test\.js$/.exec(f); return m ? Number(m[1]) : 0; }));
    expect(n).toBe(max);
    expect(n).toBeGreaterThanOrEqual(255);
    const c = rd("CHANGES.md"), part = c.slice(c.indexOf("# Дополнение 581"));
    expect(part).toMatch(/^# Дополнение 581 — .*\(v255\)/);
    for (const w of ["особенно видно по вулканам Камчатки😉", "Дым как будто обрезается в конце",
      "в горизонте ничего не обрезалось и выглядело красиво😉", "tools/claude/make-scenes.py", "public/assets/scenes", "Проверки"]) expect(part, w).toContain(w);
    const end = part.indexOf("\n# Дополнение", 10), own = end > 0 ? part.slice(0, end) : part;
    expect(own).not.toContain("ЗАПОЛНИТЬ");
    for (const line of own.split("\n")) expect(line.length, line).toBeLessThanOrEqual(120);
  });
});

describe("v255 · картинки (public/assets/scenes)", () => {
  it("у каждой из трёх — тёмная и светлая, квадрат 1600 и широкая 2400 × 1200; лёгкие (до 200 КБ)", () => {
    for (const id of NEW) for (const light of [false, true]) for (const wide of [false, true]) {
      const f = "public" + S.sceneFile(id, light, wide);
      expect(existsSync(f), f).toBe(true);
      const m = webp(f);
      expect([m.w, m.h], f).toEqual(wide ? [2400, 1200] : [1600, 1600]);
      expect(statSync(f).size, f).toBeLessThan(200 * 1024);
    }
  });
  it("слой сияния для движения — с прозрачностью, вдвое меньше картинки", () => {
    for (const light of [false, true]) for (const wide of [false, true]) {
      const f = "public" + S.glowFile(light, wide), m = webp(f);
      expect(m.alpha, f).toBe(true);
      expect([m.w, m.h], f).toEqual(wide ? [1200, 600] : [800, 800]);
    }
  });
  it("файлы — с номером (сервис-воркер держит /assets/* как неизменные); других в папке нет", () => {
    const want = new Set();
    for (const id of NEW) for (const l of [false, true]) for (const w of [false, true]) want.add(S.sceneFile(id, l, w).split("/").pop());
    for (const l of [false, true]) for (const w of [false, true]) want.add(S.glowFile(l, w).split("/").pop());
    expect(new Set(readdirSync("public/assets/scenes"))).toEqual(want);
    for (const f of want) expect(f, f).toMatch(/-w?1\.webp$/);
  });
  it("генератор на месте: рельеф, тени, отражение из-под воды, занавес в пространстве, волны с дорожкой; имена — те же", () => {
    const py = rd("tools/claude/make-scenes.py");
    for (const w of ["def render_cols(", "def shadow_grid(", "def kam_build(", "def aurora_emission(", "def ocean(", "def add_plume(", "mirror", "aurora-glow-",
      "тает плавно, не упираясь в рамку", "w1"]) expect(py, w).toContain(w);
  });
});

describe("v255 · сцена: квадрат стоя, широкая лёжа (lib/wall-scenes.js)", () => {
  it("во весь экран — переменная CSS (картинку по стороне экрана выбирает CSS), запасной — квадрат; внизу — подложка неба", () => {
    for (const id of NEW) for (const light of [false, true]) {
      const [pic, fill] = S.sceneLayers(id, light);
      expect(pic).toBe("var(--sa-pic-" + id + (light ? "-l" : "-d") + ',url("' + S.sceneFile(id, light, false) + '") ' + S.SCENE_POS[id][0] + "/cover no-repeat)");
      expect(fill).toMatch(/^linear-gradient\(180deg,#[0-9A-F]{6} 0%,#[0-9A-F]{6} 33%,#[0-9A-F]{6} 67%,#[0-9A-F]{6} 100%\)$/);
      expect(fill).toContain(S.SCENE_TOP[light ? "light" : "dark"][id] + " 0%");
      expect(W.wallLayers(id, light)).toBe(pic + ", " + fill);
    }
    expect(S.sceneLayers("sea", false)).toBeNull();
  });
  it("плитки и примерка (k < 1) — всегда квадрат: плитка стоячая", () => {
    for (const k of [0.25, 0.3, 0.5]) expect(S.sceneLayers("kamchatka", false, k)[0]).toBe('url("/assets/scenes/kamchatka-dark-1.webp") 50% 42%/cover no-repeat');
    expect(W.wallLayers("ocean", true, null, 0.3)).toContain('url("/assets/scenes/ocean-light-1.webp") 50% 34%/cover no-repeat');
  });
  it("SCENE_CSS: стоя — квадраты, с 4:3 и шире — широкие; у каждой своя позиция", () => {
    const [base, media] = S.SCENE_CSS.split("\n");
    expect(media.startsWith("@media (min-aspect-ratio:4/3){:root{")).toBe(true);
    for (const id of NEW) for (const light of [false, true]) {
      const nm = "--sa-pic-" + id + (light ? "-l" : "-d") + ":";
      expect(base).toContain(nm + 'url("' + S.sceneFile(id, light, false) + '") ' + S.SCENE_POS[id][0] + "/cover no-repeat");
      expect(media).toContain(nm + 'url("' + S.sceneFile(id, light, true) + '") ' + S.SCENE_POS[id][1] + "/cover no-repeat");
    }
  });
  it("цвет верха — с картинки (Telegram красит под него строку): тёмные — тёмные, светлые — светлые", () => {
    const lum = (h) => { const n = parseInt(h.slice(1), 16); return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255); };
    for (const id of NEW) {
      expect(W.wallTop(id, false)).toBe(S.SCENE_TOP.dark[id]); expect(lum(S.SCENE_TOP.dark[id]), id).toBeLessThan(60);
      expect(W.wallTop(id, true)).toBe(S.SCENE_TOP.light[id]); expect(lum(S.SCENE_TOP.light[id]), id).toBeGreaterThan(170);
    }
  });
  it("места для движения — в пределах картинки; на квадрате кратер в кадре телефона (видна середина ≈46 %)", () => {
    const G = S.GEO;
    for (const v of ["sq", "wd"]) {
      for (const n of [...G.kamchatka[v].crater, G.kamchatka[v].shore, G.aurora[v].shore, G.ocean[v].horizon, ...G.ocean[v].moon, ...G.ocean[v].sun]) {
        expect(n).toBeGreaterThan(0); expect(n).toBeLessThan(1);
      }
      expect(G.ocean[v].moon[1]).toBeLessThan(G.ocean[v].horizon); expect(G.ocean[v].sun[1]).toBeLessThan(G.ocean[v].horizon);
      expect(G.kamchatka[v].crater[1]).toBeLessThan(G.kamchatka[v].shore);
    }
    expect(G.kamchatka.sq.crater[0]).toBeGreaterThan(0.27); expect(G.kamchatka.sq.crater[0]).toBeLessThan(0.73);
    expect(S.posFrac("kamchatka", false)).toBe(0.42); expect(S.posFrac("ocean", true)).toBe(0.5);
  });
});

describe("v255 · движение по своей картинке (lib/live-wall.js)", () => {
  it("две рамки как у cover: квадрат — сторона max(ширина, высота), широкая — 2:1; прижаты, как картинка", () => {
    for (const id of NEW) {
      const h = L.liveHtml(id, false);
      expect(h, id).toContain('<span class="lw-box lw-sq" style="width:max(100cqw,100cqh);height:max(100cqw,100cqh);left:calc((100cqw - max(100cqw,100cqh)) * .5);top:calc((100cqh - max(100cqw,100cqh)) * ' + S.posFrac(id, false) + ')">');
      expect(h, id).toContain('<span class="lw-box lw-wd" style="width:max(100cqw,200cqh);height:max(50cqw,100cqh);left:calc((100cqw - max(100cqw,200cqh)) * .5);top:calc((100cqh - max(50cqw,100cqh)) * ' + S.posFrac(id, true) + ')">');
    }
  });
  it("какая рамка видна — решает форма слоя (@container), как картинку — форма экрана; без поддержки — рамок нет", () => {
    const css = L.LIVE_CSS;
    expect(css).toContain(".sa-live{position:absolute;inset:0;overflow:hidden;pointer-events:none;contain:strict;container-type:size}");
    expect(css).toContain(".sa-live .lw-wd{display:none}\n@container (min-aspect-ratio:4/3){.sa-live .lw-wd{display:block}.sa-live .lw-sq{display:none}}");
    expect(css).toContain("@supports not (container-type:size){.sa-live .lw-box{display:none}}");
    expect(S.WIDE_FROM).toBe("4/3");
  });
  it("Камчатка: пар выходит из кратера на каждой картинке и уходит влево вверх, как на картинке", () => {
    const k = L.liveHtml("kamchatka", false);
    for (const v of ["sq", "wd"]) { const [x, y] = S.GEO.kamchatka[v].crater; expect(k, v).toContain("left:" + +(x * 100).toFixed(3) + "%;top:" + +(y * 100).toFixed(3) + "%;width:5%"); }
    expect(L.LIVE_CSS).toContain("100%{opacity:0;transform:translate(-170%,-200%) scale(2.6)}");
  });
  it("Сияние: тот же занавес отдельным слоем — разгорается и колышется; у широкой — свой слой", () => {
    for (const light of [false, true]) {
      const a = L.liveHtml("aurora", light);
      for (const wide of [false, true]) expect(a).toContain("url(&quot;" + S.glowFile(light, wide) + "&quot;) 0 0/100% 100% no-repeat");
      expect((a.match(/lwGlow 9s/g) || []).length).toBe(2);
      expect((a.match(/lwSway 13s/g) || []).length).toBe(2);
    }
    expect(L.LIVE_CSS).toContain("@keyframes lwGlow{0%{opacity:0}100%{opacity:.55}}");
  });
  it("Тихий океан: дорожка — под луной (в светлой — под солнцем), ореол дышит там же", () => {
    for (const light of [false, true]) {
      const o = L.liveHtml("ocean", light);
      for (const v of ["sq", "wd"]) {
        const [x, y] = S.GEO.ocean[v][light ? "sun" : "moon"];
        expect(o, v).toContain("left:" + +((x - 0.07) * 100).toFixed(3) + "%;top:" + +((S.GEO.ocean[v].horizon + 0.004) * 100).toFixed(3) + "%;width:14%");
        expect(o, v).toContain("left:" + +((x - 0.09) * 100).toFixed(3) + "%;top:" + +((y - 0.09) * 100).toFixed(3) + "%;width:18%");
      }
    }
  });
  it("CSS картинок вставляется вместе с движением (один раз)", () => {
    const made = [];
    const doc = { head: { appendChild: (el) => made.push(el) }, getElementById: () => (made.length ? made[0] : null), createElement: () => ({}) };
    L.ensureLiveCss(doc); L.ensureLiveCss(doc);
    expect(made.length).toBe(1);
    expect(made[0].id).toBe("sa-live-css");
    expect(made[0].textContent.startsWith(L.LIVE_CSS + "\n" + S.SCENE_CSS)).toBe(true);   // v257: и матовая копия (FROST_CSS)
  });
});
