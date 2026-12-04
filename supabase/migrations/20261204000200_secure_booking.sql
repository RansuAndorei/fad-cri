-- Restrict access on both fresh projects and projects created before migrations.
REVOKE CREATE ON SCHEMA public FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.user_table, public.appointment_table, public.appointment_detail_table,
  public.appointment_completion_table, public.attachment_table, public.payment_table,
  public.service_type_table, public.system_setting_table, public.reminder_table, public.faq_table,
  public.schedule_slot_table, public.blocked_schedule_table, public.error_table, public.email_resend_table
  FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_table, public.appointment_table,
  public.appointment_detail_table, public.appointment_completion_table, public.attachment_table,
  public.payment_table, public.service_type_table, public.system_setting_table, public.reminder_table,
  public.faq_table, public.schedule_slot_table, public.blocked_schedule_table, public.error_table,
  public.email_resend_table TO service_role;
REVOKE INSERT (user_role, user_is_disabled), UPDATE (user_role, user_is_disabled)
  ON public.user_table FROM PUBLIC, anon, authenticated;

GRANT SELECT ON public.service_type_table, public.system_setting_table, public.reminder_table,
  public.faq_table, public.schedule_slot_table, public.blocked_schedule_table TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.service_type_table, public.system_setting_table,
  public.reminder_table, public.faq_table, public.schedule_slot_table, public.blocked_schedule_table
  TO authenticated;
GRANT SELECT ON public.user_table, public.appointment_table, public.appointment_detail_table,
  public.appointment_completion_table, public.attachment_table, public.payment_table TO authenticated;
GRANT INSERT ON public.error_table, public.email_resend_table TO anon, authenticated;
GRANT INSERT (user_id, user_first_name, user_last_name, user_email, user_phone_number, user_avatar,
  user_gender, user_birth_date) ON public.user_table TO authenticated;
GRANT UPDATE (user_first_name, user_last_name, user_email, user_phone_number, user_avatar,
  user_gender, user_birth_date) ON public.user_table TO authenticated;
GRANT UPDATE (appointment_date_updated, appointment_status) ON public.appointment_table TO authenticated;
GRANT INSERT ON public.attachment_table, public.appointment_completion_table TO authenticated;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_table
    WHERE user_id = auth.uid() AND user_role = 'ADMIN' AND NOT user_is_disabled);
$$;

ALTER FUNCTION public.get_email_resend_timer(jsonb) SECURITY DEFINER;
ALTER FUNCTION public.get_email_resend_timer(jsonb) SET search_path = public, pg_temp;
REVOKE EXECUTE ON FUNCTION public.insert_appointment(jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.insert_appointment(jsonb) TO service_role;
REVOKE EXECUTE ON FUNCTION public.update_appointment_payment(json) FROM PUBLIC, anon, authenticated, service_role;

DROP POLICY IF EXISTS appointment_table_select_policy ON public.appointment_table;
CREATE POLICY appointment_table_select_policy ON public.appointment_table FOR SELECT TO authenticated
  USING (appointment_user_id = auth.uid() OR public.is_admin());
DROP POLICY IF EXISTS appointment_table_update_policy ON public.appointment_table;
CREATE POLICY appointment_table_update_policy ON public.appointment_table FOR UPDATE TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS attachment_table_select_policy ON public.attachment_table;
CREATE POLICY attachment_table_select_policy ON public.attachment_table FOR SELECT TO authenticated
  USING (public.is_admin() OR EXISTS (
    SELECT 1 FROM public.appointment_detail_table
    WHERE appointment_detail_inspo_attachment_id = attachment_id
  ) OR EXISTS (
    SELECT 1 FROM public.appointment_completion_table
    WHERE appointment_completion_image_attachment_id = attachment_id
  ));
DROP POLICY IF EXISTS attachment_table_insert_policy ON public.attachment_table;
CREATE POLICY attachment_table_insert_policy ON public.attachment_table FOR INSERT TO authenticated
  WITH CHECK (public.is_admin() AND attachment_bucket = 'COMPLETED_NAILS'
    AND split_part(attachment_path, '/', 1) = auth.uid()::text);

DROP POLICY IF EXISTS objects_policy ON storage.objects;
DROP POLICY IF EXISTS buckets_policy ON storage.buckets;
UPDATE storage.buckets
SET public = (id = 'USER_AVATARS'),
    file_size_limit = 5242880,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif', 'image/heic', 'image/heif']
WHERE id IN ('USER_AVATARS', 'NAIL_INSPO', 'COMPLETED_NAILS');
CREATE POLICY app_upload_owned_image ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    (storage.foldername(name))[1] = auth.uid()::text
    AND (bucket_id IN ('USER_AVATARS', 'NAIL_INSPO')
      OR (bucket_id = 'COMPLETED_NAILS' AND public.is_admin()))
  );
CREATE POLICY app_admin_read_appointment_images ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id IN ('NAIL_INSPO', 'COMPLETED_NAILS') AND public.is_admin());

ALTER TABLE public.appointment_table ADD COLUMN appointment_hold_until timestamptz;
UPDATE public.appointment_table SET appointment_hold_until = appointment_date_created + interval '5 minutes'
WHERE appointment_status = 'PENDING';
ALTER TABLE public.payment_table ADD COLUMN payment_review_reason text;
ALTER TABLE public.payment_table ADD COLUMN payment_checkout_expired_at timestamptz;

CREATE TABLE public.booking_notification (
  payment_id uuid PRIMARY KEY REFERENCES public.payment_table(payment_id) ON DELETE CASCADE,
  payload jsonb NOT NULL,
  delivery_started_at timestamptz,
  sent_at timestamptz
);
ALTER TABLE public.booking_notification ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.booking_notification FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.booking_notification TO service_role;

-- Provider intent IDs already existed before this migration. Refuse to reconcile ambiguous IDs.
CREATE INDEX payment_intent_lookup ON public.payment_table (payment_intent_id, payment_id);

CREATE OR REPLACE FUNCTION public.booking_slot_is_open(
  requested_schedule timestamp, excluded_appointment uuid, validate_hours boolean,
  enforce_booking_window boolean DEFAULT false
) RETURNS boolean LANGUAGE plpgsql VOLATILE SET search_path = public, pg_temp AS $$
DECLARE
  local_now timestamp := clock_timestamp() AT TIME ZONE 'Asia/Manila';
  max_months integer;
BEGIN
  IF enforce_booking_window THEN
    SELECT system_setting_value::integer INTO max_months
    FROM public.system_setting_table WHERE system_setting_key = 'MAX_SCHEDULE_DATE_MONTH'
    ORDER BY system_setting_date_created DESC LIMIT 1;
    IF max_months IS NULL OR requested_schedule::date <= local_now::date
      OR requested_schedule::date > local_now::date + make_interval(months => max_months)
    THEN RETURN false; END IF;
  END IF;

  IF validate_hours THEN
    IF requested_schedule <= local_now OR NOT EXISTS (
        SELECT 1 FROM public.schedule_slot_table
        WHERE schedule_slot_day::text = upper(to_char(requested_schedule, 'FMDAY'))
          AND schedule_slot_time = requested_schedule::time
      )
    THEN RETURN false;
    END IF;
  END IF;

  RETURN NOT EXISTS (
    SELECT 1 FROM public.blocked_schedule_table
    WHERE blocked_schedule_date = requested_schedule::date
      AND (blocked_schedule_time IS NULL OR blocked_schedule_time = requested_schedule::time)
  ) AND NOT EXISTS (
    SELECT 1 FROM public.appointment_table
    WHERE appointment_id IS DISTINCT FROM excluded_appointment
      AND appointment_schedule = requested_schedule AND NOT appointment_is_disabled
      AND (appointment_status IN ('SCHEDULED', 'COMPLETED')
        OR (appointment_status = 'PENDING' AND appointment_hold_until > clock_timestamp()))
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.lock_booking_calendar()
RETURNS trigger LANGUAGE plpgsql SET search_path = public, pg_temp AS $$
BEGIN
  PERFORM pg_advisory_xact_lock(63105, 1);
  RETURN NULL;
END;
$$;

CREATE TRIGGER lock_blocked_schedule BEFORE INSERT OR UPDATE OR DELETE ON public.blocked_schedule_table
FOR EACH STATEMENT EXECUTE FUNCTION public.lock_booking_calendar();
CREATE TRIGGER lock_schedule_slots BEFORE INSERT OR UPDATE OR DELETE ON public.schedule_slot_table
FOR EACH STATEMENT EXECUTE FUNCTION public.lock_booking_calendar();
CREATE TRIGGER lock_schedule_settings BEFORE INSERT OR UPDATE OR DELETE ON public.system_setting_table
FOR EACH STATEMENT EXECUTE FUNCTION public.lock_booking_calendar();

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
      OR (NEW.appointment_status = 'PENDING' AND NEW.appointment_hold_until > clock_timestamp());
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
CREATE TRIGGER guard_appointment_slot
BEFORE INSERT OR UPDATE OF appointment_schedule, appointment_status, appointment_hold_until, appointment_is_disabled
ON public.appointment_table FOR EACH ROW EXECUTE FUNCTION public.guard_appointment_slot();

CREATE OR REPLACE FUNCTION public.get_occupied_slots(start_date timestamp, end_date timestamp)
RETURNS TABLE (appointment_schedule timestamp)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT DISTINCT a.appointment_schedule FROM public.appointment_table a
  WHERE a.appointment_schedule BETWEEN start_date AND end_date
    AND end_date - start_date <= interval '62 days'
    AND NOT a.appointment_is_disabled
    AND (a.appointment_status IN ('SCHEDULED', 'COMPLETED')
      OR (a.appointment_status = 'PENDING' AND a.appointment_hold_until > now()));
$$;
REVOKE EXECUTE ON FUNCTION public.get_occupied_slots(timestamp, timestamp) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_occupied_slots(timestamp, timestamp) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.reschedule_appointment(requested_id uuid, requested_schedule timestamp)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  appointment public.appointment_table%ROWTYPE;
  admin boolean := public.is_admin();
BEGIN
  SELECT * INTO appointment FROM public.appointment_table
  WHERE appointment_id = requested_id AND NOT appointment_is_disabled
    AND (admin OR appointment_user_id = auth.uid())
  FOR UPDATE;
  IF NOT FOUND OR appointment.appointment_status <> 'SCHEDULED' THEN
    RAISE EXCEPTION USING ERRCODE = '42501', MESSAGE = 'appointment_cannot_be_rescheduled';
  END IF;
  IF NOT admin AND (
    appointment.appointment_is_rescheduled OR extract(month FROM appointment.appointment_schedule) = 12
    OR appointment.appointment_schedule < (clock_timestamp() AT TIME ZONE 'Asia/Manila') + interval '3 days'
    OR requested_schedule::date <= (clock_timestamp() AT TIME ZONE 'Asia/Manila')::date
    OR date_trunc('month', requested_schedule) <> date_trunc('month', appointment.appointment_schedule)
    OR NOT EXISTS (SELECT 1 FROM public.user_table WHERE user_id = auth.uid() AND NOT user_is_disabled)
  ) THEN
    RAISE EXCEPTION USING ERRCODE = '42501', MESSAGE = 'appointment_cannot_be_rescheduled';
  END IF;

  UPDATE public.appointment_table SET appointment_schedule = requested_schedule,
    appointment_is_rescheduled = NOT admin, appointment_date_updated = clock_timestamp()
  WHERE appointment_id = requested_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.reschedule_appointment(uuid, timestamp) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reschedule_appointment(uuid, timestamp) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_appointment(input_data jsonb)
RETURNS jsonb LANGUAGE sql STABLE SET search_path = public, pg_temp AS $$
  SELECT to_jsonb(a) || jsonb_build_object(
    'appointment_detail', to_jsonb(d) || jsonb_build_object('appointment_nail_design', to_jsonb(i)),
    'appointment_completion', CASE WHEN c.appointment_completion_id IS NOT NULL THEN
      to_jsonb(c) || jsonb_build_object('appointment_completion_image', to_jsonb(ci)) END,
    'payment', (SELECT to_jsonb(p) FROM public.payment_table p
      WHERE p.payment_appointment_id = a.appointment_id
      ORDER BY (p.payment_status = 'PAID') DESC, p.payment_date_created DESC, p.payment_id DESC LIMIT 1)
  )
  FROM public.appointment_table a
  JOIN public.appointment_detail_table d ON d.appointment_detail_appointment_id = a.appointment_id
  LEFT JOIN public.attachment_table i ON i.attachment_id = d.appointment_detail_inspo_attachment_id
  LEFT JOIN public.appointment_completion_table c ON c.appointment_completion_appointment_id = a.appointment_id
  LEFT JOIN public.attachment_table ci ON ci.attachment_id = c.appointment_completion_image_attachment_id
  WHERE a.appointment_id = (input_data->>'appointmentId')::uuid
    AND NOT a.appointment_is_disabled
    AND (a.appointment_user_id = auth.uid() OR public.is_admin());
$$;

CREATE OR REPLACE FUNCTION public.get_appointment_by_admin(input_data jsonb)
RETURNS jsonb LANGUAGE sql STABLE SET search_path = public, pg_temp AS $$
  SELECT CASE WHEN public.is_admin() THEN public.get_appointment(input_data) END;
$$;

CREATE OR REPLACE FUNCTION public.begin_booking_checkout(input_data jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  customer_id uuid := (input_data->>'userId')::uuid;
  requested_id uuid := (input_data->>'appointmentId')::uuid;
  expired_checkout_id text := input_data->>'expiredCheckoutId';
  cancel_only boolean := coalesce((input_data->>'cancelOnly')::boolean, false);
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
  SELECT * INTO provider_payment FROM public.payment_table WHERE payment_appointment_id = requested_id
    AND payment_checkout_id IS NOT NULL AND payment_checkout_expired_at IS NULL
    ORDER BY payment_date_created DESC, payment_id DESC LIMIT 1;
  IF FOUND THEN
    IF NOT cancel_only AND provider_payment.payment_id = previous_payment.payment_id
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
  UPDATE public.appointment_table SET appointment_hold_until = clock_timestamp() + interval '5 minutes'
  WHERE appointment_id = requested_id;
  INSERT INTO public.payment_table (
    payment_appointment_id, payment_amount, payment_method, payment_currency, payment_status, payment_description
  ) VALUES (requested_id, (input_data->>'amount')::integer, input_data->>'method', 'PHP', 'PENDING', 'Booking Fee Payment')
  RETURNING payment_id INTO new_payment_id;
  RETURN jsonb_build_object('kind', 'create', 'appointmentId', requested_id, 'paymentId', new_payment_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.release_failed_checkout(requested_payment uuid)
RETURNS void LANGUAGE plpgsql SET search_path = public, pg_temp AS $$
DECLARE
  requested_appointment uuid;
BEGIN
  SELECT payment_appointment_id INTO requested_appointment FROM public.payment_table WHERE payment_id = requested_payment;
  PERFORM 1 FROM public.appointment_table WHERE appointment_id = requested_appointment FOR UPDATE;
  UPDATE public.payment_table SET payment_status = 'FAILED', payment_date_updated = clock_timestamp()
  WHERE payment_id = requested_payment AND payment_checkout_id IS NULL AND payment_status = 'PENDING';
  IF FOUND THEN
    UPDATE public.appointment_table SET appointment_hold_until = NULL
    WHERE appointment_id = requested_appointment AND appointment_status = 'PENDING';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.record_booking_payment(input_data jsonb)
RETURNS jsonb LANGUAGE plpgsql SET search_path = public, pg_temp AS $$
DECLARE
  intent_id text := input_data->>'intentId';
  paid_timestamp timestamptz := (input_data->>'paidAt')::timestamptz;
  received_amount integer := (input_data->>'amount')::integer;
  matched_payment_id uuid;
  matched_appointment_id uuid;
  appointment public.appointment_table%ROWTYPE;
  payment public.payment_table%ROWTYPE;
  review_reason text;
  notification_payload jsonb;
BEGIN
  SELECT payment_id, payment_appointment_id INTO matched_payment_id, matched_appointment_id
  FROM public.payment_table WHERE payment_intent_id = intent_id;
  IF NOT FOUND THEN RETURN jsonb_build_object('kind', 'unknown'); END IF;
  IF EXISTS (SELECT 1 FROM public.payment_table
    WHERE payment_intent_id = intent_id AND payment_id <> matched_payment_id)
  THEN RETURN jsonb_build_object('kind', 'mismatch'); END IF;

  SELECT * INTO appointment FROM public.appointment_table
  WHERE appointment_id = matched_appointment_id FOR UPDATE;
  SELECT * INTO payment FROM public.payment_table WHERE payment_id = matched_payment_id FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('kind', 'unknown'); END IF;
  IF payment.payment_amount IS DISTINCT FROM received_amount
    OR payment.payment_currency IS DISTINCT FROM input_data->>'currency'
    OR (input_data->>'checkoutId' IS NOT NULL AND payment.payment_checkout_id IS DISTINCT FROM input_data->>'checkoutId')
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

REVOKE EXECUTE ON FUNCTION public.begin_booking_checkout(jsonb), public.release_failed_checkout(uuid),
  public.record_booking_payment(jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.begin_booking_checkout(jsonb), public.release_failed_checkout(uuid),
  public.record_booking_payment(jsonb) TO service_role;

-- Only the fixed calendar functions and trigger use this helper.
REVOKE EXECUTE ON FUNCTION public.booking_slot_is_open(timestamp, uuid, boolean, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.booking_slot_is_open(timestamp, uuid, boolean, boolean) TO service_role;
