// v250 (Доп. 576): «Внешний вид» короче и красивее. Владелец: «Давай подумаем как теперь это все сделать это более
// удобно и красиво😉» — «Да, запускай😉». Главное сверху (тема и текст), стили лентой с живыми мини-главными и «+ Мой
// стиль», остальное — строками с тем, что стоит, настройки раздела — в шторке снизу с мини-примеркой (ui/appear-sheet.jsx),
// полоска примерки при прокрутке, инструменты и блоки главной — пальцем (ui/drag-sort.js), пояснения короче.
import { describe, it, expect, beforeEach } from "vitest";
import React from "react";
import { renderToString } from "react-dom/server";
import { readFileSync, readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";

const store = {};
globalThis.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; },
  get length() { return Object.keys(store).length; }, key: (i) => Object.keys(store)[i] ?? null };
const sess = {};
globalThis.sessionStorage = { getItem: (k) => (k in sess ? sess[k] : null), setItem: (k, v) => { sess[k] = String(v); }, removeItem: (k) => { delete sess[k]; } };
if (typeof globalThis.window === "undefined") globalThis.window = globalThis;
if (typeof globalThis.navigator === "undefined") globalThis.navigator = { userAgent: "node", onLine: true };

const DS = await import("../ui/drag-sort.js");
const SH = await import("../ui/appear-sheet.jsx");
const MY = await import("../lib/my-styles.js");
const A = await import("../lib/appearance.js");
const rd = (f) => readFileSync(f, "utf8");
const h = React.createElement;
const R = (el) => renderToString(el).replace(/<!-- -->/g, "");
const clear = (o) => { for (const k of Object.keys(o)) delete o[k]; };
const noop = () => {};
const T = { screen: {}, lessHead: {}, backBtn2: {}, lessHeadTitle: {}, modCard: {}, modTitle: { color: "#EFE4C8" }, modSub: { color: "#9C8760" }, modArrow: {}, para: {} };
const all = { T, a11y: false, look: "lens", big: false, themeAuto: false, onA11y: noop, onBig: noop, onThemeAuto: noop, level: 0, bg: "warm", calm: false, onBg: noop,
  onCalm: noop, lbg: "cream", onLbg: noop, wall: "none", onWall: noop, onWallPhoto: noop, onBack: noop };
const EMP = { staff: false, seasonal: false, newbie: false, cert: true };
const src = rd("ui/appearance.jsx");

beforeEach(() => { clear(store); clear(sess); });

describe("v250 · версия и журнал", () => {
  it("сборка — последняя версия с тестом; Дополнение 576 со словами владельца и проверками, строки до 120", () => {
    const n = Number(/· сборка v(\d+)/.exec(rd("ui/menu-trainer.jsx"))[1]);
    const max = Math.max(...readdirSync("tests").map((f) => { const m = /^v(\d+)\.test\.js$/.exec(f); return m ? Number(m[1]) : 0; }));
    expect(n).toBe(max);
    expect(n).toBeGreaterThanOrEqual(250);
    const c = rd("CHANGES.md"), part = c.slice(c.indexOf("# Дополнение 576"));
    expect(part).toMatch(/^# Дополнение 576 — .*\(v250\)/);
    for (const w of ["Давай подумаем как теперь это все сделать это более удобно и красиво😉", "Да, запускай😉", "ui/appear-sheet.jsx", "ui/drag-sort.js",
      "sa_reopen_sheet", "+ Мой стиль", "Проверки", "Вкладка в «Мой прогресс», не меняем тему на выбранную😉", "Ну и попапы с подсказками😉",
      "Кружок обводящий кисточку не ровно ее обводит😉", "Их тоже нужно сделать линзами😉", "bsurf", "bveil", "bglass", "sa-bsurf-css",
      "tools/claude/surface-wrap.mjs", "Матовое стекло"]) expect(part, w).toContain(w);
    const end = part.indexOf("\n# Дополнение", 10), own = end > 0 ? part.slice(0, end) : part;
    expect(own).not.toContain("ЗАПОЛНИТЬ");
    for (const line of own.split("\n")) expect(line.length, line).toBeLessThanOrEqual(120);
  });
});

describe("v250 · переставить пальцем (ui/drag-sort.js)", () => {
  it("placeAt: на место, края, чужой id — без изменений", () => {
    expect(DS.placeAt(["a", "b", "c", "d"], "a", 2)).toEqual(["b", "c", "a", "d"]);
    expect(DS.placeAt(["a", "b", "c", "d"], "d", 1)).toEqual(["a", "d", "b", "c"]);
    expect(DS.placeAt(["a", "b", "c"], "b", 0)).toEqual(["b", "a", "c"]);
    expect(DS.placeAt(["a", "b", "c"], "b", 9)).toEqual(["a", "c", "b"]);
    expect(DS.placeAt(["a", "b", "c"], "b", -3)).toEqual(["b", "a", "c"]);
    expect(DS.placeAt(["a", "b"], "x", 0)).toEqual(["a", "b"]);
  });
  it("кружки (slots): место — слот с ближайшим центром, и во втором ряду", () => {
    const row = [0, 1, 2, 3].map((i) => ({ x: 20 + i * 46, y: 20 }));
    expect(DS.slotTarget(row, 0, 0, 0)).toBe(0);
    expect(DS.slotTarget(row, 0, 50, 3)).toBe(1);
    expect(DS.slotTarget(row, 0, 140, -8)).toBe(3);
    expect(DS.slotTarget(row, 3, -500, 0)).toBe(0);
    const two = [{ x: 20, y: 20 }, { x: 66, y: 20 }, { x: 20, y: 66 }];
    expect(DS.slotTarget(two, 0, 2, 44)).toBe(2);
    expect(DS.slotTarget([], 0, 10, 10)).toBe(0);
  });
  it("строки (list): место — сколько строк центром выше; сдвиги — на высоту строк при новом порядке", () => {
    const rows = [{ t: 0, h: 50 }, { t: 51, h: 80 }, { t: 132, h: 50 }, { t: 183, h: 50 }];
    expect(DS.listTarget(rows, 0, 0)).toBe(0);
    expect(DS.listTarget(rows, 0, 70)).toBe(1);   // центр 25+70=95 ниже центра второй (91)
    expect(DS.listTarget(rows, 0, 200)).toBe(3);
    expect(DS.listTarget(rows, 3, -200)).toBe(0);
    const ids = ["day", "now", "tiles", "tools"];
    // «day» перетащили за «now»: «now» встаёт наверх (−51), «day» — под ней (+81), остальные на месте
    expect(DS.listShifts(ids, rows, ["now", "day", "tiles", "tools"])).toEqual([81, -51, 0, 0]);
    expect(DS.listShifts(ids, rows, ids)).toEqual([0, 0, 0, 0]);
  });
  it("хук: касание без движения — onTap, сдвиг больше 6 px — перетаскивание; клавиши; ручка у строк; отклик на каждом месте", () => {
    const s = rd("ui/drag-sort.js");
    expect(s).toContain("if (!d.on) { if (dx * dx + dy * dy < 36) return; d.on = true; vibrate(\"light\"); }");
    expect(s).toContain("if (to !== d.to) { d.to = to; vibrate(\"light\"); }");
    expect(s).toContain("if (!d.on) { if (onTap) onTap(d.id); return; }");
    expect(s).toContain("if (d.to !== d.from) onOrder(placeAt(ids, d.id, d.to));");
    expect(s).toContain('const dir = k === "ArrowLeft" || k === "ArrowUp" ? -1 : k === "ArrowRight" || k === "ArrowDown" ? 1 : 0;');
    expect(s).toContain('touchAction: "none", userSelect: "none", WebkitUserSelect: "none", cursor: "grab"');
    expect(s).toContain("try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) {}");
  });
});

describe("v250 · шторка (ui/appear-sheet.jsx)", () => {
  it("диалог с заголовком и «Готово»; сверху — то, что не листается; снизу — настройки; запас под плашку", () => {
    const html = R(h(SH.AppearSheet, { id: "color", title: "Цвет", light: false, onClose: noop, top: h("i", null, "мини"), padBottom: 150 }, h("b", null, "настройки")));
    expect(html).toContain('data-appear-sheet="color"');
    expect(html).toContain('role="dialog" aria-modal="true" aria-label="Цвет" tabindex="-1" data-lens-card="" data-lens-float="" class="sa-ap-sheet"');
    expect(html).toMatch(/data-sheet-done=""[^>]*>Готово<\/button>/);
    expect(html).toMatch(/data-sheet-top=""[^>]*><i>мини<\/i>/);
    expect(html).toMatch(/data-sheet-body=""[^>]*padding:2px 16px 168px/);
    expect(html).toContain("<b>настройки</b>");
    expect(SH.SHEET_KEY).toBe("sa_reopen_sheet");
    const s = rd("ui/appear-sheet.jsx");
    expect(s).toContain("const up = (e) => { const p = pull.current; if (!p || p.pid !== e.pointerId) return; pull.current = null; const d = Math.max(0, e.clientY - p.y0); if (d > 70) close(); else setDy(0); };");
    expect(s).toContain('const esc = (e) => { if (e.key === "Escape") close(); };');
    expect(s).toContain("if (quiet()) { onClose(); return; }");   // спокойный режим и «уменьшить движение» — сразу
    expect(s).toContain("return host ? createPortal(node, host) : node;");
  });
});

describe("v250 · экран «Внешний вид»", () => {
  it("сверху вниз: примерка, тема и текст, лента стилей, список разделов; шторок нет, пока не открыли", async () => {
    const { AppearanceScreen } = await import("../ui/appearance.jsx");
    const html = R(h(AppearanceScreen, { ...all, toolsCtx: EMP }));
    const order = ['data-appear="preview"', 'data-appear="text"', 'data-style-strip=""', 'data-appear="list"'].map((x) => html.indexOf(x));
    expect(order.every((x) => x > 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(html).toContain('data-appear-v="250"');
    expect(html).not.toContain("data-appear-sheet");
    expect(html).not.toContain('data-appear="color"');
    // строки: что стоит сейчас — в подписи и для чтения с экрана
    for (const [id, label] of [["color", "Цвет: Золото"], ["look", "Вид: Линза"], ["font", "Шрифт и фон: С засечками, фон тёплый"], ["wall", "Картинка: нет"],
      ["home", "Главная: как было"], ["tools", "Инструменты: Справочник, Меню, Бар, Глоссарий, Чек-листы"], ["auto", "По расписанию: выключено"]])
      expect(html, id).toContain('data-appear-row="' + id + '" aria-label="' + label + '" aria-haspopup="dialog"');
    expect(html).toContain('data-set="calm" role="switch" aria-checked="false" aria-label="Спокойный режим"');
    // значки строк — живые: линза цвета, материал, «Аа» своим шрифтом
    expect(html).toMatch(/data-appear-row="color"[\s\S]*?data-swatch-lens=""/);
    expect(html).toMatch(/data-appear-row="font"[\s\S]*?font-family:&quot;SA Serif&quot;, Georgia, serif;font-size:16px[^>]*>Аа</);
  });
  it("строки называют правки: строгие углы, компактно, высокий контраст, картинка, скрытые блоки, расписание по времени", async () => {
    const { AppearanceScreen } = await import("../ui/appearance.jsx");
    store.sa_corners = "strict"; store.sa_density = "dense";
    store.sa_home_blocks = JSON.stringify({ order: ["now", "day", "tiles", "tools"], hidden: ["day"] });
    store.sa_auto_look = JSON.stringify({ on: true, mode: "time", work: "read", rest: "night", from: "08:00", to: "23:00" });
    const html = R(h(AppearanceScreen, { ...all, look: "brass", bg: "black", wall: "sea" }));
    expect(html).toContain('aria-label="Вид: Латунь, строгие углы, компактно"');
    expect(html).toContain('aria-label="Шрифт и фон: С засечками, фон чёрный"');
    expect(html).toContain('aria-label="Картинка: Море"');
    expect(html).toContain('aria-label="Главная: свой порядок, скрыто: полоска дня"');
    expect(html).toContain('aria-label="По расписанию: 08:00–23:00 «Для чтения», потом «Ночь»"');
    const light = R(h(AppearanceScreen, { ...all, a11y: true, lbg: "linen" }));
    expect(light).toContain('aria-label="Шрифт и фон: С засечками, фон лён"');
  });
  it("лента: «+ Мой стиль» первым, свои, черта, готовые; у каждой плитки живая мини-главная её стиля", async () => {
    const { AppearanceScreen } = await import("../ui/appearance.jsx");
    MY.writeMyStyles([MY.cleanStyle({ id: "u1", name: "Вечер", theme: "light", text: "normal", palette: "emerald", look: "paper", bg: "warm" })]);
    const html = R(h(AppearanceScreen, all));
    const strip = html.slice(html.indexOf('data-style-strip=""'), html.indexOf('data-appear="list"'));
    const at = (x) => strip.indexOf(x);
    expect(at('data-my-save=""')).toBeGreaterThan(0);
    expect(at('data-my-save=""')).toBeLessThan(at('data-my-style="u1"'));
    expect(at('data-my-style="u1"')).toBeLessThan(at('data-strip-sep=""'));
    expect(at('data-strip-sep=""')).toBeLessThan(at('data-style="brand"'));
    expect((strip.match(/data-fit-mini=""/g) || []).length).toBe(A.STYLES.length + 1);
    // мини-главная своего стиля — в его теме и виде; готового «Ночь» — в своём; метки большой примерки — только у неё
    const mine = strip.slice(at('data-my-style="u1"'), at('data-strip-sep=""'));
    expect(mine).toContain("zoom:");
    expect(mine).toMatch(/(Доброй ночи|Доброе утро|Добрый день|Добрый вечер), /);   // v264: приветствие по часам, как на главной
    expect((html.match(/data-appear-fit=""/g) || []).length).toBe(1);
    expect(html).toContain('class="sa-tilesrow sa-hscroll" role="radiogroup" aria-label="Стили"');   // v251: листается пальцем
    expect(src).toContain("const styleView = (st) => { const v = { ...current }; for (const k of FIELDS) if (st[k] != null) v[k] = st[k]; return v; };");
    expect(src).toContain("if (d + on.offsetWidth > el.clientWidth - 8) el.scrollLeft += d - 48;");   // отмеченный — в поле зрения
  });
  it("«+» при шести своих — «6 из 6» и шторка «Мои стили»; в ней переименовать, удалить, подсказка про кисть", async () => {
    const { AppearanceScreen } = await import("../ui/appearance.jsx");
    MY.writeMyStyles([1, 2, 3, 4, 5, 6].map((i) => MY.cleanStyle({ id: "s" + i, name: "Стиль " + i, theme: "dark", text: "normal", palette: "gold", look: "lens", bg: "warm" })));
    const html = R(h(AppearanceScreen, all));
    expect(html).toContain('aria-label="Своих стилей шесть из шести: удали ненужный"');
    expect(html).toContain(">6 из 6</span>");
    expect(src).toContain('const plusGo = () => { if (myFull) { openSheet("mine")(null); return; } vibrate("light"); setNaming(autoName(myList)); };');   // v251: и кнопка в шапке
    const sheet = R(h(AppearanceScreen, { ...all, initialSheet: "mine" }));
    expect(sheet).toContain('role="dialog" aria-modal="true" aria-label="Мои стили"');
    expect(sheet).not.toContain("data-sheet-top");   // у «Моих стилей» мини-примерки нет
    for (let i = 1; i <= 6; i++) expect(sheet).toContain('data-my-rename="s' + i + '"');
    expect(sheet).toContain("Долгое нажатие на кисть наверху переключает свои стили по кругу. Их до шести.");
  });
  it("шторка раздела: заголовок, мини-примерка с пояснением, настройки; после перезапуска (цвет) — та же шторка", async () => {
    const { AppearanceScreen } = await import("../ui/appearance.jsx");
    const html = R(h(AppearanceScreen, { ...all, initialSheet: "color" }));
    expect(html).toContain('data-appear-sheet="color"');
    expect(html).toMatch(/data-sheet-top=""[\s\S]*?data-fit-mini=""[\s\S]*?data-sheet-note=""[^>]*>Кнопки, подписи и полосы\. Медали, треки и вино остаются своими\./);
    expect(html).toContain('data-appear="color"');
    sess.sa_reopen_sheet = "look";
    const again = R(h(AppearanceScreen, all));
    expect(again).toContain('data-appear-sheet="look"');
    // ключ стирается не сразу (экран при запуске могут пересобрать), а через 4 с, при открытии и закрытии шторки
    expect(src).toContain("React.useEffect(() => { const t = setTimeout(forgetSheet, 4000); return () => clearTimeout(t); }, []);");
    expect(src).toContain("const closeSheet = () => { forgetSheet(); setSheet(null);");
    expect(R(h(AppearanceScreen, { ...all, initialSheet: "nope" }))).not.toContain("data-appear-sheet");
    expect(R(h(AppearanceScreen, { ...all, onWall: null, initialSheet: "wall" }))).not.toContain("data-appear-sheet");
  });
  it("пояснения шторок — по одной строке; в главной — ручка; в инструментах — тянуть и нажать", () => {
    for (const w of ["Кнопки, подписи и полосы. Медали, треки и вино остаются своими.", "Материал кнопок и карточек на всех экранах.",
      "Шрифт, фон темы и контраст для яркого света.", "Размытая картинка под карточками, как обои.", "Тяни строку за ручку слева, чтобы поменять порядок.",
      "Тяни значок, чтобы переставить. Нажми, чтобы убрать.", "На смене один стиль, вне смены другой."]) expect(src, w).toContain(w);
    expect(src).not.toContain("Меняется сразу");
  });
  it("инструменты: значки капсулы тянут пальцем, тап убирает; «Можно добавить»; восемь — мест нет; кружки меньше на узком", () => {
    expect(src).toContain('const tdrag = useDragSort({ ids: tools, onOrder: (l) => changeTools(l), onTap: (id) => changeTools(toggleTool(tools, id)), mode: "slots" });');
    expect(src).toContain('const add = () => { if (full) { vibrate("error"); return; } changeTools(toggleTool(tools, id)); };');
    expect(src).toContain('{full ? <span data-tools-full="" style={{ ...T.modSub, fontSize: tsize(12, 13), color: gold }}>мест нет: убери другой</span> : null}');
    expect(src).toContain("const D = narrow ? 34 : 40;");
    expect(src).toContain('<span aria-hidden="true" data-cap-minus=""');
  });
  it("главная: строки за ручку, при перетаскивании строка парит над остальными", () => {
    expect(src).toContain('<span {...bdrag.handle(id)} data-block-handle={id} role="button"');
    expect(src).toContain('background: drag ? (light ? "#FBF4E4" : bsurf("#2A2013")) : "transparent"');   // и под чёрный фон
    expect(src).not.toContain("data-block-move=");
    expect(src).not.toContain("data-tool-move=");
  });
  it("полоска примерки: пролистали — сверху в том же виде (приветствие и капсула); тап — к примерке; со шторкой — нет", async () => {
    expect(src).toContain("const out = !en.isIntersecting || en.intersectionRatio < 0.2;");
    expect(src).toContain("{peek != null && !sheetOk && typeof document !== \"undefined\" ? createPortal(");
    expect(src).toContain('<Fitting {...fitProps} mark={false} strip />');
    expect(src).toContain('aria-label="Примерка: показать целиком" onClick={toPreview}');
    const { AppearanceScreen } = await import("../ui/appearance.jsx");
    expect(R(h(AppearanceScreen, all))).not.toContain("data-appear-peek");   // на сервере (и пока примерку видно) — нет
  });
  it("плашка «Применить» — над шторкой; CSS: шторка выезжает, полоска опускается, без движения — сразу", () => {
    expect(src).toContain('<div data-appear-apply="" className="sa-fast" style={{ position: "fixed", left: 0, right: 0, bottom: 0, zIndex: 80,');
    expect(src).toContain(".sa-ap-sheet{max-height:88vh;max-height:88dvh;animation:saApSheetUp .3s cubic-bezier(.2,.8,.2,1)}");
    expect(src).toContain("@media (prefers-reduced-motion:reduce){.sa-ap-sheet,.sa-ap-veil,.sa-ap-peek{animation:none}}");
    expect(src).toContain("padBottom={pending ? 150 : 0}");
  });
  it("тема и текст — без заголовка, сразу под примеркой; «Авто» с пояснением; фото под стеклом выбирается и при закрытой шторке", async () => {
    const { AppearanceScreen } = await import("../ui/appearance.jsx");
    const html = R(h(AppearanceScreen, { ...all, themeAuto: true, a11y: true }));
    const card = html.slice(html.indexOf('data-appear="text"'), html.indexOf('data-style-strip=""'));
    expect(card).toContain('aria-checked="true" data-ql="Тема:auto"');
    expect(card).toContain("Как на телефоне: светлая днём, тёмная вечером, если так настроен телефон.");
    expect(card).toContain('data-size-slider=""');
    expect(html).toContain('type="file" accept="image/*" data-wall-file=""');
  });
});

// Владелец на чёрном фоне: «Вкладка в «Мой прогресс», не меняем тему на выбранную😉», «Так же как и карточка сотрудника😉»,
// «Ну и уроки тоже остаются в золоте😉», «Так же «тапни на роль и аналитика полностью😉», «Ну и попапы с подсказками😉».
describe("v250 · под выбранный фон: плотные тёплые фоны в коде (lib/backdrop.js)", () => {
  it("darkWarm: тёмный тёплый плотный — да; серый, светлое золото, прозрачный, бордовый — нет", async () => {
    const B = await import("../lib/backdrop.js");
    expect(B.darkWarm(42, 32, 19)).toBe(true);
    expect(B.darkWarm(40, 31, 16, 0.99)).toBe(true);
    expect(B.darkWarm(30, 30, 30)).toBe(false);
    expect(B.darkWarm(214, 178, 102)).toBe(false);
    expect(B.darkWarm(42, 32, 19, 0.3)).toBe(false);
    expect(B.darkWarm(60, 10, 20)).toBe(false);
  });
  it("bsurf: у тёплого и в светлой теме — слово в слово; у графита и чёрного — нейтральный той же яркости; золото не трогает", async () => {
    const B = await import("../lib/backdrop.js");
    expect(B.bsurf("#2A2013", "warm", true)).toBe("#2A2013");
    expect(B.bsurf("#2A2013", "black", false)).toBe("#2A2013");
    const k = B.bsurf("#2A2013", "black", true), g = B.bsurf("#2A2013", "graphite", true);
    for (const x of [k, g]) { const m = /^#([0-9A-F]{2})([0-9A-F]{2})([0-9A-F]{2})$/.exec(x); expect(m, x).toBeTruthy(); expect(m[1]).toBe(m[2]); expect(parseInt(m[3], 16)).toBeGreaterThan(parseInt(m[1], 16)); }
    expect(parseInt(k.slice(1, 3), 16)).toBeLessThan(parseInt(g.slice(1, 3), 16));   // чёрный темнее графита
    const grad = B.bsurf("linear-gradient(180deg, rgba(58,46,26,0.72), rgba(32,25,14,0.82)), rgba(214,178,102,0.4)", "black", true);
    expect(grad).not.toContain("58,46,26");
    expect(grad).toContain("rgba(214,178,102,0.4)");
    expect(grad).toMatch(/rgba\((\d+),\1,\d+,0\.72\)/);
    expect(B.bsurf(null, "black", true)).toBe(null);
  });
  it("bveil: вуаль на фото — и лёгкие слои; bsurf лёгкие оставляет", async () => {
    const B = await import("../lib/backdrop.js");
    expect(B.bsurf("rgba(24,18,10,.28)", "black", true)).toBe("rgba(24,18,10,.28)");
    expect(B.bveil("rgba(24,18,10,.28)", "black", true)).toMatch(/^rgba\((\d+),\1,\d+,\.28\)$/);
    expect(B.bveil("rgba(24,18,10,.28)", "warm", true)).toBe("rgba(24,18,10,.28)");
    expect(B.bveil("rgba(255,251,240,0.52)", "black", true)).toBe("rgba(255,251,240,0.52)");
  });
  it("CSS по классам: двойники под html.sa-bg-graphite и html.sa-bg-black; «initial» в слоях — none; свои правила не трогает", async () => {
    const B = await import("../lib/backdrop.js");
    expect(B.bsurfSel(".a", "sa-bg-black")).toBe("html.sa-bg-black .a");
    expect(B.bsurfSel("html.sa-lens .x, .y", "sa-bg-black")).toBe("html.sa-bg-black.sa-lens .x,html.sa-bg-black .y");
    const st = (o) => ({ getPropertyValue: (p) => o[p] || "", getPropertyPriority: () => "" });
    const css = B.bsurfCssFor([
      { selectorText: ".sa-stepnum", style: st({ "background-color": "rgb(42, 32, 19)", "background-image": "linear-gradient(160deg, rgba(226,186,116,0.16), rgba(42,32,19,0.96) 62%), initial" }) },
      { selectorText: "html.sa-bg-black .z", style: st({ "background-color": "rgb(42, 32, 19)" }) },
      { selectorText: ".gold", style: st({ "background-color": "rgb(214, 178, 102)" }) },
      { conditionText: "(min-width: 600px)", cssRules: [{ selectorText: ".w", style: st({ "background-color": "#2A2013" }) }] },
    ]);
    expect(css).toContain("html.sa-bg-graphite .sa-stepnum{background-color:");
    expect(css).toContain("html.sa-bg-black .sa-stepnum{background-color:");
    expect(css).toContain(", none}");
    expect(css).not.toContain("initial");
    expect(css).not.toContain(".z{");
    expect(css).not.toContain(".gold");
    expect(css).toContain("@media (min-width: 600px){html.sa-bg-graphite .w{");
    const be = rd("lib/backdrop.js");
    expect(be).toContain('BS_EL.id = "sa-bsurf-css"');
    expect(be).toContain("export function watchBsurfCss()");
  });
  it("App: тёмная тема — каждому отрисовыванию; стили T — через bsurf; двойники CSS — при загрузке и при смене экрана", () => {
    const app = rd("App.jsx");
    expect(app).toContain("setSurfDark(!a11y);");
    expect(app).toContain('typeof v.background === "string" ? { ...v, background: bsurf(v.background, bgMode, true) } : v');
    expect(app).toContain("React.useEffect(() => { const t = setTimeout(bsurfCssScan, 150); return () => clearTimeout(t); }, [screen]);");
    expect(app).toContain("watchBsurfCss()");
  });
  it("обёртка фонов (tools/claude/surface-wrap.mjs): всё обёрнуто, повторный запуск ничего не меняет", () => {
    const r = spawnSync(process.execPath, ["tools/claude/surface-wrap.mjs", ".", "--dry"], { encoding: "utf8" });
    expect(r.stdout).toContain("[проба] обёрнуто фонов: 0, файлов: 0");
    expect(rd("ui/tracks-row.jsx")).toContain('background: a11y ? "rgba(246,238,220,0.98)" : bsurf("rgba(40,31,16,0.97)")');   // «Твоя роль. Тапни»
  });
  it("подсказки и вуали: пузырь подсказки, вуаль на обложке «Сейчас» и на карточках справочника — под фон", () => {
    const w = rd("ui/widgets.jsx");
    expect(w).toContain(': bsurf("rgba(40,31,16,0.99)");');
    const nh = rd("ui/now-hero.jsx");
    expect(nh).toContain("background: bveil(C.tone)");
    expect(nh).toContain("background: bveil(C.scrim)");
    expect(rd("ui/ReferenceSection.jsx")).toContain('? bveil("linear-gradient(90deg, rgba(24,18,10,.95) 0%');
  });
});

// «Ну и уроки тоже остаются в золоте😉»: у «Матового стекла» (и «Неона», «Контура») карточки data-lens-card — своего
// материала, а меню темы с уроками, плитки «Моего прогресса», панель и ступени треков оставались золотым стеклом.
describe("v250 · стекло вида у карточек вне data-lens-card (bglass)", () => {
  it("bglass: у «Матового стекла», «Неона», «Контура» в тёмной теме — их стекло; у «Линзы», «Классики», в светлой — как было", async () => {
    const B = await import("../lib/backdrop.js");
    expect(B.bglass("rgba(226,186,116,0.11)", "frost", true)).toBe(B.SKIN_GLASS.frost);
    expect(B.SKIN_GLASS.frost).toMatch(/rgba\(255,255,255,0\.06\)$/);   // последний слой — цвет: годится в background
    expect(B.bglass("rgba(226,186,116,0.11)", "neon", true)).toBe("rgba(0,0,0,0.34)");
    expect(B.bglass("rgba(226,186,116,0.11)", "line", true)).toBe("transparent");
    for (const lk of ["lens", "now", "paper", "brass", null]) expect(B.bglass("G", lk, true)).toBe("G");
    expect(B.bglass("G", "frost", false)).toBe("G");
    B.setSurfSkin("frost"); expect(B.bglass("G", undefined, true)).toBe(B.SKIN_GLASS.frost);
    B.setSurfSkin("lens"); expect(B.bglass("G", undefined, true)).toBe("G");
  });
  it("App: вид — каждому отрисовыванию; стили modCard, lessCard, roleCard — стеклом вида; T пересчитывается при смене вида", () => {
    const app = rd("App.jsx");
    expect(app).toContain("setSurfSkin(look);");
    expect(app).toContain('for (const k of ["modCard", "lessCard", "roleCard"]) if (t[k]) t = { ...t, [k]: { ...t[k], background: bglass(t[k].background, look, true) } };');
    expect(app).toContain("}, [T0, vp.short, a11y, bgMode, lbgMode, wallVisible, shape.d, look]);");
  });
  it("CSS видов: меню темы (--glass у .tb, .tbm, .tbv) и ступени треков (.sa-step) — стеклом вида, только в тёмной теме", () => {
    const k = rd("ui/look-skins.js");
    expect(k).toContain("html.sa-lk-frost:not(.sa-light) .tb,html.sa-lk-frost:not(.sa-light) .tbm,html.sa-lk-frost:not(.sa-light) .tbv{--glass:rgba(255,255,255,0.045);--glass-2:rgba(255,255,255,0.085)}");
    expect(k).toContain("html.sa-lk-frost:not(.sa-light) .sa-step{background:linear-gradient(180deg,rgba(255,255,255,0.05),rgba(255,255,255,0.012)),rgba(255,255,255,0.06)}");
    expect(k).toContain("html.sa-lk-neon:not(.sa-light) .sa-step{background:rgba(0,0,0,0.34)}");
    expect(k).toContain("html.sa-lk-line:not(.sa-light) .sa-step{background:transparent}");
    expect(rd("ui/table-css.js")).toContain("background:linear-gradient(180deg,var(--glass-2),var(--glass) 42%)");   // меню темы — на этих переменных
  });
  it("места со своим стеклом в коде: панель трека, счётчики команды, простые карточки «Пути мастера», «Завтра здесь будут новые задания»; награды — золотые", () => {
    expect(rd("ui/tracks-row.jsx")).toContain('const glass = a11y ? "rgba(246,238,220,0.72)" : bglass(pcolor("rgba(200,169,110,0.08)"));');
    expect(rd("ui/screens-team.jsx")).toContain('background:bglass(pcolor("rgba(200,169,110,0.07)")), border:pcss("1px solid rgba(200,160,80,0.2)") }}>');
    const ms = rd("ui/mastery.jsx");
    expect(ms).toContain(': a11y ? "rgba(250,242,222,0.62)" : bglass(pcolor("rgba(226,186,116,0.07)")),');
    expect(ms).toContain('pcss("linear-gradient(180deg,rgba(214,178,102,0.17),rgba(214,178,102,0.05))")');   // главная награда — золотая
    const g = rd("ui/screens-gamification.jsx");
    expect(g).toContain('padding:"14px", background:bglass(pcolor("rgba(200,160,80,0.05)")) }}>');
    expect(g).toContain("const wrap = { background:`linear-gradient(150deg, ${gold}1f, ${gold}08)`");   // звезда недели — золотая
  });
});

// Владелец: «Так же обрати внимание на поппап подсказки на редактор интерфейса. Кружок обводящий кисточку не ровно ее обводит😉»
describe("v250 · кольцо подсказки ровно вокруг цели (ui/widgets.jsx)", () => {
  it("рамка внутрь размера (центр кольца = центр цели); цель отслеживается каждый кадр, пока подсказка открыта", () => {
    const w = rd("ui/widgets.jsx");
    expect(w).toContain('<div data-hint-ring="" style={{ position:"fixed", pointerEvents:"none", boxSizing:"border-box",');
    expect(w).toContain("top: box.top - 6, left: box.left - 6, width: box.w + 12, height: box.h + 12,");
    expect(w).toContain("const follow = () => { if (dead) return; measure(); track = requestAnimationFrame(follow); };");
    expect(w).toContain("cancelAnimationFrame(track);");
  });
});

// Владелец: «Ну и пока заметил. Выбранные элементы выделяются из общего стиля. Их тоже нужно сделать линзами😉» (шапка чата)
describe("v250 · кнопки шапки чата — линзами", () => {
  it("поиск, колокольчик, карандаш, корзина (.ch-tool) — в линзах, как «Назад»", () => {
    const look = rd("ui/home-look.jsx");
    expect(look).toContain("html.sa-lens .ch-tool{width:34px;height:34px;margin:3px 4px}");
    const chat = rd("ui/chat.jsx");
    for (const a of ["data-chat-searchbtn", "data-chat-callbtn", "data-chat-write", "data-chat-tsearch", "data-chat-clear"]) expect(chat).toMatch(new RegExp('className="ch-tool" ' + a));
  });
});
