-- Evaluate auth identity helpers once per statement in the remaining owner/admin policies.
-- Policy names, roles, commands, and access predicates are otherwise preserved.

DROP POLICY IF EXISTS "own progress" ON public.application_progress;
CREATE POLICY "own progress" ON public.application_progress
  FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "own chat" ON public.chat_messages;
CREATE POLICY "own chat" ON public.chat_messages
  FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "own consent_log insert" ON public.consent_log;
CREATE POLICY "own consent_log insert" ON public.consent_log
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "own consent_log select" ON public.consent_log;
CREATE POLICY "own consent_log select" ON public.consent_log
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id OR (SELECT private.is_admin()));

DROP POLICY IF EXISTS "own discovery sessions" ON public.discovery_sessions;
CREATE POLICY "own discovery sessions" ON public.discovery_sessions
  FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "admin manual payments update" ON public.manual_payments;
CREATE POLICY "admin manual payments update" ON public.manual_payments
  FOR UPDATE TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "own manual payments insert" ON public.manual_payments;
CREATE POLICY "own manual payments insert" ON public.manual_payments
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "own manual payments select" ON public.manual_payments;
CREATE POLICY "own manual payments select" ON public.manual_payments
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id OR (SELECT private.is_admin()));

DROP POLICY IF EXISTS "own onboarding" ON public.onboarding;
CREATE POLICY "own onboarding" ON public.onboarding
  FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "own unlocks insert" ON public.opportunity_unlocks;
CREATE POLICY "own unlocks insert" ON public.opportunity_unlocks
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "own unlocks select" ON public.opportunity_unlocks;
CREATE POLICY "own unlocks select" ON public.opportunity_unlocks
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "own unlocks update" ON public.opportunity_unlocks;
CREATE POLICY "own unlocks update" ON public.opportunity_unlocks
  FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "admin payments update" ON public.payments;
CREATE POLICY "admin payments update" ON public.payments
  FOR UPDATE TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "own payments insert" ON public.payments;
CREATE POLICY "own payments insert" ON public.payments
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "own payments select" ON public.payments;
CREATE POLICY "own payments select" ON public.payments
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id OR (SELECT private.is_admin()));

DROP POLICY IF EXISTS "reports read admin or own" ON public.reports;
CREATE POLICY "reports read admin or own" ON public.reports
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id OR (SELECT private.is_admin()));

DROP POLICY IF EXISTS "reports update admin only" ON public.reports;
CREATE POLICY "reports update admin only" ON public.reports
  FOR UPDATE TO authenticated
  USING ((SELECT private.is_admin()))
  WITH CHECK ((SELECT private.is_admin()));

DROP POLICY IF EXISTS "own saved" ON public.saved_opportunities;
CREATE POLICY "own saved" ON public.saved_opportunities
  FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "own subscription select" ON public.subscriptions;
CREATE POLICY "own subscription select" ON public.subscriptions
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);
