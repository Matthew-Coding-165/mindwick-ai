import { NextResponse } from "next/server";
import { SUBJECTS } from "@/lib/format";
import { badRequest, readJson, requireUser } from "@/lib/http";
import { newId, updateStore } from "@/lib/store";
import type { ReportedTest } from "@/lib/types";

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

export async function POST(req: Request) {
  const auth = await requireUser();
  if ("response" in auth) return auth.response;
  const body = await readJson<Record<string, unknown>>(req);
  if (!body) return badRequest("Invalid JSON body");

  const school = typeof body.school === "string" ? body.school.trim().slice(0, 80) : "";
  const grade = typeof body.grade === "string" ? body.grade : "";
  const subject = typeof body.subject === "string" ? body.subject : "";
  const topic = typeof body.topic === "string" ? body.topic.trim().slice(0, 80) : "";
  const notes = typeof body.notes === "string" ? body.notes.trim().slice(0, 600) : "";

  if (!school) return badRequest("Add your school so MindWick can tailor the test shape.");
  if (!GRADES.includes(grade)) return badRequest("Choose a grade from Grade 4 to Grade 12.");
  if (!(SUBJECTS as readonly string[]).includes(subject)) return badRequest("Choose a subject.");
  if (!topic) return badRequest("Tell MindWick what the test is on — for example, animals.");

  let testDate: string | null = null;
  if (typeof body.testDate === "string" && body.testDate.trim()) {
    const date = new Date(body.testDate);
    if (Number.isNaN(date.getTime())) return badRequest("That test date isn't valid.");
    testDate = date.toISOString();
  }

  const report: ReportedTest = {
    id: newId("rt"),
    userId: auth.user.id,
    school,
    grade,
    subject,
    topic,
    testDate,
    notes: notes || undefined,
    createdAt: new Date().toISOString(),
  };

  updateStore((store) => {
    store.reportedTests.push(report);
  });

  return NextResponse.json({ report }, { status: 201 });
}
