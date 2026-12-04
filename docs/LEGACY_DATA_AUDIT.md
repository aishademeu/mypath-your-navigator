# MyPath legacy data audit

**Checked:** 2026-12-04  
**Scope:** Read-only aggregate checks. No user records were created, modified, exported, or deleted.

## Active Supabase project checked

Project name: `MyPath`  
Project ref: `ykjbiysxdfekaflmtkvz`  
Status: `ACTIVE_HEALTHY`

Aggregate counts at the time of the check:

| Metric | Count |
|---|---:|
| Supabase Auth users | 1 |
| Public profiles | 1 |
| Profiles linked to Auth users | 1 |
| Completed onboarding records | 0 |
| Saved opportunities | 0 |
| Applications | 0 |
| Portfolio items | 0 |
| Evidence files | 0 |
| AI Mentor messages | 0 |
| Parent links | 0 |
| Active MyPath actions | 0 |

This confirms that the active project currently being queried does **not** contain the previously reported 120+ registered users or their activity. The count is not evidence that those users never existed; they may belong to a different Supabase project or older deployment.

## Other Supabase project discovered and audited

A second project named `supabase-red-ocean` (`cpdttjvysgbnfuzlzfqj`) was restored after explicit owner authorization on 2026-12-04, inspected using read-only database queries, and then paused again. Its status was `ACTIVE_HEALTHY` during the inspection and is now confirmed `INACTIVE` after the pause request.

The project contains only the original initial-schema migration (`20260804194157_mypath_initial_schema`) and three public tables: `profiles`, `portfolio_items`, and `opportunities`. All are RLS-enabled. Read-only aggregate counts:

| Metric | Count |
|---|---:|
| Supabase Auth users | 0 |
| Auth identities | 0 |
| Auth sessions | 0 |
| Public profiles | 0 |
| Portfolio items | 0 |
| Opportunities | 0 |
| Storage objects | 0 |

No user records were created, changed, exported, copied, or deleted. No migrations were applied. The project was paused after the audit to avoid leaving an unused database running.

## Launch gate

Before replacing the legacy MyPath deployment or treating the current database as the sole production source:

1. Confirm which Supabase project served the legacy app with the 120+ registrations.
2. The inactive `supabase-red-ocean` project has now been restored for a read-only audit and contains zero Auth users, profiles, portfolio items, opportunities, and storage objects. It was paused again after inspection.
3. Define a migration and account-recovery plan before moving any records.
4. Verify the Vercel Production Supabase URL and publishable key point to the intended project. The Vercel API currently returns those values encrypted, so their exact destination has not been independently verified here.

Do not seed fake accounts or copy user records into Production as a substitute for this audit. Preserve the existing database until the source of the legacy user base is confirmed.
