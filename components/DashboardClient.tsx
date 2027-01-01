"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  Check,
  ChevronDown,
  FileText,
  GraduationCap,
  Mail,
  Plus,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import TaskRow from "./TaskRow";
import { useApp } from "./AppProvider";
import { api, requestCapture } from "@/lib/client";
import {
  addMinutes,
  cx,
  formatClock,
  formatDue,
  formatFullDate,
  formatMonthDay,
  formatRelativeTime,
  formatWeekday,
  greetingFor,
  isSameDay,
  nextSlot,
  startOfWeekMonday,
  subjectTone,
} from "@/lib/format";
import type {
  CalendarItem,
  ConnectorData,
  FocusSession,
  GmailItem,
  StudySession,
  Task,
} from "@/lib/types";

interface DashboardData {
  tasks: Task[];
  connectors: ConnectorData;
  focusSessions: FocusSession[];
  studySessions: StudySession[];
}

function sortTasks(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) => {
    if (!a.dueAt && !b.dueAt) return a.createdAt.localeCompare(b.createdAt);
    if (!a.dueAt) return 1;
    if (!b.dueAt) return -1;
    return a.dueAt.localeCompare(b.dueAt);
  });
}

function eventDateBlock(iso: string): { month: string; day: string } {
  const d = new Date(iso);
  return {
    month: formatWeekday(d).slice(0, 3).toUpperCase(),
    day: String(d.getDate()),
  };
}

function eventTimeLabel(item: CalendarItem): string {
  const start = new Date(item.start);
  const end = new Date(item.end);
  const startLabel = formatClock(start);
  const endLabel = formatClock(end);
  const same = isSameDay(start, end);
  const day =
    isSameDay(start, new Date())
      ? "Today"
      : `${formatWeekday(start)} ${formatMonthDay(start)}`;
  return `${day} · ${startLabel}${same ? `–${endLabel}` : ""}${item.location ? ` · ${item.location}` : ""}`;
}

export default function DashboardClient() {
  const { user, aiUsedToday, isPlus, openUpgrade, toast, config } = useApp();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [addedEmails, setAddedEmails] = useState<Set<string>>(new Set());
  const [addingEmail, setAddingEmail] = useState<string | null>(null);
  const [laterOpen, setLaterOpen] = useState(false);

  const load = useCallback(async (showSkeleton = false) => {
    if (showSkeleton) setLoading(true);
    setError("");
    try {
      const next = await api<DashboardData>("/api/dashboard");
      setData(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't load your workspace.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(true);
    const onTasksChanged = () => void load(false);
    window.addEventListener("cue:tasks-changed", onTasksChanged);
    return () => window.removeEventListener("cue:tasks-changed", onTasksChanged);
  }, [load]);

  const now = useMemo(() => new Date(), [data]);
  const tasks = data?.tasks ?? [];
  const todos = tasks.filter((t) => t.status === "todo");
  const readyToHandIn = tasks.filter((t) => t.status === "done" && t.needsHandIn);
  const recentHandedIn = tasks
    .filter((t) => t.status === "handed_in")
    .sort((a, b) => (b.statusChangedAt ?? b.createdAt).localeCompare(a.statusChangedAt ?? a.createdAt))
    .slice(0, 2);
  const planTasks = [...readyToHandIn, ...todos.slice(0, 4), ...recentHandedIn];
  const currentTask = todos[0] ?? null;
  const events = (data?.connectors.calendar.items ?? []).filter(
    (event) => new Date(event.end).getTime() >= now.getTime(),
  );
  const upcoming = events.slice(0, 3);
  const gmailItems = (data?.connectors.gmail.items ?? []).filter((item) => item.actionable).slice(0, 3);
  const docs = (data?.connectors.docs.items ?? []).slice(0, 3);

  const focusWeek = (data?.focusSessions ?? [])
    .filter((f) => new Date(f.completedAt).getTime() >= startOfWeekMonday(now).getTime())
    .reduce((sum, f) => sum + f.minutes, 0);
  const handedIn = tasks.filter((t) => t.status === "handed_in").length;
  const dueTodayCount = todos.filter((t) => t.dueAt && isSameDay(new Date(t.dueAt), now)).length;

  const currentStepIndex = currentTask
    ? Math.max(
        0,
        currentTask.steps.findIndex((s) => !s.done) === -1
          ? currentTask.steps.length - 1
          : currentTask.steps.findIndex((s) => !s.done),
      )
    : -1;
  const currentStep = currentTask ? currentTask.steps[currentStepIndex] ?? null : null;
  const laterSteps = currentTask ? currentTask.steps.slice(currentStepIndex + 1) : [];

  function updateTask(updated: Task) {
    setData((prev) => (prev ? { ...prev, tasks: sortTasks(prev.tasks.map((t) => (t.id === updated.id ? updated : t))) } : prev));
  }

  async function addEmailTask(item: GmailItem) {
    if (!item.suggestedTask) return;
    const alreadyThere = tasks.some(
      (t) => t.title.trim().toLowerCase() === item.suggestedTask!.title.trim().toLowerCase(),
    );
    if (alreadyThere) {
      setAddedEmails((prev) => new Set(prev).add(item.id));
      toast("That's already in your plan.", "default");
      return;
    }
    setAddingEmail(item.id);
    try {
      const dueAt = nextSlot(new Date(), 19, 0, 60).toISOString();
      const { task } = await api<{ task: Task }>("/api/tasks", {
        method: "POST",
        body: JSON.stringify({
          ...item.suggestedTask,
          source: "gmail",
          sourceLabel: `${item.from} · Gmail`,
          dueAt,
          notes: item.snippet.slice(0, 300),
        }),
      });
      setData((prev) => (prev ? { ...prev, tasks: sortTasks([...prev.tasks, task]) } : prev));
      setAddedEmails((prev) => new Set(prev).add(item.id));
      toast("Added from Gmail. It's in your plan now.", "success");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Couldn't add that email.", "error");
    } finally {
      setAddingEmail(null);
    }
  }

  if (loading && !data) {
    return (
      <div className="page page--today" aria-busy="true" aria-label="Loading your day">
        <div className="skeleton skeleton--hero" />
        <div className="today-grid">
          <div className="skeleton skeleton--now" />
          <div className="skeleton skeleton--side" />
          <div className="skeleton skeleton--wide" />
          <div className="skeleton skeleton--side" />
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="page page--today">
        <div className="state-card">
          <div className="state-icon state-icon--warn">
            <RefreshCw size={22} aria-hidden="true" />
          </div>
          <h2>Your workspace didn&apos;t load.</h2>
          <p>{error} Nothing was lost — try again.</p>
          <button type="button" className="btn btn--ink" onClick={() => void load(true)}>
            <RefreshCw size={16} aria-hidden="true" /> Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="page page--today">
      <section className="today-hero">
        <div className="today-hero-copy">
          <p className="eyebrow">{formatFullDate(now)}</p>
          <h2 className="page-greeting">
            {greetingFor(now)}, {user.name.split(" ")[0]}.
          </h2>
          <p className="page-sub">
            {todos.length > 0
              ? `${todos.length} thing${todos.length === 1 ? "" : "s"} on deck${dueTodayCount > 0 ? `, ${dueTodayCount} due today` : ""}. Start with one — you don't have to do the whole list.`
              : "Nothing on deck right now. Capture the next thing when it lands, or take the win."}
          </p>
        </div>
        <div className="today-stats" aria-label="Your week at a glance">
          <div className="mini-stat">
            <strong className="num">{focusWeek}<span>m</span></strong>
            <span>focused this week</span>
          </div>
          <div className="mini-stat">
            <strong className="num">{handedIn}<span>✓</span></strong>
            <span>handed in</span>
          </div>
          <div className="mini-stat">
            <strong className="num">
              {isPlus ? "∞" : `${Math.max(0, 3 - aiUsedToday)}`}
              {!isPlus && <span>/3</span>}
            </strong>
            <span>{isPlus ? "unlimited AI helps" : "AI helps left today"}</span>
          </div>
        </div>
      </section>

      {data?.connectors.errors && Object.keys(data.connectors.errors).length > 0 && (
        <div className="partial-banner" role="status">
          <strong>Some connectors need attention.</strong>{" "}
          {Object.values(data.connectors.errors).join(" ")}{" "}
          <Link href="/app/connectors">Open connectors</Link>
        </div>
      )}

      <div className="today-grid">
        {/* NOW CARD */}
        <section className="now-card" aria-labelledby="now-heading">
          <div className="now-glow" aria-hidden="true" />
          {currentTask ? (
            <>
              <div className="now-top">
                <span className="lime-tag" id="now-heading">
                  Now
                </span>
                <span className="now-subject">
                  <span className={cx("subject-dot", `tone-${subjectTone(currentTask.subject)}`)} aria-hidden="true" />
                  {currentTask.subject}
                  {currentTask.sourceLabel ? ` · ${currentTask.sourceLabel}` : ""}
                </span>
                <span className="now-time">{currentTask.minutes} min</span>
              </div>

              <h3 className="now-title">{currentTask.title}</h3>
              {currentTask.notes ? <p className="now-note">{currentTask.notes}</p> : null}

              <div className="now-first">
                <span className="now-first-label">
                  <Sparkles size={14} aria-hidden="true" /> First step · just 2 minutes
                </span>
                <p className="now-first-text">{currentStep?.text ?? "Open the assignment and read the directions once."}</p>
              </div>

              {laterSteps.length > 0 && (
                <div className="now-then">
                  <span className="now-then-label">Then {laterSteps.length} tiny step{laterSteps.length === 1 ? "" : "s"}</span>
                  <button
                    type="button"
                    className="now-then-toggle"
                    onClick={() => setLaterOpen((open) => !open)}
                    aria-expanded={laterOpen}
                  >
                    Then {laterSteps.length} tiny step{laterSteps.length === 1 ? "" : "s"}
                    <ChevronDown size={15} className={cx(laterOpen && "is-open")} aria-hidden="true" />
                  </button>
                  <ol className={cx("now-stepper", !laterOpen && "is-collapsed-mobile")} aria-label="Tiny steps after the first">
                    {laterSteps.map((step, offset) => (
                      <li key={step.id} className="now-step">
                        <span className="now-step-mark" aria-hidden="true">
                          {currentStepIndex + offset + 2}
                        </span>
                        <span>{step.text}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              <div className="now-actions">
                <Link href={`/app/focus?task=${encodeURIComponent(currentTask.id)}`} className="btn btn--lime">
                  Start focus <ArrowUpRight size={17} aria-hidden="true" />
                </Link>
                <Link
                  href={`/app/ask?mode=steps&subject=${encodeURIComponent(currentTask.subject)}&q=${encodeURIComponent(
                    `Help me get unstuck on: ${currentTask.title}${currentTask.notes ? ` — ${currentTask.notes}` : ""}`,
                  )}`}
                  className="btn btn--on-dark"
                >
                  I&apos;m stuck
                </Link>
                <span className="now-due">Due {formatDue(currentTask.dueAt, now)}</span>
              </div>
            </>
          ) : (
            <div className="now-empty">
              <span className="lime-tag">All clear</span>
              <h3 className="now-title">Nothing on deck.</h3>
              <p className="now-empty-copy">
                Snap a photo, paste a line, or connect your school tools. Cue turns it into one small first step.
              </p>
              <div className="now-actions">
                <button type="button" className="btn btn--lime" onClick={() => requestCapture()}>
                  <Plus size={17} aria-hidden="true" /> Capture something
                </button>
                <Link href="/app/connectors" className="btn btn--on-dark">
                  Open connectors
                </Link>
              </div>
            </div>
          )}
        </section>

        {/* CONNECTED SOURCES */}
        <aside className="card sources-card" aria-labelledby="sources-heading">
          <div className="card-head">
            <div>
              <p className="eyebrow">Connected</p>
              <h3 id="sources-heading">Your school, in one place</h3>
            </div>
            <Link href="/app/connectors" className="quiet-link">
              Manage <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          </div>

          <div className="source-list">
            <SourceRow
              icon={<Mail size={17} aria-hidden="true" />}
              tone="coral"
              name="Gmail"
              detail={
                data
                  ? `${data.connectors.gmail.unread} unread · ${data.connectors.gmail.items.filter((i) => i.actionable).length} need action`
                  : "—"
              }
            />
            <SourceRow
              icon={<CalendarDays size={17} aria-hidden="true" />}
              tone="sky"
              name="Calendar"
              detail={`${data?.connectors.calendar.items.length ?? 0} events on the radar`}
            />
            <SourceRow
              icon={<FileText size={17} aria-hidden="true" />}
              tone="leaf"
              name="Docs & Drive"
              detail={`${data?.connectors.docs.items.length ?? 0} recent docs ready to study`}
            />
            <SourceRow
              icon={<GraduationCap size={17} aria-hidden="true" />}
              tone="amber"
              name="Classroom"
              detail={(() => {
                const courses = data?.connectors.classroom.courses ?? [];
                const assignments = courses.reduce((sum, c) => sum + c.assignments.length, 0);
                return `${courses.length} classes · ${assignments} assignments`;
              })()}
            />
          </div>

          <div className="sources-foot">
            <span className={cx("tag", data?.connectors.source === "live" ? "tag--green" : "tag--demo")}>
              <span className="status-dot" aria-hidden="true" />
              {data?.connectors.source === "live" ? "Live Google" : "Demo data"}
            </span>
            <span className="sources-synced">
              Synced {data ? formatRelativeTime(data.connectors.syncedAt, now) : "just now"}
            </span>
          </div>
        </aside>

        {/* TODAY'S PLAN */}
        <section className="card plan-card" aria-labelledby="plan-heading">
          <div className="card-head">
            <div>
              <p className="eyebrow">On deck</p>
              <h3 id="plan-heading">Today&apos;s plan</h3>
            </div>
            <Link href="/app/planner" className="quiet-link">
              Full week <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          </div>

          {planTasks.length > 0 ? (
            <div className="task-list">
              {planTasks.map((task) => (
                <TaskRow key={task.id} task={task} onUpdated={updateTask} />
              ))}
            </div>
          ) : (
            <div className="empty-inline">
              <span className="empty-inline-icon">
                <Check size={18} aria-hidden="true" />
              </span>
              <div>
                <strong>Nothing on deck.</strong>
                <p>Capture something small or leave tomorrow&apos;s first step ready.</p>
              </div>
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => requestCapture()}>
                <Plus size={15} aria-hidden="true" /> Add
              </button>
            </div>
          )}

          {todos.length > 4 && (
            <Link href="/app/planner" className="card-foot-link">
              +{todos.length - 4} more in your planner <ArrowRight size={14} aria-hidden="true" />
            </Link>
          )}
        </section>

        {/* UPCOMING */}
        <section className="card upcoming-card" aria-labelledby="upcoming-heading">
          <div className="card-head">
            <div>
              <p className="eyebrow">Coming up</p>
              <h3 id="upcoming-heading">On the calendar</h3>
            </div>
            <Link href="/app/connectors" className="quiet-link">
              Calendar <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          </div>

          {upcoming.length > 0 ? (
            <ul className="event-list">
              {upcoming.map((event) => {
                const block = eventDateBlock(event.start);
                return (
                  <li key={event.id} className="event-row">
                    <span className={`date-block date-block--${event.kind}`} aria-hidden="true">
                      <span className="date-block-month">{block.month}</span>
                      <span className="date-block-day">{block.day}</span>
                    </span>
                    <span className="event-main">
                      <span className="event-title">{event.title}</span>
                      <span className="event-meta">{eventTimeLabel(event)}</span>
                    </span>
                    {event.kind === "exam" && <span className="tag tag--warn">Quiz</span>}
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="empty-inline">
              <span className="empty-inline-icon">
                <CalendarDays size={18} aria-hidden="true" />
              </span>
              <div>
                <strong>No upcoming events.</strong>
                <p>Connect Calendar and deadlines, quizzes and practices show up here.</p>
              </div>
            </div>
          )}
        </section>

        {/* FROM INBOX */}
        <section className="card inbox-card" aria-labelledby="inbox-heading">
          <div className="card-head">
            <div>
              <p className="eyebrow">From your inbox</p>
              <h3 id="inbox-heading">School mail, sorted</h3>
            </div>
            <span className="count-bubble">{gmailItems.length}</span>
          </div>

          {gmailItems.length > 0 ? (
            <ul className="mail-list">
              {gmailItems.map((item) => {
                const added =
                  addedEmails.has(item.id) ||
                  Boolean(
                    item.suggestedTask &&
                      tasks.some((t) => t.title.trim().toLowerCase() === item.suggestedTask!.title.trim().toLowerCase()),
                  );
                return (
                  <li key={item.id} className="mail-row">
                    <span className="mail-avatar" aria-hidden="true">
                      {item.from
                        .replace(/^(Ms\.|Mr\.|Mrs\.|Dr\.)\s*/i, "")
                        .slice(0, 1)
                        .toUpperCase()}
                    </span>
                    <div className="mail-main">
                      <div className="mail-top">
                        <strong>{item.from}</strong>
                        <span>{formatRelativeTime(item.receivedAt, now)}</span>
                      </div>
                      <div className="mail-subject">{item.subject}</div>
                      <p className="mail-snippet">{item.snippet}</p>
                    </div>
                    <div className="mail-action">
                      {item.suggestedTask ? (
                        <button
                          type="button"
                          className={cx("btn btn--tiny", added ? "btn--done" : "btn--coral-soft")}
                          onClick={() => void addEmailTask(item)}
                          disabled={added || addingEmail === item.id}
                          aria-label={added ? "Task added from email" : `Add task from ${item.from}: ${item.subject}`}
                        >
                          {added ? (
                            <>
                              <Check size={13} aria-hidden="true" /> Added
                            </>
                          ) : addingEmail === item.id ? (
                            "Adding…"
                          ) : (
                            <>
                              <Plus size={13} aria-hidden="true" /> Add task
                            </>
                          )}
                        </button>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="empty-inline">
              <span className="empty-inline-icon">
                <Mail size={18} aria-hidden="true" />
              </span>
              <div>
                <strong>No action emails right now.</strong>
                <p>When a teacher sends a deadline, Cue spots it and offers to add it to your plan.</p>
              </div>
            </div>
          )}
        </section>

        {/* DOCS */}
        <section className="card docs-card" aria-labelledby="docs-heading">
          <div className="card-head">
            <div>
              <p className="eyebrow">Ready to study</p>
              <h3 id="docs-heading">Recent docs</h3>
            </div>
            <Link href="/app/library" className="quiet-link">
              Library <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          </div>

          {docs.length > 0 ? (
            <ul className="doc-list">
              {docs.map((doc) => (
                <li key={doc.id} className="doc-row">
                  <span className={`doc-kind doc-kind--${doc.kind.toLowerCase()}`}>
                    {doc.kind === "Sheet" ? "S" : doc.kind === "Slides" ? "P" : doc.kind === "PDF" ? "PDF" : <FileText size={16} aria-hidden="true" />}
                  </span>
                  <div className="doc-main">
                    <Link href={`/app/library?doc=${encodeURIComponent(doc.id)}`} className="doc-title">
                      {doc.title}
                    </Link>
                    <span className="doc-meta">
                      {doc.owner ? `${doc.owner} · ` : ""}
                      edited {formatRelativeTime(doc.editedAt, now)}
                    </span>
                  </div>
                  <Link
                    href={`/app/ask?mode=explain&q=${encodeURIComponent(
                      `Help me study "${doc.title}".${doc.excerpt ? ` Here are my notes: ${doc.excerpt.slice(0, 700)}` : ` Focus on the key ideas and quiz me.`}`,
                    )}`}
                    className="btn btn--tiny btn--ghost"
                    aria-label={`Study ${doc.title} with Ask Cue`}
                  >
                    <BookOpen size={13} aria-hidden="true" /> Study
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="empty-inline">
              <span className="empty-inline-icon">
                <FileText size={18} aria-hidden="true" />
              </span>
              <div>
                <strong>No docs yet.</strong>
                <p>Connect Google Drive or add a class handout and Cue can help you study it.</p>
              </div>
            </div>
          )}
        </section>
      </div>

      {!isPlus && (
        <section className="today-upsell" aria-label="Cue Plus">
          <div>
            <span className="eyebrow eyebrow--lime">Cue Plus · 7 days free</span>
            <p>
              {config.stripeConfigured
                ? "Unlimited AI help, photo questions and every study mode — $4.99/mo or $34.99/yr."
                : "Unlock unlimited AI helps, photo questions and every study mode. Demo upgrade activates instantly."}
            </p>
          </div>
          <button type="button" className="btn btn--lime" onClick={() => openUpgrade()}>
            Try Plus free <ArrowRight size={16} aria-hidden="true" />
          </button>
        </section>
      )}
    </div>
  );
}

function SourceRow({
  icon,
  tone,
  name,
  detail,
}: {
  icon: React.ReactNode;
  tone: "coral" | "sky" | "leaf" | "amber";
  name: string;
  detail: string;
}) {
  return (
    <div className="source-row">
      <span className={`connector-icon connector-icon--${tone}`} aria-hidden="true">
        {icon}
      </span>
      <div className="source-text">
        <strong>{name}</strong>
        <span>{detail}</span>
      </div>
      <span className="source-check" aria-label="Connected">
        <Check size={13} strokeWidth={3} aria-hidden="true" />
      </span>
    </div>
  );
}
