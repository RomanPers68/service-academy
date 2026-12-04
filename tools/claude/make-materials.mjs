// tools/claude/make-materials.mjs — v252 (Доп. 578): фактуры «Мрамора» и «Дерева» (public/assets/materials/*.webp).
// Рисуем шумом SVG (feTurbulence) в Chromium один раз и сохраняем картинкой: живой фильтр SVG на каждой карточке
// телефон считал бы заново для каждого размера (сотни миллисекунд на карточку), а картинку он декодирует один раз.
// Запуск: node tools/claude/make-materials.mjs .  → PNG во временной папке, затем WebP (python3 + Pillow, качество 80).
// Имя файла с номером (-1): сервис-воркер держит /assets/* как неизменные; новая фактура — новый номер.
import { createRequire } from "node:module";
import { writeFileSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join, resolve } from "node:path";
const ROOT = resolve(process.argv[2] || ".");
const require = createRequire(join(ROOT, "package.json"));
const { chromium } = require("playwright");

const svgMarble = (w, h, base, vein, va, cloud, ca, seed) => `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'>
<filter id='v' x='0' y='0' width='100%' height='100%'><feTurbulence type='turbulence' baseFrequency='${(0.0032 * 640 / w).toFixed(5)} ${(0.0105 * 420 / h).toFixed(5)}' numOctaves='5' seed='${seed}'/>
<feColorMatrix type='matrix' values='0 0 0 0 ${vein[0]}  0 0 0 0 ${vein[1]}  0 0 0 0 ${vein[2]}  -1 0 0 0 1'/>
<feComponentTransfer><feFuncA type='table' tableValues='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .04 .18 .55 1'/></feComponentTransfer>
<feComponentTransfer><feFuncA type='linear' slope='${va}'/></feComponentTransfer></filter>
<filter id='w' x='0' y='0' width='100%' height='100%'><feTurbulence type='turbulence' baseFrequency='${(0.006 * 640 / w).toFixed(5)} ${(0.02 * 420 / h).toFixed(5)}' numOctaves='4' seed='${seed + 2}'/>
<feColorMatrix type='matrix' values='0 0 0 0 ${vein[0]}  0 0 0 0 ${vein[1]}  0 0 0 0 ${vein[2]}  -1 0 0 0 1'/>
<feComponentTransfer><feFuncA type='table' tableValues='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .08 .3 .6'/></feComponentTransfer>
<feComponentTransfer><feFuncA type='linear' slope='${(va * 0.6).toFixed(3)}'/></feComponentTransfer></filter>
<filter id='c' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='${(0.01 * 640 / w).toFixed(5)} ${(0.016 * 420 / h).toFixed(5)}' numOctaves='3' seed='${seed + 4}'/>
<feColorMatrix type='matrix' values='0 0 0 0 ${cloud[0]}  0 0 0 0 ${cloud[1]}  0 0 0 0 ${cloud[2]}  ${ca} 0 0 0 0'/></filter>
<rect width='${w}' height='${h}' fill='${base}'/><rect width='${w}' height='${h}' filter='url(#c)'/>
<g transform='rotate(-24 ${w / 2} ${h / 2})'><rect x='${-w * 0.35}' y='${-h * 0.5}' width='${w * 1.7}' height='${h * 2}' filter='url(#v)'/><rect x='${-w * 0.35}' y='${-h * 0.5}' width='${w * 1.7}' height='${h * 2}' filter='url(#w)'/></g></svg>`;

const svgWood = (w, h, base, dark, da, light, la, seed) => `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'>
<filter id='g' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='${(0.0018 * 700 / w).toFixed(5)} ${(0.075 * 300 / h).toFixed(5)}' numOctaves='4' seed='${seed}'/>
<feColorMatrix type='matrix' values='0 0 0 0 ${dark[0]}  0 0 0 0 ${dark[1]}  0 0 0 0 ${dark[2]}  ${da} 0 0 0 ${(-da * 0.42).toFixed(3)}'/></filter>
<filter id='f' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='${(0.004 * 700 / w).toFixed(5)} ${(0.32 * 300 / h).toFixed(5)}' numOctaves='2' seed='${seed + 3}'/>
<feColorMatrix type='matrix' values='0 0 0 0 ${dark[0]}  0 0 0 0 ${dark[1]}  0 0 0 0 ${dark[2]}  ${(da * 0.7).toFixed(3)} 0 0 0 ${(-da * 0.36).toFixed(3)}'/></filter>
<filter id='l' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='${(0.003 * 700 / w).toFixed(5)} ${(0.03 * 300 / h).toFixed(5)}' numOctaves='3' seed='${seed + 7}'/>
<feColorMatrix type='matrix' values='0 0 0 0 ${light[0]}  0 0 0 0 ${light[1]}  0 0 0 0 ${light[2]}  0 ${la} 0 0 ${(-la * 0.45).toFixed(3)}'/></filter>
<rect width='${w}' height='${h}' fill='${base}'/><rect width='${w}' height='${h}' filter='url(#l)'/><rect width='${w}' height='${h}' filter='url(#g)'/><rect width='${w}' height='${h}' filter='url(#f)'/></svg>`;

export const TEXTURES = {
  "marble-dark-1": svgMarble(960, 640, "rgb(23,23,26)", [1, 1, 1], 0.36, [0.62, 0.6, 0.58], 0.07, 7),
  "marble-light-1": svgMarble(960, 640, "rgb(245,243,239)", [0.32, 0.32, 0.36], 0.34, [0.55, 0.52, 0.5], 0.06, 7),
  "wood-dark-1": svgWood(1100, 560, "rgb(59,39,22)", [0.1, 0.055, 0.025], 1.3, [0.78, 0.55, 0.32], 0.55, 5),
  "wood-light-1": svgWood(1100, 560, "rgb(226,203,166)", [0.55, 0.38, 0.2], 0.7, [1, 0.93, 0.8], 0.6, 5),
};

const OUT = join(ROOT, "public/assets/materials"), TMP = "/tmp/sa-materials";
mkdirSync(OUT, { recursive: true }); mkdirSync(TMP, { recursive: true });
const browser = await chromium.launch();
for (const [name, svg] of Object.entries(TEXTURES)) {
  const w = +/width='(\d+)'/.exec(svg)[1], h = +/height='(\d+)'/.exec(svg)[1];
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  await page.setContent(`<html><body style="margin:0">${svg}</body></html>`);
  await page.waitForTimeout(300);
  const png = join(TMP, name + ".png");
  await page.screenshot({ path: png, clip: { x: 0, y: 0, width: w, height: h } });
  await page.close();
  execFileSync("python3", ["-c", "import sys; from PIL import Image; Image.open(sys.argv[1]).convert('RGB').save(sys.argv[2], 'WEBP', quality=88, method=6)", png, join(OUT, name + ".webp")]);
  console.log("готово:", name);
}
await browser.close();
