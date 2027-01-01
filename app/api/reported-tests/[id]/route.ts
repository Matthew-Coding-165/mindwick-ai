import { NextResponse } from "next/server";
import { requireUser } from "@/lib/http";
import { updateStore } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface Context {
  params: Promise<{ id: string }>;
}

export async function DELETE(_req: Request, context: Context) {
  const auth = await requireUser();
  if ("response" in auth) return auth.response;
  const { id } = await context.params;
  let found = false;
  updateStore((store) => {
    const idx = store.reportedTests.findIndex((r) => r.id === id && r.userId === auth.user.id);
    if (idx >= 0) {
      store.reportedTests.splice(idx, 1);
      found = true;
    }
  });
  if (!found) return NextResponse.json({ error: "Reported test not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
