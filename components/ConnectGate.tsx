"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Check, LogOut, ShieldCheck } from "lucide-react";
import Logo from "./Logo";
import BrandLogo, { type BrandName } from "./BrandLogo";
import GoogleSetupModal from "./GoogleSetupModal";
import AiSetupModal from "./AiSetupModal";
import { useApp } from "./AppProvider";
import { api } from "@/lib/client";

const TOOLS: Array<{ name: string; brand: BrandName }> = [
  { name: "Gmail", brand: "gmail" },
  { name: "Calendar", brand: "calendar" },
  { name: "Docs", brand: "drive" },
  { name: "Classroom", brand: "classroom" },
];

/**
 * Two-step connection gate. Shown to any signed-in account (outside the explicit sample
 * preview) until BOTH school tools (Google) and the AI brain (NVIDIA or another configured
 * provider) are connected. Nothing about schoolwork is displayed until both steps are done.
 */
export default function ConnectGate() {
  const { user, config, refreshUser } = useApp();
  const [googleOpen, setGoogleOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const googleDone = user.googleConnected;
  const aiDone = config.aiConfigured;
  const bothDone = googleDone && aiDone;
  const nextStep = !googleDone ? "google" : !aiDone ? "ai" : null;

  // When the last step completes (for example the in-app AI key setup) reload so the
  // server layout lets us into the workspace.
  useEffect(() => {
    if (bothDone) window.location.reload();
  }, [bothDone]);

  function connectGoogle() {
    if (!config.googleConfigured) {
      setGoogleOpen(true);
      return;
    }
    setBusy(true);
    window.location.href = "/api/auth/google?next=/app";
  }

  async function signOut() {
    setBusy(true);
    try {
      await api("/api/auth/logout", { method: "POST" });
    } catch {
      // Even if the request fails, send the browser back to a clean page.
    }
    window.location.href = "/login";
  }

  return (
    <div className="gate">
      <header className="gate-top">
        <Logo href="/" light />
      </header>
      <main className="gate-card">
        <p className="eyebrow gate-eyebrow">Two quick steps</p>
        <h1>{bothDone ? "All connected. Opening Kokako…" : "Connect two things. Then you’re in."}</h1>
        <p className="gate-lede">
          Kokako won&apos;t show any schoolwork until both are on. It&apos;s free, and each button opens a guide that shows
          you exactly where to click.
        </p>

        <div className="gate-steps">
          <section
            className={googleDone ? "is-done" : nextStep === "google" ? "is-next" : undefined}
            aria-labelledby="gate-step-google"
          >
            <div className="gate-step-top">
              <span className="gate-step-num" aria-hidden="true">
                1
              </span>
              <h2 id="gate-step-google">School stuff</h2>
              {googleDone ? (
                <span className="gate-done">
                  <Check size={13} strokeWidth={3} aria-hidden="true" /> Done
                </span>
              ) : (
                nextStep === "google" && <span className="gate-next-tag">Do this next</span>
              )}
            </div>
            <div className="gate-tools" aria-label="Gmail, Calendar, Docs and Classroom">
              {TOOLS.map((tool) => (
                <span key={tool.name}>
                  <BrandLogo name={tool.brand} size={20} /> {tool.name}
                </span>
              ))}
            </div>
            <p>Gmail, Calendar, Docs and Classroom — read-only, so Kokako knows what&apos;s due.</p>
            {googleDone ? (
              <p className="gate-ok">
                <Check size={15} strokeWidth={3} aria-hidden="true" /> Connected as {user.googleEmail ?? "your Google account"}.
              </p>
            ) : (
              <>
                <button type="button" className="btn btn--lime gate-btn" onClick={connectGoogle} disabled={busy}>
                  {busy ? "Opening Google…" : "Connect school stuff"}
                  <ArrowRight size={17} aria-hidden="true" />
                </button>
                {!config.googleConfigured && (
                  <p className="gate-hint">
                    Opens a 6-step guide with copy buttons — about 5 minutes, only once.
                  </p>
                )}
              </>
            )}
          </section>

          <section
            className={aiDone ? "is-done" : nextStep === "ai" ? "is-next" : undefined}
            aria-labelledby="gate-step-ai"
          >
            <div className="gate-step-top">
              <span className="gate-step-num" aria-hidden="true">
                2
              </span>
              <h2 id="gate-step-ai">AI brain</h2>
              {aiDone ? (
                <span className="gate-done">
                  <Check size={13} strokeWidth={3} aria-hidden="true" /> Done
                </span>
              ) : (
                nextStep === "ai" && <span className="gate-next-tag">Do this next</span>
              )}
            </div>
            <p>NVIDIA&apos;s AI answers your questions, spots what to study and helps with writing.</p>
            <p className="gate-hint">Free NVIDIA key · 3 tiny steps · about 2 minutes · no card.</p>
            {aiDone ? (
              <p className="gate-ok">
                <Check size={15} strokeWidth={3} aria-hidden="true" /> Connected
                {config.aiProviderLabel && config.aiProviderLabel !== "Not connected" ? ` · ${config.aiProviderLabel}` : ""}.
              </p>
            ) : (
              <button type="button" className="btn btn--coral gate-btn" onClick={() => setAiOpen(true)}>
                Connect AI brain
                <ArrowRight size={17} aria-hidden="true" />
              </button>
            )}
          </section>
        </div>

        {!bothDone && (
          <p className="gate-privacy">
            <ShieldCheck size={15} aria-hidden="true" /> Nothing is shown until both are connected. Read-only access ·
            revoke anytime · never sold.
          </p>
        )}

        <div className="gate-foot">
          <span>Signed in as {user.email}</span>
          <button type="button" className="gate-signout" onClick={() => void signOut()} disabled={busy}>
            <LogOut size={14} aria-hidden="true" /> Sign out
          </button>
        </div>
      </main>

      {googleOpen && <GoogleSetupModal open next="/app" onClose={() => setGoogleOpen(false)} />}
      {aiOpen && (
        <AiSetupModal
          open
          onClose={() => {
            setAiOpen(false);
            void refreshUser();
          }}
        />
      )}
    </div>
  );
}
