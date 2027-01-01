import { NextResponse } from "next/server";
import { NVIDIA_BASE_URL, NVIDIA_MODEL, NVIDIA_VISION_MODEL } from "@/lib/ai";
import { getClientConfig } from "@/lib/config";
import { badRequest, readJson, requireUser } from "@/lib/http";
import { updateStore } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Save an NVIDIA NIM API key from the in-app setup guide.
 * The key is verified with a tiny live request, stored server-side only, and never returned to the browser.
 */
export async function POST(req: Request) {
  const auth = await requireUser();
  if ("response" in auth) return auth.response;
  const body = await readJson<{ apiKey?: unknown; model?: unknown }>(req);
  if (!body) return badRequest("Invalid JSON body");

  const apiKey = typeof body.apiKey === "string" ? body.apiKey.trim() : "";
  if (!apiKey) return badRequest("Paste your NVIDIA API key first.");
  if (!apiKey.startsWith("nvapi-")) {
    return badRequest("That doesn't look like an NVIDIA API key. It usually starts with nvapi-.");
  }
  const requestedModel = typeof body.model === "string" ? body.model.trim() : "";
  const model = requestedModel.startsWith("nvidia/") ? requestedModel : NVIDIA_MODEL;

  // Verify the key with a minimal real request before saving it.
  let res: Response;
  try {
    res = await fetch(`${NVIDIA_BASE_URL}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [{ role: "user", content: "Reply with the single word: ready" }],
        max_tokens: 1024,
        temperature: 0,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(60_000),
    });
  } catch (error) {
    console.error("[kokako] NVIDIA key test failed", error);
    return NextResponse.json(
      { error: "Kokako couldn't reach NVIDIA just now. Check your internet connection and try again." },
      { status: 502 },
    );
  }

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    console.error("[kokako] NVIDIA key test rejected", res.status, text.slice(0, 300));
    const message =
      res.status === 401 || res.status === 403
        ? "NVIDIA rejected that key. Copy it again from build.nvidia.com and make sure there are no extra spaces."
        : res.status === 404
          ? "NVIDIA accepted the key but couldn't run Nemotron 3 Ultra for it. Try again in a moment, or check your NVIDIA account has API access."
          : res.status === 429
            ? "NVIDIA is rate-limiting requests right now. Wait a minute and try again."
            : `NVIDIA returned an error (${res.status}). Double-check the key and try again.`;
    return NextResponse.json({ error: message }, { status: res.status === 429 ? 429 : 400 });
  }

  const now = new Date().toISOString();
  updateStore((store) => {
    store.settings = store.settings ?? {};
    store.settings.ai = {
      provider: "nvidia",
      apiKey,
      model,
      baseUrl: NVIDIA_BASE_URL,
      visionModel: NVIDIA_VISION_MODEL,
      updatedAt: now,
    };
  });

  return NextResponse.json({ ok: true, config: getClientConfig(req) });
}

export async function DELETE(req: Request) {
  const auth = await requireUser();
  if ("response" in auth) return auth.response;
  updateStore((store) => {
    if (store.settings?.ai) delete store.settings.ai;
  });
  return NextResponse.json({ ok: true, config: getClientConfig(req) });
}
