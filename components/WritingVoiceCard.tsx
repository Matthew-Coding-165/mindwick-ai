"use client";

import { useEffect, useState } from "react";
import { Check, Mic2, RotateCcw, ShieldCheck, Sparkles } from "lucide-react";
import { useApp } from "./AppProvider";
import {
  analyzeWritingVoice,
  clearVoiceProfile,
  readVoiceProfile,
  writeVoiceProfile,
  type WritingVoiceProfile,
} from "@/lib/voice";

/**
 * Learns the student's own writing voice from samples they paste. Analysis is 100%
 * local (no upload) and never uses anyone else's writing.
 */
export default function WritingVoiceCard() {
  const { user, toast } = useApp();
  const [sample, setSample] = useState("");
  const [profile, setProfile] = useState<WritingVoiceProfile | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    setProfile(readVoiceProfile(user.id));
  }, [user.id]);

  function learnVoice() {
    setError("");
    const next = analyzeWritingVoice([sample]);
    if (!next) {
      setError("Paste at least 25 words of your own writing (a paragraph or two) so there's enough to learn from.");
      return;
    }
    writeVoiceProfile(user.id, next);
    setProfile(next);
    window.dispatchEvent(new CustomEvent("mindwick:voice-changed"));
    toast("Writing voice saved on this device. Humanizer rewrites will follow it.", "success");
  }

  function clearVoice() {
    clearVoiceProfile(user.id);
    setProfile(null);
    setSample("");
    setError("");
    window.dispatchEvent(new CustomEvent("mindwick:voice-changed"));
    toast("Writing voice cleared.", "default");
  }

  return (
    <section className="card voice-card" aria-labelledby="voice-card-title">
      <div className="card-head card-head--tight">
        <div>
          <p className="eyebrow">Your writing voice</p>
          <h3 id="voice-card-title">Teach MindWick how you write.</h3>
        </div>
        {profile && (
          <span className="tag tag--green">
            <Check size={13} aria-hidden="true" /> Voice saved
          </span>
        )}
      </div>
      <p className="voice-lede">
        Paste a few paragraphs you wrote yourself — class notes, a journal entry, an email, an old essay. MindWick studies
        your own sentence length, rhythm, favourite words and punctuation, saves a short profile <strong>only on this
        device</strong>, and uses it when Humanizer rewrites your drafts.
      </p>

      <label htmlFor="voice-sample" className="sr-only">
        Your own writing sample
      </label>
      <textarea
        id="voice-sample"
        className="ask-textarea voice-textarea"
        rows={5}
        maxLength={8000}
        placeholder="Paste your own writing here (at least 25 words). Example: a paragraph from your last essay or a message you wrote to a friend…"
        value={sample}
        onChange={(e) => {
          setSample(e.target.value);
          if (error) setError("");
        }}
      />
      <div className="voice-actions">
        <button type="button" className="btn btn--coral btn--sm" onClick={learnVoice} disabled={sample.trim().length < 20}>
          <Sparkles size={15} aria-hidden="true" /> Learn my voice
        </button>
        {profile && (
          <button type="button" className="btn btn--ghost btn--sm" onClick={clearVoice}>
            <RotateCcw size={14} aria-hidden="true" /> Clear voice
          </button>
        )}
        <span className="voice-privacy">
          <ShieldCheck size={14} aria-hidden="true" /> Analysed on this device only · own writing only
        </span>
      </div>

      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}

      {profile && (
        <div className="voice-profile" role="status">
          <div className="voice-profile-head">
            <span className="voice-profile-icon" aria-hidden="true">
              <Mic2 size={17} />
            </span>
            <div>
              <strong>How you write</strong>
              <span>
                {profile.words.toLocaleString()} words · {profile.samples} sample{profile.samples === 1 ? "" : "s"} · avg{" "}
                {profile.avgSentenceWords} words/sentence
              </span>
            </div>
          </div>
          <p className="voice-summary">{profile.summary}</p>
          <div className="voice-stats">
            <span>
              Contractions in <strong>{profile.contractionRate}%</strong> of sentences
            </span>
            {profile.contractionExamples.length > 0 && (
              <span>
                e.g. <strong>{profile.contractionExamples.join(", ")}</strong>
              </span>
            )}
            {profile.topWords.length > 0 && (
              <span>
                Favourite words: <strong>{profile.topWords.join(", ")}</strong>
              </span>
            )}
            <span>
              Sentence length range: <strong>{profile.minSentenceWords}–{profile.maxSentenceWords} words</strong>
            </span>
          </div>
        </div>
      )}
    </section>
  );
}
