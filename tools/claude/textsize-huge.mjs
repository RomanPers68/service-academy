// tools/claude/textsize-huge.mjs — v240 (Доп. 566): третий размер текста.
// node tools/claude/textsize-huge.mjs <корень> [--dry]
// Размеры, которые v237 перевёл на крупный текст (bigText() ? 15 : 13), становятся tsize(13, 15): 13 — обычный, 15 —
// крупный, очень крупный считает lib/textsize.js (ещё шаг той же величины). Только пары чисел; остальное (Math.max(…))
// остаётся «крупный или больше». В импорте lib/textsize.js появляется tsize; bigText уходит, если больше не нужен.
// Повторный запуск ничего не меняет.
import { readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = process.argv[2] || ".";
const DRY = process.argv.includes("--dry");
const SKIP = new Set(["lib/textsize.js"]);
const PAIR = /bigText\(\) \? (-?\d+(?:\.\d+)?) : (-?\d+(?:\.\d+)?)/g;

const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const files = [...walk(join(ROOT, "ui")), ...walk(join(ROOT, "lib")), join(ROOT, "App.jsx")]
  .filter((f) => /\.(js|jsx)$/.test(f) && !SKIP.has(relative(ROOT, f).replace(/\\/g, "/")));
let total = 0, nf = 0;
for (const f of files) {
  const src = readFileSync(f, "utf8");
  let n = 0;
  let out = src.replace(PAIR, (m, big, norm) => { n++; return `tsize(${norm}, ${big})`; });
  if (!n) continue;
  // импорт: { bigText } → { bigText, tsize } или { tsize }, если bigText больше не зовут
  const imp = /import \{([^}]*)\} from "((?:\.\.?\/)+lib\/textsize\.js)";/.exec(out);
  if (!imp) throw new Error("нет импорта lib/textsize.js: " + f);
  const names = imp[1].split(",").map((x) => x.trim()).filter(Boolean);
  const body = out.replace(imp[0], "");
  const stillBig = /\bbigText\(\)/.test(body);
  const next = [...new Set([...names.filter((x) => x !== "bigText" || stillBig), "tsize"])];
  out = out.replace(imp[0], `import { ${next.join(", ")} } from "${imp[2]}";`);
  total += n; nf++;
  if (!DRY) writeFileSync(f, out);
}
console.log((DRY ? "[проба] " : "") + "размеров: " + total + ", файлов: " + nf);
