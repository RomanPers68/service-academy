// v261 (Доп. 587): «Мох» без медных кнопок. Владелец прислал главную в «Мхе», обвёл медные «Открыть» в билете и кружок
// чата: «Ну и мне не нравятся эти кнопки🥺».
import { describe, it, expect, beforeEach } from "vitest";
import { readFileSync, readdirSync } from "node:fs";

const store = {}, sess = {};
globalThis.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; },
  get length() { return Object.keys(store).length; }, key: (i) => Object.keys(store)[i] ?? null };
globalThis.sessionStorage = { getItem: (k) => (k in sess ? sess[k] : null), setItem: (k, v) => { sess[k] = String(v); }, removeItem: (k) => { delete sess[k]; } };
if (typeof globalThis.window === "undefined") globalThis.window = globalThis;

const P = await import("../lib/palette.js");
const M = await import("../lib/materials.js");
const SK = await import("../ui/look-skins.js");
const rd = (f) => readFileSync(f, "utf8");
const clear = (o) => { for (const k of Object.keys(o)) delete o[k]; };
beforeEach(() => { clear(store); clear(sess); P.paletteForTest("gold"); });

describe("v261 · версия и журнал", () => {
  it("сборка — последняя версия с тестом; Дополнение 587 со словами владельца и проверками, строки до 120", () => {
    const n = Number(/· сборка v(\d+)/.exec(rd("ui/menu-trainer.jsx"))[1]);
    const max = Math.max(...readdirSync("tests").map((f) => { const m = /^v(\d+)\.test\.js$/.exec(f); return m ? Number(m[1]) : 0; }));
    expect(n).toBe(max);
    expect(n).toBeGreaterThanOrEqual(261);
    const c = rd("CHANGES.md"), part = c.slice(c.indexOf("# Дополнение 587"));
    expect(part).toMatch(/^# Дополнение 587 — .*\(v261\)/);
    for (const w of ["Ну и мне не нравятся эти кнопки🥺", "Начать", "кружок чата", "ui/look-skins.js", "Проверки"]) expect(part, w).toContain(w);
    const end = part.indexOf("\n# Дополнение", 10), own = end > 0 ? part.slice(0, end) : part;
    expect(own).not.toContain("ЗАПОЛНИТЬ");
    for (const line of own.split("\n")) expect(line.length, line).toBeLessThanOrEqual(120);
  });
});
describe("v261 · «Мох» без медных кнопок", () => {
  it("владелец: «Ну и мне не нравятся эти кнопки🥺» — «Начать» хвойный (ночью шалфей), кружок чата выпуклый в цвет панели", () => {
    const css = SK.MOSS_CSS;
    expect(css).not.toContain("repeating-radial-gradient");
    expect(M.MOSS.copper).toBeUndefined();
    expect(css).toContain("html.sa-light.sa-lk-moss [data-now-stub] [data-now-lens]:not(#sa-v146):not(#sa-v258){background:" + M.MOSS.btn[1] + "!important;");
    expect(css).toContain("html.sa-lk-moss [data-now-stub] [data-now-lens]:not(#sa-v146):not(#sa-v258){background:" + M.MOSS.btn[0] + "!important;");
    expect(css).toContain("html.sa-light.sa-lk-moss [data-now-stub] [data-now-lens]:not(#sa-v146):not(#sa-v258) svg{stroke:" + M.MOSS.btnInk[1] + "!important}");
    expect(css).toContain("html.sa-light.sa-lk-moss [data-chat-disc]:not(#sa-v258):not(#sa-v259){background:" + M.MOSS.card[1] + "!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;box-shadow:" + M.MOSS.drop[1] + "!important}");
    expect(rd("ui/appearance.jsx")).toContain('moss: { name: "Мох", sub: "слоновая кость и хвоя" }');
  });
});
