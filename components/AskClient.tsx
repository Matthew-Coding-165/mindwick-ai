"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Brain,
  CheckCircle2,
  ImagePlus,
  Layers,
  Lightbulb,
  ListOrdered,
  Lock,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import Markdown from "./Markdown";
import { useApp } from "./AppProvider";
import { ApiError, api } from "@/lib/client";
import { cx, formatRelativeTime, subjectTone } from "@/lib/format";
import type { StudyMode, StudySession, UserPublic } from "@/lib/types";

const MODES: Array<{
  key: StudyMode;
  label: string;
  short: string;
  blurb: string;
  icon: typeof Lightbulb;
}> = [
  { key: "explain", label: "Explain", short: "Explain", blurb: "Plain-language answer", icon: Lightbulb },
  { key: "steps", label: "Step-by-step", short: "Steps", blurb: "Worked solution", icon: ListOrdered },
  { key: "quiz", label: "Quiz me", short: "Quiz", blurb: "5 questions + key", icon: Brain },
  { key: "flashcards", label: "Flashcards", short: "Cards", blurb: "8 quick cards", icon: Layers },
];

const SUBJECTS = ["Math", "Science", "English", "History", "Languages", "Other"];

const SAMPLES: Array<{ label: string; mode: StudyMode; subject: string; question: string }> = [
  { label: "Solve 2x + 5 = 17", mode: "steps", subject: "Math", question: "Solve 2x + 5 = 17" },
  { label: "Explain photosynthesis", mode: "explain", subject: "Science", question: "Explain photosynthesis in 3 steps" },
  { label: "Quiz me on the water cycle", mode: "quiz", subject: "Science", question: "Quiz me on the water cycle" },
];

function modeMeta(mode: StudyMode) {
  return MODES.find((m) => m.key === mode) ?? MODES[0];
}

async function readAndCompressImage(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("That file isn't an image.");
  if (file.size > 12 * 1024 * 1024) throw new Error("That photo is over 12 MB. Try a smaller one.");
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Couldn't read that image."));
    reader.readAsDataURL(file);
  });
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Couldn't open that image."));
    image.src = dataUrl;
  });
  const maxSide = 1400;
  const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return dataUrl;
  ctx.drawImage(img, 0, 0, width, height);
  return canvas.toDataURL("image/jpeg", 0.82);
}

export default function AskClient() {
  const params = useSearchParams();
  const { user, config, isPlus, aiUsedToday, openUpgrade, refreshUser, toast } = useApp();
  const [mode, setMode] = useState<StudyMode>("steps");
  const [subject, setSubject] = useState("Math");
  const [question, setQuestion] = useState("");
  const [image, setImage] = useState<{ dataUrl: string; name: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<StudySession | null>(null);
  const [recent, setRecent] = useState<StudySession[]>([]);
  const [recentLoading, setRecentLoading] = useState(true);
  const fileRef = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  const used = aiUsedToday;
  const left = Math.max(0, 5 - used);

  const loadRecent = useCallback(async () => {
    try {
      const data = await api<{ sessions: StudySession[] }>("/api/library");
      setRecent(data.sessions.slice(0, 6));
    } catch {
      // Recent list is a convenience; keep the composer usable.
    } finally {
      setRecentLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRecent();
  }, [loadRecent]);

  useEffect(() => {
    const q = params.get("q");
    const m = params.get("mode");
    const s = params.get("subject");
    if (m && MODES.some((x) => x.key === m)) setMode(m as StudyMode);
    if (s && SUBJECTS.includes(s)) setSubject(s);
    if (q) setQuestion(q);
  }, [params]);

  const placeholder = useMemo(
    () =>
      mode === "quiz"
        ? "What topic should I quiz you on? e.g. the water cycle, factoring quadratics…"
        : mode === "flashcards"
          ? "Paste notes or name a topic — I'll turn it into 8 quick cards."
          : mode === "steps"
            ? "Paste a question or describe what you're stuck on. Show your work if you have it."
            : "Paste a confusing paragraph or ask me to explain a concept simply.",
    [mode],
  );

  async function onPickImage(file: File | undefined) {
    if (!file) return;
    setError("");
    try {
      const dataUrl = await readAndCompressImage(file);
      setImage({ dataUrl, name: file.name || "photo" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't read that image.");
    }
  }

  async function ask(override?: { mode?: StudyMode; question?: string; subject?: string; useImage?: boolean }) {
    const activeMode = override?.mode ?? mode;
    const activeQuestion = override?.question ?? question;
    const activeImage = override?.useImage === false ? null : image;
    if (!activeQuestion.trim() && !activeImage) {
      setError("Type a question or add a photo first.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await api<{ session: StudySession; user: UserPublic | null }>("/api/ai/ask", {
        method: "POST",
        body: JSON.stringify({
          mode: activeMode,
          subject: override?.subject ?? subject,
          question: activeQuestion,
          imageDataUrl: activeImage?.dataUrl,
        }),
      });
      setResult(res.session);
      setRecent((prev) => [res.session, ...prev.filter((s) => s.id !== res.session.id)].slice(0, 6));
      setImage(null);
      await refreshUser();
      window.setTimeout(() => {
        resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 80);
    } catch (err) {
      if (err instanceof ApiError && err.code === "LIMIT_REACHED") {
        openUpgrade(err.message);
      } else {
        setError(err instanceof Error ? err.message : "The tutor couldn't answer just now. Try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  async function askFollowUp(nextMode: StudyMode, prefix: string) {
    const sourceQuestion = (result?.question ?? question).trim();
    if (!sourceQuestion) return;
    const nextQuestion = `${prefix}: ${sourceQuestion.slice(0, 600)}`;
    setMode(nextMode);
    setQuestion(nextQuestion);
    setImage(null);
    await ask({ mode: nextMode, question: nextQuestion, useImage: false });
  }

  function openSession(session: StudySession) {
    setResult(session);
    setMode(session.mode);
    setSubject(SUBJECTS.includes(session.subject) ? session.subject : "Other");
    setQuestion(session.question);
    window.setTimeout(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  }

  function useSample(sample: (typeof SAMPLES)[number]) {
    setMode(sample.mode);
    setSubject(sample.subject);
    setQuestion(sample.question);
    setResult(null);
    setError("");
    document.getElementById("ask-question")?.focus();
  }

  function resetComposer() {
    setQuestion("");
    setImage(null);
    setResult(null);
    setError("");
    document.getElementById("ask-question")?.focus();
  }

  return (
    <div className="page page--ask">
      <section className="page-head">
        <div>
          <p className="eyebrow">Ask Cue</p>
          <h2 className="page-title">Stuck? Let&apos;s make it make sense.</h2>
          <p className="page-sub">
            Photo, paste or type it. Get the steps, the why, and a quick check — not just a number to copy.
          </p>
        </div>
        <div className="usage-card">
          <div className="usage-card-top">
            <Sparkles size={15} aria-hidden="true" />
            {isPlus ? "Unlimited AI help" : `${left} of 5 free helps left today`}
          </div>
          {!isPlus && (
            <button type="button" className="text-btn text-btn--coral" onClick={() => openUpgrade()}>
              Go unlimited <ArrowUpRight size={13} aria-hidden="true" />
            </button>
          )}
        </div>
      </section>

      <div className="ask-grid">
        <div className="ask-main">
          <section className="card ask-card" aria-label="Ask a study question">
            <div className="ask-modes" role="tablist" aria-label="Study mode">
              {MODES.map((m) => {
                const Icon = m.icon;
                return (
                  <button
                    key={m.key}
                    type="button"
                    role="tab"
                    aria-selected={mode === m.key}
                    className={cx("ask-mode", mode === m.key && "is-active")}
                    onClick={() => setMode(m.key)}
                  >
                    <Icon size={16} aria-hidden="true" />
                    <span className="ask-mode-label">{m.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="ask-subject-row">
              <span className="ask-subject-label">Subject</span>
              <div className="chip-row chip-row--tight">
                {SUBJECTS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    className={cx("filter-chip filter-chip--sm", subject === s && "is-active")}
                    aria-pressed={subject === s}
                    onClick={() => setSubject(s)}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <label htmlFor="ask-question" className="sr-only">
              Your question
            </label>
            <textarea
              id="ask-question"
              className="ask-textarea"
              rows={5}
              placeholder={placeholder}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                  e.preventDefault();
                  void ask();
                }
              }}
            />

            {image ? (
              <div className="ask-image">
                <img src={image.dataUrl} alt="Attached question preview" />
                <div className="ask-image-meta">
                  <strong>{image.name}</strong>
                  <span>Photo ready to read</span>
                </div>
                <button type="button" className="icon-btn" onClick={() => setImage(null)} aria-label="Remove attached photo">
                  <X size={16} aria-hidden="true" />
                </button>
              </div>
            ) : null}

            <div className="ask-toolbar">
              <div className="ask-tools">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => {
                    void onPickImage(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
                <button type="button" className="tool-btn" onClick={() => fileRef.current?.click()}>
                  <ImagePlus size={17} aria-hidden="true" />
                  <span>Add a photo</span>
                </button>
                <span className="ask-hint">⌘ + Enter to ask</span>
              </div>
              <button
                type="button"
                className="btn btn--coral ask-submit"
                onClick={() => void ask()}
                disabled={loading}
              >
                {loading ? (
                  "Thinking…"
                ) : (
                  <>
                    <Sparkles size={17} aria-hidden="true" /> Help me learn
                  </>
                )}
              </button>
            </div>

            {!config.aiConfigured && (
              <p className="demo-note">
                <span className="tag tag--demo">Demo tutor</span> You&apos;re seeing sample answers.{" "}
                <Link href="/app/settings" className="text-btn text-btn--coral">
                  Connect AI in Settings <ArrowUpRight size={13} aria-hidden="true" />
                </Link>{" "}
                for live answers and photos — free with NVIDIA, about 2 minutes.
              </p>
            )}

            {error ? (
              <p className="form-error" role="alert">
                {error}
              </p>
            ) : null}

            <div className="ask-samples">
              <span>Try one:</span>
              {SAMPLES.map((sample) => (
                <button key={sample.label} type="button" className="sample-chip" onClick={() => useSample(sample)}>
                  {sample.label}
                </button>
              ))}
            </div>
          </section>

          <div ref={resultRef} className="ask-result-anchor">
            {loading && (
              <section className="card answer-card answer-card--loading" aria-live="polite">
                <div className="answer-loading-icon">
                  <Sparkles size={20} aria-hidden="true" />
                </div>
                <div>
                  <strong>Working through it…</strong>
                  <p>Reading the question, choosing the steps, and checking the reasoning.</p>
                  <div className="thinking-dots" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                  </div>
                </div>
              </section>
            )}

            {!loading && result && (
              <section className="card answer-card" aria-live="polite">
                <div className="answer-head">
                  <div className="answer-head-left">
                    {(() => {
                      const meta = modeMeta(result.mode);
                      const Icon = meta.icon;
                      return (
                        <span className="answer-mode-pill">
                          <Icon size={15} aria-hidden="true" /> {meta.label}
                        </span>
                      );
                    })()}
                    <span className="answer-subject">
                      <span className={cx("subject-dot", `tone-${subjectTone(result.subject)}`)} aria-hidden="true" />
                      {result.subject}
                    </span>
                    <span className={cx("tag", result.source === "live" ? "tag--green" : "tag--demo")}>
                      {result.source === "live" ? "Live AI" : "Demo tutor"}
                    </span>
                  </div>
                  <button type="button" className="icon-btn" onClick={resetComposer} aria-label="Start a new question">
                    <RotateCcw size={16} aria-hidden="true" />
                  </button>
                </div>

                {result.source === "demo" && (
                  <p className="answer-demo-note">
                    Sample response from the built-in demo tutor. Connect AI in Settings to solve your own questions live.
                  </p>
                )}

                <Markdown>{result.answer}</Markdown>

                <div className="answer-foot">
                  <span className="answer-saved">
                    <CheckCircle2 size={15} aria-hidden="true" /> Saved to your Library
                  </span>
                  <div className="answer-next">
                    <span>Keep going:</span>
                    <button type="button" className="filter-chip filter-chip--sm" onClick={() => void askFollowUp("quiz", "Quiz me on this")}>
                      <Brain size={13} aria-hidden="true" /> Quiz me
                    </button>
                    <button type="button" className="filter-chip filter-chip--sm" onClick={() => void askFollowUp("flashcards", "Make flashcards for")}>
                      <Layers size={13} aria-hidden="true" /> Flashcards
                    </button>
                    <button type="button" className="filter-chip filter-chip--sm" onClick={() => void askFollowUp("explain", "Explain simpler")}>
                      <Lightbulb size={13} aria-hidden="true" /> Explain simpler
                    </button>
                  </div>
                </div>
              </section>
            )}

            {!loading && !result && (
              <section className="ask-idle">
                <div className="ask-idle-art" aria-hidden="true">
                  <span className="idle-bubble idle-bubble--one">?</span>
                  <span className="idle-bubble idle-bubble--two">2x + 5 = 17</span>
                  <span className="idle-bubble idle-bubble--three">→ steps</span>
                </div>
                <p>
                  Ask once. You&apos;ll get a clear answer, the reasoning behind it, and a quick check so it sticks.
                </p>
              </section>
            )}
          </div>
        </div>

        <aside className="ask-side">
          <section className="card recent-card" aria-labelledby="recent-heading">
            <div className="card-head card-head--tight">
              <div>
                <p className="eyebrow">Your library</p>
                <h3 id="recent-heading">Recent helps</h3>
              </div>
              <Link href="/app/library" className="quiet-link">
                All <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>
            {recentLoading ? (
              <div className="recent-skeleton" aria-hidden="true">
                <span />
                <span />
                <span />
              </div>
            ) : recent.length > 0 ? (
              <ul className="recent-list">
                {recent.slice(0, 5).map((session) => {
                  const meta = modeMeta(session.mode);
                  const Icon = meta.icon;
                  return (
                    <li key={session.id}>
                      <button
                        type="button"
                        className={cx("recent-item", result?.id === session.id && "is-active")}
                        onClick={() => openSession(session)}
                      >
                        <span className="recent-icon">
                          <Icon size={15} aria-hidden="true" />
                        </span>
                        <span className="recent-text">
                          <strong>{session.question}</strong>
                          <span>
                            {meta.label} · {formatRelativeTime(session.createdAt)}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="side-empty">Nothing saved yet. Your first question will show up here.</p>
            )}
          </section>

          <section className="integrity-card" aria-labelledby="integrity-heading">
            <div className="integrity-icon" aria-hidden="true">
              <ShieldCheck size={20} />
            </div>
            <p className="eyebrow">How Cue helps</p>
            <h3 id="integrity-heading">Plans it. Explains it. Never pretends.</h3>
            <ul>
              <li>
                <CheckCircle2 size={15} aria-hidden="true" /> Shows the steps and checks understanding
              </li>
              <li>
                <CheckCircle2 size={15} aria-hidden="true" /> Photo questions need a live AI key
              </li>
              <li>
                <Lock size={15} aria-hidden="true" /> Won&apos;t impersonate you or sit a live exam
              </li>
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}
