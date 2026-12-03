// tests/_unpc.js — v236 (Доп. 562): исходник без обёрток палитры (lib/palette.js, tools/claude/palette-wrap.mjs).
// Обёртка оставляет исходную запись целой, поэтому её легко снять: pcolor("X") → "X", pcss("…") → "…", pcss`…` → `…`,
// fill={pcolor("X")} → fill="X", ${prgb("#D6B266")} в шаблоне CSS → 214,178,102, строка импорта палитры убирается.
// Для проверок, которые сверяют текст исходника.
const tri = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(",");
export const unpc = (s) => String(s)
  .replace(/^import \{[^}]*\} from "(?:[^"]*\/)?palette(?:\.js)?";[^\n]*\n/m, "")
  .replace(/\$\{prgb\("(#[0-9A-Fa-f]{6})"\)\}/g, (m, h) => tri(h))
  .replace(/=\{(?:pcolor|pcss)\(("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')\)\}/g, "=$1")
  .replace(/\b(?:pcolor|pcss)\(("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')\)/g, "$1")
  .replace(/\bpcss`/g, "`");
