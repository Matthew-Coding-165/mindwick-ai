import { NextResponse } from "next/server";
import { badRequest, readJson, requireUser } from "@/lib/http";
import { buildSteps } from "@/lib/steps";
import { newId, readStore, updateStore } from "@/lib/store";
import type { Task, TaskSource } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SOURCES: TaskSource[] = ["manual", "gmail", "calendar", "docs", "classroom"];

export async function GET() {
  const auth = await requireUser();
  if ("response" in auth) return auth.response;
  const tasks = readStore()
    .tasks.filter((t) => t.userId === auth.user.id)
    .sort((a, b) => {
      if (!a.dueAt && !b.dueAt) return a.createdAt.localeCompare(b.createdAt);
      if (!a.dueAt) return 1;
      if (!b.dueAt) return -1;
      return a.dueAt.localeCompare(b.dueAt);
    });
  return NextResponse.json({ tasks });
}

export async function POST(req: Request) {
  const auth = await requireUser();
  if ("response" in auth) return auth.response;
  const body = await readJson<Record<string, unknown>>(req);
  if (!body) return badRequest("Invalid JSON body");

  const title = typeof body.title === "string" ? body.title.trim() : "";
  if (!title) return badRequest("Give the task a title");
  if (title.length > 140) return badRequest("Keep the title under 140 characters");

  const subject = typeof body.subject === "string" && body.subject.trim() ? body.subject.trim().slice(0, 40) : "Other";
  const minutesRaw = typeof body.minutes === "number" ? body.minutes : Number(body.minutes ?? 25);
  const minutes = Number.isFinite(minutesRaw) ? Math.min(180, Math.max(5, Math.round(minutesRaw))) : 25;
  const needsHandIn = body.needsHandIn !== false;

  let dueAt: string | null = null;
  if (typeof body.dueAt === "string" && body.dueAt.trim()) {
    const d = new Date(body.dueAt);
    if (Number.isNaN(d.getTime())) return badRequest("Due date is not valid");
    dueAt = d.toISOString();
  }

  const source: TaskSource =
    typeof body.source === "string" && SOURCES.includes(body.source as TaskSource)
      ? (body.source as TaskSource)
      : "manual";
  const sourceLabel = typeof body.sourceLabel === "string" ? body.sourceLabel.trim().slice(0, 80) : undefined;
  const notes = typeof body.notes === "string" ? body.notes.trim().slice(0, 800) : undefined;

  const task: Task = {
    id: newId("t"),
    userId: auth.user.id,
    title,
    subject,
    dueAt,
    minutes,
    steps: buildSteps(title, subject, needsHandIn),
    status: "todo",
    source,
    sourceLabel,
    needsHandIn,
    notes,
    createdAt: new Date().toISOString(),
  };

  updateStore((store) => {
    store.tasks.push(task);
  });

  return NextResponse.json({ task }, { status: 201 });
}
