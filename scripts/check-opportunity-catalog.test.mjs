import test from "node:test";
import assert from "node:assert/strict";
import { auditOpportunityCatalog } from "./check-opportunity-catalog.mjs";

const base = {
  id: "sample",
  slug: "sample",
  official_url: "https://example.org/program",
  source_url: "https://example.org/source",
  eligibility_countries: [],
  excluded_countries: [],
  min_age: 14,
  max_age: 18,
  min_grade: 8,
  max_grade: 11,
  deadline_type: "fixed",
  deadline_date: "2027-01-01",
  status: "active",
  citizenship_rule: "open",
  verified_at: "2026-12-01T00:00:00Z",
};

test("passes structurally valid records without warnings", () => {
  const report = auditOpportunityCatalog([base], { now: new Date("2026-12-08T00:00:00Z") });
  assert.deepEqual(report.errors, []);
  assert.deepEqual(report.warnings, []);
  assert.equal(report.summary.total, 1);
});

test("warns on active fixed deadlines that have passed without changing status", () => {
  const record = { ...base, deadline_date: "2026-11-30" };
  const report = auditOpportunityCatalog([record], { now: new Date("2026-12-08T00:00:00Z") });
  assert.equal(report.warnings[0].code, "active_fixed_deadline_passed");
  assert.equal(record.status, "active");
});

test("warns when verification metadata is older than the configured threshold", () => {
  const report = auditOpportunityCatalog(
    [{ ...base, verified_at: "2026-10-01T00:00:00Z" }],
    { now: new Date("2026-12-08T00:00:00Z"), maxVerificationAgeDays: 30 },
  );
  assert.ok(report.warnings.some((item) => item.code === "verification_stale"));
});

test("rejects duplicate ids, invalid URLs, and reversed eligibility ranges", () => {
  const report = auditOpportunityCatalog([
    { ...base, official_url: "javascript:alert(1)", min_age: 18, max_age: 14 },
    { ...base },
  ]);
  assert.ok(report.errors.some((item) => item.includes("duplicate id")));
  assert.ok(report.errors.some((item) => item.includes("absolute HTTP(S) URL")));
  assert.ok(report.errors.some((item) => item.includes("min_age exceeds max_age")));
});

test("warns when expired status conflicts with a future deadline", () => {
  const report = auditOpportunityCatalog(
    [{ ...base, status: "expired", deadline_date: "2027-01-01" }],
    { now: new Date("2026-12-08T00:00:00Z") },
  );
  assert.ok(report.warnings.some((item) => item.code === "expired_deadline_not_passed"));
});

test("rejects impossible calendar dates instead of normalizing them", () => {
  const report = auditOpportunityCatalog(
    [{ ...base, deadline_date: "2026-02-31" }],
    { now: new Date("2026-12-08T00:00:00Z") },
  );
  assert.ok(report.errors.some((item) => item.includes("real calendar date")));
});

test("rejects unknown status and deadline metadata enums", () => {
  const report = auditOpportunityCatalog([
    { ...base, status: "maybe", deadline_type: "sometimes" },
  ]);
  assert.ok(report.errors.some((item) => item.includes("status must be")));
  assert.ok(report.errors.some((item) => item.includes("deadline_type must be")));
});

test("requires a date for active fixed-deadline opportunities", () => {
  const report = auditOpportunityCatalog([
    { ...base, deadline_date: null },
  ]);
  assert.ok(report.errors.some((item) => item.includes("must include deadline_date")));
});


test("requires valid source URLs and country-code arrays", () => {
  const report = auditOpportunityCatalog([{
    ...base,
    source_url: "javascript:alert(1)",
    eligibility_countries: "KZ",
    excluded_countries: [],
  }]);
  assert.ok(report.errors.some((item) => item.includes("source_url must be an absolute HTTP(S) URL")));
  assert.ok(report.errors.some((item) => item.includes("eligibility_countries must be an array")));
});

test("rejects malformed, duplicate, and overlapping country codes", () => {
  const report = auditOpportunityCatalog([{
    ...base,
    source_url: "https://example.org/source",
    eligibility_countries: ["KZ", "KZ", "usa"],
    excluded_countries: ["KZ"],
  }]);
  assert.ok(report.errors.some((item) => item.includes("invalid country code")));
  assert.ok(report.errors.some((item) => item.includes("duplicate country code")));
  assert.ok(report.errors.some((item) => item.includes("cannot be both eligible and excluded")));
});

test("requires US eligibility for us_only records", () => {
  const report = auditOpportunityCatalog([{
    ...base,
    source_url: "https://example.org/source",
    citizenship_rule: "us_only",
    eligibility_countries: ["CA"],
    excluded_countries: [],
  }]);
  assert.ok(report.errors.some((item) => item.includes("us_only records must include US")));
});

test("accepts valid source URLs and country metadata", () => {
  const report = auditOpportunityCatalog([{
    ...base,
    source_url: "https://example.org/source",
    eligibility_countries: ["KZ", "US"],
    excluded_countries: ["CA"],
  }]);
  assert.deepEqual(report.errors, []);
});


test("accepts needs_review as a non-publication review state", () => {
  const report = auditOpportunityCatalog([
    { ...base, status: "needs_review", deadline_type: "rolling", deadline_date: null },
  ]);
  assert.deepEqual(report.errors, []);
});


test("warns when an active opportunity uses an unconfirmed annual deadline estimate", () => {
  const report = auditOpportunityCatalog([
    { ...base, deadline_type: "annual_estimate", deadline_date: "2027-04-01" },
  ], { now: new Date("2026-12-10T00:00:00Z") });
  assert.ok(report.warnings.some((item) => item.code === "active_annual_deadline_unconfirmed"));
});
