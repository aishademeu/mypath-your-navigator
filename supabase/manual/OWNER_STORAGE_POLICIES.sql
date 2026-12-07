-- READ-ONLY AUDIT ONLY. Do not add direct authenticated Storage CRUD policies
-- for the current MyPath evidence-upload architecture.
--
-- Evidence uploads use server-issued signed upload tokens. The server validates
-- the uploaded bytes and registers metadata through a trusted server-side RPC.
-- Evidence downloads use server-issued signed URLs. These service-role operations
-- do not require authenticated browser policies on storage.objects.
--
-- Adding browser SELECT/INSERT/UPDATE/DELETE policies here would create a second
-- access path and could bypass server-side validation, metadata registration,
-- and quota enforcement. Do not run CREATE POLICY or DROP POLICY statements
-- for the current architecture.
--
-- If direct browser Storage access is introduced in a future design, it requires
-- a separate security review covering ownership, portfolio-item membership,
-- MIME/size validation, quota enforcement, and lifecycle cleanup.

SELECT
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE schemaname = 'storage'
  AND tablename = 'objects'
ORDER BY policyname;
