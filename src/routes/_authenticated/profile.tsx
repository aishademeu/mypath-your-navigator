import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import {
  useSession,
  useProfile,
  useOnboarding,
  useSaveOnboarding,
  usePortfolio,
  useUpdateProfile,
  useAddPortfolio,
  useRemovePortfolio,
  useUpdatePortfolio,
  useSavedOpportunities,
  useOpportunities,
  type PortfolioRow,
} from "@/lib/supabase-hooks";
import { formatDate } from "@/lib/format";
import { useI18n, LANGS, type Lang } from "@/lib/i18n";
import { usePro } from "@/lib/pro";
import { INTERESTS, OPPORTUNITY_TYPES, GOALS } from "@/lib/onboarding-options";
import { polishPortfolioFn, generateParentInviteFn, getPendingParentRequestsFn, respondToParentLinkFn, revokeParentLinkFn } from "@/lib/server-functions";

export const Route = createFileRoute("/_authenticated/profile")({ component: ProfilePage });

type SectionKey =
  "about" | "story" | "projects" | "research" | "leadership" | "achievements" | "skills";
const SECTION_KEYS: SectionKey[] = [
  "about",
  "story",
  "projects",
  "research",
  "leadership",
  "achievements",
  "skills",
];

function ProfilePage() {
  const { user } = useSession();
  const { data: profile } = useProfile(user);
  const { data: onboarding } = useOnboarding(user);
  const savePreferences = useSaveOnboarding(user?.id);
  const { data: portfolio } = usePortfolio(user);
  const { data: saved } = useSavedOpportunities(user);
  const { data: parentAccess = { requests: [], approvedParents: [] }, refetch: refetchParentRequests } = useQuery({
    queryKey: ["pending-parent-requests", user?.id],
    enabled: !!user?.id,
    queryFn: async () => await getPendingParentRequestsFn(),
  });
  const updateProfile = useUpdateProfile(user?.id);
  const addItem = useAddPortfolio(user?.id);
  const remove = useRemovePortfolio(user?.id);
  const update = useUpdatePortfolio(user?.id);
  const { dict, lang, setLang } = useI18n();
  const { data: opportunities } = useOpportunities(lang);
  const { isPro } = usePro();

  const [preview, setPreview] = useState(false);
  const [editing, setEditing] = useState<PortfolioRow | null>(null);
  const [adding, setAdding] = useState<string | null>(null);
  const [inviteCode, setInviteCode] = useState<string | null>(null);
  const [generatingCode, setGeneratingCode] = useState(false);
  const [miniBioEdit, setMiniBioEdit] = useState(false);
  const [miniBioDraft, setMiniBioDraft] = useState("");
  const [editingPreferences, setEditingPreferences] = useState(false);
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const [selectedOpportunityTypes, setSelectedOpportunityTypes] = useState<string[]>([]);
  const [selectedGoals, setSelectedGoals] = useState<string[]>([]);
  const [preferencesNotice, setPreferencesNotice] = useState<string | null>(null);
  const [preferencesError, setPreferencesError] = useState<string | null>(null);
  const [respondingToParentLinkId, setRespondingToParentLinkId] = useState<string | null>(null);
  const [parentLinkFeedback, setParentLinkFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!onboarding) return;
    const stored = onboarding.interests ?? [];
    const storedTypes = stored.filter((value) =>
      OPPORTUNITY_TYPES.includes(value as (typeof OPPORTUNITY_TYPES)[number]),
    );
    setSelectedInterests(stored.filter((value) => !storedTypes.includes(value)));
    setSelectedOpportunityTypes(storedTypes);
    setSelectedGoals(onboarding.goals ?? []);
  }, [onboarding]);

  const savedList = useMemo(() => {
    const ids = new Set((saved ?? []).map((s) => s.opportunity_id));
    return (opportunities ?? []).filter((o) => ids.has(o.id));
  }, [saved, opportunities]);

  if (!profile) {
    return (
      <div className="min-h-screen">
        <Navbar />
      </div>
    );
  }

  const handleGenerateParentInvite = async () => {
    setGeneratingCode(true);
    try {
      const res = await generateParentInviteFn();
      if (res?.inviteCode) setInviteCode(res.inviteCode);
    } catch (err) {
      console.error(err);
    } finally {
      setGeneratingCode(false);
    }
  };

  const pendingParentRequests = parentAccess.requests;
  const approvedParentConnections = parentAccess.approvedParents;

  const handleParentLinkResponse = async (linkId: string, decision: "approved" | "rejected") => {
    setRespondingToParentLinkId(linkId);
    setParentLinkFeedback(null);
    try {
      const result = await respondToParentLinkFn({ data: { linkId, decision } });
      if (!result?.success) throw new Error(result?.error || "Could not update parent access");
      await refetchParentRequests();
      setParentLinkFeedback(
        decision === "approved" ? dict.profile.parentLinkApproved : dict.profile.parentLinkRejected,
      );
    } catch {
      setParentLinkFeedback(dict.profile.parentLinkError);
    } finally {
      setRespondingToParentLinkId(null);
    }
  };

  const handleRevokeParentAccess = async (linkId: string) => {
    if (!window.confirm(dict.profile.revokeParentConfirm)) return;
    setRespondingToParentLinkId(linkId);
    setParentLinkFeedback(null);
    try {
      const result = await revokeParentLinkFn({ data: { linkId } });
      if (!result?.success) throw new Error(result?.error || "Could not revoke parent access");
      await refetchParentRequests();
      setParentLinkFeedback(dict.profile.parentAccessRevoked);
    } catch {
      setParentLinkFeedback(dict.profile.parentLinkError);
    } finally {
      setRespondingToParentLinkId(null);
    }
  };

  const handleSaveMiniBio = async () => {
    await updateProfile.mutateAsync({ mini_bio: miniBioDraft.trim() });
    setMiniBioEdit(false);
  };

  const handleSavePreferences = async () => {
    setPreferencesNotice(null);
    setPreferencesError(null);
    try {
      await savePreferences.mutateAsync({
        interests: [...new Set([...selectedInterests, ...selectedOpportunityTypes])],
        strengths: onboarding?.strengths ?? [],
        problems: onboarding?.problems ?? [],
        goals: selectedGoals,
        dream: onboarding?.dream ?? null,
        experience_level: onboarding?.experience_level ?? null,
        completed_at: onboarding?.completed_at ?? new Date().toISOString(),
      });
      setEditingPreferences(false);
      setPreferencesNotice(dict.profile.preferencesSaved);
    } catch {
      setPreferencesError(dict.profile.preferencesError);
    }
  };

  const resetPreferences = () => {
    const stored = onboarding?.interests ?? [];
    const storedTypes = stored.filter((value) =>
      OPPORTUNITY_TYPES.includes(value as (typeof OPPORTUNITY_TYPES)[number]),
    );
    setSelectedInterests(stored.filter((value) => !storedTypes.includes(value)));
    setSelectedOpportunityTypes(storedTypes);
    setSelectedGoals(onboarding?.goals ?? []);
    setEditingPreferences(false);
    setPreferencesError(null);
  };

  if (preview) {
    return (
      <div className="min-h-screen bg-ivory pb-24 md:pb-0">
        <Navbar />
        <main className="mx-auto max-w-4xl px-5 py-8 md:px-6 md:py-12">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs font-semibold uppercase tracking-widest text-navy/50">
              {dict.profile.publicPreview}
            </div>
            <button
              onClick={() => setPreview(false)}
              className="rounded-full border border-navy/15 px-4 py-2 text-sm"
            >
              {dict.profile.backToEditor}
            </button>
          </div>

          <div className="mt-6 overflow-hidden rounded-[2rem] border border-navy/10 bg-white shadow-xl">
            {/* Banner preview */}
            <div className="relative h-48 w-full overflow-hidden bg-gradient-to-r from-navy via-[#1b3565] to-lavender md:h-56">
              {profile.banner_url && (
                <img src={profile.banner_url} alt={dict.profile.bannerAlt} className="h-full w-full object-cover" />
              )}
            </div>

            {/* Avatar & Identity preview */}
            <div className="relative px-6 pb-8 sm:px-10">
              <div className="relative -mt-14 sm:-mt-16 z-10 flex h-24 w-24 sm:h-28 sm:w-28 items-center justify-center rounded-full border-4 border-white bg-gradient-to-br from-navy to-lavender font-display text-3xl text-ivory shadow-lg overflow-hidden">
                {profile.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt={dict.profile.avatarAlt}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  (profile.name ?? "M")[0]?.toUpperCase()
                )}
              </div>

              <div className="mt-4">
                <h1 className="font-display text-3xl md:text-4xl">
                  {profile.name ?? dict.profile.defaultName}
                </h1>
                <div className="mt-1 text-sm text-navy/60">
                  {profile.country ?? ""} {profile.city ? `· ${profile.city}` : ""} ·{" "}
                  {dict.profile.fields.age} {profile.age ?? "—"} · {dict.profile.fields.grade}{" "}
                  {profile.grade ?? "—"}
                </div>
                {profile.mini_bio && (
                  <p className="mt-3 max-w-2xl text-sm italic text-navy/80">"{profile.mini_bio}"</p>
                )}
              </div>

              {SECTION_KEYS.map((k) => {
                const list = (portfolio ?? []).filter((i) => i.section === k);
                if (list.length === 0) return null;
                return (
                  <section key={k} className="mt-8 border-t border-navy/5 pt-6">
                    <h2 className="font-display text-xl md:text-2xl">
                      {dict.profile.sections[k].label}
                    </h2>
                    <div className="mt-3 space-y-3">
                      {list.map((i) => (
                        <div key={i.id} className="rounded-2xl border border-navy/10 p-4">
                          <div className="font-semibold">{i.title}</div>
                          {i.description && (
                            <p className="mt-1 text-sm text-navy/70">{i.description}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  </section>
                );
              })}
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-24 md:pb-0">
      <Navbar />
      <main className="mx-auto max-w-6xl px-5 py-8 md:px-6 md:py-10">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="text-xs font-semibold uppercase tracking-widest text-navy/50">
              {dict.profile.kicker}
            </div>
            <h1 className="mt-2 font-display text-3xl md:text-5xl">{dict.profile.title}</h1>
          </div>
          <button
            onClick={() => setPreview(true)}
            className="min-h-[44px] rounded-full bg-navy px-5 py-2.5 text-sm font-semibold text-ivory"
          >
            {dict.profile.preview}
          </button>
        </div>

        {/* PROFILE HEADER: Robust Banner & Avatar Container Layout */}
        <section className="relative mt-6 overflow-hidden rounded-[2rem] border border-navy/10 bg-white shadow-sm">
          {/* Cover / Banner Area */}
          <div className="relative h-44 w-full overflow-hidden bg-gradient-to-r from-navy via-[#1b3565] to-lavender sm:h-56 md:h-64">
            {profile.banner_url ? (
              <img
                src={profile.banner_url}
                alt={dict.profile.bannerAlt}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-gold/30 via-lavender/20 to-navy" />
            )}
            <div className="absolute inset-0 bg-navy/10" />
          </div>

          {/* Identity Bar: Avatar sits cleanly above banner, z-10 with white ring border */}
          <div className="relative px-6 pb-6 pt-0 sm:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
              <div className="relative -mt-14 sm:-mt-18 z-10 flex-none">
                <div className="relative flex h-28 w-28 sm:h-36 sm:w-36 items-center justify-center rounded-full border-4 border-white bg-white shadow-md overflow-hidden">
                  {profile.avatar_url ? (
                    <img
                      src={profile.avatar_url}
                      alt={profile.name ?? dict.profile.avatarAlt}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-navy to-lavender font-display text-4xl text-ivory sm:text-5xl">
                      {(profile.name ?? "M")[0]?.toUpperCase()}
                    </div>
                  )}
                </div>
              </div>

              {/* Pro status badge & parent invite trigger */}
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${isPro ? "bg-gradient-to-r from-gold to-lavender text-navy" : "bg-navy/5 text-navy/70"}`}
                >
                  {isPro ? "✦ " + dict.profile.proMember : dict.profile.freePlan}
                </span>
                {!isPro && (
                  <Link
                    to="/pricing"
                    className="text-xs font-semibold text-growth underline underline-offset-4"
                  >
                    {dict.profile.upgradePro}
                  </Link>
                )}
              </div>
            </div>

            {/* Student Name & Essentials */}
            <div className="mt-4">
              <h2 className="font-display text-2xl md:text-3xl text-navy">
                {profile.name ?? "MyPath Student"}
              </h2>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-navy/60">
                {profile.country && <span>📍 {profile.country}</span>}
                {profile.city && <span>· {profile.city}</span>}
                {profile.age && (
                  <span>
                    · {profile.age} {dict.profile.fields.age}
                  </span>
                )}
                {profile.grade && (
                  <span>
                    · {dict.profile.fields.grade} {profile.grade}
                  </span>
                )}
                {profile.school && <span>· {profile.school}</span>}
              </div>
            </div>

            {/* MINI BIO SECTION: Concise, user-owned, editable */}
            <div className="mt-5 rounded-2xl border border-navy/10 bg-ivory/70 p-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-navy/60">
                  {dict.profile.miniBio}
                </span>
                {!miniBioEdit && (
                  <button
                    onClick={() => {
                      setMiniBioDraft(profile.mini_bio ?? "");
                      setMiniBioEdit(true);
                    }}
                    className="text-xs font-semibold text-navy underline hover:text-growth"
                  >
                    {dict.common.edit}
                  </button>
                )}
              </div>

              {miniBioEdit ? (
                <div className="mt-2 space-y-2">
                  <textarea
                    value={miniBioDraft}
                    onChange={(e) => setMiniBioDraft(e.target.value)}
                    maxLength={300}
                    rows={2}
                    placeholder={dict.profile.miniBioPlaceholder}
                    className="w-full rounded-xl border border-navy/20 bg-white p-3 text-sm outline-none focus:border-navy"
                  />
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-navy/40">{miniBioDraft.length}/300</span>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setMiniBioEdit(false)}
                        className="rounded-full border border-navy/15 px-3 py-1 text-xs"
                      >
                        {dict.common.cancel}
                      </button>
                      <button
                        onClick={handleSaveMiniBio}
                        className="rounded-full bg-navy px-3 py-1 text-xs font-semibold text-ivory"
                      >
                        {dict.common.save}
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="mt-1.5 text-sm leading-relaxed text-navy/80">
                  {profile.mini_bio ? (
                    profile.mini_bio
                  ) : (
                    <span className="italic text-navy/40">
                      {dict.profile.miniBioHint}
                    </span>
                  )}
                </p>
              )}
            </div>
          </div>
        </section>

        {/* Parent Link Account Section */}
        <section className="mt-6 rounded-3xl border border-navy/10 bg-white p-5 md:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg md:text-xl text-navy">
                {dict.profile.inviteParent}
              </h2>
              <p className="mt-1 text-xs text-navy/60">
                {dict.profile.inviteParentHint}
              </p>
            </div>
            <div>
              {inviteCode ? (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 rounded-2xl bg-lavender/20 px-4 py-2">
                  <span className="text-xs text-navy/70">{dict.profile.code}:</span>
                  <span className="font-mono text-sm font-bold tracking-wider text-navy">
                    {inviteCode}
                  </span>
                </div>
                  <p className="max-w-xs text-right text-[11px] leading-relaxed text-navy/55">
                    {dict.profile.inviteExpiryNote}
                  </p>
                </div>
              ) : (
                <button
                  disabled={generatingCode}
                  onClick={handleGenerateParentInvite}
                  className="rounded-full bg-navy px-4 py-2 text-xs font-semibold text-ivory hover:bg-navy/90"
                >
                  {generatingCode ? dict.profile.generating : dict.profile.createCode}
                </button>
              )}
            </div>
          </div>
        </section>

          {approvedParentConnections.length > 0 && (
            <div className="mt-4 rounded-2xl border border-navy/10 bg-white p-4">
              <h3 className="text-sm font-semibold text-navy">{dict.profile.connectedParents}</h3>
              <div className="mt-3 space-y-2">
                {approvedParentConnections.map((link: any) => (
                  <div key={link.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-ivory p-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-navy">{link.parentName || dict.profile.parentRequest}</p>
                      {link.parentEmail && <p className="mt-0.5 break-all text-xs text-navy/55">{link.parentEmail}</p>}
                    </div>
                    <button
                      type="button"
                      disabled={respondingToParentLinkId === link.id}
                      onClick={() => handleRevokeParentAccess(link.id)}
                      className="min-h-9 rounded-lg border border-destructive/25 px-3 text-xs font-semibold text-destructive disabled:opacity-50"
                    >
                      {dict.profile.revokeParentAccess}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {pendingParentRequests.length > 0 && (
            <div className="mt-4 rounded-2xl border border-gold/30 bg-ivory p-4">
              <h3 className="text-sm font-semibold text-navy">{dict.profile.pendingParentRequest}</h3>
              <p className="mt-1 text-xs leading-relaxed text-navy/65">{dict.profile.parentRequestHint}</p>
              <div className="mt-3 space-y-3">
                {pendingParentRequests.map((link: any) => (
                  <div key={link.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white p-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-navy">{link.parentName || dict.profile.parentRequest}</p>
                      {link.parentEmail && <p className="mt-0.5 break-all text-xs text-navy/55">{link.parentEmail}</p>}
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={respondingToParentLinkId === link.id}
                        onClick={() => handleParentLinkResponse(link.id, "rejected")}
                        className="min-h-9 rounded-lg border border-navy/15 px-3 text-xs font-semibold text-navy disabled:opacity-50"
                      >
                        {dict.profile.rejectParent}
                      </button>
                      <button
                        type="button"
                        disabled={respondingToParentLinkId === link.id}
                        onClick={() => handleParentLinkResponse(link.id, "approved")}
                        className="min-h-9 rounded-lg bg-navy px-3 text-xs font-semibold text-ivory disabled:opacity-50"
                      >
                        {respondingToParentLinkId === link.id ? dict.common.working : dict.profile.approveParent}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          {parentLinkFeedback && (
            <p className="mt-3 text-xs text-navy/70" role="status">{parentLinkFeedback}</p>
          )}
        {/* Recommendation preferences */}
        <section className="mt-6 rounded-3xl border border-navy/10 bg-white p-5 md:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-xl md:text-2xl text-navy">{dict.profile.preferencesTitle}</h2>
              <p className="mt-1 max-w-2xl text-xs text-navy/60">{dict.profile.preferencesSub}</p>
            </div>
            {!editingPreferences && (
              <button
                type="button"
                onClick={() => {
                  setPreferencesNotice(null);
                  setPreferencesError(null);
                  setEditingPreferences(true);
                }}
                className="rounded-full border border-navy/15 px-4 py-2 text-xs font-semibold text-navy hover:bg-navy/5"
              >
                {dict.profile.editPreferences}
              </button>
            )}
          </div>

          {editingPreferences ? (
            <div className="mt-5 space-y-5">
              <div>
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-navy/55">{dict.profile.topics}</h3>
                <div className="flex flex-wrap gap-2">
                  {INTERESTS.map((option) => {
                    const active = selectedInterests.includes(option);
                    return (
                      <button
                        key={option}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setSelectedInterests((current) => active ? current.filter((item) => item !== option) : [...current, option])}
                        className={active ? "min-h-9 rounded-xl border border-navy bg-navy px-3 py-2 text-xs font-medium text-ivory" : "min-h-9 rounded-xl border border-navy/15 bg-white px-3 py-2 text-xs font-medium text-navy hover:bg-navy/5"}
                      >
                        {dict.onboarding.optionLabels[option as keyof typeof dict.onboarding.optionLabels] ?? option}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-navy/55">{dict.profile.opportunityTypes}</h3>
                <div className="flex flex-wrap gap-2">
                  {OPPORTUNITY_TYPES.map((option) => {
                    const active = selectedOpportunityTypes.includes(option);
                    return (
                      <button
                        key={option}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setSelectedOpportunityTypes((current) => active ? current.filter((item) => item !== option) : [...current, option])}
                        className={active ? "min-h-9 rounded-xl border border-navy bg-navy px-3 py-2 text-xs font-medium text-ivory" : "min-h-9 rounded-xl border border-navy/15 bg-white px-3 py-2 text-xs font-medium text-navy hover:bg-navy/5"}
                      >
                        {dict.onboarding.optionLabels[option as keyof typeof dict.onboarding.optionLabels] ?? option}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-navy/55">{dict.profile.goals}</h3>
                <div className="flex flex-wrap gap-2">
                  {GOALS.map((option) => {
                    const active = selectedGoals.includes(option);
                    return (
                      <button
                        key={option}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setSelectedGoals((current) => active ? current.filter((item) => item !== option) : [...current, option])}
                        className={active ? "min-h-9 rounded-xl border border-navy bg-navy px-3 py-2 text-xs font-medium text-ivory" : "min-h-9 rounded-xl border border-navy/15 bg-white px-3 py-2 text-xs font-medium text-navy hover:bg-navy/5"}
                      >
                        {dict.onboarding.optionLabels[option as keyof typeof dict.onboarding.optionLabels] ?? option}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="flex flex-wrap justify-end gap-2 border-t border-navy/10 pt-4">
                <button
                  type="button"
                  onClick={resetPreferences}
                  className="rounded-full border border-navy/15 px-4 py-2 text-xs font-semibold text-navy"
                >
                  {dict.profile.cancelPreferences}
                </button>
                <button
                  type="button"
                  onClick={handleSavePreferences}
                  disabled={savePreferences.isPending}
                  className="rounded-full bg-navy px-4 py-2 text-xs font-semibold text-ivory disabled:opacity-60"
                >
                  {savePreferences.isPending ? dict.profile.savingPreferences : dict.profile.savePreferences}
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-5 space-y-4">
              {[
                { title: dict.profile.topics, items: selectedInterests },
                { title: dict.profile.opportunityTypes, items: selectedOpportunityTypes },
                { title: dict.profile.goals, items: selectedGoals },
              ].map((group) => (
                <div key={group.title}>
                  <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-navy/45">{group.title}</h3>
                  <div className="flex flex-wrap gap-2">
                    {group.items.length ? group.items.map((item) => (
                      <span key={item} className="rounded-full bg-ivory px-3 py-1.5 text-xs font-medium text-navy/75">
                        {dict.onboarding.optionLabels[item as keyof typeof dict.onboarding.optionLabels] ?? item}
                      </span>
                    )) : <span className="text-xs italic text-navy/40">{dict.profile.emptySection}</span>}
                  </div>
                </div>
              ))}
            </div>
          )}
          {preferencesNotice && <p role="status" className="mt-4 text-xs font-semibold text-growth">{preferencesNotice}</p>}
          {preferencesError && <p role="alert" className="mt-4 text-xs font-semibold text-destructive">{preferencesError}</p>}
        </section>

        {/* Identity Details */}
        <section className="mt-6 rounded-3xl border border-navy/10 bg-white p-5 md:p-6">
          <h2 className="font-display text-xl md:text-2xl">{dict.profile.whoIAm}</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <Editable
              label={dict.profile.fields.fullName}
              value={profile.name ?? ""}
              onSave={(v) => updateProfile.mutate({ name: v })}
            />
            <Editable
              label={dict.profile.fields.country}
              value={profile.country ?? ""}
              onSave={(v) => updateProfile.mutate({ country: v })}
            />
            <Editable
              label={dict.profile.fields.city}
              value={profile.city ?? ""}
              onSave={(v) => updateProfile.mutate({ city: v })}
            />
            <Editable
              label={dict.profile.fields.school}
              value={profile.school ?? ""}
              onSave={(v) => updateProfile.mutate({ school: v })}
            />
            <Editable
              label={dict.profile.fields.age}
              value={String(profile.age ?? "")}
              onSave={(v) => updateProfile.mutate({ age: parseInt(v, 10) || null })}
            />
            <Editable
              label={dict.profile.fields.grade}
              value={profile.grade ?? ""}
              onSave={(v) => updateProfile.mutate({ grade: v })}
            />
          </div>
        </section>

        {/* Language Preferences */}
        <section className="mt-6 rounded-3xl border border-navy/10 bg-white p-5 md:p-6">
          <h2 className="font-display text-xl md:text-2xl">{dict.profile.languageTitle}</h2>
          <div className="mt-4 grid gap-2 sm:grid-cols-3">
            {LANGS.map((l) => {
              const active = l.code === lang;
              return (
                <button
                  key={l.code}
                  onClick={() => {
                    setLang(l.code as Lang);
                    updateProfile.mutate({ language: l.code });
                  }}
                  className={`flex min-h-[52px] items-center gap-3 rounded-2xl border px-4 py-2.5 text-left transition ${active ? "border-navy bg-navy/5" : "border-navy/10 bg-white hover:border-navy/40"}`}
                >
                  <span className="text-xl">{l.flag}</span>
                  <span>
                    <span className="block text-sm font-semibold">{l.native}</span>
                    <span className="block text-[10px] text-navy/50">{l.label}</span>
                  </span>
                  {active && <span className="ml-auto text-xs font-semibold text-growth">✓</span>}
                </button>
              );
            })}
          </div>
        </section>

        {/* Portfolio with AI Polishing */}
        <section className="mt-10">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="font-display text-2xl md:text-3xl">{dict.profile.portfolio}</h2>
              <p className="text-xs text-navy/60">
                {dict.profile.portfolioProof}
              </p>
            </div>
          </div>
          <div className="mt-5 grid gap-4 md:mt-6 md:grid-cols-2 md:gap-5">
            {SECTION_KEYS.map((k) => {
              const s = dict.profile.sections[k];
              const list = (portfolio ?? []).filter((i) => i.section === k);
              return (
                <section key={k} className="rounded-3xl border border-navy/10 bg-white p-5 md:p-6">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-display text-lg md:text-xl">{s.label}</h3>
                      <div className="text-xs text-navy/60">{s.hint}</div>
                    </div>
                    <button
                      onClick={() => setAdding(k)}
                      className="min-h-[36px] flex-none rounded-full bg-navy/5 px-3 py-1.5 text-xs font-semibold hover:bg-navy/10"
                    >
                      + {dict.common.add}
                    </button>
                  </div>
                  <div className="mt-4 space-y-2">
                    {list.length === 0 && (
                      <div className="rounded-2xl border border-dashed border-navy/15 p-4 text-sm text-navy/50">
                        {dict.profile.emptySection}
                      </div>
                    )}
                    {list.map((i) => (
                      <div key={i.id} className="rounded-2xl bg-ivory p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="font-semibold text-navy">{i.title}</div>
                            {i.description && (
                              <p className="mt-1 text-sm text-navy/70 leading-relaxed">
                                {i.description}
                              </p>
                            )}
                          </div>
                          <div className="flex flex-none gap-1">
                            <button
                              onClick={() => setEditing(i)}
                              className="rounded-full bg-white px-2.5 py-1 text-xs font-medium text-navy/80 hover:bg-navy/5"
                            >
                              {dict.common.edit}
                            </button>
                            <button
                              onClick={() => remove.mutate(i.id)}
                              className="rounded-full bg-white px-2.5 py-1 text-xs text-destructive hover:bg-destructive/10"
                            >
                              {dict.common.delete}
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        </section>

        {savedList.length > 0 && (
          <section className="mt-10 rounded-3xl border border-navy/10 bg-white p-5 md:p-6">
            <h2 className="font-display text-xl md:text-2xl">{dict.profile.savedOpps}</h2>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {savedList.map((o) => (
                <Link
                  key={o.id}
                  to="/apply-guide/$id"
                  params={{ id: o.id }}
                  className="rounded-2xl bg-ivory p-4 hover:bg-lavender/20 transition"
                >
                  <div className="text-[11px] text-navy/60">{dict.categories[o.category]}</div>
                  <div className="font-semibold">{o.title}</div>
                  <div className="text-xs text-navy/60">
                    {dict.dashboard.deadline} · {formatDate(o.deadline, lang)}
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>

      {(adding || editing) && (
        <ItemDialog
          initial={editing ?? { section: adding!, title: "", description: "" }}
          lang={lang}
          onClose={() => {
            setAdding(null);
            setEditing(null);
          }}
          onSave={(v) => {
            if (editing)
              update.mutate({
                id: editing.id,
                patch: { title: v.title, description: v.description },
              });
            else addItem.mutate({ section: v.section, title: v.title, description: v.description });
            setAdding(null);
            setEditing(null);
          }}
        />
      )}

      <Footer />
    </div>
  );
}

function Editable({
  label,
  value,
  onSave,
}: {
  label: string;
  value: string;
  onSave: (v: string) => void;
}) {
  const { dict } = useI18n();
  const [editing, setEditing] = useState(false);
  const [v, setV] = useState(value);
  if (!editing) {
    return (
      <div>
        <div className="text-[11px] font-semibold uppercase tracking-wider text-navy/60">
          {label}
        </div>
        <div className="mt-1 flex items-start justify-between gap-2">
          <div className="text-sm text-navy/80 whitespace-pre-line">
            {value || <span className="text-navy/40">{dict.common.notSet}</span>}
          </div>
          <button
            onClick={() => {
              setV(value);
              setEditing(true);
            }}
            className="text-xs font-medium underline"
          >
            {dict.common.edit}
          </button>
        </div>
      </div>
    );
  }
  return (
    <div>
      <div className="text-[11px] font-semibold uppercase tracking-wider text-navy/60">{label}</div>
      <input
        value={v}
        onChange={(e) => setV(e.target.value)}
        className="mt-1 min-h-[40px] w-full rounded-xl border border-navy/15 bg-white px-3 py-2 text-sm outline-none focus:border-navy"
      />
      <div className="mt-2 flex gap-2">
        <button
          onClick={() => {
            onSave(v);
            setEditing(false);
          }}
          className="rounded-full bg-navy px-3 py-1 text-xs font-semibold text-ivory"
        >
          {dict.common.save}
        </button>
        <button
          onClick={() => setEditing(false)}
          className="rounded-full border border-navy/15 px-3 py-1 text-xs"
        >
          {dict.common.cancel}
        </button>
      </div>
    </div>
  );
}

function ItemDialog({
  initial,
  lang,
  onClose,
  onSave,
}: {
  initial: { section: string; title: string; description?: string | null };
  lang: string;
  onClose: () => void;
  onSave: (v: { section: string; title: string; description: string }) => void;
}) {
  const { dict } = useI18n();
  const [title, setTitle] = useState(initial.title ?? "");
  const [description, setDescription] = useState(initial.description ?? "");
  const [polishing, setPolishing] = useState(false);
  const [skills, setSkills] = useState<string[]>([]);
  const [missingInfoPrompt, setMissingInfoPrompt] = useState<string | null>(null);

  const sectionLabel =
    (dict.profile.sections as Record<string, { label: string }>)[initial.section]?.label ??
    initial.section;

  const handleAIPolish = async () => {
    if (!description.trim()) return;
    setPolishing(true);
    setMissingInfoPrompt(null);
    try {
      const res = await (polishPortfolioFn as any)({
        data: {
          title,
          section: initial.section,
          rawDescription: description,
          lang,
        },
      });
      if (res.polishedTitle) setTitle(res.polishedTitle);
      if (res.polishedDescription) setDescription(res.polishedDescription);
      if (res.demonstratedSkills) setSkills(res.demonstratedSkills);
      if (res.missingInformationPrompt) setMissingInfoPrompt(res.missingInformationPrompt);
    } catch (err) {
      console.error(err);
    } finally {
      setPolishing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy/40 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-display text-2xl">{sectionLabel}</h3>
          <button
            type="button"
            disabled={polishing || !description.trim()}
            onClick={handleAIPolish}
            className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-gold/30 to-lavender/40 px-3 py-1 text-xs font-semibold text-navy hover:opacity-90 disabled:opacity-40"
          >
            ✦ {polishing ? dict.profile.polishing : dict.profile.aiPolish}
          </button>
        </div>

        <div className="mt-4 space-y-3">
          <label className="block">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-navy/60">
              {dict.profile.dialogTitle}
            </span>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-navy/15 bg-white px-3 py-2 text-sm outline-none focus:border-navy"
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-navy/60">
              {dict.profile.dialogDescription}
            </span>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              className="mt-1 w-full rounded-xl border border-navy/15 bg-white p-2 text-sm outline-none focus:border-navy"
            />
          </label>

          {skills.length > 0 && (
            <div className="rounded-xl bg-growth/10 p-3">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-growth">
                Demonstrated Competencies:
              </span>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {skills.map((s) => (
                  <span
                    key={s}
                    className="rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-navy"
                  >
                    ✓ {s}
                  </span>
                ))}
              </div>
            </div>
          )}

          {missingInfoPrompt && (
            <div className="rounded-xl bg-lavender/20 p-3 text-xs text-navy/80">
              💡 <b>{dict.profile.tip}:</b> {missingInfoPrompt}
            </div>
          )}
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button
            onClick={onClose}
            className="rounded-full border border-navy/15 px-4 py-2 text-sm"
          >
            {dict.common.cancel}
          </button>
          <button
            disabled={!title.trim()}
            onClick={() => onSave({ section: initial.section, title: title.trim(), description })}
            className="rounded-full bg-navy px-4 py-2 text-sm font-semibold text-ivory disabled:opacity-50"
          >
            {dict.common.save}
          </button>
        </div>
      </div>
    </div>
  );
}
