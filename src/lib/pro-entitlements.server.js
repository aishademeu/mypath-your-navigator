import { getUserSubscriptionState } from "./billing.server";

export const PRO_FEATURES = Object.freeze([
  "advanced_opportunity_intelligence",
  "application_workspace_advanced",
  "portfolio_intelligence",
  "portfolio_ai_polish",
  "ai_mentor_specialist_modes",
  "personal_strategy_studio",
  "readiness_analytics",
  "parent_school_collaboration",
  "calendar_and_deadline_automation",
  "enhanced_exports",
]);

/**
 * Single server-side entitlement entry point.
 * UI visibility is not authorization; every paid server operation must call
 * this function before accessing paid data or invoking a paid provider.
 */
export async function getProEntitlement(userId, feature) {
  const subscription = await getUserSubscriptionState(userId);
  return {
    feature,
    allowed: subscription.state === "PRO_ACTIVE",
    subscriptionState: subscription.state,
    requiredPlan: "pro",
  };
}

export async function requireProFeature(userId, feature) {
  const entitlement = await getProEntitlement(userId, feature);
  if (!entitlement.allowed) {
    throw new Error(
      `This feature requires an active MyPath Pro subscription: ${feature}.`,
    );
  }
}
