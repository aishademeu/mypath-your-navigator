-- Prevent authenticated users from assigning themselves the privileged admin role.
-- Parent/student account selection remains self-service; admin promotion is reserved
-- for trusted server-side operations using the service role.

CREATE OR REPLACE FUNCTION public.prevent_profile_admin_role_escalation()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public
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
