// lib/wall-scenes.js — v254 (Доп. 580): «Живые картинки» под стеклом: Камчатка, северное сияние, океан.
// Владелец (05.12) из «разнообразия и красоты» выбрал «Живые материалы», «Живые картинки», «Новые цвета»; это второе.
// Обещано: «Картинки под стеклом в медленном движении: Камчатка (сопки и вулкан на рассвете), северное сияние, океан,
// огни зала. Рисую их кодом, без чужих фото. В спокойном режиме они стоят на месте.»
// Здесь — неподвижная картинка (то, что видно в спокойном режиме, в чате и на плитках выбора): небо градиентами, горы,
// сияние и дорожка на воде — рисунками SVG прямо в адресе (data:), ничего не скачивается. Движение поверх —
// lib/live-wall.js; оно только добавляет (пар, облака, мерцание, переливы), картинка цела и без него.
// Размеры — в долях сцены (сцена — весь экран, у плиток — плитка): горы и сияние держат высоту и не тянутся вбок
// (на широком экране по бокам продолжаются холмы, а не растянутый вулкан). Где что лежит — GEO: по нему движение
// встаёт точно на картинку. Чистые функции: их проверяют тесты в Node. Цвета — свои у картинки (обёртка цветов мимо).

const enc = (s) => s.replace(/\s*\n\s*/g, " ").replace(/%/g, "%25").replace(/#/g, "%23").replace(/</g, "%3C").replace(/>/g, "%3E").replace(/"/g, "'");
/** SVG → url("data:…") для background. */
export const svgUrl = (s) => 'url("data:image/svg+xml,' + enc(s) + '")';
const SVG = (w, h, body, par) => "<svg xmlns='http://www.w3.org/2000/svg' width='" + w + "' height='" + h + "' viewBox='0 0 " + w + " " + h + "'" +
  (par ? " preserveAspectRatio='" + par + "'" : "") + ">" + body + "</svg>";
export const rnd = (seed) => { let s = seed >>> 0; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); };
const memo = new Map();
const once = (k, f) => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k); };
const f1 = (n) => Math.round(n * 10) / 10;
/** Верх и высота рисунка в долях сцены → позиция по вертикали для background (проценты — от свободного места). */
export const posY = (top, h) => +((top / (1 - h)) * 100).toFixed(3);

/** Где лежат рисунки (доли сцены): движение (lib/live-wall.js) встаёт по ним. ar — ширина к высоте рисунка. */
export const GEO = {
  kamchatka: { volc: { top: 0.05, h: 0.46, ar: 1000 / 460 }, crater: { x: 0.646, y: 0.343 }, bay: { top: 0.47, h: 0.37 }, foot: { top: 0.385, h: 0.11 } },
  aurora: { sky: { top: 0, h: 0.56, ar: 1000 / 620 }, lake: { top: 0.76, h: 0.1 } },
  ocean: { horizon: 0.44, moon: { x: 70, y: 15 }, path: { left: 0.56, w: 0.28 } },
};

// ── общее: звёзды плиткой ──────────────────────────────────────────────────────────────────────────────────────────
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
// небо: те же цвета дважды — основа и «нижнее небо» поверх звёзд (прозрачное вверху), чтобы звёзды гасли к горизонту
const rgbOf = (hex) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const skyBase = (stops) => "linear-gradient(180deg," + stops.map(([c, p]) => c + " " + p + "%").join(",") + ")";
const skyVeil = (stops, from, to) => "linear-gradient(180deg," + stops.map(([c, p]) => {
  const t = Math.min(1, Math.max(0, (p - from) / (to - from))), a = t * t * (3 - 2 * t);
  return "rgba(" + rgbOf(c).join(",") + "," + a.toFixed(3) + ") " + p + "%"; }).join(",") + ")";

// ── Камчатка: Корякская и Авачинская сопки над Авачинской бухтой, рассвет ─────────────────────────────────────────
const K_DARK = {
  sky: [["#0D1128", 0], ["#151937", 14], ["#262449", 27], ["#40305A", 36], ["#6E4265", 43], ["#A9606C", 49], ["#C9826F", 53], ["#5B4562", 58]],
  // снег приглушён: под стеклом карточек и под текстом шапки яркий снег мешал бы читать
  kor: { rs: "#25243F", rl: "#4D3A57", ss: "#6C6F96", sl: "#B48A9A", sp: "#C49AA2" }, ava: { rs: "#22213C", rl: "#47364F", ss: "#676A8F", sl: "#A98191", sp: "#B9919A" },
  dome: "#3A2830", haze: "#2E2B50", plume: "rgba(230,200,210,", glow: "250,160,124", foot: ["#2B2848", "#1D1B35"], footEdge: "rgba(220,150,150,0.22)",
  bay: ["#4E3D5E", "#3A3355", "#272549"], shine: "236,160,140", near: ["#14132A", "#0B0A19"], lights: true,
};
const K_LIGHT = {
  sky: [["#C6D2EC", 0], ["#CFD6EE", 16], ["#DCD8EE", 28], ["#E8D9EA", 37], ["#F3D9DA", 44], ["#F9DFD2", 50], ["#FAE6D8", 54], ["#E4D9E6", 58]],
  kor: { rs: "#A4A7C8", rl: "#CAAAC2", ss: "#DCDFF1", sl: "#FFF0EE", sp: "#FFF6F0" }, ava: { rs: "#9DA0C2", rl: "#C3A3BA", ss: "#D6D9EE", sl: "#FDEAE8", sp: "#FFF2EE" },
  dome: "#9C8C9A", haze: "#CBCADF", plume: "rgba(255,255,255,", glow: "255,214,186", foot: ["#B7B8D3", "#AAABC9"], footEdge: "rgba(255,240,236,0.45)",
  bay: ["#EBD9E1", "#D5D2E5", "#C5C5DC"], shine: "255,226,206", near: ["#A9ABC8", "#9C9EBE"], lights: false,
};
// снежная шапка: склоны (точки сверху вниз), волнистая граница снега и языки снега по ложбинам (от вершины вниз)
const slopeX = (pts, y) => { for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; if (y <= y1) return x0 + ((y - y0) / (y1 - y0)) * (x1 - x0); } return pts[pts.length - 1][0]; };
function snowCap(left, right, line, seed, n = 7) {
  const r = rnd(seed), xl = slopeX(left, line), xr = slopeX(right, line), [px, py] = left[0];
  let d = "M" + px + " " + py;
  for (const [x, y] of right) { if (y > line) break; d += " L" + f1(x) + " " + f1(y); }
  d += " L" + f1(xr) + " " + line;
  // граница снега: плавная волна с провалами
  const pts = [];
  for (let i = 1; i < n; i++) pts.push([xr - ((xr - xl) * i) / n, line + (r() - 0.35) * 26]);
  let prev = [xr, line];
  for (const q of [...pts, [xl, line]]) { const m = [(prev[0] + q[0]) / 2, (prev[1] + q[1]) / 2 + (r() - 0.5) * 14]; d += " Q" + f1(m[0]) + " " + f1(m[1]) + " " + f1(q[0]) + " " + f1(q[1]); prev = q; }
  for (const [x, y] of [...left].reverse()) { if (y > line) continue; d += " L" + f1(x) + " " + f1(y); }
  return d + " Z";
}
function snowTongues(left, right, line, seed, n, len) {
  const r = rnd(seed), xl = slopeX(left, line), xr = slopeX(right, line), [px, py] = left[0], out = [];
  for (let i = 0; i < n; i++) {
    const x = xl + (xr - xl) * (0.1 + 0.8 * ((i + 0.5 + (r() - 0.5) * 0.7) / n)), y = line - 10, dx = x - px, dy = y - py + 1.4 * Math.abs(x - px), L = Math.hypot(dx, dy);
    const ux = dx / L, uy = dy / L, l = len * (0.35 + r() * r() * 1.1), w = 1.4 + r() * 2.8, ex = x + ux * l, ey = y + uy * l, bend = (r() - 0.5) * 8;
    out.push(["M" + f1(x - uy * w) + " " + f1(y + ux * w) + " Q" + f1(x + ux * l * 0.55 - uy * (w * 0.6 + bend)) + " " + f1(y + uy * l * 0.55 + ux * (w * 0.6 + bend)) + " " + f1(ex) + " " + f1(ey) +
      " Q" + f1(x + ux * l * 0.55 + uy * (w * 0.6 - bend)) + " " + f1(y + uy * l * 0.55 - ux * (w * 0.6 - bend)) + " " + f1(x + uy * w) + " " + f1(y - ux * w) + " Z", (0.55 + r() * 0.4).toFixed(2)]);
  }
  return out;
}
// склоны около 30°: Корякская выходит за края рисунка, Авачинская ниже, шире, с усечённой вершиной
const KOR_L = [[402, 50], [380, 62], [340, 86], [280, 124], [200, 172], [100, 232], [-40, 312]];
const KOR_R = [[402, 50], [424, 62], [466, 88], [524, 124], [590, 164], [660, 206], [740, 250]];
const AVA_L = [[632, 166], [608, 172], [584, 186], [540, 214], [480, 252], [400, 300], [300, 356]];
const AVA_R = [[662, 166], [690, 174], [718, 190], [770, 222], [840, 262], [930, 310], [1040, 362]];
const path = (L, R, bottom) => "M" + L[L.length - 1][0] + " " + bottom + " L" + L[L.length - 1][0] + " " + L[L.length - 1][1] +
  [...L].reverse().slice(1).map(([x, y], i, a) => { const [x0, y0] = i ? a[i - 1] : L[L.length - 1]; return " Q" + f1((x0 + x) / 2) + " " + f1((y0 + y) / 2 + 6) + " " + x + " " + y; }).join("") +
  R.slice(1).map(([x, y], i) => { const [x0, y0] = R[i]; return " Q" + f1((x0 + x) / 2) + " " + f1((y0 + y) / 2 + 6) + " " + x + " " + y; }).join("") + " L" + R[R.length - 1][0] + " " + bottom + " Z";
/** Вулканы (1000 × 460): Корякская — выше и дальше, Авачинская — ближе и шире, с куполом и паром. */
export function volcanoSvg(light) {
  return once("volc" + light, () => {
    const c = light ? K_LIGHT : K_DARK;
    // свет с востока (справа): склон слева в тени, справа розовый; переход мягкий
    const g = (id, x1, x2, a, b, a0 = 1) => "<linearGradient id='" + id + "' gradientUnits='userSpaceOnUse' x1='" + x1 + "' y1='0' x2='" + x2 + "' y2='0'><stop offset='0' stop-color='" + a +
      "' stop-opacity='" + a0 + "'/><stop offset='0.36' stop-color='" + a + "' stop-opacity='" + a0 + "'/><stop offset='0.66' stop-color='" + b + "'/><stop offset='1' stop-color='" + b + "'/></linearGradient>";
    // освещённый склон гаснет книзу (маска): ниже — дымка и тень, без светлой полосы до подножия
    const fade = (id, y1, y2) => "<linearGradient id='" + id + "g' gradientUnits='userSpaceOnUse' x1='0' y1='" + y1 + "' x2='0' y2='" + y2 + "'><stop offset='0' stop-color='#fff'/><stop offset='1' stop-color='#000'/></linearGradient>" +
      "<mask id='" + id + "' maskUnits='userSpaceOnUse' x='-50' y='0' width='1100' height='470'><rect x='-50' y='0' width='1100' height='470' fill='url(#" + id + "g)'/></mask>";
    const defs = "<defs>" + g("kr", 300, 500, c.kor.rs, c.kor.rl, 0) + g("ks", 310, 495, c.kor.ss, c.kor.sl) + g("ar", 548, 748, c.ava.rs, c.ava.rl, 0) + g("as", 552, 742, c.ava.ss, c.ava.sl) +
      fade("km", 90, 330) + fade("am", 180, 380) +
      "<linearGradient id='hz' x1='0' y1='0' x2='0' y2='1'><stop offset='0.4' stop-color='" + c.haze + "' stop-opacity='0'/><stop offset='1' stop-color='" + c.haze + "' stop-opacity='0.92'/></linearGradient>" +
      "<linearGradient id='tp' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='" + c.kor.sp + "' stop-opacity='0.75'/><stop offset='1' stop-color='" + c.kor.sp + "' stop-opacity='0'/></linearGradient>" +
      "<radialGradient id='pk' cx='0.5' cy='0.5' r='0.5'><stop offset='0' stop-color='" + c.kor.sp + "' stop-opacity='0.9'/><stop offset='1' stop-color='" + c.kor.sp + "' stop-opacity='0'/></radialGradient>" +
      "<filter id='bl' x='-30%' y='-60%' width='160%' height='220%'><feGaussianBlur stdDeviation='7'/></filter><filter id='sb' x='-5%' y='-5%' width='110%' height='110%'><feGaussianBlur stdDeviation='1.3'/></filter>" +
      "<filter id='tb' x='-20%' y='-10%' width='140%' height='120%'><feGaussianBlur stdDeviation='2'/></filter></defs>";
    const dome = "M620 167 C624 154 668 152 672 167 C656 170 636 170 620 167 Z";
    const plume = "M646 158 C658 134 696 116 748 106 C796 98 844 104 886 94 C852 114 796 124 742 132 C706 138 670 148 646 158 Z";
    const tongue = (url) => ([d, o]) => "<path d='" + d + "' fill='url(#" + url + ")' opacity='" + (o * 0.7).toFixed(2) + "'/>";
    const tk = snowTongues(KOR_L, KOR_R, 150, 7, 22, 120).map(tongue("ks")).join("");
    const ta = snowTongues(AVA_L, AVA_R, 214, 11, 16, 70).map(tongue("as")).join("");
    return SVG(1000, 460, defs +
      "<ellipse cx='402' cy='56' rx='110' ry='46' fill='url(#pk)' opacity='" + (light ? 0.5 : 0.16) + "'/>" +
      "<path d='" + path(KOR_L, KOR_R, 470) + "' fill='" + c.kor.rs + "'/><path d='" + path(KOR_L, KOR_R, 470) + "' fill='url(#kr)' mask='url(#km)'/><g filter='url(#tb)'>" + tk + "</g><g filter='url(#sb)'><path d='" + snowCap(KOR_L, KOR_R, 150, 7, 9) + "' fill='url(#ks)'/></g>" +
      "<path d='" + snowCap(KOR_L, KOR_R, 100, 3, 5) + "' fill='url(#tp)'/>" +
      "<path d='" + plume + "' fill='" + c.plume + (light ? "0.55)" : "0.22)") + "' filter='url(#bl)'/>" +
      "<path d='" + path(AVA_L, AVA_R, 470) + "' fill='" + c.ava.rs + "'/><path d='" + path(AVA_L, AVA_R, 470) + "' fill='url(#ar)' mask='url(#am)'/><g filter='url(#tb)'>" + ta + "</g><g filter='url(#sb)'><path d='" + snowCap(AVA_L, AVA_R, 214, 13, 8) + "' fill='url(#as)'/></g><path d='" + dome + "' fill='" + c.dome + "'/>" +
      "<rect x='-20' y='170' width='1040' height='300' fill='url(#hz)'/>");
  });
}
// холмы полосой: волна гребня, плитка без шва (начало и конец гребня на одной высоте)
function ridgeLine(seed, w, y0, amp, bumps) {
  const r = rnd(seed), pts = [];
  for (let i = 0; i <= bumps; i++) pts.push([(w * i) / bumps, i === 0 || i === bumps ? y0 : y0 - amp * (0.3 + r() * 0.7) * (i % 2 ? 1 : 0.55)]);
  let d = "M0 " + y0;
  for (let i = 1; i < pts.length; i++) { const [x0, ya] = pts[i - 1], [x1, yb] = pts[i], m = (x0 + x1) / 2; d += " C" + f1(m) + " " + f1(ya) + " " + f1(m) + " " + f1(yb) + " " + f1(x1) + " " + f1(yb); }
  return d;
}
const hills = (d, w, h, fill, defs = "", over = "") => SVG(w, h, defs + "<path d='" + d + " L" + w + " " + h + " L0 " + h + " Z' fill='" + fill + "'/>" + over);
const grad = (id, a, b) => "<defs><linearGradient id='" + id + "' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='" + a + "'/><stop offset='1' stop-color='" + b + "'/></linearGradient></defs>";
export function footSvg(light) {
  return once("foot" + light, () => { const c = light ? K_LIGHT : K_DARK, d = ridgeLine(23, 1200, 120, 70, 9);
    return hills(d, 1200, 200, "url(#fg)", grad("fg", c.foot[0], c.foot[1]), "<path d='" + d + "' stroke='" + c.footEdge + "' stroke-width='1.2' fill='none'/>"); });
}
export function nearSvg(light) {
  return once("near" + light, () => { const c = light ? K_LIGHT : K_DARK, d = ridgeLine(59, 1200, 120, 105, 7);
    let lights = "";
    if (c.lights) { const r = rnd(41); for (let i = 0; i < 46; i++) { const x = f1(r() * 1200), y = f1(118 + r() * r() * 110), rad = (0.8 + r() * 1.1).toFixed(2);
      lights += "<circle cx='" + x + "' cy='" + y + "' r='" + (rad * 3.5).toFixed(1) + "' fill='#FFC98A' fill-opacity='0.12'/><circle cx='" + x + "' cy='" + y + "' r='" + rad + "' fill='#FFE2B0' fill-opacity='" + (0.55 + r() * 0.4).toFixed(2) + "'/>"; } }
    return hills(d, 1200, 300, "url(#ng)", grad("ng", c.near[0], c.near[1]), lights); });
}
/** Рябь на воде бухты (400 × 200, плитка вбок): редкие тонкие линии, чаще к дальнему берегу. */
export function rippleSvg(light) {
  return once("rp" + light, () => { const r = rnd(17); let b = "";
    for (let i = 0; i < 16; i++) { const t = i / 16, y = 3 + 196 * t * t, x0 = r() * 300, len = 40 + r() * 160 * (0.4 + t);
      b += "<path d='M" + f1(x0) + " " + f1(y) + " q" + f1(len / 2) + " " + f1(-1 - 2 * t) + " " + f1(len) + " 0' stroke='" + (light ? "#ffffff" : "#E7B9C2") + "' stroke-opacity='" + (light ? 0.32 : 0.12).toFixed(2) + "' stroke-width='" + f1(0.7 + 1.1 * t) + "' fill='none'/>"; }
    return SVG(400, 200, b, "none"); });
}
function kamchatka(light, k) {
  const c = light ? K_LIGHT : K_DARK, G = GEO.kamchatka, v = G.volc, b = G.bay, ft = G.foot;
  return [
    svgUrl(nearSvg(light)) + " 50% 100%/auto 34% repeat-x",
    "radial-gradient(14% 20% at 79% 12%,rgba(" + c.shine + "," + (light ? 0.42 : 0.3) + "),rgba(" + c.shine + ",0) 100%) 0 " + posY(b.top, b.h) + "%/100% " + b.h * 100 + "% no-repeat",
    "linear-gradient(180deg,rgba(" + c.shine + ",0.5),rgba(" + c.shine + ",0) 100%) 0 " + posY(b.top, 0.004) + "%/100% 0.4% no-repeat",
    svgUrl(rippleSvg(light)) + " 0 " + posY(b.top, b.h * 0.6) + "%/" + Math.round(400 * Math.max(0.4, k)) + "px " + b.h * 60 + "% repeat-x",
    "linear-gradient(180deg," + c.bay[0] + " 0%," + c.bay[1] + " 30%," + c.bay[2] + " 100%) 0 " + posY(b.top, b.h) + "%/100% " + b.h * 100 + "% no-repeat",
    svgUrl(footSvg(light)) + " 50% " + posY(ft.top, ft.h) + "%/auto " + ft.h * 100 + "% repeat-x",
    svgUrl(volcanoSvg(light)) + " 50% " + posY(v.top, v.h) + "%/auto " + v.h * 100 + "% no-repeat",
    "radial-gradient(70% 20% at 80% 47%,rgba(" + c.glow + "," + (light ? 0.5 : 0.42) + "),rgba(" + c.glow + ",0) 70%)",
    ...(light ? [] : [skyVeil(c.sky, 14, 34), starsLayer(5, k, 26, 1)]),
    skyBase(c.sky),
  ];
}

// ── Северное сияние: занавесы лучами над тундрой, озеро с отражением ──────────────────────────────────────────────
const A_DARK = {
  sky: [["#040A15", 0], ["#071224", 24], ["#0A1A2E", 46], ["#0E2337", 62], ["#0A1826", 72]],
  ray: [["#6A50B8", 0, 0], ["#6450B4", 0.3, 0.22], ["#29AE7E", 0.72, 0.48], ["#5ED6A6", 0.93, 0.78], ["#38BE8C", 1, 0]],   // приглушено: лучи под текстом
  glow: "60,220,160", far: ["#0B1626", "#08111D"], near: ["#050B13", "#03070D"], lake: ["#0C1C2B", "#081422"], refl: "70,220,160", trees: "#03060B",
};
const A_LIGHT = {
  sky: [["#D6E1F0", 0], ["#DFE7F3", 24], ["#E8EDF5", 46], ["#EFEFF4", 62], ["#EAECF2", 72]],
  ray: [["#B9A6EC", 0, 0], ["#BCA9EA", 0.3, 0.24], ["#7FD6B6", 0.72, 0.5], ["#9FE8CB", 0.93, 0.75], ["#8EDDBF", 1, 0]],
  glow: "140,220,190", far: ["#D5DDEA", "#CCD5E4"], near: ["#C3CDDD", "#B7C2D5"], lake: ["#DCE5EF", "#D2DCE9"], refl: "130,214,184", trees: "#9AA8BD",
};
/** Занавес сияния (1000 × 620): лучи — полоски с градиентом снизу вверх, нижняя кромка волной. seed — свой рисунок. */
export function curtainSvg(light, seed = 1) {
  return once("cur" + light + seed, () => {
    const c = light ? A_LIGHT : A_DARK, r = rnd(seed);
    const p1 = r() * 6, p2 = r() * 6, p3 = r() * 6;
    // нижняя кромка: лента поднимается вправо и ложится складками (не одной аркой — та читалась бы горой)
    const edge = (x, base) => base - 0.17 * x + 52 * Math.sin(x * 0.0105 + p1) + 22 * Math.sin(x * 0.029 + p2) + 8 * Math.sin(x * 0.063 + p3);
    let rays = "", rays2 = "";
    for (let x = 0; x <= 1000; x += 7) {
      const y = edge(x, 430), patch = 0.55 + 0.45 * Math.sin(x * 0.0083 + p3), hh = (120 + 190 * r()) * (0.45 + 0.55 * patch), o = ((0.3 + 0.7 * r()) * (0.5 + 0.5 * patch)).toFixed(2);
      rays += "<rect x='" + x + "' y='" + f1(y - hh) + "' width='8' height='" + f1(hh + 24) + "' fill='url(#g)' opacity='" + o + "'/>";
      const y2 = edge(x + 330, 330), h2 = 90 + 90 * r();
      rays2 += "<rect x='" + x + "' y='" + f1(y2 - h2) + "' width='8' height='" + f1(h2 + 16) + "' fill='url(#g2)' opacity='" + ((0.2 + 0.45 * r()) * (1 - patch * 0.5)).toFixed(2) + "'/>";
    }
    let line = "M0 " + f1(edge(0, 430));
    for (let x = 20; x <= 1000; x += 20) line += " L" + x + " " + f1(edge(x, 430));
    const stops = (k) => c.ray.map(([col, off, a]) => "<stop offset='" + off + "' stop-color='" + col + "' stop-opacity='" + (a * k).toFixed(3) + "'/>").join("");
    return SVG(1000, 620, "<defs><linearGradient id='g' x1='0' y1='0' x2='0' y2='1'>" + stops(1) + "</linearGradient><linearGradient id='g2' x1='0' y1='0' x2='0' y2='1'>" + stops(0.75) +
      "</linearGradient><filter id='b' x='-5%' y='-10%' width='110%' height='120%'><feGaussianBlur stdDeviation='3 1.5'/></filter><filter id='b2' x='-10%' y='-50%' width='120%' height='200%'><feGaussianBlur stdDeviation='22'/></filter></defs>" +
      "<path d='" + line + "' transform='translate(0 34)' stroke='rgb(" + c.glow + ")' stroke-opacity='" + (light ? 0.16 : 0.2) + "' stroke-width='70' fill='none' filter='url(#b2)'/>" +
      "<path d='" + line + "' stroke='rgb(" + c.glow + ")' stroke-opacity='" + (light ? 0.3 : 0.24) + "' stroke-width='34' fill='none' filter='url(#b2)'/>" +
      "<g filter='url(#b)' opacity='" + (light ? 0.8 : 0.85) + "'>" + rays2 + "</g><g filter='url(#b)'>" + rays + "</g>");
  });
}
function treesRow(seed, w, y0, n, col) {
  const r = rnd(seed); let t = "";
  for (let i = 0; i < n; i++) { const x = r() * w, hh = 14 + r() * 26, ww = hh * 0.36; t += "<path d='M" + f1(x) + " " + f1(y0 - hh) + " L" + f1(x + ww) + " " + f1(y0 + 2) + " L" + f1(x - ww) + " " + f1(y0 + 2) + " Z' fill='" + col + "'/>"; }
  return t;
}
export function tundraSvg(light, far) {
  return once("tun" + light + far, () => { const c = light ? A_LIGHT : A_DARK, col = far ? c.far : c.near;
    const d = far ? ridgeLine(77, 1200, 110, 60, 8) : ridgeLine(91, 1200, 60, 40, 6);
    return hills(d, 1200, far ? 160 : 300, "url(#tg)", grad("tg", col[0], col[1]), far ? "" : treesRow(5, 1200, 64, 34, c.trees)); });
}
function aurora(light, k) {
  const c = light ? A_LIGHT : A_DARK, G = GEO.aurora, s = G.sky, lk = G.lake;
  return [
    svgUrl(tundraSvg(light, false)) + " 50% 100%/auto 22% repeat-x",
    "radial-gradient(30% 60% at 46% 30%,rgba(" + c.refl + "," + (light ? 0.3 : 0.22) + "),rgba(" + c.refl + ",0) 100%) 0 " + posY(lk.top, lk.h) + "%/100% " + lk.h * 100 + "% no-repeat",
    "linear-gradient(180deg," + c.lake[0] + "," + c.lake[1] + ") 0 " + posY(lk.top, lk.h) + "%/100% " + lk.h * 100 + "% no-repeat",
    svgUrl(tundraSvg(light, true)) + " 50% " + posY(0.66, 0.12) + "%/auto 12% repeat-x",
    svgUrl(curtainSvg(light, 1)) + " 50% " + posY(s.top, s.h) + "%/auto " + s.h * 100 + "% no-repeat",
    "radial-gradient(80% 36% at 50% 46%,rgba(" + c.glow + "," + (light ? 0.22 : 0.16) + "),rgba(" + c.glow + ",0) 70%)",
    ...(light ? [] : [skyVeil(c.sky, 40, 66), starsLayer(9, k, 30, 1)]),
    skyBase(c.sky),
  ];
}

// ── Океан: луна (в светлой — утреннее солнце), дорожка на воде, волны ───────────────────────────────────────────
const O_DARK = {
  sky: [["#060E1C", 0], ["#0A172B", 22], ["#122440", 38], ["#1A3050", 44]], sea: ["#16304F", "#0D1F37", "#081424", "#060F1C"],
  disc: ["#F7F0DC", "#E9DDBF"], halo: "220,215,196", haloA: 0.26, path: "255,244,214", wave: "150,182,224", cloud: "16,28,52", horizon: "150,180,220",
};
const O_LIGHT = {
  sky: [["#CBE0EE", 0], ["#D7E8F1", 22], ["#E8EFEF", 38], ["#F3EFE6", 44]], sea: ["#B2D6DE", "#A6CDD7", "#ADD1D9", "#B6D6DC"],
  disc: ["#FFFDF4", "#FFF5DC"], halo: "255,240,206", haloA: 0.55, path: "255,255,255", wave: "255,255,255", cloud: "255,255,255", horizon: "255,250,236",
};
/** Дорожка на воде (200 × 600, тянется на свою полосу): блики уже к горизонту, шире и крупнее к нам. */
export function glitterSvg(light, seed = 1, n = 120) {
  return once("gl" + light + seed + n, () => {
    const c = light ? O_LIGHT : O_DARK, r = rnd(seed); let b = "";
    for (let i = 0; i < n; i++) {
      // дорожка ярче у горизонта и гаснет к нам (ниже — карточки: там блики мешали бы читать)
      const t = Math.pow(r(), 1.25), y = f1(4 + t * 590), spread = 8 + 80 * t, x = f1(100 + (r() - 0.5) * 2 * spread * (0.4 + 0.6 * r()));
      const w = f1(3 + 13 * t * (0.4 + r())), hh = f1(0.7 + 1.1 * t), a = ((light ? 0.9 : 0.55) * Math.pow(1 - t, 1.6) * (0.5 + 0.5 * r())).toFixed(2);
      b += "<ellipse cx='" + x + "' cy='" + y + "' rx='" + w + "' ry='" + hh + "' fill='rgb(" + c.path + ")' fill-opacity='" + a + "'/>";
    }
    return SVG(200, 600, b, "none");
  });
}
/** Волны (400 × 300, плитка вбок): линии чаще у горизонта и реже к нам. */
export function wavesSvg(light, seed = 1) {
  return once("wv" + light + seed, () => {
    const c = light ? O_LIGHT : O_DARK, r = rnd(seed); let b = "";
    for (let i = 0; i < 30; i++) {
      const t = i / 30, y = 4 + 296 * t * t, a = ((light ? 0.2 : 0.08) * (0.6 + 0.4 * r())).toFixed(3), amp = 1 + 5 * t, per = 400 / (2 + Math.floor(r() * 3));
      let d = "M0 " + f1(y);
      for (let x = 20; x <= 400; x += 20) d += " L" + x + " " + f1(y + amp * Math.sin((x / per) * Math.PI * 2 + i));
      b += "<path d='" + d + "' stroke='rgb(" + c.wave + ")' stroke-opacity='" + a + "' stroke-width='" + f1(0.6 + 1.6 * t) + "' fill='none'/>";
    }
    return SVG(400, 300, b, "none");
  });
}
const pctLeft = (x, w) => +((x / (1 - w)) * 100).toFixed(3);
function ocean(light, k) {
  const c = light ? O_LIGHT : O_DARK, G = GEO.ocean, hz = G.horizon, m = G.moon, p = G.path, R = Math.max(3, Math.round(16 * k)), sea = 1 - hz;
  return [
    svgUrl(glitterSvg(light, 1)) + " " + pctLeft(p.left, p.w) + "% 100%/" + p.w * 100 + "% " + sea * 100 + "% no-repeat",
    svgUrl(wavesSvg(light, 1)) + " 0 100%/" + Math.round(400 * Math.max(0.4, k)) + "px " + sea * 100 + "% repeat-x",
    "linear-gradient(180deg,rgba(" + c.horizon + ",0) " + (hz * 100 - 0.6) + "%,rgba(" + c.horizon + "," + (light ? 0.7 : 0.4) + ") " + hz * 100 + "%,rgba(" + c.horizon + ",0) " + (hz * 100 + 1.2) + "%)",
    "linear-gradient(180deg," + c.sea.map((col, i) => col + " " + (i / 3) * 100 + "%").join(",") + ") 0 100%/100% " + sea * 100 + "% no-repeat",
    "radial-gradient(22% 4% at 58% 13%,rgba(" + c.cloud + "," + (light ? 0.55 : 0.75) + "),rgba(" + c.cloud + ",0) 100%)",
    "radial-gradient(18% 3% at 80% 19%,rgba(" + c.cloud + "," + (light ? 0.5 : 0.7) + "),rgba(" + c.cloud + ",0) 100%)",
    "radial-gradient(circle " + R + "px at " + m.x + "% " + m.y + "%," + c.disc[0] + " 0," + c.disc[1] + " " + (R - 1.5) + "px,rgba(" + c.halo + ",0) " + R + "px)",
    "radial-gradient(circle " + Math.round(R * 9) + "px at " + m.x + "% " + m.y + "%,rgba(" + c.halo + "," + c.haloA + "),rgba(" + c.halo + ",0) 100%)",
    ...(light ? [] : [skyVeil(c.sky, 22, 42), starsLayer(13, k, 18, 0.8)]),
    skyBase(c.sky),
  ];
}

// ── Зал: огни вечернего зала (v246, lib/wallpaper.js); здесь — чтобы движение (lib/live-wall.js) брало те же места ──
/** Огни зала: [x %, y %, радиус px, цвет, яркость]. */
export const LAMPS = [[12, 9, 30, "246,196,112", 0.42], [31, 15, 18, "255,226,170", 0.5], [58, 7, 40, "236,164,82", 0.3], [83, 13, 24, "250,206,130", 0.45],
  [93, 31, 46, "230,150,70", 0.22], [7, 37, 52, "240,170,90", 0.2], [44, 33, 16, "255,232,180", 0.4], [70, 47, 28, "246,190,104", 0.26],
  [22, 63, 38, "232,156,76", 0.2], [52, 72, 22, "255,220,160", 0.3], [87, 70, 58, "226,140,62", 0.16], [36, 90, 44, "240,176,96", 0.18], [74, 92, 20, "255,226,170", 0.28]];

/** Блики на воде (300 × 120, плитка вбок): короткие чёрточки — для мерцания бухты. */
export function glintsSvg(light, seed = 1) {
  return once("gn" + light + seed, () => { const r = rnd(seed); let b = "";
    for (let i = 0; i < 12; i++) { const t = r(), x = f1(r() * 290), y = f1(4 + t * t * 112), w = f1(4 + 12 * t), a = (light ? 0.7 : 0.34) * (0.5 + 0.5 * r());
      b += "<rect x='" + x + "' y='" + y + "' width='" + w + "' height='" + f1(0.8 + 1.4 * t) + "' rx='1' fill='" + (light ? "#ffffff" : "#FFD2C2") + "' fill-opacity='" + a.toFixed(2) + "'/>"; }
    return SVG(300, 120, b, "none"); });
}

/** Слои картинки (по порядку: верхний первый) или null, если такой картинки здесь нет. k — масштаб значков и звёзд. */
export function sceneLayers(id, light, k = 1) {
  const kk = Math.round(Math.max(0.2, Math.min(1, k)) * 100) / 100;
  if (id === "kamchatka") return kamchatka(!!light, kk);
  if (id === "aurora") return aurora(!!light, kk);
  if (id === "ocean") return ocean(!!light, kk);
  return null;
}
/** Цвет верха картинки (Telegram красит под него свою строку, браузер — полосу). */
export const SCENE_TOP = {
  dark: { kamchatka: K_DARK.sky[0][0], aurora: A_DARK.sky[0][0], ocean: O_DARK.sky[0][0] },
  light: { kamchatka: K_LIGHT.sky[0][0], aurora: A_LIGHT.sky[0][0], ocean: O_LIGHT.sky[0][0] },
};
