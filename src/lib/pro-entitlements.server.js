import { getUserSubscriptionState } from "./billing.server";

/** @typedef {import("./billing.server").SubscriptionState} SubscriptionState */

export const PRO_FEATURES = [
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
] as const;

export type ProFeature = (typeof PRO_FEATURES)[number];

export type ProEntitlement = {
  feature: ProFeature;
  allowed: boolean;
  subscriptionState: SubscriptionState;
  requiredPlan: "pro";
};

/**
 * Single server-side entitlement entry point.
 * UI visibility is not authorization; every paid server operation must call
 * this function before accessing paid data or invoking a paid provider.
 */
export async function getProEntitlement(
  userId: string,
  feature: ProFeature,
): Promise<ProEntitlement> {
  const subscription = await getUserSubscriptionState(userId);
  return {
    feature,
    allowed: subscription.state === "PRO_ACTIVE",
    subscriptionState: subscription.state,
    requiredPlan: "pro",
  };
}

export async function requireProFeature(
  userId: string,
  feature: ProFeature,
): Promise<void> {
  const entitlement = await getProEntitlement(userId, feature);
  if (!entitlement.allowed) {
    throw new Error(
      `This feature requires an active MyPath Pro subscription: ${feature}.`,
    );
  }
}
