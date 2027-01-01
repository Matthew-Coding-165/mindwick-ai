"use client";

import { useState } from "react";
import { ArrowRight, Check, Copy, ExternalLink, ShieldCheck } from "lucide-react";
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

export default function GoogleSetupModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { config, refreshUser, toast } = useApp();
  const [clientId, setClientId] = useState("");
  const [clientSecret, setClientSecret] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const redirectUri = `${config.appUrl.replace(/\/+$/, "")}/api/auth/google/callback`;

  function close() {
    if (busy) return;
    setError("");
    onClose();
  }

  async function copyRedirect() {
    try {
      await navigator.clipboard.writeText(redirectUri);
      setCopied(true);
      toast("Address copied. Paste it into Google's Authorized redirect URIs box.", "success");
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      toast(`Copy this address manually: ${redirectUri}`, "default");
    }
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
      toast("Google setup saved. Taking you to Google to approve read-only access…", "success");
      window.location.href = "/api/auth/google?next=/app/connectors";
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't save those details. Please try again.");
      setBusy(false);
    }
  }

  return (
    <Modal open={open} onClose={close} title="Connect Google in about 5 minutes" size="lg">
      <div className="setup-intro">
        <div className="setup-google-row" aria-hidden="true">
          <BrandLogo name="gmail" size={32} />
          <BrandLogo name="calendar" size={32} />
          <BrandLogo name="drive" size={32} />
          <BrandLogo name="classroom" size={32} />
        </div>
        <p>
          Connect your real <strong>Gmail, Calendar, Docs and Classroom</strong>. Google requires every app to use its own
          sign-in key, so you&apos;ll create a free one in your Google account. Follow the 4 steps below — copy and paste
          each value into Kokako, and we&apos;ll finish the connection.
        </p>
      </div>

      <ol className="setup-steps setup-steps--google">
        <li>
          <span className="setup-step-num">1</span>
          <div className="setup-step-body">
            <h3>Create a free Google Cloud project</h3>
            <p>Open Google Cloud, click <strong>Create project</strong>, name it <strong>Kokako</strong>, and click Create.</p>
            <a
              href="https://console.cloud.google.com/projectcreate"
              target="_blank"
              rel="noopener noreferrer"
              className="setup-link"
            >
              Open Google Cloud project page <ExternalLink size={14} aria-hidden="true" />
            </a>
          </div>
        </li>

        <li>
          <span className="setup-step-num">2</span>
          <div className="setup-step-body">
            <h3>Turn on the 4 school tools</h3>
            <p>
              Open each link below and click the blue <strong>Enable</strong> button. Make sure your <strong>Kokako</strong>{" "}
              project is selected at the top of Google Cloud.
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
          </div>
        </li>

        <li>
          <span className="setup-step-num">3</span>
          <div className="setup-step-body">
            <h3>Create a sign-in key</h3>
            <p>
              Open <strong>Google Auth Platform → Clients</strong>. If Google asks you to set up a consent screen first,
              choose <strong>External</strong>, enter <strong>Kokako</strong> as the app name and your email, save, then add
              your own Gmail address under <strong>Audience → Test users</strong>.
            </p>
            <div className="setup-links">
              <a
                href="https://console.cloud.google.com/auth/clients"
                target="_blank"
                rel="noopener noreferrer"
                className="setup-link"
              >
                Open Clients (create OAuth client) <ExternalLink size={14} aria-hidden="true" />
              </a>
              <a
                href="https://console.cloud.google.com/auth/overview"
                target="_blank"
                rel="noopener noreferrer"
                className="setup-link setup-link--quiet"
              >
                Consent screen setup
              </a>
            </div>
            <p>
              Click <strong>Create client</strong> → <strong>Web application</strong>, name it Kokako. Under{" "}
              <strong>Authorized redirect URIs</strong>, click <strong>Add URI</strong> and paste this exact address:
            </p>
            <div className="setup-copy-row">
              <code>{redirectUri}</code>
              <button type="button" className="btn btn--tiny btn--ghost" onClick={() => void copyRedirect()}>
                {copied ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
            <p>Click Create. Copy the <strong>Client ID</strong> and <strong>Client secret</strong> Google shows you.</p>
          </div>
        </li>

        <li>
          <span className="setup-step-num">4</span>
          <div className="setup-step-body">
            <h3>Paste them here</h3>
            <form className="setup-google-form" onSubmit={saveAndConnect}>
              <div className="field">
                <label htmlFor="google-client-id">Client ID</label>
                <input
                  id="google-client-id"
                  className="input"
                  type="text"
                  placeholder="1234567890-abc.apps.googleusercontent.com"
                  value={clientId}
                  onChange={(e) => setClientId(e.target.value)}
                  autoComplete="off"
                  spellCheck={false}
                  disabled={busy}
                />
              </div>
              <div className="field">
                <label htmlFor="google-client-secret">Client secret</label>
                <input
                  id="google-client-secret"
                  className="input"
                  type="password"
                  placeholder="GOCSPX-..."
                  value={clientSecret}
                  onChange={(e) => setClientSecret(e.target.value)}
                  autoComplete="off"
                  spellCheck={false}
                  disabled={busy}
                />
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
          </div>
        </li>
      </ol>

      <p className="setup-privacy">
        <ShieldCheck size={14} aria-hidden="true" />
        Kokako asks Google for <strong>read-only</strong> access. It can read schoolwork, but it cannot send email, edit files
        or change your calendar. Your sign-in key stays on this Kokako server and is never shown to students or visitors.
      </p>
    </Modal>
  );
}
