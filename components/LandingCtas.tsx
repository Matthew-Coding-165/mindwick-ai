"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, MonitorDown, MonitorSmartphone, Share, Smartphone } from "lucide-react";
import Modal from "./Modal";
import { cx } from "@/lib/format";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

type Os = "mac" | "windows" | "linux" | "chromeos" | "android" | "ios" | "other";
type Browser = "chrome" | "edge" | "safari" | "firefox" | "samsung" | "other";

interface Device {
  os: Os;
  label: string;
  browser: Browser;
  browserLabel: string;
  mobile: boolean;
  chromium: boolean;
}

function detectDevice(): Device {
  const ua = navigator.userAgent || "";
  const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
  const platform = nav.userAgentData?.platform || navigator.platform || "";
  const iPadOs = platform === "MacIntel" && navigator.maxTouchPoints > 1;

  let browser: Browser = "other";
  let browserLabel = "your browser";
  if (/Edg\//.test(ua) || /EdgA\//.test(ua)) {
    browser = "edge";
    browserLabel = "Edge";
  } else if (/SamsungBrowser/.test(ua)) {
    browser = "samsung";
    browserLabel = "Samsung Internet";
  } else if (/OPR\//.test(ua)) {
    browser = "chrome";
    browserLabel = "Opera";
  } else if (/Firefox\//.test(ua) || /FxiOS\//.test(ua)) {
    browser = "firefox";
    browserLabel = "Firefox";
  } else if (/CriOS\//.test(ua) || /Chrome\//.test(ua) || /Chromium\//.test(ua)) {
    browser = "chrome";
    browserLabel = "Chrome";
  } else if (/Safari\//.test(ua)) {
    browser = "safari";
    browserLabel = "Safari";
  }

  let os: Os = "other";
  let label = "your device";
  let mobile = false;
  if (/CrOS/.test(ua)) {
    os = "chromeos";
    label = "Chromebook";
  } else if (/Android/i.test(ua)) {
    os = "android";
    label = /Mobile/i.test(ua) ? "Android phone" : "Android tablet";
    mobile = true;
  } else if (/iPad|iPhone|iPod/.test(ua) || iPadOs) {
    os = "ios";
    label = /iPad/.test(ua) || iPadOs ? "iPad" : "iPhone";
    mobile = true;
  } else if (/Mac/i.test(platform) || /Mac OS X/i.test(ua)) {
    os = "mac";
    label = "Mac";
  } else if (/Win/i.test(platform) || /Windows/i.test(ua)) {
    os = "windows";
    label = "Windows";
  } else if (/Linux/i.test(platform) || /Linux/i.test(ua) || /X11/i.test(ua)) {
    os = "linux";
    label = "Linux";
  }

  const chromium =
    browser === "chrome" || browser === "edge" || browser === "samsung" || /OPR\//.test(ua);

  return { os, label, browser, browserLabel, mobile, chromium };
}

function actionLabel(device: Device | null): string {
  if (!device) return "Download for your device";
  if (device.os === "chromeos") return "Install on your Chromebook";
  return `Download for ${device.label}`;
}

function detectionHint(d: Device): string {
  if (d.os === "ios") return "Tap Share → Add to Home Screen in Safari to install MindWick as an app.";
  if (d.os === "android") {
    return d.chromium
      ? "Chrome installs MindWick as an app from the menu — or tap Download for the steps."
      : "Open MindWick in Chrome on Android to install it as an app.";
  }
  if (d.os === "chromeos") {
    return d.chromium
      ? "Chrome installs MindWick from the address bar — it lands in your launcher and shelf like any app."
      : "Open MindWick in Chrome on your Chromebook to install it as an app.";
  }
  if (d.browser === "firefox") {
    return "Firefox can't install web apps — open MindWick in Chrome or Edge to install it, or keep using it in your browser.";
  }
  if (d.browser === "safari") {
    return d.os === "mac"
      ? "Use File → Add to Dock to install MindWick as a Mac app."
      : "MindWick installs best from Chrome or Edge on this device.";
  }
  if (d.chromium) return "MindWick installs as an app straight from the address bar — no app store.";
  return "MindWick installs as an app from Chrome or Edge — or keep using it right in your browser.";
}

function installSteps(d: Device | null): string[] {
  if (!d) return ["Open this page in Chrome, Edge or Safari to install MindWick as an app."];
  if (d.os === "ios") {
    return [
      "Open this page in Safari (not inside another app).",
      "Tap the Share button — the square with an arrow pointing up.",
      "Scroll down, tap “Add to Home Screen”, then tap “Add”. MindWick gets its own icon and opens full-screen.",
    ];
  }
  if (d.os === "android") {
    if (d.browser === "firefox" || d.browser === "safari") {
      return [
        "Open this page in Chrome on Android.",
        "Tap the ⋮ menu (top-right) → “Install app” or “Add to Home screen”.",
        "Tap “Install”. MindWick appears on your home screen like any other app.",
      ];
    }
    return [
      "Tap the ⋮ menu in Chrome (top-right).",
      "Tap “Install app” (or “Add to Home screen”), then confirm.",
      "MindWick then opens full-screen from your home screen and app drawer.",
    ];
  }
  if (d.os === "chromeos") {
    return [
      "Open this page in Chrome on your Chromebook.",
      "Click the install icon in the address bar — or open ⋮ → “Cast, save and share” → “Install page as app”.",
      "Click “Install”. MindWick opens in its own window and appears in your launcher and shelf like any other app.",
    ];
  }
  if (d.browser === "firefox") {
    return [
      "Firefox can't install web apps. Open this page in Chrome or Edge (or Safari on a Mac).",
      "In Chrome or Edge: click the install icon in the address bar.",
      "Or open the three-dot menu → “Cast, save and share” → “Install page as app”.",
    ];
  }
  if (d.os === "mac") {
    if (d.browser === "safari") {
      return [
        "In Safari: choose File → “Add to Dock”.",
        "Or open this page in Chrome/Edge and click the install icon in the address bar.",
        "MindWick then opens like any other app — and stays signed in.",
      ];
    }
    return [
      "In Chrome or Edge: click the install icon in the address bar — or the three-dot menu → “Cast, save and share” → “Install page as app”.",
      "In Safari (Sonoma or later): choose File → “Add to Dock”.",
      "MindWick then opens in its own window like any other app — and stays signed in.",
    ];
  }
  if (d.os === "windows") {
    return [
      "In Chrome or Edge: click the install icon in the address bar.",
      "Or open the three-dot menu → “Apps” (or “Cast, save and share”) → “Install this site as an app”.",
      "MindWick then opens in its own window and pins to your taskbar.",
    ];
  }
  if (d.os === "linux") {
    return [
      "In Chrome or Chromium: click the install icon in the address bar.",
      "Or open the three-dot menu → “Cast, save and share” → “Install page as app”.",
      "MindWick then opens in its own window like a native app.",
    ];
  }
  return [
    "Open this page in Chrome, Edge or Safari.",
    "Choose “Install app” from the browser menu, or “Add to Home Screen” on a phone.",
  ];
}

export default function LandingCtas({
  size = "lg",
  className,
  showDetected = false,
}: {
  size?: "lg" | "md";
  className?: string;
  showDetected?: boolean;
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
          {actionLabel(device)}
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
                {detectionHint(device)}
              </>
            ) : (
              "Detecting your device…"
            )}
          </span>
        </p>
      ) : null}

      <Modal
        open={installOpen}
        onClose={() => setInstallOpen(false)}
        title={`Get MindWick on your ${device?.label ?? "device"}`}
      >
        <div className="dk-install">
          <p className="dk-install-lede">
            MindWick installs straight from your browser as an app — no app store, no waiting, and it stays signed in.
            {device?.mobile
              ? " It lands on your home screen and opens full-screen."
              : " It opens in its own window like any other app."}{" "}
            One app for iPhone, iPad, Android, Chromebook, Windows, Mac and Linux.
          </p>
          <ol className="dk-install-steps">
            {installSteps(device).map((step, index) => (
              <li key={step}>
                <span className="dk-install-num" aria-hidden="true">
                  {index + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
          <div className="dk-install-note">
            {os === "ios" ? (
              <>
                <Share size={15} aria-hidden="true" /> On iPhone or iPad, Add to Home Screen lives in the Safari Share
                menu.
              </>
            ) : os === "chromeos" ? (
              <>
                <MonitorSmartphone size={15} aria-hidden="true" /> On a Chromebook, installed apps appear with your other
                apps in the Launcher and on the shelf.
              </>
            ) : (
              <>
                <Smartphone size={15} aria-hidden="true" /> Already have the app open in another tab? The install icon
                sits at the right end of the address bar.
              </>
            )}
          </div>
          <a href="/login" className="btn btn--coral btn--full">
            Or open MindWick in your browser <ArrowRight size={16} aria-hidden="true" />
          </a>
        </div>
      </Modal>
    </>
  );
}
