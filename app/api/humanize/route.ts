import { NextResponse } from "next/server";
import { humanizeText } from "@/lib/ai";
import { toPublicUser } from "@/lib/config";
import { todayKey } from "@/lib/format";
import { badRequest, readJson, requireUser } from "@/lib/http";
import { freeHumanizeLimit, plusHumanizeLimit } from "@/lib/limits";
import { updateStore } from "@/lib/store";
import type { HumanizeTone } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const TONES: HumanizeTone[] = ["natural", "casual", "concise"];
const MIN_CHARS = 30;
const MAX_CHARS = 4000;

export async function POST(req: Request) {
  const auth = await requireUser();
  if ("response" in auth) return auth.response;
  const user = auth.user;

  const body = await readJson<Record<string, unknown>>(req);
  if (!body) return badRequest("Invalid JSON body");

  const text = typeof body.text === "string" ? body.text.trim() : "";
  if (text.length < MIN_CHARS) return badRequest("Paste at least 30 characters of your own writing to rewrite.");
  if (text.length > MAX_CHARS) return badRequest("Keep it under 4,000 characters. Split longer drafts into smaller pieces.");
  const tone: HumanizeTone =
    typeof body.tone === "string" && TONES.includes(body.tone as HumanizeTone) ? (body.tone as HumanizeTone) : "natural";
  const voice = typeof body.voice === "string" ? body.voice.trim().slice(0, 600) : "";

  const isPlus = user.plan === "plus";
  const limit = isPlus ? plusHumanizeLimit : freeHumanizeLimit;
  const today = todayKey(new Date());
  const usedToday = user.humanizeUsesDate === today ? user.humanizeUsesCount ?? 0 : 0;
  if (usedToday >= limit) {
    return NextResponse.json(
      {
        error: isPlus
          ? `You've used today's ${plusHumanizeLimit} humanizer rewrites. It resets tomorrow.`
          : `You've used today's ${freeHumanizeLimit} free humanizer rewrites. Upgrade to MindWick Plus for ${plusHumanizeLimit} a day.`,
        code: "LIMIT_REACHED",
      },
      { status: 402 },
    );
  }

  let result;
  try {
    result = await humanizeText({ text, tone, grade: user.grade, voice: voice || undefined });
  } catch (error) {
    console.error("[mindwick] Humanizer request failed", error);
    return NextResponse.json(
      { error: "The humanizer couldn't rewrite that just now. Please try again.", code: "AI_ERROR" },
      { status: 502 },
    );
  }

  const updatedUser = updateStore((store) => {
    const u = store.users.find((x) => x.id === user.id);
    if (!u) return null;
    if (u.humanizeUsesDate !== today) {
      u.humanizeUsesDate = today;
      u.humanizeUsesCount = 0;
    }
    u.humanizeUsesCount = (u.humanizeUsesCount ?? 0) + 1;
    return { ...u };
  });

  const nextUsed = updatedUser && updatedUser.humanizeUsesDate === today ? updatedUser.humanizeUsesCount ?? usedToday + 1 : usedToday + 1;
  return NextResponse.json({
    result,
    user: updatedUser ? toPublicUser(updatedUser) : null,
    remaining: Math.max(0, limit - nextUsed),
    limit,
  });
}
