import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { auditOpportunityCatalog } from "./check-opportunity-catalog.mjs";

const PRIORITY = {
  active_fixed_deadline_passed: "high",
  active_annual_deadline_unconfirmed: "high",
  expired_deadline_not_passed: "high",
  verification_missing: "high",
  verification_evidence_missing: "medium",
  verification_stale: "medium",
  country_scope_not_explicit: "low",
};

export function buildOpportunityQualityReport(records, options = {}) {
  const audit = auditOpportunityCatalog(records, options);
  const issues = audit.warnings.map((warning) => ({
    ...warning,
    priority: PRIORITY[warning.code] ?? "medium",
    action: actionFor(warning.code),
  }));

  for (const item of Array.isArray(records) ? records : []) {
    if (!item || typeof item !== "object") continue;
    if (typeof item.verification_note !== "string" || !item.verification_note.trim()) {
      issues.push({
        code: "verification_evidence_missing",
        id: item.id ?? "unknown",
        priority: PRIORITY.verification_evidence_missing,
        message: "No verification note explains what source was checked or what was confirmed.",
        action: "Review the official provider page and record a concise evidence note; do not change verified_at until checked.",
      });
    }
    if (
      item.status === "active" &&
      item.citizenship_rule === "open" &&
      Array.isArray(item.eligibility_countries) &&
      item.eligibility_countries.length === 0 &&
      Array.isArray(item.excluded_countries) &&
      item.excluded_countries.length === 0
    ) {
      issues.push({
        code: "country_scope_not_explicit",
        id: item.id ?? "unknown",
        priority: PRIORITY.country_scope_not_explicit,
        message: "No country list is recorded. This may mean global eligibility, but the metadata alone does not prove it.",
        action: "Check the official eligibility wording. Record country restrictions only when explicitly supported.",
      });
    }
  }

  const priorityOrder = { high: 0, medium: 1, low: 2 };
  issues.sort((a, b) =>
    priorityOrder[a.priority] - priorityOrder[b.priority] ||
    a.code.localeCompare(b.code) ||
    String(a.id ?? "").localeCompare(String(b.id ?? "")),
  );

  const countsByPriority = issues.reduce((counts, issue) => {
    counts[issue.priority] = (counts[issue.priority] ?? 0) + 1;
    return counts;
  }, { high: 0, medium: 0, low: 0 });
  const countsByCode = issues.reduce((counts, issue) => {
    counts[issue.code] = (counts[issue.code] ?? 0) + 1;
    return counts;
  }, {});

  return {
    generatedAt: new Date(options.now ?? Date.now()).toISOString(),
    mode: "report_only",
    automaticChanges: false,
    summary: {
      totalRecords: Array.isArray(records) ? records.length : 0,
      structuralErrors: audit.errors.length,
      reviewIssues: issues.length,
      countsByPriority,
      countsByCode,
      catalogStatus: audit.summary.countByStatus ?? {},
    },
    structuralErrors: audit.errors,
    issues,
  };
}

function actionFor(code) {
  switch (code) {
    case "active_annual_deadline_unconfirmed":
      return "Verify the current cycle and exact deadline on the official provider page; keep the record out of the active catalog until confirmed.";
    case "active_fixed_deadline_passed":
      return "Check the official cycle page. Mark closed only if the provider confirms intake is closed; consider extensions and later stages.";
    case "expired_deadline_not_passed":
      return "Check the official page and correct the status or deadline only when supported by evidence.";
    case "verification_missing":
      return "Check the official provider source before publishing; record the source-check date and evidence.";
    case "verification_stale":
      return "Recheck deadline, eligibility, cost and application status on the official provider page.";
    default:
      return "Review the official provider page and record only explicitly confirmed facts.";
  }
}

async function main() {
  const file = path.join(process.cwd(), "data", "opportunities.json");
  const records = JSON.parse(await readFile(file, "utf8"));
  const report = buildOpportunityQualityReport(records);
  console.log("Opportunity quality report (metadata checks only; no live website checks)");
  console.log(JSON.stringify(report.summary, null, 2));
  if (report.structuralErrors.length) {
    console.error("\nStructural errors:");
    for (const error of report.structuralErrors) console.error(`- ${error}`);
    process.exitCode = 1;
  }
  if (report.issues.length) {
    console.log("\nReview queue:");
    for (const issue of report.issues) {
      console.log(`- [${issue.priority.toUpperCase()}] [${issue.code}] ${issue.id}: ${issue.message}`);
      console.log(`  Next: ${issue.action}`);
    }
  }
  console.log("\nReport-only: no catalog records were modified.");
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  await main();
}
