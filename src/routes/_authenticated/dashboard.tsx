import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import {
  useSession,
  useProfile,
  useOnboarding,
  usePortfolio,
  useApplications,
  useApplicationTasks,
} from "@/lib/supabase-hooks";
import { openOpportunities, type Category } from "@/lib/opportunities";
import { rankOpportunities } from "@/lib/matching";
import { calculateReadiness } from "@/lib/readiness";
import { formatDate } from "@/lib/format";
import { useOpportunities } from "@/lib/supabase-hooks";
import { useI18n } from "@/lib/i18n";
import { OpportunityCover } from "@/components/OpportunityCover";

export const Route = createFileRoute("/_authenticated/dashboard")({
  component: Dashboard,
  head: () => ({
    meta: [
      { title: "MyPath — Home" },
      {
        name: "description",
        content:
          "Your MyPath dashboard: upcoming deadlines, applications in progress, and recommended opportunities.",
      },
    ],
  }),
});

const STATUS_COLORS: Record<string, string> = {
  saved: "bg-navy/8 text-navy",
  planning: "bg-gold/40 text-navy",
  in_progress: "bg-lavender/40 text-navy",
  submitted: "bg-sage text-navy",
  accepted: "bg-growth/25 text-navy",
  rejected: "bg-destructive/10 text-destructive",
  archived: "bg-navy/5 text-navy/50",
};

function Dashboard() {
  const { lang, dict } = useI18n();
  const { user } = useSession();
  const profileQuery = useProfile(user);
  const onboardingQuery = useOnboarding(user);
  const portfolioQuery = usePortfolio(user);
  const applicationsQuery = useApplications(user);
  const tasksQuery = useApplicationTasks(user?.id);
  const opportunitiesQuery = useOpportunities(lang);

  const { data: profile } = profileQuery;
  const { data: onboarding } = onboardingQuery;
  const { data: portfolio } = portfolioQuery;
  const { data: applications } = applicationsQuery;
  const { data: allTasks } = tasksQuery;
  const { data: rawOpps } = opportunitiesQuery;

  const dashboardQueries = [
    profileQuery,
    onboardingQuery,
    portfolioQuery,
    applicationsQuery,
    tasksQuery,
    opportunitiesQuery,
  ];
  const hasDashboardError = dashboardQueries.some((query) => query.isError);
  const isDashboardLoading = dashboardQueries.some((query) => query.isPending);

  const firstName = (profile?.name ?? user?.email?.split("@")[0] ?? "there").split(" ")[0];
  const done = !!onboarding?.completed_at;

  const ctx = useMemo(
    () => ({
      age: profile?.age ?? null,
      grade: profile?.grade ? parseInt(profile.grade, 10) : null,
      country: profile?.country ?? null,
      interests: onboarding?.interests ?? [],
      problems: onboarding?.problems ?? [],
      goals: onboarding?.goals ?? [],
    }),
    [profile, onboarding],
  );

  const recs = useMemo(
    () => rankOpportunities(openOpportunities(rawOpps), ctx).slice(0, 6),
    [ctx, rawOpps],
  );

  // Compute next steps from real data
  const savedNotApplied = (applications ?? []).filter((a) => a.status === "saved").length;
  const inProgressApps = (applications ?? []).filter((a) =>
    ["planning", "in_progress"].includes(a.status),
  );
  const portfolioItemCount = (portfolio ?? []).length;
  const portfolioSections = new Set((portfolio ?? []).map((p) => p.section));
  const missingPortfolioSections = ["achievements", "projects", "leadership"].filter(
    (s) => !portfolioSections.has(s),
  );
  const overdueTasks = (allTasks ?? []).filter((t) => {
    if (t.completed || !t.due_date) return false;
    return new Date(t.due_date) < new Date();
  });

  const nextSteps: string[] = [];
  if (!done) nextSteps.push(dict.dashboard.completeProfile);
  if (savedNotApplied > 0) nextSteps.push(dict.dashboard.savedNotApplied.replace("{n}", String(savedNotApplied)));
  if (overdueTasks.length > 0) nextSteps.push(dict.dashboard.tasksOverdue.replace("{n}", String(overdueTasks.length)));
  if (missingPortfolioSections.length > 0 && portfolioItemCount < 5) {
    const section = missingPortfolioSections[0] as keyof typeof dict.dashboard.portfolioSections;
    const sectionLabel = dict.dashboard.portfolioSections[section] ?? missingPortfolioSections[0];
    nextSteps.push(dict.dashboard.addSectionToPortfolio.replace("{section}", sectionLabel));
  }
  if (nextSteps.length === 0) nextSteps.push(dict.dashboard.noNextSteps);

  // {dict.dashboard.upcomingDeadlines} from saved opportunities
  const savedOppIds = new Set((applications ?? []).map((a) => a.opportunity_id));
  const upcomingDeadlines = (openOpportunities(rawOpps) ?? [])
    .filter((o) => savedOppIds.has(o.id) && Boolean(o.deadline))
    .sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime())
    .slice(0, 5);

  const portfolioSectionCounts = {
    projects: (portfolio ?? []).filter((p) => p.section === "projects").length,
    achievements: (portfolio ?? []).filter((p) => p.section === "achievements").length,
    leadership: (portfolio ?? []).filter((p) => p.section === "leadership").length,
    skills: (portfolio ?? []).filter((p) => p.section === "skills").length,
  };
  const maxPortfolioItems = 12; // rough "complete" threshold
  const portfolioProgress = Math.min(
    100,
    Math.round((portfolioItemCount / maxPortfolioItems) * 100),
  );

  // A transparent activity snapshot, not an admissions prediction or judgment.
  const readiness = calculateReadiness({
    profile,
    onboarding,
    portfolio: portfolio ?? [],
    applications: applications ?? [],
    tasks: allTasks ?? [],
  });
  const readinessCopy = lang === "ru"
    ? {
        title: "Твой прогресс в MyPath",
        subtitle: "Это снимок того, как ты используешь платформу, а не оценка шансов на поступление.",
        score: "Индекс прогресса",
        focus: "Следующий полезный шаг",
        labels: { profile: "Профиль и цели", exploration: "Исследование возможностей", portfolio: "Портфолио", execution: "Действия и задачи" },
        actions: { profile: "Заполни профиль", exploration: "Изучи подходящие возможности", portfolio: "Добавь работу в портфолио", execution: "Продвинь одну задачу" },
        note: "Показатель основан только на данных, которые ты добавил(а) в MyPath. Он не измеряет талант и не предсказывает решения университетов.",
      }
    : lang === "kk"
      ? {
          title: "MyPath-тағы прогресің",
          subtitle: "Бұл платформаны қалай пайдаланып жүргеніңді көрсетеді, оқуға түсу мүмкіндігін бағаламайды.",
          score: "Прогресс индексі",
          focus: "Келесі пайдалы қадам",
          labels: { profile: "Профиль және мақсаттар", exploration: "Мүмкіндіктерді зерттеу", portfolio: "Портфолио", execution: "Әрекеттер мен тапсырмалар" },
          actions: { profile: "Профильді толтыр", exploration: "Саған сай мүмкіндіктерді зертте", portfolio: "Портфолиоға жұмыс қос", execution: "Бір тапсырманы аяқта" },
          note: "Көрсеткіш MyPath-қа енгізген деректеріңе ғана негізделеді. Ол қабілетті өлшемейді және университет шешімін болжамайды.",
        }
      : {
          title: "Your MyPath progress",
          subtitle: "A snapshot of how you use the platform — not an admissions rating or prediction.",
          score: "Progress index",
          focus: "Your next useful step",
          labels: { profile: "Profile & goals", exploration: "Opportunity exploration", portfolio: "Portfolio", execution: "Actions & tasks" },
          actions: { profile: "Complete your profile", exploration: "Explore relevant opportunities", portfolio: "Add work to your portfolio", execution: "Move one task forward" },
          note: "This score uses only information you add to MyPath. It does not measure talent or predict university decisions.",
        };
  const readinessHref = {
    profile: "/profile",
    exploration: "/opportunities",
    portfolio: "/portfolio",
    execution: "/my-plan",
  }[readiness.nextFocus];

  return (
    <div className="min-h-screen pb-24 md:pb-0">
      <Navbar />
      <main className="mx-auto max-w-7xl px-5 py-8 md:px-6 md:py-10">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl md:text-5xl">{(new Date().getHours() < 12 ? dict.dashboard.welcome : new Date().getHours() < 17 ? dict.dashboard.welcomeAfternoon : dict.dashboard.welcomeEvening).replace("{name}", firstName)}</h1>
            <p className="mt-1.5 text-sm text-navy/60 md:text-base">
              {dict.dashboard.todaySub}
            </p>
          </div>
          {!done && (
            <Link
              to="/onboarding"
              className="rounded-xl border border-navy/15 px-4 py-2 text-sm font-medium hover:bg-navy/5 transition"
            >
              {dict.dashboard.completeProfile} →
            </Link>
          )}
        </div>

        {hasDashboardError && (
          <div role="alert" className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm text-destructive">
            <span>
              {lang === "ru"
                ? "Не все данные панели загрузились. Часть показателей может быть неполной."
                : lang === "kk"
                  ? "Панельдің барлық деректері жүктелмеді. Кейбір көрсеткіштер толық болмауы мүмкін."
                  : "Some dashboard data could not be loaded. A few figures may be incomplete."}
            </span>
            <button
              type="button"
              onClick={() => void Promise.all(dashboardQueries.map((query) => query.refetch()))}
              className="rounded-lg border border-current/25 px-3 py-1.5 text-xs font-semibold hover:bg-white/60"
            >
              {lang === "ru" ? "Повторить" : lang === "kk" ? "Қайталау" : "Try again"}
            </button>
          </div>
        )}
        {isDashboardLoading && !hasDashboardError && (
          <p role="status" className="mt-4 text-xs text-navy/45">
            {lang === "ru" ? "Загружаем данные панели…" : lang === "kk" ? "Панель деректері жүктелуде…" : "Loading your dashboard data…"}
          </p>
        )}

        {/* TOP GRID: Next Steps + Upcoming Deadlines */}
        <div className="mt-8 grid gap-5 lg:grid-cols-3">
          {/* Next Steps */}
          <div className="rounded-2xl border border-navy/10 bg-white p-5 shadow-sm">
            <h2 className="font-semibold text-sm uppercase tracking-wider text-navy/50">
              {dict.dashboard.nextSteps}
            </h2>
            <ul className="mt-4 space-y-2.5">
              {nextSteps.map((step, i) => (
                <li key={i} className="flex items-start gap-3 text-sm text-navy">
                  <span className="mt-0.5 h-4 w-4 flex-none rounded border border-navy/20 bg-white" />
                  {step}
                </li>
              ))}
            </ul>
            <div className="mt-5 flex gap-2 flex-wrap border-t border-navy/5 pt-4">
              <Link
                to="/opportunities"
                className="rounded-xl bg-navy px-4 py-2 text-xs font-semibold text-ivory hover:opacity-90"
              >
                {dict.dashboard.browseOpportunities}
              </Link>
              <Link
                to="/my-plan"
                className="rounded-xl border border-navy/15 px-4 py-2 text-xs font-medium hover:bg-navy/5"
              >
                {dict.dashboard.goToMyPlan}
              </Link>
            </div>
          </div>

          {/* Upcoming Deadlines */}
          <div className="rounded-2xl border border-navy/10 bg-white p-5 shadow-sm lg:col-span-2">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-sm uppercase tracking-wider text-navy/50">
                {dict.dashboard.upcomingDeadlines}
              </h2>
              <Link
                to="/my-plan"
                className="text-xs font-medium underline text-navy/60 hover:text-navy"
              >
                {dict.dashboard.viewAll}
              </Link>
            </div>
            {upcomingDeadlines.length === 0 ? (
              <div className="mt-6 text-center py-6">
                <p className="text-sm text-navy/50">{dict.dashboard.noDeadlines}</p>
                <p className="mt-1 text-xs text-navy/40">
                  
                </p>
                <Link
                  to="/opportunities"
                  className="mt-4 inline-block rounded-xl border border-navy/15 px-4 py-2 text-xs font-medium hover:bg-navy/5"
                >
                  {dict.dashboard.browseOpportunities}
                </Link>
              </div>
            ) : (
              <div className="mt-4 space-y-2">
                {upcomingDeadlines.map((o) => {
                  const daysLeft = Math.ceil(
                    (new Date(o.deadline).getTime() - Date.now()) / 86400000,
                  );
                  const urgent = daysLeft <= 7;
                  const app = (applications ?? []).find((a) => a.opportunity_id === o.id);
                  return (
                    <div
                      key={o.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-navy/8 bg-ivory/50 px-4 py-3"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold text-navy">{o.title}</div>
                        <div className="text-xs text-navy/50">{o.org}</div>
                      </div>
                      <div className="flex flex-none items-center gap-2">
                        {app && (
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${STATUS_COLORS[app.status] ?? "bg-navy/5 text-navy"}`}
                          >
                            {dict.myPlan.statuses[app.status as keyof typeof dict.myPlan.statuses] ?? app.status}
                          </span>
                        )}
                        <span
                          className={`text-xs font-semibold ${urgent ? "text-destructive" : "text-navy/60"}`}
                        >
                          {daysLeft <= 0 ? dict.dashboard.today : daysLeft === 1 ? dict.dashboard.oneDay : dict.dashboard.days.replace("{n}", String(daysLeft))}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <section className="mt-8 rounded-3xl border border-navy/10 bg-white p-5 shadow-sm md:p-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-widest text-navy/45">{readinessCopy.score}</p>
              <h2 className="mt-1 font-display text-2xl text-navy md:text-3xl">{readinessCopy.title}</h2>
              <p className="mt-1 text-sm text-navy/60">{readinessCopy.subtitle}</p>
            </div>
            <div className="flex h-20 w-20 flex-none flex-col items-center justify-center rounded-2xl bg-ivory">
              <span className="font-display text-3xl text-navy tabular-nums">{readiness.score}</span>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-navy/45">/ 100</span>
            </div>
          </div>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {readiness.dimensions.map((item) => (
              <div key={item.key}>
                <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
                  <span className="font-medium text-navy">{readinessCopy.labels[item.key]}</span>
                  <span className="tabular-nums text-navy/55">{item.score}%</span>
                </div>
                <div
                  className="h-2 overflow-hidden rounded-full bg-navy/8"
                  role="progressbar"
                  aria-label={readinessCopy.labels[item.key]}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={item.score}
                >
                  <div className="h-full rounded-full bg-clay-deep transition-all" style={{ width: `${item.score}%` }} />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-navy/8 pt-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-navy/45">{readinessCopy.focus}</p>
              <p className="mt-1 text-sm font-medium text-navy">{readinessCopy.actions[readiness.nextFocus]}</p>
            </div>
            <Link to={readinessHref as any} className="rounded-xl bg-navy px-4 py-2.5 text-sm font-semibold text-ivory hover:opacity-90">
              {dict.common.continue} →
            </Link>
          </div>
          <p className="mt-4 text-xs leading-relaxed text-navy/45">{readinessCopy.note}</p>
        </section>

        {/* Applications In Progress */}
        {inProgressApps.length > 0 && (
          <section className="mt-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-xl md:text-2xl">{dict.dashboard.inProgress}</h2>
              <Link
                to="/my-plan"
                className="text-sm font-medium underline text-navy/60 hover:text-navy"
              >
                {dict.dashboard.goToMyPlan}
              </Link>
            </div>
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {inProgressApps.slice(0, 3).map((app) => {
                const opp = (openOpportunities(rawOpps) ?? []).find(
                  (o) => o.id === app.opportunity_id,
                );
                const appTasks = (allTasks ?? []).filter(
                  (t) => t.opportunity_id === app.opportunity_id,
                );
                const doneTasks = appTasks.filter((t) => t.completed).length;
                if (!opp) return null;
                return (
                  <Link
                    key={app.id}
                    to="/my-plan"
                    className="block rounded-2xl border border-navy/10 bg-white p-4 transition hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold text-navy">{opp.title}</div>
                        <div className="text-xs text-navy/50 mt-0.5">{opp.org}</div>
                      </div>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold flex-none ${STATUS_COLORS[app.status] ?? ""}`}
                      >
                        {dict.myPlan.statuses[app.status as keyof typeof dict.myPlan.statuses] ?? app.status}
                      </span>
                    </div>
                    {appTasks.length > 0 && (
                      <div className="mt-3 text-xs text-navy/60">
                        {dict.dashboard.tasksDone.replace("{done}", String(doneTasks)).replace("{total}", String(appTasks.length))}
                        <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-navy/10">
                          <div
                            className="h-full rounded-full bg-growth transition-all"
                            style={{ width: `${Math.round((doneTasks / appTasks.length) * 100)}%` }}
                          />
                        </div>
                      </div>
                    )}
                    <div className="mt-2 text-xs text-navy/50">
                      {dict.dashboard.deadline}: {opp.deadline ? formatDate(opp.deadline, lang) : dict.opportunities.noDeadline}
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* Recommended Opportunities */}
        <section className="mt-10 md:mt-12">
          <div className="flex items-end justify-between mb-5">
            <div>
              <h2 className="font-display text-xl md:text-2xl">{dict.dashboard.recommended}</h2>
              <p className="mt-1 text-xs text-navy/60">
                {dict.dashboard.recommendationSub}
              </p>
            </div>
            <Link
              to="/opportunities"
              className="text-sm font-medium underline text-navy/60 hover:text-navy"
            >
              {dict.dashboard.browseAll}
            </Link>
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {recs.slice(0, 6).map(({ opp: o, eligible, reasons }) => (
              <div
                key={o.id}
                className="flex flex-col justify-between overflow-hidden rounded-2xl border border-navy/10 bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-lg"
              >
                <div className="-mx-5 -mt-5 mb-4 overflow-hidden rounded-t-2xl">
                  <OpportunityCover category={o.category} label={dict.categories[o.category as Category] ?? o.category} compact />
                </div>
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-navy/5 px-3 py-1 text-[11px] font-medium text-navy/70">
                      {dict.categories[o.category as Category] ?? o.category}
                    </span>
                    {!eligible && (
                      <span className="text-[10px] font-medium text-destructive/80">
                        {dict.dashboard.checkEligibility}
                      </span>
                    )}
                  </div>
                  <div className="mt-3 font-semibold text-navy leading-snug">{o.title}</div>
                  <div className="text-xs text-navy/50 mt-0.5">{o.org}</div>
                  <p className="mt-2.5 text-xs text-navy/70 leading-relaxed line-clamp-2">
                    {o.description}
                  </p>
                  {reasons[0] && (
                    <div className="mt-2.5 rounded-xl bg-sage/80 px-3 py-1.5 text-xs text-navy/80">
                      {reasons[0]}
                    </div>
                  )}
                </div>
                <div className="mt-4 flex gap-2 border-t border-navy/5 pt-4">
                  <div className="flex-1 text-xs text-navy/50 self-center">
                    {dict.dashboard.deadline}: {o.deadline ? formatDate(o.deadline, lang) : dict.opportunities.noDeadline}
                  </div>
                  <Link
                    to="/apply-guide/$id"
                    params={{ id: o.id }}
                    className="rounded-xl bg-navy px-4 py-2 text-xs font-semibold text-ivory hover:opacity-90"
                  >
                    {dict.dashboard.apply}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Bottom: Portfolio + AI Mentor */}
        <section className="mt-10 grid gap-5 md:mt-12 md:grid-cols-2">
          {/* Portfolio */}
          <div className="rounded-2xl border border-navy/10 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl">{dict.dashboard.myPortfolio}</h2>
              <Link
                to="/portfolio"
                className="text-sm font-medium underline text-navy/60 hover:text-navy"
              >
                {dict.dashboard.editArrow}
              </Link>
            </div>
            <div className="mt-3">
              <div className="flex items-center justify-between text-xs text-navy/60 mb-1.5">
                <span>{dict.dashboard.portfolioProgress}</span>
                <span className="font-semibold text-navy">{portfolioProgress}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-navy/10">
                <div
                  className="h-full rounded-full bg-growth transition-all"
                  style={{ width: `${portfolioProgress}%` }}
                />
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              {Object.entries(portfolioSectionCounts).map(([k, n]) => (
                <div key={dict.dashboard.portfolioSections[k as keyof typeof dict.dashboard.portfolioSections] ?? k} className="rounded-xl bg-ivory p-3">
                  <div className="text-xs font-semibold uppercase tracking-wider text-navy/50 capitalize">
                    {dict.dashboard.portfolioSections[k as keyof typeof dict.dashboard.portfolioSections] ?? k}
                  </div>
                  <div className="mt-0.5 font-display text-2xl text-navy">{n}</div>
                </div>
              ))}
            </div>
            <Link
              to="/portfolio"
              className="mt-4 block rounded-xl border border-navy/15 px-4 py-2.5 text-center text-sm font-medium hover:bg-navy/5 transition"
            >
              {dict.dashboard.goToPortfolio}
            </Link>
          </div>

          {/* AI Mentor */}
          <div className="relative overflow-hidden rounded-2xl border border-navy/10 bg-navy p-5 shadow-sm text-ivory flex flex-col justify-between">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-ivory/60">
                {dict.dashboard.mentorCardTitle}
              </div>
              <div className="mt-2 font-display text-xl md:text-2xl">
                {dict.dashboard.mentorPromptTitle}
              </div>
              <p className="mt-2 text-sm text-ivory/70 leading-relaxed">
                {dict.dashboard.mentorCardSub}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {[dict.dashboard.mentorPromptOpportunities, dict.dashboard.mentorPromptPortfolio].map(
                  (p) => (
                    <Link
                      key={p}
                      to="/mentor"
                      className="rounded-xl border border-ivory/20 px-3 py-1.5 text-xs text-ivory/80 hover:bg-white/10 transition"
                    >
                      {p}
                    </Link>
                  ),
                )}
              </div>
            </div>
            <div className="mt-6">
              <Link
                to="/mentor"
                className="inline-flex items-center gap-2 rounded-xl bg-ivory px-5 py-2.5 text-sm font-semibold text-navy hover:opacity-90"
              >
                {dict.dashboard.openMentor}
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
