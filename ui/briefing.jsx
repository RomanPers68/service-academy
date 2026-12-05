// ui/briefing.jsx — v82 (Доп. 395): брифинг смены.
//
// BriefScreen — руководителю: приложение само собирает пятиминутку из того, что знает (кто сегодня в графике,
//   стоп-лист и новинки меню, фокус смены по ошибкам команды, вопрос команде, «спасибо» лидерам недели), руководитель
//   включает и выключает блоки, дописывает «Своё» и: «Провести» — крупным шрифтом по одному блоку с секундомером
//   (пять минут), «Отправить команде» — этап 32: брифинг дня в «Смене» у всех и сообщение в Telegram.
// BriefCard / BriefView — сотруднику: опубликованный брифинг дня в «Смене», открывается тем же показом.
// v86 (Доп. 399): на карточке — главное из брифинга («Стоп-лист: … · брони: 3 · новинка: …»), внизу чтения —
//   «Прочитал(а)» (этап 36), руководителю — «Прочитали 4 из 6 в графике» и кто ещё не отметил; голос шефа и сомелье
//   к новинке — прямо в блоке «Новинки меню».
// v202 (Доп. 527): «Проверка на брифинге» — двоим-троим со смены по вопросу живой проверки, пункты отмечаются в «Провести»
//   (ui/brief-live-check.jsx). Команде не отправляется: в брифинг дня этот блок не входит.
// v113 (Доп. 426): в виде «Линза» блоки — стекло с золотой кромкой и светом сверху, «Отправить команде», «Дальше»,
//   «Прочитал(а)» — плашки с кольцом, «Провести», «Назад», «Показать ответ» — стекло, «Своё» — поле-стекло, «закрыть» показа —
//   линза (метки data-lens-*, правила — ui/home-look.jsx); переключатели блоков и полоски показа — прежние.
import { pcolor, pcss } from "../lib/palette.js";   // v236 (Доп. 562): цвета в палитре сотрудника (lib/palette.js)
import { surf, lsurf, bsurf } from "../lib/backdrop.js";   // v242 (Доп. 568): графит и чёрный — и здесь; v246 — и светлые фоны, картинка
import React from "react";
import { LineArt } from "./line-art";   // v87: рисунок золотой линией
import { createPortal } from "react-dom";
import { vibrate } from "../lib/utils";
import { labelStyle } from "./tokens";
import { rpc, saToken, rpcMissing } from "../lib/supabase";
import { isNetwork } from "../lib/org-model";   // v199 (Доп. 524): фокус смены — ошибки своего заведения и у сети
import { programAll } from "../data/modules";
import { withConceptPrograms, conceptFromStorage } from "../lib/concept";   // v139 (Доп. 454): вопрос команде и из «О нас»
import { useAllModules } from "../lib/use-content";
import { cachedShared } from "../lib/deck-extras";
import { BRIEF_ORDER, BRIEF_TITLE, buildBrief, briefShown, briefText, briefHours, voiceLabel, briefPreview, readStats, readLine, briefLines } from "../lib/briefing";
import { VoicePill } from "./voice-note";
import { ensureTableCss } from "./table-css";   // v87: рукописный Marck Script для подписи рассказчика живёт в стилях стола
// v141 (Доп. 458): гоу-лист — выбор из меню, три строки, «Как вчера», итог смены (этап 50)
import { GoEditor, GoBody, GoResult } from "./golist";
import { goNormalize, goBlocked, rememberGoLast, goLast, goAgainLabel, dayBefore } from "../lib/golist";
import { useBriefLc, BriefLcBlock, BriefLcPage } from "./brief-live-check";   // v202 (Доп. 527)

const LETTERS = ["А", "Б", "В", "Г"];
const HIDDEN = { ask: true, case: true };   // в показе и у сотрудника ответ открывается кнопкой «Показать ответ»
const C = (a11y) => ({
  a11y,
  gold: a11y ? pcolor("#7A5D2A") : pcolor("#D2A85A"),
  text: a11y ? "#2A1F0E" : "#EFE4C8",
  sub: a11y ? "#6B5B40" : "#A99A7C",
  line: a11y ? pcolor("rgba(139,106,48,0.28)") : pcolor("rgba(214,178,102,0.22)"),
  red: a11y ? "#A0412F" : "#E08A7A",
  frost: {
    background: a11y ? "rgba(250,242,222,0.62)" : pcolor("rgba(226,186,116,0.09)"),
    border: a11y ? pcss("1px solid rgba(139,106,48,0.30)") : "1px solid rgba(255,255,255,0.13)",
    boxShadow: a11y ? pcss("inset 0 0 26px rgba(255,255,255,0.55), 0 6px 18px rgba(120,85,25,0.14)") : "inset 0 0 26px rgba(255,248,230,0.07), 0 8px 24px rgba(0,0,0,0.45)",
    borderRadius: 18,
  },
});
const mmss = (s) => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
// слой на весь экран, как «Сборка» (ui/build.jsx): в полноэкранном Telegram — под его кнопками (--sa-st)
const SHELL = (a11y) => ({ position: "fixed", inset: 0, top: "var(--sa-st, 0px)", zIndex: 1000, boxSizing: "border-box", fontFamily: "Georgia, serif",   // шрифт приложения: слой — вне #root
  background: a11y ? lsurf("scene", "#E8DEC8") : surf("scene", "linear-gradient(160deg,#1A1008 0%,#1A1008 100%)"), paddingBottom: "env(safe-area-inset-bottom, 0px)" });   // v242: графит, чёрный; v246: светлые
const HEAD = { display: "flex", alignItems: "center", gap: 10, padding: "max(14px, calc(44px - var(--sa-st, 0px))) 16px 10px" };
// Слои — порталом в body, как урок-диалог и «Сборка» в App: внутри анимируемой обёртки экрана position: fixed
// считается от неё, и шапка приложения оказывалась поверх слоя. Без DOM (тесты на сервере) — на месте.
const portal = (el) => (typeof document !== "undefined" && document.body && document.body.nodeType === 1 ? createPortal(el, document.body) : el);
const plural = (n, a, b, c) => { const m10 = n % 10, m100 = n % 100; return m10 === 1 && m100 !== 11 ? a : m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20) ? b : c; };

// v87 (Доп. 400): «Как было у нас» — плашкой с подписью рассказчика, как на записке у «стола»
function RealPlaque({ real, author, c, small }) {
  ensureTableCss();
  return (
    <div data-brief-real="" style={{ marginTop: 10, padding: "9px 12px 8px", borderRadius: 10, borderLeft: `3px solid ${c.gold}`,
      background: c.a11y ? pcolor("rgba(139,106,48,0.08)") : pcolor("rgba(226,186,116,0.07)") }}>
      <div style={{ ...labelStyle(small), color: c.gold, marginBottom: 3 }}>Как было у нас</div>
      <div style={{ fontFamily: "Georgia, serif", fontSize: small + 1.5, color: c.text, fontStyle: "italic", lineHeight: 1.5 }}>{/[.!?…][»)"]*$/.test(real) ? real : real + "."}</div>
      {author ? <div style={{ fontFamily: "'Marck Script', 'Caveat', 'Segoe Script', cursive", fontSize: small + 5, color: c.sub, textAlign: "right", marginTop: 4 }}>рассказал(а) {author}</div> : null}
    </div>
  );
}

// ── Содержимое блока (одно и то же — в списке, в показе и у сотрудника) ──────────
function BlockBody({ k, b, c, big = false, reveal = true, onReveal, goSold = null }) {
  // данные приходят и с сервера (брифинг дня): чужой формат не роняет экран, блок просто пустой
  if (k === "note" ? typeof b !== "string" : k === "ask" || k === "case" ? !(b && typeof b === "object" && Array.isArray(b.options)) : !Array.isArray(b)) return null;
  const fs = big ? 21 : 14.5, small = big ? 15 : 12.5;
  const row = { fontFamily: "Georgia, serif", fontSize: fs, color: c.text, lineHeight: 1.45 };
  if (k === "roster") return (
    <div>{b.map((s) => (
      <div key={s.k} style={{ marginBottom: big ? 14 : 8 }}>
        <div style={{ ...labelStyle(big ? 16 : 13), color: c.gold, marginBottom: 2 }}>{s.name} · {briefHours(s)}</div>
        {(s.groups && s.groups.length ? s.groups : [{ t: "", names: s.people || [] }]).map((g, i) => (
          <div key={i} style={row}>{g.t ? <span style={{ color: c.sub, fontSize: small + 1 }}>{g.t}: </span> : null}{g.names.join(", ")}</div>))}
      </div>))}</div>);
  // v85: брони на сегодня с доски рассадки
  if (k === "res") return (
    <div>{b.map((r, i) => (
      <div key={i} style={{ ...row, marginBottom: 4 }}><span style={{ color: c.gold }}>{r.t}</span> {r.name || "Без имени"} <span style={{ fontSize: small, color: c.sub }}>· {r.cnt} {r.cnt % 10 === 1 && r.cnt % 100 !== 11 ? "гость" : r.cnt % 10 >= 2 && r.cnt % 10 <= 4 && (r.cnt % 100 < 10 || r.cnt % 100 >= 20) ? "гостя" : "гостей"} · стол {r.n}</span></div>))}</div>);
  if (k === "stop") return <div style={row}>{b.join(", ")}</div>;
  if (k === "go") return <GoBody b={b} c={c} big={big} sold={goSold} />;   // v141
  if (k === "fresh") return (
    <div>{b.map((d) => (
      <div key={d.id} style={{ marginBottom: 6 }}>
        <div style={row}>{d.name}{d.voice && !(Array.isArray(d.voices) && d.voices.length) ? <span style={{ fontSize: small, color: c.sub }}> · есть {voiceLabel(d.voice)}</span> : null}</div>
        {Array.isArray(d.voices) && d.voices.length ? <div data-brief-voices={d.id} style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 5 }} onClick={(e) => e.stopPropagation()}>
          {d.voices.filter((v) => v && /^https?:\/\//.test(String(v.url || ""))).map((v) => <VoicePill key={v.kind} v={v} gold={c.gold} text={c.text} sub={c.sub} a11y={c.a11y} />)}
        </div> : null}
      </div>))}</div>);
  if (k === "focus") return (
    <div>{b.map((f, i) => f.kind === "taste" ? (
      /* v247 (Доп. 573): дегустация сегодня — назначил шеф (этап 84); после неё каждому вопросы по блюду */
      <div key={i} data-brief-taste={f.id} style={{ marginBottom: big ? 18 : 10 }}>
        <div style={row}><span style={{ color: c.gold }}>{f.at}</span> Дегустация: «{f.q}»</div>
        {f.right ? <div style={{ fontSize: small + 1, color: c.text, marginTop: 4 }}><span style={{ color: c.gold }}>Состав:</span> {f.right}</div> : null}
        <div style={{ fontSize: small - 1, color: c.sub, marginTop: 3 }}>После неё: вопросы по блюду в приложении{f.note ? " · " + f.note : ""}</div>
      </div>
    ) : f.kind === "dish" ? (
      /* v193 (Доп. 518): блюдо «В фокус смены» из «Как команда знает меню» */
      <div key={i} data-brief-dish={f.id} style={{ marginBottom: big ? 18 : 10 }}>
        <div style={row}>Блюдо «{f.q}»</div>
        {f.right ? <div style={{ fontSize: small + 1, color: c.text, marginTop: 4 }}><span style={{ color: c.gold }}>Состав:</span> {f.right}</div> : null}
        {f.why ? <div style={{ fontSize: small, color: c.sub, marginTop: 3, lineHeight: 1.45 }}>{f.why}</div> : null}
        <div style={{ fontSize: small - 1, color: c.sub, marginTop: 3 }}>Меню{f.note ? " · " + f.note : ""}</div>
      </div>
    ) : (
      <div key={i} style={{ marginBottom: big ? 18 : 10 }}>
        <div style={row}>«{f.q}»</div>
        <div style={{ fontSize: small + 1, color: c.text, marginTop: 4 }}><span style={{ color: c.gold }}>Верно:</span> {f.right}</div>
        {f.why ? <div style={{ fontSize: small, color: c.sub, marginTop: 3, lineHeight: 1.45 }}>{f.why}</div> : null}
        <div style={{ fontSize: small - 1, color: c.sub, marginTop: 3 }}>Ошибаются {f.pct}% · ответов за 30 дней: {f.n}{f.topic ? " · " + f.topic : ""}</div>
      </div>))}</div>);
  if (k === "ask") return (
    <div>
      <div style={row}>«{b.q}»</div>
      <div style={{ marginTop: 8 }}>{b.options.map((o, i) => (
        <div key={i} style={{ fontSize: small + 1, color: reveal && i === b.correct ? c.gold : c.text, fontWeight: reveal && i === b.correct ? "bold" : "normal", marginBottom: 3 }}>{LETTERS[i]}. {o}</div>))}</div>
      {reveal ? (b.why ? <div style={{ fontSize: small, color: c.sub, marginTop: 6, lineHeight: 1.45 }}>{b.why}</div> : null)
        : <button type="button" data-brief-reveal="" onClick={(e) => { e.stopPropagation(); vibrate("light"); onReveal && onReveal(); }}
            data-lens-btn="soft" style={{ marginTop: 10, padding: "8px 16px", borderRadius: 999, border: `1px solid ${c.gold}`, background: "transparent", color: c.gold, fontFamily: "Georgia, serif", fontSize: small, cursor: "pointer" }}>Показать ответ</button>}
    </div>);
  // v83: случай из зала — сцена, вопрос и варианты; ответ, разбор и «как было у нас» — по кнопке, как у вопроса команде
  if (k === "case") return (
    <div>
      <div style={row}>{b.q}</div>
      <div style={{ fontSize: small + 1, color: c.text, marginTop: 6, fontStyle: "italic" }}>{b.question}</div>
      <div style={{ marginTop: 8 }}>{b.options.map((o, i) => (
        <div key={i} style={{ fontSize: small + 1, color: reveal && i === b.correct ? c.gold : c.text, fontWeight: reveal && i === b.correct ? "bold" : "normal", marginBottom: 3 }}>{LETTERS[i]}. {o}</div>))}</div>
      {reveal ? <>
        {b.why ? <div style={{ fontSize: small, color: c.sub, marginTop: 6, lineHeight: 1.45 }}>{b.why}</div> : null}
        {b.real ? <RealPlaque real={b.real} author={b.author} c={c} small={small} /> : null}
      </> : <button type="button" data-brief-reveal="" onClick={(e) => { e.stopPropagation(); vibrate("light"); onReveal && onReveal(); }}
          data-lens-btn="soft" style={{ marginTop: 10, padding: "8px 16px", borderRadius: 999, border: `1px solid ${c.gold}`, background: "transparent", color: c.gold, fontFamily: "Georgia, serif", fontSize: small, cursor: "pointer" }}>Показать ответ</button>}
      {b.author && !(reveal && b.real) ? <div style={{ fontSize: small - 1, color: c.sub, marginTop: 6 }}>Рассказал(а) {b.author}</div> : null}
    </div>);
  if (k === "thanks") return (
    <div>{b.map((t, i) => (
      <div key={i} style={{ ...row, marginBottom: 4 }}>{t.name}{t.surname ? " " + t.surname : ""} <span style={{ fontSize: small, color: c.sub }}>· {t.pts} {plural(t.pts, "очко", "очка", "очков")} за неделю</span></div>))}</div>);
  // v84: спасибо от гостей по QR за неделю — кому и за что
  if (k === "guests") return (
    <div>{b.map((g, i) => (
      <div key={i} style={{ ...row, marginBottom: 4 }}>{g.name} <span style={{ fontSize: small, color: c.sub }}>· {g.n} за неделю{g.tags && g.tags.length ? " · " + g.tags.join(", ") : ""}</span></div>))}</div>);
  if (k === "note") return <div style={{ ...row, whiteSpace: "pre-wrap" }}>{b}</div>;
  return null;
}

// ── Показ: по одному блоку крупно, секундомер на пять минут ──────────────────────
// v202: extra — свои страницы после блоков брифинга ({ key, title, render(c) }): «Проверка на брифинге»
export function BriefPresenter({ brief, a11y, onClose, author, extra = [] }) {
  const c = C(a11y);
  const pages = [...BRIEF_ORDER.filter((k) => briefShown(brief, k)), ...(extra || []).map((x) => x.key)];
  const exOf = (key) => (extra || []).find((x) => x.key === key) || null;
  const [i, setI] = React.useState(0);
  const [sec, setSec] = React.useState(0);
  const [shown, setShown] = React.useState({});   // ответ открыт: вопрос команде, случай из зала (v83) — каждый своей кнопкой
  React.useEffect(() => { const t = setInterval(() => setSec((s) => s + 1), 1000); return () => clearInterval(t); }, []);
  const go = (d) => { const n = Math.max(0, Math.min(pages.length - 1, i + d)); if (n !== i) { vibrate("light"); setI(n); } };
  const tx = React.useRef(null);
  const k = pages[i];
  const over = sec >= 300;
  return portal(
    <div data-brief-show="" role="dialog" aria-modal="true" aria-label="Брифинг смены" className="sa-layer sa-safex" style={{ ...SHELL(a11y), display: "flex", flexDirection: "column" }}
      onTouchStart={(e) => { tx.current = e.touches[0].clientX; }} onTouchEnd={(e) => { const s = tx.current; tx.current = null; if (s == null) return; const dx = e.changedTouches[0].clientX - s; if (Math.abs(dx) > 60) go(dx < 0 ? 1 : -1); }}>
      <div style={HEAD}>
        <button type="button" data-sa-back="" data-lens="disc" data-lens-x="" aria-label="Закрыть" onClick={onClose} style={{ border: 0, background: "none", color: c.sub, fontSize: 28, cursor: "pointer", lineHeight: 1, padding: "0 6px 2px 0" }}>×</button>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontFamily: "Georgia, serif", fontSize: 15, color: c.text }}>Брифинг · {brief.dayLabel}</div>
          {author ? <div style={{ fontSize: 12, color: c.sub }}>{author}</div> : null}
        </div>
        <div data-brief-timer="" aria-label="Время брифинга" style={{ fontFamily: "Georgia, serif", fontSize: 18, color: over ? c.red : c.gold, fontVariantNumeric: "tabular-nums" }}>{mmss(sec)}</div>
      </div>
      <div style={{ display: "flex", gap: 4, padding: "0 16px 12px" }}>{pages.map((p, n) => <span key={p} style={{ flex: 1, height: 3, borderRadius: 2, background: n <= i ? c.gold : c.line }} />)}</div>
      <div style={{ flex: 1, overflowY: "auto", padding: "8px 22px 20px" }}>
        {k ? <>
          <div data-brief-page={k} style={{ ...labelStyle(18), color: c.gold, marginBottom: 14 }}>{exOf(k) ? exOf(k).title : BRIEF_TITLE[k]}</div>
          {exOf(k) ? exOf(k).render(c) : <BlockBody k={k} b={brief.blocks[k]} c={c} big reveal={!HIDDEN[k] || !!shown[k]} onReveal={() => setShown((s) => ({ ...s, [k]: true }))} />}
          {i === pages.length - 1 ? <LineArt kind="bell" color={c.gold} size={150} style={{ margin: "36px auto 0", opacity: 0.5 }} /> : null}
        </> : <div style={{ fontFamily: "Georgia, serif", fontSize: 18, color: c.sub }}>В брифинге пока пусто.</div>}
      </div>
      <div style={{ display: "flex", gap: 10, padding: "10px 16px 14px" }}>
        <button type="button" data-lens-btn="soft" onClick={() => go(-1)} disabled={i === 0} style={{ flex: 1, padding: 14, borderRadius: 16, border: `1px solid ${c.line}`, background: "transparent", color: c.text, fontFamily: "Georgia, serif", fontSize: 15, opacity: i === 0 ? 0.4 : 1, cursor: "pointer" }}>‹ Назад</button>
        {i < pages.length - 1
          ? <button type="button" data-brief-next="" data-lens-btn="main" onClick={() => go(1)} style={{ flex: 1.4, padding: 14, borderRadius: 16, border: 0, background: c.gold, color: "#1A1008", fontFamily: "Georgia, serif", fontSize: 15, fontWeight: "bold", cursor: "pointer" }}>Дальше ›</button>
          : <button type="button" data-lens-btn="main" onClick={onClose} style={{ flex: 1.4, padding: 14, borderRadius: 16, border: 0, background: c.gold, color: "#1A1008", fontFamily: "Georgia, serif", fontSize: 15, fontWeight: "bold", cursor: "pointer" }}>Хорошей смены</button>}
      </div>
    </div>
  );
}

// ── Руководителю: собрать, провести, отправить ───────────────────────────────────
/* v97 (Доп. 410): toChat — у заведения есть чат: отправленный брифинг ещё и карточкой в «Вся команда» (правка обновляет
 * ту же карточку, второй не будет; chat_card_send с p_chat null, этап 38) */
/* v141 (Доп. 458): focus "go" — открыть сразу на «Итоге гоу-листа» (из «Распорядка смены» и «Утра руководителя») */
export function BriefScreen({ T, a11y, profile, onBack, onSent, toChat = false, focus = "" }) {
  const c = C(a11y);
  const contentVer = useAllModules();   // фокус и вопрос ищутся по программе всех ролей
  const [src, setSrc] = React.useState({ menu: null, hard: null, sched: null, league: null, cases: null, guests: null, seat: null });
  const [today, setToday] = React.useState(null);   // уже отправленный сегодня
  const [note, setNote] = React.useState("");
  const [on, setOn] = React.useState({});
  const [show, setShow] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [msg, setMsg] = React.useState(null);   // { ok, text }
  const [typing, setTyping] = React.useState(false);
  const [reads, setReads] = React.useState(null);   // v86: brief_reads (этап 36) — кто отметил «Прочитал(а)»
  // v141 (Доп. 458): гоу-лист — выбор руководителя; «Как вчера» — вчерашний с сервера (этап 50), без этапа — последний,
  // отправленный с этого телефона; итог — за сегодня (после отправки) и за вчера (закрытие после полуночи)
  const [go, setGo] = React.useState([]);
  const [goPrev, setGoPrev] = React.useState(null);
  const [goRes, setGoRes] = React.useState({});
  const [dishFocus, setDishFocus] = React.useState([]);   // v193 (Доп. 518): блюда «В фокус смены» (этап 59)
  const [tastes, setTastes] = React.useState([]);   // v247 (Доп. 573): дегустации сегодня (этап 84)
  const lc = useBriefLc({ profile, sched: src.sched });   // v202 (Доп. 527): проверка на брифинге — только в «Провести»
  const todayYmd = React.useMemo(() => { const t = new Date(); return t.getFullYear() + "-" + String(t.getMonth() + 1).padStart(2, "0") + "-" + String(t.getDate()).padStart(2, "0"); }, []);
  const restaurant = (profile && profile.restaurant) || "";
  const resOf = (r) => ({ day: r.day, go: r.go, sold: r.sold || {}, saved: !!r.saved, at: r.at || null, by: r.by || null });
  const loadReads = React.useCallback(() => {
    rpc("brief_reads", { p_token: saToken() }).then((r) => setReads(r && r.ok && r.brief ? r : null)).catch(() => {});
  }, []);
  React.useEffect(() => {
    let alive = true;
    const tok = saToken();
    const put = (k) => (v) => { if (alive) setSrc((s) => ({ ...s, [k]: v })); };
    const cached = cachedShared(restaurant);
    rpc("menu_get", { p_restaurant: restaurant }).then((r) => { const a = typeof r === "string" ? JSON.parse(r) : r; put("menu")(Array.isArray(a) ? a : cached); }).catch(() => put("menu")(cached));
    // v199: у сети quiz_hard_questions — вся сеть; пятиминутка смены — про своё заведение (этап 62), без этапа — как было
    const hardAll = () => rpc("quiz_hard_questions", { p_token: tok });
    (isNetwork(profile) && restaurant ? rpc("quiz_hard_questions_at", { p_token: tok, p_restaurant: restaurant }).then((r) => (rpcMissing(r) ? hardAll() : r)) : hardAll())
      .then((r) => put("hard")(Array.isArray(r) ? r : [])).catch(() => put("hard")([]));
    const d = new Date(), mkey = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
    // нет связи — false («не пришло»), а не null («ещё собираю»): иначе «Отправить команде» ждала бы вечно
    rpc("schedule_load", { p_token: tok, p_restaurant: restaurant, p_month: mkey }).then((r) => put("sched")(r || false)).catch(() => put("sched")(false));
    rpc("league_week", { p_token: tok }).then((r) => put("league")(r || false)).catch(() => put("league")(false));
    // v83: свежий случай из зала (этап 33); нет этапа — блока нет
    rpc("case_list", { p_token: tok, p_mode: "counts" }).then((r) => put("cases")(r && r.ok ? r : false)).catch(() => put("cases")(false));
    // v84: спасибо от гостей за неделю (этап 34); нет этапа — блока нет
    rpc("thanks_team", { p_token: tok }).then((r) => put("guests")(r && r.ok ? r : false)).catch(() => put("guests")(false));
    // v85: брони на сегодня с доски рассадки (этап 35)
    rpc("seat_board", { p_token: tok }).then((r) => put("seat")(r && r.ok ? r : false)).catch(() => put("seat")(false));
    // v193: просьбы руководителя из «Как команда знает меню»; нет этапа 59 — блюд в фокусе нет
    rpc("menu_focus_get", { p_token: tok }).then((r) => { if (alive && r && r.ok && Array.isArray(r.focus)) setDishFocus(r.focus.filter((f) => f && f.kind === "brief"));
      if (alive && r && r.ok && Array.isArray(r.tastes)) setTastes(r.tastes); }).catch(() => {});   // v247: и дегустации (этап 84)
    // уже отправленный сегодня: «Своё» и выключатели — как в нём, чтобы правка начиналась с отправленного
    rpc("brief_today", { p_token: tok }).then((r) => {
      if (!alive || !r || !r.ok || !r.brief || !r.brief.data) return;
      setToday(r.brief);
      loadReads();
      const d0 = r.brief.data, n = d0.blocks && d0.blocks.note;
      if (n && typeof n === "string") setNote(n);
      if (d0.on && typeof d0.on === "object") { const o = {}; BRIEF_ORDER.forEach((k) => { if (typeof d0.on[k] === "boolean") o[k] = d0.on[k]; }); setOn(o); }
      const g0 = d0.blocks && d0.blocks.go;   // v141: гоу-лист отправленного — для правки
      if (Array.isArray(g0) && g0.length) {
        setGo(goNormalize(g0));
        // итог: с сервера (этап 50); без этапа — карточка всё равно есть и честно скажет, что нужно
        const own = () => { if (alive && d0.on && d0.on.go) setGoRes((s) => (s[todayYmd] ? s : { ...s, [todayYmd]: { day: todayYmd, go: g0, sold: {}, saved: false, at: null, by: null } })); };
        rpc("brief_go_get", { p_token: tok }).then((x) => { if (alive && x && x.ok && x.go) setGoRes((s) => ({ ...s, [x.day]: resOf(x) })); else own(); }).catch(own);
      }
    }).catch(() => {});
    // v141: вчерашний гоу-лист и его итог (этап 50); нет на сервере — последний с этого телефона
    const yd = dayBefore(todayYmd);
    const local = () => { const l = goLast(restaurant, todayYmd); if (alive && l) setGoPrev({ ...l, label: goAgainLabel(l.day, todayYmd) }); };
    rpc("brief_go_get", { p_token: tok, p_day: yd }).then((r) => {
      if (!alive) return;
      if (r && r.ok && r.go) {
        setGoPrev({ day: yd, items: goNormalize(r.go), label: goAgainLabel(yd, todayYmd) });
        setGoRes((s) => ({ ...s, [yd]: resOf(r) }));
      } else local();
    }).catch(local);
    return () => { alive = false; };
  }, [restaurant]);
  const loading = Object.values(src).some((v) => v === null);
  // v141: открыли на итоге гоу-листа — прокрутить к нему один раз, когда он появится
  const focused = React.useRef(false);
  React.useEffect(() => {
    if (focus !== "go" || focused.current) return undefined;
    const t = setTimeout(() => {
      try { const el = document.querySelector("[data-go-result]") || document.querySelector('[data-brief-block="go"]'); if (el) { focused.current = true; el.scrollIntoView({ block: "center", behavior: "smooth" }); } } catch (e) { /* без прокрутки */ }
    }, 500);
    return () => clearTimeout(t);
  }, [focus, goRes, loading]);
  const author = profile ? (profile.name + (profile.surname ? " " + profile.surname : "")).trim() : "";
  const base = React.useMemo(() => buildBrief({ menu: src.menu || [], hard: src.hard || [], programs: withConceptPrograms(programAll(), conceptFromStorage()), sched: src.sched, league: src.league,
    caseTop: src.cases ? src.cases.top : null, guests: src.guests || null, seat: src.seat || null, restaurant, author, note, go, dishFocus, tastes }),
    [src, restaurant, author, note, go, contentVer, dishFocus, tastes]);   // eslint-disable-line react-hooks/exhaustive-deps
  const brief = { ...base, on: { ...base.on, ...on, note: on.note !== undefined ? on.note : !!note.trim() } };
  const toggle = (k) => { vibrate("light"); setOn((o) => ({ ...o, [k]: !(o[k] !== undefined ? o[k] : brief.on[k]) })); };
  const count = BRIEF_ORDER.filter((k) => briefShown(brief, k)).length;
  const publish = () => {
    if (busy || !count) return;
    setBusy(true); setMsg(null);
    const data = { ...brief, blocks: { ...brief.blocks, note: note.trim() } };
    rpc("brief_publish", { p_token: saToken(), p_data: data, p_text: briefText(data) }).then((r) => {
      setBusy(false);
      if (r && r.ok) {
        vibrate("success");
        setToday({ data, author, mine: true, sent: (today ? today.sent : 0) + (r.sent || 0), at: new Date().toISOString() });
        if (onSent) onSent();
        loadReads();
        // v141: гоу-лист — для «Как вчера» завтра и итог смены сразу под брифингом
        if (briefShown(data, "go")) {
          rememberGoLast(restaurant, data.day, data.blocks.go);
          setGoRes((s) => ({ ...s, [data.day]: { ...(s[data.day] || { sold: {}, saved: false, at: null, by: null }), day: data.day, go: data.blocks.go } }));
        }
        const tg = r.sent ? ` В Telegram ушло ${r.sent} ${plural(r.sent, "сотруднику", "сотрудникам", "сотрудникам")}.` : "";
        const text = r.again
          ? "Брифинг обновлён: команда увидит правку в «Смене»." + (tg ? tg.replace("ушло", "ушло тем, кто ещё не получал:") : " Второй раз в Telegram не пишем.")
          : "Отправлено: брифинг в «Смене» у всей команды." + (tg || (r.bot ? " В Telegram сегодня некому: никто из команды не подключил бота." : ""));
        setMsg({ ok: true, text });
        const lines = toChat ? briefLines(data) : [];
        if (lines.length) rpc("chat_card_send", { p_token: saToken(), p_chat: null, p_card: { t: "brief", date: data.day, title: "Брифинг смены · " + (data.dayLabel || ""), lines } })
          .then((q) => { if (q && q.ok) setMsg({ ok: true, text: text + (q.again ? " Карточка в чате команды обновлена." : " В чате команды карточка брифинга.") }); }).catch(() => {});
      } else if (rpcMissing(r)) setMsg({ ok: false, text: "На сервере ещё нет этапа 32 (supabase-stage32-briefing.sql). Провести брифинг можно и без него." });
      else if (r && r.error === "forbidden") setMsg({ ok: false, text: "Отправлять брифинг может руководитель или старший." });
      else setMsg({ ok: false, text: "Не отправилось. Проверь связь и попробуй ещё раз." });
    }).catch(() => { setBusy(false); setMsg({ ok: false, text: "Нет связи. Провести брифинг можно и так, отправишь потом." }); });
  };
  const empty = { roster: "В графике на сегодня никого: график не заполнен или выходной.", stop: "Стоп-листа нет.", fresh: "Новинок за месяц нет.",
    focus: "Пока мало ответов команды за 30 дней.", ask: "Вопроса нет: программа ещё грузится.", thanks: "На этой неделе очков пока нет.",
    case: "За две недели новых случаев из зала нет. Их рассказывают в «Смене» → «Случаи из нашего зала».",
    guests: "За неделю гости по QR спасибо не говорили. Свой QR у каждого в «Я» → «Спасибо от гостей».",
    res: "Броней на сегодня нет. Их отмечают в «Смене» → «Рассадка»." };
  return (
    <div style={T.screen} className="sa-screen">
      <div style={T.lessHead}>
        <button className="sa-hit" style={T.backBtn2} data-lens="back" aria-label="Вернуться" onClick={onBack}>‹</button>
        <div style={T.lessHeadTitle}>Брифинг смены</div>
      </div>
      <div style={{ padding: "4px 16px 120px" }}>
        <div style={{ fontSize: 13, color: c.sub, lineHeight: 1.5, marginBottom: 12 }}>
          {brief.dayLabel}{restaurant ? " · " + restaurant : ""}. Собрано из графика, меню, ошибок команды и лиги недели. Лишнее выключи, своё допиши.
        </div>
        {today ? <div data-brief-sent="" data-lens-card="" style={{ ...c.frost, padding: "10px 14px", marginBottom: 12, fontSize: 13, color: c.text, lineHeight: 1.45 }}>
          Сегодня уже отправлен{today.mine ? "" : " (" + (today.author || "руководитель") + ")"}: команда видит его в «Смене»{today.sent ? ", в Telegram ушло " + today.sent : ""}. Новая отправка заменит его правкой, и прочитать её нужно будет заново.
          {reads ? (() => { const s = readStats(today.data, reads.rows, today.author); return <div data-brief-reads="" style={{ marginTop: 6 }}>
            <span style={{ color: c.gold }}>{readLine(s, reads.n)}.</span>{s.missing.length ? " Ещё не отметили: " + s.missing.join(", ") + "." : s.total ? " Отметили все." : ""}</div>; })() : null}
        </div> : null}
        {BRIEF_ORDER.map((k) => {
          const b = brief.blocks[k];
          const has = Array.isArray(b) ? b.length > 0 : !!b;
          const isOn = !!brief.on[k];
          if (k === "go") return <GoEditor key={k} a11y={a11y} c={c} menu={src.menu || []} go={go} setGo={setGo} isOn={!!brief.on.go} onToggle={() => toggle("go")}
            prev={goPrev} blocked={goBlocked(go, src.menu || [])} restaurant={restaurant} onTyping={setTyping} />;   // v141 (Доп. 458)
          if (k === "note") return (
            <div key={k} data-brief-block={k} data-lens-card="" style={{ ...c.frost, padding: "12px 14px", marginBottom: 10 }}>
              <div style={{ ...labelStyle(13.5), color: c.gold, marginBottom: 6 }}>{BRIEF_TITLE[k]}</div>
              <textarea data-lens-field="" value={note} onChange={(e) => setNote(e.target.value.slice(0, 600))} onFocus={() => setTyping(true)} onBlur={() => setTyping(false)} rows={3} placeholder="Банкет на 12 человек в 19:00, VIP-гость за пятым столом, новый сомелье…" className="sa-field"
                style={{ width: "100%", boxSizing: "border-box", padding: "10px 12px", borderRadius: 12, border: `1px solid ${c.line}`, background: a11y ? "rgba(255,255,255,0.55)" : "rgba(0,0,0,0.25)", color: c.text, fontFamily: "Georgia, serif", fontSize: 14, outline: "none", resize: "vertical" }} />
            </div>);
          return (
            <div key={k} data-brief-block={k} data-on={isOn ? "1" : "0"} data-lens-card="" style={{ ...c.frost, padding: "12px 14px", marginBottom: 10, opacity: has && !isOn ? 0.55 : 1 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: has ? 8 : 0 }}>
                <div style={{ ...labelStyle(13.5), color: c.gold, flex: 1 }}>{BRIEF_TITLE[k]}</div>
                {has ? <button type="button" role="switch" aria-checked={isOn} aria-label={(isOn ? "Убрать из брифинга: " : "Включить в брифинг: ") + BRIEF_TITLE[k]} onClick={() => toggle(k)}
                  style={{ position: "relative", width: 40, height: 24, borderRadius: 12, border: `1px solid ${isOn ? c.gold : c.line}`, background: isOn ? (a11y ? pcolor("rgba(139,106,48,0.25)") : pcolor("rgba(200,169,110,0.35)")) : "transparent", cursor: "pointer", flexShrink: 0 }}>
                  <span style={{ position: "absolute", top: 2, left: 2, width: 18, height: 18, borderRadius: "50%", background: isOn ? (a11y ? pcolor("#8B6A30") : pcolor("#E4C88C")) : c.sub, transform: isOn ? "translateX(16px)" : "none", transition: "transform .2s" }} />
                </button> : null}
              </div>
              {has ? <BlockBody k={k} b={b} c={c} /> : <div style={{ fontSize: 12.5, color: c.sub }}>{src[{ roster: "sched", res: "seat", stop: "menu", fresh: "menu", focus: "hard", ask: "hard", case: "cases", thanks: "league", guests: "guests" }[k]] === null ? "Собираю…" : empty[k]}</div>}
            </div>);
        })}
        <BriefLcBlock lc={lc} c={c} a11y={a11y} />
        {msg ? <div role="status" style={{ fontSize: 13, color: msg.ok ? c.text : c.red, lineHeight: 1.5, margin: "4px 2px 10px" }}>{msg.text}</div> : null}
        {/* v141 (Доп. 458): итог гоу-листа — за сегодня (брифинг с гоу-листом отправлен) и за вчера, пока его не записали */}
        {[todayYmd, dayBefore(todayYmd)].map((d) => {
          const r = goRes[d];
          // вчерашний, записанный раньше, не показываем; записанный сейчас — остаётся с «Записано …»
          if (!r || !goNormalize(r.go).length || (d !== todayYmd && r.saved && !r.here)) return null;
          return <GoResult key={d + "|" + (r.at || "")} c={c} r={r} today={todayYmd} onSaved={(x) => setGoRes((s) => ({ ...s, [d]: { ...x, here: true } }))} onTyping={setTyping} />;
        })}
      </div>
      {/* полоса кнопок — порталом: внутри .sa-screen (анимация с transform) position: fixed прилипает к концу экрана,
          а не к низу окна; пока печатаешь «Своё» — уезжает вниз, чтобы не закрывать поле (как в редакторе меню) */}
      {portal(<div className="sa-colbar" data-brief-bar="" style={{ position: "fixed", left: 0, right: 0, bottom: 0, zIndex: 30, padding: "10px 16px calc(12px + env(safe-area-inset-bottom, 0px))",
        background: a11y ? lsurf("head", "rgba(245,238,222,0.94)") : bsurf("rgba(21,17,11,0.94)"), borderTop: `1px solid ${c.line}`, display: "flex", gap: 10, fontFamily: "Georgia, serif",
        transform: typing ? "translateY(120%)" : "none", transition: "transform .25s ease" }}>
        <button type="button" data-brief-present="" data-lens-btn="soft" onClick={() => { vibrate("medium"); setShow(true); }} disabled={!count && !lc.pages.length}
          style={{ flex: 1, padding: 14, borderRadius: 16, border: `1px solid ${c.gold}`, background: "transparent", color: c.text, fontFamily: "Georgia, serif", fontSize: 15, cursor: "pointer", opacity: count || lc.pages.length ? 1 : 0.5 }}>Провести</button>
        <button type="button" data-brief-publish="" data-lens-btn="main" onClick={publish} disabled={busy || !count || loading}
          style={{ flex: 1.4, padding: 14, borderRadius: 16, border: 0, background: c.gold, color: "#1A1008", fontFamily: "Georgia, serif", fontSize: 15, fontWeight: "bold", cursor: "pointer", opacity: busy || !count || loading ? 0.55 : 1 }}>{busy ? "Отправляю…" : today ? "Отправить правку" : "Отправить команде"}</button>
      </div>)}
      {show ? <BriefPresenter brief={brief} a11y={a11y} author={author} onClose={() => setShow(false)}
        extra={lc.pages.map((pg) => ({ key: pg.key, title: pg.title, render: (cc) => <BriefLcPage lc={lc} it={pg.it} c={cc} /> }))} /> : null}
    </div>
  );
}

// ── Сотруднику: карточка в «Смене» и чтение ──────────────────────────────────────
// Карточка — сегодняшний брифинг заведения (brief_today), пока он есть; прочитанный — без золотой точки.
export function BriefCard({ a11y, brief, seen, reads, onOpen }) {
  const c = C(a11y);
  if (!brief || !brief.data) return null;
  const d = brief.data;
  const pts = BRIEF_ORDER.filter((k) => briefShown(d, k));
  if (!pts.length) return null;
  const st = reads ? readStats(d, reads.rows, brief.author) : null;
  return (
    <div data-brief-card="" data-lens-card="" data-seen={seen ? "1" : "0"} role="button" tabIndex={0} aria-label={"Брифинг смены" + (brief.author ? ", отправил(а) " + brief.author : "") + ": открыть"}
      onClick={onOpen} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onOpen(); } }}
      style={{ ...c.frost, margin: "0 0 12px", padding: "12px 14px", cursor: "pointer", display: "flex", alignItems: "center", gap: 12 }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ ...labelStyle(13), color: c.gold, display: "flex", alignItems: "center", gap: 7 }}>
          {!seen ? <span aria-hidden="true" style={{ width: 7, height: 7, borderRadius: "50%", background: c.gold, boxShadow: `0 0 8px ${c.gold}` }} /> : null}
          Брифинг смены{brief.author ? " · " + brief.author : ""}</div>
        <div data-brief-preview="" style={{ fontFamily: "Georgia, serif", fontSize: 14.5, color: c.text, marginTop: 4, lineHeight: 1.4 }}>{briefPreview(d)}</div>
        {st ? <div data-brief-card-reads="" style={{ fontSize: 12.5, color: c.sub, marginTop: 4 }}>{readLine(st, reads.n)}</div> : null}
      </div>
      <span aria-hidden="true" style={{ color: c.gold, fontSize: 22, lineHeight: 1 }}>›</span>
    </div>
  );
}

export function BriefView({ a11y, brief, onClose, onRead }) {
  const c = C(a11y);
  const [shown, setShown] = React.useState({});
  const [me, setMe] = React.useState(null);   // v86: null — этапа 36 нет или не знаем; false — ещё не отметил; true — отметил
  const [busy, setBusy] = React.useState(false);
  const [err, setErr] = React.useState("");
  const [goSold, setGoSold] = React.useState(null);   // v141: итог гоу-листа, если записан (этап 50)
  const mine = !!(brief && brief.mine);
  React.useEffect(() => {
    const dd = brief && brief.data;
    if (!dd || !briefShown(dd, "go")) return undefined;
    let alive = true;
    rpc("brief_go_get", { p_token: saToken() }).then((r) => { if (alive && r && r.ok && r.go && r.saved) setGoSold(r.sold || {}); }).catch(() => {});
    return () => { alive = false; };
  }, [brief && brief.at]);   // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => {
    if (mine) return undefined;
    let alive = true;
    rpc("brief_reads", { p_token: saToken() }).then((r) => { if (alive && r && r.ok && r.brief) setMe(!!r.me); }).catch(() => {});
    return () => { alive = false; };
  }, [mine, brief && brief.at]);   // eslint-disable-line react-hooks/exhaustive-deps
  const read = () => {
    if (busy) return;
    setBusy(true); setErr("");
    rpc("brief_read", { p_token: saToken() }).then((r) => {
      setBusy(false);
      if (r && r.ok) { vibrate("success"); setMe(true); if (onRead) onRead(); onClose(); }
      else setErr("Не отметилось. Проверь связь и нажми ещё раз.");
    }).catch(() => { setBusy(false); setErr("Нет связи. Отметишь, когда появится сеть."); });
  };
  const d = brief && brief.data;
  if (!d) return null;
  const pages = BRIEF_ORDER.filter((k) => briefShown(d, k));
  return portal(
    <div data-brief-view="" role="dialog" aria-modal="true" aria-label="Брифинг смены" className="sa-layer sa-safex" style={{ ...SHELL(a11y), overflowY: "auto", WebkitOverflowScrolling: "touch", overscrollBehavior: "contain" }}>
      <div style={HEAD}>
        <button type="button" data-sa-back="" data-lens="back" aria-label="Закрыть" onClick={onClose} style={{ border: 0, background: "none", color: c.gold, fontSize: 26, cursor: "pointer", lineHeight: 1, padding: "0 6px 4px 0", fontFamily: "Georgia, serif" }}>‹</button>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ ...labelStyle(13), color: c.sub }}>Брифинг смены · {d.dayLabel}</div>
          <div style={{ fontFamily: "Georgia, serif", fontSize: 16, color: c.text }}>{brief.author ? "Отправил(а): " + brief.author : "Брифинг от руководителя"}</div>
        </div>
      </div>
      <div style={{ padding: "4px 16px 28px" }}>
        {pages.map((k) => (
          <div key={k} data-brief-block={k} data-lens-card="" style={{ ...c.frost, padding: "12px 14px", marginBottom: 10 }}>
            <div style={{ ...labelStyle(13.5), color: c.gold, marginBottom: 8 }}>{BRIEF_TITLE[k]}</div>
            <BlockBody k={k} b={d.blocks[k]} c={c} reveal={!HIDDEN[k] || !!shown[k]} onReveal={() => setShown((s) => ({ ...s, [k]: true }))} goSold={k === "go" ? goSold : null} />
          </div>))}
        <LineArt kind="bell" color={c.gold} size={110} style={{ margin: "14px auto 6px", opacity: 0.45 }} />
        {me === true ? <div data-brief-read-done="" style={{ fontSize: 12.5, color: c.sub, textAlign: "center", margin: "4px 0 2px" }}>Отметка «Прочитал(а)» уже стоит.</div> : null}
        {err ? <div role="alert" style={{ fontSize: 13, color: c.red, textAlign: "center", margin: "4px 0 2px" }}>{err}</div> : null}
        {me === false
          ? <button type="button" data-brief-read="" data-lens-btn="main" onClick={read} disabled={busy} style={{ width: "100%", marginTop: 6, padding: 14, borderRadius: 16, border: 0, background: c.gold, color: "#1A1008", fontFamily: "Georgia, serif", fontSize: 15, fontWeight: "bold", cursor: "pointer", opacity: busy ? 0.6 : 1 }}>{busy ? "Отмечаю…" : "Прочитал(а)"}</button>
          : <button type="button" data-lens-btn="main" onClick={onClose} style={{ width: "100%", marginTop: 6, padding: 14, borderRadius: 16, border: 0, background: c.gold, color: "#1A1008", fontFamily: "Georgia, serif", fontSize: 15, fontWeight: "bold", cursor: "pointer" }}>Понятно</button>}
      </div>
    </div>
  );
}
