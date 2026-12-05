// lib/live-wall.js — v254 (Доп. 580): движение живых картинок под стеклом. v255 (Доп. 581): под посчитанные картинки.
// Неподвижная картинка — lib/wall-scenes.js (и lib/wallpaper.js); здесь — то, что медленно движется поверх неё: пар над
// Авачинской, туман у берега, мерцание бухты и звёзд; сияние то разгорается, то тает и колышется, раз в пару минут
// падает звезда; на океане переливается дорожка, дышит ореол луны (солнца), облако плывёт мимо; в зале огни дышат
// и всплывают боке. Только прозрачность и сдвиг (transform/opacity): их телефон двигает видеокартой, не перерисовывая
// экран. Всё — в одном слое внутри сцены (App.jsx, #sa-scene), разметкой одной строкой: смена картинки — новая строка.
// v255: картинки две (квадрат стоя, широкая лёжа), движение — в двух рамках точно по своей картинке (размер — как у
// cover: единицы слоя cqw/cqh); какая видна, решает форма слоя (@container), как у картинки — форма экрана.
// Спокойный режим и «уменьшить движение» — слоя нет, картинка стоит (обещано владельцу). Чтобы не тратить батарею,
// когда телефон лежит с открытым приложением: через 90 секунд без касаний движение замирает, касание — оживляет.
import { GEO, LAMPS, SCENE_CSS, SCENE_IDS, WIDE_FROM, posFrac, glowFile, starsLayer, svgUrl, glitterSvg, glintsSvg } from "./wall-scenes.js";

/** Живые картинки: у них есть движение. */
export const LIVE_WALLS = ["kamchatka", "aurora", "ocean", "hall"];
export const LIVE_CLASS = "sa-live", REST_CLASS = "sa-live-rest", REST_MS = 90000;

const pc = (n) => +(n * 100).toFixed(3) + "%";
// кавычки фона (url("…")) — сущностью: браузер раскроет её до разбора CSS
const lw = (style, anim) => "<span class=\"lw\" style=\"" + style.replace(/"/g, "&quot;") + ";animation:" + anim + "\"></span>";
// рамка ровно по картинке (как background cover): квадрат — сторона max(ширина, высота); широкая 2:1. py — куда прижата
const BOX = {
  sq: (py) => "width:max(100cqw,100cqh);height:max(100cqw,100cqh);left:calc((100cqw - max(100cqw,100cqh)) * .5);top:calc((100cqh - max(100cqw,100cqh)) * " + py + ")",
  wd: (py) => "width:max(100cqw,200cqh);height:max(50cqw,100cqh);left:calc((100cqw - max(100cqw,200cqh)) * .5);top:calc((100cqh - max(50cqw,100cqh)) * " + py + ")",
};
const boxes = (id, inner) => ["sq", "wd"].map((v) => "<span class=\"lw-box lw-" + v + "\" style=\"" + BOX[v](posFrac(id, v === "wd")) + "\">" + inner(GEO[id][v], v === "wd") + "</span>").join("");
const twinkle = (k, light) => (light ? "" :
  lw("left:0;top:0;width:100%;height:36%;background:" + starsLayer(21, k, 10, 1.2), "lwTwinkle 5.5s ease-in-out -2s infinite alternate") +
  lw("left:0;top:0;width:100%;height:36%;background:" + starsLayer(34, k, 8, 1.2), "lwTwinkle 8s ease-in-out -5s infinite alternate"));

function kamchatka(light, k) {
  const steam = light ? "255,255,255" : "236,214,232", mist = light ? "255,255,255" : "150,140,196";
  return twinkle(k, light) + boxes("kamchatka", (G) => {
    const [cx, cy] = G.crater, sh = G.shore;
    let s = "";
    // пар: клубы выходят из кратера, растут и уходят ветром влево вверх, как на картинке
    for (let i = 0; i < 3; i++) s += lw("left:" + pc(cx) + ";top:" + pc(cy) + ";width:5%;aspect-ratio:1;transform:translate(-50%,-50%) scale(.45);opacity:0;" +
      "background:radial-gradient(closest-side,rgba(" + steam + "," + (light ? 0.7 : 0.42) + "),rgba(" + steam + ",.14) 55%,rgba(" + steam + ",0))", "lwPuff 16s linear " + -i * 5.3 + "s infinite");
    // туман у берега: две пелены плывут навстречу
    s += lw("left:-10%;top:" + pc(sh - 0.032) + ";width:70%;height:3.4%;background:radial-gradient(50% 50% at 50% 50%,rgba(" + mist + "," + (light ? 0.5 : 0.26) + "),rgba(" + mist + ",0) 72%)",
      "lwDrift 80s ease-in-out infinite alternate");
    s += lw("left:30%;top:" + pc(sh - 0.018) + ";width:60%;height:2.6%;background:radial-gradient(50% 50% at 50% 50%,rgba(" + mist + "," + (light ? 0.42 : 0.2) + "),rgba(" + mist + ",0) 72%)",
      "lwDrift 105s ease-in-out -40s infinite alternate-reverse");
    // бухта мерцает под отражением сопок
    const gl = (seed, d, dl) => lw("left:" + pc(cx - 0.24) + ";top:" + pc(sh + 0.035) + ";width:32%;height:20%;background:" + svgUrl(glintsSvg(light, seed)) + " 0 0/" +
      Math.round(300 * Math.max(0.4, k)) + "px 100% repeat-x", "lwShimmer " + d + "s ease-in-out " + dl + "s infinite alternate");
    s += gl(2, 3.4, 0) + gl(3, 4.6, -2);
    // рассвет у горизонта справа: свет дышит
    if (!light) s += lw("left:62%;top:" + pc(sh - 0.2) + ";width:46%;height:22%;background:radial-gradient(closest-side,rgba(255,160,130,.22),rgba(255,160,130,0))", "lwBreath 11s ease-in-out infinite alternate");
    return s;
  });
}

function aurora(light, k) {
  const refl = light ? "130,214,184" : "70,220,160";
  return twinkle(k, light) + boxes("aurora", (G, wide) => {
    const url = 'url("' + glowFile(light, wide) + '") 0 0/100% 100% no-repeat';
    // тот же занавес отдельным слоем: то разгорается, то тает; второй — колышется от нижней кромки
    return lw("left:0;top:0;width:100%;height:100%;opacity:0;background:" + url, "lwGlow 9s ease-in-out infinite alternate") +
      lw("left:0;top:0;width:100%;height:100%;opacity:0;transform-origin:50% " + pc(G.shore) + ";background:" + url, "lwSway 13s ease-in-out -4s infinite alternate") +
      lw("left:0;top:" + pc(G.shore + 0.01) + ";width:100%;height:" + pc(0.97 - G.shore) + ";background:linear-gradient(180deg,rgba(" + refl + ",0),rgba(" + refl + "," + (light ? 0.16 : 0.12) +
        ") 40%,rgba(" + refl + ",0))", "lwBreath 9s ease-in-out infinite alternate");
  }) + (light ? "" : lw("left:14%;top:8%;width:24%;height:" + Math.max(1, Math.round(2 * k)) + "px;transform-origin:0 50%;opacity:0;background:linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.95))", "lwMeteor 13s linear 3s infinite"));
}

function ocean(light, k) {
  const cloud = light ? "255,255,255" : "16,28,52", halo = light ? "255,214,160" : "220,215,196";
  return twinkle(k, light) + boxes("ocean", (G) => {
    const [mx, my] = light ? G.sun : G.moon, hz = G.horizon;
    let s = "";
    // дорожка переливается: три слоя бликов с разным шагом
    [[2, 2.2, 0], [3, 2.9, -1], [4, 3.7, -2]].forEach(([seed, d, dl]) => { s += lw("left:" + pc(mx - 0.07) + ";top:" + pc(hz + 0.004) + ";width:14%;height:" + pc(1 - hz) + ";background:" +
      svgUrl(glitterSvg(light, seed, 70)) + " 0 0/100% 100% no-repeat", "lwShimmer " + d + "s ease-in-out " + dl + "s infinite alternate"); });
    s += lw("left:" + pc(mx - 0.09) + ";top:" + pc(my - 0.09) + ";width:18%;aspect-ratio:1;border-radius:50%;background:radial-gradient(closest-side,rgba(" + halo + "," + (light ? 0.42 : 0.2) +
      "),rgba(" + halo + ",0))", "lwBreath 8s ease-in-out infinite alternate");
    s += lw("left:" + pc(mx - 0.36) + ";top:" + pc(my + 0.04) + ";width:44%;height:4.5%;background:radial-gradient(50% 50% at 50% 50%,rgba(" + cloud + "," + (light ? 0.5 : 0.65) + "),rgba(" + cloud +
      ",0) 70%)", "lwDrift 80s ease-in-out -20s infinite alternate");
    return s;
  });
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
export const LIVE_CSS = `.sa-live{position:absolute;inset:0;overflow:hidden;pointer-events:none;contain:strict;container-type:size}
.sa-live .lw,.sa-live .lw-box{position:absolute;display:block;pointer-events:none}
.sa-live .lw{will-change:transform,opacity}
.sa-live .lw-wd{display:none}
@container (min-aspect-ratio:${WIDE_FROM}){.sa-live .lw-wd{display:block}.sa-live .lw-sq{display:none}}
@supports not (container-type:size){.sa-live .lw-box{display:none}}
@keyframes lwTwinkle{0%{opacity:.1}100%{opacity:1}}
@keyframes lwBreath{0%{opacity:.3}100%{opacity:1}}
@keyframes lwShimmer{0%{opacity:.05}100%{opacity:.8}}
@keyframes lwPuff{0%{opacity:0;transform:translate(-50%,-50%) scale(.45)}14%{opacity:.95}100%{opacity:0;transform:translate(-170%,-200%) scale(2.6)}}
@keyframes lwGlow{0%{opacity:0}100%{opacity:.55}}
@keyframes lwDrift{0%{transform:translateX(-12%)}100%{transform:translateX(38%)}}
@keyframes lwSway{0%{opacity:0;transform:translateX(-1.6%) skewX(-3deg)}50%{opacity:.45}100%{opacity:.1;transform:translateX(1.6%) skewX(3deg)}}
@keyframes lwMeteor{0%{opacity:0;transform:rotate(17deg) translateX(0)}1.2%{opacity:1}6%{opacity:0;transform:rotate(17deg) translateX(170%)}100%{opacity:0;transform:rotate(17deg) translateX(170%)}}
@keyframes lwBokeh{0%{opacity:0;transform:translate(0,0) scale(.9)}18%{opacity:.75}100%{opacity:0;transform:translate(18%,-140%) scale(1.1)}}
html.sa-calm .sa-live{display:none!important}
html.${REST_CLASS} #sa-live .lw{animation-play-state:paused!important}
@media (prefers-reduced-motion:reduce){.sa-live{display:none!important}}`;

// ── v257 (Доп. 583): матовое стекло над картинкой ─────────────────────────────────────────────────────────────────
// Владелец (запись экрана с Сиянием): «Элементы еле уловимы и почти не читабельны. Это касается всем живых фонов».
// Посчитанные картинки ярче рисунков v254: лучи, блики и ели просвечивали сквозь стекло карточек прямо под текстом.
// Карточкам размытие под собой (backdrop-filter) не даём: оно делает из карточки рамку для «fixed»-слоёв внутри неё
// (шторки, окна), и на слабых телефонах дорого. Вместо этого над картинкой (и над движением) — её же копия, размытая
// и приглушённая: в тёмной темнее, в светлой светлее. Сверху копия прозрачнее (картинку видно над шапкой), ниже —
// почти сплошная: под карточками мягкое пятно цвета, текст читается. Движение видно сквозь неё мягко.
export const FROST_CLASS = "sa-frost";
export const FROST_CSS = `.sa-live{z-index:0}
.sa-frost{position:absolute;inset:-36px;z-index:1;pointer-events:none;background:linear-gradient(rgba(5,7,14,.3),rgba(5,7,14,.3)),var(--sa-scene);
filter:blur(18px) saturate(1.08) brightness(.72);-webkit-mask-image:linear-gradient(180deg,rgba(0,0,0,.24) 0%,rgba(0,0,0,.5) 14%,rgba(0,0,0,.92) 34%);
mask-image:linear-gradient(180deg,rgba(0,0,0,.24) 0%,rgba(0,0,0,.5) 14%,rgba(0,0,0,.92) 34%)}
html.sa-light .sa-frost{background:linear-gradient(rgba(255,255,255,.26),rgba(255,255,255,.26)),var(--sa-scene);filter:blur(18px) saturate(1) brightness(1.01)}`;

/** Матовая копия картинки в сцене (App, #sa-scene): у посчитанных картинок есть, у остальных — нет. */
export function mountFrost(sc, v, doc = typeof document !== "undefined" ? document : null) {
  if (!sc || !doc) return null;
  let el = null;
  for (const ch of sc.children || []) if (ch.classList && ch.classList.contains(FROST_CLASS)) el = ch;
  if (!SCENE_IDS.includes(v)) { if (el) el.remove(); return null; }
  if (!el) { el = doc.createElement("div"); el.className = FROST_CLASS; el.setAttribute("aria-hidden", "true"); sc.appendChild(el); }
  return el;
}

/** Вставить CSS движения и переменные картинок (один раз): App — при запуске, сцена — перед движением. */
export function ensureLiveCss(doc = typeof document !== "undefined" ? document : null) {
  try {
    if (!doc || !doc.head || doc.getElementById("sa-live-css")) return;
    const st = doc.createElement("style"); st.id = "sa-live-css"; st.textContent = LIVE_CSS + "\n" + SCENE_CSS + "\n" + FROST_CSS; doc.head.appendChild(st);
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
