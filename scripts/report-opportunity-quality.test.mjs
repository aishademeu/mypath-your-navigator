import test from "node:test";
import assert from "node:assert/strict";
import { buildOpportunityQualityReport } from "./report-opportunity-quality.mjs";

const base = {
  id: "sample",
  slug: "sample",
  official_url: "https://example.org/program",
  source_url: "https://example.org/source",
  eligibility_countries: ["KZ"],
  excluded_countries: [],
  min_age: 14,
  max_age: 18,
  min_grade: 8,
  max_grade: 11,
  deadline_type: "fixed",
  deadline_date: "2026-11-30",
  status: "active",
  citizenship_rule: "open",
  verified_at: "2026-10-01T00:00:00Z",
  verification_note: "Checked official provider page.",
};

test("creates prioritized review issues without mutating catalog records", () => {
  const record = { ...base };
  const before = structuredClone(record);
  const report = buildOpportunityQualityReport([record], {
    now: new Date("2026-12-10T00:00:00Z"),
  });

  assert.equal(report.mode, "report_only");
  assert.equal(report.automaticChanges, false);
  assert.deepEqual(record, before);
  assert.ok(report.issues.some((issue) => issue.code === "active_fixed_deadline_passed" && issue.priority === "high"));
  assert.ok(report.issues.some((issue) => issue.code === "verification_stale" && issue.priority === "medium"));
  assert.equal(report.summary.totalRecords, 1);
  assert.ok(report.summary.reviewIssues >= 2);
});

test("flags missing verification evidence and unspecified country scope without assuming ineligibility", () => {
  const record = {
    ...base,
    deadline_type: "rolling",
    deadline_date: null,
    status: "active",
    citizenship_rule: "open",
    eligibility_countries: [],
    excluded_countries: [],
    verification_note: "",
  };
  const report = buildOpportunityQualityReport([record], {
    now: new Date("2026-12-10T00:00:00Z"),
  });

  assert.ok(report.issues.some((issue) => issue.code === "verification_evidence_missing"));
  assert.ok(report.issues.some((issue) => issue.code === "country_scope_not_explicit"));
  assert.equal(report.structuralErrors.length, 0);
});

test("keeps structural errors separate from review warnings", () => {
  const report = buildOpportunityQualityReport([
    { ...base, official_url: "javascript:alert(1)" },
  ], { now: new Date("2026-12-10T00:00:00Z") });

  assert.ok(report.structuralErrors.some((error) => error.includes("official_url")));
  assert.ok(Array.isArray(report.issues));
});

test("orders urgent issues before medium and low priority issues", () => {
  const report = buildOpportunityQualityReport([
    {
      ...base,
      deadline_type: "rolling",
      deadline_date: null,
      status: "active",
      citizenship_rule: "open",
      eligibility_countries: [],
      excluded_countries: [],
      verified_at: null,
      verification_note: "",
    },
  ], { now: new Date("2026-12-10T00:00:00Z") });

  const priorities = report.issues.map((issue) => issue.priority);
  const rank = { high: 0, medium: 1, low: 2 };
  assert.deepEqual(priorities, [...priorities].sort((a, b) => rank[a] - rank[b]));
});

test("reports malformed records without crashing while sorting issue identifiers", () => {
  const report = buildOpportunityQualityReport([
    {
      ...base,
      id: 42,
      deadline_type: "fixed",
      deadline_date: "2026-11-30",
      status: "active",
      verified_at: null,
      verification_note: "",
    },
  ], { now: new Date("2026-12-10T00:00:00Z") });

  assert.ok(report.structuralErrors.some((error) => error.includes("missing string id")));
  assert.ok(report.issues.length > 0);
  assert.ok(report.issues.every((issue) => issue.priority));
});


test("prioritizes active annual estimates as high-risk review issues", () => {
  const report = buildOpportunityQualityReport([
    { ...base, deadline_type: "annual_estimate", deadline_date: "2027-04-01" },
  ], { now: new Date("2026-12-10T00:00:00Z") });

  assert.ok(report.issues.some((issue) =>
    issue.code === "active_annual_deadline_unconfirmed" && issue.priority === "high"
  ));
});
