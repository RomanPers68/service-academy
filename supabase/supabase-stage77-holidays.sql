-- ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
-- Этап 77 (Доп. 553): праздники в утренней сводке — как в графике v227
--
-- Владелец: «график не учитывает новогодние праздники, с 1 по 8 января… Так же Рождество и старый Новый год». В графике
-- (ui/schedule.jsx) к федеральным праздникам добавился Старый Новый год (13 января): официально рабочий день, а гостей
-- больше. При «праздники считаем пиком» это пиковый день. А в режиме «по дням недели» праздник (и день с пометкой «пик»)
-- не в пиковый день недели теперь требует людей как самый загруженный день недели (lib/schedule-days.js dayNeed).
--
-- Здесь то же для «Утра руководителя» (этап 40): _sa_mo_lvl знает новые дни, _sa_mo_need поднимает праздник в режиме
-- по дням недели. Остальное — как в этапах 70 и 72. Заодно у обеих функций закреплён search_path (замечание Supabase
-- «Function Search Path Mutable»).
--
-- Нужны этапы 70 и 72. Безвреден повторно.
-- ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════

do $$
begin
  if to_regprocedure('public._sa_mo_need(jsonb, jsonb, date)') is null
     or not exists (select 1 from pg_proc where proname = '_sa_mo_lvl' and prosrc like '%closedDows%') then
    raise exception 'Сначала этапы 70 и 72 (supabase-stage70-closed-days.sql, supabase-stage72-need-by-dow.sql)';
  end if;
end $$;

-- уровень дня: 0 — закрыто, 1 — обычный, 2 — высокий, 3 — пиковый (lib/schedule-days.js dayLevel). Дни недели — с
-- понедельника (0) по воскресенье (6); праздники — федеральные с фиксированной датой и Старый Новый год (HOLIDAYS и
-- BUSY_DAYS в ui/schedule.jsx).
create or replace function _sa_mo_lvl(p_cfg jsonb, p_days jsonb, p_day date)
returns int language plpgsql immutable set search_path to public as $$
declare r jsonb := p_cfg->'rules'; lv int; l2 boolean := false; p text; a numeric; b numeric; c numeric;
  o jsonb := case when jsonb_typeof(p_days) = 'object' then p_days->(extract(day from p_day)::int::text) end;
  dd jsonb := case when jsonb_typeof(p_cfg->'dates') = 'object' then p_cfg->'dates'->to_char(p_day, 'YYYY-MM-DD') end;
  w int := extract(isodow from p_day)::int - 1; ol numeric;
begin
  -- закрыто: «Особые дни» главнее пометки в месяце, та — главнее недели (банкет в выходной понедельник — открыто)
  if jsonb_typeof(dd) = 'object' and jsonb_typeof(dd->'closed') = 'boolean' then
    if (dd->>'closed')::boolean then return 0; end if;
  elsif jsonb_typeof(o) = 'object' and jsonb_typeof(o->'closed') = 'boolean' then
    if (o->>'closed')::boolean then return 0; end if;
  elsif jsonb_typeof(r->'closedDows') = 'array' and (r->'closedDows') @> to_jsonb(w) then
    return 0;
  end if;
  if r->>'levels' in ('2', '3') then lv := (r->>'levels')::int;
  else
    foreach p in array _sa_mo_pos() loop
      a := _sa_num(p_cfg->'need'->'1'->>p); b := _sa_num(p_cfg->'need'->'2'->>p); c := _sa_num(p_cfg->'need'->'3'->>p);
      if b <> a and b <> c then l2 := true; end if;
    end loop;
    lv := case when l2 then 3 else 2 end;
  end if;
  ol := case when jsonb_typeof(dd) = 'object' and _sa_num(dd->>'lvl') in (1, 2, 3) then _sa_num(dd->>'lvl')
             when jsonb_typeof(o) = 'object' then _sa_num(o->>'lvl') else 0 end;
  if ol in (1, 2, 3) then return case when ol = 2 and lv = 2 then 3 else ol::int end; end if;
  if to_char(p_day, 'MM-DD') = any (array['01-01', '01-02', '01-03', '01-04', '01-05', '01-06', '01-07', '01-08', '01-13', '02-23', '03-08', '05-01', '05-09',
                                           '06-12', '11-04'])
     and coalesce(r->>'holidayPeak', 'false') = 'true' then return 3; end if;
  if jsonb_typeof(r->'peakDows') = 'array' and (r->'peakDows') @> to_jsonb(w) then return 3; end if;
  if lv = 3 and jsonb_typeof(r->'highDows') = 'array' and (r->'highDows') @> to_jsonb(w) then return 2; end if;
  return 1;
end; $$;

-- сколько людей нужно в день p_day по должностям: по дням недели или по типу дня, «Особые дни» поверх. Закрыто — {}.
-- По дням недели праздник (уровень 3 не в пиковый день недели) — как самый загруженный день недели.
create or replace function _sa_mo_need(p_cfg jsonb, p_days jsonb, p_day date)
returns jsonb language plpgsql immutable set search_path to public as $$
declare lv int := _sa_mo_lvl(p_cfg, p_days, p_day); w int := extract(isodow from p_day)::int - 1; nd jsonb := p_cfg->'needDow';
  need jsonb := '{}'::jsonb; p text; dd jsonb; top boolean; n numeric;
begin
  if lv = 0 then return need; end if;
  if p_cfg->'rules'->>'needMode' = 'dows' and jsonb_typeof(nd) = 'object' then
    top := lv = 3 and not (jsonb_typeof(p_cfg->'rules'->'peakDows') = 'array' and (p_cfg->'rules'->'peakDows') @> to_jsonb(w));
    foreach p in array _sa_mo_pos() loop
      if jsonb_typeof(nd->p) is distinct from 'array' then continue; end if;
      if top then select coalesce(max(_sa_num(x)), 0) into n from jsonb_array_elements_text(nd->p) x;
      else n := _sa_num(nd->p->>w); end if;
      if n > 0 then need := need || jsonb_build_object(p, n::int); end if;
    end loop;
  elsif jsonb_typeof(p_cfg->'need'->(lv::text)) = 'object' then
    need := p_cfg->'need'->(lv::text);
  end if;
  dd := case when jsonb_typeof(p_cfg->'dates') = 'object' then p_cfg->'dates'->to_char(p_day, 'YYYY-MM-DD') end;
  if jsonb_typeof(dd) = 'object' and jsonb_typeof(dd->'need') = 'object' then need := need || (dd->'need'); end if;   -- в скобках: || и -> равны по старшинству
  return need;
end; $$;

revoke all on function _sa_mo_lvl(jsonb, jsonb, date), _sa_mo_need(jsonb, jsonb, date) from public, anon, authenticated;

notify pgrst, 'reload schema';

select 'Праздники в утренней сводке: Старый Новый год; по дням недели праздник — как самый загруженный день · заведений, где праздник — пик: '
  || (select count(*) from schedule_venues v where coalesce(v.config->'rules'->>'holidayPeak', 'false') = 'true') as result;
