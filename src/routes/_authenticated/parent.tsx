import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { useSession, useProfile, useParentStudentLinks } from "@/lib/supabase-hooks";
import { useI18n } from "@/lib/i18n";
import { getParentStudentOverviewFn, linkStudentFn } from "@/lib/server-functions";
import { useQuery } from "@tanstack/react-query";

export const Route = createFileRoute("/_authenticated/parent")({ component: ParentPortalPage });

function ParentPortalPage() {
  const { user } = useSession();
  const { data: profile } = useProfile(user);
  const { data: links, refetch: refetchLinks } = useParentStudentLinks(user?.id);
  const { dict } = useI18n();

  const [inviteCode, setInviteCode] = useState("");
  const [linking, setLinking] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);

  // Link student with invite code
  const handleLinkStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteCode.trim() || linking) return;
    setLinking(true);
    setErrorMsg(null);
    try {
      const res = await (linkStudentFn as any)({ data: { inviteCode: inviteCode.trim() } });
      if (res?.success) {
        setInviteCode("");
        await refetchLinks();
      } else {
        setErrorMsg(res?.error || dict.parent.invalidCode);
      }
    } catch (err: any) {
      setErrorMsg(err.message || dict.parent.linkFailed);
    } finally {
      setLinking(false);
    }
  };

  const approvedLinks = (links || []).filter((l: any) => l.status === "approved" && l.student_id);
  const pendingLinks = (links || []).filter(
    (l: any) => l.parent_id === user?.id && l.status === "pending" && l.student_id,
  );
  const activeStudentId = selectedStudentId || approvedLinks[0]?.student_id;
  const activeLinkApproved = approvedLinks.some((link: any) => link.student_id === activeStudentId);

  // The link list is refreshed periodically; hide cached overview data as soon as consent is revoked.
  const {
    data: parentOverview,
    isLoading: overviewLoading,
    isError: overviewError,
    refetch: refetchOverview,
  } = useQuery({
    queryKey: ["parent-student-overview", activeStudentId],
    enabled: !!activeStudentId && activeLinkApproved && profile?.role === "parent",
    queryFn: async () => {
      const result = await getParentStudentOverviewFn({ data: { studentId: activeStudentId! } });
      if (!result.success) throw new Error(result.error);
      return result.data;
    },
  });

  const studentProfile = activeLinkApproved ? parentOverview?.profile : undefined;
  const studentAction = activeLinkApproved ? parentOverview?.action : undefined;
  const studentHypotheses = activeLinkApproved ? parentOverview?.hypotheses ?? [] : [];
  const studentPortfolio = activeLinkApproved ? parentOverview?.portfolio ?? [] : [];

  return (
    <div className="min-h-screen pb-24 md:pb-0 bg-background">
      <Navbar />
      <main className="mx-auto max-w-6xl px-5 py-8 md:px-6 md:py-10">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="text-xs font-semibold uppercase tracking-widest text-navy/50">
              {dict.parent.k}
            </div>
            <h1 className="mt-1 font-display text-3xl md:text-5xl text-navy">
              {dict.parent.title}
            </h1>
            <p className="mt-2 text-sm text-navy/60 max-w-2xl">
              {dict.parent.sub}
            </p>
          </div>
        </div>

        {/* Link Student by Code Form */}
        <div className="mt-8 rounded-3xl border border-navy/10 bg-white p-6 shadow-sm">
          <h2 className="font-display text-xl text-navy">
            {dict.parent.linkTitle}
          </h2>
          <p className="mt-1 text-xs text-navy/60">
            {dict.parent.linkHint}
          </p>
          <form onSubmit={handleLinkStudent} className="mt-4 flex flex-wrap gap-2 max-w-md">
            <input
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
              placeholder={dict.parent.codePlaceholder}
              className="min-h-[44px] flex-1 rounded-xl border border-navy/20 bg-white px-4 py-2 text-sm font-mono uppercase tracking-wider outline-none focus:border-navy"
            />
            <button
              type="submit"
              disabled={linking || !inviteCode.trim()}
              className="rounded-xl bg-navy px-5 py-2 text-sm font-semibold text-ivory hover:bg-navy/90 disabled:opacity-50"
            >
              {linking ? dict.parent.linking : dict.parent.linkStudent}
            </button>
          </form>
          {errorMsg && <p className="mt-2 text-xs text-destructive">{errorMsg}</p>}
        </div>

        {pendingLinks.length > 0 && (
          <div className="mt-6 rounded-3xl border border-gold/30 bg-white p-5 md:p-6">
            <h2 className="font-display text-lg text-navy">{dict.parent.pendingApproval}</h2>
            <p className="mt-1 text-xs leading-relaxed text-navy/60">{dict.parent.pendingApprovalHint}</p>
          </div>
        )}

        {/* Linked Student High-Level Overview */}
        {approvedLinks.length > 0 && activeStudentId && (
          <div className="mt-8 space-y-6">
            {overviewLoading && (
              <p role="status" className="rounded-xl border border-navy/10 bg-white px-4 py-3 text-sm text-navy/65">
                {dict.parent.overviewLoading}
              </p>
            )}
            {overviewError && (
              <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                <span>{dict.parent.overviewLoadError}</span>
                <button
                  type="button"
                  onClick={() => void refetchOverview()}
                  className="min-h-[40px] rounded-lg border border-current/20 px-3 py-1.5 font-semibold hover:bg-white/60"
                >
                  {dict.parent.overviewRetry}
                </button>
              </div>
            )}
            {/* Multi-student selector if parent has >1 linked students */}
            {approvedLinks.length > 1 && (
              <div className="flex gap-2">
                {approvedLinks.map((l: any, idx: number) => (
                  <button
                    key={l.id}
                    onClick={() => setSelectedStudentId(l.student_id)}
                    className={`rounded-full px-4 py-1.5 text-xs font-semibold ${
                      activeStudentId === l.student_id
                        ? "bg-navy text-ivory"
                        : "bg-white border border-navy/10 text-navy"
                    }`}
                  >
                    {dict.parent.student} #{idx + 1}
                  </button>
                ))}
              </div>
            )}

            <div className="grid gap-6 md:grid-cols-3">
              {/* {dict.parent.studentProfile} Card */}
              <div className="rounded-3xl border border-navy/10 bg-white p-6">
                <div className="text-xs uppercase tracking-wider text-navy/50 font-semibold">
                  {dict.parent.studentProfile}
                </div>
                <h3 className="mt-2 font-display text-2xl text-navy">
                  {studentProfile?.name || dict.parent.student}
                </h3>
                <div className="mt-1 text-xs text-navy/60">
                  {studentProfile?.country} {studentProfile?.city ? `· ${studentProfile.city}` : ""}{" "}
                  · {dict.profile.fields.grade}: {studentProfile?.grade || "—"}
                </div>
                {studentProfile?.mini_bio && (
                  <div className="mt-4 rounded-xl bg-ivory p-3 text-xs italic text-navy/80">
                    "{studentProfile.mini_bio}"
                  </div>
                )}
                <div className="mt-4 border-t border-navy/5 pt-3">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-growth">
                    ✓ {dict.parent.minorPrivacy}
                  </div>
                  <p className="mt-1 text-[11px] text-navy/60">
                    {dict.parent.privacyNote}
                  </p>
                </div>
              </div>

              {/* Leading Direction Hypotheses */}
              <div className="rounded-3xl border border-navy/10 bg-gradient-to-br from-navy to-[#1d3a72] p-6 text-ivory md:col-span-2">
                <div className="text-xs uppercase tracking-wider text-ivory/60 font-semibold">
                  {dict.parent.hypotheses}
                </div>
                {studentHypotheses && studentHypotheses.length > 0 ? (
                  <div className="mt-3 space-y-3">
                    {studentHypotheses.slice(0, 2).map((h: any, i: number) => (
                      <div key={h.id || i} className="rounded-2xl bg-white/10 p-4">
                        <div className="font-display text-lg text-gold">{h.direction_name}</div>
                        <p className="mt-1 text-xs text-ivory/80 leading-relaxed">
                          {h.why_it_appeared}
                        </p>
                        {h.next_experiment && (
                          <div className="mt-2 text-xs text-ivory/90">
                            <b>{dict.parent.currentExperiment}:</b> {h.next_experiment}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : !overviewLoading && !overviewError ? (
                  <p className="mt-4 text-sm text-ivory/70">
                    {dict.parent.interviewPending}
                  </p>
                ) : null}
              </div>
            </div>

            {/* Current Primary Next Action */}
            <div className="rounded-3xl border border-navy/10 bg-white p-6 shadow-sm">
              <div className="text-xs uppercase tracking-wider text-navy/50 font-semibold">
                {dict.parent.nextAction} ({dict.parent.engine})
              </div>
              {studentAction ? (
                <div className="mt-3">
                  <div className="font-display text-xl text-navy">{studentAction.action}</div>
                  <p className="mt-1 text-xs text-navy/70 leading-relaxed">
                    {studentAction.why_it_matters}
                  </p>
                  <div className="mt-2 text-xs text-growth font-medium">
                    {dict.parent.expectedOutcome}: {studentAction.expected_outcome}
                  </div>
                </div>
              ) : !overviewLoading && !overviewError ? (
                <p className="mt-2 text-xs text-navy/60">{dict.parent.noAction}</p>
              ) : null}
            </div>

            {/* Portfolio Highlights */}
            <div className="rounded-3xl border border-navy/10 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="text-xs uppercase tracking-wider text-navy/50 font-semibold">
                  {dict.parent.portfolio} ({studentPortfolio?.length || 0} {dict.parent.items})
                </div>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 md:grid-cols-3">
                {(studentPortfolio || []).map((item: any) => (
                  <div key={item.id} className="rounded-2xl bg-ivory p-4">
                    <span className="text-[10px] uppercase tracking-wider text-navy/50 font-semibold">
                      {item.section}
                    </span>
                    <div className="font-semibold text-navy mt-1 text-sm">{item.title}</div>
                    {item.description && (
                      <p className="mt-1 text-xs text-navy/70 line-clamp-2">{item.description}</p>
                    )}
                  </div>
                ))}
                {(studentPortfolio || []).length === 0 && !overviewLoading && !overviewError && (
                  <div className="text-xs text-navy/50 italic col-span-full">
                    {dict.parent.noEvidence}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
