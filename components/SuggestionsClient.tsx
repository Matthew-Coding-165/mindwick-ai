"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Check,
  Clock,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserRound,
} from "lucide-react";
import Modal from "./Modal";
import BrandLogo, { docBrand, type BrandName } from "./BrandLogo";
import { useApp } from "./AppProvider";
import { ApiError, api } from "@/lib/client";
import {
  SUBJECTS,
  cx,
  formatDue,
  formatMonthDay,
  formatRelativeTime,
  subjectTone,
} from "@/lib/format";
import type { ReportedTest, Suggestion, SuggestionEvidence } from "@/lib/types";

interface SuggestionsResponse {
  suggestions: Suggestion[];
  scanned: { emails: number; events: number; docs: number; assignments: number };
  connectorsSource: "demo" | "live";
  syncedAt: string;
  connectorsErrors: Record<string, string> | null;
  school: string;
  grade: string;
}

const GRADES = [
  "Grade 4",
  "Grade 5",
  "Grade 6",
  "Grade 7",
  "Grade 8",
  "Grade 9",
  "Grade 10",
  "Grade 11",
  "Grade 12",
];

function testDateParts(iso: string | null): { main: string; sub: string } {
  if (!iso) return { main: "No date found", sub: "Add it so Cue can space out prep" };
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { main: "No date found", sub: "Add it so Cue can space out prep" };
  return {
    main: new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric" }).format(d),
    sub: new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(d),
  };
}

function toDateInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function prepDueDate(suggestion: Suggestion, index: number): Date {
  const count = suggestion.suggestedTasks.length;
  const now = Date.now();
  if (suggestion.testDate) {
    const test = new Date(suggestion.testDate).getTime();
    const spaced = new Date(test);
    spaced.setDate(spaced.getDate() - (count - index));
    spaced.setHours(17, 0, 0, 0);
    if (spaced.getTime() > now + 45 * 60_000) return spaced;
    const fallback = Math.min(test - 60 * 60_000, now + (index + 1) * 3 * 60 * 60_000);
    return new Date(Math.max(now + 30 * 60_000, fallback));
  }
  const fallback = new Date(now + (index + 1) * 86_400_000);
  fallback.setHours(17, 0, 0, 0);
  return fallback;
}

function EvidenceIcon({ item }: { item: SuggestionEvidence }) {
  if (item.source === "user") {
    return (
      <span className="evidence-user" aria-hidden="true">
        <UserRound size={16} />
      </span>
    );
  }
  const brand: BrandName =
    item.source === "gmail"
      ? "gmail"
      : item.source === "calendar"
        ? "calendar"
        : item.source === "classroom"
          ? "classroom"
          : docBrand(item.docKind ?? "Doc");
  return <BrandLogo name={brand} size={30} />;
}

function confidenceLabel(confidence: Suggestion["confidence"]): string {
  if (confidence === "high") return "High confidence";
  if (confidence === "medium") return "Medium confidence";
  return "Low confidence";
}

function quizHref(suggestion: Suggestion): string {
  const bits = [suggestion.grade, suggestion.school].filter(Boolean).join(" at ");
  const query = `Quiz me on ${suggestion.topic}${bits ? ` — ${bits}` : ""}`;
  return `/app/ask?mode=quiz&subject=${encodeURIComponent(suggestion.subject)}&q=${encodeURIComponent(query)}`;
}

export default function SuggestionsClient() {
  const { user, refreshUser, toast } = useApp();
  const [data, setData] = useState<SuggestionsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reportFor, setReportFor] = useState<{ suggestion: Suggestion | null } | null>(null);
  const [addingTasksFor, setAddingTasksFor] = useState<string | null>(null);
  const [addedPlans, setAddedPlans] = useState<Set<string>>(new Set());
  const [removingId, setRemovingId] = useState<string | null>(null);

  const load = useCallback(async (showSkeleton = false) => {
    if (showSkeleton) setLoading(true);
    setError("");
    try {
      const next = await api<SuggestionsResponse>("/api/suggestions");
      setData(next);
      window.dispatchEvent(new CustomEvent("cue:suggestions-changed", { detail: { count: next.suggestions.length } }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't scan your school tools.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(true);
  }, [load]);

  async function afterReportSaved() {
    setReportFor(null);
    await load(false);
    await refreshUser();
    toast("Test added to Suggestions.", "success");
  }

  async function removeReport(id: string) {
    setRemovingId(id);
    try {
      await api(`/api/reported-tests/${id}`, { method: "DELETE" });
      await load(false);
      toast("Your reported test was removed.", "default");
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Couldn't remove that report.", "error");
    } finally {
      setRemovingId(null);
    }
  }

  async function addPrepTasks(suggestion: Suggestion) {
    setAddingTasksFor(suggestion.id);
    try {
      const existing = await api<{ tasks: Array<{ title: string }> }>("/api/tasks");
      const titles = new Set(existing.tasks.map((t) => t.title.trim().toLowerCase()));
      let added = 0;
      for (let i = 0; i < suggestion.suggestedTasks.length; i += 1) {
        const task = suggestion.suggestedTasks[i];
        if (titles.has(task.title.trim().toLowerCase())) continue;
        const due = prepDueDate(suggestion, i);
        await api("/api/tasks", {
          method: "POST",
          body: JSON.stringify({
            title: task.title,
            subject: suggestion.subject,
            minutes: task.minutes,
            needsHandIn: task.needsHandIn,
            dueAt: due.toISOString(),
            source: "manual",
            sourceLabel: `Cue · ${suggestion.subject} prep`,
            notes: `Prep for: ${suggestion.title}`,
          }),
        });
        added += 1;
      }
      if (added === 0) {
        setAddedPlans((prev) => new Set(prev).add(suggestion.id));
        toast("Those prep tasks are already in your planner.", "default");
      } else {
        setAddedPlans((prev) => new Set(prev).add(suggestion.id));
        toast(`${added} prep task${added === 1 ? "" : "s"} added before the test.`, "success");
        window.dispatchEvent(new CustomEvent("cue:tasks-changed"));
      }
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Couldn't add prep tasks. Try again.", "error");
    } finally {
      setAddingTasksFor(null);
    }
  }

  if (loading && !data) {
    return (
      <div className="page page--suggestions" aria-busy="true">
        <div className="skeleton skeleton--hero" />
        <div className="suggestions-grid">
          <div className="suggestion-card suggestion-card--skeleton" />
          <div className="suggestion-card suggestion-card--skeleton" />
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="page page--suggestions">
        <div className="state-card">
          <div className="state-icon state-icon--warn">
            <RefreshCw size={22} aria-hidden="true" />
          </div>
          <h2>Cue couldn&apos;t scan your school tools.</h2>
          <p>{error}</p>
          <button type="button" className="btn btn--ink" onClick={() => void load(true)}>
            Try again
          </button>
        </div>
      </div>
    );
  }

  const suggestions = data?.suggestions ?? [];
  const scanned = data?.scanned;

  return (
    <div className="page page--suggestions">
      <section className="page-head">
        <div>
          <p className="eyebrow">Suggestions</p>
          <h2 className="page-title">Cue connects the dots.</h2>
          <p className="page-sub">
            Cue scans your Gmail, Calendar, Docs and Classroom for clues that point to the same test, then turns them into
            a study plan. It never edits your work — you decide what to add.
          </p>
        </div>
        <button type="button" className="btn btn--ink" onClick={() => setReportFor({ suggestion: null })}>
          <Plus size={17} aria-hidden="true" /> Cue missed a test
        </button>
      </section>

      {scanned && (
        <div className="scanline" role="status">
          <span className="scanline-dot" aria-hidden="true" />
          <span>
            Scanned <strong>{scanned.emails}</strong> emails · <strong>{scanned.events}</strong> calendar events ·{" "}
            <strong>{scanned.docs}</strong> docs · <strong>{scanned.assignments}</strong> assignments
          </span>
          <span className="scanline-meta">
            {data?.connectorsSource === "live" ? "Live Google" : "Demo data"} · synced{" "}
            {data ? formatRelativeTime(data.syncedAt) : "just now"} ·{" "}
            <Link href="/app/connectors" className="quiet-link">
              Connectors <ArrowUpRight size={13} aria-hidden="true" />
            </Link>
          </span>
        </div>
      )}

      {data?.connectorsErrors && Object.keys(data.connectorsErrors).length > 0 && (
        <div className="partial-banner" role="status">
          <strong>Some sources came back partial.</strong> {Object.values(data.connectorsErrors).join(" ")}{" "}
          <Link href="/app/connectors">Open connectors</Link>
        </div>
      )}

      {suggestions.length === 0 ? (
        <div className="state-card">
          <div className="state-icon">
            <Sparkles size={24} aria-hidden="true" />
          </div>
          <h2>Nothing jumping out yet.</h2>
          <p>
            Cue didn&apos;t find a test cluster across your connected tools. If you have a test coming up that Cue missed,
            tell it your grade, school, subject and topic — it will build a likely test shape and a prep plan.
          </p>
          <div className="state-actions">
            <button type="button" className="btn btn--ink" onClick={() => setReportFor({ suggestion: null })}>
              <Plus size={16} aria-hidden="true" /> Tell Cue about a test
            </button>
            <Link href="/app/connectors" className="btn btn--ghost">
              Check connectors
            </Link>
          </div>
        </div>
      ) : (
        <div className="suggestions-grid">
          {suggestions.map((suggestion) => {
            const dateParts = testDateParts(suggestion.testDate);
            const added = addedPlans.has(suggestion.id);
            const hasReport = Boolean(suggestion.reportedTestId);
            return (
              <article
                key={suggestion.id}
                className={cx("suggestion-card", `suggestion-card--${suggestion.basis}`)}
                aria-labelledby={`suggestion-${suggestion.id}`}
              >
                <div className="suggestion-head">
                  <div className="suggestion-head-main">
                    <div className="suggestion-tags">
                      <span className={`confidence confidence--${suggestion.confidence}`}>
                        {confidenceLabel(suggestion.confidence)}
                      </span>
                      <span className="tag tag--quiet">
                        {suggestion.basis === "connected"
                          ? "Cue inferred this"
                          : suggestion.basis === "reported"
                            ? "Reported by you"
                            : "Your report + connected clues"}
                      </span>
                      <span className={`subject-pill tone-${subjectTone(suggestion.subject)}`}>
                        {suggestion.subject}
                      </span>
                    </div>
                    <h3 id={`suggestion-${suggestion.id}`}>{suggestion.title}</h3>
                    <p className="suggestion-summary">{suggestion.summary}</p>
                  </div>
                  <div className="suggestion-date">
                    <span className="eyebrow">Test date</span>
                    <strong>{dateParts.main}</strong>
                    <span>{dateParts.sub}</span>
                  </div>
                </div>

                {suggestion.school || suggestion.grade ? (
                  <div className="suggestion-context">
                    <span className="suggestion-context-dot" aria-hidden="true" />
                    Tailored to <strong>{suggestion.grade}</strong>
                    {suggestion.school ? (
                      <>
                        {" "}
                        at <strong>{suggestion.school}</strong>
                      </>
                    ) : null}
                    {suggestion.notes ? <span className="suggestion-notes"> · “{suggestion.notes}”</span> : null}
                  </div>
                ) : null}

                <div className="suggestion-body">
                  <div className="evidence-panel">
                    <div className="panel-title">
                      <h4>Why Cue thinks so</h4>
                      <span className="count-bubble">{suggestion.evidence.length}</span>
                    </div>
                    <ul className="evidence-list">
                      {suggestion.evidence.map((evidence, index) => (
                        <li key={`${evidence.source}-${index}`} className="evidence-row">
                          <EvidenceIcon item={evidence} />
                          <div className="evidence-text">
                            <div className="evidence-meta">
                              <span>{evidence.label}</span>
                              {evidence.date ? <em>{formatRelativeTime(evidence.date)}</em> : null}
                            </div>
                            <p>{evidence.detail}</p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="plan-panel">
                    <div className="panel-title">
                      <h4>What the test likely looks like</h4>
                      <span className="tag tag--quiet">
                        {suggestion.school && suggestion.grade ? `${suggestion.grade} · ${suggestion.school}` : "Likely format"}
                      </span>
                    </div>
                    <ul className="test-shape">
                      {suggestion.testShape.map((line, index) => (
                        <li key={line}>
                          <span className="shape-mark" aria-hidden="true">
                            {String(index + 1).padStart(2, "0")}
                          </span>
                          {line}
                        </li>
                      ))}
                    </ul>
                    <p className="shape-note">Cue&apos;s best guess from the topic and grade — confirm the format with your teacher.</p>

                    <h4 className="next-title">Your next 3 moves</h4>
                    <ol className="prep-list">
                      {suggestion.suggestedTasks.map((task, index) => (
                        <li key={task.title}>
                          <span className="prep-check" aria-hidden="true">
                            {index + 1}
                          </span>
                          <div>
                            <strong>{task.title}</strong>
                            <span>
                              {task.minutes} min · {formatDue(prepDueDate(suggestion, index).toISOString())}
                            </span>
                          </div>
                        </li>
                      ))}
                    </ol>

                    <div className="suggestion-actions">
                      <button
                        type="button"
                        className={cx("btn", added ? "btn--done" : "btn--coral")}
                        onClick={() => void addPrepTasks(suggestion)}
                        disabled={addingTasksFor === suggestion.id || added}
                      >
                        {added ? (
                          <>
                            <Check size={16} aria-hidden="true" /> Prep tasks added
                          </>
                        ) : addingTasksFor === suggestion.id ? (
                          "Adding…"
                        ) : (
                          <>
                            <Plus size={16} aria-hidden="true" /> Add {suggestion.suggestedTasks.length} prep tasks
                          </>
                        )}
                      </button>
                      <Link href={quizHref(suggestion)} className="btn btn--ink">
                        Quiz me on {suggestion.topic}
                      </Link>
                    </div>
                  </div>
                </div>

                <div className="suggestion-foot">
                  <span>
                    <ShieldCheck size={14} aria-hidden="true" /> Cue can be wrong. Confirm test details with your teacher.
                  </span>
                  <div className="suggestion-foot-actions">
                    {hasReport && (
                      <button
                        type="button"
                        className="text-btn text-btn--danger"
                        onClick={() => void removeReport(suggestion.reportedTestId as string)}
                        disabled={removingId === suggestion.reportedTestId}
                      >
                        <Trash2 size={13} aria-hidden="true" />{" "}
                        {removingId === suggestion.reportedTestId ? "Removing…" : "Remove my report"}
                      </button>
                    )}
                    <button type="button" className="text-btn" onClick={() => setReportFor({ suggestion })}>
                      {hasReport ? "Update details" : "Edit or confirm this test"}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {reportFor && (
        <TestReportModal
          suggestion={reportFor.suggestion}
          editingReportId={reportFor.suggestion?.reportedTestId ?? null}
          defaultSchool={user.school ?? ""}
          defaultGrade={user.grade}
          onClose={() => setReportFor(null)}
          onSaved={() => void afterReportSaved()}
        />
      )}
    </div>
  );
}

function TestReportModal({
  suggestion,
  editingReportId,
  defaultSchool,
  defaultGrade,
  onClose,
  onSaved,
}: {
  suggestion: Suggestion | null;
  editingReportId: string | null;
  defaultSchool: string;
  defaultGrade: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { toast } = useApp();
  const [school, setSchool] = useState(suggestion?.school ?? defaultSchool);
  const [grade, setGrade] = useState(suggestion?.grade ?? defaultGrade);
  const [subject, setSubject] = useState(
    suggestion && (SUBJECTS as readonly string[]).includes(suggestion.subject) ? suggestion.subject : suggestion ? "Other" : "Science",
  );
  const [topic, setTopic] = useState(suggestion?.topic ?? "");
  const [testDate, setTestDate] = useState(toDateInput(suggestion?.testDate ?? null));
  const [notes, setNotes] = useState(suggestion?.notes ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    if (!school.trim()) {
      setError("Add your school so Cue can tailor the test shape.");
      return;
    }
    if (!topic.trim()) {
      setError("Tell Cue what the test is on — for example, animals.");
      return;
    }
    setBusy(true);
    try {
      if (editingReportId) {
        await api(`/api/reported-tests/${editingReportId}`, { method: "DELETE" });
      }
      const isoDate = testDate ? new Date(`${testDate}T09:00:00`).toISOString() : null;
      await api<{ report: ReportedTest }>("/api/reported-tests", {
        method: "POST",
        body: JSON.stringify({
          school: school.trim(),
          grade,
          subject,
          topic: topic.trim(),
          testDate: isoDate,
          notes: notes.trim(),
        }),
      });
      onSaved();
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Couldn't save that test. Try again.";
      setError(message);
      toast(message, "error");
      setBusy(false);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={editingReportId ? "Update this test" : "Tell Cue about a test"}
      size="md"
    >
      <p className="report-lede">
        If Cue missed a test — or got the details wrong — tell it what you&apos;re taking, your grade and school. Cue adds
        it to Suggestions and builds a likely test shape plus a 3-step prep plan.
      </p>
      <form className="report-form" onSubmit={submit}>
        <div className="field-grid">
          <div className="field">
            <label htmlFor="report-school">School</label>
            <input
              id="report-school"
              className="input"
              type="text"
              placeholder="e.g. Northgate High"
              value={school}
              onChange={(e) => setSchool(e.target.value)}
              maxLength={80}
              autoComplete="organization"
              required
            />
          </div>
          <div className="field">
            <label htmlFor="report-grade">Grade</label>
            <select id="report-grade" className="input input--select" value={grade} onChange={(e) => setGrade(e.target.value)}>
              {GRADES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="field-grid">
          <div className="field">
            <label htmlFor="report-subject">Subject</label>
            <select
              id="report-subject"
              className="input input--select"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            >
              {SUBJECTS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="report-date">Test date <span className="label-soft">optional</span></label>
            <input
              id="report-date"
              className="input"
              type="date"
              value={testDate}
              onChange={(e) => setTestDate(e.target.value)}
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor="report-topic">What is the test on?</label>
          <input
            id="report-topic"
            className="input"
            type="text"
            placeholder="e.g. animals"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            maxLength={80}
            required
          />
        </div>

        <div className="field">
          <label htmlFor="report-notes">What did your teacher say it covers? <span className="label-soft">optional</span></label>
          <textarea
            id="report-notes"
            className="input"
            rows={3}
            placeholder="e.g. adaptations, vertebrates and invertebrates, life cycles, diagram labeling"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            maxLength={600}
          />
        </div>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <div className="modal-actions">
          <button type="button" className="btn btn--ghost" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className="btn btn--coral" disabled={busy}>
            {busy ? "Saving…" : editingReportId ? "Update test" : "Add to Suggestions"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
