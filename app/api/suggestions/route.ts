import { NextResponse } from "next/server";
import { getConnectorData } from "@/lib/connectors";
import { requireUser } from "@/lib/http";
import { buildSuggestions } from "@/lib/insights";
import { readStore } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Cross-source suggestions: scans Gmail, Calendar, Docs, Classroom + user-reported tests. */
export async function GET() {
  const auth = await requireUser();
  if ("response" in auth) return auth.response;
  const user = auth.user;
  const connectors = await getConnectorData(user);
  const reports = readStore().reportedTests.filter((r) => r.userId === user.id);
  const { suggestions, scanned } = buildSuggestions(connectors, reports, new Date());
  return NextResponse.json({
    suggestions,
    scanned,
    connectorsSource: connectors.source,
    syncedAt: connectors.syncedAt,
    connectorsErrors: connectors.errors ?? null,
    school: user.school ?? "",
    grade: user.grade,
  });
}
