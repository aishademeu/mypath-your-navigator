import { countryMatches } from "./country-normalization.js";

/**
 * Evaluate eligibility without treating missing profile details as a confirmed match.
 * @param {{minAge?: number|null,maxAge?:number|null,minGrade?:number|null,maxGrade?:number|null,countries?:string|string[]|null}} opportunity
 * @param {{age?:number|null,grade?:number|null,country?:string|null}} profile
 */
export function evaluateEligibility(opportunity, profile) {
  const blockers = [];
  const missing = [];

  if (profile.age == null) {
    if (opportunity.minAge != null || opportunity.maxAge != null) {
      missing.push("Add your age to check this opportunity's age requirements");
    }
  } else if (
    (opportunity.minAge != null && profile.age < opportunity.minAge) ||
    (opportunity.maxAge != null && profile.age > opportunity.maxAge)
  ) {
    blockers.push(`Age range ${opportunity.minAge ?? "?"}–${opportunity.maxAge ?? "?"}`);
  }

  if (profile.grade == null) {
    if (opportunity.minGrade != null || opportunity.maxGrade != null) {
      missing.push("Add your grade to check this opportunity's grade requirements");
    }
  } else if (
    (opportunity.minGrade != null && profile.grade < opportunity.minGrade) ||
    (opportunity.maxGrade != null && profile.grade > opportunity.maxGrade)
  ) {
    blockers.push(`Grade range ${opportunity.minGrade ?? "?"}–${opportunity.maxGrade ?? "?"}`);
  }

  const countries = opportunity.countries;
  const hasCountryRestriction =
    countries != null &&
    !(typeof countries === "string" && countries.toLowerCase() === "worldwide") &&
    !(Array.isArray(countries) && (countries.length === 0 || countries.some((country) => country.toLowerCase() === "worldwide")));

  if (!profile.country?.trim()) {
    if (hasCountryRestriction) {
      missing.push("Add your country to check geographic eligibility");
    }
  } else if (!countryMatches(profile.country, countries)) {
    blockers.push(`Available in ${Array.isArray(countries) ? countries.join(", ") : "select regions"}`);
  }

  const status = blockers.length > 0
    ? "ineligible"
    : missing.length > 0
      ? "unknown"
      : "eligible";

  return {
    status,
    eligible: status === "eligible",
    unknown: status === "unknown",
    blockers: [...blockers, ...missing],
  };
}
