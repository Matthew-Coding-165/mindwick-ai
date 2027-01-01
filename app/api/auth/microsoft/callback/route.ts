import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getCurrentUser } from "@/lib/auth";
import { getAppUrl } from "@/lib/config";
import { sanitizeNext } from "@/lib/http";
import { ProviderAuthError, exchangeMicrosoftCode, fetchMicrosoftMe } from "@/lib/provider-auth";
import { updateStore } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const STATE_COOKIE = "mindwick_ms_state";

function decodeNext(state: string): string {
  const parts = state.split(".");
  if (parts.length < 2) return "/app/connectors";
  try {
    return sanitizeNext(Buffer.from(parts[1], "base64url").toString("utf8"));
  } catch {
    return "/app/connectors";
  }
}

function errorCodeFor(err: unknown): string {
  if (err instanceof ProviderAuthError) {
    if (err.code === "access_denied") return "microsoft_denied";
    if (/invalid_client|unauthorized_client/.test(err.code)) return "microsoft_client";
    if (/invalid_grant|expired/.test(err.code)) return "microsoft_grant";
    if (/redirect|invalid_request/.test(err.code)) return "microsoft_redirect";
  }
  return "microsoft_failed";
}

export async function GET(req: NextRequest) {
  const origin = getAppUrl(req);
  const jar = await cookies();
  const expectedState = jar.get(STATE_COOKIE)?.value;
  const error = req.nextUrl.searchParams.get("error");
  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state") ?? "";
  const clearState = () => {
    jar.set(STATE_COOKIE, "", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 0,
    });
  };

  if (error) {
    clearState();
    return NextResponse.redirect(new URL(`/app/connectors?appError=${error === "access_denied" ? "microsoft_denied" : "microsoft_failed"}`, origin));
  }
  if (!code || !state || !expectedState || state !== expectedState) {
    clearState();
    return NextResponse.redirect(new URL("/app/connectors?appError=microsoft_state", origin));
  }
  const current = await getCurrentUser();
  if (!current) {
    clearState();
    return NextResponse.redirect(new URL("/login?next=%2Fapp%2Fconnectors", origin));
  }

  try {
    const tokens = await exchangeMicrosoftCode(code, origin);
    const profile = await fetchMicrosoftMe(tokens.access_token);
    const email = profile.mail || profile.userPrincipalName || undefined;
    const now = new Date().toISOString();
    updateStore((store) => {
      const user = store.users.find((u) => u.id === current.id);
      if (!user) return;
      user.microsoft = {
        email,
        name: profile.displayName || email,
        tokens: {
          accessToken: tokens.access_token,
          refreshToken: tokens.refresh_token,
          expiresAt: Date.now() + (tokens.expires_in ?? 3600) * 1000,
          scope: tokens.scope,
        },
        connectedAt: now,
      };
    });
    clearState();
    return NextResponse.redirect(new URL(decodeNext(state), origin));
  } catch (err) {
    console.error("[mindwick] Microsoft OAuth callback failed", err);
    clearState();
    return NextResponse.redirect(new URL(`/app/connectors?appError=${errorCodeFor(err)}`, origin));
  }
}
