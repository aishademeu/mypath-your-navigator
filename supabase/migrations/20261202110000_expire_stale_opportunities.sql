-- Keep the public opportunity catalogue from advertising past application windows.
-- Fixed deadlines become expired; annual estimates require human review instead.
UPDATE public.opportunities
SET
  status = CASE
    WHEN deadline_type = 'annual_estimate' THEN 'needs_review'
    ELSE 'expired'
  END,
  updated_at = now()
WHERE deadline_date < CURRENT_DATE
  AND status = 'approved'
  AND deadline_type IN ('fixed', 'annual_estimate');
