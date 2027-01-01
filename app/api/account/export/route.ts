import { NextResponse } from "next/server";
import { requireUser } from "@/lib/http";
import { readStore } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireUser();
  if ("response" in auth) return auth.response;
  const user = auth.user;
  const store = readStore();
  const payload = {
    exportedAt: new Date().toISOString(),
    account: {
      id: user.id,
      name: user.name,
      email: user.email,
      grade: user.grade,
      school: user.school,
      mode: user.mode,
      plan: user.plan,
      planInterval: user.planInterval,
      planRenewsAt: user.planRenewsAt,
      createdAt: user.createdAt,
      googleConnected: Boolean(user.google),
      microsoftConnected: Boolean(user.microsoft),
      schoologyConnected: Boolean(user.schoology),
      canvasConnected: Boolean(user.canvas),
      moodleConnected: Boolean(user.moodle),
      connectedApps: {
        microsoft: user.microsoft ? { email: user.microsoft.email, connectedAt: user.microsoft.connectedAt } : null,
        schoology: user.schoology ? { name: user.schoology.name, connectedAt: user.schoology.connectedAt } : null,
        canvas: user.canvas ? { baseUrl: user.canvas.baseUrl, name: user.canvas.name, connectedAt: user.canvas.connectedAt } : null,
        moodle: user.moodle ? { baseUrl: user.moodle.baseUrl, name: user.moodle.name, connectedAt: user.moodle.connectedAt } : null,
      },
    },
    tasks: store.tasks.filter((t) => t.userId === user.id),
    focusSessions: store.focusSessions.filter((f) => f.userId === user.id),
    studySessions: store.studySessions.filter((s) => s.userId === user.id),
    reportedTests: store.reportedTests.filter((r) => r.userId === user.id),
    connectedContentCache: store.connectorCache[user.id] ?? null,
  };
  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="mindwick-data-export-${new Date().toISOString().slice(0, 10)}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
