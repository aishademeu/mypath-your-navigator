import test from "node:test";
import assert from "node:assert/strict";
import { matchOpportunityInterests, matchesOpportunityType } from "./opportunity-matching.js";

test("matches student-facing interests to normalized catalogue directions", () => {
  assert.deepEqual(
    matchOpportunityInterests(["computer_science", "ai", "stem"], [], ["Technology", "Arts"]),
    ["Technology"],
  );
  assert.deepEqual(
    matchOpportunityInterests(["social_sciences", "humanities"], [], ["Psychology", "History"]),
    ["Psychology", "History"],
  );
});

test("uses tags when a direction is absent", () => {
  assert.deepEqual(
    matchOpportunityInterests([], ["robotics", "machine_learning"], ["Technology", "Music"]),
    ["Technology"],
  );
});

test("matches category preferences to database category aliases", () => {
  assert.equal(matchesOpportunityType("Competitions", ["Hackathons"]), true);
  assert.equal(matchesOpportunityType("Projects", ["Courses"]), true);
  assert.equal(matchesOpportunityType("Research", ["Research"]), true);
  assert.equal(matchesOpportunityType("Research", ["Scholarships"]), false);
});

test("maps raw database categories to canonical categories", () => {
  assert.equal(matchesOpportunityType("hackathon", ["Competitions"]), true);
  assert.equal(matchesOpportunityType("fellowship", ["Research"]), true);
  assert.equal(matchesOpportunityType("summer_school", ["Summer Programs"]), true);
  assert.equal(matchesOpportunityType("entrepreneurship", ["Courses"]), true);
});

test("does not invent a match when interests are unrelated", () => {
  assert.deepEqual(
    matchOpportunityInterests(["computer_science"], [], ["Music", "History"]),
    [],
  );
});
