// tools/claude/peaks-art.mjs — v259: рисунки картинки «Горы» к стилям «Рассвет» и «Сумерки» (розовая пастель).
// Владелец прислал пример: пудровые горы слоями, ели, озеро, луны («Уж очень понравились подобные стили🥺»).
// Свет: персиковое солнце в лёгких полосках облаков, горы — сиренево-розовые, коралловые и малиновые, у озера синие ели.
// Ночь: большая молочная луна и маленькая персиковая, звёзды, те же горы в сумеречных тонах. Плоско, без контуров, с
// мягкими гранями. Как у «Пастели»: небо сверху экрана, низ снизу, под текстом главной ничего яркого
// (tools/claude/make-pastel.mjs peaks переводит в WebP).
import { Doc, rng, dot, f, cone, sparkle } from "./pastel-art.mjs";

// гора-колокол: подошва x0…x1 на base, вершина (px, py); sharp — острота вершины (0 — купол, 1 — пик)
function hump(x0, x1, px, py, base, sharp = 0.5) {
  const k = 0.12 + (1 - sharp) * 0.3;
  return "M" + f(x0) + " " + f(base) + " C" + f(x0 + (px - x0) * 0.55) + " " + f(base - (base - py) * 0.2) + " " + f(px - (px - x0) * k) + " " + f(py) + " " + f(px) + " " + f(py) +
    " C" + f(px + (x1 - px) * k) + " " + f(py) + " " + f(x1 - (x1 - px) * 0.55) + " " + f(base - (base - py) * 0.2) + " " + f(x1) + " " + f(base) + "Z";
}
// гора: заливка сверху вниз, тень — правый склон (свет слева), по краю тени мягкий переход
function peak(D, x0, x1, px, py, base, c, o = {}) {
  const { sharp = 0.5, shade = null, top = null, rim = null } = o;
  const d = hump(x0, x1, px, py, base, sharp);
  D.add("<path d='" + d + "' fill='" + D.lin([[0, top || c[0]], [1, c[1]]], 0, py, 0, base, "userSpaceOnUse") + "'/>");
  if (shade) {
    const cl = D.clip("<path d='" + d + "'/>");
    const sx = px + (x1 - px) * 0.08, mx = px + (x1 - px) * 0.22;
    const sp = "M" + f(px) + " " + f(py - 2) + " C" + f(sx) + " " + f(py + (base - py) * 0.3) + " " + f(mx) + " " + f(py + (base - py) * 0.62) + " " + f(px + (x1 - px) * 0.3) + " " + f(base + 2) + " L" + f(x1 + 4) + " " + f(base + 2) + " L" + f(x1 + 4) + " " + f(py - 4) + "Z";
    D.add("<path d='" + sp + "' fill='" + D.lin([[0, shade[0]], [1, shade[1]]], 0, py, 0, base, "userSpaceOnUse") + "' clip-path='" + cl + "'/>");
  }
  if (rim) D.add("<path d='" + d + "' fill='none' stroke='" + rim[0] + "' stroke-opacity='" + rim[1] + "' stroke-width='1.2'/>");
}
// облако-полоска: несколько скруглённых полосок друг под другом (как на примере)
function strips(D, x, y, rows, c, o = {}) {
  const { h = 9, gap = 4, shadeC = null } = o;
  rows.forEach(([dx, w], i) => {
    const yy = y + i * (h + gap);
    D.add("<rect x='" + f(x + dx) + "' y='" + f(yy) + "' width='" + f(w) + "' height='" + f(h) + "' rx='" + f(h / 2) + "' fill='" + D.lin([[0, c[0]], [1, c[1]]]) + "'/>");
    if (shadeC) D.add("<rect x='" + f(x + dx + h * 0.4) + "' y='" + f(yy + h * 0.62) + "' width='" + f(w - h * 0.8) + "' height='" + f(h * 0.26) + "' rx='" + f(h * 0.13) + "' fill='" + shadeC + "' fill-opacity='.35'/>");
  });
}
// птица-галочка
const bird = (x, y, s, c, o = 0.7) => "<path d='M" + f(x - s) + " " + f(y - s * 0.35) + " Q" + f(x - s * 0.45) + " " + f(y - s * 0.55) + " " + f(x) + " " + f(y) +
  " Q" + f(x + s * 0.45) + " " + f(y - s * 0.55) + " " + f(x + s) + " " + f(y - s * 0.35) + "' stroke='" + c + "' stroke-opacity='" + o + "' stroke-width='1.3' fill='none' stroke-linecap='round' stroke-linejoin='round'/>";
// озеро: полоса с отражениями
function lake(D, x0, x1, y, h, c, lines, o = {}) {
  const { glint = null } = o;
  D.add("<path d='M" + f(x0) + " " + f(y) + " L" + f(x1) + " " + f(y) + " L" + f(x1) + " " + f(y + h) + " L" + f(x0 + h * 1.4) + " " + f(y + h) + " Q" + f(x0) + " " + f(y + h) + " " + f(x0) + " " + f(y + h * 0.5) + "Z' fill='" +
    D.lin([[0, c[0]], [1, c[1]]]) + "'/>");
  const r = rng(Math.round(x0 * 7 + y));
  for (let i = 0; i < lines.n; i++) {
    const ly = y + h * (0.22 + (i / lines.n) * 0.66), lx = x0 + 20 + r() * (x1 - x0 - 60), lw = 14 + r() * 34;
    D.add("<path d='M" + f(lx) + " " + f(ly) + " L" + f(lx + lw) + " " + f(ly) + "' stroke='" + lines.c + "' stroke-opacity='" + f(0.35 + r() * 0.4) + "' stroke-width='1.4' stroke-linecap='round'/>");
  }
  if (glint) for (let i = 0; i < 4; i++) { const ly = y + 4 + i * (h - 6) / 4, w = glint.w * (1 - i * 0.2);
    D.add("<path d='M" + f(glint.x - w / 2) + " " + f(ly) + " L" + f(glint.x + w / 2) + " " + f(ly) + "' stroke='" + glint.c + "' stroke-opacity='" + f(0.75 - i * 0.14) + "' stroke-width='1.6' stroke-linecap='round'/>"); }
}

// ── свет: «Рассвет» ──
const RL = {
  sunA: "#FFE6DA", sunB: "#F5A896", halo: "#FFF2EC", cloud: ["#FFFFFF", "#FBE5DF"], cloudSh: "#E9A79B", navy: "#343B62",
  back: ["#EDD3D6", "#E2BCC2"], backSh: ["#DDB0B9", "#D3A0AC"],
  coral: ["#F8C3B4", "#F0A08F"], coralSh: ["#EB9282", "#E07E70"],
  rose: ["#E39BA2", "#D27A88"], roseSh: ["#C86C7E", "#B85E73"],
  lake: ["#FFF1ED", "#F7DCD6"], pine: [["#5A6491", "#454E7A"], ["#2E3558", "#262C4C"]], pineLt: [["#7781AA", "#5E6893"], ["#454E78", "#373F66"]],
};
export function peaksLightSky() {
  const D = new Doc(393, 240);
  // солнце — ниже полосы с кнопками наверху (её низ — y ≈ 86): видно целиком
  const sx = 330, sy = 128;
  D.add("<circle cx='" + sx + "' cy='" + sy + "' r='70' fill='" + D.rad([[0, RL.halo, 0.95], [0.55, RL.halo, 0.4], [1, RL.halo, 0]]) + "'/>");
  D.add("<circle cx='" + sx + "' cy='" + sy + "' r='24' fill='" + D.rad([[0, RL.sunA], [0.6, "#FBC9B8"], [1, RL.sunB]], 0.38, 0.34, 0.75) + "'/>");
  // полоски облаков: одна по низу солнца, вторая левее и выше
  strips(D, 280, 138, [[18, 74], [0, 104], [34, 62]], RL.cloud, { h: 9, gap: 4, shadeC: RL.cloudSh });
  strips(D, 238, 98, [[10, 40], [0, 58]], RL.cloud, { h: 7, gap: 3.5, shadeC: RL.cloudSh });
  // птицы и искорки — в свободных местах (слева выше y 140 — шапка «‹ Название»)
  D.add(bird(256, 156, 5, RL.navy, 0.55) + bird(270, 166, 3.6, RL.navy, 0.45) + bird(244, 170, 3, RL.navy, 0.4));
  D.add(sparkle(122, 150, 6, "#EE9483", 0.9) + sparkle(30, 162, 4.5, "#B9A6D0", 0.85) + sparkle(378, 168, 3.8, "#EE9483", 0.85));
  D.add(dot(92, 168, 2.2, "#F2B3A6", 0.8) + dot(60, 146, 1.7, "#B9A6D0", 0.6) + dot(196, 120, 1.6, "#F2B3A6", 0.7));
  return D.svg("xMidYMin meet");
}
// низ: один план на обе темы (y экрана = 492 + y). Свободная полоса над «Треки обучения» — y 113–142: там вершина между
// словами; по краям горы ниже (под словами ничего яркого); справа от цитаты — озеро; над панелью вкладок — верхушки елей.
function ground(P, seed = 0) {
  const D = new Doc(393, 360);
  peak(D, 150, 320, 232, 116, 296, P.back, { sharp: 0.65, shade: P.backSh });
  peak(D, 268, 440, 356, 160, 296, P.back, { sharp: 0.5, shade: P.backSh });
  peak(D, 40, 220, 132, 196, 296, P.back, { sharp: 0.4, shade: P.backSh });
  peak(D, 190, 360, 282, 196, 300, P.coral, { sharp: 0.55, shade: P.coralSh });
  peak(D, 320, 452, 392, 204, 300, P.coral, { sharp: 0.5, shade: P.coralSh });
  lake(D, 180, 403, 262, 24, P.lake, { n: 5, c: P.lakeLine }, { glint: { x: 330, w: 40, c: P.glint } });
  D.add("<path d='M226 360 C258 322 298 300 340 294 C366 290 388 286 404 280 L404 360Z' fill='" + D.lin([[0, P.rose[0]], [1, P.rose[1]]]) + "'/>");
  if (P.roseSh) D.add("<path d='M300 360 C326 330 352 312 404 298 L404 360Z' fill='" + D.lin([[0, P.roseSh[0]], [1, P.roseSh[1]]]) + "' fill-opacity='.55'/>");
  const trees = [[258, 316, 52, 9], [278, 310, 76, 12], [300, 306, 62, 10], [326, 302, 94, 14], [352, 298, 70, 11], [376, 294, 86, 13]];
  trees.forEach(([x, y, h, w], i) => cone(D, x, y, h, w, i % 2 ? P.pineLt[0] : P.pine[0], i % 2 ? P.pineLt[1] : P.pine[1], { trunk: P.trunk, bow: 0.02 }));
  D.add(sparkle(188, 236, 4.4, P.spark[0], 0.85) + dot(176, 250, 1.6, P.spark[0], 0.7) + sparkle(150, 124, 3.4, P.spark[1], 0.7));
  return D.svg("xMidYMax meet");
}
export const peaksLightGround = () => ground({ ...RL, lakeLine: "#FFFFFF", glint: "#FFFFFF", trunk: "#2E3558", spark: ["#EE9483", "#B9A6D0"] });

// ── ночь: «Сумерки» ──
const RD = {
  moonA: "#FFF7EA", moonB: "#EAD3B6", halo: "#C9B8F0", peach: ["#FFD9C6", "#F09C86"], star: "#F3E6D6", cloud: ["#55568E", "#45467A"],
  back: ["#4F4A7E", "#433F6F"], backSh: ["#3E3A68", "#36335E"],
  coral: ["#C98A92", "#A86E7E"], coralSh: ["#94606F", "#835565"],
  rose: ["#6A4F79", "#553F67"], lake: ["#383A6E", "#2E3061"],
  pine: [["#2C2F5C", "#24274F"], ["#191B3A", "#151731"]], pineLt: [["#3A3D6E", "#30335F"], ["#22244A", "#1C1E40"]],
};
export function peaksDarkSky() {
  const D = new Doc(393, 300);
  const r = rng(17);
  // где текст и эмблема: звёзд нет (как у «Пастели»)
  const NO = [[6, 40, 72, 86], [140, 84, 256, 184], [12, 176, 240, 236], [264, 182, 384, 236], [8, 92, 222, 140], [200, 40, 390, 84]];
  for (let i = 0; i < 80; i++) { const y = Math.pow(r(), 1.4) * 290, x = r() * 393; if (Math.hypot(x - 330, y - 136) < 44 || Math.hypot(x - 284, y - 104) < 18) continue;
    if (NO.some(([a, b, c, d]) => x > a && x < c && y > b && y < d)) continue;
    D.add(dot(x, y, 0.5 + r() * r() * 1.3, RD.star, 0.25 + r() * 0.6)); }
  const mx = 330, my = 136;
  D.add("<circle cx='" + mx + "' cy='" + my + "' r='96' fill='" + D.rad([[0, RD.halo, 0.2], [1, RD.halo, 0]]) + "'/>");
  D.add("<circle cx='" + mx + "' cy='" + my + "' r='34' fill='#FFF4E6' fill-opacity='.06'/>");
  D.add("<circle cx='" + mx + "' cy='" + my + "' r='22' fill='" + D.rad([[0, RD.moonA], [0.75, "#F6E5CC"], [1, RD.moonB]], 0.4, 0.36, 0.7) + "'/>");
  D.add(dot(mx - 7, my - 4, 4, "#DCC3A0", 0.3) + dot(mx + 6, my + 7, 3, "#DCC3A0", 0.28) + dot(mx + 8, my - 8, 2, "#DCC3A0", 0.3));
  // маленькая персиковая луна
  D.add("<circle cx='284' cy='104' r='10' fill='" + D.rad([[0, RD.peach[0]], [1, RD.peach[1]]], 0.38, 0.34, 0.75) + "'/>");
  strips(D, 262, 166, [[30, 58], [0, 86]], RD.cloud, { h: 6, gap: 4 });
  D.add(sparkle(118, 152, 5.2, RD.star, 0.9) + sparkle(252, 96, 3.8, "#D8CCF2", 0.85) + sparkle(30, 162, 3.4, "#D8CCF2", 0.7) + sparkle(382, 210, 3.4, RD.star, 0.7));
  return D.svg("xMidYMin meet");
}
export const peaksDarkGround = () => ground({ ...RD, lakeLine: "#8D86C2", glint: "#FFF1DC", trunk: "#151731", spark: [RD.star, "#D8CCF2"] });
// подложки страницы под рисунками (lib/wallpaper.js)
export const PEAKS_FILL = {
  light: "radial-gradient(70% 34% at 84% 12%, rgba(255,242,236,0.9) 0%, rgba(255,242,236,0) 70%), linear-gradient(180deg, #FCEFEB 0%, #F8E2DC 45%, #F2D3CE 100%)",
  dark: "radial-gradient(60% 30% at 84% 14%, rgba(160,146,224,0.16) 0%, rgba(160,146,224,0) 70%), linear-gradient(180deg, #171B36 0%, #1D2144 45%, #252751 100%)",
};

// для показа макетов (не для приложения): горы, полоски облаков, птицы, озеро и цвета
export { peak, strips, bird, lake, RL, RD };
