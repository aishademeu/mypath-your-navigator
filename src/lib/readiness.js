const clamp = (value) => Math.max(0, Math.min(100, Math.round(value)));

export function calculateReadiness(input) {
  const profile = input.profile ?? {};
  const onboarding = input.onboarding ?? {};
  const portfolio = input.portfolio ?? [];
  const applications = input.applications ?? [];
  const tasks = input.tasks ?? [];

  const profileFields = [
    Boolean(profile.name),
    Boolean(profile.age),
    Boolean(profile.grade),
    Boolean(profile.country),
    Boolean(profile.school),
    Boolean(profile.mini_bio || profile.about),
  ];
  const onboardingFields = [
    Boolean(onboarding.completed_at),
    (onboarding.interests ?? []).length > 0,
    (onboarding.goals ?? []).length > 0,
  ];
  const profileScore = clamp(
    (profileFields.filter(Boolean).length / profileFields.length) * 70 +
    (onboardingFields.filter(Boolean).length / onboardingFields.length) * 30,
  );

  const savedCount = applications.length;
  const explorationScore = clamp(
    Math.min(55, savedCount * 18) +
    Math.min(25, (onboarding.interests ?? []).length * 5) +
    (savedCount > 0 ? 20 : 0),
  );

  const portfolioSections = new Set(portfolio.map((item) => item.section));
  const portfolioScore = clamp(
    Math.min(65, portfolio.length * 11) +
    Math.min(35, portfolioSections.size * 9),
  );

  const completedTasks = tasks.filter((task) => task.completed).length;
  const activeTasks = tasks.filter((task) => !task.completed).length;
  const taskEngagement = tasks.length
    ? Math.min(80, tasks.length * 10) + (completedTasks / tasks.length) * 20
    : 0;
  const executionScore = clamp(
    taskEngagement +
    Math.min(20, applications.filter((app) => ["planning", "in_progress", "submitted"].includes(app.status)).length * 10),
  );

  const dimensions = [
    { key: "profile", score: profileScore },
    { key: "exploration", score: explorationScore },
    { key: "portfolio", score: portfolioScore },
    { key: "execution", score: executionScore },
  ];
  const score = clamp(dimensions.reduce((sum, item) => sum + item.score, 0) / dimensions.length);
  const nextFocus = [...dimensions].sort((a, b) => a.score - b.score)[0].key;

  return { score, dimensions, nextFocus };
}
