"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Check, Copy, MonitorDown, Share, Smartphone } from "lucide-react";
import Modal from "./Modal";
import { usePwaInstall } from "./usePwaInstall";
import { installSteps } from "@/lib/install";

export default function InstallHelpModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { device, canPrompt, promptInstall } = usePwaInstall();
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [promptMessage, setPromptMessage] = useState("");

  useEffect(() => {
    if (open) {
      setCopied(false);
      setPromptMessage("");
    }
  }, [open]);

  async function oneTapInstall() {
    setBusy(true);
    setPromptMessage("");
    const outcome = await promptInstall();
    setBusy(false);
    if (outcome === "accepted") {
      onClose();
      return;
    }
    if (outcome === "dismissed") {
      setPromptMessage("No problem — you can still use the 3 steps below or try again.");
    }
  }

  async function shareOrCopy() {
    const url = typeof window !== "undefined" ? `${window.location.origin}/login` : "/login";
    if (device?.mobile && typeof navigator !== "undefined" && "share" in navigator) {
      try {
        await navigator.share({ title: "MindWick AI", text: "MindWick AI — Never wonder what's next.", url });
        return;
      } catch {
        // fall through to copy
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied((value) => !value), 2200);
    } catch {
      setPromptMessage(`Copy this link: ${url}`);
    }
  }

  const steps = installSteps(device);
  const label = device?.label ?? "device";
  const note =
    device?.os === "ios"
      ? "On iPhone or iPad, Add to Home Screen lives in the Safari Share menu."
      : device?.os === "chromeos"
        ? "On a Chromebook, installed apps appear with your other apps in the Launcher and on the shelf."
        : device?.os === "android"
          ? "In Chrome, look for “Install app” in the ⋮ menu — it lands on your home screen like any other app."
          : "In Chrome or Edge, the install icon sits at the right end of the address bar.";

  return (
    <Modal open={open} onClose={onClose} title={`Get MindWick on your ${label}`} size="md">
      <div className="install-modal">
        <div className="install-modal-top">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icons/icon-192.png" alt="" width={54} height={54} className="install-modal-icon" />
          <div>
            <strong>Free app · no app store · stays signed in</strong>
            <p>
              One tap installs MindWick {device?.mobile ? "on your home screen" : "as an app on your computer"} — or use
              these {steps.length} simple steps.
            </p>
          </div>
        </div>

        {canPrompt && (
          <button type="button" className="btn btn--coral btn--full install-now-btn" onClick={() => void oneTapInstall()} disabled={busy}>
            <MonitorDown size={18} aria-hidden="true" />
            {busy ? "Opening install…" : "Install MindWick now — one tap"}
          </button>
        )}

        {promptMessage && (
          <p className="install-prompt-note" role="status">
            {promptMessage}
          </p>
        )}

        <ol className="install-modal-steps">
          {steps.map((step, index) => (
            <li key={step}>
              <span className="install-modal-num" aria-hidden="true">
                {index + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>

        <div className="install-modal-note">
          {device?.mobile ? <Smartphone size={15} aria-hidden="true" /> : <MonitorDown size={15} aria-hidden="true" />}
          <span>{note}</span>
        </div>

        <div className="install-modal-actions">
          <button type="button" className="btn btn--ghost" onClick={() => void shareOrCopy()}>
            {copied ? <Check size={16} aria-hidden="true" /> : device?.mobile ? <Share size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
            {copied ? "Link copied" : device?.mobile ? "Share this page" : "Copy app link"}
          </button>
          <a href="/login" className="btn btn--ink">
            Or open MindWick in your browser <ArrowRight size={16} aria-hidden="true" />
          </a>
        </div>
      </div>
    </Modal>
  );
}
