// tools/claude/leaves-art.mjs — v259: рисунки картинки «Листья» к стилю «Мох» (два примера владельца в одном: «смиксовать
// и сделать один в едином стиле😉»). Листья тонкой линией с прожилками, как значки на первом примере; несколько — залиты
// шалфеем. Свет: хвойная линия на слоновой кости; ночь: молочная линия на тёмной хвое. Раскладка — как у «Пастели»: ветка
// сверху справа (рядом с эмблемой), листья снизу справа (справа от цитаты, верхушки — над панелью вкладок); под текстом
// ничего. tools/claude/make-pastel.mjs leaves переводит в WebP.
import { Doc, rng, dot, f } from "./pastel-art.mjs";

// лист: основание (x, y), длина, полуширина, угол (0 — вверх, по часовой); линия, заливка, прожилки
function leaf(D, x, y, len, w, ang, P, o = {}) {
  const { fill = null, fillA = 1, veins = 4, bend = 0.06, sw = P.sw } = o;
  const b = len * bend;
  const shape = "M0 0 C" + f(w * 1.08) + " " + f(-len * 0.16) + " " + f(w * 0.98) + " " + f(-len * 0.7) + " " + f(b) + " " + f(-len) +
    " C" + f(-w * 0.98) + " " + f(-len * 0.7) + " " + f(-w * 1.08) + " " + f(-len * 0.16) + " 0 0Z";
  let s = "<path d='" + shape + "' fill='" + (fill || "none") + "'" + (fill ? " fill-opacity='" + fillA + "'" : "") + " stroke='" + P.line + "' stroke-opacity='" + P.lineA + "' stroke-width='" + f(sw) + "' stroke-linejoin='round'/>";
  s += "<path d='M0 " + f(len * 0.08) + " Q" + f(b * 0.5) + " " + f(-len * 0.5) + " " + f(b * 0.96) + " " + f(-len * 0.94) + "' fill='none' stroke='" + P.line + "' stroke-opacity='" + P.lineA + "' stroke-width='" + f(sw * 0.9) + "' stroke-linecap='round'/>";
  for (let i = 1; i <= veins; i++) {
    const t = 0.14 + (i / (veins + 1)) * 0.72, my = -len * t, mx = b * t * t, half = w * Math.sin(Math.PI * Math.min(0.95, t + 0.06)) * 0.78;
    for (const sg of [-1, 1]) s += "<path d='M" + f(mx) + " " + f(my) + " Q" + f(mx + sg * half * 0.5) + " " + f(my - len * 0.05) + " " + f(mx + sg * half) + " " + f(my - len * 0.13) + "' fill='none' stroke='" + P.line + "' stroke-opacity='" + f(P.lineA * 0.85) + "' stroke-width='" + f(sw * 0.75) + "' stroke-linecap='round'/>";
  }
  D.add("<g transform='translate(" + f(x) + " " + f(y) + ") rotate(" + ang + ")'>" + s + "</g>");
}
// веточка: изогнутый стебель, листики по очереди; концы — почкой
function sprig(D, x, y, len, ang, P, o = {}) {
  const { n = 6, ll = 18, lw = 6, curve = 0.18, fills = [] } = o;
  const pt = (t) => [len * curve * Math.sin(Math.PI * t * 0.95), -len * t];
  let stem = "M" + Array.from({ length: 15 }, (_, i) => pt(i / 14)).map(([a, b]) => f(a) + " " + f(b)).join(" L");
  D.add("<g transform='translate(" + f(x) + " " + f(y) + ") rotate(" + ang + ")'><path d='" + stem + "' fill='none' stroke='" + P.line + "' stroke-opacity='" + P.lineA + "' stroke-width='" + f(P.sw) + "' stroke-linecap='round'/>");
  for (let i = 1; i <= n; i++) {
    const t = 0.16 + (i / n) * 0.78, [px, py] = pt(t), sg = i % 2 ? 1 : -1, k = 1 - t * 0.3;
    leaf(D, px, py, ll * k, lw * k, sg * (48 - t * 18), P, { veins: 2, fill: fills[i % Math.max(1, fills.length)] || null, fillA: 0.9, sw: P.sw * 0.85 });
  }
  const [ex, ey] = pt(1);
  D.add(dot(ex, ey - 2, 2.2, P.line, P.lineA) + "</g>");
}
// семечко-капля
const seed = (x, y, r, P) => "<ellipse cx='" + f(x) + "' cy='" + f(y) + "' rx='" + f(r * 0.62) + "' ry='" + f(r) + "' fill='none' stroke='" + P.line + "' stroke-opacity='" + f(P.lineA * 0.8) + "' stroke-width='" + f(P.sw * 0.8) + "'/>";

const PL = { line: "#3D5A45", lineA: 0.9, sw: 1.4, sage: "#C8D5BD", pale: "#E2E9D9", deep: "#A9BE9C", copper: "#C98A5E" };
const PD = { line: "#D9D1BE", lineA: 0.78, sw: 1.4, sage: "#34463A", pale: "#2C3B31", deep: "#3F5546", copper: "#C98A5E" };

function sky(P) {
  const D = new Doc(393, 240);
  // ветка свисает справа сверху (полоса кнопок — до y 86), листья по очереди, несколько залиты
  // ветка — не ниже y ≈ 170: ниже справа слова «Два моря, Океан»
  sprig(D, 404, 94, 112, -112, P, { n: 6, ll: 24, lw: 8, curve: -0.22, fills: [P.sage, null, P.pale] });
  leaf(D, 262, 150, 20, 7, -40, P, { veins: 2, fill: P.pale });
  leaf(D, 240, 118, 13, 5, 30, P, { veins: 1 });
  D.add(dot(212, 146, 1.6, P.line, 0.5) + dot(372, 176, 1.8, P.copper, 0.8) + dot(118, 152, 1.8, P.copper, 0.7) + dot(34, 162, 1.5, P.line, 0.4));
  return D.svg("xMidYMin meet");
}
function ground(P) {
  const D = new Doc(393, 300); // y экрана = 552 + y; цитата слева (x 30–170) — y ≈ 204, верх панели вкладок — y ≈ 224
  sprig(D, 236, 300, 118, -8, P, { n: 6, ll: 20, lw: 7, curve: 0.16, fills: [null, P.pale] });
  leaf(D, 300, 306, 150, 30, -14, P, { veins: 6, fill: P.sage, fillA: 0.95 });
  leaf(D, 352, 306, 120, 24, 16, P, { veins: 5, fill: P.pale });
  leaf(D, 392, 300, 96, 20, -28, P, { veins: 4, fill: P.deep, fillA: 0.9 });
  sprig(D, 268, 304, 86, 24, P, { n: 4, ll: 16, lw: 6, curve: -0.14, fills: [P.sage] });
  leaf(D, 206, 196, 16, 6, -50, P, { veins: 1, fill: P.pale });
  D.add(dot(222, 172, 1.8, P.line, 0.5) + dot(196, 220, 1.6, P.copper, 0.8) + dot(372, 150, 1.8, P.copper, 0.75));
  return D.svg("xMidYMax meet");
}
export const leavesLightSky = () => sky(PL), leavesLightGround = () => ground(PL);
export const leavesDarkSky = () => sky(PD), leavesDarkGround = () => ground(PD);
export { leaf, sprig, seed, PL, PD };
