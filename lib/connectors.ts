import { buildDemoConnectorData } from "./demo";
import { formatMonthDay } from "./format";
import { refreshGoogleToken } from "./google";
import { readStore, updateStore } from "./store";
import type {
  CalendarItem,
  ClassroomCourse,
  ConnectorData,
  ConnectorKey,
  DocItem,
  GmailItem,
  User,
} from "./types";

const JSON_HEADERS = { Accept: "application/json" } as const;

async function gfetch<T>(url: string, accessToken: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      ...JSON_HEADERS,
      Authorization: `Bearer ${accessToken}`,
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Google API ${res.status}: ${text.slice(0, 200)}`);
  }
  return (await res.json()) as T;
}

async function gfetchText(url: string, accessToken: string): Promise<string> {
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`Google API ${res.status}`);
  return (await res.text()).slice(0, 4000);
}

/* ------------------------------- token handling ------------------------------- */

async function getValidAccessToken(user: User): Promise<string> {
  if (!user.google) throw new Error("Google account is not connected");
  const store = readStore();
  const fresh = store.users.find((u) => u.id === user.id)?.google;
  if (!fresh) throw new Error("Google account is not connected");

  const now = Date.now();
  if (fresh.tokens.expiresAt > now + 60_000) return fresh.tokens.accessToken;

  if (!fresh.tokens.refreshToken) {
    if (fresh.tokens.accessToken) return fresh.tokens.accessToken;
    throw new Error("Google access expired and no refresh token is available");
  }

  const refreshed = await refreshGoogleToken(fresh.tokens.refreshToken);
  const nextAccess = refreshed.access_token;
  const nextExpiry = Date.now() + (refreshed.expires_in ?? 3600) * 1000;
  updateStore((s) => {
    const u = s.users.find((x) => x.id === user.id);
    if (u?.google) {
      u.google.tokens.accessToken = nextAccess;
      u.google.tokens.expiresAt = nextExpiry;
      if (refreshed.refresh_token) u.google.tokens.refreshToken = refreshed.refresh_token;
      if (refreshed.scope) u.google.tokens.scope = refreshed.scope;
    }
  });
  return nextAccess;
}

/* ----------------------------------- Gmail ----------------------------------- */

type GmailListResponse = { messages?: Array<{ id: string }> };
type GmailMessage = {
  id: string;
  snippet?: string;
  internalDate?: string;
  payload?: { headers?: Array<{ name: string; value: string }> };
};

function headerValue(message: GmailMessage, name: string): string {
  return message.payload?.headers?.find((h) => h.name.toLowerCase() === name.toLowerCase())?.value ?? "";
}

function parseSender(raw: string): { name: string; email?: string } {
  const match = raw.match(/^(.*?)\s*<([^>]+)>/);
  if (match) {
    const name = match[1].replace(/^"|"$/g, "").trim();
    const email = match[2].trim();
    return { name: name || email.split("@")[0], email };
  }
  if (raw.includes("@")) return { name: raw.split("@")[0], email: raw.trim() };
  return { name: raw || "Unknown sender" };
}

function cleanSubject(subject: string): string {
  const cleaned = subject.replace(/^(re|fwd?):\s*/i, "").trim();
  return cleaned.length > 78 ? `${cleaned.slice(0, 75).trim()}…` : cleaned || "Untitled email";
}

function guessSubject(text: string): string {
  const t = text.toLowerCase();
  if (/(math|algebra|geometry|calculus|equation|worksheet|problem set)/.test(t)) return "Math";
  if (/(bio|chem|physics|science|lab|cell|photosynthesis|experiment)/.test(t)) return "Science";
  if (/(history|dbq|social studies|civics|revolution|industrial)/.test(t)) return "History";
  if (/(english|read|reading|essay|thesis|act \d|novel|shakespeare|juliet)/.test(t)) return "English";
  if (/(spanish|french|latin|german|vocab|language)/.test(t)) return "Languages";
  return "Other";
}

async function syncGmail(accessToken: string): Promise<{ unread: number; items: GmailItem[] }> {
  const base = "https://gmail.googleapis.com/gmail/v1/users/me";
  const [list, unreadList] = await Promise.all([
    gfetch<GmailListResponse>(
      `${base}/messages?maxResults=8&q=${encodeURIComponent("newer_than:14d -category:promotions -category:social")}`,
      accessToken,
    ),
    gfetch<GmailListResponse>(
      `${base}/messages?maxResults=50&q=${encodeURIComponent("is:unread newer_than:14d")}`,
      accessToken,
    ).catch(() => ({ messages: [] })),
  ]);

  const ids = (list.messages ?? []).slice(0, 6).map((m) => m.id);
  const details = await Promise.allSettled(
    ids.map((id) =>
      gfetch<GmailMessage>(
        `${base}/messages/${encodeURIComponent(id)}?format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=Date`,
        accessToken,
      ),
    ),
  );

  const items: GmailItem[] = [];
  for (const result of details) {
    if (result.status !== "fulfilled") continue;
    const msg = result.value;
    const from = parseSender(headerValue(msg, "From"));
    const rawSubject = headerValue(msg, "Subject") || "(no subject)";
    const subject = cleanSubject(rawSubject);
    const snippet = (msg.snippet ?? "").replace(/\s+/g, " ").trim();
    const dateHeader = headerValue(msg, "Date");
    const parsedDate = dateHeader ? new Date(dateHeader) : new Date();
    const receivedAt = Number.isNaN(parsedDate.getTime())
      ? new Date().toISOString()
      : parsedDate.toISOString();
    const actionable =
      /\b(due|homework|assignment|quiz|test|exam|lab report|essay|project|submit|worksheet|thesis|read|study)\b/i.test(
        `${rawSubject} ${snippet}`,
      );
    items.push({
      id: msg.id,
      from: from.name,
      fromEmail: from.email,
      subject,
      snippet: snippet.slice(0, 240),
      receivedAt,
      actionable,
      suggestedTask: actionable
        ? {
            title: subject.replace(/\(.*?\)/g, "").trim().slice(0, 72) || "Email follow-up",
            subject: guessSubject(`${rawSubject} ${snippet}`),
            minutes: 25,
            needsHandIn: true,
          }
        : undefined,
    });
  }
  return { unread: (unreadList.messages ?? []).length, items };
}

/* --------------------------------- Calendar --------------------------------- */

type GoogleCalendarEvent = {
  id: string;
  summary?: string;
  location?: string;
  status?: string;
  start?: { dateTime?: string; date?: string };
  end?: { dateTime?: string; date?: string };
};

async function syncCalendar(accessToken: string): Promise<{ items: CalendarItem[] }> {
  const timeMin = new Date(Date.now() - 86_400_000).toISOString();
  const timeMax = new Date(Date.now() + 21 * 86_400_000).toISOString();
  const params = new URLSearchParams({
    timeMin,
    timeMax,
    singleEvents: "true",
    orderBy: "startTime",
    maxResults: "12",
  });
  const data = await gfetch<{ items?: GoogleCalendarEvent[] }>(
    `https://www.googleapis.com/calendar/v3/calendars/primary/events?${params.toString()}`,
    accessToken,
  );
  const items: CalendarItem[] = (data.items ?? [])
    .filter((e) => e.status !== "cancelled" && (e.start?.dateTime || e.start?.date))
    .slice(0, 8)
    .map((e) => {
      const startRaw = e.start?.dateTime ?? e.start?.date ?? new Date().toISOString();
      const endRaw = e.end?.dateTime ?? e.end?.date ?? startRaw;
      const start = new Date(startRaw);
      const end = new Date(endRaw);
      if (e.start?.date && !e.start.dateTime) end.setDate(end.getDate() - 1);
      const title = e.summary?.trim() || "Untitled event";
      const t = title.toLowerCase();
      const kind: CalendarItem["kind"] = /(exam|quiz|test|midterm|final)/.test(t)
        ? "exam"
        : /(practice|rehearsal|training|workout)/.test(t)
          ? "practice"
          : /(class|lecture|seminar|lab|lesson|period)/.test(t)
            ? "class"
            : "event";
      return {
        id: e.id,
        title,
        start: Number.isNaN(start.getTime()) ? new Date().toISOString() : start.toISOString(),
        end: Number.isNaN(end.getTime()) ? new Date().toISOString() : end.toISOString(),
        location: e.location || undefined,
        kind,
      };
    });
  return { items };
}

/* ----------------------------------- Drive ---------------------------------- */

type DriveFile = {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  webViewLink?: string;
  owners?: Array<{ displayName?: string }>;
};

function driveKind(mimeType: string): DocItem["kind"] {
  if (mimeType.includes("spreadsheet")) return "Sheet";
  if (mimeType.includes("presentation")) return "Slides";
  if (mimeType === "application/pdf") return "PDF";
  return "Doc";
}

async function syncDocs(accessToken: string): Promise<{ items: DocItem[] }> {
  const q =
    "trashed = false and (mimeType = 'application/vnd.google-apps.document' or mimeType = 'application/vnd.google-apps.spreadsheet' or mimeType = 'application/vnd.google-apps.presentation' or mimeType = 'application/pdf')";
  const params = new URLSearchParams({
    q,
    orderBy: "modifiedTime desc",
    pageSize: "8",
    fields: "files(id,name,mimeType,modifiedTime,owners(displayName),webViewLink)",
  });
  const data = await gfetch<{ files?: DriveFile[] }>(
    `https://www.googleapis.com/drive/v3/files?${params.toString()}`,
    accessToken,
  );
  const files = (data.files ?? []).slice(0, 8);
  const docExportCount = { n: 0 };

  const items = await Promise.all(
    files.map(async (file): Promise<DocItem> => {
      const kind = driveKind(file.mimeType);
      const editedAt = file.modifiedTime ?? new Date().toISOString();
      let excerpt = "";
      if (
        file.mimeType === "application/vnd.google-apps.document" &&
        docExportCount.n < 4
      ) {
        docExportCount.n += 1;
        try {
          const text = await gfetchText(
            `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(file.id)}/export?mimeType=text/plain`,
            accessToken,
          );
          excerpt = text.replace(/\s+/g, " ").trim().slice(0, 420);
        } catch {
          excerpt = "";
        }
      }
      const summary = excerpt
        ? excerpt.slice(0, 150) + (excerpt.length > 150 ? "…" : "")
        : `${kind} · edited ${formatMonthDay(new Date(editedAt))}`;
      return {
        id: file.id,
        title: file.name || "Untitled document",
        kind,
        editedAt,
        owner: file.owners?.[0]?.displayName,
        summary,
        excerpt: excerpt || undefined,
        url: file.webViewLink,
      };
    }),
  );
  return { items };
}

/* --------------------------------- Classroom -------------------------------- */

type ClassroomCourseRaw = { id: string; name?: string; section?: string };
type ClassroomWorkRaw = {
  id: string;
  title?: string;
  dueDate?: { year?: number; month?: number; day?: number };
  dueTime?: { hours?: number; minutes?: number };
  state?: string;
};

function courseWorkDueAt(work: ClassroomWorkRaw): string | null {
  const d = work.dueDate;
  if (!d?.year || !d?.month || !d?.day) return null;
  const due = new Date(
    d.year,
    d.month - 1,
    d.day,
    work.dueTime?.hours ?? 23,
    work.dueTime?.minutes ?? 59,
    0,
    0,
  );
  return Number.isNaN(due.getTime()) ? null : due.toISOString();
}

async function syncClassroom(accessToken: string): Promise<{ courses: ClassroomCourse[] }> {
  const list = await gfetch<{ courses?: ClassroomCourseRaw[] }>(
    "https://classroom.googleapis.com/v1/courses?studentOrTeacher=true&pageSize=8&courseStates=ACTIVE",
    accessToken,
  );
  const rawCourses = (list.courses ?? []).slice(0, 4);
  const courses = await Promise.all(
    rawCourses.map(async (course): Promise<ClassroomCourse> => {
      try {
        const work = await gfetch<{ courseWork?: ClassroomWorkRaw[] }>(
          `https://classroom.googleapis.com/v1/courses/${encodeURIComponent(course.id)}/courseWork?pageSize=10`,
          accessToken,
        );
        const assignments = (work.courseWork ?? [])
          .map((w) => ({
            id: w.id,
            title: w.title?.trim() || "Untitled assignment",
            dueAt: courseWorkDueAt(w),
            status: "todo" as const,
          }))
          .sort((a, b) => (a.dueAt ?? "9999").localeCompare(b.dueAt ?? "9999"))
          .slice(0, 4);
        return { id: course.id, name: course.name || "Class", teacher: course.section || undefined, assignments };
      } catch {
        return { id: course.id, name: course.name || "Class", teacher: course.section || undefined, assignments: [] };
      }
    }),
  );
  return { courses };
}

/* --------------------------------- aggregation ------------------------------- */

const EMPTY_LIVE: Omit<ConnectorData, "syncedAt" | "errors"> = {
  source: "live",
  gmail: { unread: 0, items: [] },
  calendar: { items: [] },
  docs: { items: [] },
  classroom: { courses: [] },
};

async function fetchLiveConnectors(accessToken: string): Promise<ConnectorData> {
  const [gmail, calendar, docs, classroom] = await Promise.allSettled([
    syncGmail(accessToken),
    syncCalendar(accessToken),
    syncDocs(accessToken),
    syncClassroom(accessToken),
  ]);

  const errors: Partial<Record<ConnectorKey, string>> = {};
  const data: ConnectorData = {
    ...EMPTY_LIVE,
    source: "live",
    syncedAt: new Date().toISOString(),
    gmail: { unread: 0, items: [] },
    calendar: { items: [] },
    docs: { items: [] },
    classroom: { courses: [] },
  };

  if (gmail.status === "fulfilled") data.gmail = gmail.value;
  else errors.gmail = "Couldn't read Gmail. Reconnect Google or check the Gmail API.";
  if (calendar.status === "fulfilled") data.calendar = calendar.value;
  else errors.calendar = "Couldn't read Calendar. Reconnect Google or check the Calendar API.";
  if (docs.status === "fulfilled") data.docs = docs.value;
  else errors.docs = "Couldn't read Drive/Docs. Reconnect Google or check the Drive API.";
  if (classroom.status === "fulfilled") data.classroom = classroom.value;
  else errors.classroom = "Couldn't read Classroom. Reconnect Google or check the Classroom API.";

  if (Object.keys(errors).length > 0) data.errors = errors;
  return data;
}

function cacheConnectorData(userId: string, data: ConnectorData): void {
  updateStore((store) => {
    store.connectorCache[userId] = data;
  });
}

/** Cached connector data for rendering pages; fetches live data on first use. */
export async function getConnectorData(user: User): Promise<ConnectorData> {
  const cached = readStore().connectorCache[user.id];
  const expectedSource = user.google ? "live" : "demo";

  if (cached && cached.source === expectedSource) return cached;

  if (!user.google) {
    const demo = buildDemoConnectorData();
    cacheConnectorData(user.id, demo);
    return demo;
  }

  try {
    const token = await getValidAccessToken(user);
    const live = await fetchLiveConnectors(token);
    cacheConnectorData(user.id, live);
    return live;
  } catch (error) {
    console.error("[mindwick] Initial live connector sync failed", error);
    const fallback: ConnectorData = {
      ...EMPTY_LIVE,
      source: "live",
      syncedAt: new Date().toISOString(),
      gmail: { unread: 0, items: [] },
      calendar: { items: [] },
      docs: { items: [] },
      classroom: { courses: [] },
      errors: {
        gmail: "Google sync needs to be reconnected.",
        calendar: "Google sync needs to be reconnected.",
        docs: "Google sync needs to be reconnected.",
        classroom: "Google sync needs to be reconnected.",
      },
    };
    return fallback;
  }
}

/** Force a refresh: demo data is rebuilt with current relative dates; live data comes from Google. */
export async function syncUserConnectors(user: User): Promise<ConnectorData> {
  if (!user.google) {
    const demo = buildDemoConnectorData();
    cacheConnectorData(user.id, demo);
    return demo;
  }
  const token = await getValidAccessToken(user);
  const live = await fetchLiveConnectors(token);
  cacheConnectorData(user.id, live);
  return live;
}

export function disconnectGoogle(userId: string): void {
  updateStore((store) => {
    const user = store.users.find((u) => u.id === userId);
    if (user) {
      delete user.google;
      store.connectorCache[user.id] = buildDemoConnectorData();
    }
  });
}
