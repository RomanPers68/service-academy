// ui/menu-trainer.jsx
// Этап 2 — меню-тренажёр. Три режима:
//   1) Флеш-карточки — вспомни состав и аллергены, переверни, оцени себя
//   2) Викторина — авто-вопросы по аллергенам, составу и сочетаниям
//   3) «Опиши за 60 секунд» — расскажи о блюде вслух, сравни с эталоном
// Плюс редактор блюд для менеджеров (localStorage: sa_menu_custom).

import { tsize } from "../lib/textsize.js";   // v237 (Доп. 563): размер текста — отдельно от темы (lib/textsize.js)
import { pcolor, pcss } from "../lib/palette.js";   // v236 (Доп. 562): цвета в палитре сотрудника (lib/palette.js)
import React from "react";
import { useGoToday } from "../lib/use-go-today";   // v141
import { hintsFor, hintKey } from "../data/hints";
import { useHintOnce, HintBubble } from "./widgets";
import { rememberSharedMenu } from "../lib/reference-context";
import { mergeStops } from "../lib/menu-dishes";   // v93: стоп из чата смены
import { CAT_ORDER, normCat, groupByCat, dishMatches, suggestAllergens } from "../lib/menu-sections";
import { buildMenuQuiz } from "../lib/menu-quiz";
import { MenuDeck, AllergenSprint } from "./menu-deck";
import { wineRecords } from "../lib/wine";                     // v123: вход в тренировку винной карты
import { trainable as trainableWines } from "../lib/wine-train";
import { MenuPrint } from "./menu-print";
import { TeamMenuKnow } from "./menu-team-know";   // v193 (Доп. 518): «Как команда знает меню»
import { MenuCheck } from "./menu-check";   // v247 (Доп. 573): проверка по меню — шеф и су-шеф спрашивают зал
import { canEditMenu, isKitchen } from "../lib/kitchen.js";   // v247: меню правит и кухня
import { isBarcard, modeOfDay, dailyCount, dailyStreak, allergenLabel } from "../lib/deck-extras";
import { nutritionOf, nutritionLine, dishNutrition } from "../lib/nutrition";
import { pickNutrition, loadNutrition } from "../lib/nutrition-sync";   // v211: ведомость КБЖУ заведения — с сервера
import { RESTAURANT_MENUS, ALLERGENS_LIST } from "../data/menu";
import { useOrg, loadOrg } from "../lib/org";   // v198 (Доп. 523): заведения — из общего списка (этап 61), а не из кода
import { menuVenues } from "../lib/org-model";
import { SkelCards } from "./skeleton";   // v55 (Доп. 368): силуэты вместо «Загрузка…»
import { onActivate, shuffleArray, vibrate, readPhoto } from "../lib/utils";
import { SEARCH_ATTRS } from "../lib/search-field";   // v173 (Доп. 498): строка поиска без автозамены, клавиша «Найти»
import { rpc, rpcSync, saToken, rpcMissing, SUPABASE_URL, SUPABASE_KEY, sbIn, fnFetch, fnFetchUrl } from "../lib/supabase";   // v223: sbIn — ссылки фото через сайт
import { GAME_SVG, UI_SVG, BUILD_SVG } from "./icons";
import { Sign } from "./signs";   // v75 (Доп. 388): свои значки вместо эмодзи
import { TimerBar, LiquidSegment } from "./widgets";
import { useWide, useColumn } from "./viewport";   // v52 (Доп. 365): тренировки меню — плитками в две колонки на широком экране
// v73 (Доп. 386): подписи — курсивом обычными буквами (было: моноширинный капс); у T.secTitle / T.quizProgress
// шрифт перекрыт здесь же. Цветные полоски слева у карточек убраны: статус виден в тексте, рамке и значке.
import { labelStyle } from "./tokens";
// v80 (Доп. 393): голос шефа и сомелье к блюду и «как произносить»
import { VoicePill, VoiceRecorder, VoicesList } from "./voice-note";
import { SayLine, PronounceScreen } from "./pronounce";
import { VOICE_KINDS, dishVoices, clipTime, sweepVoices } from "../lib/voice-note";
import { MENU_PDF_MAX, MENU_PDF_BIG, MENU_NO_DETAIL, runMenuImport, makeMenuPost, MENU_FILE_ACCEPT, MENU_TEXT_MAX, MENU_FILE_HINT, MENU_FILE_WHY, menuFileKind } from "../lib/menu-import";   // v204 (Доп. 530): импорт PDF по частям; v206: через Supabase
import { docxText, docErr } from "../lib/docx-text";   // v208 (Доп. 534): меню из Word — текст прямо на телефоне
import { traceUse } from "../lib/tip-avail";   // v149 (Доп. 473): след для советов в уроках
import { stressText, hasStress } from "../lib/pronounce";
import { descPrompt, descParse } from "../lib/dish-desc";   // v153 (Доп. 477): пять вариантов «вкусного описания»
import { siteOf, oneSite, openOut, webPost } from "../lib/ai-web";   // v153: «Идеи из интернета» — ссылки; v155: запасной путь
import { bsurf } from "../lib/backdrop.js";   // v250 (Доп. 576): плотный тёплый фон — под графит и чёрный

const CUSTOM_KEY = "sa_menu_custom";     // { [restaurant]: Dish[] }
const HIDE_SAMPLES_KEY = "sa_menu_hide_samples"; // { [restaurant]: true|false } (нет ключа — авто: скрыты, если есть меню команды)
const HIDDEN_IDS_KEY = "sa_menu_hidden_samples";   // Доп. 154: { [restaurant]: [id примера, …] } — удалённые поштучно
const DELETED_KEY = "sa_menu_deleted";             // Доп. 154: { [restaurant]: [id серверного блюда, …] } — до публикации
const loadJson = (k) => { try { return JSON.parse(localStorage.getItem(k) || "{}"); } catch (e) { return {}; } };
const saveJson = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

const loadCustom = () => { try { return JSON.parse(localStorage.getItem(CUSTOM_KEY) || "{}"); } catch (e) { return {}; } };
// Доп. 174: память телефона (~5 МБ) переполняется фото-текстом. Раньше setItem падал молча —
// блюдо жило до перезахода и исчезало. Теперь: не влезло → сохраняем без локальных фото
// (ссылки на облако остаются) и поднимаем флаг, который редактор показывает словами.
const isDataImg = (v) => typeof v === "string" && v.startsWith("data:");
const stripLocalPhotos = (obj) => { const out = {}; for (const r of Object.keys(obj || {})) out[r] = (obj[r] || []).map(d => isDataImg(d.img) ? { ...d, img: "", imgLostLocal: true } : d); return out; };
export const storageState = { full: false, listeners: new Set() };
const setStorageFull = (v) => { if (storageState.full !== v) { storageState.full = v; storageState.listeners.forEach(f => { try { f(v); } catch (e) {} }); } };
const saveCustom = (obj) => {
  try { localStorage.setItem(CUSTOM_KEY, JSON.stringify(obj)); setStorageFull(false); return true; }
  catch (e) {
    try { localStorage.setItem(CUSTOM_KEY, JSON.stringify(stripLocalPhotos(obj))); } catch (e2) {}
    setStorageFull(true); return false;
  }
};
// v97 (Доп. 410): стоп из редактора меню — карточкой в чат команды «Стоп: …», «Вернуть» отмечает «Снова в меню»
// (chat_stop_note, этап 38, после публикации меню). Нет этапа 38 — больше не спрашиваем до перезапуска.
const stopNote = { off: false };
const stopToChat = (dishId, on) => {
  if (stopNote.off || !saToken()) return Promise.resolve(null);
  return rpc("chat_stop_note", { p_token: saToken(), p_dish: String(dishId), p_on: !!on })
    .then((r) => { if (rpcMissing(r)) stopNote.off = true; return r; }).catch(() => null);
};
const loadHide = () => { try { return JSON.parse(localStorage.getItem(HIDE_SAMPLES_KEY) || "{}"); } catch (e) { return {}; } };
const saveHide = (obj) => { try { localStorage.setItem(HIDE_SAMPLES_KEY, JSON.stringify(obj)); } catch (e) {} };

// Фирменная «стеклянная» плашка — те же токены, что у карточек уроков (обе темы)
const glass = (T) => ({
  background: T.lessGlass?.bg || "rgba(255,250,238,0.05)",
  border: T.lessGlass?.border || pcss("1px solid rgba(150,112,42,0.38)"),
  borderTop: T.lessGlass?.borderTop || pcss("1px solid rgba(215,170,68,0.46)"),
  boxShadow: T.lessGlass?.shadow || pcss("0 6px 22px rgba(0,0,0,0.50), 0 2px 0 rgba(200,160,60,0.18) inset, 0 -2px 4px rgba(0,0,0,0.38) inset"),
  backdropFilter: T.lessGlass?.blur || "none",
  WebkitBackdropFilter: T.lessGlass?.blur || "none",
  borderRadius: 18,
});

// Фото блюда в карточках
const DishPhoto = ({ src, h = 170 }) => src ? (
  <img src={src} alt="" loading="lazy" decoding="async"
    style={{ width: "calc(100% + 36px)", margin: "-22px -18px 14px", height: h, objectFit: "cover", borderRadius: "17px 17px 0 0", display: "block" }} />
) : null;

// Сжатие фото с телефона перед сохранением (localStorage не резиновый)
// readPhoto — общий, в lib/utils (Доп. 242)

export function MenuTrainerScreen({ T, a11y, profile, onBack, startDishId, startMode, onOpenCocktail, role, accent, onShareChat = null, onWines = null }) {
  const uk = profile ? `_${profile.name}_${profile.surname || ""}` : "";
  // Цвет приходит от кнопки, которой сюда вошли, — как у SOS. Без него
  // остаётся прежний золотой, чтобы прочие входы не поменяли вид.
  const gold = accent || (a11y ? pcolor("#7A5D2A") : pcolor("#C8A96E"));
  // Роль берётся из профиля: редактор меню доступен только руководству,
  // и подсказка про публикацию сотруднику не нужна.
  const mBoss = canEditMenu(profile);   // v247 (Доп. 573): подсказки «с редактором» — и кухне
  const [mHint, mHintDone] = useHintOnce(hintKey("menu", mBoss));
  const [mStep, setMStep] = React.useState(0);
  const mSteps = hintsFor(hintKey("menu", mBoss));
  const green = "#5DBB8A";
  const greenInk = a11y ? "#2A6B45" : green;   // v150 (Доп. 474): зелёные числа на светлом — темнее (GREEN_DARK; было ≈1,8 контраста)
  const red = "#E07878";
  const textColor = a11y ? "#2e211a" : "#F5EFE2";
  // v247 (Доп. 573): меню и стоп-лист правит и кухня — шеф, су-шеф (на сервере: этап 84, _sa_menu_lead)
  const canEdit = canEditMenu(profile);
  const kitchen = isKitchen(profile);
  const [checkDish, setCheckDish] = React.useState(null);   // v247: «Спросить» по блюду из колоды

  // v198 (Доп. 523): вкладки — видимые заведения из списка владельца и своё (даже скрытое: меню своего ресторана нужно);
  // добавили заведение — вкладка появляется сразу. Одно заведение — сразу его меню.
  const org = useOrg();
  React.useEffect(() => { loadOrg(); }, []);
  // v199 (Доп. 524): у сотрудника и менеджера — только меню своего заведения; все заведения — у сети
  const venues = menuVenues(org, profile);
  const [restaurant, setRestaurant] = React.useState(() => {
    const v = menuVenues(org, profile);
    return v.includes(profile?.restaurant) ? profile.restaurant : v.length === 1 ? v[0] : null;
  });
  const [mode, setMode] = React.useState(null); // null | "cards" | "quiz" | "60sec" | "edit" | "team"
  // v52: широкий экран — список тренировок плитками в две колонки (колонка до 900 px); сами тренировки — прежней колонкой
  const wide = useWide();
  useColumn(wide && !mode ? 900 : 0);
  const [custom, setCustom] = React.useState(loadCustom);
  const [hideSamples, setHideSamples] = React.useState(loadHide);
  const [hiddenIds, setHiddenIds] = React.useState(() => loadJson(HIDDEN_IDS_KEY)); // Доп. 154
  const [deleted, setDeleted] = React.useState(() => loadJson(DELETED_KEY));        // Доп. 154

  // ── Этап 4: общее меню ресторана с сервера (публикует менеджер) ────────────
  // Если RPC menu_get ещё не создан (supabase/supabase-stage4.sql) — тихо работаем как раньше, только локально.
  // Доп. 171: офлайн-первый порядок — сначала последняя сохранённая версия меню команды
  // (кэш sa_menu_shared), потом обновление с сервера, когда есть связь.
  const cachedShared = (r) => { try { const all = JSON.parse(localStorage.getItem("sa_menu_shared") || "{}"); return Array.isArray(all[r]) ? all[r] : []; } catch (e) { return []; } };
  const [shared, setShared] = React.useState(() => cachedShared(restaurant));
  const [shareErr, setShareErr] = React.useState(null); // текст ошибки загрузки меню команды
  const [shareStale, setShareStale] = React.useState(false); // показываем сохранённую версию, сервер недоступен
  const [focusNew, setFocusNew] = React.useState(false);
  const [, setNutTick] = React.useState(0);   // v211: пришла ведомость КБЖУ — перерисовать
  React.useEffect(() => {
    if (!restaurant) return;
    let alive = true;
    setShareErr(null); setShareStale(false);
    const cached = cachedShared(restaurant);
    setShared(cached);
    // v211 (Доп. 537): ведомость КБЖУ этого заведения — сразу из копии, свежая с сервера (этап 67)
    pickNutrition(restaurant); setNutTick((t) => t + 1);
    loadNutrition(restaurant).then((ok) => { if (alive && ok) setNutTick((t) => t + 1); });
    rpc("menu_get", { p_restaurant: restaurant }).then(res => {
      if (!alive) return;
      const arr = typeof res === "string" ? JSON.parse(res) : res;
      if (Array.isArray(arr)) { setShared(arr); rememberSharedMenu(restaurant, arr); } // кэш для ассистента (Доп. 129) и для офлайна (Доп. 171)
      else { if (cached.length) setShareStale(true); else setShareErr(String((res && (res.message || res.error)) || "неожиданный ответ сервера").slice(0, 140)); }
    }).catch(() => { if (!alive) return; if (cached.length) setShareStale(true); else setShareErr("нет связи с сервером"); });
    return () => { alive = false; };
  }, [restaurant]);

  // Доп. 170: deep-link из ответа Наставника — открыть Колоду меню сразу на блюде
  const [deckStart, setDeckStart] = React.useState(null);
  const [editStart, setEditStart] = React.useState(null);  // Доп. 274: открыть редактор на блюде
  const [showNoNut, setShowNoNut] = React.useState(false);
  const startedRef = React.useRef(null);
  const dishes = React.useMemo(() => {
    if (!restaurant) return [];
    const ownAll = custom[restaurant] || [];
    const ownIds = new Set(ownAll.map(d => d.id));
    const own = ownAll.filter(d => !d.archived); // Доп. 167: архив в тренажёре не показываем
    const del = new Set(deleted[restaurant] || []);
    const team = shared.filter(d => d && d.id && d.name && !isBarcard(d) && d.kind !== "cocktail" && d.kind !== "wine" && d.kind !== "spirit" && !ownIds.has(d.id) && !del.has(d.id) && !d.archived); // своя правка важнее серверной; удалённое — до публикации не показываем
    // Доп. 154: примеры-заготовки видны, пока нет меню команды (или если включены вручную);
    // отредактированный пример живёт в «своих», удалённый — в скрытых.
    const hs = hideSamples[restaurant];
    const showSamples = hs === false ? true : hs === true ? false : shared.length === 0;
    const hid = new Set(hiddenIds[restaurant] || []);
    const samples = showSamples ? (RESTAURANT_MENUS[restaurant] || []).filter(d => !ownIds.has(d.id) && !hid.has(d.id)) : [];
    return [...own, ...team, ...samples];
  }, [restaurant, custom, shared, hideSamples, hiddenIds, deleted]);
  const modeStartedRef = React.useRef(null);
  // v93 (Доп. 406): стоп из чата смены (на сервере новее своей копии) — в свои блюда, иначе публикация его сотрёт
  React.useEffect(() => {
    if (!restaurant || !shared.length) return;
    const own = custom[restaurant] || [], nx = mergeStops(own, shared);
    if (nx !== own) { const next = { ...custom, [restaurant]: nx }; setCustom(next); saveCustom(next); }
  }, [restaurant, shared]);   // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { // Доп. 210: режим дня с главной
    if (!startMode || modeStartedRef.current === startMode) return; modeStartedRef.current = startMode;
    if (startMode === "allergens") setMode("sprint"); else if (startMode === "reverse-menu" || startMode === "know-menu") { setFocusNew(false); setMode("cards"); }
    else if (["60sec", "voices", "say", "quiz"].includes(startMode)) setMode(startMode);   // v148 (Доп. 472): совет в уроке открывает тренажёр сразу
    else if ((startMode === "know" || startMode === "check") && canEdit) setMode(startMode);   // v247 (Доп. 573): с главной кухни
    else if (startMode === "cards" || startMode === "print" || (startMode === "edit" && canEdit)) { setFocusNew(false); setMode(startMode); }   // v149 (Доп. 473): «Пищевая ценность», «Меню для печати», редактор
  }, [startMode]);
  React.useEffect(() => {
    if (!startDishId || startedRef.current === startDishId) return;
    if (dishes.some(d => String(d.id) === String(startDishId))) { startedRef.current = startDishId; setDeckStart(startDishId); setFocusNew(false); setMode("cards"); }
  }, [startDishId, dishes]);

  // Новые позиции: помечены isNew и добавлены за последние 30 дней
  const newDishes = React.useMemo(() =>
    dishes.filter(d => d.isNew && d.addedAt && Date.now() - d.addedAt < 30 * 864e5), [dishes]);
  const wave = React.useMemo(() =>
    String(newDishes.reduce((m, d) => Math.max(m, d.addedAt || 0), 0)), [newDishes]);
  const [learnedWave, setLearnedWave] = React.useState(() => { try { return localStorage.getItem("sa_menu_learned_" + (restaurant || "")) || ""; } catch (e) { return ""; } });
  React.useEffect(() => { try { setLearnedWave(localStorage.getItem("sa_menu_learned_" + (restaurant || "")) || ""); } catch (e) {} }, [restaurant]);
  const learned = wave !== "0" && learnedWave === wave;

  const startNew = () => {
    setFocusNew(true); setMode("cards");
    if (saToken()) rpcSync("menu_progress_set", { p_token: saToken(), p_restaurant: restaurant, p_wave: wave, p_status: "opened", p_score: null });
  };
  const markLearned = () => {
    try { localStorage.setItem("sa_menu_learned_" + restaurant, wave); } catch (e) {}
    setLearnedWave(wave);
    if (saToken()) rpcSync("menu_progress_set", { p_token: saToken(), p_restaurant: restaurant, p_wave: wave, p_status: "passed", p_score: null });
    vibrate("light"); setMode(null); setFocusNew(false);
  };

  const Head = (title) => (
    <div style={T.lessHead}>
      <button className="sa-hit" style={T.backBtn2} data-lens="back" aria-label="Вернуться" onClick={() => { if (mode) { setMode(null); setFocusNew(false); setDeckStart(null); } else if (restaurant && !profile?.restaurant && venues.length > 1) setRestaurant(null); else onBack(); }}>‹</button>
      <div style={T.lessHeadTitle}>{title}</div>
    </div>
  );

  // ── Выбор ресторана ────────────────────────────────────────────────────────
  if (!restaurant) return (
    <div style={T.screen} className="sa-screen">
      {Head("Меню ресторана")}
      <div style={{ ...T.secTitle, ...labelStyle(tsize(13, 15)) }}>Выбери ресторан</div>
      <div style={{ padding: "0 14px" }}>
        {venues.map(r => (
          <div key={r} className="sa-card" data-lens-card="" style={{ ...T.modCard, margin: "0 0 10px" }} onClick={() => setRestaurant(r)} {...onActivate(() => setRestaurant(r))}>
            <div style={{ ...T.modTitle, flex: 1 }}>{r}</div>
            <div style={T.modArrow}>›</div>
          </div>
        ))}
      </div>
    </div>
  );

  // ── Режимы тренировки ──────────────────────────────────────────────────────
  // Доп. 189: «Меню по разделам» слилось с Колодой — список живёт в ней за иконкой указателя
  if (mode === "print") return <MenuPrint T={T} a11y={a11y} dishes={dishes} restaurant={restaurant} onBack={() => setMode(null)} />;   // Доп. 261
  if (mode === "sprint") return <AllergenSprint T={T} a11y={a11y} gold={gold} green={green} red={red} dishes={dishes} restaurant={restaurant} uk={uk} Head={Head} DishPhoto={DishPhoto} glass={glass} onExit={() => setMode(null)} />;
  if (mode === "cards") return <MenuDeck T={T} a11y={a11y} gold={gold} green={green} red={red} dishes={focusNew ? newDishes : dishes} restaurant={restaurant} Head={Head} startId={deckStart} uk={uk} onOpenCocktail={onOpenCocktail} onShareChat={onShareChat} initialMode={startMode === "reverse-menu" ? "reverse" : startMode === "know-menu" ? "quiz" : undefined}   /* Доп. 282: только если пришли с карточки режима дня */
    DishPhoto={DishPhoto} DishBack={DishBack} glass={glass} onLearned={focusNew && !learned ? markLearned : null}
    onAsk={kitchen ? (d) => { setCheckDish(d.id); setMode("check"); } : null} />; // Доп. 161: механика Колоды бармена; v247: «Спросить» у кухни
  if (mode === "quiz") return <MenuQuiz T={T} gold={gold} green={green} red={red} dishes={dishes} Head={Head} restaurant={restaurant} />;
  if (mode === "60sec") return <Describe60 T={T} gold={gold} green={green} dishes={dishes} Head={Head} restaurant={restaurant} a11y={a11y} />;
  if (mode === "team") return <TeamProgress T={T} gold={gold} green={green} Head={Head} restaurant={restaurant} />;
  // v247: проверка по меню; из колоды («Спросить») — сразу по блюду, назад — к тому же блюду в колоде
  if (mode === "check") return <MenuCheck T={T} a11y={a11y} gold={gold} green={green} red={red} Head={Head} dishes={dishes} startDish={checkDish}
    onExit={() => { if (checkDish != null) { setDeckStart(checkDish); setCheckDish(null); setMode("cards"); } else setMode(null); }} />;
  if (mode === "know") return <TeamMenuKnow T={T} a11y={a11y} gold={gold} green={green} Head={Head} restaurant={restaurant} dishes={dishes} own={restaurant === profile?.restaurant} admin={!!profile?.is_admin} />;   // v193
  if (mode === "say") return <PronounceScreen T={T} a11y={a11y} gold={gold} dishes={dishes} Head={Head} glass={glass} />;   // v80
  if (mode === "voices") return <VoicesList T={T} a11y={a11y} gold={gold} dishes={dishes} Head={Head} glass={glass} />;      // v80
  if (mode === "edit") return (
    <MenuEditor startEditId={editStart} T={T} gold={gold} red={red} green={green} textColor={textColor} a11y={a11y} Head={Head} restaurant={restaurant}
      custom={custom} setCustom={(v) => { setCustom(v); saveCustom(v); }}
      shared={shared} onPublished={(d) => setShared(d)}
      hideSamples={hideSamples} setHideSamples={(v) => { setHideSamples(v); saveHide(v); }}
      hiddenIds={hiddenIds} setHiddenIds={(v) => { setHiddenIds(v); saveJson(HIDDEN_IDS_KEY, v); }}
      deleted={deleted} setDeleted={(v) => { setDeleted(v); saveJson(DELETED_KEY, v); }} />
  );

  // ── Главная тренажёра ──────────────────────────────────────────────────────
  // Доп. 218: режим дня — не отдельная карточка, а пометка на нужном пункте списка (без дублей)
  const md = modeOfDay(new Date(), role); const dayKey = md && md.go === "menu" ? (md.key === "allergens" ? "sprint" : "cards") : null;
  const dayCount = Math.min(5, dailyCount(uk)); const dayDone = dayCount >= 5; const dayStreak = dailyStreak(uk);
  const voiceCount = (() => { let n = 0, sec = 0; for (const d of dishes) for (const v of dishVoices(d)) { n++; sec += Number(v.sec) || 0; } return n ? { n, sec } : null; })();   // v80
  const modes = [
    { key: "cards", icon: (c) => GAME_SVG.cards(c, 20), title: "Колода меню", sub: "Карточки с поиском и разделами, режимы «Знаю?» и «Наоборот»" },
    { key: "sprint", icon: (c) => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/></svg>, title: "Аллергены на скорость", sub: "30 секунд, свайп «есть / нет», рекорд" },
    { key: "quiz", icon: (c) => UI_SVG.quiz(c, 20), title: "Викторина по меню", sub: "Главные ингредиенты и аллергены, без подвохов" },
    { key: "60sec", icon: (c) => GAME_SVG.clock(c, 20), title: "Опиши за 60 секунд", sub: "Расскажи о блюде вслух, сравни с эталоном" },
    // v80 (Доп. 393): голоса шефа и сомелье (если записаны) и словарь произношения
    ...(voiceCount ? [{ key: "voices", icon: (c) => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>,
      title: "Голоса шефа и сомелье", sub: `${voiceCount.n} ${voiceCount.n % 10 === 1 && voiceCount.n % 100 !== 11 ? "запись" : voiceCount.n % 10 >= 2 && voiceCount.n % 10 <= 4 && (voiceCount.n % 100 < 10 || voiceCount.n % 100 >= 20) ? "записи" : "записей"} · ${clipTime(voiceCount.sec)}: как шеф рассказывает о блюдах и что советует сомелье`, any: true }] : []),
    { key: "say", icon: (c) => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>,
      title: "Как произносить", sub: "Вино, кухня, бар: ударение, звучание в оригинале, повторить за голосом", any: true },
  ];
  const iconBox = { width: 38, height: 38, borderRadius: 12, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", background: a11y ? pcolor("rgba(200,150,50,0.14)") : pcolor("rgba(200,169,110,0.13)"), marginRight: 4 };
  return (
    <div style={T.screen} className="sa-screen">
      {/* v58 (Доп. 371): заголовок «Меню» — название ресторана и так в выбранной вкладке ниже (было дважды подряд) */}
      {Head("Меню")}
      {mHint && mSteps.length ? (
        <HintBubble a11y={a11y} text={mSteps[mStep]} arrow="up"
          step={mStep + 1} total={mSteps.length}
          onNext={mStep >= mSteps.length - 1 ? null : () => setMStep(v => v + 1)}
          onClose={mHintDone} />
      ) : null}
      {/* Быстрая смена ресторана — «линза» скользит по чипсам; v198: заведения из списка, одно — без вкладок */}
      {venues.length > 1 || !venues.includes(restaurant) ? (
      <div style={{ padding: "10px 14px 0" }}>
        <LiquidSegment a11y={a11y} equal={false} scroll accent={gold} muted={T.modSub.color}
          itemStyle={{ fontSize: 12.5, padding: "7px 12px" }}
          items={(venues.includes(restaurant) ? venues : [restaurant, ...venues]).map(r => ({ id: r, label: r }))}
          activeId={restaurant}
          onSelect={(r) => { vibrate("light"); setRestaurant(r); setFocusNew(false); }} />
      </div>
      ) : null}
      <div style={{ padding: "8px 18px 0", color: T.modSub.color, fontSize: 12.5, lineHeight: 1.5 }}>
        {/* v224 (Доп. 550): служебная строка (сколько блюд, откуда, номер сборки, пищевая ценность) — только тем, кто правит
            меню. Официанту она ни о чём не говорит: владелец увидел её на снимке экрана сотрудника. */}
        {canEdit ? <span data-menu-service="">Блюд в базе: <b style={{ color: gold }}>{dishes.length}</b>{shared.length > 0 ? <> · с сервера команды: <b style={{ color: greenInk }}>{shared.length}</b></> : null} · ты можешь редактировать меню <span style={{ opacity: 0.55, fontSize: 11 }}>· сборка v258</span></span> : null}
        {/* Доп. 274: видно, у каких блюд ИМЕННО ВАШЕГО меню нет пищевой ценности */}
        {canEdit && dishes.length > 0 && (() => {
          const miss = dishes.filter(d => !dishNutrition(d));
          const have = dishes.length - miss.length;
          return (
            <div style={{ marginTop: 4 }}>
              <span style={{ fontSize: 12.5 }}>Пищевая ценность: <b style={{ color: miss.length ? gold : greenInk }}>{have}</b> из {dishes.length}</span>
              {miss.length > 0 && canEdit && <span onClick={() => setShowNoNut(v => !v)} {...onActivate(() => setShowNoNut(v => !v))} style={{ color: gold, cursor: "pointer", fontSize: 12.5, marginLeft: 8 }}>{showNoNut ? "скрыть" : `у ${miss.length} нет, дописать`}</span>}
              {showNoNut && miss.length > 0 && (
                <div className="sa-fadein" style={{ marginTop: 8, display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {miss.map(d => (
                    <span key={d.id} onClick={() => { setEditStart(d.id); setMode("edit"); vibrate("light"); }} {...onActivate(() => { setEditStart(d.id); setMode("edit"); })}
                      style={{ padding: "5px 10px", borderRadius: 999, fontSize: 11, cursor: "pointer", border: `1px solid ${gold}55`, color: textColor }}>{d.name} ›</span>
                  ))}
                </div>
              )}
            </div>
          );
        })()}
        {/* v159 (Доп. 484): что сегодня в стопе — сразу под шапкой. Число на значке «Меню» на главной ведёт сюда:
            раньше «сегодня нет» было видно только лентой на карточке блюда, и чтобы узнать, каких блюд нет, колоду
            приходилось листать. Нажатие на блюдо открывает колоду на нём. */}
        {(() => {
          const st = dishes.filter(d => d && d.stop);
          if (!st.length) return null;
          const show = st.slice(0, 8), more = st.length - show.length;
          const openAt = (d) => { setDeckStart(String(d.id)); setFocusNew(false); setMode("cards"); vibrate("light"); };
          return (
            <div data-menu-stops={st.length} style={{ marginTop: 7, display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6 }}>
              <span style={{ color: a11y ? "#A33A2A" : red, fontSize: 12.5 }}>Сегодня нет:</span>
              {show.map(d => (
                <span key={d.id} data-menu-stop={d.id} onClick={() => openAt(d)} {...onActivate(() => openAt(d))}
                  style={{ padding: "5px 10px", borderRadius: 999, fontSize: 11, cursor: "pointer", border: `1px solid ${a11y ? "#A33A2A66" : red + "66"}`, color: textColor }}>{d.name} ›</span>
              ))}
              {more > 0 ? <span style={{ fontSize: 11.5 }}>и ещё {more}</span> : null}
            </div>
          );
        })()}
        {shareErr && <div style={{ color: red, fontSize: 12.5, marginTop: 4 }}><Sign n="alert" s={14} style={{ marginRight: 5, verticalAlign: "-2px" }} />Меню команды не загрузилось: {shareErr}</div>}
        {shareStale && <div style={{ color: T.modSub.color, fontSize: 12.5, marginTop: 4 }}>Нет связи. Показываю меню, сохранённое при прошлом открытии. Обновится, когда появится сеть.</div>}
      </div>

      <div style={{ ...T.secTitle, ...labelStyle(tsize(13, 15)) }}>Тренировка</div>
      <div className="sa-g2" style={{ padding: "0 14px" }}>
        {newDishes.length > 0 && (
          <div className="sa-card" data-span="" data-lens-card={learned ? "ok" : "hi"} style={{ ...T.modCard, margin: "0 0 12px", border: `1px solid ${learned ? green : gold}${learned ? "77" : "AA"}` }}
            onClick={startNew} {...onActivate(startNew)}>
            <div style={{ ...iconBox, background: learned ? "rgba(93,187,138,0.14)" : iconBox.background }}>{learned ? UI_SVG.checkCircle(green, 20) : GAME_SVG.cards(gold, 20)}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ ...T.modTitle, display: "flex", alignItems: "center", gap: 8 }}>Новые позиции{!learned && <span style={{ ...labelStyle(13), color: "#1A1008", background: gold, borderRadius: 6, padding: "1px 6px" }}>новое</span>}</div>
              <div style={{ ...T.modSub, whiteSpace: "normal" }}>{learned ? `Выучено ✓ · блюд: ${newDishes.length}. Можно повторить` : `Блюд: ${newDishes.length}. Выучи к смене`}</div>
            </div>
            <div style={T.modArrow}>›</div>
          </div>
        )}
        {/* Доп. 282: колода всегда открывается обычной — «Наоборот» включают руками */}
        {modes.map(m => { const isDay = dayKey === m.key; const live = dishes.length || m.any; const open = () => { if (!live) return; if (isDay && m.key === "cards") setFocusNew(false); if (m.key === "cards") setDeckStart(null); setMode(m.key); }; return (
          <div key={m.key} data-menu-mode={m.key} className="sa-card" data-lens-card={isDay ? (dayDone ? "ok" : "hi") : ""} style={{ ...T.modCard, margin: "0 0 10px", opacity: live ? 1 : 0.45, borderColor: isDay ? (dayDone ? "#5DBB8A88" : gold + "AA") : undefined }}
            onClick={open} {...onActivate(open)}>
            <div style={iconBox}>{m.icon(gold)}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={T.modTitle}>{m.title}</div>
              <div style={{ ...T.modSub, whiteSpace: "normal" }}>{isDay ? (md.key === "reverse-menu" ? "Нажми на лупу, включи «Наоборот» и угадывай блюда по фото и составу" : md.key === "know-menu" ? "Переключись на «Знаю?» и повтори пять карточек" : m.sub) : m.sub}</div>
              {isDay && <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 4 }}>
                <span style={{ display: "inline-flex", gap: 2 }}>{[0,1,2,3,4].map(k => <span key={k} style={{ width: 6, height: 6, borderRadius: 3, background: k < dayCount ? (dayDone ? "#5DBB8A" : gold) : "transparent", border: `1px solid ${dayDone ? "#5DBB8A" : gold + "88"}` }} />)}</span>
                <span style={{ ...labelStyle(13), color: dayDone ? "#5DBB8A" : gold }}>{dayDone ? "Пять есть ✓" : "Режим дня"}{dayStreak > 1 ? ` · серия ${dayStreak}` : ""}</span>
              </div>}
            </div>
            <div style={T.modArrow}>›</div>
          </div>
        ); })}
        {/* v123 (Доп. 436): вина учат там же, где меню, — вход в тренировку винной карты своего ресторана */}
        {(() => {
          const wn = onWines && restaurant === profile?.restaurant ? trainableWines(wineRecords(shared)).length : 0;
          if (wn < 2) return null;
          const go = () => { vibrate("light"); onWines(); };
          return (
            <div className="sa-card" data-menu-wines={wn} data-lens-card="" style={{ ...T.modCard, margin: "0 0 10px" }} onClick={go} {...onActivate(go)}>
              <div style={iconBox}>{BUILD_SVG.wineglass(gold, 20)}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={T.modTitle}>Винная карта</div>
                <div style={{ ...T.modSub, whiteSpace: "normal" }}>Учить вина: колода, викторина, путь новичка · {wn} {wn % 10 === 1 && wn % 100 !== 11 ? "вино" : wn % 10 >= 2 && wn % 10 <= 4 && (wn % 100 < 10 || wn % 100 >= 20) ? "вина" : "вин"}</div>
              </div>
              <div style={T.modArrow}>›</div>
            </div>);
        })()}
        {/* Доп. 261: меню на лист — учить с бумаги, раздать распечатки */}
        {dishes.length > 0 && (
          <div className="sa-card" data-lens-card="" style={{ ...T.modCard, margin: "10px 0" }}
            onClick={() => setMode("print")} {...onActivate(() => setMode("print"))}>
            <div style={iconBox}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={gold} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2"/><path d="M6 14h12v7H6z"/></svg></div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={T.modTitle}>Меню для печати</div>
              <div style={{ ...T.modSub, whiteSpace: "normal" }}>Лист с фото, составом и аллергенами: учить с бумаги или раздать команде</div>
            </div>
            <div style={T.modArrow}>›</div>
          </div>
        )}
        {canEdit && (
          <div className="sa-card" data-lens-card="" style={{ ...T.modCard, margin: "14px 0 10px", border: `1px dashed ${gold}88` }}
            onClick={() => { setEditStart(null); setMode("edit"); }} {...onActivate(() => { setEditStart(null); setMode("edit"); })}>
            <div style={{ ...iconBox, marginLeft: 2 }}>{UI_SVG.pencil(gold, 19)}</div>
            <div style={{ flex: 1 }}>
              <div style={T.modTitle}>Редактор меню</div>
              <div style={{ ...T.modSub, whiteSpace: "normal" }}>{(RESTAURANT_MENUS[restaurant] || []).length ? "Добавь реальные блюда ресторана и скрой примеры" : "Добавь блюда сам или загрузи меню из PDF или Word"}</div>
            </div>
            <div style={T.modArrow}>›</div>
          </div>
        )}
        {canEdit && (
          <div className="sa-card" data-lens-card="" style={{ ...T.modCard, margin: "0 0 10px" }}
            onClick={() => setMode("team")} {...onActivate(() => setMode("team"))}>
            <div style={iconBox}>{UI_SVG.eye(gold, 19)}</div>
            <div style={{ flex: 1 }}>
              <div style={T.modTitle}>Кто выучил новинки</div>
              <div style={{ ...T.modSub, whiteSpace: "normal" }}>Статус каждого: открыл или выучил</div>
            </div>
            <div style={T.modArrow}>›</div>
          </div>
        )}
        {/* v193 (Доп. 518): «Как команда знает меню» — слабые блюда, «В разминку команде», «В фокус смены» */}
        {canEdit && dishes.length > 0 && (
          <div className="sa-card" data-lens-card="" data-menu-know="" style={{ ...T.modCard, margin: "0 0 10px" }}
            onClick={() => setMode("know")} {...onActivate(() => setMode("know"))}>
            <div style={iconBox}>{GAME_SVG.cards(gold, 20)}</div>
            <div style={{ flex: 1 }}>
              <div style={T.modTitle}>Как команда знает меню</div>
              <div style={{ ...T.modSub, whiteSpace: "normal" }}>Слабые блюда: в разминку команде или в фокус смены</div>
            </div>
            <div style={T.modArrow}>›</div>
          </div>
        )}
        {/* v247 (Доп. 573): проверка по меню — кухня спрашивает зал; руководитель видит печати шефа */}
        {canEdit && dishes.length > 0 && (
          <div className="sa-card" data-lens-card="" data-menu-check-open="" style={{ ...T.modCard, margin: "0 0 10px" }}
            onClick={() => { setCheckDish(null); setMode("check"); }} {...onActivate(() => { setCheckDish(null); setMode("check"); })}>
            <div style={iconBox}>{UI_SVG.eye(gold, 19)}</div>
            <div style={{ flex: 1 }}>
              <div style={T.modTitle}>{kitchen ? "Проверить зал по меню" : "Печать шефа"}</div>
              <div style={{ ...T.modSub, whiteSpace: "normal" }}>{kitchen ? "Вопросы вслух и отметки, сдал по меню: печать шефа" : "Кто сдал меню шефу и когда"}</div>
            </div>
            <div style={T.modArrow}>›</div>
          </div>
        )}
        {!dishes.length && <div style={{ textAlign: "center", padding: "20px", color: T.modSub.color, fontSize: 12.5 }}>Меню пустое. Попроси менеджера добавить блюда в редакторе.</div>}
      </div>
    </div>
  );
}

// ── Этап 4: картина по команде — кто открыл и выучил новинки ─────────────────
function TeamProgress({ T, gold, green, Head, restaurant }) {
  const [rows, setRows] = React.useState(null); // null=грузим, []=пусто, [...]=данные
  const [err, setErr] = React.useState(false);
  React.useEffect(() => {
    let alive = true;
    // Этап 21: по токену — свой ресторан, руководителю сети любой; без этапа 21 — по-старому
    const legacy = () => rpc("menu_progress_list", { p_restaurant: restaurant })
      .then(res => { if (!alive) return; Array.isArray(res) ? setRows(res) : setErr(true); })
      .catch(() => alive && setErr(true));
    rpc("menu_progress_team", { p_token: saToken(), p_restaurant: restaurant })
      .then(res => {
        if (!alive) return;
        if (res && res.ok && Array.isArray(res.rows)) setRows(res.rows);
        else if (rpcMissing(res)) legacy();
        else setErr(res && res.error === "forbidden" ? "forbidden" : true);
      })
      .catch(() => alive && setErr(true));
    return () => { alive = false; };
  }, [restaurant]);
  const fmtDate = (ts) => { try { return new Date(ts).toLocaleDateString("ru-RU", { day: "numeric", month: "short" }); } catch (e) { return ""; } };
  return (
    <div style={T.screen} className="sa-screen">
      {Head("Кто выучил новинки")}
      {err === "forbidden" && (
        <div style={{ textAlign: "center", padding: "44px 24px", fontSize: 14, lineHeight: 1.6, color: T.para?.color }}>
          Сводка доступна только по своему ресторану. Другие рестораны видят руководящий состав сети и владелец.
        </div>
      )}
      {err && err !== "forbidden" && (
        <div style={{ textAlign: "center", padding: "44px 24px" }}>
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 12, color: gold }}><Sign n="plug" s={34} /></div>
          <div style={{ fontSize: 14, lineHeight: 1.6, color: T.para?.color }}>Серверная часть ещё не подключена. Выполни <b style={{ color: gold }}>supabase/supabase-stage4.sql</b> в Supabase → SQL Editor (5 минут, см. docs/UPGRADE_NOTES.md). После этого здесь появится картина по каждому сотруднику.</div>
        </div>
      )}
      {!err && rows === null && <SkelCards a11y={!!T.a11y} rows={4} h={60} style={{ padding: "16px 16px 24px" }} />}
      {!err && rows && !rows.length && (
        <div style={{ textAlign: "center", padding: "44px 24px", color: T.para?.color, fontSize: 14, lineHeight: 1.6 }}>Пока никто не открывал новинки. Скажи команде на брифинге: «Зайдите в приложение и выучите новые позиции».</div>
      )}
      {!err && rows && rows.length > 0 && (
        <div style={{ padding: "10px 14px" }}>
          {rows.map((r, i) => (
            <div key={i} className="sa-card" data-lens-card="" style={{ ...T.modCard, margin: "0 0 10px" }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={T.modTitle}>{r.employee || "Сотрудник"}</div>
                <div style={{ ...T.modSub, whiteSpace: "normal" }}>{r.status === "passed" ? "Выучил ✓" : "Открыл, ещё учит"} · {fmtDate(r.ts)}</div>
              </div>
              <div style={{ fontSize: 18 }}>{r.status === "passed" ? UI_SVG.checkCircle(green, 20) : UI_SVG.eye(gold, 18)}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Доп. 156: «Меню по разделам» — поиск, разделы, список, карточка блюда ───────
function MenuList({ T, gold, red, dishes, Head, restaurant, a11y }) {
  const inGo = useGoToday(restaurant);   // v141 (Доп. 458): метка «гоу-лист» у позиций, которые смена советует сегодня
  const [q, setQ] = React.useState("");
  const [cat, setCat] = React.useState("");
  const [open, setOpen] = React.useState(null); // блюдо в карточке
  const filtered = React.useMemo(() => dishes.filter(d => dishMatches(d, q) && (!cat || normCat(d.cat) === cat)), [dishes, q, cat]);
  const groups = React.useMemo(() => groupByCat(filtered), [filtered]);
  const allGroups = React.useMemo(() => groupByCat(dishes.filter(d => dishMatches(d, q))), [dishes, q]);
  const sub = T.modSub.color, text = T.modTitle.color;
  const pill = (on) => ({ padding: "5px 11px", borderRadius: 999, fontSize: 12.5, cursor: "pointer", flexShrink: 0, whiteSpace: "nowrap",
    border: `1px solid ${on ? gold : gold + "55"}`, background: on ? pcss`linear-gradient(180deg,#E4C88C,${gold})` : "transparent",
    color: on ? "#1a160f" : sub, fontWeight: on ? "bold" : "normal" });

  if (open) {
    const flat = filtered; const i = flat.findIndex(d => d.id === open.id);
    const go = (k) => { const n = flat[(i + k + flat.length) % flat.length]; if (n) { setOpen(n); vibrate("light"); } };
    return (
      <div style={T.screen} className="sa-screen">
        {Head(open.cat || "Блюдо")}
        <div style={{ padding: "8px 16px 100px" }}>
          <div className="sa-card sa-cardpage-r" data-lens-card="" style={{ ...glass(T), padding: "22px 18px", overflow: "hidden" }}>
            <DishPhoto src={open.img} h={190} />
            <div style={{ fontFamily: "Georgia, serif", fontSize: 21, color: text, lineHeight: 1.2 }}>{open.name}</div>
            {String(open.short || "").trim() && <div style={{ fontSize: 14, color: T.para?.color || text, lineHeight: 1.5, margin: "8px 0 4px", fontStyle: "italic" }}>«{open.short.trim()}»</div>}
            <div style={{ marginTop: 10 }}><DishBack d={open} T={T} gold={gold} /></div>
          </div>
          {/* Доп. 180: низ как в колодах — капсулы, счётчик одной строкой между ними */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 12 }}>
            <button className="sa-btn" onClick={() => go(-1)} data-lens-btn="soft" data-lens-ink="" style={{ ...pill(false), padding: "10px 18px", fontSize: 12.5 }}>‹ назад</button>
            <span style={{ fontFamily: "ui-monospace, Menlo, monospace", fontSize: 10.5, color: sub, letterSpacing: 1, whiteSpace: "nowrap" }}>{i + 1} / {flat.length}</span>
            <button className="sa-btn" onClick={() => go(1)} data-lens-btn="soft" data-lens-ink="" style={{ ...pill(false), padding: "10px 18px", fontSize: 12.5 }}>дальше ›</button>
          </div>
          <button className="sa-btn" onClick={() => setOpen(null)} data-lens-btn="soft" data-lens-ink="" style={{ ...pill(false), width: "100%", marginTop: 10, padding: "11px", textAlign: "center", fontSize: 12.5, color: sub }}>К списку</button>
        </div>
      </div>
    );
  }

  return (
    <div style={T.screen} className="sa-screen">
      {Head("Меню по разделам")}
      <div style={{ padding: "8px 16px 0" }}>
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="Блюдо, ингредиент, аллерген…" data-lens-field=""
          style={{ width: "100%", boxSizing: "border-box", padding: "10px 13px", borderRadius: 12, border: `1px solid ${gold}66`, background: a11y ? "rgba(255,255,255,0.5)" : "rgba(255,248,230,0.05)", color: text, fontFamily: "Georgia, serif", fontSize: 14, outline: "none" }} {...SEARCH_ATTRS} />
        <div className="sa-hscroll" style={{ display: "flex", gap: 6, overflowX: "auto", padding: "10px 0 4px", WebkitOverflowScrolling: "touch" }}>
          <span style={pill(!cat)} data-lens-btn={!cat ? "tab" : "soft"} data-lens-ink="" onClick={() => setCat("")}>Все · {dishes.filter(d => dishMatches(d, q)).length}</span>
          {allGroups.map(g => <span key={g.cat} style={pill(cat === g.cat)} data-lens-btn={cat === g.cat ? "tab" : "soft"} data-lens-ink="" onClick={() => setCat(cat === g.cat ? "" : g.cat)}>{g.cat} · {g.items.length}</span>)}
        </div>
      </div>
      <div style={{ padding: "4px 16px 100px" }}>
        {!groups.length && <div style={{ color: sub, fontSize: 12.5, padding: "20px 4px", textAlign: "center" }}>Ничего не нашлось. Попробуй другое слово</div>}
        {groups.map(g => (
          <div key={g.cat} style={{ marginTop: 12 }}>
            <div style={{ ...labelStyle(13.5), color: gold, margin: "0 2px 8px" }}>{g.cat} · {g.items.length}</div>
            {g.items.map(d => (
              <div key={d.id} className="sa-card" onClick={() => { setOpen(d); vibrate("light"); }} {...onActivate(() => setOpen(d))} data-lens-card=""
                style={{ ...glass(T), display: "flex", alignItems: "center", gap: 12, padding: "10px 12px", marginBottom: 8, cursor: "pointer" }}>
                {d.img
                  ? <img src={d.img} alt="" loading="lazy" decoding="async" style={{ width: 54, height: 54, objectFit: "cover", borderRadius: 12, flexShrink: 0 }} />
                  : <div style={{ width: 54, height: 54, borderRadius: 12, flexShrink: 0, border: `1px dashed ${gold}55`, display: "flex", alignItems: "center", justifyContent: "center", color: gold }}><Sign n="cloche" s={24} /></div>}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ ...T.modTitle, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{d.name}{d.stop ? <span style={{ color: red, fontSize: 11, marginLeft: 8, letterSpacing: 1 }}>В СТОПЕ</span> : null}{!d.stop && inGo(d) ? <span data-go-badge="" style={{ color: gold, fontSize: 11, marginLeft: 8, letterSpacing: 1 }}>ГОУ-ЛИСТ</span> : null}</div>
                  <div style={{ fontSize: 12.5, color: sub, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{(d.ingredients || []).slice(0, 4).join(", ") || "состав не указан"}</div>
                  {(d.allergens || []).length > 0 && <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginTop: 4 }}>{d.allergens.slice(0, 4).map((a, i) => <span key={i} style={{ fontSize: 10.5, padding: "1px 6px", borderRadius: 999, border: `1px solid ${red}77`, color: red }}>{allergenLabel(a)}</span>)}</div>}
                </div>
                <span style={{ color: gold, opacity: 0.7 }}>›</span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Карточка блюда (обратная сторона) ────────────────────────────────────────
function DishBack({ d, T, gold }) {
  // v80 (Доп. 393): как произносить и голос шефа / сомелье — кнопки не переворачивают карточку
  const text = T.modTitle?.color, sub = T.modSub?.color, a11y = !!T.a11y;
  const voices = dishVoices(d);
  const Row = ({ label, children }) => (
    <div style={{ marginBottom: 10 }}>
      <div style={{ ...labelStyle(13), color: gold, marginBottom: 2 }}>{label}</div>
      <div style={{ fontSize: 14, lineHeight: 1.5, color: T.para?.color }}>{children}</div>
    </div>
  );
  return (
    <div>
      <SayLine d={d} gold={gold} text={text} sub={sub} a11y={a11y} />
      <Row label="Состав">{(d.ingredients || []).join(", ") || "—"}</Row>
      {/* Доп. 264/270: КБЖУ — не строка цифр, а панель: калории крупно, рядом Б · Ж · У */}
      {(() => {
        const n = dishNutrition(d); if (!n) return null;
        const g = (v) => (Math.round(v * 10) / 10).toString().replace(".", ",").replace(",0", "");
        const cell = (label, v) => (
          <div style={{ flex: 1, textAlign: "center" }}>
            <div style={{ fontFamily: "Georgia, serif", fontSize: 14, color: T.para?.color, lineHeight: 1.1 }}>{g(v)}<span style={{ fontSize: 11, opacity: 0.6 }}> г</span></div>
            <div style={{ ...labelStyle(12.5), color: T.modSub?.color, marginTop: 2 }}>{label}</div>
          </div>
        );
        return (
          <div style={{ marginBottom: 10 }}>
            <div style={{ ...labelStyle(13), color: gold, marginBottom: 4 }}>Пищевая ценность</div>
            <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 12px", borderRadius: 14, border: `1px solid ${gold}33` }}>
              <div style={{ textAlign: "center", minWidth: 76 }}>
                <div style={{ fontFamily: "Georgia, serif", fontSize: 25, color: gold, lineHeight: 1 }}>{n.kcal}</div>
                <div style={{ ...labelStyle(12.5), color: T.modSub?.color, marginTop: 2 }}>ккал · {n.out ? `порция ${n.out} г` : (n.unit || "порция")}</div>
              </div>
              <div style={{ width: 1, alignSelf: "stretch", background: `${gold}26` }} />
              {cell("белки", n.p)}{cell("жиры", n.f)}{cell("углеводы", n.c)}
            </div>
            {!n.own && n.score < 1 ? <div style={{ fontSize: 11, color: T.modSub?.color, marginTop: 4 }}>посчитано по позиции «{n.n}»</div> : null}
          </div>
        );
      })()}
      <Row label="Аллергены">{(d.allergens || []).length ? (d.allergens || []).map(a => (
        <span key={a} style={{ display: "inline-block", padding: "2px 8px", borderRadius: 9, border: "1px solid #E0787866", color: "#E07878", fontSize: 12.5, margin: "0 5px 5px 0" }}>{allergenLabel(a)}</span>
      )) : <span style={{ color: "#5DBB8A" }}>нет из «большой восьмёрки»</span>}</Row>
      {String(d.desc || "").trim() && <Row label="Как описать гостю">{d.desc}</Row>}
      {String(d.pairing || "").trim() && <Row label="Сочетание">{d.pairing}</Row>}
      {voices.length > 0 && (
        <div data-dish-voices="" style={{ marginBottom: 10 }} onClick={(e) => e.stopPropagation()}>
          <div style={{ ...labelStyle(13), color: gold, marginBottom: 6 }}>{voices.length > 1 ? "Голоса шефа и сомелье" : voices[0].kind === "chef" ? "Голос шефа" : "Голос сомелье"}</div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 6 }}>
            {voices.map(v => <VoicePill key={v.kind} v={v} gold={gold} text={text} sub={sub} a11y={a11y} />)}
          </div>
        </div>
      )}
      {String(d.note || "").trim() && <Row label="Важно знать">{d.note}</Row>}
    </div>
  );
}

// ── Режим 1: флеш-карточки ───────────────────────────────────────────────────
function FlashCards({ T, gold, green, red, dishes, Head, restaurant, onLearned }) {
  const [deck, setDeck] = React.useState(() => shuffleArray(dishes));
  const [flipped, setFlipped] = React.useState(false);
  const [known, setKnown] = React.useState(0);
  const [repeats, setRepeats] = React.useState(0);
  const total = dishes.length;

  if (!deck.length) return (
    <div style={T.screen} className="sa-screen">
      {Head("Флеш-карточки")}
      <div style={{ textAlign: "center", padding: "60px 24px" }}>
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 12 }}>
          <div data-lens="glyph" style={{ width: 76, height: 76, borderRadius: "50%", background: `${gold}1F`, border: `1px solid ${gold}55`, display: "flex", alignItems: "center", justifyContent: "center" }}>{UI_SVG.trophy(gold, 38)}</div>
        </div>
        <div style={{ ...T.bold, marginBottom: 8 }}>Колода пройдена</div>
        <div style={{ color: T.modSub.color, fontSize: 14, marginBottom: 20 }}>Знал сразу: {known} из {total}{repeats ? ` · повторов: ${repeats}` : ""}</div>
        {onLearned && (
          <button className="sa-btn sa-btn-pulse" style={{ ...T.doneBtn, background: green, width: "100%", marginBottom: 10 }} onClick={onLearned}>Выучил новинки ✓</button>
        )}
        <button className="sa-btn" data-lens-btn={onLearned ? "soft" : "main"} style={{ ...T.doneBtn, background: onLearned ? "transparent" : gold, border: onLearned ? `1px solid ${gold}88` : "none", color: onLearned ? (T.para?.color || "#F5EFE2") : (T.doneBtn?.color || "#fff"), padding: "13px 30px", width: "100%" }} onClick={() => { setDeck(shuffleArray(dishes)); setKnown(0); setRepeats(0); setFlipped(false); }}>Ещё раз</button>
      </div>
    </div>
  );

  const d = deck[0];
  const answer = (ok) => {
    vibrate(ok ? "light" : "error");
    setFlipped(false);
    if (ok) { setKnown(k => k + 1); setDeck(dk => dk.slice(1)); }
    else { setRepeats(r => r + 1); setDeck(dk => [...dk.slice(1), d]); } // не знал → карта в конец колоды
  };

  return (
    <div style={T.screen} className="sa-screen">
      {Head("Флеш-карточки")}
      <div style={{ padding: "6px 18px", color: T.modSub.color, fontSize: 12.5 }}>Осталось в колоде: {deck.length} · {restaurant}</div>
      <div style={{ padding: "8px 16px" }}>
        <div key={`${deck.length}_${d.name || ""}`} className="sa-card sa-cardpage-r" onClick={() => !flipped && setFlipped(true)} {...(!flipped ? onActivate(() => setFlipped(true)) : {})} data-lens-card="" style={{ ...glass(T), padding: "22px 18px", minHeight: 220, cursor: !flipped ? "pointer" : "default", overflow: "hidden" }}>
          <DishPhoto src={d.img} h={flipped ? 120 : 175} />
          <div style={{ ...labelStyle(13.5), color: gold, marginBottom: 6 }}>{d.cat || "Блюдо"}</div>
          <div style={{ fontSize: 21, fontWeight: "bold", marginBottom: 12, color: T.bold?.color }}>{d.name}</div>
          {!flipped ? (
            <div style={{ color: T.para?.color, fontSize: 14, lineHeight: 1.6 }}>
              Вспомни: состав, аллергены, как описать гостю и с чем сочетать. Потом переверни и сверься.
            </div>
          ) : <DishBack d={d} T={T} gold={gold} />}
        </div>
      </div>
      <div style={{ padding: "4px 16px 20px", display: "flex", gap: 10 }}>
        {!flipped ? (
          <button className="sa-btn" data-lens-btn="main" style={{ ...T.doneBtn, background: gold, flex: 1 }} onClick={() => setFlipped(true)}>Развернуть ↻</button>
        ) : (
          <>
            <button className="sa-btn" style={{ ...T.doneBtn, background: red, flex: 1 }} onClick={() => answer(false)}>Не знал ↻</button>
            <button className="sa-btn" style={{ ...T.doneBtn, background: green, flex: 1 }} onClick={() => answer(true)}>Знал ✓</button>
          </>
        )}
      </div>
    </div>
  );
}

// ── Режим 2: викторина (вопросы генерируются из данных меню) ─────────────────
// Доп. 192: викторина собирается в lib/menu-quiz.js (главные ингредиенты и аллергены, без спорных вариантов)
const buildQuiz = (dishes) => buildMenuQuiz(dishes, { total: 10 });

function buildQuizLegacy(dishes) {
  const qs = [];
  const others = (d) => dishes.filter(x => x.id !== d.id);
  // Тип А: у какого блюда есть аллерген X
  ALLERGENS_LIST.forEach(al => {
    const withAl = dishes.filter(d => (d.allergens || []).includes(al));
    const without = dishes.filter(d => !(d.allergens || []).includes(al));
    if (withAl.length && without.length >= 3) {
      const target = withAl[Math.floor(Math.random() * withAl.length)];
      const opts = shuffleArray([target, ...shuffleArray(without).slice(0, 3)]);
      qs.push({ q: `В каком блюде есть аллерген «${al}»?`, options: opts.map(o => o.name), correct: opts.indexOf(target), explanation: `${target.name}: ${(target.ingredients || []).join(", ")}` });
    }
  });
  // Тип Б: что входит в состав блюда
  const _n = (s) => String(s || "").toLowerCase().replace(/ё/g, "е").trim();
  dishes.forEach(d => {
    const own = d.ingredients || [];
    // Правильный ответ — простой ингредиент (без скобок и длинных составных описаний)
    const simpleOwn = own.filter(i => i.length <= 34 && !i.includes("("));
    const pool = simpleOwn.length ? simpleOwn : own;
    const ing = pool[Math.floor(Math.random() * pool.length)];
    if (!ing) return;
    const dText = _n(own.join(" · ")); // весь состав одной строкой, включая содержимое скобок
    const seen = new Set([_n(ing)]);
    const foreign = shuffleArray([...new Set(others(d).flatMap(x => x.ingredients || []))])
      .filter(i => {
        const n = _n(i);
        if (!n || n.length > 34 || i.includes("(")) return false; // только простые варианты
        if (seen.has(n)) return false;                             // без дублей (в т.ч. по регистру)
        if (dText.includes(n)) return false;                       // компонент есть в блюде (даже внутри составного) → не годится как «неправильный»
        seen.add(n);
        return true;
      })
      .slice(0, 3);
    if (foreign.length < 3) return;
    const opts = shuffleArray([ing, ...foreign]);
    qs.push({ q: `Что входит в состав блюда «${d.name}»?`, options: opts, correct: opts.indexOf(ing), explanation: `Полный состав: ${(d.ingredients || []).join(", ")}` });
  });
  // Тип В: сочетание
  dishes.filter(d => d.pairing).forEach(d => {
    const foreign = shuffleArray(others(d).filter(x => x.pairing && x.pairing !== d.pairing)).slice(0, 3);
    if (foreign.length < 3) return;
    const opts = shuffleArray([d, ...foreign]);
    qs.push({ q: `К какому блюду рекомендуем: «${d.pairing}»?`, options: opts.map(o => o.name), correct: opts.indexOf(d), explanation: d.desc || "" });
  });
  return shuffleArray(qs).slice(0, 10);
}

function MenuQuiz({ T, gold, green, red, dishes, Head, restaurant }) {
  const [questions, setQuestions] = React.useState(() => buildQuiz(dishes));
  const [step, setStep] = React.useState(0);
  const [pick, setPick] = React.useState(null);
  const [score, setScore] = React.useState(0);

  if (!questions.length) return (
    <div style={T.screen} className="sa-screen">{Head("Викторина")}
      <div style={{ textAlign: "center", padding: "50px 24px", color: T.modSub.color, fontSize: 14 }}>Для викторины нужно минимум 4 блюда в меню. Добавь блюда в редакторе.</div>
    </div>
  );

  if (step >= questions.length) {
    const pct = Math.round((score / questions.length) * 100);
    return (
      <div style={T.screen} className="sa-screen">
        {Head("Викторина")}
        <div style={{ textAlign: "center", padding: "60px 24px" }}>
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 12 }}>
            <div style={{ width: 76, height: 76, borderRadius: "50%", background: `${pct >= 80 ? gold : pct >= 50 ? green : red}1F`, border: `1px solid ${pct >= 80 ? gold : pct >= 50 ? green : red}55`, display: "flex", alignItems: "center", justifyContent: "center" }}>
              {pct >= 80 ? UI_SVG.trophy(gold, 38) : pct >= 50 ? UI_SVG.target(green, 36) : UI_SVG.book(red, 36)}
            </div>
          </div>
          <div style={{ ...T.bold, fontSize: 21, marginBottom: 8 }}>{score} из {questions.length}</div>
          <div style={{ color: T.modSub.color, fontSize: 14, marginBottom: 20 }}>{pct >= 80 ? "Меню знаешь хорошо." : pct >= 50 ? "Неплохо, но повтори Колоду меню." : "Пройди Колоду меню и возвращайся."}</div>
          <button className="sa-btn" data-lens-btn="main" style={{ ...T.doneBtn, background: gold, padding: "13px 30px" }} onClick={() => { setQuestions(buildQuiz(dishes)); setStep(0); setScore(0); setPick(null); }}>Ещё раз</button>
        </div>
      </div>
    );
  }

  const q = questions[step];
  const answer = (i) => { if (pick !== null) return; setPick(i); vibrate(i === q.correct ? "light" : "error"); if (i === q.correct) setScore(s => s + 1); };
  return (
    <div style={T.screen} className="sa-screen">
      {Head("Викторина")}
      <div key={step} className="sa-cardpage-r" style={T.quizWrap}>
        <div style={{ ...T.quizProgress, ...labelStyle(tsize(13, 16)) }}>Вопрос {step + 1} из {questions.length} · {restaurant}</div>
        <div style={T.quizQ}>{q.q}</div>
        {q.options.map((opt, i) => {
          let st = { ...T.quizOpt, cursor: pick === null ? "pointer" : "default" };
          if (pick !== null) {
            if (i === q.correct) st = { ...st, background: "rgba(93,187,138,0.15)", border: `1px solid ${green}` };
            else if (i === pick) st = { ...st, background: "rgba(224,120,120,0.15)", border: `1px solid ${red}` };
            else st = { ...st, opacity: 0.5 };
          }
          return <div key={i} className="sa-opt" data-lens-opt={pick === null ? "" : i === q.correct ? "ok" : i === pick ? "bad" : ""} style={st} onClick={() => answer(i)} {...onActivate(() => answer(i))}>{opt}</div>;
        })}
        {pick !== null && q.explanation && <div style={{ ...T.note, fontStyle: "normal", borderLeft: `2px solid ${gold}`, paddingLeft: 10, marginTop: 12 }}>{q.explanation}</div>}
        {pick !== null && <button className="sa-btn" data-lens-btn="main" style={{ ...T.doneBtn, background: gold, width: "100%", marginTop: 12 }} onClick={() => { setPick(null); setStep(s => s + 1); }}>Дальше →</button>}
      </div>
    </div>
  );
}

// ── Режим 3: «Опиши за 60 секунд» ────────────────────────────────────────────
function Describe60({ T, gold, green, dishes, Head, restaurant, a11y }) {
  const [dish, setDish] = React.useState(() => dishes[Math.floor(Math.random() * dishes.length)]);
  const [phase, setPhase] = React.useState("ready"); // ready | speaking | compare
  React.useEffect(() => { if (phase === "compare") traceUse("sa_60sec_done"); }, [phase]);   // v149: описал хоть раз — совета больше нет
  const [timerKey, setTimerKey] = React.useState(0);

  const nextDish = () => {
    const rest = dishes.filter(d => d.id !== dish.id);
    setDish(rest.length ? rest[Math.floor(Math.random() * rest.length)] : dish);
    setPhase("ready"); setTimerKey(k => k + 1);
  };

  return (
    <div style={T.screen} className="sa-screen">
      {Head("Опиши за 60 секунд")}
      <div style={{ padding: "8px 16px" }}>
        <div key={dish.name} className="sa-cardpage-r" data-lens-card="" style={{ ...glass(T), padding: "22px 18px", overflow: "hidden" }}>
          <DishPhoto src={dish.img} h={165} />
          <div style={{ ...labelStyle(13.5), color: gold, marginBottom: 6 }}>{dish.cat || "Блюдо"} · {restaurant}</div>
          <div style={{ fontSize: 21, fontWeight: "bold", marginBottom: 12, color: T.bold?.color }}>{dish.name}</div>

          {phase === "ready" && (
            <div style={{ color: T.para?.color, fontSize: 14, lineHeight: 1.65 }}>
              Представь: гость спрашивает «а что это за блюдо?». У тебя минута, чтобы описать его так, чтобы захотелось заказать.
              <br /><br />Говори <b style={{ color: gold }}>вслух</b>, как в зале. Кроме состава, расскажи про вкус, текстуру и подачу.
            </div>
          )}

          {phase === "speaking" && (
            <div>
              <TimerBar key={timerKey} duration={60} color={gold} onExpire={() => setPhase("compare")} />
              <div style={{ color: T.para?.color, fontSize: 14, lineHeight: 1.6, marginTop: 12 }}>
                <Sign n="mic" s={16} style={{ marginRight: 6, verticalAlign: "-3px", color: gold }} />Рассказывай по порядку: вкус → текстура → из чего → с чем сочетается.
              </div>
            </div>
          )}

          {phase === "compare" && (
            <div>
              <div style={{ ...labelStyle(13), color: green, marginBottom: 4 }}>Эталонное описание</div>
              <div style={{ fontSize: 14, lineHeight: 1.6, marginBottom: 12, fontStyle: "italic", color: T.para?.color }}>{dish.desc || "Эталон не задан. Добавь описание в редакторе меню."}</div>
              <DishBack d={{ ...dish, desc: "" }} T={T} gold={gold} />
              <div style={{ color: T.modSub.color, fontSize: 12.5, lineHeight: 1.55, marginTop: 4 }}>
                Сравни: упомянул(а) вкус? текстуру? сочетание? Чего не хватило, то и запомни.
              </div>
            </div>
          )}
        </div>
      </div>
      <div style={{ padding: "4px 16px 20px", display: "flex", gap: 10 }}>
        {phase === "ready" && <button className="sa-btn" data-lens-btn="main" style={{ ...T.doneBtn, background: gold, flex: 1 }} onClick={() => setPhase("speaking")}>Старт ›</button>}
        {phase === "speaking" && <button className="sa-btn" style={{ ...T.doneBtn, background: green, flex: 1 }} onClick={() => setPhase("compare")}>Я закончил(а)</button>}
        {phase === "compare" && <button className="sa-btn" data-lens-btn="main" style={{ ...T.doneBtn, background: gold, flex: 1 }} onClick={nextDish}>Следующее блюдо →</button>}
      </div>
    </div>
  );
}

// ── Редактор меню (для менеджеров) ───────────────────────────────────────────
// ── Доп. 162: поле редактора блюда — многострочное, растёт под текст, «✕» очищает разом.
// Объявлен на уровне модуля: компонент внутри рендера пересоздавался бы и терял фокус.
function EditorField({ value, onChange, placeholder, rows = 1, style, inputSt, textColor, a11y }) {
  const ref = React.useRef(null);
  // Поле само выезжает в середину экрана, когда клавиатура уже открылась (правка 159:
  // «Гость спрашивает…» уходило под клавиатуру и полосу кнопок, и прокрутить было нельзя)
  const onFocusScroll = () => setTimeout(() => { try { ref.current && ref.current.scrollIntoView({ block: "center", behavior: "smooth" }); } catch (e) {} }, 350);
  React.useEffect(() => { const el = ref.current; if (!el) return; el.style.height = "auto"; el.style.height = Math.min(el.scrollHeight, 220) + "px"; }, [value]);
  return (
    <div style={{ position: "relative", marginBottom: 10 }}>
      <textarea ref={ref} className="sa-field" rows={rows} value={value || ""} onChange={e => onChange(e.target.value)} placeholder={placeholder} onFocus={onFocusScroll}
        data-lens-field="" style={{ ...inputSt, marginBottom: 2, paddingRight: value ? 38 : 13, resize: "none", overflow: "hidden", lineHeight: 1.45, fontFamily: "inherit", ...style }} />
      {value ? <span onClick={() => { onChange(""); vibrate("light"); ref.current && ref.current.focus(); }} {...onActivate(() => onChange(""))} aria-label="Очистить"
        style={{ position: "absolute", right: 10, top: 9, width: 24, height: 24, borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12.5, color: textColor, background: a11y ? "rgba(0,0,0,0.08)" : "rgba(255,255,255,0.10)", cursor: "pointer" }}>✕</span> : null}
    </div>
  );
}

// Доп. 166: карточка блюда как в Колоде — для предпросмотра из редактора (лицо/оборот по тапу)
function PreviewCard({ d, T, gold, red, glass }) {
  const [back, setBack] = React.useState(false);
  const text = T.modTitle.color;
  return (
    <div className="sa-card" data-lens-card="" onClick={() => setBack(b => !b)} style={{ ...glass(T), padding: "18px 18px 16px", minHeight: 300, cursor: "pointer", position: "relative", overflow: "hidden" }}>
      {d.stop && <div style={{ position: "absolute", top: 14, right: -34, transform: "rotate(35deg)", background: red, color: "#fff", fontSize: 10.5, letterSpacing: 1.5, padding: "4px 40px" }}>СЕГОДНЯ НЕТ</div>}
      {!back ? (<>
        <DishPhoto src={d.img} h={190} />
        <div style={{ ...labelStyle(13.5), color: gold, marginBottom: 6 }}>{d.cat || "Блюдо"}</div>
        <div style={{ fontFamily: "Georgia, serif", fontSize: 21, color: text, lineHeight: 1.2 }}>{d.name || "Без названия"}</div>
        <div style={{ marginTop: 12, fontSize: 11, color: gold, fontStyle: "italic", textAlign: "center" }}>состав по тапу</div>
      </>) : (<>
        <div style={{ ...labelStyle(13.5), color: gold, marginBottom: 4 }}>{d.cat || "Блюдо"}</div>
        <div style={{ fontFamily: "Georgia, serif", fontSize: 18, color: text, marginBottom: 8 }}>{d.name || "Без названия"}</div>
        {String(d.short || "").trim() ? <div style={{ fontSize: 14, color: T.para?.color || text, lineHeight: 1.5, fontStyle: "italic", marginBottom: 8 }}>«{d.short.trim()}»</div> : null}
        {!String(d.desc || "").trim() && <div style={{ fontSize: 12.5, color: T.modSub.color, fontStyle: "italic", marginBottom: 8 }}>Описания для гостя пока нет, официанту придётся импровизировать.</div>}
        <DishBack d={d} T={T} gold={gold} />
      </>)}
    </div>
  );
}

function MenuEditor({ startEditId, T, gold, red, green, textColor, a11y, Head, restaurant, custom, setCustom, shared = [], onPublished, hideSamples, setHideSamples, hiddenIds = {}, setHiddenIds, deleted = {}, setDeleted }) {
  // «Печатаю» — пока в форме блюда фокус в поле ввода (полоса кнопок в это время уезжает)
  const [typingMenu, setTypingMenu] = React.useState(false);
  React.useEffect(() => {
    const isField = (el) => !!(el && /^(TEXTAREA|INPUT)$/.test(el.tagName) && el.type !== "file");
    const on = (e) => { if (isField(e.target)) setTypingMenu(true); };
    const off = () => setTimeout(() => setTypingMenu(isField(document.activeElement)), 80);
    document.addEventListener("focusin", on); document.addEventListener("focusout", off);
    return () => { document.removeEventListener("focusin", on); document.removeEventListener("focusout", off); };
  }, []);
  const empty = { name: "", cat: "", ingredients: "", allergens: [], desc: "", pairing: "", note: "", img: "" };
  const [form, setForm] = React.useState(null); // null | { ...dish, ingredients: "строка" }
  // Доп. 274: пришли «дописать пищевую ценность» — сразу открываем карточку блюда
  const startedRef = React.useRef(null);
  React.useEffect(() => {
    if (!startEditId || startedRef.current === startEditId) return; startedRef.current = startEditId;
    const all = [...(custom[restaurant] || []), ...(shared || [])];
    const d = all.find(x => x && x.id === startEditId);
    if (d) setForm({ ...d, ingredients: (d.ingredients || []).join(", ") });
  }, [startEditId]);
  const list = (custom[restaurant] || []).filter(d => !d.archived);
  const archived = (custom[restaurant] || []).filter(d => d.archived);
  // Блюда, опубликованные на сервере, которых нет в локальном редакторе, — их нельзя
  // ни поправить, ни удалить, пока не «заберёшь» в редактор
  const delSet = new Set(deleted[restaurant] || []);
  const orphanShared = (shared || []).filter(s => s && s.id && s.name && !isBarcard(s) && s.kind !== "cocktail" && s.kind !== "wine" && s.kind !== "spirit" && !(custom[restaurant] || []).some(d => d.id === s.id) && !delSet.has(s.id)); // Доп. 168/210/240: карта бара и коктейли — не блюда
  const hidSet = new Set(hiddenIds[restaurant] || []);
  const hs = hideSamples[restaurant];
  const samplesShown = hs === false ? true : hs === true ? false : (shared || []).length === 0;
  const hasSamples = (RESTAURANT_MENUS[restaurant] || []).length > 0;   // v210: встроенных примеров нет — и переключателя нет
  const sampleList = samplesShown ? (RESTAURANT_MENUS[restaurant] || []).filter(d => !(custom[restaurant] || []).some(x => x.id === d.id) && !hidSet.has(d.id)) : [];
  // Доп. 154: править чужое = забрать копию в свои (та же id — своя версия побеждает); удалить серверное = пометить до публикации; удалить пример = скрыть id
  const srvById = new Map((shared || []).filter(x => x && x.id).map(x => [x.id, x]));
  // jsonb на сервере переставляет ключи — сравниваем в каноническом виде (ключи по алфавиту).
  // v80: на всех уровнях — список ключей в JSON.stringify отбрасывал вложенные поля, и перезапись голоса
  // (voice.chef.url) не считалась неопубликованной правкой
  const canonSort = (v) => Array.isArray(v) ? v.map(canonSort) : v && typeof v === "object" ? Object.keys(v).sort().reduce((a, k) => { a[k] = canonSort(v[k]); return a; }, {}) : v;
  const canon = (o) => o ? JSON.stringify(canonSort(o)) : "";
  const sameAsServer = (d) => canon(d) === canon(srvById.get(d.id));
  const unpublished = [...list, ...archived].filter(d => !sameAsServer(d)).length + (deleted[restaurant] || []).length;
  const editForeign = (d) => setForm({ img: "", ...d, name: String(d.name || ""), cat: String(d.cat || ""), ingredients: (d.ingredients || []).join(", ") });
  const deleteServer = (id) => { const d = orphanShared.find(x => x.id === id); if (!d) return; setCustom({ ...custom, [restaurant]: [{ ...d, archived: true, archivedAt: Date.now(), stop: null }, ...(custom[restaurant] || [])] }); vibrate("light"); };
  const hideSample = (id) => { setHiddenIds({ ...hiddenIds, [restaurant]: [...(hiddenIds[restaurant] || []), id] }); vibrate("light"); };
  const inputSt = { width: "100%", boxSizing: "border-box", padding: "11px 13px", borderRadius: 12, border: `1px solid ${gold}88`, borderTop: `1px solid ${gold}55`, background: a11y ? "rgba(255,255,255,0.55)" : "rgba(0,0,0,0.25)", boxShadow: "0 2px 6px rgba(0,0,0,0.12) inset", color: textColor, fontSize: 14, outline: "none", marginBottom: 10 };

  // ── Этап 4: AI-импорт из PDF (серверная функция /api/menu-import + ключ в Vercel) ──
  const [importing, setImporting] = React.useState(false);
  const [importErr, setImportErr] = React.useState("");
  const [preview, setPreview] = React.useState(null); // список блюд из PDF на подтверждение
  const [importStep, setImportStep] = React.useState(null);   // v204: { done, total } — сколько позиций уже прочитано
  const [importShort, setImportShort] = React.useState(0);    // v204: у скольких позиций подробности не дочитались
  const [importKind, setImportKind] = React.useState("pdf");  // v208: что читаем — pdf, docx или txt (подпись «Читаю Word…»)
  // v204 (Доп. 530): сначала список позиций, потом подробности по 4 (lib/menu-import.js) — каждый запрос короче минуты;
  // ответ хостинга (не JSON) — причина своими словами и с кодом, а не «сеть недоступна»
  // v208 (Доп. 534): «Из файла» — PDF, Word (.docx) или текст. Word читается на телефоне (lib/docx-text.js), на сервер
  // уходит текст; PDF — как раньше, файлом
  const onPdf = async (e) => {
    const file = e.target.files && e.target.files[0]; e.target.value = "";
    if (!file) return;
    const kind = menuFileKind(file);
    if (kind === "doc") { setImportErr(MENU_FILE_WHY.doc); return; }
    if (!kind) { setImportErr(MENU_FILE_WHY.other); return; }
    if (kind === "pdf") {
      if (file.size > MENU_PDF_MAX) { setImportErr(MENU_PDF_BIG); return; }
    }
    setImportErr(""); setImporting(true); setImportStep(null); setImportShort(0); setImportKind(kind);
    const token = saToken();
    // v206 (Доп. 532): в функцию Supabase menu-import, как Наставник; её нет (404) — в /api/menu-import (там у владельца было 403)
    const post = makeMenuPost({ supabaseUrl: SUPABASE_URL, supabaseKey: SUPABASE_KEY, token, fetchFn: (u, o) => (/\/functions\/v1\//.test(String(u)) ? fnFetchUrl(u, o, { wait: 125000 }) : fetch(u, o)) });   // v225: импорт меню — до 2 мин
    const done = ({ dishes, short }) => { setImporting(false); setImportStep(null); setImportShort(short.length); setPreview(dishes); };
    const fail = (err) => { setImporting(false); setImportStep(null); setImportErr(String((err && err.message) || err || "Не получилось разобрать файл")); };
    if (kind !== "pdf") {
      let text = "";
      try { text = String(kind === "docx" ? await docxText(await file.arrayBuffer()) : await file.text()).trim(); }
      catch (err) { setImporting(false); setImportErr(docErr(err)); return; }
      if (!text) { setImporting(false); setImportErr(MENU_FILE_WHY.empty); return; }
      if (text.length > MENU_TEXT_MAX) { setImporting(false); setImportErr(MENU_FILE_WHY.long); return; }
      runMenuImport({ text, post, onProgress: setImportStep }).then(done).catch(fail);
      return;
    }
    const fr = new FileReader();
    fr.onerror = () => { setImporting(false); setImportErr("Файл не прочитался — выбери PDF ещё раз"); };
    fr.onload = () => {
      const pdfBase64 = String(fr.result).split(",")[1];
      runMenuImport({ pdfBase64, post, onProgress: setImportStep }).then(done).catch(fail);
    };
    fr.readAsDataURL(file);
  };
  const importLabel = (idle) => (!importing ? idle : importKind !== "pdf"   // v208: Word и текст — своим словом
    ? (importStep && importStep.total ? `Читаю ${importKind === "docx" ? "Word" : "текст"}… ${importStep.done} из ${importStep.total}` : `Читаю ${importKind === "docx" ? "Word" : "текст"}…`)
    : importStep && importStep.total ? `Читаю PDF… ${importStep.done} из ${importStep.total}` : "Читаю PDF…");
  const acceptImport = () => {
    const now = Date.now();
    const added = (preview || []).filter(d => d && String(d.name || "").trim()).map(({ short, ask, ...d }, i) => ({
      img: "", pairing: "", note: "", cat: "", desc: "", ...d,
      ingredients: Array.isArray(d.ingredients) ? d.ingredients : String(d.ingredients || "").split(",").map(s => s.trim()).filter(Boolean),
      allergens: Array.isArray(d.allergens) ? d.allergens.filter(a => ALLERGENS_LIST.includes(a)) : [],
      id: "i" + now + "_" + i, isNew: true, addedAt: now,
    }));
    setCustom({ ...custom, [restaurant]: [...added, ...list] });
    setPreview(null); vibrate("light");
  };

  // ── Этап 4: публикация меню всей команде — честный вызов с ответом сервера ──
  const [pubBusy, setPubBusy] = React.useState(false);
  const [pubMsg, setPubMsg] = React.useState(null); // { ok, text }
  const _showPub = (ok, text) => { setPubMsg({ ok, text }); setTimeout(() => setPubMsg(null), 8000); };
  // v97: ответ — опубликовано ли (стоп после публикации уходит в чат команды)
  const publishList = (dishesToPublish) => {
    if (!saToken() || !restaurant) return Promise.resolve(false);
    return rpc("menu_set", { p_token: saToken(), p_restaurant: restaurant, p_dishes: JSON.stringify(dishesToPublish) })
      .then(res => { if (res && res.ok === true) { if (onPublished) onPublished(dishesToPublish); rememberSharedMenu(restaurant, dishesToPublish); try { localStorage.setItem("sa_menu_pub_" + restaurant, String(Date.now())); } catch (e) {} return true; } return false; })
      .catch(() => false);
  };
  // Доп. 166: стоп-лист. Один тап — блюдо помечено «сегодня нет» и это сразу уходит команде.
  const toggleStop = (d) => {
    traceUse("sa_stop_set");   // v149 (Доп. 473): стоп-листом пользовались — совета про него больше нет
    const stopped = !d.stop;
    const upd = { ...d, stop: stopped ? { since: Date.now() } : null, stopAt: Date.now() };   // v93: stopAt — кто новее, свой или из чата
    const own = custom[restaurant] || []; // все свои, включая архив — иначе setCustom стёр бы архив
    const nextOwn = own.some(x => x.id === d.id) ? own.map(x => x.id === d.id ? upd : x) : [upd, ...own];
    setCustom({ ...custom, [restaurant]: nextOwn });
    vibrate(stopped ? "error" : "success");
    publishList([...nextOwn, ...orphanShared.filter(x => x.id !== d.id), ...(shared || []).filter(x => isBarcard(x) || (x && (x.kind === "cocktail" || x.kind === "wine" || x.kind === "spirit")))])
      .then((ok) => { if (ok) stopToChat(d.id, stopped); });
  };
  const publish = () => {
    if (!saToken()) { _showPub(false, "Нужен вход по коду сотрудника"); return; }
    setPubBusy(true);
    const toPublish = [...list, ...archived, ...orphanShared, ...(shared || []).filter(d => isBarcard(d) || (d && (d.kind === "cocktail" || d.kind === "wine" || d.kind === "spirit")))]; // Доп. 154/167/210/240: + карта бара + коктейли бара; v120 (Доп. 433): + вина; v127 (Доп. 440): + крепкое
    rpc("menu_set", { p_token: saToken(), p_restaurant: restaurant, p_dishes: JSON.stringify(toPublish) })
      .then(res => {
        setPubBusy(false);
        if (res && res.ok === true) {
          _showPub(true, toPublish.length ? "Опубликовано ✓ Команда увидит меню при следующем открытии тренажёра" : "Опубликовано ✓ Серверное меню очищено");
          if (onPublished) onPublished(toPublish);
          sweepVoices(restaurant);   // v80: записи, которые перезаписали или убрали, — с сервера (старше 14 дней)
          if (setDeleted) setDeleted({ ...deleted, [restaurant]: [] });
          rememberSharedMenu(restaurant, toPublish);
          try { localStorage.setItem("sa_menu_pub_" + restaurant, String(Date.now())); } catch (e) {}
          vibrate("light");
        }
        else if (res && res.ok === false) _showPub(false, res.error === "auth" ? "Сервер не подтвердил сессию. Выйди и зайди по коду заново" : "Сервер отклонил: " + (res.error || "неизвестно"));
        else if (res && res.message) _showPub(false, "Ошибка сервера: " + String(res.message).slice(0, 140));
        else _showPub(false, "Неожиданный ответ сервера");
      })
      .catch(() => {
        setPubBusy(false);
        rpcSync("menu_set", { p_token: saToken(), p_restaurant: restaurant, p_dishes: JSON.stringify(toPublish) });
        _showPub(false, "Нет сети. Публикация отправится сама, когда появится связь");
      });
  };

  const save = () => {
    if (!String(form.name || "").trim()) return;
    const num = (v) => { const x = Number(String(v ?? "").replace(",", ".")); return isFinite(x) && x > 0 ? Math.round(x * 10) / 10 : undefined; };   // Доп. 266
    const dish = { ...form, out: num(form.out), kcal: num(form.kcal), prot: num(form.prot), fat: num(form.fat), carb: num(form.carb), id: form.id || "c" + Date.now(), name: String(form.name || "").trim(), ingredients: String(form.ingredients || "").split(",").map(s => s.trim()).filter(Boolean), imgLostLocal: form.img ? false : form.imgLostLocal };
    if (!form.id) { dish.isNew = true; dish.addedAt = Date.now(); } // новое блюдо → в «Новые позиции» на 30 дней
    // Доп. 154: чужое блюдо (пример или серверное) с той же id ещё не в своих — добавляем как свою версию
    const own = custom[restaurant] || [];
    const next = { ...custom, [restaurant]: form.id && own.some(d => d.id === form.id) ? own.map(d => d.id === form.id ? dish : d) : [dish, ...own] };
    setCustom(next); setForm(null); vibrate("light");
  };
  // Доп. 163: удаление с отменой (6 секунд), поиск и раздел в списке, признак неопубликованных изменений
  // Доп. 174: память телефона и фото, застрявшие на телефоне
  const [storageFull, setStorageFull] = React.useState(storageState.full);
  React.useEffect(() => { const f = (v) => setStorageFull(v); storageState.listeners.add(f); return () => storageState.listeners.delete(f); }, []);
  const localPhotos = (custom[restaurant] || []).filter(d => isDataImg(d.img));
  const lostPhotos = (custom[restaurant] || []).filter(d => d.imgLostLocal && !d.img);
  const [reupBusy, setReupBusy] = React.useState(false);
  const [reupMsg, setReupMsg] = React.useState("");
  const reuploadAll = async () => {
    if (reupBusy || !localPhotos.length) return;
    setReupBusy(true); setReupMsg("");
    let ok = 0, fail = 0, cur = custom[restaurant] || [], why = "";
    // Доп. 182: причина с сервера — словами, а не общей фразой
    const explain = (status, j) => {
      if (status === 404 || (j && /not found/i.test(String(j.message || j.msg || "")))) return "функция photo-upload не развёрнута в Supabase (Edge Functions → Deploy new function → Via Editor → имя photo-upload)";
      if (j && j.error === "auth") return "сервер не подтвердил сессию, выйди и войди заново";
      if (j && j.error === "forbidden") return "у этой учётной записи нет права загружать фото (нужен менеджер/старший/владелец)";
      if (j && j.error === "storage") return "хранилище: " + (j.detail || "ошибка") + (/bucket not found/i.test(String(j.detail || "")) ? ". Корзины menu-photos нет, создай её в Storage" : "");
      if (j && j.error === "too_large") return "фото больше 2 МБ";
      if (j && (j.error || j.detail)) return String(j.error || "") + (j.detail ? ": " + j.detail : "");
      return "HTTP " + status;
    };
    for (const d of localPhotos) {
      try {
        const r = await fnFetch("photo-upload", { method: "POST", headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY, Authorization: "Bearer " + SUPABASE_KEY },
          body: JSON.stringify({ token: saToken(), restaurant, dishId: d.id, image: d.img }) });
        let j = null; try { j = await r.json(); } catch (e) {}
        if (j && j.ok && j.url) { cur = cur.map(x => x.id === d.id ? { ...x, img: sbIn(j.url) } : x); ok++; }
        else { fail++; if (!why) why = explain(r.status, j); }
      } catch (e) { fail++; if (!why) why = "нет связи с сервером"; }
    }
    setCustom({ ...custom, [restaurant]: cur });
    setReupBusy(false);
    setReupMsg(ok && !fail ? `В облаке ✓ ${ok} фото, память телефона свободна` : ok ? `${ok} ушло, ${fail} не удалось: ${why}` : "Не удалось: " + why);
    if (ok) vibrate("success");
  };
  // Доп. 187: фото, потерянные на телефоне, могли уцелеть в серверной копии (публиковались как текст) — вытащить в облако
  const recoverable = React.useMemo(() => {
    const own = custom[restaurant] || [];
    return own.filter(d => d.imgLostLocal && !d.img).map(d => ({ d, srv: (shared || []).find(x => x && x.id === d.id && isDataImg(x.img)) })).filter(x => x.srv);
  }, [custom, restaurant, shared]);
  const [recBusy, setRecBusy] = React.useState(false);
  const [recMsg, setRecMsg] = React.useState("");
  const recoverFromServer = async () => {
    if (recBusy || !recoverable.length) return;
    setRecBusy(true); setRecMsg("");
    let ok = 0, fail = 0, why = "", cur = custom[restaurant] || [];
    for (const { d, srv } of recoverable) {
      try {
        const r = await fnFetch("photo-upload", { method: "POST", headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY, Authorization: "Bearer " + SUPABASE_KEY },
          body: JSON.stringify({ token: saToken(), restaurant, dishId: d.id, image: srv.img }) });
        let j = null; try { j = await r.json(); } catch (e) {}
        if (j && j.ok && j.url) { cur = cur.map(x => x.id === d.id ? { ...x, img: sbIn(j.url), imgLostLocal: false } : x); ok++; }
        else { fail++; if (!why) why = (j && (j.detail || j.error)) || ("HTTP " + r.status); }
      } catch (e) { fail++; if (!why) why = "нет связи"; }
    }
    setCustom({ ...custom, [restaurant]: cur }); setRecBusy(false);
    setRecMsg(ok && !fail ? `Восстановлено ✓ ${ok} фото, теперь они в облаке. Нажми «Опубликовать», чтобы команда увидела.` : ok ? `${ok} восстановлено, ${fail} не удалось: ${why}` : "Не удалось: " + why);
    if (ok) vibrate("success");
  };
  const [undo, setUndo] = React.useState(null);
  const undoTimer = React.useRef(null);
  // Доп. 167: удаление = архив (archived:true), не небытие. Архив едет на сервер вместе с меню,
  // официанты и Наставник его не видят; вернуть можно в любой момент.
  const allOwn = custom[restaurant] || [];
  const remove = (id) => {
    const dish = allOwn.find(d => d.id === id);
    setCustom({ ...custom, [restaurant]: allOwn.map(d => d.id === id ? { ...d, archived: true, archivedAt: Date.now(), stop: null } : d) });
    if (dish) { setUndo(dish); clearTimeout(undoTimer.current); undoTimer.current = setTimeout(() => setUndo(null), 6000); vibrate("light"); }
  };
  const restoreRemoved = () => { if (!undo) return; unarchive(undo.id); setUndo(null); clearTimeout(undoTimer.current); };
  const unarchive = (id) => { setCustom({ ...custom, [restaurant]: (custom[restaurant] || []).map(d => d.id === id ? { ...d, archived: false, archivedAt: null } : d) }); vibrate("success"); };
  const destroy = (id) => { setCustom({ ...custom, [restaurant]: (custom[restaurant] || []).filter(d => d.id !== id) }); if (setDeleted && (shared || []).some(x => x && x.id === id)) setDeleted({ ...deleted, [restaurant]: [...(deleted[restaurant] || []), id] }); vibrate("error"); };
  // Доп. 166: дублировать (вариации) и двигать внутри раздела (порядок как в печатном меню)
  const duplicate = (d) => { const copy = { ...d, id: "c" + Date.now(), name: d.name + " (копия)", stop: null, archived: false }; setCustom({ ...custom, [restaurant]: [copy, ...(custom[restaurant] || [])] }); vibrate("light"); setForm({ img: "", ...copy, name: String(copy.name || ""), cat: String(copy.cat || ""), ingredients: (copy.ingredients || []).join(", ") }); };
  const moveIn = (d, dir) => {
    const same = list.filter(x => normCat(x.cat) === normCat(d.cat));
    const i = same.findIndex(x => x.id === d.id), j = i + dir;
    if (j < 0 || j >= same.length) return;
    const own = custom[restaurant] || [];
    const a = own.indexOf(same[i]), b = own.indexOf(same[j]);
    const next = own.slice(); [next[a], next[b]] = [next[b], next[a]];
    setCustom({ ...custom, [restaurant]: next }); vibrate("light");
  };
  const [eq, setEq] = React.useState("");
  const [ecat, setEcat] = React.useState("");
  const vis = (arr) => arr.filter(d => dishMatches(d, eq) && (!ecat || normCat(d.cat) === ecat));
  const [photoState, setPhotoState] = React.useState(""); // Доп. 135: "" | uploading | cloud | local (хук — на верхнем уровне компонента)
  React.useEffect(() => { if (!form) setPhotoState(""); }, [form]); // закрыли форму — подпись не переезжает на следующее блюдо
  // Доп. 166: предпросмотр «как увидит официант» и AI-описание по составу
  const [preview2, setPreview2] = React.useState(false);
  const [aiBusy, setAiBusy] = React.useState(false);   // v153: false | "web" (ищет идеи в интернете) | "ai" (Наставник без интернета)
  const [aiErr, setAiErr] = React.useState("");
  const [aiVariants, setAiVariants] = React.useState([]); // Доп. 167: варианты на выбор; v153: [{ angle, label, text }], пять за нажатие
  const [aiWeb, setAiWeb] = React.useState([]);   // v153: откуда идеи — ссылки
  const [aiMiss, setAiMiss] = React.useState("");   // v154: поиск не ответил — варианты без интернета (причина — в подсказке)
  const descSeen = React.useRef({ texts: [], round: 0 });   // v153: что уже показали и какое нажатие (углы — по кругу)
  React.useEffect(() => { if (!form) { setPreview2(false); setAiErr(""); setAiVariants([]); setAiWeb([]); setAiMiss(""); descSeen.current = { texts: [], round: 0 }; } }, [form]);
  // v153 (Доп. 477), владелец: «будет полезно ассистенту, который дописывает варианты вкусного описания блюд, что бы было
  // больше и разнообразнее описаний😉». Пять вариантов за нажатие, у каждого свой угол (lib/dish-desc.js); следующее нажатие —
  // другие углы, показанное не повторяется. Сначала — с идеями из интернета (/api/web-answer, mode "desc"); интернет не
  // настроен или не ответил — Наставник без интернета (ai-chat), те же пять углов.
  const aiDescribe = () => {
    if (!form || !String(form.name || "").trim() || aiBusy) return;
    setAiBusy("web"); setAiErr("");
    const sr = descSeen.current, round = sr.round;
    const dish = { name: String(form.name || "").trim(), cat: form.cat || "", ingredients: String(form.ingredients || "").split(",").map(x => x.trim()).filter(Boolean), note: form.note || "" };
    const seen = [...sr.texts, form.desc, form.short].map(x => String(x || "").trim()).filter(Boolean).slice(-15);
    const done = (vars, src, miss = "") => {
      setAiBusy(false);
      if (!vars.length) { setAiErr("Наставник ответил невнятно. Попробуй ещё раз"); return; }
      descSeen.current = { texts: [...sr.texts, ...vars.map(v => v.text)].slice(-20), round: round + 1 };
      setAiVariants(vars); setAiWeb(src || []); setAiMiss(miss); vibrate("success");
    };
    const plain = (miss) => {
      setAiBusy("ai");
      fnFetch("ai-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY, Authorization: "Bearer " + SUPABASE_KEY },
        body: JSON.stringify({ token: saToken(), messages: [{ role: "user", content: descPrompt({ restaurant, dish, seen, round }) }] }),
      }).then(r => r.json()).then(j => {
        if (j && j.ok && j.reply) done(descParse(j.reply, round, seen), [], miss);
        else { setAiBusy(false); setAiErr("Наставник не ответил. Попробуй ещё раз"); }
      }).catch(() => { setAiBusy(false); setAiErr("Нет связи с Наставником"); });
    };
    // v155: с запасным путём через /api/wine-import (lib/ai-web.js: webPost); не вышло — причина под вариантами
    webPost({ token: saToken(), mode: "desc", restaurant, round, seen, dish }).then(w => {
        if (w && w.ok && Array.isArray(w.variants) && w.variants.length) done(descParse(JSON.stringify(w.variants), round, seen), w.sources);
        else plain(String((w && (w.message || (w.status ? "сервер ответил кодом " + w.status + (w.why ? " (" + w.why + ")" : "") : w.error))) || "поиск не ответил"));
      }, () => plain("нет связи с сервером"));
  };

  if (form) {
    const toggleAl = (al) => setForm(f => { const cur = Array.isArray(f.allergens) ? f.allergens : []; return { ...f, allergens: cur.includes(al) ? cur.filter(x => x !== al) : [...cur, al] }; });
    // Доп. 135: сжали на телефоне → отправили в Storage → в блюде остаётся ссылка.
    // Не получилось (функция не развёрнута, нет сети) — base64 в localStorage, как раньше.
    const onPhoto = (e) => {
      const file = e.target.files && e.target.files[0]; e.target.value = "";
      if (!file) return;
      // Доп. 278: несколько фото подряд — ответ первой загрузки приходил, когда открыто уже
      // другое блюдо, и перетирал форму объектом без аллергенов → падение на allergens.includes.
      // Теперь ответ принимается, только если открыта та же карточка.
      const myId = form.id || ("d" + Date.now());
      const mine = (f) => f && (f.id || myId) === myId;
      readPhoto(file, (data) => {
        setForm(f => (mine(f) ? { ...f, img: data } : f));
        setPhotoState("uploading");
        fnFetch("photo-upload", {
          method: "POST",
          headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY, Authorization: "Bearer " + SUPABASE_KEY },
          body: JSON.stringify({ token: saToken(), restaurant, dishId: myId, image: data }),
        }).then(r => r.json()).then(j => {
          if (j && j.ok && j.url) { setForm(f => (mine(f) ? { ...f, img: sbIn(j.url) } : f)); setPhotoState(f2 => (f2 === "uploading" ? "cloud" : f2)); }
          else setPhotoState(f2 => (f2 === "uploading" ? "local" : f2));
        }).catch(() => setPhotoState(f2 => (f2 === "uploading" ? "local" : f2)));
      });
    };
    // Доп. 163: рабочая форма — разделы, состав чипами, подсказки аллергенов, липкие кнопки
    const secLabel = (t) => <div style={{ ...labelStyle(13.5), color: gold, margin: "14px 2px 8px" }}>{t}</div>;
    const ingList = String(form.ingredients || "").split(",").map(x => x.trim()).filter(Boolean);
    const setIng = (arr) => setForm(f => ({ ...f, ingredients: arr.join(", ") }));
    const addIng = (raw) => { const parts = String(raw || "").split(",").map(x => x.trim()).filter(Boolean); if (parts.length) setIng([...ingList, ...parts.filter(x => !ingList.includes(x))]); };
    const hints = suggestAllergens(ingList, form.allergens);
    const cats = [...CAT_ORDER, ...[...new Set([...list, ...(shared || []), ...(RESTAURANT_MENUS[restaurant] || [])].map(d => normCat(d.cat)).filter(Boolean))].filter(c => !CAT_ORDER.some(x => x.toLowerCase() === c.toLowerCase()))];
    const chip = (on, danger) => ({ padding: "6px 11px", borderRadius: 9, fontSize: 12.5, cursor: "pointer", flexShrink: 0, whiteSpace: "nowrap",
      border: `1px solid ${on ? (danger ? red : gold) : gold + "55"}`, background: on ? (danger ? "rgba(224,120,120,0.15)" : pcolor("rgba(214,178,102,0.16)")) : "transparent", color: on ? (danger ? red : textColor) : T.modSub.color });
    const canSave = !!String(form.name || "").trim();
    const isEdit = !!form.id && list.some(d => d.id === form.id);
    return (
      <div style={T.screen} className="sa-screen">
        {Head(form.id ? "Изменить блюдо" : "Новое блюдо")}
        <div style={{ padding: "6px 16px 130px" }}>
          {secLabel("Фото")}
          {form.img
            ? <div style={{ position: "relative", marginBottom: 4 }}>
                <img src={form.img} alt="" loading="lazy" decoding="async" style={{ width: "100%", height: 160, objectFit: "cover", borderRadius: 14, display: "block", border: `1px solid ${gold}44` }} />
                <div onClick={() => setForm(f => ({ ...f, img: "" }))} {...onActivate(() => setForm(f => ({ ...f, img: "" })))} style={{ position: "absolute", top: 8, right: 8, width: 28, height: 28, borderRadius: 14, background: "rgba(0,0,0,0.55)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", fontSize: 14 }}>✕</div>
                {photoState && <div style={{ position: "absolute", left: 8, bottom: 8, fontSize: 11, padding: "3px 8px", borderRadius: 999, background: "rgba(0,0,0,0.55)", color: photoState === "local" ? "#F0B37A" : "#EFE4C8" }}>
                  {photoState === "uploading" ? "Отправляю в облако…" : photoState === "cloud" ? "В облаке, видно всем" : "Только на этом телефоне"}
                </div>}
                <label style={{ position: "absolute", right: 8, bottom: 8, fontSize: 11, padding: "4px 10px", borderRadius: 999, background: "rgba(0,0,0,0.55)", color: "#EFE4C8", cursor: "pointer" }}>Заменить<input type="file" accept="image/*" onChange={onPhoto} style={{ display: "none" }} /></label>
              </div>
            : <label style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, padding: "20px 13px", borderRadius: 14, border: `1.5px dashed ${gold}77`, color: T.para?.color, fontSize: 14, cursor: "pointer" }}>
                {GAME_SVG.cards(gold, 18)} Снять или выбрать фото
                <input type="file" accept="image/*" onChange={onPhoto} style={{ display: "none" }} />
              </label>}

          {secLabel("Основное")}
          <EditorField inputSt={inputSt} textColor={textColor} a11y={a11y} placeholder="Название блюда *" value={form.name} onChange={v => setForm(f => ({ ...f, name: v }))} style={{ fontSize: 16, fontFamily: "Georgia, serif" }} />
          {/* v80 (Доп. 393): как произносить — ударение «+» перед гласной или заглавной гласной; на карточке — со знаком ударения */}
          <EditorField inputSt={inputSt} textColor={textColor} a11y={a11y} placeholder="Как произносить: «+» перед ударной гласной, например бурр+ата" value={form.say || ""} onChange={v => setForm(f => ({ ...f, say: v }))} />
          {String(form.say || "").trim() ? (
            <div data-say-preview="" style={{ fontSize: 12.5, color: T.modSub.color, margin: "-4px 2px 10px", lineHeight: 1.45 }}>
              {hasStress(form.say) ? <>На карточке: <b style={{ color: textColor, fontFamily: "Georgia, serif", fontSize: 14 }}>{stressText(form.say)}</b></> : "Отметь ударение: «+» перед гласной (бурр+ата) или заглавной гласной (буррАта)"}
            </div>
          ) : null}
          <div className="sa-hscroll" style={{ display: "flex", gap: 6, overflowX: "auto", padding: "2px 0 8px", WebkitOverflowScrolling: "touch" }}>
            {cats.map(c => <span key={c} style={chip(normCat(form.cat).toLowerCase() === c.toLowerCase())} onClick={() => setForm(f => ({ ...f, cat: normCat(f.cat).toLowerCase() === c.toLowerCase() ? "" : c }))}>{c}</span>)}
            <span style={chip(!!form.cat && !cats.some(c => c.toLowerCase() === normCat(form.cat).toLowerCase()))} onClick={() => { const v = window.prompt("Название раздела", form.cat || ""); if (v != null) setForm(f => ({ ...f, cat: v.trim() })); }}>＋ свой раздел</span>
          </div>
          {form.cat && !cats.some(c => c.toLowerCase() === normCat(form.cat).toLowerCase()) && <div style={{ fontSize: 12.5, color: T.modSub.color, margin: "-4px 2px 8px" }}>Раздел: <b style={{ color: textColor }}>{form.cat}</b></div>}

          {secLabel("Состав и аллергены")}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
            {ingList.map((x, i) => (
              <span key={i} style={{ ...chip(true), display: "inline-flex", alignItems: "center", gap: 6, paddingRight: 8 }}>
                {x}<span onClick={() => setIng(ingList.filter((_, k) => k !== i))} style={{ opacity: 0.7, fontSize: 12.5 }}>✕</span>
              </span>
            ))}
          </div>
          <input className="sa-field" data-lens-field="" style={{ ...inputSt, marginBottom: 4 }} placeholder={ingList.length ? "Ещё ингредиент: Enter или запятая" : "Ингредиент: Enter или запятая"}
            onKeyDown={e => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); addIng(e.currentTarget.value); e.currentTarget.value = ""; } }}
            onBlur={e => { if (e.currentTarget.value.trim()) { addIng(e.currentTarget.value); e.currentTarget.value = ""; } }}
            onChange={e => { if (e.target.value.includes(",")) { addIng(e.target.value); e.target.value = ""; } }} />
          <div style={{ fontSize: 11, color: T.modSub.color, margin: "0 2px 10px" }}>Можно вставить весь состав через запятую, он разложится на чипы.</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
            {ALLERGENS_LIST.map(al => <span key={al} style={chip((form.allergens || []).includes(al), true)} onClick={() => toggleAl(al)} {...onActivate(() => toggleAl(al))}>{allergenLabel(al)}</span>)}
          </div>
          {hints.length > 0 && (
            <div className="sa-fadein" style={{ ...glass(T), padding: "10px 12px", marginBottom: 4, borderColor: red + "66" }}>
              <div style={{ ...labelStyle(13.5), color: red, marginBottom: 6 }}>Проверь аллергены</div>
              {hints.map(h => (
                <div key={h.allergen} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5, color: T.para?.color, marginBottom: 6 }}>
                  <span style={{ flex: 1 }}>В составе «{h.because}…»: похоже на <b style={{ color: red }}>{h.allergen}</b></span>
                  <span style={{ ...chip(false), padding: "4px 10px", color: red, borderColor: red + "88" }} onClick={() => toggleAl(h.allergen)}>Добавить</span>
                </div>
              ))}
            </div>
          )}

          {secLabel("Для гостя")}
          <EditorField inputSt={inputSt} textColor={textColor} a11y={a11y} placeholder="Одной фразой: первое, что говорит официант (необязательно)" value={form.short || ""} onChange={v => setForm(f => ({ ...f, short: v }))} style={{ fontStyle: "italic" }} />
          <EditorField inputSt={inputSt} textColor={textColor} a11y={a11y} placeholder="Эталонное «вкусное описание» для гостя" value={form.desc} onChange={v => setForm(f => ({ ...f, desc: v }))} rows={3} />
          <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "-4px 0 10px" }}>
            <span data-menu-desc-ai={aiBusy || (aiVariants.length ? "more" : "")} onClick={aiDescribe} {...onActivate(aiDescribe)} style={{ padding: "6px 12px", borderRadius: 999, fontSize: 12.5, cursor: canSave ? "pointer" : "default", border: `1px solid ${gold}88`, color: gold, opacity: canSave && !aiBusy ? 1 : 0.5 }}>{aiBusy === "web" ? "Ищу идеи в интернете…" : aiBusy ? "Наставник пишет…" : aiVariants.length ? "Ещё пять вариантов" : "Пять вариантов описания"}</span>
            {aiErr && <span style={{ fontSize: 12.5, color: red }}>{aiErr}</span>}
          </div>
          {aiVariants.length > 0 && (
            <div className="sa-fadein" data-menu-desc-variants={aiVariants.length} style={{ ...glass(T), padding: "10px 12px", marginBottom: 12 }}>
              <div style={{ ...labelStyle(13.5), color: gold, marginBottom: 8 }}>Выбери, потом поправишь</div>
              {aiVariants.map((x, i) => { const v = x.text, on = form.desc === v || form.short === v; return (
                <div key={i} data-menu-desc-variant={x.angle || i} style={{ padding: "9px 11px", borderRadius: 12, marginBottom: 6, fontSize: 14, lineHeight: 1.5, color: T.para?.color, border: `1px solid ${on ? gold : gold + "33"}`, background: on ? pcolor("rgba(214,178,102,0.12)") : "transparent" }}>
                  {x.label ? <div data-menu-desc-angle="" style={{ ...labelStyle(12), color: gold, marginBottom: 3 }}>{x.label}</div> : null}
                  <div onClick={() => { setForm(f => ({ ...f, desc: v })); vibrate("light"); }} {...onActivate(() => setForm(f => ({ ...f, desc: v })))} style={{ cursor: "pointer" }}><span style={{ color: gold, marginRight: 6 }}>{i + 1}.</span>{v}</div>
                  <div style={{ display: "flex", gap: 12, marginTop: 6, fontSize: 12.5 }}>
                    <span data-menu-desc-use="desc" onClick={() => { setForm(f => ({ ...f, desc: v })); vibrate("light"); }} style={{ color: gold, cursor: "pointer" }}>→ в описание</span>
                    <span data-menu-desc-use="short" onClick={() => { setForm(f => ({ ...f, short: v })); vibrate("light"); }} style={{ color: gold, cursor: "pointer" }}>→ одной фразой</span>
                  </div>
                </div>); })}
              {aiWeb.length ? (
                <div data-menu-desc-web={aiWeb.length} style={{ fontSize: 12.5, color: T.modSub.color, lineHeight: 1.5, marginTop: 4 }}>Идеи из интернета: {oneSite(aiWeb).map((x, k) => (
                  <React.Fragment key={k}>{k ? " · " : ""}<button type="button" data-menu-desc-src={x.url} title={x.title || x.url} onClick={() => openOut(x.url)}
                    style={{ background: "none", border: "none", padding: 0, color: gold, font: "inherit", textDecoration: "underline", textUnderlineOffset: 2, cursor: "pointer" }}>{siteOf(x.url)}</button></React.Fragment>))}</div>) : null}
              {aiMiss ? <div data-menu-desc-miss="" title={aiMiss} style={{ fontSize: 12.5, color: T.modSub.color, lineHeight: 1.5, marginTop: 4 }}>Без интернета: поиск сейчас не ответил ({aiMiss.replace(/\s+/g, " ").slice(0, 140)})</div> : null}
            </div>
          )}
          <EditorField inputSt={inputSt} textColor={textColor} a11y={a11y} placeholder="Сочетание (вино, напитки)" value={form.pairing} onChange={v => setForm(f => ({ ...f, pairing: v }))} />
          {/* Доп. 266: КБЖУ вручную — цифры из ведомости можно подставить и поправить */}
          {(() => {
            const table = nutritionOf(form.name);
            const cell = (key, ph, w) => (
              <input inputMode="decimal" placeholder={ph} value={form[key] ?? ""} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
                data-lens-field="" style={{ ...inputSt, width: w, flex: "none", textAlign: "center", padding: "9px 4px", marginTop: 2 }} />
            );
            const fill = () => { if (!table) return; setForm(f => ({ ...f, out: table.out, kcal: table.kcal, prot: table.p, fat: table.f, carb: table.c })); vibrate("success"); };
            const clear = () => { setForm(f => ({ ...f, out: "", kcal: "", prot: "", fat: "", carb: "" })); vibrate("light"); };
            const own = String(form.kcal ?? "").trim() !== "";
            return (
              <div style={{ marginTop: 10 }}>
                <div style={{ ...labelStyle(13), color: gold, marginBottom: 6 }}>КБЖУ на порцию</div>
                <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                  {cell("out", "г", 58)}{cell("kcal", "ккал", 66)}{cell("prot", "Б", 52)}{cell("fat", "Ж", 52)}{cell("carb", "У", 52)}
                </div>
                <div style={{ display: "flex", gap: 12, marginTop: 6, fontSize: 12.5, flexWrap: "wrap", alignItems: "center" }}>
                  {table && !own && <span onClick={fill} {...onActivate(fill)} style={{ color: gold, cursor: "pointer" }}>Подставить из ведомости: {nutritionLine(table)}</span>}
                  {table && own && <span onClick={fill} {...onActivate(fill)} style={{ color: gold, cursor: "pointer" }}>Вернуть как в ведомости</span>}
                  {own && <span onClick={clear} {...onActivate(clear)} style={{ color: red, cursor: "pointer" }}>Очистить</span>}
                  {!table && !own && <span style={{ color: T.modSub.color }}>В ведомости этого блюда нет. Впиши руками, если нужно</span>}
                </div>
              </div>
            );
          })()}
          <EditorField inputSt={inputSt} textColor={textColor} a11y={a11y} placeholder="Важно знать (прожарки, подача, выход в граммах…)" value={form.note} onChange={v => setForm(f => ({ ...f, note: v }))} rows={2} />
          <EditorField inputSt={inputSt} textColor={textColor} a11y={a11y} placeholder={"Гость спрашивает: по строке «Вопрос — ответ», например:\nМожно без лука? — Да, скажи кухне при заказе"} value={form.faq || ""} onChange={v => setForm(f => ({ ...f, faq: v }))} rows={2} />

          {/* v80 (Доп. 393): голос шефа и сомелье — запись уходит в облако сразу, в блюде остаётся ссылка; команда
              услышит её после «Сохранить» и «Опубликовать», как фото */}
          {secLabel("Голос шефа и сомелье")}
          <div style={{ fontSize: 12, color: T.modSub.color, margin: "-4px 2px 10px", lineHeight: 1.45 }}>Команда услышит запись в карточке блюда после «Сохранить» и «Опубликовать», как фото.</div>
          {Object.keys(VOICE_KINDS).map(k => (
            <VoiceRecorder key={k} kind={k} value={(form.voice || {})[k] || null} restaurant={restaurant} dishId={form.id || "new-" + String(form.name || "").trim().slice(0, 24)}
              gold={gold} red={red} text={textColor} sub={T.modSub.color} a11y={a11y} inputSt={inputSt}
              onChange={(val) => setForm(f => { const v = { ...(f.voice || {}) }; if (val) v[k] = val; else delete v[k]; return { ...f, voice: v }; })} />
          ))}
        </div>
        {/* запас снизу: последнее поле можно поднять выше полосы кнопок */}
        <div aria-hidden="true" style={{ height: 160 }} />
        {/* липкие кнопки — под рукой; пока печатаешь — уезжают вниз, чтобы не закрывать поле */}
        <div className="sa-colbar" style={{ position: "fixed", left: 0, right: 0, bottom: 0, padding: "10px 16px calc(12px + env(safe-area-inset-bottom, 0px))", zIndex: 30,
          transform: typingMenu ? "translateY(120%)" : "none", transition: "transform .25s ease",
          background: a11y ? "rgba(245,238,222,0.92)" : bsurf("rgba(21,17,11,0.92)"), borderTop: `1px solid ${gold}33`, backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)" }}>
          <div style={{ display: "flex", gap: 10 }}>
            <button className="sa-btn" data-lens-btn="soft" style={{ ...T.doneBtn, background: "transparent", border: `1px solid ${gold}66`, color: textColor, flex: 1 }} onClick={() => setForm(null)}>Отмена</button>
            <button className="sa-btn" data-lens-btn="soft" style={{ ...T.doneBtn, background: "transparent", border: `1px solid ${gold}88`, color: gold, flex: 1, opacity: canSave ? 1 : 0.5 }} disabled={!canSave} onClick={() => { setPreview2(true); vibrate("light"); }}>Как увидит официант</button>
            <button className="sa-btn" data-lens-btn="main" style={{ ...T.doneBtn, background: gold, flex: 1.4, opacity: canSave ? 1 : 0.5 }} disabled={!canSave} onClick={save}>{isEdit ? "Сохранить" : "Добавить в меню"}</button>
          </div>
          {!isEdit && <div style={{ textAlign: "center", marginTop: 8 }}><span style={{ fontSize: 12.5, color: gold, cursor: canSave ? "pointer" : "default", opacity: canSave ? 1 : 0.4 }} onClick={() => { if (!canSave) return; save(); setTimeout(() => setForm({ ...empty, cat: form.cat }), 0); }}>Сохранить и добавить ещё{form.cat ? ` в «${form.cat}»` : ""} ›</span></div>}
        </div>
        {preview2 && (() => {
          const d = { ...form, ingredients: ingList };
          return (
            <div onClick={() => setPreview2(false)} style={{ position: "fixed", inset: 0, zIndex: 60, background: "rgba(0,0,0,0.55)", display: "flex", alignItems: "center", justifyContent: "center", padding: 18, paddingTop: "max(18px, var(--sa-st, 0px))" }}>
              <div onClick={e => e.stopPropagation()} className="sa-fadein" style={{ width: "100%", maxWidth: 420 }}>
                <div style={{ textAlign: "center", ...labelStyle(13.5), color: "#EFE4C8", marginBottom: 8 }}>Так увидит официант · переверни тапом</div>
                <PreviewCard d={d} T={T} gold={gold} red={red} glass={glass} />
                <button className="sa-btn" data-lens-btn="main" onClick={() => setPreview2(false)} style={{ ...T.doneBtn, width: "100%", marginTop: 12, background: gold }}>Вернуться к правке</button>
              </div>
            </div>
          );
        })()}
      </div>
    );
  }

  return (
    <div style={T.screen} className="sa-screen">
      {Head("Редактор меню")}
      {preview ? (
        <div style={{ padding: "10px 16px 24px" }}>
          <div style={{ ...glass(T), padding: "14px 15px", marginBottom: 12 }}>
            <div style={{ ...labelStyle(13.5), color: gold, marginBottom: 6 }}>AI разобрал PDF · проверь до добавления</div>
            <div style={{ fontSize: 14, color: T.para?.color, lineHeight: 1.55 }}>Нашёл блюд: <b style={{ color: gold }}>{preview.length}</b>. Разделы и аллергены можно поправить прямо здесь: тап по чипу. Блюда без аллергенов подсвечены: ИИ мог их пропустить, а у стола это дорого.</div>
            {importShort > 0 && <div data-import-short={importShort} style={{ fontSize: 13, color: gold, lineHeight: 1.5, marginTop: 6 }}>Подробности не дочитались: {importShort}. Эти блюда добавятся с названием и разделом, остальное заполни по PDF.</div>}
          </div>
          {(() => {
            const catsAll = [...CAT_ORDER, ...[...new Set(preview.map(d => normCat(d.cat)).filter(Boolean))].filter(c => !CAT_ORDER.some(x => x.toLowerCase() === c.toLowerCase()))];
            const upd = (i, patch) => setPreview(pv => pv.map((d, k) => k === i ? { ...d, ...patch } : d));
            return preview.map((d, i) => {
              const als = Array.isArray(d.allergens) ? d.allergens : [];
              const ings = Array.isArray(d.ingredients) ? d.ingredients : String(d.ingredients || "").split(",").map(x => x.trim()).filter(Boolean);
              const hints = suggestAllergens(ings, als);
              const noAl = !als.length;
              return (
                <div key={i} style={{ ...glass(T), padding: "11px 14px", marginBottom: 8, borderColor: noAl ? red + "66" : undefined }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <div style={{ ...T.modTitle, flex: 1 }}>{d.name || "Без названия"}</div>
                    <span onClick={() => setPreview(pv => pv.filter((_, k) => k !== i))} style={{ color: red, cursor: "pointer", padding: "2px 6px" }}>✕</span>
                  </div>
                  <div style={{ ...T.modSub, whiteSpace: "normal", marginTop: 2 }}>{ings.slice(0, 6).join(", ") || "состав не распознан"}</div>
                  {d.short && <div data-import-short-dish style={{ fontSize: 12.5, color: gold, marginTop: 4 }}>{MENU_NO_DETAIL}</div>}
                  <div className="sa-hscroll" style={{ display: "flex", gap: 6, overflowX: "auto", padding: "8px 0 2px" }}>
                    {catsAll.map(c => <span key={c} onClick={() => upd(i, { cat: normCat(d.cat).toLowerCase() === c.toLowerCase() ? "" : c })} style={{ padding: "4px 10px", borderRadius: 999, fontSize: 11, cursor: "pointer", flexShrink: 0, whiteSpace: "nowrap", border: `1px solid ${normCat(d.cat).toLowerCase() === c.toLowerCase() ? gold : gold + "44"}`, background: normCat(d.cat).toLowerCase() === c.toLowerCase() ? pcolor("rgba(214,178,102,0.16)") : "transparent", color: normCat(d.cat).toLowerCase() === c.toLowerCase() ? textColor : T.modSub.color }}>{c}</span>)}
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 6 }}>
                    {ALLERGENS_LIST.map(al => { const on = als.includes(al); return <span key={al} onClick={() => upd(i, { allergens: on ? als.filter(x => x !== al) : [...als, al] })} style={{ padding: "4px 9px", borderRadius: 999, fontSize: 11, cursor: "pointer", border: `1px solid ${on ? red : gold + "44"}`, background: on ? "rgba(224,120,120,0.15)" : "transparent", color: on ? red : T.modSub.color }}>{allergenLabel(al)}</span>; })}
                  </div>
                  {hints.length > 0 && <div style={{ fontSize: 12.5, color: red, marginTop: 6 }}>Проверь: в составе «{hints[0].because}…», похоже на {hints.map(h => h.allergen).join(", ")}</div>}
                  {noAl && !hints.length && <div style={{ fontSize: 12.5, color: T.modSub.color, marginTop: 6 }}>Аллергенов не найдено. Если так и есть, всё в порядке.</div>}
                </div>
              );
            });
          })()}
          <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
            <button className="sa-btn" data-lens-btn="soft" style={{ ...T.doneBtn, flex: 1, background: "transparent", border: `1px solid ${gold}88`, color: textColor }} onClick={() => setPreview(null)}>Отмена</button>
            <button className="sa-btn sa-btn-pulse" style={{ ...T.doneBtn, flex: 1, background: green, color: "#fff" }} onClick={acceptImport} disabled={!preview.length}>Добавить ({preview.length}) ✓</button>
          </div>
        </div>
      ) : (<>
      <div style={{ padding: "10px 16px 0" }}>
        {/* Доп. 166: шапка со статусом — менеджер всегда видит, что делать дальше */}
        {(() => {
          const teamCount = list.length + orphanShared.length;
          const stopped = [...list, ...orphanShared].filter(d => d.stop).length;
          let pubAt = 0; try { pubAt = Number(localStorage.getItem("sa_menu_pub_" + restaurant) || 0); } catch (e) {}
          const ago = pubAt ? (() => { const m = Math.round((Date.now() - pubAt) / 60000); return m < 1 ? "только что" : m < 60 ? `${m} мин назад` : m < 1440 ? `${Math.round(m / 60)} ч назад` : `${Math.round(m / 1440)} дн назад`; })() : null;
          return (
            <div style={{ ...glass(T), padding: "14px 15px", marginBottom: 10 }}>
              <div style={{ ...labelStyle(13.5), color: gold, marginBottom: 6 }}>Меню команды · {restaurant}</div>
              {/* v230 (Доп. 556): «в стопе» в «Для чтения» — тёмным красным (#E07878 на светлом — контраст 2,6) */}
              <div style={{ fontFamily: "Georgia, serif", fontSize: 21, color: textColor, lineHeight: 1.2 }}>{teamCount} {teamCount % 10 === 1 && teamCount % 100 !== 11 ? "блюдо" : teamCount % 10 >= 2 && teamCount % 10 <= 4 && (teamCount % 100 < 12 || teamCount % 100 > 14) ? "блюда" : "блюд"}{stopped ? <span style={{ color: a11y ? "#A4452A" : red, fontSize: 14 }}> · в стопе {stopped}</span> : null}</div>
              <div style={{ fontSize: 12.5, color: unpublished ? gold : T.modSub.color, marginTop: 4 }}>
                {unpublished ? `${unpublished} ${unpublished === 1 ? "изменение ждёт" : unpublished < 5 ? "изменения ждут" : "изменений ждут"} публикации. Команда видит старую версию` : ago ? `Опубликовано ${ago}, команда видит актуальное` : "Ещё не публиковалось, команда видит примеры"}
              </div>
              <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
                {unpublished
                  ? <button className="sa-btn sa-btn-pulse" style={{ ...T.doneBtn, flex: 1.5, background: green, color: "#fff", opacity: pubBusy ? 0.55 : 1 }} onClick={publish} disabled={pubBusy}>{pubBusy ? "Отправляю…" : `Опубликовать · ${unpublished}`}</button>
                  : <button className="sa-btn" data-lens-btn="main" style={{ ...T.doneBtn, flex: 1.5, background: gold }} onClick={() => setForm({ ...empty })}>+ Добавить блюдо</button>}
                {unpublished
                  ? <button className="sa-btn" data-lens-btn="soft" style={{ ...T.doneBtn, flex: 1, background: "transparent", border: `1px solid ${gold}88`, color: textColor }} onClick={() => setForm({ ...empty })}>+ Блюдо</button>
                  : <label className="sa-btn" data-lens-btn="soft" style={{ ...T.doneBtn, flex: 1, background: "transparent", border: `1.5px dashed ${gold}88`, color: T.para?.color, textAlign: "center", cursor: "pointer", opacity: importing ? 0.55 : 1 }}>
                      {importLabel("Из файла")}
                      <input type="file" accept={MENU_FILE_ACCEPT} onChange={onPdf} disabled={importing} style={{ display: "none" }} />
                    </label>}
              </div>
              {!unpublished && !importing ? <div data-import-hint="" style={{ fontSize: 11.5, color: T.modSub.color, marginTop: 7, textAlign: "right" }}>{MENU_FILE_HINT}</div> : null}
              {unpublished ? (
                <label className="sa-btn" style={{ display: "block", textAlign: "center", marginTop: 8, fontSize: 12.5, color: T.modSub.color, cursor: "pointer" }}>
                  {importLabel("Импорт из файла: PDF или Word")}
                  <input type="file" accept={MENU_FILE_ACCEPT} onChange={onPdf} disabled={importing} style={{ display: "none" }} />
                </label>
              ) : null}
            </div>
          );
        })()}
        {(storageFull || localPhotos.length > 0 || lostPhotos.length > 0 || recoverable.length > 0) && (
          <div className="sa-fadein" style={{ ...glass(T), padding: "11px 13px", marginBottom: 10, borderColor: storageFull || lostPhotos.length ? red + "77" : gold + "66" }}>
            <div style={{ ...labelStyle(13.5), color: storageFull || lostPhotos.length ? red : gold, marginBottom: 6 }}>{storageFull ? "Память приложения заполнена" : lostPhotos.length ? "Фото не сохранились" : "Фото только на телефоне"}</div>
            <div style={{ fontSize: 12.5, color: T.para?.color, lineHeight: 1.55 }}>
              {storageFull ? "Браузер даёт приложению ~5 МБ отдельно от памяти телефона, и фото-текст их забил. Блюда сохранены; фото, не ушедшие в облако, на диск не влезли. " : ""}
              {lostPhotos.length ? `${lostPhotos.length} ${lostPhotos.length === 1 ? "фото потерялось" : "фото потерялись"} при переполнении. ` : ""}
              {recoverable.length ? `${recoverable.length} из них есть в серверной копии, их можно вернуть в облако одним тапом. ` : lostPhotos.length ? "В серверной копии их нет, придётся переснять в редакторе. Новые фото уходят в облако сразу. " : ""}
              {localPhotos.length ? `${localPhotos.length} ${localPhotos.length === 1 ? "фото хранится" : "фото хранятся"} только на этом телефоне и весят память. Отправь их в облако: их увидит вся команда, а память освободится.` : ""}
            </div>
            {localPhotos.length > 0 && (
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 10 }}>
                <button className="sa-btn" data-lens-btn="main" style={{ ...T.doneBtn, background: gold, padding: "9px 14px", opacity: reupBusy ? 0.55 : 1 }} disabled={reupBusy} onClick={reuploadAll}>{reupBusy ? "Отправляю…" : `Отправить в облако (${localPhotos.length})`}</button>
                {reupMsg && <span style={{ fontSize: 12.5, color: /✓/.test(reupMsg) ? green : red, lineHeight: 1.4 }}>{reupMsg}</span>}
              </div>
            )}
            {recoverable.length > 0 && (
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 10 }}>
                <button className="sa-btn" style={{ ...T.doneBtn, background: green, color: "#fff", padding: "9px 14px", opacity: recBusy ? 0.55 : 1 }} disabled={recBusy} onClick={recoverFromServer}>{recBusy ? "Восстанавливаю…" : `Восстановить с сервера (${recoverable.length})`}</button>
              </div>
            )}
            {recMsg && <div style={{ fontSize: 12.5, color: /✓/.test(recMsg) ? green : red, marginTop: 6, lineHeight: 1.4 }}>{recMsg}</div>}
            {!localPhotos.length && reupMsg && <div style={{ fontSize: 12.5, color: green, marginTop: 6 }}>{reupMsg}</div>}
          </div>
        )}
        {pubMsg && <div style={{ marginTop: 8, fontSize: 12.5, lineHeight: 1.5, color: pubMsg.ok ? green : red }}>{pubMsg.text}</div>}
        {!pubMsg && unpublished > 0 && <div style={{ marginTop: 8, fontSize: 12.5, color: T.modSub.color }}>Команда пока видит старую версию: {unpublished} {unpublished === 1 ? "изменение ждёт" : unpublished < 5 ? "изменения ждут" : "изменений ждут"} публикации.</div>}
        {undo && (
          <div className="sa-fadein" style={{ ...glass(T), marginTop: 10, padding: "10px 13px", display: "flex", alignItems: "center", gap: 10, fontSize: 12.5, color: T.para?.color }}>
            <span style={{ flex: 1 }}>«{undo.name}» удалено</span>
            <span style={{ color: gold, fontWeight: "bold", cursor: "pointer" }} onClick={restoreRemoved} {...onActivate(restoreRemoved)}>Вернуть</span>
          </div>
        )}
        {(list.length + orphanShared.length + sampleList.length) > 6 && (
          <div style={{ marginTop: 12 }}>
            <input className="sa-field" value={eq} onChange={e => setEq(e.target.value)} placeholder="Найти блюдо в редакторе…" data-lens-field="" style={{ ...inputSt, marginBottom: 8, padding: "9px 12px", fontSize: 14 }} {...SEARCH_ATTRS} />
            <div className="sa-hscroll" style={{ display: "flex", gap: 6, overflowX: "auto", paddingBottom: 2 }}>
              {[{ cat: "", n: list.length + orphanShared.length + sampleList.length }, ...groupByCat([...list, ...orphanShared, ...sampleList]).map(g => ({ cat: g.cat, n: g.items.length }))].map(g => (
                <span key={g.cat || "_all"} data-lens-btn={(g.cat || "") === ecat ? "tab" : "soft"} data-lens-ink="" onClick={() => setEcat(g.cat === ecat ? "" : g.cat)} style={{ padding: "4px 10px", borderRadius: 999, fontSize: 11, cursor: "pointer", flexShrink: 0, whiteSpace: "nowrap", border: `1px solid ${ecat === g.cat ? gold : gold + "55"}`, background: ecat === g.cat ? pcolor("rgba(214,178,102,0.16)") : "transparent", color: ecat === g.cat ? textColor : T.modSub.color }}>{g.cat || "Все"} · {g.n}</span>
              ))}
            </div>
          </div>
        )}
        {importErr && <div style={{ marginTop: 8, fontSize: 12.5, lineHeight: 1.5, color: red }}>{importErr}</div>}
        {orphanShared.length > 0 && (
          <div style={{ ...glass(T), padding: "13px 14px", marginTop: 12, fontSize: 12.5, color: T.para?.color, lineHeight: 1.55 }}>
            На сервере команды есть блюда, которых нет в твоём редакторе: <b style={{ color: gold }}>{orphanShared.length}</b>. Их нельзя изменить или удалить, пока не заберёшь их сюда.
            <button className="sa-btn" data-lens-btn="soft" style={{ ...T.doneBtn, width: "100%", marginTop: 10, background: "transparent", border: `1px solid ${gold}88`, color: T.para?.color }}
              onClick={() => { setCustom({ ...custom, [restaurant]: [...list, ...orphanShared] }); vibrate("light"); }}
              {...onActivate(() => { setCustom({ ...custom, [restaurant]: [...list, ...orphanShared] }); })}>
              Забрать в редактор ({orphanShared.length})
            </button>
          </div>
        )}
        {hasSamples && (
        <div onClick={() => setHideSamples({ ...hideSamples, [restaurant]: samplesShown })} {...onActivate(() => setHideSamples({ ...hideSamples, [restaurant]: samplesShown }))}
          className="sa-card" data-lens-card=""
          style={{ ...glass(T), margin: "12px 0 4px", padding: "11px 13px", fontSize: 14, color: T.para?.color, cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
          <span>Примеры-заготовки в тренажёре{hs === undefined && (shared || []).length ? <span style={{ color: T.modSub.color, fontSize: 12.5 }}> · скрыты сами: есть меню команды</span> : null}</span>
          <b style={{ color: samplesShown ? "#5DBB8A" : red, flexShrink: 0 }}>{samplesShown ? "видны" : "скрыты"}</b>
        </div>
        )}
      </div>
      <div style={{ ...T.secTitle, ...labelStyle(tsize(13, 15)) }}>Свои блюда ({vis(list).length}{eq || ecat ? ` из ${list.length}` : ""})</div>
      <div style={{ padding: "0 14px 14px" }}>
        {!list.length && <div style={{ color: T.modSub.color, fontSize: 12.5, padding: "6px 4px" }}>Пока пусто. Добавь реальные блюда, и команда будет тренироваться на них.</div>}
        {groupByCat(vis(list)).map(g => (
          <div key={g.cat}>
            {list.length > 6 && <div style={{ ...labelStyle(13.5), color: gold, margin: "6px 2px 8px" }}>{g.cat} · {g.items.length}</div>}
            {g.items.map(d => {
              const changed = !sameAsServer(d);
              return (
                <div key={d.id} className="sa-card" data-lens-card="" style={{ ...T.modCard, margin: "0 0 10px", flexWrap: "wrap", opacity: d.stop ? 0.85 : 1 }}>
                  {d.img && <img src={d.img} alt="" loading="lazy" style={{ width: 44, height: 44, objectFit: "cover", borderRadius: 9, flexShrink: 0, filter: d.stop ? "grayscale(1)" : "none" }} />}
                  <div data-menu-edit={d.id} style={{ flex: 1, minWidth: 0 }} onClick={() => setForm({ img: "", ...d, name: String(d.name || ""), cat: String(d.cat || ""), ingredients: (d.ingredients || []).join(", ") })} {...onActivate(() => setForm({ img: "", ...d, name: String(d.name || ""), cat: String(d.cat || ""), ingredients: (d.ingredients || []).join(", ") }))}>
                    <div style={T.modTitle}>{d.name}{d.stop ? <span style={{ color: red, fontSize: 11, marginLeft: 8, letterSpacing: 1 }}>В СТОПЕ</span> : null}</div>
                    <div style={T.modSub}>{(d.ingredients || []).length} ингр. · {(d.allergens || []).length ? (d.allergens || []).length + " аллерг." : "аллергенов нет"}{changed ? " · не опубликовано" : ""}{isDataImg(d.img) ? " · фото на телефоне" : d.imgLostLocal && !d.img ? " · фото потеряно" : ""}</div>
                  </div>
                  <div style={{ padding: "6px 10px", cursor: "pointer", color: red, fontSize: 16 }} onClick={() => remove(d.id)} {...onActivate(() => remove(d.id))}>✕</div>
                  {/* Доп. 166: стоп · дубликат · порядок */}
                  <div style={{ flexBasis: "100%", display: "flex", gap: 6, paddingTop: 8, marginTop: 2, borderTop: `1px solid ${gold}22` }}>
                    <span onClick={() => toggleStop(d)} {...onActivate(() => toggleStop(d))} style={{ padding: "5px 10px", borderRadius: 999, fontSize: 11, cursor: "pointer", border: `1px solid ${d.stop ? red : gold + "55"}`, color: d.stop ? red : T.modSub.color, background: d.stop ? "rgba(224,120,120,0.12)" : "transparent" }}>{d.stop ? "Вернуть в меню" : "В стоп"}</span>
                    <span onClick={() => duplicate(d)} {...onActivate(() => duplicate(d))} style={{ padding: "5px 10px", borderRadius: 999, fontSize: 11, cursor: "pointer", border: `1px solid ${gold}55`, color: T.modSub.color }}>⧉ Дубликат</span>
                    <span style={{ marginLeft: "auto", display: "flex", gap: 4 }}>
                      <span onClick={() => moveIn(d, -1)} {...onActivate(() => moveIn(d, -1))} style={{ width: 30, height: 26, borderRadius: 9, border: `1px solid ${gold}55`, color: gold, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", fontSize: 12.5 }}>↑</span>
                      <span onClick={() => moveIn(d, 1)} {...onActivate(() => moveIn(d, 1))} style={{ width: 30, height: 26, borderRadius: 9, border: `1px solid ${gold}55`, color: gold, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", fontSize: 12.5 }}>↓</span>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>
      {/* Доп. 154: серверное меню и примеры — тоже поштучно: тап — править (копия уходит в свои), ✕ — удалить */}
      {orphanShared.length > 0 && (<>
        <div style={{ ...T.secTitle, ...labelStyle(tsize(13, 15)) }}>Меню команды на сервере ({orphanShared.length})</div>
        <div style={{ padding: "0 14px 14px" }}>
          <div style={{ color: T.modSub.color, fontSize: 12.5, padding: "0 4px 8px", lineHeight: 1.5 }}>По тапу поправишь (копия появится в своих), ✕ удалит. Изменения уйдут команде после «Опубликовать».</div>
          {vis(orphanShared).map(d => (
            <div key={d.id} className="sa-card" data-lens-card="" style={{ ...T.modCard, margin: "0 0 10px" }}>
              {d.img && <img src={d.img} alt="" loading="lazy" style={{ width: 44, height: 44, objectFit: "cover", borderRadius: 9, flexShrink: 0 }} />}
              <div data-menu-edit={d.id} style={{ flex: 1, minWidth: 0 }} onClick={() => editForeign(d)} {...onActivate(() => editForeign(d))}>
                <div style={T.modTitle}>{d.name}{d.stop ? <span style={{ color: red, fontSize: 11, marginLeft: 8, letterSpacing: 1 }}>В СТОПЕ</span> : null}</div>
                <div style={T.modSub}>{d.cat || "без категории"} · {(d.ingredients || []).length} ингр.</div>
              </div>
              <span onClick={() => toggleStop(d)} {...onActivate(() => toggleStop(d))} style={{ padding: "5px 9px", borderRadius: 999, fontSize: 11, cursor: "pointer", flexShrink: 0, border: `1px solid ${d.stop ? red : gold + "55"}`, color: d.stop ? red : T.modSub.color }}>{d.stop ? "Вернуть" : "В стоп"}</span>
              <div style={{ padding: "6px 10px", cursor: "pointer", color: red, fontSize: 16 }} onClick={() => deleteServer(d.id)} {...onActivate(() => deleteServer(d.id))}>✕</div>
            </div>
          ))}
        </div>
      </>)}
      {(deleted[restaurant] || []).length > 0 && (
        <div style={{ margin: "0 14px 14px", fontSize: 12.5, color: red, lineHeight: 1.5 }}>
          Помечено к удалению с сервера: {(deleted[restaurant] || []).length}. Нажми «Опубликовать», чтобы применить.
          <span style={{ color: gold, marginLeft: 8, cursor: "pointer" }} onClick={() => setDeleted({ ...deleted, [restaurant]: [] })}>Вернуть</span>
        </div>
      )}
      {archived.length > 0 && (<>
        <div style={{ ...T.secTitle, ...labelStyle(tsize(13, 15)) }}>Архив ({archived.length})</div>
        <div style={{ padding: "0 14px 14px" }}>
          <div style={{ color: T.modSub.color, fontSize: 12.5, padding: "0 4px 8px", lineHeight: 1.5 }}>Убранные позиции. Официанты и Наставник их не видят. «Вернуть» вернёт в меню, «Навсегда» удалит без возврата.</div>
          {archived.map(d => (
            <div key={d.id} className="sa-card" data-lens-card="" style={{ ...T.modCard, margin: "0 0 8px", opacity: 0.8 }}>
              {d.img && <img src={d.img} alt="" loading="lazy" style={{ width: 40, height: 40, objectFit: "cover", borderRadius: 9, flexShrink: 0, filter: "grayscale(1)" }} />}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={T.modTitle}>{d.name}</div>
                <div style={T.modSub}>{d.cat || "без раздела"}{d.archivedAt ? " · убрано " + new Date(d.archivedAt).toLocaleDateString("ru-RU", { day: "numeric", month: "short" }) : ""}</div>
              </div>
              <span onClick={() => unarchive(d.id)} {...onActivate(() => unarchive(d.id))} style={{ padding: "5px 10px", borderRadius: 999, fontSize: 11, cursor: "pointer", border: `1px solid ${green}88`, color: green, flexShrink: 0 }}>Вернуть</span>
              <span onClick={() => { if (window.confirm(`Удалить «${d.name}» навсегда?`)) destroy(d.id); }} {...onActivate(() => destroy(d.id))} style={{ padding: "5px 8px", fontSize: 11, cursor: "pointer", color: red, flexShrink: 0 }}>Навсегда</span>
            </div>
          ))}
        </div>
      </>)}
      {sampleList.length > 0 && (<>
        <div style={{ ...T.secTitle, ...labelStyle(tsize(13, 15)) }}>Примеры-заготовки ({sampleList.length})</div>
        <div style={{ padding: "0 14px 24px" }}>
          <div style={{ color: T.modSub.color, fontSize: 12.5, padding: "0 4px 8px", lineHeight: 1.5 }}>Учебные блюда для старта. По тапу переделаешь под своё, ✕ уберёт с этого телефона. После публикации меню команды они скроются сами.</div>
          {vis(sampleList).map(d => (
            <div key={d.id} className="sa-card" data-lens-card="" style={{ ...T.modCard, margin: "0 0 10px", opacity: 0.85 }}>
              {d.img && <img src={d.img} alt="" loading="lazy" style={{ width: 44, height: 44, objectFit: "cover", borderRadius: 9, flexShrink: 0 }} />}
              <div data-menu-edit={d.id} style={{ flex: 1, minWidth: 0 }} onClick={() => editForeign(d)} {...onActivate(() => editForeign(d))}>
                <div style={T.modTitle}>{d.name}</div>
                <div style={T.modSub}>{d.cat || "без категории"} · {(d.ingredients || []).length} ингр.</div>
              </div>
              <div style={{ padding: "6px 10px", cursor: "pointer", color: red, fontSize: 16 }} onClick={() => hideSample(d.id)} {...onActivate(() => hideSample(d.id))}>✕</div>
            </div>
          ))}
        </div>
      </>)}
      </>)}
    </div>
  );
}
