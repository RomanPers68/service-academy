#!/bin/bash
# Этап 77 (v227, Доп. 553): праздники в утренней сводке — как в графике.
# Поверх базы run25.sh: копия satest77; этап 77 раньше 72 — понятная ошибка; этапы 26, 31, 32, 34, 35, 36, 37, 38, 39,
# 40, 70, 72 → 77 дважды. _sa_mo_lvl: Старый Новый год, 14 февраля и 31 декабря — пик при «праздники считаем пиком»;
# _sa_mo_need: по дням недели праздник не в пиковый день недели — как самый загруженный день недели.
# Нужен psql; сервер — PGHOST (по умолчанию /tmp/pgsock) и PGPORT (5433), пользователь postgres.
#   bash run25.sh && bash test77.sh
set -u
HERE=$(cd "$(dirname "$0")" && pwd)
SRC=${SA_SRC:-$HERE/../../../supabase}
PGH=${PGHOST:-/tmp/pgsock}; PGP=${PGPORT:-5433}
DB=satest77
P0="psql -h $PGH -p $PGP -U postgres -v ON_ERROR_STOP=1 -q"
$P0 -d postgres -c "drop database if exists $DB" -c "create database $DB template satest25" >/dev/null || { echo "нет базы satest25 — сначала run25.sh"; exit 1; }
PRE="supabase-stage26-mastery.sql supabase-stage31-qday.sql supabase-stage32-briefing.sql supabase-stage34-guest-thanks.sql supabase-stage35-seating.sql supabase-stage36-comfort.sql supabase-stage37-halls-qday.sql"
MID="supabase-stage38-chat.sql supabase-stage39-everyday.sql"
S40=supabase-stage40-morning.sql; S70=supabase-stage70-closed-days.sql; S72=supabase-stage72-need-by-dow.sql; S77=supabase-stage77-holidays.sql
D=$(mktemp -d); for f in $PRE $MID $S40 $S70 $S72 $S77; do cp "$SRC/$f" "$D/"; done; chmod -R a+r "$D"
RC=0; OUT77=""
run() { out=$($P0 -d $DB -f "$D/$1" 2>&1); rc=$?; RC=$((RC + rc)); echo "── $1 (rc=$rc)"; echo "$out" | grep -iE "error|ошибк" | head -3; [ "$1" = $S77 ] && OUT77="$out"; }
for f in $PRE; do run $f; done
for f in $PRE; do run $f; done
$P0 -d $DB -c "create or replace function my_reset_at(p_token text) returns jsonb language plpgsql stable security definer set search_path to public as \$f\$ begin return jsonb_build_object('ok', true, 'reset_at', null); end \$f\$" \
  -c "create or replace function hr_quality_get(p_token text, p_restaurant text) returns json language plpgsql stable security definer set search_path to public as \$f\$ begin return json_build_object('ok', true, 'item', null); end \$f\$" >/dev/null
for f in $MID $S40 $S70; do run $f; done
NO72=$($P0 -d $DB -f "$D/$S77" 2>&1)
for f in $S72 $S77 $S77; do run $f; done
P="psql -h $PGH -p $PGP -U postgres -q -t -A -d $DB"
PP() { $P -c "$1" 2>&1 | tr '\n' ' ' | sed 's/[[:space:]]*$//'; }
pass=0; fail=0
chk() { local name="$1" got="$2" want="$3"; if printf '%s' "$got" | grep -qE -- "$want"; then echo "✓ $name"; pass=$((pass+1)); else echo "✗ $name — got: ${got:0:900}"; fail=$((fail+1)); fi; }

chk "этап 77 раньше этапа 72 — понятная ошибка" "$NO72" 'Сначала этапы 70 и 72'
chk "этапы 26–40, 70, 72 и 77 (дважды) — без ошибок" "$RC" '^0$'
chk "итог этапа" "$(echo "$OUT77" | grep -o 'Праздники в утренней сводке: .*' | tail -1 | sed 's/[[:space:]]*$//')" 'заведений, где праздник — пик: 0$'

# январь 2027: 1-е — пятница, 12-е — вторник, 13-е — среда (Старый Новый год), 14-е — четверг; 14 февраля — воскресенье
L() { PP "select _sa_mo_lvl(\$j\$$1\$j\$::jsonb, \$j\$${3:-{\}}\$j\$::jsonb, '$2'::date)"; }
CP='{"rules": {"peakDows": [4, 5], "holidayPeak": true}, "need": {"1": {"waiter": 2}, "3": {"waiter": 3}}}'
chk "Старый Новый год — пик; 14 февраля (вс) и 31 декабря (чт) — как обычно по неделе; обычная среда — обычный; Рождество — пик" \
  "$(L "$CP" 2027-01-13) $(L "$CP" 2027-02-14) $(L "$CP" 2026-12-31) $(L "$CP" 2027-01-20) $(L "$CP" 2027-01-07)" '^3 1 1 1 3$'
chk "без «праздники считаем пиком» — обычные дни" "$(L "$(echo "$CP" | sed 's/"holidayPeak": true/"holidayPeak": false/')" 2027-01-13)" '^1$'
chk "закрыто 31 декабря пометкой месяца — 0, своя пометка «обычный» на 13-е — 1" \
  "$(L "$CP" 2026-12-31 '{"31": {"closed": true}}') $(L "$(echo "$CP" | sed 's/}}}$/}}, "dates": {"2027-01-13": {"lvl": 1}}}/')" 2027-01-13)" '^0 1$'

N() { PP "select _sa_mo_need(\$j\$$1\$j\$::jsonb, '{}'::jsonb, '$2'::date)"; }
CW='{"rules": {"peakDows": [4, 5], "holidayPeak": true, "needMode": "dows"}, "need": {"3": {"waiter": 9}},
  "needDow": {"waiter": [3, 3, 3, 3, 4, 5, 3], "barback": [0, 0, 0, 0, 1, 1, 0], "bar": "x"}}'
chk "по дням недели: праздник 5 января (вторник) — как суббота: 5 официантов и барбек; обычный вторник 12-го — 3" \
  "$(N "$CW" 2027-01-05) | $(N "$CW" 2027-01-12)" '^\{"waiter": 5, "barback": 1\} \| \{"waiter": 3\}$'
chk "по дням недели: Старый Новый год (среда) — 5; праздник в пятницу (8 января) — своё число пятницы: 4" \
  "$(N "$CW" 2027-01-13) | $(N "$CW" 2027-01-08)" '^\{"waiter": 5, "barback": 1\} \| \{"waiter": 4, "barback": 1\}$'
chk "по дням недели без «праздники считаем пиком» — праздник как обычный день недели" \
  "$(N "$(echo "$CW" | sed 's/"holidayPeak": true/"holidayPeak": false/')" 2027-01-05)" '^\{"waiter": 3\}$'
chk "по типу дня — как раньше: праздник берёт пиковую потребность" \
  "$(N "$(echo "$CW" | sed 's/"needMode": "dows"/"needMode": "levels"/')" 2027-01-05)" '^\{"waiter": 9\}$'
chk "search_path у обеих функций закреплён" "$(PP "select string_agg(proname || ':' || coalesce(array_to_string(proconfig, ','), '-'), ' ' order by proname) from pg_proc where proname in ('_sa_mo_lvl', '_sa_mo_need')")" '^_sa_mo_lvl:search_path=public _sa_mo_need:search_path=public$'
chk "права: _sa_mo_lvl и _sa_mo_need закрыты от anon" "$(PP "select has_function_privilege('anon', '_sa_mo_lvl(jsonb, jsonb, date)', 'execute') || ' ' || has_function_privilege('anon', '_sa_mo_need(jsonb, jsonb, date)', 'execute')")" '^false false$'

echo; echo "Итого: ✓ $pass  ✗ $fail"
$P0 -d postgres -c "drop database if exists $DB" >/dev/null 2>&1
[ "$fail" -eq 0 ]
