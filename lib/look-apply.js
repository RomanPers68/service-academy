// lib/look-apply.js — v244 (Доп. 570): поставить вид целиком — одно место для трёх путей:
// • «Применить» во «Внешнем виде» (готовый или свой стиль, «Вернуть как было», отдельные поля примерки);
// • долгое нажатие на кисть — свои стили по кругу (App.jsx);
// • вид из профиля, когда его поменяли на другом телефоне (lib/look-sync.js) — там цвет не трогаем, см. там.
// Тема — состояние App (тёмная, светлая, «Авто»): её ставит setTheme. Остальное — сразу, через свои модули. Цвет — с
// перезапуском (стили собираются при запуске): перед ним — какой экран открыть и что сказать после (sessionStorage).
import { draftDiff } from "./appearance.js";
import { setTextSize } from "./textsize.js";
import { setBackdrop, setLightBackdrop } from "./backdrop.js";
import { setWall } from "./wallpaper.js";   // v246
import { setFont } from "./typeface.js";     // v248 (Доп. 574): шрифт
import { setContrast } from "./contrast.js"; // v248: контраст
import { setHomeLook, setCorners, setDensity } from "./home-look.js";
import { setDetails } from "./details.js";   // v265 (Доп. 591): детали вида
import { setPalette, paletteOf, CUSTOM_ID } from "./palette.js";
import { smoothly } from "./smooth.js";
import { markLookDirty, LOOK_TOAST_KEY } from "./look-sync.js";

export const REOPEN_KEY = "sa_reopen";          // экран после перезапуска (App.jsx)
export { LOOK_TOAST_KEY };

/** cur — что сейчас, to — что поставить (поля как у стиля; поля нет — не трогаем). also — что ещё сделать в тот же
 *  кадр (закрыть плашку). Ответ: "same" — нечего менять, "done", "restart" — сменился цвет, приложение перезапускается. */
export function applyLook(cur, to, { setTheme = null, smooth = true, anchor = null, also = null, reopen = null, toast = null } = {}) {
  const diff = draftDiff(cur, to);
  if (!diff.length) { if (also) also(); return "same"; }
  const act = () => {
    if (diff.includes("theme") && setTheme) setTheme(to.theme);
    if (diff.includes("text")) setTextSize(to.text);
    if (diff.includes("bg")) setBackdrop(to.bg);
    if (diff.includes("look")) setHomeLook(to.look);
    if (diff.includes("corners")) setCorners(to.corners);
    if (diff.includes("density")) setDensity(to.density);
    if (diff.includes("lbg")) setLightBackdrop(to.lbg);   // v246: фон светлой темы
    if (diff.includes("wall")) setWall(to.wall);          // v246: картинка под стеклом
    if (diff.includes("font")) setFont(to.font);          // v248: шрифт
    if (diff.includes("contrast")) setContrast(to.contrast);   // v248: контраст
    if (diff.includes("details")) setDetails(to.details);      // v265: детали вида
  };
  if (diff.includes("palette")) {
    act();
    // тему App пишет в память после отрисовки, а перезапуск — сейчас: пишем сами
    if (diff.includes("theme")) {
      try {
        if (to.theme === "auto") localStorage.setItem("sa_theme_auto", "1");
        else { localStorage.setItem("sa_theme_auto", "0"); localStorage.setItem("sa_a11y", to.theme === "light" ? "1" : "0"); }
      } catch (e) {}
    }
    try { if (reopen) sessionStorage.setItem(REOPEN_KEY, reopen); if (toast) sessionStorage.setItem(LOOK_TOAST_KEY, toast); } catch (e) {}
    markLookDirty();   // в профиль — после перезапуска, как изменение отсюда и сейчас (lib/look-sync.js)
    const p = paletteOf(to.palette);
    if (p && p.id === CUSTOM_ID) setPalette(CUSTOM_ID, { spec: p }); else setPalette(p ? p.id : null);
    return "restart";
  }
  const run = () => { act(); if (also) also(); };
  if (smooth) smoothly(run, anchor); else run();
  return "done";
}

/** Надпись, оставленная перед перезапуском (и убрать её), или null. */
export function takeLookToast() {
  try { const v = sessionStorage.getItem(LOOK_TOAST_KEY); if (v) sessionStorage.removeItem(LOOK_TOAST_KEY); return v || null; } catch (e) { return null; }
}
