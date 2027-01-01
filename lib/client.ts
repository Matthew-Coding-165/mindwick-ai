export class ApiError extends Error {
  status: number;
  code?: string;
  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

/** Ask the app shell to open the global Quick Capture modal with optional prefilled fields. */
export function requestCapture(detail: Record<string, unknown> = {}): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("mindwick:open-capture", { detail }));
}

export async function api<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  const res = await fetch(url, { ...options, headers, cache: "no-store" });
  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    // Non-JSON response
  }
  if (!res.ok) {
    const obj = (data ?? {}) as { error?: string; code?: string };
    throw new ApiError(obj.error || "Something went wrong. Please try again.", res.status, obj.code);
  }
  return data as T;
}
