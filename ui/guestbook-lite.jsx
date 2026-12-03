// ui/guestbook-lite.jsx
// Лёгкая часть «Книги отзывов», нужная на главных экранах: счётчик
// непрочитанных страниц и баннер «новая страница». Вынесена отдельно,
// чтобы сама книга (тяжёлый интерфейс) подгружалась лениво.
import { pcolor, pcss } from "../lib/palette.js";   // v236 (Доп. 562): цвета в палитре сотрудника (lib/palette.js)
import React from "react";
import { GOLD, labelStyle } from "./tokens";
import { Sign } from "./signs";   // v75 (Доп. 388): книга значком вместо 📖
import { onActivate, vibrate } from "../lib/utils";
import { MODULES } from "../data/modules";
import { MODULE_REVIEWS, reviewOf, bookModules, LEGEND_REVIEWS, moduleDone } from "../data/reviews";

const GOLD_SOFT = pcolor("#D2A85A");
const loadRead = () => { try { return JSON.parse(localStorage.getItem("sa_book_read") || "[]"); } catch (e) { return []; } };

// Сколько заработанных, но ещё не прочитанных страниц (для бейджа на плитке «Книга»)
export function countUnreadPages(completed, quizDone, examResults) {
  const read = loadRead();
  let n = 0;
  for (const [rid, mods] of Object.entries(bookModules(MODULES))) {   // и свои страницы (правка 167)
    for (const m of (mods || [])) if (reviewOf(m) && moduleDone(m, completed, quizDone) && !read.includes(m.id)) n++;
    if (LEGEND_REVIEWS[rid] && examResults?.[rid]?.passed && !read.includes("lg_" + rid)) n++;
  }
  return n;
}

// ── Баннер «В твоей книге новая страница» (на экране модуля) ──
export function NewPageBanner({ T, mod, completed, quizDone, onOpen }) {
  const [hidden, setHidden] = React.useState(false);
  const [leaving, setLeaving] = React.useState(false); // плавный уход при скрытии
  if (hidden || !mod || !reviewOf(mod) || !moduleDone(mod, completed, quizDone)) return null;
  let read = [];
  // Баннер живёт, пока страница реально не прочитана в книге (см. markRead в GuestBookScreen)
  try { read = JSON.parse(localStorage.getItem("sa_book_read") || "[]"); } catch (e) {}
  if (read.includes(mod.id)) return null;
  // ✕ скрывает баннер только до следующего захода — навсегда гасит лишь реальное прочтение
  const dismiss = () => { vibrate("light"); setLeaving(true); setTimeout(() => setHidden(true), 380); };
  const open = () => { vibrate("medium"); onOpen && onOpen(); };
  const lt = !!T?.a11y; // светлая тема: стекло из светлого «пергамента» вместо тёмного дыма
  return (
    <div className="sa-bookbanner" data-lens-card="" data-lens-float="" style={{
      position: "sticky", top: 10, zIndex: 40,
      margin: "12px 16px 0", borderRadius: 18, padding: "12px 14px",
      display: "flex", alignItems: "center", gap: 12,
      background: lt ? "rgba(255,252,244,0.30)" : "rgba(255,250,238,0.06)",

      border: lt ? pcss("1px solid rgba(160,120,50,0.45)") : pcss("1px solid rgba(200,160,60,0.5)"),
      borderTop: lt ? "1px solid rgba(255,250,235,0.9)" : pcss("1px solid rgba(220,180,95,0.65)"),
      boxShadow: lt
        ? pcss("0 12px 28px rgba(120,90,30,0.18), 0 2px 8px rgba(120,90,30,0.10), 0 1px 0 rgba(255,250,235,0.7) inset")
        : pcss("0 14px 34px rgba(0,0,0,0.5), 0 2px 10px rgba(0,0,0,0.35), 0 1px 0 rgba(220,180,95,0.28) inset"),
      transform: leaving ? "translateY(-16px)" : undefined,
      opacity: leaving ? 0 : undefined,
      transition: "transform 0.35s ease, opacity 0.35s ease" }}>
      <div data-lens="glyph" style={{ width: 42, height: 42, borderRadius: "50%", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center",
        color: lt ? pcolor("#7A5D2A") : GOLD,
        background: lt ? pcss("radial-gradient(circle at 35% 30%, rgba(200,160,80,0.25), rgba(200,169,110,0.08))") : pcss("radial-gradient(circle at 35% 30%, rgba(220,180,95,0.28), rgba(200,169,110,0.08))"),
        border: lt ? pcss("1px solid rgba(139,106,48,0.4)") : `1px solid ${GOLD}55`,
        boxShadow: lt ? pcss("0 0 14px rgba(180,140,60,0.25)") : `0 0 18px ${GOLD}30` }}><Sign n="book" s={22} /></div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ ...labelStyle(13), color: lt ? pcolor("#7A5D2A") : GOLD_SOFT }}>Книга отзывов</div>
        <div style={{ color: T?.modTitle?.color || "#F0E8D8", fontFamily: "Georgia, serif", fontSize: 14, marginTop: 2 }}>Гость оставил тебе новую страницу</div>
      </div>
      <button onClick={open} {...onActivate(open)} data-lens-btn="main" style={{ fontFamily: "Georgia, serif", flexShrink: 0, fontSize: 13, color: lt ? "#FBF7EE" : "#1A1008",
        background: pcss`linear-gradient(135deg, ${lt ? pcolor("#A8823E") : GOLD} 0%, #7A5D2A 100%)`, border: "none", borderRadius: 14, padding: "9px 13px",
        cursor: "pointer", boxShadow: lt ? pcss("0 4px 12px rgba(139,106,48,0.3)") : pcss("0 4px 14px rgba(200,160,80,0.35)") }}>Читать ›</button>
      <button onClick={dismiss} {...onActivate(dismiss)} aria-label="Скрыть" data-lens="disc" data-lens-x=""
        style={{ background: "none", border: "none", color: lt ? pcolor("rgba(120,90,40,0.6)") : pcolor("rgba(200,169,110,0.55)"), fontSize: 14, lineHeight: 1, padding: "4px 2px", cursor: "pointer", flexShrink: 0 }}>✕</button>
      <style>{`
        @keyframes saBookIn { from { opacity:0; transform: translateY(-20px) scale(0.97); } to { opacity:1; transform: translateY(0) scale(1); } }
        .sa-bookbanner { animation: saBookIn 0.6s cubic-bezier(0.22,1,0.36,1) both; will-change: transform, opacity; }
        @media (prefers-reduced-motion: reduce) { .sa-bookbanner { animation-duration: 0.01s; } }
      `}</style>
    </div>
  );
}
