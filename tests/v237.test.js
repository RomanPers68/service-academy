// v237 (Доп. 563): размер текста — отдельно от темы; кисть «Внешний вид» в верхней строке, рядом с поиском.
// Владелец: «Слушай, мы может выведем Кастомизацию на главную, в выделенную зону, красивой кисточкой?» — выбрал
// «Кисточка рядом. Но давай ее сделаем в виде широкой кисти, для покраски стен типо».
import { describe, it, expect } from "vitest";
import React from "react";
import { renderToString } from "react-dom/server";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { TEXT_KEY, BIG_CLASS, textChoice, bigText, textForTest } from "../lib/textsize.js";
import { S, A, themeOf } from "../ui/styles";

const store = {};
globalThis.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
if (typeof globalThis.window === "undefined") globalThis.window = globalThis;
if (typeof globalThis.navigator === "undefined") globalThis.navigator = { userAgent: "node", onLine: true };

const rd = (f) => readFileSync(f, "utf8");
const h = React.createElement;
const R = (el) => renderToString(el).replace(/<!-- -->/g, "");
const get = (o) => (k) => (k in o ? o[k] : null);
const SRC = () => {
  const files = [];
  const walk = (d) => { for (const f of readdirSync(d, { withFileTypes: true })) { const p = d + "/" + f.name; if (f.isDirectory()) walk(p); else if (/\.(js|jsx)$/.test(f.name)) files.push(p); } };
  walk("ui"); walk("lib"); files.push("App.jsx");
  return files;
};

describe("v237 · версия и журнал", () => {
  it("сборка — последняя версия с тестом; Дополнение 563 со словами владельца, строки до 120", () => {
    const n = Number(/· сборка v(\d+)/.exec(rd("ui/menu-trainer.jsx"))[1]);
    const max = Math.max(...readdirSync("tests").map((f) => { const m = /^v(\d+)\.test\.js$/.exec(f); return m ? Number(m[1]) : 0; }));
    expect(n).toBe(max);
    expect(n).toBeGreaterThanOrEqual(237);
    const c = rd("CHANGES.md"), part = c.slice(c.indexOf("# Дополнение 563"));
    expect(part).toMatch(/^# Дополнение 563 — .*\(v237\)/);
    for (const w of ["Кисточка рядом", "широкой кисти, для покраски стен", "Размер текста отдельно от темы", "Крупный текст", "sa-big",
      "tools/claude/textsize-split.mjs", "слово в слово"]) expect(part, w).toContain(w);
    const end = part.indexOf("\n# Дополнение", 10), own = end > 0 ? part.slice(0, end) : part;
    for (const line of own.split("\n")) expect(line.length, line).toBeLessThanOrEqual(120);
  });
});

describe("v237 · размер текста (lib/textsize.js)", () => {
  it("ключи и класс; выбор: свой, иначе как было («Для чтения» без «Темы как в системе» — крупный)", () => {
    expect([TEXT_KEY, BIG_CLASS]).toEqual(["sa_text", "sa-big"]);
    expect(textChoice(get({ sa_text: "big" }))).toBe("big");
    expect(textChoice(get({ sa_text: "normal", sa_a11y: "1" }))).toBe("normal");
    expect(textChoice(get({ sa_a11y: "1" }))).toBe("big");
    expect(textChoice(get({ sa_a11y: "1", sa_theme_auto: "1" }))).toBe("normal");
    expect(textChoice(get({ sa_a11y: "0" }))).toBe("normal");
    expect(textChoice(get({}))).toBe("normal");
    expect(textChoice(get({ sa_text: "giant", sa_a11y: "1" }))).toBe("big");   // неизвестное — как не выбирали (v240: «huge» — уже размер)
  });
  it("выбор из старого «Для чтения» запоминается при первом запуске (иначе выключи «Для чтения» — крупный пропал бы)", () => {
    const src = rd("lib/textsize.js");
    expect(src).toContain("if (read(TEXT_KEY) == null && typeof localStorage !== \"undefined\") localStorage.setItem(TEXT_KEY, v);");
    textForTest(true); expect(bigText()).toBe(true); textForTest(false); expect(bigText()).toBe(false);
  });
});

describe("v237 · стили: цвета от темы, размеры от текста (ui/styles.js themeOf)", () => {
  it("сочетания «как было» — те же объекты, слово в слово: тёмная + обычный = S, светлая + крупный = A", () => {
    expect(themeOf(false, false)).toBe(S);
    expect(themeOf(true, true)).toBe(A);
  });
  it("светлая + обычный: цвета светлой, размеры тёмной; тёмная + крупный: наоборот", () => {
    const ln = themeOf(true, false), db = themeOf(false, true);
    for (const k of ["para", "modTitle", "modSub", "quizQ", "lessHeadTitle", "simQ"]) {
      expect(ln[k].color, k).toBe(A[k].color);
      expect(ln[k].fontSize, k).toBe(S[k].fontSize);
      expect(db[k].color, k).toBe(S[k].color);
      expect(db[k].fontSize, k).toBe(A[k].fontSize);
    }
    expect(ln.para.lineHeight).toBe(S.para.lineHeight);
    expect(db.para.lineHeight).toBe(A.para.lineHeight);
    expect(ln.a11y).toBe(true);
    expect(db.a11y).toBeUndefined();
    expect(ln.modCard.background).toBe(A.modCard.background);
    expect(db.modCard.background).toBe(S.modCard.background);
    expect(themeOf(true, false)).toBe(ln);   // собирается один раз
  });
});

describe("v237 · переделка размеров (tools/claude/textsize-split.mjs)", () => {
  it("в коде не осталось размеров по теме: fontSize, lineHeight, labelStyle — от bigText()", () => {
    const bad = [];
    const RE = /(fontSize|lineHeight|letterSpacing):\s*(!?a11y|T\.a11y|light|dark)\s*\?\s*-?[\d.]+\s*:\s*-?[\d.]+|labelStyle\(\s*(!?a11y|T\.a11y|light|dark)\s*\?\s*[\d.]+/;
    for (const f of SRC()) rd(f).split("\n").forEach((ln, i) => { if (RE.test(ln)) bad.push(f + ":" + (i + 1)); });
    expect(bad).toEqual([]);
    expect(rd("ui/screens-learning.jsx")).toContain("fontSize: tsize(19.5, 21.5), lineHeight: 1.36,");
    expect(rd("ui/content-editor.jsx")).toMatch(/labelStyle\(tsize\(13, 13\.5\)\)/);   // dark ? 13 : 13.5 — ветки поменялись (v240: tsize(обычный, крупный))
    expect(rd("ui/mastery-card.jsx")).toContain("export const msSmall = (a11y, px) => (bigText() ? Math.max(13, px) : Math.max(12, px));");
    expect(rd("ui/cellar.jsx")).toContain("const small = (px) => (bigText() ? Math.max(13, px) : px);");
    // тема остаётся темой: прозрачность и толщина линий
    expect(rd("ui/tabbar.jsx")).toMatch(/opacity: a11y \? 0\.4 : 0\.3/);
    if (!existsSync("/home/claude/.npm-global/lib/node_modules/typescript")) return;
    const r = spawnSync(process.execPath, ["tools/claude/textsize-split.mjs", ".", "--dry"], { encoding: "utf8" });
    expect(r.stdout).toContain("[проба] размеров переведено на bigText(): 0, файлов: 0");
  });
  it("CSS: правила крупного текста — под html.sa-big; цвета светлой темы — под html.sa-light, как были", () => {
    const css = rd("ui/table-css.js") + rd("ui/table-css-lesson.js") + rd("ui/mastery.jsx") + rd("ui/report.jsx");
    expect(css).not.toMatch(/html\.sa-light[^{]*\{[^}]*font-size/);
    expect((css.match(/html\.sa-big[^{]*\{[^}]*font-size/g) || []).length).toBe(31);
    expect(css).toContain("html.sa-light .tbm-act-s{opacity:.9}html.sa-big .tbm-act-s{font-size:13px}");
    expect(css).toContain("html.sa-big .ms-hero-t{font-size:clamp(19px,5.9vw,22px)}");
  });
  it("имя bigText нигде не перекрыто своим", () => {
    const bad = [];
    for (const f of SRC()) {
      if (f === "lib/textsize.js") continue;
      rd(f).split("\n").forEach((ln, i) => { if (!/^import /.test(ln) && /\b(const|let|var|function)\s+bigText\b|[(,{]\s*bigText\s*(=|[,)}](?!\s*from))/.test(ln)) bad.push(f + ":" + (i + 1)); });
    }
    expect(bad).toEqual([]);
  });
});

describe("v237 · кисть «Внешний вид» в верхней строке и настройки", () => {
  it("кисть рядом с поиском, «Для чтения» на месте (только тема); значок — широкая кисть для стен", () => {
    const app = rd("App.jsx");
    // v238 (Доп. 564): у кисти id для подсказки, нажатие отмечает подсказку «видел»
    // v244 (Доп. 570): после долгого нажатия (свои стили по кругу) обычное нажатие не срабатывает
    expect(app).toContain('<button className="sa-btn sa-hit" id="sa-top-brush" data-top-brush data-lens="disc" aria-label="Внешний вид: цвет, тема, размер текста, вид" onClick={() => { if (brushHold.current.fired) { brushHold.current.fired = false; return; } vibrate("light"); markHintSeen("top_brush"); navigate("appearance"); }}');
    expect(app).toContain('{UI_SVG.brush(a11y ? pcolor("#6B4E1A") : pcolor("#D2A85A"), 16)}');
    // там же, где поиск (не в тесте, экзамене, у кандидата, на поиске), и не на самом «Внешнем виде»
    expect(app).toContain('{profile && !["search", "exam", "certificate", "candidate", "appearance"].includes(screen) && !(screen === "lesson" && activeLesson && activeLesson.type === "quiz") ? (\n              <button className="sa-btn sa-hit" id="sa-top-brush" data-top-brush');
    expect(app).toContain('aria-label={a11y ? "Тёмная тема" : "Для чтения: светлая тема"}');
    expect(app).not.toMatch(/QuickLook|__brush/);
    const ic = rd("ui/icons.jsx");
    expect(ic).toContain('<g transform="translate(12 12) rotate(-40) scale(.92) translate(-12 -11.2)">');
    expect(ic).toContain('<rect x="7.1" y="8.5" width="9.8" height="3.2" rx="0.9" />');
    expect(rd("ui/home-look.jsx")).toContain("html.sa-lens [data-top-brush][data-lens]{width:28px!important;height:28px!important;border-radius:50%!important}");
  });
  it("App: тема и размер — отдельно (themeOf), смена размера перерисовывает экран; демо хранит размер", () => {
    const app = rd("App.jsx");
    expect(app).toContain("const T0 = themeOf(a11y, big, tlev === 2);");   // v240: и очень крупный
    expect(app).toContain("const [big, setBig] = useState(() => bigText());");
    expect(app).toContain('(a11y ? "|r" : "|d") + (big ? "+" : "")');
    expect(app).toContain("<AppearanceScreen T={T} a11y={a11y} look={look} big={big} themeAuto={themeAuto} onA11y={setA11y} onBig={setTextSize}");   // v239: и «Авто»
    expect(rd("tools/claude/demo-app/boot.js")).toContain('keep.add("sa_text");');
  });
  it("«Аккаунт»: «Для чтения» — светлый фон, «Крупный текст» — отдельной строкой", () => {
    const team = rd("ui/screens-team.jsx");
    expect(team).toContain('row("theme", "Для чтения", "светлый фон, удобно читать днём"');
    // v242 (Доп. 568): то же, но плавно (smoothly) и с якорем на строке
    expect(team).toContain('row("big", "Крупный текст", "буквы крупнее в тёмной и в светлой теме", big, () => { vibrate("light"); smoothly(() => setTextSize(!big), \'[data-set="big"]\'); })');
  });
  it("«Внешний вид»: «Тема и текст» — два переключателя, выбранное отмечено", async () => {
    const { AppearanceScreen } = await import("../ui/appearance.jsx");
    const T = { screen: {}, lessHead: {}, backBtn2: {}, lessHeadTitle: {}, modCard: {}, modTitle: { color: "#EFE4C8" }, modSub: { color: "#9C8760" }, modArrow: {}, para: {} };
    const html = R(h(AppearanceScreen, { T, a11y: false, big: true, look: "lens", onA11y: () => {}, onBig: () => {}, onBack: () => {} }));
    expect(html).toContain('data-appear="text"');   // v250 (Доп. 576): карточка без заголовка — сразу под примеркой: «Тема» и «Текст»
    expect(html).toMatch(/data-ql="Тема:dark" style="[^"]*"|role="radio" aria-checked="true" data-ql="Тема:dark"/);
    expect(html).toContain('aria-checked="true" data-ql="Размер текста:big"');
    expect(html).toContain('aria-checked="false" data-ql="Размер текста:normal"');
    const none = R(h(AppearanceScreen, { T, a11y: false, look: "lens", onBack: () => {} }));
    expect(none).not.toContain('data-appear="text"');
  });
});
