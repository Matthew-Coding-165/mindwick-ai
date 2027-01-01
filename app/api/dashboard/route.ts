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
  const tasks = store.tasks
    .filter((t) => t.userId === user.id)
    .sort((a, b) => {
      if (!a.dueAt && !b.dueAt) return a.createdAt.localeCompare(b.createdAt);
      if (!a.dueAt) return 1;
      if (!b.dueAt) return -1;
      return a.dueAt.localeCompare(b.dueAt);
    });
  const focusSessions = store.focusSessions
    .filter((f) => f.userId === user.id)
    .sort((a, b) => b.completedAt.localeCompare(a.completedAt))
    .slice(0, 30);
  const studySessions = store.studySessions
    .filter((s) => s.userId === user.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 20);

  return NextResponse.json({
    tasks,
    connectors,
    focusSessions,
    studySessions,
    serverNow: new Date().toISOString(),
  });
}
