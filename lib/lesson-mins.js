// lib/lesson-mins.js — сколько минут займёт шаг трека. Было в ui/screens-learning.jsx (_estMins, _fmtMins, этап 1);
// v231 (Доп. 557) вынесено сюда: главная, копия на сервер (lib/next-step.js) и бот считают время одинаково, а экрану
// урока не нужно грузиться ради одной формулы. screens-learning.jsx отдаёт те же функции под прежними именами.
// «.js» в путях — модуль читают и тесты в Node.

// ~900 знаков в минуту чтения + надбавка за вопросы и практику
export const estMins = (l) => Math.max(1, Math.round((((l && l.content) || "").length + (((l && l.questions) || []).length * 250) + (((l && l.situations) || []).length * 300)) / 900));
// «35 мин», «2 ч», «2 ч 10 мин»
export const fmtMins = (mins) => mins < 60 ? `${mins} мин` : `${Math.floor(mins / 60)} ч ${mins % 60 ? (mins % 60) + " мин" : ""}`.trim();
