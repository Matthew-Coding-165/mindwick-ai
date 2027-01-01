"use client";

import { useState } from "react";
import { ArrowRight, MonitorDown, MonitorSmartphone } from "lucide-react";
import InstallHelpModal from "./InstallHelpModal";
import { usePwaInstall } from "./usePwaInstall";
import { cx } from "@/lib/format";
import { actionLabel, detectionHint } from "@/lib/install";

export default function LandingCtas({
  size = "lg",
  className,
  showDetected = false,
}: {
  size?: "lg" | "md";
  className?: string;
  showDetected?: boolean;
}) {
  const { device, canPrompt, standalone, promptInstall } = usePwaInstall();
  const [installOpen, setInstallOpen] = useState(false);
  const os = device?.os ?? "other";

  async function download() {
    if (standalone) {
      window.location.href = "/login";
      return;
    }
    if (canPrompt) {
      const outcome = await promptInstall();
      if (outcome === "unavailable") setInstallOpen(true);
      return;
    }
    setInstallOpen(true);
  }

  return (
    <>
      <div className={cx("dk-cta-row", className)}>
        <button
          type="button"
          onClick={() => void download()}
          className={cx("dk-btn dk-btn--download", size === "lg" && "dk-btn--lg")}
        >
          <MonitorDown size={19} aria-hidden="true" />
          {standalone ? "Open MindWick" : actionLabel(device)}
        </button>
        <a
          href="/login"
          className={cx("dk-btn dk-btn--browser", size === "lg" && "dk-btn--lg")}
        >
          Open in your browser
          <ArrowRight size={19} aria-hidden="true" />
        </a>
      </div>

      {showDetected ? (
        <p className="dk-detect" role="status">
          <MonitorSmartphone size={16} aria-hidden="true" />
          <span>
            {device ? (
              <>
                <strong>
                  Detected: {device.label} · {device.browserLabel}.
                </strong>{" "}
                {canPrompt
                  ? "Ready to install in one tap — tap the Download button."
                  : detectionHint(device)}
              </>
            ) : (
              "Detecting your device…"
            )}
          </span>
        </p>
      ) : null}

      <InstallHelpModal open={installOpen} onClose={() => setInstallOpen(false)} />
    </>
  );
}
