"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Clock } from "lucide-react";
import { useApp } from "./AppProvider";
import { formatBillingTime, trialWarningFor } from "@/lib/billing";

/**
 * Shows a clear in-app warning once a 1-day Plus trial is inside its final 8 hours.
 * Rendered after mount so server/client clocks never mismatch.
 */
export default function TrialWarningBanner() {
  const { user } = useApp();
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  if (now === null) return null;
  const warning = trialWarningFor(user, now);
  if (!warning) return null;

  return (
    <div className="trial-banner" role="alert">
      <span className="trial-banner-icon" aria-hidden="true">
        <Clock size={17} />
      </span>
      <p>
        <strong>Free trial ends in about {warning.hoursLeft} {warning.hoursLeft === 1 ? "hour" : "hours"}.</strong> Your
        card will be charged {warning.amountLabel} at {formatBillingTime(warning.endsAt)} unless you cancel first — cancel
        before then and you won&apos;t be charged.
      </p>
      <Link href="/app/settings?tab=plan" className="trial-banner-link">
        Manage or cancel
      </Link>
    </div>
  );
}
