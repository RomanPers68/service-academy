-- ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
-- Этап 81 (v231, Доп. 557): одно сообщение в день по графику, следующий урок в боте, confirm_skill с проверкой входа
--
-- Разбор 01.12 по данным «Два моря, Океан»: за 45 дней бот прислал 179 напоминаний о разминке, а разминок сделано 4.
-- На вопрос дня отвечают 24%: ответить можно кнопкой прямо в Telegram. Но вопрос приходил всем в 12:00, в первый час
-- обеда, и отвечали в среднем через 5 часов. Кнопку «Напомнить» в «Утре руководителя» не нажали ни разу, и вела она на
-- разминку. Владелец: «Обучение, визуал, техника. Все три подходят».
--
--   • В день смены вопрос дня приходит вместе с напоминанием за час до смены, одним сообщением: строки о смене, вопрос с
--     кнопками ответа и кнопка «Разминка» (_sa_day_send). Отвечать — прямо в Telegram, как раньше. В 12:00 такому
--     человеку вопрос больше не приходит (_sa_qday_ride). В выходной, а также если человек сам выбрал час вопроса или его
--     нет в графике по имени, — как было, в час вопроса дня.
--   • Раз в неделю тем, кто 7 дней не проходил уроков, к сообщению дня добавляется строка о следующем уроке и кнопка
--     «Продолжить урок» (_sa_learn_line). Отдельного сообщения нет. Следующий урок присылает приложение в копии данных
--     (emp_learning.data.next, v231); пока не прислало — строка общая и кнопка «Открыть академию».
--   • После ответа на вопрос сообщение дополняется итогом, а строки о смене и об уроке остаются на месте, кнопки тоже
--     (_sa_tg_update_core, _sa_qday_after_kb). Раньше итог заменял всё сообщение.
--   • «Напомнить» в «Утре руководителя» (morning_nudge) зовёт к следующему уроку человека, а не на разминку; урока в
--     копии нет — как раньше, разминка.
--   • confirm_skill проверяет вход: без живой сессии ничего не пишет (замечание разбора 01.12).
--
-- Сверка «кто это в графике» — та же, что в напоминании до смены (этап 22б): все слова имени совпали или одно внутри
-- другого, и такой человек один (_sa_staff_emp). Напоминание до смены теперь берёт её отсюда же.
-- search_path у новых функций — «public, extensions», как ставит этап 66.
-- Нужны этапы 22б, 23, 31, 39, 40 и 48. Можно запускать повторно. Если перезапускал этап 22б, 26, 29, 31, 37, 39, 40,
-- 48 или 59 — после него снова этап 81.
-- ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════

do $$
begin
  if to_regclass('public.sa_qday') is null or to_regprocedure('public._sa_qday_at(boolean,timestamp with time zone)') is null then
    raise exception 'Сначала этап 31 (supabase-stage31-qday.sql): вопрос дня';
  end if;
  if to_regprocedure('public._sa_warmup_due(boolean)') is null or to_regclass('public.tg_links') is null then
    raise exception 'Сначала этап 22б (supabase-stage22b-telegram-reminders.sql): напоминания до смены';
  end if;
  if to_regclass('public.emp_learning') is null then
    raise exception 'Сначала этап 23 (supabase-stage23-reports.sql): копия данных для отчёта';
  end if;
  if to_regprocedure('public.morning_nudge(text,text)') is null then
    raise exception 'Сначала этап 40 (supabase-stage40-morning.sql): утро руководителя';
  end if;
  if to_regprocedure('public._sa_tg_update_core(text,jsonb)') is null or to_regprocedure('public._sa_push_route(bigint,text,text,jsonb)') is null then
    raise exception 'Сначала этап 48 (supabase-stage48-push.sql): уведомления на телефон';
  end if;
end $$;

-- ── 1) Вопрос дня помнит, с чем ушёл: строки над ним, строка под ним, кнопки после ответа ─────────────────────────────
alter table sa_qday add column if not exists head text;
alter table sa_qday add column if not exists tail text;
alter table sa_qday add column if not exists btns jsonb;

-- ── 2) Кто это в графике: имя из графика → сотрудник с подключённым Telegram ────────────────────────────────────────
-- Все слова имени совпали — и такой один; иначе одно внутри другого — и такой один. Как в этапе 22б.
create or replace function _sa_staff_emp(p_restaurant text, p_name text)
returns text language plpgsql stable security definer set search_path to public, extensions as $$
declare stoks text[]; n int; e text;
begin
  stoks := _sa_name_tokens(p_name);
  if coalesce(array_length(stoks, 1), 0) = 0 then return null; end if;
  select count(*) into n from tg_links l where l.remind and l.restaurant is not distinct from p_restaurant and _sa_name_tokens(l.full_name) = stoks;
  if n = 1 then
    select l.emp_id into e from tg_links l where l.remind and l.restaurant is not distinct from p_restaurant and _sa_name_tokens(l.full_name) = stoks;
    return e;
  end if;
  select count(*) into n from tg_links l where l.remind and l.restaurant is not distinct from p_restaurant
     and (_sa_name_tokens(l.full_name) <@ stoks or stoks <@ _sa_name_tokens(l.full_name));
  if n <> 1 then return null; end if;
  select l.emp_id into e from tg_links l where l.remind and l.restaurant is not distinct from p_restaurant
     and (_sa_name_tokens(l.full_name) <@ stoks or stoks <@ _sa_name_tokens(l.full_name));
  return e;
end $$;

-- ── 3) Смена человека в этот день: { from — час начала, name } или null ────────────────────────────────────────────
create or replace function _sa_emp_shift(p_emp text, p_ld date)
returns jsonb language plpgsql stable security definer set search_path to public, extensions as $$
declare rest text; v record; pl jsonb; shifts jsonb; st jsonb; k text; sh jsonb; mkey text; dnum int;
  def_shifts constant jsonb := '[{"k":"У","name":"Утро","from":10,"to":18},{"k":"Д","name":"День","from":12,"to":20},{"k":"В","name":"Вечер","from":16,"to":24},{"k":"К","name":"Кейтеринг","from":10,"to":22}]';
begin
  if p_emp is null or p_ld is null or to_regclass('public.schedule_venues') is null then return null; end if;
  select l.restaurant into rest from tg_links l where l.emp_id = p_emp and l.remind;
  if not found then return null; end if;
  mkey := to_char(p_ld, 'YYYY-MM'); dnum := extract(day from p_ld)::int;
  for v in select sv.venue_key, sv.config from schedule_venues sv where sv.restaurant is not distinct from rest loop
    select m.payload into pl from schedule_months m where m.restaurant is not distinct from rest and m.venue_key = v.venue_key and m.month = mkey;
    if pl is null then continue; end if;
    shifts := case when jsonb_typeof(v.config->'shifts') = 'array' and jsonb_array_length(v.config->'shifts') > 0 then v.config->'shifts' else def_shifts end;
    for st in select * from jsonb_array_elements(case when jsonb_typeof(v.config->'staff') = 'array' then v.config->'staff' else '[]'::jsonb end) loop
      if coalesce(st->>'till', '') <> '' and mkey > st->>'till' then continue; end if;
      k := pl->'plan'->(st->>'id')->>(dnum::text);
      if k is null or k = '' then continue; end if;
      sh := null;
      select x into sh from jsonb_array_elements(shifts) x where x->>'k' = k limit 1;
      if sh is null or coalesce(sh->>'from', '') !~ '^[0-9]+(\.[0-9]+)?$' then continue; end if;
      if _sa_staff_emp(rest, st->>'name') is distinct from p_emp then continue; end if;
      return jsonb_build_object('from', (sh->>'from')::numeric, 'name', sh->>'name');
    end loop;
  end loop;
  return null;
end $$;

-- ── 4) Вопрос дня поедет с напоминанием до смены? ──────────────────────────────────────────────────────────────────
-- Да, если человек не выбирал свой час, сегодня у него смена по графику и окно напоминания ещё впереди (или идёт сейчас).
-- Окно уже прошло (смена рано утром, напоминание не ушло) — вопрос уходит в свой час, как раньше.
create or replace function _sa_qday_ride(p_emp text, p_lnow timestamp)
returns boolean language plpgsql stable security definer set search_path to public, extensions as $$
declare sh jsonb; mins int; start_ts timestamp;
begin
  if exists (select 1 from sa_notify_prefs p where p.emp_id = p_emp and p.qday_hour is not null) then return false; end if;
  sh := _sa_emp_shift(p_emp, p_lnow::date);
  if sh is null then return false; end if;
  mins := coalesce((select value::int from sa_settings where key = 'remind_minutes'), 60);
  start_ts := p_lnow::date + make_interval(mins => round((sh->>'from')::numeric * 60)::int);
  return p_lnow < start_ts - make_interval(mins => mins) + interval '15 minutes';
end $$;

-- ── 5) Следующий урок человека — из копии данных приложения ────────────────────────────────────────────────────────
-- emp_learning.data.next = { id, t — название, k — lesson|quiz|practice, m — минут, left — шагов до конца раздела
-- вместе с этим, first — уроков ещё не было, done — трек пройден }. Ответ — { text, go, label } или null.
create or replace function _sa_next_line(p_emp text)
returns jsonb language plpgsql stable security definer set search_path to public, extensions as $$
declare nx jsonb; t text; id text; m int; lft int; k text; what text; txt text;
begin
  select el.data->'next' into nx from emp_learning el where el.emp_id = p_emp;
  if nx is null or jsonb_typeof(nx) <> 'object' or coalesce(nx->>'done', '') = 'true' then return null; end if;
  id := nx->>'id';
  t := btrim(regexp_replace(coalesce(nx->>'t', ''), '[[:space:][:cntrl:]]+', ' ', 'g'));
  if coalesce(id, '') !~ '^[A-Za-z0-9_.:-]{1,80}$' or t = '' then return null; end if;
  if char_length(t) > 90 then t := rtrim(left(t, 89)) || '…'; end if;
  m := case when coalesce(nx->>'m', '') ~ '^[0-9]{1,3}$' then least(60, greatest(1, (nx->>'m')::int)) else null end;
  lft := case when coalesce(nx->>'left', '') ~ '^[0-9]{1,3}$' then (nx->>'left')::int else null end;
  k := coalesce(nx->>'k', 'lesson');
  what := case k when 'quiz' then 'тест' when 'practice' then 'практика' else 'урок' end;
  if coalesce(nx->>'first', '') = 'true' then
    txt := case k when 'practice' then 'Первая практика ждёт: «' else 'Первый ' || what || ' ждёт: «' end || t || '»'
      || coalesce(', ' || m || ' мин', '') || '.';
  else
    txt := case k when 'practice' then 'Следующая практика ждёт: «' else 'Следующий ' || what || ' ждёт: «' end || t || '»'
      || coalesce(', ' || m || ' мин', '') || '.';
    if lft = 1 then txt := txt || ' Это последний шаг раздела.';
    elsif lft > 1 then txt := txt || ' До конца раздела ' || lft || ' ' || _sa_plural(lft, 'шаг', 'шага', 'шагов') || '.';
    end if;
  end if;
  return jsonb_build_object('text', txt, 'go', 'lesson_' || id, 'label', 'Продолжить урок');
end $$;

-- ── 6) Строка «следующий урок» к сообщению дня — раз в неделю тем, кто 7 дней не проходил уроков ──────────────────
-- Не отмечает отправку: это делает тот, кто отправил (tg_sent, вид learn_week).
create or replace function _sa_learn_line(p_emp text, p_ld date)
returns jsonb language plpgsql stable security definer set search_path to public, extensions as $$
declare ln jsonb;
begin
  if p_emp is null or p_ld is null then return null; end if;
  if exists (select 1 from tg_sent s where s.emp_id = p_emp and s.kind = 'learn_week' and s.day > p_ld - 7) then return null; end if;
  if to_regclass('public.progress') is not null and exists (select 1 from progress p where p.user_id = p_emp and p.completed_at > now() - interval '7 days') then
    return null;
  end if;
  if exists (select 1 from employees e where e.id::text = p_emp and coalesce(e.status, 'active') <> 'active') then return null; end if;
  -- трек пройден целиком — звать некуда
  if exists (select 1 from emp_learning el where el.emp_id = p_emp and el.data->'next'->>'done' = 'true') then return null; end if;
  ln := _sa_next_line(p_emp);
  if ln is null then
    return jsonb_build_object('text', 'Уроки ждут: один урок занимает пару минут.', 'go', null, 'label', 'Открыть академию');
  end if;
  return ln;
end $$;

-- ── 7) Кнопки в приложение: одна кнопка и ряды по две ──────────────────────────────────────────────────────────────
create or replace function _sa_tg_btn(p_text text, p_go text)
returns jsonb language plpgsql stable security definer set search_path to public, extensions as $$
declare app text; botname text;
begin
  app := nullif(btrim(coalesce((select value from sa_settings where key = 'app_url'), '')), '');
  botname := coalesce(nullif(btrim((select value from sa_settings where key = 'bot_username')), ''), 'SA_RestaurantBot');
  if app is not null then
    return jsonb_build_object('text', p_text, 'web_app', jsonb_build_object('url',
      rtrim(app, '/') || '/' || case when p_go is not null then '?go=' || p_go else '' end));
  end if;
  return jsonb_build_object('text', p_text, 'url', 'https://t.me/' || botname || case when p_go is not null then '?startapp=go_' || p_go else '' end);
end $$;

-- p_btns — [[подпись, ссылка], …] → ряды кнопок по две
create or replace function _sa_tg_btn_rows(p_btns jsonb)
returns jsonb language plpgsql stable security definer set search_path to public, extensions as $$
declare out jsonb := '[]'::jsonb; row_ jsonb := '[]'::jsonb; b jsonb;
begin
  if p_btns is null or jsonb_typeof(p_btns) <> 'array' then return out; end if;
  for b in select * from jsonb_array_elements(p_btns) loop
    if jsonb_typeof(b) <> 'array' or coalesce(b->>0, '') = '' then continue; end if;
    row_ := row_ || _sa_tg_btn(b->>0, nullif(b->>1, ''));
    if jsonb_array_length(row_) = 2 then out := out || jsonb_build_array(row_); row_ := '[]'::jsonb; end if;
  end loop;
  if jsonb_array_length(row_) > 0 then out := out || jsonb_build_array(row_); end if;
  return out;
end $$;

-- Кнопки под вопросом после ответа: неверно — «Разобрать ошибку» первой строкой; дальше — кнопки, с которыми он ушёл.
-- Ушёл без своих кнопок (обычный вопрос дня) — как раньше: «Открыть академию» или «Разобрать ошибку».
create or replace function _sa_qday_after_kb(p_ok boolean, p_btns jsonb)
returns jsonb language plpgsql stable security definer set search_path to public, extensions as $$
declare rows_ jsonb := '[]'::jsonb;
begin
  if p_btns is null or jsonb_typeof(p_btns) <> 'array' or jsonb_array_length(p_btns) = 0 then
    return _sa_tg_app_kb(case when p_ok then 'Открыть академию' else 'Разобрать ошибку' end, case when p_ok then null else 'mistakes' end);
  end if;
  if not coalesce(p_ok, false) then rows_ := jsonb_build_array(jsonb_build_array(_sa_tg_btn('Разобрать ошибку', 'mistakes'))); end if;
  return jsonb_build_object('inline_keyboard', rows_ || _sa_tg_btn_rows(p_btns));
end $$;

-- ── 8) Напоминание до смены — с вопросом дня и строкой об уроке ────────────────────────────────────────────────────
-- p_head — текст напоминания (смена, блюда, шаг дня). Вопроса нет и строки об уроке нет — как раньше, sa_tg_send.
create or replace function _sa_day_send(p_emp text, p_chat bigint, p_rest text, p_ld date, p_head text)
returns boolean language plpgsql security definer set search_path to public, extensions as $$
declare q sa_qday; ln jsonb; txt text; v_btns jsonb; rows_ jsonb := '[]'::jsonb;
begin
  if p_chat is null or coalesce(p_head, '') = '' then return false; end if;
  -- вопрос дня: свой час не выбран, вопрос дня не выключен, сегодня ещё не уходил
  if not exists (select 1 from sa_notify_prefs p where p.emp_id = p_emp and p.qday_hour is not null)
     and _sa_tg_chat(p_emp, 'qday') is not null and not _sa_tg_was(p_emp, p_ld, 'qday') then
    select * into q from sa_qday where emp_id = p_emp and sent_day = p_ld and answered_at is null and chat_id is null order by id desc limit 1;
    if q.id is null then
      select * into q from sa_qday where emp_id = p_emp and sent_day is null order by ord, id limit 1;
    end if;
  end if;
  ln := _sa_learn_line(p_emp, p_ld);
  if q.id is null and ln is null then
    perform sa_tg_send(p_chat, p_head, 'Разминка', 'warmup');
    return true;
  end if;
  if q.id is not null and not _sa_tg_once(p_emp, p_ld, 'qday') then q := null; end if;
  if ln is not null then perform _sa_tg_once(p_emp, p_ld, 'learn_week'); end if;
  txt := p_head;
  if q.id is not null then txt := txt || E'\n\n' || _sa_qday_text(q.item); end if;
  if ln is not null then txt := txt || E'\n\n' || (ln->>'text'); end if;
  v_btns := jsonb_build_array(jsonb_build_array('Разминка', 'warmup'));
  if ln is not null then v_btns := v_btns || jsonb_build_array(jsonb_build_array(ln->>'label', ln->>'go')); end if;
  if q.id is not null then
    rows_ := _sa_qday_kb(q.id, jsonb_array_length(q.item->'o'))->'inline_keyboard';
    update sa_qday set sent_day = p_ld, sent_at = coalesce(sent_at, now()), chat_id = p_chat, via = coalesce(via, 'tg'),
      head = p_head, tail = ln->>'text', btns = v_btns
     where id = q.id;
  end if;
  rows_ := rows_ || _sa_tg_btn_rows(v_btns);
  perform sa_tg_api('sendMessage', jsonb_build_object('chat_id', p_chat, 'text', left(txt, 4000),
    'reply_markup', jsonb_build_object('inline_keyboard', rows_), 'disable_web_page_preview', true));
  return true;
end $$;

-- Напоминание до смены (этапы 22б, 26, 29, 59): отправка — через _sa_day_send и сверка имени — через _sa_staff_emp.
-- Остальное в функции не меняется: окно отправки, «одно напоминание на смену», блюда, «Шаг дня», просмотр.
do $do$
declare def text;
  snd constant text := $l$perform sa_tg_send(target.chat_id, txt, 'Разминка', 'warmup');$l$;
begin
  def := replace(pg_get_functiondef('public._sa_warmup_due(boolean)'::regprocedure), E'\r\n', E'\n');
  if position('_sa_day_send' in def) > 0 then return; end if;   -- уже
  if position(snd in def) = 0 then
    raise notice 'Напоминание до смены не то, что ожидалось: вопрос дня в него не добавлен';
    return;
  end if;
  def := replace(def, snd, $r$perform _sa_day_send(target.emp_id, target.chat_id, v.restaurant, ld, txt);$r$);
  execute def;
  execute 'revoke all on function _sa_warmup_due(boolean) from public, anon, authenticated';
end $do$;

-- ── 9) Вопрос дня в свой час: в день смены — нет (едет с напоминанием), и строка об уроке раз в неделю ───────────────
create or replace function _sa_qday_at(p_send boolean, p_now timestamptz)
returns jsonb language plpgsql security definer set search_path to public as $$
declare out jsonb := '[]'::jsonb; l record; tz text; lnow timestamp; hh int; chat bigint; nx sa_qday; td sa_qday;
  ride boolean; ln jsonb; v_btns jsonb; rows_ jsonb;
begin
  if not _sa_tg_ready() then return out; end if;
  for l in select t.emp_id, t.restaurant from tg_links t where t.remind order by t.emp_id loop
    tz := _sa_tz(l.restaurant);
    lnow := p_now at time zone tz;
    hh := _sa_qday_hour_of(l.emp_id);
    if extract(hour from lnow)::int <> hh or extract(minute from lnow)::int >= 10 then continue; end if;   -- окно — шаг расписания
    chat := _sa_tg_chat(l.emp_id, 'qday');
    if chat is null then continue; end if;
    if _sa_tg_was(l.emp_id, lnow::date, 'qday') then continue; end if;
    -- v231: в день смены вопрос уходит вместе с напоминанием до смены (_sa_day_send)
    ride := _sa_qday_ride(l.emp_id, lnow);
    if ride and p_send then continue; end if;
    td := null;
    select * into td from sa_qday where emp_id = l.emp_id and sent_day = lnow::date order by id desc limit 1;
    if td.id is not null then
      if td.answered_at is not null or td.chat_id is not null then continue; end if;
      nx := td;
    else
      nx := null;
      select * into nx from sa_qday where emp_id = l.emp_id and sent_day is null order by ord, id limit 1;
      if nx.id is null then continue; end if;   -- очереди нет: приложение ещё не открывали в новой версии
    end if;
    out := out || jsonb_build_object('emp', l.emp_id, 'id', nx.id, 'q', nx.item->>'q', 'chat', chat, 'hour', hh, 'same', td.id is not null, 'ride', ride);
    if p_send then
      if not _sa_tg_once(l.emp_id, lnow::date, 'qday') then continue; end if;
      ln := _sa_learn_line(l.emp_id, lnow::date);
      v_btns := null;
      if ln is not null then
        perform _sa_tg_once(l.emp_id, lnow::date, 'learn_week');
        v_btns := jsonb_build_array(jsonb_build_array(ln->>'label', ln->>'go'));
      end if;
      update sa_qday set sent_day = lnow::date, sent_at = coalesce(sent_at, p_now), chat_id = chat, via = coalesce(via, 'tg'),
        tail = ln->>'text', btns = v_btns
       where id = nx.id;
      rows_ := _sa_qday_kb(nx.id, jsonb_array_length(nx.item->'o'))->'inline_keyboard';
      if v_btns is not null then rows_ := rows_ || _sa_tg_btn_rows(v_btns); end if;
      perform sa_tg_api('sendMessage', jsonb_build_object('chat_id', chat,
        'text', left(_sa_qday_text(nx.item) || coalesce(E'\n\n' || (ln->>'text'), ''), 4000),
        'reply_markup', jsonb_build_object('inline_keyboard', rows_), 'disable_web_page_preview', true));
    end if;
  end loop;
  return out;
end $$;

-- ── 10) Ответ кнопкой: итог дописывается к сообщению, строки о смене и об уроке остаются, кнопки тоже ─────────────────
do $do$
declare def text;
  head0 constant text := $l$txt := _sa_qday_text(nx.item) || E'\n\n' ||$l$;
  tail0 constant text := $l$E'\n\nВопрос ждёт в «Работе над ошибками».' end;$l$;
  kb0 constant text := $l$'reply_markup', _sa_tg_app_kb(case when v_ok then 'Открыть академию' else 'Разобрать ошибку' end, case when v_ok then null else 'mistakes' end)$l$;
begin
  def := replace(pg_get_functiondef('public._sa_tg_update_core(text,jsonb)'::regprocedure), E'\r\n', E'\n');
  if position('_sa_qday_after_kb' in def) > 0 then return; end if;   -- уже
  if position(head0 in def) = 0 or position(tail0 in def) = 0 or position(kb0 in def) = 0 then
    raise notice 'Ответ на вопрос дня в боте не тот, что ожидался: строки над вопросом после ответа не сохранятся';
    return;
  end if;
  def := replace(def, head0, $r$txt := coalesce(nullif(nx.head, '') || E'\n\n', '') || _sa_qday_text(nx.item) || E'\n\n' ||$r$);
  def := replace(def, tail0, $r$E'\n\nВопрос ждёт в «Работе над ошибками».' end || coalesce(E'\n\n' || nullif(nx.tail, ''), '');$r$);
  def := replace(def, kb0, $r$'reply_markup', _sa_qday_after_kb(v_ok, nx.btns)$r$);
  execute def;
  execute 'revoke all on function _sa_tg_update_core(text, jsonb) from public, anon, authenticated';
end $do$;

-- Настройки сообщений (notify_prefs): приложение узнаёт, что вопрос дня в день смены едет с напоминанием (qday_ride), и
-- пишет об этом в «Что присылать в Telegram». Без этапа 81 флага нет — подпись прежняя.
do $do$
declare def text;
  a0 constant text := $l$'qday_hour_default', _sa_qday_hour(),$l$;
begin
  if to_regprocedure('public.notify_prefs(text)') is null then return; end if;
  def := replace(pg_get_functiondef('public.notify_prefs(text)'::regprocedure), E'\r\n', E'\n');
  if position('qday_ride' in def) > 0 then return; end if;   -- уже
  if position(a0 in def) = 0 then raise notice 'notify_prefs не тот, что ожидался: флага qday_ride нет'; return; end if;
  def := replace(def, a0, a0 || $r$ 'qday_ride', true,$r$);
  execute def;
end $do$;

-- ── 11) «Напомнить» в «Утре руководителя»: к следующему уроку человека ─────────────────────────────────────────────
create or replace function morning_nudge(p_token text, p_emp text)
returns jsonb language plpgsql security definer set search_path to public as $$
declare c jsonb; e employees; chat bigint; ld date; ln jsonb; who text;
begin
  c := _sa_caller(p_token);
  if c is null then return jsonb_build_object('ok', false, 'error', 'auth'); end if;
  if not coalesce((c->>'lead')::boolean, false) then return jsonb_build_object('ok', false, 'error', 'forbidden'); end if;
  select * into e from employees em where em.id::text = p_emp;
  if not found or e.restaurant is distinct from c->>'restaurant' or coalesce(e.status, 'active') <> 'active' or e.id::text = c->>'id' then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;
  chat := _sa_tg_chat(p_emp, null);
  if chat is null then return jsonb_build_object('ok', false, 'error', 'no_tg'); end if;
  ld := (now() at time zone _sa_tz(e.restaurant))::date;
  if not _sa_tg_once(p_emp, ld, 'learn_nudge') then return jsonb_build_object('ok', false, 'error', 'already'); end if;
  who := coalesce(_sa_chat_nm(c->>'who'), 'Руководитель');
  ln := _sa_next_line(p_emp);   -- v231: следующий урок из копии данных приложения
  if ln is not null then
    perform sa_tg_send(chat, who || ' напоминает про учёбу. ' || (ln->>'text'), ln->>'label', ln->>'go');
    return jsonb_build_object('ok', true, 'sent', true, 'lesson', true);
  end if;
  perform sa_tg_send(chat, who || ' напоминает про разминку: 2 минуты, три ситуации из зала.', 'Разминка', 'warmup');
  return jsonb_build_object('ok', true, 'sent', true);
end $$;

-- ── 12) confirm_skill: только с живой сессией ──────────────────────────────────────────────────────────────────────
create or replace function confirm_skill(p_token text, p_role text, p_skill text, p_skill_label text, p_mentor text, p_date date)
returns json language plpgsql security definer set search_path to public, extensions as $$
begin
  if _sa_caller(p_token) is null then return json_build_object('ok', false, 'error', 'auth'); end if;
  insert into skill_confirmations (session_token, role_id, skill_id, skill_label, mentor, confirmed_on)
  values (p_token, left(p_role, 40), left(p_skill, 80), left(p_skill_label, 200), left(p_mentor, 120), p_date)
  on conflict (session_token, role_id, skill_id)
  do update set mentor = excluded.mentor, confirmed_on = excluded.confirmed_on, skill_label = excluded.skill_label;
  return json_build_object('ok', true);
end $$;

-- ── 13) Права ───────────────────────────────────────────────────────────────────────────────────────────────────────
revoke all on function _sa_staff_emp(text, text), _sa_emp_shift(text, date), _sa_qday_ride(text, timestamp), _sa_next_line(text),
  _sa_learn_line(text, date), _sa_tg_btn(text, text), _sa_tg_btn_rows(jsonb), _sa_qday_after_kb(boolean, jsonb),
  _sa_day_send(text, bigint, text, date, text), _sa_qday_at(boolean, timestamptz) from public, anon, authenticated;
revoke all on function morning_nudge(text, text), confirm_skill(text, text, text, text, text, date) from public;
grant execute on function morning_nudge(text, text), confirm_skill(text, text, text, text, text, date) to anon, authenticated;

notify pgrst, 'reload schema';

select 'этап 81: вопрос дня с напоминанием до смены · ' ||
  case when position('_sa_day_send' in pg_get_functiondef('public._sa_warmup_due(boolean)'::regprocedure)) > 0 then 'да' else 'НЕТ' end ||
  ' · итог ответа с шапкой: ' ||
  case when position('_sa_qday_after_kb' in pg_get_functiondef('public._sa_tg_update_core(text,jsonb)'::regprocedure)) > 0 then 'да' else 'НЕТ' end
  as "Этап 81";
