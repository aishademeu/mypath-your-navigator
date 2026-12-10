export interface StrategyPlanInput {
  profile?: Record<string, any>;
  onboarding?: Record<string, any>;
  hypotheses?: any[];
  portfolio?: any[];
  evidence?: any[];
  savedOpportunities?: any[];
  now?: string;
}
export function buildStrategyPlan(input?: StrategyPlanInput): Record<string, any>;
export function evaluateOpportunityEligibility(input?: { profile?: Record<string, any>; opportunity?: Record<string, any> }): Record<string, any>;
export function auditPortfolio(input?: { items?: any[]; evidence?: any[]; targetOpportunity?: Record<string, any> | null }): Record<string, any>;
