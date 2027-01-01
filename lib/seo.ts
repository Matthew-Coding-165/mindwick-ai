import { headers } from "next/headers";

export const SITE_NAME = "MindWick";
export const SITE_TITLE = "MindWick AI — Never wonder what's next.";
export const SITE_TITLE_FULL = "MindWick AI — Never wonder what's next. | Study planner, AI tutor & humanizer";
export const SITE_DESCRIPTION =
  "MindWick AI is the study app that connects your Gmail, Calendar, Docs and Classroom, spots upcoming tests before they sneak up, turns work into one tiny next step, helps you learn with step-by-step AI help, and includes an AI humanizer that makes your own writing sound natural.";
export const SITE_KEYWORDS = [
  "MindWick AI",
  "MindWick",
  "MindWick study app",
  "MindWick humanizer",
  "AI humanizer",
  "humanize AI text",
  "make writing sound human",
  "AI study planner",
  "AI homework help",
  "study app for high school",
  "test detector",
  "Google Classroom planner",
  "Gmail tasks for school",
  "AI tutor that teaches",
  "free study app",
];
export const SITE_OG_DESCRIPTION =
  "Your school tools, connected. Tests spotted early. One tiny next step. Study help that teaches — and a humanizer that sounds like you.";
export const OG_IMAGE = {
  url: "/og.png",
  width: 1200,
  height: 630,
  alt: "MindWick AI — School, already sorted. Never wonder what's next.",
};

/** Sync fallback: explicit env origin (APP_URL, or Render's URL) else localhost. */
export function siteUrl(): string {
  return (process.env.APP_URL || process.env.RENDER_EXTERNAL_URL || "http://localhost:3000").replace(/\/+$/, "");
}

function first(value: string | null): string {
  return value?.split(",")[0]?.trim() || "";
}

/**
 * Public origin for canonical links, Open Graph, JSON-LD, robots.txt and sitemap.xml.
 * APP_URL (or Render's auto URL) wins; otherwise derive it from the request's forwarded host
 * so the site is correct on any tunnel, proxy or preview URL without configuration.
 */
export async function requestSiteUrl(): Promise<string> {
  const env = (process.env.APP_URL || process.env.RENDER_EXTERNAL_URL)?.trim().replace(/\/+$/, "");
  if (env) return env;
  try {
    const h = await headers();
    const host = first(h.get("x-forwarded-host")) || first(h.get("host"));
    if (host) {
      const isLocal = host.startsWith("localhost") || host.startsWith("127.");
      const proto = first(h.get("x-forwarded-proto")) || (isLocal ? "http" : "https");
      return `${proto}://${host}`;
    }
  } catch {
    // Outside a request scope (e.g. static generation) — fall through.
  }
  return "http://localhost:3000";
}
