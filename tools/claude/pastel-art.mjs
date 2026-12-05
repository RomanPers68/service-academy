// tools/claude/pastel-art.mjs — v258 (Доп. 584): рисунки картинки «Пастель» (стиль по картинкам владельца).
// Владелец о макетах: «Оба прекрасны☺️ Делаем😉». Светлая: объёмные облака у солнца, листья с двумя сторонами и
// прожилками, ёлочки-конусы, кусты, веточки с ягодами. Тёмная: луна за облаками, горы слоями с дымкой, снежный вулкан
// между словами «Треки обучения» и «подробнее», ели. Всё стоит в свободных местах главной (393 × 852): под текстом
// ничего яркого. Слои: небо — сверху экрана, низ — снизу; tools/claude/make-pastel.mjs переводит их в картинки WebP.
const enc = (s) => s.replace(/\s*\n\s*/g, " ").replace(/%/g, "%25").replace(/#/g, "%23").replace(/</g, "%3C").replace(/>/g, "%3E").replace(/"/g, "'");
export const svgUrl = (s) => 'url("data:image/svg+xml,' + enc(s) + '")';
const f = (n) => Math.round(n * 100) / 100;

class Doc {
  constructor(w, h) { this.w = w; this.h = h; this.defs = []; this.body = []; this.n = 0; }
  id(p = "i") { return p + this.n++; }
  lin(stops, x1 = 0, y1 = 0, x2 = 0, y2 = 1, units = "") {
    const id = this.id("l");
    this.defs.push("<linearGradient id='" + id + "' x1='" + x1 + "' y1='" + y1 + "' x2='" + x2 + "' y2='" + y2 + "'" + (units ? " gradientUnits='" + units + "'" : "") + ">" +
      stops.map(([o, c, a = 1]) => "<stop offset='" + o + "' stop-color='" + c + "'" + (a < 1 ? " stop-opacity='" + a + "'" : "") + "/>").join("") + "</linearGradient>");
    return "url(#" + id + ")";
  }
  rad(stops, cx = 0.5, cy = 0.5, r = 0.5, fx = null, fy = null, units = "") {
    const id = this.id("r");
    this.defs.push("<radialGradient id='" + id + "' cx='" + cx + "' cy='" + cy + "' r='" + r + "'" + (fx != null ? " fx='" + fx + "' fy='" + fy + "'" : "") + (units ? " gradientUnits='" + units + "'" : "") + ">" +
      stops.map(([o, c, a = 1]) => "<stop offset='" + o + "' stop-color='" + c + "'" + (a < 1 ? " stop-opacity='" + a + "'" : "") + "/>").join("") + "</radialGradient>");
    return "url(#" + id + ")";
  }
  blur(sd) {
    const id = this.id("b");
    this.defs.push("<filter id='" + id + "' x='-50%' y='-50%' width='200%' height='200%'><feGaussianBlur stdDeviation='" + sd + "'/></filter>");
    return "url(#" + id + ")";
  }
  clip(inner) { const id = this.id("c"); this.defs.push("<clipPath id='" + id + "'>" + inner + "</clipPath>"); return "url(#" + id + ")"; }
  add(s) { this.body.push(s); }
  svg(par = "xMidYMid meet") {
    return "<svg xmlns='http://www.w3.org/2000/svg' width='" + this.w + "' height='" + this.h + "' viewBox='0 0 " + this.w + " " + this.h + "' preserveAspectRatio='" + par + "'><defs>" + this.defs.join("") + "</defs>" + this.body.join("") + "</svg>";
  }
}
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

// ── общие детали ──
// искорка: четыре вогнутых луча
export const sparkle = (x, y, r, c, o = 1) => "<path d='M" + f(x) + " " + f(y - r) + " Q" + f(x + r * 0.14) + " " + f(y - r * 0.14) + " " + f(x + r) + " " + f(y) +
  " Q" + f(x + r * 0.14) + " " + f(y + r * 0.14) + " " + f(x) + " " + f(y + r) + " Q" + f(x - r * 0.14) + " " + f(y + r * 0.14) + " " + f(x - r) + " " + f(y) +
  " Q" + f(x - r * 0.14) + " " + f(y - r * 0.14) + " " + f(x) + " " + f(y - r) + "Z' fill='" + c + "' fill-opacity='" + o + "'/>";
const dot = (x, y, r, c, o = 1) => "<circle cx='" + f(x) + "' cy='" + f(y) + "' r='" + f(r) + "' fill='" + c + "' fill-opacity='" + o + "'/>";

// Облако-кучка: плоское дно, шапки-полусферы; свет сверху-слева, снизу холодная тень и тёплый отсвет, мягкая тень под ним.
function cloud(D, cx, by, w, o = {}) {
  const { top = "#FFFFFF", mid = "#F6F9FC", bot = "#DCE7F3", warm = "#F7D9D0", shadow = "#C98E82", shA = 0.26, lobes = null, hl = 0.85 } = o;
  const L = lobes || [[-0.33, 0.15], [-0.13, 0.235], [0.1, 0.3], [0.31, 0.21], [0.44, 0.13]];
  const bh = w * 0.17;
  let shape = "<rect x='" + f(cx - w * 0.5) + "' y='" + f(by - bh) + "' width='" + f(w) + "' height='" + f(bh) + "' rx='" + f(bh / 2) + "'/>";
  const circ = L.map(([dx, r]) => [cx + dx * w, by - bh * 0.55 - r * w * 0.62, r * w]);
  for (const [x, y, r] of circ) shape += "<circle cx='" + f(x) + "' cy='" + f(y) + "' r='" + f(r) + "'/>";
  const topY = Math.min(...circ.map(([, y, r]) => y - r));
  const cl = D.clip(shape);
  // тень на «земле» (на фоне)
  D.add("<ellipse cx='" + f(cx + w * 0.04) + "' cy='" + f(by + w * 0.05) + "' rx='" + f(w * 0.46) + "' ry='" + f(w * 0.045) + "' fill='" + shadow + "' fill-opacity='" + shA + "' filter='" + D.blur(w * 0.03) + "'/>");
  const g = D.lin([[0, top], [0.55, mid], [1, bot]], 0, topY, 0, by, "userSpaceOnUse");
  let s = "<g clip-path='" + cl + "'><rect x='" + f(cx - w) + "' y='" + f(topY - 2) + "' width='" + f(w * 2) + "' height='" + f(by - topY + 4) + "' fill='" + g + "'/>";
  // объём шапок: у каждой светлая макушка и тень снизу справа
  for (const [x, y, r] of circ) {
    s += "<circle cx='" + f(x - r * 0.18) + "' cy='" + f(y - r * 0.22) + "' r='" + f(r * 0.86) + "' fill='" + D.rad([[0, "#FFFFFF", hl], [1, "#FFFFFF", 0]], 0.5, 0.5, 0.5) + "'/>";
    s += "<path d='M" + f(x - r * 0.95) + " " + f(y + r * 0.3) + " A" + f(r) + " " + f(r) + " 0 0 0 " + f(x + r * 0.95) + " " + f(y + r * 0.3) + "' stroke='" + bot + "' stroke-opacity='.55' stroke-width='" + f(r * 0.16) + "' fill='none' filter='" + D.blur(r * 0.08) + "'/>";
  }
  // холодная тень у дна и тёплый отсвет по самому низу
  s += "<rect x='" + f(cx - w) + "' y='" + f(by - bh * 0.75) + "' width='" + f(w * 2) + "' height='" + f(bh) + "' fill='" + bot + "' fill-opacity='.65' filter='" + D.blur(bh * 0.28) + "'/>";
  s += "<rect x='" + f(cx - w) + "' y='" + f(by - bh * 0.16) + "' width='" + f(w * 2) + "' height='" + f(bh * 0.3) + "' fill='" + warm + "' fill-opacity='.55' filter='" + D.blur(bh * 0.08) + "'/>";
  s += "</g>";
  D.add(s);
}

// Лист: основание (x, y), длина, ширина, угол (0 — вверх, по часовой), две стороны разного тона, прожилки.
function leaf(D, x, y, len, w, ang, c, o = {}) {
  const { lt, dk, vein = "#FFFFFF", veinA = 0.75, n = 5, curve = 0.12, tip = 0.98 } = { lt: c[0], dk: c[1], ...o };
  const bend = len * curve; // изгиб средней жилки
  const mid = (t) => [bend * Math.sin(Math.PI * t) * 0.9, -len * t];
  const side = (t, sgn) => { const [mx, my] = mid(t); const ww = w * Math.pow(Math.sin(Math.PI * Math.min(1, t * tip)), 0.85) * (t < 0.5 ? 0.9 + 0.2 * t : 1.1 - 0.2 * t); return [mx + sgn * ww, my]; };
  const pts = (sgn) => { const a = []; for (let i = 0; i <= 16; i++) a.push(side(i / 16, sgn)); return a; };
  const P = (a) => a.map(([px, py]) => f(px) + " " + f(py)).join(" L");
  const midL = []; for (let i = 0; i <= 16; i++) midL.push(mid(i / 16));
  const left = "M" + P(pts(-1)) + " L" + P(midL.slice().reverse()) + "Z";
  const right = "M" + P(pts(1)) + " L" + P(midL.slice().reverse()) + "Z";
  const gl = D.lin([[0, lt[0]], [1, lt[1]]], 0, 1, 0, 0), gr = D.lin([[0, dk[0]], [1, dk[1]]], 0, 1, 0, 0);
  let v = "<path d='M" + P(midL.slice(0, 16)) + "' stroke='" + vein + "' stroke-opacity='" + veinA + "' stroke-width='" + f(Math.max(0.8, w * 0.07)) + "' fill='none' stroke-linecap='round'/>";
  for (let i = 1; i <= n; i++) {
    const t = 0.1 + (i / (n + 1)) * 0.8; const [mx, my] = mid(t);
    for (const sgn of [-1, 1]) { const [sx, sy] = side(Math.min(0.98, t + 0.1), sgn);
      v += "<path d='M" + f(mx) + " " + f(my) + " Q" + f(mx + (sx - mx) * 0.5) + " " + f(my - len * 0.02) + " " + f(mx + (sx - mx) * 0.78) + " " + f(sy + (my - sy) * 0.25) + "' stroke='" + vein + "' stroke-opacity='" + f(veinA * 0.75) + "' stroke-width='" + f(Math.max(0.6, w * 0.045)) + "' fill='none' stroke-linecap='round'/>"; }
  }
  D.add("<g transform='translate(" + f(x) + " " + f(y) + ") rotate(" + ang + ")'><path d='" + left + "' fill='" + gl + "'/><path d='" + right + "' fill='" + gr + "'/>" + v + "</g>");
}

// Веточка: изогнутый стебель с мелкими листиками по очереди и ягодами на концах.
function sprig(D, x, y, len, ang, c, o = {}) {
  const { stem = "#4D7FB8", n = 6, lw = 7, ll = 12, berry = null, curve = 0.25 } = o;
  const pt = (t) => [len * curve * Math.sin(Math.PI * t * 0.9), -len * t];
  let s = "<path d='M" + Array.from({ length: 13 }, (_, i) => pt(i / 12)).map(([a, b]) => f(a) + " " + f(b)).join(" L") + "' stroke='" + stem + "' stroke-width='1.3' fill='none' stroke-linecap='round'/>";
  D.add("<g transform='translate(" + f(x) + " " + f(y) + ") rotate(" + ang + ")'>" + s);
  for (let i = 1; i <= n; i++) {
    const t = 0.18 + (i / n) * 0.78; const [px, py] = pt(t); const sgn = i % 2 ? 1 : -1; const k = 1 - t * 0.35;
    leaf(D, px, py, ll * k, lw * 0.5 * k, sgn * (52 - t * 20), c, { vein: "#FFFFFF", veinA: 0.5, n: 0, curve: 0.08 });
  }
  if (berry) { const [ex, ey] = pt(1); D.add(dot(ex, ey - 2, 2.6, berry)); }
  D.add("</g>");
}

// Тонкая веточка с ягодами (как на картинке владельца): ветвится, на концах кружки.
function twig(D, x, y, len, ang, col, berry, seed = 1) {
  const r = rng(seed);
  let s = "";
  const branch = (bx, by, l, a, depth) => {
    const ex = bx + l * Math.sin((a * Math.PI) / 180), ey = by - l * Math.cos((a * Math.PI) / 180);
    s += "<path d='M" + f(bx) + " " + f(by) + " L" + f(ex) + " " + f(ey) + "' stroke='" + col + "' stroke-width='" + f(0.6 + depth * 0.35) + "' stroke-linecap='round'/>";
    if (depth === 0) { s += dot(ex, ey, 1.9 + r() * 1.1, berry); return; }
    const k = 2 + (r() > 0.6 ? 1 : 0);
    for (let i = 0; i < k; i++) { const t = 0.45 + r() * 0.5; branch(bx + (ex - bx) * t, by + (ey - by) * t, l * (0.45 + r() * 0.2), a + (i % 2 ? 1 : -1) * (24 + r() * 22), depth - 1); }
    s += dot(ex, ey, 1.6, berry, 0.9);
  };
  branch(0, 0, len * 0.55, 0, 2);
  D.add("<g transform='translate(" + f(x) + " " + f(y) + ") rotate(" + ang + ")'>" + s + "</g>");
}

// Круглый куст: шар со светом сверху-слева, блик-серп, лёгкие «листья» дугами.
function bush(D, x, y, r, c1, c2, o = {}) {
  const { hl = "#FFFFFF", arcs = 3, edge = null } = o;
  const g = D.rad([[0, c1], [1, c2]], 0.36, 0.3, 0.78);
  let s = "<circle cx='" + f(x) + "' cy='" + f(y) + "' r='" + f(r) + "' fill='" + g + "'/>";
  s += "<path d='M" + f(x - r * 0.62) + " " + f(y - r * 0.28) + " A" + f(r * 0.72) + " " + f(r * 0.72) + " 0 0 1 " + f(x + r * 0.05) + " " + f(y - r * 0.74) + "' stroke='" + hl + "' stroke-opacity='.5' stroke-width='" + f(r * 0.08) + "' fill='none' stroke-linecap='round'/>";
  for (let i = 0; i < arcs; i++) { const a = 0.25 + i * 0.22, rr = r * (0.42 + i * 0.12);
    s += "<path d='M" + f(x + rr * Math.cos(Math.PI * (0.15 + a))) + " " + f(y + rr * Math.sin(Math.PI * (0.15 + a))) + " A" + f(rr) + " " + f(rr) + " 0 0 0 " + f(x + rr * Math.cos(Math.PI * (-0.15 + a))) + " " + f(y + rr * Math.sin(Math.PI * (-0.15 + a))) + "' stroke='" + (edge || c2) + "' stroke-opacity='.35' stroke-width='" + f(r * 0.05) + "' fill='none' stroke-linecap='round'/>"; }
  D.add(s);
}

// Ёлочка-конус: светлая левая половина, тёмная правая, тонкий ствол.
function cone(D, x, y, h, w, lt, dk, o = {}) {
  const { trunk = "#3F6FA8", bow = 0.06 } = o;
  const top = y - h;
  const L = "M" + f(x) + " " + f(top) + " Q" + f(x - w * (0.55 + bow)) + " " + f(top + h * 0.55) + " " + f(x - w) + " " + f(y) + " L" + f(x) + " " + f(y) + "Z";
  const R = "M" + f(x) + " " + f(top) + " Q" + f(x + w * (0.55 + bow)) + " " + f(top + h * 0.55) + " " + f(x + w) + " " + f(y) + " L" + f(x) + " " + f(y) + "Z";
  D.add("<path d='M" + f(x) + " " + f(y - h * 0.1) + " L" + f(x) + " " + f(y + 6) + "' stroke='" + trunk + "' stroke-width='1.6'/>" +
    "<path d='" + L + "' fill='" + D.lin([[0, lt[0]], [1, lt[1]]]) + "'/><path d='" + R + "' fill='" + D.lin([[0, dk[0]], [1, dk[1]]]) + "'/>");
}

// ── светлый ──
const BL = { deep: "#3B77BA", mid: "#5794D3", lt: "#86B9E8", pale: "#BFDBF3", ice: "#E4F0FB" };
const CO = { deep: "#E56E5B", mid: "#EF8A77", lt: "#F5AE9F", pale: "#F9D0C6" };
const NAVY = "#2F5D93";

export function lightSky() {
  const D = new Doc(393, 240);
  // солнце: мягкое свечение, диск, кольцо и короткие лучи
  const sx = 334, sy = 118;
  D.add("<circle cx='" + sx + "' cy='" + sy + "' r='70' fill='" + D.rad([[0, "#FFF4EC", 0.95], [0.5, "#FFE9DE", 0.45], [1, "#FFE9DE", 0]]) + "'/>");
  D.add("<circle cx='" + sx + "' cy='" + sy + "' r='18' fill='" + D.rad([[0, "#FFF9F4"], [0.7, "#FFD9CB"], [1, "#F8B09E"]], 0.4, 0.38, 0.65) + "'/>");
  D.add("<circle cx='" + sx + "' cy='" + sy + "' r='25' fill='none' stroke='" + CO.mid + "' stroke-opacity='.45' stroke-width='1.4'/>");
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + 0.13, r1 = 31, r2 = i % 2 ? 35 : 38;
    D.add("<path d='M" + f(sx + r1 * Math.cos(a)) + " " + f(sy + r1 * Math.sin(a)) + " L" + f(sx + r2 * Math.cos(a)) + " " + f(sy + r2 * Math.sin(a)) + "' stroke='" + CO.mid + "' stroke-opacity='.5' stroke-width='1.5' stroke-linecap='round'/>"); }
  // облака — группой у солнца (слева на других экранах шапка «‹ Название»: туда не кладём ничего выше y 140)
  cloud(D, 270, 132, 48, { shA: 0.18, lobes: [[-0.28, 0.18], [-0.04, 0.27], [0.22, 0.2], [0.4, 0.12]] });
  cloud(D, 314, 168, 112);
  // искорки и точки — только в свободных местах
  D.add(sparkle(122, 150, 6.5, CO.mid, 0.95) + sparkle(256, 98, 5, BL.mid, 0.85) + sparkle(30, 160, 4.5, BL.lt, 0.9) + sparkle(374, 134, 3.5, CO.lt, 0.9));
  D.add(dot(92, 168, 2.4, CO.lt, 0.8) + dot(60, 146, 1.8, BL.mid, 0.6) + dot(292, 92, 1.8, CO.lt, 0.7) + dot(214, 96, 1.6, BL.lt, 0.8));
  return D.svg("xMidYMin meet");
}

export function lightGround() {
  const D = new Doc(393, 300); // низ экрана: y экрана = 552 + y. Видно: справа от цитаты (y 170–223), между кругами треков,
  // над панелью вкладок (кусты выглядывают из-за неё) и у кнопки чата. Слева — пусто: там цитата.
  // мягкий холм у правого края: на нём стоят ёлочки и кусты (на экранах без панели вкладок они не висят в воздухе)
  D.add("<path d='M150 300 C188 268 236 254 290 254 C336 254 372 246 404 232 L404 300Z' fill='" + D.lin([[0, "#FFFFFF", 0.95], [0.55, "#FBEDE8"], [1, "#F4D9D0"]]) + "'/>");
  D.add("<path d='M150 300 C188 268 236 254 290 254 C336 254 372 246 404 232' fill='none' stroke='#FFFFFF' stroke-opacity='.9' stroke-width='1.6'/>");
  twig(D, 224, 278, 124, -4, NAVY, CO.mid, 11);   // стебли — от самого холма; ветки не дотягиваются до цитаты (её конец — x 170)
  sprig(D, 252, 268, 114, -6, [[BL.lt, BL.mid], [BL.mid, BL.deep]], { n: 8, lw: 12, ll: 16, berry: CO.mid, curve: -0.16 });
  cone(D, 300, 262, 118, 19, [BL.pale, BL.lt], [BL.mid, BL.deep]);
  cone(D, 276, 262, 74, 14, [BL.ice, BL.pale], [BL.lt, BL.mid]);
  leaf(D, 410, 300, 210, 30, -17, [[BL.lt, BL.mid], [BL.mid, BL.deep]], { vein: BL.ice, curve: -0.1, n: 6 });
  cone(D, 338, 262, 92, 16, [BL.ice, BL.pale], [BL.lt, BL.mid]);
  leaf(D, 356, 290, 104, 19, 26, [[CO.pale, CO.lt], [CO.mid, CO.deep]], { vein: "#FFF1EC", curve: 0.12, n: 5 });
  leaf(D, 392, 300, 96, 17, -50, [[BL.pale, BL.lt], [BL.lt, BL.mid]], { vein: "#FFFFFF", n: 4 });
  // кусты кучками, в два ряда: задний светлее, передний ярче; макушки выглядывают из-за панели вкладок (её верх — y 223)
  cone(D, 258, 262, 70, 12, [BL.ice, BL.pale], [BL.lt, BL.mid]);
  bush(D, 272, 228, 22, "#FFFFFF", "#D6E4F2", { edge: "#AFC6E0" });
  bush(D, 246, 234, 18, BL.lt, BL.deep);
  bush(D, 296, 236, 14, CO.lt, CO.deep, { hl: "#FFE7E1" });
  bush(D, 232, 238, 13, "#FFFFFF", "#DCE8F4", { edge: "#B5CBE3" });
  bush(D, 372, 234, 22, BL.pale, BL.lt, { edge: BL.mid });
  bush(D, 350, 242, 14, CO.lt, CO.deep, { hl: "#FFE7E1" });
  D.add(sparkle(200, 176, 5.5, CO.mid, 0.9) + sparkle(372, 120, 4.5, BL.mid, 0.8) + dot(250, 186, 2.2, BL.lt) + dot(226, 166, 1.8, CO.lt) + dot(322, 176, 1.8, CO.lt));
  return D.svg("xMidYMax meet");
}


// ── тёмный ──
function ridgeLine(x0, x1, peaks, base, seed, rough = 0.18) {
  // ломаная через вершины и седловины, с мелкой изломанностью (середина отрезка смещается)
  const r = rng(seed);
  const key = [[x0, base - 6], ...peaks.flatMap((p, i) => { const nx = i + 1 < peaks.length ? peaks[i + 1] : [x1, base - 6];
    const vx = (p[0] + nx[0]) / 2 + (r() - 0.5) * 18, vy = Math.max(p[1], nx[1]) + (base - Math.max(p[1], nx[1])) * (0.35 + r() * 0.25); return [p, [vx, vy]]; })];
  key[key.length - 1] = [x1, key[key.length - 1][1]];
  let pts = key;
  for (let it = 0; it < 4; it++) {
    const nx = [];
    for (let i = 0; i < pts.length - 1; i++) { const [ax, ay] = pts[i], [bx, by] = pts[i + 1]; const l = Math.hypot(bx - ax, by - ay);
      nx.push([ax, ay], [(ax + bx) / 2 + (r() - 0.5) * l * rough * 0.4, (ay + by) / 2 + (r() - 0.5) * l * rough]); }
    nx.push(pts[pts.length - 1]); pts = nx;
  }
  return pts;
}
function mountains(D, peaks, base, bottom, col, lit, seed, o = {}) {
  const { snow = null, snowDepth = 22, litA = 1, snowMaxY = 1e9 } = o;
  const pts = ridgeLine(-10, 403, peaks, base, seed);
  const poly = "M-10 " + bottom + " L" + pts.map(([x, y]) => f(x) + " " + f(y)).join(" L") + " L403 " + bottom + "Z";
  D.add("<path d='" + poly + "' fill='" + col + "'/>");
  // освещённые грани (луна справа): от вершины вниз-вправо до седловины, назад — по «хребту» вершины
  const r = rng(seed + 9);
  for (const [px, py] of peaks) {
    const i0 = pts.findIndex(([x]) => x >= px - 0.5);
    let j = i0; while (j + 1 < pts.length && pts[j + 1][1] >= pts[j][1] - 0.5) j++;
    const face = pts.slice(i0, j + 1);
    const vy = face[face.length - 1][1], spineBottom = [px + (vy - py) * (0.18 + r() * 0.12), Math.min(bottom, vy + (base - vy) * 0.4)];
    const spine = []; const ns = 5; for (let k = 1; k < ns; k++) { const t = k / ns; spine.push([px + (spineBottom[0] - px) * t + (r() - 0.5) * 6 * (1 - t), py + (spineBottom[1] - py) * t]); }
    const d = "M" + face.map(([x, y]) => f(x) + " " + f(y)).join(" L") + " L" + f(spineBottom[0]) + " " + f(spineBottom[1]) + " L" + spine.reverse().map(([x, y]) => f(x) + " " + f(y)).join(" L") + "Z";
    D.add("<path d='" + d + "' fill='" + lit + "' fill-opacity='" + litA + "'/>");
    if (snow && py < snowMaxY) {
      // снежная шапка: вдоль хребта на глубину snowDepth, нижний край — зубцами
      const iL = (() => { let k = i0; while (k > 0 && pts[k - 1][1] < py + snowDepth) k--; return k; })();
      const iR = (() => { let k = i0; while (k + 1 < pts.length && pts[k + 1][1] < py + snowDepth) k++; return k; })();
      const top = pts.slice(iL, iR + 1); const a = top[0], b = top[top.length - 1];
      const teeth = []; const nt = 5; for (let k = 1; k < nt; k++) { const t = k / nt; teeth.push([b[0] + (a[0] - b[0]) * t, py + snowDepth * (k % 2 ? 1.0 : 0.62) + (r() - 0.5) * 3]); }
      const sd = "M" + top.map(([x, y]) => f(x) + " " + f(y)).join(" L") + " L" + teeth.map(([x, y]) => f(x) + " " + f(y)).join(" L") + "Z";
      D.add("<path d='" + sd + "' fill='" + snow[0] + "'/>");
      // освещённая (правая) часть снега
      const cl = D.clip("<path d='" + d + "'/>");
      D.add("<path d='" + sd + "' fill='" + snow[1] + "' clip-path='" + cl + "'/>");
    }
  }
  return pts;
}
function haze(D, y0, y1, c, a) { D.add("<rect x='-10' y='" + f(y0) + "' width='413' height='" + f(y1 - y0) + "' fill='" + D.lin([[0, c, 0], [1, c, a]]) + "'/>"); }
function spruce(D, x, y, h, c, lit) {
  const tiers = 5, w = h * 0.36; let s = "", sl = "";
  for (let i = 0; i < tiers; i++) {
    const t0 = i / tiers, ty = y - h * (0.18 + t0 * 0.8), tw = w * (1 - t0 * 0.78), th = h * 0.34;
    s += "M" + f(x) + " " + f(ty - th) + " L" + f(x + tw) + " " + f(ty) + " Q" + f(x) + " " + f(ty - th * 0.16) + " " + f(x - tw) + " " + f(ty) + "Z ";
    sl += "M" + f(x) + " " + f(ty - th) + " L" + f(x + tw) + " " + f(ty) + " Q" + f(x + tw * 0.5) + " " + f(ty - th * 0.1) + " " + f(x + tw * 0.12) + " " + f(ty - th * 0.08) + "Z ";
  }
  D.add("<path d='M" + f(x) + " " + f(y) + " L" + f(x) + " " + f(y - h * 0.2) + "' stroke='" + c + "' stroke-width='" + f(Math.max(1.2, h * 0.04)) + "'/><path d='" + s + "' fill='" + c + "'/><path d='" + sl + "' fill='" + lit + "'/>");
}

export function darkSky() {
  const D = new Doc(393, 300);
  const r = rng(11);
  // где текст и эмблема (главная и экраны с шапкой «‹ Название»): звёзд там нет — иначе читаются как точки и запятые
  const NO = [[6, 40, 72, 86], [140, 84, 256, 184], [12, 176, 240, 236], [264, 182, 384, 236], [8, 92, 222, 140], [200, 40, 390, 84]];
  for (let i = 0; i < 90; i++) { const y = Math.pow(r(), 1.4) * 290, x = r() * 393; if (Math.hypot(x - 330, y - 136) < 40) continue;
    if (NO.some(([a, b, c, d]) => x > a && x < c && y > b && y < d)) continue;
    D.add(dot(x, y, 0.5 + r() * r() * 1.3, "#EEF3FC", 0.25 + r() * 0.65)); }
  // луна: свечение, кольца, диск с мягкой тенью и пятнами
  const mx = 330, my = 136;
  D.add("<circle cx='" + mx + "' cy='" + my + "' r='92' fill='" + D.rad([[0, "#9FB8E0", 0.22], [1, "#9FB8E0", 0]]) + "'/>");
  D.add("<circle cx='" + mx + "' cy='" + my + "' r='44' fill='#F3E7D0' fill-opacity='.05'/><circle cx='" + mx + "' cy='" + my + "' r='31' fill='#F3E7D0' fill-opacity='.07'/>");
  D.add("<circle cx='" + mx + "' cy='" + my + "' r='19' fill='" + D.rad([[0, "#FFF8EA"], [0.75, "#F6E6C8"], [1, "#E5CFA6"]], 0.4, 0.36, 0.7) + "'/>");
  D.add(dot(mx - 6, my - 3, 3.6, "#D9C29A", 0.35) + dot(mx + 5, my + 6, 2.6, "#D9C29A", 0.3) + dot(mx + 7, my - 7, 1.8, "#D9C29A", 0.3));
  // ночные облака: вытянутые, с лунной каймой сверху
  const ncloud = (cx, cy, w, a = 1) => {
    const lob = [[-0.32, 0.12], [-0.12, 0.2], [0.1, 0.24], [0.3, 0.16]]; const bh = w * 0.12;
    let sh = "<rect x='" + f(cx - w / 2) + "' y='" + f(cy - bh) + "' width='" + f(w) + "' height='" + f(bh) + "' rx='" + f(bh / 2) + "'/>";
    for (const [dx, rr] of lob) sh += "<circle cx='" + f(cx + dx * w) + "' cy='" + f(cy - bh * 0.5 - rr * w * 0.5) + "' r='" + f(rr * w) + "'/>";
    const cl = D.clip(sh); const top = cy - bh * 0.5 - 0.24 * w * 1.5;
    D.add("<g clip-path='" + cl + "' opacity='" + a + "'><rect x='" + f(cx - w) + "' y='" + f(top) + "' width='" + f(w * 2) + "' height='" + f(cy - top + 2) + "' fill='" + D.lin([[0, "#8FA9D4"], [0.3, "#3E5A88"], [1, "#2A426C"]], 0, top, 0, cy, "userSpaceOnUse") + "'/></g>");
  };
  ncloud(262, 140, 52, 0.75);
  ncloud(292, 168, 100, 0.95);
  D.add(sparkle(118, 152, 5.5, "#F3E2C2", 0.9) + sparkle(252, 96, 4, "#C9DAF2", 0.85) + sparkle(30, 162, 3.5, "#C9DAF2", 0.7) + sparkle(382, 210, 3.5, "#F3E2C2", 0.7));
  return D.svg("xMidYMin meet");
}

export function darkGround() {
  const D = new Doc(393, 360); // y экрана = 492 + y. Свободная полоса над «Треки обучения» — y 113–142: там снежные вершины.
  // дальний хребет: по краям низкий (под словами «Треки обучения» и «подробнее» — ничего светлого), в середине —
  // снежный конус-вулкан с плечом: выглядывает между этими словами
  haze(D, 60, 150, "#7E9CCB", 0.14);
  mountains(D, [[30, 182], [110, 172], [204, 110], [262, 136], [324, 172], [392, 184]], 196, 360, "#4A6797", "#6582B0", 21, { snow: ["#BFCDE3", "#EAF0F8"], snowDepth: 18, snowMaxY: 150 });
  haze(D, 120, 196, "#8EA8D2", 0.34);
  mountains(D, [[10, 190], [86, 178], [168, 194], [246, 176], [318, 190], [392, 180]], 230, 360, "#36507F", "#46638F", 33, { litA: 0.95 });
  haze(D, 170, 236, "#7F9AC6", 0.3);
  const hills = ridgeLine(-10, 403, [[40, 214], [150, 226], [260, 208], [360, 222]], 252, 77, 0.08);
  D.add("<path d='M-10 360 L" + hills.map(([x, y]) => f(x) + " " + f(y)).join(" L") + " L403 360Z' fill='#273F69'/>");
  haze(D, 220, 280, "#6E8BBA", 0.2);
  const r = rng(5);
  const trees = [[10, 258, 40], [26, 262, 30], [200, 256, 28], [218, 260, 38], [240, 254, 50], [262, 260, 34], [284, 256, 42], [318, 254, 56], [342, 260, 38], [366, 254, 48], [386, 260, 34]];
  for (const [x, y, h] of trees) spruce(D, x, y + 4, h * (0.9 + r() * 0.2), "#1A2F52", "#2C4A78");
  const fg = ridgeLine(-10, 403, [[60, 276], [200, 286], [330, 272]], 300, 91, 0.05);
  D.add("<path d='M-10 360 L" + fg.map(([x, y]) => f(x) + " " + f(y)).join(" L") + " L403 360Z' fill='#1B2E50'/>");
  leaf(D, 410, 360, 150, 26, -18, [["#3B5E92", "#2E4E80"], ["#2A4775", "#203A63"]], { vein: "#6E92C6", veinA: 0.55, curve: -0.1, n: 6 });
  leaf(D, 368, 360, 96, 18, 22, [["#4A6EA3", "#3A5C90"], ["#2F4F80", "#26426E"]], { vein: "#7FA2D3", veinA: 0.5, n: 4 });
  D.add(sparkle(188, 236, 4.5, "#F3E2C2", 0.85) + dot(176, 250, 1.6, "#F3E2C2", 0.7) + sparkle(150, 120, 3.5, "#C9DAF2", 0.7));
  return D.svg("xMidYMax meet");
}


// v259: помощники — для других пастельных картинок (tools/claude/peaks-art.mjs)
export { Doc, rng, dot, f, cloud, leaf, sprig, twig, bush, cone, ridgeLine, mountains, haze, spruce };
