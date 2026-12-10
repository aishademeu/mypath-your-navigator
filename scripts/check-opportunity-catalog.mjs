import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DEFAULT_MAX_VERIFICATION_AGE_DAYS = 30;

export function auditOpportunityCatalog(
  records,
  { now = new Date(), maxVerificationAgeDays = DEFAULT_MAX_VERIFICATION_AGE_DAYS } = {},
) {
  const errors = [];
  const warnings = [];
  const ids = new Set();
  const slugs = new Set();
  const referenceDate = new Date(now);
  referenceDate.setUTCHours(0, 0, 0, 0);

  if (!Array.isArray(records)) {
    return { errors: ["Catalog must be a JSON array."], warnings: [], summary: {} };
  }

  for (const [index, item] of records.entries()) {
    const label = item?.id || `record #${index + 1}`;
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      errors.push(`${label}: record must be an object.`);
      continue;
    }

    if (!item.id || typeof item.id !== "string") errors.push(`${label}: missing string id.`);
    else if (ids.has(item.id)) errors.push(`${label}: duplicate id "${item.id}".`);
    else ids.add(item.id);

    if (!item.slug || typeof item.slug !== "string") errors.push(`${label}: missing string slug.`);
    else if (slugs.has(item.slug)) errors.push(`${label}: duplicate slug "${item.slug}".`);
    else slugs.add(item.slug);

    for (const field of ["official_url", "source_url"]) {
      let valid = false;
      if (typeof item[field] === "string" && item[field].trim() === item[field] && ![...item[field]].some((char) => char.charCodeAt(0) <= 32)) {
        try {
          const parsed = new URL(item[field]);
          valid = ["http:", "https:"].includes(parsed.protocol) && Boolean(parsed.hostname);
        } catch {
          valid = false;
        }
      }
      if (!valid) errors.push(`${label}: ${field} must be an absolute HTTP(S) URL.`);
    }

    if (!["active", "expired", "hidden", "needs_review"].includes(item.status)) {
      errors.push(`${label}: status must be active, expired, hidden, or needs_review.`);
    }
    if (!["fixed", "rolling", "annual_estimate"].includes(item.deadline_type)) {
      errors.push(`${label}: deadline_type must be fixed, rolling, or annual_estimate.`);
    }
    if (!["open", "us_only", "other"].includes(item.citizenship_rule)) {
      errors.push(`${label}: citizenship_rule must be open, us_only, or other.`);
    }

    for (const field of ["eligibility_countries", "excluded_countries"]) {
      const countries = item[field];
      if (!Array.isArray(countries)) {
        errors.push(`${label}: ${field} must be an array of ISO 3166-1 alpha-2 country codes.`);
        continue;
      }
      const seen = new Set();
      for (const code of countries) {
        if (typeof code !== "string" || !/^[A-Z]{2}$/.test(code)) {
          errors.push(`${label}: ${field} contains invalid country code "${String(code)}".`);
          continue;
        }
        if (seen.has(code)) errors.push(`${label}: ${field} contains duplicate country code "${code}".`);
        seen.add(code);
      }
    }
    if (Array.isArray(item.eligibility_countries) && Array.isArray(item.excluded_countries)) {
      for (const code of item.eligibility_countries.filter((code) => item.excluded_countries.includes(code))) {
        errors.push(`${label}: country "${code}" cannot be both eligible and excluded.`);
      }
    }
    if (item.citizenship_rule === "us_only" &&
        Array.isArray(item.eligibility_countries) &&
        !item.eligibility_countries.includes("US")) {
      errors.push(`${label}: us_only records must include US in eligibility_countries.`);
    }
    if (item.status === "active" && item.deadline_type === "fixed" && item.deadline_date == null) {
      errors.push(`${label}: active fixed-deadline record must include deadline_date.`);
    }

    if (item.status === "active" && item.deadline_type === "annual_estimate") {
      warnings.push({
        code: "active_annual_deadline_unconfirmed",
        id: item.id,
        deadline: item.deadline_date ?? null,
        message: "Active record uses an annual estimate rather than a confirmed current-cycle deadline.",
      });
    }

    if (item.min_age != null && item.max_age != null && item.min_age > item.max_age) {
      errors.push(`${label}: min_age exceeds max_age.`);
    }
    if (item.min_grade != null && item.max_grade != null && item.min_grade > item.max_grade) {
      errors.push(`${label}: min_grade exceeds max_grade.`);
    }

    if (item.deadline_date != null) {
      const dateParts = typeof item.deadline_date === "string"
        ? item.deadline_date.match(/^(\d{4})-(\d{2})-(\d{2})$/)
        : null;
      const parsedDeadline = dateParts
        ? new Date(Date.UTC(Number(dateParts[1]), Number(dateParts[2]) - 1, Number(dateParts[3])))
        : null;
      const validDeadline = Boolean(dateParts) &&
        parsedDeadline.getUTCFullYear() === Number(dateParts[1]) &&
        parsedDeadline.getUTCMonth() === Number(dateParts[2]) - 1 &&
        parsedDeadline.getUTCDate() === Number(dateParts[3]);
      if (!validDeadline) {
        errors.push(`${label}: deadline_date must be a real calendar date in YYYY-MM-DD format.`);
      } else {
        const deadline = parsedDeadline;
        if (item.status === "active" && item.deadline_type === "fixed" && deadline < referenceDate) {
          warnings.push({
            code: "active_fixed_deadline_passed",
            id: item.id,
            deadline: item.deadline_date,
            message: "Active record has a fixed deadline in the past; confirm whether the cycle is closed or extended.",
          });
        }
        if (item.status === "expired" && deadline >= referenceDate) {
          warnings.push({
            code: "expired_deadline_not_passed",
            id: item.id,
            deadline: item.deadline_date,
            message: "Record is marked expired although its deadline is today or in the future; review the status.",
          });
        }
      }
    }

    if (item.verified_at) {
      const verifiedAt = new Date(item.verified_at);
      if (Number.isNaN(verifiedAt.getTime())) {
        errors.push(`${label}: verified_at is not a valid date.`);
      } else {
        const ageDays = Math.floor((referenceDate - new Date(Date.UTC(
          verifiedAt.getUTCFullYear(), verifiedAt.getUTCMonth(), verifiedAt.getUTCDate(),
        ))) / 86_400_000);
        if (ageDays > maxVerificationAgeDays) {
          warnings.push({
            code: "verification_stale",
            id: item.id,
            verified_at: item.verified_at,
            age_days: ageDays,
            message: `Last verification is ${ageDays} days old (threshold: ${maxVerificationAgeDays}).`,
          });
        }
      }
    } else {
      warnings.push({
        code: "verification_missing",
        id: item.id,
        message: "No verified_at timestamp is recorded.",
      });
    }
  }

  const countByStatus = records.reduce((counts, item) => {
    const status = item?.status ?? "missing";
    counts[status] = (counts[status] ?? 0) + 1;
    return counts;
  }, {});

  return {
    errors,
    warnings,
    summary: {
      total: records.length,
      countByStatus,
      passedFixedDeadlines: warnings.filter((item) => item.code === "active_fixed_deadline_passed").length,
      staleVerifications: warnings.filter((item) => item.code === "verification_stale").length,
      missingVerifications: warnings.filter((item) => item.code === "verification_missing").length,
    },
  };
}

async function main() {
  const file = path.join(process.cwd(), "data", "opportunities.json");
  const records = JSON.parse(await readFile(file, "utf8"));
  const report = auditOpportunityCatalog(records);

  console.log("Opportunity catalog audit (local metadata only; no live website checks)");
  console.log(JSON.stringify(report.summary, null, 2));

  if (report.warnings.length) {
    console.warn(`\nWarnings (${report.warnings.length}):`);
    for (const warning of report.warnings) {
      console.warn(`- [${warning.code}] ${warning.id}: ${warning.message}`);
    }
  }
  if (report.errors.length) {
    console.error(`\nErrors (${report.errors.length}):`);
    for (const error of report.errors) console.error(`- ${error}`);
    process.exitCode = 1;
  } else {
    console.log("\nStructural checks passed. Review warnings before publishing catalog updates.");
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  await main();
}
