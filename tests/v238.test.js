// v238 (Доп. 564): подсказка к кисти «Внешний вид» — так же, как остальные подсказки приложения
// (data/hints.js, useHintOnce, HintBubble с обводкой цели). Владелец по демо v237: «Да😉 И давай на кисточку сделаем
// подсказку 😉 Как устроено в приложении😉».
import { describe, it, expect, beforeEach } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { HINTS, HINTS_VERSION, hintsFor } from "../data/hints.js";

const store = {};
globalThis.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; },
  get length() { return Object.keys(store).length; }, key: (i) => Object.keys(store)[i] ?? null };
if (typeof globalThis.window === "undefined") globalThis.window = globalThis;
if (typeof globalThis.navigator === "undefined") globalThis.navigator = { userAgent: "node", onLine: true };

const rd = (f) => readFileSync(f, "utf8");
const KEY = "sa_hint_v" + HINTS_VERSION + "_top_brush";

describe("v238 · версия и журнал", () => {
  it("сборка — последняя версия с тестом; Дополнение 564 со словами владельца, строки до 120", () => {
    const n = Number(/· сборка v(\d+)/.exec(rd("ui/menu-trainer.jsx"))[1]);
    const max = Math.max(...readdirSync("tests").map((f) => { const m = /^v(\d+)\.test\.js$/.exec(f); return m ? Number(m[1]) : 0; }));
    expect(n).toBe(max);
    expect(n).toBeGreaterThanOrEqual(238);
    const c = rd("CHANGES.md"), part = c.slice(c.indexOf("# Дополнение 564"));
    expect(part).toMatch(/^# Дополнение 564 — .*\(v238\)/);
    for (const w of ["давай на кисточку сделаем подсказку", "Как устроено в приложении", "top_brush", "passTap", "markHintSeen"]) expect(part, w).toContain(w);
    const end = part.indexOf("\n# Дополнение", 10), own = end > 0 ? part.slice(0, end) : part;
    for (const line of own.split("\n")) expect(line.length, line).toBeLessThanOrEqual(120);
  });
});

describe("v238 · текст подсказки (data/hints.js)", () => {
  it("один шаг: что за кистью и что видно только тебе; по правилам файла — без тире, одно-два предложения", () => {
    const s = hintsFor("top_brush");
    expect(s).toEqual(["Кисть открывает «Внешний вид»: светлая тема, крупный текст, цвет и вид приложения. Меняется только у тебя."]);
    expect(s[0]).not.toMatch(/—|–/);
    expect(s[0].match(/[.!?](?=\s|$)/g).length).toBeLessThanOrEqual(2);
    // версия подсказок прежняя: остальные заново не показываются
    expect(HINTS_VERSION).toBe(5);
    expect(Object.keys(HINTS).indexOf("top_brush")).toBe(Object.keys(HINTS).indexOf("track_orb") + 1);
  });
  it("демо и e2e-наборы отмечают все ключи HINTS «видел» — новая подсказка им не мешает", () => {
    expect(rd("tools/claude/demo-app/boot.js")).toContain('for (const k of Object.keys(HINTS)) if (k !== "barCard") s["sa_hint_v" + HINTS_VERSION + "_" + k] = "1";');
  });
});

describe("v238 · главная: когда и как показывается", () => {
  const rs = rd("ui/screens-roleselect.jsx");
  it("крючок — после тура главной и ярлычка роли, без chain: в один заход с ними не показывается", () => {
    const iHome = rs.indexOf('useHintOnce(hintKey("home", isBoss)'), iOrb = rs.indexOf('useHintOnce("track_orb"'), iBrush = rs.indexOf('useHintOnce("top_brush"');
    expect(iHome).toBeGreaterThan(0);
    expect(iOrb).toBeGreaterThan(iHome);
    expect(iBrush).toBeGreaterThan(iOrb);
    expect(rs).toContain('const [brushHint, brushHintDone] = useHintOnce("top_brush", !!role && !!profile && hintsReady && !homeHint && !orbHint && hintsFor("top_brush").length > 0);');
  });
  it("пузырь привязан к кисти (id sa-top-brush), в «Линзе» обводка круглая, тап по кисти проходит насквозь", () => {
    expect(rs).toContain('{brushHint && hintsReady && !homeHint && !orbHint ? (');
    expect(rs).toContain('<HintBubble a11y={a11y} text={hintsFor("top_brush")[0]} anchorId="sa-top-brush" round={lensOn(look)} passTap onClose={brushHintDone} />');   // v243: и виды поверх «Линзы»
    // пузырь — в начале главной (портал поверх всего; не нашлась кисть — встанет рядом с верхней строкой)
    const root = rs.indexOf("data-home-tail={fitOn && fit.tail !== null ? fit.tail : undefined}>");
    expect(rs.indexOf('anchorId="sa-top-brush"')).toBeGreaterThan(root);
    expect(rs.indexOf('anchorId="sa-top-brush"') - root).toBeLessThan(700);
  });
  it("App: у кисти id, нажатие на кисть отмечает подсказку «видел» (нашёл сам — подсказка не нужна)", () => {
    const app = rd("App.jsx");
    expect(app).toContain('import { Confetti, TimerBar, SayAloud, markHintSeen } from "./ui/widgets";');
    expect(app).toContain('id="sa-top-brush" data-top-brush data-lens="disc"');
    expect(app).toContain('vibrate("light"); markHintSeen("top_brush"); navigate("appearance"); }}');   // v244: перед этим — проверка долгого нажатия
    expect(app.match(/id="sa-top-brush"/g)).toHaveLength(1);
  });
});

describe("v238 · отметка «видел» и пауза между подсказками", () => {
  beforeEach(() => { for (const k of Object.keys(store)) delete store[k]; });
  it("markHintSeen ставит тот же ключ, что и закрытие подсказки", async () => {
    const { markHintSeen } = await import("../ui/widgets.jsx");
    expect(store[KEY]).toBeUndefined();
    markHintSeen("top_brush");
    expect(store[KEY]).toBe("1");
    expect(rd("ui/widgets.jsx")).toContain('localStorage.setItem("sa_hint_v" + HINTS_VERSION + "_" + key, "1");');
  });
  it("после тура главной или ярлычка роли подсказка к кисти ждёт 10 минут", async () => {
    const { hintBudgetFree, HINT_GAP_MS } = await import("../ui/widgets.jsx");
    const t = 1_800_000_000_000;
    store.sa_hint_last = JSON.stringify({ k: "track_orb", t });
    expect(hintBudgetFree("top_brush", t + 1000)).toBe(false);
    expect(hintBudgetFree("top_brush", t + HINT_GAP_MS - 1)).toBe(false);
    expect(hintBudgetFree("top_brush", t + HINT_GAP_MS)).toBe(true);
    store.sa_hint_last = JSON.stringify({ k: "home_staff", t });
    expect(hintBudgetFree("top_brush", t + 60_000)).toBe(false);
  });
});
