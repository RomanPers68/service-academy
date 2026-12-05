// lib/wall-scenes.js — живые картинки под стеклом: Камчатка, северное сияние, океан.
// v254 (Доп. 580) — рисунки кодом (SVG). v255 (Доп. 581): владелец — «По поводу живых, задумка хорошая, но нужно сделать
// более красивее😉 А то похоже на нейрослоп, особенно видно по вулканам Камчатки😉». Теперь это посчитанные картинки
// (tools/claude/make-scenes.py → public/assets/scenes/*.webp): рельеф со светом и тенями, снег по ложбинам, дымка,
// отражения в воде, занавес сияния в пространстве, волны океана с лунной дорожкой. По 60–140 КБ, грузятся только у
// выбранной картинки. Следом владелец: «И давай добавим горизонтальную ориентацию. Что бы в горизонте ничего не
// обрезалось и выглядело красиво😉» — у каждой картинки две: квадрат (стоя: телефон видит середину) и широкая 2:1
// (лёжа и на компьютере: всё целиком, по бокам — продолжение пейзажа). Какая — решает экран (SCENE_CSS): переменная
// CSS со своей картинкой под каждую сторону, сцена и чат берут её сами; плитки выбора — всегда квадрат.
// Движение поверх — lib/live-wall.js (места — GEO, в долях картинки). Цвета — свои у картинки (обёртка цветов мимо).

const enc = (s) => s.replace(/\s*\n\s*/g, " ").replace(/%/g, "%25").replace(/#/g, "%23").replace(/</g, "%3C").replace(/>/g, "%3E").replace(/"/g, "'");
/** SVG → url("data:…") для background (мелочи движения: звёзды, блики). */
export const svgUrl = (s) => 'url("data:image/svg+xml,' + enc(s) + '")';
const SVG = (w, h, body, par) => "<svg xmlns='http://www.w3.org/2000/svg' width='" + w + "' height='" + h + "' viewBox='0 0 " + w + " " + h + "'" +
  (par ? " preserveAspectRatio='" + par + "'" : "") + ">" + body + "</svg>";
export const rnd = (seed) => { let s = seed >>> 0; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); };
const memo = new Map();
const once = (k, f) => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k); };
const f1 = (n) => Math.round(n * 10) / 10;

// ── картинки ───────────────────────────────────────────────────────────────────────────────────────────────────────
export const SCENE_IDS = ["kamchatka", "aurora", "ocean"];
export const SCENE_DIR = "/assets/scenes/";
/** Широкая — с отношения сторон 4:3 и шире (лёжа, компьютер); уже — квадрат. */
export const WIDE_FROM = "4/3";
/** Куда прижата картинка (cover): [квадрат, широкая]. Квадрат стоя виден целиком по высоте, на квадратном экране — пояс. */
export const SCENE_POS = { kamchatka: ["50% 42%", "50% 50%"], aurora: ["50% 45%", "50% 50%"], ocean: ["50% 34%", "50% 50%"] };
/** Файл картинки: id, светлая ли, широкая ли. Имена с номером: сервис-воркер держит /assets/* как неизменные. */
export const sceneFile = (id, light, wide) => SCENE_DIR + id + (light ? "-light-" : "-dark-") + (wide ? "w1" : "1") + ".webp";
/** Слой сияния с прозрачностью — для движения поверх (lib/live-wall.js). */
export const glowFile = (light, wide) => SCENE_DIR + "aurora-glow-" + (light ? "light-" : "dark-") + (wide ? "w1" : "1") + ".webp";
const layer = (id, light, wide) => 'url("' + sceneFile(id, light, wide) + '") ' + SCENE_POS[id][wide ? 1 : 0] + "/cover no-repeat";
const varName = (id, light) => "--sa-pic-" + id + (light ? "-l" : "-d");
const vars = (wide) => SCENE_IDS.map((id) => [false, true].map((l) => varName(id, l) + ":" + layer(id, l, wide)).join(";")).join(";");
/** Переменные картинок: стоя — квадрат, лёжа — широкая (вставляет lib/live-wall.js ensureLiveCss вместе с движением). */
export const SCENE_CSS = ":root{" + vars(false) + "}\n@media (min-aspect-ratio:" + WIDE_FROM + "){:root{" + vars(true) + "}}";

/** Цвет верха картинки (Telegram красит под него свою строку, браузер — полосу) и подложка, пока картинка грузится. */
export const SCENE_TOP = {
  dark: { kamchatka: "#05072C", aurora: "#0A0D22", ocean: "#151A2C" },
  light: { kamchatka: "#B2CCE3", aurora: "#B2BEE7", ocean: "#C5CFDE" },
};
export const SCENE_FILL = {
  dark: { kamchatka: ["#05072C", "#3B3066", "#251B42", "#070723"], aurora: ["#0A0D22", "#1B3D51", "#2E536C", "#03090D"], ocean: ["#151A2C", "#1F2C53", "#192138", "#181D29"] },
  light: { kamchatka: ["#B2CCE3", "#D0D9E2", "#A1ADB7", "#8FAEC9"], aurora: ["#B2BEE7", "#CDD5ED", "#B9BDD2", "#A2ACD0"], ocean: ["#C5CFDE", "#E4E3E4", "#92A2B3", "#507392"] },
};
const fillOf = (id, light) => "linear-gradient(180deg," + SCENE_FILL[light ? "light" : "dark"][id].map((c, i, a) => c + " " + Math.round((i / (a.length - 1)) * 100) + "%").join(",") + ")";

/** Слои картинки (по порядку: верхний первый) или null, если такой картинки здесь нет. k < 1 — плитка или примерка:
 *  там всегда квадрат (плитка стоячая); k = 1 — сцена во весь экран: картинку по стороне экрана выбирает CSS. */
export function sceneLayers(id, light, k = 1) {
  if (!SCENE_IDS.includes(id)) return null;
  const l = !!light;
  return [k < 1 ? layer(id, l, false) : "var(" + varName(id, l) + "," + layer(id, l, false) + ")", fillOf(id, l)];
}

/** Где что на картинке (доли картинки: x — от левого края, y — от верха) — по ним встаёт движение. sq — квадрат,
 *  wd — широкая. Значения печатает tools/claude/make-scenes.py. */
export const GEO = {
  kamchatka: { sq: { crater: [0.6168, 0.2961], shore: 0.5691 }, wd: { crater: [0.5759, 0.235], shore: 0.5898 } },
  aurora: { sq: { shore: 0.622 }, wd: { shore: 0.622 } },
  ocean: {
    sq: { horizon: 0.46, moon: [0.6201, 0.195], sun: [0.6201, 0.3] },
    wd: { horizon: 0.47, moon: [0.575, 0.1388], sun: [0.575, 0.27] },
  },
};
/** Позиция по вертикали (доля) для рамки движения: та же, что у картинки. */
export const posFrac = (id, wide) => Number(SCENE_POS[id][wide ? 1 : 0].split(" ")[1].replace("%", "")) / 100;

// ── мелочи для движения: звёзды плиткой, блики ─────────────────────────────────────────────────────────────────────
/** Плитка звёзд (360 × 260); seed — свой рисунок у каждой плитки (у мерцающих слоёв — свои). */
export function starsSvg(seed, n = 26, bright = 1) {
  return once("st" + seed + n + bright, () => {
    const r = rnd(seed); let b = "";
    for (let i = 0; i < n; i++) {
      const x = f1(r() * 360), y = f1(r() * 260), rad = (0.45 + r() * r() * 1.05).toFixed(2), a = Math.min(1, (0.35 + r() * 0.6) * bright).toFixed(2);
      const c = r() < 0.2 ? "#FFE6C4" : r() < 0.5 ? "#DCE6FF" : "#FFFFFF";
      b += "<circle cx='" + x + "' cy='" + y + "' r='" + rad + "' fill='" + c + "' fill-opacity='" + a + "'/>";
      if (rad > 1.2) b += "<circle cx='" + x + "' cy='" + y + "' r='" + (rad * 3.2).toFixed(1) + "' fill='" + c + "' fill-opacity='" + (a * 0.12).toFixed(3) + "'/>";
    }
    return SVG(360, 260, b);
  });
}
export const starsLayer = (seed, k, n, bright) => { const s = Math.max(0.5, k); return svgUrl(starsSvg(seed, n, bright)) + " 0 0/" + Math.round(360 * s) + "px " + Math.round(260 * s) + "px repeat"; };

/** Дорожка на воде (200 × 600, тянется на свою полосу): блики уже к горизонту, шире и крупнее к нам, к нам гаснут. */
export function glitterSvg(light, seed = 1, n = 120) {
  return once("gl" + light + seed + n, () => {
    const r = rnd(seed), col = light ? "255,250,236" : "255,244,214"; let b = "";
    for (let i = 0; i < n; i++) {
      const t = Math.pow(r(), 1.25), y = f1(4 + t * 590), spread = 8 + 80 * t, x = f1(100 + (r() - 0.5) * 2 * spread * (0.4 + 0.6 * r()));
      const w = f1(3 + 13 * t * (0.4 + r())), hh = f1(0.7 + 1.1 * t), a = ((light ? 0.9 : 0.55) * Math.pow(1 - t, 1.6) * (0.5 + 0.5 * r())).toFixed(2);
      b += "<ellipse cx='" + x + "' cy='" + y + "' rx='" + w + "' ry='" + hh + "' fill='rgb(" + col + ")' fill-opacity='" + a + "'/>";
    }
    return SVG(200, 600, b, "none");
  });
}
/** Блики на воде (300 × 120, плитка вбок): короткие чёрточки — для мерцания бухты. */
export function glintsSvg(light, seed = 1) {
  return once("gn" + light + seed, () => { const r = rnd(seed); let b = "";
    for (let i = 0; i < 12; i++) { const t = r(), x = f1(r() * 290), y = f1(4 + t * t * 112), w = f1(4 + 12 * t), a = (light ? 0.7 : 0.34) * (0.5 + 0.5 * r());
      b += "<rect x='" + x + "' y='" + y + "' width='" + w + "' height='" + f1(0.8 + 1.4 * t) + "' rx='1' fill='" + (light ? "#ffffff" : "#FFD2C2") + "' fill-opacity='" + a.toFixed(2) + "'/>"; }
    return SVG(300, 120, b, "none"); });
}

// ── Зал: огни вечернего зала (v246, lib/wallpaper.js); здесь — чтобы движение (lib/live-wall.js) брало те же места ──
/** Огни зала: [x %, y %, радиус px, цвет, яркость]. */
export const LAMPS = [[12, 9, 30, "246,196,112", 0.42], [31, 15, 18, "255,226,170", 0.5], [58, 7, 40, "236,164,82", 0.3], [83, 13, 24, "250,206,130", 0.45],
  [93, 31, 46, "230,150,70", 0.22], [7, 37, 52, "240,170,90", 0.2], [44, 33, 16, "255,232,180", 0.4], [70, 47, 28, "246,190,104", 0.26],
  [22, 63, 38, "232,156,76", 0.2], [52, 72, 22, "255,220,160", 0.3], [87, 70, 58, "226,140,62", 0.16], [36, 90, 44, "240,176,96", 0.18], [74, 92, 20, "255,226,170", 0.28]];
