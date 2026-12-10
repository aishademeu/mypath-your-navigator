# MyPath deployment checklist

## Required runtime environment

Configure these variables in the hosting provider for **Preview and Production** (and Development if used):

| Variable | Purpose | Secret? |
|---|---|---|
| `VITE_SUPABASE_URL` | Browser Supabase endpoint | No |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Browser publishable key | No |
| `SUPABASE_URL` | Server-side Supabase endpoint | No |
| `SUPABASE_PUBLISHABLE_KEY` | Server-side auth middleware key | No |
| `SUPABASE_SERVICE_ROLE_KEY` | Trusted server-side database/storage operations | **Yes** |

The service-role key must be stored as an encrypted/sensitive environment variable. Never put it in a `VITE_*` variable, source control, client bundle, screenshots, or chat messages. Use the service-role secret shown in the Supabase project's API settings and enter it directly into the hosting provider's environment-variable UI.

The server client deliberately fails closed when `SUPABASE_SERVICE_ROLE_KEY` is missing. Authenticated server functions, private evidence uploads/downloads, parent access operations, and other trusted database actions will not work without it.

## Signup and account roles

- The `auth.users` signup trigger creates the profile and consent-log row in the same database transaction. It validates the self-reported student age range before storing age, birth year, grade, country, and phone, so the profile is complete even when email confirmation delays the first authenticated session.
- Student and parent are self-selected account types. Authenticated users may change only between these two account types; the database trigger still blocks self-assignment of `admin`.
- A parent role is not a grant to student data. Parent overview requests still require an approved `parent_student_links` row, and the server returns only the explicit allowlisted summary.
- Email-confirmation redirects and the first subsequent login must both complete the requested account type before sending the user to the student onboarding or parent portal.
- The read-only preflight checks the account-role trigger and the signup profile/consent trigger.

- The database permits only one active (`pending` or `approved`) parent/student link per pair. Rejected requests do not block a later invite, and student-owned invite placeholders are excluded.
## Server-side abuse protection

- All 22 authenticated POST server actions use the database-backed `consume_server_rate_limit` RPC with per-user/action quotas.
- Global request middleware includes TanStack Start's same-origin CSRF protection for server-function RPCs.
- The rate-limit table is RLS-enabled, has no browser policies, and is writable only by the trusted server role. The RPC is SECURITY INVOKER and executable only by `service_role`.
- If the database rate-limit check fails, the server action fails closed instead of silently bypassing the limit.
- The quotas cover Discovery, AI Mentor, portfolio polish, parent linking and consent, evidence uploads/downloads, reports, payment submissions, data export/deletion, and admin operations.

## Evidence upload validation scope

- The server checks the declared MIME type against format-specific container framing: PDF header/trailer markers, PNG chunk ordering/bounds/CRCs, JPEG marker and segment framing, and WebP RIFF/chunk bounds. It rejects malformed or truncated structures, enforces the 10 MB per-file limit, and enforces the 100 MB per-user quota.
- These checks do not fully decode or render PDF/image content and are not malware scanning. A structurally plausible file can still contain harmful or malformed payloads. Do not describe this as antivirus protection or proof that an uploaded document is harmless.
- The evidence bucket remains private; uploads are validated server-side before evidence metadata is registered.
- The current evidence flow uses server-issued signed upload tokens and signed download URLs. It does not require direct authenticated browser CRUD policies on `storage.objects`; trusted server operations use the service-role client.
- Do not apply the legacy `supabase/manual/OWNER_STORAGE_POLICIES.sql` as a policy-creation script. It is now a read-only audit query. Broad authenticated Storage policies could bypass server-side validation, evidence registration, and quota enforcement.
- The detected MIME type must match the server-generated file extension. File object paths are unique, and repeating finalization with identical metadata returns the existing evidence row rather than creating a duplicate.

## Browser E2E coverage

- `playwright.config.js` runs browser integration tests against the TanStack/Vite development server in the isolated CI environment; the separate Quality CI workflow independently verifies the production build.
- GitHub Actions starts an isolated local Supabase stack, applies all 41 migrations to a fresh local database, and creates disposable student and parent Auth accounts using `scripts/e2e/setup-test-users.mjs`.
- `e2e/auth.spec.js` verifies student age validation, parent-specific signup fields, weak-password validation, malformed login email handling, student login and own-portfolio visibility, private evidence upload/download with exact PDF-byte comparison and malformed-file rejection, parent isolation, application-task creation/status updates, Pro Growth Studio strategy/portfolio/eligibility/readiness flows, school invitation + student-consent + revocation, and parent consent/revocation.
- The QA accounts and portfolio fixture exist only in the local CI database. `scripts/e2e/cleanup-test-users.mjs` deletes both accounts and their cascading data; the local Supabase stack is stopped after the run.
- The workflow uses pinned Playwright 1.56.1 and Supabase CLI 2.84.2 on Ubuntu 24.04 and stores a short-lived Playwright report. The QA student receives a Pro subscription fixture; the educator invitation flow itself does not require the educator to hold Pro.
- This is isolated authenticated E2E coverage; it does not create accounts or touch the hosted Production or Preview databases.

## Optional integrations

- Configure one AI provider key (`OPENAI_API_KEY`, `LOVABLE_API_KEY`, or `GEMINI_API_KEY`) to enable the corresponding AI provider path.
- Configure `STRIPE_SECRET_KEY` only when payment processing is enabled.
- Configure `TURNSTILE_SECRET_KEY` only when Turnstile is enabled.
- `ADMIN_EMAIL` is an optional admin bootstrap/allowlist value; database role checks remain authoritative.

## Before Production

- [ ] Confirm all five required Supabase variables exist for Production and Preview.
- [ ] Confirm `SUPABASE_SERVICE_ROLE_KEY` is encrypted and server-only.
- [ ] Upgrade the Supabase organization to a plan that includes leaked-password protection (the current organization is Free), then enable the feature in Authentication → Settings and verify it in Security Advisor.
- [ ] Run the read-only SQL in `supabase/preflight/production_readiness.sql` and require every check to PASS.
- [ ] Run CI: dependency audit, migration integrity, storage tests, TypeScript, and production build.
- [x] Complete the authenticated browser E2E workflow in GitHub Actions. Latest successful run: [47688182222](https://github.com/aishademeu/mypath-your-navigator/actions/runs/47688182222), 10/10 browser tests passed on commit `4be03b83d7e466ab4e6540a37814cd5064ea12f1`. It uses a fresh isolated local Supabase database and disposable student/parent accounts; it does not touch hosted Preview or Production. The run verifies valid private evidence upload/download, exact downloaded PDF bytes, malformed-file rejection, and Storage-object cleanup. A companion database integration step verifies the exact 100 MiB quota, identical finalization retry, conflicting metadata rejection, and overflow rejection.
- [ ] With an authenticated test account, retry the same evidence finalization request and confirm there is one metadata row and the original private object remains readable.
- [ ] Verify hosted Preview signup/login with and without email confirmation, student/parent account type assignment, onboarding, parent invite/approval/revocation, portfolio CRUD/PDF, opportunity save/filter, application tasks, AI Mentor, and data export. Evidence quota and idempotency are covered against isolated local Supabase in CI, but hosted Preview behavior remains unverified.
- [ ] Verify a fresh Preview deployment and its server-function runtime logs.
- [ ] Only then review and merge the pull request and schedule Production deployment.

## Latest verification update (2026-12-07)

- Browser E2E run [47892471109](https://github.com/aishademeu/mypath-your-navigator/actions/runs/47892471109) and push-triggered run [47892460927](https://github.com/aishademeu/mypath-your-navigator/actions/runs/47892460927) both passed on the evidence-path-validation change. Both runs applied the full migration set to fresh isolated local Supabase databases, completed the evidence quota/idempotency integration, ran browser E2E, cleaned disposable student/parent accounts, stopped the local Supabase stack, and uploaded Playwright reports. These are isolated CI results, not hosted Preview or Production tests.
- Quality CI run [47892471170](https://github.com/aishademeu/mypath-your-navigator/actions/runs/47892471170) passed on the same current branch revision, including TypeScript and production build.
- Browser E2E run [47688182222](https://github.com/aishademeu/mypath-your-navigator/actions/runs/47688182222) passed on commit `002874338f18d95ba2d42e1dbeffc1d2e781e70a`: **10/10 tests passed**. The evidence scenario uploads a valid synthetic PDF, rejects a malformed PDF, downloads the private file through its signed URL, and compares the downloaded bytes with the original. The companion database integration passed exact 100 MiB quota enforcement, idempotent retry at quota, conflicting metadata rejection, and overflow rejection. Test cleanup deleted disposable accounts and the evidence Storage object; the isolated local Supabase stack was stopped and the Playwright report uploaded.
- Quality CI run [47688182169](https://github.com/aishademeu/mypath-your-navigator/actions/runs/47688182169) passed on commit `002874338f18d95ba2d42e1dbeffc1d2e781e70a`, including dependency/security gates, migration integrity, storage validation, recommendation matching, subscription expiry, readiness, growth intelligence, server-function security contract, TypeScript, and production build.
- The E2E workflow uses only a fresh isolated local Supabase database; it does not touch hosted Preview or Production. This does not establish hosted Preview behavior.
- Evidence quota and idempotent finalization are now covered by a local Supabase integration script in the E2E workflow. It inserts ten synthetic 10 MiB metadata fixtures, verifies an identical retry returns the original row at exactly 100 MiB, verifies conflicting metadata reuse is rejected with `23505`, and verifies a new byte is rejected with `23514`. All synthetic rows are deleted in a `finally` cleanup. These fixtures create no Storage objects and run only against the isolated CI database.
- A recent 30-minute Preview runtime-log query returned no error/fatal entries; this is only an absence of matching log events in that short window, not proof of full runtime correctness.

## Current known blockers

- The `SUPABASE_SERVICE_ROLE_KEY` variable has now been created in Vercel for both Preview and Production as a sensitive/secret variable. Vercel's listing confirms both environment targets exist; its API does not expose the secret value for verification. Confirm the value was pasted correctly in the Vercel UI if server-side trusted operations still report a missing-key or authentication error.
- No AI provider key (`OPENAI_API_KEY`, `LOVABLE_API_KEY`, or `GEMINI_API_KEY`) is currently configured. AI features can use their deterministic fallbacks, but provider-backed responses are unavailable until a project owner/guardian configures a key. See `docs/AI_PROVIDER_SETUP.md`.
- No `STRIPE_SECRET_KEY` is currently configured, so Stripe Checkout is unavailable; the manual payment flow is separate.
- Supabase organization is on the Free plan. Supabase documentation states leaked-password protection requires Pro or above, so this setting cannot be enabled on the current plan. Security Advisor reports it disabled (WARN). It also reports `server_rate_limits` as RLS-enabled with no policies (INFO); this is intentional because browser roles must have no access to the rate-limit table. Do not add permissive policies just to silence that informational finding.
- Latest authenticated Browser E2E run [47688182222](https://github.com/aishademeu/mypath-your-navigator/actions/runs/47688182222) passed 10/10 tests. It includes private evidence upload/download and malformed-file rejection, with disposable accounts and Storage objects cleaned up. The same workflow passed the evidence quota/idempotency integration script. It validates only the tested isolated local CI flows; it does not replace hosted Preview verification.
- A bounded staging/Preview smoke-load script is available at `scripts/load/smoke.mjs` (`npm run test:load`). It requires an explicit `BASE_URL`, caps at 1,000 requests and concurrency 10, and does not default to Production. It has not yet been run against hosted Preview.


## Legacy user data migration gate

- Read `docs/LEGACY_DATA_AUDIT.md` before any Production cutover. The active `MyPath` Supabase project currently has one Auth user/profile and no onboarding, saved opportunities, applications, portfolio items, evidence, Mentor messages, parent links, or active MyPath actions.
- The project owner explicitly authorized restoring `supabase-red-ocean` for a read-only audit on 2026-12-04. The audit completed while it was `ACTIVE_HEALTHY`: it contained zero Auth users, identities, sessions, profiles, portfolio items, opportunities, and storage objects. It was paused again and is now `INACTIVE`. No migrations or data changes were made.
- Confirm the legacy app's original Supabase project and the Vercel Production project's actual Supabase URL before treating the current database as the full user base.
- No user records were created, moved, or deleted during this audit.



## Latest branch-head follow-up (2026-12-07, head `6b278e2747ae070823c76b4f8f659d26a22ba981`)

- The latest Preview deployment for this exact branch head is READY: https://mypath-your-navigator-3l1z3e7fx-aishademeu2405-5717s-projects.vercel.app. The landing route returned HTTP 200; the 30-minute error/fatal runtime-log query returned no matching entries. This is a public-route smoke check, not authenticated Preview verification.
- Quality CI push and pull-request runs on this head reported `startup_failure` with no jobs created. These are workflow-startup failures, not failing test assertions. A rerun request was rejected by GitHub because the run is not retryable.
- The PR-triggered Browser E2E run completed all migrations, quota/idempotency integration, browser tests, disposable-account cleanup, and local Supabase shutdown successfully; its final Playwright report-upload step was still running at the last check. Do not treat the workflow as fully completed until GitHub reports a final conclusion.
- On the preceding code head `32c35e52548d70e8e36f846833eb60d7447e4a58`, Quality CI and Browser E2E both completed successfully. The E2E workflow passed its browser tests and quota/idempotency integration, then cleaned up disposable accounts and stopped its isolated local Supabase stack.
- The repository contains 41 SQL migration files at this head. No hosted migrations, Production data mutations, PR merge, or Production deployment were performed.


## Latest engineering follow-up (2026-12-08, branch head before this commit: `4ff7b86cdcc1a0e74af8e28da0ce1b4c3d5abdd9`)

- The 2026-12-07 Storage-policy guidance that said to configure owner-scoped policies before direct Storage CRUD is superseded. The current signed-upload-token and signed-download-URL architecture does not require direct authenticated browser Storage CRUD. Do not create broad authenticated Storage policies for the current design; retain private bucket access through trusted server functions and signed URLs. Any future direct browser Storage access requires a separate security review of ownership, validation, quota, and cleanup.
- The latest GitHub Actions runs on `4ff7b86` reported `startup_failure` before jobs were created. This is a GitHub workflow startup failure, not a failing test assertion. The earlier code head `32c35e5` had both Quality CI and Browser E2E passing, and the PR-triggered E2E on `6b278e2` passed its test and cleanup steps. No successful CI result is claimed for `4ff7b86`.
- Added a manual `workflow_dispatch` trigger to Quality CI so an owner can rerun the full verification from the Actions UI if automatic workflow startup remains unavailable. No workflow has been dispatched and no hosted environment was changed.
