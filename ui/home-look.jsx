// ui/home-look.jsx — v101 (Доп. 414): вид главной «Линза» (lib/home-look.js — выбор). Раскладка RoleSelect прежняя;
// здесь только стили по классу на корне главной (.sa-look-lens): всё круглое — линзы, как кнопка AI, карточки — тем же
// стеклом с той же кромкой и светом. Блоки помечены data-атрибутами (их ставят ui/screens-roleselect.jsx,
// ui/day-cards.jsx, ui/now-hero.jsx, ui/tracks-row.jsx); у части блоков стили заданы прямо в разметке — их перекрываем
// с !important.
//   Кружки инструментов: кольцо — по краю кружка, стекло — внутри (::before). Ряд инструментов обрезан по высоте (подписи
//   выезжают вбок), и кольцо снаружи срезалось сверху и снизу (владелец: «линзы выглядят не ровными, как будто обрезаны»);
//   по той же причине у инструментов нет внешней тени.
// v102 (Доп. 415): «Линза» на всех экранах — правила под html.sa-lens (класс ставит App в виде «Линза»). Линзой
// становится только то, что на экранах уже круглое: кнопка «назад» (T.backBtn2, data-lens="back"), поиск в верхней
// строке, стрелки графика, кружки значков SOS, сертификатов, книги отзывов, номера навыков наставника, аватарки
// (data-lens="disc" | "sos" | "avatar"), «Все темы списком», кружок «Я это умею», «Подробнее» квеста смены (по классам).
// Новых плашек под значками нет (значки без плашек — намеренно, v78); кружки с состоянием (подтверждён, выбран,
// отмечен) — прежние. Стекло — фон самого кружка (содержимое всегда поверх), кольцо — снаружи (::after), как у
// медальонов на главной.
// v105 (Доп. 418): линза в переписке — стекло и свет на пузырях, карточках и полях (раздел v105 в стилях ниже).

// v105: хвостик пузыря продолжает ободок. Две маски той же формы, что TAIL в ui/chat.jsx: под ::before — форма с
// краем (красится цветом ободка), под ::after — та же форма на 1 px внутрь (заливка пузыря). Ободок самого пузыря
// у хвостика закрывает заливка, и ободок идёт по кромке пузыря и хвостика без шва.
import { prgb, pcss } from "../lib/palette.js";   // v236 (Доп. 562): цвета в палитре сотрудника (lib/palette.js)
import { ensureLookV146Css } from "./look-v146";   // v146 (Доп. 467)
import { ensureLookV232Css } from "./look-v232";
import { ensureLookV233Css } from "./look-v233";   // v232 (Доп. 558): подписи крупнее на вкладках
const tailSvg = (d) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 11 16'><path d='${d}'/></svg>`)}")`;
const TAIL_RIM = tailSvg("M6 0C6 7.5 4.6 12.6 0 16h11v-5H7V0z"), TAIL_FILL = tailSvg("M7 0C7 7.3 5.7 12 2.6 15H11v-4H7z");

const CSS = pcss`
.sa-look{--lk-gold:#C8A96E;--lk-hi:#E8C983;--lk-glass:rgba(200,169,110,0.12);--lk-rim:rgba(214,178,102,0.45);--lk-glow:rgba(255,230,170,0.12);
  --lk-hl:rgba(255,255,255,0.18);--lk-ring:rgba(214,178,102,0.44);--lk-card:rgba(226,186,116,0.11);--lk-edge:rgba(214,178,102,0.30);
  --lk-shadow:0 5px 16px rgba(0,0,0,0.45);--lk-sos:234,140,140;--lk-light:rgba(214,178,102,0.10)}
html.sa-light .sa-look{--lk-gold:#7A5D2A;--lk-hi:#8A6524;--lk-glass:rgba(139,106,48,0.09);--lk-rim:rgba(139,106,48,0.48);--lk-glow:rgba(255,255,255,0.5);
  --lk-hl:rgba(255,255,255,0.95);--lk-ring:rgba(139,106,48,0.32);--lk-card:rgba(250,242,222,0.62);--lk-edge:rgba(139,106,48,0.30);
  --lk-shadow:0 4px 12px rgba(120,85,25,0.18);--lk-sos:163,58,42;--lk-light:rgba(255,255,255,0.55)}

/* ── «Линза»: всё круглое — линзы, как кнопка AI; карточки — тем же стеклом с той же кромкой и светом ── */
.sa-look-lens .de-medal{border-radius:50%;background:var(--lk-glass);box-shadow:inset 0 0 0 1px var(--lk-rim),inset 0 0 14px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl)}
.sa-look-lens .de-medal::after{content:"";position:absolute;inset:-3.5px;border-radius:50%;border:1px solid var(--lk-ring);pointer-events:none}
.sa-look-lens .de-medal>svg>circle:not(.de-arc):not([data-medal-glow]){fill:transparent;stroke:transparent}
.sa-look-lens [data-tool-disc]{background:transparent!important}
.sa-look-lens [data-tool-disc]::before{content:"";position:absolute;inset:2.5px;border-radius:50%;background:var(--lk-glass);pointer-events:none;
  box-shadow:inset 0 0 0 1px var(--lk-rim),inset 0 0 12px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl),inset 0 -9px 12px -7px var(--tint,transparent)}
.sa-look-lens [data-tool-disc]::after{content:"";position:absolute;inset:0;border-radius:50%;border:1px solid var(--lk-ring);pointer-events:none}
.sa-look-lens [data-tool-disc]>svg{position:relative}
.sa-look-lens [data-tool-disc]>span{z-index:1}
.sa-look-lens [data-sos-disc]{position:relative;border:0!important;background:rgba(var(--lk-sos),0.10)!important;
  box-shadow:inset 0 0 0 1px rgba(var(--lk-sos),0.62),inset 0 0 14px rgba(var(--lk-sos),0.16),inset 0 1.5px 0 var(--lk-hl)!important}
.sa-look-lens [data-sos-disc]::after{content:"";position:absolute;inset:-4px;border-radius:50%;border:1px solid rgba(var(--lk-sos),0.42);pointer-events:none}
.sa-look-lens [data-orb-glass]{background:var(--lk-glass)!important;box-shadow:inset 0 0 0 1px var(--lk-rim),inset 0 0 16px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl),inset 0 -12px 16px -10px var(--tint,transparent)!important}
.sa-look-lens [data-track-chip][data-track-sel] [data-orb-glass]{box-shadow:inset 0 0 0 1.5px var(--lk-hi),inset 0 0 16px var(--lk-glow),0 0 0 3px rgba(214,178,102,0.16),0 0 18px rgba(214,178,102,0.38)!important}
.sa-look-lens [data-track-chip]:not([data-track-locked]) svg circle:first-child{stroke:var(--lk-ring);stroke-width:1px}
.sa-look-lens [data-track-chip] svg circle+circle{stroke:var(--lk-gold)}
.sa-look-lens .sa-dp,.sa-look-lens [data-tile],.sa-look-lens [data-tools-capsule],.sa-look-lens [data-pulse]{border-color:var(--lk-edge)!important;
  box-shadow:inset 0 1.5px 0 var(--lk-hl),inset 0 0 22px var(--lk-glow),var(--lk-shadow)!important}
.sa-look-lens .sa-dp,.sa-look-lens [data-tile],.sa-look-lens [data-tools-capsule]{background:radial-gradient(120% 90% at 20% 0%,var(--lk-light),transparent 60%),var(--lk-card)!important}
.sa-look-lens [data-tracks-quote]{border-left-color:var(--lk-rim)!important}

/* ── v102: «Линза» на всех экранах (html.sa-lens): что уже круглое — то же стекло, ободок и кольцо ── */
html.sa-lens{--lk-gold:#C8A96E;--lk-hi:#E8C983;--lk-glass:rgba(200,169,110,0.12);--lk-rim:rgba(214,178,102,0.45);--lk-glow:rgba(255,230,170,0.12);
  --lk-hl:rgba(255,255,255,0.18);--lk-ring:rgba(214,178,102,0.44);--lk-sos:234,140,140}
html.sa-lens.sa-light{--lk-gold:#7A5D2A;--lk-hi:#8A6524;--lk-glass:rgba(139,106,48,0.09);--lk-rim:rgba(139,106,48,0.48);--lk-glow:rgba(255,255,255,0.5);
  --lk-hl:rgba(255,255,255,0.95);--lk-ring:rgba(139,106,48,0.32);--lk-sos:163,58,42}
html.sa-lens [data-lens]{position:relative}
html.sa-lens [data-lens]::after,html.sa-lens .tbp-view::after,html.sa-lens .tbm-act:not([disabled]) .tbm-act-ic::after,html.sa-lens .tg-more::after{
  content:"";position:absolute;inset:-3.5px;border-radius:50%;border:1px solid var(--lk-ring);pointer-events:none}
html.sa-lens [data-lens="disc"],html.sa-lens [data-lens="back"],html.sa-lens .tbp-view,html.sa-lens .tbm-act:not([disabled]) .tbm-act-ic,html.sa-lens .tg-more{
  background:var(--lk-glass)!important;border-color:transparent!important;
  box-shadow:inset 0 0 0 1px var(--lk-rim),inset 0 0 12px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl),inset 0 -9px 12px -7px var(--tint,transparent)!important}
html.sa-lens .tbp-view,html.sa-lens .tbm-act:not([disabled]) .tbm-act-ic,html.sa-lens .tg-more{position:relative}
html.sa-lens .tbm-act.hot .tbm-act-ic{--tint:rgba(255,248,230,0.35)}
html.sa-lens .tbm-act.gold .tbm-act-ic{--tint:rgba(232,197,106,0.45)}
html.sa-lens [data-lens="sos"]{background:rgba(var(--lk-sos),0.10)!important;border-color:transparent!important;
  box-shadow:inset 0 0 0 1px rgba(var(--lk-sos),0.62),inset 0 0 14px rgba(var(--lk-sos),0.16),inset 0 1.5px 0 var(--lk-hl)!important}
html.sa-lens [data-lens="sos"]::after{border-color:rgba(var(--lk-sos),0.42)}
html.sa-lens [data-lens="avatar"]{box-shadow:inset 0 0 0 1px var(--lk-rim),inset 0 1.5px 0 var(--lk-hl),0 2px 10px rgba(0,0,0,0.25)!important}
/* кнопка «назад»: круглая линза 32 px со стрелкой посередине (была стрелка без кружка) */
html.sa-lens [data-lens="back"]{width:32px!important;height:32px!important;min-width:32px!important;min-height:32px!important;border-radius:50%!important;
  display:inline-flex!important;align-items:center!important;justify-content:center!important;flex-shrink:0;box-sizing:border-box;
  font-size:21px!important;line-height:1!important;color:var(--lk-gold)!important;padding:0 1px 3px 0!important}
/* поиск в верхней строке — круглая линза 28 px (был скруглённый квадрат 28 × 26) */
html.sa-lens [data-top-search][data-lens]{height:28px!important;border-radius:50%!important}
/* v237: кисточка «Оформление» рядом с поиском — такая же круглая линза */
html.sa-lens [data-top-brush][data-lens]{width:28px!important;height:28px!important;border-radius:50%!important}

/* ── v103: чат (ui/chat.jsx, ui/chat-cards.jsx — стили по классам): кружок чата и людей (в шапке, списке, поиске,
   упоминаниях), «назад» в шапке, кружки листа действий («Фото» … «Опаздываю»), «вниз», колокольчик — линзы.
   Сообщения и карточки в переписке, «отправить» (главное действие — золотом), значки без кружка — прежние ── */
html.sa-lens .ch-ava,html.sa-lens .ch-tile-i,html.sa-lens .ch-back,html.sa-lens .ch-down,html.sa-lens .ch-bell,html.sa-lens .ch-tool{
  background:var(--lk-glass)!important;border-color:transparent!important;
  box-shadow:inset 0 0 0 1px var(--lk-rim),inset 0 0 12px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl)!important}
html.sa-lens .ch-ava.team,html.sa-lens .ch-tile-i,html.sa-lens .ch-back,html.sa-lens .ch-tool{color:var(--lk-gold)!important}
html.sa-lens .ch-tile-i,html.sa-lens .ch-back,html.sa-lens .ch-bell,html.sa-lens .ch-tool{position:relative}
html.sa-lens .ch-ava::after,html.sa-lens .ch-tile-i::after,html.sa-lens .ch-back::after,html.sa-lens .ch-down::after,html.sa-lens .ch-bell::after,html.sa-lens .ch-tool::after{
  content:"";position:absolute;inset:-3.5px;border-radius:50%;border:1px solid var(--lk-ring);pointer-events:none}
html.sa-lens .ch-back{width:34px;height:34px;margin:3px}
html.sa-lens .ch-back:active{opacity:.7}
/* v250 (Доп. 576), владелец: «Выбранные элементы выделяются из общего стиля. Их тоже нужно сделать линзами» — кнопки в
   шапке чата (поиск, «Позвать», «Написать», «Очистить») — такие же линзы, как «назад» */
html.sa-lens .ch-tool{width:34px;height:34px;margin:3px 4px}
html.sa-lens .ch-tool:active{opacity:.7}

/* ── v104: листы чата («Задание», «Стоп-лист», «Поменяться», «Отдать смену», «Опаздываю», «Опрос»…). Владелец: «по
   настройкам, в чате… тоже можем линзы сделать, особенно кнопки подтверждения, ну и всё остальное?».
   «Готово»-кнопки листов (.ch-main: «Предложить обмен», «Отправить»…) — стеклянная плашка с золотым ободком, светом
   сверху и тонким кольцом, надпись золотом (было сплошное золото с тёмной надписью); «отправить» (.ch-send) — линза;
   значки строк выбора (.ch-opt-i) — круглые линзы, фото блюда — в круге с ободком; «закрыть» листа (.ch-x) — линза,
   как «назад». Выбранная строка (золотая кромка), чипы, поля ввода, сообщения и карточки переписки — прежние ── */
html.sa-lens .ch-main{position:relative;color:var(--lk-hi)!important;
  background:radial-gradient(120% 160% at 50% 0%,rgba(232,201,131,0.24),rgba(200,169,110,0.12) 62%)!important;
  box-shadow:inset 0 0 0 1px var(--lk-rim),inset 0 0 18px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl),0 4px 14px rgba(0,0,0,0.28)!important}
html.sa-lens.sa-light .ch-main{background:radial-gradient(120% 160% at 50% 0%,rgba(255,255,255,0.85),rgba(176,138,70,0.22) 70%)!important;
  box-shadow:inset 0 0 0 1px rgba(139,106,48,0.6),inset 0 0 18px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl),0 3px 10px rgba(120,85,25,0.16)!important}
html.sa-lens.sa-light .ch-main::after{border-color:rgba(139,106,48,0.45)}
html.sa-lens .ch-main::after{content:"";position:absolute;inset:-3.5px;border-radius:999px;border:1px solid var(--lk-ring);pointer-events:none}
html.sa-lens .ch-send,html.sa-lens .ch-x,html.sa-lens .ch-opt-i{position:relative;background:var(--lk-glass)!important;border-color:transparent!important;
  box-shadow:inset 0 0 0 1px var(--lk-rim),inset 0 0 12px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl)!important}
html.sa-lens .ch-send,html.sa-lens .ch-x,html.sa-lens .ch-opt-i{color:var(--lk-gold)!important}
html.sa-lens .ch-send{color:var(--lk-hi)!important}
html.sa-lens .ch-send::after,html.sa-lens .ch-x::after,html.sa-lens .ch-opt-i::after{content:"";position:absolute;inset:-3.5px;border-radius:50%;border:1px solid var(--lk-ring);pointer-events:none}
html.sa-lens .ch-x{width:32px;height:32px;margin:2px}
html.sa-lens .ch-opt-i{border-radius:50%!important;overflow:visible!important}
html.sa-lens .ch-opt-i img{border-radius:50%}

/* ── v105: переписка. Владелец (29.10, снимок «Вся команда»): «может, в чат линзу интегрируем?». Сообщения читают,
   поэтому колец вокруг пузырей нет: в переписке линза — стекло и свет, как у карточек на главной. Чужие пузыри —
   тёмное стекло с золотым ободком и бликом сверху, свои — золото с бликом и светлым ободком; хвостик продолжает
   ободок (раньше у пузыря «тебя упомянули» на хвостике был шов). Карточки и вызов — стекло с бликом, их кнопки
   («Иду», «Забрать»…) — стеклянные плашки с кольцом, как кнопки листов (v104); «Сегодня» и «Показать раньше» —
   плашки с кольцом; строка ввода, поиск и поля листов — стекло с ободком; подсказки над строкой, кружок Наставника и
   стрелка ответа при свайпе — стекло. Размеры, цвет и кегль текста прежние; бледные и выбранные состояния — прежние ── */
html.sa-lens .sa-dlg.ch{--tail-o:${TAIL_RIM};--tail-i:${TAIL_FILL};
  --lk-rim-in:rgba(214,178,102,0.30);--lk-sheen-in:rgba(232,201,131,0.09);--lk-hl-in:rgba(255,255,255,0.07);
  --lk-rim-out:rgba(255,244,214,0.42);--lk-sheen-out:rgba(255,250,232,0.40);--lk-hl-out:rgba(255,255,255,0.6);
  --lk-sh-b:0 2px 8px rgba(0,0,0,0.30);--lk-sh-c:0 8px 22px rgba(0,0,0,0.32)}
html.sa-lens .sa-dlg.ch.lt{--lk-rim-in:rgba(139,106,48,0.30);--lk-sheen-in:rgba(250,238,208,0.6);--lk-hl-in:rgba(255,255,255,1);
  --lk-rim-out:rgba(255,248,226,0.55);--lk-sheen-out:rgba(255,252,240,0.5);--lk-hl-out:rgba(255,255,255,0.75);
  --lk-sh-b:0 2px 7px rgba(120,85,25,0.16);--lk-sh-c:0 6px 18px rgba(120,85,25,0.16)}
html.sa-lens .ch-in,html.sa-lens .ch-typing{background:radial-gradient(140% 120% at 18% 0%,var(--lk-sheen-in),transparent 58%),var(--in);
  box-shadow:inset 0 0 0 1px var(--lk-rim-in),inset 0 1.5px 0 var(--lk-hl-in),var(--lk-sh-b)}
html.sa-lens .ch-out{background:radial-gradient(140% 120% at 18% 0%,var(--lk-sheen-out),transparent 55%),linear-gradient(180deg,var(--out-a),var(--out-b));
  box-shadow:inset 0 0 0 1px var(--lk-rim-out),inset 0 1.5px 0 var(--lk-hl-out),var(--lk-sh-b)}
html.sa-lens .ch-row.atme .ch-in{--lk-rim-in:rgba(228,200,140,0.78);box-shadow:inset 0 0 0 1px var(--lk-rim-in),inset 0 1.5px 0 var(--lk-hl-in),var(--lk-sh-b)}
html.sa-lens .sa-dlg.ch.lt .ch-row.atme .ch-in{--lk-rim-in:rgba(139,106,48,0.72)}
html.sa-lens .ch-b.ai{--lk-rim-in:transparent}
html.sa-lens .ch-row.tail .ch-b::before{-webkit-mask-image:var(--tail-o);mask-image:var(--tail-o)}
html.sa-lens .ch-row.tail .ch-in::before{background:linear-gradient(var(--lk-rim-in),var(--lk-rim-in)),var(--in)}
html.sa-lens .ch-row.tail .ch-out::before{background:linear-gradient(var(--lk-rim-out),var(--lk-rim-out)),var(--out-b)}
html.sa-lens .ch-row.tail .ch-b::after{content:"";position:absolute;bottom:0;width:11px;height:16px;pointer-events:none;
  -webkit-mask:var(--tail-i) no-repeat 0 0/100% 100%;mask:var(--tail-i) no-repeat 0 0/100% 100%}
html.sa-lens .ch-row.tail .ch-in::after{left:-6px;background:var(--in)}
html.sa-lens .ch-row.tail .ch-out::after{right:-6px;background:var(--out-b);transform:scaleX(-1)}
html.sa-lens .ch-card,html.sa-lens .ch-call{background:radial-gradient(120% 90% at 30% 0%,var(--lk-sheen-in),transparent 60%),var(--card);
  box-shadow:inset 0 1.5px 0 var(--lk-hl-in),inset 0 0 22px rgba(255,230,170,0.05),var(--lk-sh-c)}
html.sa-lens .ch-card:not(.done):not(.stopc) .ch-card-tile{box-shadow:inset -10px 0 18px rgba(26,16,8,0.08),inset 0 1.5px 0 rgba(255,255,255,0.6),inset 0 0 18px rgba(255,248,225,0.22)}
html.sa-lens .ch-go,html.sa-lens .ch-cbtn:not(.ghost):not(.bad){position:relative;color:var(--lk-hi);
  background:radial-gradient(120% 160% at 50% 0%,rgba(232,201,131,0.24),rgba(200,169,110,0.12) 62%);
  box-shadow:inset 0 0 0 1px var(--lk-rim),inset 0 0 18px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl),0 4px 14px rgba(0,0,0,0.28)}
html.sa-lens.sa-light .ch-go,html.sa-lens.sa-light .ch-cbtn:not(.ghost):not(.bad){background:radial-gradient(120% 160% at 50% 0%,rgba(255,255,255,0.85),rgba(176,138,70,0.22) 70%);
  box-shadow:inset 0 0 0 1px rgba(139,106,48,0.6),inset 0 0 18px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl),0 3px 10px rgba(120,85,25,0.16)}
html.sa-lens .ch-go::after,html.sa-lens .ch-cbtn:not(.ghost):not(.bad)::after,html.sa-lens .ch-more::after{
  content:"";position:absolute;inset:-3.5px;border-radius:999px;border:1px solid var(--lk-ring);pointer-events:none}
html.sa-lens.sa-light .ch-go::after,html.sa-lens.sa-light .ch-cbtn:not(.ghost):not(.bad)::after{border-color:rgba(139,106,48,0.45)}
html.sa-lens .ch-day,html.sa-lens .ch-sys{position:relative;background:rgba(22,17,9,0.66);box-shadow:inset 0 0 0 1px var(--lk-rim),inset 0 1px 0 var(--lk-hl)}
html.sa-lens .sa-dlg.ch.lt .ch-day,html.sa-lens .sa-dlg.ch.lt .ch-sys{background:rgba(255,252,242,0.72)}
html.sa-lens .ch-day::after{content:"";position:absolute;inset:-3.5px;border-radius:15.5px;border:1px solid var(--lk-ring);pointer-events:none}
html.sa-lens .ch-more{position:relative;background:var(--lk-glass);border-color:transparent;box-shadow:inset 0 0 0 1px var(--lk-rim),inset 0 1.5px 0 var(--lk-hl)}
html.sa-lens .ch-input,html.sa-lens .ch-search,html.sa-lens .ch-field{background:var(--lk-glass);border-color:transparent;
  box-shadow:inset 0 0 0 1px var(--lk-rim),inset 0 0 14px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl)}
html.sa-lens .ch-input:focus,html.sa-lens .ch-search:focus,html.sa-lens .ch-field:focus{box-shadow:inset 0 0 0 1px var(--lk-hi),inset 0 0 14px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl)}
html.sa-lens .ch-sg,html.sa-lens .ch-mc,html.sa-lens .ch-ai-nm .ch-ai-d,html.sa-lens .ch-swipe{background:var(--lk-glass);border-color:transparent;
  box-shadow:inset 0 0 0 1px var(--lk-rim),inset 0 1.5px 0 var(--lk-hl)}
html.sa-lens .ch-ai-nm .ch-ai-d{color:var(--lk-gold)}

/* ── v111: новые экраны («Утро руководителя», «Новички», «Первая неделя», «Спасибо от коллег», «Что дало обучение») и
   вкладки «Смена», «Команда», «Я». Владелец (30.10): «Мы можем в них интегрировать линзы?». Тем же языком, что главная и
   чат: кружки значков строк (data-lens="glyph" — стекло с ободком цвета строки; отметка «!» или галочка — поверх кольца)
   и людей (data-lens="person" — стекло, инициалы золотом, как в листе «Спасибо коллеге») — линзы; главные кнопки
   (data-lens-btn="main") — стеклянные плашки с кольцом и золотой надписью, как «Предупредить»; остальные кнопки
   (data-lens-btn="soft") — стекло с ободком; поля (data-lens-field) — стекло, в фокусе ободок ярче; карточки
   (data-lens-card) — золотая кромка, блик сверху и свет слева сверху, как на главной («hi» — раздел «сейчас», «ok» —
   «вышел на самостоятельную смену»). Свет — только у верхнего края (до 42 px: там заголовок или золотая подпись), фон и
   свечение по краям — прежние: мелкие подписи ниже читаются так же, как в v110 (контраст 4,5 — e2e-v30 K). Значки
   кнопок-групп вкладок — линзы (data-hub-disc), строки внутри групп — без кружков (v78). Галочки шагов, переключатели,
   выбор часа и минут, плашки тем и полоски — прежние ── */
html.sa-lens{--lk-edge:rgba(214,178,102,0.30);--lk-shadow:0 5px 16px rgba(0,0,0,0.45);--lk-light:rgba(214,178,102,0.10);--lk-cglow:rgba(255,248,230,0.07)}
html.sa-lens.sa-light{--lk-edge:rgba(139,106,48,0.30);--lk-shadow:0 4px 12px rgba(120,85,25,0.18);--lk-light:rgba(255,255,255,0.55);--lk-cglow:rgba(255,255,255,0.5)}
html.sa-lens [data-lens-card]{border-color:var(--lk-edge)!important;background-image:radial-gradient(120% 70px at 20% 0%,var(--lk-light),transparent 60%)!important;
  box-shadow:inset 0 1.5px 0 var(--lk-hl),inset 0 0 22px var(--lk-cglow),var(--lk-shadow)!important}
html.sa-lens [data-lens-card="hi"]{border-color:var(--lk-hi)!important}
html.sa-lens [data-lens-card="ok"]{border-color:rgba(138,216,175,0.7)!important}
html.sa-lens.sa-light [data-lens-card="ok"]{border-color:rgba(44,107,72,0.6)!important}
html.sa-lens [data-lens="glyph"]{--g:${prgb("#D6B266")};background:rgba(var(--g),0.10)!important;border-color:transparent!important;
  box-shadow:inset 0 0 0 1px rgba(var(--g),0.55),inset 0 0 12px rgba(var(--g),0.16),inset 0 1.5px 0 var(--lk-hl)!important}
html.sa-lens [data-lens="glyph"]::after{border-color:rgba(var(--g),0.42)}
html.sa-lens [data-lens="glyph"][data-glyph-kind="warn"]{--g:228,179,106}
html.sa-lens [data-lens="glyph"][data-glyph-kind="ok"]{--g:138,216,175}
html.sa-lens.sa-light [data-lens="glyph"]{--g:${prgb("#8B6A30")}}
html.sa-lens.sa-light [data-lens="glyph"][data-glyph-kind="warn"]{--g:139,90,18}
html.sa-lens.sa-light [data-lens="glyph"][data-glyph-kind="ok"]{--g:44,107,72}
html.sa-lens [data-lens="person"]{background:var(--lk-glass)!important;color:var(--lk-gold)!important;
  box-shadow:inset 0 0 0 1px var(--lk-rim),inset 0 0 12px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl)!important}
html.sa-lens [data-lens-btn]{border-radius:999px!important}
html.sa-lens [data-lens-btn="main"]{position:relative;color:var(--lk-hi)!important;font-weight:bold!important;border-color:transparent!important;
  background:radial-gradient(120% 160% at 50% 0%,rgba(232,201,131,0.24),rgba(200,169,110,0.12) 62%)!important;
  box-shadow:inset 0 0 0 1px var(--lk-rim),inset 0 0 18px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl),0 4px 14px rgba(0,0,0,0.28)!important}
html.sa-lens.sa-light [data-lens-btn="main"]{background:radial-gradient(120% 160% at 50% 0%,rgba(255,255,255,0.85),rgba(176,138,70,0.22) 70%)!important;
  box-shadow:inset 0 0 0 1px rgba(139,106,48,0.6),inset 0 0 18px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl),0 3px 10px rgba(120,85,25,0.16)!important}
html.sa-lens [data-lens-btn="main"]::after{content:"";position:absolute;inset:-3.5px;border-radius:999px;border:1px solid var(--lk-ring);pointer-events:none}
html.sa-lens.sa-light [data-lens-btn="main"]::after{border-color:rgba(139,106,48,0.45)}
/* v162 (Доп. 487): экран, который всегда тёмный (вход), — линза на нём тёмная и в виде «Для чтения»: светлая линза на тёмном
   фоне выходила блёклой, с плохо читаемыми буквами */
html.sa-lens.sa-light [data-lens-dark]{--lk-gold:#C8A96E;--lk-hi:#E8C983;--lk-glass:rgba(200,169,110,0.12);--lk-rim:rgba(214,178,102,0.45);--lk-glow:rgba(255,230,170,0.12);
  --lk-hl:rgba(255,255,255,0.18);--lk-ring:rgba(214,178,102,0.44)}
html.sa-lens.sa-light [data-lens-dark] [data-lens-btn="main"]{background:radial-gradient(120% 160% at 50% 0%,rgba(232,201,131,0.24),rgba(200,169,110,0.12) 62%)!important;
  box-shadow:inset 0 0 0 1px var(--lk-rim),inset 0 0 18px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl),0 4px 14px rgba(0,0,0,0.28)!important}
html.sa-lens.sa-light [data-lens-dark] [data-lens-btn="main"]::after{border-color:var(--lk-ring)}
html.sa-lens [data-lens-btn="soft"]{background:var(--lk-glass)!important;border-color:transparent!important;
  box-shadow:inset 0 0 0 1px var(--lk-rim),inset 0 1.5px 0 var(--lk-hl)!important}
html.sa-lens [data-lens-btn="soft"][data-lens-hi]{box-shadow:inset 0 0 0 1px var(--lk-hi),inset 0 0 12px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl)!important}
html.sa-lens [data-lens-field]{background:var(--lk-glass)!important;border-color:transparent!important;
  box-shadow:inset 0 0 0 1px var(--lk-rim),inset 0 0 14px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl)!important}
html.sa-lens [data-lens-field]:focus{box-shadow:inset 0 0 0 1px var(--lk-hi),inset 0 0 14px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl)!important}
html.sa-lens [data-lens-tag]{background:var(--lk-glass)!important;box-shadow:inset 0 0 0 1px var(--lk-rim),inset 0 1px 0 var(--lk-hl)!important}
html.sa-lens [data-hub-disc]{width:38px!important;height:38px!important;border-radius:50%}
html.sa-lens [data-hub-disc]>svg{width:21px;height:21px}
html.sa-lens [data-nb-x]{width:32px!important;height:32px!important;margin:2px;font-size:20px!important}

/* ── v112: «Радио в дорогу» (ui/radio.jsx, оболочка .tb-radio — «Живой гость» и урок у стола не задеты). Владелец (30.10,
   снимок радио): «Давай ещё радио в линзы». «Закрыть», значок радио, «назад / вперёд на фразу» и скорость — линзы с
   кольцом (в «Для чтения» значки и «1×» — тёмным золотом #6B4E1A: на светлом стекле #7A5D2A давал 4,16); «Слушать» — большая золотая линза с кольцом (идёт выпуск — светится); пластинка — в тонком кольце, как
   медальоны главной; вкладки выпусков — стеклянная капсула с кольцом, выбранный — плашка с ободком; обложка, «Вся
   дорога» и «Живые голоса» — золотая кромка и блик (своего света у обложки и так хватает: подписи остаются 4,5);
   «К вопросам», «Следующий выпуск», «Готово» — плашки с кольцом, как «Предупредить»; ответы на вопросы и «Слушать» в
   «Дальше в плейлисте» — стекло. Деления фраз, точки выпусков, переключатели, верные и неверные ответы — прежние ── */
html.sa-lens .tb-radio .tb-x,html.sa-lens .tb-radio .tb-av,html.sa-lens .tb-radio .rd-ctl button:not(.play){position:relative;background:var(--lk-glass);border-color:transparent;color:var(--lk-gold);
  box-shadow:inset 0 0 0 1px var(--lk-rim),inset 0 0 12px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl)}
html.sa-lens .tb-radio .rd-ctl button:not(.play){box-shadow:inset 0 0 0 1px var(--lk-rim),inset 0 0 12px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl),0 4px 12px rgba(0,0,0,0.28)}
html.sa-lens.sa-light .tb-radio .rd-ctl button:not(.play){color:#6B4E1A;box-shadow:inset 0 0 0 1px var(--lk-rim),inset 0 0 12px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl),0 3px 10px rgba(120,85,25,0.14)}
html.sa-lens .tb-radio .tb-x::after,html.sa-lens .tb-radio .tb-av::after,html.sa-lens .tb-radio .rd-ctl button::after{content:"";position:absolute;inset:-3.5px;border-radius:999px;border:1px solid var(--lk-ring);pointer-events:none}
html.sa-lens .tb-radio .rd-ctl button.play{position:relative;color:var(--lk-hi);background:radial-gradient(circle at 50% 28%,rgba(240,214,150,0.38),rgba(200,169,110,0.16) 62%,rgba(200,169,110,0.10));
  box-shadow:inset 0 0 0 1px rgba(232,201,131,0.7),inset 0 0 18px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl),inset 0 -12px 18px -10px rgba(232,197,106,0.5),0 8px 20px rgba(0,0,0,0.38)}
html.sa-lens .tb-radio .rd-ctl button.play.on{box-shadow:inset 0 0 0 1px rgba(232,201,131,0.85),inset 0 0 18px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl),inset 0 -12px 18px -10px rgba(232,197,106,0.6),0 8px 20px rgba(0,0,0,0.38),0 0 26px rgba(232,197,106,0.35)}
html.sa-lens .tb-radio .rd-ctl button.play::after{inset:-5px;border-color:rgba(214,178,102,0.55)}
html.sa-lens.sa-light .tb-radio .rd-ctl button.play{background:radial-gradient(circle at 50% 28%,rgba(255,255,255,0.95),rgba(176,138,70,0.24) 72%);
  box-shadow:inset 0 0 0 1px rgba(139,106,48,0.6),inset 0 0 18px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl),0 6px 14px rgba(120,85,25,0.2)}
html.sa-lens.sa-light .tb-radio .rd-ctl button.play.on{box-shadow:inset 0 0 0 1px rgba(139,106,48,0.75),inset 0 0 18px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl),0 6px 14px rgba(120,85,25,0.2),0 0 22px rgba(176,138,70,0.35)}
html.sa-lens.sa-light .tb-radio .rd-ctl button.play::after{border-color:rgba(139,106,48,0.45)}
html.sa-lens .tb-radio .rd-sheen::after{content:"";position:absolute;inset:-5px;border-radius:50%;border:1px solid var(--lk-ring);pointer-events:none}
html.sa-lens .tb-radio .rd-seg{border-color:transparent;box-shadow:inset 0 0 0 1px var(--lk-rim),inset 0 0 18px var(--inner),inset 0 1.5px 0 var(--lk-hl)}
html.sa-lens .tb-radio .rd-seg:not(.many)::after{content:"";position:absolute;inset:-3.5px;border-radius:19.5px;border:1px solid var(--lk-ring);pointer-events:none}
html.sa-lens .tb-radio .rd-pill{box-shadow:inset 0 0 0 1px rgba(232,201,131,0.62),inset 0 0 14px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl),0 3px 10px rgba(0,0,0,0.25)}
html.sa-lens.sa-light .tb-radio .rd-pill{box-shadow:inset 0 0 0 1px rgba(139,106,48,0.55),inset 0 1.5px 0 var(--lk-hl),0 3px 8px rgba(120,85,25,0.16)}
html.sa-lens .tb-radio .rd-air,html.sa-lens .tb-radio .rd-sw{border-color:var(--lk-edge)}
html.sa-lens .tb-radio .rd-air{box-shadow:inset 0 1.5px 0 var(--lk-hl),inset 0 0 22px var(--inner),0 8px 22px var(--drop)}
html.sa-lens .tb-radio .rd-sw{box-shadow:inset 0 0 18px var(--inner),inset 0 1.5px 0 var(--lk-hl),0 4px 12px rgba(0,0,0,0.2)}
html.sa-lens.sa-light .tb-radio .rd-sw{box-shadow:inset 0 0 18px var(--inner),inset 0 1.5px 0 var(--lk-hl),0 3px 10px rgba(120,85,25,0.12)}
html.sa-lens .tb-radio .rd-kind,html.sa-lens .tb-radio .rd-who{box-shadow:inset 0 1px 0 var(--lk-hl)}
html.sa-lens .tb-radio .tb-main:not(:disabled){position:relative;overflow:visible;color:var(--lk-hi);background:radial-gradient(120% 160% at 50% 0%,rgba(232,201,131,0.24),rgba(200,169,110,0.12) 62%);
  box-shadow:inset 0 0 0 1px var(--lk-rim),inset 0 0 18px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl),0 4px 14px rgba(0,0,0,0.28)}
html.sa-lens.sa-light .tb-radio .tb-main:not(:disabled){background:radial-gradient(120% 160% at 50% 0%,rgba(255,255,255,0.85),rgba(176,138,70,0.22) 70%);
  box-shadow:inset 0 0 0 1px rgba(139,106,48,0.6),inset 0 0 18px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl),0 3px 10px rgba(120,85,25,0.16)}
html.sa-lens .tb-radio .tb-main:not(:disabled)::after{content:"";position:absolute;inset:-3.5px;border-radius:999px;border:1px solid var(--lk-ring);pointer-events:none}
html.sa-lens.sa-light .tb-radio .tb-main:not(:disabled)::after{border-color:rgba(139,106,48,0.45)}
html.sa-lens .tb-radio .rd-q button:not(.ok):not(.bad),html.sa-lens .tb-radio .rd-next li button{background:var(--lk-glass);border-color:transparent;
  box-shadow:inset 0 0 0 1px var(--lk-rim),inset 0 1.5px 0 var(--lk-hl)}

/* ── v113: «Брифинг смены» (ui/briefing.jsx) и «Случаи из нашего зала» (ui/cases.jsx) — метками data-lens-* (правила v111),
   «закрыть» показа брифинга — линза 32 px (data-lens-x); «Живой гость» (ui/live-guest.jsx, оболочка .tb-guest — урок у стола
   и гость по сценарию не задеты): «закрыть», значок гостя, звук и «сказать» — линзы с кольцом, «Разговор голосом» — золотая
   линза (data-talk-open — та же кнопка-волна у Наставника и в AI-интервью), «Подойти к гостю», «Новый гость», «Добавить гостя» — плашки с кольцом, «Добавить своих» — стекло, поле реплики и
   поля гостя заведения — стекло, в фокусе ободок ярче, реплики гостя — стекло с ободком, свои — с бликом; карточка гостя и
   чек разбора — бумага, как были; настроение гостя — прежнее. Микрофон (ui/mic.jsx, data-lens="mic") — тонкое кольцо, пока
   не пишет (во время записи — своё кольцо-таймер). Владелец (30.10, снимки и запись): «Ещё брифинг, живой гость и случай из
   нашего зала» ── */
html.sa-lens [data-lens-x]{width:32px!important;height:32px!important;min-width:32px;display:inline-grid!important;place-items:center;padding:0!important;border-radius:50%!important;
  font-size:22px!important;line-height:1!important;color:var(--lk-gold)!important}
html.sa-lens .tb-guest .tb-x,html.sa-lens .tb-guest .tb-av,html.sa-lens .tb-guest .tb-tool,html.sa-lens .tb-guest .lg-send{position:relative;background:var(--lk-glass);border-color:transparent;color:var(--lk-gold);
  box-shadow:inset 0 0 0 1px var(--lk-rim),inset 0 0 12px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl)}
html.sa-lens .tb-guest .tb-tool{border-radius:50%}
html.sa-lens .tb-guest .lg-send{color:var(--lk-hi)}
html.sa-lens .tb-guest .tb-x::after,html.sa-lens .tb-guest .tb-av::after,html.sa-lens .tb-guest .tb-tool::after,html.sa-lens .tb-guest .lg-send::after{content:"";position:absolute;inset:-3.5px;border-radius:999px;border:1px solid var(--lk-ring);pointer-events:none}
html.sa-lens [data-talk-open]{position:relative;color:var(--lk-hi)!important;background:radial-gradient(circle at 50% 28%,rgba(240,214,150,0.38),rgba(200,169,110,0.16) 62%,rgba(200,169,110,0.10))!important;
  box-shadow:inset 0 0 0 1px rgba(232,201,131,0.7),inset 0 0 14px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl),0 4px 12px rgba(0,0,0,0.3)!important}
html.sa-lens.sa-light [data-talk-open]{background:radial-gradient(circle at 50% 28%,rgba(255,255,255,0.95),rgba(176,138,70,0.24) 72%)!important;
  box-shadow:inset 0 0 0 1px rgba(139,106,48,0.6),inset 0 0 14px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl),0 3px 10px rgba(120,85,25,0.18)!important}
html.sa-lens [data-talk-open]::after{content:"";position:absolute;inset:-3.5px;border-radius:50%;border:1px solid var(--lk-ring);pointer-events:none}
html.sa-lens .tb-guest .tb-main:not(:disabled){position:relative;overflow:visible;color:var(--lk-hi);background:radial-gradient(120% 160% at 50% 0%,rgba(232,201,131,0.24),rgba(200,169,110,0.12) 62%);
  box-shadow:inset 0 0 0 1px var(--lk-rim),inset 0 0 18px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl),0 4px 14px rgba(0,0,0,0.28)}
html.sa-lens.sa-light .tb-guest .tb-main:not(:disabled){background:radial-gradient(120% 160% at 50% 0%,rgba(255,255,255,0.85),rgba(176,138,70,0.22) 70%);
  box-shadow:inset 0 0 0 1px rgba(139,106,48,0.6),inset 0 0 18px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl),0 3px 10px rgba(120,85,25,0.16)}
html.sa-lens .tb-guest .tb-main:not(:disabled)::after{content:"";position:absolute;inset:-3.5px;border-radius:999px;border:1px solid var(--lk-ring);pointer-events:none}
html.sa-lens.sa-light .tb-guest .tb-main:not(:disabled)::after{border-color:rgba(139,106,48,0.45)}
html.sa-lens .tb-guest .lg-own button,html.sa-lens .tb-guest .lg-ed li button:not(.del){background:var(--lk-glass);border-color:transparent;box-shadow:inset 0 0 0 1px var(--lk-rim),inset 0 1.5px 0 var(--lk-hl)}
html.sa-lens .tb-guest .lg-in,html.sa-lens .tb-guest .lg-ed input,html.sa-lens .tb-guest .lg-ed textarea{background:var(--lk-glass);border-color:transparent;
  box-shadow:inset 0 0 0 1px var(--lk-rim),inset 0 0 14px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl)}
html.sa-lens .tb-guest .lg-in:focus,html.sa-lens .tb-guest .lg-ed input:focus,html.sa-lens .tb-guest .lg-ed textarea:focus{outline:none;box-shadow:inset 0 0 0 1px var(--lk-hi),inset 0 0 14px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl)}
html.sa-lens .tb-guest .lg-g,html.sa-lens .tb-guest .lg-gp,html.sa-lens .tb-guest .tb-typing{border-color:transparent;box-shadow:inset 0 0 0 1px rgba(214,178,102,0.30),inset 0 1.5px 0 rgba(255,255,255,0.07),0 2px 8px rgba(0,0,0,0.30)}
html.sa-lens.sa-light .tb-guest .lg-g,html.sa-lens.sa-light .tb-guest .lg-gp,html.sa-lens.sa-light .tb-guest .tb-typing{box-shadow:inset 0 0 0 1px rgba(139,106,48,0.30),inset 0 1.5px 0 rgba(255,255,255,1),0 2px 7px rgba(120,85,25,0.16)}
html.sa-lens .tb-guest .tb-mine{box-shadow:inset 0 1.5px 0 rgba(255,255,255,0.22),0 2px 8px rgba(0,0,0,0.30)}
html.sa-lens.sa-light .tb-guest .tb-mine{box-shadow:inset 0 1.5px 0 rgba(255,255,255,0.75),0 2px 7px rgba(120,85,25,0.16)}
html.sa-lens .tb-guest .lg-mood{border-color:var(--lk-edge);box-shadow:inset 0 1.5px 0 var(--lk-hl),inset 0 0 18px var(--inner),0 4px 12px rgba(0,0,0,0.2)}
/* v113: «График» (ui/schedule.jsx). Владелец (30.10, запись): «И график». Карточки — золотая кромка и блик без света сверху
   (data-lens-edge, без света и без замены своего фона: у итогов месяца он градиентом; надзаголовки карточек — мелкий серый курсив, свет опустил бы их ниже 4,5); «Заполнить черновик»,
   «Отправить», «Сохранить», «График на … готов» — плашки с кольцом, остальные кнопки — стекло; вкладки «График / Настройки» —
   капсула с кольцом (data-lens-seg), выбранная — плашка с ободком без кольца (data-lens-btn="tab"), так же «неделя / месяц»;
   лица в «Сегодня» — линзы (старший — только кольцо, его золото остаётся), стрелка раскрытия и номера разделов — линзы;
   поля настроек — стекло. У сотрудника (ui/schedule-hero.jsx и «Мой месяц»): карточка ближайшей смены и итоги месяца —
   кромка; «Чек-лист смены», «Забрать», «Выйду», «Отдать в чате» — плашки с кольцом; «Кто со мной», «Поменяться», «В чат»,
   «Отметить период» — стекло (пока отмечаешь период — ободок ярче, data-lens-hi); «месяц / списком» — как «неделя / месяц».
   Таблица, буквы смен, фильтры по должностям, полоски покрытия и кнопки с предупреждением или удалением — прежние ── */
html.sa-lens [data-lens-edge]{border-color:var(--lk-edge)!important;box-shadow:inset 0 1.5px 0 var(--lk-hl),inset 0 0 22px var(--lk-cglow),var(--lk-shadow)!important}
html.sa-lens [data-lens-btn="tab"]{color:var(--lk-hi)!important;font-weight:bold!important;background:radial-gradient(120% 160% at 50% 0%,rgba(232,201,131,0.26),rgba(200,169,110,0.13) 62%)!important;
  box-shadow:inset 0 0 0 1px rgba(232,201,131,0.62),inset 0 0 14px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl),0 3px 10px rgba(0,0,0,0.25)!important}
html.sa-lens.sa-light [data-lens-btn="tab"]{color:#6B4E1A!important;background:radial-gradient(120% 160% at 50% 0%,rgba(255,255,255,0.9),rgba(176,138,70,0.2) 70%)!important;
  box-shadow:inset 0 0 0 1px rgba(139,106,48,0.55),inset 0 1.5px 0 var(--lk-hl),0 3px 8px rgba(120,85,25,0.16)!important}
/* «Для чтения»: надписи стекла и плашек вкладок — тёмным золотом #6B4E1A (на светлом стекле #7A5D2A давал 4,17, #8A6524 на
   светлой плашке — 4,1 при норме 4,5); «Ещё» графика — золотом в обоих состояниях (серый на стекле — 4,26), раскрыт — ободок ярче */
html.sa-lens.sa-light [data-lens-btn="soft"]{color:#6B4E1A!important}
html.sa-lens [data-sched-more]{color:var(--lk-gold)!important}
html.sa-lens [data-lens-seg]{position:relative;border-color:transparent!important;box-shadow:inset 0 0 0 1px var(--lk-rim),inset 0 1.5px 0 var(--lk-hl)!important}
html.sa-lens [data-lens-seg=""]::after{content:"";position:absolute;inset:-3.5px;border-radius:999px;border:1px solid var(--lk-ring);pointer-events:none}
/* v240 (Доп. 566): переключатели «вкл/выкл» («Аккаунт», «Внешний вид») — стекло с ободком; включённый — золотое стекло с кольцом */
html.sa-lens [data-lens-switch]{background:var(--lk-glass)!important;box-shadow:inset 0 0 0 1px var(--lk-rim),inset 0 1.5px 0 var(--lk-hl)!important}
html.sa-lens [data-lens-switch="on"]{background:radial-gradient(120% 160% at 30% 0%,rgba(232,201,131,0.62),rgba(200,169,110,0.38) 70%)!important;
  box-shadow:inset 0 0 0 1px rgba(232,201,131,0.8),inset 0 1.5px 0 var(--lk-hl),0 0 0 3px var(--lk-ring)!important}
html.sa-lens.sa-light [data-lens-switch="on"]{background:radial-gradient(120% 160% at 30% 0%,rgba(176,138,70,0.55),rgba(139,106,48,0.42) 70%)!important;
  box-shadow:inset 0 0 0 1px rgba(139,106,48,0.7),inset 0 1.5px 0 rgba(255,255,255,0.6),0 0 0 3px var(--lk-ring)!important}
html.sa-lens [data-lens-switch]>span{box-shadow:inset 0 1.5px 0 rgba(255,255,255,0.75),0 1px 4px rgba(0,0,0,0.35)!important}
html.sa-lens .sa-schedsec{border-color:var(--lk-edge)!important;box-shadow:inset 0 1.5px 0 var(--lk-hl),inset 0 0 14px var(--lk-cglow),0 4px 14px rgba(0,0,0,0.28)!important}
html.sa-lens.sa-light .sa-schedsec{box-shadow:inset 0 1.5px 0 var(--lk-hl),inset 0 0 14px var(--lk-cglow),0 3px 10px rgba(120,85,25,0.12)!important}
html.sa-lens .sa-schedno{position:relative;background:var(--lk-glass)!important;border-color:transparent!important;color:var(--lk-gold)!important;
  box-shadow:inset 0 0 0 1px var(--lk-rim),inset 0 0 10px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl)!important}
html.sa-lens .sa-schedno::after{content:"";position:absolute;inset:-3.5px;border-radius:50%;border:1px solid var(--lk-ring);pointer-events:none}

/* v113: «Команда» (ui/screens-team.jsx), AI HR («Собеседование», ui/candidate.jsx, «Проверка AI HR», ui/hr-eval.jsx),
   «Глоссарий» (ui/screens-learning.jsx) и «Наставник» (ui/assistant.jsx) — метками data-lens-* (правила v111). Владелец
   (30.10, снимки): «Так же, AI HR, команда и глоссарий», «Так же наставник». Карточки — кромка, блик и свет сверху (плитки
   итогов команды и лента AI-интервью — без света); выбранная роль и опыт кандидата — «hi»; главные кнопки — плашки с
   кольцом («+ Добавить», «Начать собеседование», «Начать тест», «Запустить проверку»…), остальные — стекло; включённые
   «Только избранное» и «Вопросы твоего ресторана» — плашка с ободком (data-lens-btn="tab"); поля — стекло, у строки
   Наставника ободок ярче, пока пишешь (:focus-within); кнопки шапки Наставника и его значок — линзы с кольцом, аватар
   сотрудника — с кольцом. Красные кнопки («Отключить доступ», «Удалить», «Прервать», «Очистить») — прежнего цвета, только капсулой, как
   соседние (data-lens-btn="danger": одно скругление). Ответы теста, решения «Берём / Не берём», фильтры, звёздочки
   глоссария (они не круглые) и пузыри переписки — прежние ── */
html.sa-lens [data-lens-field]:focus-within{box-shadow:inset 0 0 0 1px var(--lk-hi),inset 0 0 14px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl)!important}

/* ── v115: «Учусь». Владелец (30.10): «Пройдёмся по приложению, добьём то, что осталось? Чтобы приложение визуально было
   едино». Практика у стола, проверка ситуаций и «Чек недели» (ui/table.jsx, оболочка .tb-table): «закрыть», значок,
   звук и инструменты — линзы с кольцом (инструменты — круглые, как у «Живого гостя»); «Дальше», «К итогам» — плашки с
   кольцом (полоска автоперехода — по форме плашки); ответы (продолжения правила, действия, «правда / миф») — стекло с
   ободком и бликом, реплики «скажи» — прежний пунктир цветом ободка, верный и неверный — прежние; метки — стекло. Карточка
   ситуации — бумага; тарелки, бусины, звёзды — прежние. Трек (ui/module-menu.jsx): «Дальше» и «Начать» текущего шага —
   плашка с кольцом. Тест и «Работа над ошибками» (ui/screens-learning.jsx): ответы — стекло (data-lens-opt; верный и
   неверный — прежние зелёный и красный), правило зачёта — кромка; «Погреб тем», «Путь мастера», сертификаты, путеводитель,
   поиск и «Справочник» — метками data-lens-* (правила v111) ── */
html.sa-lens .tb-table .tb-x,html.sa-lens .tb-table .tb-av,html.sa-lens .tb-table .tb-tool{position:relative;background:var(--lk-glass);border-color:transparent;color:var(--lk-gold);
  box-shadow:inset 0 0 0 1px var(--lk-rim),inset 0 0 12px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl)}
html.sa-lens .tb-table .tb-tool{border-radius:50%}
html.sa-lens .tb-table .tb-tool.on{color:var(--lk-hi);box-shadow:inset 0 0 0 1px var(--lk-hi),inset 0 0 12px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl)}
html.sa-lens.sa-light .tb-table .tb-x,html.sa-lens.sa-light .tb-table .tb-av,html.sa-lens.sa-light .tb-table .tb-tool{color:#6B4E1A}
html.sa-lens .tb-table .tb-x::after,html.sa-lens .tb-table .tb-av::after,html.sa-lens .tb-table .tb-tool::after{content:"";position:absolute;inset:-3.5px;border-radius:50%;border:1px solid var(--lk-ring);pointer-events:none}
html.sa-lens .tb-table .tb-main:not(:disabled){position:relative;overflow:visible;color:var(--lk-hi);background:radial-gradient(120% 160% at 50% 0%,rgba(232,201,131,0.24),rgba(200,169,110,0.12) 62%);
  box-shadow:inset 0 0 0 1px var(--lk-rim),inset 0 0 18px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl),0 4px 14px rgba(0,0,0,0.28)}
html.sa-lens.sa-light .tb-table .tb-main:not(:disabled){color:#6B4E1A;background:radial-gradient(120% 160% at 50% 0%,rgba(255,255,255,0.85),rgba(176,138,70,0.22) 70%);
  box-shadow:inset 0 0 0 1px rgba(139,106,48,0.6),inset 0 0 18px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl),0 3px 10px rgba(120,85,25,0.16)}
html.sa-lens .tb-table .tb-main:not(:disabled)::after{content:"";position:absolute;inset:-3.5px;border-radius:999px;border:1px solid var(--lk-ring);pointer-events:none}
html.sa-lens.sa-light .tb-table .tb-main:not(:disabled)::after{border-color:rgba(139,106,48,0.45)}
html.sa-lens .tb-table .tb-main>.auto{border-radius:inherit}
html.sa-lens .tb-table .tb-chip2,html.sa-lens .tb-table .tb-actc,html.sa-lens .tb-table .tb-myth button:not(.right):not(.wrong){background:var(--lk-glass);border-color:transparent;
  box-shadow:inset 0 0 0 1px var(--lk-rim),inset 0 1.5px 0 var(--lk-hl)}
html.sa-lens .tb-table .tb-reply{border-color:var(--lk-rim);box-shadow:inset 0 1.5px 0 var(--lk-hl)}
html.sa-lens .tb-table .tb-chip{background:var(--lk-glass);border-color:transparent;box-shadow:inset 0 0 0 1px var(--lk-rim),inset 0 1px 0 var(--lk-hl)}
html.sa-lens.sa-light .tb-table .tb-chip{color:#6B4E1A}
html.sa-lens .tbm-cta{position:relative;color:var(--lk-hi);background:radial-gradient(120% 160% at 50% 0%,rgba(232,201,131,0.24),rgba(200,169,110,0.12) 62%);
  box-shadow:inset 0 0 0 1px var(--lk-rim),inset 0 0 18px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl),0 4px 14px rgba(0,0,0,0.28)}
html.sa-lens.sa-light .tbm-cta{color:#6B4E1A;background:radial-gradient(120% 160% at 50% 0%,rgba(255,255,255,0.85),rgba(176,138,70,0.22) 70%);
  box-shadow:inset 0 0 0 1px rgba(139,106,48,0.6),inset 0 0 18px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl),0 3px 10px rgba(120,85,25,0.16)}
html.sa-lens .tbm-cta::after{content:"";position:absolute;inset:-3.5px;border-radius:999px;border:1px solid var(--lk-ring);pointer-events:none}
html.sa-lens.sa-light .tbm-cta::after{border-color:rgba(139,106,48,0.45)}
html.sa-lens [data-lens-opt=""]{background:var(--lk-glass)!important;border-color:transparent!important;box-shadow:inset 0 0 0 1px var(--lk-rim),inset 0 1.5px 0 var(--lk-hl)!important}
/* «Для чтения»: ответ — светлое стекло (на тёмном стекле буквы А–Г опускались до 4,3) */
html.sa-lens.sa-light [data-lens-opt=""]{background:rgba(255,255,255,0.55)!important}

/* ── v116: «Смена». Владелец (30.10): «Пройдёмся по приложению, добьём то, что осталось? Чтобы приложение визуально было
   едино». Вторая часть (v115 «Учусь», v116 «Смена», v117 «Команда и Я»). Чек-листы смены (ui/screens-admin.jsx), SOS
   (ui/sos.jsx), меню-тренажёр и его режимы, колоды меню и бармена, «Аллергены на скорость», «Как произносить», меню и
   карта бара для печати, «Сборка руками» и «Сборка» (ui/menu-trainer.jsx, ui/menu-deck.jsx, ui/cocktails.jsx,
   ui/pronounce.jsx, ui/menu-print.jsx, ui/bar-card-print.jsx, ui/bar-lab.jsx, ui/build.jsx), «Спасибо от гостей»
   (ui/thanks.jsx), рассадка (ui/seating.jsx) и «Допуск наставника» (ui/mentor.jsx) — метками data-lens-* (правила v111,
   v113 и v115). Здесь — то, чего не было: «назад» SOS — линза, подпись «Назад» в линзе скрыта (data-lens-hide; вся подпись —
   в одном span, иначе отступ кнопки встал бы между «‹» и «Назад» и вид «как сейчас» сдвинулся бы); строка
   номеров и раскрытая карточка SOS — красная кромка и красный свет (data-lens-card="sos"); неверный ответ «Аллергенов на
   скорость» — красная кромка (data-lens-card="bad"). «Живой диалог» и «Гость недели» (ui/screens-dialogue.jsx, оболочка
   .sa-dlg.dc, стили по классам): «назад», голос, звук и «вниз» — линзы с кольцом; карточка гостя — кромка, блик и свет;
   метки гостя и ответы — стекло; «Ещё раз» — стекло, «Дальше» — плашка с кольцом. Аватар гостя с кольцом настроения,
   реплики, разбор наставника, отзыв гостя (бумага) и бусины — прежние ── */
html.sa-lens [data-lens-hide]{display:none}
html.sa-lens [data-lens-card="sos"]{border-color:rgba(var(--lk-sos),0.55)!important;background-image:radial-gradient(120% 70px at 20% 0%,rgba(var(--lk-sos),0.10),transparent 60%)!important}
html.sa-lens [data-lens-card="bad"]{border-color:rgba(224,120,120,0.7)!important}
html.sa-lens.sa-light [data-lens-card="bad"]{border-color:rgba(160,56,40,0.6)!important}
/* «Для чтения»: строка номеров SOS — без красного света (на нём «112» опускалось до 4,4), «SOS» в печати — темнее (4,5) */
html.sa-lens.sa-light [data-lens-card="sos"]{background-image:none!important}
html.sa-lens.sa-light [data-lens="sos"]>span{color:#8A3020!important}
/* стекло с приглушённой подписью (разделы, «назад / дальше» колод, «ориг.», чипсы рассадки): на стекле она опускалась до 4,4 —
   в линзе подпись золотом (data-lens-ink), у выбранной вкладки — своя */
html.sa-lens [data-lens-ink]:not([data-lens-btn="tab"]){color:var(--lk-gold)!important}
html.sa-lens.sa-light [data-lens-ink]:not([data-lens-btn="tab"]){color:#6B4E1A!important}
html.sa-lens .sa-dlg.dc .dc-back,html.sa-lens .sa-dlg.dc .dc-tool{position:relative}
html.sa-lens .sa-dlg.dc .dc-back{width:34px;height:34px;margin:0 3px}
html.sa-lens .sa-dlg.dc .dc-back,html.sa-lens .sa-dlg.dc .dc-tool,html.sa-lens .sa-dlg.dc .dc-down{background:var(--lk-glass);border-color:transparent;color:var(--lk-gold);
  box-shadow:inset 0 0 0 1px var(--lk-rim),inset 0 0 12px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl)}
html.sa-lens .sa-dlg.dc .dc-down{box-shadow:inset 0 0 0 1px var(--lk-rim),inset 0 0 12px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl),0 4px 14px rgba(0,0,0,0.3)}
html.sa-lens .sa-dlg.dc .dc-tool.on{color:var(--lk-hi);box-shadow:inset 0 0 0 1px var(--lk-hi),inset 0 0 12px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl)}
html.sa-lens.sa-light .sa-dlg.dc .dc-back,html.sa-lens.sa-light .sa-dlg.dc .dc-tool,html.sa-lens.sa-light .sa-dlg.dc .dc-down{color:#6B4E1A}
html.sa-lens .sa-dlg.dc .dc-back::after,html.sa-lens .sa-dlg.dc .dc-tool::after,html.sa-lens .sa-dlg.dc .dc-down::after{content:"";position:absolute;inset:-3.5px;border-radius:50%;border:1px solid var(--lk-ring);pointer-events:none}
html.sa-lens .sa-dlg.dc .dc-intro,html.sa-lens .sa-dlg.dc .dc-load{border-color:var(--lk-edge);background-image:radial-gradient(120% 70px at 20% 0%,var(--lk-light),transparent 60%);
  box-shadow:inset 0 1.5px 0 var(--lk-hl),inset 0 0 22px var(--lk-cglow),var(--lk-shadow)}
html.sa-lens .sa-dlg.dc .dc-chip{background:var(--lk-glass);border-color:transparent;box-shadow:inset 0 0 0 1px var(--lk-rim),inset 0 1px 0 var(--lk-hl)}
html.sa-lens .sa-dlg.dc .dc-opt:not(.pick){background:var(--lk-glass);border-color:transparent;box-shadow:inset 0 0 0 1px var(--lk-rim),inset 0 1.5px 0 var(--lk-hl)}
html.sa-lens.sa-light .sa-dlg.dc .dc-opt:not(.pick){background:rgba(255,255,255,0.55)}
html.sa-lens .sa-dlg.dc .dc-send{border-color:var(--lk-rim);box-shadow:inset 0 1px 0 var(--lk-hl)}
html.sa-lens .sa-dlg.dc .dc-again{background:var(--lk-glass);border-color:transparent;box-shadow:inset 0 0 0 1px var(--lk-rim),inset 0 1.5px 0 var(--lk-hl)}
html.sa-lens.sa-light .sa-dlg.dc .dc-again{color:#6B4E1A}
html.sa-lens .sa-dlg.dc .dc-next{position:relative;color:var(--lk-hi);background:radial-gradient(120% 160% at 50% 0%,rgba(232,201,131,0.24),rgba(200,169,110,0.12) 62%);
  box-shadow:inset 0 0 0 1px var(--lk-rim),inset 0 0 18px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl),0 4px 14px rgba(0,0,0,0.28)}
html.sa-lens.sa-light .sa-dlg.dc .dc-next{color:#6B4E1A;background:radial-gradient(120% 160% at 50% 0%,rgba(255,255,255,0.85),rgba(176,138,70,0.22) 70%);
  box-shadow:inset 0 0 0 1px rgba(139,106,48,0.6),inset 0 0 18px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl),0 3px 10px rgba(120,85,25,0.16)}
html.sa-lens .sa-dlg.dc .dc-next::after{content:"";position:absolute;inset:-3.5px;border-radius:999px;border:1px solid var(--lk-ring);pointer-events:none}
html.sa-lens.sa-light .sa-dlg.dc .dc-next::after{border-color:rgba(139,106,48,0.45)}

/* ── v117: «Команда и Я». Владелец (30.10): «Пройдёмся по приложению, добьём то, что осталось? Чтобы приложение
   визуально было едино». Третья часть (v115 «Учусь», v116 «Смена», v117 «Команда и Я»). Аккаунт и настройки
   (ui/screens-team.jsx), статистика, рейтинг и «Сотрудник недели» (ui/screens-gamification.jsx), лига (ui/league.jsx),
   книга отзывов (ui/guestbook.jsx), аналитика (ui/screens-admin.jsx), сервер (ui/server.jsx), редакторы уроков, коктейлей
   и меню (ui/content-editor.jsx, ui/cocktail-editor.jsx, ui/menu-trainer.jsx) — метками data-lens-* (правила v111–v116).
   Здесь — то, чего не было: «нужно сделать» на экране сервера — жёлтая кромка (data-lens-card="warn"); отчёты
   (ui/report.jsx, оболочка .rp, стили по классам): карточки, строки людей и плитки — кромка и блик, «Требуют внимания» —
   своя красная кромка; «PDF-карточка» и «Excel по команде» — плашки с кольцом, остальные кнопки — стекло; фильтры —
   стекло, выбранный — плашка; поиск — стекло. Полоски, столбики дней и пометки «ok / bad» — прежние ── */
html.sa-lens [data-lens-card="warn"]{border-color:rgba(228,179,106,0.7)!important}
html.sa-lens.sa-light [data-lens-card="warn"]{border-color:rgba(139,90,18,0.6)!important}
html.sa-lens .rp .rp-card,html.sa-lens .rp .rp-row,html.sa-lens .rp .rp-tile,html.sa-lens .rp .rp-q{box-shadow:inset 0 1.5px 0 var(--lk-hl),inset 0 0 22px var(--lk-cglow),var(--lk-shadow)}
html.sa-lens .rp .rp-card,html.sa-lens .rp .rp-row:not(.att),html.sa-lens .rp .rp-tile,html.sa-lens .rp .rp-q{border-color:var(--lk-edge)}
html.sa-lens .rp .rp-btn:not(.main),html.sa-lens .rp .rp-chip:not(.on){background:var(--lk-glass);border-color:transparent;box-shadow:inset 0 0 0 1px var(--lk-rim),inset 0 1.5px 0 var(--lk-hl)}
html.sa-lens .rp .rp-chip:not(.on){color:var(--lk-gold)}
html.sa-lens.sa-light .rp .rp-btn:not(.main),html.sa-lens.sa-light .rp .rp-chip:not(.on){color:#6B4E1A}
html.sa-lens .rp .rp-chip.on{color:var(--lk-hi);font-weight:bold;border-color:transparent;background:radial-gradient(120% 160% at 50% 0%,rgba(232,201,131,0.26),rgba(200,169,110,0.13) 62%);
  box-shadow:inset 0 0 0 1px rgba(232,201,131,0.62),inset 0 0 14px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl),0 3px 10px rgba(0,0,0,0.25)}
html.sa-lens.sa-light .rp .rp-chip.on{color:#6B4E1A;background:radial-gradient(120% 160% at 50% 0%,rgba(255,255,255,0.9),rgba(176,138,70,0.2) 70%);
  box-shadow:inset 0 0 0 1px rgba(139,106,48,0.55),inset 0 1.5px 0 var(--lk-hl),0 3px 8px rgba(120,85,25,0.16)}
html.sa-lens .rp .rp-btn.main{position:relative;color:var(--lk-hi);background:radial-gradient(120% 160% at 50% 0%,rgba(232,201,131,0.24),rgba(200,169,110,0.12) 62%);
  box-shadow:inset 0 0 0 1px var(--lk-rim),inset 0 0 18px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl),0 4px 14px rgba(0,0,0,0.28)}
html.sa-lens.sa-light .rp .rp-btn.main{color:#6B4E1A;background:radial-gradient(120% 160% at 50% 0%,rgba(255,255,255,0.85),rgba(176,138,70,0.22) 70%);
  box-shadow:inset 0 0 0 1px rgba(139,106,48,0.6),inset 0 0 18px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl),0 3px 10px rgba(120,85,25,0.16)}
html.sa-lens .rp .rp-btn.main::after{content:"";position:absolute;inset:-3.5px;border-radius:999px;border:1px solid var(--lk-ring);pointer-events:none}
html.sa-lens.sa-light .rp .rp-btn.main::after{border-color:rgba(139,106,48,0.45)}
html.sa-lens .rp .rp-search input{background:var(--lk-glass);border-color:transparent;box-shadow:inset 0 0 0 1px var(--lk-rim),inset 0 0 14px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl)}
html.sa-lens .rp .rp-search input:focus{box-shadow:inset 0 0 0 1px var(--lk-hi),inset 0 0 14px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl)}

/* ── v119: то, что всплывает по событию и потому не попадало в демо. Владелец (31.10, два снимка): «Двоих поймал, без
   эффекта линзы». Новый значок (ui/mastery-card.jsx): плашка — карточка линзы (свет сверху, кромка, блик; под светом
   сплошной тон прежнего цвета, плашка над экраном не просвечивает), «Путь мастера ›» — плашка с кольцом, «закрыть» —
   линза 32 px; «Мастер роли» — своё сияние остаётся (кромка), «Сертификат мастера ›» — плашка с кольцом. Баннер «Книга
   отзывов» (ui/guestbook-lite.jsx): карточка со стеклом и размытием (липнет над списком уроков), значок книги — линза,
   «Читать ›» — плашка с кольцом, «скрыть» — линза. «Готова новая версия» (ui/update-toast.jsx): карточка, «Обновить» —
   плашка. Всплывающее парит (data-lens-float): тень глубже, чем у карточек на экране. «Итоги месяца» (ui/month-recap.jsx):
   «Поделиться картинкой» и «Скачать картинку» — плашки, «Поделиться текстом» — стекло, «закрыть» — линза; карточки
   историй прежние. «Вопрос дня» (ui/qday-card.jsx): карточка, ответы — стекло, верный и неверный — прежние. «Смены в
   календаре телефона» (ui/cal-sheet.jsx): «Подписаться» — плашка, «Скопировать ссылку» и «Сбросить ссылку» — стекло
   (переспрос «Сбросить?» — прежний красный, капсулой), ближайшие смены — карточка, ссылка — стекло, «закрыть» — линза.
   Подсказки (ui/widgets.jsx): «Дальше» и «Понятно» — плашки, значок — линза; сам пузырь прежний (с ним сходится носик).
   Голос шефа и сомелье (ui/voice-note.jsx): записи — стекло (играет — яркий ободок), запись в форме блюда — кромка,
   «Готово» и «Сохранить» — плашки, остальное — стекло, «Убрать» — красная капсула; «Голоса шефа и сомелье»: «Слушать
   подряд» и «пауза» — плашки (значки цветом подписи), блюдо, что звучит, — яркий ободок, кнопки плеера — линзы.
   Секретная ачивка — прежняя: баннер и так «морозное стекло», окно — бумага с печатью. Владелец (31.10, ещё два снимка):
   «Ну и ещё троих, без эффекта линзы». Трек (ui/screens-learning.jsx): полоска номеров тем — капсула стекла с ободком и
   бликом, «монета» текущей темы — плашка с ярким ободком, как выбранная вкладка (плотная: номера под ней не просвечивают),
   цифры на ней — золотом; поиск и «Сменить» в шапке — стекло; «Работа над ошибками» — карточка; вид «списком»: следующий
   урок — кромка со своим градиентом, «Начать» и «Дальше» на нём — плашка с кольцом, «листать ›» — стекло с подписью
   золотом, темы — карточки, их значки — линзы (как у строк вкладок; значок темы чуть меньше, чтобы не упирался в
   ободок), у «Работы над ошибками» тоже; у пройденной темы «Погреб тем ›» — стекло (плитки «Освежить» и «Раунд мастера» — прежние, их
   значки и так линзы). В «Для чтения» мелкие подписи на плашках («Начать» 13 px, «Понятно» 11,5 px) — тёмным золотом:
   обычным золотом плашки они не дотягивали до 4,5. v120 (Доп. 433), владелец (31.10, снимок): «Ещё пару нашёл. Далее…»: карточка
   «Дальше» под пройденной темой (ui/screens-learning.jsx, ModuleNextCard): карточка линзы, номер шага — линза, «Перейти ›» —
   плашка с кольцом (в «Для чтения» подпись тёмным золотом); так же карточка «Программа роли пройдена» и её кнопка ── */
html.sa-lens [data-lens-float]{box-shadow:inset 0 1.5px 0 var(--lk-hl),inset 0 0 22px var(--lk-cglow),0 14px 36px rgba(0,0,0,0.55)!important}
html.sa-lens.sa-light [data-lens-float]{box-shadow:inset 0 1.5px 0 var(--lk-hl),inset 0 0 22px var(--lk-cglow),0 12px 30px rgba(110,80,25,0.22)!important}
html.sa-lens .ms-toast[data-lens-card]{background-color:#271D0F!important}
html.sa-lens.sa-light .ms-toast[data-lens-card]{background-color:#FAF1DE!important}
html.sa-lens .ms-toast [data-lens-x]{top:8px!important;right:8px!important}
html.sa-lens .sa-bookbanner[data-lens-card]{-webkit-backdrop-filter:blur(14px) saturate(140%);backdrop-filter:blur(14px) saturate(140%)}
html.sa-lens .sa-bookbanner [data-lens-x]{font-size:13px!important}
html.sa-lens [data-voices-all][data-lens-btn="main"] path,html.sa-lens [data-voices-pause] path{fill:currentColor}
html.sa-lens .tbp-cap{background:var(--lk-glass);border-color:transparent;box-shadow:inset 0 0 0 1px var(--lk-rim),inset 0 0 18px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl),0 4px 14px rgba(0,0,0,0.28)}
html.sa-lens.sa-light .tbp-cap{background:rgba(255,255,255,0.55);border-color:transparent;box-shadow:inset 0 0 0 1px var(--lk-rim),inset 0 0 18px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl),0 3px 10px rgba(120,85,25,0.12)}
html.sa-lens .tbp-ind{background:radial-gradient(120% 160% at 50% 0%,rgba(232,201,131,0.32),rgba(200,169,110,0.16) 62%),#2B2112;
  box-shadow:inset 0 0 0 1px rgba(232,201,131,0.62),inset 0 0 10px var(--lk-glow),inset 0 1.5px 0 var(--lk-hl),0 2px 8px rgba(0,0,0,0.32)}
html.sa-lens.sa-light .tbp-ind{background:radial-gradient(120% 160% at 50% 0%,rgba(255,255,255,0.95),rgba(176,138,70,0.22) 70%),#F4EAD3;
  box-shadow:inset 0 0 0 1px rgba(139,106,48,0.55),inset 0 1.5px 0 var(--lk-hl),0 2px 6px rgba(120,85,25,0.18)}
html.sa-lens .tbp-ind-row span{color:var(--lk-hi)}
html.sa-lens.sa-light .tbp-ind-row span{color:#6B4E1A}
html.sa-lens [data-lens-card]>[data-lens="disc"]{border-radius:50%!important}
html.sa-lens .sa-card.sa-glass[data-lens-card]>[data-lens="disc"]>svg{transform:scale(0.78)}
html.sa-lens .tbm-cellar{background:var(--lk-glass);border-color:transparent;box-shadow:inset 0 0 0 1px var(--lk-rim),inset 0 1.5px 0 var(--lk-hl)}
html.sa-lens.sa-light .sa-card[data-lens-edge] [data-lens-btn="main"],html.sa-lens.sa-light .sa-hintglow [data-lens-btn="main"],html.sa-lens.sa-light [data-next-card] [data-lens-btn="main"]{color:#6B4E1A!important}

/* ── v121: роли. Владелец (31.10, два снимка): «И может ещё роли в эффект линзы?». Панель выбранного трека под «Треками
   обучения» (ui/tracks-row.jsx): карточка линзы (кромка, блик и свечение; внешней тени нет, как и было: обёртка, что
   раскрывает панель по высоте, срезала бы её), язычок и черта под ним золотом, как кольцо выбранного кружка (свет роли
   внутри панели прежний); «твой» стеклом; «Открыть ›» плашкой с кольцом (строка той же высоты; нить прогресса на узком
   экране может стать короче, до 12 px, чтобы плашка влезла и на 320 px); «свернуть» линзой 32 px,
   первые две строки уступают ей место. Список треков (ui/screens-roleselect.jsx): карточки ролей и профессий — карточки
   линзы, значки — линзы с оттенком роли снизу (как кружки ряда и сертификатов; значок прежнего размера), ступени
   профессии — кромка и блик, номера на нити — линзы (под стеклом плотный тон: нить сквозь номер не видна), пройденная
   ступень — прежняя, зелёная; «На подходе»: карточки линзы, значки линзами, «скоро» стеклом. В «Для чтения» мелкие
   подписи на плашке и стекле («Открыть ›», «твой») — тёмным золотом. Владелец (31.10, снимок AI-интервью): «В AI HR увидел
   неровность. Ответ голосом съехал вниз»: ряд ответа (ui/candidate.jsx) выровнен в обоих видах, а в «Линзе» промежуток в
   ряду шире и справа поле, чтобы кольца микрофона и волны не сходились и не вылезали за край ленты ── */
html.sa-lens [data-track-panel]{box-shadow:inset 0 0 0 1px var(--lk-edge),inset 0 1.5px 0 var(--lk-hl),inset 0 0 22px var(--lk-cglow)!important}
html.sa-lens [data-track-notch]{border-bottom-color:rgba(232,201,131,0.72)!important}
html.sa-lens.sa-light [data-track-notch]{border-bottom-color:rgba(139,106,48,0.6)!important}
html.sa-lens [data-track-line]{background:linear-gradient(90deg,transparent,var(--lk-hi),transparent)!important;opacity:0.9!important}
html.sa-lens [data-track-head]{padding-right:44px!important}
html.sa-lens [data-track-desc]{padding-right:40px!important}
html.sa-lens [data-track-close]{top:6px!important;right:6px!important}
html.sa-lens [data-track-mine],html.sa-lens [data-soon-tag]{border-color:transparent!important}
html.sa-lens [data-track-go][data-lens-btn="main"]{padding:3px 11px!important;margin:-3px 0!important}
html.sa-lens [data-track-bar]{min-width:12px!important}
html.sa-lens.sa-light [data-track-panel] [data-lens-btn="main"],html.sa-lens.sa-light [data-track-mine]{color:#6B4E1A!important}
html.sa-lens .sa-card.sa-glass[data-lens-card][data-role-card]>[data-lens="disc"]>svg,html.sa-lens .sa-card.sa-glass[data-lens-card][data-group-card]>[data-lens="disc"]>svg{transform:none}
html.sa-lens .sa-step:not(.done) .sa-stepnum{border-color:transparent;background:radial-gradient(circle at 50% 30%,rgba(232,201,131,0.22),rgba(200,169,110,0.10) 70%),#1C160C;
  box-shadow:inset 0 0 0 1px var(--lk-rim),inset 0 1.5px 0 var(--lk-hl),0 2px 6px rgba(0,0,0,0.45)}
html.sa-lens.sa-light .sa-step:not(.done) .sa-stepnum{background:radial-gradient(circle at 50% 30%,rgba(255,255,255,0.95),rgba(176,138,70,0.16) 72%),#F4EAD3;
  box-shadow:inset 0 0 0 1px var(--lk-rim),inset 0 1.5px 0 var(--lk-hl),0 2px 5px rgba(120,90,30,0.18)}
html.sa-lens .sa-step:not(.done) .sa-stepnum::after{content:"";position:absolute;inset:-3.5px;border-radius:50%;border:1px solid var(--lk-ring);pointer-events:none}
html.sa-lens [data-hr-inrow]{gap:12px!important;padding-right:4px!important}

/* ── v122: крестик «закрыть» в линзе. Владелец (31.10, снимок панели трека): «Мне кажется или крестик не оцентрован, да и
   круги тоже». Кружок и кольцо — одного центра, а буква «×» в строке сидит ниже середины (на iPhone, в Georgia, на 2–3 px),
   и линза из-за неё кажется сдвинутой. Теперь буква не видна (размер 0, для чтения с экрана остаётся «Закрыть»), а крест
   рисует маска ровно по центру кружка, цветом надписи (у тоста значка вместо буквы был свой значок, он в линзе тоже скрыт —
   крест у всех один). Так у всех «закрыть»-линз: панель трека, тост значка, баннер книги, брифинг, календарь, импорт вин и
   листы «Новичков» ── */
html.sa-lens [data-lens-x],html.sa-lens .sa-bookbanner [data-lens-x],html.sa-lens [data-nb-x]{font-size:0!important}
html.sa-lens [data-lens-x]>svg{display:none}
html.sa-lens [data-lens-x]::before,html.sa-lens [data-nb-x]::before{content:"";position:absolute;left:50%;top:50%;width:10px;height:10px;margin:-5px 0 0 -5px;
  background:currentColor;-webkit-mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 10'%3E%3Cpath d='M1.2 1.2l7.6 7.6M8.8 1.2l-7.6 7.6' stroke='black' stroke-width='1.5' stroke-linecap='round' fill='none'/%3E%3C/svg%3E") center/10px 10px no-repeat;mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 10'%3E%3Cpath d='M1.2 1.2l7.6 7.6M8.8 1.2l-7.6 7.6' stroke='black' stroke-width='1.5' stroke-linecap='round' fill='none'/%3E%3C/svg%3E") center/10px 10px no-repeat;pointer-events:none}

`;
export function ensureLookCss() {
  if (typeof document === "undefined" || !document.head || !document.createElement) return;
  if (!document.getElementById("sa-home-look-css")) {
    const st = document.createElement("style"); st.id = "sa-home-look-css"; st.textContent = CSS; document.head.appendChild(st);
  }
  ensureLookV146Css();   // v146 (Доп. 467): главная кнопка золотом, меньше колец, треки цветом — свой файл, после этих правил
  ensureLookV232Css();   // v232 (Доп. 558): подписи от 13 px на вкладках «Учусь», «Смена», «Команда», «Я»
  ensureLookV233Css();   // v233 (Доп. 559): стрелки и крестики маской, ровно по центру кружка
}
