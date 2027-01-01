import { NextResponse } from "next/server";
import { getConnectorData } from "@/lib/connectors";
import { requireUser } from "@/lib/http";
import { readStore } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireUser();
  if ("response" in auth) return auth.response;
  const user = auth.user;
  const store = readStore();
  const connectors = await getConnectorData(user);
  const sessions = store.studySessions
    .filter((s) => s.userId === user.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return NextResponse.json({
    sessions,
    docs: connectors.docs.items,
    connectorsSource: connectors.source,
    syncedAt: connectors.syncedAt,
  });
}
