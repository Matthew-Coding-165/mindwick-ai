import { NextResponse } from "next/server";
import { getClientConfig, toPublicUser } from "@/lib/config";
import { badRequest, readJson, requireUser } from "@/lib/http";
import { updateStore } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PROVIDERS = ["microsoft", "schoology", "canvas", "moodle"] as const;

export async function POST(req: Request) {
  const auth = await requireUser();
  if ("response" in auth) return auth.response;
  const body = await readJson<{ provider?: unknown }>(req);
  if (!body) return badRequest("Invalid JSON body");
  const provider = typeof body.provider === "string" ? body.provider : "";
  if (!PROVIDERS.includes(provider as (typeof PROVIDERS)[number])) return badRequest("Unknown provider");

  const updated = updateStore((store) => {
    const user = store.users.find((u) => u.id === auth.user.id);
    if (!user) return null;
    if (provider === "microsoft") delete user.microsoft;
    if (provider === "schoology") delete user.schoology;
    if (provider === "canvas") delete user.canvas;
    if (provider === "moodle") delete user.moodle;
    return { ...user };
  });
  return NextResponse.json({
    ok: true,
    user: updated ? toPublicUser(updated) : null,
    config: getClientConfig(req),
  });
}
