const INTEREST_ALIASES = {
  Technology: ["technology", "tech", "coding", "computer_science", "programming", "ai", "artificial_intelligence", "machine_learning", "data_science", "robotics", "engineering", "stem", "algorithms", "competitive_programming", "innovation"],
  Science: ["science", "sciences", "stem", "research", "physics", "biology", "synthetic_biology", "earth_science", "environmental_science", "medicine", "biomedical"],
  Mathematics: ["mathematics", "math", "algorithms", "logic", "statistics", "physics", "stem", "competitive_programming"],
  Engineering: ["engineering", "robotics", "stem", "computer_science", "innovation", "construction"],
  Business: ["business", "entrepreneurship", "economics", "finance", "financial_literacy", "investing", "startup"],
  Entrepreneurship: ["entrepreneurship", "business", "innovation", "startup", "product_design", "financial_literacy"],
  Arts: ["arts", "art", "creative", "film", "media", "music", "humanities"],
  Design: ["design", "product_design", "creative", "innovation", "media"],
  Music: ["music", "arts", "creative"],
  Writing: ["writing", "humanities", "media", "english_language", "language", "communication"],
  "Film & Media": ["film", "media", "arts", "creative", "communication"],
  Sports: ["sports", "athletics"],
  "Social Impact": ["social_impact", "global_issues", "civic_engagement", "community_service", "human_rights", "volunteering", "public_health", "sustainable_development"],
  Leadership: ["leadership", "teamwork", "public_speaking", "debate", "diplomacy", "civic_engagement"],
  Law: ["law", "policy", "human_rights", "global_policy", "debate", "diplomacy"],
  Psychology: ["psychology", "social_sciences", "mental_health", "humanities"],
  Healthcare: ["medicine", "health", "biomedical", "global_health", "public_health", "biology", "synthetic_biology"],
  Environment: ["environment", "environmental_science", "ecology", "conservation", "water_resources", "sustainable_development", "earth_science"],
  Education: ["education", "international_education", "online_learning", "guidance", "academic_preparation"],
  History: ["history", "humanities", "culture", "cultural_immersion"],
  Philosophy: ["philosophy", "humanities", "ethics", "social_sciences"],
  Languages: ["languages", "language", "english_language", "communication", "cultural_immersion"],
};

const CATEGORY_ALIASES = {
  scholarship: "scholarships",
  scholarships: "scholarships",
  internship: "internships",
  internships: "internships",
  research: "research",
  fellowship: "research",
  competition: "competitions",
  competitions: "competitions",
  hackathon: "competitions",
  hackathons: "competitions",
  summer_school: "summer_programs",
  summer_program: "summer_programs",
  "summer programs": "summer_programs",
  volunteering: "volunteering",
  leadership: "leadership_programs",
  exchange: "leadership_programs",
  "leadership programs": "leadership_programs",
  entrepreneurship: "projects",
  course: "projects",
  courses: "projects",
  project: "projects",
  projects: "projects",
};

function normalizeToken(value) {
  return String(value).normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .trim().toLowerCase().replace(/[\s&/-]+/g, "_").replace(/[^a-z0-9_]/g, "");
}

/**
 * Returns the profile interests represented by at least one opportunity field/tag.
 * Matching is based on the catalogue's direction vocabulary rather than literal
 * equality between display labels and machine-readable tags.
 * @param {string[]} fields
 * @param {string[]} tags
 * @param {string[]} interests
 * @returns {string[]}
 */
export function matchOpportunityInterests(fields = [], tags = [], interests = []) {
  const catalogueTerms = new Set([...fields, ...tags].map(normalizeToken));
  return interests.filter((interest) => {
    const aliases = INTEREST_ALIASES[interest] ?? [interest];
    return aliases.some((alias) => catalogueTerms.has(normalizeToken(alias)));
  });
}

/**
 * Maps the catalogue's raw categories and the student's preference labels
 * onto canonical opportunity categories before comparing them.
 * @param {string} category
 * @param {string[]} preferredTypes
 * @returns {boolean}
 */
export function matchesOpportunityType(category, preferredTypes = []) {
  const normalizedCategory = normalizeToken(category);
  const canonicalCategory = CATEGORY_ALIASES[normalizedCategory] ?? normalizedCategory;
  return preferredTypes.some((type) => {
    const normalizedType = normalizeToken(type);
    return (CATEGORY_ALIASES[normalizedType] ?? normalizedType) === canonicalCategory;
  });
}
