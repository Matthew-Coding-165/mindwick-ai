# Cue — School, already sorted.

Cue is a subscription study app that connects students' school tools (**Gmail, Google Calendar, Google Docs/Drive, Google Classroom**), turns what's due into **one small next step**, and provides **Gauth-style study help with follow-through** — explain, step-by-step, quiz and flashcards — instead of just handing over answers.

It is a cross-platform **installable web app (PWA)** that works on **iPhone, Android, Chromebook, Mac and Windows**, so one codebase covers phones and computers.

> **Live demo (temporary tunnel):** https://bracelet-formation-craig-wider.trycloudflare.com  
> The tunnel points at this machine and only lives while it is running. See [`DEPLOYMENT.md`](./DEPLOYMENT.md) for a permanent public URL and custom domain.

## What's in the app

| Area | What it does |
| --- | --- |
| **Today** | A "Now" card with one 2-minute first step, later tiny steps, "I'm stuck" help, today's plan, upcoming calendar events, school emails turned into one-tap tasks, and recent class docs |
| **Ask Cue** | Gauth-style study help in four modes: Explain, Step-by-step, Quiz me, Flashcards. Accepts text **or a photo**, shows reasoning, a common trap, a quick check and suggested next steps. Never sits exams or impersonates the student |
| **Planner** | Week view of every task, inbox strip for undated tasks, done / handed-in states, add a task to any day |
| **Focus** | 2 / 15 / 25 / 45-minute timer, tiny-step checklist, ambient noise (generated in-browser), logged sessions, no shame streaks |
| **Library** | Saved AI helps (searchable, expandable) and recent connected Docs/Sheets/Slides, with one-tap "Study with Cue" |
| **Connectors** | Built-in read-only Gmail, Google Calendar, Google Docs/Drive and Google Classroom connections, demo data when Google isn't configured, sync, disconnect, privacy panel, roadmap |
| **Settings** | Name, grade (auto-selects Together / Co-pilot / Solo mode), plan and usage, billing portal, connector status, data export, account deletion |
| **Auth** | Continue with Google (when OAuth keys are set) or one-tap demo workspace |
| **Billing** | Stripe Checkout subscriptions with 7-day trial ($4.99/mo or $34.99/yr), Stripe billing portal, webhook for subscription updates/cancellations; instant demo activation when Stripe isn't configured |
| **PWA** | Web app manifest, service worker, install icons, Apple touch icon, standalone display, theme color, mobile bottom navigation |

### How it makes money

| Plan | Price | What you get |
| --- | --- | --- |
| **Free** | $0 | Full planner, Now card, tiny steps, focus timer, Library, read-only connectors, **3 AI helps per day** |
| **Cue Plus** | **$4.99/month** (your $5 plan) or **$34.99/year** after a 7-day free trial | **Unlimited AI helps**, photo questions with live vision AI, all study modes, follow-up questions, one plan on every device |

Free users hit the upgrade dialog on their 4th AI help of the day. No ads for minors, no selling student data, cancel in two taps.

## Run it locally

Requirements: Node.js 22+ (built on Node 26) and npm.

```bash
npm install
cp .env.example .env.local   # optional: add AI, Google and Stripe keys
npm run dev                  # http://localhost:3000
```

Open http://localhost:3000 → **Try the live demo** for the full workspace with sample data, or **Continue with Google** once OAuth keys are configured.

Production build:

```bash
npm run build
npm run start                # http://localhost:3000
```

### What works without keys

| Integration | No keys (demo mode) | With keys |
| --- | --- | --- |
| **AI tutor** | Built-in sample tutor (linear equations, photosynthesis, water cycle, generic scaffolding, quiz, flashcards). Honest "Demo tutor" labels | Any OpenAI-compatible Chat Completions endpoint, including OpenAI or Gemini's OpenAI-compatible endpoint. Supports photos with a vision-capable model |
| **Google connectors** | Realistic time-relative demo Gmail, Calendar, Docs, Classroom data; "Add task" on emails works | Real Google OAuth 2.0 (read-only scopes). Gmail metadata, Calendar events, Drive docs with recent Google Doc text excerpts, Classroom courses + coursework |
| **Billing** | Upgrade activates Plus instantly (demo mode, no card) | Stripe Checkout subscription + billing portal + webhook |

Copy `.env.example` to `.env.local` and fill in what you have:

```bash
APP_URL=http://localhost:3000
AI_API_KEY=            # or OPENAI_API_KEY / GEMINI_API_KEY
AI_MODEL=              # e.g. gpt-4.1-mini or gemini-2.5-flash
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
```

## Tests

With the production server running on port 3000 and a clean demo store (`rm -f data/store.json`):

```bash
npm run typecheck
node scripts/e2e-smoke.mjs     # desktop end-to-end: auth, capture, hand-in, AI, upgrade, focus, connectors, planner, library, settings
node scripts/e2e-mobile.mjs    # mobile 390×844 overflow + navigation + screenshots
```

Screenshots from the rendered passes live in `reports/design-evidence/`.

## Project map

```text
app/
  page.tsx                 landing page
  login/page.tsx           Google sign-in + demo entry
  privacy/page.tsx         privacy policy (template — review before launch)
  terms/page.tsx           terms of service (template — review before launch)
  app/                     authenticated workspace
    page.tsx               Today
    ask/                   Ask Cue (AI study help)
    planner/               week planner
    focus/                 focus timer
    library/               saved helps + connected docs
    connectors/            Gmail, Calendar, Docs, Classroom
    settings/              profile, plan, billing, data
  api/
    auth/                  demo session, Google OAuth, logout
    ai/ask/                tutor endpoint (free cap + live/demo)
    tasks/                 CRUD + step toggles + statuses
    connectors/            sync + disconnect
    billing/               checkout, complete, portal, downgrade, webhook
    account/               export + delete
    dashboard/, library/, focus/, me/, health/
components/                React client components (AppShell, pages, modals)
lib/
  store.ts                 JSON file store (data/store.json or CUE_DATA_DIR)
  demo.ts                  time-relative demo tasks + connector data
  ai.ts                    OpenAI-compatible client + demo tutor
  connectors.ts            live Google API sync + caching
  google.ts                OAuth helpers
  auth.ts                  session cookies + users
  types.ts, format.ts, steps.ts, config.ts, http.ts, client.ts
public/
  manifest.webmanifest, sw.js, icons/
scripts/
  e2e-smoke.mjs, e2e-mobile.mjs
Dockerfile, docker-compose.yml, render.yaml
DEPLOYMENT.md              how to put it online with a custom link
```

## Platform support (iOS, Android, computers)

- **iPhone/iPad:** open in Safari → Share → **Add to Home Screen**. Uses the Apple touch icon, safe-area padding and standalone display.
- **Android:** Chrome shows an install prompt for the PWA; it opens full-screen with the bottom navigation.
- **Computers:** works in any modern browser on macOS, Windows, Linux and Chromebooks. Chrome/Edge can install it as a desktop app.
- **Native App Store / Play Store builds** are not included. The PWA is the fastest path to all platforms; the Next.js API can later back a Capacitor or React Native wrapper if you need store distribution.

## Important limits (read before taking real payments)

- **Storage:** this MVP uses a single JSON file store. It works on a single always-on container with a persistent disk (Render, Railway, Fly.io, VPS). It is **not** suitable for Vercel/Netlify serverless functions without moving storage to Postgres/Redis. See [`DEPLOYMENT.md`](./DEPLOYMENT.md).
- **Google OAuth verification:** Gmail, Drive and Classroom scopes are restricted/sensitive. For public use outside your test users, Google Cloud requires OAuth app verification (and possibly a security assessment). The Google button only works for users added as test users until verification is complete.
- **AI keys:** without an AI key the demo tutor answers sample/simple prompts. Add a key for real Gauth-style photo and free-form help. Check your AI provider's student-data terms.
- **Stripe:** without keys, upgrades are demo-only. With live keys, subscriptions are real; add the webhook endpoint so cancellations/updates stay in sync. The local `plan` field is only a cache of Stripe's state.
- **Legal:** privacy and terms pages are starting templates, not legal advice. Replace `support@cue.study` with a real support address, and review COPPA/FERPA/state student-privacy obligations before marketing to schools or children under 13.
- **Rate limiting/abuse:** the MVP has basic free-tier gating but no global rate limiting, email verification or CAPTCHA. Add those before a large public launch.

## Deploy it publicly

See [`DEPLOYMENT.md`](./DEPLOYMENT.md) for a step-by-step Render/Railway/VPS deployment, Stripe and Google Cloud setup, custom domain instructions, and a pre-launch checklist.
