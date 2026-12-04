# MyPath Free and Pro product specification

**Status:** product contract and delivery backlog, 2026-12-04  
**Public price currently displayed:** MyPath Pro — 5,000 ₸ / month  
**Rule:** never advertise a capability as included and available until it is implemented, permission-tested, and covered by acceptance tests. This document separates the intended Pro package from the current implementation.

## 1. Product promise

MyPath is a student opportunity and growth navigator. The core journey is:

**Understand the student → discover eligible opportunities → choose a goal → prepare an application → track deadlines and tasks → record the outcome in a portfolio → improve the next recommendation.**

Free must be genuinely useful. Pro should provide sustained, personalized guidance and time-saving tools—not merely a larger number of recommendations.

## 2. Free vs Pro entitlement design

| Capability | Free | Pro (5,000 ₸ / month target) |
|---|---|---|
| Account, profile, onboarding | Full basics | Full |
| Opportunity discovery | Browse the public verified catalogue; basic filters | Advanced filters, personalized ranking, saved searches and richer match explanations |
| Eligibility | Basic hard eligibility checks | Detailed eligibility breakdown, missing requirements and action plan |
| Saved opportunities | Small starter allowance (limit to be validated) | Expanded/unlimited saved list, collections and priority tracking |
| Application tracking | Basic status tracking | Full application workspace, multiple task plans, progress analytics and reusable checklists |
| Deadlines | Basic in-app deadline display | Custom reminders, weekly digest, calendar export and Telegram reminders when integration is ready |
| Portfolio | Core entries and basic export | Guided portfolio audit, gap analysis, stronger project/achievement descriptions and tailored export layouts |
| AI Mentor | Limited guided help / transparent fallback | Higher usage allowance, persistent context, structured plans and specialized mentor modes |
| Adaptive Discovery | Basic self-discovery flow | Extended adaptive interview, saved career hypotheses, comparisons and periodic reassessment |
| Readiness | Profile completeness/basic progress | Readiness score with explainable dimensions, evidence and next actions |
| Apply Guide | Public application basics | Opportunity-specific application roadmap, checklist, timeline and draft feedback |
| Parent portal | Student-controlled basic sharing, if enabled | Expanded progress overview and family planning tools; never private chat access by default |
| Language | RU / EN / KZ core interface | RU / EN / KZ complete experience; no premium language lock |
| Data export | Standard account export | Enhanced portfolio/application reports |

Limits must be configured centrally and enforced on the server. Do not rely on hiding buttons in the UI. Do not lock essential safety, privacy, accessibility, account deletion, or basic opportunity access behind payment.

## 3. Pro package: intended deliverables

### A. Personal Strategy Studio
- Extended adaptive discovery interview.
- Career/field hypotheses with reasons, uncertainty, and evidence from the student's answers and work.
- Comparison of 2–4 possible directions without pretending to predict a student's future.
- A 30/90-day plan with milestones, weekly actions, and review points.
- Periodic reassessment when goals, interests, grade, or portfolio change.

### B. Advanced Opportunity Intelligence
- Personalized ranked opportunities with transparent match explanations.
- Hard eligibility checks: age, grade, country/citizenship, language, cost, format, deadline, and prerequisites.
- Explain why a match is strong or weak; show missing requirements and realistic alternatives.
- Saved searches, collections, deadline views, and duplicate detection.
- Verified-source metadata, last-checked date, and expiry/archival controls.

### C. Application Workspace
- Opportunity-specific application checklist and timeline.
- Tasks with status, due date, priority, and dependencies.
- Reusable application material inventory (without storing unnecessary sensitive documents).
- Progress dashboard and upcoming deadline digest.
- Calendar export; Telegram notifications only after secure bot integration and explicit opt-in.
- Post-outcome reflection: submitted / accepted / rejected / withdrawn, lessons learned, and next step.

### D. Portfolio Intelligence
- Portfolio completeness and evidence-gap analysis.
- AI-assisted rewriting that preserves the student's actual contribution and does not invent impact or awards.
- Achievement/project descriptions adapted to a selected opportunity or application.
- Evidence links/files in private storage, access-controlled downloads, and PDF export.
- Portfolio versions or tailored views for different application goals.

### E. AI Mentor Suite
- General academic and opportunity mentor.
- Career/major exploration mentor.
- Application and essay planning mentor (feedback and structure, not fabricated personal experiences).
- Project/startup mentor.
- Portfolio reviewer.
- Research mentor.
- Each mode uses the same student-approved profile context, explains uncertainty, cites catalogue records when recommending an opportunity, and has explicit usage limits.
- The system must not imply that a human counsellor reviewed the work when it was AI-generated.

### F. Readiness & Progress
- Explainable readiness dimensions: profile clarity, evidence/portfolio, academic preparation, initiative, application readiness, and execution consistency.
- No single opaque score that claims to predict admission or success.
- Show evidence behind each dimension and 1–3 next actions.
- Progress history and periodic review.

### G. Parent / School collaboration
- Student-initiated, revocable parent linking.
- Parent sees only the explicitly approved progress summary; no default access to private chats, drafts, or sensitive files.
- Optional school dashboard with aggregate, privacy-preserving reporting.
- Advisor accounts and "school-certified" labels only after a real verification and authorization process.

## 4. Current implementation truth (must be rechecked against the latest branch)

Known existing building blocks:
- Student signup/profile and onboarding.
- Opportunity catalogue, filters/matching foundations, and saved opportunities.
- Application/task tracking foundations.
- Portfolio entries, evidence upload/download foundations, and PDF/export work.
- Adaptive Discovery and career hypotheses.
- AI Mentor server function with contextual profile/history retrieval and provider fallback.
- Parent relationship/overview foundations with access restrictions.
- Admin opportunity moderation and Telegram ingestion foundations.
- RU/EN/KZ dictionaries and localization foundations.
- Pro pricing page with the 5,000 ₸ / month target price; purchase is disabled until the promised package is built and tested. Manual payment-review code exists but is not currently accepting public payments.

Known gaps / not yet proven:
- Pro entitlements and server-side usage limits need a full audit; a pricing page is not proof that paid capabilities are gated correctly.
- A provider API key is not configured. The current deterministic fallback is not equivalent to a generative AI service.
- Automated recurring billing is not configured. The public purchase CTA is disabled and no payments are accepted; do not describe the manual review code as a live checkout or recurring billing.
- Specialized mentor modes, saved searches/collections, full readiness dimensions, 30/90-day strategy, periodic reassessment, and complete parent/school collaboration need implementation and tests.
- Telegram reminders require secure bot credentials, user opt-in, unsubscribe, rate limits, and delivery monitoring.
- Calendar export and advanced reports need end-to-end validation.
- E2E coverage is being expanded to application/task tracking and the complete student-approved parent-link lifecycle. Passing the expanded run is still pending, and this does not prove the complete paid product.

## 4.1 Engineering status — 5 December 2026

Implemented in the current rebuild branch (not yet deployed):
- Central Pro entitlement registry defines ten feature keys. Server-side checks are wired for Personal Strategy Studio, Advanced Opportunity Intelligence, Portfolio Intelligence, specialist AI Mentor modes, Readiness history, and student-approved School Collaboration; portfolio AI polishing retains its existing server check.
- Personal Strategy Studio creates versioned 30/90-day plans, weekly goals, and saved weekly reviews. It uses the configured server AI provider when a key exists and a deterministic personalized fallback otherwise.
- Opportunity Intelligence checks recorded age, grade, country, deadline, and requirement data. Unknown fields remain unknown; the result explicitly is not an admissions decision.
- Portfolio Intelligence stores a completeness/evidence/role/outcome audit and optional target-opportunity alignment gaps.
- AI Mentor has general, career, academic, applications, startup, research, and portfolio modes. Specialist modes are server-gated.
- Readiness Pro stores historical snapshots with evidence coverage and next steps. It measures recorded activity, not talent or admission chances.
- School Collaboration supports educator workspaces, time-limited student invitations, scoped student consent, anonymized educator summaries, and student revocation.
- Added private Storage owner-policy SQL for the evidence bucket. It has not been executed because the automation role does not own `storage.objects`; only the authorized database owner can apply it.
- Added draft Privacy Notice and Terms pages in EN/RU/KK, an in-app support request page, a production runbook, a billing provider contract, and a bounded staging smoke-load script.
- Checkout is now fail-closed unless an approved provider and required webhook configuration are present. The database has an idempotent provider-event RPC, but no live payment provider, webhook endpoint, cancellation API, or refund flow is connected.
- New Growth Studio, School, Privacy, Terms, and Support copy is available in EN/RU/KK. This is not a complete localization audit of every legacy screen.

Still not proven / incomplete:
- Quality CI and browser E2E must pass on the same latest commit. Recent browser runs were interrupted by subsequent pushes; do not call the expanded suite passed until a complete run succeeds.
- No AI provider secret is configured in Vercel. AI-powered features use a clearly identified deterministic fallback until an authorized project owner configures a provider secret and reviews its data-processing terms.
- New SQL migrations are committed to the rebuild branch but have not been applied to the active hosted Supabase project.
- Storage owner policies are prepared but not applied.
- Stripe does not onboard businesses registered in Kazakhstan according to its official supported-country list. A legally eligible adult-authorized operator must select and contract with a provider that supports the actual business location. No workaround or borrowed account should be used.
- Subscription event recording exists, but real recurring payments, cancellation, retries, invoices, refunds, disputes, and reconciliation remain unimplemented until a provider is selected and its signed webhook/API is integrated.
- Privacy and Terms pages are drafts and require review by the responsible adult/legal entity and local counsel before public launch.
- Analytics are not enabled; the smoke-load script is prepared but has not been run against a staging Preview.
- PR #3 remains OPEN + DRAFT. No Production deployment or merge has been made.

## 5. Acceptance criteria before charging 5,000 ₸

1. A user can see a precise Free/Pro comparison before payment.
2. Every Pro promise has a working UI path and server-enforced entitlement.
3. Free users retain the promised free features; Pro-only server actions reject non-Pro access safely.
4. A paid test account receives all listed Pro entitlements immediately after verified activation.
5. An expired/cancelled account loses Pro-only entitlements without losing its profile, portfolio, or data.
6. Payment status is auditable; admins cannot silently activate arbitrary users without a recorded reason.
7. Pricing, renewal period, cancellation, refund/support contact, and manual-vs-automatic payment behavior are explicit.
8. Parent access remains consent-based regardless of subscription tier.
9. AI output is labeled accurately; no key means fallback, not "full AI".
10. RU/EN/KZ pricing and feature descriptions are consistent.
11. Automated tests cover Free/Pro access, payment state transitions, expiry, and parent privacy.
12. Pilot with real student feedback confirms that the Pro package saves meaningful time or improves follow-through before scaling.

## 6. Delivery order

### P0 — Honest product contract and billing safety
- Audit every current Pro UI flag, database entitlement, server action, and payment transition.
- Build a single entitlement matrix and central server helper.
- Align the public pricing page with implemented features; mark roadmap items as planned, not available.
- Add activation/expiry/audit trail and cancellation/support wording.
- Do not enable automatic charging until a compliant provider and owner-approved billing setup exist.

### P1 — Deliver the core paid value
- Advanced matching explanations and eligibility gaps.
- Application workspace with checklists, tasks, timeline, reminders.
- Portfolio gap analysis and tailored export.
- 30/90-day plan with weekly next actions.
- Pro usage limits and server-side authorization tests.

### P2 — AI and intelligence
- Configure a provider key in Vercel Preview (never in chat/source control).
- Add provider health checks, timeouts, token/cost limits, redaction, safe fallback, and prompt-injection tests.
- Implement specialist modes and readiness dimensions with evidence-based explanations.

### P3 — Retention and collaboration
- Calendar export and opt-in Telegram reminders.
- Parent portal improvements and revocation tests.
- School dashboard only after privacy and authorization design.

### P4 — Scale and commercial validation
- Product analytics, activation/retention funnel, feedback collection, cohort analysis.
- Interview users and run a small supervised Pro pilot.
- Validate price/value and support burden before broad marketing.

## 7. Business guardrails

- The current target model remains 5,000 ₸ per month for Pro; do not silently replace it with one-time payments or a different subscription price.
- Do not launch or charge for unbuilt features.
- Do not promise admission, scholarships, guaranteed outcomes, or human expert review.
- Avoid collecting unnecessary personal data from minors. Parent access is explicit, limited, and revocable.
- The core catalogue and basic discovery should remain useful without payment.
