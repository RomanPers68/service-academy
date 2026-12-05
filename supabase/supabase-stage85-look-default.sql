-- ═══════════════════════════════════════════════════════════
-- Этап 85 (v259, Доп. 585): «Стиль для всех»
--
-- Владелец: «И нужно добавить мне возможность закреплять выбранную мной тему, что бы она отображалась у всех как
-- стоковая. Я имею ввиду для тех кто только зашел или же не менял ещё интерфейс».
--
--   • sa_look_default — одна строка: закреплённый вид (тема, цвет, вид, фоны, картинка, шрифт, контраст, углы,
--     плотность, основа стиля) — объект ключ → значение, как в памяти телефона, не больше 4 КБ; кто и когда закрепил.
--     Доступа к таблице напрямую нет — только функции.
--   • look_default_get(p_token) — любому сотруднику: { ok, data, at } или { ok, data: null }, если ничего не закреплено.
--   • look_default_set(p_token, p_data) — только руководителю сети (is_admin): закрепить; p_data = null — снять.
--
-- Приложение кладёт закреплённое под то, что человек выбрал сам (lib/look-default.js): кто ничего не менял, видит его
-- целиком, кто менял — своё поверх. Нужен этап 21 (_sa_caller). Безвреден повторно. Без этого этапа «Стиль для всех»
-- в приложении отвечает, что сервер не готов, остальное работает как раньше.
-- ═══════════════════════════════════════════════════════════

do $$
begin
  if to_regprocedure('public._sa_caller(text)') is null then
    raise exception 'Сначала этап 21 (supabase-stage21-private-data.sql): _sa_caller';
  end if;
end $$;

create table if not exists sa_look_default (
  id int primary key default 1 check (id = 1),
  data jsonb not null default '{}'::jsonb,
  by_emp text,
  at timestamptz not null default now()
);
alter table sa_look_default enable row level security;
revoke all on sa_look_default from public, anon, authenticated;

create or replace function look_default_get(p_token text)
returns jsonb language plpgsql security definer set search_path to public as $$
declare me jsonb := _sa_caller(p_token); r sa_look_default;
begin
  if me is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  select * into r from sa_look_default where id = 1;
  if not found then return jsonb_build_object('ok', true, 'data', null); end if;
  return jsonb_build_object('ok', true, 'data', r.data, 'at', floor(extract(epoch from r.at) * 1000)::bigint);
end; $$;

create or replace function look_default_set(p_token text, p_data jsonb default null)
returns jsonb language plpgsql security definer set search_path to public as $$
declare me jsonb := _sa_caller(p_token); v_at timestamptz := now();
begin
  if me is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  if coalesce((me->>'admin')::boolean, false) is not true then return jsonb_build_object('ok', false, 'error', 'forbidden'); end if;
  if p_data is null or jsonb_typeof(p_data) = 'null' then
    delete from sa_look_default where id = 1;
    return jsonb_build_object('ok', true, 'data', null, 'at', floor(extract(epoch from v_at) * 1000)::bigint);
  end if;
  if jsonb_typeof(p_data) is distinct from 'object' or length(p_data::text) > 4096 then
    return jsonb_build_object('ok', false, 'error', 'bad_request');
  end if;
  insert into sa_look_default (id, data, by_emp, at) values (1, p_data, me->>'id', v_at)
  on conflict (id) do update set data = excluded.data, by_emp = excluded.by_emp, at = excluded.at;
  return jsonb_build_object('ok', true, 'data', p_data, 'at', floor(extract(epoch from v_at) * 1000)::bigint);
end; $$;

revoke all on function look_default_get(text) from public;
revoke all on function look_default_set(text, jsonb) from public;
grant execute on function look_default_get(text) to anon, authenticated;
grant execute on function look_default_set(text, jsonb) to anon, authenticated;
