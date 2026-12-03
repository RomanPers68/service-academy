// tools/claude/textsize-split.mjs — v237 (Доп. 563): размеры, что зависели от темы, — теперь от размера текста.
// node tools/claude/textsize-split.mjs <корень> [--dry] — без --dry правит файлы на месте и печатает сводку.
// Что меняет: тернарник по теме, у которого обе ветки — размеры (числа или "13px"), в размерном месте:
//   a11y ? 15 : 13, T.a11y ? 15 : 13, light ? 15 : 13   → bigText() ? 15 : 13
//   dark ? 12.5 : 13, !a11y ? 12.5 : 13                  → bigText() ? 13 : 12.5   (dark — это !a11y: ветки меняются)
// Размерные места: fontSize, lineHeight, letterSpacing, labelStyle(…), и высоты под крупный текст из списка LAYOUT
// (заготовки загрузки, фото блюда и вина). Прозрачность, толщина линий, цвета и рисунки темы — остаются от темы.
// Повторный запуск ничего не меняет: условие bigText() уже не тема.
import { createRequire } from "node:module";
import { readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, dirname } from "node:path";
const require = createRequire(import.meta.url);
const ts = require("/home/claude/.npm-global/lib/node_modules/typescript");
const ROOT = process.argv[2] || ".";
const DRY = process.argv.includes("--dry");

const POS = /^(a11y|T\.a11y|light|T\.lessNumColor)$/;   // правда — светлая тема (T.lessNumColor есть только у светлых стилей)
const NEG = /^(dark|!a11y|!T\.a11y)$/;                    // правда — тёмная
const SIZE_KEYS = /^(fontSize|lineHeight|letterSpacing|labelStyle)$/;
// высоты, которые в «Для чтения» росли вместе с текстом (файл → имена свойств)
const LAYOUT = { "App.jsx": ["up"], "ui/skeleton.jsx": ["height"], "ui/menu-deck.jsx": ["h"], "ui/wine-train.jsx": ["maxHeight"] };
const SKIP = new Set(["lib/textsize.js", "lib/palette.js"]);

const sizeLit = (x) => ts.isNumericLiteral(x) || (ts.isPrefixUnaryExpression(x) && ts.isNumericLiteral(x.operand))
  || ((ts.isStringLiteral(x) || ts.isNoSubstitutionTemplateLiteral(x)) && /^\s*-?[\d.]+(px|em|rem)\s*$/.test(x.text));
function keyOf(n, sf) {
  for (let p = n.parent, k = 0; p && k < 5; p = p.parent, k++) {
    if (ts.isPropertyAssignment(p) && p.name) return p.name.getText(sf);
    if (ts.isJsxAttribute(p)) return p.name.getText(sf);
    if (ts.isCallExpression(p)) return p.expression.getText(sf);
    if (ts.isVariableDeclaration(p)) return p.name.getText(sf);
    if (ts.isTemplateSpan(p) || ts.isTemplateExpression(p)) return "tpl";
  }
  return "";
}

function splitFile(file, rel) {
  const src = readFileSync(file, "utf8");
  const sf = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true, file.endsWith(".jsx") ? ts.ScriptKind.JSX : ts.ScriptKind.JS);
  const edits = [];
  const visit = (n) => {
    if (ts.isConditionalExpression(n) && sizeLit(n.whenTrue) && sizeLit(n.whenFalse)) {
      const c = n.condition.getText(sf).replace(/\s+/g, "");
      const pos = POS.test(c), neg = NEG.test(c);
      if (pos || neg) {
        const key = keyOf(n, sf);
        const layout = (LAYOUT[rel] || []).includes(key);
        if (SIZE_KEYS.test(key) || layout) {
          const a = n.whenTrue.getText(sf), b = n.whenFalse.getText(sf);
          edits.push({ at: n.getStart(sf), end: n.getEnd(), rep: pos ? `bigText() ? ${a} : ${b}` : `bigText() ? ${b} : ${a}` });
          return;
        }
      }
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
  if (!edits.length) return 0;
  let out = src;
  edits.sort((x, y) => y.at - x.at);
  for (const e of edits) out = out.slice(0, e.at) + e.rep + out.slice(e.end);
  if (!/import \{[^}]*\bbigText\b[^}]*\} from "[^"]*textsize(\.js)?";/.test(out)) {
    let r = relative(dirname(file), join(ROOT, "lib/textsize.js")).replace(/\\/g, "/");
    if (!r.startsWith(".")) r = "./" + r;
    const line = 'import { bigText } from "' + r + '";   // v237 (Доп. 563): размер текста — отдельно от темы (lib/textsize.js)\n';
    const at = Math.max(0, out.search(/^import /m));
    out = out.slice(0, at) + line + out.slice(at);
  }
  if (!DRY) writeFileSync(file, out);
  return edits.length;
}

const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const files = [...walk(join(ROOT, "ui")), ...walk(join(ROOT, "lib")), join(ROOT, "App.jsx")].filter((f) => /\.(js|jsx)$/.test(f));
let total = 0, nf = 0;
for (const f of files) {
  const rel = relative(ROOT, f).replace(/\\/g, "/");
  if (SKIP.has(rel)) continue;
  const n = splitFile(f, rel);
  if (n) { total += n; nf++; if (process.env.SHOW) console.log("  " + rel + ": " + n); }
}
console.log((DRY ? "[проба] " : "") + "размеров переведено на bigText(): " + total + ", файлов: " + nf);
