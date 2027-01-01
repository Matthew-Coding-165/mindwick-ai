import { NextResponse } from "next/server";
import { badRequest, readJson, requireUser } from "@/lib/http";
import { updateStore } from "@/lib/store";
import type { TaskStatus } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const STATUSES: TaskStatus[] = ["todo", "done", "handed_in"];

interface Context {
  params: Promise<{ id: string }>;
}

export async function PATCH(req: Request, context: Context) {
  const auth = await requireUser();
  if ("response" in auth) return auth.response;
  const { id } = await context.params;
  const body = await readJson<Record<string, unknown>>(req);
  if (!body) return badRequest("Invalid JSON body");

  let notFound = false;
  let invalid = "";

  const updated = updateStore((store) => {
    const task = store.tasks.find((t) => t.id === id && t.userId === auth.user.id);
    if (!task) {
      notFound = true;
      return null;
    }

    if (typeof body.status === "string") {
      if (!STATUSES.includes(body.status as TaskStatus)) {
        invalid = "Status must be todo, done, or handed_in";
        return null;
      }
      const status = body.status as TaskStatus;
      task.status = status;
      task.statusChangedAt = new Date().toISOString();
      if (status === "todo") {
        task.steps = task.steps.map((s) => ({ ...s, done: false }));
      } else {
        task.steps = task.steps.map((s) => ({ ...s, done: true }));
      }
    }

    if ("dueAt" in body) {
      if (body.dueAt === null || body.dueAt === "") {
        task.dueAt = null;
      } else if (typeof body.dueAt === "string") {
        const d = new Date(body.dueAt);
        if (Number.isNaN(d.getTime())) {
          invalid = "Due date is not valid";
          return null;
        }
        task.dueAt = d.toISOString();
      }
    }

    if (typeof body.toggleStepIndex === "number" && Number.isInteger(body.toggleStepIndex)) {
      const step = task.steps[body.toggleStepIndex];
      if (step) step.done = !step.done;
    }

    return { ...task };
  });

  if (invalid) return badRequest(invalid);
  if (notFound) return NextResponse.json({ error: "Task not found" }, { status: 404 });
  return NextResponse.json({ task: updated });
}

export async function DELETE(_req: Request, context: Context) {
  const auth = await requireUser();
  if ("response" in auth) return auth.response;
  const { id } = await context.params;
  let found = false;
  updateStore((store) => {
    const idx = store.tasks.findIndex((t) => t.id === id && t.userId === auth.user.id);
    if (idx >= 0) {
      store.tasks.splice(idx, 1);
      found = true;
    }
  });
  if (!found) return NextResponse.json({ error: "Task not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
