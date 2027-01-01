import { NextResponse } from "next/server";
import { askTutor } from "@/lib/ai";
import { toPublicUser } from "@/lib/config";
import { SUBJECTS, todayKey } from "@/lib/format";
import { badRequest, readJson, requireUser } from "@/lib/http";
import { newId, updateStore } from "@/lib/store";
import type { Flashcard, QuizQuestion, StudyMode, StudySession } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const FREE_AI_LIMIT = 5;
const MODES: StudyMode[] = ["explain", "steps", "quiz", "flashcards"];

export async function POST(req: Request) {
  const auth = await requireUser();
  if ("response" in auth) return auth.response;
  const user = auth.user;

  const body = await readJson<Record<string, unknown>>(req);
  if (!body) return badRequest("Invalid JSON body");

  const mode = typeof body.mode === "string" && MODES.includes(body.mode as StudyMode) ? (body.mode as StudyMode) : null;
  if (!mode) return badRequest("Choose a study mode");
  const question = typeof body.question === "string" ? body.question.trim().slice(0, 4000) : "";
  const subjectRaw = typeof body.subject === "string" ? body.subject.trim() : "Other";
  const subject = (SUBJECTS as readonly string[]).includes(subjectRaw) ? subjectRaw : "Other";
  const imageDataUrl =
    typeof body.imageDataUrl === "string" && body.imageDataUrl.startsWith("data:image/")
      ? body.imageDataUrl
      : undefined;

  if (!question && !imageDataUrl) return badRequest("Type a question or attach a photo");
  if (imageDataUrl && imageDataUrl.length > 4_500_000) {
    return badRequest("That image is too large. Try a smaller photo.");
  }

  const today = todayKey(new Date());
  const usesToday = user.aiUsesDate === today ? user.aiUsesCount : 0;
  if (user.plan === "free" && usesToday >= FREE_AI_LIMIT) {
    return NextResponse.json(
      {
        error: "You've used today's 5 free AI helps. Upgrade to MindWick Plus for unlimited help.",
        code: "LIMIT_REACHED",
      },
      { status: 402 },
    );
  }

  let result: { answer: string; source: "live" | "demo"; quiz?: QuizQuestion[]; flashcards?: Flashcard[] };
  try {
    result = await askTutor({
      mode,
      subject,
      question,
      grade: user.grade,
      imageDataUrl,
    });
  } catch (error) {
    console.error("[mindwick] Tutor request failed", error);
    return NextResponse.json(
      { error: "The tutor couldn't answer just now. Please try again.", code: "AI_ERROR" },
      { status: 502 },
    );
  }

  const now = new Date().toISOString();
  const session: StudySession = {
    id: newId("ss"),
    userId: user.id,
    mode,
    subject,
    question: question || "Photo question",
    answer: result.answer,
    source: result.source,
    createdAt: now,
    hasImage: Boolean(imageDataUrl),
    ...(result.quiz ? { quiz: result.quiz } : {}),
    ...(result.flashcards ? { flashcards: result.flashcards } : {}),
  };

  const updatedUser = updateStore((store) => {
    store.studySessions.push(session);
    const u = store.users.find((x) => x.id === user.id);
    if (u) {
      if (u.aiUsesDate !== today) {
        u.aiUsesDate = today;
        u.aiUsesCount = 0;
      }
      u.aiUsesCount += 1;
      return { ...u };
    }
    return null;
  });

  return NextResponse.json({
    session,
    user: updatedUser ? toPublicUser(updatedUser) : null,
  });
}
