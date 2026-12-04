import { createFileRoute, Link } from "@tanstack/react-router";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { OpportunityCover } from "@/components/OpportunityCover";
import { useI18n } from "@/lib/i18n";
import { useOpportunities } from "@/lib/supabase-hooks";
import { openOpportunities } from "@/lib/opportunities";
import { formatDate } from "@/lib/format";

export const Route = createFileRoute("/")({
  component: Landing,
  head: () => ({
    meta: [
      { title: "MyPath — Find opportunities. Build your portfolio. Plan your next step." },
      {
        name: "description",
        content:
          "MyPath helps students aged 13–18 find scholarships, competitions, research programs and internships, organize applications, and build a strong portfolio — all in one place.",
      },
      { property: "og:title", content: "MyPath — For ambitious students" },
      {
        property: "og:description",
        content: "Find opportunities. Build your portfolio. Plan your next step.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
} as any);

const STEPS = [
  {
    number: "01",
    title: "Find opportunities",
    body: "Browse scholarships, competitions, research programs, internships, and more. Filter by grade, location, deadline, and cost.",
    accent: "bg-sage",
  },
  {
    number: "02",
    title: "Track applications",
    body: "Move opportunities from Saved → In Progress → Submitted → Accepted. Add tasks, deadlines, and notes per application.",
    accent: "bg-sand",
  },
  {
    number: "03",
    title: "Build your portfolio",
    body: "Document achievements, projects, leadership, research, and certificates. Export a clean, professional PDF anytime.",
    accent: "bg-lavender/40",
  },
  {
    number: "04",
    title: "Plan your next step",
    body: "Use AI Mentor to find relevant opportunities, prepare for applications, and identify what's missing from your profile.",
    accent: "bg-growth/30",
  },
];

const CATEGORIES = [
  "Scholarships",
  "Competitions",
  "Research",
  "Internships",
  "Summer Programs",
  "Volunteering",
  "Hackathons",
  "Leadership",
  "Courses",
];

function Landing() {
  const { dict, lang } = useI18n();
  const { data: opportunities } = useOpportunities(lang);
  const featuredOpportunities = openOpportunities(opportunities).slice(0, 4);
  return (
    <div className="min-h-screen pb-24 md:pb-0">
      <Navbar />

      {/* HERO */}
      <section className="gradient-hero relative overflow-hidden">
        <div className="mx-auto max-w-7xl px-5 pb-16 pt-10 md:px-6 md:pb-24 md:pt-20">
          <div className="grid items-center gap-10 md:grid-cols-[1.05fr_.95fr]">
          <div className="max-w-3xl animate-fade-up">
            <div className="inline-flex items-center gap-2 rounded-full border border-navy/12 bg-white/70 px-3 py-1 text-xs font-medium text-navy/70">
              <span className="h-1.5 w-1.5 rounded-full bg-growth" />
              {dict.landing.badge}
            </div>
            <h1 className="mt-6 font-display text-4xl leading-[1.05] tracking-tight text-navy sm:text-5xl md:text-6xl text-balance">
              {dict.landing.titleA}
              <br />
              <span className="text-clay-deep">{dict.landing.titleB}</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-navy/70 md:text-lg">
              {dict.landing.sub}
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                to="/opportunities"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-navy px-6 py-3.5 text-sm font-semibold text-ivory shadow-sm transition hover:opacity-90 hover:-translate-y-0.5"
              >
                {dict.landing.ctaExplore}
              </Link>
              <Link
                to="/auth"
                search={{ mode: "signup" }}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-navy/15 bg-white/80 px-6 py-3.5 text-sm font-semibold text-navy transition hover:bg-white"
              >
                {dict.landing.ctaStart}
              </Link>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-navy/60">
              <span className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-growth" />
                {dict.landing.bullet1}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-gold" />
                {dict.landing.bullet2}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-lavender" />
                {dict.landing.bullet3}
              </span>
            </div>
          </div>

          <div className="relative hidden min-h-[360px] md:block" role="img" aria-label={dict.landing.featuredVisualLabel}>
            {featuredOpportunities[0] && (
              <div className="absolute right-1 top-4 z-20 w-[78%] rotate-2 overflow-hidden rounded-3xl border border-white/70 bg-white shadow-[0_24px_70px_-30px_rgba(11,31,58,.4)]">
                <OpportunityCover
                  category={featuredOpportunities[0].category}
                  label={dict.categories[featuredOpportunities[0].category] ?? featuredOpportunities[0].category}
                />
                <div className="p-4">
                  <div className="text-[10px] font-bold uppercase tracking-widest text-growth">{dict.landing.sampleOpportunities}</div>
                  <div className="mt-1 font-display text-lg leading-snug text-navy">{featuredOpportunities[0].title}</div>
                  <div className="mt-2 text-xs text-navy/55">{featuredOpportunities[0].org}</div>
                </div>
              </div>
            )}
            {featuredOpportunities[1] && (
              <div className="absolute bottom-5 left-0 z-30 w-[62%] -rotate-3 overflow-hidden rounded-3xl border border-white/70 bg-white shadow-[0_18px_55px_-28px_rgba(11,31,58,.45)]">
                <OpportunityCover
                  category={featuredOpportunities[1].category}
                  label={dict.categories[featuredOpportunities[1].category] ?? featuredOpportunities[1].category}
                  compact
                />
                <div className="p-3">
                  <div className="font-display text-sm leading-snug text-navy">{featuredOpportunities[1].title}</div>
                  <div className="mt-1 text-[11px] text-navy/50">{featuredOpportunities[1].org}</div>
                </div>
              </div>
            )}
            {featuredOpportunities[2] && (
              <div className="absolute bottom-0 right-0 z-10 w-[46%] rotate-3 rounded-2xl border border-white/70 bg-white/90 p-3 shadow-lg">
                <div className="text-[10px] font-bold uppercase tracking-widest text-navy/45">{dict.dashboard.deadline}</div>
                <div className="mt-1 font-display text-lg text-navy">{featuredOpportunities[2].deadline ? formatDate(featuredOpportunities[2].deadline, lang) : dict.opportunities.noDeadline}</div>
                <div className="mt-1 text-[11px] text-navy/55">{featuredOpportunities[2].title}</div>
              </div>
            )}
          </div>
        </div>

        {featuredOpportunities[0] && (
          <div className="mx-auto mt-8 w-full max-w-sm rotate-1 overflow-hidden rounded-3xl border border-white/70 bg-white shadow-[0_18px_55px_-28px_rgba(11,31,58,.4)] md:hidden">
            <OpportunityCover
              category={featuredOpportunities[0].category}
              label={dict.categories[featuredOpportunities[0].category] ?? featuredOpportunities[0].category}
              compact
            />
            <div className="p-4">
              <div className="text-[10px] font-bold uppercase tracking-widest text-growth">{dict.landing.sampleOpportunities}</div>
              <div className="mt-1 font-display text-base leading-snug text-navy">{featuredOpportunities[0].title}</div>
              <div className="mt-1 text-xs text-navy/55">{featuredOpportunities[0].org}</div>
            </div>
          </div>
        )}

        {/* Category pills — visual indicator of what's inside */}
          <div className="mt-10 flex flex-wrap gap-2 md:mt-12">
            {Object.keys(dict.categories).filter((cat) => cat !== "Other").map((cat) => (
              <Link
                key={cat}
                to="/opportunities"
                search={{ cat }}
                className="rounded-xl border border-navy/10 bg-white/70 px-3.5 py-1.5 text-sm font-medium text-navy/80 transition hover:bg-white hover:border-navy/25"
              >
                {dict.categories[cat as keyof typeof dict.categories] ?? cat}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="mx-auto max-w-7xl px-5 py-16 md:px-6 md:py-24">
        <div className="mb-10">
          <div className="text-xs font-semibold uppercase tracking-widest text-navy/50">
            {dict.landing.journeyKicker}
          </div>
          <h2 className="mt-2 font-display text-3xl md:text-4xl text-balance">
            {dict.landing.journeyTitle}
          </h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {dict.landing.steps.map((s, index) => (
            <div
              key={index}
              className="relative overflow-hidden rounded-2xl border border-navy/10 bg-white p-6 transition hover:-translate-y-0.5 hover:shadow-lg"
            >
              <div
                className={`absolute -right-6 -top-6 h-24 w-24 rounded-full ${["bg-sage", "bg-sand", "bg-lavender/40", "bg-growth/30"][index]} opacity-60`}
              />
              <div className="relative">
                <div className="font-mono text-xs font-bold text-navy/30">{String(index + 1).padStart(2, "0")}</div>
                <div className="mt-2 font-display text-xl text-navy">{s.t}</div>
                <p className="mt-3 text-sm leading-relaxed text-navy/70">{s.d}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* WHAT YOU GET section — concrete, not vague */}
      <section className="border-t border-navy/8 bg-white">
        <div className="mx-auto max-w-7xl px-5 py-16 md:px-6 md:py-24">
          <div className="grid gap-12 md:grid-cols-2">
            <div>
              <div className="text-xs font-semibold uppercase tracking-widest text-navy/50">
                {dict.nav.opportunities}
              </div>
              <h2 className="mt-2 font-display text-2xl md:text-3xl">
                {dict.landing.whyTitle}
              </h2>
              <p className="mt-4 text-navy/70 leading-relaxed">
                {dict.landing.whySub}
              </p>
              <Link
                to="/opportunities"
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-navy px-5 py-2.5 text-sm font-semibold text-ivory hover:opacity-90"
              >
                {dict.landing.ctaExplore} →
              </Link>
            </div>
            <div className="rounded-2xl border border-navy/10 bg-ivory p-5 md:p-6">
              <div className="text-xs font-semibold uppercase tracking-wider text-navy/50 mb-3">
                {dict.landing.sampleOpportunities}
              </div>
              {featuredOpportunities.map((o) => (
                <div
                  key={o.id}
                  className="flex items-center justify-between py-2.5 border-b border-navy/8 last:border-0"
                >
                  <div>
                    <div className="text-sm font-semibold text-navy">{o.title}</div>
                    <div className="text-xs text-navy/50">{dict.categories[o.category as keyof typeof dict.categories] ?? o.category}</div>
                  </div>
                  <div className="text-xs text-navy/60">{dict.dashboard.deadline} {o.deadline ? formatDate(o.deadline, lang) : dict.opportunities.noDeadline}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Portfolio feature */}
      <section className="border-t border-navy/8">
        <div className="mx-auto max-w-7xl px-5 py-16 md:px-6 md:py-24">
          <div className="grid gap-12 md:grid-cols-2">
            <div className="rounded-2xl border border-navy/10 bg-white p-5 md:p-6">
              <div className="text-xs font-semibold uppercase tracking-wider text-navy/50 mb-3">
                {dict.landing.portfolioPreview}
              </div>
              {dict.landing.portfolioExamples.map((item) => (
                <div key={item.title} className="py-2.5 border-b border-navy/8 last:border-0">
                  <div className="text-xs text-navy/50 uppercase tracking-wider">
                    {item.section}
                  </div>
                  <div className="text-sm font-semibold text-navy mt-0.5">{item.title}</div>
                  <div className="text-xs text-navy/50">{item.date}</div>
                </div>
              ))}
              <div className="mt-4 flex items-center gap-2 text-xs text-clay-deep font-semibold">
                <span className="inline-block h-2 w-2 rounded-full bg-clay-deep" />
                {dict.landing.completeness}
              </div>
            </div>
            <div>
              <div className="text-xs font-semibold uppercase tracking-widest text-navy/50">
                {dict.portfolio.kicker}
              </div>
              <h2 className="mt-2 font-display text-2xl md:text-3xl">
                {dict.landing.portfolioFeatureTitle}
              </h2>
              <p className="mt-4 text-navy/70 leading-relaxed">
                {dict.landing.portfolioFeatureSub}
              </p>
              <div className="mt-6 space-y-2 text-sm text-navy/70">
                {dict.landing.portfolioFeaturePoints.map((f) => (
                  <div key={f} className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-growth flex-none" />
                    {f}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-5 py-12 md:px-6 md:py-20">
        <div className="gradient-navy relative overflow-hidden rounded-2xl px-6 py-14 text-center text-ivory md:px-8 md:py-20">
          <h2 className="relative mx-auto max-w-2xl font-display text-3xl leading-tight md:text-5xl text-balance">
            {dict.landing.finalTitle}
          </h2>
          <p className="relative mx-auto mt-4 max-w-xl text-ivory/70 text-sm md:text-base">
            {dict.landing.finalSub}
          </p>
          <div className="relative mt-7 flex flex-wrap justify-center gap-3">
            <Link
              to="/auth"
              search={{ mode: "signup" }}
              className="rounded-xl bg-ivory px-6 py-3.5 text-sm font-semibold text-navy transition hover:opacity-90"
            >
              {dict.landing.ctaStart}
            </Link>
            <Link
              to="/opportunities"
              className="rounded-xl border border-ivory/25 px-6 py-3.5 text-sm font-semibold text-ivory transition hover:bg-white/10"
            >
              {dict.landing.ctaExplore}
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
