-- ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
-- Этап 78 (Доп. 554): порядок в базе
--
-- Замечания Supabase после v227. Безопасность: у _sa_queue_can (этап 69) не закреплён search_path — функция чистая,
-- таблиц не читает, но правило одно для всех: закрепляем (у _sa_mo_lvl и _sa_mo_need это сделал этап 77). Скорость:
-- 15 индексов «ни разу не использованы». Из них лишний один: idx_scores_user (scores.user_id) повторяет начало
-- idx_scores_user_quiz (user_id, quiz_id) и ничего не добавляет — убираем. Остальные 14 не использованы потому, что
-- таблицы пока маленькие (чаты, новички, живая проверка, просьбы, особые дни и др.): Postgres читает их целиком. Им
-- индекс понадобится, когда данных станет больше, поэтому они остаются.
--
-- Нужен этап 69. Безвреден повторно.
-- ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════

do $$
begin
  if to_regprocedure('public._sa_queue_can(jsonb)') is null then
    raise exception 'Сначала этап 69 (supabase-stage69-waiter-queue.sql): очередь официантов';
  end if;
end $$;

alter function public._sa_queue_can(jsonb) set search_path to public;

drop index if exists public.idx_scores_user;   -- повторяет начало idx_scores_user_quiz (user_id, quiz_id)

select 'Порядок в базе: search_path у _sa_queue_can — ' || coalesce(array_to_string(p.proconfig, ','), 'не задан')
  || ' · лишний индекс scores.user_id — ' || case when to_regclass('public.idx_scores_user') is null then 'убран' else 'на месте' end as result
from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = '_sa_queue_can';
