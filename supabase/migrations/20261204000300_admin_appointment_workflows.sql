CREATE OR REPLACE FUNCTION public.fetch_appointment_list(input_data jsonb)
RETURNS jsonb LANGUAGE sql STABLE SET search_path = public, pg_temp AS $$
  WITH filter AS (
    SELECT public.is_admin() AS admin,
      greatest(coalesce((input_data->>'page')::integer, 1), 1) AS page_number,
      greatest(1, least(coalesce((input_data->>'limit')::integer, 10), 100)) AS page_size,
      coalesce(input_data->'sortStatus'->>'columnAccessor', 'appointment_schedule') = 'appointment_schedule'
        AS by_schedule,
      coalesce(lower(input_data->'sortStatus'->>'direction'), 'asc') = 'desc' AS descending
  ), filtered AS (
    SELECT a.*, to_jsonb(d) AS appointment_detail, to_jsonb(u) AS appointment_user
    FROM public.appointment_table a
    JOIN public.appointment_detail_table d ON d.appointment_detail_appointment_id = a.appointment_id
    CROSS JOIN filter f
    LEFT JOIN public.user_table u ON f.admin AND u.user_id = a.appointment_user_id
    WHERE (a.appointment_user_id = auth.uid() OR f.admin)
      AND NOT a.appointment_is_disabled
      AND (input_data->>'type' IS NULL OR d.appointment_detail_type = input_data->>'type')
      AND (input_data->>'status' IS NULL OR a.appointment_status::text = input_data->>'status')
      AND (NOT f.admin OR input_data->>'user' IS NULL OR a.appointment_user_id::text = input_data->>'user')
  ), numbered AS (
    SELECT filtered.*, row_number() OVER (ORDER BY
      CASE WHEN f.by_schedule AND NOT f.descending THEN appointment_schedule END ASC,
      CASE WHEN f.by_schedule AND f.descending THEN appointment_schedule END DESC,
      CASE WHEN NOT f.by_schedule AND NOT f.descending THEN appointment_date_created END ASC,
      CASE WHEN NOT f.by_schedule AND f.descending THEN appointment_date_created END DESC,
      appointment_id
    ) AS row_number
    FROM filtered CROSS JOIN filter f
  )
  SELECT jsonb_build_object('data', coalesce((
    SELECT jsonb_agg(to_jsonb(n) - 'row_number' ORDER BY n.row_number)
    FROM numbered n CROSS JOIN filter f
    WHERE n.row_number > (f.page_number - 1)::bigint * f.page_size
      AND n.row_number <= f.page_number::bigint * f.page_size
  ), '[]'::jsonb), 'count', (SELECT count(*) FROM filtered));
$$;
REVOKE EXECUTE ON FUNCTION public.fetch_appointment_list(jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fetch_appointment_list(jsonb) TO authenticated;

CREATE OR REPLACE FUNCTION public.complete_schedule(input_data jsonb)
RETURNS void LANGUAGE plpgsql SET search_path = public, pg_temp AS $$
DECLARE
  requested_appointment uuid := (input_data->>'appointmentId')::uuid;
  image jsonb := input_data->'imageData';
  amount integer := (input_data->>'price')::integer;
  image_id uuid;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION USING ERRCODE = '42501', MESSAGE = 'appointment_cannot_be_completed';
  END IF;
  IF amount IS NULL OR amount < 0 OR image->>'attachment_bucket' IS DISTINCT FROM 'COMPLETED_NAILS'
    OR NOT EXISTS (SELECT 1 FROM storage.objects WHERE bucket_id = 'COMPLETED_NAILS'
      AND name = image->>'attachment_path' AND split_part(name, '/', 1) = auth.uid()::text)
  THEN RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'invalid_completion_details'; END IF;

  UPDATE public.appointment_table SET appointment_status = 'COMPLETED', appointment_date_updated = now()
  WHERE appointment_id = requested_appointment AND NOT appointment_is_disabled AND appointment_status = 'SCHEDULED';
  IF NOT FOUND THEN RAISE EXCEPTION USING ERRCODE = 'P0001', MESSAGE = 'appointment_cannot_be_completed'; END IF;

  INSERT INTO public.attachment_table (
    attachment_name, attachment_path, attachment_bucket, attachment_mime_type, attachment_size
  ) VALUES (image->>'attachment_name', image->>'attachment_path', 'COMPLETED_NAILS',
    image->>'attachment_mime_type', (image->>'attachment_size')::bigint)
  RETURNING attachment_id INTO image_id;
  INSERT INTO public.appointment_completion_table (
    appointment_completion_price, appointment_completion_appointment_id, appointment_completion_image_attachment_id
  ) VALUES (amount, requested_appointment, image_id);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.complete_schedule(jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.complete_schedule(jsonb) TO authenticated;

DROP FUNCTION public.update_appointment_payment(json);
