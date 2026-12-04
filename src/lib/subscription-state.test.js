import test from "node:test";
import assert from "node:assert/strict";
import { evaluateSubscriptionState } from "./subscription-state.js";

const NOW = Date.parse("2026-12-05T00:00:00.000Z");

test("active Pro requires a valid future period end", () => {
  assert.equal(
    evaluateSubscriptionState(
      { plan: "pro", status: "active", current_period_end: "2026-12-06T00:00:00.000Z" },
      NOW,
    ).state,
    "PRO_ACTIVE",
  );
});

test("expired Pro is denied", () => {
  assert.equal(
    evaluateSubscriptionState(
      { plan: "pro", status: "active", current_period_end: "2026-12-04T00:00:00.000Z" },
      NOW,
    ).state,
    "PRO_EXPIRED",
  );
});

test("missing or invalid period end fails closed", () => {
  assert.equal(evaluateSubscriptionState({ plan: "pro", status: "active" }, NOW).state, "PRO_EXPIRED");
  assert.equal(
    evaluateSubscriptionState(
      { plan: "pro", status: "active", current_period_end: "not-a-date" },
      NOW,
    ).state,
    "PRO_EXPIRED",
  );
});

test("period end equal to now is expired", () => {
  assert.equal(
    evaluateSubscriptionState(
      { plan: "pro", status: "active", current_period_end: "2026-12-05T00:00:00.000Z" },
      NOW,
    ).state,
    "PRO_EXPIRED",
  );
});

test("cancelled and failed payments never grant Pro", () => {
  assert.equal(
    evaluateSubscriptionState(
      { plan: "pro", status: "cancelled", current_period_end: "2026-12-06T00:00:00.000Z" },
      NOW,
    ).state,
    "CANCELLED",
  );
  assert.equal(
    evaluateSubscriptionState(
      { plan: "pro", status: "payment_failed", current_period_end: "2026-12-06T00:00:00.000Z" },
      NOW,
    ).state,
    "PAYMENT_FAILED",
  );
});

test("free and unknown plans remain free", () => {
  assert.equal(evaluateSubscriptionState(null, NOW).state, "FREE");
  assert.equal(evaluateSubscriptionState({ plan: "free", status: "active" }, NOW).state, "FREE");
});
