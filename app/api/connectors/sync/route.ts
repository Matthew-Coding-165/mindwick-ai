import { NextResponse } from "next/server";
import { syncUserConnectors } from "@/lib/connectors";
import { requireUser } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  const auth = await requireUser();
  if ("response" in auth) return auth.response;
  try {
    const connectors = await syncUserConnectors(auth.user);
    return NextResponse.json({ connectors });
  } catch (error) {
    console.error("[mindwick] Connector sync failed", error);
    return NextResponse.json(
      { error: "Sync failed. If you connected Google, try reconnecting it.", code: "SYNC_FAILED" },
      { status: 502 },
    );
  }
}
