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
