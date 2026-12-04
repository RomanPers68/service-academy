-- ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
-- Этап 84 (v247, Доп. 573): кухня в приложении — шеф и су-шеф.
--
-- Владелец (04.12): «дать доступ к приложению Шефу/Су-Шефу, что бы они заходили проверяли меню и по нему проверяли
-- сотрудников». Из предложенного (права, печать шефа, дегустация, вопрос с раздачи, слабые блюда) — «Берем все, и у
-- Шефа/Су-шефа одинаковые права».
--   • Должности «Шеф» (chef) и «Су-шеф» (sous_chef) — встроенные, как бармен. Своя должность может «работать как» шеф.
--   • Права кухни: меню и стоп-лист своего заведения (menu_set, chat_stop_note, стоп из чата — chat_stop_set), «Как
--     команда знает меню» и просьбы
--     «В разминку команде» / «В фокус смены» (menu_know_team, menu_focus_set) — как у руководителя (_sa_menu_lead).
--     График, рассадка, команда, отчёты, живая проверка по урокам — нет: «lead» у кухни нет.
--   • Проверка по меню (sa_menu_checks): шеф спрашивает вслух, отмечает «Ответил / Частично / Не ответил». 75% и выше —
--     сдано. Виды: check — по меню (сдал — «Печать шефа»), novelty — новинки после печати, pass — «Спросить» с раздачи,
--     taste — сам человек после дегустации (в печать не идёт). menu_check_save, kitchen_people, menu_seal_me.
--   • Дегустация (sa_menu_tastes): блюдо и время на сегодня — menu_taste_set; видят все в заведении: ключ tastes в ответе
--     о просьбах руководителя (_sa_mk_state этапа 59: menu_focus_get, menu_focus_set, menu_know_set), с отметкой, кто
--     уже ответил на вопросы после неё.
--
-- Нужны этапы 21 (_sa_caller), 59 (меню в повторе), 61 (должности); стоп-лист в чате — этап 38. После повторного
-- запуска этапов 38, 41, 59, 61 или 62 запусти этот файл ещё раз (права кухни, дегустации, «шеф» в чате — здесь).
-- Таблицы создаёт, ничего не удаляет. Можно запускать повторно. Supabase → SQL Editor → New query → вставить → Run.
-- ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════

do $$
begin
  if to_regprocedure('public._sa_caller(text)') is null then
    raise exception 'Сначала этап 21 (supabase-stage21-private-data.sql): нужна функция _sa_caller';
  end if;
  if to_regprocedure('public._sa_mk_state(text,text)') is null then
    raise exception 'Сначала этап 59 (supabase-stage59-menu-repeat.sql): меню в повторе';
  end if;
  if to_regclass('public.sa_positions') is null then
    raise exception 'Сначала этап 61 (supabase-stage61-places.sql): заведения и должности';
  end if;
end $$;

-- ── 1) Должности «Шеф» и «Су-шеф» ─────────────────────────────────────────────────────────────────────────────
alter table sa_positions drop constraint if exists sa_positions_base_check;
alter table sa_positions add constraint sa_positions_base_check
  check (base in ('waiter', 'hostess', 'bartender', 'senior_bartender', 'manager', 'senior', 'chef', 'sous_chef'));
-- в конце списка: после шести прежних, «Управляющего» (этап 63) и своих должностей
insert into sa_positions (id, label, base, builtin, sort, updated_by)
select v.id, v.label, v.base, true, coalesce((select max(sort) from sa_positions), 5) + v.n, 'этап 84'
  from (values ('chef', 'Шеф', 'chef', 1), ('sous_chef', 'Су-шеф', 'sous_chef', 2)) v(id, label, base, n)
on conflict (id) do nothing;

-- в чате новичков «Знакомьтесь: …, шеф» (у этапа 41 chef был «повар»)
create or replace function _sa_nb_posw(p text)
returns text language sql immutable set search_path to public, extensions as $$   -- путь как у этапа 66
  select case lower(coalesce(p, '')) when 'waiter' then 'официант' when 'hostess' then 'хостес' when 'bartender' then 'бармен'
    when 'senior_bartender' then 'старший бармен' when 'manager' then 'менеджер' when 'senior' then 'руководящий состав'
    when 'service_manager' then 'сервис-менеджер' when 'chef' then 'шеф' when 'sous_chef' then 'су-шеф' when 'owner' then 'владелец'
    when 'admin' then 'владелец' when 'runner' then 'раннер' when 'barback' then 'барбек' else '' end
$$;
revoke all on function _sa_nb_posw(text) from public, anon, authenticated;

-- ── 2) Кто кухня; меню — руководитель или кухня ─────────────────────────────────────────────────────────────────
-- у всех новых функций путь закреплён (замечание Supabase «Function Search Path Mutable», этап 78)
create or replace function _sa_kitchen(c jsonb)
returns boolean language sql immutable set search_path to public as $$
  select c is not null and lower(coalesce(c->>'position', '')) in ('chef', 'sous_chef')
$$;
create or replace function _sa_menu_lead(c jsonb)
returns boolean language sql immutable set search_path to public as $$
  select c is not null and (coalesce((c->>'lead')::boolean, false) or _sa_kitchen(c))
$$;
revoke all on function _sa_kitchen(jsonb), _sa_menu_lead(jsonb) from public, anon, authenticated;

-- ── 3) Права кухни в прежних функциях ──────────────────────────────────────────────────────────────────────────
-- В menu_set, chat_stop_note, chat_stop_set, menu_know_team, menu_focus_set проверка «руководитель» становится
-- «руководитель или кухня». Правим ту версию, что сейчас в базе (её последний этап), — одну строку; остальное не трогаем.
do $$
declare f record; def text; n int := 0;
  from_ text := 'if not coalesce((c->>''lead'')::boolean, false) then';
  to_ text := 'if not _sa_menu_lead(c) then';
begin
  for f in select p.oid, p.proname from pg_proc p join pg_namespace ns on ns.oid = p.pronamespace
            where ns.nspname = 'public' and p.proname in ('menu_set', 'chat_stop_note', 'chat_stop_set', 'menu_know_team', 'menu_focus_set') loop
    def := pg_get_functiondef(f.oid);
    if position(to_ in def) > 0 then n := n + 1; continue; end if;   -- уже поправлена
    if position(from_ in def) = 0 then
      raise exception 'Этап 84: в функции % нет проверки руководителя, которую правим. Пришли скрин', f.proname;
    end if;
    execute replace(def, from_, to_);
    n := n + 1;
  end loop;
  if n < 3 then raise exception 'Этап 84: нашлось функций % из 5 (нужны этапы 4, 59; стоп-лист в чате — 38)', n; end if;
end $$;

-- своя должность может «работать как» шеф или су-шеф
do $$
declare def text;
  from_ text := 'v_base not in (''waiter'', ''hostess'', ''bartender'', ''senior_bartender'', ''manager'', ''senior'')';
  to_ text := 'v_base not in (''waiter'', ''hostess'', ''bartender'', ''senior_bartender'', ''manager'', ''senior'', ''chef'', ''sous_chef'')';
begin
  if to_regprocedure('public.org_position_save(text,text,text,text,boolean)') is null then return; end if;
  def := pg_get_functiondef('public.org_position_save(text,text,text,text,boolean)'::regprocedure);
  if position(to_ in def) > 0 then return; end if;
  if position(from_ in def) = 0 then raise exception 'Этап 84: в org_position_save нет списка «работает как». Пришли скрин'; end if;
  execute replace(def, from_, to_);
end $$;

-- ── 4) Таблицы ─────────────────────────────────────────────────────────────────────────────────────────────────
create table if not exists sa_menu_checks (
  id           bigserial primary key,
  restaurant   text not null,
  emp_id       text not null,                       -- employees.id того, кого спрашивали
  emp_name     text,
  kind         text not null check (kind in ('check', 'novelty', 'pass', 'taste')),
  items        jsonb not null,                      -- [{ id, name, marks: [2, 1, 0] }] — по блюдам
  score        int not null,                        -- 0–100
  passed       boolean not null,                    -- 75% и выше
  note         text,
  checker_id   text not null,
  checker_name text,
  checker_pos  text,
  created_at   timestamptz not null default now()
);
create index if not exists sa_menu_checks_emp on sa_menu_checks (emp_id, created_at desc);
create index if not exists sa_menu_checks_rest on sa_menu_checks (restaurant, created_at desc);
alter table sa_menu_checks enable row level security;
revoke all on table sa_menu_checks from public, anon, authenticated;
revoke all on sequence sa_menu_checks_id_seq from public, anon, authenticated;

create table if not exists sa_menu_tastes (
  restaurant text not null,
  day        date not null,                         -- день заведения (_sa_mk_today)
  dish_id    text not null,
  name       text not null default '',
  at_time    text not null,                         -- «16:00» по часам заведения
  by_id      text,
  by_name    text,
  created_at timestamptz not null default now(),
  primary key (restaurant, day, dish_id)
);
alter table sa_menu_tastes enable row level security;
revoke all on table sa_menu_tastes from public, anon, authenticated;

-- ── 5) Служебное ───────────────────────────────────────────────────────────────────────────────────────────────
-- отметки: [{ id, name, marks }] → чистый список или null (не тот вид); до 30 блюд, до 6 вопросов у блюда, отметки 0–2
create or replace function _sa_mc_items(p jsonb)
returns jsonb language plpgsql immutable set search_path to public as $$
declare x jsonb; m jsonb; marks jsonb; out_ jsonb := '[]'::jsonb; v numeric;
begin
  if p is null or jsonb_typeof(p) <> 'array' or jsonb_array_length(p) < 1 or jsonb_array_length(p) > 30 then return null; end if;
  for x in select value from jsonb_array_elements(p) loop
    if jsonb_typeof(x) <> 'object' or coalesce(btrim(x->>'id'), '') = '' or jsonb_typeof(x->'marks') is distinct from 'array' then return null; end if;
    if jsonb_array_length(x->'marks') < 1 or jsonb_array_length(x->'marks') > 6 then return null; end if;
    marks := '[]'::jsonb;
    for m in select value from jsonb_array_elements(x->'marks') loop
      if jsonb_typeof(m) <> 'number' then return null; end if;
      v := (m #>> '{}')::numeric;
      if v not in (0, 1, 2) then return null; end if;
      marks := marks || to_jsonb(v::int);
    end loop;
    out_ := out_ || jsonb_build_array(jsonb_build_object('id', left(btrim(x->>'id'), 80),
      'name', left(regexp_replace(btrim(coalesce(x->>'name', '')), '\s+', ' ', 'g'), 80), 'marks', marks));
  end loop;
  return out_;
end $$;

-- процент: сумма отметок из максимума (по 2 за вопрос)
create or replace function _sa_mc_score(p jsonb)
returns int language sql immutable set search_path to public as $$
  select coalesce(round(100.0 * sum((m #>> '{}')::int) / nullif(2 * count(*), 0))::int, 0)
    from jsonb_array_elements(p) it, jsonb_array_elements(it->'marks') m
$$;

-- печать: последняя сданная проверка по меню (check); после неё — блюда, подтверждённые сданными novelty и pass
create or replace function _sa_mc_seal(p_emp text)
returns jsonb language sql stable security definer set search_path to public as $$
  with s as (
    select created_at, checker_name, checker_pos, score from sa_menu_checks
     where emp_id = p_emp and kind = 'check' and passed order by created_at desc limit 1
  )
  select (select jsonb_build_object('at', floor(extract(epoch from s.created_at) * 1000)::bigint, 'by', coalesce(s.checker_name, ''),
      'pos', coalesce(s.checker_pos, ''), 'score', s.score,
      'ok', coalesce((select jsonb_agg(distinct it->>'id') from sa_menu_checks m, jsonb_array_elements(m.items) it
                       where m.emp_id = p_emp and m.passed and m.kind in ('novelty', 'pass') and m.created_at > s.created_at), '[]'::jsonb))
    from s)
$$;

-- последняя проверка шефа (не своя после дегустации): когда, что, сколько, отметки по блюдам
create or replace function _sa_mc_last(p_emp text)
returns jsonb language sql stable security definer set search_path to public as $$
  select (select jsonb_build_object('at', floor(extract(epoch from m.created_at) * 1000)::bigint, 'kind', m.kind, 'score', m.score,
      'passed', m.passed, 'by', coalesce(m.checker_name, ''), 'items', m.items)
    from sa_menu_checks m where m.emp_id = p_emp and m.kind <> 'taste' order by m.created_at desc limit 1)
$$;

-- дегустации сегодня: блюдо, время, кто назначил; done — тот, кто спрашивает, уже ответил на вопросы после неё;
-- n — сколько человек в заведении ответили
create or replace function _sa_mc_tastes(p_rest text, p_emp text)
returns jsonb language sql stable security definer set search_path to public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', t.dish_id, 'name', t.name, 'at', t.at_time, 'by', coalesce(t.by_name, ''),
      'done', exists (select 1 from sa_menu_checks m where m.emp_id = p_emp and m.kind = 'taste' and m.created_at >= t.created_at
                        and m.items @> jsonb_build_array(jsonb_build_object('id', t.dish_id))),
      'n', (select count(distinct m.emp_id) from sa_menu_checks m where m.restaurant = p_rest and m.kind = 'taste' and m.created_at >= t.created_at
              and m.items @> jsonb_build_array(jsonb_build_object('id', t.dish_id))))
      order by t.at_time, t.created_at), '[]'::jsonb)
    from sa_menu_tastes t where t.restaurant = p_rest and t.day = _sa_mk_today(p_rest)
$$;

revoke all on function _sa_mc_items(jsonb), _sa_mc_score(jsonb), _sa_mc_seal(text), _sa_mc_last(text), _sa_mc_tastes(text, text)
  from public, anon, authenticated;

-- ── 6) Проверка по меню: сохранить ────────────────────────────────────────────────────────────────────────────
-- check, novelty, pass — спрашивает кухня: человека своего заведения, не кухню, не владельца и не себя.
-- taste — человек сам после дегустации: только про себя.
create or replace function menu_check_save(p_token text, p_emp text, p_kind text, p_items jsonb, p_note text default null)
returns jsonb language plpgsql volatile security definer set search_path to public as $$
declare c jsonb; e record; items jsonb; sc int; ok_ boolean; rid bigint; rest text; pos text;
begin
  c := _sa_caller(p_token);
  if c is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  if p_kind is null or p_kind not in ('check', 'novelty', 'pass', 'taste') then return jsonb_build_object('ok', false, 'error', 'kind'); end if;
  items := _sa_mc_items(p_items);
  if items is null then return jsonb_build_object('ok', false, 'error', 'bad_request'); end if;
  if p_kind = 'taste' then
    select * into e from employees where id::text = c->>'id';
    if not found then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  else
    if not _sa_kitchen(c) then return jsonb_build_object('ok', false, 'error', 'forbidden'); end if;
    select * into e from employees where id::text = coalesce(p_emp, '');
    if not found or coalesce(e.status, 'active') <> 'active' then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
    if e.id::text = c->>'id' then return jsonb_build_object('ok', false, 'error', 'self'); end if;
    if coalesce(e.restaurant, '') is distinct from coalesce(c->>'restaurant', '') then return jsonb_build_object('ok', false, 'error', 'forbidden'); end if;
    pos := lower(coalesce(e.position, ''));
    if coalesce(e.is_admin, false) or pos in ('chef', 'sous_chef', 'owner', 'admin') then
      return jsonb_build_object('ok', false, 'error', 'not_hall');
    end if;
  end if;
  rest := coalesce(nullif(btrim(coalesce(e.restaurant, '')), ''), c->>'restaurant', '');
  sc := _sa_mc_score(items);
  ok_ := sc >= 75;
  insert into sa_menu_checks (restaurant, emp_id, emp_name, kind, items, score, passed, note, checker_id, checker_name, checker_pos)
  values (rest, e.id::text, btrim(coalesce(e.name, '') || ' ' || coalesce(e.surname, '')), p_kind, items, sc, ok_,
          nullif(left(btrim(coalesce(p_note, '')), 300), ''), c->>'id', nullif(btrim(coalesce(c->>'who', '')), ''), lower(coalesce(c->>'position', '')))
  returning id into rid;
  return jsonb_build_object('ok', true, 'id', rid, 'kind', p_kind, 'score', sc, 'passed', ok_,
    'seal', case when p_kind = 'taste' then null else _sa_mc_seal(e.id::text) end);
end $$;

-- ── 7) Кухне: кого проверять (печать, последняя проверка) и где путаются ──────────────────────────────────────────
-- Видит кухня и руководитель своего заведения; проверять может только кухня (can). Личного — только имя и должность.
-- VOLATILE, как все функции со входом: PostgREST зовёт STABLE «только для чтения», а whoami отмечает сессию (v91).
create or replace function kitchen_people(p_token text)
returns jsonb language plpgsql volatile security definer set search_path to public as $$
declare c jsonb; rest text; people jsonb; misses jsonb;
begin
  c := _sa_caller(p_token);
  if c is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  if not _sa_menu_lead(c) then return jsonb_build_object('ok', false, 'error', 'forbidden'); end if;
  rest := nullif(btrim(coalesce(c->>'restaurant', '')), '');
  if rest is null then return jsonb_build_object('ok', false, 'error', 'no_restaurant'); end if;
  select coalesce(jsonb_agg(jsonb_build_object('id', e.id::text, 'name', btrim(coalesce(e.name, '') || ' ' || coalesce(e.surname, '')),
      'pos', lower(coalesce(e.position, '')), 'title', e.job_title, 'seal', _sa_mc_seal(e.id::text), 'last', _sa_mc_last(e.id::text))
      order by e.name, e.surname, e.id), '[]'::jsonb)
    into people
    from employees e
   where e.restaurant = rest and coalesce(e.status, 'active') = 'active' and not coalesce(e.is_admin, false)
     and lower(coalesce(e.position, '')) not in ('chef', 'sous_chef', 'owner', 'admin') and e.id::text <> c->>'id';
  -- блюда за 30 дней: сколько раз спрашивали и сколько раз не дотянули (меньше 75% по блюду)
  select coalesce(jsonb_agg(jsonb_build_object('id', g.id, 'name', g.name, 'asked', g.asked, 'miss', g.miss) order by g.miss desc, g.asked desc), '[]'::jsonb)
    into misses
    from (select it->>'id' id, max(it->>'name') name, count(*)::int asked,
                 count(*) filter (where (select coalesce(sum((m #>> '{}')::int), 0) from jsonb_array_elements(it->'marks') m) * 4
                                        < 3 * 2 * jsonb_array_length(it->'marks'))::int miss
            from sa_menu_checks k, jsonb_array_elements(k.items) it
           where k.restaurant = rest and k.created_at > now() - interval '30 days'
           group by it->>'id') g;
  return jsonb_build_object('ok', true, 'restaurant', rest, 'can', _sa_kitchen(c), 'people', people, 'misses', misses,
    'tastes', _sa_mc_tastes(rest, c->>'id'));
end $$;

-- ── 8) Сотруднику: своя печать и последняя проверка ───────────────────────────────────────────────────────────────
create or replace function menu_seal_me(p_token text)
returns jsonb language plpgsql volatile security definer set search_path to public as $$
declare c jsonb;
begin
  c := _sa_caller(p_token);
  if c is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  return jsonb_build_object('ok', true, 'seal', _sa_mc_seal(c->>'id'), 'last', _sa_mc_last(c->>'id'));
end $$;

-- ── 9) Дегустация: блюдо и время на сегодня (кухня или руководитель), до трёх в день ─────────────────────────────
create or replace function menu_taste_set(p_token text, p_dish text, p_name text default '', p_time text default null, p_on boolean default true)
returns jsonb language plpgsql volatile security definer set search_path to public as $$
declare c jsonb; rest text; d date; id_ text; n int;
begin
  c := _sa_caller(p_token);
  if c is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  if not _sa_menu_lead(c) then return jsonb_build_object('ok', false, 'error', 'forbidden'); end if;
  rest := nullif(btrim(coalesce(c->>'restaurant', '')), '');
  if rest is null then return jsonb_build_object('ok', false, 'error', 'no_restaurant'); end if;
  id_ := left(btrim(coalesce(p_dish, '')), 80);
  if id_ = '' then return jsonb_build_object('ok', false, 'error', 'bad_request'); end if;
  d := _sa_mk_today(rest);
  if coalesce(p_on, true) then
    if coalesce(p_time, '') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then return jsonb_build_object('ok', false, 'error', 'time'); end if;
    select count(*) into n from sa_menu_tastes where restaurant = rest and day = d and dish_id <> id_;
    if n >= 3 then return jsonb_build_object('ok', false, 'error', 'too_many', 'max', 3); end if;
    insert into sa_menu_tastes (restaurant, day, dish_id, name, at_time, by_id, by_name)
    values (rest, d, id_, left(regexp_replace(btrim(coalesce(p_name, '')), '\s+', ' ', 'g'), 80), p_time, c->>'id', nullif(btrim(coalesce(c->>'who', '')), ''))
    on conflict (restaurant, day, dish_id) do update set name = excluded.name, at_time = excluded.at_time, by_id = excluded.by_id, by_name = excluded.by_name;
  else
    delete from sa_menu_tastes where restaurant = rest and day = d and dish_id = id_;
  end if;
  delete from sa_menu_tastes where restaurant = rest and day < d - 30;   -- старое не копим
  return jsonb_build_object('ok', true, 'tastes', _sa_mc_tastes(rest, c->>'id'));
end $$;

-- ── 10) Телефону: дегустации сегодня — в каждом ответе о просьбах руководителя ──────────────────────────────────
-- Ответ собирает _sa_mk_state (этап 59), его отдают menu_focus_get, menu_focus_set и menu_know_set: телефон узнаёт
-- о дегустации при любом из них. Правим одну строку той версии, что сейчас в базе.
do $$
declare def text;
  from_ text := '''sent'', case when s is not null and s->>''day'' = d then s else null end);';
  to_ text := '''sent'', case when s is not null and s->>''day'' = d then s else null end, ''tastes'', _sa_mc_tastes(p_rest, p_emp));';
begin
  def := pg_get_functiondef('public._sa_mk_state(text,text)'::regprocedure);
  if position(to_ in def) > 0 then return; end if;   -- уже поправлена
  if position(from_ in def) = 0 then raise exception 'Этап 84: в _sa_mk_state нет строки ответа, которую правим. Пришли скрин'; end if;
  execute replace(def, from_, to_);
end $$;

-- ── 11) Права ─────────────────────────────────────────────────────────────────────────────────────────────────
revoke all on function menu_check_save(text, text, text, jsonb, text), kitchen_people(text), menu_seal_me(text),
  menu_taste_set(text, text, text, text, boolean) from public;
grant execute on function menu_check_save(text, text, text, jsonb, text) to anon, authenticated;
grant execute on function kitchen_people(text) to anon, authenticated;
grant execute on function menu_seal_me(text) to anon, authenticated;
grant execute on function menu_taste_set(text, text, text, text, boolean) to anon, authenticated;

notify pgrst, 'reload schema';

-- ── 12) Проверка: ожидаем «кухня, этап 84: функций 4 из 4 · права кухни в 5 из 5 · дегустации в ответе: да ·
--        должности: Шеф, Су-шеф» ─────────────────────────────────────────────────────────────────────────────
select 'кухня, этап 84: функций ' ||
  (select count(*) from unnest(array['menu_check_save(text,text,text,jsonb,text)', 'kitchen_people(text)', 'menu_seal_me(text)',
     'menu_taste_set(text,text,text,text,boolean)']) f where to_regprocedure('public.' || f) is not null) || ' из 4' ||
  ' · права кухни в ' || (select count(*) from pg_proc p join pg_namespace ns on ns.oid = p.pronamespace
     where ns.nspname = 'public' and p.proname in ('menu_set', 'chat_stop_note', 'chat_stop_set', 'menu_know_team', 'menu_focus_set')
       and position('_sa_menu_lead(c)' in pg_get_functiondef(p.oid)) > 0) || ' из 5' ||
  ' · дегустации в ответе: ' || case when position('_sa_mc_tastes' in pg_get_functiondef('public._sa_mk_state(text,text)'::regprocedure)) > 0
    then 'да' else 'нет' end ||
  ' · должности: ' || coalesce((select string_agg(label, ', ' order by sort) from sa_positions where id in ('chef', 'sous_chef')), 'нет') as result;
