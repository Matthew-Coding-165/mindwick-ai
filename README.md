# Cue — School, already sorted.

Cue is a subscription study app that connects a student's school tools (**Gmail, Google Calendar, Google Docs/Drive and Google Classroom**), turns what's due into **one small next step**, and helps them learn with **step-by-step AI study help** instead of just handing over answers.

It is a cross-platform **installable web app (PWA)** that works on **iPhone, Android, Chromebook, Mac and Windows** — one codebase for phones and computers.

> **Live demo (temporary tunnel):** https://alerts-message-nhs-monica.trycloudflare.com  
> The tunnel points at this machine and lives only while it is running. See [`DEPLOYMENT.md`](./DEPLOYMENT.md) for a permanent public URL and custom domain.

## What's in the app

| Area | What it does |
| --- | --- |
| **Today** | One "Now" card with a 2-minute first step, the rest of the tiny steps, today's plan, upcoming calendar events, school emails turned into one-tap tasks, and recent class docs |
| **Suggestions** | Cue's cross-source inference: it scans Gmail, Calendar, Docs and Classroom for clues that point to the same test (for example 2 emails + a study guide + slides + a calendar exam + a Classroom review → **"Cue assumes you have an upcoming Science test on animals"**), shows the evidence, infers a likely test shape, and builds 3 prep tasks. A **"Cue missed a test"** form asks for school, grade, subject, topic and date so Cue can add tests it missed or got wrong |
| **Ask Cue** | Explain, Step-by-step, Quiz me and Flashcards. Accepts text **or a photo**, shows reasoning, a common trap, a quick check and next steps. It will not sit exams or impersonate the student |
| **Planner** | Week view of every task, inbox for undated tasks, done / handed-in states, add a task to any day |
| **Focus** | 2 / 15 / 25 / 45-minute timer, tiny-step checklist, optional ambient noise, logged sessions, no shame streaks |
| **Library** | Searchable saved AI helps and connected Docs/Sheets/Slides with one-tap "Study with Cue" |
| **Connectors** | Read-only Gmail, Google Calendar, Google Docs/Drive and Google Classroom, with real app logos, demo data when Google isn't connected, sync, disconnect, privacy notes and a 4-step Google setup guide |
| **Settings** | Name, school, grade (auto-selects Together / Co-pilot / Solo mode), plan and usage, in-app **Connect AI with NVIDIA**, connector status, data export, account deletion |
| **Billing** | Stripe Checkout subscriptions with 7-day trial ($4.99/mo or $34.99/yr), billing portal, signed webhook; instant demo upgrade when Stripe isn't connected |

### Made simple for non-technical people

- **AI in about 2 minutes:** Settings → **Connect AI with NVIDIA** gives three plain steps with a button to open NVIDIA, copy the `nvapi-...` key, paste it into Cue and click **Save & test key**. No config files or terminal.
- **Google connectors in about 5 minutes:** Connectors → **Connect Google Workspace** opens a 4-step guide with direct links to create a Google Cloud project, enable the four APIs (real Gmail/Calendar/Drive/Classroom buttons), create the sign-in key, copy the exact redirect address with one button, and paste the Client ID + Secret back into Cue.
- **No dead ends:** if Cue infers no tests, the Suggestions page explains why and offers **"Tell Cue about a test"** with school, grade, subject, topic and date.
- **No config jargon on screen:** setup happens inside the app. Environment variables are optional for developers.

### How it makes money

| Plan | Price | What you get |
| --- | --- | --- |
| **Free** | $0 | Full planner, Now card, tiny steps, focus timer, Library, read-only connectors, Suggestions, **5 AI helps per day** |
| **Cue Plus** | **$4.99/month** (your $5 plan) or **$34.99/year** after a 7-day free trial | **Unlimited AI helps**, photo questions, all study modes, follow-up questions, one plan on every device |

The 6th AI request of the day for a free user opens the upgrade dialog. No ads for minors, no selling student data, cancel any time.

## Run it locally

Requirements: Node.js 22+ (built on Node 26) and npm.

```bash
npm install
npm run dev        # http://localhost:3000
```

Open http://localhost:3000 → **Try the live demo** for the full workspace with sample data. Nothing needs to be configured to try every screen: the AI uses a built-in demo tutor, connectors use realistic sample data, and upgrades activate in demo mode.

Production build:

```bash
npm run build
npm run start      # http://localhost:3000
```

## AI setup (NVIDIA NIM — primary)

Cue is built around **NVIDIA NIM** with **Nemotron 3 Ultra 550B A55B** (`nvidia/nemotron-3-ultra-550b-a55b`) — OpenAI-compatible at `https://integrate.api.nvidia.com/v1` with a free developer API key.

**Easiest way (in the app):**

1. Open **Settings → Connect AI with NVIDIA**.
2. Click **Open Nemotron 3 Ultra on NVIDIA**, sign in with a free NVIDIA account, and copy an API key (`nvapi-...`).
3. Paste it into Cue and click **Save & test key**. Cue verifies the key with a small live request, then saves it server-side.

Photo questions use `nvidia/nemotron-3.5-super-vl-120b-a12b` by default (configurable with `NVIDIA_VISION_MODEL`). Text questions use Nemotron 3 Ultra.

**Developer way (environment variables):**

```bash
NVIDIA_API_KEY=nvapi-...
NVIDIA_MODEL=nvidia/nemotron-3-ultra-550b-a55b
NVIDIA_VISION_MODEL=nvidia/nemotron-3.5-super-vl-120b-a12b
# optional fallbacks if NVIDIA isn't set:
# AI_API_KEY / AI_BASE_URL / AI_MODEL (any OpenAI-compatible endpoint), OPENAI_API_KEY, GEMINI_API_KEY
```

Note: NVIDIA's free developer API is a shared trial tier (rate limits and NVIDIA's trial terms apply, including possible prompt logging). For a commercial launch, check current NVIDIA terms or use a paid/enterprise NVIDIA endpoint.

## Google connector setup (in about 5 minutes)

**In the app:** Connectors → **Connect Google Workspace**. The guide links to:

1. Google Cloud project creation.
2. Gmail API, Google Calendar API, Google Drive API and Google Classroom API — enable each.
3. Google Auth Platform → Clients → Create client → Web application, with the redirect address Cue shows and copies for you (`https://your-domain/api/auth/google/callback`). If Google asks for a consent screen, choose External, add your app name and email, and add your own Gmail as a Test user.
4. Paste the Client ID and Client Secret into Cue → **Save & connect Google**.

For developers, `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` env vars work too; in-app setup takes priority.

**Google verification:** while the OAuth app is in Testing mode only listed test users can connect. Public launch outside your test users requires Google OAuth verification (Gmail/Drive/Classroom scopes are restricted/sensitive). Cue asks for read-only scopes only.

## Billing setup (Stripe)

- Without Stripe keys: clicking **Start 7-day free trial** activates Plus instantly in demo mode (no card, no revenue).
- With `STRIPE_SECRET_KEY`: Cue creates real Stripe Checkout subscriptions ($4.99/mo, $34.99/yr, 7-day trial) with inline prices — no price IDs to create.
- Add a webhook for `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, and `customer.subscription.deleted` to `https://your-domain/api/billing/webhook`, and put its signing secret in `STRIPE_WEBHOOK_SECRET`.
- Enable the Stripe **Customer portal** so the Settings "Manage billing" button works.

## Tests

With the production server running on port 3000 and a clean demo store (`rm -f data/store.json`):

```bash
npm run typecheck
npm run test:e2e      # desktop: auth, logos, capture, hand-in, 5-help cap, upgrade, timer, connectors, Google guide, Suggestions inference + missed-test flow, planner, library, settings, AI setup validation
npm run test:mobile   # 390×844: overflow + bottom nav + all pages + screenshots
```

Screenshots from the rendered passes live in `reports/design-evidence/`; the design evidence record is `reports/design-evidence.json`.

## Project map

```text
app/
  page.tsx                 landing page
  login/page.tsx           Google sign-in + demo entry
  privacy/page.tsx         privacy policy (template — review before launch)
  terms/page.tsx           terms of service (template — review before launch)
  app/
    page.tsx               Today
    suggestions/           Cue's cross-source test inferences + missed-test form
    ask/                   Ask Cue (AI study help)
    planner/               week planner
    focus/                 focus timer
    library/               saved helps + connected docs
    connectors/            Gmail, Calendar, Docs, Classroom + Google setup guide
    settings/              profile, plan, data, AI setup (NVIDIA NIM)
  api/
    setup/ai/              save + verify NVIDIA key (server-side)
    setup/google/          save Google OAuth client credentials (server-side)
    suggestions/           scans connectors + reported tests → ranked suggestions
    reported-tests/        create/delete "Cue missed a test" entries
    ai/ask/                tutor endpoint (5/day free cap + live/demo)
    tasks/, connectors/, billing/, account/, auth/, dashboard/, library/, focus/, me/, health/
components/                React client components (AppShell, pages, setup modals, BrandLogo, …)
lib/
  insights.ts              cross-source inference: clusters Gmail/Calendar/Docs/Classroom clues, test shape, prep tasks
  ai.ts                    NVIDIA NIM client + demo tutor
  google.ts                OAuth helpers + stored credentials
  config.ts                client config, public URL derivation
  store.ts                 JSON file store (data/store.json or CUE_DATA_DIR)
  demo.ts                  time-relative demo tasks + connectors data
  connectors.ts            live Google sync + cache
  types.ts, format.ts, steps.ts, auth.ts, http.ts, client.ts
public/
  logos/                   real app logos (Gmail, Google Calendar, Docs, Slides, Sheets, Drive, Classroom, NVIDIA)
  manifest.webmanifest, sw.js, icons/
scripts/e2e-smoke.mjs, scripts/e2e-mobile.mjs
Dockerfile, docker-compose.yml, render.yaml, .env.example, DEPLOYMENT.md
```

## Platform support (iOS, Android, computers)

- **iPhone/iPad:** Safari → Share → **Add to Home Screen**.
- **Android:** Chrome install prompt; opens full-screen with bottom navigation.
- **Computers:** any modern browser on macOS, Windows, Linux, Chromebooks; installable in Chrome/Edge.
- Native App Store / Play Store builds are not included; the PWA covers all platforms instantly.

## Important limits before a public launch

- **Storage:** single JSON file store in `data/store.json` (or `CUE_DATA_DIR`). Works on one always-on container with a persistent disk (Render/Railway/Fly/VPS). Not for Vercel/Netlify serverless without moving to Postgres/Redis.
- **Workspace-level setup:** in-app AI and Google credentials are saved for the whole Cue workspace in `data/store.json`. For a large public multi-user site, configure keys via environment variables and restrict Settings to the owner, or move setup behind an admin role. API keys are never returned to the browser.
- **Google OAuth verification:** required before public users outside your test list can connect Google accounts.
- **NVIDIA free tier:** shared trial capacity; may be rate-limited, and trial terms can change. Test before relying on it at scale.
- **AI quality:** Nemotron 3 Ultra is a text model; photo questions depend on the separate vision model. Always check AI output.
- **Stripe:** without keys, upgrades are demo-only. With keys, add the webhook and test with Stripe test cards first.
- **Legal:** privacy and terms pages are starting templates, not legal advice. Replace `support@cue.study` with a real support address and review COPPA/FERPA/state student-privacy obligations.
- **Rate limiting/abuse:** the app has free-tier gating but no global rate limiter, email verification or CAPTCHA yet. Add those before a large launch.
- **Logos:** Gmail, Google Calendar, Google Docs, Google Slides, Google Sheets, Google Drive, Google Classroom and NVIDIA logos are trademarks of their respective owners, used here only to identify integrations. App icons are original.

## Deploy it publicly

See [`DEPLOYMENT.md`](./DEPLOYMENT.md) for Render/Railway/VPS deployment, custom domain setup, Google Cloud + Stripe checklists and the launch checklist.
