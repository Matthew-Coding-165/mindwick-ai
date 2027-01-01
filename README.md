# Kokako AI — Never wonder what's next.

Kokako (searched as **Kokako AI**) is a subscription study app for middle and high school students. It connects **Gmail, Google Calendar, Google Docs/Drive and Google Classroom**, spots upcoming tests before they sneak up, turns what's due into **one tiny next step**, helps students learn with step-by-step AI study help, and includes a limited **AI Humanizer** that makes their own writing sound natural.

- **Public repo (GitHub):** https://github.com/Matthew-Coding-165/kokako-ai
- **Stable public page (GitHub Pages, static overview + link to the live app):** https://matthew-coding-165.github.io/kokako-ai/
  - Search engines can index this page right away. Its buttons open the live app below.
- **Temporary live app (Cloudflare Quick Tunnel):** https://surround-pipeline-clara-moss.trycloudflare.com
  - The tunnel points at this Mac and only lives while it is running; the address changes if the tunnel restarts. For a permanent live URL + custom domain, see [Going live](#going-live-a-real-public-website-and-domain).

## Why "Kokako"?

"Cue AI" (and the other candidates we checked — Studora, Studeo, StudyMint, Nextora, Swotly, Studia, Studaro, Studivia, Quoll, Kinglet and more) were already used by other apps. So we renamed to **Kokako AI** — named after the kōkako, a rare New Zealand forest bird known for a song that carries across the forest.

How the name was checked (Jan 2026):

- Web searches for `"Kokako AI"` returned no AI/study product using the name (results were Koko/Kooko AI, unrelated).
- GitHub search for `kokako` and `kokako-ai` returned no repositories.
- npm: `kokako-ai` was unregistered (404); the `.ai` WHOIS registry returned "Domain not found" for `kokako.ai`.
- `kokako.com` and `kokako.io` belong to unrelated businesses (a New Zealand coffee roaster and others), and "Kokako" is a real bird name — so it is unique in the study-AI space, but **check trademarks and domain availability yourself before a commercial launch**. We have not purchased any domain.

## What's in the app

| Tab | What it does |
| --- | --- |
| **Today** | Two sub-tabs: **Now** shows one two-minute first step on the Now card plus an **Up next** list. **School** shows school mail turned into one-tap tasks, upcoming calendar events and recent class docs. Fits one desktop screen. |
| **Suggestions** | Cross-source inference: scans Gmail, Calendar, Docs and Classroom for clues pointing to the same test (e.g. *"Kokako assumes you have an upcoming Science test on animals"*), shows the evidence, infers a likely test shape and builds 3 prep tasks. A **"Kokako missed a test"** form asks for school, grade, subject, topic and date. |
| **Ask Kokako** | Explain, Step-by-step, Quiz me and Flashcards from text or a photo. Shows reasoning, a common trap, a quick check and follow-ups. Won't sit an exam or impersonate the student. |
| **Humanizer** | New, deliberately limited: paste your own draft and get it back natural in a **Natural**, **Casual** or **Concise** voice. Same facts, stiff AI-ish phrases removed, robot phrases highlighted, before/after word count, Copy and Edit-again. **3 free rewrites a day; 30 a day on Kokako Plus.** Free: $0; Plus: $4.99/mo or $34.99/yr. |
| **Planner** | One week, seven day columns, undated inbox, done → handed-in states. |
| **Focus** | 2 / 15 / 25 / 45-minute timer, tiny-step checklist, optional ambient noise, session log, no shame streaks. |
| **Library** | Two tabs: **Saved helps** and **Class docs**, with search. |
| **Connectors** | Four tabs — **Gmail · Calendar · Docs · Classroom** — real app logos, sample data until Google is connected, read-only status, 6-step in-app Google setup guide. |
| **Settings** | Five short tabs: **You** (name, grade, school), **Look** (six colour themes), **Plan** (AI + humanizer usage, upgrade), **AI** (NVIDIA NIM setup, mentions Humanizer), **Data** (export / delete). |

### Connection-first flow (no fake student data)

- **Landing** buttons ("Open in your browser" in the hero and final CTA, install-sheet fallback, FAQ and footer) all go to **`/login`**.
- **`/login`** asks you to connect school tools. With Google credentials configured it shows **Continue with Google** (read-only Gmail, Calendar, Docs and Classroom). Without server credentials yet it offers **Set up Google connectors** (opens the sample workspace → Connectors so the owner can paste the Google keys, then sign in with Google).
- **Sample preview is explicit only:** the sign-in page has a separate link, *Preview the sample workspace (not connected)*. It signs in as **Sample Student** (`sample@preview.kokako.ai`), shows a persistent **“Sample preview — not connected”** banner on every page, greets **“Sample preview.”**, and never pretends tools are connected.
- **The gate:** any real signed-in account that is missing **either** Google read-only access **or** an AI provider (for example the free NVIDIA key) sees only **`ConnectGate`** — *“Connect two things. Then you’re in.”* Step 1 is school stuff (Gmail, Calendar, Docs, Classroom); step 2 is the AI brain (NVIDIA). Nothing from the workspace is rendered until both are connected; the gate highlights the next step and each button opens a tiny-step guide.
- **Preview accounts never convert:** connecting Google from preview creates/attaches a separate real account instead of turning the sample account into a real one. Disconnecting Google from Connectors sends a real account back to the gate.

### The Humanizer, in detail

- **What it does:** rewrites the student's *own* draft to sound like a person wrote it — replacing stock AI phrases ("delve into", "tapestry", "furthermore", "it is important to note", "utilize", "seamless", "multifaceted", "navigate the landscape"…), adding natural contractions and varying the rhythm.
- **Tones:** Natural (default), Casual, Concise (trims filler and fillers like very/really/basically).
- **Live mode:** uses the same NVIDIA NIM connection as Ask Kokako with a strict "keep facts, names, numbers, citations and opinion; add nothing" prompt. **Demo mode (no key):** deterministic rule-based phrase cleanup, clearly labelled "Demo humanizer".
- **Limits:** Free = **3 rewrites/day**, Plus = **30 rewrites/day**. Usage resets daily and is stored per user (`humanizeUsesDate`, `humanizeUsesCount`). The 4th free rewrite returns `402 LIMIT_REACHED` and opens the upgrade dialog.
- **Guardrails:** the UI and prompt state it is for the student's own writing, not to fake someone else's work or dodge AI detectors — it makes their draft clearer, not dishonest.
- **API:** `POST /api/humanize` `{ text, tone }` → `{ result: { rewritten, source, tells, notes, wordsBefore, wordsAfter }, user, remaining, limit }`. Validation: 30–4,000 characters.
- **Result panel:** rewritten text, "Robot-ish phrases spotted in your draft", what changed, word counts, Copy and Edit-it-again.

### Landing page (Discord-inspired)

- Deep indigo/violet gradient hero with bold uppercase display type, lime italic accents, floating product mockups and little sparkles.
- Top bar: logo, Features / Humanizer / Connectors / Pricing / FAQ, Log in, **Open Kokako**.
- **Automatic device detection:** the landing reads the user agent and shows a visible line such as *"Detected: Mac · Chrome."* or *"Detected: Chromebook · Chrome."* with a hint tailored to that device and browser. Supported targets: iPhone, iPad, Android phone/tablet, **Chromebook (ChromeOS)**, Windows, Mac and Linux, across Chrome, Edge, Safari, Firefox, Samsung Internet and Opera.
- Two buttons (hero and again at the bottom):
  - **Open in your browser** → `/login` (connect-first sign-in; the explicit sample-preview link lives there).
  - **Download for Mac / Windows / Linux / iPhone / iPad / Android** or **Install on your Chromebook** (auto-detected) → if the browser fires `beforeinstallprompt` it triggers the real install prompt; otherwise it opens a step-by-step install sheet for that exact device (e.g. for a Chromebook: address-bar install icon or ⋮ → *Cast, save and share* → *Install page as app* → lands in the Launcher and shelf). Firefox users are told to switch to Chrome/Edge; Safari users get *File → Add to Dock*. It's a PWA, so it installs straight from the browser as a real app — no app store, no fake binary.
- **Installable app (PWA) on every device:** manifest with shortcuts, maskable icons, rich install screenshots (`public/screenshots/` — Today wide, Humanizer wide, Today mobile) and `display_override`; installs to the home screen on iOS/Android, the Launcher/shelf on Chromebooks, and as a standalone desktop window on Windows, Mac and Linux. (True App Store / Play Store binaries need developer accounts, code signing and store review — not something that can be produced from this machine.)
- Four big gradient panels (Today, Suggestions, Humanizer, Connectors + Ask Kokako), pricing cards, FAQ accordion, final CTA and footer with the GitHub link.

### Simple, themed and accessible

- **Motto:** *Never wonder what's next.*
- **More tabs, less scrolling:** Today, Settings, Connectors and Library each use accessible tabs (arrow keys work). Today fits a 1440×900 screen without page scroll.
- **Colour themes:** Settings → Look has six palettes — Lime, Ocean, Grape, Sunset, Berry, Mint. One click switches buttons, highlights, tags, the sidebar and the landing page; stored in `localStorage` and applied before first paint.
- **Accessibility:** axe-core (WCAG A/AA/2.2 AA + best practice) reports **0 violations** on the landing page, install modal, login (normal + OAuth error), two-step connect gate, all 6 steps of the Google wizard, the NVIDIA setup modal, Today with the sample-preview banner, Connectors, Settings, Suggestions + report modal, Ask Kokako, Humanizer, Planner, Focus and Library. Text contrast ≥ 4.5:1 for normal text, tablists with roving focus, focus-trapped modals, skip link, ≥ 24px targets, reduced-motion support.

### How it makes money

| Plan | Price | What you get |
| --- | --- | --- |
| **Free** | $0 | Planner, Now card, tiny steps, Focus, Library, read-only connectors, Suggestions, **5 AI helps/day**, **3 humanizer rewrites/day** |
| **Kokako Plus** | **$4.99/month** or **$34.99/year** after a 7-day free trial | Unlimited AI helps, photo questions, all modes, follow-ups, **30 humanizer rewrites/day**, one plan on every device |

The 6th AI help of the day opens the upgrade dialog; so does the 4th humanizer rewrite. No ads for minors, no selling student data, cancel any time.

## Run it locally

Requirements: Node.js 22+ and npm.

```bash
npm install
npm run dev        # http://localhost:3000
```

Open http://localhost:3000 → **Open in your browser** → **`/login`**. No configuration is needed to look around: choose **Preview the sample workspace (not connected)** for the clearly labelled sample student (demo AI, rule-based humanizer, sample connectors, demo upgrades). A real account requires both a Google OAuth client (below) and an NVIDIA key (or another AI env key); until both are connected the app shows only the two-step connect gate.

```bash
npm run build
npm run start      # http://localhost:3000
```

## AI setup (NVIDIA NIM — required for real accounts; powers Ask Kokako + the Humanizer)

Kokako's AI is **NVIDIA NIM** with:

- **Text + reasoning:** `nvidia/nemotron-3-ultra-550b-a55b` (Nemotron 3 Ultra 550B A55B), a text-only reasoning model on NVIDIA's free developer endpoint.
- **Vision (photo questions):** `nvidia/nemotron-3.5-super-vl-120b-a12b` (Nemotron 3.5 Super VL 120B), OpenAI-compatible with `image_url` content parts.
- **Base URL:** `https://integrate.api.nvidia.com/v1`, OpenAI-compatible `/chat/completions`.

**Easiest (in the app — 3 tiny steps, about 2 minutes):** on the connect gate click **Connect AI brain** (or Settings → **AI** → **Connect AI with NVIDIA**):

1. Open the NVIDIA API keys page: **https://build.nvidia.com/settings/api-keys** (or the model page **https://build.nvidia.com/nvidia/nemotron-3-ultra-550b-a55b** → **Get API Key**). Sign in or create a free NVIDIA account.
2. Click **Generate API Key** (it may say **Get API Key**), give it any name, then copy it. The key starts with `nvapi-` and is shown once (you can also set an optional expiry). Use it as `Authorization: Bearer nvapi-...`.
3. Paste it into Kokako and click **Save & test key**. Kokako makes a tiny live request before saving; the key is stored server-side in `data/store.json` and never returned to the browser.

**Why the request settings matter (bug fixed Jan 2026):**

- Nemotron 3 Ultra's schema requires **`temperature` > 0** and ≤ 1 (default 1). The old setup test sent `temperature: 0`, which NVIDIA rejects with **422** even for a valid key. Kokako now sends `temperature: 0.6` (0.4–0.75 for study modes/humanizer), `top_p: 0.95`, and `max_tokens: 128` for the setup test.
- Both Nemotron 3 models are **reasoning models with thinking ON by default** (`reasoning_effort: high`). With a small `max_tokens`, thinking can consume the whole budget and return empty/truncated `content`. Kokako sends `chat_template_kwargs: { enable_thinking: false }` on setup tests, Ask Kokako and Humanizer calls so the budget goes to the visible answer.

**Honest free-tier limits:**

- NVIDIA's free developer API is a **trial**, not for production. Most models are limited to about **40 requests per minute** (varies by model/traffic); there is no per-token bill.
- NVIDIA's **API Trial Terms** allow NVIDIA to collect prompts/outputs to improve its products, including AI models — **do not send personal/confidential data**. The in-app guide says this in plain words.
- For production/commercial launch, use NVIDIA AI Enterprise, a partner/paid endpoint, or self-host; review current NVIDIA terms first.
- In-app keys are workspace-wide (one key powers that Kokako server for all real accounts). For a public deployment prefer env vars and consider who can access setup.

**Environment variables:**

```bash
NVIDIA_API_KEY=nvapi-...
NVIDIA_MODEL=nvidia/nemotron-3-ultra-550b-a55b
NVIDIA_VISION_MODEL=nvidia/nemotron-3.5-super-vl-120b-a12b
# optional: point at a proxy/mock (tests use this)
# NVIDIA_BASE_URL=https://integrate.api.nvidia.com/v1
# optional fallbacks if NVIDIA isn't set:
# AI_API_KEY / AI_BASE_URL / AI_MODEL, OPENAI_API_KEY, GEMINI_API_KEY
```

## Google connector setup (about 5 minutes, 6 tiny steps)

**In the app:** **Connect school stuff** (gate step 1) or Connectors → **Connect Google Workspace** opens a one-thing-at-a-time wizard. Every step has one button and copy buttons where needed:

1. **Make a free Google project** — Google Cloud → **Create project**, name it `Kokako`, **Create**. No billing card needed.
2. **Turn on 4 school tools** — enable Gmail (`gmail.googleapis.com`), Calendar (`calendar-json.googleapis.com`), Drive (`drive.googleapis.com`) and Classroom (`classroom.googleapis.com`) APIs (click blue **Enable**; if it already says Manage/Disable it's on). Make sure the `Kokako` project is selected at the top.
3. **Tell Google who Kokako is** — Google Auth Platform (`https://console.cloud.google.com/auth/overview`) → **Get started**: app name `Kokako`, support email, Audience **External**, contact email, agree → **Create**.
4. **Add yourself as a test user** — **Audience** → **Test users** → **Add users** → your own Gmail → Save (`https://console.cloud.google.com/auth/audience`). While the app is in **Testing**, only listed test users can connect (up to 100), and test-user authorizations/refresh tokens **expire after 7 days** — you'll reconnect weekly. That's fine for you and friends; no Google verification needed under 100 users.
5. **Tick the 5 things Kokako may read** — **Data Access** → **Add or remove scopes** (`https://console.cloud.google.com/auth/scopes`) → paste each scope into **Manually add scopes** → **Add to table** → tick all 5 → **Update** → **Save**. Keep the basic Google email/profile/openid scopes ticked too. Kokako requests only read-only scopes:
   - `https://www.googleapis.com/auth/gmail.readonly`
   - `https://www.googleapis.com/auth/calendar.readonly`
   - `https://www.googleapis.com/auth/drive.readonly`
   - `https://www.googleapis.com/auth/classroom.courses.readonly`
   - `https://www.googleapis.com/auth/classroom.coursework.me.readonly`
6. **Make a sign-in key and paste it here** — **Clients** (`https://console.cloud.google.com/auth/clients`) → **Create client** → **Web application** → name it `Kokako` → under **Authorized redirect URIs** add the exact address shown in the wizard (`https://your-domain/api/auth/google/callback`; localhost is fine for local testing) → Create → copy the **Client ID** (`.apps.googleusercontent.com`) and **Client secret** (`GOCSPX-...`, shown at creation) and paste them into the wizard. Kokako stores them server-side and immediately starts Google OAuth.

**Site address changes:** the callback URL is derived from the live request host (`APP_URL` wins when set). If you switch tunnels/domains, paste the new redirect URI into the same Google client and save; otherwise Google returns `redirect_uri_mismatch` (the login page now explains this and the other common OAuth errors: invalid client, expired/reused code, access denied/test-user, org-internal, admin policy).

**Verification reality:** `gmail.readonly` and `drive.readonly` are **restricted** scopes; `calendar.readonly`, Classroom and basic profile scopes are **sensitive**. Under 100 users/personal testing, **no verification is needed**. If you click **Publish app** without verification, Google shows an unverified-app warning and caps you at 100 new users. Full verification needs brand + sensitive/restricted scope review plus a security assessment for restricted scopes — Google's FAQ estimates about 6 weeks for restricted-scope verification (sensitive ~10 business days, brand ~2–3 days). Env vars `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` also work; in-app setup takes priority.

## Billing setup (Stripe)

- Without keys, **Start 7-day free trial** activates Plus instantly in demo mode (no revenue).
- With `STRIPE_SECRET_KEY`: real Stripe Checkout subscriptions ($4.99/mo, $34.99/yr, 7-day trial, inline prices).
- Webhook: `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted` → `https://your-domain/api/billing/webhook`, secret in `STRIPE_WEBHOOK_SECRET`.
- Enable the Stripe Customer portal for "Manage billing".

## SEO — built to be found as "Kokako AI"

- `<title>` `Kokako AI — Never wonder what's next. | Study planner, AI tutor & humanizer`, meta description mentioning the Humanizer, keywords for "Kokako AI", "Kokako humanizer", "AI humanizer", "AI study planner" and more.
- Open Graph + Twitter cards with a custom 1200×630 `public/og.png`; canonical URL.
- JSON-LD: `WebSite`, `Organization`, `SoftwareApplication` (Free / $4.99 / $34.99 offers, feature list including the Humanizer, `sameAs` the GitHub repo) and `FAQPage`.
- `robots.txt` (blocks `/app` and `/api`), `sitemap.xml`, `llms.txt`.
- Canonical, OG, JSON-LD, robots and sitemap URLs are built per request from `APP_URL` (or `RENDER_EXTERNAL_URL`, or the request's forwarded host) so they follow whatever domain the app is served on.

Search engines only index a live site at a stable domain — see the next section, then follow [DEPLOYMENT.md](./DEPLOYMENT.md) Step 4 to submit it in Google Search Console. No one can guarantee a #1 ranking, but a unique name plus a matching GitHub repo (`kokako-ai`), README and site gives "kokako ai" a clear path once indexed.

## Going live: a real public website and domain

There is already a stable public page at **https://matthew-coding-165.github.io/kokako-ai/** (GitHub Pages, served from `docs/`): it describes Kokako AI, auto-detects the device and links straight to the live app. GitHub Pages is static, so the live app itself still needs a host with a server and persistent disk. Everything is prepared for one-click Render deployment (`render.yaml` + `Dockerfile` with a persistent disk). The only steps that need **your** login/payment:

1. **Host it.** Render → **New → Blueprint** → pick `Matthew-Coding-165/kokako-ai`. Render reads `render.yaml`, builds the Dockerfile and mounts a 1 GB disk at `/app/data` (needs Render's paid Starter plan, ~$7/month).
2. **Set `APP_URL`** to `https://kokako-ai.onrender.com` (or your domain) and restart. Add `NVIDIA_API_KEY`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` as you enable each.
3. **Custom domain (recommended):** at research time `kokako.ai` was unregistered — re-check availability at a registrar, buy it, add it in Render → Settings → Custom Domains, add the DNS records, then update `APP_URL`.
4. **Search Console:** add the domain, submit `https://yourdomain.com/sitemap.xml`, request indexing for the homepage.

Full click-by-click steps are in [`DEPLOYMENT.md`](./DEPLOYMENT.md).

## Tests

With the production server on port 3000 and a clean demo store (`rm -f data/store.json`):

```bash
npm run typecheck
npm run test:e2e      # desktop: landing SEO + JSON-LD + device detection + Chromebook emulation + install sheet,
                      # connect gate (Google-only vs both missing, nothing shown before connecting), Google 6-step wizard
                      # (including Data Access scopes + test-user 7-day note), NVIDIA 3-step guide, login → explicit
                      # sample preview banner/greeting, Today tabs, capture, hand-in,
                      # Humanizer (3/day cap, rewrite quality, upgrade on 4th, Plus raises to 30),
                      # Ask Kokako (5/day cap), upgrade, Focus timer, Connectors tabs + guide, Suggestions,
                      # Planner, Library tabs, Settings tabs + keyboard nav + colour themes + NVIDIA validation,
                      # OAuth error mapping
npm run test:mobile   # 390x844: overflow for landing/login/gate/Google & AI guides + every workspace page,
                      # bottom nav, tabs, preview banner, Humanizer rewrite on mobile, screenshots
```

To also verify the exact NVIDIA test payload against a local mock (the test spins up `127.0.0.1:3999` and asserts `temperature > 0`, `top_p: 0.95`, `enable_thinking: false`), start the server with `NVIDIA_BASE_URL=http://127.0.0.1:3999/v1` and run `MOCK_NVIDIA=1 npm run test:e2e`.

Screenshots land in `reports/design-evidence/` (git-ignored); the design evidence record is `reports/design-evidence.json`.

## Project map

```text
app/
  page.tsx                 Discord-style landing (hero, gradient panels, device CTAs, pricing, FAQ, JSON-LD)
  layout.tsx               root metadata, theme no-flash script, PWA
  robots.ts, sitemap.ts    per-request from APP_URL / forwarded host
  login/page.tsx           Google sign-in + explicit sample-preview entry + OAuth error messages
  privacy/page.tsx, terms/page.tsx   legal templates — review before launch
  app/
    page.tsx               Today (Now / School tabs)
    suggestions/           test inferences + missed-test form
    ask/                   Ask Kokako
    humanizer/             AI Humanizer (limited)
    planner/, focus/, library/, connectors/, settings/
  api/
    humanize/              limited humanizer endpoint (3/day free, 30/day Plus)
    ai/ask/                tutor endpoint (5/day free cap + live/demo)
    setup/ai/, setup/google/   in-app credential setup (server-side)
    suggestions/, reported-tests/, tasks/, connectors/, billing/, account/, auth/, dashboard/, library/, focus/, me/, health/
components/                AppShell, ConnectGate, DashboardClient, AskClient, HumanizerClient, LandingCtas, Tabs,
                           ThemePicker, AiSetupModal, GoogleSetupModal (6-step wizard), BrandLogo, Modal, …
lib/
  seo.ts                   shared title/description/keywords + per-request site URL
  themes.ts                colour palettes + applyTheme()
  limits.ts                daily allowances (5 AI helps / 3 humanizer free, 30 Plus)
  ai.ts                    NVIDIA NIM client, demo tutor, humanizer (live prompt + rule-based demo)
  insights.ts              cross-source inference (clusters, test shape, prep tasks)
  google.ts, config.ts, store.ts, demo.ts, connectors.ts, types.ts, format.ts, steps.ts, auth.ts, http.ts, client.ts
public/
  logos/                   real app logos (Gmail, Calendar, Docs, Slides, Sheets, Drive, Classroom, NVIDIA)
  og.png                   1200×630 social share image (Kokako)
  llms.txt, manifest.webmanifest, sw.js, icons/
scripts/e2e-smoke.mjs, scripts/e2e-mobile.mjs
Dockerfile, docker-compose.yml, render.yaml, .env.example, DEPLOYMENT.md
docs/                      GitHub Pages static overview page (index.html + og.png) linking to the live app
public/screenshots/        install screenshots referenced by the PWA manifest
```

## Platform support (iOS, Android, computers)

- **iPhone/iPad:** Safari → Share → **Add to Home Screen** (the landing "Download for iPhone/iPad" button explains this).
- **Android:** Chrome install prompt or ⋮ → **Install app**.
- **Mac/Windows/Linux:** Chrome/Edge address-bar install or menu → Install as app (Safari: File → Add to Dock).

## Important limits before a public launch

- **Storage:** single JSON file store (`data/store.json` or `KOKAKO_DATA_DIR`). Needs one always-on container with a persistent disk (Render/Railway/Fly/VPS); not for serverless hosts without moving to Postgres.
- **Sample preview is shared:** every visitor who chooses *Preview the sample workspace* uses the same sample user (`sample@preview.kokako.ai`, “Sample Student”), clearly labelled and never presented as connected. In-app Google/NVIDIA credentials saved in `data/store.json` are workspace-wide, so before a public launch prefer `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET`/`NVIDIA_API_KEY` env vars and restrict who can reach setup.
- **Humanizer:** demo/sample mode (no AI key) is rule-based and deliberately simple. Live mode quality depends on the model. Limits are per user per day; there is no global rate limiter yet.
- **Google OAuth verification:** only emails added as Test users can connect while the app is in Testing (authorizations expire after 7 days). Public launch beyond 100 users needs Google OAuth verification; Gmail/Drive read scopes are restricted and need a security assessment.
- **NVIDIA free tier:** trial only (~40 requests/minute for most models, varies), NVIDIA may collect prompts/outputs to improve its products, and production use needs NVIDIA AI Enterprise/partner/self-host. The in-app guide states this.
- **Stripe:** demo-only without keys; test with Stripe test cards first.
- **Legal:** privacy and terms are starting templates, not legal advice; replace `support@kokako.ai` with a real support address and review COPPA/FERPA/state obligations. "Kokako" is a real bird name — do a trademark check before launch.
- **Logos:** Gmail, Google Calendar, Google Docs, Google Slides, Google Sheets, Google Drive, Google Classroom and NVIDIA logos are trademarks of their owners, used only to identify integrations. App icons are original.
