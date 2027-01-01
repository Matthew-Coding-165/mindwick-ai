export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

export function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

export function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60_000);
}

export function atTime(base: Date, daysFromBase: number, hour: number, minute = 0): Date {
  const d = startOfDay(base);
  d.setDate(d.getDate() + daysFromBase);
  d.setHours(hour, minute, 0, 0);
  return d;
}

/** Next occurrence of a class/study slot: today at hour:minute if it is still at least minLeadMin away, otherwise tomorrow. */
export function nextSlot(now: Date, hour: number, minute = 0, minLeadMin = 60): Date {
  const today = atTime(now, 0, hour, minute);
  const tomorrow = atTime(now, 1, hour, minute);
  if (today.getTime() - now.getTime() >= minLeadMin * 60_000) return today;
  return tomorrow;
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function formatClock(date: Date): string {
  return new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(date);
}

export function formatMonthDay(date: Date): string {
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(date);
}

export function formatWeekday(date: Date): string {
  return new Intl.DateTimeFormat("en-US", { weekday: "short" }).format(date);
}

export function formatWeekdayLong(date: Date): string {
  return new Intl.DateTimeFormat("en-US", { weekday: "long" }).format(date);
}

export function formatLongDate(date: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(date);
}

export function formatFullDate(date: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export function formatDue(iso: string | null, now: Date = new Date()): string {
  if (!iso) return "No date yet";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "No date yet";
  const today = startOfDay(now);
  const target = startOfDay(date);
  const diffDays = Math.round((target.getTime() - today.getTime()) / 86_400_000);
  const clock = formatClock(date);
  if (diffDays === 0) return `Today · ${clock}`;
  if (diffDays === 1) return `Tomorrow · ${clock}`;
  if (diffDays === -1) return `Yesterday · ${clock}`;
  if (diffDays > 1 && diffDays < 7) return `${formatWeekday(date)} · ${clock}`;
  return `${formatMonthDay(date)} · ${clock}`;
}

export function isOverdue(taskDue: string | null, status: string, now: Date = new Date()): boolean {
  if (!taskDue || status !== "todo") return false;
  return new Date(taskDue).getTime() < now.getTime();
}

export function formatRelativeTime(iso: string, now: Date = new Date()): string {
  const date = new Date(iso);
  const diff = now.getTime() - date.getTime();
  const min = Math.round(diff / 60_000);
  if (Number.isNaN(date.getTime())) return "";
  if (min < 1) return "just now";
  if (min < 60) return `${min} min ago`;
  const hrs = Math.round(min / 60);
  if (hrs < 24) return `${hrs} hr${hrs === 1 ? "" : "s"} ago`;
  const days = Math.round(hrs / 24);
  if (days === 1) return "yesterday";
  if (days < 7) return `${days} days ago`;
  return formatMonthDay(date);
}

export function formatMinutes(total: number): string {
  if (total < 60) return `${total} min`;
  const h = Math.floor(total / 60);
  const m = total % 60;
  return m === 0 ? `${h} hr` : `${h} hr ${m} min`;
}

export function formatTimer(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

export function localInputValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;
}

/** Add N school days (Mon–Fri), skipping weekends. */
export function addSchoolDays(date: Date, schoolDays: number): Date {
  let d = new Date(date);
  let added = 0;
  while (added < schoolDays) {
    d = addDays(d, 1);
    const day = d.getDay();
    if (day !== 0 && day !== 6) added += 1;
  }
  return d;
}

export function startOfWeekMonday(date: Date): Date {
  const d = startOfDay(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  return addDays(d, diff);
}

export function greetingFor(date: Date): string {
  const h = date.getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

export function todayKey(date: Date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate(),
  ).padStart(2, "0")}`;
}

export function modeForGrade(grade: string): "together" | "copilot" | "solo" {
  const num = Number.parseInt(grade.replace(/[^0-9]/g, ""), 10);
  if (!Number.isFinite(num)) return "copilot";
  if (num <= 5) return "together";
  if (num <= 9) return "copilot";
  return "solo";
}

export function modeLabel(mode: string): string {
  if (mode === "together") return "Together";
  if (mode === "solo") return "Solo";
  return "Co-pilot";
}

export const SUBJECTS = ["Math", "Science", "English", "History", "Languages", "Other"] as const;

export function subjectTone(subject: string): string {
  const s = subject.toLowerCase();
  if (s.includes("math") || s.includes("algebra") || s.includes("geometry")) return "sky";
  if (s.includes("science") || s.includes("biology") || s.includes("chemistry") || s.includes("physics"))
    return "leaf";
  if (s.includes("english") || s.includes("reading") || s.includes("writing") || s.includes("literature"))
    return "coral";
  if (s.includes("history") || s.includes("social") || s.includes("civics")) return "amber";
  if (s.includes("language") || s.includes("spanish") || s.includes("french")) return "violet";
  return "slate";
}

export function encodeQuery(obj: Record<string, string | undefined>): string {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined && v !== "") p.set(k, v);
  }
  const s = p.toString();
  return s ? `?${s}` : "";
}
