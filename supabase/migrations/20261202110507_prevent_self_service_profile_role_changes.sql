-- Prevent authenticated users from changing their own account role.
-- Trusted service-role operations can still manage roles because auth.uid() is NULL.
CREATE OR REPLACE FUNCTION public.prevent_profile_admin_role_escalation()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog
AS $$
BEGIN
  IF auth.uid() IS NOT NULL THEN
    IF TG_OP = 'INSERT' AND NEW.role = 'admin' THEN
      RAISE EXCEPTION 'The admin role can only be assigned by a trusted server operation'
        USING ERRCODE = '42501';
    END IF;

    IF TG_OP = 'UPDATE' AND NEW.role IS DISTINCT FROM OLD.role THEN
      RAISE EXCEPTION 'Account roles can only be changed by a trusted server operation'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;
