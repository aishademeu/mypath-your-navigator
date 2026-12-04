-- Allow the internal placeholder state used by the verified opportunity seed.
-- Hidden opportunities remain excluded from public discovery by status filtering.
ALTER TABLE public.opportunities
  DROP CONSTRAINT IF EXISTS opportunities_status_check;

ALTER TABLE public.opportunities
  ADD CONSTRAINT opportunities_status_check
  CHECK (status IN ('approved', 'pending_review', 'rejected', 'expired', 'hidden'));
