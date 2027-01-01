import type { BrandName } from "@/components/BrandLogo";

export type ProviderId = "google" | "microsoft" | "schoology" | "canvas" | "moodle";
export type AppAuthKind = "oauth2" | "oauth1" | "token";

export interface ProviderApi {
  id: string;
  name: string;
  detail: string;
  /** OAuth scope / API endpoint hint shown to the user. */
  scope?: string;
  brand?: BrandName;
}

export interface ProviderDef {
  id: ProviderId;
  name: string;
  shortName: string;
  logo: string;
  blurb: string;
  authKind: AppAuthKind;
  authLabel: string;
  docsLabel: string;
  docsUrl: string;
  setupTime: string;
  readsOnly: string;
  apis: ProviderApi[];
}

export const PROVIDERS: ProviderDef[] = [
  {
    id: "google",
    name: "Google Workspace",
    shortName: "Google",
    logo: "/logos/google-drive.svg",
    blurb: "Gmail, Calendar, Docs/Drive and Classroom — the connection required before MindWick opens.",
    authKind: "oauth2",
    authLabel: "Google OAuth (read-only)",
    docsLabel: "Open Google Auth Platform",
    docsUrl: "https://console.cloud.google.com/auth/overview",
    setupTime: "about 5 minutes, once",
    readsOnly: "Read-only scopes; never sends email or edits files.",
    apis: [
      { id: "gmail", name: "Gmail", detail: "Emails mentioning assignments, tests and deadlines.", scope: "gmail.readonly", brand: "gmail" },
      { id: "calendar", name: "Google Calendar", detail: "Events and exam dates.", scope: "calendar.readonly", brand: "calendar" },
      { id: "drive", name: "Google Drive / Docs", detail: "Docs, Sheets, Slides and readings.", scope: "drive.readonly", brand: "drive" },
      { id: "classroom", name: "Google Classroom", detail: "Courses, coursework and due dates.", scope: "classroom.courses.readonly · coursework.me.readonly", brand: "classroom" },
    ],
  },
  {
    id: "microsoft",
    name: "Microsoft 365 & Education",
    shortName: "Microsoft",
    logo: "/logos/microsoft.svg",
    blurb: "Outlook, Calendar, OneDrive/Office files, Teams and To Do through Microsoft Graph.",
    authKind: "oauth2",
    authLabel: "Microsoft Entra ID OAuth",
    docsLabel: "Open Azure app registrations",
    docsUrl: "https://portal.azure.com/#view/Microsoft_AAD_RegisteredApps/ApplicationsListBlade",
    setupTime: "about 4 minutes, once for the workspace",
    readsOnly: "Read-only Microsoft Graph scopes; never sends mail or edits files.",
    apis: [
      { id: "outlook", name: "Outlook Mail", detail: "School emails, teacher notes and attachments.", scope: "Mail.Read" },
      { id: "calendar", name: "Outlook Calendar", detail: "Events, exams and reminders.", scope: "Calendars.Read" },
      { id: "onedrive", name: "OneDrive & Office files", detail: "Word, Excel, PowerPoint and Drive files.", scope: "Files.Read.All" },
      { id: "teams", name: "Microsoft Teams", detail: "Teams and channels you can see.", scope: "Team.ReadBasic.All" },
      { id: "todo", name: "Microsoft To Do", detail: "Tasks and homework lists.", scope: "Tasks.Read" },
      { id: "profile", name: "School account profile", detail: "Your name, email and organisation.", scope: "User.Read" },
    ],
  },
  {
    id: "schoology",
    name: "Schoology",
    shortName: "Schoology",
    logo: "/logos/schoology.svg",
    blurb: "Courses, assignments, grades, events and profile from your school's Schoology.",
    authKind: "oauth1",
    authLabel: "Schoology OAuth 1.0a",
    docsLabel: "Open Schoology developer portal",
    docsUrl: "https://developers.schoology.com/",
    setupTime: "about 3 minutes, once for the workspace",
    readsOnly: "Uses your school's approved Schoology API app; read-only requests.",
    apis: [
      { id: "courses", name: "Courses & sections", detail: "Classes, teachers and memberships.", scope: "GET /v1/users/{uid}/sections" },
      { id: "assignments", name: "Assignments", detail: "Due dates, descriptions and attachments.", scope: "GET /v1/sections/{id}/assignments" },
      { id: "grades", name: "Grades & submissions", detail: "Scores and submission status.", scope: "GET /v1/users/{uid}/grades" },
      { id: "events", name: "Calendar & events", detail: "School events and due dates.", scope: "GET /v1/sections/{id}/events" },
      { id: "profile", name: "Profile", detail: "Name, email and school.", scope: "GET /v1/users/me" },
    ],
  },
  {
    id: "canvas",
    name: "Canvas LMS",
    shortName: "Canvas",
    logo: "/logos/canvas.svg",
    blurb: "Connect any Canvas school with a personal access token from your Canvas account settings.",
    authKind: "token",
    authLabel: "Canvas personal access token",
    docsLabel: "Canvas API docs",
    docsUrl: "https://canvas.instructure.com/doc/api/",
    setupTime: "about 1 minute per student",
    readsOnly: "Read-only Canvas REST API calls with your token; revoke it in Canvas anytime.",
    apis: [
      { id: "courses", name: "Courses", detail: "Active classes and teachers.", scope: "GET /api/v1/courses" },
      { id: "assignments", name: "Assignments", detail: "Due dates and submission status.", scope: "GET /api/v1/users/self/todo" },
      { id: "calendar", name: "Calendar", detail: "Events and due dates.", scope: "GET /api/v1/calendar_events" },
      { id: "grades", name: "Grades", detail: "Current scores and feedback.", scope: "GET /api/v1/users/self/enrollments" },
      { id: "files", name: "Course files", detail: "Readings and handouts.", scope: "GET /api/v1/courses/{id}/files" },
    ],
  },
  {
    id: "moodle",
    name: "Moodle",
    shortName: "Moodle",
    logo: "/logos/moodle.svg",
    blurb: "Connect your school's Moodle with a web service token (site URL + token).",
    authKind: "token",
    authLabel: "Moodle web service token",
    docsLabel: "Moodle web services docs",
    docsUrl: "https://docs.moodle.org/en/Web_services",
    setupTime: "about 1 minute per student",
    readsOnly: "Read-only Moodle web service functions; revoke the token in Moodle anytime.",
    apis: [
      { id: "courses", name: "Courses", detail: "Enrolled classes and teachers.", scope: "core_enrol_get_users_courses" },
      { id: "assignments", name: "Assignments", detail: "Due dates and submission status.", scope: "mod_assign_get_assignments" },
      { id: "calendar", name: "Calendar", detail: "Upcoming events and deadlines.", scope: "core_calendar_get_action_events_by_timesort" },
      { id: "grades", name: "Grades", detail: "Course grades and feedback.", scope: "gradereport_user_get_grade_items" },
      { id: "files", name: "Files", detail: "Course files and readings.", scope: "core_course_get_contents" },
    ],
  },
];

export const COMING_SOON: Array<{ id: string; name: string; blurb: string }> = [
  { id: "clever", name: "Clever", blurb: "District roster, courses and SSO — needs a Clever district app." },
  { id: "powerschool", name: "PowerSchool", blurb: "Grades and assignments — needs district API access." },
  { id: "infinite-campus", name: "Infinite Campus", blurb: "Grades and assignments — needs district API access." },
  { id: "blackboard", name: "Blackboard Learn", blurb: "Courses and assignments — REST app registration required." },
];

export function providerById(id: ProviderId): ProviderDef {
  return PROVIDERS.find((p) => p.id === id) ?? PROVIDERS[0];
}
