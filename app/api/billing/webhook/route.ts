import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { TRIAL_MS } from "@/lib/billing";
import { updateStore } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function verifyStripeSignature(payload: string, header: string, secret: string): boolean {
  const pairs = header.split(",").map((part) => part.split("="));
  const timestamp = pairs.find(([key]) => key === "t")?.[1];
  const signatures = pairs.filter(([key]) => key === "v1").map(([, value]) => value).filter(Boolean);
  if (!timestamp || signatures.length === 0) return false;
  const age = Math.abs(Date.now() / 1000 - Number(timestamp));
  if (!Number.isFinite(age) || age > 300) return false;
  const expected = crypto.createHmac("sha256", secret).update(`${timestamp}.${payload}`).digest("hex");
  return signatures.some((sig) => {
    const a = Buffer.from(sig, "utf8");
    const b = Buffer.from(expected, "utf8");
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  });
}

type StripeObject = {
  id?: string;
  customer?: string | null;
  status?: string;
  current_period_end?: number;
  trial_end?: number | null;
  metadata?: Record<string, string> | null;
  client_reference_id?: string | null;
  payment_status?: string;
  items?: { data?: Array<{ price?: { recurring?: { interval?: string } } }> };
};

export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ error: "Webhook secret is not configured." }, { status: 400 });
  const signature = req.headers.get("stripe-signature");
  if (!signature) return NextResponse.json({ error: "Missing signature." }, { status: 400 });

  const payload = await req.text();
  if (!verifyStripeSignature(payload, signature, secret)) {
    return NextResponse.json({ error: "Invalid signature." }, { status: 400 });
  }

  let event: { type?: string; data?: { object?: StripeObject } };
  try {
    event = JSON.parse(payload) as typeof event;
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }
  const object = event.data?.object;
  if (!object) return NextResponse.json({ received: true });

  const now = Date.now();

  updateStore((store) => {
    const userId = object.metadata?.userId || object.client_reference_id || null;
    const user =
      (userId ? store.users.find((u) => u.id === userId) : undefined) ??
      (object.customer ? store.users.find((u) => u.stripeCustomerId === object.customer) : undefined);
    if (!user) return;

    const interval: "monthly" | "yearly" =
      object.items?.data?.[0]?.price?.recurring?.interval === "year" || object.metadata?.interval === "yearly"
        ? "yearly"
        : "monthly";

    if (event.type === "checkout.session.completed") {
      const paid = object.payment_status === "paid" || object.payment_status === "no_payment_required";
      if (!paid) return;
      user.plan = "plus";
      user.planInterval = interval;
      user.planStartedAt = new Date(now).toISOString();
      // New subscriptions start with a 1-day free trial; the subscription webhook refines the exact end.
      user.planTrialEndsAt = new Date(now + TRIAL_MS).toISOString();
      user.planRenewsAt = new Date(now + TRIAL_MS + (interval === "yearly" ? 365 : 30) * 86_400_000).toISOString();
      delete user.trialReminderSentAt;
      if (object.customer) user.stripeCustomerId = object.customer;
      return;
    }

    if (object.customer) user.stripeCustomerId = object.customer;

    if (event.type === "customer.subscription.created" || event.type === "customer.subscription.updated") {
      const active = object.status === "active" || object.status === "trialing";
      user.plan = active ? "plus" : "free";
      if (active) {
        user.planInterval = interval;
        const trialEndMs = typeof object.trial_end === "number" ? object.trial_end * 1000 : null;
        const nextTrialEnd = trialEndMs && trialEndMs > now ? new Date(trialEndMs).toISOString() : undefined;
        if (nextTrialEnd && nextTrialEnd !== user.planTrialEndsAt) delete user.trialReminderSentAt;
        if (nextTrialEnd) user.planTrialEndsAt = nextTrialEnd;
        else delete user.planTrialEndsAt;
        user.planRenewsAt = object.current_period_end
          ? new Date(object.current_period_end * 1000).toISOString()
          : user.planRenewsAt;
      } else {
        delete user.planInterval;
        delete user.planRenewsAt;
        delete user.planTrialEndsAt;
        delete user.trialReminderSentAt;
      }
      return;
    }

    if (event.type === "customer.subscription.deleted") {
      user.plan = "free";
      delete user.planInterval;
      delete user.planStartedAt;
      delete user.planRenewsAt;
      delete user.planTrialEndsAt;
      delete user.trialReminderSentAt;
    }
  });

  return NextResponse.json({ received: true });
}
