const clamp = (n, min = 0, max = 100) => Math.max(min, Math.min(max, Math.round(n)));
const clean = (value) => typeof value === "string" ? value.trim() : "";
const asArray = (value) => Array.isArray(value) ? value : [];
const normalize = (value) => clean(value).toLowerCase().replace(/[^a-z0-9а-яәіңғүұқөһ]/gi, "");
const countryAliases = { kazakhstan: "kz", қазақстан: "kz", kazakh: "kz", unitedstates: "us", usa: "us", unitedkingdom: "gb", uk: "gb" };
const normalizeCountry = (value) => countryAliases[normalize(value)] || normalize(value);

export function buildStrategyPlan(input = {}) {
  const profile = input.profile ?? {};
  const onboarding = input.onboarding ?? {};
  const hypotheses = asArray(input.hypotheses);
  const portfolio = asArray(input.portfolio);
  const saved = asArray(input.savedOpportunities);
  const lead = hypotheses[0];
  const interests = asArray(onboarding.interests).filter(Boolean).slice(0, 4);
  const goals = asArray(onboarding.goals).filter(Boolean).slice(0, 3);
  const focus = clean(lead?.direction_name) || interests[0] || goals[0] || "Explore and build a focused student profile";
  const hasProjects = portfolio.some((item) => /project|research/i.test(item.section || item.type || ""));
  const hasEvidence = asArray(input.evidence).length > 0;
  const hasOpportunity = saved.length > 0;
  const studentName = clean(profile.name) || "Student";

  const firstMonth = [
    { week: 1, title: "Choose one measurable priority", tasks: [
      "Write one outcome you want to achieve in the next 30 days",
      "Choose one opportunity or project that supports that outcome",
      "Set aside two realistic work sessions in your weekly schedule"
    ], outcome: "A clear priority and a realistic weekly rhythm" },
    { week: 2, title: "Create proof of work", tasks: [
      hasProjects ? "Improve one existing project with a visible result" : "Start a small project or research question connected to your interests",
      "Record your exact contribution and decisions",
      "Save a dated artifact, link, or evidence item"
    ], outcome: "One concrete artifact that shows what you did" },
    { week: 3, title: "Strengthen the application story", tasks: [
      hasOpportunity ? "Read the saved opportunity requirements and mark unknowns" : "Find and save one opportunity with a verified official source",
      "Update one portfolio entry with role, action, and result",
      "Ask a teacher or mentor for feedback on one specific question"
    ], outcome: "A stronger portfolio entry and one informed next step" },
    { week: 4, title: "Review and decide", tasks: [
      "Review what you completed and what blocked progress",
      "Keep, change, or stop the current priority with a reason",
      "Choose the next 30-day outcome"
    ], outcome: "A documented review and a refreshed plan" }
  ];

  const next90 = [
    { phase: "Days 1–30", objective: "Build direction and a first piece of evidence", milestones: firstMonth.map((w) => w.outcome) },
    { phase: "Days 31–60", objective: "Improve quality and get external feedback", milestones: [
      "Complete a second iteration using feedback",
      "Document measurable outcomes without exaggeration",
      "Check eligibility and prepare one suitable application"
    ] },
    { phase: "Days 61–90", objective: "Show sustained contribution and reflect", milestones: [
      "Publish or present the finished work where appropriate",
      "Collect trustworthy evidence and update the portfolio",
      "Review the direction hypothesis and set the next quarter's goal"
    ] }
  ];

  return {
    title: "90-day growth strategy",
    focus,
    context: { studentName, interests, goals, hypothesis: lead?.direction_name ?? null, portfolioItems: portfolio.length },
    plan_30_days: firstMonth,
    plan_90_days: next90,
    weekly_goals: firstMonth.map((w) => ({ week: w.week, goal: w.title, tasks: w.tasks.slice(0, 2), status: "not_started" })),
    risks: [
      "Do not collect activities just to make the profile look busy; prioritize depth and evidence.",
      "Treat eligibility fields marked unknown as questions to verify with the official organizer.",
      "Keep workload realistic alongside school, rest, and existing commitments."
    ],
    source: "structured_personalized_template",
    generated_at: input.now || new Date().toISOString()
  };
}

export function evaluateOpportunityEligibility(input = {}) {
  const profile = input.profile ?? {};
  const opportunity = input.opportunity ?? {};
  const age = Number(profile.age);
  const grade = Number.parseInt(String(profile.grade ?? "").match(/\d+/)?.[0] ?? "", 10);
  const country = normalizeCountry(profile.country_code || profile.country);
  const allowed = asArray(opportunity.eligibility_countries).map(normalizeCountry);
  const excluded = asArray(opportunity.excluded_countries).map(normalizeCountry);
  const criteria = [];
  const add = (key, label, status, detail) => criteria.push({ key, label, status, detail });

  if (Number.isFinite(age) && opportunity.min_age != null && age < Number(opportunity.min_age)) {
    add("age", "Age requirement", "not_met", `Minimum age is ${opportunity.min_age}; profile age is ${age}.`);
  } else if (Number.isFinite(age) && opportunity.max_age != null && age > Number(opportunity.max_age)) {
    add("age", "Age requirement", "not_met", `Maximum age is ${opportunity.max_age}; profile age is ${age}.`);
  } else if (Number.isFinite(age) && (opportunity.min_age != null || opportunity.max_age != null)) {
    add("age", "Age requirement", "met", "Profile age is within the published range.");
  } else if (opportunity.min_age != null || opportunity.max_age != null) {
    add("age", "Age requirement", "unknown", "Add or confirm your age to check this requirement.");
  }

  if (Number.isFinite(grade) && opportunity.min_grade != null && grade < Number(opportunity.min_grade)) {
    add("grade", "Grade requirement", "not_met", `Minimum grade is ${opportunity.min_grade}; profile grade is ${grade}.`);
  } else if (Number.isFinite(grade) && opportunity.max_grade != null && grade > Number(opportunity.max_grade)) {
    add("grade", "Grade requirement", "not_met", `Maximum grade is ${opportunity.max_grade}; profile grade is ${grade}.`);
  } else if (Number.isFinite(grade) && (opportunity.min_grade != null || opportunity.max_grade != null)) {
    add("grade", "Grade requirement", "met", "Profile grade is within the published range.");
  } else if (opportunity.min_grade != null || opportunity.max_grade != null) {
    add("grade", "Grade requirement", "unknown", "Confirm your current grade against the organizer's rules.");
  }

  if (allowed.length || excluded.length) {
    if (!country) add("country", "Country eligibility", "unknown", "Add your country or citizenship details and confirm the organizer's rule.");
    else if (excluded.includes(country)) add("country", "Country eligibility", "not_met", "The profile country appears in the excluded-country list.");
    else if (allowed.length && !allowed.includes(country)) add("country", "Country eligibility", "not_met", "The profile country is not in the published eligible-country list.");
    else add("country", "Country eligibility", "met", "The profile country matches the published country list.");
  } else if (opportunity.citizenship_rule) {
    add("country", "Citizenship rule", "unknown", "The citizenship rule needs manual confirmation with the official organizer.");
  }

  const deadline = opportunity.deadline_date || opportunity.deadline;
  if (deadline) {
    const parsed = Date.parse(deadline);
    if (Number.isFinite(parsed) && parsed < Date.now()) add("deadline", "Deadline", "not_met", "The listed deadline has passed; verify whether a new cycle is open.");
    else add("deadline", "Deadline", "met", "The listed deadline has not passed.");
  } else add("deadline", "Deadline", "unknown", "No reliable deadline is recorded.");

  if (asArray(opportunity.requirements).length || opportunity.requirements_checklist) {
    add("requirements", "Application requirements", "unknown", "Review each requirement with the organizer; a profile match cannot verify documents or selection criteria.");
  }

  const notMet = criteria.filter((item) => item.status === "not_met").length;
  const unknown = criteria.filter((item) => item.status === "unknown").length;
  const met = criteria.filter((item) => item.status === "met").length;
  const status = notMet > 0 ? "not_eligible" : unknown > 0 ? "needs_review" : "potential_match";
  return {
    status,
    confidence: criteria.length ? clamp((met / criteria.length) * 100) : 0,
    criteria,
    eligibility_gaps: criteria.filter((item) => item.status !== "met"),
    explanation: status === "not_eligible"
      ? "At least one recorded requirement appears not to match. Confirm the rule with the official organizer before deciding."
      : status === "needs_review"
        ? "Some requirements cannot be verified from the available profile data. This is not a rejection; confirm the missing details."
        : "The recorded fields match the checks available in MyPath. This is not a guarantee of acceptance or a complete eligibility decision.",
    disclaimer: "This is a preliminary checklist, not an admissions decision or a substitute for the official eligibility rules."
  };
}

export function auditPortfolio(input = {}) {
  const items = asArray(input.items);
  const evidence = asArray(input.evidence);
  const target = input.targetOpportunity ?? null;
  const sections = ["projects", "research", "leadership", "achievements", "volunteering", "awards", "certificates"];
  const coverage = Object.fromEntries(sections.map((section) => [section, items.filter((item) => (item.section || "").toLowerCase() === section).length]));
  const strengths = [];
  const gaps = [];
  const evidenceItemIds = new Set(evidence.map((item) => item.item_id).filter(Boolean));
  const documented = items.filter((item) => evidenceItemIds.has(item.id)).length;
  const detailed = items.filter((item) => clean(item.description).length >= 100).length;
  const roleSpecific = items.filter((item) => clean(item.role).length > 0).length;
  const outcomeSpecific = items.filter((item) => clean(item.result_metric).length > 0 || /\b\d+\b/.test(clean(item.description))).length;

  if (items.length >= 3) strengths.push({ key: "breadth", detail: "There are multiple portfolio entries to review." });
  else gaps.push({ key: "breadth", priority: "medium", detail: "Add a few substantial entries across projects, research, leadership, or achievements; avoid adding filler." });
  if (documented > 0) strengths.push({ key: "evidence", detail: `${documented} portfolio entries have linked evidence files.` });
  else gaps.push({ key: "evidence", priority: "high", detail: "Attach trustworthy evidence to important claims where possible." });
  if (detailed > 0) strengths.push({ key: "detail", detail: `${detailed} entries explain the work in enough detail to review.` });
  if (detailed < items.length) gaps.push({ key: "detail", priority: "high", detail: "Clarify your personal action, method, and outcome in entries with short descriptions." });
  if (roleSpecific > 0) strengths.push({ key: "role", detail: "Some entries describe the student's personal role." });
  else gaps.push({ key: "role", priority: "high", detail: "State exactly what you personally did; distinguish your work from the team's work." });
  if (outcomeSpecific > 0) strengths.push({ key: "outcomes", detail: "Some entries contain concrete outcomes or metrics." });
  else gaps.push({ key: "outcomes", priority: "medium", detail: "Add factual outcomes, dates, scale, or deliverables where they exist. Never invent numbers." });

  if (target) {
    const reqs = asArray(target.requirements).map(clean).filter(Boolean);
    const corpus = normalize(items.map((item) => `${item.title} ${item.description} ${item.section}`).join(" "));
    const matched = reqs.filter((req) => {
      const words = normalize(req).match(/[a-zа-яәіңғүұқөһ]{4,}/gi) || [];
      return words.some((word) => corpus.includes(word));
    });
    if (reqs.length && matched.length < reqs.length) {
      gaps.push({ key: "target_alignment", priority: "medium", detail: `${reqs.length - matched.length} listed opportunity requirements do not yet have an obvious portfolio match. Review manually; keyword matching can miss relevant evidence.` });
    }
  }

  const possible = (items.length ? 15 : 0) + (items.length >= 3 ? 10 : 0) +
    (documented ? 20 : 0) + (detailed ? 20 : 0) + (roleSpecific ? 14 : 0) + (outcomeSpecific ? 14 : 0);
  return {
    score: clamp(possible),
    item_count: items.length,
    evidence_count: evidence.length,
    documented_item_count: documented,
    section_coverage: coverage,
    strengths,
    gaps,
    next_steps: gaps.sort((a, b) => {
      const priority = { high: 0, medium: 1, low: 2 };
      return priority[a.priority] - priority[b.priority];
    }).slice(0, 5),
    target_opportunity: target ? { id: target.id, title: target.title } : null,
    disclaimer: "This audit reviews portfolio completeness and clarity, not the student's talent, worth, or likelihood of admission."
  };
}
