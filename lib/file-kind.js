// lib/file-kind.js — v209 (Доп. 535): какой файл выбрали и как его прочитать — общее для «Редактора меню» (v208) и
// винной и барной карты. PDF уходит на сервер файлом; Word (.docx) и текст читаются прямо на телефоне
// (lib/docx-text.js) и уходят текстом: запрос лёгкий, модель читает быстрее.
import { docxText, docErr } from "./docx-text.js";

export const DOC_ACCEPT = ".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain";
export const DOC_TEXT_MAX = 120000;   // знаков текста в запросе — как MAX_TEXT/DOC_MAX у сервера

/** Что за файл: "pdf" | "docx" | "txt" | "doc" (старый Word — не открыть) | "" (другое). */
export const fileKind = (file) => {
  const n = String((file && file.name) || "").toLowerCase(), t = String((file && file.type) || "");
  return /\.pdf$/.test(n) || t === "application/pdf" ? "pdf"
    : /\.docx$/.test(n) || /wordprocessingml/.test(t) ? "docx"
    : /\.(txt|md)$/.test(n) || /^text\/plain/.test(t) ? "txt"
    : /\.doc$/.test(n) || t === "application/msword" ? "doc" : "";
};

/** Word или текст → строка без пробелов по краям. Ошибки чтения Word — как у docxText ("zip", "no-inflate"). */
export async function fileText(file, kind = fileKind(file)) {
  return String(kind === "docx" ? await docxText(await file.arrayBuffer()) : await file.text()).trim();
}

// v230 (Доп. 556): файл для ассистента в редакторах — урок («Урок из текста», «Урок из файла»), глава справочника, «Главы
// из документа». Владелец (30.11): «мы в редактор контента можем добавить возможность загружать PDF и Word файлы?». PDF —
// как раньше, файлом (до 3 МБ: хостинг принимает запрос до 4,5 МБ); Word (.docx) и текст читаются на телефоне и ложатся в
// поле материала: текст видно, его можно поправить. → { kind: "pdf", name, b64 } | { kind: "text", name, text } | { err }
export const DOC_PDF_MAX = 3 * 1024 * 1024;
export const DOC_PDF_BIG = "PDF больше 3 МБ: сервер такой не примет. Сожми файл, сохрани документ в Word или вставь текст.";
export const DOC_OLD = "Старый формат Word (.doc) не открыть. Сохрани документ как .docx или PDF.";
export const DOC_OTHER = "Подойдёт PDF, Word (.docx) или текст (.txt).";
export async function readDocFile(file, pdfMax = DOC_PDF_MAX, pdfBig = DOC_PDF_BIG) {
  if (!file) return { err: DOC_OTHER };
  const kind = fileKind(file);
  if (kind === "pdf") {
    if (file.size > pdfMax) return { err: pdfBig };
    const b64 = await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result).split(",")[1] || "");
      fr.onerror = () => rej(fr.error); fr.readAsDataURL(file); }).catch(() => null);
    return b64 ? { kind: "pdf", name: file.name, b64 } : { err: "Не получилось прочитать файл. Попробуй ещё раз или вставь текст." };
  }
  if (kind === "docx" || kind === "txt") {
    let text = "";
    try { text = await fileText(file, kind); } catch (e) { return { err: docErr(e) }; }
    return text ? { kind: "text", name: file.name, text } : { err: "В файле не нашлось текста." };
  }
  return { err: kind === "doc" ? DOC_OLD : DOC_OTHER };
}
/** Текст из файла — к тому, что уже вставлено в поле: через пустую строку, пустое поле — просто текст */
export const withDocText = (prev, text) => (String(prev || "").trim() ? String(prev).replace(/\s+$/, "") + "\n\n" + text : text);
