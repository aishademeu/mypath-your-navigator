-- Prevent authenticated users from assigning themselves the privileged admin role.
-- Parent/student account selection remains self-service; admin promotion is reserved
-- for trusted server-side operations using the service role.

CREATE OR REPLACE FUNCTION public.prevent_profile_admin_role_escalation()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog
AS $function$
BEGIN
  IF auth.uid() IS NOT NULL AND NEW.role = 'admin' THEN
    RAISE EXCEPTION 'The admin role can only be assigned by a trusted server operation'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION public.prevent_profile_admin_role_escalation() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS prevent_profile_admin_role_escalation ON public.profiles;

CREATE TRIGGER prevent_profile_admin_role_escalation
  BEFORE INSERT OR UPDATE OF role ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_profile_admin_role_escalation();


-- Keep the authorization helper outside PostgREST's exposed public schema.
-- Its only permitted input is the current caller's own user ID.
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA private TO authenticated;

CREATE OR REPLACE FUNCTION private.is_admin(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog
AS $function$
  SELECT _user_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1
      FROM public.profiles
      WHERE id = _user_id
        AND role = 'admin'
    );
$function$;

REVOKE ALL ON FUNCTION private.is_admin(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION private.is_admin(uuid) TO authenticated;


-- Remove the broad parent SELECT policies. Parent overview data is returned only
-- by the authenticated server function after checking an approved link and an
-- explicit field allowlist.
DROP POLICY IF EXISTS "linked parent view profile" ON public.profiles;
DROP POLICY IF EXISTS "linked parent view actions" ON public.my_path_actions;
DROP POLICY IF EXISTS "linked parent view hypotheses" ON public.career_hypotheses;
DROP POLICY IF EXISTS "linked parent view portfolio" ON public.portfolio_items;

-- Preserve explicit administrator read access without granting parents the same access.
DROP POLICY IF EXISTS "admin read profiles" ON public.profiles;
CREATE POLICY "admin read profiles"
  ON public.profiles FOR SELECT TO authenticated
  USING (private.is_admin((SELECT auth.uid())));

DROP POLICY IF EXISTS "admin read actions" ON public.my_path_actions;
CREATE POLICY "admin read actions"
  ON public.my_path_actions FOR SELECT TO authenticated
  USING (private.is_admin((SELECT auth.uid())));

DROP POLICY IF EXISTS "admin read hypotheses" ON public.career_hypotheses;
CREATE POLICY "admin read hypotheses"
  ON public.career_hypotheses FOR SELECT TO authenticated
  USING (private.is_admin((SELECT auth.uid())));

DROP POLICY IF EXISTS "admin read portfolio" ON public.portfolio_items;
CREATE POLICY "admin read portfolio"
  ON public.portfolio_items FOR SELECT TO authenticated
  USING (private.is_admin((SELECT auth.uid())));


-- Update all remaining policies that previously called public.is_admin().
ALTER POLICY "Admin write opportunities"
  ON public.opportunities
  USING (private.is_admin((SELECT auth.uid())))
  WITH CHECK (private.is_admin((SELECT auth.uid())));

ALTER POLICY "Admin manage telegram sources"
  ON public.telegram_sources
  USING (private.is_admin((SELECT auth.uid())))
  WITH CHECK (private.is_admin((SELECT auth.uid())));

ALTER POLICY "own manual payments select"
  ON public.manual_payments
  USING ((auth.uid() = user_id) OR private.is_admin((SELECT auth.uid())));

ALTER POLICY "admin manual payments update"
  ON public.manual_payments
  USING (private.is_admin((SELECT auth.uid())))
  WITH CHECK (private.is_admin((SELECT auth.uid())));

-- Phase A1 introduced additional admin policies. Move all of them to the
-- non-exposed private helper before dropping public.is_admin(uuid).
ALTER POLICY "events select admin only"
  ON public.events
  USING (private.is_admin((SELECT auth.uid())));

ALTER POLICY "reports read admin or own"
  ON public.reports
  USING ((auth.uid() = user_id) OR private.is_admin((SELECT auth.uid())));

ALTER POLICY "reports update admin only"
  ON public.reports
  USING (private.is_admin((SELECT auth.uid())))
  WITH CHECK (private.is_admin((SELECT auth.uid())));

ALTER POLICY "own consent_log select"
  ON public.consent_log
  USING ((auth.uid() = user_id) OR private.is_admin((SELECT auth.uid())));

ALTER POLICY "audit_log admin only"
  ON public.audit_log
  USING (private.is_admin((SELECT auth.uid())))
  WITH CHECK (private.is_admin((SELECT auth.uid())));

ALTER POLICY "own portfolio select"
  ON public.portfolios
  USING ((auth.uid() = user_id) OR private.is_admin((SELECT auth.uid())));

ALTER POLICY "own evidence select"
  ON public.evidence
  USING ((auth.uid() = user_id) OR private.is_admin((SELECT auth.uid())));

ALTER POLICY "own applications select"
  ON public.applications
  USING ((auth.uid() = user_id) OR private.is_admin((SELECT auth.uid())));

ALTER POLICY "own reminders select"
  ON public.reminders
  USING ((auth.uid() = user_id) OR private.is_admin((SELECT auth.uid())));

ALTER POLICY "own mentor_messages select"
  ON public.mentor_messages
  USING ((auth.uid() = user_id) OR private.is_admin((SELECT auth.uid())));

ALTER POLICY "own payments select"
  ON public.payments
  USING ((auth.uid() = user_id) OR private.is_admin((SELECT auth.uid())));

ALTER POLICY "admin payments update"
  ON public.payments
  USING (private.is_admin((SELECT auth.uid())))
  WITH CHECK (private.is_admin((SELECT auth.uid())));

-- Storage policies are created by the preceding evidence bucket migration.
ALTER POLICY "evidence_user_select"
  ON storage.objects
  USING (
    bucket_id = 'evidence'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR private.is_admin((SELECT auth.uid()))
    )
  );

ALTER POLICY "evidence_user_delete"
  ON storage.objects
  USING (
    bucket_id = 'evidence'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR private.is_admin((SELECT auth.uid()))
    )
  );

-- Anonymous and authenticated visitors can read approved opportunities only.
-- Administrator writes are handled by the separate ALL policy above.
ALTER POLICY "Public read access for approved opportunities"
  ON public.opportunities
  USING (status = 'approved');


-- Invite codes are short-lived; null expiry invalidates any legacy invite.
ALTER TABLE public.parent_student_links
  ADD COLUMN IF NOT EXISTS invite_expires_at timestamptz;

-- Parent/student link rows are read-only to browser clients. All mutations
-- (invite creation, claiming, approval, rejection, unlinking) must go through
-- authenticated server functions that verify the caller's role and row ownership.
DROP POLICY IF EXISTS "parent or student links access" ON public.parent_student_links;
DROP POLICY IF EXISTS "users can view own parent links" ON public.parent_student_links;
CREATE POLICY "users can view own parent links"
  ON public.parent_student_links FOR SELECT TO authenticated
  USING (
    (SELECT auth.uid()) = parent_id
    OR (SELECT auth.uid()) = student_id
  );

-- Defense in depth: browser clients have no direct mutation privileges on links.
REVOKE ALL ON public.parent_student_links FROM anon;
REVOKE INSERT, UPDATE, DELETE ON public.parent_student_links FROM authenticated;
GRANT SELECT ON public.parent_student_links TO authenticated;
GRANT ALL ON public.parent_student_links TO service_role;

-- These exposed helpers are no longer needed by any policy.
DROP FUNCTION IF EXISTS public.is_linked_parent(uuid, uuid);
DROP FUNCTION IF EXISTS public.is_parent(uuid);
DROP FUNCTION IF EXISTS public.is_admin(uuid);
