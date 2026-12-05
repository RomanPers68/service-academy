// lib/backdrop.js — v240 (Доп. 566): фон тёмной темы — тёплый (как был), графит или чёрный.
// Владелец: «Фон тёмной темы: тёплый, как сейчас, графит или чёрный» — «Да, давай все».
// Как работает. Под всем приложением — сцена (App.jsx, #sa-scene) и фон корня (T.app): у тёплого — коричневый
// градиент, у графита — холодный серый, у чёрного — чёрный (на OLED-экранах экономит батарею). Карточки и плашки
// полупрозрачные и берут тон фона сами. Золотой свет сверху остаётся, у чёрного — тише. В светлой теме фон один.
// Меняется сразу, без перезапуска: App держит фон в состоянии. Заставка index.html читает выбор сама.
// v246 (Доп. 572): и фон светлой темы — сливки (как был), белый, лён, серый (lightBackdrop, ниже); и картинка под стеклом
// (lib/wallpaper.js): когда она выбрана, сцена и плотные «сценические» слои — картинка (sceneNow, surf, lsurf).
import { pcss, pcolor } from "./palette.js";
import { MATERIALS, SOLIDS, matFill } from "./materials.js";   // v258: и сплошные (пастель)
import { wallOn, wallLayers } from "./wallpaper.js";

export const BG_KEY = "sa_bg";
export const BG_EVENT = "sa:bg";
// v258 (Доп. 584): и синий — к «Ночной пастели» (lib/appearance.js): плотные слои, шторки, чат и столы — глубокий синий
export const BACKDROPS = ["warm", "graphite", "black", "navy", "forest"];   // v259: и «Хвоя»
export const BG_NAMES = { warm: "Тёплый", graphite: "Графит", black: "Чёрный", navy: "Синий", forest: "Хвоя" };

const read = (k) => { try { return typeof localStorage !== "undefined" ? localStorage.getItem(k) : null; } catch (e) { return null; } };
const valid = (v) => (BACKDROPS.includes(v) ? v : "warm");
let BG = valid(read(BG_KEY));
/** Фон тёмной темы сейчас. */
export const backdrop = () => BG;
export function backdropChoice(get = read) { return valid(get(BG_KEY)); }

/** Сохранить и сказать App (перерисовка). */
export function setBackdrop(v) {
  BG = valid(v);
  try { localStorage.setItem(BG_KEY, BG); } catch (e) {}
  try { if (typeof window !== "undefined" && window.dispatchEvent) window.dispatchEvent(new Event(BG_EVENT)); } catch (e) {}
  return BG;
}
/** Только для проверок. */
export function backdropForTest(v) { BG = valid(v); }

// цвета: [сцена и корень (CSS background), сплошной цвет для Telegram, html и body, заставки]
const SCENE = {
  warm: () => pcss("radial-gradient(130% 80% at 50% -5%, rgba(214,170,80,0.10) 0%, rgba(214,170,80,0) 55%), linear-gradient(160deg, #171208 0%, #1C1509 50%, #14110A 100%)"),
  graphite: () => pcss("radial-gradient(130% 80% at 50% -5%, rgba(214,170,80,0.07) 0%, rgba(214,170,80,0) 55%), linear-gradient(160deg, #19191C 0%, #1C1C20 50%, #121215 100%)"),
  black: () => pcss("radial-gradient(130% 80% at 50% -5%, rgba(214,170,80,0.05) 0%, rgba(214,170,80,0) 50%), #000000"),
  navy: () => "radial-gradient(130% 80% at 50% -5%, rgba(150,180,235,0.10) 0%, rgba(150,180,235,0) 55%), linear-gradient(160deg, #16213A 0%, #1A2846 50%, #131C33 100%)",
  forest: () => "radial-gradient(130% 80% at 50% -5%, rgba(176,206,164,0.08) 0%, rgba(176,206,164,0) 55%), linear-gradient(160deg, #1B2620 0%, #1F2C24 50%, #18211C 100%)",   // v259
};
export const SOLID = { warm: "#14110A", graphite: "#121215", black: "#000000", navy: "#141F36", forest: "#1A241F" };
/** Фон сцены и корня для тёмной темы. */
export const sceneOf = (v) => SCENE[valid(v)]();
/** Сплошной цвет фона (Telegram, html, body). */
export const solidOf = (v) => SOLID[valid(v)];
// образцы для выбора и примерки: основа и карточка
export const SWATCH = {
  warm: { a: "#231C11", b: "#120E07" },
  graphite: { a: "#202024", b: "#111114" },
  black: { a: "#0A0A0A", b: "#000000" },
  navy: { a: "#22314F", b: "#121B30" },
  forest: { a: "#2C3D33", b: "#161F1A" },   // v259
};

// ── v242 (Доп. 568): графит и чёрный — на всех экранах и слоях ────────────────────────────────────────────────
// Владелец про «Ночь»: «не везде сработала. В графике и в чате особенно заметно». У части экранов и слоёв свой
// плотный тёплый фон: график, чат, «Живой диалог», столы и их шторки, брифинг, гоу-лист, «Сборка», шторки снизу.
// Тёплый — как был, слово в слово. Графит — нейтрально-серые плотные поверхности, чёрный — чёрные и угольные.
// Как: класс на <html> (sa-bg-graphite, sa-bg-black — только в тёмной теме) для слоёв на переменных CSS
// (BACKDROP_CSS) и surf() для слоёв со стилями в коде. Мелкие золотые акценты (медальоны, значки) — свои.
export const BG_CLASSES = { graphite: "sa-bg-graphite", black: "sa-bg-black", navy: "sa-bg-navy", forest: "sa-bg-forest" };   // v258: и синий; v259: и хвоя
/** Класс фона на <html>: только в тёмной теме и не у тёплого. */
export function applyBgClass(dark, v = BG, lv = LBG) {
  try {
    const cl = document.documentElement.classList;
    for (const k of Object.keys(BG_CLASSES)) cl.toggle(BG_CLASSES[k], !!dark && valid(v) === k);
    for (const k of Object.keys(LBG_CLASSES)) cl.toggle(LBG_CLASSES[k], !dark && lvalid(lv) === k);   // v246: и светлой темы
  } catch (e) {}
}
// плотные поверхности тёмной темы: [графит, чёрный]; у тёплого — своё значение в каждом месте (surf(ключ, тёплое))
const SURF = {
  graphite: { sheet: "#1E1E22", sheetTop: "#2A2A2F", sheetBot: "#1C1C20", flat: "#141417", bubble: "#2A2A2F", chip: "#18181B", noteTop: "#27272C", noteBot: "#1A1A1E" },
  black: { sheet: "#141416", sheetTop: "#1E1E20", sheetBot: "#111112", flat: "#000000", bubble: "#1C1C1E", chip: "#0E0E0F", noteTop: "#1C1C1E", noteBot: "#0F0F10" },
  navy: { sheet: "#1E2C48", sheetTop: "#2A3B5E", sheetBot: "#1B2843", flat: "#141F36", bubble: "#2A3B5E", chip: "#18233C", noteTop: "#26375A", noteBot: "#1A2742" },   // v258
  forest: { sheet: "#23302A", sheetTop: "#2E3E35", sheetBot: "#202C26", flat: "#1A241F", bubble: "#2E3E35", chip: "#1D2822", noteTop: "#2B3A32", noteBot: "#1F2A24" },   // v259
};
/** Плотная поверхность в тёмной теме: у тёплого — warm (как было), у графита и чёрного — своя.
 *  Ключи: scene (фон слоя во весь экран — сцена приложения), sheet, sheetBg (шторка снизу), note (пояснения в уроках),
 *  flat, bubble, chip. */
export function surf(key, warm, v = BG) {
  const m = valid(v);
  if (key === "scene" && wallOn()) return wallLayers(undefined, false);   // v246: картинка под стеклом — и на слоях во весь экран
  if (m === "warm") return warm;
  if (key === "scene") return sceneOf(m);
  if (key === "sheetBg") return "linear-gradient(180deg," + SURF[m].sheetTop + "," + SURF[m].sheetBot + ")";
  if (key === "note") return "linear-gradient(150deg, " + SURF[m].noteTop + " 0%, " + SURF[m].noteBot + " 100%)";
  return SURF[m][key] != null ? SURF[m][key] : warm;
}
// ── v250 (Доп. 576): плотные тёплые фоны прямо в коде экранов — под графит и чёрный (bsurf) ──────────────────────────
// Владелец (чёрный фон): «Вкладка в «Мой прогресс», не меняем тему на выбранную», карточка сотрудника, уроки, «Твоя
// роль. Тапни», аналитика, подсказки. У этих мест свой плотный коричневый фон в коде, мимо surf(). Теперь такие строки
// обёрнуты в bsurf (tools/claude/surface-wrap.mjs): у тёплого фона и в светлой теме — как были, слово в слово; у графита и
// чёрного каждый плотный тёмный тёплый цвет становится нейтральным той же яркости (графит — чуть светлее и с холодком,
// чёрный — темнее). Прозрачность, светлые и яркие цвета (золото, акценты) не трогаются.
let SURF_DARK = (() => { try { return typeof localStorage === "undefined" || localStorage.getItem("sa_a11y") !== "1"; } catch (e) { return true; } })();
/** Тёмная ли тема сейчас (App говорит при каждой отрисовке, до экранов). */
export function setSurfDark(dark) { SURF_DARK = !!dark; }
const BS_TOKEN = /#([0-9a-fA-F]{6})\b|rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)/g;
const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
const delin = (y) => { const v = y <= 0.0031308 ? 12.92 * y : 1.055 * Math.pow(y, 1 / 2.4) - 0.055; return Math.max(0, Math.min(255, Math.round(v * 255))); };
/** Плотный тёмный тёплый: тёмный (светлота до 30%), тёплого оттенка (15–65°), не серый, непрозрачность от 0,45. */
export function darkWarm(r, g, b, a = 1) {
  if (a < 0.45) return false;
  const R = r / 255, G = g / 255, B = b / 255, mx = Math.max(R, G, B), mn = Math.min(R, G, B), l = (mx + mn) / 2;
  if (l > 0.3 || l < 0.02 || mx === mn) return false;
  const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  let h = mx === R ? (G - B) / d + (G < B ? 6 : 0) : mx === G ? (B - R) / d + 2 : (R - G) / d + 4; h *= 60;
  return s >= 0.12 && h >= 15 && h <= 65;
}
const BS_MEMO = new Map();
/** Плотный тёплый фон под выбранный фон тёмной темы: строка с цветами (сплошной, градиент) — та же строка, где плотные
 *  тёмные тёплые цвета стали нейтральными. У тёплого и в светлой теме — как есть. */
export function bsurf(c, v = BG, dark = SURF_DARK) { return bconv(c, v, dark, false); }
/** То же для вуали и затемнения поверх фото (под словом, под кнопкой): прозрачность не важна, тёплый тёмный оттенок
 *  становится нейтральным и у лёгких слоёв градиента. У тёплого и в светлой теме — как есть. */
export function bveil(c, v = BG, dark = SURF_DARK) { return bconv(c, v, dark, true); }
function bconv(c, v, dark, any) {
  if (typeof c !== "string" || !dark) return c;
  const m = valid(v);
  if (m === "warm") return c;
  const key = m + (any ? "\u0002" : "\u0001") + c, hit = BS_MEMO.get(key);
  if (hit !== undefined) return hit;
  const out = c.replace(BS_TOKEN, (tok, hex, r, g, b, a) => {
    let R, G, B, A = 1;
    if (hex) { R = parseInt(hex.slice(0, 2), 16); G = parseInt(hex.slice(2, 4), 16); B = parseInt(hex.slice(4, 6), 16); } else { R = +r; G = +g; B = +b; if (a != null) A = +a; }
    if (!darkWarm(R, G, B, any ? 1 : A)) return tok;
    const y = 0.2126 * lin(R) + 0.7152 * lin(G) + 0.0722 * lin(B);
    const q = delin(y * (m === "black" ? 0.6 : 1.1)), qb = Math.min(255, q + (m === "black" ? 2 : 4));
    // v258: у синего — тот же свет, но синий: красного меньше, синего больше
    const rgb = m === "navy" ? [Math.round(q * 0.74), Math.round(q * 0.9), Math.min(255, Math.round(q * 1.36) + 6)]
      : m === "forest" ? [Math.round(q * 0.84), Math.min(255, Math.round(q * 1.12) + 2), Math.round(q * 0.95)] : [q, q, qb];   // v259: у хвои — зеленее
    if (hex) return "#" + rgb.map((x) => x.toString(16).padStart(2, "0")).join("").toUpperCase();
    return a != null ? "rgba(" + rgb.join(",") + "," + a + ")" : "rgb(" + rgb.join(",") + ")";
  });
  BS_MEMO.set(key, out);
  return out;
}

// v250: стекло карточек у видов со своим материалом карточек — «Матовое стекло», «Неон», «Контур» (тёмная тема).
// Владелец: «Вкладка в «Мой прогресс», не меняем тему на выбранную😉», «Ну и уроки тоже остаются в золоте😉». У этих видов
// карточки с меткой data-lens-card уже своего материала (ui/look-skins.js: CARD), а карточки на стилях T (modCard,
// lessCard, roleCard: плитки «Моего прогресса», задания дня, допуск наставника) и ещё пара мест со своим золотым стеклом
// в коде оставались золотыми. bglass() отдаёт им стекло вида. У «Линзы», «Классики», «Бумаги», «Латуни» и в светлой
// теме — как было. Награды (звезда недели, главная награда «Пути мастера») — золотые в любом виде.
export const SKIN_GLASS = {
  frost: "linear-gradient(180deg,rgba(255,255,255,0.05),rgba(255,255,255,0.012)),rgba(255,255,255,0.06)",
  neon: "rgba(0,0,0,0.34)",
  line: "transparent",
};
// v252 (Доп. 578): мрамор, дерево, бархат — свой материал и у карточек на стилях T, в тёмной и в светлой теме. Бархат
// в цвет акцента: считаем при первом обращении, когда палитра уже выбрана (lib/palette.js читает её при загрузке)
export const SKIN_GLASS_LIGHT = {};
const MAT_MEMO = new Map();
const matOnce = (k, light) => { const acc = light ? pcolor("#8B6A30") : pcolor("#D6B266"), key = k + (light ? "|l|" : "|d|") + acc;
  if (!MAT_MEMO.has(key)) MAT_MEMO.set(key, matFill(k, light, acc)); return MAT_MEMO.get(key); };
for (const k of MATERIALS) {
  Object.defineProperty(SKIN_GLASS, k, { enumerable: true, get: () => matOnce(k, false) });
  Object.defineProperty(SKIN_GLASS_LIGHT, k, { enumerable: true, get: () => matOnce(k, true) });
}
// v258 (Доп. 584): и «Пастель» — сплошные карточки (синие в тёмной, белые в светлой) и на стилях T
for (const k of SOLIDS) {
  Object.defineProperty(SKIN_GLASS, k, { enumerable: true, get: () => matOnce(k, false) });
  Object.defineProperty(SKIN_GLASS_LIGHT, k, { enumerable: true, get: () => matOnce(k, true) });
}
let SURF_SKIN = null;
/** Вид сейчас (App говорит при каждой отрисовке, до экранов). */
export function setSurfSkin(look) { SURF_SKIN = SKIN_GLASS[look] ? look : null; }
/** Золотое стекло карточки — стеклом вида, если у вида своё (тёмная тема); иначе как есть. */
export function bglass(c, look = SURF_SKIN, dark = SURF_DARK) { return dark && SKIN_GLASS[look] ? SKIN_GLASS[look] : c; }
/** v252: то же в светлой теме — только у материалов (мрамор, дерево, бархат); стекло, неон и контур там как были. */
export function bglassLight(c, look = SURF_SKIN) { return SKIN_GLASS_LIGHT[look] ? SKIN_GLASS_LIGHT[look] : c; }

// v250: то же для правил CSS (стили по классам: «Новый значок», шаги урока, шапка графика…). Каждый лист стилей на
// странице просматривается один раз; для правил с плотным тёмным тёплым фоном пишутся правила-двойники под
// html.sa-bg-graphite и html.sa-bg-black (те же селекторы, фон через bsurf) в свой <style id="sa-bsurf-css">. Новые листы
// (экраны грузятся частями) — по мере появления: наблюдатель за <head> и bsurfCssScan() при смене экрана (App).
const BS_SEEN = typeof WeakSet !== "undefined" ? new WeakSet() : null;
const BS_PROPS = ["background-color", "background-image"];
/** Селектор под класс фона: «html.x .a» → «html.cls.x .a», «.a» → «html.cls .a»; списки через запятую — каждый. */
export function bsurfSel(sel, cls) {
  return sel.split(/,(?![^()]*\))/).map((x) => {
    const t = x.trim(), m = /^html((?:[.#:[][^\s>+~]*)?)([\s\S]*)$/.exec(t);
    return m ? "html." + cls + m[1] + m[2] : "html." + cls + " " + t;
  }).join(",");
}
/** Правила-двойники для списка правил CSS (CSSRuleList или массив с selectorText/style). */
export function bsurfCssFor(rules) {
  let css = "";
  for (const r of Array.from(rules || [])) {
    if (r && r.cssRules && !r.selectorText) {   // @media, @supports — внутрь, с тем же условием
      const inner = bsurfCssFor(r.cssRules);
      const cond = r.conditionText || (r.media && r.media.mediaText) || "";
      if (inner && cond) css += (r.constructor && /Supports/.test(r.constructor.name) ? "@supports " : "@media ") + cond + "{" + inner + "}";
      continue;
    }
    const sel = r && r.selectorText, st = r && r.style;
    // v252: и правила видов (sa-lk-…): у мрамора, дерева, бархата свой плотный цвет, на графите и чёрном он тот же
    if (!sel || !st || /sa-bg-(graphite|black|navy|forest)/.test(sel) || /sa-lk-/.test(sel)) continue;
    for (const mode of ["graphite", "black", "navy", "forest"]) {   // v258: и синий; v259: и хвоя
      const decl = [];
      for (const p of BS_PROPS) {
        const v = st.getPropertyValue(p);
        if (!v) continue;
        // слой без картинки в длинной записи — «initial»: в списке слоёв так писать нельзя, правило бы не сработало
        const nv = bsurf(v, mode, true).replace(/(^|,\s*)initial(?=\s*(,|$))/g, "$1none");
        if (nv !== v.replace(/(^|,\s*)initial(?=\s*(,|$))/g, "$1none")) decl.push(p + ":" + nv + (st.getPropertyPriority(p) ? "!important" : ""));
      }
      if (decl.length) css += bsurfSel(sel, "sa-bg-" + mode) + "{" + decl.join(";") + "}";
    }
  }
  return css;
}
let BS_EL = null, BS_T = 0;
/** Просмотреть новые листы стилей и дописать двойники. */
export function bsurfCssScan() {
  if (typeof document === "undefined" || !BS_SEEN) return;
  try {
    if (!BS_EL || !BS_EL.isConnected) { BS_EL = document.getElementById("sa-bsurf-css") || document.createElement("style"); BS_EL.id = "sa-bsurf-css"; if (!BS_EL.isConnected) document.head.appendChild(BS_EL); }
    let add = "";
    for (const sh of Array.from(document.styleSheets)) {
      if (sh.ownerNode === BS_EL || BS_SEEN.has(sh)) continue;
      BS_SEEN.add(sh);
      try { add += bsurfCssFor(sh.cssRules); } catch (e) {}
    }
    if (add) BS_EL.textContent += add;
    if (BS_EL.nextSibling) document.head.appendChild(BS_EL);   // двойники — последними
  } catch (e) {}
}
/** Включить: сразу и при каждом новом листе в <head>. */
export function watchBsurfCss() {
  if (typeof document === "undefined" || typeof MutationObserver === "undefined") return;
  bsurfCssScan();
  try { new MutationObserver(() => { clearTimeout(BS_T); BS_T = setTimeout(bsurfCssScan, 60); }).observe(document.head, { childList: true }); } catch (e) {}
}

/** Шторка снизу в тёмной теме: фон и основа (у тёплого — как были). */
export const sheetDark = (v = BG) => ({ bg: surf("sheetBg", "linear-gradient(180deg,#2E2312,#1E170C)", v), base: surf("sheet", "#241B0E", v) });
// слои на переменных CSS: чат и «Живой диалог» (.sa-dlg), столы, их шторки и листы (.tb, .tbm, .tbv)
export const BACKDROP_CSS = pcss`
html.sa-bg-graphite .sa-dlg:not(.lt){--bg:#121215;--bg-2:#1C1C20;--glow:rgba(214,170,80,0.07);--head:rgba(20,20,23,0.97);
  --in:#2A2A2F;--react-bg:#2A2A2F;--card:rgba(30,30,34,0.95);--coach:rgba(28,28,32,0.95);--svc:rgba(0,0,0,0.45);
  --pane:linear-gradient(180deg,#25252A,#19191D)}
html.sa-bg-black .sa-dlg:not(.lt){--bg:#000000;--bg-2:#000000;--glow:rgba(214,170,80,0.05);--head:rgba(0,0,0,0.97);
  --in:#1C1C1E;--react-bg:#1C1C1E;--card:rgba(22,22,24,0.96);--coach:rgba(20,20,22,0.96);--svc:rgba(44,44,46,0.8);
  --pane:linear-gradient(180deg,#161618,#0A0A0B)}
html.sa-bg-graphite .tb,html.sa-bg-graphite .tbm,html.sa-bg-graphite .tbv{--bg:#121215;--bg-2:#1C1C20;--glow:rgba(214,170,80,0.08);
  --bar:#141417;--sheet:#1E1E22;--mk-bg:#1E1E22;--chip-bg:#18181B;--scrim:rgba(0,0,0,0.62);
  --sheet-bg:linear-gradient(180deg,rgba(42,42,47,0.98),rgba(26,26,30,0.98))}
html.sa-bg-black .tb,html.sa-bg-black .tbm,html.sa-bg-black .tbv{--bg:#000000;--bg-2:#000000;--glow:rgba(214,170,80,0.05);
  --bar:#000000;--sheet:#141416;--mk-bg:#141416;--chip-bg:#0E0E0F;--scrim:rgba(0,0,0,0.7);
  --sheet-bg:linear-gradient(180deg,rgba(30,30,32,0.98),rgba(14,14,15,0.98))}
html.sa-bg-navy .sa-dlg:not(.lt){--bg:#141F36;--bg-2:#1C2A47;--glow:rgba(150,180,235,0.08);--head:rgba(20,30,52,0.97);
  --in:#2A3B5E;--react-bg:#2A3B5E;--card:rgba(32,46,76,0.95);--coach:rgba(30,43,72,0.95);--svc:rgba(0,0,0,0.4);
  --pane:linear-gradient(180deg,#263759,#1A2742)}
html.sa-bg-navy .tb,html.sa-bg-navy .tbm,html.sa-bg-navy .tbv{--bg:#141F36;--bg-2:#1C2A47;--glow:rgba(150,180,235,0.08);
  --bar:#16223B;--sheet:#1E2C48;--mk-bg:#1E2C48;--chip-bg:#18233C;--scrim:rgba(4,8,20,0.62);
  --sheet-bg:linear-gradient(180deg,rgba(42,59,94,0.98),rgba(27,40,67,0.98))}
html.sa-bg-forest .sa-dlg:not(.lt){--bg:#1A241F;--bg-2:#22302A;--glow:rgba(176,206,164,0.07);--head:rgba(24,34,29,0.97);
  --in:#2E3E35;--react-bg:#2E3E35;--card:rgba(38,52,44,0.95);--coach:rgba(36,49,42,0.95);--svc:rgba(0,0,0,0.4);
  --pane:linear-gradient(180deg,#2B3A32,#1F2A24)}
html.sa-bg-forest .tb,html.sa-bg-forest .tbm,html.sa-bg-forest .tbv{--bg:#1A241F;--bg-2:#22302A;--glow:rgba(176,206,164,0.07);
  --bar:#1C2721;--sheet:#23302A;--mk-bg:#23302A;--chip-bg:#1D2822;--scrim:rgba(6,12,9,0.62);
  --sheet-bg:linear-gradient(180deg,rgba(46,62,53,0.98),rgba(32,44,38,0.98))}
`;

// ── v246 (Доп. 572): фон светлой темы — сливки (как был), белый, лён, серый ────────────────────────────────────────
// Владелец: из восьми идей — «Фон в светлой теме: белый, лён, светло-серый» («По классике, все 8»). Как у тёмной: сцена
// и корень (App), класс на <html> (sa-lbg-*, только в светлой теме) для слоёв на переменных CSS (чат, «Живой диалог»,
// столы) и lsurf() для слоёв со стилями в коде. Сливки — как были, слово в слово. Карточки полупрозрачные: берут тон
// фона сами. Лён — с еле заметной фактурой ткани.
export const LBG_KEY = "sa_bg_light";
export const LIGHT_BGS = ["cream", "white", "linen", "gray"];
export const LBG_NAMES = { cream: "Сливки", white: "Белый", linen: "Лён", gray: "Серый" };
const lvalid = (v) => (LIGHT_BGS.includes(v) ? v : "cream");
let LBG = lvalid(read(LBG_KEY));
/** Фон светлой темы сейчас. */
export const lightBackdrop = () => LBG;
/** Сохранить (сливки — ключ убирается, как было) и сказать App тем же событием, что фон тёмной. */
export function setLightBackdrop(v) {
  LBG = lvalid(v);
  try { if (LBG === "cream") localStorage.removeItem(LBG_KEY); else localStorage.setItem(LBG_KEY, LBG); } catch (e) {}
  try { if (typeof window !== "undefined" && window.dispatchEvent) window.dispatchEvent(new Event(BG_EVENT)); } catch (e) {}
  return LBG;
}
/** Только для проверок. */
export function lightBackdropForTest(v) { LBG = lvalid(v); }
// [основа, свет сверху, второй тон слоёв, полоса, шапка, образец a/b]
const LT = {
  cream: { base: "#E8DEC8", glow: "255,251,240", ga: 0.9, bg2: "#EFE6D3", bar: "#F0E8D6", head: "rgba(246,239,224,0.97)", a: "#F5EEDF", b: "#E8DEC8" },
  white: { base: "#F3F1EC", glow: "255,255,255", ga: 0.95, bg2: "#F8F7F3", bar: "#FAF9F6", head: "rgba(250,249,246,0.97)", a: "#FDFCFA", b: "#EFEDE7",
    sheet: "linear-gradient(180deg,#FFFFFF,#F7F6F2)" },
  linen: { base: "#E4DED2", glow: "251,248,241", ga: 0.85, bg2: "#ECE7DE", bar: "#EEE9E0", head: "rgba(241,237,229,0.97)", a: "#EFEAE1", b: "#E0D9CB", tex: true,
    sheet: "linear-gradient(180deg,#F3EFE8,#EAE4D9)" },
  gray: { base: "#E2E3E3", glow: "255,255,255", ga: 0.85, bg2: "#EBECEC", bar: "#EEEFEF", head: "rgba(242,243,243,0.97)", a: "#F1F2F2", b: "#DDDEDE",
    sheet: "linear-gradient(180deg,#F6F7F7,#ECEDED)" },
};
// v260 (Доп. 586): sheet — шторки со своим фоном в коде (день в графике, «Кто со мной», значок в «Пути мастера»): у белого,
// льна и серого — свои, не сливочные (lsurf("sheet", …))
// фактура льна: тонкие нити вдоль и поперёк
const LINEN = "repeating-linear-gradient(0deg, rgba(110,92,64,0.035) 0px, rgba(110,92,64,0.035) 1px, rgba(110,92,64,0) 1px, rgba(110,92,64,0) 3px), " +
  "repeating-linear-gradient(90deg, rgba(110,92,64,0.03) 0px, rgba(110,92,64,0.03) 1px, rgba(110,92,64,0) 1px, rgba(110,92,64,0) 4px)";
/** Сцена и корень светлой темы (у сливок — как было, слово в слово). */
export function lightSceneOf(v) {
  const x = LT[lvalid(v)];
  return "radial-gradient(130% 80% at 50% -5%, rgba(" + x.glow + "," + x.ga + ") 0%, rgba(" + x.glow + ",0) 55%), " + (x.tex ? LINEN + ", " : "") + x.base;
}
/** Сплошной цвет светлой темы (Telegram, html, body). */
export const lightSolidOf = (v) => LT[lvalid(v)].base;
/** Образцы светлых фонов для выбора и примерки. */
export const LSWATCH = Object.fromEntries(LIGHT_BGS.map((k) => [k, { a: LT[k].a, b: LT[k].b }]));
export const LBG_CLASSES = { white: "sa-lbg-white", linen: "sa-lbg-linen", gray: "sa-lbg-gray" };
/** Плотная поверхность светлой темы: у сливок — cream (как было), у остальных — своя. Ключи: scene (слой во весь экран;
 *  с картинкой под стеклом — картинка), bg, bg2, bar, head; v260 — и sheet (шторка). */
export function lsurf(key, cream, lv = LBG) {
  if (key === "scene" && wallOn()) return wallLayers(undefined, true);
  const m = lvalid(lv);
  if (m === "cream") return cream;
  if (key === "scene") return lightSceneOf(m);
  if (key === "bg") return LT[m].base;
  return LT[m][key] != null ? LT[m][key] : cream;
}
/** Фон под всем приложением сейчас: картинка под стеклом, иначе фон темы. */
export const sceneNow = (light, v = BG, lv = LBG) => (wallOn() ? wallLayers(undefined, !!light) : light ? lightSceneOf(lv) : sceneOf(v));
// слои на переменных CSS в светлой теме: чат и «Живой диалог» (.sa-dlg.lt), столы (.tb, .tbm, .tbv)
export const LBACKDROP_CSS = ["white", "linen", "gray"].map((k) => {
  const x = LT[k], sel = "html.sa-light." + LBG_CLASSES[k];
  return sel + " .sa-dlg.lt{--bg:" + x.base + ";--bg-2:" + x.bg2 + ";--glow:rgba(" + x.glow + ",0.85);--head:" + x.head + ";--pane:linear-gradient(180deg," + x.a + "," + x.bg2 + ")}\n" +
    sel + " .tb," + sel + " .tbm," + sel + " .tbv{--bg:" + x.base + ";--bg-2:" + x.bg2 + ";--glow:rgba(" + x.glow + ",0.85);--bar:" + x.bar + "}\n" +
    // v260 (Доп. 586): и шторки столов и смен (день в графике, «Кто со мной»): лист, метки и фишки — в тон фона, не сливочные
    sel + " .tb," + sel + " .tbm," + sel + " .tbv{--sheet:" + x.a + ";--mk-bg:" + x.a + ";--chip-bg:" + x.bg2 + ";--sheet-bg:linear-gradient(180deg," + x.a + "," + x.bg2 + ")}\n" +
    // v260 (Доп. 586): прилипшая шапка трека, кнопка «к уроку» и подсказка шага — в цвет своего фона, а не сливочные
    sel + " .tbp-pin," + sel + " .tbp-go{background:" + x.head + "}\n" + sel + " .tbp-peek," + sel + " .tbp-peek .ar{background:" + x.a + "}";
}).join("\n");
