import { NextRequest, NextResponse } from "next/server";
import { createSession, ensureDemoUser, setSessionCookie } from "@/lib/auth";
import { getAppUrl } from "@/lib/config";
import { sanitizeNext } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const next = sanitizeNext(req.nextUrl.searchParams.get("next"));
  const user = ensureDemoUser();
  const sessionId = createSession(user.id);
  await setSessionCookie(sessionId);
  return NextResponse.redirect(new URL(next, getAppUrl(req)));
}
