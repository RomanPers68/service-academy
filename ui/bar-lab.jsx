import { pcolor, pcss } from "../lib/palette.js";   // v236 (Доп. 562): цвета в палитре сотрудника (lib/palette.js)
import React from "react";
import { onActivate, vibrate } from "../lib/utils";
import { GOLD, labelStyle } from "./tokens";
import { Sign } from "./signs";   // v75 (Доп. 388): лёд и гарниш в цепочке шагов — значками вместо ❄ ✿
import { COCKTAILS } from "../data/cocktails";
import { buildScenario, checkAction, loadMastery, saveMastery, recordRun, tierOf, TIER_LABEL, MASTERY_LABEL, dailyPick, rushOrders, GLASS_RU, GARNISH_RU, TOOLS, jiggerFor } from "../lib/bar-lab";
import { emitActivity } from "../lib/activity";
import { frostOf } from "./home-hubs";
import { readBarcard, cachedShared, houseCocktails, isFullCocktail } from "../lib/deck-extras";
import { CocktailArt, VesselArt } from "./cocktail-art";
import { report as reportAch } from "../lib/achievements";
import { useHintOnce, HintBubble } from "./widgets";
import { hintsFor } from "../data/hints";
import { pluralGen } from "../lib/ru-num";   // v165 (Доп. 490): слово при числе
import { useViewport, useColumn } from "./viewport";   // v54 (Доп. 367): телефон лёжа — сцена слева, полки справа
import { bsurf } from "../lib/backdrop.js";   // v250 (Доп. 576): плотный тёплый фон — под графит и чёрный

// ── Дополнение 208: «Сборка руками» — тренажёр, от которого не оторваться ─────
// Станция внизу: стекло · лёд · ингредиенты · инструмент · гарниш. Тап — действие,
// бокал наполняется слоями. «С подсказкой» — следующий шаг подсвечен и объяснён;
// «По памяти» — тишина, ошибка = «вылил», заново. Мастерство → золотая печать на карточке.

const ICE_RU = { cube: "Кубики", crushed: "Краш", none: "Без льда" };
const GLASS_SHORT = { rocks: "Рокс", highball: "Хайбол", martini: "Купе", sour: "Сауэр", flute: "Флюте", hurricane: "Харрикейн", shot: "Шот", irish: "Айриш", margarita: "Маргарита", red: "Винный" };
// Доп. 209: живая станция — струя, лёд, шейк, стир, «вылил», печать
const FX_CSS = pcss`
@keyframes saLabPour { 0% { transform: scaleY(0); opacity: 0 } 15% { opacity: 1 } 85% { transform: scaleY(1); opacity: 1 } 100% { opacity: 0 } }
@keyframes saLabDrop { 0% { transform: translateY(-46px) rotate(-12deg); opacity: 0 } 60% { transform: translateY(2px) rotate(4deg); opacity: 1 } 80% { transform: translateY(-3px) } 100% { transform: translateY(0) } }
@keyframes saLabShake { 0%,100% { transform: translate(0,0) rotate(0) } 20% { transform: translate(-6px,-4px) rotate(-8deg) } 40% { transform: translate(6px,3px) rotate(7deg) } 60% { transform: translate(-5px,2px) rotate(-6deg) } 80% { transform: translate(4px,-3px) rotate(5deg) } }
@keyframes saLabStir { from { transform: rotate(0) } to { transform: rotate(360deg) } }
@keyframes saLabMuddle { 0%,100% { transform: translateY(0) } 50% { transform: translateY(7px) } }
@keyframes saLabSpill { 0% { transform: rotate(0) } 30% { transform: rotate(-32deg) translate(-6px,4px) } 100% { transform: rotate(-38deg) translate(-8px,8px); opacity: .55 } }
@keyframes saLabSplash { 0% { transform: translate(0,0) scale(1); opacity: 1 } 100% { transform: translate(var(--dx), var(--dy)) scale(.4); opacity: 0 } }
@keyframes saLabGlow { 0% { box-shadow: 0 0 0 0 rgba(214,178,102,0) } 40% { box-shadow: 0 0 34px 6px rgba(214,178,102,.45) } 100% { box-shadow: 0 0 0 0 rgba(214,178,102,0) } }
@keyframes saLabStamp { 0% { transform: scale(2.2) rotate(-18deg); opacity: 0 } 60% { transform: scale(.92) rotate(-8deg); opacity: 1 } 100% { transform: scale(1) rotate(-10deg); opacity: 1 } }
@keyframes saLabSpark { 0% { transform: translate(0,0) scale(0); opacity: 1 } 100% { transform: translate(var(--dx), var(--dy)) scale(1); opacity: 0 } }
@keyframes saLabIn { from { opacity: 0; transform: translateY(8px) } to { opacity: 1; transform: none } }
@keyframes saLabLift { 0% { transform: translateY(0) rotate(0) } 35% { transform: translateY(-26px) rotate(-38deg) } 70% { transform: translateY(-26px) rotate(-38deg) } 100% { transform: translateY(0) rotate(0) } }
@keyframes saLabScoop { 0% { transform: translateY(0) rotate(0) } 40% { transform: translateY(-18px) rotate(-30deg) } 100% { transform: translateY(0) rotate(0) } }
.sa-lab-lift { animation: saLabLift 1.05s cubic-bezier(.3,.9,.4,1) ; transform-origin: 50% 90%; z-index: 2 }
.sa-lab-scoop { animation: saLabScoop .6s ease-in-out; transform-origin: 50% 90% }
@keyframes saLabStreamIn { to { stroke-dashoffset: 0 } }
@keyframes saLabBubble { 0% { transform: translateY(0) scale(.6); opacity: 0 } 20% { opacity: .9 } 100% { transform: translateY(-46px) scale(1.1); opacity: 0 } }
@keyframes saLabBob { 0%,100% { transform: translateY(0) rotate(0) } 50% { transform: translateY(-1.5px) rotate(2deg) } }
@keyframes saLabTwinkle { 0%,100% { opacity: .25 } 50% { opacity: .9 } }
@keyframes saLabJigger { 0% { transform: translate(-50%,-10px) rotate(0); opacity: 0 } 15% { opacity: 1 } 55% { transform: translate(-50%,0) rotate(0) } 85% { transform: translate(-30%,6px) rotate(-70deg) } 100% { transform: translate(-30%,6px) rotate(-70deg); opacity: 0 } }
@keyframes saLabJiggerFill { from { height: 0 } to { height: var(--h) } }
@keyframes saLabDrip { 0% { transform: translateY(0); opacity: .9 } 100% { transform: translateY(70px); opacity: 0 } }
@keyframes saLabTicket { from { transform: translateY(-14px) rotate(-3deg); opacity: 0 } to { transform: translateY(0) rotate(-1.5deg); opacity: 1 } }
@keyframes saLabServe { 0% { transform: translateY(0) } 40% { transform: translateY(-8px) } 100% { transform: translateY(0) } }
@keyframes saLabFrost { 0% { opacity: 0 } 25% { opacity: .85 } 70% { opacity: .55 } 100% { opacity: 0 } }
@keyframes saLabPulse { 0%,100% { transform: scale(1); opacity: .9 } 50% { transform: scale(1.25); opacity: 1 } }
.sa-lab-in { animation: saLabIn .32s cubic-bezier(.16,1,.3,1) backwards }
.sa-lab-bottle:active { transform: scale(.94); transition-delay: 70ms }
`;
function LabStyle() { return <style>{FX_CSS}</style>; }
const TOOL_ICON = { shake: "⇅", stir: "↻", strain: "◒", muddle: "⌇", blend: "✱", layer: "≡", swizzle: "∿" };

// ── Бокал: простые контуры в языке витражей; жидкость — по объёму, цвет — смесь добавленного
export const GLASS_PATH = {
  rocks: "M22 30 H98 L94 108 H26 Z", highball: "M34 14 H86 L84 112 H36 Z", martini: "M14 22 L60 74 L106 22 Z M60 74 V102 M40 106 H80",
  sour: "M30 26 Q28 74 60 78 Q92 74 90 26 Z M60 78 V102 M40 106 H80", flute: "M42 14 Q40 70 60 76 Q80 70 78 14 Z M60 76 V104 M42 108 H78",
  hurricane: "M36 14 Q30 50 52 64 Q30 84 36 108 H84 Q90 84 68 64 Q90 50 84 14 Z", shot: "M40 40 H80 L76 108 H44 Z",
  irish: "M32 26 H88 Q92 70 74 82 V100 H46 V82 Q28 70 32 26 Z", margarita: "M20 30 H100 L80 60 Q72 68 60 68 Q48 68 40 60 Z M60 68 V102 M40 106 H80", red: "M28 24 Q24 72 60 78 Q96 72 92 24 Z M60 78 V104 M40 108 H80",
};
export const LIQ_BOX = { rocks: [26, 34, 68, 72], highball: [37, 18, 46, 92], martini: [22, 26, 76, 44], sour: [32, 30, 56, 44], flute: [44, 20, 32, 52], hurricane: [38, 20, 44, 84], shot: [42, 44, 36, 60], irish: [34, 30, 52, 50], margarita: [24, 34, 72, 30], red: [30, 28, 60, 46] };
export const ING_COLOR = (name) => {
  const n = name.toLowerCase();
  if (/кампари|апероль|гренадин|клюкв|вишн|клубн|малин/.test(n)) return "#C4483A";
  if (/апельсин|манго|персик|ананас/.test(n)) return pcolor("#E2A63A");
  if (/лайм|мят|мидори|базилик|дын/.test(n)) return "#9BC77A";
  if (/кюрасао|блю/.test(n)) return "#5AA7D8";
  if (/кофе|кола|калуа|тёмн|темн|бурбон|виски|коньяк|бренди|вермут красн|ангостур/.test(n)) return "#6E3E1C";
  if (/слив|молок|бейлис|кокос|белок/.test(n)) return "#EFE4C8";
  if (/содов|тоник|вода|лимонад|игрист|просекко|шампан|энергет/.test(n)) return "#DDE7EA";
  if (/лимон|сироп|мёд|мед|сахар/.test(n)) return pcolor("#E8D27A");
  return pcolor("#D6B266");
};
const mix = (cols) => { if (!cols.length) return pcolor("#D6B266"); const rgb = cols.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))); const avg = [0, 1, 2].map(k => Math.round(rgb.reduce((a, c) => a + c[k], 0) / rgb.length)); return "#" + avg.map(v => v.toString(16).padStart(2, "0")).join(""); };

function GlassView({ glass, fill, colors, ice, garnish, shake, a11y, spilled, layers, floatColor, bubbles, served }) {
  const path = GLASS_PATH[glass] || GLASS_PATH.rocks; const box = LIQ_BOX[glass] || LIQ_BOX.rocks;
  const line = a11y ? pcolor("#7A5D2A") : GOLD; const liq = mix(colors);
  const [x, y, w, h] = box; const lh = Math.min(1, fill) * h;
  // Доп. 220: слоистые коктейли — полосы по порядку; флоат — тонкий слой сверху; пузырьки; лёд покачивается; краш искрится
  const total = layers && layers.length ? layers.reduce((a, l) => a + l.ml, 0) || 1 : 1;
  let acc = 0;
  // v230 (Доп. 556): «xMidYEnd» браузер не знает (ошибка в консоли, обход тем) — прижать к низу: xMidYMax
  return (
    <svg viewBox="0 0 120 134" width="100%" height="100%" preserveAspectRatio="xMidYMax meet" style={{ filter: shake ? "blur(0.6px)" : "none", transform: spilled ? "rotate(-28deg) translateY(10px)" : shake ? "rotate(-3deg)" : "none", transition: "transform .35s cubic-bezier(.3,1.4,.4,1)", overflow: "visible" }}>
      <defs><clipPath id={"gl-" + glass}><path d={path.split(" M")[0]} /></clipPath>
        <radialGradient id="sa-spot" cx="50%" cy="0%" r="80%"><stop offset="0%" stopColor={pcolor("rgba(255,236,190,0.35)")} /><stop offset="100%" stopColor={pcolor("rgba(255,236,190,0)")} /></radialGradient>
        <linearGradient id="sa-glassbody" x1="0" x2="1"><stop offset="0" stopColor="rgba(255,255,255,0.16)" /><stop offset="0.35" stopColor="rgba(255,255,255,0.03)" /><stop offset="0.7" stopColor="rgba(255,255,255,0.02)" /><stop offset="1" stopColor="rgba(255,255,255,0.14)" /></linearGradient>
        <linearGradient id={"sa-liq-" + glass} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="rgba(255,255,255,0.28)" /><stop offset="0.25" stopColor="rgba(255,255,255,0)" /><stop offset="1" stopColor="rgba(0,0,0,0.28)" /></linearGradient>
        <linearGradient id="sa-refl" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="white" stopOpacity="0.75" /><stop offset="1" stopColor="white" stopOpacity="0" /></linearGradient>
        <mask id={"sa-reflm-" + glass}><rect x="0" y="112" width="120" height="22" fill={`url(#sa-refl)`} /></mask></defs>
      {/* Доп. 227: отражение в стойке — перевёрнутая копия, гаснет книзу */}
      {!spilled && !served && <g mask={`url(#sa-reflm-${glass})`} opacity="0.55"><g transform="translate(0 220) scale(1 -1)">
        {lh > 0 && <rect x={x} y={y + h - lh} width={w} height={lh} fill={liq} opacity="0.7" clipPath={`url(#gl-${glass})`} />}
        <path d={path.split(" M")[0]} fill="url(#sa-glassbody)" stroke={line} strokeWidth="1.2" opacity="0.6" />
      </g></g>}
      {served && <><ellipse cx="60" cy="114" rx="34" ry="5" fill="rgba(0,0,0,0.45)" /><ellipse cx="60" cy="112" rx="30" ry="4" fill="#3A2C10" stroke={line} strokeWidth="1" /><rect x="0" y="0" width="120" height="120" fill="url(#sa-spot)" /></>}
      <path d={path.split(" M")[0]} fill="url(#sa-glassbody)" />
      <g clipPath={`url(#gl-${glass})`}>
        {!spilled && layers && layers.length > 0 ? layers.map((l, i) => { const lhh = (l.ml / total) * lh; const yy = y + h - (acc + l.ml) / total * lh; acc += l.ml; return <rect key={i} x={x} y={yy} width={w} height={lhh} fill={l.color} opacity="0.9" style={{ transition: "y .4s ease, height .4s ease" }} />; })
          : !spilled && lh > 0 && <><rect x={x} y={y + h - lh} width={w} height={lh} fill={liq} opacity="0.85" style={{ transition: "y .4s ease, height .4s ease" }} /><rect x={x} y={y + h - lh} width={w} height={lh} fill={`url(#sa-liq-${glass})`} style={{ transition: "y .4s ease, height .4s ease" }} /><ellipse cx={x + w / 2} cy={y + h - lh} rx={w / 2} ry="2.6" fill="rgba(255,255,255,0.22)" style={{ transition: "cy .4s ease" }} /></>}
        {!spilled && floatColor && lh > 0 && <rect x={x} y={y + h - lh} width={w} height={Math.max(6, lh * 0.18)} fill={floatColor} opacity="0.95" />}
        {!spilled && ice === "cube" && [0, 1, 2].map(i => <rect key={i} x={x + 6 + i * (w / 3.2)} y={y + h - lh - 2 + i * 6} width={w / 4} height={w / 4} rx="3" fill="rgba(255,255,255,0.35)" stroke="rgba(255,255,255,0.6)" strokeWidth="1" style={{ animation: lh > 0 ? `saLabBob ${2.4 + i * 0.5}s ease-in-out infinite` : "none", transformOrigin: "center" }} />)}
        {!spilled && ice === "crushed" && Array.from({ length: 14 }).map((_, i) => <circle key={i} cx={x + 6 + (i * 37) % w} cy={y + 8 + (i * 23) % (h - 12)} r="3.5" fill="rgba(255,255,255,0.45)" style={{ animation: `saLabTwinkle ${1.6 + (i % 4) * 0.4}s ease-in-out ${i * 0.13}s infinite` }} />)}
        {!spilled && bubbles && lh > 0 && Array.from({ length: 9 }).map((_, i) => <circle key={i} cx={x + 6 + (i * 31) % (w - 8)} cy={y + h - 4} r={1.2 + (i % 3) * 0.6} fill="rgba(255,255,255,0.75)" style={{ animation: `saLabBubble ${1.4 + (i % 3) * 0.5}s ease-out ${i * 0.17}s infinite` }} />)}
      </g>
      <path d={path} fill="none" stroke={line} strokeWidth="2" strokeLinejoin="round" />
      <path d={path.split(" M")[0]} fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="1" strokeDasharray="14 200" strokeDashoffset="-6" strokeLinecap="round" />
      {garnish && garnish !== "none" && <g transform="translate(88 18)" style={{ animation: served ? "saLabBob 3s ease-in-out infinite" : "none" }}><circle r="8" fill={garnish === "cherry" ? "#C4483A" : garnish === "olive" || garnish === "mint" ? "#7FA05A" : garnish === "cream" ? "#EFE4C8" : pcolor("#E2A63A")} stroke={line} strokeWidth="1.2" /></g>}
    </svg>
  );
}
// Доп. 220: джиггер — наполняется до метки и опрокидывается в сосуд
function Jigger({ amount, color, gold }) {
  const frac = Math.min(1, amount / 60);
  return (
    <div style={{ position: "absolute", left: "50%", top: -6, width: 34, height: 44, animation: "saLabJigger 1s ease-in-out forwards", transformOrigin: "60% 90%", zIndex: 3 }}>
      <svg viewBox="0 0 34 44" width="34" height="44">
        <defs><clipPath id="jg"><path d="M4 2h26l-10 20 10 20H4l10-20z" /></clipPath></defs>
        <rect x="4" y={42 - 18 * frac} width="26" height={18 * frac} fill={color} clipPath="url(#jg)" opacity="0.9" />
        <path d="M4 2h26l-10 20 10 20H4l10-20z" fill="rgba(220,220,230,0.12)" stroke={gold} strokeWidth="1.5" />
        <path d="M6 30h22" stroke={gold} strokeWidth="0.8" opacity="0.6" />
      </svg>
      <div style={{ position: "absolute", top: -12, left: 0, right: 0, textAlign: "center", fontSize: 10.5, letterSpacing: 1, color: gold, fontFamily: "monospace" }}>{amount} мл</div>
    </div>
  );
}
// Доп. 220: струя с изгибом и каплями
function Stream({ color, from, to, curved, w = 224, h = 176 }) {
  const d = curved ? `M${from[0]} ${from[1]} Q ${(from[0] + to[0]) / 2 + 12} ${(from[1] + to[1]) / 2} ${to[0]} ${to[1]}` : `M${from[0]} ${from[1]} L${to[0]} ${to[1]}`;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h} style={{ position: "absolute", left: 0, top: 0, pointerEvents: "none", overflow: "visible" }}>
      <path d={d} stroke={color} strokeWidth="5" strokeLinecap="round" fill="none" opacity="0.9" style={{ strokeDasharray: 200, strokeDashoffset: 200, animation: "saLabStreamIn .6s ease-out forwards" }} />
      {[0, 1, 2].map(i => <circle key={i} cx={to[0] + (i - 1) * 6} cy={to[1] - 6} r="2.6" fill={color} style={{ animation: `saLabDrip .5s ${0.45 + i * 0.08}s ease-in forwards`, opacity: 0 }} />)}
    </svg>
  );
}

// Доп. 219: форма бутылки по типу продукта
export function bottleKind(name) {
  const n = String(name || "").toLowerCase().replace(/ё/g, "е");
  if (/ангостур|биттер|табаско|вустер|острый соус/.test(n)) return "dasher";
  if (/сироп|мед\b|медов|гренадин|оржа/.test(n)) return "syrup";
  if (/сок|морс|пюре|сливк|молок|кокос|эспрессо|кофе|вода\b/.test(n)) return "jug";
  if (/содов|тоник|кола|лимонад|спрайт|имбирн|энергет|газиров/.test(n)) return "soda";
  if (/шампан|просекко|игрист/.test(n)) return "champagne";
  if (/вино|вермут/.test(n)) return "wine";
  if (/ликер|куантро|трипл|кампари|апероль|крем де|бейлис|драмбуи|мараскино|кюрасао|самбука|абсент|мидори|калуа|гран марнье|амаретто|кассис|мюр|виолет|персиков|дынн/.test(n)) return "liqueur";
  if (/джин|водка|текила|кашас|ром\b|виски|бурбон|скотч|коньяк|бренди/.test(n)) return "spirit";
  return "fresh"; // мята, лайм, сахар, соль, белок, ягоды…
}
const BOTTLE_PATHS = {
  spirit:   { d: "M17 2h10v11l4 5v40a4 4 0 0 1-4 4H17a4 4 0 0 1-4-4V18l4-5z", liq: [13, 22, 18, 40], label: [13, 34, 18, 12] },
  liqueur:  { d: "M18 2h8v10c7 3 9 8 9 14v32a4 4 0 0 1-4 4H13a4 4 0 0 1-4-4V26c0-6 2-11 9-14z", liq: [9, 24, 26, 38], label: [9, 36, 26, 12] },
  wine:     { d: "M19 2h6v14c5 2 6 6 6 10v32a4 4 0 0 1-4 4H17a4 4 0 0 1-4-4V26c0-4 1-8 6-10z", liq: [13, 26, 18, 36], label: [13, 38, 18, 12] },
  champagne:{ d: "M19 2h6v12c6 3 7 8 7 13v31a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4V27c0-5 1-10 7-13z", liq: [12, 26, 20, 36], label: [12, 38, 20, 12] },
  soda:     { d: "M18 2h8v9l3 4v43a4 4 0 0 1-4 4H19a4 4 0 0 1-4-4V15l3-4z", liq: [15, 18, 14, 44], label: [15, 32, 14, 10] },
  syrup:    { d: "M20 2h4l2 7v8c4 2 5 6 5 10v31a4 4 0 0 1-4 4H17a4 4 0 0 1-4-4V27c0-4 1-8 5-10V9z", liq: [13, 26, 18, 36], label: [13, 38, 18, 12] },
  dasher:   { d: "M20 8h4v6c4 1 6 4 6 8v34a3 3 0 0 1-3 3H17a3 3 0 0 1-3-3V22c0-4 2-7 6-8z", liq: [14, 22, 16, 37], label: [14, 34, 16, 10] },
  jug:      { d: "M10 14h22l2 4v40a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4V18zM32 22h6v14h-6", liq: [8, 22, 26, 40], label: [8, 40, 26, 10] },
  fresh:    { d: "M8 30a14 14 0 0 1 28 0v22a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4z", liq: [8, 30, 28, 26], label: [8, 44, 28, 10] },
};
function Bottle({ color, label, on, dim, ghost, gold, a11y, onClick, delay = 0, lifting }) {
  const kind = bottleKind(label); const sh = BOTTLE_PATHS[kind] || BOTTLE_PATHS.spirit;
  const text = a11y ? "#2A1F0E" : "#EFE4C8";
  const short = String(label).replace(/\s*\(.*?\)/g, "").split(" ").slice(0, 2).join(" ");
  return (
    <div className={"sa-lab-in sa-lab-bottle" + (lifting ? " sa-lab-lift" : "")} onClick={onClick} {...onActivate(onClick)} style={{ animationDelay: lifting ? "0ms" : `${delay}ms`, width: 78, flexShrink: 0, cursor: "pointer", opacity: dim ? 0.42 : 1, textAlign: "center", transition: "transform .12s" }}>
      <div style={{ width: 52, height: 73, margin: "0 auto 5px", position: "relative", filter: "drop-shadow(0 4px 4px rgba(0,0,0,.35))" }}>
        {on && <div style={{ position: "absolute", left: -8, right: -8, bottom: -4, height: 12, borderRadius: "50%", background: "radial-gradient(ellipse at center, rgba(214,178,102,.55), rgba(214,178,102,0) 70%)", animation: "saLabPulse 1.4s ease-in-out infinite" }} />}
        <svg viewBox="0 0 44 62" width="52" height="73">
          <defs><clipPath id={"bt-" + kind}><path d={sh.d} /></clipPath></defs>
          <path d={sh.d} fill={a11y ? "rgba(255,255,255,0.6)" : "rgba(255,255,255,0.06)"} stroke={on ? gold : (a11y ? "#7A5D2A" : "rgba(255,255,255,0.28)")} strokeWidth={on ? 1.6 : 1} />
          {!ghost && <rect x={sh.liq[0]} y={sh.liq[1]} width={sh.liq[2]} height={sh.liq[3]} fill={color} opacity="0.9" clipPath={`url(#bt-${kind})`} />}
          {kind === "soda" && [0, 1, 2, 3].map(i => <circle key={i} cx={19 + (i * 5) % 8} cy={50 - i * 9} r="1.3" fill="rgba(255,255,255,0.7)" clipPath={`url(#bt-${kind})`} />)}
          {kind === "fresh" && <path d="M14 30c4-6 12-6 16 0" stroke="rgba(255,255,255,0.35)" strokeWidth="1.2" fill="none" />}
          <rect x={sh.label[0] + 1} y={sh.label[1]} width={sh.label[2] - 2} height={sh.label[3]} rx="1.5" fill={on ? "#E4C88C" : (a11y ? "rgba(255,252,240,0.95)" : "rgba(238,228,200,0.92)")} stroke={on ? gold : "none"} strokeWidth="0.8" />
          <text x="22" y={sh.label[1] + sh.label[3] * 0.72} textAnchor="middle" fontSize={Math.min(5.2, (sh.label[2] - 3) / Math.max(4, short.length) * 1.9)} fontFamily="Georgia, serif" fill="#2A1F0E">{short.length > 14 ? short.slice(0, 13) + "…" : short}</text>
          <path d={`M${sh.liq[0] + 2} ${sh.liq[1] + 4} v${sh.liq[3] - 8}`} stroke="rgba(255,255,255,0.35)" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
        {dim && <div style={{ position: "absolute", right: -2, top: -2, width: 18, height: 18, borderRadius: 9, background: "#5DBB8A", color: "#fff", fontSize: 10.5, display: "flex", alignItems: "center", justifyContent: "center" }}>✓</div>}
      </div>
      <div style={{ fontSize: 11, lineHeight: 1.2, color: on ? gold : text, height: 27, overflow: "hidden" }}>{label}</div>
    </div>
  );
}
function Item({ icon, label, on, gold, a11y, onClick, delay = 0, wide }) {
  const text = a11y ? "#2A1F0E" : "#EFE4C8";
  return (
    <div className="sa-lab-in sa-lab-bottle" onClick={onClick} {...onActivate(onClick)} style={{ animationDelay: `${delay}ms`, minWidth: wide ? 88 : 64, flexShrink: 0, cursor: "pointer", textAlign: "center", transition: "transform .12s" }}>
      <div style={{ width: 54, height: 54, margin: "0 auto 5px", borderRadius: 14, display: "flex", alignItems: "center", justifyContent: "center", border: `1px solid ${on ? gold : (a11y ? pcolor("#7A5D2A55") : "rgba(255,255,255,0.14)")}`, background: on ? pcss("radial-gradient(circle at 50% 60%, rgba(214,178,102,0.34), rgba(214,178,102,0.08) 70%)") : (a11y ? "rgba(255,255,255,0.45)" : "rgba(255,248,230,0.05)"), boxShadow: on ? pcss`inset 0 0 0 1.5px ${gold}, inset 0 0 12px rgba(214,178,102,.5)` : "none", animation: on ? "saLabPulse 1.6s ease-in-out infinite" : "none" }}>{icon}</div>
      <div style={{ fontSize: 11, lineHeight: 1.2, color: on ? gold : text, height: 26, overflow: "hidden" }}>{label}</div>
    </div>
  );
}
const GlassIcon = ({ glass, a11y }) => <div style={{ width: 34, height: 34 }}><GlassView glass={glass} fill={0} colors={[]} a11y={a11y} /></div>;
const ToolIcon = ({ id, gold }) => <span style={{ fontSize: 21, color: gold, lineHeight: 1 }}>{TOOL_ICON[id] || "•"}</span>;
const GarnishIcon = ({ id }) => <span style={{ width: 18, height: 18, borderRadius: 9, display: "inline-block", background: id === "cherry" ? "#C4483A" : id === "olive" || id === "mint" ? "#7FA05A" : id === "cream" ? "#EFE4C8" : id === "salt" ? "#F2F3F7" : id === "onion" ? "#E8E4D0" : pcolor("#E2A63A"), border: "1px solid rgba(255,255,255,0.35)" }} />;
const IceIcon = ({ id, gold }) => <span style={{ fontSize: 21, color: gold }}>{id === "cube" ? "▢" : id === "crushed" ? "∴" : "∅"}</span>;

// Доп. 219: сосуд на сцене — в него льётся, в нём лёд, он дрожит; при стрейне переливается в бокал
function VesselView({ kind, fill, colors, ice, a11y, shake, tilt }) {
  const line = a11y ? pcolor("#7A5D2A") : GOLD; const liq = mix(colors);
  const shapes = {
    shaker: { d: "M38 8h44l-6 30v58a6 6 0 0 1-6 6H50a6 6 0 0 1-6-6V38z M40 8h40v-6H40z", box: [46, 40, 28, 60], cap: true },
    mixing: { d: "M36 12h48v86a6 6 0 0 1-6 6H42a6 6 0 0 1-6-6z", box: [40, 16, 40, 84], spoon: true },
    blender: { d: "M40 10h40l6 84a6 6 0 0 1-6 6H40a6 6 0 0 1-6-6z", box: [40, 16, 40, 82], lid: true },
  };
  const s = shapes[kind] || shapes.shaker; const [x, y, w, h] = s.box; const lh = Math.min(1, fill) * h;
  return (
    <svg viewBox="0 0 120 120" width="100%" height="100%" style={{ transform: tilt ? "rotate(-48deg) translate(14px,-8px)" : "none", transition: "transform .45s cubic-bezier(.3,1.2,.4,1)", animation: shake ? "saLabShake .8s ease-in-out" : "none" }}>
      <defs><clipPath id={"vs-" + kind}><path d={s.d.split(" M")[0]} /></clipPath>
        <linearGradient id="sa-metal" x1="0" x2="1"><stop offset="0" stopColor="rgba(230,232,240,0.55)" /><stop offset="0.3" stopColor="rgba(120,124,135,0.35)" /><stop offset="0.55" stopColor="rgba(235,238,245,0.5)" /><stop offset="1" stopColor="rgba(90,94,105,0.45)" /></linearGradient>
        <linearGradient id="sa-glassv" x1="0" x2="1"><stop offset="0" stopColor="rgba(255,255,255,0.16)" /><stop offset="0.4" stopColor="rgba(255,255,255,0.03)" /><stop offset="1" stopColor="rgba(255,255,255,0.14)" /></linearGradient></defs>
      <path d={s.d.split(" M")[0]} fill={kind === "shaker" ? "url(#sa-metal)" : "url(#sa-glassv)"} />
      <g clipPath={`url(#vs-${kind})`}>
        {lh > 0 && <><rect x={x} y={y + h - lh} width={w} height={lh} fill={liq} opacity={kind === "shaker" ? "0.55" : "0.88"} style={{ transition: "y .4s ease, height .4s ease" }} /><ellipse cx={x + w / 2} cy={y + h - lh} rx={w / 2} ry="2.4" fill="rgba(255,255,255,0.2)" /></>}
        {ice === "cube" && [0, 1, 2, 3].map(i => <rect key={i} x={x + 4 + (i % 2) * 14} y={y + h - Math.max(lh, 26) + 4 + Math.floor(i / 2) * 12} width="11" height="11" rx="3" fill="rgba(255,255,255,0.4)" stroke="rgba(255,255,255,0.65)" strokeWidth="1" style={{ animation: `saLabBob ${2.2 + i * 0.4}s ease-in-out infinite` }} />)}
        {ice === "crushed" && Array.from({ length: 12 }).map((_, i) => <circle key={i} cx={x + 5 + (i * 29) % (w - 8)} cy={y + 6 + (i * 19) % (h - 12)} r="3" fill="rgba(255,255,255,0.45)" />)}
      </g>
      <path d={s.d} fill="none" stroke={line} strokeWidth="2" strokeLinejoin="round" />
      <path d={s.d.split(" M")[0]} fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="1" strokeDasharray="18 300" strokeDashoffset="-8" strokeLinecap="round" />
      {s.spoon && <path d="M92 6 L64 84" stroke={line} strokeWidth="2" strokeLinecap="round" opacity="0.8" />}
      {kind === "shaker" && <path d="M46 40h28" stroke={line} strokeWidth="1" opacity="0.5" />}
    </svg>
  );
}

// Доп. 231: узкие экраны (iPhone SE/XS, 375 px) — сцена столбиком, размеры меньше
function useNarrow(threshold = 400) {
  const get = () => typeof window !== "undefined" && window.innerWidth < threshold;
  const [n, setN] = React.useState(get);
  React.useEffect(() => { const on = () => setN(get()); window.addEventListener("resize", on); return () => window.removeEventListener("resize", on); }, []);
  return n;
}

const ukOf = (profile) => profile ? `_${profile.name}_${profile.surname || ""}` : "";

export function BarLabScreen({ T, a11y, profile, onBack, startId, onOpenDeck }) {
  const gold = a11y ? pcolor("#7A5D2A") : GOLD; const text = T.modTitle.color, sub = T.modSub.color, frost = frostOf(a11y);
  const uk = ukOf(profile);
  const [mastery, setMastery] = React.useState(() => loadMastery(uk));
  const [view, setView] = React.useState(startId ? "pick" : "hub"); // hub | pick | play | rush | station
  // Доп. 240: свои коктейли со спеком — наравне с классикой
  const ALL = React.useMemo(() => [...houseCocktails(cachedShared(profile?.restaurant || "")).filter(c => isFullCocktail(c) && !c.stop), ...COCKTAILS], [profile]); // в стопе — не тренируем сегодня
  const [current, setCurrent] = React.useState(() => startId ? ALL.find(c => c.id === startId) || null : null);
  const [mode, setMode] = React.useState("hint");
  const [rush, setRush] = React.useState(null); // { orders, i, started, penalties }
  const [rushBest, setRushBest] = React.useState(() => { try { return Number(localStorage.getItem("sa_bar_rush_best" + uk) || 0); } catch (e) { return 0; } });
  const daily = React.useMemo(() => dailyPick(ALL), [ALL]);
  // Доп. 214: своя карта бара — своё впереди, чужое ниже как эрудиция; Час пик и коктейль дня — из карты
  const card = React.useMemo(() => readBarcard(cachedShared(profile?.restaurant || "")), [profile]);
  const inCard = (c) => c.house || !card || card.includes(c.id);
  const dailyC = React.useMemo(() => { if (!card || card.includes(daily.id)) return daily; const mine = ALL.filter(inCard); return mine.length ? dailyPick(mine) : daily; }, [card, daily]);
  const save = (m) => { setMastery(m); saveMastery(uk, m); reportAch(uk, "stamps", ALL.filter(c => (m[c.id]?.level || 0) >= 2).length); }; // Доп. 216: печати — в рекорды команды
  const masteredCount = (t) => ALL.filter(c => (t ? tierOf(c) === t : true) && (mastery[c.id]?.level || 0) >= 2).length;
  const cardTotal = (t) => ALL.filter(c => (t ? tierOf(c) === t : true) && inCard(c)).length;
  const pill = (on) => ({ padding: "6px 12px", borderRadius: 999, fontSize: 12.5, cursor: "pointer", border: `1px solid ${on ? gold : gold + "55"}`, background: on ? pcolor("rgba(214,178,102,0.16)") : "transparent", color: on ? text : sub });

  // Подсказка — только на главном виде («hub»). В файле несколько компонентов
  // (Play, GlassView…), состояние живёт здесь, в BarLabScreen, и пузырь рисуется
  // тоже здесь. Хуки — до первого return по виду.
  const [blHint, blHintDone] = useHintOnce("barlab");
  const [blStep, setBlStep] = React.useState(0);
  const blSteps = hintsFor("barlab");
  const blRefMastery = React.useRef(null);   // «Мастерство · N из M печатей»
  const blRefDaily = React.useRef(null);     // «Коктейль дня»

  const startPlay = (c, m) => { setCurrent(c); setMode(m); setView("play"); vibrate("light"); };
  const finishPlay = (clean) => {
    save(recordRun(mastery, current.id, mode, clean));
    if (!rush) emitActivity("trainer");   // Доп. 310: собрал — занятие (свеча, цель дня, чек недели)
    if (rush) {
      const next = rush.i + 1;
      if (next >= rush.orders.length) {
        const total = Math.round((Date.now() - rush.started) / 1000) + rush.penalties;
        const best = rushBest && rushBest < total ? rushBest : total;
        setRushBest(best); try { localStorage.setItem("sa_bar_rush_best" + uk, String(best)); } catch (e) {}
        reportAch(uk, "rush_best", total); // Доп. 216
        setRush({ ...rush, done: true, total }); setView("rush");
        emitActivity("trainer");
      } else { setRush({ ...rush, i: next }); setCurrent(rush.orders[next]); setView("play"); }
    }
  };

  const Head = (title, backTo) => (
    <div style={{ padding: "16px 16px 6px", display: "flex", alignItems: "center", gap: 10 }}>
      <button className="sa-btn sa-hit" onClick={backTo || onBack} {...onActivate(backTo || onBack)} aria-label="Назад" data-lens="back" style={{ border: "none", background: "transparent", color: gold, fontSize: 21, cursor: "pointer", padding: "4px 8px 4px 0" }}>‹</button>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ ...labelStyle(13.5), color: gold }}>Сборка · бар</div>
        <div style={{ fontFamily: "Georgia, serif", fontSize: 21, color: text, lineHeight: 1.15, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{title}</div>
      </div>
    </div>
  );

  // ─────────────────────────────────────────────── HUB
  if (view === "hub") {
    const stamps = masteredCount();
    // Помощник называется tile, а не card: под именем card он перекрывал карту
    // бара из компонента, и «· своя карта» горела всегда, а «Час пик» отсюда
    // брал заказы из всех коктейлей вместо своей карты (функция — не список).
    const tile = (props, children) => <div className="sa-card" data-lens-card="" {...props} style={{ ...frost, borderRadius: 18, padding: "14px 15px", marginBottom: 10, cursor: props.onClick ? "pointer" : "default", ...(props.style || {}) }}>{children}</div>;
    return (
      <div style={T.screen} className="sa-screen">
        <LabStyle />
        {Head("Сборка руками")}
        {blHint && blSteps.length ? (
          <HintBubble a11y={a11y} text={blSteps[blStep]} arrow="up"
            anchorRef={blStep === 0 ? blRefMastery : blRefDaily}
            step={blStep + 1} total={blSteps.length}
            onNext={blStep >= blSteps.length - 1 ? null : () => setBlStep(v => v + 1)}
            onClose={blHintDone} />
        ) : null}
        <div style={{ padding: "4px 16px 100px" }}>
          {tile({ ref: blRefDaily, onClick: () => { setCurrent(dailyC); setView("pick"); vibrate("light"); } }, <>
            <div style={{ ...labelStyle(13.5), color: gold, marginBottom: 6 }}>Коктейль дня</div>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ width: 56, height: 56, flexShrink: 0 }}><GlassView glass={dailyC.glass} fill={0.7} colors={dailyC.ing.map(i => ING_COLOR(i[0]))} ice={dailyC.ice === "crushed" ? "crushed" : dailyC.ice ? "cube" : null} garnish={dailyC.garnish} a11y={a11y} /></div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontFamily: "Georgia, serif", fontSize: 18, color: text }}>{dailyC.name}</div>
                <div style={{ fontSize: 12.5, color: sub }}>{dailyC.method} · {GLASS_RU[dailyC.glass]} · {MASTERY_LABEL[mastery[dailyC.id]?.level || 0]}</div>
              </div>
              <span style={{ color: gold, fontSize: 18 }}>›</span>
            </div>
          </>)}
          {tile({ ref: blRefMastery }, <>
            <div style={{ ...labelStyle(13.5), color: gold, marginBottom: 6 }}>Мастерство · {stamps} из {cardTotal()} {pluralGen(cardTotal(), "печати", "печатей")}{card ? " · своя карта" : ""}</div>
            {[1, 2, 3].map(t => { const total = cardTotal(t); const n = ALL.filter(c => tierOf(c) === t && inCard(c) && (mastery[c.id]?.level || 0) >= 2).length; return (
              <div key={t} style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 6 }}>
                <div style={{ width: 84, fontSize: 12.5, color: text }}>{TIER_LABEL[t]}</div>
                <div style={{ flex: 1, height: 6, borderRadius: 3, background: a11y ? pcolor("rgba(139,106,48,0.18)") : pcolor("rgba(214,178,102,0.16)") }}><div style={{ width: `${total ? (n / total) * 100 : 0}%`, height: "100%", borderRadius: 3, background: gold, transition: "width .6s" }} /></div>
                <div style={{ width: 44, textAlign: "right", fontSize: 12.5, color: sub, fontFamily: "monospace" }}>{n}/{total}</div>
              </div>); })}
            <div style={{ fontSize: 12.5, color: sub, marginTop: 8, lineHeight: 1.5 }}>Печать за чистую сборку по памяти, «мастер» за три таких подряд.</div>
          </>)}
          {tile({ onClick: () => { const orders = rushOrders(ALL, mastery, 3, card); setRush({ orders, i: 0, started: Date.now(), penalties: 0 }); setCurrent(orders[0]); setMode("memory"); setView("play"); vibrate("heavy"); } }, <>
            <div style={{ ...labelStyle(13.5), color: gold, marginBottom: 6 }}>Час пик</div>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontFamily: "Georgia, serif", fontSize: 18, color: text }}>Три заказа на время</div>
                <div style={{ fontSize: 12.5, color: sub, marginTop: 2 }}>{rushBest ? `Твой рекорд ${rushBest} с` : "По памяти · ошибка +10 с · рекорд в Рейтинг команды"}</div>
              </div>
              <span style={{ color: gold, fontSize: 18 }}>›</span>
            </div>
          </>)}
          {onOpenDeck && tile({ onClick: () => onOpenDeck(null) }, <>
            <div style={{ ...labelStyle(13.5), color: gold, marginBottom: 6 }}>Выбрать коктейль</div>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontFamily: "Georgia, serif", fontSize: 18, color: text }}>Колода бармена</div>
                <div style={{ fontSize: 12.5, color: sub, marginTop: 2 }}>Любая карточка · на обороте «Собрать руками» · печати видны в указателе</div>
              </div>
              <span style={{ color: gold, fontSize: 18 }}>›</span>
            </div>
          </>)}
        </div>
      </div>
    );
  }

  // ─────────────────────────────────────────────── PICK MODE
  if (view === "pick" && current) {
    const lv = mastery[current.id]?.level || 0;
    return (
      <div style={T.screen} className="sa-screen">
        {/* v128 (Доп. 441): пришли «Собрать руками» из карточки коктейля или колоды — «назад» туда же, а не в общий вид лаборатории */}
        {Head(current.name, () => (startId && current.id === startId ? onBack() : setView("hub")))}
        <div style={{ padding: "4px 16px 100px" }}>
          <div data-lens-card="" style={{ ...frost, borderRadius: 18, padding: 16, display: "flex", gap: 12, alignItems: "center", marginBottom: 12 }}>
            <div style={{ width: 96, height: 96, flexShrink: 0 }}><GlassView glass={current.glass} fill={0.75} colors={current.ing.map(i => ING_COLOR(i[0]))} ice={current.ice === "crushed" ? "crushed" : current.ice ? "cube" : null} garnish={current.garnish} a11y={a11y} /></div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 12.5, color: sub }}>{current.method} · {GLASS_RU[current.glass]} · {current.ing.length} ингр.</div>
              <div style={{ fontSize: 12.5, color: lv >= 2 ? gold : sub, marginTop: 4 }}>{MASTERY_LABEL[lv]}{mastery[current.id]?.streak ? ` · серия ${mastery[current.id].streak}` : ""}</div>
              {onOpenDeck && <div onClick={() => onOpenDeck(current.id)} style={{ fontSize: 12.5, color: gold, marginTop: 8, cursor: "pointer" }}>Карточка в Колоде ›</div>}
            </div>
          </div>
          <div className="sa-card" data-lens-card="" onClick={() => startPlay(current, "hint")} {...onActivate(() => startPlay(current, "hint"))} style={{ ...frost, borderRadius: 18, padding: "14px 16px", marginBottom: 10, cursor: "pointer" }}>
            <div style={{ fontFamily: "Georgia, serif", fontSize: 16, color: text }}>С подсказкой</div>
            <div style={{ fontSize: 12.5, color: sub, marginTop: 2, lineHeight: 1.5 }}>Следующий шаг подсвечен, ошибка объясняется словами урока.</div>
          </div>
          <div className="sa-card" data-lens-card="hi" onClick={() => startPlay(current, "memory")} {...onActivate(() => startPlay(current, "memory"))} style={{ ...frost, borderRadius: 18, padding: "14px 16px", cursor: "pointer", borderColor: gold + "88" }}>
            <div style={{ fontFamily: "Georgia, serif", fontSize: 16, color: text }}>По памяти</div>
            <div style={{ fontSize: 12.5, color: sub, marginTop: 2, lineHeight: 1.5 }}>Как за стойкой, без подсказок: ошибся, вылил и собираешь заново. Чистая сборка даёт печать.</div>
          </div>
        </div>
      </div>
    );
  }

  // ─────────────────────────────────────────────── PLAY
  if (view === "play" && current) return <Play key={current.id + mode + (rush ? rush.i : "")} c={current} mode={mode} T={T} a11y={a11y} gold={gold} frost={frost} Head={Head} rush={rush} onPenalty={() => rush && setRush(r => ({ ...r, penalties: r.penalties + 10 }))}
    onExit={() => { setRush(null); setView(rush ? "hub" : "pick"); }} onFinish={finishPlay} />;

  // ─────────────────────────────────────────────── RUSH RESULT
  if (view === "rush" && rush?.done) return (
    <div style={T.screen} className="sa-screen">
      {Head("Час пик", () => { setRush(null); setView("hub"); })}
      <div style={{ padding: "20px 16px 100px", textAlign: "center" }}>
        <div style={{ ...labelStyle(13.5), color: gold }}>{rush.total <= rushBest ? "Новый рекорд" : "Смена отработана"}</div>
        <div style={{ fontFamily: "Georgia, serif", fontSize: 44, color: text, margin: "6px 0" }}>{rush.total} с</div>
        <div style={{ fontSize: 12.5, color: sub }}>{rush.orders.map(o => o.name).join(" · ")}{rush.penalties ? ` · штрафы +${rush.penalties} с` : " · без ошибок"}</div>
        <button className="sa-btn" data-lens-btn="main" onClick={() => { const orders = rushOrders(ALL, mastery, 3, card); setRush({ orders, i: 0, started: Date.now(), penalties: 0 }); setCurrent(orders[0]); setMode("memory"); setView("play"); }} style={{ ...T.doneBtn, background: gold, marginTop: 20, width: "100%" }}>Ещё смену ›</button>
      </div>
    </div>
  );

  // ─────────────────────────────────────────────── STATION PREP
  return null;
}

// ── Игровой экран одного коктейля ──────────────────────────────────────────────
function Play({ c, mode, T, a11y, gold, frost, Head, rush, onPenalty, onExit, onFinish }) {
  const text = T.modTitle.color, sub = T.modSub.color;
  // v54 (Доп. 367): телефон лёжа (низкий экран) — сборка в две колонки: слева сцена, справа режим со счётом и
  // станция с полками. Сверху сцена занимала почти весь экран, полки — ниже, и бокал уезжал из кадра, пока
  // выбираешь. Колонка шире, шейкер и бокал — столбиком, доска — полная, с советом. Стоя страница почти не
  // листается — сцена и так в кадре («липкой» её не делаем: на iPhone липкое внутри прокрутки приложения дрожит)
  const lying = useViewport().short;
  useColumn(lying ? 820 : 0);
  const sc = React.useMemo(() => buildScenario(c, COCKTAILS), [c]); // обманки — из классики (достаточно)
  const [done, setDone] = React.useState([]);
  const [msg, setMsg] = React.useState(null); // { ok, text }
  const msgTimer = React.useRef(null);
  const [mistakes, setMistakes] = React.useState(0);
  const [spilled, setSpilled] = React.useState(false);
  const [pending, setPending] = React.useState(null); // ингредиент, ждём объём
  const [finished, setFinished] = React.useState(null);
  const [shake, setShake] = React.useState(false);
  const [fx, setFx] = React.useState(null); // { kind: pour|drop|stir|muddle|strain|garnish|win|spill, color }
  const [jig, setJig] = React.useState(null); // Доп. 220: джиггер на сцене
  const [lift, setLift] = React.useState(null); // Доп. 224: «рука бармена» — какая бутылка сейчас в руке
  const [frostOn, setFrostOn] = React.useState(false); // Доп. 225: иней после шейка/стира
  const narrowW = useNarrow();   // Доп. 231: узкий телефон — сцена столбиком, доска компактнее
  const narrow = narrowW || lying;   // v54: лёжа сцена в половине ширины — тоже столбиком; доска — полная, с советом (narrowW)
  // Доп. 234: станция с вкладками — одна полка на экране; сделанное сворачивается
  const [tab, setTab] = React.useState("glass");
  const TABS = [["glass", "Стекло"], ["ice", "Лёд"], ["ing", "Бутылки"], ["tool", "Инструмент"], ["garnish", "Гарниш"]];
  // Доп. 235: с подсказкой полка открывается сама — подсказка так подсказка; по памяти выбрать полку — часть навыка
  React.useEffect(() => {
    if (mode !== "hint") return;
    const e = sc.steps.map((s, i) => ({ s, i })).find(x => !done.includes(x.i));
    if (e) setTab(e.s.kind);
  }, [mode, done, sc]);
  const fxTimer = React.useRef(null);
  const playFx = (kind, color, ms = 650) => { clearTimeout(fxTimer.current); setFx({ kind, color, key: Date.now() }); fxTimer.current = setTimeout(() => setFx(null), ms); };
  const [tick, setTick] = React.useState(0);
  React.useEffect(() => { if (!rush) return; const t = setInterval(() => setTick(x => x + 1), 1000); return () => clearInterval(t); }, [rush]);

  const glassStep = sc.steps.find(s => s.kind === "glass"); const glassDone = done.includes(sc.steps.indexOf(glassStep));
  const addedIngs = sc.steps.filter((s, i) => s.kind === "ing" && done.includes(i));
  const totalMl = sc.spec.ing.reduce((a, i) => a + (String(i[2] || "мл").startsWith("мл") ? Number(i[1]) || 0 : 0), 0) || 1;
  // Доп. 219: сосуд на сцене — что в шейкере, что в бокале
  const vesselKind = sc.steps.some(s => s.where === "shaker") ? "shaker" : sc.steps.some(s => s.where === "mixing") ? "mixing" : sc.steps.some(s => s.where === "blender") ? "blender" : null;
  const strained = sc.steps.some((s, i) => s.kind === "tool" && s.id === "strain" && done.includes(i)) || (vesselKind === "blender" && sc.steps.some((s, i) => s.kind === "tool" && s.id === "blend" && done.includes(i)));
  const inVessel = addedIngs.filter(s => s.where && s.where !== "glass");
  const inGlassDirect = addedIngs.filter(s => !s.where || s.where === "glass");
  const vesselMl = inVessel.reduce((a, s) => a + (s.unit === "мл" ? Number(s.amount) || 0 : 0), 0);
  const fillMl = inGlassDirect.reduce((a, s) => a + (s.unit === "мл" ? Number(s.amount) || 0 : 0), 0) + (strained ? vesselMl : 0);
  const glassColors = [...inGlassDirect, ...(strained ? inVessel : [])].map(s => ING_COLOR(s.name));
  const iceInVessel = sc.steps.find((s, i) => s.kind === "ice" && s.where && s.where !== "glass" && done.includes(i));
  // Доп. 220: слои для слоистых, флоат сверху, пузырьки после газировки
  const layers = c.method === "слои" ? inGlassDirect.map(s => ({ color: ING_COLOR(s.name), ml: Number(s.amount) || 20 })) : null;
  const floatStep = addedIngs.find(s => /флоат/.test(String(s.label || "")) || /флоат|взбит/.test(String((sc.spec.ing.find(i => i[0] === s.name) || [])[2] || "")));
  const fizzy = addedIngs.some(s => /содов|тоник|кола|лимонад|спрайт|имбирн|энергет|просекко|шампан|игрист/.test(s.name.toLowerCase()));
  const iceInGlass = sc.steps.find((s, i) => s.kind === "ice" && s.where === "glass" && done.includes(i));
  const vesselActive = vesselKind && !strained && (inVessel.length > 0 || iceInVessel || (expectedWhere() !== "glass"));
  function expectedWhere() { const e = sc.steps.map((s, i) => ({ s, i })).find(x => !done.includes(x.i)); return e && e.s.where ? e.s.where : "glass"; }
  const garnishDone = sc.steps.find((s, i) => s.kind === "garnish" && done.includes(i));
  const expected = sc.steps.map((s, i) => ({ s, i })).find(x => !done.includes(x.i));

  const act = (action) => {
    if (finished || spilled) return;
    const r = checkAction(sc, done, action);
    if (r.ok) {
      setDone(r.doneIdx); setMsg(null); vibrate("light");
      if (action.kind === "ing") { setLift(action.name); setTimeout(() => setLift(null), 1100); }
      if (action.kind === "ing" && action.amount != null) { const col = ING_COLOR(action.name); setJig({ amount: action.amount, color: col, key: Date.now() }); setTimeout(() => { setJig(null); playFx("pour", col, 700); }, 850); }
      else if (action.kind === "ing") setTimeout(() => playFx("pour", ING_COLOR(action.name), 700), 350);
      else if (action.kind === "ice") playFx("drop", null, 600);
      else if (action.kind === "tool" && (action.id === "shake" || action.id === "blend")) { setShake(true); playFx("shake", null, 800); setTimeout(() => setShake(false), 800); vibrate("medium"); if (action.id === "shake") { setFrostOn(true); setTimeout(() => setFrostOn(false), 2600); } }
      else if (action.kind === "tool" && (action.id === "stir" || action.id === "swizzle")) { playFx("stir", null, 900); setFrostOn(true); setTimeout(() => setFrostOn(false), 2600); }
      else if (action.kind === "tool" && action.id === "muddle") playFx("muddle", null, 700);
      else if (action.kind === "tool" && action.id === "strain") playFx("strain", mix(inVessel.map(s => ING_COLOR(s.name))), 900);
      else if (action.kind === "garnish") playFx("drop", null, 500);
      if (r.done) { const clean = mistakes === 0; setFinished({ clean }); vibrate("success"); setTimeout(() => playFx("win", null, 1600), 120); setTimeout(() => onFinish(clean), rush ? 900 : 0); }
    } else {
      setMistakes(m => m + 1); vibrate("error");
      if (mode === "memory") {
        setSpilled(true); playFx("spill", mix(addedIngs.map(s => ING_COLOR(s.name))), 1400);
        // Доп. 237: где споткнулся — номер шага и полка, но не ответ
        const stepNo = done.length + 1; const kindRu = { glass: "стекло", ice: "лёд", ing: "бутылки", tool: "инструмент", garnish: "гарниш" };
        const where = r.expected ? ` Споткнулся на шаге ${stepNo} из ${sc.steps.length}, полка «${kindRu[r.expected.kind] || ""}».` : "";
        setMsg({ ok: false, text: r.why + where + " Собираем заново." });
        if (rush) onPenalty();
        setTimeout(() => { setDone([]); setSpilled(false); setPending(null); }, 1400);
        clearTimeout(msgTimer.current); msgTimer.current = setTimeout(() => setMsg(null), 3400); // подсказка живёт ещё две секунды после сброса
      }
      else {
        const nowLabel = r.expected ? ` Сейчас: ${r.expected.label.toLowerCase()}.` : "";
        setMsg({ ok: false, text: r.why + nowLabel });
        clearTimeout(msgTimer.current); msgTimer.current = setTimeout(() => setMsg(null), 2200); // Доп. 236: доска возвращается сама
      }
    }
  };
  const tapIng = (name) => {
    const step = sc.steps.find(s => s.kind === "ing" && s.name === name);
    if (step && step.unit === "мл") setPending(name); else act({ kind: "ing", name });
  };
  const chip = (on, extra) => ({ padding: "8px 11px", borderRadius: 12, fontSize: 12.5, cursor: "pointer", border: `1px solid ${on ? gold : gold + "44"}`, background: on ? pcolor("rgba(214,178,102,0.18)") : (a11y ? "rgba(255,255,255,0.45)" : "rgba(255,248,230,0.05)"), color: on ? text : sub, whiteSpace: "nowrap", ...extra });
  const hint = (step) => mode === "hint" && expected && expected.s === step;
  const elapsed = rush ? Math.round((Date.now() - rush.started) / 1000) + rush.penalties : 0;

  return (
    <div style={T.screen} className="sa-screen">
      <LabStyle />
      {Head(c.name, onExit)}
      <div className="sa-labbody" style={{ padding: "0 16px 110px" }}>
        {/* v73 (Доп. 386): режим — подпись курсивом; справа счёт шагов / секунды — цифры, моноширинный как был */}
        <div data-labmode="" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", ...labelStyle(13.5), color: sub, marginBottom: 8 }}>
          <span>{mode === "hint" ? "С подсказкой" : "По памяти"}{rush ? ` · заказ ${rush.i + 1}/${rush.orders.length}` : ""}</span>
          <span style={{ fontFamily: "monospace", fontStyle: "normal", fontSize: 11, letterSpacing: 1.4 }}>{rush ? `${elapsed} с` : `${done.length}/${sc.steps.length}`}{mistakes ? ` · ошибок ${mistakes}` : ""}</span>
        </div>
        {/* Доп. 220: Час пик — заказы выезжают чеками из принтера на стойке */}
        {rush && (
          <div data-labrush="" style={{ display: "flex", alignItems: "flex-end", gap: 8, marginBottom: 10, overflow: "hidden", height: 54 }}>
            {rush.orders.map((o, i) => { const cur = i === rush.i, past = i < rush.i; return (
              <div key={o.id + i} className={cur ? "sa-lab-in" : ""} style={{ flexShrink: 0, width: cur ? 150 : 96, padding: cur ? "8px 10px" : "6px 8px", background: past ? "#cfc6ad" : "#F0E8D8", color: "#2A1F0E", fontFamily: "ui-monospace, Menlo, monospace", fontSize: cur ? 12 : 10.5, lineHeight: 1.25, borderRadius: "2px 2px 6px 6px", boxShadow: "0 4px 10px rgba(0,0,0,.35)", opacity: past ? 0.5 : cur ? 1 : 0.75, transform: cur ? "rotate(-1.5deg)" : "translateY(10px) rotate(1deg)", animation: cur ? "saLabTicket .45s cubic-bezier(.2,1.2,.3,1)" : "none", borderTop: "2px dashed rgba(0,0,0,.25)" }}>
                <div style={{ fontSize: 10.5, letterSpacing: 1.2, opacity: 0.6 }}>ЗАКАЗ №{i + 1}{past ? " · ГОТОВ" : cur ? " · В РАБОТЕ" : ""}</div>
                <div style={{ fontFamily: "Georgia, serif", fontSize: cur ? 14 : 11, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{o.name}</div>
              </div>); })}
          </div>
        )}
        {/* шаги — точки, заполняются по мере сборки */}
        {/* Доп. 233: сцена прилипает к верху — полки прокручиваются под ней, анимация всегда в кадре */}
        <div data-labscene="" style={{ position: "sticky", top: 0, zIndex: 6, margin: "0 -16px", padding: "6px 16px 10px", background: a11y ? "linear-gradient(180deg, rgba(250,242,222,0.98) 85%, rgba(250,242,222,0))" : bsurf("linear-gradient(180deg, rgba(24,19,9,0.98) 85%, rgba(24,19,9,0))") }}>
        {/* Доп. 225: цепочка шагов — значки в порядке сборки; по памяти — только счёт, без подсказки видов */}
        <div style={{ display: "flex", alignItems: "center", gap: 2, marginBottom: 10, flexWrap: "wrap" }}>
          {sc.steps.map((s, i) => { const isDone = done.includes(i); const cur = !finished && expected && expected.i === i; const dim = a11y ? pcolor("rgba(139,106,48,0.35)") : pcolor("rgba(214,178,102,0.28)");
            const glyph = mode === "memory" && !isDone ? "·" : s.kind === "glass" ? "▽" : s.kind === "ice" ? <Sign n="ice" s={11} sw={2.2} /> : s.kind === "tool" ? (TOOL_ICON[s.id] || "•") : s.kind === "garnish" ? <Sign n="garnish" s={12} sw={2.2} /> : "●";
            const col = isDone ? gold : cur ? gold : dim;
            return <span key={i} style={{ display: "inline-flex", alignItems: "center", gap: 2 }}>
              <span style={{ width: 18, height: 18, borderRadius: 9, display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: s.kind === "ing" ? 10.5 : 11, color: s.kind === "ing" && (isDone || (cur && mode === "hint")) ? ING_COLOR(s.name) : col, border: `1px solid ${isDone ? gold : cur ? gold : dim}`, background: isDone ? pcolor("rgba(214,178,102,0.16)") : "transparent", animation: cur && mode === "hint" ? "saLabPulse 1.2s ease-in-out infinite" : "none" }}>{glyph}</span>
              {i < sc.steps.length - 1 && <span style={{ width: 6, height: 1, background: isDone ? gold : dim }} />}
            </span>; })}
        </div>
        <div style={{ ...frost, borderRadius: 22, padding: narrow ? "8px 10px 10px" : "16px 12px 18px", display: "flex", flexDirection: narrow ? "column" : "row", gap: narrow ? 6 : 12, alignItems: "center", minHeight: narrow ? 0 : 210, position: "relative", overflow: "hidden",
          borderBottom: "none", boxShadow: (frost.boxShadow || "") + (a11y ? pcss(", inset 0 -30px 36px -22px rgba(120,85,25,.28)") : ", inset 0 -34px 40px -20px rgba(30,18,6,.9)"), // Доп. 238: столешница — тёплая в светлой теме
          background: a11y ? frost.background : pcss("radial-gradient(ellipse 70% 80% at 28% 45%, rgba(214,178,102,0.16), rgba(0,0,0,0) 60%), rgba(255,250,238,0.04)") }}>
          <div style={{ width: vesselKind && !strained ? (narrow ? 200 : 232) : (narrow ? 140 : 168), height: narrow ? 150 : 208, flexShrink: 0, position: "relative", borderRadius: 22, display: "flex", alignItems: "flex-end", gap: 6, transform: narrow ? "scale(.8)" : "none", transformOrigin: "50% 100%", animation: fx?.kind === "win" ? "saLabGlow 1.4s ease-out" : "none", transition: "width .3s" }}>
            {vesselKind && !strained && (
              <div style={{ width: 108, height: 140, position: "relative", display: "flex", alignItems: "flex-end", animation: fx?.kind === "spill" ? "saLabSpill 1.2s ease-in forwards" : "none" }}>
                <VesselArt kind={vesselKind} w={108} light={a11y} fill={Math.min(0.78, (vesselMl / totalMl) * 0.78)} liquid={inVessel.map(s => ING_COLOR(s.name))} ice={iceInVessel ? iceInVessel.id : null} shake={fx?.kind === "shake"} tilt={fx?.kind === "strain"} frost={frostOn} />
                {fx?.kind === "muddle" && <div style={{ position: "absolute", left: "46%", top: 0, width: 6, height: 60, borderRadius: 3, background: gold, animation: "saLabMuddle .35s ease-in-out 2" }} />}
              </div>
            )}
            {/* Доп. 228: бокал — тот же витраж, что в Колоде, только собирается по ходу */}
            <div style={{ width: vesselKind && !strained ? 118 : 160, height: vesselKind && !strained ? 153 : 208, position: "relative", display: "flex", alignItems: "flex-end", justifyContent: "center", transition: "width .3s, height .3s",
              animation: !vesselKind || strained ? (fx?.kind === "shake" ? "saLabShake .8s ease-in-out" : fx?.kind === "muddle" ? "saLabMuddle .35s ease-in-out 2" : fx?.kind === "spill" ? "saLabSpill 1.2s ease-in forwards" : "none") : "none" }}>
              <CocktailArt c={c} w={vesselKind && !strained ? 118 : 160} light={a11y}
                fill={glassDone ? (finished ? 1 : Math.min(0.86, (fillMl / totalMl) * 0.86)) : 0}
                showIce={!!iceInGlass || (finished && !!c.ice)} showGarnish={!!garnishDone}
                liquid={finished ? null : (glassColors.length ? glassColors : null)} bubbles={finished ? null : (fizzy ? true : false)} />
              {frostOn && (!vesselKind || strained) && <div style={{ position: "absolute", inset: "18% 26% 16% 26%", borderRadius: "10px", background: "linear-gradient(90deg, rgba(255,255,255,.5), rgba(255,255,255,.06) 30%, rgba(255,255,255,.06) 70%, rgba(255,255,255,.5))", filter: "blur(2px)", animation: "saLabFrost 2.6s ease-out forwards", pointerEvents: "none" }} />}
            </div>
            {jig && <Jigger key={jig.key} amount={jig.amount} color={jig.color} gold={gold} />}
            {fx?.kind === "pour" && (() => { const W = vesselActive ? 232 : 168, tx = vesselActive ? 54 : 84; return <Stream key={fx.key} w={W} h={208} color={fx.color || pcolor("#D6B266")} from={[tx - 8, -4]} to={[tx, vesselActive ? 110 : 96]} curved />; })()}
            {fx?.kind === "strain" && <Stream key={fx.key} w={232} h={208} color={fx.color || pcolor("#D6B266")} from={[92, 76]} to={[174, 104]} curved />}
            {fx?.kind === "drop" && [0, 1, 2].map(i => <div key={fx.key + i} style={{ position: "absolute", left: (vesselActive ? 18 : 46) + i * 16, top: 34, width: 14, height: 14, borderRadius: 3, background: "rgba(255,255,255,0.55)", border: "1px solid rgba(255,255,255,0.8)", animation: `saLabDrop .55s ${i * 70}ms cubic-bezier(.3,.8,.4,1.4) forwards` }} />)}
            {fx?.kind === "stir" && <div key={fx.key} style={{ position: "absolute", left: "50%", top: 14, width: 4, height: 74, marginLeft: -2, borderRadius: 3, background: gold, transformOrigin: "50% 85%", animation: "saLabStir .9s linear", opacity: 0.8 }} />}
            {fx?.kind === "spill" && [0, 1, 2, 3, 4].map(i => <div key={fx.key + i} style={{ position: "absolute", left: 30, top: 70, width: 8, height: 8, borderRadius: 3, background: fx.color || pcolor("#D6B266"), "--dx": `${-30 - i * 12}px`, "--dy": `${20 + (i % 3) * 14}px`, animation: `saLabSplash .8s ${i * 40}ms ease-out forwards` }} />)}
            {fx?.kind === "win" && [0, 1, 2, 3, 4, 5, 6, 7].map(i => <div key={fx.key + i} style={{ position: "absolute", left: 60, top: 60, width: 6, height: 6, borderRadius: 3, background: gold, "--dx": `${Math.round(Math.cos(i / 8 * Math.PI * 2) * 58)}px`, "--dy": `${Math.round(Math.sin(i / 8 * Math.PI * 2) * 58)}px`, animation: `saLabSpark .9s ${i * 30}ms ease-out forwards` }} />)}
            {finished && finished.clean && mode === "memory" && <div style={{ position: "absolute", right: -6, bottom: -4, width: 54, height: 54, borderRadius: 28, border: `3px solid ${gold}`, color: gold, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Georgia, serif", fontSize: 11, letterSpacing: 1, textAlign: "center", lineHeight: 1.1, background: a11y ? "rgba(250,242,222,0.9)" : bsurf("rgba(28,22,12,0.9)"), animation: "saLabStamp .7s cubic-bezier(.2,1.2,.3,1) forwards", boxShadow: "0 4px 14px rgba(0,0,0,0.4)" }}>ПЕ<br/>ЧАТЬ</div>}
          </div>
          <div style={{ flex: 1, minWidth: 0, width: narrow ? "100%" : undefined }}>
            {finished ? (
              <div className="sa-fadein">
                <div style={{ ...labelStyle(13.5), color: "#5DBB8A" }}>{finished.clean ? "Подано · чисто" : "Подано"}</div>
                <div style={{ fontFamily: "Georgia, serif", fontSize: 18, color: text, marginTop: 4 }}>{c.name}</div>
                <div style={{ fontSize: 12.5, color: sub, marginTop: 4, lineHeight: 1.5 }}>{mode === "memory" && finished.clean ? "Печать на карточке твоя." : mistakes ? `Ошибок: ${mistakes}. Собери по памяти без ошибок, и будет печать.` : "Теперь попробуй по памяти."}</div>
                {!rush && <button className="sa-btn" data-lens-btn="main" onClick={onExit} style={{ ...T.doneBtn, background: gold, marginTop: 10, padding: "10px 14px", fontSize: 14 }}>Готово ›</button>}
              </div>
            ) : msg ? (
              <div className="sa-fadein" style={{ padding: narrowW ? "6px 12px 8px" : "10px 12px 12px", borderRadius: 6, background: bsurf("linear-gradient(180deg,#2E211A,#1A160F)"), border: narrowW ? "3px solid #5a3a1e" : "4px solid #5a3a1e", boxShadow: "inset 0 0 24px rgba(0,0,0,.5)" }}>
                <div style={{ fontSize: 10.5, letterSpacing: 2, color: "rgba(255,180,170,.7)", fontFamily: '"Chalkboard SE", "Marker Felt", cursive' }}>{mode === "memory" ? "вылил" : "не то"}</div>
                <div style={{ fontFamily: '"Chalkboard SE", "Marker Felt", "Bradley Hand", cursive', fontSize: narrowW ? 14 : 15, color: "rgba(255,200,190,.95)", lineHeight: 1.35, marginTop: 2 }}>{msg.text}</div>
                <div style={{ fontSize: 11, color: "rgba(255,255,255,.45)", marginTop: 6, fontFamily: '"Chalkboard SE", "Marker Felt", cursive' }}>{mode === "hint" ? "продолжай, нужное подсвечено" : "заново, с пустого бокала"}</div>
              </div>
            ) : pending ? (
              <div className="sa-fadein">
                <div style={{ ...labelStyle(13.5), color: gold, marginBottom: 6 }}>Джиггер · {pending}</div>
                <div className="sa-hscroll" style={{ display: "flex", flexWrap: narrowW ? "nowrap" : "wrap", overflowX: narrowW ? "auto" : "visible", gap: 4, paddingBottom: narrowW ? 4 : 0 }}>
                  {jiggerFor(c).map(a => { const st = sc.steps.find(s => s.kind === "ing" && s.name === pending); return <span key={a} style={chip(hint(st) && Number(st.amount) === a, { padding: "6px 9px", fontSize: 12.5 })} onClick={() => { const n = pending; setPending(null); act({ kind: "ing", name: n, amount: a }); }}>{a}</span>; })}
                  <span style={chip(false, { padding: "6px 9px", fontSize: 12.5, color: sub })} onClick={() => setPending(null)}>✕</span>
                </div>
                <div style={{ fontSize: 11, color: sub, marginTop: 6 }}>мл</div>
              </div>
            ) : mode === "hint" && expected ? (
              <div style={{ padding: narrowW ? "6px 12px 8px" : "10px 12px 12px", borderRadius: 6, background: "linear-gradient(180deg,#1f2a22,#15201a)", border: narrowW ? "3px solid #5a3a1e" : "4px solid #5a3a1e", boxShadow: "inset 0 0 24px rgba(0,0,0,.5), 0 4px 10px rgba(0,0,0,.4)", transform: "none", display: narrowW ? "flex" : "block", alignItems: "baseline", gap: 10 }}>
                <div style={{ fontSize: 10.5, letterSpacing: 2, color: "rgba(255,255,255,.55)", fontFamily: '"Chalkboard SE", "Marker Felt", "Bradley Hand", "Comic Sans MS", cursive', flexShrink: 0 }}>теперь</div>
                <div style={{ fontFamily: '"Chalkboard SE", "Marker Felt", "Bradley Hand", "Comic Sans MS", cursive', fontSize: narrowW ? 15 : 16, color: "rgba(255,255,255,.92)", marginTop: narrowW ? 0 : 2, lineHeight: 1.3, textShadow: "0 0 1px rgba(255,255,255,.4)", minWidth: 0 }}>{expected.s.label}</div>
                {c.tip && !narrowW && <div style={{ fontSize: 11, color: "rgba(255,255,255,.6)", marginTop: 6, fontFamily: '"Chalkboard SE", "Marker Felt", cursive' }}>{c.tip}</div>}
              </div>
            ) : (
              <div style={{ fontSize: 14, color: sub, lineHeight: 1.5 }}>{pending ? `Сколько ${pending.toLowerCase()}?` : "Тапай по станции: стекло → лёд или ингредиенты → инструмент → гарниш."}</div>
            )}
          </div>
        </div>


        </div>
        {/* СТАНЦИЯ — вкладки и одна полка (Доп. 234). Сделанное сворачивается в строку; гарниш — когда всё остальное готово */}
        {(() => {
          const allIngsDone = sc.steps.filter(s => s.kind === "ing").every((s) => done.includes(sc.steps.indexOf(s)));
          const garnishStep = sc.steps.find(s => s.kind === "garnish");
          const restDone = sc.steps.every((s, i) => s.kind === "garnish" || done.includes(i));
          const iceSteps = sc.steps.filter(s => s.kind === "ice"); const iceAllDone = iceSteps.length > 0 && iceSteps.every(s => done.includes(sc.steps.indexOf(s)));
          const usedIng = (n) => { const st = sc.steps.find(x => x.kind === "ing" && x.name === n); return st && done.includes(sc.steps.indexOf(st)); };
          const rowStyle = { display: "flex", gap: 8, overflowX: "auto", padding: "10px 10px 8px", WebkitOverflowScrolling: "touch" };
          const shelf = (nodes) => (
            <div style={{ position: "relative", borderRadius: 14, background: a11y ? "linear-gradient(180deg, rgba(255,250,235,0.55), rgba(240,228,200,0.35))" : pcss("linear-gradient(180deg, rgba(255,248,230,0.02), rgba(255,236,190,0.06) 70%, rgba(214,178,102,0.10))"), boxShadow: a11y ? "none" : pcss("inset 0 -14px 20px -14px rgba(214,178,102,0.55)") }}>
              <div className="sa-hscroll" style={rowStyle}>{nodes}</div>
              <div style={{ height: 5, borderRadius: "0 0 14px 14px", background: a11y ? pcss("linear-gradient(180deg,#B08A4E,#7A5D2A)") : bsurf("linear-gradient(180deg,#6B4A22,#3A2C10)"), boxShadow: pcss("0 3px 6px rgba(0,0,0,.45), inset 0 1px 0 rgba(255,220,160,.35)") }} />
            </div>);
          const doneLine = (text, more = true) => <div className="sa-fadein" style={{ padding: "10px 14px", borderRadius: 14, border: `1px solid ${gold}33`, color: sub, fontSize: 12.5 }}>✓ {text}{more && !finished ? <span style={{ display: "block", marginTop: 4, fontSize: 11, color: gold, opacity: 0.85 }}>{mode === "hint" ? "полка переключится сама" : "дальше на вкладках выше"}</span> : null}</div>;
          const content = tab === "glass"
            ? (glassDone ? doneLine(`Бокал: ${GLASS_SHORT[c.glass] || GLASS_RU[c.glass]}`) : shelf(sc.station.glasses.map((g, k) => <Item key={"g" + g} icon={<GlassIcon glass={g} a11y={a11y} />} label={GLASS_SHORT[g] || GLASS_RU[g]} on={hint(glassStep) && g === c.glass} gold={gold} a11y={a11y} delay={k * 40} onClick={() => act({ kind: "glass", id: g })} />)))
            : tab === "ice"
            ? (iceAllDone ? doneLine(`Лёд: ${ICE_RU[iceSteps[iceSteps.length - 1].id].toLowerCase()}`) : shelf(sc.station.ices.map((i, k) => <Item key={"i" + i} icon={<IceIcon id={i} gold={gold} />} label={ICE_RU[i]} on={expected && expected.s.kind === "ice" && hint(expected.s) && expected.s.id === i} gold={gold} a11y={a11y} delay={k * 40} onClick={() => act({ kind: "ice", id: i })} />)))
            : tab === "ing"
            ? shelf([...sc.station.ings.filter(n => !usedIng(n)), ...sc.station.ings.filter(usedIng)].map((n, k) => { const st = sc.steps.find(x => x.kind === "ing" && x.name === n); return <Bottle key={n} color={ING_COLOR(n)} label={n} on={st && hint(st)} dim={usedIng(n)} gold={gold} a11y={a11y} delay={k * 40} lifting={lift === n} onClick={() => tapIng(n)} />; }))
            : tab === "tool"
            ? shelf(sc.station.tools.map((t, k) => <Item key={"t" + t} icon={<ToolIcon id={t} gold={gold} />} label={TOOLS[t]} on={expected && expected.s.kind === "tool" && hint(expected.s) && expected.s.id === t} gold={gold} a11y={a11y} delay={k * 40} onClick={() => act({ kind: "tool", id: t })} />))
            : (!garnishStep ? doneLine("Без гарниша") : garnishDone ? doneLine(`Гарниш: ${GARNISH_RU[c.garnish]}`) : !restDone ? doneLine("Гарниш в самом конце, когда напиток собран") : shelf(sc.station.garnishes.map((g, k) => <Item key={"ga" + g} icon={<GarnishIcon id={g} />} label={GARNISH_RU[g]} on={expected && expected.s.kind === "garnish" && hint(expected.s) && expected.s.id === g} gold={gold} a11y={a11y} delay={k * 40} onClick={() => act({ kind: "garnish", id: g })} />)));
          return (
            <div data-labstation="" style={{ marginTop: 12 }}>
              <div className="sa-hscroll" style={{ display: "flex", gap: 6, overflowX: "auto", paddingBottom: 8 }}>
                {TABS.map(([key, label]) => { const on = tab === key; const doneMark = key === "glass" ? glassDone : key === "ice" ? iceAllDone : key === "ing" ? allIngsDone : key === "garnish" ? (!!garnishDone || !garnishStep) : false;
                  return <span key={key} data-lens-btn={on ? "tab" : "soft"} data-lens-ink="" onClick={() => { setTab(key); vibrate("light"); }} {...onActivate(() => setTab(key))} style={{ padding: "7px 13px", borderRadius: 999, fontSize: 12.5, cursor: "pointer", whiteSpace: "nowrap", flexShrink: 0, border: `1px solid ${on ? gold : gold + "44"}`, background: on ? pcolor("rgba(214,178,102,0.16)") : "transparent", color: on ? text : doneMark ? gold : sub }}>{label}{doneMark ? " ✓" : ""}</span>; })}
              </div>
              {content}
            </div>
          );
        })()}
      </div>
    </div>
  );
}

// ── Подготовка станции к смене: расставь по порядку ────────────────────────────
const PREP = [
  { phase: "Чистота", items: [{ id: "wipe", t: "Протереть станцию", why: "Порядок начинается с поверхности — иначе всё ляжет в чужие следы." }, { id: "cloths", t: "Разложить тряпки: станция · стекло · руки", why: "Три тряпки — три задачи. Одна на всё разносит запахи и жир." }] },
  { phase: "Лёд", items: [{ id: "ice-check", t: "Проверить лёд: прозрачность, запах", why: "Лёд — ингредиент. Мутный или пахнущий — в работу не идёт." }, { id: "ice-fill", t: "Заполнить колодец, совок отдельно", why: "Совок в колодце — это руки в каждом напитке." }] },
  { phase: "Гарниш", items: [{ id: "cut", t: "Нарезать цитрус и травы", why: "Резать в час пик — значит бегать за вишенкой на глазах у гостя." }, { id: "cover", t: "Накрыть и убрать в холод", why: "Открытый гарниш заветривается за час." }] },
  { phase: "Инструмент", items: [{ id: "tools", t: "Шейкер, джиггер, ложка, стрейнеры — под руку", why: "То, что в руках каждую минуту, лежит в рабочей зоне." }, { id: "check", t: "Проверить чистоту инструмента", why: "Грязный шейкер = вкус прошлого коктейля в новом." }] },
  { phase: "Расходники", items: [{ id: "straws", t: "Трубочки, салфетки, костеры", why: "Расходники — последними: они не портятся и не нужны для сборки." }, { id: "backup", t: "Запас ходовых бутылок", why: "Кончилось в час пик — беготня в подсобку." }] },
];
function StationPrep({ T, a11y, gold, frost, Head, onExit, uk }) {
  const text = T.modTitle.color, sub = T.modSub.color;
  const all = React.useMemo(() => PREP.flatMap((p, pi) => p.items.map(it => ({ ...it, phase: p.phase, pi }))), []);
  const [order] = React.useState(() => { const r = all.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; });
  const [placed, setPlaced] = React.useState([]);
  const [msg, setMsg] = React.useState(null);
  const [mistakes, setMistakes] = React.useState(0);
  const [start] = React.useState(Date.now());
  const [best, setBest] = React.useState(() => { try { return Number(localStorage.getItem("sa_bar_station_best" + uk) || 0); } catch (e) { return 0; } });
  const donePhases = new Set(placed.map(id => all.find(x => x.id === id).pi));
  const curPhase = Math.min(...PREP.map((_, i) => i).filter(i => PREP[i].items.some(it => !placed.includes(it.id))), 99);
  const finished = placed.length === all.length;
  const took = Math.round((Date.now() - start) / 1000);
  React.useEffect(() => { if (finished) { const t = took; if (!best || t < best) { setBest(t); try { localStorage.setItem("sa_bar_station_best" + uk, String(t)); } catch (e) {} } vibrate("success"); emitActivity("trainer"); } }, [finished]);
  const tap = (it) => {
    if (finished) return;
    if (it.pi === curPhase) { setPlaced(p => [...p, it.id]); setMsg({ ok: true, text: it.why }); vibrate("light"); }
    else if (it.pi < curPhase) return;
    else { setMistakes(m => m + 1); setMsg({ ok: false, text: `Рано: сначала ${PREP[curPhase].phase.toLowerCase()}. ${it.why}` }); vibrate("error"); }
  };
  return (
    <div style={T.screen} className="sa-screen">
      {Head("Подготовка к смене", onExit)}
      <div style={{ padding: "0 16px 100px" }}>
        <div style={{ ...frost, borderRadius: 18, padding: 14, marginBottom: 12 }}>
          <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
            {PREP.map((p, i) => <div key={i} style={{ flex: 1, textAlign: "center", ...labelStyle(12.5), color: donePhases.has(i) && PREP[i].items.every(it => placed.includes(it.id)) ? "#5DBB8A" : i === curPhase ? gold : sub, borderBottom: `2px solid ${i === curPhase ? gold : "transparent"}`, paddingBottom: 4 }}>{p.phase}</div>)}
          </div>
          {finished ? (
            <div className="sa-fadein">
              <div style={{ ...labelStyle(13.5), color: "#5DBB8A" }}>{took <= best ? "Станция собрана · рекорд" : "Станция собрана"}</div>
              <div style={{ fontFamily: "Georgia, serif", fontSize: 25, color: text, marginTop: 4 }}>{took} с{mistakes ? ` · ошибок ${mistakes}` : " · без ошибок"}</div>
              <div style={{ fontSize: 12.5, color: sub, marginTop: 4 }}>Дальше смена идёт на автомате — ты не ищешь, ты берёшь.</div>
              <button className="sa-btn" data-lens-btn="main" onClick={onExit} style={{ ...T.doneBtn, background: gold, marginTop: 12, padding: "10px 14px", fontSize: 14 }}>Готово ›</button>
            </div>
          ) : msg ? (
            <div className="sa-fadein" style={{ fontSize: 14, lineHeight: 1.5, color: msg.ok ? text : "#E07878" }}>{msg.text}</div>
          ) : (
            <div style={{ fontSize: 14, color: sub, lineHeight: 1.5 }}>Смена через полчаса. Тапай действия в правильном порядке: что раньше — то и первым.</div>
          )}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {order.map(it => { const on = placed.includes(it.id); return (
            <div key={it.id} className="sa-card" data-lens-card="" onClick={() => tap(it)} {...onActivate(() => tap(it))} style={{ ...frost, borderRadius: 14, padding: "11px 14px", cursor: on ? "default" : "pointer", opacity: on ? 0.45 : 1, display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ width: 22, color: on ? "#5DBB8A" : gold, fontSize: 14 }}>{on ? "✓" : "○"}</span>
              <span style={{ flex: 1, fontSize: 14, color: text }}>{it.t}</span>
              {on && <span style={{ ...labelStyle(13), color: sub }}>{it.phase}</span>}
            </div>); })}
        </div>
      </div>
    </div>
  );
}
