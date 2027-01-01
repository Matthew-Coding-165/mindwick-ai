import { NextResponse } from "next/server";
import { getClientConfig, toPublicUser } from "@/lib/config";
import { badRequest, readJson, requireUser } from "@/lib/http";
import { updateStore } from "@/lib/store";
import type { User } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface Context {
  params: Promise<{ provider: string }>;
}

function normalizeBaseUrl(raw: string): { ok: true; url: string } | { ok: false; error: string } {
  let value = raw.trim();
  if (!value) return { ok: false, error: "Enter your school's site address." };
  if (!/^https?:\/\//i.test(value)) value = `https://${value}`;
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    return { ok: false, error: "That doesn't look like a web address. Example: https://yourschool.instructure.com" };
  }
  const local = /^(localhost|127\.0\.0\.1)$/i.test(parsed.hostname);
  if (parsed.protocol !== "https:" && !local) {
    return { ok: false, error: "Use the https:// address of your school's site." };
  }
  const path = parsed.pathname.replace(/\/+$/, "");
  return { ok: true, url: `${parsed.origin}${path === "/" ? "" : path}` };
}

async function connectCanvas(baseUrl: string, token: string): Promise<{ name?: string; email?: string }> {
  const res = await fetch(`${baseUrl}/api/v1/users/self`, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  if (res.status === 401 || res.status === 403) {
    throw new Error("Canvas rejected that access token. Create a new token in Canvas → Account → Settings and paste the whole thing.");
  }
  if (!res.ok) throw new Error(`Canvas returned an error (${res.status}). Check the Canvas web address and try again.`);
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  const name = typeof data.name === "string" ? data.name : typeof data.short_name === "string" ? data.short_name : undefined;
  const email =
    typeof data.email === "string"
      ? data.email
      : typeof data.login_id === "string"
        ? data.login_id
        : undefined;
  if (!data.id) throw new Error("Canvas didn't return your profile. Check the Canvas web address.");
  return { name, email };
}

async function connectMoodle(baseUrl: string, token: string): Promise<{ name?: string; email?: string }> {
  const url = new URL(`${baseUrl}/webservice/rest/server.php`);
  url.searchParams.set("wstoken", token);
  url.searchParams.set("wsfunction", "core_webservice_get_site_info");
  url.searchParams.set("moodlewsrestformat", "json");
  const res = await fetch(url, {
    headers: { Accept: "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  const text = await res.text().catch(() => "");
  let data: Record<string, unknown> = {};
  try {
    data = JSON.parse(text) as Record<string, unknown>;
  } catch {
    // handled below
  }
  if (!res.ok || data.exception || data.errorcode) {
    throw new Error("Moodle rejected that web service token. Check the site address and token, and make sure web services are enabled.");
  }
  if (!data.sitename && !data.fullname && !data.userid) {
    throw new Error("Moodle didn't return your profile. Check the site address points to your Moodle home page.");
  }
  return {
    name:
      (typeof data.fullname === "string" && data.fullname) ||
      (typeof data.username === "string" && data.username) ||
      (typeof data.sitename === "string" && data.sitename) ||
      undefined,
    email: typeof data.email === "string" ? data.email : undefined,
  };
}

function updatedUser(userId: string): User | null {
  return updateStore((store) => {
    const found = store.users.find((u) => u.id === userId);
    return found ? { ...found } : null;
  });
}

export async function POST(req: Request, context: Context) {
  const auth = await requireUser();
  if ("response" in auth) return auth.response;
  const { provider } = await context.params;
  if (provider !== "canvas" && provider !== "moodle") {
    return badRequest("Unsupported provider");
  }
  const body = await readJson<{ baseUrl?: unknown; token?: unknown }>(req);
  if (!body) return badRequest("Invalid JSON body");

  const normalized = normalizeBaseUrl(typeof body.baseUrl === "string" ? body.baseUrl : "");
  if (!normalized.ok) return badRequest(normalized.error);
  const token = (typeof body.token === "string" ? body.token : "").trim().replace(/^Bearer\s+/i, "");
  if (token.length < 8) {
    return badRequest(
      provider === "canvas"
        ? "Paste your Canvas access token (Account → Settings → New Access Token)."
        : "Paste your Moodle web service token.",
    );
  }

  try {
    const profile =
      provider === "canvas"
        ? await connectCanvas(normalized.url, token)
        : await connectMoodle(normalized.url, token);
    const now = new Date().toISOString();
    updateStore((store) => {
      const user = store.users.find((u) => u.id === auth.user.id);
      if (!user) return;
      if (provider === "canvas") {
        user.canvas = { baseUrl: normalized.url, token, name: profile.name, email: profile.email, connectedAt: now };
      } else {
        user.moodle = { baseUrl: normalized.url, token, name: profile.name, email: profile.email, connectedAt: now };
      }
    });
    const fresh = updatedUser(auth.user.id);
    return NextResponse.json({ ok: true, user: fresh ? toPublicUser(fresh) : null, config: getClientConfig(req) });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.name === "TimeoutError"
          ? "That school site took too long to answer. Check the web address and try again."
          : error.message
        : "Couldn't connect. Check the web address and token.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(req: Request, context: Context) {
  const auth = await requireUser();
  if ("response" in auth) return auth.response;
  const { provider } = await context.params;
  if (provider !== "canvas" && provider !== "moodle") return badRequest("Unsupported provider");
  updateStore((store) => {
    const user = store.users.find((u) => u.id === auth.user.id);
    if (!user) return;
    if (provider === "canvas") delete user.canvas;
    else delete user.moodle;
  });
  const fresh = updatedUser(auth.user.id);
  return NextResponse.json({ ok: true, user: fresh ? toPublicUser(fresh) : null, config: getClientConfig(req) });
}
