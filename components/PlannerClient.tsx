"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CalendarDays,
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Inbox,
  Plus,
  RefreshCw,
} from "lucide-react";
import { useApp } from "./AppProvider";
import { ApiError, api, requestCapture } from "@/lib/client";
import {
  addDays,
  atTime,
  cx,
  formatClock,
  formatDue,
  formatMonthDay,
  formatWeekday,
  isSameDay,
  nextSlot,
  startOfDay,
  startOfWeekMonday,
  subjectTone,
} from "@/lib/format";
import type { Task } from "@/lib/types";

const DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function PlannerClient() {
  const { toast } = useApp();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [weekOffset, setWeekOffset] = useState(0);
  const [busyId, setBusyId] = useState<string | null>(null);
  const weekRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async (showSkeleton = false) => {
    if (showSkeleton) setLoading(true);
    setError("");
    try {
      const data = await api<{ tasks: Task[] }>("/api/tasks");
      setTasks(data.tasks);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't load your planner.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(true);
    const onChanged = () => void load(false);
    window.addEventListener("cue:tasks-changed", onChanged);
    return () => window.removeEventListener("cue:tasks-changed", onChanged);
  }, [load]);

  const now = useMemo(() => new Date(), []);
  const monday = useMemo(() => addDays(startOfWeekMonday(now), weekOffset * 7), [now, weekOffset]);
  const days = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(monday, i)),
    [monday],
  );

  const weekTasks = useMemo(
    () =>
      tasks.filter((t) => {
        if (!t.dueAt) return false;
        const due = new Date(t.dueAt);
        return due.getTime() >= monday.getTime() && due.getTime() < addDays(monday, 7).getTime();
      }),
    [tasks, monday],
  );

  const inboxTasks = tasks.filter((t) => !t.dueAt && t.status === "todo");
  const todoCount = weekTasks.filter((t) => t.status === "todo").length;
  const doneCount = weekTasks.filter((t) => t.status === "done").length;
  const handedInCount = weekTasks.filter((t) => t.status === "handed_in").length;

  useEffect(() => {
    if (weekOffset !== 0 || loading) return;
    const todayIndex = days.findIndex((d) => isSameDay(d, now));
    const container = weekRef.current;
    if (container && todayIndex >= 0 && window.innerWidth < 900) {
      const child = container.children[todayIndex] as HTMLElement | undefined;
      if (child) container.scrollLeft = Math.max(0, child.offsetLeft - 16);
    }
  }, [weekOffset, loading, days, now]);

  async function patchTask(id: string, body: Record<string, unknown>, successMessage?: string) {
    setBusyId(id);
    try {
      const { task } = await api<{ task: Task }>(`/api/tasks/${id}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      });
      setTasks((prev) => prev.map((t) => (t.id === id ? task : t)));
      if (successMessage) toast(successMessage, "success");
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Couldn't update that task.", "error");
    } finally {
      setBusyId(null);
    }
  }

  function addForDay(day: Date) {
    const due = atTime(day, 0, 17, 0);
    requestCapture({ dueAt: due.toISOString() });
  }

  function scheduleInbox(task: Task) {
    void patchTask(
      task.id,
      { dueAt: nextSlot(new Date(), 17, 0, 30).toISOString() },
      "Scheduled for today at 5:00 PM.",
    );
  }

  const weekLabel = `${formatMonthDay(days[0])} – ${formatMonthDay(days[6])}`;

  return (
    <div className="page page--planner">
      <section className="page-head">
        <div>
          <p className="eyebrow">Planner</p>
          <h2 className="page-title">Your week, shaped around what&apos;s actually due.</h2>
          <p className="page-sub">
            Three things matter today. Everything else can wait its turn — move it without the guilt.
          </p>
        </div>
        <button
          type="button"
          className="btn btn--coral"
          onClick={() => requestCapture({ dueAt: nextSlot(new Date(), 17, 0, 60).toISOString() })}
        >
          <Plus size={17} aria-hidden="true" /> Add a task
        </button>
      </section>

      <section className="planner-bar" aria-label="Planner controls">
        <div className="week-nav">
          <button type="button" className="icon-btn icon-btn--border" onClick={() => setWeekOffset((w) => w - 1)} aria-label="Previous week">
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <div className="week-label">
            <span className="week-label-title">{weekLabel}</span>
            <button type="button" className="text-btn" onClick={() => setWeekOffset(0)} disabled={weekOffset === 0}>
              {weekOffset === 0 ? "This week" : "Back to this week"}
            </button>
          </div>
          <button type="button" className="icon-btn icon-btn--border" onClick={() => setWeekOffset((w) => w + 1)} aria-label="Next week">
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="planner-counts">
          <span className="count-pill">
            <span className="subject-dot tone-coral" aria-hidden="true" /> {todoCount} to do
          </span>
          <span className="count-pill">
            <span className="subject-dot tone-amber" aria-hidden="true" /> {doneCount} done
          </span>
          <span className="count-pill">
            <span className="subject-dot tone-leaf" aria-hidden="true" /> {handedInCount} handed in
          </span>
        </div>
      </section>

      {inboxTasks.length > 0 && (
        <section className="inbox-strip card" aria-labelledby="inbox-strip-heading">
          <div className="inbox-strip-head">
            <span className="inbox-icon">
              <Inbox size={17} aria-hidden="true" />
            </span>
            <div>
              <h3 id="inbox-strip-heading">Waiting for a date</h3>
              <p>{inboxTasks.length} task{inboxTasks.length === 1 ? "" : "s"} need a spot in your week.</p>
            </div>
          </div>
          <ul className="inbox-strip-list">
            {inboxTasks.map((task) => (
              <li key={task.id}>
                <span className={cx("subject-dot", `tone-${subjectTone(task.subject)}`)} aria-hidden="true" />
                <span className="inbox-strip-title">{task.title}</span>
                <button
                  type="button"
                  className="btn btn--tiny btn--ghost"
                  onClick={() => scheduleInbox(task)}
                  disabled={busyId === task.id}
                >
                  Schedule today
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {loading ? (
        <div className="week-grid week-grid--loading" aria-busy="true" aria-label="Loading planner">
          {Array.from({ length: 7 }, (_, i) => (
            <div key={i} className="day-col skeleton skeleton--day" />
          ))}
        </div>
      ) : error ? (
        <div className="state-card">
          <div className="state-icon state-icon--warn">
            <RefreshCw size={22} aria-hidden="true" />
          </div>
          <h2>Couldn&apos;t load your planner.</h2>
          <p>{error}</p>
          <button type="button" className="btn btn--ink" onClick={() => void load(true)}>
            Try again
          </button>
        </div>
      ) : (
        <div className="week-scroller" ref={weekRef} tabIndex={0} aria-label={`Week of ${weekLabel}`}>
          {days.map((day, index) => {
            const today = isSameDay(day, now);
            const dayTasks = weekTasks
              .filter((t) => t.dueAt && isSameDay(new Date(t.dueAt), day))
              .sort((a, b) => (a.dueAt ?? "").localeCompare(b.dueAt ?? ""));
            return (
              <section key={day.toISOString()} className={cx("day-col", today && "is-today")} aria-label={`${formatWeekday(day)} ${formatMonthDay(day)}`}>
                <header className="day-head">
                  <div>
                    <span className="day-name">{DAY_LABELS[index]}</span>
                    <span className="day-date">{day.getDate()}</span>
                  </div>
                  {today ? (
                    <span className="today-tag">Today</span>
                  ) : (
                    <button type="button" className="day-add" onClick={() => addForDay(day)} aria-label={`Add task for ${formatWeekday(day)} ${formatMonthDay(day)}`}>
                      <Plus size={15} aria-hidden="true" />
                    </button>
                  )}
                </header>

                <div className="day-body">
                  {dayTasks.length === 0 ? (
                    <button type="button" className="day-empty" onClick={() => addForDay(day)}>
                      <Plus size={14} aria-hidden="true" /> Nothing due
                    </button>
                  ) : (
                    dayTasks.map((task) => {
                      const done = task.status !== "todo";
                      const handed = task.status === "handed_in";
                      return (
                        <article key={task.id} className={cx("plan-task", done && "is-done", handed && "is-handed")}>
                          <div className="plan-task-top">
                            <button
                              type="button"
                              className={cx("task-check task-check--sm", done && "is-checked")}
                              onClick={() =>
                                void patchTask(
                                  task.id,
                                  { status: done ? "todo" : "done" },
                                  done ? undefined : task.needsHandIn
                                    ? "Marked done. Hand it in when you submit it."
                                    : "Marked done.",
                                )
                              }
                              disabled={busyId === task.id || handed}
                              aria-label={done ? `${task.title}: mark as not done` : `Mark ${task.title} done`}
                              aria-pressed={done}
                            >
                              {done && <Check size={12} strokeWidth={3} aria-hidden="true" />}
                            </button>
                            <span className="plan-task-time">
                              {task.dueAt ? formatClock(new Date(task.dueAt)) : "—"}
                            </span>
                          </div>
                          <div className="plan-task-title">{task.title}</div>
                          <div className="plan-task-meta">
                            <span className={cx("subject-dot", `tone-${subjectTone(task.subject)}`)} aria-hidden="true" />
                            {task.subject} · {task.minutes} min
                          </div>
                          {task.status === "done" && task.needsHandIn && (
                            <button
                              type="button"
                              className="handin-btn handin-btn--wide"
                              onClick={() => void patchTask(task.id, { status: "handed_in" }, "Handed in. That's the last mile.")}
                              disabled={busyId === task.id}
                            >
                              Mark handed in
                            </button>
                          )}
                          {handed && (
                            <span className="status-chip status-chip--green">
                              <CheckCheck size={12} aria-hidden="true" /> Handed in
                            </span>
                          )}
                        </article>
                      );
                    })
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}

      <p className="planner-foot">
        <CalendarDays size={15} aria-hidden="true" />
        Tasks added from Gmail land here automatically. Pick a day, add one thing, and let the rest wait its turn.
      </p>
    </div>
  );
}
