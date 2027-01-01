"use client";

import { useEffect, useId, useState } from "react";
import { Sparkles } from "lucide-react";
import Modal from "./Modal";
import { useApp } from "./AppProvider";
import { ApiError, api } from "@/lib/client";
import { SUBJECTS, addMinutes, localInputValue } from "@/lib/format";
import type { Task, TaskSource } from "@/lib/types";

export interface CaptureDefaults {
  title?: string;
  subject?: string;
  minutes?: number;
  dueAt?: string | null | undefined;
  needsHandIn?: boolean;
  source?: TaskSource;
  sourceLabel?: string;
  notes?: string;
}

const MINUTE_OPTIONS = [10, 15, 25, 45, 60];
const SUBJECT_OPTIONS: string[] = [...SUBJECTS];

export default function QuickCapture({
  open,
  onClose,
  defaults,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  defaults?: CaptureDefaults;
  onCreated?: (task: Task) => void;
}) {
  const { toast } = useApp();
  const fieldId = useId();
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("Other");
  const [minutes, setMinutes] = useState(25);
  const [dueLocal, setDueLocal] = useState("");
  const [needsHandIn, setNeedsHandIn] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const dTitle = defaults?.title;
  const dSubject = defaults?.subject;
  const dMinutes = defaults?.minutes;
  const dDue = defaults?.dueAt;
  const dHandIn = defaults?.needsHandIn;
  const dSourceLabel = defaults?.sourceLabel;

  useEffect(() => {
    if (!open) return;
    const nextDue = dDue === undefined ? addMinutes(new Date(), 120) : dDue ? new Date(dDue) : null;
    setTitle(dTitle ?? "");
    setSubject(dSubject && SUBJECT_OPTIONS.includes(dSubject) ? dSubject : dSubject || "Other");
    setMinutes(dMinutes ?? 25);
    setDueLocal(nextDue ? localInputValue(nextDue) : "");
    setNeedsHandIn(dHandIn ?? true);
    setError("");
    setBusy(false);
  }, [open, dTitle, dSubject, dMinutes, dDue, dHandIn, dSourceLabel]);

  const usableSubjects = SUBJECT_OPTIONS.includes(subject) ? SUBJECT_OPTIONS : [...SUBJECT_OPTIONS, subject];

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!title.trim()) {
      setError("Give this task a short name first.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const dueAt = dueLocal ? new Date(dueLocal).toISOString() : null;
      const { task } = await api<{ task: Task }>("/api/tasks", {
        method: "POST",
        body: JSON.stringify({
          title: title.trim(),
          subject,
          minutes,
          dueAt,
          needsHandIn,
          source: defaults?.source ?? "manual",
          sourceLabel: defaults?.sourceLabel,
          notes: defaults?.notes,
        }),
      });
      onCreated?.(task);
      toast("Added to your plan. MindWick broke it into steps.", "success");
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't add that task. Try again.");
      setBusy(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Capture something" size="md">
      <form className="capture-form" onSubmit={submit}>
        <div className="field">
          <label htmlFor={`${fieldId}-title`}>What&apos;s due?</label>
          <input
            id={`${fieldId}-title`}
            className="input"
            type="text"
            placeholder="e.g. Chapter 8 problems 1–12"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={140}
            autoComplete="off"
            required
          />
        </div>

        <div className="field">
          <span className="field-label" id={`${fieldId}-subject`}>
            Subject
          </span>
          <div className="chip-row" role="group" aria-labelledby={`${fieldId}-subject`}>
            {usableSubjects.map((s) => (
              <button
                key={s}
                type="button"
                className={`filter-chip${subject === s ? " is-active" : ""}`}
                aria-pressed={subject === s}
                onClick={() => setSubject(s)}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <div className="field-grid">
          <div className="field">
            <label htmlFor={`${fieldId}-due`}>Due</label>
            <input
              id={`${fieldId}-due`}
              className="input"
              type="datetime-local"
              value={dueLocal}
              onChange={(e) => setDueLocal(e.target.value)}
            />
            <button type="button" className="text-btn" onClick={() => setDueLocal("")}>
              No date yet
            </button>
          </div>
          <div className="field">
            <label htmlFor={`${fieldId}-minutes`}>Estimate</label>
            <div className="minutes-row">
              <input
                id={`${fieldId}-minutes`}
                className="input input--minutes"
                type="number"
                min={5}
                max={180}
                step={5}
                value={minutes}
                onChange={(e) => setMinutes(Math.max(5, Math.min(180, Number(e.target.value) || 25)))}
                aria-label="Estimated minutes"
              />
              <span className="field-suffix">min</span>
            </div>
            <div className="chip-row chip-row--tight">
              {MINUTE_OPTIONS.map((m) => (
                <button
                  key={m}
                  type="button"
                  className={`filter-chip filter-chip--sm${minutes === m ? " is-active" : ""}`}
                  aria-pressed={minutes === m}
                  onClick={() => setMinutes(m)}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
        </div>

        <label className="check-line">
          <input
            type="checkbox"
            checked={needsHandIn}
            onChange={(e) => setNeedsHandIn(e.target.checked)}
          />
          <span>This needs to be turned in or submitted</span>
        </label>

        <p className="capture-note">
          <Sparkles size={15} aria-hidden="true" />
          MindWick will turn this into 3–5 tiny steps, starting with a two-minute first move.
        </p>

        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}

        <div className="modal-actions">
          <button type="button" className="btn btn--ghost" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className="btn btn--coral" disabled={busy}>
            {busy ? "Adding…" : "Add to my plan"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
