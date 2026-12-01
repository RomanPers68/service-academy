#!/bin/bash
# Этап 82 (v232, Доп. 558): второй пакет старта — app_boot_more(p_token).
# Поверх сборки с нуля (full-build.sh): копия satest82 из базы safull82 (или SA_TEMPLATE), стенд — заведение «Тест»,
# двое сотрудников, свои уроки (и чужие у «Другого»), фото, ответ на вопрос дня. Каждая часть пакета сверяется
# с прямым вызовом той же функции; поломки — в транзакции с откатом. Проверки ✓/✗ и итог.
# Нужен psql; сервер — PGHOST (по умолчанию /tmp/pgsock) и PGPORT (5433), пользователь postgres.
#   bash full-build.sh safull82 && bash test82.sh
set -u
HERE=$(cd "$(dirname "$0")" && pwd)
SRC=${SA_SRC:-$HERE/../../../supabase}
PGH=${PGHOST:-/tmp/pgsock}; PGP=${PGPORT:-5433}
DB=satest82; TPL=${SA_TEMPLATE:-safull82}
P0="psql -h $PGH -p $PGP -U postgres -v ON_ERROR_STOP=1 -q"
$P0 -d postgres -c "drop database if exists $DB" -c "create database $DB template $TPL" >/dev/null || { echo "нет базы $TPL — сначала full-build.sh $TPL"; exit 1; }
P="psql -h $PGH -p $PGP -U postgres -q -t -A -d $DB"
Q() { $P -c "$1" 2>&1 | tr '\n' ' ' | sed 's/[[:space:]]*$//'; }
pass=0; fail=0
chk() { local name="$1" got="$2" want="$3"; if printf '%s' "$got" | grep -qE -- "$want"; then echo "✓ $name"; pass=$((pass+1)); else echo "✗ $name — got: ${got:0:700}"; fail=$((fail+1)); fi; }

ANNA=10000000-0000-0000-0000-0000000000b1; MARIA=10000000-0000-0000-0000-0000000000b2; OLGA=10000000-0000-0000-0000-0000000000b3
TA=20000000-0000-0000-0000-0000000000b1; TM=20000000-0000-0000-0000-0000000000b2

$P -v ON_ERROR_STOP=1 >/dev/null <<SQL
insert into sa_settings (key, value) values ('tz', 'Asia/Kamchatka') on conflict (key) do update set value = excluded.value;
insert into employees (id, name, surname, restaurant, position, is_admin, status) values
  ('$ANNA', 'Анна', 'Смирнова', 'Тест', 'waiter', false, 'active'),
  ('$MARIA', 'Мария', 'Ким', 'Тест', 'manager', false, 'active'),
  ('$OLGA', 'Ольга', 'Новак', 'Другой', 'waiter', false, 'active');
insert into sessions (token, employee_id) values ('$TA', '$ANNA'), ('$TM', '$MARIA');
insert into custom_lessons (restaurant, role, module, title, content, questions, sort) values
  ('Тест', 'seasonal', 'Наше', 'Как мы встречаем', 'Текст урока', '[{"q": "Вопрос?", "o": ["Да", "Нет"], "c": 0}]', 1),
  ('Тест', 'seasonal', 'Наше', 'Как мы прощаемся', 'Ещё текст', '[]', 2),
  ('Другой', 'seasonal', 'Чужое', 'Чужой урок', 'Не для «Теста»', '[]', 1);
insert into sa_staff_photos (emp_id, data, thumb, mime, ver) values ('$ANNA', 'AAAA', 'BBBB', 'image/jpeg', 'v1');
insert into sa_lesson_photos (scope, lesson, data, thumb, mime, w, h, ver) values ('', 's0-1', 'CCCC', 'DDDD', 'image/jpeg', 800, 600, 'p1');
insert into sa_qday (emp_id, restaurant, k, item, ord, sent_day, answer, correct, answered_at, via) values
  ('$ANNA', 'Тест', 'a1', '{"q": "Вопрос Анны", "o": ["А", "Б"], "c": 1, "e": "Потому что"}', 1, current_date, 1, true, now(), 'tg');
SQL

# ── 1. Функция и права
chk "app_boot_more(text) → jsonb есть" "$(Q "select pg_get_function_result('public.app_boot_more(text)'::regprocedure)")" '^jsonb$'
chk "права того, кто зовёт (security invoker)" "$(Q "select prosecdef from pg_proc where oid = 'public.app_boot_more(text)'::regprocedure")" '^f$'
chk "anon и authenticated могут звать, public — нет" "$(Q "select has_function_privilege('anon', 'public.app_boot_more(text)', 'execute'), has_function_privilege('authenticated', 'public.app_boot_more(text)', 'execute'), exists (select 1 from aclexplode((select proacl from pg_proc where oid = 'public.app_boot_more(text)'::regprocedure)) a where a.grantee = 0)")" '^t\|t\|f$'

# ── 2. Все шесть частей и каждая — как прямой вызов
chk "ответ: ok, v1, шесть частей" "$(Q "select (r->>'ok') || ' ' || (r->>'v') || ' ' || (select string_agg(k, ',' order by k) from jsonb_object_keys(r->'parts') k) from (select app_boot_more('$TA') r) x")" '^true 1 chat_unread,cms_list_lessons,concept_get,lesson_photos,qday_inbox,staff_photos$'
for f in concept_get staff_photos lesson_photos chat_unread qday_inbox; do
  chk "$f — как прямой вызов" "$(Q "select (app_boot_more('$TA')->'parts'->'$f') = to_jsonb($f('$TA'))")" '^t$'
done
chk "cms_list_lessons — как прямой вызов (массив строк)" "$(Q "select (app_boot_more('$TA')->'parts'->'cms_list_lessons') = (select coalesce(json_agg(t), '[]'::json)::jsonb from cms_list_lessons('$TA'::uuid) t)")" '^t$'
chk "свои уроки — только своего заведения, по порядку" "$(Q "select string_agg(e->>'title', ' | ' order by o) from jsonb_array_elements(app_boot_more('$TA')->'parts'->'cms_list_lessons') with ordinality as x(e, o)")" '^Как мы встречаем \| Как мы прощаемся$'
chk "в уроке все поля, вопросы — массивом" "$(Q "select (e ? 'id') and (e ? 'restaurant') and (e ? 'updated_at') and jsonb_typeof(e->'questions') = 'array' from jsonb_array_elements(app_boot_more('$TA')->'parts'->'cms_list_lessons') e limit 1")" '^t$'
chk "ответ на вопрос дня из Telegram в пакете" "$(Q "select app_boot_more('$TA')->'parts'->'qday_inbox'->'items'->0->>'q'")" '^Вопрос Анны$'
chk "список фото сотрудников в пакете — без самих фото" "$(Q "select (p->'items'->0->>'ver') || ' ' || (p::text like '%AAAA%')::text || ' ' || (p::text like '%BBBB%')::text from (select app_boot_more('$TA')->'parts'->'staff_photos' p) x")" '^v1 false false$'
chk "список фото уроков в пакете — без самих фото" "$(Q "select (p->'items'->0->>'lesson') || ' ' || (p::text like '%CCCC%')::text from (select app_boot_more('$TA')->'parts'->'lesson_photos' p) x")" '^s0-1 false$'
chk "у Марии — её ответ (свой токен)" "$(Q "select jsonb_array_length(app_boot_more('$TM')->'parts'->'qday_inbox'->'items')")" '^0$'

# ── 3. Чужой и кривой токен: те же ответы, что на прямой вызов, без «boot»
BAD=30000000-0000-0000-0000-000000000000
chk "чужой токен: «вход» у всех текстовых частей, свои уроки — пусто" "$(Q "select string_agg(k || '=' || coalesce(r->'parts'->k->>'error', jsonb_typeof(r->'parts'->k)), ',' order by k) from (select app_boot_more('$BAD') r) x, jsonb_object_keys(r->'parts') k")" '^chat_unread=auth,cms_list_lessons=array,concept_get=auth,lesson_photos=auth,qday_inbox=auth,staff_photos=auth$'
chk "чужой токен: свои уроки — пустой массив" "$(Q "select app_boot_more('$BAD')->'parts'->>'cms_list_lessons'")" '^\[\]$'
chk "токен не uuid: свои уроки — «boot» (приложение спросит само), прочие — «вход»" "$(Q "select (r->'parts'->'cms_list_lessons'->>'error') || ' ' || (r->'parts'->'concept_get'->>'error') from (select app_boot_more('demo') r) x")" '^boot auth$'
chk "пустой токен — ответ есть, без исключения" "$(Q "select app_boot_more(null)->>'ok'")" '^true$'

# ── 4. От имени anon (как зовёт приложение)
chk "anon: все шесть частей, свои уроки — два" "$(Q "set role anon; select (select count(*) from jsonb_object_keys(r->'parts')) || ' ' || jsonb_array_length(r->'parts'->'cms_list_lessons') from (select public.app_boot_more('$TA') r) x")" '^6 2$'
chk "anon: «О нас» — как прямой вызов" "$(Q "set role anon; select (public.app_boot_more('$TA')->'parts'->'concept_get') = to_jsonb(public.concept_get('$TA'))")" '^t$'

# ── 5. Поломки — каждая в транзакции с откатом
chk "функции нет — части нет, остальные пять на месте" "$(Q "begin; drop function qday_inbox(text); select (select string_agg(k, ',' order by k) from jsonb_object_keys(app_boot_more('$TA')->'parts') k); rollback;")" '^chat_unread,cms_list_lessons,concept_get,lesson_photos,staff_photos$'
chk "функция упала — часть «boot» с текстом, остальные на месте" "$(Q "begin; create or replace function lesson_photos(p_token text) returns jsonb language plpgsql as \$f\$ begin raise exception 'сломано'; end \$f\$; select (r->'parts'->'lesson_photos'->>'error') || ' ' || (r->'parts'->'lesson_photos'->>'message') || ' ' || (r->'parts'->'staff_photos'->>'ok') from (select app_boot_more('$TA') r) x; rollback;")" '^boot сломано true$'
chk "у anon нет права на функцию — часть «boot», остальные на месте" "$(Q "begin; revoke execute on function chat_unread(text) from public, anon, authenticated; set local role anon; select (r->'parts'->'chat_unread'->>'error') || ' ' || jsonb_array_length(r->'parts'->'cms_list_lessons') from (select public.app_boot_more('$TA') r) x; rollback;")" '^boot 2$'
chk "другой вид функции (два обязательных параметра) — части нет" "$(Q "begin; drop function chat_unread(text); create function chat_unread(p_token text, p_n int) returns jsonb language sql as \$f\$ select '{}'::jsonb \$f\$; select (app_boot_more('$TA')->'parts') ? 'chat_unread'; rollback;")" '^f$'
chk "свои уроки с токеном текстом — тоже собираются" "$(Q "begin; drop function cms_list_lessons(uuid); create function cms_list_lessons(p_token text) returns setof custom_lessons language sql as \$f\$ select * from custom_lessons where restaurant = 'Тест' order by sort \$f\$; select jsonb_array_length(app_boot_more('$TA')->'parts'->'cms_list_lessons'); rollback;")" '^2$'
chk "своих уроков нет вовсе — части нет" "$(Q "begin; drop function cms_list_lessons(uuid); select (app_boot_more('$TA')->'parts') ? 'cms_list_lessons'; rollback;")" '^f$'

# ── 6. Первый пакет (этап 27) не изменился
chk "app_bootstrap прежний: whoami и my_state на месте, второго пакета в нём нет" "$(Q "select (r->'parts' ? 'whoami') || ' ' || (r->'parts' ? 'my_state') || ' ' || (r->'parts' ? 'staff_photos') || ' ' || (r->'parts' ? 'chat_unread') from (select app_bootstrap('$TA') r) x")" '^true true false false$'

# ── 7. Повторный запуск этапа
D=$(mktemp -d); cp "$SRC/supabase-stage82-boot-more.sql" "$D/"; chmod -R a+r "$D"
chk "повторный запуск этапа — без ошибок, отчёт «да» у всех шести" "$($P -v ON_ERROR_STOP=1 -f "$D/supabase-stage82-boot-more.sql" 2>&1 | tr '\n' ' ')" 'этап 82: второй пакет старта · cms_list_lessons да, concept_get да, staff_photos да, lesson_photos да, chat_unread да, qday_inbox да'
chk "после повтора — те же части" "$(Q "select count(*) from jsonb_object_keys(app_boot_more('$TA')->'parts')")" '^6$'
rm -rf "$D"

echo
echo "итог: $pass ✓, $fail ✗"
[ $fail -eq 0 ]
