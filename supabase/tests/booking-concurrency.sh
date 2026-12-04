#!/usr/bin/env bash
set -euo pipefail

database_url="${DATABASE_URL:-postgresql://postgres:postgres@127.0.0.1:54322/postgres}"
case "$database_url" in
  *@127.0.0.1:*|*@localhost:*|postgresql:///postgres) ;;
  *) echo "The concurrency test requires a local test database." >&2; exit 1 ;;
esac

read -r first_customer second_customer test_slot_id < <(
  psql "$database_url" -XqAt -v ON_ERROR_STOP=1 -F ' ' +    -c "SELECT gen_random_uuid(), gen_random_uuid(), gen_random_uuid()"
)
first_log=$(mktemp)
second_log=$(mktemp)

cleanup() {
  rm -f -- "$first_log" "$second_log"
  psql "$database_url" -Xq -v ON_ERROR_STOP=1 +    -v first="$first_customer" -v second="$second_customer" -v slot="$test_slot_id" <<'SQL'
DELETE FROM public.appointment_table WHERE appointment_user_id IN (:'first'::uuid, :'second'::uuid);
DELETE FROM public.user_table WHERE user_id IN (:'first'::uuid, :'second'::uuid);
DELETE FROM public.schedule_slot_table WHERE schedule_slot_id = :'slot'::uuid;
SQL
}
trap cleanup EXIT

psql "$database_url" -Xq -v ON_ERROR_STOP=1 +  -v first="$first_customer" -v second="$second_customer" -v slot="$test_slot_id" <<'SQL'
INSERT INTO public.user_table (user_id, user_first_name, user_last_name, user_email, user_phone_number, user_gender, user_birth_date)
SELECT id::uuid, 'Test', 'Customer', id || '@example.invalid', '0000000000', 'OTHER', '2000-01-01'
FROM (VALUES (:'first'), (:'second')) AS users(id);
INSERT INTO public.schedule_slot_table (schedule_slot_id, schedule_slot_day, schedule_slot_time)
VALUES (:'slot', upper(to_char((now() AT TIME ZONE 'Asia/Manila')::date + 9, 'FMDAY'))::public.day, '04:12:00');
SQL

book() {
  psql "$database_url" -XqAt -v ON_ERROR_STOP=1 -v customer="$1" <<'SQL'
BEGIN;
SELECT public.begin_booking_checkout(jsonb_build_object(
  'userId', :'customer', 'method', 'qrph', 'amount', 50761,
  'booking', jsonb_build_object('type', (SELECT service_type_label FROM public.service_type_table
    WHERE service_type_is_active AND NOT service_type_is_disabled LIMIT 1),
    'schedule', ((now() AT TIME ZONE 'Asia/Manila')::date + 9) + time '04:12:00',
    'isWithRemoval', false, 'isRemovalDoneByFadCri', false, 'isWithReconstruction', false)
));
SELECT pg_sleep(0.25);
COMMIT;
SQL
}

book "$first_customer" >"$first_log" 2>&1 &
first_pid=$!
book "$second_customer" >"$second_log" 2>&1 &
second_pid=$!

successes=0
if wait "$first_pid"; then successes=$((successes + 1)); fi
if wait "$second_pid"; then successes=$((successes + 1)); fi
if [[ $successes -ne 1 ]] || ! grep -q 'ERROR:  booking_slot_unavailable' "$first_log" "$second_log"; then
  cat "$first_log" "$second_log" >&2
  echo "Expected one successful transaction and one slot conflict." >&2
  exit 1
fi

count=$(psql "$database_url" -XqAt -v ON_ERROR_STOP=1 -v first="$first_customer" -v second="$second_customer" <<'SQL'
SELECT count(*) FROM public.appointment_table WHERE appointment_user_id IN (:'first'::uuid, :'second'::uuid);
SQL
)
[[ "$count" == 1 ]]
echo "Concurrent checkout requests produced one appointment."
