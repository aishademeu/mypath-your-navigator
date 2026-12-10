import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { evaluateSubscriptionState, type SubscriptionState } from "./subscription-state";

export type { SubscriptionState };

export const PRO_MONTHLY_PRICE_KZT = 5000;

/**
 * Server-authoritative subscription state evaluation.
 */
export async function getUserSubscriptionState(userId: string): Promise<{
  state: SubscriptionState;
  currentPeriodEnd: string | null;
  plan: string;
}> {
  try {
    const { data, error } = await (supabaseAdmin as any)
      .from("subscriptions")
      .select("plan, status, current_period_end")
      .eq("user_id", userId)
      .maybeSingle();

    if (error) {
      return { state: "FREE", currentPeriodEnd: null, plan: "free" };
    }
    return evaluateSubscriptionState(data);
  } catch {
    return { state: "FREE", currentPeriodEnd: null, plan: "free" };
  }
}

/**
 * Creates a Stripe Checkout Session for recurring 5,000 KZT / month.
 */
export async function createStripeCheckoutSession(
  userId: string,
  userEmail: string,
  origin: string,
): Promise<{ url: string | null; error?: string }> {
  // Checkout remains fail-closed until an adult-authorized legal business,
  // supported payment provider, verified webhook, and refund/cancellation path exist.
  if (process.env.BILLING_ENABLED !== "true") {
    return { url: null, error: "Online billing is not enabled. No payment will be initiated." };
  }
  if (process.env.BILLING_PROVIDER !== "stripe") {
    return { url: null, error: "The configured billing provider does not support this checkout adapter." };
  }
  if (!process.env.BILLING_BUSINESS_COUNTRY || process.env.BILLING_BUSINESS_COUNTRY === "KZ") {
    return { url: null, error: "Stripe cannot onboard a business registered in Kazakhstan. Select a provider that legally supports the business location." };
  }
  const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
  if (!stripeSecretKey || !process.env.STRIPE_WEBHOOK_SECRET) {
    return { url: null, error: "A server-side payment key and verified webhook secret are required before checkout can start." };
  }

  try {
    const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${stripeSecretKey}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        success_url: `${origin}/pricing?status=success`,
        cancel_url: `${origin}/pricing?status=cancelled`,
        mode: "subscription",
        customer_email: userEmail,
        client_reference_id: userId,
        "line_items[0][price_data][currency]": "kzt",
        "line_items[0][price_data][product_data][name]": "MyPath Pro",
        "line_items[0][price_data][unit_amount]": String(PRO_MONTHLY_PRICE_KZT * 100),
        "line_items[0][price_data][recurring][interval]": "month",
        "line_items[0][quantity]": "1",
      }),
    });

    const session = await res.json();
    if (session.url) {
      return { url: session.url };
    }
    return { url: null, error: session.error?.message || "Failed to initiate Stripe Checkout" };
  } catch (err: any) {
    return { url: null, error: err.message };
  }
}

/**
 * Manual founder payment submission (PENDING state).
 */
export async function submitManualPayment(
  userId: string,
  receiptNote?: string,
  receiptFileUrl?: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await (supabaseAdmin as any).from("manual_payments").insert({
      user_id: userId,
      amount_kzt: PRO_MONTHLY_PRICE_KZT,
      receipt_note: receiptNote || null,
      receipt_file_url: receiptFileUrl || null,
      status: "pending",
    });

    if (error) return { success: false, error: error.message };
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

/**
 * Admin action: Verifies manual payment and unlocks PRO_ACTIVE for 30 days.
 */
export async function verifyManualPayment(
  paymentId: string,
  adminUserId: string,
  decision: "approved" | "rejected",
): Promise<{ success: boolean; error?: string }> {
  try {
    const { data: payment, error: fetchErr } = await (supabaseAdmin as any)
      .from("manual_payments")
      .select("user_id, status")
      .eq("id", paymentId)
      .single();

    if (fetchErr || !payment) return { success: false, error: "Payment not found" };

    const updatePayload: any = {
      status: decision,
      verified_by: adminUserId,
      verified_at: new Date().toISOString(),
    };

    if (payment.status !== "pending") {
      return { success: false, error: "This payment has already been reviewed" };
    }

    const { data: updatedPayment, error: updateError } = await (supabaseAdmin as any)
      .from("manual_payments")
      .update(updatePayload)
      .eq("id", paymentId)
      .eq("status", "pending")
      .select("id")
      .maybeSingle();

    if (updateError) return { success: false, error: "Payment review could not be saved" };
    if (!updatedPayment) return { success: false, error: "This payment has already been reviewed" };

    if (decision === "approved") {
      const periodEnd = new Date();
      periodEnd.setDate(periodEnd.getDate() + 30);

      const { error: subscriptionError } = await (supabaseAdmin as any).from("subscriptions").upsert({
        user_id: payment.user_id,
        plan: "pro",
        status: "active",
        current_period_end: periodEnd.toISOString(),
        updated_at: new Date().toISOString(),
      }, { onConflict: "user_id" });

      if (subscriptionError) {
        // Do not report a successful activation if the entitlement write failed.
        return { success: false, error: "Payment was reviewed, but Pro activation failed. An administrator must reconcile this payment." };
      }
    }

    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}
