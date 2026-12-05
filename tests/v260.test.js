// v260 (Доп. 586): проход по новым стилям после v259. Владелец: «Давай пройдемся по всем добавленным экранам. Улучшим их
// и исправим визуальные баги😉 примеры показал в скринах😉». На снимках («Рельеф», светлая тема): в карточке трека не видно
// «Открыть ›», в подсказке — «Дальше», в капсуле инструментов — светлый прямоугольник и серая плашка под «Справочником».
import { describe, it, expect, beforeEach } from "vitest";
import { readFileSync, readdirSync } from "node:fs";

const store = {}, sess = {};
globalThis.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; },
  get length() { return Object.keys(store).length; }, key: (i) => Object.keys(store)[i] ?? null };
globalThis.sessionStorage = { getItem: (k) => (k in sess ? sess[k] : null), setItem: (k, v) => { sess[k] = String(v); }, removeItem: (k) => { delete sess[k]; } };
if (typeof globalThis.window === "undefined") globalThis.window = globalThis;

const P = await import("../lib/palette.js");
const BG = await import("../lib/backdrop.js");
const M = await import("../lib/materials.js");
const SK = await import("../ui/look-skins.js");
const W = await import("../lib/wallpaper.js");
const rd = (f) => readFileSync(f, "utf8");
const clear = (o) => { for (const k of Object.keys(o)) delete o[k]; };
beforeEach(() => { clear(store); clear(sess); W.wallForTest("none"); P.paletteForTest("gold"); BG.lightBackdropForTest("cream"); });

describe("v260 · версия и журнал", () => {
  it("сборка — последняя версия с тестом; Дополнение 586 со словами владельца и проверками, строки до 120", () => {
    const n = Number(/· сборка v(\d+)/.exec(rd("ui/menu-trainer.jsx"))[1]);
    const max = Math.max(...readdirSync("tests").map((f) => { const m = /^v(\d+)\.test\.js$/.exec(f); return m ? Number(m[1]) : 0; }));
    expect(n).toBe(max);
    expect(n).toBeGreaterThanOrEqual(260);
    const c = rd("CHANGES.md"), part = c.slice(c.indexOf("# Дополнение 586"));
    expect(part).toMatch(/^# Дополнение 586 — .*\(v260\)/);
    for (const w of ["Давай пройдемся по всем добавленным экранам", "Открыть ›", "Дальше", "Справочник", "ui/look-skins.js", "FIX_CSS",
      "lib/wallpaper.js", "lib/backdrop.js", "Проверки"]) expect(part, w).toContain(w);
    const end = part.indexOf("\n# Дополнение", 10), own = end > 0 ? part.slice(0, end) : part;
    expect(own).not.toContain("ЗАПОЛНИТЬ");
    for (const line of own.split("\n")) expect(line.length, line).toBeLessThanOrEqual(120);
  });
});

describe("v260 · главная кнопка своего цвета везде (ui/look-skins.js FIX_CSS)", () => {
  it("у всех видов из материала и сплошных, в обеих темах: заливка и надпись — из matButton, правило сильнее «Линзы»", () => {
    const css = SK.FIX_CSS;
    for (const k of [...M.MATERIALS, ...M.SOLIDS]) {
      for (const light of [false, true]) {
        const b = M.matButton(k, light, P.pcolor(light ? "#8B6A30" : "#D6B266"));
        const h = light ? "html.sa-light.sa-lk-" + k : "html.sa-lk-" + k;
        expect(css, k + light).toContain(h + ' [data-lens-btn="main"]:not(#sa-v258){background:' + b.bg + "!important;color:" + b.ink + "!important}");
      }
    }
    // правила «Линзы», что перекрашивали надпись в тёмное золото, — на месте (для стеклянной кнопки они верные)
    const look = rd("ui/home-look.jsx");
    expect(look).toContain('html.sa-lens.sa-light [data-track-panel] [data-lens-btn="main"],html.sa-lens.sa-light [data-track-mine]{color:#6B4E1A!important}');
    expect(look).toContain('html.sa-lens.sa-light .sa-hintglow [data-lens-btn="main"]');
    // «Открыть ›» в карточке трека и «Дальше» в подсказке — главные кнопки
    expect(rd("ui/tracks-row.jsx")).toContain('<span data-track-go="" data-lens-btn="main"');
    expect(rd("ui/widgets.jsx")).toContain('<span onClick={onNext || onClose} data-lens-btn="main"');
  });
  it("вставляется после всех видов", () => {
    const src = rd("ui/look-skins.js");
    const a = src.indexOf('st.textContent += "\\n" + MOSS_CSS;'), b = src.indexOf('st.textContent += "\\n" + FIX_CSS;');
    expect(a).toBeGreaterThan(0);
    expect(b).toBeGreaterThan(a);
  });
});

describe("v260 · подсказка в сплошных видах и над картинкой", () => {
  it("сплошные виды: карточка вида с кромкой, без размытия; хвостик того же цвета", () => {
    const css = SK.FIX_CSS;
    expect(css).toContain("html.sa-light.sa-lk-relief .sa-hintglow:not(#sa-v258){background:#ECE6DC!important;border:1px solid rgba(255,255,255,0.75)!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}");
    expect(css).toContain("html.sa-lk-blot .sa-hintglow:not(#sa-v258){background:#1F1C33!important;border:2px solid rgba(243,238,230,0.92)!important;");
    expect(css).toContain("html.sa-light.sa-lk-moss [data-hint-tail]:not(#sa-v258) path:nth-child(1){fill:#F8F5EF}");
    expect(css).toContain("html.sa-light.sa-lk-blot [data-hint-tail]:not(#sa-v258) path:nth-child(2){stroke:#19162B;stroke-width:2px}");
    for (const k of M.SOLIDS) for (const h of ["html.sa-lk-" + k, "html.sa-light.sa-lk-" + k]) {
      expect(css, h).toContain(h + " .sa-hintglow:not(#sa-v258){background:");
      expect(css, h).toContain(h + " [data-hint-tail]:not(#sa-v258) path:nth-child(3){stroke:");
    }
    // хвостики подсказки помечены (у пузыря в потоке, под и над целью, сбоку)
    expect(rd("ui/widgets.jsx").split('<svg data-hint-tail="" width="22" height="11" viewBox="0 0 22 11"').length).toBe(4);
  });
  it("над картинкой подсказка почти плотная, хвостик в цвет", () => {
    expect(W.WALL_CSS).toContain("html.sa-wall .sa-hintglow{background:rgba(16,18,30,0.9) !important;");
    expect(W.WALL_CSS).toContain("html.sa-wall.sa-light .sa-hintglow{background:rgba(255,253,248,0.94) !important}");
    expect(W.WALL_CSS).toContain("html.sa-wall [data-hint-tail] path:nth-child(1){fill:rgba(16,18,30,0.9)}");
    expect(W.WALL_CSS).toContain("html.sa-wall.sa-light [data-hint-tail] path:nth-child(3){stroke:rgba(255,253,248,0.94)}");
    expect(W.WALL_CSS).not.toContain("0.58");
  });
});

describe("v260 · капсула инструментов и карточка трека", () => {
  it("подпись: метка data-tool-on; плашка выпуклая, вдавленная или персиковая; тени кружков не режутся", () => {
    expect(rd("ui/screens-roleselect.jsx")).toContain('title={t.label} aria-label={stop > 0 ? stopsLabel(stop) : undefined} data-tool-on={on ? "" : undefined}');
    const css = SK.FIX_CSS;
    expect(css).toContain("html.sa-light.sa-lk-relief .sa-look-lens [data-tools-row]:not(#sa-v258)>[data-tool-on]{background:transparent!important;box-shadow:inset 2px 2px 5px rgba(150,128,96,0.3),inset -2px -2px 5px rgba(255,255,255,0.9)!important}");
    expect(css).toContain("html.sa-light.sa-lk-pastel .sa-look-lens [data-tools-row]:not(#sa-v258)>[data-tool-on]{background:" + M.PASTEL.disc[1] + "!important;");
    expect(css).toContain("html.sa-light.sa-lk-blot .sa-look-lens [data-tools-row]:not(#sa-v258)>[data-tool-on]{background:rgba(" + P.prgb("#E6C07D") + ",0.4)!important;box-shadow:none!important}");
    for (const k of ["pastel", "relief", "moss"]) {
      expect(css, k).toContain("html.sa-lk-" + k + " .sa-look-lens [data-tools-capsule] [data-tools-row]:not(#sa-v258){padding:7px 8px!important;margin:-7px -8px!important}");
      expect(css, k).toContain("html.sa-light.sa-lk-" + k + " .sa-look-lens [data-tools-capsule] [data-tool-disc]:not(#sa-v258)::before{box-shadow:");
    }
    expect(css).not.toContain("html.sa-lk-blot .sa-look-lens [data-tools-capsule] [data-tools-row]");   // у «Кляксы» теней нет — и резать нечего
    // размер кружков считается по ширине ряда без полей: на 360 px пятый кружок не уезжает под SOS
    const rs = rd("ui/screens-roleselect.jsx");
    expect(rs).toContain("pad = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);");
    expect(rs).toContain("const w = Math.max(0, (el.clientWidth || 0) - pad);");
  });
  it("карточка открытого трека — сплошная; у «Кляксы» с обводкой", () => {
    const css = SK.FIX_CSS;
    expect(css).toContain("html.sa-light.sa-lk-relief [data-track-panel]:not(#sa-v258){background-color:#ECE6DC!important}");
    expect(css).toContain("html.sa-light.sa-lk-blot [data-track-panel]:not(#sa-v258){background-color:#FFFFFF!important;box-shadow:inset 0 0 0 2px #19162B!important}");
    expect(css).toContain("html.sa-lk-moss [data-track-panel]:not(#sa-v258){background-color:#26342C!important}");
  });
  it("бледные карточки («Не начато») читаемее: .62 у всех сплошных", () => {
    const css = SK.PASTEL_CSS + SK.RELIEF_CSS + SK.BLOT_CSS + SK.MOSS_CSS;
    for (const k of M.SOLIDS) expect(css, k).toContain("html.sa-light.sa-lk-" + k + " [data-lens-card][data-dim]:not(#sa-v258)>*{opacity:.62}");
    expect(css).not.toContain("[data-dim]:not(#sa-v258)>*{opacity:.45}");
  });
});

describe("v260 · светлые фоны: прилипшие шапки и шторки не сливочные", () => {
  it("белый, лён, серый: шапка трека, кнопка «к уроку», подсказка шага, листы столов и смен", () => {
    const css = BG.LBACKDROP_CSS;
    expect(css).toContain("html.sa-light.sa-lbg-white .tbp-pin,html.sa-light.sa-lbg-white .tbp-go{background:rgba(250,249,246,0.97)}");
    expect(css).toContain("html.sa-light.sa-lbg-linen .tbp-peek,html.sa-light.sa-lbg-linen .tbp-peek .ar{background:#EFEAE1}");
    expect(css).toContain("html.sa-light.sa-lbg-gray .tb,html.sa-light.sa-lbg-gray .tbm,html.sa-light.sa-lbg-gray .tbv{--sheet:#F1F2F2;--mk-bg:#F1F2F2;--chip-bg:#EBECEC;--sheet-bg:linear-gradient(180deg,#F1F2F2,#EBECEC)}");
    expect(css).not.toContain("cream");
  });
  it("lsurf: шапка и шторка — у сливок как были, у остальных свои", () => {
    expect(BG.lsurf("sheet", "СЛИВКИ", "cream")).toBe("СЛИВКИ");
    expect(BG.lsurf("sheet", "СЛИВКИ", "white")).toBe("linear-gradient(180deg,#FFFFFF,#F7F6F2)");
    expect(BG.lsurf("sheet", "СЛИВКИ", "linen")).toBe("linear-gradient(180deg,#F3EFE8,#EAE4D9)");
    expect(BG.lsurf("head", "СЛИВКИ", "gray")).toBe("rgba(242,243,243,0.97)");
    expect(rd("ui/bar-pin.jsx")).toContain('background: a11y ? lsurf("head", "rgba(242,233,212,0.95)") : bsurf("rgba(23,18,9,0.94)")');
    expect(rd("ui/briefing.jsx")).toContain('background: a11y ? lsurf("head", "rgba(245,238,222,0.94)") : bsurf("rgba(21,17,11,0.94)")');
    expect(rd("ui/schedule.jsx").split('a11y ? lsurf("sheet", "linear-gradient(180deg,rgba(255,252,244,0.99),').length).toBe(4);
    expect(rd("ui/mastery.jsx")).toContain('backgroundImage: a11y ? lsurf("sheet", "linear-gradient(180deg,rgba(255,252,244,0.99),rgba(247,239,222,0.99))")');
  });
});

describe("v260 · «Звёзды практики» в светлой теме", () => {
  it("число — тёмным янтарём через палитру, значок — как был", () => {
    const g = rd("ui/screens-gamification.jsx");
    expect(g).toContain('{ label:"Звёзды практики", value: myStars, icon:"star", color:pcolor("#E8A020"), ink: a11y ? pcolor("#8F5D0C") : null }');
    expect(g).toContain("color: s.ink || inkOf(s.color, a11y)");
  });
});
