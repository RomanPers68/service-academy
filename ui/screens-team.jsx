// ui/screens-team.jsx
// Команда (админка), вход по коду, аккаунт.
// Вынесено из ui/screens.jsx БЕЗ изменения кода (barrel-разбиение);
// публичный API остался в ui/screens.jsx — App.jsx не менялся.

import { bigText, setTextSize, tsize } from "../lib/textsize.js";   // v237 (Доп. 563): размер текста — отдельно от темы (lib/textsize.js)
import { smoothly } from "../lib/smooth.js";   // v242 (Доп. 568): тема и размер — плавно
import { pcolor, pcss } from "../lib/palette.js";   // v236 (Доп. 562): цвета в палитре сотрудника (lib/palette.js)
import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import React from "react";
import { createPortal } from "react-dom";
import { serverStage } from "../lib/server-text";   // v58 (Доп. 371)
import { SUPABASE_URL, SUPABASE_KEY, rpc, saToken, rpcSync, flushQueue, supabase } from "../lib/supabase";
import { MODULES } from "../data/modules";
import { ROLES } from "../data/roles";
import { DEMO_VENUES } from "../lib/org-model.js";   // v210: в демо — выдуманные заведения
import { GLOSSARY } from "../data/glossary";
import { DIALOGUES_DATA, MOOD_EMOJI_D, MOOD_COLORS_D, loadDialogues } from "../data/dialogues-lazy";
import { LOGO_SRC, LOGO_SRC_DARK } from "../assets/logo";
import { normSurname, shuffleArray, dedupeBestScores, pickRandom, shuffleSituationOptions, vibrate, onActivate, shuffleQuizOptions, encodeStartParam, decodeStartParam, hapticsOn, setHaptics } from "../lib/utils";
import { SEARCH_ATTRS } from "../lib/search-field";   // v173 (Доп. 498): строка поиска без автозамены, клавиша «Найти»
import { sfx, sfxOn, setSfx } from "../lib/sfx";   // v57 (Доп. 370): настройки звука
import { MM, Mm, ROLE_SVG, UI_SVG, POS_SVG, MOD_SVG, MARKER_RE, GAME_SVG, NAV_ICONS } from "./icons";
import { S, A, ACCENT_SERIF } from "./styles";
import { SkelCards } from "./skeleton";   // v55 (Доп. 368): силуэты вместо «Загрузка…»
import { referenceDailyTask } from "./reference-daily";
import { bookStats, countNewDishes } from "../data/reviews";
import { countUnreadPages } from "./guestbook-lite";
import { Confetti, TimerBar, SayAloud, LiquidSegment, useHintOnce, HintBubble } from "./widgets";
import { hintsFor } from "../data/hints";
import { crownIcon, flameIcon, trophyIcon, faceIcon } from "./icons-extra";
import { StreakCard, MoodCheckCard, TeamMoodCard, moodPalette } from "./mood-cards";
import { BROWN, BROWN_GOLD, CREAM, GOLD, GOLD_SOFT, GREEN, GREEN_DARK, INK, MUTED_2, RED, RED_DARK, labelStyle } from "./tokens";
import { APP_SHARE_URL } from "./screens-gamification";
import { POS_LABELS, positionLabel } from "../data/positions";
import { FaceImg, useStaffPhotos } from "./staff-photo";   // v160 (Доп. 485): фото в карточке сотрудника и в «Аккаунте», по нажатию — крупно; v162: лица в строках списка
import { tgInitData, tgLogin, tgBind, tgTryLogin, tgLoginNote } from "../lib/tg-login";
export { AppearanceScreen } from "./appearance";   // v236 (Доп. 562): «Внешний вид» — в одном куске с «Аккаунтом»
// v198 (Доп. 523): заведения и должности — общие списки с сервера (этап 61): «+» в форме, перевод, экран у владельца
import { useOrg, loadOrg, placeEmployee, createEmployee } from "../lib/org";
import { venueNames, venuesWithMine, pickPositions, titleOf, titleIdOf, orgErr } from "../lib/org-model";
import { OrgScreen, OrgSheet, ChipRow } from "./org";   // v99 (Доп. 412): вход через Telegram без кода
import { bsurf, bglass } from "../lib/backdrop.js";   // v250 (Доп. 576): плотный тёплый фон — под графит и чёрный; стекло вида

// v150 (Доп. 474): кружок сотрудника — линза, как у «Я» в шапке: стекло с золотым ободком, инициалы (у владельца — корона)
// золотом. Был золотой круг с белыми буквами; владелец (13.11): «Может иконку сотрудника тоже линзой сделаем?» — «Да, пожалуйста»
const avatarInk = (a11y) => (a11y ? pcolor("#7A5D2A") : pcolor("#D2A85A"));
const avatarLens = (a11y, size) => ({ position:"relative", width:size, height:size, borderRadius:"50%", flexShrink:0, boxSizing:"border-box", display:"flex", alignItems:"center", justifyContent:"center",
  background: a11y ? pcolor("rgba(139,106,48,0.10)") : pcolor("rgba(200,169,110,0.13)"), border:`1px solid ${avatarInk(a11y)}55` });

export function TeamScreen({ T, profile, a11y, onCandidate }) {
  // v230 (Доп. 556): «Для чтения» — золото и цвета статусов тёмной темы на светлом фоне бледные (обход тем, theme-audit.mjs)
  const goldT = a11y ? pcolor("#7A5D2A") : GOLD;
  const [view, setView] = React.useState("list");        // list | add | card | code | org
  // v162 (Доп. 487): в строках списка — лица (фото или буквы), когда на сервере есть фото сотрудников (этап 52);
  // этапа нет — строка как была: точка статуса, имя, должность
  const facesList = useStaffPhotos();
  const faceOn = !!facesList && facesList !== "missing";
  const [list, setList] = React.useState(null);           // null = загрузка
  const [loadError, setLoadError] = React.useState(false);
  const [search, setSearch] = React.useState("");
  const [selected, setSelected] = React.useState(null);
  const [form, setForm] = React.useState({ name:"", surname:"", restaurant: profile?.restaurant || "", position:"waiter" });   // position — id должности из списка
  // v198 (Доп. 523): списки заведений и должностей с сервера (этап 61; без него — прежние пять и шесть). Владелец добавляет
  // новое прямо в форме («+ Заведение», «+ Должность») и на экране «Заведения и должности»; добавил — сразу выбрано.
  const org = useOrg();
  React.useEffect(() => { loadOrg(); }, []);
  const isOwner = !!profile?.is_admin;
  const canOrg = isOwner && org.stage && org.canEdit;
  const [sheet, setSheet] = React.useState(null);          // окно «+»: { kind: venue | position, then(ответ) }
  const [place, setPlace] = React.useState(null);          // перевод: { restaurant, title }
  const formVenues = isOwner ? venueNames(org) : venuesWithMine(org, profile?.restaurant);
  const formPositions = pickPositions(org);
  const formRest = formVenues.includes(form.restaurant) ? form.restaurant : (formVenues[0] || "");
  const formPos = formPositions.some((p) => p.id === form.position) ? form.position : ((formPositions[0] || {}).id || "waiter");
  const [busy, setBusy] = React.useState(false);
  const [actionError, setActionError] = React.useState(null);
  const [issued, setIssued] = React.useState(null);        // { code, emp }
  const [confirm, setConfirm] = React.useState(null);      // "reset" | "toggle" | null
  const [copied, setCopied] = React.useState(false);

  const token = (() => { try { return localStorage.getItem("sa_session_token"); } catch(e) { return null; } })();
  const isDemo = !token || token === "demo" || profile?.id === "demo";

  const loadList = React.useCallback(async () => {
    setLoadError(false);
    if (isDemo) {
      const d = (days) => new Date(Date.now() - days*86400000).toISOString();
      setList([
        { id:"demo",  name:"Роман",  surname:"(демо)",   restaurant:DEMO_VENUES[0], position:"senior", is_admin:true,  status:"active",   last_seen_at:d(0),  has_pending_code:false, has_session:true },
        { id:"d2",    name:"Иван",   surname:"Петров",   restaurant:DEMO_VENUES[0], position:"waiter", is_admin:false, status:"active",   last_seen_at:d(0.3),has_pending_code:false, has_session:true },
        { id:"d3",    name:"Мария",  surname:"Соколова", restaurant:DEMO_VENUES[0], position:"manager",is_admin:false, status:"active",   last_seen_at:d(1.5),has_pending_code:false, has_session:true },
        { id:"d4",    name:"Алексей",surname:"Новиков",  restaurant:DEMO_VENUES[1], position:"waiter", is_admin:false, status:"active",   last_seen_at:null,  has_pending_code:true,  has_session:false },
        { id:"d5",    name:"Дарья",  surname:"Ким",      restaurant:DEMO_VENUES[1], position:"waiter", is_admin:false, status:"active",   last_seen_at:d(12), has_pending_code:false, has_session:true },
        { id:"d6",    name:"Сергей", surname:"Волков",   restaurant:DEMO_VENUES[2], position:"waiter", is_admin:false, status:"disabled", last_seen_at:d(30), has_pending_code:false, has_session:false },
      ]);
      return;
    }
    try {
      const res = await rpc("admin_list_employees", { p_token: token });
      if (Array.isArray(res)) setList(res);
      else { setList([]); setLoadError(true); }
    } catch(e) { setList([]); setLoadError(true); }
  }, [token, isDemo]);

  React.useEffect(() => { loadList(); }, [loadList]);

  const ago = (iso) => {
    if (!iso) return "ещё не заходил";
    const days = (Date.now() - new Date(iso).getTime()) / 86400000;
    if (days < 1) return "сегодня";
    if (days < 2) return "вчера";
    return `${Math.floor(days)} дн. назад`;
  };

  const statusOf = (e) => {
    if (e.status === "disabled") return { color:a11y ? "#A4452A" : RED, label:"Отключён" };
    if (e.has_pending_code && !e.has_session) return { color:a11y ? pcolor("#8A6414") : "#D9C75B", label:"Ждёт код" };
    if (!e.last_seen_at || (Date.now() - new Date(e.last_seen_at).getTime()) > 7*86400000)
      return { color:a11y ? "#6B5B40" : "#9A8C74", label:"Неактивен" };
    return { color:a11y ? "#2F7A4F" : GREEN, label:"Активен" };
  };

  const shareCode = async (code, emp) => {
    // Ссылка ведёт в мини-приложение в Telegram; код зашит в startapp и подставится сам.
    // Код дублируем текстом — на случай входа с другого устройства.
    const text = `Твой код входа в Service Academy: ${code}\n\nПо ссылке приложение откроется в Telegram, код подставится сам:\n${APP_SHARE_URL}?startapp=${encodeStartParam(code)}`;
    try {
      if (navigator.share) { await navigator.share({ text }); return; }
    } catch(e) { if (e && e.name === "AbortError") return; }
    try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch(e) {}
  };

  const copyCode = async (code) => {
    try { await navigator.clipboard.writeText(code); vibrate("light"); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch(e) {}
  };

  const submitAdd = async () => {
    if (busy || form.name.trim().length < 2) return;
    if (!formRest) { vibrate("error"); setActionError(isOwner ? "Сначала добавь заведение: «+ Заведение»." : "Заведений в списке нет. Их добавляет владелец."); return; }
    const emp = { ...form, restaurant: formRest, position: formPos };
    if (isDemo) {
      vibrate("heavy");
      setIssued({ code: "МАРС-" + String(Math.floor(Math.random()*10000)).padStart(4, "0"), emp });
      setForm({ name:"", surname:"", restaurant:formRest, position:"waiter" });
      setView("code");
      return;
    }
    setBusy(true); setActionError(null); vibrate("light");
    try {
      const res = await createEmployee({ token, name: form.name, surname: form.surname, restaurant: formRest, title: formPos });
      if (res && res.ok) {
        vibrate("heavy");
        setIssued({ code: res.code, emp });
        setForm({ name:"", surname:"", restaurant:formRest, position:"waiter" });
        setView("code");
        loadList();
      } else if (res && ["no_venue", "no_position", "forbidden"].includes(res.error)) { vibrate("error"); setActionError(orgErr(res.error === "forbidden" ? "net" : res.error)); }
      else { vibrate("error"); setActionError("Не получилось создать. Проверь связь и попробуй ещё раз."); }
    } catch(e) { vibrate("error"); setActionError("Нет связи. Попробуй ещё раз."); }
    setBusy(false);
  };

  // v198 (Доп. 523): перевод — заведение и должность (только владелец, этап 61)
  const doPlace = async () => {
    if (busy || !selected || !place) return;
    setBusy(true); setActionError(null);
    const r = await placeEmployee(selected.id, place.restaurant, place.title);
    setBusy(false);
    if (r && r.ok) {
      vibrate("heavy");
      const e = r.employee || {};
      const upd = { ...selected, restaurant: e.restaurant || place.restaurant, position: e.position || selected.position, job_title: e.job_title || null };
      setSelected(upd);
      setList((l) => (Array.isArray(l) ? l.map((x) => (x.id === upd.id ? upd : x)) : l));
      setConfirm(null); setPlace(null);
    } else { vibrate("error"); setActionError(orgErr(r && r.error)); }
  };

  const doReset = async () => {
    if (busy || !selected) return;
    if (isDemo) {
      vibrate("heavy");
      setIssued({ code: "ВЕГА-" + String(Math.floor(Math.random()*10000)).padStart(4, "0"), emp: selected });
      setConfirm(null); setView("code");
      return;
    }
    setBusy(true); setActionError(null);
    try {
      const res = await rpc("admin_reset_code", { p_token: token, p_employee_id: selected.id });
      if (res && res.ok) {
        vibrate("heavy");
        setIssued({ code: res.code, emp: selected });
        setConfirm(null); setView("code"); loadList();
      } else { vibrate("error"); setActionError("Не получилось. Попробуй ещё раз."); }
    } catch(e) { vibrate("error"); setActionError("Нет связи. Попробуй ещё раз."); }
    setBusy(false);
  };

  // Доп. 177: постоянный код — не сгорает при входе (Telegram, Safari на экране «Домой», новый телефон)
  const doPermanent = async () => {
    if (busy || !selected) return;
    if (isDemo) { vibrate("heavy"); setIssued({ code: "ВЕГА-" + String(Math.floor(Math.random()*10000)).padStart(4, "0"), emp: selected, permanent: true }); setConfirm(null); setView("code"); return; }
    setBusy(true); setActionError(null);
    try {
      const res = await rpc("admin_issue_permanent_code", { p_token: token, p_employee_id: selected.id });
      if (res && res.ok) { vibrate("heavy"); setIssued({ code: res.code, emp: selected, permanent: true }); setConfirm(null); setView("code"); loadList(); }
      else if (res && res.error === "forbidden") { vibrate("error"); setActionError("Постоянный код может выдать только владелец."); }
      else if (res && res.message && /admin_issue_permanent_code/.test(res.message)) { vibrate("error"); setActionError(serverStage({ admin: !!profile?.is_admin, sql: "supabase-stage13-permanent-codes.sql" })); }   // v58: по-человечески
      else { vibrate("error"); setActionError("Не получилось. Попробуй ещё раз."); }
    } catch(e) { vibrate("error"); setActionError("Нет связи. Попробуй ещё раз."); }
    setBusy(false);
  };

  const doToggle = async () => {
    if (busy || !selected) return;
    const next = selected.status === "disabled" ? "active" : "disabled";
    if (isDemo) {
      vibrate("success");
      setSelected({ ...selected, status: next });
      setList(l => (l || []).map(e => e.id === selected.id ? { ...e, status: next } : e));
      setConfirm(null);
      return;
    }
    setBusy(true); setActionError(null);
    try {
      const res = await rpc("admin_set_status", { p_token: token, p_employee_id: selected.id, p_status: next });
      if (res && res.ok) {
        vibrate("success");
        setSelected({ ...selected, status: next });
        setConfirm(null); loadList();
      } else { vibrate("error"); setActionError("Не получилось. Попробуй ещё раз."); }
    } catch(e) { vibrate("error"); setActionError("Нет связи. Попробуй ещё раз."); }
    setBusy(false);
  };

  const [editNS, setEditNS] = React.useState({ name: "", surname: "" }); // форма «Изменить имя»

  const doRename = async () => {
    if (busy || !selected) return;
    const nm = editNS.name.trim(), sn = editNS.surname.trim();
    if (nm.length < 2) return;
    if (isDemo) {
      vibrate("success");
      setSelected({ ...selected, name: nm, surname: sn });
      setList(l => (l || []).map(e => e.id === selected.id ? { ...e, name: nm, surname: sn } : e));
      setConfirm(null);
      return;
    }
    setBusy(true); setActionError(null);
    try {
      const res = await rpc("admin_update_employee", { p_token: token, p_employee_id: selected.id, p_name: nm, p_surname: sn });
      if (res && res.ok) {
        vibrate("success");
        setSelected({ ...selected, name: nm, surname: sn });
        setConfirm(null); loadList();
      } else {
        vibrate("error");
        // Диагностика вместо одной фразы на все беды: показываем, ЧТО
        // именно ответил сервер — по этому тексту чиним прицельно
        const why = res && (res.error || res.message) ? String(res.error || res.message) : "пустой ответ";
        setActionError("Сервер отказал: " + why + (res && res.step ? " (шаг: " + res.step + ")" : ""));
      }
    } catch(e) { vibrate("error"); setActionError("Ошибка вызова: " + String(e && e.message || e).slice(0, 160)); }
    setBusy(false);
  };

  const doDelete = async () => {
    if (busy || !selected) return;
    if (isDemo) {
      vibrate("success");
      setList(l => (l || []).filter(e => e.id !== selected.id));
      setConfirm(null); setSelected(null); setView("list");
      return;
    }
    setBusy(true); setActionError(null);
    try {
      // Полная зачистка одной кнопкой: сначала результаты (как «Сбросить»
      // в Управлении данными), затем доступ. Сбой зачистки не блокирует.
      try { await rpc("admin_reset_player", { p_token: token, p_name: selected.name, p_surname: selected.surname || "" });
            await rpc("admin_wipe_traces", { p_token: token, p_name: selected.name, p_surname: selected.surname || "" }); } catch (e2) {}
      const res = await rpc("admin_delete_employee", { p_token: token, p_employee_id: selected.id });
      await rpc("admin_wipe_traces", { p_token: token, p_name: selected.name, p_surname: selected.surname || "" }).catch(() => {});
      if (res && res.ok) {
        vibrate("success");
        setConfirm(null); setSelected(null); setView("list"); loadList();
      } else { vibrate("error"); setActionError("Не получилось удалить. Попробуй ещё раз."); }
    } catch(e) { vibrate("error"); setActionError("Нет связи. Попробуй ещё раз."); }
    setBusy(false);
  };

  const inputStyle = {
    width:"100%", padding:"13px 14px", borderRadius:12, fontSize:14,
    fontFamily:"Georgia, serif",
    background: a11y ? "rgba(255,255,255,0.7)" : bsurf("rgba(20,14,6,0.5)"),
    color: a11y ? "#3A2E1C" : CREAM,
    border: a11y ? pcss("1px solid rgba(160,120,60,0.45)") : pcss("1px solid rgba(200,160,80,0.35)"),
    outline:"none", boxSizing:"border-box"
  };
  const chip = (active) => ({
    padding:"8px 13px", borderRadius:18, fontSize:12.5, fontFamily:"Georgia, serif", cursor:"pointer",
    border: active ? (a11y ? pcss("1.5px solid #7A5D2A") : pcss("1px solid #C8A96E")) : (a11y ? pcss("1px solid rgba(160,120,60,0.4)") : pcss("1px solid rgba(200,160,80,0.3)")),
    background: active ? (a11y ? pcolor("rgba(139,106,48,0.14)") : pcolor("rgba(200,169,110,0.12)")) : "transparent",
    boxShadow: active ? (a11y
      ? "inset 0 0 12px rgba(255,255,255,0.4), inset 0 1px 0 rgba(255,255,255,0.8)"
      : pcss("inset 0 0 12px rgba(255,230,170,0.09), inset 0 1px 0 rgba(255,255,255,0.14)")) : "none",
    color: active ? (a11y ? pcolor("#6B4E1A") : "#E8D9B8") : (a11y ? "#7A6A50" : "#9A8C74"),
    fontWeight: active ? "bold" : "normal",
    transition:"all 0.2s ease"
  });
  const goldBtn = {
    padding:"14px", borderRadius:14, border:"none", width:"100%",
    fontSize:16, fontFamily:"Georgia, serif", fontWeight:"bold", cursor:"pointer",
    color:"#fff", background:pcss("linear-gradient(135deg, #C8A96E 0%, #7A5D2A 100%)"),
    boxShadow:pcss("0 4px 18px rgba(200,160,80,0.25)")
  };
  const ghostBtn = {
    padding:"13px", borderRadius:14, width:"100%", cursor:"pointer",
    border: a11y ? pcss("1px solid rgba(139,106,48,0.55)") : pcss("1px solid rgba(200,160,80,0.4)"),
    background:"transparent",
    color: a11y ? pcolor("#7A5D2A") : GOLD, fontSize:14, fontFamily:"Georgia, serif"
  };

  // ── Сводка ──
  const summary = React.useMemo(() => {
    if (!list) return null;
    const act = list.filter(e => statusOf(e).label === "Активен").length;
    const wait = list.filter(e => statusOf(e).label === "Ждёт код").length;
    const sleep = list.filter(e => statusOf(e).label === "Неактивен").length;
    return { act, wait, sleep, total: list.length };
  }, [list]);

  // ── Группировка по ресторанам + поиск ──
  const groups = React.useMemo(() => {
    if (!list) return [];
    const q = search.trim().toLowerCase();
    const filtered = q ? list.filter(e =>
      `${e.name} ${e.surname} ${e.restaurant}`.toLowerCase().includes(q)) : list;
    const map = new Map();
    filtered.forEach(e => {
      if (!map.has(e.restaurant)) map.set(e.restaurant, []);
      map.get(e.restaurant).push(e);
    });
    return [...map.entries()];
  }, [list, search]);

  // ════════ ЭКРАН: КОД ВЫДАН ════════
  if (view === "code" && issued) {
    return (
      <div style={T.screen} className="sa-screen">
        <div style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:"30px 24px 100px" }}>
          <div style={{ marginBottom:12 }}>{UI_SVG.checkCircle(GREEN, 40)}</div>
          <div style={{ color:T.modTitle.color, fontSize:18, fontWeight:"bold", fontFamily:ACCENT_SERIF, textAlign:"center" }}>
            {issued.emp.name} {issued.emp.surname}
          </div>
          <div style={{ color:T.modSub.color, fontSize:12.5, marginTop:4, marginBottom:24 }}>{issued.emp.restaurant}</div>

          <div style={{ ...labelStyle(13.5), color:"#9A8C74", marginBottom:10 }}>Код доступа</div>
          <div data-lens-card="hi" onClick={() => copyCode(issued.code)} {...onActivate(() => copyCode(issued.code))} style={{
            fontSize:36, fontWeight:"bold", fontFamily:"Georgia, serif", letterSpacing:5, color: a11y ? "#4A3525" : CREAM,
            padding:"18px 28px", borderRadius:18, cursor:"pointer",
            background:pcolor("rgba(200,169,110,0.12)"), border:pcss("1.5px solid rgba(200,160,80,0.5)"),
            boxShadow:pcss("0 6px 24px rgba(200,160,80,0.18)") }}>
            {issued.code}
          </div>
          <div style={{ color: copied ? GREEN : MUTED_2, fontSize:11, marginTop:10, transition:"color 0.3s" }}>
            {copied ? "✓ Скопировано" : "Нажми на код, чтобы скопировать"}
          </div>

          <div style={{ color:pcolor("#B8956A"), fontSize:12.5, lineHeight:1.7, textAlign:"center", maxWidth:300, margin:"22px 0" }}>
            {issued.permanent
              ? <>Код показывается <b>только сейчас</b>. Сохрани его в надёжном месте. Он <b>постоянный</b>: работает сколько угодно раз и на любом устройстве. Если утёк, выдай новый: прежний перестанет работать.</>
              : <>Код показывается <b>только сейчас</b>. Отправь его сразу. Вводится один раз на одном устройстве.</>}
          </div>

          <button className="sa-btn" data-lens-btn="main" style={{ ...goldBtn, maxWidth:300 }} onClick={() => shareCode(issued.code, issued.emp)}>
            Поделиться кодом
          </button>
          <button className="sa-btn" data-lens-btn="soft" style={{ ...ghostBtn, maxWidth:300, marginTop:10 }}
            onClick={() => { setIssued(null); setSelected(null); setView("list"); }}>
            Готово
          </button>
        </div>
      </div>
    );
  }

  // ════════ ЭКРАН: ДОБАВЛЕНИЕ ════════
  if (view === "add") {
    return (
      <div style={T.screen} className="sa-screen">
        <div style={T.lessHead}>
          <button className="sa-hit" style={T.backBtn2} data-lens="back" aria-label="Вернуться" onClick={() => setView("list")}>‹</button>
          <div style={T.lessHeadTitle}>Новый сотрудник</div>
        </div>
        <div style={{ flex:1, padding:"18px 18px 110px" }}>
          <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
            <input data-lens-field="" style={inputStyle} placeholder="Имя" value={form.name}
              onChange={e => setForm({ ...form, name:e.target.value })} />
            <input data-lens-field="" style={inputStyle} placeholder="Фамилия" value={form.surname}
              onChange={e => setForm({ ...form, surname:e.target.value })} />
          </div>

          <div style={{ ...labelStyle(13.5), color:"#9A8C74", margin:"20px 0 10px" }}>Заведение</div>
          <ChipRow a11y={a11y} attr="data-team-venue" items={formVenues.map((r) => ({ id: r, label: r }))} value={formRest}
            onPick={(r) => setForm({ ...form, restaurant: r })}
            add={canOrg ? { kind: "venue", label: "Заведение", onClick: () => setSheet({ kind: "venue", then: (r) => setForm((f) => ({ ...f, restaurant: r.name })) }) } : null} />
          {!formVenues.length ? <div style={{ color:T.modSub.color, fontSize:12.5, marginTop:8 }}>{canOrg ? "Список заведений пуст. Добавь первое." : "Заведений в списке нет. Их добавляет владелец."}</div> : null}

          <div style={{ ...labelStyle(13.5), color:"#9A8C74", margin:"20px 0 10px" }}>Должность</div>
          <ChipRow a11y={a11y} attr="data-team-pos" items={formPositions.map((p) => ({ id: p.id, label: p.label }))} value={formPos}
            onPick={(id) => setForm({ ...form, position: id })}
            add={canOrg ? { kind: "position", label: "Должность", onClick: () => setSheet({ kind: "position", then: (r) => setForm((f) => ({ ...f, position: r.id })) }) } : null} />

          {actionError && <div className="sa-fast" style={{ color:RED, fontSize:12.5, marginTop:16 }}>{actionError}</div>}

          <button className="sa-btn" data-lens-btn="main" style={{ ...goldBtn, marginTop:24, opacity: form.name.trim().length < 2 ? 0.5 : 1 }}
            disabled={busy} onClick={submitAdd}>
            {busy ? "Создаём..." : "Создать и получить код"}
          </button>
        </div>
        {sheet ? <OrgSheet a11y={a11y} kind={sheet.kind} org={org} onClose={() => setSheet(null)} onDone={(r) => { sheet.then(r); setSheet(null); }} /> : null}
      </div>
    );
  }

  // ════════ ЭКРАН: ЗАВЕДЕНИЯ И ДОЛЖНОСТИ (владелец) ════════
  if (view === "org") {
    return <OrgScreen T={T} a11y={a11y} org={org} onBack={() => setView("list")} />;
  }

  // ════════ ЭКРАН: КАРТОЧКА СОТРУДНИКА ════════
  if (view === "card" && selected) {
    const st = statusOf(selected);
    const isSelf = selected.id === profile?.id;
    return (
      <div style={T.screen} className="sa-screen">
        <div style={T.lessHead}>
          <button className="sa-hit" style={T.backBtn2} data-lens="back" aria-label="Вернуться" onClick={() => { setSelected(null); setConfirm(null); setActionError(null); setView("list"); }}>‹</button>
          <div style={T.lessHeadTitle}>Сотрудник</div>
        </div>
        <div style={{ flex:1, padding:"18px 18px 110px" }}>
          <div data-lens-card="" style={{ ...T.modCard, gap:12, marginBottom:12 }}>
            <div data-lens="disc" style={avatarLens(a11y, 50)}>
              <span style={{ color:avatarInk(a11y), fontSize:16, fontWeight:"bold", fontFamily:"Georgia, serif", display:"inline-flex", alignItems:"center" }}>
                {selected.is_admin ? UI_SVG.crown(avatarInk(a11y), 22) : `${selected.name?.[0] || ""}${(selected.surname||"")[0]||""}`.toUpperCase()}
              </span>
              <FaceImg who={{ id: selected.id }} zoom sub={titleOf(org, selected)} />
            </div>
            <div style={{ flex:1, minWidth:0 }}>
              <div style={{ color:T.modTitle.color, fontSize:16, fontWeight:"bold", fontFamily:"Georgia, serif" }}>
                {selected.name} {selected.surname}
                {isSelf && <span style={{ ...labelStyle(13), marginLeft:8, color:goldT, border:pcss("1px solid rgba(200,169,110,0.45)"), borderRadius:9, padding:"1px 7px", verticalAlign:"2px" }}>это ты</span>}
              </div>
              <div style={{ color:goldT, fontSize:12.5, marginTop:2 }}>{selected.restaurant} · {titleOf(org, selected)}</div>
            </div>
          </div>

          <div data-lens-card="" style={{ ...T.modCard, flexDirection:"column", alignItems:"stretch", gap:10, marginBottom:20 }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
              <span style={{ color:T.modSub.color, fontSize:12.5 }}>Статус</span>
              <span style={{ display:"inline-flex", alignItems:"center", gap:6, color:st.color, fontSize:14, fontWeight:"bold" }}>
                <span style={{ width:8, height:8, borderRadius:3, background:st.color, boxShadow:`0 0 8px ${st.color}66` }} />{st.label}
              </span>
            </div>
            <div style={{ display:"flex", justifyContent:"space-between" }}>
              <span style={{ color:T.modSub.color, fontSize:12.5 }}>Был в приложении</span>
              <span style={{ color:T.para.color, fontSize:14 }}>{ago(selected.last_seen_at)}</span>
            </div>
            {selected.has_pending_code && (
              <div style={{ color:"#D9C75B", fontSize:12.5, lineHeight:1.6 }}>
                Выдан код, ещё не активирован.
              </div>
            )}
          </div>

          {actionError && <div className="sa-fast" style={{ color:RED, fontSize:12.5, marginBottom:12 }}>{actionError}</div>}

          {isSelf ? (
            <div>
              <div data-lens-card="" style={{ ...T.modCard, flexDirection:"column", alignItems:"stretch", gap:8, marginBottom:12 }}>
                <div style={{ ...labelStyle(13.5), color:goldT }}>Постоянный код входа</div>
                <div style={{ color:T.para.color, fontSize:12.5, lineHeight:1.6 }}>Не сгорает при входе: один код подходит для Telegram, Safari на экране «Домой» и нового телефона. Показывается один раз.</div>
                <button className="sa-btn" data-lens-btn="main" style={{ ...goldBtn, marginTop:4 }} disabled={busy} onClick={doPermanent}>{busy ? "Выдаю…" : "Выдать себе постоянный код"}</button>
              </div>
              <div style={{ color:T.modSub.color, fontSize:12.5, lineHeight:1.7, textAlign:"center", padding:"0 10px" }}>
                Остальное в своей записи изменить нельзя, чтобы случайно не закрыть себе вход.
              </div>
            </div>
          ) : confirm === "reset" ? (
            <div className="sa-fast">
              <div style={{ color:T.para.color, fontSize:12.5, lineHeight:1.7, textAlign:"center", marginBottom:12 }}>
                Старый код и все входы на устройствах перестанут работать. Выдать новый код?
              </div>
              <div style={{ display:"flex", gap:10 }}>
                <button className="sa-btn" data-lens-btn="soft" style={{ ...ghostBtn, flex:1 }} onClick={() => setConfirm(null)}>Отмена</button>
                <button className="sa-btn" data-lens-btn="main" style={{ ...goldBtn, flex:1 }} disabled={busy} onClick={doReset}>{busy ? "..." : "Выдать"}</button>
              </div>
            </div>
          ) : confirm === "toggle" ? (
            <div className="sa-fast">
              <div style={{ color:T.para.color, fontSize:12.5, lineHeight:1.7, textAlign:"center", marginBottom:12 }}>
                {selected.status === "disabled"
                  ? "Вернуть доступ? Для входа понадобится выдать новый код."
                  : "Закрыть доступ? Человек выйдет из приложения, но вся его история сохранится."}
              </div>
              <div style={{ display:"flex", gap:10 }}>
                <button className="sa-btn" data-lens-btn="soft" style={{ ...ghostBtn, flex:1 }} onClick={() => setConfirm(null)}>Отмена</button>
                <button className="sa-btn" data-lens-btn="danger" disabled={busy} onClick={doToggle}
                  style={{ flex:1, padding:"13px", borderRadius:14, border:"none", fontSize:14, fontFamily:"Georgia, serif", fontWeight:"bold", cursor:"pointer",
                    background: selected.status === "disabled" ? GREEN : RED, color:"#fff" }}>
                  {busy ? "..." : selected.status === "disabled" ? "Включить" : "Отключить"}
                </button>
              </div>
            </div>
          ) : confirm === "edit" ? (
            <div className="sa-fast">
              <div style={{ color:T.para.color, fontSize:12.5, lineHeight:1.7, textAlign:"center", marginBottom:12 }}>
                Как правильно зовут сотрудника? Имя показывается в приветствии, рейтинге и книге отзывов.
              </div>
              <div style={{ display:"flex", gap:10, marginBottom:12 }}>
                <input data-lens-field="" style={{ ...inputStyle, flex:1 }} placeholder="Имя" value={editNS.name} onChange={e => setEditNS(s => ({ ...s, name: e.target.value }))} />
                <input data-lens-field="" style={{ ...inputStyle, flex:1 }} placeholder="Фамилия" value={editNS.surname} onChange={e => setEditNS(s => ({ ...s, surname: e.target.value }))} />
              </div>
              <div style={{ display:"flex", gap:10 }}>
                <button className="sa-btn" data-lens-btn="soft" style={{ ...ghostBtn, flex:1 }} onClick={() => setConfirm(null)}>Отмена</button>
                <button className="sa-btn" data-lens-btn="main" disabled={busy} onClick={doRename}
                  style={{ flex:1, padding:"13px", borderRadius:14, border:"none", fontSize:14, fontFamily:"Georgia, serif", fontWeight:"bold", cursor:"pointer", background:GOLD, color:"#1A1008", opacity: editNS.name.trim().length < 2 ? 0.5 : 1 }}>
                  {busy ? "..." : "Сохранить"}
                </button>
              </div>
            </div>
          ) : confirm === "place" && place ? (
            <div className="sa-fast" data-team-place="">
              <div style={{ color:T.para.color, fontSize:12.5, lineHeight:1.7, textAlign:"center", marginBottom:12 }}>
                Куда перевести? История и прогресс остаются с сотрудником.
              </div>
              <div style={{ ...labelStyle(13.5), color:"#9A8C74", margin:"4px 0 10px" }}>Заведение</div>
              <ChipRow a11y={a11y} attr="data-place-venue" items={venueNames(org).map((r) => ({ id: r, label: r }))} value={place.restaurant}
                onPick={(r) => setPlace({ ...place, restaurant: r })}
                add={canOrg ? { kind: "venue", label: "Заведение", onClick: () => setSheet({ kind: "venue", then: (r) => setPlace((p) => ({ ...p, restaurant: r.name })) }) } : null} />
              <div style={{ ...labelStyle(13.5), color:"#9A8C74", margin:"18px 0 10px" }}>Должность</div>
              <ChipRow a11y={a11y} attr="data-place-pos" items={pickPositions(org).map((p) => ({ id: p.id, label: p.label }))} value={place.title}
                onPick={(id) => setPlace({ ...place, title: id })}
                add={canOrg ? { kind: "position", label: "Должность", onClick: () => setSheet({ kind: "position", then: (r) => setPlace((p) => ({ ...p, title: r.id })) }) } : null} />
              {selected.is_admin ? <div style={{ color:T.modSub.color, fontSize:12, marginTop:10 }}>У владельца меняется только заведение: права остаются.</div> : null}
              <div style={{ display:"flex", gap:10, marginTop:18 }}>
                <button className="sa-btn" data-lens-btn="soft" style={{ ...ghostBtn, flex:1 }} onClick={() => { setConfirm(null); setPlace(null); }}>Отмена</button>
                <button className="sa-btn" data-lens-btn="main" data-place-save="" disabled={busy || !place.restaurant} onClick={doPlace}
                  style={{ flex:1, padding:"13px", borderRadius:14, border:"none", fontSize:14, fontFamily:"Georgia, serif", fontWeight:"bold", cursor:"pointer", background:GOLD, color:"#1A1008", opacity: place.restaurant ? 1 : 0.5 }}>
                  {busy ? "..." : "Сохранить"}
                </button>
              </div>
            </div>
          ) : confirm === "delete" ? (
            <div className="sa-fast">
              <div style={{ color:T.para.color, fontSize:12.5, lineHeight:1.7, textAlign:"center", marginBottom:12 }}>
                Удалить <b>{selected.name} {selected.surname}</b> из команды? Профиль, прогресс, результаты и код входа будут стёрты безвозвратно.
              </div>
              <div style={{ display:"flex", gap:10 }}>
                <button className="sa-btn" data-lens-btn="soft" style={{ ...ghostBtn, flex:1 }} onClick={() => setConfirm(null)}>Отмена</button>
                <button className="sa-btn" data-lens-btn="danger" disabled={busy} onClick={doDelete}
                  style={{ flex:1, padding:"13px", borderRadius:14, border:"none", fontSize:14, fontFamily:"Georgia, serif", fontWeight:"bold", cursor:"pointer", background:RED, color:"#fff" }}>
                  {busy ? "..." : "Удалить"}
                </button>
              </div>
            </div>
          ) : (
            <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
              <button className="sa-btn" data-lens-btn="main" style={goldBtn} onClick={() => setConfirm("reset")}>
                Сбросить код (новое устройство)
              </button>
              <button className="sa-btn" data-lens-btn="soft" style={ghostBtn} onClick={() => { setEditNS({ name: selected.name || "", surname: selected.surname || "" }); setConfirm("edit"); }}>
                Изменить имя и фамилию
              </button>
              {canOrg ? (
                <button className="sa-btn" data-lens-btn="soft" data-team-move="" style={ghostBtn}
                  onClick={() => { setActionError(null); setPlace({ restaurant: venueNames(org).includes(selected.restaurant) ? selected.restaurant : (venueNames(org)[0] || ""), title: titleIdOf(org, selected) }); setConfirm("place"); }}>
                  Заведение и должность
                </button>
              ) : null}
              <button className="sa-btn" data-lens-btn="danger" onClick={() => setConfirm("toggle")}
                style={{ ...ghostBtn,
                  border: selected.status === "disabled" ? "1px solid rgba(93,187,138,0.5)" : "1px solid rgba(224,120,120,0.45)",
                  color: selected.status === "disabled" ? GREEN : RED }}>
                {selected.status === "disabled" ? "Включить доступ" : "Отключить доступ"}
              </button>
              <button className="sa-btn" data-lens-btn="danger" onClick={() => setConfirm("delete")}
                style={{ ...ghostBtn, border:"1px solid rgba(224,120,120,0.55)", color:RED, marginTop:2 }}>
                Удалить из команды
              </button>
            </div>
          )}
        </div>
        {sheet ? <OrgSheet a11y={a11y} kind={sheet.kind} org={org} onClose={() => setSheet(null)} onDone={(r) => { sheet.then(r); setSheet(null); }} /> : null}
      </div>
    );
  }

  // ════════ ЭКРАН: СПИСОК ════════
  return (
    <div style={T.screen} className="sa-screen">
      <div style={{ padding:"18px 18px 110px" }}>
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:12 }}>
          <div style={{ ...T.lessHeadTitle, display:"flex", alignItems:"center", gap:8 }}>
            {NAV_ICONS.team(GOLD)}<span>Команда</span>
          </div>
          <button className="sa-btn" data-lens-btn="main" onClick={() => { setActionError(null); setView("add"); }}
            style={{ padding:"9px 16px", borderRadius:18, border:"none", fontSize:14, fontFamily:"Georgia, serif", fontWeight:"bold", cursor:"pointer",
              color:"#fff", background:pcss("linear-gradient(135deg, #C8A96E 0%, #7A5D2A 100%)"), boxShadow:pcss("0 3px 12px rgba(200,160,80,0.3)") }}>
            + Добавить
          </button>
        </div>

        {onCandidate && (
          <button className="sa-btn" data-lens-card="" onClick={() => { vibrate("light"); onCandidate(); }}
            style={{ width:"100%", marginBottom:12, padding:"13px 16px", borderRadius:14, cursor:"pointer",
              border:pcss("1px solid rgba(200,160,80,0.35)"), background:pcolor("rgba(200,169,110,0.08)"),
              fontFamily:"Georgia, serif", fontSize:14, fontWeight:"bold", textAlign:"left", color:goldT,
              display:"flex", alignItems:"center", gap:10 }}>
            <span style={{ display:"flex", flexShrink:0 }}>{UI_SVG.dialog(goldT, 17)}</span>
            <span style={{ flex:1 }}>Собеседование кандидата</span>
            <span style={{ color:"#9A8C74", fontWeight:"normal", fontSize:11 }}>тест до разговора</span>
          </button>
        )}

        {isOwner && (
          <button className="sa-btn" data-lens-card="" data-team-org="" onClick={() => { vibrate("light"); loadOrg(true); setView("org"); }}
            style={{ width:"100%", marginBottom:12, padding:"13px 16px", borderRadius:14, cursor:"pointer",
              border:pcss("1px solid rgba(200,160,80,0.35)"), background:pcolor("rgba(200,169,110,0.08)"),
              fontFamily:"Georgia, serif", fontSize:14, fontWeight:"bold", textAlign:"left", color:goldT,
              display:"flex", alignItems:"center", gap:10 }}>
            <span style={{ display:"flex", flexShrink:0 }}>{UI_SVG.building(goldT, 17)}</span>
            <span style={{ flex:1 }}>Заведения и должности</span>
            <span style={{ color:"#9A8C74", fontWeight:"normal", fontSize:11 }}>{isOwner && org.stage ? venueNames(org).length + " в списке" : isOwner ? "нужен этап 61" : ""}</span>
          </button>
        )}

        {summary && (
          <div style={{ display:"flex", gap:8, marginBottom:12, flexWrap:"wrap" }}>
            {[
              { n: summary.act,   label:"активных", c:GREEN },
              { n: summary.wait,  label:"ждут код", c:"#D9C75B" },
              { n: summary.sleep, label:"спят 7д+", c:"#9A8C74" },
            ].map((s, i) => (
              <div key={i} data-lens-edge="" style={{ flex:1, minWidth:88, textAlign:"center", padding:"10px 6px", borderRadius:14,
                background:bglass(pcolor("rgba(200,169,110,0.07)")), border:pcss("1px solid rgba(200,160,80,0.2)") }}>
                <div style={{ color:s.c, fontSize:21, fontWeight:"bold", fontFamily:ACCENT_SERIF }}>{s.n}</div>
                <div style={{ color:T.modSub.color, fontSize:11, marginTop:2 }}>{s.label}</div>
              </div>
            ))}
          </div>
        )}

        <input data-lens-field="" style={{ ...inputStyle, marginBottom:16 }} placeholder="Поиск по имени или ресторану..."
          value={search} onChange={e => setSearch(e.target.value)} {...SEARCH_ATTRS} />

        {list === null && <SkelCards a11y={!!T.a11y} rows={4} h={64} label="Загружаем команду…" style={{ padding:"4px 0 16px" }} />}

        {loadError && (
          <div style={{ textAlign:"center", padding:"20px 0" }}>
            <div style={{ color:RED, fontSize:12.5, marginBottom:12 }}>Не получилось загрузить список.</div>
            <button className="sa-btn" data-lens-btn="soft" style={{ ...ghostBtn, width:"auto", padding:"10px 24px" }} onClick={() => { setList(null); loadList(); }}>Повторить</button>
          </div>
        )}

        {list !== null && !loadError && groups.length === 0 && (
          <div style={{ color:T.modSub.color, fontSize:12.5, textAlign:"center", padding:"30px 10px", lineHeight:1.7 }}>
            {search ? "Никого не нашлось по такому запросу." : "Пока только ты. Нажми «+ Добавить» и выдай первый код."}
          </div>
        )}

        {groups.map(([rest, emps]) => (
          <div key={rest} style={{ marginBottom:16 }}>
            <div style={{ ...labelStyle(13.5), color:"#9A8C74", marginBottom:8, display:"flex", alignItems:"center", gap:6 }}>
              {UI_SVG.building("#9A8C74", 11)}<span>{rest}</span>
              <span style={{ opacity:0.6 }}>· {emps.length}</span>
            </div>
            <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
              {emps.map(e => {
                const st = statusOf(e);
                return (
                  <div key={e.id} className="sa-btn" data-lens-card="" onClick={() => { vibrate("light"); setSelected(e); setConfirm(null); setActionError(null); setView("card"); }} {...onActivate(() => { vibrate("light"); setSelected(e); setConfirm(null); setActionError(null); setView("card"); })}
                    style={{ ...T.modCard, gap:12, cursor:"pointer", padding:"13px 14px" }}>
                    {faceOn ? (
                      // v162 (Доп. 487): лицо сотрудника (фото или буквы, у владельца без фото — корона, как в его
                      // карточке); статус — точкой на кружке. Строка открывает карточку, фото крупно — уже там.
                      <span data-emp-face="" aria-hidden="true" style={{ position:"relative", flexShrink:0, display:"inline-flex" }}>
                        <span data-lens="disc" style={avatarLens(a11y, 38)}>
                          <span style={{ color:avatarInk(a11y), fontSize:13, fontWeight:"bold", fontFamily:"Georgia, serif", display:"inline-flex", alignItems:"center" }}>
                            {e.is_admin ? UI_SVG.crown(avatarInk(a11y), 17) : `${e.name?.[0] || ""}${(e.surname||"")[0]||""}`.toUpperCase()}
                          </span>
                          <FaceImg who={{ id: e.id }} />
                        </span>
                        <span data-emp-dot="" style={{ position:"absolute", right:-1, bottom:-1, width:11, height:11, borderRadius:"50%", background:st.color, boxShadow:`0 0 0 2px ${a11y ? "#FBF5E6" : "#1B150B"}, 0 0 8px ${st.color}55` }} />
                      </span>
                    ) : (
                      <span style={{ width:9, height:9, borderRadius:6, flexShrink:0, background:st.color, boxShadow:`0 0 8px ${st.color}55` }} />
                    )}
                    <div style={{ flex:1, minWidth:0 }}>
                      <div style={{ color:T.modTitle.color, fontSize:14, fontWeight:"bold", fontFamily:"Georgia, serif", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>
                        {e.name} {e.surname}
                        {e.is_admin && <span style={{ ...labelStyle(12.5), marginLeft:6, color:goldT, border:pcss("1px solid rgba(200,169,110,0.4)"), borderRadius:6, padding:"0 5px", verticalAlign:"2px" }}>владелец</span>}
                      </div>
                      <div style={{ color:T.modSub.color, fontSize:11, marginTop:2 }}>
                        {titleOf(org, e)} · {ago(e.last_seen_at)}
                      </div>
                    </div>
                    <span style={{ ...labelStyle(13), color:st.color, flexShrink:0 }}>{st.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function CodeLoginScreen({ T, onSuccess }) {
  const [code, setCode] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState(null);
  // v99 (Доп. 412): открыто в Telegram — сначала узнаём по Telegram (код не нужен, если этот Telegram уже входил по коду
  // или подключал напоминания); не узнали — обычный вход по коду с подсказкой
  // приглашение — код в start_param (base64); ссылки бота (go_…: «Брифинг», «Вопрос дня») — не код: по ним тоже узнаём по Telegram
  const invite = React.useMemo(() => { try {
    const sp = String(window.Telegram?.WebApp?.initDataUnsafe?.start_param || "");
    if (!sp || /^go_/.test(sp)) return "";
    const dec = String(decodeStartParam(sp) || "").trim();
    return /^[A-ZА-ЯЁ0-9]{2,8}-?[A-ZА-ЯЁ0-9]{1,8}$/i.test(dec) ? dec : "";
  } catch (e) { return ""; } }, []);
  const [tgTry, setTgTry] = React.useState(() => tgTryLogin({ startParam: invite }));
  const [tgNote, setTgNote] = React.useState("");
  React.useEffect(() => {
    if (!tgTry) return undefined;
    let alive = true;
    tgLogin().then((r) => {
      if (!alive) return;
      if (r && r.ok) { vibrate("heavy"); onSuccess(r.token, r.employee); return; }
      setTgTry(false); setTgNote(tgLoginNote(r && r.error));
    });
    return () => { alive = false; };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps

  // Если открыто по ссылке-приглашению (t.me/...?startapp=КОД) — код подставляется сам
  React.useEffect(() => {
    if (invite) { setCode(format(invite)); vibrate("light"); }
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps

  // Умное поле: верхний регистр, дефис подставляется сам
  // Доп. 179: поле принимает и старый вид «БУКВЫ-1234», и смешанный «PJM4-7ZQF»:
  // если это буквы, потом цифры — дефис перед цифрами; иначе — дефис после четвёртого знака.
  const format = (raw) => {
    let v = (raw || "").toUpperCase().replace(/[\s-]+/g, "").replace(/[^А-ЯЁA-Z0-9]/g, "");
    const m = v.match(/^([А-ЯЁA-Z]+)(\d{1,4})$/);
    if (m) return (m[1] + "-" + m[2]).slice(0, 12);
    if (v.length > 4) v = v.slice(0, 4) + "-" + v.slice(4, 8);
    return v.slice(0, 9);
  };

  const submit = async () => {
    if (busy || code.replace("-", "").length < 6) return;
    // Демо-режим для предпросмотра: не работает на боевом домене
    if (code === "ДЕМО-0000" && !/vercel\.app$/i.test(window.location.hostname)) {
      vibrate("heavy");
      onSuccess(null, { id:"demo", name:"Роман", surname:"(демо)", restaurant:DEMO_VENUES[0], position:"senior", is_admin:true });
      return;
    }
    setBusy(true); setError(null); vibrate("light");
    try {
      const res = await rpc("redeem_code", { p_code: code });
      if (res && res.ok) {
        vibrate("heavy");
        if (tgInitData()) tgBind(res.token, { force: true }).catch(() => {});   // v99: дальше этот Telegram входит без кода
        onSuccess(res.token, res.employee);
      } else {
        vibrate("error");
        setError(res && res.error === "disabled"
          ? "Доступ отключён. Обратись к руководителю."
          : "Код не подходит или уже использован. Проверь и попробуй ещё раз.");
      }
    } catch(e) {
      vibrate("error");
      setError("Нет связи. Проверь интернет и попробуй снова.");
    }
    setBusy(false);
  };

  return (
    <div style={{ ...T.screen, justifyContent:"center", alignItems:"center", padding:"32px 24px",
      background:bsurf("linear-gradient(160deg, #2A1F0E 0%, #1A1008 55%, #1A1008 100%)"), minHeight:"calc(100vh - var(--sa-st, 0px))" }} className="sa-screen" data-lens-dark="">
      {/* v162: экран входа тёмный в обеих темах — data-lens-dark держит на нём тёмную линзу и в виде «Для чтения» (ui/home-look.jsx) */}
      <img src={LOGO_SRC_DARK} alt="Service Academy" decoding="sync" style={{ width:180, marginBottom:8, filter:"brightness(0) saturate(100%) invert(95%) sepia(10%) saturate(400%) hue-rotate(340deg) brightness(98%)" }} />
      <div style={{ color:CREAM, fontSize:21, fontWeight:"bold", fontFamily:ACCENT_SERIF, marginBottom:8, textAlign:"center" }}>
        Вход по приглашению
      </div>
      <div style={{ color:"#9A8C74", fontSize:12.5, lineHeight:1.7, textAlign:"center", maxWidth:300, marginBottom:24 }}>
        {tgTry ? "Приложение открыто в Telegram: если ты уже входил, код не нужен."   /* v99 */
          : "Введи код доступа от руководителя. Дальше вход автоматический, код больше не понадобится."}
      </div>
      {tgTry ? (
        /* v99: пока сервер узнаёт по Telegram — вместо поля кода; «Войти по коду» — не ждать */
        <div data-tg-login="try" style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:14, minHeight:150 }}>
          <span aria-hidden="true" style={{ width:30, height:30, borderRadius:"50%", border:pcss("3px solid rgba(200,160,80,0.3)"), borderTopColor:GOLD, animation:"saSpin 0.9s linear infinite" }} />
          <div role="status" style={{ color:CREAM, fontSize:14.5, fontFamily:"Georgia, serif" }}>Узнаю тебя по Telegram…</div>
          <button type="button" className="sa-btn" data-tg-login-skip="" onClick={() => setTgTry(false)}
            style={{ background:"none", border:"none", color:"#9A8C74", fontSize:12.5, textDecoration:"underline", textUnderlineOffset:3, cursor:"pointer", fontFamily:"Georgia, serif" }}>Войти по коду</button>
          <style>{"@keyframes saSpin{to{transform:rotate(360deg)}}"}</style>
        </div>
      ) : (<>
      {tgNote ? <div data-tg-login-note="" style={{ color:GOLD, fontSize:12.5, lineHeight:1.6, textAlign:"center", maxWidth:300, margin:"-10px 0 14px" }}>{tgNote}</div> : null}
      <input
        value={code}
        onChange={e => { setCode(format(e.target.value)); setError(null); }}
        onKeyDown={e => { if (e.key === "Enter") submit(); }}
        placeholder="Введи код"
        autoCapitalize="characters"
        autoCorrect="off"
        spellCheck={false}
        inputMode="text"
        style={{ width:"100%", maxWidth:280, padding:"16px 18px", borderRadius:14, textAlign:"center",
          fontSize:21, letterSpacing:4, fontFamily:"Georgia, serif", fontWeight:"bold",
          background:bsurf("rgba(20,14,6,0.6)"), color:CREAM, outline:"none",
          border: error ? "1.5px solid #E07878" : pcss("1.5px solid rgba(200,160,80,0.45)"),
          boxShadow:"0 4px 18px rgba(0,0,0,0.35) inset" }}
      />
      {error && (
        <div className="sa-fast" style={{ color:RED, fontSize:12.5, lineHeight:1.6, textAlign:"center", maxWidth:300, marginTop:12 }}>
          {error}
        </div>
      )}
      <button className="sa-btn sa-btn-pulse" data-lens-btn="main" onClick={submit}
        disabled={busy}
        style={{ marginTop:20, width:"100%", maxWidth:280, padding:"15px", borderRadius:14, border:"none",
          fontSize:16, fontFamily:"Georgia, serif", fontWeight:"bold", cursor: busy ? "default" : "pointer",
          color:"#fff", background: busy ? pcolor("rgba(200,169,110,0.4)") : pcss("linear-gradient(135deg, #C8A96E 0%, #7A5D2A 100%)"),
          boxShadow:pcss("0 4px 18px rgba(200,160,80,0.3)") }}>
        {busy ? "Проверяем..." : "Войти"}
      </button>
      <div style={{ color:MUTED_2, fontSize:11, marginTop:20, textAlign:"center", lineHeight:1.7 }}>
        Нет кода? Спроси у руководителя:<br/>он создаст тебя в системе за минуту.
      </div>
      </>)}
    </div>
  );
}

// ═══ PIN наставника: руководящий состав задаёт себе 4–6 цифр, которыми заверяет
//     допуски сотрудников (проверка на сервере — supabase-stage6-mentor-pin.sql).
//     Пока stage 6 не применён, честно сообщаем об этом. ═══
function MentorPinBlock({ T, gold }) {
  const [pin, setPin] = React.useState("");
  const [state, setState] = React.useState(null); // null | "saving" | "ok" | "err:<msg>"
  const canSave = /^[0-9]{4,6}$/.test(pin) && state !== "saving";
  const savePin = async () => {
    if (!canSave) return;
    setState("saving");
    try {
      const resp = await rpc("set_mentor_pin", { p_token: saToken(), p_pin: pin });
      if (resp && resp.ok) { setState("ok"); setPin(""); vibrate("success"); }
      else setState("err:" + (resp?.error === "not_mentor" ? "PIN доступен только руководящему составу." : resp?.error === "auth" ? "Сессия устарела. Перезайди по коду." : "Не получилось. Попробуй ещё раз."));
    } catch (e) {
      setState("err:Функция появится после обновления сервера (stage 6).");
    }
  };
  return (
    <div data-lens-card="" style={{ ...T.modCard, flexDirection:"column", alignItems:"stretch", gap:10, marginBottom:20 }}>
      <div style={{ display:"flex", alignItems:"center", gap:8 }}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={gold} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="10" width="16" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/><path d="M12 14v2.5"/></svg>
        <span style={{ color: T.modTitle.color, fontSize:14, fontWeight:"bold" }}>PIN наставника</span>
      </div>
      <div style={{ color: T.modSub.color, fontSize:12.5, lineHeight:1.55 }}>
        Этим PIN ты заверяешь допуски сотрудников. Вводи его только сам(а) и никому не сообщай. 4–6 цифр.
      </div>
      <div style={{ display:"flex", gap:8 }}>
        <input data-lens-field="" value={pin}
          onChange={e => { setPin(e.target.value.replace(/[^0-9]/g, "").slice(0, 6)); setState(null); }}
          inputMode="numeric" pattern="[0-9]*" type="password" autoComplete="new-password" placeholder="••••"
          style={{ flex:1, minWidth:0, boxSizing:"border-box", padding:"11px 13px", borderRadius:12, border:`1px solid ${gold}66`, background:"rgba(0,0,0,0.12)", color: T.modTitle.color, fontSize:16, letterSpacing:5, textAlign:"center", fontFamily:"monospace", outline:"none" }} />
        {/* v230 (Доп. 556): пока PIN не набран, «Сохранить» — приглушённым цветом темы: тёмные буквы на стекле «Линзы» (и на
            полупрозрачном золоте) в тёмной теме не читались (обход тем, tools/claude/theme-audit.mjs) */}
        <button className="sa-btn" onClick={savePin} {...onActivate(savePin)} data-lens-btn={canSave ? "main" : "soft"}
          style={{ flexShrink:0, padding:"11px 16px", borderRadius:12, border:"none", background: canSave ? gold : gold+"44", color: canSave ? "#1A1008" : T.modSub.color, fontWeight:"bold", fontSize:12.5, cursor: canSave ? "pointer" : "default" }}>
          {state === "saving" ? "…" : "Сохранить"}
        </button>
      </div>
      {state === "ok" && <div style={{ color:"#5DBB8A", fontSize:12.5 }}>✓ PIN сохранён. Старый PIN больше не действует.</div>}
      {typeof state === "string" && state.startsWith("err:") && <div style={{ color:"#E07878", fontSize:12.5 }}>{state.slice(4)}</div>}
    </div>
  );
}

// v57 (Доп. 370): настройки в одном месте — тема «Для чтения», звуки, вибрация. Раньше тема была только в шапке,
// звук — только в шапке урока «у стола», а вибрацию выключить было нельзя. Шапка и урок — как были.
function AccountSettings({ T, a11y, onA11y, themeAuto = false, onThemeAuto = null }) {
  const [snd, setSnd] = React.useState(sfxOn);
  const big = bigText();   // v237: размер текста меняется сразу — App перерисовывает экран
  const [hap, setHap] = React.useState(hapticsOn);
  const gold = a11y ? pcolor("#7A5D2A") : GOLD;
  const line = a11y ? pcolor("rgba(139,106,48,0.18)") : "rgba(255,255,255,0.08)";
  const row = (key, title, sub, on, flip, first) => (
    <div key={key} data-set={key} role="switch" aria-checked={on} aria-label={title} tabIndex={0} onClick={flip}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flip(); } }}
      style={{ display:"flex", alignItems:"center", gap:12, padding:"9px 2px", borderTop: first ? "none" : "1px solid " + line, cursor:"pointer", WebkitTapHighlightColor:"transparent" }}>
      <div style={{ flex:1, minWidth:0 }}>
        <div style={{ ...T.modTitle, whiteSpace:"normal" }}>{title}</div>
        <div style={{ ...T.modSub, whiteSpace:"normal", marginTop:2 }}>{sub}</div>
      </div>
      <span aria-hidden="true" data-lens-switch={on ? "on" : ""} style={{ position:"relative", width:46, height:28, borderRadius:14, flexShrink:0, transition:"background .2s",
        background: on ? gold : (a11y ? pcolor("rgba(139,106,48,0.22)") : "rgba(255,255,255,0.14)") }}>
        <span style={{ position:"absolute", top:3, left: on ? 21 : 3, width:22, height:22, borderRadius:"50%", transition:"left .2s",
          background: on ? "#FFF8E8" : (a11y ? "#FFFDF6" : "#CFC3AA"), boxShadow:"0 1px 3px rgba(0,0,0,0.35)" }} />
      </span>
    </div>
  );
  return (
    <div data-settings="" data-lens-card="" style={{ ...T.modCard, display:"block", padding:"4px 14px", marginBottom:12 }}>
      <div style={{ ...labelStyle(tsize(13, 14)), color: gold, padding:"8px 2px 0" }}>Настройки</div>
      {row("theme", "Для чтения", "светлый фон, удобно читать днём", !!a11y, () => { vibrate("light"); smoothly(() => { if (onA11y) onA11y(!a11y); }, '[data-set="theme"]'); }, true)}
      {/* v237 (Доп. 563): крупный текст — отдельно от темы: размеры прежнего «Для чтения» в любой теме */}
      {row("big", "Крупный текст", "буквы крупнее в тёмной и в светлой теме", big, () => { vibrate("light"); smoothly(() => setTextSize(!big), '[data-set="big"]'); })}
      {/* v59 (Доп. 372): тема по системе — светлая у телефона или Telegram включает «Для чтения» сама */}
      {onThemeAuto ? row("auto", "Тема как в системе", "светлая тема телефона или Telegram включит «Для чтения», тёмная — выключит", !!themeAuto, () => { vibrate("light"); onThemeAuto(!themeAuto); }) : null}
      {row("sound", "Звуки", "тихий звон за верный ответ, колокольчик за печать и значок", snd, () => { const v = !snd; setSfx(v); setSnd(v); if (v) sfx("ok"); })}
      {row("haptics", "Вибрация", "лёгкая отдача при нажатиях и ответах", hap, () => { const v = !hap; setHaptics(v); setHap(v); if (v) vibrate("light"); })}
    </div>
  );
}

export function AccountScreen({ profile, T, onBack, onLogout, onTrainingCard, onAppearance = null, a11y = false, onA11y = null, themeAuto = false, onThemeAuto = null }) {
  const [confirmOut, setConfirmOut] = React.useState(false);
  const [acHint, acHintDone] = useHintOnce("profile");
  const acSteps = hintsFor("profile");
  const acRefCard = React.useRef(null);   // карточка с именем
  // v59: один словарь должностей; v198 (Доп. 523): своя должность из списка (этап 61) — «Бариста», а не «Бармен»
  const org = useOrg();
  React.useEffect(() => { loadOrg(); }, []);
  const posLabel = profile ? titleOf(org, { ...profile, job_title: (org.me && org.me.title) || null }) : "";
  return (
    <div style={T.screen} className="sa-screen">
      <div style={T.lessHead}>
        <button className="sa-hit" style={T.backBtn2} data-lens="back" aria-label="Вернуться" onClick={onBack}>‹</button>
        <div style={T.lessHeadTitle}>Аккаунт</div>
      </div>
      {acHint && acSteps.length ? (
        <HintBubble a11y={!!T.a11y} text={acSteps[0]} arrow="up" anchorRef={acRefCard}
          step={1} total={1} onClose={acHintDone} />
      ) : null}
      {/* v57: снизу 24 (было 40); v59: ещё плотнее (16/20, заметка и карточки ближе) — с четвёртой настройкой экран по-прежнему помещается целиком */}
      <div style={{ flex:1, padding:"16px 18px 20px" }}>
        <div ref={acRefCard} data-lens-card="" style={{ ...T.modCard, gap:12, marginBottom:12 }}>
          <div data-lens="disc" data-account-avatar="" style={avatarLens(a11y, 54)}>
            <span style={{ color:avatarInk(a11y), fontSize:18, fontWeight:"bold", fontFamily:"Georgia, serif", display:"inline-flex", alignItems:"center" }}>
              {profile?.is_admin ? UI_SVG.crown(avatarInk(a11y), 24) : `${profile?.name?.[0] || ""}${(profile?.surname||"")[0]||""}`.toUpperCase()}
            </span>
            {profile ? <FaceImg who={{ id: profile.id }} zoom sub={posLabel} /> : null}
          </div>
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ color:T.modTitle.color, fontSize:16, fontWeight:"bold", fontFamily:"Georgia, serif" }}>
              {profile?.name} {profile?.surname}
              {profile?.is_admin && <span style={{ ...labelStyle(13), marginLeft:8, color:a11y ? pcolor("#7A5D2A") : GOLD, border:pcss("1px solid rgba(200,169,110,0.45)"), borderRadius:9, padding:"1px 7px", verticalAlign:"2px" }}>владелец</span>}
            </div>
            <div style={{ color:a11y ? pcolor("#7A5D2A") : pcolor("#C8A96E"), fontSize:12.5, marginTop:4, display:"flex", alignItems:"center", gap:4 }}>
              {UI_SVG.building(a11y ? pcolor("#7A5D2A") : pcolor("#C8A96E"), 12)}<span>{profile?.restaurant}</span>
            </div>
            <div style={{ color:T.modSub.color, fontSize:12.5, marginTop:2 }}>{posLabel}</div>
          </div>
        </div>

        <div style={{ color:T.modSub.color, fontSize:12.5, lineHeight:1.55, padding:"0 4px", marginBottom:12 }}>
          Данные профиля привязаны к твоему коду доступа. Если что-то указано неверно, обратись к руководителю.
        </div>

        {/* ═══ v57 (Доп. 370): настройки — тема, звуки, вибрация ═══ */}
        <AccountSettings T={T} a11y={a11y} onA11y={onA11y} themeAuto={themeAuto} onThemeAuto={onThemeAuto} />

        {/* ═══ v236 (Доп. 562): «Внешний вид» — цвет приложения и вид «Линза» или «Классика» ═══ */}
        {onAppearance && (
          <div className="sa-card" data-lens-card="" data-account-appearance="" style={{ ...T.modCard, marginBottom:12, cursor:"pointer" }}
            onClick={onAppearance} {...onActivate(onAppearance)}>
            <div data-lens="disc" style={{ width:34, height:34, borderRadius:"50%", flexShrink:0, display:"flex", alignItems:"center", justifyContent:"center", background:pcolor("rgba(200,169,110,0.13)") }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={a11y ? pcolor("#7A5D2A") : GOLD} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3a9 9 0 1 0 0 18c1.4 0 2-1 2-2 0-1.4-1.2-1.6-1.2-2.8 0-1 .8-1.7 1.8-1.7H17a4 4 0 0 0 4-4C21 6.4 17 3 12 3z"/><circle cx="7.6" cy="11.2" r="1.1"/><circle cx="10.4" cy="7.3" r="1.1"/><circle cx="15.2" cy="7.6" r="1.1"/></svg>
            </div>
            <div style={{ flex:1, minWidth:0, paddingLeft:6 }}>
              <div style={T.modTitle}>Внешний вид</div>
              <div style={{ ...T.modSub, whiteSpace:"normal" }}>Тема, текст, шрифт, цвет и вид</div>{/* v248: и шрифт, в одну строку */}
            </div>
            <div style={T.modArrow}>›</div>
          </div>
        )}

        {/* ═══ PIN наставника — только руководящий состав. Этим PIN заверяются допуски. ═══ */}
        {(["manager","senior"].includes(profile?.position) || profile?.is_admin) && (() => {
          const gold = GOLD;
          return <MentorPinBlock T={T} gold={gold} />;
        })()}

        {/* ═══ Карта обучения — печатный документ для личного дела ═══ */}
        {onTrainingCard && (
          <div className="sa-card" data-lens-card="" style={{ ...T.modCard, marginBottom:12, cursor:"pointer" }}
            onClick={onTrainingCard} {...onActivate(onTrainingCard)}>
            <div data-lens="disc" style={{ width:34, height:34, borderRadius:"50%", flexShrink:0, display:"flex", alignItems:"center", justifyContent:"center", background:pcolor("rgba(200,169,110,0.13)") }}>
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke={a11y ? pcolor("#7A5D2A") : GOLD} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M7 3h10v6H7z"/><path d="M5 9h14a2 2 0 0 1 2 2v6h-4v4H7v-4H3v-6a2 2 0 0 1 2-2z"/><path d="M7 15h10"/></svg>
            </div>
            <div style={{ flex:1, minWidth:0, paddingLeft:6 }}>
              <div style={T.modTitle}>Карта обучения</div>
              <div style={{ ...T.modSub, whiteSpace:"normal" }}>Печатный документ для личного дела: треки, экзамены, допуски</div>
            </div>
            <div style={T.modArrow}>›</div>
          </div>
        )}

        {!confirmOut ? (
          <button className="sa-btn" data-lens-btn="danger" onClick={() => setConfirmOut(true)}
            /* v150 (Доп. 474): на светлом — тёмно-красный (RED на светлом фоне читался плохо, контраст ≈2) */
            style={{ width:"100%", padding:"14px", borderRadius:14, border: a11y ? "1px solid rgba(139,48,32,0.42)" : "1px solid rgba(224,120,120,0.45)",
              background: a11y ? "rgba(139,48,32,0.06)" : "rgba(224,120,120,0.10)", color: a11y ? RED_DARK : RED, fontSize:14, fontFamily:"Georgia, serif", cursor:"pointer" }}>
            Выйти с этого устройства
          </button>
        ) : (
          <div className="sa-fast">
            <div style={{ color:T.para.color, fontSize:12.5, lineHeight:1.7, textAlign:"center", marginBottom:12 }}>
              Для повторного входа понадобится код доступа. Точно выйти?
            </div>
            <div style={{ display:"flex", gap:10 }}>
              <button className="sa-btn" data-lens-btn="soft" onClick={() => setConfirmOut(false)}
                style={{ flex:1, padding:"13px", borderRadius:14, border:pcss("1px solid rgba(200,160,80,0.4)"), background:"transparent", color:GOLD, fontSize:14, fontFamily:"Georgia, serif", cursor:"pointer" }}>
                Остаться
              </button>
              <button className="sa-btn" data-lens-btn="danger" onClick={onLogout}
                style={{ flex:1, padding:"13px", borderRadius:14, border:"none", background: a11y ? RED_DARK : RED, color:"#fff", fontSize:14, fontFamily:"Georgia, serif", fontWeight:"bold", cursor:"pointer" }}>
                Выйти
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}


// ═══ Детали фирменного стиля главной: сургуч, люверс, оправа ═══
