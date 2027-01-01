"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowUpRight,
  CalendarDays,
  Check,
  CheckCircle2,
  CreditCard,
  Download,
  FileText,
  GraduationCap,
  Loader2,
  Lock,
  Mail,
  Plug,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserRound,
} from "lucide-react";
import BrandLogo, { type BrandName } from "./BrandLogo";
import AiSetupModal from "./AiSetupModal";
import { useApp } from "./AppProvider";
import { ApiError, api } from "@/lib/client";
import {
  cx,
  formatDue,
  formatLongDate,
  modeForGrade,
  modeLabel,
} from "@/lib/format";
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

const MODE_DESCRIPTIONS: Record<string, string> = {
  together: "Together: an adult helps capture and Cue shows picture-first steps.",
  copilot: "Co-pilot: the student leads, with a weekly help digest for parents.",
  solo: "Solo: student-owned plan and privacy; sharing is optional.",
};

export default function SettingsClient() {
  const params = useSearchParams();
  const { user, config, isPlus, aiUsedToday, openUpgrade, refreshUser, toast } = useApp();
  const [name, setName] = useState(user.name);
  const [grade, setGrade] = useState(user.grade);
  const [school, setSchool] = useState(user.school ?? "");
  const [saving, setSaving] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [billingBusy, setBillingBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [aiSetupOpen, setAiSetupOpen] = useState(false);
  const checkoutHandled = useRef(false);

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
    if (status === "success") {
      void refreshUser().then(() => toast("You're on Cue Plus. Unlimited AI help is live.", "success"));
    } else if (status === "cancel") {
      toast("Checkout cancelled. No charge was made.", "default");
    } else {
      toast("Checkout didn't finish. You haven't been charged.", "error");
    }
    window.history.replaceState({}, "", "/app/settings");
  }, [params, refreshUser, toast]);

  const mode = modeForGrade(grade);
  const dirty =
    name.trim() !== user.name || grade !== user.grade || school.trim() !== (user.school ?? "");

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
      "Delete your Cue account and all of its tasks, focus logs, study helps and connector data? This can't be undone.",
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

  return (
    <div className="page page--settings">
      <section className="page-head">
        <div>
          <p className="eyebrow">Settings</p>
          <h2 className="page-title">Your space, your rules.</h2>
          <p className="page-sub">Tune your study profile, manage Cue Plus, and see what&apos;s connected.</p>
        </div>
      </section>

      <div className="settings-grid">
        {/* PROFILE */}
        <section className="card settings-card" aria-labelledby="settings-profile">
          <div className="settings-card-head">
            <span className="settings-icon">
              <UserRound size={19} aria-hidden="true" />
            </span>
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
            <div className="field">
              <label htmlFor="settings-email">Email</label>
              <input id="settings-email" className="input" type="email" value={user.email} readOnly disabled />
              <p className="field-hint">
                {user.isDemo ? "Demo account. Sign in with Google to use your own email." : "Signed in with Google."}
              </p>
            </div>
            <div className="field">
              <label htmlFor="settings-school">School <span className="label-soft">optional</span></label>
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
              <p className="field-hint">Used only to tailor test suggestions to your grade and school.</p>
            </div>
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
            <div className="mode-preview">
              <span className="tag tag--green">{modeLabel(mode)} mode</span>
              <p>{MODE_DESCRIPTIONS[mode]}</p>
            </div>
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

        {/* PLAN */}
        <section className={cx("card settings-card plan-card-settings", isPlus && "is-plus")} aria-labelledby="settings-plan">
          <div className="settings-card-head">
            <span className="settings-icon">
              <CreditCard size={19} aria-hidden="true" />
            </span>
            <div>
              <p className="eyebrow">Subscription</p>
              <h3 id="settings-plan">Your Cue plan</h3>
            </div>
            <span className={cx("plan-pill", isPlus ? "plan-pill--plus" : "plan-pill--free")}>
              {isPlus ? "Cue Plus" : "Free"}
            </span>
          </div>

          {isPlus ? (
            <>
              <div className="plan-price-row">
                <strong className="num">{user.planInterval === "yearly" ? "$34.99" : "$4.99"}</strong>
                <span>{user.planInterval === "yearly" ? "per year" : "per month"}</span>
              </div>
              <p className="plan-copy">
                Unlimited AI help, photo questions and every study mode are active.
                {user.planRenewsAt ? (
                  <>
                    {" "}
                    Next renewal: <strong>{formatDue(user.planRenewsAt)}</strong>.
                  </>
                ) : null}
              </p>
              <ul className="plan-feature-list">
                <li><Check size={15} aria-hidden="true" /> Unlimited AI study help</li>
                <li><Check size={15} aria-hidden="true" /> Photo questions with live AI</li>
                <li><Check size={15} aria-hidden="true" /> All study modes and saved library</li>
              </ul>
              {user.stripeCustomerId ? (
                <button type="button" className="btn btn--ink" onClick={() => void manageBilling()} disabled={billingBusy}>
                  {billingBusy ? "Opening…" : "Manage billing"} <ArrowUpRight size={16} aria-hidden="true" />
                </button>
              ) : (
                <>
                  <p className="demo-note">
                    Demo subscription — no card was charged. {config.stripeConfigured ? "Add a payment method through checkout to make it live." : "Add Stripe keys to accept real payments."}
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
                <div className="usage-meter" role="progressbar" aria-valuemin={0} aria-valuemax={5} aria-valuenow={aiUsedToday} aria-label="Free AI helps used today">
                  <span style={{ width: `${usagePct}%` }} />
                </div>
                <p className="usage-note">Resets every day. Your planner, focus timer, library and connectors stay free.</p>
              </div>
              <ul className="plan-feature-list">
                <li><Check size={15} aria-hidden="true" /> 5 AI helps per day (explain, steps, quiz, cards)</li>
                <li><Check size={15} aria-hidden="true" /> Planner, tiny steps and focus timer</li>
                <li><Check size={15} aria-hidden="true" /> Read-only Gmail, Calendar, Docs & Classroom</li>
              </ul>
              <button type="button" className="btn btn--coral" onClick={() => openUpgrade()}>
                <Sparkles size={16} aria-hidden="true" /> Start 7-day free trial
              </button>
              <p className="upgrade-fineprint">
                <ShieldCheck size={14} aria-hidden="true" />
                {config.stripeConfigured
                  ? "$4.99/mo or $34.99/yr after the trial. Cancel anytime."
                  : "Demo mode: upgrade activates instantly. Add Stripe keys for real billing."}
              </p>
            </>
          )}
        </section>

        {/* CONNECTIONS */}
        <section className="card settings-card" aria-labelledby="settings-connections">
          <div className="settings-card-head">
            <span className="settings-icon">
              <Plug size={19} aria-hidden="true" />
            </span>
            <div>
              <p className="eyebrow">Connectors</p>
              <h3 id="settings-connections">Built-in school connections</h3>
            </div>
            <Link href="/app/connectors" className="quiet-link settings-card-link">
              Manage <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          </div>
          <div className="settings-connections">
            {(
              [
                { name: "Gmail", brand: "gmail" },
                { name: "Google Calendar", brand: "calendar" },
                { name: "Docs & Drive", brand: "drive" },
                { name: "Google Classroom", brand: "classroom" },
              ] as Array<{ name: string; brand: BrandName }>
            ).map((item) => (
              <div key={item.name} className="settings-conn-row">
                <BrandLogo name={item.brand} size={32} />
                <strong>{item.name}</strong>
                <span className={cx("tag", user.googleConnected ? "tag--green" : "tag--demo")}>
                  {user.googleConnected ? "Live · read-only" : "Demo · read-only"}
                </span>
              </div>
            ))}
          </div>
          <p className="settings-note">
            {user.googleConnected
              ? `Connected as ${user.googleEmail ?? "your Google account"}. Cue only reads; it never sends, edits or deletes.`
              : "You're viewing demo data. Connect Google on the Connectors page to read your real school account."}
          </p>
        </section>

        {/* AI HELPER */}
        <section className="card settings-card" aria-labelledby="settings-ai">
          <div className="settings-card-head">
            <span className="settings-icon">
              <Sparkles size={19} aria-hidden="true" />
            </span>
            <div>
              <p className="eyebrow">AI helper</p>
              <h3 id="settings-ai">Ask Cue&apos;s brain</h3>
            </div>
            <span className={cx("tag", config.aiConfigured ? "tag--green" : "tag--demo")}>
              {config.aiConfigured ? "Connected" : "Not connected"}
            </span>
          </div>

          {config.aiConfigured ? (
            <div className="ai-status">
              <p className="ai-status-lede">
                Live answers are on. Cue is using <strong>{friendlyModel(config.aiModel)}</strong>
                {config.aiProviderLabel && config.aiProviderLabel !== "Not connected" ? (
                  <>
                    {" "}
                    through <strong>{config.aiProviderLabel}</strong>
                  </>
                ) : null}
                .
              </p>
              <div className="ai-status-rows">
                <div>
                  <span>Text questions</span>
                  <strong>Ready</strong>
                </div>
                <div>
                  <span>Photo questions</span>
                  <strong>Ready</strong>
                </div>
                <div>
                  <span>Free plan</span>
                  <strong>5 AI helps a day</strong>
                </div>
              </div>
              {config.aiKeySource === "store" ? (
                <button type="button" className="btn btn--ghost" onClick={() => setAiSetupOpen(true)}>
                  Replace API key
                </button>
              ) : (
                <p className="settings-note">This site&apos;s AI is set up by the workspace owner.</p>
              )}
            </div>
          ) : (
            <div className="ai-disconnected">
              <p className="ai-status-lede">
                Right now you&apos;re using the built-in sample tutor. Connect a <strong>free NVIDIA API key</strong> to get
                real answers for any question or photo. It takes about 2 minutes and needs no credit card.
              </p>
              <button type="button" className="btn btn--coral" onClick={() => setAiSetupOpen(true)}>
                <Sparkles size={16} aria-hidden="true" /> Connect AI with NVIDIA
              </button>
              <p className="settings-note">
                Step-by-step instructions are in the setup guide. You can keep using the planner and connectors while you
                decide.
              </p>
            </div>
          )}

          <div className="ai-privacy-notes">
            <p>
              <ShieldCheck size={15} aria-hidden="true" />
              <span>
                <strong>Plans, never pretends.</strong> Cue walks through the steps and checks your understanding. It
                won&apos;t impersonate you or sit a live exam.
              </span>
            </p>
            <p>
              <Lock size={15} aria-hidden="true" />
              <span>
                <strong>Your data stays yours.</strong> Student content is never sold, and Cue doesn&apos;t use it to train
                external AI models.
              </span>
            </p>
          </div>
        </section>
      </div>

      <section className="card settings-data-card" aria-labelledby="settings-data-heading">
        <div>
          <p className="eyebrow">Data &amp; account</p>
          <h3 id="settings-data-heading">Take it with you, or delete it.</h3>
          <p>
            Download a JSON copy of your tasks, focus log, study helps and cached connector data — or delete your Cue account
            entirely. Signing out only ends this session; deleting removes your data from this workspace.
          </p>
        </div>
        <div className="settings-data-actions">
          <a href="/api/account/export" className="btn btn--ghost" download>
            <Download size={16} aria-hidden="true" /> Download my data
          </a>
          <button type="button" className="btn settings-danger-btn" onClick={() => void deleteAccount()} disabled={deleting}>
            <Trash2 size={16} aria-hidden="true" /> {deleting ? "Deleting…" : "Delete account"}
          </button>
        </div>
      </section>

      <section className="settings-foot-note">
        <CheckCircle2 size={16} aria-hidden="true" />
        <span>
          Questions about privacy or billing? Email <strong>support@cue.study</strong>. We never sell student data, and you
          can disconnect Google at any time from Connectors.
        </span>
      </section>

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
