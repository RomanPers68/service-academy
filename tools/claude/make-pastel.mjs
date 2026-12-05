// tools/claude/make-pastel.mjs — v258 (Доп. 584): картинка «Пастель» — рисунки tools/claude/pastel-art.mjs в WebP.
// node tools/claude/make-pastel.mjs <корень> — пишет public/assets/pastel/pastel-<light|dark>-<sky|ground>-1.webp.
// Небо и низ — с прозрачным фоном (под ними градиент CSS, lib/wallpaper.js), втрое крупнее экрана в 393 точки: чётко и на
// широком телефоне. Фильтры размытия (тени облаков) телефон не считает: картинку он только раскладывает.
// Новая версия рисунка — новый номер в имени (сервис-воркер держит /assets/* как неизменные).
import { createRequire } from "node:module";
import { mkdirSync, rmSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";
import { lightSky, lightGround, darkSky, darkGround } from "./pastel-art.mjs";
import { peaksLightSky, peaksLightGround, peaksDarkSky, peaksDarkGround } from "./peaks-art.mjs";   // v259: «Горы»
import { blotsLightSky, blotsLightGround, blotsDarkSky, blotsDarkGround, blotsLightWave, blotsDarkWave } from "./blot-art.mjs";   // v259: «Кляксы»
import { leavesLightSky, leavesLightGround, leavesDarkSky, leavesDarkGround } from "./leaves-art.mjs";   // v259: «Листья»
const require = createRequire(import.meta.url);
const { chromium } = require("/home/claude/.npm-global/lib/node_modules/playwright");

const ROOT = resolve(process.argv[2] || ".");
const SET = process.argv[3] || "pastel";   // v259: pastel | peaks | blots | leaves
const OUT = join(ROOT, "public/assets/pastel");
export const PASTEL_FILES = { light: { sky: "pastel-light-sky-1.webp", ground: "pastel-light-ground-1.webp" }, dark: { sky: "pastel-dark-sky-1.webp", ground: "pastel-dark-ground-1.webp" } };
export const PEAKS_FILES = { light: { sky: "peaks-light-sky-1.webp", ground: "peaks-light-ground-1.webp" }, dark: { sky: "peaks-dark-sky-1.webp", ground: "peaks-dark-ground-1.webp" } };
export const BLOTS_FILES = { light: { sky: "blots-light-sky-1.webp", ground: "blots-light-ground-1.webp", wave: "blots-light-wave-1.webp" },
  dark: { sky: "blots-dark-sky-1.webp", ground: "blots-dark-ground-1.webp", wave: "blots-dark-wave-1.webp" } };
export const LEAVES_FILES = { light: { sky: "leaves-light-sky-1.webp", ground: "leaves-light-ground-1.webp" }, dark: { sky: "leaves-dark-sky-1.webp", ground: "leaves-dark-ground-1.webp" } };
const FILES = SET === "peaks" ? PEAKS_FILES : SET === "blots" ? BLOTS_FILES : SET === "leaves" ? LEAVES_FILES : PASTEL_FILES;
const JOBS = SET === "peaks"
  ? [["light", "sky", peaksLightSky], ["light", "ground", peaksLightGround], ["dark", "sky", peaksDarkSky], ["dark", "ground", peaksDarkGround]]
  : SET === "leaves"
  ? [["light", "sky", leavesLightSky], ["light", "ground", leavesLightGround], ["dark", "sky", leavesDarkSky], ["dark", "ground", leavesDarkGround]]
  : SET === "blots"
  ? [["light", "sky", blotsLightSky], ["light", "ground", blotsLightGround], ["light", "wave", blotsLightWave], ["dark", "sky", blotsDarkSky], ["dark", "ground", blotsDarkGround], ["dark", "wave", blotsDarkWave]]
  : [["light", "sky", lightSky], ["light", "ground", lightGround], ["dark", "sky", darkSky], ["dark", "ground", darkGround]];
const SCALE = 3;

const tmp = join(tmpdir(), "sa-pastel-" + process.pid);
mkdirSync(tmp, { recursive: true });
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 393, height: 400 }, deviceScaleFactor: SCALE });
for (const [theme, part, fn] of JOBS) {
  const svg = fn();
  const m = /viewBox='0 0 (\d+) (\d+)'/.exec(svg);
  const w = +m[1], h = +m[2];
  await page.setViewportSize({ width: w, height: h });
  await page.setContent("<html><body style='margin:0;background:transparent'><img id='a' style='display:block;width:" + w + "px;height:" + h + "px' src='data:image/svg+xml;base64," +
    Buffer.from(svg).toString("base64") + "'></body></html>");
  await page.waitForFunction(() => document.getElementById("a").complete);
  await page.waitForTimeout(150);
  const png = join(tmp, theme + "-" + part + ".png");
  await page.screenshot({ path: png, omitBackground: true });
  const dst = join(OUT, FILES[theme][part]);
  execFileSync("python3", ["-c", "import sys\nfrom PIL import Image\nim=Image.open(sys.argv[1]).convert('RGBA')\nim.save(sys.argv[2],'WEBP',quality=84,alpha_quality=92,method=6)", png, dst]);
  console.log(FILES[theme][part], w * SCALE + "×" + h * SCALE, Math.round(statSync(dst).size / 1024) + " КБ");
}
await browser.close();
rmSync(tmp, { recursive: true, force: true });
