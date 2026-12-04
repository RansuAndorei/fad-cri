ALTER TABLE public.payment_table ADD COLUMN payment_receipt_path text;
CREATE UNIQUE INDEX payment_receipt_lookup ON public.payment_table (payment_receipt_path)
  WHERE payment_receipt_path IS NOT NULL;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('PAYMENT_RECEIPTS', 'PAYMENT_RECEIPTS', false, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']);

-- Customers may create one immutable receipt per pending transfer that they own.
CREATE POLICY payment_receipt_owner_upload ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'PAYMENT_RECEIPTS'
  AND EXISTS (SELECT 1 FROM public.user_table
    WHERE user_id = auth.uid() AND user_role = 'MEMBER' AND NOT user_is_disabled)
  AND EXISTS (
    SELECT 1 FROM public.payment_table p
    JOIN public.appointment_table a ON a.appointment_id = p.payment_appointment_id
    WHERE a.appointment_user_id = auth.uid() AND NOT a.appointment_is_disabled
      AND a.appointment_status = 'PENDING' AND p.payment_method = 'manual_transfer'
      AND p.payment_status = 'PENDING' AND p.payment_external_id IS NULL
      AND p.payment_receipt_path IS NULL
      AND name = a.appointment_user_id::text || '/' || p.payment_id::text
  )
);

CREATE POLICY payment_receipt_admin_read ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'PAYMENT_RECEIPTS' AND public.is_admin()
  AND EXISTS (SELECT 1 FROM public.payment_table p WHERE p.payment_receipt_path = name)
);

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
    IF previous_payment.payment_external_id IS NOT NULL OR previous_payment.payment_receipt_path IS NOT NULL
      OR EXISTS (SELECT 1 FROM storage.objects WHERE bucket_id = 'PAYMENT_RECEIPTS'
        AND name = customer_id::text || '/' || previous_payment.payment_id::text)
    THEN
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

CREATE OR REPLACE FUNCTION public.process_manual_transfer(
  requested_payment uuid, operation text, bank_reference text DEFAULT NULL
) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  actor uuid := auth.uid();
  appointment public.appointment_table%ROWTYPE;
  payment public.payment_table%ROWTYPE;
  receipt_path text := actor::text || '/' || requested_payment::text;
  normalized_reference text;
  review_reason text;
BEGIN
  IF operation = 'submit' THEN
    IF NOT EXISTS (SELECT 1 FROM public.user_table
      WHERE user_id = actor AND user_role = 'MEMBER' AND NOT user_is_disabled)
    THEN RETURN 'forbidden'; END IF;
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

  IF operation = 'submit' AND payment.payment_receipt_path = receipt_path
    AND payment.payment_status IN ('PENDING', 'PAID') THEN RETURN 'submitted'; END IF;
  IF operation = 'approve' AND payment.payment_status = 'PAID' THEN
    RETURN CASE WHEN payment.payment_review_reason IS NULL THEN 'approved' ELSE 'needs_resolution' END;
  END IF;
  IF operation = 'reject' AND payment.payment_status = 'FAILED' THEN RETURN 'rejected'; END IF;
  IF payment.payment_status <> 'PENDING' THEN RETURN 'unavailable'; END IF;
  PERFORM pg_advisory_xact_lock(63105, 1);

  IF operation = 'submit' THEN
    IF appointment.appointment_status <> 'PENDING' OR appointment.appointment_is_disabled
      OR payment.payment_external_id IS NOT NULL OR payment.payment_receipt_path IS NOT NULL
    THEN RETURN 'unavailable'; END IF;
    IF NOT EXISTS (SELECT 1 FROM storage.objects
      WHERE bucket_id = 'PAYMENT_RECEIPTS' AND name = receipt_path)
    THEN RETURN 'invalid_receipt'; END IF;

    UPDATE public.payment_table SET payment_receipt_path = receipt_path,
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

  IF payment.payment_external_id IS NULL AND payment.payment_receipt_path IS NULL
  THEN RETURN 'unavailable'; END IF;
  IF operation = 'reject' THEN
    UPDATE public.payment_table SET payment_status = 'FAILED', payment_date_updated = clock_timestamp()
    WHERE payment_id = requested_payment;
    UPDATE public.appointment_table SET appointment_hold_until = NULL
    WHERE appointment_id = appointment.appointment_id AND appointment_status = 'PENDING';
    RETURN 'rejected';
  END IF;

  -- Preserve references submitted before receipts were introduced.
  normalized_reference := coalesce(payment.payment_external_id, upper(btrim(bank_reference)));
  IF normalized_reference IS NULL OR normalized_reference !~ '^[A-Z0-9-]{4,80}$'
  THEN RETURN 'invalid_reference'; END IF;

  IF EXISTS (SELECT 1 FROM public.payment_table
    WHERE payment_method = 'manual_transfer' AND payment_status = 'PAID'
      AND payment_external_id = normalized_reference)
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
    payment_external_id = normalized_reference, payment_date_updated = clock_timestamp(),
    payment_review_reason = review_reason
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
