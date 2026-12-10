# MyPath production readiness and operations runbook

**Status:** working draft — not a launch approval.  
**Owner:** product owner and an adult-authorized legal/business representative must be assigned before public paid launch.

## Current release gates

- [ ] PR #3 reviewed and merged by the repository owner.
- [ ] Quality CI green on the exact release commit.
- [ ] Browser E2E green on the exact release commit, including student consent, parent revocation, school sharing, strategy creation, eligibility review, and evidence privacy.
- [ ] All additive Supabase migrations reviewed, applied to staging, smoke-tested, then applied to production by an authorized project owner.
- [ ] Confirm the evidence bucket is private and Storage RLS is enabled. The current signed-upload-token/signed-download-URL architecture does **not** require direct authenticated browser CRUD policies on `storage.objects`; `supabase/manual/OWNER_STORAGE_POLICIES.sql` is a read-only audit query, not a policy-creation script. Any future direct-browser Storage design requires a separate security review.
- [ ] AI provider selected, server secret stored, data-processing terms reviewed, rate/cost limits set, and a live provider health check completed.
- [ ] Billing provider legally available to the operating business; recurring charges, cancellation, failed payments, refunds, and webhook replay tested end to end.
- [ ] Privacy notice and terms reviewed by the responsible adult/legal entity and local counsel.
- [ ] Support owner, support response target, incident contact, and account deletion process confirmed.
- [ ] Backup/restore drill and bounded load test completed on staging.
- [ ] Small pilot cohort recruited with appropriate adult/school approval; consent, feedback, and rollback plan documented.

## Environment variables

Never commit secrets or paste them into chat.

| Variable | Where it belongs | Purpose |
|---|---|---|
| `VITE_SUPABASE_URL` | Vercel config | Public Supabase project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Vercel config | Public browser key; protected by RLS |
| `SUPABASE_SERVICE_ROLE_KEY` | Server secret only | Trusted server operations; never expose to browser |
| `GEMINI_API_KEY` / `OPENAI_API_KEY` / `LOVABLE_API_KEY` | Server secret only | Optional AI provider; choose one approved provider |
| `BILLING_ENABLED` | Server config | Must remain false until billing release gates pass |
| `BILLING_PROVIDER` | Server config | Provider adapter selected after legal/business review |
| `BILLING_BUSINESS_COUNTRY` | Server config | Country of the operating legal entity, not the customer's location |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Server secrets only | Stripe-only adapter; currently not launchable for a Kazakhstan-registered business |

## Deployment procedure

1. Work on a feature branch and open a pull request.
2. Require Quality CI and browser E2E to pass on the same commit.
3. Review migration diffs and confirm they are additive, reversible where possible, and do not expose student records.
4. Apply migrations to a staging project using an authorized owner role. Verify RLS, grants, storage privacy, and service functions.
5. Deploy a Vercel Preview, then run smoke tests and the bounded load script against that Preview.
6. Test student, parent, educator, and administrator access with synthetic accounts only.
7. Record the release SHA, migration versions, environment configuration, test run links, and rollback owner.
8. Production deployment requires a separate explicit release decision by the authorized owner. Do not merge or deploy from a feature task automatically.

## Monitoring and incident response

- Use Vercel deployment, function, and runtime logs for release health and server failures.
- Use Supabase Auth, Postgres, Storage, and Edge Function logs for access failures, database errors, and upload issues.
- Review Supabase Security and Performance Advisors after migrations.
- Do not log passwords, access tokens, raw AI prompts, uploaded file contents, or full student profile records.
- On suspected data exposure: pause the affected feature, preserve relevant logs, revoke compromised credentials, identify affected records, notify the responsible adult/legal entity, and follow applicable notification duties.
- On AI cost spikes: disable the AI provider key or lower server-side limits; deterministic fallback must remain clearly identified.
- On payment mismatch: disable checkout, reconcile provider event IDs against the subscription ledger, and do not manually grant entitlements without a documented review.

## Backups and recovery

- Confirm Supabase backup retention and point-in-time recovery availability for the selected plan.
- Export schema and migration state before a production migration.
- Perform a restore drill into a separate staging project; never test restore against the live database.
- Verify auth ownership, RLS policies, private bucket access, evidence metadata, and parent/school consent after restore.

## Analytics and privacy

- Product analytics are not yet approved for production. Before enabling them, define an allowlist of non-sensitive events and retention, disable capture of message content and uploaded evidence, and disclose the analytics provider in the privacy notice.
- Prefer aggregate counters and pseudonymous event IDs. Do not collect school, age, country, or profile text as analytics properties unless a documented purpose and legal basis are approved.

## Pilot protocol

- Start with a small, invited cohort and no automatic charges.
- Use synthetic test accounts before any real student account is invited.
- Obtain appropriate school and parent/guardian approvals where required.
- Collect usability feedback without requesting sensitive personal details.
- Set a named support owner and a rollback trigger before expanding the cohort.
