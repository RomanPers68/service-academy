// ui/assistant.jsx
// ─────────────────────────────────────────────────────────────────────
// AI-ассистент «Наставник»: чат с ИИ, знающим стандарты Service Academy.
// Работает через Supabase Edge Function ai-chat (ключ провайдера — на
// сервере). История хранится локально на устройстве, на сервер уходят
// только последние реплики для контекста. Пока функция не развёрнута,
// экран честно объясняет, что настроить (supabase/AI-SETUP.md).
// ─────────────────────────────────────────────────────────────────────
import { tsize } from "../lib/textsize.js";   // v237 (Доп. 563): размер текста — отдельно от темы (lib/textsize.js)
import { pcolor, pcss } from "../lib/palette.js";   // v236 (Доп. 562): цвета в палитре сотрудника (lib/palette.js)
import React from "react";
import { hintsFor } from "../data/hints";
import { useHintOnce, HintBubble } from "./widgets";
import { createPortal } from "react-dom";
import { GOLD, RED, RADIUS, labelStyle } from "./tokens";
import { vibrate, onActivate } from "../lib/utils";
import { MicButton } from "./mic";
import { useKeyboardLift, usePinBottom } from "./keyboard";   // v94: клавиатура вместе с Telegram на iPhone (общая с чатом)
import { TalkButton, TalkBar, TalkDots, TalkSpeaking, canTalk } from "./talk";   // v34–v35 (Доп. 343–344): разговор голосом прямо в чате
import { SUPABASE_URL, SUPABASE_KEY, saToken, rpc, fnFetch, fnUrl } from "../lib/supabase";   // v225: функции — через fnFetch
import { withRefContext, rememberSharedMenu, dishesOf, barDrinksOf, webAsked, webMore, webCheckable, drinkAssistantContext } from "../lib/reference-context";   // v130: и вина с крепким; v152: интернет
import { siteOf, oneSite, webErrText, webPost, slimHistory } from "../lib/ai-web";   // v152 (Доп. 476): ссылки «Нашёл в интернете»; v154: причина ошибки поиска
import { WINE, SPIRIT } from "../lib/drinks";
import { titleParts } from "../lib/bar-view";
import { cleanReply } from "../lib/reply-clean";   // v76–v77: разметка, которую чат не показывает («###», «-», «---»), — обычным текстом
import { pickCards } from "../lib/ai-cards";   // v94: карточка того блюда, о котором спросили (общая с чатом)
import { COCKTAILS } from "../data/cocktails";
import { CocktailArt } from "./cocktail-art";
import { UI_SVG } from "./icons";
import { ACCENT_SERIF } from "./styles";
import { bsurf } from "../lib/backdrop.js";   // v250 (Доп. 576): плотный тёплый фон — под графит и чёрный

// v152 (Доп. 476): ассистент с выходом в интернет. Владелец (13.11): «Мы можем дать моему ассистенту выход в интернет, что бы
// он мог просмотреть или найти инфу которую он к примеру не знает?» — «Да, давай сделаем😉. И то есть, к примеру ассистент
// может после этого сам проверить инфу по алкоголю в сети, и оттуда взять, верно?». Вопрос о марке напитка, которой нет в
// «Барной карте», и «найди в интернете…» (lib/reference-context.js: webAsked) — в /api/web-answer (Vercel): модель отвечает
// по данным приложения, а не уверена — ищет и отдаёт ссылки; под ответом — «Нашёл в интернете: сайт · сайт». Под ответом о
// напитке — «Проверить в интернете». Интернет не ответил — обычный ответ ассистента (ai-chat), как раньше.
// v154: ответ не JSON (страница Vercel 500/504) и нет связи — тоже с причиной, а не null; v155: хостинг отказал — запасной
// путь через /api/wine-import (lib/ai-web.js: webPost), в ошибке — кто отказал
const askWeb = (body) => webPost({ token: saToken(), ...body });
const openOut = (url) => {
  try { const tg = window.Telegram && window.Telegram.WebApp; if (tg && tg.initData && typeof tg.openLink === "function") { tg.openLink(url); return; } } catch (e) { /* */ }
  try { window.open(url, "_blank", "noopener"); } catch (e) { /* */ }
};
// значок «интернет»: глобус
const WEB_ICON = (c) => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0 }}><circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a14 14 0 0 1 0 18"/><path d="M12 3a14 14 0 0 0 0 18"/></svg>;
// v154 (Доп. 478): текст ошибки поиска — с причиной (lib/ai-web.js: webErrText)

const STORE = "sa_ai_chats_v2"; // сессии чатов: { uid: { sessions: [...], activeId } }
const OLD_STORE = "sa_ai_chat_v1";
const MAX_STORED = 60;   // реплик на чат храним на устройстве
const MAX_SENT = 12;     // последних реплик уходит в контекст
const MAX_CHATS = 20;    // чатов в списке
// v34 (Доп. 343): в разговоре голосом ответ прозвучит вслух — просим коротко. Подсказка уходит только
// на сервер (в копию вопроса), в переписке её нет.
const VOICE_HINT = "\n\n[Сотрудник говорит с тобой голосом, твой ответ прозвучит вслух: отвечай коротко — 2–4 предложения, разговорным языком, без списков, заголовков и ссылок.]";
// v36 (Доп. 347): вслух — не больше ~45 секунд ответа; длиннее — начало и «Остальное — в чате»
const VOICE_MAX = 600;

const freshSession = () => ({
  id: "s" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
  title: "Новый чат", msgs: [], updatedAt: Date.now(),
});
const titleOf = (msgs) => {
  const u = msgs.find(m => m.role === "user");
  if (!u) return "Новый чат";
  return u.content.length > 34 ? u.content.slice(0, 34) + "…" : u.content;
};
const loadStore = (uid) => {
  try {
    const all = JSON.parse(localStorage.getItem(STORE) || "{}");
    if (all[uid]?.sessions?.length) return all[uid];
  } catch (e) {}
  // миграция старой одиночной истории в первый чат
  let msgs = [];
  try {
    const old = JSON.parse(localStorage.getItem(OLD_STORE) || "{}");
    if (Array.isArray(old[uid])) msgs = old[uid];
  } catch (e) {}
  const s = { ...freshSession(), title: titleOf(msgs), msgs };
  return { sessions: [s], activeId: s.id };
};
const saveStore = (uid, st) => {
  try {
    const all = JSON.parse(localStorage.getItem(STORE) || "{}");
    all[uid] = {
      activeId: st.activeId,
      sessions: st.sessions.slice(0, MAX_CHATS).map(s => ({ ...s, msgs: s.msgs.slice(-MAX_STORED) })),
    };
    localStorage.setItem(STORE, JSON.stringify(all));
  } catch (e) {}
};

// Мини-разметка ответа: **жирное** и переносы строк, без полного markdown
function Rich({ text, color }) {
  const parts = String(text).split(/(\*\*[^*]+\*\*)/g);
  return (
    <span style={{ whiteSpace: "pre-wrap" }}>
      {parts.map((p, i) =>
        p.startsWith("**") && p.endsWith("**")
          ? <b key={i} style={{ color }}>{p.slice(2, -2)}</b>
          : <span key={i}>{p}</span>
      )}
    </span>
  );
}

const QUICK_ZAL = [
  "Гость недоволен блюдом. Что говорить?",
  "Как красиво предложить десерт?",
  "Запара, всё горит. С чего начать?",
  "Гость спросил про аллергены",
];
const QUICK_BAR = [
  "Гость просит посоветовать коктейль",
  "Чем стир отличается от шейка?",
  "Гость перебрал. Как отказать?",
  "Ингредиент в стопе, что делать?",
];
// Барменам — свои подсказки, остальным прежние
const quickFor = (position) => ["bartender", "senior_bartender"].includes(position) ? QUICK_BAR : QUICK_ZAL;

const ERRORS = {
  not_configured: "Ассистент ещё не подключён на сервере. Инструкция для менеджера: supabase/AI-SETUP.md в проекте.",
  rate_limit: (() => {
    // Лимит OpenRouter сбрасывается в полночь UTC. Показываем это время
    // в часах пользователя — чтобы «ждать до полуночи UTC» стало понятным.
    try {
      const now = new Date();
      const next = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0));
      const hhmm = next.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
      return `Дневной лимит бесплатного ИИ исчерпан. Обновится примерно в ${hhmm} по твоему времени. Можно подождать или попросить менеджера переключить модель.`;
    } catch (e) {
      return "Дневной лимит бесплатного ИИ исчерпан. Попробуй позже или попроси менеджера переключить модель.";
    }
  })(),
  daily_limit: (() => {
    // Персональный лимит 20/сутки. Сброс — полночь UTC, показываем в часах пользователя.
    try {
      const now = new Date();
      const next = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0));
      const hhmm = next.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
      return `На сегодня лимит вопросов Наставнику исчерпан (20 в сутки). Обновится примерно в ${hhmm} по твоему времени. Загляни в уроки или SOS: там тоже много ответов!`;
    } catch (e) {
      return "На сегодня лимит вопросов Наставнику исчерпан (20 в сутки). Попробуй завтра или загляни в уроки и SOS.";
    }
  })(),
  auth: "Не удалось подтвердить твой доступ. Перезайди в приложение по своему коду.",
  network: "Нет связи с сервером. Проверь интернет и попробуй ещё раз.",
  provider: "ИИ-провайдер сейчас недоступен. Попробуй через минуту.",
  empty: "Ассистент промолчал. Попробуй переформулировать вопрос.",
  server: "Что-то пошло не так на сервере. Попробуй ещё раз.",
};

export function AssistantScreen({ T, a11y, onBack, profile, onNavigate, learner, initialAsk = "", z = 300 }) {
  const [aHint, aHintDone] = useHintOnce("mentor");
  const [aStep, setAStep] = React.useState(0);
  const aSteps = hintsFor("mentor");
  const uid = String(profile?.id || "anon");
  // Доп. 302: «Разобрать с Наставником» из ситуации — вопрос уходит сразу, в новом чате
  // (текущий разговор не перемешивается с разбором; пустой чат используем как есть)
  const [store, setStore] = React.useState(() => {
    const st = loadStore(uid);
    if (!initialAsk) return st;
    const cur = st.sessions.find(s => s.id === st.activeId) || st.sessions[0];
    if (cur && !(cur.msgs || []).length) return st;
    const s = freshSession();
    const next = { activeId: s.id, sessions: [s, ...st.sessions].slice(0, MAX_CHATS) };
    saveStore(uid, next);
    return next;
  });
  const active = store.sessions.find(s => s.id === store.activeId) || store.sessions[0];
  const msgs = active.msgs;
  const msgsRef = React.useRef(msgs); msgsRef.current = msgs;   // v34: разговор голосом дописывает реплики подряд
  const activeIdRef = React.useRef(active.id); activeIdRef.current = active.id;
  const [showChats, setShowChats] = React.useState(false);
  const [delArm, setDelArm] = React.useState(null); // чат, «взведённый» на удаление
  // обновить реплики активного чата (+ заголовок и время) и сохранить
  const updMsgs = React.useCallback((nextMsgs) => {
    setStore(st => {
      const sessions = st.sessions.map(s =>
        s.id === st.activeId ? { ...s, msgs: nextMsgs, title: titleOf(nextMsgs), updatedAt: Date.now() } : s);
      const next = { ...st, sessions };
      saveStore(uid, next);
      return next;
    });
  }, [uid]);
  // v34 (ревью): ответ пишем в тот чат, где задан вопрос, — даже если человек успел открыть другой
  const updMsgsOf = React.useCallback((sid, nextMsgs) => {
    setStore(st => {
      if (!st.sessions.some(s => s.id === sid)) return st;   // чат успели удалить — ответ некуда класть
      const sessions = st.sessions.map(s =>
        s.id === sid ? { ...s, msgs: nextMsgs, title: titleOf(nextMsgs), updatedAt: Date.now() } : s);
      const next = { ...st, sessions };
      saveStore(uid, next);
      return next;
    });
  }, [uid]);
  const newChat = () => {
    vibrate("light");
    setShowChats(false); setError(null);
    if (msgs.length === 0) return; // текущий и так пустой
    setStore(st => {
      const s = freshSession();
      const next = { activeId: s.id, sessions: [s, ...st.sessions].slice(0, MAX_CHATS) };
      saveStore(uid, next);
      return next;
    });
  };
  const switchChat = (id) => {
    vibrate("light");
    setError(null);
    setStore(st => { const next = { ...st, activeId: id }; saveStore(uid, next); return next; });
    setShowChats(false);
  };
  const deleteChat = (id) => {
    vibrate("light");
    setStore(st => {
      let sessions = st.sessions.filter(s => s.id !== id);
      if (!sessions.length) sessions = [freshSession()];
      const activeId = st.activeId === id ? sessions[0].id : st.activeId;
      const next = { sessions, activeId };
      saveStore(uid, next);
      return next;
    });
  };
  const [input, setInput] = React.useState("");
  const [sending, setSending] = React.useState(false);
  const [webBusy, setWebBusy] = React.useState(false);           // v152: ответ ищется в интернете
  const [error, setError] = React.useState(null);
  const [remaining, setRemaining] = React.useState(-1); // -1 = неизвестно/безлимит
  const [confirmClear, setConfirmClear] = React.useState(false);
  const [talk, setTalk] = React.useState(false);                 // v34: открыт разговор голосом
  const [talkState, setTalkState] = React.useState("idle");      // v35: что сейчас в разговоре (пузырь «ты говоришь», «звучит»)
  const talkOk = React.useMemo(() => canTalk(), []);
  const [micBusy, setMicBusy] = React.useState(false);           // v34: кнопка-микрофон пишет — волна ждёт
  const listRef = React.useRef(null);
  const inputRef = React.useRef(null);
  // Дополнение 129: ассистент знает меню команды с сервера, даже если сотрудник
  // ни разу не открывал тренажёр меню на этом телефоне.
  React.useEffect(() => {
    const r = profile?.restaurant; if (!r) return;
    rpc("menu_get", { p_restaurant: r }).then(res => {
      const arr = typeof res === "string" ? JSON.parse(res) : res;
      if (Array.isArray(arr)) rememberSharedMenu(r, arr);
    }).catch(() => {});
  }, [profile?.restaurant]);
  // Дополнение 126: поле растёт и когда текст пришёл голосом (setInput мимо onChange).
  React.useEffect(() => {
    const el = inputRef.current; if (!el) return;
    el.style.height = "44px";
    const h = el.scrollHeight;
    if (h > 44) el.style.height = Math.min(h, 122) + "px";
  }, [input]);
  const gold = a11y ? pcolor("#7A5D2A") : GOLD;
  const sub = T.modSub.color;

  const glass = {
    background: T.lessGlass?.bg || "rgba(255,250,238,0.05)",
    border: T.lessGlass?.border || pcss("1px solid rgba(150,112,42,0.38)"),
    boxShadow: T.lessGlass?.shadow || pcss("0 6px 22px rgba(0,0,0,0.50), 0 2px 0 rgba(200,160,60,0.18) inset"),
    borderRadius: RADIUS.lg,
  };

  // Пока чат открыт — глушим жест «потяни вниз, чтобы свернуть» у Telegram
  React.useEffect(() => {
    // Жесты Telegram настраиваются глобально при старте (index.html):
    // expand + disableVerticalSwipes. Локально не переключаем, чтобы уход
    // с экрана не возвращал жест сворачивания.
  }, []);

  // Клавиатура iOS выезжает ПОВЕРХ fixed-элементов: низ экрана поднимаем над ней (ui/keyboard.js, общий с чатом).
  // v94: в Telegram на iPhone по высоте, которую Telegram сообщает, как только клавиатура поехала, и вместе с ней.
  // Раньше строка ввода полсекунды пряталась под клавиатурой, а потом весь экран падал вниз и ехал обратно.
  const rootRef = React.useRef(null);
  // { lift, up }; отступ снизу корень берёт из --kb; v96: вырез снизу у строки ввода здесь — env(), как в её разметке
  const kbs = useKeyboardLift(rootRef, { safe: "env(safe-area-inset-bottom, 0px)" });
  const kb = kbs.lift;
  usePinBottom(listRef);

  // автопрокрутка к последним репликам
  React.useEffect(() => {
    const el = listRef.current;
    if (el) requestAnimationFrame(() => { el.scrollTop = el.scrollHeight; });
  }, [msgs, sending, kb, talkState]);

  const send = React.useCallback((textArg) => {
    const text = (textArg ?? input).trim();
    if (!text || sending) return;
    vibrate("light");
    setError(null);
    setInput("");
    if (inputRef.current) inputRef.current.style.height = "44px";
    const next = [...msgs, { role: "user", content: text, t: Date.now() }];
    const sid = active.id;   // v34 (ревью): ответ — в этот чат
    updMsgs(next);
    setSending(true);
    const chat = (miss = "") => fnFetch("ai-chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: SUPABASE_KEY,
        Authorization: "Bearer " + SUPABASE_KEY,
      },
      body: JSON.stringify({
        token: saToken(),
        // Справочник подмешивается в копию последнего вопроса (клиентский RAG):
        // ассистент отвечает по главам приложения, история в UI остаётся чистой.
        messages: withRefContext(next.slice(-MAX_SENT).map(m => ({ role: m.role, content: m.content })), profile, learner),
      }),
    })
      .then(r => r.json())
      .then(d => {
        if (d?.ok && d.reply) {
          const done = [...next, { role: "assistant", content: d.reply, t: Date.now(), ...(miss ? { webMiss: miss } : {}) }];   // v154: поиск не вышел — ответ без него
          updMsgsOf(sid, done);
          vibrate("light");
          if (typeof d.remaining === "number") setRemaining(d.remaining);
        } else {
          setError(ERRORS[d?.error] || ERRORS.server);
        }
      })
      .catch(() => setError(ERRORS.network))
      .finally(() => setSending(false));
    // v152: марка напитка, которой нет в карте, или «найди в интернете…» — ответ с поиском; не вышло — обычный ответ
    // v155: и о продукте, которого нет в меню («что за рыба чавыча?»), и «а подробнее?» после ответа из интернета
    const prevQ = ((next.slice(0, -1).reverse().find(m => m.role === "user")) || {}).content;
    if (!webAsked(text, profile?.restaurant) && !webMore(text, prevQ, profile?.restaurant)) { chat(); return; }
    setWebBusy(true);
    askWeb({ question: text, history: slimHistory(next.slice(0, -1)), context: webContextOf(text) }).then((w) => {   // v155: история — коротко, без служебных меток
      setWebBusy(false);
      if (w && w.ok && w.reply) {
        updMsgsOf(sid, [...next, { role: "assistant", content: w.reply, t: Date.now(), web: w.sources || [], viaWeb: true }]);
        vibrate("light"); setSending(false); return;
      }
      chat(webErrText(w));
    });
  }, [input, msgs, sending, uid, updMsgs, updMsgsOf, active.id]);   // eslint-disable-line react-hooks/exhaustive-deps

  // v152: что знает приложение о вопросе — ресторан и «Барная карта» (позиции рядом с вопросом); модель держится этого
  const webContextOf = (q) => [profile?.restaurant ? "Ресторан: " + profile.restaurant + "." : "", drinkAssistantContext(q, profile?.restaurant) || ""].filter(Boolean).join("\n").slice(0, 1500);
  // v152: «Проверить в интернете» под ответом — модель проверяет свой ответ по найденным страницам, новый ответ — со ссылками
  const checkWeb = (i) => {
    if (sending) return;
    const q = ((msgs.slice(0, i).reverse().find(m => m.role === "user")) || {}).content, a = msgs[i] && msgs[i].content;
    if (!q || !a) return;
    const sid = active.id, base = msgs;
    vibrate("light"); setError(null); setSending(true); setWebBusy(true);
    // v155: проверке история не нужна — вопрос и сам ответ (запрос короче, фильтр хостинга его пропускает)
    askWeb({ question: q, check: cleanReply(parseCards(parseNav(a).clean).clean).slice(0, 1500), context: webContextOf(q) }).then((w) => {
      setWebBusy(false); setSending(false);
      if (w && w.ok && w.reply) { updMsgsOf(sid, [...base, { role: "assistant", content: w.reply, t: Date.now(), web: w.sources || [], viaWeb: true, check: true }]); vibrate("light"); return; }
      setError(webErrText(w));
    });
  };

  const askedRef = React.useRef(false);
  React.useEffect(() => {
    if (!initialAsk || askedRef.current) return;
    askedRef.current = true;
    send(initialAsk);
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps

  // v34 (Доп. 343): разговор голосом — вопрос и ответ ложатся в этот же чат (как будто их написали),
  // голосу отдаём ответ без кнопок-переходов и карточек (они остаются в чате)
  const askVoice = (text) => {
    const q = String(text || "").trim();
    if (!q) return Promise.resolve({ text: "" });
    setError(null);
    const next = [...msgsRef.current, { role: "user", content: q, t: Date.now() }];
    const sid = activeIdRef.current;   // ответ — в этот чат, даже если потом откроют другой
    msgsRef.current = next;
    updMsgs(next);
    setSending(true);
    const sent = withRefContext(next.slice(-MAX_SENT).map(m => ({ role: m.role, content: m.content })), profile, learner);
    const li = sent.length - 1;
    if (li >= 0 && sent[li].role === "user") sent[li] = { ...sent[li], content: sent[li].content + VOICE_HINT };
    // v36 (Доп. 347): voice — сервер (ai-chat v36) отвечает коротко, как в разговоре; старая версия
    // функции флаг просто не заметит (тогда длинный ответ вслух обрежет TalkBar: maxSpeak)
    return fnFetch("ai-chat", {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY, Authorization: "Bearer " + SUPABASE_KEY },
      body: JSON.stringify({ token: saToken(), messages: sent, voice: true }),
    })
      .then(r => r.json())
      .then(d => {
        if (d?.ok && d.reply) {
          const done = [...next, { role: "assistant", content: d.reply, t: Date.now() }];
          if (activeIdRef.current === sid) msgsRef.current = done;
          updMsgsOf(sid, done);
          if (typeof d.remaining === "number") setRemaining(d.remaining);
          return { text: parseCards(parseNav(d.reply).clean).clean, end: false };
        }
        const e = new Error(ERRORS[d?.error] || ERRORS.server); e.code = d?.error || "server";
        throw e;
      })
      .catch(e => {
        const msg = e && e.code ? e.message : (e && e.name === "TypeError" ? ERRORS.network : ERRORS.server);
        setError(msg);
        const x = new Error(msg); x.code = (e && e.code) || (e && e.name === "TypeError" ? "network" : "server");
        throw x;
      })
      .finally(() => setSending(false));
  };
  const openTalk = () => {
    vibrate("light"); setShowChats(false); setConfirmClear(false); setDelArm(null);
    try { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); } catch (e) {}   // клавиатура — вниз
    setTalk(true);
  };

  const clearChat = () => {
    vibrate("light");
    updMsgs([]);
    setConfirmClear(false); setError(null);
  };

  const lastUser = [...msgs].reverse().find(m => m.role === "user");

  // Модальные панели (список чатов, подтверждение): плотное стекло,
  // накрывающее контент — в отличие от карточного lessGlass, которое
  // в светлой теме слишком прозрачно и «тонет» в переписке
  const panel = {
    borderRadius: RADIUS.lg,
    background: a11y ? "rgba(250,242,222,0.86)" : bsurf("rgba(28,20,8,0.90)"),
    backdropFilter: "blur(14px)", WebkitBackdropFilter: "blur(14px)",
    border: a11y ? pcss("1px solid rgba(139,106,48,0.38)") : "1px solid rgba(255,255,255,0.16)",
    boxShadow: a11y
      ? pcss("inset 0 0 26px rgba(255,250,235,0.6), inset 0 1px 0 rgba(255,252,240,0.9), 0 14px 40px rgba(70,50,15,0.28)")
      : "inset 0 0 26px rgba(255,248,230,0.08), inset 0 1px 0 rgba(255,255,255,0.14), 0 14px 40px rgba(0,0,0,0.55)",
  };

  // «Морозный лёд»: прозрачное стекло с внутренним инеем — морозность
  // без backdrop-blur, работает на любой платформе. mine = реплика человека.
  const frost = (mine) => a11y
    ? (mine
      ? { background: pcolor("rgba(139,106,48,0.09)"), border: pcss("1px solid rgba(139,106,48,0.42)"),
          boxShadow: "inset 0 0 22px rgba(255,255,255,0.40), inset 0 1px 0 rgba(255,255,255,0.70)", color: "#3A2E1C" }
      : { background: "rgba(250,242,222,0.55)", border: pcss("1px solid rgba(139,106,48,0.30)"),
          boxShadow: "inset 0 0 22px rgba(255,250,235,0.5), inset 0 1px 0 rgba(255,252,240,0.9)", color: "#3A2E1C" })
    : (mine
      ? { background: pcolor("rgba(200,169,110,0.10)"), border: pcss("1px solid rgba(214,178,102,0.35)"),
          boxShadow: pcss("inset 0 0 22px rgba(255,230,170,0.10), inset 0 1px 0 rgba(255,255,255,0.15)"), color: "#EFE4C8" }
      : { background: "rgba(255,250,238,0.05)", border: "1px solid rgba(255,255,255,0.13)",
          boxShadow: "inset 0 0 22px rgba(255,248,230,0.07), inset 0 1px 0 rgba(255,255,255,0.10)", color: "#F0E8D8" });

  // Уровень 2: [[go:ключ|Подпись]] в конце ответа → кнопка-переход
  // Ключи — в нижнем регистре: разбор ниже приводит ключ к нижнему регистру, и
  // barLab / weeklyGuest с заглавной никогда не находились (правка 153). Раньше stats
  // был подписан «Аналитика», а вёл в «Мой прогресс»; теперь stats — прогресс,
  // analytics — аналитика. Куда ведёт каждый ключ — в App (onNavigate).
  const NAV_LABELS = {
    sos: "Открыть SOS", reference: "Справочник", menu: "Открыть меню", glossary: "Глоссарий",
    checklist: "Чек-листы", schedule: "Открыть график", daily: "Задания дня", mistakes: "Работа над ошибками",
    guestbook: "Книга отзывов", weeklyguest: "Гость недели", leaderboard: "Рейтинг", stats: "Мой прогресс",
    certificates: "Сертификаты", guide: "Гид по приложению", onboarding: "Первая неделя", profile: "Аккаунт",
    mentor: "Наставничество", shift: "Вкладка «Смена»", team: "Вкладка «Команда»", me: "Вкладка «Я»",
    cocktails: "Открыть колоду", barlab: "Сборка руками", wines: "Открыть барную карту",   // v130: вина и крепкое
    // Доп. 310: разделы v28–v29
    track: "Мой трек", warmup: "Разминка", week: "Чек недели", remind: "Напоминания", myreport: "Мой отчёт",
    // v30
    guest: "Живой гость", radio: "Радио в дорогу", quest: "Квест смены", league: "Лига недели", pair: "Свеча на двоих", month: "Итоги месяца",
    // v31
    cellar: "Погреб тем", freshall: "Освежить выдохшееся", probe: "Проверка по треку",
    analytics: "Аналитика", report: "Отчёты по сотрудникам", candidate: "Собеседование", staff: "Сотрудники",
    // v40: значки, «Мастер роли», шаг дня, первые шаги
    mastery: "Путь мастера",
    // v139 (Доп. 454): концепция и стандарты сети и заведения
    about: "О нас",
  };
  // Разделы руководителей: сотруднику кнопку не показываем, даже если модель ошиблась
  const isBoss = !!(profile?.is_admin || ["manager", "senior"].includes(profile?.position));
  const BOSS_ONLY = { analytics: isBoss, report: isBoss, candidate: isBoss, staff: !!profile?.is_admin };
  // Дополнение 130: карточки с картинкой в ответе. Модель ставит [[cocktail:ID]] /
  // [[dish:ID]] (id даны ей в контексте); если забыла — ищем в тексте ответа
  // точные названия коктейлей и блюд своего ресторана. Не больше двух карточек.
  const myDishes = React.useMemo(() => dishesOf(profile?.restaurant), [profile?.restaurant, msgs.length]);
  const myDrinks = React.useMemo(() => barDrinksOf(profile?.restaurant), [profile?.restaurant, msgs.length]);   // v130: вина и крепкое
  // Доп. 164: маркер может прийти и с подписью — [[dish:id|Посмотреть карточку]] — принимаем оба вида; неизвестный id
  // тоже вычищаем из текста. v94: выбор — lib/ai-cards.js, общий с чатом: сначала то, о чём спросили (question —
  // вопрос перед ответом), потом метки, потом названия в тексте, но не строки состава и не то, что входит в выбранное
  // блюдо (спросили салат «Три моря», а карточкой приходил «Краб стригун» из его состава)
  const parseCards = (text, question = "") => {
    const pc = pickCards({ text: text || "", question, dishes: myDishes, cocktails: COCKTAILS, drinks: myDrinks, max: 2 });
    return { clean: pc.text.replace(/\n{3,}/g, "\n\n").trim(), cards: pc.picks.map((p) => (p.kind === "cocktail" ? { kind: "cocktail", c: p.item } : p.kind === "wine" || p.kind === "spirit" ? { kind: p.kind, w: p.item } : { kind: "dish", d: p.item })) };
  };
  const askBefore = (i) => { for (let j = i - 1; j >= 0; j--) if (msgs[j] && msgs[j].role === "user") return String(msgs[j].content || ""); return ""; };
  const cardBox = { marginTop: 10, display: "flex", gap: 12, alignItems: "center", padding: "10px 12px", borderRadius: 14, cursor: "pointer",
    border: `1px solid ${gold}55`, background: a11y ? pcolor("rgba(139,106,48,0.07)") : pcolor("rgba(200,169,110,0.07)"),
    boxShadow: `inset 0 1px 0 ${a11y ? "rgba(255,255,255,0.6)" : "rgba(255,255,255,0.08)"}` };
  const VisualCard = ({ card }) => {
    // v130: вино или крепкое — фото бутылки (или силуэт), откуда, цена; касание — карточка в «Барной карте»
    if (card.kind === "wine" || card.kind === "spirit") {
      const w = card.w, K = card.kind === "spirit" ? SPIRIT : WINE, tp = titleParts(K, w), go = () => onNavigate && onNavigate({ [card.kind]: w.id });
      return (
        <div style={cardBox} data-ai-card={card.kind + ":" + w.id} onClick={() => { vibrate("light"); go(); }} {...onActivate(go)} aria-label={tp.main}>
          {w.img
            ? <img src={w.img} alt="" loading="lazy" decoding="async" style={{ width: 64, height: 92, objectFit: "contain", borderRadius: 12, flexShrink: 0, border: `1px solid ${gold}44`, background: a11y ? pcolor("rgba(139,106,48,0.06)") : "rgba(255,248,230,0.04)" }} />
            : <div aria-hidden="true" style={{ width: 64, height: 92, borderRadius: 12, flexShrink: 0, border: `1px dashed ${gold}66`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <svg width="22" height="48" viewBox="0 0 20 44" fill="none" stroke={gold} strokeWidth="1.4" strokeLinejoin="round"><path d="M8 2h4v9c0 2 4 4 4 9v20a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V20c0-5 4-7 4-9z" /></svg></div>}
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontFamily: "Georgia, serif", fontSize: 14, color: T.modTitle.color, lineHeight: 1.25 }}>{tp.main}</div>
            {tp.orig ? <div style={{ fontFamily: "Georgia, serif", fontStyle: "italic", fontSize: 12, color: sub, marginTop: 1 }}>{tp.orig}</div> : null}
            {K.line(w) ? <div style={{ fontSize: 12.5, color: sub, lineHeight: 1.5, marginTop: 4 }}>{K.line(w)}</div> : null}
            {K.price(w) ? <div style={{ fontSize: 12.5, color: T.modTitle.color, marginTop: 3 }}>{K.price(w)}</div> : null}
            {w.stop ? <div style={{ fontSize: 11.5, color: RED, marginTop: 4 }}>сегодня нет</div> : null}
            <div style={{ fontSize: 11, color: gold, marginTop: 4 }}>Открыть в Барной карте ›</div>
          </div>
        </div>
      );
    }
    if (card.kind === "cocktail") {
      const c = card.c;
      return (
        <div style={cardBox} onClick={() => { vibrate("light"); onNavigate && onNavigate({ cocktail: c.id }); }} {...onActivate(() => onNavigate && onNavigate({ cocktail: c.id }))} aria-label={c.name}>
          <div style={{ width: 92, flexShrink: 0, display: "flex", justifyContent: "center" }}><CocktailArt c={c} w={92} light={a11y} /></div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontFamily: "Georgia, serif", fontSize: 14, color: T.modTitle.color, letterSpacing: 0.6, textTransform: "uppercase", lineHeight: 1.25 }}>{c.name}</div>
            <div style={{ fontSize: 12.5, color: gold, marginTop: 2 }}>{c.method}{c.glass ? " · " : ""}{({ rocks: "рокс", highball: "хайбол", martini: "коктейльная рюмка", flute: "флюте", hurricane: "харрикейн", margarita: "маргарита", sour: "сауэр", shot: "шот", irish: "айриш", red: "винный" })[c.glass] || ""}</div>
            <div style={{ fontSize: 12.5, color: sub, lineHeight: 1.5, marginTop: 4 }}>{(c.ing || []).map(i => i[1] ? `${i[0]} ${i[1]}` : i[0]).join(" · ")}</div>
            <div style={{ fontSize: 11, color: gold, marginTop: 4 }}>Открыть в колоде ›</div>
          </div>
        </div>
      );
    }
    const d = card.d;
    return (
      <div style={cardBox} onClick={() => { vibrate("light"); onNavigate && onNavigate({ dish: d.id }); }} {...onActivate(() => onNavigate && onNavigate({ dish: d.id }))} aria-label={d.name}>
        {d.img
          ? <img src={d.img} alt="" loading="lazy" decoding="async" style={{ width: 92, height: 92, objectFit: "cover", borderRadius: 12, flexShrink: 0, border: `1px solid ${gold}44` }} />
          : <div style={{ width: 92, height: 92, borderRadius: 12, flexShrink: 0, border: `1px dashed ${gold}66`, display: "flex", alignItems: "center", justifyContent: "center", color: gold, fontSize: 11, textAlign: "center", padding: 6 }}>фото добавит менеджер</div>}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontFamily: "Georgia, serif", fontSize: 14, color: T.modTitle.color, lineHeight: 1.25 }}>{d.name}</div>
          {d.cat && <div style={{ fontSize: 12.5, color: gold, marginTop: 2 }}>{d.cat}</div>}
          <div style={{ fontSize: 12.5, color: sub, lineHeight: 1.5, marginTop: 4 }}>{(d.ingredients || []).slice(0, 6).join(", ")}</div>
          {(d.allergens || []).length > 0 && <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginTop: 6 }}>{(d.allergens || []).map((a, i) => <span key={i} style={{ fontSize: 11, padding: "2px 7px", borderRadius: 999, border: `1px solid ${RED}88`, color: RED }}>{a}</span>)}</div>}
          <div style={{ fontSize: 11, color: gold, marginTop: 4 }}>Открыть карточку ›</div>
        </div>
      </div>
    );
  };
  const parseNav = (text) => {
    // Кнопка урока: [[lesson:ID|Подпись]]
    const ml = (text || "").match(/\[\[lesson:([a-zA-Z0-9_-]+)(?:\|([^\]]+))?\]\]/);
    if (ml) {
      return { clean: text.replace(ml[0], "").trim(), nav: { lesson: ml[1], label: (ml[2] || "Открыть урок").trim() } };
    }
    // Кнопка раздела: [[go:key|Подпись]]
    const m = (text || "").match(/\[\[go:([a-z]+)(?:\|([^\]]+))?\]\]/i);
    if (!m) return { clean: text, nav: null };
    let key = m[1].toLowerCase();
    // Страховка: модель на сервере иногда путает ключ и пишет go:glossary
    // с подписью «Открыть Справочник». Подпись — честное намерение, ключ —
    // промах; верим подписи и ведём человека в Справочник.
    if (key === "glossary" && /справочник/i.test(m[2] || "")) key = "reference";
    if (!NAV_LABELS[key] || BOSS_ONLY[key] === false) return { clean: text.replace(m[0], "").trim(), nav: null };
    return { clean: text.replace(m[0], "").trim(), nav: { key, label: (m[2] || NAV_LABELS[key]).trim() } };
  };

  const miniBtn = {
    width: 34, height: 34, borderRadius: 18, flexShrink: 0, cursor: "pointer", padding: 0,
    display: "flex", alignItems: "center", justifyContent: "center",
    background: a11y ? pcolor("rgba(139,106,48,0.10)") : "rgba(250,240,215,0.08)",
    border: `1px solid ${a11y ? pcolor("rgba(139,106,48,0.4)") : pcolor("rgba(200,160,80,0.35)")}`,
  };
  const fmtWhen = (ts) => {
    const d = new Date(ts);
    return d.toLocaleDateString("ru-RU", { day: "numeric", month: "short" }) + " · " +
           d.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
  };

  return createPortal(
    // v50 (Доп. 363): на компьютере — панелью по центру (sa-layer, ui/css.js), а не строкой во весь экран
    <div className="sa-screen sa-dlg sa-layer" ref={rootRef}
      style={{ ...T.screen, "--sa-layerw": "780px", position: "fixed", inset: 0, zIndex: z, display: "flex", flexDirection: "column", boxSizing: "border-box", paddingBottom: "var(--kb, 0px)",
        paddingTop: "var(--sa-st, 0px)",   // v69 (Доп. 382): шапка — под кнопками Telegram в полноэкранном режиме
        // Сплошной фон — ровно как у основы приложения (слой #sa-scene, App.jsx). Без фона
        // экран чата, лежащий поверх приложения, становился прозрачным: сквозь него была видна
        // строка «SA · Для чтения», шапки накладывались, а тап по «Для чтения» не проходил
        // (правка 159; в правке 157 свой фон чата убрали, а сплошной не поставили).
        background: (() => { try { const sc = document.getElementById("sa-scene"); if (sc && sc.style.background) return sc.style.background; } catch (e) {}
          return a11y ? "radial-gradient(130% 80% at 50% -5%, rgba(255,251,240,0.9) 0%, rgba(255,251,240,0) 55%), #E8DEC8"
                      : pcss(bsurf("radial-gradient(130% 80% at 50% -5%, rgba(214,170,80,0.10) 0%, rgba(214,170,80,0) 55%), linear-gradient(160deg, #171208 0%, #1C1509 50%, #14110A 100%)")); })() }}>
      {/* ── Шапка ── */}
      <div style={T.lessHead}>
        <button className="sa-hit" style={T.backBtn2} data-lens="back" aria-label="Вернуться" onClick={onBack}>‹</button>
        <div style={{ ...T.lessHeadTitle, display: "flex", alignItems: "center", gap: 8 }}>
          Наставник
          <span style={{ ...labelStyle(13), color: gold, border: `1px solid ${gold}66`, borderRadius: RADIUS.pill, padding: "1px 8px" }}>AI</span>
        </div>
        <div style={{ display: "flex", gap: 6, marginLeft: "auto" }}>
          <button className="sa-btn" data-lens="disc" style={miniBtn} aria-label="Список чатов"
            onClick={() => { vibrate("light"); setConfirmClear(false); setDelArm(null); setShowChats(v => !v); }}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={gold} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h10"/>
            </svg>
          </button>
          <button className="sa-btn" data-lens="disc" style={miniBtn} aria-label="Новый чат" onClick={newChat}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={gold} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 5v14"/><path d="M5 12h14"/>
            </svg>
          </button>
          {msgs.length > 0 && (
            <button className="sa-btn" data-lens="disc" style={miniBtn} aria-label="Очистить переписку"
              onClick={() => { setShowChats(false); setConfirmClear(true); }}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={gold} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/>
                <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/>
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* v114 (Доп. 427): панели — под шапкой и в полноэкранном Telegram: сверху у экрана отступ под кнопки Telegram
          (--sa-st, v69), а панели отсчитывали 62 px от самого верха и уезжали под «Назад» и «…» (владелец, 30.10, запись экрана) */}
      {/* ── Оверлеи под шапкой: подтверждение очистки и список чатов ──
          Абсолютные, поверх ленты — видны при любой длине переписки.
          Подложка-ловушка: тап мимо панели закрывает её */}
      {(showChats || confirmClear) && (
        <div onClick={() => { setShowChats(false); setConfirmClear(false); setDelArm(null); }}
          style={{ position: "absolute", inset: 0, zIndex: 5 }} />
      )}
      {confirmClear && (
        <div className="sa-pagein" style={{ position: "absolute", top: "calc(62px + var(--sa-st, 0px))", left: 12, right: 12, zIndex: 6,
            ...panel, padding: 14, borderColor: RED }}>
          <div style={{ ...T.bold, marginTop: 2, marginBottom: 6 }}>Очистить переписку?</div>
          <div style={{ color: sub, fontSize: 12.5, marginBottom: 12 }}>История хранится только на этом устройстве и восстановлению не подлежит.</div>
          <div style={{ display: "flex", gap: 8 }}>
            <button className="sa-btn" data-lens-btn="soft" onClick={() => setConfirmClear(false)}
              style={{ flex: 1, padding: "11px", borderRadius: RADIUS.md, cursor: "pointer", border: `1px solid ${gold}55`, background: "transparent", color: gold, fontFamily: "Georgia, serif", fontSize: 12.5, fontWeight: "bold" }}>Оставить</button>
            <button className="sa-btn" data-lens-btn="danger" onClick={clearChat}
              style={{ flex: 1, padding: "11px", borderRadius: RADIUS.md, cursor: "pointer", border: `1px solid ${RED}66`, background: "transparent", color: RED, fontFamily: "Georgia, serif", fontSize: 12.5, fontWeight: "bold" }}>Очистить</button>
          </div>
        </div>
      )}
      {showChats && (
        <div className="sa-pagein sa-dlgscroll" style={{ position: "absolute", top: "calc(62px + var(--sa-st, 0px))", left: 12, right: 12, zIndex: 6,   // v94: беседы листаются пальцем
            ...panel, padding: "6px 6px", maxHeight: "55vh", overflowY: "auto", WebkitOverflowScrolling: "touch",
            overscrollBehavior: "contain" }} >
          {store.sessions.map(s => (
            <div key={s.id}
              style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 10px", borderRadius: RADIUS.md, cursor: "pointer",
                border: s.id === store.activeId ? `1px solid ${gold}66` : "1px solid transparent",
                background: s.id === store.activeId ? (a11y ? pcolor("rgba(139,106,48,0.08)") : pcolor("rgba(200,169,110,0.07)")) : "transparent" }}>
              <div onClick={() => switchChat(s.id)} {...onActivate(() => switchChat(s.id))} style={{ flex: 1, minWidth: 0 }}>
                <div style={{ color: T.modTitle.color, fontSize: 12.5, fontWeight: "bold", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.title}</div>
                <div style={{ color: sub, fontSize: 11, marginTop: 2, fontFamily: "monospace" }}>{fmtWhen(s.updatedAt)}{s.msgs.length ? ` · ${s.msgs.length}` : " · пусто"}</div>
              </div>
              {delArm === s.id ? (
                <button className="sa-btn" onClick={() => deleteChat(s.id)}
                  style={{ flexShrink: 0, padding: "7px 10px", borderRadius: RADIUS.pill, cursor: "pointer", border: `1px solid ${RED}66`,
                    background: "transparent", color: RED, fontFamily: "Georgia, serif", fontSize: 11, fontWeight: "bold" }}>Удалить?</button>
              ) : (
                <button className="sa-btn" onClick={() => { vibrate("light"); setDelArm(s.id); }} aria-label="Удалить чат"
                  style={{ flexShrink: 0, width: 28, height: 28, borderRadius: 14, cursor: "pointer", border: "none",
                    background: "transparent", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={sub} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/>
                    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
                  </svg>
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* ── Лента ── */}
      {/* v96: лента — в рамке (overflow: hidden): с клавиатурой едет трансформом и уходит под шапку, не налезая на неё */}
      <div style={{ flex: 1, minHeight: 0, position: "relative", overflow: "hidden" }}>
      <div ref={listRef} className="sa-dlgscroll" data-kbm="" data-kbm-scroll=""
        style={{ position: "absolute", inset: 0, overflowY: "auto", WebkitOverflowScrolling: "touch", overscrollBehavior: "contain", padding: "14px 16px 10px", display: "flex", flexDirection: "column", gap: 10 }}>

        {msgs.length === 0 && !confirmClear && (
          <div className="sa-pagein" data-lens-card="" style={{ ...glass, padding: "20px 18px" }}>
            {/* Подсказка первым ребёнком карточки: снаружи, сразу после «&& (»,
                ожидается JSX-элемент, а не выражение в фигурных скобках —
                сборка падала с «Expected } but found &&». */}
            {aHint && aSteps.length ? (
              <HintBubble a11y={a11y} text={aSteps[aStep]} arrow="down"
                step={aStep + 1} total={aSteps.length}
                onNext={aStep >= aSteps.length - 1 ? null : () => setAStep(v => v + 1)}
                onClose={aHintDone} style={{ margin:"0 0 12px" }} />
            ) : null}
            {/* v77 (Доп. 390): владелец вернул Наставнику человеческое приветствие — по имени и от первого лица
                (в v76 была безличная строка «Наставник знает уроки…»). */}
            <div style={{ display: "flex", justifyContent: "center", marginBottom: 12 }}>
              <div className="sa-pop" data-lens="disc" style={{ width: 54, height: 54, borderRadius: 28, display: "flex", alignItems: "center", justifyContent: "center", background: pcolor("rgba(200,169,110,0.12)"), border: `1px solid ${gold}55` }}>
                {UI_SVG.ai(gold, 26)}
              </div>
            </div>
            <div data-mentor-hello="" style={{ color: T.lessHeadTitle?.color, fontFamily: ACCENT_SERIF, fontSize: tsize(18, 20), fontWeight: "bold", textAlign: "center", marginBottom: 8 }}>
              Привет, {profile?.name || "коллега"}!
            </div>
            <div style={{ color: sub, fontSize: tsize(14, 15), lineHeight: 1.65, textAlign: "center", marginBottom: 4 }}>
              Я знаю стандарты Service Academy и помогу с любой рабочей ситуацией:
              гости, конфликты, подача, запара. Спрашивай как коллегу или начни с готового вопроса:
            </div>
          </div>
        )}

        {msgs.length === 0 && !confirmClear && !talk && (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {quickFor(profile?.position).map((q, i) => (
              <button key={i} className="sa-btn sa-pagein" data-lens-card="" onClick={() => send(q)}
                style={{ ...glass, animationDelay: (i * 0.06) + "s", padding: "12px 14px", textAlign: "left", cursor: "pointer", color: T.modTitle.color, fontFamily: "Georgia, serif", fontSize: tsize(13.5, 14.5), lineHeight: 1.45 }}>
                {q}
              </button>
            ))}
          </div>
        )}

        {msgs.map((m, i) => (
          <div key={i} style={{ display: "flex", justifyContent: m.role === "user" ? "flex-end" : "flex-start" }}>
            <div className="dlg-in" style={{
              // Размер как у читаемого текста приложения (правка 170): в тёмной теме было 13,5 — мелко
        maxWidth: "86%", padding: "12px 15px", fontSize: tsize(15, 16), lineHeight: 1.7,
              fontFamily: "Georgia, serif",
              ...frost(m.role === "user"),
              borderRadius: RADIUS.lg,
            }}>
              {(() => {
                const nv = m.role === "assistant" ? parseNav(m.content) : { clean: m.content, nav: null };
                const { clean, cards } = m.role === "assistant" ? parseCards(nv.clean, askBefore(i)) : { clean: nv.clean, cards: [] };
                const nav = nv.nav;
                return (<>
                  <Rich text={m.role === "assistant" ? cleanReply(clean) : clean} color={gold} />
                  {cards.map((card, k) => <VisualCard key={k} card={card} />)}
                  {/* v152 (Доп. 476): ответ с поиском — откуда взято */}
                  {m.role === "assistant" && Array.isArray(m.web) && m.web.length ? (
                    <div data-ai-web={m.web.length} style={{ marginTop: 10, paddingTop: 8, borderTop: `1px solid ${gold}33`, fontSize: tsize(13, 14), color: sub, lineHeight: 1.6 }}>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 5, verticalAlign: "-2px" }}>{WEB_ICON(gold)}{m.check ? "Проверил в интернете:" : "Нашёл в интернете:"}</span>{" "}
                      {oneSite(m.web).map((s, k) => (
                        <React.Fragment key={k}>{k ? " · " : ""}<button type="button" data-ai-web-src={s.url} onClick={() => openOut(s.url)} title={s.title || s.url}
                          style={{ background: "none", border: "none", padding: 0, color: gold, textDecoration: "underline", textUnderlineOffset: 2, cursor: "pointer", font: "inherit" }}>{siteOf(s.url)}</button></React.Fragment>))}
                    </div>) : null}
                  {/* v154: искали в интернете, но поиск не ответил — ответ без него (причина — по «Проверить в интернете») */}
                  {m.role === "assistant" && m.webMiss ? (
                    <div data-ai-web-miss="" title={m.webMiss} style={{ marginTop: 8, display: "flex", alignItems: "center", gap: 6, fontSize: tsize(12.5, 13.5), color: sub, lineHeight: 1.5 }}>
                      {WEB_ICON(sub)}<span>Ответ без интернета: поиск сейчас не ответил</span></div>) : null}
                  {/* v152: последний ответ о напитке — проверить в интернете (каждый поиск стоит денег: только по нажатию) */}
                  {m.role === "assistant" && !m.viaWeb && i === msgs.length - 1 && !sending && webCheckable((msgs.slice(0, i).reverse().find(x => x.role === "user") || {}).content) ? (
                    <button type="button" className="sa-btn" data-lens-btn="soft" data-ai-web-check="" onClick={() => checkWeb(i)}
                      style={{ marginTop: 10, marginLeft: nav && onNavigate ? 8 : 0, display: "inline-flex", alignItems: "center", gap: 6, padding: "7px 13px", borderRadius: RADIUS.pill, cursor: "pointer",
                        border: `1px solid ${gold}55`, background: "transparent", color: gold, fontFamily: "Georgia, serif", fontSize: 13 }}>{WEB_ICON(gold)}Проверить в интернете</button>) : null}
                  {nav && onNavigate && (
                    <button className="sa-btn" data-lens-btn="soft" onClick={() => { vibrate("light"); onNavigate(nav.lesson ? { lesson: nav.lesson } : nav.key); }}
                      style={{ marginTop: 10, display: "inline-flex", alignItems: "center", gap: 6, padding: "9px 16px",
                        borderRadius: RADIUS.pill, cursor: "pointer", border: `1px solid ${gold}66`,
                        background: a11y ? pcolor("rgba(139,106,48,0.10)") : pcolor("rgba(200,169,110,0.12)"),
                        color: gold, fontFamily: "Georgia, serif", fontSize: 14, fontWeight: "bold",
                        boxShadow: `inset 0 0 14px ${a11y ? "rgba(255,255,255,0.4)" : pcolor("rgba(255,230,170,0.10)")}` }}>
                      {nav.label}
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={gold} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
                    </button>
                  )}
                </>);
              })()}
            </div>
            {/* v35: этот ответ сейчас звучит — значок рядом с пузырём */}
            {talk && talkState === "speaking" && m.role === "assistant" && i === msgs.length - 1
              ? <TalkSpeaking style={{ alignSelf: "flex-end", margin: "0 0 10px 9px", color: gold, flexShrink: 0 }} /> : null}
          </div>
        ))}

        {/* v35: ты говоришь — твой пузырь с точками, пока фраза записывается и распознаётся */}
        {talk && (talkState === "hearing" || talkState === "recognizing") && (
          <div style={{ display: "flex", justifyContent: "flex-end" }} data-talk-pending="">
            <div className="dlg-in" style={{ ...frost(true), padding: "14px 18px", borderRadius: RADIUS.lg, display: "flex" }}>
              <TalkDots />
            </div>
          </div>
        )}

        {sending && (
          <div style={{ display: "flex", justifyContent: "flex-start" }}>
            <div style={{ ...frost(false), padding: "12px 16px", borderRadius: RADIUS.lg, display: "flex", gap: 4, alignItems: "center" }}>
              {[0, 1, 2].map(i => (
                <span key={i} className="sa-pulse" style={{ width: 6, height: 6, borderRadius: 3, background: gold, animationDelay: (i * 0.18) + "s" }} />
              ))}
              {webBusy ? <span data-ai-web-busy="" style={{ marginLeft: 8, display: "inline-flex", alignItems: "center", gap: 5, color: sub, fontSize: 13, fontFamily: "Georgia, serif" }}>{WEB_ICON(gold)}Ищу в интернете…</span> : null}
            </div>
          </div>
        )}

        {error && (
          <div className="sa-pagein" style={{ ...glass, padding: "12px 14px", borderColor: `${RED}66` }}>
            <div data-ai-error="" style={{ color: sub, fontSize: 12.5, lineHeight: 1.55, marginBottom: lastUser ? 10 : 0 }}>{error}</div>
            {lastUser && (
              <button className="sa-btn" data-lens-btn="soft" onClick={() => send(lastUser.content)}
                style={{ padding: "9px 14px", borderRadius: RADIUS.pill, cursor: "pointer", border: `1px solid ${gold}55`, background: "transparent", color: gold, fontFamily: "Georgia, serif", fontSize: 12.5, fontWeight: "bold" }}>
                ↻ Повторить
              </button>
            )}
          </div>
        )}

        {remaining >= 0 && remaining <= 5 && !sending && (
          <div style={{ color: remaining <= 2 ? "#D98A80" : gold, fontSize: 12.5, textAlign: "center", fontFamily: "Georgia, serif", padding: "5px 0", fontStyle: "italic", fontWeight: remaining <= 2 ? "bold" : "normal" }}>
            {remaining === 0
              ? (() => {
                  try {
                    const now = new Date();
                    const next = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0));
                    const hhmm = next.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
                    return `Лимит исчерпан. Обновится в ${hhmm}`;
                  } catch (e) { return "Лимит на сегодня исчерпан"; }
                })()
              : `Осталось сообщений: ${remaining}. Формулируй по сути`}
          </div>
        )}
        {msgs.length > 0 && !sending && (
          <div style={{ ...labelStyle(13), color: sub, textAlign: "center", opacity: 0.7, padding: "4px 0" }}>
            ИИ может ошибаться, стандарты ресторана главнее
          </div>
        )}
      </div>
      </div>

      {/* ── Ввод: стеклянная плита-капсула в языке навбара ── */}
      {/* v95: вырез снизу — только без клавиатуры (--kbs из ui/keyboard.js); v96: едет с клавиатурой трансформом */}
      <div className="sa-ai-bar" data-kbm="" data-kbm-at="" style={{ padding: "6px 10px calc(10px + env(safe-area-inset-bottom, 0px) * var(--kbs, 1))" }}>
        {/* Подсказки-чипы над полем ввода убраны по просьбе владельца (правка 157) */}
        {/* v35 (Доп. 344): разговор голосом — на месте поля полоса разговора, реплики — в этой же переписке */}
        {talk ? (
          <TalkBar who="mentor" name="Наставник" voice="mentor" phone={{ pitch: 1, rate: 1 }} maxSpeak={VOICE_MAX}
            ask={askVoice} onState={setTalkState} onClose={() => setTalk(false)} />
        ) : (
        <div data-lens-field="" style={{ display: "flex", alignItems: "flex-end", gap: 8, padding: "6px 6px 6px 16px", borderRadius: 28,
            background: a11y ? "rgba(255,252,244,0.55)" : bsurf("rgba(28,21,9,0.55)"),
            backdropFilter: "blur(14px)", WebkitBackdropFilter: "blur(14px)",
            border: a11y ? pcss("1px solid rgba(139,106,48,0.38)") : pcss("1px solid rgba(200,160,80,0.30)"),
            boxShadow: `inset 0 1px 0 ${a11y ? "rgba(255,255,255,0.85)" : "rgba(255,255,255,0.10)"}, 0 6px 22px rgba(0,0,0,${a11y ? 0.10 : 0.38})` }}>
          <textarea
            ref={inputRef}
            className={a11y ? "sa-aiinput-light" : "sa-aiinput-dark"}
            value={input}
            rows={1}
            onChange={e => {
              setInput(e.target.value);
              // авто-рост: от базовой высоты до ~5 строк, дальше внутренний скролл
              e.target.style.height = "44px";
              const h = e.target.scrollHeight;
              if (h > 44) e.target.style.height = Math.min(h, 122) + "px";
            }}
            placeholder="Спроси наставника…"
            maxLength={600}
            style={{ flex: 1, minWidth: 0, padding: "11px 0", fontSize: 14, fontFamily: "Georgia, serif",
              lineHeight: 1.45, resize: "none", height: 44, minHeight: 44, maxHeight: 122, overflowY: "auto", boxSizing: "border-box",
              caretColor: a11y ? pcolor("#7A5D2A") : pcolor("#C8A96E"),
              background: "transparent", border: "none", outline: "none",
              color: a11y ? "#3A2E1C" : "#F0E8D8" }}
          />
          <MicButton a11y={a11y} sttUrl={fnUrl("stt")}
            headers={{ apikey: SUPABASE_KEY, Authorization: "Bearer " + SUPABASE_KEY }}
            onText={t => setInput(v => (v ? v.trimEnd() + " " : "") + t)}
            onBusy={setMicBusy}
            onError={m => { setInput(v => v); try { window.Telegram?.WebApp?.showAlert?.(m); } catch (e) { alert(m); } }} />
          {/* v34 (Доп. 343): поле пустое — на месте «Отправить» кнопка-волна «Разговор голосом» (как в Claude) */}
          {!input.trim() && talkOk ? (
            <TalkButton size={44} disabled={sending || micBusy} onClick={openTalk} />
          ) : (
          <button className="sa-btn" onClick={() => send()} disabled={sending || !input.trim()}
            style={{ width: 44, height: 44, borderRadius: 22, border: "none", cursor: "pointer", flexShrink: 0,
              display: "flex", alignItems: "center", justifyContent: "center",
              background: input.trim() && !sending ? pcss("linear-gradient(135deg, #C8A96E 0%, #7A5D2A 100%)") : pcolor("rgba(160,120,60,0.22)"),
              boxShadow: input.trim() && !sending ? pcss("0 4px 14px rgba(200,160,80,0.3)") : "none", transition: "all 0.2s ease" }}>
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4 20-7z"/></svg>
          </button>
          )}
        </div>
        )}
      </div>
    </div>
  , document.body);
}
