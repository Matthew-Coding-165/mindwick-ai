import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getCurrentUser } from "@/lib/auth";
import { getAppUrl, getClientConfig } from "@/lib/config";
import { sanitizeNext } from "@/lib/http";
import { buildMicrosoftAuthUrl, getMicrosoftCredentials } from "@/lib/provider-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const STATE_COOKIE = "mindwick_ms_state";

export async function GET(req: NextRequest) {
  const origin = getAppUrl(req);
  const next = sanitizeNext(req.nextUrl.searchParams.get("next"));
  const user = await getCurrentUser();
  if (!user) return NextResponse.redirect(new URL(`/login?next=${encodeURIComponent("/app/connectors")}`, origin));
  if (!getMicrosoftCredentials().configured) {
    return NextResponse.redirect(new URL("/app/connectors?appError=microsoft_not_configured", origin));
  }
  const nonce = crypto.randomUUID();
  const encodedNext = Buffer.from(next, "utf8").toString("base64url");
  const state = `${nonce}.${encodedNext}`;
  const jar = await cookies();
  jar.set(STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 600,
  });
  return NextResponse.redirect(buildMicrosoftAuthUrl(origin, state));
}
