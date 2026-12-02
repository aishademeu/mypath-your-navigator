-- Evidence metadata must only be written by trusted server-side operations.
-- The browser may read and delete its own evidence, but cannot forge proof metadata
-- or mark arbitrary records public. Service-role server functions retain full access.

DROP POLICY IF EXISTS "insert own evidence" ON public.evidence;
DROP POLICY IF EXISTS "update own evidence" ON public.evidence;

REVOKE INSERT, UPDATE ON TABLE public.evidence FROM authenticated;

-- Keep explicit least-privilege access for the current portfolio UI.
GRANT SELECT, DELETE ON TABLE public.evidence TO authenticated;
GRANT ALL ON TABLE public.evidence TO service_role;
