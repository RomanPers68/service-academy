// ui/widgets.jsx
// Небольшие самостоятельные виджеты, вынесенные из App.jsx (поведение и код без изменений).

import { pcolor, pcss } from "../lib/palette.js";   // v236 (Доп. 562): цвета в палитре сотрудника (lib/palette.js)
import React from "react";
import { createPortal } from "react-dom";
import { MOD_SVG } from "./icons";
import { Sign } from "./signs";   // v75 (Доп. 388): значок вместо 🗣
import { CREAM, GOLD, GOLD_SOFT, GREEN, RED, labelStyle } from "./tokens";
import { vibrate } from "../lib/utils";
import { HINTS_VERSION } from "../data/hints";
import { topInsetPx } from "../lib/tg-screen";   // v69 (Доп. 382): кнопки Telegram сверху в полноэкранном режиме
import { bsurf } from "../lib/backdrop.js";   // v250 (Доп. 576): плотный тёплый фон — под графит и чёрный

/** Пустое состояние — один язык на всё приложение.
 *  Было вразнобой: где-то голый текст «Смена не найдена» (читается как
 *  поломка), где-то бумажная карточка с печатью (читается как обещание).
 *  Один и тот же тип экрана вызывал противоположное чувство.
 *  Пунктирная рамка здесь не украшение: она говорит «пока пусто», тогда как
 *  сплошная выглядит законченным блоком, в котором чего-то не хватает.
 *  Формулировка тоже часть приёма — «сегодня смен нет» вместо «не найдена». */
export function EmptyState({ a11y, icon, title, hint, action, onAction }) {
  const text = a11y ? "#2A2113" : "#EFE4C8";
  const sub  = a11y ? "#6E5C3C" : pcolor("#9A865F");
  const gold = a11y ? pcolor("#7A5D2A") : GOLD;
  return (
    <div style={{ textAlign:"center", padding:"18px 14px", borderRadius:14,
      border:`1px dashed ${a11y ? pcolor("rgba(150,112,40,0.38)") : pcolor("rgba(145,108,40,0.38)")}`,
      boxShadow: a11y ? "inset 0 0 18px rgba(255,255,255,0.45)" : "inset 0 0 18px rgba(255,248,230,0.03)" }}>
      {icon ? (
        <div data-look-hero="" style={{ width:38, height:38, borderRadius:"50%", margin:"0 auto 10px",   // v263: в новых видах — их рисунок (ui/look-hero.js)
          display:"grid", placeItems:"center",
          border:`1px solid ${a11y ? pcolor("rgba(150,112,40,0.3)") : pcolor("rgba(200,169,110,0.32)")}` }}>{icon}</div>
      ) : null}
      <div style={{ fontFamily:"Georgia, serif", fontSize:16, color:text, lineHeight:1.3 }}>{title}</div>
      {hint ? <div style={{ fontSize:12, color:sub, marginTop:6, lineHeight:1.45 }}>{hint}</div> : null}
      {action && onAction ? (
        <div onClick={(e) => { e.stopPropagation(); onAction(); }}
          style={{ display:"inline-block", marginTop:12, padding:"8px 18px", borderRadius:999,
            cursor:"pointer", fontFamily:"Georgia, serif", fontSize:12.5, color:gold,
            border:`1px solid ${gold}73` }}>{action}</div>
      ) : null}
    </div>
  );
}

/** Контекстная подсказка: появляется при первом входе в раздел, подсвечивает
 *  кнопку пульсацией и показывает стрелку в её сторону.
 *
 *  Почему так, а не карточками при первом запуске: обучать двадцати разделам
 *  до того, как человек увидел хоть один экран, бессмысленно — он не запомнит.
 *  Подсказка приходит в момент, когда вопрос уже возник.
 *
 *  Роли разведены флагами (`sa_hint_sched_staff` против `…_admin`): сотрудник
 *  и руководитель решают в графике разные задачи, и менеджер, начинавший
 *  стажёром, иначе не увидел бы своей подсказки вовсе.
 *
 *  Пульсация — класс `.sa-pulse`, тот же, что в уроках; он уже погашен
 *  в системном «спокойном режиме», так что ничего добавлять не нужно.
 */
// v59 (Доп. 372): подсказки — не чаще одной за 10 минут. Раньше новичок после четырёх карточек приветствия получал
// подсказку на главной, потом свою на каждом новом экране подряд — лавина. Теперь очередная подсказка ждёт: экран,
// чью подсказку отложили, покажет её в следующий заход (ключ «видел» не ставится). Та же подсказка в окне не считается.
export const HINT_GAP_MS = 10 * 60 * 1000;
const HINT_LAST = "sa_hint_last";
export function hintBudgetFree(key, now = Date.now()) {
  try {
    const last = JSON.parse(localStorage.getItem(HINT_LAST) || "null");
    if (!last || typeof last.t !== "number") return true;
    return last.k === key || now - last.t >= HINT_GAP_MS;
  } catch (e) { return true; }
}
// v62: chain — подсказка идёт следом за только что закрытой (тур главной → «Твоя роль. Тапни»): пауза в 10 минут
// между подсказками на неё не действует, иначе продолжение тура уехало бы в следующий заход
export function useHintOnce(key, ready = true, chain = false) {
  const [on, setOn] = React.useState(false);
  React.useEffect(() => {
    if (!ready) return;
    try {
      if (localStorage.getItem("sa_hint_v" + HINTS_VERSION + "_" + key) === "1") return;
      if (!chain && !hintBudgetFree(key)) return;
      localStorage.setItem(HINT_LAST, JSON.stringify({ k: key, t: Date.now() }));
      setOn(true);
    } catch (e) {}
  }, [key, ready, chain]);
  const close = React.useCallback(() => {
    setOn(false);
    try { localStorage.setItem("sa_hint_v" + HINTS_VERSION + "_" + key, "1"); } catch (e) {}
  }, [key]);
  return [on, close];
}
// v238 (Доп. 564): отметить подсказку «видел», не показывая: человек сам нашёл то, о чём она (тап по кисти «Внешний вид»)
export function markHintSeen(key) {
  try { localStorage.setItem("sa_hint_v" + HINTS_VERSION + "_" + key, "1"); } catch (e) {}
}

/** Шаг подсказки: одна строка — иконка, текст с полосками шагов, кнопка.
 *  Крестик вместо слова «скрыть»: жест закрытия привычен и не требует слов.
 *  Стрелка — ромб БЕЗ собственных граней: со своими на стыке с пузырём
 *  проступала лишняя линия, и он выглядел наклейкой, а не продолжением стекла. */
/** Подсказка с привязкой к элементу.
 *
 *  Раньше пузырь просто стоял сверху раздела и пульсировала кнопка — связь
 *  приходилось додумывать. Теперь цель обводится светом, всё остальное
 *  притемняется, и вопрос «что именно мне объясняют» не возникает.
 *
 *  `anchorRef` — ссылка на объясняемый элемент. Без неё компонент работает
 *  по-старому: обычный пузырь в потоке (так сделаны разделы, где объясняется
 *  экран целиком, а не отдельная кнопка).
 *
 *  Положение пересчитывается при прокрутке, повороте и смене шага. Если под
 *  целью не помещается — пузырь встаёт над ней. По горизонтали прижимается
 *  к краям экрана, чтобы не уезжать за них на узких телефонах.
 */
/** Показать все подсказки заново. Нужна и в разработке, и людям: человек
 *  закрыл подсказку, а через месяц забыл, как устроен раздел. Раньше
 *  единственным способом было поднять версию и показать их ВСЕМ сразу. */
export function resetHints() {
  try {
    const kill = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && (k.startsWith("sa_hint_") || k.startsWith("sa_welcome_seen"))) kill.push(k);   // sa_hint_last (v59) — тоже: сброс снимает и паузу
    }
    kill.forEach(k => localStorage.removeItem(k));
    return kill.length;
  } catch (e) { return 0; }
}

export function HintBubble({ a11y, text, arrow = "up", at = "center", anchorRef, anchorId,
                             step = 1, total = 1, onNext, onClose, style, round = false, passTap = false }) {   // v62: round — рамка-круг; passTap — тап по цели доходит до неё
  const txt  = a11y ? "#2A2113" : "#EFE4C8";
  // Крестик: было #6E5C3C / #9A865F — 4,4:1 и 3,7:1 (аудит подсказок 21.09).
  // Тот же цвет в EmptyState выше не трогаем — там он для текста, не для крестика.
  const sub  = a11y ? "#5E4E30" : pcolor("#A8966F");
  const gold = a11y ? pcolor("#7A5D2A") : GOLD;
  // У привязанной подсказки контраст создаёт затемнение вокруг цели.
  // У страничной его нет — и на светлой теме кремовый пузырь лежал на
  // кремовом фоне почти незаметно. Ей нужен более плотный фон и заметная
  // кромка; в тёмной теме и так хватало, там оставляем как было.
  // Именно параметр, а не его содержимое: пока цель не найдена, привязанная
  // подсказка не рисуется вовсе (см. ниже), и страничный вид ей нужен, только
  // если цель так и не появилась.
  const anchored = !!(anchorRef || anchorId);
  // Цель может появиться ПОЗЖЕ подсказки: на главном карточка трека ждёт уроки
  // роли, а они догружаются отдельным файлом — у нового сотрудника, то есть
  // ровно тогда, когда подсказка показывается, дольше всего. Раньше замер был
  // один: цели ещё нет — и пузырь навсегда вставал в поток под чужой карточкой,
  // со стрелкой не туда. Теперь цель ждём до полутора секунд и пока не рисуем
  // ничего; не дождались — обычный страничный пузырь.
  const [lost, setLost] = React.useState(false);
  const plain = !anchored || lost;
  const fill = a11y
    ? (plain ? pcolor("rgba(232,210,166,0.99)") : "rgba(246,238,220,0.99)")
    : bsurf("rgba(40,31,16,0.99)");   // v250: подсказка — под выбранный фон (графит, чёрный)
  const edge = a11y
    ? (plain ? pcolor("rgba(122,90,24,0.6)") : pcolor("rgba(150,112,40,0.4)"))
    : pcolor("rgba(214,178,102,0.4)");

  const [box, setBox] = React.useState(null);
  // Переход включается ТОЛЬКО после того, как рамка встала на место.
  // При первом показе замер идёт дважды — сразу и после перерисовки, — и
  // разницу в пару пикселей переход честно анимировал: получался рывок.
  // Между шагами замер один, там переход нужен и работает красиво.
  const [ready, setReady] = React.useState(false);
  React.useLayoutEffect(() => {
    // Цель — либо по ссылке, либо по идентификатору: навбар и другие общие
    // элементы живут в чужих файлах, ссылку туда не дотянуть.
    const find = () => (anchorRef && anchorRef.current)
      || (anchorId ? document.getElementById(anchorId) : null);
    let dead = false, poll = 0, settle = 0, tries = 0, off = null, track = 0;
    const attach = (el) => {
      let last = null;
      const measure = () => {
        try {
          const r = el.getBoundingClientRect();
          if (last && Math.abs(r.top - last.top) < 0.5 && Math.abs(r.left - last.left) < 0.5 && Math.abs(r.width - last.w) < 0.5 && Math.abs(r.height - last.h) < 0.5) return;
          last = { top: r.top, left: r.left, w: r.width, h: r.height };
          setBox(last);
        } catch (e) {}
      };
      // Подводим цель в кадр МГНОВЕННО, а не плавно. Плавная прокрутка меняла
      // координаты каждый кадр, переход подсветки гнался за ними и не успевал —
      // рамка прыгала, прежде чем встать на место. Мгновенная прокрутка снимает
      // гонку: измеряем один раз, когда всё уже на местах.
      try { el.scrollIntoView({ block: "center", behavior: "auto" }); } catch (e) {}
      measure();
      settle = requestAnimationFrame(() => { measure(); setReady(true); });
      window.addEventListener("scroll", measure, true);
      window.addEventListener("resize", measure);
      // v250 (Доп. 576), владелец: «Кружок обводящий кисточку не ровно ее обводит». Цель сдвигается и без прокрутки и без
      // смены окна: Telegram опускает верх приложения под свои кнопки, догружается шрифт. Пока подсказка открыта —
      // сверяем место цели каждый кадр (новое — только если сдвинулась): рамка всегда ровно вокруг неё
      const follow = () => { if (dead) return; measure(); track = requestAnimationFrame(follow); };
      track = requestAnimationFrame(follow);
      off = () => {
        window.removeEventListener("scroll", measure, true);
        window.removeEventListener("resize", measure);
      };
    };
    // Цель ещё въезжает: каждый экран появляется с лёгким сдвигом (.sa-pagein),
    // карточка вопроса выезжает сбоку. Замер в этот момент ставил рамку на
    // несколько пикселей мимо, и она так и оставалась — поправить было некому.
    // Ждём конца этих анимаций у цели и её родителей (бесконечные вроде
    // пульса не в счёт), но не дольше 0,7 с. Нет таких — меряем сразу, как раньше.
    let cap = 0;
    const whenStill = (el) => {
      let moving = [];
      try {
        moving = document.getAnimations().filter(a => {
          const t = a.effect && a.effect.target;
          return t && t.contains && t.contains(el) && a.playState === "running"
            && isFinite(a.effect.getComputedTiming().endTime);
        });
      } catch (e) {}
      if (!moving.length) { attach(el); return; }
      let fired = false;
      const fire = () => { if (fired || dead) return; fired = true; clearTimeout(cap); attach(el); };
      cap = setTimeout(fire, 700);
      Promise.all(moving.map(a => a.finished.catch(() => {}))).then(fire);
    };
    setLost(false);
    const el = find();
    if (el) whenStill(el);
    else {
      setBox(null);
      if (anchored) {
        const look = () => {
          if (dead) return;
          const found = find();
          if (found) whenStill(found);
          else if (++tries < 90) poll = requestAnimationFrame(look);   // ≈ 1,5 с
          else setLost(true);
        };
        poll = requestAnimationFrame(look);
      }
    }
    return () => {
      dead = true;
      cancelAnimationFrame(poll);
      cancelAnimationFrame(settle);
      cancelAnimationFrame(track);
      clearTimeout(cap);
      if (off) off();
    };
  }, [anchorRef, anchorId, step]);

  const body = (
    <div className="sa-hintglow" style={{ position:"relative", display:"flex", alignItems:"center", gap:10,
      padding:"10px 12px", borderRadius:16, background:fill,
      border:`1px solid ${edge}`,
      boxShadow: a11y
        ? "inset 0 0 22px rgba(255,255,255,0.5), inset 0 1px 0 rgba(255,255,255,0.9), 0 10px 28px rgba(60,42,10,0.28)"
        : "inset 0 0 22px rgba(255,248,230,0.07), inset 0 1px 0 rgba(255,255,255,0.11), 0 10px 28px rgba(0,0,0,0.6)",
      ...(a11y && plain ? { boxShadow:pcss("inset 0 1px 0 rgba(255,255,255,0.7), 0 6px 20px rgba(90,66,20,0.22)") } : null) }}>
      <span data-lens="glyph" style={{ width:24, height:24, borderRadius:"50%", flexShrink:0, display:"grid",
        placeItems:"center", background:`${gold}2E`, border:`1px solid ${gold}66` }}>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={gold}
          strokeWidth="2" strokeLinecap="round"><path d="M12 17v.01"/>
          <path d="M12 14c0-2 3-2.5 3-5a3 3 0 0 0-6 0"/></svg>
      </span>
      <span style={{ flex:1, minWidth:0 }}>
        <span style={{ ...labelStyle(13), display:"block", marginBottom:3,
          // 8 px на кремовом фоне золото давало 3,4:1 (страничный) и 4,25:1 (с подсветкой)
          color: a11y ? pcolor("#6B4E14") : gold }}>Подсказка</span>
        <span style={{ display:"block", fontFamily:"Georgia, serif", fontSize:12.5,
          lineHeight:1.45, color:txt }}>{text}</span>
        {total > 1 ? (
          <span style={{ display:"flex", gap:4, marginTop:6 }}>
            {Array.from({ length: total }, (_, i) => (
              <i key={i} style={{ display:"block", height:2.5, borderRadius:2,
                width: i === step - 1 ? 13 : 5,
                background: i === step - 1 ? gold : `${gold}47`,
                transition:"width .3s ease" }} />
            ))}
          </span>
        ) : null}
      </span>
      <span onClick={onNext || onClose} data-lens-btn="main" style={{ flexShrink:0, fontFamily:"Georgia, serif",
        fontSize:11.5, fontWeight:"bold", color:"#1A1008", cursor:"pointer",
        background:pcss`linear-gradient(180deg,#E4C88C,${GOLD})`,
        padding:"6px 13px", borderRadius:999 }}>{onNext ? "Дальше" : "Понятно"}</span>
      <span onClick={onClose} title="Больше не показывать"
        style={{ position:"absolute", top:5, right:6, width:18, height:18, borderRadius:"50%",
          display:"grid", placeItems:"center", fontSize:10.5, color:sub, cursor:"pointer",
          border:`1px solid ${edge}` }}>✕</span>
    </div>
  );

  const nub = (dir, off) => (
    <svg data-hint-tail="" width="22" height="11" viewBox="0 0 22 11" style={{ display:"block", overflow:"visible",
      marginLeft: off === "left" ? 22 : "auto", marginRight: off === "right" ? 22 : "auto",
      marginBottom: dir === "up" ? -1 : 0, marginTop: dir === "down" ? -1 : 0,
      transform: dir === "down" ? "rotate(180deg)" : "none",
      position:"relative", zIndex: dir === "up" ? 1 : 0 }}>
      <path d="M0 11 L11 1 L22 11 Z" fill={fill} />
      <path d="M0 11 L11 1 L22 11" fill="none" stroke={edge} strokeWidth="1" strokeLinejoin="round" />
      <path d="M1 11 L21 11" stroke={fill} strokeWidth="2.5" />
    </svg>
  );

  // Без привязки — прежнее поведение: пузырь в потоке страницы.
  // С привязкой, пока цель не отрисована, — ничего: пузырь не должен успеть
  // показаться не на своём месте.
  if (!box) {
    if (anchored && !lost) return null;
    return (
      <div className="sa-hintin" style={{ margin:"7px 14px", ...style }}>
        {arrow === "up" ? nub("up", at) : null}
        {body}
        {arrow === "down" ? nub("down", at) : null}
      </div>
    );
  }

  const vw = window.innerWidth, vh = window.innerHeight;
  const pad = 12, W = Math.min(vw - pad * 2, 380);
  const below = box.top + box.h + 150 < vh;          // помещается ли под целью
  const left = Math.max(pad, Math.min(box.left + box.w / 2 - W / 2, vw - W - pad));
  const cx = box.left + box.w / 2 - left;            // центр цели внутри пузыря
  // v50 (Доп. 363): высокая узкая цель у левого края (меню слева в горизонтали и на компьютере) —
  // пузырь справа от неё, хвостик смотрит влево, на середину цели
  const side = box.h > box.w * 1.6 && box.left + box.w < vw * 0.3 && box.left + box.w + 16 + W + pad <= vw;
  const cyT = box.top + box.h / 2;
  const sTop = Math.max(pad + topInsetPx(), Math.min(cyT - 60, vh - 230));
  const sideTail = (
    <svg data-hint-tail="" width="22" height="11" viewBox="0 0 22 11" style={{ position:"absolute", left:-15.5,
      top: Math.max(14, Math.min(cyT - sTop, 200)) - 5.5, overflow:"visible", transform:"rotate(-90deg)" }}>
      <path d="M0 11 L11 1 L22 11 Z" fill={fill} />
      <path d="M0 11 L11 1 L22 11" fill="none" stroke={edge} strokeWidth="1" strokeLinejoin="round" />
      <path d="M1 11 L21 11" stroke={fill} strokeWidth="2.5" />
    </svg>
  );
  const tail = (
    <svg data-hint-tail="" width="22" height="11" viewBox="0 0 22 11" style={{ position:"absolute",
      left: Math.max(12, Math.min(cx - 11, W - 34)),
      [below ? "top" : "bottom"]: -10, overflow:"visible",
      transform: below ? "none" : "rotate(180deg)" }}>
      {/* Заливка на пиксель заходит под пузырь, чтобы шва не было видно */}
      <path d="M0 11 L11 1 L22 11 Z" fill={fill} />
      <path d="M0 11 L11 1 L22 11" fill="none" stroke={edge} strokeWidth="1"
        strokeLinejoin="round" />
      <path d="M1 11 L21 11" stroke={fill} strokeWidth="2.5" />
    </svg>
  );

  return createPortal(
    <div style={{ position:"fixed", inset:0, zIndex:4000, pointerEvents: passTap ? "none" : "auto" }}>
      {/* Притемнение всего, кроме цели. Дыра сделана огромной тенью вокруг
          рамки — так не нужны SVG-маски и это работает везде. */}
      {passTap ? (
        // v62: «Твоя роль. Тапни» — тап по самой цели должен сработать (а не только закрыть подсказку):
        // ловушка тапов в четыре куска вокруг цели, над целью — дыра
        <>
          <div onClick={onClose} className="sa-fadein" style={{ position:"fixed", pointerEvents:"auto", left:0, right:0, top:0, height: Math.max(0, box.top - 6) }} />
          <div onClick={onClose} className="sa-fadein" style={{ position:"fixed", pointerEvents:"auto", left:0, right:0, top: box.top + box.h + 6, bottom:0 }} />
          <div onClick={onClose} className="sa-fadein" style={{ position:"fixed", pointerEvents:"auto", left:0, width: Math.max(0, box.left - 6), top: box.top - 6, height: box.h + 12 }} />
          <div onClick={onClose} className="sa-fadein" style={{ position:"fixed", pointerEvents:"auto", left: box.left + box.w + 6, right:0, top: box.top - 6, height: box.h + 12 }} />
        </>
      ) : <div onClick={onClose} className="sa-fadein" style={{ position:"fixed", inset:0 }} />}
      <div data-hint-ring="" style={{ position:"fixed", pointerEvents:"none", boxSizing:"border-box",   // v250: рамка внутрь — кольцо ровно по центру цели
        top: box.top - 6, left: box.left - 6, width: box.w + 12, height: box.h + 12,
        borderRadius: round ? "50%" : 16, border:`${a11y ? 2 : 1.5}px solid ${a11y ? pcolor("#7A5A18") : gold}`,
        boxShadow:`0 0 0 9999px ${a11y ? "rgba(46,34,12,0.58)" : "rgba(0,0,0,0.62)"}, 0 0 26px ${gold}${a11y ? "AA" : "66"}`,
        // Мягкое торможение в конце: цель «приезжает», а не дёргается.
        // Та же кривая, что у пузыря, — иначе они движутся вразнобой.
        transition: ready
          ? "top .5s cubic-bezier(.22,1,.36,1), left .5s cubic-bezier(.22,1,.36,1), width .5s cubic-bezier(.22,1,.36,1), height .5s cubic-bezier(.22,1,.36,1), box-shadow .5s ease"
          : "none" }} />
      {/* key по шагу: пузырь НЕ летит через экран к новой цели, а гаснет
          и всплывает уже на месте. Плавный переезд на большом расстоянии
          читается как полёт постороннего объекта — подсветке скользить
          уместно, она связывает старую цель с новой, а пузырю нет. */}
      {side ? (
        <div key={step} className="sa-hintin" data-hint-side="" style={{ position:"fixed", pointerEvents:"auto", width:W, left: box.left + box.w + 16, top: sTop }}>
          {sideTail}{body}
        </div>
      ) : (
      <div key={step} className="sa-hintin" style={{ position:"fixed", pointerEvents:"auto", width:W, left,
        [below ? "top" : "bottom"]: below ? box.top + box.h + 14 : vh - box.top + 14 }}>
        {tail}{body}
      </div>
      )}
    </div>,
    document.body
  );
}

export function Confetti() {
  const canvasRef = React.useRef(null);
  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const pieces = Array.from({ length: 120 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * -canvas.height,
      w: Math.random() * 10 + 5,
      h: Math.random() * 6 + 3,
      color: [GOLD,GREEN,RED,"#8B7BAB","#7B8FAB",CREAM,GOLD_SOFT][Math.floor(Math.random()*7)],
      rot: Math.random() * Math.PI * 2,
      vx: Math.random() * 2 - 1,
      vy: Math.random() * 3 + 2,
      vrot: (Math.random() - 0.5) * 0.15,
      opacity: 1,
    }));
    let frame;
    let tick = 0;
    const draw = () => {
      tick++;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      pieces.forEach(p => {
        p.x += p.vx; p.y += p.vy; p.rot += p.vrot;
        if (tick > 120) p.opacity = Math.max(0, p.opacity - 0.008);
        ctx.save();
        ctx.globalAlpha = p.opacity;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w/2, -p.h/2, p.w, p.h);
        ctx.restore();
        if (p.y > canvas.height) { p.y = -20; p.x = Math.random() * canvas.width; }
      });
      if (pieces.some(p => p.opacity > 0)) frame = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, []);
  return <canvas ref={canvasRef} style={{ position:"fixed", top:0, left:0, width:"100%", height:"100%", pointerEvents:"none", zIndex:999 }} />;
}

export function TimerBar({ duration, color, onExpire }) {
  const [timeLeft, setTimeLeft] = React.useState(duration);
  React.useEffect(() => {
    if (timeLeft <= 0) { onExpire(); return; }
    const t = setTimeout(() => setTimeLeft(t => t-1), 1000);
    return () => clearTimeout(t);
  }, [timeLeft]);
  const pct = (timeLeft/duration)*100;
  const barColor = pct>60?GREEN:pct>30?GOLD_SOFT:RED;
  return (
    <div style={{ marginBottom:10 }}>
      <div style={{ display:"flex", justifyContent:"space-between", marginBottom:4 }}>
        <span style={{ ...labelStyle(13.5), color:barColor, display:"inline-flex", alignItems:"center", gap:4 }}>{MOD_SVG["⚡"](barColor, 12)}Быстрый выбор</span>
        <span style={{ color:barColor, fontSize:12.5, fontWeight:"bold" }}>{timeLeft}с</span>
      </div>
      <div style={{ height:4, background:"rgba(255,255,255,0.1)", borderRadius:3, overflow:"hidden" }}>
        <div style={{ height:"100%", width:`${pct}%`, background:barColor, borderRadius:3, transition:"width 1s linear, background 0.3s" }} />
      </div>
    </div>
  );
}

export function SayAloud({ phrase, T, color }) {
  const [done, setDone] = React.useState(null);
  const gold = GOLD;
  return (
    <div style={{ background:pcolor("rgba(200,169,110,0.1)"), border:pcss("1.5px solid rgba(200,169,110,0.4)"), borderRadius:14, padding:"13px 14px", marginBottom:10 }}>
      <div style={{ display:"flex", alignItems:"center", gap:6, marginBottom:8 }}>
        <span style={{ display:"inline-flex", color:gold }}><Sign n="speech" s={16} /></span>
        <span style={{ ...labelStyle(13.5), color:gold }}>А теперь вслух</span>
      </div>
      <div style={{ color:T.para.color, fontSize:14, lineHeight:1.6, fontStyle:"italic", marginBottom:done===null?12:10 }}>«{phrase}»</div>
      {done===null ? (
        <>
          <div style={{ color:T.modSub.color, fontSize:12.5, marginBottom:10, lineHeight:1.5 }}>Проговори фразу вслух, как живому гостю. Получилось?</div>
          <div style={{ display:"flex", gap:8 }}>
            <button onClick={()=>setDone("ok")} style={{ flex:1, padding:"9px", borderRadius:12, border:"none", background:gold, color:"#2A1F0E", fontSize:12.5, fontWeight:"bold", cursor:"pointer" }}>Получилось</button>
            <button onClick={()=>setDone("again")} style={{ flex:1, padding:"9px", borderRadius:12, border:`1.5px solid ${gold}`, background:"transparent", color:gold, fontSize:12.5, fontWeight:"bold", cursor:"pointer" }}>Ещё разок</button>
          </div>
        </>
      ) : (
        <div style={{ color:done==="ok"?GREEN:gold, fontSize:12.5, fontWeight:"bold", lineHeight:1.5 }}>
          {done==="ok" ? "Звучит уверенно. Так и говори гостю." : "Ещё пара повторов, и фраза пойдёт сама."}
        </div>
      )}
    </div>
  );
}

// ── «Жидкое стекло»: сегмент-переключатель с плавающей линзой ────────
// Плоская стеклянная «линза» скользит к активному пункту с пружиной.
// equal=true — пункты одинаковой ширины (flex:1): линзу можно тянуть пальцем,
// она следует за пальцем и прилипает к ближайшему пункту (как в навбаре).
// equal=false + scroll — чипсы своей ширины в горизонтальной ленте:
// жест отдан прокрутке, выбор — тапом, линза перелетает сама.
export function LiquidSegment({
  items, activeId, onSelect, a11y = false,
  equal = true, scroll = false,
  accent, muted,
  trackStyle = {}, itemStyle = {},
}) {
  const trackRef = React.useRef(null);
  const itemRefs = React.useRef({});
  const [rect, setRect] = React.useState(null);
  const [dragX, setDragX] = React.useState(null); // x центра линзы при перетаскивании
  const drag = React.useRef(null);
  const dragEndAt = React.useRef(0);          // v58: «только что выбрали указателем» — клик-хвост кнопки не нужен (флаг, а не время: часы могут стоять)
  const pickTimer = React.useRef(null);
  const acc = accent || (a11y ? pcolor("#6B4E1A") : GOLD);
  const dim = muted || (a11y ? pcolor("#5C3D10") : pcolor("#A6926C"));   // v59 (Доп. 372): неактивная вкладка-«линза» читаема (6,2:1; было 3,4:1 и прозрачность)
  const canDrag = !scroll; // в скролл-лентах горизонтальный жест — это прокрутка

  const measure = React.useCallback(() => {
    const el = itemRefs.current[activeId];
    if (!el) { setRect(null); return; }
    setRect({ left: el.offsetLeft, top: el.offsetTop, width: el.offsetWidth, height: el.offsetHeight });
  }, [activeId]);
  React.useLayoutEffect(() => { measure(); }, [measure, items.length]);
  React.useEffect(() => {
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure]);

  const centers = () => items.map(it => {
    const el = itemRefs.current[it.id];
    return el ? el.offsetLeft + el.offsetWidth / 2 : 0;
  });
  const nearestIdx = (x) => {
    let best = 0, bd = Infinity;
    centers().forEach((c, i) => { const d = Math.abs(c - x); if (d < bd) { bd = d; best = i; } });
    return best;
  };

  const evX = (e) => {
    const r = trackRef.current ? trackRef.current.getBoundingClientRect() : { left: 0 };
    return (e.clientX != null ? e.clientX : 0) - r.left + (trackRef.current ? trackRef.current.scrollLeft : 0);
  };
  const onDown = (e) => {
    drag.current = { x0: evX(e), moved: false, last: null };
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) {}
  };
  const onMove = (e) => {
    if (!drag.current) return;
    const x = evX(e);
    if (!drag.current.moved && Math.abs(x - drag.current.x0) < 7) return;
    drag.current.moved = true;
    setDragX(x);
    const hi = nearestIdx(x);
    if (drag.current.last !== null && drag.current.last !== hi) vibrate("light");
    drag.current.last = hi;
  };
  const onUp = (e) => {
    if (!drag.current) return;
    const info = drag.current; drag.current = null;
    // v58 (Доп. 371): тап без движения тоже выбираем здесь. Раньше его ждал onClick кнопки — пальцем это работало,
    // а мышью на компьютере нет: захват указателя дорожкой уводит click с кнопки на дорожку, и вкладка не переключалась.
    dragEndAt.current = 1;
    clearTimeout(pickTimer.current); pickTimer.current = setTimeout(() => { dragEndAt.current = 0; }, 350);
    setDragX(null);
    const it = items[nearestIdx(evX(e))];
    if (it && it.id !== activeId) onSelect(it.id);
  };
  const onCancel = () => { drag.current = null; setDragX(null); };

  const litId = dragX !== null && items.length ? items[nearestIdx(dragX)].id : activeId;
  const lens = (dragX !== null && rect) ? { ...rect, left: dragX - rect.width / 2 } : rect;
  const spring = "cubic-bezier(0.3,1.3,0.45,1)";
  // v58 (Доп. 371): лента с прокруткой — у края намёк «листай» (тень и ›), пока справа есть ещё вкладки;
  // выбранная вкладка подъезжает в видимую часть
  const [more, setMore] = React.useState(false);
  const checkMore = React.useCallback(() => {
    const el = trackRef.current; if (!el || !scroll) return;
    setMore(el.scrollWidth - el.clientWidth - el.scrollLeft > 8);
  }, [scroll]);
  React.useLayoutEffect(() => { checkMore(); }, [checkMore, items.length, rect]);
  React.useEffect(() => {
    if (!scroll) return;
    const el = trackRef.current; if (!el) return;
    el.addEventListener("scroll", checkMore, { passive: true });
    window.addEventListener("resize", checkMore);
    return () => { el.removeEventListener("scroll", checkMore); window.removeEventListener("resize", checkMore); };
  }, [scroll, checkMore]);
  React.useEffect(() => {
    if (!scroll) return;
    const el = itemRefs.current[activeId]; if (!el || !el.scrollIntoView) return;
    try { el.scrollIntoView({ block: "nearest", inline: "nearest" }); } catch (e) {}
  }, [scroll, activeId]);

  const track = (
    <div ref={trackRef} data-seg-track=""
      className={(scroll || canDrag) ? "sa-hscroll" : undefined}
      onPointerDown={canDrag ? onDown : undefined}
      onPointerMove={canDrag ? onMove : undefined}
      onPointerUp={canDrag ? onUp : undefined}
      onPointerCancel={canDrag ? onCancel : undefined}
      style={{
        position:"relative", display:"flex", gap:4, padding:4, borderRadius:14,
        background: a11y ? pcolor("rgba(140,105,40,0.12)") : pcolor("rgba(160,120,60,0.14)"),
        overflowX: scroll ? "auto" : "visible",
        WebkitOverflowScrolling:"touch", scrollbarWidth:"none",
        userSelect:"none", WebkitUserSelect:"none",
        ...trackStyle,
      }}>
      <style>{`@keyframes saLensStretch{0%{transform:scaleX(1) scaleY(1)}35%{transform:scaleX(1.22) scaleY(0.86)}68%{transform:scaleX(0.96) scaleY(1.03)}100%{transform:scaleX(1) scaleY(1)}}`}</style>
      {lens && (
        <div aria-hidden style={{
          position:"absolute", zIndex:0, pointerEvents:"none",
          left:lens.left, top:lens.top, width:lens.width, height:lens.height,
          transition: dragX !== null ? "none"
            : `left 0.5s ${spring}, width 0.5s ${spring}, top 0.35s ease, height 0.35s ease`,
        }}>
          <div key={dragX !== null ? "__drag" : activeId} data-seg-lens="" style={{
            position:"relative", width:"100%", height:"100%", borderRadius:999, overflow:"hidden",
            animation: dragX !== null ? "none" : "saLensStretch 0.5s cubic-bezier(0.33,1,0.68,1)",
            background: a11y
              ? pcss("linear-gradient(180deg, rgba(107,78,26,0.10), rgba(107,78,26,0.05))")
              : "rgba(250,240,215,0.09)",
            boxShadow: a11y
              ? pcss("inset 0 0 0 1px rgba(139,106,48,0.5), inset 0 0 18px rgba(255,255,255,0.45), inset 0 1.5px 0 rgba(255,255,255,0.9), 0 3px 10px rgba(70,50,15,0.15)")
              : pcss("inset 0 0 0 1px rgba(214,178,102,0.40), inset 0 0 18px rgba(255,230,170,0.10), inset 0 1.5px 0 rgba(255,255,255,0.18), 0 3px 10px rgba(0,0,0,0.25)"),
          }}>
            {/* хроматическая (радужная) кромка */}
            <div style={{
              position:"absolute", inset:0, borderRadius:999, padding:1.2, opacity: a11y ? 0.4 : 0.28,
              background:pcss("conic-gradient(from 210deg, rgba(214,178,102,0.6), rgba(255,230,170,0.35), rgba(214,178,102,0.6), rgba(255,230,170,0.35), rgba(214,178,102,0.6))"),
              WebkitMask:"linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
              WebkitMaskComposite:"xor", maskComposite:"exclude",
              filter:"blur(0.5px)",
            }} />
            {/* тонкая световая кромка сверху — плоское стекло */}
            <div style={{ position:"absolute", top:1, left:"12%", right:"12%", height:1.5, borderRadius:999,
              background:`linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,${a11y ? 0.4 : 0.18}), rgba(255,255,255,0))` }} />
          </div>
        </div>
      )}
      {items.map(it => {
        const active = it.id === litId;
        return (
          <button key={it.id} ref={el => { itemRefs.current[it.id] = el; }} data-seg-on={active ? "" : undefined}
            onClick={() => {
              if (dragEndAt.current) return; // клик-«хвост» после тапа или перетаскивания — выбор уже сделан в onUp
              if (it.id !== activeId) onSelect(it.id);
            }}
            style={{
              position:"relative", zIndex:1, border:"none", background:"transparent", cursor:"pointer",
              flex: equal ? 1 : "0 0 auto", whiteSpace: equal ? undefined : "nowrap",
              padding:"8px 12px", borderRadius:999,
              fontFamily:"Georgia, serif", fontSize:12.5, fontWeight:"bold",
              color: active ? acc : dim,
              opacity: active ? 1 : 0.92,
              transform: active ? "scale(1.05)" : "scale(1)",
              transition:"color 0.3s ease, opacity 0.3s ease, transform 0.45s cubic-bezier(0.34,1.56,0.64,1)",
              ...itemStyle,
            }}>
            {it.render ? it.render(active) : it.label}
          </button>
        );
      })}
    </div>
  );
  if (!scroll) return track;
  return (
    <div style={{ position: "relative" }}>
      {track}
      {more ? (
        <div aria-hidden data-seg-more="" style={{ position: "absolute", top: 0, right: 0, bottom: 0, width: 44, borderRadius: "0 14px 14px 0", pointerEvents: "none",
          display: "flex", alignItems: "center", justifyContent: "flex-end", paddingRight: 8,
          background: a11y ? "linear-gradient(90deg, rgba(232,222,200,0), rgba(232,222,200,0.96))" : bsurf("linear-gradient(90deg, rgba(26,20,10,0), rgba(26,20,10,0.94))") }}>
          <span style={{ color: acc, fontSize: 16, lineHeight: 1, fontFamily: "Georgia, serif" }}>›</span>
        </div>
      ) : null}
    </div>
  );
}
