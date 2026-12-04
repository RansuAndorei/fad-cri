-- Keep the bank reference in payment_external_id, scoped to the manual transfer method.
-- Duplicate claims can be reviewed independently, but only one can be credited.
CREATE UNIQUE INDEX payment_verified_bank_reference ON public.payment_table (payment_external_id)
  WHERE payment_method = 'manual_transfer' AND payment_status = 'PAID';

-- Clearing a hold does not claim a slot, even when that slot has become blocked.
CREATE OR REPLACE FUNCTION public.guard_appointment_slot()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  validate_hours boolean;
BEGIN
  PERFORM pg_advisory_xact_lock(63105, 1);
  IF NEW.appointment_is_disabled OR NEW.appointment_status IN ('CANCELLED', 'COMPLETED') THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.appointment_status = 'PENDING' THEN
      NEW.appointment_hold_until := clock_timestamp() + interval '5 minutes';
    END IF;
    validate_hours := true;
  ELSE
    validate_hours := NEW.appointment_schedule <> OLD.appointment_schedule
      OR (NEW.appointment_status = 'PENDING' AND NEW.appointment_hold_until IS NOT NULL
        AND NEW.appointment_hold_until > clock_timestamp());
    IF NOT validate_hours AND NEW.appointment_status = OLD.appointment_status
      AND NEW.appointment_is_disabled = OLD.appointment_is_disabled
    THEN RETURN NEW;
    END IF;
  END IF;

  IF NOT public.booking_slot_is_open(NEW.appointment_schedule, NEW.appointment_id, validate_hours,
    NEW.appointment_status = 'PENDING') THEN
    RAISE EXCEPTION USING ERRCODE = 'P0001', MESSAGE = 'booking_slot_unavailable';
  END IF;
  IF TG_OP = 'INSERT' OR NEW.appointment_schedule <> OLD.appointment_schedule THEN
    SELECT schedule_slot_note INTO NEW.appointment_schedule_note FROM public.schedule_slot_table
    WHERE schedule_slot_day::text = upper(to_char(NEW.appointment_schedule, 'FMDAY'))
      AND schedule_slot_time = NEW.appointment_schedule::time;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.begin_booking_checkout(input_data jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  customer_id uuid := (input_data->>'userId')::uuid;
  requested_id uuid := (input_data->>'appointmentId')::uuid;
  expired_checkout_id text := input_data->>'expiredCheckoutId';
  cancel_only boolean := coalesce((input_data->>'cancelOnly')::boolean, false);
  manual_transfer boolean := coalesce(input_data->>'method' = 'manual_transfer', false);
  booking jsonb := input_data->'booking';
  image jsonb := booking->'inspoData';
  appointment public.appointment_table%ROWTYPE;
  previous_payment public.payment_table%ROWTYPE;
  provider_payment public.payment_table%ROWTYPE;
  new_payment_id uuid;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.user_table
    WHERE user_id = customer_id AND user_role = 'MEMBER' AND NOT user_is_disabled)
  THEN RETURN jsonb_build_object('kind', 'forbidden');
  END IF;

  IF requested_id IS NULL THEN
    IF NOT EXISTS (SELECT 1 FROM public.service_type_table
      WHERE service_type_label = booking->>'type' AND service_type_is_active
        AND NOT service_type_is_disabled)
    THEN RETURN jsonb_build_object('kind', 'invalid_service');
    END IF;
    IF image IS NOT NULL AND image <> 'null'::jsonb AND NOT EXISTS (
      SELECT 1 FROM storage.objects
      WHERE bucket_id = 'NAIL_INSPO' AND name = image->>'attachment_path'
        AND split_part(name, '/', 1) = customer_id::text AND image->>'attachment_bucket' = bucket_id
    ) THEN RETURN jsonb_build_object('kind', 'invalid_image');
    END IF;
    requested_id := public.insert_appointment(booking || jsonb_build_object('userId', customer_id));
  END IF;

  SELECT * INTO appointment FROM public.appointment_table
  WHERE appointment_id = requested_id AND appointment_user_id = customer_id AND NOT appointment_is_disabled
  FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('kind', 'not_found'); END IF;
  IF appointment.appointment_status <> 'PENDING' OR EXISTS (
    SELECT 1 FROM public.payment_table WHERE payment_appointment_id = requested_id AND payment_status = 'PAID'
  ) THEN RETURN jsonb_build_object('kind', 'unavailable'); END IF;
  PERFORM pg_advisory_xact_lock(63105, 1);

  IF expired_checkout_id IS NOT NULL THEN
    UPDATE public.payment_table SET payment_status = 'CANCELLED', payment_date_updated = clock_timestamp(),
      payment_checkout_expired_at = clock_timestamp()
    WHERE payment_appointment_id = requested_id AND payment_checkout_id = expired_checkout_id
      AND payment_status <> 'PAID' AND payment_checkout_expired_at IS NULL;
  END IF;
  SELECT * INTO previous_payment FROM public.payment_table WHERE payment_appointment_id = requested_id
  ORDER BY payment_date_created DESC, payment_id DESC LIMIT 1;
  IF previous_payment.payment_method = 'manual_transfer' AND previous_payment.payment_status = 'PENDING' THEN
    IF NOT cancel_only THEN
      RETURN jsonb_build_object('kind', 'manual', 'appointmentId', requested_id);
    END IF;
    IF previous_payment.payment_external_id IS NOT NULL THEN
      RETURN jsonb_build_object('kind', 'manual_under_review');
    END IF;
    UPDATE public.payment_table SET payment_status = 'CANCELLED', payment_date_updated = clock_timestamp()
    WHERE payment_id = previous_payment.payment_id;
    UPDATE public.appointment_table SET appointment_hold_until = NULL WHERE appointment_id = requested_id;
    RETURN jsonb_build_object('kind', 'cancelled');
  END IF;

  SELECT * INTO provider_payment FROM public.payment_table WHERE payment_appointment_id = requested_id
    AND payment_checkout_id IS NOT NULL AND payment_checkout_expired_at IS NULL
    ORDER BY payment_date_created DESC, payment_id DESC LIMIT 1;
  IF FOUND THEN
    IF NOT cancel_only AND NOT manual_transfer AND provider_payment.payment_id = previous_payment.payment_id
      AND provider_payment.payment_status IN ('PENDING', 'FAILED')
      AND appointment.appointment_hold_until > clock_timestamp()
      AND provider_payment.payment_checkout_url IS NOT NULL
      AND public.booking_slot_is_open(appointment.appointment_schedule, requested_id, true)
      AND NOT EXISTS (SELECT 1 FROM public.payment_table
        WHERE payment_appointment_id = requested_id AND payment_id <> provider_payment.payment_id
          AND payment_checkout_id IS NOT NULL AND payment_checkout_expired_at IS NULL)
    THEN
      RETURN jsonb_build_object('kind', 'resume', 'checkoutUrl', provider_payment.payment_checkout_url);
    END IF;
    RETURN jsonb_build_object('kind', 'expire', 'checkoutId', provider_payment.payment_checkout_id);
  ELSIF previous_payment.payment_status = 'PENDING'
    AND previous_payment.payment_date_created > clock_timestamp() - interval '30 seconds'
  THEN RETURN jsonb_build_object('kind', 'starting');
  ELSIF previous_payment.payment_status = 'PENDING' THEN
    UPDATE public.payment_table SET payment_status = 'FAILED', payment_date_updated = clock_timestamp()
    WHERE payment_id = previous_payment.payment_id;
  END IF;

  IF cancel_only THEN
    UPDATE public.appointment_table SET appointment_hold_until = NULL WHERE appointment_id = requested_id;
    RETURN jsonb_build_object('kind', 'cancelled');
  END IF;
  IF NOT public.booking_slot_is_open(appointment.appointment_schedule, requested_id, true, true) THEN
    UPDATE public.appointment_table SET appointment_hold_until = NULL WHERE appointment_id = requested_id;
    RETURN jsonb_build_object('kind', 'slot_unavailable');
  END IF;
  UPDATE public.appointment_table SET appointment_hold_until = clock_timestamp() +
    CASE WHEN manual_transfer THEN interval '30 minutes' ELSE interval '5 minutes' END
  WHERE appointment_id = requested_id;
  INSERT INTO public.payment_table (
    payment_appointment_id, payment_amount, payment_method, payment_currency, payment_status, payment_description
  ) VALUES (requested_id, (input_data->>'amount')::integer, input_data->>'method', 'PHP', 'PENDING', 'Booking Fee Payment')
  RETURNING payment_id INTO new_payment_id;
  RETURN jsonb_build_object('kind', 'create', 'appointmentId', requested_id, 'paymentId', new_payment_id);
END;
$$;

CREATE FUNCTION public.process_manual_transfer(
  requested_payment uuid, operation text, bank_reference text DEFAULT NULL
) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  actor uuid := auth.uid();
  appointment public.appointment_table%ROWTYPE;
  payment public.payment_table%ROWTYPE;
  normalized_reference text := upper(btrim(bank_reference));
  review_reason text;
BEGIN
  IF operation = 'submit' THEN
    IF NOT EXISTS (SELECT 1 FROM public.user_table
      WHERE user_id = actor AND user_role = 'MEMBER' AND NOT user_is_disabled)
    THEN RETURN 'forbidden'; END IF;
    IF normalized_reference IS NULL OR normalized_reference !~ '^[A-Z0-9-]{4,80}$'
    THEN RETURN 'invalid_reference'; END IF;
  ELSIF operation IN ('approve', 'reject') THEN
    IF NOT public.is_admin() THEN RETURN 'forbidden'; END IF;
  ELSE
    RETURN 'invalid_operation';
  END IF;

  -- Lock in the same order as hosted checkout and webhook reconciliation.
  SELECT a.* INTO appointment FROM public.appointment_table a
  JOIN public.payment_table p ON p.payment_appointment_id = a.appointment_id
  WHERE p.payment_id = requested_payment AND p.payment_method = 'manual_transfer'
    AND (operation <> 'submit' OR a.appointment_user_id = actor)
  FOR UPDATE OF a;
  IF NOT FOUND THEN RETURN 'not_found'; END IF;
  SELECT * INTO payment FROM public.payment_table WHERE payment_id = requested_payment FOR UPDATE;
  IF NOT FOUND THEN RETURN 'not_found'; END IF;

  IF operation = 'submit' AND payment.payment_external_id = normalized_reference
    AND payment.payment_status IN ('PENDING', 'PAID') THEN RETURN 'submitted'; END IF;
  IF operation = 'approve' AND payment.payment_status = 'PAID' THEN
    RETURN CASE WHEN payment.payment_review_reason IS NULL THEN 'approved' ELSE 'needs_resolution' END;
  END IF;
  IF operation = 'reject' AND payment.payment_status = 'FAILED' THEN RETURN 'rejected'; END IF;
  IF payment.payment_status <> 'PENDING' THEN RETURN 'unavailable'; END IF;
  PERFORM pg_advisory_xact_lock(63105, 1);

  IF operation = 'submit' THEN
    IF appointment.appointment_status <> 'PENDING' OR appointment.appointment_is_disabled
      OR payment.payment_external_id IS NOT NULL
    THEN RETURN 'unavailable'; END IF;

    UPDATE public.payment_table SET payment_external_id = normalized_reference,
      payment_date_updated = clock_timestamp()
    WHERE payment_id = requested_payment;
    IF appointment.appointment_hold_until > clock_timestamp()
      AND public.booking_slot_is_open(appointment.appointment_schedule, appointment.appointment_id, true, true)
    THEN
      UPDATE public.appointment_table SET appointment_hold_until = least(
        clock_timestamp() + interval '24 hours', appointment.appointment_schedule AT TIME ZONE 'Asia/Manila')
      WHERE appointment_id = appointment.appointment_id;
    END IF;
    RETURN 'submitted';
  END IF;

  IF payment.payment_external_id IS NULL THEN RETURN 'unavailable'; END IF;
  IF operation = 'reject' THEN
    UPDATE public.payment_table SET payment_status = 'FAILED', payment_date_updated = clock_timestamp()
    WHERE payment_id = requested_payment;
    UPDATE public.appointment_table SET appointment_hold_until = NULL
    WHERE appointment_id = appointment.appointment_id AND appointment_status = 'PENDING';
    RETURN 'rejected';
  END IF;

  IF EXISTS (SELECT 1 FROM public.payment_table
    WHERE payment_method = 'manual_transfer' AND payment_status = 'PAID'
      AND payment_external_id = payment.payment_external_id)
  THEN RETURN 'duplicate_reference'; END IF;
  IF EXISTS (SELECT 1 FROM public.payment_table
    WHERE payment_appointment_id = appointment.appointment_id AND payment_status = 'PAID')
  THEN RETURN 'already_paid'; END IF;

  IF appointment.appointment_status <> 'PENDING' OR appointment.appointment_is_disabled THEN
    review_reason := 'appointment_unavailable';
  ELSIF NOT public.booking_slot_is_open(appointment.appointment_schedule, appointment.appointment_id, true) THEN
    review_reason := 'hold_expired_or_slot_unavailable';
  END IF;

  UPDATE public.payment_table SET payment_status = 'PAID', payment_date_paid = clock_timestamp(),
    payment_date_updated = clock_timestamp(), payment_review_reason = review_reason
  WHERE payment_id = requested_payment;
  IF review_reason IS NOT NULL THEN
    UPDATE public.appointment_table SET appointment_hold_until = NULL
    WHERE appointment_id = appointment.appointment_id AND appointment_status = 'PENDING';
    RETURN 'needs_resolution';
  END IF;

  UPDATE public.appointment_table SET appointment_status = 'SCHEDULED', appointment_hold_until = NULL,
    appointment_date_updated = clock_timestamp()
  WHERE appointment_id = appointment.appointment_id;
  RETURN 'approved';
END;
$$;

REVOKE EXECUTE ON FUNCTION public.process_manual_transfer(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.process_manual_transfer(uuid, text, text) TO authenticated;
