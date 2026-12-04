-- Consolidate overlapping SELECT policies on the core opportunity and student-data tables.
-- Access semantics are preserved: public sees approved opportunities; admins can see all
-- opportunities; students own their portfolio/evidence; admins can read portfolio/evidence.
-- The (SELECT auth.uid()) form lets PostgreSQL evaluate the auth identity once per statement.

-- Opportunities: one read policy, plus separate admin write policies.
DROP POLICY IF EXISTS "Admin write opportunities" ON public.opportunities;
DROP POLICY IF EXISTS "Public read access for approved opportunities" ON public.opportunities;

CREATE POLICY "Public and admin read opportunities"
  ON public.opportunities
  FOR SELECT
  TO anon, authenticated
  USING (
    status = 'approved'
    OR (SELECT private.is_admin())
  );

CREATE POLICY "Admin insert opportunities"
  ON public.opportunities
  FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT private.is_admin()));

CREATE POLICY "Admin update opportunities"
  ON public.opportunities
  FOR UPDATE
  TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

CREATE POLICY "Admin delete opportunities"
  ON public.opportunities
  FOR DELETE
  TO authenticated
  USING ((SELECT private.is_admin()));

-- Portfolio: one SELECT policy combines owner and admin-read access.
DROP POLICY IF EXISTS "own portfolio" ON public.portfolio_items;
DROP POLICY IF EXISTS "admin read portfolio" ON public.portfolio_items;

CREATE POLICY "read own or admin portfolio"
  ON public.portfolio_items
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id OR (SELECT private.is_admin()));

CREATE POLICY "insert own portfolio"
  ON public.portfolio_items
  FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "update own portfolio"
  ON public.portfolio_items
  FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "delete own portfolio"
  ON public.portfolio_items
  FOR DELETE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- Evidence: admins retain read-only access; mutations remain owner-only.
DROP POLICY IF EXISTS "own evidence modify" ON public.evidence;
DROP POLICY IF EXISTS "own evidence select" ON public.evidence;

CREATE POLICY "read own or admin evidence"
  ON public.evidence
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id OR (SELECT private.is_admin()));

CREATE POLICY "insert own evidence"
  ON public.evidence
  FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "update own evidence"
  ON public.evidence
  FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "delete own evidence"
  ON public.evidence
  FOR DELETE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);
