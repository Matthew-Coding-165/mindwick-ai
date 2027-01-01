"use client";

import { useEffect, useState } from "react";
import {
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  Link2,
  Loader2,
  Mail,
  Plug,
  ShieldCheck,
  Unplug,
} from "lucide-react";
import BrandLogo from "./BrandLogo";
import { useApp } from "./AppProvider";
import { ApiError, api } from "@/lib/client";
import { cx } from "@/lib/format";
import { COMING_SOON, PROVIDERS, type ProviderDef } from "@/lib/providers";

const APP_ERRORS: Record<string, string> = {
  microsoft_not_configured: "Add your Microsoft app keys in the Microsoft section first, then tap Connect Microsoft.",
  microsoft_denied: "Microsoft sign-in was cancelled. Tap Connect Microsoft to try again.",
  microsoft_state: "That Microsoft sign-in link expired. Tap Connect Microsoft again.",
  microsoft_client: "Microsoft didn't recognise the Client ID or secret. Paste them again in the Microsoft section.",
  microsoft_grant: "Microsoft's sign-in expired or was already used. Try again — if it repeats, check the redirect address and API permissions.",
  microsoft_redirect: "Microsoft says the redirect address doesn't match. Copy the exact redirect URI from the Microsoft section into your Azure app registration.",
  microsoft_failed: "Microsoft connection couldn't finish. Check the Azure app keys and try again.",
  schoology_not_configured: "Add your Schoology API app's Consumer Key and Secret in the Schoology section first.",
  schoology_denied: "Schoology sign-in was cancelled. Tap Connect Schoology to try again.",
  schoology_state: "That Schoology sign-in link expired. Tap Connect Schoology again.",
  schoology_failed: "Schoology connection couldn't finish. Check the Consumer Key, Secret and callback URL in your Schoology API app.",
};

type SetupProvider = "microsoft" | "schoology";

export default function AppsConnectPanel({
  googleConfigured,
  googleConnecting,
  onConnectGoogle,
  onDisconnectGoogle,
}: {
  googleConfigured: boolean;
  googleConnecting: boolean;
  onConnectGoogle: () => void;
  onDisconnectGoogle: () => void;
}) {
  const { user, config, refreshUser, toast } = useApp();
  const [connecting, setConnecting] = useState<string | null>(null);
  const [savingSetup, setSavingSetup] = useState<SetupProvider | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Inline API key forms
  const [msClientId, setMsClientId] = useState("");
  const [msSecret, setMsSecret] = useState("");
  const [msTenant, setMsTenant] = useState("");
  const [schKey, setSchKey] = useState("");
  const [schSecret, setSchSecret] = useState("");
  const [canvasUrl, setCanvasUrl] = useState("");
  const [canvasToken, setCanvasToken] = useState("");
  const [moodleUrl, setMoodleUrl] = useState("");
  const [moodleToken, setMoodleToken] = useState("");

  const baseUrl = config.appUrl.replace(/\/+$/, "");
  const microsoftRedirectUri = `${baseUrl}/api/auth/microsoft/callback`;
  const schoologyRedirectUri = `${baseUrl}/api/auth/schoology/callback`;

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const appError = params.get("appError");
    if (appError) {
      toast(APP_ERRORS[appError] ?? "That app connection couldn't finish. Try again.", "error");
      params.delete("appError");
      const query = params.toString();
      window.history.replaceState({}, "", `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`);
    }
    // Only run once when the panel mounts after an OAuth redirect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function setError(key: string, message: string) {
    setErrors((prev) => ({ ...prev, [key]: message }));
  }

  async function copy(value: string, key: string, message: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
      toast(message, "success");
      window.setTimeout(() => setCopied((current) => (current === key ? null : current)), 2200);
    } catch {
      toast(`Copy this manually: ${value}`, "default");
    }
  }

  async function saveSetup(provider: SetupProvider) {
    setError(provider, "");
    setSavingSetup(provider);
    try {
      if (provider === "microsoft") {
        await api("/api/setup/microsoft", {
          method: "POST",
          body: JSON.stringify({ clientId: msClientId, clientSecret: msSecret, tenantId: msTenant }),
        });
        setMsSecret("");
        toast("Microsoft keys saved. Now tap Connect Microsoft.", "success");
      } else {
        await api("/api/setup/schoology", {
          method: "POST",
          body: JSON.stringify({ consumerKey: schKey, consumerSecret: schSecret }),
        });
        setSchSecret("");
        toast("Schoology keys saved. Now tap Connect Schoology.", "success");
      }
      await refreshUser();
    } catch (err) {
      setError(provider, err instanceof ApiError ? err.message : "Couldn't save those keys. Try again.");
    } finally {
      setSavingSetup(null);
    }
  }

  function startOAuth(provider: "microsoft" | "schoology") {
    setConnecting(provider);
    window.location.href = `/api/auth/${provider}?next=${encodeURIComponent("/app/connectors")}`;
  }

  async function disconnect(provider: "microsoft" | "schoology" | "canvas" | "moodle") {
    setError(provider, "");
    setConnecting(provider);
    try {
      await api("/api/apps/disconnect", { method: "POST", body: JSON.stringify({ provider }) });
      await refreshUser();
      const label = PROVIDERS.find((p) => p.id === provider)?.shortName ?? provider;
      toast(`${label} disconnected.`, "default");
    } catch (err) {
      setError(provider, err instanceof ApiError ? err.message : "Couldn't disconnect. Try again.");
    } finally {
      setConnecting(null);
    }
  }

  async function connectToken(provider: "canvas" | "moodle") {
    setError(provider, "");
    setConnecting(provider);
    try {
      await api(`/api/apps/${provider}`, {
        method: "POST",
        body: JSON.stringify({
          baseUrl: provider === "canvas" ? canvasUrl : moodleUrl,
          token: provider === "canvas" ? canvasToken : moodleToken,
        }),
      });
      await refreshUser();
      if (provider === "canvas") setCanvasToken("");
      else setMoodleToken("");
      toast(`${provider === "canvas" ? "Canvas" : "Moodle"} connected.`, "success");
    } catch (err) {
      setError(provider, err instanceof ApiError ? err.message : "Couldn't connect. Check the web address and token.");
    } finally {
      setConnecting(null);
    }
  }

  const connectedFor = (id: ProviderDef["id"]): { connected: boolean; label?: string } => {
    if (id === "google") return { connected: user.googleConnected, label: user.googleEmail };
    if (id === "microsoft") return { connected: user.microsoftConnected, label: user.microsoftEmail };
    if (id === "schoology") return { connected: user.schoologyConnected, label: user.schoologyName };
    if (id === "canvas") return { connected: user.canvasConnected, label: user.canvasLabel };
    return { connected: user.moodleConnected, label: user.moodleLabel };
  };

  function configuredFor(id: ProviderDef["id"]): boolean {
    if (id === "google") return googleConfigured;
    if (id === "microsoft") return config.microsoftConfigured;
    if (id === "schoology") return config.schoologyConfigured;
    return true; // token-based apps need no workspace keys
  }

  const connectedCount = PROVIDERS.filter((p) => connectedFor(p.id).connected).length;

  function renderConnectArea(provider: ProviderDef) {
    const state = connectedFor(provider.id);
    const err = errors[provider.id];

    if (state.connected) {
      return (
        <div className="provider-connect">
          <div className="provider-connected-box">
            <span className="provider-connected-icon" aria-hidden="true">
              <Check size={16} strokeWidth={3} />
            </span>
            <div>
              <strong>{provider.shortName} is connected</strong>
              <span>{state.label ? `Connected as ${state.label}` : "Read-only access is active."}</span>
            </div>
            {provider.id === "google" ? (
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={onDisconnectGoogle}
                disabled={googleConnecting}
              >
                {googleConnecting ? <Loader2 size={14} className="spin" aria-hidden="true" /> : <Unplug size={14} aria-hidden="true" />}
                Disconnect
              </button>
            ) : (
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => void disconnect(provider.id as "microsoft" | "schoology" | "canvas" | "moodle")}
                disabled={connecting === provider.id}
              >
                {connecting === provider.id ? (
                  <Loader2 size={14} className="spin" aria-hidden="true" />
                ) : (
                  <Unplug size={14} aria-hidden="true" />
                )}
                Disconnect
              </button>
            )}
          </div>
          {err ? (
            <p className="form-error" role="alert">
              {err}
            </p>
          ) : null}
        </div>
      );
    }

    if (provider.id === "google") {
      return (
        <div className="provider-connect">
          <p className="provider-connect-note">
            {configuredFor("google")
              ? "Google is required before MindWick opens. Approve read-only access with your school Google account."
              : "First-time workspace setup: make a free Google sign-in key once (6 tiny steps, about 5 minutes). After that, everyone just taps Connect Google."}
          </p>
          <button type="button" className="btn btn--coral" onClick={onConnectGoogle} disabled={googleConnecting}>
            {googleConnecting ? (
              <Loader2 size={16} className="spin" aria-hidden="true" />
            ) : (
              <Link2 size={16} aria-hidden="true" />
            )}
            {configuredFor("google") ? "Connect Google" : "Set up Google"}
          </button>
        </div>
      );
    }

    if (provider.id === "microsoft") {
      if (!config.microsoftConfigured) {
        return (
          <div className="provider-connect">
            <div className="provider-setup-box">
              <div className="provider-setup-head">
                <div>
                  <strong>One-time workspace setup</strong>
                  <p>
                    Make a free Microsoft Entra app registration once, then paste its keys here. After that, every student
                    just taps Connect Microsoft.
                  </p>
                </div>
                <a href={provider.docsUrl} target="_blank" rel="noopener noreferrer" className="setup-link setup-link--quiet">
                  Open Azure app registrations <ExternalLink size={13} aria-hidden="true" />
                </a>
              </div>
              <ol className="provider-setup-steps">
                <li>
                  Azure portal → <strong>App registrations</strong> → <strong>New registration</strong>. Name it MindWick.
                  Supported account types: accounts in any organizational directory and personal Microsoft accounts.
                </li>
                <li>
                  Under <strong>Redirect URI</strong> choose <strong>Web</strong> and paste this exact address:
                  <CopyLine value={microsoftRedirectUri} field="ms-redirect" copied={copied} onCopy={copy} toastText="Microsoft redirect URI copied." />
                </li>
                <li>
                  <strong>Certificates &amp; secrets</strong> → <strong>New client secret</strong> → copy the secret Value.
                  Then paste the Application (client) ID and secret below.
                </li>
                <li>
                  <strong>API permissions</strong> → Microsoft Graph → Delegated: User.Read, Mail.Read, Calendars.Read,
                  Files.Read.All, Tasks.Read, Team.ReadBasic.All. A school admin may need to grant consent.
                </li>
              </ol>
              <div className="provider-fields">
                <div className="field">
                  <label htmlFor="ms-client-id">Application (client) ID</label>
                  <input
                    id="ms-client-id"
                    className="input"
                    type="text"
                    placeholder="00000000-0000-0000-0000-000000000000"
                    value={msClientId}
                    onChange={(e) => setMsClientId(e.target.value)}
                    autoComplete="off"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                  />
                </div>
                <div className="field">
                  <label htmlFor="ms-client-secret">Client secret Value</label>
                  <input
                    id="ms-client-secret"
                    className="input"
                    type="password"
                    placeholder="Paste the secret Value"
                    value={msSecret}
                    onChange={(e) => setMsSecret(e.target.value)}
                    autoComplete="off"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                  />
                </div>
                <div className="field">
                  <label htmlFor="ms-tenant">Directory (tenant) ID — optional</label>
                  <input
                    id="ms-tenant"
                    className="input"
                    type="text"
                    placeholder="common (default) or your school tenant ID"
                    value={msTenant}
                    onChange={(e) => setMsTenant(e.target.value)}
                    autoComplete="off"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                  />
                </div>
              </div>
              {err ? (
                <p className="form-error" role="alert">
                  {err}
                </p>
              ) : null}
              <button
                type="button"
                className="btn btn--coral"
                onClick={() => void saveSetup("microsoft")}
                disabled={savingSetup === "microsoft"}
              >
                {savingSetup === "microsoft" ? (
                  <Loader2 size={16} className="spin" aria-hidden="true" />
                ) : (
                  <Check size={16} aria-hidden="true" />
                )}
                Save Microsoft keys
              </button>
            </div>
          </div>
        );
      }
      return (
        <div className="provider-connect">
          <p className="provider-connect-note">
            You&apos;ll sign in at Microsoft and approve read-only access to your school account. Nothing is sent or
            edited.
          </p>
          {err ? (
            <p className="form-error" role="alert">
              {err}
            </p>
          ) : null}
          <button type="button" className="btn btn--coral" onClick={() => startOAuth("microsoft")} disabled={connecting === "microsoft"}>
            {connecting === "microsoft" ? (
              <Loader2 size={16} className="spin" aria-hidden="true" />
            ) : (
              <Link2 size={16} aria-hidden="true" />
            )}
            Connect Microsoft
          </button>
        </div>
      );
    }

    if (provider.id === "schoology") {
      if (!config.schoologyConfigured) {
        return (
          <div className="provider-connect">
            <div className="provider-setup-box">
              <div className="provider-setup-head">
                <div>
                  <strong>One-time workspace setup</strong>
                  <p>
                    Schoology API access comes from a Schoology API app approved for your school. Paste its Consumer Key
                    and Secret once; after that, each student taps Connect Schoology.
                  </p>
                </div>
                <a href={provider.docsUrl} target="_blank" rel="noopener noreferrer" className="setup-link setup-link--quiet">
                  Open Schoology developer portal <ExternalLink size={13} aria-hidden="true" />
                </a>
              </div>
              <ol className="provider-setup-steps">
                <li>
                  In the Schoology developer portal, create an API app for your school (or use the school&apos;s existing
                  approved app).
                </li>
                <li>
                  Add this callback URL to the app:
                  <CopyLine value={schoologyRedirectUri} field="sch-redirect" copied={copied} onCopy={copy} toastText="Schoology callback URL copied." />
                </li>
                <li>Copy the app&apos;s Consumer Key and Consumer Secret into the fields below.</li>
              </ol>
              <div className="provider-fields">
                <div className="field">
                  <label htmlFor="sch-consumer-key">Consumer Key</label>
                  <input
                    id="sch-consumer-key"
                    className="input"
                    type="text"
                    placeholder="Paste your Schoology app Consumer Key"
                    value={schKey}
                    onChange={(e) => setSchKey(e.target.value)}
                    autoComplete="off"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                  />
                </div>
                <div className="field">
                  <label htmlFor="sch-consumer-secret">Consumer Secret</label>
                  <input
                    id="sch-consumer-secret"
                    className="input"
                    type="password"
                    placeholder="Paste your Schoology app Consumer Secret"
                    value={schSecret}
                    onChange={(e) => setSchSecret(e.target.value)}
                    autoComplete="off"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                  />
                </div>
              </div>
              {err ? (
                <p className="form-error" role="alert">
                  {err}
                </p>
              ) : null}
              <button
                type="button"
                className="btn btn--coral"
                onClick={() => void saveSetup("schoology")}
                disabled={savingSetup === "schoology"}
              >
                {savingSetup === "schoology" ? (
                  <Loader2 size={16} className="spin" aria-hidden="true" />
                ) : (
                  <Check size={16} aria-hidden="true" />
                )}
                Save Schoology keys
              </button>
            </div>
          </div>
        );
      }
      return (
        <div className="provider-connect">
          <p className="provider-connect-note">
            You&apos;ll sign in to your school&apos;s Schoology and approve read-only access through the approved API app.
          </p>
          {err ? (
            <p className="form-error" role="alert">
              {err}
            </p>
          ) : null}
          <button
            type="button"
            className="btn btn--coral"
            onClick={() => startOAuth("schoology")}
            disabled={connecting === "schoology"}
          >
            {connecting === "schoology" ? (
              <Loader2 size={16} className="spin" aria-hidden="true" />
            ) : (
              <Link2 size={16} aria-hidden="true" />
            )}
            Connect Schoology
          </button>
        </div>
      );
    }

    if (provider.id === "canvas") {
      return (
        <div className="provider-connect">
          <div className="provider-setup-box">
            <ol className="provider-setup-steps">
              <li>
                In Canvas, open <strong>Account → Settings → New Access Token</strong>, name it MindWick and copy the
                token.
              </li>
              <li>
                Paste your school&apos;s Canvas address and the token below. It is checked with Canvas before saving.
              </li>
            </ol>
            <div className="provider-fields">
              <div className="field">
                <label htmlFor="canvas-url">Canvas web address</label>
                <input
                  id="canvas-url"
                  className="input"
                  type="url"
                  placeholder="https://yourschool.instructure.com"
                  value={canvasUrl}
                  onChange={(e) => setCanvasUrl(e.target.value)}
                  autoComplete="off"
                  autoCapitalize="none"
                  autoCorrect="off"
                  inputMode="url"
                  spellCheck={false}
                />
              </div>
              <div className="field">
                <label htmlFor="canvas-token">Canvas access token</label>
                <input
                  id="canvas-token"
                  className="input"
                  type="password"
                  placeholder="Paste your Canvas access token"
                  value={canvasToken}
                  onChange={(e) => setCanvasToken(e.target.value)}
                  autoComplete="off"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                />
              </div>
            </div>
            {err ? (
              <p className="form-error" role="alert">
                {err}
              </p>
            ) : null}
            <button
              type="button"
              className="btn btn--coral"
              onClick={() => void connectToken("canvas")}
              disabled={connecting === "canvas"}
            >
              {connecting === "canvas" ? (
                <Loader2 size={16} className="spin" aria-hidden="true" />
              ) : (
                <Link2 size={16} aria-hidden="true" />
              )}
              Connect Canvas
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="provider-connect">
        <div className="provider-setup-box">
          <ol className="provider-setup-steps">
            <li>
              In Moodle, get a web service token for your account (Site administration → Plugins → Web services, or ask
              your Moodle admin).
            </li>
            <li>Paste your Moodle site address and token below. It is checked with Moodle before saving.</li>
          </ol>
          <div className="provider-fields">
            <div className="field">
              <label htmlFor="moodle-url">Moodle site address</label>
              <input
                id="moodle-url"
                className="input"
                type="url"
                placeholder="https://moodle.yourschool.org"
                value={moodleUrl}
                onChange={(e) => setMoodleUrl(e.target.value)}
                autoComplete="off"
                autoCapitalize="none"
                autoCorrect="off"
                inputMode="url"
                spellCheck={false}
              />
            </div>
            <div className="field">
              <label htmlFor="moodle-token">Web service token</label>
              <input
                id="moodle-token"
                className="input"
                type="password"
                placeholder="Paste your Moodle token"
                value={moodleToken}
                onChange={(e) => setMoodleToken(e.target.value)}
                autoComplete="off"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
              />
            </div>
          </div>
          {err ? (
            <p className="form-error" role="alert">
              {err}
            </p>
          ) : null}
          <button
            type="button"
            className="btn btn--coral"
            onClick={() => void connectToken("moodle")}
            disabled={connecting === "moodle"}
          >
            {connecting === "moodle" ? (
              <Loader2 size={16} className="spin" aria-hidden="true" />
            ) : (
              <Link2 size={16} aria-hidden="true" />
            )}
            Connect Moodle
          </button>
        </div>
      </div>
    );
  }

  return (
    <section className="card apps-hub" id="apps" aria-labelledby="apps-hub-title">
      <div className="apps-hub-head">
        <div>
          <p className="eyebrow">Apps &amp; APIs</p>
          <h3 id="apps-hub-title">Connect your other school apps.</h3>
          <p>
            Tap an app to open its menu of APIs and keys. Each one is read-only, revocable anytime, and never sold.
          </p>
        </div>
        <span className="apps-hub-count">
          <Plug size={14} aria-hidden="true" /> {connectedCount} of {PROVIDERS.length} connected
        </span>
      </div>

      <div className="provider-list">
        {PROVIDERS.map((provider) => {
          const state = connectedFor(provider.id);
          const needsSetup = !state.connected && !configuredFor(provider.id);
          return (
            <details key={provider.id} className="provider-section" id={`provider-${provider.id}`}>
              <summary className="provider-summary">
                <span className="provider-logo">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={provider.logo} alt="" width={26} height={26} />
                </span>
                <span className="provider-summary-text">
                  <strong>{provider.name}</strong>
                  <span>{provider.blurb}</span>
                </span>
                <span className="provider-summary-right">
                  <span className={cx("provider-status", state.connected ? "is-connected" : needsSetup ? "is-setup" : "is-off")}>
                    {state.connected ? (
                      <>
                        <Check size={12} strokeWidth={3} aria-hidden="true" /> Connected
                      </>
                    ) : needsSetup ? (
                      "Setup needed"
                    ) : (
                      "Not connected"
                    )}
                  </span>
                  <ChevronDown size={18} className="provider-chevron" aria-hidden="true" />
                </span>
              </summary>

              <div className="provider-body">
                <div className="provider-apis">
                  <div className="provider-apis-head">
                    <strong>APIs it can connect</strong>
                    <span>{provider.authLabel} · {provider.setupTime}</span>
                  </div>
                  <ul className="provider-api-list">
                    {provider.apis.map((api) => (
                      <li key={api.id} className="provider-api-row">
                        <span className="provider-api-icon" aria-hidden="true">
                          {api.brand ? (
                            <BrandLogo name={api.brand} size={22} flat />
                          ) : (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={provider.logo} alt="" width={18} height={18} />
                          )}
                        </span>
                        <span className="provider-api-text">
                          <strong>{api.name}</strong>
                          <span>{api.detail}</span>
                        </span>
                        {api.scope ? <code className="provider-api-scope">{api.scope}</code> : null}
                        <span className={cx("provider-api-state", state.connected && "is-on")}>
                          {state.connected ? "Connected" : "Available"}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <p className="provider-privacy">
                    <ShieldCheck size={14} aria-hidden="true" /> {provider.readsOnly}
                    {provider.authKind === "token" ? " Revoke the token in your school account anytime." : ""}
                  </p>
                </div>

                {renderConnectArea(provider)}
              </div>
            </details>
          );
        })}

        <details className="provider-section provider-section--soon" id="provider-more">
          <summary className="provider-summary">
            <span className="provider-logo provider-logo--more" aria-hidden="true">
              <Plug size={20} />
            </span>
            <span className="provider-summary-text">
              <strong>More apps</strong>
              <span>Clever, PowerSchool, Infinite Campus, Blackboard and more — tell us what your school uses.</span>
            </span>
            <span className="provider-summary-right">
              <span className="provider-status is-off">Roadmap</span>
              <ChevronDown size={18} className="provider-chevron" aria-hidden="true" />
            </span>
          </summary>
          <div className="provider-body">
            <ul className="provider-soon-list">
              {COMING_SOON.map((item) => (
                <li key={item.id}>
                  <div>
                    <strong>{item.name}</strong>
                    <span>{item.blurb}</span>
                  </div>
                  <span className="tag tag--demo">Coming soon</span>
                </li>
              ))}
            </ul>
            <a
              href="mailto:support@mindwick.ai?subject=MindWick%20app%20request"
              className="setup-link setup-link--quiet"
            >
              <Mail size={14} aria-hidden="true" /> Request an app
            </a>
          </div>
        </details>
      </div>
    </section>
  );
}

function CopyLine({
  value,
  field,
  copied,
  onCopy,
  toastText,
}: {
  value: string;
  field: string;
  copied: string | null;
  onCopy: (value: string, field: string, message: string) => Promise<void>;
  toastText: string;
}) {
  return (
    <span className="provider-copy-row">
      <code>{value}</code>
      <button
        type="button"
        className="btn btn--tiny btn--ghost"
        onClick={() => void onCopy(value, field, toastText)}
      >
        {copied === field ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
        {copied === field ? "Copied" : "Copy"}
      </button>
    </span>
  );
}
