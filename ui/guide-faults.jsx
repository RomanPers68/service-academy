// ui/guide-faults.jsx — v228 (Доп. 554): «Журнал сбоев» во вкладке «Я» → «Гид по приложению», только владельцу,
// администратору и старшему. Владелец согласился на предложение: «Приложение само записывает, что пошло не так: видео не
// запустилось, фото не загрузилось, экран выдал ошибку. Тебе — короткий список». Список с сервера (fault_log_list, этап
// 79): одинаковые сбои склеены, сколько раз, у скольких людей, на каких телефонах, когда последний раз. Тап по строке —
// подробности (где, версия сборки). «Прочитал, очистить» — убрать всё до этой минуты. Пока этапа 79 нет — так и пишем.
import React from "react";
import { onActivate, vibrate } from "../lib/utils";
import { labelStyle } from "./tokens";
import { rpc, saToken, rpcMissing } from "../lib/supabase";
import { FAULT_LABEL, flushFaults } from "../lib/fault-log";
import { plural } from "../lib/ru-num";

/** Читает ли человек журнал: администратор, старший, владелец. */
export const faultReader = (profile) => !!profile && (!!profile.is_admin || ["senior", "owner", "head"].includes(String(profile.position || "").toLowerCase()));

const two = (n) => String(n).padStart(2, "0");
/** «сегодня 21:40», «вчера 9:05», «28.11 14:00». */
export function faultWhen(iso, now = new Date()) {
  const t = new Date(iso); if (isNaN(t)) return "";
  const hm = `${t.getHours()}:${two(t.getMinutes())}`;
  const day = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const dd = Math.round((day(now) - day(t)) / 86400000);
  return dd === 0 ? "сегодня " + hm : dd === 1 ? "вчера " + hm : `${two(t.getDate())}.${two(t.getMonth() + 1)} ${hm}`;
}

/** Строка-сводка под заголовком. */
export function faultSum(res) {
  if (!res) return "открой, чтобы посмотреть";
  if (res.missing) return "заработает после обновления базы";
  if (!res.ok) return "не загрузилось, открой ещё раз";
  const n = res.total || 0, k = (res.rows || []).length;
  return n ? `за ${res.days} ${plural(res.days, "день", "дня", "дней")}: ${n} ${plural(n, "сбой", "сбоя", "сбоев")}, видов ${k}` : `за ${res.days} ${plural(res.days, "день", "дня", "дней")} сбоев нет`;
}

export function GuideFaults({ frost, gold, text, sub, a11y = false }) {
  const [open, setOpen] = React.useState(false);
  const [days, setDays] = React.useState(7);
  const [res, setRes] = React.useState(null);
  const [row, setRow] = React.useState(-1);
  const [busy, setBusy] = React.useState(false);
  const load = React.useCallback(async (d = days) => {
    setBusy(true);
    try { await flushFaults(); } catch (e) {}   // свои неотправленные — сначала на сервер, чтобы были в списке
    let r = null;
    try { r = await rpc("fault_log_list", { p_token: saToken(), p_days: d }); } catch (e) { r = null; }
    setRes(rpcMissing(r) ? { missing: true } : r && r.ok ? r : { ok: false });
    setBusy(false);
  }, [days]);
  const toggle = () => { vibrate("light"); const nx = !open; setOpen(nx); if (nx && !res) load(); };
  const pickDays = (d) => { vibrate("light"); setDays(d); setRow(-1); load(d); };
  const clear = async () => {
    vibrate("light");
    try { await rpc("fault_log_clear", { p_token: saToken() }); } catch (e) {}
    setRow(-1); load();
  };
  const chev = (on) => ({ color: gold, fontSize: 18, transform: on ? "rotate(90deg)" : "none", transition: "transform .3s cubic-bezier(.25,.8,.25,1)" });
  const rows = (res && res.rows) || [];
  return (
    <div data-lens-card="" data-guide-faults={open ? "open" : ""} style={{ ...frost, borderRadius: 14, margin: "0 16px 12px", overflow: "hidden" }}>
      <div onClick={toggle} {...onActivate(toggle)} aria-expanded={open} data-guide-faults-head="" style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 14px", cursor: "pointer", WebkitTapHighlightColor: "transparent" }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontFamily: "Georgia, serif", fontSize: 16, color: text }}>Журнал сбоев</div>
          <div data-guide-faults-sum="" style={{ fontSize: 12, color: sub, marginTop: 2, lineHeight: 1.4 }}>{busy && !res ? "загружаю…" : faultSum(res)}</div>
        </div>
        <span aria-hidden="true" style={chev(open)}>›</span>
      </div>
      {open && (
        <div className="sa-fadein" style={{ padding: "0 14px 14px" }}>
          <div style={{ fontSize: 13, color: sub, lineHeight: 1.55 }}>
            Что пошло не так на телефонах команды: ролик не запустился, фото не загрузилось, экран выдал ошибку, база не
            ответила. Одинаковые сбои склеены. Имена здесь не пишутся, только телефон и место.
          </div>
          <div role="radiogroup" aria-label="За сколько дней" style={{ display: "flex", gap: 6, marginTop: 10 }}>
            {[7, 30].map((d) => (
              <button key={d} type="button" className="sa-btn" role="radio" aria-checked={days === d} data-guide-faults-days={d} onClick={() => pickDays(d)}
                style={{ flex: 1, border: `1px solid ${gold}${days === d ? "" : "55"}`, background: days === d ? gold + (a11y ? "22" : "1f") : "transparent",
                  color: days === d ? text : sub, fontFamily: "Georgia, serif", fontSize: 13, borderRadius: 10, padding: "6px 0", cursor: "pointer" }}>
                {d} {plural(d, "день", "дня", "дней")}
              </button>))}
          </div>
          {res && res.missing ? (
            <div data-guide-faults-missing="" style={{ fontSize: 13, color: text, lineHeight: 1.5, marginTop: 10 }}>
              Телефоны уже записывают сбои у себя. Список появится здесь, когда в базе выполнят этап 79.
            </div>
          ) : null}
          {res && res.ok && !rows.length ? <div data-guide-faults-empty="" style={{ fontSize: 13, color: text, marginTop: 10 }}>Сбоев не было. Хорошая новость.</div> : null}
          {rows.map((r, i) => {
            const on = row === i;
            const tg = () => { vibrate("light"); setRow(on ? -1 : i); };
            return (
              <div key={r.kind + r.what} data-guide-fault-row={r.kind} onClick={tg} {...onActivate(tg)} aria-expanded={on}
                style={{ padding: "9px 0", borderTop: `1px solid ${gold}${a11y ? "33" : "26"}`, cursor: "pointer", WebkitTapHighlightColor: "transparent" }}>
                <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                  <span style={{ ...labelStyle(11.5), color: gold, flexShrink: 0 }}>{FAULT_LABEL[r.kind] || r.kind}</span>
                  <span style={{ flex: 1, minWidth: 0, fontFamily: "Georgia, serif", fontSize: 14.5, color: text, lineHeight: 1.35 }}>{r.what}</span>
                  <span data-guide-fault-cnt="" style={{ fontSize: 12.5, color: text, flexShrink: 0 }}>×{r.cnt}</span>
                </div>
                <div style={{ fontSize: 12, color: sub, lineHeight: 1.45, marginTop: 2 }}>
                  {r.people} {plural(r.people, "человек", "человека", "человек")} · {(r.devices || []).filter(Boolean)[0] || "телефон неизвестен"}
                  {(r.devices || []).filter(Boolean).length > 1 ? " и др." : ""} · последний раз {faultWhen(r.last_at)}
                </div>
                {on ? (
                  <div data-guide-fault-detail="" className="sa-fadein" style={{ marginTop: 6, padding: "8px 10px", borderRadius: 10, background: gold + (a11y ? "14" : "12"),
                    fontSize: 12.5, color: text, lineHeight: 1.5, wordBreak: "break-word" }}>
                    {r.detail ? <div>Где: {r.detail}</div> : null}
                    <div style={{ color: sub }}>Телефоны: {(r.devices || []).filter(Boolean).join("; ") || "неизвестно"}</div>
                    {(r.restaurants || []).filter(Boolean).length ? <div style={{ color: sub }}>Заведения: {(r.restaurants || []).filter(Boolean).join(", ")}</div> : null}
                    <div style={{ color: sub }}>Первый раз {faultWhen(r.first_at)}{r.build ? " · сборка " + r.build : ""}</div>
                  </div>
                ) : null}
              </div>
            );
          })}
          {res && res.ok && rows.length ? (
            <button type="button" className="sa-btn" data-lens-btn="soft" data-guide-faults-clear="" onClick={clear}
              style={{ marginTop: 12, border: `1px solid ${gold}88`, background: "transparent", color: gold, fontFamily: "Georgia, serif", fontSize: 14, fontWeight: "bold", borderRadius: 12, padding: "8px 14px", cursor: "pointer" }}>
              Прочитал, очистить
            </button>
          ) : null}
        </div>
      )}
    </div>
  );
}
