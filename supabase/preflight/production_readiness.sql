-- MyPath production readiness preflight.
-- READ ONLY: this script inspects migration history, schema drift, RLS, and grants.
-- Run after migrations to verify deployed schema, access policies, and outstanding setup.

WITH expected_migrations(version, description) AS (
  VALUES
    ('20261202095323', 'parent core'),
    ('20261202095350', 'application tasks'),
    ('20261202095401', 'shared contract A1'),
    ('20261202095412', 'profile and parent security hardening'),
    ('20261202095914', 'public portfolio invoker security'),
    ('20261202110507', 'profile role self-service guard'),
    ('20261202125126', 'foreign key supporting indexes'),
    ('20261202152921', 'lock evidence metadata writes'),
    ('20261202153504', 'atomic evidence quota'),
    ('20261202153802', 'validate evidence quota RPC inputs'),
    ('20261204120109', 'atomic career hypothesis replacement'),
    ('20261204120323', 'strict career hypothesis payload validation'),
    ('20261204120352', 'fix career hypothesis skills mapping'),
    ('20261204122250', 'distributed server rate limits'),
    ('20261204131328', 'idempotent evidence upload finalization'),
    ('20261204135723', 'self-service parent and student account types'),
    ('20261204135836', 'signup profile and consent initialization'),
    ('20261204140151', 'unique active parent/student links')
),
checks AS (
  SELECT
    'migration_history' AS check_name,
    CASE WHEN count(*) FILTER (
      WHERE NOT EXISTS (
        SELECT 1
        FROM supabase_migrations.schema_migrations applied
        WHERE applied.version = expected_migrations.version
      )
    ) = 0 THEN 'PASS' ELSE 'PENDING' END AS status,
    string_agg(
      expected_migrations.version || ' ' || expected_migrations.description,
      E'\n' ORDER BY expected_migrations.version
    ) FILTER (
      WHERE NOT EXISTS (
        SELECT 1
        FROM supabase_migrations.schema_migrations applied
        WHERE applied.version = expected_migrations.version
      )
    ) AS details
  FROM expected_migrations

  UNION ALL

  SELECT
    'evidence_storage_bucket',
    CASE
      WHEN NOT EXISTS (SELECT 1 FROM storage.buckets WHERE id = 'evidence') THEN 'PENDING'
      WHEN EXISTS (SELECT 1 FROM storage.buckets WHERE id = 'evidence' AND public = true) THEN 'FAIL'
      WHEN NOT EXISTS (
        SELECT 1 FROM pg_class c
        JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = 'storage' AND c.relname = 'objects' AND c.relrowsecurity = true
      ) THEN 'FAIL'
      ELSE 'PASS'
    END,
    'Private bucket and Storage RLS must remain enabled. Browser uploads use short-lived, server-issued signed upload tokens after item ownership checks; downloads use owner-checked signed URLs. Direct client Storage CRUD is not used.'

  UNION ALL

  SELECT
    'evidence_client_metadata_writes',
    CASE
      WHEN has_table_privilege('authenticated', 'public.evidence', 'INSERT')
        OR has_table_privilege('authenticated', 'public.evidence', 'UPDATE')
        OR EXISTS (
          SELECT 1 FROM pg_policies
          WHERE schemaname = 'public'
            AND tablename = 'evidence'
            AND roles @> ARRAY['authenticated']::name[]
            AND cmd IN ('ALL', 'INSERT', 'UPDATE')
        )
      THEN 'FAIL'
      ELSE 'PASS'
    END,
    'Authenticated clients cannot insert or update evidence metadata; trusted server functions use service_role'

  UNION ALL

  SELECT
    'evidence_atomic_quota',
    CASE
      WHEN to_regprocedure('public.insert_evidence_with_quota(uuid,uuid,text,text,bigint,text)') IS NULL THEN 'PENDING'
      WHEN NOT has_function_privilege('service_role', 'public.insert_evidence_with_quota(uuid,uuid,text,text,bigint,text)', 'EXECUTE') THEN 'FAIL'
      WHEN has_function_privilege('authenticated', 'public.insert_evidence_with_quota(uuid,uuid,text,text,bigint,text)', 'EXECUTE')
        OR has_function_privilege('anon', 'public.insert_evidence_with_quota(uuid,uuid,text,text,bigint,text)', 'EXECUTE') THEN 'FAIL'
      WHEN (SELECT prosecdef FROM pg_proc WHERE oid = to_regprocedure('public.insert_evidence_with_quota(uuid,uuid,text,text,bigint,text)')) THEN 'FAIL'
      ELSE 'PASS'
    END,
    'Evidence finalization serializes per-user quota checks in one transaction; only service_role may execute the invoker function'

  UNION ALL

  SELECT
    'evidence_finalization_idempotency',
    CASE
      WHEN to_regclass('public.evidence_unique_file_storage_path') IS NULL THEN 'PENDING'
      WHEN NOT has_function_privilege('service_role', 'public.insert_evidence_with_quota(uuid,uuid,text,text,bigint,text)', 'EXECUTE') THEN 'FAIL'
      WHEN has_function_privilege('authenticated', 'public.insert_evidence_with_quota(uuid,uuid,text,text,bigint,text)', 'EXECUTE')
        OR has_function_privilege('anon', 'public.insert_evidence_with_quota(uuid,uuid,text,text,bigint,text)', 'EXECUTE') THEN 'FAIL'
      ELSE 'PASS'
    END,
    'File storage paths are unique; repeated finalization is idempotent and the RPC remains service_role-only'

  UNION ALL

  SELECT
    'career_hypothesis_atomic_replace',
    CASE
      WHEN to_regprocedure('public.replace_active_career_hypotheses(uuid,jsonb)') IS NULL THEN 'PENDING'
      WHEN NOT has_function_privilege('service_role', 'public.replace_active_career_hypotheses(uuid,jsonb)', 'EXECUTE') THEN 'FAIL'
      WHEN has_function_privilege('authenticated', 'public.replace_active_career_hypotheses(uuid,jsonb)', 'EXECUTE')
        OR has_function_privilege('anon', 'public.replace_active_career_hypotheses(uuid,jsonb)', 'EXECUTE') THEN 'FAIL'
      WHEN (SELECT prosecdef FROM pg_proc WHERE oid = to_regprocedure('public.replace_active_career_hypotheses(uuid,jsonb)')) THEN 'FAIL'
      ELSE 'PASS'
    END,
    'Career hypothesis replacement is atomic and restricted to service_role'

  UNION ALL

  SELECT
    'distributed_server_rate_limits',
    CASE
      WHEN to_regclass('public.server_rate_limits') IS NULL
        OR to_regprocedure('public.consume_server_rate_limit(text,integer,integer)') IS NULL THEN 'PENDING'
      WHEN NOT has_function_privilege('service_role', 'public.consume_server_rate_limit(text,integer,integer)', 'EXECUTE') THEN 'FAIL'
      WHEN has_function_privilege('authenticated', 'public.consume_server_rate_limit(text,integer,integer)', 'EXECUTE')
        OR has_function_privilege('anon', 'public.consume_server_rate_limit(text,integer,integer)', 'EXECUTE') THEN 'FAIL'
      WHEN (SELECT prosecdef FROM pg_proc WHERE oid = to_regprocedure('public.consume_server_rate_limit(text,integer,integer)')) THEN 'FAIL'
      WHEN NOT (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.server_rate_limits'::regclass) THEN 'FAIL'
      WHEN has_table_privilege('authenticated', 'public.server_rate_limits', 'SELECT,INSERT,UPDATE,DELETE')
        OR has_table_privilege('anon', 'public.server_rate_limits', 'SELECT,INSERT,UPDATE,DELETE') THEN 'FAIL'
      ELSE 'PASS'
    END,
    'Rate limits are atomic, database-backed, and inaccessible to browser roles'

  UNION ALL

  SELECT
    'opportunity_catalog_rows',
    CASE WHEN EXISTS (SELECT 1 FROM public.opportunities) THEN 'PASS' ELSE 'PENDING' END,
    'Database catalog is authoritative; only approved, unexpired records are shown'

  UNION ALL

  SELECT
    'application_tasks_table',
    CASE WHEN to_regclass('public.application_tasks') IS NOT NULL THEN 'PASS' ELSE 'PENDING' END,
    'Expected table: public.application_tasks'

  UNION ALL

  SELECT
    'parent_invite_expiry',
    CASE WHEN EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'parent_student_links'
        AND column_name = 'invite_expires_at'
    ) THEN 'PASS' ELSE 'PENDING' END,
    'Expected column: parent_student_links.invite_expires_at'

  UNION ALL

  SELECT
    'parent_student_id_required',
    CASE
      WHEN EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'parent_student_links'
          AND column_name = 'student_id'
          AND is_nullable = 'NO'
      ) THEN 'PASS'
      ELSE 'PENDING'
    END,
    'Current parent invitations must point to an existing student account'

  UNION ALL

  SELECT
    'parent_link_browser_writes',
    CASE
      WHEN to_regclass('public.parent_student_links') IS NULL THEN 'BLOCKED'
      WHEN has_table_privilege('authenticated', 'public.parent_student_links', 'INSERT')
        OR has_table_privilege('authenticated', 'public.parent_student_links', 'UPDATE')
        OR has_table_privilege('authenticated', 'public.parent_student_links', 'DELETE')
      THEN 'FAIL'
      ELSE 'PASS'
    END,
    'Authenticated browser clients must not mutate parent_student_links directly'

  UNION ALL

  SELECT
    'parent_link_rls',
    CASE
      WHEN EXISTS (
        SELECT 1 FROM pg_policies
        WHERE schemaname = 'public'
          AND tablename = 'parent_student_links'
          AND roles @> ARRAY['authenticated']::name[]
          AND cmd IN ('ALL', 'INSERT', 'UPDATE', 'DELETE')
      ) THEN 'FAIL'
      WHEN NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE schemaname = 'public'
          AND tablename = 'parent_student_links'
          AND policyname = 'users can view own parent links'
          AND cmd = 'SELECT'
      ) THEN 'PENDING'
      ELSE 'PASS'
    END,
    'Only own-link SELECT policy should remain for authenticated clients'

  UNION ALL

  SELECT
    'parent_link_active_pair_uniqueness',
    CASE
      WHEN to_regclass('public.parent_student_links_unique_active_pair') IS NULL THEN 'FAIL'
      WHEN NOT (
        SELECT indexdef ILIKE '%UNIQUE INDEX%'
          AND indexdef ILIKE '%parent_id, student_id%'
          AND indexdef ILIKE '%status%'
          AND indexdef ILIKE '%pending%'
          AND indexdef ILIKE '%approved%'
        FROM pg_indexes
        WHERE schemaname = 'public'
          AND indexname = 'parent_student_links_unique_active_pair'
      ) THEN 'FAIL'
      ELSE 'PASS'
    END,
    'A parent/student pair can have only one pending or approved link; rejected rows and student invite placeholders are excluded'

  UNION ALL

  SELECT
    'parent_data_direct_select',
    CASE WHEN EXISTS (
      SELECT 1 FROM pg_policies
      WHERE schemaname = 'public'
        AND tablename IN ('profiles', 'my_path_actions', 'career_hypotheses', 'portfolio_items')
        AND policyname LIKE 'linked parent view%'
    ) THEN 'FAIL' ELSE 'PASS' END,
    'Parents must receive the allowlisted overview through the server function, not broad table SELECT policies'

  UNION ALL

  SELECT
    'admin_role_escalation_trigger',
    CASE WHEN EXISTS (
      SELECT 1 FROM pg_trigger
      WHERE tgrelid = to_regclass('public.profiles')
        AND tgname = 'prevent_profile_admin_role_escalation'
        AND NOT tgisinternal
        AND position('new.role = ''admin''' IN lower(pg_get_functiondef(tgfoid))) > 0
        AND position('new.role is distinct from old.role' IN lower(pg_get_functiondef(tgfoid))) = 0
    ) THEN 'PASS' ELSE 'FAIL' END,
    'Users may choose student/parent account type; admin assignment remains server-only and parent data still requires an approved student link'

  UNION ALL

  SELECT
    'signup_profile_and_consent_trigger',
    CASE
      WHEN to_regprocedure('public.handle_new_user()') IS NULL THEN 'FAIL'
      WHEN position('insert into public.profiles' IN lower(pg_get_functiondef('public.handle_new_user()'::regprocedure))) = 0 THEN 'FAIL'
      WHEN position('insert into public.consent_log' IN lower(pg_get_functiondef('public.handle_new_user()'::regprocedure))) = 0 THEN 'FAIL'
      WHEN position('parental_consent' IN lower(pg_get_functiondef('public.handle_new_user()'::regprocedure))) = 0 THEN 'FAIL'
      ELSE 'PASS'
    END,
    'Signup trigger persists validated self-reported profile fields and a consent event even when email confirmation delays the first session'

  UNION ALL

  SELECT
    'public_definer_rpc',
    CASE WHEN EXISTS (
      SELECT 1
      FROM pg_proc p
      JOIN pg_namespace n ON n.oid = p.pronamespace
      WHERE n.nspname = 'public'
        AND p.prosecdef
        AND (
          has_function_privilege('anon', p.oid, 'EXECUTE')
          OR has_function_privilege('authenticated', p.oid, 'EXECUTE')
        )
    ) THEN 'FAIL' ELSE 'PASS' END,
    'No SECURITY DEFINER function in public should be executable by anon/authenticated'

  UNION ALL

  SELECT
    'private_admin_helper',
    CASE
      WHEN to_regprocedure('private.is_admin()') IS NOT NULL
       AND to_regprocedure('public.is_admin(uuid)') IS NULL
       AND to_regprocedure('public.is_linked_parent(uuid,uuid)') IS NULL
       AND to_regprocedure('public.is_parent(uuid)') IS NULL
      THEN 'PASS'
      ELSE 'PENDING'
    END,
    'Authorization helper must be private and derive identity from auth.uid()'

  UNION ALL

  SELECT
    'public_portfolio_consent',
    CASE
      WHEN to_regclass('public.public_portfolios') IS NULL
        OR to_regprocedure('private.list_public_portfolios()') IS NULL THEN 'PENDING'
      WHEN NOT EXISTS (
        SELECT 1 FROM pg_class
        WHERE oid = to_regclass('public.public_portfolios')
          AND coalesce(reloptions, ARRAY[]::text[]) @> ARRAY['security_invoker=true']
      ) THEN 'FAIL'
      WHEN position(
        'pr.parental_consent = ''given'''
        IN lower(pg_get_functiondef('private.list_public_portfolios()'::regprocedure))
      ) > 0 THEN 'PASS'
      ELSE 'FAIL'
    END,
    'Public portfolios must use an invoker view and a private allowlist function requiring explicit parental consent'
)
SELECT check_name, status, details
FROM checks
ORDER BY
  CASE status WHEN 'FAIL' THEN 0 WHEN 'BLOCKED' THEN 1 WHEN 'PENDING' THEN 2 ELSE 3 END,
  check_name;
