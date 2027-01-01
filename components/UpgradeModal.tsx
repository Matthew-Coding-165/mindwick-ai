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

function digitsOnly(value: string): string {
  return value.replace(/\D/g, "");
}

function formatCardNumber(raw: string): string {
  const digits = digitsOnly(raw).slice(0, 16);
  return digits.replace(/(.{4})/g, "$1 ").trim();
}

function formatExpiry(raw: string): string {
  const digits = digitsOnly(raw).slice(0, 4);
  return digits.length <= 2 ? digits : `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

function luhnValid(digits: string): boolean {
  if (!/^\d{13,19}$/.test(digits)) return false;
  let sum = 0;
  let alternate = false;
  for (let index = digits.length - 1; index >= 0; index -= 1) {
    let n = Number(digits[index]);
    if (alternate) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    alternate = !alternate;
  }
  return sum % 10 === 0;
}

function demoCardError(name: string, number: string, expiry: string, cvc: string): string {
  if (name.trim().length < 2) return "Add the name on the card.";
  const digits = digitsOnly(number);
  if (!luhnValid(digits)) return "That card number doesn't look right. In demo mode use 4242 4242 4242 4242.";
  const match = expiry.match(/^(\d{2})\/(\d{2})$/);
  if (!match) return "Enter the expiry date as MM/YY.";
  const month = Number(match[1]);
  const year = 2000 + Number(match[2]);
  if (month < 1 || month > 12) return "Expiry month must be between 01 and 12.";
  if (new Date(year, month, 1) <= new Date()) return "That card has expired.";
  if (!/^\d{3,4}$/.test(cvc.trim())) return "Enter the 3 or 4 digit CVC.";
  return "";
}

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
  const [showCardForm, setShowCardForm] = useState(false);
  const [cardName, setCardName] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvc, setCardCvc] = useState("");

  useEffect(() => {
    if (upgradeOpen) {
      setError("");
      setBusy(false);
      setShowCardForm(false);
    }
  }, [upgradeOpen]);

  function fillTestCard() {
    setCardName("Test Student");
    setCardNumber("4242 4242 4242 4242");
    setCardExpiry("12/34");
    setCardCvc("123");
    setError("");
  }

  async function startTrial() {
    setError("");
    if (!config.stripeConfigured) {
      if (!showCardForm) {
        setShowCardForm(true);
        return;
      }
      const cardProblem = demoCardError(cardName, cardNumber, cardExpiry, cardCvc);
      if (cardProblem) {
        setError(cardProblem);
        return;
      }
    }
    setBusy(true);
    try {
      const demoCard = !config.stripeConfigured
        ? { last4: digitsOnly(cardNumber).slice(-4), brand: "card" }
        : undefined;
      const res = await api<{ url?: string; demo?: boolean; user?: UserPublic }>(
        "/api/billing/checkout",
        { method: "POST", body: JSON.stringify({ interval, ...(demoCard ? { demoCard } : {}) }) },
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

          {!config.stripeConfigured && showCardForm && (
            <div className="demo-card-box">
              <div className="demo-card-head">
                <strong>Card required for the free trial</strong>
                <button type="button" className="text-btn text-btn--coral" onClick={fillTestCard} disabled={busy}>
                  Use test card 4242…
                </button>
              </div>
              <p>
                Stripe isn&apos;t connected yet, so this is a safe demo step — <strong>never enter a real card here</strong>.
                With Stripe connected, the card form is on Stripe&apos;s secure Checkout page.
              </p>
              <div className="field">
                <label htmlFor="demo-card-name">Name on card</label>
                <input
                  id="demo-card-name"
                  className="input"
                  type="text"
                  placeholder="Test Student"
                  value={cardName}
                  onChange={(e) => setCardName(e.target.value)}
                  autoComplete="off"
                  disabled={busy}
                />
              </div>
              <div className="field">
                <label htmlFor="demo-card-number">Card number</label>
                <input
                  id="demo-card-number"
                  className="input"
                  type="text"
                  inputMode="numeric"
                  placeholder="4242 4242 4242 4242"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                  autoComplete="off"
                  disabled={busy}
                />
              </div>
              <div className="demo-card-row">
                <div className="field">
                  <label htmlFor="demo-card-expiry">Expiry</label>
                  <input
                    id="demo-card-expiry"
                    className="input"
                    type="text"
                    inputMode="numeric"
                    placeholder="MM/YY"
                    value={cardExpiry}
                    onChange={(e) => setCardExpiry(formatExpiry(e.target.value))}
                    autoComplete="off"
                    disabled={busy}
                  />
                </div>
                <div className="field">
                  <label htmlFor="demo-card-cvc">CVC</label>
                  <input
                    id="demo-card-cvc"
                    className="input"
                    type="text"
                    inputMode="numeric"
                    placeholder="123"
                    value={cardCvc}
                    onChange={(e) => setCardCvc(digitsOnly(e.target.value).slice(0, 4))}
                    autoComplete="off"
                    disabled={busy}
                  />
                </div>
              </div>
            </div>
          )}

          {error ? (
            <p className="form-error" role="alert">
              {error}
            </p>
          ) : null}

          <button type="button" className="btn btn--coral btn--full" onClick={() => void startTrial()} disabled={busy}>
            {busy
              ? "Opening secure checkout…"
              : config.stripeConfigured
                ? "Continue to secure checkout"
                : showCardForm
                  ? "Add card & start 1-day free trial"
                  : "Start 1-day free trial"}
            {!busy && <ArrowRight size={18} aria-hidden="true" />}
          </button>

          <p className="upgrade-fineprint">
            <ShieldCheck size={14} aria-hidden="true" />
            {config.stripeConfigured
              ? "Card required at checkout. $0 today — 1 day free, then billed automatically ($4.99/mo or $34.99/yr). We'll warn you 8 hours before the charge. Cancel anytime."
              : "Card required for the free trial. Demo/test mode uses a test card only — no real card is processed. $0 today, then $4.99/mo or $34.99/yr after 1 day; 8-hour warning before the charge."}
          </p>
        </>
      )}
    </Modal>
  );
}
