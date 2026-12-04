-- =========================================================================
-- MyPath: extend opportunities schema for the verified seed catalog.
-- This migration intentionally runs before 20261101160000_seed_verified_opportunities.
-- All additions are idempotent so hosted databases with a partial schema remain safe.
-- =========================================================================

ALTER TABLE public.opportunities
  ADD COLUMN IF NOT EXISTS slug text,
  ADD COLUMN IF NOT EXISTS title_i18n jsonb,
  ADD COLUMN IF NOT EXISTS summary_i18n jsonb,
  ADD COLUMN IF NOT EXISTS description_i18n jsonb,
  ADD COLUMN IF NOT EXISTS organization text,
  ADD COLUMN IF NOT EXISTS directions text[],
  ADD COLUMN IF NOT EXISTS requirements_checklist jsonb,
  ADD COLUMN IF NOT EXISTS official_url text,
  ADD COLUMN IF NOT EXISTS cost_type text,
  ADD COLUMN IF NOT EXISTS cost_amount numeric,
  ADD COLUMN IF NOT EXISTS cost_currency text,
  ADD COLUMN IF NOT EXISTS location text,
  ADD COLUMN IF NOT EXISTS eligibility_countries text[],
  ADD COLUMN IF NOT EXISTS excluded_countries text[],
  ADD COLUMN IF NOT EXISTS citizenship_rule text,
  ADD COLUMN IF NOT EXISTS citizenship_note text,
  ADD COLUMN IF NOT EXISTS language_requirements jsonb,
  ADD COLUMN IF NOT EXISTS deadline_type text,
  ADD COLUMN IF NOT EXISTS deadline_date date,
  ADD COLUMN IF NOT EXISTS cycle_year integer,
  ADD COLUMN IF NOT EXISTS translation_source text,
  ADD COLUMN IF NOT EXISTS verified_at timestamptz,
  ADD COLUMN IF NOT EXISTS verified_by text,
  ADD COLUMN IF NOT EXISTS verification_note text;

-- The seed uses ON CONFLICT (slug); a unique index also permits legacy rows
-- without a slug while preventing duplicate catalog identifiers.
CREATE UNIQUE INDEX IF NOT EXISTS opportunities_slug_unique
  ON public.opportunities (slug);

-- Internal seed/test placeholders may be hidden from public discovery.
-- Keep all existing workflow states while allowing this explicit internal state.
ALTER TABLE public.opportunities
  DROP CONSTRAINT IF EXISTS opportunities_status_check;

ALTER TABLE public.opportunities
  ADD CONSTRAINT opportunities_status_check
  CHECK (status IN ('approved', 'pending_review', 'rejected', 'expired', 'hidden'));
