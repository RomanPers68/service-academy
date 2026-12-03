// v230 (Доп. 556): старые автопроверки — починены, лишние убраны, известные устаревшие проверки списком. Владелец
// согласился: «Старые автопроверки. Часть из них больше не запускается: изменились пути и экраны… Нужные починю, лишние
// уберу». Прогон всех наборов — tools/claude/e2e-sweep.mjs, известные устаревшие проверки — tools/claude/e2e-known.json.
// Заодно настоящая ошибка, которую нашла старая проверка e2e-v142: термин глоссария в первом абзаце длинного урока
// терял подсветку (ui/screens-learning.jsx, partsIn).
import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { verdict, knownOf, summaryOf, archiveOf } from "../tools/claude/e2e-sweep.mjs";
import { unpc } from "./_unpc.js";   // v236 (Доп. 562): исходник без обёрток палитры — для сверки текста

const rd = (f) => unpc(readFileSync(f, "utf8"));

describe("v230 · версия и журнал", () => {
  it("сборка v230, Дополнение 556 со словами владельца, строки не длиннее 120", () => {
    const n = Number(/· сборка v(\d+)/.exec(rd("ui/menu-trainer.jsx"))[1]);
    const max = Math.max(...readdirSync("tests").map((f) => { const m = /^v(\d+)\.test\.js$/.exec(f); return m ? Number(m[1]) : 0; }));
    expect(n).toBe(max);
    expect(max).toBeGreaterThanOrEqual(230);
    const c = rd("CHANGES.md"), part = c.slice(c.indexOf("# Дополнение 556"));
    expect(part).toMatch(/^# Дополнение 556 — .*\(v230\)/);
    for (const w of ["Нужные починю, лишние уберу", "e2e-known.json", "e2e-sweep.mjs", "ЕГАИС", "app-api", "e2e-admin.mjs"]) expect(part, w).toContain(w);
    for (const line of part.split("\n")) expect(line.length, line).toBeLessThanOrEqual(120);
    expect(rd("tools/claude/README.md")).toContain("e2e-known.json");
  });
});

describe("v230 · известные устаревшие проверки (e2e-known.json)", () => {
  const K = JSON.parse(rd("tools/claude/e2e-known.json"));
  it("архив: старые наборы, которые обрываются на прежнем виде, — с причиной; прогон их пропускает", () => {
    const A = archiveOf(K);
    expect(Object.keys(A).length).toBeGreaterThan(0);
    for (const [f, why] of Object.entries(A)) {
      expect(existsSync("tools/claude/" + f), f).toBe(true);
      expect(String(why).length, f).toBeGreaterThan(30);
      expect(K[f], f + ": в архиве или в известных, не там и там").toBeUndefined();
    }
    expect(archiveOf({})).toEqual({});
    const sw = rd("tools/claude/e2e-sweep.mjs");
    expect(sw).toContain("(!arch[f] || named(f))");
    expect(sw).toContain("в архиве (не идут)");
  });
  it("в каждом наборе — группы [причина, начала названий]; набор есть в папке; причина названа", () => {
    for (const [f, groups] of Object.entries(K).filter(([k]) => k !== "_archive")) {
      expect(existsSync("tools/claude/" + f), f).toBe(true);
      expect(Array.isArray(groups) && groups.length > 0, f).toBe(true);
      for (const g of groups) {
        expect(Array.isArray(g) && g.length >= 2, f).toBe(true);
        expect(String(g[0]).length, f + ": причина").toBeGreaterThan(20);
        for (const p of g.slice(1)) expect(typeof p === "string" && p.length >= 10 && !/раздел дошёл до конца/.test(p), f + ": " + p).toBe(true);
      }
    }
  });
  it("набор, где падают только известные, — ok; новое падение — fail; упал до итога — crash", () => {
    const k = knownOf({ "a.mjs": [["вид сменили", "LENS: кнопка — линза", "LENS: ряд"]] }, "a.mjs");
    expect(k).toEqual([{ why: "вид сменили", pre: "LENS: кнопка — линза" }, { why: "вид сменили", pre: "LENS: ряд" }]);
    expect(verdict("✓ x\n✗ LENS: кнопка — линза — {\"bg\":1}\n✗ LENS: ряд — 2\n1 из 3 проверок прошли", 1, false, k)).toMatchObject({ state: "ok", known: 2, fails: [] });
    expect(verdict("✓ x\n✗ LENS: ряд\n✗ MENU: новое\n1 из 3 проверок прошли", 1, false, k)).toMatchObject({ state: "fail", known: 1, fails: ["✗ MENU: новое"] });
    expect(verdict("✓ x\n✗ LENS: ряд", 1, false, k).state).toBe("crash");
    expect(knownOf({}, "a.mjs")).toEqual([]);
    expect(summaryOf("\nИтого: 25 из 26")).toEqual({ passed: 25, total: 26 });
    expect(summaryOf("итог: 123 прошло, 1 упало")).toEqual({ passed: 123, total: 124 });   // e2e-v158
  });
  it("прогон берёт список сам; SWEEP_KNOWN — свой файл", () => {
    const S = rd("tools/claude/e2e-sweep.mjs");
    expect(S).toContain('const KNOWN_FILE = process.env.SWEEP_KNOWN || join(HERE, "e2e-known.json");');
    expect(S).toContain("...verdict(out, code, timedOut, known)");
  });
});

describe("v230 · лишние наборы убраны, нужные починены", () => {
  it("e2e-admin, e2e-editor, e2e-integration — убраны (экраны и запросы сменились, есть новые наборы)", () => {
    for (const f of ["e2e-admin.mjs", "e2e-editor.mjs", "e2e-integration.mjs"]) expect(existsSync("tools/claude/" + f), f).toBe(false);
    expect(rd("tools/claude/README.md")).not.toContain("node e2e-admin.mjs");
  });
  it("AI с v207 — через Supabase app-api: старые наборы ловят и его", () => {
    for (const f of ["e2e-v120.mjs", "e2e-v122.mjs", "e2e-v127.mjs", "e2e-v132.mjs", "e2e-v134.mjs"]) {
      expect(rd("tools/claude/" + f), f).toContain('if (/\\/functions\\/v1\\/app-api\\//.test(u)) return route.fulfill({ status: 404');
    }
    for (const f of ["e2e-v151.mjs", "e2e-v152.mjs", "e2e-v153.mjs", "e2e-v154.mjs"]) expect(rd("tools/claude/" + f), f).toContain("(app-)?api\\/");
  });
  it("план недели новичка — 13 шагов (v192 добавил «О нас»); отчёты без этапа — по-человечески; видео-знакомство не мешает", () => {
    expect(rd("tools/claude/e2e-v107.mjs")).toContain("сделано 1 из 13");
    expect(rd("tools/claude/e2e-v110.mjs")).toContain('"focus:2:1 d1:5:1 d2:4:1 d3:2:1"');
    expect(rd("tools/claude/e2e-report.mjs")).toContain("Отчёты появятся, когда владелец обновит сервер");
    expect(rd("tools/claude/e2e-table2.mjs")).toContain('seed["sa_intro_seen" + uk]');
  });
});

describe("v230 · термин глоссария в первом абзаце урока снова подсвечен", () => {
  const L = rd("ui/screens-learning.jsx");
  it("кусок строки — куски своей строки (partsIn): крупная первая мысль, её продолжение и текст между **…**", () => {
    expect(L).toContain("const parts = lineData ? lineData.parts : partsIn(text, hint);");
    expect(L).toContain("const host = processedLines.find((l) => l.parts.map((p) => p.text).join(\"\") === normLine(hint));");
    expect(L).toContain("if (a < b) out.push(!p.isPlain && a === o && b === o + p.text.length ? p : { text: p.text.slice(a - o, b - o), isPlain: true });");
    expect(L).toContain(": highlightTerms(leadInfo.lead, undefined, line);");
    expect(L).toContain("if (!text.includes(\"**\")) return highlightTerms(text, st, line);");
    expect(L).toContain("const normalizedLine = normLine(line);");
  });
});

// ── Тёмная тема: части, которые рисует браузер, и значки, вписанные тёмным под золотую кнопку ──
// Владелец (30.11, снимки «Часы работы» и «+ Новый урок»): «Увидел в темной теме элементы которые должны быть светлыми.
// Проверишь ещё где есть подобное?». Обход всех экранов — tools/claude/theme-audit.mjs, проверка в браузере — e2e-v230.
describe("v230 · тёмная тема без «светлых» частей", () => {
  it("системная тема как у приложения: тёмная — dark, «Для чтения» — light, вход (всегда тёмный) — dark", () => {
    const css = rd("ui/css.js");
    // v244 (Доп. 570): с «only» — тёмный режим браузера (Chrome, Samsung Internet) не перекрашивает
    expect(css).toContain("html { color-scheme: only dark; }");
    expect(css).toContain("html.sa-light { color-scheme: only light; }");
    expect(css).toContain("html.sa-light [data-lens-dark] { color-scheme: only dark; }");
    expect(css).toContain("Увидел в темной");
  });
  // «Линза» перекрашивает главную кнопку в стекло со светлой надписью (color — !important), а цвет значка или подписи,
  // вписанный внутрь кнопки руками, остаётся прежним: тёмный значок на тёмном стекле (так было с «+» у «Новый урок»)
  const lum = (h) => { let s = h.replace("#", ""); if (s.length === 3) s = s.split("").map((c) => c + c).join("");
    const [r, g, b] = [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const openEnd = (src, i) => { let d = 0, q = null; for (let k = i; k < src.length; k++) { const c = src[k];
    if (q) { if (c === "\\") { k++; continue; } if (c === q) q = null; continue; }
    if (d > 0 && (c === '"' || c === "'" || c === "`")) { q = c; continue; }
    if (c === "{") d++; else if (c === "}") d--; else if (c === ">" && d === 0) return { end: k, self: src[k - 1] === "/" }; } return null; };
  const closeOf = (src, tag, from) => { const re = new RegExp("<" + tag + "[\\s>]|</" + tag + ">", "g"); re.lastIndex = from; let d = 1, m;
    while ((m = re.exec(src))) { if (m[0][1] === "/") { d--; if (d === 0) return m.index; } else { const oe = openEnd(src, m.index); if (oe && !oe.self) d++; } } return -1; };
  // значки, которым «Линза» сама даёт цвет надписи (ui/home-look.jsx: [data-voices-all], [data-voices-pause] path{fill:currentColor})
  const CSS_FIXED = /data-voices-(all|pause)/;
  it("внутри главных кнопок «Линзы» — ни одного тёмного цвета, вписанного руками (значок — currentColor)", () => {
    const bad = [];
    for (const f of readdirSync("ui").filter((n) => /\.jsx?$/.test(n))) {
      const src = rd("ui/" + f); const re = /data-lens-btn="main"/g; let m;
      while ((m = re.exec(src))) {
        const before = src.slice(Math.max(0, m.index - 3000), m.index);
        const tm = [...before.matchAll(/<([a-zA-Z][\w.]*)\b/g)].pop(); if (!tm) continue;
        const start = m.index - before.length + tm.index, oe = openEnd(src, start);
        if (!oe || oe.end < m.index || oe.self || CSS_FIXED.test(src.slice(start, oe.end))) continue;
        const ce = closeOf(src, tm[1], oe.end + 1); if (ce < 0) continue;
        const dark = [...src.slice(oe.end + 1, ce).matchAll(/#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b/g)].map((x) => x[0]).filter((h) => lum(h) < 0.08);
        if (dark.length) bad.push(f + ":" + src.slice(0, m.index).split("\n").length + " " + dark.join(" "));
      }
    }
    expect(bad).toEqual([]);
  });
  it("«+ Новый урок», «Распечатать», PIN наставника и заметка глоссария", () => {
    const ce = rd("ui/content-editor.jsx");
    expect(ce).toContain('{ico.plus("currentColor")} Новый урок');
    expect(ce).not.toContain('ico.plus("#1F160A")');
    const tc = rd("ui/training-card.jsx");
    expect(tc).toMatch(/<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor"/);
    expect(tc).not.toContain('stroke="#1A1008"');
    expect(rd("ui/screens-team.jsx")).toContain('color: canSave ? "#1A1008" : T.modSub.color');
    expect(rd("ui/screens-learning.jsx")).toContain('color: `${color || GOLD}${a11y ? "CC" : "DD"}`');
  });
  it("обход тем: экраны трёх людей в обеих темах, находки ICON / TEXT / FIELD / NATIVE, снимки", () => {
    const a = rd("tools/claude/theme-audit.mjs");
    for (const w of ["ICON", "TEXT", "FIELD", "NATIVE", "colorScheme", "__saNav", "contentEditor", "schedule", "[aria-label^=\"Для чтения\"]"]) expect(a, w).toContain(w);
    expect(rd("tools/claude/README.md")).toContain("theme-audit.mjs");
  });
});

// ── Файлы в редакторе контента: PDF и Word ──
// Владелец (30.11): «мы в редактор контента можем добавить возможность загружать PDF и Word файлы?» и со снимком
// редактора: «Ну вот, в редакторе контента нет вставки файлов😉 А желательно что бы были😉».
describe("v230 · файлы в редакторе контента", () => {
  it("readDocFile: PDF — файлом (до 3 МБ), Word и текст — текстом, старый .doc и другое — причина словами", async () => {
    const { readDocFile, withDocText, DOC_PDF_BIG, DOC_OLD, DOC_OTHER, DOC_PDF_MAX } = await import("../lib/file-kind.js");
    const prev = globalThis.FileReader;
    globalThis.FileReader = class { readAsDataURL(f) { f.arrayBuffer().then((b) => { this.result = "data:application/pdf;base64," + Buffer.from(b).toString("base64"); this.onload && this.onload(); }); } };
    try {
      const pdf = new File(["%PDF-1.4 e2e"], "Стандарт.pdf", { type: "application/pdf" });
      expect(await readDocFile(pdf)).toEqual({ kind: "pdf", name: "Стандарт.pdf", b64: Buffer.from("%PDF-1.4 e2e").toString("base64") });
      const big = { name: "big.pdf", type: "application/pdf", size: DOC_PDF_MAX + 1 };
      expect(await readDocFile(big)).toEqual({ err: DOC_PDF_BIG });
      expect(await readDocFile(big, DOC_PDF_MAX, "своя причина")).toEqual({ err: "своя причина" });
      expect(await readDocFile(new File(["Правило 1\nПравило 2\n"], "правила.txt", { type: "text/plain" }))).toEqual({ kind: "text", name: "правила.txt", text: "Правило 1\nПравило 2" });
      expect(await readDocFile(new File(["  \n "], "пусто.txt", { type: "text/plain" }))).toEqual({ err: "В файле не нашлось текста." });
      expect(await readDocFile(new File(["x"], "старый.doc", { type: "application/msword" }))).toEqual({ err: DOC_OLD });
      expect(await readDocFile(new File(["x"], "фото.jpg", { type: "image/jpeg" }))).toEqual({ err: DOC_OTHER });
      const broken = await readDocFile(new File(["не zip"], "битый.docx", { type: "" }));
      expect(broken.err).toMatch(/Word \(\.docx\)|прочитать файл/);
    } finally { globalThis.FileReader = prev; }
    expect(withDocText("", "Текст")).toBe("Текст");
    expect(withDocText("Своё   \n\n", "Из файла")).toBe("Своё\n\nИз файла");
    expect(DOC_OLD).toBe("Старый формат Word (.doc) не открыть. Сохрани документ как .docx или PDF.");
  });
  it("урок: «Урок из файла» на первом экране и в ассистенте, «Из файла» у текста урока, «PDF или Word» в «Урок из текста»", () => {
    const ce = rd("ui/content-editor.jsx");
    expect(ce).toContain('import { DOC_ACCEPT, readDocFile, withDocText } from "../lib/file-kind";');
    expect((ce.match(/accept=\{DOC_ACCEPT\}/g) || []).length).toBe(4);
    expect(ce).not.toContain('accept="application/pdf"');
    for (const w of ["data-ce-from-file", "Урок из файла · PDF или Word", "data-ce-ai-file", "data-ce-ins-file", "Из файла", "data-ce-doc", '"PDF или Word"',
      "можно прикрепить регламент в PDF или Word", "PDF телефон сам не читает", "Вставлен текст из «", "Урок соберётся из первых", "Текст из «"]) expect(ce, w).toContain(w);
    expect(ce).toContain("export const LESSON_SRC_MAX = 30000;");
    expect(rd("api/lesson-assist.js")).toContain("const material = cut(text, 30000).trim();");
  });
  it("справочник: «Главы из документа» и «Глава из материала» принимают Word, текст — в поле", () => {
    for (const f of ["ui/ref-split.jsx", "ui/ref-assist.jsx"]) {
      const s = rd(f);
      expect(s, f).toContain("accept={DOC_ACCEPT}");
      expect(s, f).not.toContain('accept="application/pdf"');
      expect(s, f).toContain('"PDF или Word"');
      expect(s, f).toContain("readDocFile(file, REF_AI_PDF_MAX, REF_PDF_BIG)");
      expect(s, f).toContain("withDocText(");
    }
    expect(rd("ui/ref-split.jsx")).toContain("Вставь документ целиком или прикрепи PDF или Word.");
  });
  it("демо: «Урок из текста» отвечает уроком и записывает, что ушло (текст или PDF); проверка в браузере — e2e-v230", () => {
    const b = rd("tools/claude/demo-app/boot.js");
    expect(b).toContain('if (b.mode === "lesson") {');
    expect(b).toContain("window.__demoLessonCalls");
    const e = rd("tools/claude/e2e-v230.mjs");
    for (const w of ["SCHEME", "PLUS", "PIN", "LIST", "INS", "AIFILE", "REF", "ERR"]) expect(e, w).toContain(w + ":");
  });
});

// ── «Для чтения»: обратное — золото и цвета тёмной темы на светлом фоне (обход тем нашёл 47 мест, осталось 13 значков-украшений) ──
describe("v230 · «Для чтения» без бледного золота", () => {
  it("надписи и значки берут тёмные варианты цветов в светлой теме", () => {
    expect(rd("ui/cocktails.jsx")).toContain('const goldT = a11y ? "#7A5D2A" : GOLD;');
    expect(rd("ui/cocktails.jsx").split("\n").slice(48).join("\n")).not.toMatch(/\bGOLD\b(?!;)/);
    const g = rd("ui/screens-gamification.jsx");
    expect(g).toContain('const goldOf = (T) => (T && T.a11y ? "#7A5D2A" : GOLD);');
    expect(g).toContain('const gold = T && T.a11y ? "#7A5D2A" : GOLD;');
    expect(g).toContain('color: tab === id ? (a11y ? "#2A1F0E" : "#1A1008")');
    expect(g).not.toMatch(/\(GOLD, *\d+\)/);
    const t = rd("ui/screens-team.jsx");
    expect(t).toContain('const goldT = a11y ? "#7A5D2A" : GOLD;');
    expect(t).toContain('{ color:a11y ? "#2F7A4F" : GREEN, label:"Активен" }');
    expect(rd("ui/concept.jsx")).toContain('gold: "#7A5D2A" }');
    expect(rd("ui/server.jsx")).toContain('color: a11y ? "#7A5D2A" : GOLD, margin: "4px 2px 8px"');
    expect(rd("ui/menu-trainer.jsx")).toMatch(/color: a11y \? "#A4452A" : red[^>]*>\s*· в стопе \{stopped\}|в стопе/);
    expect(rd("ui/menu-trainer.jsx")).not.toContain("redInk");   // был вне MenuEditor — экран редактора падал (e2e-v117 поймал)
    expect(rd("ui/screens-exam.jsx")).toContain("const color = inkOf(r.color || GOLD, a11y);");
    expect((rd("ui/guestbook.jsx").match(/stroke=\{goldText\(a11y\)\}/g) || []).length).toBe(2);
    expect(rd("ui/css.js")).toContain("html.sa-light .sa-schedno svg{stroke:#7A5D2A}");
    expect(g).not.toContain("stroke={GOLD}");
    expect(rd("ui/league.jsx")).toContain('stroke={a11y ? "#7A5D2A" : GOLD}');
    expect(rd("ui/screens-admin.jsx")).toContain('color: a11y ? "#8A6414" : "#D6A33A"');
  });
  it("попутно: бокал цели дня после «Урок пройден» доливается один раз (строка, созданная заново, помнит налитое)", () => {
    const d = rd("ui/lesson-done.jsx");
    expect(d).toContain('let shown = { key: "", pct: 0 };');
    expect(d).toContain("shown.key === key ? shown.pct : n.goal.from");
    expect(d).toContain("setPct(to); shown = { key, pct: to };");
  });
  it("попутно: «xMidYEnd» в бокале бар-лаборатории — ошибка в консоли на каждом показе; теперь xMidYMax", () => {
    expect(rd("ui/bar-lab.jsx")).toContain('preserveAspectRatio="xMidYMax meet"');
    expect(rd("ui/bar-lab.jsx")).not.toContain('"xMidYEnd');
  });
});
