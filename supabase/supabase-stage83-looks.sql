-- ═══════════════════════════════════════════════════════════
-- Этап 83 (v244, Доп. 570): «Внешний вид» — в профиле, а не только в телефоне
--
-- Владелец согласился с идеей: «Настройки живут только в одном телефоне. Новый телефон или переустановка Telegram,
-- и всё слетает. Лучше хранить вид в профиле, чтобы он переходил вместе с сотрудником» (из восьми — «По классике,
-- все 8»).
--
--   • sa_looks — по строке на сотрудника: что выбрал во «Внешнем виде» (тема, текст, цвет, фон, вид, углы,
--     плотность, спокойный режим, главная под себя, свои стили) — объект ключ → значение, как в памяти телефона,
--     не больше 16 КБ; at — когда поменял (время телефона, проверенное). Доступа к таблице напрямую нет — только функции.
--   • look_get(p_token) — своё: { ok, data, at } (at — миллисекунды) или { ok, data: null }, если ещё не сохраняли.
--   • look_set(p_token, p_data, p_at) — записать своё. Побеждает более позднее: если на сервере уже есть запись новее
--     (другой телефон поменял позже), она остаётся, и телефону отвечаем ею — он возьмёт её себе.
--
-- Чужого вида не видно никому: только свой, по токену. Нужен этап 21 (_sa_caller). Безвреден повторно.
-- Без этого этапа приложение работает как раньше: вид хранится только в телефоне.
-- ═══════════════════════════════════════════════════════════

do $$
begin
  if to_regprocedure('public._sa_caller(text)') is null then
    raise exception 'Сначала этап 21 (supabase-stage21-private-data.sql): _sa_caller';
  end if;
end $$;

create table if not exists sa_looks (
  emp_id text primary key,
  data jsonb not null default '{}'::jsonb,
  at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table sa_looks enable row level security;
revoke all on sa_looks from public, anon, authenticated;

create or replace function look_get(p_token text)
returns jsonb language plpgsql security definer set search_path to public as $$
declare me jsonb := _sa_caller(p_token); r sa_looks;
begin
  if me is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  select * into r from sa_looks where emp_id = me->>'id';
  if not found then return jsonb_build_object('ok', true, 'data', null); end if;
  return jsonb_build_object('ok', true, 'data', r.data, 'at', floor(extract(epoch from r.at) * 1000)::bigint);
end; $$;

create or replace function look_set(p_token text, p_data jsonb, p_at bigint default null)
returns jsonb language plpgsql security definer set search_path to public as $$
declare me jsonb := _sa_caller(p_token); v_at timestamptz; r sa_looks;
begin
  if me is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  if jsonb_typeof(p_data) is distinct from 'object' or length(p_data::text) > 16384 then
    return jsonb_build_object('ok', false, 'error', 'bad_request');
  end if;
  -- время телефона: из будущего или слишком старое — берём серверное
  begin v_at := to_timestamp(p_at::numeric / 1000); exception when others then v_at := null; end;
  if v_at is null or v_at > now() + interval '5 minutes' or v_at < now() - interval '365 days' then v_at := now(); end if;
  select * into r from sa_looks where emp_id = me->>'id' for update;
  if found and r.at > v_at then
    -- на сервере новее: оставляем, телефону — серверное
    return jsonb_build_object('ok', true, 'kept', true, 'data', r.data, 'at', floor(extract(epoch from r.at) * 1000)::bigint);
  end if;
  insert into sa_looks (emp_id, data, at, updated_at) values (me->>'id', p_data, v_at, now())
  on conflict (emp_id) do update set data = excluded.data, at = excluded.at, updated_at = now();
  return jsonb_build_object('ok', true, 'kept', false, 'at', floor(extract(epoch from v_at) * 1000)::bigint);
end; $$;

revoke all on function look_get(text) from public;
revoke all on function look_set(text, jsonb, bigint) from public;
grant execute on function look_get(text) to anon, authenticated;
grant execute on function look_set(text, jsonb, bigint) to anon, authenticated;
