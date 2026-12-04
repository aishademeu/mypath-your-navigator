-- Consolidate owner/admin SELECT policies on the remaining core account tables.
-- Preserve existing access: owners retain CRUD, admins retain read-only access.
-- Auth identity helpers are wrapped in scalar SELECTs for statement-level evaluation.

-- Applications (legacy table retained; saved_opportunities remains the active UI model).
DROP POLICY IF EXISTS "own applications modify" ON public.applications;
DROP POLICY IF EXISTS "own applications select" ON public.applications;
CREATE POLICY "read own or admin applications" ON public.applications
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id OR (SELECT private.is_admin()));
CREATE POLICY "insert own applications" ON public.applications
  FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "update own applications" ON public.applications
  FOR UPDATE TO authenticated USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "delete own applications" ON public.applications
  FOR DELETE TO authenticated USING ((SELECT auth.uid()) = user_id);

-- Career hypotheses.
DROP POLICY IF EXISTS "admin read hypotheses" ON public.career_hypotheses;
DROP POLICY IF EXISTS "own career hypotheses" ON public.career_hypotheses;
CREATE POLICY "read own or admin career hypotheses" ON public.career_hypotheses
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id OR (SELECT private.is_admin()));
CREATE POLICY "insert own career hypotheses" ON public.career_hypotheses
  FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "update own career hypotheses" ON public.career_hypotheses
  FOR UPDATE TO authenticated USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "delete own career hypotheses" ON public.career_hypotheses
  FOR DELETE TO authenticated USING ((SELECT auth.uid()) = user_id);

-- Mentor messages.
DROP POLICY IF EXISTS "own mentor_messages modify" ON public.mentor_messages;
DROP POLICY IF EXISTS "own mentor_messages select" ON public.mentor_messages;
CREATE POLICY "read own or admin mentor messages" ON public.mentor_messages
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id OR (SELECT private.is_admin()));
CREATE POLICY "insert own mentor messages" ON public.mentor_messages
  FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "update own mentor messages" ON public.mentor_messages
  FOR UPDATE TO authenticated USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "delete own mentor messages" ON public.mentor_messages
  FOR DELETE TO authenticated USING ((SELECT auth.uid()) = user_id);

-- MyPath actions.
DROP POLICY IF EXISTS "admin read actions" ON public.my_path_actions;
DROP POLICY IF EXISTS "own my path actions" ON public.my_path_actions;
CREATE POLICY "read own or admin my path actions" ON public.my_path_actions
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id OR (SELECT private.is_admin()));
CREATE POLICY "insert own my path actions" ON public.my_path_actions
  FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "update own my path actions" ON public.my_path_actions
  FOR UPDATE TO authenticated USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "delete own my path actions" ON public.my_path_actions
  FOR DELETE TO authenticated USING ((SELECT auth.uid()) = user_id);

-- Portfolio parent table.
DROP POLICY IF EXISTS "own portfolio modify" ON public.portfolios;
DROP POLICY IF EXISTS "own portfolio select" ON public.portfolios;
CREATE POLICY "read own or admin portfolios" ON public.portfolios
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id OR (SELECT private.is_admin()));
CREATE POLICY "insert own portfolios" ON public.portfolios
  FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "update own portfolios" ON public.portfolios
  FOR UPDATE TO authenticated USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "delete own portfolios" ON public.portfolios
  FOR DELETE TO authenticated USING ((SELECT auth.uid()) = user_id);

-- Profiles.
DROP POLICY IF EXISTS "admin read profiles" ON public.profiles;
DROP POLICY IF EXISTS "own profile select" ON public.profiles;
DROP POLICY IF EXISTS "own profile insert" ON public.profiles;
DROP POLICY IF EXISTS "own profile update" ON public.profiles;
CREATE POLICY "read own or admin profiles" ON public.profiles
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = id OR (SELECT private.is_admin()));
CREATE POLICY "insert own profile" ON public.profiles
  FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = id);
CREATE POLICY "update own profile" ON public.profiles
  FOR UPDATE TO authenticated USING ((SELECT auth.uid()) = id)
  WITH CHECK ((SELECT auth.uid()) = id);

-- Reminders.
DROP POLICY IF EXISTS "own reminders modify" ON public.reminders;
DROP POLICY IF EXISTS "own reminders select" ON public.reminders;
CREATE POLICY "read own or admin reminders" ON public.reminders
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id OR (SELECT private.is_admin()));
CREATE POLICY "insert own reminders" ON public.reminders
  FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "update own reminders" ON public.reminders
  FOR UPDATE TO authenticated USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "delete own reminders" ON public.reminders
  FOR DELETE TO authenticated USING ((SELECT auth.uid()) = user_id);
