// lib/backdrop.js — v240 (Доп. 566): фон тёмной темы — тёплый (как был), графит или чёрный.
// Владелец: «Фон тёмной темы: тёплый, как сейчас, графит или чёрный» — «Да, давай все».
// Как работает. Под всем приложением — сцена (App.jsx, #sa-scene) и фон корня (T.app): у тёплого — коричневый
// градиент, у графита — холодный серый, у чёрного — чёрный (на OLED-экранах экономит батарею). Карточки и плашки
// полупрозрачные и берут тон фона сами. Золотой свет сверху остаётся, у чёрного — тише. В светлой теме фон один.
// Меняется сразу, без перезапуска: App держит фон в состоянии. Заставка index.html читает выбор сама.
import { pcss } from "./palette.js";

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
export function applyBgClass(dark, v = BG) {
  try {
    const cl = document.documentElement.classList;
    for (const k of Object.keys(BG_CLASSES)) cl.toggle(BG_CLASSES[k], !!dark && valid(v) === k);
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
