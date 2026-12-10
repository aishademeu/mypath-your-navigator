-- Fail closed for Pro entitlements: a missing period end must never grant access.
-- The previous predicate treated NULL current_period_end as active indefinitely.
CREATE OR REPLACE FUNCTION public.is_pro(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.subscriptions
    WHERE user_id = _user_id
      AND plan = 'pro'
      AND status = 'active'
      AND current_period_end IS NOT NULL
      AND current_period_end > now()
  )
$$;
