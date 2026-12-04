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

## Other Supabase project discovered

A second project named `supabase-red-ocean` (`cpdttjvysgbnfuzlzfqj`) is listed in the connected Supabase organization, but its status is `INACTIVE`. A read-only table listing could not access its database while inactive. It was not restored, resumed, or modified.

## Launch gate

Before replacing the legacy MyPath deployment or treating the current database as the sole production source:

1. Confirm which Supabase project served the legacy app with the 120+ registrations.
2. If the inactive project is the source, obtain explicit approval before restoring it and inspect its data in a read-only manner.
3. Define a migration and account-recovery plan before moving any records.
4. Verify the Vercel Production Supabase URL and publishable key point to the intended project. The Vercel API currently returns those values encrypted, so their exact destination has not been independently verified here.

Do not seed fake accounts or copy user records into Production as a substitute for this audit. Preserve the existing database until the source of the legacy user base is confirmed.
