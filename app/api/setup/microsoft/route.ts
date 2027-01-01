import { NextResponse } from "next/server";
import { getClientConfig } from "@/lib/config";
import { badRequest, readJson, requireUser } from "@/lib/http";
import { updateStore } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Save Microsoft Entra ID OAuth client credentials (workspace-wide, server-side only). */
export async function POST(req: Request) {
  const auth = await requireUser();
  if ("response" in auth) return auth.response;
  const body = await readJson<{ clientId?: unknown; clientSecret?: unknown; tenantId?: unknown }>(req);
  if (!body) return badRequest("Invalid JSON body");

  const clientId = typeof body.clientId === "string" ? body.clientId.trim() : "";
  const clientSecret = typeof body.clientSecret === "string" ? body.clientSecret.trim() : "";
  const tenantRaw = typeof body.tenantId === "string" ? body.tenantId.trim() : "";
  const tenantId = tenantRaw || "common";

  if (clientId.length < 8) return badRequest("Paste the Application (client) ID from Microsoft Entra.");
  if (clientSecret.length < 6) return badRequest("Paste the client secret Value from Microsoft Entra.");
  if (!/^[A-Za-z0-9.-]+$/.test(tenantId)) {
    return badRequest("Tenant ID should be a directory ID, domain, common, organizations or consumers.");
  }

  updateStore((store) => {
    store.settings = store.settings ?? {};
    store.settings.microsoft = {
      clientId,
      clientSecret,
      tenantId,
      updatedAt: new Date().toISOString(),
    };
  });

  return NextResponse.json({ ok: true, config: getClientConfig(req) });
}

export async function DELETE(req: Request) {
  const auth = await requireUser();
  if ("response" in auth) return auth.response;
  updateStore((store) => {
    if (store.settings?.microsoft) delete store.settings.microsoft;
  });
  return NextResponse.json({ ok: true, config: getClientConfig(req) });
}
