-- Make the final evidence quota check and metadata insert atomic.
-- The earlier preflight check is retained for fast feedback, but this function
-- serializes finalization per user so concurrent uploads cannot exceed 100 MB.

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
AS $$
DECLARE
  current_usage bigint;
  inserted_id uuid;
BEGIN
  IF p_file_size_bytes IS NULL OR p_file_size_bytes < 1 OR p_file_size_bytes > 10485760 THEN
    RAISE EXCEPTION 'Evidence file size is outside the allowed range'
      USING ERRCODE = '22023';
  END IF;

  IF p_mime_type NOT IN ('application/pdf', 'image/png', 'image/jpeg', 'image/webp') THEN
    RAISE EXCEPTION 'Evidence MIME type is not allowed'
      USING ERRCODE = '22023';
  END IF;

  IF p_title IS NULL OR length(btrim(p_title)) NOT BETWEEN 1 AND 120 THEN
    RAISE EXCEPTION 'Evidence title must be between 1 and 120 characters'
      USING ERRCODE = '22023';
  END IF;

  IF p_storage_path IS NULL OR length(p_storage_path) > 300
     OR p_storage_path !~ ('^' || p_user_id::text || '/' || p_item_id::text || '/[0-9a-fA-F-]{36}\.(pdf|png|jpg|webp)$') THEN
    RAISE EXCEPTION 'Evidence storage path is invalid'
      USING ERRCODE = '22023';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.portfolio_items
    WHERE id = p_item_id AND user_id = p_user_id
  ) THEN
    RAISE EXCEPTION 'Portfolio item not found or not owned by user'
      USING ERRCODE = '42501';
  END IF;

  -- A transaction-scoped advisory lock prevents concurrent finalizations for
  -- the same user from both observing stale quota usage.
  PERFORM pg_advisory_xact_lock(hashtextextended(p_user_id::text, 0));

  SELECT COALESCE(sum(file_size_bytes), 0)
    INTO current_usage
    FROM public.evidence
    WHERE user_id = p_user_id;

  IF current_usage + p_file_size_bytes > 104857600 THEN
    RAISE EXCEPTION 'Evidence storage quota exceeded'
      USING ERRCODE = '23514';
  END IF;

  INSERT INTO public.evidence (
    user_id,
    item_id,
    kind,
    storage_path_or_url,
    title,
    trust_level,
    is_public,
    file_size_bytes,
    mime_type
  ) VALUES (
    p_user_id,
    p_item_id,
    'file',
    p_storage_path,
    btrim(p_title),
    'has_proof',
    false,
    p_file_size_bytes,
    p_mime_type
  )
  RETURNING id INTO inserted_id;

  RETURN inserted_id;
END;
$$;

REVOKE ALL ON FUNCTION public.insert_evidence_with_quota(uuid, uuid, text, text, bigint, text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.insert_evidence_with_quota(uuid, uuid, text, text, bigint, text)
  TO service_role;
