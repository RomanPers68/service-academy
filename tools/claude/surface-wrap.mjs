// tools/claude/surface-wrap.mjs — v250 (Доп. 576): плотные тёмные тёплые фоны — под выбранный фон тёмной темы.
// Владелец (тема «Ночь», чёрный фон): «Вкладка в «Мой прогресс», не меняем тему на выбранную», «Так же как и карточка
// сотрудника», «Ну и уроки тоже остаются в золоте», «Так же «тапни на роль и аналитика полностью», «Ну и попапы с
// подсказками». У этих мест свой плотный коричневый фон прямо в коде — он не знал про графит и чёрный.
// Что делает: в коде интерфейса (App.jsx, ui/) находит свойства background, backgroundColor и backgroundImage, в значении
// которых строка с плотным тёмным тёплым цветом (тёмный, тёплого оттенка, непрозрачность от 0,45), и оборачивает эту
// строку в bsurf(…) из lib/backdrop.js (импорт добавляет сам). bsurf у тёплого фона и в светлой теме возвращает строку как
// есть, у графита и чёрного — тот же тон серым или почти чёрным. Повторный запуск ничего не меняет.
// node tools/claude/surface-wrap.mjs <корень> [--dry]
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.argv[2] || ".";
const DRY = process.argv.includes("--dry");
// печатные листы и рисунки справочника — свои цвета, не экран
// стили (ui/styles.js) — App сам прогоняет их фоны через bsurf при каждой смене фона (так они меняются и без перезапуска)
const SKIP = ["ui/menu-print.jsx", "ui/bar-card-print.jsx", "ui/training-card.jsx", "ui/reference-illustrations.jsx", "ui/styles.js"];
const files = ["App.jsx", ...readdirSync(join(ROOT, "ui")).filter((f) => /\.(jsx|js)$/.test(f)).map((f) => "ui/" + f)].filter((f) => !SKIP.includes(f));

export const TOKEN = /#([0-9a-fA-F]{6})\b|rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)/g;
const hsl = (r, g, b) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let h = 0, s = 0;
  if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; } return { h, s, l }; };
/** Плотный тёмный тёплый: как в lib/backdrop.js (darkWarm). */
export const darkWarm = (r, g, b, a = 1) => { const { h, s, l } = hsl(r, g, b); return a >= 0.45 && l <= 0.3 && l >= 0.02 && h >= 15 && h <= 65 && s >= 0.12; };
const hasDW = (txt) => { let m; TOKEN.lastIndex = 0; while ((m = TOKEN.exec(txt))) { let r, g, b, a = 1;
  if (m[1]) { r = parseInt(m[1].slice(0, 2), 16); g = parseInt(m[1].slice(2, 4), 16); b = parseInt(m[1].slice(4, 6), 16); } else { r = +m[2]; g = +m[3]; b = +m[4]; if (m[5] != null) a = +m[5]; }
  if (darkWarm(r, g, b, a)) return true; } return false; };

/** Разметка кода: где строки, шаблоны и комментарии (чтобы «background:» внутри CSS-строки не путать с ключом объекта). */
function skipStr(s, i) { const q = s[i]; i++; while (i < s.length && s[i] !== q) { if (s[i] === "\\") i++; else if (s[i] === "\n") return i; i++; } return i + 1; }
function skipTpl(s, i) {
  i++;
  while (i < s.length) {
    const c = s[i];
    if (c === "\\") { i += 2; continue; }
    if (c === "`") return i + 1;
    if (c === "$" && s[i + 1] === "{") { i = skipExpr(s, i + 2); continue; }
    i++;
  }
  return i;
}
function skipExpr(s, i) {
  let depth = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === '"' || c === "'") { i = skipStr(s, i); continue; }
    if (c === "`") { i = skipTpl(s, i); continue; }
    if (c === "{") depth++;
    else if (c === "}") { if (depth === 0) return i + 1; depth--; }
    i++;
  }
  return i;
}
function lex(s) {
  const spans = [];   // { a, b, kind: "str" | "tpl" | "com" | "re" }
  let i = 0, prev = "";
  let inTag = false;   // JSX: текст между тегами не разбираем как код (там бывают апострофы)
  while (i < s.length) {
    const c = s[i], n = s[i + 1];
    if (c === "/" && n === "/") { const e = s.indexOf("\n", i); const b = e < 0 ? s.length : e; spans.push({ a: i, b, kind: "com" }); i = b; continue; }
    if (c === "/" && n === "*") { const e = s.indexOf("*/", i + 2); const b = e < 0 ? s.length : e + 2; spans.push({ a: i, b, kind: "com" }); i = b; continue; }
    if (c === '"' || c === "'") { const a = i; i = skipStr(s, i); spans.push({ a, b: i, kind: "str" }); prev = c; continue; }
    if (c === "`") { const a = i; i = skipTpl(s, i); spans.push({ a, b: i, kind: "tpl" }); prev = "`"; continue; }
    if (c === "/" && /[(,=:[!&|?{};]/.test(prev)) {   // регулярное выражение
      const a = i; i++; let cls = false;
      while (i < s.length && (s[i] !== "/" || cls) && s[i] !== "\n") { if (s[i] === "\\") i++; else if (s[i] === "[") cls = true; else if (s[i] === "]") cls = false; i++; }
      i++; while (/[a-z]/.test(s[i] || "")) i++; spans.push({ a, b: i, kind: "re" }); prev = "/"; continue; }
    if (!/\s/.test(c)) prev = c;
    i++;
  }
  return spans;
}

/** Обернуть строки с плотными тёмными тёплыми цветами в значениях background*. */
export function wrapSurfaces(src) {
  const spans = lex(src);
  const inSpan = (pos) => spans.find((sp) => pos >= sp.a && pos < sp.b);
  const KEY = /\b(background|backgroundColor|backgroundImage)\s*:\s*/g;
  const edits = [];   // { a, b } — обернуть [a, b)
  let m;
  while ((m = KEY.exec(src))) {
    if (inSpan(m.index)) continue;   // внутри строки (CSS) или комментария
    // значение: до запятой или закрывающей скобки на нулевой глубине
    let i = m.index + m[0].length, depth = 0;
    const start = i;
    while (i < src.length) {
      const sp = inSpan(i);
      if (sp) { i = sp.b; continue; }
      const c = src[i];
      if (c === "(" || c === "[" || c === "{") depth++;
      else if (c === ")" || c === "]" || c === "}") { if (depth === 0) break; depth--; }
      else if (c === "," && depth === 0) break;
      i++;
    }
    const end = i;
    for (const sp of spans) {
      if (sp.a < start || sp.b > end || (sp.kind !== "str" && sp.kind !== "tpl")) continue;
      let a = sp.a; const b = sp.b;
      const lit = src.slice(a, b);
      if (!hasDW(lit)) continue;
      // тег шаблона (pcss`…`) — обернуть вместе с ним
      const tag = /([A-Za-z_$][\w$]*)$/.exec(src.slice(Math.max(0, a - 40), a));
      if (sp.kind === "tpl" && tag) a -= tag[1].length;
      if (/bsurf\($/.test(src.slice(Math.max(0, a - 6), a)) || /\bsurf\([^)]*$/.test(src.slice(Math.max(0, a - 30), a))) continue;   // уже обёрнуто
      if (!edits.some((e) => a >= e.a && b <= e.b)) edits.push({ a, b });
    }
  }
  edits.sort((x, y) => y.a - x.a);
  let out = src;
  for (const e of edits) out = out.slice(0, e.a) + "bsurf(" + out.slice(e.a, e.b) + ")" + out.slice(e.b);
  return { out, n: edits.length };
}

/** Импорт bsurf: добавить к импорту из backdrop.js или новой строкой после последнего импорта. */
export function addImport(src, file) {
  if (/\bbsurf\b[^\n]*from\s+["'][./]+(lib\/)?backdrop(\.js)?["']/.test(src)) return src;
  const path = file === "App.jsx" ? "./lib/backdrop.js" : "../lib/backdrop.js";
  const re = /import\s*\{([^}]*)\}\s*from\s*["']((?:\.\.?\/)+lib\/backdrop(?:\.js)?)["'];?/;
  const m = re.exec(src);
  if (m) return src.slice(0, m.index) + "import {" + m[1].replace(/\s*$/, "") + ", bsurf }" + " from \"" + m[2] + "\";" + src.slice(m.index + m[0].length);
  // после последнего импорта — с учётом импортов в несколько строк (конец — строка с from "…")
  const lines = src.split("\n");
  let last = -1, open = false;
  lines.forEach((ln, i) => {
    if (/^import\s/.test(ln)) open = true;
    if (open && (/\bfrom\s+["'][^"']+["'];?/.test(ln) || /^import\s+["']/.test(ln))) { last = i; open = false; }
  });
  lines.splice(last + 1, 0, 'import { bsurf } from "' + path + '";   // v250 (Доп. 576): плотный тёплый фон — под графит и чёрный');
  return lines.join("\n");
}

if (import.meta.url === "file://" + process.argv[1]) {
  let total = 0, touched = 0;
  for (const f of files) {
    const p = join(ROOT, f), src = readFileSync(p, "utf8");
    const { out, n } = wrapSurfaces(src);
    if (!n) continue;
    total += n; touched++;
    if (!DRY) writeFileSync(p, addImport(out, f));
    else console.log(n + " " + f);
  }
  console.log((DRY ? "[проба] " : "") + "обёрнуто фонов: " + total + ", файлов: " + touched);
}
