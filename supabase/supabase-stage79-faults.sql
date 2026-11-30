-- ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
-- Этап 79 (Доп. 554): журнал сбоев с телефонов
--
-- Владелец согласился: «Журнал сбоев с телефонов. Приложение само записывает, что пошло не так: видео не запустилось,
-- фото не загрузилось, экран выдал ошибку. Тебе — короткий список». Телефон копит сбои у себя (lib/fault-log.js) и
-- присылает пачками; одинаковые за 10 минут уже склеены в один со счётчиком.
--
--   • sa_faults — записи: заведение и сотрудник (кто прислал), вид (screen, js, video, photo, net, server), что случилось,
--     где (экран, адрес файла, текст ошибки), телефон, версия сборки, сколько раз, первый и последний раз. Хранится 30
--     дней. Доступа к таблице напрямую нет — только функции.
--   • fault_log_add(p_token, p_items) — записать пачку (не больше 10 за раз, не больше 300 за сутки с одного человека:
--     сверх — молча отбрасываем, телефону отвечаем «ок», чтобы он не копил).
--   • fault_log_list(p_token, p_days) — короткий список для владельца, администратора и старшего: сбои склеены по виду и
--     тексту, сколько раз, у скольких людей, на каких телефонах, когда первый и последний раз, по каким заведениям.
--   • fault_log_clear(p_token) — убрать прочитанное (всё до этой минуты), только им же.
--
-- Нужен этап 21 (_sa_caller). Безвреден повторно.
-- ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════

do $$
begin
  if to_regprocedure('public._sa_caller(text)') is null then
    raise exception 'Сначала этап 21 (supabase-stage21-private-data.sql): _sa_caller';
  end if;
end $$;

create table if not exists sa_faults (
  id bigint generated always as identity primary key,
  restaurant text,
  emp_id text,
  kind text not null,
  what text not null,
  detail text not null default '',
  device text not null default '',
  build text not null default '',
  cnt int not null default 1,
  first_at timestamptz not null default now(),
  last_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index if not exists sa_faults_at on sa_faults (created_at);
create index if not exists sa_faults_emp on sa_faults (emp_id, created_at);
alter table sa_faults enable row level security;
revoke all on sa_faults from public, anon, authenticated;

-- может ли человек читать журнал: администратор, сеть (старший, владелец)
create or replace function _sa_fault_reader(me jsonb)
returns boolean language sql immutable set search_path to public as $$
  select me is not null and (coalesce((me->>'admin')::boolean, false) or coalesce((me->>'network')::boolean, false)
    or lower(coalesce(me->>'position', '')) in ('senior', 'owner', 'head'))
$$;

create or replace function fault_log_add(p_token text, p_items jsonb)
returns jsonb language plpgsql security definer set search_path to public as $$
declare me jsonb := _sa_caller(p_token); it jsonb; n int := 0; day_n int; v_kind text; v_at timestamptz; v_last timestamptz;
begin
  if me is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  if jsonb_typeof(p_items) is distinct from 'array' then return jsonb_build_object('ok', false, 'error', 'bad_request'); end if;
  select count(*) into day_n from sa_faults f where f.emp_id = me->>'id' and f.created_at > now() - interval '1 day';
  for it in select x from jsonb_array_elements(p_items) x limit 10 loop
    exit when day_n + n >= 300;
    if jsonb_typeof(it) is distinct from 'object' then continue; end if;
    v_kind := lower(coalesce(it->>'kind', ''));
    if v_kind not in ('screen', 'js', 'video', 'photo', 'net', 'server') or coalesce(btrim(it->>'what'), '') = '' then continue; end if;
    -- время телефона: миллисекунды; чужое или из будущего — берём серверное
    begin v_at := to_timestamp((it->>'at')::numeric / 1000); exception when others then v_at := null; end;
    begin v_last := to_timestamp((it->>'last')::numeric / 1000); exception when others then v_last := null; end;
    if v_at is null or v_at > now() + interval '5 minutes' or v_at < now() - interval '30 days' then v_at := now(); end if;
    if v_last is null or v_last < v_at or v_last > now() + interval '5 minutes' then v_last := v_at; end if;
    insert into sa_faults (restaurant, emp_id, kind, what, detail, device, build, cnt, first_at, last_at)
    values (coalesce(nullif(me->>'home', ''), me->>'restaurant'), me->>'id', v_kind, left(btrim(it->>'what'), 120),
      left(coalesce(it->>'detail', ''), 300), left(coalesce(it->>'dev', ''), 80), left(coalesce(it->>'build', ''), 16),
      greatest(1, least(coalesce(case when (it->>'cnt') ~ '^\d{1,6}$' then (it->>'cnt')::int end, 1), 100000)), v_at, v_last);
    n := n + 1;
  end loop;
  -- старше 30 дней — не нужно никому
  if random() < 0.1 then delete from sa_faults where created_at < now() - interval '30 days'; end if;
  return jsonb_build_object('ok', true, 'saved', n);
end; $$;

create or replace function fault_log_list(p_token text, p_days int default 7)
returns jsonb language plpgsql security definer set search_path to public as $$   -- VOLATILE: правило v91
declare me jsonb := _sa_caller(p_token); d int := greatest(1, least(coalesce(p_days, 7), 30)); v_rows jsonb; v_total int;
begin
  if me is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  if not _sa_fault_reader(me) then return jsonb_build_object('ok', false, 'error', 'forbidden'); end if;
  select coalesce(jsonb_agg(r order by r.last_at desc), '[]'::jsonb), coalesce(sum(r.cnt), 0) into v_rows, v_total from (
    select f.kind, f.what, (array_agg(f.detail order by f.last_at desc))[1] as detail, sum(f.cnt)::int as cnt,
      count(distinct f.emp_id)::int as people, (array_agg(distinct f.device))[1:3] as devices,
      (array_agg(distinct f.restaurant))[1:3] as restaurants, min(f.first_at) as first_at, max(f.last_at) as last_at,
      (array_agg(f.build order by f.last_at desc))[1] as build
    from sa_faults f where f.created_at > now() - make_interval(days => d)
    group by f.kind, f.what order by max(f.last_at) desc limit 50) r;
  return jsonb_build_object('ok', true, 'days', d, 'total', v_total, 'rows', v_rows);
end; $$;

create or replace function fault_log_clear(p_token text)
returns jsonb language plpgsql security definer set search_path to public as $$
declare me jsonb := _sa_caller(p_token); n int;
begin
  if me is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  if not _sa_fault_reader(me) then return jsonb_build_object('ok', false, 'error', 'forbidden'); end if;
  delete from sa_faults where created_at <= now();
  get diagnostics n = row_count;
  return jsonb_build_object('ok', true, 'cleared', n);
end; $$;

revoke all on function _sa_fault_reader(jsonb) from public, anon, authenticated;
revoke all on function fault_log_add(text, jsonb), fault_log_list(text, int), fault_log_clear(text) from public;
grant execute on function fault_log_add(text, jsonb), fault_log_list(text, int), fault_log_clear(text) to anon, authenticated;

notify pgrst, 'reload schema';

select 'Журнал сбоев: таблица sa_faults, функции fault_log_add, fault_log_list, fault_log_clear · записей: '
  || (select count(*) from sa_faults) as result;
