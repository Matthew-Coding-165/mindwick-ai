"use client";

import { useState } from "react";
import { MonitorDown } from "lucide-react";
import InstallHelpModal from "./InstallHelpModal";
import { usePwaInstall } from "./usePwaInstall";

/** One-tap install affordance for the workspace top bar. Hidden when already running as an app. */
export default function InstallAppButton() {
  const { canPrompt, standalone, promptInstall } = usePwaInstall();
  const [helpOpen, setHelpOpen] = useState(false);

  if (standalone) return null;

  async function handleInstall() {
    if (canPrompt) {
      const outcome = await promptInstall();
      if (outcome === "unavailable") setHelpOpen(true);
      return;
    }
    setHelpOpen(true);
  }

  return (
    <>
      <button
        type="button"
        className="install-pill"
        onClick={() => void handleInstall()}
        aria-label="Install MindWick app"
        title={canPrompt ? "Install MindWick — one tap" : "Install MindWick app"}
      >
        <MonitorDown size={16} aria-hidden="true" />
        <span>{canPrompt ? "Install now" : "Install app"}</span>
      </button>
      <InstallHelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />
    </>
  );
}
