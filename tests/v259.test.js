// v259 (Доп. 585): четыре новых стиля по примерам владельца и «Стиль для всех». Владелец: «Да, выкладываем все 3»,
// «Нужно что бы охватило все экраны, ничего не пропустив», «Ну и вот ещё вариант, который нужно смиксовать и сделать
// один в едином стиле😉», «нужно добавить мне возможность закреплять выбранную мной тему, что бы она отображалась у всех
// как стоковая». Розовая пастель («Рассвет», «Сумерки»: картинка «Горы», цвет «Коралл»), «Рельеф» (неоморфизм, цвет
// «Бирюза»), «Клякса» (чернила и персик, картинка «Кляксы»), «Мох» (слоновая кость, хвоя и медь: картинка «Листья», цвет
// и фон «Хвоя»); закреплённый вид — у всех, кто ничего не менял (lib/look-default.js, этап 85).
import { describe, it, expect, beforeEach } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";

const store = {}, sess = {};
globalThis.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; },
  get length() { return Object.keys(store).length; }, key: (i) => Object.keys(store)[i] ?? null };
globalThis.sessionStorage = { getItem: (k) => (k in sess ? sess[k] : null), setItem: (k, v) => { sess[k] = String(v); }, removeItem: (k) => { delete sess[k]; } };
if (typeof globalThis.window === "undefined") globalThis.window = globalThis;

const P = await import("../lib/palette.js");
const BG = await import("../lib/backdrop.js");
const M = await import("../lib/materials.js");
const HL = await import("../lib/home-look.js");
const SK = await import("../ui/look-skins.js");
const W = await import("../lib/wallpaper.js");
const A = await import("../lib/appearance.js");
const INK = await import("../lib/ink.js");
const D = await import("../lib/look-default.js");
const LS = await import("../lib/look-sync.js");
const rd = (f) => readFileSync(f, "utf8");
const clear = (o) => { for (const k of Object.keys(o)) delete o[k]; };
function webp(file) {
  const b = readFileSync(file);
  expect(b.toString("latin1", 0, 4) + b.toString("latin1", 8, 12), file).toBe("RIFFWEBP");
  const kind = b.toString("latin1", 12, 16);
  if (kind === "VP8X") return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3), alpha: !!(b[20] & 0x10) };
  if (kind === "VP8L") { const v = b.readUInt32LE(21); return { w: (v & 0x3fff) + 1, h: ((v >> 14) & 0x3fff) + 1, alpha: !!((v >> 28) & 1) }; }
  return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff, alpha: false };
}
beforeEach(() => { clear(store); clear(sess); W.wallForTest("none"); P.paletteForTest("gold"); });

describe("v259 · версия и журнал", () => {
  it("сборка — последняя версия с тестом; Дополнение 585 со словами владельца и проверками, строки до 120", () => {
    const n = Number(/· сборка v(\d+)/.exec(rd("ui/menu-trainer.jsx"))[1]);
    const max = Math.max(...readdirSync("tests").map((f) => { const m = /^v(\d+)\.test\.js$/.exec(f); return m ? Number(m[1]) : 0; }));
    expect(n).toBe(max);
    expect(n).toBeGreaterThanOrEqual(259);
    const c = rd("CHANGES.md"), part = c.slice(c.indexOf("# Дополнение 585"));
    expect(part).toMatch(/^# Дополнение 585 — .*\(v259\)/);
    for (const w of ["Да, выкладываем все 3", "смиксовать и сделать один в едином стиле", "закреплять выбранную мной тему", "Рассвет", "Рельеф",
      "Клякса", "Мох", "lib/look-default.js", "supabase-stage85-look-default.sql", "Проверки"]) expect(part, w).toContain(w);
    const end = part.indexOf("\n# Дополнение", 10), own = end > 0 ? part.slice(0, end) : part;
    expect(own).not.toContain("ЗАПОЛНИТЬ");
    for (const line of own.split("\n")) expect(line.length, line).toBeLessThanOrEqual(120);
  });
});

describe("v259 · цвета «Коралл», «Бирюза», «Хвоя» (lib/palette.js)", () => {
  it("оттенки и насыщенность; заставка знает их цвета; золото становится нужным цветом", () => {
    const by = (id) => P.PALETTES.find((p) => p.id === id);
    expect(by("coral")).toEqual({ id: "coral", name: "Коралл", hue: 28, chroma: 1.1 });
    expect(by("teal")).toEqual({ id: "teal", name: "Бирюза", hue: 203, chroma: 0.95 });
    expect(by("forest")).toEqual({ id: "forest", name: "Хвоя", hue: 148, chroma: 0.85 });
    const html = rd("index.html"), pal = JSON.parse(/var SA_PAL=(\{[^;]*\});/.exec(html)[1]);
    for (const id of ["coral", "teal", "forest"]) { expect(by(id).chroma).toBeLessThanOrEqual(P.CHROMA_MAX); expect(pal[id], id).toEqual(P.splashOf(id)); }
    P.paletteForTest("teal"); expect(P.pcolor("#5A431B")).toBe("#0F4F53");   // глубокая бирюза примера (#064E55)
    P.paletteForTest("copper"); expect(P.pcolor("#E6C07D")).toBe("#FEB589");   // персик «Клякс»
  });
});

describe("v259 · фон «Хвоя» тёмной темы (lib/backdrop.js)", () => {
  it("в списке, с цветом, слоями и двойниками; заставка и шапка Telegram знают его", () => {
    expect(BG.BACKDROPS).toContain("forest");
    expect(BG.BG_NAMES.forest).toBe("Хвоя");
    expect(BG.SOLID.forest).toBe("#1A241F");
    expect(BG.BG_CLASSES.forest).toBe("sa-bg-forest");
    expect(BG.BACKDROP_CSS).toContain("html.sa-bg-forest .sa-dlg:not(.lt){--bg:#1A241F;");
    expect(BG.BACKDROP_CSS).toContain("html.sa-bg-forest .tb,html.sa-bg-forest .tbm,html.sa-bg-forest .tbv{--bg:#1A241F;");
    const html = rd("index.html");
    expect(html).toContain('forest: "#1A241F" }[localStorage.getItem("sa_bg")]');
    expect(html).toContain('forest:"#1A241F"}[localStorage.getItem("sa_bg")]');
    expect(A.BG_WORD.forest).toBe("хвоя");
  });
});

describe("v259 · виды «Рельеф», «Клякса», «Мох» (lib/materials.js, ui/look-skins.js)", () => {
  it("сплошные поверхности: карточка, кружок, кнопка — в обеих темах", () => {
    expect(M.SOLIDS).toEqual(["pastel", "relief", "blot", "moss"]);
    expect(HL.SKINS.slice(-3)).toEqual(["relief", "blot", "moss"]);
    expect([HL.LOOK_NAMES.relief, HL.LOOK_NAMES.blot, HL.LOOK_NAMES.moss]).toEqual(["Рельеф", "Клякса", "Мох"]);
    for (const k of ["relief", "blot", "moss"]) for (const light of [false, true]) {
      const c = M.matCard(k, light), d = M.matDisc(k, light), b = M.matButton(k, light);
      expect(c.bg && c.ink && c.sub && c.shadow, k).toBeTruthy();
      expect(d.bg, k).toBeTruthy(); expect(b.bg && b.ink, k).toBeTruthy();
    }
    // рельеф: выпуклое — две тени (свет слева сверху, тень справа снизу), вдавленное — внутрь
    expect(M.RELIEF.shadow[1]).toMatch(/^-6px -6px 14px rgba\(255,255,255,0\.92\),7px 7px 16px/);
    expect(M.RELIEF.inset[1]).toMatch(/^inset 3px 3px 7px .*inset -3px -3px 7px/);
    // клякса: обводка 2 точки чернилами (ночью — молоком), без теней
    expect(M.matCard("blot", true).shadow).toBe("0 0 0 2px #19162B");
    expect(M.matCard("blot", false).shadow).toBe("0 0 0 2px rgba(243,238,230,0.92)");
    // мох: хвойная главная кнопка, ночью шалфей (v261: медных ручек больше нет — tests/v261.test.js)
    expect(M.matButton("moss", true)).toEqual({ bg: "linear-gradient(180deg,#2F5E40,#1F4A2E)", ink: "#F4F0E6" });
    expect(M.matButton("moss", false).ink).toBe("#1B2A1F");
  });
  it("кнопки в цвет палитры: пастель «Небо» — прежний голубой, «Коралл» — коралловый; рельеф — бирюза; клякса — персик", () => {
    P.paletteForTest("sky"); expect(M.pastel().btn[1]).toBe("linear-gradient(180deg,#7BB8F2,#4987CC)");
    P.paletteForTest("coral"); expect(M.pastel().btn[1]).toMatch(/^linear-gradient\(180deg,#F[0-9A-F]{5},#C[0-9A-F]{5}\)$/);
    P.paletteForTest("teal"); expect(M.relief().btn[1]).toBe("linear-gradient(180deg,#1C6F76,#0A5258)");
    P.paletteForTest("copper"); expect(M.blot().peach).toBe("#FEB589");
  });
  it("CSS видов: свои правила сверх материала; стили вставляются вместе", () => {
    const css = SK.RELIEF_CSS + SK.BLOT_CSS + SK.MOSS_CSS;
    expect(SK.RELIEF_CSS).toContain('html.sa-light.sa-lk-relief [data-lens-btn="soft"][data-lens-hi]:not(#sa-v258){box-shadow:inset 3px 3px 7px');
    expect(SK.BLOT_CSS).toContain('html.sa-light.sa-lk-blot [data-now-card]>div:first-of-type:not(#sa-v258){box-shadow:inset 0 0 0 2px #19162B!important}');
    // v261: «Начать» в «Мхе» — хвойный, как главная кнопка; кружок чата — в цвет панели вкладок (медь убрана)
    expect(SK.MOSS_CSS).toContain("html.sa-light.sa-lk-moss [data-now-stub] [data-now-lens]:not(#sa-v146):not(#sa-v258){background:linear-gradient(180deg,#2F5E40,#1F4A2E)");
    expect(SK.MOSS_CSS).toContain("html.sa-lk-moss [data-chat-disc]:not(#sa-v258):not(#sa-v259){background:#26342C!important");
    expect(css).not.toContain("undefined");
    const src = rd("ui/look-skins.js");
    for (const k of ["RELIEF_CSS", "BLOT_CSS", "MOSS_CSS"]) expect(src).toContain('st.textContent += "\\n" + ' + k + ";");
    const ap = rd("ui/appearance.jsx");
    expect(ap).toContain('const LOOK_ORDER = ["lens", "frost", "marble", "wood", "velvet", "pastel", "relief", "blot", "moss", "paper", "brass", "neon", "line", "now"];');
    for (const w of ['relief: { name: "Рельеф"', 'blot: { name: "Клякса"', 'moss: { name: "Мох"']) expect(ap).toContain(w);
  });
  it("чернила «Кляксы»: тёплый текст — чернильный в светлой теме, в тёмной — как был", () => {
    expect(INK.inkLook("blot", "copper")).toBe("blot");
    expect(INK.inkLook("relief", "teal")).toBe(null);
    expect(INK.inkTone(42, 31, 14, true, "blot")).toBe(null);
    expect(INK.inkHex("#2A1F0E", false, "blot")).not.toBe("#2A1F0E");
    expect(INK.inkHex("#2A1F0E", false, "sky")).not.toBe(INK.inkHex("#2A1F0E", false, "blot"));
  });
});

describe("v259 · картинки «Горы», «Кляксы», «Листья» (lib/wallpaper.js, public/assets/pastel)", () => {
  it("в списке после «Пастели», с названиями и подписями; картинки лёгкие, втрое крупнее экрана", () => {
    expect(W.WALLS.slice(5, 9)).toEqual(["pastel", "peaks", "blots", "leaves"]);
    expect([W.WALL_NAMES.peaks, W.WALL_NAMES.blots, W.WALL_NAMES.leaves]).toEqual(["Горы", "Кляксы", "Листья"]);
    for (const v of ["peaks", "blots", "leaves"]) expect(W.WALL_SUBS[v], v).toBeTruthy();
    const files = readdirSync("public/assets/pastel").filter((f) => /^(peaks|blots|leaves)-/.test(f)).sort();
    expect(files).toHaveLength(14);
    for (const f of files) { const p = "public/assets/pastel/" + f, m = webp(p); expect(m.alpha, f).toBe(true); expect(m.w, f).toBe(1179); expect(statSync(p).size, f).toBeLessThan(120 * 1024); }
  });
  it("«Горы» и «Листья» — как «Пастель»: небо сверху справа, низ снизу, своя подложка", () => {
    const g = W.wallLayers("peaks", true), l = W.wallLayers("leaves", false);
    expect(g).toContain('url("/assets/pastel/peaks-light-sky-1.webp") right top / min(100%, 480px, 55vh) auto no-repeat');
    expect(g).toContain("#FCEFEB 0%");
    expect(l).toContain('url("/assets/pastel/leaves-dark-ground-1.webp") right bottom');
    expect(l).toContain("#19231E 0%");
  });
  it("«Кляксы»: неподвижная сцена — ровный цвет; полоса — фон колонки, волна — за панелью, клякса — на главной", () => {
    expect(W.wallLayers("blots", true)).toBe("#FFFFFF");
    expect(W.wallLayers("blots", false)).toBe("#19162B");
    const t = W.wallLayers("blots", true, null, 0.5);   // миниатюра — всё вместе, полоса по масштабу
    expect(t).toContain('url("/assets/pastel/blots-light-sky-1.webp") center top / auto 69px repeat-x');
    expect(t).toContain("blots-light-wave-1.webp");
    const css = W.BLOTS_CSS;
    expect(css).toContain('html.sa-wall-blots.sa-light .sa-col{background:url("/assets/pastel/blots-light-sky-1.webp") center calc(var(--sa-top, 46px) - 86px) / 393px auto repeat-x !important}');
    expect(css).toContain("html.sa-wall-blots.sa-light #sa-scene{top:var(--sa-st, 0px) !important}");
    expect(css).toContain('html.sa-wall-blots.sa-light[data-sa-screen="roleSelect"] #sa-scene{background:url("/assets/pastel/blots-light-ground-1.webp")');
    expect(css).toContain("html.sa-wall-blots:not(.sa-light) #sa-tabbar:not([data-nav-rail])::before{content:\"\";position:absolute;");
    expect(css).toContain("html.sa-wall-blots.sa-light [data-sa-topbar]>span:first-child{color:#FFFFFF !important}");
    expect(css).toContain("html.sa-wall-leaves .sa-dlg.ch.lt .ch-card::before,html.sa-wall-leaves .sa-dlg.ch.lt .ch-card::after{background:#F2EFE7}");
    const app = rd("App.jsx");
    expect(app).toContain('+ WALL_CSS + "\\n" + BLOTS_CSS;');
    for (const w of ["peaks", "blots", "leaves"]) expect(app).toContain('classList.toggle("sa-wall-' + w + '", wallVisible && wallSt.v === "' + w + '")');
    expect(W.wallTop("blots", true)).toBe("#19162B");   // строка Telegram — в цвет полосы
  });
});

describe("v259 · готовые стили (lib/appearance.js)", () => {
  it("девять новых, ряды ровные (3 × 10); у каждого — тема, цвет и вид", () => {
    expect(A.STYLES).toHaveLength(30);
    expect(A.STYLES.length % 3).toBe(0);
    expect(new Set(A.STYLES.map((s) => s.id)).size).toBe(30);
    expect(A.STYLES.slice(21).map(({ details, ...st }) => st)).toEqual([   // v265: детали у всех «как у вида» — без них
      // v263 (Доп. 589): и шрифт — у каждого вида свой характер
      { id: "dawn", name: "Рассвет", theme: "light", palette: "coral", look: "pastel", lbg: "white", wall: "peaks", font: "serif" },
      { id: "dusk", name: "Сумерки", theme: "dark", palette: "coral", look: "pastel", bg: "navy", wall: "peaks", font: "serif" },
      { id: "relief", name: "Рельеф", theme: "light", palette: "teal", look: "relief", lbg: "linen", font: "sans" },
      { id: "reliefnight", name: "Ночной рельеф", theme: "dark", palette: "teal", look: "relief", bg: "graphite", font: "sans" },
      { id: "blot", name: "Клякса", theme: "light", palette: "copper", look: "blot", lbg: "white", wall: "blots", font: "sans" },
      { id: "blotnight", name: "Ночная клякса", theme: "dark", palette: "copper", look: "blot", bg: "black", wall: "blots", font: "sans" },
      { id: "moss", name: "Мох", theme: "light", palette: "forest", look: "moss", lbg: "white", wall: "leaves", font: "serif" },
      { id: "mossnight", name: "Ночной мох", theme: "dark", palette: "forest", look: "moss", bg: "forest", wall: "leaves", font: "serif" },
      { id: "terracotta", name: "Терракота", theme: "light", palette: "copper", look: "moss", lbg: "linen", font: "serif" },
    ]);
    for (const k of ["relief", "blot", "moss"]) expect(A.LOOK_WORD[k], k).toBeTruthy();
    for (const k of ["peaks", "blots", "leaves"]) expect(A.WALL_WORD[k], k).toBeTruthy();
  });
});

describe("v259 · стиль для всех (lib/look-default.js)", () => {
  it("закрепляются тема, цвет, вид, фоны, картинка, шрифт, контраст, углы, плотность и основа; личное — нет", () => {
    expect(D.DEF_KEYS).not.toContain("sa_text");
    expect(D.DEF_KEYS).not.toContain("sa_home_blocks");
    expect(D.cleanDef({ sa_home_look: "moss", sa_text: "big", sa_palette: "custom", x: 1 })).toEqual({ sa_home_look: "moss" });
    expect(D.cleanDef({ sa_theme_auto: "1", sa_a11y: "1" })).toEqual({ sa_theme_auto: "1" });
    store.sa_home_look = "moss"; store.sa_a11y = "1"; store.sa_wall = "leaves";
    expect(D.pinSnap(localStorage, "forest")).toEqual({ ...D.DEF_PLAIN, sa_home_look: "moss", sa_wall: "leaves", sa_a11y: "1", sa_theme_auto: "0", sa_palette: "forest" });
  });
  it("закреплённое — под выбранным человеком; что от закреплённого — помечено и в снимок не идёт", () => {
    const def = { sa_home_look: "moss", sa_palette: "forest", sa_a11y: "1", sa_theme_auto: "0" };
    const { data, applied } = D.mergeDefault(def, { sa_home_look: "blot" });
    expect(data).toEqual({ sa_home_look: "blot", sa_palette: "forest", sa_a11y: "1", sa_theme_auto: "0" });
    expect(applied).toEqual({ sa_palette: "forest", sa_a11y: "1", sa_theme_auto: "0" });
    // на телефоне: снимок человека — только его выбор
    LS.putOverDefault({ sa_text: "big" }, def, { s: localStorage });
    expect([store.sa_home_look, store.sa_palette, store.sa_a11y, store.sa_text]).toEqual(["moss", "forest", "1", "big"]);
    expect(LS.lookSnap(localStorage)).toEqual({ sa_text: "big" });
    // поменял вид сам — это уже его
    store.sa_home_look = "relief";
    expect(LS.lookSnap(localStorage)).toEqual({ sa_text: "big", sa_home_look: "relief" });
    // закреплённое сняли: что он не трогал — к виду приложения, его — остаётся
    LS.putOverDefault(LS.lookSnap(localStorage), {}, { s: localStorage });
    expect([store.sa_home_look, store.sa_palette, store.sa_a11y, store.sa_text]).toEqual(["relief", undefined, "0", "big"]);
  });
  it("«Вернуть как было» — к закреплённому: поля «Внешнего вида»", () => {
    expect(D.defView({ sa_home_look: "moss", sa_palette: "forest", sa_a11y: "1", sa_bg_light: "white", sa_wall: "leaves" }, A.DEFAULTS))
      .toMatchObject({ theme: "light", palette: "forest", look: "moss", lbg: "white", wall: "leaves", text: "normal", font: "serif" });
    expect(D.defView({ sa_theme_auto: "1" }, A.DEFAULTS).theme).toBe("auto");
    expect(D.defView({}, A.DEFAULTS)).toEqual(A.DEFAULTS);
  });
  it("сверка: закреплённое спрашивается первым; новому телефону — сразу, цвет — перезапуском один раз", async () => {
    const calls = [], themes = []; let reloads = 0;
    const def = { sa_home_look: "moss", sa_palette: "forest", sa_a11y: "1", sa_theme_auto: "0", sa_wall: "leaves" };
    const rpc = async (fn) => { calls.push(fn); if (fn === "look_default_get") return { ok: true, data: def, at: 50 }; return { ok: true, data: null }; };
    const win = { addEventListener: () => {}, removeEventListener: () => {}, dispatchEvent: () => {}, setTimeout: () => 0, clearTimeout: () => {}, setInterval: () => 0, clearInterval: () => {},
      document: { visibilityState: "visible", addEventListener: () => {}, removeEventListener: () => {} } };
    const stop = LS.startLookSync({ who: "e1", rpc, token: () => "t", win, ss: sessionStorage, now: () => 1000, onTheme: (x) => themes.push(x), reload: () => reloads++ });
    for (let i = 0; i < 4; i++) await new Promise((r) => setTimeout(r, 0));
    expect(calls.slice(0, 2)).toEqual(["look_default_get", "look_get"]);
    expect([store.sa_home_look, store.sa_palette, store.sa_wall, store.sa_a11y]).toEqual(["moss", "forest", "leaves", "1"]);
    expect(JSON.parse(store.sa_look_def).data).toEqual(def);
    expect(themes).toEqual([{ auto: false, light: true }]);
    expect(reloads).toBe(1);
    expect(sess.sa_look_toast).toBe("Стиль для всех");
    expect(LS.lookSnap(localStorage)).toEqual({});   // закреплённое — не его выбор: на сервер своим не уйдёт
    stop();
  });
  it("сервер: этап 85 — одна строка, читать может каждый, закреплять — руководитель сети; проверка сервера знает его", () => {
    const sql = rd("supabase/supabase-stage85-look-default.sql");
    for (const w of ["create table if not exists sa_look_default", "check (id = 1)", "create or replace function look_default_get(p_token text)",
      "create or replace function look_default_set(p_token text, p_data jsonb default null)", "'error', 'forbidden'", "coalesce((me->>'admin')::boolean, false) is not true",
      "delete from sa_look_default where id = 1", "length(p_data::text) > 4096", "revoke all on sa_look_default from public, anon, authenticated"]) expect(sql, w).toContain(w);
    expect(rd("lib/server-check.js")).toContain('{ n: "85", file: "supabase-stage85-look-default.sql"');
    const fake = rd("tools/claude/demo-app/fake-server.js");
    expect(fake).toContain('if (fn === "look_default_get" || fn === "look_default_set") {');
    expect(fake).toContain('if (!p.is_admin) return { ok: false, error: "forbidden" };');
  });
  it("«Внешний вид»: блок «Стиль для всех» — только руководителю сети; App передаёт pinOk", () => {
    const ap = rd("ui/appearance.jsx");
    for (const w of ["{pinOk ? (", 'data-look-pin=""', "Стиль для всех", "Закрепить мой вид для всех", "Мой вид уже у всех", "Снять",
      'sbRpc("look_default_set", { p_token: saToken(), p_data: data })', "writeDefault(data || {}, res.at); writeApplied({});",
      "const reset = () => { vibrate(\"light\"); if (!matchStyle(current, stock)) setDraft({ ...stock, label: \"Как было\", base: def.sa_style_base || \"brand\" }); };"]) expect(ap, w).toContain(w);
    expect(ap).not.toMatch(/Закрепить[^"]*—/);
    const app = rd("App.jsx"), at = app.indexOf("<AppearanceScreen T={T} a11y={a11y}");
    expect(app.slice(at, app.indexOf("</Suspense>", at))).toContain(" pinOk={isAdmin} />");
  });
});
