-- Distributed, atomic per-user rate limiting for server actions.
CREATE TABLE IF NOT EXISTS public.server_rate_limits (
  rate_key text PRIMARY KEY,
  window_started_at timestamptz NOT NULL,
  attempts integer NOT NULL CHECK (attempts >= 0)
);
ALTER TABLE public.server_rate_limits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.server_rate_limits FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.server_rate_limits TO service_role;

CREATE OR REPLACE FUNCTION public.consume_server_rate_limit(
  p_key text, p_max_attempts integer, p_window_seconds integer
) RETURNS jsonb
LANGUAGE plpgsql SECURITY INVOKER
SET search_path = pg_catalog, public
AS $function$
DECLARE
  v_started_at timestamptz;
  v_attempts integer;
  v_now timestamptz := clock_timestamp();
  v_retry integer;
BEGIN
  IF p_key IS NULL OR length(p_key) < 1 OR length(p_key) > 200
     OR p_max_attempts IS NULL OR p_max_attempts < 1 OR p_max_attempts > 1000
     OR p_window_seconds IS NULL OR p_window_seconds < 1 OR p_window_seconds > 86400 THEN
    RAISE EXCEPTION 'Invalid rate limit parameters' USING ERRCODE = '22023';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(p_key, 0));
  SELECT window_started_at, attempts INTO v_started_at, v_attempts
    FROM public.server_rate_limits WHERE rate_key = p_key FOR UPDATE;
  IF NOT FOUND OR v_started_at <= v_now - make_interval(secs => p_window_seconds) THEN
    INSERT INTO public.server_rate_limits(rate_key, window_started_at, attempts)
    VALUES (p_key, v_now, 1)
    ON CONFLICT (rate_key) DO UPDATE SET window_started_at = EXCLUDED.window_started_at, attempts = 1;
    RETURN jsonb_build_object('allowed', true, 'remaining', p_max_attempts - 1, 'retry_after_seconds', 0);
  END IF;
  IF v_attempts >= p_max_attempts THEN
    v_retry := GREATEST(1, CEIL(EXTRACT(EPOCH FROM
      (v_started_at + make_interval(secs => p_window_seconds) - v_now)))::integer);
    RETURN jsonb_build_object('allowed', false, 'remaining', 0, 'retry_after_seconds', v_retry);
  END IF;
  UPDATE public.server_rate_limits SET attempts = attempts + 1 WHERE rate_key = p_key;
  RETURN jsonb_build_object('allowed', true, 'remaining', p_max_attempts - v_attempts - 1, 'retry_after_seconds', 0);
END;
$function$;
REVOKE ALL ON FUNCTION public.consume_server_rate_limit(text, integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_server_rate_limit(text, integer, integer) TO service_role;
