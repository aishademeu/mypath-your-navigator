import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { User, Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

// ---- Session ----
export function useSession() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
    });
    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  return { session, user: session?.user ?? null, loading };
}

// ---- Profile ----
export type ProfileRow = {
  id: string;
  name: string | null;
  email: string | null;
  age: number | null;
  grade: string | null;
  country: string | null;
  avatar_url: string | null;
  banner_url: string | null;
  mini_bio: string | null;
  about: string | null;
  curious_about: string | null;
  world_change: string | null;
  role: "student" | "parent" | "admin";
  school: string | null;
  city: string | null;
  language: string;
};

export function useProfile(user: User | null) {
  return useQuery({
    queryKey: ["profile", user?.id],
    enabled: !!user,
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();
      if (error) throw error;
      return data as ProfileRow | null;
    },
  });
}

export type ProfileUpdate = Partial<Omit<ProfileRow, "id" | "role" | "email">>;

export function useUpdateProfile(userId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (patch: ProfileUpdate) => {
      if (!userId) throw new Error("No user");
      const { error } = await supabase
        .from("profiles")
        .update({ ...patch, updated_at: new Date().toISOString() })
        .eq("id", userId);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["profile", userId] }),
  });
}

// ---- Onboarding ----
export type OnboardingRow = {
  user_id: string;
  interests: string[];
  strengths: string[];
  problems: string[];
  goals: string[];
  dream: string | null;
  experience_level: string | null;
  completed_at: string | null;
};

export function useOnboarding(user: User | null) {
  return useQuery({
    queryKey: ["onboarding", user?.id],
    enabled: !!user,
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase
        .from("onboarding")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();
      if (error) throw error;
      return data as OnboardingRow | null;
    },
  });
}

export function useSaveOnboarding(userId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (
      row: Omit<OnboardingRow, "user_id" | "completed_at"> & { completed_at?: string | null },
    ) => {
      if (!userId) throw new Error("No user");
      const payload = { ...row, user_id: userId, updated_at: new Date().toISOString() };
      const { error } = await supabase
        .from("onboarding")
        .upsert(payload, { onConflict: "user_id" });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["onboarding", userId] }),
  });
}

// ---- Portfolio ----
export type PortfolioRow = {
  id: string;
  user_id: string;
  section: string;
  title: string;
  description: string | null;
  date: string | null;
  organization?: string | null;
  link?: string | null;
  created_at: string;
};

export type EvidenceRow = {
  id: string;
  user_id: string;
  item_id: string | null;
  kind: string;
  storage_path_or_url: string;
  title: string;
  trust_level: string;
  is_public: boolean;
  file_size_bytes: number | null;
  mime_type: string | null;
  created_at: string;
};

export function useEvidence(user: User | null) {
  return useQuery({
    queryKey: ["portfolio-evidence", user?.id],
    enabled: !!user,
    queryFn: async () => {
      if (!user) return [] as EvidenceRow[];
      const { data, error } = await (supabase as any)
        .from("evidence")
        .select("id, user_id, item_id, kind, storage_path_or_url, title, trust_level, is_public, file_size_bytes, mime_type, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as EvidenceRow[];
    },
  });
}

export function usePortfolio(user: User | null) {
  return useQuery({
    queryKey: ["portfolio", user?.id],
    enabled: !!user,
    queryFn: async () => {
      if (!user) return [] as PortfolioRow[];
      const { data, error } = await supabase
        .from("portfolio_items")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []).map((row: any) => ({
        ...row,
        // The database stores portfolio links in the text[] "links" column.
        // Keep the current UI contract as a single optional link.
        link: Array.isArray(row.links) ? row.links[0] ?? null : null,
      })) as PortfolioRow[];
    },
  });
}

export function useAddPortfolio(userId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      section: string;
      title: string;
      description?: string;
      date?: string | null;
      organization?: string;
      link?: string;
    }) => {
      if (!userId) throw new Error("No user");
      const { link, ...fields } = input;
      const { error } = await (supabase as any)
        .from("portfolio_items")
        .insert({ user_id: userId, ...fields, links: link ? [link] : [] });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["portfolio", userId] }),
  });
}

export function useUpdatePortfolio(userId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (params: {
      id: string;
      patch?: Partial<PortfolioRow>;
      [key: string]: any;
    }) => {
      const { id, patch, ...rest } = params;
      const updateData = patch || rest;
      const { link, ...fields } = updateData as Record<string, any>;
      if (!userId) throw new Error("No user");
      const payload = {
        ...fields,
        ...(link !== undefined ? { links: link ? [link] : [] } : {}),
      };
      const { error } = await (supabase as any)
        .from("portfolio_items")
        .update(payload)
        .eq("id", id)
        .eq("user_id", userId);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["portfolio", userId] }),
  });
}

export function useRemovePortfolio(userId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      if (!userId) throw new Error("No user");
      const { error } = await supabase
        .from("portfolio_items")
        .delete()
        .eq("id", id)
        .eq("user_id", userId);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["portfolio", userId] }),
  });
}

export const useAddPortfolioItem = useAddPortfolio;
export const useUpdatePortfolioItem = useUpdatePortfolio;
export const useDeletePortfolioItem = useRemovePortfolio;

// ---- Saved opportunities ----
export function useSavedOpportunities(user: User | null) {
  return useQuery({
    queryKey: ["saved-opps", user?.id],
    enabled: !!user,
    queryFn: async () => {
      if (!user) return [] as { opportunity_id: string; status: string }[];
      const { data, error } = await supabase
        .from("saved_opportunities")
        .select("opportunity_id, status")
        .eq("user_id", user.id);
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useToggleSaved(userId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      opportunityId,
      currentlySaved,
    }: {
      opportunityId: string;
      currentlySaved: boolean;
    }) => {
      if (!userId) throw new Error("No user");
      if (currentlySaved) {
        const { error } = await supabase
          .from("saved_opportunities")
          .delete()
          .eq("user_id", userId)
          .eq("opportunity_id", opportunityId);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("saved_opportunities")
          .insert({ user_id: userId, opportunity_id: opportunityId, status: "saved" });
        if (error) throw error;
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["saved-opps", userId] }),
  });
}

// ---- Application progress ----
export function useApplicationProgress(user: User | null, opportunityId: string) {
  return useQuery({
    queryKey: ["app-progress", user?.id, opportunityId],
    enabled: !!user,
    queryFn: async () => {
      if (!user) return [] as { step_key: string; completed: boolean }[];
      const { data, error } = await supabase
        .from("application_progress")
        .select("step_key, completed")
        .eq("user_id", user.id)
        .eq("opportunity_id", opportunityId);
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useToggleStep(userId: string | undefined, opportunityId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ stepKey, completed }: { stepKey: string; completed: boolean }) => {
      if (!userId) throw new Error("No user");
      const { error } = await supabase.from("application_progress").upsert(
        {
          user_id: userId,
          opportunity_id: opportunityId,
          step_key: stepKey,
          completed,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id,opportunity_id,step_key" },
      );
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["app-progress", userId, opportunityId] }),
  });
}

// ---- Chat ----
export type ChatRow = {
  id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
};

export function useChat(user: User | null) {
  return useQuery({
    queryKey: ["chat", user?.id],
    enabled: !!user,
    queryFn: async () => {
      if (!user) return [] as ChatRow[];
      const { data, error } = await supabase
        .from("chat_messages")
        .select("id, role, content, created_at")
        .eq("user_id", user.id)
        .order("created_at");
      if (error) throw error;
      return (data ?? []) as ChatRow[];
    },
  });
}

export function useAddChat(userId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { role: "user" | "assistant"; content: string }) => {
      if (!userId) throw new Error("No user");
      const { error } = await supabase.from("chat_messages").insert({ user_id: userId, ...input });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["chat", userId] }),
  });
}

// ---- Dynamic Opportunities ----
import { type Opportunity, type Category } from "@/lib/opportunities";
import { localizeOpportunities, type OpportunityLanguage } from "@/lib/opportunity-localization";

export function useOpportunities(language: OpportunityLanguage = "en") {
  return useQuery({
    queryKey: ["opportunities"],
    select: (opportunities) => localizeOpportunities(opportunities, language),
    queryFn: async () => {
      // The database is the source of truth for visibility and expiry. Do not
      // merge the static catalogue here: doing so would re-introduce records
      // that admins have expired, hidden, or sent for review.
      const today = new Date().toISOString().slice(0, 10);
      const { data, error } = await (supabase as any)
        .from("opportunities")
        .select("*")
        .eq("status", "approved")
        .or(`deadline_date.is.null,deadline_date.gte.${today}`)
        .order("deadline_date", { ascending: true, nullsFirst: false });

      if (error) throw error;

      const rows = data ?? [];
      return rows.map((row: any): Opportunity => {
        const rawCost = row.cost_type ?? row.cost ?? "free";
        const cost: Opportunity["cost"] =
          rawCost === "paid" ? "paid" : rawCost === "stipend" ? "stipend" : "free";
        const rawFormat = row.format ?? "online";
        const format: Opportunity["format"] =
          rawFormat === "offline" ? "in-person" : rawFormat === "in-person" ? "in-person" : rawFormat === "hybrid" ? "hybrid" : "online";

        return {
          id: String(row.id),
          localizationId: typeof row.slug === "string" ? row.slug : undefined,
          title: row.title,
          org: row.organization || row.org,
          category: (row.category || "Scholarships") as Category,
          description: row.description,
          deadline: row.deadline_date || row.deadline || "",
          minAge: row.min_age ?? undefined,
          maxAge: row.max_age ?? undefined,
          minGrade: row.min_grade ?? undefined,
          maxGrade: row.max_grade ?? undefined,
          countries: row.eligibility_countries?.length
            ? row.eligibility_countries
            : row.countries || "worldwide",
          cost,
          format,
          verified: row.verified === true,
          requirements: row.requirements_checklist?.en ?? row.requirements ?? [],
          tags: row.tags || [],
          fields: row.directions?.length ? row.directions : row.fields || [],
          url: row.official_url || row.url || undefined,
          sourceUrl:
            row.source_url ||
            (row.source_channel && row.source_message_id
              ? `https://t.me/${row.source_channel}/${row.source_message_id}`
              : row.url || undefined),
          sourceChannel: row.source_channel ? `@${row.source_channel}` : undefined,
        };
      });
    },
    staleTime: 1000 * 60 * 5,
  });
}

// ---- Career Hypotheses ----
export type CareerHypothesisRow = {
  id: string;
  user_id: string;
  direction_name: string;
  why_it_appeared: string;
  evidence: string[];
  relevant_strengths: string[];
  relevant_interests: string[];
  unknowns: string[];
  skills_to_explore: string[];
  next_experiment: string;
  status: "active" | "strengthened" | "weakened" | "explored" | "archived";
  version: number;
  created_at: string;
  updated_at: string;
};

export function useCareerHypotheses(userId: string | undefined) {
  return useQuery({
    queryKey: ["career-hypotheses", userId],
    enabled: !!userId,
    queryFn: async () => {
      if (!userId) return [] as CareerHypothesisRow[];
      const { data, error } = await (supabase as any)
        .from("career_hypotheses")
        .select("*")
        .eq("user_id", userId)
        .eq("status", "active")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as CareerHypothesisRow[];
    },
  });
}

// ---- My Path Actions ----
export type MyPathActionRow = {
  id: string;
  user_id: string;
  action: string;
  why_it_matters: string;
  expected_outcome: string;
  supporting_recommendation: string | null;
  status: "active" | "completed" | "skipped";
  created_at: string;
  completed_at: string | null;
};

export function useMyPathAction(userId: string | undefined) {
  return useQuery({
    queryKey: ["my-path-action", userId],
    enabled: !!userId,
    queryFn: async () => {
      if (!userId) return null as MyPathActionRow | null;
      const { data, error } = await (supabase as any)
        .from("my_path_actions")
        .select("*")
        .eq("user_id", userId)
        .eq("status", "active")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return data as MyPathActionRow | null;
    },
  });
}

export function useCompleteMyPathAction(userId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (actionId: string) => {
      if (!userId) throw new Error("No user");
      const { error } = await (supabase as any)
        .from("my_path_actions")
        .update({ status: "completed", completed_at: new Date().toISOString() })
        .eq("id", actionId);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["my-path-action", userId] }),
  });
}

// ---- Parent-Student Links ----
export function useParentStudentLinks(userId: string | undefined) {
  return useQuery({
    queryKey: ["parent-student-links", userId],
    enabled: !!userId,
    refetchInterval: 15_000,
    refetchOnWindowFocus: true,
    queryFn: async () => {
      if (!userId) return [];
      const { data, error } = await (supabase as any)
        .from("parent_student_links")
        .select("id,parent_id,student_id,status,created_at,updated_at")
        .or(`parent_id.eq.${userId},student_id.eq.${userId}`)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
}

// ---- Application Tasks ----
export type ApplicationTaskRow = {
  id: string;
  user_id: string;
  opportunity_id: string;
  title: string;
  completed: boolean;
  due_date: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export function useApplicationTasks(userId: string | undefined, opportunityId?: string) {
  return useQuery({
    queryKey: ["app-tasks", userId, opportunityId ?? "all"],
    enabled: !!userId,
    queryFn: async () => {
      if (!userId) return [] as ApplicationTaskRow[];
      let q = (supabase as any)
        .from("application_tasks")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: true });
      if (opportunityId) q = q.eq("opportunity_id", opportunityId);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as ApplicationTaskRow[];
    },
  });
}

export function useAddApplicationTask(userId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      opportunity_id: string;
      title: string;
      due_date?: string | null;
      notes?: string | null;
    }) => {
      if (!userId) throw new Error("No user");
      const { error } = await (supabase as any)
        .from("application_tasks")
        .insert({ user_id: userId, ...input });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["app-tasks", userId] }),
  });
}

export function useUpdateApplicationTask(userId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      title,
      due_date,
      notes,
    }: {
      id: string;
      title: string;
      due_date: string | null;
      notes: string | null;
    }) => {
      if (!userId) throw new Error("No user");
      const { error } = await (supabase as any)
        .from("application_tasks")
        .update({ title, due_date, notes, updated_at: new Date().toISOString() })
        .eq("id", id)
        .eq("user_id", userId);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["app-tasks", userId] }),
  });
}

export function useToggleApplicationTask(userId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, completed }: { id: string; completed: boolean }) => {
      if (!userId) throw new Error("No user");
      const { error } = await (supabase as any)
        .from("application_tasks")
        .update({ completed, updated_at: new Date().toISOString() })
        .eq("id", id)
        .eq("user_id", userId);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["app-tasks", userId] }),
  });
}

export function useDeleteApplicationTask(userId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      if (!userId) throw new Error("No user");
      const { error } = await (supabase as any)
        .from("application_tasks")
        .delete()
        .eq("id", id)
        .eq("user_id", userId);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["app-tasks", userId] }),
  });
}

// ---- Full Applications (saved_opportunities with all lifecycle statuses) ----
export type ApplicationRow = {
  id: string;
  user_id: string;
  opportunity_id: string;
  status: string;
  notes: string | null;
  created_at: string;
};

export function useApplications(user: User | null) {
  return useQuery({
    queryKey: ["applications", user?.id],
    enabled: !!user,
    queryFn: async () => {
      if (!user) return [] as ApplicationRow[];
      const { data, error } = await (supabase as any)
        .from("saved_opportunities")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as ApplicationRow[];
    },
  });
}

export function useUpdateApplicationStatus(userId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      opportunityId,
      status,
      notes,
    }: {
      opportunityId: string;
      status: string;
      notes?: string;
    }) => {
      if (!userId) throw new Error("No user");
      const patch: Record<string, string> = { status };
      if (notes !== undefined) patch.notes = notes;
      const { error } = await (supabase as any)
        .from("saved_opportunities")
        .update(patch)
        .eq("user_id", userId)
        .eq("opportunity_id", opportunityId);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["applications", userId] });
      qc.invalidateQueries({ queryKey: ["saved-opps", userId] });
    },
  });
}

export function useAddApplication(userId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      opportunityId,
      status = "saved",
    }: {
      opportunityId: string;
      status?: string;
    }) => {
      if (!userId) throw new Error("No user");
      const { error } = await (supabase as any)
        .from("saved_opportunities")
        .upsert(
          { user_id: userId, opportunity_id: opportunityId, status },
          { onConflict: "user_id,opportunity_id" },
        );
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["applications", userId] });
      qc.invalidateQueries({ queryKey: ["saved-opps", userId] });
    },
  });
}
