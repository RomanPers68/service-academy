// ui/samsung-hint.jsx — v246 (Доп. 572): подсказка на главной, если приложение открылось в Samsung Internet при тёмной
// теме телефона (lib/samsung.js): его тёмный режим перекрашивает приложение, и со стороны сайта это не выключить.
// «Понятно» прячет подсказку на три дня. Карточка — со своим плотным фоном: её саму Samsung тоже перекрасит, но текст
// останется читаемым.
import React from "react";
import { pcolor, pcss } from "../lib/palette.js";
import { tsize } from "../lib/textsize.js";   // крупный текст — и здесь
import { siSteps, SI_ALT, inApk, closeSiHint } from "../lib/samsung.js";
import { vibrate } from "../lib/utils";
import { bsurf } from "../lib/backdrop.js";   // v250 (Доп. 576): плотный тёплый фон — под графит и чёрный

export function SamsungHint({ a11y = false, onClose = null }) {
  const apk = inApk();
  const ink = a11y ? "#2A1F0E" : "#F0E8D8", sub = a11y ? "#5E4E34" : "#B9AC90", gold = a11y ? pcolor("#7A5D2A") : pcolor("#D6B266");
  const close = () => { vibrate("light"); closeSiHint(); if (onClose) onClose(); };
  return (
    <div role="note" data-si-hint={apk ? "apk" : "web"} data-lens-card="" style={{ margin: "12px 16px 4px", padding: "13px 14px 12px", borderRadius: 18,
      background: a11y ? "rgba(255,252,244,0.94)" : bsurf("rgba(30,24,14,0.94)"), border: "1px solid " + (a11y ? pcolor("rgba(139,106,48,0.35)") : pcolor("rgba(214,178,102,0.35)")),
      boxShadow: a11y ? pcss("0 6px 20px rgba(120,90,30,0.12)") : "0 8px 24px rgba(0,0,0,0.45)", fontFamily: "Georgia, serif" }}>
      <div style={{ fontSize: tsize(15, 16), fontWeight: "bold", color: ink }}>Цвета не те? Это Samsung Internet</div>
      <div style={{ fontSize: tsize(13.5, 14.5), color: sub, lineHeight: 1.5, marginTop: 4 }}>
        Приложение открылось в Samsung Internet. В тёмной теме телефона он перекрашивает его по-своему, и золото становится оранжевым.
      </div>
      <ol style={{ margin: "8px 0 0", paddingLeft: 20, fontSize: tsize(13.5, 14.5), color: ink, lineHeight: 1.5 }}>
        {siSteps(apk).map((t) => <li key={t} style={{ marginTop: 3 }}>{t}</li>)}
      </ol>
      <div style={{ fontSize: tsize(13, 14), color: sub, lineHeight: 1.5, marginTop: 6 }}>{SI_ALT}</div>
      <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 8 }}>
        <button type="button" data-si-close="" onClick={close} style={{ border: "1px solid " + gold, borderRadius: 999, padding: "7px 16px", background: "transparent",
          color: ink, fontFamily: "Georgia, serif", fontSize: tsize(13.5, 14.5), cursor: "pointer" }}>Понятно</button>
      </div>
    </div>
  );
}
