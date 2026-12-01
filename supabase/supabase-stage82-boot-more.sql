-- supabase-stage82-boot-more.sql — этап 82 (v232, Доп. 558): второй пакет старта.
--
-- Зачем. Этап 27 собрал в один запрос то, что нужно первому экрану (whoami, my_state, day_brief…). Но в первые секунды
-- главная спрашивает ещё шесть вещей, каждую отдельным запросом: свои уроки заведения (cms_list_lessons), «О нас»
-- (concept_get), список фото сотрудников и уроков (staff_photos, lesson_photos), непрочитанное в чате (chat_unread)
-- и ответы на вопрос дня из Telegram (qday_inbox). Свои уроки к тому же ждали, пока придёт весь первый пакет, и только
-- потом шли в сеть: на этой базе функция принимает токен как uuid и отдаёт строки, первый пакет её пропускает.
-- Теперь приложение зовёт вместе с первым пакетом app_boot_more(p_token): одна функция собирает эти шесть ответов.
-- Первый пакет не трогаем, он не становится ни больше, ни медленнее: второй едет рядом, отдельным запросом.
--
-- Права: функция работает с правами того, кто её зовёт (security invoker), как app_bootstrap. Каждая часть — ровно то,
-- что приложение получило бы, позвав функцию само, с той же проверкой токена; новых путей к данным нет. Все шесть
-- функций только читают.
--
-- Каждая часть считается отдельно: функции нет или она упала — остальные части всё равно приедут, а приложение
-- спросит недостающее само, как раньше. Без этого этапа приложение работает как раньше (отдельными запросами),
-- порядок выкладки кода и базы не важен. Повторный запуск безопасен. Запускать в Supabase → SQL Editor.
-- ═══════════════════════════════════════════════════════════════════════════════════════════════════════

create or replace function public.app_boot_more(p_token text)
returns jsonb
language plpgsql
security invoker
set search_path to public
as $$
declare
  parts jsonb := '{}'::jsonb;
  v     jsonb;
  fn    text;
  key   text;
  ut    text;
  -- только то, что главная спрашивает при каждом открытии и что не нужно первому экрану; все — только чтение
  list  text[] := array['cms_list_lessons','concept_get','staff_photos','lesson_photos','chat_unread','qday_inbox'];
begin
  foreach key in array list loop
    fn := null; ut := null; v := null;
    begin
      if key = 'cms_list_lessons' then
        -- свои уроки: функция отдаёт строки таблицы, токен принимает как uuid (так на рабочей базе) или текстом;
        -- в ответе массив, как его отдаёт сервер API на прямой вызов
        select format_type(p.proargtypes[0], null) into ut
          from pg_proc p join pg_namespace ns on ns.oid = p.pronamespace
         where ns.nspname = 'public' and p.proname = key and p.proretset
           and p.pronargs - p.pronargdefaults <= 1 and p.pronargs >= 1
           and p.proargtypes[0] in ('uuid'::regtype, 'text'::regtype)
         order by case when p.proargtypes[0] = 'uuid'::regtype then 0 else 1 end
         limit 1;
        if ut is null then
          continue;
        end if;
        execute format('select coalesce(json_agg(t), ''[]''::json)::jsonb from public.cms_list_lessons($1::%s) t', ut)
          into v using p_token;
        parts := parts || jsonb_build_object(key, coalesce(v, '[]'::jsonb));
        continue;
      end if;
      -- остальные: первый параметр — токен текстом, прочие со значениями по умолчанию (concept_get без заведения —
      -- своё), ответ json/jsonb одной строкой; иначе части нет, приложение спросит само
      select p.proname into fn
        from pg_proc p join pg_namespace ns on ns.oid = p.pronamespace
       where ns.nspname = 'public' and p.proname = key
         and p.pronargs >= 1 and p.pronargs - p.pronargdefaults <= 1 and not p.proretset
         and p.proargtypes[0] = 'text'::regtype
         and p.prorettype in ('json'::regtype, 'jsonb'::regtype)
       order by p.pronargs
       limit 1;
      if fn is null then
        continue;
      end if;
      execute format('select to_jsonb(public.%I($1))', fn) into v using p_token;
      parts := parts || jsonb_build_object(key, coalesce(v, 'null'::jsonb));
    exception when others then
      -- ошибка одной части не валит остальные; приложение увидит error = "boot" и спросит функцию напрямую
      parts := parts || jsonb_build_object(key, jsonb_build_object('ok', false, 'error', 'boot', 'message', sqlerrm));
    end;
  end loop;
  return jsonb_build_object('ok', true, 'v', 1, 'at', now(), 'parts', parts);
end;
$$;

revoke all on function public.app_boot_more(text) from public;
grant execute on function public.app_boot_more(text) to anon, authenticated;

-- Разбудить сервер API, чтобы приложение увидело новую функцию сразу (см. этап 9)
notify pgrst, 'reload schema';

-- ── Отчёт ────────────────────────────────────────────────────────────────────────────────────────────────
-- Одна строка (SQL Editor показывает результат только последнего запроса): какие части соберутся. «нет» у части
-- не страшно: её приложение спросит отдельно, как раньше.
select 'этап 82: второй пакет старта · ' || string_agg(u.key || ' ' ||
         case when exists (
           select 1 from pg_proc p join pg_namespace ns on ns.oid = p.pronamespace
            where ns.nspname = 'public' and p.proname = u.key and p.pronargs >= 1 and p.pronargs - p.pronargdefaults <= 1
              and ((u.key = 'cms_list_lessons' and p.proretset and p.proargtypes[0] in ('uuid'::regtype, 'text'::regtype))
                or (u.key <> 'cms_list_lessons' and not p.proretset and p.proargtypes[0] = 'text'::regtype
                    and p.prorettype in ('json'::regtype, 'jsonb'::regtype))))
         then 'да' else 'нет' end, ', ' order by u.ord) as "итог"
  from unnest(array['cms_list_lessons','concept_get','staff_photos','lesson_photos','chat_unread','qday_inbox'])
       with ordinality as u(key, ord);
