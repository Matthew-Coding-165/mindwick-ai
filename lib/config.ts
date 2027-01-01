import { getAiRuntime } from "./ai";
import { getGoogleCredentials } from "./google";
import { getMicrosoftCredentials, getSchoologyCredentials } from "./provider-auth";
import type { ClientConfig, User, UserPublic } from "./types";

export function isStripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

export function isAiConfigured(): boolean {
  return getAiRuntime().configured;
}

export function isGoogleConfigured(): boolean {
  return getGoogleCredentials().configured;
}

type HeaderBag = { get(name: string): string | null };

/** Public origin from env or proxy headers (works in Server Components via next/headers). */
export function getAppUrlFromHeaders(headers: HeaderBag, fallbackUrl?: string): string {
  const fromEnv = (process.env.APP_URL || process.env.RENDER_EXTERNAL_URL)?.trim().replace(/\/+$/, "");
  if (fromEnv) return fromEnv;
  // Behind tunnels/proxies (Cloudflare, Render, Fly), request URLs can contain
  // the internal localhost origin. Rebuild the public origin from forwarded headers.
  const first = (value: string | null) => value?.split(",")[0]?.trim() || "";
  const host = first(headers.get("x-forwarded-host")) || first(headers.get("host"));
  let fallbackProto = "https";
  if (fallbackUrl) {
    try {
      fallbackProto = new URL(fallbackUrl).protocol.replace(":", "") || "https";
    } catch {
      // keep fallback
    }
  }
  const isLocalHost = /^(localhost|127\.|\[::1\])/i.test(host);
  const proto = first(headers.get("x-forwarded-proto")) || (isLocalHost ? "http" : fallbackProto);
  if (host) return `${proto}://${host}`;
  if (fallbackUrl) {
    try {
      return new URL(fallbackUrl).origin;
    } catch {
      // ignore malformed request URL
    }
  }
  return "http://localhost:3000";
}

export function getAppUrl(req?: Request): string {
  const fromEnv = (process.env.APP_URL || process.env.RENDER_EXTERNAL_URL)?.trim().replace(/\/+$/, "");
  if (fromEnv) return fromEnv;
  if (req) return getAppUrlFromHeaders(req.headers, req.url);
  return "http://localhost:3000";
}

export function getClientConfig(req?: Request, appUrl?: string): ClientConfig {
  const ai = getAiRuntime();
  const google = getGoogleCredentials();
  const microsoft = getMicrosoftCredentials();
  const schoology = getSchoologyCredentials();
  return {
    googleConfigured: google.configured,
    googleCredentialSource: google.source === "stored" ? "store" : google.source,
    microsoftConfigured: microsoft.configured,
    microsoftCredentialSource: microsoft.source === "stored" ? "store" : microsoft.source,
    schoologyConfigured: schoology.configured,
    schoologyCredentialSource: schoology.source === "stored" ? "store" : schoology.source,
    aiConfigured: ai.configured,
    aiKeySource: ai.source === "stored" ? "store" : ai.source,
    aiProviderLabel: ai.label,
    aiModel: ai.configured ? ai.model : "",
    stripeConfigured: isStripeConfigured(),
    appUrl: appUrl ?? getAppUrl(req),
  };
}

export function toPublicUser(user: User): UserPublic {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    grade: user.grade,
    school: user.school,
    mode: user.mode,
    plan: user.plan,
    planInterval: user.planInterval,
    planStartedAt: user.planStartedAt,
    planRenewsAt: user.planRenewsAt,
    planTrialEndsAt: user.planTrialEndsAt,
    stripeCustomerId: user.stripeCustomerId,
    aiUsesDate: user.aiUsesDate,
    aiUsesCount: user.aiUsesCount,
    humanizeUsesDate: user.humanizeUsesDate,
    humanizeUsesCount: user.humanizeUsesCount ?? 0,
    isDemo: user.isDemo,
    googleConnected: Boolean(user.google),
    googleEmail: user.google?.email,
    microsoftConnected: Boolean(user.microsoft),
    microsoftEmail: user.microsoft?.email,
    schoologyConnected: Boolean(user.schoology),
    schoologyName: user.schoology?.name || user.schoology?.email,
    canvasConnected: Boolean(user.canvas),
    canvasLabel: user.canvas?.name || user.canvas?.baseUrl,
    moodleConnected: Boolean(user.moodle),
    moodleLabel: user.moodle?.name || user.moodle?.baseUrl,
  };
}
