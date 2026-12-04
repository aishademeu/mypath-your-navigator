import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { OpportunityCover } from "@/components/OpportunityCover";
import { opportunityById, type Opportunity } from "@/lib/opportunities";
import { applyGuideFor, matchOpportunity } from "@/lib/matching";
import { supabase } from "@/integrations/supabase/client";
import {
  useSession,
  useProfile,
  useOnboarding,
  useApplicationProgress,
  useToggleStep,
  useSavedOpportunities,
  useToggleSaved,
  useApplicationTasks,
  useAddApplicationTask,
  useToggleApplicationTask,
  useDeleteApplicationTask,
  useUpdateApplicationTask,
} from "@/lib/supabase-hooks";
import { formatDate } from "@/lib/format";
import { localizeOpportunity, localizeCountry, localizeMatchBadge, localizeMatchReason } from "@/lib/opportunity-localization";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/apply-guide/$id")({
  component: ApplyGuide,
  loader: async ({ params }) => {
    let opp = opportunityById(params.id);
    if (!opp) {
      const { data } = await (supabase as any)
        .from("opportunities")
        .select("*")
        .eq("id", params.id)
        .maybeSingle();

      if (data) {
        opp = {
          id: String(data.id),
          localizationId: typeof data.slug === "string" ? data.slug : undefined,
          title: data.title,
          org: data.org,
          category: data.category || "Scholarships",
          description: data.description,
          deadline: data.deadline || "",
          minAge: data.min_age || undefined,
          maxAge: data.max_age || undefined,
          minGrade: data.min_grade || undefined,
          maxGrade: data.max_grade || undefined,
          countries: data.countries || "worldwide",
          cost: data.cost || "free",
          format: data.format || "online",
          verified: data.verified || false,
          requirements: data.requirements || [],
          tags: data.tags || [],
          fields: data.fields || [],
          url: data.url || undefined,
          sourceUrl: data.source_url || undefined,
          sourceChannel: data.source_channel || undefined,
        };
      }
    }
    if (!opp) throw notFound();
    return { opp };
  },
  errorComponent: ({ error }: { error: any }) => <ApplyGuideError error={error} />,
  notFoundComponent: () => <NotFoundInner />,
});

function ApplyGuideError({ error }: { error: any }) {
  const { dict } = useI18n();
  return (
    <div className="flex min-h-screen items-center justify-center p-6 text-center">
      <div>
        <h1 className="font-display text-2xl">{dict.common.somethingWrong}</h1>
        <p className="mt-2 text-sm text-navy/60">{error?.message || String(error)}</p>
        <Link to="/opportunities" className="mt-4 inline-block rounded-full bg-navy px-4 py-2 text-sm text-ivory">
          {dict.apply.back}
        </Link>
      </div>
    </div>
  );
}

function NotFoundInner() {
  const { dict } = useI18n();
  return (
    <div className="flex min-h-screen items-center justify-center p-6 text-center">
      <div>
        <h1 className="font-display text-2xl">{dict.apply.notFound}</h1>
        <Link
          to="/opportunities"
          className="mt-4 inline-block rounded-full bg-navy px-4 py-2 text-sm text-ivory"
        >
          {dict.apply.browse}
        </Link>
      </div>
    </div>
  );
}

function ApplyGuide() {
  const { id } = Route.useParams();
  const { opp: rawOpp } = Route.useLoaderData() as { opp: Opportunity };
  const { user } = useSession();
  const { data: profile } = useProfile(user);
  const { data: onboarding } = useOnboarding(user);
  const { data: progress } = useApplicationProgress(user, id);
  const toggleStep = useToggleStep(user?.id, id);
  const { data: saved } = useSavedOpportunities(user);
  const toggleSaved = useToggleSaved(user?.id);
  const { data: tasks = [] } = useApplicationTasks(user?.id, id);
  const addTask = useAddApplicationTask(user?.id);
  const toggleTask = useToggleApplicationTask(user?.id);
  const deleteTask = useDeleteApplicationTask(user?.id);
  const updateTask = useUpdateApplicationTask(user?.id);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDueDate, setTaskDueDate] = useState("");
  const [taskNotes, setTaskNotes] = useState("");
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editTaskTitle, setEditTaskTitle] = useState("");
  const [editTaskDueDate, setEditTaskDueDate] = useState("");
  const [editTaskNotes, setEditTaskNotes] = useState("");
  const { dict, lang } = useI18n();
  const opp = useMemo(() => localizeOpportunity(rawOpp, lang), [rawOpp, lang]);

  const steps = useMemo(
    () =>
      applyGuideFor(opp).map((step) => {
        const copy = dict.apply.steps[step.key as keyof typeof dict.apply.steps];
        return {
          ...step,
          title: copy?.title ?? step.title,
          desc: copy?.description ?? step.desc ?? step.description,
        };
      }),
    [opp, dict],
  );
  const completedMap = useMemo(() => {
    const m = new Map<string, boolean>();
    (progress ?? []).forEach((p) => m.set(p.step_key, p.completed));
    return m;
  }, [progress]);
  const doneCount = steps.filter((s) => completedMap.get(s.key)).length;
  const pct = Math.round((doneCount / steps.length) * 100);

  const match = useMemo(
    () =>
      matchOpportunity(opp, {
        age: profile?.age ?? null,
        grade: profile?.grade ? parseInt(profile.grade, 10) : null,
        country: profile?.country ?? null,
        interests: onboarding?.interests ?? [],
        problems: onboarding?.problems ?? [],
        goals: onboarding?.goals ?? [],
      }),
    [opp, profile, onboarding],
  );

  const isSaved = (saved ?? []).some((s) => s.opportunity_id === id);

  return (
    <div className="min-h-screen pb-24 md:pb-0">
      <Navbar />
      <main className="mx-auto max-w-5xl px-5 py-8 md:px-6 md:py-10">
        <Link to="/opportunities" className="text-sm text-navy/60 hover:underline">
          {dict.apply.back}
        </Link>

        <div className="relative mt-4 overflow-hidden rounded-[1.75rem] border border-navy/10 bg-gradient-to-br from-navy via-[#1a2e5c] to-[#22417a] p-6 text-ivory md:rounded-[2rem] md:p-8">
          <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-lavender/30 blur-3xl" />
          <div className="relative">
            <div className="-mx-6 -mt-6 mb-5 overflow-hidden md:-mx-8 md:-mt-8">
              <OpportunityCover category={opp.category} label={dict.categories[opp.category] ?? opp.category} />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-white/10 px-3 py-1 text-[11px]">
                {dict.categories[opp.category]}
              </span>
              <span className="rounded-full bg-gradient-to-r from-growth to-lavender px-3 py-1 text-[11px] font-semibold text-navy">
                {localizeMatchBadge(match.qualitativeBadge, lang)}
              </span>
              {!match.eligible && (
                <span className="rounded-full bg-destructive/20 px-3 py-1 text-[11px]">
                  {dict.dashboard.checkEligibility}
                </span>
              )}
            </div>
            <h1 className="mt-4 font-display text-2xl md:text-4xl">{opp.title}</h1>
            <div className="text-ivory/70">{opp.org}</div>
            <p className="mt-4 max-w-3xl text-sm text-ivory/80 md:text-base">{opp.description}</p>
            <div className="mt-5 grid gap-3 md:grid-cols-3">
              <InfoTile label={dict.dashboard.deadline}>
                {opp.deadline ? formatDate(opp.deadline, lang, { dateStyle: "long" }) : dict.opportunities.noDeadline}
              </InfoTile>
              <InfoTile label={dict.opportunities.eligibility}>
                {opp.minAge && `${dict.opportunities.ages} ${opp.minAge}–${opp.maxAge ?? "18+"}`}
                {opp.minGrade &&
                  ` · ${dict.opportunities.grades} ${opp.minGrade}–${opp.maxGrade ?? 12}`}
              </InfoTile>
              <InfoTile label={dict.apply.region}>
                {opp.countries === "worldwide" || !opp.countries
                  ? dict.opportunities.worldwide
                  : (opp.countries as string[]).map((country) => localizeCountry(country, lang)).join(", ")}
              </InfoTile>
            </div>
            <div className="mt-6 flex flex-wrap gap-2">
              {opp.url && (
                <a
                  href={opp.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full bg-ivory px-5 py-2.5 text-sm font-semibold text-navy"
                >
                  {dict.apply.officialSite} ↗
                </a>
              )}
              <button
                onClick={() =>
                  user && toggleSaved.mutate({ opportunityId: id, currentlySaved: isSaved })
                }
                className="rounded-full border border-ivory/30 px-5 py-2.5 text-sm font-medium"
              >
                {isSaved ? dict.apply.savedInProfile : dict.apply.saveAction}
              </button>
            </div>
          </div>
        </div>

        <section className="mt-10">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl md:text-2xl">{dict.apply.stepByStep}</h2>
            <span className="text-xs text-navy/60">
              {doneCount} / {steps.length} {dict.apply.done}
            </span>
          </div>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-navy/10">
            <div className="h-full bg-growth transition-all" style={{ width: `${pct}%` }} />
          </div>

          <div className="mt-6 space-y-3">
            {steps.map((s, i) => {
              const done = !!completedMap.get(s.key);
              return (
                <div
                  key={s.key}
                  className={`rounded-2xl border p-4 transition ${done ? "border-growth/40 bg-growth/5" : "border-navy/10 bg-white"}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <button
                        onClick={() =>
                          user && toggleStep.mutate({ stepKey: s.key, completed: !done })
                        }
                        className={`mt-0.5 flex h-5 w-5 flex-none items-center justify-center rounded-md border text-xs ${done ? "border-growth bg-growth text-ivory" : "border-navy/30"}`}
                      >
                        {done && "✓"}
                      </button>
                      <div>
                        <div className="text-xs uppercase tracking-wider text-navy/50">
                          {dict.common.step} {i + 1}
                        </div>
                        <div className={`font-semibold ${done ? "line-through text-navy/50" : ""}`}>
                          {s.title}
                        </div>
                        <p className="mt-1 text-sm text-navy/70">{s.desc ?? s.description}</p>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>


        <section className="mt-10 rounded-3xl border border-navy/10 bg-white p-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-xl md:text-2xl">{dict.apply.personalTasksTitle}</h2>
              <p className="mt-1 text-sm text-navy/60">{dict.apply.personalTasksSub}</p>
            </div>
            <span className="text-xs text-navy/60">
              {tasks.filter((task) => task.completed).length} / {tasks.length} {dict.apply.tasksCompleted}
            </span>
          </div>
          <form
            className="mt-5 grid gap-3 rounded-2xl bg-ivory/60 p-4 md:grid-cols-2"
            onSubmit={(event) => {
              event.preventDefault();
              if (!user || !taskTitle.trim()) return;
              addTask.mutate(
                { opportunity_id: id, title: taskTitle.trim(), due_date: taskDueDate || null, notes: taskNotes.trim() || null },
                { onSuccess: () => { setTaskTitle(""); setTaskDueDate(""); setTaskNotes(""); } },
              );
            }}
          >
            <label className="text-sm font-medium md:col-span-2">
              {dict.apply.taskTitle}
              <input value={taskTitle} onChange={(event) => setTaskTitle(event.target.value)} maxLength={160} required
                placeholder={dict.apply.taskTitlePlaceholder}
                className="mt-1.5 min-h-11 w-full rounded-xl border border-navy/15 bg-white px-3 text-sm outline-none focus:border-navy/40" />
            </label>
            <label className="text-sm font-medium">
              {dict.apply.taskDueDate}
              <input type="date" value={taskDueDate} onChange={(event) => setTaskDueDate(event.target.value)}
                className="mt-1.5 min-h-11 w-full rounded-xl border border-navy/15 bg-white px-3 text-sm outline-none focus:border-navy/40" />
            </label>
            <label className="text-sm font-medium">
              {dict.apply.taskNotes}
              <input value={taskNotes} onChange={(event) => setTaskNotes(event.target.value)} maxLength={500}
                placeholder={dict.apply.taskNotesPlaceholder}
                className="mt-1.5 min-h-11 w-full rounded-xl border border-navy/15 bg-white px-3 text-sm outline-none focus:border-navy/40" />
            </label>
            <button type="submit" disabled={!taskTitle.trim() || addTask.isPending}
              className="min-h-11 rounded-xl bg-navy px-4 py-2 text-sm font-semibold text-ivory disabled:cursor-not-allowed disabled:opacity-50 md:col-span-2">
              {addTask.isPending ? dict.common.saving : dict.apply.addTask}
            </button>
          </form>
          <div className="mt-4 space-y-2">
            {tasks.length === 0 ? (
              <p className="rounded-xl border border-dashed border-navy/15 p-5 text-center text-sm text-navy/55">{dict.apply.noPersonalTasks}</p>
            ) : tasks.map((task) => (
              <div key={task.id} className="flex items-start gap-3 rounded-xl border border-navy/10 p-3">
                <button type="button" aria-label={task.completed ? dict.apply.markTaskIncomplete : dict.apply.markTaskComplete}
                  onClick={() => toggleTask.mutate({ id: task.id, completed: !task.completed })}
                  className={`mt-0.5 flex h-5 w-5 flex-none items-center justify-center rounded-md border text-xs ${task.completed ? "border-growth bg-growth text-ivory" : "border-navy/30"}`}>
                  {task.completed ? "✓" : ""}
                </button>
                <div className="min-w-0 flex-1">
                  {editingTaskId === task.id ? (
                    <div className="grid gap-2 sm:grid-cols-2">
                      <input value={editTaskTitle} onChange={(event) => setEditTaskTitle(event.target.value)} maxLength={160}
                        aria-label={dict.apply.taskTitle}
                        className="min-h-10 rounded-lg border border-navy/15 bg-white px-3 text-sm sm:col-span-2" />
                      <input type="date" value={editTaskDueDate} onChange={(event) => setEditTaskDueDate(event.target.value)}
                        aria-label={dict.apply.taskDueDate} className="min-h-10 rounded-lg border border-navy/15 bg-white px-3 text-sm" />
                      <input value={editTaskNotes} onChange={(event) => setEditTaskNotes(event.target.value)} maxLength={500}
                        aria-label={dict.apply.taskNotes} className="min-h-10 rounded-lg border border-navy/15 bg-white px-3 text-sm" />
                      <div className="flex gap-2 sm:col-span-2">
                        <button type="button" disabled={!editTaskTitle.trim() || updateTask.isPending}
                          onClick={() => updateTask.mutate(
                            { id: task.id, title: editTaskTitle.trim(), due_date: editTaskDueDate || null, notes: editTaskNotes.trim() || null },
                            { onSuccess: () => setEditingTaskId(null) },
                          )}
                          className="rounded-lg bg-navy px-3 py-1.5 text-xs font-semibold text-ivory disabled:opacity-50">
                          {dict.common.save}
                        </button>
                        <button type="button" onClick={() => setEditingTaskId(null)}
                          className="rounded-lg border border-navy/15 px-3 py-1.5 text-xs">{dict.common.cancel}</button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <p className={`text-sm font-medium ${task.completed ? "text-navy/45 line-through" : "text-navy"}`}>{task.title}</p>
                      {task.due_date && <p className="mt-1 text-xs text-navy/55">{dict.apply.taskDueDate}: {formatDate(task.due_date, lang, { dateStyle: "medium" })}</p>}
                      {task.notes && <p className="mt-1 text-xs text-navy/60">{task.notes}</p>}
                    </>
                  )}
                </div>
                {editingTaskId !== task.id && (
                  <div className="flex flex-col gap-1">
                    <button type="button" onClick={() => {
                      setEditingTaskId(task.id);
                      setEditTaskTitle(task.title);
                      setEditTaskDueDate(task.due_date ?? "");
                      setEditTaskNotes(task.notes ?? "");
                    }} aria-label={dict.common.edit}
                      className="rounded-lg px-2 py-1 text-xs text-navy/55 hover:bg-navy/5">{dict.common.edit}</button>
                    <button type="button" onClick={() => deleteTask.mutate(task.id)} aria-label={dict.common.delete}
                      className="rounded-lg px-2 py-1 text-xs text-navy/50 hover:bg-red-50 hover:text-red-700">{dict.common.delete}</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {match.reasons.length > 0 && (
          <section className="mt-10 rounded-3xl border border-navy/10 bg-white p-6">
            <h2 className="font-display text-lg">{dict.apply.whyFits}</h2>
            <ul className="mt-2 space-y-1 text-sm text-navy/75">
              {match.reasons.map((r, i) => (
                <li key={i}>• {localizeMatchReason(r, lang)}</li>
              ))}
            </ul>
          </section>
        )}
      </main>
      <Footer />
    </div>
  );
}

function InfoTile({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-white/10 p-3">
      <div className="text-[11px] uppercase tracking-wider text-ivory/60">{label}</div>
      <div className="mt-1 text-sm font-semibold">{children}</div>
    </div>
  );
}
