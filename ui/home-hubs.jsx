import { tsize } from "../lib/textsize.js";   // v237 (Доп. 563): размер текста — отдельно от темы (lib/textsize.js)
import { pcolor, pcss } from "../lib/palette.js";   // v236 (Доп. 562): цвета в палитре сотрудника (lib/palette.js)
import React from "react";
import { shiftLabel } from "../lib/streak";
import { Candle } from "./table-bits";
import { ensureTableCss } from "./table-css";
import { ymd } from "../lib/streak";
import { EmptyState, useHintOnce, HintBubble } from "./widgets";
import { LOGO_SRC_DARK } from "../assets/logo";
import { NAV_ICONS, UI_SVG } from "./icons";   // v150 (Доп. 474): значок вкладки у заголовка — как в панели вкладок
import { WEEKDAY, MONTH_GEN } from "../lib/dates";
import { onActivate, vibrate, isFemaleName } from "../lib/utils";
import { ROLE_TITLE, masterKey } from "../lib/mastery";
import { useViewport, useColumn } from "./viewport";
import { matesLine, matesNote } from "../lib/shift-mates";   // v157 (Доп. 481): «кто сегодня со мной»
import { Medal, tierText } from "./mastery-card";               // v157: полка значков на вкладке «Я»
import { FaceImg, useStaffPhotos } from "./staff-photo";   // v158 (Доп. 483): фото сотрудника поверх букв в кружке; v162: лица в «Жизни команды»
import { initialsOfPerson } from "../lib/staff-photo";   // v162 (Доп. 487): буквы в кружке ленты «Жизнь команды»
import { pluralGen } from "../lib/ru-num";   // v165 (Доп. 490): слово при числе
import { useSeenReplay, ensureReplayCss } from "../lib/seen-replay";   // v234 (Доп. 560): «Я» доигрывает прирост, как главная
// v233 (Доп. 559): серые подписи «Смены», «Команды» и «Я» в тёмной теме — как во всём приложении (MUTED_3): было #9C8760,
// 4,2:1 на карточке (норма — от 4,5), стало 5:1
const SUB_DARK = "#A29679";
import { labelStyle } from "./tokens";   // v73 (Доп. 386): подписи — курсивом, без моноширинного капса   // v52 (Доп. 365): компьютер — «сегодня» слева, разделы плитками справа
import { bsurf } from "../lib/backdrop.js";   // v250 (Доп. 576): плотный тёплый фон — под графит и чёрный

// ── Дополнение 133: вкладки «Смена», «Команда», «Я» ───────────────────────────
// Один компонент-хаб: заголовок с малым фирменным знаком, подзаголовок и список
// карточек-разделов в стиле «Морозный след» — иней без блюра: мягкое внутреннее
// свечение по всей площади, светящаяся кромка. Работает в тёмной и светлой темах.
// Ничего нового не делает — только ведёт в существующие экраны.
// v111 (Доп. 424): в виде «Линза» карточки вкладок — стекло со светом и золотой кромкой (data-lens-card), значки
// кнопок-групп и «Жизни команды» — линзы (data-lens="disc"); строки внутри групп и плитки — значки без кружков (v78).

const ICON = {
  schedule: (c) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>,
  checklist: (c) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 9l2 2 4-4M8 16h8"/></svg>,
  guest: (c) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/></svg>,
  book: (c) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M4 19V5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M8 7h7M8 11h5"/></svg>,
  onboarding: (c) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M5 12v5c0 1.5 3 3 7 3s7-1.5 7-3v-5"/></svg>,
  daily: (c) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/></svg>,
  trophy: (c) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3M12 14v4M8 21h8M9 18h6"/></svg>,
  stats: (c) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>,
  mentor: (c) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.5 3-6 7-6M15 11l2 2 4-4"/><path d="M14 20c0-2.5 2-4.5 5-4.5"/></svg>,
  analytics: (c) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 3v9l6 4"/></svg>,
  team: (c) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><circle cx="8" cy="8" r="3"/><circle cx="16" cy="9" r="2.5"/><path d="M2 20c0-3.3 2.7-6 6-6s6 2.7 6 6M14 19c0-2.5 2-4.5 4.5-4.5S23 16.5 23 19"/></svg>,
  hire: (c) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="7" width="18" height="13" rx="3"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18"/></svg>,
  edit: (c) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M4 20l1-4L16.5 4.5a2.12 2.12 0 0 1 3 3L8 19l-4 1z"/><path d="M14.5 6.5l3 3"/></svg>,
  profile: (c) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="9" r="4"/><path d="M5 20a7 7 0 0 1 14 0"/></svg>,
  cert: (c) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="5"/><path d="M9 12.8L8 22l4-2.2L16 22l-1-9.2"/></svg>,
  roles: (c) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M4 6h16M4 12h10M4 18h7"/></svg>,
  mistakes: (c) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M12 8v4M12 16h.01"/><circle cx="12" cy="12" r="9"/></svg>,
  // Доп. 304–305: чек недели и напоминание о смене
  receipt: (c) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M6 3h12v18l-2-1.4-2 1.4-2-1.4-2 1.4-2-1.4L6 21V3z"/><path d="M9 8h6M9 12h6M9 16h3"/></svg>,
  // Доп. 309: отчёт по сотруднику — лист с графиком
  report: (c) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M7 3h7l4 4v14H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M14 3v4h4"/><path d="M9.5 17v-3M12.5 17v-5M15.5 17v-2"/></svg>,
  bell: (c) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15L6 16z"/><path d="M10 20.5a2 2 0 0 0 4 0"/></svg>,
  // v30: лига недели (кубок со звездой) и свеча на двоих (две свечи)
  league: (c) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M7 4h10v4a5 5 0 0 1-10 0V4z"/><path d="M12 13v4M8.5 21h7M9.5 17h5"/><path d="M12 5.6l.8 1.6 1.7.2-1.2 1.2.3 1.7-1.6-.8-1.6.8.3-1.7-1.2-1.2 1.7-.2z"/></svg>,
  pair: (c) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M6 21v-8h4v8M14 21v-8h4v8"/><path d="M8 10.5c-1.2-1-1.2-2.6 0-4 .3 1 1 1.2 1 1.2.1-1.5.8-2.5 1.2-3 .4 2 .9 3.2-.2 4.8"/><path d="M16 10.5c-1.2-1-1.2-2.6 0-4 .3 1 1 1.2 1 1.2.1-1.5.8-2.5 1.2-3 .4 2 .9 3.2-.2 4.8"/><path d="M4 21h16"/></svg>,
  guestai: (c) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/><path d="M18.5 3.5l.5 1.2 1.2.5-1.2.5-.5 1.2-.5-1.2-1.2-.5 1.2-.5z"/></svg>,
  radio: (c) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="9" width="18" height="12" rx="3"/><path d="M7 9l10-5"/><circle cx="15.5" cy="15" r="2.5"/><path d="M6.5 13.5h3M6.5 16.5h3"/></svg>,
  month: (c) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/><path d="M12 13l1 2 2.2.3-1.6 1.5.4 2.2-2-1-2 1 .4-2.2-1.6-1.5 2.2-.3z"/></svg>,
  // v85: рассадка — круглый стол и стулья
  seat: (c) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="4.5"/><path d="M12 3.2v1.6M12 19.2v1.6M3.2 12h1.6M19.2 12h1.6"/><rect x="9.5" y="1.5" width="5" height="2.6" rx="1"/><rect x="9.5" y="19.9" width="5" height="2.6" rx="1"/></svg>,
  // v84: спасибо от гостей — сердце с галочкой
  thanks: (c) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/><path d="M9.5 11.5l1.8 1.8 3.4-3.6"/></svg>,
  // v110 (Доп. 423): значки кнопок-групп вкладок — «На смене» (клош), «Потренироваться» (гантель), «Управление» (ползунки),
  // «Мой путь» (флажок), «Помощь и настройки» (шестерёнка)
  cloche: (c) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M3 18h18"/><path d="M5 18a7 7 0 0 1 14 0"/><path d="M12 11V9.5"/><circle cx="12" cy="8.2" r="1.3"/><path d="M8.5 14.5a3.6 3.6 0 0 1 2-2"/></svg>,
  dumbbell: (c) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M7 12h10"/><rect x="4" y="7.5" width="3" height="9" rx="1.2"/><rect x="17" y="7.5" width="3" height="9" rx="1.2"/><path d="M2.5 10v4M21.5 10v4"/></svg>,
  sliders: (c) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/></svg>,
  flag: (c) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M5 21V4"/><path d="M5 4.5h12.5l-2.4 4 2.4 4H5"/></svg>,
  gear: (c) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M18.92 10.02L21.42 10.17L21.42 13.83L18.92 13.98L18.30 15.49L19.96 17.37L17.37 19.96L15.49 18.30L13.98 18.92L13.83 21.42L10.17 21.42L10.02 18.92L8.51 18.30L6.63 19.96L4.04 17.37L5.70 15.49L5.08 13.98L2.58 13.83L2.58 10.17L5.08 10.02L5.70 8.51L4.04 6.63L6.63 4.04L8.51 5.70L10.02 5.08L10.17 2.58L13.83 2.58L13.98 5.08L15.49 5.70L17.37 4.04L19.96 6.63L18.30 8.51Z"/><circle cx="12" cy="12" r="3"/></svg>,
  // v110 (Доп. 423): «Спасибо от коллег» — сердце в облачке чата (их говорят карточкой в «Вся команда»); было то же сердце, что у гостей
  peer: (c) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v9a1.5 1.5 0 0 1-1.5 1.5H10l-4.5 4v-4A1.5 1.5 0 0 1 4 14.5z"/><path d="M12 13.4s-3.3-2-3.3-4.3a1.75 1.75 0 0 1 3.3-.85 1.75 1.75 0 0 1 3.3.85c0 2.3-3.3 4.3-3.3 4.3z"/></svg>,
  // v83: случаи из нашего зала — реплика с историей
  cases: (c) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v9a1.5 1.5 0 0 1-1.5 1.5H10l-4.5 4v-4h0A1.5 1.5 0 0 1 4 14.5z"/><path d="M8 8.5h8M8 11.5h5"/></svg>,
  // v90: чат смены — два облачка разговора (как значок в верхней строке)
  chat: (c) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M14.6 8.4V6.3a1.6 1.6 0 0 0-1.6-1.6H4.7a1.6 1.6 0 0 0-1.6 1.6v5.4a1.6 1.6 0 0 0 1.6 1.6h.9v2.4l2.4-2"/><path d="M8.7 10.6A1.6 1.6 0 0 1 10.3 9h8.4a1.6 1.6 0 0 1 1.6 1.6v5a1.6 1.6 0 0 1-1.6 1.6h-.9v2.5l-3.1-2.5h-4.4a1.6 1.6 0 0 1-1.6-1.6z"/></svg>,
  // v82: брифинг смены — рупор
  brief: (c) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M4 9.5h3l9-5v15l-9-5H4a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1z"/><path d="M7 14.5l1.5 5h2.6L9.6 14.5"/><path d="M19.5 9.5a3.5 3.5 0 0 1 0 5"/></svg>,
  // v31: «Погреб тем» — бокал с уровнем вина
  cellar: (c) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M6 3h12c0 6-2 11-6 13-4-2-6-7-6-13z"/><path d="M7 8.5h10"/><path d="M12 16v5M8.5 21h7"/></svg>,
  // v40: «Путь мастера» — медаль: лента и круг с маленькой звездой
  mastery: (c) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M6.5 2.5h3.1l1.8 6.5M6.5 2.5l2.7 7.2M17.5 2.5h-3.1l-1.8 6.5M17.5 2.5l-2.7 7.2"/><circle cx="12" cy="15" r="6"/><path d="M12 12.7l.59 1.59 1.69.07-1.33 1.05.46 1.63L12 16.1l-1.41.94.46-1.63-1.33-1.05 1.69-.07z"/></svg>,
  // v99 (Доп. 412): «Опаздываю» — часы на бегу; смены в календаре телефона — листок со стрелкой; «Сервер» — стопка дисков
  late: (c) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><circle cx="14" cy="12.5" r="7"/><path d="M14 8.8v3.9l2.5 1.5"/><path d="M2.5 9.3h3M1.5 12.5h3M2.5 15.7h3"/></svg>,
  calendar: (c) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/><path d="M9 15.5l2.2 2.2 4-4.4"/></svg>,
  // v106 (Доп. 419): «Утро руководителя» — солнце над чертой горизонта
  morning: (c) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M3 18h18"/><path d="M7 18a5 5 0 0 1 10 0"/><path d="M12 8V5.5"/><path d="M5.3 11.3L3.6 9.6"/><path d="M18.7 11.3l1.7-1.7"/><path d="M8 21.5h8"/></svg>,
  server: (c) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><ellipse cx="12" cy="5.5" rx="7.5" ry="2.8"/><path d="M4.5 5.5v6c0 1.6 3.4 2.8 7.5 2.8s7.5-1.2 7.5-2.8v-6"/><path d="M4.5 11.5v6c0 1.6 3.4 2.8 7.5 2.8s7.5-1.2 7.5-2.8v-6"/><path d="M8 9.6v.01M8 15.6v.01"/></svg>,
  gain: (c) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M3 20h18"/><path d="M5 16l4.5-4.5 3.5 3 6-6.5"/><path d="M14.5 8h4.5v4.5"/></svg>,   // v109 (Доп. 422): «Что дало обучение»
  about: (c) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M3 21h18"/><path d="M5 21V10l7-5 7 5v11"/><path d="M10 21v-5h4v5"/><path d="M8.5 11.5h7"/></svg>,   // v139 (Доп. 454): «О нас», фасад с вывеской
};

// v110 (Доп. 423): какой значок у кнопки-группы
export const GROUP_ICON = { "На смене": "cloche", "Потренироваться": "dumbbell", "Первая неделя": "onboarding", "Управление": "sliders", "Команда": "team",
  "Моё обучение": "book", "Мой путь": "flag", "Итоги и документы": "report", "Вместе": "pair", "Помощь и настройки": "gear" };
// какие группы открыты: { shift: [названия], team: […], me: […] }; "all" — все (так их открывают старые проверки)
export const HUB_OPEN_KEY = "sa_hub_open";
export function readHubOpen() {
  try { const v = localStorage.getItem(HUB_OPEN_KEY); if (v === "all") return "all"; const o = JSON.parse(v || "{}"); return o && typeof o === "object" && !Array.isArray(o) ? o : {}; } catch (e) { return {}; }
}
/** Подпись свёрнутой группы — разделы внутри: «Утро руководителя · Опаздываю · Брифинг смены…» */
export const groupPreview = (run) => run.map((it) => it.label).join(" · ");
/** Счётчик на свёрнутой группе: первое число внутри (непрочитанные в чате, «ждут разбора»), иначе «новое» */
export function groupBadge(run) {
  const n = run.find((it) => it.badge != null && /^\d+$/.test(String(it.badge)));
  if (n) return { text: String(n.badge), red: !!n.red };
  const t = run.find((it) => it.badge);
  return t ? { text: "новое", red: !!t.red } : null;
}

// v114 (Доп. 427): карточки хаба въезжают все разом (без очереди по 45 мс: «как будто подгружается», владелец, 30.10);
// общего въезда экрана у вкладок-хабов нет (App.jsx, HUB_TABS) — карточка въезжает один раз, а не дважды
// v150 (Доп. 474): у заголовка вкладки — её значок из панели вкладок в линзе (в 44×36 логотип с надписью читался пятном);
// у «Я» — инициалы, как в «Аккаунте» (руководителю-владельцу — корона). Логотип остаётся для хаба без своего значка.
const HUB_MARK = { shift: "daily", team: "team" };
export function HubScreen({ T, a11y, title, subtitle, items = [], footer, hero, hintKey, hintSteps, compactGroups = null, groupOrder = null, fold = false, hubId = "", avatar = null, avatarLayer = null }) {
  // v110 (Доп. 423): fold — группы кнопками (владелец, 30.10: «кнопка «На смене», нажимаешь — и там всё, что связано со
  // сменой»): нажал — группа развернулась строками, ещё раз — свернулась; что открыто, помнится
  const hid = hubId || String(title || "");
  const [openAll, setOpenAll] = React.useState(() => readHubOpen());
  const isOpen = (name) => openAll === "all" || (Array.isArray(openAll[hid]) && openAll[hid].includes(name));
  // v110 (Доп. 423): compactGroups === true — все группы строками в одной карточке (владелец, 30.10: «навести порядок и прийти
  // к минимализму» — раньше одни группы строками, другие отдельными плашками)
  const compactOf = (name) => compactGroups === true || (Array.isArray(compactGroups) && compactGroups.includes(name));
  // Подсказка вкладки. Ключ и тексты приходят снаружи: HubScreen общий для
  // «Смены» и «Команды», а объяснять им надо разное — и по-разному для
  // сотрудника и руководителя.
  const [hint, hintDone] = useHintOnce(hintKey || "hub", !!hintKey && !!(hintSteps || []).length);
  const [hstep, setHstep] = React.useState(0);
  // v52: широкий экран — колонка до 1080 px: слева то, что происходит сегодня (смена, квест, лидеры, прогресс),
  // справа разделы плитками в две-три колонки. Портрет — прежний список.
  const wide = useViewport().wide;
  useColumn(wide ? 1080 : 0);
  const gold = a11y ? pcolor("#7A5D2A") : pcolor("#D2A85A");
  const text = T.modTitle?.color || (a11y ? "#2A1F0E" : "#EFE4C8");
  const sub = T.modSub?.color || (a11y ? "#6B5B40" : pcolor("#9C8760"));
  // «Морозный след»: иней без блюра
  const frost = {
    background: a11y ? "rgba(250,242,222,0.62)" : pcolor("rgba(226,186,116,0.09)"),
    border: a11y ? pcss("1px solid rgba(139,106,48,0.30)") : "1px solid rgba(255,255,255,0.13)",
    boxShadow: a11y
      ? pcss("inset 0 0 26px rgba(255,255,255,0.55), inset 0 1px 0 rgba(255,255,255,0.9), 0 6px 18px rgba(120,85,25,0.14)")
      : "inset 0 0 26px rgba(255,248,230,0.07), inset 0 1px 0 rgba(255,255,255,0.12), 0 8px 24px rgba(0,0,0,0.45)",
  };
  // v150 (Доп. 474): знак у заголовка — линза, как значки групп ниже: у «Смены» и «Команды» — значок вкладки, у «Я» — инициалы
  // (у владельца — корона). Владелец (13.11) про золотой круг с инициалами: «Может иконку сотрудника тоже линзой сделаем?»
  const meMark = hubId === "me" && avatar && (avatar.admin || avatar.initials)
    ? (avatar.admin ? UI_SVG.crown(gold, 20) : <span style={{ color: gold, fontSize: 16, fontWeight: "bold", fontFamily: "Georgia, serif", letterSpacing: 0.5, lineHeight: 1 }}>{avatar.initials}</span>)
    : null;
  const markIc = meMark || (HUB_MARK[hubId] && NAV_ICONS[HUB_MARK[hubId]] ? NAV_ICONS[HUB_MARK[hubId]](gold) : null);
  return (
    <div style={T.screen} className="sa-screen sa-hubscreen">
      <div style={{ padding: "18px 16px 8px", display: "flex", alignItems: "center", gap: 12 }}>
        {markIc ? (
          <span data-hub-mark={meMark ? "avatar" : hubId} data-lens="disc" aria-hidden={meMark && avatarLayer ? undefined : "true"} style={{ width: 44, height: 44, boxSizing: "border-box", borderRadius: "50%", flexShrink: 0, display: "grid", placeItems: "center",
            background: a11y ? pcolor("rgba(139,106,48,0.10)") : pcolor("rgba(200,169,110,0.13)"), border: `1px solid ${gold}55`, ...(meMark && avatarLayer ? { position: "relative" } : null) }}>{markIc}{/* v158 (Доп. 483): своё фото и лист «Моё фото» (ui/staff-photo.jsx MyFaceLayer) */}{meMark && avatarLayer ? avatarLayer : null}</span>
        ) : <img src={LOGO_SRC_DARK} alt="" aria-hidden="true" decoding="sync" style={{ width: 44, height: 36, objectFit: "contain", filter: a11y ? "none" : "brightness(0) saturate(100%) invert(95%) sepia(10%) saturate(400%) hue-rotate(340deg) brightness(98%)" }} />}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontFamily: "Georgia, serif", fontSize: 25, color: text, lineHeight: 1.15 }}>{title}</div>
          {subtitle && <div style={{ fontSize: 12.5, color: sub, marginTop: 2 }}>{subtitle}</div>}
        </div>
      </div>
      {(() => {
        const hintEl = hint && (hintSteps || []).length ? (() => {
          const last = hstep >= hintSteps.length - 1;
          return (
            <HintBubble a11y={a11y} text={hintSteps[hstep]} arrow="up"
              step={hstep + 1} total={hintSteps.length}
              onNext={last ? null : () => setHstep(v => v + 1)}
              onClose={hintDone} style={{ margin:"4px 0 8px" }} />
          );
        })() : null;
        const list = items.filter(Boolean);
        const badgeEl = (it, c) => it.badge ? <span style={{ minWidth: 22, height: 22, padding: "0 7px", borderRadius: 12, background: c, color: a11y ? "#fff" : "#1a160f", fontSize: 12.5, fontWeight: "bold", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{it.badge}</span>
          : <span style={{ color: c, fontSize: 21, opacity: 0.7, flexShrink: 0 }}>›</span>;
        const card = (it, idx) => {
          const c = it.red ? (a11y ? "#A33A2A" : "#E07A6E") : gold;
          const go = () => { vibrate("light"); it.onClick && it.onClick(); };
          return (
            <div key={it.key} className="sa-card sa-pagein" data-lens-card="" onClick={go} {...onActivate(go)} aria-label={it.label}
              style={{ ...frost, borderRadius: 18, padding: "13px 14px", display: "flex", alignItems: "center", gap: 12, cursor: "pointer", position: "relative", overflow: "hidden", WebkitTapHighlightColor: "transparent" }}>
              {/* v73 (Доп. 386): косого блика поверх плитки больше нет — примета сгенерированных интерфейсов */}
              {/* v78 (Доп. 391): значок без плашки — квадрат со значком, заголовок, подпись и «›» на каждом экране был
                  самым узнаваемым шаблоном сгенерированных интерфейсов; цвет, свечение карточки и сам значок — прежние */}
              <div data-hub-ic="" style={{ width: 32, height: 44, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
                {(ICON[it.icon] || ICON.book)(c)}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontFamily: "Georgia, serif", fontSize: 16, color: it.red ? c : text, lineHeight: 1.25 }}>{it.label}</div>
                {it.sub && <div style={{ fontSize: 12.5, color: sub, marginTop: 2, lineHeight: 1.4 }}>{it.sub}</div>}
              </div>
              {badgeEl(it, c)}
            </div>
          );
        };
        // v71: разделы группами. Аудит v70: «Я» — 12 одинаковых карточек подряд, «Команда» у руководителя — 10, и
        // «Сотрудники» с «Собеседованием» в самом низу. У пункта может быть group — над первым пунктом группы
        // встаёт заголовок; группа из compactGroups — строками в одной карточке (как список настроек телефона).
        const head = (g, k) => (
          <div key={"g:" + k} data-hub-group={g} role="heading" aria-level={2}
            style={{ gridColumn: "1 / -1", ...labelStyle(tsize(14.5, 16)), color: gold, opacity: 0.9, margin: k ? "10px 4px 0" : "2px 4px 0" }}>{g}</div>
        );
        const rows = (group, idx0, attrs = {}) => (
          <div key={"c:" + group[0].key} data-hub-compact data-lens-card="" className="sa-pagein" {...attrs} style={{ ...frost, borderRadius: 18, padding: "2px 0" }}>
            {rowList(group)}
          </div>
        );
        function rowList(group) {
          return (<>
            {group.map((it, j) => {
              const c = it.red ? (a11y ? "#A33A2A" : "#E07A6E") : gold;
              const go = () => { vibrate("light"); it.onClick && it.onClick(); };
              return (
                <div key={it.key} className="sa-card" onClick={go} {...onActivate(go)} aria-label={it.label}
                  style={{ display: "flex", alignItems: "center", gap: 12, padding: "11px 14px", minHeight: 48, boxSizing: "border-box", cursor: "pointer", WebkitTapHighlightColor: "transparent",
                    borderTop: j ? `1px solid ${a11y ? pcolor("rgba(139,106,48,0.16)") : "rgba(255,240,210,0.08)"}` : "none" }}>
                  <span data-hub-ic="" style={{ width: 24, height: 24, flexShrink: 0, display: "inline-flex", alignItems: "center", justifyContent: "center", transform: "scale(0.86)" }}>{(ICON[it.icon] || ICON.book)(c)}</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontFamily: "Georgia, serif", fontSize: 15.5, color: it.red ? c : text, lineHeight: 1.25 }}>{it.label}</div>
                    {it.sub && it.subCompact !== false ? <div style={{ fontSize: 12, color: sub, marginTop: 1, lineHeight: 1.35, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{it.sub}</div> : null}
                  </div>
                  {badgeEl(it, c)}
                </div>
              );
            })}
          </>);
        }
        // v110: кнопка-группа: значок, название, разделы одной строкой, счётчик (пока свёрнута), стрелка; развёрнута — строки
        const toggle = (name, names) => {
          vibrate("light");
          setOpenAll((prev) => {
            const cur = prev === "all" ? names.slice() : Array.isArray(prev[hid]) ? prev[hid] : [];
            const nextList = cur.includes(name) ? cur.filter((x) => x !== name) : [...cur, name];
            const next = { ...(prev === "all" ? {} : prev), [hid]: nextList };
            try { localStorage.setItem(HUB_OPEN_KEY, JSON.stringify(next)); } catch (e) { /* */ }
            return next;
          });
        };
        const foldCard = (name, run, idx0, names) => {
          const open = isOpen(name), bdg = !open ? groupBadge(run) : null;
          const ic = GROUP_ICON[name] || run[0].icon;
          const rid = "hubg-" + hid + "-" + idx0;
          return (
            <div key={"f:" + name} data-hub-group={name} data-hub-open={open ? "1" : "0"} data-lens-card="" className="sa-pagein"
              style={{ ...frost, borderRadius: 18, padding: 0, overflow: "hidden" }}>
              <button type="button" data-hub-toggle={name} aria-expanded={open} aria-controls={rid} onClick={() => toggle(name, names)}
                aria-label={name + (bdg ? (bdg.text === "новое" ? ", есть новое" : ", новых: " + bdg.text) : "")}
                style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", padding: "14px 14px", minHeight: 60, boxSizing: "border-box", border: 0, background: "none",
                  textAlign: "left", cursor: "pointer", color: text, WebkitTapHighlightColor: "transparent", font: "inherit" }}>
                {/* счётчик свёрнутой группы — кружком на значке (число) или точкой («новое»): название и разделы не теснит */}
                <span data-hub-ic="" data-lens="disc" data-hub-disc="" style={{ position: "relative", width: 32, height: 32, flexShrink: 0, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
                  {(ICON[ic] || ICON.book)(gold)}
                  {bdg ? (bdg.text === "новое"
                    ? <span data-hub-badge="новое" aria-hidden="true" style={{ position: "absolute", zIndex: 1, top: 1, right: -1, width: 10, height: 10, borderRadius: "50%", background: bdg.red ? (a11y ? "#A33A2A" : "#E07A6E") : gold,
                        boxShadow: "0 0 0 2px " + (a11y ? "#F6EEDC" : "#2A2114") }} />
                    : <span data-hub-badge={bdg.text} aria-hidden="true" style={{ position: "absolute", zIndex: 1, top: -6, right: -9, minWidth: 18, height: 18, padding: "0 5px", boxSizing: "border-box", borderRadius: 10,
                        background: bdg.red ? (a11y ? "#A33A2A" : "#E07A6E") : gold, color: a11y ? "#fff" : "#1a160f", fontSize: 11, fontWeight: "bold", lineHeight: "18px", textAlign: "center",
                        boxShadow: "0 0 0 2px " + (a11y ? "#F6EEDC" : "#2A2114") }}>{bdg.text}</span>) : null}
                </span>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span data-hub-name="" style={{ display: "block", fontFamily: "Georgia, serif", fontSize: 17, color: text, lineHeight: 1.25, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{name}</span>
                  {/* v232 (Доп. 558): разделы группы — до двух строк (было: одна строка, обрыв «Чек-лис…» посреди слова) */}
                  {!open ? <span data-hub-preview="" style={{ display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: 2, fontSize: 12.5, color: sub, marginTop: 2, lineHeight: 1.35, overflow: "hidden" }}>{groupPreview(run)}</span> : null}
                </span>
                <svg className="sa-hubchev" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={gold} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
                  style={{ flexShrink: 0, opacity: 0.8, transform: open ? "rotate(180deg)" : "none" }}><path d="M6 9.5l6 6 6-6"/></svg>
              </button>
              {open ? <div id={rid} data-hub-compact="" className="sa-hubrows" style={{ borderTop: `1px solid ${a11y ? pcolor("rgba(139,106,48,0.16)") : "rgba(255,240,210,0.08)"}` }}>{rowList(run)}</div> : null}
            </div>
          );
        };
        // группа из одного раздела — сам раздел, того же вида, что кнопка-группа (значок, название, подпись, «›»)
        const soloCard = (it, idx0, name) => {
          const c = it.red ? (a11y ? "#A33A2A" : "#E07A6E") : gold;
          const go = () => { vibrate("light"); it.onClick && it.onClick(); };
          return (
            <div key={"s:" + it.key} data-hub-group={name} data-hub-single="" data-lens-card="" className="sa-pagein" style={{ ...frost, borderRadius: 18, padding: 0 }}>
              <div className="sa-card" onClick={go} {...onActivate(go)} aria-label={it.label}
                style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 14px", minHeight: 60, boxSizing: "border-box", cursor: "pointer", WebkitTapHighlightColor: "transparent" }}>
                <span data-hub-ic="" data-lens="disc" data-hub-disc="" style={{ width: 32, height: 32, flexShrink: 0, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>{(ICON[it.icon] || ICON.book)(c)}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontFamily: "Georgia, serif", fontSize: 17, color: it.red ? c : text, lineHeight: 1.25 }}>{it.label}</div>
                  {it.sub ? <div style={{ fontSize: 12, color: sub, marginTop: 2, lineHeight: 1.35, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{it.sub}</div> : null}
                </div>
                {badgeEl(it, c)}
              </div>
            </div>
          );
        };
        const grouped = list.some((it) => it.group);
        const tiles = [];
        if (!grouped) list.forEach((it, idx) => tiles.push(card(it, idx)));
        else {
          // группы — в порядке groupOrder, остальные — в порядке появления; внутри группы порядок пунктов прежний
          const names = [];
          list.forEach((it) => { const n = it.group || ""; if (!names.includes(n)) names.push(n); });
          const rank = (n) => { const k = (groupOrder || []).indexOf(n); return k < 0 ? 100 + names.indexOf(n) : k; };
          names.sort((a, b) => rank(a) - rank(b));
          let idx = 0;
          const multi = names.filter((n) => n && list.filter((it) => (it.group || "") === n).length > 1);
          names.forEach((name, g) => {
            const run = list.filter((it) => (it.group || "") === name);
            // v110: группы кнопками — заголовка над ними нет (название — на самой кнопке); группа из одного раздела — сам раздел
            if (!wide && fold && name && run.length > 1) tiles.push(foldCard(name, run, idx, multi));
            else if (!wide && fold && name) tiles.push(soloCard(run[0], idx, name));
            else {
              if (name) tiles.push(head(name, g));
              if (!wide && compactOf(name)) tiles.push(rows(run, idx));
              else run.forEach((it, j) => tiles.push(card(it, idx + j)));
            }
            idx += run.length;
          });
        }
        return wide ? (
          <div className="sa-hub2" data-hub2="">
            <div className="sa-hub2-l">{hero}{hintEl}</div>
            <div className="sa-hub2-r"><div className="sa-hubtiles">{tiles}</div>{footer}</div>
          </div>
        ) : (
          <div style={{ padding: "6px 16px 100px", display: "flex", flexDirection: "column", gap: 10 }}>
            {hero}
            {hintEl}
            {tiles}
            {footer}
          </div>
        );
      })()}
    </div>
  );
}

// ── Дополнение 145: живые блоки над списками хабов и скелет ──────────────────
export const frostOf = (a11y) => ({
  background: a11y ? "rgba(250,242,222,0.62)" : pcolor("rgba(226,186,116,0.09)"),
  border: a11y ? pcss("1px solid rgba(139,106,48,0.30)") : "1px solid rgba(255,255,255,0.13)",
  boxShadow: a11y
    ? pcss("inset 0 0 26px rgba(255,255,255,0.55), inset 0 1px 0 rgba(255,255,255,0.9), 0 6px 18px rgba(120,85,25,0.14)")
    : "inset 0 0 26px rgba(255,248,230,0.07), inset 0 1px 0 rgba(255,255,255,0.12), 0 8px 24px rgba(0,0,0,0.45)",
});
const tagStyle = (a11y) => ({ ...labelStyle(tsize(13.5, 14.5)), color: a11y ? pcolor("#7A5D2A") : pcolor("#D2A85A") });

/** Скелет карточки — пока данные едут (мерцание из css: .sa-skel). */
export function SkeletonCard({ a11y, h = 74, style }) {
  return <div className="sa-skel" aria-hidden="true" style={{ height: h, borderRadius: 18, border: a11y ? pcss("1px solid rgba(139,106,48,0.18)") : "1px solid rgba(255,255,255,0.07)", ...style }} />;
}

const DAYS = WEEKDAY, MONTHS = MONTH_GEN;   // v59: один словарь дат (lib/dates.js)

// v157 (Доп. 481): кружок коллеги — стекло с буквами, как «АС» у заголовка «Я»; у старшего ободок ярче
// v158 (Доп. 483): who — строка графика («Ким Мария»): есть у человека фото — оно ложится поверх букв (ui/staff-photo.jsx)
const MateDisc = ({ a11y, text, lead = false, more = false, who = null, zoom = false }) => (
  <span data-lens="disc" data-mate={lead ? "lead" : more ? "more" : "one"} style={{ position: "relative", width: lead ? 34 : 30, height: lead ? 34 : 30, boxSizing: "border-box", borderRadius: "50%", flexShrink: 0,
    display: "grid", placeItems: "center", fontFamily: "Georgia, serif", fontSize: lead ? 12.5 : 11.5, lineHeight: 1, letterSpacing: 0.2, color: a11y ? pcolor("#7A5D2A") : pcolor("#E8C983"),
    background: a11y ? pcolor("rgba(139,106,48,0.10)") : pcolor("rgba(200,169,110,0.13)"),
    border: "1px solid " + (a11y ? (lead ? pcolor("rgba(122,93,42,0.8)") : pcolor("rgba(139,106,48,0.42)")) : (lead ? pcolor("rgba(232,201,131,0.85)") : pcolor("rgba(214,178,102,0.4)"))) }}>{text}{who && !more ? <FaceImg who={who} zoom={zoom} quiet sub={lead ? "Старший смены" : ""} /> : null}</span>
);

/** «Смена»: сегодняшняя смена из офлайн-сводки графика (sa_today_shift). */
// v232 (Доп. 558): частые дела смены — кнопками прямо в карточке смены. Разбор 01.12: из инструментов смены живут график,
// пожелания и обмены (33 пожелания и 21 обмен), а они лежали в свёрнутой группе «На смене». quick — [{ key, label, onClick }]
export function ShiftQuick({ a11y, quick = [] }) {
  const list = (quick || []).filter((q) => q && q.label && q.onClick);
  if (!list.length) return null;
  const gold = a11y ? pcolor("#7A5D2A") : pcolor("#D9B87C");
  const pill = { display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6, padding: "9px 13px", borderRadius: 999, fontFamily: "Georgia, serif",
    fontSize: tsize(13, 14), color: gold, cursor: "pointer", WebkitTapHighlightColor: "transparent", whiteSpace: "nowrap", flex: "1 1 auto",
    border: "1px solid " + (a11y ? pcolor("rgba(139,106,48,0.45)") : pcolor("rgba(200,169,110,0.45)")), background: a11y ? "rgba(255,252,244,0.6)" : "rgba(255,250,238,0.03)" };
  return (
    <div data-shift-quick={list.length} role="group" aria-label="Частые дела смены" style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
      {list.map((q) => (
        <span key={q.key} data-shift-quick-btn={q.key} data-lens-btn="soft" role="button" tabIndex={0} style={pill}
          onClick={(e) => { e.stopPropagation(); vibrate("light"); q.onClick(); }}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); q.onClick(); } }}>{q.label}</span>
      ))}
    </div>
  );
}

export function ShiftHero({ a11y, onOpen, shift = null, mates = null, quick = null }) {
  const t = new Date();
  const key = t.getFullYear() + "-" + String(t.getMonth() + 1).padStart(2, "0") + "-" + String(t.getDate()).padStart(2, "0");
  let label = null;
  try { const r = JSON.parse(localStorage.getItem("sa_today_shift") || "null"); if (r && r.date === key && r.label) label = r.label; } catch (e) {}
  // v31: сводки экрана графика нет — берём ту же смену, что видят квест и разминка (своя копия
  // графика). Раньше здесь было «Сегодня смен нет», а квест ниже показывал «Вечер · 16:00–24:00»
  if (!label && shift) label = shift.off ? "выходной" : (shift.label || shiftLabel(shift) || null);
  const off = label === "выходной";
  const text = a11y ? "#2A1F0E" : "#EFE4C8", sub = a11y ? "#6B5B40" : SUB_DARK, gold = a11y ? pcolor("#7A5D2A") : pcolor("#D2A85A");
  const go = () => { vibrate("light"); onOpen && onOpen(); };
  const crew = !off && label && mates && Array.isArray(mates.mates) && mates.mates.length ? mates : null;
  return (
    <div className="sa-card sa-pagein" data-lens-card="" onClick={go} {...onActivate(go)} style={{ ...frostOf(a11y), borderRadius: 18, padding: "14px 16px", cursor: "pointer", marginBottom: 4 }}>
      <div style={tagStyle(a11y)}>Сегодня · {DAYS[t.getDay()]}, {t.getDate()} {MONTHS[t.getMonth()]}</div>
      {label ? (<>
        <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginTop: 6 }}>
          <div style={{ fontFamily: "Georgia, serif", fontSize: 25, color: off ? gold : text, lineHeight: 1.1 }}>
            {off ? "Выходной" : label}
          </div>
        </div>
        {/* v157 (Доп. 481): кто сегодня со мной — кружки коллег и кто старший, из копии графика на телефоне (lib/shift-mates.js);
            копии нет или сегодня один — прежняя строка */}
        {crew ? (
          <div data-shift-mates={crew.mates.length} style={{ marginTop: 12, paddingTop: 11, borderTop: "1px dashed " + (a11y ? pcolor("rgba(122,93,42,0.25)") : pcolor("rgba(214,178,102,0.2)")), display: "flex", alignItems: "center", gap: 11 }}>
            <span aria-hidden="true" style={{ display: "flex", alignItems: "center", gap: 5, flexShrink: 0 }}>
              {crew.mates.slice(0, crew.mates.length > 3 ? 2 : 3).map((m) => <MateDisc key={m.id} a11y={a11y} text={m.ini} lead={m.lead} who={{ full: m.full }} zoom />)}
              {crew.mates.length > 3 ? <MateDisc a11y={a11y} text={"+" + (crew.mates.length - 2)} more /> : null}
            </span>
            <span style={{ minWidth: 0 }}>
              <span data-shift-mates-names="" style={{ display: "block", fontFamily: "Georgia, serif", fontSize: tsize(14, 15), lineHeight: 1.25, color: text }}>{matesLine(crew.mates)}</span>
              <span data-shift-mates-note="" style={{ display: "block", ...tagStyle(a11y), fontSize: tsize(12.5, 13.5), lineHeight: 1.3, marginTop: 2 }}>{matesNote(crew)}</span>
            </span>
          </div>
        ) : (
          <div style={{ fontSize: 12.5, color: sub, marginTop: 4 }}>
            {off ? "Отдыхай, а завтра загляни в график" : "Тап покажет, кто в смене с тобой и кто старший"}
          </div>
        )}
      </>) : (
        /* «Смена не найдена» читалось как ошибка приложения, хотя это просто
           выходной или ещё не составленный график. Общий пустой вид и человечная
           формулировка вместо технической. */
        <div style={{ marginTop: 8 }}>
          <EmptyState a11y={a11y} title="Сегодня смен нет"
            hint="В графике виден весь месяц и твой ближайший день"
            action="Открыть график" onAction={go}
            icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={gold} strokeWidth="1.6" strokeLinecap="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/></svg>} />
        </div>
      )}
      {quick ? <ShiftQuick a11y={a11y} quick={quick} /> : null}
    </div>
  );
}

/** v110 (Доп. 423): «Смена» новичка — «Первая неделя» карточкой с прогрессом под сегодняшней сменой (было: группа «Первая неделя»
 *  с единственным пунктом «Первая неделя»). line — первая смена или «План по дням…», done из total — план недели. */
export function NewbieHero({ a11y, line = "", done = 0, total = 0, onOpen }) {
  const text = a11y ? "#2A1F0E" : "#EFE4C8", sub = a11y ? "#6B5B40" : SUB_DARK;
  const go = () => { vibrate("light"); onOpen && onOpen(); };
  const p = total ? Math.round((done / total) * 100) : 0;
  return (
    <div className="sa-card sa-pagein" data-nb-hero="" data-lens-card="" aria-label="Первая неделя" onClick={go} {...onActivate(go)} style={{ ...frostOf(a11y), borderRadius: 18, padding: "14px 16px", cursor: "pointer", marginBottom: 4 }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
        <div style={{ ...tagStyle(a11y), flex: 1 }}>Первая неделя</div>
        {total ? <div style={{ fontSize: 12, color: sub }} data-nb-hero-done={done}>сделано {done} из {total}</div> : null}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 6 }}>
        <div style={{ flex: 1, minWidth: 0, fontFamily: "Georgia, serif", fontSize: 18, color: text, lineHeight: 1.3 }}>{line}</div>
        <span aria-hidden="true" style={{ color: a11y ? pcolor("#7A5D2A") : pcolor("#D2A85A"), fontSize: 21, opacity: 0.7, flexShrink: 0 }}>›</span>
      </div>
      {total ? (
        <div aria-hidden="true" style={{ height: 6, borderRadius: 6, marginTop: 10, overflow: "hidden", background: a11y ? pcolor("rgba(140,105,40,0.16)") : pcolor("rgba(160,120,60,0.2)") }}>
          <div style={{ width: p + "%", height: "100%", borderRadius: 6, background: pcss("linear-gradient(90deg,#C8A96E,#7A5D2A)") }} />
        </div>) : null}
    </div>
  );
}

/** «Команда»: три лидера по среднему баллу тестов. */
export function TeamHero({ a11y, leaderboard = [], profile, onOpen }) {
  const text = a11y ? "#2A1F0E" : "#EFE4C8", sub = a11y ? "#6B5B40" : SUB_DARK, gold = a11y ? pcolor("#7A5D2A") : pcolor("#D2A85A");
  const mine = profile?.restaurant;
  const pool = mine ? leaderboard.filter(p => p.restaurant === mine) : leaderboard;
  const top = pool.slice(0, 3);
  const me = pool.findIndex(p => p.name === profile?.name && (p.surname || "") === (profile?.surname || ""));
  // Доп. 311: и место во всей сети — когда заведений больше одного
  const nets = new Set(leaderboard.map(p => p.restaurant || "")).size;
  const meNet = mine && nets > 1 ? leaderboard.findIndex(p => p.name === profile?.name && (p.surname || "") === (profile?.surname || "")) : -1;
  const go = () => { vibrate("light"); onOpen && onOpen(); };
  if (!top.length) return (
    <div className="sa-card sa-pagein" data-lens-card="" onClick={go} {...onActivate(go)} style={{ ...frostOf(a11y), borderRadius: 18, padding: "14px 16px", cursor: "pointer", marginBottom: 4 }}>
      <div style={tagStyle(a11y)}>Лидеры ресторана</div>
      <div style={{ fontFamily: "Georgia, serif", fontSize: 16, color: text, marginTop: 6 }}>Пока пусто</div>
      <div style={{ fontSize: 12.5, color: sub, marginTop: 2 }}>Первый пройденный тест откроет рейтинг</div>
    </div>
  );
  const medal = ["#E8C56A", "#C9C9C9", "#C89A6E"];
  return (
    <div className="sa-card sa-pagein" data-lens-card="" onClick={go} {...onActivate(go)} style={{ ...frostOf(a11y), borderRadius: 18, padding: "14px 16px", cursor: "pointer", marginBottom: 4 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <div style={tagStyle(a11y)}>Лидеры ресторана</div>
        {me >= 0 && <div style={{ fontSize: 11, color: sub }}>ты <span style={{ color: gold }}>{me + 1}-й</span>{meNet >= 0 ? <> · в сети <span style={{ color: gold }}>{meNet + 1}-й</span></> : null}</div>}
      </div>
      <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
        {top.map((p, i) => {
          const ini = `${(p.name || "?")[0]}${(p.surname || "")[0] || ""}`.toUpperCase();
          return (
            /* v58 (Доп. 371): медальон над именем — имени достаётся вся ширина ячейки, «Ангели…» больше нет */
            <div key={i} data-leader="" style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 5, textAlign: "center" }}>
              <div style={{ width: 34, height: 34, borderRadius: "50%", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Georgia, serif", fontSize: 12.5, color: a11y ? "#2A1F0E" : "#1a160f", background: medal[i], boxShadow: `0 0 0 2px ${medal[i]}55`, position: "relative" }}>{ini}<FaceImg who={{ name: p.name, surname: p.surname, restaurant: p.restaurant || (profile && profile.restaurant) || "" }} zoom quiet /></div>
              <div style={{ minWidth: 0, maxWidth: "100%" }}>
                <div data-leader-name="" style={{ fontSize: 12.5, color: text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", lineHeight: 1.2 }}>{p.name}</div>
                <div style={{ fontSize: 11, color: sub }}>{p.avg}%</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** «Я»: кольцо прогресса роли, серия дней, счётчики. */
export function MeHero({ a11y, done = 0, total = 0, streak, roleLabel, onOpen, who = "" }) {
  ensureTableCss();   // свеча серии (Доп. 288)
  ensureReplayCss();
  const text = a11y ? "#2A1F0E" : "#EFE4C8", sub = a11y ? "#6B5B40" : SUB_DARK, gold = a11y ? pcolor("#7A5D2A") : pcolor("#D2A85A");
  // v234 (Доп. 560): вернулся с урока на «Я» — кольцо доливается от того, что было видно в прошлый раз, число уроков
  // и серии подпрыгивает, свеча загорается (lib/seen-replay.js, ключ — человек, день и размер трека)
  const liveDays = streak?.count || 0, liveLit = streak && streak.last === ymd(new Date()) ? 1 : 0;
  const rp = useSeenReplay(who && total ? "me|" + who + "|" + ymd(new Date()) + "|" + total : "", { done, days: liveDays, lit: liveLit });
  const F = rp.from, up = (k) => rp.ups.includes(k);
  const shown = F ? Math.min(F.done, done) : done;
  const pct = total ? Math.round((shown / total) * 100) : 0;
  const R = 26, C = 2 * Math.PI * R;
  const go = () => { vibrate("light"); onOpen && onOpen(); };
  const days = F ? Math.min(F.days, liveDays) : liveDays;
  const lit = F ? !!F.lit : !!liveLit;
  const dword = days % 10 === 1 && days % 100 !== 11 ? "день" : days % 10 >= 2 && days % 10 <= 4 && (days % 100 < 12 || days % 100 > 14) ? "дня" : "дней";
  return (
    <div className="sa-card sa-pagein" data-lens-card="" onClick={go} {...onActivate(go)} style={{ ...frostOf(a11y), borderRadius: 18, padding: "14px 16px", cursor: "pointer", marginBottom: 4, display: "flex", alignItems: "center", gap: 12 }}>
      <svg width="68" height="68" viewBox="0 0 68 68" aria-hidden="true" style={{ flexShrink: 0 }}>
        <circle cx="34" cy="34" r={R} fill="none" stroke={a11y ? pcolor("rgba(139,106,48,0.22)") : pcolor("rgba(214,178,102,0.18)")} strokeWidth="6" />
        <circle cx="34" cy="34" r={R} fill="none" stroke={gold} strokeWidth="6" strokeLinecap="round"
          strokeDasharray={C} strokeDashoffset={C * (1 - pct / 100)} transform="rotate(-90 34 34)" style={{ transition: "stroke-dashoffset .8s cubic-bezier(.16,1,.3,1)" }} />
        <text x="34" y="38" textAnchor="middle" fontSize="13" fontFamily="Georgia, serif" fill={text} className={up("done") ? "sa-seen-up-svg" : undefined} data-me-pct="">{pct}%</text>
      </svg>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={tagStyle(a11y)}>{roleLabel || "Твой трек"}</div>
        <div data-me-done="" style={{ fontFamily: "Georgia, serif", fontSize: 16, color: text, marginTop: 4 }}><span className={up("done") ? "sa-seen-up" : undefined}>{shown}</span> из {total} {pluralGen(total, "урока", "уроков")}</div>
        <div style={{ fontSize: 12.5, color: sub, marginTop: 2 }}>
          {days > 0 ? <><span className="tbv" data-me-streak={lit ? "lit" : ""} style={{ color: gold, display: "inline-flex", alignItems: "center", gap: 3, verticalAlign: "-2px" }}><span className={up("lit") ? "sa-seen-up" : undefined} style={{ display: "inline-flex" }}><Candle s={15} lit={lit} /></span><span className={up("days") ? "sa-seen-up" : undefined}>{days}</span> {dword}</span> подряд</> : "Начни серию: заходи каждый день"}
        </div>
      </div>
    </div>
  );
}

// ── v157 (Доп. 481): «Я» — полка значков и неделя ───────────────────────────────────────────────────────────────
// Владелец (14.11) на набросок («Сейчас до значков два нажатия и прокрутка, а низ вкладки пустой. Полка показывает
// полученные и следующие значки и отметки за неделю»): «Да, все прекрасно, мне нравится». Значки — те же, что в «Пути
// мастера» (ui/mastery-card.jsx, Medal): сначала полученные (старшая ступень первой), потом те, что ближе к бронзе.
// Неделя — дни с занятием из серии (lib/streak.js: days — отмечен, frozen — выходной по графику, серию не рвёт).
const SHELF_DAYS = ["пн", "вт", "ср", "чт", "пт", "сб", "вс"];
/** Значки для полки: полученные, потом ближайшие; не больше n */
export function shelfBadges(state, n = 5) {
  const fams = state && Array.isArray(state.families) ? state.families.filter(Boolean) : [];
  const got = fams.filter((f) => f.tier > 0).sort((a, b) => b.tier - a.tier);
  const next = fams.filter((f) => !(f.tier > 0)).sort((a, b) => (Number(b.pct) || 0) - (Number(a.pct) || 0));
  return [...got, ...next].slice(0, n);
}
/** Неделя с понедельника: [{ key, dow, state: "done" | "today" | "off" | "past" | "ahead" }] */
export function shelfWeek(streak, now = new Date()) {
  const days = new Set((streak && streak.days) || []), frozen = new Set((streak && streak.frozen) || []);
  const today = ymd(now), mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
  return SHELF_DAYS.map((dow, i) => {
    const d = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i), key = ymd(d);
    return { key, dow, state: days.has(key) ? "done" : key === today ? "today" : key > today ? "ahead" : frozen.has(key) ? "off" : "past" };
  });
}
/** Подпись под «Эта неделя» */
export function shelfWeekNote(streak, now = new Date()) {
  const n = Math.max(0, Math.floor(Number(streak && streak.count) || 0));
  if (streak && streak.last === ymd(now)) return "сегодня уже есть";
  return n > 0 ? "сегодня будет " + (n + 1) + "-й\u00A0подряд" : "начни серию сегодня";
}
// v234 (Доп. 560): значок как одно растущее число — ступень тысячами, путь к следующей сотыми (сброс пути на новой ступени
// не выглядит как «уменьшилось»)
export const badgeScore = (f) => Math.max(0, Math.floor(Number(f && f.tier) || 0)) * 1000 + Math.round(Math.max(0, Math.min(1, Number(f && f.pct) || 0)) * 100);
export function MeShelf({ a11y, state, streak, onOpen, now, who = "" }) {
  const list = shelfBadges(state, 5);
  const at = now || new Date();
  // v234 (Доп. 560): вернулся с урока — дуги значков дорисовываются, «N из 14» подпрыгивает, загорается сегодняшний день
  const todayKey = ymd(at);
  const liveToday = streak && Array.isArray(streak.days) && streak.days.includes(todayKey) ? 1 : 0;
  const cur = { b: Number(state && state.bronze) || 0, today: liveToday };
  list.forEach((f) => { cur["f_" + f.id] = badgeScore(f); });
  const rp = useSeenReplay(who && list.length ? "shelf|" + who + "|" + todayKey : "", cur);
  ensureReplayCss();
  if (!list.length) return null;
  const F = rp.from, up = (k) => rp.ups.includes(k);
  const shownOf = (f) => { const v = F && typeof F["f_" + f.id] === "number" ? F["f_" + f.id] : null; return v == null || v >= badgeScore(f) ? f : { ...f, tier: Math.floor(v / 1000), pct: (v % 1000) / 100 }; };
  const bronzeShown = F ? Math.min(F.b, cur.b) : cur.b;
  const text = a11y ? "#2A1F0E" : "#EFE4C8", sub = a11y ? "#6B5B40" : SUB_DARK, gold = a11y ? pcolor("#7A5D2A") : pcolor("#D2A85A");
  const line = a11y ? pcolor("rgba(122,93,42,0.25)") : pcolor("rgba(214,178,102,0.2)");
  const go = () => { vibrate("light"); onOpen && onOpen(); };
  const week = shelfWeek(streak, at);
  // пока доигрываем «до урока», и подпись прежняя: «сегодня будет 4-й подряд», потом «сегодня уже есть»
  const noteStreak = F && !F.today && streak ? { ...streak, last: null, count: Math.max(0, (Number(streak.count) || 0) - 1) } : streak;
  const note = shelfWeekNote(noteStreak, at), noteCut = note.lastIndexOf(" ");
  const dot = (st, pop) => {
    const base = { width: 20, height: 20, borderRadius: "50%", display: "grid", placeItems: "center", boxSizing: "border-box" };
    if (st === "done") return <span className={pop ? "sa-dot-up" : undefined} style={{ ...base, background: a11y ? pcolor("rgba(122,93,42,0.16)") : pcolor("rgba(214,178,102,0.20)"), boxShadow: "inset 0 0 0 1px " + (a11y ? pcolor("rgba(122,93,42,0.55)") : pcolor("rgba(214,178,102,0.6)")) }}>
      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke={gold} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></span>;
    if (st === "today") return <span style={{ ...base, boxShadow: "inset 0 0 0 1.5px " + gold + ", 0 0 0 3px " + (a11y ? pcolor("rgba(122,93,42,0.14)") : pcolor("rgba(214,178,102,0.16)")) }} />;
    if (st === "off") return <span style={{ ...base, border: "1px dashed " + (a11y ? pcolor("rgba(122,93,42,0.4)") : pcolor("rgba(214,178,102,0.38)")) }} />;
    return <span style={{ ...base, boxShadow: "inset 0 0 0 1px " + (a11y ? pcolor("rgba(122,93,42,0.22)") : pcolor("rgba(214,178,102,0.2)")), opacity: st === "ahead" ? 0.55 : 1 }} />;
  };
  const said = { done: "занятие было", today: "сегодня", off: "выходной", past: "без занятия", ahead: "впереди" };
  return (
    <div className="sa-card sa-pagein" data-lens-card="" data-me-shelf="" onClick={go} {...onActivate(go)} aria-label={"Мои значки: " + state.bronze + " из " + state.total + ". Открыть «Путь мастера»"}
      style={{ ...frostOf(a11y), borderRadius: 18, padding: "13px 16px 13px", cursor: "pointer", marginBottom: 4 }}>
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 10 }}>
        <div style={tagStyle(a11y)}>Мои значки</div>
        <div style={{ fontSize: tsize(12.5, 13.5), color: sub, whiteSpace: "nowrap" }}><span className={up("b") ? "sa-seen-up" : undefined}>{bronzeShown}</span> из {state.total} <span style={{ color: gold }}>›</span></div>
      </div>
      <div data-me-badges="" style={{ display: "flex", justifyContent: "space-between", gap: 4, marginTop: 11 }}>
        {list.map((f0) => { const f = shownOf(f0); return (
          <div key={f.id} data-me-badge={f.id} data-me-tier={f.tier || 0} style={{ flex: "1 1 0", minWidth: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 5 }}>
            <span className={up("f_" + f.id) && f0.tier > (rp.was && typeof rp.was["f_" + f.id] === "number" ? Math.floor(rp.was["f_" + f.id] / 1000) : f0.tier) ? "sa-seen-up" : undefined} style={{ display: "inline-flex" }}>
              <Medal id={f.id} tier={f.tier} size={52} a11y={a11y} pct={f.pct} ring /></span>
            <div style={{ fontFamily: "Georgia, serif", fontSize: tsize(11, 12), lineHeight: 1.15, textAlign: "center", color: f.tier ? tierText(f.tier, a11y) : sub, textWrap: "balance",
              display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{f.title}</div>
          </div>
        ); })}
      </div>
      {/* на узком экране (320 px) подпись и кружки дней встают в два ряда */}
      <div data-me-week="" style={{ marginTop: 12, paddingTop: 11, borderTop: "1px dashed " + line, display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "8px 10px" }}>
        <div style={{ flex: "1 1 104px", minWidth: 0 }}>
          <div style={tagStyle(a11y)}>Эта неделя</div>
          {/* хвост подписи («4-й подряд») не рвётся по дефису */}
          <div data-me-week-note="" style={{ fontSize: tsize(12, 13), color: sub, marginTop: 2, lineHeight: 1.25 }}>{noteCut > 0 ? <>{note.slice(0, noteCut)} <span style={{ whiteSpace: "nowrap" }}>{note.slice(noteCut + 1)}</span></> : note}</div>
        </div>
        <div role="img" aria-label={"Неделя. " + week.map((d) => d.dow + ": " + said[d.state]).join(", ")} style={{ display: "flex", gap: 8, flexShrink: 0 }}>
          {week.map((d) => { const st = d.key === todayKey && F && !F.today && d.state === "done" ? "today" : d.state; return (
            <span key={d.key} data-me-day={st} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3 }}>
              {dot(st, d.key === todayKey && up("today"))}
              <span style={{ fontFamily: "Georgia, serif", fontStyle: "italic", fontSize: tsize(10.5, 11.5), lineHeight: 1, color: st === "today" ? gold : sub }}>{d.dow}</span>
            </span>
          ); })}
        </div>
      </div>
    </div>
  );
}

// ── v40: «Мастер роли» — коллега стал мастером (этап 26: mastery_list) ─────────
// Строки сервера: [{ who: "Анна Смирнова", name, role, at, me }], новые сверху.
const DAY_MS = 86400000;
const dayStart = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
const plural = (n, a, b, c) => { const m10 = n % 10, m100 = n % 100; return m10 === 1 && m100 !== 11 ? a : m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20) ? b : c; };
/** «сегодня», «вчера», «3 дня назад», «неделю назад» — по календарным дням телефона. */
export function relDay(at, now = Date.now()) {
  const d = Math.round((dayStart(now) - dayStart(at)) / DAY_MS);
  if (d <= 0) return "сегодня";
  if (d === 1) return "вчера";
  if (d === 7) return "неделю назад";
  return d + " " + plural(d, "день", "дня", "дней") + " назад";
}
/** Новость для баннера: самый свежий чужой мастер за 7 дней и сколько ещё новых мастеров
 *  (людей, а не записей: у одного человека ролей может быть несколько). Нечего показать — null. */
export function mastersNews(rows, now = Date.now()) {
  const whoOf = (r) => String(r.who || r.name || "").replace(/\s+/g, " ").trim();
  const fresh = (Array.isArray(rows) ? rows : [])
    .filter((r) => r && typeof r === "object" && !r.me && whoOf(r))
    .map((r) => ({ r, t: Date.parse(r.at) }))
    .filter((x) => Number.isFinite(x.t) && now - x.t <= 7 * DAY_MS && x.t - now <= DAY_MS / 2)   // полдня вперёд — часы сервера
    .sort((a, b) => b.t - a.t);
  if (!fresh.length) return null;
  const top = fresh[0].r, who = whoOf(top), sp = who.indexOf(" ");
  const name = sp < 0 ? who : who.slice(0, sp), surname = sp < 0 ? "" : who.slice(sp + 1);
  const key = masterKey(who, "");
  const more = new Set(fresh.map((x) => masterKey(whoOf(x.r), "")).filter((k) => k !== key)).size;
  return { who, name, surname, female: isFemaleName(name, surname), role: top.role || "", title: ROLE_TITLE[top.role] || "", when: relDay(fresh[0].t, now), more };
}

/** v40: баннер «Мастер роли» — коллега стал мастером за последние 7 дней (свои записи не в счёт). */
export function MastersBanner({ a11y, rows = [], onOpen }) {
  const news = mastersNews(rows);
  if (!news) return null;
  const text = a11y ? "#2A1F0E" : "#EFE4C8", sub = a11y ? "#6B5B40" : SUB_DARK, gold = a11y ? pcolor("#7A5D2A") : pcolor("#D2A85A");
  const go = () => { vibrate("light"); onOpen && onOpen(); };
  // «роли «Ядро»» не разрываем: название роли не остаётся одно на строке
  const line = news.who + (news.female ? " стала" : " стал") + " мастером роли" + (news.title ? "\u00A0«" + news.title + "»" : "");
  return (
    <div className="sa-card sa-pagein" data-ms-banner="" data-lens-card="" role="button" tabIndex={0} onClick={go} {...onActivate(go)}
      style={{ ...frostOf(a11y), borderRadius: 18, padding: "12px 14px", cursor: "pointer", marginBottom: 4, WebkitTapHighlightColor: "transparent" }}>
      <div style={{ ...labelStyle(tsize(13.5, 14)), color: gold }}>Мастер роли</div>
      <div style={{ fontFamily: "Georgia, serif", fontSize: 15, color: text, lineHeight: 1.3, marginTop: 4 }}>{line}</div>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", columnGap: 10, rowGap: 2, marginTop: 4, fontSize: tsize(12.5, 13), lineHeight: 1.4 }}>
        <span style={{ color: sub }}>{news.when + (news.more ? " · ещё " + news.more + " " + plural(news.more, "новый мастер", "новых мастера", "новых мастеров") + " за неделю" : "")}</span>
        <span style={{ marginLeft: "auto", color: gold, fontFamily: "Georgia, serif", fontWeight: "bold", whiteSpace: "nowrap" }}>Путь мастера ›</span>
      </div>
    </div>
  );
}


// ── v57 (Доп. 370): «Жизнь команды» — события коллег своего заведения за две недели (lib/team-feed.js):
// сданные тесты, мастера роли, рекорды тренажёров и печати Сборки, «спасибо команде». Пусто — карточки нет.
const FEED_ICON = {
  test: (c, s = 13) => (<svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>),
  master: (c, s = 13) => (<svg width={s} height={s} viewBox="0 0 24 24" fill={c}><path d="M12 2.5l2.1 6.4 6.4 2.1-6.4 2.1L12 19.5l-2.1-6.4-6.4-2.1 6.4-2.1z" /></svg>),
  record: (c, s = 13) => (<svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M13 2.5L5 13.5h6l-1 8 8-11h-6z" /></svg>),
  thanks: (c, s = 13) => (<svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /></svg>),
};
export function TeamFeed({ a11y, items = [], now = Date.now(), first = 3 }) {
  const [open, setOpen] = React.useState(false);
  // v162 (Доп. 487): чьё событие — видно в лицо. Лица стоят, когда на сервере есть фото сотрудников (этап 52): у кого
  // фото нет — буквы, как в чате и «Смене». Этапа 52 нет — лента как была, со значком события.
  const faces = useStaffPhotos();
  if (!Array.isArray(items) || !items.length) return null;
  const faceOn = !!faces && faces !== "missing";
  const text = a11y ? "#2A1F0E" : "#EFE4C8", sub = a11y ? "#6B5B40" : SUB_DARK, gold = a11y ? pcolor("#7A5D2A") : pcolor("#D2A85A");
  const line = a11y ? pcolor("rgba(139,106,48,0.18)") : "rgba(255,255,255,0.07)";
  const shown = open ? items : items.slice(0, first);
  const toggle = () => { vibrate("light"); setOpen((v) => !v); };
  return (
    <div className="sa-card sa-pagein" data-team-feed="" data-lens-card="" style={{ ...frostOf(a11y), borderRadius: 18, padding: "12px 14px 4px", marginBottom: 4 }}>
      <div style={{ ...labelStyle(tsize(13.5, 14)), color: gold, marginBottom: 2 }}>Жизнь команды</div>
      {shown.map((it, i) => (
        <div key={i} data-feed-item={it.kind} className={i >= first ? "sa-fadein" : undefined}
          style={{ display: "flex", gap: 10, alignItems: "flex-start", padding: "8px 0", borderTop: i ? "1px solid " + line : "none" }}>
          {faceOn && it.face && it.face.name ? (
            // v162: кружок с лицом — буквы человека, поверх фото (касание открывает его крупно), значок события в углу
            <span aria-hidden="true" data-lens="disc" data-feed-face="" style={{ position: "relative", width: 32, height: 32, flexShrink: 0, borderRadius: "50%", display: "grid", placeItems: "center",
              fontFamily: "Georgia, serif", fontSize: 11.5, fontWeight: "bold", color: gold,
              border: "1px solid " + (a11y ? pcolor("rgba(122,93,42,0.4)") : pcolor("rgba(214,178,102,0.4)")), background: a11y ? "rgba(255,250,238,0.6)" : pcolor("rgba(214,178,102,0.07)") }}>
              {initialsOfPerson(it.face.name, it.face.surname)}
              <FaceImg who={it.face} zoom quiet />
              <span data-feed-kind={it.kind} style={{ position: "absolute", right: -5, bottom: -4, width: 16, height: 16, borderRadius: "50%", display: "grid", placeItems: "center", pointerEvents: "none",
                background: a11y ? "#FBF5E6" : bsurf("#241B0E"), boxShadow: "0 0 0 1px " + (a11y ? pcolor("rgba(122,93,42,0.5)") : pcolor("rgba(214,178,102,0.5)")) }}>{(FEED_ICON[it.kind] || FEED_ICON.test)(gold, 10)}</span>
            </span>
          ) : (
            <span aria-hidden="true" data-lens="disc" style={{ width: 24, height: 24, flexShrink: 0, borderRadius: "50%", display: "grid", placeItems: "center",
              border: "1px solid " + (a11y ? pcolor("rgba(122,93,42,0.4)") : pcolor("rgba(214,178,102,0.4)")), background: a11y ? "rgba(255,250,238,0.6)" : pcolor("rgba(214,178,102,0.07)") }}>
              {(FEED_ICON[it.kind] || FEED_ICON.test)(gold)}
            </span>
          )}
          <div style={{ flex: 1, minWidth: 0, fontFamily: "Georgia, serif", fontSize: tsize(13.5, 14.5), lineHeight: 1.4, color: text }}>
            <b style={{ color: it.me ? gold : text }}>{it.who}</b> {it.text}
          </div>
          <span style={{ flexShrink: 0, fontSize: tsize(11.5, 12.5), color: sub, whiteSpace: "nowrap", marginTop: 2 }}>{relDay(it.at, now)}</span>
        </div>
      ))}
      {items.length > first ? (
        <button type="button" className="sa-btn" data-feed-more="" onClick={toggle} aria-expanded={open}
          style={{ display: "block", width: "100%", padding: "8px 0 10px", border: 0, borderTop: "1px solid " + line, background: "transparent", cursor: "pointer",
            color: gold, fontFamily: "Georgia, serif", fontSize: tsize(13, 14), fontWeight: "bold", textAlign: "left" }}>
          {open ? "Свернуть" : "Ещё " + (items.length - first) + " ›"}
        </button>
      ) : <div style={{ height: 6 }} />}
    </div>
  );
}
