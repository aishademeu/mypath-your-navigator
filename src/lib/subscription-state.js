/**
 * Pure, fail-closed subscription state evaluation shared by server code and tests.
 * A Pro subscription is active only when its period end is a valid future timestamp.
 */
export function evaluateSubscriptionState(data, nowMs = Date.now()) {
  if (!data) {
    return { state: "FREE", currentPeriodEnd: null, plan: "free" };
  }

  if (data.plan === "pro") {
    if (data.status === "active") {
      const periodEnd = data.current_period_end ? Date.parse(data.current_period_end) : Number.NaN;
      if (Number.isFinite(periodEnd) && periodEnd > nowMs) {
        return { state: "PRO_ACTIVE", currentPeriodEnd: data.current_period_end, plan: "pro" };
      }
      return { state: "PRO_EXPIRED", currentPeriodEnd: data.current_period_end ?? null, plan: "pro" };
    }
    if (data.status === "cancelled") {
      return { state: "CANCELLED", currentPeriodEnd: data.current_period_end ?? null, plan: "pro" };
    }
    if (data.status === "payment_failed") {
      return { state: "PAYMENT_FAILED", currentPeriodEnd: data.current_period_end ?? null, plan: "pro" };
    }
  }

  return { state: "FREE", currentPeriodEnd: null, plan: "free" };
}
