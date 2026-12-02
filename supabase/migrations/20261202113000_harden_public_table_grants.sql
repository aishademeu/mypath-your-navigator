-- Least-privilege table grants for browser-facing roles.
-- RLS remains the row-level authorization layer; SQL privileges are tightened separately.
-- Anonymous access is limited to the public opportunity catalogue and explicit insert-only
-- endpoints for telemetry events and anonymous reports.
REVOKE ALL PRIVILEGES ON ALL TABLES IN SCHEMA public FROM anon;
GRANT SELECT ON TABLE public.opportunities TO anon;
GRANT INSERT ON TABLE public.events TO anon;
GRANT INSERT ON TABLE public.reports TO anon;

-- Browser-authenticated users need CRUD, not table-level maintenance capabilities.
REVOKE TRUNCATE, REFERENCES, TRIGGER
ON ALL TABLES IN SCHEMA public
FROM authenticated;
