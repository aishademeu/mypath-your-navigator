CREATE TABLE IF NOT EXISTS public.school_workspace_invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.school_workspaces(id) ON DELETE CASCADE,
  code_hash text NOT NULL UNIQUE,
  purpose text NOT NULL DEFAULT 'student_share' CHECK (purpose = 'student_share'),
  created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  expires_at timestamptz NOT NULL,
  max_uses integer NOT NULL DEFAULT 100 CHECK (max_uses BETWEEN 1 AND 500),
  uses_count integer NOT NULL DEFAULT 0 CHECK (uses_count >= 0),
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.school_workspace_invites ENABLE ROW LEVEL SECURITY;
GRANT ALL ON TABLE public.school_workspace_invites TO service_role;
REVOKE ALL ON TABLE public.school_workspace_invites FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.consume_school_workspace_invite(p_code_hash text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE workspace uuid;
BEGIN
  UPDATE public.school_workspace_invites
  SET uses_count = uses_count + 1
  WHERE code_hash = p_code_hash
    AND purpose = 'student_share'
    AND revoked_at IS NULL
    AND expires_at > now()
    AND uses_count < max_uses
  RETURNING workspace_id INTO workspace;
  RETURN workspace;
END;
$$;
REVOKE ALL ON FUNCTION public.consume_school_workspace_invite(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_school_workspace_invite(text) TO service_role;
