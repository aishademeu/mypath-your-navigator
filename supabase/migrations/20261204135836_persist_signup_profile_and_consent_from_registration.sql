-- Create a complete profile and consent record at signup time.
-- User metadata is used only for self-reported profile fields and consent classification.
-- It is NOT used to grant account roles or authorize access.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_age integer;
  v_name text;
  v_metadata jsonb := COALESCE(NEW.raw_user_meta_data, '{}'::jsonb);
BEGIN
  v_age := CASE
    WHEN COALESCE(v_metadata->>'age', '') ~ '^(13|14|15|16|17|18)$'
      THEN (v_metadata->>'age')::integer
    ELSE NULL
  END;

  v_name := COALESCE(
    NULLIF(left(btrim(v_metadata->>'name'), 80), ''),
    split_part(COALESCE(NEW.email, ''), '@', 1)
  );

  INSERT INTO public.profiles (
    id, email, name, display_name, age, birth_year, grade, country, phone, parental_consent
  )
  VALUES (
    NEW.id,
    NEW.email,
    v_name,
    v_name,
    v_age,
    CASE WHEN v_age IS NOT NULL THEN EXTRACT(YEAR FROM CURRENT_DATE)::integer - v_age ELSE NULL END,
    NULLIF(left(btrim(v_metadata->>'grade'), 20), ''),
    NULLIF(left(btrim(v_metadata->>'country'), 80), ''),
    NULLIF(left(btrim(v_metadata->>'phone'), 32), ''),
    CASE WHEN v_age BETWEEN 13 AND 15 THEN 'pending' ELSE 'none' END
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.consent_log (user_id, kind, text_version)
  VALUES (
    NEW.id,
    CASE
      WHEN v_metadata->>'requested_account_type' = 'parent' THEN 'parent_registration'
      WHEN v_age BETWEEN 13 AND 15 THEN 'minor_registration_pending_consent'
      ELSE 'standard_tos'
    END,
    '2026.10-v1'
  );

  RETURN NEW;
END;
$function$;
