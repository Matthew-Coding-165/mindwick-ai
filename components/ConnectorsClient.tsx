"use client";

import { useCallback, useEffect, useId, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BookOpen,
  Check,
  Link2,
  Loader2,
  Plus,
  RefreshCw,
  ShieldCheck,
  Unplug,
} from "lucide-react";
import BrandLogo, { docBrand } from "./BrandLogo";
import GoogleSetupModal from "./GoogleSetupModal";
import AppsConnectPanel from "./AppsConnectPanel";
import Tabs, { tabId, tabPanelId } from "./Tabs";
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

type SourceKey = "gmail" | "calendar" | "docs" | "classroom";

function eventWhen(startIso: string, endIso: string): string {
  const start = new Date(startIso);
  const end = new Date(endIso);
  return `${formatWeekday(start)} ${formatMonthDay(start)} · ${formatClock(start)}–${formatClock(end)}`;
}

export default function ConnectorsClient() {
  const { user, config, refreshUser, toast } = useApp();
  const tabsId = useId();
  const [source, setSource] = useState<SourceKey>("gmail");
  const [connectors, setConnectors] = useState<ConnectorData | null>(null);
  const [taskTitles, setTaskTitles] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [syncing, setSyncing] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [addingId, setAddingId] = useState<string | null>(null);
  const [addedIds, setAddedIds] = useState<Set<string>>(new Set());
  const [googleSetupOpen, setGoogleSetupOpen] = useState(false);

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
      setGoogleSetupOpen(true);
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
      toast("Google disconnected. Connect your tools again whenever you're ready.", "default");
      // Connection-first: without Google the workspace shows only the connect gate.
      window.location.href = "/app";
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
      window.dispatchEvent(new CustomEvent("mindwick:tasks-changed"));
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
        <div className="skeleton skeleton--wide" />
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
  const errorMessages = Object.values(errors);
  const gmailItems = connectors.gmail.items.slice(0, 4);
  const calendarItems = connectors.calendar.items.slice(0, 5);
  const docs = connectors.docs.items.slice(0, 5);
  const courses = connectors.classroom.courses.slice(0, 4);
  const classroomAssignments = courses.reduce((n, c) => n + c.assignments.length, 0);

  const tabs = [
    {
      id: "gmail",
      label: "Gmail",
      icon: <BrandLogo name="gmail" size={20} />,
      count: connectors.gmail.items.length,
    },
    {
      id: "calendar",
      label: "Calendar",
      icon: <BrandLogo name="calendar" size={20} />,
      count: connectors.calendar.items.length,
    },
    {
      id: "docs",
      label: "Docs",
      icon: <BrandLogo name="drive" size={20} />,
      count: connectors.docs.items.length,
    },
    {
      id: "classroom",
      label: "Classroom",
      icon: <BrandLogo name="classroom" size={20} />,
      count: courses.length,
    },
  ];

  return (
    <div className="page page--connectors">
      <section className="page-head connectors-head">
        <div>
          <p className="eyebrow">Connectors</p>
          <h2 className="page-title">School, connected.</h2>
          <p className="page-sub">
            Google Workspace, Microsoft 365, Schoology, Canvas, Moodle and more — read-only. Tap an app below to see its
            APIs and connect keys.
          </p>
        </div>
        <div className="connector-actions">
          {isLive ? (
            <>
              <button type="button" className="btn btn--ink" onClick={() => void syncNow()} disabled={syncing}>
                {syncing ? <Loader2 size={17} className="spin" aria-hidden="true" /> : <RefreshCw size={17} aria-hidden="true" />}
                {syncing ? "Syncing…" : "Sync now"}
              </button>
              <button type="button" className="btn btn--ghost" onClick={() => void disconnectGoogle()} disabled={connecting}>
                <Unplug size={17} aria-hidden="true" /> Disconnect
              </button>
            </>
          ) : (
            <>
              <button type="button" className="btn btn--coral" onClick={connectGoogle} disabled={connecting}>
                {connecting ? <Loader2 size={17} className="spin" aria-hidden="true" /> : <Link2 size={17} aria-hidden="true" />}
                Connect Google Workspace
              </button>
              <button type="button" className="btn btn--ghost" onClick={() => void syncNow()} disabled={syncing}>
                {syncing ? <Loader2 size={17} className="spin" aria-hidden="true" /> : <RefreshCw size={17} aria-hidden="true" />}
                {syncing ? "Refreshing…" : "Refresh demo"}
              </button>
            </>
          )}
        </div>
      </section>

      <div className="connector-meta">
        <span className={cx("tag", isLive ? "tag--green" : "tag--demo")}>
          <span className="status-dot" aria-hidden="true" /> {isLive ? "Google live" : "Demo data"}
        </span>
        <span className="connector-meta-text">
          Synced {formatRelativeTime(connectors.syncedAt)}
          {isLive && user.googleEmail ? ` · ${user.googleEmail}` : ""}
        </span>
        <span className="connector-meta-privacy">
          <ShieldCheck size={14} aria-hidden="true" /> Read-only · never sold · revoke anytime
        </span>
      </div>

      <AppsConnectPanel
        googleConfigured={config.googleConfigured}
        googleConnecting={connecting}
        onConnectGoogle={connectGoogle}
        onDisconnectGoogle={() => void disconnectGoogle()}
      />

      {errorMessages.length > 0 && (
        <div className="partial-banner" role="alert">
          <strong>Some sources came back partial.</strong> {errorMessages.join(" ")}{" "}
          {isLive && (
            <button type="button" className="text-btn text-btn--coral" onClick={connectGoogle}>
              Reconnect Google
            </button>
          )}
        </div>
      )}

      <Tabs
        baseId={tabsId}
        label="Connected sources"
        value={source}
        onChange={(next) => setSource(next as SourceKey)}
        className="connector-tabs"
        items={tabs}
      />

      <div
        className="connector-panel-wrap"
        role="tabpanel"
        id={tabPanelId(tabsId, source)}
        aria-labelledby={tabId(tabsId, source)}
      >
        {source === "gmail" && (
          <section className="card connector-panel" id="conn-gmail" aria-labelledby="conn-gmail-title">
            <ConnectorPanelHead
              id="conn-gmail-title"
              brand="gmail"
              name="Gmail"
              status={errors.gmail ? "partial" : "connected"}
              source={connectors.source}
              summary={`${connectors.gmail.unread} unread · ${connectors.gmail.items.filter((i) => i.actionable).length} need action`}
            />
            <ul className="connector-list connector-list--panel">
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
        )}

        {source === "calendar" && (
          <section className="card connector-panel" id="conn-calendar" aria-labelledby="conn-calendar-title">
            <ConnectorPanelHead
              id="conn-calendar-title"
              brand="calendar"
              name="Google Calendar"
              status={errors.calendar ? "partial" : "connected"}
              source={connectors.source}
              summary={`${connectors.calendar.items.length} upcoming events`}
            />
            <ul className="connector-list connector-list--panel conn-events">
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
              {calendarItems.length === 0 && (
                <li className="connector-empty">No upcoming events in the next three weeks.</li>
              )}
            </ul>
          </section>
        )}

        {source === "docs" && (
          <section className="card connector-panel" id="conn-docs" aria-labelledby="conn-docs-title">
            <ConnectorPanelHead
              id="conn-docs-title"
              brand="drive"
              name="Docs & Drive"
              status={errors.docs ? "partial" : "connected"}
              source={connectors.source}
              summary={`${connectors.docs.items.length} recent documents`}
            />
            <ul className="connector-list connector-list--panel">
              {docs.map((doc) => (
                <li key={doc.id} className="conn-doc">
                  <BrandLogo name={docBrand(doc.kind)} size={30} />
                  <div className="conn-doc-main">
                    <Link href={`/app/library?tab=docs&doc=${encodeURIComponent(doc.id)}`} className="doc-title">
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
                    aria-label={`Study ${doc.title} with MindWick`}
                  >
                    <BookOpen size={13} aria-hidden="true" /> Study
                  </Link>
                </li>
              ))}
              {docs.length === 0 && <li className="connector-empty">No recent Docs, Sheets, Slides or PDFs found.</li>}
            </ul>
            <Link href="/app/library?tab=docs" className="connector-foot-link">
              Open study library <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          </section>
        )}

        {source === "classroom" && (
          <section className="card connector-panel" id="conn-classroom" aria-labelledby="conn-classroom-title">
            <ConnectorPanelHead
              id="conn-classroom-title"
              brand="classroom"
              name="Google Classroom"
              status={errors.classroom ? "partial" : "connected"}
              source={connectors.source}
              summary={`${courses.length} active classes · ${classroomAssignments} assignments`}
            />
            <ul className="connector-list connector-list--panel conn-courses">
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
                          <span
                            className={cx(
                              "conn-assignment-due",
                              a.dueAt && new Date(a.dueAt) < new Date() && "text-warn",
                            )}
                          >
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
        )}
      </div>

      <p className="connector-foot-note">
        {isLive
          ? "Connected read-only. Disconnect anytime — MindWick stops syncing immediately."
          : "You're exploring sample data. Connect Google Workspace to load your real school account — the guide takes about 5 minutes."}
      </p>

      {googleSetupOpen && <GoogleSetupModal open onClose={() => setGoogleSetupOpen(false)} />}
    </div>
  );
}

function ConnectorPanelHead({
  id,
  brand,
  name,
  status,
  source,
  summary,
}: {
  id: string;
  brand: "gmail" | "calendar" | "drive" | "classroom";
  name: string;
  status: "connected" | "partial";
  source: "demo" | "live";
  summary: string;
}) {
  return (
    <div className="connector-head">
      <BrandLogo name={brand} size={40} />
      <div className="connector-head-text">
        <h3 id={id}>{name}</h3>
        <p>{summary}</p>
      </div>
      <span className={cx("conn-status", status === "partial" ? "conn-status--partial" : "is-connected")}>
        <span className="status-dot" aria-hidden="true" />
        {status === "partial" ? "Partial" : source === "live" ? "Connected" : "Demo"}
      </span>
    </div>
  );
}
