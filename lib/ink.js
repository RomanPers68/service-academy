// lib/ink.js — v258 (Доп. 584): холодные чернила к «Пастели».
// Владелец принял макеты «Пастели» («Оба прекрасны☺️ Делаем😉»): текст там синий (в светлой теме) и голубовато-белый
// (в тёмной). В приложении текст тёплый — коричневый, бежевый, кремовый, и эти цвета записаны в коде экранов сотнями.
// Перекрашивать каждый — трогать тысячи строк, поэтому так: пока вид «Пастель», у видимого текста и значков тёплые
// нейтральные тона («чернила») заменяются холодными той же светлоты (и при цвете «Небо»: синим акцентам — синие подписи).
// Акценты палитры, медали, треки, красное и зелёное —
// свои (они цветные, а не нейтральные); чисто белое и чисто чёрное — тоже.
// Как: смотрим вычисленный цвет — у элементов с текстом (и полей ввода) цвет текста, у фигур SVG обводку и заливку — и
// кладём холодный поверх (!important в style элемента). Новое на экране (смена экрана, шторка, сообщение) перекрашивается
// сразу, до показа: наблюдатель за изменениями страницы, его ответ приходит раньше отрисовки. Своё приложение меняет —
// чернила смотрят заново. Ушли из «Пастели» — всё возвращается как было.
// inkFor — чистая функция (тесты в Node), остальное — в браузере.

// ── цвет: sRGB ↔ OKLCH ──
const toLin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
const toSrgb = (x) => { const v = x <= 0.0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - 0.055; return Math.max(0, Math.min(255, Math.round(v * 255))); };
function oklch(R, G, B) {
  const r = toLin(R), g = toLin(G), b = toLin(B);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, Bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return { L, C: Math.hypot(A, Bb), h: ((Math.atan2(Bb, A) * 180) / Math.PI + 360) % 360 };
}
function linOf(L, C, h) {
  const a = C * Math.cos((h * Math.PI) / 180), b = C * Math.sin((h * Math.PI) / 180);
  const l = Math.pow(L + 0.3963377774 * a + 0.2158037573 * b, 3), m = Math.pow(L - 0.1055613458 * a - 0.0638541728 * b, 3), s = Math.pow(L - 0.0894841775 * a - 1.291485548 * b, 3);
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
}
const inGamut = (v) => v.every((x) => x >= -1e-4 && x <= 1 + 1e-4);

export const INK_HUE = 258;   // синий «Пастели» (#233F66 — оттенок 258 в OKLCH)
// v259: «Клякса» — чернила примера владельца (#19162B — оттенок 289): темнее и почти без цвета; только в светлой теме
export const BLOT_HUE = 289;
let TONE = "sky";
/** Тёплый нейтральный тон (коричневый, бежевый, кремовый, серый) — да; цветной, чисто белый и чисто чёрный — нет. */
export function warmNeutral(R, G, B) {
  const o = oklch(R, G, B);
  if (o.L > 0.975 || o.L < 0.08) return false;
  if (o.C >= 0.07) return false;
  return o.C < 0.015 || (o.h >= 40 && o.h <= 112);
}
/** Холодный тон для тёплого нейтрального: та же светлота (в светлой теме чуть светлее — синий виден), оттенок синий,
 *  насыщенность — у тёмных больше (тёмно-синий), у светлых меньше (голубовато-белый). [r, g, b] или null. */
export function inkTone(R, G, B, dark, tone = TONE) {
  if (!warmNeutral(R, G, B)) return null;
  const o = oklch(R, G, B);
  if (tone === "blot") {
    if (dark) return null;
    const L = Math.max(0.12, o.L * 0.88); let C = 0.028 + 0.04 * (1 - o.L), v = linOf(L, C, BLOT_HUE);
    for (let i = 0; i < 12 && !inGamut(v); i++) { C *= 0.8; v = linOf(L, C, BLOT_HUE); }
    return v.map((x) => toSrgb(Math.min(1, Math.max(0, x))));
  }
  const L = dark ? Math.min(0.965, o.L + 0.015) : Math.min(0.9, o.L * 1.1 + 0.035);
  let C = dark ? 0.014 + 0.055 * (1 - o.L) : 0.012 + 0.085 * (1 - o.L);
  let v = linOf(L, C, INK_HUE);
  for (let i = 0; i < 12 && !inGamut(v); i++) { C *= 0.8; v = linOf(L, C, INK_HUE); }
  return v.map((x) => toSrgb(Math.min(1, Math.max(0, x))));
}
const RGB = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/;
const memo = new Map();
/** Вычисленный цвет («rgb(…)», «rgba(…)») → холодный в том же виде или null (не трогать). */
export function inkFor(c, dark) {
  if (typeof c !== "string") return null;
  const key = (dark ? "d" : "l") + TONE + c, hit = memo.get(key);
  if (hit !== undefined) return hit;
  let out = null;
  const m = RGB.exec(c.trim());
  if (m && !(m[4] != null && parseFloat(m[4]) === 0)) {
    const t = inkTone(+m[1], +m[2], +m[3], dark);
    if (t) out = m[4] != null ? "rgba(" + t.join(", ") + ", " + m[4] + ")" : "rgb(" + t.join(", ") + ")";
  }
  if (memo.size > 4000) memo.clear();
  memo.set(key, out);
  return out;
}

/** То же для "#RRGGBB" (примерка «Внешнего вида» красит свой текст сама): холодный "#RRGGBB" или тот же цвет. */
export function inkHex(hex, dark, tone = TONE) {
  const m = /^#([0-9a-fA-F]{6})$/.exec(hex || "");
  if (!m) return hex;
  const n = parseInt(m[1], 16), t = inkTone(n >> 16, (n >> 8) & 255, n & 255, dark, tone === true ? "sky" : tone);
  return t ? "#" + t.map((x) => x.toString(16).padStart(2, "0")).join("").toUpperCase() : hex;
}

// ── в браузере ──
// не трогаем: медали и эмблемы (их серебро — смысл), картинки; data-ink-keep — своё
const SKIP = "[data-ink-keep],[data-emb],.de-medal,img,video,canvas,iframe";
const SHAPES = new Set(["path", "circle", "rect", "line", "polyline", "polygon", "ellipse", "text", "tspan"]);
const FIELDS = new Set(["input", "textarea", "select"]);
const ST = typeof WeakMap !== "undefined" ? new WeakMap() : null;   // элемент → { mine: {свойство: наше}, orig: {свойство: [было, важность]}, seen }
let ON = false, DARK = false, MO = null;

/** Что у элемента красить: "text" (цвет текста), "svg" (обводка и заливка) или null. */
function kindOf(el) {
  if (!el || el.nodeType !== 1) return null;
  if (el.closest && el.closest(SKIP)) return null;
  const tag = el.localName;
  if (typeof SVGElement !== "undefined" && el instanceof SVGElement) return SHAPES.has(tag) ? "svg" : null;
  if (FIELDS.has(tag)) return "text";
  for (let n = el.firstChild; n; n = n.nextSibling) if (n.nodeType === 3 && n.nodeValue && n.nodeValue.trim()) return "text";
  return null;
}
const PROPS = { text: ["color"], svg: ["stroke", "fill"] };
const seenOf = (el) => el.style.color + "|" + el.style.stroke + "|" + el.style.fill;
function restore(el, p, st) {
  const o = st.orig[p] || ["", ""];
  if (o[0]) el.style.setProperty(p, o[0], o[1]); else el.style.removeProperty(p);
  delete st.mine[p];
}
/** Перекрасить элементы (deep — и всё внутри). Три шага: вернуть своё (чтобы прочесть настоящий цвет), прочесть, записать —
 *  чтение одно на всех, без дёрганья раскладки. */
const STAT = { passes: 0, ms: 0, painted: 0, maxMs: 0 };
/** Сколько раз и как долго перекрашивали (для проверок скорости). */
export const inkStats = () => ({ ...STAT });
function paint(roots, deep) {
  if (!ST) return;
  const t0 = typeof performance !== "undefined" ? performance.now() : 0;
  const els = [];
  const add = (el) => { if (el && el.nodeType === 1) els.push(el); };
  for (const r of roots) { add(r); if (deep && r.nodeType === 1 && r.getElementsByTagName) { const all = r.getElementsByTagName("*"); for (let i = 0; i < all.length; i++) els.push(all[i]); } }
  const work = [];
  for (const el of els) {
    const k = kindOf(el), st = ST.get(el);
    if (st) for (const p of Object.keys(st.mine)) {
      const cur = el.style.getPropertyValue(p);
      if (cur === st.mine[p]) restore(el, p, st);   // наше — вернуть как было, цвет прочтём заново
      else { st.orig[p] = [cur, el.style.getPropertyPriority(p)]; delete st.mine[p]; }   // приложение поменяло — это и есть «как было»
    }
    if (k) work.push([el, k]);
  }
  const reads = work.map(([el, k]) => { const cs = getComputedStyle(el); return [el, PROPS[k].map((p) => [p, cs.getPropertyValue(p)])]; });
  for (const [el, vals] of reads) {
    let st = ST.get(el);
    for (const [p, val] of vals) {
      const v = inkFor(val, DARK);
      if (!v) continue;
      if (!st) { st = { mine: {}, orig: {}, seen: "" }; ST.set(el, st); }
      if (!(p in st.orig) || st.mine[p] == null) st.orig[p] = [el.style.getPropertyValue(p), el.style.getPropertyPriority(p)];
      el.style.setProperty(p, v, "important");
      st.mine[p] = el.style.getPropertyValue(p);
    }
    if (!st) { st = { mine: {}, orig: {}, seen: "" }; ST.set(el, st); }
    st.seen = seenOf(el);
  }
  const dt = typeof performance !== "undefined" ? performance.now() - t0 : 0;
  STAT.passes++; STAT.ms += dt; STAT.painted += reads.length; if (dt > STAT.maxMs) STAT.maxMs = dt;
}
const BIG = 400;   // смена класса у большого блока — перекрашиваем только его самого (класс цвет вложенного меняет редко)
function onChange(recs) {
  const deep = [], flat = [];
  for (const r of recs) {
    if (r.type === "childList") {
      for (const n of r.addedNodes) { if (n.nodeType === 1) deep.push(n); else if (n.nodeType === 3 && n.parentElement) flat.push(n.parentElement); }
    } else if (r.type === "attributes") {
      const el = r.target;
      if (r.attributeName === "class") { if (el.getElementsByTagName && el.getElementsByTagName("*").length <= BIG) deep.push(el); else flat.push(el); }
      else if (r.attributeName === "style") { const st = ST && ST.get(el); if (!st || st.seen !== seenOf(el)) flat.push(el); }
      else flat.push(el);   // stroke, fill у значка
    }
  }
  if (deep.length) paint(deep, true);
  if (flat.length) paint(flat, false);
  if (MO) MO.takeRecords();   // свои записи — не новость
}

/** Включить (dark — тёмная тема). Повторно с той же темой — ничего; с другой — заново. */
export function startInk(dark, tone = "sky") {
  if (typeof document === "undefined" || !document.body || !ST) return false;
  if (ON && DARK === !!dark && TONE === tone) return true;
  if (ON) stopInk();
  ON = true; DARK = !!dark; TONE = tone;
  try { document.documentElement.classList.add(INK_CLASS); } catch (e) {}
  paint([document.body], true);
  if (typeof MutationObserver !== "undefined") {
    MO = new MutationObserver(onChange);
    MO.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["style", "class", "stroke", "fill"] });
  }
  return true;
}
/** Выключить: всё, что перекрасили, — как было. */
export function stopInk() {
  if (!ON) return;
  ON = false;
  if (MO) { MO.disconnect(); MO = null; }
  try { document.documentElement.classList.remove(INK_CLASS); } catch (e) {}
  if (typeof document === "undefined" || !document.body) return;
  const all = document.body.getElementsByTagName("*");
  for (let i = 0; i < all.length; i++) {
    const el = all[i], st = ST.get(el);
    if (!st) continue;
    for (const p of Object.keys(st.mine)) if (el.style.getPropertyValue(p) === st.mine[p]) restore(el, p, st);
    ST.delete(el);
  }
}
export const INK_CLASS = "sa-ink";
/** Чернила включены? */
export const inkOn = () => ON;
/** Холодные чернила: в виде «Пастель» и при цвете «Небо» (синие акценты — синие и подписи). */
export const inkLook = (look, palette = null) => (look === "blot" ? "blot" : look === "pastel" || palette === "sky" ? "sky" : null);   // v259: и тон
