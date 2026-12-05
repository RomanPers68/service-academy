// v248 (Доп. 574): шрифт без засечек и высокий контраст во «Внешнем виде». Владелец: «Ну и продолжаем остальное😉 Имею
// ввиду v248» — из предложенного: «Шрифт. Сейчас везде с засечками. Вариант без засечек, современный и строгий, сильно
// меняет характер приложения» и «Контраст. Режим поярче для светлого зала или террасы, где текст и линии чётче».
// И по ходу: «Не получается миксовать стили. Нажимаю на ночь, с линзой, а он переключает на полночь… Без ограничений😉»:
// стиль задаёт только своё, последний выбранный — основа, правки поверх видны, отметка не перескакивает.
// lib/typeface.js (Fira Sans под именами Georgia и Piazzolla), lib/contrast.js (фильтр на <html>), поля стилей и примерки,
// свои стили, вид в профиле, кисть, заставка index.html, три новых готовых стиля, демо.
import { describe, it, expect, beforeEach } from "vitest";
import React from "react";
import { renderToString } from "react-dom/server";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { brotliDecompressSync } from "node:zlib";
import vm from "node:vm";

const store = {};
globalThis.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; },
  get length() { return Object.keys(store).length; }, key: (i) => Object.keys(store)[i] ?? null };
const sess = {};
globalThis.sessionStorage = { getItem: (k) => (k in sess ? sess[k] : null), setItem: (k, v) => { sess[k] = String(v); }, removeItem: (k) => { delete sess[k]; } };
if (typeof globalThis.window === "undefined") globalThis.window = globalThis;
if (typeof globalThis.navigator === "undefined") globalThis.navigator = { userAgent: "node", onLine: true };
const fired = [];
const realDispatch = globalThis.dispatchEvent;
globalThis.dispatchEvent = (e) => { fired.push(e.type); return realDispatch ? realDispatch.call(globalThis, e) : true; };

const TF = await import("../lib/typeface.js");
const HC = await import("../lib/contrast.js");
const A = await import("../lib/appearance.js");
const MY = await import("../lib/my-styles.js");
const HL = await import("../lib/home-look.js");
const LS = await import("../lib/look-sync.js");
const LA = await import("../lib/look-apply.js");
const rd = (f) => readFileSync(f, "utf8");
const h = React.createElement;
const R = (el) => renderToString(el).replace(/<!-- -->/g, "");
const clear = (o) => { for (const k of Object.keys(o)) delete o[k]; };
const T = { screen: {}, lessHead: {}, backBtn2: {}, lessHeadTitle: {}, modCard: {}, modTitle: { color: "#EFE4C8" }, modSub: { color: "#9C8760" }, modArrow: {}, para: {} };
const all = { T, a11y: false, look: "lens", big: false, themeAuto: false, onA11y: () => {}, onBig: () => {}, onThemeAuto: () => {}, level: 0, bg: "warm", calm: false, onBg: () => {},
  onCalm: () => {}, lbg: "cream", onLbg: () => {}, wall: "none", onWall: () => {}, onWallPhoto: () => {}, onBack: () => {} };
const CUR = { theme: "dark", text: "normal", palette: "gold", look: "lens", bg: "warm", corners: "soft", density: "airy", lbg: "cream", wall: "none", font: "serif", contrast: "normal" };

// маленький DOM для applyFont / applyContrast: <head> со списком, классы <html>
function fakeDom() {
  const cls = new Set();
  const head = { children: [], appendChild(e) { if (e.parent) e.remove(); e.parent = head; head.children.push(e); return e; } };
  const mk = (tag) => ({ tagName: tag.toUpperCase(), id: "", textContent: "", parent: null, remove() { if (this.parent) { this.parent.children.splice(this.parent.children.indexOf(this), 1); this.parent = null; } } });
  const doc = { head, createElement: mk, getElementById: (id) => head.children.find((e) => e.id === id) || null,
    documentElement: { classList: { add: (c) => cls.add(c), remove: (c) => cls.delete(c), contains: (c) => cls.has(c),
      toggle: (c, on) => { const v = on === undefined ? !cls.has(c) : !!on; if (v) cls.add(c); else cls.delete(c); return v; } } } };
  return { doc, cls, head };
}
function withDom(fn) {
  const d = fakeDom();
  globalThis.document = d.doc;
  try { fn(d); } finally { delete globalThis.document; }
  return d;
}

// woff2: таблицы OS/2 и cmap (они без преобразования) — из сжатого brotli потока (как tests/v177.test.js)
const TAGS = ["cmap", "head", "hhea", "hmtx", "maxp", "name", "OS/2", "post", "cvt ", "fpgm", "glyf", "loca", "prep", "CFF ", "VORG", "EBDT", "EBLC", "gasp", "hdmx", "kern", "LTSH", "PCLT", "VDMX", "vhea", "vmtx", "BASE",
  "GDEF", "GPOS", "GSUB", "EBSC", "JSTF", "MATH", "CBDT", "CBLC", "COLR", "CPAL", "SVG ", "sbix", "acnt", "avar", "bdat", "bloc", "bsln", "cvar", "fdsc", "feat", "fmtx", "fvar", "gvar", "hsty", "just", "lcar", "mort",
  "morx", "opbd", "prop", "trak", "Zapf", "Silf", "Glat", "Gloc", "Feat", "Sill"];
function woff2(file) {
  const b = readFileSync(file); let o = 48;
  const sig = b.toString("latin1", 0, 4), num = b.readUInt16BE(12), packed = b.readUInt32BE(20);
  const b128 = () => { let v = 0; for (let i = 0; i < 5; i++) { const c = b[o++]; v = (v << 7) | (c & 0x7f); if (!(c & 0x80)) return v; } return v; };
  const dir = [];
  for (let i = 0; i < num; i++) {
    const f = b[o++]; let tag = TAGS[f & 63]; if ((f & 63) === 63) { tag = b.toString("latin1", o, o + 4); o += 4; }
    const tv = f >> 6; let len = b128();
    if ((tag === "glyf" || tag === "loca") ? tv === 0 : tv !== 0) len = b128();
    dir.push({ tag, len });
  }
  const data = brotliDecompressSync(b.subarray(o, o + packed));
  let p = 0; const Tb = {}; for (const d of dir) { Tb[d.tag] = data.subarray(p, p + d.len); p += d.len; }
  const os2 = Tb["OS/2"], cm = Tb.cmap;
  // cmap: подтаблица Windows Unicode (3,10 — формат 12, иначе 3,1 — формат 4)
  const n = cm.readUInt16BE(2); let sub = null, sub12 = null;
  for (let i = 0; i < n; i++) { const pl = cm.readUInt16BE(4 + i * 8), en = cm.readUInt16BE(6 + i * 8), off = cm.readUInt32BE(8 + i * 8);
    if (pl === 3 && en === 10) sub12 = off; if (pl === 3 && en === 1) sub = off; }
  const has = (c) => {
    if (sub12 != null && cm.readUInt16BE(sub12) === 12) {
      const g = cm.readUInt32BE(sub12 + 12);
      for (let i = 0; i < g; i++) { const s = cm.readUInt32BE(sub12 + 16 + i * 12), e = cm.readUInt32BE(sub12 + 20 + i * 12); if (c >= s && c <= e) return true; }
      return false;
    }
    const t = sub; if (cm.readUInt16BE(t) !== 4) throw new Error("cmap " + cm.readUInt16BE(t));
    const seg = cm.readUInt16BE(t + 6) / 2, ends = t + 14, starts = ends + seg * 2 + 2, deltas = starts + seg * 2, ros = deltas + seg * 2;
    for (let i = 0; i < seg; i++) {
      const e = cm.readUInt16BE(ends + i * 2); if (c > e) continue;
      const s = cm.readUInt16BE(starts + i * 2); if (c < s) return false;
      const d = cm.readInt16BE(deltas + i * 2), ro = cm.readUInt16BE(ros + i * 2);
      if (!ro) return ((c + d) & 0xffff) !== 0;
      const gi = cm.readUInt16BE(ros + i * 2 + ro + (c - s) * 2);
      return gi !== 0;
    }
    return false;
  };
  return { sig, weight: os2.readUInt16BE(4), italic: !!(os2.readUInt16BE(62) & 1), has };
}

beforeEach(() => { clear(store); clear(sess); fired.length = 0; TF.fontForTest("serif"); HC.contrastForTest("normal"); });
const NIGHT_LENS = { ...{ theme: "dark", text: "normal", palette: "gold", look: "lens", bg: "black", corners: "soft", density: "airy", lbg: "cream", wall: "none", font: "serif", contrast: "normal" } };

describe("v248 · версия и журнал", () => {
  it("сборка — последняя версия с тестом; Дополнение 574 со словами владельца, строки до 120", () => {
    const n = Number(/· сборка v(\d+)/.exec(rd("ui/menu-trainer.jsx"))[1]);
    const max = Math.max(...readdirSync("tests").map((f) => { const m = /^v(\d+)\.test\.js$/.exec(f); return m ? Number(m[1]) : 0; }));
    expect(n).toBe(max);
    expect(n).toBeGreaterThanOrEqual(248);
    const c = rd("CHANGES.md"), part = c.slice(c.indexOf("# Дополнение 574"));
    expect(part).toMatch(/^# Дополнение 574 — .*\(v248\)/);
    for (const w of ["Ну и продолжаем остальное😉 Имею ввиду v248", "Вариант без засечек, современный и строгий", "Режим поярче для светлого зала или террасы",
      "Не получается миксовать стили", "Без ограничений😉", "sa_style_base", "с твоими правками",
      "lib/typeface.js", "lib/contrast.js", "Fira Sans", "sa_font", "sa_contrast", "«Терраса»", "«Модерн»", "«Сканди»", "Проверки"])
      expect(part, w).toContain(w);
    const end = part.indexOf("\n# Дополнение", 10), own = end > 0 ? part.slice(0, end) : part;
    for (const line of own.split("\n")) expect(line.length, line).toBeLessThanOrEqual(120);
  });
});

describe("v248 · шрифт (lib/typeface.js)", () => {
  it("два шрифта с названиями; выбор в памяти телефона, «с засечками» — ключа нет; событие экранам", () => {
    expect(TF.FONTS).toEqual(["serif", "sans"]);
    expect(TF.FONTS.map((v) => TF.FONT_NAMES[v])).toEqual(["С засечками", "Без засечек"]);
    expect(TF.fontNow()).toBe("serif");
    expect(TF.fontChoice(() => "sans")).toBe("sans");
    expect(TF.fontChoice(() => "comic")).toBe("serif");
    expect(TF.fontChoice(() => null)).toBe("serif");
    expect(TF.setFont("sans")).toBe("sans");
    expect(store.sa_font).toBe("sans");
    expect(TF.fontNow()).toBe("sans");
    expect(fired).toContain(TF.FONT_EVENT);
    expect(TF.setFont("serif")).toBe("serif");
    expect("sa_font" in store).toBe(false);
    expect(TF.setFont("x")).toBe("serif");
  });
  it("правила «без засечек»: Georgia (обычный, курсив, полужирный, полужирный курсив) и Piazzolla — на Fira Sans, полужирный — SemiBold", () => {
    const css = TF.sansFaces();
    const faces = css.match(/@font-face\{[^}]+\}/g);
    expect(faces).toHaveLength(6);
    expect(faces.join("")).toBe(css);
    const pick = (f) => ({ fam: /font-family:"([^"]+)"/.exec(f)[1], style: /font-style:(\w+)/.exec(f)[1], weight: /font-weight:(\d+)/.exec(f)[1], file: /fira-sans-([\w-]+)\.woff2/.exec(f)[1] });
    expect(faces.map(pick)).toEqual([
      { fam: "Georgia", style: "normal", weight: "400", file: "400-normal" },
      { fam: "Georgia", style: "italic", weight: "400", file: "400-italic" },
      { fam: "Georgia", style: "normal", weight: "700", file: "600-normal" },
      { fam: "Georgia", style: "italic", weight: "700", file: "600-italic" },
      { fam: "Piazzolla", style: "normal", weight: "700", file: "600-normal" },
      { fam: "Piazzolla", style: "italic", weight: "700", file: "600-italic" },
    ]);
    for (const f of faces) {
      expect(f).toContain("font-display:swap;");
      expect(f).toContain("src:url(/assets/fonts/fira-sans-");
      expect(f).toContain('format("woff2");unicode-range:' + TF.SANS_RANGE + "}");
      expect(f).not.toMatch(/local\(/);   // своя Georgia в iPhone не должна перебить
    }
  });
  it("диапазон Fira Sans покрывает всё, что покрывает PT Serif (кириллица и латиница index.html), и ещё ₽, стрелки, ≈ ≤ ≥", () => {
    const html = rd("index.html");
    const ranges = [...html.matchAll(/@font-face\{font-family:"Georgia";[^}]*unicode-range:([^}]+)\}/g)].map((m) => m[1]);
    expect(ranges.length).toBe(6);
    const parse = (s) => s.split(",").map((x) => { const [a, b] = x.replace("U+", "").split("-"); return [parseInt(a, 16), parseInt(b || a, 16)]; });
    const inR = (rs, c) => rs.some(([a, b]) => c >= a && c <= b);
    const sans = parse(TF.SANS_RANGE);
    for (const r of new Set(ranges)) for (const [a, b] of parse(r)) for (let c = a; c <= b; c++) expect(inR(sans, c), c.toString(16)).toBe(true);
    for (const c of [0x20bd, 0x2190, 0x2192, 0x2248, 0x2264, 0x2265, 0x2116, 0x0401, 0x0451]) expect(inR(sans, c), c.toString(16)).toBe(true);
  });
  it("файлы Fira Sans: свои, woff2, вес 400 и 600, курсивы — курсивы; кириллица, ё, ₽, №, кавычки, тире, стрелки; лицензия OFL", () => {
    const want = { "400-normal": [400, false], "400-italic": [400, true], "600-normal": [600, false], "600-italic": [600, true] };
    for (const [f, [w, it]] of Object.entries(want)) {
      const file = "public/assets/fonts/fira-sans-" + f + ".woff2";
      const sz = statSync(file).size;
      expect(sz, f).toBeGreaterThan(20000);
      expect(sz, f).toBeLessThan(45000);   // только кириллица, латиница и нужные знаки
      const m = woff2(file);
      expect(m.sig).toBe("wOF2");
      expect(m.weight, f).toBe(w);
      expect(m.italic, f).toBe(it);
      for (const ch of "АБВЖЯабвжяЁё₽№«»—–…→←·×−0123456789AZaz") expect(m.has(ch.codePointAt(0)), f + " " + ch).toBe(true);
    }
    const lic = rd("public/assets/fonts/Fira-Sans-OFL.txt");
    expect(lic).toContain("SIL Open Font License");
    expect(lic).toContain("Mozilla Foundation");
  });
  it("примерка: «SA Sans» — Fira Sans, «SA Serif» — своя Georgia, где есть, иначе PT Serif; семейства для образцов", () => {
    const pv = TF.PREVIEW_FACES;
    expect((pv.match(/font-family:"SA Sans"/g) || []).length).toBe(3);
    expect((pv.match(/font-family:"SA Serif"/g) || []).length).toBe(6);
    expect(pv).toContain('font-family:"SA Serif";font-style:normal;font-weight:400;font-display:swap;src:local("Georgia"),url(/assets/fonts/pt-serif-cyrillic-400-normal.woff2) format("woff2")');
    expect(pv).toContain('font-family:"SA Serif";font-style:italic;font-weight:400;font-display:swap;src:local("Georgia Italic"),local("Georgia-Italic"),url(/assets/fonts/pt-serif-latin-400-italic.woff2)');
    expect(pv).toContain('font-family:"SA Sans";font-style:normal;font-weight:700;font-display:swap;src:url(/assets/fonts/fira-sans-600-normal.woff2)');
    expect(TF.familyOf("sans")).toBe('"SA Sans", "Fira Sans", sans-serif');
    expect(TF.familyOf("serif")).toBe('"SA Serif", Georgia, serif');
    expect(TF.familyOf("x")).toBe(TF.SERIF_FAMILY);
  });
  it("на странице: «без засечек» — правило в конец <head> и класс sa-sans; обратно — правило убрано; повтор не задваивает", () => {
    withDom(({ head, cls }) => {
      head.appendChild({ tagName: "STYLE", id: "", textContent: "@font-face{font-family:\"Georgia\"…}", remove() {} });
      TF.setFont("sans");
      expect(head.children.map((e) => e.id)).toEqual(["", TF.SANS_ID]);
      expect(head.children[1].textContent).toBe(TF.sansFaces());
      expect(cls.has("sa-sans")).toBe(true);
      TF.applyFont("sans");
      expect(head.children.filter((e) => e.id === TF.SANS_ID)).toHaveLength(1);
      TF.setFont("serif");
      expect(head.children.map((e) => e.id)).toEqual([""]);
      expect(cls.has("sa-sans")).toBe(false);
      TF.ensurePreviewFaces(); TF.ensurePreviewFaces();
      expect(head.children.filter((e) => e.id === "sa-font-pv")).toHaveLength(1);
      expect(head.children.find((e) => e.id === "sa-font-pv").textContent).toBe(TF.PREVIEW_FACES);
    });
  });
});

describe("v248 · контраст (lib/contrast.js)", () => {
  it("обычный и высокий; выбор в памяти, «обычный» — ключа нет; событие; правило — фильтр и обводка букв", () => {
    expect(HC.CONTRASTS).toEqual(["normal", "high"]);
    expect(HC.CONTRASTS.map((v) => HC.CONTRAST_NAMES[v])).toEqual(["Обычный", "Высокий"]);
    expect(HC.contrastChoice(() => "high")).toBe("high");
    expect(HC.contrastChoice(() => "ultra")).toBe("normal");
    expect(HC.setContrast("high")).toBe("high");
    expect(store.sa_contrast).toBe("high");
    expect(fired).toContain(HC.CONTRAST_EVENT);
    expect(HC.setContrast("normal")).toBe("normal");
    expect("sa_contrast" in store).toBe(false);
    expect(HC.HC_CSS).toBe("html.sa-hc{filter:contrast(1.2)}html.sa-hc body{-webkit-text-stroke:0.25px currentColor}");
  });
  it("примерка поверх страницы: высокий при обычном — contrast(1.2), обычный при высоком — обратный, одинаковые — без фильтра", () => {
    expect(HC.hcFilter("high", "normal")).toBe("contrast(1.2)");
    expect(HC.hcFilter("normal", "high")).toBe("contrast(0.833)");
    expect(HC.hcFilter("high", "high")).toBeUndefined();
    expect(HC.hcFilter("normal", "normal")).toBeUndefined();
    expect(Math.abs(1.2 * 0.833 - 1)).toBeLessThan(0.001);   // два фильтра подряд — как без них
  });
  it("цвета Telegram при высоком контрасте — как их покажет фильтр (иначе шов у шапки); обычный — как есть", () => {
    expect(HC.hcColor("#14110A", "high")).toBe("#000000");
    expect(HC.hcColor("#E8DEC8", "high")).toBe("#FDF1D6");
    expect(HC.hcColor("#FFFFFF", "high")).toBe("#FFFFFF");
    expect(HC.hcColor("#E8DEC8", "normal")).toBe("#E8DEC8");
    expect(HC.hcColor("rgba(0,0,0,1)", "high")).toBe("rgba(0,0,0,1)");
    const app = rd("App.jsx");
    expect(app).toContain("const tbg = hcColor(bg, hcMode);");
    expect(app).toContain("tg.setBackgroundColor?.(tbg);\n      tg.setHeaderColor?.(tbg);\n      tg.setBottomBarColor?.(tbg);");
    expect(app).toContain("}, [a11y, bgMode, lbgMode, wallSt, wallVisible, hcMode]);");
    expect(app).toContain("window.addEventListener(CONTRAST_EVENT, on);");
  });
  it("на странице: класс sa-hc и правило один раз; обычный — класс снят", () => {
    withDom(({ head, cls }) => {
      HC.setContrast("high"); HC.applyContrast("high");
      expect(cls.has(HC.HC_CLASS)).toBe(true);
      expect(head.children.filter((e) => e.id === "sa-hc-css").map((e) => e.textContent)).toEqual([HC.HC_CSS]);
      HC.setContrast("normal");
      expect(cls.has(HC.HC_CLASS)).toBe(false);
    });
  });
});

describe("v248 · заставка index.html: шрифт и контраст до приложения", () => {
  const html = rd("index.html");
  const a = html.indexOf("<!-- v248 (Доп. 574)"), s0 = html.indexOf("<script>", a), s1 = html.indexOf("</script>", s0);
  const code = html.slice(s0 + 8, s1);
  const run = (ls) => {
    const d = fakeDom();
    const links = [];
    const doc = { ...d.doc, createElement: (t) => { const e = d.doc.createElement(t); if (t === "link") links.push(e); return e; } };
    vm.runInNewContext(code, { document: doc, localStorage: { getItem: (k) => (k in ls ? ls[k] : null) } });
    return { ...d, links };
  };
  it("скрипт — в <head>, после правил Georgia (наши побеждают), до </head>; правил Georgia по-прежнему восемь", () => {
    expect(a).toBeGreaterThan(html.lastIndexOf('@font-face{font-family:"Georgia"'));
    expect(s1).toBeLessThan(html.indexOf("</head>"));
    expect((html.match(/@font-face\{font-family:"Georgia"/g) || []).length).toBe(8);
  });
  it("без засечек: то же правило, что lib/typeface.js, класс sa-sans и Fira Sans заранее (preload)", () => {
    const r = run({ sa_font: "sans" });
    expect(r.head.children.find((e) => e.id === "sa-font-sans").textContent).toBe(TF.sansFaces());
    expect(r.cls.has("sa-sans")).toBe(true);
    expect(r.links.map((l) => [l.rel, l.as, l.type, l.crossOrigin, l.href])).toEqual([
      ["preload", "font", "font/woff2", "anonymous", "/assets/fonts/fira-sans-400-normal.woff2"],
      ["preload", "font", "font/woff2", "anonymous", "/assets/fonts/fira-sans-600-normal.woff2"]]);
    expect(r.cls.has("sa-hc")).toBe(false);
  });
  it("высокий контраст: то же правило, что lib/contrast.js, класс sa-hc; ничего не выбрано — ничего", () => {
    const r = run({ sa_contrast: "high" });
    expect(r.head.children.map((e) => [e.id, e.textContent])).toEqual([["sa-hc-css", HC.HC_CSS]]);
    expect(r.cls.has("sa-hc")).toBe(true);
    const z = run({});
    expect(z.head.children).toHaveLength(0);
    expect([...z.cls]).toEqual([]);
    expect(run({ sa_font: "serif", sa_contrast: "normal" }).head.children).toHaveLength(0);
  });
});

describe("v248 · стили, примерка, свои стили (lib/appearance.js, lib/my-styles.js)", () => {
  it("«как было» — с засечками и обычный контраст; поля шрифт и контраст — последние", () => {
    expect(A.DEFAULTS).toMatchObject({ font: "serif", contrast: "normal" });
    expect(A.FIELDS.slice(-3, -1)).toEqual(["font", "contrast"]);   // v265: за ними — детали
    expect(A.draftDiff(CUR, A.DEFAULTS)).toEqual([]);
    expect(A.draftDiff({ ...CUR, font: "sans", contrast: "high" }, A.DEFAULTS)).toEqual(["font", "contrast"]);
  });
  it("пятнадцать стилей; стиль задаёт только своё: тему, цвет, вид (и фон у тёмных); текст, шрифт, контраст — у тех, кто про них", () => {
    expect(A.STYLES).toHaveLength(30);   // v259: 30; v252: и «Галерея», «Камин», «Театр»; v258: и три пастельных
    expect(A.STYLES.slice(12, 15).map((s) => s.name)).toEqual(["Терраса", "Модерн", "Сканди"]);
    for (const s of A.STYLES) {
      expect(s.theme && s.palette && s.look, s.id).toBeTruthy();
      expect(s.bg != null, s.id).toBe(s.theme === "dark");
      expect(s.corners, s.id).toBeUndefined(); expect(s.density, s.id).toBeUndefined();
      if (!/^pastel|^(dawn|dusk|blot|blotnight|moss|mossnight|relief|terracotta)$/.test(s.id)) { expect(s.lbg, s.id).toBeUndefined(); expect(s.wall, s.id).toBeUndefined(); }   // v258: у пастельных своя картинка (и белый фон у светлой)
    }
    expect(A.STYLES.filter((s) => s.text).map((s) => s.id + ":" + s.text)).toEqual(["read:big", "large:huge", "terrace:big"]);
    expect(A.STYLES.filter((s) => s.font).map((s) => s.id + ":" + s.font)).toEqual(["modern:sans", "nordic:sans",   // v263 (Доп. 589): и у новых стилей — свой шрифт
      "pastel:sans", "pastelnight:sans", "dawn:serif", "dusk:serif", "relief:sans", "reliefnight:sans", "blot:sans", "blotnight:sans", "moss:serif", "mossnight:serif", "terracotta:serif"]);
    expect(A.STYLES.filter((s) => s.contrast).map((s) => s.id + ":" + s.contrast)).toEqual(["terrace:high"]);
    expect(A.STYLES.find((s) => s.id === "terrace")).toEqual({ id: "terrace", name: "Терраса", theme: "light", text: "big", palette: "emerald", look: "now", contrast: "high", details: "auto" });   // v265: детали стиль сбрасывает
    expect(A.STYLES.find((s) => s.id === "modern")).toEqual({ id: "modern", name: "Модерн", theme: "dark", palette: "champagne", look: "line", bg: "black", font: "sans", details: "auto" });   // v265: детали стиль сбрасывает
    expect(A.STYLES.find((s) => s.id === "nordic")).toEqual({ id: "nordic", name: "Сканди", theme: "light", palette: "sapphire", look: "frost", font: "sans", details: "auto" });
    // своё не сбрасывается: «Фирменный» узнаётся и с крупным текстом, и без засечек
    expect(A.styleOf(CUR).id).toBe("brand");
    expect(A.styleOf({ ...CUR, font: "sans", text: "big", contrast: "high" }).id).toBe("brand");
    expect(A.draftDiff({ ...CUR, text: "huge", font: "sans" }, A.STYLES.find((s) => s.id === "night"))).toEqual(["look", "bg"]);
    expect(A.styleOf({ ...CUR, theme: "light", text: "big", palette: "emerald", look: "now", contrast: "high" }).id).toBe("terrace");
  });
  it("плашка говорит словами; перезапуск — только из-за цвета", () => {
    expect(A.describeDraft(CUR, { font: "sans" })).toBe("шрифт без засечек");
    expect(A.describeDraft(CUR, { contrast: "high" })).toBe("контраст высокий");
    expect(A.describeDraft({ ...CUR, font: "sans", contrast: "high" }, A.DEFAULTS)).toBe("шрифт с засечками, контраст обычный");
    const modern = A.STYLES.find((s) => s.id === "modern");
    expect(A.describeDraft(CUR, modern)).toBe("цвет «Шампань», вид «Контур», фон чёрный, шрифт без засечек");
    expect(A.needsRestart(CUR, { font: "sans", contrast: "high" })).toBe(false);
    expect(A.needsRestart(CUR, modern)).toBe(true);
  });
  it("свои стили помнят шрифт и контраст; стили до v248 — как было; чужие значения — как было", () => {
    const l = MY.addMyStyle([], { ...CUR, font: "sans", contrast: "high" }, "Улица", "u1");
    expect(l[0]).toMatchObject({ font: "sans", contrast: "high" });
    MY.writeMyStyles(l);
    expect(JSON.parse(store.sa_my_styles)[0]).toMatchObject({ font: "sans", contrast: "high" });
    expect(MY.myStyles()[0]).toMatchObject({ id: "u1", font: "sans", contrast: "high" });
    expect(MY.cleanStyle({ id: "a", name: "Старый", theme: "dark", text: "normal", palette: "gold", look: "lens" })).toMatchObject({ font: "serif", contrast: "normal" });
    expect(MY.cleanStyle({ id: "a", name: "Б", theme: "dark", text: "normal", palette: "gold", look: "lens", font: "mono", contrast: 3 })).toMatchObject({ font: "serif", contrast: "normal" });
    expect(MY.myStyleOf(l, CUR)).toBeNull();
    expect(MY.myStyleOf(l, { ...CUR, font: "sans", contrast: "high" }).id).toBe("u1");
  });
});

describe("v248 · «Применить», кисть, вид в профиле (lib/look-apply.js, lib/look-sync.js)", () => {
  it("«Применить» (плашка и кисть): шрифт и контраст — сразу, без перезапуска; с цветом — перезапуск, шрифт уже стоит", () => {
    expect(LA.applyLook(CUR, { ...CUR, font: "sans", contrast: "high" }, { smooth: false })).toBe("done");
    expect(store.sa_font).toBe("sans"); expect(store.sa_contrast).toBe("high");
    expect(TF.fontNow()).toBe("sans"); expect(HC.contrastNow()).toBe("high");
    expect(fired).toEqual(expect.arrayContaining([TF.FONT_EVENT, HC.CONTRAST_EVENT]));
    expect(LA.applyLook({ ...CUR, font: "sans", contrast: "high" }, CUR, { smooth: false })).toBe("done");
    expect("sa_font" in store).toBe(false); expect("sa_contrast" in store).toBe(false);
    const modern = A.STYLES.find((s) => s.id === "modern");
    expect(LA.applyLook(CUR, modern, { smooth: false })).toBe("restart");
    expect(store.sa_font).toBe("sans");
    expect(store.sa_palette).toBe("champagne");
  });
  it("в профиле: ключи sa_font и sa_contrast; «как было» в снимок не идёт; с сервера — ставится", () => {
    expect(LS.LOOK_KEYS.slice(-6, -3)).toEqual(["sa_font", "sa_contrast", "sa_style_base"]);   // v249: за ними — инструменты капсулы и расписание; v265: и детали
    store.sa_font = "serif"; store.sa_contrast = "normal";
    expect(LS.lookSnap()).toEqual({});
    store.sa_font = "sans"; store.sa_contrast = "high";
    expect(LS.lookSnap()).toEqual({ sa_font: "sans", sa_contrast: "high" });
    expect(LS.cleanSnap({ sa_font: "sans", sa_contrast: "normal" })).toEqual({ sa_font: "sans" });
    clear(store);
    LS.putSnap({ sa_font: "sans", sa_contrast: "high" });
    expect(store.sa_font).toBe("sans"); expect(TF.fontNow()).toBe("sans"); expect(HC.contrastNow()).toBe("high");
    LS.putSnap({});
    expect("sa_font" in store).toBe(false); expect(TF.fontNow()).toBe("serif"); expect(HC.contrastNow()).toBe("normal");
    const src = rd("lib/look-sync.js");
    expect(src).toContain("WALL_EVENT, FONT_EVENT, CONTRAST_EVENT, BASE_EVENT, TOOLS_EVENT, AUTO_EVENT];");   // v249: и инструменты, расписание
  });
  it("кисть (App.jsx): свой стиль по кругу узнаётся и со шрифтом и контрастом", () => {
    const app = rd("App.jsx");
    expect(app).toContain('import { fontNow } from "./lib/typeface.js";');
    expect(app).toContain('import { contrastNow, hcColor, CONTRAST_EVENT } from "./lib/contrast.js";');
    expect(app).toContain("lbg: lbgMode, wall: wallSt.v,\n      font: fontNow(), contrast: contrastNow() };");
  });
});

describe("v248 · экран «Внешний вид» (ui/appearance.jsx)", () => {
  it("«Тема и текст»: строки «Шрифт» и «Контраст», выбранное — в силе; кнопки шрифта — каждая своим шрифтом; подсказки", async () => {
    const { AppearanceScreen } = await import("../ui/appearance.jsx");
    const html = R(h(AppearanceScreen, { ...all, initialSheet: "font" }));   // v250 (Доп. 576): в шторке «Шрифт и фон»
    expect(html).toContain("Шрифт, фон темы и контраст для яркого света.");
    expect(html).toMatch(/data-ql-seg="Шрифт"/);
    expect(html).toMatch(/data-ql-seg="Контраст"/);
    expect(html).toContain('aria-checked="true" data-ql="Шрифт:serif" data-lens-btn="tab"');
    expect(html).toContain('aria-checked="false" data-ql="Шрифт:sans"');
    expect(html).toContain('aria-checked="true" data-ql="Контраст:normal" data-lens-btn="tab"');
    expect(html).toMatch(/data-ql="Шрифт:serif"[^>]*font-family:&quot;SA Serif&quot;, Georgia, serif/);
    expect(html).toMatch(/data-ql="Шрифт:sans"[^>]*font-family:&quot;SA Sans&quot;, &quot;Fira Sans&quot;, sans-serif/);
    expect(html).toMatch(/data-ql="Контраст:high"[^>]*font-family:Georgia, serif/);
    expect(html).toContain(">С засечками: классика, как в меню.</div>");
    expect(html).toContain(">Высокий: текст и линии чётче, для яркого света и террасы.</div>");
    expect(html).toContain('data-fit-font="serif" data-fit-contrast="normal"');
    expect(html).toContain('aria-label="Сохранить как мой стиль"');   // v250: «+» в ленте стилей
    // подписи строк — под «Контраст» (без засечек при очень крупном): 72 px, у пояснений отступ 84 px; на узком — без отступа
    expect(html).toMatch(/width:72px;flex-shrink:0[^>]*>Контраст</);
    expect((html.match(/class="sa-ap-note"/g) || []).length).toBe(3);
    expect(html).toContain("margin:6px 0 0 84px");
    expect(rd("ui/appearance.jsx")).toContain("@media (max-width:345px){.sa-ap-note{margin-left:0!important}}");
  });
  it("без засечек и высокий сейчас: выбраны они; примерка без своего фильтра; обычные стили — обратным фильтром", async () => {
    const { AppearanceScreen } = await import("../ui/appearance.jsx");
    TF.fontForTest("sans"); HC.contrastForTest("high");
    const html = R(h(AppearanceScreen, { ...all, initialSheet: "font" }));
    expect(html).toContain('aria-checked="true" data-ql="Шрифт:sans" data-lens-btn="tab"');
    expect(html).toContain('aria-checked="true" data-ql="Контраст:high" data-lens-btn="tab"');
    expect(html).toContain(">Без засечек: современно и строго.</div>");
    expect(html).toContain(">Текст и линии чётче: для яркого света, террасы и улицы.</div>");
    expect(html).toContain('data-fit-font="sans" data-fit-contrast="high"');
    expect(html).toMatch(/data-appear-fit=""[^>]*-webkit-text-stroke:0.25px currentColor/);
    expect(html).not.toMatch(/data-appear-fit=""[^>]*filter:/);
    // контраст задаёт только «Терраса»: при высоком сейчас её мини-главная как есть, у других стилей фильтра нет (контраст не меняют)
    // v250: плитки стилей — живые мини-главные (data-fit-mini)
    const tileOf = (x, id) => { const i = x.indexOf('data-style="' + id + '"'); const j = x.indexOf('data-style="', i + 5); return x.slice(i, j > 0 ? j : undefined); };
    expect(tileOf(html, "terrace")).toContain("-webkit-text-stroke:0.25px currentColor");
    expect(html.slice(html.indexOf('data-style-strip=""'), html.indexOf('data-appear="list"'))).not.toContain("filter:contrast");
  });
  it("пятнадцать плиток стилей; у стилей со шрифтом название — их шрифтом; значок «Террасы» — с контрастом", async () => {
    const { AppearanceScreen } = await import("../ui/appearance.jsx");
    const html = R(h(AppearanceScreen, all));
    expect((html.match(/data-style="/g) || []).length).toBe(30);   // v252; v258: 21; v259: 30
    expect(html).toMatch(/data-style="modern"[\s\S]*?data-style-name="sans" style="[^"]*font-family:&quot;SA Sans&quot;[^"]*">Модерн</);
    expect((html.match(/data-style-name="/g) || []).length).toBe(13);   // «Модерн», «Сканди»; v263: и одиннадцать новых; у остальных — шрифт как сейчас
    const i = html.indexOf('data-style="terrace"'), j = html.indexOf('data-style="', i + 5);
    expect(html.slice(i, j)).toContain("filter:contrast(1.2)");   // v250: мини-главная «Террасы» — с контрастом
  });
  it("код экрана: шрифт и контраст — сразу и плавно; стиль и свой стиль ставят их в примерку; правила примерки — при показе", () => {
    const src = rd("ui/appearance.jsx");
    expect(src).toContain("const pickFont = (v) => smoothly(() => { setFont(v); drop(\"font\"); }, '[data-ql-seg=\"Шрифт\"]');");
    expect(src).toContain("const pickContrast = (v) => smoothly(() => { setContrast(v); drop(\"contrast\"); }, '[data-ql-seg=\"Контраст\"]');");
    expect(src).toContain("const fromStyle = (st, base) => { const d = { label: st.name, base }; for (const k of FIELDS) if (st[k] != null) d[k] = st[k]; return d; };");
    expect(src).toContain("const pickMy = (st) => { vibrate(\"light\"); setDraft(fromStyle(st, \"my:\" + st.id)); };");
    expect(src).toContain("React.useLayoutEffect(() => { ensurePreviewFaces(); }, []);");
    expect(src).toContain("window.addEventListener(FONT_EVENT, on); window.addEventListener(CONTRAST_EVENT, on);");
    expect(src).toContain("filter: hcFilter(hc, hcNow), WebkitTextStroke: hc === \"high\" ? \"0.25px currentColor\" : \"0px\",");
    // примерка пишет шрифтом черновика везде, где раньше была Georgia
    const fit = src.slice(src.indexOf("function Fitting("), src.indexOf("function StyleThumb("));
    expect(fit).not.toContain('fontFamily: "Georgia, serif"');
    expect((fit.match(/fontFamily: fam/g) || []).length).toBeGreaterThanOrEqual(13);   // v249: и «+N» капсулы
  });
});

describe("v248 · основа и правки поверх (lib/appearance.js, lib/my-styles.js)", () => {
  it("основа в памяти телефона: готовый — id, свой — «my:» + id; чужое — нет; событие экранам", () => {
    expect(A.BASE_KEY).toBe("sa_style_base");
    expect(A.styleBase()).toBeNull();
    expect(A.setStyleBase("night")).toBe("night");
    expect(store.sa_style_base).toBe("night");
    expect(fired).toContain(A.BASE_EVENT);
    expect(A.styleBase()).toBe("night");
    expect(A.setStyleBase("my:ab12")).toBe("my:ab12");
    expect(A.setStyleBase("<b>")).toBeNull();
    expect("sa_style_base" in store).toBe(false);
    expect(A.styleBase(() => "Ночь")).toBeNull();
    expect(A.styleByKey("night").name).toBe("Ночь");
    expect(A.styleByKey("my:u1", [{ id: "u1", name: "Улица" }]).name).toBe("Улица");
    expect(A.styleByKey("my:zz", [])).toBeNull();
    expect(A.styleByKey("nope")).toBeNull();
  });
  it("«Ночь с линзой»: отмечена «Ночь», правка — вид «Линза»; с матовым стеклом — всё равно «Ночь», не «Полночь»", () => {
    const night = A.styleByKey("night");
    expect(A.baseChanges(night, NIGHT_LENS)).toEqual(["look"]);
    expect(A.describeChanges(night, NIGHT_LENS)).toBe("вид «Линза»");
    expect(A.pickedStyle(NIGHT_LENS, "night")).toMatchObject({ key: "night", mine: false, changes: ["look"] });
    const frost = { ...NIGHT_LENS, look: "frost" };
    expect(A.pickedStyle(frost, "night")).toMatchObject({ key: "night", changes: ["look"] });
    expect(A.describeChanges(night, { ...frost, palette: "sapphire" })).toBe("цвет «Сапфир», вид «Матовое стекло»");
    // основы нет (до v248) — как раньше: совпадение целиком
    expect(A.pickedStyle(frost, null).key).toBe("midnight");
    expect(A.pickedStyle(NIGHT_LENS, null)).toBeNull();
    // своё (текст, шрифт, контраст) — не правка стиля
    expect(A.pickedStyle({ ...CUR, text: "huge", font: "sans" }, "brand")).toMatchObject({ key: "brand", changes: [] });
  });
  it("свой стиль — основа: сначала свои при совпадении; удалённый — как без основы", () => {
    const mine = MY.cleanStyle({ ...NIGHT_LENS, id: "u1", name: "Ночь с линзой" });
    expect(A.pickedStyle(NIGHT_LENS, null, [mine])).toMatchObject({ key: "my:u1", mine: true, changes: [] });
    expect(A.pickedStyle({ ...NIGHT_LENS, text: "big" }, "my:u1", [mine])).toMatchObject({ key: "my:u1", changes: ["text"] });
    expect(A.describeChanges(mine, { ...NIGHT_LENS, text: "big" })).toBe("текст крупный");
    expect(A.pickedStyle({ ...NIGHT_LENS, look: "now" }, "my:gone", [mine]).key).toBe("night");
  });
  it("кисть по кругу: после основы, даже с правками; «Обновить» — те же имя и место", () => {
    const a = MY.cleanStyle({ ...CUR, id: "a", name: "А" }), b = MY.cleanStyle({ ...NIGHT_LENS, id: "b", name: "Б" }), c = MY.cleanStyle({ ...CUR, id: "c", name: "В", palette: "rose" });
    const l = [a, b, c];
    expect(MY.nextMyStyle(l, { ...NIGHT_LENS, look: "neon" }, "my:b").id).toBe("c");
    expect(MY.nextMyStyle(l, NIGHT_LENS, null).id).toBe("c");
    expect(MY.nextMyStyle(l, { ...CUR, look: "neon" }, "night").id).toBe("a");
    const up = MY.updateMyStyle(l, "b", { ...NIGHT_LENS, look: "neon", font: "sans" });
    expect(up.map((s) => s.id)).toEqual(["a", "b", "c"]);
    expect(up[1]).toMatchObject({ id: "b", name: "Б", look: "neon", font: "sans" });
    expect(MY.updateMyStyle(l, "b", { theme: "x" })[1]).toBe(b);
  });
});

describe("v248 · экран: основа отмечена, правки видны (ui/appearance.jsx)", () => {
  it("«Ночь», потом «Линза»: отмечена «Ночь» с карандашом и правками словами; «Полночь» не отмечена", async () => {
    const { AppearanceScreen } = await import("../ui/appearance.jsx");
    store.sa_style_base = "night";
    const html = R(h(AppearanceScreen, { ...all, look: "lens", bg: "black" }));
    expect(html).toContain('data-style="night" data-on="1" data-mod="1" role="radio" aria-checked="true" aria-label="Ночь, сейчас, с твоими правками"');
    expect(html).toMatch(/data-style="night"[^>]*>[\s\S]*?data-style-mod=""/);
    expect(html).toContain('data-style="midnight" role="radio" aria-checked="false" aria-label="Полночь"');
    expect(html).toContain("<div data-style-mods=\"\"");
    expect(html).toMatch(/«Ночь»<\/span> с твоими правками: вид «Линза»\. Нажми на стиль ещё раз, чтобы вернуть его как есть\./);
    // с матовым стеклом — та же «Ночь», не «Полночь»
    const frost = R(h(AppearanceScreen, { ...all, look: "frost", bg: "black" }));
    expect(frost).toContain('data-style="night" data-on="1" data-mod="1"');
    expect(frost).toContain('data-style="midnight" role="radio" aria-checked="false"');
    expect(frost).toMatch(/с твоими правками: вид «Матовое стекло»/);
  });
  it("без правок — отмечена без карандаша и без строки; без основы — как раньше, совпадение целиком", async () => {
    const { AppearanceScreen } = await import("../ui/appearance.jsx");
    store.sa_style_base = "night";
    const pure = R(h(AppearanceScreen, { ...all, look: "now", bg: "black" }));
    expect(pure).toContain('data-style="night" data-on="1" role="radio" aria-checked="true" aria-label="Ночь, сейчас"');
    expect(pure).not.toContain("data-style-mod=");
    expect(pure).not.toContain("data-style-mods=");
    delete store.sa_style_base;
    const old = R(h(AppearanceScreen, { ...all, look: "frost", bg: "black" }));
    expect(old).toContain('data-style="midnight" data-on="1" role="radio" aria-checked="true" aria-label="Полночь, сейчас"');
    expect(R(h(AppearanceScreen, { ...all, look: "lens", bg: "black" }))).not.toContain('data-on="1" role="radio" aria-checked="true" aria-label="Ночь');
  });
  it("свой стиль с правками: «Сейчас «…» с твоими правками», «Обновить стиль» и «Сохранить как новый»", async () => {
    const { AppearanceScreen } = await import("../ui/appearance.jsx");
    MY.writeMyStyles([MY.cleanStyle({ ...NIGHT_LENS, id: "u1", name: "Вечер" })]);
    store.sa_style_base = "my:u1";
    const html = R(h(AppearanceScreen, { ...all, look: "neon", bg: "black" }));
    expect(html).toContain('data-my-style="u1" data-on="1" data-mod="1" role="radio" aria-checked="true" aria-label="Вечер, сейчас, с твоими правками"');
    expect(html).toMatch(/data-my-changed=""[\s\S]*?«Вечер»<\/span> с твоими правками: вид «Неон»\./);
    expect(html).toContain('data-my-update="u1"');
    expect(html).toContain('aria-label="Обновить стиль «Вечер» этими правками"');
    expect(html).toMatch(/>Обновить стиль</);
    expect(html).toMatch(/data-my-save-new=""[^>]*>[\s\S]*?Сохранить как новый/);   // v250: data-my-save — у «+» в ленте
    expect(html).not.toContain('data-style="night" data-on="1"');   // отмечен один — свой
  });
  it("код: основа запоминается при «Применить», когда примерка опустела «сразу», при выборе уже такого стиля; правка в примерке её не теряет", () => {
    const src = rd("ui/appearance.jsx");
    expect(src).toContain("if (draft.base) commitBase(draft.base);   // v248: основа — до смены цвета (она перезапускает)");
    expect(src).toContain("React.useEffect(() => { if (draft && draft.base && !pending) { commitBase(draft.base); setDraft(null); } }, [draft, pending]);");
    expect(src).toContain("if (nowSt) { vibrate(\"light\"); setDraft(null); commitBase(key); return; } if (isMy) pickMy(st); else pickStyle(st); };");   // v250: одна плитка на свои и готовые
    expect(src).toContain("const put = (fields) => setDraft((d) => ({ ...(d || {}), ...fields, label: d && d.label ? d.label : null, base: d && d.base ? d.base : undefined }));");
    expect(src).toContain('const barHead = draft && draft.label === "Как было" && !barExtra ? "Вернуть как было" : draft && draft.label ? "Стиль «" + draft.label + "»" + (barExtra ? " с правками" : "") : "Новое";');
    expect(src).toContain("writeMy(updateMyStyle(myList, myOn.id, current));");
    // v250 (Доп. 576): разделы — строки списка: цвет, вид, шрифт…; спокойный режим — переключатель в конце списка
    const at = (m) => src.indexOf(m);
    expect(at('["color", "Цвет"')).toBeGreaterThan(0);
    expect(at('["color", "Цвет"')).toBeLessThan(at('["look", "Вид"'));
    expect(at('["look", "Вид"')).toBeLessThan(at('["font", onBg ? "Шрифт и фон"'));
    expect(at('["home", "Главная"')).toBeLessThan(at('["auto", "По расписанию"'));
    expect(src.lastIndexOf('data-set="calm"')).toBeGreaterThan(src.indexOf("{rows.map(([id, title, val, icon], i) => ("));
    // кисть ставит основу и идёт после неё; профиль слышит основу
    const app = rd("App.jsx");
    expect(app).toContain("const st = nextMyStyle(list, cur, styleBase());");
    expect(app).toContain('setStyleBase("my:" + st.id);');
    expect(rd("lib/look-sync.js")).toContain("window.dispatchEvent(new Event(BASE_EVENT));");
  });
});

describe("v248 · «Аккаунт»", () => {
  it("строка «Внешний вид» называет и шрифт", () => {
    expect(rd("ui/screens-team.jsx")).toContain(">Тема, текст, шрифт, цвет и вид</div>");   // в одну строку, как было
  });
});

describe("v248 · демо", () => {
  it("шрифт и контраст переживают смену человека в демо (настройки телефона)", () => {
    const boot = rd("tools/claude/demo-app/boot.js");
    expect(boot).toContain('keep.add("sa_font"); keep.add("sa_contrast"); keep.add("sa_style_base");');
  });
});
