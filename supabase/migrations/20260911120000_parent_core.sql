-- Parent account foundation.
-- Browser clients may read their own link rows, but all mutations are routed
-- through authenticated server functions using the service role.

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS role text NOT NULL DEFAULT 'student',
  ADD COLUMN IF NOT EXISTS banner_url text,
  ADD COLUMN IF NOT EXISTS mini_bio text;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.profiles'::regclass
      AND conname = 'profiles_role_check'
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_role_check
      CHECK (role IN ('student', 'parent', 'admin'));
  END IF;
END
$$;

CREATE TABLE IF NOT EXISTS public.parent_student_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  invite_code text,
  invite_expires_at timestamptz,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Bring manually-created or older installations up to the same contract.
ALTER TABLE public.parent_student_links
  ADD COLUMN IF NOT EXISTS invite_code text,
  ADD COLUMN IF NOT EXISTS invite_expires_at timestamptz,
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

-- Older installations may have allowed email-only invitations with a NULL student_id.
-- Enforce the current account-to-account contract only when no legacy NULL rows remain.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM public.parent_student_links
    WHERE student_id IS NULL
  ) THEN
    ALTER TABLE public.parent_student_links
      ALTER COLUMN student_id SET NOT NULL;
  END IF;
END
$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.parent_student_links'::regclass
      AND conname = 'parent_student_links_status_check'
  ) THEN
    ALTER TABLE public.parent_student_links
      ADD CONSTRAINT parent_student_links_status_check
      CHECK (status IN ('pending', 'approved', 'rejected'));
  END IF;
END
$$;

CREATE UNIQUE INDEX IF NOT EXISTS idx_parent_student_links_invite_code
  ON public.parent_student_links (invite_code)
  WHERE invite_code IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_parent_student_links_student_status
  ON public.parent_student_links (student_id, status);

CREATE INDEX IF NOT EXISTS idx_parent_student_links_parent_status
  ON public.parent_student_links (parent_id, status);

ALTER TABLE public.parent_student_links ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.parent_student_links TO authenticated;
GRANT ALL ON public.parent_student_links TO service_role;

DROP POLICY IF EXISTS "parent or student links access" ON public.parent_student_links;
DROP POLICY IF EXISTS "owner can view link" ON public.parent_student_links;
DROP POLICY IF EXISTS "owner can insert link" ON public.parent_student_links;
DROP POLICY IF EXISTS "users can view own parent links" ON public.parent_student_links;

CREATE POLICY "users can view own parent links"
  ON public.parent_student_links
  FOR SELECT TO authenticated
  USING (
    (SELECT auth.uid()) = parent_id
    OR (SELECT auth.uid()) = student_id
  );
