// ui/training-card.jsx
// «Карта обучения» — печатный документ для личного дела сотрудника.
// Собирается из данных приложения: треки, экзамены (с переаттестацией),
// допуски наставника. Кнопка «Распечатать» → системный диалог печати,
// откуда сохраняется в PDF. Сам лист всегда «бумажный» (светлый) —
// это документ, а не экран; рамка вокруг подстраивается под тему.

import { pcolor, pcss } from "../lib/palette.js";   // v236 (Доп. 562): цвета в палитре сотрудника (lib/palette.js)
import { hintsFor } from "../data/hints";
import { useHintOnce, HintBubble } from "./widgets";
import React from "react";
import { MODULES, programOf } from "../data/modules";
import { ROLES } from "../data/roles";
import { ROLE_SKILLS } from "../data/skills";
import { onActivate, vibrate } from "../lib/utils";
import { GOLD, labelStyle } from "./tokens";
import { positionLabel } from "../data/positions";

// Допуски наставника — тот же ключ, что в ui/mentor.jsx
const loadSkills = (profile) => {
  try { return JSON.parse(localStorage.getItem(`sa_skills_${(profile?.name || "guest")}|${(profile?.surname || "")}`.toLowerCase()) || "{}"); }
  catch (e) { return {}; }
};

const fmtDate = (d) => { try { return new Date(d).toLocaleDateString("ru-RU"); } catch (e) { return String(d || ""); } };

export function TrainingCardScreen({ T, a11y, profile, completed = {}, quizDone = {}, examResults = {}, onBack }) {
  // Подсказка экрана — один раз при первом входе (правка 171)
  const [tcHint, tcHintDone] = useHintOnce("trainingCard");
  const [tcStep, setTCStep] = React.useState(0);
  const tcSteps = hintsFor("trainingCard");
  const skills = React.useMemo(() => loadSkills(profile), [profile]);
  const today = new Date().toLocaleDateString("ru-RU");
  const posLabel = positionLabel(profile?.position);   // v59: один словарь должностей

  // Прогресс по каждому треку
  const tracks = ROLES.map(r => {
    const mods = programOf(r.id);   // свои разделы — как родные (правка 167)
    const ls = mods.flatMap(m => (m.lessons || [])).filter(l => l.type !== "result");
    const total = ls.length;
    const done = ls.filter(l => (l.type === "quiz" ? quizDone[l.id] : completed[l.id])).length;
    return { r, total, done, pct: total ? Math.round((done / total) * 100) : 0 };
  }).filter(t => t.total > 0);

  // Экзамены + срок действия (12 мес — как на экране «Сертификаты»)
  const exams = ROLES.map(r => ({ r, res: examResults[r.id] })).filter(x => x.res && x.res.passed).map(x => {
    let until = null, expired = false;
    if (x.res.date) {
      const d = new Date(x.res.date);
      if (!isNaN(d)) { until = new Date(d); until.setMonth(until.getMonth() + 12); expired = until < new Date(); }
    }
    return { ...x, until, expired };
  });

  // Подтверждённые допуски с подписями навыков
  const skillLabel = {};
  Object.values(ROLE_SKILLS || {}).forEach(list => (list || []).forEach(s => { skillLabel[s.id] = s.label; }));
  const confirmed = Object.entries(skills).map(([id, rec]) => ({ id, ...rec, label: skillLabel[id] || (rec && rec.label) || id }));

  const doPrint = () => { vibrate("light"); try { window.print(); } catch (e) {} };

  const gold = pcolor("#7A5D2A");       // золото документа — глубокое, печатное
  const ink = "#2A1F0E";
  const line = pcss("1px solid rgba(139,106,48,0.35)");

  return (
    <div style={T.screen} className="sa-screen">
      {tcHint && tcSteps.length ? (
        <HintBubble a11y={a11y} text={tcSteps[tcStep]} arrow="up"
          step={tcStep + 1} total={tcSteps.length}
          onNext={tcStep >= tcSteps.length - 1 ? null : () => setTCStep(v => v + 1)}
          onClose={tcHintDone} />
      ) : null}
      {/* Печатаем только сам лист */}
      <style>{`@media print {
        body * { visibility: hidden !important; }
        #sa-print-card, #sa-print-card * { visibility: visible !important; }
        #sa-print-card { position: absolute !important; left: 0; top: 0; width: 100% !important; margin: 0 !important; border-radius: 0 !important; box-shadow: none !important; }
      }`}</style>

      <div style={T.lessHead}>
        <button className="sa-hit" style={T.backBtn2} data-lens="back" aria-label="Вернуться" onClick={onBack}>‹</button>
        <div style={T.lessHeadTitle}>Карта обучения</div>
      </div>

      <div style={{ padding: "6px 16px 4px", color: T.modSub?.color, fontSize: 12.5, lineHeight: 1.55 }}>
        Документ для личного дела. «Распечатать» откроет системный диалог, там же можно сохранить в PDF.
      </div>

      {/* ── Лист-документ: всегда светлая «бумага» ── */}
      <div id="sa-print-card" style={{
        margin: "12px 14px 14px", padding: "22px 20px", borderRadius: 6,
        background: "linear-gradient(170deg, #F5EFE2 0%, #F0E8D8 100%)",
        border: pcss("1px solid rgba(139,106,48,0.45)"),
        boxShadow: a11y ? pcss("0 4px 16px rgba(120,85,25,0.22)") : "0 8px 26px rgba(0,0,0,0.5)",
        color: ink, fontFamily: "Georgia, 'Times New Roman', serif",
      }}>
        {/* Шапка документа */}
        <div style={{ textAlign: "center", borderBottom: `2px solid ${gold}`, paddingBottom: 12, marginBottom: 12 }}>
          {/* v73 (Доп. 386): шапка и заголовки разделов — курсивом, обычными буквами, без звёздочек; штамп «SA · дата» внизу — как был */}
          {/* знак — прописными с засечками, как на логотипе и сертификате (v73: без ✦ и моноширинного) */}
          <div style={{ fontFamily: "Georgia, serif", fontSize: 9.5, letterSpacing: 3, textTransform: "uppercase", color: gold }}>Service Academy</div>
          <div style={{ fontSize: 18, fontWeight: "bold", marginTop: 4 }}>Карта обучения сотрудника</div>
          <div style={{ fontSize: 11, color: "#735F44", marginTop: 2 }}>сформирована {today}</div>
        </div>

        {/* Сотрудник */}
        <table style={{ width: "100%", fontSize: 12.5, borderCollapse: "collapse", marginBottom: 16 }}><tbody>
          {[["Сотрудник", `${profile?.name || ""} ${profile?.surname || ""}`.trim()],
            ["Ресторан", profile?.restaurant || "—"],
            ["Должность", posLabel]].map(([k, v]) => (
            <tr key={k}>
              <td style={{ padding: "4px 0", color: "#735F44", width: "34%" }}>{k}</td>
              <td style={{ padding: "4px 0", fontWeight: "bold" }}>{v}</td>
            </tr>
          ))}
        </tbody></table>

        {/* Треки обучения */}
        <div style={{ ...labelStyle(11.5), color: gold, borderBottom: line, paddingBottom: 4, marginBottom: 8 }}>Треки обучения</div>
        <table style={{ width: "100%", fontSize: 12.5, borderCollapse: "collapse", marginBottom: 16 }}><tbody>
          {tracks.map(({ r, done, total, pct }) => (
            <tr key={r.id} style={{ borderBottom: pcss("1px solid rgba(139,106,48,0.15)") }}>
              <td style={{ padding: "6px 0" }}>{r.label}</td>
              <td style={{ padding: "6px 0", color: "#735F44", textAlign: "right", whiteSpace: "nowrap" }}>{done} / {total}</td>
              <td style={{ padding: "6px 0 6px 12px", fontWeight: "bold", textAlign: "right", width: 64, color: pct === 100 ? "#2A6B45" : ink }}>{pct === 100 ? "100% ✓" : `${pct}%`}</td>
            </tr>
          ))}
        </tbody></table>

        {/* Экзамены */}
        <div style={{ ...labelStyle(11.5), color: gold, borderBottom: line, paddingBottom: 4, marginBottom: 8 }}>Экзамены и сертификаты</div>
        {exams.length === 0
          ? <div style={{ fontSize: 12.5, color: "#735F44", marginBottom: 16 }}>Экзамены пока не сданы.</div>
          : <table style={{ width: "100%", fontSize: 12.5, borderCollapse: "collapse", marginBottom: 16 }}><tbody>
              {exams.map(({ r, res, until, expired }) => (
                <tr key={r.id} style={{ borderBottom: pcss("1px solid rgba(139,106,48,0.15)") }}>
                  <td style={{ padding: "6px 0" }}>{r.label}</td>
                  <td style={{ padding: "6px 0", textAlign: "right", fontWeight: "bold", whiteSpace: "nowrap" }}>{res.score}%</td>
                  <td style={{ padding: "6px 0 6px 12px", textAlign: "right", color: expired ? "#8B3020" : "#735F44", fontSize: 11, whiteSpace: "nowrap" }}>
                    {fmtDate(res.date)}{until ? (expired ? " · срок истёк" : ` · до ${fmtDate(until)}`) : ""}
                  </td>
                </tr>
              ))}
            </tbody></table>}

        {/* Допуски наставника */}
        <div style={{ ...labelStyle(11.5), color: gold, borderBottom: line, paddingBottom: 4, marginBottom: 8 }}>Допуски наставника</div>
        {confirmed.length === 0
          ? <div style={{ fontSize: 12.5, color: "#735F44", marginBottom: 16 }}>Подтверждённых навыков пока нет.</div>
          : <table style={{ width: "100%", fontSize: 12.5, borderCollapse: "collapse", marginBottom: 16 }}><tbody>
              {confirmed.map(s => (
                <tr key={s.id} style={{ borderBottom: pcss("1px solid rgba(139,106,48,0.15)") }}>
                  <td style={{ padding: "5px 0", lineHeight: 1.35 }}>{s.label}</td>
                  <td style={{ padding: "5px 0 5px 12px", textAlign: "right", color: "#735F44", fontSize: 11, whiteSpace: "nowrap" }}>
                    {s.mentor} · {s.date}{s.hall ? " · в зале ✓" : s.verified ? " · PIN ✓" : ""}
                  </td>
                </tr>
              ))}
            </tbody></table>}

        {/* Подвал документа */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", borderTop: `2px solid ${gold}`, paddingTop: 10, marginTop: 4 }}>
          <div style={{ fontSize: 9, color: "#735F44", lineHeight: 1.5 }}>
            Данные из приложения Service Academy.<br />Допуски с отметкой «PIN ✓» заверены наставником через сервер.
          </div>
          <div style={{ fontFamily: "monospace", fontSize: 9, letterSpacing: 1.5, color: gold, border: pcss`1px solid rgba(139,106,48,0.5)`, borderRadius: 9, padding: "4px 9px", transform: "rotate(-4deg)", flexShrink: 0 }}>SA · {today}</div>
        </div>
      </div>

      {/* Кнопка печати — на экране, но не на бумаге. v230 (Доп. 556): значок — цветом надписи (currentColor): в «Линзе»
          кнопка — стекло со светлой надписью, а вписанный тёмный значок пропадал в тёмной теме */}
      <div style={{ padding: "0 16px 26px" }} className="sa-no-print">
        <button className="sa-btn" data-lens-btn="main" onClick={doPrint} {...onActivate(doPrint)}
          style={{ width: "100%", padding: "13px", borderRadius: 12, border: "none", background: pcss`linear-gradient(135deg, ${GOLD}, #7A5D2A)`, color: "#1A1008", fontFamily: "Georgia, serif", fontWeight: "bold", fontSize: 14, cursor: "pointer" }}>
          <span style={{ display: "inline-flex", verticalAlign: "-3px", marginRight: 8 }}>
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M7 3h10v6H7z"/><path d="M5 9h14a2 2 0 0 1 2 2v6h-4v4H7v-4H3v-6a2 2 0 0 1 2-2z"/><path d="M7 15h10"/></svg>
          </span>Распечатать · сохранить в PDF
        </button>
        <div style={{ textAlign: "center", marginTop: 8, color: T.modSub?.color, fontSize: 11, lineHeight: 1.5 }}>
          Если диалог печати не открылся (в Telegram такое бывает), открой приложение в обычном браузере по той же ссылке.
        </div>
      </div>
    </div>
  );
}
