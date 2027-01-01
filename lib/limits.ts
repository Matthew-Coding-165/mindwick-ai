/** Daily allowances. Client-safe (no server imports). */
export const freeAiLimit = 5;
export const freeHumanizeLimit = 3;
export const plusHumanizeLimit = 30;

export function humanizeLimitFor(plan: "free" | "plus"): number {
  return plan === "plus" ? plusHumanizeLimit : freeHumanizeLimit;
}
