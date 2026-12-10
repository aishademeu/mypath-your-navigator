import test from "node:test";
import assert from "node:assert/strict";
import { evaluateEligibility } from "./eligibility.js";

const opportunity = {
  minAge: 14,
  maxAge: 18,
  minGrade: 9,
  maxGrade: 11,
  countries: ["Kazakhstan"],
};

test("does not claim eligibility when age, grade, and country are missing", () => {
  const result = evaluateEligibility(opportunity, {});
  assert.equal(result.status, "unknown");
  assert.equal(result.eligible, false);
  assert.equal(result.unknown, true);
  assert.equal(result.blockers.length, 3);
});

test("confirms eligibility only when all known restrictions match", () => {
  const result = evaluateEligibility(opportunity, {
    age: 15,
    grade: 9,
    country: "KZ",
  });
  assert.equal(result.status, "eligible");
  assert.equal(result.eligible, true);
  assert.deepEqual(result.blockers, []);
});

test("marks a confirmed age mismatch as ineligible", () => {
  const result = evaluateEligibility(opportunity, {
    age: 13,
    grade: 9,
    country: "Kazakhstan",
  });
  assert.equal(result.status, "ineligible");
  assert.equal(result.eligible, false);
  assert.match(result.blockers[0], /Age range/);
});

test("reports known mismatch even when another requirement is unknown", () => {
  const result = evaluateEligibility(opportunity, { age: 13 });
  assert.equal(result.status, "ineligible");
  assert.equal(result.unknown, false);
  assert.ok(result.blockers.some((item) => item.includes("grade")));
  assert.ok(result.blockers.some((item) => item.includes("country")));
});

test("worldwide opportunities do not require country details", () => {
  const result = evaluateEligibility(
    { countries: "worldwide" },
    { age: null, grade: null, country: null },
  );
  assert.equal(result.status, "eligible");
});

test("unrestricted age and grade fields do not require profile details", () => {
  const result = evaluateEligibility(
    { countries: "worldwide" },
    {},
  );
  assert.equal(result.status, "eligible");
});
