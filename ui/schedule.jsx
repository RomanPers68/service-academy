// ui/schedule.jsx
// График смен заведения. Менеджер составляет, сотрудник видит свои смены.
//
// Данные лежат в Supabase (этап 9): schedule_venues — настройки заведения,
// schedule_months — расстановка на месяц. Права проверяются на сервере
// через whoami, здесь только интерфейс.
//
// Автозаполнение — жадный проход по дням: на каждый слот берём того, кому
// больше всего не хватает часов до нормы, соблюдая правила заведения.
// Всё, что менеджер поправил руками, закрепляется и генератором не трогается.

import { tsize } from "../lib/textsize.js";   // v237 (Доп. 563): размер текста — отдельно от темы (lib/textsize.js)
import { surf, lsurf, bsurf } from "../lib/backdrop.js";   // v242 (Доп. 568): графит и чёрный — и здесь; v246 — и светлые фоны, картинка
import { pcolor, pcss } from "../lib/palette.js";   // v236 (Доп. 562): цвета в палитре сотрудника (lib/palette.js)
import React from "react";
import { useHintOnce, HintBubble } from "./widgets";
import { hintsFor } from "../data/hints";
import { rpc, saToken } from "../lib/supabase";
import { generateSchedule } from "../lib/schedule-gen";
import { isClosed, dayLevel, ruleLevel, markDayType, dayMarked, dayTypeWhy, closedByRule, dateOf, dayHours, hoursOn, dayNeed, needDowFrom, datesList,
  dayMainShift, withDayShifts, shiftFits } from "../lib/schedule-days";   // v214 (Доп. 540): закрытые дни и тип дня на дату; v227: смена особого дня
import { mergeCells, mergedDays } from "../lib/schedule-merge";
import { hourPlan, hourHave, hourHolesIn, hoursLabel } from "../lib/schedule-hours";   // v219 (Доп. 545): «Часы пик»
import { aloneOn, aloneDays, peakUneven, singleOffs, ruleOn } from "../lib/schedule-team";   // v220 (Доп. 546): состав и честность   // v93: смены из чата и «Сохранить»
import { vibrate, onActivate } from "../lib/utils";
import { NO_AUTOCORRECT } from "../lib/search-field";   // v173 (Доп. 498): строка «Найти…» без автозамены
import { GOLD, GOLD_SOFT, CREAM, SAND, MUTED_2, INK_DEEP, RADIUS, labelStyle } from "./tokens";
import { Sign } from "./signs";   // v75 (Доп. 388): треугольник-предупреждение значком вместо ⚠
// v46 (Доп. 359): верх графика сотрудника — ближайшая смена карточкой и медальоны месяца; у руководителя —
// «Требует внимания» наверху и плашка «Сохранить» внизу
import { ShiftHero, NoShiftHero, MonthMedals, nextShift, staffMonthCells, personMonthCells } from "./schedule-hero";
import { CalendarPage } from "./schedule-tile";
import { palette } from "./day-emblems";
import { ACCENT_SERIF } from "./styles";
import { attnDays, holesIn, conflictsIn, holeShiftOf, planChanges, changesText, nextMonthOf, planEmpty, needNextPlan } from "../lib/schedule-attn";
import { useViewport } from "./viewport";   // v50 (Доп. 363): телефон лёжа и компьютер
import { WEEKDAY_MON_SHORT, WEEKDAY_MON, WEEKDAY_SHORT, MONTH_NOM, MONTH_GEN } from "../lib/dates";   // v59
import { isoDay, boardRows, boardNeeds, boardWho, mineWho, needProgress, boardErr } from "../lib/schedule-chat";   // v97: смены в чате
import { mateName, rowsSurnameFirst } from "../lib/shift-mates";   // v158 (Доп. 483): буквы в кружках — имя, потом фамилия
import { FaceImg, FaceChip } from "./staff-photo";   // v158: фото сотрудника поверх букв (этап 52); v160: по нажатию — крупно
import { staffPhotoListNow, staffPhotoOf } from "../lib/staff-photo";
import { plural, pluralGen } from "../lib/ru-num";   // v165 (Доп. 490): слово при числе — «21 смена», «31 день»
import { cheersDue, yearsWord } from "../lib/team-warm";   // v108 (Доп. 421): годовщины в «Сегодня»
import { useLens } from "../lib/org";   // v199 (Доп. 524): сеть открывает график любого заведения
import { VenueLens } from "./venue-lens";

const mono = "ui-monospace, Menlo, monospace";   // v73: только цифрам — время, часы, счёт, коды, телефоны
const serif = "Georgia, serif";
// v73 (Доп. 386): подписи — курсивом в обычном регистре (labelStyle), а не моноширинным капсом. Первая буква —
// заглавная, как в предложении («Пн · 5 октября»): раньше регистр делали textTransform и toUpperCase
const upFirst = (s) => { const t = String(s || ""); return t.charAt(0).toUpperCase() + t.slice(1); };
const DOWL = WEEKDAY_MON_SHORT, DOWF = WEEKDAY_MON, MONTHS_N = MONTH_NOM, MONTHS_R = MONTH_GEN;   // v59: один словарь дат (lib/dates.js)

// Слияние сохранённых настроек с умолчаниями. Было поверхностным:
// `{ ...DEFAULT_CONFIG, ...v.config }`. Любой объект внутри сохранённой
// настройки (rules, need, split, posRules) заменял умолчание ЦЕЛИКОМ, и
// каждое новое поле пропадало у всех, кто настраивался раньше. Именно
// поэтому «автозаполнение не слушается»: cfg.rules.autoFill приходил
// с сервера как undefined, и эффект автосборки выходил на первой же проверке.
// То же и с wishDeadline — срок приёма пожеланий не показывался никому.
// Отпуска списком по месяцам: vacs = { "2026-09": [[10,20],[28,30]] }.
// Раньше было одно поле на человека за всё время — vac = [с, по, месяц], —
// и отпуск на октябрь молча стирал сентябрьский. Старый формат читается как
// один период, чтобы сохранённое не пропало при обновлении.
const vacRanges = (s, mk) => {
  const out = [];
  const v2 = s && s.vacs && s.vacs[mk];
  if (Array.isArray(v2)) v2.forEach(r => { if (Array.isArray(r) && r[0]) out.push([r[0], r[1] || r[0]]); });
  else if (s && Array.isArray(s.vac) && s.vac[2] === mk && s.vac[0]) out.push([s.vac[0], s.vac[1] || s.vac[0]]);
  return out;
};

const mergeCfg = (saved) => {
  const out = { ...DEFAULT_CONFIG, ...(saved || {}) };
  if (!out.dates || typeof out.dates !== "object" || Array.isArray(out.dates)) out.dates = {};   // v216
  if (!out.hourNeed || typeof out.hourNeed !== "object" || Array.isArray(out.hourNeed)) out.hourNeed = {};   // v219
  ["rules", "need", "split", "posRules"].forEach(k => {
    const d = DEFAULT_CONFIG[k];
    if (d && typeof d === "object" && !Array.isArray(d)) {
      out[k] = { ...d, ...((saved || {})[k] || {}) };
    }
  });
  return out;
};

// «Каирлинова А.» вместо «Каирлинова Анастасия»: в колонке таблицы длинное
// имя переносится на вторую строку и удваивает высоту ряда. На девятнадцати
// людях это лишний экран прокрутки. Полное имя остаётся в подсказке и во
// всех остальных местах — сокращаем только сетку.
// Инициалы для кружка: «Старченко Анна» → «АС». Одна буква, если слово одно.
// v158 (Доп. 483): имя, потом фамилия — как в чате, «Смене» и «Команде» (было «СА»: один и тот же человек в «Графике» был
// «КМ», а в остальных местах «МК»). Порядок слов в строках этого графика — SUR_FIRST: его выставляет ScheduleScreen по
// строке самого сотрудника (lib/shift-mates.js rowsSurnameFirst); обычно фамилия первая.
let SUR_FIRST = true;
const initialsOf = (full) => mateName(full, SUR_FIRST).ini.toUpperCase();
// v228 (Доп. 554): имя, потом фамилия — как в карточке сотрудника и во всём приложении. В графике строки обычно «Ким Мария»,
// и старший смены был подписан так, а в «Команде» и в чате тот же человек — «Мария Ким». Таблица (сокращения) и
// настройки — как в графике.
const fullName = (full) => { const m = mateName(full, SUR_FIRST); return [m.first, m.sur].filter(Boolean).join(" ") || String(full || ""); };

const shortName = (full) => {
  const p = String(full || "").trim().split(/\s+/).filter(Boolean);
  if (p.length < 2) return p[0] || "";
  return p[0] + " " + p[1][0].toUpperCase() + ".";
};

// Порядок позиций: сверху руководство, дальше по залу
export // Доп. 248/250: типовые заведения — один источник для раздела настройки и мастера
const VENUE_PRESETS = [
  { id: "rest", t: "Ресторан с кухней", s: "12:00–24:00 · утро, день, вечер", hours: [[12,24],[12,24],[12,24],[12,24],[12,2],[12,2],[12,24]],
    shifts: [{k:"У",name:"Утро",from:11,to:19},{k:"Д",name:"День",from:12,to:20},{k:"В",name:"Вечер",from:16,to:24},{k:"К",name:"Кейтеринг",from:10,to:22,extra:1}], dayShift: "Д" },
  { id: "bar", t: "Бар вечерний", s: "16:00–02:00 · день и ночь", hours: [[16,2],[16,2],[16,2],[16,2],[16,4],[16,4],[16,2]],
    shifts: [{k:"Д",name:"День",from:16,to:24},{k:"В",name:"Ночь",from:19,to:3},{k:"К",name:"Кейтеринг",from:14,to:22,extra:1}], dayShift: "Д" },
  { id: "cafe", t: "Кофейня", s: "08:00–22:00 · две смены", hours: [[8,22],[8,22],[8,22],[8,22],[8,23],[9,23],[9,22]],
    shifts: [{k:"У",name:"Утро",from:8,to:15},{k:"Д",name:"Вечер",from:15,to:22},{k:"К",name:"Кейтеринг",from:8,to:16,extra:1}], dayShift: "У" },
  { id: "day", t: "Столовая / бизнес-ланч", s: "09:00–18:00 · одна смена · вс выходной", closed: [6], hours: [[9,18],[9,18],[9,18],[9,18],[9,18],[10,16],[0,0]],
    shifts: [{k:"Д",name:"Смена",from:9,to:18},{k:"К",name:"Кейтеринг",from:8,to:16,extra:1}], dayShift: "Д" },
  { id: "24", t: "Круглосуточно", s: "две смены по 12 часов", hours: [[0,24],[0,24],[0,24],[0,24],[0,24],[0,24],[0,24]],
    shifts: [{k:"Д",name:"День",from:8,to:20},{k:"В",name:"Ночь",from:20,to:8},{k:"К",name:"Подмена",from:12,to:20,extra:1}], dayShift: "Д" },
];

const POS = [
  { id: "manager", t: "Менеджер" }, { id: "host", t: "Хостес" }, { id: "call", t: "Колл-центр" },
  { id: "bar", t: "Бар" }, { id: "barback", t: "Барбек" },
  { id: "waiter", t: "Официант" }, { id: "runner", t: "Раннер" },
];
const posName = id => (POS.find(p => p.id === id) || {}).t || id;

// Федеральные праздники с фиксированной датой. Переносы выходных
// правительство утверждает ежегодно — их отмечают руками.
const HOLIDAYS = {
  "01-01":"Новый год","01-02":"Новогодние каникулы","01-03":"Новогодние каникулы","01-04":"Новогодние каникулы",
  "01-05":"Новогодние каникулы","01-06":"Новогодние каникулы","01-07":"Рождество","01-08":"Новогодние каникулы",
  "02-23":"День защитника Отечества","03-08":"Международный женский день","05-01":"Праздник весны и труда",
  "05-09":"День Победы","06-12":"День России","11-04":"День народного единства",
};
// v227 (Доп. 553): дни, когда гостей больше, хотя официально они рабочие. Владелец: «график не учитывает новогодние
// праздники… так же Рождество и старый Новый год». Для графика они как праздник: пик, если «праздники считаем пиком»,
// подпись в таблице и в листе дня. В норму часов месяца не идут — там только официальные (monthNorm).
const BUSY_DAYS = { "01-13":"Старый Новый год" };
const dayHoliday = (mmdd) => HOLIDAYS[mmdd] || BUSY_DAYS[mmdd] || "";

// Если человек попросил меньше движения — не анимируем вовсе
const calmMotion = () => {
  try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; }
  catch (e) { return false; }
};
const daysIn = (y, m) => new Date(y, m + 1, 0).getDate();
const firstDow = (y, m) => (new Date(y, m, 1).getDay() + 6) % 7;

// Цвет закреплён за порядком смены, а не за буквой: переименование не ломает раскраску
const SHIFT_COLORS = [
  { bg:"rgba(126,180,220,.20)", bd:"rgba(126,180,220,.5)",  fg:"#BDE0F5", bgL:"rgba(126,180,220,.34)", bdL:"rgba(60,120,165,.6)",  fgL:"#1E4E70" },
  { bg:"rgba(200,169,110,.20)", bd:"rgba(200,169,110,.55)", fg:"#EBD6A8", bgL:"rgba(200,169,110,.38)", bdL:"rgba(139,106,48,.65)", fgL:"#6B4E1A" },
  { bg:"rgba(196,120,200,.18)", bd:"rgba(196,120,200,.5)",  fg:"#EBC4EF", bgL:"rgba(196,120,200,.30)", bdL:"rgba(130,60,140,.6)",  fgL:"#6A2A72" },
  { bg:"rgba(93,187,138,.18)",  bd:"rgba(93,187,138,.5)",   fg:"#BFE6D0", bgL:"rgba(93,187,138,.32)",  bdL:"rgba(40,120,80,.6)",   fgL:"#1E5236" },
  { bg:"rgba(224,150,110,.18)", bd:"rgba(224,150,110,.5)",  fg:"#F2CDB4", bgL:"rgba(224,150,110,.32)", bdL:"rgba(160,80,40,.6)",   fgL:"#7A3A18" },
];

// Заготовка заведения для первого запуска: менеджер правит её под себя
export const DEFAULT_CONFIG = {
  hours: [[12,24],[12,24],[12,24],[12,24],[12,26],[12,26],[12,24]],
  shifts: [
    { k:"У", name:"Утро",      from:10, to:18 },
    { k:"Д", name:"День",      from:12, to:20 },
    { k:"В", name:"Вечер",     from:16, to:24 },
    { k:"К", name:"Кейтеринг", from:10, to:22, extra:1 },
  ],
  need: {
    1:{manager:1,host:1,call:1,bar:1,barback:1,waiter:6,runner:1},
    2:{manager:1,host:1,call:1,bar:1,barback:1,waiter:6,runner:2},
    3:{manager:1,host:1,call:1,bar:2,barback:1,waiter:6,runner:2},
  },
  // Разбивка потребности по сменам: сколько человек в какой смене.
  // Если для позиции ничего не задано — все идут в основную смену.
  // Числа здесь — часть общей потребности, а не надбавка сверх неё.
  split: { waiter: { "Д":5, "В":1 } },
  // closedDows — дни недели, когда заведение закрыто (v214): генератор их пропускает, «Проверка» не ищет там дыр
  // dates — «Особые дни» (v216): { "ГГГГ-ММ-ДД": { closed, hours: [с, до], lvl, need } }; needDow — сколько людей по
  // дням недели (rules.needMode = "dows"): { должность: [пн … вс] }
  dates: {}, needDow: null,
  // hourNeed — «Часы пик» (v219): { должность: [{ from, to, n, dows }] } — сколько людей нужно в эти часы
  hourNeed: {},
  // newbieAlone, peakFair, pairOff (v220): новичок не один в смене, пиковые дни поровну, выходные парами
  rules: { peakDows:[4,5], highDows:[3,6], closedDows:[], needMode:"levels", maxRow:5, minOff:2, minRest:11, holidayPeak:true, wishDeadline:0, autoFill:false,
    newbieAlone:true, peakFair:true, pairOff:true,
    // floor — норма это обязательная выработка, сверх неё можно;
    // cap — норму превышать нельзя.
    normMode:"floor" },
  // Как позиция выходит: 2/2 — жёсткий цикл два через два,
  // «поровну» — генератор сам делит смены по недобору часов.
  posRules: {
    manager:{ pattern:"2x2" }, host:{ pattern:"2x2" }, call:{ pattern:"2x2" },
    bar:{ pattern:"even" }, barback:{ pattern:"even" },
    waiter:{ pattern:"even" }, runner:{ pattern:"2x2" },
  },
  dayShift: "Д",                    // основная смена для всех
  // Усиление вечером: сколько человек и в какие дни недели
  evening: { pos:"waiter", shift:"В", dows:[], count:0 },   // устарело, оставлено для старых настроек
  staff: [],
};

// Клавиатура на телефоне закрывает половину экрана: подводим поле к центру
const focusScroll = (e) => {
  const el = e.target;
  setTimeout(() => {
    try {
      // График живёт в position:fixed-слое. iOS при открытии клавиатуры
      // прокручивает СТРАНИЦУ под ним, и WebKit рисует каретку со смещением
      // от поля. Возвращаем страницу на место, затем подводим поле к центру
      // видимой зоны — каретка встаёт куда положено.
      window.scrollTo(0, 0);
      el.scrollIntoView({ block: "center", behavior: "smooth" });
    } catch (_) {}
  }, 350);
};

// Поля редактора — на уровне модуля, иначе React пересоздаёт их каждый рендер
const INP = (a11y, P) => ({
  // В приложении нет глобального box-sizing: без него ширина 100 %
  // складывается с отступами и рамкой, поле вылезает за свои границы
  // и наезжает на соседнюю кнопку.
  boxSizing: "border-box",
  // iOS красит текст в полях своим цветом, обычного color ему мало —
  // нужен -webkit-text-fill-color, иначе на тёмной теме текст почти чёрный.
  WebkitTextFillColor: P.text,
  caretColor: GOLD,
  WebkitAppearance: "none",
  // 16px — как у полей поиска и ассистента: крупнее тап-цель и ни одного
  // сценария зума-на-фокус на старых WebView.
  fontFamily: mono, fontSize: 16, color: P.text, borderRadius: 9, padding: "8px 9px", minWidth: 0,
  background: a11y ? "rgba(255,252,244,0.85)" : "rgba(255,250,238,0.05)",
  border: `1px solid ${a11y ? pcolor("rgba(175,140,65,0.35)") : pcolor("rgba(145,108,40,0.32)")}`,
  borderTopColor: a11y ? "rgba(255,240,200,0.9)" : pcolor("rgba(210,168,65,0.36)"),
});
const ROW = (a11y) => ({ display:"flex", alignItems:"center", gap:8, padding:"7px 0",
  borderTop:`1px solid ${a11y ? pcolor("rgba(120,90,30,0.10)") : "rgba(255,255,255,0.06)"}` });

function Field({ label, P, children }) {
  return (
    <div style={{ flex:"1 1 0", minWidth:0, maxWidth:"100%" }}>
      <div style={{ ...labelStyle(11.5),
        color:P.sub, paddingBottom:4 }}>{label}</div>
      {children}
    </div>
  );
}
// Числовое поле держит своё значение, пока его правят: иначе стирание
// последней цифры мгновенно превращалось бы в ноль.
function Num({ v, min, max, set, inp, w = 60 }) {   // v216: w — узкое поле; "100%" — во всю колонку дня недели
  // Неуправляемое поле: значение живёт в DOM, поэтому перерисовка экрана
  // не может его сбросить и увести фокус вместе с клавиатурой.
  const ref = React.useRef(null);
  React.useEffect(() => {
    if (ref.current && document.activeElement !== ref.current) ref.current.value = String(v);
  }, [v]);
  return (
    <input ref={ref} type="number" inputMode="numeric" data-lens-field="" defaultValue={String(v)} min={min} max={max}
      style={{ ...inp, width:w, textAlign:"center", ...(typeof w !== "number" || w < 50 ? { padding:"7px 0", fontSize:15 } : null) }}
      onFocus={focusScroll}
      onKeyDown={e => { if (e.key === "Enter") e.target.blur(); }}
      onChange={e => { if (e.target.value === "") return;
        set(Math.max(min, Math.min(max, +e.target.value || 0))); }}
      onBlur={e => { const x = Math.max(min, Math.min(max, +e.target.value || 0));
        e.target.value = String(x); set(x); }} />
  );
}
// Текстовое поле: правки идут локально, наверх уходят по окончании ввода
function Text({ v, set, inp, style, maxLength, placeholder, find = false }) {   // v108: подсказка формата («дд.мм») видна; v173: find — строка поиска
  const ref = React.useRef(null);
  React.useEffect(() => {
    if (ref.current && document.activeElement !== ref.current) ref.current.value = v;
  }, [v]);
  return (
    <input ref={ref} data-lens-field="" defaultValue={v} maxLength={maxLength} placeholder={placeholder} style={{ ...inp, ...style }}
      enterKeyHint="done" onKeyDown={e => { if (e.key === "Enter") e.target.blur(); }}
      onFocus={focusScroll} onChange={e => set(e.target.value)} {...(find ? NO_AUTOCORRECT : null)} />
  );
}
// Длинная справка под кнопкой. Абзацы курсива нужны один раз при знакомстве,
// а занимали по полэкрана в каждом разделе постоянно — из-за них настройки и
// выглядели стеной текста.
function Hint({ children, P, label = "как это работает?" }) {
  const [open, setOpen] = React.useState(false);
  return (
    <div style={{ margin:"7px 0 2px" }}>
      <span onClick={() => setOpen(o => !o)} style={{ fontSize:11, color: open ? GOLD : P.sub, cursor:"pointer" }}>
        {open ? "скрыть пояснение ▴" : label + " ▾"}
      </span>
      {open ? (
        <div style={{ fontSize:11, color:P.sub, fontStyle:"italic", lineHeight:1.6, marginTop:4 }}>{children}</div>
      ) : null}
    </div>
  );
}

function Pill({ on, children, onClick, a11y, P, style, attrs = null }) {
  return (
    <button {...attrs} onClick={onClick} className="sa-btn" style={{
      padding:"6px 10px", borderRadius:999, cursor:"pointer", fontFamily:serif, fontSize:11,
      color: on ? GOLD : P.sub, background: on ? pcolor("rgba(200,169,110,0.13)") : "transparent",
      boxShadow: on ? pcss("inset 0 0 0 1px rgba(214,178,102,0.40), inset 0 0 12px rgba(255,230,170,0.09), inset 0 1px 0 rgba(255,255,255,0.14)") : "none",
      border:`1px solid ${on ? GOLD + "99" : (a11y ? pcolor("rgba(175,140,65,0.3)") : pcolor("rgba(145,108,40,0.3)"))}`,
      ...style }}>{children}</button>
  );
}
// Имя с телефоном превращается в звонок по тапу: «проспал», «заболел» —
// это ситуации на секунды, а не на переписку. Пунктир снизу — знак, что имя
// звонит; stopPropagation — чтобы тап не сворачивал раскрытый день.
// Компонент на уровне модуля: объявленный внутри экрана, он получал бы новую
// идентичность каждый рендер, и React пересоздавал бы DOM ссылки впустую.
// Фирменные линейные иконки вместо эмодзи: эмодзи в латунном интерьере
// выглядели чужими (замечание владельца). Стиль — как у плиток главной:
// тонкий штрих, скруглённые концы.
const Ico = ({ size = 12, color = pcolor("#C8A96E"), sw = 1.7, children, dy = 0 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}
    strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"
    style={{ flexShrink:0, verticalAlign: dy }}>{children}</svg>
);
const IcoUsers = (p) => <Ico {...p}><circle cx="9" cy="8" r="3.2" /><path d="M3.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5" /><circle cx="17" cy="9" r="2.4" /><path d="M15.8 14.4c2.2.4 3.7 1.8 4.2 4.1" /></Ico>;
const IcoClock = (p) => <Ico {...p}><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></Ico>;
const IcoBulb = (p) => <Ico {...p}><path d="M9.5 18h5M10.5 21h3" /><path d="M12 3a6 6 0 0 0-3.5 10.9c.7.5 1 1.3 1 2.1h5c0-.8.3-1.6 1-2.1A6 6 0 0 0 12 3z" /></Ico>;
const IcoBan = (p) => <Ico {...p}><circle cx="12" cy="12" r="8.5" /><path d="M6.2 6.2l11.6 11.6" /></Ico>;
const IcoWarn = (p) => <Ico {...p}><path d="M12 4l9 16H3z" /><path d="M12 10v4M12 17h.01" /></Ico>;   // v46: «не хватает» в «Требует внимания»
const IcoSun = (p) => <Ico {...p}><circle cx="12" cy="12" r="4" /><path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.2 5.2l1.9 1.9M16.9 16.9l1.9 1.9M18.8 5.2l-1.9 1.9M7.1 16.9l-1.9 1.9" /></Ico>;
const IcoTarget = (p) => <Ico {...p}><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.3" /><circle cx="12" cy="12" r="0.8" fill={p.color || pcolor("#C8A96E")} stroke="none" /></Ico>;
const IcoWave = (p) => <Ico {...p}><path d="M2.5 10c2-2.4 4-2.4 6 0s4 2.4 6 0 4-2.4 6 0" /><path d="M2.5 16c2-2.4 4-2.4 6 0s4 2.4 6 0 4-2.4 6 0" /></Ico>;
const IcoLate = (p) => <Ico {...p}><circle cx="13.5" cy="12.5" r="7" /><path d="M13.5 8.8v3.9l2.4 1.5" /><path d="M2.5 9.4h3M1.6 12.5h3M2.5 15.6h3" /></Ico>;   // v99 (Доп. 412): «Опаздываю»
const IcoPhone = (p) => <Ico {...p}><path d="M5.5 4h3.4l1.6 4-2.1 1.6a12.5 12.5 0 0 0 6 6l1.6-2.1 4 1.6v3.4a2 2 0 0 1-2.2 2A17 17 0 0 1 3.5 6.2 2 2 0 0 1 5.5 4z" /></Ico>;
const IcoChat = (p) => <Ico {...p}><path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H7l-3.5 2.5v-10A7.5 7.5 0 0 1 11 4h1.5A7.5 7.5 0 0 1 20 11.5z" /><path d="M8.5 11.5h7M8.5 14.5h4" /></Ico>;   // v97: смены в чате
// Числа с достоинством: значение досчитывается за ~0.6с (ease-out).
// Движутся ЦИФРЫ, не поверхности — морозный лёд статичен.
function NumUp({ v }) {
  const [k, setK] = React.useState(0);
  React.useEffect(() => {
    let raf; const t0 = performance.now();
    const step = (t) => {
      const pr = Math.min(1, (t - t0) / 600);
      setK(Math.round(v * (1 - Math.pow(1 - pr, 3))));
      if (pr < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [v]);
  return <>{k.toLocaleString("ru-RU")}</>;
}
const telHref = ph => "tel:" + String(ph).replace(/[^+\d]/g, "");
function CallName({ who, label, color, badge, round }) {
  // Контакт-капсула: имя с трубкой (без служебного пунктира — замечание
  // владельца), тап раскрывает ЗОЛОТУЮ кнопку с номером. Тап по номеру —
  // сразу звонилка: и якорь tel:, и принудительный переход location.href
  // (разные клиенты Telegram глушат разное — бьём с двух рук), а номер
  // заодно тихо ложится в буфер на случай, если WebView глушит всё.
  const [shown, setShown] = React.useState(false);
  const [copied, setCopied] = React.useState(false);
  if (!(who && who.phone)) {
    if (!badge) return <>{label}</>;
    return (
      <span style={{ display:"inline-flex", alignItems:"center", gap:6, verticalAlign:"middle",
        padding:"2px 9px", borderRadius:999, color,
        border:`1px solid ${color}22`, background:pcolor("rgba(200,169,110,0.04)") }}>
        {label}{badge}
      </span>
    );
  }
  const url = telHref(who.phone);
  const tap = (e) => { e.stopPropagation(); setShown(v => !v); };
  const dial = (e) => {
    e.stopPropagation();
    // Прод-факт: Telegram-WebView глушит и tel:-якорь, и location.href.
    // Официальная дверь — t.me-ссылка на профиль по номеру: открывается
    // самим Telegram, в профиле — родная кнопка звонка и номер. Снаружи
    // Telegram (Safari) работает обычный tel:. Буфер — третий рубеж.
    try {
      navigator.clipboard?.writeText(String(who.phone));
      setCopied(true); setTimeout(() => setCopied(false), 1800);
    } catch (err) {}
    const raw = String(who.phone).replace(/\D/g, "");
    const intl = raw.length === 11 && raw[0] === "8" ? "7" + raw.slice(1) : raw;
    const tg = window.Telegram && window.Telegram.WebApp;
    if (tg && typeof tg.openTelegramLink === "function" && intl.length >= 10) {
      try { tg.openTelegramLink("https://t.me/+" + intl); } catch (err) {}
    }
    try { window.location.href = url; } catch (err) {}
  };
  if (round) return (
    // v46: у старшего в карточке смены — круглая золотая кнопка; тап — номер той же золотой кнопкой, тап по
    // номеру — звонок (та же логика, что у капсулы)
    <span data-call-round="" style={{ display:"inline-flex", alignItems:"center", gap:6, flexShrink:0 }}>
      {shown ? (
        <a href={url} onClick={dial}
          style={{ display:"inline-flex", alignItems:"center", gap:6, textDecoration:"none",
            fontFamily:mono, fontSize:12.5, fontWeight:700, color:INK_DEEP,
            background:pcss`linear-gradient(180deg,#E4C88C,${GOLD})`, padding:"8px 13px",
            borderRadius:999, whiteSpace:"nowrap", boxShadow:"0 2px 8px rgba(0,0,0,0.25)" }}>
          <IcoPhone size={12} color={INK_DEEP} sw={2.1} />
          {who.phone}
        </a>
      ) : (
        <span role="button" tabIndex={0} aria-label={"Позвонить: " + (label || who.name)} onClick={tap}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tap(e); } }}
          style={{ width:36, height:36, borderRadius:"50%", display:"grid", placeItems:"center", cursor:"pointer",
            background:pcss`linear-gradient(180deg,#E4C88C,${GOLD})`, boxShadow:"0 2px 8px rgba(0,0,0,0.25)", WebkitTapHighlightColor:"transparent" }}>
          <IcoPhone size={16} color={INK_DEEP} sw={2.1} />
        </span>
      )}
      {copied ? <span style={{ ...labelStyle("0.88em"), color, opacity:.8, whiteSpace:"nowrap" }}>скопирован</span> : null}
    </span>
  );
  return (
    <span style={{ display:"inline-flex", alignItems:"center", gap:6, flexWrap:"wrap", verticalAlign:"middle" }}>
      <span onClick={tap} style={{ display:"inline-flex", alignItems:"center", gap:4, color, cursor:"pointer",
        padding:"2px 9px", borderRadius:999, border:`1px solid ${color}44`,
        background:pcolor("rgba(200,169,110,0.08)"), WebkitTapHighlightColor:"transparent" }}>
        <IcoPhone size={10} color={color} />
        {label}{badge}
      </span>
      {shown ? (
        <a href={url} onClick={dial}
          style={{ display:"inline-flex", alignItems:"center", gap:6, textDecoration:"none",
            fontFamily:mono, fontSize:"0.95em", fontWeight:700, color:INK_DEEP,
            background:pcss`linear-gradient(180deg,#E4C88C,${GOLD})`, padding:"4px 12px",
            borderRadius:999, whiteSpace:"nowrap", boxShadow:"0 2px 8px rgba(0,0,0,0.25)" }}>
          <IcoPhone size={11} color={INK_DEEP} sw={2.1} />
          {who.phone}
        </a>
      ) : null}
      {copied ? (
        <span style={{ ...labelStyle("0.88em"), color, opacity:.8, whiteSpace:"nowrap" }}>
          номер скопирован
        </span>
      ) : null}
    </span>
  );
}
function Sec({ no, title, hint, open, onToggle, P, children }) {
  return (
    <div className="sa-schedsec" style={{ marginBottom:8, borderRadius:14, overflow:"hidden", flexShrink:0 }}>
      <div onClick={onToggle} {...onActivate(onToggle)}
        style={{ display:"flex", alignItems:"center", gap:10, padding:"12px 13px", cursor:"pointer" }}>
        <div className="sa-schedno">{no}</div>
        <div style={{ flex:1, minWidth:0 }}>
          <div style={{ fontSize:14, color:P.text }}>{title}</div>
          <div style={{ fontSize:11, color:P.sub }}>{hint}</div>
        </div>
        <div style={{ color:P.sub, fontSize:16, transform: open ? "rotate(90deg)" : "none",
          transition:"transform .3s" }}>›</div>
      </div>
      {open ? <div style={{ padding:"0 13px 13px" }}>{children}</div> : null}
    </div>
  );
}

/* v97 (Доп. 410): chat — { api, open } у заведения с чатом (этап 38): смены из чата на этом экране (chat_shift_board),
 * «Забрать» и «Выйду» отсюда, «Отдать / Поменяться в чате» открывает лист в чате с этим днём (open — intent чата),
 * руководителю «Спросить в чате» в «Кто вместо?» и «Кто может выйти?», «График готов» и «Пожелания» карточкой.
 * Нет чата или на сервере ещё нет chat_shift_board — обмен как раньше (swap_*). */
/* v113 (Доп. 426): в виде «Линза» карточки, кнопки, вкладки, лица в «Сегодня», номера разделов и поля — метками data-lens-*
 * (правила — ui/home-look.jsx, раздел v113); таблица, буквы смен, фильтры, полоски и кнопки с предупреждением — прежние. */
export function ScheduleScreen({ T = {}, a11y, profile: profile0, onBack, dueCount = 0, onMistakes, onChecklist, chat = null, onCal = null, startToday = false, startWish = false }) {
  // v199 (Доп. 524): сеть (владелец, руководящий состав) выбирает заведение лентой под месяцем, и экран работает с ним,
  // как со своим: profile.restaurant — выбранное. Личное (моя смена на главной, копия графика на телефоне, смены из
  // чата, опоздания) — только у своего заведения. Остальные видят только своё, как раньше
  const lens = useLens(profile0);
  const profile = React.useMemo(() => (profile0 && !lens.mine && lens.venue ? { ...profile0, restaurant: lens.venue } : profile0), [profile0, lens.mine, lens.venue]);
  const mineRef = React.useRef(lens.mine); mineRef.current = lens.mine;
  // Редактор графика — не только владелец: менеджеры и руководители тоже
  // (та же формула, что у собеседования кандидатов — canHire в App).
  const isAdmin = !!profile?.is_admin || ["manager", "senior", "senior_bartender"].includes(profile?.position);
  const now = new Date();
  // v50 (Доп. 363): шире 600 px — график колонкой по центру; от 700 px (телефон лёжа, планшет, компьютер) — в две
  // колонки: у руководителя таблица справа, у сотрудника календарь справа. Портрет — как был.
  const vpS = useViewport();
  const twoCols = vpS.wide && vpS.w >= 700;
  const [Y, setY] = React.useState(now.getFullYear());
  const [M, setM] = React.useState(now.getMonth());
  const [cfg, setCfg] = React.useState(null);       // настройки заведения
  const [plan, setPlan] = React.useState({});       // plan[staffId][day] = метка смены
  const [locks, setLocks] = React.useState({});
  const [days, setDays] = React.useState({});       // ручные пометки дней месяца
  const [state, setState] = React.useState("load"); // load · ok · error
  const [dirty, setDirty] = React.useState(false);
  const [msg, setMsg] = React.useState("");
  const [dbg, setDbg] = React.useState("");     // сырой ответ сервера для разбора
  const [tab, setTab] = React.useState("plan"); // plan · setup
  const [openSec, setOpenSec] = React.useState(1);
  const [dateEdit, setDateEdit] = React.useState(null);   // v216 (Доп. 542): форма «Особого дня» в «Часах работы»
  const wizTried = React.useRef(false);
  const [confirmClear, setConfirmClear] = React.useState(false);
  const [more, setMore] = React.useState(false);        // Доп. 150: редкие действия — за «Ещё»
  // Доп. 250: мастер первого входа — четыре вопроса вместо шести разделов
  const [wiz, setWiz] = React.useState(null);           // null | { step, preset, need, rows }
  // v199: сеть выбрала другое заведение — мастер прежнего закрываем (иначе он настроил бы уже выбранное), у нового — свой
  React.useEffect(() => { setWiz(null); wizTried.current = false; }, [profile?.restaurant]);
  const wizDone = () => { try { return localStorage.getItem("sa_sched_wizard_" + (profile?.restaurant || "")) === "1"; } catch (e) { return true; } };
  const markWizDone = () => { try { localStorage.setItem("sa_sched_wizard_" + (profile?.restaurant || ""), "1"); } catch (e) {} };
  const [todayOpen, setTodayOpen] = React.useState(!!startToday); // Доп. 150/262: «Сегодня» свёрнуто — пульс дня даёт полоска недели; v149: из совета «Звонок в один тап» — раскрыто
  // v149 (Доп. 473): «Сегодня» раскрыли — лица и номера смены человек видел, совета «Звонок в один тап» больше нет
  React.useEffect(() => { if (todayOpen) { try { if (!localStorage.getItem("sa_call_seen")) localStorage.setItem("sa_call_seen", "1"); } catch (e) {} } }, [todayOpen]);
  const todayRef = React.useRef(null), todayShown = React.useRef(false);
  // Месяц не влезает в ширину экрана, а горизонтальный жест в Telegram
  // работает через раз. Поэтому показываем неделю целиком, без прокрутки.
  const [weekIdx, setWeekIdx] = React.useState(null);   // null — весь месяц
  // v50 (Доп. 363): на компьютере в две колонки месяц помещается целиком — подпись не обещает прокрутку вбок
  const [monthFits, setMonthFits] = React.useState(false);
  React.useLayoutEffect(() => {
    if (weekIdx != null) return;
    const g = document.querySelector(".sa-schedgrid");
    const fits = !!(g && g.scrollWidth > 0 && g.scrollWidth <= g.clientWidth + 1);
    setMonthFits((p) => (p === fits ? p : fits));
  });
  const [genKey, setGenKey] = React.useState(0);        // смена номера перезапускает анимацию
  const [shot, setShot] = React.useState(null);         // готовая картинка: {url, blob, name}
  const [shotBusy, setShotBusy] = React.useState(false);
  const [shotMode, setShotMode] = React.useState("chat");  // chat · a4
  const [openDay, setOpenDay] = React.useState(0);     // раскрытый день в виде сотрудника
  const [openEmp, setOpenEmp] = React.useState(0);     // раскрытая карточка сотрудника в настройках
  const [offRange, setOffRange] = React.useState(false); // календарь дат: режим «диапазон»
  const [offAnchor, setOffAnchor] = React.useState(null); // первый тап диапазона {i, d}
  // Отмена последнего крупного действия (генерация, обмен, очистка, снятие
  // замков): один снапшот, честная страховка от «ой, не то нажал».
  const undoRef = React.useRef(null);
  const [undoTick, setUndoTick] = React.useState(0);
  const snapUndo = () => {
    undoRef.current = { plan: JSON.parse(JSON.stringify(plan)), locks: JSON.parse(JSON.stringify(locks)), facts: JSON.parse(JSON.stringify(facts)) };
    setUndoTick(t => t + 1);
  };
  const undo = () => {
    const u = undoRef.current; if (!u) return;
    setPlan(u.plan); setLocks(u.locks); if (u.facts) setFacts(u.facts); undoRef.current = null;
    setUndoTick(t => t + 1); setDirty(true); vibrate("light");
    setMsg("Вернул как было. Не забудь сохранить"); setTimeout(() => setMsg(""), 2500);
  };
  const [swap, setSwap] = React.useState(false);       // режим обмена сменами (менеджер)
  const [replAsk, setReplAsk] = React.useState(null);   // { id, d } — по какой смене ищем замену
  const [fillAsk, setFillAsk] = React.useState(null);   // v46: { d, pos } — кто может закрыть дыру
  const [personSheet, setPersonSheet] = React.useState(null); // v48: id сотрудника — карточка по тапу на имя в таблице
  const [bossDay, setBossDay] = React.useState(0);       // v49: лист дня «по часам» (тап по числу в шапке таблицы)
  // v46: что лежит на сервере (после загрузки и «Сохранить») — плашка внизу считает изменения от него
  const savedRef = React.useRef(null);
  const [posFilter, setPosFilter] = React.useState(""); // Доп. 257: показывать одну позицию
  const [prevPlan, setPrevPlan] = React.useState(null); // Доп. 258: план прошлого месяца целиком
  const [swapSel, setSwapSel] = React.useState(null);  // первая выбранная клетка обмена
  const [pick, setPick] = React.useState(null);        // { id, d } — палитра смен для клетки
  const [mix, setMix] = React.useState(0);             // «Перемешать»: сдвиг посева генератора
  // Контекстная подсказка при первом входе. Ключ разный для сотрудника и
  // руководителя: экраны и задачи у них разные, и одна отметка «видел» на
  // двоих означала бы, что менеджеру свою подсказку уже не показать.
  const [hint, hintDone] = useHintOnce(isAdmin ? "sched_admin" : "sched_staff", state === "ok");
  const [hintStep, setHintStep] = React.useState(0);
  // Ссылки на то, что объясняет каждый шаг: подсказка подсветит именно их.
  const refFill = React.useRef(null);   // «Заполнить черновик»
  const refGrid = React.useRef(null);   // таблица смен
  const refSave = React.useRef(null);   // ряд «Заполнить черновик · ↩ · Ещё» (v46: «Сохранить» — плашкой внизу)
  const [wishOpen, setWishOpen] = React.useState(!!startWish);   // экран пожеланий сотрудника развёрнут (v232: сразу — с «Пожелания»)
  const wishScrolled = React.useRef(false);   // v232: к пожеланиям подвели один раз
  const [wishRange, setWishRange] = React.useState(null);  // null | {from} | {from,to} — режим периода
  const [wishAsk, setWishAsk] = React.useState(null);      // {from,to} — лист выбора отметки
  const [wishBusy, setWishBusy] = React.useState("");      // текст прогресса при отметке периода
  const autoDone = React.useRef({});                       // месяцы, где автосборка уже отработала
  const flushRef = React.useRef(() => {});                 // дописать несохранённые настройки
  const [legend, setLegend] = React.useState(false);       // легенда смен раскрыта
  const [openSplit, setOpenSplit] = React.useState("");    // какая должность раскрыта в разбивке по сменам
  const [callWho, setCallWho] = React.useState(null);      // чей телефон раскрыт в карточке «Сегодня»
  // Факт часов: сотрудник ушёл раньше (нет столов) или задержался —
  // менеджер отмечает отработанное по факту, и ВСЯ математика (часы,
  // зарплата, фонд, экспорт) считает честно. { staffId: { day: часы } }
  const [facts, setFacts] = React.useState({});
  const [factEdit, setFactEdit] = React.useState(null);   // { id, d }
  // Аналитика внизу страницы свёрнута в секции-кнопки (замечание владельца:
  // «страница перегружена — сделай как в настройках»). Раскрыт максимум один.
  const [anOpen, setAnOpen] = React.useState(null);
  // Хвост прошлого месяца (последняя неделя каждого): шов месяцев —
  // ритм 2/2 продолжается, «подряд» и отдых считаются через границу
  const [prevTail, setPrevTail] = React.useState({});
  // v227 (Доп. 553): закрыто ли было заведение в дни хвоста (2/2 идёт сквозь закрытые дни) и пришёл ли хвост: автосборка
  // ждёт его, иначе 2/2 первых дней месяца бралось бы наугад
  const [prevClosed, setPrevClosed] = React.useState([]);
  const [tailReady, setTailReady] = React.useState(false);
  // Офлайн-копия: последний загруженный месяц живёт в кеше устройства —
  // график открывается в подсобке без сети (метка времени копии)
  const [offlineAt, setOfflineAt] = React.useState(null);
  // Динамика к прошлому месяцу: смены/часы/фонд (считается из той же
  // фоновой подгрузки, что кормит шов месяцев)
  const [prevStats, setPrevStats] = React.useState(null);
  const [dayEdit, setDayEdit] = React.useState(null);   // заметка ко дню (менеджер)
  const [backupText, setBackupText] = React.useState("");   // страховка настроек
  const [swaps, setSwaps] = React.useState([]);       // обмены сменами (сервер)
  const [swapDay, setSwapDay] = React.useState(0);    // выбранный день для предложения
  const [board, setBoard] = React.useState(null);     // v97: предложения смен в чате на месяц; null — чата нет
  const [boardMore, setBoardMore] = React.useState(null);   // { mk, offers } — открыт текущий месяц: заявки на следующий
  const [boardBusy, setBoardBusy] = React.useState(null);   // msg, который сейчас забирают
  const [chatAsk, setChatAsk] = React.useState(null);       // v97: ответ «Спросить в чате» в листе: { ok, text, row }
  const [chatNote, setChatNote] = React.useState(false);    // v97: лист «Сообщить в чат» (график готов, пожелания)
  const [prevPay, setPrevPay] = React.useState({});   // заработок прошлого месяца по людям
  const [planDiff, setPlanDiff] = React.useState([]);  // мои изменённые дни с прошлого визита
  const [empFilter, setEmpFilter] = React.useState(""); // фильтр сотрудников в настройках
  const [contactsOpen, setContactsOpen] = React.useState(false);   // «на связи» свёрнуто
  const [covShown, setCovShown] = React.useState(0);    // покрытие, догоняющее настоящее
  // v46: у сотрудника месяц — календарём (по умолчанию) или списком; выбор помнит устройство
  // v232 (Доп. 558): «Пожелания» с вкладки «Смена» — вид «списком» (там пожелания на месяц одной сеткой), только на этот
  // заход: свой выбор вида человек не теряет
  const [calView, setCalViewS] = React.useState(() => { if (startWish) return "list"; try { return localStorage.getItem("sa_sched_view") === "list" ? "list" : "cal"; } catch (e) { return "cal"; } });
  const setCalView = (v) => { setCalViewS(v); try { localStorage.setItem("sa_sched_view", v); } catch (e) {} };
  const [daySheet, setDaySheet] = React.useState(0);    // v46: лист дня по тапу в календаре сотрудника
  // v149 (Доп. 473): «С тобой в смене» открыли — номера коллег человек видел, совета «Звонок в один тап» больше нет;
  // из совета сотруднику лист ближайшей смены открывается сам (руководителю — «Сегодня» раскрыто)
  React.useEffect(() => { if (daySheet) { try { if (!localStorage.getItem("sa_call_seen")) localStorage.setItem("sa_call_seen", "1"); } catch (e) {} } }, [daySheet]);
  const matesShown = React.useRef(false);
  const [sheetCall, setSheetCall] = React.useState(null); // чей телефон раскрыт в листе дня
  const [sheetMore, setSheetMore] = React.useState(false); // «отдыхают» других позиций раскрыты

  const DAYS = daysIn(Y, M);
  const mkey = `${Y}-${String(M + 1).padStart(2, "0")}`;
  // Посев генератора из месяца, а не из часов. Раньше внутри стоял Date.now():
  // два нажатия «Заполнить» подряд давали разные графики, и менеджер не мог
  // понять, машина думает или бросает кости. Теперь месяц + настройки дают
  // один и тот же результат, а другой вариант запрашивается «Перемешать».
  const genSeed = ((Y * 12 + M) * 7919 + mix * 104729) >>> 0;
  const venueKey = "main";                           // одно заведение на ресторан; сети — позже
  const dow = d => (firstDow(Y, M) + d - 1) % 7;

  // Личные заметки к дням: чаевые, важные события. Хранятся на устройстве —
  // это персональный блокнот сотрудника, сервер о нём не знает.
  // ВАЖНО: блок живёт ПОСЛЕ объявления mkey — массив зависимостей эффекта
  // вычисляется прямо при рендере, и ссылка на mkey выше его объявления
  // роняла весь экран (TDZ: "Cannot access before initialization").
  const notesKey = `sa_schednotes_${profile?.name || ""}_${profile?.surname || ""}`;
  const [notes, setNotes] = React.useState({});
  React.useEffect(() => {
    try { const all = JSON.parse(localStorage.getItem(notesKey) || "{}"); setNotes(all[mkey] || {}); }
    catch (e) { setNotes({}); }
  }, [mkey, notesKey]);
  const saveNote = (d, text) => {
    setNotes(n => {
      const nx = { ...n }; const t = (text || "").trim();
      if (t) nx[d] = t.slice(0, 200); else delete nx[d];
      try {
        const all = JSON.parse(localStorage.getItem(notesKey) || "{}");
        if (Object.keys(nx).length) all[mkey] = nx; else delete all[mkey];
        localStorage.setItem(notesKey, JSON.stringify(all));
      } catch (e) {}
      return nx;
    });
  };

  // Пожелания «прошу выходной»: null — грузятся, false — сервер без функции
  // (schedule-wishes.sql не применён), объект — карта staffId → [дни].
  // ВАЖНО: блок стоит ПОСЛЕ mkey/venueKey — их имена живут в deps-массивах,
  // которые вычисляются при рендере (тот же TDZ, что уже ронял заметки).
  const [wishes, setWishes] = React.useState(null);
  // Жёсткие «не смогу выйти» (kind='hard'): для генератора — запрет,
  // для менеджера — красный уголок. Требует schedule-wishes-v2.sql;
  // на старом сервере кнопка честно деградирует в подсказку.
  const [hardOff, setHardOff] = React.useState({});
  const [wishesV2, setWishesV2] = React.useState(true);
  const wishOf = (id, d) => wishes && Array.isArray(wishes[id]) && wishes[id].includes(d);
  const hardOf = (id, d) => Array.isArray(hardOff[id]) && hardOff[id].includes(d);

  const loadWishes = React.useCallback(async () => {
    try {
      const r = await rpc("schedule_wishes_get", {
        p_token: saToken(), p_restaurant: profile?.restaurant || "",
        p_venue_key: venueKey, p_month: mkey,
      });
      if (r && r.ok === true) {
        const map = {}, hard = {};
        (r.wishes || []).forEach(w => {
          const tgt = w.kind === "hard" ? hard : map;
          (tgt[w.staff_id] = tgt[w.staff_id] || []).push(w.day);
        });
        setWishes(map); setHardOff(hard);
      } else if (String(r?.message || r?.error || "").toLowerCase().includes("schedule_wishes_get")) {
        setWishes(false);   // функции нет на сервере — фича честно спит
      } else setWishes({});
    } catch (e) { setWishes(false); }
  }, [mkey, venueKey, profile]);
  React.useEffect(() => { if (state === "ok") { setWishes(null); loadWishes(); } }, [state, loadWishes]);
  const setWish = async (staffId, d, on, kind = "off") => {
    if (wishes === false) return;
    let cap = null;
    if (kind === "hard" && on) {
      const meObj = staff.find(x => String(x.id) === String(staffId));
      cap = meObj ? hardCapacity(d, meObj) : null;
      if (cap && cap.left <= 0) {
        // мест нет — честно и сразу, без похода на сервер
        setWishNote({ d, text: cap.maxHard === 0
          ? "На этот день никто не может брать «не смогу»: людей ровно столько, сколько нужно залу. Поговори с менеджером"
          : `Мест на этот день уже нет (${cap.taken} из ${cap.maxHard} заняли коллеги). Кто успел, тот успел. Поговори с менеджером` });
        vibrate("light");
        return;
      }
    }
    setWishNote(null);
    const applyLocal = (setter) => setter(w => {
      const nx = { ...(w || {}) };
      const arr = new Set(nx[staffId] || []);
      on ? arr.add(d) : arr.delete(d);
      nx[staffId] = [...arr].sort((a, b) => a - b);
      if (!nx[staffId].length) delete nx[staffId];
      return nx;
    });
    applyLocal(kind === "hard" ? setHardOff : setWishes);
    // один день — одно состояние: жёсткое и мягкое взаимоисключаются
    if (on) {
      const other = kind === "hard" ? setWishes : setHardOff;
      other(w => { if (!w || !Array.isArray(w[staffId])) return w;
        const nx = { ...w, [staffId]: w[staffId].filter(x => x !== d) };
        if (!nx[staffId].length) delete nx[staffId]; return nx; });
    }
    vibrate("light");
    try {
      const args = {
        p_token: saToken(), p_restaurant: profile?.restaurant || "",
        p_venue_key: venueKey, p_month: mkey, p_staff_id: staffId, p_day: d, p_on: on,
      };
      let r = await rpc("schedule_wish_set", { ...args, p_kind: kind,
        ...(cap ? { p_peers: cap.peers, p_max: cap.maxHard } : {}) });
      if (r && r.ok !== true && r.error === "day_full") {
        // гонка: пока думал — коллеги заняли места; сервер отбил честно
        loadWishes();
        setWishNote({ d, text: "Пока ты думал(а), коллеги заняли последние места на этот день. Кто успел, тот успел. Поговори с менеджером" });
        return;
      }
      const miss = (x) => String(x?.message || x?.error || "").toLowerCase().includes("schedule_wish_set");
      if ((!r || r.ok !== true) && miss(r) && kind !== "hard") {
        // старый сервер без p_kind: мягкие работают по-старому
        setWishesV2(false);
        r = await rpc("schedule_wish_set", args);
      } else if ((!r || r.ok !== true) && miss(r) && kind === "hard") {
        setWishesV2(false); loadWishes(); return;
      }
      if (!r || r.ok !== true) {
        if (miss(r)) setWishes(false);
        else loadWishes();   // рассинхрон — перечитать правду с сервера
      }
    } catch (e) { setWishes(false); }
  };
  const holName = d => dayHoliday(`${String(M+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`);   // v227: и Старый Новый год
  const offHol = d => HOLIDAYS[`${String(M+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`];   // официальные — для нормы часов

  const shiftOf = k => (cfg?.shifts || []).find(s => s.k === k);
  const len = s => s.to - s.from;
  const colorOf = k => {
    const list = cfg?.shifts || [];
    let i = list.findIndex(x => x.k === k);
    // v227: смена особого дня — цветом своей основной: «День с 16» в таблице выглядит как день
    if (i >= 0 && list[i].of) { const j = list.findIndex(x => x.k === list[i].of && !x.of); if (j >= 0) i = j; }
    return i < 0 ? null : SHIFT_COLORS[i % SHIFT_COLORS.length];
  };
  const lvl2Distinct = POS.some(({ id }) => {
    const a = cfg?.need?.[1]?.[id] || 0, b = cfg?.need?.[2]?.[id] || 0, c = cfg?.need?.[3]?.[id] || 0;
    return b !== a && b !== c;
  });
  const levels = (cfg?.rules?.levels === 2 || cfg?.rules?.levels === 3)
    ? cfg.rules.levels : (lvl2Distinct ? 3 : 2);
  // Один список уровней на все три экрана настроек: потребность, разбивка
  // по сменам и расшифровка дней — чтобы они не разъезжались.
  const LVLS = levels === 3
    ? [[1, "обычный"], [2, "высокий"], [3, "пиковый"]]
    : [[1, "обычный"], [3, "пиковый"]];

  // Ручная пометка дня «высоким» при двух уровнях читается как пик: иначе день попал бы на уровень, которого на экране
  // больше нет. v214 (Доп. 540): уровень 0 — заведение закрыто (каждую неделю или этой датой), потребности нет вовсе.
  // Раньше закрытого дня не было: понедельник без гостей требовал тех же людей, и «Проверка» сыпала недоборами.
  const isoD = d => `${Y}-${String(M + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  const dayCtx = { rules: cfg?.rules || DEFAULT_CONFIG.rules, days, dates: cfg?.dates || {}, iso: isoD, dow, holName, levels };
  const lvlOf = d => dayLevel(dayCtx, d);
  const closedOf = d => isClosed(dayCtx, d);
  const holOf = d => { const o = days[d]; return o && o.hol !== undefined ? o.hol : !!holName(d); };
  // v216 (Доп. 542): сколько людей — по уровню дня или по дням недели, и своё число в «Особые дни» (lib/schedule-days.js)
  // v219 (Доп. 545): «Часы пик» — сколько людей должности и в какие смены, чтобы в эти часы хватало (lib/schedule-hours.js)
  const hourPlanOfD = d => (cfg ? hourPlan(dayCtx, cfg, d) : {});
  const needOf = d => { const n = dayNeed(dayCtx, cfg, d), hp = hourPlanOfD(d); Object.keys(hp).forEach(pos => { n[pos] = hp[pos].total; }); return n; };
  const dateHoursOf = d => dayHours(dayCtx, d);
  // v227 (Доп. 553): своя смена даты («Особые дни») и основная смена дня со своими часами: не «Гастроужин», а «День с 16»
  const dateShiftOf = d => (dateOf(dayCtx, d) || {}).shift || "";
  const mainShiftOn = d => {
    const h = dateHoursOf(d), base = cfg?.dayShift || "";
    if (!h || !cfg) return base;
    const m = dayMainShift(cfg, h, cfg.hours?.[dow(d)], dateShiftOf(d));
    return (m && m.k) || base;
  };
  // смены особого дня, которых ещё нет в настройках, — для открытых дат этого месяца со своими часами
  const withMonthDayShifts = (c) => {
    const list = [];
    if (c) for (let d = 1; d <= DAYS; d++) { const h = dateHoursOf(d); if (h && !closedOf(d)) list.push({ hours: h, weekHours: c.hours?.[dow(d)], pick: dateShiftOf(d) }); }
    return withDayShifts(c, list);
  };
  // настройки для генератора: недостающие смены особого дня добавляются и сохраняются (patch) — их увидят и экран, и бот
  const cfgForGen = () => {
    const x = withMonthDayShifts(cfg);
    if (x.added.length) patch(c => { x.added.forEach(sh => { if (!(c.shifts || []).some(q => q.k === sh.k)) c.shifts.push({ ...sh }); }); });
    return x.cfg;
  };
  // «Особые дни» на любую дату года, не только этого месяца: день недели, праздник и потребность — по самой дате
  const isoDow = iso => (new Date(iso + "T12:00:00").getDay() + 6) % 7;
  const isoCtx = (iso, x) => ({ rules: cfg?.rules || DEFAULT_CONFIG.rules, days: {}, dates: { [iso]: x }, iso: () => iso,
    dow: () => isoDow(iso), holName: () => dayHoliday(iso.slice(5)), levels });
  const needDefault = (iso, lvl) => dayNeed(isoCtx(iso, { closed: false, ...(lvl ? { lvl } : null) }), cfg, 1);
  const openDate = (iso) => {
    const x = (iso && cfg?.dates?.[iso]) || {}, wh = (iso && cfg?.hours?.[isoDow(iso)]) || [12, 24], own = Array.isArray(x.hours);
    setDateEdit({ orig: x && iso && cfg?.dates?.[iso] ? iso : "", iso: iso || "", closed: x.closed === true, own,
      o: own ? x.hours[0] : wh[0], c: own ? x.hours[1] : wh[1], lvl: x.lvl || 0, shift: x.shift || "",
      needOn: !!(x.need && typeof x.need === "object"), need: { ...(x.need || {}) }, note: x.note || "" });
  };
  const onVac = (s, d) => vacRanges(s, mkey).some(r => d >= r[0] && d <= r[1]);
  const vacsOf = (s) => vacRanges(s, mkey);
  // Заморозка живого месяца: прошедшие дни (и сегодня — смена уже идёт)
  // неприкосновенны для генерации/раздачи/очистки. Прошлый месяц заморожен
  // целиком, будущий — свободен весь.
  const frozenBefore = () => {
    const cur = new Date(now.getFullYear(), now.getMonth());
    const view = new Date(Y, M);
    if (view < cur) return DAYS + 1;
    if (view > cur) return 0;
    return now.getDate() + 1;
  };
  // Норма с учётом отпуска: 160 ч при 11 днях отпуска — это не 160 ч в
  // оставшиеся дни. Уменьшаем пропорционально — генератор перестаёт
  // трамбовать отпускника, а «Проверка» — ныть о недоработке.
  const effNorm = (s) => {
    const rs = vacRanges(s, mkey);
    if (!rs.length) return s.norm || 0;
    // Периоды могут пересекаться — считаем уникальные дни, иначе норма съедется
    const seen = new Set();
    rs.forEach(r => { for (let d = Math.max(1, r[0]); d <= Math.min(DAYS, r[1]); d++) seen.add(d); });
    const vd = seen.size;
    return Math.round((s.norm || 0) * (DAYS - vd) / DAYS);
  };
  const vacOn = (s) => vacRanges(s, mkey).length > 0;
  // Выходные по конкретным числам. Хранятся по месяцам: «14-е» в августе
  // не должно тянуться в сентябрь.
  const offDays = (s) => (s.offDays && s.offDays[mkey]) || [];
  const isDayOff = (s, d) => (s.off || []).includes(dow(d)) || offDays(s).includes(d);

  const isLocked = (id, d) => !!(locks[id] && locks[id][d]);

  // ── Загрузка ──────────────────────────────────────────────────────
  const load = React.useCallback(async () => {
    setState("load"); setMsg("");
    try {
      const r = await rpc("schedule_load", {
        p_token: saToken(), p_restaurant: profile?.restaurant || "", p_month: mkey,
      });
      // Показываем ответ сервера как есть: общая фраза «не удалось» не даёт
      // понять, дело в правах, в отсутствующей функции или в токене.
      if (!r || r.ok !== true) {
        setState("error");
        const why = r?.error === "auth" ? "Сессия не распознана. Перезайди в приложение"
          : r?.error === "bad_token" ? "Токен сессии в неверном формате. Перезайди в приложение"
          : r?.error === "forbidden" ? "Нет прав: график меняет менеджер"
          : r?.message || r?.error || r?.hint || (r?.code ? "Код " + r.code : "Сервер вернул пустой ответ");
        setMsg(why);
        setDbg(JSON.stringify(r || {}).slice(0, 400));
        return;
      }
      const v = (r.venues || []).find(x => x.venue_key === venueKey);
      setCfg(mergeCfg(v ? v.config : null));
      const m = (r.months || []).find(x => x.venue_key === venueKey);
      const pl = m?.payload || {};
      setPlan(pl.plan || {}); setLocks(pl.locks || {}); setDays(pl.days || {}); setFacts(pl.facts || {});
      savedRef.current = { plan: pl.plan || {}, locks: pl.locks || {}, days: pl.days || {}, facts: pl.facts || {} };
      setSwapSel(null);   // выбор обмена не переживает смену месяца
      undoRef.current = null; setUndoTick(t => t + 1);   // и отмена тоже
      setDirty(false); setState("ok"); setOfflineAt(null);
      let prevSnap = null;
      if (mineRef.current) try {   // v199: копия на телефоне и «моя смена» — только своего заведения
        try { prevSnap = JSON.parse(localStorage.getItem("sa_sched_cache_" + venueKey + "_" + mkey) || "null"); } catch (e9) {}
        localStorage.setItem("sa_sched_cache_" + venueKey + "_" + mkey, JSON.stringify({
          cfg: v ? { ...DEFAULT_CONFIG, ...v.config } : { ...DEFAULT_CONFIG },
          plan: pl.plan || {}, locks: pl.locks || {}, days: pl.days || {}, facts: pl.facts || {},
          ts: Date.now() }));
      } catch (e2) {}
      // Сводка «моя смена сегодня» — для плитки на главной и наставника
      if (!mineRef.current) setPlanDiff([]);
      else try {
        const t0 = new Date();
        if (t0.getFullYear() === Y && t0.getMonth() === M) {
          const cfgL = v ? { ...DEFAULT_CONFIG, ...v.config } : { ...DEFAULT_CONFIG };
          const full = ((profile?.name || "") + " " + (profile?.surname || "")).trim().toLowerCase();
          const nrm = x => String(x || "").toLowerCase().replace(/ё/g, "е").replace(/\s+/g, " ").trim();
          const tks = x => new Set(nrm(x).split(" ").filter(Boolean));
          const ptk = tks(full);
          const allIn2 = (A, B) => [...A].every(w => B.has(w));
          const cands = (cfgL.staff || []).filter(st => {
            const et = tks(st.name);
            return et.size && ptk.size && (allIn2(et, ptk) || allIn2(ptk, et));
          });
          const meS = cands.find(st => tks(st.name).size === ptk.size && allIn2(tks(st.name), ptk))
            || (cands.length === 1 ? cands[0] : null);
          // «График обновился»: сравниваем мой план со снимком прошлого визита
          if (meS && prevSnap && prevSnap.plan) {
            const oldMy = prevSnap.plan[meS.id] || {}, newMy = (pl.plan || {})[meS.id] || {}, ch = [];
            for (let d = 1; d <= 31; d++) if ((oldMy[d] || "") !== (newMy[d] || "")) ch.push(d + "-е");
            setPlanDiff(ch.slice(0, 6));
          } else setPlanDiff([]);
          const k0 = meS && (pl.plan || {})[meS.id]?.[t0.getDate()];
          const sh0 = k0 && (cfgL.shifts || []).find(q => q.k === k0);
          localStorage.setItem("sa_today_shift", JSON.stringify({
            date: t0.getFullYear() + "-" + String(t0.getMonth() + 1).padStart(2, "0") + "-" + String(t0.getDate()).padStart(2, "0"),
            label: sh0 ? sh0.name + " · " + sh0.from + ":00–" + (sh0.to === 24 ? "24" : sh0.to) + ":00" : (meS ? "выходной" : null) }));
        }
      } catch (e5) {}
      // Обмены сменами: активные заявки заведения (тихо, ошибки безвредны)
      (async () => { try {
        const r3 = await rpc("swap_list", { p_token: saToken(), p_restaurant: profile?.restaurant || "", p_venue: venueKey, p_month: mkey });
        if (r3 && r3.ok) setSwaps(Array.isArray(r3.swaps) ? r3.swaps : []);
      } catch (e6) {} })();
      // Хвост прошлого месяца — тихо, в фоне: не задерживает открытие,
      // при любой ошибке остаётся пустым (генератор работает как раньше)
      setPrevTail({}); setPrevClosed([]); setTailReady(false);
      (async () => {
        try {
          const py = M === 0 ? Y - 1 : Y, pmo = M === 0 ? 11 : M - 1;
          const pk = py + "-" + String(pmo + 1).padStart(2, "0");
          const r2 = await rpc("schedule_load", {
            p_token: saToken(), p_restaurant: profile?.restaurant || "", p_month: pk,
          });
          if (r2 && r2.ok === true) {
            const m2 = (r2.months || []).find(x => x.venue_key === venueKey);
            const pl2 = (m2 && m2.payload && m2.payload.plan) || {};
            const pdays = new Date(py, pmo + 1, 0).getDate();
            // v227 (Доп. 553): хвост — весь прошлый месяц, а не неделя: по неделе ритм 2/2 не отличить от «поровну»
            const tail = {};
            Object.entries(pl2).forEach(([id, ds]) => {
              const arr = [];
              for (let d = 1; d <= pdays; d++) arr.push((ds || {})[d] || "");
              if (arr.some(Boolean)) tail[id] = arr;
            });
            // в какие дни прошлого месяца заведение было закрыто: по неделе, пометкой месяца и «Особыми днями»
            const cfgP = mergeCfg(v ? v.config : null);
            const pctx = { rules: cfgP.rules || {}, days: (m2 && m2.payload && m2.payload.days) || {}, dates: cfgP.dates || {},
              iso: d => `${py}-${String(pmo + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`, dow: d => (new Date(py, pmo, d).getDay() + 6) % 7 };
            const closedP = [];
            for (let d = 1; d <= pdays; d++) { let c0 = false; try { c0 = isClosed(pctx, d); } catch (e8) {} closedP.push(c0); }
            setPrevTail(tail); setPrevClosed(closedP); setPrevPlan({ plan: pl2, days: pdays });   // Доп. 258: пригодится для «как в прошлом месяце»
            // Динамика: агрегаты прошлого месяца теми же правилами денег
            const f2 = (m2 && m2.payload && m2.payload.facts) || {};
            let psh = 0, phr = 0, pfund = 0;
            const pp2 = {};
            (cfg?.staff || []).forEach(st => {
              const ds = pl2[st.id] || {}; let hh = 0, nn = 0;
              for (let d = 1; d <= pdays; d++) {
                const sh2 = (cfg?.shifts || []).find(q => q.k === ds[d]);
                if (!sh2) continue;
                nn++; const f = f2[st.id]?.[d];
                hh += (typeof f === "number" && f >= 0) ? f : (sh2.to - sh2.from);
              }
              psh += nn; phr += hh;
              pp2[st.id] = { hh, nn };
              if (st.rate > 0) {
                const md = st.rateMode || "hour";
                pfund += md === "month" ? st.rate : md === "shift" ? nn * st.rate : hh * st.rate;
              }
            });
            setPrevStats(psh > 0 ? { shifts: psh, hours: phr, fund: pfund } : null);
            const pm2 = {};
            (cfg?.staff || []).forEach(st => { const q = pp2[st.id]; if (!q || !(st.rate > 0)) return;
              const md = st.rateMode || "hour";
              pm2[st.id] = md === "month" ? st.rate : md === "shift" ? q.nn * st.rate : q.hh * st.rate; });
            setPrevPay(pm2);
          }
        } catch (e) {}
        setTailReady(true);
      })();
    } catch (e) {
      // Сети нет — поднимаем офлайн-копию, если она есть (v199: она только у своего заведения)
      try {
        const raw = mineRef.current ? localStorage.getItem("sa_sched_cache_" + venueKey + "_" + mkey) : null;
        if (raw) {
          const c = JSON.parse(raw);
          setCfg(mergeCfg(c.cfg));
          setPlan(c.plan || {}); setLocks(c.locks || {}); setDays(c.days || {}); setFacts(c.facts || {});
          savedRef.current = { plan: c.plan || {}, locks: c.locks || {}, days: c.days || {}, facts: c.facts || {} };
          setOfflineAt(c.ts || Date.now()); setDirty(false); setState("ok"); setTailReady(true);   // v227: без сети хвоста не будет
          return;
        }
      } catch (e3) {}
      setState("error"); setMsg("Нет связи с сервером"); setDbg(String(e && e.message || e));
    }
  }, [mkey, profile?.restaurant, lens.mine]);

  React.useEffect(() => { flushRef.current(); load(); }, [load]);
  // v141 (Доп. 459): ТК РФ, ст. 103 — следующий месяц пустой? Только руководителю и только на текущем месяце; тихо, в фоне
  const [nextPlan, setNextPlan] = React.useState(null);   // { key, empty } | null: ещё не знаем
  React.useEffect(() => {
    setNextPlan(null);
    const t0 = new Date();
    if (!isAdmin || state !== "ok" || !(t0.getFullYear() === Y && t0.getMonth() === M)) return undefined;
    const nx = nextMonthOf(Y, M);
    let alive = true;
    rpc("schedule_load", { p_token: saToken(), p_restaurant: profile?.restaurant || "", p_month: nx.key }).then((r) => {
      if (!alive || !r || r.ok !== true) return;
      const m2 = (r.months || []).find((x) => x.venue_key === venueKey);
      setNextPlan({ key: nx.key, empty: planEmpty((m2 && m2.payload && m2.payload.plan) || {}) });
    }).catch(() => {});
    return () => { alive = false; };
  }, [isAdmin, state, mkey]);   // eslint-disable-line react-hooks/exhaustive-deps
  // v97: смены в чате команды на этот месяц — после загрузки графика (нет чата или функции — null, обмен как раньше)
  const chatApi = chat && chat.api ? chat.api : null;
  const loadBoard = React.useCallback(() => {
    if (!chatApi || !chatApi.shiftBoard || !profile?.restaurant || !lens.mine) { setBoard(null); setBoardMore(null); return Promise.resolve(null); }   // v199: чат — своего заведения
    // открыт текущий месяц — и заявки на следующий: в конце месяца смены на первые дни следующего тоже видны
    const t0 = new Date(), yy = +mkey.slice(0, 4), mm = +mkey.slice(5, 7) - 1;
    const nk = t0.getFullYear() === yy && t0.getMonth() === mm ? (mm === 11 ? (yy + 1) + "-01" : yy + "-" + String(mm + 2).padStart(2, "0")) : null;
    return Promise.all([chatApi.shiftBoard(mkey), nk ? chatApi.shiftBoard(nk) : null]).then(([r, r2]) => {
      setBoard(r && r.ok && Array.isArray(r.offers) ? r.offers : null);
      setBoardMore(nk && r2 && r2.ok && Array.isArray(r2.offers) ? { mk: nk, offers: r2.offers } : null);
      return r;
    }).catch(() => null);
  }, [chatApi, mkey, profile?.restaurant, lens.mine]);
  React.useEffect(() => { if (state === "ok") loadBoard(); }, [state, loadBoard]);
  // вернулись из чата (там могли забрать или отдать смену): график и предложения — тихо, без загрузки экрана;
  // у руководителя с несохранёнными правками график не трогаем — сведёт «Сохранить» (v93)
  const dirtyNow = React.useRef(false); dirtyNow.current = dirty;
  const refreshQuiet = React.useCallback(async () => {
    try {
      const r = await rpc("schedule_load", { p_token: saToken(), p_restaurant: profile?.restaurant || "", p_month: mkey });
      const m = r && r.ok === true ? (r.months || []).find(x => x.venue_key === venueKey) : null;
      if (!m || !m.payload || dirtyNow.current) return;
      setPlan(m.payload.plan || {}); setLocks(m.payload.locks || {});
      if (savedRef.current) savedRef.current = { ...savedRef.current, plan: m.payload.plan || {}, locks: m.payload.locks || {} };
    } catch (e) {}
  }, [mkey, profile?.restaurant]);   // eslint-disable-line react-hooks/exhaustive-deps
  const chatBack = chat ? chat.closedAt || 0 : 0;
  React.useEffect(() => { if (chatBack && state === "ok") { refreshQuiet(); loadBoard(); } }, [chatBack]);   // eslint-disable-line react-hooks/exhaustive-deps
  // v99 (Доп. 412): «Опаздываю» — отметки месяца (этап 39, late_month): руководителю — все, остальным — свои; sid — строка
  // графика. Нет этапа — пусто, как раньше
  const [lates, setLates] = React.useState([]);
  const loadLates = React.useCallback(() => {
    if (!profile?.restaurant || !lens.mine) { setLates([]); return; }   // v199: отметки — своего заведения (сервер знает только его)
    rpc("late_month", { p_token: saToken(), p_month: mkey }).then((r) => setLates(r && r.ok && Array.isArray(r.rows) ? r.rows : [])).catch(() => {});
  }, [mkey, profile?.restaurant, lens.mine]);
  React.useEffect(() => { if (state === "ok") loadLates(); }, [state, loadLates]);
  React.useEffect(() => { if (chatBack && state === "ok") loadLates(); }, [chatBack]);   // eslint-disable-line react-hooks/exhaustive-deps
  const lateOf = (sid, d) => lates.find((x) => x && String(x.sid) === String(sid) && Number(x.day) === Number(d)) || null;
  // «Забрать» и «Выйду» с экрана графика: смена переходит сразу (сервер пишет в график), здесь — та же клетка
  const boardTake = (r, meId, same = true) => {   // same — смена этого месяца (клетку на экране поправить сразу)
    if (boardBusy || !chat) return;
    setBoardBusy(r.msg); vibrate("light");
    Promise.resolve(chat.api.shiftTake(r.msg)).then((x) => {
      setBoardBusy(null);
      if (x && x.ok) {
        vibrate("success");
        if (same) setPlan((pl) => { const nx = { ...pl }; if (meId != null) nx[meId] = { ...(pl[meId] || {}), [r.day]: r.k };
          if (r.sid && (r.mode === "give" || (r.mode === "need" && r.took === 0))) { nx[r.sid] = { ...(pl[r.sid] || {}) }; delete nx[r.sid][r.day]; }
          return nx; });
        setMsg(r.mode === "need" ? "Ты выходишь в смену, график обновлён" : "Смена твоя, график обновлён");
      } else setMsg(boardErr(x));
      setTimeout(() => setMsg(""), 3500);
      loadBoard();
    }).catch(() => { setBoardBusy(null); setMsg(boardErr({ error: "net" })); setTimeout(() => setMsg(""), 2500); });
  };
  const toChat = (r) => { if (chat && chat.open) { vibrate("light"); chat.open({ kind: "chat", id: r.chat, msg: r.msg }); } };

  const save = async () => {
    if (!isAdmin) return;
    setMsg("Сохраняю…");
    try {
      // v93 (Доп. 406): пока правил, в чате смены могли передать или поменять смены — сводим с сервером по клеткам
      // (lib/schedule-merge.js): своё — своё, нетронутое — как на сервере
      let P = plan, L = locks, took = [];
      try {
        const cur = await rpc("schedule_load", { p_token: saToken(), p_restaurant: profile?.restaurant || "", p_month: mkey });
        const mm = cur && cur.ok === true ? (cur.months || []).find(x => x.venue_key === venueKey) : null;
        if (mm && mm.payload && savedRef.current) {
          const a = mergeCells(savedRef.current.plan || {}, plan, mm.payload.plan || {}), b = mergeCells(savedRef.current.locks || {}, locks, mm.payload.locks || {});
          if (a.fromServer.length || b.fromServer.length) { P = a.cells; L = b.cells; took = mergedDays(a.fromServer); setPlan(P); setLocks(L); }
        }
      } catch (e0) {}
      const r = await rpc("schedule_save_month", {
        p_token: saToken(), p_restaurant: profile?.restaurant || "", p_venue_key: venueKey,
        p_month: mkey, p_payload: JSON.stringify({ plan: P, locks: L, days, facts }),
      });
      if (r && r.ok === true) { savedRef.current = { plan: P, locks: L, days, facts }; setDirty(false); setMsg(took.length ? "Сохранено вместе с обменами из чата (" + took.map(d => d + "-е").join(", ") + ")" : "Сохранено"); vibrate("success"); }
      else setMsg(r?.error === "forbidden" ? "Нет прав на изменение графика"
        : (r?.message || r?.error || "Сохранить не удалось"));
    } catch (e) { setMsg("Нет связи с сервером"); }
    setTimeout(() => setMsg(""), 2500);
  };

  // Сотрудники месяца: метка till (последний рабочий mkey) закрывает
  // человека С месяца, не трогая прошлое (прод-урок владельца: удаление
  // в октябре стирало и сентябрь). Редактор видит всех (staffAll).
  const staffAll = cfg?.staff || [];
  // v158: порядок слов в строках графика — для букв в кружках: по своей строке, а нет её — по коллегам, чьи имена известны
  const knownPeople = staffPhotoListNow();
  SUR_FIRST = rowsSurnameFirst(staffAll, profile, knownPeople && knownPeople !== "missing" ? (knownPeople.items || []).filter((x) => !profile || !x.restaurant || x.restaurant === profile.restaurant) : []);
  // v227: месяц — только «ГГГГ-ММ»; время в поле «с месяца» («10:00») не отсекает человека
  const isMk = v => /^\d{4}-\d{2}$/.test(String(v || ""));
  const staff = staffAll.filter(q => (!isMk(q.till) || mkey <= q.till) && (!isMk(q.since) || mkey >= q.since));
  const [wishNote, setWishNote] = React.useState(null);   // { d, text } — отказ очереди в раскрытом дне
  // Очередь жёстких «не смогу выйти»: мест на день ровно столько, чтобы
  // зал ещё закрывался — доступные коллеги должности минус потребность.
  // Кто успел, тот успел; отпуск и постоянные выходные место не занимают
  // (эти люди и так не в строю).
  // Отметить период одним действием. Раньше отпуск с 10 по 20 стоил
  // двадцати двух касаний: одиннадцать раскрытий дня плюс одиннадцать
  // нажатий — проще было написать менеджеру в мессенджер, что люди и делали.
  // setWish умеет один день, поэтому идём циклом и честно считаем, что
  // прошло: у «не смогу» есть квота на день, часть дней может не пройти.
  const setWishRangeApply = async (target, from, to, kind, on) => {
    if (!target) return;
    const lo = Math.min(from, to), hi = Math.max(from, to);
    let done = 0, skipped = 0, blocked = 0;
    for (let d = lo; d <= hi; d++) {
      if (d < frozenBefore()) { skipped++; continue; }         // прошлое не трогаем
      if (onVac(target, d) || isDayOff(target, d)) { skipped++; continue; }  // и так выходной
      if (shiftOf(plan[target.id]?.[d])) { skipped++; continue; }           // уже в смене
      if (kind === "hard" && on) {
        const cap = hardCapacity(d, target);
        if (cap.left <= 0) { blocked++; continue; }             // мест на день не осталось
      }
      setWishBusy(`Отмечаю… ${d - lo + 1} из ${hi - lo + 1}`);
      await setWish(target.id, d, on, kind);
      done++;
    }
    setWishBusy("");
    const parts = [];
    if (done) parts.push(`отмечено дней: ${done}`);
    if (blocked) parts.push(`дней без мест: ${blocked}`);
    if (skipped) parts.push(`${skipped} пропущено (смена, отпуск или выходной)`);
    setMsg(parts.join(" · ") || "Нечего отмечать в этом периоде");
    setTimeout(() => setMsg(""), 5000);
    vibrate(done ? "success" : "light");
  };

  // ── Автосборка черновика ──────────────────────────────────────────────
  // Раньше генератор ждал нажатия, и это было правильно: он брал Date.now() и
  // каждый раз выдавал другой график — автозапуск пугал бы. После перехода на
  // посев из месяца результат воспроизводим, поэтому собирать можно заранее.
  // Условия намеренно строгие, чтобы автоматика никогда не спорила с человеком:
  //   • включено в настройках (rules.autoFill);
  //   • нет несохранённых правок;
  //   • месяц не прошлый;
  //   • срок приёма пожеланий закрыт (или срока нет вовсе);
  //   • один раз на месяц за сессию.
  // Главное — работает ПО ДОЛЖНОСТЯМ, а не по месяцу целиком. Раньше условием
  // было «месяц полностью пуст», и в реальном заведении автосборка не
  // срабатывала никогда: менеджер и хостес ходят 2/2 и ставятся заранее,
  // а официанты плавающие и заполняются позже. Теперь берутся только те
  // должности, где не стоит НИ ОДНОЙ смены, — начатое не трогается.
  // Результат — ЧЕРНОВИК. На сервер по-прежнему уходит только по «Сохранить».
  React.useEffect(() => {
    if (state !== "ok" || !isAdmin || !cfg || !staff.length) return;
    if (!(cfg.rules || {}).autoFill) return;
    if (!tailReady) return;                                  // v227: ждём хвост прошлого месяца — с ним 2/2 продолжается
    if (autoDone.current[mkey]) return;
    if (dirty) return;
    if (frozenBefore() > DAYS) return;                       // прошлый месяц — только чтение
    const dl = (cfg.rules || {}).wishDeadline || 0;
    if (dl) {
      const isCur = now.getFullYear() === Y && now.getMonth() === M;
      if (isCur && now.getDate() <= dl) return;              // пожелания ещё собираются
    }
    const emptyPos = POS.map(q => q.id).filter(pos => {
      const ids = staff.filter(x => x.pos === pos).map(x => String(x.id));
      if (!ids.length) return false;                         // должности нет в штате
      return !ids.some(id => Object.values(plan[id] || {}).some(Boolean));
    });
    if (!emptyPos.length) return;                            // всё начато — не лезем
    autoDone.current[mkey] = 1;
    generate(emptyPos);
    const names = emptyPos.map(posName).join(", ");
    setMsg(`Черновик собран автоматически: ${names}. Проверь и сохрани`);
    setTimeout(() => setMsg(""), 6000);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, isAdmin, mkey, cfg, staff.length, plan, dirty, tailReady]);

  const hardCapacity = (d, meObj) => {
    const peers = staff.filter(x => x.pos === meObj.pos);
    const avail = peers.filter(x => !onVac(x, d) && !isDayOff(x, d));
    const need = needOf(d)[meObj.pos] || 0;
    const maxHard = Math.max(0, avail.length - need);
    const taken = avail.filter(x => String(x.id) !== String(meObj.id) && hardOf(x.id, d)).length;
    return { maxHard, taken, left: Math.max(0, maxHard - taken), peers: peers.map(x => x.id) };
  };

  // Смещение цикла 2/2 у каждого своё, иначе вся позиция уйдёт отдыхать разом.
  const cycleOffset = (s) => {
    const list = staff.filter(x => x.pos === s.pos);
    const i = list.findIndex(x => x.id === s.id);
    return list.length ? Math.round(i * 4 / list.length) % 4 : 0;
  };
  const inCycle = (s, d) => {
    const rule = (cfg?.posRules || {})[s.pos];
    if (!rule || rule.pattern !== "2x2") return true;
    return ((d - 1 + cycleOffset(s)) % 4) < 2;      // два рабочих, два выходных
  };

  // Недели месяца: первая может быть неполной, последняя тоже
  const weeks = React.useMemo(() => {
    const out = []; let cur = [];
    for (let d = 1; d <= DAYS; d++) {
      cur.push(d);
      if (dow(d) === 6 || d === DAYS) { out.push(cur); cur = []; }
    }
    return out;
  }, [Y, M, DAYS]);
  const visibleDays = weekIdx == null
    ? Array.from({ length: DAYS }, (_, i) => i + 1)
    : (weeks[weekIdx] || []);

  // Тридцать колонок не влезают в ширину телефона, и человек первым делом
  // упирается в прокрутку вбок внутри страницы, которая листается вниз.
  // Поэтому текущий месяц открывается на текущей неделе; «весь месяц»
  // остаётся выбором, а не стартовым экраном. Эффект срабатывает один раз
  // на смену месяца и ручной выбор не перебивает.
  React.useEffect(() => {
    const t = new Date();
    if (t.getFullYear() !== Y || t.getMonth() !== M) { setWeekIdx(null); return; }
    const i = weeks.findIndex(w => w.includes(t.getDate()));
    setWeekIdx(i >= 0 ? i : null);
  }, [mkey, weeks, Y, M]);

  // Очистка месяца: снимает и расстановку, и замки. Настройки заведения
  // при этом остаются — они общие для всех месяцев.
  // Очистка — ЛОКАЛЬНЫЙ черновик: сервер не трогаем до осознанного
  // «Сохранить». Случайная очистка теперь безобидна всегда: «Отменить»
  // вернёт как было, а закрытие приложения просто оставит сервер прежним.
  // scope: {} — весь месяц; { pos } — должность; { staffId } — один человек.
  const clearScope = (scope = {}) => {
    snapUndo();
    const fb = frozenBefore();
    const match = (id) => {
      if (scope.staffId) return String(id) === String(scope.staffId);
      if (scope.pos) return staff.some(x => String(x.id) === String(id) && x.pos === scope.pos);
      return true;
    };
    const strip = (obj) => {
      const nx = {};
      Object.entries(obj || {}).forEach(([id, v]) => {
        if (!match(id)) { nx[id] = v; return; }
        // прошедшие дни живого месяца неприкосновенны — стирается будущее
        const past = {};
        Object.entries(v || {}).forEach(([d, val]) => { if (+d < fb && val) past[d] = val; });
        if (Object.keys(past).length) nx[id] = past;
      });
      return nx;
    };
    setPlan(p => strip(p)); setLocks(l => strip(l)); setFacts(f => strip(f));
    setDirty(true); setConfirmClear(false); vibrate("light");
    const what = scope.staffId
      ? `у ${staff.find(x => String(x.id) === String(scope.staffId))?.name || "сотрудника"}`
      : scope.pos ? `у должности «${POS.find(pp => pp.id === scope.pos)?.t || scope.pos}»` : "за месяц";
    setMsg(`Смены ${what} стёрты в черновике. «Сохранить» закрепит, «↩ Отменить» вернёт`);
    setTimeout(() => setMsg(""), 4000);
  };

  // Сотрудник уходит: раздать ЕГО смены другим, не тронув ни одной чужой
  // клетки. Механика — виртуальные замки: всё существующее у остальных
  // фиксируется на время прогона, уходящий исключается из штата, и
  // генератор заполняет только его дыры по всем правилам. Виртуальные
  // замки в стейт не попадают — это инструмент прогона, не данные.
  const redistribute = (staffId) => {
    const gone = staff.find(x => String(x.id) === String(staffId));
    if (!gone) return;
    const fb = frozenBefore();
    if (fb > DAYS) { setMsg("Это прошлый месяц, он только для чтения"); setTimeout(() => setMsg(""), 2500); return; }
    snapUndo();
    // Отработанное остаётся у уходящего — это история и зарплата;
    // раздаём коллегам только будущие смены
    const gonePast = {};
    Object.entries(plan[staffId] || {}).forEach(([d, v]) => { if (+d < fb && v) gonePast[d] = v; });
    const planWo = {};
    Object.entries(plan).forEach(([id, ds]) => { if (String(id) !== String(staffId)) planWo[id] = { ...ds }; });
    const vLocks = {};
    Object.entries(planWo).forEach(([id, ds]) => {
      Object.keys(ds || {}).forEach(d => { if (ds[d]) (vLocks[id] = vLocks[id] || {})[d] = true; });
    });
    Object.entries(locks).forEach(([id, ds]) => {
      if (String(id) === String(staffId)) return;
      Object.keys(ds || {}).forEach(d => { if (ds[d]) (vLocks[id] = vLocks[id] || {})[d] = true; });
    });
    const cfg2 = { ...cfgForGen(), staff: staff.filter(x => String(x.id) !== String(staffId)) };   // v227: и смены особого дня
    const res = generateSchedule({ cfg: cfg2, DAYS, dow, lvlOf, needOf, openHoursOf: dateHoursOf, hourPlanOf: hourPlanOfD, plan: planWo, locks: vLocks, POS, mkey, wishes: wishes || {}, hardOff, prevTail, prevClosed, dayShiftOf: dateShiftOf, freezeBefore: fb });
    if (!res.plan) return;
    // прошлое уходящего возвращается в план (генератор его не знает — он
    // исключён из штата на прогон)
    setPlan(Object.keys(gonePast).length ? { ...res.plan, [staffId]: gonePast } : res.plan);
    setLocks(l => { const nx = { ...l }; delete nx[staffId]; return nx; });
    setDirty(true); setConfirmClear(false); setGenKey(k => k + 1); vibrate("success");
    setMsg(res.shortage
      ? `Будущие смены ${gone.name} розданы, но ${res.shortage} закрыть некем, детали в проверке. «Сохранить» закрепит, «↩ Отменить» вернёт`
      : `Будущие смены ${gone.name} розданы коллегам (отработанное осталось в графике). Проверь черновик и сохрани. Не забудь убрать человека в настройках`);
    setTimeout(() => setMsg(""), 6000);
  };

  // Новенький в живом месяце: отдать ему ДЫРЫ будущего, ничего не меняя
  // у остальных. Механика: все существующие клетки фиксируются
  // виртуальными замками, а назначать генератору разрешено только ему
  // (onlyIds) — коллеги остаются фоном занятости.
  const onboardNew = (staffId) => {
    const nw = staff.find(x => String(x.id) === String(staffId));
    if (!nw) return;
    const fb = frozenBefore();
    if (fb > DAYS) { setMsg("Это прошлый месяц, он только для чтения"); setTimeout(() => setMsg(""), 2500); return; }
    snapUndo();
    const vLocks = {};
    Object.entries(plan).forEach(([id, ds]) => {
      Object.keys(ds || {}).forEach(d => { if (ds[d]) (vLocks[id] = vLocks[id] || {})[d] = true; });
    });
    Object.entries(locks).forEach(([id, ds]) => {
      Object.keys(ds || {}).forEach(d => { if (ds[d]) (vLocks[id] = vLocks[id] || {})[d] = true; });
    });
    const res = generateSchedule({ cfg: cfgForGen(), DAYS, dow, lvlOf, needOf, openHoursOf: dateHoursOf, hourPlanOf: hourPlanOfD, plan, locks: vLocks, POS, mkey,
      wishes: wishes || {}, hardOff, onlyIds: new Set([String(staffId)]), prevTail, prevClosed, dayShiftOf: dateShiftOf, freezeBefore: fb });
    if (!res.plan) return;
    setPlan(res.plan);
    setDirty(true); setConfirmClear(false); setGenKey(k => k + 1); vibrate("success");
    const got = Object.values(res.plan[staffId] || {}).filter(Boolean).length
      - Object.values(plan[staffId] || {}).filter(Boolean).length;
    setMsg(got > 0
      ? `${nw.name} получил(а) ${got} ${got === 1 ? "смену" : got < 5 ? "смены" : "смен"} в свободные дыры. Проверь черновик и сохрани`
      : `Свободных дыр для ${nw.name} не нашлось: график уже закрыт. Сними смены у коллег (очисткой или тапами) и повтори`);
    setTimeout(() => setMsg(""), 6000);
  };

  // Настройки заведения сохраняются отдельно от месяца: они общие для всех месяцев
  // v199: заведение — то, чьи это настройки (сеть могла уже выбрать другое, пока правка ждала отправки)
  const saveCfg = async (next, rest = profile?.restaurant || "") => {
    if (!isAdmin) return;
    setMsg("Сохраняю настройки…");
    try {
      const r = await rpc("schedule_save_venue", {
        p_token: saToken(), p_restaurant: rest, p_venue_key: venueKey,
        p_title: rest || "Заведение", p_config: JSON.stringify(next),
      });
      setMsg(r && r.ok === true ? "Настройки сохранены"
        : (r?.error === "forbidden" ? "Настройки меняет менеджер" : "Сохранить не удалось"));
    } catch (e) { setMsg("Нет связи с сервером"); }
    setTimeout(() => setMsg(""), 2000);
  };
  // Правки применяются мгновенно, а на сервер уходят через паузу — иначе
  // каждая нажатая буква била бы запросом. Но паузу никто не дожидался:
  // закрыл приложение или переключил месяц в эти 900 мс — таймер умирал
  // вместе с компонентом, и настройка пропадала бесследно. Именно так
  // выглядело «настройки не сохраняются»: переключил, вышел, вернулся —
  // всё как было. Теперь несохранённое лежит в pendingCfg и дописывается
  // принудительно: при уходе со страницы, при сворачивании приложения и
  // перед любой перезагрузкой месяца.
  const saveTimer = React.useRef(null);
  const pendingCfg = React.useRef(null);
  const pendingRest = React.useRef("");
  const patch = (fn) => {
    const next = JSON.parse(JSON.stringify(cfg)); fn(next);
    setCfg(next);
    const rest = profile?.restaurant || "";
    pendingCfg.current = next; pendingRest.current = rest;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => { pendingCfg.current = null; saveCfg(next, rest); }, 900);
  };
  flushRef.current = () => {
    if (!pendingCfg.current) return;
    const next = pendingCfg.current; pendingCfg.current = null;
    if (saveTimer.current) { clearTimeout(saveTimer.current); saveTimer.current = null; }
    saveCfg(next, pendingRest.current);
  };
  React.useEffect(() => {
    const onHide = () => flushRef.current();
    const onVis = () => { if (document.visibilityState === "hidden") flushRef.current(); };
    window.addEventListener("pagehide", onHide);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.removeEventListener("pagehide", onHide);
      document.removeEventListener("visibilitychange", onVis);
      flushRef.current();          // и при размонтировании тоже
    };
  }, []);

  // ── Автозаполнение ────────────────────────────────────────────────
  // Алгоритм живёт в lib/schedule-gen.js (там же тесты гоняются в Node):
  // мультистарт из 24 прогонов с ремонтом дыр перестановками. Закреплённые
  // вручную клетки сохраняются и достраиваются вокруг — как раньше.
  // v227 (Доп. 553): должности на 2/2, где людей меньше, чем просит потребность: в день выходит половина, остальные по
  // циклу отдыхают. Одной строкой к итогу «Заполнить», чтобы было видно, что дыры не от генератора. scope — должности.
  const capacityNote = (scope = null) => {
    try {
      const out = [];
      POS.forEach(({ id: pos }) => {
        if (scope && !scope.includes(pos)) return;
        const r = (cfg?.posRules || {})[pos]; if (!r || r.pattern !== "2x2") return;
        const n = staff.filter(x => x.pos === pos).length; if (!n) return;
        let lo = Infinity, hi = 0;
        for (let d = 1; d <= DAYS; d++) { if (!lvlOf(d)) continue; const v = needOf(d)[pos] || 0; if (!v) continue; lo = Math.min(lo, v); hi = Math.max(hi, v); }
        const per = n / 2;
        if (!hi || per >= lo) return;
        const got = Number.isInteger(per) ? String(per) : `${Math.floor(per)}–${Math.ceil(per)}`;
        out.push(`${posName(pos)}: по 2/2 выходит ${got} в день, а нужно ${lo === hi ? lo : lo + "–" + hi}`);
      });
      return out.length ? `. ${out.join(". ")}. Добавь людей или поставь должности «поровну» в настройках` : "";
    } catch (e) { return ""; }
  };
  const pendingGen = React.useRef(null);
  React.useEffect(() => {
    if (!tailReady || !pendingGen.current) return;
    const p = pendingGen.current; pendingGen.current = null;
    generate(p.scope);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tailReady]);
  const generate = (scopePos = null) => {
    if (!cfg || !staff.length) return;
    // scopePos: id должности или массив id — назначать смены только им.
    // Остальные остаются фоном занятости: их смены видны генератору при
    // подсчёте потребности, но ни одна чужая клетка не двигается.
    const scope = scopePos == null ? null
      : (Array.isArray(scopePos) ? scopePos : [scopePos]);
    const onlyIds = scope
      ? new Set(staff.filter(x => scope.includes(x.pos)).map(x => String(x.id)))
      : null;
    if (onlyIds && !onlyIds.size) {
      setMsg("В этой должности некого ставить"); setTimeout(() => setMsg(""), 2500); return;
    }
    const fb = frozenBefore();
    if (fb > DAYS) { setMsg("Это прошлый месяц, он только для чтения"); setTimeout(() => setMsg(""), 2500); return; }
    // v227: конец прошлого месяца ещё грузится — дождёмся его, чтобы 2/2 продолжилось с того же места
    if (!tailReady) { pendingGen.current = { scope: scopePos }; setMsg("Секунду: смотрю конец прошлого месяца"); return; }
    // ДОЗАПОЛНЕНИЕ, а не пересборка: всё уже расставленное фиксируется
    // виртуальными замками — генератор закрывает только дыры. Прод-кейс:
    // стёр одну должность → «Заполнить» перетасовывал весь месяц, хотя
    // люди уже видели свои смены. Пересборка с нуля — через очистку.
    const vLocks = {};
    Object.entries(plan).forEach(([id, ds]) => {
      Object.keys(ds || {}).forEach(d => { if (ds[d]) (vLocks[id] = vLocks[id] || {})[d] = true; });
    });
    Object.entries(locks).forEach(([id, ds]) => {
      Object.keys(ds || {}).forEach(d => { if (ds[d]) (vLocks[id] = vLocks[id] || {})[d] = true; });
    });
    const cells = (pm) => Object.values(pm || {}).reduce((a, ds) => a + Object.values(ds || {}).filter(Boolean).length, 0);
    const before = cells(plan);
    const res = generateSchedule({ cfg: cfgForGen(), DAYS, dow, lvlOf, needOf, openHoursOf: dateHoursOf, hourPlanOf: hourPlanOfD, plan, locks: vLocks, POS, mkey, wishes: wishes || {}, hardOff, prevTail, prevClosed, dayShiftOf: dateShiftOf, freezeBefore: fb, seed: genSeed, onlyIds });
    if (!res.plan) return;
    const added = cells(res.plan) - before;
    snapUndo();
    setPlan(res.plan); setDirty(true); setGenKey(k => k + 1);
    vibrate(res.shortage ? "light" : "success");
    const frozenNote = fb > 1 ? ", прошедшие дни не тронуты" : "";
    const capNote = res.shortage ? capacityNote(scope) : "";   // v227: почему дыры не закрыть — 2/2 и людей мало
    setMsg((added > 0
      ? (res.shortage
        ? `Дозаполнено ${added} ${added === 1 ? "смена" : added < 5 ? "смены" : "смен"} (ген 3${frozenNote}), но ${res.shortage} закрыть некем, детали в проверке`
        : `Дозаполнено ${added} ${added === 1 ? "смена" : added < 5 ? "смены" : "смен"} (ген 3${frozenNote}). Существующие не тронуты`)
      : (res.shortage
        ? `Дыры есть (${res.shortage}), но закрыть их некем. Детали в проверке ниже`
        : "Всё уже расставлено. Пересобрать с нуля? Сначала «Очистить месяц» (или должность), потом «Заполнить»")) + capNote);
    setTimeout(() => setMsg(""), capNote ? 9000 : 5000);
  };

  // ── Проверка ──────────────────────────────────────────────────────
  // Доп. 247: почему дыру не закрыли — причина по каждому свободному человеку
  // этой позиции (генератор объясняет отказ теми же правилами, что и применяет).
  const holeWhy = (d, pos, why) => {
    try {
      if (!why) return "";
      const kinds = (cfg.shifts || []).filter(x => !x.extra);
      const reasons = new Map();
      staff.filter(x => x.pos === pos && !plan[x.id]?.[d]).forEach(x => {
        let best = null;
        for (const sh of kinds) { const r = why(plan, x, d, sh.k); if (r === null) { best = null; break; } if (!best) best = r; }
        if (best) { const list = reasons.get(best) || []; list.push(x.name.split(" ")[0]); reasons.set(best, list); }
      });
      if (!reasons.size) return "";
      const top = [...reasons.entries()].sort((a, b) => b[1].length - a[1].length).slice(0, 2)
        .map(([r, names]) => `${names.slice(0, 3).join(", ")}${names.length > 3 ? ` и ещё ${names.length - 3}` : ""}: ${r}`);
      return ` · ${top.join("; ")}`;
    } catch (e) { return ""; }
  };
  const audit = () => {
    if (!cfg) return [];
    const R = cfg.rules, out = [];
    let why = null;
    try { const probe = generateSchedule({ cfg, DAYS, dow, lvlOf, needOf, openHoursOf: dateHoursOf, hourPlanOf: hourPlanOfD, plan, locks: {}, POS, mkey, wishes: {}, hardOff, prevTail, prevClosed, dayShiftOf: dateShiftOf, freezeBefore: 0, restarts: 1, repairSweeps: 0 }); why = probe && probe.whyNot; } catch (e) {}
    for (let d = 1; d <= DAYS; d++) {
      const need = needOf(d);
      POS.forEach(({ id: pos }) => {
        const n = need[pos] || 0; if (!n) return;
        const have = staff.filter(s => {
          const sh = s.pos === pos && shiftOf(plan[s.id]?.[d]); return sh && !sh.extra;
        }).length;
        if (have < n) out.push(`${d} ${MONTHS_R[M]} · ${posName(pos).toLowerCase()}: ${have} из ${n}${holeWhy(d, pos, why)}`);
      });
    }
    // v214 (Доп. 540): смены, оставшиеся в закрытый день от прошлой расстановки. Закреплённые руками не в счёт: так
    // ставят уборку или инвентаризацию, когда гостей нет, а люди работают. Прошедшие дни — история, их не трогаем.
    for (let d = Math.max(1, frozenBefore()); d <= DAYS; d++) {
      if (!closedOf(d)) continue;
      const left = staff.filter(s => { const sh = shiftOf(plan[s.id]?.[d]); return sh && !sh.extra && !isLocked(s.id, d); });
      if (left.length) out.push(`${d} ${MONTHS_R[M]}: заведение закрыто, а смены остались (${left.slice(0, 3).map(s => shortName(s.name)).join(", ")}${left.length > 3 ? ` и ещё ${left.length - 3}` : ""}). Сними их в листе дня или нажми «Заполнить»`);
    }
    // v220 (Доп. 546): состав смены и честный график
    const tctx = { staff, plan, shiftOf, lvlOf, DAYS };
    if (ruleOn(R, "newbieAlone")) for (let d = 1; d <= DAYS; d++) aloneOn(d, tctx).forEach(x =>
      out.push(`${d} ${MONTHS_R[M]} · ${shortName(x.name)}, новичок, один в смене: рядом нет опытного (${posName(x.pos).toLowerCase()})`));
    if (ruleOn(R, "peakFair")) peakUneven(tctx).forEach(x =>
      out.push(`Пиковые дни неровно (${posName(x.pos).toLowerCase()}): у ${shortName(x.most.name)} ${x.most.peak}, у ${shortName(x.least.name)} ${x.least.peak}`));
    if (ruleOn(R, "pairOff")) staff.forEach(s => { const n = singleOffs(s, { ...tctx, skip: (q, d) => onVac(q, d) || closedOf(d) });
      if (n >= 2) out.push(`${s.name}: ${n} ${plural(n, "выходной", "выходных", "выходных")} одним днём, без пары`); });
    staff.forEach(s => {
      let h = 0, st = 0, mx = 0;
      for (let d = 1; d <= DAYS; d++) {
        const k = plan[s.id]?.[d], sh = k && shiftOf(k);
        if (sh) { h += len(sh); st++; mx = Math.max(mx, st); } else st = 0;
        if (k && onVac(s, d)) out.push(`${s.name}: смена ${d}-го в отпуске`);
        const pv = d > 1 ? plan[s.id]?.[d - 1] : "", q = pv && shiftOf(pv);
        if (sh && q) { const r = 24 - q.to + sh.from; if (r < R.minRest) out.push(`${s.name}: между ${d-1} и ${d} только ${r} ч отдыха`); }
      }
      const en = effNorm(s);
      if ((R.normMode || "floor") === "cap" && h > s.norm) out.push(`${s.name}: переработка ${h - s.norm} ч`);
      if ((R.normMode || "floor") === "floor" && h < en) out.push(`${s.name}: недоработка ${en - h} ч до нормы${en !== s.norm ? " (с учётом отпуска)" : ""}`);
      if (mx > R.maxRow) out.push(`${s.name}: ${mx} ${plural(mx, "смена", "смены", "смен")} подряд при пределе ${R.maxRow}`);
    });
    return [...new Set(out)];
  };

  // Норма месяца при полной ставке: рабочие дни по пятидневке минус праздники,
  // предпраздничный день короче на час. Переносы выходных правительство
  // утверждает отдельно — их менеджер поправит руками.
  const monthNorm = (hoursPerWeek = 40) => {
    const perDay = hoursPerWeek / 5;
    let work = 0, shortDays = 0;
    for (let d = 1; d <= DAYS; d++) {
      const w = dow(d), hol = !!offHol(d);
      if (w >= 5 || hol) continue;
      work++;
      const nextHol = d < DAYS ? !!offHol(d + 1) : false;
      if (nextHol) shortDays++;
    }
    return Math.round(work * perDay - shortDays);
  };

  // Полный разбор по человеку: сколько смен каждого вида и сколько часов
  // они дали. Считается по фактически расставленным сменам месяца.
  const breakdownOf = s => {
    const by = {}; let hours = 0, shifts = 0;
    for (let d = 1; d <= DAYS; d++) {
      const k = plan[s.id]?.[d]; if (!k) continue;
      const sh = shiftOf(k); if (!sh) continue;
      shifts++; hours += len(sh);
      if (!by[k]) by[k] = { n: 0, h: 0, name: sh.name };
      by[k].n++; by[k].h += len(sh);
    }
    return { hours, shifts, by };
  };

  // Часы конкретного дня: факт (если менеджер отметил) важнее плана
  const dayHoursOf = (s, d) => {
    const sh = shiftOf(plan[s.id]?.[d]);
    if (!sh) return 0;
    const f = facts[s.id]?.[d];
    return typeof f === "number" && f >= 0 ? f : len(sh);
  };
  const hoursOf = s => {
    let h = 0;
    for (let d = 1; d <= DAYS; d++) h += dayHoursOf(s, d);
    return h;
  };
  const shiftsOf = s => {
    let n = 0;
    for (let d = 1; d <= DAYS; d++) if (shiftOf(plan[s.id]?.[d])) n++;
    return n;
  };
  // Оплата труда: официанты — почасовая, бар/барбек/менеджеры — оклад,
  // у кого-то посменная. Тип у каждого свой (rateMode), деньги — одна
  // формула на всё приложение.
  const payOf = (x) => {
    if (!(x.rate > 0)) return null;
    const mode = x.rateMode || "hour";
    if (mode === "month") return { sum: x.rate, note: "оклад / мес" };
    if (mode === "shift") { const n = shiftsOf(x); return { sum: n * x.rate, note: `${n} ${plural(n, "смена", "смены", "смен")} × ${x.rate}` }; }
    return { sum: hoursOf(x) * x.rate, note: `${hoursOf(x)} ч × ${x.rate}` };
  };
  const leadObj = d =>
    staff.find(s => s.pos === "manager" && plan[s.id]?.[d] && !shiftOf(plan[s.id][d])?.extra) || null;
  const leadOn = d => { const m = leadObj(d); return m ? m.name : null; };

  // Координаты клеток-нарушителей: та же логика, что в audit(), но с адресами
  // — красная точка на клетке показывает проблему прямо в сетке.
  // ВАЖНО: это ХУК, и он обязан жить ДО первых ранних return (загрузка,
  // ошибка, вид сотрудника) — иначе число хуков меняется между рендерами
  // и React падает с #310. Уже падал: третий бокал вина за день.
  const badCells = React.useMemo(() => {
    const bad = new Set(); if (!cfg) return bad;
    const R = cfg.rules, fb = frozenBefore();
    staff.forEach(sf => {
      let run = [];
      for (let d = 1; d <= DAYS + 1; d++) {
        const sh = d <= DAYS ? shiftOf(plan[sf.id]?.[d]) : null;
        if (sh) run.push(d);
        else { if (run.length > R.maxRow) run.forEach(x => bad.add(sf.id + ":" + x)); run = []; }
        if (d <= DAYS && sh && d > 1) {
          const q = shiftOf(plan[sf.id]?.[d - 1]);
          if (q && (24 - q.to + sh.from) < R.minRest) { bad.add(sf.id + ":" + d); bad.add(sf.id + ":" + (d - 1)); }
        }
        if (d <= DAYS && plan[sf.id]?.[d] && onVac(sf, d)) bad.add(sf.id + ":" + d);
        // v214: смена в закрытый день, не закреплённая руками, — остаток прошлой расстановки
        if (d <= DAYS && sh && !sh.extra && d >= fb && closedOf(d) && !isLocked(sf.id, d)) bad.add(sf.id + ":" + d);
      }
    });
    return bad;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan, cfg, staff, DAYS, days, locks]);

  // Покрытие месяца считаем ЗДЕСЬ, до анимации. Раньше значение писалось в
  // covTarget в теле вида менеджера — то есть ПОСЛЕ раннего выхода при
  // state === "load". Эффект стартовал на пустых данных (0 → 0), а когда
  // график приезжал, перезапускать его было нечем: в зависимостях только
  // genKey/mkey/weekIdx. Отсюда прод-баг «ПОКРЫТИЕ 0 %» при полной таблице.
  const cover = React.useMemo(() => {
    let need = 0, have = 0;
    for (let d = 1; d <= DAYS; d++) POS.forEach(({ id: pos }) => {
      const n = needOf(d)[pos] || 0; need += n;
      have += Math.min(n, staff.filter(s => { const sh = s.pos === pos && shiftOf(plan[s.id]?.[d]); return sh && !sh.extra; }).length);
    });
    return { need, have, pct: need ? Math.round(have / need * 100) : 0 };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan, cfg, staff, days, DAYS]);

  // Цифра покрытия догоняет настоящее значение за полсекунды — так видно,
  // что генератор отработал, а не просто перерисовалась таблица.
  React.useEffect(() => {
    if (calmMotion()) { setCovShown(cover.pct); return; }
    let raf = 0; const from = covShown, to = cover.pct, t0 = performance.now();
    const step = (t) => {
      const k = Math.min(1, (t - t0) / 520);
      const e = 1 - Math.pow(1 - k, 3);
      setCovShown(Math.round(from + (to - from) * e));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [genKey, mkey, weekIdx, cover.pct]);

  const tapCell = (s, d) => {
    if (!isAdmin) return;
    // Режимы «Факт часов» и «Кто вместо?» удалены: обе операции живут в листе,
    // который открывается тапом по клетке, — включать их отдельно больше нечем.
    // Режим обмена: две тапнутые клетки меняются содержимым. Самая частая
    // просьба смены — «поменяйся со мной» — решается двумя касаниями.
    if (swap) {
      if (!swapSel) { setSwapSel({ id: s.id, d }); vibrate("light"); return; }
      if (swapSel.id === s.id && swapSel.d === d) { setSwapSel(null); return; }
      const a = swapSel, b = { id: s.id, d };
      const va = plan[a.id]?.[a.d] || "", vb = plan[b.id]?.[b.d] || "";
      snapUndo();
      setPlan(p => {
        // Последовательно, через промежуточный объект: так обмен корректен
        // и когда обе клетки принадлежат одному сотруднику.
        const nx = { ...p };
        const ra = { ...(nx[a.id] || {}) }; ra[a.d] = vb; nx[a.id] = ra;
        const rb = { ...(nx[b.id] || {}) }; rb[b.d] = va; nx[b.id] = rb;
        return nx;
      });
      setLocks(l => {
        if (a.id === b.id) {
          const mine = { ...(l[a.id] || {}) };
          if (vb) mine[a.d] = 1; else delete mine[a.d];
          if (va) mine[b.d] = 1; else delete mine[b.d];
          return { ...l, [a.id]: mine };
        }
        const la = { ...(l[a.id] || {}) }, lb = { ...(l[b.id] || {}) };
        if (vb) la[a.d] = 1; else delete la[a.d];
        if (va) lb[b.d] = 1; else delete lb[b.d];
        return { ...l, [a.id]: la, [b.id]: lb };
      });
      setSwapSel(null); setDirty(true); vibrate("success");
      return;
    }
    // Раньше тап перебирал смены по кругу: чтобы поставить третью смену —
    // три касания, чтобы стереть — четыре, и каждое промежуточное касание
    // закрепляло клетку. Теперь тап открывает палитру, нужное ставится сразу.
    setPick({ id: s.id, d }); vibrate("light");
  };

  // Поставить смену в клетку. Ручная правка теперь тоже попадает в «Отменить»:
  // до этого откатывались только генерация, обмен и очистка, а самых частых
  // действий — обычных тапов — страховка не касалась.
  const setCell = (id, d, k) => {
    snapUndo();
    setPlan(p => ({ ...p, [id]: { ...(p[id] || {}), [d]: k } }));
    // Пустая клетка снимает и замок: иначе случайный тап закреплял бы
    // пустоту навсегда, а генератор обходил бы её стороной. Снять такой
    // замок можно было только сбросом всех закреплений месяца.
    setLocks(l => {
      const mine = { ...(l[id] || {}) };
      if (k) mine[d] = 1; else delete mine[d];
      return { ...l, [id]: mine };
    });
    setDirty(true); vibrate(k ? "success" : "light"); setPick(null);
  };


  // v214 (Доп. 540): смены, оставшиеся в закрытые дни от прошлой расстановки. Считаем и снимаем только будущее и только
  // не закреплённые руками: закреплённая смена в закрытый день — это уборка или инвентаризация, её ставили нарочно.
  // В листе дня снимаются все смены этого дня (withLocked): там руководитель видит, кого снимает.
  const closedLeft = () => {
    let n = 0;
    for (let d = Math.max(1, frozenBefore()); d <= DAYS; d++) if (closedOf(d)) staff.forEach(x => {
      const q = shiftOf(plan[x.id]?.[d]); if (q && !q.extra && !isLocked(x.id, d)) n++;
    });
    return n;
  };
  const clearClosed = (onlyD = 0, withLocked = false) => {
    const fb = frozenBefore(), next = { ...plan }, nl = { ...locks };
    let n = 0;
    staff.forEach(x => {
      const row = { ...(next[x.id] || {}) }; let ch = false;
      for (let d = Math.max(1, fb); d <= DAYS; d++) {
        if ((onlyD && d !== onlyD) || !closedOf(d)) continue;
        const q = shiftOf(row[d]);
        if (!q || q.extra || (isLocked(x.id, d) && !withLocked)) continue;
        delete row[d]; ch = true; n++;
        if (nl[x.id] && nl[x.id][d]) { nl[x.id] = { ...nl[x.id] }; delete nl[x.id][d]; }
      }
      if (ch) next[x.id] = row;
    });
    if (!n) return 0;
    snapUndo(); setPlan(next); setLocks(nl); setDirty(true); setGenKey(k => k + 1);
    return n;
  };

  // v214: тип дня на дату из листа дня. t — 1 | 2 | 3 | "closed" | null (как в правилах); пометка живёт в месяце
  // v216: пишем в «Особые дни» настроек (сохраняются сами), а не в месяц: дату видно в «Часах работы» на год вперёд
  const setDayType = (d, t) => {
    const k = isoD(d), o = markDayType(dayCtx, d, t);
    patch(c => { const ds = { ...(c.dates || {}) }; if (o) ds[k] = o; else delete ds[k]; c.dates = ds; });
    // старая пометка месяца (v214) — убираем, чтобы «как в правилах» вернуло правила, а не её
    if (days[d] && (typeof days[d].closed === "boolean" || days[d].lvl)) {
      setDays(dd => { const x = { ...(dd[d] || {}) }; delete x.closed; delete x.lvl; const nx = { ...dd }; if (Object.keys(x).length) nx[d] = x; else delete nx[d]; return nx; });
      setDirty(true);
    }
    vibrate("light");
  };

  // Доп. 258/262: перенос прошлого месяца — теперь общий, вызывается из «Ещё»
  const copyPrevMonth = () => {
              const fb = frozenBefore();
              const src = prevPlan.plan || {}; let n = 0;
              snapUndo();
              setPlan(pl => {
                const nx = { ...pl };
                staff.forEach(st => {
                  const row = { ...(nx[st.id] || {}) }; const from = src[st.id] || {};
                  for (let d = Math.max(1, fb); d <= DAYS; d++) {
                    if (closedOf(d)) continue;                     // v214: в закрытый день прошлый месяц не переносим
                    const k = from[d] || "";                       // день в день: ритм месяца обычно повторяется
                    if (k && !row[d] && (cfg.shifts || []).some(x => x.k === k)) { row[d] = k; n++; }
                  }
                  nx[st.id] = row;
                });
                return nx;
              });
              setDirty(true); setGenKey(k2 => k2 + 1); vibrate(n ? "success" : "light");
              setMsg(n ? `${plural(n, "Перенесена", "Перенесено", "Перенесено")} ${n} ${plural(n, "смена", "смены", "смен")} из прошлого месяца. Проверь и жми «Заполнить»` : "В прошлом месяце нечего переносить");
              setTimeout(() => setMsg(""), 6000);
            };

  const P = a11y
    ? { text:"#2A1F0E", sub:"#6B5B40", acc:pcolor("#7A5A22"), warn:"#A33A2A",
        danger:"#8B3020", dangerBg:"#A33A2A", dangerFg:"#FBF7EE" }
    : { text:CREAM, sub:MUTED_2, acc:GOLD_SOFT, warn:"#E09090",
        danger:"#E09090", dangerBg:"#C04A4A", dangerFg:"#FBF7EE" };

  // ── Оформление ────────────────────────────────────────────────────
  const card = {
    margin: 14, padding: 14, borderRadius: RADIUS.lg,
    background: T.lessGlass?.bg || (a11y ? "rgba(250,242,222,0.72)" : pcolor("rgba(226,186,116,0.11)")),
    border: T.lessGlass?.border || `1px solid ${a11y ? pcolor("rgba(175,140,65,0.26)") : pcolor("rgba(145,108,40,0.36)")}`,
    borderTop: T.lessGlass?.borderTop || `1px solid ${a11y ? "rgba(255,240,200,0.8)" : pcolor("rgba(210,168,65,0.44)")}`,
    boxShadow: T.lessGlass?.shadow || "inset 0 0 22px rgba(255,248,230,0.07), inset 0 1px 0 rgba(255,255,255,0.10), 0 6px 20px rgba(0,0,0,0.38)",
  };
  const btn = { flex:1, padding:12, border:"none", borderRadius:RADIUS.md, cursor:"pointer",
    fontFamily:serif, fontSize:14, fontWeight:"bold", background:GOLD, color:INK_DEEP };
  const ghost = { ...btn, background:"transparent", border:`1px solid ${GOLD}66`, color:GOLD, fontWeight:"normal" };
  // v46: у новых кнопок в светлой теме — тёмное золото (светлое золото на кремовом не читается)
  const ghostInk = a11y ? { ...ghost, color:pcolor("#7A5A22"), border:pcss("1px solid rgba(122,90,34,0.45)") } : ghost;
  // v73 (Доп. 386): надзаголовок карточки — курсивом в обычном регистре (был моноширинный капс вразрядку)
  const eyebrow = { ...labelStyle(11.5),
    color:P.sub, display:"flex", justifyContent:"space-between", alignItems:"center", gap:8, marginBottom:10 };

  // v46: у сотрудника стрелки месяца — в шапке (месяц написан один раз)
  const goMonth = (dir) => { const m = M + dir; if (m < 0) { setM(11); setY(Y - 1); } else if (m > 11) { setM(0); setY(Y + 1); } else setM(m); };
  const shell = (kids, opts = {}) => (
    <div className="sa-schedwrap"
      onBlurCapture={() => { try { window.scrollTo(0, 0); } catch (_) {} }}
      style={{
      // v69 (Доп. 382): в полноэкранном Telegram слой начинается под его кнопками (--sa-st, lib/tg-screen.js)
      position:"fixed", inset:0, top:"var(--sa-st, 0px)", zIndex:1000, display:"flex", flexDirection:"column",
      // Тот же фон, что у всего приложения (ui/styles.js → app): тёплый
      // градиент с золотым свечением сверху. График рисовал собственный
      // плоский #1A1008, и на переходе с главной подмена была заметна —
      // экран выглядел из другого приложения.
      background: a11y
        ? lsurf("scene", pcss("radial-gradient(130% 80% at 50% -5%, rgba(214,170,80,0.10) 0%, rgba(214,170,80,0) 55%), linear-gradient(160deg, #F2EAD8 0%, #EDE3CE 50%, #E8DEC8 100%)"))   // v246: светлые фоны
        : surf("scene", pcss("radial-gradient(130% 80% at 50% -5%, rgba(214,170,80,0.10) 0%, rgba(214,170,80,0) 55%), linear-gradient(160deg, #14110A 0%, #1C1509 50%, #14110A 100%)")),   // v242: графит, чёрный
      overflowY:"auto", WebkitOverflowScrolling:"touch", overscrollBehavior:"contain",
    }}>
      {(() => { const head = (<>
      <div style={{ display:"flex", alignItems:"center", gap:10, padding: vpS.short ? "14px 18px 4px" : "max(14px, calc(44px - var(--sa-st, 0px))) 18px 4px" }}>
        <button className="sa-btn sa-hit" style={{ background:"transparent", border:"none", color:GOLD,
          fontSize:25, cursor:"pointer", lineHeight:1, padding:"0 6px 4px 0", fontFamily:serif }}
          onClick={onBack} aria-label="Назад" data-lens="back">‹</button>
        <div style={{ flex:1 }}>
          <div style={{ ...labelStyle(11.5), color:P.sub }}>График</div>
          <div style={{ color:P.text, fontSize: opts.arrows ? 18 : 16, fontFamily:serif }}>{MONTHS_N[M]} {Y}</div>
        </div>
        {opts.arrows ? [[-1, "‹", "Предыдущий месяц"], [1, "›", "Следующий месяц"]].map(([dir, t, al]) => (
          <button key={dir} className="sa-btn" data-month-arrow={dir} data-lens="disc" data-lens-chev={dir < 0 ? "l" : "r"} aria-label={al} onClick={() => { goMonth(dir); vibrate("light"); }}
            style={{ width:36, height:36, borderRadius:"50%", flexShrink:0, cursor:"pointer", display:"grid", placeItems:"center", padding:0,
              fontSize:16, color: a11y ? P.acc : GOLD, fontFamily:serif, background: a11y ? "rgba(255,252,244,0.6)" : "rgba(255,250,238,0.03)",   // v263: в светлой — тёмное золото (было бледное, 1,8–2,3:1)
              border:`1px solid ${a11y ? pcolor("rgba(139,106,48,0.45)") : pcolor("rgba(200,169,110,0.45)")}` }}>{t}</button>
        )) : null}
      </div>
      <div style={{ padding:"0 14px" }}><VenueLens a11y={a11y} lens={{ ...lens, pick: (v) => {   // несохранённый график не теряем
        if (dirty) { setMsg("Сначала сохрани график или отмени правки"); setTimeout(() => setMsg(""), 3000); return; } lens.pick(v); } }} style={{ margin:"4px 0 8px" }} /></div>
      {offlineAt ? (
        <div style={{ margin:"0 14px 10px", padding:"8px 12px", borderRadius:12, fontSize:11,
          color:pcolor("#D2A85A"), background:pcolor("rgba(210,168,90,0.09)"), border:pcss("1px solid rgba(210,168,90,0.3)") }}>
          Офлайн-копия от {new Date(offlineAt).toLocaleString("ru-RU", { day:"numeric", month:"short", hour:"2-digit", minute:"2-digit" })}. Свежесть проверь при связи
        </div>
      ) : null}
      </>);
      // v50: в широкой раскладке — колонка по центру (sa-schedcol); в две колонки — сетка sa-two (ui/css.js)
      return vpS.wide
        ? <div className={"sa-schedcol" + (opts.two ? " sa-two" : "")}>{head}<div className="sa-schedbody">{kids}</div></div>
        : <>{head}{kids}</>; })()}
      <div style={{ height:24 }} />
    </div>
  );

  // Доп. 250: пустой график у руководителя — предлагаем мастер сами, но только раз
  if (state === "ok" && cfg && isAdmin && !wiz && !wizTried.current && !(cfg.staff || []).length && !wizDone()) {
    wizTried.current = true;
    setTimeout(() => setWiz({ step: 1, preset: null, need: { waiter: 4, bar: 1, host: 1, manager: 1 }, peak: {}, rows: [{ name: "", pos: "waiter" }] }), 0);
  }

  if (state === "load") return shell(<div data-lens-edge="" style={{ ...card, textAlign:"center", color:P.sub }}>Загружаю график…</div>);
  if (state === "error") return shell(
    <div data-lens-edge="" style={{ ...card }}>
      <div style={{ color:P.warn, marginBottom:6, fontSize:14 }}>{msg}</div>
      <div style={{ fontSize:11, color:P.sub, lineHeight:1.55, marginBottom:12 }}>
        Ресторан в профиле: «{profile?.restaurant || "не задан"}» · месяц {mkey}
      </div>
      {dbg ? (
        <div style={{ fontFamily:mono, fontSize:9, lineHeight:1.5, color:P.sub, wordBreak:"break-all",
          padding:"9px 11px", borderRadius:9, marginBottom:12,
          background: a11y ? pcolor("rgba(120,90,30,0.07)") : "rgba(0,0,0,0.28)",
          border:`1px solid ${a11y ? pcolor("rgba(175,140,65,0.22)") : pcolor("rgba(145,108,40,0.28)")}` }}>{dbg}</div>
      ) : null}
      <button data-lens-btn="soft" style={ghost} className="sa-btn" onClick={load}>Попробовать снова</button>
    </div>
  );

  const monthNav = (
    <div style={{ display:"flex", alignItems:"center", gap:8, margin:"12px 14px 0" }}>
      <button className="sa-btn" data-lens-btn="soft" data-lens-chev="l" aria-label="Предыдущий месяц" style={{ ...ghost, flex:"0 0 auto", width:40, height:40, padding:0, fontSize:16 }}
        onClick={() => { const m = M - 1; if (m < 0) { setM(11); setY(Y - 1); } else setM(m); }}>‹</button>
      <div style={{ flex:1, textAlign:"center" }}>
        <div style={{ fontSize:16, color:P.text }}>{MONTHS_N[M]} {Y}</div>
        <div style={{ ...labelStyle(11.5), color:P.sub }}>{DAYS} {plural(DAYS, "день", "дня", "дней")}</div>
      </div>
      <button className="sa-btn" data-lens-btn="soft" data-lens-chev="r" aria-label="Следующий месяц" style={{ ...ghost, flex:"0 0 auto", width:40, height:40, padding:0, fontSize:16 }}
        onClick={() => { const m = M + 1; if (m > 11) { setM(0); setY(Y + 1); } else setM(m); }}>›</button>
    </div>
  );

  // ── Выгрузка графика картинкой ────────────────────────────────────
  // Рисуем на canvas вручную: внутри Telegram печать в PDF недоступна,
  // а PNG открывается прямо в чате и не требует ни сервера, ни библиотек.

  // Для печати рисуем заведомо монохромно: на чёрно-белом принтере красный
  // и зелёный превращаются в одинаковый серый, поэтому смысл несут
  // не цвета, а начертание и пометки.
  const drawExport = (forPrint = false) => {
    const C = forPrint ? {
      bg:"#FFFFFF", text:"#111111", dim:"#444444", faint:"#8A8A8A",
      grpBg:"#E6E6E6", weBg:"#F2F3F7", line:"#B8B8B8", lineHard:"#6E6E6E",
      bad:"#000000", good:"#444444", hol:"#000000", empty:"#B8B8B8",
    } : {
      bg:"#FBF7EE", text:"#2A1F0E", dim:"#6B5B40", faint:"#8A7A5C",
      grpBg:"#EFE4C8", weBg:"#FBF7EE", line:"#DED3BC", lineHard:"#CDBF9F",
      bad:"#A33A2A", good:"#4A6B4A", hol:"#A33A2A", empty:"#CFC6AD",
    };
    const S = 2;                                     // множитель под ретину
    const NAME = 150, CELL = 34, ROW = 30, HEAD = 96, FOOT = 64;
    const groups = POS.map(p => ({ ...p, list: staff.filter(x => x.pos === p.id) })).filter(g => g.list.length);
    // Экспорт без строки «есть/нужно» в ОБЕИХ версиях: полотно — витрина
    // для команды, аудит недоборов живёт в таблице приложения
    const rows = groups.reduce((a, g) => a + g.list.length + 1, 0);
    const W = NAME + DAYS * CELL;
    const H = HEAD + rows * ROW + FOOT;

    const cv = document.createElement("canvas");
    cv.width = W * S; cv.height = H * S;
    const x = cv.getContext("2d");
    x.scale(S, S);
    x.textBaseline = "middle";

    // фон и шапка
    x.fillStyle = C.bg; x.fillRect(0, 0, W, H);
    x.fillStyle = C.text; x.font = "600 21px Georgia, serif";
    x.fillText("График смен", 16, 30);
    x.fillStyle = C.dim; x.font = "13px Georgia, serif";
    x.fillText(`${profile?.restaurant || ""} · ${MONTHS_N[M]} ${Y} · ${staff.length} ${plural(staff.length, "сотрудник", "сотрудника", "сотрудников")}`, 16, 54);
    // Вордмарк и служебная строка — правым краем: слева им тесно
    // (строка «составлен» упиралась в числа первых дней)
    // v73 (Доп. 386): знак — прописными с засечками, как на логотипе (был моноширинный)
    x.fillStyle = C.faint; x.font = "600 10px Georgia, serif";
    const wm = "S E R V I C E   A C A D E M Y";
    x.fillText(wm, W - 16 - x.measureText(wm).width, 30);
    x.fillStyle = C.dim; x.font = "12px Georgia, serif";
    const made = `составлен ${new Date().toLocaleDateString("ru-RU")} · ген 3`;
    x.fillText(made, W - 16 - x.measureText(made).width, 50);
    // Диагностика конфига из экспорта убрана (Доп. 54): аудит живёт в
    // таблице приложения, полотно — чистая витрина для команды.
    // Золотая линия отделяет шапку от полотна (в печати — серая)
    x.strokeStyle = forPrint ? C.lineHard : pcolor("#C8A96E"); x.lineWidth = 2;
    x.beginPath(); x.moveTo(0, HEAD - 26); x.lineTo(W, HEAD - 26); x.stroke();

    // шапка дней
    let y = HEAD;
    x.font = "11px ui-monospace, Menlo, monospace";
    // v214 (Доп. 540): закрытый день — штриховкой во весь столбец, как в таблице приложения
    const hatch = (cx, y0, h) => { x.save(); x.beginPath(); x.rect(cx, y0, CELL, h); x.clip(); x.strokeStyle = C.line; x.lineWidth = 1;
      for (let k = -h; k < CELL; k += 7) { x.beginPath(); x.moveTo(cx + k, y0 + h); x.lineTo(cx + k + h, y0); x.stroke(); } x.restore(); };
    for (let d = 1; d <= DAYS; d++) {
      const cx = NAME + (d - 1) * CELL, w = dow(d);
      if (w >= 5 || holOf(d)) { x.fillStyle = C.weBg; x.fillRect(cx, y - 24, CELL, 24); }
      if (closedOf(d)) hatch(cx, y - 24, 24);
      x.fillStyle = holOf(d) ? C.hol : C.text;
      if (holOf(d)) x.font = "600 11px ui-monospace, Menlo, monospace";
      x.fillText(String(d), cx + CELL / 2 - (d > 9 ? 7 : 3.5), y - 16);
      x.font = "11px ui-monospace, Menlo, monospace";
      x.fillStyle = C.faint;
      x.fillText(holOf(d) ? "•" + DOWL[w] : DOWL[w], cx + CELL / 2 - (holOf(d) ? 10 : 7), y - 5);
    }

    const line = (yy, c = C.line) => { x.strokeStyle = c; x.lineWidth = 1;
      x.beginPath(); x.moveTo(0, yy + .5); x.lineTo(W, yy + .5); x.stroke(); };
    const kColor = (k) => forPrint ? C.text : (k === "В" ? pcolor("#8A6520") : k === "У" ? "#4A6B4A" : C.text);
    // Чипы под редкими буквами (только чат-версия): «Д» — спокойный текст,
    // остальные буквы глаз выхватывает по цвету, не вглядываясь
    const CHIP = forPrint ? null : {
      "В": { bg: pcolor("rgba(138,101,32,0.16)"), fg: pcolor("#6B4E1A") },
      "У": { bg: "rgba(74,107,74,0.16)",  fg: "#3E5C3E" },
      "К": { bg: "rgba(90,74,110,0.16)",  fg: "#55446B" },
      "О": { bg: "rgba(163,58,42,0.11)",  fg: C.hol },
    };
    const rr = (x0, y0, w, h, r) => { x.beginPath();
      x.moveTo(x0 + r, y0); x.arcTo(x0 + w, y0, x0 + w, y0 + h, r);
      x.arcTo(x0 + w, y0 + h, x0, y0 + h, r); x.arcTo(x0, y0 + h, x0, y0, r);
      x.arcTo(x0, y0, x0 + w, y0, r); x.closePath(); };

    groups.forEach(g => {
      // заголовок должности
      x.fillStyle = C.grpBg; x.fillRect(0, y, W, ROW);
      x.fillStyle = C.text; x.font = "600 11px Georgia, serif";   // v73: заголовок группы — с засечками
      x.fillText(g.t.toUpperCase(), 12, y + ROW / 2);
      line(y); line(y + ROW); y += ROW;

      // люди
      g.list.forEach((s, si) => {
        const h = hoursOf(s);   // с учётом фактов «ушёл раньше»
        // Зебра чётных строк — глазу легче вести длинную строку (не в печати)
        if (!forPrint && si % 2 === 1) { x.fillStyle = "rgba(43,31,14,0.03)"; x.fillRect(0, y + 1, W, ROW - 1); }
        x.fillStyle = C.text; x.font = "13px Georgia, serif";
        x.fillText(s.name.length > 17 ? s.name.slice(0, 16) + "…" : s.name, 12, y + ROW / 2 - 5);
        const en = effNorm(s);
        x.fillStyle = C.faint; x.font = "10px ui-monospace, Menlo, monospace";
        x.fillText(`${h} / ${en} ч${en !== s.norm ? "*" : ""}`, 12, y + ROW / 2 + 8);
        for (let d = 1; d <= DAYS; d++) {
          const cx = NAME + (d - 1) * CELL;
          // +1/-1: заливка не съедает горизонтальные линии (прод-артефакт
          // «линия прерывается» — fillRect ложился ровно на штрих)
          if (dow(d) >= 5 || holOf(d)) { x.fillStyle = C.weBg; x.fillRect(cx, y + 1, CELL, ROW - 1); }
          const k = plan[s.id]?.[d] || "";
          if (closedOf(d) && !k) { hatch(cx, y + 1, ROW - 1); continue; }
          const vac = onVac(s, d), fix = !k && !vac && (s.off || []).includes(dow(d));
          const glyph = k || (vac ? "О" : fix ? "✕" : "·");
          const chip = CHIP && CHIP[glyph];
          if (chip) { x.fillStyle = chip.bg; rr(cx + 5, y + 5, CELL - 10, ROW - 10, 6); x.fill(); }
          x.font = "600 13px ui-monospace, Menlo, monospace";
          x.fillStyle = chip ? chip.fg : k ? kColor(k) : vac ? C.hol : fix ? C.dim : C.empty;
          x.fillText(glyph, cx + CELL / 2 - 5, y + ROW / 2);
        }
        line(y + ROW); y += ROW;
      });

      line(y, C.lineHard);   // жирная граница группы
    });

    // вертикальные линии недель
    x.strokeStyle = C.lineHard;
    for (let d = 1; d <= DAYS; d++) if (dow(d) === 0) {
      const cx = NAME + (d - 1) * CELL;
      x.beginPath(); x.moveTo(cx + .5, HEAD - 26); x.lineTo(cx + .5, y); x.stroke();
    }
    x.beginPath(); x.moveTo(NAME + .5, HEAD - 26); x.lineTo(NAME + .5, y); x.stroke();

    // подвал: расшифровка смен (буквы — в цветах сетки) + диагностика
    const legend = (cfg.shifts || []).map(sh => ({
      mark: sh.k, mc: kColor(sh.k),
      rest: ` — ${sh.name} ${sh.from}:00–${sh.to > 24 ? sh.to - 24 : sh.to}:00${sh.extra ? " (вручную)" : ""}`,
    })).concat([{ mark: "О", mc: C.hol, rest: " — отпуск" }, { mark: "✕", mc: C.dim, rest: " — постоянный выходной" }],
      [...Array(DAYS)].some((_, i) => closedOf(i + 1)) ? [{ mark: "///", mc: C.faint, rest: " — заведение закрыто" }] : []);
    let lx = 12, ly = y + 22;
    legend.forEach(t => {
      x.font = "600 11px ui-monospace, Menlo, monospace";
      const wMark = x.measureText(t.mark).width;
      x.font = "11px Georgia, serif";
      const w = wMark + x.measureText(t.rest).width + 18;
      if (lx + w > W - 12) { lx = 12; ly += 17; }
      const lchip = CHIP && CHIP[t.mark];
      if (lchip) { x.fillStyle = lchip.bg; rr(lx - 4, ly - 8, wMark + 8, 16, 5); x.fill(); }
      x.fillStyle = lchip ? lchip.fg : t.mc; x.font = "600 11px ui-monospace, Menlo, monospace";
      x.fillText(t.mark, lx, ly);
      x.fillStyle = C.dim; x.font = "11px Georgia, serif";
      x.fillText(t.rest, lx + wMark, ly);
      lx += w;
    });
    return cv;
  };

  // Лист A4 в альбомной: содержимое вписывается по центру с полями.
  // Пропорции листа важны, иначе принтер добавит свои поля и всё уедет.
  const toSheet = (src) => {
    const W = 3508, H = 2480, M = 110;               // A4 альбомная при 300 точках на дюйм
    const cv = document.createElement("canvas");
    cv.width = W; cv.height = H;
    const x = cv.getContext("2d");
    x.fillStyle = "#FFFFFF"; x.fillRect(0, 0, W, H);
    const k = Math.min((W - M * 2) / src.width, (H - M * 2) / src.height);
    const w = src.width * k, h = src.height * k;
    x.imageSmoothingQuality = "high";
    x.drawImage(src, (W - w) / 2, (H - h) / 2, w, h);
    return cv;
  };

  const exportImage = async (mode = shotMode) => {
    if (!staff.length) return;
    setShotBusy(true); setShotMode(mode);
    try {
      const base = drawExport(mode === "a4");
      const cv = mode === "a4" ? toSheet(base) : base;
      const blob = await new Promise(res => cv.toBlob(res, "image/png"));
      const name = `График_${MONTHS_N[M]}_${Y}${mode === "a4" ? "_A4" : ""}.png`.replace(/\s/g, "_");
      const url = URL.createObjectURL(blob);
      setShot({ url, blob, name });
      vibrate("success");
    } catch (e) { setMsg("Не удалось собрать картинку"); setTimeout(() => setMsg(""), 2500); }
    setShotBusy(false);
  };

  // «Мои смены» картинкой: сотрудник сохраняет свой месяц себе или семье.
  // Заметки попадают в картинку — чаевые и пометки останутся под рукой.
  const drawMyExport = (me) => {
    const C = { bg:"#FBF7EE", text:"#2A1F0E", dim:"#6B5B40", faint:"#8A7A5C",
      line:"#DED3BC", we:"#F0E8D8", hol:"#A33A2A", acc:pcolor("#7A5A22") };
    const S = 2, W = 430, ROWH = 30, HEAD = 92, FOOT = 34;
    const H = HEAD + DAYS * ROWH + FOOT;
    const cv = document.createElement("canvas");
    cv.width = W * S; cv.height = H * S;
    const x = cv.getContext("2d"); x.scale(S, S); x.textBaseline = "middle";
    x.fillStyle = C.bg; x.fillRect(0, 0, W, H);
    x.fillStyle = C.text; x.font = "600 19px Georgia, serif";
    x.fillText("Мои смены", 16, 28);
    const bd = breakdownOf(me);
    x.fillStyle = C.dim; x.font = "12.5px Georgia, serif";
    x.fillText(`${me.name} · ${MONTHS_N[M]} ${Y}`, 16, 50);
    x.fillText(`${profile?.restaurant || ""} · ${bd.shifts} ${plural(bd.shifts, "смена", "смены", "смен")} · ${bd.hours} из ${effNorm(me)} ч`, 16, 69);
    let y = HEAD;
    for (let d = 1; d <= DAYS; d++) {
      const k = plan[me.id]?.[d], sh = k && shiftOf(k), vac = onVac(me, d), w = dow(d), note = notes[d];
      if (w >= 5 || holOf(d)) { x.fillStyle = C.we; x.fillRect(0, y, W, ROWH); }
      x.font = "11px ui-monospace, Menlo, monospace";
      x.fillStyle = holOf(d) ? C.hol : C.dim;
      x.fillText(`${String(d).padStart(2, " ")} ${DOWL[w]}`, 16, y + ROWH / 2);
      const main = sh ? `${sh.name} · ${sh.from}:00–${sh.to > 24 ? sh.to - 24 : sh.to}:00`
        : vac ? "Отпуск" : closedOf(d) ? "Заведение закрыто" : "";
      x.font = sh ? "13px Georgia, serif" : "italic 12px Georgia, serif";
      x.fillStyle = sh ? C.text : vac ? C.hol : C.faint;
      x.fillText(main || "—", 74, y + ROWH / 2 - (note ? 6 : 0));
      if (note) {
        x.font = "italic 10px Georgia, serif"; x.fillStyle = C.acc;
        const t = note.replace(/\s+/g, " ");
        x.fillText("✎ " + (t.length > 44 ? t.slice(0, 43) + "…" : t), 74, y + ROWH / 2 + 8);
      }
      if (sh) {
        x.font = "11px ui-monospace, Menlo, monospace"; x.fillStyle = C.acc;
        x.fillText(len(sh) + " ч", W - 42, y + ROWH / 2);
      }
      x.strokeStyle = C.line; x.lineWidth = 1;
      x.beginPath(); x.moveTo(0, y + ROWH + .5); x.lineTo(W, y + ROWH + .5); x.stroke();
      y += ROWH;
    }
    x.fillStyle = C.faint; x.font = "10.5px Georgia, serif";
    x.fillText(`составлено ${new Date().toLocaleDateString("ru-RU")}`, 16, y + 20);
    return cv;
  };
  // Карточка недели 9:16 (мост «экспорт → в карман»): ближайшие 7 дней
  // одним стильным вертикальным изображением — на обои или в избранное
  const drawWeekCard = (me) => {
    const t = new Date();
    const start = (t.getFullYear() === Y && t.getMonth() === M) ? t.getDate() : 1;
    const days = []; for (let d = start; d <= Math.min(DAYS, start + 6); d++) days.push(d);
    const W = 1080, H = 1920, cv = document.createElement("canvas");
    cv.width = W; cv.height = H; const x = cv.getContext("2d");
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#1A1008"); g.addColorStop(1, "#2A1F0E");
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.textBaseline = "middle";
    x.fillStyle = pcolor("#C8A96E"); x.font = "600 26px Georgia, serif"; x.textAlign = "center";   // v73: знак с засечками
    x.fillText("S E R V I C E   A C A D E M Y", W / 2, 92);
    x.fillStyle = "#EFE4C8"; x.font = "54px Georgia, serif";
    x.fillText(me.name, W / 2, 172);
    const dn = WEEKDAY_SHORT;
    const p1 = days[0], p2 = days[days.length - 1];
    x.fillStyle = "#8A7A5C"; x.font = "italic 30px Georgia, serif";   // v73: подпись курсивом
    x.fillText(p1 + "–" + p2 + " " + MONTHS_R[M].toLowerCase() + " · моя неделя", W / 2, 232);
    x.strokeStyle = pcolor("rgba(200,169,110,0.4)"); x.lineWidth = 2;
    x.beginPath(); x.moveTo(140, 278); x.lineTo(W - 140, 278); x.stroke();
    const rowH = 188, top = 330; let wh = 0;
    days.forEach((d, i) => {
      const yc = top + i * rowH + rowH / 2;
      const k = plan[me.id]?.[d]; const sh = shiftOf(k);
      const vac = onVac(me, d);
      const wd = new Date(Y, M, d).getDay();
      const rr2 = (xx, yy, w2, h2, r2) => { x.beginPath(); x.moveTo(xx + r2, yy); x.arcTo(xx + w2, yy, xx + w2, yy + h2, r2);
        x.arcTo(xx + w2, yy + h2, xx, yy + h2, r2); x.arcTo(xx, yy + h2, xx, yy, r2); x.arcTo(xx, yy, xx + w2, yy, r2); x.closePath(); };
      // «морозный лёд» и на холсте: стекло + латунная рамка + блик кромки
      const ry = yc - rowH / 2 + 12, rh = rowH - 24;
      x.fillStyle = "rgba(255,250,238,0.045)";
      rr2(80, ry, W - 160, rh, 26); x.fill();
      x.strokeStyle = pcolor("rgba(145,108,40,0.35)"); x.lineWidth = 2;
      rr2(80, ry, W - 160, rh, 26); x.stroke();
      x.strokeStyle = "rgba(255,255,255,0.10)"; x.lineWidth = 2;
      x.beginPath(); x.moveTo(108, ry + 2); x.lineTo(W - 108, ry + 2); x.stroke();
      x.textAlign = "left";
      x.fillStyle = [0, 6].includes(wd) ? pcolor("#D2A85A") : "#8A7A5C";
      x.font = "600 28px ui-monospace, Menlo, monospace";
      x.fillText(dn[wd], 130, yc - 30);
      x.fillStyle = "#EFE4C8"; x.font = "64px Georgia, serif";
      x.fillText(String(d), 130, yc + 24);
      if (sh) {
        wh += dayHoursOf(me, d);
        const ci = (cfg.shifts || []).findIndex(q => q.k === k);
        const cc = SHIFT_COLORS[(ci < 0 ? 0 : ci) % SHIFT_COLORS.length];
        x.fillStyle = cc.bg; rr2(300, yc - 42, 84, 84, 20); x.fill();
        x.strokeStyle = cc.bd; x.lineWidth = 2.4; rr2(300, yc - 42, 84, 84, 20); x.stroke();
        x.fillStyle = cc.fg; x.font = "600 44px ui-monospace, Menlo, monospace"; x.textAlign = "center";
        x.fillText(k, 342, yc + 2);
        x.textAlign = "left"; x.fillStyle = "#EFE4C8"; x.font = "42px Georgia, serif";
        x.fillText(sh.name, 428, yc - 18);
        x.fillStyle = pcolor("#9C8760"); x.font = "30px ui-monospace, Menlo, monospace";
        x.fillText(sh.from + ":00–" + (sh.to === 24 ? "24" : sh.to) + ":00 · " + dayHoursOf(me, d) + " ч", 428, yc + 30);
      } else if (vac) {
        x.fillStyle = "#D98A80"; x.font = "42px Georgia, serif";
        x.fillText("Отпуск", 300, yc);
      } else {
        x.fillStyle = "#8A7A5C"; x.font = "italic 40px Georgia, serif";
        x.fillText("Отдыхай", 300, yc);   // v73: без ✦
      }
    });
    x.textAlign = "center"; x.fillStyle = pcolor("#C8A96E"); x.font = "italic 34px Georgia, serif";
    x.fillText("часов за неделю: " + wh, W / 2, top + days.length * rowH + 64);
    x.fillStyle = "#6B5B40"; x.font = "italic 24px Georgia, serif";
    x.fillText("составлено в Service Academy", W / 2, H - 64);
    return cv;
  };
  // Карточка «Сегодня» для чата: состав смены по позициям одной картинкой
  // Куда поставить кружок «нужен». Раньше все дырки валились в первую группу
  // по времени — если бармена не хватает в вечер, кружок всё равно стоял
  // в 11:00 и показывал неправду. Теперь недобор разносится по сменам так же,
  // как его считает генератор: сначала по разбивке (сколько людей какой смены
  // ждали в этот день), остаток — на основную смену.
  const holesByHour = (d) => {
    const out = {};
    const autoSh = (cfg?.shifts || []).filter(z => !z.extra && (!z.of || z.k === mainShiftOn(d)));
    if (!autoSh.length) return out;
    // v227: в день со своими часами остаток — в основную смену этого дня («День с 16»), а не в 11:00
    const baseSh = autoSh.find(z => z.k === mainShiftOn(d)) || (cfg?.dayShift && autoSh.find(z => z.k === cfg.dayShift)) || autoSh[0];
    const splitOf = (pos) => {
      const sp = (cfg?.split || {})[pos];
      if (!sp) return null;
      const byLvl = Object.keys(sp).some(k => /^[0-9]+$/.test(k));
      return byLvl ? (sp[String(lvlOf(d))] || null) : sp;
    };
    const put = (sh, title) => { (out[sh.from] = out[sh.from] || []).push(title); };
    POS.forEach(({ id: pos, t: pt }) => {
      const nd = (needOf(d) || {})[pos] || 0; if (!nd) return;
      const onPos = staff.filter(q => {
        const sh = q.pos === pos && shiftOf(plan[q.id]?.[d]); return sh && !sh.extra;
      });
      let miss = nd - onPos.length; if (miss <= 0) return;
      // v227: в день со своими часами основная буква и неподходящие по часам — в основную смену дня, как в генераторе
      const map = {}, ownH = dateHoursOf(d);
      Object.entries(splitOf(pos) || {}).forEach(([k, n]) => {
        const q = shiftOf(k), to = ownH && (k === cfg?.dayShift || !q || !shiftFits(ownH, q)) ? mainShiftOn(d) : k;
        map[to] = (map[to] || 0) + (n || 0);
      });
      autoSh.forEach(z => {
        if (miss <= 0) return;
        const want = map[z.k] || 0; if (!want) return;
        const have = onPos.filter(q => plan[q.id][d] === z.k).length;
        for (let i = have; i < want && miss > 0; i++) { put(z, pt); miss--; }
      });
      while (miss-- > 0) put(baseSh, pt);       // остаток — в основную смену
    });
    return out;
  };

  const drawTodayCard = (print = false, dd = 0) => {
    // Два вида одной карточки. Тёмный — для чата, совпадает с приложением.
    // Печатный — светлый: на бумаге тёмная заливка съедает тонер и делает
    // подписи нечитаемыми, а такую картинку вешают на стену, а не смотрят
    // с экрана. Отсюда же крупнее шрифты и три подписи под кружком.
    const C = print
      ? { bg1:"#FFFDF7", bg2:"#F5EFE2", head:pcolor("#8A6520"), title:"#2A1F0E", sub:"#6B5B40",
          name:"#2A1F0E", ring:pcolor("rgba(138,106,32,.55)"), ringLead:pcolor("#A8801E"),
          fill:pcolor("rgba(214,178,102,.18)"), fillLead:pcolor("rgba(214,178,102,.42)"),
          warn:"#A33A2A", warnSoft:"#B4685E", line:pcolor("rgba(138,106,32,.3)"), chipBg:"#FFFDF7" }
      : { bg1:"#1A1008", bg2:"#2A1F0E", head:pcolor("#C8A96E"), title:"#EFE4C8", sub:"#8A7A5C",
          name:"#EFE4C8", ring:pcolor("rgba(145,108,40,.5)"), ringLead:pcolor("#D6B266"),
          fill:"rgba(255,250,238,.05)", fillLead:pcolor("rgba(214,178,102,.22)"),
          warn:"#D96A5E", warnSoft:"#B5726F", line:pcolor("rgba(145,108,40,.28)"), chipBg:"#2A1F0E" };
    // Печать «кто на смене». Был список: должность, под ней строки со значком
    // смены, именем и часами. Стало то же, что в приложении, — лица, сгруппи-
    // рованные по времени прихода. Под кружком полная фамилия и часы в две
    // строки: в чате картинку читают, а не узнают по инициалам, и тапнуть по
    // ней нельзя — вся нужная подпись должна быть нарисована.
    // v49: dd — день из листа дня у руководителя; без него — сегодня, как раньше
    const t = new Date(); const td = dd || t.getDate();
    const W = 1080, cv = document.createElement("canvas");
    const COLS = 4, CW = 250, AV = 112;            // колонки, ширина ячейки, диаметр кружка
    const GX = (W - COLS * CW) / 2;

    // Группы по часу начала — порядок по времени, а не по алфавиту смен
    const byHour = {};
    staff.forEach(q => {
      const k = plan[q.id]?.[td], sh = k && shiftOf(k);
      if (!sh) return;
      // Должность кладём здесь же: без неё под именем рисовалось
      // String(undefined) → «undefined». В приложении она бралась из обхода
      // по POS, а в печати обход идёт по часам, и поле забыли перенести.
      (byHour[sh.from] = byHour[sh.from] || []).push({ who: q, sh, k, pos: posName(q.pos) });
    });
    const gaps = holesByHour(td);
    Object.keys(gaps).forEach(h => { if (!byHour[h]) byHour[h] = []; });
    const hours = Object.keys(byHour).map(Number).sort((a, b) => a - b);
    const holes = Object.values(gaps).flat();

    // Высоту считаем заранее: сколько рядов выйдет в каждой группе
    const ROW = 232, HEAD = 112;
    // Колонок столько, сколько людей в группе, но не больше четырёх: смена
    // из двух человек занимала половину ряда и выглядела обрезанной.
    const colsFor = (n) => Math.max(1, Math.min(COLS, n));
    const cntOf = (h) => byHour[h].length + (gaps[h] || []).length;
    let body = 0;
    hours.forEach(h => { body += HEAD + Math.ceil(cntOf(h) / colsFor(cntOf(h))) * ROW; });
    const H = Math.max(900, 300 + body + 90);
    cv.width = W; cv.height = H; const x = cv.getContext("2d");

    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, C.bg1); g.addColorStop(1, C.bg2);
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.textBaseline = "middle"; x.textAlign = "center";
    x.fillStyle = C.head; x.font = "600 24px Georgia, serif";   // v73: знак с засечками
    x.fillText("S E R V I C E   A C A D E M Y", W / 2, 76);
    x.fillStyle = C.title; x.font = "54px Georgia, serif";
    x.fillText((dd && !(dd === t.getDate() && M === t.getMonth() && Y === t.getFullYear())
      ? DOWF[dow(td)][0].toUpperCase() + DOWF[dow(td)].slice(1) : "Сегодня") + " · " + td + " " + MONTHS_R[M].toLowerCase(), W / 2, 148);
    x.fillStyle = C.sub; x.font = "28px Georgia, serif";
    x.fillText(profile?.restaurant || "", W / 2, 196);

    let y = 268;
    const note = days[td] && days[td].note;
    if (note) { x.fillStyle = C.head; x.font = "italic 28px Georgia, serif";
      x.fillText("✎ " + note, W / 2, y); y += 52; }
    const dm = String(td).padStart(2, "0") + "." + String(M + 1).padStart(2, "0");
    const bd = staff.filter(q => (q.bday || "") === dm);
    if (bd.length) { x.fillStyle = C.head; x.font = "28px Georgia, serif";
      x.fillText("День рождения: " + bd.map(q => q.name).join(", "), W / 2, y); y += 52; }   // v73: без ✦

    const circle = (cx, cy, r) => { x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); };
    const fit = (str, px, max) => {            // ужать подпись под ширину ячейки
      x.font = px + "px Georgia, serif";
      let out = String(str || "");
      while (out.length > 3 && x.measureText(out).width > max) out = out.slice(0, -1);
      return out.length < String(str || "").length ? out.slice(0, -1) + "…" : out;
    };

    hours.forEach((h) => {
      const list = byHour[h].slice();
      const cells0 = list.length + (gaps[h] || []).length;
      const cols = colsFor(cells0), gx = (W - cols * CW) / 2;
      const cc = (list[0] && colorOf(list[0].k)) || { fg: C.head, bd: C.ring };
      x.textAlign = "left";
      x.fillStyle = print ? C.head : cc.fg; x.font = "600 26px ui-monospace, Menlo, monospace";
      x.fillText("С " + h + ":00", GX + 10, y);
      x.textAlign = "right";
      x.fillStyle = C.sub; x.font = "23px ui-monospace, Menlo, monospace";
      x.fillText(list.length + " чел", W - GX - 10, y);
      x.strokeStyle = C.line; x.lineWidth = 1;
      x.beginPath(); x.moveTo(GX + 10, y + 26); x.lineTo(W - GX - 10, y + 26); x.stroke();
      y += HEAD;

      const cells = list.map(o => ({ kind: "who", ...o }));
      (gaps[h] || []).forEach(pt => cells.push({ kind: "gap", pos: pt }));
      cells.forEach((c, i) => {
        const col = i % cols, row = Math.floor(i / cols);
        const cx = gx + col * CW + CW / 2, cy = y + row * ROW;
        if (c.kind === "gap") {
          x.setLineDash([9, 7]); x.strokeStyle = C.warn; x.lineWidth = 2;
          circle(cx, cy, AV / 2); x.stroke(); x.setLineDash([]);
          x.textAlign = "center"; x.fillStyle = C.warn; x.font = "48px Georgia, serif";
          x.fillText("+", cx, cy + 2);
          x.font = "28px Georgia, serif";
          x.fillText("нужен", cx, cy + AV / 2 + 38);
          x.fillStyle = C.warnSoft; x.font = "24px Georgia, serif";
          x.fillText(String(c.pos).toLowerCase(), cx, cy + AV / 2 + 74);
          return;
        }
        const lead = leadOn(td) === c.who.name;
        const kc = colorOf(c.k) || cc;
        circle(cx, cy, AV / 2);
        x.fillStyle = lead ? C.fillLead : C.fill; x.fill();
        x.strokeStyle = lead ? C.ringLead : C.ring; x.lineWidth = lead ? 3 : 2; x.stroke();
        if (lead) { circle(cx, cy, AV / 2 + 7); x.strokeStyle = C.ringLead; x.globalAlpha = .35; x.lineWidth = 3; x.stroke(); x.globalAlpha = 1; }
        x.textAlign = "center"; x.fillStyle = C.name; x.font = "40px Georgia, serif";
        x.fillText(initialsOf(c.who.name), cx, cy + 2);
        // Значок смены в углу кружка
        const bx = cx + AV / 2 - 12, by = cy + AV / 2 - 10;
        x.fillStyle = C.chipBg; x.fillRect(bx - 17, by - 17, 34, 34);
        x.strokeStyle = kc.bd; x.lineWidth = 2; x.strokeRect(bx - 17, by - 17, 34, 34);
        x.fillStyle = print ? C.head : kc.fg; x.font = "600 21px ui-monospace, Menlo, monospace";
        x.fillText(c.k, bx, by + 1);
        // Полная фамилия и часы — в чате читают, а не узнают по инициалам
        // Три подписи вместо двух: фамилия, должность, часы. Узнать человека по
        // двум буквам в кружке нельзя — читают именно подписи.
        x.fillStyle = C.name; x.font = "28px Georgia, serif";
        x.fillText(fit(c.who.name.split(" ")[0], 28, CW - 20), cx, cy + AV / 2 + 38);
        x.fillStyle = C.sub; x.font = "23px Georgia, serif";
        x.fillText(fit(String(c.pos).toLowerCase(), 23, CW - 20), cx, cy + AV / 2 + 72);
        x.fillStyle = lead ? C.head : C.sub;
        // v73: «старший» — подпись курсивом; время — цифры, моноширинным, как было
        x.font = lead ? "italic 600 23px Georgia, serif" : "22px ui-monospace, Menlo, monospace";
        x.fillText(lead ? "старший" : (c.sh.from + "–" + (c.sh.to > 24 ? c.sh.to - 24 : c.sh.to) + ":00"), cx, cy + AV / 2 + 104);
      });
      y += Math.ceil(cells.length / cols) * ROW;
    });

    if (holes.length) {
      x.textAlign = "center"; x.fillStyle = C.warn; x.font = "30px Georgia, serif";
      x.fillText("Не хватает: " + Array.from(new Set(holes)).join(", ").toLowerCase(), W / 2, H - 56);
    }
    return cv;
  };

  // Перерисовать ОТКРЫТУЮ картинку в другом формате. Раньше кнопки
  // «Для чата / Лист A4» всегда звали exportImage — то есть таблицу месяца.
  // Открыв карточку смены и нажав «Лист A4», человек получал вместо неё
  // месячный график: подмена без предупреждения.
  const redrawShot = (mode) => {
    if (shot && shot.kind === "today") { setShotMode(mode); exportToday(mode, shot.day || 0); return; }
    exportImage(mode);
  };

  const exportToday = async (mode = shotMode, dd = 0) => {
    setShotBusy(true); setShotMode(mode);
    try {
      const cv = drawTodayCard(mode === "a4", dd);
      const blob = await new Promise(res => cv.toBlob(res, "image/png"));
      setShot({ url: URL.createObjectURL(blob), blob, kind: "today", day: dd,
        name: dd ? `Смена_${dd}_${MONTHS_R[M]}${mode === "a4" ? "_печать" : ""}.png` : mode === "a4" ? "Смена_печать.png" : "Сегодня_в_смене.png" });
      vibrate("success");
    } catch (e) { setMsg("Не собралась карточка"); setTimeout(() => setMsg(""), 2500); }
    setShotBusy(false);
  };
  const exportWeek = async (me) => {
    setShotBusy(true);
    try {
      const cv = drawWeekCard(me);
      const blob = await new Promise(res => cv.toBlob(res, "image/png"));
      setShot({ url: URL.createObjectURL(blob), blob, name: ("Моя_неделя_" + MONTHS_N[M] + ".png").replace(/\s/g, "_") });
      vibrate("success");
    } catch (e) { setMsg("Не удалось собрать карточку"); setTimeout(() => setMsg(""), 2500); }
    setShotBusy(false);
  };
  const exportMy = async (me) => {
    setShotBusy(true);
    try {
      const cv = drawMyExport(me);
      const blob = await new Promise(res => cv.toBlob(res, "image/png"));
      const name = `Мои_смены_${MONTHS_N[M]}_${Y}.png`.replace(/\s/g, "_");
      setShot({ url: URL.createObjectURL(blob), blob, name });
      vibrate("success");
    } catch (e) { setMsg("Не удалось собрать картинку"); setTimeout(() => setMsg(""), 2500); }
    setShotBusy(false);
  };

  const shareShot = async () => {
    if (!shot) return;
    try {
      const file = new File([shot.blob], shot.name, { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: `График · ${MONTHS_N[M]} ${Y}` });
        return;
      }
    } catch (e) {}
    // Запасной путь: обычное скачивание
    const a = document.createElement("a");
    a.href = shot.url; a.download = shot.name; a.click();
  };

  // ── Редактор настроек ─────────────────────────────────────────────
  // Компоненты полей вынесены на уровень модуля: объявленные внутри,
  // они пересоздавались на каждый рендер, React размонтировал поле,
  // и клавиатура закрывалась на первом же нажатии.
  const inp = INP(a11y, P);

  // ── Доп. 250: мастер первого входа ───────────────────────────────────────
  if (wiz && cfg) {
    const W = wiz; const set = (o) => setWiz({ ...W, ...o });
    const mainPos = [{ id: "waiter", t: "Официанты" }, { id: "bar", t: "Бар" }, { id: "host", t: "Хостес" }, { id: "manager", t: "Менеджеры" }];
    const nextBtn = (label, on, dis) => <button className="sa-btn" disabled={dis} onClick={on} style={{ ...T.doneBtn, width:"100%", marginTop:16, background:P.acc, opacity: dis ? 0.5 : 1 }}>{label}</button>;
    const step = W.step;
    const finish = () => {
      const pr = W.preset;
      patch(c => {
        if (pr) { c.hours = pr.hours.map(x => [...x]); c.shifts = pr.shifts.map(x => ({ ...x })); c.dayShift = pr.dayShift;
          c.rules = { ...c.rules, closedDows: [...(pr.closed || [])] };   // v214
          const keys = pr.shifts.filter(x => !x.extra).map(x => x.k);
          c.split = Object.fromEntries(Object.entries(c.split || {}).map(([pos, m]) => [pos, Object.fromEntries(Object.entries(m || {}).filter(([k]) => keys.includes(k)))]).filter(([, m]) => Object.keys(m).length));
          if (c.evening && !keys.includes(c.evening.shift)) c.evening = { ...c.evening, shift: keys[keys.length - 1] };
        }
        // потребность: обычный день → уровни 1–2, пик → уровень 3
        c.need = { 1: {}, 2: {}, 3: {} };
        mainPos.forEach(({ id }) => { const n = Number(W.need[id] || 0), np = Number(W.peak[id] || n); if (n) { c.need[1][id] = n; c.need[2][id] = n; } if (np) c.need[3][id] = np; });
        // люди
        let nid = Math.max(0, ...(c.staff || []).map(x => +x.id || 0));
        (W.rows || []).filter(r => String(r.name).trim()).forEach(r => { c.staff.push({ id: ++nid, name: String(r.name).trim(), pos: r.pos, norm: monthNorm(40) }); });
      });
      markWizDone(); setWiz(null); setTab("plan");
      setMsg("Настроено. Жми «Заполнить», и я расставлю смены"); setTimeout(() => setMsg(""), 7000); vibrate("success");
    };
    return shell(
      <div data-lens-edge="" style={{ ...card }}>
        <div style={{ display:"flex", gap:4, marginBottom:12 }}>{[1,2,3,4].map(i => <span key={i} style={{ flex:1, height:3, borderRadius:3, background: i <= step ? P.acc : `${P.acc}33` }} />)}</div>
        <div style={{ ...labelStyle(11.5), color:P.acc }}>Шаг {step} из 4</div>
        {step === 1 && <>
          <div style={{ fontFamily:"Georgia, serif", fontSize:21, color:P.text, margin:"6px 0 4px" }}>На что похоже заведение?</div>
          <div style={{ fontSize:12.5, color:P.sub, lineHeight:1.55, marginBottom:12 }}>Выставлю часы работы и смены. Потом их можно поправить.</div>
          {VENUE_PRESETS.map(pr => (
            <div key={pr.id} className="sa-card" onClick={() => set({ preset: pr })} {...onActivate(() => set({ preset: pr }))}
              style={{ padding:"11px 13px", marginBottom:8, borderRadius:14, cursor:"pointer", border:`1px solid ${W.preset?.id === pr.id ? P.acc : P.acc + "33"}`, background: W.preset?.id === pr.id ? pcolor("rgba(214,178,102,0.10)") : "transparent" }}>
              <div style={{ fontFamily:"Georgia, serif", fontSize:14, color:P.text }}>{pr.t}</div>
              <div style={{ fontSize:12.5, color:P.sub, marginTop:2 }}>{pr.s}</div>
            </div>
          ))}
          {nextBtn("Дальше ›", () => set({ step: 2 }), !W.preset)}
        </>}
        {step === 2 && <>
          <div style={{ fontFamily:"Georgia, serif", fontSize:21, color:P.text, margin:"6px 0 4px" }}>Сколько человек в обычный день?</div>
          <div style={{ fontSize:12.5, color:P.sub, lineHeight:1.55, marginBottom:12 }}>Сколько должно быть в смене одновременно. Ноль, если такой позиции нет.</div>
          {mainPos.map(({ id, t }) => (
            <div key={id} style={{ display:"flex", alignItems:"center", gap:10, marginBottom:8 }}>
              <span style={{ flex:1, fontSize:14, color:P.text }}>{t}</span>
              <Num inp={inp} v={Number(W.need[id] || 0)} min={0} max={20} set={v => set({ need: { ...W.need, [id]: v } })} />
            </div>
          ))}
          {nextBtn("Дальше ›", () => set({ step: 3, peak: { ...W.need, ...W.peak } }))}
        </>}
        {step === 3 && <>
          <div style={{ fontFamily:"Georgia, serif", fontSize:21, color:P.text, margin:"6px 0 4px" }}>А в пятницу и субботу?</div>
          <div style={{ fontSize:12.5, color:P.sub, lineHeight:1.55, marginBottom:12 }}>В пиковые дни обычно нужно больше. Если так же, оставь как есть.</div>
          {mainPos.map(({ id, t }) => (
            <div key={id} style={{ display:"flex", alignItems:"center", gap:10, marginBottom:8 }}>
              <span style={{ flex:1, fontSize:14, color:P.text }}>{t}</span>
              <Num inp={inp} v={Number(W.peak[id] ?? W.need[id] ?? 0)} min={0} max={20} set={v => set({ peak: { ...W.peak, [id]: v } })} />
            </div>
          ))}
          {nextBtn("Дальше ›", () => set({ step: 4 }))}
        </>}
        {step === 4 && <>
          <div style={{ fontFamily:"Georgia, serif", fontSize:21, color:P.text, margin:"6px 0 4px" }}>Кто работает?</div>
          <div style={{ fontSize:12.5, color:P.sub, lineHeight:1.55, marginBottom:12 }}>Имя и позиция. Часы, отпуска и пожелания добавишь потом в «Сотрудниках».</div>
          {(W.rows || []).map((r, k) => (
            <div key={k} style={{ display:"flex", gap:6, marginBottom:6 }}>
              <input style={{ ...inp, flex:1 }} placeholder="Имя" value={r.name} onChange={e => set({ rows: W.rows.map((x, i) => i === k ? { ...x, name: e.target.value } : x) })} />
              <select style={{ ...inp, width:118 }} value={r.pos} onChange={e => set({ rows: W.rows.map((x, i) => i === k ? { ...x, pos: e.target.value } : x) })}>
                {POS.map(pp => <option key={pp.id} value={pp.id}>{pp.t}</option>)}
              </select>
              <span onClick={() => set({ rows: W.rows.filter((_, i) => i !== k) })} style={{ color:P.warn, cursor:"pointer", padding:"0 4px", fontSize:16 }}>✕</span>
            </div>
          ))}
          <button className="sa-btn" data-lens-btn="soft" style={{ ...ghost, marginTop:6, padding:"9px 12px", fontSize:12.5 }} onClick={() => set({ rows: [...(W.rows || []), { name:"", pos:"waiter" }] })}>+ ещё человек</button>
          {nextBtn("Готово", finish, !(W.rows || []).some(r => String(r.name).trim()))}
        </>}
        <div onClick={() => { markWizDone(); setWiz(null); }} {...onActivate(() => { markWizDone(); setWiz(null); })}
          style={{ textAlign:"center", fontSize:12.5, color:P.sub, marginTop:12, cursor:"pointer" }}>Настрою вручную</div>
      </div>
    );
  }

  const rowStyle = ROW(a11y);
  const hintStyle = { fontSize:11, color:P.sub, marginTop:8, fontStyle:"italic", lineHeight:1.5 };

  const setupView = () => {
    // Сводки для свёрнутых секций: закрытая секция отвечает «что настроено»,
    // открытая — «что это значит». Обзор всех настроек без единого тапа.
    // v214 (Доп. 540): выходные дни заведения — в «Часах работы»; их часы в сводку не идут
    const closedW = (cfg.rules.closedDows || []).filter(w => w >= 0 && w <= 6).sort((a, b) => a - b);
    const openHrs = cfg.hours.filter((h, i) => !closedW.includes(i));
    // v216 (Доп. 542): «Особые дни» с начала этого месяца: прошедшие месяцы планировать уже незачем
    const fromIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
    const dList = datesList(cfg.dates, fromIso);
    const sum1 = (openHrs.length ? `с ${Math.min(...openHrs.map(h => h[0]))}:00 до ${Math.max(...openHrs.map(h => h[1]))}:00` : "закрыто всю неделю")
      + (closedW.length ? ` · выходной: ${closedW.map(w => DOWL[w]).join(", ")}` : "")
      + (dList.length ? ` · особых дней: ${dList.length}` : "");
    const hh = h => `${h > 24 ? h - 24 : h}:00`;
    const isoLabel = iso => { const [y, m, dd] = iso.split("-").map(Number);
      return `${dd} ${MONTHS_R[m - 1]}${y !== now.getFullYear() ? " " + y : ""}, ${DOWL[isoDow(iso)]}`; };
    const lvlName = l => { const v = l === 2 && levels === 2 ? 3 : l; return ({ 1: "обычный", 2: "высокий", 3: "пик" })[v] || ""; };
    const dateText = x => {
      if (x.closed === true) return ["закрыто", x.note].filter(Boolean).join(" · ");
      const n = x.need && typeof x.need === "object" ? Object.values(x.need).reduce((a, v) => a + (Number(v) || 0), 0) : null;
      return [x.closed === false ? "открыты" : "", Array.isArray(x.hours) ? `с ${hh(x.hours[0])} до ${hh(x.hours[1])}` : "",
        x.shift && shiftOf(x.shift) ? `смена «${String(shiftOf(x.shift).name).trim()}»` : "",   // v227
        x.lvl ? lvlName(x.lvl) : "", n !== null ? `${n} чел.` : "", x.note].filter(Boolean).join(" · ") || "как обычно";
    };
    const de = dateEdit, setDE = o => setDateEdit(v => ({ ...v, ...o }));
    const dePos = de ? POS.filter(({ id }) => staff.some(x => x.pos === id) || (Number(de.need?.[id]) || 0) > 0) : [];
    const deOk = !!(de && /^\d{4}-\d{2}-\d{2}$/.test(de.iso) && (de.closed || !de.own || de.o !== de.c));
    const saveDate = () => {
      if (!deOk) return;
      const o = {};
      if (de.closed) o.closed = true;
      else {
        if (closedByRule(cfg.rules, isoDow(de.iso))) o.closed = false;      // выходной по неделе, а в эту дату работаем
        if (de.own) o.hours = [de.o, de.c];
        if (de.own && de.shift) o.shift = de.shift;                          // v227: своя смена этой даты
        if (de.lvl) o.lvl = de.lvl;
        // своё число — по должностям, что видны в форме (есть люди или нужен кто-то); остальным и так никого не нужно
        if (de.needOn) o.need = Object.fromEntries(dePos.map(({ id }) => [id, Math.max(0, Math.min(20, Number(de.need?.[id]) || 0))]));
      }
      const note = String(de.note || "").trim().slice(0, 40); if (note) o.note = note;
      if (!Object.keys(o).length && !de.orig) { setDateEdit(null); setMsg("В эту дату и так работаем как обычно: сохранять нечего"); setTimeout(() => setMsg(""), 4000); return; }
      patch(c => { const ds = { ...(c.dates || {}) }; if (de.orig && de.orig !== de.iso) delete ds[de.orig];
        if (Object.keys(o).length) ds[de.iso] = o; else delete ds[de.iso]; c.dates = ds;
        // v227 (Доп. 553): смена особого дня («День с 16») — сразу в настройки: её видят таблица, бот и генератор
        if (o.hours && !o.closed) withDayShifts(c, [{ hours: o.hours, weekHours: c.hours?.[isoDow(de.iso)], pick: o.shift || "" }])
          .added.forEach(sh => { if (!c.shifts.some(q => q.k === sh.k)) c.shifts.push({ ...sh }); });
      });
      setDateEdit(null); vibrate("success");
    };
    const delDate = iso => {
      patch(c => { const ds = { ...(c.dates || {}) }; delete ds[iso]; c.dates = ds; });
      if (dateEdit && dateEdit.orig === iso) setDateEdit(null);
      vibrate("light"); setMsg(`Убрали ${isoLabel(iso)} из «Особых дней»`); setTimeout(() => setMsg(""), 4000);
    };

    const leftClosed = closedLeft();
    const sum2 = `${cfg.shifts.map(x => x.k).join(" ")} · авто: ${cfg.shifts.filter(x => !x.extra).length}`;
    const byDow = cfg.rules.needMode === "dows" && cfg.needDow && typeof cfg.needDow === "object";   // v216
    const nHour = Object.values(cfg.hourNeed || {}).reduce((a, arr) => a + (Array.isArray(arr) ? arr.length : 0), 0);   // v219
    const sum3 = (byDow ? "по дням недели: " + DOWL.map((dl, wi) => Object.values(cfg.needDow).reduce((a, arr) => a + (Number((arr || [])[wi]) || 0), 0)).join(" ") + " чел."
      : LVLS.map(([l]) => Object.values(cfg.need[l] || {}).reduce((a, v) => a + (v || 0), 0)).join(" / ") + " чел.") + (nHour ? ` · часы пик: ${nHour}` : "");
    const sum4 = `пик: ${cfg.rules.peakDows.map(w => DOWL[w]).join(",") || "—"} · до ${cfg.rules.maxRow} подряд · отдых ${cfg.rules.minRest} ч`
      + (staffAll.some(x => x.newbie) && ruleOn(cfg.rules, "newbieAlone") ? " · новичок не один" : "");
    const nVac = staff.filter(vacOn).length;
    const sum5 = `${staff.length} чел.` + (nVac ? ` · в отпуске: ${nVac}` : "");
    return (
    <div data-lens-edge="" style={card}>
      <div style={eyebrow}><span>Настройки графика</span><span style={{ color:P.acc }}>{staff.length} чел.</span></div>

      {/* Паспорт заведения: контекст до того, как открыл хоть одну секцию */}
      <div data-lens-edge="" style={{ ...card, marginBottom:10, padding:"12px 14px" }}>
        <div style={{ fontFamily:serif, fontSize:14, color:P.text, marginBottom:6 }}>
          {profile?.restaurant || "Заведение"}
        </div>
        <div style={{ display:"flex", alignItems:"center", gap:8, flexWrap:"wrap", fontSize:11, color:P.sub }}>
          <span style={{ display:"inline-flex", alignItems:"center", gap:4 }}><IcoUsers size={12} color={P.sub} /> {staff.length} {staff.length % 10 === 1 && staff.length % 100 !== 11 ? "сотрудник" : [2,3,4].includes(staff.length % 10) && ![12,13,14].includes(staff.length % 100) ? "сотрудника" : "сотрудников"}</span>
          <span style={{ display:"inline-flex", alignItems:"center", gap:4 }}>
            {(cfg.shifts || []).map((sh2, i2) => {
              const c2 = SHIFT_COLORS[i2 % SHIFT_COLORS.length];
              return <span key={sh2.k} style={{ width:15, height:15, borderRadius:3, display:"grid", placeItems:"center",
                fontSize:9, color: a11y ? c2.fgL : c2.fg, background: a11y ? c2.bgL : c2.bg,
                border:`1px solid ${a11y ? c2.bdL : c2.bd}` }}>{sh2.k}</span>;
            })}
          </span>
          {(() => {
            // Только показанные уровни: при двух «высокий» держится равным
            // обычному и в диапазон «в день» ничего нового не добавляет
            const sums = LVLS.map(([l]) => POS.reduce((a, pp) => a + ((cfg.need?.[l] || {})[pp.id] || 0), 0)).filter(Boolean);
            if (!sums.length) return null;
            const lo = Math.min(...sums), hi = Math.max(...sums);
            return <span>в день: {lo === hi ? lo : `${lo}–${hi}`} чел</span>;
          })()}
        </div>
      </div>
      {/* Доп. 248: «Настроить за один тап» — типовые заведения. Часы, смены,
          потребность и правила выставляются разом; дальше — только люди. */}
      {(() => {
        const PRESETS = VENUE_PRESETS;
        const apply = (pr) => {
          if (!window.confirm(`Настроить как «${pr.t}»? Часы, смены и правила заменятся. Расставленные смены и люди останутся.`)) return;
          patch(c => {
            c.hours = pr.hours.map(x => [...x]); c.shifts = pr.shifts.map(x => ({ ...x })); c.dayShift = pr.dayShift;
            c.rules = { ...c.rules, closedDows: [...(pr.closed || [])] };   // v214: выходные дни типового заведения
            const keys = pr.shifts.filter(x => !x.extra).map(x => x.k);
            // потребность и разбивка — под новые смены, лишние ключи убираем
            c.split = Object.fromEntries(Object.entries(c.split || {}).map(([pos, m]) => [pos, Object.fromEntries(Object.entries(m || {}).filter(([k]) => keys.includes(k)))]).filter(([, m]) => Object.keys(m).length));
            if (c.evening && !keys.includes(c.evening.shift)) c.evening = { ...c.evening, shift: keys[keys.length - 1] };
          });
          setMsg(`Настроено как «${pr.t}». Проверь «Сколько людей нужно» и жми «Заполнить»`); setTimeout(() => setMsg(""), 6000); vibrate("success");
        };
        return (
          <Sec no={<IcoBulb size={13} />} title="Настроить за один тап" hint="типовые заведения: часы, смены и правила разом" P={P} open={openSec===9} onToggle={() => setOpenSec(openSec===9?0:9)}>
            <div style={{ fontSize:12.5, color:P.sub, lineHeight:1.55, marginBottom:10 }}>Выбери, на что похоже заведение, и часы работы, смены и правила выставятся сами. Останется вписать людей в разделе «Сотрудники» и нажать «Заполнить».</div>
            <button className="sa-btn" onClick={() => setWiz({ step: 1, preset: null, need: { waiter: 4, bar: 1, host: 1, manager: 1 }, peak: {}, rows: [{ name: "", pos: "waiter" }] })}
              data-lens-btn="soft" style={{ ...ghost, width:"100%", padding:"10px 12px", fontSize:12.5, marginBottom:12 }}>Мастер настройки: четыре вопроса</button>
            {PRESETS.map(pr => (
              <div key={pr.id} className="sa-card" onClick={() => apply(pr)} {...onActivate(() => apply(pr))}
                style={{ display:"flex", alignItems:"center", gap:10, padding:"11px 13px", marginBottom:8, borderRadius:14, border:`1px solid ${P.acc}44`, cursor:"pointer" }}>
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ fontFamily:"Georgia, serif", fontSize:14, color:P.text }}>{pr.t}</div>
                  <div style={{ fontSize:12.5, color:P.sub, marginTop:2 }}>{pr.s}</div>
                </div>
                <span style={{ color:P.acc, fontSize:16 }}>›</span>
              </div>
            ))}
          </Sec>
        );
      })()}
      {/* Доп. 260: хватит ли людей — заранее, а не после «Заполнить» */}
      {(() => {
        const rows = POS.map(({ id: pos, t }) => {
          let need = 0; for (let d = 1; d <= DAYS; d++) need += needOf(d)[pos] || 0;
          if (!need) return null;
          const list = staff.filter(x => x.pos === pos);
          let cap = 0;
          list.forEach(x => {
            let avail = 0; for (let d = 1; d <= DAYS; d++) if (!onVac(x, d) && !isDayOff(x, d) && !closedOf(d)) avail++;   // v214: в закрытый день не выйти никому
            let c = Math.min(avail, Math.round(DAYS * (7 - (cfg.rules?.minOff || 0)) / 7));
            if ((cfg.posRules?.[pos]?.pattern) === "2x2") c = Math.min(c, Math.ceil(DAYS / 2));
            cap += c;
          });
          return { pos, t, need, cap, n: list.length };
        }).filter(Boolean);
        if (!rows.length) return null;
        const bad = rows.filter(r => r.cap < r.need);
        return (
          <Sec no={<IcoBulb size={13} />} title="Хватит ли людей" hint={bad.length ? `${bad.length} позиц. в дефиците` : "штата хватает"} P={P} open={openSec===8} onToggle={() => setOpenSec(openSec===8?0:8)}>
            <div style={{ fontSize:12.5, color:P.sub, lineHeight:1.55, marginBottom:10 }}>Считаю по-честному: отпуска, постоянные выходные, недельная норма отдыха и цикл 2/2. Оценка верхняя, в жизни выйдет чуть меньше.</div>
            {rows.map(r => {
              const lack = r.need - r.cap;
              return (
                <div key={r.pos} style={{ display:"flex", alignItems:"baseline", gap:8, padding:"7px 0", borderBottom:`1px solid ${GOLD}22` }}>
                  <span style={{ flex:1, fontSize:14, color:P.text }}>{r.t}<span style={{ color:P.sub, fontSize:11 }}> · {r.n} чел</span></span>
                  <span style={{ fontFamily:mono, fontSize:12.5, color: lack > 0 ? P.warn : (a11y ? "#4A6B4A" : "#7FA05A") }}>{r.cap} из {r.need} {pluralGen(r.need, "смены", "смен")}</span>
                </div>);
            })}
            {bad.length ? (
              <div style={{ marginTop:10, fontSize:12.5, color:P.warn, lineHeight:1.6 }}>
                {bad.map(r => { const perShift = Math.max(1, Math.round((r.need - r.cap) / DAYS * 10) / 10);
                  return <div key={r.pos}>{r.t}: не хватит примерно {r.need - r.cap} {pluralGen(r.need - r.cap, "смены", "смен")} за месяц, это {perShift} человека в день. Либо ещё {Math.max(1, Math.ceil((r.need - r.cap) / Math.max(1, Math.round(DAYS * (7 - (cfg.rules?.minOff || 0)) / 7))))} чел в штат, либо меньше людей в смене.</div>; })}
              </div>
            ) : <div style={{ marginTop:10, fontSize:12.5, color: a11y ? "#4A6B4A" : "#7FA05A" }}>Штата достаточно под текущую потребность ✓</div>}
          </Sec>
        );
      })()}
      {/* Две карточки выше — быстрые помощники, ниже — шесть шагов по порядку.
          Без этой подписи список выглядел так, будто нумерация начинается с третьего пункта. */}
      <div style={{ ...labelStyle(11.5),
        color:P.sub, margin:"16px 4px 6px" }}>Шесть шагов настройки</div>
      <Sec no={1} title="Часы работы" hint={openSec===1 ? "Когда открываемся и закрываемся в каждый день недели" : sum1} P={P} open={openSec===1} onToggle={() => setOpenSec(openSec===1?0:1)}>
        {DOWL.map((dl, i) => closedW.includes(i) ? (
          <div key={i} data-hours-closed={i} style={rowStyle}>
            <span style={{ flex:"0 0 40px", fontSize:12.5, color:P.sub }}>{dl}</span>
            <span style={{ flex:1, fontSize:12.5, color:P.sub, fontStyle:"italic" }}>закрыто весь день</span>
          </div>
        ) : (
          <div key={i} style={rowStyle}>
            <span style={{ flex:"0 0 40px", fontSize:12.5, color:P.sub }}>{dl}</span>
            <Num inp={inp} v={cfg.hours[i][0]} min={0} max={23} set={v => patch(c => { c.hours[i][0] = v; })} />
            <span style={{ color:P.sub }}>—</span>
            <Num inp={inp} v={cfg.hours[i][1]} min={1} max={30} set={v => patch(c => { c.hours[i][1] = v; })} />
            <span style={{ fontSize:11, color:P.sub }}>
              {(cfg.hours[i][1] < cfg.hours[i][0] ? cfg.hours[i][1] + 24 : cfg.hours[i][1]) - cfg.hours[i][0]} ч
              {cfg.hours[i][1] > 24 ? " (до утра)" : ""}
            </span>
          </div>
        ))}
        {/* v214 (Доп. 540): выходные дни заведения. Раньше закрыть день было нечем: потребность действовала каждый
            день, и в закрытый понедельник «Проверка» требовала полную смену, а генератор ставил туда людей. */}
        <div style={{ ...labelStyle(11.5), color:P.sub, margin:"12px 0 6px" }}>Выходные дни заведения</div>
        <div data-closed-dows="" style={{ display:"flex", gap:4 }}>
          {DOWL.map((dl, wi) => (
            <Pill a11y={a11y} P={P} key={wi} on={closedW.includes(wi)} attrs={{ "data-closed-dow": wi }} style={{ flex:1, padding:"6px 0" }}
              onClick={() => patch(c => {
                const cur = (c.rules.closedDows || []).filter(x => x !== wi);
                c.rules.closedDows = closedW.includes(wi) ? cur : [...cur, wi].sort((a, b) => a - b);
              })}>{dl}</Pill>
          ))}
        </div>
        {leftClosed ? (
          <div data-closed-left={leftClosed} style={{ display:"flex", alignItems:"center", gap:10, marginTop:10, fontSize:12.5, color:P.warn, lineHeight:1.45 }}>
            <span style={{ flex:1, minWidth:0 }}>В закрытые дни остались смены: {leftClosed}. Генератор их больше не ставит.</span>
            <button className="sa-btn" data-closed-clear="" data-lens-btn="soft" style={{ ...ghost, flexShrink:0, padding:"8px 12px", fontSize:12.5 }}
              onClick={() => { const n = clearClosed(); vibrate(n ? "success" : "light");
                setMsg(n ? `Сняли ${n} ${plural(n, "смену", "смены", "смен")} в закрытые дни. Не забудь «Сохранить»` : "Снимать нечего"); setTimeout(() => setMsg(""), 5000); }}>Снять</button>
          </div>
        ) : null}
        {/* v216 (Доп. 542): «Особые дни». Владелец: «ресторан не работает только 31 декабря и 1-го января. А 2-го не
            с 11, а с 16 ти работает». На любую дату года: закрыто, свои часы, свой тип дня и своё число людей. */}
        <div style={{ ...labelStyle(11.5), color:P.sub, margin:"14px 0 6px" }}>Особые дни</div>
        <div data-dates-list="">
          {dList.length ? dList.map(x => (
            <div key={x.iso} data-date-row={x.iso} style={rowStyle}>
              <span role="button" tabIndex={0} style={{ flex:1, minWidth:0, fontSize:12.5, lineHeight:1.4, color: x.closed === true ? P.sub : P.text, cursor:"pointer" }}
                onClick={() => openDate(x.iso)} {...onActivate(() => openDate(x.iso))}>
                <b style={{ color:P.text }}>{isoLabel(x.iso)}</b> · <span data-date-text="">{dateText(x)}</span>
              </span>
              <button className="sa-btn" title="Убрать дату" data-date-del={x.iso} onClick={() => delDate(x.iso)}
                style={{ flex:"0 0 30px", width:30, height:30, minWidth:30, boxSizing:"border-box", background:"transparent",
                  border:`1px solid ${P.danger}55`, color:P.danger, borderRadius:9, fontSize:12, cursor:"pointer", padding:0,
                  display:"grid", placeItems:"center" }}>✕</button>
            </div>
          )) : <div style={{ fontSize:12, color:P.sub, fontStyle:"italic", padding:"2px 0 4px" }}>Пока ни одной даты</div>}
        </div>
        {de ? (
          <div data-date-form="" style={{ marginTop:8, padding:"10px 11px", borderRadius:12,
            border:`1px solid ${a11y ? pcolor("rgba(150,112,40,0.35)") : pcolor("rgba(145,108,40,0.4)")}` }}>
            <Field label="Дата" P={P}>
              <input type="date" data-date-iso="" data-lens-field="" value={de.iso} min={fromIso} onChange={e => {
                const iso = e.target.value, wh = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? (cfg.hours[isoDow(iso)] || [12, 24]) : null;
                setDE({ iso, ...(wh && !de.own ? { o: wh[0], c: wh[1] } : null) }); }}
                style={{ ...inp, width:"100%" }} />
            </Field>
            <div role="radiogroup" aria-label="Работаем ли" style={{ display:"flex", gap:4, marginTop:10 }}>
              <Pill a11y={a11y} P={P} on={de.closed} attrs={{ "data-date-closed": "1", role:"radio", "aria-checked": de.closed }}
                style={{ flex:1, padding:"7px 0", fontSize:12 }} onClick={() => setDE({ closed: true })}>Закрыто</Pill>
              <Pill a11y={a11y} P={P} on={!de.closed} attrs={{ "data-date-closed": "0", role:"radio", "aria-checked": !de.closed }}
                style={{ flex:1, padding:"7px 0", fontSize:12 }} onClick={() => setDE({ closed: false })}>Работаем</Pill>
            </div>
            {!de.closed ? <>
              <div style={{ ...rowStyle, marginTop:8 }}>
                <Pill a11y={a11y} P={P} on={de.own} attrs={{ "data-date-own": "", "aria-pressed": !!de.own }} style={{ padding:"6px 10px", fontSize:12, whiteSpace:"nowrap", flexShrink:0 }}
                  onClick={() => setDE({ own: !de.own })}>Свои часы</Pill>
                {de.own ? <>
                  <Num inp={inp} w={48} v={de.o} min={0} max={23} set={v => setDE({ o: v })} />
                  <span style={{ color:P.sub }}>до</span>
                  <Num inp={inp} w={48} v={de.c} min={1} max={30} set={v => setDE({ c: v })} />
                </> : <span style={{ fontSize:11.5, color:P.sub }}>{/^\d{4}-\d{2}-\d{2}$/.test(de.iso)
                  ? `как обычно: с ${hh(de.o)} до ${hh(de.c)}` : "как обычно по дню недели"}</span>}
              </div>
              {/* v227 (Доп. 553): какая смена в этот день основная. Владелец: «с 16 он почему-то ставит гастроужин».
                  Сама — основная смена под часы даты («День с 16»), либо любая другая, что подходит по часам. */}
              {de.own && de.o !== de.c ? (() => {
                const hrs = [de.o, de.c], wh = /^\d{4}-\d{2}-\d{2}$/.test(de.iso) ? cfg.hours[isoDow(de.iso)] : null;
                const m = dayMainShift(cfg, hrs, wh, "") || {};
                const autoSh = m.k ? shiftOf(m.k) : m.want || null;
                const lab = sh => { const nm = String(sh.name || sh.k).trim(), to = sh.to > 24 ? sh.to - 24 : sh.to;
                  return nm.endsWith(" с " + sh.from) ? `${nm} до ${to}` : `${nm} ${sh.from}–${to}`; };   // «День с 16 до 24», «Вечер 17–24»
                const others = (cfg.shifts || []).filter(s => !s.extra && shiftFits(hrs, s) && (!autoSh || s.k !== autoSh.k) && (!s.of || (s.from === de.o)));
                if (!autoSh && !others.length) return null;
                return (<>
                  <div style={{ ...labelStyle(11), color:P.sub, margin:"8px 0 4px" }}>Смена в этот день</div>
                  <div data-date-shift="" role="radiogroup" aria-label="Смена в этот день" style={{ display:"flex", flexWrap:"wrap", gap:4 }}>
                    {autoSh ? <Pill a11y={a11y} P={P} on={!de.shift || de.shift === autoSh.k} attrs={{ "data-date-shift-pick": "", role:"radio", "aria-checked": !de.shift }}
                      style={{ flex:"1 0 auto", padding:"6px 8px", fontSize:11.5, whiteSpace:"nowrap" }} onClick={() => setDE({ shift: "" })}>{lab(autoSh)}</Pill> : null}
                    {others.map(s => (
                      <Pill key={s.k} a11y={a11y} P={P} on={de.shift === s.k} attrs={{ "data-date-shift-pick": s.k, role:"radio", "aria-checked": de.shift === s.k }}
                        style={{ flex:"1 0 auto", padding:"6px 8px", fontSize:11.5, whiteSpace:"nowrap" }} onClick={() => setDE({ shift: s.k })}>{lab(s)}</Pill>))}
                  </div>
                  {m.want && !de.shift ? <div data-date-shift-new="" style={{ fontSize:11, color:P.sub, marginTop:4, lineHeight:1.45 }}>
                    Такой смены ещё нет: добавим её в «Смены» сами, когда сохранишь дату. Генератор поставит её только в такие дни</div> : null}
                </>);
              })() : null}
              <div style={{ ...labelStyle(11), color:P.sub, margin:"8px 0 4px" }}>Тип дня</div>
              <div role="radiogroup" aria-label="Тип дня" style={{ display:"flex", flexWrap:"wrap", gap:4 }}>
                {[[0, "как обычно"], ...LVLS].map(([l, nm]) => (
                  <Pill key={l} a11y={a11y} P={P} on={(de.lvl || 0) === l} attrs={{ "data-date-lvl": l, role:"radio", "aria-checked": (de.lvl || 0) === l }}
                    style={{ flex:"1 0 auto", padding:"6px 8px", fontSize:11.5, whiteSpace:"nowrap" }} onClick={() => setDE({ lvl: l })}>{upFirst(nm)}</Pill>
                ))}
              </div>
              <div style={{ ...rowStyle, marginTop:8 }}>
                <Pill a11y={a11y} P={P} on={de.needOn} attrs={{ "data-date-need-on": "", "aria-pressed": !!de.needOn }} style={{ padding:"6px 10px", fontSize:12 }}
                  onClick={() => setDE(de.needOn ? { needOn: false } : { needOn: true,
                    need: /^\d{4}-\d{2}-\d{2}$/.test(de.iso) ? { ...needDefault(de.iso, de.lvl), ...(de.need || {}) } : { ...(de.need || {}) } })}>Своё число людей</Pill>
                {!de.needOn ? <span style={{ fontSize:11.5, color:P.sub }}>как в разделе 3</span> : null}
              </div>
              {de.needOn ? dePos.map(({ id, t }) => (
                <div key={id} data-date-need={id} style={rowStyle}>
                  <span style={{ flex:1, fontSize:12.5, color:P.sub }}>{t}</span>
                  <Num inp={inp} w={52} v={Number(de.need?.[id]) || 0} min={0} max={20} set={v => setDE({ need: { ...(de.need || {}), [id]: v } })} />
                </div>
              )) : null}
            </> : null}
            <div style={{ marginTop:8 }}>
              <Text inp={inp} v={de.note} maxLength={40} placeholder="подпись: банкет" style={{ width:"100%" }}
                set={v => setDE({ note: v })} />
            </div>
            <div style={{ display:"flex", gap:8, marginTop:10 }}>
              <button className="sa-btn" data-date-save="" disabled={!deOk} style={{ ...btn, flex:"2 1 0", padding:"10px 12px", fontSize:13, opacity: deOk ? 1 : .5 }}
                onClick={saveDate}>{de.orig ? "Сохранить дату" : "Добавить дату"}</button>
              <button className="sa-btn" data-date-cancel="" data-lens-btn="soft" style={{ ...ghost, flex:"1 1 0", padding:"10px 12px", fontSize:13 }}
                onClick={() => setDateEdit(null)}>Отмена</button>
            </div>
            {de.own && de.o === de.c ? <div style={{ fontSize:11.5, color:P.warn, marginTop:6 }}>Часы открытия и закрытия совпали</div> : null}
          </div>
        ) : (
          <button className="sa-btn" data-date-add="" data-lens-btn="soft" style={{ ...ghost, marginTop:8, padding:"8px 12px", fontSize:12.5 }}
            onClick={() => openDate("")}>+ добавить дату</button>
        )}
        <div style={hintStyle}>Работу после полуночи пишем как 25 или 26: это час и два ночи. В выходной заведения генератор никого не ставит, а «Проверка» не ищет там дыр. В «Особые дни» ставят даты на год вперёд: санитарный день, 31 декабря, банкет в выходной, работу с 16. В свои часы генератор ставит только смены, что начинаются не раньше чем за час до открытия. Тип дня на дату меняется и в таблице: тап по числу.</div>
      </Sec>

      <Sec no={2} title="Смены" hint={openSec===2 ? "Во сколько люди приходят и уходят" : sum2} P={P} open={openSec===2} onToggle={() => setOpenSec(openSec===2?0:2)}>
        {cfg.shifts.map((sh, i) => (
          <div key={i} style={{ ...rowStyle, flexWrap:"wrap" }}>
            <Text inp={inp} v={sh.k} maxLength={2} style={{ width:44, textAlign:"center" }}
              set={val => patch(c => { c.shifts[i].k = val.toUpperCase().slice(0,2); })} />
            <Text inp={inp} v={sh.name} style={{ flex:1 }}
              set={val => patch(c => { c.shifts[i].name = val; })} />
            <Num inp={inp} v={sh.from} min={0} max={23} set={v => patch(c => { c.shifts[i].from = v; })} />
            <Num inp={inp} v={sh.to} min={1} max={30} set={v => patch(c => { c.shifts[i].to = v; })} />
            <span style={{ fontSize:11, color:P.acc }}>{len(sh)} ч</span>
            <Pill a11y={a11y} P={P} on={!!sh.extra} onClick={() => patch(c => { c.shifts[i].extra = sh.extra ? 0 : 1; })}>
              {sh.extra ? "вручную" : "авто"}
            </Pill>
            <button className="sa-btn" title="Удалить смену" onClick={() => patch(c => { c.shifts.splice(i, 1); })}
              style={{ flex:"0 0 32px", width:32, height:32, minWidth:32, boxSizing:"border-box",
                background:"transparent", border:`1px solid ${P.danger}66`, color:P.danger,
                borderRadius:9, fontSize:12.5, cursor:"pointer", fontFamily:serif, lineHeight:1,
                padding:0, display:"grid", placeItems:"center" }}>✕</button>
            {/* v227 (Доп. 553): смену особого дня график добавил сам — подпись, откуда она и когда её ставят */}
            {sh.of ? <div data-shift-of={sh.k} style={{ flex:"1 0 100%", fontSize:11, color:P.sub, lineHeight:1.45 }}>
              Смена особого дня: её ставим только в даты со своими часами, где «{(shiftOf(sh.of) || {}).name || sh.of}» не подходит
              {(() => { const ds = dList.filter(x => !x.closed && (x.shift === sh.k || (Array.isArray(x.hours) && x.hours[0] === sh.from))).map(x => isoLabel(x.iso));
                return ds.length ? ` · ${ds.slice(0, 3).join(", ")}${ds.length > 3 ? " и ещё " + (ds.length - 3) : ""}` : ""; })()}
            </div> : null}
          </div>
        ))}
        <button className="sa-btn" data-lens-btn="soft" style={{ ...ghost, marginTop:10, padding:"8px 12px", fontSize:12.5 }}
          onClick={() => patch(c => { c.shifts.push({ k:"С" + (c.shifts.length+1), name:"Новая смена", from:12, to:20 }); })}>
          + добавить смену
        </button>
        <div style={hintStyle}>Порядок важен: первого человека на позицию ставим в первую смену. Режим «вручную» — смена, которую автозаполнение не расставляет: так помечают кейтеринг.</div>
      </Sec>

      <Sec no={3} title="Сколько людей нужно" hint={openSec===3 ? (byDow ? "Своё число на каждый день недели" : "Разное количество в будни, выходные и праздники") : sum3} P={P} open={openSec===3} onToggle={() => setOpenSec(openSec===3?0:3)}>
        {/* v216 (Доп. 542): по типу дня (обычный, высокий, пиковый) или по дням недели — пятница и суббота разные */}
        <div data-need-mode="" role="radiogroup" aria-label="Как считать людей" style={{ display:"flex", gap:4, marginBottom:10 }}>
          {[["levels", "По типу дня"], ["dows", "По дням недели"]].map(([k, t]) => (
            <Pill key={k} a11y={a11y} P={P} on={(cfg.rules.needMode || "levels") === k} attrs={{ "data-need-mode-pick": k, role:"radio", "aria-checked": (cfg.rules.needMode || "levels") === k }}
              style={{ flex:1, padding:"7px 0", fontSize:12 }} onClick={() => patch(c => {
                c.rules.needMode = k;
                if (k === "dows" && !(c.needDow && typeof c.needDow === "object")) c.needDow = needDowFrom(dayCtx, c, POS.map(x => x.id));
              })}>{t}</Pill>))}
        </div>
        {byDow ? (<>
          <div style={{ fontSize:11, color:P.sub, lineHeight:1.55, padding:"0 0 8px" }}>
            Сколько человек нужно в смене в каждый день недели. Тип дня (пик) по-прежнему решает, кому достаются пятницы и как
            делить вечера. Праздник и день с пометкой «пик» просят людей как самый загруженный день недели. Своё число на дату
            (банкет) ставится в «Особых днях», раздел 1.
          </div>
          {POS.filter(({ id }) => staff.some(x => x.pos === id) || (cfg.needDow?.[id] || []).some(n => n > 0)).map(({ id, t }) => (
            <div key={id} data-need-dow={id} style={{ ...rowStyle, flexDirection:"column", alignItems:"stretch", gap:4 }}>
              <span style={{ fontSize:12.5, color:P.sub }}>{t}</span>
              <div style={{ display:"flex", gap:3 }}>
                {DOWL.map((dl, wi) => (
                  <div key={wi} style={{ flex:"1 1 0", minWidth:0, display:"flex", flexDirection:"column", alignItems:"center", gap:2, opacity: (cfg.rules.closedDows || []).includes(wi) ? .4 : 1 }}>
                    <span style={{ fontSize:10.5, color: wi >= 5 ? P.acc : P.sub }}>{dl}</span>
                    <Num w="100%" inp={inp} v={Number((cfg.needDow?.[id] || [])[wi]) || 0} min={0} max={20}
                      set={v => patch(c => { const arr = [...((c.needDow && c.needDow[id]) || [0, 0, 0, 0, 0, 0, 0])]; arr[wi] = v; c.needDow = { ...(c.needDow || {}), [id]: arr }; })} />
                  </div>))}
              </div>
            </div>
          ))}
        </>) : <>
        <div style={{ display:"flex", gap:8, ...labelStyle(11.5),
          color:P.sub, paddingBottom:4 }}>
          <span style={{ flex:1 }}>Позиция</span>
          {LVLS.map(([, nm]) => <span key={nm} style={{ flex:"0 0 56px", textAlign:"center" }}>{upFirst(nm)}</span>)}
        </div>
        {/* Какие дни относятся к уровню — задаётся в РАЗДЕЛЕ 4, и здесь этого
            было не видно: вводишь число для пика, не зная, что пик не назначен
            вовсе. Тогда колонка мертва — число сохраняется и никогда не
            применяется. Теперь расшифровка и предупреждение стоят на месте. */}
        {(() => {
          const pk = (cfg.rules.peakDows || []).map(w => DOWL[w]);
          const hg = (cfg.rules.highDows || []).map(w => DOWL[w]);
          const hasNum = (lvl) => POS.some(({ id }) => (cfg.need[lvl]?.[id] || 0) > 0);
          const dead = [];
          if (!pk.length && hasNum(3)) dead.push("пиковый");
          if (levels === 3 && !hg.length && hasNum(2)) dead.push("высокий");
          return (
            <div style={{ fontSize:11, color:P.sub, lineHeight:1.55, padding:"0 0 8px" }}>
              пиковый: <b style={{ color: pk.length ? P.acc : P.warn }}>{pk.length ? pk.join(", ") : "не назначен"}</b>
              {levels === 3 ? <>{" · "}высокий: <b style={{ color: hg.length ? P.acc : P.sub }}>{hg.length ? hg.join(", ") : "не назначен"}</b></> : null}
              {" · "}обычный: остальные дни
              {cfg.rules.holidayPeak ? <> · праздники считаются пиком</> : null}
              {dead.length ? (
                <div style={{ color:P.warn, marginTop:4 }}>
                  Колонка «{dead.join("» и «")}» сейчас ни на что не влияет: таких дней в месяце нет.
                  Назначь дни недели в разделе «Правила смен», иначе числа так и останутся без дела.
                </div>
              ) : null}
            </div>
          );
        })()}
        {POS.map(({ id, t }) => (
          <div key={id} style={rowStyle}>
            <span style={{ flex:1, fontSize:12.5, color:P.sub }}>{t}</span>
            {LVLS.map(([lvl]) => (
              <Num key={lvl} inp={inp} v={cfg.need[lvl]?.[id] || 0} min={0} max={9}
                set={v => patch(c => {
                  if (!c.need[lvl]) c.need[lvl] = {};
                  c.need[lvl][id] = v;
                  // При двух уровнях «высокий» не показан — держим его равным
                  // обычному, чтобы вручную помеченный день вёл себя предсказуемо
                  if (levels === 2 && lvl === 1) { if (!c.need[2]) c.need[2] = {}; c.need[2][id] = v; }
                })} />
            ))}
          </div>
        ))}
        </>}
        {/* v219 (Доп. 545): «Часы пик» — сколько людей должности нужно в часы, когда зал полный. Какие смены ставить,
            приложение считает само (lib/schedule-hours.js), и людей добавит, если иначе в эти часы не хватит. */}
        <div style={{ ...labelStyle(11.5), color:P.sub, margin:"16px 0 4px" }}>Часы пик</div>
        <div style={{ fontSize:11, color:P.sub, lineHeight:1.5, paddingBottom:6 }}>
          Сколько людей нужно в часы, когда зал полный: обед, вечер. Приложение само решит, кого поставить в какую смену,
          и добавит людей, если иначе в эти часы не хватит.
        </div>
        <div data-hour-list="">
          {POS.map(({ id: pos, t }) => (cfg.hourNeed?.[pos] || []).map((r, i) => {
            const firstD = (() => { const ws = Array.isArray(r.dows) && r.dows.length ? r.dows : [0, 1, 2, 3, 4, 5, 6];
              for (let d = 1; d <= DAYS; d++) if (ws.includes(dow(d)) && lvlOf(d)) return d; return 0; })();
            const hp = firstD ? hourPlanOfD(firstD)[pos] : null;
            const put = (fn) => patch(c => { const arr = [...(c.hourNeed?.[pos] || [])]; arr[i] = fn({ ...arr[i] }); c.hourNeed = { ...(c.hourNeed || {}), [pos]: arr }; });
            return (
              <div key={pos + ":" + i} data-hour-row={pos + ":" + i} style={{ ...rowStyle, flexWrap:"wrap", gap:6 }}>
                <select value={pos} style={{ ...inp, flex:"1 1 0", minWidth:0, fontSize:14 }} onFocus={focusScroll} data-hour-pos=""
                  onChange={e => { const to = e.target.value; patch(c => {
                    const from = [...(c.hourNeed?.[pos] || [])], [row] = from.splice(i, 1);
                    const hn = { ...(c.hourNeed || {}), [pos]: from, [to]: [...(c.hourNeed?.[to] || []), row] };
                    if (!from.length) delete hn[pos];
                    c.hourNeed = hn; }); }}>
                  {POS.filter(x => x.id === pos || staff.some(q => q.pos === x.id)).map(x => <option key={x.id} value={x.id}>{x.t}</option>)}
                </select>
                <button className="sa-btn" title="Убрать час пик" data-hour-del={pos + ":" + i}
                  onClick={() => patch(c => { const arr = [...(c.hourNeed?.[pos] || [])]; arr.splice(i, 1);
                    const hn = { ...(c.hourNeed || {}), [pos]: arr }; if (!arr.length) delete hn[pos]; c.hourNeed = hn; })}
                  style={{ flex:"0 0 30px", width:30, height:30, minWidth:30, boxSizing:"border-box", background:"transparent",
                    border:`1px solid ${P.danger}55`, color:P.danger, borderRadius:9, fontSize:12, cursor:"pointer", padding:0,
                    display:"grid", placeItems:"center" }}>✕</button>
                <div style={{ flex:"1 1 100%", display:"flex", alignItems:"center", gap:6 }}>
                  <span style={{ fontSize:12, color:P.sub }}>с</span>
                  <Num inp={inp} w={46} v={r.from} min={0} max={29} set={v => put(o => ({ ...o, from: v }))} />
                  <span style={{ fontSize:12, color:P.sub }}>до</span>
                  <Num inp={inp} w={46} v={r.to} min={1} max={30} set={v => put(o => ({ ...o, to: v }))} />
                  <span style={{ fontSize:12, color:P.sub }}>нужно</span>
                  <Num inp={inp} w={46} v={r.n} min={1} max={30} set={v => put(o => ({ ...o, n: v }))} />
                </div>
                <div style={{ flex:"1 1 100%", display:"flex", gap:3 }}>
                  {DOWL.map((dl, wi) => { const on = !Array.isArray(r.dows) || !r.dows.length || r.dows.includes(wi);
                    return (<Pill key={wi} a11y={a11y} P={P} on={on} attrs={{ "data-hour-dow": wi }} style={{ flex:1, padding:"5px 0", fontSize:11 }}
                      onClick={() => put(o => { const cur = !Array.isArray(o.dows) || !o.dows.length ? [0, 1, 2, 3, 4, 5, 6] : o.dows;
                        const nx = cur.includes(wi) ? cur.filter(x => x !== wi) : [...cur, wi].sort((a, b) => a - b);
                        return { ...o, dows: nx.length === 7 ? [] : nx.length ? nx : cur }; })}>{dl}</Pill>); })}
                </div>
                {hp ? <div data-hour-preview="" style={{ flex:"1 1 100%", fontSize:11, color: hp.ok ? P.sub : P.warn, lineHeight:1.45 }}>
                  {DOWL[dow(firstD)]}, {firstD} {MONTHS_R[M]}: {t.toLowerCase()} {Object.entries(hp.by).map(([k, n]) => `${(shiftOf(k) || {}).name || k} ${n}`).join(", ")}
                  {" "}· всего {hp.total} {plural(hp.total, "человек", "человека", "человек")}
                  {hp.ok ? "" : ". Часть часов пик не попадает ни в одну смену"}</div> : null}
              </div>
            );
          }))}
        </div>
        <button className="sa-btn" data-hour-add="" data-lens-btn="soft" style={{ ...ghost, marginTop:8, padding:"8px 12px", fontSize:12.5 }}
          onClick={() => patch(c => { const pos = staff.some(q => q.pos === "waiter") ? "waiter" : ((POS.find(x => staff.some(q => q.pos === x.id)) || POS[0]).id);
            const n0 = Number((c.need?.[3] || c.need?.[1] || {})[pos]) || 2;
            c.hourNeed = { ...(c.hourNeed || {}), [pos]: [...(c.hourNeed?.[pos] || []), { from: 19, to: 22, n: n0, dows: [] }] }; })}>+ час пик</button>
      </Sec>

      <Sec no={4} title="Правила смен" hint={openSec===4 ? "Загрузка по дням недели, выходные и отдых" : sum4} P={P} open={openSec===4} onToggle={() => setOpenSec(openSec===4?0:4)}>
        {/* Срок приёма пожеланий: сотрудник видит его на своём экране и знает,
            до какого числа отмечаться. 0 — без срока, принимаем всегда. */}
        <div style={{ ...labelStyle(11.5), color:P.sub, paddingBottom:4 }}>Пожелания принимаем до числа</div>
        <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:4 }}>
          <Num inp={inp} v={Number(cfg.rules.wishDeadline || 0)} min={0} max={28}
            set={v => patch(c => { c.rules.wishDeadline = v; })} />
          <span style={{ fontSize:11, color:P.sub, flex:1, lineHeight:1.45 }}>
            {cfg.rules.wishDeadline
              ? `Сотрудники отмечают выходные до ${cfg.rules.wishDeadline} числа, потом экран пожеланий закрывается`
              : "Без срока: пожелания принимаются в любой день месяца"}
          </span>
        </div>
        <div style={{ display:"flex", alignItems:"flex-start", gap:8, margin:"10px 0 2px" }}>
          <Pill a11y={a11y} P={P} on={!!cfg.rules.autoFill} style={{ flexShrink:0, padding:"7px 12px" }}
            onClick={() => patch(c => { c.rules.autoFill = !c.rules.autoFill; })}>
            {cfg.rules.autoFill ? "Собирать сам" : "Собирать вручную"}
          </Pill>
          <span style={{ fontSize:11, color:P.sub, flex:1, lineHeight:1.45 }}>
            {cfg.rules.autoFill
              ? "Пустой месяц заполняется черновиком сам, когда закроется приём пожеланий. Сохранение всё равно за тобой."
              : "Черновик собирается только по кнопке «Заполнить черновик»"}
          </span>
        </div>
        <div style={{ height:1, background: a11y ? pcolor("rgba(120,90,30,0.15)") : "rgba(255,255,255,0.08)", margin:"10px 0" }} />
        <div style={{ ...labelStyle(11.5), color:P.sub, paddingBottom:4 }}>Пиковые дни недели</div>
        <div style={{ display:"flex", gap:4, marginBottom:8 }}>
          {DOWL.map((dl, wi) => (
            <Pill a11y={a11y} P={P} key={wi} on={cfg.rules.peakDows.includes(wi)} style={{ flex:1, padding:"6px 0", opacity: closedW.includes(wi) ? .35 : 1 }}
              onClick={() => patch(c => {
                c.rules.peakDows = c.rules.peakDows.includes(wi)
                  ? c.rules.peakDows.filter(x => x !== wi) : [...c.rules.peakDows, wi];
                c.rules.highDows = c.rules.highDows.filter(x => x !== wi);
              })}>{dl}</Pill>
          ))}
        </div>
        {levels === 3 ? (<>
        <div style={{ ...labelStyle(11.5), color:P.sub, paddingBottom:4 }}>Высокие дни</div>
        <div style={{ display:"flex", gap:4, marginBottom:8 }}>
          {DOWL.map((dl, wi) => (
            <Pill a11y={a11y} P={P} key={wi} on={cfg.rules.highDows.includes(wi)} style={{ flex:1, padding:"6px 0",
              opacity: cfg.rules.peakDows.includes(wi) || closedW.includes(wi) ? .35 : 1 }}
              onClick={() => { if (cfg.rules.peakDows.includes(wi)) return; patch(c => {
                c.rules.highDows = c.rules.highDows.includes(wi)
                  ? c.rules.highDows.filter(x => x !== wi) : [...c.rules.highDows, wi];
              }); }}>{dl}</Pill>
          ))}
        </div>
        </>) : null}
        {/* Третий уровень загрузки. По умолчанию их два: «обычный» и «пиковый».
            «Высокий» и «пик» оба значат «людей нужно больше обычного», и два
            названия для одного смысла путают при настройке. Кому нужна разница
            между «четверг чуть плотнее» и «суббота забита» — включает третий. */}
        <div style={{ display:"flex", alignItems:"flex-start", gap:8, margin:"4px 0 8px" }}>
          <Pill a11y={a11y} P={P} on={levels === 3} style={{ flexShrink:0, padding:"7px 12px" }}
            onClick={() => patch(c => {
              const to = levels === 3 ? 2 : 3;
              c.rules.levels = to;
              // Уходя на два уровня, гасим «высокие дни»: иначе день остался бы
              // на уровне, которого на экране больше нет, и потребность для
              // него задать было бы нечем.
              if (to === 2) c.rules.highDows = [];
            })}>
            {levels === 3 ? "три уровня" : "два уровня"}
          </Pill>
          <span style={{ fontSize:11, color:P.sub, flex:1, lineHeight:1.45 }}>
            {levels === 3
              ? "Обычный, высокий и пиковый. Высокий нужен для дней между буднями и полной загрузкой."
              : "Обычный и пиковый. Достаточно почти всем: либо день как обычно, либо людей нужно больше."}
          </span>
        </div>
        <div style={rowStyle}>
          <Field label="Смен подряд" P={P}><Num inp={inp} v={cfg.rules.maxRow} min={1} max={14} set={v => patch(c => { c.rules.maxRow = v; })} /></Field>
          <Field label="Выходных в неделю" P={P}><Num inp={inp} v={cfg.rules.minOff} min={0} max={4} set={v => patch(c => { c.rules.minOff = v; })} /></Field>
          <Field label="Отдых, ч" P={P}><Num inp={inp} v={cfg.rules.minRest} min={0} max={24} set={v => patch(c => { c.rules.minRest = v; })} /></Field>
        </div>
        <div style={{ marginTop:8 }}>
          <Pill a11y={a11y} P={P} on={cfg.rules.holidayPeak} onClick={() => patch(c => { c.rules.holidayPeak = !c.rules.holidayPeak; })}>
            {cfg.rules.holidayPeak ? "праздники считаем пиком" : "праздники как обычный день"}
          </Pill>
        </div>
        {/* v227 (Доп. 553): какие дни график знает сам. Владелец: «не учитывает новогодние праздники… Рождество и старый Новый год» */}
        <div data-holidays="" style={hintStyle}>График знает праздники сам: 1–8 января с Рождеством, Старый Новый год 13 января,
          23 февраля, 8 марта, 1 и 9 мая, 12 июня и 4 ноября. В таблице их числа подсвечены. При «по дням недели» праздник просит
          людей как самый загруженный день недели. Другой день пиком (14 февраля, 31 декабря) или праздник обычным днём: тап по
          числу в таблице.</div>

        {/* v220 (Доп. 546): состав смены и честный график — три правила, все включены по умолчанию */}
        <div style={{ ...labelStyle(11.5), color:P.sub, padding:"14px 0 5px" }}>Состав смены и честность</div>
        <div data-team-rules="" style={{ display:"flex", flexDirection:"column", gap:8 }}>
          {[["newbieAlone", "Новичок не один", "В смене с новичком всегда кто-то из опытных той же должности. Новичка отмечают в «Сотрудниках»."],
            ["peakFair", "Пиковые дни поровну", `Смены в ${(cfg.rules.peakDows || []).map(w => DOWL[w]).join(", ") || "пиковые дни"} делятся поровну, полставочнику меньше, по его норме.`],
            ["pairOff", "Выходные парами", "Выходной одним днём между сменами генератор ставит реже: отдыхают два дня подряд."]].map(([k, t, h]) => (
            <div key={k} style={{ display:"flex", alignItems:"flex-start", gap:8 }}>
              <Pill a11y={a11y} P={P} on={ruleOn(cfg.rules, k)} attrs={{ "data-team-rule": k, "aria-pressed": ruleOn(cfg.rules, k) }} style={{ flex:"0 0 150px", padding:"7px 8px" }}
                onClick={() => patch(c => { c.rules[k] = !ruleOn(c.rules, k); })}>{t}</Pill>
              <span style={{ fontSize:11, color:P.sub, flex:1, lineHeight:1.45 }}>{h}</span>
            </div>
          ))}
        </div>
        <div style={{ ...labelStyle(11.5),
          color:P.sub, padding:"14px 0 5px" }}>Что означает норма часов</div>
        <div style={{ display:"flex", gap:6 }}>
          {[["floor","обязательный минимум"],["cap","потолок"]].map(([v, t]) => (
            <Pill key={v} a11y={a11y} P={P} on={(cfg.rules.normMode || "floor") === v} style={{ flex:1, padding:"8px 6px" }}
              onClick={() => patch(c => { c.rules.normMode = v; })}>{t}</Pill>
          ))}
        </div>
        <Hint P={P} label="что это значит?">
          {(cfg.rules.normMode || "floor") === "floor"
            ? "Норму нужно выработать, всё сверху — законная переработка. Генератор закрывает смены до конца месяца и делит их поровну по числу рабочих дней."
            : "Норму превышать нельзя."}
          {" "}Эти правила генератор не нарушает: он скорее оставит смену незакрытой, чем поставит человека сверх предела.
        </Hint>

        <div style={{ ...labelStyle(11.5),
          color:P.sub, padding:"14px 0 5px" }}>Как выходит каждая позиция</div>
        {POS.map(({ id, t }) => {
          const pat = (cfg.posRules?.[id]?.pattern) || "even";
          return (
            <div key={id} style={{ ...rowStyle }}>
              <span style={{ flex:1, fontSize:12.5, color:P.sub }}>{t}</span>
              {[["2x2","2 / 2"],["even","поровну"]].map(([v, lbl]) => (
                <Pill key={v} a11y={a11y} P={P} on={pat === v} style={{ flex:"0 0 82px", padding:"6px 0" }}
                  onClick={() => patch(c => {
                    if (!c.posRules) c.posRules = {};
                    c.posRules[id] = { ...(c.posRules[id] || {}), pattern: v };
                  })}>{lbl}</Pill>
              ))}
            </div>
          );
        })}
        <div style={hintStyle}>«2 / 2» — жёсткий цикл: два дня работает, два отдыхает, смещение у каждого своё.
          «Поровну» — генератор делит смены по недобору часов и старается склеивать выходные по два подряд.</div>

        <div style={{ ...labelStyle(11.5),
          color:P.sub, padding:"14px 0 5px" }}>Основная смена</div>
        <div style={{ display:"flex", gap:4, flexWrap:"wrap" }}>
          {(cfg.shifts || []).filter(x => !x.extra && !x.of).map(sh => (   // v227: смена особого дня основной не бывает
            <Pill key={sh.k} a11y={a11y} P={P} on={(cfg.dayShift || "Д") === sh.k} style={{ flex:"1 1 auto", padding:"7px 10px" }}
              onClick={() => patch(c => { c.dayShift = sh.k; })}>{sh.k} · {sh.name}</Pill>
          ))}
        </div>
        <div style={hintStyle}>Её получают все позиции по умолчанию.</div>

        <div style={{ ...labelStyle(11.5),
          color:P.sub, padding:"14px 0 5px" }}>Разбивка по сменам</div>
        {POS.map(({ id, t }) => {
          const spRaw = (cfg.split || {})[id];
          const byLvl = !!spRaw && Object.keys(spRaw).length > 0
            && Object.keys(spRaw).every(k => k === "1" || k === "2" || k === "3");
          const totalMax = Math.max(...[1, 2, 3].map(l => cfg.need[l]?.[id] || 0));
          if (!totalMax) return null;
          const letters = (cfg.shifts || []).filter(x => !x.extra && !x.of);   // v227: смены особого дня — не в разбивку
          const writeFlat = (k, v) => patch(c => {
            if (!c.split) c.split = {};
            const cur = { ...(c.split[id] || {}) };
            if (v) cur[k] = v; else delete cur[k];
            if (Object.keys(cur).length) c.split[id] = cur; else delete c.split[id];
          });
          const writeLvl = (lv, k, v) => patch(c => {
            if (!c.split) c.split = {};
            const cur = { ...(c.split[id] || {}) };
            const lo = { ...(cur[lv] || {}) };
            if (v) lo[k] = v; else delete lo[k];
            if (Object.keys(lo).length) cur[lv] = lo; else delete cur[lv];
            if (Object.keys(cur).length) c.split[id] = cur; else delete c.split[id];
          });
          const steppers = (spCur, write) => letters.map(sh => (
            <div key={sh.k} style={{ display:"flex", alignItems:"center", gap:4 }}>
              <span style={{ fontFamily:mono, fontSize:11, color:P.sub }}>{sh.k}</span>
              <Num inp={inp} v={(spCur && spCur[sh.k]) || 0} min={0} max={20} set={v => write(sh.k, v)} />
            </div>
          ));
          const sumOf = (o) => o ? Object.values(o).reduce((a, v) => a + (v || 0), 0) : 0;
          const open2 = openSplit === id;
          // Короткая сводка в свёрнутом виде: «1У+3Д» вместо пятнадцати нулей
          const brief = (o) => letters.map(x => (o && o[x.k]) ? `${o[x.k]}${x.k}` : "").filter(Boolean).join("+");
          const summary = byLvl
            ? (() => {
                const parts = LVLS.map(([lvN, nm]) => {
                    const b = brief(spRaw[String(lvN)]);
                    return b ? `${nm === "обычный" ? "об" : nm === "высокий" ? "выс" : "пик"} ${b}` : "";
                  })
                  .filter(Boolean);
                return parts.length ? "по типу дня · " + parts.join(" · ") : "по типу дня · не заполнено";
              })()
            : (brief(spRaw) || "все в основную смену");
          return (
            <div key={id} style={{ ...rowStyle, flexWrap:"wrap" }}>
              <span style={{ flex:"1 1 100%", fontSize:12.5, color:P.sub, marginBottom:6, display:"flex", alignItems:"center", gap:8 }}>
                {/* Свёрнуто. Развёрнутыми были ВСЕ должности сразу: пятнадцать
                    полей на каждую при разбивке по типу дня, почти все нули, —
                    из-за этого раздел и выглядел стеной. */}
                <span onClick={() => { setOpenSplit(open2 ? "" : id); vibrate("light"); }}
                  style={{ flex:1, cursor:"pointer", color: open2 ? P.text : P.sub }}>
                  {t}
                  <span style={{ fontSize:11, color:P.sub, marginLeft:7 }}>
                    {summary}{open2 ? " ▴" : " ▾"}
                  </span>
                </span>
                <Pill a11y={a11y} P={P} on={!byLvl} style={{ padding:"5px 9px", fontSize:11 }}
                  onClick={() => { if (!byLvl) return; patch(c => {
                    const base = (c.split?.[id]?.["1"]) || (c.split?.[id]?.["3"]) || {};
                    if (Object.keys(base).length) c.split[id] = { ...base }; else if (c.split) delete c.split[id];
                  }); }}>одинаковая</Pill>
                <Pill a11y={a11y} P={P} on={byLvl} style={{ padding:"5px 9px", fontSize:11 }}
                  onClick={() => { if (byLvl) return; patch(c => {
                    if (!c.split) c.split = {};
                    c.split[id] = { "1": { ...(c.split[id] || {}) } };
                  }); }}>по типу дня</Pill>
              </span>
              {open2 ? (!byLvl ? (<>
                <span style={{ flex:"1 1 100%", fontSize:11, color: sumOf(spRaw) === 0 ? P.sub : sumOf(spRaw) <= totalMax ? P.acc : P.warn, marginBottom:4 }}>
                  {sumOf(spRaw) === 0 ? "все в основную смену" : sumOf(spRaw) + " из " + totalMax + (sumOf(spRaw) > totalMax ? ", больше потребности!" : "")}
                </span>
                {steppers(spRaw, writeFlat)}
              </>) : (LVLS.map(([lvN, nm]) => { const lv = String(lvN);
                const spL = spRaw[lv]; const needL = cfg.need[+lv]?.[id] || 0;
                const put = sumOf(spL);
                return (
                  <div key={lv} style={{ flex:"1 1 100%", display:"flex", alignItems:"center", gap:6, flexWrap:"wrap", marginBottom:4 }}>
                    <span style={{ ...labelStyle(11), color:P.sub, width:92 }}>{nm} · {needL} чел</span>
                    {steppers(spL, (k, v) => writeLvl(lv, k, v))}
                    {/* Раньше сходимость с потребностью нужно было считать в уме:
                        подписано «5 чел», а сумма по буквам — 4, и что будет с
                        пятым, подсказывал только абзац справки внизу. */}
                    <span style={{ flex:"1 1 100%", fontSize:9, marginTop:2,
                      color: put > needL ? P.warn : put ? P.sub : P.sub }}>
                      {put > needL ? `расписано ${put}, больше потребности!`
                        : put === 0 ? "весь день в основную смену"
                        : put === needL ? `расписаны все ${needL}`
                        : `расписано ${put} из ${needL}, остальные ${needL - put} в основную смену`}
                    </span>
                  </div>
                );
              }))) : null}
            </div>
          );
        })}
        <Hint P={P} label="зачем разбивка?">Сколько человек в какой смене. «По типу дня» — своя структура для обычного,
          высокого и пикового дня: межсезонье в будни ставит утро вместо вечера, выходные возвращают вечер.
          Сумма может быть меньше потребности: остаток добирается основной сменой. Пустой уровень = весь
          день в основную смену.</Hint>
      </Sec>

      <Sec no={5} title="Сотрудники" hint={openSec===5 ? "Кто работает, на какой позиции и сколько часов" : sum5} P={P} open={openSec===5} onToggle={() => setOpenSec(openSec===5?0:5)}>
        <Text inp={{ ...inp, width:"100%", boxSizing:"border-box", marginBottom:8 }} v={empFilter} find
          placeholder="Найти по имени или должности…" set={setEmpFilter} />
        <div style={{ marginBottom:12, padding:"10px 12px", borderRadius:12,
          background: a11y ? pcolor("rgba(200,169,110,0.14)") : pcolor("rgba(200,169,110,0.10)"),
          border:`1px solid ${a11y ? pcolor("rgba(175,140,65,0.3)") : pcolor("rgba(200,169,110,0.3)")}` }}>
          <div style={{ fontSize:12.5, color:P.text, lineHeight:1.55 }}>
            Норма {MONTHS_R[M]} при полной ставке — <b style={{ color:P.acc }}>{monthNorm(40)} ч</b>
            <span style={{ color:P.sub }}> · при 36 часах в неделю {monthNorm(36)} ч</span>
          </div>
          <div style={{ display:"flex", gap:6, marginTop:8, flexWrap:"wrap" }}>
            {[40, 36, 24].map(h => (
              <Pill key={h} a11y={a11y} P={P} on={false} style={{ flex:"1 1 auto" }}
                onClick={() => patch(c => { c.staff.forEach(x => { x.norm = monthNorm(h); }); })}>
                поставить всем {monthNorm(h)} ч
              </Pill>
            ))}
          </div>
        </div>

        {staffAll.map((sf, i) => { const openE = openEmp === sf.id;
          if (empFilter && !((sf.name + " " + sf.pos).toLowerCase().includes(empFilter.toLowerCase()))) return null;
          return (
          <div key={sf.id} className="sa-schedemp" data-emp={sf.id} style={{ padding:10, borderRadius:12, marginBottom:6 }}>
            {/* Свёрнутая строка: обзор без простыни из десяти полей на человека */}
            <div onClick={() => { vibrate("light"); setOpenEmp(openE ? 0 : sf.id); }}
              {...onActivate(() => setOpenEmp(openE ? 0 : sf.id))}
              style={{ display:"flex", alignItems:"center", gap:10, cursor:"pointer", minWidth:0 }}>
              <div style={{ flex:1, minWidth:0 }}>
                <div style={{ fontSize:14, color:P.text, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{sf.name}</div>
                <div style={{ fontSize:11, color:P.sub }}>
                  {posName(sf.pos)} · {sf.norm} ч{sf.newbie ? " · новичок" : ""}
                  {sf.phone ? <> · <IcoPhone size={10} color={P.sub} dy={-1} /></> : ""}
                  {sf.till && mkey > sf.till ? <span onClick={e => { e.stopPropagation(); patch(c => { delete c.staff[i].till; }); }}
                    style={{ marginLeft:6, fontSize:9, color:P.warn, border:`1px solid ${P.warn}55`, borderRadius:999, padding:"1px 7px", cursor:"pointer" }}>не работает · вернуть</span> : null}
                  {sf.till && mkey > sf.till ? <span onClick={e => { e.stopPropagation(); patch(c => { c.staff.splice(i, 1); }); }}
                    style={{ marginLeft:5, fontSize:9, color:P.danger, border:`1px solid ${P.danger}66`, borderRadius:999, padding:"1px 7px", cursor:"pointer" }}
                    title="Стереть из всех месяцев">✕ насовсем</span> : null}
                  {vacOn(sf) ? " · отпуск" : ""}
                  {((sf.off || []).length || offDays(sf).length) ? " · есть выходные" : ""}
                </div>
              </div>
              <div style={{ color:P.sub, fontSize:14, transform: openE ? "rotate(90deg)" : "none",
                transition:"transform .25s" }}>›</div>
            </div>
            {openE ? (<>
            <div style={{ display:"flex", alignItems:"flex-end", gap:8, padding:"8px 0 2px", minWidth:0 }}>
              <Field label="Имя" P={P}>
                <Text inp={inp} v={sf.name} style={{ width:"100%" }}
                  set={val => patch(c => { c.staff[i].name = val; })} />
              </Field>
              <button className="sa-btn" title="Удалить сотрудника"
                onClick={() => patch(c => {
                  // Закрываем прошлым месяцем: этот и будущие не видят,
                  // прошлые целы. Повторный тап по бейджу — вернуть.
                  const pv2 = M === 0 ? (Y - 1) + "-12" : Y + "-" + String(M).padStart(2, "0");
                  c.staff[i].till = pv2;
                })}
                style={{ flex:"0 0 34px", width:34, height:34, minWidth:34, boxSizing:"border-box",
                  background:"transparent", border:`1px solid ${P.danger}66`, color:P.danger,
                  borderRadius:9, fontSize:12.5, cursor:"pointer", fontFamily:serif, lineHeight:1,
                  padding:0, display:"grid", placeItems:"center" }}>✕</button>
            </div>
            <div style={{ ...rowStyle, borderTop:"none" }}>
              <Field label="Должность" P={P}>
                <select value={sf.pos} style={{ ...inp, width:"100%" }} onFocus={focusScroll}
                  onChange={e => patch(c => { c.staff[i].pos = e.target.value; })}>
                  {POS.map(({ id, t }) => <option key={id} value={id}>{t}</option>)}
                </select>
              </Field>
              <Field label="В штате с месяца" P={P}>
                {/* Симметрично «работает до». Без этого поля новенького нужно
                    было заводить ровно в нужный момент, иначе он получал
                    смены задним числом — в прошлых месяцах, где его не было.
                    v227 (Доп. 553): выбор месяца, а не текст. Подпись «Работает с» читали как время прихода
                    и писали «10:00» — генератор сравнивал это с месяцем. Время теперь не принимается. */}
                <input type="month" data-staff-since={sf.id} data-lens-field="" value={/^\d{4}-\d{2}$/.test(String(sf.since || "")) ? sf.since : ""}
                  style={{ ...inp, width:"100%" }} onFocus={focusScroll}
                  onChange={e => { const v = String(e.target.value || "").trim(); patch(c => {
                    if (!/^\d{4}-\d{2}$/.test(v)) delete c.staff[i].since; else c.staff[i].since = v;
                  }); }} />
              </Field>
              <Field label="Норма, ч" P={P}>
                <Num inp={inp} v={sf.norm} min={0} max={320} set={v => patch(c => { c.staff[i].norm = v; })} />
              </Field>
            </div>
            <div style={{ ...rowStyle, borderTop:"none", display:"flex", gap:8 }}>
              <Field label="Телефон · для связи" P={P}>
                <Text inp={inp} v={sf.phone || ""} maxLength={20} style={{ width:"100%" }}
                  set={val => patch(c => { c.staff[i].phone = val; })} />
              </Field>
              <Field label={"Оплата, " + ({ hour:"₽/час", shift:"₽/смена", month:"₽/мес" }[sf.rateMode || "hour"])} P={P}>
                <Num inp={inp} v={sf.rate || 0} min={0} max={sf.rateMode === "month" ? 2000000 : 20000}
                  set={v => patch(c => { c.staff[i].rate = v; })} />
              </Field>
            </div>
            {/* v220 (Доп. 546): новичок — в смене рядом с ним генератор ставит опытного той же должности */}
            <div style={{ display:"flex", alignItems:"center", gap:8, marginTop:8 }}>
              <Pill a11y={a11y} P={P} on={!!sf.newbie} attrs={{ "data-emp-newbie": sf.id, "aria-pressed": !!sf.newbie }} style={{ flexShrink:0, padding:"7px 12px" }}
                onClick={() => patch(c => { if (c.staff[i].newbie) delete c.staff[i].newbie; else c.staff[i].newbie = true; })}>Новичок</Pill>
              <span style={{ fontSize:11, color:P.sub, lineHeight:1.45 }}>{sf.newbie ? "В смене с ним всегда кто-то из опытных. Сними отметку, когда освоится." : "Отметь, пока человек осваивается: одного в смену его не поставим"}</span>
            </div>
            <div style={{ display:"flex", gap:6, marginTop:6 }}>
              {[["hour", "почасовая"], ["shift", "за смену"], ["month", "оклад/мес"]].map(([v, t]) => (
                <Pill key={v} a11y={a11y} P={P} on={(sf.rateMode || "hour") === v} style={{ flex:1, padding:"7px 4px", fontSize:11 }}
                  onClick={() => patch(c => { c.staff[i].rateMode = v; })}>{t}</Pill>
              ))}
            </div>
            {/* v108 (Доп. 421): день рождения и «В команде с» — в эти дни в «Вся команда» карточка, команда поздравляет
                одной кнопкой (этап 42); «Д.р.» был и раньше (строка «День рождения» в «Сегодня») */}
            <div style={{ ...rowStyle, borderTop:"none", display:"flex", gap:8 }} data-sched-dates="">
              <Field label="Д.р." P={P}>
                <Text inp={inp} style={{ width:"100%" }} v={sf.bday || ""} maxLength={5} placeholder="дд.мм"
                  set={val => patch(c => { c.staff[i].bday = val; })} />
              </Field>
              <Field label="В команде с" P={P}>
                <Text inp={inp} style={{ width:"100%" }} v={sf.joined || ""} maxLength={10} placeholder="дд.мм.гггг"
                  set={val => patch(c => { const v = String(val || "").trim(); if (!v) delete c.staff[i].joined; else c.staff[i].joined = v; })} />
              </Field>
            </div>
            <div style={{ fontSize:11.5, color:P.sub, lineHeight:1.4, padding:"0 0 6px" }}>В день рождения и годовщину в «Вся команда» появится карточка, и команда поздравит одной кнопкой.</div>

            {/* Отпуска месяца списком: периодов может быть сколько угодно, и
                каждый месяц независим. Правка всегда пишет в новый формат
                vacs[mkey]; старое поле vac переносится сюда при первом
                изменении, чтобы данные не раздваивались. */}
            <div style={{ padding:"8px 0 2px" }}>
              <div style={{ ...labelStyle(11.5), color:P.sub, paddingBottom:5 }}>
                Отпуск · {MONTHS_N[M].toLowerCase()}
              </div>
              {(() => {
                const rs = vacsOf(sf);
                // Любая правка сначала переводит человека на новый формат
                const writeVacs = (c, list) => {
                  const st = c.staff[i];
                  const vs = { ...(st.vacs || {}) };
                  if (!st.vacs && Array.isArray(st.vac) && st.vac[0] && st.vac[2] && st.vac[2] !== mkey) {
                    vs[st.vac[2]] = [[st.vac[0], st.vac[1] || st.vac[0]]];   // чужой месяц не теряем
                  }
                  if (list.length) vs[mkey] = list; else delete vs[mkey];
                  st.vacs = vs;
                  if (Array.isArray(st.vac) && st.vac[2] === mkey) delete st.vac;
                };
                return (
                  <>
                    {rs.map((r, ri2) => (
                      <div key={ri2} style={{ display:"flex", alignItems:"flex-end", gap:8, marginBottom:6 }}>
                        <Field label="С" P={P}>
                          <Num inp={inp} v={r[0]} min={0} max={DAYS} set={v => patch(c => {
                            const list = vacsOf(sf).map(x => [x[0], x[1]]);
                            if (!v) list.splice(ri2, 1); else { list[ri2][0] = v; list[ri2][1] = Math.max(v, list[ri2][1]); }
                            writeVacs(c, list);
                          })} />
                        </Field>
                        <Field label="По" P={P}>
                          <Num inp={inp} v={r[1]} min={0} max={DAYS} set={v => patch(c => {
                            const list = vacsOf(sf).map(x => [x[0], x[1]]);
                            list[ri2][1] = Math.max(list[ri2][0], v);
                            writeVacs(c, list);
                          })} />
                        </Field>
                        <button className="sa-btn" title="Убрать период"
                          onClick={() => patch(c => {
                            const list = vacsOf(sf).map(x => [x[0], x[1]]); list.splice(ri2, 1); writeVacs(c, list);
                          })}
                          style={{ flex:"0 0 34px", width:34, height:34, minWidth:34, boxSizing:"border-box",
                            background:"transparent", border:`1px solid ${P.danger}55`, color:P.danger,
                            borderRadius:9, fontSize:12.5, cursor:"pointer", fontFamily:serif, lineHeight:1,
                            padding:0, display:"grid", placeItems:"center" }}>✕</button>
                      </div>
                    ))}
                    <button className="sa-btn" onClick={() => patch(c => {
                      const list = vacsOf(sf).map(x => [x[0], x[1]]); list.push([1, 1]); writeVacs(c, list);
                    })} data-lens-btn="soft" style={{ ...ghost, fontSize:12.5, padding:"7px 11px" }}>
                      {rs.length ? "+ ещё период" : "+ добавить отпуск"}
                    </button>
                    {rs.length ? (
                      <span style={{ fontSize:11, color:P.sub, marginLeft:9 }}>
                        всего {rs.reduce((a, r) => a + (Math.min(DAYS, r[1]) - Math.max(1, r[0]) + 1), 0)} дн.
                      </span>
                    ) : null}
                  </>
                );
              })()}
            </div>
            <div style={{ ...rowStyle, borderTop:"none" }}>
              <Field label="Статус" P={P}>
                <span style={{ ...labelStyle(11.5), padding:"2px 8px",
                  borderRadius:999, display:"inline-block",
                  color: vacOn(sf) ? "#F0C0C0" : "#BFE6D0",
                  background: vacOn(sf) ? "rgba(224,120,120,.12)" : "rgba(93,187,138,.13)",
                  border:`1px solid ${vacOn(sf) ? "rgba(224,120,120,.35)" : "rgba(93,187,138,.35)"}` }}>
                  {vacOn(sf) ? "в отпуске" : "работает"}
                </span>
              </Field>
            </div>

            {/* Постоянные выходные: учёба, вторая работа, транспорт */}
            <div style={{ ...labelStyle(11.5),
              color:P.sub, padding:"8px 0 4px" }}>Не работает в эти дни недели</div>
            <div style={{ display:"flex", gap:4 }}>
              {DOWL.map((dl, wi) => (
                <Pill key={wi} a11y={a11y} P={P} on={(sf.off || []).includes(wi)} style={{ flex:1, padding:"6px 0" }}
                  onClick={() => patch(c => {
                    const cur = c.staff[i].off || [];
                    c.staff[i].off = cur.includes(wi) ? cur.filter(x => x !== wi) : [...cur, wi];
                  })}>{dl}</Pill>
              ))}
            </div>
            {/* Выходные по конкретным датам — поверх недельного шаблона */}
            <div style={{ ...labelStyle(11.5),
              color:P.sub, padding:"10px 0 5px" }}>
              <span>Выходные по датам · {MONTHS_N[M].toLowerCase()}
                {offDays(sf).length ? <span style={{ color:P.acc }}> · выбрано {offDays(sf).length}</span> : null}</span>
              <button className="sa-btn" onClick={() => { setOffRange(!offRange); setOffAnchor(null); vibrate("light"); }}
                style={{ float:"right", padding:"3px 9px", borderRadius:9, cursor:"pointer", fontFamily:serif, fontSize:11.5, fontStyle:"normal",
                  color: offRange ? INK_DEEP : P.sub,
                  background: offRange ? pcss`linear-gradient(180deg,#E4C88C,${GOLD})` : "transparent",
                  border:`1px solid ${offRange ? GOLD : (a11y ? pcolor("rgba(175,140,65,.28)") : pcolor("rgba(145,108,40,.28)"))}` }}>
                ↔ Диапазон
              </button>
            </div>
            {offRange ? (
              <div style={{ fontSize:11, color:P.acc, fontStyle:"italic", marginBottom:6 }}>
                {offAnchor && offAnchor.i === i
                  ? `Начало: ${offAnchor.d} ${MONTHS_R[M]}. Теперь тапни последний день`
                  : "Тапни первый и последний день, и я заполню промежуток"}
              </div>
            ) : null}
            <div style={{ display:"grid", gridTemplateColumns:"repeat(7, 1fr)", gap:4 }}>
              {Array.from({ length: DAYS }, (_, k) => k + 1).map(d => {
                const on = offDays(sf).includes(d);
                const weekly = (sf.off || []).includes(dow(d));
                return (
                  <button key={d} className="sa-btn" disabled={weekly}
                    onClick={() => {
                      // Режим диапазона: первый тап — якорь, второй заливает всё
                      // между. Если вся полоса уже выбрана — второй тап её снимает.
                      if (offRange) {
                        if (!offAnchor || offAnchor.i !== i) { setOffAnchor({ i, d }); vibrate("light"); return; }
                        const lo = Math.min(offAnchor.d, d), hi = Math.max(offAnchor.d, d);
                        setOffAnchor(null);
                        patch(c => {
                          const st = c.staff[i];
                          if (!st.offDays) st.offDays = {};
                          const cur = new Set(st.offDays[mkey] || []);
                          const span = [];
                          for (let x = lo; x <= hi; x++) if (!(st.off || []).includes(dow(x))) span.push(x);
                          const allOn = span.every(x => cur.has(x));
                          span.forEach(x => allOn ? cur.delete(x) : cur.add(x));
                          st.offDays[mkey] = [...cur].sort((a, b) => a - b);
                          if (!st.offDays[mkey].length) delete st.offDays[mkey];
                        });
                        vibrate("success");
                        return;
                      }
                      patch(c => {
                        const st = c.staff[i];
                        if (!st.offDays) st.offDays = {};
                        const cur = st.offDays[mkey] || [];
                        st.offDays[mkey] = cur.includes(d) ? cur.filter(v => v !== d) : [...cur, d].sort((a, b) => a - b);
                        if (!st.offDays[mkey].length) delete st.offDays[mkey];
                      });
                    }}
                    style={{ padding:"7px 0", borderRadius:9, cursor: weekly ? "default" : "pointer",
                      fontFamily:mono, fontSize:11, opacity: weekly ? .35 : 1,
                      color: on ? INK_DEEP : (holOf(d) ? P.warn : P.sub),
                      background: on ? pcss`linear-gradient(180deg,#E4C88C,${GOLD})` : "transparent",
                      border:`1px solid ${on ? GOLD : (a11y ? pcolor("rgba(175,140,65,.28)") : pcolor("rgba(145,108,40,.28)"))}`,
                      boxShadow: (offAnchor && offAnchor.i === i && offAnchor.d === d)
                        ? `0 0 0 2px ${GOLD}, 0 0 8px ${GOLD}88` : undefined,
                      fontWeight: on ? "bold" : "normal" }}>{d}</button>
                );
              })}
            </div>
            <div style={{ fontSize:11, color:P.sub, marginTop:6, fontStyle:"italic", lineHeight:1.5 }}>
              Числа, в которые человек точно не выйдет. Дни, уже закрытые недельным шаблоном, погашены.
            </div>

            <div style={{ ...rowStyle, borderTop:"none", marginTop:4 }}>
              <Field label="Не раньше, ч" P={P}>
                <Num inp={inp} v={sf.notBefore || 0} min={0} max={23}
                  set={v => patch(c => { c.staff[i].notBefore = v || 0; })} />
              </Field>
              <div style={{ flex:2, minWidth:0, fontSize:11, color:P.sub, alignSelf:"flex-end", paddingBottom:7 }}>
                {sf.notBefore ? `не ставим на смены раньше ${sf.notBefore}:00` : "ограничений по времени нет"}
              </div>
            </div>
            </>) : null}
          </div>
        ); })}
        <button className="sa-btn" data-lens-btn="soft" style={{ ...ghost, marginTop:10, padding:"10px 12px", fontSize:12.5 }}
          onClick={() => {
            const nid = Math.max(0, ...(cfg.staff || []).map(x => +x.id || 0)) + 1;
            patch(c => { c.staff.push({ id: nid, name:"Новый сотрудник", pos:"waiter", norm: monthNorm(40) }); });
            setOpenEmp(nid);   // новая карточка сразу раскрыта — заполняй
          }}>+ добавить сотрудника</button>
        <Hint P={P} label="как заполнять карточку?">Имена лучше писать так же, как в профиле сотрудника: по ним человек увидит свои смены.
          Телефон виден коллегам в их графике: по тапу на имя можно позвонить. Выручает, когда кто-то проспал или заболел.
          У каждого три вида нерабочих дней: <b>отпуск</b> — период в этом месяце, <b>дни недели</b> — постоянный
          шаблон вроде «не работает по вторникам», <b>выходные по датам</b> — разовые числа. Генератор не нарушает
          ни одно из них. Отпусков в месяце может быть несколько, и каждый месяц независим.</Hint>
      </Sec>
      {/* Страховка: настройки целиком текстом — скопировать в заметки,
          а после беды вставить обратно и применить (запрос владельца) */}
      <Sec no={6} title="Страховка настроек" hint="копия текстом на чёрный день"
        open={openSec === 6} onToggle={() => setOpenSec(openSec === 6 ? 0 : 6)} P={P}>
        <textarea value={backupText} onChange={e => setBackupText(e.target.value)}
          style={{ ...inp, width:"100%", minHeight:120, fontFamily:mono, fontSize:11, boxSizing:"border-box" }} />
        <div style={{ display:"flex", gap:8, marginTop:8, flexWrap:"wrap" }}>
          <button data-lens-btn="soft" style={{ ...ghost, padding:"9px 11px", fontSize:12.5 }} className="sa-btn"
            onClick={() => { setBackupText(JSON.stringify(cfg)); setMsg("Настройки в поле. Выдели всё и скопируй в заметки"); setTimeout(() => setMsg(""), 3000); }}>
            Выгрузить в поле</button>
          <button data-lens-btn="soft" style={{ ...ghost, padding:"9px 11px", fontSize:12.5 }} className="sa-btn"
            onClick={() => { try {
              const o = JSON.parse(backupText);
              if (!o || !Array.isArray(o.shifts) || !Array.isArray(o.staff)) throw new Error("bad");
              patch(c => { Object.keys(c).forEach(k => delete c[k]); Object.assign(c, o); });
              setMsg("Настройки восстановлены. Проверь и сохрани"); setTimeout(() => setMsg(""), 3000);
            } catch (e) { setMsg("Это не похоже на копию настроек"); setTimeout(() => setMsg(""), 2500); } }}>
            Применить из поля</button>
        </div>
      </Sec>
    </div>
    );
  };

  // ── Вид сотрудника: только свои смены ─────────────────────────────
  if (!isAdmin) {
    // Прод-баг «двух Дмитриев»: includes-фолбэк отдавал первого, чьё имя
    // содержит «Дмитрий» — оба видели чужой график. Токен-движок Доп. 75.
    const meNorm = x => String(x || "").toLowerCase().replace(/ё/g, "е").replace(/\s+/g, " ").trim();
    const meToks = x => new Set(meNorm(x).split(" ").filter(Boolean));
    const mePT = meToks((profile?.name || "") + " " + (profile?.surname || ""));
    const meEq = [], meSub = [];
    staff.forEach(s2 => {
      const st2 = meToks(s2.name);
      if (!st2.size || !mePT.size) return;
      const allIn = (A, B) => [...A].every(w => B.has(w));
      if (st2.size === mePT.size && allIn(st2, mePT)) meEq.push(s2);
      else if (allIn(mePT, st2) || allIn(st2, mePT)) meSub.push(s2);
    });
    const me = meEq.length === 1 ? meEq[0] : (meEq.length === 0 && meSub.length === 1 ? meSub[0] : null);
    // v46: общее для календаря, листа дня и прежних блоков — обмен сменами словами и пожелания
    const swapWhen = (day, k) => { const q = shiftOf(k); return `${DOWL[dow(day)]}, ${day} ${MONTHS_R[M]}` + (q ? ` · ${q.name} ${q.from}:00–${q.to > 24 ? q.to - 24 : q.to}:00` : ""); };
    const swapCall = async (fn, args, okMsg) => { try {
      const r = await rpc(fn, { p_token: saToken(), p_restaurant: profile?.restaurant || "", ...args });
      if (r && r.ok) { setMsg(okMsg); const r3 = await rpc("swap_list", { p_token: saToken(), p_restaurant: profile?.restaurant || "", p_venue: venueKey, p_month: mkey });
        if (r3 && r3.ok) setSwaps(r3.swaps || []); }
      else setMsg(r && r.error === "busy" ? "Смену уже взяли" : r && r.error === "already" ? "На этот день заявка уже есть" : "Не получилось");
      setTimeout(() => setMsg(""), 2500);
    } catch (e) { setMsg("Нет связи"); setTimeout(() => setMsg(""), 2000); } };
    const wDl = (cfg?.rules || {}).wishDeadline || 0;
    const wLate = !!(wDl && now.getFullYear() === Y && now.getMonth() === M && now.getDate() > wDl);
    const wN = me ? ((wishes && wishes[me.id]) || []).length : 0;
    const wH = me ? (hardOff[me.id] || []).length : 0;
    const wishCell = (d) => {
      if (d < frozenBefore()) return "past";
      if (onVac(me, d)) return "vac";
      if (shiftOf(plan[me.id]?.[d])) return "shift";
      if (isDayOff(me, d)) return "off";
      if (hardOf(me.id, d)) return "hard";
      if (wishOf(me.id, d)) return "wish";
      return "free";
    };
    const wishSelOn = (d) => wishRange && ((wishRange.to == null && d === wishRange.from)
      || (wishRange.to != null && d >= Math.min(wishRange.from, wishRange.to) && d <= Math.max(wishRange.from, wishRange.to)));
    const wishTap = (d) => {
      if (wLate) { setMsg(`Пожелания на этот месяц принимались до ${wDl} числа`); setTimeout(() => setMsg(""), 4000); return; }
      const st = wishCell(d);
      if (st === "past" || st === "vac" || st === "off") { vibrate("light"); return; }
      if (st === "shift") { setMsg("В этот день уже стоит смена. Попроси обмен у менеджера"); setTimeout(() => setMsg(""), 4000); vibrate("light"); return; }
      vibrate("light");
      if (wishRange) {
        // v46: первый тап — начало периода (раньше при начале 0 первый же тап открывал лист «с 0 по d»)
        if (wishRange.from && wishRange.to == null && d !== wishRange.from) { setWishAsk({ from: wishRange.from, to: d }); setWishRange(null); }
        else setWishRange({ from: d, to: null });
        return;
      }
      setWishAsk({ from: d, to: d });
    };
    return shell(<>
      {!me ? (
        <div data-lens-edge="" style={{ ...card, color:P.sub }}>
          Тебя пока нет в графике этого месяца. Если это ошибка, скажи менеджеру,
          он добавит тебя в настройках заведения.
        </div>
      ) : (<>
        {/* v46 (Доп. 359): «Карточка смены + медальоны» — ближайшая смена главной карточкой (листок с числом, время
            золотом, «через 1 ч 40 мин», старший со звонком, чек-лист, «кто со мной», повтор перед сменой, нить
            суток), под ней итоги месяца медальонами. Раньше это были строки в начале общей карточки: часы справа
            от имени, «ближайшая смена», «Заработок за месяц…», «Возьмёшь ещё 2 смены…», капсулы «до нормы»,
            «пиковых смен», а чек-лист и повтор — отдельной плашкой ниже. Всё на месте, только в новом виде. */}
        {(() => {
          // «Когда моя ближайшая смена?» — ради этого график и открывают, поэтому карточка первая
          const todayD = (now.getFullYear() === Y && now.getMonth() === M) ? now.getDate() : 0;
          if (!todayD) return null;
          const nowH = now.getHours() + now.getMinutes() / 60;
          const nx = nextShift({ row: plan[me.id] || {}, shiftOf, todayD, days: DAYS, nowH });
          if (!nx) return <NoShiftHero a11y={a11y} card={card} todayD={todayD} />;
          const nd = nx.d, kT = shiftOf(plan[me.id]?.[todayD]), kN = todayD < DAYS ? shiftOf(plan[me.id]?.[todayD + 1]) : null;
          const lead = leadObj(nd);
          const mates = staff.filter(x => x.id !== me.id && shiftOf(plan[x.id]?.[nd])).length;
          // «Кто со мной»: в календаре — лист этого дня; списком — раскрывает день и подводит к нему
          const openMates = () => {
            vibrate("light");
            if (calView === "cal") { setSheetCall(null); setSheetMore(false); setDaySheet(nd); return; }
            setOpenDay(nd);
            setTimeout(() => { try { const el = document.querySelector('[data-list-day="' + nd + '"]'); if (el) el.scrollIntoView({ block: "start", behavior: "smooth" }); } catch (e) {} }, 80);
          };
          // v149 (Доп. 473): пришли из совета «Звонок в один тап» — сразу «Кто со мной» (один раз)
          if (startToday && !matesShown.current) { matesShown.current = true; setTimeout(openMates, 350); }
          return (
            <ShiftHero a11y={a11y} card={card} d={nd} sh={nx.sh} when={nd === todayD ? "сегодня" : nd === todayD + 1 ? "завтра" : ""}
              dowName={DOWF[dow(nd)]} dowShort={DOWL[dow(nd)]} monthR={MONTHS_R[M]} isToday={nd === todayD}
              lead={lead ? fullName(lead.name) : null} leadIni={lead ? initialsOf(lead.name) : ""} leadFace={lead ? <FaceImg who={{ full: lead.name }} zoom quiet sub="Старший смены" /> : null} callNode={lead && lead.phone ? <CallName who={lead} label={fullName(lead.name)} color={P.acc} round /> : null}
              mates={mates} onMates={openMates} onChecklist={kT && onChecklist ? onChecklist : null}
              due={(kT || kN) && dueCount > 0 && onMistakes ? { n: dueCount, onMistakes } : null} />
          );
        })()}
        {(() => {
          // Итоги месяца: часы до нормы, заработок, смены — медальонами, как табличка на главной
          const po = payOf(me), n = shiftsOf(me), h = hoursOf(me), en = effNorm(me), mode = me.rateMode || "hour";
          let peaks = 0;
          for (let d = 1; d <= DAYS; d++) if (shiftOf(plan[me.id]?.[d]) && lvlOf(d) === 3) peaks++;
          // сколько приносит одна смена — для «+… ₽ за 2 смены» (у оклада нет)
          const per = !po || mode === "month" ? 0 : mode === "shift" ? me.rate : (n > 0 ? Math.round(h / n) * me.rate : 0);
          const { cells, note } = staffMonthCells({ hours: h, norm: en, vac: en !== me.norm, pay: po ? { sum: po.sum, mode, note: po.note, per } : null,
            prev: prevPay[me.id] || 0, shifts: n, peaks, avg: n > 0 ? Math.max(1, Math.round(h / n)) : 12 });
          return <MonthMedals a11y={a11y} cells={cells} note={note} payMain={po ? <NumUp v={po.sum} /> : null} />;
        })()}
        <div data-lens-edge="" style={card} data-sched-month="">
          <div style={eyebrow}><span>Мой месяц</span>
            {/* v46: месяц календарём (по умолчанию) или прежним списком — выбор помнит устройство */}
            <span data-sched-viewtoggle="" data-lens-seg="flat" style={{ display:"inline-flex", padding:3, gap:2, borderRadius:999, flexShrink:0,
              border:`1px solid ${a11y ? pcolor("rgba(175,140,65,0.3)") : pcolor("rgba(150,112,42,0.3)")}`, background: a11y ? pcolor("rgba(120,90,30,0.08)") : "rgba(0,0,0,0.25)" }}>
              {[["cal", "месяц"], ["list", "списком"]].map(([kv, t]) => (
                <button key={kv} className="sa-btn" aria-pressed={calView === kv} data-lens-btn={calView === kv ? "tab" : undefined} onClick={() => { setCalView(kv); setWishRange(null); setDaySheet(0); vibrate("light"); }}
                  style={{ border:"none", cursor:"pointer", padding:"5px 12px", borderRadius:999, fontFamily:serif, fontSize: tsize(11.5, 12.5), letterSpacing:0, textTransform:"none",
                    background: calView === kv ? pcss`linear-gradient(180deg,#E4C88C,${GOLD})` : "transparent", color: calView === kv ? INK_DEEP : P.sub, fontWeight: calView === kv ? "bold" : "normal" }}>{t}</button>
              ))}
            </span>
          </div>
          {planDiff.length ? (
            <div style={{ fontSize:11, color:P.acc, margin:"0 0 8px" }}>✎ С прошлого визита изменились твои дни: {planDiff.join(", ")}</div>
          ) : null}
          {calView === "cal" ? (() => {
            // v46: весь месяц на одном экране — цвет клетки = смена и её время, солнце и ✕ — пожелания, волна — отпуск,
            // ⇄ — смену коллеги можно взять, точка — заметка ко дню; сегодня — в золотой рамке, прошедшие — бледнее.
            // Тап по дню — лист дня; в режиме «Отметить период» — начало и конец периода, как в «Моих пожеланиях».
            const todayD = (now.getFullYear() === Y && now.getMonth() === M) ? now.getDate() : 0;
            const offerDays = new Set(swaps.filter(w => w.status === "open" && String(w.from_staff) !== String(me.id)
              && (staff.find(q => String(q.id) === String(w.from_staff)) || {}).pos === me.pos && !shiftOf(plan[me.id]?.[w.day])).map(w => w.day));
            const used = new Set(); let anyWish = false, anyHard = false, anyVac = false, anyLate = false, anyClosed = false;
            for (let d = 1; d <= DAYS; d++) { const kk = plan[me.id]?.[d]; if (shiftOf(kk)) used.add(kk); if (wishOf(me.id, d)) anyWish = true; if (hardOf(me.id, d)) anyHard = true; if (onVac(me, d)) anyVac = true; if (lateOf(me.id, d)) anyLate = true; if (!shiftOf(kk) && closedOf(d)) anyClosed = true; }
            const calTap = (d) => {
              if (wishRange) { wishTap(d); return; }
              vibrate("light"); setSheetCall(null); setSheetMore(false); setDaySheet(d);
            };
            const cellBg = a11y ? "rgba(250,242,222,0.6)" : "rgba(255,250,238,0.025)", cellBd = a11y ? pcolor("rgba(150,112,40,0.25)") : pcolor("rgba(145,108,40,0.22)");
            const lg = { display:"inline-flex", alignItems:"center", gap:4 };
            return (
              <div data-sched-cal="" style={{ marginBottom:12 }}>
                <div style={{ display:"grid", gridTemplateColumns:"repeat(7, 1fr)", gap:4 }}>
                  {DOWL.map((w, wi) => <div key={w} style={{ ...labelStyle(tsize(11.5, 13.5)), color: wi >= 5 ? P.acc : P.sub, textAlign:"center", paddingBottom:2 }}>{w}</div>)}
                  {Array.from({ length: dow(1) }, (_, i) => <div key={"e" + i} />)}
                  {Array.from({ length: DAYS }, (_, i) => i + 1).map(d => {
                    const kk = plan[me.id]?.[d], sh = shiftOf(kk), col = sh ? colorOf(kk) : null;
                    const past = todayD && d < todayD, isT = d === todayD;
                    const wish = wishOf(me.id, d), hd = hardOf(me.id, d), vac = onVac(me, d), off = !sh && !vac && isDayOff(me, d);
                    const note = days[d]?.note || notes[d], offerHere = !sh && offerDays.has(d), selOn = wishRange ? wishSelOn(d) : false;
                    const fg = sh && col ? (a11y ? col.fgL : col.fg) : P.text;
                    const cl = !sh && closedOf(d);   // v214: заведение закрыто
                    const what = sh ? `${sh.name} ${sh.from}:00–${sh.to > 24 ? sh.to - 24 : sh.to}:00` : vac ? "отпуск" : cl ? "заведение закрыто" : wish ? "прошу выходной" : hd ? "не смогу выйти" : offerHere ? "смену коллеги можно взять" : "выходной";
                    return (
                      <button key={d} className="sa-btn" data-cal-day={d} data-cal-k={kk || ""} data-cal-sh={sh ? "" : undefined} data-cal-today={isT ? "" : undefined} onClick={() => calTap(d)}
                        aria-label={`${d} ${MONTHS_R[M]}, ${DOWF[dow(d)]}: ${what}${isT ? ", сегодня" : ""}`}
                        style={{ position:"relative", height:46, padding:0, borderRadius:10, cursor:"pointer", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:1,
                          opacity: past && !selOn ? 0.42 : 1,
                          background: selOn ? pcolor("rgba(214,178,102,0.3)") : sh && col ? (a11y ? col.bgL : col.bg) : offerHere ? pcolor("rgba(214,178,102,0.06)") : cellBg,
                          border:`1px ${offerHere ? "dashed" : "solid"} ${isT || selOn ? GOLD : sh && col ? (a11y ? col.bdL : col.bd) : offerHere ? pcolor("rgba(214,178,102,0.6)") : cellBd}`,
                          boxShadow: isT ? pcss("0 0 0 2px rgba(214,178,102,0.25), 0 0 12px rgba(214,178,102,0.35)") : "none" }}>
                        <span style={{ fontFamily:serif, fontSize:13.5, lineHeight:1, color: holOf(d) && !sh ? P.warn : fg, fontWeight: isT ? "bold" : "normal" }}>{d}</span>
                        {sh ? <span style={{ fontFamily:mono, fontSize: tsize(8.5, 9.5), lineHeight:1.1, color: fg, opacity:0.9 }}>{sh.from}–{sh.to > 24 ? sh.to - 24 : sh.to}</span>
                          : cl && !vac ? <span data-cal-closed={d} style={{ fontSize: tsize(8.5, 9.5), lineHeight:1, color:P.sub }}>закр.</span>
                          : wish ? <IcoSun size={11} color={P.acc} /> : hd ? <IcoBan size={11} color={P.warn} />
                          : vac ? <IcoWave size={11} color={a11y ? "#3C6E8F" : "#9CC7E0"} /> : offerHere ? <span style={{ fontSize:11, lineHeight:1, color:P.acc }}>⇄</span>
                          : off ? <span style={{ fontSize:10, lineHeight:1, color:P.sub }}>✕</span> : <span style={{ height:11 }} />}
                        {note ? <i style={{ position:"absolute", top:4, right:4, width:5, height:5, borderRadius:3, background:GOLD }} /> : null}
                        {lateOf(me.id, d) ? <span data-cal-late={d} aria-hidden="true" style={{ position:"absolute", top:2, left:3, lineHeight:0 }}><IcoLate size={10} color={P.warn} /></span> : null}
                      </button>
                    );
                  })}
                </div>
                <div style={{ display:"flex", flexWrap:"wrap", gap:"6px 11px", marginTop:11, fontSize: tsize(10, 11), color:P.sub, alignItems:"center" }}>
                  {(cfg.shifts || []).filter(s2 => used.has(s2.k)).map(s2 => { const c2 = colorOf(s2.k);
                    return <span key={s2.k} style={lg}><i style={{ width:10, height:10, borderRadius:3, display:"inline-block", background: a11y ? c2.bgL : c2.bg, border:`1px solid ${a11y ? c2.bdL : c2.bd}` }} />{s2.name}</span>; })}
                  {anyWish ? <span style={lg}><IcoSun size={10} color={P.acc} />прошу выходной</span> : null}
                  {anyHard ? <span style={lg}><IcoBan size={10} color={P.warn} />не смогу</span> : null}
                  {anyVac ? <span style={lg}><IcoWave size={10} color={a11y ? "#3C6E8F" : "#9CC7E0"} />отпуск</span> : null}
                  {offerDays.size ? <span style={lg}><span style={{ color:P.acc }}>⇄</span>можно взять</span> : null}
                  {anyLate ? <span style={lg}><IcoLate size={10} color={P.warn} />предупреждал(а) об опоздании</span> : null}
                  {anyClosed ? <span style={lg}><span style={{ fontSize:9, color:P.sub }}>закр.</span>заведение закрыто</span> : null}
                </div>
                <div style={{ fontSize:11, color: wishRange ? P.acc : P.sub, fontStyle:"italic", marginTop:8, lineHeight:1.5 }}>
                  {wishBusy ? wishBusy : wishRange ? (wishRange.from ? "Теперь тапни последний день периода" : "Тапни первый день периода")
                    : "Тапни день: кто с тобой, пожелание, обмен или заметка"}
                </div>
                {wishes !== false ? (
                  <div data-cal-wishes="" style={{ display:"flex", alignItems:"center", gap:8, flexWrap:"wrap", marginTop:10, paddingTop:10,
                    borderTop:`1px dashed ${a11y ? pcolor("rgba(120,90,30,0.25)") : "rgba(255,255,255,0.12)"}` }}>
                    <div style={{ flex:"1 1 170px", minWidth:0, fontSize:12.5, color:P.text, lineHeight:1.45 }}>
                      {wN || wH ? (<>Пожелания: {wN ? <b style={{ color:P.acc }}>{wN} просьб{wN === 1 ? "а" : wN < 5 ? "ы" : ""} о выходном</b> : null}
                        {wN && wH ? " · " : null}{wH ? <b style={{ color:P.warn }}>{wH} «не смогу»</b> : null}</>) : <span style={{ color:P.sub }}>Пожеланий пока нет</span>}
                      {wDl ? <div style={{ fontSize:11, color: wLate ? P.warn : P.sub, marginTop:2 }}>{wLate ? `Приём на этот месяц закрыт. Принимали до ${wDl} числа` : `Принимаем до ${wDl} числа, потом собираем график`}</div> : null}
                    </div>
                    <button className="sa-btn" disabled={wLate} data-lens-btn="soft" data-lens-hi={wishRange ? "" : undefined} onClick={() => { setWishRange(wishRange ? null : { from: 0, to: null }); vibrate("light"); }}
                      style={{ ...ghost, flex:"0 0 auto", fontSize:12.5, padding:"8px 12px", opacity: wLate ? .5 : 1, background: wishRange ? pcolor("rgba(214,178,102,0.16)") : "transparent",
                        color: a11y ? pcolor("#7A5A22") : GOLD, borderColor: a11y ? pcolor("rgba(122,90,34,0.5)") : GOLD + "66" }}>
                      {wishRange ? "Отмена периода" : "Отметить период"}</button>
                  </div>
                ) : null}
                {/* v99 (Доп. 412): смены в календаре телефона — подписка по личной ссылке */}
                {onCal ? (
                  <div data-cal-phone="" style={{ display:"flex", alignItems:"center", gap:8, flexWrap:"wrap", marginTop:10, paddingTop:10,
                    borderTop:`1px dashed ${a11y ? pcolor("rgba(120,90,30,0.25)") : "rgba(255,255,255,0.12)"}` }}>
                    <div style={{ flex:"1 1 170px", minWidth:0, fontSize:12.5, color:P.text, lineHeight:1.45 }}>Смены в календаре телефона
                      <div style={{ fontSize:11, color:P.sub, marginTop:2 }}>Подпишись, и они обновятся сами, когда меняется график</div></div>
                    <button className="sa-btn" onClick={() => { vibrate("light"); onCal(); }}
                      data-lens-btn="soft" style={{ ...ghost, flex:"0 0 auto", fontSize:12.5, padding:"8px 12px", color: a11y ? pcolor("#7A5A22") : GOLD, borderColor: a11y ? pcolor("rgba(122,90,34,0.5)") : GOLD + "66" }}>В календарь</button>
                  </div>
                ) : null}
              </div>
            );
          })() : null}
          {/* v97 (Доп. 410): смены в чате команды — что отдают, где ищут в смену и кто хочет поменяться (забрать и
              выйти можно прямо здесь, поменяться — в чате), свои предложения и «Отдать в чате» для своей смены */}
          {board ? (() => {
            const t0 = new Date();
            const isCur = t0.getFullYear() === Y && t0.getMonth() === M;
            const pastM = new Date(Y, M) < new Date(t0.getFullYear(), t0.getMonth());
            const td0 = isCur ? t0.getDate() : 1;
            const cur = boardRows(board, mkey);
            // открыт текущий месяц — и заявки на начало следующего (день словами со своим месяцем)
            const more = boardMore ? boardRows(boardMore.offers, boardMore.mk) : { mine: [], take: [] };
            const whenMore = (r) => { const y = +boardMore.mk.slice(0, 4), m0 = +boardMore.mk.slice(5, 7) - 1, dt = new Date(y, m0, r.day), q = shiftOf(r.k);
              return `${DOWL[(dt.getDay() + 6) % 7]}, ${r.day} ${MONTHS_R[m0]}` + (q ? ` · ${q.name} ${q.from}:00–${q.to > 24 ? q.to - 24 : q.to}:00` : ""); };
            const mine = [...cur.mine.map(r => ({ ...r, when: swapWhen(r.day, r.k), same: true })), ...more.mine.map(r => ({ ...r, when: whenMore(r), same: false }))];
            const take = [...cur.take.map(r => ({ ...r, when: swapWhen(r.day, r.k), same: true })), ...more.take.map(r => ({ ...r, when: whenMore(r), same: false }))];
            const myDays = [];
            if (!pastM) for (let d = td0; d <= DAYS; d++) if (shiftOf(plan[me.id]?.[d]) && !cur.mine.some(r => r.day === d)) myDays.push(d);
            if (!mine.length && !take.length && !myDays.length) return null;
            const dSel = myDays.includes(swapDay) ? swapDay : myDays[0];
            const goldPill = { padding:"5px 12px", borderRadius:999, cursor:"pointer", fontSize:11.5, fontWeight:"bold", whiteSpace:"nowrap",
              color:INK_DEEP, background:pcss`linear-gradient(180deg,#E4C88C,${GOLD})` };
            const ghostPill = { padding:"4px 11px", borderRadius:999, cursor:"pointer", fontSize:11.5, whiteSpace:"nowrap", color: a11y ? pcolor("#7A5A22") : GOLD,
              border:`1px solid ${a11y ? pcolor("rgba(122,90,34,0.5)") : GOLD + "66"}` };
            return (
              <div data-sched-chat="" style={{ margin:"0 0 12px", padding:"11px 13px", borderRadius:14,
                background: a11y ? "rgba(250,242,222,0.6)" : "rgba(255,250,238,0.035)",
                border:`1px solid ${a11y ? pcolor("rgba(150,112,40,0.3)") : pcolor("rgba(145,108,40,0.28)")}`,
                boxShadow: a11y ? "none" : "inset 0 0 16px rgba(255,248,230,0.06), inset 0 1px 0 rgba(255,255,255,0.09)" }}>
                <div style={{ ...labelStyle(11.5), color:P.sub, marginBottom:6 }}>Смены в чате команды</div>
                {mine.map(r => (
                  <div key={r.msg} data-sched-chat-mine={r.day} style={{ fontSize:12.5, color:P.text, marginTop:6, display:"flex", alignItems:"center", gap:8, flexWrap:"wrap" }}>
                    <span style={{ flex:"1 1 170px", minWidth:0 }}>{mineWho(r)} {r.when}. Ждём, кто {r.mode === "swap" ? "согласится" : "заберёт"}</span>
                    <span role="button" tabIndex={0} data-lens-btn="soft" onClick={() => toChat(r)} {...onActivate(() => toChat(r))} style={ghostPill}>В чат ›</span>
                  </div>
                ))}
                {take.map(r => (
                  <div key={r.msg} data-sched-chat-offer={r.mode} data-sched-chat-day={r.day} style={{ fontSize:12.5, color:P.text, marginTop:6, display:"flex", alignItems:"center", gap:8, flexWrap:"wrap" }}>
                    <span style={{ flex:"1 1 170px", minWidth:0 }}><b style={{ color:P.acc, fontWeight:"normal" }}>{boardWho(r)}</b> · {r.when}</span>
                    {r.mode === "swap"
                      ? <span role="button" tabIndex={0} data-sched-chat-swap={r.msg} data-lens-btn="soft" onClick={() => toChat(r)} {...onActivate(() => toChat(r))} style={ghostPill}>Поменяться ›</span>
                      : <span role="button" tabIndex={0} data-sched-chat-take={r.msg} data-lens-btn="main" onClick={() => boardTake(r, me.id, r.same)} {...onActivate(() => boardTake(r, me.id, r.same))}
                          style={{ ...goldPill, opacity: boardBusy && boardBusy !== r.msg ? .5 : 1 }}>{boardBusy === r.msg ? "Секунду…" : r.mode === "need" ? "Выйду" : "Забрать"}</span>}
                  </div>
                ))}
                {myDays.length ? (
                  <div style={{ display:"flex", alignItems:"center", gap:8, flexWrap:"wrap", marginTop: mine.length || take.length ? 10 : 0 }}>
                    <select value={dSel} onChange={e => setSwapDay(+e.target.value)} aria-label="Моя смена" data-lens-field=""
                      style={{ ...inp, padding:"6px 8px", fontSize:12.5 }}>
                      {myDays.map(d => <option key={d} value={d}>{d}-е · {shiftOf(plan[me.id][d]).name}</option>)}
                    </select>
                    <span role="button" tabIndex={0} data-sched-chat-give={dSel} data-lens-btn="main" onClick={() => { vibrate("light"); chat.open({ kind: "give", date: isoDay(mkey, dSel) }); }}
                      {...onActivate(() => chat.open({ kind: "give", date: isoDay(mkey, dSel) }))} style={goldPill}>Отдать в чате</span>
                    <span role="button" tabIndex={0} data-sched-chat-swapgo={dSel} data-lens-btn="soft" onClick={() => { vibrate("light"); chat.open({ kind: "swap", date: isoDay(mkey, dSel) }); }}
                      {...onActivate(() => chat.open({ kind: "swap", date: isoDay(mkey, dSel) }))} style={ghostPill}>Поменяться</span>
                  </div>
                ) : null}
                <div style={{ fontSize:11, color:P.sub, marginTop:8, lineHeight:1.45 }}>Забрал смену здесь или в чате, и она сразу в твоём графике. Руководитель видит каждую передачу.</div>
              </div>
            );
          })() : null}
          {/* Обмен сменами: предложить свою / взять чужую (сервер swaps). v97: с чатом — только заявки, начатые до чата */}
          {(() => {
            const t0 = new Date();
            const isCur = t0.getFullYear() === Y && t0.getMonth() === M;
            const td0 = isCur ? t0.getDate() : 1;
            const myAct = swaps.find(w => String(w.from_staff) === String(me.id));
            const mine = swaps.filter(w => String(w.to_staff) === String(me.id) && w.status === "taken");
            const offers = swaps.filter(w => w.status === "open" && String(w.from_staff) !== String(me.id)
              && (staff.find(q => String(q.id) === String(w.from_staff)) || {}).pos === me.pos
              && !shiftOf(plan[me.id]?.[w.day]));
            const myDays = [];
            if (!board) for (let d = td0; d <= DAYS; d++) if (shiftOf(plan[me.id]?.[d])) myDays.push(d);
            if (!myAct && !offers.length && !mine.length && !myDays.length) return null;
            // v46: день и смена словами (swapWhen) — «чт, 22 октября · День 12:00–20:00» вместо «22-е (Д)»
            const act = swapCall;
            return (
              <div style={{ margin:"0 0 12px", padding:"11px 13px", borderRadius:14,
                background: a11y ? "rgba(250,242,222,0.6)" : "rgba(255,250,238,0.035)",
                border:`1px solid ${a11y ? pcolor("rgba(150,112,40,0.3)") : pcolor("rgba(145,108,40,0.28)")}`,
                boxShadow: a11y ? "none" : "inset 0 0 16px rgba(255,248,230,0.06), inset 0 1px 0 rgba(255,255,255,0.09)" }}>
                <div style={{ ...labelStyle(11.5), color:P.sub, marginBottom:6 }}>Обмен сменами</div>
                {myAct ? (
                  <div style={{ fontSize:12.5, color:P.text, display:"flex", alignItems:"center", gap:8, flexWrap:"wrap" }}>
                    Ты отдаёшь смену {swapWhen(myAct.day, myAct.k)}{myAct.status === "taken" ? <>. Берёт <b style={{ color:P.acc }}>{myAct.to_name}</b>, ждём менеджера</> : ". Ждём желающих"}
                    <span onClick={() => act("swap_cancel", { p_id: myAct.id, p_staff: String(me.id) }, "Заявка отозвана")}
                      style={{ fontSize:11, color:P.warn, cursor:"pointer", textDecoration:"underline" }}>отозвать</span>
                  </div>
                ) : myDays.length ? (
                  <div style={{ display:"flex", alignItems:"center", gap:8, flexWrap:"wrap" }}>
                    <select value={swapDay || myDays[0]} onChange={e => setSwapDay(+e.target.value)}
                      style={{ ...inp, padding:"6px 8px", fontSize:12.5 }}>
                      {myDays.map(d => <option key={d} value={d}>{d}-е · {shiftOf(plan[me.id][d]).name}</option>)}
                    </select>
                    <span onClick={() => { const d = swapDay || myDays[0];
                      act("swap_create", { p_venue: venueKey, p_month: mkey, p_day: d, p_k: plan[me.id][d], p_staff: String(me.id), p_name: me.name }, "Предложение отправлено"); }}
                      style={{ padding:"5px 12px", borderRadius:999, cursor:"pointer", fontSize:11, fontWeight:"bold",
                        color:INK_DEEP, background:pcss`linear-gradient(180deg,#E4C88C,${GOLD})` }}>Предложить обмен</span>
                  </div>
                ) : null}
                {offers.map(w => (
                  <div key={w.id} style={{ fontSize:12.5, color:P.text, marginTop:6, display:"flex", alignItems:"center", gap:8, flexWrap:"wrap" }}>
                    <span><b style={{ color:P.acc }}>{w.from_name}</b> отдаёт смену · {swapWhen(w.day, w.k)}</span>
                    <span onClick={() => act("swap_take", { p_id: w.id, p_staff: String(me.id), p_name: me.name }, "Ты взял смену. Ждём менеджера")}
                      style={{ padding:"4px 11px", borderRadius:999, cursor:"pointer", fontSize:11, fontWeight:"bold",
                        color:INK_DEEP, background:pcss`linear-gradient(180deg,#E4C88C,${GOLD})` }}>Возьму</span>
                  </div>
                ))}
                {mine.map(w => (
                  <div key={w.id} style={{ fontSize:12.5, color:P.text, marginTop:6 }}>
                    Ты берёшь смену {swapWhen(w.day, w.k)} у {w.from_name}, ждём менеджера{" "}
                    <span onClick={() => act("swap_cancel", { p_id: w.id, p_staff: String(me.id) }, "Отклик снят")}
                      style={{ fontSize:11, color:P.warn, cursor:"pointer", textDecoration:"underline" }}>передумал</span>
                  </div>
                ))}
              </div>
            );
          })()}
          {/* Мост «график → обучение и чек-листы» (повтор перед сменой и чек-лист смены) — с v46 в карточке
              ближайшей смены наверху (ShiftHero): те же условия, те же переходы. */}
          {(() => {
            // Контакты «на связи»: раньше телефоны жили только в настройках
            // и у старшего смены — сотрудник их не видел (замечание владельца)
            const bosses = staff.filter(x => x.phone && x.id !== me.id);
            if (!bosses.length) return null;
            // Компактно (замечание владельца: 15 капсул грузили экран):
            // свёрнуто в одну строку-кнопку, список раскрывается по тапу
            return (
              <div style={{ margin: calView === "list" ? "0 0 10px" : 0, paddingBottom: calView === "list" ? 9 : 0,
                borderBottom: calView === "list" ? `1px dashed ${a11y ? pcolor("rgba(120,90,30,0.25)") : "rgba(255,255,255,0.12)"}` : "none" }}>
                <span onClick={() => setContactsOpen(o => !o)} {...onActivate(() => setContactsOpen(o => !o))}
                  style={{ display:"inline-flex", alignItems:"center", gap:6, cursor:"pointer",
                    padding:"4px 11px", borderRadius:999, fontSize:11, color:P.acc,
                    background: a11y ? "rgba(250,242,222,0.6)" : pcolor("rgba(200,169,110,0.08)"),
                    border:`1px solid ${GOLD}44`, WebkitTapHighlightColor:"transparent" }}>
                  <IcoPhone size={11} color={P.acc} />
                  на связи · {bosses.length}
                  <span style={{ fontSize:12.5, transform: contactsOpen ? "rotate(90deg)" : "none",
                    transition:"transform .25s", display:"inline-block" }}>›</span>
                </span>
                {contactsOpen ? (
                <div style={{ display:"flex", alignItems:"baseline", gap:6, flexWrap:"wrap", marginTop:8 }}>
                {bosses.map(b => (
                  <span key={b.id} style={{ fontSize:12.5 }}>
                    <CallName who={b} label={b.name} color={P.acc} />
                  </span>
                ))}
              </div>
                ) : null}
              </div>
            );
          })()}
          {/* ── Пожелания на месяц одной сеткой ──────────────────────────
              Кнопки «Попросить выходной» и «Не смогу выйти» существовали и
              раньше, но лежали ВНУТРИ раскрытого дня: чтобы отметить отпуск
              с 10 по 20, человек делал двадцать два касания. Проще было
              написать менеджеру — и все так и делали, а менеджер вбивал
              руками. Здесь весь месяц на одном экране, период — двумя тапами. */}
          {hint ? (() => {
            const steps = hintsFor("sched_staff");
            const last = hintStep >= steps.length - 1;
            return (
              <HintBubble a11y={a11y} text={steps[hintStep]} arrow="down"
                step={hintStep + 1} total={steps.length}
                onNext={last ? null : () => setHintStep(v => v + 1)}
                onClose={hintDone} style={{ margin:"4px 0 6px" }} />
            );
          })() : null}
          {wishes !== false && calView === "list" ? (() => {
            // v46: в виде «месяц» пожелания отмечаются в календаре; здесь — вид «списком», как был
            const dl = wDl, late = wLate, nWish = wN, nHard = wH;
            const lead = dow(1);                       // сколько пустых клеток до 1-го числа
            const cellState = wishCell, sel = wishSelOn, tap = wishTap;
            return (
              <div className={hint && hintStep === 1 ? "sa-pulse" : undefined} data-wish-card=""
                ref={(el) => { if (el && startWish && !wishScrolled.current) { wishScrolled.current = true; setTimeout(() => { try { el.scrollIntoView({ block: "start", behavior: "smooth" }); } catch (e) {} }, 300); } }}
                data-lens-edge="" style={{ ...card, marginTop: 12, padding: 14 }}>
                <div style={{ display:"flex", alignItems:"baseline", justifyContent:"space-between", gap:8 }}>
                  <div style={{ ...eyebrow, color:P.sub }}>Мои пожелания · {MONTHS_N[M].toLowerCase()}</div>
                  <button className="sa-btn" onClick={() => { setWishOpen(o => !o); setWishRange(null); vibrate("light"); }}
                    style={{ background:"transparent", border:"none", color:P.acc, fontSize:12.5, cursor:"pointer", padding:0 }}>
                    {wishOpen ? "свернуть" : "открыть"}
                  </button>
                </div>
                <div style={{ fontSize:12.5, color:P.text, marginTop:4 }}>
                  {nWish || nHard ? (
                    <>Отмечено: {nWish ? <b style={{ color:P.acc }}>{nWish} просьб{nWish === 1 ? "а" : nWish < 5 ? "ы" : ""} о выходном</b> : null}
                      {nWish && nHard ? " · " : null}
                      {nHard ? <b style={{ color:P.warn }}>{nHard} «не смогу»</b> : null}</>
                  ) : <span style={{ color:P.sub }}>Пока ничего не отмечено</span>}
                </div>
                {dl ? (
                  <div style={{ fontSize:11, color: late ? P.warn : P.sub, marginTop:2 }}>
                    {late ? `Приём на этот месяц закрыт. Принимали до ${dl} числа`
                          : `Принимаем до ${dl} числа, потом собираем график`}
                  </div>
                ) : null}
                {wishOpen ? (
                  <>
                    <div style={{ display:"flex", gap:6, margin:"11px 0 9px" }}>
                      <button className="sa-btn" disabled={late} data-lens-btn="soft" data-lens-hi={wishRange ? "" : undefined}
                        onClick={() => { setWishRange(wishRange ? null : { from: 0, to: null }); vibrate("light"); }}
                        style={{ ...ghost, flex:1, fontSize:12.5, padding:"8px 10px", opacity: late ? .5 : 1,
                          background: wishRange ? pcolor("rgba(214,178,102,0.16)") : "transparent" }}>
                        {wishRange ? "Отмена периода" : "Отметить период"}
                      </button>
                    </div>
                    <div style={{ fontSize:11, color:P.sub, marginBottom:8, lineHeight:1.5 }}>
                      {wishBusy ? wishBusy
                        : wishRange ? (wishRange.from ? "Теперь тапни последний день периода" : "Тапни первый день периода")
                        : "Тапни день и выбери, что отметить"}
                    </div>
                    <div style={{ display:"grid", gridTemplateColumns:"repeat(7, 1fr)", gap:4 }}>
                      {DOWL.map(w => (
                        <div key={w} style={{ ...labelStyle(11.5), color:P.sub, textAlign:"center", paddingBottom:2 }}>{w}</div>
                      ))}
                      {Array.from({ length: lead }, (_, i) => <div key={"e" + i} />)}
                      {Array.from({ length: DAYS }, (_, i) => i + 1).map(d => {
                        const st = cellState(d), on = sel(d);
                        const tone = {
                          wish:  { bg:pcolor("rgba(214,178,102,0.18)"), bd:GOLD, fg:P.acc },
                          hard:  { bg:"rgba(224,120,120,0.14)", bd:"rgba(224,120,120,0.55)", fg:P.warn },
                          shift: { bg: a11y ? pcolor("rgba(120,90,30,0.10)") : "rgba(255,255,255,0.05)", bd:"transparent", fg:P.sub },
                          vac:   { bg:"rgba(120,170,200,0.12)", bd:"transparent", fg:P.sub },
                          off:   { bg:"transparent", bd:"transparent", fg:P.sub },
                          past:  { bg:"transparent", bd:"transparent", fg:P.sub },
                          free:  { bg: a11y ? "rgba(250,242,222,0.6)" : "rgba(255,250,238,0.035)",
                                   bd: a11y ? pcolor("rgba(150,112,40,0.28)") : pcolor("rgba(145,108,40,0.26)"), fg:P.text },
                        }[st];
                        return (
                          <button key={d} className="sa-btn" onClick={() => tap(d)}
                            style={{ aspectRatio:"1 / 1", borderRadius:9, cursor:"pointer", padding:0,
                              display:"grid", placeItems:"center", position:"relative",
                              opacity: st === "past" ? .35 : 1,
                              background: on ? pcolor("rgba(214,178,102,0.3)") : tone.bg,
                              border:`1px solid ${on ? GOLD : tone.bd}`,
                              boxShadow: st === "free" || st === "wish" || st === "hard"
                                ? (a11y ? "inset 0 0 10px rgba(255,255,255,0.5)" : "inset 0 0 9px rgba(255,248,230,0.05)")
                                : "none",
                              color: tone.fg, fontSize:12.5, fontFamily:serif }}>
                            {d}
                            {st === "wish" ? <span style={{ position:"absolute", bottom:2, fontSize:9, lineHeight:1, color:P.acc }}>●</span> : null}
                            {st === "hard" ? <span style={{ position:"absolute", bottom:2, fontSize:9, lineHeight:1, color:P.warn }}>✕</span> : null}
                            {st === "shift" ? <span style={{ position:"absolute", bottom:2, fontSize:9, lineHeight:1, color:P.sub }}>·</span> : null}
                          </button>
                        );
                      })}
                    </div>
                    <div style={{ display:"flex", flexWrap:"wrap", gap:10, marginTop:10, fontSize:9, color:P.sub }}>
                      <span><span style={{ color:P.acc }}>●</span> прошу выходной</span>
                      <span><span style={{ color:P.warn }}>✕</span> не смогу</span>
                      <span><span style={{ color:P.sub }}>·</span> уже смена</span>
                    </div>
                  </>
                ) : null}
              </div>
            );
          })() : null}
          {msg ? (
            <div style={{ textAlign:"center", fontSize:12.5, color:P.acc, margin:"10px 0 0", lineHeight:1.5 }}>{msg}</div>
          ) : null}
          {wishAsk ? (() => {
            const { from, to } = wishAsk, lo = Math.min(from, to), hi = Math.max(from, to);
            const one = lo === hi;
            const title = one ? `${lo} ${MONTHS_R[M]}` : `${lo}–${hi} ${MONTHS_R[M]} · ${hi - lo + 1} дн.`;
            const curWish = one && wishOf(me.id, lo), curHard = one && hardOf(me.id, lo);
            const row = (on, warn) => ({ display:"flex", alignItems:"center", gap:10, width:"100%", boxSizing:"border-box",
              padding:"11px 12px", borderRadius:12, cursor:"pointer", textAlign:"left", marginTop:6,
              background: on ? (warn ? "rgba(224,120,120,0.14)" : pcolor("rgba(214,178,102,0.16)"))
                            : (a11y ? "rgba(250,242,222,0.6)" : "rgba(255,250,238,0.035)"),
              border:`1px solid ${on ? (warn ? "rgba(224,120,120,0.55)" : GOLD) : (a11y ? pcolor("rgba(150,112,40,0.3)") : pcolor("rgba(145,108,40,0.28)"))}`,
              borderTop:`1px solid ${on ? (warn ? "rgba(224,120,120,0.6)" : GOLD) : (a11y ? pcolor("rgba(175,135,50,0.4)") : pcolor("rgba(210,168,65,0.32)"))}`,
              boxShadow: a11y ? "inset 0 0 18px rgba(255,255,255,0.5), inset 0 1px 0 rgba(255,255,255,0.9)"
                              : "inset 0 0 16px rgba(255,248,230,0.06), inset 0 1px 0 rgba(255,255,255,0.09)" });
            const go = async (kind, on) => { setWishAsk(null); await setWishRangeApply(me, lo, hi, kind, on); };
            return (
              <div onClick={() => setWishAsk(null)} style={{ position:"fixed", inset:0, zIndex:60, background:"rgba(0,0,0,0.45)", display:"flex", alignItems:"flex-end", justifyContent:"center" }}>
                <div onClick={e => e.stopPropagation()} className="sa-fadein" style={{ width:"calc(100% - 24px)", maxWidth:440,
                  margin:"0 12px calc(20px + env(safe-area-inset-bottom, 0px))", borderRadius:18, padding:16,
                  background: a11y
                    ? "linear-gradient(180deg,rgba(255,252,244,0.99),rgba(248,240,220,0.99))"
                    : bsurf("linear-gradient(180deg,rgba(38,29,15,0.985),rgba(22,17,8,0.99))"),
                  border:`1px solid ${a11y ? pcolor("rgba(150,112,40,0.34)") : pcolor("rgba(145,108,40,0.34)")}`,
                  borderTop:`1px solid ${a11y ? pcolor("rgba(175,135,50,0.45)") : pcolor("rgba(210,168,65,0.38)")}`,
                  boxShadow: a11y
                    ? pcss("inset 0 0 26px rgba(255,255,255,0.6), inset 0 1px 0 rgba(255,255,255,0.95), 0 -6px 26px rgba(90,66,20,0.16)")
                    : "inset 0 0 22px rgba(255,248,230,0.055), inset 0 1px 0 rgba(255,255,255,0.10), 0 -6px 26px rgba(0,0,0,0.5)" }}>
                  <div style={{ ...labelStyle(11.5), color:P.acc }}>что отметить</div>
                  <div style={{ fontFamily:serif, fontSize:18, color:P.text, marginTop:2 }}>{title}</div>
                  <button className="sa-btn" style={row(curWish, false)} onClick={() => go("off", !curWish)}>
                    <IcoSun size={16} />
                    <span style={{ flex:1, minWidth:0 }}>
                      <span style={{ display:"block", fontFamily:serif, fontSize:14, color:P.text }}>
                        {curWish ? "Отозвать просьбу о выходном" : "Прошу выходной"}</span>
                      <span style={{ display:"block", fontSize:11, color:P.sub }}>мягкая просьба: учтут, если получится</span>
                    </span>
                  </button>
                  {wishesV2 ? (
                    <button className="sa-btn" style={row(curHard, true)} onClick={() => go("hard", !curHard)}>
                      <IcoBan size={16} color={P.warn} />
                      <span style={{ flex:1, minWidth:0 }}>
                        <span style={{ display:"block", fontFamily:serif, fontSize:14, color:P.text }}>
                          {curHard ? "Снять «не смогу выйти»" : "Не смогу выйти"}</span>
                        <span style={{ display:"block", fontSize:11, color:P.sub }}>
                          смену точно не поставят{one ? (() => { const c = hardCapacity(lo, me); return c.maxHard ? ` · мест на день: ${c.left}` : " · мест на этот день нет"; })() : ", но места на день ограничены"}</span>
                      </span>
                    </button>
                  ) : null}
                  {(curWish || curHard) && one ? (
                    <button className="sa-btn" data-lens-btn="soft" style={{ ...ghost, width:"100%", boxSizing:"border-box", marginTop:8, fontSize:12.5, padding:"9px 10px" }}
                      onClick={() => go(curHard ? "hard" : "off", false)}>Убрать отметку</button>
                  ) : null}
                  <div style={{ fontSize:11, color:P.sub, marginTop:10, fontStyle:"italic", lineHeight:1.5 }}>
                    Дни, где уже стоит смена, отпуск или постоянный выходной, пропускаются: их менять не нужно.
                  </div>
                </div>
              </div>
            );
          })() : null}
          {/* v46: лист дня по тапу в календаре — всё, что раньше раскрывалось в строке списка: смена и старший,
              кто с тобой (лицами по времени прихода, тап — звонок), кто отдыхает (своя позиция первой), заметка,
              факт часов, а ещё «Отдать смену» / «Возьму» (обмен) и «Прошу выходной» / «Не смогу выйти». */}
          {daySheet && calView === "cal" ? (() => {
            const d = daySheet;
            const kk = plan[me.id]?.[d], sh = shiftOf(kk), vac = onVac(me, d), off = !sh && !vac && isDayOff(me, d);
            const isCurM = now.getFullYear() === Y && now.getMonth() === M, todayD = isCurM ? now.getDate() : 0;
            const pastM = new Date(Y, M) < new Date(now.getFullYear(), now.getMonth());
            const canSwap = !pastM && (!isCurM || d >= todayD);
            const lead = sh ? leadObj(d) : null;
            const mates = sh ? staff.filter(x => x.id !== me.id && shiftOf(plan[x.id]?.[d])) : [];
            const byFrom = {}; mates.forEach(x => { const q = shiftOf(plan[x.id][d]); (byFrom[q.from] = byFrom[q.from] || []).push(x); });
            const rest = staff.filter(x => x.id !== me.id && !shiftOf(plan[x.id]?.[d]) && !onVac(x, d));
            const restMine = rest.filter(x => x.pos === me.pos), restOther = rest.filter(x => x.pos !== me.pos);
            const myAct = swaps.find(w => String(w.from_staff) === String(me.id));
            const offer = swaps.find(w => w.status === "open" && w.day === d && String(w.from_staff) !== String(me.id)
              && (staff.find(q => String(q.id) === String(w.from_staff)) || {}).pos === me.pos);
            const taking = swaps.find(w => w.day === d && String(w.to_staff) === String(me.id) && w.status === "taken");
            // v97: смены этого дня в чате команды — своя (ждёт) и что можно забрать, выйти или поменяться
            const cb = board ? boardRows(board, mkey) : null;
            const chatMine = cb ? cb.mine.find(r => r.day === d) : null;
            const chatTake = cb ? cb.take.filter(r => r.day === d) : [];
            const pp = palette(a11y);
            const lab = { ...labelStyle(tsize(11.5, 13)), color:P.sub };   // v73: подписи листа — курсивом, не капсом
            const ink = a11y ? pcolor("#7A5A22") : GOLD;   // светлая тема: тёмное золото — светлое на кремовом не читалось
            const act2 = { ...ghost, flex:"1 1 46%", boxSizing:"border-box", padding:"10px 8px", fontSize:12.5, color: ink, borderColor: a11y ? pcolor("rgba(122,90,34,0.5)") : GOLD + "66" };
            const goldBtn = { ...btn, flex:"1 1 46%", boxSizing:"border-box", padding:"10px 8px", fontSize:12.5 };
            const face = (x) => {
              const xs = shiftOf(plan[x.id][d]), c2 = colorOf(plan[x.id][d]), isLead = lead && lead.id === x.id, on = sheetCall === x.id;
              return (
                <div key={x.id} data-sheet-face={x.id} onClick={() => { setSheetCall(on ? null : x.id); vibrate("light"); }} {...onActivate(() => setSheetCall(on ? null : x.id))}
                  style={{ width:56, textAlign:"center", cursor:"pointer", borderRadius:12, padding:"3px 0", background: on ? pcolor("rgba(214,178,102,0.12)") : "transparent" }}>
                  <div style={{ position:"relative", width:36, margin:"0 auto 4px" }}>
                    <div style={{ position:"relative", width:36, height:36, borderRadius:"50%", display:"grid", placeItems:"center", fontFamily:serif, fontSize:12.5, color:P.text,
                      background: isLead ? pcss("linear-gradient(180deg,rgba(214,178,102,0.26),rgba(214,178,102,0.10))") : (a11y ? "rgba(250,242,222,0.85)" : "linear-gradient(180deg,rgba(255,250,238,0.09),rgba(255,250,238,0.03))"),
                      border:`1px solid ${isLead ? GOLD : (a11y ? pcolor("rgba(150,112,40,0.42)") : pcolor("rgba(145,108,40,0.42)"))}`, boxShadow: isLead ? pcss("0 0 0 3px rgba(214,178,102,0.16)") : "inset 0 1px 0 rgba(255,255,255,0.12)" }}>
                      {initialsOf(x.name)}<FaceImg who={{ full: x.name }} /></div>
                    {c2 ? <span style={{ position:"absolute", right:-3, bottom:-2, width:15, height:15, borderRadius:5, display:"grid", placeItems:"center", fontFamily:mono, fontSize:8.5,
                      color: a11y ? c2.fgL : c2.fg, background: a11y ? c2.bgL : bsurf("#2A1F0E"), border:`1px solid ${a11y ? c2.bdL : c2.bd}` }}>{xs.k}</span> : null}
                  </div>
                  <div style={{ fontSize:11, color:P.text, lineHeight:1.2, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{x.name.split(" ")[1] || x.name}</div>
                  <div style={{ fontSize: tsize(9, 10), color: on ? P.acc : P.sub }}>{isLead ? "старший" : posName(x.pos).toLowerCase()}</div>
                </div>
              );
            };
            const callW = sheetCall ? staff.find(q => String(q.id) === String(sheetCall)) : null;
            return (
              <div onClick={() => setDaySheet(0)} style={{ position:"fixed", inset:0, zIndex:60, background:"rgba(0,0,0,0.45)", display:"flex", alignItems:"flex-end", justifyContent:"center" }}>
                <div data-day-sheet={d} onClick={e => e.stopPropagation()} className="sa-fadein" style={{ width:"calc(100% - 20px)", maxWidth:440, boxSizing:"border-box",
                  margin:"0 10px calc(14px + env(safe-area-inset-bottom, 0px))", borderRadius:20, padding:"8px 16px 16px", maxHeight:"84vh", overflowY:"auto",
                  background: a11y ? lsurf("sheet", "linear-gradient(180deg,rgba(255,252,244,0.99),rgba(248,240,220,0.99))") : bsurf("linear-gradient(180deg,rgba(38,29,15,0.985),rgba(22,17,8,0.99))"),
                  border:`1px solid ${a11y ? pcolor("rgba(150,112,40,0.34)") : pcolor("rgba(145,108,40,0.34)")}`, borderTop:`1px solid ${a11y ? pcolor("rgba(175,135,50,0.45)") : pcolor("rgba(210,168,65,0.38)")}`,
                  boxShadow: a11y ? pcss("inset 0 0 26px rgba(255,255,255,0.6), 0 -6px 26px rgba(90,66,20,0.16)") : "inset 0 0 22px rgba(255,248,230,0.055), inset 0 1px 0 rgba(255,255,255,0.10), 0 -6px 26px rgba(0,0,0,0.5)" }}>
                  <div style={{ width:38, height:4, borderRadius:2, background: a11y ? pcolor("rgba(120,90,30,0.25)") : "rgba(255,255,255,0.18)", margin:"0 auto 12px" }} />
                  <div style={{ display:"flex", gap:13, alignItems:"center" }}>
                    <CalendarPage day={d} p={pp} a11y={a11y} off={!sh} w={40} h={44} />
                    <div style={{ flex:1, minWidth:0 }}>
                      <div style={{ ...lab, color:P.acc }}>{upFirst(DOWL[dow(d)])} · {d} {MONTHS_R[M]}{d === todayD ? " · сегодня" : ""}</div>
                      <div style={{ fontFamily:serif, fontSize:19, marginTop:2, color:P.text }}>
                        {sh ? <>{sh.name} <span style={{ fontFamily:ACCENT_SERIF, fontWeight:700, color:pp.gold, whiteSpace:"nowrap" }}>{sh.from}:00–{sh.to > 24 ? sh.to - 24 : sh.to}:00</span></>
                          : vac ? <>Отпуск <IcoWave size={15} color={P.acc} dy={-2} /></> : "Выходной"}
                      </div>
                      <div style={{ fontSize:11.5, color:P.sub, marginTop:1 }}>
                        {sh ? <>{len(sh)} ч{lead ? <> · старший: {fullName(lead.name)}</> : null}</> : holName(d) || (off ? "постоянный выходной" : "")}
                      </div>
                    </div>
                  </div>
                  {days[d]?.note ? <div style={{ fontSize:12.5, color:P.acc, marginTop:10 }}>✎ {days[d].note}</div> : null}
                  {sh ? (<>
                    <div style={{ ...lab, margin:"14px 0 8px" }}>С тобой в смене · {mates.length}</div>
                    {!mates.length ? <div style={{ fontSize:12.5, color:P.sub }}>Больше никого. Держишь оборону в одиночку</div> : null}
                    {Object.keys(byFrom).map(Number).sort((a, b) => a - b).map(f => (
                      <div key={f} style={{ display:"flex", gap:6, marginBottom:6 }}>
                        <span style={{ flex:"0 0 48px", fontFamily:mono, fontSize:10, whiteSpace:"nowrap", paddingTop:12,
                          color: (() => { const c2 = colorOf(plan[byFrom[f][0].id][d]); return c2 ? (a11y ? c2.fgL : c2.fg) : P.sub; })() }}>с {f}:00</span>
                        <div style={{ flex:1, display:"flex", flexWrap:"wrap", gap:"6px 2px" }}>{byFrom[f].map(face)}</div>
                      </div>
                    ))}
                    {callW ? (
                      <div data-sheet-call="" style={{ display:"flex", alignItems:"center", gap:8, flexWrap:"wrap", margin:"2px 0 4px", padding:"8px 11px", borderRadius:12, fontSize:12.5,
                        background: a11y ? "rgba(250,242,222,0.7)" : "rgba(255,250,238,0.04)", border:`1px solid ${a11y ? pcolor("rgba(150,112,40,0.3)") : pcolor("rgba(145,108,40,0.3)")}` }}>
                        {/* v160 (Доп. 485): кружок коллеги выше выбирает его (по нажатию — эта строка), а здесь его фото: нажал — крупно */}
                        <FaceChip who={{ full: callW.name }} size={34} sub={posName(callW.pos)} />
                        <span style={{ color:P.text }}>{callW.name}</span>
                        {callW.phone ? <CallName who={callW} label="позвонить" color={P.acc} /> : <span style={{ color:P.sub }}>· телефона нет в графике</span>}
                      </div>
                    ) : null}
                  </>) : null}
                  {rest.length ? (<>
                    <div style={{ ...lab, margin:"12px 0 6px" }}>Отдыхают, можно попросить подменить</div>
                    {restMine.length ? (
                      <div style={{ display:"flex", gap:8, fontSize:12.5, lineHeight:1.7 }}>
                        <span style={{ flex:"0 0 84px", color:P.sub }}>{posName(me.pos)}</span>
                        <span style={{ flex:1, color:P.text }}>{restMine.map((x, xi) => <span key={x.id}>{xi ? ", " : ""}<CallName who={x} label={fullName(x.name)} color={P.text} /></span>)}</span>
                      </div>
                    ) : null}
                    {restOther.length && !sheetMore ? (
                      <span onClick={() => { setSheetMore(true); vibrate("light"); }} {...onActivate(() => setSheetMore(true))}
                        style={{ display:"inline-block", fontSize:12.5, color:P.acc, cursor:"pointer", marginTop:2 }}>ещё {restOther.length} из других позиций ›</span>
                    ) : null}
                    {sheetMore ? POS.filter(q => q.id !== me.pos).map(({ id: pos, t }) => {
                      const list = restOther.filter(x => x.pos === pos);
                      if (!list.length) return null;
                      return (
                        <div key={pos} style={{ display:"flex", gap:8, fontSize:12.5, lineHeight:1.7, opacity:0.85 }}>
                          <span style={{ flex:"0 0 84px", color:P.sub }}>{t}</span>
                          <span style={{ flex:1, color:P.text }}>{list.map((x, xi) => <span key={x.id}>{xi ? ", " : ""}<CallName who={x} label={fullName(x.name)} color={P.text} /></span>)}</span>
                        </div>
                      );
                    }) : null}
                  </>) : null}
                  {/* обмен и пожелания этого дня; v97: с чатом команды — «Отдать / Поменяться в чате» и «Забрать / Выйду» */}
                  <div style={{ display:"flex", gap:8, flexWrap:"wrap", marginTop:14 }}>
                    {board && sh && canSwap && !(myAct && myAct.day === d) ? (chatMine ? (
                      <div data-sheet-chatmine="" style={{ flex:"1 1 100%", display:"flex", alignItems:"center", gap:8, flexWrap:"wrap", fontSize:12.5, color:P.text }}>
                        <span style={{ flex:"1 1 170px" }}>{chatMine.mode === "swap" ? "Ты предлагаешь обмен этой смены" : "Ты отдаёшь эту смену"} в чате. Ждём, кто {chatMine.mode === "swap" ? "согласится" : "заберёт"}</span>
                        <button className="sa-btn" style={{ ...act2, flex:"0 0 auto", padding:"9px 14px" }} onClick={() => { setDaySheet(0); toChat(chatMine); }}>Открыть в чате</button>
                      </div>
                    ) : (<>
                      <button className="sa-btn" data-sheet-chatgive="" data-lens-btn="soft" style={act2} onClick={() => { setDaySheet(0); vibrate("light"); chat.open({ kind: "give", date: isoDay(mkey, d) }); }}>Отдать в чате</button>
                      <button className="sa-btn" data-sheet-chatswap="" data-lens-btn="soft" style={act2} onClick={() => { setDaySheet(0); vibrate("light"); chat.open({ kind: "swap", date: isoDay(mkey, d) }); }}>Поменяться в чате</button>
                    </>)) : null}
                    {board && !sh && canSwap ? chatTake.map(r => (
                      <div key={r.msg} data-sheet-chattake={r.mode} style={{ flex:"1 1 100%", display:"flex", alignItems:"center", gap:8, flexWrap:"wrap" }}>
                        <span style={{ flex:"1 1 160px", fontSize:12.5, color:P.text }}><b style={{ color:P.acc, fontWeight:"normal" }}>{boardWho(r)}</b> · {swapWhen(r.day, r.k).split(" · ")[1] || ""}</span>
                        {r.mode === "swap"
                          ? <button className="sa-btn" style={{ ...act2, flex:"0 0 auto", padding:"9px 14px" }} onClick={() => { setDaySheet(0); toChat(r); }}>Поменяться ›</button>
                          : <button className="sa-btn" style={{ ...goldBtn, flex:"0 0 auto", padding:"9px 16px" }} disabled={!!boardBusy} onClick={() => boardTake(r, me.id)}>
                              {boardBusy === r.msg ? "Секунду…" : r.mode === "need" ? "Выйду" : "Забрать"}</button>}
                      </div>
                    )) : null}
                    {sh && canSwap && (!board || (myAct && myAct.day === d)) ? (myAct && myAct.day === d ? (
                      <div style={{ flex:"1 1 100%", fontSize:12.5, color:P.text }}>
                        Ты отдаёшь эту смену{myAct.status === "taken" ? <>. Берёт <b style={{ color:P.acc }}>{myAct.to_name}</b>, ждём менеджера</> : ". Ждём желающих"}{" "}
                        <span onClick={() => swapCall("swap_cancel", { p_id: myAct.id, p_staff: String(me.id) }, "Заявка отозвана")} {...onActivate(() => swapCall("swap_cancel", { p_id: myAct.id, p_staff: String(me.id) }, "Заявка отозвана"))}
                          style={{ fontSize:11.5, color:P.warn, cursor:"pointer", textDecoration:"underline" }}>отозвать</span>
                      </div>
                    ) : myAct ? (
                      <div style={{ flex:"1 1 100%", fontSize:11.5, color:P.sub, fontStyle:"italic" }}>Ты уже отдаёшь смену {swapWhen(myAct.day, myAct.k)}. Сначала отзови ту заявку</div>
                    ) : (
                      <button className="sa-btn" data-sheet-giveaway="" data-lens-btn="soft" style={act2}
                        onClick={() => swapCall("swap_create", { p_venue: venueKey, p_month: mkey, p_day: d, p_k: kk, p_staff: String(me.id), p_name: me.name }, "Предложение отправлено")}>⇄ Отдать смену</button>
                    )) : null}
                    {!sh && taking ? (
                      <div style={{ flex:"1 1 100%", fontSize:12.5, color:P.text }}>
                        Ты берёшь эту смену у {taking.from_name}, ждём менеджера{" "}
                        <span onClick={() => swapCall("swap_cancel", { p_id: taking.id, p_staff: String(me.id) }, "Отклик снят")} {...onActivate(() => swapCall("swap_cancel", { p_id: taking.id, p_staff: String(me.id) }, "Отклик снят"))}
                          style={{ fontSize:11.5, color:P.warn, cursor:"pointer", textDecoration:"underline" }}>передумал</span>
                      </div>
                    ) : !sh && offer && canSwap ? (
                      <div style={{ flex:"1 1 100%", display:"flex", alignItems:"center", gap:8, flexWrap:"wrap" }}>
                        <span style={{ flex:"1 1 160px", fontSize:12.5, color:P.text }}><b style={{ color:P.acc }}>{offer.from_name}</b> отдаёт эту смену · {swapWhen(offer.day, offer.k).split(" · ")[1] || ""}</span>
                        <button className="sa-btn" data-sheet-take="" style={{ ...goldBtn, flex:"0 0 auto", padding:"9px 16px" }}
                          onClick={() => swapCall("swap_take", { p_id: offer.id, p_staff: String(me.id), p_name: me.name }, "Ты взял смену. Ждём менеджера")}>Возьму</button>
                      </div>
                    ) : null}
                    {!sh && !vac && !off && d >= frozenBefore() ? (wishes === false ? (
                      <div style={{ flex:"1 1 100%", fontSize:11, color:P.sub, fontStyle:"italic" }}>
                        Просьбы о выходных пока не включены. Менеджеру нужно применить SQL-файл schedule-wishes.sql в Supabase
                      </div>
                    ) : (<>
                      <button className="sa-btn" data-sheet-wish="" disabled={wishes === null || wLate} onClick={() => setWish(me.id, d, !wishOf(me.id, d))}
                        style={{ ...act2, opacity: wLate ? .5 : 1, borderColor: wishOf(me.id, d) ? GOLD : act2.borderColor, color: wishOf(me.id, d) ? (a11y ? pcolor("#6B4E1A") : GOLD) : ink }}>
                        <IcoSun size={13} dy={-2} /> {wishOf(me.id, d) ? "Отозвать просьбу" : "Прошу выходной"}</button>
                      {wishesV2 ? (
                        <button className="sa-btn" data-sheet-hard="" disabled={wishes === null || wLate} onClick={() => setWish(me.id, d, !hardOf(me.id, d), "hard")}
                          style={{ ...act2, opacity: wLate ? .5 : 1, borderColor: hardOf(me.id, d) ? P.warn : act2.borderColor, color: hardOf(me.id, d) ? P.warn : ink }}>
                          <IcoBan size={13} color={P.warn} dy={-2} /> {hardOf(me.id, d) ? "Снять «не смогу»" : <>Не смогу выйти{(() => { const c = hardCapacity(d, me); return c.maxHard ? ` · мест: ${c.left}` : ""; })()}</>}</button>
                      ) : (
                        <div style={{ flex:"1 1 100%", fontSize:11, color:P.sub, fontStyle:"italic" }}>«Не смогу выйти» появится, когда владелец обновит сервер{profile && profile.is_admin ? " (schedule-wishes-v2.sql)" : ""}</div>
                      )}
                      {wLate ? <div style={{ flex:"1 1 100%", fontSize:11, color:P.warn }}>Пожелания на этот месяц принимались до {wDl} числа</div> : null}
                      {wishNote && wishNote.d === d ? <div style={{ flex:"1 1 100%", fontSize:11, color:P.warn, lineHeight:1.5 }}>{wishNote.text}</div> : null}
                    </>)) : null}
                  </div>
                  {typeof facts[me.id]?.[d] === "number" && sh ? (
                    <div style={{ fontSize:12.5, color:P.text, marginTop:10 }}>Учтено по факту: <b style={{ color:P.acc }}>{facts[me.id][d]} ч</b><span style={{ color:P.sub }}> · план {len(sh)} ч</span></div>
                  ) : null}
                  {(() => { const l = lateOf(me.id, d); return l ? (   /* v99 (Доп. 412) */
                    <div data-sheet-late="" style={{ display:"flex", alignItems:"center", gap:6, fontSize:12.5, color:P.text, marginTop:10 }}><IcoLate size={13} color={P.warn} />
                      <span>Ты предупреждал(а): опоздание на {l.min} мин{l.eta ? ", к " + l.eta : ""}{l.ok ? <span style={{ color:P.sub }}> · принято: {String(l.ok).split(" ")[0]}</span> : null}</span></div>) : null; })()}
                  <div style={{ ...lab, margin:"14px 0 5px" }}>Заметка</div>
                  <textarea key={"snt" + mkey + "-" + d} defaultValue={notes[d] || ""} rows={2} maxLength={200} placeholder="Чаевые, важный день, напоминание…"
                    onFocus={focusScroll} onBlur={e => saveNote(d, e.target.value)}
                    style={{ ...INP(a11y, P), width:"100%", boxSizing:"border-box", resize:"none", fontFamily:serif, fontSize:12.5, lineHeight:1.5 }} />
                  <div style={{ fontSize:11, color:P.sub, marginTop:4, fontStyle:"italic" }}>Заметки видишь только ты: они живут на этом устройстве</div>
                  {msg ? <div style={{ textAlign:"center", fontSize:12.5, color:P.acc, marginTop:10, lineHeight:1.5 }}>{msg}</div> : null}
                  <button className="sa-btn" onClick={() => setDaySheet(0)} style={{ ...act2, flex:"none", width:"100%", marginTop:12, padding:"11px" }}>Закрыть</button>
                </div>
              </div>
            );
          })() : null}
          {calView === "list" ? Array.from({ length: DAYS }, (_, i) => i + 1).map(d => {
            const k = plan[me.id]?.[d], sh = k && shiftOf(k), vac = onVac(me, d), col = k && colorOf(k);
            // Состав смены по тапу: первый вопрос любой смены — «кто сегодня
            // со мной?», и ответ уже лежит в загруженном plan.
            const open = openDay === d;
            // Рабочий день и выходной раньше занимали одинаковую высоту, и
            // тридцать одинаковых строк приходилось читать подряд. Теперь
            // нерабочие сжаты — смены сами складываются в ритм.
            const idle = !sh && !vac;
            return (
              <div key={d} data-list-day={d} onClick={() => { vibrate("light"); setOpenDay(open ? 0 : d); }}
                className={"sa-schedrow" + (sh ? "" : " off")} style={{
                display:"flex", alignItems:"center", gap:10, borderRadius:12,
                padding: idle ? "4px 11px" : "9px 11px", marginTop: idle ? 3 : 6,
                opacity: idle ? 0.75 : 1,
                cursor:"pointer", flexWrap:"wrap",
                outline: (now.getFullYear() === Y && now.getMonth() === M && now.getDate() === d)
                  ? `1px solid ${GOLD}66` : undefined,
                // v73 (Доп. 386): цветная полоска слева (borderLeft 3px цвета смены) убрана — смена и так подписана словом и временем
              }}>
                <div style={{ flex:"0 0 44px", textAlign:"center" }}>
                  <div style={{ fontSize: idle ? 14 : 17, color: holOf(d) ? P.warn : P.text }}>{d}</div>
                  <div style={{ ...labelStyle(11), color:P.sub }}>{DOWL[dow(d)]}</div>
                  {notes[d] ? <div style={{ fontSize:9, color:P.acc, lineHeight:1.2 }}>✎</div> : null}
                  {days[d]?.note ? <div style={{ width:4, height:4, borderRadius:3, background:GOLD, margin:"1px auto 0" }} /> : null}
                  {wishOf(me.id, d) ? <div style={{ lineHeight:1 }}><IcoSun size={10} /></div> : null}
                  {hardOf(me.id, d) ? <div style={{ lineHeight:1 }}><IcoBan size={10} color={P.warn} /></div> : null}
                </div>
                <div style={{ flex:1, minWidth:0 }}>
                  {days[d]?.note ? <div style={{ fontSize:11, color:P.acc, marginBottom:2 }}>✎ {days[d].note}</div> : null}
                  {/* Одно состояние — одно слово. Три разных подписи выходного
                      по остатку от деления сбивали при чтении списка. */}
                  <div style={{ fontSize: idle ? 12.5 : 14, color: idle ? P.sub : P.text }}>{vac && !sh ? <>Отпуск <IcoWave size={13} color={P.acc} dy={-2} /></> : sh ? sh.name
                    : "Выходной"}</div>
                  {/* Пустая строка на выходном занимала высоту зря — рисуем
                      её только когда есть что показать */}
                  {sh || holName(d) ? (
                    <div style={{ fontSize:11, color:P.sub }}>
                      {sh ? `${sh.from}:00 – ${sh.to > 24 ? sh.to - 24 : sh.to}:00` : holName(d)}
                      {sh && leadObj(d) ? <span style={{ color:P.acc }}> · старший:{" "}
                        <CallName who={leadObj(d)} label={fullName(leadOn(d))} color={P.acc} /></span> : null}
                    </div>
                  ) : null}
                </div>
                <div style={{ fontFamily:mono, fontSize:11, color:P.acc }}>{sh ? len(sh) + " ч" : ""}</div>
                {open ? (() => {
                  const mates = sh ? staff.filter(x => x.id !== me.id && shiftOf(plan[x.id]?.[d])) : [];
                  return (
                    <div style={{ flex:"1 1 100%", paddingTop:8, marginTop:6,
                      borderTop:`1px dashed ${a11y ? pcolor("rgba(120,90,30,0.25)") : "rgba(255,255,255,0.12)"}` }}
                      onClick={e => e.stopPropagation()}>
                      {sh ? (<>
                        <div style={{ ...labelStyle(11.5),
                          color:P.sub, marginBottom:4 }}>В смене с тобой</div>
                        {!mates.length ? (
                          <div style={{ fontSize:12.5, color:P.sub }}>Больше никого. Держишь оборону в одиночку</div>
                        ) : POS.map(({ id: pos, t }) => {
                          const list = mates.filter(x => x.pos === pos);
                          if (!list.length) return null;
                          return (
                            <div key={pos} style={{ display:"flex", gap:8, fontSize:12.5, lineHeight:1.7 }}>
                              <span style={{ flex:"0 0 84px", color:P.sub }}>{t}</span>
                              <span style={{ flex:1, color:P.text }}>
                                {list.map((x, xi) => {
                                  const xs = shiftOf(plan[x.id][d]);
                                  // v46: у коллеги другая смена — словом: «(вечер)», а не буквой «(В)»
                                  const lbl = x.name + (xs && xs.k !== k ? " (" + xs.name.toLowerCase() + ")" : "");
                                  return (
                                    <span key={x.id}>{xi ? ", " : ""}
                                      <CallName who={x} label={lbl} color={P.text} />
                                    </span>
                                  );
                                })}
                              </span>
                            </div>
                          );
                        })}
                      </>) : null}
                      {/* Кто отдыхает в этот день — чтобы найти замену одним звонком
                          (вопрос владельца). Своя позиция первой, отпускники не в счёт */}
                      {(() => {
                        const rest = staff.filter(x => x.id !== me.id && !shiftOf(plan[x.id]?.[d]) && !onVac(x, d));
                        if (!rest.length) return null;
                        const order = [me.pos, ...POS.map(q => q.id).filter(q => q !== me.pos)];
                        return (
                          <>
                            <div style={{ ...labelStyle(11.5),
                              color:P.sub, margin: sh ? "9px 0 5px" : "0 0 5px" }}>Отдыхают, можно попросить подменить</div>
                            {order.map(pos => {
                              const list = rest.filter(x => x.pos === pos);
                              if (!list.length) return null;
                              const t = (POS.find(q => q.id === pos) || {}).t || pos;
                              return (
                                <div key={pos} style={{ display:"flex", gap:8, fontSize:12.5, lineHeight:1.7, opacity: pos === me.pos ? 1 : 0.75 }}>
                                  <span style={{ flex:"0 0 84px", color:P.sub }}>{t}</span>
                                  <span style={{ flex:1, color:P.text }}>
                                    {list.map((x, xi) => (
                                      <span key={x.id}>{xi ? ", " : ""}<CallName who={x} label={fullName(x.name)} color={P.text} /></span>
                                    ))}
                                  </span>
                                </div>
                              );
                            })}
                          </>
                        );
                      })()}
                      {/* Личная заметка дня: чаевые, важные события, напоминания */}
                      <div style={{ ...labelStyle(11.5),
                        color:P.sub, margin: sh ? "9px 0 5px" : "0 0 5px" }}>Заметка</div>
                      <textarea key={"nt" + mkey + "-" + d} defaultValue={notes[d] || ""} rows={2} maxLength={200}
                        placeholder="Чаевые, важный день, напоминание…"
                        onFocus={focusScroll} onBlur={e => saveNote(d, e.target.value)}
                        style={{ ...INP(a11y, P), width:"100%", resize:"none", fontFamily:serif, fontSize:12.5, lineHeight:1.5 }} />
                      {typeof facts[me.id]?.[d] === "number" && sh ? (
                        <div style={{ fontSize:12.5, color:P.text, margin:"6px 0 2px" }}>
                          Учтено по факту: <b style={{ color:P.acc }}>{facts[me.id][d]} ч</b>
                          <span style={{ color:P.sub }}> · план {len(sh)} ч</span>
                        </div>
                      ) : null}
                      <div style={{ fontSize:11, color:P.sub, marginTop:4, fontStyle:"italic" }}>
                        Заметки видишь только ты: они живут на этом устройстве
                      </div>
                      {/* Пожелание выходного: видит менеджер, уважает генератор */}
                      {wishes === false ? (
                        <div style={{ fontSize:11, color:P.sub, marginTop:8, fontStyle:"italic" }}>
                          Просьбы о выходных пока не включены. Менеджеру нужно применить SQL-файл schedule-wishes.sql в Supabase
                        </div>
                      ) : !sh ? (
                        <div style={{ marginTop:8 }}>
                          <button className="sa-btn" disabled={wishes === null}
                            onClick={() => setWish(me.id, d, !wishOf(me.id, d))}
                            data-lens-btn="soft" style={{ ...ghost, width:"100%", boxSizing:"border-box",
                              padding:"9px 10px", fontSize:12.5,
                              borderColor: wishOf(me.id, d) ? GOLD : GOLD + "66", color: wishOf(me.id, d) ? (a11y ? pcolor("#6B4E1A") : GOLD) : GOLD }}>
                            {wishes === null ? "…" : wishOf(me.id, d)
                              ? <><IcoSun size={13} dy={-2} /> Отозвать просьбу о выходном</>
                              : <><IcoSun size={13} dy={-2} /> Попросить выходной (если получится)</>}
                          </button>
                          {wishesV2 ? (
                            <button className="sa-btn" disabled={wishes === null}
                              onClick={() => setWish(me.id, d, !hardOf(me.id, d), "hard")}
                              style={{ ...ghost, width:"100%", boxSizing:"border-box", marginTop:6,
                                padding:"9px 10px", fontSize:12.5,
                                borderColor: hardOf(me.id, d) ? P.warn : GOLD + "66", color: hardOf(me.id, d) ? P.warn : GOLD }}>
                              {wishes === null ? "…" : hardOf(me.id, d)
                                ? <><IcoBan size={13} color={P.warn} dy={-2} /> Снять «не смогу выйти»</>
                                : <><IcoBan size={13} color={P.warn} dy={-2} /> Не смогу выйти в этот день{(() => { const c = hardCapacity(d, me); return c.maxHard ? ` (мест: ${c.left})` : ""; })()}</>}
                            </button>
                          ) : (
                            <div style={{ fontSize:11, color:P.sub, marginTop:6, fontStyle:"italic" }}>
                              «Не смогу выйти» появится после обновления сервера (schedule-wishes-v2.sql)
                            </div>
                          )}
                          {wishNote && wishNote.d === d ? (
                            <div style={{ fontSize:11, color:P.warn, marginTop:6, lineHeight:1.5 }}>
                              {wishNote.text}
                            </div>
                          ) : null}
                        </div>
                      ) : (
                        <div style={{ fontSize:11, color:P.sub, marginTop:8, fontStyle:"italic" }}>
                          На этот день уже стоит смена. О замене договорись с менеджером
                        </div>
                      )}
                    </div>
                  );
                })() : null}
              </div>
            );
          }) : null}
        </div>
        <div style={{ margin:"0 14px", display:"flex", gap:8 }}>
          <button data-lens-btn="soft" style={{ ...ghost, flex:1, boxSizing:"border-box", padding:"11px 8px", fontSize:12.5 }}
            className="sa-btn" disabled={shotBusy} onClick={() => exportMy(me)}>
            {shotBusy ? "Собираю…" : "Месяц картинкой"}
          </button>
          <button data-lens-btn="soft" style={{ ...ghost, flex:1, boxSizing:"border-box", padding:"11px 8px", fontSize:12.5 }}
            className="sa-btn" disabled={shotBusy} onClick={() => exportWeek(me)}>
            {shotBusy ? "Собираю…" : "Карточка недели"}
          </button>
        </div>
        {shot ? (
          <div data-lens-edge="" style={{ ...card }}>
            <div style={eyebrow}><span>Мои смены</span><span style={{ color:P.acc }}>{MONTHS_N[M]} {Y}</span></div>
            <img src={shot.url} alt="Мои смены" style={{ width:"100%", borderRadius:12, display:"block",
              border:`1px solid ${a11y ? pcolor("rgba(175,140,65,.3)") : pcolor("rgba(145,108,40,.32)")}` }} />
            <div style={{ display:"flex", gap:8, marginTop:10 }}>
              <button data-lens-btn="main" style={btn} className="sa-btn" onClick={shareShot}>Отправить</button>
              <button data-lens-btn="soft" style={ghost} className="sa-btn"
                onClick={() => { URL.revokeObjectURL(shot.url); setShot(null); }}>Закрыть</button>
            </div>
            <div style={{ fontSize:11, color:P.sub, marginTop:10, lineHeight:1.55 }}>
              Картинка с твоими сменами и заметками. Можно отправить себе или сохранить в галерею.
            </div>
          </div>
        ) : null}
      </>)}
    </>, { arrows: true, two: twoCols && !!me });
  }

  // ── Вид менеджера: таблица ────────────────────────────────────────
  const warns = audit();
  // Советник ёмкости: если потребность НЕДОСТИЖИМА штатом даже в идеале
  // (отпуска, недельные выходные, цикл 2/2) — сказать прямо, а не сыпать
  // десятками одинаковых недоборов. Классика межсезонья: людей ужали,
  // потребность забыли. Оценка верхняя: реальность будет чуть ниже.
  POS.forEach(({ id: pos, t }) => {
    let needTotal = 0;
    // Разбивка после «ген 3» — структура В ПРЕДЕЛАХ потребности, а не
    // объём поверх неё: честный месячный объём — сумма потребности по дням
    for (let d = 1; d <= DAYS; d++) needTotal += needOf(d)[pos] || 0;
    if (!needTotal) return;
    let cap = 0;
    staff.filter(x => x.pos === pos).forEach(x => {
      let avail = 0;
      for (let d = 1; d <= DAYS; d++) if (!onVac(x, d) && !isDayOff(x, d) && !closedOf(d)) avail++;   // v214: в закрытый день не выйти никому
      let c = Math.min(avail, Math.round(DAYS * (7 - (cfg.rules?.minOff || 0)) / 7));
      if ((cfg.posRules?.[pos]?.pattern) === "2x2") c = Math.min(c, Math.ceil(DAYS / 2));
      cap += c;
    });
    if (cap < needTotal) warns.unshift(
      `${t}: потребность ${needTotal} ${plural(needTotal, "смена", "смены", "смен")} в месяц, а ёмкость штата ≈ ${cap}. Нехватка структурная. Уменьши потребность в настройках (межсезонье?) или добавь людей`
    );
  });
  // Нарушенные пожелания — отдельно от нарушений правил: это просьбы,
  // а не запреты; менеджер решает сам, но должен их видеть.
  if (wishes && typeof wishes === "object") {
    staff.forEach(sf => (wishes[sf.id] || []).forEach(d => {
      const q = shiftOf(plan[sf.id]?.[d]);
      if (q && !q.extra) warns.push(`${sf.name} просил(а) выходной ${d}-го, но стоит смена ${q.k}`);
    }));
  }
  staff.forEach(sf => (hardOff[sf.id] || []).forEach(d => {
    const q = shiftOf(plan[sf.id]?.[d]);
    if (q) warns.push(`${sf.name} НЕ СМОЖЕТ выйти ${d}-го, а смена ${q.k} стоит! Срочно замени`);
  }));
  const need = cover.need;
  // Сегодняшний день, если открыт текущий месяц: менеджеру чаще всего
  // нужен ответ «кто сейчас в смене», а не таблица месяца целиком.
  const today = (now.getFullYear() === Y && now.getMonth() === M) ? now.getDate() : 0;
  // Решение по обмену смен (v46: кнопки — в карточке «Требует внимания»; логика прежняя)
  const resolveSwap = async (w, approve) => { try {
    const r = await rpc("swap_resolve", { p_token: saToken(), p_restaurant: profile?.restaurant || "", p_id: w.id, p_approve: approve });
    if (r && r.ok) {
      if (approve) {
        setPlan(pp => { const nx = { ...pp, [w.from_staff]: { ...(pp[w.from_staff] || {}) }, [w.to_staff]: { ...(pp[w.to_staff] || {}) } };
          delete nx[w.from_staff][w.day]; nx[w.to_staff][w.day] = w.k; return nx; });
        setDirty(true);
        setMsg("Обмен применён. Не забудь «Сохранить»"); setTimeout(() => setMsg(""), 3000);
      }
      setSwaps(ws => ws.filter(x => x.id !== w.id));
    } } catch (e) {} };
  // v97 (Доп. 410): «Спросить в чате команды» в «Кто может выйти?» и «Кто вместо?» — карточка «Ищем в смену» или
  // «Ищем замену» в «Вся команда» (chat_shift_need): кто нажмёт «Выйду», сразу встанет в график, руководители увидят
  // строку. Смену сервер берёт из сохранённого графика, поэтому несохранённые правки сначала сохранить.
  const askInChat = (key, args) => {
    if (!chat || !chat.api || !chat.api.shiftNeed || (chatAsk && chatAsk.busy)) return;
    setChatAsk({ key, busy: true }); vibrate("light");
    const findRow = (offers) => boardNeeds(offers || [], mkey).find(r => r.day === args.day && r.pos === args.pos && r.k === args.k) || null;
    Promise.resolve(chat.api.shiftNeed(null, { date: isoDay(mkey, args.day), pos: args.pos, k: args.k, n: args.n || 1, instead: args.instead || null })).then((r) => {
      if (r && r.ok) {
        vibrate("success");
        setChatAsk({ key, ok: true, row: r.msg && r.msg.id != null ? { msg: r.msg.id, chat: r.msg.chat } : null });
        loadBoard();
      } else if (r && r.error === "already") {
        loadBoard().then((b) => setChatAsk({ key, ok: true, again: true, row: findRow(b && b.offers) }));
      } else setChatAsk({ key, err: boardErr(r) });
    }).catch(() => setChatAsk({ key, err: boardErr({ error: "net" }) }));
  };
  const chatAskBlock = (key, args) => {
    if (!chat || !board || !chat.api.shiftNeed) return null;   // нет чата или сервер ещё без смен в чате
    const t0 = new Date();
    if (new Date(Y, M, args.day) < new Date(t0.getFullYear(), t0.getMonth(), t0.getDate())) return null;   // прошедший день
    const st = chatAsk && chatAsk.key === key ? chatAsk : null;
    const open = st && st.row ? () => { setFillAsk(null); setReplAsk(null); toChat(st.row); } : null;
    return (
      <div data-chat-ask={key} style={{ marginTop:12, padding:"10px 12px", borderRadius:12, border:`1px solid ${GOLD}44`,
        background: a11y ? "rgba(255,252,244,0.7)" : "rgba(255,250,238,0.04)" }}>
        {st && st.ok ? (<>
          <div data-chat-ask-ok="" style={{ fontSize:12.5, color:P.text, lineHeight:1.45 }}>
            {st.again ? "Такая карточка уже в чате команды." : "Готово: карточка в чате команды."} Кто нажмёт «Выйду», сразу встанет в график.</div>
          {open ? <button className="sa-btn" onClick={open} data-lens-btn="soft" style={{ ...ghostInk, width:"100%", marginTop:8, padding:"9px" }}>Открыть в чате</button> : null}
        </>) : (<>
          <div style={{ fontSize:12.5, color:P.sub, lineHeight:1.45, marginBottom:8 }}>
            {dirty ? "Сначала сохрани график: в чат уходит смена из сохранённого." : "Или спроси команду: карточка в чате, и кто свободен, нажмёт «Выйду»."}</div>
          <button className="sa-btn" data-chat-ask-go="" disabled={dirty || !!(st && st.busy)} onClick={() => askInChat(key, args)}
            data-lens-btn="main" style={{ ...btn, width:"100%", padding:"10px", opacity: dirty ? .5 : 1, display:"flex", alignItems:"center", justifyContent:"center", gap:7 }}>
            <IcoChat size={15} color={INK_DEEP} />{st && st.busy ? "Отправляю…" : "Спросить в чате команды"}</button>
          {st && st.err ? <div role="alert" style={{ fontSize:12, color:P.warn, marginTop:6 }}>{st.err}</div> : null}
        </>)}
      </div>);
  };

  // «Сегодня» столбцом. Было: два жёстких золотых рельса по 2 px на каждой
  // клетке — они читались как скобки, рассекающие таблицу, проходили сквозь
  // строки должностей и обрывались внизу ни на чём. Стало: столб света —
  // мягкая заливка, тонкая грань в пол-пикселя и свечение изнутри, та же
  // «морозная» рецептура, что у карточек. Шапка получает шапочку с бликом
  // и скруглением, последняя строка — донышко, чтобы столбец был закрыт.
  // v48: лист снизу (карточка сотрудника) и окошко сверху (факт часов, заметка ко дню) — тот же «морозный лёд»,
  // что у листа смены. Окошко с полем ввода — сверху: клавиатура его не закрывает.
  const sheetBox = { width:"calc(100% - 24px)", maxWidth:440, margin:"0 12px calc(20px + env(safe-area-inset-bottom, 0px))", boxSizing:"border-box",
    borderRadius:18, padding:16, maxHeight:"86vh", overflowY:"auto",
    background: a11y ? lsurf("sheet", "linear-gradient(180deg,rgba(255,252,244,0.99),rgba(248,240,220,0.99))") : bsurf("linear-gradient(180deg,rgba(38,29,15,0.985),rgba(22,17,8,0.99))"),
    border:`1px solid ${a11y ? pcolor("rgba(150,112,40,0.34)") : pcolor("rgba(145,108,40,0.34)")}`,
    borderTop:`1px solid ${a11y ? pcolor("rgba(175,135,50,0.45)") : pcolor("rgba(210,168,65,0.38)")}`,
    boxShadow: a11y
      ? pcss("inset 0 0 26px rgba(255,255,255,0.6), inset 0 1px 0 rgba(255,255,255,0.95), 0 -6px 26px rgba(90,66,20,0.16)")
      : "inset 0 0 22px rgba(255,248,230,0.055), inset 0 1px 0 rgba(255,255,255,0.10), 0 -6px 26px rgba(0,0,0,0.5)" };
  const dialogBox = { ...sheetBox, margin:"calc(70px + var(--sa-st, env(safe-area-inset-top, 0px))) 12px 0", maxHeight:"70vh" };
  const veil = (top) => ({ position:"fixed", inset:0, zIndex: top ? 62 : 60, background:"rgba(0,0,0,0.45)", display:"flex",
    alignItems: top ? "flex-start" : "flex-end", justifyContent:"center" });
  // v214 (Доп. 540): закрытый день — штриховкой во всю высоту столбца, в шапке, строке позиции и клетках
  const closedBg = a11y ? pcss("repeating-linear-gradient(135deg, rgba(120,90,30,0.10) 0 3px, transparent 3px 7px)")
    : "repeating-linear-gradient(135deg, rgba(255,250,238,0.06) 0 3px, transparent 3px 7px)";
  const todayCol = (role) => {
    const edge = a11y ? pcolor("rgba(175,135,50,0.42)") : pcolor("rgba(214,178,102,0.38)");
    const glow = a11y ? "inset 0 0 14px rgba(255,255,255,0.45)"
                      : pcss("inset 0 0 14px rgba(255,230,170,0.075)");
    const sides = `inset 1px 0 0 ${edge}, inset -1px 0 0 ${edge}`;
    // v49: под золотом — плотная подложка: шапка прилипает к верху, и строки под ней не должны просвечивать
    if (role === "head") return {
      background: a11y
        ? pcss("linear-gradient(180deg,rgba(214,178,102,0.34),rgba(214,178,102,0.15)), linear-gradient(180deg,#FFFAEB,#F0E8D4)")
        : pcss(bsurf("linear-gradient(180deg,rgba(212,168,90,0.26),rgba(212,168,90,0.10)), #191309")),
      borderRadius: "9px 9px 0 0",
      boxShadow: `${sides}, inset 0 1px 0 ${a11y ? "rgba(255,255,255,0.85)" : "rgba(255,240,205,0.34)"}, ${glow}`,
    };
    const base = {
      background: role === "group"
        ? (a11y ? pcolor("rgba(175,140,65,0.125)") : pcolor("rgba(212,168,90,0.085)"))
        : (a11y ? pcolor("rgba(175,140,65,0.085)") : pcolor("rgba(212,168,90,0.06)")),
      boxShadow: `${sides}, ${glow}`,
    };
    if (role === "last") return {
      ...base,
      borderRadius: "0 0 9px 9px",
      boxShadow: `${sides}, inset 0 -1px 0 ${edge}, ${glow}`,
    };
    return base;
  };

  return shell(<>
    <div data-sched-tabs="" data-lens-seg="" style={{ position:"relative", display:"flex", gap:2, margin:"12px 14px 0", padding:4,
      background: a11y ? pcolor("rgba(120,90,30,0.10)") : "rgba(0,0,0,0.3)",
      border:`1px solid ${a11y ? pcolor("rgba(175,140,65,0.3)") : pcolor("rgba(150,112,42,0.3)")}`, borderRadius:999 }}>
      {[["plan","График"],["setup","Настройки"]].map(([k, t]) => (
        <button key={k} className="sa-btn" data-lens-btn={tab === k ? "tab" : undefined} onClick={() => setTab(k)} style={{
          flex:1, border:"none", cursor:"pointer", padding:"9px 4px", borderRadius:999, fontFamily:serif, fontSize:12.5,
          background: tab === k ? pcss`linear-gradient(180deg,#E4C88C,${GOLD})` : "transparent",
          color: tab === k ? INK_DEEP : P.sub, fontWeight: tab === k ? "bold" : "normal",
        }}>{t}</button>
      ))}
    </div>
    {tab === "setup" ? setupView() : <>
    {/* v48: строка «‹ Октябрь 2026 · 31 дней ›» уехала в шапку — месяц написан один раз, стрелки рядом (как у сотрудника) */}
    {/* v46 (Доп. 359): «Требует внимания» — наверху. Раньше дыры и замечания жили в свёрнутой секции
        «Проверка и зарплата» в самом низу, «не смогу выйти» под стоящей сменой — там же, строкой, а обмены —
        отдельной карточкой под кнопками. Теперь одна карточка: «не смогу» под сменой (кнопка «Кто вместо?»),
        недобор по позициям на ближайшие 7 дней (в будущем месяце — на весь месяц; день — кнопка «кто может
        выйти»), обмены с «Подтвердить / отклонить», внизу — все замечания одной ссылкой. */}
    {(() => {
      const win = attnDays({ Y, M, DAYS, now });
      const ctx = { staff, plan, POS, needOf, shiftOf, hardOff };
      const holes = holesIn(win, ctx), confl = conflictsIn(win, ctx);
      // v219 (Доп. 545): людей хватает, но не в те часы — «Часы пик не закрыты»; дни, где людей не хватает вовсе, уже выше
      const hourHoles = hourHolesIn(win, { staff, plan, shiftOf, POS, planOf: hourPlanOfD, openOf: d => hoursOn(dayCtx, d, cfg.hours) })
        .map(h => ({ ...h, days: h.days.filter(x => !holes.some(z => z.pos === h.pos && z.days.some(y => y.d === x.d))) })).filter(h => h.days.length);
      const waiting = swaps.filter(w => w.status === "taken");
      const needs = board ? boardNeeds(board, mkey).filter(r => win.includes(r.day)) : [];   // v97: ищем в чате
      if (!win.length && !waiting.length) return null;      // прошлый месяц: поправлять нечего
      const isCur = now.getFullYear() === Y && now.getMonth() === M;
      const row = (warn) => ({ display:"flex", alignItems:"center", gap:10, padding:"10px 11px", borderRadius:12, marginTop:7,
        background: warn ? (a11y ? "rgba(255,240,236,0.8)" : "rgba(224,120,120,0.07)") : (a11y ? "rgba(255,252,244,0.6)" : "rgba(255,250,238,0.035)"),
        border:`1px solid ${warn ? (a11y ? "rgba(163,58,42,0.35)" : "rgba(224,120,120,0.35)") : (a11y ? pcolor("rgba(150,112,40,0.3)") : pcolor("rgba(145,108,40,0.3)"))}` });
      const chipBtn = { ...ghostInk, flex:"0 0 auto", padding:"6px 11px", fontSize:11.5, borderRadius:999 };
      const dayChip = { display:"inline-block", padding:"2px 8px", borderRadius:999, cursor:"pointer", fontSize:11.5, marginRight:4, marginTop:4,
        color:P.text, border:`1px solid ${a11y ? "rgba(163,58,42,0.35)" : "rgba(224,120,120,0.4)"}`, background: a11y ? "rgba(255,252,244,0.7)" : "rgba(224,120,120,0.06)" };
      const shName = (k) => { const q = shiftOf(k); return q ? `${q.name} ${q.from}:00–${q.to > 24 ? q.to - 24 : q.to}:00` : k; };
      const toAudit = () => { setAnOpen("audit"); vibrate("light");
        setTimeout(() => { try { const el = document.querySelector("[data-sec-audit]"); if (el) el.scrollIntoView({ block: "start", behavior: "smooth" }); } catch (e) {} }, 80); };
      const tk103 = needNextPlan({ Y, M, now, admin: isAdmin, next: nextPlan });   // v141: ТК РФ, ст. 103
      // v220 (Доп. 546): новичок один в смене — по людям, с днями
      const alone = ruleOn(cfg.rules, "newbieAlone") ? aloneDays(win, { staff, plan, shiftOf }) : [];
      const aloneBy = Object.values(alone.reduce((m, x) => { (m[x.id] = m[x.id] || { id: x.id, name: x.name, pos: x.pos, days: [] }).days.push(x.d); return m; }, {}));
      const calm = !confl.length && !holes.length && !hourHoles.length && !aloneBy.length && !waiting.length && !tk103;
      return (
        <div data-attn="" data-lens-edge="" style={{ ...card, flexShrink:0 }}>
          <div style={{ ...eyebrow, marginBottom:2 }}><span>Требует внимания</span>
            <span>{win.length ? (isCur ? "ближайшие 7 дней" : "весь месяц") : ""}</span></div>
          {confl.map(c => (
            <div key={"c" + c.id + "-" + c.d} data-attn-row="conflict" style={row(true)}>
              <IcoBan size={16} color={P.warn} />
              <div style={{ flex:1, minWidth:0 }}>
                <div style={{ fontSize:13.5, color:P.text }}>{c.name} не сможет выйти</div>
                <div style={{ fontSize:11.5, color:P.sub, marginTop:1 }}>{DOWL[dow(c.d)]}, {c.d} {MONTHS_R[M]} · стоит смена «{shName(c.k)}»</div>
              </div>
              <button className="sa-btn" data-lens-btn="soft" style={chipBtn} onClick={() => { setReplAsk({ id: c.id, d: c.d }); vibrate("light"); }}>Кто вместо?</button>
            </div>
          ))}
          {holes.map(h => (
            <div key={"h" + h.pos} data-attn-row="hole" data-attn-pos={h.pos} style={{ ...row(true), alignItems:"flex-start" }}>
              <span style={{ paddingTop:2 }}><IcoWarn size={16} color={P.warn} /></span>
              <div style={{ flex:1, minWidth:0 }}>
                <div style={{ fontSize:13.5, color:P.text }}>Не хватает: {h.title.toLowerCase()}</div>
                <div style={{ marginTop:1 }}>
                  {h.days.slice(0, 8).map(x => (
                    <span key={x.d} data-attn-day={x.d} style={dayChip} onClick={() => { setFillAsk({ d: x.d, pos: h.pos }); vibrate("light"); }}
                      {...onActivate(() => setFillAsk({ d: x.d, pos: h.pos }))}>{DOWL[dow(x.d)]} {x.d}{x.miss > 1 ? " ×" + x.miss : ""}</span>
                  ))}
                  {h.days.length > 8 ? <span style={{ fontSize:11.5, color:P.sub }}>и ещё {h.days.length - 8}</span> : null}
                </div>
              </div>
              <button className="sa-btn" data-lens-btn="soft" style={chipBtn} onClick={() => { setFillAsk({ d: h.days[0].d, pos: h.pos }); vibrate("light"); }}>Кто может?</button>
            </div>
          ))}
          {aloneBy.map(x => (
            <div key={"al" + x.id} data-attn-row="alone" data-attn-emp={x.id} style={{ ...row(true), alignItems:"flex-start" }}>
              <span style={{ paddingTop:2 }}><IcoUsers size={16} color={P.warn} /></span>
              <div style={{ flex:1, minWidth:0 }}>
                <div style={{ fontSize:13.5, color:P.text }}>Новичок один в смене: {shortName(x.name)}</div>
                <div style={{ marginTop:1 }}>
                  {x.days.slice(0, 8).map(d => (
                    <span key={d} data-attn-aday={d} style={dayChip} onClick={() => { setBossDay(d); vibrate("light"); }}
                      {...onActivate(() => setBossDay(d))}>{DOWL[dow(d)]} {d}</span>
                  ))}
                  {x.days.length > 8 ? <span style={{ fontSize:11.5, color:P.sub }}>и ещё {x.days.length - 8}</span> : null}
                </div>
              </div>
            </div>
          ))}
          {hourHoles.map(h => (
            <div key={"hh" + h.pos} data-attn-row="hour" data-attn-pos={h.pos} style={{ ...row(true), alignItems:"flex-start" }}>
              <span style={{ paddingTop:2 }}><IcoClock size={16} color={P.warn} /></span>
              <div style={{ flex:1, minWidth:0 }}>
                <div style={{ fontSize:13.5, color:P.text }}>Часы пик не закрыты: {h.title.toLowerCase()}</div>
                <div style={{ marginTop:1 }}>
                  {h.days.slice(0, 8).map(x => (
                    <span key={x.d} data-attn-hday={x.d} style={dayChip} onClick={() => { setBossDay(x.d); vibrate("light"); }}
                      {...onActivate(() => setBossDay(x.d))}>{DOWL[dow(x.d)]} {x.d} · {hoursLabel(x.from, x.to)}{x.miss > 1 ? " ×" + x.miss : ""}</span>
                  ))}
                  {h.days.length > 8 ? <span style={{ fontSize:11.5, color:P.sub }}>и ещё {h.days.length - 8}</span> : null}
                </div>
              </div>
            </div>
          ))}
          {waiting.map(w => (
            <div key={"w" + w.id} data-attn-row="swap" style={{ ...row(false), flexWrap:"wrap" }}>
              <span style={{ color:P.acc, fontSize:16, lineHeight:1 }}>⇄</span>
              <div style={{ flex:"1 1 160px", minWidth:0 }}>
                <div style={{ fontSize:13.5, color:P.text }}>Обмен: <b style={{ color:P.acc }}>{w.from_name}</b> → <b style={{ color:P.acc }}>{w.to_name}</b></div>
                <div style={{ fontSize:11.5, color:P.sub, marginTop:1 }}>{DOWL[dow(w.day)]}, {w.day} {MONTHS_R[M]} · {shName(w.k)}</div>
              </div>
              <span style={{ display:"inline-flex", alignItems:"center", gap:10 }}>
                <span onClick={() => resolveSwap(w, true)} {...onActivate(() => resolveSwap(w, true))}
                  style={{ padding:"5px 12px", borderRadius:999, cursor:"pointer", fontSize:11.5, fontWeight:"bold",
                    color:INK_DEEP, background:pcss`linear-gradient(180deg,#E4C88C,${GOLD})` }}>Подтвердить</span>
                <span onClick={() => resolveSwap(w, false)} {...onActivate(() => resolveSwap(w, false))}
                  style={{ fontSize:11.5, color:P.warn, cursor:"pointer", textDecoration:"underline" }}>отклонить</span>
              </span>
            </div>
          ))}
          {needs.map(r => (
            <div key={"n" + r.msg} data-attn-row="chatneed" data-attn-day={r.day} style={{ ...row(false), flexWrap:"wrap" }}>
              <IcoChat size={16} color={P.acc} />
              <div style={{ flex:"1 1 160px", minWidth:0 }}>
                <div style={{ fontSize:13.5, color:P.text }}>В чате: {boardWho(r).replace(/^И/, "и")}</div>
                <div style={{ fontSize:11.5, color:P.sub, marginTop:1 }}>{DOWL[dow(r.day)]}, {r.day} {MONTHS_R[M]} · {shName(r.k)} · {needProgress(r)}</div>
              </div>
              <button className="sa-btn" data-lens-btn="soft" style={chipBtn} onClick={() => toChat(r)}>В чат ›</button>
            </div>
          ))}
          {tk103 ? (
            <div data-attn-row="tk103" style={{ ...row(false), alignItems:"flex-start" }}>
              <span style={{ paddingTop:2 }}><IcoWarn size={16} color={P.acc} /></span>
              <div style={{ flex:1, minWidth:0 }}>
                <div style={{ fontSize:13.5, color:P.text }}>{MONTHS_N[nextMonthOf(Y, M).m]} пока пустой</div>
                <div style={{ fontSize:11.5, color:P.sub, marginTop:1, lineHeight:1.35 }}>ТК РФ, ст. 103: график сменности доводят до сотрудников не позже чем за месяц до начала</div>
              </div>
              <button className="sa-btn" data-lens-btn="soft" data-attn-next="" style={chipBtn} onClick={() => { goMonth(1); vibrate("light"); }}>Открыть ›</button>
            </div>
          ) : null}
          {calm ? (
            <div data-attn-row="calm" style={{ fontSize:12.5, color: a11y ? "#2C6B48" : "#8AD8AF", marginTop:8 }}>
              ✓ {isCur ? "На ближайшие 7 дней всё закрыто" : "Месяц закрыт: людей хватает каждый день"}
            </div>
          ) : null}
          {warns.length ? (
            <div style={{ marginTop:10, fontSize:11.5, color:P.sub }}>
              <span onClick={toAudit} {...onActivate(toAudit)} style={{ color:P.acc, cursor:"pointer" }}>
                Все замечания месяца: {warns.length} ›</span>
            </div>
          ) : null}
        </div>
      );
    })()}
    {/* Доп. 150: панель в три спокойных ряда. Режимы — сегмент (они взаимоисключающие),
        редкие и опасные действия — за «Ещё». Логика кнопок не менялась. */}
    {/* Доп. 256: «Кто вместо?» — кто может взять смену и почему не могут остальные */}
    {/* Палитра смен: один тап по клетке — один выбор, вместо перебора по кругу */}
    {/* v48 (Доп. 361): тап по имени в таблице — карточка сотрудника. Весь месяц человека на одном экране: часы до
        нормы, заработок и смены медальонами (как у сотрудника), его календарь с пожеланиями, «не смогу» и отпуском,
        звонок и переход в его настройки. Тап по дню — лист смены поверх карточки, как в таблице. Раньше имя не
        нажималось, а это лежало в разных местах: часы — в таблице, телефон — в «Отработано по людям», пожелания —
        точками в клетках, ставка — в «Проверке и зарплате». */}
    {/* v49 (Доп. 362): тап по числу в шапке таблицы — день по часам. Кто в смене и с какого до какого часа (полосы по
        позициям), сколько людей в зале по часам (силуэт дня; часы работы — подложкой), кого не хватает — с «Кто может
        выйти?», заметка ко дню и картинка дня в чат. Тап по человеку — лист его смены. Раньше тап по числу открывал
        только заметку (с v48 — окошком; до того — карточкой за краем экрана); заметка теперь здесь же, строкой. */}
    {bossDay ? (() => {
      const d = bossDay;
      if (d < 1 || d > DAYS) return null;
      const endOf = (q) => (q.to > q.from ? q.to : q.to + 24);
      const on = staff.filter(x => shiftOf(plan[x.id]?.[d]));
      const hrs = hoursOn(dayCtx, d, cfg.hours), ownH = dateHoursOf(d);   // v216: свои часы особого дня
      const openH = hrs[0], closeH = hrs[1] < hrs[0] ? hrs[1] + 24 : hrs[1];
      const H0 = Math.min(openH, ...on.map(x => shiftOf(plan[x.id][d]).from));
      const H1 = Math.max(closeH, ...on.map(x => endOf(shiftOf(plan[x.id][d]))));
      const span = Math.max(1, H1 - H0), pc = (h) => +(((h - H0) / span) * 100).toFixed(3);
      const cnt = []; for (let hh = H0; hh < H1; hh++) cnt.push(on.filter(x => { const q = shiftOf(plan[x.id][d]); return q.from <= hh && endOf(q) > hh; }).length);
      const mx = Math.max(1, ...cnt);
      const isOpen = (hh) => !cl && hh >= openH && hh < closeH;
      const thin = (c, hh) => isOpen(hh) && (c === 0 || c < mx * 0.3);   // зал пустеет в часы работы
      const todayD = (now.getFullYear() === Y && now.getMonth() === M) ? now.getDate() : 0;
      const nowH = now.getHours() + now.getMinutes() / 60;
      const needAll = needOf(d), needTot = Object.values(needAll).reduce((a, b) => a + (b || 0), 0);
      const onMain = on.filter(x => !shiftOf(plan[x.id][d]).extra).length;
      const missPos = POS.filter(({ id }) => (needAll[id] || 0) > staff.filter(x => { const q = x.pos === id && shiftOf(plan[x.id]?.[d]); return q && !q.extra; }).length);
      // v214 (Доп. 540): закрытый день и тип дня на дату — здесь же, пилюлями под шапкой
      const cl = closedOf(d), marked = dayMarked(days, d, dayCtx), why = [dayTypeWhy(dayCtx, d), ownH && !cl ? `свои часы: с ${ownH[0]}:00 до ${ownH[1] > 24 ? ownH[1] - 24 : ownH[1]}:00` : ""].filter(Boolean).join(" · ");
      const lv = lvlOf(d), lvT = holName(d) && !marked && !cl ? "Праздник" : lv === 3 ? "Пиковый день" : lv === 2 ? "Загруженный день" : "Обычный день";
      const note = days[d]?.note || "";
      const lead = leadOn(d);
      const hlab = (hh) => String(hh > 24 ? hh - 24 : hh);   // «16–24», после полуночи — «22–2», как в остальном графике
      const okC = a11y ? "#2C6B48" : "#8AD8AF";
      const track = { position:"relative", flex:1, minWidth:0, height:14 };
      const toShot = () => { setBossDay(0); exportToday(shotMode, d);
        setTimeout(() => { try { const el = document.querySelector("[data-shot-card]"); if (el) el.scrollIntoView({ block: "start", behavior: "smooth" }); } catch (e) {} }, 450); };
      return (
        <div onClick={() => setBossDay(0)} style={veil(false)}>
          <div data-boss-day={d} onClick={e => e.stopPropagation()} className="sa-fadein" style={sheetBox}>
            <div style={{ display:"flex", alignItems:"center", gap:12 }}>
              <CalendarPage day={d} p={palette(a11y)} a11y={a11y} w={40} h={44} />
              <div style={{ flex:1, minWidth:0 }}>
                <div style={{ ...labelStyle(11.5), color:P.acc }}>{upFirst(DOWF[dow(d)])} · {d} {MONTHS_R[M]}{holName(d) ? " · " + String(holName(d)) : ""}</div>
                <div data-day-title="" style={{ fontFamily:serif, fontSize:17, color:P.text, marginTop:1 }}>{cl ? <>Заведение закрыто{onMain ? ` · смен: ${onMain}` : ""}</>
                  : <>{lvT} · {onMain} из {needTot} {needTot % 10 === 1 && needTot % 100 !== 11 ? "человека" : "человек"}</>}</div>
                <div data-day-miss="" style={{ fontSize:11.5, marginTop:1, color: cl ? P.sub : missPos.length ? P.warn : okC }}>
                  {cl ? (onMain ? "гостей нет, смены стоят" : "в этот день никого не ставим") : missPos.length ? "не хватает: " + missPos.map(x => x.t.toLowerCase()).join(", ") : "все на месте ✓"}{lead ? <span style={{ color:P.sub }}> · старший: {fullName(lead)}</span> : null}</div>
              </div>
            </div>
            {/* v214 (Доп. 540): тип дня на эту дату. Пометка «пик» под банкет или «закрыто» на санитарный день живёт
                в месяце (days[d]); совпала с правилами — не хранится. «Как в правилах» снимает пометку. */}
            <div data-day-type="" role="radiogroup" aria-label="Тип дня" style={{ display:"flex", gap:4, marginTop:12 }}>
              {[...LVLS, [0, "закрыто"]].map(([l, nm]) => (
                <Pill key={l} a11y={a11y} P={P} on={l === 0 ? cl : !cl && lv === l} attrs={{ "data-day-lvl": l, role:"radio", "aria-checked": l === 0 ? cl : !cl && lv === l }}
                  style={{ flex:1, padding:"7px 0", fontSize:12 }} onClick={() => setDayType(d, l === 0 ? "closed" : l)}>{upFirst(nm)}</Pill>
              ))}
            </div>
            {why || marked ? (
              <div data-day-why="" style={{ fontSize:11.5, color:P.sub, marginTop:5, lineHeight:1.4 }}>
                {why}{marked ? <>{why ? " · " : ""}<span data-day-reset="" onClick={() => setDayType(d, null)} {...onActivate(() => setDayType(d, null))}
                  style={{ color:P.acc, cursor:"pointer", textDecoration:"underline" }}>как в правилах</span></> : null}
              </div>
            ) : null}
            {/* v216 (Доп. 542): свои часы и своё число людей на дату — в «Особых днях» настроек, туда и ведём */}
            {isAdmin ? (() => { const go = () => { setBossDay(0); setTab("setup"); setOpenSec(1); openDate(isoD(d)); vibrate("light");
                setTimeout(() => { try { const el = document.querySelector("[data-date-form]"); if (el) el.scrollIntoView({ block: "center", behavior: "smooth" }); } catch (e) {} }, 380); };
              return (
                <div style={{ fontSize:11.5, marginTop:4 }}>
                  <span data-day-special="" role="button" tabIndex={0} onClick={go} {...onActivate(go)}
                    style={{ color:P.acc, cursor:"pointer", textDecoration:"underline" }}>{cfg.dates?.[isoD(d)] ? "изменить в «Особых днях»" : "свои часы или люди на эту дату"}</span>
                </div>); })() : null}
            {/* v220 (Доп. 546): новичок один — в его часы рядом нет опытного той же должности */}
            {!cl && ruleOn(cfg.rules, "newbieAlone") ? aloneOn(d, { staff, plan, shiftOf }).map(x => (
              <div key={"al" + x.id} data-day-alone={x.id} style={{ fontSize:11.5, color:P.warn, marginTop:6, lineHeight:1.4 }}>
                {shortName(x.name)}, новичок, один: рядом нет опытного ({posName(x.pos).toLowerCase()}). Поставь к нему кого-то из опытных.
              </div>)) : null}
            {/* v219 (Доп. 545): «Часы пик» дня — сколько стоит людей в эти часы против нужного */}
            {!cl ? (() => { const hp = hourPlanOfD(d), items = Object.entries(hp); if (!items.length) return null;
              return (
                <div data-day-hours="" style={{ marginTop:8, display:"flex", flexDirection:"column", gap:2 }}>
                  {items.map(([pos, v]) => v.rows.map((r, j) => { const have = hourHave({ staff, plan, shiftOf }, d, pos, r, hrs);
                    if (have === null) return null;
                    return (<div key={pos + j} data-day-hour={pos} data-day-hour-short={have < r.n ? "1" : "0"}
                      style={{ fontSize:11.5, color: have < r.n ? P.warn : okC }}>
                      Час пик {hoursLabel(r.from, r.to)} · {posName(pos).toLowerCase()}: {have} из {r.n}{have < r.n ? "" : " ✓"}</div>); }))}
                </div>); })() : null}
            {cl && !on.length ? (
              <div data-day-closed="" style={{ marginTop:12, padding:"12px 13px", borderRadius:12, fontSize:12.5, lineHeight:1.5, color:P.sub,
                border:`1px dashed ${a11y ? pcolor("rgba(150,112,40,0.35)") : pcolor("rgba(145,108,40,0.4)")}` }}>
                Гостей не принимаем: генератор никого не ставит, «Проверка» не ищет здесь дыр. Нужны люди на уборку или инвентаризацию? Поставь смену вручную, тапом по клетке.
              </div>
            ) : null}
            {cl && on.some(x => !shiftOf(plan[x.id][d]).extra) && d >= frozenBefore() ? (
              <button className="sa-btn" data-day-clear="" data-lens-btn="soft" style={{ ...ghostInk, width:"100%", marginTop:10, padding:"9px 11px", fontSize:12.5 }}
                onClick={() => { const n = clearClosed(d, true); vibrate(n ? "success" : "light");
                  setMsg(n ? `Сняли ${n} ${plural(n, "смену", "смены", "смен")} ${d}-го. Не забудь «Сохранить»` : "Снимать нечего"); setTimeout(() => setMsg(""), 5000); }}>
                Снять смены этого дня</button>
            ) : null}
            {!cl || on.length ? <>
            {/* силуэт дня: сколько людей в зале по часам; часы работы — подложкой */}
            <div style={{ ...labelStyle(11.5), color:P.sub, margin:"12px 0 4px", display:"flex", justifyContent:"space-between", gap:8 }}>
              <span>Людей в зале по часам</span><span>{cl ? "заведение закрыто" : <>открыты {openH}:00–{hlab(closeH)}:00</>}</span>
            </div>
            <div data-day-skyline="" style={{ position:"relative", height:46, display:"flex", alignItems:"flex-end", gap:2 }}>
              {cl ? null : <i style={{ position:"absolute", left: pc(openH) + "%", width: (pc(closeH) - pc(openH)) + "%", top:0, bottom:0, borderRadius:6,
                background: a11y ? pcolor("rgba(214,178,102,0.12)") : pcolor("rgba(214,178,102,0.06)"), border:`1px dashed ${a11y ? pcolor("rgba(139,106,48,0.3)") : pcolor("rgba(200,169,110,0.22)")}` }} />}
              {cnt.map((c, i) => { const hh = H0 + i, bad = thin(c, hh), prev = i ? cnt[i - 1] : -1;
                return (
                  <span key={hh} data-hour={hh} data-count={c} style={{ position:"relative", flex:"1 1 0", minWidth:0, height:"100%", display:"flex", alignItems:"flex-end" }}>
                    <span style={{ width:"100%", height: Math.max(3, Math.round((c / mx) * 32)), borderRadius:"3px 3px 0 0",
                      background: bad ? `linear-gradient(180deg,${a11y ? "#C46A5A" : "#E8A8A0"},${a11y ? "#A33A2A" : "#B86A60"})`
                        : isOpen(hh) ? `linear-gradient(180deg,${a11y ? pcolor("#C8A050") : pcolor("rgba(233,207,147,0.9)")},${a11y ? pcolor("#9A7530") : pcolor("rgba(168,133,63,0.7)")})`
                        : (a11y ? pcolor("rgba(139,106,48,0.35)") : pcolor("rgba(200,169,110,0.3)")) }} />
                    {c !== prev ? <span style={{ position:"absolute", left:0, right:0, bottom: Math.max(3, Math.round((c / mx) * 32)) + 1, textAlign:"center", fontFamily:mono, fontSize:9, lineHeight:1,
                      color: bad ? P.warn : P.sub }}>{c}</span> : null}
                  </span>
                ); })}
              {todayD === d && nowH >= H0 && nowH < H1 ? <i data-day-now="" style={{ position:"absolute", left:`calc(${pc(nowH)}% - 1px)`, top:-2, bottom:0, width:2, borderRadius:1,
                background: a11y ? pcolor(bsurf("#5A3F12")) : "#FFF6DC", boxShadow:`0 0 6px ${a11y ? pcolor("rgba(156,118,52,0.6)") : pcolor("rgba(255,236,190,0.8)")}` }} /> : null}
            </div>
            <div style={{ position:"relative", height:12, borderTop:`1px solid ${a11y ? pcolor("rgba(139,106,48,0.3)") : pcolor("rgba(200,169,110,0.25)")}`, marginBottom:6 }}>
              {Array.from({ length: span + 1 }, (_, i) => H0 + i).filter(hh => (hh - H0) % 2 === 0).map(hh => (
                <span key={hh} style={{ position:"absolute", left: pc(hh) + "%", transform:"translateX(-50%)", top:1, fontFamily:mono, fontSize:9, color:P.sub }}>{hlab(hh)}</span>
              ))}
            </div>
            {/* кто с какого часа — полосами по позициям; дыра — пунктиром с «Кто может выйти?» */}
            <div data-day-rows="">
              {POS.map(({ id: pos, t: pt }) => {
                const n = needAll[pos] || 0;
                const list = on.filter(x => x.pos === pos).sort((a, b) => shiftOf(plan[a.id][d]).from - shiftOf(plan[b.id][d]).from);
                if (!n && !list.length) return null;
                const have = list.filter(x => !shiftOf(plan[x.id][d]).extra).length, miss = Math.max(0, n - have);
                const z = miss ? holeShiftOf({ d, pos, cfg, lvlOf, staff, plan, shiftOf, hourBy: (hourPlanOfD(d)[pos] || {}).by }) : null;
                return (
                  <div key={pos} data-day-pos={pos} style={{ marginTop:6 }}>
                    <div style={{ display:"flex", alignItems:"baseline", gap:8 }}>
                      <span style={{ width:76, flexShrink:0, ...labelStyle(11.5), color:P.acc }}>{pt}</span>
                      {n ? <span style={{ fontFamily:mono, fontSize:9.5, color: miss ? P.warn : (a11y ? "rgba(107,91,64,0.8)" : "rgba(145,136,121,0.8)") }}>{have} из {n}{miss ? " · −" + miss : " ✓"}</span> : null}
                    </div>
                    {list.map(x => { const q = shiftOf(plan[x.id][d]), c = colorOf(q.k), e = endOf(q);
                      return (
                        <div key={x.id} data-day-person={x.id} onClick={() => { setPick({ id: x.id, d }); vibrate("light"); }} {...onActivate(() => setPick({ id: x.id, d }))}
                          style={{ display:"flex", alignItems:"center", gap:8, height:21, cursor:"pointer" }}>
                          <span style={{ width:76, flexShrink:0, fontSize:12, color:P.text, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>
                            {shortName(x.name)}{x.newbie ? <span data-day-newbie="" title="новичок" style={{ fontSize:9.5, color:P.acc, marginLeft:3 }}>нов.</span> : null}</span>
                          <span style={track}>
                            <span style={{ position:"absolute", left: pc(q.from) + "%", width: (pc(e) - pc(q.from)) + "%", top:0, bottom:0, borderRadius:7, boxSizing:"border-box",
                              background: c ? (a11y ? c.bgL : c.bg) : "transparent", border:`1px solid ${c ? (a11y ? c.bdL : c.bd) : P.sub}`,
                              display:"flex", alignItems:"center", paddingLeft:5, overflow:"hidden", whiteSpace:"nowrap",
                              fontFamily:mono, fontSize:9, color: c ? (a11y ? c.fgL : c.fg) : P.sub }}>{q.from}–{hlab(e)}{q.extra ? " · " + q.name.toLowerCase() : ""}</span>
                          </span>
                        </div>
                      ); })}
                    {Array.from({ length: miss }, (_, i) => (
                      <div key={"m" + i} data-day-hole={pos} onClick={() => { setFillAsk({ d, pos }); vibrate("light"); }} {...onActivate(() => setFillAsk({ d, pos }))}
                        style={{ display:"flex", alignItems:"center", gap:8, height:23, cursor:"pointer" }}>
                        <span style={{ width:76, flexShrink:0, fontSize:12, color:P.warn, whiteSpace:"nowrap" }}>+ {pt.toLowerCase()}</span>
                        <span style={{ ...track, height:17 }}>
                          <span style={{ position:"absolute", left: pc(z ? z.from : openH) + "%", width: (pc(z ? endOf(z) : closeH) - pc(z ? z.from : openH)) + "%", top:0, bottom:0, borderRadius:8, boxSizing:"border-box",
                            border:`1px dashed ${P.warn}`, background: a11y ? "rgba(255,240,236,0.8)" : "rgba(224,120,120,0.08)",
                            display:"flex", alignItems:"center", justifyContent:"center", whiteSpace:"nowrap", overflow:"hidden", fontSize:10.5, color:P.warn }}>Кто может выйти? ›</span>
                        </span>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
            </> : null}
            <div data-day-note="" onClick={() => { setDayEdit(d); vibrate("light"); }} {...onActivate(() => setDayEdit(d))}
              style={{ marginTop:12, padding:"8px 11px", borderRadius:12, cursor:"pointer", fontSize:12.5, lineHeight:1.4,
                border:`1px solid ${a11y ? pcolor("rgba(150,112,40,0.35)") : pcolor("rgba(145,108,40,0.4)")}`, background: a11y ? "rgba(255,252,244,0.7)" : "rgba(0,0,0,0.18)",
                color: note ? P.acc : P.sub, fontStyle: note ? "normal" : "italic" }}>
              ✎ {note || "Заметка ко дню: банкет, инвентаризация…"}
            </div>
            <div style={{ display:"flex", gap:8, marginTop:10 }}>
              <button className="sa-btn" data-day-shot="" disabled={shotBusy} onClick={toShot} data-lens-btn="soft" style={{ ...ghostInk, flex:1, padding:"10px 8px", fontSize:12.5 }}>
                {shotBusy ? "Собираю…" : "Картинкой в чат"}</button>
              <button className="sa-btn" onClick={() => setBossDay(0)} data-lens-btn="soft" style={{ ...ghostInk, flex:"0 0 auto", padding:"10px 16px", fontSize:12.5 }}>Закрыть</button>
            </div>
            <div style={{ fontSize:11, color:P.sub, fontStyle:"italic", textAlign:"center", marginTop:8 }}>Тап по человеку открывает его смену</div>
          </div>
        </div>
      );
    })() : null}
    {personSheet && (() => {
      const s = staff.find(x => String(x.id) === String(personSheet));
      if (!s) return null;
      const h = hoursOf(s), en = effNorm(s), n = shiftsOf(s), po = payOf(s), mode = s.rateMode || "hour";
      let peaks = 0;
      for (let d = 1; d <= DAYS; d++) if (shiftOf(plan[s.id]?.[d]) && lvlOf(d) === 3) peaks++;
      const { cells, note } = personMonthCells({ hours: h, norm: en, vac: en !== s.norm, pay: po ? { sum: po.sum, mode, note: po.note } : null,
        prev: prevPay[s.id] || 0, shifts: n, peaks, avg: n > 0 ? Math.max(1, Math.round(h / n)) : 12 });
      const todayD = (now.getFullYear() === Y && now.getMonth() === M) ? now.getDate() : 0;
      const rateT = !(s.rate > 0) ? "ставка не задана" : mode === "month" ? `оклад ${s.rate.toLocaleString("ru-RU")} ₽`
        : mode === "shift" ? `${s.rate.toLocaleString("ru-RU")} ₽ за смену` : `${s.rate} ₽/ч`;
      const normT = en !== s.norm ? `норма ${en} ч с отпуском` : `норма ${s.norm || 0} ч`;
      const wl = [], hl = [], used = new Set();
      for (let d = 1; d <= DAYS; d++) { if (wishOf(s.id, d)) wl.push(d); if (hardOf(s.id, d)) hl.push(d); const kk = plan[s.id]?.[d]; if (shiftOf(kk)) used.add(kk); }
      const vr = vacsOf(s).filter(r => r[1] >= 1 && r[0] <= DAYS).map(r => `${Math.max(1, r[0])}–${Math.min(DAYS, r[1])}`);
      const offW = (s.off || []).map(i => DOWL[i]);
      const cellBg = a11y ? "rgba(250,242,222,0.6)" : "rgba(255,250,238,0.025)", cellBd = a11y ? pcolor("rgba(150,112,40,0.25)") : pcolor("rgba(145,108,40,0.22)");
      const waveC = a11y ? "#3C6E8F" : "#9CC7E0";
      const lg = { display:"inline-flex", alignItems:"center", gap:4 };
      const toSetup = () => {
        setPersonSheet(null); setTab("setup"); setOpenSec(5); setOpenEmp(s.id); vibrate("light");
        setTimeout(() => { try { const el = document.querySelector('[data-emp="' + s.id + '"]'); if (el) el.scrollIntoView({ block: "start", behavior: "smooth" }); } catch (e) {} }, 140);
      };
      return (
        <div onClick={() => setPersonSheet(null)} style={veil(false)}>
          <div data-person-sheet={s.id} onClick={e => e.stopPropagation()} className="sa-fadein" style={sheetBox}>
            <div style={{ display:"flex", alignItems:"center", gap:12 }}>
              <span aria-hidden="true" style={{ position:"relative", width:46, height:46, borderRadius:"50%", flexShrink:0, display:"grid", placeItems:"center", fontFamily:serif, fontSize:15, color:P.text,
                border:`1.5px solid ${GOLD}`, boxShadow:pcss("0 0 0 3px rgba(214,178,102,0.12)"),
                background: a11y ? pcss("linear-gradient(180deg,rgba(214,178,102,0.30),rgba(214,178,102,0.12))") : pcss("linear-gradient(180deg,rgba(214,178,102,0.24),rgba(214,178,102,0.08))") }}>{initialsOf(s.name)}<FaceImg who={{ full: s.name }} zoom quiet sub={posName(s.pos)} /></span>
              <div style={{ flex:1, minWidth:0 }}>
                <div style={{ ...labelStyle(11.5), color:P.acc }}>{MONTHS_N[M]} {Y}</div>
                <div data-person-name="" style={{ fontFamily:serif, fontSize:18, color:P.text, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{s.name}</div>
                <div data-person-sub="" style={{ fontSize:12, color:P.sub, lineHeight:1.4 }}>{posName(s.pos)} · {rateT} · {normT}</div>
              </div>
              {s.phone ? <CallName who={s} label={s.name} color={P.acc} round /> : null}
            </div>
            <MonthMedals a11y={a11y} cells={cells} note={note} payMain={po ? <NumUp v={po.sum} /> : null} style={{ margin:"12px 0 0" }} compact />
            <div data-person-cal="" style={{ display:"grid", gridTemplateColumns:"repeat(7, 1fr)", gap:4, marginTop:12 }}>
              {DOWL.map((w, wi) => <div key={w} style={{ ...labelStyle(tsize(11.5, 13.5)), color: wi >= 5 ? P.acc : P.sub, textAlign:"center", paddingBottom:2 }}>{w}</div>)}
              {Array.from({ length: dow(1) }, (_, i) => <div key={"e" + i} />)}
              {Array.from({ length: DAYS }, (_, i) => i + 1).map(d => {
                const kk = plan[s.id]?.[d], sh = shiftOf(kk), col = sh ? colorOf(kk) : null;
                const past = todayD && d < todayD, isT = d === todayD;
                const wish = wishOf(s.id, d), hd = hardOf(s.id, d), vac = onVac(s, d), off = !sh && !vac && isDayOff(s, d);
                const fg = sh && col ? (a11y ? col.fgL : col.fg) : P.text;
                const to = sh ? (sh.to > 24 ? sh.to - 24 : sh.to) : 0;
                const what = sh ? `${sh.name} ${sh.from}:00–${to}:00` : vac ? "отпуск" : wish ? "просит выходной" : hd ? "не сможет выйти" : off ? "постоянный выходной" : "выходной";
                // смена стоит, а человек просил выходной или отметил «не смогу» — точка в углу, как в таблице
                const clash = sh && (wish || hd);
                return (
                  <button key={d} className="sa-btn" data-person-day={d} data-person-k={kk || ""} onClick={() => { setPick({ id: s.id, d }); vibrate("light"); }}
                    aria-label={`${d} ${MONTHS_R[M]}, ${DOWF[dow(d)]}: ${what}${clash ? (hd ? ", отметил «не смогу»" : ", просил выходной") : ""}${isT ? ", сегодня" : ""}`}
                    style={{ position:"relative", height:40, padding:0, borderRadius:10, cursor:"pointer", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:1,
                      opacity: past ? 0.45 : 1,
                      background: sh && col ? (a11y ? col.bgL : col.bg) : cellBg,
                      border:`1px solid ${isT ? GOLD : sh && col ? (a11y ? col.bdL : col.bd) : cellBd}`,
                      boxShadow: isT ? pcss("0 0 0 2px rgba(214,178,102,0.25), 0 0 12px rgba(214,178,102,0.35)") : "none" }}>
                    <span style={{ fontFamily:serif, fontSize:13, lineHeight:1, color: holOf(d) && !sh ? P.warn : fg, fontWeight: isT ? "bold" : "normal" }}>{d}</span>
                    {sh ? <span style={{ fontFamily:mono, fontSize: tsize(8.5, 9.5), lineHeight:1.1, color: fg, opacity:0.9 }}>{sh.from}–{to}</span>
                      : wish ? <IcoSun size={11} color={P.acc} /> : hd ? <IcoBan size={11} color={P.warn} />
                      : vac ? <IcoWave size={11} color={waveC} /> : off ? <span style={{ fontSize:10, lineHeight:1, color:P.sub }}>✕</span> : <span style={{ height:11 }} />}
                    {clash ? <i data-person-clash="" style={{ position:"absolute", top:3, right:3, width:6, height:6, borderRadius:3, background: hd ? P.warn : GOLD }} /> : null}
                    {lateOf(s.id, d) ? <span data-person-late={d} aria-hidden="true" style={{ position:"absolute", top:2, left:3, lineHeight:0 }}><IcoLate size={10} color={P.warn} /></span> : null}
                  </button>
                );
              })}
            </div>
            {used.size ? (
              <div style={{ display:"flex", flexWrap:"wrap", gap:"6px 11px", marginTop:10, fontSize: tsize(10, 11), color:P.sub, alignItems:"center" }}>
                {(cfg.shifts || []).filter(s2 => used.has(s2.k)).map(s2 => { const c2 = colorOf(s2.k);
                  return <span key={s2.k} style={lg}><i style={{ width:10, height:10, borderRadius:3, display:"inline-block", background: a11y ? c2.bgL : c2.bg, border:`1px solid ${a11y ? c2.bdL : c2.bd}` }} />{s2.name}</span>; })}
              </div>
            ) : null}
            <div data-person-wishes="" style={{ display:"flex", flexWrap:"wrap", gap:"4px 12px", marginTop:10, paddingTop:10, fontSize:12.5, color:P.text, lineHeight:1.5,
              borderTop:`1px dashed ${a11y ? pcolor("rgba(120,90,30,0.25)") : "rgba(255,255,255,0.12)"}` }}>
              {wl.length ? <span style={lg}><IcoSun size={12} color={P.acc} />просит выходной: {wl.join(", ")}</span> : null}
              {hl.length ? <span style={lg}><IcoBan size={12} color={P.warn} />не сможет: {hl.join(", ")}</span> : null}
              {vr.length ? <span style={lg}><IcoWave size={12} color={waveC} />отпуск: {vr.join(", ")}</span> : null}
              {offW.length ? <span style={lg}><span style={{ color:P.sub }}>✕</span>постоянный выходной: {offW.join(", ")}</span> : null}
              {(() => { const ll = lates.filter((x) => x && String(x.sid) === String(s.id)); return ll.length   /* v99 (Доп. 412) */
                ? <span data-person-lates={ll.length} style={lg}><IcoLate size={12} color={P.warn} />опоздания: {ll.map((x) => x.day + "-е, " + x.min + " мин").join("; ")}</span> : null; })()}
              {!wl.length && !hl.length && !vr.length && !offW.length && !lates.some((x) => x && String(x.sid) === String(s.id)) ? <span style={{ color:P.sub }}>Пожеланий на этот месяц нет</span> : null}
            </div>
            <div style={{ display:"flex", gap:8, marginTop:12 }}>
              <button className="sa-btn" data-person-setup="" onClick={toSetup} data-lens-btn="soft" style={{ ...ghostInk, flex:1, padding:"10px 8px", fontSize:12.5 }}>Настройки сотрудника ›</button>
              <button className="sa-btn" onClick={() => setPersonSheet(null)} data-lens-btn="soft" style={{ ...ghostInk, flex:"0 0 auto", padding:"10px 16px", fontSize:12.5 }}>Закрыть</button>
            </div>
            <div style={{ fontSize:11, color:P.sub, fontStyle:"italic", textAlign:"center", marginTop:8 }}>Тап по дню открывает выбор смены, как в таблице</div>
          </div>
        </div>
      );
    })()}
    {pick && (() => {
      const who = staff.find(x => String(x.id) === String(pick.id)); const d = pick.d;
      if (!who) return null;
      const cur = plan[who.id]?.[d] || "";
      // v49 (Доп. 362): подсказки до выбора — тем же генератором, что «Заполнить черновик» и «Кто может выйти»: у каждой
      // смены «подходит · станет N из M ч» или почему нет; сверху — нужен ли человек в этот день и его пожелания.
      // Решение за руководителем: поставить можно и с ⚠ — тогда это будет в «Проверке».
      let why = null;
      try { const probe = generateSchedule({ cfg, DAYS, dow, lvlOf, needOf, openHoursOf: dateHoursOf, hourPlanOf: hourPlanOfD, plan, locks: {}, POS, mkey, wishes: {}, hardOff, prevTail, prevClosed, dayShiftOf: dateShiftOf, freezeBefore: 0, restarts: 1, repairSweeps: 0 }); why = probe && probe.whyNot; } catch (e) {}
      const pmFree = { ...plan, [who.id]: { ...(plan[who.id] || {}), [d]: "" } };   // клетка как будто пустая
      const hNow = hoursOf(who), enW = effNorm(who), curSh = shiftOf(cur), curH = curSh ? dayHoursOf(who, d) : 0;
      const nNeed = needOf(d)[who.pos] || 0;
      const nHave = staff.filter(x => { const q = x.pos === who.pos && shiftOf(plan[x.id]?.[d]); return q && !q.extra; }).length;
      const shortHere = nNeed > 0 && nHave < nNeed;
      const okC = a11y ? "#2C6B48" : "#8AD8AF";
      const chip = (tone) => ({ display:"inline-flex", alignItems:"center", gap:5, padding:"3px 9px", borderRadius:999, fontSize:11.5, lineHeight:1.35,
        color: tone === "bad" ? P.warn : tone === "ok" ? okC : P.text,
        border:`1px solid ${tone === "bad" ? (a11y ? "rgba(163,58,42,0.4)" : "rgba(224,120,120,0.45)") : tone === "ok" ? (a11y ? "rgba(44,107,72,0.35)" : "rgba(93,187,138,0.4)") : (a11y ? pcolor("rgba(150,112,40,0.35)") : pcolor("rgba(200,169,110,0.35)"))}`,
        background: tone === "bad" ? (a11y ? "rgba(255,240,236,0.8)" : "rgba(224,120,120,0.10)") : tone === "ok" ? (a11y ? "rgba(236,248,240,0.8)" : "rgba(93,187,138,0.08)") : "transparent" });
      const status = (ok, t) => (
        <span data-pick-status={ok ? "ok" : "warn"} style={{ display:"flex", alignItems:"flex-start", gap:4, fontSize:11, lineHeight:1.35, marginTop:2, color: ok ? okC : P.warn }}>
          <span style={{ flexShrink:0 }} data-warn={ok ? undefined : ""}>{ok ? "✓" : <Sign n="alert" s={13} sw={2} style={{ verticalAlign: "-1px" }} />}</span><span>{t}</span>
        </span>
      );
      // «Морозный лёд»: стекло, изморозь-свечение изнутри и блик по верхней
      // кромке — та же рецептура, что у карточек графика, в обеих темах.
      const row = (on) => ({ display:"flex", alignItems:"center", gap:10, width:"100%", boxSizing:"border-box",
        padding:"10px 12px", borderRadius:12, cursor:"pointer", textAlign:"left",
        background: on
          ? (a11y ? pcolor("rgba(236,214,166,0.55)") : pcolor("rgba(214,178,102,0.14)"))
          : (a11y ? "rgba(250,242,222,0.6)" : "rgba(255,250,238,0.035)"),
        border:`1px solid ${on ? GOLD : (a11y ? pcolor("rgba(150,112,40,0.3)") : pcolor("rgba(145,108,40,0.28)"))}`,
        borderTop:`1px solid ${on ? GOLD : (a11y ? pcolor("rgba(175,135,50,0.4)") : pcolor("rgba(210,168,65,0.32)"))}`,
        boxShadow: a11y
          ? "inset 0 0 18px rgba(255,255,255,0.5), inset 0 1px 0 rgba(255,255,255,0.9)"
          : "inset 0 0 16px rgba(255,248,230,0.06), inset 0 1px 0 rgba(255,255,255,0.09)" });
      return (
        <div onClick={() => setPick(null)} style={{ position:"fixed", inset:0, zIndex:60, background:"rgba(0,0,0,0.45)", display:"flex", alignItems:"flex-end", justifyContent:"center" }}>
          <div onClick={e => e.stopPropagation()} className="sa-fadein" style={{ width:"calc(100% - 24px)", maxWidth:440, margin:"0 12px calc(20px + env(safe-area-inset-bottom, 0px))",
            borderRadius:18, padding:16, maxHeight:"78vh", overflowY:"auto",
            background: a11y
              ? "linear-gradient(180deg,rgba(255,252,244,0.99),rgba(248,240,220,0.99))"
              : bsurf("linear-gradient(180deg,rgba(38,29,15,0.985),rgba(22,17,8,0.99))"),
            border:`1px solid ${a11y ? pcolor("rgba(150,112,40,0.34)") : pcolor("rgba(145,108,40,0.34)")}`,
            borderTop:`1px solid ${a11y ? pcolor("rgba(175,135,50,0.45)") : pcolor("rgba(210,168,65,0.38)")}`,
            boxShadow: a11y
              ? pcss("inset 0 0 26px rgba(255,255,255,0.6), inset 0 1px 0 rgba(255,255,255,0.95), 0 -6px 26px rgba(90,66,20,0.16)")
              : "inset 0 0 22px rgba(255,248,230,0.055), inset 0 1px 0 rgba(255,255,255,0.10), 0 -6px 26px rgba(0,0,0,0.5)" }}>
            <div style={{ ...labelStyle(11.5), color:P.acc }}>
              {upFirst(DOWL[dow(d)])} · {d} {MONTHS_R[M]}
            </div>
            <div style={{ display:"flex", alignItems:"baseline", gap:8, marginTop:2 }}>
              <span style={{ flex:1, minWidth:0, fontFamily:serif, fontSize:18, color:P.text }}>{who.name}</span>
              <span data-pick-hours="" style={{ fontFamily:mono, fontSize:12, color:P.acc, flexShrink:0 }}>{hNow}<span style={{ color:P.sub }}> из {enW} ч</span></span>
            </div>
            <div style={{ fontSize:12.5, color:P.sub, marginTop:2, marginBottom:8 }}>{posName(who.pos)}</div>
            <div data-pick-ctx="" style={{ display:"flex", flexWrap:"wrap", gap:6, marginBottom:10 }}>
              {nNeed > 0 ? (shortHere
                ? <span style={chip("bad")}><Sign n="alert" s={13} sw={2} style={{ marginRight: 4, verticalAlign: "-1px" }} />{posName(who.pos)}: в этот день {nHave} из {nNeed}, не хватает {nNeed - nHave === 1 ? "одного" : nNeed - nHave}</span>
                : <span style={chip("ok")}>✓ {posName(who.pos)}: в этот день {nHave} из {nNeed}</span>) : null}
              {wishOf(who.id, d) ? <span style={chip("")}><IcoSun size={11} color={P.acc} />просил(а) выходной</span> : null}
              {hardOf(who.id, d) ? <span style={chip("bad")}><IcoBan size={11} color={P.warn} />отметил(а) «не смогу»</span> : null}
              {onVac(who, d) ? <span style={chip("")}><IcoWave size={11} color={a11y ? "#3C6E8F" : "#9CC7E0"} />в отпуске</span> : null}
              {(() => { const l = lateOf(who.id, d); return l ? <span data-pick-late="" style={chip("")}><IcoLate size={11} color={P.warn} />опоздание {l.min} мин{l.eta ? ", к " + l.eta : ""}{l.ok ? " · принято" : ""}</span> : null; })()}   {/* v99 */}
            </div>
            <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
              {(cfg.shifts || []).map((sh2, i2) => {
                // v227: смена особого дня — только в свои дни (или если уже стоит), цвет — как у основной
                if (sh2.of && sh2.k !== mainShiftOn(d) && cur !== sh2.k) return null;
                const c2 = colorOf(sh2.k) || SHIFT_COLORS[i2 % SHIFT_COLORS.length];
                const on = cur === sh2.k;
                const w = !sh2.extra && why ? why(pmFree, who, d, sh2.k) : null;
                const after = hNow - curH + (on ? curH : len(sh2));
                return (
                  <button key={sh2.k} className="sa-btn" style={row(on)} onClick={() => setCell(who.id, d, sh2.k)}>
                    <span style={{ width:26, height:26, borderRadius:9, display:"grid", placeItems:"center", fontSize:12.5, flexShrink:0,
                      color: a11y ? c2.fgL : c2.fg, background: a11y ? c2.bgL : c2.bg,
                      border:`1px solid ${a11y ? c2.bdL : c2.bd}` }}>{sh2.k}</span>
                    <span style={{ flex:1, minWidth:0 }}>
                      <span style={{ display:"block", fontFamily:serif, fontSize:14, color:P.text }}>{sh2.name}</span>
                      <span style={{ display:"block", fontFamily:mono, fontSize:11, color:P.sub }}>
                        {sh2.from}:00–{sh2.to > 24 ? sh2.to - 24 : sh2.to}:00 · {len(sh2)} ч
                      </span>
                      {sh2.extra ? <span data-pick-status="extra" style={{ display:"block", fontSize:11, color:P.sub, marginTop:2 }}>отдельная смена, в потребность не идёт</span>
                        : !why ? null
                        : w ? status(false, w)
                        : status(true, on ? "стоит сейчас · правила соблюдены" : `подходит · станет ${after} из ${enW} ч`)}
                    </span>
                    {on ? <span style={{ color:P.acc, fontSize:12.5 }}>✓</span> : null}
                  </button>
                );
              })}
              <button className="sa-btn" style={row(!cur)} onClick={() => setCell(who.id, d, "")}>
                <span style={{ width:26, height:26, borderRadius:9, display:"grid", placeItems:"center", fontSize:12.5, flexShrink:0,
                  color:P.sub, border:`1px dashed ${a11y ? pcolor("rgba(175,140,65,.4)") : pcolor("rgba(145,108,40,.45)")}` }}>·</span>
                <span style={{ flex:1, minWidth:0 }}>
                  <span style={{ display:"block", fontFamily:serif, fontSize:14, color:P.text }}>Выходной</span>
                  {/* снять смену там, где людей впритык, — это новая дыра: видно до нажатия */}
                  {curSh && !curSh.extra && nNeed > 0 ? (nHave - 1 < nNeed
                    ? status(false, `в позиции станет ${nHave - 1} из ${nNeed}`)
                    : status(true, `станет ${hNow - curH} из ${enW} ч`)) : null}
                </span>
                {!cur ? <span style={{ color:P.acc, fontSize:12.5 }}>✓</span> : null}
              </button>
            </div>
            {shortHere ? (
              <button className="sa-btn" data-pick-fill="" onClick={() => { setPick(null); setFillAsk({ d, pos: who.pos }); vibrate("light"); }}
                style={{ ...ghostInk, width:"100%", marginTop:10, padding:"10px 8px", fontSize:12.5, color:P.warn,
                  border:`1px solid ${a11y ? "rgba(163,58,42,0.4)" : "rgba(224,120,120,0.45)"}` }}>Кто может выйти в этот день ›</button>
            ) : null}
            {cur ? (
              <div style={{ display:"flex", gap:6, marginTop:10, flexWrap:"wrap" }}>
                <button className="sa-btn" data-lens-btn="soft" style={{ ...ghostInk, flex:"1 1 46%", fontSize:12.5, padding:"9px 8px" }}
                  onClick={() => { setPick(null); setReplAsk({ id: who.id, d }); }}>Кто вместо?</button>
                <button className="sa-btn" data-lens-btn="soft" style={{ ...ghostInk, flex:"1 1 46%", fontSize:12.5, padding:"9px 8px" }}
                  onClick={() => { setPick(null); setFactEdit({ id: who.id, d }); }}>Факт часов</button>
              </div>
            ) : null}
            <div style={{ fontSize:11, color:P.sub, marginTop:10, fontStyle:"italic", lineHeight:1.5 }}>
              Выбранная вручную смена закрепляется, генератор её не тронет.
              Передумал? «↩» рядом с «Заполнить черновик» вернёт как было.
              {why ? " Подсказки строятся по тем же правилам, что у «Заполнить черновик»: поставить можно и с предупреждением, тогда это будет в «Проверке»." : ""}
            </div>
          </div>
        </div>
      );
    })()}
    {/* v46: дыра в смене — кто из позиции может выйти и почему не могут остальные (те же правила генератора).
        Тап по человеку ставит его в смену и закрепляет клетку, как ручная правка. */}
    {fillAsk && (() => {
      const d = fillAsk.d, pos = fillAsk.pos;
      const z = holeShiftOf({ d, pos, cfg, lvlOf, staff, plan, shiftOf, hourBy: (hourPlanOfD(d)[pos] || {}).by });
      if (!z) return null;
      let why = null;
      try { const probe = generateSchedule({ cfg, DAYS, dow, lvlOf, needOf, openHoursOf: dateHoursOf, hourPlanOf: hourPlanOfD, plan, locks: {}, POS, mkey, wishes: {}, hardOff, prevTail, prevClosed, dayShiftOf: dateShiftOf, freezeBefore: 0, restarts: 1, repairSweeps: 0 }); why = probe && probe.whyNot; } catch (e) {}
      const free = [], busy = [];
      staff.filter(x => x.pos === pos && !shiftOf(plan[x.id]?.[d])).forEach(x => {
        const r = onVac(x, d) ? "в отпуске" : hardOf(x.id, d) ? "отметил(а) «не смогу выйти»" : isDayOff(x, d) ? "постоянный выходной"
          : why ? why(plan, x, d, z.k) : null;
        (r ? busy : free).push({ x, r });
      });
      const needN = needOf(d)[pos] || 0, haveN = staff.filter(x => { const q = x.pos === pos && shiftOf(plan[x.id]?.[d]); return q && !q.extra; }).length;
      const put = (x) => {
        snapUndo();
        setPlan(pl => ({ ...pl, [x.id]: { ...(pl[x.id] || {}), [d]: z.k } }));
        setLocks(l => ({ ...l, [x.id]: { ...(l[x.id] || {}), [d]: 1 } }));
        setDirty(true); setFillAsk(null); vibrate("success");
        setMsg(`${d} ${MONTHS_R[M]}: ${x.name.split(" ")[0]} выходит (${z.name.toLowerCase()} ${z.from}:00–${z.to > 24 ? z.to - 24 : z.to}:00). Не забудь «Сохранить»`); setTimeout(() => setMsg(""), 5000);
      };
      return (
        <div onClick={() => setFillAsk(null)} style={{ position:"fixed", inset:0, zIndex:60, background:"rgba(0,0,0,0.45)", display:"flex", alignItems:"flex-end", justifyContent:"center" }}>
          <div data-fill-sheet="" onClick={e => e.stopPropagation()} className="sa-fadein" style={{ width:"calc(100% - 24px)", maxWidth:440, margin:"0 12px calc(20px + env(safe-area-inset-bottom, 0px))",
            borderRadius:18, padding:16, maxHeight:"76vh", overflowY:"auto",
            background: a11y ? "rgba(250,242,222,0.98)" : bsurf("rgba(26,20,10,0.98)"), border:`1px solid ${GOLD}55` }}>
            <div style={{ ...labelStyle(11.5), color:P.acc }}>Кто может выйти · {DOWL[dow(d)]} · {d} {MONTHS_R[M]}</div>
            <div style={{ fontFamily:serif, fontSize:18, color:P.text, marginTop:2 }}>{posName(pos)} · {z.name} {z.from}:00–{z.to > 24 ? z.to - 24 : z.to}:00</div>
            <div style={{ fontSize:12.5, color:P.sub, marginTop:2, marginBottom:10 }}>нужно {needN}, в смене {haveN}</div>
            {free.length ? <>
              <div style={{ ...labelStyle(11.5), color: a11y ? "#4A6B4A" : "#7FA05A", marginBottom:6 }}>Могут выйти · {free.length}</div>
              {free.map(({ x }) => (
                <div key={x.id} data-fill-pick={x.id} onClick={() => put(x)} {...onActivate(() => put(x))} className="sa-card"
                  style={{ display:"flex", alignItems:"center", gap:10, padding:"10px 12px", marginBottom:6, borderRadius:12, cursor:"pointer", border:`1px solid ${GOLD}44` }}>
                  <span style={{ flex:1, minWidth:0 }}>
                    <span style={{ display:"block", fontSize:14, color:P.text }}>{x.name}</span>
                    {wishOf(x.id, d) ? <span style={{ display:"block", fontSize:11, color:P.acc }}>просил(а) выходной в этот день</span> : null}
                  </span>
                  <span style={{ fontSize:11, color:P.sub }}>{hoursOf(x)} из {effNorm(x)} ч</span>
                  <span style={{ color:P.acc, fontSize:16 }}>›</span>
                </div>))}
            </> : <div style={{ fontSize:12.5, color:P.warn, marginBottom:8 }}>Свободных нет. Ниже видно, что мешает каждому.</div>}
            {busy.length ? <>
              <div style={{ ...labelStyle(11.5), color:P.sub, margin:"10px 0 6px" }}>Не могут · {busy.length}</div>
              {busy.map(({ x, r }) => (
                <div key={x.id} style={{ display:"flex", gap:8, padding:"6px 2px", fontSize:12.5, color:P.sub }}>
                  <span style={{ flex:"0 0 40%", color:P.text }}>{x.name}</span>
                  <span style={{ flex:1 }}>{r}</span>
                </div>))}
            </> : null}
            {chatAskBlock("fill:" + d + ":" + pos + ":" + z.k, { day: d, pos, k: z.k, n: Math.max(1, Math.min(5, needN - haveN)) })}
            <button className="sa-btn" onClick={() => setFillAsk(null)} data-lens-btn="soft" style={{ ...ghostInk, width:"100%", marginTop:12, padding:"11px" }}>Закрыть</button>
          </div>
        </div>
      );
    })()}
    {replAsk && (() => {
      const who = staff.find(x => String(x.id) === String(replAsk.id)); const d = replAsk.d;
      const k = plan[replAsk.id]?.[d]; const sh = shiftOf(k); if (!who || !sh) return null;
      let why = null;
      try { const probe = generateSchedule({ cfg, DAYS, dow, lvlOf, needOf, openHoursOf: dateHoursOf, hourPlanOf: hourPlanOfD, plan, locks: {}, POS, mkey, wishes: {}, hardOff, prevTail, prevClosed, dayShiftOf: dateShiftOf, freezeBefore: 0, restarts: 1, repairSweeps: 0 }); why = probe && probe.whyNot; } catch (e) {}
      const others = staff.filter(x => x.pos === who.pos && String(x.id) !== String(who.id));
      const free = [], busy = [];
      others.forEach(x => {
        const r = why ? why(plan, x, d, k) : (plan[x.id]?.[d] ? "уже в смене" : null);
        (r ? busy : free).push({ x, r });
      });
      const put = (x) => {
        snapUndo();
        setPlan(pl => ({ ...pl, [who.id]: { ...(pl[who.id] || {}), [d]: "" }, [x.id]: { ...(pl[x.id] || {}), [d]: k } }));
        setLocks(l => { const a = { ...(l[who.id] || {}) }; delete a[d]; const b = { ...(l[x.id] || {}) }; b[d] = 1; return { ...l, [who.id]: a, [x.id]: b }; });
        setDirty(true); setReplAsk(null); vibrate("success");
        setMsg(`${d} ${MONTHS_R[M]}: вместо ${who.name.split(" ")[0]} выходит ${x.name.split(" ")[0]}. Не забудь «Сохранить»`); setTimeout(() => setMsg(""), 5000);
      };
      return (
        <div onClick={() => setReplAsk(null)} style={{ position:"fixed", inset:0, zIndex:60, background:"rgba(0,0,0,0.45)", display:"flex", alignItems:"flex-end", justifyContent:"center" }}>
          <div onClick={e => e.stopPropagation()} className="sa-fadein" style={{ width:"calc(100% - 24px)", maxWidth:440, margin:"0 12px calc(20px + env(safe-area-inset-bottom, 0px))",
            borderRadius:18, padding:16, maxHeight:"76vh", overflowY:"auto",
            background: a11y ? "rgba(250,242,222,0.98)" : bsurf("rgba(26,20,10,0.98)"), border:`1px solid ${GOLD}55` }}>
            <div style={{ ...labelStyle(11.5), color:P.acc }}>Кто вместо · {d} {MONTHS_R[M]}</div>
            <div style={{ fontFamily:serif, fontSize:18, color:P.text, marginTop:2 }}>{who.name} · {sh.name} {sh.from}:00–{sh.to}:00</div>
            <div style={{ fontSize:12.5, color:P.sub, marginTop:2, marginBottom:10 }}>{posName(who.pos)}</div>
            {free.length ? <>
              <div style={{ ...labelStyle(11.5), color: a11y ? "#4A6B4A" : "#7FA05A", marginBottom:6 }}>Могут выйти · {free.length}</div>
              {free.map(({ x }) => (
                <div key={x.id} onClick={() => put(x)} {...onActivate(() => put(x))} className="sa-card"
                  style={{ display:"flex", alignItems:"center", gap:10, padding:"10px 12px", marginBottom:6, borderRadius:12, cursor:"pointer", border:`1px solid ${GOLD}44` }}>
                  <span style={{ flex:1, fontSize:14, color:P.text }}>{x.name}</span>
                  <span style={{ fontSize:11, color:P.sub }}>{breakdownOf(x).hours} ч</span>
                  <span style={{ color:P.acc, fontSize:16 }}>›</span>
                </div>))}
            </> : <div style={{ fontSize:12.5, color:P.warn, marginBottom:8 }}>Свободных нет. Ниже видно, что мешает каждому.</div>}
            {busy.length ? <>
              <div style={{ ...labelStyle(11.5), color:P.sub, margin:"10px 0 6px" }}>Не могут · {busy.length}</div>
              {busy.map(({ x, r }) => (
                <div key={x.id} style={{ display:"flex", gap:8, padding:"6px 2px", fontSize:12.5, color:P.sub }}>
                  <span style={{ flex:"0 0 40%", color:P.text }}>{x.name}</span>
                  <span style={{ flex:1 }}>{r}</span>
                </div>))}
            </> : null}
            {chatAskBlock("repl:" + who.id + ":" + d, { day: d, pos: who.pos, k, instead: who.id })}
            <button className="sa-btn" onClick={() => setReplAsk(null)} data-lens-btn="soft" style={{ ...ghost, width:"100%", marginTop:12, padding:"11px" }}>Закрыть</button>
          </div>
        </div>
      );
    })()}
    {/* Доп. 262: меньше рядов — отмена рядом с кнопками, редкое ушло в «Ещё» */}
    {/* Подсказка руководителя: три шага по тем кнопкам, которые он и нажмёт.
        Ключ отдельный от сотрудника — задачи у них разные. */}
    {hint ? (() => {
      const steps = hintsFor("sched_admin");

      const last = hintStep >= steps.length - 1;
      return (
        <HintBubble a11y={a11y} text={steps[hintStep]} arrow="down"
          anchorRef={hintStep === 0 ? refFill : hintStep === 1 ? refGrid : refSave}
          step={hintStep + 1} total={steps.length}
          onNext={last ? null : () => setHintStep(v => v + 1)}
          onClose={hintDone} />
      );
    })() : null}
    {/* v46: «Сохранить» — плашкой внизу экрана, только когда есть изменения (раньше большая кнопка
        «Сохранено» стояла здесь всегда). В ряду — «Заполнить черновик», «↩» и «Ещё» (раньше — строкой ниже). */}
    <div ref={refSave} data-sched-actions="" style={{ display:"flex", gap:8, margin:"12px 14px 0" }}>
      <button ref={refFill} data-lens-btn="main" style={btn} className={"sa-btn" + (hint && hintStep === 0 ? " sa-pulse" : "")} onClick={() => generate(posFilter || null)}>
        {posFilter ? `Заполнить: ${posName(posFilter)}` : "Заполнить черновик"}
      </button>
      {undoRef.current ? (
        <button data-lens-btn="soft" style={{ ...ghostInk, flex:"0 0 auto", fontSize:12.5, padding:"9px 13px" }} className="sa-btn" onClick={undo} data-tick={undoTick} aria-label="Отменить">↩</button>
      ) : null}
      <button data-lens-btn="soft" data-sched-more="" data-lens-hi={more ? "" : undefined} style={{ ...ghost, flex:"0 0 auto", fontSize:12.5, padding:"9px 13px", color: more ? GOLD : P.sub, borderColor: more ? GOLD : GOLD + "66" }}
        className="sa-btn" onClick={() => { setMore(m => !m); vibrate("light"); }} aria-expanded={more}>Ещё{more ? " ▴" : " ▾"}</button>
    </div>
    {/* Ряд из четырёх режимов убран. «Кто вместо?» и «Факт часов» живут в листе
        по тапу на клетку, «Обмен» уехал в «Ещё» — операция редкая, а строка
        занимала экран и порождала вечный вопрос «в каком я режиме». */}
    {swap ? (
      <div style={{ display:"flex", gap:8, margin:"8px 14px 0", alignItems:"center" }}>
        <span style={{ fontSize:12.5, color:GOLD, flex:1 }}>
          Обмен: {swapSel ? "тапни вторую клетку" : "тапни первую клетку"} ·{" "}
          <span onClick={() => { setSwap(false); setSwapSel(null); vibrate("light"); }}
            style={{ color:P.sub, cursor:"pointer", textDecoration:"underline" }}>выйти</span>
        </span>
      </div>
    ) : null}
    {more ? (
      <div className="sa-fadein" style={{ display:"flex", gap:8, margin:"8px 14px 0", flexWrap:"wrap" }}>
        <button data-lens-btn="main" style={{ ...btn, fontSize:12.5, padding:"9px 10px", flex:"1 1 46%" }} className="sa-btn" onClick={() => { exportImage(); setMore(false); }} disabled={!staff.length || shotBusy}>
          {shotBusy ? "Собираю…" : "Картинкой команде"}
        </button>
        {prevPlan ? <button data-lens-btn="soft" style={{ ...ghost, fontSize:12.5, padding:"9px 10px", flex:"1 1 46%" }} className="sa-btn" onClick={() => { copyPrevMonth(); setMore(false); }}>Как в прошлом месяце</button> : null}
        {/* Генератор теперь детерминирован: один месяц — один график. Другой
            вариант запрашивается явно. Когда людей впритык, вариант один и тот
            же — это честно: другого хорошего расклада просто нет. */}
        <button data-lens-btn="soft" style={{ ...ghost, fontSize:12.5, padding:"9px 10px", flex:"1 1 46%" }} className="sa-btn"
          onClick={() => { setSwap(true); setSwapSel(null); setMore(false); vibrate("light"); }}>Обмен сменами</button>
        <button data-lens-btn="soft" style={{ ...ghost, fontSize:12.5, padding:"9px 10px", flex:"1 1 46%" }} className="sa-btn"
          onClick={() => { setMix(m => m + 1); setMore(false);
            setMsg("Посев сменён. Жми «Заполнить черновик» для другого варианта"); setTimeout(() => setMsg(""), 4000); }}>
          Перемешать
        </button>
        <button data-lens-btn="soft" style={{ ...ghost, fontSize:12.5, padding:"9px 10px", flex:"1 1 46%" }} className="sa-btn"
          onClick={() => { snapUndo(); setLocks({}); setDirty(true); setMore(false); }}>Снять закрепления</button>
        <button style={{ ...ghost, fontSize:12.5, padding:"9px 10px", flex:"1 1 46%", borderColor: P.danger + "77", color: P.danger }} className="sa-btn"
          onClick={() => { setConfirmClear(true); setMore(false); }}>Очистить месяц</button>
        {/* v97 (Доп. 410): «График готов» и «Пожелания до…» карточкой в чат команды */}
        {chat && board && chat.api.cardSend && new Date(Y, M) >= new Date(now.getFullYear(), now.getMonth()) ? (
          <button data-lens-btn="main" style={{ ...btn, fontSize:12.5, padding:"9px 10px", flex:"1 1 100%", display:"flex", alignItems:"center", justifyContent:"center", gap:7 }} className="sa-btn" data-sched-chatnote=""
            onClick={() => { setChatNote({}); setMore(false); vibrate("light"); }}><IcoChat size={15} color={INK_DEEP} />Сообщить в чат команды</button>
        ) : null}
      </div>
    ) : null}
    {chatNote ? (() => {
      // v97: месяц — тот, что открыт; пожелания — до числа из правил (если ещё не прошло) или через неделю
      const t0 = new Date(), today0 = new Date(t0.getFullYear(), t0.getMonth(), t0.getDate());
      const iso = (dt) => dt.getFullYear() + "-" + String(dt.getMonth() + 1).padStart(2, "0") + "-" + String(dt.getDate()).padStart(2, "0");
      const wDl0 = (cfg?.rules || {}).wishDeadline || 0, dl0 = wDl0 ? new Date(Y, M, wDl0) : null;
      const maxD = new Date(today0.getTime() + 62 * 864e5);
      const defUntil = dl0 && dl0 >= today0 && dl0 <= maxD ? iso(dl0) : iso(new Date(today0.getTime() + 7 * 864e5));
      const until = chatNote.until || defUntil;
      const mon = MONTHS_N[M].toLowerCase();
      const send = (what) => {
        if (chatNote.busy) return;
        setChatNote((s) => ({ ...s, busy: what, err: "" })); vibrate("light");
        Promise.resolve(chat.api.cardSend(null, what === "wishes" ? { t: "sched", what: "wishes", month: mkey, until } : { t: "sched", month: mkey })).then((r) => {
          if (r && r.ok) { vibrate("success"); setChatNote((s) => ({ ...s, busy: null, done: what, row: r.msg && r.msg.id != null ? { msg: r.msg.id, chat: r.msg.chat } : null })); }
          else setChatNote((s) => ({ ...s, busy: null, err: boardErr(r) }));
        }).catch(() => setChatNote((s) => ({ ...s, busy: null, err: boardErr({ error: "net" }) })));
      };
      return (
        <div onClick={() => setChatNote(false)} style={veil(false)}>
          <div data-chatnote-sheet="" onClick={e => e.stopPropagation()} className="sa-fadein" style={sheetBox}>
            <div style={{ ...labelStyle(11.5), color:P.acc }}>Сообщить в чат команды</div>
            <div style={{ fontSize:12.5, color:P.sub, margin:"4px 0 12px", lineHeight:1.45 }}>Карточка уйдёт в «Вся команда»; у кого подключён Telegram, тому придёт и туда, с кнопкой в график.</div>
            {chatNote.done ? (<>
              <div data-chatnote-ok="" style={{ fontSize:13, color:P.text, lineHeight:1.45 }}>
                Готово: {chatNote.done === "wishes" ? "«Пожелания на " + mon + "» в чате команды." : "«График на " + mon + " готов» в чате команды."}</div>
              {chatNote.row ? <button className="sa-btn" onClick={() => { const rr = chatNote.row; setChatNote(false); toChat(rr); }}
                data-lens-btn="soft" style={{ ...ghostInk, width:"100%", marginTop:10, padding:"10px" }}>Открыть в чате</button> : null}
            </>) : (<>
              <button className="sa-btn" data-chatnote-ready="" disabled={dirty || !!chatNote.busy} onClick={() => send("ready")}
                data-lens-btn="main" style={{ ...btn, width:"100%", padding:"11px", opacity: dirty ? .5 : 1 }}>{chatNote.busy === "ready" ? "Отправляю…" : "График на " + mon + " готов"}</button>
              {dirty ? <div style={{ fontSize:11.5, color:P.warn, marginTop:6 }}>Сначала сохрани график: команда откроет сохранённый.</div> : null}
              <div style={{ ...labelStyle(11.5), color:P.sub, margin:"14px 0 6px" }}>Пожелания на {mon}: принимаем до</div>
              <div style={{ display:"flex", gap:8, alignItems:"center" }}>
                <input type="date" value={until} min={iso(today0)} max={iso(maxD)} onChange={(e) => setChatNote((s) => ({ ...s, until: e.target.value }))}
                  aria-label="Принимаем пожелания до" data-chatnote-until="" style={{ ...inp, flex:1, padding:"9px 10px", fontSize:13 }} />
                <button className="sa-btn" data-chatnote-wishes="" disabled={!!chatNote.busy || !until} onClick={() => send("wishes")}
                  data-lens-btn="soft" style={{ ...ghostInk, flex:"0 0 auto", padding:"9px 14px", fontSize:12.5 }}>{chatNote.busy === "wishes" ? "Отправляю…" : "Позвать"}</button>
              </div>
            </>)}
            {chatNote.err ? <div role="alert" style={{ fontSize:12, color:P.warn, marginTop:8 }}>{chatNote.err}</div> : null}
            <button className="sa-btn" onClick={() => setChatNote(false)} data-lens-btn="soft" style={{ ...ghost, width:"100%", marginTop:12, padding:"11px" }}>Закрыть</button>
          </div>
        </div>);
    })() : null}
    {shot ? (
      <div data-shot-card="" data-lens-edge="" style={{ ...card }}>
        <div style={eyebrow}><span>{shot.kind === "today" ? "Смена картинкой" : "График картинкой"}</span><span style={{ color:P.acc }}>{MONTHS_N[M]} {Y}</span></div>
        <img src={shot.url} alt="График" style={{ width:"100%", borderRadius:12, display:"block",
          border:`1px solid ${a11y ? pcolor("rgba(175,140,65,.3)") : pcolor("rgba(145,108,40,.32)")}` }} />
        <div style={{ display:"flex", gap:6, marginTop:10 }}>
          {[["chat","Для чата"],["a4","Лист A4"]].map(([k, t]) => (
            <button key={k} className="sa-btn" onClick={() => { URL.revokeObjectURL(shot.url); redrawShot(k); }}
              style={{ flex:1, padding:"8px 4px", borderRadius:999, cursor:"pointer", fontFamily:serif, fontSize:12.5,
                color: shotMode === k ? INK_DEEP : P.sub,
                background: shotMode === k ? pcss`linear-gradient(180deg,#E4C88C,${GOLD})` : "transparent",
                border:`1px solid ${shotMode === k ? GOLD : (a11y ? pcolor("rgba(175,140,65,.3)") : pcolor("rgba(145,108,40,.3)"))}`,
                fontWeight: shotMode === k ? "bold" : "normal" }}>{t}</button>
          ))}
        </div>
        <div style={{ display:"flex", gap:8, marginTop:8 }}>
          <button data-lens-btn="main" style={btn} className="sa-btn" onClick={shareShot}>Отправить</button>
          <button data-lens-btn="soft" style={ghost} className="sa-btn"
            onClick={() => { URL.revokeObjectURL(shot.url); setShot(null); }}>Закрыть</button>
        </div>
        <div style={{ fontSize:11, color:P.sub, marginTop:10, lineHeight:1.55 }}>
          {shot.kind === "today"
            ? (shotMode === "a4"
              ? "Печатный вид: светлый фон, крупные подписи (фамилия, должность и часы под каждым). Такую можно повесить на кухне. «Отправить» → «Напечатать»."
              : "Тёмный вид под чат, как в приложении. Для печати переключись на «Лист A4».")
            : (shotMode === "a4"
              ? "Лист A4 в альбомной, 300 точек на дюйм, свёрстан под чёрно-белую печать, праздники помечены точкой. «Отправить» → «Напечатать»."
              : "«Отправить» откроет системное меню, оттуда картинка уходит в рабочую группу одним касанием. Для печати переключись на «Лист A4».")}
        </div>
      </div>
    ) : null}

    {factEdit ? (() => {
      const fs = staff.find(x => String(x.id) === String(factEdit.id));
      const k = fs && plan[fs.id]?.[factEdit.d];
      const sh = k && shiftOf(k);
      if (!fs || !sh) return null;
      const planH = len(sh);
      const cur = facts[fs.id]?.[factEdit.d];
      const val = typeof cur === "number" ? cur : planH;
      const setFact = (v) => {
        setFacts(f => {
          const nx = { ...f, [fs.id]: { ...(f[fs.id] || {}) } };
          if (v === planH || v == null) { delete nx[fs.id][factEdit.d]; if (!Object.keys(nx[fs.id]).length) delete nx[fs.id]; }
          else nx[fs.id][factEdit.d] = v;
          return nx;
        });
        setDirty(true);
      };
      // v48: окошком сверху, поверх экрана. Раньше — карточкой над таблицей: из листа смены (внизу таблицы) она
      // открывалась за краем экрана, и казалось, что «Факт часов» не нажимается.
      return (
        <div onClick={() => setFactEdit(null)} style={veil(true)}>
        <div data-fact-sheet="" onClick={e => e.stopPropagation()} className="sa-fadein" style={dialogBox}>
          <div style={{ ...labelStyle(11.5), color:P.acc, marginBottom:4 }}>Факт часов · {DOWL[dow(factEdit.d)]} · {factEdit.d} {MONTHS_R[M]}</div>
          <div style={{ fontSize:14, color:P.text, marginBottom:8 }}>
            <b>{fs.name}</b> · {factEdit.d} {MONTHS_R[M]} · смена {sh.name} ({planH} ч по плану)
          </div>
          <div style={{ display:"flex", alignItems:"flex-end", gap:8, flexWrap:"wrap" }}>
            <Field label="Отработано по факту, ч" P={P}>
              <Num inp={inp} v={val} min={0} max={24} set={setFact} />
            </Field>
            {typeof cur === "number" ? (
              <button data-lens-btn="soft" style={{ ...ghostInk, padding:"9px 11px", fontSize:12.5 }} className="sa-btn"
                onClick={() => { setFact(null); vibrate("light"); }}>Вернуть по плану</button>
            ) : null}
            <button data-lens-btn="soft" style={{ ...ghostInk, padding:"9px 11px", fontSize:12.5 }} className="sa-btn"
              onClick={() => setFactEdit(null)}>Готово</button>
          </div>
          <div style={{ fontSize:11, color:P.sub, marginTop:8, fontStyle:"italic" }}>
            Часы и зарплата пересчитаются сразу. Не забудь «Сохранить», чтобы факт увидели все.
          </div>
        </div>
        </div>
      );
    })() : null}
    {/* Обмены, ждущие решения, — с v46 в карточке «Требует внимания» наверху (те же «Подтвердить / отклонить»). */}
    {/* v48: заметка ко дню — окошком сверху по тапу на число в шапке таблицы. Раньше карточка открывалась над
        таблицей, за краем экрана, — тап по числу выглядел так, будто ничего не произошло. */}
    {dayEdit ? (
      <div onClick={() => setDayEdit(null)} style={veil(true)}>
      <div data-note-sheet="" onClick={e => e.stopPropagation()} className="sa-fadein" style={dialogBox}>
        <div style={{ ...labelStyle(11.5), color:P.acc, marginBottom:4 }}>{upFirst(DOWL[dow(dayEdit)])} · {dayEdit} {MONTHS_R[M]}</div>
        <div style={{ fontSize:14, color:P.text, marginBottom:8 }}>
          Заметку ко дню <b>{dayEdit} {MONTHS_R[M]}</b> увидит вся команда
        </div>
        <Text inp={inp} v={days[dayEdit]?.note || ""} maxLength={80} style={{ width:"100%" }}
          set={val => { setDays(dd => ({ ...dd, [dayEdit]: { ...(dd[dayEdit] || {}), note: val || undefined } })); setDirty(true); }} />
        <div style={{ display:"flex", gap:8, marginTop:8 }}>
          <button data-lens-btn="soft" style={{ ...ghostInk, padding:"9px 11px", fontSize:12.5 }} className="sa-btn" onClick={() => setDayEdit(null)}>Готово</button>
        </div>
        <div style={{ fontSize:11, color:P.sub, marginTop:8, fontStyle:"italic" }}>
          Короткая строка у даты: банкет, инвентаризация, проверка. Не забудь «Сохранить».
        </div>
      </div>
      </div>
    ) : null}
    {confirmClear ? (
      <div data-lens-edge="" style={{ ...card, marginTop:10 }}>
        <div style={{ fontSize:14, lineHeight:1.6, color:P.text, marginBottom:10 }}>
          Что стереть за {MONTHS_N[M].toLowerCase()} {Y}? Расстановка и закрепления сотрутся
          <b> только в черновике</b>: на сервере всё останется, пока не нажмёшь «Сохранить».
          Передумал? «↩ Отменить» вернёт как было.
          {frozenBefore() > 1 && frozenBefore() <= DAYS ? <span> <b>Прошедшие дни и сегодня не трогаются</b>, сотрётся только будущее.</span> : null}
        </div>
        <button style={{ ...btn, background:P.dangerBg, color:P.dangerFg, width:"100%", boxSizing:"border-box", marginBottom:10 }}
          className="sa-btn" onClick={() => clearScope({})}>Стереть весь месяц</button>
        <div style={{ ...labelStyle(11.5), color:P.sub, marginBottom:6 }}>
          Или только одну должность
        </div>
        <div style={{ display:"flex", gap:6, flexWrap:"wrap", marginBottom:10 }}>
          {POS.filter(pp => staff.some(x => x.pos === pp.id)).map(pp => (
            <button key={pp.id} data-lens-btn="soft" style={{ ...ghost, padding:"7px 11px", fontSize:12.5 }} className="sa-btn"
              onClick={() => clearScope({ pos: pp.id })}>{pp.t}</button>
          ))}
        </div>
        <div style={{ ...labelStyle(11.5), color:P.sub, marginBottom:6 }}>
          Или одного сотрудника
        </div>
        <select style={{ ...inp, width:"100%", boxSizing:"border-box", marginBottom:10 }} value=""
          onChange={e => { if (e.target.value) clearScope({ staffId: e.target.value }); }}>
          <option value="">Выбрать сотрудника…</option>
          {staff.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}
        </select>
        <div style={{ ...labelStyle(11.5), color:P.sub, marginBottom:6 }}>
          Дать смены новенькому
        </div>
        <div style={{ fontSize:11, color:P.sub, lineHeight:1.5, marginBottom:8 }}>
          Сначала добавь человека в настройках. Он получит только свободные
          дыры будущих дней, чужие смены не изменятся.
        </div>
        <select style={{ ...inp, width:"100%", boxSizing:"border-box", marginBottom:10 }} value=""
          onChange={e => { if (e.target.value) onboardNew(e.target.value); }}>
          <option value="">Выбрать новенького…</option>
          {staff.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}
        </select>
        <div style={{ ...labelStyle(11.5), color:P.sub, marginBottom:6 }}>
          Раздать смены уходящего
        </div>
        <div style={{ fontSize:11, color:P.sub, lineHeight:1.5, marginBottom:8 }}>
          Чужие смены останутся как есть: генератор заполнит только освободившиеся
          дни, соблюдая отдых, «подряд» и нормы.
        </div>
        <select style={{ ...inp, width:"100%", boxSizing:"border-box", marginBottom:10 }} value=""
          onChange={e => { if (e.target.value) redistribute(e.target.value); }}>
          <option value="">Выбрать уходящего…</option>
          {staff.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}
        </select>
        <button data-lens-btn="soft" style={{ ...ghost, width:"100%", boxSizing:"border-box" }} className="sa-btn"
          onClick={() => setConfirmClear(false)}>Отмена</button>
      </div>
    ) : null}
    {msg ? <div style={{ textAlign:"center", fontSize:12.5, color:P.sub, marginTop:8 }}>{msg}</div> : null}

    {today ? (
      <div data-lens-edge="" data-sched-today={todayOpen ? "open" : "closed"} ref={(el) => {
        todayRef.current = el;
        // v149: пришли из совета — карточку «Сегодня» показать на экране один раз, когда она появилась
        if (el && startToday && !todayShown.current) { todayShown.current = true; setTimeout(() => { try { el.scrollIntoView({ block: "center", behavior: "smooth" }); } catch (e) {} }, 250); }
      }} style={card}>
        {/* Шапка. Стрелка сидела в конце строки «старший: ФАМИЛИЯ ИМЯ», строка
            переносилась, и стрелка уезжала под текст отдельным огрызком —
            целиться в неё было нечем. Теперь она в кружке фиксированного
            размера справа и не переносится никогда. Имя старшего в раскрытом
            виде убрано: оно уже подписано под его лицом. */}
        <div style={{ ...eyebrow, cursor:"pointer", alignItems:"center", gap:8 }}
          onClick={() => { setTodayOpen(o => !o); setCallWho(null); vibrate("light"); }}
          {...onActivate(() => { setTodayOpen(o => !o); setCallWho(null); })}>
          <span style={{ flex:1, minWidth:0 }}>Сегодня · {today} {MONTHS_R[M]}{closedOf(today) ? " · заведение закрыто" : ""}</span>
          {!todayOpen && leadOn(today) ? (
            <span style={{ color:P.acc, minWidth:0, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>
              старший: {fullName(leadOn(today))}
            </span>
          ) : null}
          <span data-lens="disc" style={{ flexShrink:0, width:26, height:26, borderRadius:"50%", display:"grid", placeItems:"center",
            fontSize:11, color:P.acc,
            border:`1px solid ${a11y ? pcolor("rgba(150,112,40,0.35)") : pcolor("rgba(145,108,40,0.4)")}`,
            background: a11y ? "rgba(250,242,222,0.7)" : "rgba(255,250,238,0.04)" }}>
            {todayOpen ? "▴" : "▾"}
          </span>
        </div>
        {!todayOpen ? (() => {
          // Свёрнутая сводка — миниатюра раскрытой карточки: те же лица, только
          // мельче и внахлёст, сгруппированные по времени прихода. Было сплошной
          // строкой «Менеджер 1/1 Хостес 1/1 Бар 1/2! …», где недобор приходилось
          // выискивать в потоке текста. Группировка по часу показывает то, чего
          // счёт по должностям не показывал вовсе: в 11:00 людей пятеро,
          // а в 17:00 всего двое.
          const onAll = staff.filter(x => shiftOf(plan[x.id]?.[today]));
          const gaps = holesByHour(today);                   // дырка — в свою группу по времени
          const holes = Object.values(gaps).flat();
          if (!onAll.length && !holes.length) return null;
          // Группы по часу начала: у смен разное время, и порядок должен идти
          // по нему, а не по алфавиту смен.
          const byHour = {};
          onAll.forEach(x => {
            const sh = shiftOf(plan[x.id][today]);
            (byHour[sh.from] = byHour[sh.from] || []).push({ who: x, sh });
          });
          Object.keys(gaps).forEach(h => { if (!byHour[h]) byHour[h] = []; });
          const hours = Object.keys(byHour).map(Number).sort((a, b) => a - b);
          // v46: кружки 30 px и буквы 11 px (были 26 и 9 — внахлёст не читались)
          const dot = (extra) => ({ width:30, height:30, borderRadius:"50%", flexShrink:0,
            display:"grid", placeItems:"center", fontFamily:serif, fontSize:11,
            color:P.text, boxSizing:"border-box", ...extra });
          const openIt = () => { setTodayOpen(true); vibrate("light"); };
          return (
            // Раскрывалось только крошечной стрелкой в шапке — целиться в неё
            // неудобно, и непонятно, что карточка вообще раскрывается.
            <div onClick={openIt} {...onActivate(openIt)} style={{ marginTop:6, cursor:"pointer" }}>
              {hours.map((h) => {
                const list = byHour[h];
                const c = list[0] && colorOf(list[0].sh.k);
                const mine = gaps[h] || [];
                return (
                  <div key={h} style={{ display:"flex", alignItems:"center", gap:8, marginBottom:6 }}>
                    <span style={{ flex:"0 0 38px", fontFamily:mono, fontSize:9,
                      color: c ? (a11y ? c.fgL : c.fg) : P.sub }}>{h}:00</span>
                    <div style={{ flex:1, display:"flex", minWidth:0 }}>
                      {list.slice(0, 6).map((o, oi) => {
                        const lead = leadOn(today) === o.who.name;
                        const lt = lateOf(o.who.id, today);   // v99 (Доп. 412): предупредил(а), что опаздывает
                        return (
                          <span key={o.who.id} title={o.who.name + (lt ? ", опаздывает: к " + lt.eta : "")} style={dot({ marginLeft: oi ? -6 : 0, position:"relative",
                            background: lead
                              ? pcss("linear-gradient(180deg,rgba(214,178,102,0.26),rgba(214,178,102,0.10))")
                              : (a11y ? "rgba(250,242,222,0.85)" : bsurf("#2A1F0E")),
                            border:`1px solid ${lead ? GOLD : (a11y ? pcolor("rgba(150,112,40,0.4)") : pcolor("rgba(145,108,40,0.5)"))}`,
                            boxShadow:"inset 0 1px 0 rgba(255,255,255,0.12)" })}>
                            {initialsOf(o.who.name)}<FaceImg who={{ full: o.who.name }} />
                            {lt ? <span data-today-late={o.who.id} aria-hidden="true" style={{ position:"absolute", top:-4, left:-4, width:15, height:15, borderRadius:"50%",
                              display:"grid", placeItems:"center", background: a11y ? "#FFF6EE" : bsurf("#2A1F0E"), border:`1px solid ${P.warn}` }}><IcoLate size={10} color={P.warn} /></span> : null}
                          </span>
                        );
                      })}
                      {list.length > 6 ? (
                        <span style={dot({ marginLeft:-6, fontFamily:mono, fontSize:10, color:P.sub,
                          background: a11y ? "rgba(250,242,222,0.85)" : bsurf("#2A1F0E"),
                          border:`1px solid ${a11y ? pcolor("rgba(150,112,40,0.4)") : pcolor("rgba(145,108,40,0.5)")}` })}>
                          +{list.length - 6}
                        </span>
                      ) : null}
                      {mine.map((t, mi) => (
                        <span key={"h" + mi} title={"не хватает: " + t} style={dot({ marginLeft: (list.length || mi) ? -6 : 0,
                          fontSize:12.5, color:P.warn, background: a11y ? "rgba(255,245,245,0.9)" : bsurf("#1A1008"),
                          border:`1px dashed ${P.warn}99` })}>+</span>
                      ))}
                    </div>
                  </div>
                );
              })}
              {holes.length ? (
                <div style={{ fontSize:11, color:P.warn, marginTop:2 }}>
                  не хватает: {Array.from(new Set(holes)).join(", ").toLowerCase()}
                </div>
              ) : null}
              {(() => { const ll = onAll.map(x => ({ x, l: lateOf(x.id, today) })).filter(y => y.l);   /* v99 (Доп. 412): кто предупредил об опоздании */
                return ll.length ? (
                  <div data-today-lates={ll.length} style={{ display:"flex", alignItems:"center", gap:5, fontSize:11, color:P.warn, marginTop:2 }}>
                    <IcoLate size={11} color={P.warn} />
                    <span>{ll.length > 1 ? "опаздывают: " : "опаздывает: "}{ll.map(y => y.x.name + " к " + y.l.eta + (y.l.ok ? " (принято)" : "")).join(", ")}</span>
                  </div>) : null; })()}
              <div style={{ fontSize:11, color:P.sub, fontStyle:"italic", marginTop:4 }}>тап покажет, кто в смене
                {/* v49: тот же день по часам, что по тапу на число в таблице */}
                {" · "}<span data-today-hours="" onClick={e => { e.stopPropagation(); setBossDay(today); vibrate("light"); }}
                  style={{ color:P.acc, fontStyle:"normal", cursor:"pointer" }}>по часам ›</span></div>
            </div>
          );
        })() : null}
        {/* v49 (Доп. 362): строки «месяц ███ 94%» и «на неделе не хватает 4 смен, тяжелее всего сб 17 · показать ›»
            переехали в карточку «Смены» — к полоске месяца и «‹ 12–18 октября ›»: там же покрытие, недобор по дням и выбор
            недели. В «Сегодня» осталось только сегодняшнее. */}
        {todayOpen ? <>
        {days[today]?.note ? (
          <div style={{ fontSize:12.5, color:P.acc, margin:"2px 0 6px" }}>✎ {days[today].note}</div>
        ) : null}
        {(() => {
          const dm = String(today).padStart(2, "0") + "." + String(M + 1).padStart(2, "0");
          const bd = staff.filter(x => (x.bday || "") === dm);
          return bd.length ? (
            <div style={{ fontSize:12.5, color:P.acc, margin:"2px 0 6px" }}>День рождения: {bd.map(x => x.name).join(", ")}</div>
          ) : null;
        })()}
        {(() => {
          // v108 (Доп. 421): годовщина — по «В команде с»: «Годовщина: Соколова Вера (год)»
          const iso = Y + "-" + String(M + 1).padStart(2, "0") + "-" + String(today).padStart(2, "0");
          const an = staff.map((x) => ({ x, d: cheersDue(iso, { joined: x.joined }).find((q) => q.kind === "anniv") })).filter((q) => q.d);
          return an.length ? (
            <div style={{ fontSize:12.5, color:P.acc, margin:"2px 0 6px" }} data-sched-anniv="">Годовщина: {an.map((q) => q.x.name + " (" + yearsWord(q.d.years) + ")").join(", ")}</div>
          ) : null;
        })()}
        {/* Раскрыто — лица. Список «должность: капсула, капсула» отвечал на
            вопрос «сколько», но не на «кто»: фамилии сливались в поток. Кружок
            с инициалами узнаётся быстрее строки, буква смены стоит значком в
            углу, должность подписана под именем — это заодно разводит
            совпадающие инициалы. Дырка — пунктирный кружок в том же ряду:
            раньше она существовала только цифрой 1/2 слева, и ряд людей
            выглядел законченным. */}
        {(() => {
          const cards = [];
          POS.forEach(({ id: pos, t }) => {
            const n = needOf(today)[pos] || 0;
            const onDuty = staff.filter(x => x.pos === pos && shiftOf(plan[x.id]?.[today]));
            if (!n && !onDuty.length) return;
            onDuty.forEach(x => cards.push({ kind:"who", who:x, pos:t, k:plan[x.id][today] }));
            const have = onDuty.filter(x => !shiftOf(plan[x.id][today]).extra).length;
            for (let i = have; i < n; i++) cards.push({ kind:"gap", pos:t });
          });
          if (!cards.length) return null;
          return (
            <div style={{ display:"flex", flexWrap:"wrap", gap:"14px 8px", marginTop:4 }}>
              {cards.map((c, ci) => {
                if (c.kind === "gap") return (
                  <div key={"g" + ci} style={{ width:60, textAlign:"center" }}>
                    <div style={{ width:44, height:44, borderRadius:"50%", margin:"0 auto 5px",
                      display:"grid", placeItems:"center", fontSize:18, color:P.warn,
                      border:`1px dashed ${P.warn}8C`, background: a11y ? "rgba(255,245,245,0.75)" : "rgba(224,120,120,0.05)" }}>+</div>
                    <div style={{ fontSize:11, color:P.warn, lineHeight:1.3 }}>нужен</div>
                    <div style={{ fontSize:9, color:P.warn, opacity:.8 }}>{c.pos.toLowerCase()}</div>
                  </div>
                );
                const col = colorOf(c.k), lead = leadOn(today) === c.who.name;
                const on = callWho === c.who.id;
                // v160 (Доп. 485): есть что показать в строке под сеткой — телефон или фото (его там открывают крупно)
                const canTap = !!c.who.phone || !!staffPhotoOf(knownPeople, { full: c.who.name });
                return (
                  // Нажимается вся карточка, а не только кружок: раньше было
                  // непонятно, куда целиться, и тап по имени ничего не давал.
                  <div key={c.who.id} data-today-card={c.who.id}
                    onClick={canTap ? () => { setCallWho(on ? null : c.who.id); vibrate("light"); } : undefined}
                    {...(canTap ? onActivate(() => setCallWho(on ? null : c.who.id)) : {})}
                    style={{ width:60, textAlign:"center", cursor: canTap ? "pointer" : "default",
                      borderRadius:12, padding:"3px 0",
                      background: on ? (a11y ? pcolor("rgba(214,178,102,0.16)") : pcolor("rgba(214,178,102,0.10)")) : "transparent" }}>
                    <div style={{ position:"relative", width:44, margin:"0 auto 5px" }}>
                      <div data-lens={lead ? "ring" : "person"} style={{ position:"relative", width:44, height:44, borderRadius:"50%", display:"grid", placeItems:"center",
                          fontFamily:serif, fontSize:14, color:P.text,
                          background: lead
                            ? pcss("linear-gradient(180deg,rgba(214,178,102,0.26),rgba(214,178,102,0.10))")
                            : (a11y ? "rgba(250,242,222,0.8)" : "linear-gradient(180deg,rgba(255,250,238,0.09),rgba(255,250,238,0.03))"),
                          border:`1px solid ${lead ? GOLD : (a11y ? pcolor("rgba(150,112,40,0.42)") : pcolor("rgba(145,108,40,0.42)"))}`,
                          boxShadow: lead
                            ? pcss("inset 0 0 14px rgba(255,240,205,0.14), inset 0 1px 0 rgba(255,255,255,0.22), 0 0 0 3px rgba(214,178,102,0.16)")
                            : (a11y ? "inset 0 0 14px rgba(255,255,255,0.5), inset 0 1px 0 rgba(255,255,255,0.8)" : "inset 0 0 14px rgba(255,248,230,0.07), inset 0 1px 0 rgba(255,255,255,0.12)") }}>
                        {initialsOf(c.who.name)}<FaceImg who={{ full: c.who.name }} />
                      </div>
                      {lateOf(c.who.id, today) ? <span data-today-late={c.who.id} aria-hidden="true" style={{ position:"absolute", left:-3, top:-2, width:17, height:17, borderRadius:"50%",
                        display:"grid", placeItems:"center", background: a11y ? "#FFF6EE" : bsurf("#2A1F0E"), border:`1px solid ${P.warn}` }}><IcoLate size={11} color={P.warn} /></span> : null}
                      {col ? (
                        <span style={{ position:"absolute", right:-3, bottom:-2, width:17, height:17, borderRadius:6,
                          display:"grid", placeItems:"center", fontFamily:mono, fontSize:9,
                          color: a11y ? col.fgL : col.fg, background: a11y ? col.bgL : bsurf("#2A1F0E"),
                          border:`1px solid ${a11y ? col.bdL : col.bd}` }}>{c.k}</span>
                      ) : null}
                    </div>
                    <div style={{ fontSize:11, color:P.text, lineHeight:1.3 }}>{c.who.name.split(" ")[0]}</div>
                    <div style={{ fontSize:9, color: on ? P.acc : P.sub }}>{lead ? "старший" : c.pos.toLowerCase()}</div>
                    {(() => { const lt = lateOf(c.who.id, today); return lt ? <div style={{ fontSize:9, color:P.warn, lineHeight:1.3 }}>опоздает, к {lt.eta}</div> : null; })()}
                  </div>
                );
              })}
            </div>
          );
        })()}
        {/* Номер во всю ширину под сеткой. Раньше ссылка стояла внутри колонки
            шириной 60 px и разваливалась на четыре строки внутри кружка. */}
        {(() => {
          if (!callWho) return null;
          const w = staff.find(q => String(q.id) === String(callWho));
          if (!w || !(w.phone || staffPhotoOf(knownPeople, { full: w.name }))) return null;
          return (
            <div data-today-call={w.id} style={{ display:"flex", alignItems:"center", gap:10, marginTop:10, padding:"9px 12px",
              borderRadius:12,
              background: a11y ? "rgba(250,242,222,0.7)" : "rgba(255,250,238,0.04)",
              border:`1px solid ${a11y ? pcolor("rgba(150,112,40,0.3)") : pcolor("rgba(145,108,40,0.3)")}`,
              boxShadow: a11y ? "inset 0 0 14px rgba(255,255,255,0.5)" : "inset 0 0 14px rgba(255,248,230,0.05)" }}>
              {/* v160 (Доп. 485): фото выбранного сотрудника; нажал — крупно. Телефона нет, а фото есть — строка всё равно есть */}
              <FaceChip who={{ full: w.name }} size={34} sub={posName(w.pos)} />
              <span style={{ flex:1, minWidth:0, fontSize:12.5, color:P.text, whiteSpace:"nowrap",
                overflow:"hidden", textOverflow:"ellipsis" }}>{w.name}</span>
              {w.phone ? <a href={telHref(w.phone)} onClick={e => e.stopPropagation()}
                style={{ display:"inline-flex", alignItems:"center", gap:6, flexShrink:0, textDecoration:"none",
                  fontFamily:mono, fontSize:12.5, fontWeight:700, color:INK_DEEP, whiteSpace:"nowrap",
                  background:pcss`linear-gradient(180deg,#E4C88C,${GOLD})`, padding:"6px 13px", borderRadius:999 }}>
                <IcoPhone size={12} color={INK_DEEP} sw={2.1} />{w.phone}
              </a> : <span style={{ flexShrink:0, fontSize:12, color:P.sub }}>телефона нет в графике</span>}
            </div>
          );
        })()}
        <div onClick={() => { setTodayOpen(false); setCallWho(null); vibrate("light"); }}
          {...onActivate(() => { setTodayOpen(false); setCallWho(null); })}
          style={{ marginTop:12, paddingTop:9, textAlign:"center", cursor:"pointer", fontSize:12.5, color:P.sub,
            borderTop:`1px dashed ${a11y ? pcolor("rgba(120,90,30,0.25)") : "rgba(255,255,255,0.1)"}` }}>
          свернуть ▴
        </div>
        <button data-lens-btn="soft" style={{ ...ghost, width:"100%", boxSizing:"border-box", padding:"9px 10px", fontSize:12.5, marginTop:10 }}
          className="sa-btn" disabled={shotBusy} onClick={() => exportToday()}>
          {shotBusy ? "Собираю…" : "Сегодня картинкой в чат"}
        </button>
        <button data-today-hours="" data-lens-btn="soft" style={{ ...ghostInk, width:"100%", boxSizing:"border-box", padding:"9px 10px", fontSize:12.5, marginTop:8 }}
          className="sa-btn" onClick={() => { setBossDay(today); vibrate("light"); }}>Сегодня по часам ›</button>
        </> : null}
      </div>
    ) : null}
    <div data-lens-edge="" style={card} data-sched-gridcard="">
      {/* v49 (Доп. 362): «неделя / месяц» — переключателем в заголовке; покрытие — крупно под ним, у полоски месяца */}
      <div style={eyebrow}>
        <span>Смены</span>
        {staff.length ? (
          <span data-sched-weekmode="" data-lens-seg="flat" style={{ display:"inline-flex", padding:3, gap:2, borderRadius:999, flexShrink:0, textTransform:"none", letterSpacing:0,
            border:`1px solid ${a11y ? pcolor("rgba(175,140,65,0.3)") : pcolor("rgba(150,112,42,0.3)")}`, background: a11y ? pcolor("rgba(120,90,30,0.08)") : "rgba(0,0,0,0.25)" }}>
            {[["week", "неделя"], ["month", "месяц"]].map(([kv, t]) => {
              const onB = kv === "month" ? weekIdx == null : weekIdx != null;
              const pickWeek = () => { if (kv === "month") { setWeekIdx(null); } else if (weekIdx == null) {
                const td = (now.getFullYear() === Y && now.getMonth() === M) ? now.getDate() : 1;
                const wi = weeks.findIndex(w => w.includes(td)); setWeekIdx(wi >= 0 ? wi : 0); } vibrate("light"); };
              return (
                <button key={kv} className="sa-btn" aria-pressed={onB} data-lens-btn={onB ? "tab" : undefined} onClick={pickWeek}
                  style={{ border:"none", cursor:"pointer", padding:"5px 12px", borderRadius:999, fontFamily:serif, fontSize: tsize(11.5, 12.5),
                    background: onB ? pcss`linear-gradient(180deg,#E4C88C,${GOLD})` : "transparent", color: onB ? INK_DEEP : P.sub, fontWeight: onB ? "bold" : "normal" }}>{t}</button>
              );
            })}
          </span>
        ) : <span style={{ color:P.acc }}>{need ? `покрытие ${covShown}%` : "—"}</span>}
      </div>

      {!staff.length ? (
        <div style={{ color:P.sub, fontSize:12.5, lineHeight:1.6 }}>
          В заведении пока нет сотрудников. Добавь людей в настройках графика,
          и появится таблица.
        </div>
      ) : (
        <>
        {/* v49 (Доп. 362): весь месяц — одной полоской. Высота столбика — уровень дня (пик выше), красный — где не хватает
            людей, сегодня — в кольце, прошедшие дни бледнее, выбранная неделя — в рамке. Тап по дню — его неделя в таблице.
            Под полоской — «‹ 12–18 октября ›» со строкой недели. Раньше: шесть кнопок недель и «весь месяц» отдельной
            строкой, а «месяц 94%» и «на неделе не хватает…» — в карточке «Сегодня». */}
        {(() => {
          const gapOf = (d) => { const nd = needOf(d); let miss = 0;
            POS.forEach(({ id: pos }) => { const n = nd[pos] || 0; if (!n) return;
              const have = staff.filter(x => { const q = x.pos === pos && shiftOf(plan[x.id]?.[d]); return q && !q.extra; }).length;
              if (have < n) miss += n - have; });
            return miss; };
          const gaps = Array.from({ length: DAYS }, (_, i) => gapOf(i + 1));
          const total = gaps.reduce((a, b) => a + b, 0);
          const todayD = (now.getFullYear() === Y && now.getMonth() === M) ? now.getDate() : 0;
          const selW = weekIdx != null ? weeks[weekIdx] : null;
          const okC = a11y ? "#2C6B48" : "#8AD8AF";
          const pctC = covShown >= 95 ? okC : covShown >= 75 ? (a11y ? pcolor("#7A5A22") : pcolor("#E9CF93")) : P.warn;
          const smen = (n) => (n % 10 === 1 && n % 100 !== 11 ? "смена" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? "смены" : "смен");
          const lbl = [1, ...Array.from({ length: DAYS }, (_, i) => i + 1).filter(d => d > 1 && dow(d) === 0)];
          const wk = selW || [];
          const wGaps = wk.map(d => ({ d, m: gaps[d - 1] })), wTot = wGaps.reduce((a, g) => a + g.m, 0);
          const worst = wGaps.slice().sort((a, b) => b.m - a.m)[0];
          const stepBtn = (dis) => ({ width:34, height:34, borderRadius:"50%", flexShrink:0, cursor: dis ? "default" : "pointer", display:"grid", placeItems:"center", padding:0,
            fontSize:16, color:GOLD, fontFamily:serif, opacity: dis ? 0.35 : 1, background: a11y ? "rgba(255,252,244,0.6)" : "rgba(255,250,238,0.03)",
            border:`1px solid ${a11y ? pcolor("rgba(139,106,48,0.45)") : pcolor("rgba(200,169,110,0.45)")}` });
          return (
            <div data-sched-strip="" style={{ marginBottom:10 }}>
              <div style={{ display:"flex", alignItems:"baseline", gap:8, flexWrap:"wrap" }}>
                <b data-strip-pct="" style={{ fontFamily:ACCENT_SERIF, fontWeight:700, fontSize:22, lineHeight:1, color:pctC }}>{need ? covShown + "%" : "—"}</b>
                <span style={{ fontSize:12.5, color:P.sub }}>покрытие · {total
                  ? <>не хватает <b style={{ color:P.warn }}>{total}</b> {smen(total)} за месяц</>
                  : <span style={{ color:okC }}>все смены месяца закрыты</span>}</span>
              </div>
              <div style={{ position:"relative", marginTop:10 }}>
                {selW ? <i data-strip-sel={selW[0] + "-" + selW[selW.length - 1]} style={{ position:"absolute", top:-4, height:40, borderRadius:8, pointerEvents:"none",
                  left:`calc(${((selW[0] - 1) / DAYS) * 100}% - 1px)`, width:`calc(${(selW.length / DAYS) * 100}% + 2px)`,
                  border:`1px solid ${a11y ? pcolor("rgba(139,106,48,0.6)") : pcolor("rgba(214,178,102,0.6)")}`, background: a11y ? pcolor("rgba(214,178,102,0.14)") : pcolor("rgba(214,178,102,0.09)"),
                  boxShadow:pcss("0 0 10px rgba(214,178,102,0.16)") }} /> : null}
                <div style={{ display:"flex", alignItems:"flex-end", height:32, position:"relative" }}>
                  {gaps.map((g, i) => {
                    const d = i + 1, lv = lvlOf(d), past = todayD && d < todayD, isT = d === todayD, we = dow(d) >= 5, cl = lv === 0;   // v214: закрыто — пунктирный пенёк
                    const ok1 = a11y ? (we ? pcss("linear-gradient(180deg,#D2B272,#A8823E)") : pcss("linear-gradient(180deg,#E2CB98,#C2A066)"))
                      : (we ? pcss("linear-gradient(180deg,rgba(233,207,147,0.85),rgba(168,133,63,0.75))") : pcss("linear-gradient(180deg,rgba(214,178,102,0.55),rgba(150,115,50,0.45))"));
                    return (
                      <button key={d} className="sa-btn" data-strip-day={d} data-strip-short={g} data-strip-closed={cl ? "1" : undefined}
                        aria-label={`${d} ${MONTHS_R[M]}, ${DOWF[dow(d)]}${cl ? ", заведение закрыто" : g ? ": не хватает " + g : ""}${isT ? ", сегодня" : ""}`}
                        onClick={() => { const wi = weeks.findIndex(w => w.includes(d)); if (wi >= 0) setWeekIdx(wi); vibrate("light"); }}
                        style={{ flex:"1 1 0", minWidth:0, height:"100%", padding:"0 1.4px", border:"none", background:"transparent", cursor:"pointer", display:"flex", alignItems:"flex-end" }}>
                        <span style={{ display:"block", width:"100%", boxSizing:"border-box", height: cl ? 7 : lv === 3 ? 30 : lv === 2 ? 24 : 18, borderRadius:3, opacity: past ? 0.42 : 1,
                          border: cl ? `1px dashed ${a11y ? pcolor("rgba(139,106,48,0.55)") : pcolor("rgba(200,169,110,0.5)")}` : "none",
                          background: cl ? "transparent" : g ? (g > 1 ? "linear-gradient(180deg,#F0A0A0,#C25A5A)" : "linear-gradient(180deg,#E8A8A0,#B86A60)") : ok1,
                          boxShadow: isT ? `0 0 0 1.5px ${a11y ? "#FFFCF4" : "#1A1408"}, 0 0 0 3px ${a11y ? pcolor("#7A5A22") : pcolor("#F3E3B8")}` : g ? "0 0 6px rgba(224,120,120,0.45)" : "none" }} />
                      </button>
                    );
                  })}
                </div>
                <div style={{ position:"relative", height:13, marginTop:5 }}>
                  {lbl.map(d => <span key={d} style={{ position:"absolute", left:`calc(${((d - 1) / DAYS) * 100}% + 1px)`, fontFamily:mono, fontSize:9, lineHeight:1,
                    color: selW && selW.includes(d) ? P.acc : P.sub }}>{d}</span>)}
                </div>
              </div>
              {selW ? (
                <div data-sched-stepper="" style={{ display:"flex", alignItems:"center", gap:10, marginTop:6 }}>
                  <button className="sa-btn" data-lens="disc" data-lens-chev="l" aria-label="Предыдущая неделя" disabled={weekIdx === 0} onClick={() => { setWeekIdx(Math.max(0, weekIdx - 1)); vibrate("light"); }}
                    style={stepBtn(weekIdx === 0)}>‹</button>
                  <div style={{ flex:1, minWidth:0, textAlign:"center" }}>
                    <div data-stepper-week="" style={{ fontSize:15, color:P.text }}>{wk.length > 1 ? `${wk[0]}–${wk[wk.length - 1]}` : wk[0]} {MONTHS_R[M]}</div>
                    <div data-stepper-sub="" style={{ fontSize:11.5, color:P.sub, marginTop:1 }}>
                      {wTot ? <>не хватает <b style={{ color:P.warn }}>{wTot}</b> {smen(wTot)}{worst && worst.m ? <> · тяжелее всего <b style={{ color:P.text }}>{DOWL[dow(worst.d)]} {worst.d}</b></> : null}</>
                        : <span style={{ color:okC }}>неделя закрыта полностью</span>}
                    </div>
                  </div>
                  <button className="sa-btn" data-lens="disc" data-lens-chev="r" aria-label="Следующая неделя" disabled={weekIdx >= weeks.length - 1} onClick={() => { setWeekIdx(Math.min(weeks.length - 1, weekIdx + 1)); vibrate("light"); }}
                    style={stepBtn(weekIdx >= weeks.length - 1)}>›</button>
                </div>
              ) : null}
            </div>
          );
        })()}
        <div style={{ fontSize:11, color:P.sub, fontStyle:"italic", marginBottom:6 }}>
          {swap
            ? (swapSel ? "Теперь тапни вторую клетку, и смены поменяются местами" : "Обмен: тапни первую клетку")
            : weekIdx == null
            ? (monthFits ? "Весь месяц целиком. Тап по полоске откроет неделю крупнее" : "Весь месяц: таблица листается вбок. Тап по полоске откроет неделю без прокрутки")
            : ""}
        </div>
        {/* Легенда по запросу: на экране она стояла каждый день и вытесняла
            таблицу вниз, а нужна при первом знакомстве и изредка потом. */}
        <div style={{ margin:"2px 0 7px" }}>
          <span onClick={() => { setLegend(l => !l); vibrate("light"); }} {...onActivate(() => setLegend(l => !l))}
            style={{ fontSize:11, color: legend ? GOLD : P.sub, cursor:"pointer" }}>
            {legend ? "скрыть обозначения ▴" : "что означают буквы? ▾"}
          </span>
        </div>
        <div style={{ display: legend ? "flex" : "none", alignItems:"center", gap:8, flexWrap:"wrap", margin:"2px 0 9px" }}>
          {(cfg.shifts || []).map((sh2, i2) => {
            const c2 = SHIFT_COLORS[i2 % SHIFT_COLORS.length];
            return (
              <span key={sh2.k} style={{ display:"inline-flex", alignItems:"center", gap:4, fontSize:11, color:P.sub }}>
                <span style={{ width:16, height:16, borderRadius:6, display:"grid", placeItems:"center", fontSize:9,
                  color: a11y ? c2.fgL : c2.fg, background: a11y ? c2.bgL : c2.bg,
                  border:`1px solid ${a11y ? c2.bdL : c2.bd}` }}>{sh2.k}</span>
                {sh2.name} <span style={{ fontFamily:mono, fontSize:9, opacity:.75 }}>
                  {sh2.from}:00–{sh2.to > 24 ? sh2.to - 24 : sh2.to}:00</span>
              </span>
            );
          })}
          <span style={{ display:"inline-flex", alignItems:"center", gap:4, fontSize:11, color:P.sub }}>
            <span style={{ width:16, height:16, borderRadius:6, display:"grid", placeItems:"center", fontSize:9,
              color: a11y ? "#8B3020" : "#E0A0A0", background: a11y ? "rgba(224,120,120,.14)" : "rgba(224,120,120,.10)",
              border:"1px solid rgba(224,120,120,.35)" }}>О</span>
            отпуск
          </span>
          <span style={{ display:"inline-flex", alignItems:"center", gap:4, fontSize:11, color:P.sub }}>
            <span style={{ width:16, height:16, borderRadius:6, display:"grid", placeItems:"center", fontSize:12.5,
              fontWeight:600, color: a11y ? "#6B5B40" : "#9A8C74" }}>✕</span>
            пост. выходной
          </span>
          {(cfg.rules.closedDows || []).length || Object.values(days || {}).some(o => o && o.closed === true) ? (
            <span data-legend-closed="" style={{ display:"inline-flex", alignItems:"center", gap:4, fontSize:11, color:P.sub }}>
              <span style={{ width:16, height:16, borderRadius:6, background: closedBg, border:`1px solid ${a11y ? pcolor("rgba(139,106,48,0.35)") : pcolor("rgba(200,169,110,0.3)")}`, boxSizing:"border-box" }} />
              заведение закрыто
            </span>) : null}
        </div>
        {/* Доп. 257: фильтр по позиции — таблица на 20 человек не влезает в экран */}
        {(() => {
          const groups = POS.map(pp => ({ ...pp, n: staff.filter(x => x.pos === pp.id).length })).filter(g => g.n);
          if (groups.length < 2 || staff.length < 8) return null;   // Доп. 262: на маленькой команде фильтр — лишний шум
          const chip = (on) => ({ padding:"5px 11px", borderRadius:999, fontSize:11, cursor:"pointer", whiteSpace:"nowrap", flexShrink:0,
            border:`1px solid ${on ? GOLD : (a11y ? pcolor("rgba(175,140,65,0.3)") : pcolor("rgba(150,112,42,0.3)"))}`,
            background: on ? pcolor("rgba(214,178,102,0.16)") : "transparent", color: on ? P.text : P.sub });
          return (
            <div className="sa-hscroll" style={{ display:"flex", gap:6, margin:"0 0 8px", overflowX:"auto", paddingBottom:2 }}>
              <span style={chip(!posFilter)} onClick={() => { setPosFilter(""); vibrate("light"); }}>Все · {staff.length}</span>
              {groups.map(g => <span key={g.id} style={chip(posFilter === g.id)} onClick={() => { setPosFilter(posFilter === g.id ? "" : g.id); vibrate("light"); }}>{g.t} · {g.n}</span>)}
            </div>
          );
        })()}
        {/* v49: неделя — во всю высоту, без прокрутки внутри коробки; числа прилипают к верху экрана (ui/css.js, sa-wk) */}
        <div ref={refGrid} className={"sa-schedgrid sa-hscroll" + (weekIdx != null ? " sa-wk" : "")}>
          <table style={{ borderCollapse:"separate", borderSpacing:0, fontFamily:mono }}>
            <tbody key={"g" + genKey + ":" + weekIdx} className="sa-weekin">
              <tr>
                <th className="sa-schednm" style={{ width:92, minWidth:92 }} />
                {visibleDays.map(d => (
                  <th key={d} data-day-closed-col={closedOf(d) ? d : undefined} data-today-head={d === today ? "" : undefined} style={{ width:26, minWidth:26, ...labelStyle(11), color:P.sub, padding:"3px 0", lineHeight:1.2,
                    ...(closedOf(d) ? { background: closedBg } : null),
                    ...(d === today ? todayCol("head") : null),
                    borderLeft: dow(d) === 0 ? `1px solid ${GOLD}44` : undefined }}>
                    {/* v73: день недели под числом — курсивом («пн»); само число — по-прежнему моноширинным */}
                    <b data-day-open={d} onClick={() => { setBossDay(d); vibrate("light"); }} style={{ display:"block", fontFamily:mono, fontStyle:"normal", fontSize:11, cursor:"pointer",
                      fontWeight: d === today ? "bold" : "normal",
                      color: d === today ? (a11y ? P.acc : GOLD) : closedOf(d) ? P.sub : holOf(d) ? P.warn : dow(d) >= 5 ? P.acc : (a11y ? P.text : SAND) }}>{d}</b>
                    {DOWL[dow(d)]}
                    {days[d]?.note ? <span style={{ display:"block", width:4, height:4, borderRadius:3, background:GOLD, margin:"1px auto 0" }} /> : null}
                  </th>
                ))}
              </tr>
              {POS.map(({ id: pos, t }, gi) => {
                if (posFilter && pos !== posFilter) return null;   // Доп. 257: показываем одну позицию
                const list = staff.filter(s => s.pos === pos);
                if (!list.length) return null;
                // Какая должность идёт последней на экране — чтобы «сегодняшний»
                // столбец закрылся донышком, а не обрывался в пустоту.
                const lastPos = POS.filter(q => (!posFilter || q.id === posFilter)
                  && staff.some(x => x.pos === q.id)).slice(-1)[0];
                const isLastGroup = lastPos && lastPos.id === pos;
                return (
                  <React.Fragment key={pos}>
                    <tr>
                      <td className="sa-schednm sa-schedgrp" style={{ ...labelStyle(11.5),
                        color:P.acc, padding:"6px 8px" }}>{t}</td>
                      {visibleDays.map(d => {
                        // Факт против плана: недобор виден прямо в сетке, без
                        // сверки со списком «Проверки» — красная цифра = дыра.
                        const n = needOf(d)[pos] || 0;
                        const have = staff.filter(x => {
                          const sh = x.pos === pos && shiftOf(plan[x.id]?.[d]); return sh && !sh.extra;
                        }).length;
                        const short = n > 0 && have < n;
                        return (
                          <td key={d} className="sa-schedgrp" style={{ fontSize:9, minWidth:26, height:22, textAlign:"center",
                            color: short ? P.warn : P.sub, fontWeight: short ? "bold" : "normal",
                            ...(closedOf(d) ? { background: closedBg } : null),
                            ...(d === today ? todayCol("group") : null),
                            borderLeft: dow(d) === 0 ? `1px solid ${GOLD}44` : undefined }}>
                            {/* v46: в порядке — бледная галочка, не хватает — красное «−1», сверх — «+1»;
                                раньше «1/1» в каждой клетке, и «0/1» терялась среди них */}
                            {n ? (have < n
                              ? <span data-short={n - have} title={`в смене ${have} из ${n}`} style={{ display:"inline-block", padding:"1px 5px", borderRadius:6, fontWeight:"bold",
                                  color: a11y ? "#FBF7EE" : "#1A1008", background: a11y ? "#A33A2A" : "#E09090" }}>−{n - have}</span>
                              : <span data-ok="" title={`в смене ${have} из ${n}`} style={{ color: have > n ? P.acc : (a11y ? "rgba(107,91,64,0.55)" : "rgba(145,136,121,0.55)"), fontWeight:"normal" }}>{have > n ? "+" + (have - n) : "✓"}</span>)
                              : (have || "·")}
                          </td>
                        );
                      })}
                    </tr>
                    {list.map((s, ri) => {
                      const isLastRow = isLastGroup && ri === list.length - 1;
                      const en = effNorm(s);
                      const h = hoursOf(s), pct = Math.min(100, Math.round(h / (en || 1) * 100));
                      return (
                        <tr key={s.id} className={ri % 2 ? "sa-schedzeb" : ""}>
                          {/* v48: тап по имени — карточка сотрудника (часы, заработок, его месяц, звонок) */}
                          <td className="sa-schednm" title={s.name} data-person-open={s.id} aria-label={"Карточка: " + s.name}
                            onClick={() => { setPersonSheet(s.id); vibrate("light"); }} {...onActivate(() => setPersonSheet(s.id))}
                            style={{ fontFamily:serif, fontSize:12.5, padding:"0 8px", cursor:"pointer",
                            textAlign:"left", color:P.text, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>
                            {shortName(s.name)}
                            <div style={{ display:"flex", alignItems:"center", gap:4, marginTop:2 }}>
                              <span className="sa-schedbar">
                                <span style={{ display:"block", height:"100%", width:pct + "%", borderRadius:3,
                                  background: h > en ? "linear-gradient(90deg,#E07878,#C04A4A)" : pcss("linear-gradient(90deg,#D2A85A,#C8A96E)") }} />
                              </span>
                              <span style={{ fontFamily:mono, fontSize:9, color:P.sub }}>{h}/{en}{en !== s.norm ? "*" : ""}</span>
                            </div>
                          </td>
                          {visibleDays.map((d, di) => {
                            const k = plan[s.id]?.[d] || "", col = k && colorOf(k);
                            const vac = onVac(s, d);
                            const fixedOff = !k && !vac && isDayOff(s, d);
                            return (
                              <td key={d} onClick={() => tapCell(s, d)}
                                className={"sa-schedcell" + (dow(d) >= 5 ? " sa-schedwe" : "")}
                                style={{ width:26, minWidth:26, height:30, cursor:"pointer", textAlign:"center",
                                  ...(closedOf(d) ? { background: closedBg } : null),
                                  ...(d === today ? todayCol(isLastRow ? "last" : "cell") : null),
                                  borderLeft: dow(d) === 0 ? `1px solid ${GOLD}44` : undefined }}>
                                <div style={{
                                  width:22, height:22, margin:"0 auto", borderRadius:6, display:"grid", placeItems:"center",
                                  // Крестик постоянного выходного — крупнее и плотнее: девятый
                                  // кегль тусклым цветом было «для зорких» (замечание владельца)
                                  fontSize: !k && !vac && fixedOff ? 13 : 9,
                                  fontWeight: !k && !vac && fixedOff ? 600 : undefined,
                                  position:"relative",
                                  color: col ? (a11y ? col.fgL : col.fg)
                                    : vac ? (a11y ? "#8B3020" : "#E0A0A0")
                                    : fixedOff ? (a11y ? "#6B5B40" : "#9A8C74")
                                    : (a11y ? "#BDB09A" : "#4A4136"),
                                  background: col ? (a11y ? col.bgL : col.bg)
                                    : vac ? (a11y ? "rgba(224,120,120,.14)" : "rgba(224,120,120,.10)")
                                    : "transparent",
                                  border: `1px solid ${col ? (a11y ? col.bdL : col.bd)
                                    : vac ? "rgba(224,120,120,.35)" : "transparent"}`,
                                  boxShadow: (swapSel && swapSel.id === s.id && swapSel.d === d)
                                    ? `0 0 0 2px ${GOLD}, 0 0 10px ${GOLD}88`
                                    : isLocked(s.id, d) ? `0 0 0 1.5px ${GOLD}D0` : undefined,
                                  animationDelay: `${ri * 45 + di * 7}ms`,
                                }} className={k ? "sa-schedchip" : undefined}
                                >{k || (vac ? "О" : fixedOff ? "✕" : "·")}
                                  {badCells.has(s.id + ":" + d) ? (
                                    <span style={{ position:"absolute", top:-2, right:-2, width:6, height:6,
                                      borderRadius:3, background:P.warn, boxShadow:"0 0 4px rgba(224,120,120,0.8)" }} />
                                  ) : null}
                                  {wishOf(s.id, d) ? (
                                    <span style={{ position:"absolute", bottom:-2, left:-2, width:6, height:6,
                                      borderRadius:3, border:`1.4px solid ${GOLD}`, background:"transparent" }} />
                                  ) : null}
                                  {hardOf(s.id, d) ? (
                                    <span style={{ position:"absolute", bottom:-2, left:-2, width:6, height:6,
                                      borderRadius:3, border:`1.4px solid ${P.warn}`, background:"transparent" }} />
                                  ) : null}
                                  {typeof facts[s.id]?.[d] === "number" && k ? (
                                    <span style={{ position:"absolute", bottom:-2, right:-2, width:6, height:6,
                                      borderRadius:3, background:pcolor("#D2A85A"), boxShadow:pcss("0 0 4px rgba(212,168,90,0.7)") }} />
                                  ) : null}
                                </div>
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
        {/* Месяц одной строкой: менеджер видит масштаб без калькулятора */}
        {(() => {
          let shifts = 0, hours = 0;
          staff.forEach(x => {
            for (let d = 1; d <= DAYS; d++) {
              const q = shiftOf(plan[x.id]?.[d]);
              if (q) { shifts++; hours += dayHoursOf(x, d); }
            }
          });
          if (!shifts) return null;
          const fund = staff.reduce((a, x) => a + (payOf(x)?.sum || 0), 0);
          return (
            <div style={{ ...labelStyle(11.5), color:P.sub, marginTop:8 }}>
              итог месяца: {shifts} {plural(shifts, "смена", "смены", "смен")} · {hours.toLocaleString("ru-RU")} ч
              {fund > 0 ? <> · фонд ≈ <span style={{ color:P.acc }}><NumUp v={fund} /> ₽</span></> : null}
              {prevStats ? (() => {
                const ar = (d) => d > 0 ? "↑" + d.toLocaleString("ru-RU") : d < 0 ? "↓" + Math.abs(d).toLocaleString("ru-RU") : "=";
                return (
                  <span style={{ display:"block", marginTop:2, opacity:.85 }}>
                    к прошлому месяцу: смены {ar(shifts - prevStats.shifts)} · часы {ar(hours - prevStats.hours)}
                    {fund > 0 && prevStats.fund > 0 ? <> · фонд {ar(fund - prevStats.fund)} ₽</> : null}
                  </span>
                );
              })() : null}
            </div>
          );
        })()}
        </>
      )}

      {/* Вторая легенда убрана: та же палитра уже стоит НАД таблицей, где
          она и нужна — под таблицей её всё равно никто не прокручивал. */}
    </div>
    {/* Аналитика — в подвале, как задумано владельцем: график во главе.
        Сжатие в «полоски» побеждено flexShrink:0 (Доп. 66) — низ безопасен */}
    {staff.length ? (
      <Sec no={<IcoUsers size={13} />} title="Отработано по людям" hint={staff.length + " чел · " + MONTHS_N[M].toLowerCase() + " · часы, смены и нормы каждого"}
        open={anOpen === "people"} onToggle={() => setAnOpen(anOpen === "people" ? null : "people")} P={P}>
        {POS.map(({ id: pos, t }) => {
          const list = staff.filter(x => x.pos === pos);
          if (!list.length) return null;
          return (
            <div key={pos}>
              <div style={{ ...labelStyle(11.5),
                color:P.acc, margin:"12px 0 4px" }}>{t}</div>
              {list.map(s => {
                const b = breakdownOf(s);
                const diff = b.hours - (s.norm || 0);
                return (
                  <div key={s.id} className="sa-schedrow" style={{ padding:"9px 11px", marginTop:6, borderRadius:12 }}>
                    <div style={{ display:"flex", alignItems:"baseline", gap:8 }}>
                      <div style={{ flex:1, minWidth:0, fontSize:14, color:P.text }}>
                        {/* Контакты команды для руководителя: у кого телефон
                            заполнен — капсула со звонком прямо здесь, а не
                            только в настройках (вопрос владельца) */}
                        <CallName who={s} label={s.name} color={P.text} />
                      </div>
                      <div style={{ fontFamily:mono, fontSize:14, color: diff > 0 ? P.warn : P.acc }}>{b.hours} ч</div>
                      <div style={{ fontFamily:mono, fontSize:11, color:P.sub }}>из {s.norm}</div>
                    </div>
                    <div style={{ display:"flex", flexWrap:"wrap", gap:6, marginTop:6 }}>
                      <span style={{ fontFamily:mono, fontSize:11, color:P.sub }}>{b.shifts} {plural(b.shifts, "смена", "смены", "смен")}</span>
                      {Object.entries(b.by).map(([k, v]) => {
                        const c = colorOf(k);
                        return (
                          <span key={k} style={{ display:"flex", alignItems:"center", gap:4,
                            fontFamily:mono, fontSize:11, color:P.sub }}>
                            <i style={{ width:11, height:11, borderRadius:3, display:"inline-block",
                              background: c ? (a11y ? c.bgL : c.bg) : "transparent",
                              border:`1px solid ${c ? (a11y ? c.bdL : c.bd) : "transparent"}` }} />
                            {k} · {v.n} × {v.h} ч
                          </span>
                        );
                      })}
                      <span style={{ ...labelStyle(13), marginLeft:"auto",
                        color: diff > 0 ? P.warn : diff < 0 ? P.sub : P.acc }}>
                        {diff > 0 ? `+${diff} ч сверх нормы` : diff < 0 ? `${-diff} ч недобор` : "норма закрыта"}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })}
      </Sec>
    ) : null}

    {staff.length ? (() => {
      const tot = staff.reduce((a, s) => a + hoursOf(s), 0);
      const totNorm = staff.reduce((a, s) => a + (s.norm || 0), 0);
      const over = staff.filter(s => hoursOf(s) > s.norm);
      const under = staff.filter(s => hoursOf(s) < s.norm * 0.9);
      const shifts = staff.reduce((a, s) => {
        let n = 0; for (let d = 1; d <= DAYS; d++) if (plan[s.id]?.[d]) n++; return a + n;
      }, 0);
      return (
        <Sec no={<IcoClock size={13} />} title="Часы за месяц" hint={shifts + " " + plural(shifts, "смена", "смены", "смен") + " · " + tot.toLocaleString("ru-RU") + " ч · норма месяца " + monthNorm(40) + " ч"}
          open={anOpen === "month"} onToggle={() => setAnOpen(anOpen === "month" ? null : "month")} P={P}>
          <div style={{ display:"flex", gap:10 }}>
            {[[shifts, "смен"], [tot, "часов"], [totNorm, "по нормам"]].map(([v, t], i) => (
              <div key={i} style={{ flex:1, textAlign:"center", padding:"11px 6px", borderRadius:14,
                background: a11y ? "rgba(250,242,222,0.72)" : "rgba(255,250,238,0.04)",
                border:`1px solid ${a11y ? pcolor("rgba(175,140,65,0.26)") : pcolor("rgba(145,108,40,0.26)")}`,
                borderTop:`1px solid ${a11y ? "rgba(255,240,200,0.8)" : pcolor("rgba(210,168,65,0.3)")}`,
                boxShadow: a11y
                  ? "inset 0 0 14px rgba(255,255,255,0.55), inset 0 1px 0 rgba(255,255,255,0.9)"
                  : "inset 0 0 14px rgba(255,248,230,0.05), inset 0 1px 0 rgba(255,255,255,0.10)" }}>
                <div style={{ fontSize:21, color:P.acc, lineHeight:1.1 }}>{v}</div>
                <div style={{ ...labelStyle(11.5),
                  color:P.sub, marginTop:4 }}>{t}</div>
              </div>
            ))}
          </div>
          <div style={{ fontSize:12.5, color:P.sub, marginTop:10, lineHeight:1.6 }}>
            {tot === totNorm ? "Часы разошлись ровно по нормам."
              : tot < totNorm ? `Недобрано ${totNorm - tot} ч до суммы норм.`
              : `Сверх норм ${tot - totNorm} ч — это переработки.`}
            {over.length ? <span style={{ color:P.warn }}> Переработка у {over.length}: {over.map(s => s.name).join(", ")}.</span> : null}
            {under.length ? <span> Заметный недобор у {under.length}: {under.map(s => s.name).join(", ")}.</span> : null}
          </div>
        </Sec>
      );
    })() : null}

    {!staff.length ? (
      <div data-lens-edge="" style={card}>
        <div style={eyebrow}><span>С чего начать</span></div>
        <div style={{ fontSize:12.5, lineHeight:1.6, color:P.sub }}>
          Открой «Настройки» вверху и заведи людей: по одному, с должностью и нормой часов.
          Там же задаются часы работы, смены и правила. После этого «Заполнить черновик»
          расставит смены сам, а проверка покажет, где не сходится.
        </div>
      </div>
    ) : (<>
    <div data-sec-audit="" />
    <Sec no={<IcoBulb size={13} />} title="Проверка и зарплата"
      hint={(warns.length ? warns.length + " " + (warns.length === 1 ? "замечание" : warns.length < 5 ? "замечания" : "замечаний") : "нарушений нет")
        + (staff.reduce((a, x) => a + (payOf(x)?.sum || 0), 0) > 0
          ? " · фонд ≈ " + staff.reduce((a, x) => a + (payOf(x)?.sum || 0), 0).toLocaleString("ru-RU") + " ₽" : "")}
      open={anOpen === "audit"} onToggle={() => setAnOpen(anOpen === "audit" ? null : "audit")} P={P}>
      {!warns.length ? (
        <div className="sa-schednote ok"><IcoTarget size={13} dy={-2} /> Нарушений нет: смены закрыты, нормы соблюдены.</div>
      ) : (
        <div className="sa-schednote bad">
          <IcoBulb size={13} dy={-2} /> Замечаний: {warns.length}. Красная точка = нарушение, золотой уголок = просьба о выходном, красный уголок = «не смогу выйти», звёздочка = отпуск в норме
        <ul style={{ margin:"7px 0 0", paddingLeft:17 }}>
            {warns.slice(0, 10).map((w, i) => <li key={i} style={{ marginBottom:4 }}>{w}</li>)}
            {warns.length > 10 ? <li>…и ещё {warns.length - 10}</li> : null}
          </ul>
        </div>
      )}
      {staff.some(x => x.rate > 0) ? (
        <div style={{ marginTop:10, paddingTop:10, borderTop:`1px dashed ${a11y ? pcolor("rgba(120,90,30,0.25)") : "rgba(255,255,255,0.12)"}` }}>
          <div style={{ ...labelStyle(11.5), color:P.sub, marginBottom:6 }}>
            Зарплата по ставкам и сменам черновика
          </div>
          {staff.filter(x => payOf(x)).map(x => (
            <div key={x.id} style={{ display:"flex", justifyContent:"space-between", fontSize:12.5, color:P.text, padding:"2px 0" }}>
              <span>{x.name}</span>
              <span style={{ fontFamily:mono }}>{payOf(x).note} = <b style={{ color:P.acc }}>{payOf(x).sum.toLocaleString("ru-RU")} ₽</b></span>
            </div>
          ))}
          <div style={{ display:"flex", justifyContent:"space-between", fontSize:12.5, color:P.text, padding:"6px 0 0", marginTop:4,
            borderTop:`1px solid ${a11y ? pcolor("rgba(120,90,30,0.3)") : "rgba(255,255,255,0.15)"}` }}>
            <b>Итого фонд</b>
            <b style={{ color:P.acc, fontFamily:mono }}>{staff.reduce((a, x) => a + (payOf(x)?.sum || 0), 0).toLocaleString("ru-RU")} ₽</b>
          </div>
          <div style={{ fontSize:11, color:P.sub, marginTop:6, fontStyle:"italic" }}>
            Почасовые и посменные считаются по сменам черновика, оклады фиксированы. Без заданной оплаты человек в фонд не входит.
          </div>
        </div>
      ) : null}
    </Sec>
    </>)}
    {/* v46: «Сохранить» — плашкой у нижнего края, пока есть несохранённое: сколько изменений и что команда
        их ещё не видит. Сохранил — плашка ушла. */}
    {dirty ? (() => {
      const n = planChanges(savedRef.current, { plan, days, facts }, DAYS);
      return (
        <div data-savebar="" className="sa-fadein" style={{ position:"sticky", bottom:"calc(12px + env(safe-area-inset-bottom, 0px))", zIndex:30, flexShrink:0,
          margin:"10px 12px 0", display:"flex", alignItems:"center", gap:10, padding:"10px 10px 10px 14px", borderRadius:16,
          background: a11y ? lsurf("sheet", "linear-gradient(180deg,rgba(255,252,244,0.99),rgba(246,236,214,0.99))") : bsurf("linear-gradient(180deg,rgba(44,34,17,0.98),rgba(26,20,10,0.99))"),
          border:`1px solid ${a11y ? pcolor("rgba(139,106,48,0.55)") : pcolor("rgba(214,178,102,0.55)")}`,
          boxShadow: a11y ? pcss("0 -4px 18px rgba(120,85,25,0.18), inset 0 1px 0 rgba(255,255,255,0.9)") : "0 -4px 24px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.10)" }}>
          <i style={{ width:8, height:8, borderRadius:4, flexShrink:0, background:GOLD, boxShadow:`0 0 8px ${GOLD}` }} />
          <div style={{ flex:1, minWidth:0 }}>
            <div data-savebar-count={n} style={{ fontSize:13, color:P.text }}>{changesText(n)}</div>
            <div style={{ fontSize:11, color:P.sub }}>команда их пока не видит</div>
          </div>
          <button className="sa-btn" onClick={save} data-lens-btn="main" style={{ ...btn, flex:"0 0 auto", padding:"9px 16px", fontSize:13 }}>Сохранить</button>
        </div>
      );
    })() : null}
    </>}
  </>, { arrows: tab !== "setup", two: twoCols && tab !== "setup" });   // v48: месяц в шапке один раз, стрелки рядом — как у сотрудника; v50: от 700 px — таблица справа
}
