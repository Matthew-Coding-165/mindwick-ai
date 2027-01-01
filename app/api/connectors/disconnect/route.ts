import { NextResponse } from "next/server";
import { disconnectGoogle } from "@/lib/connectors";
import { requireUser } from "@/lib/http";
import { readStore } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  const auth = await requireUser();
  if ("response" in auth) return auth.response;
  disconnectGoogle(auth.user.id);
  const connectors = readStore().connectorCache[auth.user.id] ?? null;
  return NextResponse.json({ ok: true, connectors });
}
