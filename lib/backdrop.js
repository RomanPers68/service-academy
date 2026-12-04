// lib/backdrop.js — v240 (Доп. 566): фон тёмной темы — тёплый (как был), графит или чёрный.
// Владелец: «Фон тёмной темы: тёплый, как сейчас, графит или чёрный» — «Да, давай все».
// Как работает. Под всем приложением — сцена (App.jsx, #sa-scene) и фон корня (T.app): у тёплого — коричневый
// градиент, у графита — холодный серый, у чёрного — чёрный (на OLED-экранах экономит батарею). Карточки и плашки
// полупрозрачные и берут тон фона сами. Золотой свет сверху остаётся, у чёрного — тише. В светлой теме фон один.
// Меняется сразу, без перезапуска: App держит фон в состоянии. Заставка index.html читает выбор сама.
// v246 (Доп. 572): и фон светлой темы — сливки (как был), белый, лён, серый (lightBackdrop, ниже); и картинка под стеклом
// (lib/wallpaper.js): когда она выбрана, сцена и плотные «сценические» слои — картинка (sceneNow, surf, lsurf).
import { pcss } from "./palette.js";
import { wallOn, wallLayers } from "./wallpaper.js";

export const BG_KEY = "sa_bg";
export const BG_EVENT = "sa:bg";
export const BACKDROPS = ["warm", "graphite", "black"];
export const BG_NAMES = { warm: "Тёплый", graphite: "Графит", black: "Чёрный" };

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
};
export const SOLID = { warm: "#14110A", graphite: "#121215", black: "#000000" };
/** Фон сцены и корня для тёмной темы. */
export const sceneOf = (v) => SCENE[valid(v)]();
/** Сплошной цвет фона (Telegram, html, body). */
export const solidOf = (v) => SOLID[valid(v)];
// образцы для выбора и примерки: основа и карточка
export const SWATCH = {
  warm: { a: "#231C11", b: "#120E07" },
  graphite: { a: "#202024", b: "#111114" },
  black: { a: "#0A0A0A", b: "#000000" },
};

// ── v242 (Доп. 568): графит и чёрный — на всех экранах и слоях ────────────────────────────────────────────────
// Владелец про «Ночь»: «не везде сработала. В графике и в чате особенно заметно». У части экранов и слоёв свой
// плотный тёплый фон: график, чат, «Живой диалог», столы и их шторки, брифинг, гоу-лист, «Сборка», шторки снизу.
// Тёплый — как был, слово в слово. Графит — нейтрально-серые плотные поверхности, чёрный — чёрные и угольные.
// Как: класс на <html> (sa-bg-graphite, sa-bg-black — только в тёмной теме) для слоёв на переменных CSS
// (BACKDROP_CSS) и surf() для слоёв со стилями в коде. Мелкие золотые акценты (медальоны, значки) — свои.
export const BG_CLASSES = { graphite: "sa-bg-graphite", black: "sa-bg-black" };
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
  white: { base: "#F3F1EC", glow: "255,255,255", ga: 0.95, bg2: "#F8F7F3", bar: "#FAF9F6", head: "rgba(250,249,246,0.97)", a: "#FDFCFA", b: "#EFEDE7" },
  linen: { base: "#E4DED2", glow: "251,248,241", ga: 0.85, bg2: "#ECE7DE", bar: "#EEE9E0", head: "rgba(241,237,229,0.97)", a: "#EFEAE1", b: "#E0D9CB", tex: true },
  gray: { base: "#E2E3E3", glow: "255,255,255", ga: 0.85, bg2: "#EBECEC", bar: "#EEEFEF", head: "rgba(242,243,243,0.97)", a: "#F1F2F2", b: "#DDDEDE" },
};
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
 *  с картинкой под стеклом — картинка), bg, bg2, bar, head. */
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
    sel + " .tb," + sel + " .tbm," + sel + " .tbv{--bg:" + x.base + ";--bg-2:" + x.bg2 + ";--glow:rgba(" + x.glow + ",0.85);--bar:" + x.bar + "}";
}).join("\n");
