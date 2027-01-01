"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  Check,
  CheckCircle2,
  FileText,
  GraduationCap,
  Link2,
  Loader2,
  Mail,
  Plus,
  Plug,
  RefreshCw,
  ShieldCheck,
  Unplug,
} from "lucide-react";
import { useApp } from "./AppProvider";
import { ApiError, api } from "@/lib/client";
import {
  cx,
  formatClock,
  formatDue,
  formatMonthDay,
  formatRelativeTime,
  formatWeekday,
  nextSlot,
  subjectTone,
} from "@/lib/format";
import type { ConnectorData, Task } from "@/lib/types";

interface DashboardData {
  connectors: ConnectorData;
  tasks: Task[];
}

const ROADMAP = [
  { name: "Outlook & Microsoft 365", note: "Mail, calendar and OneDrive for schools on Microsoft." },
  { name: "Notion", note: "Pull class pages and study databases into your plan." },
  { name: "Canvas LMS", note: "Assignments and due dates beyond Google Classroom." },
];

function eventWhen(startIso: string, endIso: string): string {
  const start = new Date(startIso);
  const end = new Date(endIso);
  return `${formatWeekday(start)} ${formatMonthDay(start)} · ${formatClock(start)}–${formatClock(end)}`;
}

export default function ConnectorsClient() {
  const { user, config, refreshUser, toast } = useApp();
  const [connectors, setConnectors] = useState<ConnectorData | null>(null);
  const [taskTitles, setTaskTitles] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [syncing, setSyncing] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [addingId, setAddingId] = useState<string | null>(null);
  const [addedIds, setAddedIds] = useState<Set<string>>(new Set());

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api<DashboardData>("/api/dashboard");
      setConnectors(data.connectors);
      setTaskTitles(new Set(data.tasks.map((t) => t.title.trim().toLowerCase())));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't load your connectors.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function syncNow() {
    setSyncing(true);
    try {
      const res = await api<{ connectors: ConnectorData }>("/api/connectors/sync", { method: "POST" });
      setConnectors(res.connectors);
      toast(res.connectors.source === "live" ? "Synced with Google." : "Demo data refreshed.", "success");
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Sync failed. Try again.", "error");
    } finally {
      setSyncing(false);
    }
  }

  function connectGoogle() {
    if (!config.googleConfigured) {
      toast(
        "Google OAuth isn't configured in this build. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to .env.local, then restart.",
        "default",
      );
      return;
    }
    setConnecting(true);
    window.location.href = "/api/auth/google?next=/app/connectors";
  }

  async function disconnectGoogle() {
    setConnecting(true);
    try {
      const res = await api<{ connectors: ConnectorData | null }>("/api/connectors/disconnect", { method: "POST" });
      if (res.connectors) setConnectors(res.connectors);
      await refreshUser();
      toast("Google disconnected. Back to demo data.", "default");
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Couldn't disconnect Google.", "error");
    } finally {
      setConnecting(false);
    }
  }

  async function addEmailTask(itemId: string) {
    const item = connectors?.gmail.items.find((i) => i.id === itemId);
    if (!item?.suggestedTask) return;
    const key = item.suggestedTask.title.trim().toLowerCase();
    if (taskTitles.has(key) || addedIds.has(itemId)) {
      setAddedIds((prev) => new Set(prev).add(itemId));
      toast("That's already in your plan.", "default");
      return;
    }
    setAddingId(itemId);
    try {
      const dueAt = nextSlot(new Date(), 19, 0, 60).toISOString();
      await api<{ task: Task }>("/api/tasks", {
        method: "POST",
        body: JSON.stringify({
          ...item.suggestedTask,
          source: "gmail",
          sourceLabel: `${item.from} · Gmail`,
          dueAt,
          notes: item.snippet.slice(0, 300),
        }),
      });
      setAddedIds((prev) => new Set(prev).add(itemId));
      setTaskTitles((prev) => new Set(prev).add(key));
      toast("Added to your plan.", "success");
      window.dispatchEvent(new CustomEvent("cue:tasks-changed"));
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Couldn't add that task.", "error");
    } finally {
      setAddingId(null);
    }
  }

  if (loading && !connectors) {
    return (
      <div className="page page--connectors" aria-busy="true">
        <div className="skeleton skeleton--hero" />
        <div className="connectors-grid">
          <div className="skeleton skeleton--side" />
          <div className="skeleton skeleton--side" />
          <div className="skeleton skeleton--side" />
          <div className="skeleton skeleton--side" />
        </div>
      </div>
    );
  }

  if (error && !connectors) {
    return (
      <div className="page page--connectors">
        <div className="state-card">
          <div className="state-icon state-icon--warn">
            <RefreshCw size={22} aria-hidden="true" />
          </div>
          <h2>Couldn&apos;t load your connectors.</h2>
          <p>{error}</p>
          <button type="button" className="btn btn--ink" onClick={() => void load()}>
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (!connectors) return null;
  const isLive = connectors.source === "live";
  const errors = connectors.errors ?? {};
  const errorEntries = Object.entries(errors);
  const gmailItems = connectors.gmail.items.slice(0, 4);
  const calendarItems = connectors.calendar.items.slice(0, 4);
  const docs = connectors.docs.items.slice(0, 4);
  const courses = connectors.classroom.courses.slice(0, 4);

  return (
    <div className="page page--connectors">
      <section className="connector-hero">
        <div className="connector-hero-copy">
          <p className="eyebrow eyebrow--lime">Connectors</p>
          <h2>Your school, connected.</h2>
          <p>
            Cue pulls what&apos;s due from Gmail, Calendar, Docs and Classroom, then turns it into one calm plan.
            Read-only, always.
          </p>
          <div className="connector-hero-actions">
            {isLive ? (
              <>
                <button type="button" className="btn btn--lime" onClick={() => void syncNow()} disabled={syncing}>
                  {syncing ? <Loader2 size={17} className="spin" aria-hidden="true" /> : <RefreshCw size={17} aria-hidden="true" />}
                  {syncing ? "Syncing…" : "Sync now"}
                </button>
                <button type="button" className="btn btn--on-dark" onClick={() => void disconnectGoogle()} disabled={connecting}>
                  <Unplug size={17} aria-hidden="true" /> Disconnect
                </button>
              </>
            ) : (
              <>
                <button type="button" className="btn btn--lime" onClick={connectGoogle} disabled={connecting}>
                  {connecting ? <Loader2 size={17} className="spin" aria-hidden="true" /> : <Link2 size={17} aria-hidden="true" />}
                  Connect Google Workspace
                </button>
                <button type="button" className="btn btn--on-dark" onClick={() => void syncNow()} disabled={syncing}>
                  {syncing ? <Loader2 size={17} className="spin" aria-hidden="true" /> : <RefreshCw size={17} aria-hidden="true" />}
                  {syncing ? "Refreshing…" : "Refresh demo"}
                </button>
              </>
            )}
          </div>
          <div className="connector-hero-meta">
            <span className={cx("tag", isLive ? "tag--green" : "tag--demo")}>
              <span className="status-dot" aria-hidden="true" /> {isLive ? "Live Google account" : "Demo data"}
            </span>
            <span>Last synced {formatRelativeTime(connectors.syncedAt)}</span>
            {isLive && user.googleEmail ? <span>as {user.googleEmail}</span> : null}
          </div>
        </div>

        <div className="connector-orbit" aria-hidden="true">
          <div className="orbit-row">
            <span className="orbit-icon orbit-icon--coral">
              <Mail size={19} />
            </span>
            <span className="orbit-icon orbit-icon--sky">
              <CalendarDays size={19} />
            </span>
            <span className="orbit-icon orbit-icon--leaf">
              <FileText size={19} />
            </span>
            <span className="orbit-icon orbit-icon--amber">
              <GraduationCap size={19} />
            </span>
          </div>
          <div className="orbit-thread">
            <span />
            <span />
            <span />
            <ArrowRight size={16} />
          </div>
          <div className="orbit-cue">
            <span className="orbit-cue-dot" />
            <div>
              <strong>One calm plan</strong>
              <span>sorted into Now · Next · Later</span>
            </div>
          </div>
        </div>
      </section>

      {!isLive && (
        <div className="connector-demo-note">
          <ShieldCheck size={17} aria-hidden="true" />
          <p>
            You&apos;re viewing demo data so every card works without connecting an account.{" "}
            {config.googleConfigured
              ? "Connect Google to replace it with your real Gmail, Calendar, Drive and Classroom (read-only)."
              : "Add Google OAuth keys to .env.local to connect a real Google account."}
          </p>
        </div>
      )}

      {errorEntries.length > 0 && (
        <div className="partial-banner" role="alert">
          <strong>Some sources came back partial.</strong>{" "}
          {errorEntries.map(([, msg]) => msg).join(" ")}{" "}
          {isLive && (
            <button type="button" className="text-btn text-btn--coral" onClick={connectGoogle}>
              Reconnect Google
            </button>
          )}
        </div>
      )}

      <div className="connectors-grid">
        {/* Gmail */}
        <section className="card connector-card" aria-labelledby="conn-gmail">
          <ConnectorHead
            id="conn-gmail"
            icon={<Mail size={19} aria-hidden="true" />}
            tone="coral"
            name="Gmail"
            status={errors.gmail ? "partial" : "connected"}
            source={connectors.source}
            summary={`${connectors.gmail.unread} unread · ${connectors.gmail.items.filter((i) => i.actionable).length} need action`}
          />
          <ul className="connector-list">
            {gmailItems.map((item) => {
              const added =
                addedIds.has(item.id) ||
                Boolean(item.suggestedTask && taskTitles.has(item.suggestedTask.title.trim().toLowerCase()));
              return (
                <li key={item.id} className="conn-mail">
                  <div className="conn-mail-top">
                    <strong>{item.from}</strong>
                    <span>{formatRelativeTime(item.receivedAt)}</span>
                  </div>
                  <div className="conn-mail-subject">{item.subject}</div>
                  <p>{item.snippet}</p>
                  {item.suggestedTask ? (
                    <button
                      type="button"
                      className={cx("btn btn--tiny", added ? "btn--done" : "btn--coral-soft")}
                      onClick={() => void addEmailTask(item.id)}
                      disabled={added || addingId === item.id}
                    >
                      {added ? (
                        <>
                          <Check size={13} aria-hidden="true" /> Added to plan
                        </>
                      ) : addingId === item.id ? (
                        "Adding…"
                      ) : (
                        <>
                          <Plus size={13} aria-hidden="true" /> Add task: {item.suggestedTask.title}
                        </>
                      )}
                    </button>
                  ) : null}
                </li>
              );
            })}
            {gmailItems.length === 0 && <li className="connector-empty">No recent emails found.</li>}
          </ul>
        </section>

        {/* Calendar */}
        <section className="card connector-card" aria-labelledby="conn-calendar">
          <ConnectorHead
            id="conn-calendar"
            icon={<CalendarDays size={19} aria-hidden="true" />}
            tone="sky"
            name="Google Calendar"
            status={errors.calendar ? "partial" : "connected"}
            source={connectors.source}
            summary={`${connectors.calendar.items.length} upcoming events`}
          />
          <ul className="connector-list conn-events">
            {calendarItems.map((item) => {
              const start = new Date(item.start);
              return (
                <li key={item.id} className="conn-event">
                  <span className={`date-block date-block--${item.kind}`} aria-hidden="true">
                    <span className="date-block-month">{formatWeekday(start).slice(0, 3).toUpperCase()}</span>
                    <span className="date-block-day">{start.getDate()}</span>
                  </span>
                  <div>
                    <strong>{item.title}</strong>
                    <span>{eventWhen(item.start, item.end)}</span>
                    {item.location ? <em>{item.location}</em> : null}
                  </div>
                  {item.kind === "exam" && <span className="tag tag--warn">Quiz</span>}
                </li>
              );
            })}
            {calendarItems.length === 0 && <li className="connector-empty">No upcoming events in the next three weeks.</li>}
          </ul>
        </section>

        {/* Docs */}
        <section className="card connector-card" aria-labelledby="conn-docs">
          <ConnectorHead
            id="conn-docs"
            icon={<FileText size={19} aria-hidden="true" />}
            tone="leaf"
            name="Docs & Drive"
            status={errors.docs ? "partial" : "connected"}
            source={connectors.source}
            summary={`${connectors.docs.items.length} recent documents`}
          />
          <ul className="connector-list">
            {docs.map((doc) => (
              <li key={doc.id} className="conn-doc">
                <span className={`doc-kind doc-kind--${doc.kind.toLowerCase()}`}>
                  {doc.kind === "Doc" ? <FileText size={15} aria-hidden="true" /> : doc.kind.slice(0, 1)}
                </span>
                <div className="conn-doc-main">
                  <Link href={`/app/library?doc=${encodeURIComponent(doc.id)}`} className="doc-title">
                    {doc.title}
                  </Link>
                  <span>
                    {doc.kind}
                    {doc.owner ? ` · ${doc.owner}` : ""} · edited {formatRelativeTime(doc.editedAt)}
                  </span>
                </div>
                <Link
                  href={`/app/ask?mode=explain&q=${encodeURIComponent(
                    `Help me study "${doc.title}".${doc.excerpt ? ` Notes: ${doc.excerpt.slice(0, 700)}` : ` Summary: ${doc.summary}`}`,
                  )}`}
                  className="btn btn--tiny btn--ghost"
                  aria-label={`Study ${doc.title} with Cue`}
                >
                  <BookOpen size={13} aria-hidden="true" /> Study
                </Link>
              </li>
            ))}
            {docs.length === 0 && <li className="connector-empty">No recent Docs, Sheets, Slides or PDFs found.</li>}
          </ul>
          <Link href="/app/library" className="connector-foot-link">
            Open study library <ArrowUpRight size={14} aria-hidden="true" />
          </Link>
        </section>

        {/* Classroom */}
        <section className="card connector-card" aria-labelledby="conn-classroom">
          <ConnectorHead
            id="conn-classroom"
            icon={<GraduationCap size={19} aria-hidden="true" />}
            tone="amber"
            name="Google Classroom"
            status={errors.classroom ? "partial" : "connected"}
            source={connectors.source}
            summary={`${courses.length} active classes · ${courses.reduce((n, c) => n + c.assignments.length, 0)} assignments`}
          />
          <ul className="connector-list conn-courses">
            {courses.map((course) => (
              <li key={course.id} className="conn-course">
                <div className="conn-course-head">
                  <strong>{course.name}</strong>
                  {course.teacher ? <span>{course.teacher}</span> : null}
                </div>
                {course.assignments.length > 0 ? (
                  <ul>
                    {course.assignments.slice(0, 2).map((a) => (
                      <li key={a.id}>
                        <span className={cx("subject-dot", `tone-${subjectTone(course.name)}`)} aria-hidden="true" />
                        <span className="conn-assignment-title">{a.title}</span>
                        <span className={cx("conn-assignment-due", a.dueAt && new Date(a.dueAt) < new Date() && "text-warn")}>
                          {a.dueAt ? formatDue(a.dueAt) : "No due date"}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="conn-course-empty">No assignments posted yet.</p>
                )}
              </li>
            ))}
            {courses.length === 0 && <li className="connector-empty">No active classes found.</li>}
          </ul>
        </section>
      </div>

      <section className="roadmap-section" aria-labelledby="roadmap-heading">
        <div className="section-head-inline">
          <div>
            <p className="eyebrow">On the roadmap</p>
            <h3 id="roadmap-heading">More of your school, soon.</h3>
          </div>
          <span className="tag tag--quiet">Planned</span>
        </div>
        <div className="roadmap-grid">
          {ROADMAP.map((item) => (
            <div key={item.name} className="roadmap-card">
              <span className="roadmap-plus" aria-hidden="true">
                <Plus size={16} />
              </span>
              <div>
                <strong>{item.name}</strong>
                <p>{item.note}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="card privacy-card" aria-labelledby="privacy-heading">
        <div className="privacy-head">
          <span className="privacy-icon" aria-hidden="true">
            <ShieldCheck size={21} />
          </span>
          <div>
            <p className="eyebrow">Privacy by default</p>
            <h3 id="privacy-heading">Read-only. Reversible. Never sold.</h3>
          </div>
        </div>
        <ul className="privacy-list">
          <li>
            <CheckCircle2 size={16} aria-hidden="true" />
            <span>
              <strong>Read-only scopes.</strong> Cue can read Gmail, Calendar, Drive/Docs and Classroom coursework. It cannot
              send email, edit documents, delete files or change your calendar.
            </span>
          </li>
          <li>
            <CheckCircle2 size={16} aria-hidden="true" />
            <span>
              <strong>You stay in control.</strong> Disconnect Google at any time; Cue stops syncing and returns to demo data.
              Revoke access anytime in your Google Account.
            </span>
          </li>
          <li>
            <CheckCircle2 size={16} aria-hidden="true" />
            <span>
              <strong>Built for school.</strong> Student content is never sold or used to train external AI models. Our local MVP
              stores connector data on this server only.
            </span>
          </li>
        </ul>
      </section>
    </div>
  );
}

function ConnectorHead({
  id,
  icon,
  tone,
  name,
  status,
  source,
  summary,
}: {
  id: string;
  icon: React.ReactNode;
  tone: "coral" | "sky" | "leaf" | "amber";
  name: string;
  status: "connected" | "partial";
  source: "demo" | "live";
  summary: string;
}) {
  return (
    <div className="connector-head">
      <span className={`connector-icon connector-icon--${tone}`} aria-hidden="true">
        {icon}
      </span>
      <div className="connector-head-text">
        <h3 id={id}>{name}</h3>
        <p>{summary}</p>
      </div>
      <span className={cx("conn-status", status === "partial" ? "conn-status--partial" : "is-connected")}>
        <span className="status-dot" aria-hidden="true" />
        {status === "partial" ? "Partial" : source === "live" ? "Connected" : "Connected · demo"}
      </span>
    </div>
  );
}
