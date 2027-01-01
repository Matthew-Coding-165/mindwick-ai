"use client";

import { useEffect, useState } from "react";
import { Check, Palette } from "lucide-react";
import { THEMES, THEME_STORAGE_KEY, applyTheme, type ThemeId } from "@/lib/themes";
import { cx } from "@/lib/format";

export default function ThemePicker() {
  const [theme, setTheme] = useState<ThemeId>("lime");

  useEffect(() => {
    const current = document.documentElement.getAttribute("data-theme");
    const match = THEMES.find((t) => t.id === current);
    if (match) setTheme(match.id);
  }, []);

  function choose(id: ThemeId) {
    setTheme(id);
    applyTheme(id);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, id);
    } catch {
      // Theme still applies for this visit if storage is blocked.
    }
  }

  return (
    <div className="theme-picker">
      <div className="theme-grid" role="group" aria-label="Accent colour">
        {THEMES.map((t) => {
          const selected = theme === t.id;
          return (
            <button
              key={t.id}
              type="button"
              className={cx("theme-swatch", selected && "is-active")}
              aria-pressed={selected}
              onClick={() => choose(t.id)}
            >
              <span
                className="theme-dot"
                aria-hidden="true"
                style={{ background: `linear-gradient(135deg, ${t.accent} 0 55%, ${t.action} 55% 100%)` }}
              />
              <span className="theme-name">{t.name}</span>
              {selected ? (
                <span className="theme-check" aria-hidden="true">
                  <Check size={13} strokeWidth={3} />
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
      <p className="theme-note">
        <Palette size={14} aria-hidden="true" />
        Applies right away on this device — buttons, highlights and the sidebar all switch with it.
      </p>
    </div>
  );
}
