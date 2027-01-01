"use client";

import { useCallback, useEffect, useId, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  BookOpen,
  Brain,
  ChevronDown,
  ExternalLink,
  FileText,
  Layers,
  Lightbulb,
  ListOrdered,
  RefreshCw,
  Search,
  Sparkles,
} from "lucide-react";
import Markdown from "./Markdown";
import QuizPlayer from "./QuizPlayer";
import FlashcardDeck from "./FlashcardDeck";
import BrandLogo, { docBrand } from "./BrandLogo";
import Tabs, { tabId, tabPanelId } from "./Tabs";
import { useApp } from "./AppProvider";
import { api, requestCapture } from "@/lib/client";
import { cx, formatRelativeTime } from "@/lib/format";
import type { DocItem, StudyMode, StudySession } from "@/lib/types";

const MODE_META: Record<StudyMode, { label: string; icon: typeof Lightbulb }> = {
  explain: { label: "Explain", icon: Lightbulb },
  steps: { label: "Step-by-step", icon: ListOrdered },
  quiz: { label: "Quiz", icon: Brain },
  flashcards: { label: "Flashcards", icon: Layers },
};

interface LibraryData {
  sessions: StudySession[];
  docs: DocItem[];
  connectorsSource: "demo" | "live";
  syncedAt: string;
}

type LibraryTab = "helps" | "docs";

export default function LibraryClient() {
  const params = useSearchParams();
  const { toast } = useApp();
  const tabsId = useId();
  const docParam = params.get("doc");
  const [tab, setTab] = useState<LibraryTab>(() =>
    params.get("tab") === "docs" || docParam ? "docs" : "helps",
  );
  const [data, setData] = useState<LibraryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [expandedSession, setExpandedSession] = useState<string | null>(null);
  const [expandedDoc, setExpandedDoc] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const next = await api<LibraryData>("/api/library");
      setData(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't load your library.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!docParam || !data) return;
    if (data.docs.some((d) => d.id === docParam)) {
      setTab("docs");
      setExpandedDoc(docParam);
      window.setTimeout(() => {
        document.getElementById(`doc-${docParam}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 80);
    }
  }, [docParam, data]);

  const q = query.trim().toLowerCase();
  const filteredSessions = useMemo(
    () =>
      (data?.sessions ?? []).filter(
        (s) => !q || s.question.toLowerCase().includes(q) || s.subject.toLowerCase().includes(q) || s.answer.toLowerCase().includes(q),
      ),
    [data, q],
  );
  const filteredDocs = useMemo(
    () =>
      (data?.docs ?? []).filter(
        (d) =>
          !q ||
          d.title.toLowerCase().includes(q) ||
          d.summary.toLowerCase().includes(q) ||
          (d.excerpt ?? "").toLowerCase().includes(q),
      ),
    [data, q],
  );

  if (loading && !data) {
    return (
      <div className="page page--library" aria-busy="true">
        <div className="skeleton skeleton--hero" />
        <div className="skeleton skeleton--wide" />
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="page page--library">
        <div className="state-card">
          <div className="state-icon state-icon--warn">
            <RefreshCw size={22} aria-hidden="true" />
          </div>
          <h2>Couldn&apos;t open your library.</h2>
          <p>{error}</p>
          <button type="button" className="btn btn--ink" onClick={() => void load()}>
            Try again
          </button>
        </div>
      </div>
    );
  }

  const sessions = data?.sessions ?? [];
  const docs = data?.docs ?? [];
  const hasAnything = sessions.length > 0 || docs.length > 0;

  return (
    <div className="page page--library">
      <section className="page-head">
        <div>
          <p className="eyebrow">Library</p>
          <h2 className="page-title">Your library.</h2>
          <p className="page-sub">Saved helps and class docs, ready when you need a refresher.</p>
        </div>
        <div className="library-search">
          <Search size={17} aria-hidden="true" />
          <label htmlFor="library-search-input" className="sr-only">
            Search your library
          </label>
          <input
            id="library-search-input"
            type="search"
            placeholder="Search your library…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </section>

      {!hasAnything ? (
        <div className="state-card">
          <div className="state-icon">
            <BookOpen size={24} aria-hidden="true" />
          </div>
          <h2>Nothing saved yet.</h2>
          <p>Ask MindWick a question or connect a class doc, and it will show up here automatically.</p>
          <div className="state-actions">
            <Link href="/app/ask" className="btn btn--ink">
              Ask a question
            </Link>
            <button type="button" className="btn btn--ghost" onClick={() => requestCapture()}>
              Capture a task
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="library-toolbar">
            <Tabs
              baseId={tabsId}
              label="Library view"
              value={tab}
              onChange={(next) => setTab(next as LibraryTab)}
              items={[
                { id: "helps", label: "Saved helps", icon: <Sparkles size={16} />, count: filteredSessions.length },
                { id: "docs", label: "Class docs", icon: <FileText size={16} />, count: filteredDocs.length },
              ]}
            />
            <span className="library-toolbar-note">
              {data?.connectorsSource === "live" ? "Live from Google, read-only" : "Demo docs + saved helps"}
            </span>
          </div>

          <div
            className="library-panel"
            role="tabpanel"
            id={tabPanelId(tabsId, tab)}
            aria-labelledby={tabId(tabsId, tab)}
          >
            {tab === "helps" ? (
              filteredSessions.length === 0 ? (
                <div className="card empty-inline empty-inline--column library-empty">
                  <span className="empty-inline-icon">
                    <Sparkles size={18} aria-hidden="true" />
                  </span>
                  <div>
                    <strong>{q ? "No helps match that search." : "No saved helps yet."}</strong>
                    <p>{q ? "Try a different word." : "Ask MindWick something and it will be saved here."}</p>
                  </div>
                  {!q && (
                    <Link href="/app/ask" className="btn btn--ghost btn--sm">
                      Ask MindWick
                    </Link>
                  )}
                </div>
              ) : (
                <ul className="library-list">
                  {filteredSessions.map((session) => {
                    const meta = MODE_META[session.mode] ?? MODE_META.explain;
                    const Icon = meta.icon;
                    const open = expandedSession === session.id;
                    return (
                      <li key={session.id} className={cx("library-card", open && "is-open")}>
                        <button
                          type="button"
                          className="library-card-head"
                          onClick={() => setExpandedSession(open ? null : session.id)}
                          aria-expanded={open}
                        >
                          <span className="recent-icon">
                            <Icon size={16} aria-hidden="true" />
                          </span>
                          <span className="library-card-text">
                            <span className="library-card-kicker">
                              {meta.label} · {session.subject} · {formatRelativeTime(session.createdAt)}
                            </span>
                            <strong>{session.question}</strong>
                          </span>
                          <ChevronDown size={18} aria-hidden="true" className={cx("library-chevron", open && "is-open")} />
                        </button>
                        {open && (
                          <div className="library-card-body">
                            {session.source === "demo" && (
                              <p className="answer-demo-note">Demo tutor response — added before a live AI key was configured.</p>
                            )}
                            {session.mode === "quiz" && session.quiz && session.quiz.length > 0 ? (
                              <QuizPlayer questions={session.quiz} />
                            ) : session.mode === "flashcards" && session.flashcards && session.flashcards.length > 0 ? (
                              <FlashcardDeck cards={session.flashcards} />
                            ) : (
                              <Markdown>{session.answer}</Markdown>
                            )}
                            <div className="library-card-foot">
                              <span className={cx("tag", session.source === "live" ? "tag--green" : "tag--demo")}>
                                {session.source === "live" ? "Live AI" : "Demo tutor"}
                              </span>
                              <Link
                                href={`/app/ask?mode=${session.mode}&subject=${encodeURIComponent(session.subject)}&q=${encodeURIComponent(session.question)}`}
                                className="quiet-link"
                              >
                                Ask a follow-up
                              </Link>
                            </div>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )
            ) : filteredDocs.length === 0 ? (
              <div className="card empty-inline empty-inline--column library-empty">
                <span className="empty-inline-icon">
                  <FileText size={18} aria-hidden="true" />
                </span>
                <div>
                  <strong>{q ? "No docs match that search." : "No docs connected yet."}</strong>
                  <p>
                    {q
                      ? "Try a different word."
                      : "Connect Google Drive in Connectors and recent Docs, Sheets and Slides show up here."}
                  </p>
                </div>
                {!q && (
                  <Link href="/app/connectors" className="btn btn--ghost btn--sm">
                    Open Connectors
                  </Link>
                )}
              </div>
            ) : (
              <>
                <ul className="doc-library-list">
                  {filteredDocs.map((doc) => {
                    const open = expandedDoc === doc.id;
                    const askHref = `/app/ask?mode=explain&subject=${encodeURIComponent(
                      /(bio|cell|science|chem|lab)/i.test(doc.title + doc.summary)
                        ? "Science"
                        : /(algebra|geometry|math|quadratic)/i.test(doc.title + doc.summary)
                          ? "Math"
                          : /(history|dbq|revolution)/i.test(doc.title + doc.summary)
                            ? "History"
                            : /(english|act |reading|essay|juliet)/i.test(doc.title + doc.summary)
                              ? "English"
                              : "Other",
                    )}&q=${encodeURIComponent(
                      `Help me study "${doc.title}".${doc.excerpt ? ` Here are my notes: ${doc.excerpt.slice(0, 700)}` : ` Summary: ${doc.summary}`}`,
                    )}`;
                    return (
                      <li
                        key={doc.id}
                        id={`doc-${doc.id}`}
                        className={cx("library-card doc-card", open && "is-open", docParam === doc.id && "is-highlighted")}
                      >
                        <div className="doc-card-top">
                          <BrandLogo name={docBrand(doc.kind)} size={34} />
                          <div className="library-card-text">
                            <span className="library-card-kicker">
                              {doc.kind} · {doc.owner ? `${doc.owner} · ` : ""}edited {formatRelativeTime(doc.editedAt)}
                            </span>
                            <strong>{doc.title}</strong>
                          </div>
                          <button
                            type="button"
                            className="icon-btn"
                            onClick={() => setExpandedDoc(open ? null : doc.id)}
                            aria-expanded={open}
                            aria-label={open ? `Hide preview of ${doc.title}` : `Preview ${doc.title}`}
                          >
                            <ChevronDown size={18} aria-hidden="true" className={cx("library-chevron", open && "is-open")} />
                          </button>
                        </div>
                        <p className="doc-card-summary">{doc.summary}</p>
                        {open && doc.excerpt ? (
                          <div className="doc-preview">
                            <p className="eyebrow">From the doc</p>
                            <p>{doc.excerpt}</p>
                          </div>
                        ) : null}
                        <div className="doc-card-actions">
                          <Link href={askHref} className="btn btn--tiny btn--coral-soft">
                            <BookOpen size={13} aria-hidden="true" /> Study with MindWick
                          </Link>
                          {doc.url ? (
                            <a href={doc.url} target="_blank" rel="noopener noreferrer" className="quiet-link">
                              Open in Drive <ExternalLink size={13} aria-hidden="true" />
                            </a>
                          ) : (
                            <button
                              type="button"
                              className="quiet-link"
                              onClick={() => {
                                setExpandedDoc(open ? null : doc.id);
                                if (!open && !doc.excerpt)
                                  toast("This doc has no preview text yet. Ask MindWick to explain what you remember from it.", "default");
                              }}
                            >
                              {open ? "Hide preview" : "Preview notes"} <ChevronDown size={13} aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
                <p className="library-foot">
                  <FileText size={14} aria-hidden="true" />
                  {data?.connectorsSource === "live"
                    ? "Live from your Google Drive (read-only)."
                    : "Demo docs shown. Connect Google in Connectors to study your own Drive files."}
                </p>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}
