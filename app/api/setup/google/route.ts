import { NextResponse } from "next/server";
import { getClientConfig } from "@/lib/config";
import { badRequest, readJson, requireUser } from "@/lib/http";
import { updateStore } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Save Google OAuth client credentials from the in-app Google setup guide (server-side only). */
export async function POST(req: Request) {
  const auth = await requireUser();
  if ("response" in auth) return auth.response;
  const body = await readJson<{ clientId?: unknown; clientSecret?: unknown }>(req);
  if (!body) return badRequest("Invalid JSON body");

  const clientId = typeof body.clientId === "string" ? body.clientId.trim() : "";
  const clientSecret = typeof body.clientSecret === "string" ? body.clientSecret.trim() : "";

  if (!clientId.toLowerCase().endsWith(".apps.googleusercontent.com")) {
    return badRequest("That doesn't look like a Google Client ID. It ends with .apps.googleusercontent.com.");
  }
  if (clientSecret.length < 8) {
    return badRequest("Paste the full Client Secret from Google Cloud.");
  }

  updateStore((store) => {
    store.settings = store.settings ?? {};
    store.settings.google = {
      clientId,
      clientSecret,
      updatedAt: new Date().toISOString(),
    };
  });

  return NextResponse.json({ ok: true, config: getClientConfig(req) });
}

export async function DELETE(req: Request) {
  const auth = await requireUser();
  if ("response" in auth) return auth.response;
  updateStore((store) => {
    if (store.settings?.google) delete store.settings.google;
  });
  return NextResponse.json({ ok: true, config: getClientConfig(req) });
}
