export const THEMES = [
  { id: "lime", name: "Lime", accent: "#d9f26f", action: "#ee6a47" },
  { id: "ocean", name: "Ocean", accent: "#a6d3ff", action: "#6aa9f5" },
  { id: "grape", name: "Grape", accent: "#d5c1ff", action: "#ab8cf7" },
  { id: "sunset", name: "Sunset", accent: "#ffd27a", action: "#ff9d6c" },
  { id: "berry", name: "Berry", accent: "#ffbdd7", action: "#f48ab5" },
  { id: "mint", name: "Mint", accent: "#a9e8c9", action: "#5fc59a" },
] as const;

export type ThemeId = (typeof THEMES)[number]["id"];

export const THEME_STORAGE_KEY = "mindwick-theme";
export const THEME_IDS: string[] = THEMES.map((theme) => theme.id);

/** Applied to <html data-theme="…">; "lime" is the default palette in :root. */
export function applyTheme(id: ThemeId | string): void {
  if (id === "lime" || !THEME_IDS.includes(id)) {
    document.documentElement.removeAttribute("data-theme");
  } else {
    document.documentElement.setAttribute("data-theme", id);
  }
}
