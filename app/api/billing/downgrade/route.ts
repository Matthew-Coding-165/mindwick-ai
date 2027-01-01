import { NextResponse } from "next/server";
import { toPublicUser } from "@/lib/config";
import { requireUser } from "@/lib/http";
import { updateStore } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Demo-only downgrade. Real Stripe subscriptions are managed through the billing portal. */
export async function POST() {
  const auth = await requireUser();
  if ("response" in auth) return auth.response;
  if (auth.user.stripeCustomerId) {
    return NextResponse.json(
      { error: "Manage your subscription through the billing portal." },
      { status: 400 },
    );
  }
  const updated = updateStore((store) => {
    const u = store.users.find((x) => x.id === auth.user.id);
    if (!u) return null;
    u.plan = "free";
    delete u.planInterval;
    delete u.planStartedAt;
    delete u.planRenewsAt;
    return { ...u };
  });
  if (!updated) return NextResponse.json({ error: "User not found" }, { status: 404 });
  return NextResponse.json({ user: toPublicUser(updated) });
}
