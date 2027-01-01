import { NextResponse } from "next/server";
import { trialWarningFor } from "@/lib/billing";
import { getAppUrl } from "@/lib/config";
import { maybeSendTrialReminder } from "@/lib/reminders";
import { readStore } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Optional cron endpoint: sends the 8-hour trial-ending reminder to every Plus trial user
 * whose warning window is open and who hasn't been emailed yet. Protect with CRON_SECRET.
 * Example: curl -X POST -H "Authorization: Bearer $CRON_SECRET" https://your-domain/api/billing/trial-reminders
 */
export async function POST(req: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) {
    return NextResponse.json({ error: "CRON_SECRET is not configured." }, { status: 503 });
  }
  if (req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  const origin = getAppUrl(req);
  const now = Date.now();
  const due = readStore().users.filter((user) => trialWarningFor(user, now) && !user.trialReminderSentAt);
  const results: Record<string, string> = {};
  for (const user of due) {
    results[user.id] = await maybeSendTrialReminder(user, origin);
  }
  return NextResponse.json({ checked: due.length, results });
}
