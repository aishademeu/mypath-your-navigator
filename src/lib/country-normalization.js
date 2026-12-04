const COUNTRY_CODE_BY_ALIAS = {
  af: "AF", afghanistan: "AF",
  am: "AM", armenia: "AM",
  az: "AZ", azerbaijan: "AZ",
  bd: "BD", bangladesh: "BD",
  by: "BY", belarus: "BY",
  eg: "EG", egypt: "EG",
  ge: "GE", georgia: "GE",
  gh: "GH", ghana: "GH",
  id: "ID", indonesia: "ID",
  in: "IN", india: "IN",
  ke: "KE", kenya: "KE",
  kg: "KG", kyrgyzstan: "KG", "kyrgyz republic": "KG",
  kz: "KZ", kazakhstan: "KZ", "republic of kazakhstan": "KZ",
  ma: "MA", morocco: "MA",
  md: "MD", moldova: "MD", "republic of moldova": "MD",
  mz: "MZ", mozambique: "MZ",
  my: "MY", malaysia: "MY",
  ng: "NG", nigeria: "NG",
  pk: "PK", pakistan: "PK",
  ru: "RU", russia: "RU", "russian federation": "RU",
  sn: "SN", senegal: "SN",
  tj: "TJ", tajikistan: "TJ",
  tm: "TM", turkmenistan: "TM",
  tn: "TN", tunisia: "TN",
  tr: "TR", turkey: "TR", türkiye: "TR", turkiye: "TR",
  tz: "TZ", tanzania: "TZ", "united republic of tanzania": "TZ",
  ua: "UA", ukraine: "UA",
  ug: "UG", uganda: "UG",
  us: "US", "united states": "US", "united states of america": "US",
  uz: "UZ", uzbekistan: "UZ",
};

/**
 * Normalizes country names and ISO alpha-2 codes to a shared representation.
 * Unknown values remain normalized strings so exact matching still works.
 * @param {string} value
 * @returns {string}
 */
export function normalizeCountry(value) {
  const normalized = String(value)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase()
    .replace(/[.,]/g, "")
    .replace(/\s+/g, " ");

  return COUNTRY_CODE_BY_ALIAS[normalized] ?? normalized;
}

/**
 * Returns true when the user's country is included in the opportunity's
 * eligibility list. Missing eligibility or an explicit worldwide value is open.
 * @param {string | null | undefined} userCountry
 * @param {string[] | "worldwide" | null | undefined} eligibleCountries
 * @returns {boolean}
 */
export function countryMatches(userCountry, eligibleCountries) {
  if (!userCountry?.trim()) return true;
  if (!eligibleCountries) return true;
  if (typeof eligibleCountries === "string") {
    return eligibleCountries.toLowerCase() === "worldwide" ||
      normalizeCountry(eligibleCountries) === normalizeCountry(userCountry);
  }
  if (eligibleCountries.length === 0) return true;

  const target = normalizeCountry(userCountry);
  return eligibleCountries.some(
    (country) => country.toLowerCase() === "worldwide" || normalizeCountry(country) === target,
  );
}
