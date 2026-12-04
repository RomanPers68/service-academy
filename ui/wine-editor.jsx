// ui/wine-editor.jsx — v120 (Доп. 433): «Редактор вин» — умный, как редактор коктейлей.
//
// Владелец (31.10): «Сделаем такой же умный редактор, чтобы не только AI добавлял, а ещё и человек ручками всё это мог
// добавить». Каждое поле заполняется руками. AI помогает четырьмя путями (api/wine-import.js): «Заполнить по названию»
// в форме; «Импорт»: фото страницы карты (по странице за раз, можно несколько снимков), PDF, список названий текстом
// (по 15 за запрос). Что дописал AI, помечено «AI» и ждёт проверки: «Всё верно» в форме или «Верно» в списке (одно
// касание). Поле, исправленное руками, — проверено. Сохраняется в меню команды (menu_set), команда видит сразу.
// v122 (Доп. 435), владелец (31.10): «может в редактор добавим возможность загрузки фото бутылок?». Фото бутылки в форме:
// снимок ужимается до 700 px и уходит в хранилище (функция photo-upload, как у фото блюд и коктейлей), в записи — ссылка;
// «Заполнить по этикетке» — AI читает этикетку (снимок до 1800 px), у нового вина без названия — сразу после снимка.
// «Импорт» → «Фото бутылок»: пачка снимков, с каждого — вино с фото; что уже есть в карте без фото, получает фото и пустые
// поля с этикетки (lib/wine.js: bottlePlan, applyBottles).
// v123 (Доп. 436): «Проверка подряд» — не проверенные вина по одному на экран, что дописал AI, подсвечено; «Верно»,
// «Исправить» (форма), «Пропустить». Вход — из редактора и из тренировки («@review»): в тренировку идут только проверенные.
// У нового вина — addedAt (для «Новых вин» в тренировке).
// v124 (Доп. 437), владелец: «как мы сам редактор можем сделать более удобнее и красивее?» — сводка сверху (сколько вин,
// проверено N из M, «Проверка подряд», «Что дописать»: без фото, цены, фразы гостю, блюд — касание фильтрует список);
// форма по разделам с «заполнено N из M»; подсказки страны, региона и сорта (из своей карты и частые); «Сохранить и
// дальше» — следующее вино того же списка.
// v127 (Доп. 440): «Барная карта» — тот же редактор для крепкого (kind; вид напитка K — lib/drinks.js): вид, стиль,
// выдержка, крепость, порция (25, 40, 50 мл или своё число) и её цена, как подают, «Ходовое» (учить первым).
// v134 (Доп. 447), владелец (03.11, «Аберфелди 12» с красной строкой «Не получилось, попробуй ещё раз»): «если уже что-то
// заполнено, то AI не может дополнить?». Может: «Заполнить по названию» отдаёт AI, что уже вписано (lib/drinks.js: fillAsk),
// и AI дописывает только пустое; дописывать нечего, так и пишем, без запроса; после ответа строка «Дописано: …» или «AI не
// знает об этой позиции больше, чем уже вписано». Ответ без JSON (Vercel оборвал ожидание, сбой сервера) теперь словами, с
// кодом: «AI не успел ответить…», а не «Не получилось».
// v136 (Доп. 449): «Править» из карточки открывает форму сразу, с копии меню в телефоне, а в ней нет фото, снятых без
// хранилища (data:, так в демо), и поля могут быть старыми; «Сохранить» стирало фото. Пришло меню с сервера, форму ещё не
// трогали — форма из свежей записи; уже правят — подставляется фото; при сохранении фото записи не теряется, если не «Убрать».
// v151 (Доп. 475), владелец (13.11): «В справочнике есть барная карта, в ней уже добавлены вина и крепкие алкогольные напитки.
// Так вот, есть возможность мне помочь и заполнить недостающую информацию, опираясь на название того или иного напитка?
// Естественно без года урожая (его уже вручную вобью)». «Дописать пустое» в сводке: AI проходит по всей барной карте (вина и
// крепкое, сначала вид этого редактора) пачками по BULK_BATCH позиций, BULK_PAR запросов сразу (api/wine-import.js, mode
// "gaps") и пишет только в пустые поля, с пометкой «AI». Год урожая, объём, цены, порцию и «бокалом» не трогает (lib/drinks.js:
// BULK_SKIP). После каждого круга — сохранение: закрыли экран, остановили — готовое не пропадает. Что AI не знал, помнится
// (aiTried) и в следующий раз не спрашивается. В конце — «Проверка подряд» здесь и «Проверить крепкое ›» (onKind).
// v152 (Доп. 476), владелец (13.11): «Мы можем дать моему ассистенту выход в интернет, что бы он мог просмотреть или найти
// инфу которую он к примеру не знает?» — «Да, давай сделаем». «Поискать в интернете» — для позиций, о которых AI своих знаний
// не хватило («AI не нашёл»): по одной, BULK_PAR сразу (api/wine-import.js, "gaps" с web: true); нашлось — поля с пометкой
// «AI» и ссылки, откуда взято (видно в «Проверке подряд» и в форме); не нашлось — позиция больше не предлагается.
import { pcolor } from "../lib/palette.js";   // v236 (Доп. 562): цвета в палитре сотрудника (lib/palette.js)
import React from "react";
import { TasteEdit } from "./taste";   // v132: вкус по шкалам
import { titleParts } from "../lib/bar-view";   // v128: «Русское / Original» — в две строки
import { GOLD, labelStyle } from "./tokens";
import { onActivate, vibrate } from "../lib/utils";
import { SEARCH_ATTRS } from "../lib/search-field";   // v173 (Доп. 498): строка поиска без автозамены, клавиша «Найти»
import { rpc, saToken, SUPABASE_URL, SUPABASE_KEY, sbIn, fnFetch } from "../lib/supabase";
import { rememberSharedMenu, dishesOf } from "../lib/reference-context";
import { useTeamMenu, winesWord, BottleGlyph, WineThumb, useInnerTop } from "./wine-list";
import { WINE_COLORS, COLOR_GROUP, sweetsOf, GLASS_TYPES, TEMP_HINT, AI_FIELDS, FIELD_RU, wineRecords, withWine, withWines, withoutWine, normWine, mergeAi,
  touched, confirmWine, unchecked, wineTitle, wineLine, winePrice, groupByColor, findWines, sameWine, splitNames, bottlePlan, applyBottles, normName, uncheckedQueue, reviewRows,
  GAPS, gapTest, gapCounts, FORM_PARTS, partFill, fieldHints } from "../lib/wine";
import { drinkOf, bulkAsk, bulkPlan, bulkTotal, bulkJobs, bulkApply, webAsk, webPlan, webApply } from "../lib/drinks";   // v127: вина и крепкое; v151: «Дописать пустое»; v152: интернет
import { siteOf, oneSite } from "../lib/ai-web";   // v152: ссылки «Нашлось в интернете»
import { SPIRIT_CATS, SERVE_MODES, SPIRIT_GLASSES, PORTIONS, TEMP_HINT_SP } from "../lib/spirit";
import { apiFetch } from "../lib/api-fetch";   // v207 (Доп. 533): AI-функции — через Supabase, Vercel — запасной
import { DOC_ACCEPT, DOC_TEXT_MAX, fileKind, fileText } from "../lib/file-kind";   // v209 (Доп. 535): карта из Word
import { docErr } from "../lib/docx-text";
import { bsurf } from "../lib/backdrop.js";   // v250 (Доп. 576): плотный тёплый фон — под графит и чёрный

const SERIF = "Georgia, 'Times New Roman', serif";
const BATCH = 15;   // названий за один запрос AI
const MAX_SHOTS = 40;   // v122: снимков бутылок за одну пачку
const BULK_BATCH = 4, BULK_PAR = 3;   // v151: «Дописать пустое» — позиций в запросе и запросов сразу (ответ укладывается в 50 с)
const posGen = (n) => n + " " + (n % 10 === 1 && n % 100 !== 11 ? "позиции" : "позиций");     // у 1 позиции, у 5 позиций
const posDat = (n) => n + " " + (n % 10 === 1 && n % 100 !== 11 ? "позиции" : "позициям");   // по 1 позиции, по 5 позициям
// v152: открыть ссылку: в Telegram — его openLink, иначе новая вкладка
const openOut = (url) => {
  try { const tg = window.Telegram && window.Telegram.WebApp; if (tg && tg.initData && typeof tg.openLink === "function") { tg.openLink(url); return; } } catch (e) { /* */ }
  try { window.open(url, "_blank", "noopener"); } catch (e) { /* */ }
};
const posAcc = (n) => { const m10 = n % 10, m100 = n % 100; return n + " " + (m10 === 1 && m100 !== 11 ? "позицию" : m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20) ? "позиции" : "позиций"); };   // v152: поищет 1 позицию, 3 позиции
const newId = (K) => (K ? K.prefix : "wn-") + Date.now() + "-" + Math.random().toString(36).slice(2, 6);
// _nid — id нового вина заранее: под ним фото ложится в хранилище ещё до сохранения
const blankWine = () => ({ id: "", _nid: newId(), name: "", producer: "", country: "", region: "", grapes: "", color: "", sweet: "", vintage: "", abv: "", byGlass: false,
  priceGlass: "", priceBottle: "", volume: "", temp: "", glass: "", notes: "", short: "", story: "", pair: [], pairNote: "", stop: null, archived: false, ai: [] });
// v127: крепкое — свои поля
const blankSpirit = (K) => ({ id: "", _nid: newId(K), name: "", producer: "", cat: "", style: "", country: "", region: "", age: "", abv: "", portion: "", pricePortion: "", priceBottle: "",
  volume: "", serve: [], glass: "", temp: "", hot: false, notes: "", short: "", story: "", pair: [], pairNote: "", stop: null, archived: false, ai: [] });
const shotsWord = (n) => { const m10 = n % 10, m100 = n % 100; return n + " " + (m10 === 1 && m100 !== 11 ? "снимке" : "снимках"); };
const shown = (v) => (Array.isArray(v) ? v.join(", ") : v == null ? "" : String(v));

// страница карты снимком: до 1800 px по длинной стороне, JPEG — текст на листе читается, запрос не тяжелее пары МБ
function shrink(file) {
  return new Promise((ok, bad) => {
    try {
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => {
        const k = Math.min(1, 1800 / Math.max(img.width, img.height)), c = document.createElement("canvas");
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        let data = c.toDataURL("image/jpeg", 0.8); if (data.length > 3500000) data = c.toDataURL("image/jpeg", 0.62);
        ok(data.split(",")[1]);
      };
      img.onerror = () => { URL.revokeObjectURL(url); bad(new Error("Не получилось открыть снимок")); };
      img.src = url;
    } catch (e) { bad(e); }
  });
}
// фото бутылки для карты: до 700 px, JPEG (как фото блюд), data:image… — уходит в хранилище
function smallJpeg(file) {
  return new Promise((ok, bad) => {
    try {
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => {
        const k = Math.min(1, 700 / Math.max(img.width, img.height)), c = document.createElement("canvas");
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        let data = c.toDataURL("image/jpeg", 0.74); if (data.length > 260000) data = c.toDataURL("image/jpeg", 0.56);
        ok(data);
      };
      img.onerror = () => { URL.revokeObjectURL(url); bad(new Error("Не получилось открыть снимок")); };
      img.src = url;
    } catch (e) { bad(e); }
  });
}
// причина отказа хранилища словами (как у фото блюд, ui/menu-trainer.jsx)
const photoWhy = (status, j) => status === 404 || (j && /not found/i.test(String(j.message || j.msg || ""))) ? "функция photo-upload не развёрнута в Supabase"
  : j && j.error === "auth" ? "сессия устарела, войди заново" : j && j.error === "forbidden" ? "загружать фото может менеджер, старший или владелец"
  : j && j.error === "storage" ? "хранилище: " + (j.detail || "ошибка") : j && j.error === "too_large" ? "фото больше 2 МБ" : "HTTP " + status;
const uploadPhoto = (restaurant, id, data) => fnFetch("photo-upload", { method: "POST",
  headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY, Authorization: "Bearer " + SUPABASE_KEY },
  body: JSON.stringify({ token: saToken(), restaurant, dishId: id, image: data }) })
  .catch(() => { throw new Error("нет связи с сервером"); })
  .then((r) => r.json().catch(() => null).then((j) => { if (j && j.ok && j.url) return sbIn(j.url); throw new Error(photoWhy(r.status, j)); }));
const fileB64 = (file) => new Promise((ok, bad) => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result).split(",")[1]); fr.onerror = () => bad(new Error("Файл не прочитался")); fr.readAsDataURL(file); });
// AI: ответ — { wines, cut } (cut — ответ оборвался на длинной карте: просим продолжение); ошибка — понятным текстом
// v134: ответ не JSON — это страница Vercel, а не наша функция: 504 — не дождался AI, 413 — файл больше 4,5 МБ, 5xx — сбой
export const aiWhy = (status) => (status === 504 || status === 408 ? "AI не успел ответить: сервер перестал ждать (код " + status + "). Нажми ещё раз"
  : status === 413 ? "Файл слишком большой для AI (код 413): раздели PDF или сними страницы фото"
  : status === 404 ? "Функция AI не найдена на сервере (код 404): /api/wine-import не развёрнута"
  : status >= 500 ? "Сервер AI сейчас не отвечает (код " + status + "). Нажми ещё раз через минуту"
  : status ? "AI не ответил (код " + status + "). Нажми ещё раз" : "AI ответил пусто. Нажми ещё раз");
const askAiFull = (body) => apiFetch("/api/wine-import", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...body, token: saToken() }) })
  .catch(() => { throw new Error("Сеть недоступна или функция /api/wine-import не развёрнута."); })
  .then((r) => r.json().catch(() => null).then((j) => {
    if (r.ok && j && Array.isArray(j.wines)) return j;
    if (j && j.error) throw new Error(j.error);
    throw new Error(aiWhy(r.ok ? 0 : r.status));
  }));
const askAi = (body) => askAiFull(body).then((j) => j.wines);
const MAX_ROUNDS = 8;   // v122: заходов на одну длинную карту (продолжение с вина после последнего прочитанного)

// v128: onDone(id, текст) — форму открыли «Править» из карточки: закрыл её (сохранил, отменил, убрал) — снова в карточку
export function WineEditor({ T, a11y, profile, onBack, startEditId, kind = "wine", onDone = null, onKind = null }) {
  const K = drinkOf(kind);
  const blank = () => (K.kind === "spirit" ? blankSpirit(K) : blankWine());
  const askAi = (body) => askAiFull(K.kind === "wine" ? body : { ...body, kind: K.kind }).then((j) => j.wines);
  const askAiK = (body) => askAiFull(K.kind === "wine" ? body : { ...body, kind: K.kind });
  const gold = a11y ? pcolor("#7A5D2A") : GOLD, text = T.modTitle.color, sub = T.modSub.color;
  const red = a11y ? "#A33A2A" : "#E07878", amber = a11y ? "#8A5A12" : "#E4B36A", green = a11y ? "#2E7D52" : "#5DBB8A";
  const restaurant = (profile && profile.restaurant) || "";
  const who = profile ? [profile.name, profile.surname].filter(Boolean).join(" ") : "";
  const [shared, setShared, loaded] = useTeamMenu(restaurant);
  const opened = React.useRef(null), picCleared = React.useRef(false);   // v136: форма из карточки, как открыли; «Убрать» фото
  const [busy, setBusy] = React.useState(false);
  const [msg, setMsg] = React.useState("");
  const [form, setForm] = React.useState(null);
  const [sure, setSure] = React.useState(false);        // «Удалить?» — второе касание
  const [aiBusy, setAiBusy] = React.useState(false);
  const [aiErr, setAiErr] = React.useState("");
  const [aiNote, setAiNote] = React.useState("");       // v134: «Дописано: …», «AI не знает больше…», «Дописывать нечего…»
  const [webOffer, setWebOffer] = React.useState(false);   // v155: «Заполнить по названию» ничего не дописал — предложить поиск в интернете
  const [imp, setImp] = React.useState(null);           // импорт: { stage: pick | text | names | work | review, … }
  const [q, setQ] = React.useState("");
  const [only, setOnly] = React.useState("all");        // all | unchecked | glass | stop | archive
  const [sureAll, setSureAll] = React.useState(false);  // v122: «Верно для всех в списке» — второе касание
  React.useEffect(() => { setSureAll(false); }, [only, q]);
  const photoRef = React.useRef(null), pdfRef = React.useRef(null), started = React.useRef(false), fromCard = React.useRef(null);
  const picRef = React.useRef(null), bottleRef = React.useRef(null);
  const [pic, setPic] = React.useState(null);           // фото в форме: { file, data, state: up | ok | err, err }
  const [rev, setRev] = React.useState(null);           // v123: «Проверка подряд» — { ids, i, ok, fix, skip }
  const [seq, setSeq] = React.useState(null);           // v124: форма открыта из списка — { ids, at } для «Сохранить и дальше»
  const [bulk, setBulk] = React.useState(null);         // v151: «Дописать пустое» — { stage: ask | work | done, … }
  const remember = useInnerTop(form ? "form:" + (form.id || form._nid) : rev ? "rev:" + rev.i : bulk ? "bulk" : "list");   // форма — сверху, список — где был
  const wines = React.useMemo(() => K.records(shared), [shared, K]);
  const formKey = form ? form.id || form._nid : "";
  React.useEffect(() => { setPic(null); setAiNote(""); setWebOffer(false); picCleared.current = false; }, [formKey]);   // другое вино в форме — снимок прежнего не переносится
  const formRef = React.useRef(null); formRef.current = form;   // v134: с чем сравнить ответ AI (что дописано сейчас)
  const live = wines.filter((w) => !w.archived);
  const dishes = React.useMemo(() => { try { return (dishesOf(restaurant) || []).filter((d) => d && d.id && d.name); } catch (e) { return []; } }, [restaurant, shared]);
  React.useEffect(() => {   // «Править» из карточки вина — сразу форма; «@review» из тренировки — сразу «Проверка подряд»
    if (started.current || !startEditId) return;
    if (startEditId === "@review") { if (wines.length) { started.current = true; startReview(); } return; }
    const r = wines.find((x) => x.id === startEditId);
    if (r) { started.current = true; fromCard.current = r.id; const f = { ...blank(), ...r }; opened.current = loaded ? null : f; setForm(f); }
  }, [wines, startEditId]);   // eslint-disable-line react-hooks/exhaustive-deps
  // v136: меню с сервера пришло после того, как форму открыли с копии в телефоне
  React.useEffect(() => {
    if (!loaded || !form || !form.id) return;
    const fresh = wines.find((x) => x.id === form.id);
    if (!fresh) return;
    if (opened.current && form === opened.current) { opened.current = null; setForm({ ...blank(), ...fresh }); return; }
    opened.current = null;
    if (!form.img && fresh.img && !picCleared.current) setForm((x) => (x && x.id === fresh.id && !x.img ? { ...x, img: fresh.img } : x));
  }, [loaded, wines]);   // eslint-disable-line react-hooks/exhaustive-deps
  // v128: форма из карточки — по закрытии туда же (с текстом, что сохранилось), а не в список редактора
  const backToCard = (okText = "") => { const id = fromCard.current; if (!id || !onDone) return false; fromCard.current = null; onDone(id, okText); return true; };
  const startReview = () => { remember(); setRev({ ids: K.uncheckedQueue(wines), i: 0, ok: 0, fix: 0, skip: 0 }); setMsg(""); vibrate("light"); };
  const revCur = rev ? wines.find((x) => x.id === rev.ids[rev.i]) : null;
  React.useEffect(() => {   // вино из очереди удалили или убрали в архив (в форме) — дальше
    if (rev && !form && rev.i < rev.ids.length && (!revCur || revCur.archived)) setRev((r) => (r ? { ...r, i: r.i + 1 } : r));
  }, [rev, form, revCur]);

  // v151: «Дописать пустое» — план на всю карту; ушли с экрана — новых пачек не просим (начатое сохранится)
  const sharedRef = React.useRef(shared); sharedRef.current = shared;
  const bulkStop = React.useRef(false);
  React.useEffect(() => () => { bulkStop.current = true; }, []);
  const plan = React.useMemo(() => bulkPlan(shared, K.kind), [shared, K]);
  const bulkN = bulkTotal(plan);
  const wplan = React.useMemo(() => webPlan(shared, K.kind), [shared, K]);   // v152: «Поискать в интернете» — кого AI не знал
  const webN = bulkTotal(wplan);

  const persist = (next, okText, after) => {
    setBusy(true); setMsg("");
    rpc("menu_set", { p_token: saToken(), p_restaurant: restaurant, p_dishes: JSON.stringify(next) }).then((res) => {
      setBusy(false);
      if (res && res.ok === true) { setShared(next); rememberSharedMenu(restaurant, next); setMsg(okText); vibrate("success"); if (after) after(); }
      else { setMsg("Не сохранилось. Проверь связь и права"); vibrate("error"); }
    }).catch(() => { setBusy(false); setMsg("Нет связи"); vibrate("error"); });
  };

  // v151: «Дописать пустое». Пачки по BULK_BATCH, по BULK_PAR сразу; после круга — в меню команды (menu_set); ответ AI ложится
  // только в пустые поля (lib/drinks.js: bulkApply), что AI не знал — в aiTried. Ошибка пачки — дальше, в конце «не ответил по N».
  const saveMenu = (next) => rpc("menu_set", { p_token: saToken(), p_restaurant: restaurant, p_dishes: JSON.stringify(next) })
    .then((res) => { if (res && res.ok === true) { setShared(next); rememberSharedMenu(restaurant, next); return true; } return false; }, () => false);
  const runBulk = (mode = "gaps") => {
    const web = mode === "web";   // v152: «Поискать в интернете» — по одной позиции, с поиском
    const pl = web ? webPlan(sharedRef.current, K.kind) : bulkPlan(sharedRef.current, K.kind), jobs = bulkJobs(pl, web ? 1 : BULK_BATCH), total = bulkTotal(pl);
    if (!jobs.length) { setBulk(null); return; }
    bulkStop.current = false;
    let cur = sharedRef.current, k = 0, done = 0;
    const st = { list: [], none: [], failed: 0, err: "", byKind: {} };
    setBulk({ mode, stage: "work", total, done: 0, added: 0, kind: jobs[0].kind });
    vibrate("light");
    const one = (job) => {
      const KK = drinkOf(job.kind);
      const items = job.ids.map((id) => KK.records(cur).find((x) => x.id === id)).filter(Boolean)
        .map((r) => ({ id: r.id, name: r.name, ...(web ? webAsk(KK, r) : bulkAsk(KK, r)) })).filter((x) => x.missing.length);
      if (!items.length) return Promise.resolve({ job, items, got: [] });
      return askAiFull({ mode: "gaps", items: items.map(({ name, known, missing }) => ({ name, known, missing })), ...(job.kind === "spirit" ? { kind: "spirit" } : {}), ...(web ? { web: true } : {}) })
        .then((j) => ({ job, items, got: j.wines }), (e) => ({ job, items, err: (e && e.message) || "AI не ответил" }));
    };
    const finish = (saveErr = false) => {
      setBulk({ mode, stage: "done", total, done, stopped: bulkStop.current && done < total, saveErr, list: st.list, none: st.none, failed: st.failed, err: st.err,
        byKind: st.byKind, fields: st.list.reduce((n, a) => n + a.fields.length, 0) });
      vibrate(st.failed || saveErr ? "error" : "success");
    };
    const round = () => {
      if (bulkStop.current || k >= jobs.length) { finish(); return; }
      const part = jobs.slice(k, k + BULK_PAR); k += part.length;
      setBulk((b) => (b && b.stage === "work" ? { ...b, kind: part[0].kind } : b));
      Promise.all(part.map(one)).then((res) => {
        let changed = false;
        for (const r of res) {
          done += r.job.ids.length;
          if (r.err) { st.failed += r.items.length; st.err = r.err; continue; }
          const KK = drinkOf(r.job.kind), a = web ? webApply(KK, cur, r.items, r.got, Date.now()) : bulkApply(KK, cur, r.items, r.got);
          cur = a.shared; changed = true;
          st.list.push(...a.added.map((x) => ({ ...x, kind: r.job.kind }))); st.none.push(...a.none);
          st.byKind[r.job.kind] = (st.byKind[r.job.kind] || 0) + a.added.length;
        }
        const go = () => { setBulk((b) => (b && b.stage === "work" ? { ...b, done, added: st.list.length } : b)); round(); };
        if (!changed) { go(); return; }
        saveMenu(cur).then((ok) => { if (ok) go(); else finish(true); });
      });
    };
    round();
  };
  // скопировать названия, о которых AI ничего не дописал: заполнить руками или переслать тому, кто знает карту
  const copyNames = (names) => {
    const t = (names || []).join("\n"), done = () => setBulk((b) => (b ? { ...b, copied: true } : b));
    const old = () => { try { const ta = document.createElement("textarea"); ta.value = t; ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select();
      document.execCommand("copy"); document.body.removeChild(ta); done(); } catch (e) {} };
    try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, old); else old(); } catch (e) { old(); }
    vibrate("light");
  };

  // ── стили (метки линзы — как у редактора коктейлей) ──
  const inputSt = { width: "100%", boxSizing: "border-box", padding: "10px 12px", borderRadius: 12, border: `1px solid ${gold}44`, background: a11y ? "rgba(255,255,255,0.6)" : "rgba(255,248,230,0.05)", color: text, fontSize: 14, fontFamily: SERIF, outline: "none" };
  const pill = (on, extra) => ({ padding: "6px 11px", borderRadius: 999, fontSize: 13, fontFamily: SERIF, cursor: "pointer", border: `1px solid ${on ? gold : gold + "44"}`, background: on ? (a11y ? pcolor("rgba(139,106,48,0.14)") : pcolor("rgba(214,178,102,0.16)")) : "transparent", color: on ? text : sub, whiteSpace: "nowrap", ...extra });
  // v123, владелец (снимок): «Кнопки слиплись». У T.doneBtn свой marginTop, и в стиле он стоит раньше margin: 0 — отступ
  // сверху у кнопки (marginTop: 10) вставал на его место и затирался margin: 0. База кнопок — без него.
  const { marginTop: _doneTop, ...doneBase } = T.doneBtn;
  const mainBtn = { ...doneBase, margin: 0, background: gold, color: "#1A1008", border: "none" };
  const softBtn = { ...doneBase, margin: 0, background: "transparent", color: text, border: `1px solid ${gold}77` };
  const card = { ...T.modCard, display: "block", cursor: "default", padding: "12px 14px" };
  const Head = (title, back) => (
    <div style={{ padding: "16px 16px 6px", display: "flex", alignItems: "center", gap: 10 }}>
      <button className="sa-btn" data-lens="back" onClick={back} {...onActivate(back)} aria-label="Назад" style={{ border: "none", background: "transparent", color: gold, fontSize: 21, cursor: "pointer", padding: "4px 8px 4px 0" }}>‹</button>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ ...labelStyle(13.5), color: gold }}>{K.t.kicker} · {restaurant}</div>
        <div style={{ fontFamily: SERIF, fontSize: 21, color: text, lineHeight: 1.15, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{title}</div>
      </div>
    </div>
  );
  const aiTag = <span data-wine-ai="" style={{ marginLeft: 6, fontSize: 11, fontStyle: "normal", padding: "0 6px", borderRadius: 999, border: `1px solid ${amber}99`, color: amber }}>AI</span>;
  // v152: что нашлось в интернете — ссылки на страницы (открываются в браузере)
  const webLine = (w, extra = {}) => (w && w.aiWeb && w.aiWeb.src && w.aiWeb.src.length ? (
    <div data-wine-web-src={w.aiWeb.src.length} style={{ fontSize: 12.5, color: sub, lineHeight: 1.5, marginTop: 6, ...extra }}>Нашлось в интернете: {oneSite(w.aiWeb.src).map((x, k) => (
      <React.Fragment key={k}>{k ? " · " : ""}<button type="button" data-wine-web-link={x.url} onClick={() => openOut(x.url)} title={x.title || x.url}
        style={{ background: "none", border: "none", padding: 0, color: gold, textDecoration: "underline", textUnderlineOffset: 2, cursor: "pointer", font: "inherit" }}>{siteOf(x.url)}</button></React.Fragment>))}</div>) : null);
  const note = msg ? <div role="status" style={{ fontSize: 13, color: /Не |Нет /.test(msg) ? red : gold, margin: "8px 2px 0", lineHeight: 1.45 }}>{msg}</div> : null;

  // ─────────────────────────────── ФОРМА ВИНА
  if (form) {
    const set = (f, v) => setForm((x) => K.touched({ ...x, [f]: v }, f));
    const has = (f) => (form.ai || []).includes(f);
    const label = (t, f) => <div style={{ ...labelStyle(13.5), color: gold, margin: "14px 0 6px" }}>{t}{f && (Array.isArray(f) ? f.some(has) : has(f)) ? aiTag : null}</div>;
    const field = (f, ph, extra = {}) => <input data-lens-field="" data-wine-field={f} style={{ ...inputSt, ...extra }} placeholder={ph} value={shown(form[f])} onChange={(e) => set(f, e.target.value)} />;
    // v134: AI сделал своё — строка о том, что дописано сейчас (или что ничего нового)
    const noteOf = (g) => {
      const cur = formRef.current || form, added = K.aiAdded(cur, K.mergeAi(cur, g));
      return added.length ? "Дописано: " + added.map((f) => K.FIELD_RU[f] || f).join(", ") : "AI не знает об этой позиции больше, чем уже вписано";
    };
    // v155 (Доп. 479), владелец (снимок «Джек Дэниелс / Jack Daniels» с красной строкой «Модель не узнала этот напиток:
    // заполни руками»): «ассистент не узнал самый популярный виски из Теннесси🥺 И не предложил поиск в сети». Узнал: всё
    // остальное в карточке он и вписал. Пустым осталось то, чего по названию не сказать (выдержка у виски без возраста), а
    // ответ без новых полей приложение называло «не узнала». Теперь: что осталось пустым — словами, и рядом «Поискать в
    // интернете» (как в «Дописать пустое»: api/wine-import.js, "gaps" с web: true, найденное — с «AI» и ссылками).
    const emptyRu = (cur) => webAsk(K, cur).missing.map((f) => K.FIELD_RU[f] || f).join(", ");
    const fill = () => {
      const name = String(form.name || "").trim();
      if (!name) { setAiErr("Сначала название"); return; }
      // v134: что вписано, уходит AI фактами (known), он пишет только пустое; пустого нет, запрос не нужен
      const { known, missing } = K.fillAsk(form);
      if (!missing.length) { setAiErr(""); setAiNote("Дописывать нечего: всё, что AI знает по названию, уже вписано"); vibrate("light"); return; }
      setAiBusy(true); setAiErr(""); setAiNote(""); setWebOffer(false); vibrate("light");
      askAi({ mode: "fill", name, known }).then((got) => {
        setAiBusy(false);
        const g = got[0] || {}, cur = formRef.current || form, next = K.mergeAi(cur, g), added = K.aiAdded(cur, next);
        if (added.length) { setAiNote(noteOf(g)); setForm((x) => K.mergeAi(x, g)); vibrate("success"); return; }
        const left = emptyRu(cur);
        setAiNote(left ? "По названию AI больше ничего не знает: пусто — " + left + ". Можно поискать в интернете" : "AI не знает об этой позиции больше, чем уже вписано");
        setWebOffer(!!left); vibrate("light");
      }).catch((e) => { setAiBusy(false); setAiErr(e.message); setWebOffer(/не узнала/.test(String(e.message)) && !!emptyRu(formRef.current || form)); });
    };
    // v155: поиск в интернете для одной позиции — то, что пусто (кроме года, объёма, цен и порции); найденное — с «AI» и ссылками
    const webFill = () => {
      const cur = formRef.current || form, name = String(cur.name || "").trim(), { known, missing } = webAsk(K, cur);
      if (!name || !missing.length || aiBusy) return;
      setAiBusy("web"); setAiErr(""); setAiNote(""); vibrate("light");
      askAiK({ mode: "gaps", web: true, items: [{ name, known, missing }] }).then((j) => {
        setAiBusy(false); setWebOffer(false);
        const g = ((j && j.wines) || [])[0] || {}, { i: _i, name: _n, src, ...fields } = g;
        const now = formRef.current || form, next = K.mergeAi(now, fields), added = K.aiAdded(now, next);
        if (!added.length) { setAiNote("В интернете ничего подходящего не нашлось: заполни руками"); vibrate("light"); return; }
        setForm((x) => ({ ...K.mergeAi(x, fields), aiWeb: { at: Date.now(), src: (Array.isArray(src) ? src : []).slice(0, 3) } }));
        setAiNote("Нашлось в интернете: " + added.map((f) => K.FIELD_RU[f] || f).join(", ") + ". Проверь и подтверди"); vibrate("success");
      }).catch((e) => { setAiBusy(false); setAiErr(e.message); });
    };
    // этикетка: AI читает снимок (до 1800 px); пустое название берёт с этикетки, остальное — только в пустые поля
    const readLabel = (file) => {
      if (!file || aiBusy) return;
      setAiBusy(true); setAiErr(""); setAiNote(""); vibrate("light");
      shrink(file).then((b) => askAi({ mode: "label", imageBase64: b, mime: "image/jpeg" }))
        .then((got) => { setAiBusy(false); const g = got[0] || {}; setAiNote(noteOf(g)); setForm((x) => K.mergeAi(String(x.name || "").trim() ? x : { ...x, name: g.name || "" }, g)); vibrate("success"); })
        .catch((e) => { setAiBusy(false); setAiErr(e.message); });
    };
    const onPic = (e) => {
      const file = e.target.files && e.target.files[0]; e.target.value = ""; if (!file) return;
      const id = form.id || form._nid, auto = !form.id && !String(form.name || "").trim();
      smallJpeg(file).then((data) => {
        setPic({ file, data, state: "up" }); vibrate("light");
        if (auto) readLabel(file);   // новое вино без названия: снял — и AI сразу читает этикетку
        uploadPhoto(restaurant, id, data)
          .then((url) => { setForm((x) => (x && (x.id || x._nid) === id ? { ...x, img: url } : x)); setPic((p) => (p && p.data === data ? { ...p, state: "ok" } : p)); })
          .catch((err) => setPic((p) => (p && p.data === data ? { ...p, state: "err", err: err.message } : p)));
      }).catch((err) => setPic({ file: null, data: "", state: "err", err: err.message }));
    };
    const picSrc = pic && pic.data ? pic.data : form.img;
    const picNote = pic && pic.state === "up" ? "Загружаю фото…" : pic && pic.state === "err" ? "Фото не загрузилось: " + pic.err + K.t.picFail
      : pic && pic.state === "ok" ? K.t.picOk : form.img ? "Фото в карте" : K.t.picHint;
    // v124: «Сохранить и дальше» — следующее вино того же списка (как он стоял на экране, когда открыли форму)
    const nextAt = seq && form.id ? seq.ids.findIndex((id, i) => i > seq.at && wines.some((x) => x.id === id && !x.archived)) : -1;
    const nextRec = nextAt >= 0 ? wines.find((x) => x.id === seq.ids[nextAt]) : null;
    const save = (confirm, goNext = false) => {
      // v136: фото записи не теряется, если форма открыта без него (копия меню в телефоне), а «Убрать» не нажимали
      const src = confirm ? K.confirm(form, who) : form, base = form.id ? wines.find((x) => x.id === form.id) : null;
      const rec = K.norm(!src.img && base && base.img && !picCleared.current ? { ...src, img: base.img } : src, { id: form.id || form._nid });
      if (!rec.name) { setMsg("Нужно название"); vibrate("error"); return; }
      if (!form.id && !rec.addedAt) rec.addedAt = Date.now();   // v123: новое вино — в «Новые вина» на 30 дней
      // из «Проверки подряд»: сохранил исправленное — дальше по очереди
      persist(K.withRec(shared, rec), "«" + rec.name + "» в карте у всех", () => {
        setSure(false);
        if (goNext && nextRec) { setForm({ ...blank(), ...nextRec }); setSeq((q0) => (q0 ? { ...q0, at: nextAt } : q0)); setAiErr(""); return; }
        if (!rev && backToCard("Сохранено: в карте у всех")) return;
        setForm(null); setSeq(null);
        if (rev) setRev((r) => (r ? { ...r, i: r.i + 1, fix: r.fix + 1 } : r));
      });
    };
    // раздел формы: карточка с заголовком и «заполнено N из M»
    const part = (k, body) => {
      const p0 = K.FORM_PARTS.find((x) => x[0] === k), f = K.partFill(form, k), full = f.n >= f.of, pn = (form.pair || []).length;
      // у «К блюдам» — сколько блюд отмечено (одно поле, «заполнено 0 из 1» читалось бы странно)
      const fillText = k === "pair" ? (pn ? "блюд: " + pn : "не отмечено") : full ? "заполнено ✓" : "заполнено " + f.n + " из " + f.of;
      return (
        <div data-lens-card="" data-wine-part={k} style={{ ...card, padding: "2px 14px 14px", marginTop: 16 }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 8, margin: "12px 0 2px" }}>
            <span style={{ flex: 1, minWidth: 0, fontFamily: SERIF, fontSize: 17, color: text }}>{p0[1]}</span>
            <span data-wine-part-fill={f.n + "/" + f.of} style={{ fontSize: 12, color: full ? green : sub, whiteSpace: "nowrap" }}>{fillText}</span>
          </div>
          {body}
        </div>);
    };
    // подсказки: пустое поле — чипы из своей карты и частые; касание вписывает (сорт — добавляет через запятую)
    const hintRow = (f) => {
      const hs = K.fieldHints(wines, f, form);
      if (!hs.length) return null;
      const pickH = (h) => { vibrate("light"); if (f === "grapes") { const cur = shown(form.grapes).replace(/[,\s]+$/, ""); set("grapes", cur ? cur + ", " + h : h); } else set(f, h); };
      return (
        <div className="sa-hscroll" data-wine-hints={f} style={{ display: "flex", gap: 6, overflowX: "auto", padding: "8px 0 2px", WebkitOverflowScrolling: "touch" }}>
          {hs.map((h) => <button type="button" key={h} data-wine-hint={h} data-lens-btn="soft" data-lens-ink="" onClick={() => pickH(h)} style={pill(false, { flexShrink: 0, fontSize: 12.5, padding: "4px 10px" })}>{h}</button>)}
        </div>);
    };
    const isNew = !form.id;
    const pairs = new Set(form.pair || []);
    const dishOrder = [...dishes.filter((d) => pairs.has(d.id)), ...dishes.filter((d) => !pairs.has(d.id))];
    return (
      <div style={T.screen} className="sa-screen" data-wine-form={form.id || "new"}>
        {Head(isNew ? K.t.newOne : K.t.editOne, () => { if (backToCard()) return; setForm(null); setSeq(null); setSure(false); setAiErr(""); })}
        <div style={{ padding: "4px 16px 220px" }}>
          {label("Фото бутылки")}
          <div data-lens-card="" data-wine-photo={pic ? pic.state : form.img ? "on" : "none"} style={{ ...card, display: "flex", gap: 12, alignItems: "center", padding: "10px 12px" }}>
            <div style={{ width: 66, height: 88, flexShrink: 0, borderRadius: 10, overflow: "hidden", display: "grid", placeItems: "center", border: `1px ${picSrc ? "solid" : "dashed"} ${gold}55`, background: a11y ? pcolor("rgba(139,106,48,0.06)") : "rgba(255,248,230,0.04)" }}>
              {picSrc ? <img src={picSrc} alt="" data-wine-pic="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} /> : <BottleGlyph color={gold + "99"} w={20} />}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div role="status" data-wine-pic-note="" style={{ fontSize: 12.5, color: pic && pic.state === "err" ? red : sub, lineHeight: 1.45 }}>{picNote}</div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
                <button type="button" className="sa-btn" data-lens-btn="soft" data-lens-ink="" data-wine-pic-take="" onClick={() => picRef.current && picRef.current.click()} style={pill(false, { color: gold })}>{picSrc ? "Заменить" : "Сфотографировать"}</button>
                {pic && pic.file ? <button type="button" className="sa-btn" data-lens-btn="soft" data-lens-ink="" data-wine-label="" onClick={() => readLabel(pic.file)} disabled={!!aiBusy} style={pill(false, { color: gold, opacity: aiBusy ? 0.6 : 1 })}>{aiBusy ? "AI читает…" : "Заполнить по этикетке"}</button> : null}
                {picSrc ? <button type="button" className="sa-btn" data-lens-btn="soft" data-wine-pic-del="" onClick={() => { setPic(null); picCleared.current = true; setForm((x) => ({ ...x, img: "" })); vibrate("light"); }} style={pill(false, { color: text })}>Убрать</button> : null}
              </div>
            </div>
            <input ref={picRef} type="file" accept="image/*" data-wine-pic-input="" onChange={onPic} style={{ display: "none" }} />
          </div>
          {label("Название, как в карте")}
          <input data-lens-field="" data-wine-field="name" style={inputSt} placeholder={K.t.namePh} value={form.name} onChange={(e) => set("name", e.target.value)} />
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 8, flexWrap: "wrap" }}>
            <button type="button" className="sa-btn" data-lens-btn="soft" data-lens-ink="" data-wine-fill="" onClick={fill} disabled={!!aiBusy}
              style={{ ...pill(false), color: gold, opacity: aiBusy ? 0.6 : 1 }}>{aiBusy === "web" ? "Ищу в интернете…" : aiBusy ? "AI думает…" : "Заполнить по названию"}</button>
            <span style={{ fontSize: 12.5, color: sub, lineHeight: 1.4, flex: "1 1 160px" }}>AI допишет пустые поля, заполненное не тронет</span>
          </div>
          {aiErr ? <div role="alert" style={{ fontSize: 13, color: red, marginTop: 6, lineHeight: 1.45 }}>{aiErr}</div> : null}
          {aiNote && !aiErr ? <div role="status" data-wine-ai-note="" style={{ fontSize: 13, color: gold, marginTop: 6, lineHeight: 1.45 }}>{aiNote}</div> : null}
          {webOffer && !aiBusy && webAsk(K, form).missing.length ? (
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 8, flexWrap: "wrap" }}>
              <button type="button" className="sa-btn" data-lens-btn="soft" data-lens-ink="" data-wine-fill-web="" onClick={webFill} style={pill(false, { color: gold })}>Поискать в интернете</button>
              <span data-wine-fill-web-cost="" style={{ fontSize: 12.5, color: sub, lineHeight: 1.4, flex: "1 1 160px" }}>около 3–6 ₽ с баланса OpenRouter; найденное — с «AI» и ссылками</span>
            </div>) : null}
          {webLine(form)}
          {unchecked(form) ? (
            <div data-lens-card="warn" data-wine-check="" style={{ ...card, marginTop: 12, borderColor: amber }}>
              <div style={{ fontSize: 13.5, color: text, lineHeight: 1.5 }}>AI дописал: {form.ai.map((f) => K.FIELD_RU[f] || f).join(", ")}. Проверь: где не так, исправь руками, остальное подтверди.</div>
              <button type="button" className="sa-btn" data-lens-btn="soft" data-wine-confirm="" onClick={() => { setForm((x) => K.confirm(x, who)); vibrate("light"); }} style={{ ...pill(false), marginTop: 8, color: text }}>Всё верно</button>
            </div>) : null}
          {/* v124: форма по разделам (владелец: «более удобнее и красивее»); цвет — перед сортом: от него подсказки сортов */}
          {K.kind === "spirit" ? <>
          {/* v127: крепкое — вид перед стилем (от вида подсказки стиля и страны), порция на выбор или своя, как подают */}
          {part("origin", <>
            {label("Производитель", "producer")}{field("producer", "Дом, дистиллерия или бренд")}
            {label("Вид", "cat")}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>{SPIRIT_CATS.map(([k, t]) => <button type="button" key={k} data-wine-cat={k} aria-pressed={form.cat === k} data-lens-btn={form.cat === k ? "tab" : "soft"} data-lens-ink="" onClick={() => set("cat", form.cat === k ? "" : k)} style={pill(form.cat === k)}>{t}</button>)}</div>
            {label("Стиль", "style")}{field("style", "Например: односолодовый, VSOP, London Dry")}
            {!shown(form.style).trim() ? hintRow("style") : null}
            {label("Страна и регион", ["country", "region"])}
            <div style={{ display: "flex", gap: 8 }}>{field("country", "Страна", { flex: 1 })}{field("region", "Регион", { flex: 1.4 })}</div>
            {!shown(form.country).trim() ? hintRow("country") : !shown(form.region).trim() ? hintRow("region") : null}
            {label("Выдержка и крепость", ["age", "abv"])}
            <div style={{ display: "flex", gap: 8 }}>{field("age", "Выдержка: 12 лет, XO", { flex: 1.3 })}{field("abv", "Крепость, %", { flex: 1 })}</div>
          </>)}
          {part("serve", <>
            {label("Порция и цена", ["portion", "pricePortion", "priceBottle", "volume"])}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
              <button type="button" data-wine-hot="" aria-pressed={!!form.hot} data-lens-btn={form.hot ? "tab" : "soft"} data-lens-ink="" onClick={() => set("hot", !form.hot)} style={pill(!!form.hot)}>Ходовое: учить первым</button>
              <button type="button" data-wine-stop="" aria-pressed={!!form.stop} data-lens-btn={form.stop ? "danger" : "soft"} onClick={() => setForm((x) => ({ ...x, stop: x.stop ? null : { since: Date.now(), by: who } }))}
                style={pill(!!form.stop, form.stop ? { color: red, borderColor: red } : {})}>Сегодня нет</button>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center", marginBottom: 8 }} data-wine-portions="">
              {PORTIONS.map((n) => { const on = String(form.portion) === String(n);
                return <button type="button" key={n} data-wine-portion={n} aria-pressed={on} data-lens-btn={on ? "tab" : "soft"} data-lens-ink="" onClick={() => set("portion", on ? "" : n)} style={pill(on)}>{n} мл</button>; })}
              {field("portion", "Своя, мл", { width: 104, flex: "0 0 auto" })}
            </div>
            <div style={{ display: "flex", gap: 8 }}>{field("pricePortion", "Порция, ₽", { flex: 1 })}{field("priceBottle", "Бутылка, ₽", { flex: 1 })}{field("volume", "Объём", { flex: 0.8 })}</div>
            {label("Как подают", "serve")}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>{SERVE_MODES.map((m) => { const cur = Array.isArray(form.serve) ? form.serve : shown(form.serve).split(",").map((x) => x.trim()).filter(Boolean), on = cur.includes(m);
              return <button type="button" key={m} data-wine-serve={m} aria-pressed={on} data-lens-btn={on ? "tab" : "soft"} data-lens-ink="" onClick={() => set("serve", on ? cur.filter((x) => x !== m) : [...cur, m])} style={pill(on)}>{m}</button>; })}</div>
            {label("Бокал и температура", ["glass", "temp"])}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>{SPIRIT_GLASSES.map((g) => <button type="button" key={g} data-wine-glass={g} aria-pressed={form.glass === g} data-lens-btn={form.glass === g ? "tab" : "soft"} data-lens-ink="" onClick={() => set("glass", form.glass === g ? "" : g)} style={pill(form.glass === g)}>{g}</button>)}</div>
            <div style={{ marginTop: 8 }}>{field("temp", "Например: " + (TEMP_HINT_SP[form.cat] || "комнатная"))}</div>
          </>)}
          </> : <>
          {part("origin", <>
            {label("Производитель", "producer")}{field("producer", "Хозяйство или дом")}
            {label("Страна и регион", ["country", "region"])}
            <div style={{ display: "flex", gap: 8 }}>{field("country", "Страна", { flex: 1 })}{field("region", "Регион", { flex: 1.4 })}</div>
            {!shown(form.country).trim() ? hintRow("country") : !shown(form.region).trim() ? hintRow("region") : null}
            {label("Цвет", "color")}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>{WINE_COLORS.map(([k, t]) => <button type="button" key={k} data-wine-color={k} aria-pressed={form.color === k} data-lens-btn={form.color === k ? "tab" : "soft"} data-lens-ink="" onClick={() => set("color", form.color === k ? "" : k)} style={pill(form.color === k)}>{t}</button>)}</div>
            {label("Сладость", "sweet")}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>{sweetsOf(form.color).map((t) => <button type="button" key={t} aria-pressed={form.sweet === t} data-lens-btn={form.sweet === t ? "tab" : "soft"} data-lens-ink="" onClick={() => set("sweet", form.sweet === t ? "" : t)} style={pill(form.sweet === t)}>{t}</button>)}</div>
            {label("Сорт винограда", "grapes")}{field("grapes", "Через запятую: шардоне, пино нуар")}
            {!shown(form.grapes).trim() ? hintRow("grapes") : null}
            {label("Год и крепость", ["vintage", "abv"])}
            <div style={{ display: "flex", gap: 8 }}>{field("vintage", "Год урожая", { flex: 1 })}{field("abv", "Крепость, %", { flex: 1 })}</div>
          </>)}
          {part("serve", <>
            {label("Бокалом, цена и объём", ["byGlass", "priceGlass", "priceBottle", "volume"])}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
              <button type="button" data-wine-glass="" aria-pressed={!!form.byGlass} data-lens-btn={form.byGlass ? "tab" : "soft"} data-lens-ink="" onClick={() => set("byGlass", !form.byGlass)} style={pill(!!form.byGlass)}>Бокалом</button>
              <button type="button" data-wine-stop="" aria-pressed={!!form.stop} data-lens-btn={form.stop ? "danger" : "soft"} onClick={() => setForm((x) => ({ ...x, stop: x.stop ? null : { since: Date.now(), by: who } }))}
                style={pill(!!form.stop, form.stop ? { color: red, borderColor: red } : {})}>Сегодня нет</button>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              {form.byGlass ? field("priceGlass", "Бокал, ₽", { flex: 1 }) : null}{field("priceBottle", "Бутылка, ₽", { flex: 1 })}{field("volume", "Объём", { flex: 0.8 })}
            </div>
            {label("Температура и бокал", ["temp", "glass"])}
            {field("temp", "Например: " + (TEMP_HINT[form.color] || "8–10 °C"))}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>{GLASS_TYPES.map((g) => <button type="button" key={g} aria-pressed={form.glass === g} data-lens-btn={form.glass === g ? "tab" : "soft"} data-lens-ink="" onClick={() => set("glass", form.glass === g ? "" : g)} style={pill(form.glass === g)}>{g}</button>)}</div>
          </>)}
          </>}
          {part("guest", <>
            {label("Ноты вкуса и аромата", "notes")}{field("notes", K.t.notesPh)}
            {label("Одной фразой гостю", "short")}{field("short", "Как официант скажет за столом")}
            {label(K.t.about, "story")}
            <textarea data-lens-field="" data-wine-field="story" rows={3} style={{ ...inputSt, minHeight: 82, resize: "vertical" }} placeholder="Стиль, чем интересно, как рассказать гостю" value={shown(form.story)} onChange={(e) => set("story", e.target.value)} />
            {/* v132: вкус по шкалам — для Сомелье (пара к блюду); правка руками снимает пометку ИИ */}
            {label("Вкус по шкалам", "taste")}
            <TasteEdit kind={K.kind} value={form.taste} onChange={(t) => setForm((x) => ({ ...x, taste: t }))} gold={gold} text={text} sub={sub} />
          </>)}
          {part("pair", <>
            <div style={{ height: 10 }} />
            {dishes.length ? <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>{dishOrder.slice(0, 40).map((d) => {
              const on = pairs.has(d.id);
              return <button type="button" key={d.id} aria-pressed={on} data-lens-btn={on ? "tab" : "soft"} data-lens-ink="" onClick={() => setForm((x) => ({ ...x, pair: on ? (x.pair || []).filter((i) => i !== d.id) : [...(x.pair || []), d.id] }))} style={pill(on)}>{d.name}</button>; })}</div>
              : <div style={{ fontSize: 13, color: sub }}>Блюда появятся, когда в меню команды будут свои блюда.</div>}
            <input data-lens-field="" style={{ ...inputSt, marginTop: 8 }} placeholder="Пояснение: почему к ним, что ещё предложить" value={shown(form.pairNote)} onChange={(e) => set("pairNote", e.target.value)} />
          </>)}
          {!isNew ? (
            <div style={{ display: "flex", gap: 8, marginTop: 18, flexWrap: "wrap" }}>
              <button type="button" className="sa-btn" data-lens-btn="soft" onClick={() => persist(K.withRec(shared, K.norm({ ...form, archived: !form.archived })), form.archived ? "Вернули в карту" : "Убрали в архив", () => { if (!backToCard(form.archived ? "Вернули в карту" : "Убрали в архив")) setForm(null); })} style={pill(false, { color: text })}>{form.archived ? "Вернуть в карту" : "В архив"}</button>
              <button type="button" className="sa-btn" data-lens-btn="danger" data-wine-del="" onClick={() => { if (!sure) { setSure(true); vibrate("light"); return; } persist(K.without(shared, form.id), "Удалено", () => { setSure(false); if (!backToCard("Удалено")) setForm(null); }); }}
                style={pill(false, { color: red, borderColor: red + "88" })}>{sure ? "Удалить насовсем?" : "Удалить"}</button>
            </div>) : null}
          {note}
        </div>
        <div style={{ position: "fixed", left: 0, right: 0, bottom: 0, zIndex: 30, padding: "12px 16px calc(14px + env(safe-area-inset-bottom, 0px))", display: "flex", gap: 10, background: a11y ? "rgba(245,238,222,0.96)" : bsurf("rgba(21,17,11,0.94)"), borderTop: `1px solid ${gold}33` }}>
          {/* v124: открыли из списка и в нём есть следующее — «Сохранить» и «Сохранить и дальше ›» (отмена — стрелкой «назад»
              в шапке); иначе — «Отмена» и «Сохранить» */}
          {nextRec ? <button type="button" className="sa-btn" data-lens-btn="soft" data-wine-save="" onClick={() => save(false)} disabled={busy || (pic && pic.state === "up")} style={{ ...softBtn, flex: 1, opacity: busy || (pic && pic.state === "up") ? 0.6 : 1 }}>Сохранить</button>
            : <button type="button" className="sa-btn" data-lens-btn="soft" onClick={() => { if (backToCard()) return; setForm(null); setSeq(null); setSure(false); }} style={{ ...softBtn, flex: 1 }}>Отмена</button>}
          {nextRec ? <button type="button" className="sa-btn" data-lens-btn="main" data-wine-save-next={nextRec.id} onClick={() => save(false, true)} disabled={busy || (pic && pic.state === "up")} style={{ ...mainBtn, flex: 1.6, opacity: busy || (pic && pic.state === "up") ? 0.6 : 1 }}>{busy ? "Сохраняю…" : pic && pic.state === "up" ? "Загружаю фото…" : "Сохранить и дальше ›"}</button>
            : <button type="button" className="sa-btn" data-lens-btn="main" data-wine-save="" onClick={() => save(false)} disabled={busy || (pic && pic.state === "up")} style={{ ...mainBtn, flex: 1.6, opacity: busy || (pic && pic.state === "up") ? 0.6 : 1 }}>{busy ? "Сохраняю…" : pic && pic.state === "up" ? "Загружаю фото…" : "Сохранить"}</button>}
        </div>
      </div>
    );
  }

  // ─────────────────────────────── ИМПОРТ
  const addFound = (found, failed = 0, note = "") => setImp({ stage: "review", failed, note, found: found.map((w) => ({ w, dup: live.some((x) => K.same(x, w)) })).map((x) => ({ ...x, keep: !x.dup })) });
  const fromAi = (raw, name) => K.norm({ ...raw, name: name || raw.name }, { ai: K.AI_FIELDS });
  const runNames = (names, withAi) => {
    if (!withAi) { addFound(names.map((n) => K.norm({ name: n }))); return; }
    const found = []; let failed = 0, i = 0;
    const step = () => {
      if (i >= names.length) { addFound(found, failed); return; }
      const part = names.slice(i, i + BATCH);
      setImp({ stage: "work", label: "AI дополняет", done: i, total: names.length, step: BATCH });
      askAi({ mode: "names", names: part }).then((got) => { part.forEach((n, j) => found.push(got[j] ? fromAi(got[j], n) : K.norm({ name: n }))); })
        .catch(() => { failed += part.length; part.forEach((n) => found.push(K.norm({ name: n }))); })
        .then(() => { i += BATCH; step(); });
    };
    step();
  };
  // v122: длинная карта (владелец: «редактор pdf-ку не принял») — ответ мог оборваться; сервер отдаёт целые вина и cut,
  // тогда просим продолжение с вина после последнего прочитанного (after), до MAX_ROUNDS заходов; повторы — мимо
  // v209 (Доп. 535): владелец — «Да, давай» на «Сделать Word и для винной карты?». Файл карты: PDF — как раньше, файлом;
  // Word (.docx) и текст — читаем на телефоне (lib/file-kind.js) и шлём текстом; старый .doc и другое — сразу словами
  const docText = (f, sub) => fileText(f, sub).then((t) => {
    if (!t) throw new Error("В файле не нашлось текста карты.");
    if (t.length > DOC_TEXT_MAX) throw new Error("Текст карты слишком длинный: раздели файл на части.");
    return t;
  }, (e) => { throw new Error(docErr(e)); });
  const onCardFile = (f) => {
    const k = fileKind(f);
    if (k === "pdf") { runSheets([f], "pdf"); return; }
    if (k === "docx" || k === "txt") { runSheets([f], "doc", k); return; }
    setImp({ stage: "pick", err: k === "doc" ? "Старый формат Word (.doc) не открыть. Сохрани карту как .docx или PDF." : "Подойдёт PDF, Word (.docx) или текст (.txt)." });
  };
  // v209 (Доп. 535): kind "doc" — карта из Word или текста (sub: "docx" | "txt"): читаем на телефоне, на сервер — текстом
  const runSheets = (files, kind, sub = "") => {
    const found = [], seen = new Set(); let k = 0, err = "";
    const take = (ws) => { let n = 0; for (const raw of ws) { const w = fromAi(raw); const key = normName(K.title(w)); if (!w.name || seen.has(key)) continue; seen.add(key); found.push(w); n++; } return n; };
    const label = () => (kind === "pdf" ? "Читаю PDF" : kind === "doc" ? (sub === "txt" ? "Читаю текст" : "Читаю Word") : "Читаю страницу")
      + (found.length ? ", прочитано " + K.word(found.length) : "");
    const step = () => {
      if (k >= files.length) {
        if (!found.length) { setImp({ stage: "pick", err: err || K.t.sheetNone }); return; }
        addFound(found, 0, err ? "Дочитать не получилось: " + err + ". Прочитанное можно добавить, а остальное прочитать ещё раз или снять «Фото страницы»." : ""); return;
      }
      const f = files[k];
      setImp({ stage: "work", label: label(), done: k, total: files.length, step: 1 });
      (kind === "pdf" ? fileB64(f) : kind === "doc" ? docText(f, sub) : shrink(f)).then((b) => {
        let round = 0, after = "";
        const ask = () => askAiK(kind === "pdf" ? { mode: "pdf", pdfBase64: b, after } : kind === "doc" ? { mode: "doc", text: b, after }
          : { mode: "photo", imageBase64: b, mime: "image/jpeg", after }).then((j) => {
          const n = take(j.wines); round++;
          setImp({ stage: "work", label: label(), done: k, total: files.length, step: 1 });
          if (j.cut && n && round < MAX_ROUNDS) { after = String(j.wines[j.wines.length - 1].name || ""); return ask(); }
          return undefined;
        });
        return ask();
      }).catch((e) => { err = e.message; })
        .then(() => { k++; step(); });
    };
    step();
  };
  // v122: после листа или PDF у вин только то, что было в карте; ноты, фраза гостю, рассказ и подача — пачками по 15
  // (режим names), только в пустые поля, с пометкой «AI»
  const enrich = () => {
    const base = imp, out = base.found.slice();
    const idx = out.map((x, i) => i).filter((i) => out[i].keep && !out[i].w.short && !(out[i].w.notes || []).length);
    let k = 0, failed = 0;
    const step = () => {
      if (k >= idx.length) { setImp({ ...base, stage: "review", found: out, enriched: true, enrichFailed: failed }); vibrate(failed ? "error" : "success"); return; }
      const part = idx.slice(k, k + BATCH);
      setImp({ stage: "work", label: "AI дополняет", done: k, total: idx.length, step: BATCH });
      askAi({ mode: "names", names: part.map((i) => out[i].w.name) })
        .then((got) => { part.forEach((i, j) => { if (got[j]) out[i] = { ...out[i], w: K.mergeAi(out[i].w, got[j]) }; }); })
        .catch(() => { failed += part.length; })
        .then(() => { k += BATCH; step(); });
    };
    step();
  };
  // v122: фото бутылок пачкой — по снимку: этикетку читает AI, фото для карты ужимается; что уже в карте — см. bottlePlan
  const runBottles = (picked) => {
    // за раз — до 40 снимков: снимки держатся в памяти телефона до сохранения, а одна пачка — это минуты чтения
    const files = picked.slice(0, MAX_SHOTS), cut = picked.length - files.length;
    const found = []; let k = 0, failed = 0;
    const step = () => {
      if (k >= files.length) {
        if (!found.length) { setImp({ stage: "pick", err: "Ни одной этикетки не прочитать: сними бутылки ближе, при свете, этикеткой к камере" }); return; }
        setImp({ stage: "review", bottles: true, failed, found, cut }); return;
      }
      setImp({ stage: "work", label: "Читаю этикетку", done: k, total: files.length, step: 1 });
      const f = files[k];
      Promise.all([smallJpeg(f), shrink(f).then((b) => askAi({ mode: "label", imageBase64: b, mime: "image/jpeg" }))])
        .then(([data, got]) => { const w = fromAi(got[0] || {}); if (!w.name) { failed++; return; } const plan = K.bottlePlan(w, live); found.push({ w, data, plan, keep: plan.keep, dup: plan.kind !== "new" }); })
        .catch(() => { failed++; })
        .then(() => { k++; step(); });
    };
    step();
  };
  // сохранить отмеченные бутылки: фото — в хранилище по одному, потом всё одним сохранением меню
  const saveBottles = async (found) => {
    const keep = found.filter((x) => x.keep);
    if (!keep.length || busy) return;
    setBusy(true); setMsg("");
    const entries = []; let upFail = 0, why = "";
    for (let i = 0; i < keep.length; i++) {
      setImp((p) => (p ? { ...p, saving: i + 1 } : p));
      const x = keep[i];
      let url = "";
      try { url = await uploadPhoto(restaurant, x.plan.to || x.w.id, x.data); } catch (e) { upFail++; if (!why) why = e.message; }
      entries.push({ w: x.w, plan: x.plan, url });
    }
    persist(K.applyBottles(shared, entries), "Сохранено: " + K.word(keep.length) + (upFail ? ". Фото не загрузились у " + K.word(upFail) + ": " + why : ""), () => setImp(null));
  };
  const impPanel = imp ? (
    <div data-lens-card="" data-wine-import={imp.stage} style={{ ...card, margin: "14px 0 6px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <span style={{ ...labelStyle(13.5), color: gold, flex: 1 }}>Импорт</span>
        {imp.stage !== "work" ? <button type="button" className="sa-btn" data-lens="disc" data-lens-x="" aria-label="Закрыть импорт" onClick={() => setImp(null)} style={{ border: 0, background: "none", color: sub, fontSize: 20, cursor: "pointer", width: 32, height: 32, lineHeight: 1 }}>×</button> : null}
      </div>
      {imp.stage === "pick" ? <>
        <div style={{ fontSize: 13, color: sub, lineHeight: 1.5, margin: "4px 0 10px" }}>AI прочитает и заполнит, ты проверишь список и добавишь. Что он допишет сам, будет помечено «AI».</div>
        <div style={{ display: "grid", gap: 8 }}>
          <button type="button" className="sa-btn" data-lens-btn="soft" data-wine-imp="bottles" onClick={() => bottleRef.current && bottleRef.current.click()} style={{ ...softBtn, textAlign: "left", padding: "12px 14px", fontWeight: "normal" }}><b>Фото бутылок</b><br /><span style={{ fontSize: 12.5, color: sub }}>{K.t.bottlesSub}</span></button>
          <button type="button" className="sa-btn" data-lens-btn="soft" data-wine-imp="photo" onClick={() => photoRef.current && photoRef.current.click()} style={{ ...softBtn, textAlign: "left", padding: "12px 14px", fontWeight: "normal" }}><b>Фото страницы</b><br /><span style={{ fontSize: 12.5, color: sub }}>Сними страницу карты, можно несколько снимков сразу</span></button>
          <button type="button" className="sa-btn" data-lens-btn="soft" data-wine-imp="text" onClick={() => setImp({ stage: "text", text: "" })} style={{ ...softBtn, textAlign: "left", padding: "12px 14px", fontWeight: "normal" }}><b>Списком</b><br /><span style={{ fontSize: 12.5, color: sub }}>Вставь названия столбиком: из кассы, Word, переписки</span></button>
          <button type="button" className="sa-btn" data-lens-btn="soft" data-wine-imp="pdf" onClick={() => pdfRef.current && pdfRef.current.click()} style={{ ...softBtn, textAlign: "left", padding: "12px 14px", fontWeight: "normal" }}><b>PDF или Word</b><br /><span style={{ fontSize: 12.5, color: sub }}>Если карта есть файлом: PDF, Word (.docx) или текст</span></button>
        </div>
        {imp.err ? <div role="alert" style={{ fontSize: 13, color: red, marginTop: 8, lineHeight: 1.45 }}>{imp.err}</div> : null}
      </> : null}
      {imp.stage === "text" ? <>
        <textarea data-lens-field="" data-wine-paste="" rows={7} value={imp.text} onChange={(e) => setImp({ ...imp, text: e.target.value })} placeholder={K.t.pastePh} style={{ ...inputSt, marginTop: 8, minHeight: 150 }} />
        <button type="button" className="sa-btn" data-lens-btn="main" data-wine-parse="" onClick={() => { const names = splitNames(imp.text); if (!names.length) { setImp({ ...imp, err: "Не нашлось ни одного названия" }); return; } setImp({ stage: "names", names }); vibrate("light"); }} style={{ ...mainBtn, width: "100%", marginTop: 10, padding: "12px" }}>Разобрать</button>
        {imp.err ? <div role="alert" style={{ fontSize: 13, color: red, marginTop: 8 }}>{imp.err}</div> : null}
      </> : null}
      {imp.stage === "names" ? <>
        <div style={{ fontSize: 14, color: text, margin: "6px 0 8px" }} data-wine-names={imp.names.length}>Нашлось {K.word(imp.names.length)}. {K.t.namesAi}</div>
        <div style={{ maxHeight: 150, overflowY: "auto", fontSize: 13, color: sub, lineHeight: 1.6, marginBottom: 10 }}>{imp.names.map((n, i) => <div key={i}>{i + 1}. {n}</div>)}</div>
        <div style={{ display: "flex", gap: 8 }}>
          <button type="button" className="sa-btn" data-lens-btn="soft" data-wine-bare="" onClick={() => runNames(imp.names, false)} style={{ ...softBtn, flex: "1 1 auto", padding: "11px 10px", fontSize: 13.5, whiteSpace: "nowrap" }}>Только названия</button>
          <button type="button" className="sa-btn" data-lens-btn="main" data-wine-ai-go="" onClick={() => runNames(imp.names, true)} style={{ ...mainBtn, flex: "1 1 auto", padding: "11px 10px", fontSize: 13.5, whiteSpace: "nowrap" }}>Дополнить через AI</button>
        </div>
      </> : null}
      {imp.stage === "work" ? (
        <div role="status" style={{ padding: "8px 0 2px" }}>
          <div style={{ fontSize: 14, color: text }}>{imp.label}{imp.total > 1 ? ": " + Math.min(imp.done + (imp.step || BATCH), imp.total) + " из " + imp.total : "…"}</div>
          <div style={{ height: 4, borderRadius: 2, background: gold + "26", marginTop: 8, overflow: "hidden" }}><div style={{ height: "100%", width: Math.round((imp.done / Math.max(1, imp.total)) * 100) + "%", background: gold, transition: "width .3s" }} /></div>
        </div>) : null}
      {imp.stage === "review" && imp.bottles ? (() => {
        const keepN = imp.found.filter((x) => x.keep).length, newN = imp.found.filter((x) => x.plan.kind === "new").length;
        const toggle = (i) => setImp({ ...imp, found: imp.found.map((x, j) => (j === i ? { ...x, keep: !x.keep } : x)) });
        const what = { attach: K.t.attach, replace: "уже в карте с фото: отметь, чтобы заменить фото" };
        return <>
          <div style={{ fontSize: 13.5, color: text, margin: "6px 0 8px", lineHeight: 1.5 }} data-wine-found={imp.found.length}>
            Прочитано {K.word(imp.found.length)}{newN < imp.found.length ? ", уже в карте: " + (imp.found.length - newN) : ""}. Сними отметку с лишних.
            {imp.failed ? " Этикетку не прочитать на " + shotsWord(imp.failed) + ": их можно снять ещё раз." : ""}
            {imp.cut ? " За раз читаю до " + MAX_SHOTS + " снимков, остальные " + imp.cut + " добавь следующей пачкой." : ""}</div>
          <div style={{ maxHeight: 360, overflowY: "auto" }}>
            {imp.found.map((x, i) => (
              <label key={i} data-wine-bottle-row={i} data-wine-plan={x.plan.kind} style={{ display: "flex", gap: 10, alignItems: "center", padding: "8px 2px", borderTop: i ? `1px solid ${gold}22` : "none", cursor: "pointer" }}>
                <input type="checkbox" checked={x.keep} onChange={() => toggle(i)} style={{ accentColor: gold, width: 18, height: 18, flexShrink: 0 }} />
                <img src={x.data} alt="" style={{ width: 40, height: 54, objectFit: "cover", borderRadius: 7, flexShrink: 0, border: `1px solid ${gold}44` }} />
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: "block", fontFamily: SERIF, fontSize: 14.5, color: text }}>{K.title(x.w)}</span>
                  {K.line(x.w) ? <span style={{ display: "block", fontSize: 12.5, color: sub, lineHeight: 1.4 }}>{K.line(x.w)}</span> : null}
                  {what[x.plan.kind] ? <span style={{ display: "block", fontSize: 12, color: amber, lineHeight: 1.4, marginTop: 2 }}>{what[x.plan.kind]}</span> : null}
                </span>
              </label>))}
          </div>
          <button type="button" className="sa-btn" data-lens-btn="main" data-wine-add="" disabled={!keepN || busy} onClick={() => saveBottles(imp.found)}
            style={{ ...mainBtn, width: "100%", marginTop: 14, padding: "12px", opacity: !keepN || busy ? 0.55 : 1 }}>{busy ? (imp.saving ? "Загружаю фото " + imp.saving + " из " + keepN : "Сохраняю…") : keepN ? "Сохранить " + K.word(keepN) : "Ничего не отмечено"}</button>
        </>;
      })() : null}
      {imp.stage === "review" && !imp.bottles ? (() => {
        const keepN = imp.found.filter((x) => x.keep).length;
        const toggle = (i) => setImp({ ...imp, found: imp.found.map((x, j) => (j === i ? { ...x, keep: !x.keep } : x)) });
        return <>
          <div style={{ fontSize: 13.5, color: text, margin: "6px 0 8px", lineHeight: 1.5 }} data-wine-found={imp.found.length}>
            Нашлось {K.word(imp.found.length)}{imp.found.some((x) => x.dup) ? ", уже в карте: " + imp.found.filter((x) => x.dup).length : ""}. Сними отметку с лишних.
            {imp.failed ? " Для " + K.word(imp.failed) + " AI не ответил: они добавятся только с названием." : ""}</div>
          {imp.note ? <div role="alert" data-wine-imp-note="" style={{ fontSize: 13, color: amber, margin: "0 0 8px", lineHeight: 1.45 }}>{imp.note}</div> : null}
          {imp.enriched ? <div data-wine-enriched="" style={{ fontSize: 13, color: sub, margin: "0 0 8px", lineHeight: 1.45 }}>{imp.enrichFailed ? "AI не ответил для " + K.word(imp.enrichFailed) + ": у них останется то, что было в карте." : "Ноты, фраза гостю и подача дописаны AI: проверишь в редакторе."}</div> : null}
          <div style={{ maxHeight: 320, overflowY: "auto" }}>
            {imp.found.map((x, i) => (
              <label key={i} data-wine-found-row={i} style={{ display: "flex", gap: 10, alignItems: "flex-start", padding: "8px 2px", borderTop: i ? `1px solid ${gold}22` : "none", cursor: "pointer" }}>
                <input type="checkbox" checked={x.keep} onChange={() => toggle(i)} style={{ marginTop: 3, accentColor: gold, width: 18, height: 18 }} />
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: "block", fontFamily: SERIF, fontSize: 14.5, color: text }}>{K.title(x.w)}{x.dup ? <span style={{ fontSize: 12, color: sub }}> · уже в карте</span> : null}</span>
                  {K.line(x.w) || K.price(x.w) ? <span style={{ display: "block", fontSize: 12.5, color: sub, lineHeight: 1.4 }}>{[K.line(x.w), K.price(x.w)].filter(Boolean).join(" · ")}</span> : null}
                </span>
              </label>))}
          </div>
          {!imp.enriched && imp.found.some((x) => x.keep && !x.w.short && !(x.w.notes || []).length) ? (
            <button type="button" className="sa-btn" data-lens-btn="soft" data-lens-ink="" data-wine-enrich="" disabled={busy} onClick={enrich}
              style={{ ...softBtn, width: "100%", marginTop: 12, padding: "11px", fontSize: 13.5, color: gold }}>Дополнить ноты и подачу через AI</button>) : null}
          <button type="button" className="sa-btn" data-lens-btn="main" data-wine-add="" disabled={!keepN || busy} onClick={() => persist(K.withRecs(shared, imp.found.filter((x) => x.keep).map((x) => ({ ...x.w, addedAt: x.w.addedAt || Date.now() }))), "Добавлено: " + K.word(keepN), () => setImp(null))}
            style={{ ...mainBtn, width: "100%", marginTop: 14, padding: "12px", opacity: !keepN || busy ? 0.55 : 1 }}>{busy ? "Сохраняю…" : keepN ? "Добавить " + K.word(keepN) : "Ничего не отмечено"}</button>
        </>;
      })() : null}
      <input ref={photoRef} type="file" accept="image/*" multiple onChange={(e) => { const fs = [...(e.target.files || [])]; e.target.value = ""; if (fs.length) runSheets(fs, "photo"); }} style={{ display: "none" }} />
      <input ref={bottleRef} type="file" accept="image/*" multiple data-wine-bottles-input="" onChange={(e) => { const fs = [...(e.target.files || [])]; e.target.value = ""; if (fs.length) runBottles(fs); }} style={{ display: "none" }} />
      <input ref={pdfRef} type="file" accept={DOC_ACCEPT} onChange={(e) => { const f = e.target.files && e.target.files[0]; e.target.value = ""; if (f) onCardFile(f); }} style={{ display: "none" }} />
    </div>) : null;

  // ─────────────────────────────── ДОПИСАТЬ ПУСТОЕ (v151)
  // Вопрос (что впишет, что не тронет, сколько ждать) → работа (сколько готово, «Остановить») → итог (сколько дописано, что
  // AI не нашёл — списком с «Скопировать названия», кто не ответил; «Проверка подряд», «Проверить крепкое ›», «К списку»)
  if (bulk) {
    const web = bulk.mode === "web";   // v152: «Поискать в интернете»
    const other = K.kind === "spirit" ? "wine" : "spirit", K2 = drinkOf(other);
    const kindRu = (kind) => (kind === "spirit" ? "крепкое" : "вина");
    const close = () => {
      if (bulk.stage === "work") { bulkStop.current = true; setBulk((b) => (b ? { ...b, stopping: true } : b)); vibrate("light"); return; }
      setBulk(null); setMsg("");
    };
    const askN = web ? webN : bulkN, askPlan = web ? wplan : plan;
    const mins = web ? Math.max(1, Math.round((Math.ceil(webN / BULK_PAR) * 30) / 60)) : Math.max(1, Math.round((Math.ceil(bulkN / (BULK_BATCH * BULK_PAR)) * 25) / 60));
    const hereN = live.filter(unchecked).length, otherN = K2.records(shared).filter((w) => w && !w.archived && unchecked(w)).length;
    const label = (t, extra) => <div style={{ ...labelStyle(12.5), color: gold, margin: "14px 0 4px", ...extra }}>{t}</div>;
    const pct = bulk.total ? Math.round((bulk.done / bulk.total) * 100) : 0;
    const title = web ? "Поискать в интернете" : "Дописать пустое";
    return (
      <div style={T.screen} className="sa-screen" data-wine-bulk-screen={bulk.stage} data-wine-bulk-mode={web ? "web" : "gaps"}>
        {Head(title, close)}
        <div style={{ padding: "4px 16px 150px" }}>
          {bulk.stage === "ask" ? <>
            <div data-lens-card="" data-wine-bulk-ask={askN} style={{ ...card, padding: "14px 16px" }}>
              <div style={{ fontFamily: SERIF, fontSize: 18, color: text, lineHeight: 1.3 }}>{!askN ? "Искать нечего" : web ? "AI поищет в интернете " + posAcc(askN) : "AI допишет пустые поля у " + posGen(askN)}</div>
              {askPlan.length ? <div data-wine-bulk-plan="" style={{ fontSize: 13.5, color: sub, marginTop: 4, lineHeight: 1.45 }}>{askPlan.map((p) => kindRu(p.kind) + " — " + p.ids.length).join(", ")}</div> : null}
              {web ? <>
                <div style={{ fontSize: 14, color: text, lineHeight: 1.5, marginTop: 10 }}>О них AI своих знаний не хватило. Поищет на сайтах производителей, импортёров и в винных и барных справочниках и впишет только то, что подтверждает найденная страница.</div>
                {label("Откуда взято")}
                <div style={{ fontSize: 14, color: text, lineHeight: 1.5 }}>Ссылки на страницы сохранятся в позиции: их видно в «Проверке подряд».</div>
              </> : <>
                {label("Что впишет")}
                <div style={{ fontSize: 14, color: text, lineHeight: 1.5 }}>Производителя, страну и регион, сорт или вид, стиль, крепость, подачу и бокал, ноты, фразу гостю и рассказ. Только туда, где пусто.</div>
              </>}
              {label("Не трогает", { marginTop: 12 })}
              <div data-wine-bulk-keep="" style={{ fontSize: 14, color: text, lineHeight: 1.5 }}>Год урожая, объём, цены и порции. Уже вписанное не меняет.</div>
              {web ? <div data-wine-web-cost="" style={{ fontSize: 13, color: text, lineHeight: 1.5, marginTop: 12 }}>Поиск стоит денег: около 3–6 ₽ за позицию, с баланса OpenRouter.</div> : null}
              <div style={{ fontSize: 13, color: sub, lineHeight: 1.5, marginTop: 12 }}>{web ? "Найденное тоже будет с пометкой «AI» и ждёт проверки." : "Дописанное будет с пометкой «AI»: пока не проверишь, позиция не идёт в тренировку."} Займёт около {mins} мин, готовое сохраняется по ходу.</div>
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
              <button type="button" className="sa-btn" data-lens-btn="soft" data-wine-bulk-cancel="" onClick={close} style={{ ...softBtn, flex: 1, padding: "12px" }}>Отмена</button>
              <button type="button" className="sa-btn" data-lens-btn="main" data-wine-bulk-go="" disabled={!askN || busy} onClick={() => runBulk(web ? "web" : "gaps")} style={{ ...mainBtn, flex: 1.3, padding: "12px", opacity: askN ? 1 : 0.55 }}>{web ? "Искать" : "Дописать"}</button>
            </div>
          </> : bulk.stage === "work" ? <>
            <div data-lens-card="" data-wine-bulk-work={bulk.done + "/" + bulk.total} style={{ ...card, padding: "18px 16px", textAlign: "center" }}>
              <div style={{ fontFamily: SERIF, fontSize: 18, color: text, lineHeight: 1.3 }}>{bulk.stopping ? "Останавливаю…" : (web ? "AI ищет в интернете: " : "AI дописывает ") + kindRu(bulk.kind)}</div>
              <div style={{ height: 6, borderRadius: 4, background: gold + "26", overflow: "hidden", margin: "14px 0 0" }}><div style={{ width: Math.max(pct, 3) + "%", height: "100%", background: gold, transition: "width .4s" }} /></div>
              <div data-wine-bulk-count="" style={{ fontSize: 13.5, color: sub, marginTop: 8 }}>{bulk.done} из {bulk.total}{bulk.added ? (web ? " · нашлось у " : " · дописано у ") + posGen(bulk.added) : ""}</div>
              <div style={{ fontSize: 12.5, color: sub, marginTop: 10, lineHeight: 1.5 }}>Готовое сохраняется по ходу. Остановишь — останется то, что уже {web ? "нашлось" : "дописано"}.</div>
            </div>
            <button type="button" className="sa-btn" data-lens-btn="soft" data-wine-bulk-stop="" disabled={!!bulk.stopping} onClick={close} style={{ ...softBtn, width: "100%", marginTop: 14, padding: "12px", opacity: bulk.stopping ? 0.6 : 1 }}>Остановить</button>
          </> : <>
            <div data-lens-card="" data-wine-bulk-done={bulk.list.length + "/" + bulk.none.length + "/" + bulk.failed} style={{ ...card, padding: "16px" }}>
              <div style={{ fontFamily: SERIF, fontSize: 19, color: text }}>{bulk.saveErr ? "Не всё сохранилось" : bulk.stopped ? "Остановлено" : "Готово"}</div>
              <div data-wine-bulk-sum="" style={{ fontSize: 14.5, color: text, marginTop: 8, lineHeight: 1.5 }}>{bulk.list.length
                ? (web ? "Нашлось в интернете у " : "Дописано у ") + posGen(bulk.list.length) + ", полей: " + bulk.fields + (Object.keys(bulk.byKind).filter((k) => bulk.byKind[k]).length > 1 ? " (" + ["wine", "spirit"].filter((k) => bulk.byKind[k]).map((k) => kindRu(k) + " — " + bulk.byKind[k]).join(", ") + ")" : "") + "."
                : web ? "В интернете ничего подходящего не нашлось." : "Дописать ничего не получилось."}</div>
              {web && bulk.list.length ? (
                <div data-wine-web-found="" style={{ fontSize: 13, color: sub, marginTop: 8, lineHeight: 1.55 }}>{bulk.list.slice(0, 6).map((a, k) => (
                  <div key={k}>{a.name}{a.src && a.src.length ? ": " + oneSite(a.src).map((x) => siteOf(x.url)).join(", ") : ""}</div>))}</div>) : null}
              {bulk.none.length ? <>
                <div data-wine-bulk-none={bulk.none.length} style={{ fontSize: 13.5, color: sub, marginTop: 10, lineHeight: 1.5 }}>{web ? "Не нашлось и в интернете у " : "AI не нашёл, что дописать, у "}{posGen(bulk.none.length)}: {bulk.none.slice(0, 6).join(", ")}{bulk.none.length > 6 ? " и ещё " + (bulk.none.length - 6) : ""}. Их можно заполнить руками.</div>
                <button type="button" className="sa-btn" data-lens-btn="soft" data-lens-ink="" data-wine-bulk-copy={bulk.copied ? "1" : ""} onClick={() => copyNames(bulk.none)} style={pill(!!bulk.copied, { marginTop: 8, color: gold })}>{bulk.copied ? "Скопировано ✓" : "Скопировать названия"}</button>
              </> : null}
              {bulk.failed ? <div data-wine-bulk-failed={bulk.failed} style={{ fontSize: 13.5, color: red, marginTop: 10, lineHeight: 1.5 }}>AI не ответил по {posDat(bulk.failed)}: {bulk.err}. Нажми «{title}» ещё раз — он возьмёт только оставшееся.</div> : null}
              {bulk.saveErr ? <div data-wine-bulk-save-err="" style={{ fontSize: 13.5, color: red, marginTop: 10, lineHeight: 1.5 }}>Последняя пачка не сохранилась: проверь связь и права и нажми «{title}» ещё раз.</div> : null}
              {bulk.stopped && !bulk.saveErr ? <div style={{ fontSize: 13, color: sub, marginTop: 10, lineHeight: 1.5 }}>Остальное {web ? "поищется" : "допишется"}, если нажать «{title}» ещё раз.</div> : null}
              {bulk.list.length ? <div style={{ fontSize: 13, color: sub, marginTop: 10, lineHeight: 1.5 }}>{web ? "Найденное помечено «AI», ссылки — в «Проверке подряд»." : "Дописанное помечено «AI»."} Проверь — и позиции вернутся в тренировку.</div> : null}
            </div>
            {!web && webN ? <button type="button" className="sa-btn" data-lens-btn="soft" data-lens-ink="" data-wine-bulk-web={webN} onClick={() => { setBulk({ mode: "web", stage: "ask" }); vibrate("light"); }}
              style={{ ...softBtn, width: "100%", marginTop: 14, padding: "12px", color: gold }}>Поискать в интернете · {webN}</button> : null}
            {hereN ? <button type="button" className="sa-btn" data-lens-btn="main" data-wine-bulk-review={hereN} onClick={() => { setBulk(null); startReview(); }} style={{ ...mainBtn, width: "100%", marginTop: !web && webN ? 8 : 14, padding: "12px" }}>Проверка подряд · {hereN}</button> : null}
            {onKind && otherN && bulk.byKind[other] ? <button type="button" className="sa-btn" data-lens-btn="soft" data-wine-bulk-other={other} onClick={() => { vibrate("light"); onKind(other, "@review"); }}
              style={{ ...softBtn, width: "100%", marginTop: 8, padding: "12px" }}>{other === "spirit" ? "Проверить крепкое" : "Проверить вина"} · {otherN} ›</button> : null}
            <button type="button" className="sa-btn" data-lens-btn="soft" data-wine-bulk-end="" onClick={close} style={{ ...softBtn, width: "100%", marginTop: 8, padding: "12px" }}>К списку</button>
          </>}
        </div>
      </div>);
  }

  // ─────────────────────────────── ПРОВЕРКА ПОДРЯД (v123)
  // Владелец: вин 140+, AI дописал многое. По одному вину на экран: что дописал AI, подсвечено; «Верно» — подтвердить всё
  // и дальше, «Исправить» — форма (сохранил — дальше), «Пропустить» — останется в «Не проверено».
  if (rev) {
    const n = rev.ids.length, cur = rev.i < n ? revCur : null;
    const next = (patch) => setRev((r) => (r ? { ...r, i: r.i + 1, ...patch(r) } : r));
    const ok = () => { if (!cur || busy) return; persist(K.withRec(shared, K.norm(K.confirm(cur, who))), "«" + cur.name + "» проверено", () => next((r) => ({ ok: r.ok + 1 }))); };
    return (
      <div style={T.screen} className="sa-screen" data-wine-review-screen={rev.i + "/" + n}>
        {Head("Проверка подряд", () => { setRev(null); setMsg(""); })}
        <div style={{ padding: "4px 16px 150px" }}>
          {cur ? <>
            <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "2px 2px 10px" }}>
              <div style={{ flex: 1, height: 4, borderRadius: 3, background: gold + "26", overflow: "hidden" }}><div style={{ width: Math.round((rev.i / Math.max(1, n)) * 100) + "%", height: "100%", background: gold, transition: "width .3s" }} /></div>
              <span data-wine-review-pos="" style={{ fontSize: 12.5, color: sub, whiteSpace: "nowrap" }}>{rev.i + 1} из {n}</span>
            </div>
            <div data-lens-card="" data-wine-review={cur.id} style={{ ...card, padding: "14px 16px" }}>
              <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                {cur.img ? <img src={cur.img} alt="" style={{ width: 58, height: 78, objectFit: "cover", borderRadius: 9, border: `1px solid ${gold}44`, flexShrink: 0, display: "block" }} /> : null}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontFamily: SERIF, fontSize: 18, color: text, lineHeight: 1.25 }}>{K.title(cur)}</div>
                  {webLine(cur, { marginTop: 4 })}
                  {unchecked(cur) ? <div data-wine-review-ai="" style={{ fontSize: 12.5, color: amber, marginTop: 4, lineHeight: 1.45 }}>AI дописал: {cur.ai.map((f) => K.FIELD_RU[f] || f).join(", ")}</div>
                    : <div style={{ fontSize: 12.5, color: sub, marginTop: 4 }}>Уже проверено</div>}
                </div>
              </div>
              {K.reviewRows(cur).map((r) => (
                <div key={r.key} data-wine-rrow={r.key} data-wine-rrow-ai={r.ai ? "1" : ""} style={{ marginTop: 11, paddingLeft: 10, borderLeft: `2px solid ${r.ai ? amber : gold + "33"}` }}>
                  <div style={{ ...labelStyle(12.5), color: r.ai ? amber : gold }}>{r.label}{r.ai ? aiTag : null}</div>
                  <div style={{ fontSize: 14, color: text, lineHeight: 1.45, marginTop: 2 }}>{r.value}</div>
                </div>))}
            </div>
            <div style={{ fontSize: 12.5, color: sub, lineHeight: 1.5, margin: "10px 2px 0" }}>{K.t.reviewSkip}</div>
          </> : (
            <div data-lens-card="" data-wine-review-done={rev.ok + "/" + rev.fix + "/" + rev.skip} style={{ ...card, textAlign: "center", padding: "22px 16px", marginTop: 8 }}>
              <div style={{ fontFamily: SERIF, fontSize: 19, color: text }}>{n ? "Проверка закончена" : K.t.reviewNone}</div>
              <div style={{ fontSize: 14, color: sub, marginTop: 8, lineHeight: 1.5 }}>{n ? "Проверено: " + rev.ok + " · исправлено: " + rev.fix + " · пропущено: " + rev.skip + (rev.skip ? ". Пропущенные остались в «Не проверено»." : ".") : "Всё, что дописал AI, уже подтверждено."}</div>
              <button type="button" className="sa-btn" data-lens-btn="main" data-wine-review-end="" onClick={() => { setRev(null); setMsg(""); }} style={{ ...mainBtn, width: "100%", marginTop: 16, padding: "12px" }}>К списку</button>
            </div>)}
          {note}
        </div>
        {cur ? (
          <div style={{ position: "fixed", left: 0, right: 0, bottom: 0, zIndex: 30, padding: "12px 16px calc(14px + env(safe-area-inset-bottom, 0px))", display: "flex", gap: 8, background: a11y ? "rgba(245,238,222,0.96)" : bsurf("rgba(21,17,11,0.94)"), borderTop: `1px solid ${gold}33` }}>
            <button type="button" className="sa-btn" data-lens-btn="soft" data-wine-review-skip="" disabled={busy} onClick={() => { next((r) => ({ skip: r.skip + 1 })); setMsg(""); vibrate("light"); }} style={{ ...softBtn, flex: 1, padding: "12px 6px", fontSize: 14 }}>Пропустить</button>
            <button type="button" className="sa-btn" data-lens-btn="soft" data-wine-review-fix="" disabled={busy} onClick={() => { setForm({ ...blank(), ...cur }); setSeq(null); setAiErr(""); setMsg(""); setSure(false); vibrate("light"); }} style={{ ...softBtn, flex: 1, padding: "12px 6px", fontSize: 14 }}>Исправить</button>
            <button type="button" className="sa-btn" data-lens-btn="main" data-wine-review-ok="" disabled={busy} onClick={ok} style={{ ...mainBtn, flex: 1.3, padding: "12px 6px", fontSize: 14, opacity: busy ? 0.6 : 1 }}>{busy ? "Сохраняю…" : "Верно"}</button>
          </div>) : null}
      </div>);
  }

  // ─────────────────────────────── СПИСОК
  const pool = only === "archive" ? wines.filter((w) => w.archived) : live;
  const gapF = K.gapTest(only);
  const list = K.find(pool, q).filter((w) => (only === "unchecked" ? unchecked(w) : only === "glass" ? K.pathTest(w) : only === "stop" ? !!w.stop : gapF ? gapF(w) : true));
  const uncheckedN = live.filter(unchecked).length, archN = wines.length - live.length, glassN = live.filter(K.pathTest).length;
  const withPics = wines.some((w) => w.img);
  const quick = (w, patch, okText) => persist(K.withRec(shared, K.norm({ ...w, ...patch })), okText);
  const gaps = K.gapCounts(wines);
  const order = K.groups(list).flatMap(([, ws]) => ws.map((w) => w.id));   // для «Сохранить и дальше»: порядок, как на экране
  return (
    <div style={T.screen} className="sa-screen" data-wine-editor={live.length}>
      {Head(K.t.editor, onBack)}
      <div style={{ padding: "0 16px 140px" }}>
        {/* v124: сводка — сколько вин, сколько проверено (и «Проверка подряд»), что дописать; чип пробела фильтрует список */}
        {live.length ? (
          <div data-lens-card="" data-wine-sum-card="" style={{ ...card, padding: "12px 14px", margin: "2px 0 14px" }}>
            <div data-wine-sum-line="" style={{ fontFamily: SERIF, fontSize: 15.5, color: text, lineHeight: 1.35 }}>{K.word(live.length) + (glassN ? " · " + K.t.pathSum + " " + glassN : "") + (archN ? " · в архиве " + archN : "")}</div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 8 }}>
              <div style={{ flex: 1, height: 4, borderRadius: 3, background: gold + "26", overflow: "hidden" }}><div style={{ width: Math.round(((live.length - uncheckedN) / live.length) * 100) + "%", height: "100%", background: uncheckedN ? gold : green }} /></div>
              <span data-wine-checked={live.length - uncheckedN + "/" + live.length} style={{ fontSize: 12.5, color: sub, whiteSpace: "nowrap" }}>{uncheckedN ? "проверено " + (live.length - uncheckedN) + " из " + live.length : "всё проверено ✓"}</span>
            </div>
            {uncheckedN && !imp ? (
              <button type="button" className="sa-btn" data-lens-btn="soft" data-lens-ink="" data-wine-review-start={uncheckedN} onClick={startReview}
                style={{ ...softBtn, width: "100%", marginTop: 12, padding: "10px", fontSize: 14, color: gold }}>Проверка подряд · {uncheckedN}</button>) : null}
            {/* v151 (Доп. 475): вся барная карта за раз — AI пишет только в пустые поля (год, объём, цены и порции не трогает) */}
            {bulkN && loaded && !imp ? (
              <button type="button" className="sa-btn" data-lens-btn="soft" data-lens-ink="" data-wine-bulk={bulkN} onClick={() => { remember(); setBulk({ stage: "ask" }); setMsg(""); vibrate("light"); }}
                style={{ ...softBtn, width: "100%", marginTop: uncheckedN ? 8 : 12, padding: "10px", fontSize: 14, color: gold }}>Дописать пустое · {bulkN}</button>) : null}
            {/* v152 (Доп. 476): о ком AI своих знаний не хватило — поиск в интернете (стоит денег: только по нажатию) */}
            {webN && loaded && !imp ? (
              <button type="button" className="sa-btn" data-lens-btn="soft" data-lens-ink="" data-wine-web={webN} onClick={() => { remember(); setBulk({ mode: "web", stage: "ask" }); setMsg(""); vibrate("light"); }}
                style={{ ...softBtn, width: "100%", marginTop: uncheckedN || bulkN ? 8 : 12, padding: "10px", fontSize: 14, color: gold }}>Поискать в интернете · {webN}</button>) : null}
            {K.GAPS.some(([k]) => gaps[k]) ? <>
              <div style={{ ...labelStyle(12.5), color: gold, margin: "12px 0 6px" }}>Что дописать</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {K.GAPS.filter(([k]) => gaps[k]).map(([k, t]) => (
                  <button key={k} type="button" aria-pressed={only === k} data-wine-gap={k} data-lens-btn={only === k ? "tab" : "soft"} data-lens-ink="" onClick={() => { setOnly(only === k ? "all" : k); vibrate("light"); }}
                    style={pill(only === k, { fontSize: 12.5, padding: "5px 10px" })}>{t} · {gaps[k]}</button>))}
              </div>
            </> : null}
          </div>
        ) : <div style={{ fontSize: 13.5, color: sub, margin: "2px 2px 10px" }}>Пока пусто. Добавляй по одному или импортом: фото страниц карты, списком названий, PDF.</div>}
        <div style={{ display: "flex", gap: 8 }}>
          <button type="button" className="sa-btn" data-lens-btn="main" data-wine-new="" onClick={() => { remember(); setForm(blank()); setSeq(null); setAiErr(""); setMsg(""); vibrate("light"); }} style={{ ...mainBtn, flex: 1.3, padding: "12px", fontSize: 14.5 }}>{K.t.addOne}</button>
          <button type="button" className="sa-btn" data-lens-btn={imp ? "tab" : "soft"} data-wine-import-open="" onClick={() => { setImp(imp ? null : { stage: "pick" }); vibrate("light"); }} style={{ ...softBtn, flex: 1, padding: "12px", fontSize: 14.5 }}>Импорт</button>
        </div>
        {impPanel}
        {note}
        {wines.length ? <>
          <input data-lens-field="" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={K.t.findOne} aria-label={K.t.findOne} style={{ ...inputSt, marginTop: 14 }} {...SEARCH_ATTRS} />
          <div className="sa-hscroll" role="group" aria-label="Показать" style={{ display: "flex", gap: 6, overflowX: "auto", padding: "10px 0 4px" }}>
            {[["all", "Все"], ...(uncheckedN ? [["unchecked", "Не проверено · " + uncheckedN]] : []), ["glass", K.t.pathChip], ["stop", "Сегодня нет"], ...(archN ? [["archive", "Архив"]] : []),
              ...K.GAPS.filter(([k]) => k === only).map(([k, t]) => [k, t + " · " + gaps[k]])].map(([k, t]) => (
              <button key={k} type="button" aria-pressed={only === k} data-wine-filter={k} data-lens-btn={only === k ? "tab" : "soft"} data-lens-ink="" onClick={() => { setOnly(k); vibrate("light"); }} style={pill(only === k, { flexShrink: 0 })}>{t}</button>))}
          </div>
          {!list.length ? <div style={{ fontSize: 14, color: sub, padding: "16px 2px" }}>Здесь пусто.</div> : null}
          {/* v122 (Доп. 435), владелец: «Да, давай добавим» — на 140 винах «Верно» по одному долго: пролистал, проверил глазами
              и одним касанием (с переспросом) подтвердил все, что сейчас в списке (с поиском — только найденные) */}
          {only === "unchecked" && list.length ? (
            <button type="button" className="sa-btn" data-lens-btn={sureAll ? "main" : "soft"} data-lens-ink="" data-wine-ok-all={sureAll ? "sure" : ""} disabled={busy}
              onClick={() => { if (!sureAll) { setSureAll(true); vibrate("light"); return; }
                persist(K.withRecs(shared, list.map((w) => K.norm(K.confirm(w, who)))), "Проверено: " + K.word(list.length), () => { setSureAll(false); setOnly("all"); }); }}
              style={{ ...(sureAll ? mainBtn : softBtn), width: "100%", margin: "6px 0 4px", padding: "11px", fontSize: 13.5, ...(sureAll ? {} : { color: gold }) }}>
              {sureAll ? "Подтвердить все " + list.length + "? Коснись ещё раз" : "Верно для всех в списке: " + list.length}</button>) : null}
          {K.groups(list).map(([k, ws]) => (
            <div key={k}>
              <div style={{ ...labelStyle(13.5), color: gold, margin: "14px 2px 6px" }}>{K.GROUP[k]} · {ws.length}</div>
              {ws.map((w) => {
                const open = () => { remember(); setForm({ ...blank(), ...w }); setSeq({ ids: order, at: order.indexOf(w.id) }); setAiErr(""); setMsg(""); setSure(false); vibrate("light"); };
                return (
                  <div key={w.id} data-lens-card="" data-wine-erow={w.id} style={{ ...card, marginBottom: 8, padding: "10px 12px", display: "flex", gap: 10, alignItems: "center" }}>
                    {withPics ? <WineThumb w={w} gold={gold} a11y={a11y} onClick={open} /> : null}
                    <div role="button" tabIndex={0} onClick={open} {...onActivate(open)} style={{ flex: 1, minWidth: 0, cursor: "pointer" }}>
                      <div style={{ fontFamily: SERIF, fontSize: 15, color: text, lineHeight: 1.3, opacity: w.stop ? 0.6 : 1 }}>{titleParts(K, w).main}</div>
                      {titleParts(K, w).orig ? <div data-wine-orig="" style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: 12.5, color: sub, lineHeight: 1.35 }}>{titleParts(K, w).orig}</div> : null}
                      {K.line(w) ? <div style={{ fontSize: 12.5, color: sub, marginTop: 2, lineHeight: 1.4 }}>{K.line(w)}</div> : null}
                      <div style={{ fontSize: 12, marginTop: 3, display: "flex", gap: 8, flexWrap: "wrap" }}>
                        {K.price(w) ? <span style={{ color: text }}>{K.price(w)}</span> : null}
                        {w.stop ? <span style={{ color: red }}>сегодня нет</span> : null}
                        {unchecked(w) ? <span style={{ color: amber }}>AI: {w.ai.slice(0, 4).map((f) => K.FIELD_RU[f] || f).join(", ")}{w.ai.length > 4 ? "…" : ""}</span> : null}
                      </div>
                    </div>
                    {unchecked(w) && !w.archived ? <button type="button" className="sa-btn" data-lens-btn="soft" data-wine-ok={w.id} disabled={busy} onClick={() => quick(K.confirm(w, who), {}, "«" + w.name + "» проверено")}
                      style={pill(false, { color: text, flexShrink: 0 })}>Верно</button> : null}
                  </div>);
              })}
            </div>))}
        </> : null}
      </div>
    </div>
  );
}
