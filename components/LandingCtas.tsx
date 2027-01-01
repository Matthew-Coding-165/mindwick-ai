"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, MonitorDown, Share, Smartphone } from "lucide-react";
import Modal from "./Modal";
import { cx } from "@/lib/format";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

interface Device {
  os: "mac" | "windows" | "linux" | "ios" | "android" | "other";
  label: string;
  mobile: boolean;
}

function detectDevice(): Device {
  const ua = navigator.userAgent || "";
  const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
  const platform = nav.userAgentData?.platform || navigator.platform || "";
  const iPadOs = platform === "MacIntel" && navigator.maxTouchPoints > 1;
  if (/Android/i.test(ua)) return { os: "android", label: "Android", mobile: true };
  if (/iPad|iPhone|iPod/.test(ua) || iPadOs) {
    return { os: "ios", label: /iPad/.test(ua) || iPadOs ? "iPad" : "iPhone", mobile: true };
  }
  if (/Mac/i.test(platform) || /Mac OS X/i.test(ua)) return { os: "mac", label: "Mac", mobile: false };
  if (/Win/i.test(platform) || /Windows/i.test(ua)) return { os: "windows", label: "Windows", mobile: false };
  if (/Linux/i.test(platform) || /Linux/i.test(ua)) return { os: "linux", label: "Linux", mobile: false };
  return { os: "other", label: "your device", mobile: false };
}

function installSteps(os: Device["os"]): string[] {
  switch (os) {
    case "ios":
      return [
        "Open this page in Safari (not inside another app).",
        "Tap the Share button — the square with an arrow pointing up.",
        "Scroll down, tap “Add to Home Screen”, then tap “Add”.",
      ];
    case "android":
      return [
        "Open this page in Chrome.",
        "Tap the ⋮ menu in the top-right corner.",
        "Tap “Install app” (or “Add to Home screen”), then confirm.",
      ];
    case "mac":
      return [
        "In Chrome or Edge: click the install icon in the address bar — or ⋮ menu → “Cast, save and share” → “Install page as app”.",
        "In Safari (Sonoma or later): choose File → “Add to Dock”.",
        "Kokako then opens like any other app — and stays signed in.",
      ];
    case "windows":
      return [
        "In Chrome or Edge: click the install icon in the address bar.",
        "Or open the ⋮ / … menu → “Apps” (or “Cast, save and share”) → “Install this site as an app”.",
        "Kokako then opens in its own window and pins to your taskbar.",
      ];
    case "linux":
      return [
        "In Chrome or Chromium: click the install icon in the address bar.",
        "Or open ⋮ menu → “Cast, save and share” → “Install page as app”.",
        "Kokako then opens in its own window like a native app.",
      ];
    default:
      return [
        "Open this page in Chrome, Edge or Safari.",
        "Choose “Install app” from the browser menu, or “Add to Home Screen” on a phone.",
      ];
  }
}

export default function LandingCtas({
  size = "lg",
  className,
}: {
  size?: "lg" | "md";
  className?: string;
}) {
  const [device, setDevice] = useState<Device | null>(null);
  const [installOpen, setInstallOpen] = useState(false);
  const promptRef = useRef<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    setDevice(detectDevice());
    const onPrompt = (event: Event) => {
      event.preventDefault();
      promptRef.current = event as BeforeInstallPromptEvent;
    };
    const onInstalled = () => setInstallOpen(false);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  async function download() {
    const prompt = promptRef.current;
    if (prompt) {
      promptRef.current = null;
      try {
        await prompt.prompt();
        await prompt.userChoice.catch(() => null);
        return;
      } catch {
        // Fall back to the step-by-step install sheet.
      }
    }
    setInstallOpen(true);
  }

  const label = device ? `Download for ${device.label}` : "Download for your device";
  const os = device?.os ?? "other";

  return (
    <>
      <div className={cx("dk-cta-row", className)}>
        <button
          type="button"
          onClick={() => void download()}
          className={cx("dk-btn dk-btn--download", size === "lg" && "dk-btn--lg")}
        >
          <MonitorDown size={19} aria-hidden="true" />
          {label}
        </button>
        <a
          href="/api/auth/demo?next=/app"
          className={cx("dk-btn dk-btn--browser", size === "lg" && "dk-btn--lg")}
        >
          Open in your browser
          <ArrowRight size={19} aria-hidden="true" />
        </a>
      </div>

      <Modal open={installOpen} onClose={() => setInstallOpen(false)} title={`Get Kokako on ${device?.label ?? "your device"}`}>
        <div className="dk-install">
          <p className="dk-install-lede">
            Kokako installs straight from your browser as an app — no app store, no waiting, and it stays signed in.
            {device?.mobile ? " It lands on your home screen and opens full-screen." : " It opens in its own window like any other app."}
          </p>
          <ol className="dk-install-steps">
            {installSteps(os).map((step, index) => (
              <li key={step}>
                <span className="dk-install-num" aria-hidden="true">
                  {index + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
          <div className="dk-install-note">
            {device?.mobile ? (
              <>
                <Share size={15} aria-hidden="true" /> On iPhone or iPad, Add to Home Screen lives in the Safari Share menu.
              </>
            ) : (
              <>
                <Smartphone size={15} aria-hidden="true" /> Already have the browser tab open? Your install steps are one click away in the address bar.
              </>
            )}
          </div>
          <a href="/api/auth/demo?next=/app" className="btn btn--coral btn--full">
            <Check size={16} aria-hidden="true" /> Or try the demo in your browser
          </a>
        </div>
      </Modal>
    </>
  );
}
