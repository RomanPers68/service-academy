import { pcss } from "../lib/palette.js";   // v236 (Доп. 562): цвета в палитре сотрудника (lib/palette.js)
// ui/css.js
// Инъекция CSS-анимаций и блокировка горизонтального свайпа.
// Из App.jsx (строки 4055–4173). Вызов injectStyles() остаётся в App.jsx.

export const injectStyles = () => {
  if (document.getElementById("sa-styles")) return;
  const style = document.createElement("style");
  style.id = "sa-styles";
  style.textContent = pcss`
    /* Убираем мерцающий «квадрат»/системную подсветку при тапе на мобильных */
    * { -webkit-tap-highlight-color: transparent; }
    /* Фокус-рамку у кнопок и тап-элементов прячем при тапе/мыши, но оставляем для клавиатуры (доступность) */
    button:focus:not(:focus-visible),
    [role="button"]:focus:not(:focus-visible),
    [tabindex]:focus:not(:focus-visible) { outline: none; }
    /* Доп. 151: на сенсорных экранах iOS/Telegram отдаёт тапу :focus-visible и рисует
       белое кольцо (замечено на «Ещё» в графике). Рамку фокуса оставляем только там,
       где есть настоящая клавиатура и мышь — и делаем её золотой, в стиле. */
    button:focus, button:focus-visible,
    [role="button"]:focus, [role="button"]:focus-visible,
    [tabindex]:focus, [tabindex]:focus-visible,
    .sa-btn:focus, .sa-btn:focus-visible, .sa-card:focus, .sa-card:focus-visible {
      outline: none;
      -webkit-tap-highlight-color: transparent;
    }
    @media (hover: hover) and (pointer: fine) {
      button:focus-visible, [role="button"]:focus-visible, [tabindex]:focus-visible,
      .sa-btn:focus-visible, .sa-card:focus-visible {
        outline: 2px solid rgba(214,178,102,0.55);
        outline-offset: 2px;
      }
    }
    input, textarea, select, button { font-family: inherit; }
    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(12px); }
      to   { opacity: 1; transform: translateY(0); }
    }
    @keyframes fadeInFast {
      from { opacity: 0; transform: translateY(6px); }
      to   { opacity: 1; transform: translateY(0); }
    }
    @keyframes slideInRight {
      from { opacity: 0; transform: translateX(24px); }
      to   { opacity: 1; transform: translateX(0); }
    }
    @keyframes slideInLeft {
      from { opacity: 0; transform: translateX(-24px); }
      to   { opacity: 1; transform: translateX(0); }
    }
    @keyframes popIn {
      from { opacity: 0; transform: scale(0.92); }
      to   { opacity: 1; transform: scale(1); }
    }
    @keyframes pulse {
      0%   { box-shadow: 0 0 0 0 rgba(212,168,90,0.4); }
      70%  { box-shadow: 0 0 0 10px rgba(212,168,90,0); }
      100% { box-shadow: 0 0 0 0 rgba(212,168,90,0); }
    }
    @keyframes shimmer {
      0%   { background-position: -200% center; }
      100% { background-position: 200% center; }
    }
    @keyframes progressFill {
      from { width: 0%; }
    }
    @keyframes logoPulse {
      0%, 100% { opacity: 0.45; transform: scale(0.96); }
      50%      { opacity: 1;    transform: scale(1); }
    }
    .sa-screen   { animation: fadeIn 0.45s cubic-bezier(0.16,1,0.3,1) both; }
    .sa-slide-r  { animation: slideInRight 0.28s cubic-bezier(0.4,0,0.2,1) both; }
    .sa-slide-l  { animation: slideInLeft 0.28s cubic-bezier(0.4,0,0.2,1) both; }
    .sa-pop      { animation: popIn 0.4s cubic-bezier(0.16,1,0.3,1) both; }
    .sa-fast     { animation: fadeInFast 0.2s ease both; }

    .sa-tiles-strip::-webkit-scrollbar { display: none; }
    .sa-card {
      transition: transform 0.15s ease, box-shadow 0.15s ease, opacity 0.15s ease;
    }
    .sa-card:active {
      transition-delay: 70ms; /* Доп. 239: прокрутка отменяет нажатие раньше, чем оно проявится */
      transform: scale(0.97);
      box-shadow: none !important;
      opacity: 0.85;
    }
    .sa-btn {
      transition: transform 0.12s ease, opacity 0.12s ease, box-shadow 0.2s ease;
    }
    /* v71: «‹ назад» и стрелки листания были ровно размером со значок (7×26 px) — по ним промахивались.
       Место для пальца — 44×44 вокруг значка; вид и раскладка прежние (место — невидимым псевдоэлементом). */
    .sa-hit { position: relative; -webkit-user-select: none; user-select: none; }
    .sa-hit::before { content: ""; position: absolute; left: 50%; top: 50%; width: 44px; height: 44px; transform: translate(-50%, -50%); }
    .sa-hit:active { opacity: 0.55; }
    @keyframes chipPop {
      0% { transform: scale(0.9); }
      60% { transform: scale(1.07); }
      100% { transform: scale(1); }
    }
    .sa-chip-on {
      animation: chipPop 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
    }
    .sa-btn:active {
      transition-delay: 70ms; /* Доп. 239: прокрутка отменяет нажатие раньше, чем оно проявится */
      transform: scale(0.96);
      opacity: 0.85;
    }
    .sa-btn-pulse:active {
      animation: pulse 0.4s ease 70ms;
    }
    .sa-opt {
      transition: background 0.18s ease, border-color 0.18s ease, transform 0.12s ease;
    }
    .sa-opt:active {
      transition-delay: 70ms; /* Доп. 239: прокрутка отменяет нажатие раньше, чем оно проявится */
      transform: scale(0.98);
    }
    .sa-stagger > * {
      animation: fadeIn 0.3s cubic-bezier(0.4,0,0.2,1) both;
    }
    .sa-stagger > *:nth-child(1) { animation-delay: 0.04s; }
    .sa-stagger > *:nth-child(2) { animation-delay: 0.08s; }
    .sa-stagger > *:nth-child(3) { animation-delay: 0.12s; }
    .sa-stagger > *:nth-child(4) { animation-delay: 0.16s; }
    .sa-stagger > *:nth-child(5) { animation-delay: 0.20s; }
    .sa-stagger > *:nth-child(6) { animation-delay: 0.24s; }
    .sa-stagger > *:nth-child(7) { animation-delay: 0.28s; }
    .sa-stagger > *:nth-child(8) { animation-delay: 0.32s; }
    .sa-stagger > *:nth-child(n+9) { animation-delay: 0.36s; }
    /* Раскрытие ступеней профессии на главной (RoleSelect).
       Контейнер присутствует всегда — так число детей .sa-stagger не меняется
       и колонка ниже не переанимируется при каждом тапе. */
    .sa-tracksub {
      display: flex; flex-direction: column; gap: 8px;
      max-height: 0; overflow: hidden; opacity: 0;
      /* Ограничиваем перерисовку контейнером: иначе на каждом кадре
         пересчитывается и перерисовывается весь список треков ниже. */
      contain: layout paint;
      /* Анимируем ОДИН элемент, а не контейнер плюс каждую ступень отдельно:
         max-height пересчитывает раскладку на каждом кадре, и лишние
         параллельные анимации на телефоне дают рваность.
         Потолок держим близко к реальной высоте двух карточек — чем он выше,
         тем раньше движение фактически заканчивается. */
      transition: max-height 0.62s cubic-bezier(0.25,0.8,0.25,1),
                  opacity 0.44s cubic-bezier(0.25,0.8,0.25,1),
                  margin-bottom 0.62s cubic-bezier(0.25,0.8,0.25,1);
    }
    .sa-tracksub.open { max-height: 190px; opacity: 1; }
    .sa-stagger > .sa-tracksub { animation: none; }
    /* Ступени профессии: нить с номерами слева и компактная строка.
       Так подуровень не путается с самостоятельным треком. */
    .sa-branch{position:relative;padding-left:34px}
    .sa-branch::before{content:"";position:absolute;left:16px;top:3px;bottom:15px;width:2px;border-radius:2px;
      background:linear-gradient(180deg,rgba(200,169,110,0.5),rgba(200,169,110,0.12))}
    .sa-step{position:relative;display:flex;align-items:center;gap:11px;padding:10px 13px;border-radius:14px;
      cursor:pointer;background:rgba(226,186,116,0.07);border:1px solid rgba(145,108,40,0.30);
      border-top:1px solid rgba(210,168,65,0.34);
      box-shadow:inset 0 0 16px rgba(255,248,230,0.05),inset 0 1px 0 rgba(255,255,255,0.10),
                 0 5px 16px rgba(0,0,0,0.30);
      transition:border-color .2s ease,background .2s ease,transform .12s ease}
    .sa-step:active{transform:scale(.99);transition-delay:70ms}
    .sa-step.locked{opacity:.45;cursor:default}
    .sa-step::before{content:"";position:absolute;left:-17px;top:50%;width:15px;height:2px;
      background:rgba(200,169,110,0.34)}
    .sa-stepnum{position:absolute;left:-27px;top:50%;transform:translateY(-50%);z-index:2;
      width:20px;height:20px;border-radius:50%;display:grid;place-items:center;
      background:linear-gradient(160deg,rgba(226,186,116,0.16),rgba(20,17,10,0.96) 62%),#14110A;
      border:2px solid rgba(200,169,110,0.85);border-top-color:rgba(226,186,116,1);
      box-shadow:inset 0 0 8px rgba(255,248,230,0.10),inset 0 1px 0 rgba(255,255,255,0.16),
                 0 2px 6px rgba(0,0,0,0.45);
      font-family:ui-monospace,Menlo,monospace;font-size:10.5px;color:#C8A96E}
    .sa-step.done .sa-stepnum{background:linear-gradient(160deg,#7FD3A6,#4AA377);
      border-color:#5DBB8A;border-top-color:#8FE0B4;color:#0d2318;
      box-shadow:inset 0 1px 0 rgba(255,255,255,0.35),0 2px 6px rgba(0,0,0,0.35)}
    .sa-step.locked .sa-stepnum{border-color:rgba(255,255,255,0.22);color:rgba(255,255,255,0.35)}
    .sa-steptext{flex:1;min-width:0}
    .sa-steptext b{display:block;font-size:15px;font-weight:normal;line-height:1.2}
    .sa-steptext span{font-size:11.5px;color:#918879}
    .sa-steppct{font-family:ui-monospace,Menlo,monospace;font-size:11px;color:#D4A85A}
    html.sa-light .sa-branch::before{background:linear-gradient(180deg,rgba(139,106,48,0.45),rgba(139,106,48,0.10))}
    html.sa-light .sa-step{background:rgba(250,242,222,0.60);border-color:rgba(175,140,65,0.22);
      border-top-color:rgba(255,240,200,0.66);
      box-shadow:inset 0 0 16px rgba(255,255,255,0.5),inset 0 1px 0 rgba(255,255,255,0.85),
                 0 3px 12px rgba(120,90,30,0.10)}
    html.sa-light .sa-step::before{background:rgba(139,106,48,0.30)}
    html.sa-light .sa-stepnum{background:linear-gradient(160deg,rgba(255,252,244,0.95),rgba(238,228,204,0.98));
      border-color:rgba(139,106,48,0.8);border-top-color:rgba(255,240,200,0.95);color:#7A5D2A;
      box-shadow:inset 0 1px 0 rgba(255,255,255,0.9),0 2px 5px rgba(120,90,30,0.18)}
    html.sa-light .sa-step.done .sa-stepnum{background:linear-gradient(160deg,#3C8A5C,#245C3C);
      border-color:#2A6B45;border-top-color:#4E9E70;color:#fff;
      box-shadow:inset 0 1px 0 rgba(255,255,255,0.28),0 2px 5px rgba(30,70,45,0.28)}
    html.sa-light .sa-steptext span{color:#6B5B40}
    html.sa-light .sa-steppct{color:#7A5D2A}
    /* Ступени отдельных анимаций не имеют — проявляются вместе с контейнером */
    .sa-tracksub > * { animation: none !important; }
    @media (prefers-reduced-motion: reduce) {
      .sa-tracksub { transition: none; }
    }
    .sa-progress { animation: progressFill 0.8s cubic-bezier(0.4,0,0.2,1) both; }
    .sa-glass {
      /* Блюр снят: на скролле он пересэмплировался каждый кадр и давал
         мерцание карточек ролей/уроков. Лёд по всему приложению без блюра. */
    }
    .sa-glass:active {
      transition-delay: 70ms; /* Доп. 239: прокрутка отменяет нажатие раньше, чем оно проявится */
      transform: scale(0.97);
      opacity: 0.88;
    }
    .sa-dot { transition: background 0.2s ease, transform 0.2s ease; }
    .sa-dot-active { transform: scale(1.3); }
    /* Скролл живёт в контейнере #root, а не в документе: на Android
       Telegram-шторка перехватывает вертикальные жесты документа (и на
       старых клиентах disableVerticalSwipes отсутствует). Контейнерный
       скролл она не трогает — работает на любой версии клиента. */
    html, body { height: 100%; overflow: hidden !important; touch-action: pan-y; }
    /* v69 (Доп. 382): полноэкранный Telegram на телефоне — сверху строка состояния и кнопки Telegram («Закрыть»,
       «Свернуть», «…»). Приложение начинается под ними (--sa-st ставит lib/tg-screen.js), фон сцены (#sa-scene) —
       до самого верха. Слои поверх экрана отодвигают свои шапки сами — на --sa-st (без Telegram — прежний вырез env()). */
    html.sa-tgfs body { padding-top: var(--sa-st, 0px); box-sizing: border-box; }
    /* v72 (Доп. 385): в v71 верхняя строка «SA · поиск · тема» стояла в середине строки кнопок Telegram. На iPhone Telegram
       накрывает эту полосу своей подложкой, как только показывает кнопки «Закрыть» и «⌄ ⋯» (запись владельца: строка видна,
       пока кнопок нет, и пропадает вместе с их появлением). Своё туда положить нельзя — строка снова под кнопками, как в v70. */
    /* v137 (Доп. 452), v138 (Доп. 453): приложение с экрана «Домой» на iPhone (html.sa-pwa, index.html). Под часами его
       держит сама iOS, а с iOS 26 полосу в 30–40 точек под ними она размывает, и выключить это нельзя (снимок владельца,
       05.11: «SA», лупа и «Для чтения» мутные). Верхняя строка опускается под эту полосу. Переписку и другие окна поверх
       экрана система не размывает, их шапки как были (v137 с viewport-fit=cover размыл и их, v138 вернул окно как было).
       Лёжа часов нет, и отступа нет. */
    @media (orientation: portrait) { html.sa-pwa { --sa-pwab: 36px; } }
    html.sa-pwa [data-sa-topbar] { padding-top: calc(8px + var(--sa-pwab, 0px)) !important; }
    /* Доп. 363: iPhone при повороте сам «подгоняет» шрифт (text autosizing) и после возврата
       в портрет оставляет его крупнее — запись владельца. Размер текста задаём только мы. */
    html { -webkit-text-size-adjust: 100%; text-size-adjust: 100%; }
    #root { height: 100%; overflow-y: auto; overflow-x: hidden;
      -webkit-overflow-scrolling: touch; overscroll-behavior-y: contain; touch-action: pan-y; }
    #root { scrollbar-width: none; }
    #root::-webkit-scrollbar { display: none; }
    * { touch-action: pan-y !important; }
    /* Плавное перелистывание карточек (уроки, тренажёры): въезд с той стороны, куда листаешь */
    @keyframes saCardR { from { opacity: 0; transform: translateX(26px); } to { opacity: 1; transform: none; } }
    @keyframes saCardL { from { opacity: 0; transform: translateX(-26px); } to { opacity: 1; transform: none; } }
    .sa-cardpage-r { animation: saCardR .34s cubic-bezier(.16,1,.3,1) backwards; }
    .sa-cardpage-l { animation: saCardL .34s cubic-bezier(.16,1,.3,1) backwards; }
    @media (prefers-reduced-motion: reduce) { .sa-cardpage-r, .sa-cardpage-l { animation: none; } }
    /* Исключение: горизонтальные ленты (вкладки книги и т.п.) можно листать пальцем */
    .sa-hscroll, .sa-hscroll * { touch-action: pan-x pan-y !important; }
    /* v129: поле поиска «Барной карты» — свой золотой крестик (ui/bar-kit.jsx), браузерный (синий в Chrome) прячем */
    input[data-bar-search]::-webkit-search-cancel-button, input[data-bar-search]::-webkit-search-decoration { -webkit-appearance: none; appearance: none; display: none; }
    /* v88: стол в редакторе схемы зала тянут пальцем: жест целиком его. С общим pan-y сдвиг пальца по вертикали
       прокручивал экран, и браузер отменял перетаскивание (pointercancel). */
    .sa-drag, .sa-drag * { touch-action: none !important; }
    /* Доп. 162: в полях ввода — свои жесты: выделение текста, прокрутка внутри поля */
    input, textarea, .sa-field { touch-action: auto !important; -webkit-user-select: text !important; user-select: text !important; }
    /* Лента жетонов: скроллбар прячем, свайп остаётся */
    .sa-tilesrow { scrollbar-width: none; }
    .sa-tilesrow::-webkit-scrollbar { display: none; }
    /* ВСЕ поля ввода приложения: золотая каретка и читаемый плейсхолдер
       в обеих темах (тема задаётся классом sa-light на <html>) */
    input, textarea, select { caret-color: #C8A96E; }
    input::placeholder, textarea::placeholder { color: rgba(200, 180, 152, 0.65); opacity: 1; }
    .sa-light input, .sa-light textarea, .sa-light select { caret-color: #7A5D2A; }
    .sa-light input::placeholder, .sa-light textarea::placeholder { color: rgba(90, 70, 50, 0.62); opacity: 1; }
    /* v162 (Доп. 487): экран входа тёмный и в «Для чтения» (data-lens-dark) — подсказка и каретка в поле кода светлые,
       как в тёмной теме: тёмно-коричневая подсказка на тёмном поле была почти не видна */
    .sa-light [data-lens-dark] input { caret-color: #C8A96E; }
    .sa-light [data-lens-dark] input::placeholder { color: rgba(200, 180, 152, 0.65); opacity: 1; }
    /* v230 (Доп. 556): системная тема — как у приложения. Владелец (30.11, снимок «Часы работы» в графике): «Увидел в темной
       теме элементы которые должны быть светлыми». Браузер рисует часть полей сам — стрелки у чисел, календарь у даты,
       выпадающий список, галочки, полосы прокрутки — и без color-scheme считал тему светлой: в тёмной стрелки выходили
       тёмными на тёмном. Тёмная — dark, «Для чтения» — light, экран входа (всегда тёмный) — dark */
    /* v244 (Доп. 570): «only» — браузеру не перекрашивать: Chrome на Android с «Тёмной темой для сайтов» затемнял светлую
       тему (светлый фон становился бурым, логотип и календарик чёрными), Samsung Internet — и тёмную. Тёмная от этого не
       меняется, светлая остаётся светлой */
    html { color-scheme: only dark; }
    html.sa-light { color-scheme: only light; }
    html.sa-light [data-lens-dark] { color-scheme: only dark; }
    /* Поля чатов (Наставник, AI-интервью): инеевый плейсхолдер в тёмной —
       в тон ледяным пузырям */
    .sa-aiinput-dark::placeholder { color: rgba(216, 206, 190, 0.58); opacity: 1; }
    /* Светлая тема чатов: явное правило-близнец. Каскад .sa-light уже красит
       плейсхолдеры, но пара -dark/-light самодокументируется и переживёт
       возможные будущие правки общего правила. */
    .sa-aiinput-light::placeholder { color: rgba(90, 70, 50, 0.62); opacity: 1; }
    /* Живой диалог: под шторкой страница не должна «резинить» (iOS rubber-band).
       Жесты запрещены везде, кроме ленты реплик — ей разрешена только вертикаль. */
    .sa-dlg, .sa-dlg * { touch-action: none !important; }
    .sa-dlg .sa-dlgscroll, .sa-dlg .sa-dlgscroll * { touch-action: pan-y !important; }
    /* Android строже iOS: жест требует разрешения по ВСЕЙ цепочке предков
       скролл-зоны. Корню шторки и промежуточным контейнерам (sa-dlgpath)
       разрешаем вертикаль; мёртвые зоны (шапка, кнопки) остаются none. */
    .sa-dlg, .sa-dlg .sa-dlgpath { touch-action: pan-y !important; }
    html, body { overscroll-behavior: none; }

    /* Переход между экранами: каждый мягко въезжает (fade + сдвиг) */
    @keyframes saPageIn { from { opacity:0; transform:translateY(10px); } to { opacity:1; transform:none; } }
    .sa-pagein { animation: saPageIn .28s cubic-bezier(.16,1,.3,1) backwards; }
    /* v110 (Доп. 423): группа вкладки разворачивается — строки мягко выезжают из-под кнопки, стрелка поворачивается */
    @keyframes saHubOpen { from { max-height: 0; opacity: 0; } to { max-height: 900px; opacity: 1; } }
    .sa-hubrows { overflow: hidden; animation: saHubOpen .32s cubic-bezier(.16,1,.3,1) backwards; }
    .sa-hubchev { transition: transform .22s ease; }
    @media (prefers-reduced-motion: reduce) { .sa-hubrows { animation: none; } .sa-hubchev { transition: none; } }
    /* Колода бармена: 3D-переворот и перелистывание */
    .sa-ck-wrap { perspective: 1200px; }
    .sa-ck-inner { position: relative; transform-style: preserve-3d; -webkit-transform-style: preserve-3d;
      transition: transform .6s cubic-bezier(.2,.8,.2,1); height: 470px; }
    .sa-ck-face { position: absolute; inset: 0; backface-visibility: hidden; -webkit-backface-visibility: hidden; overflow-y: auto; }
    .sa-ck-back { transform: rotateY(180deg); }
    /* Доп. 218: после переворота карточка «садится» в плоский режим — WebKit ненадёжно прокручивает
       содержимое внутри 3D-повёрнутых элементов; в плоском режиме прокрутка оборота обычная */
    .sa-ck-inner.sa-ck-settled { transform: none !important; transform-style: flat; -webkit-transform-style: flat; transition: none !important; }
    .sa-ck-settled .sa-ck-front { display: none; }
    .sa-ck-settled .sa-ck-back { transform: none !important; }
    @keyframes saCkOutL { to { transform: translateX(-125%) rotate(-10deg); opacity: 0; } }
    @keyframes saCkOutR { to { transform: translateX(125%) rotate(10deg); opacity: 0; } }
    @keyframes saCkInR { from { transform: translateX(110%) rotate(6deg); opacity: 0; } to { transform: none; opacity: 1; } }
    @keyframes saCkInL { from { transform: translateX(-110%) rotate(-6deg); opacity: 0; } to { transform: none; opacity: 1; } }
    .sa-ck-outL { animation: saCkOutL .24s ease-in forwards; } .sa-ck-outR { animation: saCkOutR .24s ease-in forwards; }
    .sa-ck-inR { animation: saCkInR .32s cubic-bezier(.16,1,.3,1) both; } .sa-ck-inL { animation: saCkInL .32s cubic-bezier(.16,1,.3,1) both; }
    /* v80 (Доп. 393): идёт запись голоса / звук грузится — точка мерцает */
    @keyframes saRecDot { 0%,100% { opacity: 1; transform: scale(1); } 50% { opacity: .35; transform: scale(.75); } }
    .sa-rec-dot, .sa-voice-dot { animation: saRecDot 1.1s ease-in-out infinite; }
    @media (prefers-reduced-motion: reduce) { .sa-rec-dot, .sa-voice-dot { animation: none; } }
    @keyframes saMicPulse { 0%,100%{ box-shadow: inset 0 0 0 1px rgba(220,90,80,0.6), 0 0 0 4px rgba(220,90,80,0.10) } 50%{ box-shadow: inset 0 0 0 1px rgba(220,90,80,0.8), 0 0 0 10px rgba(220,90,80,0.04) } }
    /* Каскад: верхние блоки экрана въезжают друг за другом (карточки
       движутся ЦЕЛИКОМ — изморозь на них статична, канон льда цел) */
    .sa-pagein > div:nth-child(2) { animation: saPageIn .3s cubic-bezier(.16,1,.3,1) backwards; animation-delay: .03s; }
    .sa-pagein > div:nth-child(3) { animation: saPageIn .3s cubic-bezier(.16,1,.3,1) backwards; animation-delay: .06s; }
    .sa-pagein > div:nth-child(4) { animation: saPageIn .3s cubic-bezier(.16,1,.3,1) backwards; animation-delay: .09s; }
    .sa-pagein > div:nth-child(5) { animation: saPageIn .3s cubic-bezier(.16,1,.3,1) backwards; animation-delay: .12s; }
    .sa-pagein > div:nth-child(6) { animation: saPageIn .3s cubic-bezier(.16,1,.3,1) backwards; animation-delay: .15s; }
    /* v114 (Доп. 427): во вкладках-хабах строки внутри карточки не въезжают по очереди — карточка въезжает целиком */
    .sa-hubscreen .sa-pagein > div { animation: none; }
    /* Виньетка глубины: сценический свет — углы чуть темнее, морозные
       карточки выступают вперёд; статична, обе темы переживают */
    body::after { content: ""; position: fixed; inset: 0; pointer-events: none; z-index: 1;
      background: radial-gradient(ellipse 120% 100% at 50% 42%, transparent 58%, rgba(16,11,4,0.22) 100%); }
    @keyframes saCelebIn { 0%{opacity:0;transform:scale(.7)} 18%{opacity:1;transform:scale(1.04)}
      30%{transform:scale(1)} 78%{opacity:1} 100%{opacity:0;transform:scale(1.02)} }
    @keyframes saCelebSpark { 0%{opacity:0;transform:translate(0,0) scale(.4)}
      25%{opacity:1} 100%{opacity:0;transform:translate(var(--dx),var(--dy)) scale(1) rotate(150deg)} }
    .sa-celeb { position:fixed; inset:0; z-index:1200; display:grid; place-items:center;
      pointer-events:none; animation: saCelebIn 1.5s ease both; }
    .sa-celeb .c-core { position:relative; text-align:center; font-family:Georgia,serif;
      color:#EFE4C8; font-size:21px; padding:18px 30px; border-radius:18px;
      background:rgba(28,21,10,0.88); border:1px solid rgba(210,168,65,0.5);
      box-shadow:inset 0 0 22px rgba(255,248,230,0.08), inset 0 1px 0 rgba(255,255,255,0.12), 0 12px 40px rgba(0,0,0,0.5); }
    /* v75 (Доп. 388): конфетти вместо звёздочек — кружок, полоска и квадратик трёх оттенков золота */
    .sa-celeb .c-spark { position:absolute; left:50%; top:50%; width:7px; height:7px; margin:-3.5px 0 0 -3.5px;
      border-radius:50%; background:#D2A85A; animation: saCelebSpark 1.3s ease-out both; }
    .sa-celeb .c-spark.k1 { width:4px; height:11px; margin:-5.5px 0 0 -2px; border-radius:2px; background:#E8C56A; }
    .sa-celeb .c-spark.k2 { border-radius:1.5px; background:#B8862A; }
    /* Мерцающий скелетон стеклянных карточек на время ленивой подгрузки */
    @keyframes saShimmer { from { background-position:-200% 0; } to { background-position:200% 0; } }
    .sa-skel { background: linear-gradient(100deg, rgba(200,169,110,0.07) 40%, rgba(230,200,140,0.16) 50%, rgba(200,169,110,0.07) 60%); background-size:200% 100%; animation: saShimmer 1.4s linear infinite; }
    /* v163: фото проявляется (ui/lesson-photo.jsx, CoverPhoto; там же — почему анимация, а не transition) */
    @keyframes saPhotoWait { from { opacity:0; } to { opacity:1; } }
    @keyframes saPhotoIn { from { opacity:0; } }
    .sa-photo-in { animation: saPhotoIn .45s ease-out backwards; }
    .sa-photo-wait { opacity:0; background: linear-gradient(100deg, rgba(200,169,110,0.03) 36%, rgba(230,200,140,0.085) 50%, rgba(200,169,110,0.03) 64%); background-size:200% 100%;
      animation: saShimmer 2.6s linear infinite, saPhotoWait .6s ease .5s forwards; }
    @media (prefers-reduced-motion: reduce) { .sa-photo-in { animation:none; } .sa-photo-wait { animation:none; opacity:1; } }
    @keyframes saPulse { 0%,100% { opacity:.35; } 50% { opacity:.85; } }
    .sa-pulse { animation: saPulse 1.15s ease-in-out infinite; }
    /* v215 (Доп. 541): колокольчик вызова «ждём ответа» на схеме зала покачивается; ответили — замирает */
    @keyframes saBellRing { 0%, 55%, 100% { transform: rotate(0deg); } 8% { transform: rotate(16deg); } 18% { transform: rotate(-14deg); } 28% { transform: rotate(10deg); } 38% { transform: rotate(-6deg); } 46% { transform: rotate(3deg); } }
    .sa-bell-ring { animation: saBellRing 1.8s ease-in-out infinite; transform-origin: 50% 12%; }
    @media (prefers-reduced-motion: reduce) { .sa-bell-ring { animation: none; } }
    /* Онбординг: появление подложки, «выпрыгивание» иконки, всплытие подсказки */
    @keyframes saFadeIn { from { opacity:0; } to { opacity:1; } }
    .sa-fadein { animation: saFadeIn .3s ease both; }
    @keyframes saPop { from { opacity:0; transform:scale(0.7); } 60% { transform:scale(1.06); } to { opacity:1; transform:scale(1); } }
    .sa-pop { animation: saPop .45s cubic-bezier(.16,1,.3,1) backwards; }
    @keyframes saHintIn {
      from { opacity:0; transform:translateY(7px) scale(.99); }
      to   { opacity:1; transform:none; }
    }
    .sa-hintin { animation: saHintIn .34s cubic-bezier(.22,1,.36,1) both; }
    /* Подсказку легко пропустить: она приходит один раз и должна сработать.
       Мягкое золотое дыхание первые три цикла — глаз ловит движение боковым
       зрением, но это не мигание и не раздражает. Дальше пузырь замирает. */
    @keyframes saHintGlow {
      0%,100% { box-shadow: 0 0 0 0 rgba(212,168,90,0), inset 0 0 24px rgba(255,248,230,.08), inset 0 1px 0 rgba(255,255,255,.12); }
      50%     { box-shadow: 0 0 0 7px rgba(212,168,90,.14), inset 0 0 26px rgba(255,240,205,.16), inset 0 1px 0 rgba(255,255,255,.2); }
    }
    .sa-hintglow { animation: saHintGlow 2.8s cubic-bezier(.4,0,.2,1) 3; }
    /* v63 (Доп. 376): свой кружок в ряду треков «дышит» золотом, пока стоит ярлычок «Твоя роль. Тапни» */
    @keyframes saOrbNudge { 0%,100% { box-shadow: 0 0 0 1.5px rgba(200,169,110,.95), 0 0 0 0 rgba(212,168,90,0), 0 0 16px rgba(200,169,110,.33); }
      50% { box-shadow: 0 0 0 1.5px rgba(200,169,110,1), 0 0 0 8px rgba(212,168,90,.16), 0 0 26px rgba(200,169,110,.55); } }
    .sa-orb-nudge { animation: saOrbNudge 2s ease-in-out infinite !important; }
    @media (prefers-reduced-motion: reduce) { .sa-orb-nudge { animation: none !important; } }
    /* v64 (Доп. 377): содержимое панели трека проявляется (без растяжения), при смене трека — заново */
    @keyframes saPanelIn { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }
    .sa-panel-in { animation: saPanelIn .24s cubic-bezier(.2,.8,.2,1) .03s both; }
    @keyframes saPanelOut { from { opacity: 1; } to { opacity: 0; transform: translateY(-3px); } }
    .sa-panel-out { animation: saPanelOut .12s ease-out both; }
    @media (prefers-reduced-motion: reduce) { .sa-panel-in, .sa-panel-out { animation: none; } }
    @media (prefers-reduced-motion: reduce) { .sa-pagein, .sa-skel, .sa-pulse, .sa-fadein, .sa-pop, .sa-hintin, .sa-hintglow { animation:none; } }
    /* v31: кнопка ИИ-ассистента уезжает за край, пока листаешь вниз */
    .sa-fab { transition: transform .3s cubic-bezier(.3,1,.4,1), opacity .22s ease; }
    .sa-fab.hid { transform: translateX(84px); opacity: 0; pointer-events: none; }
    /* v62: «ушко» кнопки AI над рядом треков — с v64 (Доп. 377) кнопка в нижнем меню, ушко не нужно */
    @media (prefers-reduced-motion: reduce) { .sa-fab { transition: opacity .15s linear; } .sa-fab.hid { transform: none; } }

    /* ══ График смен ══════════════════════════════════════════════
       Фактура «морозного льда»: тёплый полупрозрачный фон, светлая
       кромка сверху, мягкое внутреннее свечение, никакого блюра. */
    /* touch-action у родителя перекрывает дочерний: если обёртке поставить
       pan-y, горизонтальный жест внутри уже не вернуть. Поэтому обёртка
       ничего не ограничивает, а от случайного закрытия окна защищает
       overscroll-behavior. */
    .sa-schedwrap{overscroll-behavior:contain}
    /* Глобально в приложении стоит * { touch-action: pan-y !important },
       поэтому горизонтальный жест включается только классом sa-hscroll —
       он объявлен выше и бьёт по важности. */
    .sa-schedgrid{max-height:64vh;overflow-x:auto;overflow-y:auto;-webkit-overflow-scrolling:touch;
      border-radius:12px;overscroll-behavior-x:contain}
    /* Цвета текста в таблице: без них ячейки наследуют чёрный по умолчанию */
    .sa-schedgrid td,.sa-schedgrid th{color:#E8DEC8}
    html.sa-light .sa-schedgrid td,html.sa-light .sa-schedgrid th{color:#2A1F0E}
    /* Колонки не должны сжиматься, иначе таблица влезает в экран
       и прокручивать становится нечего. */
    .sa-schedgrid table{width:max-content;min-width:100%}
    .sa-schedgrid td,.sa-schedgrid th{min-width:26px}
    .sa-schedgrid td.sa-schednm,.sa-schedgrid th.sa-schednm{min-width:92px;max-width:92px}
    .sa-schedgrid table{border-collapse:separate;border-spacing:0}
    /* липкая шапка с числами */
    .sa-schedgrid tr:first-child th{position:sticky;top:0;z-index:4;
      background:linear-gradient(180deg,rgba(226,186,116,0.12),rgba(25,19,9,0.985) 62%),#191309;
      border-top:1px solid rgba(210,168,65,0.34);
      box-shadow:inset 0 0 18px rgba(255,248,230,0.05),inset 0 1px 0 rgba(255,255,255,0.10),
                 0 2px 8px rgba(0,0,0,0.45)}
    .sa-schedgrid tr:first-child th.sa-schednm{z-index:5}
    /* v49: неделя — во всю высоту. Своей прокрутки у таблицы нет (семь дней влезают в ширину), страница листается
       одна, а строка с числами прилипает к верху экрана. На самых узких экранах колонка имён чуть уже, чтобы неделя
       не вылезала за карточку. Месяц — по-прежнему коробкой с прокруткой вбок. */
    .sa-schedgrid.sa-wk{max-height:none;overflow:visible}
    /* ширины колонок — по шапке (имя 92, дни по 26), остаток делится между колонками: длинное имя уходит в многоточие,
       а не раздвигает неделю за край карточки */
    .sa-schedgrid.sa-wk table{table-layout:fixed;width:100%;min-width:0}
    /* v69: шапка таблицы липнет внутри слоя графика, а слой в полноэкранном Telegram уже начинается под его кнопками */
    .sa-schedgrid.sa-wk tr:first-child th{top:env(safe-area-inset-top,0px)}
    .sa-schedgrid.sa-wk tr:first-child th:first-child{border-top-left-radius:12px}
    .sa-schedgrid.sa-wk tr:first-child th:last-child{border-top-right-radius:12px}
    @media (max-width:335px){
      .sa-schedgrid.sa-wk td.sa-schednm,.sa-schedgrid.sa-wk th.sa-schednm{width:75px!important;min-width:0!important;max-width:none!important}
      .sa-schedgrid.sa-wk td.sa-schednm:not(.sa-schedgrp){font-size:11.5px!important}
      .sa-schedgrid.sa-wk td,.sa-schedgrid.sa-wk th{min-width:0!important}
    }
    /* липкая колонка имён: плотная, иначе строки просвечивают */
    .sa-schednm{position:sticky;left:0;z-index:3;text-align:left;
      background:linear-gradient(100deg,rgba(226,186,116,0.10),rgba(25,19,9,0.985) 58%),#191309;
      border-right:1px solid rgba(200,169,110,0.22);
      box-shadow:inset 1px 0 0 rgba(255,255,255,0.07),inset 0 1px 0 rgba(255,255,255,0.07),
                 inset 0 0 16px rgba(255,248,230,0.04)}
    .sa-schedgrp{background:rgba(226,186,116,0.11);
      border-top:1px solid rgba(210,168,65,0.42);border-bottom:1px solid rgba(200,169,110,0.22);
      box-shadow:inset 0 0 16px rgba(255,248,230,0.06),inset 0 1px 0 rgba(255,255,255,0.09)}
    .sa-schednm.sa-schedgrp{
      background:linear-gradient(100deg,rgba(226,186,116,0.20),rgba(34,26,13,0.99) 58%),#221a0d;
      box-shadow:inset 0 1px 0 rgba(255,255,255,0.12),inset 0 0 16px rgba(255,248,230,0.07)}
    .sa-schedcell{border-bottom:1px solid rgba(255,255,255,0.05)}
    .sa-schedwe{background:rgba(200,169,110,0.045)}
    .sa-schedzeb td:not(.sa-schednm){background:rgba(255,255,255,0.014)}
    .sa-schedzeb td.sa-schedwe{background:rgba(200,169,110,0.06)}
    .sa-schedrow{background:rgba(226,186,116,0.07);border:1px solid rgba(145,108,40,0.28);
      border-top:1px solid rgba(210,168,65,0.32);
      box-shadow:inset 0 0 14px rgba(255,248,230,0.05),inset 0 1px 0 rgba(255,255,255,0.10)}
    .sa-schedrow.off{background:rgba(255,255,255,0.02);border-color:rgba(255,255,255,0.07)}
    .sa-schednote{padding:10px 12px;border-radius:12px;font-size:13px;line-height:1.5}
    .sa-schednote.ok{background:rgba(93,187,138,0.10);border:1px solid rgba(93,187,138,0.38);
      border-top-color:rgba(140,215,175,0.5);color:#BFE6D0;
      box-shadow:inset 0 0 14px rgba(93,187,138,0.09),inset 0 1px 0 rgba(255,255,255,0.10)}
    .sa-schednote.bad{background:rgba(224,120,120,0.09);border:1px solid rgba(224,120,120,0.38);
      border-top-color:rgba(240,160,160,0.5);color:#F0C9C9;
      box-shadow:inset 0 0 14px rgba(224,120,120,0.08),inset 0 1px 0 rgba(255,255,255,0.09)}
    .sa-schedbar{flex:1;height:3px;border-radius:2px;background:rgba(0,0,0,0.4);overflow:hidden}

    /* Черновик собирается волной: клетки въезжают по строкам и дням.
       Только transform и opacity — раскладку не трогаем, иначе на слабом
       телефоне 500 клеток положат прокрутку. */
    @keyframes saChipIn{
      from{opacity:0;transform:scale(.55) translateY(-4px)}
      70%{opacity:1;transform:scale(1.06)}
      to{opacity:1;transform:scale(1)}
    }
    .sa-schedchip{animation:saChipIn .34s cubic-bezier(.25,.9,.35,1) both}
    @keyframes saWeekIn{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}
    .sa-weekin{animation:saWeekIn .26s ease both}
    @media (prefers-reduced-motion: reduce){ .sa-schedchip,.sa-weekin{animation:none} }

    /* Поля ввода в графике: цвет текста и подсказки задаём явно —
       iOS иначе подставляет системный, почти чёрный на тёмной теме. */
    .sa-schedwrap input,.sa-schedwrap select{-webkit-appearance:none;appearance:none}
    .sa-schedwrap input::placeholder{color:rgba(240,232,216,.38)}
    html.sa-light .sa-schedwrap input::placeholder{color:rgba(42,31,14,.42)}
    .sa-schedwrap select{color:#F0E8D8;-webkit-text-fill-color:#F0E8D8}
    html.sa-light .sa-schedwrap select{color:#2A1F0E;-webkit-text-fill-color:#2A1F0E}
    .sa-schedwrap input:focus,.sa-schedwrap select:focus{outline:none;
      border-color:rgba(200,169,110,.75);box-shadow:0 0 0 2px rgba(200,169,110,.18)}

    /* редактор настроек графика */
    .sa-schedsec{background:rgba(255,250,238,0.03);border:1px solid rgba(145,108,40,0.26);
      border-top:1px solid rgba(210,168,65,0.3);
      box-shadow:inset 0 0 14px rgba(255,248,230,0.05),inset 0 1px 0 rgba(255,255,255,0.10)}
    .sa-schedno{flex:0 0 22px;height:22px;border-radius:50%;display:grid;place-items:center;
      font-family:ui-monospace,Menlo,monospace;font-size:10.5px;color:#C8A96E;
      border:1.5px solid rgba(200,169,110,0.7);border-top-color:rgba(226,186,116,0.95);
      background:linear-gradient(160deg,rgba(226,186,116,0.18),rgba(20,17,10,0.96) 62%);
      box-shadow:inset 0 0 10px rgba(255,248,230,0.08),inset 0 1px 0 rgba(255,255,255,0.16),
                 0 2px 5px rgba(0,0,0,0.4)}
    .sa-schedemp{background:rgba(255,250,238,0.035);border:1px solid rgba(145,108,40,0.24);
      border-top:1px solid rgba(210,168,65,0.28);
      box-shadow:inset 0 0 14px rgba(255,248,230,0.05),inset 0 1px 0 rgba(255,255,255,0.10)}

    /* ── светлая тема: то же стекло, только свечение белое ── */
    html.sa-light .sa-schedgrid tr:first-child th{
      background:linear-gradient(180deg,rgba(255,250,235,0.98),rgba(240,232,212,0.99));
      border-top-color:rgba(255,240,200,0.8);
      box-shadow:inset 0 0 18px rgba(255,255,255,0.55),inset 0 1px 0 rgba(255,255,255,0.9),
                 0 2px 8px rgba(120,90,30,0.12)}
    html.sa-light .sa-schednm{
      background:linear-gradient(100deg,rgba(255,250,235,0.98),rgba(242,234,214,0.99));
      border-right-color:rgba(175,140,65,0.3);
      box-shadow:inset 0 0 16px rgba(255,255,255,0.6),inset 1px 0 0 rgba(255,255,255,0.8),
                 inset 0 1px 0 rgba(255,255,255,0.85)}
    html.sa-light .sa-schedgrp{background:rgba(250,242,222,0.85);
      border-top-color:rgba(255,240,200,0.8);
      box-shadow:inset 0 0 16px rgba(255,255,255,0.6),inset 0 1px 0 rgba(255,255,255,0.85)}
    html.sa-light .sa-schednm.sa-schedgrp{
      background:linear-gradient(100deg,rgba(244,236,214,0.99),rgba(234,224,198,0.99));
      box-shadow:inset 0 0 16px rgba(255,255,255,0.6),inset 0 1px 0 rgba(255,255,255,0.85)}
    html.sa-light .sa-schedcell{border-bottom-color:rgba(120,90,30,0.10)}
    html.sa-light .sa-schedwe{background:rgba(200,169,110,0.10)}
    html.sa-light .sa-schedzeb td:not(.sa-schednm){background:rgba(120,90,30,0.035)}
    html.sa-light .sa-schedzeb td.sa-schedwe{background:rgba(200,169,110,0.14)}
    html.sa-light .sa-schedrow{background:rgba(250,242,222,0.72);border-color:rgba(175,140,65,0.26);
      border-top-color:rgba(255,240,200,0.8);
      box-shadow:inset 0 0 18px rgba(255,255,255,0.6),inset 0 1px 0 rgba(255,255,255,0.9)}
    html.sa-light .sa-schedrow.off{background:rgba(255,252,244,0.5);border-color:rgba(175,140,65,0.16)}
    html.sa-light .sa-schednote.ok{background:rgba(42,107,69,0.12);border-color:rgba(42,107,69,0.4);
      border-top-color:rgba(90,170,120,0.5);color:#1E4A30;
      box-shadow:inset 0 0 14px rgba(255,255,255,0.4),inset 0 1px 0 rgba(255,255,255,0.7)}
    html.sa-light .sa-schednote.bad{background:rgba(139,48,32,0.10);border-color:rgba(139,48,32,0.38);
      border-top-color:rgba(190,110,90,0.45);color:#6B2418;
      box-shadow:inset 0 0 14px rgba(255,255,255,0.4),inset 0 1px 0 rgba(255,255,255,0.65)}
    html.sa-light .sa-schedbar{background:rgba(120,90,30,0.16)}
    html.sa-light .sa-schedsec,html.sa-light .sa-schedemp{background:rgba(250,242,222,0.72);
      border-color:rgba(175,140,65,0.26);border-top-color:rgba(255,240,200,0.8);
      box-shadow:inset 0 0 18px rgba(255,255,255,0.6),inset 0 1px 0 rgba(255,255,255,0.9)}
    /* v230 (Доп. 556): значок в кружке («Хватит ли людей», «Отработано по людям») в «Для чтения» — цветом цифр, не бледным золотом */
    html.sa-light .sa-schedno svg{stroke:#7A5D2A}
    html.sa-light .sa-schedno{color:#7A5D2A;border-color:rgba(139,106,48,0.7);
      border-top-color:rgba(255,240,200,0.95);
      background:linear-gradient(160deg,rgba(255,252,244,0.95),rgba(238,228,204,0.98));
      box-shadow:inset 0 0 10px rgba(255,255,255,0.7),inset 0 1px 0 rgba(255,255,255,0.9),
                 0 2px 5px rgba(120,90,30,0.18)}

    /* ══ «Сборка» — фирменный формат практики роли «Бар» (ui/build.jsx) ══ */
    .sa-bld-term{display:inline-block;margin-top:10px;padding:4px 10px;border-radius:999px;
      font-family:Georgia,serif;font-size:11px;color:#D4A85A;background:rgba(200,169,110,0.12);
      border:1px solid rgba(200,169,110,0.34);cursor:pointer;transition:background .4s ease,border-color .4s ease,opacity .4s ease,color .4s ease}
    .sa-bld-term:active{transform:scale(.96);transition-delay:70ms}
    .sa-bld-term.flat{cursor:default;opacity:.85}
    .sa-bld-term.open{background:rgba(200,169,110,0.20);border-color:rgba(200,169,110,0.5)}
    .sa-bld-article{margin-top:8px;padding:9px 11px;border-radius:10px;font-size:12.5px;line-height:1.5;
      background:rgba(255,250,238,0.05);border:1px solid rgba(145,108,40,0.28);
      border-top:1px solid rgba(210,168,65,0.32);box-shadow:inset 0 0 14px rgba(255,248,230,0.05);
      animation:saStepIn .28s cubic-bezier(0.25,0.8,0.25,1) both}
    .sa-bld-article b{display:block;color:#D4A85A;font-weight:normal;margin-bottom:3px}
    .sa-bld-article span{color:#C8BFAE}
    html.sa-light .sa-bld-article{background:rgba(252,246,232,0.7);border-color:rgba(175,140,65,0.24);
      border-top-color:rgba(255,244,214,0.7)}
    html.sa-light .sa-bld-article b{color:#7A5D2A}
    html.sa-light .sa-bld-article span{color:#4A3D28}

    .sa-bld-opt{width:100%;text-align:left;display:flex;align-items:center;gap:11px;
      cursor:pointer;font-family:Georgia,serif;
      transition:border-color .2s,box-shadow .2s,opacity .2s,transform .12s}
    .sa-bld-opt:active{transform:scale(.985);transition-delay:70ms}
    .sa-bld-opt[disabled]{cursor:default}
    .sa-bld-optk{flex:0 0 24px;height:24px;border-radius:7px;display:grid;place-items:center;
      font-family:ui-monospace,Menlo,monospace;font-size:11px;color:#B09060;
      border:1px solid rgba(200,169,110,0.35);transition:background .4s ease,border-color .4s ease,opacity .4s ease,color .4s ease}
    .sa-bld-fb{margin-top:12px}
    /* Общая сцена: все носители стоят на одной линии стойки */
    .sa-bld-counter{position:relative;display:flex;gap:14px;align-items:flex-end;margin:12px 0 14px;padding-bottom:11px;
      contain:layout paint}
    .sa-bld-counter::after{content:"";position:absolute;left:-4px;right:-4px;bottom:0;height:3px;border-radius:2px;
      background:linear-gradient(90deg,rgba(200,169,110,0.06),rgba(200,169,110,0.44),rgba(200,169,110,0.06));
      box-shadow:0 3px 10px rgba(0,0,0,0.42)}
    .sa-bld-shadow{position:absolute;left:50%;bottom:-3px;width:74px;height:9px;margin-left:-37px;
      border-radius:50%;background:radial-gradient(ellipse at center,rgba(0,0,0,0.5),transparent 72%);
      z-index:0;pointer-events:none}
    /* Прогресс-нить: движение к финалу видно, а не только «3 / 6» */
    .sa-bld-thread{height:2.5px;border-radius:2px;margin-top:9px;overflow:hidden;background:rgba(0,0,0,0.35)}
    .sa-bld-thread i{display:block;width:100%;height:100%;border-radius:2px;transform-origin:left;
      background:linear-gradient(90deg,#D4A85A,#C8A96E);box-shadow:0 0 6px rgba(200,169,110,0.55);
      transition:transform 0.5s cubic-bezier(0.25,0.8,0.25,1)}
    /* Смена шага: вопрос и варианты мягко въезжают */
    @keyframes saStepIn{from{opacity:0;transform:translateY(9px)}to{opacity:1;transform:none}}
    .sa-bld-stepin{animation:saStepIn 0.34s cubic-bezier(0.25,0.8,0.25,1) both}
    @media (prefers-reduced-motion: reduce){ .sa-bld-stepin{animation:none} }
    /* Отклик на верный шаг: короткий импульс у правильного варианта */
    @keyframes saOptPop{0%{transform:scale(1)}38%{transform:scale(1.025)}100%{transform:scale(1)}}
    .sa-bld-opt.pop{animation:saOptPop .38s cubic-bezier(.3,1.4,.5,1)}
    /* Джус: реакция самого предмета на ответ. Ошибка ощущается физически —
       носитель вздрагивает, как дёрнувшаяся рука, с краткой красной вспышкой.
       Верный ответ — лёгкий кивок-подскок: глаз сам переводится на предмет. */
    @keyframes saJolt{0%{transform:translateX(0)}
      16%{transform:translateX(-7px) rotate(-.6deg);box-shadow:0 0 0 1px rgba(224,112,112,.34),0 0 18px rgba(224,112,112,.22)}
      34%{transform:translateX(6px) rotate(.5deg)}
      52%{transform:translateX(-4px);box-shadow:0 0 0 1px rgba(224,112,112,.18),0 0 10px rgba(224,112,112,.10)}
      70%{transform:translateX(3px)}100%{transform:translateX(0);box-shadow:none}}
    .sa-bld-counter.jolt{animation:saJolt .5s cubic-bezier(.35,.1,.25,1)}
    @keyframes saNudge{0%{transform:scale(1)}42%{transform:scale(1.028)}100%{transform:scale(1)}}
    .sa-bld-counter.nudge{animation:saNudge .42s cubic-bezier(.3,1.4,.5,1);transform-origin:center bottom}
    @media (prefers-reduced-motion: reduce){ .sa-bld-counter.jolt,.sa-bld-counter.nudge{animation:none} }
    /* Приглашение: до первого решения пустой носитель тихо «дышит» —
       предмет ждёт руки, а не просто стоит декорацией. После первого
       ответа класс уходит и предмет живёт уже от решений человека. */
    @keyframes saIdleBreath{0%,100%{transform:scale(1)}50%{transform:scale(1.016) translateY(-1.5px)}}
    .sa-bld-counter.await .sa-bld-vessel,.sa-bld-counter.await .sa-bld-station,
    .sa-bld-counter.await .sa-bld-icecol,.sa-bld-counter.await .sa-bld-clean,
    .sa-bld-counter.await .sa-bld-guest,.sa-bld-counter.await .sa-bld-pass,
    .sa-bld-counter.await .sa-bld-shelf{animation:saIdleBreath 2.8s ease-in-out infinite;transform-origin:center bottom}
    @media (prefers-reduced-motion: reduce){ .sa-bld-counter.await .sa-bld-vessel,.sa-bld-counter.await .sa-bld-station,.sa-bld-counter.await .sa-bld-icecol,.sa-bld-counter.await .sa-bld-clean,.sa-bld-counter.await .sa-bld-guest,.sa-bld-counter.await .sa-bld-pass,.sa-bld-counter.await .sa-bld-shelf{animation:none} }
    /* Финальный кадр: носитель крупнее и по центру. Появляется как подача —
       подъезжает снизу с лёгким довесом, по бокалу проходит блик (см. JSX). */
    @keyframes saHeroServe{0%{transform:translateY(16px) scale(1.05);opacity:0}100%{transform:translateY(0) scale(1.14);opacity:1}}
    .sa-bld-hero{transform:scale(1.14);transform-origin:center top;padding:6px 0 12px;
      animation:saHeroServe .55s cubic-bezier(.3,1.2,.4,1) both}
    @media (prefers-reduced-motion: reduce){ .sa-bld-hero{animation:none} }
    /* Печать на итоге — та же метафора, что в книге отзывов */
    @keyframes saSealIn{0%{transform:scale(.6) rotate(-16deg);opacity:0}
      62%{transform:scale(1.07) rotate(3deg);opacity:1}100%{transform:scale(1) rotate(-4deg)}}
    .sa-bld-seal{position:relative;width:104px;height:104px;margin:0 auto;border-radius:50%;
      display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;
      transform:rotate(-4deg);animation:saSealIn .7s cubic-bezier(.3,1.3,.5,1) both;
      box-shadow:inset 0 2px 6px rgba(255,255,255,0.28),inset 0 -4px 10px rgba(0,0,0,0.30),0 6px 16px rgba(0,0,0,0.42)}
    .sa-bld-seal::before{content:"";position:absolute;inset:0;border-radius:50%;
      border:2px dashed rgba(255,255,255,0.22);transform:scale(.86)}
    .sa-bld-sealtop{font-family:Georgia,serif;font-size:26px;line-height:1;position:relative;z-index:2}
    .sa-bld-sealtext{font-family:ui-monospace,Menlo,monospace;font-size:7.5px;letter-spacing:1.6px;
      text-transform:uppercase;position:relative;z-index:2;opacity:.92}
    .sa-bld-seal.ok{background:radial-gradient(circle at 34% 28%,#3E8E63,#215A3C);color:#EAF6EE}
    .sa-bld-seal.warn{background:radial-gradient(circle at 34% 28%,#C8A050,#7A5D2A);color:#FFF7E4}
    .sa-bld-seal.bad{background:radial-gradient(circle at 34% 28%,#A8402F,#6E1F16);color:#FBE7E2}
    @media (prefers-reduced-motion: reduce){ .sa-bld-seal{animation:none} }
    @media (prefers-reduced-motion: reduce){ .sa-bld-opt.pop{animation:none} }
    /* носитель: сосуд */
    .sa-bld-vessel{position:relative;margin:0 auto;overflow:hidden;
      border:2px solid rgba(210,190,160,0.42);border-top:0;
      background:linear-gradient(100deg,rgba(255,255,255,0.055) 0%,rgba(255,255,255,0.012) 42%,rgba(255,255,255,0.05) 100%);
      transition:width .45s cubic-bezier(.3,1,.4,1),height .45s cubic-bezier(.3,1,.4,1),border-radius .45s}
    .sa-bld-vessel.high{width:62px;height:152px;border-radius:4px 4px 9px 9px}
    .sa-bld-vessel.rocks{width:84px;height:96px;border-radius:3px 3px 6px 6px;border-width:3px;
      box-shadow:inset 0 -14px 18px rgba(255,255,255,0.07)}
    /* Винный бокал: чаша + ножка + основание. Чаша шире книзу и сужается кверху. */
    .sa-bld-vessel.wine{width:80px;height:86px;border-radius:5px 5px 38px 38px;border-width:2px;
      box-shadow:inset 0 -10px 16px rgba(255,255,255,0.06)}
    .sa-bld-vessel.coupe{width:92px;height:54px;border-radius:3px 3px 46px 46px;border-width:2px;
      box-shadow:inset 0 -8px 14px rgba(255,255,255,0.07)}
    .sa-bld-stem{width:6px;height:40px;margin:0 auto;flex-shrink:0;
      background:linear-gradient(90deg,rgba(180,160,130,0.22),rgba(255,255,255,0.34),rgba(180,160,130,0.22))}
    .sa-bld-foot{width:54px;height:7px;margin:0 auto;flex-shrink:0;border-radius:50%;
      background:linear-gradient(180deg,rgba(255,255,255,0.28),rgba(200,182,150,0.14));
      box-shadow:0 3px 7px rgba(0,0,0,0.38)}
    /* Пивной: чуть уже книзу, высокий */
    .sa-bld-vessel.pint{width:74px;height:156px;border-radius:5px 5px 12px 12px;
      box-shadow:inset 0 -18px 22px rgba(255,255,255,0.05)}
    /* Пена: нарастает и оседает, поверх жидкости */
    .sa-bld-foam{position:absolute;left:0;right:0;z-index:3;border-radius:7px 7px 3px 3px;
      background:linear-gradient(180deg,rgba(255,253,246,0.96),rgba(242,231,206,0.82));
      box-shadow:inset 0 -4px 7px rgba(190,168,124,0.35),0 -1px 3px rgba(255,255,255,0.4);
      transform-origin:bottom;
      transition:transform 0.55s cubic-bezier(0.3,1,0.4,1),bottom 0.55s cubic-bezier(0.3,1,0.4,1)}
    .sa-bld-foam::after{content:"";position:absolute;inset:0;border-radius:inherit;opacity:0.75;
      background:radial-gradient(circle at 26% 36%,rgba(255,255,255,0.92) 1.6px,transparent 2.6px),
                 radial-gradient(circle at 72% 64%,rgba(255,255,255,0.8) 1.6px,transparent 2.6px)}
    @keyframes saFoamRise{from{transform:scaleY(0);opacity:0}}
    .sa-bld-foam.fresh{animation:saFoamRise 0.62s cubic-bezier(0.3,1,0.4,1)}
    /* Блик по стеклу — отклик на шаг про чистоту бокала */
    @keyframes saShine{0%{transform:translateX(-130%) skewX(-18deg);opacity:0}
      18%{opacity:0.85}82%{opacity:0.85}100%{transform:translateX(130%) skewX(-18deg);opacity:0}}
    .sa-bld-shine{position:absolute;top:0;bottom:0;left:0;width:46%;z-index:6;pointer-events:none;
      background:linear-gradient(90deg,transparent,rgba(255,255,255,0.55),transparent);
      animation:saShine 0.9s ease-out forwards}
    .sa-bld-vessel::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;
      box-shadow:inset 3px 0 7px rgba(255,255,255,0.13),inset -4px 0 8px rgba(0,0,0,0.34)}
    .sa-bld-vessel.spoiled{border-color:rgba(224,120,120,0.45)}
    .sa-bld-vessel.spoiled .sa-bld-layer{filter:saturate(.4) brightness(.85)}
    .sa-bld-rim{position:absolute;top:-2px;left:-2px;right:-2px;height:5px;border-radius:50%;z-index:4;
      background:linear-gradient(90deg,rgba(255,255,255,0.10),rgba(255,255,255,0.42),rgba(255,255,255,0.10))}
    .sa-bld-layers{position:absolute;inset:0;display:flex;flex-direction:column-reverse}
    .sa-bld-layer{width:100%;transform-origin:bottom}
    .sa-bld-layer.fresh{animation:saPourGrow .75s cubic-bezier(.25,.9,.35,1)}
    .sa-bld-surface{position:absolute;left:0;right:0;height:5px;border-radius:50%;z-index:3;
      background:rgba(255,255,255,0.30);transition:bottom .6s cubic-bezier(.3,1,.4,1)}
    .sa-bld-surface.fresh{animation:saSettle .85s cubic-bezier(.3,1.4,.5,1) .1s}
    .sa-bld-pour{position:absolute;top:0;left:50%;margin-left:-2px;width:4px;height:100%;z-index:3;
      transform-origin:top;border-radius:2px;
      background:linear-gradient(180deg,rgba(255,255,255,0.55),rgba(255,255,255,0.06));
      animation:saPourStream .75s ease-out forwards}
    .sa-bld-cube{position:absolute;border-radius:3px;background:rgba(238,248,255,0.26);z-index:2;
      border:1px solid rgba(255,255,255,0.30);box-shadow:inset 0 2px 3px rgba(255,255,255,0.3)}
    .sa-bld-cube.fresh{animation:saIceDrop .55s cubic-bezier(.35,1.1,.45,1) backwards}
    /* Конечное число повторов: на старом WebKit непрерывная анимация не даёт
       странице «уснуть» и жрёт кадры даже когда человек просто читает. */
    .sa-bld-bubble{position:absolute;border-radius:50%;background:rgba(255,255,255,0.55);z-index:3;
      animation:saBubble linear 7}
    .sa-bld-drop{position:absolute;border-radius:50%;background:rgba(255,255,255,0.16);z-index:5;
      animation:saDropSlide ease-in 3}
    .sa-bld-pulp{position:absolute;border-radius:50% 40% 50% 40%;z-index:2;
      background:linear-gradient(140deg,rgba(150,196,92,0.9),rgba(96,140,52,0.95));
      box-shadow:0 0 3px rgba(0,0,0,0.25)}
    .sa-bld-wedge{position:absolute;width:16px;height:11px;border-radius:0 0 16px 16px;z-index:2;
      background:linear-gradient(180deg,rgba(206,226,120,0.9),rgba(160,190,70,0.95));
      border-top:2px solid rgba(240,248,200,0.75)}
    .sa-bld-garnish{position:absolute;top:-10px;left:50%;font-size:28px;z-index:6;
      transform:translateX(-50%);text-shadow:0 3px 5px rgba(0,0,0,0.5);
      animation:saGarnishIn .6s cubic-bezier(.3,1.4,.5,1),saGarnishSway 4.5s ease-in-out .6s 4}
    /* Рост через scaleY: браузер не пересчитывает раскладку на каждом кадре. */
    @keyframes saPourGrow{from{transform:scaleY(0)}to{transform:scaleY(1)}}
    @keyframes saPourStream{0%{opacity:0;transform:scaleY(0)}12%{opacity:.85;transform:scaleY(1)}
      72%{opacity:.85}100%{opacity:0}}
    @keyframes saSettle{0%{transform:scaleY(2.4)}45%{transform:scaleY(.65)}72%{transform:scaleY(1.3)}100%{transform:scaleY(1)}}
    @keyframes saBubble{0%{transform:translateY(0) scale(.5);opacity:0}14%{opacity:.85}
      82%{opacity:.7}100%{transform:translateY(var(--rise)) scale(1.1);opacity:0}}
    @keyframes saIceDrop{0%{transform:translateY(-72px) rotate(0);opacity:0}55%{opacity:1}
      74%{transform:translateY(6px) rotate(var(--rot))}100%{transform:translateY(0) rotate(var(--rot));opacity:1}}
    @keyframes saGarnishIn{0%{transform:translate(-50%,-26px) rotate(-22deg);opacity:0}
      70%{transform:translate(-50%,3px) rotate(6deg);opacity:1}100%{transform:translate(-50%,0) rotate(0);opacity:1}}
    @keyframes saGarnishSway{0%,100%{transform:translate(-50%,0) rotate(-3deg)}50%{transform:translate(-50%,0) rotate(3deg)}}
    @keyframes saDropSlide{0%{transform:translateY(0);opacity:0}18%{opacity:.6}100%{transform:translateY(var(--slide));opacity:0}}

    /* носитель: путь льда — вертикальный маршрут кубика */
    .sa-bld-icecol{flex:0 0 118px;display:flex;flex-direction:column;gap:5px;padding:7px;
      border-radius:10px;background:rgba(226,186,116,0.09);
      border:1px solid rgba(145,108,40,0.34);border-top:1px solid rgba(210,168,65,0.42);
      box-shadow:inset 0 0 20px rgba(255,248,230,0.06),inset 0 1px 0 rgba(255,255,255,0.10);
      transition:background .4s ease,border-color .4s ease,opacity .4s ease,color .4s ease}
    .sa-bld-icecol.murky{border-color:rgba(224,120,120,0.35)}
    .sa-bld-icegen,.sa-bld-icetub,.sa-bld-iceglass{position:relative;overflow:hidden;
      border-radius:6px;background:rgba(255,250,238,0.03);border:1px dashed rgba(145,108,40,0.26);
      box-shadow:inset 0 0 12px rgba(255,248,230,0.04);transition:background .45s ease,border-color .45s ease,opacity .45s ease}
    .sa-bld-icegen{height:36px} .sa-bld-icetub{height:34px} .sa-bld-iceglass{height:44px;border-radius:4px 4px 9px 9px}
    .sa-bld-icegen.on,.sa-bld-icetub.on,.sa-bld-iceglass.on{border-style:solid;
      border-color:rgba(160,200,230,0.42);border-top-color:rgba(190,225,245,0.5);
      background:rgba(150,195,230,0.12);
      box-shadow:inset 0 0 14px rgba(200,235,255,0.10),inset 0 1px 0 rgba(255,255,255,0.14)}
    .sa-bld-icegen > span,.sa-bld-icetub > span,.sa-bld-iceglass > span{position:absolute;left:6px;top:4px;
      font-family:ui-monospace,Menlo,monospace;font-size:6.5px;letter-spacing:1.1px;color:#918879;z-index:2}
    .sa-bld-iceglass > span{top:auto;bottom:4px;left:0;right:0;text-align:center}
    .sa-bld-icearrow{height:16px;display:grid;place-items:center;color:#5C5244;font-size:11px;transition:color .4s ease}
    .sa-bld-icearrow.on{color:#C8A96E}
    @keyframes saCubeIn{0%{transform:translateY(-26px) scale(.6);opacity:0}100%{opacity:1}}
    .sa-bld-icecube{position:absolute;border-radius:2px;z-index:1;
      background:rgba(238,248,255,0.34);border:1px solid rgba(255,255,255,0.34);
      box-shadow:inset 0 2px 3px rgba(255,255,255,0.35);
      animation:saCubeIn .5s cubic-bezier(.35,1.1,.45,1) backwards;transition:background .4s ease,border-color .4s ease}
    .sa-bld-icecube.murky{background:rgba(190,195,190,0.26);border-color:rgba(200,200,190,0.22);box-shadow:none}

    /* носитель: уборка смены — станция пустеет, поверхность светлеет */
    .sa-bld-clean{flex:0 0 152px;padding:8px;border-radius:10px;position:relative;overflow:hidden;
      background:rgba(226,186,116,0.09);
      border:1px solid rgba(145,108,40,0.34);border-top:1px solid rgba(210,168,65,0.42);
      box-shadow:inset 0 0 20px rgba(255,248,230,0.06),inset 0 1px 0 rgba(255,255,255,0.10)}
    .sa-bld-clean::before{content:"";position:absolute;left:0;right:0;bottom:0;height:100%;
      transform:scaleY(var(--clean,0));transform-origin:bottom;
      background:linear-gradient(0deg,rgba(200,169,110,0.16),rgba(200,169,110,0));
      transition:transform .55s cubic-bezier(.3,1,.4,1);pointer-events:none}
    .sa-bld-cleanhead{display:flex;justify-content:space-between;gap:6px;position:relative;z-index:2;
      font-family:ui-monospace,Menlo,monospace;font-size:7px;letter-spacing:1.3px;color:#918879;margin-bottom:6px}
    .sa-bld-cslot{display:flex;align-items:center;gap:6px;padding:5px 7px;margin-bottom:4px;
      border-radius:7px;position:relative;z-index:2;
      background:rgba(255,250,238,0.035);border:1px solid rgba(145,108,40,0.22);
      border-top:1px solid rgba(210,168,65,0.26);box-shadow:inset 0 0 12px rgba(255,248,230,0.05);
      transition:opacity .45s ease,background .45s ease,border-color .45s ease}
    .sa-bld-cslot.cleared{opacity:.42;background:rgba(93,187,138,0.10);border-color:rgba(93,187,138,0.30);
      border-top-color:rgba(140,215,175,0.36);box-shadow:inset 0 0 12px rgba(93,187,138,0.10)}
    .sa-bld-cico{display:flex;flex-shrink:0}
    .sa-bld-clabel{flex:1;min-width:0;font-size:9px;color:#E8DEC8;line-height:1.2}
    .sa-bld-cslot.cleared .sa-bld-clabel{text-decoration:line-through}
    .sa-bld-cmark{font-size:9px;color:#5DBB8A}

    /* носитель: станция сверху */
    .sa-bld-station{flex:0 0 152px;padding:8px;border-radius:10px;background:rgba(226,186,116,0.09);
      border:1px solid rgba(145,108,40,0.34);border-top:1px solid rgba(210,168,65,0.42);
      box-shadow:inset 0 0 20px rgba(255,248,230,0.06),inset 0 1px 0 rgba(255,255,255,0.10),0 5px 16px rgba(0,0,0,0.30);
      transition:background .4s ease,border-color .4s ease,opacity .4s ease,color .4s ease}
    .sa-bld-station.clean{border-color:rgba(200,169,110,0.5);box-shadow:inset 0 0 20px rgba(214,170,80,0.08)}
    .sa-bld-station.spoiled{border-color:rgba(224,120,120,0.35)}
    .sa-bld-icebin{position:relative;height:26px;border-radius:7px;margin-bottom:6px;overflow:hidden;
      display:flex;align-items:center;padding:0 7px;font-size:8.5px;color:#918879;
      background:rgba(255,250,238,0.03);border:1px dashed rgba(145,108,40,0.26);
      box-shadow:inset 0 0 12px rgba(255,248,230,0.04);transition:background .4s ease,border-color .4s ease,opacity .4s ease,color .4s ease}
    .sa-bld-icebin.on{color:#CFE4EF;border-style:solid;border-color:rgba(160,200,230,0.38);
      border-top-color:rgba(190,225,245,0.48);background:rgba(150,195,230,0.13);
      box-shadow:inset 0 0 14px rgba(200,235,255,0.10),inset 0 1px 0 rgba(255,255,255,0.14)}
    .sa-bld-icebin i{position:absolute;width:7px;height:7px;border-radius:2px;background:rgba(235,248,255,0.5)}
    .sa-bld-zone{padding:5px 7px;border-radius:7px;margin-bottom:4px;
      background:rgba(255,250,238,0.035);border:1px solid rgba(145,108,40,0.22);
      border-top:1px solid rgba(210,168,65,0.26);
      box-shadow:inset 0 0 12px rgba(255,248,230,0.05);transition:background .4s ease,border-color .4s ease,opacity .4s ease}
    .sa-bld-zone.on{background:rgba(200,169,110,0.11);border-color:rgba(200,169,110,0.36)}
    .sa-bld-zname{font-family:ui-monospace,Menlo,monospace;font-size:7px;letter-spacing:1.1px;
      text-transform:uppercase;color:#918879;margin-bottom:3px}
    .sa-bld-zone.on .sa-bld-zname{color:#D4A85A}
    .sa-bld-zchip{font-size:8.5px;padding:2px 5px;border-radius:999px;color:#E8DEC8;
      background:rgba(200,169,110,0.17);border:1px solid rgba(200,169,110,0.3)}

    /* носитель: гость за стойкой */
    .sa-bld-guest{flex:0 0 132px;padding:9px 8px;border-radius:10px;text-align:center;
      background:rgba(226,186,116,0.09);border:1px solid rgba(145,108,40,0.34);
      border-top:1px solid rgba(210,168,65,0.42);
      box-shadow:inset 0 0 20px rgba(255,248,230,0.06),inset 0 1px 0 rgba(255,255,255,0.10)}
    .sa-bld-gfig{width:52px;height:52px;margin:0 auto;border-radius:50%;display:grid;place-items:center;
      border:1.5px solid;background:rgba(255,250,238,0.035);
      box-shadow:inset 0 0 16px rgba(255,248,230,0.06),inset 0 1px 0 rgba(255,255,255,0.10);
      transition:border-color .45s ease}
    .sa-bld-gmood{display:flex;gap:4px;justify-content:center;margin-top:9px}
    .sa-bld-gdot{width:7px;height:7px;border-radius:50%;border:1px solid;transition:background .4s ease,border-color .4s ease}
    .sa-bld-glabel{font-family:ui-monospace,Menlo,monospace;font-size:8px;letter-spacing:1.2px;
      text-transform:uppercase;margin-top:6px;transition:color .4s ease}
    .sa-bld-gbar{margin-top:9px;padding-top:8px;border-top:1px solid rgba(200,169,110,0.28);
      display:flex;gap:5px;justify-content:center;flex-wrap:wrap;min-height:26px;align-items:center}
    @keyframes saServeIn{from{opacity:0;transform:translateY(8px) scale(.8)}to{opacity:1;transform:none}}
    .sa-bld-gitem{display:flex;animation:saServeIn .42s cubic-bezier(.3,1.3,.5,1) both}
    .sa-bld-gempty{font-size:8.5px;color:#5C5244;font-style:italic}

    /* носитель: выдача в час пик */
    .sa-bld-pass{flex:0 0 142px;padding:8px;border-radius:10px;
      background:rgba(226,186,116,0.09);border:1px solid rgba(145,108,40,0.34);
      border-top:1px solid rgba(210,168,65,0.42);
      box-shadow:inset 0 0 20px rgba(255,248,230,0.06),inset 0 1px 0 rgba(255,255,255,0.10)}
    .sa-bld-passhead{display:flex;justify-content:space-between;gap:6px;
      font-family:ui-monospace,Menlo,monospace;font-size:7px;letter-spacing:1.3px;color:#918879;margin-bottom:8px}
    .sa-bld-rail{display:flex;gap:5px;justify-content:center;align-items:flex-end;min-height:34px}
    .sa-bld-slot{width:28px;height:32px;border-radius:6px;display:grid;place-items:center;
      background:rgba(255,250,238,0.03);border:1px dashed rgba(145,108,40,0.26);
      box-shadow:inset 0 0 12px rgba(255,248,230,0.04);color:#5C5244;font-size:11px;transition:background .4s ease,border-color .4s ease,opacity .4s ease}
    .sa-bld-slot.on{border-style:solid;border-color:rgba(200,169,110,0.45);
      border-top-color:rgba(226,186,116,0.55);background:rgba(200,169,110,0.13);
      box-shadow:inset 0 0 14px rgba(255,248,230,0.09),inset 0 1px 0 rgba(255,255,255,0.12);
      animation:saServeIn .42s cubic-bezier(.3,1.3,.5,1) both}
    .sa-bld-railline{height:3px;margin-top:5px;border-radius:2px;
      background:linear-gradient(90deg,rgba(200,169,110,0.10),rgba(200,169,110,0.42),rgba(200,169,110,0.10))}
    .sa-bld-passfoot{font-size:8px;color:#918879;text-align:center;margin-top:7px;font-style:italic}

    /* носитель: полка склада */
    .sa-bld-shelf{flex:0 0 146px;padding:8px;border-radius:10px;
      background:rgba(226,186,116,0.09);border:1px solid rgba(145,108,40,0.34);
      border-top:1px solid rgba(210,168,65,0.42);
      box-shadow:inset 0 0 20px rgba(255,248,230,0.06),inset 0 1px 0 rgba(255,255,255,0.10)}
    .sa-bld-shelfhead{display:flex;justify-content:space-between;gap:6px;
      font-family:ui-monospace,Menlo,monospace;font-size:7px;letter-spacing:1.3px;color:#918879;margin-bottom:7px}
    .sa-bld-bottles{display:flex;gap:4px;align-items:flex-end;justify-content:center;
      padding-bottom:6px;border-bottom:2px solid rgba(200,169,110,0.32)}
    .sa-bld-bottle{position:relative;width:17px;height:40px;border-radius:3px 3px 4px 4px;overflow:hidden;
      background:rgba(255,250,238,0.035);border:1px solid rgba(145,108,40,0.22);
      border-top:1px solid rgba(210,168,65,0.26);box-shadow:inset 0 0 12px rgba(255,248,230,0.05);transition:background .45s ease,border-color .45s ease,opacity .45s ease}
    .sa-bld-bottle.on{border-color:rgba(200,169,110,0.45);border-top-color:rgba(226,186,116,0.55)}
    .sa-bld-bottle i{position:absolute;left:0;right:0;bottom:0;display:block;height:100%;
      transform-origin:bottom;
      background:linear-gradient(180deg,rgba(200,169,110,0.55),rgba(150,110,45,0.72));
      transition:transform .55s cubic-bezier(.3,1,.4,1)}
    .sa-bld-bottle b{position:absolute;left:0;right:0;bottom:2px;text-align:center;z-index:2;
      font-family:ui-monospace,Menlo,monospace;font-size:6.5px;font-weight:normal;color:#F0E8D8}
    .sa-bld-crate{display:flex;align-items:center;gap:5px;margin-top:5px;padding:4px 6px;border-radius:6px;
      background:rgba(255,250,238,0.035);border:1px solid rgba(145,108,40,0.22);
      border-top:1px solid rgba(210,168,65,0.26);box-shadow:inset 0 0 12px rgba(255,248,230,0.05);transition:background .4s ease,border-color .4s ease,opacity .4s ease}
    .sa-bld-crate.on{background:rgba(200,169,110,0.11);border-color:rgba(200,169,110,0.34);
      border-top-color:rgba(226,186,116,0.44);box-shadow:inset 0 0 12px rgba(255,248,230,0.08)}
    .sa-bld-crate span{font-size:8px;color:#948872;line-height:1.2}
    .sa-bld-crate.on span{color:#E8DEC8}

    /* носитель: цепочка стадий */
    .sa-bld-fstage{flex:1;min-width:0;text-align:center;position:relative}
    .sa-bld-fring{width:38px;height:38px;margin:0 auto;border-radius:50%;display:grid;place-items:center;
      font-size:17px;background:rgba(226,186,116,0.09);border:1.5px solid rgba(145,108,40,0.34);
      border-top-color:rgba(210,168,65,0.46);
      box-shadow:inset 0 0 14px rgba(255,248,230,0.06),inset 0 1px 0 rgba(255,255,255,0.10);
      transition:background .4s ease,border-color .4s ease,opacity .4s ease,color .4s ease;position:relative;z-index:2;opacity:.55}
    .sa-bld-fnm{font-size:9px;color:#918879;margin-top:6px;line-height:1.2;
      font-family:ui-monospace,Menlo,monospace;letter-spacing:.3px}
    .sa-bld-fstage.on .sa-bld-fring{opacity:1;background:rgba(200,169,110,0.16);border-color:#C8A96E;
      box-shadow:0 0 14px rgba(200,169,110,0.28)}
    .sa-bld-fstage.on .sa-bld-fnm{color:#D4A85A}
    .sa-bld-fstage.on .sa-bld-fbar{background:linear-gradient(90deg,rgba(200,169,110,0.2),#C8A96E)}
    .sa-bld-fstage.bad .sa-bld-fring{opacity:1;background:rgba(224,120,120,0.15);border-color:#E07878}
    .sa-bld-fstage.bad .sa-bld-fnm{color:#E07878}
    .sa-bld-fstage.bad .sa-bld-fbar{background:linear-gradient(90deg,rgba(224,120,120,0.2),#E07878)}
    .sa-bld-fstage.now .sa-bld-fring{opacity:1;border-color:#C8A96E;border-style:dashed}
    .sa-bld-fstage.now .sa-bld-fnm{color:#C8A96E}
    @media (prefers-reduced-motion: reduce){
      .sa-bld-layer,.sa-bld-surface,.sa-bld-pour,.sa-bld-cube,.sa-bld-bubble,.sa-bld-drop,.sa-bld-garnish{animation:none}
      .sa-bld-bubble,.sa-bld-drop,.sa-bld-pour{opacity:0}
    }

    /* «Сборка» в светлой теме (режим чтения) */
    html.sa-light .sa-bld-term{color:#7A5D2A;background:rgba(139,106,48,0.10);border-color:rgba(139,106,48,0.35)}
    html.sa-light .sa-bld-vessel{border-color:rgba(107,78,26,0.55);
      background:linear-gradient(100deg,rgba(255,255,255,0.55) 0%,rgba(255,255,255,0.25) 42%,rgba(255,255,255,0.5) 100%)}
    html.sa-light .sa-bld-vessel::after{box-shadow:inset 3px 0 7px rgba(255,255,255,0.5),inset -4px 0 8px rgba(107,78,26,0.18)}
    html.sa-light .sa-bld-rim{background:linear-gradient(90deg,rgba(107,78,26,0.15),rgba(107,78,26,0.4),rgba(107,78,26,0.15))}
    html.sa-light .sa-bld-surface{background:rgba(255,255,255,0.75)}
    html.sa-light .sa-bld-cube{background:rgba(160,200,230,0.45);border-color:rgba(70,120,160,0.45)}
    html.sa-light .sa-bld-bubble{background:rgba(90,140,175,0.55)}
    html.sa-light .sa-bld-drop{background:rgba(70,120,160,0.28)}
    html.sa-light .sa-bld-stem{background:linear-gradient(90deg,rgba(150,120,60,0.22),rgba(255,255,255,0.6),rgba(150,120,60,0.22))}
    html.sa-light .sa-bld-foot{background:linear-gradient(180deg,rgba(255,255,255,0.7),rgba(180,150,90,0.18));
      box-shadow:0 3px 7px rgba(120,90,30,0.18)}
    html.sa-light .sa-bld-foam{background:linear-gradient(180deg,rgba(255,255,255,0.98),rgba(248,240,222,0.9));
      box-shadow:inset 0 -4px 7px rgba(180,155,105,0.28),0 -1px 3px rgba(255,255,255,0.7)}
    html.sa-light .sa-bld-shine{background:linear-gradient(90deg,transparent,rgba(255,255,255,0.8),transparent)}
    html.sa-light .sa-bld-icecol,html.sa-light .sa-bld-clean{background:rgba(250,242,222,0.60);
      border-color:rgba(175,140,65,0.20);border-top-color:rgba(255,240,200,0.66);
      box-shadow:inset 0 0 20px rgba(255,255,255,0.5),inset 0 1px 0 rgba(255,255,255,0.85)}
    html.sa-light .sa-bld-icegen,html.sa-light .sa-bld-icetub,html.sa-light .sa-bld-iceglass{
      background:rgba(255,255,255,0.5);border-color:rgba(107,78,26,0.22)}
    html.sa-light .sa-bld-icegen.on,html.sa-light .sa-bld-icetub.on,html.sa-light .sa-bld-iceglass.on{
      background:rgba(150,195,230,0.26);border-color:rgba(70,120,160,0.45)}
    html.sa-light .sa-bld-icecube{background:rgba(160,200,230,0.45);border-color:rgba(70,120,160,0.42)}
    html.sa-light .sa-bld-icecube.murky{background:rgba(170,170,160,0.35);border-color:rgba(140,140,130,0.3)}
    html.sa-light .sa-bld-cslot{background:rgba(255,255,255,0.55);border-color:rgba(175,140,65,0.22)}
    html.sa-light .sa-bld-cslot.cleared{background:rgba(42,107,69,0.10);border-color:rgba(42,107,69,0.3)}
    html.sa-light .sa-bld-clabel{color:#2E2412}
    html.sa-light .sa-bld-cmark{color:#2A6B45}
    html.sa-light .sa-bld-station{background:rgba(250,242,222,0.60);border-color:rgba(175,140,65,0.20);
      border-top-color:rgba(255,240,200,0.66);
      box-shadow:inset 0 0 20px rgba(255,255,255,0.5),inset 0 1px 0 rgba(255,255,255,0.85),0 3px 12px rgba(120,90,30,0.10)}
    html.sa-light .sa-bld-station.clean{border-color:rgba(139,106,48,0.55);box-shadow:inset 0 0 20px rgba(200,160,60,0.15)}
    html.sa-light .sa-bld-icebin{color:#6B5B40;background:rgba(255,255,255,0.45);border-color:rgba(107,78,26,0.3)}
    html.sa-light .sa-bld-icebin.on{color:#2E5A73;background:rgba(150,195,230,0.28);border-color:rgba(70,120,160,0.5)}
    html.sa-light .sa-bld-icebin i{background:rgba(120,170,205,0.6)}
    html.sa-light .sa-bld-zone{background:rgba(252,246,232,0.62);border-color:rgba(175,140,65,0.18);
      border-top-color:rgba(255,244,214,0.7);box-shadow:inset 0 0 12px rgba(255,255,255,0.45)}
    html.sa-light .sa-bld-zone.on{background:rgba(200,169,110,0.24);border-color:rgba(139,106,48,0.5)}
    html.sa-light .sa-bld-zname{color:#8A7A5C}
    html.sa-light .sa-bld-zone.on .sa-bld-zname{color:#7A5D2A}
    html.sa-light .sa-bld-zchip{color:#2E2412;background:rgba(200,169,110,0.3);border-color:rgba(139,106,48,0.45)}
    html.sa-light .sa-bld-counter::after{background:linear-gradient(90deg,rgba(139,106,48,0.08),rgba(139,106,48,0.40),rgba(139,106,48,0.08));
      box-shadow:0 3px 10px rgba(120,90,30,0.18)}
    html.sa-light .sa-bld-shadow{background:radial-gradient(ellipse at center,rgba(120,90,30,0.26),transparent 72%)}
    html.sa-light .sa-bld-thread{background:rgba(120,90,40,0.16)}
    html.sa-light .sa-bld-guest,html.sa-light .sa-bld-pass,html.sa-light .sa-bld-shelf{
      background:rgba(250,242,222,0.60);border-color:rgba(175,140,65,0.20);
      border-top-color:rgba(255,240,200,0.66);
      box-shadow:inset 0 0 20px rgba(255,255,255,0.5),inset 0 1px 0 rgba(255,255,255,0.85)}
    html.sa-light .sa-bld-gfig{background:rgba(255,255,255,0.5)}
    html.sa-light .sa-bld-gbar{border-top-color:rgba(175,140,65,0.3)}
    html.sa-light .sa-bld-slot{border-color:rgba(107,78,26,0.22);color:#8A7A5C}
    html.sa-light .sa-bld-slot.on{background:rgba(200,169,110,0.26);border-color:rgba(139,106,48,0.5)}
    html.sa-light .sa-bld-passfoot,html.sa-light .sa-bld-crate span{color:#6B5B40}
    html.sa-light .sa-bld-bottle{background:rgba(255,255,255,0.55);border-color:rgba(107,78,26,0.22)}
    html.sa-light .sa-bld-bottle b{color:#2E2412}
    html.sa-light .sa-bld-crate{background:rgba(255,255,255,0.5);border-color:rgba(175,140,65,0.18)}
    html.sa-light .sa-bld-crate.on{background:rgba(200,169,110,0.24);border-color:rgba(139,106,48,0.42)}
    html.sa-light .sa-bld-crate.on span{color:#2E2412}
    html.sa-light .sa-bld-fring{background:rgba(250,242,222,0.60);border-color:rgba(175,140,65,0.22);
      border-top-color:rgba(255,240,200,0.7);
      box-shadow:inset 0 0 14px rgba(255,255,255,0.5),inset 0 1px 0 rgba(255,255,255,0.85)}
    html.sa-light .sa-bld-fnm{color:#8A7A5C}
    html.sa-light .sa-bld-fstage.on .sa-bld-fring{opacity:1;background:rgba(200,169,110,0.3);border-color:#7A5D2A;box-shadow:none}
    html.sa-light .sa-bld-fstage.on .sa-bld-fnm{color:#7A5D2A}
    html.sa-light .sa-bld-fstage.on .sa-bld-fbar{background:linear-gradient(90deg,rgba(139,106,48,0.25),#7A5D2A)}
    html.sa-light .sa-bld-fstage.bad .sa-bld-fring{background:rgba(139,48,32,0.12);border-color:#8B3020}
    html.sa-light .sa-bld-fstage.bad .sa-bld-fnm{color:#8B3020}
    html.sa-light .sa-bld-fstage.bad .sa-bld-fbar{background:linear-gradient(90deg,rgba(139,48,32,0.25),#8B3020)}
    html.sa-light .sa-bld-fstage.now .sa-bld-fring{border-color:#7A5D2A}
    html.sa-light .sa-bld-fstage.now .sa-bld-fnm{color:#7A5D2A}

    /* ═══ v50 (Доп. 363): телефон лёжа и компьютер ═══
       Классы на <html> ставит App (ui/viewport.js): sa-wide — шире 600 px, sa-short — ниже 540 px (телефон лёжа),
       sa-desk — компьютер, sa-railon — видно меню слева. --sa-rail — правый край меню (без меню — вырез экрана),
       --sa-colw — какой ширины хочет быть колонка экрана. Портрет (без sa-wide) эти правила не трогают. */
    /* у body остаётся поле браузера 8 px — портрет с ним и сверстан; в широкой раскладке поле снимаем, чтобы
       колонка стояла ровно по центру и не вылезала за край */
    html.sa-wide body { margin: 0 !important; }
    html.sa-wide {
      --sa-colwant: var(--sa-colw-req, var(--sa-colw, 640px));   /* v52: экран может попросить свою ширину */
      --sa-colx: max(calc(var(--sa-rail, 0px) + 12px), calc((100vw - var(--sa-colwant)) / 2));
      --sa-colr: min(var(--sa-colwant), calc(100vw - var(--sa-rail, 0px) - var(--sa-sr, env(safe-area-inset-right, 0px)) - 24px));
    }
    /* Колонка экрана: по центру свободного места справа от меню; тесно — прижата к меню с полем 12 px */
    html.sa-wide .sa-col { width: var(--sa-colr) !important; max-width: none !important; flex-shrink: 0;
      margin-left: var(--sa-colx) !important; margin-right: auto !important; }
    /* Слои порталом в body, привязанные к колонке: шапка-закладка и «Дальше» в треке, всплывашка значка */
    html.sa-wide .tbp-pin { left: calc(var(--sa-colx) + var(--sa-colr) / 2) !important; max-width: var(--sa-colr) !important; }
    html.sa-wide .tbp-go { left: calc(var(--sa-colx) + 14px) !important; bottom: calc(max(var(--sa-sb, env(safe-area-inset-bottom, 0px)), 8px) + 16px) !important; }
    html.sa-wide .ms-toast-pos { left: var(--sa-colx) !important; right: auto !important; width: var(--sa-colr);
      bottom: calc(max(var(--sa-sb, env(safe-area-inset-bottom, 0px)), 8px) + 16px) !important; }
    /* Меню слева: подсветка под мышью (на сенсоре её нет) */
    @media (hover: hover) and (pointer: fine) {
      .sa-railitem { transition: background .2s ease; }
      .sa-railitem:hover { background: rgba(214,178,102,0.08); }
      html.sa-light .sa-railitem:hover { background: rgba(139,106,48,0.08); }
    }
    /* Главная в две колонки: слева шапка дня (логотип, приветствие, ритм дня, трек, плитки, инструменты),
       справа треки и анонсы. Шапка занимает все строки сетки, последняя строка — 1fr: она забирает
       разницу высот, и между карточками справа не появляются пустоты. */
    html.sa-wide .sa-home2 { display: grid !important; grid-template-columns: minmax(310px, 440px) minmax(300px, 1fr);
      grid-template-rows: repeat(12, auto) 1fr; column-gap: clamp(20px, 2.5vw, 32px); align-items: start; }
    html.sa-wide .sa-home2 > * { grid-column: 2; min-width: 0; }
    html.sa-wide .sa-home2 > :first-child { grid-column: 1; grid-row: 1 / -1; }
    /* График (свой слой на весь экран): колонкой по центру; от 700 px — в две колонки. У руководителя слева
       «Требует внимания», кнопки, «Сегодня» и разделы, справа карточка «Смены» с таблицей; у сотрудника слева
       карточка смены и медальоны, справа календарь месяца. Строки сетки — как у главной (последняя 1fr). */
    /* v51: вырезы экрана (--sa-sl / --sa-sr — из Telegram и env()) — отступом у самого слоя, колонка — по центру
       оставшегося места: лёжа «остров» не закрывает ни шапку, ни таблицу */
    html.sa-wide .sa-schedwrap, html.sa-wide .sa-safex { padding-left: var(--sa-sl, 0px) !important; padding-right: var(--sa-sr, 0px) !important; box-sizing: border-box; }
    html.sa-wide .sa-schedcol { width: min(var(--sa-schedw, 680px), calc(100% - 24px));
      margin: 0 auto; flex-shrink: 0; }
    html.sa-wide .sa-schedbody { display: flex; flex-direction: column; }
    html.sa-wide .sa-schedcol.sa-two { --sa-schedw: 1480px; }
    /* месяц в две колонки — таблица тянется по ширине карточки: на компьютере 31 день помещается без прокрутки
       вбок; где места меньше (не уже 92 + 31 × 26 px) — прежняя прокрутка */
    html.sa-wide .sa-two .sa-schedgrid:not(.sa-wk) table { table-layout: fixed; width: 100%; min-width: 898px; }
    html.sa-wide .sa-two .sa-schedgrid:not(.sa-wk) th.sa-schednm { width: 92px; }
    /* левая колонка — 38 % (не меньше 340 и не больше 430 px): на телефоне лёжа правой хватает на неделю */
    html.sa-wide .sa-two .sa-schedbody { display: grid; grid-template-columns: minmax(340px, min(430px, 38%)) minmax(0, 1fr);
      grid-template-rows: repeat(40, auto) 1fr; align-items: start; }
    html.sa-wide .sa-two .sa-schedbody > * { grid-column: 1; min-width: 0; }
    html.sa-wide .sa-two .sa-schedbody > [data-sched-tabs] { grid-column: 1 / -1; grid-row: 1; }
    html.sa-wide .sa-two .sa-schedbody > [data-sched-gridcard] { grid-column: 2; grid-row: 2 / -1; }
    html.sa-wide .sa-two .sa-schedbody > [data-sched-month] { grid-column: 2; grid-row: 1 / -1; }
    /* «Сохранить» руководителя в две колонки — плашкой внизу по центру (липкая в сетке прилипла бы к своей строке) */
    html.sa-wide .sa-two [data-savebar] { position: fixed !important; left: 0; right: 0; width: min(560px, calc(100vw - 32px));
      bottom: calc(14px + var(--sa-sb, env(safe-area-inset-bottom, 0px))) !important; margin: 0 auto !important; }
    /* Полосы кнопок внизу (редакторы урока, меню, коктейля): фон во всю ширину, кнопки — по колонке */
    html.sa-wide .sa-colbar { padding-left: max(16px, var(--sa-colx)) !important;
      padding-right: max(16px, calc(100vw - var(--sa-colx) - var(--sa-colr))) !important; }
    /* Слои на весь экран (Наставник, итоги месяца): на компьютере — панелью по центру, вокруг — притемнение.
       Прозрачный ::before ловит нажатия мимо панели, чтобы они не уходили в экран под слоем. */
    @media (min-width: 900px) {
      html.sa-wide .sa-layer { left: calc((100vw - min(var(--sa-layerw, 760px), calc(100vw - 48px))) / 2) !important; right: auto !important;
        width: min(var(--sa-layerw, 760px), calc(100vw - 48px)) !important;
        box-shadow: 0 0 0 1px rgba(214,178,102,0.16), 0 24px 80px rgba(0,0,0,0.55), 0 0 0 100vmax rgba(10,8,4,0.8) !important; }
      html.sa-light.sa-wide .sa-layer { box-shadow: 0 0 0 1px rgba(139,106,48,0.28), 0 24px 80px rgba(70,50,15,0.25), 0 0 0 100vmax rgba(70,52,22,0.5) !important; }
      html.sa-wide .sa-layer::before { content: ""; position: fixed; inset: 0; z-index: -1; }
    }
    /* v51: уже 900 px (телефон лёжа) эти слои — во весь экран: отступ от выреза, чтобы «‹» и поле ввода
       не уходили под «остров» */
    @media (max-width: 899.98px) {
      html.sa-wide .sa-layer { padding-left: var(--sa-sl, 0px) !important; padding-right: var(--sa-sr, 0px) !important; }
    }
    /* Телефон лёжа: у слоёв «у стола» (разминка, радио, живой гость, чек недели…) шапка и полоса кнопок ниже —
       сверху нет строки состояния, а высоты экрана мало */
    html.sa-short .tb-head { padding-top: max(10px, var(--sa-st, env(safe-area-inset-top, 0px))); }
    html.sa-short .tb-foot { padding-top: 8px; padding-bottom: calc(8px + var(--sa-sb, env(safe-area-inset-bottom, 0px))); }
    html.sa-short .tb-main { min-height: 44px; }
    html.sa-short .sa-tophead { padding-top: 14px !important; }

    /* ═══ v52 (Доп. 365): компьютер — остальные экраны используют ширину ═══
       sa-g2 — карточки сеткой в две-три колонки; sa-2c — две независимые колонки (половина списка слева, половина
       справа: раскрытая карточка растит только свою колонку; уже 760 px — одна под другой). Только в широкой раскладке. */
    html.sa-wide .sa-g2 { display: grid !important; grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));
      gap: 10px 12px !important; align-items: stretch; align-content: start; }
    html.sa-wide .sa-g2 > * { margin: 0 !important; min-width: 0; }
    html.sa-wide .sa-g2 > [data-span] { grid-column: 1 / -1; }
    html.sa-wide .sa-2c { display: grid; grid-template-columns: minmax(0, 1fr); align-items: start; }
    html.sa-wide .sa-2c > * { min-width: 0; }
    html.sa-wide .sa-2cg { row-gap: 10px; }
    @media (min-width: 760px) { html.sa-wide .sa-2c { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); column-gap: 14px; } }
    /* Вкладки «Смена», «Команда», «Я»: слева «сегодня» (смена, квест, лидеры, прогресс), справа разделы плитками.
       Уже 1024 px экрана — «сегодня» сверху, плитки под ним. */
    html.sa-wide .sa-hub2 { display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; padding: 6px 16px 40px; align-items: start; }
    @media (min-width: 1024px) { html.sa-wide .sa-hub2 { grid-template-columns: minmax(330px, 400px) minmax(0, 1fr); column-gap: 22px; } }
    html.sa-wide .sa-hub2-l, html.sa-wide .sa-hub2-r { display: flex; flex-direction: column; gap: 10px; min-width: 0; }
    html.sa-wide .sa-hubtiles { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 280px), 1fr)); gap: 10px 12px; align-content: start; }
    /* Книга отзывов: колонка шире; где хватает высоты — и сама книга крупнее (zoom — пропорции страницы
       и почерк те же, только больше). Ступени по высоте окна — чтобы книга с листанием помещалась без прокрутки */
    @media (min-height: 860px) { html.sa-wide:not(.sa-short) .sa-gbbook { zoom: 1.1; } }
    @media (min-height: 940px) { html.sa-wide:not(.sa-short) .sa-gbbook { zoom: 1.18; } }
    @media (min-height: 1020px) { html.sa-wide:not(.sa-short) .sa-gbbook { zoom: 1.28; } }
    /* Трек и меню раздела на компьютере: колонка шире, шрифт меню крупнее — читается с расстояния вытянутой руки */
    html.sa-desk .tbm-title { font-size: 25px; }
    html.sa-desk .tbm-sub { font-size: 14.5px; }
    html.sa-desk .tbm-eyebrow { font-size: 14px; }   /* v73: подписи меню — курсивом (ui/table-css.js), на компьютере на 1 px крупнее */
    html.sa-desk .tbm-list > li { --my: 18px; }
    html.sa-desk .tbm-list > li.cur { --my: 37px; }
    html.sa-desk .tbm-node { min-height: 44px; }
    html.sa-desk .tbm-t { font-size: 17px; }
    html.sa-desk .tbm-s { font-size: 13px; }
    html.sa-desk .tbm-m { font-size: 12px; }
    html.sa-desk .tbm-ct { font-size: 19px; }
    html.sa-desk .tbm-cs { font-size: 14px; }
    html.sa-desk .tbm-ck { font-size: 13.5px; }
    html.sa-desk .tbm-cta { font-size: 15px; padding: 10px 18px; }
    html.sa-desk .tbm-foot { font-size: 14px; }
    /* Редактор урока на компьютере: форма слева, справа — как увидит сотрудник (шириной с телефон, листается сам).
       Высота — до полосы «Отменить / Сохранить урок»; поле снизу — чтобы конец предпросмотра можно было
       докрутить над полосой, даже пока он ещё не прилип наверху */
    html.sa-wide .sa-ed2 { display: grid; grid-template-columns: minmax(0, 1fr) minmax(340px, 410px); column-gap: 28px; align-items: start; }
    html.sa-wide .sa-ed2-f { min-width: 0; }
    /* поле под формой — внутри сетки: предпросмотру есть куда прилипать до самого конца формы */
    html.sa-wide .sa-ed2 { padding-bottom: 0 !important; }
    html.sa-wide .sa-ed2-f { padding-bottom: 150px; }
    html.sa-wide .sa-ed2-pv { position: sticky; top: 10px; min-width: 0; max-height: calc(100vh - 110px); overflow-y: auto;
      margin-top: 8px; padding: 0 6px 130px; box-sizing: border-box; border-radius: 18px; scrollbar-width: thin; }
    html.sa-wide .sa-ed2-pv > :first-child + * { margin-top: 4px; }
    .sa-ed2-flash { animation: saEd2Flash 1s ease-out; }
    @keyframes saEd2Flash { 0% { box-shadow: 0 0 0 2px rgba(214,178,102,0.75); } 100% { box-shadow: 0 0 0 2px rgba(214,178,102,0); } }

    /* ═══ v53 (Доп. 366): редактор урока — липкое липнет ═══
       Обёртки экрана (T.app, T.screen) режут край по горизонтали overflow-x: hidden — из-за этого они сами
       считаются «прокруткой», и position: sticky внутри них не прилипает (листается же #root). С класса sa-edon
       обёртки обрезают край без прокрутки. v54 (Доп. 367): класс — только в две панели (липкий предпросмотр);
       полоска разделов на телефоне дрожала как sticky — теперь вместо неё копия сверху (.sa-ednav-pin). */
    html.sa-edon #root > div, html.sa-edon .sa-edscreen { overflow-x: clip !important; }

    /* ═══ v54 (Доп. 367): «Сборка руками» лёжа — сцена слева, полки справа; полоска редактора урока — копией сверху ═══
       Телефон лёжа (sa-short): сверху сцена (шейкер, бокал, доска) занимала почти весь низкий экран, полки были ниже,
       и бокал уезжал из кадра, пока выбираешь. Теперь две колонки: сцена слева, справа над полками — режим и счёт;
       чеки «Часа пик» — над обеими колонками. */
    html.sa-short .sa-labbody { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      grid-template-areas: "rush rush" "scene mode" "scene station"; column-gap: 16px; align-items: start;
      padding-bottom: 24px !important; }   /* снизу запас не нужен: полки — справа наверху; страница почти не листается */
    html.sa-short .sa-labbody > [data-labmode] { grid-area: mode; }
    html.sa-short .sa-labbody > [data-labrush] { grid-area: rush; }
    html.sa-short .sa-labbody > [data-labscene] { grid-area: scene; margin: 0 !important; padding: 0 0 10px !important; background: none !important; }
    html.sa-short .sa-labbody > [data-labstation] { grid-area: station; margin-top: 0 !important; min-width: 0; }
    /* Полоска разделов редактора урока уехала вверх — сверху её копия в слое поверх экрана (fixed не дрожит на
       iPhone, в отличие от position: sticky внутри прокрутки приложения); место и ширину задаёт редактор */
    .sa-ednav-pin { position: fixed; top: 0; z-index: 330; box-sizing: border-box; display: flex; gap: 3px;
      padding: calc(var(--sa-st, env(safe-area-inset-top, 0px)) + 7px) 8px 7px; }

    /* ═══ v55 (Доп. 368): быстро и твёрдо — экраны стоят на месте ═══
       Раньше любой экран листался на 43 px, даже когда всё помещалось («Поиск», «Лига», «Рейтинг» — на 131):
       минимальная высота экрана была 100vh, а сверху ещё строка «SA», снизу — отступ под панель вкладок.
       Теперь экран вычитает их (ui/styles.js, screen): --sa-top — высота верхней строки (меряет App),
       --sa-padb — отступ обёртки под панель вкладок, --sa-fab — запас под кнопку AI. */
    body { margin: 0; }   /* было 8 px полей браузера по краям: в портрете экран был на 16 px уже и обрезался снизу */
    .sa-tabpad { padding-bottom: 88px; --sa-padb: 88px; }   /* отступ под панель вкладок — как был */
    /* в портрете на экранах без панели вкладок (Аналитика, SOS, Меню…) 88 px внизу были пустым хвостом */
    html:not(.sa-wide):not(.sa-navon) .sa-tabpad { padding-bottom: 24px; --sa-padb: 24px; }
    .sa-tabpad.sa-tabpad-w { padding-bottom: 24px; --sa-padb: 24px; }
    /* Кнопка AI остаётся, где была (низ справа, над панелью вкладок); снизу экрана — запас под неё:
       последние карточки поднимаются выше кнопки и не прячутся под ней. */
    html.sa-fabon { --sa-fab: calc(104px + env(safe-area-inset-bottom, 0px)); }
    html.sa-fabon .sa-col { padding-bottom: var(--sa-fab); box-sizing: border-box; }

    /* ══ v157 (Доп. 481) ════════════════════════════════════════════
       Вечерние огни на главной (ui/screens-roleselect.jsx, EVE_LIGHTS): огонёк медленно дышит и чуть плывёт;
       «меньше движения» — стоит на месте. Кружок старшего в «Смене» (ui/home-hubs.jsx): в «Линзе» ободок ярче. */
    @keyframes saEvl { 0%, 100% { opacity: .58; transform: translate3d(0, 0, 0); } 50% { opacity: 1; transform: translate3d(var(--dx, 0px), var(--dy, 0px), 0); } }
    .sa-evl > i { position: absolute; display: block; border-radius: 50%; animation: saEvl var(--d, 7s) ease-in-out var(--dl, 0s) infinite; }
    @media (prefers-reduced-motion: reduce) { .sa-evl > i { animation: none; } }
    /* v158 (Доп. 483): маленький рисунок в плитке главы Справочника — линия одной толщины, как бы рисунок ни уменьшали */
    .ref-mini svg * { vector-effect: non-scaling-stroke; stroke-width: 1.3px; }
    html.sa-lens [data-lens="disc"][data-mate="lead"] { box-shadow: inset 0 0 0 1.5px var(--lk-hi), inset 0 0 12px var(--lk-glow), inset 0 1.5px 0 var(--lk-hl) !important; }
  `;
  document.head.appendChild(style);

  // где жест вбок — свой: ленты (sa-hscroll), поля ввода и ползунки (v251)
  const FREE_X = ".sa-hscroll, input, textarea, select";
  // v50 (Доп. 363): на компьютере колесо мыши над горизонтальной лентой (чипы разделов, вкладки) листает её вбок.
  // Только если лента правда прокручивается вбок и не умеет вниз; у края ленты колесо снова листает страницу.
  document.addEventListener("wheel", e => {
    if (e.ctrlKey || !e.deltaY || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return;
    const el = e.target && e.target.closest && e.target.closest(".sa-hscroll");
    if (!el || el.scrollWidth <= el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1) return;
    const max = el.scrollWidth - el.clientWidth;
    if ((e.deltaY < 0 && el.scrollLeft <= 0) || (e.deltaY > 0 && el.scrollLeft >= max - 1)) return;
    el.scrollLeft += e.deltaY;
    e.preventDefault();
  }, { passive: false });

  // Блокируем горизонтальный свайп через JS (кроме лент с классом sa-hscroll)
  // v251 (Доп. 577): и кроме полей и ползунков. Владелец: «Свой цвет я не могу свайпать. Только нажимать🤦‍♂️» —
  // preventDefault ниже забирал у <input type="range"> движение пальца вбок: ручка «Оттенка» и «Спокойный — сочный»
  // (и крепость коктейля, прозрачность плана зала, приближение фото) не ехала, только прыгала на нажатие
  let startX = 0, startY = 0, inHScroll = false;
  document.addEventListener("touchstart", e => {
    startX = e.touches[0].clientX;
    startY = e.touches[0].clientY;
    inHScroll = !!(e.target && e.target.closest && e.target.closest(FREE_X));
  }, { passive: true });
  document.addEventListener("touchmove", e => {
    if (inHScroll) return; // внутри горизонтальной ленты жест отдаём браузеру
    const dx = Math.abs(e.touches[0].clientX - startX);
    const dy = Math.abs(e.touches[0].clientY - startY);
    if (dx > dy) e.preventDefault();
  }, { passive: false });
};
