export interface WritingVoiceProfile {
  samples: number;
  words: number;
  avgSentenceWords: number;
  minSentenceWords: number;
  maxSentenceWords: number;
  avgParagraphWords: number;
  contractionRate: number;
  contractionExamples: string[];
  topWords: string[];
  starters: string[];
  punctuation: string[];
  summary: string;
  updatedAt: number;
}

export const VOICE_STORAGE_PREFIX = "mindwick_voice_v1:";

const STOP_WORDS = new Set([
  "about","after","again","all","also","and","any","are","aren't","because","been","before","being","between","both",
  "but","can","can't","could","couldn't","did","didn't","does","doesn't","doing","don't","down","during","each","few",
  "for","from","further","had","hadn't","has","hasn't","have","haven't","having","her","here","hers","herself","him",
  "himself","his","how","i'd","i'll","i'm","i've","into","isn't","it's","its","itself","just","let's","like","more",
  "most","much","mustn't","myself","not","now","of","off","on","once","only","other","ought","our","ours","ourselves",
  "out","over","own","same","shan't","she'd","she'll","she's","should","shouldn't","so","some","such","than","that",
  "that's","the","their","theirs","them","themselves","then","there","there's","these","they","they'd","they'll",
  "they're","they've","this","those","through","too","under","until","very","was","wasn't","we'd","we'll","we're",
  "we've","were","weren't","what","what's","when","where","which","while","who","whom","why","will","with","won't",
  "would","wouldn't","you'd","you'll","you're","you've","your","yours","yourself","yourselves","really","think","thing",
  "things","make","made","want","wants","wanted","know","knows","knew","going","got","get","gets","also","even","still",
  "back","way","lot","lots","use","used","using","one","two","first","second","many","every","well","said","says",
]);

function safeWords(value: string): string[] {
  return value.match(/[A-Za-z0-9]+(?:['’\-][A-Za-z0-9]+)*/g) ?? [];
}

function topCounts(items: string[], limit: number): Array<[string, number]> {
  const counts = new Map<string, number>();
  for (const item of items) counts.set(item, (counts.get(item) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, limit);
}

/**
 * Analyses ONLY the student's own writing samples on this device. Nothing is uploaded —
 * the resulting short profile is stored in localStorage and can be cleared at any time.
 */
export function analyzeWritingVoice(rawSamples: string[]): WritingVoiceProfile | null {
  const samples = rawSamples.map((s) => s.trim()).filter((s) => s.length >= 20);
  const combined = samples.join("\n\n");
  const words = safeWords(combined).map((w) => w.toLowerCase());
  if (words.length < 25) return null;

  const sentences = combined
    .replace(/\n+/g, " ")
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => safeWords(s).length > 0);
  const sentenceLengths = sentences.map((s) => safeWords(s).length).filter((n) => n > 0);
  const avgSentenceWords = Math.round(sentenceLengths.reduce((a, b) => a + b, 0) / Math.max(1, sentenceLengths.length));
  const minSentenceWords = Math.min(...sentenceLengths);
  const maxSentenceWords = Math.max(...sentenceLengths);

  const paragraphs = combined.split(/\n\s*\n/).map((p) => safeWords(p).length).filter((n) => n > 0);
  const avgParagraphWords = Math.round(paragraphs.reduce((a, b) => a + b, 0) / Math.max(1, paragraphs.length));

  const contractionRegex =
    /\b(?:i['’]m|i['’]ve|i['’]ll|i['’]d|don['’]t|doesn['’]t|didn['’]t|can['’]t|won['’]t|wouldn['’]t|couldn['’]t|shouldn['’]t|isn['’]t|aren['’]t|wasn['’]t|weren['’]t|haven['’]t|hasn['’]t|hadn['’]t|it['’]s|that['’]s|there['’]s|they['’]re|we['’]re|you['’]re|you['’]ve|we['’]ve|they['’]ve|let['’]s|he['’]s|she['’]s)\b/gi;
  const contractions = combined.match(contractionRegex) ?? [];
  const contractionRate = Math.round((contractions.length / Math.max(1, sentences.length)) * 100);
  const contractionExamples = [...new Set(contractions.map((c) => c.toLowerCase()))].slice(0, 5);

  const contentWords = words.filter((w) => w.length >= 4 && !STOP_WORDS.has(w));
  const topWords = topCounts(contentWords, 6).map(([word]) => word);
  const starters = topCounts(
    sentences
      .map((s) => safeWords(s)[0]?.toLowerCase() ?? "")
      .filter((w) => w.length > 0),
    3,
  ).map(([word]) => word);

  const punctuation: string[] = [];
  if ((combined.match(/—| - /g) ?? []).length >= 2) punctuation.push("dashes");
  if ((combined.match(/\(/g) ?? []).length >= 2) punctuation.push("parentheses");
  if ((combined.match(/;/g) ?? []).length >= 1) punctuation.push("semicolons");
  if ((combined.match(/:/g) ?? []).length >= 2) punctuation.push("colons");
  if ((combined.match(/!{1,}/g) ?? []).length >= 2) punctuation.push("exclamation marks");
  if ((combined.match(/\.\.\.|…/g) ?? []).length >= 2) punctuation.push("ellipses");
  if ((combined.match(/\?/g) ?? []).length >= 2) punctuation.push("questions");

  const lengthWord =
    avgSentenceWords <= 10 ? "short, punchy sentences" : avgSentenceWords <= 17 ? "medium-length sentences" : "long, flowing sentences";
  const contractionWord =
    contractionRate >= 50
      ? "uses contractions often"
      : contractionRate >= 15
        ? "uses some contractions"
        : "usually writes without contractions";
  const starterText = starters.length > 0 ? `often opens sentences with “${starters.join('”, “')}”` : "sentence openings vary";
  const punctuationText = punctuation.length > 0 ? `likes ${punctuation.join(", ")}` : "keeps punctuation simple";
  const wordText = topWords.length > 0 ? `favourite words: ${topWords.join(", ")}` : "vocabulary is varied";

  const summary = `${lengthWord[0].toUpperCase()}${lengthWord.slice(1)} (about ${avgSentenceWords} words each), ${contractionWord}, ${starterText}, ${punctuationText}. Top words: ${wordText}.`;

  return {
    samples: samples.length,
    words: words.length,
    avgSentenceWords,
    minSentenceWords,
    maxSentenceWords,
    avgParagraphWords,
    contractionRate,
    contractionExamples,
    topWords,
    starters,
    punctuation,
    summary,
    updatedAt: Date.now(),
  };
}

export function voiceStorageKey(userId: string): string {
  return `${VOICE_STORAGE_PREFIX}${userId}`;
}

export function readVoiceProfile(userId: string): WritingVoiceProfile | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(voiceStorageKey(userId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<WritingVoiceProfile>;
    if (typeof parsed.summary !== "string" || !parsed.summary) return null;
    return parsed as WritingVoiceProfile;
  } catch {
    return null;
  }
}

export function writeVoiceProfile(userId: string, profile: WritingVoiceProfile): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(voiceStorageKey(userId), JSON.stringify(profile));
  } catch {
    // ignore storage failures (private mode/full)
  }
}

export function clearVoiceProfile(userId: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(voiceStorageKey(userId));
  } catch {
    // ignore
  }
}

/** Short style note sent with a humanizer request (only when the user opted in by saving samples). */
export function voicePromptNote(profile: WritingVoiceProfile | null): string {
  if (!profile) return "";
  return `Match the student's own writing voice where natural (do not invent facts): ${profile.summary}`.slice(0, 600);
}
