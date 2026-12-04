-- Replace a user's active career hypotheses atomically.
-- A failed insert must never leave the user with all previous hypotheses archived.
CREATE OR REPLACE FUNCTION public.replace_active_career_hypotheses(
  p_user_id uuid,
  p_hypotheses jsonb
)
RETURNS integer
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog, public
AS $$
DECLARE
  hypothesis jsonb;
  inserted_count integer := 0;
  field_name text;
BEGIN
  IF p_user_id IS NULL
     OR jsonb_typeof(p_hypotheses) <> 'array'
     OR jsonb_array_length(p_hypotheses) < 1
     OR jsonb_array_length(p_hypotheses) > 10 THEN
    RAISE EXCEPTION 'Invalid career hypotheses payload' USING ERRCODE = '22023';
  END IF;

  FOR hypothesis IN SELECT value FROM jsonb_array_elements(p_hypotheses)
  LOOP
    IF jsonb_typeof(hypothesis) <> 'object' THEN
      RAISE EXCEPTION 'Each career hypothesis must be an object' USING ERRCODE = '22023';
    END IF;
    FOREACH field_name IN ARRAY ARRAY['direction_name', 'why_it_appeared', 'next_experiment']
    LOOP
      IF jsonb_typeof(hypothesis -> field_name) <> 'string'
         OR length(btrim(hypothesis ->> field_name)) NOT BETWEEN 1 AND 2000 THEN
        RAISE EXCEPTION 'Invalid career hypothesis field: %', field_name USING ERRCODE = '22023';
      END IF;
    END LOOP;
    FOREACH field_name IN ARRAY ARRAY['evidence', 'relevant_strengths', 'relevant_interests', 'unknowns', 'skills_to_explore']
    LOOP
      IF jsonb_typeof(hypothesis -> field_name) <> 'array'
         OR jsonb_array_length(hypothesis -> field_name) > 30
         OR EXISTS (
           SELECT 1 FROM jsonb_array_elements(hypothesis -> field_name) AS entry(value)
           WHERE jsonb_typeof(entry.value) <> 'string' OR length(entry.value #>> '{}') > 500
         ) THEN
        RAISE EXCEPTION 'Invalid career hypothesis list: %', field_name USING ERRCODE = '22023';
      END IF;
    END LOOP;
  END LOOP;

  PERFORM pg_advisory_xact_lock(hashtextextended(p_user_id::text, 1));
  UPDATE public.career_hypotheses
  SET status = 'archived', updated_at = now()
  WHERE user_id = p_user_id AND status = 'active';

  FOR hypothesis IN SELECT value FROM jsonb_array_elements(p_hypotheses)
  LOOP
    INSERT INTO public.career_hypotheses (
      user_id, direction_name, why_it_appeared, evidence,
      relevant_strengths, relevant_interests, unknowns,
      skills_to_explore, next_experiment, status, version
    ) VALUES (
      p_user_id, btrim(hypothesis ->> 'direction_name'),
      btrim(hypothesis ->> 'why_it_appeared'),
      ARRAY(SELECT jsonb_array_elements_text(hypothesis -> 'evidence')),
      ARRAY(SELECT jsonb_array_elements_text(hypothesis -> 'relevant_strengths')),
      ARRAY(SELECT jsonb_array_elements_text(hypothesis -> 'relevant_interests')),
      ARRAY(SELECT jsonb_array_elements_text(hypothesis -> 'unknowns')),
      ARRAY(SELECT jsonb_array_elements_text(hypothesis -> 'skills_to_explore')),
      btrim(hypothesis ->> 'next_experiment'), 'active', 1
    );
    inserted_count := inserted_count + 1;
  END LOOP;
  RETURN inserted_count;
END;
$$;
REVOKE ALL ON FUNCTION public.replace_active_career_hypotheses(uuid, jsonb)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.replace_active_career_hypotheses(uuid, jsonb)
  TO service_role;
