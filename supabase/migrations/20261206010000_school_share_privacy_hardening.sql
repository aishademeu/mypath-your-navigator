-- Restrict direct student-share reads to the student who granted consent.
-- Educator dashboards use the server-side service-role function after membership checks.
DROP POLICY IF EXISTS "Students and authorized educators can read school shares"
  ON public.school_student_shares;

DROP POLICY IF EXISTS "Students can read their own school shares"
  ON public.school_student_shares;

CREATE POLICY "Students can read their own school shares"
  ON public.school_student_shares
  FOR SELECT TO authenticated
  USING (student_id = (SELECT auth.uid()));
