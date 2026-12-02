import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

async function getAccountRole(userId: string): Promise<string | null> {
  const { data, error } = await (supabaseAdmin as any)
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .maybeSingle();

  if (error) throw error;
  return data?.role ?? null;
}
import {
  runAdaptiveDiscoveryTurn,
  generateCareerHypotheses,
  type InterviewTurn,
} from "./discovery.server";
import { computePrimaryNextAction } from "./mypath-engine.server";
import { generateMentorResponse, type MentorMessage } from "./mentor.server";
import { polishPortfolioItem } from "./portfolio-assistant.server";
import {
  ingestTelegramPost,
  archiveExpiredOpportunities,
  type RawTelegramPost,
} from "./telegram.server";
import {
  createStripeCheckoutSession,
  submitManualPayment,
  verifyManualPayment,
} from "./billing.server";

/**
 * 1. Adaptive Discovery Server Function
 */
export const discoveryTurnFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: { history: InterviewTurn[]; lang?: string }) => {
    if (!d || !Array.isArray(d.history) || d.history.length > 24) {
      throw new Error("Invalid discovery history");
    }
    if (d.lang && !["en", "ru", "kk"].includes(d.lang)) {
      throw new Error("Unsupported language");
    }
    if (d.history.some((turn) =>
      !turn ||
      !["assistant", "user"].includes(turn.role) ||
      typeof turn.content !== "string" ||
      turn.content.trim().length === 0 ||
      turn.content.length > 2000
    )) {
      throw new Error("Discovery messages must be non-empty and no longer than 2,000 characters");
    }
    return d;
  })
  .handler(async ({ context, data }) => {
    const userId = context.userId;

    // Fetch user profile and onboarding data
    const [profileRes, onboardingRes] = await Promise.all([
      (supabaseAdmin as any).from("profiles").select("*").eq("id", userId).maybeSingle(),
      (supabaseAdmin as any).from("onboarding").select("*").eq("user_id", userId).maybeSingle(),
    ]);

    const studentCtx = {
      name: profileRes.data?.name,
      age: profileRes.data?.age,
      grade: profileRes.data?.grade,
      country: profileRes.data?.country,
      city: profileRes.data?.city,
      school: profileRes.data?.school,
      mini_bio: profileRes.data?.mini_bio,
      language: data.lang || profileRes.data?.language || "en",
      interests: onboardingRes.data?.interests || [],
      strengths: onboardingRes.data?.strengths || [],
      problems: onboardingRes.data?.problems || [],
      goals: onboardingRes.data?.goals || [],
      dream: onboardingRes.data?.dream,
      experience_level: onboardingRes.data?.experience_level,
    };

    const result = await runAdaptiveDiscoveryTurn(studentCtx, data.history, data.lang || "en");

    // If done, persist the hypotheses to the career_hypotheses table
    if (result.done && result.hypotheses && result.hypotheses.length > 0) {
      // Archive older active hypotheses
      await (supabaseAdmin as any)
        .from("career_hypotheses")
        .update({ status: "archived", updated_at: new Date().toISOString() })
        .eq("user_id", userId)
        .eq("status", "active");

      // Insert new hypotheses
      const rows = result.hypotheses.map((h) => ({
        user_id: userId,
        direction_name: h.direction_name,
        why_it_appeared: h.why_it_appeared,
        evidence: h.evidence,
        relevant_strengths: h.relevant_strengths,
        relevant_interests: h.relevant_interests,
        unknowns: h.unknowns,
        skills_to_explore: h.skills_to_explore,
        next_experiment: h.next_experiment,
        status: "active",
        version: 1,
      }));

      await (supabaseAdmin as any).from("career_hypotheses").insert(rows);
    }

    return result;
  });

/**
 * 2. My Path Engine Next Action Server Function
 */
export const getMyPathActionFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: { lang?: string }) => d)
  .handler(async ({ context, data }) => {
    const userId = context.userId;

    const [profileRes, onboardingRes, hypothesesRes, portfolioRes, savedRes, actionsRes] =
      await Promise.all([
        (supabaseAdmin as any).from("profiles").select("*").eq("id", userId).maybeSingle(),
        (supabaseAdmin as any).from("onboarding").select("*").eq("user_id", userId).maybeSingle(),
        (supabaseAdmin as any)
          .from("career_hypotheses")
          .select("*")
          .eq("user_id", userId)
          .eq("status", "active"),
        (supabaseAdmin as any)
          .from("portfolio_items")
          .select("title, section")
          .eq("user_id", userId),
        (supabaseAdmin as any)
          .from("saved_opportunities")
          .select("opportunity_id")
          .eq("user_id", userId)
          .order("created_at", { ascending: false }),
        (supabaseAdmin as any)
          .from("my_path_actions")
          .select("*")
          .eq("user_id", userId)
          .order("created_at", { ascending: false }),
      ]);

    for (const result of [profileRes, onboardingRes, hypothesesRes, portfolioRes, savedRes, actionsRes]) {
      if (result.error) throw result.error;
    }

    const activeHypotheses = hypothesesRes.data || [];
    const completedActionCount = (actionsRes.data || []).filter(
      (a: any) => a.status === "completed",
    ).length;

    // Keep the current active action until the student completes or skips it.
    const currentAction = (actionsRes.data || []).find((a: any) => a.status === "active");
    if (currentAction) {
      return {
        action: currentAction.action,
        why_it_matters: currentAction.why_it_matters,
        expected_outcome: currentAction.expected_outcome,
        supporting_recommendation: currentAction.supporting_recommendation,
        id: currentAction.id,
      };
    }

    const studentCtx = {
      name: profileRes.data?.name,
      age: profileRes.data?.age,
      grade: profileRes.data?.grade,
      country: profileRes.data?.country,
      city: profileRes.data?.city,
      mini_bio: profileRes.data?.mini_bio,
      interests: onboardingRes.data?.interests || [],
      strengths: onboardingRes.data?.strengths || [],
      problems: onboardingRes.data?.problems || [],
      goals: onboardingRes.data?.goals || [],
      dream: onboardingRes.data?.dream,
    };

    const savedOpportunityIds = (savedRes.data || []).map((row: any) => row.opportunity_id).filter(Boolean);
    const savedOpportunityRows = savedOpportunityIds.length
      ? await (supabaseAdmin as any)
          .from("opportunities")
          .select("id,title,organization,org,category,description,deadline_date,deadline,requirements_checklist,requirements,tags,directions,fields,official_url,url")
          .in("id", savedOpportunityIds)
          .eq("status", "approved")
      : { data: [] };

    if (savedOpportunityRows.error) throw savedOpportunityRows.error;

    const savedOpportunityById = new Map(
      (savedOpportunityRows.data || []).map((row: any) => [
        String(row.id),
        {
          id: String(row.id),
          title: row.title || "Saved opportunity",
          org: row.organization || row.org || "Organization",
          category: row.category || "Projects",
          description: row.description || "",
          deadline: row.deadline_date || row.deadline || "",
          requirements: Array.isArray(row.requirements_checklist?.en)
            ? row.requirements_checklist.en
            : Array.isArray(row.requirements) ? row.requirements : [],
          tags: Array.isArray(row.tags) ? row.tags : [],
          fields: Array.isArray(row.directions) ? row.directions : Array.isArray(row.fields) ? row.fields : [],
          url: row.official_url || row.url || undefined,
        },
      ]),
    );
    const savedOpportunities = savedOpportunityIds
      .map((id: string) => savedOpportunityById.get(String(id)))
      .filter(Boolean);

    const nextAction = await computePrimaryNextAction({
      student: studentCtx,
      hypotheses: activeHypotheses,
      completedActionCount,
      portfolioItemsCount: (portfolioRes.data || []).length,
      savedOpportunities: savedOpportunities as any,
      lang: data.lang || profileRes.data?.language || "en",
    });

    // Save into database as the current active action
    const { data: inserted, error: insertError } = await (supabaseAdmin as any)
      .from("my_path_actions")
      .insert({
        user_id: userId,
        action: nextAction.action,
        why_it_matters: nextAction.why_it_matters,
        expected_outcome: nextAction.expected_outcome,
        supporting_recommendation: nextAction.supporting_recommendation || null,
        status: "active",
      })
      .select("id")
      .single();

    if (insertError) throw insertError;
    if (!inserted?.id) throw new Error("MyPath action was not saved");

    return {
      ...nextAction,
      id: inserted.id,
    };
  });

/**
 * 3. AI Mentor Message Server Function
 */
export const mentorChatFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: { message: string; lang?: string }) => {
    if (!d || typeof d.message !== "string" || !d.message.trim() || d.message.length > 4000) {
      throw new Error("Message must be between 1 and 4,000 characters");
    }
    if (d.lang && !["en", "ru", "kk"].includes(d.lang)) {
      throw new Error("Unsupported language");
    }
    return { ...d, message: d.message.trim() };
  })
  .handler(async ({ context, data }) => {
    const userId = context.userId;

    // Save user's message to chat_messages first
    await (supabaseAdmin as any).from("chat_messages").insert({
      user_id: userId,
      role: "user",
      content: data.message,
    });

    // Retrieve context for mentor
    const [profileRes, onboardingRes, hypothesesRes, portfolioRes, recentChatRes] =
      await Promise.all([
        (supabaseAdmin as any).from("profiles").select("*").eq("id", userId).maybeSingle(),
        (supabaseAdmin as any).from("onboarding").select("*").eq("user_id", userId).maybeSingle(),
        (supabaseAdmin as any)
          .from("career_hypotheses")
          .select("*")
          .eq("user_id", userId)
          .eq("status", "active"),
        (supabaseAdmin as any)
          .from("portfolio_items")
          .select("title, section")
          .eq("user_id", userId),
        (supabaseAdmin as any)
          .from("chat_messages")
          .select("role, content")
          .eq("user_id", userId)
          .order("created_at", { ascending: false })
          .limit(8),
      ]);

    const studentCtx = {
      name: profileRes.data?.name,
      age: profileRes.data?.age,
      grade: profileRes.data?.grade,
      country: profileRes.data?.country,
      city: profileRes.data?.city,
      school: profileRes.data?.school,
      mini_bio: profileRes.data?.mini_bio,
      interests: onboardingRes.data?.interests || [],
      strengths: onboardingRes.data?.strengths || [],
      problems: onboardingRes.data?.problems || [],
      goals: onboardingRes.data?.goals || [],
      dream: onboardingRes.data?.dream,
    };

    // Messages in chronological order
    const history: MentorMessage[] = (recentChatRes.data || [])
      .reverse()
      .map((c: any) => ({ role: c.role as any, content: c.content }));

    const portfolioSummary = (portfolioRes.data || []).map((p: any) => `${p.section}: ${p.title}`);

    const reply = await generateMentorResponse({
      student: studentCtx,
      hypotheses: hypothesesRes.data || [],
      portfolioSummary,
      conversationHistory: history,
      lang: data.lang || profileRes.data?.language || "en",
    });

    // Save mentor's reply to chat_messages
    await (supabaseAdmin as any).from("chat_messages").insert({
      user_id: userId,
      role: "assistant",
      content: reply,
    });

    return { reply };
  });

/**
 * 4. Portfolio AI Assistant Server Function
 */
export const polishPortfolioFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: { title: string; section: string; rawDescription: string; lang?: string }) => {
    const allowedSections = [
      "achievements", "projects", "research", "leadership",
      "volunteering", "certificates", "skills", "awards",
    ];
    if (!d || typeof d.title !== "string" || !d.title.trim() || d.title.length > 120) {
      throw new Error("Portfolio title must be between 1 and 120 characters");
    }
    if (!allowedSections.includes(d.section)) {
      throw new Error("Unsupported portfolio section");
    }
    if (typeof d.rawDescription !== "string" || d.rawDescription.length > 4000) {
      throw new Error("Portfolio description must be no longer than 4,000 characters");
    }
    if (d.lang && !["en", "ru", "kk"].includes(d.lang)) {
      throw new Error("Unsupported language");
    }
    return { ...d, title: d.title.trim(), rawDescription: d.rawDescription.trim() };
  })
  .handler(async ({ data }) => {
    return await polishPortfolioItem({
      title: data.title,
      section: data.section,
      rawDescription: data.rawDescription,
      lang: data.lang || "en",
    });
  });

/**
 * 5. Parent Account: Link Student via Invite Code
 */
export const linkStudentFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: { inviteCode?: string; studentEmail?: string }) => d)
  .handler(async ({ context, data }) => {
    const parentId = context.userId;

    if ((await getAccountRole(parentId)) !== "parent") {
      return { success: false, error: "Only parent accounts can claim student invite codes" };
    }

    if (data.inviteCode) {
      // Validate the code shape before looking it up.
      const inviteCode = data.inviteCode.trim().toUpperCase();
      if (!/^MP-[A-HJ-NP-Z2-9]{16}$/.test(inviteCode)) {
        return { success: false, error: "Invalid or expired invite code" };
      }

      const { data: link, error } = await (supabaseAdmin as any)
        .from("parent_student_links")
        .select("id,parent_id,student_id,status,invite_expires_at")
        .eq("invite_code", inviteCode)
        .maybeSingle();

      if (
        error ||
        !link ||
        link.status !== "pending" ||
        !link.invite_expires_at ||
        new Date(link.invite_expires_at).getTime() <= Date.now() ||
        !link.student_id ||
        link.student_id === parentId ||
        link.parent_id !== link.student_id
      ) {
        return { success: false, error: "Invalid or already-used invite code" };
      }

      if ((await getAccountRole(link.student_id)) !== "student") {
        return { success: false, error: "This invite code is not for a student account" };
      }

      const { data: claimed, error: claimError } = await (supabaseAdmin as any)
        .from("parent_student_links")
        .update({ parent_id: parentId, invite_code: null, invite_expires_at: null, status: "pending", updated_at: new Date().toISOString() })
        .eq("id", link.id)
        .eq("status", "pending")
        .eq("parent_id", link.student_id)
        .select("id")
        .maybeSingle();

      if (claimError) throw claimError;
      if (!claimed) return { success: false, error: "This invite code has already been used" };

      return { success: true, pendingApproval: true };
    }

    return { success: false, error: "Please provide a valid code" };
  });

/**
 * 6. Student Account: Generate Parent Invite Code
 */
export const generateParentInviteFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const studentId = context.userId;
    if ((await getAccountRole(studentId)) !== "student") {
      throw new Error("Only student accounts can generate parent invite codes");
    }

    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const random = new Uint8Array(16);
    globalThis.crypto.getRandomValues(random);
    const code = "MP-" + Array.from(random, (value) => alphabet[value & 31]).join("");

    const { error } = await (supabaseAdmin as any).from("parent_student_links").insert({
      student_id: studentId,
      parent_id: studentId, // Placeholder until a parent claims the code
      invite_code: code,
      invite_expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      status: "pending",
    });

    if (error) throw error;
    return { inviteCode: code };
  });

/**
 * Student approval is required before a parent can view any shared progress.
 */
export const respondToParentLinkFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: { linkId: string; decision: "approved" | "rejected" }) => d)
  .handler(async ({ context, data }) => {
    if (data.decision !== "approved" && data.decision !== "rejected") {
      return { success: false, error: "Invalid parent access decision" };
    }
    if ((await getAccountRole(context.userId)) !== "student") {
      return { success: false, error: "Only the linked student can approve parent access" };
    }

    const { data: updated, error } = await (supabaseAdmin as any)
      .from("parent_student_links")
      .update({ status: data.decision, updated_at: new Date().toISOString() })
      .eq("id", data.linkId)
      .eq("student_id", context.userId)
      .eq("status", "pending")
      .neq("parent_id", context.userId)
      .select("id")
      .maybeSingle();

    if (error) throw error;
    if (!updated) {
      return { success: false, error: "This parent request is no longer pending" };
    }

    return { success: true, status: data.decision };
  });

/**
 * Student profile: identify pending parent requests without exposing unrelated profiles.
 */
export const getPendingParentRequestsFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    if ((await getAccountRole(context.userId)) !== "student") {
      return { requests: [], approvedParents: [] };
    }

    const { data: links, error: linksError } = await (supabaseAdmin as any)
      .from("parent_student_links")
      .select("id,parent_id,created_at,status")
      .eq("student_id", context.userId)
      .neq("parent_id", context.userId)
      .in("status", ["pending", "approved"])
      .order("created_at", { ascending: false });

    if (linksError) throw linksError;
    if (!links?.length) return { requests: [], approvedParents: [] };

    const parentIds = [...new Set(links.map((link: any) => link.parent_id).filter(Boolean))];
    const { data: parents, error: parentsError } = await (supabaseAdmin as any)
      .from("profiles")
      .select("id,name,email")
      .in("id", parentIds)
      .eq("role", "parent");

    if (parentsError) throw parentsError;

    const parentById = new Map<string, { name: string | null; email: string | null }>(
      (parents ?? []).map((parent: any) => [
        parent.id,
        { name: parent.name ?? null, email: parent.email ?? null },
      ]),
    );

    const toParentSummary = (link: any) => {
      const parent = parentById.get(link.parent_id);
      return {
        id: link.id,
        parentName: parent?.name ?? null,
        parentEmail: parent?.email ?? null,
        createdAt: link.created_at,
      };
    };

    return {
      requests: links.filter((link: any) => link.status === "pending").map(toParentSummary),
      approvedParents: links.filter((link: any) => link.status === "approved").map(toParentSummary),
    };
  });

/**
 * Revoke a parent's access. Only the linked student can perform this action.
 */
export const revokeParentLinkFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: { linkId: string }) => d)
  .handler(async ({ context, data }) => {
    if ((await getAccountRole(context.userId)) !== "student") {
      return { success: false, error: "Only the linked student can revoke parent access" };
    }

    const { data: deleted, error } = await (supabaseAdmin as any)
      .from("parent_student_links")
      .delete()
      .eq("id", data.linkId)
      .eq("student_id", context.userId)
      .eq("status", "approved")
      .neq("parent_id", context.userId)
      .select("id")
      .maybeSingle();

    if (error) throw error;
    if (!deleted) return { success: false, error: "This parent connection was not found" };
    return { success: true };
  });

/**
 * Parent portal: return only the explicitly approved, high-level student data.
 * AI Mentor conversations, contact details, and private profile fields are never returned.
 */
export const getParentStudentOverviewFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: { studentId: string }) => d)
  .handler(async ({ context, data }) => {
    if ((await getAccountRole(context.userId)) !== "parent") {
      return { success: false, error: "Only parent accounts can view a student overview" };
    }

    if (
      typeof data.studentId !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(data.studentId)
    ) {
      return { success: false, error: "Invalid student reference" };
    }

    const { data: approvedLink, error: linkError } = await (supabaseAdmin as any)
      .from("parent_student_links")
      .select("id")
      .eq("parent_id", context.userId)
      .eq("student_id", data.studentId)
      .eq("status", "approved")
      .maybeSingle();

    if (linkError) throw linkError;
    if (!approvedLink) {
      return { success: false, error: "Student access has not been approved" };
    }

    const [profileRes, actionRes, hypothesesRes, portfolioRes] = await Promise.all([
      (supabaseAdmin as any)
        .from("profiles")
        .select("name,country,city,grade,mini_bio")
        .eq("id", data.studentId)
        .maybeSingle(),
      (supabaseAdmin as any)
        .from("my_path_actions")
        .select("action,why_it_matters,expected_outcome")
        .eq("user_id", data.studentId)
        .eq("status", "active")
        .maybeSingle(),
      (supabaseAdmin as any)
        .from("career_hypotheses")
        .select("direction_name,why_it_appeared,next_experiment")
        .eq("user_id", data.studentId)
        .eq("status", "active"),
      (supabaseAdmin as any)
        .from("portfolio_items")
        .select("id,section,title,description,date")
        .eq("user_id", data.studentId)
        .order("created_at", { ascending: false }),
    ]);

    const queryError = profileRes.error || actionRes.error || hypothesesRes.error || portfolioRes.error;
    if (queryError) throw queryError;

    return {
      success: true,
      data: {
        profile: profileRes.data,
        action: actionRes.data,
        hypotheses: hypothesesRes.data ?? [],
        portfolio: portfolioRes.data ?? [],
      },
    };
  });

/**
 * 7. Admin Server Function: Moderate Opportunity (R-A1-08 Audit Logged)
 */
export const moderateOpportunityFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(
    (d: { id: string; status: "approved" | "rejected" | "expired" | "active" | "needs_review" | "hidden"; verified?: boolean }) => d,
  )
  .handler(async ({ context, data }) => {
    const { verifyIsAdmin, writeAuditLog } = await import("./auth-security.server");
    const adminId = context.userId;

    const isAdmin = await verifyIsAdmin(adminId);
    if (!isAdmin) {
      throw new Error("Unauthorized: Admin access required");
    }

    const { error } = await (supabaseAdmin as any)
      .from("opportunities")
      .update({
        status: data.status,
        verified: data.verified ?? (data.status === "approved" || data.status === "active"),
        updated_at: new Date().toISOString(),
      })
      .eq("id", data.id);

    if (error) throw error;

    await writeAuditLog({
      actorId: adminId,
      action: "moderate_opportunity",
      target: `opportunity:${data.id}`,
      details: { status: data.status, verified: data.verified },
    });

    return { success: true };
  });

/**
 * 8. Manual Payment Submission & Verification Server Functions (R-A1-08 Audit Logged)
 */
export const submitPaymentFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: { note?: string; receiptUrl?: string }) => d)
  .handler(async ({ context, data }) => {
    const res = await submitManualPayment(context.userId, data.note, data.receiptUrl);
    if (res.success) {
      const { writeAuditLog } = await import("./auth-security.server");
      await writeAuditLog({
        actorId: context.userId,
        action: "submit_payment",
        target: `user:${context.userId}`,
        details: { note: data.note, receiptUrl: data.receiptUrl },
      });
    }
    return res;
  });

export const adminVerifyPaymentFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: { paymentId: string; decision: "approved" | "rejected" }) => d)
  .handler(async ({ context, data }) => {
    const { verifyIsAdmin, writeAuditLog } = await import("./auth-security.server");
    const adminId = context.userId;

    const isAdmin = await verifyIsAdmin(adminId);
    if (!isAdmin) {
      throw new Error("Unauthorized: Admin access required");
    }

    const result = await verifyManualPayment(data.paymentId, adminId, data.decision);
    if (result.success) {
      await writeAuditLog({
        actorId: adminId,
        action: `verify_payment_${data.decision}`,
        target: `payment:${data.paymentId}`,
        details: { decision: data.decision },
      });
    }
    return result;
  });

/**
 * 9. Telegram Ingestion Server Function
 */
export const ingestTelegramPostFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: RawTelegramPost) => d)
  .handler(async ({ context, data }) => {
    const { verifyIsAdmin, writeAuditLog } = await import("./auth-security.server");
    const adminId = context.userId;

    const isAdmin = await verifyIsAdmin(adminId);
    if (!isAdmin) {
      throw new Error("Unauthorized: Admin access required");
    }

    const result = await ingestTelegramPost(data);
    await writeAuditLog({
      actorId: adminId,
      action: "ingest_telegram_post",
      target: `channel:${data.channel_username}`,
      details: { status: result.status, opportunityId: result.opportunityId },
    });
    return result;
  });

/**
 * 10. Auto-expiration trigger
 */
export const triggerAutoExpirationFn = createServerFn({ method: "POST" }).handler(async () => {
  const expiredCount = await archiveExpiredOpportunities();
  return { expiredCount };
});

/**
 * 11. Self-Service Data Export Function (R-A1-07)
 */
export const exportUserDataFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { exportUserData, writeAuditLog } = await import("./auth-security.server");
    const data = await exportUserData(context.userId);
    await writeAuditLog({
      actorId: context.userId,
      action: "export_user_data",
      target: `user:${context.userId}`,
    });
    return data;
  });

/**
 * 12. Account Deletion Request Function (R-A1-07)
 */
export const requestAccountDeletionFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { requestAccountDeletion } = await import("./auth-security.server");
    return await requestAccountDeletion(context.userId);
  });

/**
 * 13. Evidence upload URL + finalization (R-A1-04).
 * The service role is used only after verifying the authenticated owner and
 * portfolio item. The signed upload token is short-lived and scoped to one
 * random object path; uploaded bytes are re-read and validated before an
 * evidence row is created. Evidence remains private by default.
 */
export const createEvidenceUploadUrlFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: { itemId: string; mimeType: string }) => {
    if (!d || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(d.itemId)) {
      throw new Error("Invalid portfolio item");
    }
    if (!["application/pdf", "image/png", "image/jpeg", "image/webp"].includes(d.mimeType)) {
      throw new Error("Unsupported file type");
    }
    return d;
  })
  .handler(async ({ context, data }) => {
    const { getUserEvidenceStorageUsage } = await import("./storage.server");
    const { data: item, error: itemError } = await (supabaseAdmin as any)
      .from("portfolio_items")
      .select("id")
      .eq("id", data.itemId)
      .eq("user_id", context.userId)
      .maybeSingle();
    if (itemError) throw itemError;
    if (!item) throw new Error("Portfolio item not found");

    const usedBytes = await getUserEvidenceStorageUsage(context.userId);
    if (usedBytes >= 100 * 1024 * 1024) throw new Error("Evidence storage quota reached");

    const extensionByMime: Record<string, string> = {
      "application/pdf": "pdf",
      "image/png": "png",
      "image/jpeg": "jpg",
      "image/webp": "webp",
    };
    const storagePath = `${context.userId}/${data.itemId}/${crypto.randomUUID()}.${extensionByMime[data.mimeType]}`;
    const { data: signed, error: signedError } = await supabaseAdmin.storage
      .from("evidence")
      .createSignedUploadUrl(storagePath, { upsert: false });
    if (signedError || !signed?.token) {
      throw new Error("Unable to create a secure upload URL");
    }
    return { storagePath, token: signed.token };
  });

export const completeEvidenceUploadFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: { itemId: string; storagePath: string; title: string; mimeType: string }) => {
    if (!d || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(d.itemId)) {
      throw new Error("Invalid portfolio item");
    }
    if (typeof d.storagePath !== "string" || d.storagePath.length > 300) throw new Error("Invalid storage path");
    if (typeof d.title !== "string" || !d.title.trim() || d.title.trim().length > 120) throw new Error("File title must be 1–120 characters");
    if (!["application/pdf", "image/png", "image/jpeg", "image/webp"].includes(d.mimeType)) throw new Error("Unsupported file type");
    return { ...d, title: d.title.trim() };
  })
  .handler(async ({ context, data }) => {
    const { validateFileUpload, generateSignedEvidenceUrl } = await import("./storage.server");
    const pathPattern = new RegExp(
      `^${context.userId}/${data.itemId}/[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\\.(pdf|png|jpg|webp)import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

async function getAccountRole(userId: string): Promise<string | null> {
  const { data, error } = await (supabaseAdmin as any)
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .maybeSingle();

  if (error) throw error;
  return data?.role ?? null;
}
import {
  runAdaptiveDiscoveryTurn,
  generateCareerHypotheses,
  type InterviewTurn,
} from "./discovery.server";
import { computePrimaryNextAction } from "./mypath-engine.server";
import { generateMentorResponse, type MentorMessage } from "./mentor.server";
import { polishPortfolioItem } from "./portfolio-assistant.server";
import {
  ingestTelegramPost,
  archiveExpiredOpportunities,
  type RawTelegramPost,
} from "./telegram.server";
import {
  createStripeCheckoutSession,
  submitManualPayment,
  verifyManualPayment,
} from "./billing.server";

/**
 * 1. Adaptive Discovery Server Function
 */
export const discoveryTurnFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: { history: InterviewTurn[]; lang?: string }) => {
    if (!d || !Array.isArray(d.history) || d.history.length > 24) {
      throw new Error("Invalid discovery history");
    }
    if (d.lang && !["en", "ru", "kk"].includes(d.lang)) {
      throw new Error("Unsupported language");
    }
    if (d.history.some((turn) =>
      !turn ||
      !["assistant", "user"].includes(turn.role) ||
      typeof turn.content !== "string" ||
      turn.content.trim().length === 0 ||
      turn.content.length > 2000
    )) {
      throw new Error("Discovery messages must be non-empty and no longer than 2,000 characters");
    }
    return d;
  })
  .handler(async ({ context, data }) => {
    const userId = context.userId;

    // Fetch user profile and onboarding data
    const [profileRes, onboardingRes] = await Promise.all([
      (supabaseAdmin as any).from("profiles").select("*").eq("id", userId).maybeSingle(),
      (supabaseAdmin as any).from("onboarding").select("*").eq("user_id", userId).maybeSingle(),
    ]);

    const studentCtx = {
      name: profileRes.data?.name,
      age: profileRes.data?.age,
      grade: profileRes.data?.grade,
      country: profileRes.data?.country,
      city: profileRes.data?.city,
      school: profileRes.data?.school,
      mini_bio: profileRes.data?.mini_bio,
      language: data.lang || profileRes.data?.language || "en",
      interests: onboardingRes.data?.interests || [],
      strengths: onboardingRes.data?.strengths || [],
      problems: onboardingRes.data?.problems || [],
      goals: onboardingRes.data?.goals || [],
      dream: onboardingRes.data?.dream,
      experience_level: onboardingRes.data?.experience_level,
    };

    const result = await runAdaptiveDiscoveryTurn(studentCtx, data.history, data.lang || "en");

    // If done, persist the hypotheses to the career_hypotheses table
    if (result.done && result.hypotheses && result.hypotheses.length > 0) {
      // Archive older active hypotheses
      await (supabaseAdmin as any)
        .from("career_hypotheses")
        .update({ status: "archived", updated_at: new Date().toISOString() })
        .eq("user_id", userId)
        .eq("status", "active");

      // Insert new hypotheses
      const rows = result.hypotheses.map((h) => ({
        user_id: userId,
        direction_name: h.direction_name,
        why_it_appeared: h.why_it_appeared,
        evidence: h.evidence,
        relevant_strengths: h.relevant_strengths,
        relevant_interests: h.relevant_interests,
        unknowns: h.unknowns,
        skills_to_explore: h.skills_to_explore,
        next_experiment: h.next_experiment,
        status: "active",
        version: 1,
      }));

      await (supabaseAdmin as any).from("career_hypotheses").insert(rows);
    }

    return result;
  });

/**
 * 2. My Path Engine Next Action Server Function
 */
export const getMyPathActionFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: { lang?: string }) => d)
  .handler(async ({ context, data }) => {
    const userId = context.userId;

    const [profileRes, onboardingRes, hypothesesRes, portfolioRes, savedRes, actionsRes] =
      await Promise.all([
        (supabaseAdmin as any).from("profiles").select("*").eq("id", userId).maybeSingle(),
        (supabaseAdmin as any).from("onboarding").select("*").eq("user_id", userId).maybeSingle(),
        (supabaseAdmin as any)
          .from("career_hypotheses")
          .select("*")
          .eq("user_id", userId)
          .eq("status", "active"),
        (supabaseAdmin as any)
          .from("portfolio_items")
          .select("title, section")
          .eq("user_id", userId),
        (supabaseAdmin as any)
          .from("saved_opportunities")
          .select("opportunity_id")
          .eq("user_id", userId)
          .order("created_at", { ascending: false }),
        (supabaseAdmin as any)
          .from("my_path_actions")
          .select("*")
          .eq("user_id", userId)
          .order("created_at", { ascending: false }),
      ]);

    for (const result of [profileRes, onboardingRes, hypothesesRes, portfolioRes, savedRes, actionsRes]) {
      if (result.error) throw result.error;
    }

    const activeHypotheses = hypothesesRes.data || [];
    const completedActionCount = (actionsRes.data || []).filter(
      (a: any) => a.status === "completed",
    ).length;

    // Keep the current active action until the student completes or skips it.
    const currentAction = (actionsRes.data || []).find((a: any) => a.status === "active");
    if (currentAction) {
      return {
        action: currentAction.action,
        why_it_matters: currentAction.why_it_matters,
        expected_outcome: currentAction.expected_outcome,
        supporting_recommendation: currentAction.supporting_recommendation,
        id: currentAction.id,
      };
    }

    const studentCtx = {
      name: profileRes.data?.name,
      age: profileRes.data?.age,
      grade: profileRes.data?.grade,
      country: profileRes.data?.country,
      city: profileRes.data?.city,
      mini_bio: profileRes.data?.mini_bio,
      interests: onboardingRes.data?.interests || [],
      strengths: onboardingRes.data?.strengths || [],
      problems: onboardingRes.data?.problems || [],
      goals: onboardingRes.data?.goals || [],
      dream: onboardingRes.data?.dream,
    };

    const savedOpportunityIds = (savedRes.data || []).map((row: any) => row.opportunity_id).filter(Boolean);
    const savedOpportunityRows = savedOpportunityIds.length
      ? await (supabaseAdmin as any)
          .from("opportunities")
          .select("id,title,organization,org,category,description,deadline_date,deadline,requirements_checklist,requirements,tags,directions,fields,official_url,url")
          .in("id", savedOpportunityIds)
          .eq("status", "approved")
      : { data: [] };

    if (savedOpportunityRows.error) throw savedOpportunityRows.error;

    const savedOpportunityById = new Map(
      (savedOpportunityRows.data || []).map((row: any) => [
        String(row.id),
        {
          id: String(row.id),
          title: row.title || "Saved opportunity",
          org: row.organization || row.org || "Organization",
          category: row.category || "Projects",
          description: row.description || "",
          deadline: row.deadline_date || row.deadline || "",
          requirements: Array.isArray(row.requirements_checklist?.en)
            ? row.requirements_checklist.en
            : Array.isArray(row.requirements) ? row.requirements : [],
          tags: Array.isArray(row.tags) ? row.tags : [],
          fields: Array.isArray(row.directions) ? row.directions : Array.isArray(row.fields) ? row.fields : [],
          url: row.official_url || row.url || undefined,
        },
      ]),
    );
    const savedOpportunities = savedOpportunityIds
      .map((id: string) => savedOpportunityById.get(String(id)))
      .filter(Boolean);

    const nextAction = await computePrimaryNextAction({
      student: studentCtx,
      hypotheses: activeHypotheses,
      completedActionCount,
      portfolioItemsCount: (portfolioRes.data || []).length,
      savedOpportunities: savedOpportunities as any,
      lang: data.lang || profileRes.data?.language || "en",
    });

    // Save into database as the current active action
    const { data: inserted, error: insertError } = await (supabaseAdmin as any)
      .from("my_path_actions")
      .insert({
        user_id: userId,
        action: nextAction.action,
        why_it_matters: nextAction.why_it_matters,
        expected_outcome: nextAction.expected_outcome,
        supporting_recommendation: nextAction.supporting_recommendation || null,
        status: "active",
      })
      .select("id")
      .single();

    if (insertError) throw insertError;
    if (!inserted?.id) throw new Error("MyPath action was not saved");

    return {
      ...nextAction,
      id: inserted.id,
    };
  });

/**
 * 3. AI Mentor Message Server Function
 */
export const mentorChatFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: { message: string; lang?: string }) => {
    if (!d || typeof d.message !== "string" || !d.message.trim() || d.message.length > 4000) {
      throw new Error("Message must be between 1 and 4,000 characters");
    }
    if (d.lang && !["en", "ru", "kk"].includes(d.lang)) {
      throw new Error("Unsupported language");
    }
    return { ...d, message: d.message.trim() };
  })
  .handler(async ({ context, data }) => {
    const userId = context.userId;

    // Save user's message to chat_messages first
    await (supabaseAdmin as any).from("chat_messages").insert({
      user_id: userId,
      role: "user",
      content: data.message,
    });

    // Retrieve context for mentor
    const [profileRes, onboardingRes, hypothesesRes, portfolioRes, recentChatRes] =
      await Promise.all([
        (supabaseAdmin as any).from("profiles").select("*").eq("id", userId).maybeSingle(),
        (supabaseAdmin as any).from("onboarding").select("*").eq("user_id", userId).maybeSingle(),
        (supabaseAdmin as any)
          .from("career_hypotheses")
          .select("*")
          .eq("user_id", userId)
          .eq("status", "active"),
        (supabaseAdmin as any)
          .from("portfolio_items")
          .select("title, section")
          .eq("user_id", userId),
        (supabaseAdmin as any)
          .from("chat_messages")
          .select("role, content")
          .eq("user_id", userId)
          .order("created_at", { ascending: false })
          .limit(8),
      ]);

    const studentCtx = {
      name: profileRes.data?.name,
      age: profileRes.data?.age,
      grade: profileRes.data?.grade,
      country: profileRes.data?.country,
      city: profileRes.data?.city,
      school: profileRes.data?.school,
      mini_bio: profileRes.data?.mini_bio,
      interests: onboardingRes.data?.interests || [],
      strengths: onboardingRes.data?.strengths || [],
      problems: onboardingRes.data?.problems || [],
      goals: onboardingRes.data?.goals || [],
      dream: onboardingRes.data?.dream,
    };

    // Messages in chronological order
    const history: MentorMessage[] = (recentChatRes.data || [])
      .reverse()
      .map((c: any) => ({ role: c.role as any, content: c.content }));

    const portfolioSummary = (portfolioRes.data || []).map((p: any) => `${p.section}: ${p.title}`);

    const reply = await generateMentorResponse({
      student: studentCtx,
      hypotheses: hypothesesRes.data || [],
      portfolioSummary,
      conversationHistory: history,
      lang: data.lang || profileRes.data?.language || "en",
    });

    // Save mentor's reply to chat_messages
    await (supabaseAdmin as any).from("chat_messages").insert({
      user_id: userId,
      role: "assistant",
      content: reply,
    });

    return { reply };
  });

/**
 * 4. Portfolio AI Assistant Server Function
 */
export const polishPortfolioFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: { title: string; section: string; rawDescription: string; lang?: string }) => {
    const allowedSections = [
      "achievements", "projects", "research", "leadership",
      "volunteering", "certificates", "skills", "awards",
    ];
    if (!d || typeof d.title !== "string" || !d.title.trim() || d.title.length > 120) {
      throw new Error("Portfolio title must be between 1 and 120 characters");
    }
    if (!allowedSections.includes(d.section)) {
      throw new Error("Unsupported portfolio section");
    }
    if (typeof d.rawDescription !== "string" || d.rawDescription.length > 4000) {
      throw new Error("Portfolio description must be no longer than 4,000 characters");
    }
    if (d.lang && !["en", "ru", "kk"].includes(d.lang)) {
      throw new Error("Unsupported language");
    }
    return { ...d, title: d.title.trim(), rawDescription: d.rawDescription.trim() };
  })
  .handler(async ({ data }) => {
    return await polishPortfolioItem({
      title: data.title,
      section: data.section,
      rawDescription: data.rawDescription,
      lang: data.lang || "en",
    });
  });

/**
 * 5. Parent Account: Link Student via Invite Code
 */
export const linkStudentFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: { inviteCode?: string; studentEmail?: string }) => d)
  .handler(async ({ context, data }) => {
    const parentId = context.userId;

    if ((await getAccountRole(parentId)) !== "parent") {
      return { success: false, error: "Only parent accounts can claim student invite codes" };
    }

    if (data.inviteCode) {
      // Validate the code shape before looking it up.
      const inviteCode = data.inviteCode.trim().toUpperCase();
      if (!/^MP-[A-HJ-NP-Z2-9]{16}$/.test(inviteCode)) {
        return { success: false, error: "Invalid or expired invite code" };
      }

      const { data: link, error } = await (supabaseAdmin as any)
        .from("parent_student_links")
        .select("id,parent_id,student_id,status,invite_expires_at")
        .eq("invite_code", inviteCode)
        .maybeSingle();

      if (
        error ||
        !link ||
        link.status !== "pending" ||
        !link.invite_expires_at ||
        new Date(link.invite_expires_at).getTime() <= Date.now() ||
        !link.student_id ||
        link.student_id === parentId ||
        link.parent_id !== link.student_id
      ) {
        return { success: false, error: "Invalid or already-used invite code" };
      }

      if ((await getAccountRole(link.student_id)) !== "student") {
        return { success: false, error: "This invite code is not for a student account" };
      }

      const { data: claimed, error: claimError } = await (supabaseAdmin as any)
        .from("parent_student_links")
        .update({ parent_id: parentId, invite_code: null, invite_expires_at: null, status: "pending", updated_at: new Date().toISOString() })
        .eq("id", link.id)
        .eq("status", "pending")
        .eq("parent_id", link.student_id)
        .select("id")
        .maybeSingle();

      if (claimError) throw claimError;
      if (!claimed) return { success: false, error: "This invite code has already been used" };

      return { success: true, pendingApproval: true };
    }

    return { success: false, error: "Please provide a valid code" };
  });

/**
 * 6. Student Account: Generate Parent Invite Code
 */
export const generateParentInviteFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const studentId = context.userId;
    if ((await getAccountRole(studentId)) !== "student") {
      throw new Error("Only student accounts can generate parent invite codes");
    }

    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const random = new Uint8Array(16);
    globalThis.crypto.getRandomValues(random);
    const code = "MP-" + Array.from(random, (value) => alphabet[value & 31]).join("");

    const { error } = await (supabaseAdmin as any).from("parent_student_links").insert({
      student_id: studentId,
      parent_id: studentId, // Placeholder until a parent claims the code
      invite_code: code,
      invite_expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      status: "pending",
    });

    if (error) throw error;
    return { inviteCode: code };
  });

/**
 * Student approval is required before a parent can view any shared progress.
 */
export const respondToParentLinkFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: { linkId: string; decision: "approved" | "rejected" }) => d)
  .handler(async ({ context, data }) => {
    if (data.decision !== "approved" && data.decision !== "rejected") {
      return { success: false, error: "Invalid parent access decision" };
    }
    if ((await getAccountRole(context.userId)) !== "student") {
      return { success: false, error: "Only the linked student can approve parent access" };
    }

    const { data: updated, error } = await (supabaseAdmin as any)
      .from("parent_student_links")
      .update({ status: data.decision, updated_at: new Date().toISOString() })
      .eq("id", data.linkId)
      .eq("student_id", context.userId)
      .eq("status", "pending")
      .neq("parent_id", context.userId)
      .select("id")
      .maybeSingle();

    if (error) throw error;
    if (!updated) {
      return { success: false, error: "This parent request is no longer pending" };
    }

    return { success: true, status: data.decision };
  });

/**
 * Student profile: identify pending parent requests without exposing unrelated profiles.
 */
export const getPendingParentRequestsFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    if ((await getAccountRole(context.userId)) !== "student") {
      return { requests: [], approvedParents: [] };
    }

    const { data: links, error: linksError } = await (supabaseAdmin as any)
      .from("parent_student_links")
      .select("id,parent_id,created_at,status")
      .eq("student_id", context.userId)
      .neq("parent_id", context.userId)
      .in("status", ["pending", "approved"])
      .order("created_at", { ascending: false });

    if (linksError) throw linksError;
    if (!links?.length) return { requests: [], approvedParents: [] };

    const parentIds = [...new Set(links.map((link: any) => link.parent_id).filter(Boolean))];
    const { data: parents, error: parentsError } = await (supabaseAdmin as any)
      .from("profiles")
      .select("id,name,email")
      .in("id", parentIds)
      .eq("role", "parent");

    if (parentsError) throw parentsError;

    const parentById = new Map<string, { name: string | null; email: string | null }>(
      (parents ?? []).map((parent: any) => [
        parent.id,
        { name: parent.name ?? null, email: parent.email ?? null },
      ]),
    );

    const toParentSummary = (link: any) => {
      const parent = parentById.get(link.parent_id);
      return {
        id: link.id,
        parentName: parent?.name ?? null,
        parentEmail: parent?.email ?? null,
        createdAt: link.created_at,
      };
    };

    return {
      requests: links.filter((link: any) => link.status === "pending").map(toParentSummary),
      approvedParents: links.filter((link: any) => link.status === "approved").map(toParentSummary),
    };
  });

/**
 * Revoke a parent's access. Only the linked student can perform this action.
 */
export const revokeParentLinkFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: { linkId: string }) => d)
  .handler(async ({ context, data }) => {
    if ((await getAccountRole(context.userId)) !== "student") {
      return { success: false, error: "Only the linked student can revoke parent access" };
    }

    const { data: deleted, error } = await (supabaseAdmin as any)
      .from("parent_student_links")
      .delete()
      .eq("id", data.linkId)
      .eq("student_id", context.userId)
      .eq("status", "approved")
      .neq("parent_id", context.userId)
      .select("id")
      .maybeSingle();

    if (error) throw error;
    if (!deleted) return { success: false, error: "This parent connection was not found" };
    return { success: true };
  });

/**
 * Parent portal: return only the explicitly approved, high-level student data.
 * AI Mentor conversations, contact details, and private profile fields are never returned.
 */
export const getParentStudentOverviewFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: { studentId: string }) => d)
  .handler(async ({ context, data }) => {
    if ((await getAccountRole(context.userId)) !== "parent") {
      return { success: false, error: "Only parent accounts can view a student overview" };
    }

    if (
      typeof data.studentId !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(data.studentId)
    ) {
      return { success: false, error: "Invalid student reference" };
    }

    const { data: approvedLink, error: linkError } = await (supabaseAdmin as any)
      .from("parent_student_links")
      .select("id")
      .eq("parent_id", context.userId)
      .eq("student_id", data.studentId)
      .eq("status", "approved")
      .maybeSingle();

    if (linkError) throw linkError;
    if (!approvedLink) {
      return { success: false, error: "Student access has not been approved" };
    }

    const [profileRes, actionRes, hypothesesRes, portfolioRes] = await Promise.all([
      (supabaseAdmin as any)
        .from("profiles")
        .select("name,country,city,grade,mini_bio")
        .eq("id", data.studentId)
        .maybeSingle(),
      (supabaseAdmin as any)
        .from("my_path_actions")
        .select("action,why_it_matters,expected_outcome")
        .eq("user_id", data.studentId)
        .eq("status", "active")
        .maybeSingle(),
      (supabaseAdmin as any)
        .from("career_hypotheses")
        .select("direction_name,why_it_appeared,next_experiment")
        .eq("user_id", data.studentId)
        .eq("status", "active"),
      (supabaseAdmin as any)
        .from("portfolio_items")
        .select("id,section,title,description,date")
        .eq("user_id", data.studentId)
        .order("created_at", { ascending: false }),
    ]);

    const queryError = profileRes.error || actionRes.error || hypothesesRes.error || portfolioRes.error;
    if (queryError) throw queryError;

    return {
      success: true,
      data: {
        profile: profileRes.data,
        action: actionRes.data,
        hypotheses: hypothesesRes.data ?? [],
        portfolio: portfolioRes.data ?? [],
      },
    };
  });

/**
 * 7. Admin Server Function: Moderate Opportunity (R-A1-08 Audit Logged)
 */
export const moderateOpportunityFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(
    (d: { id: string; status: "approved" | "rejected" | "expired" | "active" | "needs_review" | "hidden"; verified?: boolean }) => d,
  )
  .handler(async ({ context, data }) => {
    const { verifyIsAdmin, writeAuditLog } = await import("./auth-security.server");
    const adminId = context.userId;

    const isAdmin = await verifyIsAdmin(adminId);
    if (!isAdmin) {
      throw new Error("Unauthorized: Admin access required");
    }

    const { error } = await (supabaseAdmin as any)
      .from("opportunities")
      .update({
        status: data.status,
        verified: data.verified ?? (data.status === "approved" || data.status === "active"),
        updated_at: new Date().toISOString(),
      })
      .eq("id", data.id);

    if (error) throw error;

    await writeAuditLog({
      actorId: adminId,
      action: "moderate_opportunity",
      target: `opportunity:${data.id}`,
      details: { status: data.status, verified: data.verified },
    });

    return { success: true };
  });

/**
 * 8. Manual Payment Submission & Verification Server Functions (R-A1-08 Audit Logged)
 */
export const submitPaymentFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: { note?: string; receiptUrl?: string }) => d)
  .handler(async ({ context, data }) => {
    const res = await submitManualPayment(context.userId, data.note, data.receiptUrl);
    if (res.success) {
      const { writeAuditLog } = await import("./auth-security.server");
      await writeAuditLog({
        actorId: context.userId,
        action: "submit_payment",
        target: `user:${context.userId}`,
        details: { note: data.note, receiptUrl: data.receiptUrl },
      });
    }
    return res;
  });

export const adminVerifyPaymentFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: { paymentId: string; decision: "approved" | "rejected" }) => d)
  .handler(async ({ context, data }) => {
    const { verifyIsAdmin, writeAuditLog } = await import("./auth-security.server");
    const adminId = context.userId;

    const isAdmin = await verifyIsAdmin(adminId);
    if (!isAdmin) {
      throw new Error("Unauthorized: Admin access required");
    }

    const result = await verifyManualPayment(data.paymentId, adminId, data.decision);
    if (result.success) {
      await writeAuditLog({
        actorId: adminId,
        action: `verify_payment_${data.decision}`,
        target: `payment:${data.paymentId}`,
        details: { decision: data.decision },
      });
    }
    return result;
  });

/**
 * 9. Telegram Ingestion Server Function
 */
export const ingestTelegramPostFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: RawTelegramPost) => d)
  .handler(async ({ context, data }) => {
    const { verifyIsAdmin, writeAuditLog } = await import("./auth-security.server");
    const adminId = context.userId;

    const isAdmin = await verifyIsAdmin(adminId);
    if (!isAdmin) {
      throw new Error("Unauthorized: Admin access required");
    }

    const result = await ingestTelegramPost(data);
    await writeAuditLog({
      actorId: adminId,
      action: "ingest_telegram_post",
      target: `channel:${data.channel_username}`,
      details: { status: result.status, opportunityId: result.opportunityId },
    });
    return result;
  });

/**
 * 10. Auto-expiration trigger
 */
export const triggerAutoExpirationFn = createServerFn({ method: "POST" }).handler(async () => {
  const expiredCount = await archiveExpiredOpportunities();
  return { expiredCount };
});

/**
 * 11. Self-Service Data Export Function (R-A1-07)
 */
export const exportUserDataFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { exportUserData, writeAuditLog } = await import("./auth-security.server");
    const data = await exportUserData(context.userId);
    await writeAuditLog({
      actorId: context.userId,
      action: "export_user_data",
      target: `user:${context.userId}`,
    });
    return data;
  });

/**
 * 12. Account Deletion Request Function (R-A1-07)
 */
export const requestAccountDeletionFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { requestAccountDeletion } = await import("./auth-security.server");
    return await requestAccountDeletion(context.userId);
  });

,
      "i",
    );
    if (!pathPattern.test(data.storagePath)) throw new Error("Unauthorized evidence path");

    const { data: item, error: itemError } = await (supabaseAdmin as any)
      .from("portfolio_items")
      .select("id")
      .eq("id", data.itemId)
      .eq("user_id", context.userId)
      .maybeSingle();
    if (itemError) throw itemError;
    if (!item) throw new Error("Portfolio item not found");

    const { data: file, error: downloadError } = await supabaseAdmin.storage
      .from("evidence")
      .download(data.storagePath);
    if (downloadError || !file) throw new Error("Uploaded file could not be verified");
    const bytes = new Uint8Array(await file.arrayBuffer());
    const validation = await validateFileUpload(context.userId, bytes, data.mimeType);
    if (!validation.valid || !validation.mimeType) {
      await supabaseAdmin.storage.from("evidence").remove([data.storagePath]);
      throw new Error(validation.error || "File validation failed");
    }

    const { data: evidence, error: insertError } = await (supabaseAdmin as any)
      .from("evidence")
      .insert({
        user_id: context.userId,
        item_id: data.itemId,
        kind: "file",
        storage_path_or_url: data.storagePath,
        title: data.title,
        trust_level: "has_proof",
        is_public: false,
        file_size_bytes: bytes.byteLength,
        mime_type: validation.mimeType,
      })
      .select("id")
      .single();

    if (insertError || !evidence?.id) {
      await supabaseAdmin.storage.from("evidence").remove([data.storagePath]);
      throw new Error("Evidence record could not be saved");
    }

    const signed = await generateSignedEvidenceUrl(context.userId, data.storagePath, 3600);
    return { id: evidence.id, title: data.title, signedUrl: signed.signedUrl };
  });

/**
 * 15. Evidence Signed URL Generator (R-A1-04)
 */
export const getEvidenceSignedUrlFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: { storagePath: string; expiresInSeconds?: number }) => d)
  .handler(async ({ context, data }) => {
    const { generateSignedEvidenceUrl } = await import("./storage.server");
    return await generateSignedEvidenceUrl(context.userId, data.storagePath, data.expiresInSeconds);
  });

/**
 * 14. Parental Consent Logging Function (R-A1-06)
 */
export const recordConsentFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: { kind: string; textVersion: string }) => d)
  .handler(async ({ context, data }) => {
    const { logConsent, writeAuditLog } = await import("./auth-security.server");
    await logConsent(context.userId, data.kind, data.textVersion);
    await writeAuditLog({
      actorId: context.userId,
      action: "record_consent",
      target: `user:${context.userId}`,
      details: { kind: data.kind, textVersion: data.textVersion },
    });
    return { success: true };
  });

/**
 * 15. Submit Community Report (R-A1-10)
 */
export const submitReportFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: { targetType: "opportunity" | "user" | "other"; targetId: string; message: string }) => d)
  .handler(async ({ context, data }) => {
    const { error } = await (supabaseAdmin as any).from("reports").insert({
      user_id: context.userId,
      target_type: data.targetType,
      target_id: data.targetId,
      message: data.message,
      status: "open",
    });
    if (error) throw error;
    return { success: true };
  });
