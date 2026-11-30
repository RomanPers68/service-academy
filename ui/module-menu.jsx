// ui/module-menu.jsx — раздел как меню ресторана (Доп. 292).
// Было: список карточек-уроков под цветной шапкой. Стало: меню раздела —
// строки с отточием, описания курсивом, «пройден» от руки, тест — под сургучной
// печатью, текущий шаг — карточка с кнопкой. Вся прежняя информация на месте:
// значок, метка, название и подзаголовок раздела, номер шага, тип урока, что
// пройдено, сданный тест. Плюс время каждого шага и сколько осталось.
import React from "react";
import { ensureTableCss } from "./table-css";
import { Ic, Wax } from "./table-bits";
import { MOD_SVG, UI_SVG } from "./icons";
import { inkOf } from "../lib/tracks";
import { onActivate, vibrate } from "../lib/utils";
import { sfx } from "../lib/sfx";   // v57 (Доп. 370)
import { GOLD_N, CREDIT_N } from "../lib/marks";
import { practicePool, quizPool } from "../lib/table-pick";
import { INFO_NOTE } from "../lib/info-topics";   // v144 (Доп. 465): тема «для ознакомления» — записка под названием
import { useLessonPhotos, useCover, CoverEditButton, CoverPhoto, PhotoWait } from "./lesson-photo";   // v157 (Доп. 481): обложка раздела; v163: фото проявляется
import { moduleCover, modCoverId } from "../lib/lesson-photo";
import { sectionIntro, sectionPos, introLessonOfModule, introUk, introOfModule, SECTION_BOX } from "../lib/intro-video";   // v175 (Доп. 500): кадр видео-знакомства — обложкой раздела
import { IntroWarm } from "./intro-video";   // v177 (Доп. 502): ролик раздела — заранее, пока человек в разделе
import { ConceptFoot } from "./concept-foot";   // v192 (Доп. 517): «Ознакомлен(а)» и рассказ гостю внизу раздела «О нас»

const KIND = { lesson: "урок", quiz: "тест", practice: "практика", dialogue: "живой диалог", build: "сборка" };
const DONE_WORD = { lesson: "пройден", quiz: "сдан", practice: "сыграно", dialogue: "пройден", build: "собрано" };
const plural = (n, a, b, c) => { const m10 = n % 10, m100 = n % 100; if (m10 === 1 && m100 !== 11) return a; if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return b; return c; };

// что уже было «пройдено» при прошлом показе меню — чтобы новое «пройден» вписывалось от руки
const seenDone = new Map();
const SEAL_KEY = "sa_seal_seen";   // разделы, на которых печать уже «опускалась»

function detail(l, est) {
  const q = (l.questions || []).length, s = (l.situations || []).length;
  if (l.type === "quiz") return q ? q + " " + plural(q, "вопрос", "вопроса", "вопросов") : "тест раздела";
  if (l.type === "practice") return s ? s + " " + plural(s, "ситуация", "ситуации", "ситуаций") : "игра";
  if (l.type === "dialogue") return "разговор с гостем";
  if (l.type === "build" && l.flow) return "собери по шагам";   // v142: «Приёмка поставки» у бара — по шагам, а не у стойки
  if (l.type === "build") return l.role && l.role !== "bar" ? "собери по шагам" : "собери у стойки";   // v141: «Сборка» менеджера — не у стойки
  return "≈ " + est + " мин";
}

// v30 (Доп. 313, 315, 316): под шапкой темы — её свежесть и действия: «Освежить» (тема пройдена),
// «Зачёт на опыт» (не пройдена), «Раунд мастера» (пройдена, ещё не золотая). topic — что знает App:
// { f: свежесть, credit, gold, canCredit, canGold, canRefresh, tried: зачёт сегодня уже сдавали }
// canRefresh === false — в теме нечем освежать (одни уроки): ни свежести, ни кнопки
// v40: действия — крупные плитки (значок, название, что внутри), «Погреб тем ›» — кнопка.
// n — сколько заданий в заходе: refresh (освежение берёт 3 задания «у стола»), gold, credit, quiz —
// у темы одни вопросы теста (тогда освежают вопросы, а не ситуации)
function TopicActs({ topic, acts, passive, n }) {
  if (!topic || !acts) return null;
  const { f, credit, gold, canCredit, canGold, canRefresh, tried, done } = topic;
  const off = passive ? -1 : undefined;
  // в подписях плиток число не отрывается от слова, а «· 1 мин» и «→» — от того, что перед ними
  // (неразрывные пробелы \u00A0; в aria-label и в словах, которые ищут тесты, — обычные)
  const NB = "\u00A0";
  const tasks = (k, nb) => k + (nb ? NB : " ") + plural(k, "задание", "задания", "заданий");
  const tile = (key, cls, icon, title, sub, label, onClick, disabled) => (
    <button key={key} type="button" tabIndex={off} className={"tbm-act" + cls} disabled={disabled} onClick={onClick} aria-label={label}>
      <span className="tbm-act-ic" aria-hidden="true">{icon}</span>
      <span className="tbm-act-tx"><span className="tbm-act-t">{title}</span><span className="tbm-act-s">{sub}</span></span>
    </button>
  );
  const items = [];
  if (done) {
    const hot = f && f.level !== "fresh";
    if (acts.onRefresh && canRefresh !== false) {
      const what = n.quiz ? plural(n.refresh, "вопрос", "вопроса", "вопросов") : plural(n.refresh, "ситуация", "ситуации", "ситуаций");
      items.push(tile("r", hot ? " hot" : "", <Ic n="refresh" s={18} />, "Освежить", n.refresh + NB + what + NB + "· 1" + NB + "мин",
        "Освежить · 1 мин · " + n.refresh + " " + what, acts.onRefresh));
    }
    if (acts.onGold && canGold) {
      items.push(gold
        ? tile("g", " gold got", UI_SVG.crown("currentColor", 18), "Золото" + NB + "· ещё" + NB + "раз", "побей свой рекорд", "Золото · ещё раз, побей свой рекорд", acts.onGold)
        : tile("g", " gold", UI_SVG.crown("currentColor", 18), "Раунд мастера", tasks(n.gold, true) + NB + "→ тема золотая",
          "Раунд мастера · " + tasks(n.gold) + ", тема станет золотой", acts.onGold));
    }
  } else if (acts.onCredit && canCredit) {
    items.push(tried
      ? tile("c", "", <Ic n="clock" s={18} />, "Зачёт на опыт", "новая попытка" + NB + "завтра", "Зачёт на опыт · новая попытка завтра", undefined, true)
      : tile("c", "", <Ic n="check" s={18} />, "Я это умею", "зачёт на опыт" + NB + "· " + tasks(n.credit, true), "Я это умею: зачёт на опыт · " + tasks(n.credit), acts.onCredit));
  }
  const line = done ? freshLine(f) : null;
  const marks = [credit ? "зачтено по опыту" : "", gold ? "золотая тема" : ""].filter(Boolean).join(" · ");
  if (!items.length && !line && !marks) return null;
  // строка свежести переносится только между частями («тема свежая · ещё 6 дней · золотая тема»)
  // v73 (Доп. 386): строка — курсивом обычными буквами (был капс через CSS), поэтому первая буква — заглавная
  const parts = [line, marks].filter(Boolean).join(" · ").replace(/^./, (c) => c.toUpperCase()).split(" · ");
  return (
    <div className="tbm-acts">
      {line || marks ? <div className={"tbm-fresh" + (f && f.level !== "fresh" ? " " + f.level : "") + (f && f.updated ? " upd" : "")}>
        <span className="tbm-fresh-t">{parts.map((p, i) => <React.Fragment key={i}>{i ? " " : null}<span>{p + (i < parts.length - 1 ? " ·" : "")}</span></React.Fragment>)}</span>
        {acts.onCellar && done ? <button type="button" className="tbm-cellar" tabIndex={off} onClick={acts.onCellar}>Погреб тем ›</button> : null}</div> : null}
      {items.length ? <div className="tbm-actrow">{items}</div> : null}
    </div>
  );
}
// сколько заданий в каждом заходе — как их наберёт App (lib/marks.js): освежение — 3 задания
// «у стола», раунд мастера — до GOLD_N, зачёт — до CREDIT_N (в маленькой теме — сколько есть)
function topicCounts(mod) {
  const p = practicePool(mod).length, q = quizPool(mod).length;
  const table = p || q;
  return { refresh: Math.max(1, Math.min(3, table)), quiz: !p, gold: Math.min(GOLD_N, p + q) || GOLD_N, credit: Math.min(CREDIT_N, p + q) || CREDIT_N };
}
function freshLine(f) {
  if (!f) return "";
  if (f.updated) return "урок обновили, освежи";
  if (f.level === "faded") return "тема выдохлась";
  if (f.level === "fading") return "тема выдыхается";
  return "тема свежая" + (f.dueIn ? " · ещё " + f.dueIn + " " + plural(f.dueIn, "день", "дня", "дней") : "");
}

export function ModuleMenu({ mod, completed = {}, quizDone = {}, onLesson, onBack, a11y = false, estMins, fmtMins, embedded = false, passive = false, tint = null, topic = null, acts = null, profile = null }) {
  // passive — соседняя страница в листаемом треке (видна краем): ничего не отмечает
  // «увиденным» — ни печать, ни «пройден» от руки; анимации сыграют, когда страница станет текущей
  // tint (Доп. 308) — оттенок темы в треке: ленточка, значок и отметка текущего шага; текст — цвета трека
  const deco = tint || mod.color;
  ensureTableCss();
  // v157 (Доп. 481): обложка раздела — своё фото раздела («mod:<раздел>»), а нет — фото первого урока, у которого оно есть.
  // Владелец (14.11) на набросок «то же у раздела в треке»: «Да, все прекрасно, мне нравится»; ставит руководитель —
  // фотоаппарат справа сверху (лист «Фото раздела», как у фото урока). Соседняя страница трека рисуется так же, но не нажимается.
  const photos = useLessonPhotos();
  // v175 (Доп. 500): у раздела с видео-знакомством обложка — кадр из видео, пока у раздела нет своего фото. Владелец
  // (18.11) на снимке раздела: «не видно фото заглавной видео». Кадр лежит в приложении (public/video), лицо — над
  // заголовком раздела (lib/intro-video.js, sectionPos).
  const cov0 = moduleCover(photos, mod);
  const intro = sectionIntro(mod, cov0);
  const poster = intro ? intro.poster : "";
  const cov = poster ? null : cov0;
  // место под обложку — сразу, как известно, что фото есть (пока едет — тихая подложка): шапка раздела не прыгает.
  // Соседней странице хватает превью; фото не пришло совсем (нет связи) — карточка прежняя.
  // v163 (Доп. 488): целое фото уже в памяти (его готовят заранее) — соседняя страница берёт сразу его ("ready"), и когда
  // она становится текущей, резкость не меняется; фото, приехавшее позже экрана, проявляется (CoverPhoto), а не встаёт разом.
  const { src: covSrc, gone: covGone } = useCover(cov ? cov.id : null, cov ? cov.info.ver : "", passive ? "ready" : true);
  const covered = !!poster || (!!cov && !covGone);
  // v228 (Доп. 554): одна обложка на оба случая. Руководитель ставит своё фото вместо кадра ролика — кадр остаётся, пока
  // фото едет, и фото проявляется поверх него (CoverPhoto), а не «кадр пропал, фото проступает на тёмном». Положение лица
  // на кадре — по настоящей ширине обложки этого телефона: на широком iPhone подбородок уходил под строку «Урок 0 · 6 шагов».
  const introAny = introOfModule(mod);
  const coverSrc0 = poster || covSrc || "";
  const keepSrc = React.useRef("");
  if (coverSrc0) keepSrc.current = coverSrc0;
  const coverSrc = coverSrc0 || (covered ? keepSrc.current : "");
  const coverRef = React.useRef(null);
  const [coverW, setCoverW] = React.useState(0);
  React.useLayoutEffect(() => {
    const el = coverRef.current;
    if (!el) return undefined;
    const upd = () => { const w = el.clientWidth || 0; setCoverW((x) => (Math.abs(x - w) > 0.5 ? w : x)); };
    upd();
    let ro = null;
    try { ro = new ResizeObserver(upd); ro.observe(el); } catch (e) { window.addEventListener("resize", upd); }
    return () => { try { if (ro) ro.disconnect(); } catch (e) { /* */ } window.removeEventListener("resize", upd); };
  }, [covered]);
  const est = (l) => { try { return estMins ? estMins(l) : 1; } catch (e) { return 1; } };
  const fmt = (m) => (fmtMins ? fmtMins(m) : m + " мин");
  const lessons = mod.lessons || [];
  const isDone = (l) => (l.type === "quiz" ? !!quizDone[l.id] : !!completed[l.id]);
  const real = lessons.filter((l) => l.type !== "result");
  const doneN = real.filter(isDone).length;
  const total = real.reduce((a, l) => a + est(l), 0);
  const left = real.reduce((a, l) => a + (isDone(l) ? 0 : est(l)), 0);
  const curIdx = lessons.findIndex((l) => l.type !== "result" && !isDone(l));
  const ink = inkOf(mod.color, a11y);
  const prev = seenDone.get(mod.id);
  const fresh = new Set(prev && !passive ? real.filter((l) => isDone(l) && !prev.has(l.id)).map((l) => l.id) : []);
  React.useEffect(() => { if (!passive) seenDone.set(mod.id, new Set(real.filter(isDone).map((l) => l.id))); });
  const vars = { "--role-ink": ink, "--role-fill": deco, "--role-edge": deco + "88", "--role-wash": deco + "40" };
  const lastIdx = lessons.length - 1;
  // Доп. 297: раздел пройден целиком — сургучная печать; «опускается» один раз
  const sealed = real.length > 0 && doneN >= real.length;
  const sealSeen = () => { try { const m = JSON.parse(localStorage.getItem(SEAL_KEY) || "{}") || {}; return !!m[mod.id]; } catch (e) { return true; } };
  // решается один раз — в момент, когда страница стала текущей (не во время показа краем)
  const stampRef = React.useRef(null);
  if (!passive && stampRef.current === null) stampRef.current = sealed && !sealSeen();
  const stampNow = !!stampRef.current;
  const showSeal = sealed && (!passive || sealSeen());
  const counts = React.useMemo(() => topicCounts(mod), [mod]);
  React.useEffect(() => {
    if (!sealed || passive) return;
    try { const m = JSON.parse(localStorage.getItem(SEAL_KEY) || "{}") || {}; if (!m[mod.id]) { m[mod.id] = 1; localStorage.setItem(SEAL_KEY, JSON.stringify(m)); } } catch (e) {}
  }, [sealed, mod.id, passive]);
  // v57 (Доп. 370): печать опускается — тихий колокольчик и отдача (один раз, вместе с анимацией)
  React.useEffect(() => { if (stampNow) { const t = setTimeout(() => { sfx("done"); vibrate("success"); }, 380); return () => clearTimeout(t); } return undefined; }, [stampNow]);

  return (
    <div className="tbm" style={vars}>
      {/* Доп. 307: в листаемом треке меню — страница, кнопки «Назад» у него нет */}
      {embedded ? null : (
        <div className="sa-tophead" style={{ padding: "44px 18px 8px" }}>
          <button onClick={onBack} style={{ background: "none", border: "none", padding: 0, cursor: "pointer", color: a11y ? "#6B5B40" : "#A29679", fontSize: 15, fontFamily: "Georgia, serif" }}>‹ Назад</button>
        </div>
      )}
      {/* v40: печать висит на верхнем левом углу меню, над строкой «урок · шаги» — место под неё
          (.sealed) зависит только от того, пройден ли раздел: у соседней страницы оно то же,
          даже пока сама печать ещё не «опустилась» */}
      <div className={"tbm-menu" + (sealed ? " sealed" : "") + (covered ? " covered" : "")} data-mod-cover={covered ? (poster ? "video" : cov.own ? "own" : "lesson") : undefined}>
        {covered ? <div className="tbm-cover" aria-hidden="true" ref={coverRef}>
          <CoverPhoto src={coverSrc} wait={poster ? null : <PhotoWait />}
            style={(s) => (introAny && s === introAny.poster ? { objectPosition: sectionPos(introAny, coverW || SECTION_BOX.w, SECTION_BOX.h, sealed ? SECTION_BOX.chin - 18 : SECTION_BOX.chin) } : undefined)} />
        </div> : null}
        <span className="tbm-lasse" aria-hidden="true" style={{ background: "linear-gradient(180deg,transparent 40%,rgba(0,0,0,.28))," + (deco || "#8B3020") }} />
        <CoverEditButton id={modCoverId(mod.id)} title={mod.title} profile={profile} a11y={a11y} list={photos} onPhoto={covered} passive={passive} style={{ top: 10, right: 46 }}
          note={poster ? "Сейчас на обложке кадр из видео-знакомства. Своё фото раздела встанет вместо него."
            : cov && !cov.own ? "Сейчас на обложке фото урока «" + cov.lesson + "». Своё фото раздела встанет вместо него." : ""}
          also="Это же фото видно на главной, в билете «Начать», пока сотрудник проходит раздел." />
        {/* v177 (Доп. 502): человек в разделе с видео-знакомством — ролик берём заранее, чтобы в уроке он пошёл сразу */}
        {!passive && introLessonOfModule(mod) ? <IntroWarm lessonId={introLessonOfModule(mod)} uk={introUk(profile)} /> : null}
        {showSeal ? <span className={"tbm-seal" + (stampNow ? " stamp" : "")} aria-hidden="true"><Wax s={46} /></span> : null}
        <div className="tbm-head">
          {/* v32 (Доп. 334): значок темы — в одной строке с меткой (меню компактнее, без лишней прокрутки) */}
          <div className="tbm-top">
            {mod.icon ? <div className="tbm-icon">{(MOD_SVG[mod.icon] || UI_SVG.book)(deco, 20)}</div> : null}   {/* v75: неизвестный значок темы — книгой, не эмодзи */}
            <div className="tbm-eyebrow" style={{ color: ink }}>{[mod.tag, real.length + " " + plural(real.length, "шаг", "шага", "шагов"), "≈ " + fmt(total)].filter(Boolean).join(" · ")}</div>
          </div>
          <h2 className="tbm-title">{mod.title}</h2>
          {mod.subtitle ? <p className="tbm-sub">{mod.subtitle}</p> : null}
          {mod.info ? <div className="tbm-infonote" role="note">{INFO_NOTE}</div> : null}
          {sealed ? <div className="tbm-sealnote" role="note">Раздел пройден · печать</div> : null}
          {/* v73 (Доп. 386): разделитель — одна тонкая линия без звезды (половинки сходятся; высота — как была со звездой) */}
          <div className="tbm-orn" aria-hidden="true" style={{ gap: 0, height: 10.5 }}><i /><i /></div>
          <TopicActs topic={topic ? { ...topic, done: sealed } : null} acts={acts} passive={passive} n={counts} />
        </div>
        <ol className="tbm-list" aria-label={"Шаги раздела «" + mod.title + "»"}>
          {lessons.map((l, i) => {
            const done = isDone(l);
            const cur = i === curIdx;
            const kind = mod.info && l.type === "quiz" ? "самопроверка" : KIND[l.type] || "урок";
            const isQuiz = l.type === "quiz";
            const final = isQuiz && i === lastIdx && lessons.length > 1;
            const cls = [cur ? "cur" : "", i > 0 && isDone(lessons[i - 1]) ? "pd" : "", done ? "sd" : "", final ? "final" : ""].filter(Boolean).join(" ");
            const go = () => onLesson(l);
            const sub = "шаг " + (i + 1) + " · " + kind + (l.type === "lesson" ? "" : " · " + detail(l, est(l)));
            // v32 (Доп. 334): номер шага — в кружке на линии (раньше — отдельной строкой «шаг N · урок»)
            const marker = isQuiz
              ? <span className="tbm-mk seal" aria-hidden="true">{done ? <Wax s={26} /> : null}</span>
              : <span className="tbm-mk" aria-hidden="true">{done ? <svg width="10" height="10" viewBox="0 0 24 24"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" /></svg> : cur ? null : <span className="nm">{i + 1}</span>}</span>;
            if (cur) {
              const started = doneN > 0;
              return (
                <li key={l.id} className={cls}>
                  <div className="tbm-node tbm-cur" role="button" tabIndex={0} onClick={go} {...onActivate(go)} aria-label={(started ? "Дальше: " : "Начать: ") + l.title}>
                    {marker}
                    <div className="tbm-card">
                      <div className="tbm-cc">
                        <div className="tbm-ck"><span className="tbm-kchip">{kind}</span><span className="tbm-ckt">{/* v224 (Доп. 550): части не режутся посреди слова — не влезло, вторая часть уходит строкой ниже */}<span>{"≈ " + est(l) + " мин"}</span>{l.type !== "lesson" ? <>{" · "}<span>{detail(l, est(l))}</span></> : null}</span></div>
                        <span className="tbm-ct">{l.title}</span>
                        <span className="tbm-cs">{"шаг " + (i + 1) + " из " + real.length + (doneN ? " · пройдено " + doneN : " · начало раздела")}</span>
                      </div>
                      <span className="tbm-cta">{started ? "Дальше" : "Начать"}</span>
                    </div>
                  </div>
                </li>
              );
            }
            return (
              <li key={l.id} className={cls}>
                <button type="button" className={"tbm-node" + (done ? " done" : "")} onClick={go}
                  aria-label={l.title + " · " + sub + " · " + (done ? (mod.info && l.type === "quiz" ? "пройдена" : DONE_WORD[l.type] || "пройден") : est(l) + " мин")}>
                  {marker}
                  <span className="tbm-row">
                    <span className="tbm-t">{l.title}</span>
                    <span className="tbm-lead" />
                    {done
                      ? <span className={"tbm-m tbm-hand" + (fresh.has(l.id) ? " just" : "")}>{mod.info && l.type === "quiz" ? "пройдена" : DONE_WORD[l.type] || "пройден"}</span>
                      : <span className="tbm-m">{est(l)} мин</span>}
                  </span>
                  {/* у урока подпись «шаг N · урок» стала номером в кружке; у практики, теста, диалога
                      и сборки строка осталась — в ней то, чего не видно иначе (сколько ситуаций, вопросов) */}
                  {l.type !== "lesson" ? <span className="tbm-s">{sub}</span> : null}
                </button>
              </li>
            );
          })}
        </ol>
        {mod.concept ? <ConceptFoot mod={mod} completed={completed} passive={passive} /> : null}
        <div className="tbm-foot">
          <Ic n={doneN >= real.length && real.length ? "checkC" : "book"} s={16} />
          <span>{doneN >= real.length && real.length ? "Раздел пройден целиком" : "Пройдено " + doneN + " из " + real.length + " · осталось ≈ " + fmt(left)}</span>
        </div>
      </div>
    </div>
  );
}
