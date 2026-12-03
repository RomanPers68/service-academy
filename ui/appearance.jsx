// ui/appearance.jsx — v236 (Доп. 562): «Внешний вид» — сотрудник настраивает приложение под себя.
// Владелец (03.12): «Я думал про то, что бы сотрудник под себя настраивал». Решено: цвет из готовых палитр (поверх
// стиля заведения, этап 3), вид «Линза» или прежний, дальше — размер текста и блоки главной.
// Цвет: золото интерфейса меняется на выбранный оттенок (lib/palette.js), яркость та же — контраст не меняется.
// Медали, треки, вино, смены и шкала настроения остаются своими: это смысл, а не украшение.
// Смена цвета — перезапуск (стили собираются при запуске): образец показывает выбранный цвет заранее, «Применить»
// перезапускает и возвращает сюда же (sessionStorage sa_reopen, App.jsx). Вид — сразу, без перезапуска.
import { bigText } from "../lib/textsize.js";   // v237 (Доп. 563): размер текста — отдельно от темы (lib/textsize.js)
import React from "react";
import { PALETTES, paletteId, toneOf, setPalette, SAMPLE, pcolor, pcss } from "../lib/palette.js";
import { LOOKS, setHomeLook } from "../lib/home-look";
import { vibrate, onActivate } from "../lib/utils";
import { GOLD, GOLD_INK, labelStyle } from "./tokens";

export const REOPEN_KEY = "sa_reopen";
// "#RRGGBB" + прозрачность → rgba(): кромки и подложки образца
const rgba = (hex, a) => { const v = /^#([0-9A-Fa-f]{6})/.exec(hex || ""); if (!v) return hex; const n = parseInt(v[1], 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };

const LOOK_TEXT = {
  lens: { name: "Линза", sub: "стекло и мягкий свет" },
  now: { name: "Классика", sub: "плоские кнопки, без стекла" },
};

/** Переключатель из двух-трёх вариантов (тема, размер текста, вид): выбранный — залит цветом приложения. */
function Seg({ light, label, opts, value, onPick, sub }) {
  const gold = light ? GOLD_INK : GOLD;
  const line = light ? pcolor("rgba(139,106,48,0.18)") : "rgba(255,255,255,0.08)";
  return (
    <div role="radiogroup" aria-label={label} data-ql-seg={label} style={{ display: "flex", flex: 1, minWidth: 0, padding: 3, borderRadius: 999,
      background: light ? pcolor("rgba(139,106,48,0.08)") : "rgba(255,255,255,0.05)", boxShadow: "inset 0 0 0 1px " + line }}>
      {opts.map(([v, lab]) => { const on = v === value; return (
        <button key={v} type="button" role="radio" aria-checked={on} data-ql={label + ":" + v} onClick={() => { if (!on && onPick) { vibrate("light"); onPick(v); } }}
          style={{ flex: 1, minWidth: 0, padding: "7px 6px", borderRadius: 999, border: "none", cursor: "pointer", fontFamily: "Georgia, serif", fontSize: bigText() ? 14 : 13, whiteSpace: "nowrap",
            color: on ? (light ? "#FFF8E8" : "#1A1008") : sub, fontWeight: on ? "bold" : "normal",
            background: on ? (light ? gold : pcss("linear-gradient(180deg,#E4C88C,#C8A96E)")) : "transparent", transition: "background .2s, color .2s" }}>{lab}</button>); })}
    </div>);
}
const THEME_OPTS = [["dark", "Тёмная"], ["light", "Светлая"]], TEXT_OPTS = [["normal", "Обычный"], ["big", "Крупный"]], LOOK_OPTS = [["lens", "Линза"], ["now", "Классика"]];

/** Кружок палитры: цвет акцента в этой теме, у выбранного — галочка. */
function Swatch({ id, light, on, size = 30 }) {
  const base = light ? SAMPLE.light : SAMPLE.dark;
  const c = toneOf(id, base.accent), hi = toneOf(id, base.hi);
  return (
    <span aria-hidden="true" style={{ position: "relative", width: size, height: size, borderRadius: "50%", flexShrink: 0, display: "inline-flex", alignItems: "center", justifyContent: "center",
      background: `radial-gradient(circle at 34% 30%, ${rgba(light ? "#FFFFFF" : hi, light ? 0.55 : 0.85)}, ${c} 58%, ${c})`,
      boxShadow: `inset 0 0 0 1px ${rgba(light ? "#000000" : "#FFFFFF", light ? 0.12 : 0.18)}, 0 2px 6px rgba(0,0,0,${light ? 0.12 : 0.35})` }}>
      {on ? <svg width={size * 0.5} height={size * 0.5} viewBox="0 0 24 24" fill="none" stroke={light ? "#FFFFFF" : "#1A1008"} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg> : null}
    </span>
  );
}

/** Образец: как выглядят подпись, полоса и кнопка в выбранном цвете (только свои стили — линза текущего цвета не трогает). */
function Sample({ id, light }) {
  const base = light ? SAMPLE.light : SAMPLE.dark;
  const acc = toneOf(id, base.accent), fill = toneOf(id, base.fill);
  const ink = light ? "#2A1F0E" : "#EFE4C8", sub = light ? "#6B5B40" : "#B5A78A";
  return (
    <div data-appear-sample={id} style={{ marginTop: 12, padding: "12px 14px", borderRadius: 16,
      background: light ? "rgba(255,255,255,0.55)" : "rgba(255,255,255,0.035)", border: "1px solid " + (light ? "rgba(60,45,20,0.12)" : "rgba(255,255,255,0.09)") }}>
      <div style={{ ...labelStyle(bigText() ? 13.5 : 12.5), color: acc }}>Сегодня · четверг</div>
      <div style={{ fontFamily: "Georgia, serif", fontSize: bigText() ? 17 : 16, color: ink, marginTop: 3 }}>День · 12:00–20:00</div>
      <div style={{ height: 4, borderRadius: 2, marginTop: 10, background: light ? rgba(fill, 0.18) : "rgba(255,255,255,0.08)", overflow: "hidden" }}>
        <div style={{ width: "62%", height: "100%", borderRadius: 2, background: fill }} />
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginTop: 11 }}>
        <span style={{ color: sub, fontSize: bigText() ? 13.5 : 12.5 }}>5 из 8 уроков</span>
        <span style={{ padding: "7px 16px", borderRadius: 999, fontFamily: "Georgia, serif", fontSize: bigText() ? 14 : 13, fontWeight: "bold", color: acc,
          background: rgba(fill, light ? 0.12 : 0.14), boxShadow: `inset 0 0 0 1px ${rgba(fill, light ? 0.45 : 0.5)}` }}>Продолжить ›</span>
      </div>
    </div>
  );
}

export function AppearanceScreen({ T, a11y = false, look = "lens", big = false, onA11y = null, onBig = null, onBack }) {
  const light = !!a11y;
  const cur = paletteId();
  const [picked, setPicked] = React.useState(cur);
  const gold = light ? GOLD_INK : GOLD;
  const line = light ? pcolor("rgba(139,106,48,0.18)") : "rgba(255,255,255,0.08)";
  const pickedName = (PALETTES.find((p) => p.id === picked) || {}).name || "";
  const apply = () => {
    vibrate("light");
    try { sessionStorage.setItem(REOPEN_KEY, "appearance"); } catch (e) {}
    setPalette(picked);
  };
  const pickLook = (v) => { if (v === look) return; vibrate("light"); setHomeLook(v); };
  const optBase = { display: "flex", flexDirection: "column", alignItems: "center", gap: 7, padding: "11px 4px 9px", borderRadius: 14, cursor: "pointer",
    background: "transparent", fontFamily: "Georgia, serif", WebkitTapHighlightColor: "transparent", minWidth: 0 };
  return (
    <div style={T.screen} className="sa-screen" data-appearance="">
      <div style={T.lessHead}>
        <button className="sa-hit" style={T.backBtn2} data-lens="back" aria-label="Вернуться" onClick={onBack}>‹</button>
        <div style={T.lessHeadTitle}>Внешний вид</div>
      </div>
      <div style={{ flex: 1, padding: "16px 18px 24px" }}>
        {/* ── v237 (Доп. 563): тема и размер текста — отдельно, меняются сразу ── */}
        {onA11y || onBig ? (
          <div data-lens-card="" data-appear="text" style={{ ...T.modCard, display: "block", padding: "12px 14px 12px", marginBottom: 12 }}>
            <div style={{ ...labelStyle(bigText() ? 14 : 13), color: gold }}>Тема и текст</div>
            <div style={{ ...T.modSub, whiteSpace: "normal", marginTop: 4, lineHeight: 1.5 }}>Светлая тема и крупный текст в любом сочетании, меняются сразу.</div>
            {onA11y ? (
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 12 }}>
                <span style={{ width: 56, flexShrink: 0, ...labelStyle(bigText() ? 14 : 13), color: T.modSub.color }}>Тема</span>
                <Seg light={light} label="Тема" opts={THEME_OPTS} value={light ? "light" : "dark"} onPick={(v) => onA11y(v === "light")} sub={T.modSub.color} />
              </div>) : null}
            {onBig ? (
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 10 }}>
                <span style={{ width: 56, flexShrink: 0, ...labelStyle(bigText() ? 14 : 13), color: T.modSub.color }}>Текст</span>
                <Seg light={light} label="Размер текста" opts={TEXT_OPTS} value={big ? "big" : "normal"} onPick={(v) => onBig(v === "big")} sub={T.modSub.color} />
              </div>) : null}
          </div>) : null}

        {/* ── цвет приложения ── */}
        <div data-lens-card="" data-appear="color" style={{ ...T.modCard, display: "block", padding: "12px 14px 14px", marginBottom: 12 }}>
          <div style={{ ...labelStyle(bigText() ? 14 : 13), color: gold }}>Цвет приложения</div>
          <div style={{ ...T.modSub, whiteSpace: "normal", marginTop: 4, lineHeight: 1.5 }}>
            Меняется цвет кнопок, подписей и полос. Медали, треки, вино и смены в графике остаются своими.
          </div>
          <div role="radiogroup" aria-label="Цвет приложения" style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8, marginTop: 12 }}>
            {PALETTES.map((p) => {
              const on = p.id === picked;
              const edge = toneOf(p.id, (light ? SAMPLE.light : SAMPLE.dark).fill);
              const choose = () => { if (!on) { vibrate("light"); setPicked(p.id); } };
              return (
                <div key={p.id} data-palette={p.id} data-on={on ? "1" : undefined} role="radio" aria-checked={on} aria-label={p.name + (p.id === cur ? ", сейчас" : "")}
                  tabIndex={0} onClick={choose} onKeyDown={onActivate(choose).onKeyDown}
                  style={{ ...optBase, border: "1px solid " + (on ? rgba(edge, light ? 0.75 : 0.8) : line),
                    background: on ? rgba(edge, light ? 0.1 : 0.1) : "transparent" }}>
                  <Swatch id={p.id} light={light} on={on} />
                  <span style={{ fontSize: bigText() ? 13.5 : 12.5, lineHeight: 1.2, color: on ? T.modTitle.color : T.modSub.color, textAlign: "center", maxWidth: "100%" }}>{p.name}</span>
                </div>
              );
            })}
          </div>
          <Sample id={picked} light={light} />
          {picked !== cur ? (
            <div data-appear-apply="" className="sa-fast" style={{ marginTop: 12 }}>
              <div style={{ ...T.modSub, whiteSpace: "normal", lineHeight: 1.5, marginBottom: 10 }}>
                Приложение перезапустится в цвете «{pickedName}». Это пара секунд, всё сохранится.
              </div>
              <div style={{ display: "flex", gap: 10 }}>
                <button className="sa-btn" data-lens-btn="soft" onClick={() => { vibrate("light"); setPicked(cur); }}
                  style={{ flex: 1, padding: "12px", borderRadius: 14, border: "1px solid " + line, background: "transparent", color: T.modSub.color, fontSize: bigText() ? 15 : 14, fontFamily: "Georgia, serif", cursor: "pointer" }}>
                  Оставить
                </button>
                <button className="sa-btn" data-lens-btn="main" onClick={apply}
                  style={{ flex: 1, padding: "12px", borderRadius: 14, border: "none", background: gold, color: light ? "#FFF8E8" : "#1A1008", fontSize: bigText() ? 15 : 14, fontWeight: "bold", fontFamily: "Georgia, serif", cursor: "pointer" }}>
                  Применить
                </button>
              </div>
            </div>
          ) : null}
        </div>

        {/* ── вид: «Линза» или прежний ── */}
        <div data-lens-card="" data-appear="look" style={{ ...T.modCard, display: "block", padding: "12px 14px 14px", marginBottom: 12 }}>
          <div style={{ ...labelStyle(bigText() ? 14 : 13), color: gold }}>Вид</div>
          <div style={{ ...T.modSub, whiteSpace: "normal", marginTop: 4, lineHeight: 1.5 }}>Меняется сразу, на всех экранах.</div>
          <div role="radiogroup" aria-label="Вид приложения" style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 8, marginTop: 12 }}>
            {["lens", "now"].filter((v) => LOOKS.includes(v)).map((v) => {
              const on = v === look;
              const pick = () => pickLook(v);
              return (
                <div key={v} data-look-opt={v} data-on={on ? "1" : undefined} role="radio" aria-checked={on} aria-label={LOOK_TEXT[v].name}
                  tabIndex={0} onClick={pick} onKeyDown={onActivate(pick).onKeyDown}
                  style={{ ...optBase, flexDirection: "row", gap: 10, padding: "11px 10px", alignItems: "center", textAlign: "left",
                    border: "1px solid " + (on ? rgba(gold, 0.75) : line), background: on ? rgba(gold, 0.08) : "transparent" }}>
                  <LookGlyph kind={v} gold={gold} light={light} />
                  <span style={{ minWidth: 0 }}>
                    <span style={{ display: "block", fontSize: bigText() ? 15 : 14, color: on ? T.modTitle.color : T.modSub.color }}>{LOOK_TEXT[v].name}</span>
                    <span style={{ display: "block", fontSize: bigText() ? 13 : 12, color: T.modSub.color, marginTop: 2, lineHeight: 1.3 }}>{LOOK_TEXT[v].sub}</span>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Значок вида: «Линза» — стеклянный кружок с ободком и кольцом, «Классика» — плоский кружок с рамкой. */
function LookGlyph({ kind, gold, light }) {
  const s = 30;
  if (kind === "lens") {
    return (
      <span aria-hidden="true" style={{ position: "relative", width: s, height: s, borderRadius: "50%", flexShrink: 0,
        background: `radial-gradient(circle at 35% 28%, ${light ? "rgba(255,255,255,0.9)" : "rgba(255,255,255,0.22)"}, ${rgba(gold, light ? 0.16 : 0.14)} 62%)`,
        boxShadow: `inset 0 0 0 1px ${rgba(gold, 0.55)}, inset 0 0 10px ${rgba(gold, 0.22)}, 0 0 0 3px ${rgba(gold, 0.16)}` }} />
    );
  }
  return <span aria-hidden="true" style={{ width: s, height: s, borderRadius: "50%", flexShrink: 0, border: "1.5px solid " + rgba(gold, 0.7), boxSizing: "border-box" }} />;
}
