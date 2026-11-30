#!/bin/bash
# Этап 79 (v228, Доп. 554): журнал сбоев с телефонов.
# Поверх базы run25.sh: копия satest79; этап 79 дважды. fault_log_add — пачка от сотрудника (не больше 10, вид и текст
# обязательны, время телефона проверяется, 300 в сутки с человека), fault_log_list — склеенный список только
# владельцу, администратору и старшему, fault_log_clear — им же; таблица закрыта, функции — через токен.
# Нужен psql; сервер — PGHOST (по умолчанию /tmp/pgsock) и PGPORT (5433), пользователь postgres.
#   bash run25.sh && bash test79.sh
set -u
HERE=$(cd "$(dirname "$0")" && pwd)
SRC=${SA_SRC:-$HERE/../../../supabase}
PGH=${PGHOST:-/tmp/pgsock}; PGP=${PGPORT:-5433}
DB=satest79
P0="psql -h $PGH -p $PGP -U postgres -v ON_ERROR_STOP=1 -q"
$P0 -d postgres -c "drop database if exists $DB" -c "create database $DB template satest25" >/dev/null || { echo "нет базы satest25 — сначала run25.sh"; exit 1; }
S79=supabase-stage79-faults.sql
D=$(mktemp -d); cp "$SRC/$S79" "$D/"; chmod -R a+r "$D"
RC=0; OUT79=""
run() { out=$($P0 -d $DB -f "$D/$1" 2>&1); rc=$?; RC=$((RC + rc)); echo "── $1 (rc=$rc)"; echo "$out" | grep -iE "error|ошибк" | head -3; OUT79="$out"; }
run $S79; run $S79
P="psql -h $PGH -p $PGP -U postgres -q -t -A -d $DB"
PP() { $P -c "$1" 2>&1 | tr '\n' ' ' | sed 's/[[:space:]]*$//'; }
pass=0; fail=0
chk() { local name="$1" got="$2" want="$3"; if printf '%s' "$got" | grep -qE -- "$want"; then echo "✓ $name"; pass=$((pass+1)); else echo "✗ $name — got: ${got:0:900}"; fail=$((fail+1)); fi; }
OWN=10000000-0000-0000-0000-0000000000a1; SEN=10000000-0000-0000-0000-0000000000a2; MGR=10000000-0000-0000-0000-0000000000a3; WTR=10000000-0000-0000-0000-0000000000a4
NOW=$(date +%s)000

chk "этап 79 дважды — без ошибок" "$RC" '^0$'
chk "итог этапа" "$(echo "$OUT79" | grep -o 'Журнал сбоев: .*' | tail -1 | sed 's/[[:space:]]*$//')" 'записей: 0$'
ADD() { PP "select fault_log_add('$1', \$j\$$2\$j\$::jsonb)"; }
chk "без токена — auth; не массив — bad_request" "$(ADD '' '[]') | $(ADD $WTR '{}')" '^\{"ok": false, "error": "auth"\} \| \{"ok": false, "error": "bad_request"\}$'
chk "официант прислал 4: видео, фото, неизвестный вид и без текста — сохранено 2" \
  "$(ADD $WTR "[{\"kind\": \"video\", \"what\": \"Ролик из памяти телефона не пошёл\", \"detail\": \"host · взяли из сети\", \"at\": $NOW, \"last\": $NOW, \"cnt\": 3, \"dev\": \"iPhone · iOS 18.2 · ярлык\", \"build\": \"72a7b55\"},
    {\"kind\": \"photo\", \"what\": \"Фото не загрузилось\", \"detail\": \"/storage/v1/object/public/menu-photos/x.jpg\", \"at\": $NOW, \"dev\": \"Android 14 · Chrome\"},
    {\"kind\": \"evil\", \"what\": \"x\"}, {\"kind\": \"js\", \"what\": \"  \"}]")" '^\{"ok": true, "saved": 2\}$'
chk "менеджер — тот же сбой видео со своего iPhone; время из будущего — серверное" \
  "$(ADD $MGR "[{\"kind\": \"video\", \"what\": \"Ролик из памяти телефона не пошёл\", \"detail\": \"waiter\", \"at\": 99999999999999, \"cnt\": 1, \"dev\": \"iPhone · iOS 17.6 · Telegram\"}]") $(PP "select count(*) from sa_faults where first_at > now() + interval '1 minute'")" '"saved": 1\} 0$'
chk "пачка больше 10 — записано 10" "$(ADD $MGR "[$(for i in $(seq 1 12); do printf '{"kind": "net", "what": "Запрос к базе оборвался", "detail": "fn%s"},' $i; done | sed 's/,$//')]")" '"saved": 10\}$'
L() { PP "select fault_log_list('$1', ${2:-7})"; }
chk "список: официанту и менеджеру — forbidden; без токена — auth" "$(L $WTR) | $(L $MGR) | $(L '')" '"error": "forbidden".*\| .*"error": "forbidden".*\| .*"error": "auth"'
chk "владельцу: видео склеено — 4 раза у 2 человек, на двух телефонах; связь — 10 раз; всего 15" \
  "$(PP "select concat_ws(' ', (r->>'cnt'), (r->>'people'), jsonb_array_length(r->'devices'), (select (x->>'cnt') from jsonb_array_elements(l->'rows') x where x->>'kind' = 'net'), l->>'total')
     from (select fault_log_list('$OWN') l) q, jsonb_array_elements(l->'rows') r where r->>'kind' = 'video'")" '^4 2 2 10 15$'
chk "старшему тоже видно; дней — от 1 до 30" "$(PP "select (fault_log_list('$SEN', 90))->>'days', (fault_log_list('$SEN', 0))->>'days', (fault_log_list('$SEN'))->>'ok'")" '^30\|1\|true$'
chk "в строке видео — последняя версия сборки и заведение" "$(PP "select r->>'build', r->'restaurants'->>0 from jsonb_array_elements((fault_log_list('$OWN'))->'rows') r where r->>'kind' = 'video'")" '^\|Два моря, Океан$|^72a7b55\|Два моря, Океан$'
PP "update sa_faults set created_at = now() - interval '2 days' where kind = 'net'" >/dev/null
chk "за 1 день — без вчерашней связи" "$(PP "select (fault_log_list('$OWN', 1))->>'total'")" '^5$'
PP "insert into sa_faults (emp_id, kind, what, cnt, created_at) select '00000000-0000-0000-0000-0000000000a4', 'js', 'x' || g, 1, now() from generate_series(1, 300) g" >/dev/null
chk "300 в сутки с человека — дальше молча не пишем, ответ «ок»" "$(ADD $WTR '[{"kind": "js", "what": "ещё"}]')" '^\{"ok": true, "saved": 0\}$'
CLR="$(PP "select fault_log_clear('$WTR')->>'error', (fault_log_clear('$OWN'))->>'ok'")"
chk "очистить: официанту нельзя, владельцу — всё" "$CLR $(PP "select count(*) from sa_faults")" '^forbidden\|true 0$'
chk "права: таблица закрыта от anon, функции — через токен" \
  "$(PP "select has_table_privilege('anon', 'sa_faults', 'select') || ' ' || has_function_privilege('anon', 'fault_log_add(text, jsonb)', 'execute') || ' ' || has_function_privilege('anon', '_sa_fault_reader(jsonb)', 'execute')")" '^false true false$'

echo; echo "Итого: ✓ $pass  ✗ $fail"
$P0 -d postgres -c "drop database if exists $DB" >/dev/null 2>&1
[ "$fail" -eq 0 ]
