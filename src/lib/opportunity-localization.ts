import catalog from "../../data/opportunities.json";
import type { Opportunity, Category } from "@/lib/opportunities";

export type OpportunityLanguage = "en" | "ru" | "kk";

type LocalizedValue = Partial<Record<OpportunityLanguage, string>>;
type LocalizedList = Partial<Record<OpportunityLanguage, string[]>>;

type CatalogRecord = {
  id: string;
  organization?: string;
  title?: LocalizedValue;
  description?: LocalizedValue;
  requirements_checklist?: LocalizedList;
  category?: string;
};

const CATEGORY_MAP: Record<string, Category> = {
  scholarship: "Scholarships",
  internship: "Internships",
  research: "Research",
  fellowship: "Research",
  competition: "Competitions",
  hackathon: "Competitions",
  leadership: "Leadership Programs",
  exchange: "Leadership Programs",
  entrepreneurship: "Projects",
  course: "Projects",
  summer_school: "Summer Programs",
  summer_program: "Summer Programs",
  summer_programs: "Summer Programs",
  volunteering: "Volunteering",
  project: "Projects",
  projects: "Projects",
  course: "Projects",
  courses: "Projects",
};

const catalogRecords = catalog as CatalogRecord[];
const byId = new Map(catalogRecords.map((record) => [record.id, record]));
const byEnglishTitle = new Map(
  catalogRecords.map((record) => [record.title?.en?.trim().toLowerCase() ?? "", record]),
);

function localizedText(
  value: LocalizedValue | undefined,
  language: OpportunityLanguage,
  fallback: string,
): string {
  return value?.[language]?.trim() || value?.en?.trim() || fallback;
}

function localizedList(
  value: LocalizedList | undefined,
  language: OpportunityLanguage,
  fallback: string[],
): string[] {
  const translated = value?.[language];
  if (translated?.length) return translated;
  const english = value?.en;
  return english?.length ? english : fallback;
}

/** Applies curated RU/KK/EN copy without changing stable IDs or eligibility data. */
export function localizeOpportunity(
  opportunity: Opportunity,
  language: OpportunityLanguage,
): Opportunity {
  const record =
    byId.get(opportunity.localizationId ?? "") ??
    byId.get(opportunity.id) ??
    byEnglishTitle.get(opportunity.title.trim().toLowerCase());
  const normalizedCategory = opportunity.category
    .trim()
    .toLowerCase()
    .replace(/[ -]+/g, "_");
  const category = CATEGORY_MAP[normalizedCategory] ?? opportunity.category;
  if (!record) return { ...opportunity, category };

  return {
    ...opportunity,
    title: localizedText(record.title, language, opportunity.title),
    description: localizedText(record.description, language, opportunity.description),
    requirements: localizedList(
      record.requirements_checklist,
      language,
      opportunity.requirements,
    ),
    category: (CATEGORY_MAP[record.category ?? ""] ?? category) as Category,
  };
}

export function localizeOpportunities(
  opportunities: Opportunity[],
  language: OpportunityLanguage,
): Opportunity[] {
  return opportunities.map((opportunity) => localizeOpportunity(opportunity, language));
}
