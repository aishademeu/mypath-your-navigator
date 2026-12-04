-- MyPath Growth Intelligence + School Collaboration + Billing lifecycle foundation.
-- Additive migration: no existing student records are modified or deleted.
-- Sensitive records are written only by trusted server-side service-role functions.

CREATE TABLE IF NOT EXISTS public.strategy_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  focus text NOT NULL,
  plan_30_days jsonb NOT NULL DEFAULT '[]'::jsonb,
  plan_90_days jsonb NOT NULL DEFAULT '[]'::jsonb,
  weekly_goals jsonb NOT NULL DEFAULT '[]'::jsonb,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','completed','superseded','paused')),
  version integer NOT NULL DEFAULT 1 CHECK (version > 0),
  review_due_at timestamptz NOT NULL DEFAULT (now() + interval '7 days'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS strategy_plans_one_active_per_user
  ON public.strategy_plans(user_id) WHERE status = 'active';
CREATE INDEX IF NOT EXISTS strategy_plans_user_created_idx
  ON public.strategy_plans(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.strategy_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id uuid NOT NULL REFERENCES public.strategy_plans(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  wins text[] NOT NULL DEFAULT '{}',
  blockers text[] NOT NULL DEFAULT '{}',
  reflection text,
  next_week_adjustments jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS strategy_reviews_user_created_idx
  ON public.strategy_reviews(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.opportunity_eligibility_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  opportunity_id text NOT NULL,
  result jsonb NOT NULL,
  checked_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS opportunity_eligibility_user_checked_idx
  ON public.opportunity_eligibility_reviews(user_id, checked_at DESC);

CREATE TABLE IF NOT EXISTS public.portfolio_audits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  target_opportunity_id text,
  score integer NOT NULL CHECK (score BETWEEN 0 AND 100),
  strengths jsonb NOT NULL DEFAULT '[]'::jsonb,
  gaps jsonb NOT NULL DEFAULT '[]'::jsonb,
  section_coverage jsonb NOT NULL DEFAULT '{}'::jsonb,
  next_steps jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS portfolio_audits_user_created_idx
  ON public.portfolio_audits(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.readiness_snapshots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  score integer NOT NULL CHECK (score BETWEEN 0 AND 100),
  dimensions jsonb NOT NULL DEFAULT '[]'::jsonb,
  evidence_summary jsonb NOT NULL DEFAULT '{}'::jsonb,
  next_steps jsonb NOT NULL DEFAULT '[]'::jsonb,
  calculation_version text NOT NULL DEFAULT 'v2',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS readiness_snapshots_user_created_idx
  ON public.readiness_snapshots(user_id, created_at DESC);

-- A school workspace does not grant access to student records by itself.
-- Students must explicitly approve each scoped share, and can revoke it at any time.
CREATE TABLE IF NOT EXISTS public.school_workspaces (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (length(trim(name)) BETWEEN 2 AND 120),
  created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  invite_code_hash text UNIQUE,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.school_memberships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.school_workspaces(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('owner','educator','counselor')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('pending','active','revoked')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(workspace_id, user_id)
);
CREATE INDEX IF NOT EXISTS school_memberships_user_idx
  ON public.school_memberships(user_id, status);
CREATE TABLE IF NOT EXISTS public.school_student_shares (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.school_workspaces(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  granted_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  scopes text[] NOT NULL DEFAULT ARRAY['readiness_summary','portfolio_summary']::text[],
  status text NOT NULL DEFAULT 'approved' CHECK (status IN ('approved','revoked','expired')),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '90 days'),
  created_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz,
  CHECK (scopes <@ ARRAY['readiness_summary','portfolio_summary','application_summary']::text[])
);
CREATE UNIQUE INDEX IF NOT EXISTS school_student_shares_active_unique
  ON public.school_student_shares(workspace_id, student_id) WHERE status = 'approved';
CREATE INDEX IF NOT EXISTS school_student_shares_student_idx
  ON public.school_student_shares(student_id, status);

ALTER TABLE public.chat_messages
  ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT 'general'
  CHECK (mode IN ('general','career','academic','applications','startup','research','portfolio'));

ALTER TABLE public.subscriptions
  ADD COLUMN IF NOT EXISTS provider text,
  ADD COLUMN IF NOT EXISTS provider_customer_id text,
  ADD COLUMN IF NOT EXISTS provider_subscription_id text,
  ADD COLUMN IF NOT EXISTS cancel_at_period_end boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS canceled_at timestamptz,
  ADD COLUMN IF NOT EXISTS last_payment_at timestamptz;

CREATE UNIQUE INDEX IF NOT EXISTS subscriptions_provider_subscription_unique
  ON public.subscriptions(provider, provider_subscription_id)
  WHERE provider IS NOT NULL AND provider_subscription_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.payment_provider_events (
  id text PRIMARY KEY,
  provider text NOT NULL,
  event_type text NOT NULL,
  processed_at timestamptz NOT NULL DEFAULT now()
);

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'strategy_plans','strategy_reviews','opportunity_eligibility_reviews',
    'portfolio_audits','readiness_snapshots','school_workspaces',
    'school_memberships','school_student_shares','payment_provider_events'
  ] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('GRANT ALL ON TABLE public.%I TO service_role', t);
  END LOOP;
END $$;

DROP POLICY IF EXISTS "Users can read own strategy plans" ON public.strategy_plans;
CREATE POLICY "Users can read own strategy plans" ON public.strategy_plans
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
DROP POLICY IF EXISTS "Users can read own strategy reviews" ON public.strategy_reviews;
CREATE POLICY "Users can read own strategy reviews" ON public.strategy_reviews
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
DROP POLICY IF EXISTS "Users can read own eligibility reviews" ON public.opportunity_eligibility_reviews;
CREATE POLICY "Users can read own eligibility reviews" ON public.opportunity_eligibility_reviews
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
DROP POLICY IF EXISTS "Users can read own portfolio audits" ON public.portfolio_audits;
CREATE POLICY "Users can read own portfolio audits" ON public.portfolio_audits
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
DROP POLICY IF EXISTS "Users can read own readiness history" ON public.readiness_snapshots;
CREATE POLICY "Users can read own readiness history" ON public.readiness_snapshots
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "School members can read their workspace" ON public.school_workspaces;
CREATE POLICY "School members can read their workspace" ON public.school_workspaces
  FOR SELECT TO authenticated USING (
    EXISTS (
      SELECT 1 FROM public.school_memberships m
      WHERE m.workspace_id = school_workspaces.id AND m.user_id = (SELECT auth.uid()) AND m.status = 'active'
    )
  );
DROP POLICY IF EXISTS "Members can read own school memberships" ON public.school_memberships;
CREATE POLICY "Members can read own school memberships" ON public.school_memberships
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
DROP POLICY IF EXISTS "Students and authorized educators can read school shares" ON public.school_student_shares;
CREATE POLICY "Students and authorized educators can read school shares" ON public.school_student_shares
  FOR SELECT TO authenticated USING (
    student_id = (SELECT auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.school_memberships m
      WHERE m.workspace_id = school_student_shares.workspace_id
        AND m.user_id = (SELECT auth.uid()) AND m.status = 'active'
    )
  );

-- No direct authenticated writes to strategy, audit, school access, or payment events.
REVOKE INSERT, UPDATE, DELETE ON public.strategy_plans, public.strategy_reviews,
  public.opportunity_eligibility_reviews, public.portfolio_audits,
  public.readiness_snapshots, public.school_workspaces, public.school_memberships,
  public.school_student_shares, public.payment_provider_events FROM authenticated;
GRANT SELECT ON public.strategy_plans, public.strategy_reviews,
  public.opportunity_eligibility_reviews, public.portfolio_audits,
  public.readiness_snapshots, public.school_workspaces, public.school_memberships,
  public.school_student_shares TO authenticated;
