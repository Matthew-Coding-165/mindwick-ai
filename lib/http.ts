import { NextResponse } from "next/server";
import type { User } from "./types";
import { getCurrentUser } from "./auth";
import { toPublicUser } from "./config";

export function sanitizeNext(next: string | null | undefined, fallback = "/app"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return fallback;
  return next;
}

export async function readJson<T = Record<string, unknown>>(req: Request): Promise<T | null> {
  try {
    return (await req.json()) as T;
  } catch {
    return null;
  }
}

export async function requireUser(): Promise<{ user: User } | { response: NextResponse }> {
  const user = await getCurrentUser();
  if (!user) {
    return { response: NextResponse.json({ error: "Not signed in" }, { status: 401 }) };
  }
  return { user };
}

export function userJson(user: User) {
  return { user: toPublicUser(user) };
}

export function badRequest(message: string) {
  return NextResponse.json({ error: message }, { status: 400 });
}
