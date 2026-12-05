import { pcolor, pcss } from "../lib/palette.js";   // v236 (Доп. 562): цвета в палитре сотрудника (lib/palette.js)
import React, { useRef, useState, useEffect } from "react";
import { NAV_ICONS } from "./icons";
import { GOLD } from "./tokens";
import { vibrate, onActivate } from "../lib/utils";

// Дополнение 136: нижняя навигация вынесена из App.jsx (чистый перенос, логика не менялась).
// ── НИЖНЯЯ НАВИГАЦИЯ: «ЖИДКОЕ СТЕКЛО» ───────────────────────────────
// Плавающий пилл + прозрачная стеклянная «линза» в размер бара.
// Линзу можно тянуть пальцем — она следует за пальцем и с пружиной
// прилипает к ближайшей вкладке. При нажатии вкладка под линзой плавно
// увеличивается (без слоя-копии — ничего не двоится).
// v64 (Доп. 377): кнопка Наставника (AI) — в панели. Владелец: «AI как-то не вписывается в новый дизайн… может в навбар?».
//   aiMode "center" — круглая стеклянная кнопка посередине панели, между «Сменой» и «Командой» (вкладки — по две по бокам);
//   aiMode "side"   — отдельная круглая кнопка справа от панели, тем же стеклом (как в новом iOS: поиск рядом с вкладками).
// v91 (Доп. 404): чат смены — круг рядом с панелью, как её продолжение, а не значок в верхней строке. Владелец: «давай
//   сделаем иконку чата более заметной. Не вверху. А то выходит из поля зрения». Выбрал по кадрам из двух мест (второе —
//   круг над панелью справа): «Рядом с меню». chat — { n, label, onOpen }: число непрочитанных и подпись на круге.
export function LiquidTabBar({ tabs, activeId, onTab, a11y, onAi = null, aiMode = "center", chat = null }) {
  const n0 = tabs.length;
  const aiIn = !!onAi && aiMode === "center";
  const aiSide = !!onAi && aiMode === "side";
  const row = aiSide || !!chat;   // панель и круги справа от неё — в строку
  const AI_AT = Math.floor(n0 / 2);                       // ячейка кнопки AI среди видимых ячеек
  const n = aiIn ? n0 + 1 : n0;                           // ячеек на панели
  const visOf = (ti) => (aiIn && ti >= AI_AT ? ti + 1 : ti);        // вкладка → ячейка
  const tabOf = (vi) => (!aiIn ? vi : vi === AI_AT ? -1 : vi > AI_AT ? vi - 1 : vi);   // ячейка → вкладка (-1 — AI)
  const activeIdx = tabs.findIndex(t => t.id === activeId);
  const lastIdxRef = useRef(activeIdx >= 0 ? activeIdx : 0);
  if (activeIdx >= 0) lastIdxRef.current = activeIdx;
  const restIdx = activeIdx >= 0 ? activeIdx : lastIdxRef.current;
  // кольцо-«пульс» у Наставника, пока его ни разу не открывали — как было у плавающей кнопки и в меню слева
  // (тот же ключ sa_ai_fab: кто уже нажимал прежнюю кнопку, пульса не увидит)
  const [aiNew, setAiNew] = useState(() => { try { return localStorage.getItem("sa_ai_fab") !== "1"; } catch (e) { return false; } });
  const ai = () => {
    try { localStorage.setItem("sa_ai_fab", "1"); } catch (e) {}
    setAiNew(false); vibrate("light"); onAi();
  };

  const barRef = useRef(null);
  const [barW, setBarW] = useState(0);
  useEffect(() => {
    const m = () => { if (barRef.current) setBarW(barRef.current.clientWidth); };
    m();
    window.addEventListener("resize", m);
    // v51 (Доп. 364): после поворота телефона панель появлялась, пока экран ещё был горизонтальным, и
    // запоминала его ширину — линза становилась в две вкладки, а на «Я» уезжала за край (запись владельца).
    // Панель перемеряет себя сама, как только меняется её ширина, и ещё раз, когда поворот закончится.
    let ro = null;
    try { if (typeof ResizeObserver === "function" && barRef.current) { ro = new ResizeObserver(m); ro.observe(barRef.current); } } catch (e) {}
    const t1 = setTimeout(m, 300), t2 = setTimeout(m, 900);
    return () => { window.removeEventListener("resize", m); if (ro) ro.disconnect(); clearTimeout(t1); clearTimeout(t2); };
  }, []);

  const [dragX, setDragX] = useState(null); // x центра линзы, пока её тянут пальцем
  const [pressed, setPressed] = useState(false); // палец на баре
  const drag = useRef(null);

  const BAR_H = 58;
  const cellW = barW > 0 ? barW / n : 0;
  const lensW = cellW ? Math.max(44, cellW - 6) : 0; // компактнее ячейки
  const tight = cellW > 0 && cellW < 52;   // v91: узкий экран (320 px) и круг чата рядом — подпись на 1 px мельче, без разрядки
  const rawC = dragX !== null ? dragX : (visOf(restIdx) + 0.5) * cellW;
  const cx = cellW ? Math.max(lensW / 2 + 4, Math.min(barW - lensW / 2 - 4, rawC)) : 0;
  const litVis = dragX !== null
    ? Math.max(0, Math.min(n - 1, Math.floor(dragX / cellW)))
    : (activeIdx >= 0 ? visOf(activeIdx) : -1); // -1 — ничего не подсвечено (экран вне вкладок)
  const litIdx = litVis >= 0 ? tabOf(litVis) : -1;
  const lensVisible = cellW > 0 && (dragX !== null || activeIdx >= 0) && !(aiIn && dragX !== null && litVis === AI_AT);

  const accent = a11y ? pcolor("#6B4E1A") : GOLD;
  const dim = a11y ? pcolor("#5C3D10") : pcolor("#A6926C");   // v59 (Доп. 372): неактивная вкладка читаема — контраст 6,2:1 (было #7A654C — 3,4:1)
  const spring = "cubic-bezier(0.3,1.3,0.45,1)";

  const evX = (e) => {
    const r = barRef.current ? barRef.current.getBoundingClientRect() : { left: 0 };
    return (e.clientX != null ? e.clientX : 0) - r.left;
  };
  const onDown = (e) => {
    if (barRef.current && barRef.current.clientWidth !== barW) setBarW(barRef.current.clientWidth);   // v51
    if (!cellW) return;
    setPressed(true);
    drag.current = { x0: evX(e), moved: false, last: null };
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) {}
  };
  const onMove = (e) => {
    if (!drag.current) return;
    const x = evX(e);
    if (!drag.current.moved && Math.abs(x - drag.current.x0) < 6) return;
    drag.current.moved = true;
    setDragX(x);
    const hi = Math.max(0, Math.min(n - 1, Math.floor(x / cellW)));
    if (drag.current.last !== null && drag.current.last !== hi) vibrate("light");
    drag.current.last = hi;
  };
  const onUp = (e) => {
    if (!drag.current) return;
    const x = evX(e);
    drag.current = null;
    setDragX(null);
    setPressed(false);
    const vi = Math.max(0, Math.min(n - 1, Math.floor(x / cellW)));
    const ti = tabOf(vi);
    if (ti === -1) { ai(); return; }
    if (tabs[ti]) onTab(tabs[ti].id);
  };
  const onCancel = () => { drag.current = null; setDragX(null); setPressed(false); };

  return (
    // id нужен подсказке: навбар живёт здесь, а объясняет его экран «Учусь».
    // Передавать ссылку через три компонента ради одной подсветки — дороже,
    // чем найти элемент по имени.
    <div id="sa-tabbar" style={{ position:"fixed", left:10, right:10, zIndex:200,
      bottom:"calc(max(env(safe-area-inset-bottom, 0px), 8px) + 8px)", ...(row ? { display:"flex", alignItems:"center", gap:8 } : null) }}>
      {/* Разрешаем горизонтальный жест на баре: обходим глобальные touch-action и JS-блокировку свайпов */}
      <style>{`.sa-lensbar.sa-hscroll, .sa-lensbar.sa-hscroll * { touch-action: none !important; }`}</style>
      {/* Плавающий пилл */}
      <div ref={barRef} className="sa-lensbar sa-hscroll"
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onCancel}
        style={{ position:"relative", height:BAR_H, borderRadius:999, display:"flex", alignItems:"stretch", ...(row ? { flex:1, minWidth:0 } : null),
          background: a11y ? "rgba(255,252,244,0.22)" : "rgba(255,250,238,0.05)",
          backdropFilter: "blur(16px)", WebkitBackdropFilter: "blur(16px)",
          border: a11y ? pcss("1px solid rgba(139,106,48,0.32)") : "1px solid rgba(255,255,255,0.13)",
          boxShadow: a11y
            ? pcss("inset 0 0 22px rgba(255,255,255,0.5), inset 0 1px 0 rgba(255,255,255,0.85), 0 6px 20px rgba(120,90,30,0.14)")
            : "inset 0 0 24px rgba(255,248,230,0.06), inset 0 1px 0 rgba(255,255,255,0.12), 0 10px 30px rgba(0,0,0,0.55)",

          userSelect:"none", WebkitUserSelect:"none" }}>
        {Array.from({ length: n }, (_, vi) => {
          const i = tabOf(vi);
          if (i === -1) return (
            // кнопка Наставника посередине панели: круглое стекло, как прежняя плавающая кнопка, — не вкладка
            <div key="ai" data-tab-ai="" role="button" tabIndex={0} aria-label="AI-наставник"
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); ai(); } }}
              style={{ flex:1, minWidth:0, height:"100%", display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer", outline:"none", position:"relative", zIndex:3 }}>
              <AiDisc a11y={a11y} size={46} pulse={aiNew} />
            </div>
          );
          const tab = tabs[i];
          const lit = i === litIdx;
          return (
            <div key={tab.id} role="button" tabIndex={0} aria-label={tab.label}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onTab(tab.id); } }}
              style={{ flex:1, minWidth:0, height:"100%", display:"flex", alignItems:"center",
                justifyContent:"center", cursor:"pointer", outline:"none" }}>
              {/* при нажатии вкладка под линзой плавно растёт */}
              <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:2, maxWidth:"100%",
                transform: (pressed && lit) ? "scale(1.16)" : "scale(1)",
                transition:`transform 0.3s ${spring}` }}>
                <div style={{ height:24, display:"flex", alignItems:"center", justifyContent:"center",
                  opacity: lit ? 1 : 0.8, transition:"opacity 0.25s ease" }}>
                  {NAV_ICONS[tab.icon](lit ? accent : dim)}
                </div>
                {/* v58 (Доп. 371): подписи вкладок 11 px (были 9 — мельче всего на экране); v59: без прозрачности — иначе контраст падал до 2,3:1 */}
                <div style={{ fontSize: tight ? 10 : 11, fontFamily:"Georgia, serif", letterSpacing: tight ? 0 : 0.3, fontWeight:"bold",
                  whiteSpace:"nowrap", overflow:"hidden", maxWidth:"100%", textOverflow:"ellipsis",
                  color: lit ? accent : dim, opacity: 1,
                  transition:"color 0.25s ease, opacity 0.25s ease" }}>{tab.label}</div>
              </div>
            </div>
          );
        })}
        {/* Прозрачная линза в размер бара — те же стили, что в сегментах */}
        {lensVisible && (
          <div aria-hidden style={{
            position:"absolute", top:5, left: cx - lensW/2, width: lensW, height:BAR_H - 10,
            zIndex:2, pointerEvents:"none",
            transition: dragX !== null ? "none" : `left 0.5s ${spring}`,
          }}>
            <div data-bar-lens="" style={{
              position:"relative", width:"100%", height:"100%", borderRadius:999, overflow:"hidden",
              transform: pressed ? "scale(1.04)" : "scale(1)",
              transition:"transform 0.25s ease",
              background: a11y
                ? pcss("linear-gradient(180deg, rgba(139,106,48,0.15), rgba(139,106,48,0.07))")
                : pcss("linear-gradient(180deg, rgba(200,169,110,0.14), rgba(200,169,110,0.08))"),
              // Капелька в стиле кнопки AI: золотое кольцо + изморозь + блик
              boxShadow: a11y
                ? pcss("inset 0 0 0 1px rgba(139,106,48,0.5), inset 0 0 18px rgba(255,255,255,0.45), inset 0 1.5px 0 rgba(255,255,255,0.9), 0 3px 10px rgba(70,50,15,0.15)")
                : pcss("inset 0 0 0 1px rgba(214,178,102,0.40), inset 0 0 18px rgba(255,230,170,0.10), inset 0 1.5px 0 rgba(255,255,255,0.18), 0 3px 10px rgba(0,0,0,0.25)"),
            }}>
              {/* хроматическая (радужная) кромка */}
              <div style={{
                position:"absolute", inset:0, borderRadius:999, padding:1.5, opacity: a11y ? 0.4 : 0.3,
                background:pcss("conic-gradient(from 210deg, rgba(214,178,102,0.6), rgba(255,230,170,0.35), rgba(214,178,102,0.6), rgba(255,230,170,0.35), rgba(214,178,102,0.6))"),
                WebkitMask:"linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
                WebkitMaskComposite:"xor", maskComposite:"exclude",
                filter:"blur(0.6px)",
              }} />
              {/* тонкая световая кромка сверху */}
              <div style={{ position:"absolute", top:1, left:"12%", right:"12%", height:1.5, borderRadius:999,
                background:`linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,${a11y ? 0.4 : 0.18}), rgba(255,255,255,0))` }} />
            </div>
          </div>
        )}
      </div>
      {aiSide ? (
        <div data-tab-ai="" role="button" tabIndex={0} aria-label="AI-наставник" onClick={ai}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); ai(); } }}
          style={{ flexShrink:0, cursor:"pointer", outline:"none" }}>
          <AiDisc a11y={a11y} size={BAR_H} glass pulse={aiNew} />
        </div>
      ) : null}
      {chat ? (
        <button type="button" className="sa-btn" data-chat-dock="bar" onClick={chat.onOpen}
          aria-label={"Чат смены" + (chat.n ? ": непрочитанных " + chat.n : "")}
          style={{ border:"none", background:"transparent", padding:0, margin:0, cursor:"pointer", flexShrink:0, borderRadius:"50%", WebkitTapHighlightColor:"transparent" }}>
          <ChatDisc a11y={a11y} size={BAR_H} label={chat.label} />
        </button>
      ) : null}
    </div>
  );
}

// v91 (Доп. 404): круг чата смены — то же стекло, что у Наставника: золотая кромка, изморозь, два облачка;
// число непрочитанных — золотой ярлык на кромке
const CHAT_ICON = (<>
  <path d="M14.6 8.4V6.3a1.6 1.6 0 0 0-1.6-1.6H4.7a1.6 1.6 0 0 0-1.6 1.6v5.4a1.6 1.6 0 0 0 1.6 1.6h.9v2.4l2.4-2" />
  <path d="M8.7 10.6A1.6 1.6 0 0 1 10.3 9h8.4a1.6 1.6 0 0 1 1.6 1.6v5a1.6 1.6 0 0 1-1.6 1.6h-.9v2.5l-3.1-2.5h-4.4a1.6 1.6 0 0 1-1.6-1.6z" />
</>);
export function ChatDisc({ a11y, size = 54, label = "", glass = true }) {
  const gold = a11y ? pcolor("#7A5D2A") : pcolor("#C8A96E");
  return (
    <span data-chat-disc="" style={{ position:"relative", width:size, height:size, borderRadius:"50%", display:"grid", placeItems:"center", flexShrink:0,
      background: a11y ? pcolor("rgba(139,106,48,0.12)") : pcolor("rgba(200,169,110,0.12)"),
      ...(glass ? { backdropFilter:"blur(16px)", WebkitBackdropFilter:"blur(16px)" } : null),
      boxShadow: `inset 0 0 0 1px ${a11y ? pcolor("rgba(139,106,48,0.5)") : pcolor("rgba(214,178,102,0.45)")}, inset 0 0 18px ${a11y ? "rgba(255,255,255,0.45)" : pcolor("rgba(255,230,170,0.12)")}, inset 0 1.5px 0 ${a11y ? "rgba(255,255,255,0.9)" : "rgba(255,255,255,0.18)"}${glass ? `, 0 10px 30px rgba(0,0,0,${a11y ? 0.16 : 0.55})` : ""}` }}>
      <svg width={Math.round(size * 0.46)} height={Math.round(size * 0.46)} viewBox="0 0 24 24" fill="none" stroke={gold} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{CHAT_ICON}</svg>
      {label ? <span data-chat-dock-n={label} aria-hidden="true" style={{ position:"absolute", top:-3, right:-4, boxSizing:"border-box", minWidth:20, height:20, padding:"0 5px", borderRadius:10,
        display:"inline-flex", alignItems:"center", justifyContent:"center", fontFamily:"system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif", fontSize:11, fontWeight:700, lineHeight:1,
        color:"#1A1008", background:pcss("linear-gradient(180deg, #E4C88C, #C8A96E)"), fontVariantNumeric:"tabular-nums",
        boxShadow: a11y ? "0 0 0 2px #F3EBDA" : pcss("0 0 0 2px #16110A, 0 0 12px rgba(228,200,140,0.45)") }}>{label}</span> : null}
    </span>
  );
}

// Круглая кнопка Наставника — то же стекло, что у прежней плавающей кнопки AI (App.jsx AiFab): золотая кромка,
// изморозь изнутри, значок «AI» в облачке. glass — своя подложка с размытием (кнопка стоит отдельно от панели);
// pulse — золотое кольцо, пока Наставника ни разу не открывали.
export function AiDisc({ a11y, size = 46, glass = false, pulse = false }) {
  const gold = a11y ? pcolor("#7A5D2A") : pcolor("#C8A96E");
  return (
    <span data-ai-disc="" style={{ position:"relative", width:size, height:size, borderRadius:"50%", display:"grid", placeItems:"center", flexShrink:0,
      background: a11y ? pcolor("rgba(139,106,48,0.12)") : pcolor("rgba(200,169,110,0.12)"),
      ...(glass ? { backdropFilter:"blur(16px)", WebkitBackdropFilter:"blur(16px)" } : null),
      boxShadow: `inset 0 0 0 1px ${a11y ? pcolor("rgba(139,106,48,0.5)") : pcolor("rgba(214,178,102,0.45)")}, inset 0 0 18px ${a11y ? "rgba(255,255,255,0.45)" : pcolor("rgba(255,230,170,0.12)")}, inset 0 1.5px 0 ${a11y ? "rgba(255,255,255,0.9)" : "rgba(255,255,255,0.18)"}${glass ? `, 0 10px 30px rgba(0,0,0,${a11y ? 0.16 : 0.55})` : ""}` }}>
      {pulse ? <span className="sa-pulse" data-ai-pulse="" style={{ position:"absolute", inset:-4, borderRadius:"50%", border:`1.5px solid ${gold}`, pointerEvents:"none" }} /> : null}
      <svg width={Math.round(size * 0.48)} height={Math.round(size * 0.48)} viewBox="0 0 24 24" fill="none" stroke={gold} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 11.5a8 8 0 0 1-8 8H6l-3 2.5v-10a8 8 0 0 1 8-8h2a8 8 0 0 1 8 7.5z"/>
        <text x="12" y="14.2" textAnchor="middle" fontSize="7.5" fontWeight="bold" fontFamily="Georgia, serif" letterSpacing="0.3" fill={gold} stroke="none">AI</text>
      </svg>
    </span>
  );
}

// ── v50 (Доп. 363): МЕНЮ СЛЕВА — горизонталь и компьютер ─────────────────
// Телефон лёжа: нижняя панель съедала четверть высоты экрана. Шире 600 px те же
// четыре вкладки встают столбиком в стеклянную пилюлю слева (по центру высоты,
// с учётом выреза экрана), с той же золотой линзой. Внизу пилюли — круглая
// кнопка Наставника (AI): в портрете она плавает над панелью, здесь — в меню,
// чтобы не закрывать содержимое. id тот же, что у панели, — на него смотрит
// подсказка главного экрана.
// v95: размер круглых кнопок в меню слева (Наставник и чат) — один на двоих
export const RAIL_DISC = (compact) => (compact ? 44 : 50);
export function NavRail({ tabs, activeId, onTab, a11y, onAi, compact, chat = null }) {
  const activeIdx = tabs.findIndex(t => t.id === activeId);
  const lastIdxRef = useRef(activeIdx >= 0 ? activeIdx : 0);
  if (activeIdx >= 0) lastIdxRef.current = activeIdx;
  const restIdx = activeIdx >= 0 ? activeIdx : lastIdxRef.current;
  const [aiNew, setAiNew] = useState(() => { try { return localStorage.getItem("sa_ai_fab") !== "1"; } catch (e) { return false; } });
  const ITEM = compact ? 54 : 62, PAD = 5, W = 68;
  const accent = a11y ? pcolor("#6B4E1A") : GOLD;
  const dim = a11y ? pcolor("#5C3D10") : pcolor("#A6926C");   // v59 (Доп. 372): неактивная вкладка читаема — контраст 6,2:1 (было #7A654C — 3,4:1)
  const gold = a11y ? pcolor("#7A5D2A") : pcolor("#C8A96E");
  const spring = "cubic-bezier(0.3,1.3,0.45,1)";
  const ai = () => {
    try { localStorage.setItem("sa_ai_fab", "1"); } catch (e) {}
    setAiNew(false); vibrate("light"); onAi();
  };
  return (
    // v51: слева — с учётом выреза из Telegram (--sa-sl ставит App): лёжа меню уходило под Dynamic Island
    // v69 (Доп. 382): в полноэкранном Telegram — по центру места под его кнопками (--sa-st)
    <nav id="sa-tabbar" data-nav-rail="" aria-label="Разделы" style={{ position:"fixed", zIndex:200, top:"calc(50% + var(--sa-st, 0px) / 2)", width:W,
      left:"calc(12px + var(--sa-sl, env(safe-area-inset-left, 0px)))", transform:"translateY(-50%)" }}>
      {/* совсем низкий экран (клавиатура лёжа) — пилюля не выше экрана, вкладки листаются */}
      <div className="sa-railpill" style={{ position:"relative", padding:PAD, borderRadius:W / 2, display:"flex", flexDirection:"column", alignItems:"stretch",
        maxHeight:"calc(100vh - 16px - var(--sa-st, 0px))", overflowY:"auto", scrollbarWidth:"none",
        background: a11y ? "rgba(255,252,244,0.22)" : "rgba(255,250,238,0.05)",
        backdropFilter: "blur(16px)", WebkitBackdropFilter: "blur(16px)",
        border: a11y ? pcss("1px solid rgba(139,106,48,0.32)") : "1px solid rgba(255,255,255,0.13)",
        boxShadow: a11y
          ? pcss("inset 0 0 22px rgba(255,255,255,0.5), inset 0 1px 0 rgba(255,255,255,0.85), 0 6px 20px rgba(120,90,30,0.14)")
          : "inset 0 0 24px rgba(255,248,230,0.06), inset 0 1px 0 rgba(255,255,255,0.12), 0 10px 30px rgba(0,0,0,0.55)",
        userSelect:"none", WebkitUserSelect:"none" }}>
        {/* Линза — та же «капелька», что в нижней панели, только едет по вертикали */}
        {activeIdx >= 0 ? (
          <div aria-hidden data-rail-lens={restIdx} style={{ position:"absolute", left:PAD + 2, right:PAD + 2, top:PAD + restIdx * ITEM + 3, height:ITEM - 6,
            zIndex:1, pointerEvents:"none", borderRadius:24, overflow:"hidden", transition:`top 0.5s ${spring}`,
            background: a11y
              ? pcss("linear-gradient(180deg, rgba(139,106,48,0.15), rgba(139,106,48,0.07))")
              : pcss("linear-gradient(180deg, rgba(200,169,110,0.14), rgba(200,169,110,0.08))"),
            boxShadow: a11y
              ? pcss("inset 0 0 0 1px rgba(139,106,48,0.5), inset 0 0 18px rgba(255,255,255,0.45), inset 0 1.5px 0 rgba(255,255,255,0.9), 0 3px 10px rgba(70,50,15,0.15)")
              : pcss("inset 0 0 0 1px rgba(214,178,102,0.40), inset 0 0 18px rgba(255,230,170,0.10), inset 0 1.5px 0 rgba(255,255,255,0.18), 0 3px 10px rgba(0,0,0,0.25)") }}>
            <div style={{ position:"absolute", top:1, left:"14%", right:"14%", height:1.5, borderRadius:999,
              background:`linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,${a11y ? 0.4 : 0.18}), rgba(255,255,255,0))` }} />
          </div>
        ) : null}
        {tabs.map((tab, i) => {
          const lit = i === activeIdx;
          const go = () => { if (!lit) vibrate("light"); onTab(tab.id); };
          return (
            <div key={tab.id} role="button" tabIndex={0} aria-label={tab.label} aria-current={lit ? "page" : undefined}
              data-rail-tab={tab.id} className="sa-railitem" onClick={go}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } }}
              style={{ position:"relative", zIndex:2, height:ITEM, display:"flex", flexDirection:"column", alignItems:"center",
                justifyContent:"center", gap: compact ? 2 : 3, cursor:"pointer", borderRadius:24 }}>
              <div style={{ height:24, display:"flex", alignItems:"center", justifyContent:"center",
                opacity: lit ? 1 : 0.8, transition:"opacity 0.25s ease" }}>
                {NAV_ICONS[tab.icon](lit ? accent : dim)}
              </div>
              <div style={{ fontSize:11, fontFamily:"Georgia, serif", letterSpacing:0.3, fontWeight:"bold", whiteSpace:"nowrap",
                color: lit ? accent : dim, opacity: 1, transition:"color 0.25s ease, opacity 0.25s ease" }}>{tab.label}</div>
            </div>
          );
        })}
        {/* v95 (Доп. 408): Наставник и чат — круги одного размера (владелец: «линзы разного размера»): лёжа на телефоне
            оба 44 px вместо 46 и 42 — высота меню та же, целиком входит в 340 px (iPhone в Telegram); на большом экране — 50 */}
        {onAi ? (<>
          <div aria-hidden style={{ height:1, margin: compact ? "4px 12px" : "6px 12px",
            background: a11y ? pcolor("rgba(139,106,48,0.28)") : pcolor("rgba(214,178,102,0.22)") }} />
          <div role="button" tabIndex={0} aria-label="AI-ассистент" data-rail-ai="" className="sa-railitem sa-pop" onClick={ai} {...onActivate(ai)}
            style={{ position:"relative", zIndex:2, width: RAIL_DISC(compact), height: RAIL_DISC(compact), borderRadius:"50%", margin:"2px auto",
              display:"grid", placeItems:"center", cursor:"pointer",
              background: a11y ? pcolor("rgba(139,106,48,0.10)") : pcolor("rgba(200,169,110,0.10)"),
              boxShadow: `inset 0 0 0 1px ${a11y ? pcolor("rgba(139,106,48,0.5)") : pcolor("rgba(214,178,102,0.40)")}, inset 0 0 16px ${a11y ? "rgba(255,255,255,0.45)" : pcolor("rgba(255,230,170,0.10)")}, inset 0 1.5px 0 ${a11y ? "rgba(255,255,255,0.9)" : "rgba(255,255,255,0.18)"}` }}>
            {aiNew ? <span className="sa-pulse" style={{ position:"absolute", inset:-4, borderRadius:"50%", border:`1.5px solid ${gold}`, pointerEvents:"none" }} /> : null}
            <svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke={gold} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 11.5a8 8 0 0 1-8 8H6l-3 2.5v-10a8 8 0 0 1 8-8h2a8 8 0 0 1 8 7.5z"/>
              <text x="12" y="14.2" textAnchor="middle" fontSize="7.5" fontWeight="bold" fontFamily="Georgia, serif" letterSpacing="0.3" fill={gold} stroke="none">AI</text>
            </svg>
          </div>
        </>) : null}
        {/* v91 (Доп. 404): чат смены — под Наставником, тем же кругом */}
        {chat ? (
          // тот же круг, что у Наставника (RAIL_DISC): лёжа на телефоне меню целиком входит в 340 px высоты (iPhone в Telegram)
          <div role="button" tabIndex={0} aria-label={"Чат смены" + (chat.n ? ": непрочитанных " + chat.n : "")} data-chat-dock="rail" className="sa-railitem" onClick={chat.onOpen} {...onActivate(chat.onOpen)}
            style={{ position:"relative", zIndex:2, borderRadius:"50%", margin: compact ? "2px auto 0" : "6px auto 2px", cursor:"pointer" }}>
            <ChatDisc a11y={a11y} size={RAIL_DISC(compact)} label={chat.label} glass={false} />
          </div>
        ) : null}
      </div>
    </nav>
  );
}
