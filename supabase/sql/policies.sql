-- Enable RLS
ALTER TABLE user_table ENABLE ROW LEVEL SECURITY;

-- SELECT: own user or admin
CREATE POLICY "user_table_select_policy"
ON user_table
FOR SELECT
USING (
  auth.uid() = user_id
  OR is_admin()
);

-- INSERT: own user only
CREATE POLICY "user_table_insert_policy"
ON user_table
FOR INSERT
WITH CHECK (
  auth.uid() = user_id
);

-- UPDATE: own user or admin
CREATE POLICY "user_table_update_policy"
ON user_table
FOR UPDATE
USING (
  auth.uid() = user_id
  OR is_admin()
)
WITH CHECK (
  auth.uid() = user_id
  OR is_admin()
);

-- DELETE: no delete (deny all)
CREATE POLICY "user_table_delete_policy"
ON user_table
FOR DELETE
USING (false);

-- Enable RLS
ALTER TABLE attachment_table ENABLE ROW LEVEL SECURITY;

-- SELECT: authenticated user
CREATE POLICY "attachment_table_select_policy"
ON attachment_table
FOR SELECT
USING (
  auth.role() = 'authenticated'
);

-- INSERT: authenticated user
CREATE POLICY "attachment_table_insert_policy"
ON attachment_table
FOR INSERT
WITH CHECK (
  auth.role() = 'authenticated'
);

-- UPDATE: no update (deny all)
CREATE POLICY "attachment_table_update_policy"
ON attachment_table
FOR UPDATE
USING (false);

-- DELETE: no delete (deny all)
CREATE POLICY "attachment_table_delete_policy"
ON attachment_table
FOR DELETE
USING (false);

-- Enable RLS
ALTER TABLE error_table ENABLE ROW LEVEL SECURITY;

-- SELECT: no select (deny all)
CREATE POLICY "error_table_select_policy"
ON error_table
FOR SELECT
USING (false);

-- INSERT: any user (including unauthenticated)
CREATE POLICY "error_table_insert_policy"
ON error_table
FOR INSERT
WITH CHECK (true);

-- UPDATE: no update (deny all)
CREATE POLICY "error_table_update_policy"
ON error_table
FOR UPDATE
USING (false);

-- DELETE: no delete (deny all)
CREATE POLICY "error_table_delete_policy"
ON error_table
FOR DELETE
USING (false);

-- Enable RLS
ALTER TABLE email_resend_table ENABLE ROW LEVEL SECURITY;

-- SELECT: any user
CREATE POLICY "email_resend_table_select_policy"
ON email_resend_table
FOR SELECT
USING (true);

-- INSERT: any user
CREATE POLICY "email_resend_table_insert_policy"
ON email_resend_table
FOR INSERT
WITH CHECK (true);

-- UPDATE: no update (deny all)
CREATE POLICY "email_resend_table_update_policy"
ON email_resend_table
FOR UPDATE
USING (false);

-- DELETE: no delete (deny all)
CREATE POLICY "email_resend_table_delete_policy"
ON email_resend_table
FOR DELETE
USING (false);

-- Enable RLS
ALTER TABLE service_type_table ENABLE ROW LEVEL SECURITY;

-- SELECT: any user
CREATE POLICY "service_type_table_select_policy"
ON service_type_table
FOR SELECT
USING (true);

-- INSERT: admin only
CREATE POLICY "service_type_table_insert_policy"
ON service_type_table
FOR INSERT
WITH CHECK (
  is_admin()
);

-- UPDATE: admin only
CREATE POLICY "service_type_table_update_policy"
ON service_type_table
FOR UPDATE
USING (
  is_admin()
)
WITH CHECK (
  is_admin()
);

-- DELETE: no delete (deny all)
CREATE POLICY "service_type_table_delete_policy"
ON service_type_table
FOR DELETE
USING (false);

-- Enable RLS
ALTER TABLE appointment_table ENABLE ROW LEVEL SECURITY;

-- SELECT: own user or admin
CREATE POLICY "appointment_table_select_policy"
ON appointment_table
FOR SELECT USING (true);

-- INSERT: own user only
CREATE POLICY "appointment_table_insert_policy"
ON appointment_table
FOR INSERT
WITH CHECK (
  auth.uid() = appointment_user_id
);

-- UPDATE: own user or admin
CREATE POLICY "appointment_table_update_policy"
ON appointment_table
FOR UPDATE
USING (
  auth.uid() = appointment_user_id
  OR is_admin()
)
WITH CHECK (
  auth.uid() = appointment_user_id
  OR is_admin()
);

-- DELETE: no delete (deny all)
CREATE POLICY "appointment_table_delete_policy"
ON appointment_table
FOR DELETE
USING (false);

-- Enable RLS
ALTER TABLE appointment_detail_table ENABLE ROW LEVEL SECURITY;

-- SELECT: own user or admin
CREATE POLICY "appointment_detail_table_select_policy"
ON appointment_detail_table
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM appointment_table
    WHERE appointment_id = appointment_detail_appointment_id
    AND appointment_user_id = auth.uid()
  )
  OR is_admin()
);

-- INSERT: own user only
CREATE POLICY "appointment_detail_table_insert_policy"
ON appointment_detail_table
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM appointment_table
    WHERE appointment_id = appointment_detail_appointment_id
    AND appointment_user_id = auth.uid()
  )
);

-- UPDATE: own user or admin
CREATE POLICY "appointment_detail_table_update_policy"
ON appointment_detail_table
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM appointment_table
    WHERE appointment_id = appointment_detail_appointment_id
    AND appointment_user_id = auth.uid()
  )
  OR is_admin()
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM appointment_table
    WHERE appointment_id = appointment_detail_appointment_id
    AND appointment_user_id = auth.uid()
  )
  OR is_admin()
);

-- DELETE: no delete (deny all)
CREATE POLICY "appointment_detail_table_delete_policy"
ON appointment_detail_table
FOR DELETE
USING (false);

-- Enable RLS
ALTER TABLE appointment_completion_table ENABLE ROW LEVEL SECURITY;

-- SELECT: own user or admin
CREATE POLICY "appointment_completion_table_select_policy"
ON appointment_completion_table
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM appointment_table
    WHERE appointment_id = appointment_completion_appointment_id
    AND appointment_user_id = auth.uid()
  )
  OR is_admin()
);

-- INSERT: admin only
CREATE POLICY "appointment_completion_table_insert_policy"
ON appointment_completion_table
FOR INSERT
WITH CHECK (
  is_admin()
);

-- UPDATE: no update (deny all)
CREATE POLICY "appointment_completion_table_update_policy"
ON appointment_completion_table
FOR UPDATE
USING (false);

-- DELETE: no delete (deny all)
CREATE POLICY "appointment_completion_table_delete_policy"
ON appointment_completion_table
FOR DELETE
USING (false);

-- Enable RLS
ALTER TABLE system_setting_table ENABLE ROW LEVEL SECURITY;

-- SELECT: all
CREATE POLICY "system_setting_table_select_policy"
ON system_setting_table
FOR SELECT
USING (true);

-- INSERT: admin only
CREATE POLICY "system_setting_table_insert_policy"
ON system_setting_table
FOR INSERT
WITH CHECK (
  is_admin()
);

-- UPDATE: admin only
CREATE POLICY "system_setting_table_update_policy"
ON system_setting_table
FOR UPDATE
USING (
  is_admin()
)
WITH CHECK (
  is_admin()
);

-- DELETE: no delete (deny all)
CREATE POLICY "system_setting_table_delete_policy"
ON system_setting_table
FOR DELETE
USING (false);

-- Enable RLS
ALTER TABLE reminder_table ENABLE ROW LEVEL SECURITY;

-- SELECT: all
CREATE POLICY "reminder_table_select_policy"
ON reminder_table
FOR SELECT
USING (true);

-- INSERT: admin only
CREATE POLICY "reminder_table_insert_policy"
ON reminder_table
FOR INSERT
WITH CHECK (
  is_admin()
);

-- UPDATE: admin only
CREATE POLICY "reminder_table_update_policy"
ON reminder_table
FOR UPDATE
USING (
  is_admin()
)
WITH CHECK (
  is_admin()
);

-- DELETE: admin only
CREATE POLICY "reminder_table_delete_policy"
ON reminder_table
FOR DELETE
USING (
  is_admin()
);

-- Enable RLS
ALTER TABLE faq_table ENABLE ROW LEVEL SECURITY;

-- SELECT: all
CREATE POLICY "faq_table_select_policy"
ON faq_table
FOR SELECT
USING (true);

-- INSERT: admin only
CREATE POLICY "faq_table_insert_policy"
ON faq_table
FOR INSERT
WITH CHECK (
  is_admin()
);

-- UPDATE: admin only
CREATE POLICY "faq_table_update_policy"
ON faq_table
FOR UPDATE
USING (
  is_admin()
)
WITH CHECK (
  is_admin()
);

-- DELETE: admin only
CREATE POLICY "faq_table_delete_policy"
ON faq_table
FOR DELETE
USING (
  is_admin()
);

-- Enable RLS
ALTER TABLE payment_table ENABLE ROW LEVEL SECURITY;

-- SELECT: own user or admin
CREATE POLICY "payment_table_select_policy"
ON payment_table
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM appointment_table
    WHERE appointment_id = payment_appointment_id
    AND appointment_user_id = auth.uid()
  )
  OR is_admin()
);

-- INSERT: own user only
CREATE POLICY "payment_table_insert_policy"
ON payment_table
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM appointment_table
    WHERE appointment_id = payment_appointment_id
    AND appointment_user_id = auth.uid()
  )
);

-- UPDATE: own user or admin
CREATE POLICY "payment_table_update_policy"
ON payment_table
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM appointment_table
    WHERE appointment_id = payment_appointment_id
    AND appointment_user_id = auth.uid()
  )
  OR is_admin()
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM appointment_table
    WHERE appointment_id = payment_appointment_id
    AND appointment_user_id = auth.uid()
  )
  OR is_admin()
);

-- DELETE: no delete (deny all)
CREATE POLICY "payment_table_delete_policy"
ON payment_table
FOR DELETE
USING (false);

-- Enable RLS
ALTER TABLE schedule_slot_table ENABLE ROW LEVEL SECURITY;

-- SELECT: all
CREATE POLICY "schedule_slot_table_select_policy"
ON schedule_slot_table
FOR SELECT
USING (true);

-- INSERT: admin only
CREATE POLICY "schedule_slot_table_insert_policy"
ON schedule_slot_table
FOR INSERT
WITH CHECK (
  is_admin()
);

-- UPDATE: admin only
CREATE POLICY "schedule_slot_table_update_policy"
ON schedule_slot_table
FOR UPDATE
USING (
  is_admin()
)
WITH CHECK (
  is_admin()
);

-- DELETE: admin only
CREATE POLICY "schedule_slot_table_delete_policy"
ON schedule_slot_table
FOR DELETE
USING (
  is_admin()
);

-- Enable RLS
ALTER TABLE blocked_schedule_table ENABLE ROW LEVEL SECURITY;

-- SELECT: all
CREATE POLICY "blocked_schedule_table_select_policy"
ON blocked_schedule_table
FOR SELECT
USING (true);

-- INSERT: admin only
CREATE POLICY "blocked_schedule_table_insert_policy"
ON blocked_schedule_table
FOR INSERT
WITH CHECK (
  is_admin()
);

-- UPDATE: admin only
CREATE POLICY "blocked_schedule_table_update_policy"
ON blocked_schedule_table
FOR UPDATE
USING (
  is_admin()
)
WITH CHECK (
  is_admin()
);

-- DELETE: admin only
CREATE POLICY "blocked_schedule_table_delete_policy"
ON blocked_schedule_table
FOR DELETE
USING (
  is_admin()
);

-- Enable RLS
ALTER TABLE banned_user_table ENABLE ROW LEVEL SECURITY;

-- SELECT: own user or admin
CREATE POLICY "banned_user_table_select_policy"
ON banned_user_table
FOR SELECT
USING (
  auth.uid() = banned_user_user_id
  OR is_admin()
);

-- INSERT: admin only
CREATE POLICY "banned_user_table_insert_policy"
ON banned_user_table
FOR INSERT
WITH CHECK (
  is_admin()
);

-- UPDATE: admin only
CREATE POLICY "banned_user_table_update_policy"
ON banned_user_table
FOR UPDATE
USING (
  is_admin()
)
WITH CHECK (
  is_admin()
);

-- DELETE: admin only
CREATE POLICY "banned_user_table_delete_policy"
ON banned_user_table
FOR DELETE
USING (
  is_admin()
);