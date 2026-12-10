import type { SubscriptionState } from "./billing.server";

export declare const PRO_FEATURES: readonly [
  "advanced_opportunity_intelligence",
  "application_workspace_advanced",
  "portfolio_intelligence",
  "portfolio_ai_polish",
  "ai_mentor_specialist_modes",
  "personal_strategy_studio",
  "readiness_analytics",
  "parent_school_collaboration",
  "calendar_and_deadline_automation",
  "enhanced_exports"
];

export type ProFeature = (typeof PRO_FEATURES)[number];

export interface ProEntitlement {
  feature: ProFeature;
  allowed: boolean;
  subscriptionState: SubscriptionState;
  requiredPlan: "pro";
}

export function getProEntitlement(userId: string, feature: ProFeature): Promise<ProEntitlement>;
export function requireProFeature(userId: string, feature: ProFeature): Promise<void>;
