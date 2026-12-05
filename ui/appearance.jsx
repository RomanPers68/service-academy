// ui/appearance.jsx — v236 (Доп. 562): «Внешний вид» — сотрудник настраивает приложение под себя.
// Владелец (03.12): «Я думал про то, что бы сотрудник под себя настраивал». Решено: цвет из готовых палитр (поверх
// стиля заведения, этап 3), вид «Линза» или прежний, дальше — размер текста и блоки главной.
// Цвет: золото интерфейса меняется на выбранный оттенок (lib/palette.js), яркость та же — контраст не меняется.
// Медали, треки, вино, смены и шкала настроения остаются своими: это смысл, а не украшение.
// Смена цвета — перезапуск (стили собираются при запуске): примерка показывает выбранный цвет заранее, «Применить»
// перезапускает и возвращает сюда же (sessionStorage sa_reopen, App.jsx). Вид — сразу, без перезапуска.
//
// v239 (Доп. 565), владелец: «Давай сделаем его более гибким и удобным. Что бы вариаций настройки было больше и
// разнообразнее. Ну и при этом должно все настраиваться интуитивно понятно» — «Да, давай все». И: «появились элементы
// без эффекта линзы» (переключатели «Тема» и «Текст» были плоские).
// • Примерка: мини-главная сверху — тема, текст, цвет и вид в том виде, как будет; не применённое — с пометкой.
// • Готовые стили (lib/appearance.js): тап ставит стиль в примерку, снизу плашка «Применить» с тем, что поменяется.
// • Свой цвет: радуга (любой оттенок) и «спокойный — сочный» на том же движке палитр.
// • Тема: Тёмная, Светлая, Авто (как на телефоне). Тема, текст и вид по отдельности — сразу, как раньше.
// • «Вернуть как было»: тёмная, обычный текст, золото, «Линза» — тоже через примерку.
// v240 (Доп. 566): фон тёмной темы (тёплый, графит, чёрный — lib/backdrop.js), текст в три размера ползунком с образцом
// «Аа» (lib/textsize.js), спокойный режим (lib/motion.js); стилей девять (Сад, Ночь, Крупно). Всё это — сразу.
// v241 (Доп. 567): «Главная» — порядок блоков стрелками и что показывать (lib/home-blocks.js), сразу; примерка — в том же
// порядке. Инструменты с SOS не прячутся.
// • Плитки стилей и цветов — сколько влезает в ряд: на узком телефоне (320) стили по два, цвета по три — названия целиком.
// v244 (Доп. 570): «Мои стили» — свой вид под своим именем (lib/my-styles.js): плитки над готовыми, тап — в примерку,
// «Изменить» — переименовать и удалить (с «Вернуть»). Долгое нажатие на кисть наверху переключает их по кругу (App.jsx).
// Готовых стилей двенадцать («Полночь», «Бистро», «Вывеска»). Углы и плотность — тоже поля примерки: «Вернуть как было»
// и свои стили — через неё. «Применить» — lib/look-apply.js (то же, что у кисти).
// v246 (Доп. 572): фон светлой темы (сливки, белый, лён, серый) — в строке «Фон», когда тема светлая; карточка «Картинка
// под стеклом» — море, зал, закат, сад или своё фото (lib/wallpaper.js), сразу и плавно. Примерка и значки — с ними.
// v248 (Доп. 574): в «Тема и текст» — «Шрифт» (с засечками, без засечек: lib/typeface.js) и «Контраст» (обычный, высокий:
// lib/contrast.js), сразу и плавно. Кнопки шрифта написаны каждая своим шрифтом. Примерка показывает шрифт и контраст
// черновика (свои имена шрифтов «SA Sans» и «SA Serif», фильтр контраста — поверх того, что стоит сейчас). Готовых стилей
// пятнадцать: «Терраса», «Модерн», «Сканди»; название стиля на плитке — его шрифтом, значок — с его контрастом.
// v248, владелец: «Не получается миксовать стили… редактор интерфейса должен бы гибким… Без ограничений😉». Готовый
// стиль — основа: он остаётся отмеченным, а правки поверх (вид, фон, цвет…) видны под ним словами и значком-карандашом;
// отметка не перескакивает на другой стиль. Тап по отмеченному с правками — вернуть его как есть (примерка). Свой стиль
// с правками — «Обновить». Карточка «Вид» — сразу под цветом: цвет и материал выбирают вместе.
// v249 (Доп. 575): карточка «Инструменты на главной» — какие инструменты в капсуле и в каком порядке (lib/home-tools.js),
// сразу; примерка рисует капсулу из этого списка. Карточка «Стиль по расписанию» (lib/auto-look.js) — под готовыми
// стилями: на смене один стиль, вне смены другой, по графику или по времени; ставит App.jsx.
// • Линза: переключатели — капсула с кольцом и стеклянная плашка выбранного (data-lens-seg, data-lens-btn="tab"),
//   плитки — стекло (data-appear-tile), ползунки — стеклянная ручка.
import { tsize, hugeOf, TEXT_LEVELS } from "../lib/textsize.js";   // v237 (Доп. 563): размер текста — отдельно от темы (lib/textsize.js)
import React from "react";
import { createPortal } from "react-dom";
import { PALETTES, paletteNow, toneOf, swatchOf, SAMPLE, pcolor, pcss, makeCustom, CUSTOM_ID, CHROMA_MIN, CHROMA_MAX, paletteOf } from "../lib/palette.js";
import { LOOKS, setHomeLook, lensOn, corners, density, setCorners, setDensity, SHAPE_EVENT } from "../lib/home-look";
import { STYLES, DEFAULTS, FIELDS, draftDiff, describeDraft, needsRestart, matchStyle, styleBase, setStyleBase, BASE_EVENT, styleByKey, pickedStyle,
  baseChanges, describeChanges } from "../lib/appearance.js";   // v248: основа и правки поверх
import { myStyles, writeMyStyles, addMyStyle, renameMyStyle, removeMyStyle, restoreMyStyle, updateMyStyle, autoName, MY_EVENT, MY_MAX, NAME_MAX } from "../lib/my-styles.js";   // v244
import { applyLook, REOPEN_KEY } from "../lib/look-apply.js";   // v244: «Применить» — одно место с кистью
import { isSamsung, prefersDark } from "../lib/samsung.js";   // v246: Samsung Internet перекрашивает в тёмной теме телефона
import { SamsungHint } from "./samsung-hint";
import { vibrate, onActivate } from "../lib/utils";
import { GOLD, GOLD_INK, labelStyle, toolColor } from "./tokens";   // v249: и цвет инструмента
import { UI_SVG, GAME_SVG } from "./icons";
import { homeBarPx } from "./viewport";
import { BACKDROPS, BG_NAMES, SWATCH as BG_SWATCH, LIGHT_BGS, LBG_NAMES, LSWATCH, bsurf } from "../lib/backdrop.js";
import { WALLS, WALL_NAMES, WALL_SUBS, wallLayers, wallOn, wallLive, makeWallPhoto, BLURS, BLUR_NAMES, wallSharp, setWallBlur, reblurWallPhoto } from "../lib/wallpaper.js";   // v246 (Доп. 572): картинка под стеклом; v256: сила размытия
import { liveHtml } from "../lib/live-wall.js";   // v254 (Доп. 580): живые картинки — плитки тоже движутся
import { smoothly } from "../lib/smooth.js";   // v242 (Доп. 568): тема, фон, размер, вид — плавно
import { FONTS, FONT_NAMES, fontNow, setFont, FONT_EVENT, familyOf, ensurePreviewFaces } from "../lib/typeface.js";   // v248 (Доп. 574): шрифт
import { CONTRASTS, CONTRAST_NAMES, contrastNow, setContrast, CONTRAST_EVENT, hcFilter } from "../lib/contrast.js";   // v248: контраст
import { homeBlocks, setHomeBlocks, BLOCKS_EVENT, ORDERABLE, HIDEABLE, BLOCK_NAMES, BLOCK_SUBS, toggleBlock, isDefaultBlocks } from "../lib/home-blocks.js";
import { homeTools, setHomeTools, TOOLS_EVENT, availableTools, TOOL_NAMES, TOOL_SUBS, TOOLS_MAX, toggleTool, isDefaultTools, obName, obSub } from "../lib/home-tools.js";   // v249
import { toolIcon } from "./tool-icons";   // v249: значки инструментов — как на главной
import { autoCfg, setAutoCfg, writeAutoLast, AUTO_EVENT, autoStatus, slotAt } from "../lib/auto-look.js";   // v249: стиль по расписанию
import { AppearSheet, SHEET_KEY } from "./appear-sheet";   // v250 (Доп. 576): разделы — в шторке снизу
import { useDragSort } from "./drag-sort";   // v250: инструменты и блоки главной — пальцем
import { calmOn } from "../lib/motion.js";
import { MATERIALS, SOLIDS, matCard, matDisc } from "../lib/materials.js";   // v252 (Доп. 578): мрамор, дерево, бархат; v258: и пастель
import { fitRadius, fitDisc, fitCardExtra, SHAPE_LOOK, HAND_FAMILY } from "./look-shape.js";   // v263 (Доп. 589): у видов своя форма — и в примерке
import { AXES, VALUES, AXIS_NAMES, VALUE_NAMES, AXIS_NOTES, parseDetails, withDetail, nativeOf, effective, shortDetails, details as detailsNow, setDetails, DETAILS_EVENT,
  DETAILS_AUTO } from "../lib/details.js";   // v265 (Доп. 591): детали вида
import { ensureSkinsCss } from "./look-skins.js";   // v265: рукописный шрифт и правила деталей — для плиток «Деталей»
import { blotHero, mossHero, skyHero, peaksHero } from "./look-hero.js";   // v265: рисунки пустых экранов — на плитках
import { BLOT, RELIEF } from "../lib/materials.js";
import { inkLook, inkHex } from "../lib/ink.js";   // v258 (Доп. 584): холодные чернила «Пастели» и «Неба» — и в примерке
import { lookDefault, defView, pinSnap, writeDefault, writeApplied, DEF_EVENT } from "../lib/look-default.js";   // v259: стиль для всех
import { rpc as sbRpc, saToken, rpcMissing } from "../lib/supabase.js";

export { REOPEN_KEY };   // v244: ключ — в lib/look-apply.js
// "#RRGGBB" + прозрачность → rgba(): кромки и подложки образца
const rgba = (hex, a) => { const v = /^#([0-9A-Fa-f]{6})/.exec(hex || ""); if (!v) return hex; const n = parseInt(v[1], 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };

const LOOK_TEXT = {
  lens: { name: "Линза", sub: "стекло и мягкий свет" },
  now: { name: "Классика", sub: "плоские кнопки, без стекла" },
  // v243 (Доп. 569): ещё пять — «Все 5»
  frost: { name: "Матовое стекло", sub: "стекло без бликов, мягче" },
  paper: { name: "Бумага", sub: "как карта меню, двойная рамка" },
  brass: { name: "Латунь", sub: "металл с отливом, гравировка" },
  neon: { name: "Неон", sub: "светящийся контур, как вывеска" },
  line: { name: "Контур", sub: "только тонкие линии и воздух" },
  // v252 (Доп. 578): материалы — «Живые материалы»
  marble: { name: "Мрамор", sub: "полированный камень с прожилками" },
  wood: { name: "Дерево", sub: "тёплое дерево, как барная стойка" },   // v253: в светлой теме дерево светлое — без «ореха»
  velvet: { name: "Бархат", sub: "мягкий ворс в цвет акцента" },
  // v258 (Доп. 584): «Пастель» — по картинкам владельца
  pastel: { name: "Пастель", sub: "мягкие карточки, круглые кнопки" },
  relief: { name: "Рельеф", sub: "выпуклое из фона, мягкие тени" },   // v259
  blot: { name: "Клякса", sub: "чернила, обводки, персик" },   // v259
  moss: { name: "Мох", sub: "слоновая кость и хвоя" },   // v259; v261 — без меди
};
const LOOK_ORDER = ["lens", "frost", "marble", "wood", "velvet", "pastel", "relief", "blot", "moss", "paper", "brass", "neon", "line", "now"];
const CORNER_OPTS = [["soft", "Мягкие"], ["strict", "Строгие"]], DENSITY_OPTS = [["airy", "Просторно"], ["dense", "Компактно"]];

// Ползунки своего цвета и стекло плиток в «Линзе». Цвета — в текущей палитре через pcss, переменные --lk-* — из «Линзы»
// (ui/home-look.jsx). Дорожка и ручка ползунка — цвета примерки, приходят переменными --trk и --thumb.
const CSS = pcss`
.sa-ap-range{-webkit-appearance:none;appearance:none;display:block;width:100%;height:32px;margin:0;background:transparent;cursor:pointer;touch-action:pan-y}
.sa-ap-range:focus{outline:none}
.sa-ap-range::-webkit-slider-runnable-track{height:12px;border-radius:999px;background:var(--trk);box-shadow:inset 0 0 0 1px rgba(0,0,0,0.22)}
.sa-ap-range::-moz-range-track{height:12px;border-radius:999px;background:var(--trk);box-shadow:inset 0 0 0 1px rgba(0,0,0,0.22)}
.sa-ap-range::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:28px;height:28px;margin-top:-8px;border-radius:50%;background:var(--thumb);border:2.5px solid #FFF8E8;box-shadow:0 2px 7px rgba(0,0,0,0.45)}
.sa-ap-range::-moz-range-thumb{width:24px;height:24px;border-radius:50%;background:var(--thumb);border:2.5px solid #FFF8E8;box-shadow:0 2px 7px rgba(0,0,0,0.45)}
html.sa-lens .sa-ap-range::-webkit-slider-thumb{box-shadow:0 0 0 3.5px var(--lk-ring),inset 0 2px 0 rgba(255,255,255,0.55),inset 0 0 10px rgba(255,255,255,0.25),0 2px 7px rgba(0,0,0,0.45)}
html.sa-lens .sa-ap-range::-moz-range-thumb{box-shadow:0 0 0 3.5px var(--lk-ring),inset 0 2px 0 rgba(255,255,255,0.55),0 2px 7px rgba(0,0,0,0.45)}
/* v242: ручка ползунка размера (SizeSlider) — как у ползунков цвета; в «Линзе» — стекло с кольцом */
[data-size-thumb]{box-shadow:0 2px 7px rgba(0,0,0,0.45);outline:none}
html.sa-lens [data-size-thumb]{box-shadow:0 0 0 3.5px var(--lk-ring),inset 0 2px 0 rgba(255,255,255,0.55),inset 0 0 10px rgba(255,255,255,0.25),0 2px 7px rgba(0,0,0,0.45)}
[data-size-thumb]:focus-visible{box-shadow:0 0 0 3px rgba(255,248,232,0.85),0 2px 7px rgba(0,0,0,0.45)}
/* v248: на узком телефоне (до ~345 px) подпись строки встаёт над переключателем — пояснение под ним без отступа */
@media (max-width:345px){.sa-ap-note{margin-left:0!important}}
/* v250 (Доп. 576): шторка раздела выезжает снизу, затемнение проявляется; полоска примерки опускается сверху */
@keyframes saApSheetUp{from{transform:translateY(100%)}to{transform:none}}
@keyframes saApVeil{from{opacity:0}to{opacity:1}}
@keyframes saApPeek{from{opacity:0;transform:translateY(-12px)}to{opacity:1;transform:none}}
.sa-ap-sheet{max-height:88vh;max-height:88dvh;animation:saApSheetUp .3s cubic-bezier(.2,.8,.2,1)}
.sa-ap-veil{animation:saApVeil .22s ease}
.sa-ap-peek{animation:saApPeek .24s cubic-bezier(.2,.8,.2,1)}
[data-appear-row]:active{opacity:.7}
[data-cap-tool]:focus-visible,[data-block-handle]:focus-visible,[data-appear-row]:focus-visible{outline:2px solid rgba(232,201,131,0.85);outline-offset:2px}
@media (prefers-reduced-motion:reduce){.sa-ap-sheet,.sa-ap-veil,.sa-ap-peek{animation:none}}
/* v252 (Доп. 578): живые карточки материалов — блик проходит, свет плывёт, неон мерцает, линия бежит по контуру */
.sa-mat{transition:transform .15s ease}
.sa-mat:active{transform:scale(.98)}
.sa-mat:focus-visible{outline:2px solid rgba(232,201,131,0.85)!important;outline-offset:2px!important}
.sa-mat-fx{position:absolute;inset:0;border-radius:inherit;pointer-events:none;z-index:0}
.sa-mat-fx[data-fx="sweep"]{transform:translateX(-120%)}
[data-mat-live] > .sa-mat-fx[data-fx="sweep"]{animation:saMatSweep var(--dur,7s) ease-in-out var(--d,0s) infinite}
[data-mat-live] > .sa-mat-fx[data-fx="drift"]{animation:saMatDrift var(--dur,10s) ease-in-out var(--d,0s) infinite alternate}
[data-mat-live] > .sa-mat-fx[data-fx="flicker"]{animation:saMatFlicker 6s linear var(--d,0s) infinite}
[data-mat-live] > .sa-mat-fx[data-fx="trace"]{animation:saMatTrace 4.5s linear var(--d,0s) infinite}
@keyframes saMatSweep{0%,58%{transform:translateX(-120%)}84%,100%{transform:translateX(120%)}}
@keyframes saMatDrift{from{transform:translate(-14%,-10%)}to{transform:translate(24%,16%)}}
@keyframes saMatFlicker{0%,68%,71%,74%,100%{opacity:1}69.5%{opacity:.25}72.5%{opacity:.45}}
@keyframes saMatTrace{from{background-position:-60% 0}to{background-position:160% 0}}
@media (prefers-reduced-motion:reduce){.sa-mat-fx{animation:none!important}}
html.sa-corner-strict [data-mat-tile]{border-radius:6px!important}
html.sa-lens [data-appear-tile]{background:var(--lk-glass)!important;border-color:transparent!important;box-shadow:inset 0 0 0 1px var(--lk-rim),inset 0 1.5px 0 var(--lk-hl)!important}
html.sa-lens [data-appear-tile][data-on="1"]{background:radial-gradient(120% 160% at 50% 0%,rgba(232,201,131,0.24),rgba(200,169,110,0.11) 62%)!important;
  box-shadow:inset 0 0 0 1px rgba(232,201,131,0.68),inset 0 0 14px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl),0 3px 10px rgba(0,0,0,0.25)!important}
html.sa-lens.sa-light [data-appear-tile]{background:rgba(255,255,255,0.55)!important}
html.sa-lens.sa-light [data-appear-tile][data-on="1"]{background:radial-gradient(120% 160% at 50% 0%,rgba(255,255,255,0.95),rgba(176,138,70,0.2) 70%)!important;
  box-shadow:inset 0 0 0 1px rgba(139,106,48,0.62),inset 0 1.5px 0 var(--lk-hl),0 3px 8px rgba(120,85,25,0.16)!important}
`;

/** Переключатель из двух-трёх вариантов (тема, размер текста). В «Линзе» — капсула с кольцом, выбранный — стеклянная
 *  плашка с ободком (как «График / Настройки»); в «Классике» — залит цветом приложения. */
function Seg({ light, label, opts, value, onPick, sub, fonts = null }) {
  const gold = light ? GOLD_INK : GOLD;
  const line = light ? pcolor("rgba(139,106,48,0.18)") : "rgba(255,255,255,0.08)";
  return (
    <div role="radiogroup" aria-label={label} data-ql-seg={label} data-lens-seg="" style={{ display: "flex", flex: "1 1 190px", minWidth: 0, padding: 3, borderRadius: 999,
      background: light ? pcolor("rgba(139,106,48,0.08)") : "rgba(255,255,255,0.05)", boxShadow: "inset 0 0 0 1px " + line }}>
      {opts.map(([v, lab]) => { const on = v === value; return (
        <button key={v} type="button" role="radio" aria-checked={on} data-ql={label + ":" + v} data-lens-btn={on ? "tab" : undefined} onClick={() => { if (!on && onPick) { vibrate("light"); onPick(v); } }}
          style={{ flex: 1, minWidth: 0, padding: "7px 4px", borderRadius: 999, border: "none", cursor: "pointer", fontFamily: (fonts && fonts[v]) || "Georgia, serif", fontSize: tsize(13, 14), whiteSpace: "nowrap",
            color: on ? (light ? "#FFF8E8" : "#1A1008") : sub, fontWeight: on ? "bold" : "normal",
            background: on ? (light ? gold : pcss("linear-gradient(180deg,#E4C88C,#C8A96E)")) : "transparent", transition: "background .2s, color .2s" }}>{lab}</button>); })}
    </div>);
}
const THEME_OPTS = [["dark", "Тёмная"], ["light", "Светлая"], ["auto", "Авто"]], TEXT_OPTS = [["normal", "Обычный"], ["big", "Крупный"]];
// v248 (Доп. 574): шрифт — кнопки каждая своим шрифтом; контраст
const FONT_OPTS = FONTS.map((v) => [v, FONT_NAMES[v]]), FONT_FAMS = { serif: familyOf("serif"), sans: familyOf("sans") };
const CONTRAST_OPTS = CONTRASTS.map((v) => [v, CONTRAST_NAMES[v]]);
// v256 (Доп. 582): сила размытия своего фото — подпись под плитками говорит, какое фото сейчас
const BLUR_OPTS = BLURS.map((v) => [v, BLUR_NAMES[v]]);
const OWN_SUBS = { strong: "размытое фото с телефона", soft: "фото с телефона, слегка размыто", none: "фото с телефона, без размытия" };
const BG_OPTS = BACKDROPS.map((v) => [v, BG_NAMES[v]]);   // v240: Тёплый, Графит, Чёрный
const LBG_OPTS = LIGHT_BGS.map((v) => [v, LBG_NAMES[v]]);   // v246: Сливки, Белый, Лён, Серый
// v246: фон примерки и значков — картинка, иначе образец фона темы (у сливок — как было)
const plainBg = (light, bg, lbg) => { const x = light ? LSWATCH[lbg] || LSWATCH.cream : BG_SWATCH[bg] || BG_SWATCH.warm; return `linear-gradient(180deg,${x.a},${x.b})`; };
const fitBg = (light, bg, lbg, wall, photo, k) => wallLayers(wall, light, photo, k) || plainBg(light, bg, lbg);
const TEXT_NAMES = ["Обычный", "Крупный", "Очень крупный"];

/** v242 (Доп. 568): ползунок размера текста тянется пальцем (владелец: «не только нажимать… но и пальцем двигать не
 *  отрывая»). Пока тянешь — ручка идёт за пальцем, образец «Аа» и название меняются на ходу, на отметках лёгкий
 *  отклик. Отпустил — ручка плавно встаёт на ближайшую отметку, потом размер меняется плавно (lib/smooth.js).
 *  Касание по дорожке — ручка едет туда же; вертикальное движение — прокрутка страницы, ползунок не трогается.
 *  Клавиши ← → тоже. Раньше был <input type="range">: смена размера пересобирала экран вместе с ним, и тянуть
 *  было нельзя — только нажимать. */
const SIZE_R = 14;   // радиус ручки: дорожка — от центра первой отметки до центра последней
function SizeSlider({ level, light, gold, onPick, onPreview }) {
  const N = TEXT_NAMES.length - 1;
  const [pos, setPos] = React.useState(null);   // null — покой; число 0…N — где ручка сейчас (палец или переезд)
  const [glide, setGlide] = React.useState(false);   // ручка едет на отметку
  const ref = React.useRef(null), drag = React.useRef(null), timer = React.useRef(0);
  React.useEffect(() => () => clearTimeout(timer.current), []);
  const at = pos == null ? level : pos;
  const near = Math.max(0, Math.min(N, Math.round(at)));
  React.useEffect(() => { if (onPreview) onPreview(pos); }, [pos]);   // eslint-disable-line react-hooks/exhaustive-deps
  const posAt = (x) => { const el = ref.current; if (!el) return level; const r = el.getBoundingClientRect(); const w = Math.max(1, r.width - 2 * SIZE_R);
    return Math.max(0, Math.min(N, ((x - r.left - SIZE_R) / w) * N)); };
  // ручка — на отметку to; когда доехала — размер (если он другой)
  const settle = (to) => {
    clearTimeout(timer.current); setGlide(true); setPos(to);
    timer.current = setTimeout(() => { setGlide(false); if (to !== level) onPick(TEXT_LEVELS[to]); else setPos(null); }, 210);
  };
  const down = (e) => {
    if (e.button != null && e.button > 0) return;
    drag.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, moved: false, last: near };
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) {}
  };
  const move = (e) => {
    const d = drag.current; if (!d || d.id !== e.pointerId) return;
    if (!d.moved) {
      const dx = Math.abs(e.clientX - d.x0), dy = Math.abs(e.clientY - d.y0);
      if (dx < 4 && dy < 4) return;
      if (dy > dx) { drag.current = null; return; }   // вертикально — это прокрутка страницы
      d.moved = true; clearTimeout(timer.current); setGlide(false);
    }
    const p = posAt(e.clientX); setPos(p);
    const r = Math.round(p); if (r !== d.last) { d.last = r; vibrate("light"); }
  };
  const up = (e) => {
    const d = drag.current; drag.current = null; if (!d || d.id !== e.pointerId) return;
    if (!d.moved) vibrate("light");
    settle(Math.round(posAt(e.clientX)));
  };
  const cancel = () => { if (!drag.current) return; drag.current = null; settle(level); };
  const key = (e) => {
    const k = e.key, to = k === "ArrowLeft" || k === "ArrowDown" ? near - 1 : k === "ArrowRight" || k === "ArrowUp" ? near + 1 : k === "Home" ? 0 : k === "End" ? N : null;
    if (to == null) return; e.preventDefault(); if (to < 0 || to > N || to === near) return; vibrate("light"); settle(to);
  };
  const span = "(100% - " + 2 * SIZE_R + "px)";
  const ease = glide ? ".21s cubic-bezier(.2,.8,.2,1)" : null;
  const off = rgba(light ? "#000000" : "#FFFFFF", light ? 0.1 : 0.12);
  return (
    <div ref={ref} data-size-slider="" data-level={near} data-drag={pos != null && !glide ? "1" : undefined}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={cancel}
      style={{ position: "relative", height: 36, marginTop: 6, touchAction: "pan-y", cursor: "pointer", userSelect: "none", WebkitUserSelect: "none", WebkitTapHighlightColor: "transparent" }}>
      <div style={{ position: "absolute", left: SIZE_R - 6, right: SIZE_R - 6, top: 12, height: 12, borderRadius: 999, background: off, boxShadow: "inset 0 0 0 1px rgba(0,0,0,0.22)" }} />
      <div data-size-fill="" style={{ position: "absolute", left: SIZE_R - 6, top: 12, height: 12, borderRadius: 999, width: "calc(" + span + " * " + (at / N).toFixed(4) + " + 12px)",
        background: rgba(gold, 0.85), transition: ease ? "width " + ease : "none" }} />
      {TEXT_NAMES.map((n, i) => (
        <span key={n} aria-hidden="true" style={{ position: "absolute", top: 15, width: 6, height: 6, borderRadius: "50%", left: "calc(" + (SIZE_R - 3) + "px + " + span + " * " + (i / N) + ")",
          background: i <= at + 0.01 ? "rgba(255,248,232,0.92)" : rgba(light ? "#000000" : "#FFFFFF", light ? 0.22 : 0.3), transition: "background .15s" }} />))}
      <span role="slider" tabIndex={0} aria-label="Размер текста" aria-valuemin={0} aria-valuemax={N} aria-valuenow={near} aria-valuetext={TEXT_NAMES[near]} onKeyDown={key} data-size-thumb=""
        style={{ position: "absolute", top: 4, width: 2 * SIZE_R, height: 2 * SIZE_R, boxSizing: "border-box", borderRadius: "50%", background: gold, border: "2.5px solid #FFF8E8",
          left: "calc(" + span + " * " + (at / N).toFixed(4) + ")", transform: pos != null && !glide ? "scale(1.1)" : "none",
          transition: (ease ? "left " + ease + ", " : "") + "transform .15s ease" }} />
    </div>);
}

/** v240: переключатель «вкл/выкл», как в «Аккаунте»; в «Линзе» — стекло с кольцом (data-lens-switch, ui/home-look.jsx). */
function Toggle({ on, light, gold }) {
  return (
    <span aria-hidden="true" data-lens-switch={on ? "on" : ""} style={{ position: "relative", width: 46, height: 28, borderRadius: 14, flexShrink: 0, transition: "background .2s",
      background: on ? gold : (light ? pcolor("rgba(139,106,48,0.22)") : "rgba(255,255,255,0.14)") }}>
      <span style={{ position: "absolute", top: 3, left: on ? 21 : 3, width: 22, height: 22, borderRadius: "50%", transition: "left .2s",
        background: on ? "#FFF8E8" : (light ? "#FFFDF6" : "#CFC3AA"), boxShadow: "0 1px 3px rgba(0,0,0,0.35)" }} />
    </span>);
}

/** Кружок палитры — линза, в обеих темах (v242, владелец: «В светлой и в тёмной кружки с палитрой давай сделаем
 *  линзами»): цветное стекло с ободком, бликом и полоской света сверху, вокруг — тонкое кольцо, как у линз
 *  приложения. У выбранного кольцо цвета палитры и ярче, внутри — галочка. id — готовая палитра или свой цвет. */
function Swatch({ id, light, on, size = 30, rainbow = false }) {
  const base = light ? SAMPLE.light : SAMPLE.dark;
  const c = toneOf(id, base.accent), hi = toneOf(id, base.hi);
  const body = rainbow ? `conic-gradient(from 0deg, ${RAINBOW(light).join(", ")})`
    : `radial-gradient(circle at 50% 30%, ${rgba(hi, light ? 0.78 : 0.9)} 0%, ${rgba(c, light ? 0.9 : 0.94)} 58%, ${c} 100%)`;
  const ringC = rainbow ? rgba(light ? pcolor("#8B6A30") : pcolor("#D6B266"), on ? 0.9 : 0.45) : rgba(c, on ? 1 : light ? 0.5 : 0.55);
  return (
    <span aria-hidden="true" data-swatch-lens={on ? "on" : ""} style={{ position: "relative", width: size, height: size, borderRadius: "50%", flexShrink: 0, display: "inline-flex", alignItems: "center", justifyContent: "center",
      background: body,
      boxShadow: `inset 0 0 0 1px ${rgba("#FFFFFF", light ? 0.55 : 0.32)}, inset 0 1.5px 0 ${rgba("#FFFFFF", light ? 0.95 : 0.55)}, inset 0 0 12px ${rgba("#FFFFFF", light ? 0.28 : 0.16)}, `
        + `inset 0 -7px 10px -5px rgba(0,0,0,${light ? 0.2 : 0.35}), 0 2px 7px rgba(0,0,0,${light ? 0.14 : 0.4})` }}>
      {/* кольцо вокруг — как у линз приложения; у выбранного — цвета палитры, толще и со свечением */}
      <span style={{ position: "absolute", inset: -4, borderRadius: "50%", border: (on ? 1.8 : 1) + "px solid " + ringC, pointerEvents: "none",
        boxShadow: on && !rainbow ? `0 0 10px ${rgba(c, 0.45)}` : "none" }} />
      {/* блик стекла */}
      <span style={{ position: "absolute", inset: 0, borderRadius: "50%", pointerEvents: "none",
        background: `radial-gradient(ellipse 62% 38% at 40% 20%, ${rgba("#FFFFFF", light ? 0.7 : 0.42)} 0%, ${rgba("#FFFFFF", 0)} 72%)` }} />
      {rainbow && !on ? <span style={{ position: "relative", width: size * 0.42, height: size * 0.42, borderRadius: "50%", background: light ? "#F4EDDD" : bsurf("#1E1810"),
        boxShadow: `inset 0 1px 2px rgba(0,0,0,${light ? 0.18 : 0.5})` }} /> : null}
      {on ? <svg style={{ position: "relative" }} width={size * 0.5} height={size * 0.5} viewBox="0 0 24 24" fill="none" stroke={light ? "#FFFFFF" : "#1A1008"} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg> : null}
    </span>
  );
}
// радуга своего цвета: те же цвета, что выйдут в приложении (яркость золота), через каждые 30°
const RAINBOW = (light, chroma = 0.9) => Array.from({ length: 13 }, (_, i) => swatchOf(makeCustom((i * 30) % 360, chroma), light));

// ── примерка: мини-главная в выбранных теме, тексте, цвете и виде ───────────────────────────────────────────
const ic = (d, c, s = 14, w = 1.8) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round">{d}</svg>;
const I_TIMER = <><circle cx="12" cy="13.5" r="7" /><path d="M12 13.5V10M10 3.5h4" /></>;

// v264 (Доп. 590): приветствие примерки — как на главной (по часам), с именем того, кто меняет стиль. Владелец:
// «И давай в примере визуала поставим имя человека, с аккаунта которого он меняет стиль😉»
export const fitHello = (h = new Date().getHours()) => (h < 6 ? "Доброй ночи" : h < 12 ? "Доброе утро" : h < 18 ? "Добрый день" : "Добрый вечер");
function Fitting({ light, level = 0, look, pal, pending, bg = "warm", blocks = null, shape = null, lbg = "cream", wall = "none", photo = null, font = "serif", hc = "normal", hcNow = "normal",
  tools = null, seasonal = false, mark = true, strip = false, who = null, det = "auto" }) {   // v250: mark — метки data-fit-* (только у большой примерки); strip — полоска
  const base = light ? SAMPLE.light : SAMPLE.dark;
  const fam = familyOf(font);   // v248: шрифт черновика — свои имена, не зависят от того, что стоит сейчас
  const nm = String(who || "").trim() || "Анна", hi = fitHello();   // v264: имя человека (без профиля — «Анна», как было)
  const tl = tools || ["sp", "menu", "bar", "cl"];   // v249: капсула — свой список; без него — как было
  const acc = toneOf(pal, base.accent), fill = toneOf(pal, base.fill), rim = toneOf(pal, base.rim), logo = toneOf(pal, base.logo);
  // v258: у черновика «Пастели» и «Неба» подписи холодные (как в приложении — lib/ink.js); общие чернила примерку не трогают
  const cool = inkLook(look, (paletteOf(pal) || {}).id);
  const ink = cool ? inkHex(light ? "#2A1F0E" : "#EFE4C8", !light, cool) : light ? "#2A1F0E" : "#EFE4C8", sub = cool ? inkHex(light ? "#6B5B40" : "#B5A78A", !light, cool) : light ? "#6B5B40" : "#B5A78A";   // v259: и тон «Кляксы»
  const lens = lensOn(look);   // v243: и виды поверх «Линзы»
  const strict = !!shape && shape.c === "strict", dense = !!shape && shape.d === "dense";   // v243: углы и плотность
  // v265 (Доп. 591): детали вида — форма и чернильная тень по выбранным (в «Классике» деталей нет)
  const eff = effective(look, wall, lensOn(look) ? det : "auto"), shLook = SHAPE_LOOK[eff.shape] || look;
  const R = (r) => (strict ? Math.min(r, 6) : fitRadius(shLook, r)), gap = dense ? 5 : 8;   // v263: углы — в форме вида
  const discR = strict ? "50%" : fitDisc(shLook);
  const big = level >= 1;
  const f = (a, b) => (level === 0 ? a : level === 1 ? b : hugeOf(a, b));
  const bgs = BG_SWATCH[bg] || BG_SWATCH.warm;
  const hl = light ? "rgba(255,255,255,0.95)" : "rgba(255,255,255,0.18)";
  // стекло «Линзы»: свет слева сверху, ободок и тонкое кольцо; «Классика» — плоский ободок
  const gapC = light ? "#EDE4D0" : bgs.b;   // цвет щели между двумя кольцами бумаги
  const mat = MATERIALS.includes(look) || SOLIDS.includes(look) ? { card: matCard(look, light, acc), disc: matDisc(look, light, acc) } : null;   // v252; v258: и пастель
  const glass = (ring = true) => (mat
    ? { background: mat.disc.bg, boxShadow: `inset 0 0 0 1px ${mat.disc.rim}, inset 0 1.5px 0 ${mat.disc.hl}` + (ring ? `, 0 0 0 3px ${mat.disc.ring}` : "") }
    : look === "frost"
    ? { background: light ? "rgba(255,255,255,0.72)" : "rgba(255,250,240,0.11)", boxShadow: `inset 0 0 0 1px ${light ? rgba(rim, 0.25) : "rgba(255,250,240,0.26)"}` + (ring ? `, 0 0 0 3px ${light ? rgba(acc, 0.1) : "rgba(255,250,240,0.1)"}` : "") }
    : look === "paper"
    ? { background: rgba(acc, 0.06), boxShadow: `inset 0 0 0 1px ${rgba(rim, 0.55)}` + (ring ? `, 0 0 0 2px ${gapC}, 0 0 0 3px ${rgba(acc, 0.45)}` : "") }
    : look === "brass"
    ? { background: `linear-gradient(155deg, ${rgba(acc, 0.42)}, ${rgba(fill, 0.22)} 50%, ${rgba(acc, 0.34)})`, boxShadow: `inset 0 0 0 1px ${rgba(acc, 0.75)}, inset 0 1.5px 0 rgba(255,244,214,0.6)` + (ring ? `, 0 0 0 3px ${rgba(acc, 0.3)}` : "") }
    : look === "neon"
    ? { background: light ? "rgba(255,255,255,0.45)" : "rgba(0,0,0,0.3)", boxShadow: `inset 0 0 0 1.5px ${rgba(acc, 0.95)}, 0 0 8px ${rgba(acc, 0.5)}` }
    : look === "line"
    ? { background: "transparent", boxShadow: `inset 0 0 0 1px ${rgba(acc, 0.65)}` }
    : lens
    ? { background: `radial-gradient(circle at 35% 28%, ${light ? "rgba(255,255,255,0.92)" : "rgba(255,255,255,0.2)"}, ${rgba(acc, light ? 0.14 : 0.13)} 64%)`,
      boxShadow: `inset 0 0 0 1px ${rgba(rim, 0.5)}, inset 0 1.5px 0 ${hl}` + (ring ? `, 0 0 0 3px ${rgba(acc, 0.15)}` : "") }
    : { background: "transparent", boxShadow: `inset 0 0 0 1.5px ${rgba(acc, 0.62)}` });
  // карточка «Следующий шаг» в примерке — по виду
  const cardLook = mat ? { background: mat.card.bg, boxShadow: (mat.card.edge === "transparent" ? "" : `inset 0 0 0 1px ${mat.card.edge}, `) + mat.card.shadow + fitCardExtra(eff.depth === "sticker" ? "blot" : "", light) }
    : look === "frost" ? { background: light ? "rgba(255,255,255,0.55)" : "rgba(255,250,240,0.06)", boxShadow: `inset 0 0 0 1px ${light ? rgba(rim, 0.2) : "rgba(255,250,240,0.14)"}, 0 4px 12px rgba(0,0,0,${light ? 0.08 : 0.3})` }
    : look === "paper" ? { background: light ? "#FBF6EA" : rgba(acc, 0.05), boxShadow: `inset 0 0 0 1px ${rgba(rim, 0.4)}, inset 0 0 0 4px ${light ? "#FBF6EA" : bgs.a}, inset 0 0 0 5px ${rgba(rim, 0.28)}` }
    : look === "brass" ? { background: rgba(acc, 0.08), boxShadow: `inset 0 0 0 1px ${rgba(acc, 0.5)}, inset 0 1.5px 0 rgba(255,244,214,0.4), 0 3px 10px rgba(0,0,0,${light ? 0.1 : 0.35})` }
    : look === "neon" ? { background: light ? "rgba(255,255,255,0.4)" : "rgba(0,0,0,0.22)", boxShadow: `inset 0 0 0 1px ${rgba(acc, 0.6)}, 0 0 12px ${rgba(acc, 0.22)}` }
    : look === "line" ? { background: "transparent", boxShadow: `inset 0 0 0 1px ${rgba(acc, 0.38)}` }
    : null;
  const disc = (size, icon, extra = null) => (
    <span style={{ width: size, height: size, borderRadius: discR, display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0, ...glass(), ...extra }}>{icon}</span>);
  const sos = light ? "#A33A2A" : "#E88C8C";
  // v250 (Доп. 576): полоска примерки — когда большую пролистали: приветствие и капсула в одну строку, тем же стилем
  if (strip) return (
    <div data-fit-strip="" data-ink-keep="" aria-hidden="true" style={{ borderRadius: R(16), overflow: "hidden", padding: "7px 8px 7px 12px", display: "flex", alignItems: "center", gap: 6,
      filter: hcFilter(hc, hcNow), WebkitTextStroke: hc === "high" ? "0.25px currentColor" : "0px", background: fitBg(light, bg, lbg, wall, photo, 0.5),
      boxShadow: light ? "inset 0 0 0 1px rgba(60,45,20,0.16), 0 8px 22px rgba(60,45,20,0.22)" : "inset 0 0 0 1px rgba(255,255,255,0.1), 0 8px 24px rgba(0,0,0,0.6)" }}>
      <span style={{ fontFamily: fam, fontSize: 10.5, letterSpacing: 2, color: logo, flexShrink: 0 }}>SA</span>
      <span style={{ fontFamily: fam, fontSize: f(13, 14.5), color: ink, flex: 1, minWidth: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{hi}, <span style={{ color: acc }}>{nm}</span></span>
      {tl.slice(0, 3).map((k) => <React.Fragment key={k}>{disc(26, toolIcon(k, acc, 13))}</React.Fragment>)}
      <span style={{ width: 28, height: 28, borderRadius: discR, display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
        fontFamily: fam, fontSize: 10.5, fontWeight: "bold", color: sos, background: rgba(sos, 0.1), boxShadow: `inset 0 0 0 1px ${rgba(sos, 0.45)}` }}>SOS</span>
    </div>);
  const m = (v) => (mark ? v : undefined);
  return (
    <div data-appear-fit={m("")} data-fit-theme={m(light ? "light" : "dark")} data-fit-text={m(TEXT_LEVELS[level])} data-fit-look={m(look)} data-fit-bg={m(light ? undefined : bg)}
      data-fit-lbg={m(light && lbg !== "cream" ? lbg : undefined)} data-fit-wall={m(wallOn(wall, photo) ? wall : undefined)} data-fit-pending={m(pending ? "1" : undefined)} aria-hidden="true"
      data-fit-font={m(font)} data-fit-contrast={m(hc)} data-ink-keep=""
      style={{ borderRadius: 18, overflow: "hidden", padding: "10px 12px 12px", textAlign: "left",
        filter: hcFilter(hc, hcNow), WebkitTextStroke: hc === "high" ? "0.25px currentColor" : "0px",   // v248: контраст черновика поверх того, что сейчас
        background: fitBg(light, bg, lbg, wall, photo, 0.5),
        boxShadow: light ? "inset 0 0 0 1px rgba(60,45,20,0.14), 0 6px 16px rgba(60,45,20,0.16)" : "inset 0 0 0 1px rgba(255,255,255,0.08), 0 6px 18px rgba(0,0,0,0.45)" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
        <span style={{ fontFamily: fam, fontSize: 11, letterSpacing: 2, color: logo }}>SA</span>
        <span style={{ flex: 1 }} />
        {disc(22, GAME_SVG.search(acc, 10))}
        {disc(22, UI_SVG.brush(acc, 12))}
        <span style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "3px 8px", borderRadius: 999, fontFamily: fam, fontSize: 10.5, color: acc, whiteSpace: "nowrap", ...glass(false) }}>
          {light ? UI_SVG.moon(acc, 9) : UI_SVG.eye(acc, 9)}{light ? "Тёмная" : "Для чтения"}
        </span>
      </div>
      <div data-fit-hello="" style={{ fontFamily: fam, fontSize: f(15, 17), color: ink, marginTop: 9, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{hi}, <span style={{ color: acc }}>{nm}</span></div>
      {/* v241 (Доп. 567): блоки главной — в своём порядке, скрытые не показываются */}
      {(blocks ? blocks.order : ["now", "tools"]).map((id) => {
        const hid = (x) => !!blocks && blocks.hidden.includes(x);
        if (id === "day") return hid("day") ? null : (
          <div key="day" data-fit-block={m("day")} style={{ display: "flex", gap: 6, marginTop: gap }}>
            {[["3", "дня"], ["0/2", "цель"], ["1/7", "старт"]].map(([n, w]) => (
              <span key={w} style={{ flex: 1, display: "inline-flex", alignItems: "baseline", justifyContent: "center", gap: 4, padding: "4px 6px", borderRadius: 10, ...glass(false) }}>
                <span style={{ fontFamily: fam, fontSize: f(12, 13.5), color: acc, fontWeight: "bold" }}>{n}</span>
                <span style={{ fontFamily: fam, fontStyle: "italic", fontSize: f(10.5, 12), color: sub }}>{w}</span>
              </span>))}
          </div>);
        if (id === "tiles") return hid("schedule") && hid("book") ? null : (
          <div key="tiles" data-fit-block={m("tiles")} style={{ display: "flex", gap: 6, marginTop: gap }}>
            {hid("schedule") ? null : <span style={{ flex: 1, minWidth: 0, padding: dense ? "4px 8px" : "6px 8px", borderRadius: R(11), fontFamily: fam, fontSize: f(11, 12.5), color: ink, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", ...glass(false) }}>Мой график</span>}
            {hid("book") ? null : <span style={{ flex: 1, minWidth: 0, padding: dense ? "4px 8px" : "6px 8px", borderRadius: R(11), fontFamily: fam, fontSize: f(11, 12.5), color: ink, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", ...glass(false) }}>Книга отзывов</span>}
          </div>);
        if (id === "now") return hid("now") ? null : (
      <div key="now" data-fit-block={m("now")} style={{ marginTop: gap, borderRadius: R(14), padding: dense ? "6px 9px" : "9px 10px", display: "flex", alignItems: "center", gap: 10,
        ...(cardLook ? cardLook : lens ? { background: rgba(acc, light ? 0.07 : 0.06), boxShadow: `inset 0 0 0 1px ${rgba(rim, 0.3)}, inset 0 1.5px 0 ${hl}, 0 3px 10px rgba(0,0,0,${light ? 0.1 : 0.35})` }
          : { background: light ? "rgba(255,255,255,0.6)" : "rgba(255,255,255,0.035)", boxShadow: `inset 0 0 0 1px ${light ? "rgba(60,45,20,0.12)" : "rgba(255,255,255,0.08)"}` }) }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontFamily: fam, fontStyle: "italic", fontSize: f(10.5, 12), color: acc }}>До смены 1 ч</div>
          <div style={{ fontFamily: fam, fontSize: f(13.5, 15.5), color: ink, marginTop: 2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>Разминка перед сменой</div>
          <div style={{ fontFamily: fam, fontSize: f(10.5, 12), color: sub, marginTop: 2 }}>3 ситуации · 2 мин</div>
          <div style={{ height: 3, borderRadius: 2, marginTop: 7, background: light ? rgba(fill, 0.16) : "rgba(255,255,255,0.08)", overflow: "hidden" }}>
            <div style={{ width: "62%", height: "100%", borderRadius: 2, background: fill }} />
          </div>
        </div>
        <span style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3, flexShrink: 0 }}>
          {disc(f(32, 36), ic(I_TIMER, acc, f(15, 17)))}
          <span style={{ fontFamily: fam, fontSize: f(10.5, 12), color: acc, fontWeight: "bold" }}>Начать</span>
        </span>
      </div>);
        return (
      <div key="tools" data-fit-block={m("tools")} data-fit-tools={m(tl.join(","))} style={{ display: "flex", alignItems: "center", gap: 6, marginTop: gap + 1, minWidth: 0 }}>
        {/* v249: капсула из своего списка — первый с подписью, ещё три значками, остальные числом */}
        {tl[0] ? (
          <span style={{ display: "inline-flex", alignItems: "center", gap: 5, minWidth: 0, padding: "3px 9px 3px 3px", borderRadius: 999, fontFamily: fam, fontSize: f(10.5, 12), color: ink, whiteSpace: "nowrap", ...glass(false) }}>
            {disc(20, toolIcon(tl[0], acc, 11), { boxShadow: "none", background: rgba(acc, 0.12) })}
            <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis" }}>{tl[0] === "ob" ? obName(seasonal) : TOOL_NAMES[tl[0]]}</span>
          </span>) : null}
        {tl.slice(1, 4).map((k) => <React.Fragment key={k}>{disc(26, toolIcon(k, acc, 13))}</React.Fragment>)}
        {tl.length > 4 ? <span data-fit-more={m("")} style={{ fontFamily: fam, fontSize: f(10.5, 12), color: sub, flexShrink: 0 }}>+{tl.length - 4}</span> : null}
        <span style={{ flex: 1 }} />
        <span style={{ width: 32, height: 32, borderRadius: discR, display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
          fontFamily: fam, fontSize: 10.5, fontWeight: "bold", letterSpacing: 0.3, color: sos, background: rgba(sos, 0.1), boxShadow: `inset 0 0 0 1px ${rgba(sos, 0.45)}` }}>SOS</span>
      </div>);
      })}
    </div>
  );
}

/** Значок стиля: маленькая главная — фон темы, строки текста (крупнее у крупного), полоса и кружок в цвете и материале
 *  стиля (v244: и виды v243), у строгих углов — углы строже. «Авто» — как тема сейчас (autoLight). */
function StyleThumb({ st, autoLight = false, h = 46, photo = null, hcNow = "normal" }) {
  const light = st.theme === "light" || (st.theme === "auto" && autoLight), base = light ? SAMPLE.light : SAMPLE.dark;
  const acc = toneOf(st.palette, base.accent), fill = toneOf(st.palette, base.fill), rim = toneOf(st.palette, base.rim);
  const big = st.text === "big" || st.text === "huge", bgs = BG_SWATCH[st.bg] || BG_SWATCH.warm, strict = st.corners === "strict";
  const inkA = (a) => (light ? `rgba(42,31,14,${a})` : `rgba(239,228,200,${a})`);
  const lk = st.look;
  const disc = lk === "lens" ? { background: `radial-gradient(circle at 35% 28%, ${light ? "rgba(255,255,255,0.92)" : "rgba(255,255,255,0.22)"}, ${rgba(acc, 0.16)} 64%)`,
      boxShadow: `inset 0 0 0 1px ${rgba(rim, 0.55)}, 0 0 0 2.5px ${rgba(acc, 0.16)}` }
    : lk === "frost" ? { background: light ? "rgba(255,255,255,0.78)" : "rgba(255,250,240,0.14)",
      boxShadow: `inset 0 0 0 1px ${light ? rgba(rim, 0.3) : "rgba(255,250,240,0.32)"}, 0 0 0 2.5px ${light ? rgba(acc, 0.1) : "rgba(255,250,240,0.1)"}` }
    : lk === "paper" ? { background: rgba(acc, 0.07), boxShadow: `inset 0 0 0 1px ${rgba(rim, 0.6)}, 0 0 0 2px ${light ? "#EDE4D0" : bgs.b}, 0 0 0 3px ${rgba(acc, 0.5)}` }
    : lk === "brass" ? { background: `linear-gradient(155deg, ${rgba(acc, 0.6)}, ${rgba(fill, 0.25)} 55%, ${rgba(acc, 0.45)})`,
      boxShadow: `inset 0 0 0 1px ${rgba(acc, 0.8)}, inset 0 1.5px 0 rgba(255,244,214,0.6)` }
    : lk === "neon" ? { background: light ? "rgba(255,255,255,0.45)" : "rgba(0,0,0,0.3)", boxShadow: `inset 0 0 0 1.5px ${rgba(acc, 0.95)}, 0 0 7px ${rgba(acc, 0.55)}` }
    : lk === "line" ? { boxShadow: `inset 0 0 0 1px ${rgba(acc, 0.7)}` }
    : { boxShadow: `inset 0 0 0 1.5px ${rgba(acc, 0.7)}` };
  const k = h / 46;
  return (
    <span aria-hidden="true" data-thumb-look={lk} data-thumb-hc={st.contrast === "high" ? "1" : undefined} style={{ display: "block", position: "relative", height: h, borderRadius: strict ? 4 : 10, overflow: "hidden",
      filter: st.contrast ? hcFilter(st.contrast, hcNow) : undefined,   // v248: контраст стиля — как будет
      background: fitBg(light, st.bg, st.lbg || "cream", st.wall || "none", photo, 0.25),
      boxShadow: light ? "inset 0 0 0 1px rgba(60,45,20,0.14)" : "inset 0 0 0 1px rgba(255,255,255,0.08)" }}>
      <span style={{ position: "absolute", left: 8 * k, top: 9 * k, width: st.text === "huge" ? "58%" : big ? "50%" : "42%", height: (st.text === "huge" ? 7.5 : big ? 6 : 4.5) * k, borderRadius: 3, background: inkA(0.78) }} />
      <span style={{ position: "absolute", left: 8 * k, top: (big ? 20 : 18) * k, width: "28%", height: (big ? 4 : 3) * k, borderRadius: 2, background: inkA(0.3) }} />
      <span style={{ position: "absolute", left: 8 * k, bottom: 9 * k, width: "50%", height: 3, borderRadius: 2, background: rgba(fill, 0.25) }}>
        <span style={{ display: "block", width: "64%", height: "100%", borderRadius: 2, background: fill }} />
      </span>
      <span style={{ position: "absolute", right: 9 * k, top: 11 * k, width: 22 * k, height: 22 * k, borderRadius: "50%", ...disc }} />
    </span>
  );
}

/** v250: края ленты стилей — затухают с той стороны, где есть ещё плитки (как капсула главной на узком телефоне, v249). */
export function stripFade(edge) {
  if (edge === "none") return {};
  const m = "linear-gradient(to right, " + (edge === "start" ? "#000" : "transparent, #000 26px") + ", " + (edge === "end" ? "#000" : "#000 calc(100% - 26px), transparent") + ")";
  return { WebkitMaskImage: m, maskImage: m };
}

export function AppearanceScreen({ T, a11y = false, look = "lens", big = false, themeAuto = false, onA11y = null, onBig = null, onThemeAuto = null,
  level = null, bg = "warm", calm = false, onBg = null, onCalm = null, lbg = "cream", onLbg = null, wall = "none", wallPhoto = null, onWall = null, onWallPhoto = null, onBack,
  toolsCtx = null, shiftOf = null, initialSheet = null, pinOk = false, who = null }) {   // v264: who — имя человека для примерки   // v259: pinOk — руководитель сети: «Стиль для всех»   // v249: кто человек для капсулы ({ staff, seasonal, newbie, cert }); нет — карточки инструментов нет (кухня);
  // shiftOf(date) — смена в этот день (lib/streak.js myShiftOn), для стиля по расписанию
  const light = !!a11y;
  const now = paletteNow();
  const curPal = now.id === CUSTOM_ID ? now : now.id;
  const lv = level == null ? (big ? 1 : 0) : level;   // v240: 0 — обычный, 1 — крупный, 2 — очень крупный
  const [sizeLive, setSizeLive] = React.useState(null);   // v242: где ручка ползунка, пока его тянут
  const sizeAt = sizeLive == null ? lv : sizeLive, sizeNear = Math.round(sizeAt);
  // v243: углы и плотность (v244: и в примерке — поля как остальные)
  const [shape, setShapeSt] = React.useState(() => ({ c: corners(), d: density() }));
  React.useEffect(() => { const on = () => setShapeSt({ c: corners(), d: density() }); window.addEventListener(SHAPE_EVENT, on); return () => window.removeEventListener(SHAPE_EVENT, on); }, []);
  // v248 (Доп. 574): шрифт и контраст — свои модули ставят их сами; экран слушает их события
  const [tc, setTc] = React.useState(() => ({ f: fontNow(), c: contrastNow() }));
  React.useEffect(() => { const on = () => setTc({ f: fontNow(), c: contrastNow() }); window.addEventListener(FONT_EVENT, on); window.addEventListener(CONTRAST_EVENT, on);
    return () => { window.removeEventListener(FONT_EVENT, on); window.removeEventListener(CONTRAST_EVENT, on); }; }, []);
  React.useLayoutEffect(() => { ensurePreviewFaces(); }, []);   // шрифты примерки и кнопок «Шрифт»
  // v265 (Доп. 591): детали вида (lib/details.js) — модуль ставит их сам, экран слушает его событие
  const [det, setDetSt] = React.useState(() => detailsNow());
  React.useEffect(() => { const on = () => setDetSt(detailsNow()); window.addEventListener(DETAILS_EVENT, on); return () => window.removeEventListener(DETAILS_EVENT, on); }, []);
  const current = { theme: themeAuto ? "auto" : light ? "light" : "dark", text: TEXT_LEVELS[lv], palette: curPal, look, bg, corners: shape.c, density: shape.d, lbg, wall,
    font: tc.f, contrast: tc.c };   // v246: и lbg, wall; v248: шрифт и контраст
  current.details = det;   // v265 (Доп. 591): и детали вида
  const [draft, setDraft] = React.useState(null);
  // v244: свои стили — список, ввод имени нового, правка (переименовать, удалить), удалённый с «Вернуть»
  const [myList, setMyList] = React.useState(() => myStyles());
  // v248: основа — последний выбранный стиль (lib/appearance.js): отмечен и с правками поверх
  const [baseKey, setBaseKey] = React.useState(() => styleBase());
  React.useEffect(() => { const on = () => setBaseKey(styleBase()); window.addEventListener(BASE_EVENT, on); return () => window.removeEventListener(BASE_EVENT, on); }, []);
  const commitBase = (k) => setBaseKey(setStyleBase(k));
  React.useEffect(() => { const on = () => setMyList(myStyles()); window.addEventListener(MY_EVENT, on); return () => window.removeEventListener(MY_EVENT, on); }, []);
  const [naming, setNaming] = React.useState(null);
  const [gone, setGone] = React.useState(null);
  // v250 (Доп. 576): разделы — строками, настройки раздела — в шторке снизу; после перезапуска (цвет) — та же шторка
  // ключ не стираем сразу: при запуске приложение может пересобрать экран, и второй раз шторка тоже должна открыться
  const [sheet, setSheet] = React.useState(() => {
    if (initialSheet) return initialSheet;
    try { const v = sessionStorage.getItem(SHEET_KEY); if (v) return v; } catch (e) {}
    return null;
  });
  const forgetSheet = () => { try { sessionStorage.removeItem(SHEET_KEY); } catch (e) {} };
  React.useEffect(() => { const t = setTimeout(forgetSheet, 4000); return () => clearTimeout(t); }, []);
  const sheetFrom = React.useRef(null);
  const openSheet = (id) => (e) => { vibrate("light"); forgetSheet(); sheetFrom.current = e && e.currentTarget ? e.currentTarget : null; setNaming(null); setSheet(id); };
  const closeSheet = () => { forgetSheet(); setSheet(null); const el = sheetFrom.current; sheetFrom.current = null; try { if (el) el.focus({ preventScroll: true }); } catch (e) {} };
  // v250: большую примерку пролистали — сверху полоска с тем же видом; тап по ней — к примерке
  const previewRef = React.useRef(null);
  const [peek, setPeek] = React.useState(null);   // null — не нужна; число — где верх окна приложения
  React.useEffect(() => {
    const el = previewRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return undefined;
    const io = new IntersectionObserver(([en]) => {
      const out = !en.isIntersecting || en.intersectionRatio < 0.2;
      let top = 0; try { const r = document.getElementById("root"); top = r ? Math.max(0, r.getBoundingClientRect().top) : 0; } catch (e) {}
      setPeek(out ? top : null);
    }, { threshold: [0, 0.2, 0.6] });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  // v250: лента стилей сразу показывает отмеченный (если он дальше края)
  const stripRef = React.useRef(null);
  // Владелец (видео с телефона): «Стили не свайпаются в стороны🥺 и такое ощущение, что исчезла функция добавить свой
  // стиль». Лента листается пальцем (класс sa-hscroll ниже), края затухают, когда дальше есть плитки, а если «+ Мой
  // стиль» уехал за край, та же кнопка стоит в шапке карточки
  const [stripEdge, setStripEdge] = React.useState("none");   // none — всё влезло; start, mid, end — где лента сейчас
  const [plusOut, setPlusOut] = React.useState(false);
  const syncStrip = React.useCallback(() => {
    const el = stripRef.current; if (!el) return;
    const max = el.scrollWidth - el.clientWidth, x = el.scrollLeft;
    const edge = max <= 2 ? "none" : x <= 2 ? "start" : x >= max - 2 ? "end" : "mid";
    setStripEdge((v) => (v === edge ? v : edge));
    const plus = el.querySelector("[data-my-save]");
    const out = !!plus && plus.getBoundingClientRect().right < el.getBoundingClientRect().left + 24;
    setPlusOut((v) => (v === out ? v : out));
  }, []);
  React.useEffect(() => {
    const el = stripRef.current; if (!el) return undefined;
    const on = el.querySelector('[data-on="1"]');
    if (on) {
      const d = on.getBoundingClientRect().left - el.getBoundingClientRect().left;
      if (d + on.offsetWidth > el.clientWidth - 8) el.scrollLeft += d - 48;
    }
    syncStrip();
    const t = setTimeout(syncStrip, 300);
    window.addEventListener("resize", syncStrip);
    return () => { clearTimeout(t); window.removeEventListener("resize", syncStrip); };
  }, [syncStrip]);
  const toPreview = () => {
    vibrate("light");
    const el = previewRef.current; if (!el) return;
    let sc = el.parentElement;
    while (sc && sc !== document.body) { const cs = getComputedStyle(sc); if (/(auto|scroll)/.test(cs.overflowY) && sc.scrollHeight > sc.clientHeight + 1) break; sc = sc.parentElement; }
    let calm = false; try { calm = calmOn(); } catch (e) {}
    try { if (sc && sc !== document.body) sc.scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" }); else window.scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" }); } catch (e) {}
  };
  const goneT = React.useRef(0);
  const [siHere, setSiHere] = React.useState(() => isSamsung() && prefersDark());   // v246: здесь — всегда, пока так
  React.useEffect(() => () => clearTimeout(goneT.current), []);
  // v241: блоки главной — сразу, без примерки и плашки
  const [blocks, setBlocks] = React.useState(() => homeBlocks());
  React.useEffect(() => { const on = () => setBlocks(homeBlocks()); window.addEventListener(BLOCKS_EVENT, on); return () => window.removeEventListener(BLOCKS_EVENT, on); }, []);
  const changeBlocks = (cfg) => { vibrate("light"); setBlocks(setHomeBlocks(cfg)); };
  // v249: инструменты капсулы — сразу, без примерки и плашки
  const tctx = toolsCtx || {};
  const [tools, setTools] = React.useState(() => homeTools(tctx));
  React.useEffect(() => { const on = () => setTools(homeTools(tctx)); window.addEventListener(TOOLS_EVENT, on); return () => window.removeEventListener(TOOLS_EVENT, on); }, [toolsCtx]);   // eslint-disable-line react-hooks/exhaustive-deps
  const changeTools = (list) => { vibrate("light"); setTools(setHomeTools(list, tctx)); };
  // v249: стиль по расписанию — настройки (ставит App по событию); строка «сейчас» обновляется раз в полминуты
  const [auto, setAuto] = React.useState(() => autoCfg());
  React.useEffect(() => { const on = () => setAuto(autoCfg()); window.addEventListener(AUTO_EVENT, on); return () => window.removeEventListener(AUTO_EVENT, on); }, []);
  const [, setAutoTick] = React.useState(0);
  React.useEffect(() => { if (!auto.on) return undefined; const t = setInterval(() => setAutoTick((v) => v + 1), 30000); return () => clearInterval(t); }, [auto.on]);
  const changeAuto = (patch) => { vibrate("light"); if (patch.on === false) writeAutoLast(null); setAuto(setAutoCfg({ ...auto, ...patch })); };
  // v250 (Доп. 576): стрелки «выше/ниже» у блоков и инструментов ушли — пальцем — капсула (кружки; тап — убрать) и блоки главной (строки за ручку)
  const tdrag = useDragSort({ ids: tools, onOrder: (l) => changeTools(l), onTap: (id) => changeTools(toggleTool(tools, id)), mode: "slots" });
  const bdrag = useDragSort({ ids: blocks.order, onOrder: (o) => changeBlocks({ ...blocks, order: o }), mode: "list" });
  // свой цвет: с чего начать ползунки — сохранённый свой, иначе оттенок текущей палитры (у золота — бирюза, чтобы сразу видно)
  const [mine, setMine] = React.useState(() => (now.id === CUSTOM_ID ? { hue: now.hue, chroma: now.chroma } : { hue: now.hue != null ? now.hue : 200, chroma: now.hue != null ? now.chroma : 0.8 }));
  const diff = draftDiff(current, draft);
  const pending = diff.length > 0;
  // v248: стиль выбран, а всё, чем он отличался, уже поменяли «сразу» (вид, фон…): он и есть основа, примерка пуста
  React.useEffect(() => { if (draft && draft.base && !pending) { commitBase(draft.base); setDraft(null); } }, [draft, pending]);
  const view = { ...current };
  for (const k of diff) view[k] = draft[k];
  const vLight = view.theme === "auto" ? light : view.theme === "light";
  const vPal = view.palette;
  const vCustom = !!(paletteOf(vPal) && paletteOf(vPal).id === CUSTOM_ID);
  const gold = light ? GOLD_INK : GOLD;
  const line = light ? pcolor("rgba(139,106,48,0.18)") : "rgba(255,255,255,0.08)";
  const card = { ...T.modCard, display: "block", padding: "12px 14px 14px", marginBottom: 12 };
  const head = (t) => <div style={{ ...labelStyle(tsize(13, 14)), color: gold }}>{t}</div>;
  // v248 (Доп. 574): подписи строк «Тема и текст» — под самую длинную («Контраст»: без засечек при очень крупном ~77 px)
  const LW = tsize(72, 76);
  const note = (t) => <div style={{ ...T.modSub, whiteSpace: "normal", marginTop: 4, lineHeight: 1.5 }}>{t}</div>;
  const optBase = { display: "flex", flexDirection: "column", alignItems: "center", gap: 7, padding: "11px 4px 9px", borderRadius: 14, cursor: "pointer",
    background: "transparent", fontFamily: "Georgia, serif", WebkitTapHighlightColor: "transparent", minWidth: 0 };
  const tile = (on, edge) => ({ border: "1px solid " + (on ? rgba(edge, light ? 0.75 : 0.8) : line), background: on ? rgba(edge, 0.1) : "transparent" });
  // v244: поле имени своего стиля; 16px — иначе iPhone приближает страницу при вводе
  const field = { flex: 1, minWidth: 0, boxSizing: "border-box", padding: "9px 12px", borderRadius: 12, border: "1px solid " + rgba(gold, 0.45), outline: "none",
    background: light ? "rgba(255,255,255,0.7)" : "rgba(255,255,255,0.05)", color: T.modTitle.color, fontFamily: "Georgia, serif", fontSize: 16 };

  // черновик: поле, которое поменяли «сразу», из него уходит (иначе плашка звала бы вернуть только что выбранное)
  const drop = (k) => setDraft((d) => { if (!d || d[k] == null) return d; const n = { ...d }; delete n[k]; return n; });
  // v248: правка поверх выбранного стиля в примерке — стиль остаётся основой (имя и base не теряются)
  const put = (fields) => setDraft((d) => ({ ...(d || {}), ...fields, label: d && d.label ? d.label : null, base: d && d.base ? d.base : undefined }));
  // v248: стиль ставит в примерку только свои поля (тема, цвет, вид, фон; у некоторых — текст, шрифт, контраст)
  const fromStyle = (st, base) => { const d = { label: st.name, base }; for (const k of FIELDS) if (st[k] != null) d[k] = st[k]; return d; };
  const pickTheme = (v) => smoothly(() => { if (v === "auto") { if (onThemeAuto) onThemeAuto(true); } else if (onA11y) onA11y(v === "light"); drop("theme"); }, '[data-ql-seg="Тема"]');   // v242: плавно
  const pickText = (v) => { if (onBig) onBig(level == null ? v !== "normal" : v); drop("text"); };   // v240: имя размера
  const pickBg = (v) => smoothly(() => { if (onBg) onBg(v); drop("bg"); }, '[data-ql-seg="Фон"]');   // v242: плавно
  const pickLbg = (v) => smoothly(() => { if (onLbg) onLbg(v); drop("lbg"); }, '[data-ql-seg="Фон"]');   // v246: фон светлой темы
  // v246: картинка под стеклом — сразу и плавно; своё фото — выбрать с телефона, уменьшить и размыть здесь же
  const fileRef = React.useRef(null);
  const [photoBusy, setPhotoBusy] = React.useState(false);
  const [photoErr, setPhotoErr] = React.useState(null);
  const hasPhoto = !!(wallPhoto && wallPhoto.src);
  const openPicker = () => { setPhotoErr(null); try { if (fileRef.current) fileRef.current.click(); } catch (e) {} };
  const pickWall = (v) => {
    if (v === "own" && !hasPhoto) { vibrate("light"); openPicker(); return; }
    if (v === wall) return;
    vibrate("light");
    smoothly(() => { if (onWall) onWall(v); drop("wall"); }, '[data-appear="wall"]');
  };
  const onFile = async (e) => {
    const f = e.target.files && e.target.files[0];
    try { e.target.value = ""; } catch (_) {}
    if (!f) return;
    setPhotoBusy(true); setPhotoErr(null);
    try {
      const p = await makeWallPhoto(f);
      if (onWallPhoto && onWallPhoto(p) === false) { setPhotoErr("Фото не поместилось в память телефона. Попробуй другое."); return; }
      vibrate("success");
      smoothly(() => { if (onWall) onWall("own"); drop("wall"); }, '[data-appear="wall"]');
    } catch (err) { setPhotoErr("Не получилось открыть это фото. Попробуй другое."); }
    finally { setPhotoBusy(false); }
  };
  const removePhoto = () => { vibrate("light"); smoothly(() => { if (wall === "own" && onWall) onWall("none"); if (onWallPhoto) onWallPhoto(null); drop("wall"); }, '[data-appear="wall"]'); };
  // v256: сила размытия — та же фотография из чёткой копии; у фото до v256 копии нет: сила запомнится для следующего фото
  const photoBlur = (wallPhoto && wallPhoto.blur) || "strong";
  const pickBlur = async (v) => {
    setWallBlur(v);
    const sharp = wallSharp();
    if (!sharp) { setPhotoErr("Это фото сохранено уже размытым. Выбери его заново, и сила размытия применится."); return; }
    setPhotoBusy(true); setPhotoErr(null);
    try {
      const p = await reblurWallPhoto(sharp, v);
      if (onWallPhoto && onWallPhoto(p) === false) { setPhotoErr("Фото не поместилось в память телефона. Попробуй другое."); return; }
      vibrate("success");
    } catch (err) { setPhotoErr("Не получилось поменять размытие. Попробуй ещё раз."); }
    finally { setPhotoBusy(false); }
  };
  const pickLook = (v) => { if (v === look) return; vibrate("light"); smoothly(() => { setHomeLook(v); drop("look"); }, '[data-appear="look"]'); };   // v242: плавно
  // v243: углы и плотность — сразу и плавно
  const pickCorners = (v) => smoothly(() => { setCorners(v); drop("corners"); }, '[data-ql-seg="Углы"]');
  const pickDensity = (v) => smoothly(() => { setDensity(v); drop("density"); }, '[data-ql-seg="Плотность"]');
  // v248: шрифт и контраст — сразу и плавно
  const pickFont = (v) => smoothly(() => { setFont(v); drop("font"); }, '[data-ql-seg="Шрифт"]');
  const pickContrast = (v) => smoothly(() => { setContrast(v); drop("contrast"); }, '[data-ql-seg="Контраст"]');
  // v265 (Доп. 591): деталь — сразу и плавно, как углы. Форма при строгих углах их и снимает: иначе её не видно
  const pickDetail = (a, v) => {
    if (parseDetails(det)[a] === v) return;
    vibrate("light");
    smoothly(() => { if (a === "shape" && v !== "auto" && shape.c === "strict") setCorners("soft"); setDetails(withDetail(det, a, v)); drop("details"); }, '[data-det-axis="' + a + '"]');
  };
  const resetDetails = () => { vibrate("light"); smoothly(() => { setDetails(DETAILS_AUTO); drop("details"); }, '[data-appear="details"]'); };
  const pickPalette = (id) => { vibrate("light"); put({ palette: id }); };
  const pickMine = (hue, chroma) => { const m = { hue, chroma }; setMine(m); put({ palette: makeCustom(hue, chroma) }); };
  const pickStyle = (st) => { vibrate("light"); setDraft(fromStyle(st, st.id)); };   // v240: и фон (у светлых его нет); v248: только поля стиля
  // v244: «Вернуть как было» — и углы с плотностью: всё через примерку (раньше углы и плотность возвращались сразу)
  // v259: «как было» — это закреплённое «для всех», если оно есть (основа — его стиль), иначе вид приложения
  const [def, setDef] = React.useState(() => lookDefault());
  React.useEffect(() => { const on = () => setDef(lookDefault()); window.addEventListener(DEF_EVENT, on); return () => window.removeEventListener(DEF_EVENT, on); }, []);
  const stock = React.useMemo(() => defView(def, DEFAULTS), [def]);
  const reset = () => { vibrate("light"); if (!matchStyle(current, stock)) setDraft({ ...stock, label: "Как было", base: def.sa_style_base || "brand" }); };   // v248: основа — «Фирменный»
  const cancel = () => { vibrate("light"); setDraft(null); };
  const setTheme = (t) => { if (t === "auto") { if (onThemeAuto) onThemeAuto(true); } else if (onA11y) onA11y(t === "light"); };
  // v244: «Применить» — lib/look-apply.js (то же, что у кисти): цвет — перезапуск с возвратом сюда, остальное — плавно, разом
  const apply = () => {
    if (!pending) { setDraft(null); return; }
    vibrate("light");
    const to = {};
    for (const k of diff) to[k] = draft[k];
    if (draft.base) commitBase(draft.base);   // v248: основа — до смены цвета (она перезапускает)
    try { if (sheet && needsRestart(current, draft)) sessionStorage.setItem(SHEET_KEY, sheet); } catch (e) {}   // v250: вернуться в ту же шторку
    applyLook(current, to, { setTheme, also: () => setDraft(null), reopen: "appearance" });
  };
  // v244: свои стили
  const writeMy = (list) => setMyList(writeMyStyles(list));
  // v248: что отмечено — основа (готовый или свой), иначе полное совпадение; правки поверх — словами
  const sel = pickedStyle(view, draft && draft.base ? draft.base : baseKey, myList);
  const myOn = sel && sel.mine ? sel.style : null;
  const selMod = !!sel && sel.changes.length > 0;
  // сохранить как свой — он и станет основой (если не в примерке)
  const saveMine = () => { const l = addMyStyle(myList, view, naming); if (l) { vibrate("success"); writeMy(l); if (!pending) commitBase("my:" + l[l.length - 1].id); } setNaming(null); };
  const pickMy = (st) => { vibrate("light"); setDraft(fromStyle(st, "my:" + st.id)); };   // v248: все поля своего стиля, основа — он
  const delMy = (st) => {
    vibrate("light");
    const at = myList.findIndex((x) => x.id === st.id);
    writeMy(removeMyStyle(myList, st.id)); setGone({ st, at });
    clearTimeout(goneT.current); goneT.current = setTimeout(() => setGone(null), 6000);
  };
  const undoDel = () => { if (!gone) return; vibrate("light"); writeMy(restoreMyStyle(myList, gone.st, gone.at)); setGone(null); clearTimeout(goneT.current); };


  const atDefaults = matchStyle(current, stock);
  // v259: «Стиль для всех» — руководитель сети закрепляет свой вид: его видят все, кто только пришёл или ничего не менял
  const [pin, setPin] = React.useState({ busy: false, msg: "" });
  const hasDef = Object.keys(def).length > 0;
  const defStyle = hasDef ? STYLES.find((st) => matchStyle(stock, st)) : null;
  const pinSame = hasDef && matchStyle(current, stock);
  const pinSend = async (data) => {
    if (pin.busy) return;
    vibrate("light"); setPin({ busy: true, msg: "" });
    let msg = "";
    try {
      const res = await sbRpc("look_default_set", { p_token: saToken(), p_data: data });
      if (rpcMissing(res)) msg = "На сервере ещё нет этапа 85, закрепить пока нельзя";
      else if (!res || res.ok !== true) msg = res && res.error === "forbidden" ? "Закреплять может только руководитель сети" : "Не получилось, попробуй ещё раз";
      else {
        // у себя — как было: свой вид остаётся своим (и после «Снять»)
        writeDefault(data || {}, res.at); writeApplied({}); setDef(lookDefault());
        try { window.dispatchEvent(new Event(DEF_EVENT)); } catch (e) {}
        msg = data ? "Готово: этот вид теперь у всех, кто ничего не менял" : "Снято: у всех снова вид приложения";
      }
    } catch (e) { msg = "Нет связи, попробуй позже"; }
    setPin({ busy: false, msg });
  };
  const pinMine = () => pinSend(pinSnap(undefined, now.id === CUSTOM_ID ? null : now.id));
  const unpin = () => pinSend(null);
  const mineSpec = makeCustom(mine.hue, mine.chroma);
  const mineSwatch = swatchOf(mineSpec, light);
  const hueTrack = `linear-gradient(90deg, ${RAINBOW(light, mine.chroma).join(", ")})`;
  const chromaTrack = `linear-gradient(90deg, ${swatchOf(makeCustom(mine.hue, CHROMA_MIN), light)}, ${swatchOf(makeCustom(mine.hue, (CHROMA_MIN + CHROMA_MAX) / 2), light)}, ${swatchOf(makeCustom(mine.hue, CHROMA_MAX), light)})`;
  const what = describeDraft(current, draft);
  // v248: в примерке стиль и правки поверх него — «Стиль «Ночь» с правками»
  const barBase = draft && draft.base ? styleByKey(draft.base, myList) : null;
  const barExtra = !!barBase && baseChanges(barBase, view).length > 0;
  const barHead = draft && draft.label === "Как было" && !barExtra ? "Вернуть как было" : draft && draft.label ? "Стиль «" + draft.label + "»" + (barExtra ? " с правками" : "") : "Новое";
  // v248: значок «с правками» на отмеченной плитке — карандаш в углу
  const modBadge = (
    <span aria-hidden="true" data-style-mod="" style={{ position: "absolute", top: 3, right: 3, width: 18, height: 18, borderRadius: "50%", display: "inline-flex", alignItems: "center", justifyContent: "center",
      background: light ? "#FFF8E8" : bsurf("#1F170C"), boxShadow: "inset 0 0 0 1px " + rgba(gold, 0.7) + ", 0 1px 3px rgba(0,0,0,0.3)" }}>
      {ic(<path d="M5 19l1-4L15.5 5.5a1.6 1.6 0 0 1 2.3 0l.7.7a1.6 1.6 0 0 1 0 2.3L9 18l-4 1z" />, gold, 10, 2)}
    </span>);
  const barBg = light ? "rgba(244,237,221,0.96)" : "rgba(22,17,10,0.95)";

  // ── v250 (Доп. 576): экран — коротко. Сверху примерка, под ней тема и текст, стили лентой, остальное строками
  // «Цвет · Золото»; настройки раздела — в шторке снизу (ui/appear-sheet.jsx) с мини-примеркой. Пролистали примерку —
  // сверху полоска с тем же видом. Инструменты и блоки главной переставляются пальцем (ui/drag-sort.js).
  const fitProps = { light: vLight, level: Math.max(0, TEXT_LEVELS.indexOf(view.text)), look: view.look, pal: vPal, pending, bg: view.bg, blocks, shape: { c: view.corners, d: view.density },
    lbg: view.lbg, wall: view.wall, photo: wallPhoto, font: view.font, hc: view.contrast, hcNow: tc.c, tools: toolsCtx ? tools : null, seasonal: !!tctx.seasonal };
  fitProps.det = view.details;   // v265 (Доп. 591): и детали вида — форма и наклейка в примерке
  fitProps.who = who;   // v264 (Доп. 590): в примерке — имя того, кто меняет стиль
  // мини-примерка: та же главная, уменьшенная (zoom), сверху обрезана по высоте
  const PEEK_W = 300;
  const mini = (w, h, props, extra = null) => (
    <span aria-hidden="true" data-fit-mini="" style={{ display: "block", width: w, height: h, borderRadius: 12, overflow: "hidden", flexShrink: 0, position: "relative", ...extra }}>
      <span style={{ display: "block", width: PEEK_W, zoom: w / PEEK_W }}><Fitting {...props} mark={false} /></span>
    </span>);
  // как выглядел бы стиль: то, что сейчас, и поверх поля стиля (у готовых — только свои)
  const styleView = (st) => { const v = { ...current }; for (const k of FIELDS) if (st[k] != null) v[k] = st[k]; return v; };
  const styleFit = (st) => { const v = styleView(st); const lt = v.theme === "auto" ? light : v.theme === "light";
    return { ...fitProps, light: lt, level: Math.max(0, TEXT_LEVELS.indexOf(v.text)), look: v.look, pal: v.palette, pending: false, bg: v.bg, shape: { c: v.corners, d: v.density },
      lbg: v.lbg || "cream", wall: v.wall || "none", font: v.font || "serif", hc: v.contrast || "normal", det: v.details || DETAILS_AUTO }; };
  const nameOfTool = (id) => (id === "ob" ? obName(tctx.seasonal) : TOOL_NAMES[id]);
  const subOfTool = (id) => (id === "ob" ? obSub(tctx.seasonal) : TOOL_SUBS[id]);
  const chev = ic(<path d="M9 6l6 6-6 6" />, T.modSub.color, 15, 2);
  const lbl = (t) => <span style={{ ...labelStyle(tsize(13, 14)), color: T.modSub.color }}>{t}</span>;

  // ── значения строк: что стоит сейчас (с примеркой) ──
  const palName = vCustom ? "Свой цвет" : (paletteOf(vPal) && paletteOf(vPal).name) || "Золото";
  const lookVal = [LOOK_TEXT[view.look] ? LOOK_TEXT[view.look].name : LOOK_TEXT.lens.name, view.corners === "strict" ? "строгие углы" : null, view.density === "dense" ? "компактно" : null].filter(Boolean).join(", ");
  const fontVal = [FONT_NAMES[view.font] || FONT_NAMES.serif, onBg ? "фон " + String(vLight ? LBG_NAMES[view.lbg] || LBG_NAMES.cream : BG_NAMES[view.bg] || BG_NAMES.warm).toLowerCase() : null,
    view.contrast === "high" ? "высокий контраст" : null].filter(Boolean).join(", ");
  const wallVal = view.wall !== "none" && !(view.wall === "own" && !hasPhoto) ? WALL_NAMES[view.wall] : "нет";
  const homeVal = isDefaultBlocks(blocks) ? "как было" : [blocks.order.join() !== ORDERABLE.join() ? "свой порядок" : null,
    blocks.hidden.length ? "скрыто: " + blocks.hidden.map((x) => BLOCK_NAMES[x].toLowerCase()).join(", ") : null].filter(Boolean).join(", ");
  const toolsVal = tools.length ? tools.map(nameOfTool).join(", ") : "только SOS";
  const autoStyleName = (k) => { const st = styleByKey(k, myList); return st ? "«" + st.name + "»" : "?"; };
  const autoVal = auto.on ? (auto.mode === "shift" ? "на смене " : auto.from + "–" + auto.to + " ") + autoStyleName(auto.work) + ", потом " + autoStyleName(auto.rest) : "выключено";
  const glyph = (d) => (
    <span style={{ width: 32, height: 32, borderRadius: "50%", display: "grid", placeItems: "center", background: rgba(gold, light ? 0.1 : 0.09), boxShadow: "inset 0 0 0 1px " + rgba(gold, 0.35) }}>{ic(d, gold, 16)}</span>);
  const rows = [
    ["color", "Цвет", palName, <Swatch id={vPal} light={light} size={24} />],
    ["look", "Вид", lookVal, <span style={{ transform: "scale(0.8)", display: "inline-flex" }}><LookGlyph kind={view.look} gold={gold} light={light} /></span>],
    // v265 (Доп. 591): детали вида — форма, объём, подписи, нажатие, полоски, рисунки
    ["details", "Детали", shortDetails(view.details), glyph(<><rect x="4" y="4" width="7" height="7" rx="2" /><circle cx="16.5" cy="7.5" r="3.5" /><path d="M4.5 20l3-5.2 3 5.2z" />
      <path d="M13 20v-4.5a2.5 2.5 0 0 1 2.5-2.5H20v4.5a2.5 2.5 0 0 1-2.5 2.5z" /></>)],
    ["font", onBg ? "Шрифт и фон" : "Шрифт и контраст", fontVal,
      <span style={{ width: 32, height: 32, borderRadius: 10, display: "grid", placeItems: "center", fontFamily: familyOf(view.font), fontSize: 16, color: gold, background: plainBg(vLight, view.bg, view.lbg),
        boxShadow: "inset 0 0 0 1px " + rgba(gold, 0.35), filter: hcFilter(view.contrast, tc.c) }}>Аа</span>],
    onWall ? ["wall", "Картинка", wallVal, <span style={{ width: 32, height: 32, borderRadius: 10, display: "block", background: fitBg(vLight, view.bg, view.lbg, view.wall, wallPhoto, 0.3), boxShadow: "inset 0 0 0 1px " + rgba(gold, 0.35) }} />] : null,
    ["home", "Главная", homeVal, glyph(<><rect x="4" y="4" width="16" height="4" rx="1.5" /><rect x="4" y="10" width="16" height="4" rx="1.5" /><rect x="4" y="16" width="10" height="4" rx="1.5" /></>)],
    toolsCtx ? ["tools", "Инструменты", toolsVal, glyph(<><rect x="2.5" y="7.5" width="19" height="9" rx="4.5" /><circle cx="7.5" cy="12" r="1.6" /><circle cx="12" cy="12" r="1.6" /><circle cx="16.5" cy="12" r="1.6" /></>)] : null,
    ["auto", "По расписанию", autoVal, glyph(<><circle cx="12" cy="12" r="8" /><path d="M12 7.5V12l3 2" /></>)],
  ].filter(Boolean);
  const SHEET_TITLE = { color: "Цвет", look: "Вид", details: "Детали", font: onBg ? "Шрифт и фон" : "Шрифт и контраст", wall: "Картинка под стеклом", home: "Главная", tools: "Инструменты",
    auto: "Стиль по расписанию", mine: "Мои стили" };
  const SHEET_NOTE = {
    color: "Кнопки, подписи и полосы. Медали, треки и вино остаются своими.",
    look: "Материал кнопок и карточек на всех экранах.",
    details: "Возьми у любого вида форму, объём, подписи и остальное и смешай по-своему.",
    font: "Шрифт, фон темы и контраст для яркого света.",
    wall: "Размытая картинка под карточками, как обои.",
    home: "Тяни строку за ручку слева, чтобы поменять порядок.",
    tools: "Тяни значок, чтобы переставить. Нажми, чтобы убрать.",
    auto: "На смене один стиль, вне смены другой.",
  };

  // ── плитка стиля в ленте: живая мини-главная этого стиля ──
  const TW = tsize(112, 124);
  const styleTile = ({ st, mine: isMy }) => {
    const on = isMy ? !!myOn && myOn.id === st.id : !!sel && !sel.mine && sel.key === st.id;
    const mod = on && selMod;
    const nowSt = matchStyle(current, st);
    const key = isMy ? "my:" + st.id : st.id;
    const choose = () => { if (on && !pending && !mod) return; if (nowSt) { vibrate("light"); setDraft(null); commitBase(key); return; } if (isMy) pickMy(st); else pickStyle(st); };
    return (
      <div key={key} {...(isMy ? { "data-my-style": st.id } : { "data-style": st.id })} data-on={on ? "1" : undefined} data-mod={mod ? "1" : undefined} role="radio" aria-checked={on}
        aria-label={st.name + (on ? (mod ? ", сейчас, с твоими правками" : ", сейчас") : "")} data-appear-tile="" tabIndex={0} onClick={choose} onKeyDown={onActivate(choose).onKeyDown}
        style={{ ...optBase, position: "relative", alignItems: "stretch", gap: 6, padding: 5, width: TW, flexShrink: 0, scrollSnapAlign: "start", ...tile(on, gold) }}>
        {mini(TW - 12, Math.round((TW - 12) * 0.84), styleFit(st))}
        {mod ? modBadge : null}
        <span data-style-name={st.font || undefined} style={{ fontSize: tsize(12.5, 13.5), lineHeight: 1.2, color: on ? T.modTitle.color : T.modSub.color, textAlign: "center", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
          fontFamily: st.font ? familyOf(st.font) : undefined }}>{st.name}</span>
      </div>);
  };
  const myFull = myList.length >= MY_MAX;
  const plusGo = () => { if (myFull) { openSheet("mine")(null); return; } vibrate("light"); setNaming(autoName(myList)); };
  const plusLabel = myFull ? "Своих стилей шесть из шести: удали ненужный" : pending ? "Сохранить примерку как мой стиль" : "Сохранить как мой стиль";
  const plusTile = (
    <div key="+" data-my-save="" role="button" tabIndex={0} aria-label={plusLabel}
      onClick={plusGo} onKeyDown={onActivate(plusGo).onKeyDown}
      style={{ ...optBase, width: TW, flexShrink: 0, gap: 6, padding: 5, justifyContent: "flex-start", border: "1px dashed " + rgba(gold, myFull ? 0.3 : 0.6), scrollSnapAlign: "start" }}>
      <span style={{ width: TW - 12, height: Math.round((TW - 12) * 0.84), borderRadius: 12, display: "grid", placeItems: "center", background: rgba(gold, light ? 0.07 : 0.06) }}>
        <span style={{ width: 38, height: 38, borderRadius: "50%", display: "grid", placeItems: "center", boxShadow: "inset 0 0 0 1px " + rgba(gold, 0.55), background: rgba(gold, 0.1) }}>
          {ic(<path d="M12 5v14M5 12h14" />, gold, 18, 2)}
        </span>
      </span>
      <span style={{ fontSize: tsize(12.5, 13.5), lineHeight: 1.2, color: myFull ? T.modSub.color : T.modTitle.color, textAlign: "center", whiteSpace: "nowrap" }}>{myFull ? "6 из 6" : "Мой стиль"}</span>
    </div>);

  // ── разделы: то, что раньше было карточками, теперь — содержимое шторок ──
  const secColor = () => (
    <div data-appear="color">
      <div role="radiogroup" aria-label="Цвет приложения" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(64px, 1fr))", gap: 8, marginTop: 10 }}>
        {PALETTES.map((p) => {
          const on = !vCustom && paletteOf(vPal) && paletteOf(vPal).id === p.id;
          const edge = toneOf(p.id, (light ? SAMPLE.light : SAMPLE.dark).fill);
          const choose = () => { if (!on) pickPalette(p.id); };
          return (
            <div key={p.id} data-palette={p.id} data-on={on ? "1" : undefined} role="radio" aria-checked={!!on} aria-label={p.name + (now.id === p.id ? ", сейчас" : "")} data-appear-tile=""
              tabIndex={0} onClick={choose} onKeyDown={onActivate(choose).onKeyDown}
              style={{ ...optBase, ...tile(on, edge) }}>
              <Swatch id={p.id} light={light} on={on} />
              <span style={{ fontSize: tsize(12, 13), lineHeight: 1.2, color: on ? T.modTitle.color : T.modSub.color, textAlign: "center", maxWidth: "100%", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{p.name}</span>
            </div>
          );
        })}
        {(() => {
          const on = vCustom;
          const choose = () => { if (!on) { vibrate("light"); pickMine(mine.hue, mine.chroma); } };
          return (
            <div data-palette={CUSTOM_ID} data-on={on ? "1" : undefined} role="radio" aria-checked={on} aria-label={"Свой цвет" + (now.id === CUSTOM_ID ? ", сейчас" : "")} data-appear-tile=""
              tabIndex={0} onClick={choose} onKeyDown={onActivate(choose).onKeyDown}
              style={{ ...optBase, gridColumn: "span 2", flexDirection: "row", gap: 10, padding: "10px 12px", justifyContent: "flex-start", ...tile(on, mineSwatch) }}>
              <Swatch id={mineSpec} light={light} on={on} rainbow={!on} />
              <span style={{ minWidth: 0, textAlign: "left" }}>
                <span style={{ display: "block", fontSize: tsize(13, 14), color: on ? T.modTitle.color : T.modSub.color }}>Свой цвет</span>
                <span style={{ display: "block", fontSize: tsize(11.5, 12.5), color: T.modSub.color, marginTop: 1 }}>любой оттенок</span>
              </span>
            </div>
          );
        })()}
      </div>
      {vCustom ? (
        <div data-appear-custom="" style={{ marginTop: 14 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", ...T.modSub, fontSize: tsize(12.5, 13.5) }}>
            <span>Оттенок</span><span style={{ width: 14, height: 14, borderRadius: "50%", background: mineSwatch, boxShadow: "inset 0 0 0 1px rgba(0,0,0,0.2)" }} />
          </div>
          <input type="range" className="sa-ap-range" data-hue-slider="" min={0} max={359} step={1} value={mine.hue} aria-label="Оттенок"
            onChange={(e) => pickMine(+e.target.value, mine.chroma)} style={{ "--trk": hueTrack, "--thumb": mineSwatch }} />
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", ...T.modSub, fontSize: tsize(12.5, 13.5), marginTop: 8 }}>
            <span>Спокойный</span><span>Сочный</span>
          </div>
          <input type="range" className="sa-ap-range" data-chroma-slider="" min={Math.round(CHROMA_MIN * 100)} max={Math.round(CHROMA_MAX * 100)} step={1} value={Math.round(mine.chroma * 100)}
            aria-label="Насыщенность: спокойный или сочный" onChange={(e) => pickMine(mine.hue, +e.target.value / 100)} style={{ "--trk": chromaTrack, "--thumb": mineSwatch }} />
          <div style={{ ...T.modSub, whiteSpace: "normal", lineHeight: 1.5, marginTop: 6, fontSize: tsize(12, 13) }}>Яркость как у золота: текст читается при любом цвете.</div>
        </div>
      ) : null}
    </div>);

  let calmNow = !!calm; try { calmNow = calmNow || calmOn(); } catch (e) {}   // v252: живые карточки материалов — неподвижны в спокойном режиме
  const secLook = () => (
    <div data-appear="look">
      {/* v252 (Доп. 578): материалы живыми карточками — каждая сама из своего материала, со своим движением (блик,
          отлив, свечение); выбираешь глазами. В спокойном режиме и при «уменьшить движение» — неподвижны */}
      <div role="radiogroup" aria-label="Вид приложения" data-mat-grid="" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: 9, marginTop: 10 }}>
        {LOOK_ORDER.filter((v) => LOOKS.includes(v)).map((v, i) => (
          <MatTile key={v} v={v} on={v === look} light={light} acc={gold} live={!calmNow} idx={i} onPick={() => pickLook(v)}
            ink={T.modTitle.color} sub={T.modSub.color} />))}
      </div>
      {/* v243: две строки к виду — углы и плотность, сразу */}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", columnGap: 12, rowGap: 6, marginTop: 14 }}>
        <span style={{ width: 86, flexShrink: 0, ...labelStyle(tsize(13, 14)), color: T.modSub.color }}>Углы</span>
        <Seg light={light} label="Углы" opts={CORNER_OPTS} value={shape.c} onPick={pickCorners} sub={T.modSub.color} />
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", columnGap: 12, rowGap: 6, marginTop: 10 }}>
        <span style={{ width: 86, flexShrink: 0, ...labelStyle(tsize(13, 14)), color: T.modSub.color }}>Плотность</span>
        <Seg light={light} label="Плотность" opts={DENSITY_OPTS} value={shape.d} onPick={pickDensity} sub={T.modSub.color} />
      </div>
      <div style={{ ...T.modSub, fontSize: tsize(12, 13), marginTop: 6, lineHeight: 1.45 }}>{shape.d === "dense" ? "Меньше воздуха: на экран влезает больше." : "Карточкам свободно, как было."}</div>
    </div>);

  // v265 (Доп. 591): «Детали» — шесть рядов плиток; первая — «как у вида» (под ней — что у вида сейчас). Выбор — сразу
  const detNow = parseDetails(det), detNat = nativeOf(look, wall), detClassic = !lensOn(look);
  React.useLayoutEffect(() => { if (sheet === "details") ensureSkinsCss(); }, [sheet]);   // рукописный шрифт плитки «От руки»
  const secDetails = () => (
    <div data-appear="details">
      {detClassic ? <div data-det-classic="" style={{ ...T.modSub, whiteSpace: "normal", lineHeight: 1.45, fontSize: tsize(12.5, 13.5), marginTop: 6 }}>В «Классике» детали не видны: они работают в любом другом виде.</div> : null}
      {AXES.map((a) => (
        <div key={a} data-det-axis={a} style={{ marginTop: 14 }}>
          <div style={{ display: "flex", alignItems: "baseline", flexWrap: "wrap", columnGap: 10, rowGap: 2 }}>
            <span style={{ ...labelStyle(tsize(13, 14)), color: T.modSub.color }}>{AXIS_NAMES[a]}</span>
            <span style={{ ...T.modSub, fontSize: tsize(11.5, 12.5), whiteSpace: "normal", lineHeight: 1.35 }}>{AXIS_NOTES[a]}</span>
          </div>
          <div role="radiogroup" aria-label={AXIS_NAMES[a]} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(" + tsize(78, 88) + "px, 1fr))", gap: 7, marginTop: 8 }}>
            {VALUES[a].map((v) => {
              const on = detNow[a] === v, pick = () => pickDetail(a, v), shown = v === "auto" ? detNat[a] : v;
              return (
                <div key={v} data-det-opt={a + ":" + v} data-on={on ? "1" : undefined} role="radio" aria-checked={on} data-appear-tile="" tabIndex={0}
                  aria-label={AXIS_NAMES[a] + ": " + VALUE_NAMES[a][v] + (v === "auto" ? " (" + VALUE_NAMES[a][detNat[a]].toLowerCase() + ")" : "")}
                  onClick={pick} onKeyDown={onActivate(pick).onKeyDown} style={{ ...optBase, position: "relative", gap: 5, padding: "9px 3px 7px", ...tile(on, gold) }}>
                  {on ? (
                    <span aria-hidden="true" data-det-check="" style={{ position: "absolute", top: 5, right: 5, width: 16, height: 16, borderRadius: "50%", background: gold, display: "grid", placeItems: "center" }}>
                      {ic(<path d="M5 12.5l4.5 4.5L19 7.5" />, light ? "#FFF8E8" : "#1A1008", 10, 3)}
                    </span>) : null}
                  <DetailThumb axis={a} v={shown} light={light} acc={gold} />
                  <span style={{ fontSize: tsize(11.5, 12.5), lineHeight: 1.15, color: on ? T.modTitle.color : T.modSub.color, textAlign: "center" }}>{VALUE_NAMES[a][v]}</span>
                  {v === "auto" ? <span style={{ fontSize: tsize(10.5, 11.5), lineHeight: 1.1, color: T.modSub.color, opacity: 0.85, textAlign: "center" }}>{VALUE_NAMES[a][detNat[a]].toLowerCase()}</span> : null}
                </div>);
            })}
          </div>
          {a === "shape" && shape.c === "strict" ? (
            <div data-det-strict="" style={{ ...T.modSub, fontSize: tsize(12, 13), marginTop: 6, lineHeight: 1.45, whiteSpace: "normal" }}>Сейчас строгие углы: выберешь форму, и углы станут мягкими.</div>) : null}
        </div>))}
      {det !== DETAILS_AUTO ? (
        <div style={{ display: "flex", justifyContent: "center", marginTop: 16 }}>
          <button type="button" className="sa-btn" data-det-reset="" data-lens-btn="soft" onClick={resetDetails}
            style={{ display: "inline-flex", alignItems: "center", gap: 7, padding: "9px 16px", borderRadius: 999, border: "1px solid " + line, background: "transparent",
              color: T.modSub.color, fontSize: tsize(13, 14), fontFamily: "Georgia, serif", cursor: "pointer" }}>
            {ic(<><path d="M4 12a8 8 0 1 0 2.4-5.7" /><path d="M4 4v4.5h4.5" /></>, T.modSub.color, 14)}Всё как у вида
          </button>
        </div>) : null}
    </div>);

  const secFont = () => (
    <div data-appear="font">
      {/* v240: фон тёмной темы; v246: в светлой теме — фон светлой (сливки, белый, лён, серый) */}
      {onBg ? (
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", columnGap: 12, rowGap: 6, marginTop: 10 }}>
          <span style={{ width: LW, flexShrink: 0, ...labelStyle(tsize(13, 14)), color: T.modSub.color }}>Фон</span>
          {light && onLbg ? <Seg light={light} label="Фон" opts={LBG_OPTS} value={lbg} onPick={pickLbg} sub={T.modSub.color} />
            : <Seg light={light} label="Фон" opts={BG_OPTS} value={bg} onPick={pickBg} sub={T.modSub.color} />}
        </div>) : null}
      {onBg && light && !onLbg ? <div className="sa-ap-note" style={{ ...T.modSub, fontSize: tsize(12, 13), margin: "6px 0 0 " + (LW + 12) + "px", lineHeight: 1.45 }}>Фон виден в тёмной теме.</div> : null}
      {onBg && onLbg ? <div className="sa-ap-note" style={{ ...T.modSub, fontSize: tsize(12, 13), margin: "6px 0 0 " + (LW + 12) + "px", lineHeight: 1.45 }}>{light ? "У тёмной темы фон свой." : "У светлой темы фон свой."}</div> : null}
      {/* v248 (Доп. 574): шрифт — кнопки своим шрифтом; контраст — для яркого света. Сразу и плавно */}
      <div data-appear-font="" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", columnGap: 12, rowGap: 6, marginTop: 12 }}>
        <span style={{ width: LW, flexShrink: 0, ...labelStyle(tsize(13, 14)), color: T.modSub.color }}>Шрифт</span>
        <Seg light={light} label="Шрифт" opts={FONT_OPTS} value={tc.f} onPick={pickFont} sub={T.modSub.color} fonts={FONT_FAMS} />
      </div>
      <div className="sa-ap-note" style={{ ...T.modSub, fontSize: tsize(12, 13), margin: "6px 0 0 " + (LW + 12) + "px", lineHeight: 1.45 }}>{tc.f === "sans" ? "Без засечек: современно и строго." : "С засечками: классика, как в меню."}</div>
      <div data-appear-contrast="" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", columnGap: 12, rowGap: 6, marginTop: 10 }}>
        <span style={{ width: LW, flexShrink: 0, ...labelStyle(tsize(13, 14)), color: T.modSub.color }}>Контраст</span>
        <Seg light={light} label="Контраст" opts={CONTRAST_OPTS} value={tc.c} onPick={pickContrast} sub={T.modSub.color} />
      </div>
      <div className="sa-ap-note" style={{ ...T.modSub, fontSize: tsize(12, 13), margin: "6px 0 0 " + (LW + 12) + "px", lineHeight: 1.45 }}>{tc.c === "high" ? "Текст и линии чётче: для яркого света, террасы и улицы." : "Высокий: текст и линии чётче, для яркого света и террасы."}</div>
    </div>);

  const secWall = () => (
    <div data-appear="wall">
      <div role="radiogroup" aria-label="Картинка под стеклом" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(92px, 1fr))", gap: 8, marginTop: 10 }}>
        {WALLS.map((v) => {
          const on = v === wall;
          const empty = v === "own" && !hasPhoto;
          const choose = () => pickWall(v);
          return (
            <div key={v} data-wall-opt={v} data-on={on ? "1" : undefined} role="radio" aria-checked={on} aria-label={WALL_NAMES[v] + (empty ? ", выбрать фото" : "")} data-appear-tile=""
              tabIndex={0} onClick={choose} onKeyDown={onActivate(choose).onKeyDown}
              style={{ ...optBase, alignItems: "stretch", gap: 6, padding: 6, ...tile(on, gold) }}>
              <span aria-hidden="true" data-wall-thumb={v} style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: "center", height: 54, borderRadius: 10, overflow: "hidden",
                background: empty ? (light ? "rgba(255,255,255,0.5)" : "rgba(255,255,255,0.04)") : fitBg(light, bg, lbg, v, wallPhoto, 0.3),
                boxShadow: empty ? "inset 0 0 0 1.5px " + rgba(gold, 0.45) : light ? "inset 0 0 0 1px rgba(60,45,20,0.14)" : "inset 0 0 0 1px rgba(255,255,255,0.08)",
                ...(empty ? { border: "1px dashed " + rgba(gold, 0.5), boxShadow: "none" } : null) }}>
                {empty ? ic(<><rect x="3.5" y="5.5" width="17" height="13" rx="2.5" /><circle cx="9" cy="10.5" r="1.8" /><path d="M20.5 15.5l-4.5-4.5-7.5 7.5" /></>, gold, 20) : null}
                {wallLive(v) && !calmNow ? <span className="sa-live" data-wall-live="" dangerouslySetInnerHTML={{ __html: liveHtml(v, light, 0.3) }} /> : null}
              </span>
              <span style={{ fontSize: tsize(12.5, 13.5), lineHeight: 1.2, color: on ? T.modTitle.color : T.modSub.color, textAlign: "center", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{WALL_NAMES[v]}</span>
            </div>);
        })}
      </div>
      <div style={{ ...T.modSub, fontSize: tsize(12, 13), marginTop: 8, lineHeight: 1.45 }}>{wall !== "none" && WALL_SUBS[wall] && !(wall === "own" && !hasPhoto) ? WALL_NAMES[wall] + ": " + (wall === "own" ? OWN_SUBS[photoBlur] : WALL_SUBS[wall]) + (wallLive(wall) ? (calmNow ? ". В спокойном режиме стоит на месте." : ", медленно движется.") : ".") : "Без картинки: только фон темы."}</div>
      {hasPhoto || (wall === "own" && !hasPhoto) ? (
        <div data-wall-own="" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, marginTop: 10 }}>
          <button type="button" className="sa-btn" data-lens-btn="soft" data-wall-pick="" onClick={() => { vibrate("light"); openPicker(); }}
            style={{ padding: "8px 14px", borderRadius: 999, border: "1px solid " + rgba(gold, 0.5), background: "transparent", color: T.modTitle.color, fontSize: tsize(13, 14), fontFamily: "Georgia, serif", cursor: "pointer" }}>
            {hasPhoto ? "Другое фото" : "Выбрать фото"}
          </button>
          {hasPhoto ? (
            <button type="button" className="sa-btn" data-lens-btn="soft" data-wall-remove="" onClick={removePhoto}
              style={{ padding: "8px 14px", borderRadius: 999, border: "1px solid " + line, background: "transparent", color: T.modSub.color, fontSize: tsize(13, 14), fontFamily: "Georgia, serif", cursor: "pointer" }}>
              Убрать фото
            </button>) : null}
          <span style={{ ...T.modSub, fontSize: tsize(12, 13), lineHeight: 1.4, flex: "1 1 160px" }}>{wall === "own" && !hasPhoto ? "Фото на этом телефоне нет: выбери его здесь." : "Фото хранится только на этом телефоне."}</span>
        </div>) : null}
      {hasPhoto ? (
        <div data-wall-blur="" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "6px 10px", marginTop: 12 }}>
          <span style={{ ...T.modSub, fontSize: tsize(12.5, 13.5), flex: "0 0 auto" }}>Размытие</span>
          <Seg light={light} label="Размытие" opts={BLUR_OPTS} value={photoBlur} onPick={pickBlur} sub={T.modSub.color} />
        </div>) : null}
      {photoBusy ? <div role="status" data-wall-busy="" style={{ ...T.modSub, fontSize: tsize(12.5, 13.5), marginTop: 8 }}>Готовлю фото…</div> : null}
      {photoErr ? <div role="status" data-wall-err="" style={{ ...T.modSub, fontSize: tsize(12.5, 13.5), marginTop: 8, color: light ? "#9A3A2A" : "#E8A092" }}>{photoErr}</div> : null}
    </div>);

  // v250: блоки главной — пальцем за ручку слева (стрелками на клавиатуре); показывать — переключатель справа
  const secHome = () => (
    <div data-appear="home">
      <div data-home-blocks="" style={{ marginTop: 4 }}>
        {blocks.order.map((id, i) => {
          const name = BLOCK_NAMES[id], it = bdrag.item(id, false), drag = bdrag.dragging === id;
          const off = id === "tiles" ? blocks.hidden.includes("schedule") && blocks.hidden.includes("book") : blocks.hidden.includes(id);   // плитки — когда спрятаны обе
          const chip = (x) => { const hidden = blocks.hidden.includes(x); return (
            <button key={x} type="button" role="switch" aria-checked={!hidden} data-block-chip={x} data-lens-btn={hidden ? "soft" : "tab"} onClick={() => changeBlocks(toggleBlock(blocks, x))}
              style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "5px 10px", borderRadius: 999, cursor: "pointer", fontFamily: "Georgia, serif", fontSize: tsize(12, 13),
                border: "1px solid " + (hidden ? line : rgba(gold, 0.6)), background: hidden ? "transparent" : rgba(gold, 0.1), color: hidden ? T.modSub.color : T.modTitle.color }}>
              {hidden ? null : ic(<path d="M5 12.5l4.5 4.5L19 7.5" />, gold, 12, 2.4)}{BLOCK_NAMES[x]}
            </button>); };
          return (
            <div key={id} ref={it.ref} data-block-row={id} data-off={off ? "1" : undefined} data-dragging={it["data-dragging"]}
              style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 6px 9px 0", borderTop: i && !drag ? "1px solid " + line : "1px solid transparent", borderRadius: drag ? 14 : 0,
                background: drag ? (light ? "#FBF4E4" : bsurf("#2A2013")) : "transparent", boxShadow: drag ? "0 10px 26px rgba(0,0,0," + (light ? 0.18 : 0.5) + "), inset 0 0 0 1px " + rgba(gold, 0.45) : "none", ...it.style }}>
              <span {...bdrag.handle(id)} data-block-handle={id} role="button" aria-label={"Переставить: " + name + ", " + (i + 1) + " из " + blocks.order.length + ". Стрелки вверх и вниз"}
                style={{ ...bdrag.handle(id).style, width: 36, height: 44, flexShrink: 0, display: "grid", placeItems: "center", borderRadius: 12 }}>
                {ic(<><path d="M6 8.5h12M6 12h12M6 15.5h12" /></>, drag ? gold : T.modSub.color, 18, 2)}
              </span>
              <div style={{ flex: 1, minWidth: 0, opacity: off ? 0.55 : 1 }}>
                <div style={{ ...T.modTitle, whiteSpace: "normal" }}>{name}</div>
                <div style={{ ...T.modSub, whiteSpace: "normal", marginTop: 2, lineHeight: 1.4 }}>{id === "tools" ? "всегда на месте: в ней SOS" : BLOCK_SUBS[id]}</div>
                {id === "tiles" ? <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 7 }}>{chip("schedule")}{chip("book")}</div> : null}
              </div>
              {HIDEABLE.includes(id) ? (
                <span role="switch" aria-checked={!off} aria-label={"Показывать: " + name} tabIndex={0} data-block-show={id}
                  onClick={() => changeBlocks(toggleBlock(blocks, id))} onKeyDown={onActivate(() => changeBlocks(toggleBlock(blocks, id))).onKeyDown} style={{ display: "flex", cursor: "pointer", flexShrink: 0, borderRadius: 14, WebkitTapHighlightColor: "transparent" }}>
                  <Toggle on={!off} light={light} gold={gold} />
                </span>) : null}
            </div>);
        })}
      </div>
      {!isDefaultBlocks(blocks) ? (
        <button type="button" data-blocks-reset="" onClick={() => changeBlocks({ order: ORDERABLE, hidden: [] })}
          style={{ marginTop: 6, padding: "6px 2px", border: "none", background: "transparent", color: gold, fontFamily: "Georgia, serif", fontSize: tsize(13, 14), cursor: "pointer" }}>
          Порядок и блоки как были
        </button>) : null}
    </div>);

  // v250: инструменты — капсула как на главной: значки тянут пальцем, тап убирает; ниже — что можно добавить
  const secTools = () => {
    const avail = availableTools(tctx);
    const rest = avail.filter((id) => !tools.includes(id));
    const full = tools.length >= TOOLS_MAX;
    // кружки капсулы: на узком телефоне (до 360 px) поменьше — пять и SOS встают в один ряд
    let narrow = false; try { narrow = typeof window !== "undefined" && window.innerWidth < 360; } catch (e) {}
    const D = narrow ? 34 : 40;
    const sosC = light ? "#A33A2A" : "#E88C8C";
    return (
      <div data-appear="tools">
        <div data-tools-edit="" style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 10, padding: 8, borderRadius: 26,
          background: rgba(gold, light ? 0.07 : 0.06), boxShadow: "inset 0 0 0 1px " + rgba(gold, 0.3) }}>
          <div data-tools-cap="" role="list" aria-label="В капсуле" style={{ flex: 1, minWidth: 0, display: "flex", flexWrap: "wrap", gap: 7, minHeight: D }}>
            {tools.map((id, i) => {
              const it = tdrag.item(id);
              return (
                <span key={id} {...it} data-cap-tool={id} role="listitem" aria-label={nameOfTool(id) + ", " + (i + 1) + " из " + tools.length + ". Тяни, чтобы переставить, нажми, чтобы убрать"}
                  style={{ position: "relative", width: D, height: D, borderRadius: "50%", flexShrink: 0, display: "grid", placeItems: "center", cursor: "grab",
                    background: toolColor(id, light) + (tdrag.dragging === id ? "55" : "2E"), boxShadow: tdrag.dragging === id ? "0 8px 18px rgba(0,0,0,0.35), inset 0 0 0 1.5px " + rgba(gold, 0.8) : "inset 0 0 0 1px " + rgba(gold, 0.25),
                    ...it.style }}>
                  {toolIcon(id, gold, narrow ? 18 : 20)}
                  <span aria-hidden="true" data-cap-minus="" style={{ position: "absolute", top: -4, right: -4, width: 17, height: 17, borderRadius: "50%", display: "grid", placeItems: "center",
                    background: light ? "#FFF8E8" : bsurf("#1F170C"), boxShadow: "inset 0 0 0 1px " + rgba(gold, 0.6) + ", 0 1px 3px rgba(0,0,0,0.3)" }}>
                    {ic(<path d="M7 12h10" />, gold, 11, 2.6)}
                  </span>
                </span>);
            })}
            {!tools.length ? <span style={{ ...T.modSub, alignSelf: "center", fontSize: tsize(12.5, 13.5), paddingLeft: 6 }}>Пусто: добавь ниже</span> : null}
          </div>
          <span data-cap-sos="" aria-label="SOS, всегда на месте" role="img" style={{ width: D, height: D, borderRadius: "50%", flexShrink: 0, display: "grid", placeItems: "center", alignSelf: "flex-start",
            fontFamily: "Georgia, serif", fontSize: 11, fontWeight: "bold", color: sosC, background: rgba(sosC, 0.1), boxShadow: "inset 0 0 0 1px " + rgba(sosC, 0.45) }}>SOS</span>
        </div>
        <div data-tools-names="" style={{ ...T.modSub, fontSize: tsize(12, 13), marginTop: 8, lineHeight: 1.45 }}>
          {tools.length ? tools.map(nameOfTool).join(" · ") : "В капсуле только SOS."}
        </div>
        {rest.length ? (<>
          <div style={{ marginTop: 16, display: "flex", alignItems: "baseline", gap: 8 }}>
            {lbl("Можно добавить")}
            {full ? <span data-tools-full="" style={{ ...T.modSub, fontSize: tsize(12, 13), color: gold }}>мест нет: убери другой</span> : null}
          </div>
          <div data-tools-add="" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(98px, 1fr))", gap: 8, marginTop: 8 }}>
            {rest.map((id) => {
              const add = () => { if (full) { vibrate("error"); return; } changeTools(toggleTool(tools, id)); };
              return (
                <div key={id} data-tool-add={id} role="button" tabIndex={0} aria-label={"Добавить: " + nameOfTool(id) + ", " + subOfTool(id)} aria-disabled={full || undefined} data-appear-tile=""
                  onClick={add} onKeyDown={onActivate(add).onKeyDown}
                  style={{ ...optBase, position: "relative", gap: 6, padding: "12px 6px 10px", ...tile(false, gold), opacity: full ? 0.5 : 1, cursor: full ? "default" : "pointer" }}>
                  <span aria-hidden="true" style={{ width: 34, height: 34, borderRadius: "50%", display: "grid", placeItems: "center", background: toolColor(id, light) + "24" }}>{toolIcon(id, gold, 18)}</span>
                  <span style={{ fontSize: tsize(12.5, 13.5), lineHeight: 1.2, color: T.modTitle.color, textAlign: "center", maxWidth: "100%", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{nameOfTool(id)}</span>
                  <span aria-hidden="true" data-add-plus="" style={{ position: "absolute", top: 5, right: 5, width: 18, height: 18, borderRadius: "50%", display: "grid", placeItems: "center", background: rgba(gold, 0.14) }}>
                    {ic(<path d="M12 7v10M7 12h10" />, gold, 11, 2.4)}
                  </span>
                </div>);
            })}
          </div>
        </>) : null}
        <div style={{ ...T.modSub, fontSize: tsize(12, 13), marginTop: 10, lineHeight: 1.45 }}>
          {tools.length ? "В капсуле " + tools.length + " из " + TOOLS_MAX + "." : "Добавь до восьми инструментов."}{tctx.newbie ? " До первого урока на главной только самое нужное, как было." : ""}
        </div>
        {!isDefaultTools(tools, tctx) ? (
          <button type="button" data-tools-reset="" onClick={() => changeTools(null)}
            style={{ marginTop: 6, padding: "6px 2px", border: "none", background: "transparent", color: gold, fontFamily: "Georgia, serif", fontSize: tsize(13, 14), cursor: "pointer" }}>
            Инструменты как были
          </button>) : null}
      </div>);
  };

  // v249: стиль по расписанию — в шторке
  const secAuto = () => {
    const opts = [...myList.map((st) => ["my:" + st.id, st.name]), ...STYLES.map((st) => [st.id, st.name])];
    const nameOf = (k) => { const st = styleByKey(k, myList); return st ? st.name : null; };
    const byShift = auto.mode === "shift";
    const sl = auto.on ? slotAt(auto, new Date(), shiftOf) : null;
    const pick = (slot, label) => {
      const k = auto[slot], st = styleByKey(k, myList);
      return (
        <div data-auto-slot={slot} data-auto-now={sl && sl.slot === slot ? "1" : undefined} style={{ marginTop: 12 }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
            <span style={{ ...labelStyle(tsize(13, 14)), color: T.modSub.color }}>{label}</span>
            {sl && sl.slot === slot ? <span style={{ ...T.modSub, fontSize: tsize(11.5, 12.5), color: gold }}>сейчас</span> : null}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 6 }}>
            <span style={{ width: 54, flexShrink: 0 }}>{st ? <StyleThumb st={st} autoLight={light} h={38} photo={wallPhoto} hcNow={tc.c} /> : null}</span>
            <select data-auto-pick={slot} value={st ? k : ""} aria-label={label + ": стиль"} onChange={(e) => { if (e.target.value) changeAuto({ [slot]: e.target.value }); }}
              style={{ flex: 1, minWidth: 0, padding: "9px 10px", borderRadius: 12, border: "1px solid " + rgba(gold, 0.45), background: light ? "rgba(255,255,255,0.7)" : "rgba(255,255,255,0.05)",
                color: T.modTitle.color, WebkitTextFillColor: T.modTitle.color, fontFamily: "Georgia, serif", fontSize: 16 }}>
              {st ? null : <option value="">Стиль удалён: выбери другой</option>}
              {myList.length ? <optgroup label="Мои стили">{opts.slice(0, myList.length).map(([v, n]) => <option key={v} value={v}>{n}</option>)}</optgroup> : null}
              <optgroup label="Готовые стили">{opts.slice(myList.length).map(([v, n]) => <option key={v} value={v}>{n}</option>)}</optgroup>
            </select>
          </div>
        </div>);
    };
    const timeIn = (field, label) => (
      <input type="time" data-auto-time={field} value={auto[field]} aria-label={label} step={300}
        onChange={(e) => { if (/^\d\d:\d\d$/.test(e.target.value) && e.target.value !== (field === "from" ? auto.to : auto.from)) changeAuto({ [field]: e.target.value }); }}
        style={{ padding: "7px 8px", borderRadius: 10, border: "1px solid " + rgba(gold, 0.45), background: light ? "rgba(255,255,255,0.7)" : "rgba(255,255,255,0.05)",
          color: T.modTitle.color, WebkitTextFillColor: T.modTitle.color, fontFamily: "Georgia, serif", fontSize: 16, colorScheme: light ? "light" : "dark" }} />);
    return (
      <div data-appear="auto">
        <div data-set="auto" role="switch" aria-checked={auto.on} aria-label="Менять стиль по расписанию" tabIndex={0}
          onClick={() => changeAuto({ on: !auto.on })} onKeyDown={onActivate(() => changeAuto({ on: !auto.on })).onKeyDown}
          style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 10, cursor: "pointer", WebkitTapHighlightColor: "transparent" }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ ...T.modTitle, whiteSpace: "normal" }}>Менять стиль сам</div>
            <div style={{ ...T.modSub, whiteSpace: "normal", marginTop: 2, lineHeight: 1.45 }}>Например, на смене «Для чтения», вечером «Ночь».</div>
          </div>
          <Toggle on={auto.on} light={light} gold={gold} />
        </div>
        {auto.on ? (<>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", columnGap: 12, rowGap: 6, marginTop: 14 }}>
            <span style={{ width: LW, flexShrink: 0, ...labelStyle(tsize(13, 14)), color: T.modSub.color }}>Когда</span>
            <Seg light={light} label="Когда" opts={[["shift", "По графику"], ["time", "По времени"]]} value={auto.mode} onPick={(v) => changeAuto({ mode: v })} sub={T.modSub.color} />
          </div>
          {byShift ? (
            <div className="sa-ap-note" style={{ ...T.modSub, fontSize: tsize(12, 13), margin: "6px 0 0 " + (LW + 12) + "px", lineHeight: 1.45 }}>
              {sl && sl.by === "time-fallback" ? "Графика на этот месяц в телефоне нет, поэтому пока по времени: с " + auto.from + " до " + auto.to + "." : "«На смене» начинается за полчаса до смены и длится до её конца, по твоему графику."}
            </div>) : (
            <div data-auto-times="" style={{ marginTop: 12 }}>
              <span style={{ ...labelStyle(tsize(13, 14)), color: T.modSub.color }}>Время</span>
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, marginTop: 6 }}>
                <span style={{ ...T.modSub, fontSize: tsize(13, 14) }}>с</span>{timeIn("from", "С какого времени")}
                <span style={{ ...T.modSub, fontSize: tsize(13, 14) }}>до</span>{timeIn("to", "До какого времени")}
              </div>
            </div>)}
          {pick("work", byShift ? "На смене" : "С " + auto.from + " до " + auto.to)}
          {pick("rest", byShift ? "Вне смены" : "Остальное время")}
          <div role="status" data-auto-status="" style={{ ...T.modSub, fontSize: tsize(12.5, 13.5), marginTop: 12, lineHeight: 1.45 }}>
            {autoStatus(auto, new Date(), shiftOf, nameOf)} Поправишь вид руками, правка продержится до следующей смены стиля.
          </div>
        </>) : null}
      </div>);
  };

  // v244: свои стили — переименовать и удалить (с «Вернуть»); v250 — в шторке «Мои стили»
  const secMine = () => (
    <div data-appear="mine">
      {myList.length ? (
        <div data-my-edit-list="" style={{ marginTop: 4 }}>
          {myList.map((st, i) => (
            <div key={st.id} data-my-row={st.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 0", borderTop: i ? "1px solid " + line : "none" }}>
              <span style={{ width: 54, flexShrink: 0 }}><StyleThumb st={st} autoLight={light} h={38} photo={wallPhoto} hcNow={tc.c} /></span>
              <input type="text" data-my-rename={st.id} defaultValue={st.name} maxLength={NAME_MAX} aria-label={"Название стиля «" + st.name + "»"} enterKeyHint="done"
                onBlur={(e) => { if (e.target.value.trim() !== st.name) writeMy(renameMyStyle(myList, st.id, e.target.value)); }} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
                style={field} />
              <button type="button" data-my-del={st.id} aria-label={"Удалить стиль «" + st.name + "»"} onClick={() => delMy(st)} data-lens="disc"
                style={{ width: 34, height: 34, borderRadius: "50%", border: "1px solid " + line, background: "transparent", padding: 0, display: "inline-flex", alignItems: "center", justifyContent: "center", cursor: "pointer", flexShrink: 0 }}>
                {ic(<><path d="M5 7h14M10 7V5h4v2M7 7l1 12.5h8L17 7" /><path d="M10.5 10.5v6M13.5 10.5v6" /></>, T.modSub.color, 15)}
              </button>
            </div>))}
        </div>) : <div style={{ ...T.modSub, fontSize: tsize(13, 14), marginTop: 8, lineHeight: 1.45 }}>Своих стилей пока нет.</div>}
      {gone ? (
        <div role="status" data-my-gone="" style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 10, ...T.modSub, fontSize: tsize(13, 14), lineHeight: 1.4 }}>
          <span style={{ flex: 1, minWidth: 0 }}>Стиль «{gone.st.name}» удалён.</span>
          <button type="button" data-my-undo="" onClick={undoDel} style={{ border: "none", background: "transparent", padding: "4px 2px", color: gold, fontFamily: "Georgia, serif", fontSize: tsize(13.5, 14.5), cursor: "pointer", flexShrink: 0 }}>Вернуть</button>
        </div>) : null}
      <div style={{ ...T.modSub, fontSize: tsize(12, 13), marginTop: 10, lineHeight: 1.45 }}>Долгое нажатие на кисть наверху переключает свои стили по кругу. Их до шести.</div>
    </div>);

  const SECTIONS = { color: secColor, look: secLook, details: secDetails, font: secFont, wall: secWall, home: secHome, tools: secTools, auto: secAuto, mine: secMine };
  const sheetOk = !!sheet && !!SECTIONS[sheet] && (sheet !== "tools" || !!toolsCtx) && (sheet !== "wall" || !!onWall);
  const PW = tsize(124, 132);

  return (
    <div style={{ ...T.screen, paddingBottom: pending ? 150 : undefined }} className="sa-screen" data-appearance="" data-appear-v="250">
      <style>{CSS}</style>
      <div style={T.lessHead}>
        <button className="sa-hit" style={T.backBtn2} data-lens="back" aria-label="Вернуться" onClick={onBack}>‹</button>
        <div style={T.lessHeadTitle}>Внешний вид</div>
      </div>
      {siHere ? <SamsungHint a11y={light} onClose={() => setSiHere(false)} /> : null}
      <div style={{ flex: 1, padding: "16px 18px 24px" }}>
        {/* ── примерка ── */}
        <div ref={previewRef} data-appear="preview" style={{ marginBottom: 14 }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 8, margin: "0 2px 8px" }}>
            {head("Примерка")}
            <span style={{ ...T.modSub, fontStyle: "italic", fontSize: tsize(12, 13), color: pending ? gold : T.modSub.color }}>
              {pending ? "так будет, пока не применено" : "так выглядит главная"}
            </span>
          </div>
          <Fitting {...fitProps} />
        </div>

        {/* ── 1. главное сверху: тема и размер текста ── */}
        {onA11y || onBig ? (
          <div data-lens-card="" data-appear="text" style={card}>
            {onA11y ? (
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", columnGap: 12, rowGap: 6 }}>
                <span style={{ width: LW, flexShrink: 0, ...labelStyle(tsize(13, 14)), color: T.modSub.color }}>Тема</span>
                <Seg light={light} label="Тема" opts={onThemeAuto ? THEME_OPTS : THEME_OPTS.slice(0, 2)} value={current.theme} onPick={pickTheme} sub={T.modSub.color} />
              </div>) : null}
            {onA11y && themeAuto ? <div className="sa-ap-note" style={{ ...T.modSub, fontSize: tsize(12, 13), margin: "6px 0 0 " + (LW + 12) + "px", lineHeight: 1.45 }}>Как на телефоне: светлая днём, тёмная вечером, если так настроен телефон.</div> : null}
            {onBig && level == null ? (
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 10 }}>
                <span style={{ width: LW, flexShrink: 0, ...labelStyle(tsize(13, 14)), color: T.modSub.color }}>Текст</span>
                <Seg light={light} label="Размер текста" opts={TEXT_OPTS} value={big ? "big" : "normal"} onPick={(v) => smoothly(() => pickText(v), '[data-ql-seg="Размер текста"]')} sub={T.modSub.color} />
              </div>) : null}
            {/* v240: три размера — ползунок с образцом «Аа» */}
            {onBig && level != null ? (
              <div data-appear-size="" style={{ marginTop: onA11y ? 12 : 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12, minHeight: 26 }}>
                  <span style={{ width: LW, flexShrink: 0, ...labelStyle(tsize(13, 14)), color: T.modSub.color }}>Текст</span>
                  <span style={{ flex: 1, minWidth: 0, ...T.modSub, fontSize: tsize(12.5, 13.5), whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{TEXT_NAMES[sizeNear]}</span>
                  <span aria-hidden="true" data-appear-aa="" style={{ fontFamily: "Georgia, serif", fontSize: 16 + 3 * sizeAt, lineHeight: 1, color: T.modTitle.color, transition: sizeLive == null ? "font-size .2s" : "none",
                    height: 24, minWidth: 32, display: "inline-flex", alignItems: "center", justifyContent: "flex-end", flexShrink: 0 }}>Аа</span>
                </div>
                <SizeSlider level={lv} light={light} gold={gold} onPreview={setSizeLive} onPick={(v) => { if (v !== current.text) smoothly(() => pickText(v), "[data-size-slider]"); }} />
                <div style={{ display: "flex", justifyContent: "space-between", ...T.modSub, fontSize: tsize(11.5, 12.5), marginTop: 2 }}>
                  {TEXT_NAMES.map((n, i) => <span key={n} style={{ color: i === sizeNear ? T.modTitle.color : T.modSub.color, textAlign: i === 0 ? "left" : i === 2 ? "right" : "center", flex: 1, transition: "color .15s" }}>{n}</span>)}
                </div>
              </div>) : null}
          </div>) : null}

        {/* ── 2. стили лентой: свой — первой плиткой «+», дальше свои и готовые ── */}
        <div data-lens-card="" data-appear="styles" style={{ ...card, paddingBottom: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 22 }}>
            {head("Стили")}
            <span style={{ ...T.modSub, fontStyle: "italic", fontSize: tsize(12, 13), whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", minWidth: 0 }}>нажми, чтобы примерить</span>
            <span style={{ flex: 1 }} />
            {plusOut ? (
              <button type="button" data-my-save-head="" aria-label={plusLabel} onClick={plusGo} className="sa-fadein"
                style={{ border: "none", background: "transparent", padding: "4px 2px", color: gold, fontFamily: "Georgia, serif", fontSize: tsize(13.5, 14.5), cursor: "pointer", flexShrink: 0, whiteSpace: "nowrap" }}>
                {myFull ? "6 из 6" : "+ Мой стиль"}
              </button>) : null}
            {myList.length ? (
              <button type="button" data-my-edit="" onClick={openSheet("mine")}
                style={{ border: "none", background: "transparent", padding: "4px 2px", color: gold, fontFamily: "Georgia, serif", fontSize: tsize(13.5, 14.5), cursor: "pointer", flexShrink: 0 }}>
                Мои стили
              </button>) : null}
          </div>
          <div ref={stripRef} data-style-strip="" data-strip-edge={stripEdge} className="sa-tilesrow sa-hscroll" role="radiogroup" aria-label="Стили" onScroll={syncStrip}
            style={{ display: "flex", alignItems: "stretch", gap: 8, overflowX: "auto", overflowY: "hidden", margin: "10px -14px 0", padding: "4px 14px 6px", scrollSnapType: "x proximity", scrollPaddingLeft: 14,
              overscrollBehaviorX: "contain", WebkitOverflowScrolling: "touch", ...stripFade(stripEdge) }}>
            {plusTile}
            {myList.map((st) => styleTile({ st, mine: true }))}
            {myList.length ? <span aria-hidden="true" data-strip-sep="" style={{ width: 1, flexShrink: 0, alignSelf: "stretch", margin: "12px 2px", background: line }} /> : null}
            {STYLES.map((st) => styleTile({ st, mine: false }))}
          </div>
          {naming != null ? (
            <div data-my-naming="" style={{ marginTop: 10 }}>
              <input type="text" data-my-name="" value={naming} maxLength={NAME_MAX} autoFocus aria-label="Название нового стиля" enterKeyHint="done"
                onFocus={(e) => { try { e.target.select(); } catch (_) {} }} onChange={(e) => setNaming(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") saveMine(); if (e.key === "Escape") setNaming(null); }} style={{ ...field, width: "100%" }} />
              <div style={{ display: "flex", gap: 10, marginTop: 10 }}>
                <button className="sa-btn" data-lens-btn="soft" data-my-cancel="" onClick={() => { vibrate("light"); setNaming(null); }}
                  style={{ flex: 1, padding: "11px", borderRadius: 14, border: "1px solid " + line, background: "transparent", color: T.modSub.color, fontSize: tsize(14, 15), fontFamily: "Georgia, serif", cursor: "pointer" }}>
                  Отмена
                </button>
                <button className="sa-btn" data-lens-btn="main" data-my-ok="" onClick={saveMine}
                  style={{ flex: 1, padding: "11px", borderRadius: 14, border: "none", background: gold, color: light ? "#FFF8E8" : "#1A1008", fontSize: tsize(14, 15), fontWeight: "bold", fontFamily: "Georgia, serif", cursor: "pointer" }}>
                  Сохранить
                </button>
              </div>
              <div style={{ ...T.modSub, fontSize: tsize(12, 13), marginTop: 8, lineHeight: 1.45 }}>Свои стили потом переключаются долгим нажатием на кисть наверху.</div>
            </div>
          ) : myOn && selMod && !pending ? (
            /* v248: свой стиль с правками поверх — обновить его ими или сохранить как новый */
            <div data-my-changed="" style={{ marginTop: 8 }}>
              <div style={{ ...T.modSub, fontSize: tsize(12.5, 13.5), lineHeight: 1.45 }}>Сейчас <span style={{ color: T.modTitle.color }}>«{myOn.name}»</span> с твоими правками: {describeChanges(myOn, current)}.</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 10 }}>
                <button className="sa-btn" data-lens-btn="soft" data-my-update={myOn.id} aria-label={"Обновить стиль «" + myOn.name + "» этими правками"} onClick={() => { vibrate("success"); writeMy(updateMyStyle(myList, myOn.id, current)); }}
                  style={{ flex: "1 1 140px", padding: "10px 12px", borderRadius: 14, border: "1px solid " + rgba(gold, 0.5), background: "transparent", color: T.modTitle.color, fontSize: tsize(13.5, 14.5), fontFamily: "Georgia, serif", cursor: "pointer" }}>
                  Обновить стиль
                </button>
                {myList.length < MY_MAX ? (
                  <button className="sa-btn" data-lens-btn="soft" data-my-save-new="" onClick={() => { vibrate("light"); setNaming(autoName(myList)); }}
                    style={{ flex: "1 1 140px", padding: "10px 12px", borderRadius: 14, border: "1px solid " + line, background: "transparent", color: T.modSub.color, fontSize: tsize(13.5, 14.5), fontFamily: "Georgia, serif", cursor: "pointer" }}>
                    Сохранить как новый
                  </button>) : null}
              </div>
            </div>
          ) : sel && !sel.mine && selMod && !pending ? (
            /* v248: правки поверх готового стиля — словами */
            <div data-style-mods="" style={{ ...T.modSub, fontSize: tsize(12.5, 13.5), marginTop: 8, lineHeight: 1.45 }}>
              <span style={{ color: T.modTitle.color }}>«{sel.style.name}»</span> с твоими правками: {describeChanges(sel.style, current)}. Нажми на стиль ещё раз, чтобы вернуть его как есть.
            </div>
          ) : myOn ? (
            <div data-my-saved="" style={{ ...T.modSub, fontSize: tsize(12.5, 13.5), marginTop: 8, lineHeight: 1.45 }}>{pending ? "В примерке" : "Сейчас"} твой стиль «{myOn.name}».</div>
          ) : null}
        </div>

        {/* ── 3. остальное списком: что стоит сейчас; нажал — шторка ── */}
        <div data-lens-card="" data-appear="list" style={{ ...card, padding: "2px 14px" }}>
          {rows.map(([id, title, val, icon], i) => (
            <div key={id} role="button" tabIndex={0} data-appear-row={id} aria-label={title + ": " + val} aria-haspopup="dialog"
              onClick={openSheet(id)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openSheet(id)(e); } }}
              style={{ display: "flex", alignItems: "center", gap: 12, padding: "11px 0", borderTop: i ? "1px solid " + line : "none", cursor: "pointer", WebkitTapHighlightColor: "transparent" }}>
              <span aria-hidden="true" style={{ width: 34, height: 34, flexShrink: 0, display: "grid", placeItems: "center" }}>{icon}</span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ ...T.modTitle, display: "block", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{title}</span>
                <span data-row-value="" style={{ ...T.modSub, display: "block", marginTop: 2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{val}</span>
              </span>
              {chev}
            </div>))}
          {/* v240: спокойный режим — переключатель прямо в списке */}
          {onCalm ? (
            <div data-set="calm" role="switch" aria-checked={!!calm} aria-label="Спокойный режим" tabIndex={0}
              onClick={() => { vibrate("light"); onCalm(!calm); }} onKeyDown={onActivate(() => { vibrate("light"); onCalm(!calm); }).onKeyDown}
              style={{ display: "flex", alignItems: "center", gap: 12, padding: "11px 0", borderTop: "1px solid " + line, cursor: "pointer", WebkitTapHighlightColor: "transparent" }}>
              <span aria-hidden="true" style={{ width: 34, height: 34, flexShrink: 0, display: "grid", placeItems: "center" }}>{glyph(<path d="M3.5 12c2.2-3 4.4-3 6.6 0s4.4 3 6.6 0 2.4-2.4 3.8-1.5" />)}</span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ ...T.modTitle, display: "block", whiteSpace: "normal" }}>Спокойный режим</span>
                <span style={{ ...T.modSub, display: "block", marginTop: 2, whiteSpace: "normal", lineHeight: 1.4 }}>без огней и лишнего движения</span>
              </span>
              <Toggle on={!!calm} light={light} gold={gold} />
            </div>) : null}
        </div>

        {/* ── v259: стиль для всех (руководитель сети) ── */}
        {pinOk ? (
          <div data-look-pin="" data-lens-card="" style={{ ...T.modCard, display: "block", padding: "14px 16px", marginTop: 4, cursor: "default" }}>
            <div style={{ ...T.modTitle, whiteSpace: "normal" }}>Стиль для всех</div>
            <div style={{ ...T.modSub, whiteSpace: "normal", lineHeight: 1.45, marginTop: 3 }}>
              {hasDef ? "Сейчас у всех: " + (defStyle ? "«" + defStyle.name + "»" : "свой вид") + ". " : ""}Закреплённый вид видят все, кто только пришёл или ещё ничего не менял. У тех, кто менял, своё остаётся.
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
              <button className="sa-btn" data-look-pin-set="" data-lens-btn={pinSame ? "soft" : "main"} onClick={pinSame ? undefined : pinMine} disabled={pin.busy || pinSame}
                style={{ padding: "10px 16px", borderRadius: 999, border: pinSame ? "1px solid " + line : "none", background: pinSame ? "transparent" : gold, color: pinSame ? T.modSub.color : light ? "#FFFFFF" : "#16110A",
                  fontSize: tsize(13.5, 14.5), fontFamily: "Georgia, serif", cursor: pinSame ? "default" : "pointer", opacity: pin.busy ? 0.6 : 1 }}>
                {pinSame ? "Мой вид уже у всех" : hasDef ? "Закрепить мой вид вместо него" : "Закрепить мой вид для всех"}
              </button>
              {hasDef ? (
                <button className="sa-btn" data-look-pin-off="" data-lens-btn="soft" onClick={unpin} disabled={pin.busy}
                  style={{ padding: "10px 16px", borderRadius: 999, border: "1px solid " + line, background: "transparent", color: T.modSub.color, fontSize: tsize(13.5, 14.5), fontFamily: "Georgia, serif", cursor: "pointer" }}>
                  Снять
                </button>) : null}
            </div>
            {pin.msg ? <div role="status" style={{ ...T.modSub, whiteSpace: "normal", marginTop: 8 }}>{pin.msg}</div> : null}
          </div>) : null}

        {/* ── вернуть как было ── */}
        {!atDefaults ? (
          <div style={{ display: "flex", justifyContent: "center", marginTop: 4 }}>
            <button className="sa-btn" data-appear-reset="" data-lens-btn="soft" onClick={reset}
              style={{ display: "inline-flex", alignItems: "center", gap: 7, padding: "10px 18px", borderRadius: 999, border: "1px solid " + line, background: "transparent",
                color: T.modSub.color, fontSize: tsize(13.5, 14.5), fontFamily: "Georgia, serif", cursor: "pointer" }}>
              {ic(<><path d="M4 12a8 8 0 1 0 2.4-5.7" /><path d="M4 4v4.5h4.5" /></>, T.modSub.color, 14)}Вернуть как было
            </button>
          </div>) : null}
      </div>
      {/* своё фото под стеклом: выбор файла живёт на экране, а не в шторке (шторку можно закрыть, пока выбирают) */}
      {onWall ? <input ref={fileRef} type="file" accept="image/*" data-wall-file="" onChange={onFile} style={{ display: "none" }} /> : null}

      {/* ── v250: полоска примерки — большую пролистали ── */}
      {peek != null && !sheetOk && typeof document !== "undefined" ? createPortal(
        <div data-appear-peek="" className="sa-ap-peek" role="button" tabIndex={0} aria-label="Примерка: показать целиком" onClick={toPreview} onKeyDown={onActivate(toPreview).onKeyDown}
          style={{ position: "fixed", top: peek + 8, left: 12, right: 12, maxWidth: 520, margin: "0 auto", zIndex: 55, cursor: "pointer" }}>
          <Fitting {...fitProps} mark={false} strip />
        </div>, document.body) : null}

      {/* ── v250: шторка раздела ── */}
      {sheetOk ? (
        <AppearSheet key={sheet} id={sheet} title={SHEET_TITLE[sheet]} light={light} onClose={closeSheet} padBottom={pending ? 150 : 0}
          top={sheet === "mine" ? null : (
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              {mini(PW, Math.round(PW * 0.9), fitProps, { boxShadow: light ? "0 6px 16px rgba(60,45,20,0.18)" : "0 6px 18px rgba(0,0,0,0.5)" })}
              <span data-sheet-note="" style={{ ...T.modSub, flex: 1, minWidth: 0, whiteSpace: "normal", lineHeight: 1.45, fontSize: tsize(12.5, 13.5) }}>
                {SHEET_NOTE[sheet]}{pending ? <span style={{ display: "block", marginTop: 6, color: gold, fontStyle: "italic" }}>Слева так будет, пока не применено.</span> : null}
              </span>
            </div>)}>
          {SECTIONS[sheet]()}
        </AppearSheet>) : null}

      {/* ── плашка «Применить»: что поменяется; перезапуск — только при смене цвета. В портале: у экрана при появлении
          сдвиг (transform), и fixed внутри него держался бы низа экрана, а не окна — плашка уезжала вниз под список.
          v250: над шторкой (её z-index 70) ── */}
      {pending && typeof document !== "undefined" ? createPortal(
        <div data-appear-apply="" className="sa-fast" style={{ position: "fixed", left: 0, right: 0, bottom: 0, zIndex: 80, padding: "12px 16px " + (12 + homeBarPx()) + "px",
          background: barBg, backdropFilter: "blur(14px)", WebkitBackdropFilter: "blur(14px)", borderTop: "1px solid " + line,
          boxShadow: light ? pcss("0 -6px 18px rgba(120,85,25,0.12)") : "0 -8px 22px rgba(0,0,0,0.5)" }}>
          <div style={{ maxWidth: 520, margin: "0 auto" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
              {diff.includes("palette") ? <Swatch id={vPal} light={vLight} size={22} /> : null}
              <div style={{ ...T.modSub, whiteSpace: "normal", lineHeight: 1.45, fontSize: tsize(13, 14) }}>
                <b style={{ color: T.modTitle.color, fontWeight: "normal" }}>{barHead}</b>
                {what ? ": " + what + "." : "."}{needsRestart(current, draft) ? " Приложение перезапустится, это пара секунд, всё сохранится." : ""}
              </div>
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button className="sa-btn" data-lens-btn="soft" onClick={cancel}
                style={{ flex: 1, padding: "12px", borderRadius: 14, border: "1px solid " + line, background: "transparent", color: T.modSub.color, fontSize: tsize(14, 15), fontFamily: "Georgia, serif", cursor: "pointer" }}>
                Оставить
              </button>
              <button className="sa-btn" data-lens-btn="main" onClick={apply}
                style={{ flex: 1, padding: "12px", borderRadius: 14, border: "none", background: gold, color: light ? "#FFF8E8" : "#1A1008", fontSize: tsize(14, 15), fontWeight: "bold", fontFamily: "Georgia, serif", cursor: "pointer" }}>
                Применить
              </button>
            </div>
          </div>
        </div>, document.body) : null}
    </div>
  );
}

/**
 * v252 (Доп. 578): поверхность живой карточки вида — сама карточка из материала вида: { bg, edge, shadow, ink, sub, outline }.
 * Мрамор, дерево, бархат — lib/materials.js; остальные — как их карточки на экранах (ui/look-skins.js), упрощённо.
 */
export function lookSurface(v, light, acc, ink, sub) {
  if (MATERIALS.includes(v)) { const c = matCard(v, light, acc); return { bg: c.bg, edge: c.edge, shadow: c.shadow, ink: c.ink, sub: c.sub }; }
  if (SOLIDS.includes(v)) { const c = matCard(v, light, acc); return { bg: c.bg, edge: c.edge, shadow: c.shadow, ink: c.ink, sub: c.sub }; }   // v258: пастель
  const deep = light ? pcss("0 4px 12px rgba(90,65,25,0.14)") : "0 6px 16px rgba(0,0,0,0.38)";
  if (v === "lens") return { bg: `radial-gradient(120% 90% at 20% 0%, ${light ? "rgba(255,255,255,0.85)" : "rgba(255,255,255,0.1)"}, transparent 60%), ${rgba(acc, light ? 0.12 : 0.1)}`,
    edge: rgba(acc, 0.45), shadow: `inset 0 1.5px 0 ${light ? "rgba(255,255,255,0.9)" : "rgba(255,255,255,0.14)"}, ${deep}`, ink, sub };
  if (v === "frost") return { bg: light ? "linear-gradient(180deg,rgba(255,255,255,0.7),rgba(255,255,255,0.35))" : "linear-gradient(180deg,rgba(255,255,255,0.08),rgba(255,255,255,0.03))",
    edge: light ? "rgba(255,255,255,0.9)" : "rgba(255,250,240,0.18)", shadow: deep, ink, sub };
  if (v === "paper") return { bg: light ? "#FBF6EA" : rgba(acc, 0.07), edge: rgba(acc, 0.45), shadow: light ? pcss("0 1px 3px rgba(120,85,25,0.18)") : "0 1px 2px rgba(0,0,0,0.45)", ink, sub,
    outline: `1px solid ${rgba(acc, 0.32)}` };
  if (v === "brass") return { bg: `linear-gradient(160deg, ${rgba(acc, light ? 0.3 : 0.24)}, ${rgba(acc, 0.06)} 45%, ${rgba(acc, light ? 0.26 : 0.18)})`,
    edge: rgba(acc, 0.62), shadow: `inset 0 2px 0 ${light ? "rgba(255,255,255,0.9)" : pcolor("rgba(255,236,190,0.22)")}, inset 0 -2px 0 rgba(0,0,0,${light ? 0.1 : 0.25}), ${deep}`, ink, sub };
  if (v === "neon") return { bg: light ? "rgba(255,255,255,0.55)" : "rgba(0,0,0,0.4)", edge: rgba(acc, 0.85),
    shadow: `0 0 12px ${rgba(acc, 0.3)}, inset 0 0 12px ${rgba(acc, 0.08)}`, ink, sub };
  if (v === "line") return { bg: "transparent", edge: rgba(acc, 0.45), shadow: "none", ink, sub };
  return { bg: light ? "rgba(255,255,255,0.6)" : "rgba(255,255,255,0.04)", edge: light ? "rgba(60,45,20,0.14)" : "rgba(255,255,255,0.1)", shadow: "none", ink, sub };   // Классика
}

// движение карточки: блик (линза, латунь, мрамор), мягкий свет (стекло, бумага, дерево, бархат), мерцание (неон),
// бегущая по контуру линия (контур); у «Классики» — без движения
const FX = { lens: "sweep", brass: "sweep", marble: "sweep", frost: "drift", paper: "drift", wood: "drift", velvet: "drift", pastel: "drift", relief: "drift", blot: "drift", moss: "drift", neon: "flicker", line: "trace" };   // v258: и пастель
function fxStyle(v, light, acc) {
  const k = FX[v];
  if (k === "sweep") { const a = v === "brass" ? (light ? 0.75 : 0.36) : v === "marble" ? (light ? 0.6 : 0.14) : (light ? 0.7 : 0.18);
    return { background: `linear-gradient(105deg, transparent 36%, rgba(255,255,255,${a}) 50%, transparent 64%)`, "--dur": v === "brass" ? "5.5s" : v === "marble" ? "8s" : "7s" }; }
  if (k === "drift") { const c = v === "wood" ? "rgba(255,214,150," : v === "velvet" ? "rgba(255,236,206," : "rgba(255,250,240,";
    const a = light ? 0.55 : v === "wood" ? 0.16 : v === "velvet" ? 0.14 : 0.1;
    return { background: `radial-gradient(55% 75% at 25% 20%, ${c}${a}), transparent 70%)`, "--dur": v === "velvet" ? "8s" : "10s" }; }
  if (k === "flicker") return { boxShadow: `inset 0 0 0 1.5px ${rgba(acc, 0.95)}, inset 0 0 14px ${rgba(acc, 0.28)}, 0 0 10px ${rgba(acc, 0.4)}` };
  if (k === "trace") return { background: `linear-gradient(90deg, transparent, ${rgba(acc, 0.95)}, transparent) no-repeat`, backgroundSize: "36% 1.5px", backgroundPosition: "-60% 0" };
  return null;
}

/** Живая карточка вида (раздел «Вид»): сама из материала, со своим движением; выбранная — с кольцом и галочкой. */
// v265 (Доп. 591): картинка плитки «Деталей» — сама деталь в миниатюре: форма углов, тень, подпись, нажатие, полоска, рисунок
const svgUrl = (svg) => "url(\"data:image/svg+xml," + encodeURIComponent(svg) + "\")";
function DetailThumb({ axis, v, light, acc }) {
  const box = { width: 48, height: 32, display: "grid", placeItems: "center", flexShrink: 0 };
  const card = light ? "#FFFFFF" : "rgba(255,255,255,0.09)", ink = light ? "#2A2118" : "#F1E9DA";
  const inkL = BLOT.line[light ? 1 : 0], inkOff = light ? BLOT.line[1] : "rgba(243,238,230,0.34)";
  if (axis === "shape") {
    const lk = SHAPE_LOOK[v] || "lens";
    return (
      <span aria-hidden="true" data-det-thumb={axis} style={box}>
        <span style={{ width: 42, height: 26, boxSizing: "border-box", borderRadius: fitRadius(lk, 8), border: "1.5px solid " + rgba(acc, 0.85), display: "flex", alignItems: "center", gap: 4, padding: "0 5px" }}>
          <span style={{ width: 12, height: 12, borderRadius: fitDisc(lk), background: rgba(acc, 0.4) }} />
          <span style={{ flex: 1, height: 3, borderRadius: 2, background: rgba(acc, 0.35) }} />
        </span>
      </span>);
  }
  if (axis === "depth") {
    const st = {
      own: { background: light ? "linear-gradient(180deg,#FFFDF8,#F1E8D8)" : "linear-gradient(180deg,rgba(255,255,255,0.13),rgba(255,255,255,0.04))", boxShadow: "inset 0 0 0 1px " + rgba(acc, 0.45) + ",0 3px 8px rgba(0,0,0," + (light ? 0.12 : 0.4) + ")" },
      flat: { background: card, boxShadow: "inset 0 0 0 1px " + (light ? "rgba(60,45,25,0.24)" : "rgba(255,255,255,0.2)") },
      glow: { background: card, boxShadow: "0 6px 12px -3px " + rgba(acc, 0.6) },
      keys: { background: RELIEF.card[light ? 1 : 0], boxShadow: light ? "-3px -3px 6px rgba(255,255,255,0.95),3px 3px 7px rgba(150,128,96,0.4)" : "-2px -2px 5px rgba(255,255,255,0.07),3px 3px 7px rgba(0,0,0,0.65)" },
      sticker: { background: card, boxShadow: "0 0 0 1.5px " + inkL + ",3px 3px 0 1.5px " + inkOff },
      paper: { background: light ? "#FBF8F1" : "rgba(255,255,255,0.07)", boxShadow: "inset 0 0 0 1px " + rgba(acc, 0.32) + ",0 5px 9px -4px rgba(0,0,0," + (light ? 0.3 : 0.7) + ")" },
    }[v] || {};
    return <span aria-hidden="true" data-det-thumb={axis} style={box}><span style={{ width: 38, height: 22, borderRadius: 7, ...st }} /></span>;
  }
  if (axis === "label") {
    const f = v === "hand" ? { fontFamily: HAND_FAMILY, fontStyle: "normal", fontSize: 15 } : { fontFamily: "Georgia, serif", fontStyle: v === "upright" ? "normal" : "italic", fontSize: 13 };
    return <span aria-hidden="true" data-det-thumb={axis} style={{ ...box, color: rgba(acc, 1), lineHeight: 1, ...f }}>Смена</span>;
  }
  if (axis === "press") {
    // кнопка и след нажатия: пружинит — дуги, вдавливается — тень внутрь, штамп — сдвинутая тень, обычное — бледнее
    const b = { width: 30, height: 18, borderRadius: 6, background: rgba(acc, 0.85), position: "relative" };
    const st = {
      plain: { ...b, opacity: 0.6 },
      spring: { ...b, transform: "scale(0.86)", boxShadow: "0 0 0 3px " + rgba(acc, 0.18) + ",0 0 0 6px " + rgba(acc, 0.08) },
      press: { ...b, boxShadow: "inset 2px 3px 5px rgba(0,0,0,0.45)" },
      stamp: { ...b, transform: "translate(2px,2px)", boxShadow: "0 0 0 1.5px " + inkL + ",-2px -2px 0 1.5px " + rgba(acc, 0.35) },
    }[v] || b;
    return <span aria-hidden="true" data-det-thumb={axis} style={box}><span style={st} /></span>;
  }
  if (axis === "bar") {
    const fill = rgba(acc, 1), w = 40;
    const track = {
      thin: { height: 3, borderRadius: 2, background: rgba(acc, 0.2) },
      cloud: { height: 7, borderRadius: 999, background: rgba(acc, 0.16), overflow: "hidden" },
      groove: { height: 10, padding: 2, boxSizing: "border-box", borderRadius: 999, background: light ? "rgba(255,255,255,0.6)" : "rgba(0,0,0,0.3)", overflow: "hidden", boxShadow: RELIEF.inset[light ? 1 : 0] },
      hatch: { height: 11, padding: 2, boxSizing: "border-box", borderRadius: "8px 5px 7px 5px / 5px 8px 5px 7px", boxShadow: "inset 0 0 0 2px " + inkL, overflow: "hidden" },
      stem: { height: 3, borderRadius: 2, background: rgba(acc, 0.2), marginRight: 8 },
    }[v] || {};
    const bar = { height: "100%", width: "62%", borderRadius: v === "hatch" ? "5px 3px 4px 3px" : 999, background: fill, position: "relative",
      backgroundImage: v === "cloud" ? "linear-gradient(180deg,rgba(255,255,255,0.5),rgba(255,255,255,0) 70%)" : v === "hatch" ? "repeating-linear-gradient(-45deg,rgba(25,22,43,0.3) 0 2px,rgba(25,22,43,0) 2px 5px)" : undefined };
    return (
      <span aria-hidden="true" data-det-thumb={axis} style={box}>
        <span style={{ width: w, display: "block", ...track }}>
          <span style={{ display: "block", ...bar }}>
            {v === "stem" ? <span style={{ position: "absolute", right: -8, top: "50%", width: 10, height: 7, marginTop: -5, background: fill, borderRadius: "0 100% 0 100%", transform: "rotate(-18deg)", transformOrigin: "0 100%" }} /> : null}
          </span>
        </span>
      </span>);
  }
  // рисунки: те же, что на пустых экранах
  const pic = { sky: skyHero, peaks: peaksHero, blots: blotHero, leaves: mossHero }[v];
  if (pic) return <span aria-hidden="true" data-det-thumb={axis} style={{ ...box, backgroundImage: svgUrl(pic(!light)), backgroundSize: "contain", backgroundRepeat: "no-repeat", backgroundPosition: "center" }} />;
  if (v === "key") return <span aria-hidden="true" data-det-thumb={axis} style={box}><span style={{ width: 26, height: 26, borderRadius: "30%", background: RELIEF.card[light ? 1 : 0], boxShadow: RELIEF.shadow[light ? 1 : 0].replace(/\d+px/g, (m) => Math.max(1, Math.round(parseInt(m, 10) / 2)) + "px") }} /></span>;
  return (
    <span aria-hidden="true" data-det-thumb={axis} style={box}>
      <span style={{ width: 24, height: 24, borderRadius: "50%", display: "grid", placeItems: "center", boxShadow: "inset 0 0 0 1.5px " + rgba(acc, 0.5) }}>{ic(<path d="M7 12h10" />, rgba(acc, 0.8), 13, 2)}</span>
    </span>);
}

function MatTile({ v, on, light, acc, live, idx, onPick, ink, sub }) {
  const sf = lookSurface(v, light, acc, ink, sub), fx = fxStyle(v, light, acc);
  const ring = on ? `, 0 0 0 2px ${rgba(acc, 0.9)}` : "";
  return (
    <div data-look-opt={v} data-mat-tile="" data-on={on ? "1" : undefined} data-mat-live={live && fx ? "" : undefined} role="radio" aria-checked={on} aria-label={LOOK_TEXT[v].name}
      tabIndex={0} onClick={() => { vibrate("light"); onPick(); }} onKeyDown={onActivate(onPick).onKeyDown} className="sa-mat"
      style={{ position: "relative", overflow: "hidden", isolation: "isolate", borderRadius: 16, minHeight: 88, padding: "12px 12px 11px", boxSizing: "border-box", cursor: "pointer",
        display: "flex", flexDirection: "column", gap: 8, textAlign: "left", background: sf.bg,
        boxShadow: (sf.edge === "transparent" ? "" : `inset 0 0 0 1px ${sf.edge}, `) + sf.shadow + ring,
        outline: sf.outline, outlineOffset: sf.outline ? -5 : undefined }}>
      {fx ? <span className="sa-mat-fx" data-fx={FX[v]} aria-hidden="true" style={{ "--d": (idx * 0.9).toFixed(1) + "s", ...fx }} /> : null}
      <span style={{ display: "flex", alignItems: "center", gap: 9, position: "relative" }}>
        <LookGlyph kind={v} gold={acc} light={light} />
        <span style={{ fontSize: tsize(14.5, 15.5), color: sf.ink, lineHeight: 1.2, minWidth: 0 }}>{LOOK_TEXT[v].name}</span>
      </span>
      <span style={{ position: "relative", fontSize: tsize(12, 13), color: sf.sub, lineHeight: 1.3 }}>{LOOK_TEXT[v].sub}</span>
      {on ? <span data-mat-check="" aria-hidden="true" style={{ position: "absolute", top: 8, right: 8, width: 18, height: 18, borderRadius: "50%", background: rgba(acc, 0.95),
        display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
        <svg width="10" height="10" viewBox="0 0 10 10"><path d="M2 5.2l2 2L8 3" fill="none" stroke={light ? "#FFF8EC" : "#1A1206"} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </span> : null}
    </div>);
}

/** Значок вида: «Линза» — стеклянный кружок с ободком и кольцом, «Классика» — плоский кружок с рамкой. */
function LookGlyph({ kind, gold, light }) {
  const s = 30, base = { position: "relative", width: s, height: s, borderRadius: "50%", flexShrink: 0, boxSizing: "border-box" };
  const ring = (c, w = 1, extra = null) => <span style={{ position: "absolute", inset: -4, borderRadius: "50%", border: w + "px solid " + c, pointerEvents: "none", ...extra }} />;
  if (kind === "lens") {
    return (
      <span aria-hidden="true" style={{ ...base,
        background: `radial-gradient(circle at 35% 28%, ${light ? "rgba(255,255,255,0.9)" : "rgba(255,255,255,0.22)"}, ${rgba(gold, light ? 0.16 : 0.14)} 62%)`,
        boxShadow: `inset 0 0 0 1px ${rgba(gold, 0.55)}, inset 0 0 10px ${rgba(gold, 0.22)}, 0 0 0 3px ${rgba(gold, 0.16)}` }} />
    );
  }
  // v243 (Доп. 569): образцы новых видов — тот же кружок, другой материал
  if (kind === "frost") return <span aria-hidden="true" style={{ ...base, background: light ? "rgba(255,255,255,0.75)" : "rgba(255,250,240,0.13)",
    boxShadow: `inset 0 0 0 1px ${light ? rgba(gold, 0.25) : "rgba(255,250,240,0.28)"}, inset 0 0 10px ${light ? "rgba(255,255,255,0.6)" : "rgba(255,250,240,0.08)"}` }}>{ring(light ? rgba(gold, 0.2) : "rgba(255,250,240,0.2)")}</span>;
  if (kind === "paper") return <span aria-hidden="true" style={{ ...base, background: light ? "#FBF6EA" : rgba(gold, 0.06), border: "3px double " + rgba(gold, 0.6) }} />;
  if (kind === "brass") return <span aria-hidden="true" style={{ ...base, background: pcss("linear-gradient(160deg, #F2DA9E 0%, #D3AE63 48%, #9C7634 100%)"),
    boxShadow: "inset 0 1.5px 0 rgba(255,250,230,0.8), inset 0 -2px 3px rgba(80,50,15,0.45), 0 2px 5px rgba(0,0,0,0.3)" }}>{ring(rgba(gold, 0.65))}</span>;
  if (kind === "neon") return <span aria-hidden="true" style={{ ...base, background: light ? "rgba(255,255,255,0.5)" : "rgba(0,0,0,0.35)",
    boxShadow: `inset 0 0 0 1.5px ${rgba(gold, 0.95)}, inset 0 0 8px ${rgba(gold, 0.35)}, 0 0 10px ${rgba(gold, 0.55)}` }} />;
  if (kind === "line") return <span aria-hidden="true" style={{ ...base, border: "1px solid " + rgba(gold, 0.75) }} />;
  // v252: мрамор, дерево, бархат — кружок из материала (lib/materials.js)
  if (SOLIDS.includes(kind)) { const d = matDisc(kind, light, gold);   // v258: пастель — кружок с тенью под собой
    return <span aria-hidden="true" style={{ ...base, background: d.bg, boxShadow: `inset 0 0 0 1px ${d.rim}, inset 0 1.5px 0 ${d.hl}, 0 3px 8px ${light ? "rgba(201,124,108,0.3)" : "rgba(4,9,22,0.5)"}` }} />; }
  if (MATERIALS.includes(kind)) { const d = matDisc(kind, light, gold);
    return <span aria-hidden="true" style={{ ...base, background: d.bg, boxShadow: `inset 0 0 0 1px ${d.rim}, inset 0 1.5px 0 ${d.hl}, 0 2px 5px rgba(0,0,0,${light ? 0.12 : 0.35})` }}>{ring(d.ring)}</span>; }
  return <span aria-hidden="true" style={{ width: s, height: s, borderRadius: "50%", flexShrink: 0, border: "1.5px solid " + rgba(gold, 0.7), boxSizing: "border-box" }} />;
}
