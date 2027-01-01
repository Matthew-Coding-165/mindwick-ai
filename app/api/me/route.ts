import { NextResponse } from "next/server";
import { getAppUrl, getClientConfig, toPublicUser } from "@/lib/config";
import { modeForGrade } from "@/lib/format";
import { badRequest, readJson, requireUser } from "@/lib/http";
import { maybeSendTrialReminder } from "@/lib/reminders";
import { updateStore } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const GRADES = [
  "Grade 4",
  "Grade 5",
  "Grade 6",
  "Grade 7",
  "Grade 8",
  "Grade 9",
  "Grade 10",
  "Grade 11",
  "Grade 12",
];

export async function GET(req: Request) {
  const auth = await requireUser();
  if ("response" in auth) return auth.response;
  // If the 1-day trial is inside its final 8 hours, email the reminder once (when email is configured).
  await maybeSendTrialReminder(auth.user, getAppUrl(req));
  return NextResponse.json({ user: toPublicUser(auth.user), config: getClientConfig(req) });
}

export async function PATCH(req: Request) {
  const auth = await requireUser();
  if ("response" in auth) return auth.response;
  const body = await readJson<{ name?: unknown; grade?: unknown; school?: unknown }>(req);
  if (!body) return badRequest("Invalid JSON body");

  const nextName = typeof body.name === "string" ? body.name.trim() : undefined;
  const nextGrade = typeof body.grade === "string" && GRADES.includes(body.grade) ? body.grade : undefined;
  const nextSchool = typeof body.school === "string" ? body.school.trim().slice(0, 80) : undefined;

  if (nextName !== undefined && (nextName.length < 1 || nextName.length > 60)) {
    return badRequest("Name must be between 1 and 60 characters");
  }
  if (body.grade !== undefined && !nextGrade) {
    return badRequest("Choose a grade from Grade 4 to Grade 12");
  }
  if (nextName === undefined && nextGrade === undefined && nextSchool === undefined) {
    return badRequest("Nothing to update");
  }

  const updated = updateStore((store) => {
    const user = store.users.find((u) => u.id === auth.user.id);
    if (!user) return null;
    if (nextName !== undefined) user.name = nextName;
    if (nextGrade !== undefined) {
      user.grade = nextGrade;
      user.mode = modeForGrade(nextGrade);
    }
    if (nextSchool !== undefined) user.school = nextSchool || undefined;
    return user;
  });
  if (!updated) return NextResponse.json({ error: "User not found" }, { status: 404 });
  return NextResponse.json({ user: toPublicUser(updated), config: getClientConfig(req) });
}
