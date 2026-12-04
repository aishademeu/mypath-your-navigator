export function normalizeCountry(value: string): string;
export function countryMatches(
  userCountry: string | null | undefined,
  eligibleCountries: string[] | "worldwide" | null | undefined,
): boolean;
