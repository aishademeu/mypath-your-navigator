-- Replace the SECURITY DEFINER view with an invoker view backed by a
-- narrowly allowlisted private function. The function is not in PostgREST's
-- exposed public schema and returns only explicitly public, consented fields.

CREATE OR REPLACE FUNCTION private.list_public_portfolios()
RETURNS TABLE (
  public_slug text,
  export_locale text,
  template text,
  summary_text text,
  display_name text,
  grade text,
  school text,
  city text,
  country_code varchar(2),
  contact_email text,
  photo_url text,
  items jsonb
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog
AS $function$
  SELECT
    p.public_slug,
    p.export_locale,
    p.template,
    p.summary_text,
    pr.display_name,
    pr.grade,
    pr.school,
    pr.city,
    pr.country_code,
    CASE
      WHEN p.show_contact = true AND pr.parental_consent = 'given' THEN pr.email
      ELSE NULL
    END AS contact_email,
    CASE
      WHEN p.show_photo = true THEN pr.avatar_url
      ELSE NULL
    END AS photo_url,
    COALESCE(
      (
        SELECT jsonb_agg(
          jsonb_build_object(
            'id', pi.id,
            'type', pi.type,
            'title', pi.title,
            'organization', pi.organization,
            'role', pi.role,
            'description', pi.description,
            'start_date', pi.start_date,
            'end_date', pi.end_date,
            'ongoing', pi.ongoing,
            'timing', pi.timing,
            'recognition_level', pi.recognition_level,
            'result_metric', pi.result_metric,
            'position', pi.position,
            'evidence', COALESCE(
              (
                SELECT jsonb_agg(
                  jsonb_build_object(
                    'kind', e.kind,
                    'title', e.title,
                    'url', e.storage_path_or_url,
                    'trust_level', e.trust_level
                  )
                )
                FROM public.evidence e
                WHERE e.item_id = pi.id
                  AND e.is_public = true
              ),
              '[]'::jsonb
            )
          )
          ORDER BY pi.position ASC, pi.created_at DESC
        )
        FROM public.portfolio_items pi
        WHERE pi.portfolio_id = p.id
          AND pi.include_in_pdf = true
      ),
      '[]'::jsonb
    ) AS items
  FROM public.portfolios p
  JOIN public.profiles pr ON pr.id = p.user_id
  WHERE p.is_public = true
    AND pr.parental_consent = 'given';
$function$;

REVOKE ALL ON FUNCTION private.list_public_portfolios() FROM PUBLIC;
GRANT USAGE ON SCHEMA private TO anon, authenticated;
GRANT EXECUTE ON FUNCTION private.list_public_portfolios() TO anon, authenticated;

CREATE OR REPLACE VIEW public.public_portfolios
WITH (security_barrier = true, security_invoker = true)
AS
SELECT
  public_slug,
  export_locale,
  template,
  summary_text,
  display_name,
  grade,
  school,
  city,
  country_code::varchar(2) AS country_code,
  contact_email,
  photo_url,
  items
FROM private.list_public_portfolios();

GRANT SELECT ON public.public_portfolios TO anon, authenticated;

-- Harden the event trigger against caller-controlled search_path resolution.
ALTER FUNCTION public.check_event_props_no_pii()
  SET search_path = pg_catalog;
