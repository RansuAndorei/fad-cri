BEGIN;

DO $$
BEGIN
  IF has_column_privilege('authenticated', 'public.user_table', 'user_role', 'INSERT')
    OR has_column_privilege('authenticated', 'public.user_table', 'user_role', 'UPDATE')
    OR has_table_privilege('anon', 'public.appointment_table', 'SELECT')
    OR has_table_privilege('authenticated', 'public.payment_table', 'UPDATE')
    OR has_function_privilege('authenticated', 'public.record_booking_payment(jsonb)', 'EXECUTE')
  THEN RAISE EXCEPTION 'Customer-facing roles have booking or payment privileges they should not have';
  END IF;
  IF EXISTS (SELECT 1 FROM storage.buckets
    WHERE id IN ('NAIL_INSPO', 'COMPLETED_NAILS', 'PAYMENT_RECEIPTS') AND public)
  THEN RAISE EXCEPTION 'Appointment and receipt image buckets are not private'; END IF;
END;
$$;

INSERT INTO public.user_table (user_id, user_first_name, user_last_name, user_email, user_phone_number, user_gender, user_birth_date)
VALUES
  ('00000000-0000-4000-8000-000000000101', 'Test', 'Customer', 'booking-fixture@example.invalid', '0000000000', 'OTHER', '2000-01-01'),
  ('00000000-0000-4000-8000-000000000102', 'Test', 'Neighbor', 'neighbor-fixture@example.invalid', '0000000000', 'OTHER', '2000-01-01');
INSERT INTO public.user_table (user_id, user_first_name, user_last_name, user_email, user_phone_number,
  user_gender, user_birth_date, user_role)
VALUES ('00000000-0000-4000-8000-000000000103', 'Test', 'Admin', 'admin-fixture@example.invalid',
  '0000000000', 'OTHER', '2000-01-01', 'ADMIN');

DO $$
DECLARE
  customer uuid := '00000000-0000-4000-8000-000000000101';
  other_customer uuid := '00000000-0000-4000-8000-000000000102';
  slot timestamp := ((now() AT TIME ZONE 'Asia/Manila')::date + 8) + time '04:13:00';
  service text := (SELECT service_type_label FROM public.service_type_table
    WHERE service_type_is_active AND NOT service_type_is_disabled LIMIT 1);
  booking jsonb := jsonb_build_object('type', service, 'schedule', slot, 'isWithRemoval', false,
    'isRemovalDoneByFadCri', false, 'isWithReconstruction', false);
  quote jsonb := jsonb_build_object('userId', customer, 'booking', booking, 'amount', 50761, 'method', 'qrph');
  first_checkout jsonb;
  second_checkout jsonb;
  payment_event jsonb;
  checkout_result jsonb;
  appointment_id_value uuid;
  first_payment_id uuid;
  second_payment_id uuid;
  cancellation jsonb;
  fee_checkout jsonb;
  fee_payment_id uuid;
  admin_slot timestamp := ((now() AT TIME ZONE 'Asia/Manila')::date + 100) + time '03:59:00';
BEGIN
  INSERT INTO public.schedule_slot_table (schedule_slot_day, schedule_slot_time)
  VALUES (upper(to_char(slot, 'FMDAY'))::public.day, slot::time),
    (upper(to_char(slot, 'FMDAY'))::public.day, (slot + interval '1 minute')::time);

  first_checkout := public.begin_booking_checkout(quote);
  appointment_id_value := (first_checkout->>'appointmentId')::uuid;
  first_payment_id := (first_checkout->>'paymentId')::uuid;
  IF first_checkout->>'kind' IS DISTINCT FROM 'create' THEN RAISE EXCEPTION 'Expected a new checkout: %', first_checkout; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.get_occupied_slots(slot, slot))
  THEN RAISE EXCEPTION 'The pending booking did not hold the slot'; END IF;

  checkout_result := public.begin_booking_checkout(
    jsonb_build_object('userId', other_customer, 'appointmentId', appointment_id_value, 'amount', 50761, 'method', 'qrph'));
  IF checkout_result->>'kind' IS DISTINCT FROM 'not_found'
  THEN RAISE EXCEPTION 'Checkout returned an appointment owned by another customer'; END IF;

  UPDATE public.payment_table SET payment_intent_id = 'pi_booking_test',
    payment_checkout_id = 'cs_booking_test', payment_checkout_url = 'https://checkout.paymongo.com/example'
  WHERE payment_id = first_payment_id;
  checkout_result := public.begin_booking_checkout(
    jsonb_build_object('userId', customer, 'appointmentId', appointment_id_value, 'amount', 50761, 'method', 'qrph'));
  IF checkout_result->>'kind' IS DISTINCT FROM 'resume'
  THEN RAISE EXCEPTION 'The active checkout was not reused'; END IF;

  payment_event := jsonb_build_object('kind', 'paid', 'intentId', 'pi_booking_test', 'paymentId', 'pay_booking_test',
    'checkoutId', 'cs_booking_test', 'paidAt', clock_timestamp(), 'amount', 50761, 'currency', 'PHP');
  checkout_result := public.record_booking_payment(payment_event);
  IF checkout_result->>'kind' IS DISTINCT FROM 'recorded' OR NOT EXISTS (
    SELECT 1 FROM public.appointment_table WHERE appointment_id = appointment_id_value AND appointment_status = 'SCHEDULED'
  ) THEN RAISE EXCEPTION 'The verified payment did not confirm the appointment: %', checkout_result; END IF;
  PERFORM public.record_booking_payment(payment_event);
  PERFORM public.record_booking_payment(payment_event || jsonb_build_object('kind', 'failed'));
  IF (SELECT count(*) FROM public.booking_notification WHERE payment_id = first_payment_id) <> 1
    OR NOT EXISTS (SELECT 1 FROM public.payment_table WHERE payment_id = first_payment_id AND payment_status = 'PAID')
  THEN RAISE EXCEPTION 'Redelivery changed the paid state or duplicated the notification'; END IF;

  second_checkout := public.begin_booking_checkout(quote || jsonb_build_object('booking',
    booking || jsonb_build_object('schedule', slot + interval '1 minute')));
  second_payment_id := (second_checkout->>'paymentId')::uuid;
  UPDATE public.payment_table SET payment_intent_id = 'pi_late_booking_test' WHERE payment_id = second_payment_id;
  UPDATE public.appointment_table SET appointment_hold_until = clock_timestamp() - interval '1 second'
  WHERE appointment_id = (second_checkout->>'appointmentId')::uuid;
  PERFORM public.record_booking_payment(payment_event || jsonb_build_object(
    'intentId', 'pi_late_booking_test', 'paymentId', 'pay_late_booking_test', 'checkoutId', NULL,
    'paidAt', clock_timestamp()));
  IF NOT EXISTS (
    SELECT 1 FROM public.payment_table p JOIN public.appointment_table a ON a.appointment_id = p.payment_appointment_id
    WHERE p.payment_id = second_payment_id AND p.payment_status = 'PAID' AND p.payment_review_reason IS NOT NULL
      AND a.appointment_status = 'PENDING'
  ) THEN RAISE EXCEPTION 'Late payment did not go to manual review'; END IF;

  cancellation := public.begin_booking_checkout(quote || jsonb_build_object('booking',
    booking || jsonb_build_object('schedule', slot + interval '1 minute')));
  UPDATE public.payment_table SET payment_checkout_id = 'cs_cancel_booking_test'
  WHERE payment_id = (cancellation->>'paymentId')::uuid;
  checkout_result := public.begin_booking_checkout(jsonb_build_object('userId', customer,
    'appointmentId', cancellation->>'appointmentId', 'cancelOnly', true));
  IF checkout_result->>'checkoutId' IS DISTINCT FROM 'cs_cancel_booking_test'
  THEN RAISE EXCEPTION 'Local cancellation must wait for provider expiration'; END IF;
  checkout_result := public.begin_booking_checkout(jsonb_build_object('userId', customer,
    'appointmentId', cancellation->>'appointmentId', 'cancelOnly', true, 'expiredCheckoutId', 'cs_cancel_booking_test'));
  IF checkout_result->>'kind' IS DISTINCT FROM 'cancelled'
    OR EXISTS (SELECT 1 FROM public.get_occupied_slots(slot + interval '1 minute', slot + interval '1 minute'))
  THEN RAISE EXCEPTION 'Cancellation did not release the hold'; END IF;

  fee_checkout := public.begin_booking_checkout(quote || jsonb_build_object('amount', 50000,
    'booking', booking || jsonb_build_object('schedule', slot + interval '1 minute')));
  fee_payment_id := (fee_checkout->>'paymentId')::uuid;
  UPDATE public.payment_table SET payment_checkout_id = 'cs_fee_test', payment_expected_net_amount = 50000
  WHERE payment_id = fee_payment_id;
  payment_event := jsonb_build_object('kind', 'paid', 'checkoutId', 'cs_fee_test',
    'paymentId', 'pay_fee_test', 'paidAt', clock_timestamp(), 'amount', 50762, 'currency', 'PHP');

  checkout_result := public.record_booking_payment(payment_event);
  IF checkout_result->>'kind' IS DISTINCT FROM 'mismatch'
    OR public.record_booking_payment(payment_event || jsonb_build_object('netAmount', 49999))->>'kind'
      IS DISTINCT FROM 'mismatch'
  THEN RAISE EXCEPTION 'A missing or incorrect net amount was accepted'; END IF;

  payment_event := payment_event || jsonb_build_object('netAmount', 50000);
  checkout_result := public.record_booking_payment(payment_event);
  IF checkout_result->>'kind' IS DISTINCT FROM 'recorded' OR NOT EXISTS (
    SELECT 1 FROM public.payment_table p JOIN public.appointment_table a ON a.appointment_id = p.payment_appointment_id
    WHERE p.payment_id = fee_payment_id AND p.payment_status = 'PAID' AND p.payment_amount = 50762
      AND p.payment_expected_net_amount = 50000 AND a.appointment_status = 'SCHEDULED'
  ) THEN RAISE EXCEPTION 'PayMongo gross and net were not recorded correctly'; END IF;
  PERFORM public.record_booking_payment(payment_event);
  IF (SELECT count(*) FROM public.booking_notification WHERE payment_id = fee_payment_id) <> 1
  THEN RAISE EXCEPTION 'Checkout v2 redelivery duplicated the notification'; END IF;

  INSERT INTO public.schedule_slot_table (schedule_slot_day, schedule_slot_time)
  VALUES (upper(to_char(admin_slot, 'FMDAY'))::public.day, admin_slot::time);
  PERFORM set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000103', true);
  PERFORM public.reschedule_appointment(appointment_id_value, admin_slot);
  IF NOT EXISTS (SELECT 1 FROM public.appointment_table WHERE appointment_id = appointment_id_value
    AND appointment_schedule = admin_slot AND appointment_status = 'SCHEDULED' AND NOT appointment_is_rescheduled)
  THEN RAISE EXCEPTION 'Admin rescheduling did not preserve the confirmed appointment'; END IF;
END;
$$;

DO $$
DECLARE
  customer uuid := '00000000-0000-4000-8000-000000000101';
  other_customer uuid := '00000000-0000-4000-8000-000000000102';
  admin uuid := '00000000-0000-4000-8000-000000000103';
  slot timestamp := ((now() AT TIME ZONE 'Asia/Manila')::date + 9) + time '04:21:00';
  service text := (SELECT service_type_label FROM public.service_type_table
    WHERE service_type_is_active AND NOT service_type_is_disabled LIMIT 1);
  booking jsonb := jsonb_build_object('type', service, 'schedule', slot, 'isWithRemoval', false,
    'isRemovalDoneByFadCri', false, 'isWithReconstruction', false);
  quote jsonb := jsonb_build_object('userId', customer, 'booking', booking, 'amount', 50000,
    'method', 'manual_transfer');
  checkout jsonb;
  retry jsonb;
  manual_payment uuid;
  duplicate_payment uuid;
  legacy_payment uuid;
  late_payment uuid;
  manual_appointment uuid;
  late_appointment uuid;
  result text;
BEGIN
  INSERT INTO public.schedule_slot_table (schedule_slot_day, schedule_slot_time)
  SELECT upper(to_char(slot, 'FMDAY'))::public.day, (slot + make_interval(mins => offset_minutes))::time
  FROM generate_series(0, 2) AS offsets(offset_minutes);

  checkout := public.begin_booking_checkout(quote);
  manual_payment := (checkout->>'paymentId')::uuid;
  manual_appointment := (checkout->>'appointmentId')::uuid;
  IF checkout->>'kind' IS DISTINCT FROM 'create'
    OR NOT EXISTS (SELECT 1 FROM public.appointment_table WHERE appointment_id = manual_appointment
      AND appointment_hold_until > clock_timestamp() + interval '29 minutes')
  THEN RAISE EXCEPTION 'Manual checkout did not hold the slot'; END IF;

  PERFORM set_config('request.jwt.claim.sub', other_customer::text, true);
  IF public.process_manual_transfer(manual_payment, 'submit') IS DISTINCT FROM 'not_found'
  THEN RAISE EXCEPTION 'Another customer submitted a receipt'; END IF;
  SET LOCAL ROLE authenticated;
  BEGIN
    INSERT INTO storage.objects (bucket_id, name)
    VALUES ('PAYMENT_RECEIPTS', other_customer::text || '/' || manual_payment::text);
    RAISE EXCEPTION 'Another customer uploaded a receipt';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
  RESET ROLE;

  PERFORM set_config('request.jwt.claim.sub', customer::text, true);
  IF public.process_manual_transfer(manual_payment, 'submit', 'BANK-12345') IS DISTINCT FROM 'invalid_receipt'
  THEN RAISE EXCEPTION 'A text reference or a missing image was accepted'; END IF;

  SET LOCAL ROLE authenticated;
  INSERT INTO storage.objects (bucket_id, name)
  VALUES ('PAYMENT_RECEIPTS', customer::text || '/' || manual_payment::text);
  IF EXISTS (SELECT 1 FROM storage.objects WHERE bucket_id = 'PAYMENT_RECEIPTS')
  THEN RAISE EXCEPTION 'Customer can read a private payment receipt'; END IF;
  RESET ROLE;

  result := public.process_manual_transfer(manual_payment, 'submit');
  IF result IS DISTINCT FROM 'submitted'
    OR public.process_manual_transfer(manual_payment, 'approve') IS DISTINCT FROM 'forbidden'
    OR NOT EXISTS (SELECT 1 FROM public.appointment_table WHERE appointment_id = manual_appointment
      AND appointment_status = 'PENDING' AND appointment_hold_until > clock_timestamp() + interval '23 hours')
  THEN RAISE EXCEPTION 'A receipt should extend the hold without confirming the appointment'; END IF;

  retry := jsonb_build_object('userId', customer, 'appointmentId', manual_appointment, 'method', 'qrph', 'amount', 50000);
  IF public.begin_booking_checkout(retry)->>'kind' IS DISTINCT FROM 'manual'
    OR public.begin_booking_checkout(retry || '{"cancelOnly":true}')->>'kind' IS DISTINCT FROM 'manual_under_review'
  THEN RAISE EXCEPTION 'Switching back to hosted checkout displaced a submitted manual transfer'; END IF;

  PERFORM set_config('request.jwt.claim.sub', admin::text, true);
  SET LOCAL ROLE authenticated;
  IF NOT EXISTS (SELECT 1 FROM storage.objects
    WHERE bucket_id = 'PAYMENT_RECEIPTS' AND name = customer::text || '/' || manual_payment::text)
  THEN RAISE EXCEPTION 'Admin cannot read the submitted receipt'; END IF;
  RESET ROLE;

  IF public.process_manual_transfer(manual_payment, 'approve') IS DISTINCT FROM 'invalid_reference'
  THEN RAISE EXCEPTION 'A receipt was approved without a verified reference'; END IF;
  result := public.process_manual_transfer(manual_payment, 'approve', 'bank-12345');
  IF result IS DISTINCT FROM 'approved'
    OR NOT EXISTS (SELECT 1 FROM public.appointment_table WHERE appointment_id = manual_appointment
      AND appointment_status = 'SCHEDULED' AND appointment_hold_until IS NULL)
  THEN RAISE EXCEPTION 'Admin verification did not confirm the manual booking'; END IF;

  checkout := public.begin_booking_checkout(quote || jsonb_build_object('booking',
    booking || jsonb_build_object('schedule', slot + interval '1 minute')));
  duplicate_payment := (checkout->>'paymentId')::uuid;
  INSERT INTO storage.objects (bucket_id, name)
  VALUES ('PAYMENT_RECEIPTS', customer::text || '/' || duplicate_payment::text);
  PERFORM set_config('request.jwt.claim.sub', customer::text, true);
  PERFORM public.process_manual_transfer(duplicate_payment, 'submit');
  PERFORM set_config('request.jwt.claim.sub', admin::text, true);
  IF public.process_manual_transfer(duplicate_payment, 'approve', 'BANK-12345') IS DISTINCT FROM 'duplicate_reference'
  THEN RAISE EXCEPTION 'A previously credited reference was credited again'; END IF;
  result := public.process_manual_transfer(duplicate_payment, 'reject');
  IF result IS DISTINCT FROM 'rejected'
    OR EXISTS (SELECT 1 FROM public.get_occupied_slots(slot + interval '1 minute', slot + interval '1 minute'))
  THEN RAISE EXCEPTION 'Duplicate reference was credited or rejection did not release the slot'; END IF;

  checkout := public.begin_booking_checkout(quote || jsonb_build_object('booking',
    booking || jsonb_build_object('schedule', slot + interval '1 minute')));
  legacy_payment := (checkout->>'paymentId')::uuid;
  UPDATE public.payment_table SET payment_external_id = 'BANK-23456' WHERE payment_id = legacy_payment;
  IF public.process_manual_transfer(legacy_payment, 'approve') IS DISTINCT FROM 'approved'
  THEN RAISE EXCEPTION 'A previously submitted text reference can no longer be verified'; END IF;

  checkout := public.begin_booking_checkout(quote || jsonb_build_object('booking',
    booking || jsonb_build_object('schedule', slot + interval '2 minutes')));
  late_payment := (checkout->>'paymentId')::uuid;
  late_appointment := (checkout->>'appointmentId')::uuid;
  UPDATE public.appointment_table SET appointment_hold_until = clock_timestamp() - interval '1 minute'
  WHERE appointment_id = late_appointment;
  INSERT INTO public.blocked_schedule_table (blocked_schedule_date, blocked_schedule_time)
  VALUES (slot::date, (slot + interval '2 minutes')::time);
  INSERT INTO storage.objects (bucket_id, name)
  VALUES ('PAYMENT_RECEIPTS', customer::text || '/' || late_payment::text);
  PERFORM set_config('request.jwt.claim.sub', customer::text, true);
  IF public.process_manual_transfer(late_payment, 'submit') IS DISTINCT FROM 'submitted'
  THEN RAISE EXCEPTION 'A late receipt could not be submitted'; END IF;
  PERFORM set_config('request.jwt.claim.sub', admin::text, true);
  result := public.process_manual_transfer(late_payment, 'approve', 'BANK-67890');
  IF result IS DISTINCT FROM 'needs_resolution'
    OR NOT EXISTS (SELECT 1 FROM public.payment_table p
      JOIN public.appointment_table a ON a.appointment_id = p.payment_appointment_id
      WHERE p.payment_id = late_payment AND p.payment_status = 'PAID'
        AND p.payment_review_reason IS NOT NULL AND a.appointment_status = 'PENDING')
  THEN RAISE EXCEPTION 'A late transfer confirmed a blocked slot or was not recorded'; END IF;
END;
$$;

SELECT set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000102', true);
SET LOCAL ROLE authenticated;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.appointment_table) THEN
    RAISE EXCEPTION 'The customer can see another customer''s appointment row';
  END IF;
END;
$$;
ROLLBACK;
