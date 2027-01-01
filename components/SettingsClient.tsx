"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowUpRight,
  CheckCircle2,
  CreditCard,
  Download,
  Palette,
  Sparkles,
  Trash2,
  UserRound,
} from "lucide-react";
import Tabs, { tabId, tabPanelId } from "./Tabs";
import ThemePicker from "./ThemePicker";
import AiSetupModal from "./AiSetupModal";
import { useApp } from "./AppProvider";
import { ApiError, api } from "@/lib/client";
import { formatBillingTime, plusAmountLabel, trialWarningFor } from "@/lib/billing";
import { cx, formatDue, modeForGrade, modeLabel, todayKey } from "@/lib/format";
import { humanizeLimitFor } from "@/lib/limits";
import type { UserPublic } from "@/lib/types";

const GRADES = [
  "Grade 4",
  "Grade 5",
  "Grade 6",
  "Grade 7",
  "Grade 8",
  "Grade 9",
  "Grade 10",
  "Grade 11",
  "Grade 12",
];

const MODE_LINES: Record<string, string> = {
  together: "Together: picture-first steps with an adult nearby.",
  copilot: "Co-pilot: you lead; a weekly digest can go to a parent.",
  solo: "Solo: your plan, your privacy.",
};

const TABS = ["you", "look", "plan", "ai", "data"] as const;
type SettingsTab = (typeof TABS)[number];

export default function SettingsClient() {
  const params = useSearchParams();
  const { user, config, isPlus, aiUsedToday, openUpgrade, refreshUser, toast } = useApp();
  const tabsId = useId();
  const [tab, setTab] = useState<SettingsTab>(() => {
    const wanted = params.get("tab");
    if (wanted && (TABS as readonly string[]).includes(wanted)) return wanted as SettingsTab;
    return params.get("checkout") ? "plan" : "you";
  });
  const [name, setName] = useState(user.name);
  const [grade, setGrade] = useState(user.grade);
  const [school, setSchool] = useState(user.school ?? "");
  const [saving, setSaving] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [billingBusy, setBillingBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [aiSetupOpen, setAiSetupOpen] = useState(false);
  const [now, setNow] = useState<number | null>(null);
  const checkoutHandled = useRef(false);

  useEffect(() => {
    setNow(Date.now());
  }, []);

  useEffect(() => {
    setName(user.name);
    setGrade(user.grade);
    setSchool(user.school ?? "");
  }, [user.name, user.grade, user.school]);

  useEffect(() => {
    if (checkoutHandled.current) return;
    const status = params.get("checkout");
    if (!status) return;
    checkoutHandled.current = true;
    setTab("plan");
    if (status === "success") {
      void refreshUser().then(() => toast("You're on MindWick Plus. Unlimited AI help is live.", "success"));
    } else if (status === "cancel") {
      toast("Checkout cancelled. No charge was made.", "default");
    } else {
      toast("Checkout didn't finish. You haven't been charged.", "error");
    }
    window.history.replaceState({}, "", "/app/settings?tab=plan");
  }, [params, refreshUser, toast]);

  const mode = modeForGrade(grade);
  const dirty = name.trim() !== user.name || grade !== user.grade || school.trim() !== (user.school ?? "");

  async function saveProfile(event: React.FormEvent) {
    event.preventDefault();
    setProfileError("");
    if (!name.trim()) {
      setProfileError("Name can't be empty.");
      return;
    }
    setSaving(true);
    try {
      await api<{ user: UserPublic }>("/api/me", {
        method: "PATCH",
        body: JSON.stringify({ name: name.trim(), grade, school: school.trim() }),
      });
      await refreshUser();
      toast("Profile updated.", "success");
    } catch (err) {
      setProfileError(err instanceof ApiError ? err.message : "Couldn't save your profile.");
    } finally {
      setSaving(false);
    }
  }

  async function manageBilling() {
    setBillingBusy(true);
    try {
      const res = await api<{ url?: string }>("/api/billing/portal", { method: "POST" });
      if (res.url) {
        window.location.href = res.url;
        return;
      }
      toast("Billing portal didn't return a link.", "error");
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Couldn't open the billing portal.", "error");
    } finally {
      setBillingBusy(false);
    }
  }

  async function downgrade() {
    setBillingBusy(true);
    try {
      await api("/api/billing/downgrade", { method: "POST" });
      await refreshUser();
      toast("Switched back to the Free plan (demo).", "default");
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Couldn't change your plan.", "error");
    } finally {
      setBillingBusy(false);
    }
  }

  async function deleteAccount() {
    const confirmed = window.confirm(
      "Delete your MindWick account and all of its tasks, focus logs, study helps and connector data? This can't be undone.",
    );
    if (!confirmed) return;
    setDeleting(true);
    try {
      await api("/api/account/delete", { method: "POST" });
      window.location.href = "/";
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Couldn't delete your account. Please try again.", "error");
      setDeleting(false);
    }
  }

  const usagePct = Math.min(100, Math.round((aiUsedToday / 5) * 100));
  const humanizeLimit = humanizeLimitFor(user.plan);
  const humanizeUsed = user.humanizeUsesDate === todayKey(new Date()) ? user.humanizeUsesCount ?? 0 : 0;
  const humanizePct = Math.min(100, Math.round((humanizeUsed / humanizeLimit) * 100));
  const panelProps = {
    role: "tabpanel" as const,
    id: tabPanelId(tabsId, tab),
    "aria-labelledby": tabId(tabsId, tab),
  };

  return (
    <div className="page page--settings">
      <section className="page-head settings-head">
        <div>
          <p className="eyebrow">Settings</p>
          <h2 className="page-title">Make MindWick yours.</h2>
        </div>
      </section>

      <Tabs
        baseId={tabsId}
        label="Settings sections"
        value={tab}
        onChange={(next) => setTab(next as SettingsTab)}
        className="settings-tabs"
        items={[
          { id: "you", label: "You", icon: <UserRound size={16} /> },
          { id: "look", label: "Look", icon: <Palette size={16} /> },
          { id: "plan", label: "Plan", icon: <CreditCard size={16} /> },
          { id: "ai", label: "AI", icon: <Sparkles size={16} /> },
          { id: "data", label: "Data", icon: <CheckCircle2 size={16} /> },
        ]}
      />

      {/* YOU */}
      {tab === "you" && (
        <div {...panelProps} className="settings-panel">
          <section className="card settings-card settings-card--narrow" aria-labelledby="settings-profile">
            <div className="settings-card-head">
              <div>
                <p className="eyebrow">Profile</p>
                <h3 id="settings-profile">Who&apos;s studying?</h3>
              </div>
            </div>
            <form className="settings-form" onSubmit={saveProfile}>
              <div className="field">
                <label htmlFor="settings-name">Name</label>
                <input
                  id="settings-name"
                  className="input"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={60}
                  autoComplete="given-name"
                />
              </div>
              <div className="settings-two">
                <div className="field">
                  <label htmlFor="settings-grade">Grade</label>
                  <select
                    id="settings-grade"
                    className="input input--select"
                    value={grade}
                    onChange={(e) => setGrade(e.target.value)}
                  >
                    {GRADES.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="settings-school">
                    School <span className="label-soft">optional</span>
                  </label>
                  <input
                    id="settings-school"
                    className="input"
                    type="text"
                    placeholder="e.g. Northgate High"
                    value={school}
                    onChange={(e) => setSchool(e.target.value)}
                    maxLength={80}
                    autoComplete="organization"
                  />
                </div>
              </div>
              <div className="mode-preview">
                <span className="tag tag--green">{modeLabel(mode)} mode</span>
                <p>{MODE_LINES[mode]}</p>
              </div>
              <p className="settings-account-line">
                {user.isDemo ? "Demo account" : "Signed in with Google"} · {user.email}
              </p>
              {profileError && (
                <p className="form-error" role="alert">
                  {profileError}
                </p>
              )}
              <div className="settings-actions">
                <button type="submit" className="btn btn--ink" disabled={!dirty || saving}>
                  {saving ? "Saving…" : "Save changes"}
                </button>
                {dirty && (
                  <button
                    type="button"
                    className="btn btn--ghost"
                    onClick={() => {
                      setName(user.name);
                      setGrade(user.grade);
                      setSchool(user.school ?? "");
                      setProfileError("");
                    }}
                    disabled={saving}
                  >
                    Reset
                  </button>
                )}
              </div>
            </form>
          </section>
        </div>
      )}

      {/* LOOK */}
      {tab === "look" && (
        <div {...panelProps} className="settings-panel">
          <section className="card settings-card settings-card--narrow" aria-labelledby="settings-look">
            <div className="settings-card-head">
              <div>
                <p className="eyebrow">Colour</p>
                <h3 id="settings-look">Pick your palette.</h3>
              </div>
            </div>
            <ThemePicker />
            <div className="look-preview" aria-hidden="true">
              <span className="lime-tag">Now</span>
              <span className="btn btn--lime btn--sm">Start focus</span>
              <span className="btn btn--coral btn--sm">Help me learn</span>
              <span className="btn btn--ink btn--sm">Save changes</span>
            </div>
          </section>
        </div>
      )}

      {/* PLAN */}
      {tab === "plan" && (
        <div {...panelProps} className="settings-panel">
          <section
            className={cx("card settings-card plan-card-settings settings-card--narrow", isPlus && "is-plus")}
            aria-labelledby="settings-plan"
          >
            <div className="settings-card-head">
              <div>
                <p className="eyebrow">Plan</p>
                <h3 id="settings-plan">Your MindWick plan</h3>
              </div>
              <span className={cx("plan-pill", isPlus ? "plan-pill--plus" : "plan-pill--free")}>
                {isPlus ? "MindWick Plus" : "Free"}
              </span>
            </div>

            {isPlus ? (
              <>
                <div className="plan-price-row">
                  <strong className="num">{user.planInterval === "yearly" ? "$34.99" : "$4.99"}</strong>
                  <span>{user.planInterval === "yearly" ? "per year" : "per month"}</span>
                </div>
                {now !== null && user.planTrialEndsAt && Date.parse(user.planTrialEndsAt) > now ? (
                  <div className="trial-plan-note" role="status">
                    <strong>
                      {trialWarningFor(user, now)
                        ? `Trial ends in about ${trialWarningFor(user, now)?.hoursLeft} ${trialWarningFor(user, now)?.hoursLeft === 1 ? "hour" : "hours"}.`
                        : "1-day free trial is active."}
                    </strong>{" "}
                    Your card will be charged {plusAmountLabel(user.planInterval)} at{" "}
                    {formatBillingTime(user.planTrialEndsAt)} unless you cancel first. We&apos;ll warn you 8 hours before the
                    charge.
                  </div>
                ) : null}
                <p className="plan-copy">
                  Unlimited AI help, photo questions, every study mode and {humanizeLimit} humanizer rewrites a day.
                  {user.planTrialEndsAt && now !== null && Date.parse(user.planTrialEndsAt) <= now && user.planRenewsAt ? (
                    <>
                      {" "}
                      Renews <strong>{formatDue(user.planRenewsAt)}</strong>.
                    </>
                  ) : user.planRenewsAt && now !== null && !user.planTrialEndsAt ? (
                    <>
                      {" "}
                      Renews <strong>{formatDue(user.planRenewsAt)}</strong>.
                    </>
                  ) : null}
                </p>
                <div className="usage-block">
                  <div className="usage-row">
                    <span>Humanizer rewrites today</span>
                    <strong className="num">{humanizeUsed} / {humanizeLimit}</strong>
                  </div>
                  <div
                    className="usage-meter"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={humanizeLimit}
                    aria-valuenow={humanizeUsed}
                    aria-label="Humanizer rewrites used today"
                  >
                    <span style={{ width: `${humanizePct}%` }} />
                  </div>
                  <p className="usage-note">{humanizeLimit} a day included with Plus. Resets every day.</p>
                </div>
                {user.stripeCustomerId ? (
                  <button type="button" className="btn btn--ink" onClick={() => void manageBilling()} disabled={billingBusy}>
                    {billingBusy ? "Opening…" : "Manage billing"} <ArrowUpRight size={16} aria-hidden="true" />
                  </button>
                ) : (
                  <>
                    <p className="demo-note">
                      Demo subscription — no card was charged.{" "}
                      {config.stripeConfigured
                        ? "Use Manage billing after a real checkout."
                        : "Add Stripe keys to accept real payments."}
                    </p>
                    <button type="button" className="btn btn--ghost" onClick={() => void downgrade()} disabled={billingBusy}>
                      {billingBusy ? "Switching…" : "Switch back to Free (demo)"}
                    </button>
                  </>
                )}
              </>
            ) : (
              <>
                <div className="plan-price-row">
                  <strong className="num">$0</strong>
                  <span>free forever</span>
                </div>
                <div className="usage-block">
                  <div className="usage-row">
                    <span>AI helps today</span>
                    <strong className="num">{aiUsedToday} / 5</strong>
                  </div>
                  <div
                    className="usage-meter"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={5}
                    aria-valuenow={aiUsedToday}
                    aria-label="Free AI helps used today"
                  >
                    <span style={{ width: `${usagePct}%` }} />
                  </div>
                  <p className="usage-note">Resets every day. Planner, focus, library and connectors stay free.</p>
                </div>
                <div className="usage-block">
                  <div className="usage-row">
                    <span>Humanizer rewrites today</span>
                    <strong className="num">{humanizeUsed} / {humanizeLimit}</strong>
                  </div>
                  <div
                    className="usage-meter"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={humanizeLimit}
                    aria-valuenow={humanizeUsed}
                    aria-label="Humanizer rewrites used today"
                  >
                    <span style={{ width: `${humanizePct}%` }} />
                  </div>
                  <p className="usage-note">Free plan: {humanizeLimit} rewrites a day. Plus gets {humanizeLimitFor("plus")}.</p>
                </div>
                <button type="button" className="btn btn--coral" onClick={() => openUpgrade()}>
                  <Sparkles size={16} aria-hidden="true" /> Start 1-day free trial
                </button>
                <p className="upgrade-fineprint">
                  {config.stripeConfigured
                    ? "Card required at checkout. 1 day free, then $4.99/mo or $34.99/yr. We warn you 8 hours before the charge. Cancel anytime."
                    : "Card required for the 1-day free trial (demo uses a test card only). Then $4.99/mo or $34.99/yr; 8-hour warning before the charge."}
                </p>
              </>
            )}
          </section>
        </div>
      )}

      {/* AI */}
      {tab === "ai" && (
        <div {...panelProps} className="settings-panel">
          <section className="card settings-card settings-card--narrow" aria-labelledby="settings-ai">
            <div className="settings-card-head">
              <div>
                <p className="eyebrow">AI helper</p>
                <h3 id="settings-ai">Ask MindWick&apos;s brain</h3>
              </div>
              <span className={cx("tag", config.aiConfigured ? "tag--green" : "tag--demo")}>
                {config.aiConfigured ? "Connected" : "Demo tutor"}
              </span>
            </div>

            {config.aiConfigured ? (
              <div className="ai-status">
                <p className="ai-status-lede">
                  Live answers and Humanizer rewrites are on with <strong>{friendlyModel(config.aiModel)}</strong>
                  {config.aiProviderLabel && config.aiProviderLabel !== "Not connected" ? (
                    <>
                      {" "}
                      via <strong>{config.aiProviderLabel}</strong>
                    </>
                  ) : null}
                  .
                </p>
                <div className="ai-status-rows">
                  <div>
                    <span>Ask MindWick (text &amp; photos)</span>
                    <strong>Ready</strong>
                  </div>
                  <div>
                    <span>Humanizer</span>
                    <strong>Ready</strong>
                  </div>
                  <div>
                    <span>Free plan</span>
                    <strong>5 helps · 3 rewrites a day</strong>
                  </div>
                </div>
                {config.aiKeySource === "store" ? (
                  <button type="button" className="btn btn--ghost" onClick={() => setAiSetupOpen(true)}>
                    Replace API key
                  </button>
                ) : (
                  <p className="settings-note">Set up by the workspace owner.</p>
                )}
              </div>
            ) : (
              <div className="ai-disconnected">
                <p className="ai-status-lede">
                  You&apos;re using sample answers and the demo humanizer. Add a <strong>free NVIDIA key</strong> for live
                  answers on any question or photo, plus full natural rewrites. About 2 minutes, no card.
                </p>
                <button type="button" className="btn btn--coral" onClick={() => setAiSetupOpen(true)}>
                  <Sparkles size={16} aria-hidden="true" /> Connect AI with NVIDIA
                </button>
              </div>
            )}

            <p className="settings-privacy-line">
              Plans, not answers: MindWick won&apos;t sit an exam for you, and your data is never sold.{" "}
              <Link href="/privacy" className="quiet-link">
                Privacy
              </Link>
            </p>
          </section>
        </div>
      )}

      {/* DATA */}
      {tab === "data" && (
        <div {...panelProps} className="settings-panel">
          <section className="card settings-card settings-card--narrow" aria-labelledby="settings-data-heading">
            <div className="settings-card-head">
              <div>
                <p className="eyebrow">Your data</p>
                <h3 id="settings-data-heading">Yours to keep or delete.</h3>
              </div>
            </div>
            <p className="settings-note">
              Download a JSON copy of your tasks, focus log, study helps and connector data — or delete your account for
              good. Signing out only ends this session.
            </p>
            <div className="settings-data-actions">
              <a href="/api/account/export" className="btn btn--ghost" download>
                <Download size={16} aria-hidden="true" /> Download my data
              </a>
              <button type="button" className="btn settings-danger-btn" onClick={() => void deleteAccount()} disabled={deleting}>
                <Trash2 size={16} aria-hidden="true" /> {deleting ? "Deleting…" : "Delete account"}
              </button>
            </div>
            <p className="settings-privacy-line">
              <CheckCircle2 size={14} aria-hidden="true" /> Questions? <strong>support@mindwick.ai</strong>
            </p>
          </section>
        </div>
      )}

      {aiSetupOpen && <AiSetupModal open onClose={() => setAiSetupOpen(false)} />}
    </div>
  );
}

function friendlyModel(model: string): string {
  if (/nemotron-3-ultra/i.test(model)) return "NVIDIA Nemotron 3 Ultra 550B";
  if (/nemotron/i.test(model)) return "NVIDIA Nemotron";
  if (!model) return "AI";
  return model;
}
