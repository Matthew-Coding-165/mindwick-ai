"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Check,
  Copy,
  Feather,
  ShieldCheck,
  Wand2,
} from "lucide-react";
import { useApp } from "./AppProvider";
import { ApiError, api } from "@/lib/client";
import { cx, todayKey } from "@/lib/format";
import { freeHumanizeLimit, humanizeLimitFor, plusHumanizeLimit } from "@/lib/limits";
import type { HumanizeTone, UserPublic } from "@/lib/types";
import { readVoiceProfile, voicePromptNote } from "@/lib/voice";

interface HumanizeResult {
  rewritten: string;
  source: "live" | "demo";
  tells: string[];
  notes: string[];
  wordsBefore: number;
  wordsAfter: number;
}

const TONES: Array<{ id: HumanizeTone; label: string; hint: string }> = [
  { id: "natural", label: "Natural", hint: "Clear and balanced — like you talking." },
  { id: "casual", label: "Casual", hint: "Relaxed and conversational." },
  { id: "concise", label: "Concise", hint: "Shorter and tighter, no filler." },
];

const SAMPLE =
  "In today's fast-paced world, it is important to note that photosynthesis plays a crucial role in our ecosystem. Furthermore, plants utilize sunlight to facilitate the conversion of carbon dioxide into glucose. Moreover, this intricate process demonstrates the seamless tapestry of nature. In conclusion, it is evident that we must delve into the multifaceted landscape of plant biology.";

function wordsIn(value: string): number {
  const trimmed = value.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

type HumanizeResultWithTone = HumanizeResult & { tone: HumanizeTone };
type HumanizeOutcome =
  | { ok: true; result: HumanizeResultWithTone }
  | { ok: false; message: string; status?: number; code?: string };

interface SavedHumanizerState {
  text: string;
  tone: HumanizeTone;
  result: HumanizeResultWithTone | null;
  pending?: boolean;
  error?: string;
  updatedAt: number;
}

let activeJob:
  | { userId: string; text: string; tone: HumanizeTone; promise: Promise<void> }
  | null = null;
const jobListeners = new Set<(outcome: HumanizeOutcome) => void>();

function storageKey(userId: string): string {
  return `mindwick_humanizer_v1:${userId}`;
}

function readSavedState(userId: string): SavedHumanizerState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(storageKey(userId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedHumanizerState>;
    const tone: HumanizeTone =
      parsed.tone === "casual" || parsed.tone === "concise" ? parsed.tone : "natural";
    return {
      text: typeof parsed.text === "string" ? parsed.text : "",
      tone,
      result: parsed.result && typeof parsed.result.rewritten === "string" ? parsed.result : null,
      pending: Boolean(parsed.pending),
      error: typeof parsed.error === "string" ? parsed.error : undefined,
      updatedAt: typeof parsed.updatedAt === "number" ? parsed.updatedAt : Date.now(),
    };
  } catch {
    return null;
  }
}

function writeSavedState(userId: string, state: SavedHumanizerState) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(storageKey(userId), JSON.stringify(state));
  } catch {
    // Private mode or full storage — the in-memory state still works.
  }
}

function notifyHumanizeOutcome(outcome: HumanizeOutcome) {
  for (const listener of jobListeners) listener(outcome);
}

/**
 * Runs the rewrite outside the component so switching tabs/pages does not cancel it.
 * The result is written to localStorage as soon as it arrives; coming back loads it.
 */
function launchHumanizeJob(userId: string, text: string, tone: HumanizeTone) {
  const previous = readSavedState(userId);
  writeSavedState(userId, {
    text,
    tone,
    result: previous?.result ?? null,
    pending: true,
    updatedAt: Date.now(),
  });

  let promise: Promise<void>;
  promise = api<{
    result: HumanizeResult;
    user: UserPublic | null;
    remaining: number;
    limit: number;
  }>("/api/humanize", {
    method: "POST",
    body: JSON.stringify({ text, tone, voice: voicePromptNote(readVoiceProfile(userId)) || undefined }),
  })
    .then((res) => {
      const result: HumanizeResultWithTone = { ...res.result, tone };
      writeSavedState(userId, { text, tone, result, pending: false, updatedAt: Date.now() });
      notifyHumanizeOutcome({ ok: true, result });
    })
    .catch((err: unknown) => {
      const message =
        err instanceof ApiError
          ? err.message
          : "The humanizer couldn't rewrite that just now. Please try again.";
      const status = err instanceof ApiError ? err.status : undefined;
      const code = err instanceof ApiError ? err.code : undefined;
      const latest = readSavedState(userId);
      writeSavedState(userId, {
        text,
        tone,
        result: latest?.result ?? null,
        pending: false,
        error: message,
        updatedAt: Date.now(),
      });
      notifyHumanizeOutcome({ ok: false, message, status, code });
    })
    .finally(() => {
      if (activeJob?.promise === promise) activeJob = null;
    });

  activeJob = { userId, text, tone, promise };
}

export default function HumanizerClient({ embedded = false }: { embedded?: boolean } = {}) {
  const { user, config, isPlus, openUpgrade, refreshUser, toast } = useApp();
  const [text, setText] = useState("");
  const [tone, setTone] = useState<HumanizeTone>("natural");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<HumanizeResultWithTone | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [interrupted, setInterrupted] = useState(false);
  const [hasVoiceProfile, setHasVoiceProfile] = useState(false);
  const resultRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Restore the draft + last rewrite when coming back to this tab, and re-attach to a
  // rewrite that is still running in this browser tab.
  useEffect(() => {
    let alive = true;
    const saved = readSavedState(user.id);
    if (saved) {
      setText(saved.text);
      setTone(saved.tone);
      setResult(saved.result);
      if (saved.error) setError(saved.error);
    }
    const job = activeJob && activeJob.userId === user.id ? activeJob : null;
    if (job) {
      setBusy(true);
      if (!saved) {
        setText(job.text);
        setTone(job.tone);
      }
    } else if (saved?.pending) {
      // The page was closed/reloaded before the rewrite returned. Keep the draft, clear the flag.
      setInterrupted(true);
      writeSavedState(user.id, { ...saved, pending: false });
    }

    const onOutcome = (outcome: HumanizeOutcome) => {
      if (!alive) return;
      setBusy(false);
      setInterrupted(false);
      if (outcome.ok) {
        setError("");
        setResult(outcome.result);
        void refreshUser();
        window.setTimeout(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
      } else {
        setError(outcome.message);
        if (outcome.status === 402 || outcome.code === "LIMIT_REACHED") openUpgrade(outcome.message);
        void refreshUser();
      }
    };
    jobListeners.add(onOutcome);
    setHasVoiceProfile(Boolean(readVoiceProfile(user.id)));
    setHydrated(true);
    void refreshUser();
    return () => {
      alive = false;
      jobListeners.delete(onOutcome);
    };
  }, [user.id, refreshUser, openUpgrade]);

  useEffect(() => {
    const syncVoice = () => setHasVoiceProfile(Boolean(readVoiceProfile(user.id)));
    window.addEventListener("mindwick:voice-changed", syncVoice);
    return () => window.removeEventListener("mindwick:voice-changed", syncVoice);
  }, [user.id]);

  // Keep the draft + last rewrite saved on this device as you type.
  useEffect(() => {
    if (!hydrated) return;
    if (busy || activeJob?.userId === user.id) return;
    writeSavedState(user.id, {
      text,
      tone,
      result,
      error: error || undefined,
      updatedAt: Date.now(),
    });
  }, [hydrated, busy, user.id, text, tone, result, error]);

  const limit = humanizeLimitFor(user.plan);
  const usedToday = user.humanizeUsesDate === todayKey(new Date()) ? user.humanizeUsesCount ?? 0 : 0;
  const remaining = Math.max(0, limit - usedToday);
  const trimmedLength = text.trim().length;
  const tooShort = trimmedLength < 30;
  const tooLong = text.length > 4000;
  const toneMeta = TONES.find((t) => t.id === tone) ?? TONES[0];

  function humanize() {
    setError("");
    setCopied(false);
    setInterrupted(false);
    if (tooShort) {
      setError("Add a little more writing first — at least 30 characters.");
      return;
    }
    if (busy || activeJob) return;
    setBusy(true);
    launchHumanizeJob(user.id, text, tone);
  }

  async function copyRewrite() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.rewritten);
      setCopied(true);
      toast("Copied to clipboard.", "success");
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      toast("Couldn't copy automatically — select the text and copy it.", "error");
    }
  }

  function useSample() {
    setText(SAMPLE);
    setResult(null);
    setError("");
    setInterrupted(false);
    inputRef.current?.focus();
  }

  function clearAll() {
    setText("");
    setResult(null);
    setError("");
    setInterrupted(false);
    inputRef.current?.focus();
  }

  function editAgain() {
    if (!result) return;
    setText(result.rewritten);
    setResult(null);
    setError("");
    setInterrupted(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
    window.setTimeout(() => inputRef.current?.focus(), 120);
  }

  const usageCard = (
    <div className="usage-card">
      <div className="usage-card-top">
        <Feather size={15} aria-hidden="true" />
        {remaining} of {limit} rewrites left today
      </div>
      {!isPlus && (
        <button type="button" className="text-btn text-btn--coral" onClick={() => openUpgrade()}>
          {plusHumanizeLimit} a day on Plus <ArrowUpRight size={13} aria-hidden="true" />
        </button>
      )}
    </div>
  );

  return (
    <div className={embedded ? "homework-humanizer" : "page page--humanizer"}>
      {embedded ? (
        <div className="humanizer-embedded-bar">{usageCard}</div>
      ) : (
        <section className="page-head">
          <div>
            <p className="eyebrow">Humanizer</p>
            <h2 className="page-title">Sound like you.</h2>
            <p className="page-sub">
              Paste your own draft and get it back natural — same facts, fewer robot phrases.
            </p>
          </div>
          {usageCard}
        </section>
      )}

      <div className="ask-grid">
        <div className="ask-main">
          <section className="card ask-card humanize-card" aria-label="Rewrite your draft">
            <div className="humanize-tone-row">
              <span className="ask-subject-label" id="humanize-tone-label">
                Tone
              </span>
              <div className="chip-row chip-row--tight" role="group" aria-labelledby="humanize-tone-label">
                {TONES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className={cx("filter-chip filter-chip--sm", tone === t.id && "is-active")}
                    aria-pressed={tone === t.id}
                    onClick={() => {
                      setTone(t.id);
                      setError("");
                    }}
                    disabled={busy}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <span className="humanize-tone-hint">{toneMeta.hint}</span>
            </div>

            <label htmlFor="humanize-input" className="sr-only">
              Your draft
            </label>
            <textarea
              id="humanize-input"
              ref={inputRef}
              className="ask-textarea humanize-textarea"
              rows={8}
              maxLength={4000}
              placeholder="Paste your draft here. A paragraph or two works best (at least 30 characters)."
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                if (error) setError("");
              }}
              disabled={busy}
            />
            <div className="humanize-meta" aria-live="off">
              <span>{text.length.toLocaleString()} / 4,000 characters</span>
              <span>{wordsIn(text)} words</span>
              <span className="humanize-saved">Auto-saved on this device</span>
            </div>

            <div className="ask-toolbar">
              <div className="ask-tools">
                <button type="button" className="tool-btn" onClick={useSample} disabled={busy}>
                  <Wand2 size={16} aria-hidden="true" />
                  <span>Try an example</span>
                </button>
                {text ? (
                  <button type="button" className="text-btn" onClick={clearAll} disabled={busy}>
                    Clear
                  </button>
                ) : null}
              </div>
              <button
                type="button"
                className="btn btn--coral ask-submit"
                onClick={() => void humanize()}
                disabled={busy || tooShort || tooLong}
              >
                {busy ? (
                  "Rewriting…"
                ) : (
                  <>
                    <Feather size={17} aria-hidden="true" /> Humanize my writing
                  </>
                )}
              </button>
            </div>

            {remaining === 0 && (
              <p className="humanize-empty-warning" role="status">
                You&apos;ve used today&apos;s {limit} rewrites. They reset tomorrow
                {!isPlus ? " — or upgrade for " + plusHumanizeLimit + " a day." : "."}
              </p>
            )}

            {hasVoiceProfile && (
              <p className="demo-note humanize-voice-active">
                <span className="tag tag--green">Your voice</span> Rewrites will follow the writing voice saved from your
                own samples.{" "}
                <Link href="/app/homework?tab=writing" className="text-btn text-btn--coral">
                  Update voice <ArrowUpRight size={13} aria-hidden="true" />
                </Link>
              </p>
            )}

            {!config.aiConfigured && (
              <p className="demo-note">
                <span className="tag tag--demo">Demo humanizer</span> Rule-based phrase cleanup for now.{" "}
                <Link href="/app/settings?tab=ai" className="text-btn text-btn--coral">
                  Connect AI in Settings <ArrowUpRight size={13} aria-hidden="true" />
                </Link>{" "}
                for full natural rewrites — free, about 2 minutes.
              </p>
            )}

            {interrupted && !busy ? (
              <p className="demo-note" role="status">
                <span className="tag tag--demo">Saved draft</span> Your last rewrite didn&apos;t finish before the page
                closed — your draft is still here. Tap <strong>Humanize my writing</strong> to run it again.
              </p>
            ) : null}

            {error ? (
              <p className="form-error" role="alert">
                {error}
              </p>
            ) : null}
          </section>

          <div ref={resultRef} className="ask-result-anchor">
            {busy && (
              <section className="card answer-card answer-card--loading" aria-live="polite">
                <div className="answer-loading-icon">
                  <Feather size={20} aria-hidden="true" />
                </div>
                <div>
                  <strong>Rewriting in your voice…</strong>
                  <p>Keeping your facts and smoothing out the robot phrases.</p>
                  <div className="thinking-dots" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                  </div>
                </div>
              </section>
            )}

            {!busy && result && (
              <section className="card humanize-result" aria-live="polite" aria-labelledby="humanize-result-title">
                <div className="answer-head">
                  <div className="answer-head-left">
                    <span className="answer-mode-pill">
                      <Feather size={15} aria-hidden="true" /> {TONES.find((t) => t.id === result.tone)?.label} tone
                    </span>
                    <span className={cx("tag", result.source === "live" ? "tag--green" : "tag--demo")}>
                      {result.source === "live" ? "Live AI" : "Demo humanizer"}
                    </span>
                  </div>
                  <span className="humanize-counts">
                    {result.wordsBefore} → {result.wordsAfter} words
                  </span>
                </div>

                <h3 id="humanize-result-title" className="humanize-result-title">
                  Your rewrite
                </h3>
                <div className="humanize-output" role="region" aria-label="Rewritten text" tabIndex={0}>
                  {result.rewritten}
                </div>

                {result.notes.length > 0 && (
                  <ul className="humanize-notes">
                    {result.notes.map((note) => (
                      <li key={note}>
                        <Check size={14} aria-hidden="true" /> {note}
                      </li>
                    ))}
                  </ul>
                )}

                {result.tells.length > 0 && (
                  <p className="humanize-tells">
                    <strong>Robot-ish phrases spotted in your draft:</strong> {result.tells.join(", ")}.
                  </p>
                )}

                <div className="answer-foot">
                  <button type="button" className="btn btn--coral btn--sm" onClick={() => void copyRewrite()}>
                    {copied ? (
                      <>
                        <Check size={15} aria-hidden="true" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy size={15} aria-hidden="true" /> Copy rewrite
                      </>
                    )}
                  </button>
                  <div className="answer-next">
                    <button type="button" className="filter-chip filter-chip--sm" onClick={editAgain}>
                      Edit it again
                    </button>
                    <span className="humanize-foot-hint">Always check your facts before handing it in.</span>
                  </div>
                </div>
              </section>
            )}

            {!busy && !result && (
              <p className="ask-idle-hint">
                Same ideas, your voice. MindWick swaps stiff phrases for plain words — without adding facts you
                didn&apos;t write. Your draft and last rewrite stay saved here when you switch tabs. Free plan:{" "}
                {freeHumanizeLimit} rewrites a day.
              </p>
            )}
          </div>
        </div>

        <aside className="ask-side">
          <section className="card recent-card" aria-labelledby="humanize-rules-heading">
            <div className="card-head card-head--tight">
              <div>
                <p className="eyebrow">Limits &amp; rules</p>
                <h3 id="humanize-rules-heading">How it works</h3>
              </div>
            </div>
            <ul className="humanize-rules">
              <li>
                <Check size={15} aria-hidden="true" /> Keeps your meaning, facts and point of view.
              </li>
              <li>
                <Check size={15} aria-hidden="true" /> Swaps robot phrases for words you&apos;d actually say.
              </li>
              <li>
                <Check size={15} aria-hidden="true" /> Free: {freeHumanizeLimit} a day · Plus: {plusHumanizeLimit} a day.
              </li>
            </ul>
          </section>

          <section className="integrity-card" aria-labelledby="humanize-ethics-heading">
            <div className="integrity-icon" aria-hidden="true">
              <ShieldCheck size={20} />
            </div>
            <p className="eyebrow">Your words, made clearer</p>
            <h3 id="humanize-ethics-heading">Sound like you — not someone else.</h3>
            <p className="humanize-ethics-copy">
              Use it on your own writing. It&apos;s not here to fake someone else&apos;s work or dodge AI detectors; it just
              makes your draft clearer and more natural.
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
