import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getCurrentUser } from "@/lib/auth";
import { getAppUrl } from "@/lib/config";
import { sanitizeNext } from "@/lib/http";
import {
  SCHOOLOGY_AUTHORIZE_URL,
  getSchoologyCredentials,
  schoologyRequestToken,
} from "@/lib/provider-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const STATE_COOKIE = "mindwick_schoology_state";

export async function GET(req: NextRequest) {
  const origin = getAppUrl(req);
  const next = sanitizeNext(req.nextUrl.searchParams.get("next"));
  const user = await getCurrentUser();
  if (!user) return NextResponse.redirect(new URL(`/login?next=${encodeURIComponent("/app/connectors")}`, origin));
  if (!getSchoologyCredentials().configured) {
    return NextResponse.redirect(new URL("/app/connectors?appError=schoology_not_configured", origin));
  }
  try {
    const requestToken = await schoologyRequestToken(origin);
    const nonce = crypto.randomUUID();
    const payload = Buffer.from(
      JSON.stringify({
        state: nonce,
        requestToken: requestToken.token,
        requestTokenSecret: requestToken.tokenSecret,
        next,
      }),
      "utf8",
    ).toString("base64url");
    const jar = await cookies();
    jar.set(STATE_COOKIE, payload, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 600,
    });
    const url = new URL(SCHOOLOGY_AUTHORIZE_URL);
    url.searchParams.set("oauth_token", requestToken.token);
    url.searchParams.set("state", nonce);
    return NextResponse.redirect(url.toString());
  } catch (error) {
    console.error("[mindwick] Schoology request token failed", error);
    return NextResponse.redirect(new URL("/app/connectors?appError=schoology_failed", origin));
  }
}
