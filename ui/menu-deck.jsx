import { tsize } from "../lib/textsize.js";   // v237 (Доп. 563): размер текста — отдельно от темы (lib/textsize.js)
import { pcolor, pcss } from "../lib/palette.js";   // v236 (Доп. 562): цвета в палитре сотрудника (lib/palette.js)
import React from "react";
import { useGoToday } from "../lib/use-go-today";   // v141
import { onActivate, vibrate } from "../lib/utils";
import { SEARCH_ATTRS } from "../lib/search-field";   // v173 (Доп. 498): строка поиска без автозамены, клавиша «Найти»
import { GOLD, labelStyle } from "./tokens";
import { Sign } from "./signs";   // v75 (Доп. 388): блюдо без фото — значком вместо 🍽
import { groupByCat, dishMatches, normCat } from "../lib/menu-sections";
import { dishFaq, cocktailLinks, bumpDaily, allergenLabel } from "../lib/deck-extras";
import { emitActivity } from "../lib/activity";
import { report as reportAch } from "../lib/achievements";
import { safeAbsentAllergens } from "../lib/menu-sections";   // v195 (Доп. 520): вместо suggestAllergens — «нет» только где точно
import { dishShareItem } from "../lib/share-items";   // v97: «Поделиться в чат»
import { CHAT_SHARE_IC } from "./share-chat";
import { dishNutrition } from "../lib/nutrition";
import { traceUse } from "../lib/tip-avail";
import { srMark, writeSr, isFood } from "../lib/menu-repeat";   // v193 (Доп. 518): «Знаю?» — с днём отметки, App узнаёт о ней (повтор, сервер)   // v149 (Доп. 473): «Наоборот», «Гость спрашивает», «Пищевая ценность» — след для советов

// ── Дополнение 161: Колода меню — та же механика, что у Колоды бармена ────────
// Свайп 1:1 с продолжением движения, тап — переворот, поиск и разделы за лупой,
// список-указатель за иконкой, режим «Знаю?» с интервальным повторением
// (1 → 3 → 7 → 30 дней), прогресс — на телефоне, по ресторану.
// DishPhoto / DishBack / glass приходят из тренажёра меню пропсами — без циклов импорта.

const srKey = (restaurant) => "sa_menu_sr_" + (restaurant || "x");
const loadSR = (restaurant) => { try { return JSON.parse(localStorage.getItem(srKey(restaurant)) || "{}"); } catch (e) { return {}; } };

export function MenuDeck({ T, a11y, gold = GOLD, green, red, dishes, restaurant, Head, DishPhoto, DishBack, glass, onLearned, startId, uk, onOpenCocktail, initialMode, onShareChat = null, onAsk = null }) {
  const inGo = useGoToday(restaurant);   // v141 (Доп. 458): метка «гоу-лист» у позиций, которые смена советует сегодня
  const [reverse, setReverse] = React.useState(initialMode === "reverse"); // Доп. 210: «наоборот» — фото и состав без названия
  const [faqOpen, setFaqOpen] = React.useState(null);
  const [q, setQ] = React.useState("");
  const [cat, setCat] = React.useState("");
  const [filters, setFilters] = React.useState(false);
  const [mode, setMode] = React.useState(initialMode === "quiz" ? "quiz" : "deck");  // deck | quiz
  const [view, setView] = React.useState("cards"); // cards | index
  const [idx, setIdx] = React.useState(0);
  const [flip, setFlip] = React.useState(false);
  const [settled, setSettled] = React.useState(false); // Доп. 218: плоский режим после переворота
  React.useEffect(() => { if (!flip) { setSettled(false); return; } const tm = setTimeout(() => setSettled(true), 640); return () => clearTimeout(tm); }, [flip]);
  const toggleFlip = () => { if (flip && settled) { setSettled(false); requestAnimationFrame(() => setFlip(false)); } else setFlip(f => !f); };
  const [sr, setSr] = React.useState(() => loadSR(restaurant));
  const [doneQuiz, setDoneQuiz] = React.useState(0); // сколько «Знал» подряд в этой сессии
  const [zoom, setZoom] = React.useState(null); // Доп. 194: фото на весь экран (слабовидящим — щипок для увеличения)

  const due = React.useMemo(() => dishes.filter(d => !d.stop && (() => { const r = sr[d.id]; return !r || !r.due || r.due <= Date.now(); })()), [dishes, sr]); // Доп. 166: стоп не повторяем
  // Доп. 172: порядок Колоды = порядок меню (разделы по канону, внутри раздела — как расставил менеджер)
  const pool = React.useMemo(() => groupByCat(dishes.filter(d => dishMatches(d, q) && (!cat || normCat(d.cat) === cat))).flatMap(g => g.items), [dishes, q, cat]);
  const list = mode === "quiz" ? due.filter(d => pool.includes(d)) : pool;
  const d = list[Math.min(idx, Math.max(0, list.length - 1))];
  // v149: чем человек уже пользовался — советы в уроках про это молчат
  React.useEffect(() => { if (reverse) traceUse("sa_reverse_on"); }, [reverse]);
  React.useEffect(() => { if (flip && d) { try { if (dishNutrition(d)) traceUse("sa_kbju_seen"); } catch (e) {} } }, [flip, d && d.id]);   // eslint-disable-line react-hooks/exhaustive-deps
  const total = list.length;
  React.useEffect(() => { const i = startId ? pool.findIndex(x => String(x.id) === String(startId)) : -1; setIdx(i >= 0 ? i : 0); setFlip(false); }, [q, cat, mode]);
  // Доп. 181: искать блюдо в том списке, который реально листается (pool — по разделам), а не в исходном
  React.useEffect(() => {
    if (!startId) return;
    const i = pool.findIndex(x => String(x.id) === String(startId));
    if (i >= 0) { setMode("deck"); setIdx(i); setFlip(false); }
  }, [startId, pool]);

  // ── свайп: ведём через ref, без ререндера карточки на каждом движении
  const wrapRef = React.useRef(null);
  const touch = React.useRef(null);
  const busy = React.useRef(false);
  const snapRef = React.useRef(false);
  const moved = React.useRef(false);
  const setWrap = (transform, transition, opacity) => {
    const el = wrapRef.current; if (!el) return;
    el.style.transition = transition || "none";
    el.style.transform = transform || "none";
    el.style.opacity = opacity == null ? 1 : opacity;
  };
  const OUT_MS = 260, IN_MS = 420;
  const go = (dir) => {
    if (!total || busy.current) return;
    busy.current = true; vibrate("light");
    const sign = dir > 0 ? -1 : 1;
    setWrap(`translateX(${sign * 120}%) rotate(${sign * 9}deg) scale(.96)`, `transform ${OUT_MS}ms cubic-bezier(.3,.6,.4,1), opacity ${OUT_MS}ms ease-out`, 0);
    setTimeout(() => {
      snapRef.current = true; setFlip(false); setIdx(i => (i + dir + total) % total);
      setWrap(`translateX(${-sign * 70}%) rotate(${-sign * 5}deg) scale(.94)`, "none", 0);
      requestAnimationFrame(() => requestAnimationFrame(() => {
        setWrap("none", `transform ${IN_MS}ms cubic-bezier(.16,1.1,.3,1), opacity ${IN_MS * 0.6}ms ease-out`, 1);
        snapRef.current = false;
        setTimeout(() => { busy.current = false; }, IN_MS);
      }));
    }, OUT_MS);
  };
  const onTS = (e) => {
    if (busy.current) { touch.current = null; return; }
    const t = e.touches[0];
    touch.current = { x: t.clientX, y: t.clientY, axis: null, dx: 0, vx: 0, lx: t.clientX, lt: Date.now() };
    moved.current = false;
  };
  const onTM = (e) => {
    const s = touch.current; if (!s) return;
    const t = e.touches[0], dx = t.clientX - s.x, dy = t.clientY - s.y;
    if (!s.axis) { if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return; s.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y"; }
    if (s.axis !== "x") return;
    moved.current = true;
    const now = Date.now(); if (now > s.lt) { s.vx = (t.clientX - s.lx) / (now - s.lt); s.lx = t.clientX; s.lt = now; }
    s.dx = dx;
    setWrap(`translateX(${dx * 0.9}px) rotate(${dx * 0.03}deg)`, "none", Math.max(0.55, 1 - Math.abs(dx) / 700));
  };
  const onTE = () => {
    const s = touch.current; touch.current = null;
    if (!s || s.axis !== "x") return;
    const flick = Math.abs(s.vx) > 0.45 && Math.sign(s.vx) === Math.sign(s.dx);
    if (Math.abs(s.dx) > 70 || (flick && Math.abs(s.dx) > 24)) go(s.dx < 0 ? 1 : -1);
    else setWrap("none", "transform .38s cubic-bezier(.16,1.1,.3,1), opacity .25s ease-out", 1);
  };

  // ── «Знаю?»: интервальное повторение
  const mark = (ok) => {
    if (!d) return;
    const next = srMark(sr, d.id, ok);
    setSr(next); writeSr(restaurant, next);
    bumpDaily(uk); // Доп. 210: ежедневные пять
    vibrate(ok ? "success" : "error");
    setFlip(false);
    if (ok) setDoneQuiz(n => n + 1);
    setIdx(i => Math.min(i, Math.max(0, (mode === "quiz" ? due.length - 1 : total) - 1)));
  };

  const text = T.modTitle.color, sub = T.modSub.color;
  const bd = a11y ? pcolor("rgba(139,106,48,0.35)") : pcolor("rgba(214,178,102,0.35)");
  const bg = a11y ? "rgba(255,255,255,0.45)" : "rgba(255,248,230,0.05)";
  const pill = (on) => ({ padding: "5px 11px", borderRadius: 999, fontSize: 12.5, cursor: "pointer", flexShrink: 0, whiteSpace: "nowrap",
    border: `1px solid ${on ? gold : bd}`, background: on ? pcss`linear-gradient(180deg,#E4C88C,${gold})` : "transparent",
    color: on ? "#1a160f" : sub, fontWeight: on ? "bold" : "normal" });
  const iconBtn = (on) => ({ width: 34, height: 34, borderRadius: 18, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", flexShrink: 0,
    border: `1px solid ${on ? gold + "AA" : bd}`, background: on ? pcolor("rgba(214,178,102,0.16)") : bg });
  const ic = (p) => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={gold} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={p}/></svg>;
  const open = filters || !!q || !!cat;
  const groups = React.useMemo(() => groupByCat(dishes.filter(x => dishMatches(x, q))), [dishes, q]);

  return (
    <div style={T.screen} className="sa-screen">
      {Head("Колода меню")}
      <div style={{ padding: "6px 16px 0" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
          <div data-lens-seg="flat" style={{ display: "flex", border: `1px solid ${bd}`, borderRadius: 999, padding: 3, background: bg, gap: 2 }}>
            <span style={{ ...pill(mode === "deck"), border: "none", padding: "6px 12px" }} data-lens-btn={mode === "deck" ? "tab" : undefined} onClick={() => { setMode("deck"); setIdx(0); setFlip(false); }}>Колода</span>
            <span style={{ ...pill(mode === "quiz"), border: "none", padding: "6px 12px" }} data-lens-btn={mode === "quiz" ? "tab" : undefined} onClick={() => { setMode("quiz"); setIdx(0); setFlip(false); }}>Знаю?{due.length ? ` · ${due.length}` : ""}</span>
          </div>
          <span style={{ marginLeft: "auto", fontFamily: "ui-monospace, Menlo, monospace", fontSize: 10.5, color: sub, whiteSpace: "nowrap" }}>{total ? (idx % total) + 1 : 0}/{total}{reverse ? " ↺" : ""}</span>
          <span style={iconBtn(open)} data-lens={open ? undefined : "disc"} onClick={() => setFilters(f => !f)} {...onActivate(() => setFilters(f => !f))} aria-label="Поиск и разделы">{ic("M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4")}</span>
          <span style={iconBtn(view === "index")} data-lens={view === "index" ? undefined : "disc"} onClick={() => setView(v => v === "index" ? "cards" : "index")} {...onActivate(() => setView(v => v === "index" ? "cards" : "index"))} aria-label={view === "index" ? "Карточки" : "Список"}>{ic("M4 6h16M4 12h16M4 18h10")}</span>
        </div>
        {open && (
          <div className="sa-fadein" style={{ marginBottom: 12 }}>
            <input value={q} onChange={e => setQ(e.target.value)} placeholder="Блюдо, ингредиент, аллерген…" autoFocus={filters && !q} data-lens-field=""
              style={{ width: "100%", padding: "9px 12px", borderRadius: 12, border: `1px solid ${bd}`, background: bg, color: text, fontFamily: "Georgia, serif", fontSize: 12.5, outline: "none", boxSizing: "border-box", marginBottom: 8 }} {...SEARCH_ATTRS} />
            <div className="sa-hscroll" style={{ display: "flex", gap: 6, overflowX: "auto", paddingBottom: 2, WebkitOverflowScrolling: "touch" }}>
              <span style={{ ...pill(reverse), padding: "4px 10px", fontSize: 11 }} data-lens-btn={reverse ? "tab" : "soft"} data-lens-ink="" onClick={() => { setReverse(r => !r); setFlip(false); vibrate("light"); }}>{reverse ? "Наоборот ✓" : "Наоборот"}</span>
              <span style={{ ...pill(!cat), padding: "4px 10px", fontSize: 11 }} data-lens-btn={!cat ? "tab" : "soft"} data-lens-ink="" onClick={() => setCat("")}>Все · {dishes.filter(x => dishMatches(x, q)).length}</span>
              {groups.map(g => <span key={g.cat} style={{ ...pill(cat === g.cat), padding: "4px 10px", fontSize: 11 }} data-lens-btn={cat === g.cat ? "tab" : "soft"} data-lens-ink="" onClick={() => setCat(cat === g.cat ? "" : g.cat)}>{g.cat} · {g.items.length}</span>)}
            </div>
          </div>
        )}
      </div>

      {view === "index" ? (
        <div style={{ padding: "0 16px 100px" }}>
          {groupByCat(pool).map(g => (
            <div key={g.cat} style={{ marginTop: 12 }}>
              <div style={{ ...labelStyle(13.5), color: gold, margin: "0 2px 6px" }}>{g.cat} · {g.items.length}</div>
              {g.items.map(x => {
                const r = sr[x.id]; const known = r && r.stage > 0 && r.due > Date.now();
                return (
                  <div key={x.id} className="sa-card" onClick={() => { const i = list.indexOf(x); if (i >= 0) { setIdx(i); setFlip(false); setView("cards"); vibrate("light"); } else { setMode("deck"); setTimeout(() => { setIdx(pool.indexOf(x)); setView("cards"); }, 0); } }}
                    {...onActivate(() => { const i = list.indexOf(x); if (i >= 0) { setIdx(i); setView("cards"); } })}
                    data-lens-card="" style={{ ...glass(T), display: "flex", alignItems: "center", gap: 12, padding: "10px 12px", marginBottom: 8, cursor: "pointer" }}>
                    {x.img ? <img src={x.img} alt="" loading="lazy" decoding="async" style={{ width: 54, height: 54, objectFit: "cover", borderRadius: 12, flexShrink: 0, filter: x.stop ? "grayscale(1)" : "none" }} /> : <div style={{ width: 54, height: 54, borderRadius: 12, border: `1px dashed ${bd}`, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", color: gold }}><Sign n="cloche" s={24} /></div>}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 14, color: text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", fontFamily: "Georgia, serif" }}>{x.name}{x.stop ? <span style={{ color: red || "#B8352A", fontSize: 11, marginLeft: 8, letterSpacing: 1 }}>В СТОПЕ</span> : null}</div>
                      <div style={{ fontSize: 12.5, color: sub, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{(x.ingredients || []).slice(0, 4).join(", ") || "состав не указан"}</div>
                      {(x.allergens || []).length > 0 && <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginTop: 4 }}>{x.allergens.slice(0, 4).map((a, i) => <span key={i} style={{ fontSize: 10.5, padding: "1px 6px", borderRadius: 999, border: `1px solid ${(red || "#B8352A")}77`, color: red || "#B8352A" }}>{allergenLabel(a)}</span>)}</div>}
                    </div>
                    <span style={{ fontSize: 11, color: known ? (green || "#5DBB8A") : sub, flexShrink: 0 }}>{known ? "знаю ✓" : x.stop ? "" : "к повтору"}</span>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      ) : !d ? (
        <div style={{ textAlign: "center", padding: "50px 24px 100px" }}>
          <div style={{ ...T.bold, marginBottom: 8 }}>{mode === "quiz" ? "Всё повторено ✓" : "Ничего не нашлось"}</div>
          <div style={{ color: sub, fontSize: 14, marginBottom: 20 }}>{mode === "quiz" ? "Карточки вернутся по интервалам: через день, три, неделю, месяц." : "Попробуй другое слово или сними раздел"}</div>
          {mode === "quiz" && onLearned && <button className="sa-btn sa-btn-pulse" style={{ ...T.doneBtn, background: green || gold, width: "100%" }} onClick={onLearned}>Выучил новинки ✓</button>}
        </div>
      ) : (
        <>
          <div style={{ padding: "0 16px" }}>
            <div className="sa-ck-wrap" ref={wrapRef}
              onTouchStart={onTS} onTouchMove={onTM} onTouchEnd={onTE} onTouchCancel={onTE}
              onClick={() => { if (moved.current || busy.current) return; toggleFlip(); vibrate("light"); }}
              style={{ cursor: "pointer", willChange: "transform, opacity", touchAction: "pan-y" }}>
              <div className={"sa-ck-inner" + (settled ? " sa-ck-settled" : "")} style={{ transform: flip ? "rotateY(180deg)" : "none", transition: snapRef.current ? "none" : undefined }}>
                <div className="sa-ck-face sa-ck-front" data-lens-edge="" style={{ ...glass(T), padding: "18px 18px 16px", boxSizing: "border-box" }}>
                  {/* v159 (Доп. 484): лента «сегодня нет» лежала ПОД фото блюда (слой стоит раньше фото) и у блюд с фото была
                      не видна; теперь она поверх фото, в левом углу — в правом кнопка «фото на весь экран» */}
                  {d.stop && <div data-deck-stop="" style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none", borderRadius: "inherit", zIndex: 2 }}><div style={{ position: "absolute", top: 16, left: -36, transform: "rotate(-35deg)", background: a11y ? "#A33A2A" : "#B8352A", color: "#fff", fontSize: 10.5, letterSpacing: 1.5, padding: "4px 42px", boxShadow: "0 2px 6px rgba(0,0,0,0.35)" }}>СЕГОДНЯ НЕТ</div></div>}
                  <div style={{ position: "relative" }}>
                    <DishPhoto src={d.img} h={tsize(230, 270)} />
                    {d.img && <span onClick={(e) => { e.stopPropagation(); setZoom(d.img); vibrate("light"); }} aria-label="Фото на весь экран"
                      style={{ position: "absolute", right: 10, top: 10, width: 34, height: 34, borderRadius: 18, background: "rgba(0,0,0,0.55)", color: "#EFE4C8", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, cursor: "pointer" }}>⤢</span>}
                  </div>
                  <div style={{ ...labelStyle(13.5), color: gold, marginBottom: 6, display: "flex", alignItems: "center", gap: 8 }}><span>{reverse ? "Что это? · " : ""}{d.cat || "Блюдо"}</span>
                    {!reverse && !d.stop && inGo(d) ? <span data-go-badge="front" style={{ fontStyle: "normal", fontSize: 11, padding: "1px 8px", borderRadius: 999, border: `1px solid ${gold}88`, letterSpacing: 0.3 }}>гоу-лист</span> : null}</div>
                  {reverse
                    ? <div style={{ fontFamily: "Georgia, serif", fontSize: 16, color: text, lineHeight: 1.4 }}>{(d.ingredients || []).slice(0, 6).join(" · ") || "состав не указан"}</div>
                    : <div style={{ fontFamily: "Georgia, serif", fontSize: 21, color: text, lineHeight: 1.2 }}>{d.name}</div>}
                  <div style={{ color: sub, fontSize: 12.5, lineHeight: 1.55, marginTop: 10 }}>{reverse ? "Так гость и спросит: «а что вот это?». Вспомни название и переверни." : "Вспомни состав, аллергены и как описать гостю. Потом переверни и сверься."}</div>
                  <div style={{ marginTop: 12, fontSize: 11, color: gold, fontStyle: "italic", textAlign: "center" }}>{reverse ? "название по тапу" : "состав по тапу"}</div>
                </div>
                <div className="sa-ck-face sa-ck-back" data-lens-edge="" style={{ ...glass(T), padding: "16px 18px", boxSizing: "border-box" }}>
                  <div style={{ ...labelStyle(13.5), color: gold, marginBottom: 4 }}>{d.cat || "Блюдо"}</div>
                  <div style={{ fontFamily: "Georgia, serif", fontSize: 18, color: text, marginBottom: 8 }}>{d.name}{d.stop ? <span style={{ color: red || "#B8352A", fontSize: 11, marginLeft: 8, letterSpacing: 1 }}>В СТОПЕ</span> : null}{!d.stop && inGo(d) ? <span data-go-badge="" style={{ color: gold, fontSize: 11, marginLeft: 8, letterSpacing: 1 }}>ГОУ-ЛИСТ</span> : null}</div>
                  {String(d.short || "").trim() && <div style={{ fontSize: 14, color: T.para?.color || text, lineHeight: 1.5, fontStyle: "italic", marginBottom: 8 }}>«{d.short.trim()}»</div>}
                  {/* v247 (Доп. 573): кухне — «Спросить по блюду»: до трёх вопросов сотруднику прямо с раздачи (ui/menu-check.jsx);
                      сразу под названием, чтобы не листать оборот */}
                  {onAsk && isFood(d) ? <button type="button" className="sa-btn" data-lens-btn="soft" data-menu-ask={d.id} onClick={(e) => { e.stopPropagation(); vibrate("light"); onAsk(d); }}
                    style={{ margin: "0 0 10px", padding: "8px 14px", borderRadius: 999, border: `1px solid ${gold}`, background: "transparent", color: text, fontFamily: "Georgia, serif", fontSize: 14, cursor: "pointer" }}>Спросить по блюду</button> : null}
                  <DishBack d={d} T={T} gold={gold} />
                  {/* Доп. 210: гость спрашивает — пузыри; мост к Колоде бармена по сочетанию */}
                  <div style={{ marginTop: 10 }}>
                    <div style={{ ...labelStyle(13.5), color: gold, marginBottom: 6 }}>Гость спрашивает</div>
                    {dishFaq(d).map((f, k) => (
                      <div key={k} onClick={(e) => { e.stopPropagation(); setFaqOpen(faqOpen === d.id + k ? null : d.id + k); traceUse("sa_faq_seen"); vibrate("light"); }} style={{ marginBottom: 6, cursor: "pointer" }}>
                        <div style={{ display: "inline-block", padding: "6px 11px", borderRadius: "14px 14px 14px 4px", background: a11y ? pcolor("rgba(139,106,48,0.12)") : "rgba(255,248,230,0.08)", border: `1px solid ${bd}`, fontSize: 12.5, color: text }}>«{f.q}»</div>
                        {faqOpen === d.id + k && <div className="sa-fadein" style={{ marginTop: 4, marginLeft: 14, padding: "6px 11px", borderRadius: "14px 4px 14px 14px", background: pcolor("rgba(214,178,102,0.14)"), border: `1px solid ${gold}66`, fontSize: 12.5, color: text, display: "inline-block" }}>{f.a}</div>}
                      </div>
                    ))}
                  </div>
                  {(() => { const links = cocktailLinks(d.pairing); return links.length && onOpenCocktail ? (
                    <div style={{ marginTop: 8 }}>
                      <div style={{ ...labelStyle(13.5), color: gold, marginBottom: 6 }}>К нему из бара</div>
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>{links.map(l => <span key={l.id} onClick={(e) => { e.stopPropagation(); onOpenCocktail(l.id); }} data-lens-btn="soft" style={{ ...pill(false), fontSize: 11, color: text }}>{l.name} ›</span>)}</div>
                    </div>) : null; })()}
                  {/* v97 (Доп. 410): блюдо — в чат команды карточкой, коллега откроет его в своей Колоде */}
                  {onShareChat ? (
                    <div style={{ marginTop: 10 }}>
                      <span role="button" tabIndex={0} data-share-chat={"dish:" + d.id} onClick={(e) => { e.stopPropagation(); vibrate("light"); onShareChat(dishShareItem(d)); }}
                        {...onActivate(() => onShareChat(dishShareItem(d)))} data-lens-btn="soft" style={{ ...pill(false), fontSize: 11.5, color: text, display: "inline-flex", alignItems: "center", gap: 6 }}>
                        {CHAT_SHARE_IC(gold)}Поделиться в чат</span>
                    </div>) : null}
                </div>
              </div>
            </div>
          </div>
          <div style={{ padding: "12px 16px 100px" }}>
            {mode === "quiz" ? (
              <div style={{ display: "flex", gap: 10 }}>
                <button className="sa-btn" onClick={() => mark(false)} style={{ ...pill(false), flex: 1, padding: "12px", textAlign: "center", color: red || "#D96A5E", borderColor: (red || "#D96A5E") + "66", fontSize: 12.5 }}>Повторить</button>
                <button className="sa-btn" data-lens-btn="main" onClick={() => mark(true)} style={{ ...pill(true), flex: 1, padding: "12px", textAlign: "center", fontSize: 12.5 }}>Знал</button>
              </div>
            ) : (
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <button className="sa-btn" data-lens-btn="soft" data-lens-ink="" onClick={() => go(-1)} style={{ ...pill(false), padding: "10px 18px", fontSize: 12.5 }}>‹ назад</button>
                <span style={{ ...labelStyle(13), color: sub, whiteSpace: "nowrap" }}>Свайп · листать</span>
                <button className="sa-btn" data-lens-btn="soft" data-lens-ink="" onClick={() => go(1)} style={{ ...pill(false), padding: "10px 18px", fontSize: 12.5 }}>дальше ›</button>
              </div>
            )}
          </div>
        </>
      )}
      {zoom && (
        <div onClick={() => setZoom(null)} style={{ position: "fixed", inset: 0, zIndex: 80, background: "rgba(0,0,0,0.94)", display: "flex", alignItems: "center", justifyContent: "center", touchAction: "auto" }}>
          <img src={zoom} alt="" style={{ maxWidth: "100vw", maxHeight: "100vh", objectFit: "contain", touchAction: "pinch-zoom" }} />
          <div style={{ position: "absolute", bottom: "calc(24px + env(safe-area-inset-bottom, 0px))", left: 0, right: 0, textAlign: "center", ...labelStyle(15), color: "#C8B898" }}>Щипок увеличивает, тап закрывает</div>
        </div>
      )}
    </div>
  );
}

// ── Доп. 210: «Аллергены на скорость» — 30 секунд, свайп/тап «есть / нет», счёт, рекорд ─────
const ALL_AL = ["Глютен", "Рыба", "Моллюски и ракообразные", "Яйца", "Молоко", "Орехи", "Соя", "Кунжут"];
export function AllergenSprint({ T, a11y, gold = GOLD, green = "#5DBB8A", red = "#E07878", dishes, restaurant, uk, Head, DishPhoto, glass, onExit }) {
  const text = T.modTitle.color, sub = T.modSub.color;
  // v195 (Доп. 520): только блюда, о которых можно спросить честно: отмечен аллерген («есть») или точно известно «нет».
  // Раньше и пустые карточки: «Есть ли глютен в пицце?» без состава ждало «нет» — верное «есть» засчитывалось ошибкой.
  const pool = React.useMemo(() => (dishes || []).filter(d => d && d.name && ((d.allergens || []).length || safeAbsentAllergens(d, ALL_AL).length)), [dishes]);
  const bestKey = "sa_al_sprint_best" + (uk || "") + "_" + (restaurant || "");
  const [best, setBest] = React.useState(() => { try { return Number(localStorage.getItem(bestKey) || 0); } catch (e) { return 0; } });
  const [phase, setPhase] = React.useState("intro"); // intro | play | done
  const [left, setLeft] = React.useState(30);
  const [score, setScore] = React.useState(0);
  const [miss, setMiss] = React.useState(0);
  const [q, setQ] = React.useState(null); // { d, al, has }
  const [flash, setFlash] = React.useState(null); // { ok, why }
  const [seen, setSeen] = React.useState([]);
  const queueRef = React.useRef([]); // повторы после ошибки — через две карточки
  const nextQ = React.useCallback(() => {
    if (queueRef.current.length && queueRef.current[0].after <= 0) { const r = queueRef.current.shift(); setQ(r.q); return; }
    queueRef.current.forEach(r => r.after--);
    const cands = pool.filter(d => !seen.slice(-4).includes(d.id));
    const d = cands[Math.floor(Math.random() * cands.length)] || pool[Math.floor(Math.random() * pool.length)];
    if (!d) return;
    const als = d.allergens || [];
    // Доп. 215: «нет» спрашиваем только там, где это железно: не отмечено И состав не подсказывает обратного.
    // v195 (Доп. 520): и название с описанием не подсказывают, и карточка не пустая (safeAbsentAllergens); запасного
    // «первый аллерген списка» больше нет — у такого блюда в пуле всегда есть что спросить
    const safeAbsent = safeAbsentAllergens(d, ALL_AL);
    const askHas = als.length > 0 && (Math.random() < 0.5 || !safeAbsent.length);
    const al = askHas ? als[Math.floor(Math.random() * als.length)] : safeAbsent[Math.floor(Math.random() * safeAbsent.length)];
    if (!al) return;
    setQ({ d, al, has: als.includes(al) }); setSeen(s => [...s, d.id]);
  }, [pool, seen]);
  React.useEffect(() => { if (phase !== "play") return; const t = setInterval(() => setLeft(l => { if (l <= 1) { clearInterval(t); setPhase("done"); return 0; } return l - 1; }), 1000); return () => clearInterval(t); }, [phase]);
  React.useEffect(() => { if (phase === "done") { if (score > best) { setBest(score); try { localStorage.setItem(bestKey, String(score)); } catch (e) {} } reportAch(uk, "sprint_best", score); vibrate(score > best ? "success" : "medium"); emitActivity("trainer"); } }, [phase]); // Доп. 216: рекорд в команду
  const start = () => { setScore(0); setMiss(0); setLeft(30); setSeen([]); queueRef.current = []; setFlash(null); setPhase("play"); vibrate("heavy"); setTimeout(nextQ, 0); };
  const answer = (yes) => {
    if (!q || flash) return;
    const ok = yes === q.has;
    if (ok) { setScore(sc => sc + 1); vibrate("light"); setFlash({ ok: true }); setTimeout(() => { setFlash(null); nextQ(); }, 220); }
    else {
      setMiss(m => m + 1); vibrate("error");
      const als = (q.d.allergens || []).map(allergenLabel).join(", ");
      const why = q.has ? `Есть: в «${q.d.name}» ${als}.` : als ? `Нет: в «${q.d.name}» только ${als}.` : `Нет: в «${q.d.name}» аллергены не отмечены.`;
      setFlash({ ok: false, why }); queueRef.current.push({ q, after: 2 });
      setTimeout(() => { setFlash(null); nextQ(); }, 1400);
    }
  };
  // свайп: влево — «нет», вправо — «есть»
  const tRef = React.useRef(null);
  const onTS = (e) => { tRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; };
  const onTE = (e) => { const s = tRef.current; tRef.current = null; if (!s) return; const dx = e.changedTouches[0].clientX - s.x, dy = e.changedTouches[0].clientY - s.y; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) answer(dx > 0); };
  const frost = glass(T);
  return (
    <div style={T.screen} className="sa-screen">
      {Head("Аллергены на скорость")}
      <div style={{ padding: "6px 16px 100px" }}>
        {phase === "intro" && (
          <div data-lens-card="" style={{ ...frost, padding: 18, textAlign: "center" }}>
            <div style={{ ...labelStyle(13.5), color: gold }}>30 секунд</div>
            <div style={{ fontFamily: "Georgia, serif", fontSize: 21, color: text, margin: "8px 0" }}>Есть или нет?</div>
            <div style={{ fontSize: 14, color: sub, lineHeight: 1.55 }}>Фото, название и один аллерген. Свайп вправо: «есть», влево: «нет». Ошибка объясняется и вернётся через две карточки. Считаем верные.</div>
            {best > 0 && <div style={{ fontSize: 12.5, color: gold, marginTop: 8 }}>Твой рекорд: {best}</div>}
            <button className="sa-btn sa-btn-pulse" data-lens-btn="main" onClick={start} disabled={pool.length < 3} style={{ ...T.doneBtn, background: gold, marginTop: 16, width: "100%" }}>{pool.length < 3 ? "Нужно три блюда с составом или аллергенами" : "Поехали ›"}</button>
          </div>
        )}
        {phase === "play" && q && (
          <>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 8 }}>
              <div style={{ fontFamily: "Georgia, serif", fontSize: 36, color: text, lineHeight: 1 }}>{score}<span style={{ fontSize: 12.5, color: sub, marginLeft: 6 }}>верно{miss ? ` · ${miss} мимо` : ""}</span></div>
              <div style={{ fontFamily: "ui-monospace, Menlo, monospace", fontSize: 21, color: left <= 5 ? red : gold }}>{left}с</div>
            </div>
            <div style={{ height: 4, borderRadius: 3, background: a11y ? pcolor("rgba(139,106,48,0.2)") : pcolor("rgba(214,178,102,0.16)"), marginBottom: 12 }}><div style={{ width: `${(left / 30) * 100}%`, height: "100%", borderRadius: 3, background: left <= 5 ? red : gold, transition: "width 1s linear" }} /></div>
            <div onTouchStart={onTS} onTouchEnd={onTE} className="sa-fadein" key={q.d.id + q.al} data-lens-card={flash ? (flash.ok ? "ok" : "bad") : ""} style={{ ...frost, padding: 16, position: "relative", overflow: "hidden", borderColor: flash ? (flash.ok ? green : red) : undefined, transition: "border-color .15s" }}>
              <DishPhoto src={q.d.img} h={tsize(170, 200)} />
              <div style={{ fontFamily: "Georgia, serif", fontSize: 21, color: text, lineHeight: 1.2 }}>{q.d.name}</div>
              <div style={{ fontSize: 12.5, color: sub, marginTop: 2 }}>{(q.d.ingredients || []).slice(0, 5).join(", ")}</div>
              <div style={{ marginTop: 12, textAlign: "center" }}>
                <div style={{ ...labelStyle(13.5), color: gold }}>Есть ли здесь</div>
                <div style={{ fontFamily: "Georgia, serif", fontSize: 25, color: text, marginTop: 2 }}>{allergenLabel(q.al)}?</div>
              </div>
              {flash && !flash.ok && <div className="sa-fadein" style={{ marginTop: 10, fontSize: 12.5, color: red, lineHeight: 1.45 }}>{flash.why}</div>}
            </div>
            <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
              <button className="sa-btn" data-lens-btn="soft" onClick={() => answer(false)} style={{ ...T.doneBtn, flex: 1, background: "transparent", border: `1px solid ${gold}88`, color: text }}>‹ Нет</button>
              <button className="sa-btn" data-lens-btn="main" onClick={() => answer(true)} style={{ ...T.doneBtn, flex: 1, background: gold }}>Есть ›</button>
            </div>
            <div style={{ textAlign: "center", ...labelStyle(13.5), color: sub, marginTop: 8 }}>Свайп влево · нет &nbsp;·&nbsp; вправо · есть</div>
          </>
        )}
        {phase === "done" && (
          <div className="sa-fadein" data-lens-card="" style={{ ...frost, padding: 18, textAlign: "center" }}>
            <div style={{ ...labelStyle(13.5), color: score >= best && score > 0 ? green : gold }}>{score > 0 && score >= best ? "Рекорд" : "Время"}</div>
            <div style={{ fontFamily: "Georgia, serif", fontSize: 44, color: text, margin: "4px 0" }}>{score}</div>
            <div style={{ fontSize: 12.5, color: sub }}>{miss ? `Ошибок: ${miss}, каждая вернулась в круг` : "без единой ошибки"}{best ? ` · рекорд ${Math.max(best, score)}` : ""}</div>
            <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
              <button className="sa-btn" data-lens-btn="soft" onClick={onExit} style={{ ...T.doneBtn, flex: 1, background: "transparent", border: `1px solid ${gold}88`, color: text }}>Хватит</button>
              <button className="sa-btn sa-btn-pulse" data-lens-btn="main" onClick={start} style={{ ...T.doneBtn, flex: 1.4, background: gold }}>Ещё 30 секунд ›</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

