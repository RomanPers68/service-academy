-- ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
-- Этап 80 (v229, Доп. 555): уведомление на телефоне — целиком и по строкам
--
-- Владелец (30.11) про уведомления на iPhone: «И что бы его можно было просмотреть полностью не заходя в приложение? И
-- нужно наделать его более красивым… В общем и целом сделать более информативным и удобным уведомление». iPhone
-- показывает четыре строки, а зажатое уведомление — всё, что пришло. Раньше текст обрезался на 240 знаках и склеивался
-- в одну строку, так что зажимать было бесполезно.
--
--   • _sa_push_text: строки сообщения остаются строками (раньше — через пробел и « · »); текст — до 900 знаков и
--     12 строк, и не больше 2400 байт (всё уведомление после шифрования — до 4 КБ; кириллица — 2 байта, смайл — 4).
--   • Вызов («Мария зовёт тебя: к столу 5») — как опоздание и смены: «Мария зовёт тебя» заголовком, «К столу 5» ниже.
--   • Остальное — как в этапе 48: «Анна С.» и текст, чат и «кто: что», длинная первая строка — 80 знаков.
--   • Сообщение из чата в уведомлении и в Telegram (_sa_chat_notify этапа 38, упоминания — _sa_chat_ment_ping_trg
--     этапа 39) — целиком, до 900 знаков, со своими строками (_sa_push_body). Раньше — первые 300 знаков одной строкой
--     и без «…»: длинное сообщение обрывалось на полуслове.
--   • Функция push-send (v229) пропускает текст до 1000 знаков; прежняя версия функции режет на 300 — тоже работает.
--
-- search_path у новых функций — «public, extensions», как ставит этап 66 (иначе Supabase снова напомнит о нём).
-- Нужны этапы 38, 39 и 48. Можно запускать повторно. Если перезапускал этап 38, 39 или 48 — после него снова этап 80.
-- ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════

do $$
begin
  if to_regprocedure('public._sa_push_text(text)') is null or to_regprocedure('public._sa_push_cut(text,integer)') is null then
    raise exception 'Сначала этап 48 (supabase-stage48-push.sql): уведомления на телефон';
  end if;
  if to_regprocedure('public._sa_chat_ment_ping_trg()') is null then
    raise exception 'Сначала этап 39 (supabase-stage39-everyday.sql): упоминания в чате';
  end if;
end $$;

-- текст бота → уведомление: { t — заголовок, b — текст, m — сообщение из переписки }. Без разметки HTML.
--   «Анна С. пишет тебе:» и текст                    → «Анна С.» / текст
--   «Пётр О. отвечает тебе в «Вся команда»:»         → «Вся команда» / «Пётр О. отвечает тебе: …»
--   «… упоминает тебя в «…»:», «… пишет всем в «…»:» → чат / «Пётр О.: …», «Пётр О. всем: …»
--   «кто что: подробности» — длинная первая строка (опоздание, отдаю смену, ищем в смену) и вызов («… зовёт …: …») →
--   до двоеточия — заголовок, после — текст с заглавной («(смена с 12:00)» в конце — через запятую, «Забрать / Выйти
--   можно прямо здесь» — это кнопка); остальные строки — каждая своей строкой.
--   Иначе первая строка — заголовок (до 80 знаков, что не вошло — в начало текста; двоеточие в конце над сообщением —
--   без него), остальные строки — текст: до 12 строк, 900 знаков и 2400 байт.
create or replace function _sa_push_text(p_text text)
returns jsonb language plpgsql immutable set search_path to public, extensions as $$
declare t text; ls text[]; ttl text; pre text; rest text; mm text[]; m boolean := false; p int; aft text; bl text[]; b text; n int;
begin
  t := regexp_replace(coalesce(p_text, ''), '<[^>]*>', '', 'g');
  t := replace(replace(replace(replace(replace(replace(t, '&lt;', '<'), '&gt;', '>'), '&quot;', '"'), '&#39;', ''''), '&nbsp;', ' '), '&amp;', '&');
  select array_agg(x order by i) into ls
    from (select btrim(regexp_replace(l, '\s+', ' ', 'g')) as x, i from regexp_split_to_table(t, E'\n') with ordinality as s(l, i)) q
   where x <> '';
  if ls is null then return null; end if;
  ttl := ls[1];
  rest := coalesce(array_to_string(ls[2:array_length(ls, 1)], E'\n'), '');
  if rest <> '' then
    mm := regexp_match(ttl, '^(.{1,60}) пишет тебе:$');
    if mm is not null then
      ttl := mm[1]; m := true;
    else
      mm := regexp_match(ttl, '^(.{1,60}) (отвечает тебе|упоминает тебя|пишет всем) в «(.{1,60})»:$');
      if mm is not null then
        ttl := mm[3];
        rest := mm[1] || case mm[2] when 'отвечает тебе' then ' отвечает тебе: ' when 'пишет всем' then ' всем: ' else ': ' end || rest;
        m := true;
      end if;
    end if;
  end if;
  if not m and (char_length(ttl) > 45 or ttl ~ '^\S.{0,58} зовёт [^:]{1,40}: \S') then
    p := position(': ' in ttl);
    if p between 6 and 60 then
      aft := btrim(substr(ttl, p + 2));
      aft := regexp_replace(aft, '\.?\s*(Забрать|Выйти) можно прямо здесь\.?$', '');
      aft := regexp_replace(aft, ' \(([^()]{1,40})\)\.?$', ', \1');
      aft := btrim(regexp_replace(aft, '\.$', ''));
      if aft <> '' then
        ttl := left(ttl, p - 1);
        rest := _sa_push_cap(aft) || case when rest <> '' then E'\n' || rest else '' end;
      end if;
    end if;
  end if;
  if char_length(ttl) > 80 then
    pre := _sa_push_cut(ttl, 80);
    rest := '…' || ltrim(substr(ttl, char_length(pre)), ' ,.;:') || case when rest <> '' then E'\n' || rest else '' end;
    ttl := pre;
  end if;
  -- «Итог:» над сообщением — заголовок без двоеточия
  if right(ttl, 1) = ':' and btrim(rest) <> '' then ttl := rtrim(ttl, ': '); end if;
  rest := btrim(rest);
  bl := string_to_array(rest, E'\n');
  if coalesce(array_length(bl, 1), 0) > 12 then rest := array_to_string(bl[1:11], E'\n') || E'\n…'; end if;
  n := 900;
  b := coalesce(_sa_push_cut(nullif(rest, ''), n), '');
  while octet_length(b) > 2400 and n > 40 loop
    n := greatest(40, n * 2400 / octet_length(b) - 8);
    b := _sa_push_cut(rest, n);
  end loop;
  return jsonb_build_object('t', ttl, 'b', b, 'm', m);
end; $$;

-- текст сообщения для уведомления и Telegram: строки остаются строками (пустые — убираем), пробелы внутри строки — по
-- одному, не длиннее n знаков (по слову и «…»)
create or replace function _sa_push_body(p text, n int)
returns text language sql immutable set search_path to public, extensions as $$
  select coalesce(_sa_push_cut(nullif(array_to_string(array(
    select x from (select btrim(regexp_replace(l, '[ \t\f\v\r]+', ' ', 'g')) as x, i
                     from regexp_split_to_table(regexp_replace(coalesce(p, ''), E'\r\n?', E'\n', 'g'), E'\n') with ordinality as s(l, i)) q
     where x <> '' order by i), E'\n'), ''), n), '')
$$;

-- о новом сообщении: собеседнику в личной, в группе — автору сообщения, на которое ответили (как этап 38; текст — целиком)
create or replace function _sa_chat_notify(c jsonb, ch sa_chats, m sa_chat_msgs)
returns void language plpgsql security definer set search_path to public as $$
declare peer text; q sa_chat_msgs; what text;
begin
  what := case when m.kind = 'photo' then 'Фото' || case when m.body <> '' then ': ' || _sa_push_body(m.body, 880) else '' end else _sa_push_body(m.body, 900) end;
  if ch.kind = 'dm' then
    peer := case when ch.a = c->>'id' then ch.b else ch.a end;
    perform _sa_chat_pingk(ch, peer, coalesce(c->>'who', '') || ' пишет тебе:' || chr(10) || what, m.id, null);
  elsif m.reply_to is not null then
    select * into q from sa_chat_msgs where id = m.reply_to;
    if q.id is not null and q.emp_id <> c->>'id' and q.kind in ('text', 'photo', 'call')
       and exists (select 1 from _sa_chat_members(ch) x where x.id = q.emp_id) then
      perform _sa_chat_pingk(ch, q.emp_id, coalesce(c->>'who', '') || ' отвечает тебе в «' || case ch.kind when 'team' then 'Вся команда' when 'leads' then 'Старшие'
        when 'group' then coalesce(ch.title, 'Чат') else 'Руководители сети' end || '»:' || chr(10) || what, m.id, null);
    end if;
  end if;
end; $$;

-- упомянутым — бот (как этап 39; текст — целиком)
create or replace function _sa_chat_ment_ping_trg()
returns trigger language plpgsql security definer set search_path to public as $$
declare ch sa_chats; nm text; place text; what text; x text; ids text[];
begin
  if NEW.mentions is null or cardinality(NEW.mentions) = 0 or NEW.deleted then return null; end if;
  select * into ch from sa_chats where id = NEW.chat_id;
  if ch.id is null or not _sa_tg_ready() then return null; end if;
  nm := _sa_chat_nm(NEW.emp_name);
  place := case ch.kind when 'team' then 'Вся команда' when 'leads' then 'Старшие' when 'net' then 'Руководители сети' else coalesce(ch.title, 'Чат') end;
  what := case when NEW.kind = 'photo' then 'Фото' || case when NEW.body <> '' then ': ' || _sa_push_body(NEW.body, 880) else '' end else _sa_push_body(NEW.body, 900) end;
  ids := array(select v from unnest(NEW.mentions) v where v <> 'all' and v <> NEW.emp_id);
  foreach x in array ids loop
    perform _sa_chat_pingk(ch, x, nm || ' упоминает тебя в «' || place || '»:' || chr(10) || what, NEW.id, null, true);
  end loop;
  if 'all' = any(NEW.mentions) and not exists (select 1 from sa_chat_msgs y where y.chat_id = NEW.chat_id and y.id <> NEW.id and not y.deleted
       and y.mentions is not null and 'all' = any(y.mentions) and y.created_at > now() - interval '10 minutes') then
    for x in select m.id from _sa_chat_members(ch) m where m.id <> NEW.emp_id and not (m.id = any(ids)) loop
      perform _sa_chat_pingk(ch, x, nm || ' пишет всем в «' || place || '»:' || chr(10) || what, NEW.id, null, true);
    end loop;
  end if;
  return null;
end; $$;

revoke all on function _sa_push_text(text), _sa_push_body(text, int), _sa_chat_notify(jsonb, sa_chats, sa_chat_msgs), _sa_chat_ment_ping_trg()
  from public, anon, authenticated;

select 'Уведомление целиком: «' || (_sa_push_text('Мария зовёт тебя: к столу 5')->>'t') || '» / «'
  || (_sa_push_text('Мария зовёт тебя: к столу 5')->>'b') || '», строк в тексте: '
  || (select count(*) from regexp_split_to_table(_sa_push_text(E'Итог\nпервая\nвторая\nтретья')->>'b', E'\n')) as result;
