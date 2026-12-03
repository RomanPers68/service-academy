// tests/_legacy-read.js — v237 (Доп. 563): размер текста — отдельно от темы (lib/textsize.js). Раньше «Для чтения»
// было сразу светлой темой и крупным текстом; проверки прежних версий сверяют именно это сочетание.
// asRead(true, () => R(…)) — отрисовать «как прежнее „Для чтения“» (крупный текст), потом вернуть обычный.
import { textForTest } from "../lib/textsize.js";
export const asRead = (a11y, fn) => { textForTest(!!a11y); try { return fn(); } finally { textForTest(false); } };
