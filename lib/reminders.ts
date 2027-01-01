import { formatBillingTime, trialWarningFor } from "./billing";
import { updateStore } from "./store";
import type { User } from "./types";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Sends the 8-hours-before-charge reminder for a 1-day Plus free trial.
 * Uses Resend when RESEND_API_KEY + EMAIL_FROM are configured; otherwise the in-app
 * warning banner and Settings plan notice still appear for the user.
 */
export async function maybeSendTrialReminder(
  user: User,
  origin: string,
): Promise<"sent" | "not_due" | "already_sent" | "not_configured" | "failed"> {
  const warning = trialWarningFor(user);
  if (!warning) return "not_due";
  if (user.trialReminderSentAt) return "already_sent";

  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = (process.env.EMAIL_FROM || process.env.RESEND_FROM)?.trim();
  if (!apiKey || !from) return "not_configured";

  const base = origin.replace(/\/+$/, "");
  const endsAt = formatBillingTime(warning.endsAt);
  const subject = `MindWick AI: your free trial ends in ${warning.hoursLeft}h — ${warning.amountLabel} charge coming`;
  const manageUrl = `${base}/app/settings?tab=plan`;
  const text = [
    `Hi ${user.name || "there"},`,
    "",
    `Your 1-day MindWick AI Plus free trial ends at ${endsAt} (about ${warning.hoursLeft} hours from now).`,
    `After that, your card will be charged ${warning.amountLabel} unless you cancel first.`,
    "",
    `Manage or cancel your plan: ${manageUrl}`,
    "",
    "If you cancel before the trial ends, you won't be charged.",
    "",
    "— MindWick AI",
  ].join("\n");
  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.55;color:#16231d">
      <p>Hi ${escapeHtml(user.name || "there")},</p>
      <p>Your <strong>1-day MindWick AI Plus free trial</strong> ends at <strong>${escapeHtml(endsAt)}</strong> (about ${warning.hoursLeft} hours from now).</p>
      <p>After that, your card will be charged <strong>${escapeHtml(warning.amountLabel)}</strong> unless you cancel first.</p>
      <p><a href="${escapeHtml(manageUrl)}" style="display:inline-block;padding:12px 18px;border-radius:999px;background:#16231d;color:#fbf7ee;text-decoration:none;font-weight:700">Manage or cancel your plan</a></p>
      <p>If you cancel before the trial ends, you won't be charged.</p>
      <p>— MindWick AI</p>
    </div>
  `;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to: [user.email], subject, text, html }),
      cache: "no-store",
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      console.error("[mindwick] trial reminder email failed", res.status, body.slice(0, 200));
      return "failed";
    }
    updateStore((store) => {
      const stored = store.users.find((u) => u.id === user.id);
      if (stored) stored.trialReminderSentAt = new Date().toISOString();
    });
    return "sent";
  } catch (error) {
    console.error("[mindwick] trial reminder email error", error);
    return "failed";
  }
}
