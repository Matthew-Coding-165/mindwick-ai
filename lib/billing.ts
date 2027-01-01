import type { BillingInterval, User } from "./types";

/** One-day free trial, then the subscription renews at the normal price. */
export const TRIAL_DAYS = 1;
export const TRIAL_MS = TRIAL_DAYS * 24 * 60 * 60 * 1000;
/** We warn the student 8 hours before the first charge. */
export const TRIAL_REMINDER_HOURS = 8;
export const TRIAL_REMINDER_MS = TRIAL_REMINDER_HOURS * 60 * 60 * 1000;

export const PLUS_PRICES = {
  monthly: { amount: 499, label: "MindWick Plus — monthly", interval: "month" as const, days: 30 },
  yearly: { amount: 3499, label: "MindWick Plus — annual", interval: "year" as const, days: 365 },
} as const;

export const PLUS_AMOUNT_LABELS: Record<BillingInterval, string> = {
  monthly: "$4.99/month",
  yearly: "$34.99/year",
};

export function plusAmountLabel(interval?: BillingInterval | string | null): string {
  return interval === "yearly" ? PLUS_AMOUNT_LABELS.yearly : PLUS_AMOUNT_LABELS.monthly;
}

/** Human-friendly, deterministic UTC time (safe for SSR + hydration). */
export function formatBillingTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-US", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  });
}

export interface TrialWarning {
  endsAt: string;
  amountLabel: string;
  hoursLeft: number;
  msLeft: number;
}

/**
 * Returns a warning when a Plus trial is within 8 hours of its first charge.
 * Used for the in-app warning banner/alert and the 8-hour reminder email.
 */
export function trialWarningFor(
  user: Pick<User, "plan" | "planInterval" | "planTrialEndsAt">,
  now: number = Date.now(),
): TrialWarning | null {
  if (user.plan !== "plus" || !user.planTrialEndsAt) return null;
  const endsAt = Date.parse(user.planTrialEndsAt);
  if (!Number.isFinite(endsAt)) return null;
  const msLeft = endsAt - now;
  if (msLeft <= 0) return null; // trial finished — normal Plus billing (or canceled)
  if (msLeft > TRIAL_REMINDER_MS) return null; // still more than 8 hours to go
  return {
    endsAt: user.planTrialEndsAt,
    amountLabel: plusAmountLabel(user.planInterval),
    hoursLeft: Math.max(1, Math.ceil(msLeft / 3_600_000)),
    msLeft,
  };
}
