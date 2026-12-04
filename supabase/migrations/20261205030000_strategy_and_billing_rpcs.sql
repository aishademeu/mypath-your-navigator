-- Transactional strategy plan replacement. Called only by the trusted server runtime.
CREATE OR REPLACE FUNCTION public.replace_active_strategy_plan(
  p_user_id uuid,
  p_title text,
  p_focus text,
  p_plan_30_days jsonb,
  p_plan_90_days jsonb,
  p_weekly_goals jsonb
) RETURNS public.strategy_plans
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE created_plan public.strategy_plans;
BEGIN
  IF p_user_id IS NULL OR length(trim(coalesce(p_title, ''))) = 0 OR
     length(trim(coalesce(p_focus, ''))) = 0 OR
     jsonb_typeof(p_plan_30_days) <> 'array' OR
     jsonb_typeof(p_plan_90_days) <> 'array' OR
     jsonb_typeof(p_weekly_goals) <> 'array' THEN
    RAISE EXCEPTION 'Invalid strategy plan payload';
  END IF;

  UPDATE public.strategy_plans
  SET status = 'superseded', updated_at = now()
  WHERE user_id = p_user_id AND status = 'active';

  INSERT INTO public.strategy_plans (
    user_id, title, focus, plan_30_days, plan_90_days, weekly_goals, version, status, review_due_at
  )
  VALUES (
    p_user_id, trim(p_title), trim(p_focus), p_plan_30_days, p_plan_90_days, p_weekly_goals,
    COALESCE((SELECT max(version) + 1 FROM public.strategy_plans WHERE user_id = p_user_id), 1),
    'active', now() + interval '7 days'
  )
  RETURNING * INTO created_plan;

  RETURN created_plan;
END;
$$;
REVOKE ALL ON FUNCTION public.replace_active_strategy_plan(uuid,text,text,jsonb,jsonb,jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.replace_active_strategy_plan(uuid,text,text,jsonb,jsonb,jsonb) TO service_role;

-- Apply a verified provider subscription event idempotently. Provider signature
-- verification must happen before this function is called by a webhook handler.
CREATE OR REPLACE FUNCTION public.apply_provider_subscription_event(
  p_event_id text,
  p_provider text,
  p_event_type text,
  p_user_id uuid,
  p_plan text,
  p_status text,
  p_period_end timestamptz,
  p_customer_id text DEFAULT NULL,
  p_subscription_id text DEFAULT NULL,
  p_cancel_at_period_end boolean DEFAULT false
) RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE inserted_count integer;
BEGIN
  IF p_event_id IS NULL OR length(p_event_id) > 255 OR
     p_provider IS NULL OR length(p_provider) > 40 OR
     p_event_type IS NULL OR length(p_event_type) > 120 OR
     p_user_id IS NULL OR p_plan NOT IN ('free','pro') OR
     p_status NOT IN ('active','inactive','past_due','canceled','incomplete') THEN
    RAISE EXCEPTION 'Invalid subscription event payload';
  END IF;

  INSERT INTO public.payment_provider_events(id, provider, event_type)
  VALUES (p_event_id, p_provider, p_event_type)
  ON CONFLICT (id) DO NOTHING;
  GET DIAGNOSTICS inserted_count = ROW_COUNT;
  IF inserted_count = 0 THEN
    RETURN false;
  END IF;

  INSERT INTO public.subscriptions (
    user_id, plan, status, current_period_end, provider,
    provider_customer_id, provider_subscription_id, cancel_at_period_end,
    canceled_at, last_payment_at, updated_at
  )
  VALUES (
    p_user_id, p_plan, p_status, p_period_end, p_provider,
    p_customer_id, p_subscription_id, p_cancel_at_period_end,
    CASE WHEN p_status = 'canceled' THEN now() ELSE NULL END,
    CASE WHEN p_event_type IN ('invoice.paid','payment.succeeded','subscription.renewed') THEN now() ELSE NULL END,
    now()
  )
  ON CONFLICT (user_id) DO UPDATE SET
    plan = EXCLUDED.plan,
    status = EXCLUDED.status,
    current_period_end = EXCLUDED.current_period_end,
    provider = EXCLUDED.provider,
    provider_customer_id = COALESCE(EXCLUDED.provider_customer_id, subscriptions.provider_customer_id),
    provider_subscription_id = COALESCE(EXCLUDED.provider_subscription_id, subscriptions.provider_subscription_id),
    cancel_at_period_end = EXCLUDED.cancel_at_period_end,
    canceled_at = EXCLUDED.canceled_at,
    last_payment_at = COALESCE(EXCLUDED.last_payment_at, subscriptions.last_payment_at),
    updated_at = now();

  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.apply_provider_subscription_event(text,text,text,uuid,text,text,timestamptz,text,text,boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.apply_provider_subscription_event(text,text,text,uuid,text,text,timestamptz,text,text,boolean) TO service_role;
