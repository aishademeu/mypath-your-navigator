export type ReadinessDimensionKey = "profile" | "exploration" | "portfolio" | "execution";
export interface ReadinessInput {
  profile?: { name?: string | null; age?: number | null; grade?: string | null; country?: string | null; school?: string | null; mini_bio?: string | null; about?: string | null } | null;
  onboarding?: { completed_at?: string | null; interests?: string[]; goals?: string[] } | null;
  portfolio?: Array<{ section: string }>;
  applications?: Array<{ status: string }>;
  tasks?: Array<{ completed: boolean }>;
}
export interface ReadinessResult {
  score: number;
  dimensions: Array<{ key: ReadinessDimensionKey; score: number }>;
  nextFocus: ReadinessDimensionKey;
}
export function calculateReadiness(input: ReadinessInput): ReadinessResult;
