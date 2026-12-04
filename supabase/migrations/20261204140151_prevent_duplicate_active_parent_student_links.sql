-- One active relationship per parent/student pair. Student-owned invite placeholders
-- use parent_id = student_id and are intentionally excluded. Rejected requests do
-- not block a future invite; pending and approved links are unique.
CREATE UNIQUE INDEX IF NOT EXISTS parent_student_links_unique_active_pair
  ON public.parent_student_links (parent_id, student_id)
  WHERE parent_id <> student_id
    AND status IN ('pending', 'approved');
