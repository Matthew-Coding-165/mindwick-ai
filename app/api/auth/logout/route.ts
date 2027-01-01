import { NextResponse } from "next/server";
import { clearAuthCookies, destroySession, getSessionId } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  const sessionId = await getSessionId();
  if (sessionId) destroySession(sessionId);
  await clearAuthCookies();
  return NextResponse.json({ ok: true });
}
