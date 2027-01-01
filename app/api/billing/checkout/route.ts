import { NextResponse } from "next/server";
import { toPublicUser, getAppUrl, isStripeConfigured } from "@/lib/config";
import { PLUS_PRICES, TRIAL_DAYS, TRIAL_MS } from "@/lib/billing";
import { addDays } from "@/lib/format";
import { readJson, requireUser } from "@/lib/http";
import { updateStore } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const auth = await requireUser();
  if ("response" in auth) return auth.response;
  const user = auth.user;
  const body = await readJson<{ interval?: unknown; demoCard?: unknown }>(req);
  const interval = body?.interval === "yearly" ? "yearly" : "monthly";
  const price = PLUS_PRICES[interval];

  if (!isStripeConfigured()) {
    // Demo/test checkout still requires a card on file. No real card data ever reaches this endpoint:
    // the browser validates the test card locally and sends only its last 4 digits.
    const demoCard =
      body?.demoCard && typeof body.demoCard === "object" ? (body.demoCard as { last4?: unknown; brand?: unknown }) : null;
    if (!demoCard || typeof demoCard.last4 !== "string" || !/^\d{4}$/.test(demoCard.last4)) {
      return NextResponse.json(
        { error: "Add a credit or debit card to start your 1-day free trial.", code: "CARD_REQUIRED" },
        { status: 400 },
      );
    }
    const now = new Date();
    const updated = updateStore((store) => {
      const u = store.users.find((x) => x.id === user.id);
      if (!u) return null;
      const trialEnd = new Date(now.getTime() + TRIAL_MS);
      u.plan = "plus";
      u.planInterval = interval;
      u.planStartedAt = now.toISOString();
      u.planTrialEndsAt = trialEnd.toISOString();
      u.planRenewsAt = addDays(trialEnd, price.days).toISOString();
      delete u.trialReminderSentAt;
      return { ...u };
    });
    if (!updated) return NextResponse.json({ error: "User not found" }, { status: 404 });
    return NextResponse.json({ demo: true, user: toPublicUser(updated) });
  }

  const origin = getAppUrl(req);
  const params = new URLSearchParams();
  params.set("mode", "subscription");
  params.set("success_url", `${origin}/api/billing/complete?session_id={CHECKOUT_SESSION_ID}`);
  params.set("cancel_url", `${origin}/app/settings?checkout=cancel`);
  params.set("customer_email", user.email);
  params.set("client_reference_id", user.id);
  params.set("metadata[userId]", user.id);
  params.set("metadata[plan]", "plus");
  params.set("metadata[interval]", interval);
  params.set("metadata[trialDays]", String(TRIAL_DAYS));
  params.set("line_items[0][quantity]", "1");
  params.set("line_items[0][price_data][currency]", "usd");
  params.set("line_items[0][price_data][unit_amount]", String(price.amount));
  params.set("line_items[0][price_data][recurring][interval]", price.interval);
  params.set("line_items[0][price_data][product_data][name]", price.label);
  // 1-day free trial, then charge automatically. The app warns 8 hours before the charge.
  // Card is REQUIRED to start the trial: payment_method_collection=always + card-only Checkout.
  params.set("subscription_data[trial_period_days]", String(TRIAL_DAYS));
  params.set("subscription_data[trial_settings][end_behavior][missing_payment_method]", "cancel");
  params.set("payment_method_collection", "always");
  params.set("payment_method_types[0]", "card");
  params.set("allow_promotion_codes", "true");

  const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: params,
    cache: "no-store",
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    console.error("[mindwick] Stripe checkout failed", res.status, text.slice(0, 300));
    return NextResponse.json(
      { error: "Couldn't start checkout. Check your Stripe configuration." },
      { status: 502 },
    );
  }
  const session = (await res.json()) as { url?: string };
  if (!session.url) return NextResponse.json({ error: "Stripe returned no checkout URL" }, { status: 502 });
  return NextResponse.json({ url: session.url });
}
