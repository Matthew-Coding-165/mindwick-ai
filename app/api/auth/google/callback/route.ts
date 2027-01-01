import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  OAUTH_STATE_COOKIE,
  createSession,
  getCurrentUser,
  setSessionCookie,
  upsertGoogleUser,
} from "@/lib/auth";
import { getAppUrl } from "@/lib/config";
import { GoogleOAuthError, exchangeGoogleCode, fetchGoogleUserInfo } from "@/lib/google";
import { sanitizeNext } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Map Google's OAuth error codes to actionable messages on the login page. */
function oauthErrorCode(code: string): string {
  switch (code) {
    case "redirect_uri_mismatch":
    case "invalid_redirect_uri":
      return "google_redirect";
    case "invalid_client":
    case "unauthorized_client":
      return "google_client";
    case "invalid_grant":
    case "expired_token":
      return "google_grant";
    case "org_internal":
      return "google_org_internal";
    case "admin_policy_enforced":
      return "google_admin";
    case "access_denied":
      return "google_denied";
    default:
      return "google_failed";
  }
}

function decodeNext(state: string): string {
  const parts = state.split(".");
  if (parts.length < 2) return "/app";
  try {
    return sanitizeNext(Buffer.from(parts[1], "base64url").toString("utf8"));
  } catch {
    return "/app";
  }
}

export async function GET(req: NextRequest) {
  const origin = getAppUrl(req);
  const jar = await cookies();
  const expectedState = jar.get(OAUTH_STATE_COOKIE)?.value;
  const error = req.nextUrl.searchParams.get("error");
  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state") ?? "";

  const clearState = () => {
    jar.set(OAUTH_STATE_COOKIE, "", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 0,
    });
  };

  if (error) {
    clearState();
    return NextResponse.redirect(new URL(`/login?error=${oauthErrorCode(error)}`, origin));
  }
  if (!code || !state || !expectedState || state !== expectedState) {
    clearState();
    return NextResponse.redirect(new URL("/login?error=google_state", origin));
  }

  try {
    const tokens = await exchangeGoogleCode(code, origin);
    const profile = await fetchGoogleUserInfo(tokens.access_token);
    const current = await getCurrentUser();
    // Preview/sample accounts never carry over sample tasks into a real connected account.
    const attachId = current && !current.isDemo ? current.id : null;
    const user = upsertGoogleUser(
      profile,
      {
        email: profile.email,
        name: profile.name,
        picture: profile.picture,
        tokens: {
          accessToken: tokens.access_token,
          refreshToken: tokens.refresh_token,
          expiresAt: Date.now() + (tokens.expires_in ?? 3600) * 1000,
          scope: tokens.scope,
        },
      },
      attachId,
    );
    const sessionId = createSession(user.id);
    await setSessionCookie(sessionId);
    clearState();
    return NextResponse.redirect(new URL(decodeNext(state), origin));
  } catch (err) {
    console.error("[mindwick] Google OAuth callback failed", err);
    clearState();
    const code = err instanceof GoogleOAuthError ? oauthErrorCode(err.code) : "google_failed";
    return NextResponse.redirect(new URL(`/login?error=${code}`, origin));
  }
}
