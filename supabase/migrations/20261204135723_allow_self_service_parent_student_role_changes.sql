-- Parent/student is a self-selected account type, not an access grant.
-- Parent data access still requires a separately approved parent_student_links row.
-- Only admin assignment is privileged and must remain server-only.
CREATE OR REPLACE FUNCTION public.prevent_profile_admin_role_escalation()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NEW.role = 'admin' THEN
    RAISE EXCEPTION 'The admin role can only be assigned by a trusted server operation'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;
