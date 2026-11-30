#!/bin/bash
# Этап 80 (v229, Доп. 555): уведомление на телефоне — целиком и по строкам.
# Поверх базы run25.sh: копия satest80; этапы 26, 31, 32, 34–43, без этапа 48 — понятная ошибка; этап 48, этап 80
# дважды. _sa_push_text: строки остаются строками, вызов «… зовёт …: …» — заголовок и подробности, до 12 строк,
# 900 знаков и 2400 байт; ответ базы и lib/push-text.js (демо и проверки) совпадают на тех же текстах. Сообщение из чата
# (личное, ответ, «@все», фото с подписью) — боту и на телефон целиком, со своими строками (_sa_push_body; отправка —
# заглушка _sa_chat_pingk, пишет в t80_ping). Права.
# Нужен psql и node; сервер — PGHOST (по умолчанию /tmp/pgsock) и PGPORT (5433), пользователь postgres.
#   bash run25.sh && bash test80.sh
set -u
HERE=$(cd "$(dirname "$0")" && pwd)
ROOT=$(cd "$HERE/../../.." && pwd)
SRC=${SA_SRC:-$ROOT/supabase}
PGH=${PGHOST:-/tmp/pgsock}; PGP=${PGPORT:-5433}
DB=satest80
P0="psql -h $PGH -p $PGP -U postgres -v ON_ERROR_STOP=1 -q"
$P0 -d postgres -c "drop database if exists $DB" -c "create database $DB template satest25" >/dev/null 2>&1 || { echo "нет базы satest25 — сначала run25.sh"; exit 1; }
PRE="supabase-stage26-mastery.sql supabase-stage31-qday.sql supabase-stage32-briefing.sql supabase-stage34-guest-thanks.sql supabase-stage35-seating.sql supabase-stage36-comfort.sql supabase-stage37-halls-qday.sql"
MID="supabase-stage38-chat.sql supabase-stage39-everyday.sql supabase-stage40-morning.sql supabase-stage41-newbie.sql supabase-stage42-thanks.sql supabase-stage43-gain.sql"
S48=supabase-stage48-push.sql; S80=supabase-stage80-push-full.sql
D=$(mktemp -d); for f in $PRE $MID $S48 $S80; do cp "$SRC/$f" "$D/"; done; chmod -R a+r "$D"
RC=0; OUT80=""
run() { out=$($P0 -d $DB -f "$D/$1" 2>&1); rc=$?; RC=$((RC + rc)); echo "── $1 (rc=$rc)"; echo "$out" | grep -iE "error|ошибк" | head -3; [ "$1" = $S80 ] && OUT80="$out"; }
for f in $PRE $MID; do run $f; done
NO48=$($P0 -d $DB -f "$D/$S80" 2>&1)
for f in $S48 $S80 $S80; do run $f; done
P="psql -h $PGH -p $PGP -U postgres -q -t -A -d $DB"
PP() { $P -c "$1" 2>&1 | tr '\n' ' ' | sed 's/[[:space:]]*$//'; }
pass=0; fail=0
chk() { local name="$1" got="$2" want="$3"; if printf '%s' "$got" | grep -qE -- "$want"; then echo "✓ $name"; pass=$((pass+1)); else echo "✗ $name — got: ${got:0:900}"; fail=$((fail+1)); fi; }

chk "без этапа 48 — понятная ошибка" "$NO48" 'Сначала этап 48'
chk "этапы 48 и 80 (дважды) — без ошибок" "$RC" '^0$'
chk "итог этапа" "$(echo "$OUT80" | grep -o 'Уведомление целиком: .*' | tail -1 | sed 's/[[:space:]]*$//')" '^Уведомление целиком: «Мария зовёт тебя» / «К столу 5», строк в тексте: 3$'

# Ответ базы и lib/push-text.js — на тех же текстах; у части — и что должно выйти
PAR=$(DB=$DB PGH=$PGH PGP=$PGP ROOT=$ROOT node --input-type=module - <<'JS'
import { execFileSync } from "node:child_process";
const { pushTextOf, pushBody } = await import(process.env.ROOT + "/lib/push-text.js");
const sql = (txt) => {
  const b64 = Buffer.from(txt, "utf8").toString("base64");
  const out = execFileSync("psql", ["-h", process.env.PGH, "-p", process.env.PGP, "-U", "postgres", "-q", "-t", "-A", "-d", process.env.DB, "-c",
    `select coalesce(_sa_push_text(convert_from(decode('${b64}', 'base64'), 'UTF8'))::text, 'null')`]).toString().trim();
  return JSON.parse(out);
};
const same = (a, b) => JSON.stringify(a, a ? Object.keys(a).sort() : null) === JSON.stringify(b, b ? Object.keys(b).sort() : null);
const bytes = (s) => Buffer.byteLength(s, "utf8");
const lines = Array.from({ length: 15 }, (_, i) => "строка " + (i + 1));
const C = [
  ["вызов лично", "Мария зовёт тебя: к столу 5", (x) => x.t === "Мария зовёт тебя" && x.b === "К столу 5" && !x.m],
  ["вызов по должности", "Ольга зовёт официанта: гость ждёт", (x) => x.t === "Ольга зовёт официанта" && x.b === "Гость ждёт"],
  ["личное по строкам", "Анна С. пишет тебе:\nПервая строка\n\nВторая  строка", (x) => x.t === "Анна С." && x.b === "Первая строка\nВторая строка" && x.m],
  ["ответ в чате", "Пётр О. отвечает тебе в «Вся команда»:\nДа\nвозьму", (x) => x.t === "Вся команда" && x.b === "Пётр О. отвечает тебе: Да\nвозьму" && x.m],
  ["опоздание", "Дарья Л. опаздывает на 20 минут: будет в 12:20 (смена с 12:00).\n«автобус сломался»",
    (x) => x.t === "Дарья Л. опаздывает на 20 минут" && x.b === "Будет в 12:20, смена с 12:00\n«автобус сломался»"],
  ["HTML бота", "<b>Что дало обучение · октябрь</b>\nДва моря, Океан · 1–15 октября\n\n<b>Чему учились</b>\nУроков: 8, было 7",
    (x) => x.b === "Два моря, Океан · 1–15 октября\nЧему учились\nУроков: 8, было 7"],
  ["15 строк — 11 и «…»", "Итог дня\n" + lines.join("\n"), (x) => x.b.split("\n").length === 12 && x.b.endsWith("\n…") && x.b.startsWith("строка 1\n")],
  ["1200 знаков — до 900 по слову", "Заголовок\n" + "слово ".repeat(200), (x) => Array.from(x.b).length <= 900 && x.b.endsWith("слово…")],
  ["смайлы — не больше 2400 байт", "Заголовок\n" + "😀 ".repeat(700), (x) => bytes(x.b) <= 2400 && x.b.endsWith("…")],
  ["длинный заголовок — хвост в тексте", "Здесь приходят сообщения академии про разминку перед сменой, вопрос дня, лигу недели и чат смены, а уроки ждут в приложении\nВторая",
    (x) => Array.from(x.t).length <= 80 && x.b.startsWith("…") && x.b.endsWith("\nВторая")],
  ["короткая строка с двоеточием — как была", "Итог: всё", (x) => x.t === "Итог: всё" && x.b === ""],
  ["«Итог:» над текстом — без двоеточия", "Итог:\nвсё хорошо", (x) => x.t === "Итог" && x.b === "всё хорошо"],
  ["пусто", " \n <b></b> ", (x) => x === null],
];
for (const [name, txt, want] of C) {
  const s = sql(txt), j = pushTextOf(txt);
  const ok = same(s, j) && want(s);
  console.log((ok ? "✓ " : "✗ ") + "база = lib/push-text.js: " + name + (ok ? "" : " — база " + JSON.stringify(s).slice(0, 300) + " / приложение " + JSON.stringify(j).slice(0, 300)));
}
// текст сообщения из чата: _sa_push_body = pushBody
const body = (txt, n) => {
  const b64 = Buffer.from(txt, "utf8").toString("base64");
  return execFileSync("psql", ["-h", process.env.PGH, "-p", process.env.PGP, "-U", "postgres", "-q", "-t", "-A", "-d", process.env.DB, "-c",
    `select to_jsonb(_sa_push_body(convert_from(decode('${b64}', 'base64'), 'UTF8'), ${n}))::text`]).toString().trim();
};
for (const [name, txt, n] of [["строки и пробелы", "  Строка   1 \r\n\r\n Строка 2\t\tконец ", 900], ["длинное", "слово ".repeat(200), 900],
    ["пусто", " \n ", 900], ["неразрывный пробел остаётся", "\u00a0текст\u00a0", 50]]) {
  const s = JSON.parse(body(txt, n)), j = pushBody(txt, n);
  console.log((s === j ? "✓ " : "✗ ") + "база = lib/push-text.js: _sa_push_body, " + name + (s === j ? "" : " — " + JSON.stringify(s).slice(0, 200) + " / " + JSON.stringify(j).slice(0, 200)));
}
JS
)
echo "$PAR"
pass=$((pass + $(printf '%s\n' "$PAR" | grep -c '^✓'))); fail=$((fail + $(printf '%s\n' "$PAR" | grep -c '^✗')))
[ "$(printf '%s\n' "$PAR" | grep -c '^[✓✗]')" = 17 ] || { echo "✗ сверка не дошла до конца"; fail=$((fail+1)); }

# _sa_push_body: строки — строками, пустые — прочь, пробелы — по одному, длинное — по слову и «…»
chk "_sa_push_body: строки, пробелы, CRLF" "$(PP "select _sa_push_body(E'  Строка   1 \\r\\n\\r\\n Строка 2\\t\\tконец ', 900) = E'Строка 1\\nСтрока 2 конец'")" '^t$'
chk "_sa_push_body: 1000 знаков — 900 по слову; пусто и null — пустая строка" \
  "$(PP "select char_length(_sa_push_body(repeat('слово ', 200), 900)) <= 900, right(_sa_push_body(repeat('слово ', 200), 900), 6), _sa_push_body(E' \\n ', 900) = '', _sa_push_body(null, 900) = ''")" '^t\|слово…\|t\|t$'

# чат: отправку бота подменяем записью (что и кому ушло бы)
$P -c "create table if not exists t80_ping (id serial, emp text, txt text);
create or replace function _sa_tg_ready() returns boolean language sql as \$\$ select true \$\$;
create or replace function _sa_chat_pingk(ch sa_chats, p_to text, p_text text, p_msg bigint, p_acts jsonb, p_force boolean default false)
returns boolean language plpgsql security definer set search_path to public as \$\$
begin insert into t80_ping (emp, txt) values (p_to, p_text); return true; end; \$\$;" >/dev/null 2>&1
MARIA=10000000-0000-0000-0000-0000000000a2; ANNA=10000000-0000-0000-0000-0000000000a4
AEMP=$(PP "select employee_id from sessions where token = '$ANNA'")
DM=$(PP "select (chat_dm('$MARIA', '$AEMP')->'chat'->>'id')")
PP "select chat_list('$ANNA')" >/dev/null; PP "select chat_list('$MARIA')" >/dev/null
TEAM=$(PP "select id from sa_chats where restaurant = 'Два моря, Океан' and kind = 'team'")
PP "select chat_send('$MARIA', $DM, E'Завтра банкет на 40 гостей.\\nПриходи к 10:00\\n\\n  Форма — белая  ')" >/dev/null
chk "личное в три строки — у Анны три строки, а не одна" "$(PP "select replace(txt, chr(10), '/') from t80_ping where emp = '$AEMP' order by id desc limit 1")" \
  '^Мария Ким пишет тебе:/Завтра банкет на 40 гостей\./Приходи к 10:00/Форма — белая$'
PP "select chat_send('$MARIA', $DM, repeat('длинное сообщение ', 60))" >/dev/null
chk "длинное личное — целиком до 900 знаков, «…» в конце (раньше 300 и без «…»)" \
  "$(PP "select char_length(txt) > 600, char_length(txt) <= 925, right(txt, 1) from t80_ping where emp = '$AEMP' order by id desc limit 1")" '^t\|t\|…$'
Q1=$(PP "select (chat_send('$ANNA', $TEAM, 'Кто на кухне?')->'msg'->>'id')")
PP "select chat_send('$MARIA', $TEAM, E'Я на кухне\\nподойди', $Q1)" >/dev/null
chk "ответ в «Вся команда» — по строкам" "$(PP "select replace(txt, chr(10), '/') from t80_ping where emp = '$AEMP' order by id desc limit 1")" \
  '^Мария Ким отвечает тебе в «Вся команда»:/Я на кухне/подойди$'
PP "select chat_send('$MARIA', $TEAM, E'@все собрание в 15:00\\nв зале')" >/dev/null
chk "«@все» — по строкам" "$(PP "select replace(txt, chr(10), '/') from t80_ping where emp = '$AEMP' order by id desc limit 1")" \
  ' пишет всем в «Вся команда»:/@все собрание в 15:00/в зале$'
chk "текст уведомления из этого — заголовок «Вся команда», строки на месте" \
  "$(PP "select replace(_sa_push_text(txt)->>'b', chr(10), '/') || '|' || (_sa_push_text(txt)->>'t') from t80_ping where emp = '$AEMP' order by id desc limit 1")" \
  ' всем: @все собрание в 15:00/в зале\|Вся команда$'

chk "права: _sa_push_text закрыта от anon" "$($P -c "set role anon; select _sa_push_text('x')" 2>&1 | tr '\n' ' ')" 'permission denied'
chk "_sa_push_send берёт новую _sa_push_text (тот же текст в уведомлении)" \
  "$(PP "select position('_sa_push_text(p_text)' in pg_get_functiondef('public._sa_push_send(text[],text,text,jsonb)'::regprocedure)) > 0")" '^t$'
chk "права: _sa_push_body, _sa_chat_notify закрыты от anon" "$($P -c "set role anon; select _sa_push_body('x', 9)" 2>&1 | tr '\n' ' ')" 'permission denied'

echo
echo "Итого: $pass ✓, $fail ✗"
[ "$fail" = 0 ]
