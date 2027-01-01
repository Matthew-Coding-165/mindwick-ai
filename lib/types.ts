export type Plan = "free" | "plus";
export type BillingInterval = "monthly" | "yearly";
export type AgeMode = "together" | "copilot" | "solo";
export type TaskStatus = "todo" | "done" | "handed_in";
export type TaskSource = "manual" | "gmail" | "calendar" | "docs" | "classroom";
export type StudyMode = "explain" | "steps" | "quiz" | "flashcards";
export type AiSource = "live" | "demo";
export type HumanizeTone = "natural" | "casual" | "concise";

export interface Step {
  id: string;
  text: string;
  done: boolean;
}

export interface Task {
  id: string;
  userId: string;
  title: string;
  subject: string;
  dueAt: string | null;
  minutes: number;
  steps: Step[];
  status: TaskStatus;
  source: TaskSource;
  sourceLabel?: string;
  needsHandIn: boolean;
  notes?: string;
  createdAt: string;
  statusChangedAt?: string;
}

export interface FocusSession {
  id: string;
  userId: string;
  taskId: string | null;
  minutes: number;
  completedAt: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
}

export interface Flashcard {
  id: string;
  front: string;
  back: string;
}

export interface StudySession {
  id: string;
  userId: string;
  mode: StudyMode;
  subject: string;
  question: string;
  answer: string;
  source: AiSource;
  createdAt: string;
  hasImage?: boolean;
  /** Structured multiple-choice quiz for an interactive UI (never shows the answer key upfront). */
  quiz?: QuizQuestion[];
  /** Structured flashcards for an interactive flip-card deck. */
  flashcards?: Flashcard[];
}

export interface GoogleTokens {
  accessToken: string;
  refreshToken?: string;
  expiresAt: number;
  scope?: string;
}

export interface ConnectedAppTokens {
  accessToken: string;
  refreshToken?: string;
  expiresAt: number;
  scope?: string;
}

export interface MicrosoftAccount {
  email?: string;
  name?: string;
  tokens: ConnectedAppTokens;
  connectedAt: string;
}

export interface SchoologyAccount {
  name?: string;
  email?: string;
  accessToken: string;
  accessTokenSecret: string;
  connectedAt: string;
}

export interface CanvasAccount {
  baseUrl: string;
  name?: string;
  email?: string;
  token: string;
  connectedAt: string;
}

export interface MoodleAccount {
  baseUrl: string;
  name?: string;
  email?: string;
  token: string;
  connectedAt: string;
}

export interface GoogleAccount {
  email: string;
  name?: string;
  picture?: string;
  tokens: GoogleTokens;
}

export interface User {
  id: string;
  name: string;
  email: string;
  grade: string;
  school?: string;
  mode: AgeMode;
  plan: Plan;
  planInterval?: BillingInterval;
  planStartedAt?: string;
  planRenewsAt?: string;
  /** When the 1-day free trial ends and the first charge happens, if the user is still trialing. */
  planTrialEndsAt?: string;
  /** Server-only: when the 8-hour reminder email was sent. */
  trialReminderSentAt?: string;
  stripeCustomerId?: string;
  aiUsesDate: string;
  aiUsesCount: number;
  humanizeUsesDate?: string;
  humanizeUsesCount?: number;
  google?: GoogleAccount;
  microsoft?: MicrosoftAccount;
  schoology?: SchoologyAccount;
  canvas?: CanvasAccount;
  moodle?: MoodleAccount;
  isDemo: boolean;
  createdAt: string;
}

export interface UserPublic {
  id: string;
  name: string;
  email: string;
  grade: string;
  school?: string;
  mode: AgeMode;
  plan: Plan;
  planInterval?: BillingInterval;
  planStartedAt?: string;
  planRenewsAt?: string;
  /** When the 1-day free trial ends and the first charge happens, if the user is still trialing. */
  planTrialEndsAt?: string;
  /** Server-only: when the 8-hour reminder email was sent. */
  trialReminderSentAt?: string;
  stripeCustomerId?: string;
  aiUsesDate: string;
  aiUsesCount: number;
  humanizeUsesDate?: string;
  humanizeUsesCount?: number;
  isDemo: boolean;
  googleConnected: boolean;
  googleEmail?: string;
  microsoftConnected: boolean;
  microsoftEmail?: string;
  schoologyConnected: boolean;
  schoologyName?: string;
  canvasConnected: boolean;
  canvasLabel?: string;
  moodleConnected: boolean;
  moodleLabel?: string;
}

export interface GmailSuggestion {
  title: string;
  subject: string;
  minutes: number;
  needsHandIn?: boolean;
}

export interface GmailItem {
  id: string;
  from: string;
  fromEmail?: string;
  subject: string;
  snippet: string;
  receivedAt: string;
  actionable: boolean;
  suggestedTask?: GmailSuggestion;
}

export interface CalendarItem {
  id: string;
  title: string;
  start: string;
  end: string;
  location?: string;
  kind: "class" | "exam" | "practice" | "event";
}

export interface DocItem {
  id: string;
  title: string;
  kind: "Doc" | "Sheet" | "Slides" | "PDF";
  editedAt: string;
  owner?: string;
  summary: string;
  excerpt?: string;
  url?: string;
}

export interface ClassroomAssignment {
  id: string;
  title: string;
  dueAt: string | null;
  status?: "todo" | "done";
}

export interface ClassroomCourse {
  id: string;
  name: string;
  teacher?: string;
  assignments: ClassroomAssignment[];
}

export type ConnectorKey = "gmail" | "calendar" | "docs" | "classroom";

export interface ConnectorData {
  source: "demo" | "live";
  syncedAt: string;
  gmail: { unread: number; items: GmailItem[] };
  calendar: { items: CalendarItem[] };
  docs: { items: DocItem[] };
  classroom: { courses: ClassroomCourse[] };
  errors?: Partial<Record<ConnectorKey, string>>;
}

export interface StoredAiSettings {
  provider: "nvidia";
  apiKey: string;
  model: string;
  baseUrl: string;
  visionModel?: string;
  updatedAt: string;
}

export interface StoredGoogleSettings {
  clientId: string;
  clientSecret: string;
  updatedAt: string;
}

export interface StoredMicrosoftSettings {
  clientId: string;
  clientSecret: string;
  tenantId?: string;
  updatedAt: string;
}

export interface StoredSchoologySettings {
  consumerKey: string;
  consumerSecret: string;
  updatedAt: string;
}

export interface StoredDeskMicrosoft {
  email?: string;
  name?: string;
  tokens: {
    accessToken: string;
    refreshToken?: string;
    expiresAt: number;
    scope?: string;
  };
  connectedAt: string;
}

export interface StoreSettings {
  ai?: StoredAiSettings;
  google?: StoredGoogleSettings;
  microsoft?: StoredMicrosoftSettings;
  schoology?: StoredSchoologySettings;
  /** Single-user Microsoft 365 connection for the Desk app (no MindWick account needed). */
  deskMicrosoft?: StoredDeskMicrosoft;
}

export interface ClientConfig {
  googleConfigured: boolean;
  googleCredentialSource: "store" | "env" | "none";
  microsoftConfigured: boolean;
  microsoftCredentialSource: "store" | "env" | "none";
  schoologyConfigured: boolean;
  schoologyCredentialSource: "store" | "env" | "none";
  aiConfigured: boolean;
  aiKeySource: "store" | "env" | "none";
  aiProviderLabel: string;
  aiModel: string;
  stripeConfigured: boolean;
  appUrl: string;
}

export interface ReportedTest {
  id: string;
  userId: string;
  school: string;
  grade: string;
  subject: string;
  topic: string;
  testDate: string | null;
  notes?: string;
  createdAt: string;
}

export interface SuggestionEvidence {
  source: "gmail" | "calendar" | "docs" | "classroom" | "user";
  label: string;
  detail: string;
  date?: string;
  docKind?: string;
}

export interface SuggestedTask {
  title: string;
  minutes: number;
  needsHandIn: boolean;
}

export interface Suggestion {
  id: string;
  kind: "upcoming_test" | "user_test";
  basis: "connected" | "reported" | "both";
  title: string;
  subject: string;
  topic: string;
  testDate: string | null;
  confidence: "high" | "medium" | "low";
  summary: string;
  testShape: string[];
  evidence: SuggestionEvidence[];
  suggestedTasks: SuggestedTask[];
  school?: string;
  grade?: string;
  notes?: string;
  reportedTestId?: string;
}

export interface Store {
  users: User[];
  sessions: Record<string, string>;
  tasks: Task[];
  focusSessions: FocusSession[];
  studySessions: StudySession[];
  reportedTests: ReportedTest[];
  connectorCache: Record<string, ConnectorData>;
  settings?: StoreSettings;
}

export interface PublicUserInput {
  user: User;
  config: ClientConfig;
}
