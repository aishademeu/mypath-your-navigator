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


-- RLS policies need this helper to bypass profiles RLS without exposing arbitrary
-- user-ID probing through PostgREST RPC.
CREATE OR REPLACE FUNCTION public.is_admin(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $function$
  SELECT _user_id = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM public.profiles
      WHERE id = _user_id
        AND role = 'admin'
    );
$function$;

REVOKE ALL ON FUNCTION public.is_admin(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin(uuid) TO authenticated;


-- Do not expose entire student rows to parents through broad SELECT policies.
-- Parent data is now served by getParentStudentOverviewFn, which checks an
-- approved parent_student_links row and returns only an explicit column allowlist.
DROP POLICY IF EXISTS "linked parent view profile" ON public.profiles;
DROP POLICY IF EXISTS "linked parent view actions" ON public.my_path_actions;
DROP POLICY IF EXISTS "linked parent view hypotheses" ON public.career_hypotheses;
DROP POLICY IF EXISTS "linked parent view portfolio" ON public.portfolio_items;

-- The parent overview no longer relies on the broad linked-parent helper.
DROP FUNCTION IF EXISTS public.is_linked_parent(uuid, uuid);

-- The public opportunities policy is evaluated for anon as well as authenticated.
-- Admin access is already covered by the separate authenticated ALL policy.
ALTER POLICY "Public read access for approved opportunities"
  ON public.opportunities
  USING (status = 'approved');
