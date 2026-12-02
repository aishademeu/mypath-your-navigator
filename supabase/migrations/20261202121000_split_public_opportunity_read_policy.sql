-- Keep the anonymous SELECT policy independent of private-schema helpers.
DROP POLICY IF EXISTS "Public and admin read opportunities" ON public.opportunities;

CREATE POLICY "Public read approved opportunities"
  ON public.opportunities
  FOR SELECT
  TO anon
  USING (status = 'approved');

CREATE POLICY "Authenticated read opportunities"
  ON public.opportunities
  FOR SELECT
  TO authenticated
  USING (
    status = 'approved'
    OR (SELECT private.is_admin())
  );
