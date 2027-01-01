"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Copy, ExternalLink, ShieldCheck } from "lucide-react";
import Modal from "./Modal";
import BrandLogo, { type BrandName } from "./BrandLogo";
import { useApp } from "./AppProvider";
import { ApiError, api } from "@/lib/client";
import type { ClientConfig } from "@/lib/types";

const APIS: Array<{ name: string; brand: BrandName; url: string }> = [
  { name: "Gmail API", brand: "gmail", url: "https://console.cloud.google.com/apis/library/gmail.googleapis.com" },
  { name: "Google Calendar API", brand: "calendar", url: "https://console.cloud.google.com/apis/library/calendar-json.googleapis.com" },
  { name: "Google Drive API", brand: "drive", url: "https://console.cloud.google.com/apis/library/drive.googleapis.com" },
  { name: "Google Classroom API", brand: "classroom", url: "https://console.cloud.google.com/apis/library/classroom.googleapis.com" },
];

const SCOPES: Array<{ key: string; label: string; url: string }> = [
  { key: "gmail", label: "Gmail — read your emails", url: "https://www.googleapis.com/auth/gmail.readonly" },
  { key: "calendar", label: "Calendar — read your events", url: "https://www.googleapis.com/auth/calendar.readonly" },
  { key: "drive", label: "Drive — read your Docs and files", url: "https://www.googleapis.com/auth/drive.readonly" },
  {
    key: "classroom-courses",
    label: "Classroom — see your classes",
    url: "https://www.googleapis.com/auth/classroom.courses.readonly",
  },
  {
    key: "classroom-work",
    label: "Classroom — see your coursework",
    url: "https://www.googleapis.com/auth/classroom.coursework.me.readonly",
  },
];

const STEP_COUNT = 6;
const SESSION_KEY = "mindwick_google_setup_v1";

export default function GoogleSetupModal({
  open,
  onClose,
  next = "/app/connectors",
}: {
  open: boolean;
  onClose: () => void;
  next?: string;
}) {
  const { config, refreshUser, toast } = useApp();
  const [step, setStep] = useState(0);
  const [clientId, setClientId] = useState("");
  const [clientSecret, setClientSecret] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState<string | null>(null);
  const [restored, setRestored] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const previousStep = useRef(0);

  const redirectUri = `${config.appUrl.replace(/\/+$/, "")}/api/auth/google/callback`;

  // Restore the step (and Client ID) if the phone reloaded the page while you were in Google Cloud.
  useEffect(() => {
    if (!open) return;
    try {
      const raw = window.sessionStorage.getItem(SESSION_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as { step?: unknown; clientId?: unknown };
        if (typeof saved.step === "number" && Number.isFinite(saved.step)) {
          setStep(Math.max(0, Math.min(STEP_COUNT - 1, Math.round(saved.step))));
        }
        if (typeof saved.clientId === "string") setClientId(saved.clientId);
      }
    } catch {
      // Private mode / bad JSON — start from step 1.
    }
    setRestored(true);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    if (step !== previousStep.current) headingRef.current?.focus();
    previousStep.current = step;
  }, [step, open]);

  useEffect(() => {
    if (!open || !restored) return;
    try {
      window.sessionStorage.setItem(SESSION_KEY, JSON.stringify({ step, clientId }));
    } catch {
      // Storage unavailable — wizard still works for this visit.
    }
  }, [open, restored, step, clientId]);

  function close() {
    if (busy) return;
    setError("");
    setCopied(null);
    onClose();
  }

  async function pasteField(field: "id" | "secret") {
    setError("");
    try {
      const pasted = (await navigator.clipboard.readText()).trim();
      if (!pasted) {
        toast("Clipboard is empty. Copy the value from Google Cloud first, then tap Paste.", "default");
        return;
      }
      if (field === "id") setClientId(pasted);
      else setClientSecret(pasted);
    } catch {
      toast("Couldn't read the clipboard — long-press the box and tap Paste.", "default");
    }
  }

  async function copyText(value: string, key: string, message: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
      toast(message, "success");
      window.setTimeout(() => setCopied((current) => (current === key ? null : current)), 2500);
    } catch {
      toast(`Copy this manually: ${value}`, "default");
    }
  }

  function goNext() {
    setError("");
    setCopied(null);
    setStep((current) => Math.min(STEP_COUNT - 1, current + 1));
  }

  function goBack() {
    setError("");
    setCopied(null);
    setStep((current) => Math.max(0, current - 1));
  }

  async function saveAndConnect(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    const id = clientId.trim();
    const secret = clientSecret.trim();
    if (!id.endsWith(".apps.googleusercontent.com")) {
      setError("That doesn't look like a Google Client ID. It ends with .apps.googleusercontent.com.");
      return;
    }
    if (!secret) {
      setError("Paste the Client Secret from Google Cloud too.");
      return;
    }
    setBusy(true);
    try {
      await api<{ ok: boolean; config: ClientConfig }>("/api/setup/google", {
        method: "POST",
        body: JSON.stringify({ clientId: id, clientSecret: secret }),
      });
      await refreshUser();
      try {
        window.sessionStorage.removeItem(SESSION_KEY);
      } catch {
        // ignore
      }
      toast("Google setup saved. Taking you to Google to approve read-only access…", "success");
      window.location.href = `/api/auth/google?next=${encodeURIComponent(next)}`;
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't save those details. Please try again.");
      setBusy(false);
    }
  }

  return (
    <Modal open={open} onClose={close} title="Connect school stuff — 6 tiny steps" size="lg">
      <div className="setup-wizard">
        <div className="setup-progress">
          <div className="setup-progress-top">
            <span className="setup-progress-label">Step {step + 1} of {STEP_COUNT}</span>
            <span className="setup-progress-time">about 5 minutes · only once</span>
            {step > 0 && (
              <button
                type="button"
                className="setup-startover"
                onClick={() => {
                  setStep(0);
                  setClientId("");
                  setClientSecret("");
                  setError("");
                  setCopied(null);
                  try {
                    window.sessionStorage.removeItem(SESSION_KEY);
                  } catch {
                    // ignore
                  }
                }}
                disabled={busy}
              >
                Start over
              </button>
            )}
          </div>
          <div className="setup-progress-track" aria-hidden="true">
            <span style={{ width: `${((step + 1) / STEP_COUNT) * 100}%` }} />
          </div>
        </div>

        <section className="setup-step-card" aria-labelledby="google-step-title">
          <span className="setup-step-badge" aria-hidden="true">
            {step + 1}
          </span>
          <div className="setup-step-body">
            <h3 id="google-step-title" ref={headingRef} tabIndex={-1} className="setup-step-title">
              {step === 0 && "Make a free Google project"}
              {step === 1 && "Turn on 4 school tools"}
              {step === 2 && "Tell Google who MindWick is"}
              {step === 3 && "Add your email as a test user"}
              {step === 4 && "Tick the 5 things MindWick may read"}
              {step === 5 && "Make a sign-in key — then paste it here"}
            </h3>

            {step === 0 && (
              <>
                <p>
                  Google makes every app bring its own free key. You only do this once, and you <strong>don&apos;t need a
                  credit card</strong>.
                </p>
                <p>
                  Click the button, type <strong>MindWick</strong> as the project name, and click <strong>Create</strong>.
                </p>
                <a
                  href="https://console.cloud.google.com/projectcreate"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="setup-big-link"
                >
                  Open Google Cloud project page <ExternalLink size={15} aria-hidden="true" />
                </a>
                <p className="setup-tip">
                  Keep that tab open — you&apos;ll use it again in the next steps. On a phone or iPad, tap a link to open
                  it, finish that bit, then come back here — we keep your place. No computer? It still works on a phone or
                  tablet. With a computer nearby, this one-time setup is easier there; after that, phones just tap
                  Continue with Google.
                </p>
              </>
            )}

            {step === 1 && (
              <>
                <p>
                  Open each one below. Check the top of the page says <strong>MindWick</strong>, then click the blue{" "}
                  <strong>Enable</strong> button. If it already says <strong>Manage</strong> or <strong>Disable</strong>,
                  it&apos;s already on — just close that tab.
                </p>
                <div className="setup-api-grid">
                  {APIS.map((api) => (
                    <a
                      key={api.name}
                      href={api.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="setup-api-link"
                    >
                      <BrandLogo name={api.brand} size={26} />
                      <span className="setup-api-name">{api.name}</span>
                      <ExternalLink size={13} aria-hidden="true" />
                    </a>
                  ))}
                </div>
                <p className="setup-tip">All four are free. No billing needed.</p>
              </>
            )}

            {step === 2 && (
              <>
                <p>
                  Open Google Auth Platform and click <strong>Get started</strong>. Fill it in like this:
                </p>
                <ul className="setup-plain-list">
                  <li>
                    <strong>App name:</strong> MindWick
                  </li>
                  <li>
                    <strong>Support email:</strong> your email
                  </li>
                  <li>
                    <strong>Audience:</strong> External
                  </li>
                  <li>
                    <strong>Contact email:</strong> your email
                  </li>
                </ul>
                <p>
                  Tick the agree box, then click <strong>Create</strong>.
                </p>
                <a
                  href="https://console.cloud.google.com/auth/overview"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="setup-big-link"
                >
                  Open Google Auth Platform <ExternalLink size={15} aria-hidden="true" />
                </a>
                <p className="setup-tip">Already see a dashboard there? It&apos;s done — go to the next step.</p>
              </>
            )}

            {step === 3 && (
              <>
                <p>
                  Open <strong>Audience</strong>, find <strong>Test users</strong>, click <strong>Add users</strong>, type
                  your own Gmail address, then click <strong>Save</strong>.
                </p>
                <a
                  href="https://console.cloud.google.com/auth/audience"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="setup-big-link"
                >
                  Open Audience (Test users) <ExternalLink size={15} aria-hidden="true" />
                </a>
                <p className="setup-tip">
                  While the app is in <strong>Testing</strong>, only emails you add here can sign in (up to 100 people).
                  That&apos;s fine for you and friends — Google makes test users reconnect once a week.
                </p>
              </>
            )}

            {step === 4 && (
              <>
                <p>
                  Open <strong>Data Access</strong> → <strong>Add or remove scopes</strong>. For each one below: click{" "}
                  <strong>Copy</strong>, paste it into <strong>Manually add scopes</strong>, click{" "}
                  <strong>Add to table</strong>, then tick its box.
                </p>
                <ul className="setup-scope-list">
                  {SCOPES.map((scope) => (
                    <li key={scope.key} className="setup-scope-row">
                      <div>
                        <strong>{scope.label}</strong>
                        <code>{scope.url}</code>
                      </div>
                      <button
                        type="button"
                        className="btn btn--tiny btn--ghost"
                        onClick={() => void copyText(scope.url, scope.key, "Scope copied. Paste it into Manually add scopes.")}
                        aria-label={`Copy scope: ${scope.label}`}
                      >
                        {copied === scope.key ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
                        {copied === scope.key ? "Copied" : "Copy"}
                      </button>
                    </li>
                  ))}
                </ul>
                <p>
                  Then click <strong>Update</strong> and <strong>Save</strong>.
                </p>
                <a
                  href="https://console.cloud.google.com/auth/scopes"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="setup-big-link"
                >
                  Open Data Access <ExternalLink size={15} aria-hidden="true" />
                </a>
                <p className="setup-tip">
                  Leave the basic email / profile scopes Google already lists ticked. Without this step Google won&apos;t
                  let MindWick read your school stuff.
                </p>
              </>
            )}

            {step === 5 && (
              <>
                <p>
                  Open <strong>Clients</strong> → <strong>Create client</strong> → <strong>Web application</strong>. Name
                  it MindWick.
                </p>
                <p>
                  Under <strong>Authorized redirect URIs</strong>, click <strong>Add URI</strong> and paste this exact
                  address:
                </p>
                <div className="setup-copy-row">
                  <code>{redirectUri}</code>
                  <button
                    type="button"
                    className="btn btn--tiny btn--ghost"
                    onClick={() => void copyText(redirectUri, "redirect", "Address copied. Paste it into Authorized redirect URIs.")}
                  >
                    {copied === "redirect" ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
                    {copied === "redirect" ? "Copied" : "Copy"}
                  </button>
                </div>
                <p>
                  Click <strong>Create</strong>. Copy the <strong>Client ID</strong> and <strong>Client secret</strong> it
                  shows (copy the secret right away — Google hides it after this), then paste them here:
                </p>
                <a
                  href="https://console.cloud.google.com/auth/clients"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="setup-big-link"
                >
                  Open Clients <ExternalLink size={15} aria-hidden="true" />
                </a>

                <form className="setup-google-form" onSubmit={saveAndConnect}>
                  <div className="field">
                    <label htmlFor="google-client-id">Client ID</label>
                    <div className="input-with-paste">
                      <input
                        id="google-client-id"
                        className="input"
                        type="text"
                        placeholder="1234567890-abc.apps.googleusercontent.com"
                        value={clientId}
                        onChange={(e) => setClientId(e.target.value)}
                        autoComplete="off"
                        autoCapitalize="none"
                        autoCorrect="off"
                        inputMode="text"
                        enterKeyHint="next"
                        spellCheck={false}
                        disabled={busy}
                      />
                      <button
                        type="button"
                        className="setup-paste-inline"
                        onClick={() => void pasteField("id")}
                        disabled={busy}
                        aria-label="Paste Client ID"
                      >
                        Paste
                      </button>
                    </div>
                  </div>
                  <div className="field">
                    <label htmlFor="google-client-secret">Client secret</label>
                    <div className="input-with-paste">
                      <input
                        id="google-client-secret"
                        className="input"
                        type="password"
                        placeholder="GOCSPX-..."
                        value={clientSecret}
                        onChange={(e) => setClientSecret(e.target.value)}
                        autoComplete="off"
                        autoCapitalize="none"
                        autoCorrect="off"
                        inputMode="text"
                        enterKeyHint="done"
                        spellCheck={false}
                        disabled={busy}
                      />
                      <button
                        type="button"
                        className="setup-paste-inline"
                        onClick={() => void pasteField("secret")}
                        disabled={busy}
                        aria-label="Paste Client secret"
                      >
                        Paste
                      </button>
                    </div>
                  </div>
                  {error && (
                    <p className="form-error" role="alert">
                      {error}
                    </p>
                  )}
                  <button type="submit" className="btn btn--coral btn--full" disabled={busy}>
                    {busy ? "Saving and opening Google…" : "Save & connect Google"}
                    {!busy && <ArrowRight size={17} aria-hidden="true" />}
                  </button>
                </form>
                <p className="setup-tip">
                  If the MindWick web address changes later (a new tunnel or domain), come back to this step and update the
                  redirect address in Google.
                </p>
              </>
            )}
          </div>
        </section>

        {step < STEP_COUNT - 1 && (
          <div className="setup-nav">
            {step > 0 && (
              <button type="button" className="btn btn--ghost" onClick={goBack} disabled={busy}>
                <ArrowLeft size={16} aria-hidden="true" /> Back
              </button>
            )}
            <button type="button" className="btn btn--coral setup-next" onClick={goNext}>
              Next <ArrowRight size={17} aria-hidden="true" />
            </button>
          </div>
        )}
        {step > 0 && step === STEP_COUNT - 1 && (
          <div className="setup-nav setup-nav--back-only">
            <button type="button" className="btn btn--ghost" onClick={goBack} disabled={busy}>
              <ArrowLeft size={16} aria-hidden="true" /> Back
            </button>
          </div>
        )}

        <p className="setup-privacy">
          <ShieldCheck size={14} aria-hidden="true" />
          <span>
            MindWick asks Google for <strong>read-only</strong> access. It can read schoolwork, but it cannot send email,
            edit files or change your calendar. Your sign-in key stays on this MindWick server and is never shown to
            students or visitors.
          </span>
        </p>
      </div>
    </Modal>
  );
}
