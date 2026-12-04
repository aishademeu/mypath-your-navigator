import { describe, expect, it } from "vitest";
import { calculateReadiness } from "./readiness.js";

describe("calculateReadiness", () => {
  it("returns a safe zero baseline for a new student", () => {
    const result = calculateReadiness({});
    expect(result.score).toBe(0);
    expect(result.dimensions).toHaveLength(4);
    expect(result.nextFocus).toBe("profile");
  });

  it("increases dimensions when real profile, portfolio, and task data exists", () => {
    const result = calculateReadiness({
      profile: { name: "A", age: 15, grade: "9", country: "KZ", school: "School", mini_bio: "Student" },
      onboarding: { completed_at: "2026-12-01", interests: ["AI", "Business"], goals: ["Research"] },
      portfolio: [{ section: "projects" }, { section: "achievements" }, { section: "leadership" }],
      applications: [{ status: "planning" }],
      tasks: [{ completed: true }, { completed: false }],
    });
    expect(result.score).toBeGreaterThan(0);
    expect(result.dimensions.every((item) => item.score >= 0 && item.score <= 100)).toBe(true);
  });

  it("does not exceed 100 with large activity counts", () => {
    const result = calculateReadiness({
      profile: { name: "A", age: 15, grade: "9", country: "KZ", school: "School", about: "About" },
      onboarding: { completed_at: "2026-12-01", interests: ["AI", "CS", "Business", "Research", "Design"], goals: ["Research"] },
      portfolio: Array.from({ length: 30 }, (_, i) => ({ section: String(i) })),
      applications: Array.from({ length: 20 }, () => ({ status: "planning" })),
      tasks: Array.from({ length: 30 }, () => ({ completed: true })),
    });
    expect(result.score).toBe(100);
    expect(result.dimensions.every((item) => item.score === 100)).toBe(true);
  });
});
