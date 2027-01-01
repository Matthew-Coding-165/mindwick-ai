import { getAiRuntime } from "./ai";
import { getGoogleCredentials } from "./google";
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

export function getAppUrl(req?: Request): string {
  const fromEnv = (process.env.APP_URL || process.env.RENDER_EXTERNAL_URL)?.trim().replace(/\/+$/, "");
  if (fromEnv) return fromEnv;
  if (req) {
    // Behind tunnels/proxies (Cloudflare, Render, Fly), req.url can contain
    // the internal localhost origin. Rebuild the public origin from forwarded headers.
    const first = (value: string | null) => value?.split(",")[0]?.trim() || "";
    const host = first(req.headers.get("x-forwarded-host")) || first(req.headers.get("host"));
    let fallbackProto = "https";
    try {
      fallbackProto = new URL(req.url).protocol.replace(":", "") || "https";
    } catch {
      // keep fallback
    }
    const proto = first(req.headers.get("x-forwarded-proto")) || fallbackProto;
    if (host) return `${proto}://${host}`;
    try {
      return new URL(req.url).origin;
    } catch {
      // ignore malformed request URL
    }
  }
  return "http://localhost:3000";
}

export function getClientConfig(req?: Request): ClientConfig {
  const ai = getAiRuntime();
  const google = getGoogleCredentials();
  return {
    googleConfigured: google.configured,
    googleCredentialSource: google.source === "stored" ? "store" : google.source,
    aiConfigured: ai.configured,
    aiKeySource: ai.source === "stored" ? "store" : ai.source,
    aiProviderLabel: ai.label,
    aiModel: ai.configured ? ai.model : "",
    stripeConfigured: isStripeConfigured(),
    appUrl: getAppUrl(req),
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
    stripeCustomerId: user.stripeCustomerId,
    aiUsesDate: user.aiUsesDate,
    aiUsesCount: user.aiUsesCount,
    humanizeUsesDate: user.humanizeUsesDate,
    humanizeUsesCount: user.humanizeUsesCount ?? 0,
    isDemo: user.isDemo,
    googleConnected: Boolean(user.google),
    googleEmail: user.google?.email,
  };
}
