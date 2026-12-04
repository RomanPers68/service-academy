// v241 (Доп. 567): главная под себя — скрыть ненужные блоки и поменять их порядок (последняя из девяти идей,
// владелец: «Да, давай все»). И: смена темы, размера или спокойного режима больше не «въезжает» экран заново.
import { describe, it, expect, beforeEach } from "vitest";
import React from "react";
import { renderToString } from "react-dom/server";
import { readFileSync, readdirSync } from "node:fs";

const store = {};
globalThis.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; },
  get length() { return Object.keys(store).length; }, key: (i) => Object.keys(store)[i] ?? null };
globalThis.sessionStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
if (typeof globalThis.window === "undefined") globalThis.window = globalThis;
if (typeof globalThis.navigator === "undefined") globalThis.navigator = { userAgent: "node", onLine: true };

const HB = await import("../lib/home-blocks.js");
const rd = (f) => readFileSync(f, "utf8");
const h = React.createElement;
const R = (el) => renderToString(el).replace(/<!-- -->/g, "");
const getOf = (o) => (k) => (k in o ? o[k] : null);
const T = { screen: {}, lessHead: {}, backBtn2: {}, lessHeadTitle: {}, modCard: {}, modTitle: { color: "#EFE4C8" }, modSub: { color: "#9C8760" }, modArrow: {}, para: {} };

describe("v241 · версия и журнал", () => {
  it("сборка — последняя версия с тестом; Дополнение 567 со словами владельца, строки до 120", () => {
    const n = Number(/· сборка v(\d+)/.exec(rd("ui/menu-trainer.jsx"))[1]);
    const max = Math.max(...readdirSync("tests").map((f) => { const m = /^v(\d+)\.test\.js$/.exec(f); return m ? Number(m[1]) : 0; }));
    expect(n).toBe(max);
    expect(n).toBeGreaterThanOrEqual(241);
    const c = rd("CHANGES.md"), part = c.slice(c.indexOf("# Дополнение 567"));
    expect(part).toMatch(/^# Дополнение 567 — .*\(v241\)/);
    for (const w of ["Главная под себя", "Да, давай все", "lib/home-blocks.js", "SOS", "CSS order", "въезд"]) expect(part, w).toContain(w);
    const end = part.indexOf("\n# Дополнение", 10), own = end > 0 ? part.slice(0, end) : part;
    for (const line of own.split("\n")) expect(line.length, line).toBeLessThanOrEqual(120);
  });
});

describe("v241 · порядок и скрытые (lib/home-blocks.js)", () => {
  beforeEach(() => { for (const k of Object.keys(store)) delete store[k]; });
  it("четыре блока по порядку; скрыть — полоску дня, следующий шаг и плитки по отдельности; инструменты с SOS — нет", () => {
    expect(HB.ORDERABLE).toEqual(["day", "now", "tiles", "tools"]);
    expect(HB.HIDEABLE).toEqual(["day", "now", "schedule", "book"]);
    expect(HB.HIDEABLE).not.toContain("tools");
    expect(HB.BLOCK_NAMES).toMatchObject({ day: "Полоска дня", now: "Следующий шаг", tiles: "График и Книга отзывов", tools: "Инструменты и SOS" });
  });
  it("чтение: неизвестное и повторы — мимо, недостающее — в конец; битая запись — как было", () => {
    expect(HB.homeBlocks(getOf({}))).toEqual({ order: HB.ORDERABLE, hidden: [] });
    expect(HB.homeBlocks(getOf({ sa_home_blocks: "{oops" }))).toEqual({ order: HB.ORDERABLE, hidden: [] });
    expect(HB.homeBlocks(getOf({ sa_home_blocks: JSON.stringify({ order: ["tools", "tools", "x", "day"], hidden: ["tools", "book", "book", "quote"] }) })))
      .toEqual({ order: ["tools", "day", "now", "tiles"], hidden: ["book"] });
  });
  it("сдвиг и показ: на краю — без изменений; «как было» не хранится", () => {
    expect(HB.moveBlock(HB.ORDERABLE, "tools", -1)).toEqual(["day", "now", "tools", "tiles"]);
    expect(HB.moveBlock(HB.ORDERABLE, "day", -1)).toBe(HB.ORDERABLE);
    expect(HB.moveBlock(HB.ORDERABLE, "tools", 1)).toBe(HB.ORDERABLE);
    const cfg = { order: HB.ORDERABLE, hidden: [] };
    expect(HB.toggleBlock(cfg, "now")).toEqual({ order: HB.ORDERABLE, hidden: ["now"] });
    expect(HB.toggleBlock(HB.toggleBlock(cfg, "now"), "now")).toEqual(cfg);
    expect(HB.toggleBlock(cfg, "tools")).toBe(cfg);
    HB.setHomeBlocks({ order: ["now", "day", "tiles", "tools"], hidden: ["schedule"] });
    expect(JSON.parse(store.sa_home_blocks)).toEqual({ order: ["now", "day", "tiles", "tools"], hidden: ["schedule"] });
    HB.setHomeBlocks({ order: HB.ORDERABLE, hidden: [] });
    expect(store.sa_home_blocks).toBeUndefined();
    expect(HB.isDefaultBlocks(HB.homeBlocks(getOf({})))).toBe(true);
    expect([HB.blockOrder({ order: ["tools", "day", "now", "tiles"] }, "tools"), HB.blockOrder({ order: ["tools", "day", "now", "tiles"] }, "tiles"), HB.TAIL_ORDER]).toEqual([10, 40, 100]);
  });
});

describe("v241 · главная (ui/screens-roleselect.jsx)", () => {
  const rs = rd("ui/screens-roleselect.jsx");
  it("как было — без обёрток, слово в слово; свой порядок — шапка колонкой и CSS order у блоков", () => {
    expect(rs).toContain("const custom = hb.order.join() !== ORDERABLE.join();");
    expect(rs).toContain('const W = (id, node, ord = blockOrder(hb, id)) => (!custom || !node ? node : <div data-home-block={id} style={{ order: ord }}>{node}</div>);');
    expect(rs).toContain('<div style={{ ...T.roleHeader, position:"relative", overflow:"hidden", ...(custom ? { display:"flex", flexDirection:"column" } : null) }}>');
    expect(rs).toContain('{(custom ? (kids) => <div data-home-block="tail" style={{ order: TAIL_ORDER }}>{kids}</div> : (kids) => kids)(<>');
  });
  it("блоки: полоска дня и следующий шаг скрываются; плитки — по отдельности; «Чек недели» и пульс — за следующим шагом", () => {
    expect(rs).toContain('{W("day", profile && dayStrip && !hb.hidden.includes("day") ? <div data-day-chips=""');
    expect(rs).toContain('{W("now", role && onContinueLesson && !hb.hidden.includes("now") && (() => {');
    expect(rs).toContain('{W("week", weekCard, blockOrder(hb, "now") + 1)}');
    expect(rs).toContain('{W("pulse", profile?.is_admin && scores.length > 0 && (() => {');
    expect(rs).toContain('})(), blockOrder(hb, "now") + 2)}');
    expect(rs).toContain('const noSched = hb.hidden.includes("schedule"), noBook = hb.hidden.includes("book");');
    expect(rs).toContain("if (noSched && !bs) return null;");
    expect(rs).toContain("{noSched ? null : <ScheduleTile");
    expect(rs).toContain('{W("tiles", (() => {');
    expect(rs).toContain('{W("tools", (() => {');
    expect(rs).toContain("window.addEventListener(BLOCKS_EVENT, on)");
    expect(rd("tools/claude/demo-app/boot.js")).toContain('keep.add("sa_home_blocks");');
  });
});

describe("v241 · «Внешний вид»: карточка «Главная» и примерка", () => {
  beforeEach(() => { for (const k of Object.keys(store)) delete store[k]; });
  it("четыре строки с ручкой (v250: пальцем, было — стрелки); переключатели — у скрываемых; у плиток — две кнопки; у инструментов — «всегда на месте»", async () => {
    const { AppearanceScreen } = await import("../ui/appearance.jsx");
    const html = R(h(AppearanceScreen, { T, a11y: false, look: "lens", onBack: () => {}, initialSheet: "home" }));   // v250: в шторке «Главная»
    expect(html).toContain('data-appear="home"');
    for (const id of HB.ORDERABLE) expect(html, id).toContain('data-block-row="' + id + '"');
    expect(html).toContain('data-block-handle="day" role="button" aria-label="Переставить: Полоска дня, 1 из 4. Стрелки вверх и вниз"');
    expect(html).toContain('data-block-handle="tools" role="button" aria-label="Переставить: Инструменты и SOS, 4 из 4. Стрелки вверх и вниз"');
    expect(html).not.toContain("data-block-move");
    for (const id of ["day", "now"]) expect(html, id).toContain('aria-label="Показывать: ' + HB.BLOCK_NAMES[id] + '" tabindex="0" data-block-show="' + id + '"');
    expect(html).not.toContain('data-block-show="tools"');
    expect(html).not.toContain('data-block-show="tiles"');
    expect(html).toContain('data-block-chip="schedule"');
    expect(html).toContain('data-block-chip="book"');
    expect(html).toContain("всегда на месте: в ней SOS");
    expect(html).not.toContain("data-blocks-reset");
    // сдвинутая строка на миг подсвечивается; переключатель «показывать» — с размером (обёртка — flex, иначе он нулевой)
    const ap = rd("ui/appearance.jsx");
    expect(ap).toContain('const bdrag = useDragSort({ ids: blocks.order, onOrder: (o) => changeBlocks({ ...blocks, order: o }), mode: "list" });');   // v250
    expect(ap).toContain('style={{ display: "flex", cursor: "pointer", flexShrink: 0, borderRadius: 14, WebkitTapHighlightColor: "transparent" }}>');
    // примерка — блоки по порядку
    expect(html.indexOf('data-fit-block="now"')).toBeLessThan(html.indexOf('data-fit-block="tools"'));
    expect(html).toContain('data-fit-block="day"');
    expect(html).toContain('data-fit-block="tiles"');
  });
  it("свой порядок и скрытые: примерка их показывает, есть «Порядок и блоки как были»", async () => {
    store.sa_home_blocks = JSON.stringify({ order: ["tools", "now", "day", "tiles"], hidden: ["day", "book"] });
    const { AppearanceScreen } = await import("../ui/appearance.jsx");
    const html = R(h(AppearanceScreen, { T, a11y: false, look: "lens", onBack: () => {}, initialSheet: "home" }));
    expect(html.indexOf('data-fit-block="tools"')).toBeLessThan(html.indexOf('data-fit-block="now"'));
    expect(html).not.toContain('data-fit-block="day"');
    expect(html).toContain("Мой график");
    expect(html).toContain('data-block-row="day" data-off="1"');
    expect(html).toContain('role="switch" aria-checked="false" data-block-chip="book"');
    expect(html).toContain("data-blocks-reset");
    expect(html).toContain("Порядок и блоки как были");
    expect(html).not.toContain('data-block-row="tiles" data-off');
    // обе плитки спрятаны — строка плиток бледнее, в примерке плиток нет
    store.sa_home_blocks = JSON.stringify({ order: HB.ORDERABLE, hidden: ["schedule", "book"] });
    const html2 = R(h(AppearanceScreen, { T, a11y: false, look: "lens", onBack: () => {}, initialSheet: "home" }));
    expect(html2).toContain('data-block-row="tiles" data-off="1"');
    expect(html2).not.toContain('data-fit-block="tiles"');
  });
});

describe("v241 · экран не «въезжает» при смене темы, размера и режима", () => {
  it("ключ экрана — как был; въезд только при переходе на другой экран", () => {
    const app = rd("App.jsx");
    expect(app).toContain('const pageKey = screen + (screen === "candidate" ? "" : (a11y ? "|r" : "|d") + (big ? "+" : "") + (tlev === 2 ? "+" : "") + (calm ? "~" : ""));');
    expect(app).toContain("if (pageRef.current.key !== pageKey) pageRef.current = { screen, key: pageKey, still: pageRef.current.screen === screen };");
    expect(app).toContain('<div key={pageKey} ref={pageEl} className={HUB_TABS.includes(screen) || pageStill ? undefined : "sa-pagein"}>');
    // и въезды частей экрана (.sa-screen, карточки хабов) — сразу в конце; бесконечные не трогаем
    expect(app).toContain("if (t && el.contains(t) && isFinite(a.effect.getComputedTiming().endTime)) a.finish(); }); } catch (e) {}");
    expect(app).toContain("}, [pageKey]);");
  });
});
