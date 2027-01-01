import { NextResponse } from "next/server";
import { askTutor } from "@/lib/ai";
import { toPublicUser } from "@/lib/config";
import { SUBJECTS } from "@/lib/format";
import { badRequest, readJson, requireUser } from "@/lib/http";
import { newId, updateStore } from "@/lib/store";
import type { StudyMode, StudySession } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Dedicated Homework tab endpoint. Unlimited for everyone — no daily cap
 * and it does not touch the Ask MindWick 5-help free meter.
 * It returns a worked, step-by-step solution (teaching, not just an answer).
 */
export async function POST(req: Request) {
  const auth = await requireUser();
  if ("response" in auth) return auth.response;
  const user = auth.user;

  const body = await readJson<Record<string, unknown>>(req);
  if (!body) return badRequest("Invalid JSON body");

  const question = typeof body.question === "string" ? body.question.trim().slice(0, 6000) : "";
  const subjectRaw = typeof body.subject === "string" ? body.subject.trim() : "Other";
  const subject = (SUBJECTS as readonly string[]).includes(subjectRaw) ? subjectRaw : "Other";
  const mode: StudyMode = body.mode === "explain" ? "explain" : "steps";
  const imageDataUrl =
    typeof body.imageDataUrl === "string" && body.imageDataUrl.startsWith("data:image/")
      ? body.imageDataUrl
      : undefined;

  if (!question && !imageDataUrl) return badRequest("Type a homework question or attach a photo");
  if (imageDataUrl && imageDataUrl.length > 4_500_000) {
    return badRequest("That image is too large. Try a smaller photo.");
  }

  let result: { answer: string; source: "live" | "demo" };
  try {
    result = await askTutor({
      mode,
      subject,
      question: question || "Photo homework question",
      grade: user.grade,
      imageDataUrl,
    });
  } catch (error) {
    console.error("[mindwick] Homework request failed", error);
    return NextResponse.json(
      { error: "The homework coach couldn't answer just now. Please try again.", code: "AI_ERROR" },
      { status: 502 },
    );
  }

  const now = new Date().toISOString();
  const session: StudySession = {
    id: newId("ss"),
    userId: user.id,
    mode,
    subject,
    question: question || "Photo homework question",
    answer: result.answer,
    source: result.source,
    createdAt: now,
    hasImage: Boolean(imageDataUrl),
  };

  updateStore((store) => {
    store.studySessions.push(session);
  });

  return NextResponse.json({
    session,
    user: toPublicUser(user),
    unlimited: true,
  });
}
