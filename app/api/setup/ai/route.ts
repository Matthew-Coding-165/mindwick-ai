import { NextResponse } from "next/server";
import { NVIDIA_MODEL, NVIDIA_VISION_MODEL, nvidiaBaseUrl } from "@/lib/ai";
import { getClientConfig } from "@/lib/config";
import { badRequest, readJson, requireUser } from "@/lib/http";
import { updateStore } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Save an NVIDIA NIM API key from the in-app setup guide.
 * The key is verified with a tiny live request, stored server-side only, and never returned to the browser.
 *
 * Request settings matter (verified against NVIDIA's model schemas):
 * - Nemotron 3 Ultra temperature is exclusiveMinimum 0 / maximum 1, so 0 is rejected with 422.
 * - Ultra + Super VL are reasoning models that think by default; `enable_thinking: false` keeps the
 *   small token budget on the visible answer instead of reasoning_content.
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
  const baseUrl = nvidiaBaseUrl();

  // Verify the key with a minimal real request before saving it.
  let res: Response;
  try {
    res = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [{ role: "user", content: "Reply with the single word: ready" }],
        max_tokens: 128,
        temperature: 0.6,
        top_p: 0.95,
        chat_template_kwargs: { enable_thinking: false },
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(60_000),
    });
  } catch (error) {
    console.error("[mindwick] NVIDIA key test failed", error);
    return NextResponse.json(
      { error: "MindWick couldn't reach NVIDIA just now. Check your internet connection and try again." },
      { status: 502 },
    );
  }

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    console.error("[mindwick] NVIDIA key test rejected", res.status, text.slice(0, 300));
    let message: string;
    if (res.status === 401 || res.status === 403) {
      message =
        "NVIDIA rejected that key. Copy it again from build.nvidia.com → API keys (an expired or deleted key stops working), with no extra spaces.";
    } else if (res.status === 404) {
      message =
        "NVIDIA accepted the key but this model isn't available for it. Check the key is from build.nvidia.com and has API access, then try again.";
    } else if (res.status === 429) {
      message = "NVIDIA is limiting requests right now (about 40 a minute on the free tier). Wait a minute and try again.";
    } else if (res.status === 400 || res.status === 422) {
      message = `NVIDIA couldn't run the test with this model (error ${res.status}). Copy the key again, or try again in a moment.`;
    } else if (res.status >= 500) {
      message = "NVIDIA had a server hiccup. Try again in a moment.";
    } else {
      message = `NVIDIA returned an error (${res.status}). Double-check the key and try again.`;
    }
    return NextResponse.json({ error: message }, { status: res.status === 429 ? 429 : 400 });
  }

  // A 200 can still contain an empty answer if a reasoning model spent the whole budget thinking.
  let content = "";
  try {
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string | Array<{ text?: string }> }; finish_reason?: string }>;
    };
    const raw = data.choices?.[0]?.message?.content;
    content = Array.isArray(raw) ? raw.map((part) => part.text ?? "").join("") : (raw ?? "");
  } catch (error) {
    console.error("[mindwick] NVIDIA key test returned invalid JSON", error);
    return NextResponse.json(
      { error: "NVIDIA replied in a way MindWick didn't understand. Try again in a moment." },
      { status: 502 },
    );
  }
  if (!content.trim()) {
    return NextResponse.json(
      { error: "NVIDIA accepted the key but the model sent back an empty reply. Try again, or use a fresh key from build.nvidia.com." },
      { status: 502 },
    );
  }

  const now = new Date().toISOString();
  updateStore((store) => {
    store.settings = store.settings ?? {};
    store.settings.ai = {
      provider: "nvidia",
      apiKey,
      model,
      baseUrl,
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
