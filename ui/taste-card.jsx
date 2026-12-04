// ui/taste-card.jsx — v247 (Доп. 573): дегустация на главной у зала.
// Владелец (04.12) из предложенного — «Берем все»: «Шеф добавил новинку, в брифинг уходит «Дегустация в 16:00», потом
// каждому три вопроса по блюду». До времени — карточка «Сегодня дегустация в 16:00»; после — «3 вопроса по блюду» (сколько
// нашлось, до трёх): та же викторина меню с вариантами (lib/kitchen.js tasteQuiz), ответ сразу. Итог уходит на сервер (этап 84:
// menu_check_save, вид taste) — шеф видит, сколько ответили; в печать шефа это не идёт. Дегустации — из копии
// «просьб руководителя» на телефоне (lib/menu-repeat.js readFocus: tastes, только сегодняшние).
import { pcolor } from "../lib/palette.js";
import React from "react";
import { vibrate } from "../lib/utils";
import { labelStyle } from "./tokens";
import { readFocus, MENU_SR_EVENT, isoOf, localDay, plural } from "../lib/menu-repeat.js";
import { menuDishesFromStorage } from "../lib/menu-dishes.js";
import { tasteState, tasteQuiz } from "../lib/kitchen.js";
import { saveMenuCheck } from "../lib/kitchen-api.js";
import { bsurf } from "../lib/backdrop.js";   // v250 (Доп. 576): плотный тёплый фон — под графит и чёрный

const DONE_KEY = "sa_taste_done";   // { «день:блюдо»: «2/3» } — ответил на этом телефоне (сервер узнает и сам)
const loadDone = () => { try { return JSON.parse(localStorage.getItem(DONE_KEY) || "{}") || {}; } catch (e) { return {}; } };
const saveDone = (v) => { try { localStorage.setItem(DONE_KEY, JSON.stringify(v)); } catch (e) { /* */ } };

/** Сегодняшние дегустации из копии на телефоне */
export function todayTastes(uk, restaurant, now = Date.now()) {
  const f = readFocus(uk, restaurant);
  return f.tday === isoOf(localDay(now)) ? f.tastes : [];
}

export function TasteCard({ a11y, uk, restaurant }) {
  const [tick, setTick] = React.useState(0);
  React.useEffect(() => {
    const on = () => setTick((n) => n + 1);
    window.addEventListener(MENU_SR_EVENT, on);
    const t = setInterval(on, 60e3);   // время дегустации пришло — карточка меняется сама
    return () => { window.removeEventListener(MENU_SR_EVENT, on); clearInterval(t); };
  }, []);
  const [quiz, setQuiz] = React.useState(null);   // { t, qs, i, picked, marks }
  const [doneMap, setDoneMap] = React.useState(loadDone);
  const day = isoOf(localDay(Date.now()));
  const tastes = React.useMemo(() => todayTastes(uk, restaurant), [uk, restaurant, tick]);   // eslint-disable-line react-hooks/exhaustive-deps
  const gold = a11y ? pcolor("#7A5D2A") : pcolor("#D2A85A");
  const text = a11y ? "#2A1F0E" : "#EFE4C8", sub = a11y ? "#6B5B40" : "#B5A78A";
  const green = a11y ? "#2F6B3A" : "#8FCB8F", red = a11y ? "#9A3A2A" : "#E8A092";
  const line = a11y ? pcolor("rgba(139,106,48,0.28)") : pcolor("rgba(214,178,102,0.22)");
  if (!tastes.length) return null;
  const now = new Date();
  const key = (t) => day + ":" + t.id;
  const dishes = () => menuDishesFromStorage(restaurant);
  // первая подходящая: вопросы ждут → время ещё не пришло → (ответил — не показываем)
  const pending = tastes.filter((t) => !t.done && !doneMap[key(t)]);
  const ready = pending.find((t) => tasteState(t, now) === "after" && tasteQuiz(t.id, dishes(), 1).length);
  const soon = pending.find((t) => tasteState(t, now) === "soon");
  const t = (quiz && quiz.t) || ready || soon;
  if (!t) return null;
  const start = () => { const qs = tasteQuiz(t.id, dishes(), Date.now() % 9973); if (!qs.length) return; vibrate("light"); setQuiz({ t, qs, i: 0, picked: null, marks: [] }); };
  const pick = (k) => {
    if (!quiz || quiz.picked != null) return;
    const q = quiz.qs[quiz.i], ok = k === q.correct;
    vibrate(ok ? "success" : "light");
    setQuiz({ ...quiz, picked: k, marks: [...quiz.marks, ok ? 2 : 0] });
  };
  const next = () => {
    if (!quiz) return;
    if (quiz.i + 1 < quiz.qs.length) { setQuiz({ ...quiz, i: quiz.i + 1, picked: null }); return; }
    const right = quiz.marks.filter((m) => m === 2).length;
    const dm = { ...loadDone(), [key(quiz.t)]: right + "/" + quiz.marks.length };
    saveDone(dm); setDoneMap(dm);
    saveMenuCheck({ kind: "taste", items: [{ id: quiz.t.id, name: quiz.t.name, marks: quiz.marks }] }).catch(() => {});
    setQuiz({ ...quiz, fin: right });
  };
  const box = { margin: "10px 16px 4px", padding: "13px 14px 12px", borderRadius: 18, fontFamily: "Georgia, serif",
    background: a11y ? "rgba(255,252,244,0.9)" : bsurf("rgba(30,24,14,0.86)"), border: "1px solid " + (a11y ? pcolor("rgba(139,106,48,0.32)") : pcolor("rgba(214,178,102,0.32)")) };
  const btn = (main) => ({ border: "1px solid " + (main ? gold : line), borderRadius: 999, padding: "7px 16px", fontFamily: "Georgia, serif", fontSize: 14, cursor: "pointer",
    background: main ? (a11y ? pcolor("rgba(139,106,48,0.16)") : pcolor("rgba(200,169,110,0.18)")) : "transparent", color: text });
  if (quiz) {
    if (quiz.fin != null) return (
      <div role="status" data-taste-done={quiz.fin + "/" + quiz.marks.length} data-lens-card="" style={box}>
        <div style={{ ...labelStyle(13), color: gold }}>После дегустации</div>
        <div style={{ fontSize: 15, color: text, marginTop: 4 }}>«{quiz.t.name}»: верно {quiz.fin} из {quiz.marks.length}. {quiz.fin === quiz.marks.length ? "Отлично!" : "Загляни в карточку блюда в «Меню»."}</div>
        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 8 }}><button type="button" data-taste-close="" onClick={() => setQuiz(null)} style={btn(false)}>Понятно</button></div>
      </div>);
    const q = quiz.qs[quiz.i];
    return (
      <div data-taste-quiz={quiz.i + 1 + "/" + quiz.qs.length} data-lens-card="" style={box}>
        <div style={{ ...labelStyle(13), color: gold }}>После дегустации · {quiz.i + 1} из {quiz.qs.length}</div>
        <div style={{ fontSize: 16, color: text, lineHeight: 1.4, margin: "6px 0 8px" }}>{q.q}</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {q.options.map((o, k) => {
            const isRight = quiz.picked != null && k === q.correct, isWrong = quiz.picked === k && k !== q.correct;
            return <button key={k} type="button" data-taste-opt={k} onClick={() => pick(k)} disabled={quiz.picked != null}
              style={{ ...btn(false), borderRadius: 12, textAlign: "left", padding: "9px 12px", borderColor: isRight ? green : isWrong ? red : line, color: isRight ? green : isWrong ? red : text }}>{o}</button>;
          })}
        </div>
        {quiz.picked != null ? (
          <div style={{ marginTop: 8 }}>
            {q.explanation ? <div style={{ fontSize: 13, color: sub, lineHeight: 1.5 }}>{q.explanation}</div> : null}
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 8 }}><button type="button" data-taste-next="" onClick={next} style={btn(true)}>{quiz.i + 1 < quiz.qs.length ? "Дальше" : "Готово"}</button></div>
          </div>) : null}
      </div>);
  }
  const after = tasteState(t, now) === "after";
  const qn = after ? tasteQuiz(t.id, dishes(), 1).length : 0;
  return (
    <div data-taste-card={after ? "quiz" : "soon"} data-lens-card="" style={box}>
      <div style={{ ...labelStyle(13), color: gold }}>{after ? "После дегустации" : "Сегодня дегустация"}</div>
      <div style={{ fontSize: 15.5, color: text, lineHeight: 1.45, marginTop: 4 }}>
        {after ? <>{qn} {plural(qn, "вопрос", "вопроса", "вопросов")} по блюду «{t.name}»: проверь, что запомнил.</> : <>В {t.at}: «{t.name}»{t.by ? <span style={{ color: sub }}> · {t.by}</span> : null}</>}</div>
      {after ? <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 8 }}><button type="button" data-taste-start="" onClick={start} style={btn(true)}>Ответить</button></div> : null}
    </div>);
}
