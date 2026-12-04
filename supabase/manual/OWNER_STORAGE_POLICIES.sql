-- RUN ONLY from the Supabase SQL Editor as the project database owner.
-- The ordinary migration role used by the current automation does not own storage.objects.
-- This policy set keeps the evidence bucket private and confines object access to each
-- authenticated user's own first-level folder: <auth.uid()>/<portfolio-item>/<random-file>.
-- The application continues to use server-issued signed upload/download URLs.

DROP POLICY IF EXISTS "Evidence owner can read own objects" ON storage.objects;
CREATE POLICY "Evidence owner can read own objects"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'evidence'
  AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
);

DROP POLICY IF EXISTS "Evidence owner can upload own objects" ON storage.objects;
CREATE POLICY "Evidence owner can upload own objects"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'evidence'
  AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
);

DROP POLICY IF EXISTS "Evidence owner can update own objects" ON storage.objects;
CREATE POLICY "Evidence owner can update own objects"
ON storage.objects FOR UPDATE TO authenticated
USING (
  bucket_id = 'evidence'
  AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
)
WITH CHECK (
  bucket_id = 'evidence'
  AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
);

DROP POLICY IF EXISTS "Evidence owner can delete own objects" ON storage.objects;
CREATE POLICY "Evidence owner can delete own objects"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'evidence'
  AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
);
