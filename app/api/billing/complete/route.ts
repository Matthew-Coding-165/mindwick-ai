import { NextRequest, NextResponse } from "next/server";
import { getAppUrl, isStripeConfigured } from "@/lib/config";
import { TRIAL_MS } from "@/lib/billing";
import { addDays } from "@/lib/format";
import { updateStore } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type StripeSubscription = {
  id?: string;
  status?: string;
  trial_end?: number | null;
  current_period_end?: number | null;
};

type StripeSession = {
  id: string;
  status?: string | null;
  payment_status?: string;
  customer?: string | { id: string } | null;
  subscription?: string | StripeSubscription | null;
  metadata?: Record<string, string> | null;
};

export async function GET(req: NextRequest) {
  const origin = getAppUrl(req);
  if (!isStripeConfigured()) {
    return NextResponse.redirect(new URL("/app/settings?checkout=error", origin));
  }
  const sessionId = req.nextUrl.searchParams.get("session_id");
  if (!sessionId) {
    return NextResponse.redirect(new URL("/app/settings?checkout=error", origin));
  }

  try {
    const res = await fetch(
      `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}?expand[]=subscription`,
      {
        headers: { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}` },
        cache: "no-store",
      },
    );
    if (!res.ok) throw new Error(`Stripe session lookup failed (${res.status})`);
    const session = (await res.json()) as StripeSession;
    const userId = session.metadata?.userId;
    const interval = session.metadata?.interval === "yearly" ? "yearly" : "monthly";
    const paid =
      session.status === "complete" &&
      (session.payment_status === "paid" || session.payment_status === "no_payment_required");

    if (!userId || !paid) {
      return NextResponse.redirect(new URL("/app/settings?checkout=error", origin));
    }

    const now = new Date();
    const customerId =
      typeof session.customer === "string" ? session.customer : session.customer?.id ?? undefined;

    const subscription =
      session.subscription && typeof session.subscription === "object" ? session.subscription : null;
    const stripeTrialEnd = subscription?.trial_end ? subscription.trial_end * 1000 : null;
    const stripePeriodEnd = subscription?.current_period_end ? subscription.current_period_end * 1000 : null;
    const trialEndMs = stripeTrialEnd && stripeTrialEnd > now.getTime() ? stripeTrialEnd : now.getTime() + TRIAL_MS;

    updateStore((store) => {
      const user = store.users.find((u) => u.id === userId);
      if (!user) return;
      user.plan = "plus";
      user.planInterval = interval;
      user.planStartedAt = now.toISOString();
      user.planTrialEndsAt = new Date(trialEndMs).toISOString();
      user.planRenewsAt = new Date(
        stripePeriodEnd && stripePeriodEnd > now.getTime()
          ? stripePeriodEnd
          : addDays(new Date(trialEndMs), interval === "yearly" ? 365 : 30).getTime(),
      ).toISOString();
      delete user.trialReminderSentAt;
      if (customerId) user.stripeCustomerId = customerId;
    });

    return NextResponse.redirect(new URL("/app/settings?checkout=success", origin));
  } catch (error) {
    console.error("[mindwick] Stripe completion failed", error);
    return NextResponse.redirect(new URL("/app/settings?checkout=error", origin));
  }
}
