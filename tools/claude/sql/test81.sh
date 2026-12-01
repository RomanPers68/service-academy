#!/bin/bash
# Этап 81 (v231, Доп. 557): одно сообщение в день по графику, следующий урок в боте, confirm_skill с проверкой входа.
# Поверх сборки с нуля (full-build.sh): копия satest81 из базы safull81 (или SA_TEMPLATE), стенд — заведение «Тест»,
# трое с Telegram, график на сегодня, очередь вопросов, копии данных приложения. Отправка в Telegram — журнал
# net.sent_log вместо pg_net. Проверки ✓/✗ и итог.
# Нужен psql; сервер — PGHOST (по умолчанию /tmp/pgsock) и PGPORT (5433), пользователь postgres.
#   bash full-build.sh safull81 && bash test81.sh
set -u
HERE=$(cd "$(dirname "$0")" && pwd)
SRC=${SA_SRC:-$HERE/../../../supabase}
PGH=${PGHOST:-/tmp/pgsock}; PGP=${PGPORT:-5433}
DB=satest81; TPL=${SA_TEMPLATE:-safull81}
P0="psql -h $PGH -p $PGP -U postgres -v ON_ERROR_STOP=1 -q"
$P0 -d postgres -c "drop database if exists $DB" -c "create database $DB template $TPL" >/dev/null || { echo "нет базы $TPL — сначала full-build.sh $TPL"; exit 1; }
P="psql -h $PGH -p $PGP -U postgres -q -t -A -d $DB"
Q() { $P -c "$1" 2>&1 | tr '\n' ' ' | sed 's/[[:space:]]*$//'; }
pass=0; fail=0
chk() { local name="$1" got="$2" want="$3"; if printf '%s' "$got" | grep -qE -- "$want"; then echo "✓ $name"; pass=$((pass+1)); else echo "✗ $name — got: ${got:0:700}"; fail=$((fail+1)); fi; }
nchk() { local name="$1" got="$2" bad="$3"; if printf '%s' "$got" | grep -qE -- "$bad"; then echo "✗ $name — got: ${got:0:700}"; fail=$((fail+1)); else echo "✓ $name"; pass=$((pass+1)); fi; }

ANNA=10000000-0000-0000-0000-0000000000a1; ILYA=10000000-0000-0000-0000-0000000000a2; MARIA=10000000-0000-0000-0000-0000000000a3
TA=20000000-0000-0000-0000-0000000000a1; TM=20000000-0000-0000-0000-0000000000a3
# Смена Анны и Ильи начинается через 59 минут по Камчатке: напоминание «за час» — прямо сейчас (окно 15 минут)
HNOW=$(Q "select extract(hour from now() at time zone 'Asia/Kamchatka')")
FROM=$(Q "select round((extract(hour from now() at time zone 'Asia/Kamchatka') + extract(minute from now() at time zone 'Asia/Kamchatka') / 60.0 + 59 / 60.0)::numeric, 4)")
TODAY=$(Q "select (now() at time zone 'Asia/Kamchatka')::date")
DNUM=$(Q "select extract(day from (now() at time zone 'Asia/Kamchatka')::date)::int")
MKEY=$(Q "select to_char((now() at time zone 'Asia/Kamchatka')::date, 'YYYY-MM')")
NOON=$(Q "select ((now() at time zone 'Asia/Kamchatka')::date + time '12:05') at time zone 'Asia/Kamchatka'")

$P -v ON_ERROR_STOP=1 >/dev/null <<SQL
create table if not exists net.sent_log (id bigserial primary key, url text, body jsonb, at timestamptz default now());
create or replace function net.http_post(url text, body jsonb default '{}'::jsonb, params jsonb default '{}'::jsonb,
  headers jsonb default '{"Content-Type": "application/json"}'::jsonb, timeout_milliseconds int default 5000)
returns bigint language plpgsql as \$f\$ declare i bigint; begin insert into net.sent_log (url, body) values (url, body) returning id into i; return i; end \$f\$;
insert into vault.secrets (name, secret) values ('sa_tg_bot_token', '123:TEST') on conflict (name) do update set secret = excluded.secret;
insert into sa_settings (key, value) values ('tg_webhook_secret', 'sec'), ('app_url', 'https://app.test'), ('tz', 'Asia/Kamchatka'),
  ('qday_hour', '12'), ('remind_minutes', '60') on conflict (key) do update set value = excluded.value;
insert into employees (id, name, surname, restaurant, position, is_admin, status) values
  ('$ANNA', 'Анна', 'Смирнова', 'Тест', 'waiter', false, 'active'),
  ('$ILYA', 'Илья', 'Петров', 'Тест', 'waiter', false, 'active'),
  ('$MARIA', 'Мария', 'Ким', 'Тест', 'manager', false, 'active');
insert into sessions (token, employee_id) values ('$TA', '$ANNA'), ('$TM', '$MARIA');
insert into tg_links (emp_id, chat_id, restaurant, full_name, remind) values
  ('$ANNA', 111, 'Тест', 'Анна Смирнова', true), ('$ILYA', 222, 'Тест', 'Илья Петров', true), ('$MARIA', 333, 'Тест', 'Мария Ким', true);
insert into schedule_venues (restaurant, venue_key, title, config) values ('Тест', 'main', 'Зал', jsonb_build_object(
  'shifts', jsonb_build_array(jsonb_build_object('k', 'Т', 'name', 'Тестовая', 'from', $FROM, 'to', 24)),
  'staff', '[{"id": 1, "name": "Смирнова Анна"}, {"id": 2, "name": "Петров Илья"}, {"id": 3, "name": "Ким Мария"}]'::jsonb));
insert into schedule_months (restaurant, venue_key, month, payload) values ('Тест', 'main', '$MKEY',
  jsonb_build_object('plan', jsonb_build_object('1', jsonb_build_object('$DNUM', 'Т'), '2', jsonb_build_object('$DNUM', 'Т'), '3', jsonb_build_object('$DNUM', ''))));
-- у Ильи свой час вопроса дня
insert into sa_notify_prefs (emp_id, qday_hour) values ('$ILYA', 12) on conflict (emp_id) do update set qday_hour = 12;
-- очередь вопросов
insert into sa_qday (emp_id, restaurant, k, item, ord) values
  ('$ANNA', 'Тест', 'a1', '{"q": "Гость ищет официанта глазами. Что это значит?", "o": ["Всё в порядке", "Я уже опоздал", "Гость торопится"], "c": 1, "e": "Если гость озирается, ты уже опоздал.", "r": "Новичок"}', 1),
  ('$ANNA', 'Тест', 'a2', '{"q": "Второй вопрос Анны", "o": ["Да", "Нет"], "c": 0}', 2),
  ('$ILYA', 'Тест', 'i1', '{"q": "Вопрос Ильи", "o": ["А", "Б"], "c": 0}', 1),
  ('$MARIA', 'Тест', 'm1', '{"q": "Вопрос Марии", "o": ["Раз", "Два"], "c": 1}', 1);
-- копии данных приложения: у Анны следующий урок, у Марии копии нет; Илья учился вчера
insert into emp_learning (emp_id, emp_name, restaurant, data) values
  ('$ANNA', 'Анна Смирнова', 'Тест', '{"v": 2, "next": {"id": "s1-2", "t": "3 главных принципа", "k": "lesson", "m": 2, "left": 3, "first": false}}');
insert into progress (id, name, surname, lesson_id, role, completed_at, user_id) values
  (gen_random_uuid(), 'Илья', 'Петров', 's0-1', 'seasonal', now() - interval '1 day', '$ILYA');
SQL

# ── 1. Сверка имени и смена по графику
chk "имя из графика «Смирнова Анна» → Анна" "$(Q "select _sa_staff_emp('Тест', 'Смирнова Анна')")" "^$ANNA$"
chk "чужое имя — никто" "$(Q "select coalesce(_sa_staff_emp('Тест', 'Ольга Новак'), '∅')")" '^∅$'
chk "у Анны сегодня смена по графику" "$(Q "select _sa_emp_shift('$ANNA', '$TODAY')->>'name'")" '^Тестовая$'
chk "у Марии сегодня выходной" "$(Q "select coalesce(_sa_emp_shift('$MARIA', '$TODAY')::text, '∅')")" '^∅$'
chk "Анне вопрос дня поедет с напоминанием" "$(Q "select _sa_qday_ride('$ANNA', now() at time zone 'Asia/Kamchatka')")" '^t$'
chk "Илье — нет: свой час вопроса" "$(Q "select _sa_qday_ride('$ILYA', now() at time zone 'Asia/Kamchatka')")" '^f$'
chk "Марии — нет: выходной" "$(Q "select _sa_qday_ride('$MARIA', now() at time zone 'Asia/Kamchatka')")" '^f$'

# ── 2. Следующий урок и строка раз в неделю
chk "следующий урок Анны — текст" "$(Q "select _sa_next_line('$ANNA')->>'text'")" '^Следующий урок ждёт: «3 главных принципа», 2 мин\. До конца раздела 3 шага\.$'
chk "следующий урок Анны — ссылка и кнопка" "$(Q "select _sa_next_line('$ANNA')->>'go' || ' | ' || (_sa_next_line('$ANNA')->>'label')")" '^lesson_s1-2 \| Продолжить урок$'
chk "у Марии копии нет — строка общая" "$(Q "select _sa_learn_line('$MARIA', '$TODAY')->>'text'")" '^Уроки ждут'
chk "Илья учился вчера — строки нет" "$(Q "select coalesce(_sa_learn_line('$ILYA', '$TODAY')::text, '∅')")" '^∅$'
chk "первый урок — «Первый урок ждёт»" "$(Q "update emp_learning set data = jsonb_set(data, '{next,first}', 'true') where emp_id = '$ANNA'; select _sa_next_line('$ANNA')->>'text'; update emp_learning set data = jsonb_set(data, '{next,first}', 'false') where emp_id = '$ANNA'")" 'Первый урок ждёт: «3 главных принципа», 2 мин\.'
chk "последний шаг раздела" "$(Q "update emp_learning set data = jsonb_set(data, '{next,left}', '1') where emp_id = '$ANNA'; select _sa_next_line('$ANNA')->>'text'; update emp_learning set data = jsonb_set(data, '{next,left}', '3') where emp_id = '$ANNA'")" 'Это последний шаг раздела\.'
chk "трек пройден — никуда не зовём" "$(Q "update emp_learning set data = jsonb_set(data, '{next,done}', 'true') where emp_id = '$ANNA'; select coalesce(_sa_learn_line('$ANNA', '$TODAY')::text, '∅'); update emp_learning set data = data #- '{next,done}' where emp_id = '$ANNA'")" '∅'
chk "кривой номер урока — строки нет" "$(Q "update emp_learning set data = jsonb_set(data, '{next,id}', '\"a b<script>\"') where emp_id = '$ANNA'; select coalesce(_sa_next_line('$ANNA')::text, '∅'); update emp_learning set data = jsonb_set(data, '{next,id}', '\"s1-2\"') where emp_id = '$ANNA'")" '^∅'

# ── 3. Вопрос дня в 12:05: Анне — нет (поедет с напоминанием), Илье — да (свой час), Марии — да (выходной) + строка об уроке
$P -c "delete from net.sent_log" >/dev/null
OUT=$(Q "select _sa_qday_at(true, '$NOON'::timestamptz)")
chk "12:05 — ушло двоим: Илье и Марии" "$OUT" "$ILYA.*$MARIA|$MARIA.*$ILYA"
nchk "12:05 — Анне не ушло" "$OUT" "$ANNA"
chk "Марии — вопрос и строка «Уроки ждут» с кнопкой «Открыть академию»" "$(Q "select body::text from net.sent_log where body->>'chat_id' = '333'")" 'Вопрос дня.*Уроки ждут.*qd:.*Открыть академию.*https://app\.test/'
nchk "Илье — без строки об уроке (учился вчера)" "$(Q "select body->>'text' from net.sent_log where body->>'chat_id' = '222'")" 'ждёт'
chk "у вопроса Марии запомнена строка и кнопки" "$(Q "select tail || ' | ' || btns::text from sa_qday where emp_id = '$MARIA' and sent_day is not null")" 'Уроки ждут.*Открыть академию'
chk "Марии отмечено: вопрос дня и строка недели" "$(Q "select string_agg(kind, ',' order by kind) from tg_sent where emp_id = '$MARIA'")" '^learn_week,qday$'
chk "просмотр (без отправки) показывает Анну с пометкой ride" "$(Q "delete from tg_sent where emp_id = '$ANNA'; select _sa_qday_at(false, '$NOON'::timestamptz)")" "\"emp\": \"$ANNA\"[^}]*\"ride\": true"

# ── 4. Напоминание до смены: Анне — одно сообщение со сменой, вопросом и следующим уроком
if [ "$HNOW" -lt 22 ]; then
  $P -c "delete from net.sent_log; delete from tg_sent where emp_id in ('$ANNA', '$ILYA')" >/dev/null
  WARM=$(Q "select _sa_warmup_due(true)")
  chk "напоминание ушло Анне и Илье" "$WARM" 'Смирнова Анна.*Петров Илья|Петров Илья.*Смирнова Анна'
  AB=$(Q "select body::text from net.sent_log where body->>'chat_id' = '111'")
  chk "Анне — одно сообщение" "$(Q "select count(*) from net.sent_log where body->>'chat_id' = '111'")" '^1$'
  chk "в нём смена, вопрос дня и следующий урок" "$(Q "select body->>'text' from net.sent_log where body->>'chat_id' = '111'")" 'Через час смена: Тестовая.*Вопрос дня · Новичок.*Гость ищет официанта.*Следующий урок ждёт: «3 главных принципа»'
  chk "кнопки: ответы А, Б, В и «Разминка» с «Продолжить урок»" "$AB" '"callback_data": "qd:[0-9]+:0".*"callback_data": "qd:[0-9]+:2".*"text": "Разминка".*go=warmup.*"text": "Продолжить урок".*go=lesson_s1-2'
  chk "вопрос Анны отмечен отправленным, шапка и хвост запомнены" "$(Q "select (sent_day is not null)::text || '|' || (chat_id = 111)::text || '|' || (head like 'Через час смена%')::text || '|' || (tail like 'Следующий урок%')::text from sa_qday where emp_id = '$ANNA' and k = 'a1'")" '^true\|true\|true\|true$'
  chk "отметки дня: warmup, qday, learn_week" "$(Q "select string_agg(kind, ',' order by kind) from tg_sent where emp_id = '$ANNA'")" '^learn_week,qday,warmup$'
  chk "Илье (свой час) — напоминание как раньше, без вопроса" "$(Q "select body::text from net.sent_log where body->>'chat_id' = '222'")" '"text": "Через час смена[^"]*".*"Разминка"'
  nchk "в напоминании Ильи нет кнопок ответа" "$(Q "select body::text from net.sent_log where body->>'chat_id' = '222'")" 'qd:'
  chk "повторный запуск — ничего нового" "$(Q "select jsonb_array_length(_sa_warmup_due(true)); select count(*) from net.sent_log")" ' 2$'
  chk "в 12:05 Анне второй вопрос не уходит" "$(Q "select coalesce(_sa_qday_at(true, '$NOON'::timestamptz)::text, '')")" '^\[\]$'

  # ── 5. Ответ кнопкой: итог дописан, строки о смене и уроке на месте, кнопки — «Разобрать ошибку», «Разминка», «Продолжить урок»
  QID=$(Q "select id from sa_qday where emp_id = '$ANNA' and k = 'a1'")
  $P -c "delete from net.sent_log" >/dev/null
  R=$(Q "select _sa_tg_update_core('sec', '{\"callback_query\": {\"id\": \"cb1\", \"from\": {\"id\": 111}, \"data\": \"qd:$QID:0\", \"message\": {\"chat\": {\"id\": 111}, \"message_id\": 5}}}')")
  chk "ответ засчитан как неверный" "$R" '"correct": false'
  ED=$(Q "select body::text from net.sent_log where url like '%editMessageText'")
  chk "после ответа: смена, вопрос, итог, урок" "$(Q "select body->>'text' from net.sent_log where url like '%editMessageText'")" 'Через час смена.*Вопрос дня.*Твой ответ: А\. Верный: Б\..*Вопрос ждёт в «Работе над ошибками»\..*Следующий урок ждёт'
  chk "кнопки после ответа" "$ED" '"text": "Разобрать ошибку".*go=mistakes.*"text": "Разминка".*"text": "Продолжить урок"'
  nchk "кнопок ответа больше нет" "$ED" 'qd:'
fi

# ── 6. Обычный вопрос дня (без шапки) — ответ как раньше
$P -c "delete from net.sent_log" >/dev/null
IQ=$(Q "select id from sa_qday where emp_id = '$ILYA' and k = 'i1'")
R2=$(Q "select _sa_tg_update_core('sec', '{\"callback_query\": {\"id\": \"cb2\", \"from\": {\"id\": 222}, \"data\": \"qd:$IQ:0\", \"message\": {\"chat\": {\"id\": 222}, \"message_id\": 7}}}')")
chk "Илья ответил верно" "$R2" '"correct": true'
chk "итог Ильи начинается с вопроса, кнопка «Открыть академию»" "$(Q "select body::text from net.sent_log where url like '%editMessageText'")" '"text": "Вопрос дня.*Верно\..*"Открыть академию"'

# ── 7. «Напомнить» в «Утре руководителя» — к следующему уроку
$P -c "delete from net.sent_log; delete from tg_sent where kind = 'learn_nudge'" >/dev/null
chk "Мария напоминает Анне: ушло" "$(Q "select morning_nudge('$TM', '$ANNA')")" '"sent": true.*"lesson": true|"lesson": true.*"sent": true'
chk "текст и кнопка — к уроку" "$(Q "select body::text from net.sent_log where body->>'chat_id' = '111'")" 'напоминает про учёбу\. Следующий урок ждёт: «3 главных принципа».*Продолжить урок.*go=lesson_s1-2'
chk "второй раз за день — уже" "$(Q "select morning_nudge('$TM', '$ANNA')->>'error'")" '^already$'
chk "без копии данных — как раньше, разминка" "$(Q "delete from tg_sent where kind = 'learn_nudge'; delete from emp_learning where emp_id = '$ANNA'; delete from net.sent_log; select morning_nudge('$TM', '$ANNA'); select body::text from net.sent_log")" 'напоминает про разминку.*go=warmup'
chk "Анна не может напоминать (не руководитель)" "$(Q "select morning_nudge('$TA', '$ILYA')->>'error'")" '^forbidden$'

# ── 8. confirm_skill — только с живой сессией
chk "confirm_skill без сессии — auth" "$(Q "select confirm_skill('$TM' || 'x', 'seasonal', 'sk1', 'Навык', 'Мария', current_date)->>'error'")" '^auth$'
chk "confirm_skill с выдуманным токеном ничего не пишет" "$(Q "select confirm_skill('00000000-0000-0000-0000-000000000000', 'seasonal', 'sk1', 'Навык', 'Мария', current_date)->>'ok'; select count(*) from skill_confirmations")" '^false 0$'
chk "confirm_skill с сессией — ok" "$(Q "select confirm_skill('$TA', 'seasonal', 'sk1', 'Навык', 'Мария', current_date)->>'ok'; select count(*) from skill_confirmations")" '^true 1$'

# ── 8б. Настройки сообщений знают, что вопрос дня едет с напоминанием
chk "notify_prefs: qday_ride" "$(Q "select notify_prefs('$TA')->>'qday_ride'")" '^true$'

# ── 9. Права: служебное закрыто, клиентское открыто
chk "anon не вызывает _sa_day_send" "$(Q "set role anon; select _sa_day_send('x', 1, 'Тест', current_date, 'текст')")" 'permission denied'
chk "anon не вызывает _sa_learn_line" "$(Q "set role anon; select _sa_learn_line('x', current_date)")" 'permission denied'
chk "anon вызывает morning_nudge" "$(Q "set role anon; select morning_nudge('bad', 'x')->>'error'")" '^auth$'

# ── 10. Повторный запуск этапа 81 — без ошибок и без двойной правки
RR=$($P -v ON_ERROR_STOP=1 -f "$SRC/supabase-stage81-day-message.sql" 2>&1); rc=$?
chk "этап 81 повторно — без ошибок" "$rc" '^0$'
chk "этап 81 повторно — итог «да · да»" "$RR" 'да · итог ответа с шапкой: да'
chk "в напоминании одна отправка через _sa_day_send" "$(Q "select (length(prosrc) - length(replace(prosrc, '_sa_day_send', ''))) / length('_sa_day_send') from pg_proc where proname = '_sa_warmup_due'")" '^1$'

echo "── итог: ✓ $pass, ✗ $fail"
[ "$fail" -eq 0 ]
