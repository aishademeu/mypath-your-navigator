import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { useSession, usePortfolio, useEvidence, useSavedOpportunities, useOpportunities } from "@/lib/supabase-hooks";
import { useI18n } from "@/lib/i18n";
import { usePro } from "@/lib/pro";
import {
  createStrategyPlanFn, getStrategyWorkspaceFn, submitStrategyReviewFn,
  getOpportunityEligibilityFn, auditPortfolioIntelligenceFn,
  saveReadinessSnapshotFn, getReadinessHistoryFn, getAIProviderStatusFn,
} from "@/lib/growth-functions";

export const Route = createFileRoute("/_authenticated/growth-studio" as any)({
  component: GrowthStudioPage,
  head: () => ({ meta: [{ title: "MyPath — Growth Studio" }] }),
});

function GrowthStudioPage() {
  const { lang } = useI18n();
  const { user } = useSession();
  const { isPro, openUpgrade } = usePro();
  const { data: portfolio = [] } = usePortfolio(user);
  const { data: evidence = [] } = useEvidence(user);
  const { data: saved = [] } = useSavedOpportunities(user);
  const { data: opportunities = [] } = useOpportunities(lang);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [strategy, setStrategy] = useState<any>(null);
  const [audit, setAudit] = useState<any>(null);
  const [eligibility, setEligibility] = useState<any>(null);
  const [snapshot, setSnapshot] = useState<any>(null);
  const [selectedOpportunity, setSelectedOpportunity] = useState("");
  const [wins, setWins] = useState("");
  const [blockers, setBlockers] = useState("");
  const [reflection, setReflection] = useState("");

  const copy = {
    en: {
      kicker: "Your growth system", title: "Growth Studio", sub: "Turn your direction into a realistic plan, check opportunities, strengthen your portfolio, and track evidence over time.",
      locked: "These advanced tools are part of MyPath Pro.", upgrade: "Explore Pro", strategy: "Personal Strategy Studio", strategySub: "A practical 30/90-day plan with weekly goals and recurring reviews.", generate: "Generate / refresh plan", review: "Weekly review", wins: "What moved forward?", blockers: "What got in the way?", reflection: "What will you change next week?", saveReview: "Save weekly review", portfolio: "Portfolio Intelligence", portfolioSub: "Review completeness, evidence, personal contribution, and alignment to a selected opportunity.", runAudit: "Run portfolio audit", opportunity: "Opportunity Intelligence", opportunitySub: "Check known age, grade, country, deadline, and requirement fields. Unknowns stay visible.", choose: "Choose a saved opportunity", check: "Check eligibility", readiness: "Readiness history", readinessSub: "Save an evidence-aware progress snapshot. This is not an admissions prediction.", snapshot: "Save progress snapshot", ai: "AI provider", configured: "A server-side AI provider key is configured.", notConfigured: "No AI provider key is configured. The mentor currently uses its safe deterministic fallback.", loading: "Working…", none: "No saved result yet.", evidence: "Evidence files", portfolioItems: "Portfolio items", noSaved: "Save an opportunity first to check it here.", disclaimer: "MyPath scores describe recorded activity and evidence only. They do not measure talent, worth, or admission chances.", risks: "Planning guardrails", score: "Score", criteria: "Criteria", gaps: "Gaps to review", strengths: "Strengths", next: "Next steps", saved: "Saved", source: "Source", noPlan: "No active plan yet.", history: "Recent snapshots", noHistory: "No snapshots yet."
    },
    ru: {
      kicker: "Система твоего развития", title: "Growth Studio", sub: "Превращай направление в реалистичный план, проверяй возможности, усиливай портфолио и отслеживай подтверждённый прогресс.",
      locked: "Расширенные инструменты входят в MyPath Pro.", upgrade: "Посмотреть Pro", strategy: "Personal Strategy Studio", strategySub: "Практичный план на 30/90 дней, еженедельные цели и регулярные пересмотры.", generate: "Создать / обновить план", review: "Еженедельный обзор", wins: "Что получилось продвинуть?", blockers: "Что помешало?", reflection: "Что изменишь на следующей неделе?", saveReview: "Сохранить обзор", portfolio: "Portfolio Intelligence", portfolioSub: "Проверка полноты, доказательств, личного вклада и соответствия выбранной возможности.", runAudit: "Провести аудит портфолио", opportunity: "Opportunity Intelligence", opportunitySub: "Проверка известных требований по возрасту, классу, стране, дедлайну и документам. Неизвестные условия не скрываются.", choose: "Выбери сохранённую возможность", check: "Проверить соответствие", readiness: "История Readiness", readinessSub: "Сохраняй снимки прогресса с учётом доказательств. Это не прогноз поступления.", snapshot: "Сохранить снимок прогресса", ai: "AI-провайдер", configured: "Серверный ключ AI-провайдера настроен.", notConfigured: "Ключ AI-провайдера не настроен. Ментор использует безопасный детерминированный резервный режим.", loading: "Выполняется…", none: "Пока нет сохранённого результата.", evidence: "Файлы-доказательства", portfolioItems: "Записи портфолио", noSaved: "Сначала сохрани возможность, чтобы проверить её здесь.", disclaimer: "Показатели MyPath отражают только записанные действия и доказательства. Они не оценивают талант, ценность человека или шансы на поступление.", risks: "Правила планирования", score: "Оценка", criteria: "Критерии", gaps: "Что нужно проверить", strengths: "Сильные стороны", next: "Следующие шаги", saved: "Сохранено", source: "Источник", noPlan: "Активного плана пока нет.", history: "Последние снимки", noHistory: "Снимков пока нет."
    },
    kk: {
      kicker: "Даму жүйең", title: "Growth Studio", sub: "Бағытыңды нақты жоспарға айналдыр, мүмкіндіктерді тексер, портфолионы күшейт және дәлелді прогресті бақыла.",
      locked: "Бұл кеңейтілген құралдар MyPath Pro құрамына кіреді.", upgrade: "Pro нұсқасын көру", strategy: "Personal Strategy Studio", strategySub: "30/90 күндік нақты жоспар, апталық мақсаттар және тұрақты шолу.", generate: "Жоспар құру / жаңарту", review: "Апталық шолу", wins: "Не алға жылжыды?", blockers: "Не кедергі болды?", reflection: "Келесі аптада нені өзгертесің?", saveReview: "Шолуды сақтау", portfolio: "Portfolio Intelligence", portfolioSub: "Портфолио толықтығын, дәлелдерді, жеке үлесті және таңдалған мүмкіндікке сәйкестікті тексер.", runAudit: "Портфолио аудиті", opportunity: "Opportunity Intelligence", opportunitySub: "Жас, сынып, ел, мерзім және талаптар бойынша белгілі деректерді тексер. Белгісіз шарттар ашық көрсетіледі.", choose: "Сақталған мүмкіндікті таңда", check: "Сәйкестікті тексеру", readiness: "Readiness тарихы", readinessSub: "Дәлелдерге негізделген прогресс суретін сақта. Бұл оқуға түсу болжамы емес.", snapshot: "Прогресс суретін сақтау", ai: "AI провайдері", configured: "Серверде AI провайдерінің кілті бапталған.", notConfigured: "AI провайдерінің кілті бапталмаған. Тәлімгер қауіпсіз детерминдік резервтік режимді қолданады.", loading: "Орындалуда…", none: "Әзірге сақталған нәтиже жоқ.", evidence: "Дәлел файлдары", portfolioItems: "Портфолио жазбалары", noSaved: "Алдымен мүмкіндікті сақта.", disclaimer: "MyPath көрсеткіштері тек тіркелген әрекеттер мен дәлелдерді сипаттайды. Олар талантты, адам құндылығын немесе оқуға түсу мүмкіндігін бағаламайды.", risks: "Жоспарлау қағидалары", score: "Көрсеткіш", criteria: "Критерийлер", gaps: "Тексеру керек", strengths: "Күшті жақтар", next: "Келесі қадамдар", saved: "Сақталды", source: "Дереккөз", noPlan: "Белсенді жоспар жоқ.", history: "Соңғы көрсеткіштер", noHistory: "Әзірге көрсеткіштер жоқ."
    }
  }[lang];

  const savedOpportunities = useMemo(() => {
    const ids = new Set(saved.map((item: any) => String(item.opportunity_id)));
    return opportunities.filter((item: any) => ids.has(String(item.id)));
  }, [saved, opportunities]);

  const strategyQuery = useQuery({
    queryKey: ["growth-strategy", user?.id],
    enabled: !!user && isPro,
    queryFn: async () => (await (getStrategyWorkspaceFn as any)({ data: {} })),
  });
  const readinessQuery = useQuery({
    queryKey: ["readiness-history", user?.id],
    enabled: !!user && isPro,
    queryFn: async () => (await (getReadinessHistoryFn as any)({ data: {} })),
  });
  const aiQuery = useQuery({
    queryKey: ["ai-provider-status", user?.id],
    enabled: !!user,
    queryFn: async () => (await (getAIProviderStatusFn as any)({ data: {} })),
  });

  const run = async (key: string, fn: () => Promise<any>) => {
    if (!isPro) { openUpgrade(copy.locked); return; }
    setBusy(key); setError("");
    try { return await fn(); }
    catch (e) { setError(e instanceof Error ? e.message : "Request failed"); }
    finally { setBusy(""); }
  };

  const generatePlan = async () => {
    const result = await run("strategy", () => (createStrategyPlanFn as any)({ data: { lang } }));
    if (result?.plan) { setStrategy(result); await strategyQuery.refetch(); }
  };
  const saveReview = async () => {
    const planId = strategyQuery.data?.plan?.id || strategy?.plan?.id;
    if (!planId) { setError(copy.noPlan); return; }
    const result = await run("review", () => (submitStrategyReviewFn as any)({ data: {
      planId, wins: wins.split("\n").filter(Boolean), blockers: blockers.split("\n").filter(Boolean), reflection,
    }}));
    if (result?.review) { setWins(""); setBlockers(""); setReflection(""); await strategyQuery.refetch(); }
  };
  const runAudit = async () => {
    const result = await run("audit", () => (auditPortfolioIntelligenceFn as any)({ data: { targetOpportunityId: selectedOpportunity || undefined } }));
    if (result?.audit) setAudit(result.audit);
  };
  const checkEligibility = async () => {
    if (!selectedOpportunity) { setError(copy.noSaved); return; }
    const result = await run("eligibility", () => (getOpportunityEligibilityFn as any)({ data: { opportunityId: selectedOpportunity } }));
    if (result?.result) setEligibility(result.result);
  };
  const saveSnapshot = async () => {
    const result = await run("readiness", () => (saveReadinessSnapshotFn as any)({ data: {} }));
    if (result?.snapshot) { setSnapshot(result.snapshot); await readinessQuery.refetch(); }
  };

  const plan = strategyQuery.data?.plan || strategy?.plan;
  const recentReviews = strategyQuery.data?.reviews ?? [];

  return (
    <div className="min-h-screen bg-background pb-24 md:pb-0">
      <Navbar />
      <main className="mx-auto max-w-6xl px-5 py-8 md:px-6 md:py-10">
        <header className="mb-8">
          <div className="text-xs font-semibold uppercase tracking-widest text-navy/50">{copy.kicker}</div>
          <h1 className="mt-1 font-display text-3xl text-navy md:text-5xl">{copy.title}</h1>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-navy/60">{copy.sub}</p>
        </header>

        {!isPro && (
          <section className="mb-6 rounded-3xl border border-gold/40 bg-white p-6">
            <h2 className="font-display text-xl text-navy">{copy.locked}</h2>
            <button onClick={() => openUpgrade(copy.title)} className="mt-4 rounded-xl bg-navy px-5 py-3 text-sm font-semibold text-ivory">{copy.upgrade}</button>
          </section>
        )}

        <section className="grid gap-5 lg:grid-cols-2">
          <article className="rounded-3xl border border-navy/10 bg-white p-5 md:p-6">
            <h2 className="font-display text-xl text-navy">{copy.strategy}</h2>
            <p className="mt-1 text-sm text-navy/60">{copy.strategySub}</p>
            <button disabled={!!busy} onClick={generatePlan} className="mt-4 rounded-xl bg-navy px-4 py-2.5 text-sm font-semibold text-ivory disabled:opacity-50">{busy === "strategy" ? copy.loading : copy.generate}</button>
            {plan ? (
              <div className="mt-5 space-y-4">
                <div className="rounded-2xl bg-ivory p-4">
                  <div className="text-xs uppercase tracking-wider text-navy/50">{plan.title}</div>
                  <div className="mt-1 text-lg font-semibold text-navy">{plan.focus}</div>
                  <div className="mt-1 text-xs text-navy/50">{copy.source}: {strategy?.source || "personalized_template"}</div>
                </div>
                <div className="space-y-3">
                  {(plan.plan_30_days ?? []).map((week: any) => (
                    <div key={week.week} className="rounded-2xl border border-navy/10 p-3">
                      <div className="text-sm font-semibold text-navy">{lang === "ru" ? "Неделя" : lang === "kk" ? "Апта" : "Week"} {week.week}: {week.title}</div>
                      <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-navy/70">{week.tasks.map((task: string) => <li key={task}>{task}</li>)}</ul>
                      <p className="mt-2 text-xs text-growth">{week.outcome}</p>
                    </div>
                  ))}
                </div>
                <div className="rounded-2xl border border-navy/10 p-4">
                  <h3 className="text-sm font-semibold text-navy">{copy.review}</h3>
                  <textarea value={wins} onChange={(e) => setWins(e.target.value)} placeholder={copy.wins} rows={2} className="mt-2 w-full rounded-xl border border-navy/15 p-3 text-sm" />
                  <textarea value={blockers} onChange={(e) => setBlockers(e.target.value)} placeholder={copy.blockers} rows={2} className="mt-2 w-full rounded-xl border border-navy/15 p-3 text-sm" />
                  <textarea value={reflection} onChange={(e) => setReflection(e.target.value)} placeholder={copy.reflection} rows={2} className="mt-2 w-full rounded-xl border border-navy/15 p-3 text-sm" />
                  <button disabled={!!busy} onClick={saveReview} className="mt-3 rounded-xl border border-navy/20 px-4 py-2 text-sm font-semibold text-navy disabled:opacity-50">{busy === "review" ? copy.loading : copy.saveReview}</button>
                </div>
                {recentReviews.length > 0 && <p className="text-xs text-navy/50">{recentReviews.length} {lang === "ru" ? "обзоров сохранено" : lang === "kk" ? "шолу сақталды" : "reviews saved"}</p>}
              </div>
            ) : <p className="mt-4 text-sm text-navy/50">{strategyQuery.isLoading ? copy.loading : copy.noPlan}</p>}
          </article>

          <article className="rounded-3xl border border-navy/10 bg-white p-5 md:p-6">
            <h2 className="font-display text-xl text-navy">{copy.opportunity}</h2>
            <p className="mt-1 text-sm text-navy/60">{copy.opportunitySub}</p>
            <select value={selectedOpportunity} onChange={(e) => setSelectedOpportunity(e.target.value)} className="mt-4 min-h-[44px] w-full rounded-xl border border-navy/15 bg-white px-3 text-sm">
              <option value="">{copy.choose}</option>
              {savedOpportunities.map((op: any) => <option key={op.id} value={op.id}>{op.title}</option>)}
            </select>
            <button disabled={!!busy || !selectedOpportunity} onClick={checkEligibility} className="mt-3 rounded-xl bg-navy px-4 py-2.5 text-sm font-semibold text-ivory disabled:opacity-50">{busy === "eligibility" ? copy.loading : copy.check}</button>
            {eligibility && <div className="mt-4 rounded-2xl bg-ivory p-4">
              <div className="font-semibold text-navy">{eligibility.status.replaceAll("_", " ")}</div>
              <p className="mt-1 text-xs text-navy/60">{eligibility.explanation}</p>
              <ul className="mt-3 space-y-2">{eligibility.criteria.map((item: any) => <li key={item.key} className="text-xs"><strong>{item.label}:</strong> {item.status} — {item.detail}</li>)}</ul>
              <p className="mt-3 text-[11px] text-navy/50">{eligibility.disclaimer}</p>
            </div>}
          </article>

          <article className="rounded-3xl border border-navy/10 bg-white p-5 md:p-6">
            <h2 className="font-display text-xl text-navy">{copy.portfolio}</h2>
            <p className="mt-1 text-sm text-navy/60">{copy.portfolioSub}</p>
            <div className="mt-3 flex gap-4 text-xs text-navy/60">
              <span>{copy.portfolioItems}: {portfolio.length}</span><span>{copy.evidence}: {evidence.length}</span>
            </div>
            <button disabled={!!busy} onClick={runAudit} className="mt-4 rounded-xl bg-navy px-4 py-2.5 text-sm font-semibold text-ivory disabled:opacity-50">{busy === "audit" ? copy.loading : copy.runAudit}</button>
            {audit && <div className="mt-4 space-y-3 rounded-2xl bg-ivory p-4">
              <div className="text-2xl font-display text-navy">{audit.score}/100</div>
              <div className="text-xs text-navy/60">{audit.disclaimer}</div>
              <div><h3 className="text-xs font-semibold text-navy">{copy.strengths}</h3><ul className="mt-1 list-disc pl-5 text-xs text-navy/70">{audit.strengths.map((x: any) => <li key={x.key}>{x.detail}</li>)}</ul></div>
              <div><h3 className="text-xs font-semibold text-navy">{copy.gaps}</h3><ul className="mt-1 list-disc pl-5 text-xs text-navy/70">{audit.gaps.map((x: any) => <li key={x.key}>{x.detail}</li>)}</ul></div>
              <div><h3 className="text-xs font-semibold text-navy">{copy.next}</h3><ul className="mt-1 list-disc pl-5 text-xs text-navy/70">{audit.next_steps.map((x: any) => <li key={x.key}>{x.detail}</li>)}</ul></div>
            </div>}
          </article>

          <article className="rounded-3xl border border-navy/10 bg-white p-5 md:p-6">
            <h2 className="font-display text-xl text-navy">{copy.readiness}</h2>
            <p className="mt-1 text-sm text-navy/60">{copy.readinessSub}</p>
            <p className="mt-2 text-xs text-navy/50">{copy.disclaimer}</p>
            <button disabled={!!busy} onClick={saveSnapshot} className="mt-4 rounded-xl bg-navy px-4 py-2.5 text-sm font-semibold text-ivory disabled:opacity-50">{busy === "readiness" ? copy.loading : copy.snapshot}</button>
            {snapshot && <div className="mt-4 rounded-2xl bg-ivory p-4"><div className="font-display text-3xl text-navy">{snapshot.score}/100</div><p className="text-xs text-navy/50">{new Date(snapshot.created_at).toLocaleString(lang)}</p></div>}
            <div className="mt-4"><h3 className="text-sm font-semibold text-navy">{copy.history}</h3>
              {(readinessQuery.data?.snapshots ?? []).slice(0, 6).map((item: any) => <div key={item.id} className="mt-2 flex items-center justify-between rounded-xl border border-navy/10 px-3 py-2 text-xs"><span>{new Date(item.created_at).toLocaleDateString(lang)}</span><strong>{item.score}/100</strong></div>)}
              {!readinessQuery.isLoading && !(readinessQuery.data?.snapshots?.length) && <p className="mt-2 text-xs text-navy/50">{copy.noHistory}</p>}
            </div>
          </article>
        </section>

        {error && <p role="alert" className="mt-5 rounded-xl border border-destructive/20 bg-destructive/5 p-3 text-sm text-destructive">{error}</p>}

        <section className="mt-6 rounded-3xl border border-navy/10 bg-white p-5">
          <h2 className="font-semibold text-navy">{copy.ai}</h2>
          <p className="mt-1 text-sm text-navy/60">{aiQuery.data?.configured ? copy.configured : copy.notConfigured}</p>
          <p className="mt-2 text-xs text-navy/50">{lang === "ru" ? "Ключи хранятся только на сервере. Не отправляй их в чат и не добавляй в клиентский код." : lang === "kk" ? "Кілттер тек серверде сақталады. Оларды чатқа жіберме және клиенттік кодқа қоспа." : "Keys stay server-side. Never paste them into chat or client code."}</p>
        </section>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/portfolio" className="rounded-xl border border-navy/15 px-4 py-2 text-sm font-semibold text-navy">{lang === "ru" ? "Открыть портфолио" : lang === "kk" ? "Портфолионы ашу" : "Open portfolio"}</Link>
          <Link to="/opportunities" className="rounded-xl border border-navy/15 px-4 py-2 text-sm font-semibold text-navy">{lang === "ru" ? "Каталог возможностей" : lang === "kk" ? "Мүмкіндіктер" : "Explore opportunities"}</Link>
          <Link to="/mentor" className="rounded-xl border border-navy/15 px-4 py-2 text-sm font-semibold text-navy">{lang === "ru" ? "AI-ментор" : lang === "kk" ? "AI тәлімгер" : "AI Mentor"}</Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
