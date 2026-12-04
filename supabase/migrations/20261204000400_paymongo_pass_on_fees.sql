ALTER TABLE public.payment_table
  ADD COLUMN payment_expected_net_amount integer
  CHECK (payment_expected_net_amount > 0);

CREATE INDEX payment_checkout_lookup ON public.payment_table (payment_checkout_id)
  WHERE payment_checkout_id IS NOT NULL;

-- Checkout v2 creates its Payment Intent after the customer chooses a method.
-- Match hosted payments by Checkout Session ID and verify the original net quote.
CREATE OR REPLACE FUNCTION public.record_booking_payment(input_data jsonb)
RETURNS jsonb LANGUAGE plpgsql SET search_path = public, pg_temp AS $$
DECLARE
  intent_id text := input_data->>'intentId';
  checkout_id text := input_data->>'checkoutId';
  paid_timestamp timestamptz := (input_data->>'paidAt')::timestamptz;
  received_amount integer := (input_data->>'amount')::integer;
  received_net_amount integer := (input_data->>'netAmount')::integer;
  matched_payment_id uuid;
  matched_appointment_id uuid;
  appointment public.appointment_table%ROWTYPE;
  payment public.payment_table%ROWTYPE;
  review_reason text;
  notification_payload jsonb;
BEGIN
  SELECT payment_id, payment_appointment_id INTO matched_payment_id, matched_appointment_id
  FROM public.payment_table
  WHERE (checkout_id IS NOT NULL AND payment_checkout_id = checkout_id)
    OR (checkout_id IS NULL AND payment_expected_net_amount IS NULL AND payment_intent_id = intent_id);
  IF NOT FOUND THEN RETURN jsonb_build_object('kind', 'unknown'); END IF;
  IF EXISTS (SELECT 1 FROM public.payment_table
    WHERE payment_id <> matched_payment_id AND (
      (checkout_id IS NOT NULL AND payment_checkout_id = checkout_id)
      OR (checkout_id IS NULL AND payment_expected_net_amount IS NULL AND payment_intent_id = intent_id)
    ))
  THEN RETURN jsonb_build_object('kind', 'mismatch'); END IF;

  SELECT * INTO appointment FROM public.appointment_table
  WHERE appointment_id = matched_appointment_id FOR UPDATE;
  SELECT * INTO payment FROM public.payment_table WHERE payment_id = matched_payment_id FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('kind', 'unknown'); END IF;
  IF payment.payment_currency IS DISTINCT FROM input_data->>'currency'
    OR (checkout_id IS NOT NULL AND payment.payment_checkout_id IS DISTINCT FROM checkout_id)
    OR received_amount IS NULL OR received_amount < 1
  THEN RETURN jsonb_build_object('kind', 'mismatch'); END IF;

  IF payment.payment_expected_net_amount IS NULL THEN
    IF payment.payment_intent_id IS DISTINCT FROM intent_id
      OR payment.payment_amount IS DISTINCT FROM received_amount
    THEN RETURN jsonb_build_object('kind', 'mismatch'); END IF;
  ELSIF input_data->>'kind' IS DISTINCT FROM 'paid' OR checkout_id IS NULL
    OR payment.payment_expected_net_amount IS DISTINCT FROM received_net_amount
    OR received_amount < received_net_amount
  THEN RETURN jsonb_build_object('kind', 'mismatch'); END IF;

  IF payment.payment_status = 'PAID' AND checkout_id IS NOT NULL
    AND (payment.payment_external_id IS DISTINCT FROM input_data->>'paymentId'
      OR payment.payment_amount IS DISTINCT FROM received_amount)
  THEN RETURN jsonb_build_object('kind', 'mismatch'); END IF;

  IF payment.payment_status <> 'PAID' THEN
    IF input_data->>'kind' = 'failed' THEN
      UPDATE public.payment_table SET payment_status = 'FAILED', payment_date_updated = clock_timestamp(),
        payment_failure_message = input_data->>'failureMessage', payment_failure_code = input_data->>'failureCode'
      WHERE payment_id = matched_payment_id AND payment_status IN ('PENDING', 'FAILED');
      RETURN jsonb_build_object('kind', 'recorded');
    END IF;
    PERFORM pg_advisory_xact_lock(63105, 1);
    IF appointment.appointment_status <> 'PENDING' OR appointment.appointment_is_disabled THEN
      review_reason := 'appointment_unavailable';
    ELSIF payment.payment_status = 'CANCELLED' OR appointment.appointment_hold_until IS NULL
      OR paid_timestamp IS NULL OR paid_timestamp > appointment.appointment_hold_until
      OR NOT public.booking_slot_is_open(appointment.appointment_schedule, matched_appointment_id, true)
    THEN review_reason := 'hold_expired_or_slot_unavailable';
    END IF;

    UPDATE public.payment_table SET payment_status = 'PAID', payment_external_id = input_data->>'paymentId',
      payment_amount = received_amount, payment_intent_id = coalesce(intent_id, payment.payment_intent_id),
      payment_date_paid = paid_timestamp, payment_date_updated = clock_timestamp(), payment_review_reason = review_reason,
      payment_failure_code = NULL, payment_failure_message = NULL
    WHERE payment_id = matched_payment_id RETURNING * INTO payment;
    IF review_reason IS NULL THEN
      UPDATE public.appointment_table SET appointment_status = 'SCHEDULED', appointment_hold_until = NULL,
        appointment_date_updated = clock_timestamp()
      WHERE appointment_id = matched_appointment_id RETURNING * INTO appointment;
    END IF;

    INSERT INTO public.booking_notification (payment_id, payload)
    SELECT matched_payment_id, jsonb_build_object(
      'email', (SELECT system_setting_value FROM public.system_setting_table
        WHERE system_setting_key = 'EMAIL' ORDER BY system_setting_date_created DESC LIMIT 1),
      'appointment', to_jsonb(appointment) || jsonb_build_object(
        'appointment_detail', to_jsonb(d), 'appointment_user', to_jsonb(u), 'appointment_payment', to_jsonb(payment)
      )
    )
    FROM public.appointment_detail_table d
    JOIN public.user_table u ON u.user_id = appointment.appointment_user_id
    WHERE d.appointment_detail_appointment_id = matched_appointment_id;
  END IF;

  -- Resend retains idempotency keys for 24 hours. Keep older unsent rows for manual review.
  UPDATE public.booking_notification
  SET delivery_started_at = coalesce(delivery_started_at, clock_timestamp())
  WHERE payment_id = matched_payment_id AND sent_at IS NULL
    AND (delivery_started_at IS NULL OR delivery_started_at > clock_timestamp() - interval '23 hours')
  RETURNING payload INTO notification_payload;
  RETURN jsonb_build_object('kind', 'recorded', 'paymentId', matched_payment_id, 'notification', notification_payload);
END;
$$;
