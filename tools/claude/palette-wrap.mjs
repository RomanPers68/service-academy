// tools/claude/palette-wrap.mjs — v236 (Доп. 562): обернуть золотистые цвета интерфейса в pcolor() (lib/palette.js).
// node tools/claude/palette-wrap.mjs <корень> [--dry] — без --dry правит файлы на месте и печатает сводку.
// Что считается золотистым: то, что pcolor() перекрасил бы хоть в одной палитре (OKLCH: насыщенность от 0,055,
// оттенок 69,5–96, lib/palette.js HUE_LO…HUE_HI). Что не трогаем: смысловые цвета — металлы медалей, пламя и воск
// свечи, вино, бутылки, напитки, цвета треков, ролей и инструментов (у каждого свой), предупреждения, шкала
// настроения, рисунки и наборы разных цветов (у каждого человека, стола, серии — свой: золотой в синей палитре
// слился бы с синим соседом). Отбор — по имени объявления, функции, вызова или свойства вокруг цвета, по составу
// массива и по списку файлов. Повторный запуск ничего не меняет: уже обёрнутое внутри pcolor("…") пропускается.
import { createRequire } from "node:module";
import { readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, dirname } from "node:path";
const require = createRequire(import.meta.url);
const ts = require("/home/claude/.npm-global/lib/node_modules/typescript");
const ROOT = process.argv[2] || ".";
const DRY = process.argv.includes("--dry");
const { PALETTES, remapRgb } = await import(join(process.cwd(), ROOT, "lib/palette.js"));
const PROBE = PALETTES.filter((p) => p.hue != null);

// файлы целиком мимо: сам движок, бутылки, цвета треков; печать, PDF и картинки для отправки — в фирменном золоте
// v252: и материалы (lib/materials.js) — мрамор и дерево своих природных цветов, бархат считает тона от акцента сам
// v254: и живые картинки (lib/wall-scenes.js, lib/live-wall.js) — у рассвета, огней и звёзд свои цвета, как у картинки
const SKIP_FILES = new Set(["lib/palette.js", "lib/bottle-art.js", "lib/tracks.js", "lib/materials.js", "lib/wall-scenes.js", "lib/live-wall.js"]);
const SKIP_RE = /(print|pdf|-image)\.(js|jsx)$/;
const isColor = (r, g, b) => PROBE.some((p) => remapRgb(r, g, b, p));
const RE = /#([0-9A-Fa-f]{6})(?:[0-9A-Fa-f]{2})?\b|rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*(?:,\s*[\d.]+\s*)?\)/g;
function colorsIn(text) {
  const out = [];
  RE.lastIndex = 0;
  let m;
  while ((m = RE.exec(text))) {
    let r, g, b;
    if (m[1]) { r = parseInt(m[1].slice(0, 2), 16); g = parseInt(m[1].slice(2, 4), 16); b = parseInt(m[1].slice(4, 6), 16); }
    else { r = +m[2]; g = +m[3]; b = +m[4]; }
    if (r > 255 || g > 255 || b > 255) continue;
    if (isColor(r, g, b)) out.push({ at: m.index, text: m[0] });
  }
  return out;
}

// что это за значение: имена свойств и объявлений до ближайшей функции; и имя этой функции
const isFn = (n) => ts.isFunctionDeclaration(n) || ts.isFunctionExpression(n) || ts.isArrowFunction(n) || ts.isMethodDeclaration(n);
function fnName(fn) {
  if (fn.name && ts.isIdentifier(fn.name)) return fn.name.text;
  const p = fn.parent;
  if (p && (ts.isVariableDeclaration(p) || ts.isPropertyAssignment(p)) && p.name && ts.isIdentifier(p.name)) return p.name.text;
  return "";
}
function context(node) {
  const own = [];
  let fn = "";
  for (let n = node.parent; n; n = n.parent) {
    if (isFn(n)) { fn = fnName(n); break; }
    if ((ts.isVariableDeclaration(n) || ts.isPropertyAssignment(n) || ts.isPropertyDeclaration(n)) && n.name && (ts.isIdentifier(n.name) || ts.isStringLiteral(n.name))) own.push(n.name.text);
  }
  return { own, fn };
}
// имя значения: металл медали, пламя, вино, напиток, цвет трека, роли, инструмента
// и наборы цветов в редакторах: выбранное сохраняется в базу — в палитре сотрудника сохранилось бы чужое
const SEM_OWN = /metal|medal|^med$|tier|bronze|silver|flame|fire|candle|wax|wine|beer|bottle|liq|cocktail|drink|coffee|honey|bread|amber|lemon|orange|tool_color|seal|fruit|food|cheese|meat|sauce|spice|herb|leaf|wood|cork|barrel|juice|whisk|cognac|rum|brandy|syrup|caramel|choco|peel|garn|twist|mood|warn|^tints$|^palette$|shift_colors/i;
// вызов-рисунок: flameIcon("#…"), medalRing(…) — цвет в аргументе смысловой
const SEM_CALL = /flame|candle|medal|metal|wax|seal|bottle|wine|tier|toneOf|swatchOf/i;   // toneOf — уже в палитре образца
// функции-рисунки: свеча, медаль, бутылка, бокал, печать, иллюстрации
// (с заглавной в конце — рисунок: WineGlass, drawGlass, Medal; glass() со строчной — стиль стекла интерфейса, он в палитре)
const SEM_FN_ART = /[a-z](Candle|Flame|Medal|Metal|Wax|Seal|Bottle|Glass|Liquid|Art|Illustration|Emblem|Cork|Barrel)$|^(Candle|Flame|Medal|Bottle|Glass|Liquid|CupArt|WaxSeal|DrawnHeart)$|^(tier|metal|medal|flame|candle|wine|bottle|liquid)/;
const FN_ALLOW = new Set(["LineArt"]);   // линии рисунков в цвет акцента — в палитре
const SEM_FN = { test: (n) => !!n && !FN_ALLOW.has(n) && SEM_FN_ART.test(n) };

function calleeName(call) {
  const e = call.expression;
  if (ts.isIdentifier(e)) return e.text;
  if (ts.isPropertyAccessExpression(e)) return e.name.text;
  return "";
}
// Набор разных цветов: в массиве от трёх цветов (строки-цвета или пары [тёмная, светлая]) из трёх и больше семей
// оттенков. Тогда золотой в нём — один из многих (цвет человека, стола, ступень шкалы), а не цвет приложения.
const FAMILY = (h) => (h < 25 || h >= 345 ? "red" : h < 62 ? "orange" : h < 100 ? "gold" : h < 140 ? "olive" : h < 185 ? "green" : h < 215 ? "teal" : h < 265 ? "blue" : h < 310 ? "purple" : "pink");
const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
function hueOf(text) {
  const m = /#([0-9A-Fa-f]{6})|rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})/.exec(text);
  if (!m) return null;
  const [R, G, B] = m[1] ? [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)) : [+m[2], +m[3], +m[4]];
  const r = lin(R), g = lin(G), b = lin(B);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), mm = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const A = 1.9779984951 * l - 2.428592205 * mm + 0.4505937099 * s, Bb = 0.0259040371 * l + 0.7827717662 * mm - 0.808675766 * s;
  if (Math.hypot(A, Bb) < 0.04) return null;   // серые и кремовые — не семья
  return ((Math.atan2(Bb, A) * 180) / Math.PI + 360) % 360;
}
// То же для объекта: { sparkling, white, rose, orange, red } (оттенки вина), { next, fresh, repeat } (виды выпусков).
// Объект-тема ({ gold, line, ok, warn, … }) — не набор: там золото и есть цвет приложения.
const ROLE_KEY = /^(gold|line|chip|chipBg|text|sub|muted|card|cardLine|faint|ok|okLine|bad|warn|soft|ink|bg|bd|fg|border|edge|hi|lo|rim|glow|accent|acc|dim|title|label|main|ring|track|fill|stroke|shadow|light|dark|paper|page|head|note|err|error|good|danger|info|hint|link|active|sel|selected|done|off|on)$/i;
function categoricalObj(obj, sf) {
  const cols = [];
  let n = 0;
  for (const pr of obj.properties) {
    if (!ts.isPropertyAssignment(pr) || !pr.name) return "";
    const key = ts.isIdentifier(pr.name) || ts.isStringLiteral(pr.name) ? pr.name.text : "";
    let v = pr.initializer;
    if (ts.isCallExpression(v) && /^(pcolor|pcss)$/.test(v.expression.getText(sf)) && v.arguments[0]) v = v.arguments[0];
    const one = (x) => ts.isStringLiteral(x) && /^(#[0-9A-Fa-f]{6}([0-9A-Fa-f]{2})?|rgba?\([^)]*\))$/.test(x.text.trim());
    const un = (x) => (ts.isCallExpression(x) && /^(pcolor|pcss)$/.test(x.expression.getText(sf)) && x.arguments[0] ? x.arguments[0] : x);
    let got = [];
    if (one(v)) got = [v.text.trim()];
    else if (ts.isArrayLiteralExpression(v) && v.elements.length && v.elements.every((x) => one(un(x)))) got = v.elements.map((x) => un(x).text.trim());
    if (!got.length) continue;
    if (ROLE_KEY.test(key)) return "";
    n++; cols.push(...got);
  }
  if (n < 3) return "";
  const fam = new Set(cols.map(hueOf).filter((h) => h != null).map(FAMILY));
  return fam.size >= 3 && fam.has("gold") ? cols.join(" ") : "";
}
function categorical(arr, sf) {
  const cols = [];
  const take = (el) => {
    if (ts.isCallExpression(el) && /^(pcolor|pcss)$/.test(el.expression.getText(sf)) && el.arguments[0] && ts.isStringLiteral(el.arguments[0])) el = el.arguments[0];
    if (ts.isStringLiteral(el) && /^(#[0-9A-Fa-f]{6}([0-9A-Fa-f]{2})?|rgba?\([^)]*\))$/.test(el.text.trim())) { cols.push(el.text.trim()); return true; }
    if (ts.isArrayLiteralExpression(el) && el.elements.length && el.elements.every((x) => take(x))) return true;
    return false;
  };
  const items = arr.elements.filter((el) => take(el)).length;
  if (items < 3) return "";
  const fam = new Set(cols.map(hueOf).filter((h) => h != null).map(FAMILY));
  return fam.size >= 3 && fam.has("gold") ? cols.join(" ") : "";
}

// Вид обёрток — так, чтобы исходная запись осталась целой (и её легко было вернуть: tests/_unpc.js):
//   "X" (строка — ровно цвет)          → pcolor("X")
//   "1px solid X" (цвет внутри строки)  → pcss("1px solid X")      (pcss меняет цвета внутри строки)
//   `… X …` (шаблон)                    → pcss`… X …`             (тег: только текст шаблона, вставки ${} не трогает)
//   fill="X" (атрибут JSX)              → fill={pcolor("X")} / {pcss("…")}
function wrapFile(file) {
  const src = readFileSync(file, "utf8");
  const kind = file.endsWith(".jsx") ? ts.ScriptKind.JSX : ts.ScriptKind.JS;
  const sf = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true, kind);
  const edits = [], skipped = [];
  let usesPc = false, usesPcs = false;
  const tplHas = (node) => {
    // все части шаблона: есть ли золотистые цвета в тексте
    if (ts.isNoSubstitutionTemplateLiteral(node)) return colorsIn(src.slice(node.getStart(sf), node.getEnd()));
    const parts = [node.head, ...node.templateSpans.map((sp) => sp.literal)];
    return parts.flatMap((pt) => colorsIn(src.slice(pt.getStart(sf), pt.getEnd())));
  };
  const semOf = (node) => {
    const cx = context(node);
    const call = node.parent && ts.isCallExpression(node.parent) && node.parent.arguments.includes(node) ? calleeName(node.parent) : "";
    return cx.own.find((x) => SEM_OWN.test(x)) || (SEM_FN.test(cx.fn) ? cx.fn + "()" : "") || (call && SEM_CALL.test(call) ? call + "(…)" : "");
  };
  const visit = (node) => {
    // набор разных цветов (людей, столов, серий, шкала): не трогаем целиком
    if (ts.isArrayLiteralExpression(node)) {
      const cat = categorical(node, sf);
      if (cat) { skipped.push("набор цветов: " + cat); return; }
    }
    if (ts.isObjectLiteralExpression(node)) {
      const cat = categoricalObj(node, sf);
      if (cat) { skipped.push("набор цветов: " + cat); return; }
    }
    // шаблоны целиком (с подстановками и без)
    if ((ts.isNoSubstitutionTemplateLiteral(node) || ts.isTemplateExpression(node)) && !(node.parent && ts.isTaggedTemplateExpression(node.parent))) {
      const found = tplHas(node);
      if (found.length) {
        const sem = semOf(node);
        if (sem) skipped.push(sem + ": " + found.map((f) => f.text).join(" "));
        else { edits.push({ at: node.getStart(sf), end: node.getStart(sf), rep: "pcss" }); usesPcs = true; }
      }
      // подстановки внутри шаблона тоже обходим: там могут быть свои строки с цветами
      if (ts.isTemplateExpression(node)) node.templateSpans.forEach((sp) => visit(sp.expression));
      return;
    }
    if (ts.isStringLiteral(node)) {
      const p = node.parent;
      const skipCtx = p && (ts.isImportDeclaration(p) || ts.isExportDeclaration(p) || ts.isExternalModuleReference(p) || (ts.isPropertyAssignment(p) && p.name === node) || ts.isLiteralTypeNode(p) || ts.isCaseClause(p) || (ts.isCallExpression(p) && /^(pcolor|pcss|prgb|bsurf)$/.test(p.expression.getText(sf))));   // v250: bsurf — внутри pcss(bsurf("…")), см. tools/claude/surface-wrap.mjs
      const found = colorsIn(node.text);
      if (found.length && !skipCtx) {
        const sem = semOf(node);
        if (sem) skipped.push(sem + ": " + found.map((f) => f.text).join(" "));
        else {
          const raw = src.slice(node.getStart(sf), node.getEnd());
          const exact = found.length === 1 && found[0].text === node.text;
          const fn = exact ? "pcolor" : "pcss";
          if (exact) usesPc = true; else usesPcs = true;
          const inJsx = p && ts.isJsxAttribute(p);
          edits.push({ at: node.getStart(sf), end: node.getEnd(), rep: (inJsx ? "{" : "") + fn + "(" + raw + ")" + (inJsx ? "}" : ""), n: found.length });
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  if (!edits.length) return { n: 0, skipped };
  let out = src, n = 0;
  edits.sort((a, b) => b.at - a.at);
  for (const e of edits) { out = out.slice(0, e.at) + e.rep + out.slice(e.end); n += e.n || 1; }
  const names = [usesPc ? "pcolor" : null, usesPcs ? "pcss" : null].filter(Boolean);
  const have = /import \{([^}]*)\} from "(?:[^"]*\/)?palette(?:\.js)?";[^\n]*\n/.exec(out);
  if (have) {
    const cur = have[1].split(",").map((x) => x.trim()).filter(Boolean);
    const all = [...new Set([...cur, ...names])];
    if (all.length !== cur.length) out = out.replace(have[0], have[0].replace("{" + have[1] + "}", "{ " + all.join(", ") + " }"));
  } else {
    // с расширением: файлы lib/ e2e-наборы и демо-сервер грузят в Node напрямую, а Node без расширения не находит модуль
    let rel = relative(dirname(file), join(ROOT, "lib/palette.js")).replace(/\\/g, "/");
    if (!rel.startsWith(".")) rel = "./" + rel;
    const line = "import { " + names.join(", ") + ' } from "' + rel + '";   // v236 (Доп. 562): цвета в палитре сотрудника (lib/palette.js)\n';
    const firstImport = out.search(/^import /m);
    const at = firstImport >= 0 ? firstImport : 0;
    out = out.slice(0, at) + line + out.slice(at);
  }
  if (!DRY) writeFileSync(file, out);
  return { n, skipped };
}

const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const files = [...walk(join(ROOT, "ui")), ...walk(join(ROOT, "lib")), join(ROOT, "App.jsx")].filter((f) => /\.(js|jsx)$/.test(f) && !SKIP_FILES.has(relative(ROOT, f).replace(/\\/g, "/")) && !SKIP_RE.test(f));
let total = 0, nf = 0;
const skippedAll = [];
for (const f of files) {
  const { n, skipped } = wrapFile(f);
  if (n) { total += n; nf++; }
  for (const s of skipped) skippedAll.push(relative(ROOT, f) + " · " + s);
}
console.log((DRY ? "[проба] " : "") + "обёрнуто цветов: " + total + ", файлов: " + nf);
console.log("смысловые, не тронуты: " + skippedAll.length);
if (process.env.SHOW_SKIPPED) for (const s of skippedAll) console.log("  " + s.slice(0, 160));
