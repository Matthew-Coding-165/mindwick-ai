"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowUpRight,
  Check,
  Clock,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Timer,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useApp } from "./AppProvider";
import { ApiError, api } from "@/lib/client";
import {
  cx,
  formatMinutes,
  formatRelativeTime,
  formatTimer,
  subjectTone,
} from "@/lib/format";
import type { FocusSession, Task } from "@/lib/types";

const DURATIONS = [
  { minutes: 2, label: "2 min" },
  { minutes: 15, label: "15 min" },
  { minutes: 25, label: "25 min" },
  { minutes: 45, label: "45 min" },
];

const RADIUS = 92;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

interface DashboardLike {
  tasks: Task[];
  focusSessions: FocusSession[];
}

export default function FocusClient() {
  const params = useSearchParams();
  const { toast } = useApp();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [sessions, setSessions] = useState<FocusSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedTaskId, setSelectedTaskId] = useState<string>("");
  const [duration, setDuration] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [justFinished, setJustFinished] = useState<number | null>(null);
  const [noiseOn, setNoiseOn] = useState(false);
  const [busyStep, setBusyStep] = useState<number | null>(null);
  const audioRef = useRef<{ ctx: AudioContext; src: AudioBufferSourceNode } | null>(null);
  const paramTask = params.get("task");

  const load = useCallback(async (showSkeleton = false) => {
    if (showSkeleton) setLoading(true);
    setError("");
    try {
      const data = await api<DashboardLike>("/api/dashboard");
      setTasks(data.tasks);
      setSessions(data.focusSessions);
      setSelectedTaskId((current) => {
        if (current) return current;
        if (paramTask && data.tasks.some((t) => t.id === paramTask)) return paramTask;
        const firstTodo = data.tasks.find((t) => t.status === "todo");
        return firstTodo?.id ?? data.tasks[0]?.id ?? "";
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't load your focus space.");
    } finally {
      setLoading(false);
    }
  }, [paramTask]);

  useEffect(() => {
    void load(true);
  }, [load]);

  const task = useMemo(
    () => tasks.find((t) => t.id === selectedTaskId) ?? null,
    [tasks, selectedTaskId],
  );

  const totalSeconds = duration * 60;
  const progress = Math.min(1, Math.max(0, (totalSeconds - secondsLeft) / totalSeconds));
  const dashOffset = CIRCUMFERENCE * (1 - progress);
  const todoTasks = tasks.filter((t) => t.status === "todo");

  const finishSession = useCallback(async () => {
    try {
      const res = await api<{ focusSessions: FocusSession[] }>("/api/focus", {
        method: "POST",
        body: JSON.stringify({ taskId: task?.id ?? null, minutes: duration }),
      });
      setSessions(res.focusSessions);
      setJustFinished(duration);
      toast(`${duration} minutes banked. Session saved.`, "success");
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Couldn't save that session.", "error");
    }
  }, [duration, task?.id, toast]);

  useEffect(() => {
    if (!running) return;
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [running]);

  useEffect(() => {
    if (secondsLeft === 0 && running) {
      setRunning(false);
      void finishSession();
    }
  }, [secondsLeft, running, finishSession]);

  const stopNoise = useCallback(() => {
    if (audioRef.current) {
      try {
        audioRef.current.src.stop();
        void audioRef.current.ctx.close();
      } catch {
        // Audio node may already be stopped.
      }
      audioRef.current = null;
    }
    setNoiseOn(false);
  }, []);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        try {
          audioRef.current.src.stop();
          void audioRef.current.ctx.close();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  function startNoise() {
    try {
      const Ctx = window.AudioContext;
      if (!Ctx) {
        toast("Ambient sound isn't supported in this browser.", "error");
        return;
      }
      const ctx = new Ctx();
      const length = ctx.sampleRate * 3;
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < length; i += 1) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02;
        data[i] = last * 3.2;
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      const gain = ctx.createGain();
      gain.gain.value = 0.055;
      src.connect(gain);
      gain.connect(ctx.destination);
      src.start();
      audioRef.current = { ctx, src };
      setNoiseOn(true);
    } catch {
      toast("Couldn't start ambient sound.", "error");
    }
  }

  function toggleNoise() {
    if (noiseOn) stopNoise();
    else startNoise();
  }

  function chooseDuration(minutes: number) {
    if (running) return;
    setDuration(minutes);
    setSecondsLeft(minutes * 60);
    setJustFinished(null);
  }

  function toggleRun() {
    if (running) {
      setRunning(false);
      return;
    }
    if (secondsLeft === 0) {
      setSecondsLeft(duration * 60);
      setJustFinished(null);
    }
    setRunning(true);
  }

  function resetTimer() {
    setRunning(false);
    setSecondsLeft(duration * 60);
    setJustFinished(null);
  }

  function chooseTask(id: string) {
    setSelectedTaskId(id);
    setRunning(false);
    setJustFinished(null);
    setSecondsLeft(duration * 60);
  }

  async function toggleStep(index: number) {
    if (!task || busyStep !== null) return;
    setBusyStep(index);
    try {
      const { task: updated } = await api<{ task: Task }>(`/api/tasks/${task.id}`, {
        method: "PATCH",
        body: JSON.stringify({ toggleStepIndex: index }),
      });
      setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Couldn't update that step.", "error");
    } finally {
      setBusyStep(null);
    }
  }

  const currentStep = task?.steps.find((s) => !s.done) ?? null;
  const weekMinutes = sessions.reduce((sum, s) => sum + s.minutes, 0);

  if (loading) {
    return (
      <div className="page page--focus" aria-busy="true">
        <div className="skeleton skeleton--hero" />
        <div className="focus-grid">
          <div className="skeleton skeleton--now" />
          <div className="skeleton skeleton--side" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page page--focus">
        <div className="state-card">
          <div className="state-icon state-icon--warn">
            <RefreshCw size={22} aria-hidden="true" />
          </div>
          <h2>Couldn&apos;t open Focus.</h2>
          <p>{error}</p>
          <button type="button" className="btn btn--ink" onClick={() => void load(true)}>
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="page page--focus">
      <section className="page-head">
        <div>
          <p className="eyebrow">Focus</p>
          <h2 className="page-title">One step. Then the next.</h2>
          <p className="page-sub">You only need to start. A two-minute beginning counts.</p>
        </div>
        <div className="usage-card">
          <div className="usage-card-top">
            <Timer size={15} aria-hidden="true" /> {formatMinutes(weekMinutes)} focused recently
          </div>
        </div>
      </section>

      <div className="focus-grid">
        <section className="focus-card" aria-labelledby="focus-task-title">
          <div className="focus-glow" aria-hidden="true" />
          {task ? (
            <>
              <div className="focus-top">
                <span className="focus-eyebrow">Focus session</span>
                <label className="focus-task-select-wrap">
                  <span className="sr-only">Task to focus on</span>
                  <select
                    className="focus-task-select"
                    value={selectedTaskId}
                    onChange={(e) => chooseTask(e.target.value)}
                    disabled={running}
                  >
                    {todoTasks.length === 0 && <option value={task.id}>{task.title}</option>}
                    {tasks.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.status === "todo" ? "" : "✓ "}
                        {t.title}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="focus-task-block">
                <span className={cx("subject-pill", `tone-${subjectTone(task.subject)}`)}>
                  <span className="subject-dot" aria-hidden="true" />
                  {task.subject}
                </span>
                <h3 id="focus-task-title" className="focus-task-title">
                  {task.title}
                </h3>
                {task.notes ? <p className="focus-task-note">{task.notes}</p> : null}
              </div>

              <div className="focus-durations" role="group" aria-label="Session length">
                {DURATIONS.map((d) => (
                  <button
                    key={d.minutes}
                    type="button"
                    className={cx("duration-chip", duration === d.minutes && "is-active")}
                    aria-pressed={duration === d.minutes}
                    onClick={() => chooseDuration(d.minutes)}
                    disabled={running}
                  >
                    {d.label}
                  </button>
                ))}
              </div>

              <div className="timer-wrap">
                <svg className="timer-ring" viewBox="0 0 220 220" aria-hidden="true">
                  <circle className="timer-track" cx="110" cy="110" r={RADIUS} />
                  <circle
                    className="timer-progress"
                    cx="110"
                    cy="110"
                    r={RADIUS}
                    strokeDasharray={CIRCUMFERENCE}
                    strokeDashoffset={dashOffset}
                  />
                </svg>
                <div
                  className="timer-center"
                  role="timer"
                  aria-label={`${formatTimer(secondsLeft)} remaining`}
                >
                  <span className="timer-value">{formatTimer(secondsLeft)}</span>
                  <span className="timer-caption">
                    {running ? "Stay with this one thing" : secondsLeft === 0 ? "Session complete" : "Ready when you are"}
                  </span>
                </div>
              </div>

              {justFinished !== null && !running && (
                <div className="focus-finished" role="status">
                  <Sparkles size={16} aria-hidden="true" />
                  {justFinished} minutes banked. That&apos;s momentum — stop or go again.
                </div>
              )}

              <div className="focus-controls">
                <button type="button" className="btn btn--lime btn--lg" onClick={toggleRun}>
                  {running ? (
                    <>
                      <Pause size={19} aria-hidden="true" /> Pause
                    </>
                  ) : secondsLeft === 0 ? (
                    <>
                      <RotateCcw size={18} aria-hidden="true" /> Go again
                    </>
                  ) : (
                    <>
                      <Play size={19} aria-hidden="true" fill="currentColor" /> Start
                    </>
                  )}
                </button>
                <button type="button" className="btn btn--on-dark" onClick={resetTimer} aria-label="Reset timer">
                  <RotateCcw size={17} aria-hidden="true" /> Reset
                </button>
                <button
                  type="button"
                  className={cx("btn btn--on-dark focus-noise", noiseOn && "is-on")}
                  onClick={toggleNoise}
                  aria-pressed={noiseOn}
                >
                  {noiseOn ? <Volume2 size={17} aria-hidden="true" /> : <VolumeX size={17} aria-hidden="true" />}
                  {noiseOn ? "Ambient on" : "Ambient off"}
                </button>
              </div>

              <p className="focus-reassure">
                Can&apos;t start? Pick <strong>2 min</strong> above. Stopping early is allowed — no streak to lose.
              </p>
            </>
          ) : (
            <div className="focus-empty">
              <span className="focus-eyebrow">Nothing to focus on yet</span>
              <h3 className="focus-task-title">Capture something first.</h3>
              <p>Add one small task and come back. We&apos;ll keep the screen calm.</p>
              <Link href="/app" className="btn btn--lime">
                Back to Today <ArrowUpRight size={17} aria-hidden="true" />
              </Link>
            </div>
          )}
        </section>

        <aside className="focus-side">
          {task && (
            <section className="card steps-card" aria-labelledby="steps-heading">
              <div className="card-head card-head--tight">
                <div>
                  <p className="eyebrow">Tiny steps</p>
                  <h3 id="steps-heading">Just this one</h3>
                </div>
                <span className="count-bubble">
                  {task.steps.filter((s) => s.done).length}/{task.steps.length}
                </span>
              </div>
              <ul className="focus-step-list">
                {task.steps.map((step, index) => {
                  const active = currentStep?.id === step.id;
                  return (
                    <li key={step.id} className={cx("focus-step", step.done && "is-done", active && "is-current")}>
                      <button
                        type="button"
                        className={cx("task-check task-check--sm", step.done && "is-checked")}
                        onClick={() => void toggleStep(index)}
                        disabled={busyStep !== null}
                        aria-pressed={step.done}
                        aria-label={step.done ? `Mark step done: ${step.text}` : `Mark step not done: ${step.text}`}
                      >
                        {step.done && <Check size={12} strokeWidth={3} aria-hidden="true" />}
                      </button>
                      <span>{step.text}</span>
                    </li>
                  );
                })}
              </ul>
              {task.notes ? <p className="steps-note">{task.notes}</p> : null}
            </section>
          )}

          <section className="card log-card" aria-labelledby="log-heading">
            <div className="card-head card-head--tight">
              <div>
                <p className="eyebrow">Recent</p>
                <h3 id="log-heading">Focus log</h3>
              </div>
            </div>
            {sessions.length > 0 ? (
              <ul className="focus-log">
                {sessions.slice(0, 4).map((session) => {
                  const linked = tasks.find((t) => t.id === session.taskId);
                  return (
                    <li key={session.id}>
                      <span className="log-dot" aria-hidden="true" />
                      <div>
                        <strong>{session.minutes} min</strong>
                        <span>
                          {linked ? linked.title : "Focus session"} · {formatRelativeTime(session.completedAt)}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="side-empty">Your first session will show up here.</p>
            )}
            <p className="log-foot">
              <Clock size={14} aria-hidden="true" /> Sessions save automatically when the timer ends.
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
