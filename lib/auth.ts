import { cookies } from "next/headers";
import {
  buildDemoConnectorData,
  buildDemoFocusSessions,
  buildDemoStudySessions,
  buildDemoTasks,
} from "./demo";
import { modeForGrade, todayKey } from "./format";
import { newId, readStore, updateStore } from "./store";
import type { GoogleAccount, Store, User } from "./types";

export const SESSION_COOKIE = "mindwick_session";
export const OAUTH_STATE_COOKIE = "mindwick_oauth_state";
export const DEMO_EMAIL = "sample@preview.mindwick.ai";
const SESSION_MAX_AGE = 60 * 60 * 24 * 30;

function sessionCookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  };
}

export async function setSessionCookie(sessionId: string): Promise<void> {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, sessionId, sessionCookieOptions(SESSION_MAX_AGE));
}

export async function clearAuthCookies(): Promise<void> {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, "", sessionCookieOptions(0));
  jar.set(OAUTH_STATE_COOKIE, "", sessionCookieOptions(0));
}

export async function getSessionId(): Promise<string | null> {
  const jar = await cookies();
  return jar.get(SESSION_COOKIE)?.value ?? null;
}

export async function getCurrentUser(): Promise<User | null> {
  const sessionId = await getSessionId();
  if (!sessionId) return null;
  const store = readStore();
  const userId = store.sessions[sessionId];
  if (!userId) return null;
  return store.users.find((u) => u.id === userId) ?? null;
}

export function createSession(userId: string): string {
  const sessionId = crypto.randomUUID();
  updateStore((store) => {
    store.sessions[sessionId] = userId;
    // Keep only the most recent 400 sessions in this local MVP store.
    const ids = Object.keys(store.sessions);
    if (ids.length > 400) {
      const active = new Set(store.users.map((u) => u.id));
      for (const id of ids) {
        if (!active.has(store.sessions[id])) delete store.sessions[id];
      }
    }
  });
  return sessionId;
}

export function destroySession(sessionId: string): void {
  updateStore((store) => {
    delete store.sessions[sessionId];
  });
}

function seedDemoData(store: Store, userId: string): void {
  const now = new Date();
  const hasTasks = store.tasks.some((t) => t.userId === userId);
  if (!hasTasks) store.tasks.push(...buildDemoTasks(userId, now));
  const hasFocus = store.focusSessions.some((f) => f.userId === userId);
  if (!hasFocus) store.focusSessions.push(...buildDemoFocusSessions(userId, now));
  const hasStudy = store.studySessions.some((s) => s.userId === userId);
  if (!hasStudy) store.studySessions.push(...buildDemoStudySessions(userId, now));
  if (!store.connectorCache[userId]) {
    store.connectorCache[userId] = buildDemoConnectorData(now);
  }
}

/**
 * Get or create the stable sample-preview account. It is NOT a real student and is never
 * presented as connected to school tools: pages show a "Sample preview" banner.
 */
export function ensureDemoUser(): User {
  return updateStore((store) => {
    let user = store.users.find((u) => u.email === DEMO_EMAIL);
    if (!user) {
      user = {
        id: newId("u"),
        name: "Sample Student",
        email: DEMO_EMAIL,
        grade: "Grade 9",
        school: "Sample High",
        mode: modeForGrade("Grade 9"),
        plan: "free",
        aiUsesDate: todayKey(new Date()),
        aiUsesCount: 1,
        isDemo: true,
        createdAt: new Date().toISOString(),
      };
      store.users.push(user);
    }
    seedDemoData(store, user.id);
    return user;
  });
}

export function resetDemoAiUsage(userId: string): User | null {
  return updateStore((store) => {
    const user = store.users.find((u) => u.id === userId);
    if (!user) return null;
    user.aiUsesDate = todayKey(new Date());
    user.aiUsesCount = 0;
    return user;
  });
}

export interface GoogleProfile {
  sub: string;
  email: string;
  name?: string;
  picture?: string;
}

/**
 * Create a Google-backed user or attach Google to a signed-in real user (keeping their tasks).
 * Preview/sample accounts are never converted — connecting Google from preview starts fresh.
 */
export function upsertGoogleUser(
  profile: GoogleProfile,
  google: GoogleAccount,
  attachToUserId?: string | null,
): User {
  return updateStore((store) => {
    let user: User | undefined;
    if (attachToUserId) user = store.users.find((u) => u.id === attachToUserId);
    if (!user) user = store.users.find((u) => u.google?.email === profile.email);

    if (!user) {
      user = {
        id: newId("u"),
        name: profile.name?.trim() || profile.email.split("@")[0],
        email: profile.email,
        grade: "Grade 9",
        mode: "copilot",
        plan: "free",
        aiUsesDate: todayKey(new Date()),
        aiUsesCount: 0,
        google,
        isDemo: false,
        createdAt: new Date().toISOString(),
      };
      store.users.push(user);
      return user;
    }

    user.google = { ...user.google, ...google, email: profile.email, name: profile.name, picture: profile.picture };
    user.email = profile.email;
    if (!user.isDemo) {
      user.name = profile.name?.trim() || user.name;
    } else {
      user.isDemo = false;
      user.name = profile.name?.trim() || user.name;
    }
    return user;
  });
}
