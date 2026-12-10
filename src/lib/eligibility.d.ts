export type EligibilityStatus = "eligible" | "ineligible" | "unknown";
export type EligibilityOpportunity = {
  minAge?: number | null;
  maxAge?: number | null;
  minGrade?: number | null;
  maxGrade?: number | null;
  countries?: "worldwide" | string[] | null;
};
export type EligibilityProfile = {
  age?: number | null;
  grade?: number | null;
  country?: string | null;
};
export function evaluateEligibility(
  opportunity: EligibilityOpportunity,
  profile: EligibilityProfile,
): {
  status: EligibilityStatus;
  eligible: boolean;
  unknown: boolean;
  blockers: string[];
};
