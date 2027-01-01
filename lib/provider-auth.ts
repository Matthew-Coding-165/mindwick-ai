import crypto from "node:crypto";
import { readStore } from "./store";

/* --------------------------------- shared --------------------------------- */

export class ProviderAuthError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "ProviderAuthError";
    this.code = code;
  }
}

export interface ProviderCredentials {
  configured: boolean;
  source: "stored" | "env" | "none";
}

function cleanOrigin(origin: string): string {
  return origin.replace(/\/+$/, "");
}

/* -------------------------------- Microsoft ------------------------------- */

export interface MicrosoftCredentials extends ProviderCredentials {
  clientId: string;
  clientSecret: string;
  tenantId: string;
}

export const MICROSOFT_SCOPES = [
  "openid",
  "profile",
  "email",
  "offline_access",
  "User.Read",
  "Mail.Read",
  "Calendars.Read",
  "Files.Read.All",
  "Tasks.Read",
  "Team.ReadBasic.All",
];

export function getMicrosoftCredentials(): MicrosoftCredentials {
  try {
    const stored = readStore().settings?.microsoft;
    if (stored?.clientId && stored?.clientSecret) {
      return {
        configured: true,
        source: "stored",
        clientId: stored.clientId,
        clientSecret: stored.clientSecret,
        tenantId: stored.tenantId?.trim() || "common",
      };
    }
  } catch {
    // fall back to env
  }
  const clientId = process.env.MICROSOFT_CLIENT_ID?.trim() ?? "";
  const clientSecret = process.env.MICROSOFT_CLIENT_SECRET?.trim() ?? "";
  const tenantId = process.env.MICROSOFT_TENANT_ID?.trim() || "common";
  if (clientId && clientSecret) {
    return { configured: true, source: "env", clientId, clientSecret, tenantId };
  }
  return { configured: false, source: "none", clientId: "", clientSecret: "", tenantId };
}

export function microsoftRedirectUri(origin: string): string {
  return `${cleanOrigin(origin)}/api/auth/microsoft/callback`;
}

function microsoftBase(tenantId: string): string {
  const override = process.env.MICROSOFT_BASE_URL?.trim().replace(/\/+$/, "");
  if (override) return `${override}/${encodeURIComponent(tenantId || "common")}`;
  return `https://login.microsoftonline.com/${encodeURIComponent(tenantId || "common")}`;
}

export function buildMicrosoftAuthUrl(origin: string, state: string, redirectUri?: string): string {
  const creds = getMicrosoftCredentials();
  const url = new URL(`${microsoftBase(creds.tenantId)}/oauth2/v2.0/authorize`);
  url.searchParams.set("client_id", creds.clientId);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("redirect_uri", redirectUri ?? microsoftRedirectUri(origin));
  url.searchParams.set("response_mode", "query");
  url.searchParams.set("scope", MICROSOFT_SCOPES.join(" "));
  url.searchParams.set("state", state);
  url.searchParams.set("prompt", "select_account");
  return url.toString();
}

interface MicrosoftTokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in?: number;
  scope?: string;
}

export async function exchangeMicrosoftCode(code: string, origin: string, redirectUri?: string): Promise<MicrosoftTokenResponse> {
  const creds = getMicrosoftCredentials();
  const body = new URLSearchParams({
    client_id: creds.clientId,
    client_secret: creds.clientSecret,
    code,
    redirect_uri: redirectUri ?? microsoftRedirectUri(origin),
    grant_type: "authorization_code",
    scope: MICROSOFT_SCOPES.join(" "),
  });
  const res = await fetch(`${microsoftBase(creds.tenantId)}/oauth2/v2.0/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
    cache: "no-store",
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    let codeName = `http_${res.status}`;
    try {
      const parsed = JSON.parse(text) as { error?: string };
      if (parsed.error) codeName = parsed.error;
    } catch {
      // keep status fallback
    }
    throw new ProviderAuthError(codeName, `Microsoft token exchange failed (${res.status}): ${text.slice(0, 240)}`);
  }
  return (await res.json()) as MicrosoftTokenResponse;
}

export async function refreshMicrosoftToken(refreshToken: string): Promise<MicrosoftTokenResponse> {
  const creds = getMicrosoftCredentials();
  const body = new URLSearchParams({
    client_id: creds.clientId,
    client_secret: creds.clientSecret,
    refresh_token: refreshToken,
    grant_type: "refresh_token",
    scope: MICROSOFT_SCOPES.join(" "),
  });
  const res = await fetch(`${microsoftBase(creds.tenantId)}/oauth2/v2.0/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
    cache: "no-store",
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new ProviderAuthError(`http_${res.status}`, `Microsoft token refresh failed (${res.status}): ${text.slice(0, 240)}`);
  }
  return (await res.json()) as MicrosoftTokenResponse;
}

export interface MicrosoftProfile {
  displayName?: string;
  mail?: string;
  userPrincipalName?: string;
}

export async function fetchMicrosoftMe(accessToken: string): Promise<MicrosoftProfile> {
  const graphBase = (process.env.MICROSOFT_GRAPH_BASE_URL?.trim() || "https://graph.microsoft.com/v1.0").replace(/\/+$/, "");
  const res = await fetch(`${graphBase}/me?$select=displayName,mail,userPrincipalName`, {
    headers: { Authorization: `Bearer ${accessToken}`, Accept: "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new ProviderAuthError(`graph_${res.status}`, `Microsoft Graph /me failed (${res.status})`);
  return (await res.json()) as MicrosoftProfile;
}

/* -------------------------------- Schoology ------------------------------- */

export interface SchoologyCredentials extends ProviderCredentials {
  consumerKey: string;
  consumerSecret: string;
}

export const SCHOOLOGY_REQUEST_TOKEN_URL = "https://api.schoology.com/v1/oauth/request_token";
export const SCHOOLOGY_ACCESS_TOKEN_URL = "https://api.schoology.com/v1/oauth/access_token";
export const SCHOOLOGY_AUTHORIZE_URL = "https://www.schoology.com/oauth/authorize";
export const SCHOOLOGY_API_BASE = "https://api.schoology.com/v1";

export function getSchoologyCredentials(): SchoologyCredentials {
  try {
    const stored = readStore().settings?.schoology;
    if (stored?.consumerKey && stored?.consumerSecret) {
      return {
        configured: true,
        source: "stored",
        consumerKey: stored.consumerKey,
        consumerSecret: stored.consumerSecret,
      };
    }
  } catch {
    // fall back to env
  }
  const consumerKey = process.env.SCHOOLOGY_CONSUMER_KEY?.trim() ?? "";
  const consumerSecret = process.env.SCHOOLOGY_CONSUMER_SECRET?.trim() ?? "";
  if (consumerKey && consumerSecret) {
    return { configured: true, source: "env", consumerKey, consumerSecret };
  }
  return { configured: false, source: "none", consumerKey: "", consumerSecret: "" };
}

export function schoologyCallbackUrl(origin: string): string {
  return `${cleanOrigin(origin)}/api/auth/schoology/callback`;
}

function percentEncode(value: string): string {
  return encodeURIComponent(value).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
}

/** RFC 5849 HMAC-SHA1 Authorization header. */
export function oauth1Header(params: {
  method: string;
  url: string;
  consumerKey: string;
  consumerSecret: string;
  token?: string;
  tokenSecret?: string;
  extra?: Record<string, string>;
}): string {
  const oauth: Record<string, string> = {
    oauth_consumer_key: params.consumerKey,
    oauth_nonce: crypto.randomBytes(16).toString("hex"),
    oauth_signature_method: "HMAC-SHA1",
    oauth_timestamp: String(Math.floor(Date.now() / 1000)),
    oauth_version: "1.0",
    ...(params.token ? { oauth_token: params.token } : {}),
    ...(params.extra ?? {}),
  };

  const url = new URL(params.url);
  const pairs: Array<[string, string]> = [];
  url.searchParams.forEach((value, key) => pairs.push([percentEncode(key), percentEncode(value)]));
  for (const [key, value] of Object.entries(oauth)) pairs.push([percentEncode(key), percentEncode(value)]);
  pairs.sort((a, b) => (a[0] === b[0] ? a[1].localeCompare(b[1]) : a[0].localeCompare(b[0])));

  const baseUrl = `${url.origin}${url.pathname}`;
  const baseString = [
    params.method.toUpperCase(),
    percentEncode(baseUrl),
    percentEncode(pairs.map(([k, v]) => `${k}=${v}`).join("&")),
  ].join("&");
  const signingKey = `${percentEncode(params.consumerSecret)}&${percentEncode(params.tokenSecret ?? "")}`;
  const signature = crypto.createHmac("sha1", signingKey).update(baseString).digest("base64");
  const headerPairs = [...Object.entries(oauth), ["oauth_signature", signature] as [string, string]];
  return `OAuth ${headerPairs.map(([k, v]) => `${percentEncode(k)}="${percentEncode(v)}"`).join(", ")}`;
}

function parseTokenBody(text: string): Record<string, string> {
  const result: Record<string, string> = {};
  try {
    const parsed = JSON.parse(text) as Record<string, unknown>;
    for (const [key, value] of Object.entries(parsed)) {
      if (typeof value === "string" || typeof value === "number") result[key] = String(value);
    }
    if (Object.keys(result).length > 0) return result;
  } catch {
    // not JSON — fall through to form-encoded
  }
  const params = new URLSearchParams(text);
  params.forEach((value, key) => {
    result[key] = value;
  });
  return result;
}

export async function schoologyRequestToken(origin: string): Promise<{ token: string; tokenSecret: string }> {
  const creds = getSchoologyCredentials();
  const header = oauth1Header({
    method: "POST",
    url: SCHOOLOGY_REQUEST_TOKEN_URL,
    consumerKey: creds.consumerKey,
    consumerSecret: creds.consumerSecret,
    extra: { oauth_callback: schoologyCallbackUrl(origin) },
  });
  const res = await fetch(SCHOOLOGY_REQUEST_TOKEN_URL, {
    method: "POST",
    headers: { Authorization: header, Accept: "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  const text = await res.text().catch(() => "");
  if (!res.ok) throw new ProviderAuthError(`request_token_${res.status}`, `Schoology request token failed (${res.status}): ${text.slice(0, 200)}`);
  const data = parseTokenBody(text);
  if (!data.oauth_token || !data.oauth_token_secret) {
    throw new ProviderAuthError("request_token_invalid", "Schoology returned no request token");
  }
  return { token: data.oauth_token, tokenSecret: data.oauth_token_secret };
}

export async function schoologyAccessToken(
  token: string,
  tokenSecret: string,
  verifier: string,
): Promise<{ token: string; tokenSecret: string }> {
  const creds = getSchoologyCredentials();
  const header = oauth1Header({
    method: "POST",
    url: SCHOOLOGY_ACCESS_TOKEN_URL,
    consumerKey: creds.consumerKey,
    consumerSecret: creds.consumerSecret,
    token,
    tokenSecret,
    extra: { oauth_verifier: verifier },
  });
  const res = await fetch(SCHOOLOGY_ACCESS_TOKEN_URL, {
    method: "POST",
    headers: { Authorization: header, Accept: "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  const text = await res.text().catch(() => "");
  if (!res.ok) throw new ProviderAuthError(`access_token_${res.status}`, `Schoology access token failed (${res.status}): ${text.slice(0, 200)}`);
  const data = parseTokenBody(text);
  if (!data.oauth_token || !data.oauth_token_secret) {
    throw new ProviderAuthError("access_token_invalid", "Schoology returned no access token");
  }
  return { token: data.oauth_token, tokenSecret: data.oauth_token_secret };
}

export interface SchoologyProfile {
  name?: string;
  email?: string;
}

export async function fetchSchoologyMe(accessToken: string, accessTokenSecret: string): Promise<SchoologyProfile> {
  const creds = getSchoologyCredentials();
  const url = `${SCHOOLOGY_API_BASE}/users/me`;
  const header = oauth1Header({
    method: "GET",
    url,
    consumerKey: creds.consumerKey,
    consumerSecret: creds.consumerSecret,
    token: accessToken,
    tokenSecret: accessTokenSecret,
  });
  const res = await fetch(url, {
    headers: { Authorization: header, Accept: "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new ProviderAuthError(`schoology_me_${res.status}`, `Schoology /users/me failed (${res.status})`);
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  const pick = (...keys: string[]) => {
    for (const key of keys) {
      const value = data[key];
      if (typeof value === "string" && value.trim()) return value.trim();
    }
    return undefined;
  };
  const first = typeof data.name_first === "string" ? data.name_first : "";
  const last = typeof data.name_last === "string" ? data.name_last : "";
  return {
    name: pick("name_display", "name") || `${first} ${last}`.trim() || undefined,
    email: pick("primary_email", "email", "username"),
  };
}
