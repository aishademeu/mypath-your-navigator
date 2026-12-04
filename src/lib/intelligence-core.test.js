import test from "node:test";
import assert from "node:assert/strict";
import { auditPortfolio, buildStrategyPlan, evaluateOpportunityEligibility } from "./intelligence-core.js";

test("strategy plan includes 30/90 day milestones and weekly goals", () => {
  const plan = buildStrategyPlan({ profile: { name: "Student" }, onboarding: { interests: ["AI"] }, hypotheses: [{ direction_name: "AI research" }] });
  assert.equal(plan.focus, "AI research");
  assert.equal(plan.plan_30_days.length, 4);
  assert.equal(plan.plan_90_days.length, 3);
  assert.equal(plan.weekly_goals.length, 4);
});

test("eligibility flags a known age mismatch and keeps unknowns visible", () => {
  const result = evaluateOpportunityEligibility({ profile: { age: 12, grade: "8", country: "Kazakhstan" }, opportunity: { min_age: 14, eligibility_countries: ["KZ"], deadline_date: "2099-01-01", requirements: ["Essay"] } });
  assert.equal(result.status, "not_eligible");
  assert.ok(result.eligibility_gaps.some((item) => item.key === "age"));
  assert.ok(result.eligibility_gaps.some((item) => item.key === "requirements"));
});

test("country eligibility accepts country names and codes without overstating acceptance", () => {
  const result = evaluateOpportunityEligibility({ profile: { age: 15, country: "Kazakhstan" }, opportunity: { eligibility_countries: ["KZ"], deadline_date: "2099-01-01" } });
  assert.equal(result.status, "potential_match");
  assert.match(result.disclaimer, /not an admissions decision/i);
});

test("portfolio audit rewards linked evidence and surfaces missing role/outcomes", () => {
  const result = auditPortfolio({ items: [{ id: "1", section: "projects", title: "Project", description: "A".repeat(120) }], evidence: [{ item_id: "1" }] });
  assert.ok(result.score > 0);
  assert.ok(result.strengths.some((item) => item.key === "evidence"));
  assert.ok(result.gaps.some((item) => item.key === "role"));
});
