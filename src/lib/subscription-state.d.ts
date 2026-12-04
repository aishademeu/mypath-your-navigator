export type SubscriptionState =
  | "FREE"
  | "PRO_ACTIVE"
  | "PRO_EXPIRED"
  | "PAYMENT_FAILED"
  | "CANCELLED";

export interface SubscriptionRow {
  plan?: string | null;
  status?: string | null;
  current_period_end?: string | null;
}

export interface SubscriptionEvaluation {
  state: SubscriptionState;
  currentPeriodEnd: string | null;
  plan: string;
}

export function evaluateSubscriptionState(
  data: SubscriptionRow | null | undefined,
  nowMs?: number,
): SubscriptionEvaluation;
