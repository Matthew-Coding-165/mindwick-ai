"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight,
  BookOpen,
  BookOpenCheck,
  CalendarDays,
  Feather,
  Home,
  Lightbulb,
  LogOut,
  Plug,
  Plus,
  Settings,
  Sparkles,
  Timer,
  X,
} from "lucide-react";
import Logo from "./Logo";
import UpgradeModal from "./UpgradeModal";
import TrialWarningBanner from "./TrialWarningBanner";
import InstallAppButton from "./InstallAppButton";
import QuickCapture, { type CaptureDefaults } from "./QuickCapture";
import { useApp } from "./AppProvider";
import { api, requestCapture } from "@/lib/client";
import { cx, modeLabel } from "@/lib/format";

const NAV = [
  { href: "/app", label: "Today", icon: Home, title: "Today" },
  { href: "/app/homework", label: "Homework", icon: BookOpenCheck, title: "Homework" },
  { href: "/app/suggestions", label: "Suggestions", icon: Lightbulb, title: "Suggestions" },
  { href: "/app/ask", label: "Ask MindWick", icon: Sparkles, title: "Ask MindWick" },
  { href: "/app/humanizer", label: "Humanizer", icon: Feather, title: "AI Humanizer" },
  { href: "/app/planner", label: "Planner", icon: CalendarDays, title: "Planner" },
  { href: "/app/focus", label: "Focus", icon: Timer, title: "Focus" },
  { href: "/app/library", label: "Library", icon: BookOpen, title: "Library" },
  { href: "/app/connectors", label: "Connectors", icon: Plug, title: "Connectors" },
  { href: "/app/settings", label: "Settings", icon: Settings, title: "Settings" },
];

const PRIMARY = NAV.slice(0, 6);
const MOBILE_NAV = [NAV[0], NAV[1], NAV[3], NAV[4], NAV[5]];

function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export default function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { user, isPlus, openUpgrade } = useApp();
  const [captureOpen, setCaptureOpen] = useState(false);
  const [captureDefaults, setCaptureDefaults] = useState<CaptureDefaults | undefined>(undefined);
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [suggestionCount, setSuggestionCount] = useState(0);

  useEffect(() => {
    const onCapture = (event: Event) => {
      const detail = (event as CustomEvent<CaptureDefaults>).detail ?? {};
      setCaptureDefaults(detail);
      setCaptureOpen(true);
    };
    window.addEventListener("mindwick:open-capture", onCapture);
    return () => window.removeEventListener("mindwick:open-capture", onCapture);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target?.closest(".topbar-menu") && !target?.closest(".topbar-avatar")) setMenuOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  useEffect(() => {
    let alive = true;
    const loadCount = async () => {
      try {
        const data = await api<{ suggestions: unknown[] }>("/api/suggestions");
        if (alive) setSuggestionCount(data.suggestions.length);
      } catch {
        // Badge is a convenience; the page handles errors.
      }
    };
    void loadCount();
    const onCount = (event: Event) => {
      const detail = (event as CustomEvent<{ count?: number }>).detail;
      if (typeof detail?.count === "number") setSuggestionCount(detail.count);
      else void loadCount();
    };
    const onChange = () => void loadCount();
    window.addEventListener("mindwick:suggestions-changed", onCount);
    window.addEventListener("mindwick:tasks-changed", onChange);
    return () => {
      alive = false;
      window.removeEventListener("mindwick:suggestions-changed", onCount);
      window.removeEventListener("mindwick:tasks-changed", onChange);
    };
  }, []);

  const activeItem = useMemo(() => {
    if (pathname === "/app") return NAV[0];
    const found = NAV.slice(1).find((n) => pathname.startsWith(n.href));
    return found ?? NAV[0];
  }, [pathname]);

  async function signOut() {
    setSigningOut(true);
    try {
      await api("/api/auth/logout", { method: "POST" });
    } catch {
      // Even if the request fails, send the browser to a clean page.
    }
    window.location.href = "/";
  }

  return (
    <div className="app-frame">
      <a className="skip-link" href="#app-main">
        Skip to main content
      </a>

      <aside className="sidebar" aria-label="MindWick navigation">
        <div className="sidebar-brand">
          <Logo href="/app" light />
          <span className="side-motto">Never wonder what&apos;s next.</span>
        </div>

        <nav className="side-nav" aria-label="Primary">
          {PRIMARY.map((item) => {
            const Icon = item.icon;
            const active = activeItem.href === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cx("side-link", active && "is-active")}
                aria-current={active ? "page" : undefined}
              >
                <Icon size={18} strokeWidth={2} aria-hidden="true" />
                <span>{item.label}</span>
                {item.href === "/app/suggestions" && suggestionCount > 0 && (
                  <span className="side-count" aria-label={`${suggestionCount} suggestions`}>
                    {suggestionCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="sidebar-foot">
          {!isPlus ? (
            <button type="button" className="side-plus-row" onClick={() => openUpgrade()}>
              <span>
                <Sparkles size={15} aria-hidden="true" /> MindWick Plus
              </span>
              <span className="side-plus-cta">
                Upgrade <ArrowUpRight size={14} aria-hidden="true" />
              </span>
            </button>
          ) : (
            <div className="side-plus-row side-plus-row--active">
              <span>
                <Sparkles size={15} aria-hidden="true" /> MindWick Plus
              </span>
              <span className="side-plus-cta">Active</span>
            </div>
          )}

          <div className="side-user">
            <span className="avatar avatar--dark" aria-hidden="true">
              {initialsOf(user.name)}
            </span>
            <div className="side-user-text">
              <strong>{user.name}</strong>
              <span>
                {user.grade} · {modeLabel(user.mode)}
              </span>
            </div>
            <button
              type="button"
              className="icon-btn icon-btn--dark"
              aria-label="Sign out"
              onClick={signOut}
              disabled={signingOut}
            >
              <LogOut size={17} aria-hidden="true" />
            </button>
          </div>
        </div>
      </aside>

      <div className="app-body">
        <header className="topbar">
          <div className="topbar-left">
            <span className="topbar-mobile-logo">
              <Logo href="/app" compact />
            </span>
            <h1 className="topbar-title">{activeItem.title}</h1>
          </div>
          <div className="topbar-right">
            <Link
              href="/app/connectors"
              className="sync-pill"
              title={
                user.googleConnected
                  ? "Google connectors are live"
                  : user.isDemo
                    ? "Sample preview — not connected to school tools"
                    : "Not connected — connect your school tools"
              }
            >
              <span className={cx("status-dot", user.googleConnected ? "status-dot--live" : "status-dot--demo")} aria-hidden="true" />
              {user.googleConnected ? "Google live" : user.isDemo ? "Preview" : "Not connected"}
            </Link>
            <InstallAppButton />
            <button
              type="button"
              className="btn btn--ink btn--sm topbar-capture"
              onClick={() => requestCapture()}
              aria-label="Capture a new task"
            >
              <Plus size={16} strokeWidth={2.5} aria-hidden="true" />
              <span>Capture</span>
            </button>
            <button
              type="button"
              className="avatar avatar--button topbar-avatar"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="Open account menu"
              aria-expanded={menuOpen}
            >
              {initialsOf(user.name)}
            </button>
          </div>

          {menuOpen && (
            <div className="topbar-menu" role="menu">
              <div className="topbar-menu-head">
                <span className="avatar avatar--dark" aria-hidden="true">
                  {initialsOf(user.name)}
                </span>
                <div>
                  <strong>{user.name}</strong>
                  <span>{user.email}</span>
                </div>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label="Close account menu"
                  onClick={() => setMenuOpen(false)}
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>
              <Link href="/app/suggestions" className="topbar-menu-link" role="menuitem">
                <Lightbulb size={16} aria-hidden="true" /> Suggestions
              </Link>
              <Link href="/app/connectors" className="topbar-menu-link" role="menuitem">
                <Plug size={16} aria-hidden="true" /> Connectors
              </Link>
              <Link href="/app/focus" className="topbar-menu-link" role="menuitem">
                <Timer size={16} aria-hidden="true" /> Focus
              </Link>
              <Link href="/app/library" className="topbar-menu-link" role="menuitem">
                <BookOpen size={16} aria-hidden="true" /> Library
              </Link>
              <Link href="/app/settings" className="topbar-menu-link" role="menuitem">
                <Settings size={16} aria-hidden="true" /> Settings & plan
              </Link>
              {!isPlus && (
                <button
                  type="button"
                  className="topbar-menu-link topbar-menu-link--accent"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    openUpgrade();
                  }}
                >
                  <Sparkles size={16} aria-hidden="true" /> Upgrade to Plus
                </button>
              )}
              <button type="button" className="topbar-menu-link" role="menuitem" onClick={signOut}>
                <LogOut size={16} aria-hidden="true" /> Sign out
              </button>
            </div>
          )}
        </header>

        <TrialWarningBanner />

        {user.isDemo && (
          <div className="preview-banner" role="status">
            <span className="tag tag--demo">Sample preview</span>
            <p>
              You&apos;re viewing sample data — <strong>not connected</strong> to your school tools. Connect Google and MindWick
              will read your real Gmail, Calendar, Docs and Classroom.
            </p>
            <Link href="/app/connectors" className="preview-banner-btn">
              Connect tools
            </Link>
          </div>
        )}

        <main id="app-main" className="app-main" tabIndex={-1}>
          {children}
        </main>
      </div>

      <nav className="bottom-nav" aria-label="Mobile navigation">
        {MOBILE_NAV.map((item) => {
          const Icon = item.icon;
          const active = activeItem.href === item.href;
          const isAsk = item.href === "/app/ask";
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cx("bottom-link", active && "is-active", isAsk && "bottom-link--ask")}
              aria-current={active ? "page" : undefined}
            >
              <span className="bottom-icon">
                <Icon size={isAsk ? 22 : 20} strokeWidth={2} aria-hidden="true" />
              </span>
              <span>{isAsk ? "Ask" : item.label}</span>
            </Link>
          );
        })}
      </nav>

      <QuickCapture
        open={captureOpen}
        onClose={() => setCaptureOpen(false)}
        defaults={captureDefaults}
        onCreated={() => {
          window.dispatchEvent(new CustomEvent("mindwick:tasks-changed"));
        }}
      />
      <UpgradeModal />
    </div>
  );
}
