// ui/kitchen-home.jsx — v247 (Доп. 573): главная кухни. У шефа и су-шефа вместо уроков — «Кухня».
// Владелец (04.12): «дать доступ к приложению Шефу/Су-Шефу, что бы они заходили проверяли меню и по нему проверяли
// сотрудников». Из предложенного — «Берем все, и у Шефа/Су-шефа одинаковые права». Здесь, сверху вниз:
//   • стоп-лист сегодня и «Изменить» (редактор меню — права кухни на сервере: этап 84);
//   • дегустация: блюдо и время на сегодня; после неё каждому вопросы по блюду (ui/taste-card.jsx);
//   • слабые блюда: где зал ошибается на проверках и не уверен в «Знаю?» — «Разобрать на брифинге» (фокус смены);
//   • печать шефа: у скольких есть и кому подтвердить новинки.
// Разделы (проверить зал, меню, как команда знает меню) — пунктами HubScreen в App.jsx.
import { pcolor } from "../lib/palette.js";
import React from "react";
import { rpc, saToken, rpcMissing } from "../lib/supabase";
import { vibrate } from "../lib/utils";
import { labelStyle } from "./tokens";
import { menuDishesFromStorage } from "../lib/menu-dishes.js";
import { stopsOnPhone, refreshStops } from "../lib/menu-stops.js";
import { plural } from "../lib/menu-repeat.js";
import { kitchenWeak, sealState, kitchenDishes, nextTasteTime, validTime, tasteState, TASTE_MAX } from "../lib/kitchen.js";
import { kitchenPeople, setTaste, kitchenErr } from "../lib/kitchen-api.js";

export function KitchenHero({ T, a11y, profile, onCheck = null, onEditor = null }) {
  const rest = (profile && profile.restaurant) || "";
  const [dishes, setDishes] = React.useState(() => menuDishesFromStorage(rest));
  const [stops, setStops] = React.useState(() => stopsOnPhone(rest));
  const [res, setRes] = React.useState(null);       // kitchen_people
  const [err, setErr] = React.useState("");
  const [know, setKnow] = React.useState(null);     // menu_know_team
  const [focus, setFocus] = React.useState([]);
  const [busy, setBusy] = React.useState("");
  const [msg, setMsg] = React.useState("");
  const [form, setForm] = React.useState(null);     // { dish, time }
  const gold = a11y ? pcolor("#7A5D2A") : pcolor("#D2A85A");
  const text = (T.modTitle && T.modTitle.color) || (a11y ? "#2A1F0E" : "#EFE4C8");
  const sub = (T.modSub && T.modSub.color) || (a11y ? "#6B5B40" : pcolor("#9C8760"));
  const line = a11y ? pcolor("rgba(139,106,48,0.28)") : pcolor("rgba(214,178,102,0.22)");
  React.useEffect(() => {
    let alive = true;
    const re = () => { if (!alive) return; setDishes(menuDishesFromStorage(rest)); setStops(stopsOnPhone(rest)); };
    refreshStops(rest).then((ch) => { if (ch) re(); }).catch(() => {});
    kitchenPeople().then((r) => { if (!alive) return; if (r.ok) setRes(r); else setErr(r.error); });
    rpc("menu_know_team", { p_token: saToken(), p_restaurant: rest }).then((r) => {
      if (!alive || rpcMissing(r) || !r || !r.ok) return;
      setKnow(r); setFocus(Array.isArray(r.focus) ? r.focus : []);
    }).catch(() => {});
    return () => { alive = false; };
  }, [rest]);

  const food = kitchenDishes(dishes);
  const weak = res ? kitchenWeak(res.misses, know, dishes) : [];
  const tastes = res && Array.isArray(res.tastes) ? res.tastes : [];
  const people = res && Array.isArray(res.people) ? res.people : [];
  const sealed = people.filter((p) => sealState(p.seal, dishes).has);
  const needN = people.filter((p) => { const st = sealState(p.seal, dishes); return st.has && st.need.length; }).length;
  const onBrief = (id) => focus.some((f) => f.kind === "brief" && String(f.id) === String(id));
  const brief = (r) => {
    if (busy) return;
    const want = !onBrief(r.id);
    setBusy("brief:" + r.id); setMsg("");
    rpc("menu_focus_set", { p_token: saToken(), p_kind: "brief", p_id: r.id, p_name: r.name, p_on: want, p_note: r.line || "" }).then((x) => {
      setBusy("");
      if (x && x.ok) { setFocus(Array.isArray(x.focus) ? x.focus : []); vibrate(want ? "success" : "light");
        setMsg(want ? "«" + r.name + "» на брифинге сегодня и завтра: состав и аллергены для каждого." : "«" + r.name + "» убрано с брифинга."); }
      else setMsg(x && x.error === "too_many" ? "На брифинге уже пять блюд. Сними одно и попробуй снова." : kitchenErr(rpcMissing(x) ? "missing" : x && x.error));
    }).catch(() => { setBusy(""); setMsg(kitchenErr("net")); });
  };
  const newFirst = food.slice().sort((a, b) => (b.isNew ? Number(b.addedAt) || 1 : 0) - (a.isNew ? Number(a.addedAt) || 1 : 0));
  const openForm = () => { vibrate("light"); setMsg(""); setForm({ dish: newFirst[0] ? String(newFirst[0].id) : "", time: nextTasteTime() }); };
  const saveTaste = () => {
    if (!form || !form.dish || !validTime(form.time) || busy) return;
    const d = food.find((x) => String(x.id) === form.dish);
    setBusy("taste");
    setTaste({ dish: form.dish, name: d ? d.name : "", time: form.time, on: true }).then((x) => {
      setBusy("");
      if (x.ok) { vibrate("success"); setRes((cur) => cur && { ...cur, tastes: x.tastes || [] }); setForm(null);
        setMsg("Дегустация в " + form.time + ". Команда увидит её на главной и в брифинге, а после получит вопросы по блюду."); }
      else setMsg(kitchenErr(x.error));
    });
  };
  const offTaste = (t) => {
    if (busy) return;
    setBusy("taste:" + t.id);
    setTaste({ dish: t.id, on: false }).then((x) => { setBusy(""); if (x.ok) { vibrate("light"); setRes((cur) => cur && { ...cur, tastes: x.tastes || [] }); } else setMsg(kitchenErr(x.error)); });
  };
  const card = { ...T.modCard, margin: "0 0 10px", flexDirection: "column", alignItems: "stretch", gap: 8 };
  const chip = (act) => ({ padding: "6px 11px", borderRadius: 999, fontFamily: "Georgia, serif", fontSize: 12.5, cursor: "pointer", whiteSpace: "nowrap",
    border: `1px solid ${act ? gold : line}`, background: act ? (a11y ? pcolor("rgba(139,106,48,0.18)") : pcolor("rgba(200,169,110,0.2)")) : "transparent", color: act ? text : sub });
  const field = { fontFamily: "Georgia, serif", fontSize: 16, color: text, background: a11y ? "rgba(255,255,255,0.6)" : "rgba(255,255,255,0.06)",
    border: `1px solid ${line}`, borderRadius: 10, padding: "8px 10px", minWidth: 0, boxSizing: "border-box" };
  const head = (t, extra = null) => <div style={{ display: "flex", alignItems: "center", gap: 8 }}><div style={{ ...labelStyle(13.5), color: gold, flex: 1 }}>{t}</div>{extra}</div>;

  return (
    <div data-kitchen-hero="" style={{ marginBottom: 6 }}>
      {/* стоп-лист */}
      <div className="sa-card" data-lens-card="" data-kitchen-stop={stops.length} style={card}>
        {head("Стоп-лист сегодня", onEditor ? <button type="button" className="sa-btn" data-lens-btn="soft" data-kitchen-edit="" onClick={() => { vibrate("light"); onEditor(); }} style={chip(false)}>Изменить</button> : null)}
        <div style={{ fontSize: 14.5, color: text, lineHeight: 1.5 }}>{stops.length
          ? stops.slice(0, 4).map((x) => x.name).join(", ") + (stops.length > 4 ? " и ещё " + (stops.length - 4) : "")
          : "Всё в меню, в стопе ничего."}</div>
      </div>
      {/* дегустация */}
      <div className="sa-card" data-lens-card="" data-kitchen-taste={tastes.length} style={card}>
        {head("Дегустация", !form && tastes.length < TASTE_MAX && food.length ? <button type="button" className="sa-btn" data-lens-btn="soft" data-kitchen-taste-add="" onClick={openForm} style={chip(false)}>Назначить</button> : null)}
        {tastes.length ? tastes.map((t) => (
          <div key={t.id} data-kitchen-taste-row={t.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "4px 0", borderTop: `1px dashed ${line}` }}>
            <span style={{ fontFamily: "Georgia, serif", fontSize: 17, color: gold, minWidth: 48 }}>{t.at}</span>
            <span style={{ flex: 1, minWidth: 0, fontSize: 14.5, color: text }}>{t.name}<span style={{ display: "block", fontSize: 12, color: sub }}>
              {t.n ? "ответили на вопросы: " + t.n : tasteState(t) === "after" ? "вопросы по блюду уже у команды, ответов пока нет" : "вопросы по блюду придут команде после " + t.at}</span></span>
            <button type="button" className="sa-btn" data-lens-btn="soft" data-kitchen-taste-off={t.id} disabled={!!busy} onClick={() => offTaste(t)} style={chip(false)}>Снять</button>
          </div>)) : !form ? <div style={{ fontSize: 13.5, color: sub, lineHeight: 1.5 }}>Новое блюдо в меню? Назначь дегустацию: команда увидит время на главной и в брифинге, а после получит вопросы по блюду.</div> : null}
        {form ? (
          <div data-kitchen-taste-form="" style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
            <select aria-label="Блюдо" data-kitchen-taste-dish="" value={form.dish} onChange={(e) => setForm({ ...form, dish: e.target.value })} style={{ ...field, flex: "1 1 180px" }}>
              {newFirst.map((d) => <option key={d.id} value={String(d.id)}>{d.isNew ? "Новинка: " : ""}{d.name}</option>)}
            </select>
            <input type="time" aria-label="Время" data-kitchen-taste-time="" value={form.time} step={300} onChange={(e) => setForm({ ...form, time: e.target.value })} style={{ ...field, width: 110 }} />
            <button type="button" className="sa-btn" data-lens-btn="main" data-kitchen-taste-save="" disabled={busy === "taste" || !validTime(form.time)} onClick={saveTaste} style={chip(true)}>Назначить</button>
            <button type="button" className="sa-btn" data-lens-btn="soft" onClick={() => setForm(null)} style={chip(false)}>Отмена</button>
          </div>) : null}
      </div>
      {/* слабые блюда */}
      <div className="sa-card" data-lens-card="" data-kitchen-weak={weak.length} style={card}>
        {head("Где зал путается")}
        {err ? <div data-kitchen-err={err} style={{ fontSize: 13.5, color: sub }}>{kitchenErr(err)}</div>
          : !res ? <div style={{ fontSize: 13.5, color: sub }}>Собираю…</div>
          : weak.length ? weak.map((r) => (
            <div key={r.id} data-kitchen-weak-dish={r.id} style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "4px 10px", padding: "4px 0", borderTop: `1px dashed ${line}` }}>
              {/* узкий экран или крупный текст — кнопка уходит под название, а не сжимает его в столбик */}
              <span style={{ flex: "1 1 150px", minWidth: 0, fontSize: 14.5, color: text }}>{r.name}<span style={{ display: "block", fontSize: 12, color: sub }}>{r.line}</span></span>
              <button type="button" className="sa-btn" data-lens-btn="soft" aria-pressed={onBrief(r.id)} data-kitchen-brief={r.id} disabled={!!busy} onClick={() => brief(r)} style={{ ...chip(onBrief(r.id)), marginLeft: "auto" }}>
                {onBrief(r.id) ? "На брифинге" : "Разобрать на брифинге"}</button>
            </div>))
          : <div style={{ fontSize: 13.5, color: sub, lineHeight: 1.5 }}>Пока не видно: проверь зал по меню, и здесь появятся блюда, где ошибаются чаще.</div>}
      </div>
      {/* печать шефа */}
      {res && people.length ? (
        <div className="sa-card" data-lens-card="" data-kitchen-seals={sealed.length + "/" + people.length} role={onCheck ? "button" : undefined} tabIndex={onCheck ? 0 : undefined}
          onClick={onCheck ? () => { vibrate("light"); onCheck(); } : undefined} style={{ ...card, cursor: onCheck ? "pointer" : "default" }}>
          {head("Печать шефа")}
          <div style={{ fontSize: 14.5, color: text, lineHeight: 1.5 }}>С печатью {sealed.length} из {people.length}
            {needN ? <span style={{ color: gold }}> · {needN} {plural(needN, "человеку", "людям", "людям")} подтвердить новинки</span> : null}</div>
        </div>) : null}
      {msg ? <p role="status" data-kitchen-msg="" style={{ fontSize: 13, lineHeight: 1.5, color: text, margin: "2px 4px 10px" }}>{msg}</p> : null}
    </div>);
}
