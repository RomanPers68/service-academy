// lib/custom-modules.js — свои разделы из редактора контента → модули программы (правка 161).
//
// Раздел = все свои уроки одного трека с одним названием раздела. Порядок шагов — как у
// штатных модулей: сначала ВСЕ уроки раздела, потом общая практика (ситуации всех уроков),
// диалоги, сборки и ОДИН тест на весь раздел. Раньше каждый урок приносил свою цепочку
// «урок → практика → диалог → тест», и второй урок раздела вставал под тест первого.
//
// Номера шагов сохраняются: общая практика — по первому уроку раздела, где были ситуации
// (cms-p-<id>), общий тест — по первому, где были вопросы (cms-q-<id>); диалог и сборка —
// по своему уроку (cms-d-<id>, cms-b-<id>). Уже пройденное и звёзды не слетают.
//
// Хранение без изменений на сервере: у урока текст и список questions, где вопросы теста
// и, с пометкой kind, ситуации (situation), диалог (dialogue) и сборка (build). Редактор
// (правка 161) кладёт общие части раздела на первый урок раздела.

import { pcolor } from "./palette.js";   // v236 (Доп. 562): цвета в палитре сотрудника (lib/palette.js)
import { cleanChoice, cleanQuizQ } from "./utils.js";   // v195: с расширением — файл грузят и сценарии на Node
import { tfLabel } from "./practice-mistake.js";

const DLG_TIP = "Разговор окончен. Перечитай объяснения к ответам: в них суть урока.";

export const sectionName = (c) => ((c && c.module) || "").trim() || "Свой раздел";
// порядок уроков в разделе: sort, затем id
export const bySort = (a, b) => ((a.sort || 0) - (b.sort || 0)) || (Number(a.id) - Number(b.id)) || String(a.id).localeCompare(String(b.id));

// v195 (Доп. 520): ситуация своего раздела — те же чистые варианты, что у вопроса теста. «Правда или миф»: верный — по
// isTrue (его и видит владелец в редакторе), варианты — пара «правда, миф» (иначе — «Верно, Неверно»: экран подписывает
// кнопки по ним). Сломанная (нет верного) — не показываем.
function cleanSit(x) {
  if ((x.genre || x.type) === "truefalse") {
    const isTrue = typeof x.isTrue === "boolean" ? x.isTrue : x.correct === 0 || x.correct === "0";
    const o = Array.isArray(x.options) && x.options.length === 2 && tfLabel(x.options[0]).t === "Правда" && tfLabel(x.options[1]).t === "Миф" ? x.options : ["Верно", "Неверно"];
    return { ...x, isTrue, correct: isTrue ? 0 : 1, options: o };
  }
  const c = cleanChoice(x.options, x.correct);
  return c ? { ...x, options: c.options, correct: c.correct } : null;
}

// части урока: вопросы теста, ситуации, диалог, сборка (как в базе: редактор правит их такими, как сохранены)
export function splitExtras(questions) {
  const all = Array.isArray(questions) ? questions : [];
  return {
    quiz: all.filter(q => !(q && ["situation", "dialogue", "build", "review", "skill"].includes(q.kind))),
    review: all.find(q => q && q.kind === "review") || null,   // страница книги отзывов (правка 166)
    sits: all.filter(q => q && q.kind === "situation").map(({ kind, ...x }) => x),
    dlg: all.find(q => q && q.kind === "dialogue") || null,
    bld: all.find(q => q && q.kind === "build") || null,
    // Доп. 310: навыки раздела для «Подтверждения в зале» — { sid, label, hint }
    skills: all.filter(q => q && q.kind === "skill" && (q.label || "").trim()).map(({ kind, ...x }) => x),
  };
}

// разделы трека: [{ name, records }] в порядке первого появления
export function sectionsOf(customLessons, role) {
  const groups = new Map();
  (customLessons || []).filter(c => c && c.role === role).forEach(c => {
    const k = sectionName(c); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(c);
  });
  return [...groups.entries()].map(([name, records]) => ({ name, records: [...records].sort(bySort) }));
}

// шаги раздела в порядке программы
export function sectionSteps(name, records, role, color) {
  const parts = records.map(c => ({ c, ...splitExtras(c.questions) }));
  // v139 (Доп. 454): у уроков раздела «Наш ресторан» (lib/concept.js) — фото блоков: [{ id, cap }], экран урока их показывает
  // v191 (Доп. 516): photoKey — обложка урока «О нас», одна на все треки (номера уроков раздела у треков свои)
  const steps = records.map(c => ({ id: "cms-l-" + c.id, title: c.title || "Урок", type: "lesson", content: c.content || "",
    ...(Array.isArray(c.photos) && c.photos.length ? { photos: c.photos } : {}), ...(c.photoKey ? { photoKey: c.photoKey } : {}) }));
  // v195 (Доп. 520): в игру — чистые варианты (cleanChoice): без повторов и пустых, номер верного числом. Повтор верного
  // варианта засчитывал выбор «того же» текста ошибкой, номер строкой — любой ответ. Номера шагов — по исходным частям.
  const sits = parts.flatMap(p => p.sits).map(cleanSit).filter(Boolean);
  const pOwner = parts.find(p => p.sits.length);
  if (sits.length) steps.push({ id: "cms-p-" + pOwner.c.id, title: "Практика: " + name, type: "practice", situations: sits });
  const dlgs = parts.filter(p => p.dlg && Array.isArray(p.dlg.steps) && p.dlg.steps.length);
  dlgs.forEach(p => {
    const d = p.dlg, id = "cms-d-" + p.c.id;
    steps.push({ id, title: "Живой диалог: " + (dlgs.length === 1 ? name : (p.c.title || name)), type: "dialogue", dialogueId: id,
      dialogue: { id, title: p.c.title || name, icon: "💬", color, guest: d.guest || { name: "Гость", avatar: "🙂", context: "", mood: 3 },
        // итоговый шаг с главной мыслью — как у штатных диалогов
        steps: d.steps[d.steps.length - 1].type === "result" ? d.steps : [...d.steps, { type: "result", tip: (d.tip || "").trim() || DLG_TIP }] } });
  });
  parts.filter(p => p.bld && Array.isArray(p.bld.steps) && p.bld.steps.length).forEach(p => {
    const b = p.bld, id = "cms-b-" + p.c.id;
    steps.push({ id, title: "Сборка: " + (b.title || name), type: "build", role, buildId: id,
      build: { id, role, mod: "cms", vis: "vessel", title: b.title || name, glass: b.glass || "rocks", tint: b.tint || pcolor("#C8A96E"),
        from: "Своё · " + name, win: b.win || "Собрано как надо. Так и держи.", lose: b.lose || "Одна ошибка тянет за собой весь напиток.", steps: b.steps } });
  });
  const quiz = parts.flatMap(p => p.quiz).map(cleanQuizQ).filter(Boolean);
  const qOwner = parts.find(p => p.quiz.length);
  if (quiz.length) steps.push({ id: "cms-q-" + qOwner.c.id, title: "Тест: " + name, type: "quiz", questions: quiz });
  return steps;
}

// Постоянный номер модуля — по названию раздела (правка 163). Раньше — по порядку раздела
// (cms-seasonal-0, -1…): новый раздел сдвигал номера, а к номеру модуля привязано то, что
// должно жить долго (страница книги отзывов, «прочитано», фокус книги).
export const sectionKey = (role, name) => {
  let h = 5381; const s = String(role) + "|" + String(name).trim().toLowerCase().replace(/ё/g, "е");
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return "cms-" + role + "-" + h.toString(36);
};

// v30 (Доп. 313, ревью): «версия» текста раздела — короткий отпечаток названий и текстов его
// уроков. Изменили урок в редакторе — отпечаток другой, и тема в треке получает пометку
// «обновлено — освежи». Порядок уроков, отзыв для книги и навыки на отпечаток не влияют.
export function revOf(records) {
  const s = (records || []).map((c) => String(c && c.id) + "\u0001" + String((c && c.title) || "").trim() + "\u0001" + String((c && c.content) || "").trim())
    .sort().join("\u0002");
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return "r" + h.toString(36) + "-" + s.length.toString(36);
}

// свои модули трека для программы сотрудника
export function buildCustomModules(customLessons, role, { color, icon } = {}) {
  if (!role) return [];
  return sectionsOf(customLessons, role).map(({ name, records }) => ({
    id: sectionKey(role, name), tag: "Своё", title: name, subtitle: "Раздел вашего ресторана",
    icon: icon ? icon(name) : "📘", color, custom: true,
    lessons: sectionSteps(name, records, role, color),
    rev: revOf(records),
    // Доп. 310: навыки раздела — в «Наставничество» трека рядом со штатными
    skills: records.flatMap(c => splitExtras(c.questions).skills).map((s, i) => ({ id: "cms-s-" + (s.sid || (sectionKey(role, name) + "-" + i)), label: String(s.label).trim(), hint: (s.hint || "").trim(), custom: true, section: name })),
    // отзыв гостя для книги — в том же виде, что у штатных модулей ({ text, guest, table })
    review: (() => { const rv = records.map(c => splitExtras(c.questions).review).find(x => x && (x.text || "").trim());
      return rv ? { text: rv.text.trim(), guest: (rv.guest || "").trim() || "Гость", table: (rv.table || "").trim() } : null; })(),
  }));
}

// номера шагов → названия (для аналитики): по всем трекам
export function cmsTitleMap(customLessons) {
  const m = {};
  const roles = [...new Set((customLessons || []).map(c => c && c.role).filter(Boolean))];
  roles.forEach(role => sectionsOf(customLessons, role).forEach(({ name, records }) =>
    sectionSteps(name, records, role, "").forEach(st => { m[st.id] = st.type === "lesson" ? st.title : st.title; })));
  return m;
}
