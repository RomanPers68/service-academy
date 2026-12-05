// lib/live-wall.js — v254 (Доп. 580): движение живых картинок под стеклом.
// Неподвижная картинка — lib/wall-scenes.js (и lib/wallpaper.js); здесь — то, что медленно движется поверх неё: пар над
// Авачинской, облака у сопок, рассвет, мерцание звёзд и бухты; занавес сияния колышется, раз в пару минут падает
// звезда; на океане переливается дорожка и дышат волны, облако плывёт мимо луны; в зале огни дышат и всплывают боке.
// Только прозрачность и сдвиг (transform/opacity): их телефон двигает видеокартой, не перерисовывая экран. Всё — в
// одном слое внутри сцены (App.jsx, #sa-scene), разметкой одной строкой: смена картинки — новая строка.
// Спокойный режим и «уменьшить движение» — слоя нет, картинка стоит (обещано владельцу). Чтобы не тратить батарею,
// когда телефон лежит с открытым приложением: через 90 секунд без касаний движение замирает, касание — оживляет.
import { GEO, LAMPS, starsLayer, svgUrl, curtainSvg, glitterSvg, wavesSvg, glintsSvg } from "./wall-scenes.js";

/** Живые картинки: у них есть движение. */
export const LIVE_WALLS = ["kamchatka", "aurora", "ocean", "hall"];
export const LIVE_CLASS = "sa-live", REST_CLASS = "sa-live-rest", REST_MS = 90000;

const pc = (n) => +(n * 100).toFixed(3) + "%";
// кавычки фона (url("data:…") — внутри рисунка свои одинарные) — сущностью: браузер раскроет её до разбора CSS
const lw = (style, anim) => "<span class=\"lw\" style=\"" + style.replace(/"/g, "&quot;") + ";animation:" + anim + "\"></span>";
// рамка ровно по рисунку сцены (высота в долях сцены, ширина — по пропорции рисунка, по центру): пар встаёт на кратер
const box = (g, inner) => "<span class=\"lw-box\" style=\"top:" + pc(g.top) + ";height:" + pc(g.h) + ";left:50%;aspect-ratio:" + g.ar.toFixed(4) + ";transform:translateX(-50%)\">" + inner + "</span>";
const twinkle = (k, light) => (light ? "" :
  lw("left:0;top:0;width:100%;height:40%;background:" + starsLayer(21, k, 12, 1.2), "lwTwinkle 5.5s ease-in-out -2s infinite alternate") +
  lw("left:0;top:0;width:100%;height:40%;background:" + starsLayer(34, k, 10, 1.2), "lwTwinkle 8s ease-in-out -5s infinite alternate"));

function kamchatka(light, k) {
  const G = GEO.kamchatka, steam = light ? "255,255,255" : "255,232,236", cloud = light ? "255,255,255" : "205,170,205", b = G.bay;
  let puffs = "";
  for (let i = 0; i < 3; i++) puffs += lw("left:" + pc(G.crater.x) + ";top:" + pc(G.crater.y) + ";width:7%;aspect-ratio:1;transform:translate(-50%,-50%) scale(.45);opacity:0;" +
    "background:radial-gradient(closest-side,rgba(" + steam + "," + (light ? 0.8 : 0.55) + "),rgba(" + steam + ",0.2) 55%,rgba(" + steam + ",0))", "lwPuff 15s linear " + -i * 5 + "s infinite");
  return twinkle(k, light) +
    lw("left:52%;top:37%;width:62%;height:22%;background:radial-gradient(closest-side,rgba(" + (light ? "255,214,186,.55" : "255,170,130,.4") + "),rgba(255,170,130,0))", "lwBreath 11s ease-in-out infinite alternate") +
    lw("left:-12%;top:27.5%;width:72%;height:3.6%;background:radial-gradient(50% 50% at 50% 50%,rgba(" + cloud + "," + (light ? 0.6 : 0.2) + "),rgba(" + cloud + ",0) 72%)", "lwDrift 70s ease-in-out infinite alternate") +
    lw("left:-6%;top:35%;width:58%;height:2.8%;background:radial-gradient(50% 50% at 50% 50%,rgba(" + cloud + "," + (light ? 0.5 : 0.16) + "),rgba(" + cloud + ",0) 72%)", "lwDrift 95s ease-in-out -40s infinite alternate-reverse") +
    box(G.volc, puffs) +
    // блики — под отражением рассвета (правее середины), не по всей бухте
    lw("left:60%;top:" + pc(b.top + 0.006) + ";width:36%;height:" + pc(b.h * 0.42) + ";background:" + svgUrl(glintsSvg(light, 2)) + " 0 0/" + Math.round(300 * Math.max(0.4, k)) + "px 100% repeat-x", "lwShimmer 3.4s ease-in-out infinite alternate") +
    lw("left:60%;top:" + pc(b.top + 0.006) + ";width:36%;height:" + pc(b.h * 0.42) + ";background:" + svgUrl(glintsSvg(light, 3)) + " 0 0/" + Math.round(300 * Math.max(0.4, k)) + "px 100% repeat-x", "lwShimmer 4.6s ease-in-out -2s infinite alternate");
}

function aurora(light, k) {
  const G = GEO.aurora, refl = light ? "130,214,184" : "70,220,160";
  return twinkle(k, light) +
    box(G.sky, lw("left:0;top:0;width:100%;height:100%;transform-origin:50% 100%;background:" + svgUrl(curtainSvg(light, 2)) + " 0 0/100% 100% no-repeat", "lwSway 13s ease-in-out infinite alternate")) +
    (light ? "" : lw("left:14%;top:8%;width:24%;height:" + Math.max(1, Math.round(2 * k)) + "px;transform-origin:0 50%;opacity:0;background:linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.95))", "lwMeteor 13s linear 3s infinite")) +
    lw("left:15%;top:" + pc(G.lake.top) + ";width:70%;height:" + pc(G.lake.h) + ";background:radial-gradient(closest-side,rgba(" + refl + "," + (light ? 0.4 : 0.3) + "),rgba(" + refl + ",0))", "lwBreath 9s ease-in-out infinite alternate");
}

function ocean(light, k) {
  const G = GEO.ocean, hz = G.horizon, sea = 1 - hz, p = G.path, R = Math.round(150 * Math.max(0.3, k)), cloud = light ? "255,255,255" : "16,28,52";
  let s = twinkle(k, light);
  [[2, 2.2, 0], [3, 2.9, -1], [4, 3.7, -2]].forEach(([seed, d, dl]) => { s += lw("left:" + pc(p.left) + ";top:" + pc(hz) + ";width:" + pc(p.w) + ";height:" + pc(sea) + ";background:" + svgUrl(glitterSvg(light, seed, 70)) +
    " 0 0/100% 100% no-repeat", "lwShimmer " + d + "s ease-in-out " + dl + "s infinite alternate"); });
  s += lw("left:0;top:" + pc(hz) + ";width:100%;height:" + pc(sea) + ";background:" + svgUrl(wavesSvg(light, 2)) + " 0 0/" + Math.round(400 * Math.max(0.4, k)) + "px 100% repeat-x",
    "lwBob 6s ease-in-out infinite alternate");
  return s + lw("left:calc(" + G.moon.x + "% - " + R + "px);top:calc(" + G.moon.y + "% - " + R + "px);width:" + 2 * R + "px;height:" + 2 * R + "px;border-radius:50%;" +
    "background:radial-gradient(closest-side,rgba(" + (light ? "255,240,206,.45" : "220,215,196,.2") + "),rgba(220,215,196,0))", "lwBreath 8s ease-in-out infinite alternate") +
    lw("left:34%;top:10.5%;width:52%;height:5%;background:radial-gradient(50% 50% at 50% 50%,rgba(" + cloud + "," + (light ? 0.6 : 0.75) + "),rgba(" + cloud + ",0) 70%)", "lwDrift 80s ease-in-out -20s infinite alternate");
}

function hall(light, k) {
  let s = "";
  LAMPS.forEach(([x, y, r, c, a], i) => {
    const R = Math.max(2, Math.round(r * k * 1.15)), aa = Math.min(0.6, a * (light ? 0.8 : 1));
    s += lw("left:calc(" + x + "% - " + R + "px);top:calc(" + y + "% - " + R + "px);width:" + 2 * R + "px;height:" + 2 * R + "px;border-radius:50%;" +
      "background:radial-gradient(closest-side,rgba(" + c + "," + aa.toFixed(2) + "),rgba(" + c + ",0))", "lwBreath " + (5 + (i % 5) * 1.3).toFixed(1) + "s ease-in-out " + (-i * 1.7).toFixed(1) + "s infinite alternate");
  });
  [[16, 88, 70, 30], [42, 96, 110, 38], [66, 84, 56, 27], [84, 94, 90, 34], [28, 76, 44, 24], [76, 72, 64, 31]].forEach(([x, y, d, dur], i) => {
    const D = Math.max(6, Math.round(d * k));
    s += lw("left:" + x + "%;top:" + y + "%;width:" + D + "px;height:" + D + "px;border-radius:50%;opacity:0;background:radial-gradient(closest-side,rgba(255,214,150," + (light ? 0.4 : 0.32) + ")," +
      "rgba(255,214,150,.12) 70%,rgba(255,214,150,0))", "lwBokeh " + dur + "s linear " + -i * 5 + "s infinite");
  });
  return s;
}

/** Разметка движения картинки (строкой) или "" — картинка неподвижная. k — масштаб (плитки и примерка меньше). */
export function liveHtml(v, light, k = 1) {
  const kk = Math.max(0.2, Math.min(1, k)), l = !!light;
  if (v === "kamchatka") return kamchatka(l, kk);
  if (v === "aurora") return aurora(l, kk);
  if (v === "ocean") return ocean(l, kk);
  if (v === "hall") return hall(l, kk);
  return "";
}

/** CSS движения: ключевые кадры, спокойный режим, «уменьшить движение», пауза без касаний. */
export const LIVE_CSS = `.sa-live{position:absolute;inset:0;overflow:hidden;pointer-events:none;contain:strict}
.sa-live .lw,.sa-live .lw-box{position:absolute;display:block;pointer-events:none}
.sa-live .lw{will-change:transform,opacity}
@keyframes lwTwinkle{0%{opacity:.1}100%{opacity:1}}
@keyframes lwBreath{0%{opacity:.3}100%{opacity:1}}
@keyframes lwShimmer{0%{opacity:.05}100%{opacity:.8}}
@keyframes lwPuff{0%{opacity:0;transform:translate(-50%,-50%) scale(.45)}14%{opacity:.95}100%{opacity:0;transform:translate(110%,-190%) scale(2.6)}}
@keyframes lwDrift{0%{transform:translateX(-12%)}100%{transform:translateX(38%)}}
@keyframes lwSway{0%{opacity:0;transform:translateX(-1.6%) skewX(-3deg)}50%{opacity:.45}100%{opacity:.1;transform:translateX(1.6%) skewX(3deg)}}
@keyframes lwMeteor{0%{opacity:0;transform:rotate(17deg) translateX(0)}1.2%{opacity:1}6%{opacity:0;transform:rotate(17deg) translateX(170%)}100%{opacity:0;transform:rotate(17deg) translateX(170%)}}
@keyframes lwBob{0%{opacity:.15;transform:translateY(0)}100%{opacity:.75;transform:translateY(-.6%)}}
@keyframes lwBokeh{0%{opacity:0;transform:translate(0,0) scale(.9)}18%{opacity:.75}100%{opacity:0;transform:translate(18%,-140%) scale(1.1)}}
html.sa-calm .sa-live{display:none!important}
html.${REST_CLASS} #sa-live .lw{animation-play-state:paused!important}
@media (prefers-reduced-motion:reduce){.sa-live{display:none!important}}`;

/** Вставить CSS движения (один раз): App — при запуске, сцена — перед движением. */
export function ensureLiveCss(doc = typeof document !== "undefined" ? document : null) {
  try {
    if (!doc || !doc.head || doc.getElementById("sa-live-css")) return;
    const st = doc.createElement("style"); st.id = "sa-live-css"; st.textContent = LIVE_CSS; doc.head.appendChild(st);
  } catch (e) {}
}

/** Положить движение в сцену (App, #sa-scene): та же картинка и тема — ничего не трогает. */
export function mountLive(sc, v, light, doc = typeof document !== "undefined" ? document : null) {
  if (!sc || !doc) return null;
  ensureLiveCss(doc);
  const key = LIVE_WALLS.includes(v) ? v + (light ? "|l" : "|d") : "";
  let el = null;
  for (const ch of sc.children || []) if (ch.classList && ch.classList.contains(LIVE_CLASS)) el = ch;
  if (!key) { if (el) el.remove(); return null; }
  if (el && el.getAttribute("data-live") === key) return el;
  if (!el) { el = doc.createElement("div"); el.className = LIVE_CLASS; el.id = "sa-live"; el.setAttribute("aria-hidden", "true"); sc.appendChild(el); }
  el.setAttribute("data-live", key);
  el.innerHTML = liveHtml(v, light, 1);
  return el;
}

/** Пауза без касаний: через REST_MS без касаний, прокрутки и клавиш — класс на <html> (движение замирает). */
export function armLiveRest(win = typeof window !== "undefined" ? window : null, ms = REST_MS) {
  if (!win || !win.document || win.__saLiveRest) return false;
  win.__saLiveRest = true;
  const root = win.document.documentElement;
  let t = 0;
  const wake = () => { if (root.classList.contains(REST_CLASS)) root.classList.remove(REST_CLASS); clearTimeout(t); t = setTimeout(() => root.classList.add(REST_CLASS), ms); };
  for (const e of ["pointerdown", "touchstart", "wheel", "keydown", "scroll"]) win.addEventListener(e, wake, { passive: true, capture: true });
  wake();
  return true;
}
