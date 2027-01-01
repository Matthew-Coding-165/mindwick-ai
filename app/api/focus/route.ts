import { NextResponse } from "next/server";
import { badRequest, readJson, requireUser } from "@/lib/http";
import { newId, readStore, updateStore } from "@/lib/store";
import type { FocusSession } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const auth = await requireUser();
  if ("response" in auth) return auth.response;
  const body = await readJson<Record<string, unknown>>(req);
  if (!body) return badRequest("Invalid JSON body");

  const minutesRaw = typeof body.minutes === "number" ? body.minutes : Number(body.minutes);
  const minutes = Math.round(minutesRaw);
  if (!Number.isFinite(minutes) || minutes < 1 || minutes > 180) {
    return badRequest("Focus minutes must be between 1 and 180");
  }
  const taskId = typeof body.taskId === "string" && body.taskId ? body.taskId : null;
  const ownsTask =
    taskId === null || readStore().tasks.some((t) => t.id === taskId && t.userId === auth.user.id);

  const session: FocusSession = {
    id: newId("f"),
    userId: auth.user.id,
    taskId: ownsTask ? taskId : null,
    minutes,
    completedAt: new Date().toISOString(),
  };

  const focusSessions = updateStore((store) => {
    store.focusSessions.push(session);
    return store.focusSessions
      .filter((f) => f.userId === auth.user.id)
      .sort((a, b) => b.completedAt.localeCompare(a.completedAt))
      .slice(0, 30);
  });

  return NextResponse.json({ session, focusSessions }, { status: 201 });
}
