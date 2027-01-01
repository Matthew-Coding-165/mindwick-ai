import { NextResponse } from "next/server";
import { getClientConfig } from "@/lib/config";
import { badRequest, readJson, requireUser } from "@/lib/http";
import { updateStore } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Save Schoology API app consumer key + secret (workspace-wide, server-side only). */
export async function POST(req: Request) {
  const auth = await requireUser();
  if ("response" in auth) return auth.response;
  const body = await readJson<{ consumerKey?: unknown; consumerSecret?: unknown }>(req);
  if (!body) return badRequest("Invalid JSON body");

  const consumerKey = typeof body.consumerKey === "string" ? body.consumerKey.trim() : "";
  const consumerSecret = typeof body.consumerSecret === "string" ? body.consumerSecret.trim() : "";
  if (consumerKey.length < 4) return badRequest("Paste your Schoology API app's Consumer Key.");
  if (consumerSecret.length < 6) return badRequest("Paste your Schoology API app's Consumer Secret.");

  updateStore((store) => {
    store.settings = store.settings ?? {};
    store.settings.schoology = {
      consumerKey,
      consumerSecret,
      updatedAt: new Date().toISOString(),
    };
  });

  return NextResponse.json({ ok: true, config: getClientConfig(req) });
}

export async function DELETE(req: Request) {
  const auth = await requireUser();
  if ("response" in auth) return auth.response;
  updateStore((store) => {
    if (store.settings?.schoology) delete store.settings.schoology;
  });
  return NextResponse.json({ ok: true, config: getClientConfig(req) });
}
