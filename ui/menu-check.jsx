// ui/menu-check.jsx — v247 (Доп. 573): проверка по меню — шеф и су-шеф спрашивают зал.
// Владелец (04.12): «что бы они заходили проверяли меню и по нему проверяли сотрудников». Из предложенного — «Берем
// все»: печать шефа, вопрос с раздачи. Шеф выбирает человека и что спросить: по меню (8 блюд: новинки и слабые
// первыми), новинки после его печати или одно блюдо («Спросить» в карточке блюда). На каждый вопрос видно, что должно
// прозвучать; отметка — «Ответил», «Частично», «Не ответил». 75% и выше — сдано; сдал по меню — «Печать шефа»
// (lib/kitchen.js, этап 84: menu_check_save). Руководитель видит печати, но не проверяет: это кухня.
import { pcolor } from "../lib/palette.js";
import React from "react";
import { vibrate, onActivate } from "../lib/utils";
import { labelStyle } from "./tokens";
import { SkelCards } from "./skeleton";
import { positionLabel } from "../data/positions.js";
import { dishQuestions, checkSet, checkScore, checkPassed, itemMissed, sealState, sealLine, needLine, kitchenDishes, MC_MARKS, MC_PASS,
  MC_KIND_NAMES, CHECK_SIZE } from "../lib/kitchen.js";
import { kitchenPeople, saveMenuCheck, kitchenErr } from "../lib/kitchen-api.js";

const fmtDay = (ms) => { try { return new Date(ms).toLocaleDateString("ru-RU", { day: "numeric", month: "long" }); } catch (e) { return ""; } };

export function MenuCheck({ T, a11y, gold, green, red, Head, dishes = [], startDish = null, onExit = null }) {
  const [res, setRes] = React.useState(null);      // ответ kitchen_people
  const [err, setErr] = React.useState("");
  const [who, setWho] = React.useState(null);      // кого проверяем
  const [run, setRun] = React.useState(null);      // { kind, set: [блюда], qs: [[вопросы]], marks: [[]], i, j }
  const [done, setDone] = React.useState(null);    // { score, passed, items, saving, error, seal }
  const [pickDish, setPickDish] = React.useState(false);
  const text = T.modTitle && T.modTitle.color, sub = T.modSub && T.modSub.color;
  const line = a11y ? pcolor("rgba(139,106,48,0.28)") : pcolor("rgba(214,178,102,0.22)");
  const load = React.useCallback(() => {
    setErr(""); setRes(null);
    kitchenPeople().then((r) => { if (r.ok) setRes(r); else setErr(r.error); });
  }, []);
  React.useEffect(() => { load(); }, [load]);
  const people = res && Array.isArray(res.people) ? res.people : [];
  const can = !!(res && res.can);
  const misses = res && Array.isArray(res.misses) ? res.misses : [];
  const weakIds = misses.filter((m) => m.miss > 0).map((m) => m.id);

  const start = (p, kind, dishId = null) => {
    const st = sealState(p.seal, dishes);
    const set = checkSet(kind, dishes, { seal: p.seal, weakIds, dishId });
    if (!set.length) return;
    vibrate("light");
    setPickDish(false);
    setDone(null);
    setRun({ kind, set, qs: set.map((d) => dishQuestions(d)), marks: set.map(() => []), i: 0, j: 0, need: st.need.length });
  };
  const choose = (p) => { vibrate("light"); setWho(p); setRun(null); setDone(null); if (startDish != null) start(p, "pass", startDish); };
  const mark = (v) => {
    if (!run) return;
    vibrate(v === 2 ? "success" : "light");
    const marks = run.marks.map((m, k) => (k === run.i ? [...m, v] : m));
    const qn = run.qs[run.i].length;
    if (run.j + 1 < qn) { setRun({ ...run, marks, j: run.j + 1 }); return; }
    if (run.i + 1 < run.set.length) { setRun({ ...run, marks, i: run.i + 1, j: 0 }); return; }
    finish({ ...run, marks });
  };
  const finish = (r) => {
    const items = r.set.map((d, k) => ({ id: String(d.id), name: String(d.name || "").trim(), marks: r.marks[k] })).filter((it) => it.marks.length);
    const score = checkScore(items), passed = checkPassed(score);
    setRun(null);
    const d0 = { kind: r.kind, score, passed, items, saving: true, error: "", seal: null };
    setDone(d0);
    saveMenuCheck({ emp: who.id, kind: r.kind, items }).then((x) => {
      if (x.ok) { vibrate(passed ? "success" : "light"); setDone({ ...d0, saving: false, seal: x.seal || null });
        setRes((cur) => cur && { ...cur, people: cur.people.map((p) => (p.id === who.id ? { ...p, seal: x.seal || p.seal, last: { at: Date.now(), kind: r.kind, score, passed, items } } : p)) }); }
      else setDone({ ...d0, saving: false, error: x.error });
    });
  };
  const retrySave = () => { if (!done) return; const d0 = { ...done, saving: true, error: "" }; setDone(d0);
    saveMenuCheck({ emp: who.id, kind: done.kind, items: done.items }).then((x) => setDone(x.ok ? { ...d0, saving: false, seal: x.seal || null } : { ...d0, saving: false, error: x.error })); };

  const btn = (main) => ({ padding: "12px 14px", borderRadius: 14, fontFamily: "Georgia, serif", fontSize: 15, cursor: "pointer", flex: 1, minWidth: 0,
    border: `1px solid ${main ? gold : line}`, background: main ? (a11y ? pcolor("rgba(139,106,48,0.16)") : pcolor("rgba(200,169,110,0.18)")) : "transparent", color: text });
  const card = { ...T.modCard, margin: "0 0 9px", flexDirection: "column", alignItems: "stretch", gap: 6 };

  // ── идёт проверка ──
  if (run && who) {
    const d = run.set[run.i], q = run.qs[run.i][run.j];
    const total = run.qs.reduce((s, x) => s + x.length, 0), at = run.qs.slice(0, run.i).reduce((s, x) => s + x.length, 0) + run.j;
    return (
      <div style={T.screen} className="sa-screen" data-mc-run={run.kind}>
        {Head(MC_KIND_NAMES[run.kind])}
        <div style={{ padding: "8px 16px 100px" }}>
          <div style={{ fontSize: 13, color: sub, margin: "2px 2px 10px" }} data-mc-progress={at + 1 + "/" + total}>
            {who.name} · блюдо {run.i + 1} из {run.set.length} · вопрос {run.j + 1} из {run.qs[run.i].length}
          </div>
          <div style={{ height: 4, borderRadius: 2, background: line, overflow: "hidden", marginBottom: 14 }}>
            <div style={{ width: Math.round(((at) / total) * 100) + "%", height: "100%", background: gold, transition: "width .25s" }} /></div>
          <div className="sa-card" data-lens-card="" style={{ ...card, padding: "16px 16px 14px", gap: 10 }}>
            <div style={{ ...labelStyle(13), color: gold }}>{d.name}{d.stop ? " · в стопе" : ""}</div>
            <div data-mc-q="" style={{ fontFamily: "Georgia, serif", fontSize: 20, lineHeight: 1.35, color: text }}>{q.q}</div>
            <div style={{ borderTop: `1px dashed ${line}`, paddingTop: 10 }}>
              <div style={{ fontSize: 12, color: sub, marginBottom: 3 }}>Что должно прозвучать</div>
              <div data-mc-a="" style={{ fontSize: 15, lineHeight: 1.5, color: text }}>{q.a}</div>
            </div>
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
            {MC_MARKS.map((m) => (
              <button key={m.v} type="button" className="sa-btn" data-lens-btn={m.v === 2 ? "main" : "soft"} data-mc-mark={m.v} onClick={() => mark(m.v)}
                style={{ ...btn(m.v === 2), color: m.v === 0 ? red : text }}>{m.label}</button>))}
          </div>
          <p style={{ fontSize: 12.5, color: sub, lineHeight: 1.5, margin: "12px 2px 0" }}>Спрашивай своими словами. «Частично»: назвал не всё или с подсказкой.</p>
        </div>
      </div>);
  }

  // ── итог ──
  if (done && who) {
    const miss = done.items.filter(itemMissed);
    const st = done.seal ? sealState(done.seal, dishes) : null;
    return (
      <div style={T.screen} className="sa-screen" data-mc-done={done.passed ? "pass" : "fail"}>
        {Head("Итог проверки")}
        <div style={{ padding: "12px 16px 100px" }}>
          <div className="sa-card" data-lens-card="" style={{ ...card, alignItems: "center", textAlign: "center", padding: "20px 16px", gap: 8 }}>
            <div style={{ fontSize: 13, color: sub }}>{who.name} · {MC_KIND_NAMES[done.kind].toLowerCase()}</div>
            <div data-mc-score={done.score} style={{ fontFamily: "Georgia, serif", fontSize: 44, color: done.passed ? green : red, lineHeight: 1.1 }}>{done.score}%</div>
            <div style={{ fontSize: 15, color: text }}>{done.passed ? (done.kind === "check" ? "Сдано. Печать шефа поставлена" : "Сдано") : "Не сдано: нужно " + MC_PASS + "%"}</div>
            {st && st.has && done.kind !== "pass" ? <div data-mc-seal="" style={{ fontSize: 13, color: gold }}>{sealLine(st)}</div> : null}
          </div>
          {miss.length ? (
            <div style={{ margin: "6px 2px 12px" }}>
              <div style={{ ...labelStyle(13), color: gold, marginBottom: 4 }}>Повторить</div>
              <div data-mc-miss={miss.length} style={{ fontSize: 14, color: text, lineHeight: 1.55 }}>{miss.map((it) => it.name).join(", ")}</div>
            </div>) : null}
          {done.saving ? <p role="status" style={{ fontSize: 13, color: sub }}>Сохраняю…</p> : null}
          {done.error ? (
            <div role="status" data-mc-err={done.error} style={{ fontSize: 13.5, color: red, margin: "6px 2px 10px" }}>
              Не сохранилось: {kitchenErr(done.error)} <button type="button" className="sa-btn" data-mc-retry="" onClick={retrySave} style={{ ...btn(false), flex: "none", padding: "6px 12px", marginLeft: 6 }}>Ещё раз</button>
            </div>) : null}
          <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
            <button type="button" className="sa-btn" data-lens-btn="soft" data-mc-next="" disabled={done.saving} onClick={() => { setDone(null); setWho(null); }} style={btn(false)}>Другой человек</button>
            {onExit ? <button type="button" className="sa-btn" data-lens-btn="main" data-mc-exit="" disabled={done.saving} onClick={onExit} style={btn(true)}>Готово</button> : null}
          </div>
        </div>
      </div>);
  }

  // ── что спросить у человека ──
  if (who) {
    const st = sealState(who.seal, dishes);
    const food = kitchenDishes(dishes);
    const opt = (k, title, subtitle, onPick, n) => (
      <div key={k} className="sa-card" data-lens-card="" data-mc-kind={k} role="button" tabIndex={0} onClick={onPick} {...onActivate(onPick)} style={{ ...card, cursor: "pointer" }}>
        <div style={{ ...T.modTitle, whiteSpace: "normal" }}>{title}{n != null ? <span style={{ color: gold }}> · {n}</span> : null}</div>
        <div style={{ ...T.modSub, whiteSpace: "normal" }}>{subtitle}</div>
      </div>);
    return (
      <div style={T.screen} className="sa-screen" data-mc-setup="">
        {Head(who.name)}
        <div style={{ padding: "8px 16px 100px" }}>
          <p style={{ fontSize: 13.5, color: sub, lineHeight: 1.55, margin: "4px 2px 12px" }}>{st.has ? sealLine(st) + (st.need.length ? ". " + needLine(st.need.length) : "") : "Печати шефа ещё нет."}</p>
          {opt("check", "По меню", "Новинки и слабые блюда первыми, остальное вперемешку. До трёх вопросов на блюдо, минут десять. Сдал: печать шефа.", () => start(who, "check"), Math.min(CHECK_SIZE, food.length))}
          {st.has && st.need.length ? opt("novelty", "Новинки после печати", st.need.map((d) => d.name).slice(0, 4).join(", ") + (st.need.length > 4 ? "…" : ""), () => start(who, "novelty"), st.need.length) : null}
          {opt("pass", "Одно блюдо", "До трёх вопросов по блюду, как с раздачи", () => setPickDish((v) => !v))}
          {pickDish ? (
            <div data-mc-dishes="" style={{ margin: "0 0 12px" }}>
              {food.map((d) => (
                <div key={d.id} data-mc-dish={d.id} role="button" tabIndex={0} onClick={() => start(who, "pass", d.id)} {...onActivate(() => start(who, "pass", d.id))}
                  style={{ padding: "10px 4px", borderBottom: `1px dashed ${line}`, fontSize: 14.5, color: text, cursor: "pointer" }}>{d.name}{d.cat ? <span style={{ color: sub, fontSize: 12.5 }}> · {d.cat}</span> : null}</div>))}
            </div>) : null}
        </div>
      </div>);
  }

  // ── кого проверить ──
  return (
    <div style={T.screen} className="sa-screen" data-mc-people="">
      {Head(startDish != null ? "Спросить по блюду" : "Проверка по меню")}
      <div style={{ padding: "8px 16px 100px" }}>
        {err ? <p data-mc-error={err} style={{ fontSize: 14, lineHeight: 1.6, color: sub, marginTop: 24 }}>{kitchenErr(err)}</p> : null}
        {!err && !res ? <SkelCards a11y={!!a11y} rows={4} h={58} style={{ padding: "8px 0 24px" }} /> : null}
        {res ? (
          <>
            <p style={{ fontSize: 13.5, color: sub, lineHeight: 1.55, margin: "4px 2px 12px" }}>
              {can ? (startDish != null ? "Кого спросить? До трёх вопросов по блюду, ответ видишь ты." : "Спрашиваешь вслух, отмечаешь ответ. " + MC_PASS + "% и выше: сдано, а по меню ещё и печать шефа.")
                : "Проверяет кухня: шеф или су-шеф. Здесь видно, у кого печать и как прошла последняя проверка."}</p>
            {people.length ? people.map((p) => {
              const st = sealState(p.seal, dishes);
              const last = p.last;
              const tap = can ? () => choose(p) : null;
              return (
                <div key={p.id} className="sa-card" data-lens-card="" data-mc-person={p.id} role={can ? "button" : undefined} tabIndex={can ? 0 : undefined}
                  onClick={tap || undefined} {...(tap ? onActivate(tap) : {})} style={{ ...card, cursor: can ? "pointer" : "default" }}>
                  <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                    <div style={{ ...T.modTitle, flex: 1, minWidth: 0, whiteSpace: "normal" }}>{p.name || "Сотрудник"}</div>
                    <span style={{ fontSize: 12, color: sub, whiteSpace: "nowrap" }}>{positionLabel(p.pos)}</span>
                  </div>
                  <div data-mc-seal-line="" style={{ ...T.modSub, whiteSpace: "normal", color: st.has ? (st.need.length ? gold : green) : sub }}>
                    {st.has ? sealLine(st) + (st.need.length ? " · " + needLine(st.need.length).toLowerCase() : "") : "Печати нет"}</div>
                  {last ? <div style={{ fontSize: 12, color: sub }}>Последняя: {MC_KIND_NAMES[last.kind] ? MC_KIND_NAMES[last.kind].toLowerCase() : ""}, {last.score}%{last.passed ? "" : ", не сдано"} · {fmtDay(last.at)}</div> : null}
                </div>);
            }) : <p style={{ fontSize: 13.5, color: sub, margin: "0 2px 12px" }}>В заведении пока некого проверять.</p>}
          </>) : null}
      </div>
    </div>);
}
