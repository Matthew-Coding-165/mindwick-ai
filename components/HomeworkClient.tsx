"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpenCheck,
  CheckCircle2,
  Feather,
  ImagePlus,
  ListOrdered,
  PenLine,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import Link from "next/link";
import Markdown from "./Markdown";
import Tabs, { tabId, tabPanelId } from "./Tabs";
import HumanizerClient from "./HumanizerClient";
import WritingVoiceCard from "./WritingVoiceCard";
import { useApp } from "./AppProvider";
import { ApiError, api } from "@/lib/client";
import { cx, subjectTone } from "@/lib/format";
import type { StudySession } from "@/lib/types";

const SUBJECTS = ["Math", "Science", "English", "History", "Languages", "Other"];

const SAMPLES: Array<{ label: string; subject: string; question: string }> = [
  { label: "Solve 2x + 5 = 17", subject: "Math", question: "Solve 2x + 5 = 17" },
  { label: "Explain photosynthesis", subject: "Science", question: "Explain photosynthesis in 3 steps" },
];

type HomeworkTab = "help" | "writing";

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

export default function HomeworkClient() {
  const params = useSearchParams();
  const tabsId = useId();
  const { config, toast } = useApp();
  const [tab, setTab] = useState<HomeworkTab>(params.get("tab") === "writing" ? "writing" : "help");
  const [subject, setSubject] = useState("Math");
  const [question, setQuestion] = useState("");
  const [image, setImage] = useState<{ dataUrl: string; name: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<StudySession | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wanted = params.get("tab");
    if (wanted === "writing") setTab("writing");
  }, [params]);

  function changeTab(next: HomeworkTab) {
    setTab(next);
    try {
      window.history.replaceState({}, "", next === "writing" ? "/app/homework?tab=writing" : "/app/homework");
    } catch {
      // URL bar update is a convenience only.
    }
  }

  const placeholder = useMemo(
    () =>
      "Paste the homework question or describe what you're stuck on. Add what you've tried so far if you can — the steps will make more sense.",
    [],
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

  async function solve(override?: { subject?: string; question?: string }) {
    const activeQuestion = override?.question ?? question;
    if (!activeQuestion.trim() && !image) {
      setError("Type a homework question or add a photo first.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await api<{ session: StudySession; unlimited: boolean }>("/api/homework", {
        method: "POST",
        body: JSON.stringify({
          subject: override?.subject ?? subject,
          question: activeQuestion,
          imageDataUrl: image?.dataUrl,
        }),
      });
      setResult(res.session);
      setImage(null);
      toast("Unlimited homework help — saved to your Library.", "success");
      window.setTimeout(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
    } catch (err) {
      setError(err instanceof Error ? err.message : "The homework coach couldn't answer just now. Try again.");
    } finally {
      setLoading(false);
    }
  }

  function useSample(sample: (typeof SAMPLES)[number]) {
    setSubject(sample.subject);
    setQuestion(sample.question);
    setResult(null);
    setError("");
    window.setTimeout(() => document.getElementById("homework-question")?.focus(), 20);
  }

  function newQuestion() {
    setResult(null);
    setQuestion("");
    setImage(null);
    setError("");
    window.setTimeout(() => document.getElementById("homework-question")?.focus(), 20);
  }

  return (
    <div className="page page--ask page--homework">
      <section className="page-head">
        <div>
          <p className="eyebrow">Homework</p>
          <h2 className="page-title">Homework, handled.</h2>
          <p className="page-sub">
            Unlimited step-by-step homework help for every subject — plus an AI humanizer that learns how you write.
          </p>
        </div>
        <div className="usage-card homework-unlimited-card">
          <div className="usage-card-top">
            <Sparkles size={15} aria-hidden="true" /> Unlimited homework help
          </div>
          <span className="usage-note">Every subject · no daily cap · always free</span>
        </div>
      </section>

      <div className="homework-tabs">
        <Tabs
          baseId={tabsId}
          label="Homework tools"
          value={tab}
          onChange={(next) => changeTab(next as HomeworkTab)}
          items={[
            { id: "help", label: "Homework help", icon: <BookOpenCheck size={16} /> },
            { id: "writing", label: "Humanizer & voice", icon: <PenLine size={16} /> },
          ]}
        />
      </div>

      {tab === "help" && (
        <div
          role="tabpanel"
          id={tabPanelId(tabsId, "help")}
          aria-labelledby={tabId(tabsId, "help")}
          tabIndex={0}
        >
          <div className="ask-grid">
            <div className="ask-main">
              <section className="card ask-card homework-card" aria-label="Ask a homework question">
                <p className="homework-integrity">
                  <ShieldCheck size={15} aria-hidden="true" />
                  <span>
                    <strong>Learn it, don&apos;t just copy it.</strong> Every answer shows the steps, the common trap and a
                    quick check so you can write it up in your own words.
                  </span>
                </p>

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

                <label htmlFor="homework-question" className="sr-only">
                  Your homework question
                </label>
                <textarea
                  id="homework-question"
                  className="ask-textarea"
                  rows={5}
                  placeholder={placeholder}
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  onKeyDown={(e) => {
                    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                      e.preventDefault();
                      void solve();
                    }
                  }}
                />

                {image ? (
                  <div className="ask-image">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={image.dataUrl} alt="Attached homework preview" />
                    <div className="ask-image-meta">
                      <strong>{image.name}</strong>
                      <span>Photo ready to read</span>
                    </div>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => setImage(null)}
                      aria-label="Remove attached photo"
                    >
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
                      aria-label="Add a photo of your homework"
                      onChange={(e) => {
                        void onPickImage(e.target.files?.[0]);
                        e.target.value = "";
                      }}
                    />
                    <button type="button" className="tool-btn" onClick={() => fileRef.current?.click()}>
                      <ImagePlus size={17} aria-hidden="true" />
                      <span>Add a photo</span>
                    </button>
                    <span className="ask-hint">⌘ + Enter to solve</span>
                  </div>
                  <button
                    type="button"
                    className="btn btn--coral ask-submit"
                    onClick={() => void solve()}
                    disabled={loading}
                  >
                    {loading ? (
                      "Working it out…"
                    ) : (
                      <>
                        <Sparkles size={17} aria-hidden="true" /> Help me learn
                      </>
                    )}
                  </button>
                </div>

                {!config.aiConfigured && (
                  <p className="demo-note">
                    <span className="tag tag--demo">Demo tutor</span> Sample answers for now.{" "}
                    <Link href="/app/settings?tab=ai" className="text-btn text-btn--coral">
                      Connect AI in Settings <ArrowUpRight size={13} aria-hidden="true" />
                    </Link>{" "}
                    for live help — free, about 2 minutes.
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
                    <button
                      key={sample.label}
                      type="button"
                      className="sample-chip"
                      onClick={() => useSample(sample)}
                    >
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
                      <strong>Working through your homework…</strong>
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
                        <span className="answer-mode-pill">
                          <ListOrdered size={15} aria-hidden="true" /> Step-by-step
                        </span>
                        <span className="answer-subject">
                          <span
                            className={cx("subject-dot", `tone-${subjectTone(result.subject)}`)}
                            aria-hidden="true"
                          />
                          {result.subject}
                        </span>
                        <span className={cx("tag", result.source === "live" ? "tag--green" : "tag--demo")}>
                          {result.source === "live" ? "Live AI" : "Demo tutor"}
                        </span>
                        <span className="tag tag--green">Unlimited</span>
                      </div>
                      <button type="button" className="icon-btn" onClick={newQuestion} aria-label="Start a new question">
                        <RotateCcw size={16} aria-hidden="true" />
                      </button>
                    </div>

                    {result.source === "demo" && (
                      <p className="answer-demo-note">
                        Sample response from the built-in demo tutor. Connect AI in Settings to solve your own questions
                        live.
                      </p>
                    )}

                    <Markdown>{result.answer}</Markdown>

                    <div className="answer-foot">
                      <span className="answer-saved">
                        <CheckCircle2 size={15} aria-hidden="true" /> Saved to your Library
                      </span>
                      <div className="answer-next">
                        <span>Now write it your way:</span>
                        <button
                          type="button"
                          className="filter-chip filter-chip--sm"
                          onClick={() => changeTab("writing")}
                        >
                          <Feather size={13} aria-hidden="true" /> Open Humanizer &amp; voice
                        </button>
                      </div>
                    </div>
                  </section>
                )}

                {!loading && !result && (
                  <p className="ask-idle-hint">
                    Unlimited homework help: you&apos;ll get the worked steps, a common trap to avoid and a quick check.
                    Then use the Humanizer &amp; voice tab on your own draft.
                  </p>
                )}
              </div>
            </div>

            <aside className="ask-side">
              <section className="card recent-card" aria-labelledby="homework-unlimited-heading">
                <div className="card-head card-head--tight">
                  <div>
                    <p className="eyebrow">Always free</p>
                    <h3 id="homework-unlimited-heading">Never capped.</h3>
                  </div>
                </div>
                <ul className="humanize-rules">
                  <li>
                    <CheckCircle2 size={15} aria-hidden="true" /> Unlimited homework questions — no daily meter, no Plus
                    needed.
                  </li>
                  <li>
                    <CheckCircle2 size={15} aria-hidden="true" /> Any subject: Math, Science, English, History, Languages.
                  </li>
                  <li>
                    <CheckCircle2 size={15} aria-hidden="true" /> Text or a photo of the question.
                  </li>
                  <li>
                    <CheckCircle2 size={15} aria-hidden="true" /> Saved to your Library so you can review later.
                  </li>
                </ul>
              </section>

              <section className="integrity-card" aria-labelledby="homework-writing-heading">
                <div className="integrity-icon" aria-hidden="true">
                  <Feather size={20} />
                </div>
                <p className="eyebrow">Your words, clearer</p>
                <h3 id="homework-writing-heading">Write it like you.</h3>
                <p className="humanize-ethics-copy">
                  Paste your own draft in the Humanizer &amp; voice tab. Teach it how you write and it keeps your facts,
                  rhythm and phrasing — not someone else&apos;s.
                </p>
                <button type="button" className="btn btn--ink btn--sm" onClick={() => changeTab("writing")}>
                  Open Humanizer &amp; voice <ArrowRight size={15} aria-hidden="true" />
                </button>
              </section>
            </aside>
          </div>
        </div>
      )}

      {tab === "writing" && (
        <div
          role="tabpanel"
          id={tabPanelId(tabsId, "writing")}
          aria-labelledby={tabId(tabsId, "writing")}
          tabIndex={0}
          className="homework-writing-panel"
        >
          <WritingVoiceCard />
          <HumanizerClient embedded />
        </div>
      )}
    </div>
  );
}
