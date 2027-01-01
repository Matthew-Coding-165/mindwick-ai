# Cue — Never wonder what's next.

Cue (also searched as **Cue AI**) is a subscription study app for middle and high school students. It connects **Gmail, Google Calendar, Google Docs/Drive and Google Classroom**, spots upcoming tests before they sneak up, turns what's due into **one tiny next step**, and helps students actually learn with step-by-step AI study help instead of just handing over answers.

- **Public repo:** https://github.com/Matthew-Coding-165/cue-study
- **Temporary live demo (Cloudflare Quick Tunnel):** https://reflections-hung-wait-marilyn.trycloudflare.com
  - The tunnel points at this Mac and only lives while it is running; the address changes if the tunnel restarts.
  - For a permanent public URL + custom domain, see [Going live](#going-live-a-real-public-website-and-domain).

## What's in the app

| Tab | What it does |
| --- | --- |
| **Today** | Two sub-tabs: **Now** shows one two-minute first step on the Now card plus an **Up next** list of what's on deck. **School** shows school mail turned into one-tap tasks, upcoming calendar events and recent class docs. Fits one desktop screen. |
| **Suggestions** | Cross-source inference: Cue scans Gmail, Calendar, Docs and Classroom for clues pointing to the same test (for example 2 emails + a study guide + slides + a calendar exam + a Classroom review → *"Cue assumes you have an upcoming Science test on animals"*), shows the evidence, infers a likely test shape and builds 3 prep tasks. A **"Cue missed a test"** form asks for school, grade, subject, topic and date. |
| **Ask Cue** | Explain, Step-by-step, Quiz me and Flashcards from text or a photo. Shows reasoning, a common trap, a quick check and follow-ups. It won't sit an exam or impersonate the student. |
| **Planner** | One week, seven day columns, inbox for undated tasks, done → handed-in states. |
| **Focus** | 2 / 15 / 25 / 45-minute timer, tiny-step checklist, optional ambient noise, session log, no shame streaks. |
| **Library** | Two tabs: **Saved helps** and **Class docs**, with search across the active tab. |
| **Connectors** | Four tabs — **Gmail · Calendar · Docs · Classroom** — with real app logos, demo data until Google is connected, read-only status, and a 4-step in-app Google setup guide. |
| **Settings** | Five short tabs: **You** (name, grade, school), **Look** (six colour themes), **Plan** (usage + Cue Plus), **AI** (NVIDIA NIM setup), **Data** (export / delete). |

### Simple by design

- **Motto:** *Never wonder what's next.*
- **More tabs, less scrolling:** Today, Settings, Connectors and Library each use accessible tabs (arrow keys work) so every screen stays short. Today fits a 1440×900 screen without scrolling.
- **Colour themes:** Settings → **Look** has six palettes — Lime, Ocean, Grape, Sunset, Berry and Mint. Picking one switches buttons, highlights, tags, the sidebar and the landing page instantly. The choice persists in `localStorage` and is applied before first paint (no flash).
- **Accessible:** skip link, semantic landmarks, WAI-ARIA tabs with roving focus, focus-trapped modals, visible focus rings, text contrast ≥ 4.5:1 for normal text, touch targets ≥ 24px, reduced-motion support. Audited with axe-core (0 WCAG A/AA/2.2 AA violations on tested pages) and a custom contrast checker.
- **AI in about 2 minutes:** Settings → **AI** → **Connect AI with NVIDIA** gives three plain steps with a button to open NVIDIA, paste the `nvapi-...` key and click **Save & test key**. No config files or terminal.
- **Google in about 5 minutes:** Connectors → **Connect Google Workspace** opens a 4-step guide with direct links to create a Google Cloud project, enable the four APIs, create the sign-in key, copy the exact redirect address with one button, and paste the Client ID + Secret back into Cue.
- **No dead ends:** if Cue can't infer tests, Suggestions explains why and offers **"Cue missed a test"**. If Google sign-in isn't configured yet, Login points to the demo instead of a dead button.

### How it makes money

| Plan | Price | What you get |
| --- | --- | --- |
| **Free** | $0 | Planner, Now card, tiny steps, Focus, Library, read-only connectors, Suggestions, **5 AI helps per day** |
| **Cue Plus** | **$4.99/month** or **$34.99/year** after a 7-day free trial | Unlimited AI helps, photo questions, all study modes, follow-ups, one plan on every device |

The 6th AI request of the day for a free user opens the upgrade dialog. No ads for minors, no selling student data, cancel any time.

## Run it locally

Requirements: Node.js 22+ and npm.

```bash
npm install
npm run dev        # http://localhost:3000
```

Open http://localhost:3000 → **Try the live demo**. No configuration is needed to try every screen: the AI uses a built-in demo tutor, connectors use sample data, and upgrades activate in demo mode.

Production build:

```bash
npm run build
npm run start      # http://localhost:3000
```

## AI setup (NVIDIA NIM — primary)

Cue is built around **NVIDIA NIM** with **Nemotron 3 Ultra 550B A55B** (`nvidia/nemotron-3-ultra-550b-a55b`) — OpenAI-compatible at `https://integrate.api.nvidia.com/v1` with a free developer API key.

**Easiest way (in the app):** Settings → **AI** → **Connect AI with NVIDIA**.

1. Click **Open Nemotron 3 Ultra on NVIDIA**, sign in / create a free NVIDIA account, copy an API key (`nvapi-...`).
2. Paste it into Cue and click **Save & test key**. Cue verifies it with a small live request, then saves it server-side.
3. Photo questions use `nvidia/nemotron-3.5-super-vl-120b-a12b` by default (configurable with `NVIDIA_VISION_MODEL`). Text questions use Nemotron 3 Ultra.

**Developer way (environment variables):**

```bash
NVIDIA_API_KEY=nvapi-...
NVIDIA_MODEL=nvidia/nemotron-3-ultra-550b-a55b
NVIDIA_VISION_MODEL=nvidia/nemotron-3.5-super-vl-120b-a12b
# optional fallbacks if NVIDIA isn't set:
# AI_API_KEY / AI_BASE_URL / AI_MODEL (any OpenAI-compatible endpoint), OPENAI_API_KEY, GEMINI_API_KEY
```

Note: NVIDIA's free developer API is a shared trial tier (rate limits apply, and NVIDIA's trial terms allow it to use prompts/outputs to improve its products). For a commercial launch, review current NVIDIA terms or use a paid/enterprise endpoint.

## Google connector setup (in about 5 minutes)

**In the app:** Connectors → **Connect Google Workspace**. The guide links to:

1. Google Cloud project creation.
2. Gmail API, Google Calendar API, Google Drive API and Google Classroom API — enable each.
3. Google Auth Platform → Clients → Create client → Web application, with the redirect address Cue shows and copies for you (`https://your-domain/api/auth/google/callback`). If Google asks for a consent screen, choose External, add your app name and email, and add your own Gmail as a Test user.
4. Paste the Client ID and Client Secret into Cue → **Save & connect Google**.

For developers, `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` env vars work too; in-app setup takes priority.

**Google verification:** while the OAuth app is in Testing mode only listed test users can connect. Public launch beyond your test users requires Google OAuth verification (Gmail/Drive/Classroom scopes are restricted/sensitive). Cue asks for read-only scopes only.

## Billing setup (Stripe)

- Without Stripe keys, **Start 7-day free trial** activates Plus instantly in demo mode (no card, no revenue).
- With `STRIPE_SECRET_KEY`: Cue creates real Stripe Checkout subscriptions ($4.99/mo, $34.99/yr, 7-day trial) with inline prices — no price IDs to create.
- Add a webhook for `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated` and `customer.subscription.deleted` to `https://your-domain/api/billing/webhook`, and put its signing secret in `STRIPE_WEBHOOK_SECRET`.
- Enable the Stripe **Customer portal** so the Settings "Manage billing" button works.

## SEO — ready to be found as "Cue AI"

The landing page ships everything search engines need once it's on a real domain:

- `<title>` and meta description naming **Cue AI**, plus keywords, author, canonical URL.
- Open Graph + Twitter card with `public/og.png` (1200×630).
- JSON-LD structured data: `WebSite`, `Organization`, `SoftwareApplication` (with Free / $4.99 / $34.99 offers) and `FAQPage` matching the on-page FAQ.
- `robots.txt` (allows the landing; blocks `/app` and `/api`), `sitemap.xml`, and `llms.txt` for AI search tools.
- Semantic headings, one `<h1>`, descriptive link text and fast server-rendered content.
- Canonical, OG and JSON-LD URLs are built from `APP_URL` at request time, so they follow the live domain (no rebuild needed).

Search engines only index the live site at a stable domain. See the next section, then follow [DEPLOYMENT.md](./DEPLOYMENT.md) Step 4 to submit it in Google Search Console.

## Going live: a real public website and domain

Everything is prepared for one-click Render deployment (`render.yaml` + `Dockerfile` with a persistent disk). The only steps that need **your** login are:

1. **Host it.** Go to Render → **New → Blueprint** → pick `Matthew-Coding-165/cue-study`. Render reads `render.yaml`, builds the Dockerfile and mounts a 1 GB disk at `/app/data`. Persistent disks need Render's paid Starter plan (about $7/month).
2. **Set the URL.** In Render, set `APP_URL` to `https://cue-study.onrender.com` (or your custom domain) and redeploy/restart. In-app setup for AI/Google works right after deploy, or you can set env vars (`NVIDIA_API_KEY`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`).
3. **Add a custom domain** (recommended, about $10–$15/year): Render → Settings → Custom Domains, then add the DNS records at your registrar. Update `APP_URL` to the custom domain.
4. **Get found on Google:** add the domain to Google Search Console, submit `https://yourdomain.com/sitemap.xml`, and request indexing for the homepage. Ranking for "cue ai" takes time and links; being indexed is quick.

Detailed click-by-click steps are in [`DEPLOYMENT.md`](./DEPLOYMENT.md).

## Tests

With the production server running on port 3000 and a clean demo store (`rm -f data/store.json`):

```bash
npm run typecheck
npm run test:e2e      # desktop: SEO endpoints + JSON-LD, auth, tabs, logos, capture, hand-in, 5-help cap, upgrade, timer,
                      # connectors tabs + Google guide, Suggestions inference + missed-test flow, planner, library tabs + search,
                      # settings tabs, keyboard tab nav, colour themes (apply, persist, reset), NVIDIA setup validation
npm run test:mobile   # 390×844: overflow + bottom nav + Today tabs + connector/library/settings tabs + all pages + screenshots
```

Screenshots from the rendered passes live in `reports/design-evidence/` (git-ignored); the design evidence record is `reports/design-evidence.json`.

## Project map

```text
app/
  page.tsx                 landing (motto, features, connectors, Ask Cue, pricing, FAQ, JSON-LD, runtime metadata)
  layout.tsx               root metadata, theme no-flash script, PWA
  robots.ts, sitemap.ts    generated at request time from APP_URL
  login/page.tsx           Google sign-in + demo entry
  privacy/page.tsx         privacy policy (template — review before launch)
  terms/page.tsx           terms of service (template — review before launch)
  app/
    page.tsx               Today (Now / School tabs)
    suggestions/           test inferences + missed-test form
    ask/                   Ask Cue
    planner/               week planner
    focus/                 focus timer
    library/               Library (Saved helps / Class docs tabs)
    connectors/            Gmail / Calendar / Docs / Classroom tabs + Google setup guide
    settings/              Settings tabs: You · Look · Plan · AI · Data
  api/
    setup/ai/              save + verify NVIDIA key (server-side)
    setup/google/          save Google OAuth client credentials (server-side)
    suggestions/           scans connectors + reported tests → ranked suggestions
    reported-tests/        create/delete "Cue missed a test" entries
    ai/ask/                tutor endpoint (5/day free cap + live/demo)
    tasks/, connectors/, billing/, account/, auth/, dashboard/, library/, focus/, me/, health/
components/                AppShell, page clients, Tabs, ThemePicker, AiSetupModal, GoogleSetupModal, BrandLogo, …
lib/
  seo.ts                   shared site title/description/keywords + runtime siteUrl()
  themes.ts                colour palettes + applyTheme()
  insights.ts              cross-source inference (clusters, test shape, prep tasks)
  ai.ts                    NVIDIA NIM client + demo tutor
  google.ts                OAuth helpers + stored credentials
  config.ts                client config, public URL derivation
  store.ts                 JSON file store (data/store.json or CUE_DATA_DIR)
  demo.ts                  time-relative demo tasks + connectors data
  connectors.ts            live Google sync + cache
  types.ts, format.ts, steps.ts, auth.ts, http.ts, client.ts
public/
  logos/                   real app logos (Gmail, Calendar, Docs, Slides, Sheets, Drive, Classroom, NVIDIA)
  og.png                   1200×630 social share image
  llms.txt                 plain-text site summary for AI search tools
  manifest.webmanifest, sw.js, icons/
scripts/e2e-smoke.mjs, scripts/e2e-mobile.mjs
Dockerfile, docker-compose.yml, render.yaml, .env.example, DEPLOYMENT.md
```

## Platform support (iOS, Android, computers)

- **iPhone/iPad:** Safari → Share → **Add to Home Screen**.
- **Android:** Chrome install prompt; opens full-screen with bottom navigation.
- **Computers:** any modern browser; installable in Chrome/Edge.

## Important limits before a public launch

- **Storage:** single JSON file store (`data/store.json` or `CUE_DATA_DIR`). Needs one always-on container with a persistent disk (Render/Railway/Fly/VPS). Not for Vercel/Netlify serverless without moving to Postgres/Redis.
- **Demo account is shared:** every visitor who clicks "Explore the demo" uses the same demo user (Alex), so demo tasks, settings and in-app credentials are shared. Before a real public launch, set AI/Google env vars and consider putting in-app setup behind an owner/admin role.
- **Google OAuth verification:** required before public users outside your test list can connect Google accounts.
- **NVIDIA free tier:** shared trial capacity, may be rate-limited, terms can change. Test before relying on it at scale.
- **AI quality:** Nemotron 3 Ultra is a text model; photo questions depend on the separate vision model. Always check AI output.
- **Stripe:** without keys, upgrades are demo-only. With keys, add the webhook and test with Stripe test cards first.
- **Legal:** privacy and terms pages are starting templates, not legal advice. Replace `support@cue.study` with a real support address and review COPPA/FERPA/state student-privacy obligations.
- **Rate limiting/abuse:** free-tier gating exists, but no global rate limiter, email verification or CAPTCHA yet. Add those before a large launch.
- **Logos:** Gmail, Google Calendar, Google Docs, Google Slides, Google Sheets, Google Drive, Google Classroom and NVIDIA logos are trademarks of their respective owners, used only to identify integrations. App icons are original.
