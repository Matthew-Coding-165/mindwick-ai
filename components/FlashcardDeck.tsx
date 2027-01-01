"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, RotateCcw, Shuffle } from "lucide-react";
import type { Flashcard } from "@/lib/types";

export default function FlashcardDeck({ cards }: { cards: Flashcard[] }) {
  const [order, setOrder] = useState<Flashcard[]>(cards);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    setOrder(cards);
    setIndex(0);
    setFlipped(false);
  }, [cards]);

  const card = order[index];
  const total = order.length;
  const progress = total > 0 ? ((index + 1) / total) * 100 : 0;

  function goNext() {
    if (total === 0) return;
    setFlipped(false);
    setIndex((current) => (current + 1) % total);
  }

  function goPrev() {
    if (total === 0) return;
    setFlipped(false);
    setIndex((current) => (current - 1 + total) % total);
  }

  function shuffle() {
    if (total <= 1) return;
    setOrder((current) => {
      const next = [...current];
      for (let i = next.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [next[i], next[j]] = [next[j], next[i]];
      }
      if (next.every((item, idx) => item.id === current[idx].id)) next.push(next.shift() as Flashcard);
      return next;
    });
    setIndex(0);
    setFlipped(false);
  }

  const hints = useMemo(
    () => ["Tap the card to reveal the back.", "Say the answer out loud before flipping.", "Use ← and → to move between cards."],
    [],
  );
  const hint = hints[index % hints.length];

  if (!card) return null;

  return (
    <div className="flashcard-deck" aria-label="Flashcard deck">
      <div className="flashcard-top">
        <span className="flashcard-count">
          Card <strong>{index + 1}</strong> of {total}
        </span>
        <div className="quiz-progress-track" role="progressbar" aria-label="Flashcard progress" aria-valuemin={1} aria-valuemax={total} aria-valuenow={index + 1}>
          <span style={{ width: `${progress}%` }} />
        </div>
      </div>

      <button
        type="button"
        className={`flashcard ${flipped ? "is-flipped" : ""}`}
        onClick={() => setFlipped((value) => !value)}
        aria-label={flipped ? `Answer: ${card.back}. Tap to see the front again.` : `Question: ${card.front}. Tap to reveal the answer.`}
      >
        <span className="flashcard-face-label">{flipped ? "Back" : "Front"}</span>
        <span className="flashcard-face-text">{flipped ? card.back : card.front}</span>
        <span className="flashcard-flip-hint">{flipped ? "Tap to see the front" : "Tap to reveal the answer"}</span>
      </button>

      <p className="flashcard-tip">{hint}</p>

      <div className="flashcard-actions">
        <button type="button" className="btn btn--ghost btn--sm" onClick={goPrev} aria-label="Previous card">
          <ChevronLeft size={16} aria-hidden="true" /> Previous
        </button>
        <button type="button" className="btn btn--ink btn--sm" onClick={() => setFlipped((value) => !value)}>
          {flipped ? "Show front" : "Flip card"}
        </button>
        <button type="button" className="btn btn--coral btn--sm" onClick={goNext} aria-label="Next card">
          Next <ChevronRight size={16} aria-hidden="true" />
        </button>
        <button type="button" className="btn btn--ghost btn--sm" onClick={shuffle} aria-label="Shuffle cards">
          <Shuffle size={15} aria-hidden="true" /> Shuffle
        </button>
        <button
          type="button"
          className="btn btn--ghost btn--sm"
          onClick={() => {
            setFlipped(false);
            setIndex(0);
          }}
          aria-label="Start from the first card"
        >
          <RotateCcw size={14} aria-hidden="true" /> Start over
        </button>
      </div>
    </div>
  );
}
