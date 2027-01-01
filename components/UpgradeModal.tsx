"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Check, ShieldCheck, Sparkles } from "lucide-react";
import Modal from "./Modal";
import { useApp } from "./AppProvider";
import { ApiError, api } from "@/lib/client";
import type { UserPublic } from "@/lib/types";

const FEATURES = [
  "Unlimited AI study help — step-by-step, quizzes, flashcards",
  "Photo questions with live vision AI",
  "30 AI humanizer rewrites a day",
  "Saved study library and follow-up questions",
  "One Plus plan for iPhone, Android and desktop",
];

export default function UpgradeModal() {
  const {
    upgradeOpen,
    closeUpgrade,
    upgradeReason,
    user,
    config,
    isPlus,
    refreshUser,
    toast,
  } = useApp();
  const [interval, setIntervalChoice] = useState<"monthly" | "yearly">("yearly");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (upgradeOpen) {
      setError("");
      setBusy(false);
    }
  }, [upgradeOpen]);

  async function startTrial() {
    setBusy(true);
    setError("");
    try {
      const res = await api<{ url?: string; demo?: boolean; user?: UserPublic }>(
        "/api/billing/checkout",
        { method: "POST", body: JSON.stringify({ interval }) },
      );
      if (res.url) {
        window.location.href = res.url;
        return;
      }
      await refreshUser();
      toast("MindWick Plus is active. Unlimited AI help unlocked.", "success");
      closeUpgrade();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't start your trial. Please try again.");
      setBusy(false);
    }
  }

  return (
    <Modal open={upgradeOpen} onClose={closeUpgrade} title={isPlus ? "You're on MindWick Plus" : "Unlock MindWick Plus"} size="md">
      {isPlus ? (
        <div className="upgrade-done">
          <div className="upgrade-done-icon" aria-hidden="true">
            <Sparkles size={22} />
          </div>
          <p>
            Unlimited AI help, smart capture and synced connectors are active on{" "}
            <strong>{user.email}</strong>. Manage your plan in Settings.
          </p>
          <button type="button" className="btn btn--ink" onClick={closeUpgrade}>
            Back to studying
          </button>
        </div>
      ) : (
        <>
          <div className="upgrade-hero">
            <div className="upgrade-badge">
              <Sparkles size={15} aria-hidden="true" /> MindWick Plus
            </div>
            <p className="upgrade-lede">
              {upgradeReason ||
                "Study help without the daily cap — for every class, every night, on every device."}
            </p>
          </div>

          <ul className="upgrade-features">
            {FEATURES.map((feature) => (
              <li key={feature}>
                <span className="upgrade-check" aria-hidden="true">
                  <Check size={14} />
                </span>
                {feature}
              </li>
            ))}
          </ul>

          <div className="upgrade-interval" role="group" aria-label="Billing interval">
            <button
              type="button"
              className={interval === "monthly" ? "is-active" : ""}
              aria-pressed={interval === "monthly"}
              onClick={() => setIntervalChoice("monthly")}
            >
              <span className="upgrade-interval-name">Monthly</span>
              <span className="upgrade-interval-price">$4.99<span>/mo</span></span>
            </button>
            <button
              type="button"
              className={interval === "yearly" ? "is-active" : ""}
              aria-pressed={interval === "yearly"}
              onClick={() => setIntervalChoice("yearly")}
            >
              <span className="upgrade-interval-name">
                Yearly <em>Save 42%</em>
              </span>
              <span className="upgrade-interval-price">$34.99<span>/yr</span></span>
            </button>
          </div>

          {error ? (
            <p className="form-error" role="alert">
              {error}
            </p>
          ) : null}

          <button type="button" className="btn btn--coral btn--full" onClick={startTrial} disabled={busy}>
            {busy ? "Opening checkout…" : "Start 1-day free trial"}
            {!busy && <ArrowRight size={18} aria-hidden="true" />}
          </button>

          <p className="upgrade-fineprint">
            <ShieldCheck size={14} aria-hidden="true" />
            {config.stripeConfigured
              ? "Secure checkout by Stripe. 1 day free, then billed automatically. We'll remind you 8 hours before the charge. Cancel anytime."
              : "Demo mode: starts a 1-day free trial instantly without a card. We'll warn you 8 hours before the charge."}
          </p>
        </>
      )}
    </Modal>
  );
}
