import { readFileSync } from "node:fs";

const source = readFileSync("src/lib/server-functions.ts", "utf8");
const declarations = [
  ...source.matchAll(/export const (\w+) = createServerFn\(\{ method: "POST" \}\)/g),
];

if (declarations.length === 0) {
  throw new Error("No POST server functions were found; security audit cannot pass.");
}

const failures = [];
for (let i = 0; i < declarations.length; i += 1) {
  const current = declarations[i];
  const next = declarations[i + 1];
  const chunk = source.slice(current.index, next?.index ?? source.length);
  const name = current[1];

  if (!chunk.includes(".middleware([requireSupabaseAuth])")) {
    failures.push(`${name}: missing requireSupabaseAuth middleware`);
  }
  if (!chunk.includes("enforceServerRateLimit(")) {
    failures.push(`${name}: missing database-backed rate limiting`);
  }
}


const mentorStart = source.indexOf("export const mentorChatFn");
const mentorEnd = source.indexOf("export const polishPortfolioFn", mentorStart);
const mentorChunk = mentorStart >= 0
  ? source.slice(mentorStart, mentorEnd >= 0 ? mentorEnd : source.length)
  : "";

if (!mentorChunk.includes('.from("my_path_actions")') || !mentorChunk.includes("nextAction: nextActionRes.data")) {
  failures.push("mentorChatFn: missing saved MyPath next-action context");
}


const portfolioPolishStart = source.indexOf("export const polishPortfolioFn");
const portfolioPolishEnd = source.indexOf("export const ", portfolioPolishStart + 1);
const portfolioPolishChunk = portfolioPolishStart >= 0
  ? source.slice(portfolioPolishStart, portfolioPolishEnd >= 0 ? portfolioPolishEnd : source.length)
  : "";

if (!portfolioPolishChunk.includes('requireProFeature(context.userId, "portfolio_ai_polish")') ||
    !source.includes('import { requireProFeature } from "./pro-entitlements.server"')) {
  failures.push("polishPortfolioFn: missing central server-authoritative Pro entitlement check");
}

const entitlementSource = readFileSync("src/lib/pro-entitlements.server.js", "utf8");
const requiredProFeatures = [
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
];
for (const feature of requiredProFeatures) {
  if (!entitlementSource.includes(`"${feature}"`)) {
    failures.push(`Pro entitlement registry: missing feature key ${feature}`);
  }
}
if (!entitlementSource.includes('subscription.state === "PRO_ACTIVE"')) {
  failures.push("Pro entitlement registry: access must require PRO_ACTIVE");
}

const parentOverviewStart = source.indexOf("export const getParentStudentOverviewFn");
const parentOverviewEnd = source.indexOf("export const moderateOpportunityFn", parentOverviewStart);
const parentOverviewChunk = parentOverviewStart >= 0
  ? source.slice(parentOverviewStart, parentOverviewEnd >= 0 ? parentOverviewEnd : source.length)
  : "";

if (!parentOverviewChunk.includes('.from("my_path_actions")') ||
    !parentOverviewChunk.includes('.order("created_at", { ascending: false })') ||
    !parentOverviewChunk.includes(".limit(1)") ||
    !parentOverviewChunk.includes(".maybeSingle()")) {
  failures.push("getParentStudentOverviewFn: active action query must select a single latest record");
}


const parentClaimStart = source.indexOf("export const linkStudentFn");
const parentClaimEnd = source.indexOf("export const ", parentClaimStart + 1);
const parentClaimChunk = parentClaimStart >= 0
  ? source.slice(parentClaimStart, parentClaimEnd >= 0 ? parentClaimEnd : source.length)
  : "";

if (!parentClaimChunk.includes('.in("status", ["pending", "approved"])') ||
    !parentClaimChunk.includes('claimError?.code === "23505"')) {
  failures.push("linkStudentFn: missing duplicate active parent/student link protection");
}

if (failures.length > 0) {
  console.error("Server function security contract failed:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log(
    `Server function security contract passed (${declarations.length} POST handlers: auth + rate limiting).`,
  );
}
