import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getCurrentUser } from "@/lib/auth";
import { getAppUrl } from "@/lib/config";
import { sanitizeNext } from "@/lib/http";
import { fetchSchoologyMe, schoologyAccessToken } from "@/lib/provider-auth";
import { updateStore } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const STATE_COOKIE = "mindwick_schoology_state";

interface StatePayload {
  state: string;
  requestToken: string;
  requestTokenSecret: string;
  next?: string;
}

function readState(raw: string | undefined): StatePayload | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(Buffer.from(raw, "base64url").toString("utf8")) as Partial<StatePayload>;
    if (!parsed.state || !parsed.requestToken || !parsed.requestTokenSecret) return null;
    return {
      state: parsed.state,
      requestToken: parsed.requestToken,
      requestTokenSecret: parsed.requestTokenSecret,
      next: parsed.next,
    };
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  const origin = getAppUrl(req);
  const jar = await cookies();
  const saved = readState(jar.get(STATE_COOKIE)?.value);
  const clearState = () => {
    jar.set(STATE_COOKIE, "", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 0,
    });
  };
  const query = req.nextUrl.searchParams;
  if (query.get("error") || query.get("denied") === "true") {
    clearState();
    return NextResponse.redirect(new URL("/app/connectors?appError=schoology_denied", origin));
  }
  const token = query.get("oauth_token");
  const verifier = query.get("oauth_verifier");
  if (!saved || !token || !verifier || token !== saved.requestToken) {
    clearState();
    return NextResponse.redirect(new URL("/app/connectors?appError=schoology_state", origin));
  }
  const current = await getCurrentUser();
  if (!current) {
    clearState();
    return NextResponse.redirect(new URL("/login?next=%2Fapp%2Fconnectors", origin));
  }
  try {
    const access = await schoologyAccessToken(saved.requestToken, saved.requestTokenSecret, verifier);
    const profile = await fetchSchoologyMe(access.token, access.tokenSecret);
    const now = new Date().toISOString();
    updateStore((store) => {
      const user = store.users.find((u) => u.id === current.id);
      if (!user) return;
      user.schoology = {
        name: profile.name,
        email: profile.email,
        accessToken: access.token,
        accessTokenSecret: access.tokenSecret,
        connectedAt: now,
      };
    });
    clearState();
    return NextResponse.redirect(new URL(sanitizeNext(saved.next ?? "/app/connectors"), origin));
  } catch (error) {
    console.error("[mindwick] Schoology OAuth callback failed", error);
    clearState();
    return NextResponse.redirect(new URL("/app/connectors?appError=schoology_failed", origin));
  }
}
