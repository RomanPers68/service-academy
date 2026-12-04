// ui/appear-sheet.jsx — v250 (Доп. 576): шторка раздела «Внешнего вида». Владелец: «Давай подумаем как теперь это все
// сделать более удобно и красиво» — «Да, запускай». Экран стал коротким списком («Цвет · Золото», «Вид · Линза»…),
// а настройки раздела выезжают снизу: сверху в шторке мини-примерка, ниже переключатели. Закрыть — «Готово», тап
// по затемнению, смахнуть вниз за шапку или Esc. В спокойном режиме и при «уменьшить движение» — без анимации.
import React from "react";
import { createPortal } from "react-dom";
import { homeBarPx } from "./viewport";
import { sheetDark } from "../lib/backdrop.js";
import { pcolor } from "../lib/palette.js";
import { labelStyle, GOLD, GOLD_INK } from "./tokens";
import { tsize } from "../lib/textsize.js";
import { calmOn } from "../lib/motion.js";

export const SHEET_KEY = "sa_reopen_sheet";   // какую шторку открыть после перезапуска (смена цвета)

const quiet = () => {
  try { if (calmOn()) return true; } catch (e) {}
  try { return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); } catch (e) { return false; }
};

/** Шторка: id — какой раздел (data-appear-sheet), title — заголовок, top — мини-примерка с пояснением (не листается),
 *  children — настройки (листаются), padBottom — запас снизу (под плашку «Применить»). */
export function AppearSheet({ id, title, light, onClose, top = null, padBottom = 0, children }) {
  const [shut, setShut] = React.useState(false);
  const [dy, setDy] = React.useState(0);
  const panel = React.useRef(null), pull = React.useRef(null), timer = React.useRef(0);
  const c = light
    ? { bg: "linear-gradient(180deg,#FFF9EC,#F4E8CD)", base: "#F7EEDB", edge: pcolor("rgba(139,106,48,0.42)"), veil: "rgba(70,52,24,0.42)", grab: pcolor("rgba(90,67,27,0.28)") }
    : { ...sheetDark(), edge: pcolor("rgba(214,178,102,0.45)"), veil: "rgba(8,6,3,0.66)", grab: "rgba(255,248,232,0.26)" };
  const gold = light ? GOLD_INK : GOLD;
  const close = () => {
    if (shut) return;
    if (quiet()) { onClose(); return; }
    setShut(true); clearTimeout(timer.current); timer.current = setTimeout(onClose, 210);
  };
  React.useEffect(() => () => clearTimeout(timer.current), []);
  React.useEffect(() => {
    try { if (panel.current) panel.current.focus({ preventScroll: true }); } catch (e) {}
    const esc = (e) => { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  // смахнуть вниз за шапку: шторка едет за пальцем; дальше 70 px — закрыть, иначе обратно
  const down = (e) => { if (e.button != null && e.button > 0) return; if (e.target.closest && e.target.closest("button")) return;
    pull.current = { pid: e.pointerId, y0: e.clientY }; try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) {} };
  const move = (e) => { const p = pull.current; if (!p || p.pid !== e.pointerId) return; setDy(Math.max(0, e.clientY - p.y0)); };
  const up = (e) => { const p = pull.current; if (!p || p.pid !== e.pointerId) return; pull.current = null; const d = Math.max(0, e.clientY - p.y0); if (d > 70) close(); else setDy(0); };
  const cancel = () => { pull.current = null; setDy(0); };
  const node = (
    <div data-appear-sheet={id} style={{ position: "fixed", inset: 0, zIndex: 70 }}>
      <div data-appear-veil="" onClick={close} className="sa-ap-veil sa-drag"
        style={{ position: "absolute", inset: 0, background: c.veil, opacity: shut ? 0 : 1, transition: "opacity .2s ease", touchAction: "none" }} />
      <div ref={panel} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} data-lens-card="" data-lens-float="" className="sa-ap-sheet"
        style={{ position: "absolute", left: 0, right: 0, bottom: 0, margin: "0 auto", maxWidth: 560, display: "flex", flexDirection: "column", outline: "none",
          borderRadius: "22px 22px 0 0", backgroundColor: c.base, backgroundImage: c.bg, border: "1px solid " + c.edge, borderBottom: 0,
          boxShadow: "0 -12px 40px rgba(0,0,0,0.45)", fontFamily: "Georgia, serif",
          transform: shut ? "translateY(100%)" : dy ? "translateY(" + dy + "px)" : "none", transition: pull.current ? "none" : "transform .21s cubic-bezier(.2,.8,.2,1)" }}>
        <div data-sheet-head="" className="sa-drag" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={cancel}
          style={{ flexShrink: 0, padding: "8px 16px 10px", touchAction: "none", cursor: "grab" }}>
          <div aria-hidden="true" style={{ width: 40, height: 5, borderRadius: 3, background: c.grab, margin: "0 auto 8px" }} />
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ ...labelStyle(tsize(15, 16)), color: gold, flex: 1, minWidth: 0 }}>{title}</div>
            <button type="button" data-sheet-done="" onClick={close}
              style={{ border: "none", background: "transparent", padding: "6px 2px 6px 10px", color: gold, fontFamily: "Georgia, serif", fontSize: tsize(15, 16), fontWeight: "bold", cursor: "pointer" }}>
              Готово
            </button>
          </div>
        </div>
        {top ? <div data-sheet-top="" style={{ flexShrink: 0, padding: "0 16px 12px" }}>{top}</div> : null}
        <div data-sheet-body="" style={{ flex: 1, minHeight: 0, overflowY: "auto", overscrollBehavior: "contain", WebkitOverflowScrolling: "touch",
          padding: "2px 16px " + (18 + homeBarPx() + padBottom) + "px", borderTop: "1px solid " + c.edge.replace(/[\d.]+\)$/, "0.25)") }}>
          {children}
        </div>
      </div>
    </div>);
  // без документа (проверки на сервере) — на месте, иначе — поверх всего, в body
  const host = typeof document !== "undefined" && document.body && document.body.nodeType === 1 ? document.body : null;
  return host ? createPortal(node, host) : node;
}
