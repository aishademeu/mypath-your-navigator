import test from "node:test";
import assert from "node:assert/strict";
import { calculateReadiness } from "./readiness.js";

test("new student starts with a neutral zero baseline", () => {
  const result = calculateReadiness({});
  assert.equal(result.score, 0);
  assert.equal(result.dimensions.length, 4);
  assert.equal(result.nextFocus, "profile");
});

test("real profile, portfolio, and task data increase readiness dimensions", () => {
  const result = calculateReadiness({
    profile: { name: "A", age: 15, grade: "9", country: "KZ", school: "School", mini_bio: "Student" },
    onboarding: { completed_at: "2026-12-01", interests: ["AI", "Business"], goals: ["Research"] },
    portfolio: [{ section: "projects" }, { section: "achievements" }, { section: "leadership" }],
    applications: [{ status: "planning" }],
    tasks: [{ completed: true }, { completed: false }],
  });
  assert.ok(result.score > 0);
  assert.ok(result.dimensions.every((item) => item.score >= 0 && item.score <= 100));
});

test("readiness dimensions are capped at 100", () => {
  const result = calculateReadiness({
    profile: { name: "A", age: 15, grade: "9", country: "KZ", school: "School", about: "About" },
    onboarding: { completed_at: "2026-12-01", interests: ["AI", "CS", "Business", "Research", "Design"], goals: ["Research"] },
    portfolio: Array.from({ length: 30 }, (_, i) => ({ section: String(i) })),
    applications: Array.from({ length: 20 }, () => ({ status: "planning" })),
    tasks: Array.from({ length: 30 }, () => ({ completed: true })),
  });
  assert.equal(result.score, 100);
  assert.ok(result.dimensions.every((item) => item.score === 100));
});
