// ui/guestbook.jsx
// «Книга отзывов» — каждый пройденный модуль превращается в живой отзыв гостя.
// Экзамен роли — легендарная страница с сургучной печатью. Раз в неделю —
// «гость недели»: испытание на живом диалоге. Только победы: провал не
// оставляет плохих страниц — «гость просто ушёл без отзыва и вернётся».

import { pcolor, pcss } from "../lib/palette.js";   // v236 (Доп. 562): цвета в палитре сотрудника (lib/palette.js)
import React from "react";
import { readGold } from "../lib/marks";
import { hintsFor } from "../data/hints";
import { GOLD, goldText, labelStyle } from "./tokens";
import { onActivate, vibrate } from "../lib/utils";
import { LiquidSegment, useHintOnce, HintBubble } from "./widgets";
import { ROLE_SVG } from "./icons";
import { Sign } from "./signs";   // v75 (Доп. 388): печати — корона, лавровый венок, галочка вместо ✦
import { loadMastery } from "../lib/bar-lab";
import { COCKTAILS } from "../data/cocktails";
import { MODULES } from "../data/modules";
import { useAllModules } from "../lib/use-content";   // v79: книга считает по всем ролям — догружает их сама
import { ROLES } from "../data/roles";
import { useWide, useColumn } from "./viewport";   // v52 (Доп. 365): книга шире и крупнее на широком экране
import { ensureTableCss } from "./table-css";   // v79 (Доп. 392): рукописный Marck Script — свой файл (не Google Fonts)
import {
  MODULE_REVIEWS, reviewOf, bookModules, LEGEND_REVIEWS, WEEKLY_REVIEW, RANKS,
  moduleDone, bookStats, weeklyLessonId, weeklyDialogueId, countNewDishes,
} from "../data/reviews";
import { bsurf } from "../lib/backdrop.js";   // v250 (Доп. 576): плотный тёплый фон — под графит и чёрный
// модули для книги — штатные и свои разделы с отзывом (правка 166)
const BM = () => bookModules(MODULES);

const GOLD_SOFT = pcolor("#D2A85A"), PAPER = "#F5EFE2", PAPER_DIM = "#F0E8D8",
  INK = "#2A1F0E", BROWN = "#735F44", WAX = "#8B3020";
// v73 (Доп. 386): моноширинный — только цифрам («12/56») и надписям внутри сургучных печатей; подписи — labelStyle
const MONO = { fontFamily: "ui-monospace, Menlo, monospace" };
const SCRIPT = { fontFamily: "'Marck Script', 'Caveat', 'Segoe Script', cursive" };

const BOOK_CSS = `
  @keyframes gbPageR { from { opacity:0; transform:translateX(24px) rotate(.5deg);} to { opacity:1; transform:none;} }
  @keyframes gbPageL { from { opacity:0; transform:translateX(-24px) rotate(-.5deg);} to { opacity:1; transform:none;} }
  @keyframes gbSeal { 0% { transform:scale(0) rotate(-18deg);} 70% { transform:scale(1.12) rotate(3deg);} 100% { transform:scale(1);} }
  .gb-page-r { animation: gbPageR .38s cubic-bezier(.16,1,.3,1) both; }
  .gb-page-l { animation: gbPageL .38s cubic-bezier(.16,1,.3,1) both; }
  .gb-seal { animation: gbSeal .5s cubic-bezier(.34,1.56,.64,1) .2s both; }
  @media (prefers-reduced-motion: reduce) { .gb-page-r,.gb-page-l,.gb-seal { animation:none; } }
`;

// Даты получения страниц: фиксируем при первом появлении (раньше не хранились)
const loadDates = () => { try { return JSON.parse(localStorage.getItem("sa_book_dates") || "{}"); } catch (e) { return {}; } };
const ruDate = (ts) => new Date(ts).toLocaleDateString("ru-RU", { day: "numeric", month: "long" });

// ── Прочитанные страницы: страница считается прочитанной, когда реально показана в книге ──
const loadRead = () => { try { return JSON.parse(localStorage.getItem("sa_book_read") || "[]"); } catch (e) { return []; } };
const markRead = (key) => { try { const r = loadRead(); if (!r.includes(key)) localStorage.setItem("sa_book_read", JSON.stringify([...r, key])); } catch (e) {} };


// ── Сборка страниц одной роли ──
function buildRolePages(roleId, completed, quizDone, examResults, dates, gold = {}) {
  const pages = [];
  for (const m of (BM()[roleId] || [])) {
    const rv = reviewOf(m);
    if (!rv) continue;
    // v30 (Доп. 316): золотая тема — на странице её отзыва золотая печать
    if (moduleDone(m, completed, quizDone)) pages.push({ kind: "earned", key: m.id, ...rv, gold: !!(gold && gold[m.id]), source: `${m.tag} · ${m.title}`, date: dates[m.id] ? ruDate(dates[m.id]) : "" });
    else pages.push({ kind: "locked", key: m.id, source: `${m.tag} · ${m.title}`, hint: `Пройди «${m.title}», и этот разворот займёт гость, для которого ты это сделаешь по-настоящему.` });
  }
  const lg = LEGEND_REVIEWS[roleId];
  if (lg) {
    if (examResults?.[roleId]?.passed) pages.push({ kind: "legend", key: "lg_" + roleId, ...lg, source: "Экзамен роли · сдан", date: dates["lg_" + roleId] ? ruDate(dates["lg_" + roleId]) : "" });
    else pages.push({ kind: "locked", key: "lg_" + roleId, legend: true, source: "Легендарная страница", hint: "Сдай экзамен роли, и её займёт гость, о котором рассказывают истории. С печатью." });
  }
  return pages;
}


// ── Экран книги ──
export function GuestBookScreen({ T, a11y, profile, role, completed = {}, quizDone = {}, examResults = {}, practiceStars = {}, onBack, onWeekly, focusId }) {
  ensureTableCss();   // v79: @font-face Marck Script живёт в общих стилях стола — подключаем, если книгу открыли первой
  // Доп. 132: пересчёт, когда роли догрузились. v79 (Доп. 392): вкладки ролей, страницы и «N/всего» — по программе всех
  // ролей; книга сама просит её загрузить (раньше это делала уборка банка ошибок на старте)
  const contentVer = useAllModules();
  const [gbHint, gbHintDone] = useHintOnce("guestbook");
  const [gbStep, setGBStep] = React.useState(0);
  // v52 (Доп. 365): на широком экране книга шире, а где окно высокое — ещё и крупнее (ui/css.js, .sa-gbbook)
  const wide = useWide();
  useColumn(wide ? 820 : 0);
  const gbSteps = hintsFor("guestbook");
  const [tab, setTab] = React.useState(role && BM()[role] ? role : "seasonal");
  const [idx, setIdx] = React.useState(0);
  const [dir, setDir] = React.useState("r");
  const [readList, setReadList] = React.useState(loadRead); // прочитанные страницы (живое состояние для подсветки)
  const gold = React.useMemo(() => readGold(profile ? `_${profile.name}_${profile.surname || ""}` : ""), [profile]);

  // Открытие по уведомлению: листаем к заработанной странице
  React.useEffect(() => {
    if (!focusId) return;
    for (const [rid, mods] of Object.entries(BM())) {
      if ((mods || []).some(m => m.id === focusId)) {
        const p = buildRolePages(rid, completed, quizDone, examResults, loadDates());
        const i = p.findIndex(pg => pg.key === focusId);
        if (i >= 0) { setTab(rid); setIdx(i); setDir("r"); }
        return;
      }
    }
  }, [focusId]);

  // Открытие с плитки (без фокуса): сразу листаем к первой непрочитанной странице —
  // бейдж становится «кликабельным»: тапнул — увидел, что именно не прочитано.
  React.useEffect(() => {
    if (focusId) return;
    const read = loadRead();
    const d = loadDates();
    for (const r of ROLES) {
      if (!BM()[r.id] || !(BM()[r.id] || []).some(m => reviewOf(m))) continue;
      const p = buildRolePages(r.id, completed, quizDone, examResults, d);
      const i = p.findIndex(pg => (pg.kind === "earned" || pg.kind === "legend") && !read.includes(pg.key));
      if (i >= 0) { setTab(r.id); setIdx(i); setDir("r"); return; }
    }
  }, []);

  // Свайп по листу: влево — вперёд, вправо — назад
  const touchRef = React.useRef(null);
  const onSwipeStart = (e) => { const t = e.touches && e.touches[0]; if (t) touchRef.current = { x: t.clientX, y: t.clientY }; };
  const onSwipeEnd = (e) => {
    const st = touchRef.current; touchRef.current = null;
    const t = e.changedTouches && e.changedTouches[0];
    if (!st || !t) return;
    const dx = t.clientX - st.x, dy = t.clientY - st.y;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) go(dx < 0 ? 1 : -1);
  };

  // Даты: фиксируем момент первого появления заработанных страниц
  const dates = React.useMemo(() => {
    const d = loadDates(); let changed = false;
    for (const [rid, mods] of Object.entries(BM())) {
      for (const m of mods) if (reviewOf(m) && moduleDone(m, completed, quizDone) && !d[m.id]) { d[m.id] = Date.now(); changed = true; }
      if (examResults?.[rid]?.passed && !d["lg_" + rid]) { d["lg_" + rid] = Date.now(); changed = true; }
    }
    if (completed[weeklyLessonId()] && !d[weeklyLessonId()]) { d[weeklyLessonId()] = Date.now(); changed = true; }
    if (changed) try { localStorage.setItem("sa_book_dates", JSON.stringify(d)); } catch (e) {}
    return d;
  }, [completed, quizDone, examResults, contentVer]);

  const stats = React.useMemo(() => bookStats(MODULES, completed, quizDone, examResults), [completed, quizDone, examResults, contentVer]);

  // Страницы текущей вкладки
  const wid = weeklyLessonId();
  const pages = React.useMemo(() => {
    if (tab === "weekly") {
      return completed[wid]
        ? [{ kind: "legend", key: wid, ...WEEKLY_REVIEW, seal: "ВЫИГРАН", source: "Гость недели · пройден", date: dates[wid] ? ruDate(dates[wid]) : "" }]
        : [{ kind: "challenge", key: wid }];
    }
    if (tab === "builds") return [{ kind: "builds", key: "builds_page" }];
    return buildRolePages(tab, completed, quizDone, examResults, dates, gold);
  }, [tab, completed, quizDone, examResults, dates, wid, gold, contentVer]);

  // Страница считается прочитанной только когда реально показана на экране
  React.useEffect(() => {
    const p = pages[Math.min(idx, pages.length - 1)];
    if (p && (p.kind === "earned" || p.kind === "legend") && !readList.includes(p.key)) {
      markRead(p.key);
      setReadList(loadRead());
    }
  }, [pages, idx]);

  // Если у роли ещё нет ни одной страницы (не заведены отзывы для её модулей),
  // подставляем заглушку вместо undefined — иначе экран падает на page.kind.
  const page = pages[Math.min(idx, pages.length - 1)] || pages[0] || {
    kind: "locked", key: "empty_" + tab, source: "Страниц пока нет",
    hint: "Для этой роли отзывы ещё готовятся. Проходи разделы, и страницы появятся здесь.",
  };
  const go = (d) => { const n = Math.min(pages.length - 1, Math.max(0, idx + d)); if (n !== idx) vibrate("light"); setDir(d > 0 ? "r" : "l"); setIdx(n); };
  const setTabSafe = (t) => { if (t !== tab) vibrate("light"); setTab(t); setIdx(0); setDir("r"); };

  const chips = [...ROLES.filter(r => BM()[r.id] && (BM()[r.id] || []).some(m => reviewOf(m))).map(r => ({ id: r.id, label: r.shortLabel || r.label })),
    ...((BM().bar || []).some(m => (m.lessons || []).some(l => l.type === "build")) ? [{ id: "builds", label: "Сборка" }] : []),
    { id: "weekly", label: "Гость недели" }];
  // Витрина сборки: build-уроки роли «Бар» и лучшие звёзды по каждому.
  // Данные — из общего контура practice_stars, отдельного хранилища нет.
  const buildLessons = React.useMemo(() =>
    (BM().bar || []).flatMap(m => (m.lessons || []).filter(l => l.type === "build")), [contentVer]);
  const myBuildStars = practiceStars[`${profile?.name}|${profile?.surname ?? ""}`] || {};
  // В каких вкладках есть непрочитанные страницы — для золотой точки на вкладке
  const unreadByTab = React.useMemo(() => {
    const d = loadDates(); const map = {};
    for (const r of ROLES) {
      if (!BM()[r.id]) continue;
      const p = buildRolePages(r.id, completed, quizDone, examResults, d);
      map[r.id] = p.some(pg => (pg.kind === "earned" || pg.kind === "legend") && !readList.includes(pg.key));
    }
    return map;
  }, [completed, quizDone, examResults, readList, contentVer]);
  const earnedInTab = pages.filter(p => p.kind !== "locked" && p.kind !== "challenge").length;

  return (
    <div style={T.screen} className="sa-screen">
      {gbHint && gbSteps.length ? (
        <HintBubble a11y={a11y} text={gbSteps[gbStep]} arrow="up"
          step={gbStep + 1} total={gbSteps.length}
          onNext={gbStep >= gbSteps.length - 1 ? null : () => setGBStep(v => v + 1)}
          onClose={gbHintDone} />
      ) : null}
      <style>{BOOK_CSS}</style>

      {/* Шапка */}
      <div style={{ ...T.lessHead, justifyContent: "space-between" }}>
        <button className="sa-hit" style={T.backBtn2} data-lens="back" aria-label="Вернуться" onClick={onBack}>‹</button>
        <div style={{ ...T.lessHeadTitle, display: "flex", alignItems: "center", gap: 8 }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={goldText(a11y)} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 5a2 2 0 0 1 2-2h6v17H6a2 2 0 0 0-2 2z" /><path d="M20 5a2 2 0 0 0-2-2h-6v17h6a2 2 0 0 1 2 2z" /><path d="M15 8h2M15 11h2" /></svg>
          <span>Книга отзывов</span></div>
        <div style={{ width: 24 }} />
      </div>

      {/* Звание и прогресс */}
      <div style={{ padding: "10px 16px 0" }}>
        <div data-lens-card="" style={{ ...T.modCard, alignItems: "center", gap: 12 }}>
          <div data-lens="disc" style={{ width: 42, height: 42, borderRadius: "50%", flexShrink: 0, border: `1.5px solid ${GOLD}66`, background: pcolor("rgba(200,169,110,.1)"), display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke={goldText(a11y)} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/><path d="M2 2l7.6 7.6"/><circle cx="11" cy="11" r="1.6"/></svg>
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ ...T.modTitle, fontSize: 16 }}>{stats.rank.label}</div>
            <div style={{ ...T.modSub, marginTop: 2 }}>
              {stats.pages} стр. · {stats.seals} {stats.seals === 1 ? "печать" : stats.seals >= 2 && stats.seals <= 4 ? "печати" : "печатей"}
              {stats.next ? ` · до «${stats.next.label}»\u00a0—\u00a0${stats.next.min - stats.score}`   /* v59: «— N» не рвётся на новую строку */ : " · высшее звание"}
            </div>
          </div>
          <div style={{ ...MONO, color: goldText(a11y), fontSize: 10.5, letterSpacing: 1, flexShrink: 0 }}>{stats.pages}/{stats.total}</div>
        </div>
      </div>

      {/* Разделы книги */}
      <div style={{ padding: "12px 16px 2px" }}>
        <LiquidSegment a11y={a11y} equal={false} scroll accent={a11y ? pcolor("#6B4E14") : GOLD} muted={T.modSub.color}   // активная вкладка лежит на золотистой подложке (правка 172)
          itemStyle={{ padding: "8px 13px" }}   // v58 (Доп. 371): у края — намёк «листай»; v73: шрифт — как у остальных переключателей (Georgia), без моноширинного
          items={chips.map(c => ({ id: c.id, render: () => (<>
            {c.label}
            {unreadByTab[c.id] && <span style={{ display: "inline-block", width: 5, height: 5, borderRadius: "50%", background: GOLD, marginLeft: 5, boxShadow: `0 0 5px ${GOLD}`, verticalAlign: "middle" }} />}
          </>) }))}
          activeId={tab}
          onSelect={setTabSafe} />
      </div>

      {/* Книга */}
      <div className="sa-gbbook" style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", padding: "12px 16px 6px" }}>
        <div style={{ position: "relative" }} onTouchStart={onSwipeStart} onTouchEnd={onSwipeEnd}>
          {/* стопка страниц позади */}
          <div style={{ position: "absolute", inset: "8px -5px -7px -5px", borderRadius: 14, background: "#E8DEC8", transform: "rotate(-1.1deg)", opacity: .45 }} />
          <div style={{ position: "absolute", inset: "5px -3px -4px -3px", borderRadius: 14, background: "#F2E8D0", transform: "rotate(.7deg)", opacity: .65 }} />

          <div key={tab + ":" + idx} className={dir === "r" ? "gb-page-r" : "gb-page-l"}
            style={{ position: "relative", borderRadius: 14, minHeight: 348, padding: "20px 18px 16px", background: page.kind === "locked" ? PAPER_DIM : PAPER, border: page.kind === "legend" ? `1.5px solid ${GOLD_SOFT}` : pcss("1px solid rgba(140,110,50,.25)"), boxShadow: "0 12px 30px rgba(0,0,0,.45), inset 0 1px 0 #fff", overflow: "hidden", display: "flex", flexDirection: "column" }}>
            {/* фактура: линейки + прошивка */}
            <div style={{ position: "absolute", inset: 0, backgroundImage: "repeating-linear-gradient(transparent, transparent 27px, rgba(122,101,72,.10) 28px)", backgroundPosition: "0 78px", pointerEvents: "none" }} />
            <div style={{ position: "absolute", left: 8, top: 12, bottom: 12, width: 1, borderLeft: "1px dashed rgba(122,101,72,.35)", pointerEvents: "none" }} />

            {page.kind === "challenge" ? (
              <div style={{ position: "relative", flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", gap: 10 }}>
                <div style={{ ...labelStyle(13), color: BROWN }}>Новое испытание каждую неделю</div>
                <svg width="50" height="50" viewBox="0 0 24 24" fill="none" stroke={BROWN} strokeWidth="1.3" strokeLinecap="round"><path d="M7 11V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v6" /><path d="M5.5 11h13a1.5 1.5 0 0 1 0 3h-13a1.5 1.5 0 0 1 0-3z" /><path d="M6.5 14v7M17.5 14v7M7 17.5h10" /></svg>
                <div style={{ ...SCRIPT, color: INK, fontSize: 25, lineHeight: 1.2 }}>Гость недели уже за столиком…</div>
                <div style={{ color: BROWN, fontSize: 14, lineHeight: 1.65, maxWidth: 258 }}>Сложный живой диалог. Проведи его достойно и получи страницу с печатью. Если не получится, гость уйдёт без отзыва, но вернётся: попробуешь снова.</div>
                <button onClick={onWeekly} {...onActivate(onWeekly)} style={{ fontFamily: "Georgia, serif", marginTop: 4, fontSize: 13.5, color: PAPER, background: pcss`linear-gradient(135deg, ${GOLD_SOFT}, #7A5D2A)`, border: "none", borderRadius: 14, padding: "10px 22px", boxShadow: pcss("0 4px 14px rgba(139,106,48,.4)"), cursor: "pointer" }}>Принять стол ›</button>
              </div>
            ) : page.kind === "builds" ? (
              <div style={{ position: "relative", flex: 1, display: "flex", flexDirection: "column" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div style={{ ...labelStyle(13), color: "#7A654C" }}>Роль «Бар» · лучшие прогоны</div>
                  <span style={{ display:"inline-flex", verticalAlign:"-3px" }}>{ROLE_SVG.bar((ROLES.find((r) => r.id === "bar") || {}).color || GOLD, 16)}</span>
                </div>
                <div style={{ ...SCRIPT, color: INK, fontSize: 25, marginTop: 10 }}>Витрина сборки</div>
                <div style={{ marginTop: 6, flex: 1 }}>
                  {buildLessons.map(l => {
                    const st = myBuildStars[l.id] || 0;
                    const verdict = st === 3 ? "безупречно" : st === 2 ? "с замечанием" : st === 1 ? "пересобрать" : "ещё не собрано";
                    const col = st === 3 ? GOLD_SOFT : st === 2 ? pcolor("#A98A4E") : st === 1 ? WAX : "rgba(122,101,72,.55)";
                    return (
                      <div key={l.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 0", borderBottom: "1px dashed rgba(122,101,72,.2)" }}>
                        <div style={{ width: 28, height: 28, borderRadius: "50%", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11,
                          border: st ? "none" : `1.5px dashed ${col}`, color: st ? PAPER : col,
                          background: st ? `radial-gradient(circle at 34% 30%, ${col}, ${col} 58%, rgba(0,0,0,.3))` : "transparent",
                          boxShadow: st ? "inset 0 1px 2px rgba(255,255,255,.3), 0 2px 5px rgba(0,0,0,.25)" : "none" }}>
                          {st ? <Sign n="check" s={15} sw={2.4} /> : "·"}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ color: INK, fontSize: 12.5, fontFamily: "Georgia, serif", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                            {(l.title || "").replace(/^Сборка:\s*/i, "")}
                          </div>
                          <div style={{ ...labelStyle(12.5), color: col, marginTop: 2 }}>{verdict}</div>
                        </div>
                        <div style={{ color: GOLD_SOFT, fontSize: 11, letterSpacing: 1, flexShrink: 0 }}>
                          {"★".repeat(st)}<span style={{ opacity: .22 }}>{"★".repeat(3 - st)}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
                {/* Доп. 214: печати Сборки руками — та же витрина, та же книга */}
                {(() => {
                  const m = loadMastery(`_${profile?.name}_${profile?.surname || ""}`);
                  const stamped = COCKTAILS.filter(c => (m[c.id]?.level || 0) >= 2);
                  const masters = stamped.filter(c => m[c.id].level >= 3).length;
                  return (
                    <div style={{ marginTop: 12, paddingTop: 10, borderTop: "1px dashed rgba(122,101,72,.3)" }}>
                      <div style={{ ...labelStyle(13), color: "#7A654C" }}>Сборка руками · по памяти</div>
                      <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 6 }}>
                        <div style={{ ...SCRIPT, color: INK, fontSize: 21 }}>{stamped.length}<span style={{ fontSize: 12.5, color: "#7A654C", marginLeft: 6 }}>из {COCKTAILS.length}{masters ? ` · мастер ${masters}` : ""}</span></div>
                        <div style={{ display: "flex", gap: 2, flexWrap: "wrap", flex: 1, justifyContent: "flex-end" }}>
                          {stamped.slice(0, 12).map(c => <span key={c.id} title={c.name} style={{ width: 14, height: 14, borderRadius: 6, background: m[c.id].level >= 3 ? pcss`radial-gradient(circle at 34% 30%, ${GOLD_SOFT}, #A98A4E 60%, rgba(0,0,0,.3))` : `radial-gradient(circle at 34% 30%, ${WAX}, #8A3A2A 60%, rgba(0,0,0,.3))`, boxShadow: "0 1px 3px rgba(0,0,0,.3)" }} />)}
                          {stamped.length > 12 && <span style={{ ...MONO, fontSize: 10.5, color: "#7A654C" }}>+{stamped.length - 12}</span>}
                        </div>
                      </div>
                      {!stamped.length && <div style={{ ...labelStyle(13), color: "#7A654C", marginTop: 4 }}>Собери коктейль по памяти, и первая печать ляжет сюда</div>}
                    </div>
                  );
                })()}
                <div style={{ ...labelStyle(13), color: "#7A654C", marginTop: 10 }}>
                  Лучший прогон каждой сборки · обновляется сам
                </div>
              </div>
            ) : page.kind === "locked" ? (
              <div style={{ position: "relative", flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", gap: 10, opacity: .88 }}>
                {page.legend
                  ? <div style={{ width: 52, height: 52, borderRadius: "50%", border: `1.5px dashed ${BROWN}`, display: "flex", alignItems: "center", justifyContent: "center", color: BROWN }}><Sign n="laurel" s={28} sw={1.5} /></div>
                  : <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke={BROWN} strokeWidth="1.4" strokeLinecap="round"><rect x="5" y="10" width="14" height="10" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></svg>}
                <div style={{ ...SCRIPT, color: BROWN, fontSize: 25 }}>Здесь появится отзыв</div>
                <div style={{ color: BROWN, fontSize: 14, lineHeight: 1.65, maxWidth: 250 }}>{page.hint}</div>
                <div style={{ ...labelStyle(13), color: "#7A654C", border: "1px solid rgba(122,101,72,.3)", borderRadius: 9, padding: "4px 12px" }}>{page.source}</div>
              </div>
            ) : (
              <div style={{ position: "relative", flex: 1, display: "flex", flexDirection: "column" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div style={{ ...labelStyle(13), color: "#7A654C" }}>{(page.date ? page.date + " · " : "") + page.table}</div>
                  <div style={{ color: GOLD_SOFT, fontSize: 12.5, letterSpacing: 2 }}>★★★★★</div>
                </div>
                <div style={{ ...SCRIPT, color: INK, fontSize: 21, lineHeight: "28px", marginTop: 12, flex: 1 }}>{page.text}</div>
                <div style={{ ...SCRIPT, color: BROWN, fontSize: 21, textAlign: "right", marginTop: 6 }}>— {page.guest}</div>
                <div style={{ marginTop: 12, display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
                  <div style={{ ...labelStyle(13), color: "#7A654C", border: "1px solid rgba(122,101,72,.35)", borderRadius: 9, padding: "4px 10px", transform: "rotate(-2deg)" }}>✓ {page.source}</div>
                  {page.kind === "earned" && page.gold ? (
                    <div className="gb-seal" aria-label="Золотая тема" style={{ width: 54, height: 54, borderRadius: "50%", flexShrink: 0, background: pcss(bsurf("radial-gradient(circle at 34% 30%, #F6DD8C, #C99A2E 60%, #7A5612)")), boxShadow: pcss("0 4px 10px rgba(122,86,18,.45), inset 0 2px 4px rgba(255,255,255,.35), inset 0 -3px 6px rgba(0,0,0,.3)"), display: "flex", alignItems: "center", justifyContent: "center", transform: "rotate(-10deg)" }}>
                      <div style={{ width: 40, height: 40, borderRadius: "50%", border: "1px solid rgba(255,245,210,.55)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 1 }}>
                        <span style={{ color: "#3B2A08", display: "inline-flex" }}><Sign n="crown" s={15} sw={1.9} /></span>
                        <span style={{ ...MONO, color: "#3B2A08", fontSize: 10.5, letterSpacing: 1 }}>ЗОЛОТО</span>
                      </div>
                    </div>
                  ) : null}
                  {page.kind === "legend" && (
                    <div className="gb-seal" style={{ width: 58, height: 58, borderRadius: "50%", flexShrink: 0, background: `radial-gradient(circle at 34% 30%, #B0492F, ${WAX} 62%, #5E1F12)`, boxShadow: "0 4px 10px rgba(94,31,18,.45), inset 0 2px 4px rgba(255,255,255,.22), inset 0 -3px 6px rgba(0,0,0,.35)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <div style={{ width: 43, height: 43, borderRadius: "50%", border: "1px solid rgba(255,220,190,.4)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 2 }}>
                        <span style={{ color: "#EFE4C8", display: "inline-flex" }}><Sign n="laurel" s={18} sw={1.4} /></span>
                        <span style={{ ...MONO, color: "#EFE4C8", fontSize: 10.5, letterSpacing: 1 }}>{page.seal}</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Листание */}
        {pages.length > 1 && (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 12, padding: "0 4px" }}>
            <button onClick={() => go(-1)} disabled={idx === 0} data-lens={idx === 0 ? undefined : "disc"} data-lens-chev="l" aria-label="Предыдущая страница" style={{ background: "transparent", border: `1px solid ${idx === 0 ? pcolor("rgba(120,100,60,.25)") : GOLD + "66"}`, color: idx === 0 ? pcolor("rgba(120,100,60,.4)") : GOLD, borderRadius: 18, padding: 0, fontSize: 14, cursor: idx === 0 ? "default" : "pointer", fontFamily: "Georgia, serif",
              width: 36, height: 36, boxSizing: "border-box", display: "grid", placeItems: "center" }}>‹</button>
            <div style={{ display: "flex", gap: 4, flexWrap: "wrap", justifyContent: "center", maxWidth: 220 }}>
              {pages.map((p, i) => {
                const isUnread = (p.kind === "earned" || p.kind === "legend") && !readList.includes(p.key);
                return (
                <div key={p.key} onClick={() => { if (i !== idx) vibrate("light"); setDir(i > idx ? "r" : "l"); setIdx(i); }}
                  style={{ width: i === idx ? 16 : 6, height: 6, borderRadius: 3, cursor: "pointer", transition: "all .25s ease", background: i === idx ? GOLD : p.kind === "locked" ? (a11y ? pcolor("rgba(120,100,60,.3)") : bsurf("#3A2E1C")) : p.kind === "legend" ? WAX : pcolor("rgba(200,169,110,.45)"), boxShadow: isUnread ? `0 0 7px ${GOLD}` : undefined }} />
                );
              })}
            </div>
            <button onClick={() => go(1)} disabled={idx === pages.length - 1} data-lens={idx === pages.length - 1 ? undefined : "disc"} data-lens-chev="r" aria-label="Следующая страница" style={{ background: "transparent", border: `1px solid ${idx === pages.length - 1 ? pcolor("rgba(120,100,60,.25)") : GOLD + "66"}`, color: idx === pages.length - 1 ? pcolor("rgba(120,100,60,.4)") : GOLD, borderRadius: 18, padding: 0, fontSize: 14, cursor: idx === pages.length - 1 ? "default" : "pointer", fontFamily: "Georgia, serif",
              width: 36, height: 36, boxSizing: "border-box", display: "grid", placeItems: "center" }}>›</button>
          </div>
        )}
        <div style={{ ...labelStyle(13), color: T.modSub.color, textAlign: "center", marginTop: 10, opacity: .8 }}>
          {tab === "weekly" ? "Новый гость каждый понедельник" : tab === "builds" ? "Собери все на «безупречно»: три звезды в каждой строке" : `Заполнено в разделе: ${earnedInTab} из ${pages.length}`}
        </div>
        <div style={{ height: 10 }} />
      </div>
    </div>
  );
}

// Пропуск веса: звание для профиля считается через bookStats из data/reviews.
export { bookStats, weeklyDialogueId, weeklyLessonId };
