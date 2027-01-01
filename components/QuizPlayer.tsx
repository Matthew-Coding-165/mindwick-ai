"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ArrowRight, Check, RotateCcw, Sparkles, TriangleAlert, X } from "lucide-react";
import type { QuizQuestion } from "@/lib/types";

type Status = "idle" | "wrong" | "correct" | "revealed";

export default function QuizPlayer({ questions }: { questions: QuizQuestion[] }) {
  const baseId = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [attempts, setAttempts] = useState(0);
  const [firstTry, setFirstTry] = useState(0);
  const [revealed, setRevealed] = useState(0);
  const [finished, setFinished] = useState(false);

  const total = questions.length;
  const question = questions[index];
  const locked = status === "correct" || status === "revealed";
  const isLast = index === total - 1;

  function resetAll() {
    setIndex(0);
    setSelected(null);
    setStatus("idle");
    setAttempts(0);
    setFirstTry(0);
    setRevealed(0);
    setFinished(false);
    window.setTimeout(() => headingRef.current?.focus(), 60);
  }

  function selectOption(optionIndex: number) {
    if (locked) return;
    setSelected(optionIndex);
    if (status === "wrong") setStatus("idle");
  }

  function checkAnswer() {
    if (selected === null || locked) return;
    if (selected === question.correctIndex) {
      if (attempts === 0) setFirstTry((n) => n + 1);
      setStatus("correct");
      return;
    }
    setAttempts((n) => n + 1);
    setStatus("wrong");
  }

  function showAnswer() {
    if (locked) return;
    setRevealed((n) => n + 1);
    setStatus("revealed");
  }

  function nextQuestion() {
    if (isLast) {
      setFinished(true);
      return;
    }
    setIndex((n) => n + 1);
    setSelected(null);
    setStatus("idle");
    setAttempts(0);
    window.setTimeout(() => headingRef.current?.focus(), 60);
  }

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  if (finished) {
    const pct = total > 0 ? Math.round((firstTry / total) * 100) : 0;
    return (
      <div className="quiz-player quiz-summary" aria-live="polite">
        <span className="quiz-summary-icon" aria-hidden="true">
          <Sparkles size={22} />
        </span>
        <h3>Quiz complete.</h3>
        <p>
          You answered <strong>{firstTry} of {total}</strong> correctly on the first try.
          {revealed > 0 ? ` ${revealed} ${revealed === 1 ? "answer was" : "answers were"} revealed.` : ""}
        </p>
        <div
          className="quiz-progress-track"
          role="progressbar"
          aria-label="First-try score"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
        >
          <span style={{ width: `${pct}%` }} />
        </div>
        <div className="quiz-actions">
          <button type="button" className="btn btn--coral" onClick={resetAll}>
            <RotateCcw size={16} aria-hidden="true" /> Try again
          </button>
        </div>
      </div>
    );
  }

  const optionState = (optionIndex: number): string => {
    if (status === "correct" && optionIndex === question.correctIndex) return "is-correct";
    if (status === "revealed" && optionIndex === question.correctIndex) return "is-correct";
    if (selected === optionIndex && status === "wrong") return "is-wrong";
    if (selected === optionIndex) return "is-selected";
    return "";
  };

  const headingId = `${baseId}-question`;

  return (
    <div className="quiz-player" aria-label="Interactive quiz">
      <div className="quiz-top">
        <span className="quiz-count">
          Question <strong>{index + 1}</strong> of {total}
        </span>
        <div className="quiz-dots" aria-hidden="true">
          {questions.map((item, dotIndex) => (
            <span
              key={item.id}
              className={dotIndex < index ? "is-done" : dotIndex === index ? "is-current" : ""}
            />
          ))}
        </div>
      </div>

      <h3 id={headingId} ref={headingRef} tabIndex={-1} className="quiz-question">
        {question.question}
      </h3>

      <div className="quiz-options" role="group" aria-labelledby={headingId}>
        {question.options.map((option, optionIndex) => (
          <button
            key={option}
            type="button"
            className={`quiz-option ${optionState(optionIndex)}`}
            aria-pressed={selected === optionIndex}
            onClick={() => selectOption(optionIndex)}
            disabled={locked}
          >
            <span className="quiz-option-letter" aria-hidden="true">
              {String.fromCharCode(65 + optionIndex)}
            </span>
            <span className="quiz-option-text">{option}</span>
            {status !== "idle" && status !== "wrong" && optionIndex === question.correctIndex ? (
              <span className="quiz-option-mark quiz-option-mark--ok" aria-hidden="true">
                <Check size={15} strokeWidth={3} />
              </span>
            ) : selected === optionIndex && status === "wrong" ? (
              <span className="quiz-option-mark quiz-option-mark--no" aria-hidden="true">
                <X size={15} strokeWidth={3} />
              </span>
            ) : null}
          </button>
        ))}
      </div>

      <div className="quiz-feedback-wrap" aria-live="polite">
        {status === "wrong" && (
          <p className="quiz-feedback quiz-feedback--wrong" role="status">
            <TriangleAlert size={16} aria-hidden="true" />
            <span>
              Not quite — give it another try. You can choose a different option. No answer is shown yet.
            </span>
          </p>
        )}
        {status === "correct" && (
          <div className="quiz-feedback quiz-feedback--correct" role="status">
            <Check size={17} aria-hidden="true" />
            <div>
              <strong>Correct!</strong>
              {question.explanation ? <p>{question.explanation}</p> : null}
            </div>
          </div>
        )}
        {status === "revealed" && (
          <div className="quiz-feedback quiz-feedback--revealed" role="status">
            <div>
              <strong>
                Answer: {String.fromCharCode(65 + question.correctIndex)}. {question.options[question.correctIndex]}
              </strong>
              {question.explanation ? <p>{question.explanation}</p> : null}
            </div>
          </div>
        )}
      </div>

      <div className="quiz-actions">
        {!locked && (
          <button
            type="button"
            className="btn btn--coral"
            onClick={checkAnswer}
            disabled={selected === null}
          >
            Check answer <ArrowRight size={16} aria-hidden="true" />
          </button>
        )}
        {status === "wrong" && (
          <button type="button" className="btn btn--ghost" onClick={showAnswer}>
            Show answer
          </button>
        )}
        {locked && (
          <button type="button" className="btn btn--ink" onClick={nextQuestion}>
            {isLast ? "See results" : "Next question"} <ArrowRight size={16} aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
