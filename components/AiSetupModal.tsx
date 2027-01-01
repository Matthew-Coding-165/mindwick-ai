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

  async function pasteKey() {
    setError("");
    try {
      const pasted = (await navigator.clipboard.readText()).trim().replace(/^Bearer\s+/i, "");
      if (!pasted) {
        toast("Clipboard is empty. Copy your NVIDIA key first, then tap Paste.", "default");
        return;
      }
      setApiKey(pasted);
    } catch {
      toast("Couldn't read the clipboard — long-press the box and tap Paste.", "default");
    }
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
      toast("AI connected. Ask MindWick anything — on the house for your first 5 helps a day.", "success");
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
    <Modal open={open} onClose={close} title="Connect AI in 3 tiny steps" size="md">
      <div className="setup-intro">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logos/nvidia.svg" alt="NVIDIA" className="setup-brand-wide" />
        <p>
          NVIDIA is MindWick&apos;s AI brain — it answers questions, spots what to study and helps with writing. It&apos;s{" "}
          <strong>free</strong>, takes about 2 minutes, and needs <strong>no card</strong>.
        </p>
      </div>

      {done ? (
        <div className="setup-success" role="status">
          <span className="setup-success-icon">
            <Check size={22} aria-hidden="true" />
          </span>
          <h3>AI is connected.</h3>
          <p>Ask MindWick now gives real, live answers. Your 5 free helps a day are ready to use.</p>
        </div>
      ) : (
        <form className="setup-form" onSubmit={saveKey}>
          <ol className="setup-steps">
            <li>
              <span className="setup-step-num">1</span>
              <div className="setup-step-body">
                <h3>Open NVIDIA and sign in</h3>
                <p>Sign in, or make a free NVIDIA account. It takes about a minute.</p>
                <div className="setup-links">
                  <a href={NVIDIA_KEYS_PAGE} target="_blank" rel="noopener noreferrer" className="setup-big-link">
                    Open NVIDIA API keys <ExternalLink size={15} aria-hidden="true" />
                  </a>
                  <a href={NVIDIA_MODEL_PAGE} target="_blank" rel="noopener noreferrer" className="setup-link setup-link--quiet">
                    Or open the Nemotron model page
                  </a>
                </div>
              </div>
            </li>
            <li>
              <span className="setup-step-num">2</span>
              <div className="setup-step-body">
                <h3>Click Generate API Key and copy it</h3>
                <p>
                  Click <strong>Generate API Key</strong> (it may say <strong>Get API Key</strong>), give it any name, then
                  copy the key. It starts with <code>nvapi-</code> and is only shown once.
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
                      autoCapitalize="none"
                      autoCorrect="off"
                      inputMode="text"
                      enterKeyHint="done"
                      spellCheck={false}
                      disabled={busy}
                    />
                    <button type="button" className="setup-paste-inline" onClick={() => void pasteKey()} disabled={busy}>
                      Paste
                    </button>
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
            <span>
              <strong>Good to know:</strong> the free NVIDIA tier is a trial (about 40 questions a minute) — fine for trying
              MindWick, not for a big public launch. NVIDIA saves prompts to improve its models, so don&apos;t paste private
              info. Your key stays on this server and you can remove it in Settings.
            </span>
          </p>
        </form>
      )}
    </Modal>
  );
}
