// lib/materials.js — v252 (Доп. 578): материалы «Мрамор», «Дерево», «Бархат». Владелец: «Ну давай ещё поработаем над
// разнообразием и красотой😉» → выбрал «Живые материалы», «Живые картинки», «Новые цвета». Это первое.
// Три новых вида поверх «Линзы» (как «Матовое стекло» и другие из v243): та же раскладка и метки, свой материал.
// • Мрамор — полированный камень с прожилками: в тёмной теме чёрный (как неро маркина), в светлой белый (каррара).
// • Дерево — тёплый орех, как барная стойка; в светлой теме светлый ясень.
// • Бархат — мягкий ворс в цвет акцента: в «Золоте» коньячный, в «Сапфире» синий, в «Изумруде» зелёный.
// Мрамор и дерево — картинки (public/assets/materials, рисует tools/claude/make-materials.mjs): шум SVG телефон считал
// бы на каждой карточке заново, а картинку декодирует один раз. Бархат — градиенты от цвета акцента и мелкий ворс
// (как фактура «Бумаги»: маленькая плитка SVG, одна на всё приложение).
// Отсюда берут: CSS видов (ui/look-skins.js), стекло карточек на стилях T (lib/backdrop.js bglass), примерка и
// живые карточки материалов (ui/appearance.jsx). Чистые функции: их проверяют тесты в Node.

export const MATERIALS = ["marble", "wood", "velvet"];
export const MAT_IMG = {
  marble: { dark: "/assets/materials/marble-dark-1.webp", light: "/assets/materials/marble-light-1.webp" },
  wood: { dark: "/assets/materials/wood-dark-1.webp", light: "/assets/materials/wood-light-1.webp" },
};
const url = (u) => "url(" + u + ")";

// ворс бархата: мелкий шум; плитка одного размера — телефон рисует её один раз на всё приложение
const PILE = (c, a) => "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='140' height='140'><filter id='n'>" +
  "<feTurbulence type='fractalNoise' baseFrequency='1.1' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 " + c[0] + "  0 0 0 0 " + c[1] +
  "  0 0 0 0 " + c[2] + "  0 0 0 " + a + " 0'/></filter><rect width='140' height='140' filter='url(%23n)'/></svg>\")";
export const PILE_DARK = PILE([1, 0.92, 0.78], 0.07), PILE_LIGHT = PILE([0.35, 0.25, 0.12], 0.06);

// ── цвет: "#RRGGBB" ↔ HSL ──
const HEX = /^#([0-9a-fA-F]{6})/;
function hexToHsl(hex) {
  const m = HEX.exec(hex || "");
  if (!m) return { h: 40, s: 0.55, l: 0.62 };
  const n = parseInt(m[1], 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  let h = 0, s = 0;
  if (mx !== mn) {
    const d = mx - mn;
    s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h *= 60;
  }
  return { h, s, l };
}
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
function hsl(h, s, l, a) {
  const k = (n) => (n + h / 30) % 12, q = s * Math.min(l, 1 - l);
  const f = (n) => Math.round(255 * (l - q * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1))));
  const [r, g, b] = [f(0), f(8), f(4)];
  return a == null ? "rgb(" + r + "," + g + "," + b + ")" : "rgba(" + r + "," + g + "," + b + "," + a + ")";
}

/** Тона бархата от цвета акцента: тёмный ворс, глубина, отлив, кромка. */
export function velvetTones(acc, light) {
  const { h, s } = hexToHsl(acc);
  if (light) {
    const sl = clamp(s * 0.55, 0.15, 0.45);
    return { base: hsl(h, sl, 0.8), deep: hsl(h, sl, 0.7), sheen: "rgba(255,255,255,0.75)", sheen2: "rgba(255,250,240,0.5)",
      rim: hsl(h, clamp(s * 0.6, 0.15, 0.5), 0.35, 0.22), ring: hsl(h, clamp(s * 0.6, 0.15, 0.5), 0.35, 0.12), shade: hsl(h, sl, 0.35, 0.18),
      btn: hsl(h, clamp(s * 0.8, 0.25, 0.6), 0.26), btnInk: "#FFF6E6" };
  }
  const sd = clamp(s * 1.1, 0.35, 0.7);
  return { base: hsl(h, sd, 0.12), deep: hsl(h, sd, 0.065), sheen: hsl(h, clamp(s, 0.3, 0.8), 0.62, 0.3), sheen2: hsl(h, clamp(s, 0.3, 0.8), 0.55, 0.14),
    rim: hsl(h, clamp(s, 0.3, 0.8), 0.7, 0.24), ring: hsl(h, clamp(s, 0.3, 0.8), 0.7, 0.1), shade: "rgba(0,0,0,0.45)",
    btn: hsl(h, sd, 0.2), btnInk: hsl(h, clamp(s, 0.3, 0.8), 0.74) };
}

/**
 * Материал карточки: { bg, edge, shadow, ink, sub } — bg годится в background (последний слой — цвет).
 * kind — marble | wood | velvet; light — светлая тема; acc — цвет акцента "#RRGGBB" (нужен бархату).
 */
export function matCard(kind, light, acc) {
  if (kind === "marble") return light
    ? { bg: "linear-gradient(125deg,rgba(255,255,255,0.7),rgba(255,255,255,0) 40%)," + url(MAT_IMG.marble.light) + " center/cover,#F5F3EF",
      edge: "rgba(90,80,70,0.2)", shadow: "inset 0 1px 0 rgba(255,255,255,0.9),0 6px 16px rgba(60,50,40,0.14)", ink: "#26221C", sub: "#6A6156" }
    : { bg: "linear-gradient(125deg,rgba(255,255,255,0.08),rgba(255,255,255,0) 38%,rgba(255,255,255,0) 72%,rgba(255,255,255,0.04))," + url(MAT_IMG.marble.dark) + " center/cover,#17171A",
      edge: "rgba(255,255,255,0.16)", shadow: "inset 0 1px 0 rgba(255,255,255,0.1),0 8px 22px rgba(0,0,0,0.45)", ink: "#F1EDE6", sub: "#B3ADA4" };
  if (kind === "wood") return light
    ? { bg: "linear-gradient(180deg,rgba(255,255,255,0.4),rgba(255,255,255,0) 40%)," + url(MAT_IMG.wood.light) + " center/cover,#E2CBA6",
      edge: "rgba(120,80,40,0.25)", shadow: "inset 0 1px 0 rgba(255,255,255,0.6),0 6px 14px rgba(90,60,25,0.16)", ink: "#2C1D0C", sub: "#6B5133" }
    : { bg: "linear-gradient(180deg,rgba(255,226,180,0.08),rgba(255,226,180,0) 35%,rgba(0,0,0,0.18))," + url(MAT_IMG.wood.dark) + " center/cover,#3B2716",
      edge: "rgba(205,160,105,0.28)", shadow: "inset 0 1px 0 rgba(255,226,180,0.14),inset 0 -1px 0 rgba(0,0,0,0.3),0 8px 20px rgba(0,0,0,0.45)", ink: "#F6E8D2", sub: "#CDB596" };
  if (kind === "velvet") {
    const v = velvetTones(acc, light);
    return { bg: "radial-gradient(140% 95% at 12% -12%," + v.sheen + ",transparent 55%),radial-gradient(120% 90% at 105% 120%," + v.sheen2 + ",transparent 60%)," +
      (light ? PILE_LIGHT : PILE_DARK) + ",linear-gradient(180deg," + v.base + "," + v.deep + ")",
      edge: "transparent", shadow: light ? "inset 0 0 20px " + v.shade + ",0 6px 16px rgba(90,60,25,0.16)" : "inset 0 0 22px rgba(0,0,0,0.45),inset 0 1px 0 rgba(255,240,210,0.08),0 10px 24px rgba(0,0,0,0.5)",
      ink: light ? "#2A1F10" : "#F4EADA", sub: light ? "#6B5B40" : "#C9B99C" };
  }
  return null;
}

/**
 * Кружок-линза из материала: { bg, rim, ring, hl } — bg в background, rim и hl — во внутреннюю тень, ring — кольцо.
 */
export function matDisc(kind, light, acc) {
  if (kind === "marble") return light
    ? { bg: "radial-gradient(circle at 34% 28%,rgba(255,255,255,0.95),rgba(255,255,255,0.2) 45%,rgba(0,0,0,0.06) 100%)," + url(MAT_IMG.marble.light) + " center/cover,#F1EFEA",
      rim: "rgba(90,80,70,0.3)", ring: "rgba(90,80,70,0.16)", hl: "rgba(255,255,255,0.9)" }
    : { bg: "radial-gradient(circle at 34% 28%,rgba(255,255,255,0.42),rgba(255,255,255,0.05) 42%,rgba(0,0,0,0.25) 100%)," + url(MAT_IMG.marble.dark) + " center/cover,#1C1C20",
      rim: "rgba(255,255,255,0.32)", ring: "rgba(255,255,255,0.14)", hl: "rgba(255,255,255,0.35)" };
  if (kind === "wood") return light
    ? { bg: "radial-gradient(circle at 34% 28%,rgba(255,255,255,0.75),rgba(255,255,255,0.1) 45%,rgba(90,60,25,0.12) 100%)," + url(MAT_IMG.wood.light) + " center/cover,#DCC29A",
      rim: "rgba(120,80,40,0.4)", ring: "rgba(120,80,40,0.2)", hl: "rgba(255,255,255,0.7)" }
    : { bg: "radial-gradient(circle at 34% 28%,rgba(255,226,180,0.4),rgba(255,226,180,0.04) 45%,rgba(0,0,0,0.3) 100%)," + url(MAT_IMG.wood.dark) + " center/cover,#4A3019",
      rim: "rgba(220,178,118,0.6)", ring: "rgba(220,178,118,0.26)", hl: "rgba(255,226,180,0.35)" };
  if (kind === "velvet") {
    const v = velvetTones(acc, light);
    return { bg: "radial-gradient(circle at 40% 30%," + v.sheen + "," + v.base + " 55%," + v.deep + " 100%)," + (light ? PILE_LIGHT : PILE_DARK) + "," + v.base,
      rim: v.rim, ring: v.ring, hl: light ? "rgba(255,255,255,0.6)" : "rgba(255,240,210,0.12)" };
  }
  return null;
}

/** Главная кнопка («Начать», «Продолжить»): мрамор и дерево — светлый материал на тёмной теме и наоборот, бархат — плотный. */
export function matButton(kind, light, acc) {
  if (kind === "marble") return light
    ? { bg: "linear-gradient(125deg,rgba(255,255,255,0.12),rgba(255,255,255,0) 45%)," + url(MAT_IMG.marble.dark) + " center/cover,#17171A", ink: "#F1EDE6" }
    : { bg: "linear-gradient(125deg,rgba(255,255,255,0.75),rgba(255,255,255,0) 45%)," + url(MAT_IMG.marble.light) + " center/cover,#F5F3EF", ink: "#26221C" };
  if (kind === "wood") return light
    ? { bg: "linear-gradient(180deg,rgba(255,226,180,0.16),rgba(0,0,0,0.12))," + url(MAT_IMG.wood.dark) + " center/cover,#3B2716", ink: "#F6E8D2" }
    : { bg: "linear-gradient(180deg,rgba(255,255,255,0.45),rgba(255,255,255,0) 60%)," + url(MAT_IMG.wood.light) + " center/cover,#E2CBA6", ink: "#2C1D0C" };
  if (kind === "velvet") {
    const v = velvetTones(acc, light);
    return { bg: "radial-gradient(120% 140% at 20% -20%," + v.sheen + ",transparent 60%)," + (light ? PILE_LIGHT : PILE_DARK) + "," + v.btn, ink: v.btnInk };
  }
  return null;
}

/** Фон карточки одной строкой — для стекла на стилях T (lib/backdrop.js bglass) и правил CSS. */
export const matFill = (kind, light, acc) => { const c = matCard(kind, light, acc); return c ? c.bg : null; };
