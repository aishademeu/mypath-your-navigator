-- Make evidence upload finalization idempotent for network retries.
-- A signed upload path may only be registered once. Repeated completion with
-- identical metadata returns the existing row; conflicting reuse is rejected.

CREATE UNIQUE INDEX IF NOT EXISTS evidence_unique_file_storage_path
  ON public.evidence (storage_path_or_url)
  WHERE kind = 'file';

CREATE OR REPLACE FUNCTION public.insert_evidence_with_quota(
  p_user_id uuid,
  p_item_id uuid,
  p_storage_path text,
  p_title text,
  p_file_size_bytes bigint,
  p_mime_type text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog, public
AS $function$
DECLARE
  current_usage bigint;
  inserted_id uuid;
  existing_id uuid;
  existing_item_id uuid;
  existing_title text;
  existing_size bigint;
  existing_mime text;
BEGIN
  IF p_user_id IS NULL OR p_item_id IS NULL THEN
    RAISE EXCEPTION 'Evidence owner and portfolio item are required' USING ERRCODE = '22023';
  END IF;
  IF p_file_size_bytes IS NULL OR p_file_size_bytes < 1 OR p_file_size_bytes > 10485760 THEN
    RAISE EXCEPTION 'Evidence file size is outside the allowed range' USING ERRCODE = '22023';
  END IF;
  IF p_mime_type IS NULL OR p_mime_type NOT IN ('application/pdf', 'image/png', 'image/jpeg', 'image/webp') THEN
    RAISE EXCEPTION 'Evidence MIME type is not allowed' USING ERRCODE = '22023';
  END IF;
  IF p_title IS NULL OR length(btrim(p_title)) NOT BETWEEN 1 AND 120 THEN
    RAISE EXCEPTION 'Evidence title must be between 1 and 120 characters' USING ERRCODE = '22023';
  END IF;
  IF p_storage_path IS NULL OR length(p_storage_path) > 300
     OR p_storage_path !~ ('^' || p_user_id::text || '/' || p_item_id::text || '/[0-9a-fA-F-]{36}\.(pdf|png|jpg|webp)$') THEN
    RAISE EXCEPTION 'Evidence storage path is invalid' USING ERRCODE = '22023';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.portfolio_items
    WHERE id = p_item_id AND user_id = p_user_id
  ) THEN
    RAISE EXCEPTION 'Portfolio item not found or not owned by user' USING ERRCODE = '42501';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended(p_user_id::text, 0));

  SELECT id, item_id, title, file_size_bytes, mime_type
    INTO existing_id, existing_item_id, existing_title, existing_size, existing_mime
    FROM public.evidence
    WHERE user_id = p_user_id
      AND storage_path_or_url = p_storage_path
      AND kind = 'file'
    LIMIT 1;

  IF FOUND THEN
    IF existing_item_id = p_item_id
       AND existing_title = btrim(p_title)
       AND existing_size = p_file_size_bytes
       AND existing_mime = p_mime_type THEN
      RETURN existing_id;
    END IF;
    RAISE EXCEPTION 'Evidence storage path has already been registered with different metadata'
      USING ERRCODE = '23505';
  END IF;

  SELECT COALESCE(sum(file_size_bytes), 0)
    INTO current_usage
    FROM public.evidence
    WHERE user_id = p_user_id;

  IF current_usage + p_file_size_bytes > 104857600 THEN
    RAISE EXCEPTION 'Evidence storage quota exceeded' USING ERRCODE = '23514';
  END IF;

  INSERT INTO public.evidence (
    user_id, item_id, kind, storage_path_or_url, title, trust_level,
    is_public, file_size_bytes, mime_type
  ) VALUES (
    p_user_id, p_item_id, 'file', p_storage_path, btrim(p_title), 'has_proof',
    false, p_file_size_bytes, p_mime_type
  )
  RETURNING id INTO inserted_id;

  RETURN inserted_id;
END;
$function$;

REVOKE ALL ON FUNCTION public.insert_evidence_with_quota(uuid, uuid, text, text, bigint, text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.insert_evidence_with_quota(uuid, uuid, text, text, bigint, text)
  TO service_role;
