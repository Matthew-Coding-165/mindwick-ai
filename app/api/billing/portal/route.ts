import { NextResponse } from "next/server";
import { getAppUrl, isStripeConfigured } from "@/lib/config";
import { requireUser } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const auth = await requireUser();
  if ("response" in auth) return auth.response;
  if (!isStripeConfigured()) {
    return NextResponse.json({ error: "Stripe is not configured." }, { status: 400 });
  }
  if (!auth.user.stripeCustomerId) {
    return NextResponse.json({ error: "No billing profile yet. Start a subscription first." }, { status: 400 });
  }
  const origin = getAppUrl(req);
  const params = new URLSearchParams({
    customer: auth.user.stripeCustomerId,
    return_url: `${origin}/app/settings`,
  });
  const res = await fetch("https://api.stripe.com/v1/billing_portal/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: params,
    cache: "no-store",
  });
  if (!res.ok) {
    return NextResponse.json({ error: "Couldn't open the billing portal." }, { status: 502 });
  }
  const data = (await res.json()) as { url?: string };
  if (!data.url) return NextResponse.json({ error: "Stripe returned no portal URL." }, { status: 502 });
  return NextResponse.json({ url: data.url });
}
