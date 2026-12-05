// ui/screens-gamification.jsx
// Ачивки, рейтинг, задания, статистика, профиль игрока.
// Вынесено из ui/screens.jsx БЕЗ изменения кода (barrel-разбиение);
// публичный API остался в ui/screens.jsx — App.jsx не менялся.

import { tsize } from "../lib/textsize.js";   // v237 (Доп. 563): размер текста — отдельно от темы (lib/textsize.js)
import { pcolor, pcss } from "../lib/palette.js";   // v236 (Доп. 562): цвета в палитре сотрудника (lib/palette.js)
import { inkOf } from "../lib/tracks";
import { pluralGen } from "../lib/ru-num";   // v165 (Доп. 490): слово при числе
import { isServiceGod } from "../lib/service-god";   // v166 (Доп. 491)
import { quizTitles, scoreDate } from "../lib/team-feed";   // v165: название теста и дата результата в карточке сотрудника
import { dayLabel } from "../lib/dates";
import { POSITION_LABEL, POS_LABELS } from "../data/positions";
import { ROLE_LABEL, ROLE_COLOR } from "../data/roles";
import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { KEYS, BADGES, teamRecords, badgesFor, loadLocal } from "../lib/achievements";
import React from "react";
import { isNetwork } from "../lib/org-model";   // v199 (Доп. 524): рейтинг сотрудника — своё заведение
import { hintsFor } from "../data/hints";
import { createPortal } from "react-dom";
import { glass, Avatar, tones } from "./analytics-kit";
import { rpc, saToken, rpcSync, flushQueue, rpcMissing } from "../lib/supabase";
import { MODULES, programOf, programAll } from "../data/modules";
import { MODULES_INDEX } from "../data/modules-index";
import { useAllModules } from "../lib/use-content";   // v79 (Доп. 392): счёт по всем ролям — экран сам догружает их программу
import { ROLES } from "../data/roles";
import { GLOSSARY } from "../data/glossary";
import { SkelCards, SkelLines } from "./skeleton";   // v55 (Доп. 368): силуэты вместо «Загрузка…»
import { sfx } from "../lib/sfx";   // v57 (Доп. 370): звуки
import { DIALOGUES_DATA, MOOD_EMOJI_D, MOOD_COLORS_D, loadDialogues } from "../data/dialogues-lazy";
import { LOGO_SRC, LOGO_SRC_DARK } from "../assets/logo";
import { normSurname, shuffleArray, dedupeBestScores, pickRandom, shuffleSituationOptions, vibrate, onActivate, shuffleQuizOptions, encodeStartParam, decodeStartParam } from "../lib/utils";
import { SEARCH_ATTRS } from "../lib/search-field";   // v173 (Доп. 498): строка поиска без автозамены, клавиша «Найти»
import { MM, Mm, ROLE_SVG, UI_SVG, POS_SVG, MOD_SVG, MARKER_RE, GAME_SVG, NAV_ICONS } from "./icons";
import { S, A, ACCENT_SERIF } from "./styles";
import { referenceDailyTask } from "./reference-daily";
import { bookStats, countNewDishes } from "../data/reviews";
import { countUnreadPages } from "./guestbook-lite";
import { Confetti, TimerBar, SayAloud, LiquidSegment, useHintOnce, HintBubble } from "./widgets";
import { crownIcon, flameIcon, trophyIcon, faceIcon } from "./icons-extra";
import { Sign } from "./signs";   // v75 (Доп. 388): свои значки вместо эмодзи и ✦
import { StreakCard, MoodCheckCard, TeamMoodCard, moodPalette } from "./mood-cards";
import { BROWN, BROWN_GOLD, CREAM, GOLD, GOLD_SOFT, GREEN, GREEN_DARK, INK, MUTED_2, RED, RED_DARK, goldText, labelStyle } from "./tokens";
// v73 (Доп. 386): подписи разделов и бейджи — курсивом, обычными буквами (labelStyle); моноширинный — только цифрам
import { masterRolesOf, masterTitle } from "../lib/mastery";
import { weekThanks, weekStars } from "../lib/team-warm";   // v108 (Доп. 421): «спасибо» коллег в «Сотруднике недели»
import { useWide, useColumn } from "./viewport";   // v52 (Доп. 365): рейтинг шире, сотрудники — в две колонки
import { FaceImg, CrownFace, RankFace, FaceZoomHint, useStaffPhotos } from "./staff-photo";
import { staffPhotoOf } from "../lib/staff-photo";   // v160 (Доп. 485): фото в «Сотруднике недели» и «Моей статистике», по нажатию — крупно
import { bsurf, bglass } from "../lib/backdrop.js";   // v250 (Доп. 576): плотный тёплый фон — под графит и чёрный; стекло вида
// v230 (Доп. 556): значки золотом — по теме: #C8A96E в «Для чтения» на светлом бледный (контраст 1,8–1,9, обход тем)
const goldOf = (T) => (T && T.a11y ? pcolor("#7A5D2A") : GOLD);

// v40: знак «Мастер роли» у имени — в рейтинге и в лиге недели (ui/league.jsx). v75: медаль на ленте вместо ✦.
// roles — из masterRolesOf(mastersIndex(строки mastery_list), имя, фамилия); нет ролей — ничего.
export function MasterMark({ roles, a11y = false, size = 14 }) {
  if (!roles || !roles.length) return null;
  const t = masterTitle(roles);
  return (
    <span data-master-mark="" role="img" title={t} aria-label={t}
      style={{ display:"inline-flex", alignItems:"center", flexShrink:0, color: goldText(!!a11y), lineHeight:1 }}><Sign n="master" s={size} sw={1.9} /></span>
  );
}

export function AchievementPopup({ ach, a11y, onClose }) {
  const [visible, setVisible] = React.useState(false);
  const [leaving, setLeaving] = React.useState(false);

  React.useEffect(() => {
    setTimeout(() => setVisible(true), 20);
    sfx("done");   // v57 (Доп. 370): тихий колокольчик (выключатель — «Аккаунт» → «Настройки»)
    const t = setTimeout(() => handleClose(), 4000);
    return () => clearTimeout(t);
  }, []);

  const handleClose = () => {
    setLeaving(true);
    setTimeout(() => onClose(), 380);
  };

  const color = ach.color || GOLD;
  const popupBg = a11y ? "rgba(220,200,165,0.55)" : "rgba(20,14,6,0.45)";
  const labelColor = a11y ? pcolor("rgba(120,85,30,0.55)") : pcolor("rgba(200,160,80,0.6)");
  const titleColor = a11y ? BROWN_GOLD : color;

  return (
    <div onClick={handleClose} {...onActivate(handleClose)}
      style={{ position:"fixed", inset:0, background:"transparent", zIndex:999, display:"flex", alignItems:"flex-end", justifyContent:"center", padding:"0 16px 50px" }}>
      <div onClick={e => e.stopPropagation()}
        style={{
          background: popupBg,
          backdropFilter:"blur(6px)", WebkitBackdropFilter:"blur(6px)",
          border:`1px solid ${color}55`, borderTop:`1px solid ${color}77`,
          borderRadius:22, padding:"24px 22px 20px",
          maxWidth:440, width:"100%",
          boxShadow:pcss`0 8px 32px rgba(0,0,0,0.4), 0 2px 0 rgba(200,160,60,0.15) inset`,
          transform: leaving ? "translateY(120%) scale(0.95)" : visible ? "translateY(0) scale(1)" : "translateY(120%) scale(0.95)",
          opacity: leaving ? 0 : visible ? 1 : 0,
          transition: leaving
            ? "transform 0.45s cubic-bezier(0.4,0,1,1), opacity 0.35s ease"
            : "transform 0.65s cubic-bezier(0.16,1,0.3,1), opacity 0.5s ease",
        }}>
        <div style={{ display:"flex", alignItems:"center", gap:12, marginBottom:16 }}>
          <div style={{
            width:64, height:64, borderRadius:18, flexShrink:0,
            background:`linear-gradient(145deg, ${color}30, ${color}10)`,
            border:`1px solid ${color}45`, borderTop:`1px solid ${color}66`,
            display:"flex", alignItems:"center", justifyContent:"center", fontSize:30,
            boxShadow:`0 0 24px ${color}40, inset 0 1px 0 rgba(255,255,255,0.1)`,
            animation:"achIconPulse 2s ease-in-out infinite",
          }}>{UI_SVG[ach.icon] ? UI_SVG[ach.icon](color, 34) : ach.icon}</div>
          <div>
            <div style={{ ...labelStyle(13.5), color:labelColor, marginBottom:4 }}>Новая ачивка</div>
            <div style={{ color:titleColor, fontSize:21, fontWeight:"bold", fontFamily:ACCENT_SERIF }}>{ach.label}</div>
          </div>
        </div>
        <div onClick={handleClose} {...onActivate(handleClose)}
          style={{ textAlign:"center", color, fontSize:12.5, opacity:0.6, cursor:"pointer", fontFamily:"Georgia, serif" }}>
          Закрыть ✕
        </div>
      </div>
    </div>
  );
}

export function RoleCompleteScreen({ role, nextRole, T, onNext, onExam }) {
  const [showConfetti, setShowConfetti] = React.useState(true);
  const [phase, setPhase] = React.useState(0); // 0=celebrate, 1=next unlock

  React.useEffect(() => {
    const t1 = setTimeout(() => setPhase(1), 2000);
    const t2 = setTimeout(() => setShowConfetti(false), 4000);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);

  const isLast = !nextRole;
  const achivements = {
    seasonal: { title:"Новичок пройден", badge:"Стажёр сервиса", desc:"Ты освоил базовые стандарты и готов к реальным сменам.", color:"#7C9E87" },
    core:     { title:"Ядро пройдено", badge:"Опора команды", desc:"Ты стал частью постоянной команды. Новички будут учиться по твоему примеру.", color:GOLD },
    manager:  { title:"Менеджер пройден", badge:"Лидер зала", desc:"Ты прошёл управление командой, разбор конфликтов и финансы смены.", color:"#8B7BAB" },
    service_manager: { title:"Сервис-менеджер пройден", badge:"Архитектор сервиса", desc:"Весь путь пройден. Теперь ты строишь культуру сервиса для других.", color:"#7B8FAB" },
    bar: { title:"Бар пройден", badge:"Мастер стойки", desc:"Станция, техника, продукт и гость за стойкой теперь твои. Бар держится на таких людях.", color:GOLD },
    spg: { title:"Хостес пройдена", badge:"Лицо ресторана", desc:"Ты — первое и последнее впечатление гостя. Встреча, поток и атмосфера у входа теперь твоя стихия.", color:"#C8917A" },
  };
  const ach = achivements[role?.id] || achivements.seasonal;

  return (
    <div style={{ ...T.screen, background:bsurf("#0A0806"), display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:"24px", overflowY:"auto" }} className="sa-screen">
      {showConfetti && <Confetti />}

      {/* Главная анимация — медаль */}
      <div className="sa-pop" style={{ textAlign:"center", marginBottom:24 }}>
        <div style={{ marginBottom:10, filter:pcss("drop-shadow(0 0 30px rgba(212,168,90,0.6))"), lineHeight:1, display:"flex", justifyContent:"center" }}>
          {ROLE_SVG[role?.id] ? ROLE_SVG[role.id](ach.color, 72) : ach.icon}
        </div>
        <div style={{ ...labelStyle(13.5), color:pcolor("#C8A96E"), marginBottom:12 }}>
          Достижение разблокировано
        </div>
        <div style={{ display:"inline-block", background:pcss("linear-gradient(135deg, rgba(212,168,90,0.25) 0%, rgba(212,168,90,0.05) 100%)"), border:pcss("1px solid rgba(212,168,90,0.5)"), borderRadius:28, padding:"6px 20px", marginBottom:16 }}>
          <span style={{ color:GOLD_SOFT, fontSize:12.5, fontWeight:"bold", fontFamily:"Georgia, serif" }}>
            {ach.badge}
          </span>
        </div>
        <div style={{ color:CREAM, fontSize:25, fontWeight:"bold", fontFamily:ACCENT_SERIF, marginBottom:8, letterSpacing:0.3 }}>
          {ach.title}
        </div>
        <div style={{ color:"#8A8070", fontSize:14, lineHeight:1.7, maxWidth:300, margin:"0 auto" }}>
          {ach.desc}
        </div>
      </div>

      {/* Звёзды */}
      <div className="sa-fast" style={{ display:"flex", gap:8, marginBottom:24, animationDelay:"0.3s" }}>
        {[1,2,3].map(s => (
          <div key={s} style={{ fontSize:30, filter:pcss`drop-shadow(0 0 8px #C8A96E)`, animationDelay:`${s*0.15}s` }} className="sa-pop"><span style={{ color:pcolor("#E4C88C"), display:"inline-flex" }}><Sign n="star" s={30} /></span></div>
        ))}
      </div>

      {/* Разблокировка следующей роли */}
      {phase >= 1 && !isLast && (
        <div className="sa-pop" style={{ width:"100%", maxWidth:340, marginBottom:24 }}>
          <div style={{ background:"linear-gradient(135deg, rgba(93,187,138,0.12) 0%, rgba(0,0,0,0.2) 100%)", border:"1px solid rgba(93,187,138,0.3)", borderRadius:18, padding:"16px 20px", textAlign:"center" }}>
            <div style={{ ...labelStyle(13.5), color:GREEN, marginBottom:8 }}>Разблокировано</div>
            <div style={{ marginBottom:6, display:"flex", justifyContent:"center" }}>{ROLE_SVG[nextRole.id] ? ROLE_SVG[nextRole.id](nextRole.color, 30) : nextRole.icon}</div>
            <div style={{ color:CREAM, fontSize:16, fontWeight:"bold", fontFamily:"Georgia, serif", marginBottom:4 }}>{nextRole.label}</div>
            <div style={{ color:"#8A8070", fontSize:12.5 }}>{nextRole.desc}</div>
          </div>
        </div>
      )}

      {isLast && phase >= 1 && role?.id !== "spg" && (
        <div className="sa-pop" style={{ width:"100%", maxWidth:340, marginBottom:24 }}>
          <div style={{ background:pcss("linear-gradient(135deg, rgba(212,168,90,0.15) 0%, rgba(0,0,0,0.2) 100%)"), border:pcss("1px solid rgba(212,168,90,0.4)"), borderRadius:18, padding:"16px 20px", textAlign:"center" }}>
            <div style={{ marginBottom:8, display:"flex", justifyContent:"center" }}>{crownIcon(GOLD_SOFT, 32)}</div>
            <div style={{ color:GOLD_SOFT, fontSize:14, fontWeight:"bold", fontFamily:"Georgia, serif", marginBottom:4 }}>Мастер сервиса</div>
            <div style={{ color:"#8A8070", fontSize:12.5, lineHeight:1.6 }}>Весь путь Service Academy пройден. Теперь ты — архитектор сервиса.</div>
          </div>
        </div>
      )}

      {onExam && (
        <button
          onClick={onExam}
          className="sa-btn sa-btn-pulse"
          style={{ width:"100%", maxWidth:340, padding:"16px", borderRadius:18, border:"none", background:pcss("linear-gradient(135deg, #D2A85A 0%, #7A5D2A 100%)"), color:"#1A1008", fontSize:16, fontWeight:"bold", cursor:"pointer", fontFamily:"Georgia, serif", letterSpacing:0.3, marginBottom:12 }}
        >
          <span style={{ display:"inline-flex", alignItems:"center", justifyContent:"center", gap:8 }}><Sign n="gradcap" s={19} sw={1.8} />Сдать экзамен роли</span>
        </button>
      )}
      <button
        onClick={onNext}
        className="sa-btn"
        style={{ width:"100%", maxWidth:340, padding:"16px", borderRadius:18, border:pcss("1px solid rgba(200,160,80,0.4)"), background:pcss("linear-gradient(135deg, rgba(200,160,80,0.2) 0%, rgba(200,160,80,0.08) 100%)"), color:CREAM, fontSize:16, fontWeight:"bold", cursor:"pointer", fontFamily:"Georgia, serif", letterSpacing:0.3 }}
      >
        {isLast ? "К списку ролей →" : `Перейти к «${nextRole?.label}» →`}
      </button>
    </div>
  );
}

export function WeekStar({ weekly, T }) {
  const gold = T && T.a11y ? pcolor("#7A5D2A") : GOLD;   // v230 (Доп. 556): в «Для чтения» — тёмное золото (было #C8A96E, контраст 1,8)
  const wrap = { background:`linear-gradient(150deg, ${gold}1f, ${gold}08)`, border:`1px solid ${gold}55`, borderRadius:14, padding:"14px 16px", marginBottom:12, boxShadow:"0 4px 14px rgba(0,0,0,0.18)" };
  if (!weekly || weekly.length === 0) {
    return (
      <div data-lens-edge="" style={wrap}>
        <div style={{ ...labelStyle(13.5), color:gold, marginBottom:6, display:"flex", alignItems:"center", gap:6 }}>{crownIcon(gold,13)} Сотрудник недели</div>
        <div style={{ color:T.modSub.color, fontSize:12.5, lineHeight:1.5 }}>На этой неделе пока никто не занимался. Пройди урок, и окажешься первым.</div>
      </div>
    );
  }
  const top = weekly[0]; const rest = weekly.slice(1);
  return (
    <div data-lens-edge="" style={wrap}>
      <div style={{ ...labelStyle(13.5), color:gold, marginBottom:10, display:"flex", alignItems:"center", gap:6 }}>{crownIcon(gold,13)} Сотрудник недели</div>
      <div style={{ display:"flex", alignItems:"center", gap:12 }}>
        {/* v160 (Доп. 485): есть фото — оно в медали, корона — маленькой над ним; нет фото — медаль с короной, как была */}
        <div data-lens="avatar" style={{ width:46, height:46, borderRadius:"50%", flexShrink:0, background:pcss`linear-gradient(135deg, ${gold}, #7A5D2A)`, display:"flex", alignItems:"center", justifyContent:"center", position:"relative" }}>{crownIcon("#FBF7EE", 24)}<CrownFace who={{ name: top.name, surname: top.surname, restaurant: top.restaurant }} sub="Сотрудник недели" /></div>
        <div style={{ flex:1, minWidth:0 }}>
          <div style={{ ...T.modTitle, fontSize:16 }}>{top.name} {top.surname}</div>
          <div style={{ color:T.modSub.color, fontSize:12.5 }}>{top.restaurant || ""}</div>
          {top.thx ? <div style={{ color:T.modSub.color, fontSize:12.5 }} data-week-thx={top.thx}>{"Спасибо от коллег: " + top.thx}</div> : null}
        </div>
        <div style={{ textAlign:"right", flexShrink:0 }}>
          <div style={{ color:gold, fontFamily:ACCENT_SERIF, fontSize:21, fontWeight:"bold", lineHeight:1 }}>{top.pts}</div>
          <div style={{ color:T.modSub.color, fontSize:10.5 }}>{kk(top.pts, "очко", "очка", "очков")}</div>
        </div>
      </div>
      {rest.length > 0 && (
        <div style={{ display:"flex", gap:12, marginTop:12, paddingTop:10, borderTop:`1px solid ${gold}22`, flexWrap:"wrap" }}>
          {rest.map((p, i) => (
            <div key={i} style={{ color:T.modSub.color, fontSize:12.5, display:"flex", alignItems:"center" }}>
              {(() => { const mc = i === 0 ? "#AEB4BE" : "#C98B5F"; return (
                <span style={{ marginRight:5, display:"inline-flex" }}>
                  <svg width="12" height="12" viewBox="0 0 24 24">
                    <path d="M8.2 2h3l1.6 5-2.9.8z" fill={mc} opacity="0.5"/>
                    <path d="M15.8 2h-3l-1.6 5 2.9.8z" fill={mc} opacity="0.8"/>
                    <circle cx="12" cy="14.5" r="6" fill="none" stroke={mc} strokeWidth="2"/>
                    <circle cx="12" cy="14.5" r="2.3" fill={mc} opacity="0.55"/>
                  </svg>
                </span>
              ); })()}
              {p.name} {p.surname ? p.surname[0]+"." : ""} <span style={{ color:gold, fontWeight:"bold", marginLeft:4 }}>{p.pts}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// Доп. 311: «Твоё место» — в своём заведении и во всей сети. Карточка и есть переключатель:
// тап по половине показывает этот список ниже. Не в рейтинге — честно: «пройди тест».
export function PlaceCard({ T, tabLabel, rest, restIdx, restN, netIdx, netN, netR, scope, onScope }) {
  const a11y = !!T.a11y;
  const gold = a11y ? pcolor("#6B4E1A") : GOLD;
  const sub = T.modSub.color;
  const half = (id, idx, n, label, note) => {
    const on = scope === id;
    return (
      <button type="button" aria-pressed={on} onClick={() => onScope(id)}
        style={{ flex:1, minWidth:0, textAlign:"left", cursor:"pointer", padding:"10px 12px", borderRadius:12, font:"inherit",
          border:`1px solid ${on ? gold + (a11y ? "AA" : "99") : "transparent"}`,
          background: on ? (a11y ? "rgba(255,255,255,0.55)" : pcolor("rgba(226,186,116,0.10)")) : "transparent", color:T.modTitle.color }}>
        <div style={{ display:"flex", alignItems:"baseline", gap:6 }}>
          <span style={{ fontFamily:ACCENT_SERIF, fontSize:26, fontWeight:"bold", lineHeight:1, color: idx >= 0 ? gold : sub }}>{idx >= 0 ? idx + 1 : "—"}</span>
          {idx >= 0 ? <span style={{ fontSize:11.5, color:sub }}>из {n}</span> : null}
        </div>
        <div style={{ fontSize:12.5, marginTop:4, color:T.modTitle.color, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{label}</div>
        <div style={{ fontSize:11, marginTop:1, color:sub }}>{idx >= 0 ? note : "появишься после теста"}</div>
      </button>
    );
  };
  return (
    <div className="sa-card" style={{ padding:"10px 10px 8px", marginBottom:12, borderRadius:14, border:`1px solid ${GOLD}55`, background: a11y ? "rgba(250,242,222,0.55)" : pcolor("rgba(226,186,116,0.05)") }}>
      <div style={{ ...labelStyle(13.5), color: goldText(a11y), margin:"2px 4px 8px" }}>Твоё место{tabLabel ? " · " + tabLabel.toLowerCase() : ""}</div>
      <div role="group" aria-label="Какой рейтинг показать" style={{ display:"flex", gap:6 }}>
        {half("rest", restIdx, restN, "в заведении", rest)}
        {half("net", netIdx, netN, "во всей сети", netR + " " + (netR % 10 === 1 && netR % 100 !== 11 ? "заведение" : netR % 10 >= 2 && netR % 10 <= 4 && (netR % 100 < 10 || netR % 100 >= 20) ? "заведения" : "заведений"))}
      </div>
    </div>
  );
}

export function LeaderboardScreen({ T, leaderboard: lbAll, scores: scAll, profile, practiceStars = {}, onBack, onLeague, masters = null }) {
  // v199 (Доп. 524): у сотрудника и менеджера рейтинг только своего заведения; вся сеть — у владельца и руководящего
  // состава. С этапом 62 сервер и так присылает только своё, а до него экран не показывает чужие заведения сам
  const ownOnly = !isNetwork(profile) && !!profile?.restaurant;
  const leaderboard = React.useMemo(() => (ownOnly ? (lbAll || []).filter(p => (p.restaurant || "") === profile.restaurant) : (lbAll || [])), [lbAll, ownOnly, profile?.restaurant]);
  const scores = React.useMemo(() => (ownOnly ? (scAll || []).filter(s => (s.restaurant || "") === profile.restaurant) : (scAll || [])), [scAll, ownOnly, profile?.restaurant]);
  const [lbHint, lbHintDone] = useHintOnce("leaderboard");
  const [lbStep, setLBStep] = React.useState(0);
  const lbSteps = hintsFor("leaderboard");
  // Доп. 216: рекорды команды и ачивки — с сервера (achievements_list), свои — с телефона
  const [records, setRecords] = React.useState(null);
  const [recErr, setRecErr] = React.useState(false);
  const [recTry, setRecTry] = React.useState(0);   // v58 (Доп. 371): «Ещё раз» — повторный запрос
  const [showRec, setShowRec] = React.useState(false);
  const myUk = profile ? `_${profile.name}_${profile.surname || ""}` : "";
  const myStats = loadLocal(myUk); const myBadges = badgesFor(myStats);
  React.useEffect(() => {
    if (!profile?.restaurant) return; let alive = true;
    setRecErr(false);
    // Этап 21: рекорды своего ресторана — по токену (ресторан берёт сервер); без этапа 21 — по-старому
    const legacy = () => rpc("achievements_list", { p_restaurant: profile.restaurant }).then(res => { const arr = typeof res === "string" ? JSON.parse(res) : res; if (alive) { if (Array.isArray(arr)) setRecords(teamRecords(arr)); else setRecErr(true); } }).catch(() => alive && setRecErr(true));
    rpc("team_achievements", { p_token: saToken() }).then(res => {
      if (!alive) return;
      if (res && res.ok && Array.isArray(res.rows)) setRecords(teamRecords(res.rows));
      else if (rpcMissing(res)) legacy();
      else setRecErr(true);
    }).catch(() => alive && setRecErr(true));
    return () => { alive = false; };
  }, [profile?.restaurant, recTry]);
  // v108 (Доп. 421): «спасибо» от коллег за неделю (этап 42, thanks_week) — в «Сотрудника недели»; этапа нет — как раньше
  const [thxRaw, setThxRaw] = React.useState(null);
  React.useEffect(() => {
    if (!profile) return; let alive = true;
    rpc("thanks_week", { p_token: saToken() }).then((r) => { if (alive && r && r.ok) setThxRaw(r); }).catch(() => {});
    return () => { alive = false; };
  }, [profile?.restaurant]);   // eslint-disable-line react-hooks/exhaustive-deps
  const myPosition = profile?.position || "waiter";
  const isAdmin = !!profile?.is_admin;
  // Доступные вкладки по должности
  const allTabs = [
    { id:"waiter",  label:"Официанты", color:"#7C9E87" },
    { id:"hostess", label:"Хостес", color:"#C8917A" },
    { id:"manager", label:"Менеджеры", color:"#8B7BAB" },
    { id:"bartender", label:"Бар", color:GOLD },
    { id:"senior",  label:"Руководство", color:GOLD },
  ];
  const visibleTabs = (isAdmin || myPosition === "senior") ? allTabs : allTabs.filter(t => {
    if (myPosition === "waiter")  return t.id === "waiter";
    if (myPosition === "hostess") return t.id === "hostess";
    if (myPosition === "bartender") return t.id === "bartender";
    if (myPosition === "senior_bartender") return t.id === "bartender";
    if (myPosition === "manager") return t.id === "waiter" || t.id === "manager";
    return true;
  });

  const [tab, setTab] = React.useState(visibleTabs[0]?.id || "waiter");
  const [detailTab, setDetailTab] = React.useState(false);
  const [selected, setSelected] = React.useState(null);
  // v52: широкий экран — колонка до 900 px, сотрудники карточками в две колонки (1-е и 2-е место — рядом)
  const wide = useWide();
  useColumn(wide && !detailTab ? 900 : 0);
  const roleLabel = ROLE_LABEL, roleColor = ROLE_COLOR;   // v59: названия и цвета ролей — data/roles.js

  const getAchievements = (player, allPlayers, allScores) => {
    const achievements = [];
    const key = `${player.name}|${player.surname}`;
    const playerScores = allScores.filter(s => s.name === player.name && s.surname === player.surname);

    // «Бог сервиса» — все тесты всех шести треков на 100% (v166, Доп. 491: lib/service-god.js — то же правило, что у
    // поздравления в App; раньше хватало по одному результату в каждой из четырёх ступеней зала). v75: лавровый венок.
    if (isServiceGod(playerScores)) {
      achievements.push({ icon:"laurel", label:"Бог сервиса" });
    }

    // 🏆 Мастер практики — больше всех звёздочек практики
    const myStars = Object.values(practiceStars[key] || {}).reduce((a, b) => a + b, 0);
    const maxStars = Math.max(...allPlayers.map(p => Object.values(practiceStars[`${p.name}|${p.surname}`] || {}).reduce((a, b) => a + b, 0)), 0);
    if (myStars > 0 && myStars === maxStars && allPlayers.length > 1) {
      achievements.push({ icon:"trophy", label:"Мастер практики" });
    }

    // ⭐ Ядро команды — лучший средний % в роли core
    const coreScores = allScores.filter(s => s.role === "core");
    if (coreScores.length > 0) {
      const getAvg = (p) => { const ps = coreScores.filter(s => s.name === p.name && s.surname === p.surname); return ps.length > 0 ? ps.reduce((sum, s) => sum + s.pct, 0) / ps.length : 0; };
      const myAvg = getAvg(player);
      const maxAvg = Math.max(...allPlayers.map(getAvg), 0);
      if (myAvg > 0 && myAvg === maxAvg && allPlayers.length > 1) {
        achievements.push({ icon:"star", label:"Ядро команды" });
      }
    }

    // 🛎️ Лучшая хостес — лучший средний % в роли spg (Хостес)
    const spgScores = allScores.filter(s => s.role === "spg");
    if (spgScores.length > 0) {
      const getAvgS = (p) => { const ps = spgScores.filter(s => s.name === p.name && s.surname === p.surname); return ps.length > 0 ? ps.reduce((sum, s) => sum + s.pct, 0) / ps.length : 0; };
      const myAvgS = getAvgS(player);
      const maxAvgS = Math.max(...allPlayers.map(getAvgS), 0);
      if (myAvgS > 0 && myAvgS === maxAvgS && allPlayers.length > 1) {
        achievements.push({ icon:"bell", label:"Лучшая хостес" });
      }
    }

    // 🚀 Первопроходец — первый кто появился в системе
    if (playerScores.length > 0 && allScores.length > 0) {
      const myEarliest = playerScores.map(s => s.date).sort()[0];
      const globalEarliest = allScores.map(s => s.date).sort()[0];
      if (myEarliest === globalEarliest && allPlayers.length > 1) {
        achievements.push({ icon:"rocket", label:"Первопроходец" });
      }
    }

    return achievements;
  };

  const currentTab = allTabs.find(t => t.id === tab);
  // Старший бармен соревнуется во вкладке «Бар» — отдельной вкладки не плодим
  const tabOf = (pos) => pos === "senior_bartender" ? "bartender" : pos;
  // Доп. 311: рейтинг в двух видах — «Моё заведение» и «Вся сеть» (выбор помнится)
  const myRest = profile?.restaurant || "";
  const restCount = React.useMemo(() => new Set(leaderboard.map(p => p.restaurant || "")).size, [leaderboard]);
  const twoScopes = !!myRest && restCount > 1;
  const [scopeRaw, setScopeRaw] = React.useState(() => { try { return localStorage.getItem("sa_lb_scope") === "net" ? "net" : "rest"; } catch (e) { return "rest"; } });
  const scope = twoScopes ? scopeRaw : "net";
  const setScope = (v) => { vibrate("light"); setScopeRaw(v); try { localStorage.setItem("sa_lb_scope", v); } catch (e) {} };
  const isMe = (p) => !!profile && p.name === profile.name && (p.surname || "") === (profile.surname || "");
  // v40: «Мастер роли ✦» — список мастеров только своего заведения (mastery_list), поэтому знак — только у своих
  const masterOf = (p) => (masters && myRest && p && p.restaurant === myRest ? masterRolesOf(masters, p.name, p.surname) : null);
  const byTab = leaderboard.filter(p => tabOf(p.position || "waiter") === tab);
  const restList = myRest ? byTab.filter(p => (p.restaurant || "") === myRest) : byTab;
  const filtered = scope === "rest" ? restList : byTab;
  const myRestIdx = restList.findIndex(isMe), myNetIdx = byTab.findIndex(isMe);
  const [scHint, scHintDone] = useHintOnce("leaderboard_scope", twoScopes && !lbHint);
  // Динамика «↑N за неделю»: место сравнивается со снапшотом 2+ дней
  // давности (на устройстве, по вкладке и виду рейтинга); снапшот обновляется раз в 7 дней
  const myIdx = filtered.findIndex(isMe);
  const rankDelta = (() => {
    if (myIdx < 0) return null;
    try {
      const key = (scope === "rest" ? "sa_rank_snap_r_" : "sa_rank_snap_") + tab;
      const sn = JSON.parse(localStorage.getItem(key) || "null");
      const now = Date.now();
      if (!sn || typeof sn.rank !== "number") {
        localStorage.setItem(key, JSON.stringify({ ts: now, rank: myIdx + 1 }));
        return null;
      }
      const d = now - sn.ts >= 2 * 86400000 ? sn.rank - (myIdx + 1) : null;
      if (now - sn.ts >= 7 * 86400000) localStorage.setItem(key, JSON.stringify({ ts: now, rank: myIdx + 1 }));
      return d;
    } catch (e) { return null; }
  })();
  const detail = selected ? scores.filter(s => s.name === selected.name && s.surname === selected.surname) : [];
  // v31: в сети коллеги других заведений — «Пётр Л.» (полностью видят руководящий состав и владелец)
  const netViewer = isAdmin || myPosition === "senior";
  const shownSurname = (p) => (!netViewer && scope === "net" && twoScopes && (p.restaurant || "") !== myRest ? (p.surname ? String(p.surname)[0] + "." : "") : (p.surname || ""));
  // v160: фото в рейтинге — только у тех, чья фамилия здесь видна целиком: у коллег из чужого заведения в виде «Сеть»
  // фамилия сокращена, и фото (а по нажатию — полное имя под ним) не показываем
  const faceList = useStaffPhotos();
  const faceOf = (p) => (p && shownSurname(p) === (p.surname || "") ? { name: p.name, surname: p.surname, restaurant: p.restaurant } : null);
  // v31: «до места — N% среднего балла» и какой тест ближе всего пересдать
  const quizTitle = (id) => { for (const t of Object.keys(MODULES_INDEX || {})) for (const m of MODULES_INDEX[t] || []) { const l = (m.lessons || []).find((x) => x.id === id); if (l) return l.title || ""; } return ""; };
  const myRowLb = myIdx >= 0 ? filtered[myIdx] : null;
  const aheadLb = myIdx > 0 ? filtered[myIdx - 1] : null;
  const gapLb = aheadLb && myRowLb ? Math.max(1, Math.ceil((aheadLb.avg || 0) - (myRowLb.avg || 0)) || 1) : 0;
  // по лучшей попытке каждого теста — как считается средний балл (ревью v31: старая попытка на 40%
  // не должна советовать пересдать тест, уже сданный на 100%)
  const weakLb = myRowLb ? dedupeBestScores(scores.filter((x) => isMe(x))).filter((x) => x.pct < 100).sort((a, b) => a.pct - b.pct)[0] || null : null;

  // Сотрудник недели: сумма очков за текущую неделю (Пн–Вс) в рамках вкладки; v108 — и «спасибо» от коллег (по 5 очков)
  const weekStar = React.useMemo(() => {
    const d = new Date(); const dow = (d.getDay()+6)%7; d.setHours(0,0,0,0); d.setDate(d.getDate()-dow);
    const weekStart = d.getTime();
    return weekStars(scores, weekThanks(thxRaw, weekStart), { weekStart, tab, rest: scope === "rest" ? myRest : null });   // Доп. 311: своё заведение
  }, [scores, tab, scope, myRest, thxRaw]);

  return (
    <div style={T.screen}>
      <div style={{ ...T.lessHead, justifyContent:"space-between" }}>
        <button className="sa-hit" style={T.backBtn2} data-lens="back" aria-label="Вернуться" onClick={detailTab ? () => { setDetailTab(false); setSelected(null); } : onBack}>‹</button>
        <div style={{ ...T.lessHeadTitle, display:"flex", alignItems:"center", gap:8 }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={goldOf(T)} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M8 21h8"/><path d="M12 17v4"/><path d="M7 4h10v4a5 5 0 0 1-10 0z"/><path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4"/></svg>
          <span>Рейтинг сотрудников</span></div>
        <div style={{ width:24 }} />
      </div>

      {/* Подсказка — под шапкой, как в остальных разделах. Раньше стояла над
          ней и стрелкой указывала на верхнюю строку «SA». */}
      {lbHint && lbSteps.length ? (
        <HintBubble a11y={!!T.a11y} text={lbSteps[lbStep]} arrow="up"
          step={lbStep + 1} total={lbSteps.length}
          onNext={lbStep >= lbSteps.length - 1 ? null : () => setLBStep(v => v + 1)}
          onClose={lbHintDone} />
      ) : null}

      {/* Вкладки категорий — жидкое стекло, как в Книге отзывов.
          Раньше здесь были ручные кнопки с цветом должности (зелёная, лососёвая,
          фиолетовая) — наследие до морозного редизайна. Теперь единый золотой
          акцент; цвет должности остаётся у иконки роли в карточках ниже. */}
      {!detailTab && (
        <div style={{ margin:"12px 16px 0" }}>
          {/* equal={false} + scroll — как вкладки Книги отзывов: линза встаёт
              по реальным координатам вкладок (в equal-режиме она считала
              равные доли и промахивалась, т.к. подписи разной ширины),
              а «Руководство» больше не обрезается — дорожка прокручивается. */}
          <LiquidSegment a11y={!!T.a11y} equal={false} scroll
            itemStyle={{ fontFamily:"Georgia, serif", fontSize:11, fontWeight:"bold", padding:"9px 13px", whiteSpace:"nowrap" }}
            items={visibleTabs.map(t => ({ id: t.id, render: (active) => (
              <span style={{ display:"inline-flex", alignItems:"center", justifyContent:"center", gap:4, whiteSpace:"nowrap", maxWidth:"100%" }}>
                {POS_SVG[t.id] ? POS_SVG[t.id](active ? (T.a11y ? pcolor("#6B4E1A") : GOLD) : (T.a11y ? pcolor("#5C3D10") : "#7A654C"), 13) : null}{t.label}
              </span>
            ) }))}
            activeId={tab}
            onSelect={setTab} />
        </div>
      )}

      {!detailTab ? (
        <div style={{ flex:1, padding:"12px 16px", overflowY:"auto" }}>
          {twoScopes ? <PlaceCard T={T} tabLabel={currentTab ? currentTab.label : ""} rest={myRest} restIdx={myRestIdx} restN={restList.length}
            netIdx={myNetIdx} netN={byTab.length} netR={restCount} scope={scope} onScope={setScope} /> : null}
          {twoScopes && scHint && !lbHint ? <HintBubble a11y={!!T.a11y} text={hintsFor("leaderboard_scope")[0]} arrow="up" onClose={scHintDone} /> : null}
          {aheadLb && gapLb ? (
            <div role="status" style={{ fontSize:12.5, lineHeight:1.5, color:T.modSub.color, margin:"-4px 4px 12px" }}>
              До {myIdx}-го места не хватает <b style={{ color:T.modTitle.color }}>{gapLb}% среднего балла</b>{weakLb ? <>. Проще всего пересдать «{quizTitle(weakLb.quiz_id) || "слабый тест"}» ({weakLb.pct}%)</> : null}.
            </div>
          ) : null}
          {/* v30 (Доп. 317): лига недели — очки за занятия, каждую неделю с нуля */}
          {onLeague ? (
            <div role="button" tabIndex={0} onClick={onLeague} {...onActivate(onLeague)} className="sa-card" data-lens-card=""
              style={{ display:"flex", alignItems:"center", gap:10, padding:"11px 14px", marginBottom:12, borderRadius:14, cursor:"pointer", border:`1px solid ${GOLD}55`, background: T.a11y ? "rgba(250,242,222,0.55)" : pcolor("rgba(226,186,116,0.07)") }}>
              <span style={{ flex:1, minWidth:0 }}>
                <span style={{ ...labelStyle(13.5), display:"block", color: goldText(!!T.a11y) }}>Лига недели</span>
                <span style={{ display:"block", fontSize:12.5, color:T.modSub.color, marginTop:2 }}>Очки за занятия с понедельника, новичок на равных со всеми</span>
              </span>
              <span style={{ color:GOLD, fontSize:18 }}>›</span>
            </div>
          ) : null}
          <WeekStar weekly={weekStar} T={T} />
          {/* Доп. 216: Рекорды команды — соревновательный дух: спринт, час пик, печати, серия */}
          <div className="sa-card" data-lens-card="" style={{ padding:"12px 14px", marginBottom:12, borderRadius:14, border:`1px solid ${GOLD}55`, background: T.a11y ? "rgba(250,242,222,0.55)" : pcolor("rgba(226,186,116,0.07)") }}>
            <div onClick={() => setShowRec(v => !v)} {...onActivate(() => setShowRec(v => !v))} style={{ display:"flex", alignItems:"center", justifyContent:"space-between", cursor:"pointer" }}>
              <div>
                <div style={{ ...labelStyle(13.5), color: goldText(!!T.a11y) }}>Рекорды команды</div>
                {!records && !recErr ? <SkelLines a11y={!!T.a11y} widths={["58%"]} h={10} style={{ marginTop:6 }} />
                : <div style={{ fontSize:12.5, color:T.modSub.color, marginTop:2 }}>{records ? Object.values(records).flat().length ? `Лидеры по ${Object.values(records).filter(l => l.length).length} дисциплинам` : "Пока пусто. Первый рекорд может стать твоим"
                  /* v58 (Доп. 371): была надпись для разработчика («нужен stage… на сервере») у любого сотрудника */
                  : <>Рекорды не загрузились · <span data-rec-retry="" role="button" tabIndex={0} onClick={(e) => { e.stopPropagation(); vibrate("light"); setRecords(null); setRecTry((v) => v + 1); }} {...onActivate(() => { setRecords(null); setRecTry((v) => v + 1); })} style={{ color: goldText(!!T.a11y), textDecoration: "underline", textUnderlineOffset: 2, cursor: "pointer" }}>Ещё раз</span></>}{myBadges.length ? ` · твоих ачивок ${myBadges.length}` : ""}</div>}
              </div>
              <span style={{ color:GOLD, fontSize:18, transform: showRec ? "rotate(90deg)" : "none", transition:"transform .2s" }}>›</span>
            </div>
            {showRec && (
              <div className="sa-fadein" style={{ marginTop:10 }}>
                {records && Object.keys(KEYS).map(key => { const top = records[key] || []; const k = KEYS[key]; return (
                  <div key={key} style={{ padding:"8px 0", borderTop:`1px solid ${GOLD}22` }}>
                    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"baseline" }}>
                      <span style={{ fontFamily:"Georgia, serif", fontSize:14, color:T.modTitle.color }}>{k.title}</span>
                      <span style={{ fontSize:11, color:T.modSub.color }}>{k.unit}</span>
                    </div>
                    {top.length ? top.map((r, i) => (
                      <div key={i} style={{ display:"flex", alignItems:"center", gap:8, marginTop:4, fontSize:12.5, color: i === 0 ? GOLD : T.modSub.color }}>
                        <span style={{ width:16, fontFamily:"monospace", fontSize:11 }}>{i + 1}</span>
                        <span style={{ flex:1, color: i === 0 ? T.modTitle.color : T.modSub.color }}>{r.name} {r.surname || ""}{profile && r.name === profile.name && (r.surname || "") === (profile.surname || "") ? " · ты" : ""}</span>
                        <span style={{ fontFamily:"monospace" }}>{k.fmt(r.value)}</span>
                      </div>)) : <div style={{ fontSize:12.5, color:T.modSub.color, marginTop:4 }}>пока никого</div>}
                  </div>); })}
                {myBadges.length > 0 && (
                  <div style={{ paddingTop:10, borderTop:`1px solid ${GOLD}22` }}>
                    <div style={{ ...labelStyle(13.5), color:GOLD, marginBottom:6 }}>Твои ачивки</div>
                    <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>{myBadges.map((b, i) => <span key={i} title={b.desc} style={{ padding:"5px 10px", borderRadius:999, border:`1px solid ${GOLD}66`, fontSize:12.5, color:T.modTitle.color }}><span style={{ color:GOLD, marginRight:5, display:"inline-flex", verticalAlign:"-2px" }}><Sign n={b.icon} s={14} /></span>{b.title}</span>)}</div>
                  </div>
                )}
                <div style={{ fontSize:11, color:T.modSub.color, marginTop:8, lineHeight:1.5 }}>Дальше: {BADGES.filter(b => !myBadges.includes(b)).slice(0, 2).map(b => `«${b.title}» — ${b.desc}`).join("; ") || "все ачивки собраны"}.</div>
              </div>
            )}
          </div>
          {filtered.length === 0 ? (
            <div style={{ textAlign:"center", padding:"60px 0", color:T.modSub.color, fontSize:14 }}>
              <div style={{ marginBottom:12, display:"flex", justifyContent:"center" }}>{UI_SVG.inbox(goldOf(T), 40)}</div>
              <div>Пока нет результатов</div>
            </div>
          ) : (() => { const anyFace = filtered.some((p) => !!staffPhotoOf(faceList, faceOf(p)));
            const rows = filtered.map((p, i) => {
            const ach = getAchievements(p, leaderboard, scores);
            return (
            <div key={i} onClick={() => { setSelected(p); setDetailTab(true); }} {...onActivate(() => { setSelected(p); setDetailTab(true); })}
              data-lens-card="" style={{ ...T.modCard, marginBottom:10, cursor:"pointer", gap:12 }}>
              {/* v160: у кого есть фото — лицо с номером места в углу; нет фото — прежний кружок с номером */}
              <div data-lb-rank="" style={{ flexShrink:0, minWidth: anyFace ? 38 : 28, display:"flex", alignItems:"center", justifyContent:"center" }}>{(() => { /* v160: в виде «Для чтения» медали темнее — светлая «2» на светлой карточке не читалась */
                const med = (T.a11y ? [["#8A6A1E","rgba(184,144,46,0.16)"],["#5F6870","rgba(126,135,144,0.16)"],["#8A5630","rgba(160,100,58,0.14)"]] : [["#F0CE72","rgba(232,196,106,0.20)"],["#D2D7DE","rgba(200,205,212,0.16)"],["#D6A06A","rgba(214,160,106,0.18)"]])[i]; const fg = med ? med[0] : (T.modTitle?.color||GOLD); const bg = med ? med[1] : (T.modSub?.color||"#9A8C74")+"22"; const bd = med ? med[0]+"99" : (T.modTitle?.color||GOLD)+"44"; return <RankFace who={faceOf(p)} n={i+1} medal={med ? med[0] : ""} a11y={!!T.a11y}><div style={{ width:27, height:27, borderRadius:"50%", display:"flex", alignItems:"center", justifyContent:"center", background:bg, border:`1.5px solid ${bd}`, color:fg, fontSize:12.5, fontWeight:"bold" }}>{i+1}</div></RankFace>; })()}</div>
              <div style={{ flex:1, minWidth:0 }}>
                <div style={{ display:"flex", alignItems:"center", gap:6, marginBottom:2, flexWrap:"wrap" }}>
                  <div style={{ ...T.modTitle }}>{p.name} {shownSurname(p)}</div>
                  <MasterMark roles={masterOf(p)} a11y={!!T.a11y} />
                  {i === myIdx && rankDelta != null && rankDelta !== 0 ? (
                    <span style={{ ...labelStyle(13), padding:"1px 7px", borderRadius:999,
                      color: rankDelta > 0 ? "#8FB890" : T.modSub.color,
                      background: rankDelta > 0 ? "rgba(124,158,135,0.14)" : "rgba(154,140,116,0.12)",
                      border: `1px solid ${rankDelta > 0 ? "rgba(124,158,135,0.4)" : "rgba(154,140,116,0.3)"}` }}>
                      {rankDelta > 0 ? "↑" + rankDelta : "↓" + Math.abs(rankDelta)} за неделю
                    </span>
                  ) : null}
                  {ach.map((a, ai) => <span key={ai} title={a.label} style={{ display:"inline-flex", alignItems:"center" }}>{UI_SVG[a.icon] ? UI_SVG[a.icon](goldOf(T), 15) : a.icon}</span>)}
                </div>
                <div style={{ color:T.modSub.color, fontSize:12.5, marginBottom:6 }}>{p.restaurant}</div>
                <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                  <div data-prog="" style={{ flex:1, height:4, background:T.progBar.background, borderRadius:3, overflow:"hidden" }}>
                    <div style={{ width:`${p.avg}%`, height:"100%", background:roleColor[p.role]||GOLD, borderRadius:3 }} />
                  </div>
                  <div style={{ color:roleColor[p.role]||GOLD, fontSize:12.5, fontWeight:"bold", flexShrink:0 }}>{p.avg}%</div>
                </div>
              </div>
              <div style={{ color:T.modSub.color, fontSize:11, textAlign:"right", flexShrink:0 }}>
                {p.position !== "senior" && <div style={{ color:roleColor[p.role]||GOLD, marginBottom:2 }}>{roleLabel[p.role]||p.role}</div>}
                <div>{p.total} тест{p.total>4?"ов":p.total>1?"а":""}</div>
              </div>
            </div>
            );
          }); return wide ? <div className="sa-g2" data-lb-cols="">{rows}</div> : rows; })()}
        </div>
      ) : (
        <div style={{ flex:1, padding:"12px 16px", overflowY:"auto" }}>
          {(() => { const selAch = selected ? getAchievements(selected, leaderboard, scores) : []; const selMaster = selected ? masterOf(selected) : null; return (
          <div data-lens-card="" style={{ ...T.modCard, marginBottom:16, flexDirection:"column", alignItems:"flex-start", gap:8 }}>
            <div style={{ display:"flex", alignItems:"center", gap:12, width:"100%" }}>
              <div data-lb-face="" style={{ width:44, height:44, borderRadius:"50%", background:`${roleColor[selected?.role]||GOLD}22`, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0, fontSize:18, fontWeight:"bold", color:roleColor[selected?.role]||GOLD, fontFamily:"Georgia, serif", position:"relative" }}>
                {selected?.name?.[0]}{selected?.surname?.[0]}
                {selected ? <><FaceImg who={faceOf(selected)} zoom /><FaceZoomHint who={faceOf(selected)} /></> : null}
              </div>
              <div style={{ flex:1 }}>
                <div style={{ ...T.modTitle }}>{selected?.name} {selected ? shownSurname(selected) : ""}</div>
                {selMaster ? <div data-master-line="" style={{ color: goldText(!!T.a11y), fontSize: tsize(12.5, 13), fontFamily:"Georgia, serif", lineHeight:1.35, margin:"1px 0 1px" }}>{masterTitle(selMaster)}</div> : null}
                <div style={{ color:T.modSub.color, fontSize:12.5 }}>{selected?.restaurant}</div>
              </div>
            </div>
            {selAch.length > 0 && (
              <div style={{ display:"flex", gap:6, flexWrap:"wrap", marginTop:2 }}>
                {selAch.map((a, i) => (
                  <div key={i} style={{ display:"flex", alignItems:"center", gap:4, padding:"4px 10px", borderRadius:18, background:pcolor("rgba(200,160,80,0.1)"), border:pcss("1px solid rgba(200,160,80,0.3)") }}>
                    <span style={{ display:"inline-flex", alignItems:"center" }}>{UI_SVG[a.icon] ? UI_SVG[a.icon](goldOf(T), 14) : a.icon}</span>
                    <span style={{ color:GOLD, fontSize:11, fontFamily:"Georgia, serif" }}>{a.label}</span>
                  </div>
                ))}
              </div>
            )}
            <div style={{ display:"flex", gap:20, marginTop:4 }}>
              <div style={{ textAlign:"center" }}>
                <div style={{ color:GOLD, fontSize:21, fontWeight:"bold" }}>{selected?.avg}%</div>
                <div style={{ color:T.modSub.color, fontSize:11 }}>средний балл</div>
              </div>
              <div style={{ textAlign:"center" }}>
                <div style={{ color:GOLD, fontSize:21, fontWeight:"bold" }}>{selected?.total}</div>
                {/* v165 (Доп. 490): слово при числе — «1 тест», «2 теста», «5 тестов» (было «тестов» на все числа) */}
                <div data-lb-tests="" style={{ color:T.modSub.color, fontSize: T.modSub?.fontSize || 13 }}>{kk(selected?.total, "тест", "теста", "тестов")}</div>
              </div>
              <div style={{ textAlign:"center" }}>
                <div style={{ color:roleColor[selected?.role]||GOLD, fontSize:14, fontWeight:"bold", marginTop:4 }}>{selected?.position !== "senior" ? (roleLabel[selected?.role]||"") : ""}</div>
                <div style={{ color:T.modSub.color, fontSize:11 }}>{selected?.position !== "senior" ? "роль" : ""}</div>
              </div>
            </div>
          </div>); })()}
          {detail.map((d, i) => (
            <div key={i} style={{ ...T.lessCard, marginBottom:8, flexDirection:"column", alignItems:"flex-start", gap:6 }}>
              <div style={{ display:"flex", justifyContent:"space-between", width:"100%" }}>
                {/* v165 (Доп. 490): название теста подставляет App (withQuizTitles); урок удалён или он из чужого заведения — «Тест» */}
                <div data-score-title="" style={{ ...T.lessTitle, fontSize:12.5, flex:1, marginRight:8 }}>{d.quizTitle || "Тест"}</div>
                <div style={{ color: d.pct>=80?"#81C784":d.pct>=50?GOLD:"#E07878", fontWeight:"bold", flexShrink:0 }}>{d.pct}%</div>
              </div>
              <div style={{ color:T.modSub.color, fontSize:12.5 }}>{d.score} из {d.total} верно{d.date ? " · " + d.date : ""}</div>
              <div data-prog="" style={{ width:"100%", height:3, background:T.progBar.background, borderRadius:3, overflow:"hidden" }}>
                <div style={{ width:`${d.pct}%`, height:"100%", background: d.pct>=80?"#81C784":d.pct>=50?GOLD:"#E07878" }} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// v58 (Доп. 371): «Воскресенье, 18 октября» — дата в «Заданиях дня»; v59: словарь — общий (lib/dates.js)
export const dayLabelRu = dayLabel;

export function DailyScreen({ a11y, T, profile, completed, quizDone, role, modules, onBack, onLesson, onReferenceLesson, mistakeTopics }) {
  const [dyHint, dyHintDone] = useHintOnce("daily");
  const [dyStep, setDYStep] = React.useState(0);
  const dySteps = hintsFor("daily");
  const today = new Date().toLocaleDateString("ru-RU");
  const seed = today.split(".").reduce((a, v) => a + parseInt(v), 0);
  const refTask = referenceDailyTask(seed, mistakeTopics);
  // v58 (Доп. 371): дата словами — «Воскресенье, 18 октября» (было «18.10.2026»); задания дня — те же (seed из даты выше)
  const todayLabel = dayLabelRu(new Date());

  // Генерируем 3 задания на сегодня из непройденных уроков
  const allLessons = React.useMemo(() => {
    if (!modules) return [];
    return modules.flatMap(m => (m.lessons || []).filter(l => l.type !== "result").map(l => ({ ...l, mod: m })));
  }, [modules]);

  const tasks = React.useMemo(() => {
    if (!allLessons.length) return [];
    // Сначала непройденные
    const undone = allLessons.filter(l => !completed[l.id] && (l.type !== "quiz" || !quizDone[l.id]));
    const done = allLessons.filter(l => completed[l.id]);
    // Берём 3: приоритет непройденным
    const pool = [...undone, ...done];
    const picked = [];
    let s = seed;
    const used = new Set();
    // Генератор самодельный и на малых пулах может зациклиться на одних и тех же
    // индексах (умножение выходит за точность JS-чисел). Ограничиваем число
    // попыток: для рабочих размеров пула три индекса находятся за единицы шагов.
    let guard = 0;
    while (picked.length < 3 && picked.length < pool.length && guard < 5000) {
      guard++;
      s = (s * 1103515245 + 12345) & 0x7fffffff;
      const idx = s % pool.length;
      if (!used.has(idx)) { used.add(idx); picked.push(pool[idx]); }
    }
    // Если генератор так и не набрал три — добираем по порядку. Результат
    // остаётся стабильным в течение дня, экран не зависает.
    for (let i = 0; picked.length < 3 && i < pool.length; i++) {
      if (!used.has(i)) { used.add(i); picked.push(pool[i]); }
    }
    return picked;
  }, [allLessons, completed, quizDone, seed]);

  const taskTypeIcon = { lesson:"book", quiz:"quiz", practice:"gamepad", dialogue:"dialog", build:"shaker" };
  const taskTypeLabel = { lesson:"урок", quiz:"тест", practice:"практика", dialogue:"диалог" };   // v73: после «·» — со строчной

  if (!role) return (
    <div style={T.screen}>
      <div style={{ ...T.lessHead, justifyContent:"space-between" }}>
        <button className="sa-hit" style={T.backBtn2} data-lens="back" aria-label="Вернуться" onClick={onBack}>‹</button>
        <div style={{ ...T.lessHeadTitle, display:"flex", alignItems:"center", gap:8 }}>{UI_SVG.target(goldOf(T), 19)} Задания дня</div>
        <div style={{ width:24 }} />
      </div>
      <div style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:32, gap:12 }}>
        <div style={{ display:"flex", justifyContent:"center" }}>{UI_SVG.target(goldOf(T), 48)}</div>
        <div style={{ color:T.modTitle.color, fontSize:16, fontFamily:"Georgia, serif", textAlign:"center" }}>Сначала выбери роль</div>
        <div style={{ color:T.modSub.color, fontSize:12.5, textAlign:"center" }}>Вернись и выбери роль, тогда появятся ежедневные задания</div>
      </div>
    </div>
  );

  return (
    <div style={T.screen}>
      <div style={{ ...T.lessHead, justifyContent:"space-between" }}>
        <button className="sa-hit" style={T.backBtn2} data-lens="back" aria-label="Вернуться" onClick={onBack}>‹</button>
        <div style={{ ...T.lessHeadTitle, display:"flex", alignItems:"center", gap:8 }}>{UI_SVG.target(goldOf(T), 19)} Задания дня</div>
        <div style={{ width:24 }} />
      </div>

      {/* Подсказка — здесь, в основной ветке. Раньше она стояла только в ветке
          «Сначала выбери роль» и в обычной работе не показывалась никогда,
          а там падала: a11y в этом экране нет, есть T.a11y. */}
      {dyHint && dySteps.length ? (
        <HintBubble a11y={!!T.a11y} text={dySteps[dyStep]} arrow="up"
          step={dyStep + 1} total={dySteps.length}
          onNext={dyStep >= dySteps.length - 1 ? null : () => setDYStep(v => v + 1)}
          onClose={dyHintDone} />
      ) : null}

      <div style={{ flex:1, overflowY:"auto", padding:"12px 16px" }}>

        {/* Дата */}
        <div style={{ textAlign:"center", marginBottom:16 }}>
          <div data-daily-date="" style={{ color: goldText(a11y), fontSize:16, fontFamily:"Georgia, serif" }}>{todayLabel}</div>
          <div style={{ color:T.modSub.color, fontSize:12.5, marginTop:4 }}>3 задания обновляются каждый день</div>
        </div>

        {onReferenceLesson && refTask && (
          <div onClick={() => onReferenceLesson(refTask.id)} {...onActivate(() => onReferenceLesson(refTask.id))} style={{ ...T.modCard, marginBottom:12, gap:12, cursor:"pointer", border:pcss("1px solid rgba(200,160,80,0.15)") }}>
            <div style={{ flexShrink:0, display:"flex", alignItems:"center" }}>
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke={goldOf(T)} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M4 5a2 2 0 0 1 2-2h6v17H6a2 2 0 0 0-2 2z"/><path d="M20 5a2 2 0 0 0-2-2h-6v17h6a2 2 0 0 1 2 2z"/></svg>
            </div>
            <div style={{ flex:1 }}>
              <div style={{ display:"flex", alignItems:"center", gap:6, marginBottom:4 }}>
                <div style={{ ...labelStyle(13), color: goldText(a11y), opacity: a11y ? 1 : 0.85 }}>Справочник · {refTask.type === "quiz" ? "фото-тест" : "глава"}</div>
              </div>
              <div style={{ ...T.modTitle, fontSize:14 }}>{refTask.title}</div>
              <div style={{ color:T.modSub.color, fontSize:12.5, marginTop:2 }}>Курс: {refTask.course || "Справочник"}</div>
            </div>
            <div style={{ color:GOLD, fontSize:18, flexShrink:0 }}>›</div>
          </div>
        )}

        {/* Задания */}
        {tasks.length === 0 ? (
          <div style={{ textAlign:"center", padding:"40px 0", color:T.modSub.color }}>
            <div style={{ display:"flex", justifyContent:"center", marginBottom:8 }}>{trophyIcon(goldOf(T), 44)}</div>
            <div style={{ fontSize:16, color:T.modTitle.color, fontFamily:"Georgia, serif" }}>Все уроки пройдены</div>
            <div style={{ fontSize:12.5, marginTop:4 }}>Новые задания появятся вместе с новыми уроками</div>
          </div>
        ) : tasks.map((task, i) => {
          const isDone = task.type === "quiz" ? quizDone[task.id] : completed[task.id];
          return (
            <div key={i} onClick={() => !isDone && onLesson(task, task.mod)} {...onActivate(() => !isDone && onLesson(task, task.mod))}
              style={{ ...T.modCard, marginBottom:12, gap:12, opacity: isDone ? 0.6 : 1,
                cursor: isDone ? "default" : "pointer",
                border: isDone ? "1px solid rgba(93,187,138,0.3)" : pcss("1px solid rgba(200,160,80,0.15)") }}>
              <div style={{ flexShrink:0, display:"flex", alignItems:"center" }}>{isDone ? UI_SVG.checkCircle(T && T.a11y ? "#2F7A4F" : GREEN, 26) : (UI_SVG[taskTypeIcon[task.type]] || UI_SVG.book)(goldOf(T), 26)}</div>
              <div style={{ flex:1 }}>
                <div style={{ display:"flex", alignItems:"center", gap:6, marginBottom:4 }}>
                  <div style={{ ...labelStyle(13), color: goldText(a11y), opacity: a11y ? 1 : 0.85 }}>Задание {i+1} · {taskTypeLabel[task.type] || "урок"}</div>
                </div>
                <div style={{ ...T.modTitle, fontSize:14 }}>{task.title}</div>
                <div style={{ color:T.modSub.color, fontSize:12.5, marginTop:2 }}>{task.mod?.title}</div>
              </div>
              {!isDone && <div style={{ color:GOLD, fontSize:18, flexShrink:0 }}>›</div>}
            </div>
          );
        })}

        {/* Мотивация */}
        <div data-feel-solid="" style={{ ...T.modCard, marginTop:8, flexDirection:"column", alignItems:"center", gap:6, padding:"14px", background:bglass(pcolor("rgba(200,160,80,0.05)")) }}>
          <div style={{ display:"flex", justifyContent:"center" }}>{UI_SVG.bulb(goldOf(T), 24)}</div>
          <div style={{ color:T.modSub.color, fontSize:12.5, textAlign:"center", lineHeight:1.6 }}>
            Завтра здесь будут новые задания. Каждый урок отсюда идёт в цель дня
          </div>
        </div>
      </div>
    </div>
  );
}

// v165 (Доп. 490): названия тестов штатной программы — для карточки сотрудника, когда App не передал свои (titleOf)
const PROGRAM_TITLE = quizTitles(MODULES_INDEX);
export function PlayerDetailScreen({ player, T, onBack, titleOf = null }) {
  useAllModules();   // v79: тесты и уроки сотрудника раскладываются по ролям всей программы
  // Подсказка экрана — один раз при первом входе (правка 171)
  const [pdHint, pdHintDone] = useHintOnce("playerDetail");
  const [pdStep, setPDStep] = React.useState(0);
  const pdSteps = hintsFor("playerDetail");
  const [progress, setProgress] = React.useState([]);
  const [scores, setScores] = React.useState([]);
  const [loading, setLoading] = React.useState(true);

  const [quizDonePlayer, setQuizDonePlayer] = React.useState([]);

  React.useEffect(() => {
    let alive = true;
    const put = (prog, sc, qd) => {
      if (!alive) return;
      setProgress(Array.isArray(prog) ? prog : []);
      setScores(Array.isArray(sc) ? sc : []);
      setQuizDonePlayer(Array.isArray(qd) ? qd : []);
      setLoading(false);
    };
    // v59 (Доп. 372): запасное чтение таблиц progress/scores/quiz_done открытым ключом убрано (этап 21 на сервере)
    // Этап 21: карточку сотрудника отдаёт сервер по токену — руководителю сети любую,
    // руководителю ресторана — своих, сотруднику — только его собственную
    rpc("player_detail", { p_token: saToken(), p_name: player.name, p_surname: player.surname || "" }).then(res => {
      if (res && res.ok) put(res.progress, res.scores, res.quiz);
      else if (alive) setLoading(false);
    }).catch(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [player.name, player.surname]);

  const roleNames = ROLE_LABEL, roleColors = ROLE_COLOR;   // v59: из data/roles.js (здесь хостес звалась «СПГ»)

  // Группируем прогресс по ролям — уроки + практики (без квизов)
  const byRole = {};
  const seenLessons = new Set();
  progress.forEach(p => {
    const key = `${p.role}|${p.lesson_id}`;
    if (seenLessons.has(key)) return;
    seenLessons.add(key);
    const roleQuizIds = new Set(programOf(p.role).flatMap(m => m.lessons.filter(l => l.type === "quiz").map(l => l.id)));
    if (roleQuizIds.has(p.lesson_id)) return; // квизы считаем отдельно
    const roleLessons = programOf(p.role).flatMap(m => m.lessons.filter(l => l.type !== "quiz" && l.type !== "result").map(l => l.id));
    if (!roleLessons.includes(p.lesson_id)) return;
    if (!byRole[p.role]) byRole[p.role] = 0;
    byRole[p.role]++;
  });

  // Квизы пройденные игроком по ролям
  const quizByRole = {};
  const seenQuizzes = new Set();
  quizDonePlayer.forEach(q => {
    if (seenQuizzes.has(q.quiz_id)) return;
    seenQuizzes.add(q.quiz_id);
    for (const [roleId, modules] of Object.entries(programAll())) {
      const quizIds = modules.flatMap(m => m.lessons.filter(l => l.type === "quiz").map(l => l.id));
      if (quizIds.includes(q.quiz_id)) {
        if (!quizByRole[roleId]) quizByRole[roleId] = 0;
        quizByRole[roleId]++;
        break;
      }
    }
  });

  // Дедуплицируем тесты — по quiz_id берём лучший результат, если нет quiz_id — по роли
  const uniqueScores = Object.values(
    scores.reduce((acc, s) => {
      const key = s.quiz_id ? `${s.role}|${s.quiz_id}` : `${s.role}`;
      if (!acc[key] || (s.score / s.total) > (acc[key].score / acc[key].total)) {
        acc[key] = s;
      }
      return acc;
    }, {})
  );

  // Честное число пройденных уроков (без дублей и устаревших)
  const validLessonIds = new Set(
    Object.values(programAll()).flatMap(modules =>
      modules.flatMap(m => m.lessons.filter(l => l.type !== "quiz" && l.type !== "result").map(l => l.id))
    )
  );
  const seenForCount = new Set();
  const uniqueLessonCount = progress.filter(p => {
    if (!validLessonIds.has(p.lesson_id)) return false;
    if (seenForCount.has(p.lesson_id)) return false;
    seenForCount.add(p.lesson_id);
    return true;
  }).length;

  const avgScore = uniqueScores.length > 0
    ? Math.round(uniqueScores.reduce((a, s) => a + (s.score / s.total * 100), 0) / uniqueScores.length)
    : 0;

  return (
    <div style={T.screen}>
      {pdHint && pdSteps.length ? (
        <HintBubble a11y={!!T.a11y} text={pdSteps[pdStep]} arrow="up"
          step={pdStep + 1} total={pdSteps.length}
          onNext={pdStep >= pdSteps.length - 1 ? null : () => setPDStep(v => v + 1)}
          onClose={pdHintDone} />
      ) : null}
      <div style={T.lessHead}>
        <button className="sa-hit" style={T.backBtn2} data-lens="back" aria-label="Вернуться" onClick={onBack}>‹</button>
        <div style={{ ...T.lessHeadTitle, display:"flex", alignItems:"center", gap:8 }}>{UI_SVG.barChart(goldOf(T), 18)} {player.name} {player.surname}</div>
      </div>
      <div style={{ ...T.lessBody, padding:"14px 16px 80px" }}>
        {loading ? (
          <SkelCards a11y={!!T.a11y} rows={4} h={70} style={{ padding:"6px 0" }} />
        ) : (
          <>
            {/* Общая сводка */}
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, marginBottom:16 }}>
              {[
                { icon:"book", value: uniqueLessonCount, label:"Уроков пройдено" },
                { icon:"quiz", value: uniqueScores.length, label:"Тестов сдано" },
                { icon:"target", value: avgScore+"%", label:"Средний балл" },
                { icon:"diamond", value: uniqueScores.filter(s=>s.score===s.total).length, label:"На 100%" },
              ].map((s, i) => (
                <div key={i} style={{ ...T.modCard, flexDirection:"column", alignItems:"center", padding:"12px", gap:4 }}>
                  <div style={{ display:"flex", alignItems:"center", height:24 }}>{UI_SVG[s.icon] ? UI_SVG[s.icon](goldOf(T), 22) : s.icon}</div>
                  <div style={{ color: T.modTitle?.color || CREAM, fontSize:21, fontWeight:"bold" }}>{s.value}</div>
                  <div style={{ color: T.modSub?.color || BROWN, fontSize:11, textAlign:"center" }}>{s.label}</div>
                </div>
              ))}
            </div>

            {/* Прогресс по ролям */}
            <div style={{ ...labelStyle(13.5), color: T.secTitle?.color || "#7A654C", marginBottom:10 }}>Прогресс по ролям</div>
            {Object.entries(roleNames).map(([roleId, roleName]) => {
              const lessonCount = byRole[roleId] || 0;
              const quizCount = quizByRole[roleId] || 0;
              const count = lessonCount + quizCount;
              const lessonTotal = programOf(roleId).flatMap(m => m.lessons.filter(l => l.type !== "quiz" && l.type !== "result")).length;
              const quizTotal = programOf(roleId).flatMap(m => m.lessons.filter(l => l.type === "quiz")).length;
              const total = lessonTotal + quizTotal;
              const pct = total > 0 ? Math.round((count / total) * 100) : 0;
              const color = roleColors[roleId] || GOLD;
              return (
                // v165 (Доп. 490): карточка роли стоит во всю ширину. Её строки жались к середине: название и процент слипались
                // («Хостес0%»), а полоска прогресса выходила нулевой ширины и была не видна.
                <div key={roleId} data-player-role={roleId} style={{ ...T.modCard, flexDirection:"column", alignItems:"stretch", gap:8, marginBottom:8, padding:"12px 14px" }}>
                  <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                    <div style={{ color: T.modTitle?.color || CREAM, fontSize:14, fontWeight:"bold" }}>{roleName}</div>
                    <div style={{ color, fontSize:14, fontWeight:"bold" }}>{pct}%</div>
                  </div>
                  <div style={{ height:6, background:"rgba(255,255,255,0.08)", borderRadius:3 }}>
                    <div style={{ height:6, width:`${pct}%`, background:color, borderRadius:3, transition:"width 0.5s ease" }} />
                  </div>
                  <div style={{ color: T.modSub?.color || BROWN, fontSize:12.5 }}>{count} из {total} {pluralGen(total, "урока", "уроков")}</div>
                </div>
              );
            })}

            {/* Последние тесты */}
            {scores.length > 0 && (
              <>
                <div style={{ ...labelStyle(13.5), color: T.secTitle?.color || "#7A654C", margin:"16px 0 10px" }}>Последние тесты</div>
                {/* v165 (Доп. 490): у теста видно название — раньше заголовком стояла роль («Новичок» у каждой строки), и какой
                    тест сдан, руководитель не видел; роль ушла в подпись. Название — из программы и своих уроков (titleOf из App),
                    негде взять — «Тест». Карточка во всю ширину: её строки жались к середине, полоска выходила нулевой ширины. */}
                {uniqueScores.sort((a,b) => (b.score/b.total) - (a.score/a.total)).map((s, i) => {
                  const pct = Math.round(s.score / s.total * 100);
                  const title = (s.quiz_id && ((typeof titleOf === "function" && titleOf(s.quiz_id)) || PROGRAM_TITLE(s.quiz_id))) || "Тест";
                  return (
                    <div key={i} data-player-test="" style={{ ...T.modCard, marginBottom:8, padding:"10px 14px", flexDirection:"column", alignItems:"stretch", gap:4 }}>
                      <div style={{ display:"flex", justifyContent:"space-between" }}>
                        <div data-score-title="" style={{ color: T.modTitle?.color || CREAM, fontSize:12.5, fontWeight:"bold", flex:1, marginRight:8 }}>{title}</div>
                        <div style={{ color: pct === 100 ? GREEN : pct >= 70 ? GOLD : RED, fontSize:14, fontWeight:"bold" }}>{pct}%</div>
                      </div>
                      <div style={{ color: T.modSub?.color || BROWN, fontSize:11 }}>{[s.role ? roleNames[s.role] || s.role : "", `${s.score} из ${s.total} верно`, scoreDate(s.updated_at)].filter(Boolean).join(" · ")}</div>
                      <div style={{ height:3, background:"rgba(255,255,255,0.08)", borderRadius:3, marginTop:2 }}>
                        <div style={{ height:3, width:`${pct}%`, background: pct === 100 ? GREEN : pct >= 70 ? GOLD : RED, borderRadius:3 }} />
                      </div>
                    </div>
                  );
                })}
              </>
            )}

            {uniqueLessonCount === 0 && uniqueScores.length === 0 && (
              <div style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:6, color: T.modSub?.color || BROWN, padding:"30px 0", fontSize:14 }}>
                {UI_SVG.inbox(goldOf(T), 15)} Пока нет данных
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export // «Управление данными»: поиск, фильтры, строки со свайпом и лист действий (правка 182)
function PlayersManager({ players, scores, T, a11y, onResetPlayer, onUnlockQuiz, onViewPlayer, onDeleteEmployee }) {
  const [q, setQ] = React.useState("");
  const [tab, setTab] = React.useState("all");        // all | new | sleep
  const [sheet, setSheet] = React.useState(null);     // { p, stat }
  const [showPeek] = React.useState(() => { try { const k = "sa_admin_swipe_seen"; if (localStorage.getItem(k)) return false; localStorage.setItem(k, "1"); return true; } catch (e) { return false; } });

  // сводка по каждому: тестов, средний балл, дней с последнего результата
  const statOf = React.useCallback((p) => {
    const mine = (scores || []).filter(s => s.name === p.name && (s.surname || "") === (p.surname || ""));
    const byQuiz = [...new Map(mine.map(s => [s.quiz_id, s])).values()];
    const avg = byQuiz.length ? Math.round(byQuiz.reduce((a, s) => a + (s.pct || 0), 0) / byQuiz.length) : 0;
    const last = mine.reduce((a, s) => Math.max(a, new Date(s.updated_at || 0).getTime() || 0), 0);
    return { tests: byQuiz.length, avg, days: last ? Math.floor((Date.now() - last) / 86400000) : 999 };
  }, [scores]);

  const rows = React.useMemo(() => {
    const needle = q.trim().toLowerCase().replace(/ё/g, "е");
    return players.map(p => ({ p, stat: statOf(p) }))
      .filter(({ p, stat }) => {
        if (needle && !`${p.name} ${p.surname}`.toLowerCase().replace(/ё/g, "е").includes(needle)) return false;
        if (tab === "new") return stat.tests === 0;
        if (tab === "sleep") return stat.tests > 0 && stat.days >= 14;
        return true;
      })
      .sort((a, b) => (a.stat.tests === 0 ? -1 : 0) - (b.stat.tests === 0 ? -1 : 0) || b.stat.days - a.stat.days);
  }, [players, q, tab, statOf]);

  const chip = (id, label) => (
    <button key={id} onClick={() => setTab(id)} style={{ fontFamily: "Georgia, serif", fontSize: 11.5, padding: "5px 11px", borderRadius: 10, cursor: "pointer",
      color: tab === id ? (a11y ? "#2A1F0E" : "#1A1008") : T.modSub.color,   // v230 (Доп. 556): в «Для чтения» светлые буквы на золоте — контраст 1,8
      background: tab === id ? pcss("linear-gradient(180deg, #D9BE84, #C8A96E)") : "transparent",
      border: `1px solid ${tab === id ? "transparent" : (a11y ? pcolor("rgba(139,106,48,0.22)") : pcolor("rgba(200,169,110,0.22)"))}` }}>{label}</button>
  );

  return (
    <>
      <div style={{ ...labelStyle(13), color: T.modSub.color, margin: "16px 0 8px" }}>
        Управление данными · {players.length}
      </div>
      <input value={q} onChange={e => setQ(e.target.value)} placeholder="Найти сотрудника"
        style={{ width: "100%", boxSizing: "border-box", padding: "10px 13px", borderRadius: 13, marginBottom: 8, outline: "none",
          fontFamily: "Georgia, serif", fontSize: 13.5, color: T.modTitle.color,
          background: a11y ? "rgba(255,252,245,0.8)" : bsurf("rgba(20,14,6,0.5)"),
          border: `1px solid ${a11y ? pcolor("rgba(139,106,48,0.24)") : pcolor("rgba(200,169,110,0.22)")}` }} {...SEARCH_ATTRS} />
      <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
        {chip("all", "Все")}{chip("new", "Не начали")}{chip("sleep", "Уснули")}
      </div>
      {rows.length ? rows.map(({ p, stat }, i) => (
        <PlayerRow key={`${p.name}|${p.surname}|${i}`} p={p} stat={stat} T={T} a11y={a11y} peek={i === 0 && showPeek}
          onResetPlayer={onResetPlayer} onUnlockQuiz={onUnlockQuiz} onViewPlayer={onViewPlayer} onDeleteEmployee={onDeleteEmployee}
          openMenu={(pp, ss) => setSheet({ p: pp, stat: ss })} />
      )) : <div style={{ color: T.modSub.color, fontSize: 13, textAlign: "center", padding: "18px 0" }}>Никого не нашлось</div>}
      <div style={{ color: T.modSub.color, fontSize: 11, textAlign: "center", padding: "6px 0 2px" }}>
        свайп строки влево: тесты и сброс · в «⋯» всё остальное
      </div>
      {sheet ? <PlayerSheet p={sheet.p} stat={sheet.stat} T={T} a11y={a11y} onClose={() => setSheet(null)}
        onResetPlayer={onResetPlayer} onUnlockQuiz={onUnlockQuiz} onViewPlayer={onViewPlayer} onDeleteEmployee={onDeleteEmployee} /> : null}
    </>
  );
}

// Должности и склонение — для строки сотрудника (правка 182)
const POSITION_RU = POSITION_LABEL;   // v59: один словарь должностей (data/positions.js)
const kk = (n, one, few, many) => {
  const a = Math.abs(n) % 100, b = a % 10;
  return a > 10 && a < 20 ? many : b > 1 && b < 5 ? few : b === 1 ? one : many;
};

// Строка сотрудника в «Управлении данными» (правка 182). Было: три крупные кнопки на
// каждого — три человека на экран и много красного. Стало: строка со сводкой, свайп
// влево открывает два частых действия, «⋯» — полный список с подтверждениями.
function PlayerRow({ p, stat, T, a11y, peek, onResetPlayer, onUnlockQuiz, onViewPlayer, onDeleteEmployee, openMenu }) {
  const OPEN = 152;
  // В наборе «морозного льда» только акценты; цвет текста берём у темы приложения,
  // иначе он остаётся пустым и браузер рисует чёрным (правка 187)
  const C = { ...tones(a11y), text: T.modTitle.color, muted: T.modSub.color };
  // мелкие подписи в светлой теме: акцентные цвета на своих подложках дают 3,3–3,5
  const L = a11y ? { good: "#1F5636", mid: pcolor("#6B4E14"), bad: "#8A3A22" } : { good: C.good, mid: C.mid, bad: C.bad };
  const ref = React.useRef(null);
  const st = React.useRef({ x0: 0, cur: 0, start: 0, moved: false });
  const [ask, setAsk] = React.useState(false);
  const [done, setDone] = React.useState(null);

  // двигаем строку напрямую: без перерисовки на каждое движение пальца — отсюда плавность
  const setX = React.useCallback((x, animate) => {
    const el = ref.current; if (!el) return;
    el.style.transition = animate ? "transform .3s cubic-bezier(.22,.9,.28,1)" : "none";
    el.style.transform = `translateX(${x}px)`;
    el.style.boxShadow = x < -8 ? "0 8px 22px rgba(0,0,0,0.35)" : "none";
    st.current.cur = x;
  }, []);

  React.useEffect(() => {                                   // подсказка жестом — один раз
    if (!peek) return;
    st.current.peek = [setTimeout(() => setX(-62, true), 500), setTimeout(() => setX(0, true), 1350)];
    return () => (st.current.peek || []).forEach(clearTimeout);
  }, [peek, setX]);
  // палец важнее подсказки: коснулись — подсказка сразу отменяется, иначе её анимация
  // возвращает строку на место прямо во время жеста (правка 186)
  const stopPeek = () => { (st.current.peek || []).forEach(clearTimeout); st.current.peek = []; };

  const start = (e) => {
    const t = e.touches ? e.touches[0] : e;
    stopPeek();
    st.current.active = true;                                  // без этого строка ехала уже от наведения мышью
    st.current.start = t.clientX; st.current.x0 = st.current.cur; st.current.moved = false;
    // захват жеста: строка уезжает из-под пальца, и без этого движения до неё не доходят
    try { if (e.pointerId != null && ref.current && ref.current.setPointerCapture) ref.current.setPointerCapture(e.pointerId); } catch (err) {}
  };
  const move = (e) => {
    if (!st.current.active) return;
    const t = e.touches ? e.touches[0] : e; const d = t.clientX - st.current.start;
    if (!st.current.moved && Math.abs(d) < 6) return;
    st.current.moved = true;
    const x = st.current.x0 + d;
    setX(x > 0 ? x * 0.25 : Math.max(-OPEN - 22, x), false);   // вправо — тугая резинка
  };
  const end = (e) => {
    if (!st.current.active) return;
    st.current.active = false;
    try { if (e && e.pointerId != null && ref.current && ref.current.releasePointerCapture) ref.current.releasePointerCapture(e.pointerId); } catch (err) {}
    if (!st.current.moved) { setX(0, true); setAsk(false); onViewPlayer && onViewPlayer(p); return; }
    const opened = st.current.cur < -OPEN / 2;
    setX(opened ? -OPEN : 0, true);
    if (!opened) setAsk(false);
  };

  const tone = stat.tests === 0 ? "bad" : stat.avg >= 90 ? "good" : "mid";
  const sub = stat.tests === 0 ? "не начинал" : `${stat.tests} ${kk(stat.tests, "тест", "теста", "тестов")} · ${stat.avg}%`;
  // v73: «новый» — подпись (курсив); «14 дн.» — мера времени, остаётся моноширинной (num)
  const badge = stat.tests === 0 ? { t: "новый", c: L.mid } : stat.days >= 14 ? { t: `${stat.days} дн.`, c: L.bad, num: true } : null;

  if (done) return (
    <div style={glass(C, a11y, { marginBottom: 7, padding: "14px 16px", color: C.muted, fontSize: 13, fontFamily: "Georgia, serif" })}>{done}</div>
  );

  return (
    <div style={{ position: "relative", marginBottom: 7, height: 64, touchAction: "pan-y", borderRadius: 18, overflow: "hidden" }}>
      <div style={{ position: "absolute", inset: 0, display: "flex", justifyContent: "flex-end" }}>
        <div onClick={() => { onUnlockQuiz && onUnlockQuiz(p.name, p.surname); setX(0, true); }} {...onActivate(() => { onUnlockQuiz && onUnlockQuiz(p.name, p.surname); setX(0, true); })}
          style={{ width: 76, display: "grid", placeItems: "center", cursor: "pointer", gap: 3,
            background: a11y ? "rgba(79,122,88,0.16)" : "rgba(143,184,144,0.18)", color: L.good, fontFamily: "Georgia, serif", fontSize: 13 }}>
          {UI_SVG.lockOpen(L.good, 15)}<span>Тесты</span>
        </div>
        <div onClick={() => { if (ask) { onResetPlayer && onResetPlayer(p.name, p.surname); setDone("Прогресс сброшен ✓"); } else setAsk(true); }}
          {...onActivate(() => { if (ask) { onResetPlayer && onResetPlayer(p.name, p.surname); setDone("Прогресс сброшен ✓"); } else setAsk(true); })}
          style={{ width: 76, display: "grid", placeItems: "center", cursor: "pointer", gap: 3,
            background: ask ? (a11y ? "rgba(168,68,52,0.22)" : "rgba(217,136,120,0.32)") : (a11y ? pcolor("rgba(168,124,40,0.18)") : pcolor("rgba(224,178,90,0.20)")),
            color: ask ? L.bad : L.mid, fontFamily: "Georgia, serif", fontSize: 13 }}>
          {ask ? <span style={{ fontSize: 13.5 }}>Точно?</span> : <><span style={{ fontSize: 15 }}>↺</span><span>Сброс</span></>}
        </div>
      </div>
      {/* только «указатель»: он покрывает и палец, и мышь. Раньше рядом висели ещё
          события касания — два потока сбивали начальную точку и давали рывки */}
      <div ref={ref} data-row="player" onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={() => { st.current.active = false; setX(0, true); }}
        style={{ ...glass(C, a11y, { borderRadius: 18 }), position: "absolute", inset: 0, display: "flex", alignItems: "center", gap: 11,
          padding: "0 12px", cursor: "pointer", WebkitBackdropFilter: "blur(14px)", backdropFilter: "blur(14px)",
          background: a11y ? "linear-gradient(180deg, rgba(255,252,244,0.86), rgba(246,236,214,0.9))"
                           : bsurf("linear-gradient(180deg, rgba(58,46,26,0.72), rgba(32,25,14,0.82))") }}>
        <Avatar who={`${p.name} ${p.surname}`} rest={p.restaurant} size={38} tone={tone === "good" ? null : tone} a11y={a11y} zoom={false} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ color: C.text, fontFamily: "Georgia, serif", fontSize: 14.5, fontWeight: "bold", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.name} {p.surname}</div>
          <div style={{ color: C.muted, fontSize: 11.5, marginTop: 2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {POSITION_RU[p.position] || "Сотрудник"} · {sub}
          </div>
        </div>
        {badge ? <span style={{ ...(badge.num ? { fontFamily: "monospace", fontSize: 10.5, letterSpacing: 1, padding: "3px 7px" } : { ...labelStyle(13), padding: "2px 7px" }), borderRadius: 7,
          color: badge.c, background: `${badge.c}1f`, border: `1px solid ${badge.c}4d`, flexShrink: 0 }}>{badge.t}</span> : null}
        <button onClick={(e) => { e.stopPropagation(); setX(0, true); openMenu(p, stat); }} aria-label="Ещё"
          onPointerDown={(e) => e.stopPropagation()} onPointerMove={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()} onTouchMove={(e) => e.stopPropagation()} onTouchEnd={(e) => e.stopPropagation()}
          style={{ background: "none", border: "none", cursor: "pointer", color: C.muted, fontSize: 19, padding: "0 4px", letterSpacing: 1 }}>⋯</button>
      </div>
    </div>
  );
}

// Лист действий по сотруднику — всплывающая карточка «морозный лёд» (правка 186)
function PlayerSheet({ p, stat, T, a11y, onClose, onResetPlayer, onUnlockQuiz, onViewPlayer, onDeleteEmployee }) {
  // В наборе «морозного льда» только акценты; цвет текста берём у темы приложения,
  // иначе он остаётся пустым и браузер рисует чёрным (правка 187)
  const C = { ...tones(a11y), text: T.modTitle.color, muted: T.modSub.color };
  // мелкие подписи в светлой теме: акцентные цвета на своих подложках дают 3,3–3,5
  const L = a11y ? { good: "#1F5636", mid: pcolor("#6B4E14"), bad: "#8A3A22" } : { good: C.good, mid: C.mid, bad: C.bad };
  const [ask, setAsk] = React.useState(null);        // null | "reset" | "del"
  const [note, setNote] = React.useState(null);
  const [shown, setShown] = React.useState(false);
  React.useEffect(() => { const t = setTimeout(() => setShown(true), 10); return () => clearTimeout(t); }, []);

  const item = (icon, label, color, onClick) => (
    <div onClick={onClick} {...onActivate(onClick)}
      style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 14px", cursor: "pointer",
        borderTop: `1px solid ${a11y ? pcolor("rgba(107,78,20,0.13)") : pcolor("rgba(214,178,102,0.13)")}`, color, fontFamily: "Georgia, serif", fontSize: 15 }}>
      <span style={{ width: 20, display: "grid", placeItems: "center" }}>{icon}</span>{label}
    </div>
  );

  return createPortal((
    <div onClick={onClose} style={{ position: "fixed", inset: 0, zIndex: 5000, display: "grid", placeItems: "center", padding: "var(--sa-st, 0px) 14px 0",
      // в светлой теме вуаль тёплая и мягкая: тёмная просвечивала сквозь карточку и делала её серой (правка 188)
      background: shown ? (a11y ? "rgba(74,54,24,0.26)" : bsurf("rgba(10,8,4,0.5)")) : "rgba(10,8,4,0)",
      WebkitBackdropFilter: shown ? "blur(7px)" : "blur(0px)", backdropFilter: shown ? "blur(7px)" : "blur(0px)",
      transition: "background .22s ease, backdrop-filter .22s ease" }}>
      <div onClick={(e) => e.stopPropagation()}
        style={{ ...glass(C, a11y, { borderRadius: 22 }), width: "100%", maxWidth: 360, padding: 6, overflow: "hidden",
          WebkitBackdropFilter: "blur(26px)", backdropFilter: "blur(26px)",
          background: a11y ? "linear-gradient(180deg, rgba(255,253,249,0.97), rgba(250,244,231,0.95))"
                           : bsurf("linear-gradient(180deg, rgba(62,50,30,0.72), rgba(28,22,13,0.78))"),
          border: `1px solid ${a11y ? pcolor("rgba(139,106,48,0.28)") : pcolor("rgba(214,178,102,0.22)")}`,
          boxShadow: a11y ? pcss("0 20px 48px rgba(86,58,18,0.30), inset 0 1px 0 rgba(255,255,255,0.96)")
                          : pcss("0 20px 48px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,236,190,0.14)"),
          transform: shown ? "translateY(0) scale(1)" : "translateY(14px) scale(0.97)", opacity: shown ? 1 : 0,
          transition: "transform .26s cubic-bezier(.2,.9,.3,1), opacity .2s ease" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 11, padding: "12px 12px 10px" }}>
          <Avatar who={`${p.name} ${p.surname}`} rest={p.restaurant} size={40} tone={stat.tests === 0 ? "bad" : null} a11y={a11y} />
          <div style={{ minWidth: 0 }}>
            <div style={{ color: C.text, fontSize: 15.5, fontWeight: "bold", fontFamily: "Georgia, serif" }}>{p.name} {p.surname}</div>
            <div style={{ color: C.muted, fontSize: 11.5, marginTop: 2 }}>
              {POSITION_RU[p.position] || "Сотрудник"} · {p.restaurant}{stat.tests ? ` · ${stat.tests} ${kk(stat.tests, "тест", "теста", "тестов")} · ${stat.avg}%` : " · не начинал"}
            </div>
          </div>
        </div>
        {note ? <div style={{ color: C.muted, fontSize: 13.5, padding: "16px 12px", textAlign: "center", fontFamily: "Georgia, serif" }}>{note}</div> : (<>
          {item(UI_SVG.barChart(C.gold || GOLD, 16), "Карточка обучения", C.text, () => { onClose(); onViewPlayer && onViewPlayer(p); })}
          {onUnlockQuiz ? item(UI_SVG.lockOpen(C.good, 16), "Разблокировать тесты", C.text, () => { onUnlockQuiz(p.name, p.surname); onClose(); }) : null}
          {ask === "reset"
            ? item(<span style={{ color: C.bad }}>↺</span>, "Точно сбросить прогресс?", C.bad, () => { onResetPlayer && onResetPlayer(p.name, p.surname); setNote("Прогресс сброшен ✓"); })
            : item(<span style={{ color: C.mid }}>↺</span>, "Сбросить прогресс", C.mid, () => setAsk("reset"))}
          {onDeleteEmployee ? (ask === "del"
            ? item(UI_SVG.trash(C.bad, 16), "Точно удалить? Это навсегда", C.bad, async () => { setNote("Удаляю…"); const r = await onDeleteEmployee(p.name, p.surname); setNote(r && r.ok === false ? `Не удалось: ${r.error || "сервер отказал"}` : "Сотрудник удалён ✓"); })
            : item(UI_SVG.trash(C.bad, 16), "Удалить сотрудника", C.bad, () => setAsk("del"))) : null}
        </>)}
        {/* v32: «Закрыть» нажимает и кнопка «Назад» Telegram (раньше она уводила с экрана) */}
        <div onClick={onClose} {...onActivate(onClose)} data-sa-back=""
          style={{ textAlign: "center", padding: "13px 0 11px", marginTop: 4, color: C.muted, fontSize: 14.5, cursor: "pointer", fontFamily: "Georgia, serif",
            borderTop: `1px solid ${a11y ? pcolor("rgba(107,78,20,0.13)") : pcolor("rgba(214,178,102,0.13)")}` }}>Закрыть</div>
      </div>
    </div>
  ), document.body);
}

export function StatsScreen({ T, a11y, profile, scores, completedRoles, completed, quizDone = {}, examResults = {}, practiceStars, allProfiles = [], onBack, onResetPlayer, onUnlockQuiz, onViewPlayer, onDeleteEmployee, onStart = null }) {
  useAllModules();   // v79: звание из книги отзывов и «N стр.» — по программе всех ролей
  const ROLE_ORDER = ["seasonal", "core", "manager", "service_manager"];
  const STAT_ROLES = ["spg", "bar", ...ROLE_ORDER]; // хостес — параллельный трек, в статистике тоже показываем
  const roleLabel = ROLE_LABEL, roleColor = ROLE_COLOR;   // v59: названия и цвета ролей — data/roles.js

  const myScores = scores.filter(s => s.name === profile?.name && s.surname === profile?.surname);
  const totalTests = myScores.length;
  const avgScore = totalTests > 0 ? Math.round(myScores.reduce((s, x) => s + x.pct, 0) / totalTests) : 0;
  const perfect = myScores.filter(s => s.pct === 100).length;
  const myStars = Object.values(practiceStars[`${profile?.name}|${profile?.surname}`] || {}).reduce((a, b) => a + b, 0);
  const rolesCompleted = STAT_ROLES.filter(r => completedRoles.has(r)).length;   // v59 (Доп. 372): считаем все шесть треков — хостес и бар тоже (было «из 4»)

  const completedLessons = Object.keys(completed || {}).length;
  // v58 (Доп. 371): ещё ничего не пройдено — вместо шести нулей подсказка, с чего начать, и кнопка к первому уроку
  const empty = totalTests === 0 && completedLessons === 0 && !myStars && !Object.keys(quizDone || {}).length;
  // Подсказка: шаг 1 — звание под именем, шаг 2 — плитка «Ролей завершено».
  // a11y в этом экране нет — только T.a11y (см. правку 106). v58: пока пусто — подсказка ждёт (плиток нет).
  const [stHint, stHintDone] = useHintOnce("stats", !empty);
  const [stStep, setStStep] = React.useState(0);
  const stSteps = hintsFor("stats");
  const stRefRank = React.useRef(null);
  const stRefRoles = React.useRef(null);

  return (
    <div style={T.screen}>
      <div style={{ ...T.lessHead, justifyContent:"space-between" }}>
        <button className="sa-hit" style={T.backBtn2} data-lens="back" aria-label="Вернуться" onClick={onBack}>‹</button>
        <div style={{ ...T.lessHeadTitle, display:"flex", alignItems:"center", gap:8 }}>{UI_SVG.chartLine(goldOf(T), 18)} Моя статистика</div>
        <div style={{ width:24 }} />
      </div>
      {stHint && stSteps.length ? (
        <HintBubble a11y={!!T.a11y} text={stSteps[stStep]} arrow="up"
          anchorRef={stStep === 0 ? stRefRank : stRefRoles}
          step={stStep + 1} total={stSteps.length}
          onNext={stStep >= stSteps.length - 1 ? null : () => setStStep(v => v + 1)}
          onClose={stHintDone} />
      ) : null}

      <div style={{ flex:1, overflowY:"auto", padding:"12px 16px" }}>

        {/* Профиль */}
        <div data-lens-card="" style={{ ...T.modCard, marginBottom:12, gap:12 }}>
          <div data-lens="disc" style={{ width:48, height:48, borderRadius:"50%", background:pcolor("rgba(200,160,80,0.15)"), display:"flex", alignItems:"center", justifyContent:"center", fontSize:21, fontWeight:"bold", color: goldText(a11y), fontFamily:"Georgia, serif", flexShrink:0, position:"relative" }}>
            {profile?.is_admin ? UI_SVG.crown(goldOf(T), 24) : `${profile?.name?.[0]}${(profile?.surname||"")[0]||""}`.toUpperCase()}
            {profile ? <FaceImg who={{ id: profile.id }} zoom /> : null}
          </div>
          <div>
            <div style={{ ...T.modTitle }}>{`${profile?.name || ""} ${profile?.surname || ""}`}</div>
            <div style={{ color:T.modSub.color, fontSize:12.5 }}>{profile?.restaurant}</div>
            {/* Звание из Книги отзывов */}
            {(() => { const bs = bookStats(MODULES, completed, quizDone, examResults); return (
              <div ref={stRefRank} style={{ display:"inline-flex", alignItems:"center", gap:4, marginTop:4, border:`1px solid ${GOLD}55`, background:pcolor("rgba(200,169,110,0.08)"), borderRadius:12, padding:"3px 9px" }}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={goldOf(T)} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/><path d="M2 2l7.6 7.6"/><circle cx="11" cy="11" r="1.6"/></svg>
                <span style={{ color: goldText(a11y), fontSize:11, fontWeight:"bold" }}>{bs.rank.label}</span>
                <span style={{ color:T.modSub.color, fontSize:10.5 }}>· {bs.pages} стр.</span>
              </div>
            ); })()}
          </div>
        </div>

        {empty ? (
          <div data-stats-empty="" data-lens-card="" style={{ ...T.modCard, flexDirection:"column", alignItems:"center", textAlign:"center", gap:8, padding:"22px 18px", marginBottom:12 }}>
            <div style={{ display:"flex", justifyContent:"center" }}>{UI_SVG.chartLine(goldOf(T), 34)}</div>
            <div style={{ ...T.modTitle }}>Здесь появятся твои баллы</div>
            <div style={{ color:T.modSub.color, fontSize:13.5, lineHeight:1.55, maxWidth:300 }}>Пройди первый урок, и здесь появятся средний балл, тесты и прогресс по ролям.</div>
            {onStart ? (
              <button type="button" data-stats-start="" className="sa-btn" onClick={onStart} data-lens-btn="main" style={{ marginTop:6, padding:"12px 22px", borderRadius:14, border:"none",
                fontSize:15, fontFamily:"Georgia, serif", fontWeight:"bold", color:"#fff", cursor:"pointer",
                background:pcss("linear-gradient(135deg, #C8A96E 0%, #7A5D2A 100%)"), boxShadow:pcss("0 4px 14px rgba(200,160,80,0.22)") }}>К первому уроку</button>
            ) : null}
          </div>
        ) : null}

        {/* Ключевые цифры */}
        {!empty ? <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8, marginBottom:12 }}>
          {[
            { label:"Средний балл", value:`${avgScore}%`, icon:"target", color: goldText(a11y) },
            { label:"Тестов пройдено", value:totalTests, icon:"quiz", color:"#7C9E87" },
            { label:"На 100%", value:perfect, icon:"diamond", color:"#8B7BAB" },
            { label:"Звёзды практики", value: myStars, icon:"star", color:pcolor("#E8A020"), ink: a11y ? pcolor("#8F5D0C") : null },   // v260: число в светлой теме — тёмным янтарём (было 1,8:1)
            { label:"Уроков пройдено", value:completedLessons, icon:"book", color:"#7B8FAB" },
            { label:"Ролей завершено", value:`${rolesCompleted}/${STAT_ROLES.length}`, icon:"gradcap", color: goldText(a11y) },
          ].map((s, i) => (
            <div key={i} ref={s.label === "Ролей завершено" ? stRefRoles : undefined} data-lens-edge="" style={{ ...T.modCard, flexDirection:"column", gap:4, padding:"12px 14px" }}>
              <div style={{ display:"flex", alignItems:"center", height:24 }}>{UI_SVG[s.icon] ? UI_SVG[s.icon](s.color, 22) : s.icon}</div>
              <div style={{ color: s.ink || inkOf(s.color, a11y), fontSize: T.modSub?.fontSize ? T.modSub.fontSize + 10 : 20, fontWeight:"bold", fontFamily:"Georgia, serif" }}>{s.value}</div>
              <div style={{ color:T.modSub.color, fontSize: T.modSub?.fontSize || 15 }}>{s.label}</div>
            </div>
          ))}
        </div> : null}

        {/* Прогресс по ролям */}
        <div style={{ ...labelStyle(13), color:T.modSub.color, marginBottom:8 }}>Прогресс по ролям</div>
        {STAT_ROLES.map(r => {
          const roleScores = myScores.filter(s => s.role === r);
          const avg = roleScores.length > 0 ? Math.round(roleScores.reduce((s, x) => s + x.pct, 0) / roleScores.length) : 0;
          const done = completedRoles.has(r) && roleScores.length > 0;
          const roleAllIds = new Set(programOf(r).flatMap(m => m.lessons.filter(l => l.type !== "result").map(l => l.id)));
          const roleQuizIds = new Set(programOf(r).flatMap(m => m.lessons.filter(l => l.type === "quiz").map(l => l.id)));
          const lessonDone = Object.keys(completed).filter(k => completed[k] && roleAllIds.has(k) && !roleQuizIds.has(k)).length;
          const quizzesDone = Object.keys(quizDone).filter(k => quizDone[k] && roleQuizIds.has(k)).length;
          const totalDone = lessonDone + quizzesDone;
          const lessonTotal = roleAllIds.size;
          const lessonPct = lessonTotal > 0 ? Math.round((totalDone / lessonTotal) * 100) : 0;
          const displayPct = lessonPct;
          const hasAnyProgress = totalDone > 0;
          // v258 (Доп. 584): data-dim — в «Пастели» карточка «Не начато» остаётся сплошной, бледнее только её содержимое
          return (
            <div key={r} data-lens-card="" style={{ ...T.modCard, marginBottom:8, gap:12, opacity: done || hasAnyProgress ? 1 : 0.4 }} data-dim={done || hasAnyProgress ? undefined : ""}>
              <div style={{ flexShrink:0, display:"flex", alignItems:"center" }}>{ROLE_SVG[r] ? ROLE_SVG[r](roleColor[r], 24) : null}</div>
              <div style={{ flex:1 }}>
                <div style={{ display:"flex", justifyContent:"space-between", marginBottom:6 }}>
                  <div style={{ ...T.modTitle, fontSize: T.modTitle?.fontSize || 17 }}>{roleLabel[r]}</div>
                  <div style={{ color: inkOf(roleColor[r], a11y), fontSize: T.modSub?.fontSize || 15, fontWeight:"bold" }}>
                    {done ? "✓ Завершено" : hasAnyProgress ? `${displayPct}%` : "Не начато"}
                  </div>
                </div>
                <div data-prog="" style={{ height:4, background:T.progBar.background, borderRadius:3, overflow:"hidden" }}>
                  <div style={{ width:`${displayPct}%`, height:"100%", background:roleColor[r], borderRadius:3, transition:"width 0.5s" }} />
                </div>
                <div style={{ color:T.modSub.color, fontSize: T.modSub?.fontSize || 15, marginTop:4 }}>{totalDone} из {lessonTotal} · {roleScores.length} {kk(roleScores.length, "тест пройден", "теста пройдено", "тестов пройдено")}</div>
              </div>
            </div>
          );
        })}

        {/* Последние результаты */}
        {myScores.length > 0 && (
          <>
            <div style={{ ...labelStyle(13), color:T.modSub.color, margin:"12px 0 8px" }}>Последние тесты</div>
            {/* v165 (Доп. 490): у теста видно название (с сервера оно не приходит — App подставляет из программы), а карточка
                стоит во всю ширину: раньше её строки жались к середине, и полоска результата выходила нулевой ширины */}
            {[...myScores].reverse().slice(0, 5).map((s, i) => (
              <div key={i} data-last-test="" style={{ ...T.lessCard, marginBottom:8, flexDirection:"column", alignItems:"stretch", gap:4 }}>
                <div style={{ display:"flex", justifyContent:"space-between" }}>
                  <div data-score-title="" style={{ ...T.lessTitle, fontSize:12.5, flex:1, marginRight:8 }}>{s.quizTitle || "Тест"}</div>
                  <div style={{ color: a11y ? (s.pct>=80?"#2F7A4F":s.pct>=50?pcolor("#8A6414"):"#A4452A") : (s.pct>=80?"#81C784":s.pct>=50?GOLD:"#E07878"), fontWeight:"bold" }}>{s.pct}%</div>
                </div>
                <div style={{ color:T.modSub.color, fontSize:11 }}>{[roleLabel[s.role], s.date].filter(Boolean).join(" · ")}</div>
                <div data-prog="" style={{ height:3, background:T.progBar.background, borderRadius:3, overflow:"hidden" }}>
                  <div style={{ width:`${s.pct}%`, height:"100%", background: s.pct>=80?"#81C784":s.pct>=50?GOLD:"#E07878" }} />
                </div>
              </div>
            ))}
          </>
        )}

        {myScores.length === 0 && !empty && (
          <div style={{ textAlign:"center", padding:"32px 0", color:T.modSub.color }}>
            <div style={{ marginBottom:8, display:"flex", justifyContent:"center" }}>{UI_SVG.inbox(goldOf(T), 40)}</div>
            <div>Пока нет результатов</div>
            <div style={{ fontSize:12.5, marginTop:4 }}>Результат появится после первого теста</div>
          </div>
        )}

        {/* Сброс статистики — только для админа */}
        {onResetPlayer && (() => {
          const profilePlayers = allProfiles.map(p => ({ name: p.name, surname: p.surname || "", restaurant: p.restaurant || "", position: p.position || "waiter" }));
          const scorePlayers = [...new Map(scores.map(s => [`${s.name}|${s.surname}`, s])).values()];
          const allKeys = new Set([...profilePlayers.map(p => `${p.name}|${p.surname}`), ...scorePlayers.map(p => `${p.name}|${p.surname}`)]);
          const players = [...allKeys].map(key => scorePlayers.find(p => `${p.name}|${p.surname}` === key) || profilePlayers.find(p => `${p.name}|${p.surname}` === key)).filter(Boolean);
          // Правки 182–188 (версия владельца 09-24g): список со свайпом, поиском, фильтрами и
          // карточкой действий — PlayersManager ниже в этом файле
          return players.length > 0 ? (
            <PlayersManager players={players} scores={scores} T={T} a11y={a11y}
              onResetPlayer={onResetPlayer} onUnlockQuiz={onUnlockQuiz} onViewPlayer={onViewPlayer} onDeleteEmployee={onDeleteEmployee} />
          ) : null;
        })()}
      </div>
    </div>
  );
}

export const PS = {
  fieldBase: { width:"100%", padding:"14px 16px", borderRadius:14, color:"#EFE4C8", fontSize:14, fontFamily:"Georgia, serif", outline:"none", boxSizing:"border-box", transition:"all 0.25s ease" },
  fieldNormal: { border:pcss("1px solid rgba(180,138,55,0.45)"), borderTop:pcss("1px solid rgba(210,165,65,0.38)"), background:bsurf("linear-gradient(155deg, rgba(55,40,16,0.65) 0%, rgba(38,26,10,0.55) 100%)"), boxShadow:pcss("0 4px 14px rgba(0,0,0,0.3), 0 1px 0 rgba(200,160,60,0.14) inset") },
  fieldFocus:  { border:pcss("1px solid rgba(200,160,80,0.6)"), borderTop:pcss("1px solid rgba(220,175,75,0.7)"), background:bsurf("linear-gradient(155deg, rgba(58,42,16,0.7) 0%, rgba(40,28,8,0.6) 100%)"), boxShadow:pcss("0 0 0 3px rgba(200,160,80,0.1), 0 4px 14px rgba(0,0,0,0.3), 0 1px 0 rgba(200,160,60,0.15) inset") },
  lblEmpty:  { ...labelStyle(13), color:"#8A7055",             marginBottom:6, display:"block" },
  lblFilled: { ...labelStyle(13), color:pcolor("rgba(220,175,80,1.0)"), marginBottom:6, display:"block" },
};

export function ProfileScreen({ onDone, T }) {
  const [name, setName] = React.useState("");
  const [surname, setSurname] = React.useState("");
  const [restaurant, setRestaurant] = React.useState("");
  const [position, setPosition] = React.useState("");
  const [showPositionSheet, setShowPositionSheet] = React.useState(false);
  const positionRef = React.useRef(null);
  const [saving, setSaving] = React.useState(false);
  const [done, setDone] = React.useState(false);
  const [focusedField, setFocusedField] = React.useState(null);

  const isAdminLogin = name.trim() === "RomanPersAdmin";
  const isValid = name.trim().length >= 2 && (isAdminLogin || surname.trim().length >= 2) && restaurant.trim().length >= 2 && position !== "";

  const handleSave = React.useCallback(async () => {
    if (!isValid || saving) return;
    setSaving(true);
    const p = { name: name.trim(), surname: name.trim() === "RomanPersAdmin" ? "" : surname.trim(), restaurant: restaurant.trim(), position };
    try { localStorage.setItem("sa_profile", JSON.stringify(p)); } catch(e) {}
    // Профиль на сервере создаёт руководитель (вход по коду): прямую запись в таблицу
    // profiles этот старый экран больше не делает — после этапа 21б она закрыта.
    setDone(true);
    setTimeout(() => onDone(p), 900);
  }, [isValid, saving, name, surname, restaurant, position, onDone]);

  // Стабильные колбэки — не пересоздаются при вводе текста
  const onFocusName       = React.useCallback(() => setFocusedField("name"),       []);
  const onFocusSurname    = React.useCallback(() => setFocusedField("surname"),    []);
  const onFocusRestaurant = React.useCallback(() => setFocusedField("restaurant"), []);
  const onBlurAll         = React.useCallback(() => setFocusedField(null),         []);
  const onChangeName       = React.useCallback(e => setName(e.target.value),       []);
  const onChangeSurname    = React.useCallback(e => setSurname(e.target.value),    []);
  const onChangeRestaurant = React.useCallback(e => setRestaurant(e.target.value), []);

  const fName       = { ...PS.fieldBase, ...(focusedField==="name"       ? PS.fieldFocus : PS.fieldNormal) };
  const fSurname    = { ...PS.fieldBase, ...(focusedField==="surname"    ? PS.fieldFocus : PS.fieldNormal) };
  const fRestaurant = { ...PS.fieldBase, ...(focusedField==="restaurant" ? PS.fieldFocus : PS.fieldNormal) };

  return (
    <div style={{ ...T.screen, background:bsurf("linear-gradient(160deg, #1A1008 0%, #1A1008 50%, #1A1008 100%)") }} className="sa-screen">

      {/* Фоновые декоративные огни */}
      <div style={{ position:"absolute", top:-80, left:-60, width:280, height:280, borderRadius:"50%",
        background:pcss("radial-gradient(circle, rgba(200,160,80,0.08) 0%, transparent 70%)"), pointerEvents:"none" }} />
      <div style={{ position:"absolute", bottom:-60, right:-40, width:220, height:220, borderRadius:"50%",
        background:"radial-gradient(circle, rgba(93,187,138,0.06) 0%, transparent 70%)", pointerEvents:"none" }} />

      <div style={{ maxWidth:430, margin:"0 auto", minHeight:"calc(100vh - var(--sa-st, 0px))", display:"flex", flexDirection:"column", overflowY:"auto" }}>

        {/* Шапка */}
        <div style={{ padding:"32px 28px 20px", textAlign:"center" }}>
          <div style={{ display:"flex", alignItems:"center", gap:12, marginBottom:24 }}>
            <div style={{ flex:1, height:1, background:pcss("linear-gradient(to right, transparent, rgba(200,160,80,0.3))") }} />
            <div style={{ ...labelStyle(13), color:pcolor("rgba(200,160,80,0.6)") }}>Service Academy</div>
            <div style={{ flex:1, height:1, background:pcss("linear-gradient(to left, transparent, rgba(200,160,80,0.3))") }} />
          </div>

          <div style={{ display:"flex", justifyContent:"center", margin:"0 auto 20px" }}>
            <img src={LOGO_SRC_DARK} alt="Service Academy" decoding="sync" style={{ width:130, height:104, objectFit:"contain", display:"block", filter:"brightness(0) saturate(100%) invert(95%) sepia(10%) saturate(400%) hue-rotate(340deg) brightness(98%)" }} />
          </div>

          <div style={{ color:CREAM, fontSize:25, fontWeight:"bold", marginBottom:8, letterSpacing:0.3 }}>
            Добро пожаловать
          </div>
          <div style={{ color:MUTED_2, fontSize:12.5, lineHeight:1.7 }}>
            Заполни данные, и результаты тестов<br/>попадут в общий рейтинг команды
          </div>
        </div>

        {/* Форма */}
        <div style={{ flex:1, padding:"0 24px 40px" }}>

          <div style={{ background:"rgba(255,250,238,0.05)", borderRadius:22, padding:"24px 20px",
            border:pcss("1px solid rgba(150,112,42,0.38)"), borderTop:pcss("1px solid rgba(215,170,68,0.46)"),
            boxShadow:pcss("0 8px 28px rgba(0,0,0,0.55), 0 2px 0 rgba(200,160,60,0.18) inset, 0 -2px 4px rgba(0,0,0,0.38) inset"), marginBottom:16 }}>

            {/* Имя */}
            <div style={{ marginBottom:16 }}>
              <label style={name.length > 0 ? PS.lblFilled : PS.lblEmpty}>Имя</label>
              <input style={fName} value={name} onChange={onChangeName} onFocus={onFocusName} onBlur={onBlurAll} maxLength={30} />
            </div>

            {/* Фамилия */}
            <div style={{ marginBottom:16 }}>
              <label style={surname.length > 0 ? PS.lblFilled : PS.lblEmpty}>Фамилия</label>
              <input style={fSurname} value={surname} onChange={onChangeSurname} onFocus={onFocusSurname} onBlur={onBlurAll} maxLength={30} />
            </div>

            <div style={{ height:1, background:pcolor("rgba(255,220,140,0.07)"), margin:"4px 0 18px" }} />

            {/* Ресторан */}
            <div style={{ marginBottom:16 }}>
              <label style={restaurant.length > 0 ? PS.lblFilled : PS.lblEmpty}>Ресторан</label>
              <input style={fRestaurant} value={restaurant} onChange={onChangeRestaurant} onFocus={onFocusRestaurant} onBlur={onBlurAll} maxLength={40} />
            </div>

            <div style={{ height:1, background:pcolor("rgba(255,220,140,0.07)"), margin:"4px 0 18px" }} />

            {/* Должность — inline раскрывающийся список */}
            <div ref={positionRef}>
              <label style={position ? PS.lblFilled : PS.lblEmpty}>Должность</label>
              <div onClick={() => {
                  const next = !showPositionSheet;
                  setShowPositionSheet(next);
                  if (next) setTimeout(() => positionRef.current?.scrollIntoView({ behavior:"smooth", block:"start" }), 50);
                }} {...onActivate(() => {
                  const next = !showPositionSheet;
                  setShowPositionSheet(next);
                  if (next) setTimeout(() => positionRef.current?.scrollIntoView({ behavior:"smooth", block:"start" }), 50);
                })}
                style={{ ...PS.fieldBase, ...(position ? PS.fieldFocus : PS.fieldNormal),
                  display:"flex", alignItems:"center", justifyContent:"space-between",
                  cursor:"pointer", userSelect:"none" }}>
                <span style={{ color: position ? CREAM : "#7A654C", fontSize:14 }}>
                  {position ? <span style={{ display:"inline-flex", alignItems:"center", gap:6 }}>{(() => { const ic = POS_SVG[position === "senior_bartender" ? "bartender" : position]; return ic ? ic(goldOf(T), 16) : null; })()}{({waiter:"Официант", hostess:"Хостес", bartender:"Бармен", senior_bartender:"Старший бармен", manager:"Менеджер", senior:"Руководящий состав"})[position]}</span> : "Выбери должность"}
                </span>
                <span style={{ color:pcolor("#C8A96E"), fontSize:14, transition:"transform 0.2s", display:"inline-block", transform: showPositionSheet ? "rotate(90deg)" : "rotate(0deg)" }}>›</span>
              </div>
              {showPositionSheet && (
                <div className="sa-fast" style={{ marginTop:8, display:"flex", flexDirection:"column", gap:6 }}>
                  {[
                    { id:"waiter",  label:"Официант",           sub:"Обслуживание гостей" },
                    { id:"hostess", label:"Хостес",             sub:"Служба приёма гостей" },
                    { id:"bartender", label:"Бармен",            sub:"Работа за барной стойкой" },
                    { id:"senior_bartender", label:"Старший бармен",  sub:"Бар: смена, качество, наставничество" },
                    { id:"manager", label:"Менеджер",            sub:"Управление залом и командой" },
                    { id:"senior",  label:"Руководящий состав", sub:"Управляющий, Директор" },
                  ].map(pos => (
                    <div key={pos.id} onClick={() => { setPosition(pos.id); setShowPositionSheet(false); }} {...onActivate(() => { setPosition(pos.id); setShowPositionSheet(false); })}
                      style={{ display:"flex", alignItems:"center", gap:12, padding:"13px 14px", borderRadius:12, cursor:"pointer",
                        background: position === pos.id ? bsurf("linear-gradient(155deg, rgba(58,42,16,0.8), rgba(40,28,8,0.7))") : bsurf("linear-gradient(155deg, rgba(40,28,10,0.5), rgba(28,18,6,0.4))"),
                        border: position === pos.id ? pcss("1px solid rgba(200,160,80,0.45)") : pcss("1px solid rgba(150,112,42,0.20)"),
                        borderTop: position === pos.id ? pcss("1px solid rgba(220,175,75,0.55)") : pcss("1px solid rgba(180,140,50,0.15)"),
                        boxShadow: position === pos.id ? pcss("0 4px 14px rgba(0,0,0,0.35), 0 1px 0 rgba(200,160,60,0.15) inset") : "0 2px 8px rgba(0,0,0,0.25)" }}>
                      <div style={{ display:"flex", alignItems:"center" }}>{POS_SVG[pos.id] ? POS_SVG[pos.id](position === pos.id ? GOLD : "#7A654C", 22) : pos.icon}</div>
                      <div style={{ flex:1 }}>
                        <div style={{ color: position === pos.id ? CREAM : "#A89880", fontSize:14, fontWeight:"bold", fontFamily:"Georgia, serif" }}>{pos.label}</div>
                        <div style={{ color:MUTED_2, fontSize:11, marginTop:2 }}>{pos.sub}</div>
                      </div>
                      {position === pos.id && <div style={{ color:GOLD, fontSize:16 }}>✓</div>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Индикатор заполнения */}
          <div style={{ display:"flex", gap:6, marginBottom:20, padding:"0 4px" }}>
            {[name, surname, restaurant, position].map((v, i) => (
              <div key={i} style={{ flex:1, height:3, borderRadius:3,
                background: v.trim().length >= 1 ? pcolor("rgba(200,160,80,0.7)") : "rgba(255,255,255,0.08)",
                transition:"background 0.3s ease" }} />
            ))}
          </div>

          {/* Кнопка */}
          <button
            onClick={handleSave}
            disabled={!isValid || saving}
            className={isValid ? "sa-btn sa-btn-pulse" : ""}
            style={{
              width:"100%", padding:"16px", borderRadius:18,
              border: isValid ? pcss("1px solid rgba(200,160,80,0.3)") : "1px solid rgba(255,255,255,0.05)",
              background: done ? "linear-gradient(155deg, rgba(60,140,80,0.5), rgba(40,100,60,0.4))" : isValid ? bsurf("linear-gradient(155deg, #3A2C10 0%, #2A1F0E 100%)") : "rgba(255,255,255,0.03)",
              color: done ? GREEN : isValid ? CREAM : "#3C3428",
              fontSize:14, fontWeight:"bold", cursor: isValid ? "pointer" : "default",
              fontFamily:"Georgia, serif", letterSpacing:0.3, transition:"all 0.3s ease",
              boxShadow: isValid && !done ? pcss("0 6px 22px rgba(0,0,0,0.4), 0 2px 0 rgba(210,170,70,0.22) inset, 0 -2px 4px rgba(0,0,0,0.38) inset") : "none",
              borderTop: isValid && !done ? pcss("1px solid rgba(220,175,75,0.50)") : "1px solid rgba(255,255,255,0.05)",
            }}>
            {done ? "✓ Добро пожаловать!" : saving ? "Сохраняем..." : "Начать обучение →"}
          </button>

          <div style={{ textAlign:"center", marginTop:20, color:"#6B5B40", fontSize:11, lineHeight:1.6 }}>
            Данные хранятся локально на устройстве<br/>и в общем рейтинге команды
          </div>
        </div>
      </div>
    </div>
  );
}

// v79 (Доп. 392): ссылка — в lib/app-url.js (App берёт её оттуда, не загружая этот экран на старте); имя экспорта прежнее
export { APP_SHARE_URL } from "../lib/app-url";

export { POS_LABELS };   // v59: должности — data/positions.js (имя экспорта прежнее, его берут «Команда» и App)
