import { formatClock, formatMonthDay, formatWeekday } from "./format";
import type {
  ConnectorData,
  ReportedTest,
  SuggestedTask,
  Suggestion,
  SuggestionEvidence,
} from "./types";

/**
 * MindWick's cross-source inference engine.
 *
 * It scans Gmail, Calendar, Docs/Drive and Classroom, pulls out topic keywords,
 * groups matching clues, and turns clusters that look assessment-related into
 * study suggestions. It runs locally with no model call, so it is fast, private
 * and predictable; user-reported tests join the same pipeline.
 */

const STOPWORDS = new Set([
  // General English stopwords
  "about", "above", "after", "again", "against", "also", "and", "any", "are", "around", "because",
  "been", "before", "being", "below", "between", "both", "but", "can", "cant", "come", "could",
  "did", "does", "doing", "down", "during", "each", "few", "for", "from", "further", "had", "has",
  "have", "having", "her", "here", "hers", "herself", "him", "himself", "his", "how", "into",
  "its", "itself", "just", "more", "most", "not", "now", "off", "once", "only", "other", "our",
  "ours", "out", "over", "own", "same", "she", "should", "some", "such", "than", "that", "the",
  "their", "theirs", "them", "then", "there", "these", "they", "this", "those", "through", "too",
  "under", "until", "very", "was", "were", "what", "when", "where", "which", "while", "who",
  "whom", "why", "will", "with", "won", "would", "you", "your", "yours", "one", "two", "three",
  "first", "second", "third", "part", "parts", "make", "sure", "using", "use", "used", "bring",
  "brings", "remember", "focus", "include", "includes", "write", "sentence", "read", "reading",
  "hello", "hi", "thanks", "thank", "please", "attached", "upload", "submit", "submission",
  "online", "correctly", "complete", "incomplete", "compare", "contrast", "explain", "describe",
  "label", "labeling", "diagram", "diagrams", "multiple", "choice", "short", "response",
  // School-generic and assessment words that are not topics
  "test", "tests", "testing", "quiz", "quizzes", "exam", "exams", "assessment", "assessments",
  "study", "studying", "guide", "guides", "review", "reviews", "unit", "units", "slide", "slides",
  "doc", "docs", "document", "documents", "class", "classes", "classroom", "school", "grade",
  "grades", "teacher", "student", "students", "assignment", "assignments", "homework", "due",
  "date", "dates", "week", "weekly", "month", "today", "tomorrow", "tonight", "upcoming", "next",
  "soon", "lesson", "chapter", "page", "pages", "notes", "note", "section", "summary", "template",
  "plan", "planning", "project", "question", "questions", "answer", "answers", "help", "science",
  "biology", "chemistry", "physics", "math", "mathematics", "algebra", "geometry", "english",
  "history", "language", "languages", "spanish", "french", "honors", "room", "period", "lab",
  "laboratory", "report", "reports", "worksheet", "worksheets", "practice", "prep", "prepare",
  "preparation", "session", "sessions", "classwork", "semester", "quarter", "final", "finals",
  "midterm", "midterms", "course", "courses", "google", "gmail", "calendar", "drive", "canvas",
  "remind", "mrs", "mr", "ms", "dr", "sra", "sr", "lunch", "morning", "afternoon", "evening",
  "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday", "january",
  "february", "march", "april", "may", "june", "july", "august", "september", "october",
  "november", "december", "life", "working", "first", "second", "sentence", "three", "four",
  "five", "also", "just", "like", "each", "very", "much", "many", "more", "most", "some", "than",
  "about", "over", "after", "before", "under", "during", "between", "through", "without", "within",
]);

const SHORT_ALLOW = new Set(["dbq", "sat", "act", "ap", "bio", "geo", "cell"]);
const ASSESSMENT_RE = /\b(test|tests|testing|quiz|quizzes|exam|exams|assessment|review|midterm|final)\b/i;

const TOPIC_LABEL: Record<string, string> = {
  animal: "animals",
  quadratic: "quadratic functions",
  cell: "cell division",
  photosynthesis: "photosynthesis",
  triangle: "triangles",
  shakespeare: "Shakespeare",
  juliet: "Romeo and Juliet",
};

type SourceKey = "gmail" | "calendar" | "docs" | "classroom";

interface ScanItem {
  source: SourceKey;
  title: string;
  text: string;
  evidence: SuggestionEvidence;
  date?: string;
  isExam?: boolean;
  titleHasAssessment: boolean;
  tokens: Set<string>;
}

interface Cluster {
  keyword: string;
  items: ScanItem[];
  sources: Set<SourceKey>;
  hasExam: boolean;
  hasAssessment: boolean;
  score: number;
}

function normalizeToken(raw: string): string | null {
  let token = raw.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (token.length < 3) return null;
  if (/^\d+$/.test(token)) return null;
  if (token.endsWith("ies") && token.length > 4) token = `${token.slice(0, -3)}y`;
  else if (token.endsWith("ses") && token.length > 4) token = token.slice(0, -2);
  else if (token.endsWith("s") && !token.endsWith("ss") && token.length > 3) token = token.slice(0, -1);
  if (STOPWORDS.has(token)) return null;
  if (token.length < 4 && !SHORT_ALLOW.has(token)) return null;
  return token;
}

function tokenize(text: string): Set<string> {
  const set = new Set<string>();
  for (const raw of text.split(/\s+/)) {
    const token = normalizeToken(raw);
    if (token) set.add(token);
  }
  return set;
}

function trimDetail(text: string, max = 170): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max - 1).trim()}…` : clean;
}

function subjectForCluster(items: ScanItem[], explicit?: string): string {
  if (explicit) return explicit;
  const all = items.map((i) => i.text.toLowerCase()).join(" ");
  const scores: Record<string, number> = {
    Math: (all.match(/\b(algebra|quadratic|equation|geometry|triangle|fraction|graph|slope|theorem|factor|polynomial)\b/g) ?? []).length,
    Science: (all.match(/\b(animal|cell|biology|photosynthesis|ecosystem|species|chemistry|physics|organism|metamorphosis|vertebrate|plant|genetic|trait)\b/g) ?? []).length,
    English: (all.match(/\b(essay|shakespeare|juliet|novel|poem|reading|vocabulary|grammar|thesis|passage)\b/g) ?? []).length,
    History: (all.match(/\b(history|dbq|revolution|war|treaty|industrialization|document|empire|civilization)\b/g) ?? []).length,
    Languages: (all.match(/\b(spanish|french|latin|german|conjugation|vocab|vocabulary|verb)\b/g) ?? []).length,
  };
  const ranked = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  return ranked[0][1] > 0 ? ranked[0][0] : "Other";
}

function listeningSources(sources: Set<SourceKey>): string {
  const labels: Record<SourceKey, string> = {
    gmail: "Gmail",
    calendar: "Calendar",
    docs: "Docs",
    classroom: "Classroom",
  };
  const order: SourceKey[] = ["gmail", "docs", "calendar", "classroom"];
  const present = order.filter((s) => sources.has(s)).map((s) => labels[s]);
  if (present.length <= 1) return present[0] ?? "";
  if (present.length === 2) return `${present[0]} and ${present[1]}`;
  return `${present.slice(0, -1).join(", ")} and ${present[present.length - 1]}`;
}

export function likelyTestShape(subject: string, topic: string): string[] {
  switch (subject) {
    case "Math":
      return [
        `Core procedure problems on ${topic}`,
        "One word problem using the same method",
        "Show or explain your reasoning",
        "A trap question built on one common mistake",
      ];
    case "Science":
      return [
        `Key vocabulary and definitions for ${topic}`,
        "Diagram labeling or classification",
        "Short-answer explanation of a process",
        "One application question using a real example",
      ];
    case "English":
      return [
        "A close-reading passage",
        "Short-answer analysis with evidence",
        "One paragraph written response",
        "Vocabulary or grammar check",
      ];
    case "History":
      return [
        "Key terms and chronology",
        "One or two document-based questions",
        "A thesis or argument paragraph",
        "Cause-and-effect short answers",
      ];
    case "Languages":
      return [
        "Vocabulary recall",
        "Verb conjugation or sentence completion",
        "Reading comprehension",
        "A short writing prompt",
      ];
    default:
      return [
        `Key vocabulary for ${topic}`,
        "Short-answer questions",
        "One application task",
        "Review of recent classwork",
      ];
  }
}

export function suggestedPrepTasks(subject: string, topic: string): SuggestedTask[] {
  const subjectName = subject === "Other" ? "" : `${subject} `;
  switch (subject) {
    case "Math":
      return [
        { title: `Redo 5 ${topic} problems from notes`, minutes: 20, needsHandIn: false },
        { title: `Write the ${topic} steps from memory`, minutes: 15, needsHandIn: false },
        { title: `Self-quiz: ${topic} mixed practice`, minutes: 20, needsHandIn: false },
      ];
    case "Science":
      return [
        { title: `Make a 1-page ${topic} cheat sheet`, minutes: 20, needsHandIn: false },
        { title: `Self-quiz: ${topic} vocabulary`, minutes: 15, needsHandIn: false },
        { title: `Practice the diagram and classification questions`, minutes: 20, needsHandIn: false },
      ];
    case "English":
      return [
        { title: `Annotate one key passage for ${topic}`, minutes: 20, needsHandIn: false },
        { title: `Draft a thesis and two pieces of evidence`, minutes: 20, needsHandIn: false },
        { title: `Self-quiz: ${topic} terms and quotes`, minutes: 15, needsHandIn: false },
      ];
    case "History":
      return [
        { title: `Make a ${topic} timeline and term sheet`, minutes: 20, needsHandIn: false },
        { title: `Outline one DBQ paragraph with evidence`, minutes: 20, needsHandIn: false },
        { title: `Self-quiz: ${topic} key terms`, minutes: 15, needsHandIn: false },
      ];
    case "Languages":
      return [
        { title: `Cover and recall ${topic} vocabulary`, minutes: 15, needsHandIn: false },
        { title: `Write 5 sentences using ${topic}`, minutes: 15, needsHandIn: false },
        { title: `Self-quiz: ${topic} mixed recall`, minutes: 15, needsHandIn: false },
      ];
    default:
      return [
        { title: `Make a ${topic} one-pager`, minutes: 20, needsHandIn: false },
        { title: `Self-quiz: ${topic} key ideas`, minutes: 15, needsHandIn: false },
        { title: `${subjectName}practice: 5 ${topic} questions`, minutes: 20, needsHandIn: false },
      ];
  }
}

function buildScanItems(connectors: ConnectorData): ScanItem[] {
  const items: ScanItem[] = [];

  for (const mail of connectors.gmail.items) {
    const text = `${mail.subject} ${mail.snippet}`;
    items.push({
      source: "gmail",
      title: mail.subject,
      text,
      date: mail.receivedAt,
      titleHasAssessment: ASSESSMENT_RE.test(mail.subject),
      tokens: tokenize(`${mail.subject} ${mail.snippet}`),
      evidence: {
        source: "gmail",
        label: `Email · ${mail.from}`,
        detail: `${trimDetail(mail.subject, 70)} — ${trimDetail(mail.snippet, 130)}`,
        date: mail.receivedAt,
      },
    });
  }

  for (const event of connectors.calendar.items) {
    const start = new Date(event.start);
    const isExam = event.kind === "exam";
    const text = `${event.title} ${event.location ?? ""}`;
    items.push({
      source: "calendar",
      title: event.title,
      text,
      date: event.start,
      isExam,
      titleHasAssessment: isExam || ASSESSMENT_RE.test(event.title),
      tokens: tokenize(event.title),
      evidence: {
        source: "calendar",
        label: isExam ? "Calendar · Exam event" : "Calendar",
        detail: `${event.title} · ${formatWeekday(start)} ${formatMonthDay(start)}, ${formatClock(start)}${event.location ? ` · ${event.location}` : ""}`,
        date: event.start,
      },
    });
  }

  for (const doc of connectors.docs.items) {
    const text = `${doc.title} ${doc.summary} ${doc.excerpt ?? ""}`;
    const label =
      doc.kind === "Slides"
        ? "Google Slides"
        : doc.kind === "Sheet"
          ? "Google Sheets"
          : doc.kind === "PDF"
            ? "PDF · Drive"
            : "Google Docs";
    items.push({
      source: "docs",
      title: doc.title,
      text,
      date: doc.editedAt,
      titleHasAssessment: ASSESSMENT_RE.test(doc.title),
      // A broad planning doc (e.g. a semester study plan) should not enroll every topic it mentions.
      tokens: tokenize(`${doc.title} ${doc.summary}`),
      evidence: {
        source: "docs",
        label: `${label}${doc.owner ? ` · ${doc.owner}` : ""}`,
        detail: `${doc.title}${doc.summary ? ` — ${trimDetail(doc.summary, 100)}` : ""}`,
        date: doc.editedAt,
        docKind: doc.kind,
      },
    });
  }

  for (const course of connectors.classroom.courses) {
    for (const assignment of course.assignments) {
      const text = assignment.title;
      items.push({
        source: "classroom",
        title: assignment.title,
        text,
        date: assignment.dueAt ?? undefined,
        titleHasAssessment: ASSESSMENT_RE.test(assignment.title),
        tokens: tokenize(assignment.title),
        evidence: {
          source: "classroom",
          label: `Google Classroom · ${course.name}`,
          detail: `${assignment.title}${assignment.dueAt ? ` · due ${formatMonthDay(new Date(assignment.dueAt))}` : ""}`,
          date: assignment.dueAt ?? undefined,
        },
      });
    }
  }

  return items;
}

function findClusters(items: ScanItem[]): Cluster[] {
  const index = new Map<string, Set<number>>();
  items.forEach((item, i) => {
    for (const token of item.tokens) {
      let bucket = index.get(token);
      if (!bucket) {
        bucket = new Set<number>();
        index.set(token, bucket);
      }
      bucket.add(i);
    }
  });

  const candidates: Cluster[] = [];
  for (const [keyword, itemIdx] of index) {
    const clusterItems = Array.from(itemIdx).map((i) => items[i]);
    const sources = new Set<SourceKey>(clusterItems.map((i) => i.source));
    if (clusterItems.length < 2 || sources.size < 2) continue;
    const hasExam = clusterItems.some((i) => i.isExam);
    // Require explicit assessment language in a title/exam event, not just a stray body mention.
    const hasAssessment = hasExam || clusterItems.some((i) => i.titleHasAssessment);
    if (!hasAssessment) continue;
    const score =
      sources.size * 12 +
      clusterItems.length * 3 +
      (hasExam ? 6 : 0) +
      Math.min(keyword.length, 10) * 0.1;
    candidates.push({ keyword, items: clusterItems, sources, hasExam, hasAssessment, score });
  }

  // Keep the best-scoring keyword for overlapping clusters (same source item set).
  candidates.sort((a, b) => b.score - a.score);
  const kept: Cluster[] = [];
  for (const candidate of candidates) {
    const duplicate = kept.some((k) => {
      const overlap = candidate.items.filter((i) => k.items.includes(i)).length;
      return overlap >= Math.min(2, candidate.items.length) && overlap / candidate.items.length >= 0.6;
    });
    if (!duplicate) kept.push(candidate);
    if (kept.length >= 4) break;
  }
  return kept;
}

function earliestExam(items: ScanItem[], now: Date): string | null {
  const future = (iso?: string) => Boolean(iso && new Date(iso).getTime() > now.getTime() - 3_600_000);
  const examEvents = items
    .filter((i) => i.isExam && future(i.date))
    .map((i) => i.date as string)
    .sort();
  if (examEvents.length > 0) return examEvents[0];
  // No exam event on the calendar: fall back to a Classroom quiz/test/review due date,
  // never an ordinary homework due date.
  const classAssessments = items
    .filter((i) => i.source === "classroom" && i.titleHasAssessment && i.date && new Date(i.date).getTime() > now.getTime())
    .map((i) => i.date as string)
    .sort();
  return classAssessments[0] ?? null;
}

function buildClusterSuggestion(cluster: Cluster, items: ScanItem[], now: Date): Suggestion {
  const topic = TOPIC_LABEL[cluster.keyword] ?? cluster.keyword;
  const subject = subjectForCluster(cluster.items);
  const hasQuiz = cluster.items.some((i) => /\bquiz\b/i.test(`${i.title} ${i.text}`));
  const hasTest = cluster.items.some((i) => /\btest\b/i.test(`${i.title} ${i.text}`)) || cluster.items.some((i) => i.isExam && /test/i.test(i.title));
  const assessment = hasQuiz && !hasTest ? "quiz" : "test";
  const testDate = earliestExam(cluster.items, now);

  const sourceCounts: Record<SourceKey, number> = { gmail: 0, docs: 0, calendar: 0, classroom: 0 };
  for (const item of cluster.items) sourceCounts[item.source] += 1;
  const countLabel = (sources: SourceKey) => {
    const n = sources;
    const itemsCount = sourceCounts[n];
    const labels: Record<SourceKey, [string, string]> = {
      gmail: ["email", "emails"],
      docs: ["study doc", "study docs"],
      calendar: ["calendar exam", "calendar exams"],
      classroom: ["Classroom item", "Classroom items"],
    };
    return `${itemsCount} ${labels[n][itemsCount === 1 ? 0 : 1]}`;
  };
  const parts: string[] = [];
  if (sourceCounts.gmail) parts.push(countLabel("gmail"));
  if (sourceCounts.docs) parts.push(countLabel("docs"));
  if (sourceCounts.calendar) parts.push(countLabel("calendar"));
  if (sourceCounts.classroom) parts.push(countLabel("classroom"));
  const summary = `MindWick found ${parts.join(", ")} that all point to the same ${topic} ${assessment}. This test isn't in your planner yet — MindWick inferred it from your connected school tools.`;

  const evidence = cluster.items
    .slice()
    .sort((a, b) => {
      if (a.isExam !== b.isExam) return a.isExam ? -1 : 1;
      return (b.date ?? "").localeCompare(a.date ?? "");
    })
    .slice(0, 6)
    .map((i) => i.evidence);

  const confidence: Suggestion["confidence"] =
    cluster.sources.size >= 3 && (cluster.hasExam || evidence.length >= 4) ? "high" : "medium";

  return {
    id: `cluster-${cluster.keyword}`,
    kind: "upcoming_test",
    basis: "connected",
    title: `MindWick assumes you have an upcoming ${subject} ${assessment} on ${topic}`,
    subject,
    topic,
    testDate,
    confidence,
    summary,
    testShape: likelyTestShape(subject, topic),
    evidence,
    suggestedTasks: suggestedPrepTasks(subject, topic),
  };
}

function labelForReport(report: ReportedTest): string {
  const bits = [report.grade, report.school].filter(Boolean);
  return `You told MindWick${bits.length ? ` · ${bits.join(" · ")}` : ""}`;
}

function mergeReports(base: Suggestion[], reports: ReportedTest[], now: Date): Suggestion[] {
  const suggestions = base.map((s) => ({ ...s, evidence: [...s.evidence] }));
  for (const report of reports.slice().sort((a, b) => a.createdAt.localeCompare(b.createdAt))) {
    const reportTokens = tokenize(`${report.topic} ${report.subject} ${report.notes ?? ""}`);
    const matches = suggestions.find((s) => {
      const sTokens = tokenize(`${s.topic} ${s.title}`);
      return Array.from(reportTokens).some((t) => sTokens.has(t));
    });
    const date = report.testDate && !Number.isNaN(new Date(report.testDate).getTime()) ? report.testDate : null;

    if (matches) {
      matches.basis = "both";
      matches.reportedTestId = report.id;
      matches.school = report.school;
      matches.grade = report.grade;
      matches.notes = report.notes;
      if (date) matches.testDate = date;
      if (report.subject && report.subject !== "Other") matches.subject = report.subject;
      if (report.topic.trim()) {
        const cleanTopic = report.topic.trim();
        const lower = cleanTopic.toLowerCase();
        matches.topic = lower;
        const assessmentWord = /\bquiz\b/i.test(matches.title) ? "quiz" : "test";
        matches.title = `MindWick assumes you have an upcoming ${matches.subject} ${assessmentWord} on ${lower}`;
      }
      matches.summary = `${matches.summary} You confirmed it for ${report.grade} at ${report.school}.`;
      matches.evidence = [
        {
          source: "user",
          label: labelForReport(report),
          detail: report.notes?.trim()
            ? trimDetail(report.notes, 180)
            : `Confirmed a ${report.subject} test on ${report.topic}.`,
          date: report.testDate ?? undefined,
        },
        ...matches.evidence,
      ];
      matches.testShape = likelyTestShape(matches.subject, matches.topic);
      matches.suggestedTasks = suggestedPrepTasks(matches.subject, matches.topic);
      matches.confidence = "high";
      continue;
    }

    const subject = report.subject || "Other";
    const topic = report.topic.trim().toLowerCase();
    const isQuiz = /\bquiz\b/i.test(topic);
    const assessment = isQuiz ? "quiz" : "test";
    suggestions.push({
      id: `report-${report.id}`,
      kind: "user_test",
      basis: "reported",
      title: `Upcoming ${subject} ${assessment} on ${cleanReportTopic(topic)}`,
      subject,
      topic: cleanReportTopic(topic),
      testDate: date,
      confidence: report.testDate && report.notes?.trim() ? "high" : "medium",
      summary: `You told MindWick about a ${subject} ${assessment} on ${cleanReportTopic(topic)} for ${report.grade} at ${report.school}. MindWick built a likely test shape and a 3-step prep plan from that context — confirm the details with your teacher.`,
      testShape: likelyTestShape(subject, cleanReportTopic(topic)),
      evidence: [
        {
          source: "user",
          label: labelForReport(report),
          detail: report.notes?.trim()
            ? trimDetail(report.notes, 180)
            : `Reported a ${subject} ${assessment} on ${report.topic}.`,
          date: report.testDate ?? undefined,
        },
      ],
      suggestedTasks: suggestedPrepTasks(subject, cleanReportTopic(topic)),
      school: report.school,
      grade: report.grade,
      notes: report.notes,
      reportedTestId: report.id,
    });
  }

  const confidenceRank: Record<Suggestion["confidence"], number> = { high: 3, medium: 2, low: 1 };
  return suggestions.sort((a, b) => {
    const c = confidenceRank[b.confidence] - confidenceRank[a.confidence];
    if (c !== 0) return c;
    if (a.testDate && b.testDate) return a.testDate.localeCompare(b.testDate);
    if (a.testDate) return -1;
    if (b.testDate) return 1;
    return b.evidence.length - a.evidence.length;
  });
}

function cleanReportTopic(topic: string): string {
  return topic
    .trim()
    .replace(/^(a|an|the)\s+/i, "")
    .replace(/\b(unit\s+\d+|test|quiz|exam|assessment)\b/gi, "")
    .replace(/^(on|about|over|in|of)\s+/i, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export interface SuggestionScanStats {
  emails: number;
  events: number;
  docs: number;
  assignments: number;
}

export function buildSuggestions(
  connectors: ConnectorData,
  reports: ReportedTest[],
  now: Date = new Date(),
): { suggestions: Suggestion[]; scanned: SuggestionScanStats } {
  const items = buildScanItems(connectors);
  const clusters = findClusters(items);
  const base = clusters.map((cluster) => buildClusterSuggestion(cluster, items, now));
  const suggestions = mergeReports(base, reports, now);
  return {
    suggestions,
    scanned: {
      emails: connectors.gmail.items.length,
      events: connectors.calendar.items.length,
      docs: connectors.docs.items.length,
      assignments: connectors.classroom.courses.reduce((n, c) => n + c.assignments.length, 0),
    },
  };
}
