"use client";

import { useState } from "react";
import { Check, CheckCheck } from "lucide-react";
import { useApp } from "./AppProvider";
import { ApiError, api } from "@/lib/client";
import { cx, formatDue, isOverdue, subjectTone } from "@/lib/format";
import type { Task } from "@/lib/types";

export default function TaskRow({
  task,
  onUpdated,
  compact = false,
}: {
  task: Task;
  onUpdated: (task: Task) => void;
  compact?: boolean;
}) {
  const { toast } = useApp();
  const [busy, setBusy] = useState(false);
  const done = task.status !== "todo";
  const tone = subjectTone(task.subject);
  const overdue = isOverdue(task.dueAt, task.status);

  async function patch(body: Record<string, unknown>, message?: string, tone?: "success" | "default") {
    setBusy(true);
    try {
      const { task: updated } = await api<{ task: Task }>(`/api/tasks/${task.id}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      });
      onUpdated(updated);
      if (message) toast(message, tone ?? "default");
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Couldn't update that task.", "error");
    } finally {
      setBusy(false);
    }
  }

  async function toggle() {
    if (busy || task.status === "handed_in") return;
    if (task.status === "todo") {
      await patch(
        { status: "done" },
        task.needsHandIn ? "Marked done. One last step: hand it in when you submit it." : "Nice — marked done.",
        "success",
      );
    } else {
      await patch({ status: "todo" }, "Moved back to today.");
    }
  }

  return (
    <div
      className={cx(
        "task-row",
        done && "is-complete",
        task.status === "handed_in" && "is-handed-in",
        compact && "task-row--compact",
      )}
    >
      <button
        type="button"
        className={cx("task-check", done && "is-checked")}
        onClick={toggle}
        disabled={busy || task.status === "handed_in"}
        aria-label={
          task.status === "handed_in"
            ? `${task.title}: handed in`
            : done
              ? `Mark ${task.title} as not done`
              : `Mark ${task.title} as done`
        }
        aria-pressed={done}
      >
        {done && <Check size={14} strokeWidth={3} aria-hidden="true" />}
      </button>

      <div className="task-main">
        <div className="task-title">{task.title}</div>
        {!compact && (
          <div className="task-meta">
            <span className={cx("subject-dot", `tone-${tone}`)} aria-hidden="true" />
            <span>{task.subject}</span>
            <span className="meta-dot">·</span>
            <span className={cx(overdue && "text-warn")}>{formatDue(task.dueAt)}</span>
            <span className="meta-dot">·</span>
            <span>{task.minutes} min</span>
            {task.sourceLabel ? (
              <>
                <span className="meta-dot">·</span>
                <span className="task-source">{task.sourceLabel}</span>
              </>
            ) : null}
          </div>
        )}
      </div>

      <div className="task-side">
        {task.status === "done" && task.needsHandIn && (
          <button
            type="button"
            className="handin-btn"
            onClick={() => patch({ status: "handed_in" }, "Handed in. That's the last mile.", "success")}
            disabled={busy}
          >
            Hand in
          </button>
        )}
        {task.status === "handed_in" ? (
          <span className="status-chip status-chip--green">
            <CheckCheck size={13} aria-hidden="true" /> Handed in
          </span>
        ) : task.status === "done" ? (
          <span className="status-chip">Done</span>
        ) : overdue ? (
          <span className="status-chip status-chip--warn">Overdue</span>
        ) : null}
      </div>
    </div>
  );
}
