import { NextResponse } from "next/server";
import { clearAuthCookies } from "@/lib/auth";
import { requireUser } from "@/lib/http";
import { updateStore } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  const auth = await requireUser();
  if ("response" in auth) return auth.response;
  const userId = auth.user.id;

  updateStore((store) => {
    store.users = store.users.filter((u) => u.id !== userId);
    store.tasks = store.tasks.filter((t) => t.userId !== userId);
    store.focusSessions = store.focusSessions.filter((f) => f.userId !== userId);
    store.studySessions = store.studySessions.filter((s) => s.userId !== userId);
    store.reportedTests = store.reportedTests.filter((r) => r.userId !== userId);
    delete store.connectorCache[userId];
    for (const [sessionId, uid] of Object.entries(store.sessions)) {
      if (uid === userId) delete store.sessions[sessionId];
    }
  });

  await clearAuthCookies();
  return NextResponse.json({ ok: true });
}
