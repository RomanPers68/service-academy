// ui/screens-roleselect.jsx
// Главный экран выбора роли и жетоны.
// Вынесено из ui/screens.jsx БЕЗ изменения кода (barrel-разбиение);
// публичный API остался в ui/screens.jsx — App.jsx не менялся.

import { tsize } from "../lib/textsize.js";   // v237 (Доп. 563): размер текста — отдельно от темы (lib/textsize.js)
import { prgb, pcolor, pcss } from "../lib/palette.js";   // v236 (Доп. 562): цвета в палитре сотрудника (lib/palette.js)
import { inkOf } from "../lib/tracks";
import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import React from "react";
import { createPortal } from "react-dom";
import { SUPABASE_URL, SUPABASE_KEY, rpc, saToken, rpcSync, flushQueue, supabase } from "../lib/supabase";
import { MODULES } from "../data/modules";
import { countable } from "../lib/info-topics";   // v144 (Доп. 465): темы «для ознакомления» не считаются в прогрессе
import { ROLES } from "../data/roles";
import { DIALOGUES_DATA, MOOD_EMOJI_D, MOOD_COLORS_D, loadDialogues } from "../data/dialogues-lazy";
import { LOGO_SRC, LOGO_SRC_DARK } from "../assets/logo";
import { SkeletonCard } from "./home-hubs";
import { normSurname, shuffleArray, dedupeBestScores, pickRandom, shuffleSituationOptions, vibrate, onActivate, shuffleQuizOptions, encodeStartParam, decodeStartParam } from "../lib/utils";
import { MM, Mm, ROLE_SVG, UI_SVG, POS_SVG, MOD_SVG, MARKER_RE, GAME_SVG, NAV_ICONS } from "./icons";
import { S, A, ACCENT_SERIF } from "./styles";
import { referenceDailyTask } from "./reference-daily";
import { ScheduleTile } from "./schedule-tile";
import { TracksRow } from "./tracks-row";   // v61 (Доп. 374): ряд треков под свёрнутым списком
import { dockFit } from "../lib/dock-fit";   // v65 (Доп. 378): кружки ленты — под ширину
import { bookStats, nextSealOf } from "../data/reviews";
import { weekPulse } from "../lib/week-pulse";   // v159 (Доп. 484): «Пульс недели» — счёт и лидер
import { stopsLabel } from "../lib/menu-stops";   // v159: число «в стопе» на значке «Меню»
import { useStopCount, StopBadge, useMenuNew } from "./stop-badge";
import { FaceImg } from "./staff-photo";          // v159: фото лидера недели (этап 52)
import { countUnreadPages } from "./guestbook-lite";
import { Confetti, TimerBar, SayAloud, LiquidSegment, useHintOnce, HintBubble } from "./widgets";
import { hintsFor, hintKey, HINTS_VERSION } from "../data/hints";
import { crownIcon, flameIcon, trophyIcon } from "./icons-extra";
import { MoodCheckCard, TeamMoodCard, moodPalette } from "./mood-cards";
import { moodTier, MOOD_REPLY } from "../lib/now-card";   // v56 (Доп. 369): «что сейчас»
import { BROWN, BROWN_GOLD, CREAM, GOLD, GOLD_SOFT, GREEN, GREEN_DARK, INK, MUTED_2, RED, RED_DARK, toolColor, goldText, labelStyle } from "./tokens";
import { estMins as _estMins, fmtMins as _fmtMins } from "../lib/lesson-mins";   // v231: формулы — в lib, экран урока не нужен главной
import { nextStep, finishText, finishShort } from "../lib/next-step";   // v231 (Доп. 557): до конца раздела
import { NowInvitation } from "./now-hero";   // v68 (Доп. 381): главная карточка «Приглашение»
import { PhotosAhead } from "./lesson-photo";   // v163 (Доп. 488): фото разделов готовятся заранее, пока человек на главной
import { calmOn } from "../lib/motion.js";   // v240 (Доп. 566): спокойный режим
import { homeBlocks, BLOCKS_EVENT, ORDERABLE, blockOrder, TAIL_ORDER } from "../lib/home-blocks.js";   // v241 (Доп. 567): главная под себя
import { homeTools, TOOLS_EVENT } from "../lib/home-tools.js";   // v249 (Доп. 575): инструменты капсулы под себя
import { toolIcon } from "./tool-icons";   // v249: значки инструментов — одно место с «Внешним видом»
import { IntroWarm } from "./intro-video";   // v177 (Доп. 502): видео-знакомство первого урока — заранее
import { introUk } from "../lib/intro-video";
import { lookClass, lensOn } from "../lib/home-look";   // v101 (Доп. 414): вид главной с общим элементом
import { ensureLookCss } from "./home-look";
import { fitValues, fitOver, fitNext, fitTailFor, fitTail, fitBudget, FIT_ABOVE, FIT_NONE } from "../lib/home-fit";   // v101: главная целиком на экране

const _WAX_BLOB = "M12 1.9c2.3-.3 4.5.7 6.1 2.2 1.6 1.5 2.9 3.5 3.5 5.6.6 2.2.2 4.6-1 6.5-1.1 1.9-3 3.5-5.1 4.4-2.1.9-4.6 1-6.7.1-2.1-.8-3.9-2.5-5-4.5-1.1-2-1.5-4.4-.9-6.6C3.5 7.4 5 5.4 6.9 4 8.4 2.9 10.2 2.1 12 1.9Z";
const WaxSealMini = ({ size = 15, rot = 0 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{ transform: `rotate(${rot}deg)`, filter: "drop-shadow(0 1.2px 1.2px rgba(0,0,0,0.4))", flexShrink: 0 }}>
    <defs><radialGradient id="saWax" cx="35%" cy="30%" r="75%"><stop offset="0%" stopColor="#C25538"/><stop offset="45%" stopColor="#96331F"/><stop offset="80%" stopColor="#6E2314"/><stop offset="100%" stopColor="#521708"/></radialGradient></defs>
    <path d={_WAX_BLOB} fill="url(#saWax)" /><circle cx="12" cy="12" r="7.2" fill="none" stroke="rgba(60,12,4,0.75)" strokeWidth="1.4" />
    <path d="M12 8.4l1 2.1 2.3.3-1.7 1.6.4 2.3-2-1.1-2 1.1.4-2.3-1.7-1.6 2.3-.3z" fill="#F2D7B8" opacity="0.9" />
    <ellipse cx="8.6" cy="6.6" rx="3" ry="1.7" fill="rgba(255,235,210,0.28)" transform="rotate(-28 8.6 6.6)" />
  </svg>
);
// v150 (Доп. 474): на тёмной плитке пустые печати почти сливались с фоном — тонкое золотое кольцо (размер тот же: border-box)
const EmptySealSlot = ({ a11y }) => (
  <div data-seal-empty="" style={{ width: 13, height: 13, borderRadius: "50%", flexShrink: 0, boxSizing: "border-box", background: a11y ? pcolor("rgba(120,90,40,0.18)") : "rgba(0,0,0,0.28)",
    border: a11y ? "none" : pcss("1px solid rgba(200,169,110,0.42)"), boxShadow: "inset 0 1.5px 3px rgba(0,0,0,0.35)" }} />
);
// v159 (Доп. 484): первый пустой кружок — бледный оттиск следующей печати в кольце: кольцо показывает, сколько уроков
// роли пройдено до экзамена (за сданный экзамен и дают печать). Владелец на совет Google «силуэты и кольцо прогресса
// вместо пустых кругов»: «Давай все 4». Рисунок 17 px, в ряду занимает 15 × 13: по высоте — как пустой кружок (плитка на
// узком экране, где печати уходят на вторую строку, не подрастает), по ширине — как настоящая печать (WaxSealMini).
const NextSealSlot = ({ a11y, pct = 0, ready = false }) => {
  const R = 10.4, LEN = 2 * Math.PI * R, p = Math.max(0, Math.min(100, Math.round(pct)));
  return (
    <svg data-seal-next={p} data-seal-ready={ready ? "" : undefined} role="img" aria-label={ready ? "Следующая печать: уроки пройдены, остался экзамен" : `Следующая печать: до экзамена пройдено ${p}%`}
      width="17" height="17" viewBox="0 0 24 24" style={{ flexShrink: 0, display: "block", margin: "-2px -1px", overflow: "visible" }}>
      <circle cx="12" cy="12" r={R} fill={a11y ? pcolor("rgba(120,90,40,0.10)") : "rgba(0,0,0,0.22)"} stroke={a11y ? pcolor("rgba(120,90,40,0.26)") : pcolor("rgba(200,169,110,0.28)")} strokeWidth="1.5" />
      {p > 0 ? <circle data-seal-ring="" cx="12" cy="12" r={R} fill="none" stroke={a11y ? pcolor("#7A5D2A") : pcolor("#E8C983")} strokeWidth="2.1" strokeLinecap="round"
        strokeDasharray={`${(LEN * p / 100).toFixed(2)} ${LEN.toFixed(2)}`} transform="rotate(-90 12 12)" /> : null}
      <g opacity={ready ? 0.9 : a11y ? 0.36 : 0.5} transform="translate(12 12) scale(0.62) translate(-12 -12)">
        <path d={_WAX_BLOB} fill={a11y ? "#96331F" : "#B84C32"} />
        <circle cx="12" cy="12" r="7.2" fill="none" stroke="rgba(60,12,4,0.6)" strokeWidth="1.5" />
        <path d="M12 8.4l1 2.1 2.3.3-1.7 1.6.4 2.3-2-1.1-2 1.1.4-2.3-1.7-1.6 2.3-.3z" fill="#F2D7B8" opacity="0.85" />
      </g>
    </svg>
  );
};
// Оправы (проба золота): full — герой, mid — рабочие элементы
// «Морозный лёд»: оправа — светящаяся золотисто-белая кромка,
// уровень full — ярче (парадные витрины), mid — деликатнее (жетоны)
// Уважение к «спокойному режиму» системы: кому движение мешает, тому
// подписи показываются без анимации. Та же проверка, что в графике.
const calmMotion = () => {
  try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; }
  catch (e) { return false; }
};

const saFrame = (a11y, level = "mid") => {
  // Демо-кромка .ice: ровная, один цвет для всех кнопок главной
  const k = level === "full" ? 1 : 0.85;
  return a11y ? `rgba(${prgb("#8B6A30")},${0.30 * k})` : `rgba(255,255,255,${0.13 * k})`;   // v236: кромка — в палитре
};
const saInner = (a11y) => a11y
  ? "rgba(250,242,222,0.60)"
  : pcolor("rgba(226,186,116,0.11)");
// Первый непройденный урок роли — для карточки «Твой трек»
export const nextLessonOf = (mods = [], completed = {}, quizDone = {}) => {
  for (const m of mods) for (const l of (m.lessons || [])) {
    if (l.type === "result") continue;
    if (!(l.type === "quiz" ? quizDone[l.id] : completed[l.id])) return { lesson: l, mod: m };
  }
  return null;
};

// Профессии на главной: несколько ступеней одной профессии живут под одной плиткой.
// Роли, которых здесь нет (хостес, бар), показываются как раньше — отдельными карточками.
export const TRACK_GROUPS = [
  { id: "g-waiter",  label: "Официант", sublabel: "Зал и гости",      color: "#7C9E87", icon: "cloche",
    desc: "От базовых стандартов до роли наставника",   members: ["seasonal", "core"] },
  { id: "g-manager", label: "Менеджмент", sublabel: "Зал и команда", color: "#8B7BAB", icon: "target",
    desc: "От управления сменой до архитектуры сервиса", members: ["manager", "service_manager"] },
];

// v56 (Доп. 369): «что сейчас» — на месте карточки трека (lib/now-card.js): до смены — разминка, на смене — ошибки или
// SOS, после смены — «как прошла?», после перерыва — «С возвращением». v68 (Доп. 381): карточка — «Приглашение»
// (ui/now-hero.jsx NowInvitation), и в обычный день тоже — приглашение к следующему шагу трека.
const MOOD_TITLE = { good: "Хорошая смена", ok: "Ровная смена", hard: "Тяжёлая смена, бывает" };
// v101 (Доп. 414): последняя подгонка главной под экран (lib/home-fit.js) — при возврате на главную с того же экрана
// она сразу в нужном размере, без лишних перерисовок; fail — «не влезает и так» для этого размера окна; t0, n, frozen —
// предохранитель (fitBudget)
const FIT_MEMO = { w: 0, h: 0, fit: FIT_NONE, fail: null };
const fitStart = () => (typeof window !== "undefined" && FIT_MEMO.w === window.innerWidth && FIT_MEMO.h === window.innerHeight ? FIT_MEMO.fit : FIT_NONE);

// v157 (Доп. 481): вечерние огни на главной. Строка: x %, y % (от слоя), размер px, цвет, сила, период с, задержка с,
// сдвиг x и y px, ночью тоже. Над логотипом и текстом огней нет: они по бокам и сверху. Цвет — золото приложения.
export const EVE_LIGHTS = [
  [12, 42, 54, "232,201,131", 0.11, 8.5, 0, 3, -2, 0], [85, 28, 44, "232,190,120", 0.12, 7, 1.2, -3, 2, 1], [94, 78, 60, "232,201,131", 0.07, 9.5, 0.6, -2, -3, 0],
  [6, 86, 30, "232,190,120", 0.09, 6.5, 2.1, 2, 2, 0], [27, 15, 22, "244,220,160", 0.12, 6, 0.4, 2, 3, 1], [69, 13, 18, "240,205,140", 0.13, 7.5, 1.8, -2, 2, 0],
  [78, 60, 14, "244,226,176", 0.10, 5.5, 2.6, 2, -2, 0], [41, 5, 14, "244,224,170", 0.10, 8, 3.1, -2, 2, 1], [20, 68, 14, "240,212,150", 0.09, 7, 1.5, 3, -1, 0],
  [62, 92, 12, "244,226,176", 0.08, 6.5, 0.9, -2, -2, 1],
];
/** Режим огней по часу: "evening" (18–24), "night" (0–6) или null (день, «Для чтения») */
export const eveLightsMode = (hour, light) => (light ? null : hour >= 18 ? "evening" : hour < 6 ? "night" : null);

/**
 * v165 (Доп. 490): имя в приветствии → [начало с пробелом на конце, последнее слово]. За последнее слово держится
 * карандаш: вместе они не разрываются. «Анна» → ["", "Анна"]; «Анна Мария» → ["Анна ", "Мария"].
 */
export const GREET_GLUE = 16;   // слово длиннее не держим: ему и одному в строке тесно
export function greetName(name) {
  const s = String(name == null ? "" : name).trim().replace(/\s+/g, " ");
  const cut = s.lastIndexOf(" ");
  return cut > 0 ? [s.slice(0, cut + 1), s.slice(cut + 1)] : ["", s];
}

export function RoleSelect({ learnOnly = false, wide = false, wideCols = false, wideColW = 0, short = false, hintsReady = true, onSelect, T, a11y, scores = [], onCocktails, onSchedule, onLeaderboard, onProfile, onStats, onDaily, onGlossary, role, profile, completedRoles = new Set(), onChecklist, onOnboarding, onAnalytics, onReference, onContentEditor, onCertificates, onMenuTrainer, onBarCard = null, onMentor, onGuestBook, onSOS, onAssistant, onCandidate, completed = {}, quizDone = {}, examResults = {}, mistakeBank = [], onContinueLesson, onMistakes, dayMode, customByRole = {}, dayStrip = null, dayNote = null, warmupCard = null, weekCard = null, masteryCard = null, qdayCard = null, stepLine = null, nowCard = null, nowOn = null, firstDay = false, roleAuto = false, tracksOpen = false, lateRow = null, callRow = null, look = "now", nowRows = null, nowFoot = null }) {
  const isAdmin = !!profile?.is_admin;
  // v101 (Доп. 414): вид главной (lib/home-look.js): «Линза» или «как сейчас» — классы на корне и стили
  // ui/home-look.jsx; раскладка та же.
  const lk = lookClass(look);
  if (lk) ensureLookCss();
  // v101 (Доп. 414): главная целиком на экране (lib/home-fit.js). Владелец: «сжать немного элементы и закрепить экран…
  // чтобы было видно девиз академии и все элементы были видны без того, чтобы скролить… чтобы учитывались открытые уроки,
  // тогда уже может работать скрол». Низ девиза (при прокрутке 0) заходит за нижнее меню — логотип и отступы чуть меньше,
  // ровно насколько не хватает (доля fit.k); не влезает и так — как было. Девиз над меню — экран стоит: места под девизом
  // (fit.tail) не больше, чем осталось до низа главной при её минимальной высоте, и страница ровно в экран. Раскрыт
  // список треков или карточка трека — не пересчитываем: работает прокрутка, ничего не прыгает. Лёжа, в две колонки и с
  // меню слева — без этого. Все замеры не зависят от самой подгонки (низ девиза — от верха главной, минимальная высота —
  // из стиля), число подгонок подряд ограничено (fitBudget): первая сборка на iPhone зацикливалась (React #185).
  const rootRef = React.useRef(null);
  const [fit, setFitState] = React.useState(fitStart);
  const setFit = (v) => { FIT_MEMO.w = window.innerWidth; FIT_MEMO.h = window.innerHeight; FIT_MEMO.fit = v; setFitState(v); };
  const [, setFitTick] = React.useState(0);
  const fitOn = !!role && !wideCols && !short;
  const F = fitValues(fitOn ? fit.k : 0), FT = fitTail(fitOn ? fit.tail : null);
  const fitOnRef = React.useRef(fitOn);
  fitOnRef.current = fitOn;
  React.useLayoutEffect(() => {
    const W = window.innerWidth, H = window.innerHeight;
    const put = (v) => { if ((v.k !== fit.k || v.tail !== fit.tail) && fitBudget(FIT_MEMO, Date.now(), W, H)) setFit(v); };
    if (!fitOn) { put(FIT_NONE); return; }
    if (FIT_MEMO.frozen && FIT_MEMO.frozen.w === W && FIT_MEMO.frozen.h === H) return;   // предохранитель сработал
    const root = rootRef.current, tab = document.getElementById("sa-tabbar"), sc = document.getElementById("root");
    if (!root || listOpen || root.querySelector("[data-track-open]")) return;
    const q = root.querySelector("[data-tracks-quote]"), tr = tab ? tab.getBoundingClientRect() : null;
    if (!q || !sc || !tr || tr.top < H * 0.6) { put(FIT_NONE); return; }   // меню не внизу (меню слева)
    // низ девиза от верха главной (главная въезжает — fadeIn, сдвиг 12 px — сдвиг сокращается); верх главной — по обёртке
    const par = root.parentElement, rr = root.getBoundingClientRect();
    const top0 = par ? par.getBoundingClientRect().top + (parseFloat(getComputedStyle(par).paddingTop) || 0) : rr.top;
    const rel = q.getBoundingClientRect().bottom - rr.top, minH = parseFloat(getComputedStyle(root).minHeight);
    const over = fitOver(top0 + rel + sc.scrollTop + (window.scrollY || 0), tr.top, rel, minH);   // при прокрутке 0
    const over0 = over + fit.k * FIT_ABOVE, f = FIT_MEMO.fail;
    if (fit.k === 0 && f && f.w === W && f.h === H && over0 >= f.over0 - 2) { put(FIT_NONE); return; }   // пробовали: не влезает
    const k = fitNext(fit.k, over);
    if (k === 0 && fit.k > 0 && over > 0.5) FIT_MEMO.fail = { w: W, h: H, over0 };
    // размеры поменялись — место под девизом меряем на следующем проходе; девиз на месте — место до низа главной
    if (Math.abs(k - fit.k) > 0.0005) put({ k, tail: fit.tail });
    else put({ k: fit.k, tail: over <= 0.5 ? fitTailFor(rel, minH) : null });
  });
  // пересчёт, когда меняется высота главной (карточка трека свернулась, пришли данные) или окна. Пока раскрыт список
  // треков или карточка трека (и пока она едет), главную не перерисовываем: мерить всё равно нечего
  React.useEffect(() => {
    const el = rootRef.current; if (!el) return undefined;
    const bump = () => { if (fitOnRef.current && !el.querySelector("[data-track-open],[data-tracks-list]")) setFitTick((t) => t + 1); };
    let ro = null;
    try { ro = new ResizeObserver(bump); ro.observe(el); if (el.firstElementChild) ro.observe(el.firstElementChild); } catch (e) {}
    window.addEventListener("resize", bump);
    return () => { if (ro) ro.disconnect(); window.removeEventListener("resize", bump); };
  }, []);
  // v56 (Доп. 369): ответ на «как прошла смена» — пока человек не решил, разбирать ли с Наставником
  const [moodReply, setMoodReply] = React.useState(null);
  // v69 (Доп. 382): с каким состоянием открылась главная — карточка проявляется только при смене состояния на открытом
  // экране, а не при каждом возврате на главную (там вся страница и так въезжает; второе появление — мерцание)
  const nowModeRef = React.useRef(null);
  const [openGroup, setOpenGroup] = React.useState(null);
  // Какой инструмент сейчас показывает своё слово. Тап оставляем тапом —
  // он открывает инструмент, а не раскрывает подпись: иначе каждое обращение
  // к справочнику стоило бы двух касаний. Поэтому подпись ездит сама.
  const [toolSpot, setToolSpot] = React.useState(0);
  // v65 (Доп. 378): лента сама подбирает размер кружков под свою ширину — чтобы самая длинная подпись помещалась
  // рядом с SOS при любом числе инструментов (у руководителя их теперь пять). Ширину ряда и подписей меряем на
  // телефоне (шрифт у всех свой); не помещается даже при кружках 28 px — показываем только значки, без подписей.
  const toolsRowRef = React.useRef(null);
  const [toolsFit, setToolsFit] = React.useState({ w: 0, l: 0 });
  const [toolsEdge, setToolsEdge] = React.useState("start");   // v249: где ряд капсулы — в начале, посередине, в конце (тени по краям)
  React.useLayoutEffect(() => {
    const el = toolsRowRef.current; if (!el) return undefined;
    const upd = () => {
      // v260 (Доп. 586): ширина без внутренних полей — в «Пастели», «Рельефе» и «Мхе» у ряда поля для теней кружков (ui/look-skins.js)
      let pad = 0; try { const cs = getComputedStyle(el); pad = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0); } catch (e) {}
      const w = Math.max(0, (el.clientWidth || 0) - pad);
      let l = 0;
      el.querySelectorAll("[data-tool-label]").forEach((x) => { l = Math.max(l, Math.ceil(x.scrollWidth || 0)); });
      setToolsFit((v) => (v.w === w && v.l === l ? v : { w, l }));
      // v249: где ряд сейчас (для теней по краям) — и после смены набора, не только при прокрутке
      const edge = el.scrollWidth <= el.clientWidth + 1 || el.scrollLeft <= 2 ? "start" : el.scrollLeft + el.clientWidth >= el.scrollWidth - 2 ? "end" : "mid";
      setToolsEdge((v) => (v === edge ? v : edge));
    };
    upd();
    let ro = null;
    try { ro = new ResizeObserver(upd); ro.observe(el); } catch (e) {}
    return () => { if (ro) ro.disconnect(); };
  });
  // Подсказка по главному экрану. Ключ свой на роль: руководителю нужно
  // рассказать про график и команду, сотруднику — про трек и инструменты.
  const isBoss = !!profile?.is_admin || ["manager", "senior"].includes(profile?.position);
  // v159 (Доп. 484): сколько блюд сегодня в стопе — числом на значке «Меню». Новичку до первого урока значок «Меню»
  // не показан (ниже: newbie) — ему и не считаем, и сервер не спрашиваем.
  const stopN = useStopCount(profile?.restaurant || "", !!onMenuTrainer && !!profile && (isBoss || Object.keys(completed || {}).length > 0 || Object.keys(quizDone || {}).length > 0));
  // v203 (Доп. 528): золотая точка «новинки» — у всех (свои блюда и меню команды), гаснет после «Выучил новинки ✓»
  const menuNewV = useMenuNew(profile?.restaurant || "", !!onMenuTrainer && !!profile);
  // Подсказка ждёт, пока закроются карточки первого входа (WelcomeIntro в App).
  // Раньше она вставала поверх них: затемнение перехватывало касания — карточки
  // не листались, пока не пролистаешь подсказку, — а рамка обводила размытый фон
  // под карточкой. hintsReady приходит из App: {!welcome}.
  const [homeHint, homeHintDone] = useHintOnce(hintKey("home", isBoss), !!role && hintsReady);
  // v62 (Доп. 375): «Твоя роль. Тапни 😉» у своего кружка в ряду треков — сразу за туром главной (chain), один раз;
  // v63 (Доп. 376): не системный пузырь, а ярлычок над кружком (ui/tracks-row.jsx: nudge)
  const [orbHint, orbHintDone] = useHintOnce("track_orb", !!role && hintsReady && !homeHint && !wideCols, true);
  // ярлычок показан — и человек ушёл с главной (в урок, на другую вкладку): больше не навязываемся (постоял ≥ 4 с)
  const orbShownAt = React.useRef(0);
  React.useEffect(() => {
    if (!orbHint) { orbShownAt.current = 0; return undefined; }
    orbShownAt.current = performance.now();
    return () => { if (orbShownAt.current && performance.now() - orbShownAt.current > 4000) { try { localStorage.setItem("sa_hint_v" + HINTS_VERSION + "_track_orb", "1"); } catch (e) {} } };
  }, [orbHint]);
  // v238 (Доп. 564): подсказка к кисти «Внешний вид» в верхней строке (App.jsx, id sa-top-brush). Не в один заход с туром
  // главной и ярлычком роли: без chain, пауза в 10 минут. Объявлена после них, поэтому их отметка «последняя подсказка»
  // ставится раньше, и в первый заход новичка кисть не вылезает вместе с туром. Нажал кисть сам — подсказки не будет.
  // v241 (Доп. 567): главная под себя — порядок блоков и скрытые (lib/home-blocks.js); меняется сразу
  const [hb, setHb] = React.useState(() => homeBlocks());
  React.useEffect(() => { const on = () => setHb(homeBlocks()); window.addEventListener(BLOCKS_EVENT, on); return () => window.removeEventListener(BLOCKS_EVENT, on); }, []);
  // v249 (Доп. 575): состав капсулы — свой (lib/home-tools.js); сменили во «Внешнем виде» — главная перерисуется
  const [, setToolsTick] = React.useState(0);
  React.useEffect(() => { const on = () => setToolsTick((v) => v + 1); window.addEventListener(TOOLS_EVENT, on); return () => window.removeEventListener(TOOLS_EVENT, on); }, []);
  // свой порядок: шапка — колонкой с CSS order, блоки — в обёртках со своим местом; как было — без обёрток, слово в слово
  const custom = hb.order.join() !== ORDERABLE.join();
  const W = (id, node, ord = blockOrder(hb, id)) => (!custom || !node ? node : <div data-home-block={id} style={{ order: ord }}>{node}</div>);
  const [brushHint, brushHintDone] = useHintOnce("top_brush", !!role && !!profile && hintsReady && !homeHint && !orbHint && hintsFor("top_brush").length > 0);
  const [homeStep, setHomeStep] = React.useState(0);
  // Цели подсказки главного экрана: карточка трека и лента инструментов.
  const refTrack = React.useRef(null);
  const refTools = React.useRef(null);
  // v58 (Доп. 371): «сменить» у трека, подставленного по должности, — к списку треков ниже
  const refTracks = React.useRef(null);
  // v59 (Доп. 372): трек выбран — список треков на телефоне свёрнут в строку «Треки обучения · ещё N ›»: три
  // большие карточки под главной были нужны только для выбора. На широком экране список — правая колонка, как был.
  const [listOpen, setListOpen] = React.useState(!!tracksOpen);
  React.useEffect(() => { if (tracksOpen) setListOpen(true); }, [tracksOpen]);
  const showList = !role || wideCols || listOpen;
  const scrollTracks = () => { const el = refTracks.current; if (!el) return;
    try { el.scrollIntoView({ behavior: calmMotion() ? "auto" : "smooth", block: "start" }); } catch (e) { el.scrollIntoView(); } };
  // свёрнутый список сначала раскрывается (ниже появляется высота), и только потом заголовок едет к верху
  const wantScroll = React.useRef(false);
  const toTracks = () => { if (showList) { scrollTracks(); return; } wantScroll.current = true; setListOpen(true); };
  React.useEffect(() => { if (listOpen && wantScroll.current) { wantScroll.current = false; const id = requestAnimationFrame(() => requestAnimationFrame(scrollTracks)); return () => cancelAnimationFrame(id); } return undefined; }, [listOpen]);   // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => {
    if (calmMotion()) return;                 // без движения — подписи статичны
    const t = setInterval(() => setToolSpot(v => v + 1), 4000);
    return () => clearInterval(t);
  }, []);
  const initials = profile ? `${profile.name[0]}${(profile.surname||"")[0]||""}`.toUpperCase() : "?";
  const ROLE_ORDER = ["seasonal", "core", "manager", "service_manager"];
  const position = profile?.position || "waiter";

  // Роли доступные сразу по должности (без прохождения)
  const baseUnlocked = new Set(["seasonal", "spg", "bar"]);
  if (isAdmin || position === "senior") {
    ROLE_ORDER.forEach(r => baseUnlocked.add(r));
  } else if (position === "manager") {
    baseUnlocked.add("core");
    baseUnlocked.add("manager");
  }

  // Добавляем разблокированные через прохождение
  const effectiveUnlocked = new Set([...baseUnlocked, ...completedRoles]);
  const progressOf = (rid) => {
    const mods = countable([...(MODULES[rid] || []), ...(customByRole[rid] || [])]);
    const all = mods.flatMap((m) => (m.lessons || []).filter((l) => l.type !== "result"));
    if (!all.length) return 0;
    return Math.round((all.filter((l) => (l.type === "quiz" ? quizDone[l.id] : completed[l.id])).length / all.length) * 100);
  };
  // v73 (Доп. 386): девиз владельца — «Сервис — это забота». Было «Сервис — это не обслуживание, а забота»: оборот
  // «не X, а Y» — любимый шаблон нейросетей, владелец выбрал короткий вариант (23.10, «2😉»). В уроке «Что такое сервис?»
  // фраза прежняя — там вокруг неё объяснение.
  const quote = (
    <div data-tracks-quote="" style={{ margin: F.quoteMt + "px 16px " + FT.quoteMb + "px", padding: F.quotePt + "px 14px " + F.quotePb + "px", borderLeft:pcss("2px solid #D2A85A44") }}>
      <span style={{ color:T.modSub.color, fontSize:12.5, fontStyle:"italic", lineHeight:1.6 }}>
        «Сервис — это забота»
      </span>
    </div>
  );
  // v157 (Доп. 481): вечерние огни — в тёмной теме с 18:00 до 06:00 (ночью — «night»: реже и тише)
  const eveLights = calmOn() ? null : eveLightsMode(new Date().getHours(), a11y);   // v240 (Доп. 566): в спокойном режиме огней нет
  const eveH = (short ? 104 : F.logoPadTop + F.logoH + F.logoPadBottom) + 56;   // логотип и строка приветствия
  return (
    // v50 (Доп. 363): широкий экран — две колонки (sa-home2, правила в ui/css.js): слева шапка дня, справа треки.
    // Телефон лёжа — логотип меньше, чтобы под ним сразу было видно день.
    <div ref={rootRef} style={T.screen} className={"sa-screen" + (wideCols ? " sa-home2" : "") + lk} data-home-look={look}
      data-home-fit={fitOn && fit.k ? fit.k.toFixed(2) : undefined} data-home-tail={fitOn && fit.tail !== null ? fit.tail : undefined}>
      {/* v238 (Доп. 564): кисть «Внешний вид» — обводка вокруг кисти в верхней строке (в «Линзе» кругом), тап по самой кисти
          проходит насквозь и открывает экран (passTap), тап мимо закрывает. Пузырь — поверх всего (портал); не нашлась
          кисть — встанет здесь, в начале главной, рядом с верхней строкой */}
      {brushHint && hintsReady && !homeHint && !orbHint ? (
        <HintBubble a11y={a11y} text={hintsFor("top_brush")[0]} anchorId="sa-top-brush" round={lensOn(look)} passTap onClose={brushHintDone} />
      ) : null}
      <div style={{ ...T.roleHeader, position:"relative", overflow:"hidden", ...(custom ? { display:"flex", flexDirection:"column" } : null) }}>
        {/* Доп. 146: свет по времени суток — утром теплее и светлее, вечером глубже и золотистее */}
        {(() => {
          const h = new Date().getHours();
          const L = h < 6  ? { a: pcolor("#A88A5A"), b: "#4A5E8A", k: 0.85 }   // ночь — приглушённое золото, синева
                  : h < 12 ? { a: pcolor("#F0C58A"), b: "#9EC0A7", k: 1.25 }   // утро — персик, свежая зелень
                  : h < 18 ? { a: pcolor("#C8A96E"), b: "#7C9E87", k: 1.0 }    // день — как было
                  :          { a: pcolor("#D9A44A"), b: "#6A5A9E", k: 1.15 };   // вечер — густое золото, лиловая тень
          const al = (hex, a) => hex + Math.round(Math.max(0, Math.min(1, a)) * 255).toString(16).padStart(2, "0");
          return (<>
            <div style={{ position:"absolute", top:-60, left:-40, width:220, height:220, borderRadius:"50%", background:`radial-gradient(circle, ${al(L.a, 0.14 * L.k)} 0%, transparent 70%)`, pointerEvents:"none", transition:"background 1.2s" }} />
            <div style={{ position:"absolute", top:100, right:-60, width:190, height:190, borderRadius:"50%", background:`radial-gradient(circle, ${al(L.b, 0.13 * L.k)} 0%, transparent 70%)`, pointerEvents:"none", transition:"background 1.2s" }} />
          </>);
        })()}
        {/* v157 (Доп. 481): вечерний свет зала — мягкие огни вокруг логотипа (вечером; ночью — реже и тише). Фон и свет
            снизу не трогаем: рыжий отсвет внизу из наброска владельцу не понравился («не нравится цвет в выделенной
            зоне») — остались только огни сверху, золотом приложения. Слой заканчивается под приветствием и к низу тает;
            логотип и приветствие в этот час стоят над ним. «Для чтения» — без огней. */}
        {eveLights ? (
          <div className="sa-evl" data-eve-lights={eveLights} aria-hidden="true" style={{ position:"absolute", left:0, right:0, top:0, height: eveH, pointerEvents:"none", overflow:"hidden",
            WebkitMaskImage:"linear-gradient(180deg,#000 0%,#000 78%,transparent 100%)", maskImage:"linear-gradient(180deg,#000 0%,#000 78%,transparent 100%)" }}>
            {EVE_LIGHTS.filter((l) => eveLights === "evening" || l[9]).map(([x, y, sz, rgb, al, d, dl, dx, dy], i) => { const k = eveLights === "night" ? 0.6 : 1; return (
              <i key={i} style={{ left:`calc(${x}% - ${sz / 2}px)`, top:`calc(${y}% - ${sz / 2}px)`, width:sz, height:sz, "--d": d + "s", "--dl": dl + "s", "--dx": dx + "px", "--dy": dy + "px",
                background:`radial-gradient(circle at 50% 50%, rgba(${rgb},${(al * k).toFixed(3)}) 0%, rgba(${rgb},${(al * k).toFixed(3)}) 48%, rgba(${rgb},${(al * k * 0.6).toFixed(3)}) 62%, rgba(${rgb},0) 74%)`,
                boxShadow:`inset 0 0 0 1px rgba(${rgb},${(al * k * 0.3).toFixed(3)})` }} />
            ); })}
          </div>
        ) : null}
        {/* v56 (Доп. 369): логотип на четверть меньше (198 → 152 px) — первым на экране «что сделать», а не знак */}
        <div style={{ display:"flex", flexDirection:"column", alignItems:"center", padding: short ? "6px 24px 4px" : F.logoPadTop + "px 24px " + F.logoPadBottom + "px", position: eveLights ? "relative" : undefined }}>
          <img src={LOGO_SRC_DARK /* тёмная версия читается на обеих темах;
                    если для светлой захочется LOGO_SRC — менять здесь */} alt="Service Academy" data-home-logo="" decoding="sync" style={{ width: short ? 118 : F.logoW, height: short ? 94 : F.logoH, objectFit:"contain", display:"block", filter: a11y ? "none" : "brightness(0) saturate(100%) invert(95%) sepia(10%) saturate(400%) hue-rotate(340deg) brightness(98%)" }} />
        </div>
        {/* ═══ Приветствие по часам (профиль-карточка переехала в «Профиль») ═══ */}
        {profile && (() => {
          const h = new Date().getHours();
          // v56 (Доп. 369): после перерыва в занятиях (3+ дня) — «С возвращением» вместо приветствия по часам
          const hello = nowCard && nowCard.mode === "back" ? "С возвращением" : h < 6 ? "Доброй ночи" : h < 12 ? "Доброе утро" : h < 18 ? "Добрый день" : "Добрый вечер";
          // v44 (Доп. 357): «хорошей смены» — справа под заведением (раньше — второй строкой слева, лишняя высота)
          const wish = (() => { try {
            const r = JSON.parse(localStorage.getItem("sa_today_shift") || "null");
            const t = new Date();
            const key = t.getFullYear() + "-" + String(t.getMonth() + 1).padStart(2, "0") + "-" + String(t.getDate()).padStart(2, "0");
            return !!(r && r.date === key && r.label && r.label !== "выходной");
          } catch (e) { return false; } })();
          // v44: роль — строкой под именем (раньше — отдельный ряд с чипом над карточкой трека). Подпись роли —
          // целиком или никак, как в v41: не влезла рядом — переносится второй строкой, без многоточия.
          const roleObj = role ? ROLES.find(r => r.id === role) : null;
          const RCg = roleObj ? (inkOf(roleObj.color, a11y) || (a11y ? "#4E7A58" : "#8FB890")) : null;
          // v163 (Доп. 488): строка роли — своей строкой во всю ширину, под приветствием. Раньше она жила в левой колонке под
          // именем, и на телефоне владельца «по должности · сменить» уходило на третью строку: «Сервис-менеджер Следующая
          // ступень / по должности · сменить» читалось одной ломаной фразой (его снимок 15.11; из трёх предложений по главной
          // взял это: «из предыдущей первую»). Теперь слева роль и её подпись (подпись целиком или никак: не влезла рядом —
          // скрыта), справа, под названием заведения, «по должности · сменить». Пожелание «хорошей смены» встаёт туда же,
          // когда трек выбран самим; нужны оба — пожелание остаётся под заведением, как было.
          const wishLow = wish && !roleAuto && !!roleObj;
          // v165 (Доп. 490): карандаш держится за имя. На телефонах поуже (360–412 px) при имени подлиннее имя вставало в
          // строку, а карандаш уже нет: он один уходил на вторую строку («Добрый вечер, Александра» и под ним карандаш).
          // Теперь имя и карандаш не разрываются: не влезли рядом с приветствием — переносятся вместе. У имени из
          // нескольких слов за карандаш держится последнее слово, остальные переносятся как обычный текст; слово длиннее
          // GREET_GLUE букв не держим (ему и одному в строке тесно) — как было. Без карандаша разметка прежняя.
          const [nameHead, nameTail] = greetName(profile.name);
          const glue = !!onProfile && nameTail.length > 0 && nameTail.length <= GREET_GLUE;
          const pencil = onProfile ? <span onClick={onProfile} {...onActivate(onProfile)} style={{ display:"inline-flex", verticalAlign:"-2px", marginLeft:8, cursor:"pointer", opacity:0.65 }}>{UI_SVG.pencil(T.modSub.color, 14)}</span> : null;
          return (<>
            <div style={{ padding: roleObj ? "2px 20px 0" : "2px 20px " + F.greetPb + "px", display:"flex", alignItems:"baseline", justifyContent:"space-between", gap:10, position: eveLights ? "relative" : undefined }}>
              <div style={{ color: T.modTitle.color, fontSize:18, fontFamily:ACCENT_SERIF, minWidth:0 }}>
                {hello}, {glue ? (<>
                  {nameHead ? <span style={{ color: goldText(a11y) }}>{nameHead}</span> : null}
                  <span data-greet-name="" style={{ whiteSpace:"nowrap" }}><span style={{ color: goldText(a11y) }}>{nameTail}</span>{pencil}</span>
                </>) : (<><span style={{ color: goldText(a11y) }}>{profile.name}</span>{pencil}</>)}
              </div>
              <div style={{ display:"flex", flexDirection:"column", alignItems:"flex-end", gap:4, flexShrink:0 }}>
                {/* v73 (Доп. 386): заведение — курсивом обычными буквами (был моноширинный капс); у пожелания — без ✦ */}
                <div style={{ ...labelStyle(tsize(13, 14)), color: T.modSub.color, whiteSpace:"nowrap" }}>{profile.restaurant}</div>
                {wish && !wishLow ? <div data-shift-wish="" style={{ fontSize:11, color: T.modSub.color, fontFamily:"Georgia, serif", fontStyle:"italic", whiteSpace:"nowrap" }}>хорошей смены</div> : null}
              </div>
            </div>
            {roleObj ? (
              <div data-role-line="" style={{ display:"flex", alignItems:"center", gap:10, padding:"3px 20px " + F.greetPb + "px", fontFamily:"Georgia, serif", fontSize:12, lineHeight:"16px", color:RCg, position: eveLights ? "relative" : undefined }}>
                {/* роль и её подпись: строка высотой 16 px; подпись, которой не хватило места рядом, переносится ниже и не видна */}
                <span data-role-main="" style={{ flex:"1 1 0", minWidth:0, height:16, overflow:"hidden", display:"flex", flexWrap:"wrap", alignItems:"center", columnGap:6 }}>
                  <span style={{ display:"inline-flex", alignItems:"center", gap:5, whiteSpace:"nowrap" }}>{ROLE_SVG[role] ? ROLE_SVG[role](RCg, 13) : null}<b>{roleObj.label}</b></span>
                  {roleObj.sublabel ? <span data-role-sub="" style={{ color: T.modSub.color, fontSize:11, whiteSpace:"nowrap" }}>{roleObj.sublabel}</span> : null}
                </span>
                {/* v58 (Доп. 371): трек подставлен по должности из профиля — выбирать самой не нужно, «сменить» рядом */}
                {roleAuto ? (
                  <span data-role-auto="" style={{ flexShrink:0, color: T.modSub.color, fontSize:11, whiteSpace:"nowrap" }}>
                    по должности · <button type="button" data-role-change="" onClick={toTracks} style={{ background:"none", border:"none", padding:"2px 0", margin:0,
                      font:"inherit", color: goldText(a11y), textDecoration:"underline", textUnderlineOffset:2, cursor:"pointer" }}>сменить</button>
                  </span>
                ) : wishLow ? <span data-shift-wish="" style={{ flexShrink:0, fontSize:11, color: T.modSub.color, fontStyle:"italic", whiteSpace:"nowrap" }}>хорошей смены</span> : null}
              </div>
            ) : null}
          </>);
        })()}
        {/* Доп. 298, 306: ритм дня (из App). v43 (Доп. 356): табличка во всю ширину под приветствием —
            пламя серии, бокал «цель дня» и венок «Путь мастера» в медальонах, с трека и без. До v43 значки
            стояли в строке роли (без трека — под заведением) и были «мелкие и невзрачные». v44: плотнее. */}
        {W("day", profile && dayStrip && !hb.hidden.includes("day") ? <div data-day-chips="" style={{ padding:"0 14px " + F.stripPb + "px" }}>{dayStrip}</div> : null)}

        {/* v31: строка напарника; без трека — с теми же полями, что у карточек ниже */}
        {!role && dayNote ? <div style={{ padding:"0 10px" }}>{dayNote}</div> : null}

        {/* v163 (Доп. 488): трек ещё не выбран — заранее готовим хотя бы фото разделов «Справочника» */}
        {profile && !(role && onContinueLesson) ? <PhotosAhead /> : null}
        {/* ═══ Карточка «Твой трек»: урок → ошибки → гость недели ═══ */}
        {W("now", role && onContinueLesson && !hb.hidden.includes("now") && (() => {
          const roleObj = ROLES.find(r => r.id === role);
          const mods = countable([...(MODULES[role] || []), ...(customByRole[role] || [])]);   // свои разделы — как родные (правка 165); v144: без тем для ознакомления
          if (!mods.length) return <div style={{ padding:"0 14px 9px" }}><SkeletonCard a11y={a11y} h={92} style={{ borderRadius:14 }} /></div>; // Доп. 132/146: уроки едут — мерцающий силуэт
          const next = nextLessonOf(mods, completed, quizDone);
          // v231 (Доп. 557): сколько шагов до конца раздела — финишная черта у «Дальше» и в карточке трека
          const ns = next ? nextStep(mods, completed, quizDone) : null;
          const fin = ns && !ns.first ? finishText(ns.left) : "";
          const dueM = mistakeBank.filter(m => !m.due || m.due <= Date.now()).length;
          const done = mods.reduce((a, m) => a + m.lessons.filter(l => l.type !== "result" && (l.type === "quiz" ? quizDone[l.id] : completed[l.id])).length, 0);
          const total = mods.reduce((a, m) => a + m.lessons.filter(l => l.type !== "result").length, 0);
          const prog = total ? Math.round((done / total) * 100) : 0;
          let title, sub, cta, go, gold = false, kind = null;
          // Что за шаг: тест, практика или урок. Человек заранее знает, на что
          // подписывается — тест на восемь вопросов это другое обязательство,
          // чем чтение. Приставка из названия убирается: её говорит значок.
          const kindOf = (l) => !l ? null
            : l.type === "quiz" ? "ТЕСТ"
            : (l.situations && l.situations.length) ? "ПРАКТИКА"
            : "УРОК";
          const clean = (t) => String(t || "").replace(/^(Тест|Практика|Урок)\s*[:·—-]\s*/i, "")
            .replace(/^./, c => c.toUpperCase());
          if (next && done === 0) {
            // ═══ Первый заход: «Начни здесь» + честная карта времени всего пути ═══
            const totalMins = mods.reduce((a, m) => a + (m.lessons || []).filter(l => l.type !== "result").reduce((s, l) => s + _estMins(l), 0), 0);
            title = clean(next.lesson.title);
            kind = kindOf(next.lesson);
            sub = `начни здесь · весь путь ≈ ${_fmtMins(totalMins)}`;
            cta = "НАЧАТЬ"; go = () => onContinueLesson(next.lesson, next.mod);
          }
          else if (next) {
            title = clean(next.lesson.title);
            kind = kindOf(next.lesson);
            const qn = (next.lesson.questions || []).length;
            // v231: вместо числа вопросов — сколько до конца раздела (что это тест, говорит слово «Тест» в названии)
            sub = [fin ? null : qn ? `${qn} ${qn === 1 ? "вопрос" : qn < 5 ? "вопроса" : "вопросов"}` : null,
                   `≈ ${_estMins(next.lesson)} мин`,
                   fin || null,
                   `пройдено ${prog}%`].filter(Boolean).join(" · ");
            cta = "ДАЛЬШЕ"; go = () => onContinueLesson(next.lesson, next.mod);
          }
          else if (dueM > 0 && onMistakes) { const _d10 = dueM % 10, _d100 = dueM % 100; const _q = (_d10 === 1 && _d100 !== 11) ? "вопрос вернулся" : (_d10 >= 2 && _d10 <= 4 && (_d100 < 12 || _d100 > 14)) ? "вопроса вернулись" : "вопросов вернулись"; title = "Трек пройден · закрепи"; sub = `${dueM} ${_q} на повторение`; cta = "ОТВЕТИТЬ"; go = onMistakes; }
          else { title = "Путь пройден · держи форму"; sub = "Гость недели уже за столиком"; cta = "ПРИНЯТЬ"; go = onGuestBook; gold = true; }
          // v56 (Доп. 369): «что сейчас» — действие по времени и смене (App, lib/now-card.js); трек — строкой «Дальше»
          // внизу карточки. Самый первый день (App: firstDay) — «сейчас» нет: одно главное действие, первый урок.
          const tier = moodReply ? moodTier(moodReply) : null;
          const ctx = tier ? { mode: "reply", tag: "СМЕНА ПОЗАДИ ✓", title: MOOD_TITLE[tier], sub: MOOD_REPLY[tier].text, cta: MOOD_REPLY[tier].cta, action: "ask", ask: MOOD_REPLY[tier].ask, icon: "moon" }
            : (nowCard && !firstDay ? nowCard : null);
          // v68 (Доп. 381): главная карточка — «Приглашение» (ui/now-hero.jsx): в светлой теме — белая бумага с сургучной
          // печатью, в тёмной — чёрная карта с линзой, как кнопка AI. Одна карточка на все случаи: «сейчас» по смене или,
          // в обычный день, — приглашение к следующему шагу трека (раньше — отдельная карточка трека с кольцом прогресса).
          // Внизу — строки: «Дальше» (при «сейчас»), «Разминка» и «Шаг дня» (в обычный день; раньше — плашками);
          // подсказка «Напоминать в Telegram» — под карточкой, как была под плашками. В первый день строк нет: одно действие.
          const Kind = kind ? kind.charAt(0) + kind.slice(1).toLowerCase() : "";
          const nextTitle = Kind ? Kind + " «" + title + "»" : title;
          const warm = !firstDay && warmupCard && !(warmupCard.props && warmupCard.props.done) ? warmupCard : null;
          const step = !firstDay ? stepLine : null;
          const stepData = step && step.props && step.props.step && !step.props.step.done && step.props.step.text ? step.props.step : null;
          const warmWhen = (p) => "2 мин · " + (p.shift ? String(p.shift).split("·")[0].trim().toLowerCase() : p.known ? "сегодня смена" : "перед сменой");
          const GUEST = (c, sz) => <svg width={sz} height={sz} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.5" strokeLinecap="round"><path d="M7 11V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v6"/><path d="M5.5 11h13a1.5 1.5 0 0 1 0 3h-13a1.5 1.5 0 0 1 0-3z"/><path d="M6.5 14v7M17.5 14v7"/></svg>;
          const card = ctx || { mode: "track", action: "go", cta: cta.charAt(0) + cta.slice(1).toLowerCase(),
            glyph: gold ? GUEST : (ROLE_SVG[role] ? (c, sz) => ROLE_SVG[role](c, sz) : "cloche"),
            lead: (roleObj ? roleObj.label + " · " : "") + (!next ? "пройдено 100%" : done ? "пройдено " + prog + "%" : "первый шаг"),
            title: next ? nextTitle : title, sub: String(sub || "").replace(/\s*·\s*пройдено \d+%/, "") };
          // v193 (Доп. 518): nowRows — строки App к карточке «сейчас»: на смене «В перерыв: одно блюдо», после смены (и в ответе
          // на «как прошла») — «Спросили о блюде?»; nowFoot — блюдо в перерыв прямо под карточкой
          const extraRows = ctx && nowRows ? (nowRows[ctx.mode === "reply" ? "after" : ctx.mode] || []) : [];
          const rows0 = ctx
            ? [...(next ? [{ key: "next", label: "Дальше:", title: nextTitle, onClick: go,
                // v231 (Доп. 557): вторая строчка — шаги раздела точками и минуты; диктору — словами
                sub: _estMins(next.lesson) + " мин" + (ns && !ns.first && ns.left ? " · " + finishShort(ns.left) : ""), dots: ns && !ns.first ? { done: ns.done, total: ns.total, id: (ns.mod && ns.mod.id) || "" } : null,
                aria: "Дальше: " + nextTitle + ", " + _estMins(next.lesson) + " мин" + (fin ? ", " + fin : "") }] : []), ...extraRows]
            : [warm && warm.props ? { key: "warm", label: "Разминка:", title: warmWhen(warm.props), onClick: warm.props.onStart } : null,
               stepData ? { key: "step", label: "Шаг дня:", title: String(stepData.text).replace(/^Попробуй:\s*/, "").replace(/^./, (x) => x.toUpperCase()),
                 onClick: () => { if (step.props.onStep) step.props.onStep(stepData); } } : null].filter(Boolean);
          // v99 (Доп. 412): за 3 часа до смены и 2 часа после начала — «Опаздываю» первой строкой (App: lateRow)
          // v212 (Доп. 538): хостес — «Позвать: официанта к столу» (App: callRow): это дело смены, а не учёба, поэтому и в
          // самый первый день; после смены строки нет
          const callOk = callRow && !(ctx && (ctx.mode === "after" || ctx.mode === "reply"));
          const pre = [lateRow && !firstDay ? lateRow : null, callOk ? callRow : null].filter(Boolean);
          const rows = pre.length ? [...pre, ...rows0].slice(0, 3) : rows0;
          const foot = !ctx && warm && warm.props ? warm.props.children || null : ctx && ctx.mode === "during" && nowFoot ? nowFoot : null;
          return (
            <div style={{ padding:"0 14px " + F.cardPb + "px" }}>
              {/* Роль чипом. После перестройки она пряталась только в заголовке
                  карточки, и на экране её было не видно. v44 (Доп. 357): роль — строкой под именем в
                  приветствии (там же видна), отдельного ряда над карточкой больше нет. */}
              {/* v31: строка напарника — отдельной строкой под чипами (раньше уезжала за край экрана) */}
              {dayNote}
              {/* v163 (Доп. 488): пока человек на главной, фото разделов его трека и «Справочника» готовятся заранее */}
              <PhotosAhead first={next ? next.mod : null} lesson={next ? next.lesson : null} mods={[...(MODULES[role] || []), ...(customByRole[role] || [])]} />
              {/* v177 (Доп. 502): следующий урок — с видео-знакомством, которое человек ещё не видел (первый урок роли), — ролик
                  берём заранее, пока он на главной: «Начать» — и ролик идёт сразу, без ожидания (lib/intro-warm.js) */}
              {next ? <IntroWarm lessonId={next.lesson.id} uk={introUk(profile)} /> : null}
              {/* подсказка главной (шаг 1) показывает на эту карточку — ref на обёртке.
                  v163 (Доп. 488): билет зовёт в урок трека — на фоне фото его раздела (coverMod); билет о смене — без фото */}
              <div ref={refTrack}>
                <NowInvitation key={card.mode} ctx={card} a11y={a11y} rows={rows} foot={foot} on={ctx ? nowOn : { go }}
                  lens={lensOn(look)} fade={(() => { if (nowModeRef.current === null) nowModeRef.current = card.mode; return card.mode !== nowModeRef.current; })()}
                  onMood={(lvl) => { setMoodReply(lvl); if (nowOn) nowOn.mood(lvl); }} onReplyDone={() => setMoodReply(null)} coverMod={!ctx && next ? next.mod : null} />
              </div>
              {/* v40: карточка «Путь мастера» (из App) — сразу под главной карточкой, по её краям */}
              {masteryCard ? <div data-mastery-slot="" style={{ marginTop:9 }}>{masteryCard}</div> : null}
              {/* v88 (Доп. 401): «Вопрос дня» — под главной карточкой, отвечать прямо здесь */}
              {qdayCard ? <div data-qday-slot="" style={{ margin:"9px -14px 0" }}>{qdayCard}</div> : null}
            </div>
          );
        })())}

        {/* Доп. 305: «Чек недели» (если App передаст карточку; сейчас он во вкладке «Я») */}
        {W("week", weekCard, blockOrder(hb, "now") + 1)}

        {/* Пульс недели: владельцу — командная сводка одним взглядом */}
        {W("pulse", profile?.is_admin && scores.length > 0 && (() => {
          const pu = weekPulse(scores);   // lib/week-pulse.js: тесты с понедельника, люди, лидер
          if (!pu) return null;
          const wk = { length: pu.tests }, ppl = pu.people, lead = pu.leader;
          const word = wk.length % 10 === 1 && wk.length % 100 !== 11 ? "тест" : wk.length % 10 >= 2 && wk.length % 10 <= 4 && (wk.length % 100 < 12 || wk.length % 100 > 14) ? "теста" : "тестов";
          // v159 (Доп. 484): лидер недели — кружком с фото (нет фото — буквы) под маленькой короной, а вся плашка ведёт в
          // рейтинг. Совет Google был «бегущая строка или аватар лидера с короной»: строка здесь не едет (на главной уже
          // едут подписи инструментов), а лицо лидера взяли. Владелец: «Давай все 4». Кружок встал на место слова
          // «лидер:» (корона говорит то же), поэтому строка не стала длиннее и плашка не выросла: главная у владельца
          // и так плотная. Кружок с именем не рвутся: длинное имя уходит на вторую строку вместе с лицом, как раньше
          // уходило одно. Видит плашку, как и раньше, владелец.
          const go = onLeaderboard ? () => onLeaderboard() : null;
          const ini = lead ? ((lead.name || "?").slice(0, 1) + (lead.surname || "").slice(0, 1)).toUpperCase() : "";
          const pg = a11y ? pcolor("#7A5D2A") : pcolor("#C8A96E");
          // с кружком не рвутся имя и фамилия; третье слово и очень длинное имя переносятся
          const leadWords = lead ? lead.full.split(/\s+/).filter(Boolean) : [], leadKeep = leadWords.slice(0, 2).join(" ").length <= 30 ? 2 : 1;
          const leadFirst = leadWords.slice(0, leadKeep).join(" "), leadRest = leadWords.slice(leadKeep).join(" ");
          return (
            // v44 (Доп. 357): плотнее; в светлой теме — тёмное золото (раньше #C8A96E на кремовом почти не читался)
            <div data-pulse="" style={{ margin:"0 14px 8px", padding:"6px 12px", borderRadius:12, fontSize:11, lineHeight:1.4,
              color: T.modSub.color, background: a11y ? "rgba(255,250,238,0.55)" : pcolor("rgba(200,169,110,0.06)"),
              border: a11y ? pcss("1px solid rgba(150,112,40,0.3)") : pcss("1px solid rgba(200,169,110,0.22)"), fontFamily:"Georgia, serif",
              cursor: go ? "pointer" : "default", WebkitTapHighlightColor:"transparent" }}
              data-pulse-go={go ? "" : undefined} onClick={go || undefined} {...onActivate(go)}
              aria-label={`Пульс недели: ${wk.length} ${word}, в игре ${ppl}${lead ? ", лидер " + lead.full : ""}${go ? ". Открыть рейтинг" : ""}`}>
              <span style={{ ...labelStyle(tsize(12.5, 13.5)), color: a11y ? pcolor("#7A5D2A") : pcolor("#C8A96E") }}>Пульс недели</span>
              {" "}· {wk.length} {word} · {ppl} чел в игре
              {/* кружок — обычная строчная вставка по середине строки (поля вверх и вниз отрицательные: строка не растёт),
                  имя — обычный текст на общей базовой линии: так одинаково в Chrome и в Safari на iPhone. Кружок не
                  отрывается от имени (nowrap), фамилия при нехватке места переносится как раньше */}
              {lead ? <> · <span data-pulse-lead="" style={{ whiteSpace:"nowrap" }}>
                <span data-pulse-leader="" aria-hidden="true" style={{ position:"relative", display:"inline-grid", placeItems:"center", verticalAlign:"middle", width:22, height:22, margin:"-6px 5px -6px 0", borderRadius:"50%",
                  fontFamily:"Georgia, serif", fontSize:10.5, fontWeight:"bold", letterSpacing:-0.3, lineHeight:1,
                  color: a11y ? "#FFF9EC" : "#1A1008",
                  background: a11y ? pcss("linear-gradient(135deg, #B08A3E, #7A5D2A)") : pcss("linear-gradient(135deg, #E8C983, #9C7A42)"),
                  boxShadow: a11y ? pcss("0 0 0 1.5px rgba(122,93,42,0.32)") : pcss("0 0 0 1.5px rgba(232,201,131,0.32)") }}>
                  {ini}
                  <FaceImg who={{ name: lead.name, surname: lead.surname, restaurant: lead.restaurant || profile.restaurant || "" }} />
                  <span data-pulse-crown="" style={{ position:"absolute", top:-6.5, left:"50%", marginLeft:-6, lineHeight:0, transform:"rotate(-9deg)", filter: a11y ? pcss("drop-shadow(0 1px 1px rgba(90,60,20,0.35))") : "drop-shadow(0 1px 1.5px rgba(0,0,0,0.6))" }}>
                    <svg width="12" height="12" viewBox="0 0 24 24"><path d="M5 16.4L3.3 7.7l4.9 3.5L12 5.3l3.8 5.9 4.9-3.5L19 16.4z" fill={a11y ? pcolor("#B8862B") : pcolor("#F2D89A")} stroke={a11y ? pcolor("#5E4416") : "#3A2A0E"} strokeWidth="1.5" strokeLinejoin="round"/><path d="M5.4 19.7h13.2" stroke={a11y ? pcolor("#B8862B") : pcolor("#F2D89A")} strokeWidth="2.3" strokeLinecap="round"/></svg>
                  </span>
                </span>
                <span style={{ color: pg }}>{leadFirst}</span>
              </span>{leadRest ? <span style={{ color: pg }}> {leadRest}</span> : null}</> : null}
            </div>
          );
        })(), blockOrder(hb, "now") + 2)}

        {/* ═══ «График смен» и «Книга отзывов» ═══
            v44 (Доп. 357): две плитки в один ряд (раньше — две карточки во всю ширину, одна под другой). На узком
            экране, когда плитке меньше 150 px, ряд переносится — плитки встают друг под другом.
            График: смена сегодня (из сводки sa_today_shift) или что в нём делать; вся плитка — кнопка.
            v45 (Доп. 358): плитка графика — ui/schedule-tile.jsx: листок календаря с сегодняшним числом, «Вечер ·
            17:00–24:00» (время золотом) и золотая нить суток по нижнему краю, как у книги.
            Книга отзывов (Доп. 185: витрина вернулась на главную — она про человека, а не про раздел): страницы,
            ранг, печати, ляссе, золотая нить прогресса и бейдж непрочитанных — как были; монограмма и
            «Личная · имя» ушли из плитки ради места (имя и так в приветствии). */}
        {W("tiles", (() => {
          const mgr = !!profile?.is_admin;
          const noSched = hb.hidden.includes("schedule"), noBook = hb.hidden.includes("book");   // v241: плитки по отдельности
          const bs = onGuestBook && profile && !noBook ? bookStats(MODULES, completed, quizDone, examResults) : null;
          if (noSched && !bs) return null;
          const unread = bs ? countUnreadPages(completed, quizDone, examResults) : 0;
          // v159 (Доп. 484): какая печать следующая и сколько до её экзамена (data/reviews.js: nextSealOf)
          const nextSeal = bs && bs.seals < (bs.sealTotal || 0) ? nextSealOf({ role, examResults, progressOf, unlocked: effectiveUnlocked }) : null;
          const glass = a11y ? pcss("inset 0 0 22px rgba(255,255,255,0.5), 0 4px 12px rgba(120,85,25,0.18)") : "inset 0 0 22px rgba(255,248,230,0.07), 0 5px 16px rgba(0,0,0,0.45)";
          // border-box: основа 150 px — вместе с полями и рамкой, иначе плитка с полями шире соседки и ряд переносится раньше
          const tile = { flex:"1 1 150px", minWidth:0, boxSizing:"border-box", position:"relative", borderRadius:14, cursor:"pointer", background: saInner(a11y), boxShadow: glass };
          return (
            <div data-home-tiles="" style={{ display:"flex", flexWrap:"wrap", gap:8, padding:"0 14px " + F.tilesPb + "px" }}>
              {noSched ? null : <ScheduleTile a11y={a11y} mgr={mgr} tile={tile} frame={saFrame(a11y, "mid")}
                onOpen={() => onSchedule && onSchedule()} act={onActivate(() => onSchedule && onSchedule())} />}
              {bs ? (
                <div data-tile="book" onClick={onGuestBook} {...onActivate(onGuestBook)} style={{ ...tile, border:`1px solid ${saFrame(a11y, "full")}` }}>
                  {unread > 0 && (
                    <div style={{ position:"absolute", top:-6, right:10, zIndex:2, minWidth:18, height:18, borderRadius:9, padding:"0 5px",
                      display:"flex", alignItems:"center", justifyContent:"center",
                      background:pcss("linear-gradient(135deg, #E8C983 0%, #C8A96E 55%, #7A5D2A 100%)"),
                      color:"#1A1008", fontSize: tsize(10.5, 11), fontWeight:"bold", fontFamily:"Georgia, serif", lineHeight:1,
                      border: a11y ? "1.5px solid #F5EFE2" : "1.5px solid #1A1008",
                      boxShadow:pcss("0 2px 8px rgba(0,0,0,0.35), 0 0 10px rgba(200,169,110,0.45)") }}>{unread}</div>
                  )}
                  <div style={{ overflow:"hidden", position:"relative", borderRadius:12.5, height:"100%", display:"flex", flexDirection:"column" }}>
                    {/* ляссе */}
                    <div style={{ position:"absolute", right:12, top:0, width:6, height:16, background:"linear-gradient(180deg, #8B3020, #5E1F12)", clipPath:"polygon(0 0, 100% 0, 100% 100%, 50% 80%, 0 100%)" }} />
                    <div style={{ flex:1, minWidth:0, padding:"8px 10px 7px", display:"flex", flexDirection:"column", justifyContent:"center" }}>
                      {/* узкая плитка (светлая тема, крупнее метки): счёт страниц и печати переносятся строкой ниже */}
                      <div style={{ display:"flex", flexWrap:"wrap", alignItems:"baseline", columnGap:5, minWidth:0, paddingRight:12 }}>
                        <span style={{ color: T.modTitle.color, fontSize:13.5, lineHeight:1.25, fontWeight:"bold", fontFamily:"Georgia, serif", whiteSpace:"nowrap" }}>Книга отзывов</span>
                        <span style={{ fontFamily:"monospace", color: T.modSub.color, fontSize: tsize(10.5, 11), whiteSpace:"nowrap" }}>{bs.pages}/{bs.total}</span>
                      </div>
                      <div style={{ display:"flex", flexWrap:"wrap", alignItems:"center", columnGap:6, rowGap:3, marginTop:3, minWidth:0 }}>
                        <span style={{ ...labelStyle(tsize(12.5, 13.5)), color: T.modSub.color, whiteSpace:"nowrap" }}>{bs.rank.label}</span>
                        <span style={{ display:"flex", gap:2, alignItems:"center", minWidth:0 }}>
                          {Array.from({ length: bs.sealTotal || 5 }, (_, i) => i < bs.seals ? <WaxSealMini key={i} rot={[-8,6,-4,9,-6,4][i % 6]} />
                            : i === bs.seals && nextSeal ? <NextSealSlot key={i} a11y={a11y} pct={nextSeal.pct} ready={nextSeal.ready} />
                            : <EmptySealSlot key={i} a11y={a11y} />)}
                        </span>
                      </div>
                    </div>
                    <div style={{ height:2.5, background: a11y ? pcolor("rgba(120,90,40,0.18)") : "rgba(0,0,0,0.45)" }}>
                      <div style={{ width:`${bs.total ? Math.round((bs.pages / bs.total) * 100) : 0}%`, height:"100%", background:`linear-gradient(90deg, ${GOLD_SOFT}, ${GOLD})`, boxShadow:`0 0 6px ${GOLD}88` }} />
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
          );
        })())}

        {W("tools", (() => {
          const Cc = moodPalette(a11y);
          const sosR = a11y ? "#A33A2A" : "#EA8C8C";   // на тёмно-красной плитке 4,23 → 5,0 (правка 172)
          const tiles = [];
          // Плитки «Ассистент» больше нет: плавающая AI-кнопка и так на каждом
          // экране — два одинаковых входа на главной путали (замечание владельца)
          // Справочник — первым и с золотой оправой: раньше прятался седьмым
          // за горизонтом скролла, а он для всей команды
          if (onReference) tiles.push({ key:"sp", label:"Справочник", accent:true, onClick:onReference, icon:(
            toolIcon("sp", Cc.gold)
          )});
          // v65: в ленте — «AI-интервью» (владелец: «AI собеседование»); экран — тот же «Собеседование»
          if (onCandidate) tiles.push({ key:"hire", label:"AI-интервью", onClick:onCandidate, icon:(
            toolIcon("hire", Cc.gold)
          )});
          if (onSOS) tiles.push({ key:"sos", label:"SOS", red:true, onClick:onSOS, icon:(
            toolIcon("sos", sosR)
          )});
          if (onChecklist) tiles.push({ key:"cl", label:"Чек-листы", onClick:onChecklist, icon:(
            toolIcon("cl", Cc.gold)
          )});
          if (onOnboarding && (role === "seasonal" || ["manager","senior"].includes(profile?.position) || profile?.is_admin)) tiles.push({ key:"ob", label: role === "seasonal" ? "Первая неделя" : "Новички", onClick:onOnboarding, icon:(
            toolIcon("ob", Cc.gold)
          )});
          if (onAnalytics && (["manager","senior"].includes(profile?.position) || profile?.is_admin)) tiles.push({ key:"an", label:"Аналитика", onClick:onAnalytics, icon:(
            toolIcon("an", Cc.gold)
          )});
          if (onMenuTrainer) tiles.push({ key:"menu", label:"Меню", onClick:onMenuTrainer, icon:(
            toolIcon("menu", Cc.gold)
          )});
          // v172 (Доп. 497), владелец (16.11): «Может бар из справочника рядом с меню вставим? Так как раз место для одного
          // есть». «Барная карта» (коктейли, вина, крепкое) открывается с главной одним касанием; значок тот же, что был
          // у её карточки в Справочнике. В Справочнике остался раздел «Бар: Основы».
          if (onBarCard) tiles.push({ key:"bar", label:"Бар", onClick:onBarCard, icon:(
            toolIcon("bar", Cc.gold)
          )});
          if (onMentor && role) tiles.push({ key:"skill", label:"Допуск", onClick:onMentor, icon:(
            toolIcon("skill", Cc.gold)
          )});
          if (onCertificates) tiles.push({ key:"cert", label:"Сертификаты", onClick:onCertificates, icon:(
            toolIcon("cert", Cc.gold)
          )});
          if (onContentEditor && (["manager","senior"].includes(profile?.position) || profile?.is_admin)) tiles.push({ key:"ce", label:"Редактор", onClick:onContentEditor, icon:(
            toolIcon("ce", Cc.gold)
          )});
          // Доп. 133: вкладка «Учусь» — только учебные жетоны; рабочие и командные
          // переехали на вкладки «Смена» и «Команда». Колода и Глоссарий — сюда.
          const isStaff = ["manager", "senior"].includes(profile?.position) || profile?.is_admin;
          const anyDone = Object.keys(completed || {}).length > 0 || Object.keys(quizDone || {}).length > 0;
          const newbie = !isStaff && !anyDone;
          if (learnOnly) {
            // Доп. 142: Колода живёт в Справочнике; «Новички» — во вкладке «Команда».
            // 21.09, решение владельца: в ленте ровно четыре — Справочник, Меню,
            // Глоссарий, Чек-листы; с четырьмя подпись по очереди ещё помещается.
            // «Первая неделя» ушла во вкладку «Смена» — кроме сезонника-новичка
            // до первого урока: пока это его главный план, он остаётся под рукой.
            // v65 (Доп. 378), владелец: «AI собеседование добавим в вкладку, где справочник, меню… для менеджера и
            // руководства — как раз с уменьшением появилось место». Пятой — «Собеседование» (менеджер, старший,
            // владелец: onCandidate App передаёт только им); во вкладке «Команда» оно остаётся.
            // v172 (Доп. 497): шестым (у сотрудника пятым) — «Бар», сразу за «Меню»
            // v249 (Доп. 575): состав и порядок — свои (lib/home-tools.js); нет своих — как было (defaultTools)
            if (onGlossary) tiles.push({ key:"gl", label:"Глоссарий", onClick:onGlossary, icon:(
              toolIcon("gl", Cc.gold)
            )});
            if (onDaily) tiles.push({ key:"daily", label:"Задание дня", onClick:onDaily, icon: toolIcon("daily", Cc.gold) });
            if (onMistakes) tiles.push({ key:"mistakes", label:"Ошибки", onClick:onMistakes, icon: toolIcon("mistakes", Cc.gold) });
            if (onLeaderboard) tiles.push({ key:"board", label:"Рейтинг", onClick:onLeaderboard, icon: toolIcon("board", Cc.gold) });
            // новичку до первого урока — как было: только SOS, «Первая неделя» и Справочник (ниже, visibleTiles)
            const pick = homeTools({ staff: !!isStaff, seasonal: role === "seasonal", newbie, cert: !!onCertificates });
            if (!newbie) {
              for (let i = tiles.length - 1; i >= 0; i--) if (tiles[i].key !== "sos" && !pick.includes(tiles[i].key)) tiles.splice(i, 1);
              for (const t of tiles) t.rank = t.key === "sos" ? -1 : pick.indexOf(t.key);
            }
          }
          if (!tiles.length) return null;
          // ═══ Прогрессивное раскрытие: новичку без прогресса — только самое нужное.
          //     Остальные жетоны появляются после первого пройденного урока.
          //     Менеджеров, старших и админов это не касается. ═══
          const visibleTiles = newbie ? tiles.filter(t => ["sos", "ob", "sp"].includes(t.key)) : tiles;
          // Бейджи-события: новинки меню (реальные данные); v203 — и меню команды, выученную волну не показываем
          const menuNew = menuNewV.learned ? 0 : menuNewV.n;
          return (
            /* Инструменты — жетоны в золотой оправе с люверсами.
               Неполный последний ряд центрируется. */
            <>
            {/* Полка инструментов. Набор ДИНАМИЧЕСКИЙ: новичок видит три плитки,
                остальные четыре, а завтра добавятся «Новички» и «Наставничество».
                Поэтому ширина чипа — по его слову, а полка переносит строки:
                три помещаются в ряд, шесть уходят во второй, и ничего не
                режется и не уезжает за край. SOS вынесен из полки отдельным
                кружком — он не «где посмотреть», а «что делать прямо сейчас»,
                и в общем ряду читался таким же справочником, как глоссарий. */}
            {/* Подсказка по главному экрану. Второй шаг — про ленту инструментов:
                именно её владелец опасался, что будут пропускать. */}
            {homeHint && hintsReady ? (() => {
              const steps = hintsFor(hintKey("home", isBoss));

              const last = homeStep >= steps.length - 1;
              return (
                <HintBubble a11y={a11y} text={wide && homeStep === 2 ? String(steps[homeStep] || "").replace(/^Внизу/, "Слева").replace("посередине", "внизу меню") : steps[homeStep]}
                  arrow={homeStep === 0 ? "up" : "down"}
                  anchorRef={homeStep === 0 ? refTrack : homeStep === 1 ? refTools : null}
                  anchorId={homeStep === 2 ? "sa-tabbar" : null}
                  step={homeStep + 1} total={steps.length}
                  onNext={last ? null : () => setHomeStep(v => v + 1)}
                  onClose={homeHintDone} />
              );
            })() : null}
            {(() => {
              // Порядок — как назвал владелец: Справочник, Меню, Глоссарий, Чек-листы
              const ORDER = ["sp", "ob", "menu", "bar", "gl", "cl", "hire"];   // v65: «Собеседование» — последним, перед SOS; v172: «Бар» — рядом с «Меню»
              // v249: на «Учусь» — свой порядок (rank из lib/home-tools.js); новичку — как было (ORDER)
              const tools = visibleTiles.filter(t => !t.red)
                .sort((a, b) => (newbie || a.rank == null || b.rank == null) ? (ORDER.indexOf(a.key) + 1 || 99) - (ORDER.indexOf(b.key) + 1 || 99) : a.rank - b.rank);
              // Четыре инструмента и раскрытая подпись должны помещаться рядом с SOS.
              // Замер в браузере: при кружках 40 px «Справочник» вылезал на 9 px
              // (390 px) и на 7 px (360 px). Кружки 38 / 34 px, отступы ужаты.
              // v50: в две колонки левая колонка уже экрана — 340–440 px; уже 380 она при колонке меньше 728 px
              const narrow = typeof window !== "undefined" && (window.innerWidth < 380 || (wideCols && wideColW > 0 && wideColW < 728));
              // v44 (Доп. 357): плотнее — кружки 36 / 34 px, SOS 42 / 40 px, поля капсулы 6 px
              // v65: кружок — не больше прежнего (36 / 34 px) и не меньше 28; с подписью ряд должен влезть целиком
              const n = tools.length, base = narrow ? 34 : 36;
              const { ring, labels: labelsOn } = dockFit(toolsFit.w, toolsFit.l, n, base);   // lib/dock-fit.js
              const ico = ring >= 32 ? 20 : 18;
              // v249 (Доп. 575): своих инструментов до восьми. На узком экране (320 px) восемь не помещаются и при
              // кружках 26 px: тогда ряд едет вбок пальцем, справа тень, пока не доехали до конца. Ничего не обрезано
              const slide = !labelsOn && toolsFit.w > 0 && n * (ring + 4) + Math.max(0, n - 1) * 2 > toolsFit.w + 1;
              const sos = visibleTiles.find(t => t.red);
              // Свой цвет каждому инструменту: однородный серый ряд глаз
              // пропускает, а цветной узор замечает боковым зрением.
              // Оттенки взяты те же, что у треков обучения.
              const tint = (k) => toolColor(k, a11y);   // один источник — ui/tokens.js
              return (
                // Капсула, как у «Графика смен» и «Книги отзывов» — та же
                // рецептура стекла, та же рамка, тот же отступ от края. Сначала
                // я обвёл ряд своими линиями, и они пошли от края до края, хотя
                // всё вокруг — карточки с полями; к тому же сразу под блоком
                // уже стоит разделитель приложения, и полос выходило три подряд.
                // В общей карточке ряд перестаёт быть наклейкой поверх вёрстки.
                <div ref={refTools} data-tools-capsule="" className={homeHint && hintsReady && homeStep === 1 ? "sa-pulse" : undefined}
                  style={{ display:"flex", alignItems:"center", gap:6,
                  margin:"0 14px " + F.toolsMb + "px", padding: narrow ? "6px 9px" : "6px 10px", borderRadius:999,
                  background: saInner(a11y), border:`1px solid ${saFrame(a11y, "mid")}`,
                  boxShadow: a11y
                    ? pcss("inset 0 0 22px rgba(255,255,255,0.5), 0 4px 12px rgba(120,85,25,0.18)")
                    : "inset 0 0 22px rgba(255,248,230,0.07), 0 5px 16px rgba(0,0,0,0.45)" }}>
                  {/* Прокрутка вбок: высота ряда не растёт, сколько бы инструментов
                      ни добавилось. Квадраты не сжимаются и подписи не режутся —
                      при пяти и больше лишние уезжают вбок, а не ломают вёрстку. */}
                  {/* Капсула в капсуле: кружок с иконкой сидит внутри плашки,
                      которая раздвигается и впускает слово. Подпись едет по
                      очереди раз в четыре секунды — движение видно боковым
                      зрением, и за полминуты человек узнаёт все инструменты,
                      ничего не нажимая. В «спокойном режиме» ротация стоит. */}
                  {/* overflow — страховка: если шрифт на телефоне крупнее, ряд
                      обрежется по краю, а не заедет под SOS. */}
                  <div ref={toolsRowRef} data-tools-row="" data-tools-ring={ring} data-tools-labels={labelsOn ? "on" : "off"}
                    data-tools-slide={slide ? "on" : "off"} className={slide ? "sa-tilesrow sa-hscroll" : undefined}
                    onScroll={slide ? (e) => { const el = e.currentTarget, edge = el.scrollLeft + el.clientWidth >= el.scrollWidth - 2 ? "end" : el.scrollLeft <= 2 ? "start" : "mid"; setToolsEdge((v) => (v === edge ? v : edge)); } : undefined}
                    style={{ flex:1, minWidth:0, display:"flex", alignItems:"center", gap:2,
                      overflowX: slide ? "auto" : "hidden", overflowY:"hidden",
                      ...(slide ? (() => { const m = "linear-gradient(to right, " + (toolsEdge === "start" ? "#000" : "transparent, #000 22px") + ", " + (toolsEdge === "end" ? "#000" : "#000 calc(100% - 22px), transparent") + ")"; return { WebkitMaskImage: m, maskImage: m }; })() : null) }}>
                    {tools.map((t, i) => {
                      const c = tint(t.key);
                      const on = labelsOn && tools.length ? (toolSpot % tools.length) === i : false;
                      const badge = t.key === "menu" && menuNew > 0;
                      const dot = t.key === "menu" && !badge && dayMode && (dayMode.count || 0) < 5;
                      // v159 (Доп. 484): сколько блюд сегодня в стопе — рубиновым числом; оно важнее золотой точки.
                      // Диктору — «Меню. В стопе 2 блюда»; подсказка (title) остаётся названием инструмента
                      const stop = t.key === "menu" ? stopN : 0;
                      return (
                        <div key={t.key} onClick={t.onClick} {...onActivate(t.onClick)}
                          title={t.label} aria-label={stop > 0 ? stopsLabel(stop) : undefined} data-tool-on={on ? "" : undefined}
                          style={{ display:"flex", alignItems:"center", flexShrink:0, cursor:"pointer",
                            padding:2, borderRadius:999, WebkitTapHighlightColor:"transparent",
                            background: on ? `${c}1F` : "transparent",
                            transition:"background .45s ease" }}>
                          <span data-tool-disc="" style={{ position:"relative", width:ring, height:ring, borderRadius:"50%",
                            display:"grid", placeItems:"center", flexShrink:0, "--tint": c + "55",
                            background:`${c}${on ? "33" : "24"}`, transition:"background .45s ease" }}>
                            {React.cloneElement(t.icon, { width:ico, height:ico })}
                            {stop > 0 ? <StopBadge n={stop} a11y={a11y} /> : (badge || dot) ? (
                              <span data-menu-dot={badge ? "new" : "day"} style={{ position:"absolute", top:-1, right:-1, width:8, height:8,
                                borderRadius:4, background:GOLD_SOFT,
                                border:`1.5px solid ${a11y ? "#F7F0E0" : "#1A1409"}` }} />
                            ) : null}
                          </span>
                          <span data-tool-label="" style={{ display:"inline-block", overflow:"hidden", whiteSpace:"nowrap",
                            fontSize: narrow ? 10.5 : 10.5, color:Cc.text,
                            maxWidth: on ? 96 : 0, opacity: on ? 1 : 0,
                            marginLeft: on ? 5 : 0, marginRight: on ? 5 : 0,
                            // Смена подписи — по очереди: сначала закрывается старая,
                            // потом раскрывается новая. Раньше обе шли разом, и на
                            // долю секунды ряд становился шире места (до 41 px на 360).
                            transition: on
                              ? "max-width .45s ease .3s, opacity .35s ease .35s, margin .45s ease .3s"
                              : "max-width .3s ease, opacity .2s ease, margin .3s ease" }}>{t.label}</span>
                        </div>
                      );
                    })}
                  </div>
                  {sos ? (<>
                    {/* Слово внутри круга, а не под ним. Раньше подпись стояла
                        снизу, колонка SOS оказывалась выше ряда инструментов,
                        и капсула тянулась по ней — под иконками оставался
                        пустой подбородок. Теперь обе стороны одной высоты.
                        Надпись в круге работает как знак на огнетушителе:
                        не нужно догадываться по иконке щита. */}
                    <span style={{ width:1, height:34, flexShrink:0, alignSelf:"center",
                      background: saFrame(a11y, "mid"), margin:"0 2px" }} />
                    <div data-sos-disc="" onClick={sos.onClick} {...onActivate(sos.onClick)} title="Срочная помощь"
                      style={{ flexShrink:0, width: narrow ? 40 : 42, height: narrow ? 40 : 42, borderRadius:"50%", cursor:"pointer",
                        display:"grid", placeItems:"center", alignSelf:"center",
                        WebkitTapHighlightColor:"transparent",
                        background: a11y ? "rgba(255,240,240,0.8)" : "rgba(224,120,120,0.14)",
                        border:`1.5px solid ${sosR}99`,
                        boxShadow:`0 0 0 4px ${sosR}12` }}>
                      <span style={{ fontFamily:"monospace", fontSize:11.5, fontWeight:"bold",
                        letterSpacing:0.5, color:sosR }}>SOS</span>
                    </div>
                  </>) : null}
                </div>
              );
            })()}
            {newbie && (
              <div style={{ textAlign:"center", padding:"0 24px 12px", marginTop:-4 }}>
                <span style={{ color: T.modSub.color, fontSize:11, fontStyle:"italic" }}>Остальные инструменты откроются после первого урока</span>
              </div>
            )}
            </>
          );
        })())}
        {/* v241 (Доп. 567): свой порядок — разделитель, «Треки обучения» и ряд треков — ниже всех блоков */}
        {(custom ? (kids) => <div data-home-block="tail" style={{ order: TAIL_ORDER }}>{kids}</div> : (kids) => kids)(<>
        {/* v73 (Доп. 386): разделитель — одна тонкая линия, без звёздочки ✦ посередине; высота строки прежняя */}
        <div style={{ display:"flex", alignItems:"center", height:F.divH, padding:"0 20px " + F.divPb + "px" }}>
          <div style={{ flex:1, height:"1px", background:pcss("linear-gradient(to right, transparent, #D2A85A55, transparent)") }} />
        </div>



        {!wideCols ? (
          role ? (
            <button type="button" ref={refTracks} data-tracks-title="" data-tracks-toggle={listOpen ? "open" : "closed"} aria-expanded={listOpen}
              onClick={() => { vibrate("light"); setListOpen((v) => !v); }}
              style={{ width:"100%", background:"none", border:"none", padding:"0 14px " + F.titlePb + "px", display:"flex", alignItems:"center", gap:8, cursor:"pointer", textAlign:"left", scrollMarginTop:"calc(var(--sa-top, 0px) + 12px)" }}>
              <div style={{ ...T.roleSubtitle }}>Треки обучения</div>
              <div style={{ flex:1, height:1, background:pcss("linear-gradient(to right, #D2A85A33, transparent)") }} />
              <div style={{ fontFamily:"Georgia, serif", fontSize:12.5, color: T.modSub.color, whiteSpace:"nowrap" }}>{listOpen ? "Свернуть" : "подробнее"}</div>
              <span aria-hidden style={{ color: goldText(a11y), fontSize:16, lineHeight:1, transform: listOpen ? "rotate(90deg)" : "none", transition:"transform .2s" }}>›</span>
            </button>
          ) : (
            <div ref={refTracks} data-tracks-title="" style={{ padding:"0 14px 8px", display:"flex", alignItems:"center", gap:8, scrollMarginTop:"calc(var(--sa-top, 0px) + 12px)" }}>
              <div style={{ ...T.roleSubtitle }}>Выбери свою роль</div>
            </div>
          )
        ) : null}
        {/* v61 (Доп. 374): свёрнутый список — ряд треков узлами по ширине экрана (ui/tracks-row.jsx): тап по узлу
            раскрывает карточку трека на месте ряда, остальные узлы уходят под неё; первый заход — карточка своего
            трека уже раскрыта. Фишки v60 заменены этим рядом (владелец: «не заходит»). Полный список с описаниями —
            по строке «подробнее ›». */}
        {!wideCols && role && !listOpen ? (
          <TracksRow T={T} a11y={a11y} role={role} unlocked={effectiveUnlocked} progressOf={progressOf}
            onSelect={onSelect} onPick={orbHint ? orbHintDone : null} frame={saFrame(a11y, "mid")}
            nudge={orbHint && hintsReady} />
        ) : null}
        </>)}
      </div>

      {/* v50: в две колонки заголовок треков — над правой колонкой */}
      {wideCols ? (
        <div ref={refTracks} data-home2-title="" data-tracks-title="" style={{ padding:"14px 14px 8px", display:"flex", alignItems:"center", gap:8, scrollMarginTop:"calc(var(--sa-top, 0px) + 12px)" }}>
          <div style={{ ...T.roleSubtitle }}>{role ? "Треки обучения" : "Выбери свою роль"}</div>
        </div>
      ) : null}
      {showList ? (<>
      <div style={T.roleList} className="sa-stagger" data-tracks-list="">
        {(() => {
          // Профессия = одна плитка. Ступени раскрываются на месте, без нового экрана.
          // v121 (Доп. 434): в виде «Линза» карточки ролей и профессий — карточки линзы (data-lens-card), значки — линзы с
          // оттенком роли снизу (--tint, как у кружков ряда и сертификатов), ступени — кромка (data-lens-edge), номера на нити —
          // линзы (ui/home-look.jsx, раздел v121). Вид «как сейчас» прежний.
          const listGap = (T.roleList && T.roleList.gap) || 8;
          const groupOf = {};
          TRACK_GROUPS.forEach(g => g.members.forEach(m => { groupOf[m] = g; }));

          // Ступень внутри профессии: компактная строка на нити с номером.
          // Отличается от самостоятельного трека и высотой, и формой.
          const roleProgress = (rid) => {
            const mods = countable([...(MODULES[rid] || []), ...(customByRole[rid] || [])]);
            const all = mods.flatMap(m => (m.lessons || []).filter(l => l.type !== "result"));
            if (!all.length) return 0;
            const done = all.filter(l => l.type === "quiz" ? quizDone[l.id] : completed[l.id]).length;
            return Math.round((done / all.length) * 100);
          };

          const renderStep = (r, nth) => {
            const isUnlocked = effectiveUnlocked.has(r.id);
            const pct = isUnlocked ? roleProgress(r.id) : 0;
            const cls = "sa-step" + (isUnlocked ? "" : " locked") + (pct === 100 ? " done" : "");
            const go = () => isUnlocked && onSelect(r.id);
            return (
              <div key={r.id} className={cls} data-lens-edge="" data-step-card={r.id} onClick={go} {...onActivate(go)}>
                <span className="sa-stepnum">{pct === 100 ? "✓" : nth}</span>
                <span className="sa-steptext">
                  <b style={{ color: isUnlocked ? inkOf(r.color, a11y) : T.modSub.color }}>{r.label}</b>
                  <span>{isUnlocked ? r.sublabel : "Откроется после предыдущей ступени"}</span>
                </span>
                {isUnlocked
                  ? <span className="sa-steppct">{pct}%</span>
                  : <span style={{ display: "flex", alignItems: "center" }}>{ROLE_SVG.lock("rgba(255,255,255,0.28)", 15)}</span>}
              </div>
            );
          };

          const renderRole = (r, sub) => {
            const idx = ROLES.findIndex(x => x.id === r.id);
            const isUnlocked = effectiveUnlocked.has(r.id);
            const prevRole = ROLE_ORDER[idx - 1];
            const isNextUp = !isUnlocked && (idx === 0 || effectiveUnlocked.has(prevRole));
            return (
              <div key={r.id} data-lens-card="" data-role-card={r.id}
                className={isUnlocked ? "sa-card sa-glass" : "sa-card"}
                style={{
                  ...T.roleCard,
                  background: T.roleCard.background,
                  borderColor: isUnlocked ? r.color+"44" : "rgba(255,255,255,0.06)",
                  opacity: isUnlocked ? 1 : 0.45,
                  cursor: isUnlocked ? "pointer" : "default",
                  position: "relative", overflow:"hidden",
                  ...(sub ? { marginLeft: 22, borderRadius: 18 } : null),
                }}
                onClick={() => isUnlocked && onSelect(r.id)} {...onActivate(() => isUnlocked && onSelect(r.id))}
              >
                {/* v73 (Доп. 386): без цветной полоски слева — цвет трека и так на значке и в названии */}
                <div data-lens="disc" style={{ ...T.roleIcon, background: isUnlocked ? r.color+"28" : "rgba(255,255,255,0.05)", borderRadius:"50%", boxShadow: isUnlocked ? `0 2px 8px ${r.color}44` : "none", filter: isUnlocked ? "none" : "grayscale(1)", "--tint": isUnlocked ? r.color + "55" : "transparent" }}>
                  {isUnlocked ? (ROLE_SVG[r.id] ? ROLE_SVG[r.id](r.color, 30) : r.icon) : ROLE_SVG.lock("#8A8070", 25)}
                </div>
                <div style={T.roleInfo}>
                  <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                    <div style={{ ...T.roleLabel, color: isUnlocked ? inkOf(r.color, a11y) : T.modSub.color }}>{r.label}</div>
                    {r.beta && <span style={{ ...labelStyle(13), padding:"0 7px", borderRadius:999, color: isUnlocked ? inkOf(r.color, a11y) : T.modSub.color, border:`1px solid ${isUnlocked ? r.color : T.modSub.color}66`, opacity:0.85, lineHeight:1.45 }}>бета</span>}
                  </div>
                  <div style={T.roleSublabel}>{r.sublabel}</div>
                  {isUnlocked
                    ? <div style={T.roleDesc}>{r.desc}</div>
                    : <div style={{ ...T.roleDesc, color: T.modSub.color, fontStyle:"italic" }}>
                        {isNextUp && idx > 0 ? `Пройди «${ROLES[idx-1].label}» чтобы открыть` : "Заблокировано"}
                      </div>
                  }
                </div>
                {isUnlocked
                  ? <div style={{ fontSize:21, color: r.color+"99", fontWeight:"bold" }}>›</div>
                  : <div style={{ display:"flex", alignItems:"center" }}>{ROLE_SVG.lock("rgba(255,255,255,0.28)", 17)}</div>
                }
              </div>
            );
          };

          const renderGroup = (g, members) => {
            const open = openGroup === g.id;
            const anyUnlocked = members.some(r => effectiveUnlocked.has(r.id));
            const ico = (UI_SVG[g.icon] || ROLE_SVG.manager);
            return (
              <div key={g.id} data-lens-card="" data-group-card={g.id}
                className={anyUnlocked ? "sa-card sa-glass" : "sa-card"}
                style={{
                  ...T.roleCard,
                  background: T.roleCard.background,
                  borderColor: anyUnlocked ? g.color+"44" : "rgba(255,255,255,0.06)",
                  opacity: anyUnlocked ? 1 : 0.45,
                  cursor: "pointer", position: "relative", overflow:"hidden",
                }}
                onClick={() => setOpenGroup(open ? null : g.id)} {...onActivate(() => setOpenGroup(open ? null : g.id))}
              >
                <div data-lens="disc" style={{ ...T.roleIcon, background: anyUnlocked ? g.color+"28" : "rgba(255,255,255,0.05)", borderRadius:"50%", boxShadow: anyUnlocked ? `0 2px 8px ${g.color}44` : "none", filter: anyUnlocked ? "none" : "grayscale(1)", "--tint": anyUnlocked ? g.color + "55" : "transparent" }}>
                  {ico(anyUnlocked ? g.color : "#8A8070", 30)}
                </div>
                <div style={T.roleInfo}>
                  <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                    <div style={{ ...T.roleLabel, color: anyUnlocked ? inkOf(g.color, a11y) : T.modSub.color }}>{g.label}</div>
                  </div>
                  <div style={T.roleSublabel}>{g.sublabel} · {members.length} ступени</div>
                  <div style={T.roleDesc}>{g.desc}</div>
                </div>
                <div style={{ fontSize:21, color: (anyUnlocked ? g.color : "#8A8070")+"99", fontWeight:"bold",
                  transition:"transform 0.62s cubic-bezier(0.25,0.8,0.25,1)", transform: open ? "rotate(90deg)" : "none" }}>›</div>
              </div>
            );
          };

          const out = [];
          const usedGroups = new Set();
          ROLES.forEach(r => {
            const g = groupOf[r.id];
            if (!g) { out.push(renderRole(r, false)); return; }
            if (usedGroups.has(g.id)) return;
            usedGroups.add(g.id);
            const members = g.members.map(id => ROLES.find(x => x.id === id)).filter(Boolean);
            out.push(renderGroup(g, members));
            // Контейнер есть всегда: при закрытой группе он нулевой высоты и
            // компенсирует gap списка отрицательным отступом.
            const open = openGroup === g.id;
            out.push(
              <div key={g.id + "-steps"} className={"sa-tracksub sa-branch" + (open ? " open" : "")}
                style={{ marginBottom: open ? 0 : -listGap }}>
                {members.map((m, k) => renderStep(m, k + 1))}
              </div>
            );
          });
          return out;
        })()}
      </div>

      {/* ═══ На подходе — анонсы новых треков и функций, стиль заблокированных ролей ═══
          v121: в «Линзе» карточки — линзы, значки — линзы, «скоро» — стекло */}
      <div style={{ display:"flex", alignItems:"center", gap:8, padding:"10px 14px 8px" }}>
        <div style={{ ...T.roleSubtitle }}>На подходе</div>
        <div style={{ flex:1, height:"1px", background:pcss("linear-gradient(to right, #D2A85A33, transparent)") }} />
      </div>
      <div style={{ padding:"0 16px", display:"flex", flexDirection:"column", gap:8 }}>
        {[
          { key:"kitchen", label:"Кухня", sub:"Заготовки, техника, санитария, работа на раздаче", icon:(c)=>(
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M7 9a4 4 0 0 1 1-7.5A4.5 4.5 0 0 1 12 3a4.5 4.5 0 0 1 4-1.5A4 4 0 0 1 17 9v9H7V9z"/><path d="M7 15h10"/><path d="M7 18v3h10v-3"/></svg>
          )},
          { key:"audio", label:"Аудио-уроки", sub:"Слушай по дороге на смену", icon:(c)=>(
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 14v-2a8 8 0 0 1 16 0v2"/><path d="M4 14h2a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H4v-6z"/><path d="M20 14h-2a1 1 0 0 0-1 1v4a1 1 0 0 0 1 1h2v-6z"/></svg>
          )},
        ].map(s => {
          // Механизм «НОВОЕ» спит: когда следующий трек (например, Кухня) станет
          // рабочим, поставь сюда его key — плитка станет кликабельной с бейджем
          // НОВОЕ, как в своё время запускался «Бар». Сейчас все анонсы — «СКОРО».
          const active = false;
          return (
          <div key={s.key} data-lens-card="" data-soon-card={s.key}
            onClick={active ? () => onSelect(s.key) : undefined}
            {...(active ? onActivate(() => onSelect(s.key)) : {})}
            style={{
            display:"flex", alignItems:"center", gap:12, padding:"11px 13px",
            borderRadius:14, opacity: active ? 1 : 0.5, position:"relative", overflow:"hidden",
            cursor: active ? "pointer" : "default",
            background: T.roleCard?.background, border: active ? pcss("1px solid rgba(212,168,90,0.35)") : "1px solid rgba(255,255,255,0.06)",
          }}>
            <div data-lens="disc" style={{ width:38, height:38, borderRadius:"50%", flexShrink:0, display:"flex", alignItems:"center", justifyContent:"center", background: a11y ? pcolor("rgba(120,90,30,0.08)") : "rgba(255,255,255,0.05)", filter: active ? "none" : "grayscale(0.6)" }}>
              {s.icon(active ? (a11y ? pcolor("#7A5D2A") : pcolor("#D2A85A")) : (a11y ? pcolor("#7A5D2A") : "#8A8070"))}
            </div>
            <div style={{ flex:1, minWidth:0 }}>
              <div style={{ color: T.modSub.color, fontSize:14, fontWeight:"bold" }}>{s.label}</div>
              <div style={{ color: T.modSub.color, fontSize:11, fontStyle:"italic", marginTop:2, opacity:0.85 }}>{s.sub}</div>
            </div>
            {active ? (
              <div data-lens-tag="" data-soon-tag="" style={{ flexShrink:0, ...labelStyle(13), color: a11y ? pcolor("#7A5D2A") : pcolor("#D2A85A"), border:`1px solid ${a11y ? pcolor("rgba(139,106,48,0.5)") : pcolor("rgba(212,168,90,0.55)")}`, borderRadius:9, padding:"2px 9px" }}>новое</div>
            ) : (
              <div data-lens-tag="" data-soon-tag="" style={{ flexShrink:0, ...labelStyle(13), color: a11y ? pcolor("#7A5D2A") : GOLD_SOFT, border:`1px solid ${a11y ? pcolor("rgba(139,106,48,0.4)") : pcolor("rgba(212,168,90,0.4)")}`, borderRadius:9, padding:"2px 9px", transform:"rotate(-4deg)" }}>скоро</div>
            )}
          </div>
          );
        })}
      </div>

      {quote}
      </>) : (
        // v59.1: свёрнутый список — строка-девиз остаётся внизу, экран не обрывается на пустом месте
        quote
      )}

      <div style={{ padding:"0 14px " + FT.tailPb + "px", display:"flex", flexDirection:"column", gap:8 }}>

      </div>
    </div>
  );
}
