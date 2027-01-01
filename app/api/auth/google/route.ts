import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { OAUTH_STATE_COOKIE } from "@/lib/auth";
import { getAppUrl, isGoogleConfigured } from "@/lib/config";
import { buildGoogleAuthUrl } from "@/lib/google";
import { sanitizeNext } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!isGoogleConfigured()) {
    return NextResponse.redirect(new URL("/login?error=google_not_configured", getAppUrl(req)));
  }
  const next = sanitizeNext(req.nextUrl.searchParams.get("next"));
  const nonce = crypto.randomUUID();
  const encodedNext = Buffer.from(next, "utf8").toString("base64url");
  const state = `${nonce}.${encodedNext}`;

  const jar = await cookies();
  jar.set(OAUTH_STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 600,
  });

  const origin = getAppUrl(req);
  return NextResponse.redirect(buildGoogleAuthUrl(origin, state));
}
