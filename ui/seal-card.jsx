// ui/seal-card.jsx — v247 (Доп. 573): «Печать шефа» у сотрудника — на вкладке «Я».
// Владелец (04.12) из предложенного — «Берем все»: «Сдал проверку по меню — в профиле печать «Принято шефом» с его
// именем и датой. Вышла новинка — печать надо подтвердить только по ней». Здесь: печать (кто и когда), какие
// новинки подтвердить у шефа и, если последняя проверка не сдана, что повторить. Нет этапа 84 или проверок ещё не
// было — карточки нет.
import { pcolor } from "../lib/palette.js";
import React from "react";
import { vibrate } from "../lib/utils";
import { labelStyle } from "./tokens";
import { menuDishesFromStorage } from "../lib/menu-dishes.js";
import { sealState, sealLine, itemMissed, MC_PASS } from "../lib/kitchen.js";
import { mySeal } from "../lib/kitchen-api.js";
import { bsurf } from "../lib/backdrop.js";   // v250 (Доп. 576): плотный тёплый фон — под графит и чёрный

export function SealCard({ a11y, restaurant, onMenu = null }) {
  const [res, setRes] = React.useState(null);
  React.useEffect(() => {
    let alive = true;
    mySeal().then((r) => { if (alive && r.ok) setRes(r); });
    return () => { alive = false; };
  }, []);
  return <SealView a11y={a11y} res={res} dishes={res ? menuDishesFromStorage(restaurant) : []} onMenu={onMenu} />;
}

/** Сама карточка: res — ответ menu_seal_me ({ seal, last }), dishes — меню заведения (новинки после печати) */
export function SealView({ a11y, res, dishes = [], onMenu = null }) {
  if (!res || (!res.seal && !res.last)) return null;
  const st = sealState(res.seal, dishes);
  const last = res.last && !res.last.passed ? res.last : null;
  const miss = last ? (last.items || []).filter(itemMissed).map((it) => it.name).filter(Boolean) : [];
  const gold = a11y ? pcolor("#7A5D2A") : pcolor("#D2A85A");
  const text = a11y ? "#2A1F0E" : "#EFE4C8", sub = a11y ? "#6B5B40" : "#B5A78A";
  const ring = a11y ? pcolor("rgba(139,106,48,0.5)") : pcolor("rgba(214,178,102,0.55)");
  return (
    <div data-seal-card={st.has ? (st.need.length ? "need" : "ok") : "none"} data-lens-card="" style={{ margin: "0 0 12px", padding: "13px 14px", borderRadius: 18, display: "flex", gap: 12,
      alignItems: "flex-start", fontFamily: "Georgia, serif", background: a11y ? "rgba(255,252,244,0.8)" : bsurf("rgba(30,24,14,0.6)"), border: "1px solid " + (a11y ? pcolor("rgba(139,106,48,0.28)") : pcolor("rgba(214,178,102,0.22)")) }}>
      {/* печать: круг с двойным кольцом и колпаком */}
      <span aria-hidden="true" style={{ width: 46, height: 46, flexShrink: 0, borderRadius: "50%", border: "2px solid " + ring, boxShadow: "inset 0 0 0 3px transparent, inset 0 0 0 4px " + ring,
        display: "inline-flex", alignItems: "center", justifyContent: "center", opacity: st.has ? 1 : 0.45, transform: "rotate(-8deg)" }}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={gold} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M7 14.5h10v4.5H7z" /><path d="M7 14.5C4.6 14.2 3.5 12.4 3.9 10.6c.4-1.8 2.3-2.8 4-2.2C8.4 6.4 10 5 12 5s3.6 1.4 4.1 3.4c1.7-.6 3.6.4 4 2.2.4 1.8-.7 3.6-3.1 3.9" />
        </svg>
      </span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ ...labelStyle(13), color: gold }}>Печать шефа</div>
        <div data-seal-line="" style={{ fontSize: 14.5, color: text, lineHeight: 1.45, marginTop: 2 }}>{st.has ? sealLine(st) : "Ещё нет: шеф проверит тебя по меню, с " + MC_PASS + "% ставит печать."}</div>
        {st.has && st.need.length ? <div data-seal-need={st.need.length} style={{ fontSize: 13, color: sub, lineHeight: 1.45, marginTop: 4 }}>
          Новинки после печати, подтверди у шефа: {st.need.slice(0, 3).map((d) => d.name).join(", ")}{st.need.length > 3 ? " и ещё " + (st.need.length - 3) : ""}</div> : null}
        {last ? <div data-seal-last={last.score} style={{ fontSize: 13, color: sub, lineHeight: 1.45, marginTop: 4 }}>
          Последняя проверка: {last.score}%.{miss.length ? " Повторить: " + miss.slice(0, 4).join(", ") + (miss.length > 4 ? "…" : "") : ""}</div> : null}
        {onMenu && (last || (st.has && st.need.length)) ? <button type="button" data-seal-menu="" onClick={() => { vibrate("light"); onMenu(); }}
          style={{ marginTop: 8, border: "1px solid " + ring, borderRadius: 999, padding: "6px 14px", background: "transparent", color: text, fontFamily: "Georgia, serif", fontSize: 13.5, cursor: "pointer" }}>Открыть меню</button> : null}
      </div>
    </div>);
}
