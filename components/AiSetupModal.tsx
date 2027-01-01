"use client";

import { useState } from "react";
import { ArrowRight, Check, ExternalLink, KeyRound, ShieldCheck } from "lucide-react";
import Modal from "./Modal";
import { useApp } from "./AppProvider";
import { ApiError, api } from "@/lib/client";
import type { ClientConfig } from "@/lib/types";

const NVIDIA_MODEL_PAGE = "https://build.nvidia.com/nvidia/nemotron-3-ultra-550b-a55b";
const NVIDIA_KEYS_PAGE = "https://build.nvidia.com/settings/api-keys";

export default function AiSetupModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { refreshUser, toast } = useApp();
  const [apiKey, setApiKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  function close() {
    if (busy) return;
    setApiKey("");
    setError("");
    setDone(false);
    setShowKey(false);
    onClose();
  }

  async function saveKey(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    const cleaned = apiKey.trim().replace(/^Bearer\s+/i, "");
    if (!cleaned) {
      setError("Paste your NVIDIA API key first.");
      return;
    }
    if (!cleaned.startsWith("nvapi-")) {
      setError("That doesn't look like an NVIDIA key. It should start with nvapi-.");
      return;
    }
    setBusy(true);
    try {
      await api<{ ok: boolean; config: ClientConfig }>("/api/setup/ai", {
        method: "POST",
        body: JSON.stringify({ apiKey: cleaned }),
      });
      await refreshUser();
      setDone(true);
      setApiKey("");
      toast("AI connected. Ask Kokako anything — on the house for your first 5 helps a day.", "success");
      window.setTimeout(() => {
        setDone(false);
        setShowKey(false);
        onClose();
      }, 1400);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't save that key. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={open} onClose={close} title="Connect AI in 2 minutes" size="md">
      <div className="setup-intro">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logos/nvidia.svg" alt="NVIDIA" className="setup-brand-wide" />
        <p>
          Kokako uses <strong>NVIDIA NIM</strong> with <strong>Nemotron 3 Ultra</strong> — a powerful model you can try with a
          free NVIDIA API key. No credit card needed.
        </p>
      </div>

      {done ? (
        <div className="setup-success" role="status">
          <span className="setup-success-icon">
            <Check size={22} aria-hidden="true" />
          </span>
          <h3>AI is connected.</h3>
          <p>Ask Kokako now gives real, live answers. Your 5 free helps a day are ready to use.</p>
        </div>
      ) : (
        <form className="setup-form" onSubmit={saveKey}>
          <ol className="setup-steps">
            <li>
              <span className="setup-step-num">1</span>
              <div className="setup-step-body">
                <h3>Open NVIDIA&apos;s free API page</h3>
                <p>Sign in with a free NVIDIA account, or create one. It takes about a minute.</p>
                <div className="setup-links">
                  <a href={NVIDIA_MODEL_PAGE} target="_blank" rel="noopener noreferrer" className="setup-link">
                    Open Nemotron 3 Ultra on NVIDIA <ExternalLink size={14} aria-hidden="true" />
                  </a>
                  <a href={NVIDIA_KEYS_PAGE} target="_blank" rel="noopener noreferrer" className="setup-link setup-link--quiet">
                    Or open API keys directly
                  </a>
                </div>
              </div>
            </li>
            <li>
              <span className="setup-step-num">2</span>
              <div className="setup-step-body">
                <h3>Get your API key</h3>
                <p>
                  On the model page, click <strong>Get API Key</strong> (or open your account menu → <strong>API Keys</strong>),
                  then copy the key. It starts with <code>nvapi-</code>.
                </p>
              </div>
            </li>
            <li>
              <span className="setup-step-num">3</span>
              <div className="setup-step-body">
                <h3>Paste it here</h3>
                <div className="setup-key-row">
                  <div className="setup-key-input">
                    <KeyRound size={16} aria-hidden="true" />
                    <label htmlFor="nvidia-api-key" className="sr-only">
                      NVIDIA API key
                    </label>
                    <input
                      id="nvidia-api-key"
                      type={showKey ? "text" : "password"}
                      placeholder="nvapi-..."
                      value={apiKey}
                      onChange={(e) => setApiKey(e.target.value)}
                      autoComplete="off"
                      spellCheck={false}
                      disabled={busy}
                    />
                  </div>
                  <button
                    type="button"
                    className="setup-show"
                    onClick={() => setShowKey((v) => !v)}
                    aria-pressed={showKey}
                    disabled={busy}
                  >
                    {showKey ? "Hide" : "Show"}
                  </button>
                </div>
              </div>
            </li>
          </ol>

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}

          <button type="submit" className="btn btn--coral btn--full setup-submit" disabled={busy}>
            {busy ? "Testing your key with NVIDIA…" : "Save & test key"}
            {!busy && <ArrowRight size={17} aria-hidden="true" />}
          </button>
          <p className="setup-privacy">
            <ShieldCheck size={14} aria-hidden="true" />
            Your key is stored only on this Kokako server and is never shown to students or visitors. Kokako uses Nemotron 3 Ultra
            for text; photo questions use a Nemotron vision model. You can remove the key in Settings at any time.
          </p>
        </form>
      )}
    </Modal>
  );
}
