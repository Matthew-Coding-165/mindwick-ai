# MindWick AI — Never wonder what's next.

MindWick (searched as **MindWick AI**) is a subscription study app for middle and high school students. It connects **Gmail, Google Calendar, Google Docs/Drive and Google Classroom**, spots upcoming tests before they sneak up, turns what's due into **one tiny next step**, gives **unlimited step-by-step homework help**, and includes an **AI Humanizer** that can learn the student's own writing voice.

- **Public repo (GitHub):** https://github.com/Matthew-Coding-165/mindwick-ai
- **Stable public page (GitHub Pages, static overview + link to the live app):** https://matthew-coding-165.github.io/mindwick-ai/
  - Search engines can index this page right away. Its buttons open the live app below.
- **Temporary live app (Cloudflare Quick Tunnel):** https://surround-pipeline-clara-moss.trycloudflare.com
  - The tunnel points at this Mac and only lives while it is running; the address changes if the tunnel restarts. For a permanent live URL + custom domain, see [Going live](#going-live-a-real-public-website-and-domain).

## Why "MindWick"?

The app is named **MindWick AI** — a *wick* is the small flame you use to light the way, and MindWick is the small next step that keeps your study moving. The earlier working name was Cue AI (we also checked Studora, Studeo, StudyMint, Nextora, Swotly, Studia and others — all already in use).

**Name check (Jan 2026) — read before spending on marketing:**

- A **Mindwick** trading-education site already exists at `mindwick.de` (unrelated industry, but still a real brand). We have **not** cleared trademarks or bought domains.
- Before printing flyers or running ads, search USPTO/EUIPO/IP Australia/NZ and check `mindwick.ai` / `mindwick.com` availability. Have a backup name ready if the trademark search is blocked.
- The product name in the UI, metadata and docs is MindWick AI; rename the GitHub repo to `mindwick-ai` and update links if anything moves.

See [`BUSINESS_PLAN.md`](./BUSINESS_PLAN.md) for the parent-outreach, launch and naming-risk plan.

## What's in the app

| Tab | What it does |
| --- | --- |
| **Today** | Two sub-tabs: **Now** shows one two-minute first step on the Now card plus an **Up next** list. **School** shows school mail turned into one-tap tasks, upcoming calendar events and recent class docs. Fits one desktop screen. |
| **Homework** | Dedicated **unlimited** homework tab (no daily cap on Free or Plus, and it doesn't use the Ask meter). Type or photograph a question → worked step-by-step solution, common trap and quick check, saved to Library. Sub-tab **Humanizer & voice** embeds the AI Humanizer and a local **writing voice** learner that analyses samples of the student's own writing (sentence length, contractions, favourite words, punctuation) and uses that profile for Humanizer rewrites. It teaches and rewrites the student's own words — no ghostwritten essays or fake typing. |
| **Suggestions** | Cross-source inference: scans Gmail, Calendar, Docs and Classroom for clues pointing to the same test (e.g. *"MindWick assumes you have an upcoming Science test on animals"*), shows the evidence, infers a likely test shape and builds 3 prep tasks. A **"MindWick missed a test"** form asks for school, grade, subject, topic and date. |
| **Ask MindWick** | Explain, Step-by-step, Quiz me and Flashcards from text or a photo. Shows reasoning, a common trap, a quick check and follow-ups. 5 free helps a day (unlimited on Plus). **Quiz** is a clean interactive multiple-choice card: one question at a time, answer key never shown upfront, wrong answers let you retry before **Show answer**, then a first-try score. **Flashcards** render as a flip-card deck (front hides the back). The prompt puts explicit student instructions above defaults (number of questions/cards, hint-only, length, format). Won't sit an exam or impersonate the student. |
| **Humanizer** | New, deliberately limited: paste your own draft and get it back natural in a **Natural**, **Casual** or **Concise** voice. Same facts, stiff AI-ish phrases removed, robot phrases highlighted, before/after word count, Copy and Edit-again. **3 free rewrites a day; 30 a day on MindWick Plus.** Free: $0; Plus: $4.99/mo or $34.99/yr. |
| **Planner** | One week, seven day columns, undated inbox, done → handed-in states. |
| **Focus** | 2 / 15 / 25 / 45-minute timer, tiny-step checklist, optional ambient noise, session log, no shame streaks. |
| **Library** | Two tabs: **Saved helps** and **Class docs**, with search. |
| **Connectors** | **Apps & APIs hub** with expandable dropdown sections for **Google Workspace**, **Microsoft 365 & Education**, **Schoology**, **Canvas LMS**, **Moodle** and a roadmap (Clever, PowerSchool, Infinite Campus, Blackboard). Each section opens to a menu of the APIs it can connect, scopes, API-key fields / OAuth or token connect, copyable redirect URI, connected account and Disconnect. Four Google tabs — **Gmail · Calendar · Docs · Classroom** — show sample data until Google is live, with the 6-step Google guide. |
| **Settings** | Five short tabs: **You** (name, grade, school), **Look** (six colour themes), **Plan** (AI + humanizer usage, upgrade), **AI** (NVIDIA NIM setup, mentions Humanizer), **Data** (export / delete). |

### Connection-first flow (no fake student data)

- **Landing** buttons ("Open in your browser" in the hero and final CTA, install-sheet fallback, FAQ and footer) all go to **`/login`**.
- **`/login`** asks you to connect school tools. With Google credentials configured it shows **Continue with Google** (read-only Gmail, Calendar, Docs and Classroom). Without server credentials yet it offers **Set up Google connectors** (opens the sample workspace → Connectors so the owner can paste the Google keys, then sign in with Google).
- **Sample preview is explicit only:** the sign-in page has a separate link, *Preview the sample workspace (not connected)*. It signs in as **Sample Student** (`sample@preview.mindwick.ai`), shows a persistent **“Sample preview — not connected”** banner on every page, greets **“Sample preview.”**, and never pretends tools are connected.
- **The gate:** any real signed-in account that is missing **either** Google read-only access **or** an AI provider (for example the free NVIDIA key) sees only **`ConnectGate`** — *“Connect two things. Then you’re in.”* Step 1 is school stuff (Gmail, Calendar, Docs, Classroom); step 2 is the AI brain (NVIDIA). Nothing from the workspace is rendered until both are connected; the gate shows **“N of 2 connected”**, highlights the next step, has a plain-words **“Stuck connecting?”** help panel and a **Check again** button.
- **Phone/tablet friendly setup:** the gate and guides work on iPhone, iPad, Samsung/Android, Chromebooks and desktop. The Google wizard saves your step + Client ID in `sessionStorage`, so if Safari reloads while you are in Google Cloud you resume where you left off; every field has a **Paste** button (Clipboard API) and `autocapitalize`/`autocorrect` are off; the wizard's Back/Next bar is sticky on phones; inputs use 16px text so iOS does not zoom. The gate explains that the one-time Google setup can be done on any device (a computer is easiest) and afterwards phones just tap **Continue with Google**.
- **Preview accounts never convert:** connecting Google from preview creates/attaches a separate real account instead of turning the sample account into a real one. Disconnecting Google from Connectors sends a real account back to the gate.

### Ask, quiz & flashcards

- **Instruction priority:** the system prompt and mode prompts explicitly say the student's words override defaults — number of questions/cards, difficulty, format, length, "just a hint" (don't reveal the final answer), what to omit. Temperature is slightly lower for better adherence. Live quiz generation uses a strict JSON schema (`question`, 4 `options`, `correctIndex`, `explanation`) with one retry; flashcards parse the Front | Back table into structured cards. Demo mode ships structured quizzes and cards too.
- **Quiz UI (`components/QuizPlayer.tsx`):** clean one-question card with progress dots, A–D option buttons, **Check answer**. A wrong answer says "Not quite — give it another try" and never reveals the key; the student can retry, and **Show answer** only appears after a miss and only reveals when clicked. Correct answers show a one-sentence explanation. Ends with first-try score and revealed count, plus Try again. Saved quizzes in the Library open the same interactive player instead of dumping the answer key.
- **Flashcard UI (`components/FlashcardDeck.tsx`):** structured flip deck with progress, Front/Back states (answer hidden until flip), Previous/Next, Flip card, Shuffle and Start over. Saved decks in the Library open as interactive decks.
- **Data:** `StudySession.quiz` (`QuizQuestion[]`) and `StudySession.flashcards` (`Flashcard[]`) are stored alongside `answer`; legacy sessions still fall back to Markdown.

### The Humanizer, in detail

- **What it does:** rewrites the student's *own* draft to sound like a person wrote it — replacing stock AI phrases ("delve into", "tapestry", "furthermore", "it is important to note", "utilize", "seamless", "multifaceted", "navigate the landscape"…), adding natural contractions and varying the rhythm.
- **Tones:** Natural (default), Casual, Concise (trims filler and fillers like very/really/basically).
- **Live mode:** uses the same NVIDIA NIM connection as Ask MindWick with a strict "keep facts, names, numbers, citations and opinion; add nothing" prompt. **Demo mode (no key):** deterministic rule-based phrase cleanup, clearly labelled "Demo humanizer".
- **Limits:** Free = **3 rewrites/day**, Plus = **30 rewrites/day**. Usage resets daily and is stored per user (`humanizeUsesDate`, `humanizeUsesCount`). The 4th free rewrite returns `402 LIMIT_REACHED` and opens the upgrade dialog.
- **Guardrails:** the UI and prompt state it is for the student's own writing, not to fake someone else's work or dodge AI detectors — it makes their draft clearer, not dishonest.
- **API:** `POST /api/humanize` `{ text, tone }` → `{ result: { rewritten, source, tells, notes, wordsBefore, wordsAfter }, user, remaining, limit }`. Validation: 30–4,000 characters.
- **Result panel:** rewritten text, "Robot-ish phrases spotted in your draft", what changed, word counts, Copy and Edit-it-again.
- **Writing voice learner:** paste a few paragraphs of your own writing into Homework → Humanizer & voice → **Your writing voice**. `lib/voice.ts` analyses it locally (avg/min/max sentence length, paragraph length, contraction rate, top content words, sentence starters, punctuation habits) and stores a short profile in `localStorage` per user (`mindwick_voice_v1:<userId>`). The samples are never uploaded. Humanizer sends the short profile note with the rewrite request so live rewrites follow the student's own habits where natural. It never learns from anyone else's writing. The Homework tab is unlimited; the Humanizer keeps its 3/day Free and 30/day Plus limits.
- **Saved + background rewriting:** the draft, tone and last rewrite are saved in `localStorage` per user (`mindwick_humanizer_v1:<userId>`). The rewrite request runs outside the React component, so switching to Today/Planner (or any other app tab) does **not** cancel it — when it finishes the result is saved and appears as soon as you come back. If the page is closed before it finishes, the draft is kept and a notice asks you to run it again (no accidental double usage). A small **“Auto-saved on this device”** label sets expectations.

### Landing page (Discord-inspired)

- Deep indigo/violet gradient hero with bold uppercase display type, lime italic accents, floating product mockups and little sparkles.
- Top bar: logo, Features / Humanizer / Connectors / Pricing / FAQ, Log in, **Open MindWick**.
- **Automatic device detection:** the landing reads the user agent and shows a visible line such as *"Detected: Mac · Chrome."* or *"Detected: Chromebook · Chrome."* with a hint tailored to that device and browser. Supported targets: iPhone, iPad, Android phone/tablet, **Chromebook (ChromeOS)**, Windows, Mac and Linux, across Chrome, Edge, Safari, Firefox, Samsung Internet and Opera.
- Two buttons (hero and again at the bottom):
  - **Open in your browser** → `/login` (connect-first sign-in; the explicit sample-preview link lives there).
  - **Download for Mac / Windows / Linux / iPhone / iPad / Android** or **Install on your Chromebook** (auto-detected) → **one tap when supported**: the browser's `beforeinstallprompt` is captured globally by an inline script + shared install store, and the button triggers the native install prompt directly. If the browser has no one-tap prompt (iOS Safari, Firefox, desktop Safari), it opens a simplified 3-step install sheet with Copy/Share link and open-in-browser fallback.
  - **Install button inside the app:** every workspace page has an **Install app** button in the top bar (pill on desktop, icon on mobile); it uses the same one-tap prompt or opens the install sheet. Hidden automatically when already running as the installed app (`standalone` / `display-mode`).
- **Installable app (PWA) on every device:** manifest with shortcuts, maskable icons, rich install screenshots (`public/screenshots/` — Today wide, Humanizer wide, Today mobile) and `display_override`; installs to the home screen on iOS/Android, the Launcher/shelf on Chromebooks, and as a standalone desktop window on Windows, Mac and Linux. (True App Store / Play Store binaries need developer accounts, code signing and store review — not something that can be produced from this machine.)
- Four big gradient panels (Today, Suggestions, Humanizer, Connectors + Ask MindWick), pricing cards, FAQ accordion, final CTA and footer with the GitHub link.

### Simple, themed and accessible

- **Motto:** *Never wonder what's next.*
- **Simpler navigation:** the desktop sidebar shows **6 core tabs** — Today, Homework, Suggestions, Ask, Humanizer, Planner — and the mobile bottom bar shows the 5 most-used: Today, Homework, Ask, Humanizer, Planner (Suggestions is in the account menu). Focus, Library, Connectors and Settings live in the account menu (top-right avatar; the “Google live / Preview” pill also opens Connectors), and the sidebar has a slim one-line Plus link instead of a promo card.
- **More tabs, less scrolling:** Today, Settings, Connectors and Library each use accessible tabs (arrow keys work). Today fits a 1440×900 screen without page scroll.
- **Colour themes:** Settings → Look has six palettes — Lime, Ocean, Grape, Sunset, Berry, Mint. One click switches buttons, highlights, tags, the sidebar and the landing page; stored in `localStorage` and applied before first paint.
- **Accessibility:** axe-core (WCAG A/AA/2.2 AA + best practice) reports **0 violations** on the landing page, install modal, login (normal + OAuth error), two-step connect gate, all 6 steps of the Google wizard, the NVIDIA setup modal, Today with the sample-preview banner, Homework help, Homework writing/voice + embedded Humanizer, Connectors, Settings, Suggestions + report modal, Ask MindWick, Humanizer, Planner, Focus and Library, and the 8-hour trial warning. Text contrast ≥ 4.5:1 for normal text, tablists with roving focus, focus-trapped modals, skip link, ≥ 24px targets, reduced-motion support.

### How it makes money

| Plan | Price | What you get |
| --- | --- | --- |
| **Free** | $0 | Planner, Now card, tiny steps, Focus, Library, read-only connectors, Suggestions, **5 AI helps/day**, **3 humanizer rewrites/day** |
| **MindWick Plus** | **$4.99/month** or **$34.99/year** after a **1-day free trial** | Unlimited AI helps, photo questions, all modes, follow-ups, **30 humanizer rewrites/day**, one plan on every device. Charged automatically when the trial ends; in-app + email warning **8 hours before** the charge. Cancel before the trial ends and you are not charged. |

The 6th AI help of the day opens the upgrade dialog; so does the 4th humanizer rewrite. No ads for minors, no selling student data, cancel any time. The 1-day trial and 8-hour reminder are implemented in `lib/billing.ts`, `components/TrialWarningBanner.tsx` and `lib/reminders.ts`.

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

## AI setup (NVIDIA NIM — required for real accounts; powers Ask MindWick + the Humanizer)

MindWick's AI is **NVIDIA NIM** with:

- **Text + reasoning:** `nvidia/nemotron-3-ultra-550b-a55b` (Nemotron 3 Ultra 550B A55B), a text-only reasoning model on NVIDIA's free developer endpoint.
- **Vision (photo questions):** `nvidia/nemotron-3.5-super-vl-120b-a12b` (Nemotron 3.5 Super VL 120B), OpenAI-compatible with `image_url` content parts.
- **Base URL:** `https://integrate.api.nvidia.com/v1`, OpenAI-compatible `/chat/completions`.

**Easiest (in the app — 3 tiny steps, about 2 minutes):** on the connect gate click **Connect AI brain** (or Settings → **AI** → **Connect AI with NVIDIA**):

1. Open the NVIDIA API keys page: **https://build.nvidia.com/settings/api-keys** (or the model page **https://build.nvidia.com/nvidia/nemotron-3-ultra-550b-a55b** → **Get API Key**). Sign in or create a free NVIDIA account.
2. Click **Generate API Key** (it may say **Get API Key**), give it any name, then copy it. The key starts with `nvapi-` and is shown once (you can also set an optional expiry). Use it as `Authorization: Bearer nvapi-...`.
3. Paste it into MindWick and click **Save & test key**. MindWick makes a tiny live request before saving; the key is stored server-side in `data/store.json` and never returned to the browser.

**Why the request settings matter (bug fixed Jan 2026):**

- Nemotron 3 Ultra's schema requires **`temperature` > 0** and ≤ 1 (default 1). The old setup test sent `temperature: 0`, which NVIDIA rejects with **422** even for a valid key. MindWick now sends `temperature: 0.6` (0.4–0.75 for study modes/humanizer), `top_p: 0.95`, and `max_tokens: 128` for the setup test.
- Both Nemotron 3 models are **reasoning models with thinking ON by default** (`reasoning_effort: high`). With a small `max_tokens`, thinking can consume the whole budget and return empty/truncated `content`. MindWick sends `chat_template_kwargs: { enable_thinking: false }` on setup tests, Ask MindWick and Humanizer calls so the budget goes to the visible answer.

**Honest free-tier limits:**

- NVIDIA's free developer API is a **trial**, not for production. Most models are limited to about **40 requests per minute** (varies by model/traffic); there is no per-token bill.
- NVIDIA's **API Trial Terms** allow NVIDIA to collect prompts/outputs to improve its products, including AI models — **do not send personal/confidential data**. The in-app guide says this in plain words.
- For production/commercial launch, use NVIDIA AI Enterprise, a partner/paid endpoint, or self-host; review current NVIDIA terms first.
- In-app keys are workspace-wide (one key powers that MindWick server for all real accounts). For a public deployment prefer env vars and consider who can access setup.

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

1. **Make a free Google project** — Google Cloud → **Create project**, name it `MindWick`, **Create**. No billing card needed.
2. **Turn on 4 school tools** — enable Gmail (`gmail.googleapis.com`), Calendar (`calendar-json.googleapis.com`), Drive (`drive.googleapis.com`) and Classroom (`classroom.googleapis.com`) APIs (click blue **Enable**; if it already says Manage/Disable it's on). Make sure the `MindWick` project is selected at the top.
3. **Tell Google who MindWick is** — Google Auth Platform (`https://console.cloud.google.com/auth/overview`) → **Get started**: app name `MindWick`, support email, Audience **External**, contact email, agree → **Create**.
4. **Add yourself as a test user** — **Audience** → **Test users** → **Add users** → your own Gmail → Save (`https://console.cloud.google.com/auth/audience`). While the app is in **Testing**, only listed test users can connect (up to 100), and test-user authorizations/refresh tokens **expire after 7 days** — you'll reconnect weekly. That's fine for you and friends; no Google verification needed under 100 users.
5. **Tick the 5 things MindWick may read** — **Data Access** → **Add or remove scopes** (`https://console.cloud.google.com/auth/scopes`) → paste each scope into **Manually add scopes** → **Add to table** → tick all 5 → **Update** → **Save**. Keep the basic Google email/profile/openid scopes ticked too. MindWick requests only read-only scopes:
   - `https://www.googleapis.com/auth/gmail.readonly`
   - `https://www.googleapis.com/auth/calendar.readonly`
   - `https://www.googleapis.com/auth/drive.readonly`
   - `https://www.googleapis.com/auth/classroom.courses.readonly`
   - `https://www.googleapis.com/auth/classroom.coursework.me.readonly`
6. **Make a sign-in key and paste it here** — **Clients** (`https://console.cloud.google.com/auth/clients`) → **Create client** → **Web application** → name it `MindWick` → under **Authorized redirect URIs** add the exact address shown in the wizard (`https://your-domain/api/auth/google/callback`; localhost is fine for local testing) → Create → copy the **Client ID** (`.apps.googleusercontent.com`) and **Client secret** (`GOCSPX-...`, shown at creation) and paste them into the wizard. MindWick stores them server-side and immediately starts Google OAuth.

## More school apps (Microsoft, Schoology, Canvas, Moodle)

The Connectors page has an **Apps & APIs** hub where every provider is an expandable `<details>` section. Click a section (for example **Microsoft 365 & Education**) and it drops down the APIs it can connect, scopes, setup steps and key fields. Connecting uses real OAuth/token verification before saving:

| Provider | Auth | What to paste (once, in the expanded section) | Redirect / endpoints |
| --- | --- | --- | --- |
| **Google Workspace** | OAuth 2.0 | Google Client ID + secret (existing 6-step guide) | `/api/auth/google/callback` |
| **Microsoft 365 & Education** | OAuth 2.0 (Entra ID / Microsoft Graph) | Azure app registration: Application (client) ID, client secret Value, optional Directory/tenant ID (default `common`) | Web redirect URI `/api/auth/microsoft/callback`; delegated scopes `User.Read`, `Mail.Read`, `Calendars.Read`, `Files.Read.All`, `Tasks.Read`, `Team.ReadBasic.All`, `offline_access` |
| **Schoology** | OAuth 1.0a | Approved Schoology API app Consumer Key + Secret | Callback `/api/auth/schoology/callback`; authorize via Schoology OAuth |
| **Canvas LMS** | Personal access token | Student's Canvas web address + token (Account → Settings → New Access Token) | Verified with `GET /api/v1/users/self` |
| **Moodle** | Web service token | Moodle site address + web service token | Verified with `core_webservice_get_site_info` |

- Server keys can also come from env vars: `MICROSOFT_CLIENT_ID`, `MICROSOFT_CLIENT_SECRET`, `MICROSOFT_TENANT_ID` (default `common`), `SCHOOLOGY_CONSUMER_KEY`, `SCHOOLOGY_CONSUMER_SECRET`. Canvas/Moodle need no server keys.
- Google/Microsoft/Schoology are owner-configured **once** for the workspace; students then just tap Connect. Canvas/Moodle are per-student tokens.
- Tokens are stored server-side in `data/store.json` on the user record (never returned to the browser); Disconnect clears them. `/api/me` exposes only connected flags/account labels and config flags.
- OAuth errors redirect back to `/app/connectors?appError=...` and show a plain-language fix in the hub.
- **Sync scope today:** connections are verified and stored and show Connected in the hub; the Google connectors are still the ones feeding Today/Suggestions/Connectors data. Microsoft Graph/Schoology/Canvas/Moodle coursework sync into Today is the next integration step.
- More apps (Clever, PowerSchool, Infinite Campus, Blackboard) appear in the **More apps** section on the roadmap with a Request an app link.

**Site address changes:** the callback URL is derived from the live request host (`APP_URL` wins when set). If you switch tunnels/domains, paste the new redirect URI into the same Google client and save; otherwise Google returns `redirect_uri_mismatch` (the login page now explains this and the other common OAuth errors: invalid client, expired/reused code, access denied/test-user, org-internal, admin policy).

**Verification reality:** `gmail.readonly` and `drive.readonly` are **restricted** scopes; `calendar.readonly`, Classroom and basic profile scopes are **sensitive**. Under 100 users/personal testing, **no verification is needed**. If you click **Publish app** without verification, Google shows an unverified-app warning and caps you at 100 new users. Full verification needs brand + sensitive/restricted scope review plus a security assessment for restricted scopes — Google's FAQ estimates about 6 weeks for restricted-scope verification (sensitive ~10 business days, brand ~2–3 days). Env vars `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` also work; in-app setup takes priority.

## Billing setup (Stripe) — 1-day free trial + card required + 8-hour warning

**Step-by-step setup guide with testing and go-live checklist:** [`PAYMENTS_SETUP.md`](./PAYMENTS_SETUP.md).

- **Trial:** every Plus subscription uses Stripe Checkout with `subscription_data[trial_period_days]=1`, `payment_method_collection=always`, `payment_method_types[0]=card`, and cancels at trial end if no card was saved. **A card is required to start the free trial** (Stripe Checkout card field); it is charged automatically when the 1-day trial ends.
- **8-hour warning:**
  - **In-app (always):** `TrialWarningBanner` appears on every workspace page once the trial is within its final 8 hours (and Settings → Plan shows the trial end + charge time). It says the amount, exact UTC time, and **Manage or cancel** link.
  - **Email (when configured):** set `RESEND_API_KEY` and `EMAIL_FROM` (or `RESEND_FROM`). The next `/api/me` request in the warning window sends one reminder email (`lib/reminders.ts`) and records `trialReminderSentAt`.
  - **Cron (recommended for users who don't open the app):** set `CRON_SECRET` and call `POST /api/billing/trial-reminders` with `Authorization: Bearer $CRON_SECRET` every hour (Render Cron Job / cron / scheduled task). Without Resend keys the in-app banner still shows.
- **Without Stripe keys:** **Start 1-day free trial** starts a demo 1-day trial instantly (no card, no revenue); `data/store.json` stores `planTrialEndsAt` so you can test the 8-hour warning locally.
- **Stripe setup:** `STRIPE_SECRET_KEY`; webhook events `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted` → `https://your-domain/api/billing/webhook` with `STRIPE_WEBHOOK_SECRET`; enable the Stripe Customer portal for **Manage billing**.
- **Demo / test:** the E2E seeds a trial ending in 7 hours and checks the amber warning banner + Settings notice.

## SEO — built to be found as "MindWick AI"

- `<title>` `MindWick AI — Never wonder what's next. | Study planner, AI tutor & humanizer`, meta description mentioning the Humanizer, keywords for "MindWick AI", "MindWick humanizer", "AI humanizer", "AI study planner" and more.
- Open Graph + Twitter cards with a custom 1200×630 `public/og.png`; canonical URL.
- JSON-LD: `WebSite`, `Organization`, `SoftwareApplication` (Free / $4.99 / $34.99 offers, feature list including the Humanizer, `sameAs` the GitHub repo) and `FAQPage`.
- `robots.txt` (blocks `/app` and `/api`), `sitemap.xml`, `llms.txt`.
- Canonical, OG, JSON-LD, robots and sitemap URLs are built per request from `APP_URL` (or `RENDER_EXTERNAL_URL`, or the request's forwarded host) so they follow whatever domain the app is served on.

Search engines only index a live site at a stable domain — see the next section, then follow [DEPLOYMENT.md](./DEPLOYMENT.md) Step 4 to submit it in Google Search Console. No one can guarantee a #1 ranking, but a unique name plus a matching GitHub repo (`mindwick-ai`), README and site gives "mindwick ai" a clear path once indexed.

## Going live: a real public website and domain

There is already a stable public page at **https://matthew-coding-165.github.io/mindwick-ai/** (GitHub Pages, served from `docs/`): it describes MindWick AI, auto-detects the device and links straight to the live app. GitHub Pages is static, so the live app itself still needs a host with a server and persistent disk. Everything is prepared for one-click Render deployment (`render.yaml` + `Dockerfile` with a persistent disk). The only steps that need **your** login/payment:

1. **Host it.** Render → **New → Blueprint** → pick `Matthew-Coding-165/mindwick-ai`. Render reads `render.yaml`, builds the Dockerfile and mounts a 1 GB disk at `/app/data` (needs Render's paid Starter plan, ~$7/month).
2. **Set `APP_URL`** to `https://mindwick-ai.onrender.com` (or your domain) and restart. Add `NVIDIA_API_KEY`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` as you enable each.
3. **Custom domain (recommended):** at research time `mindwick.ai` was unregistered — re-check availability at a registrar, buy it, add it in Render → Settings → Custom Domains, add the DNS records, then update `APP_URL`.
4. **Search Console:** add the domain, submit `https://yourdomain.com/sitemap.xml`, request indexing for the homepage.

Full click-by-click steps are in [`DEPLOYMENT.md`](./DEPLOYMENT.md).

## Tests

With the production server on port 3000 and a clean demo store (`rm -f data/store.json`):

```bash
npm run typecheck
npm run test:e2e      # desktop: landing SEO + JSON-LD + device detection + Chromebook emulation + install sheet,
                      # connect gate (Google-only vs both missing, nothing shown before connecting), Google 6-step wizard
                      # (including Data Access scopes + test-user 7-day note), NVIDIA 3-step guide, login → explicit
                      # sample preview banner/greeting, Today tabs, Homework unlimited + writing voice + embedded
                      # Humanizer, interactive quiz (no answer key upfront, retry, Show answer, score) + flip-card
                      # deck, one-tap install + app install sheet, card-required trial checkout, capture, hand-in,
                      # Humanizer (3/day cap, rewrite quality, persistence across tabs + background completion,
                      # upgrade on 4th, Plus raises to 30), Ask MindWick (5/day cap), 1-day trial upgrade +
                      # 8-hour warning banner, Focus timer, Connectors tabs + guide, Suggestions,
                      # Apps & APIs accordion (Microsoft 6 APIs + keys + OAuth URL, Schoology 5 APIs + keys,
                      # Canvas/Moodle token connect via local mock, More roadmap), Planner, Library tabs,
                      # Settings tabs + keyboard nav + colour themes + NVIDIA validation, OAuth error mapping
npm run test:mobile   # 390x844: overflow for landing/login/gate/Google & AI guides + every workspace page,
                      # sticky wizard nav + Paste buttons, wizard step resume, bottom nav, tabs, preview banner,
                      # trial warning banner, Humanizer rewrite on mobile, screenshots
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
    ask/                   Ask MindWick
    homework/              Homework tab (unlimited help + embedded Humanizer & writing voice)
    humanizer/             AI Humanizer (limited)
    planner/, focus/, library/, connectors/, settings/
  api/
    homework/              unlimited step-by-step homework endpoint (no daily cap, doesn't touch Ask meter)
    humanize/              limited humanizer endpoint (3/day free, 30/day Plus; optional voice profile note)
    ai/ask/                tutor endpoint (5/day free cap + live/demo)
    setup/ai/, setup/google/, setup/microsoft/, setup/schoology/   in-app credential setup (server-side)
    auth/google/, auth/microsoft/, auth/schoology/   OAuth starts + callbacks
    apps/[provider]/          Canvas/Moodle token connect + disconnect (verified with each LMS)
    apps/disconnect/          disconnect Microsoft/Schoology/Canvas/Moodle for the current user
    suggestions/, reported-tests/, tasks/, connectors/, billing/ (incl. trial-reminders/), account/, auth/, dashboard/, library/, focus/, me/, health/
components/                AppShell (6 core sidebar tabs + account menu), ConnectGate, TrialWarningBanner,
                           DashboardClient, AskClient, HumanizerClient (saved + background-safe), HomeworkClient,
                           WritingVoiceCard, AppsConnectPanel, LandingCtas, Tabs, ThemePicker, AiSetupModal,
                           GoogleSetupModal (resumable 6-step wizard), BrandLogo, Modal, …
lib/
  seo.ts                   shared title/description/keywords + per-request site URL
  themes.ts                colour palettes + applyTheme()
  limits.ts                daily allowances (5 AI helps / 3 humanizer free, 30 Plus)
  ai.ts                    NVIDIA NIM client, demo tutor, humanizer (live prompt + rule-based demo)
  billing.ts               1-day trial + 8-hour warning helpers/prices
  reminders.ts             optional Resend 8-hour reminder email
  voice.ts                 local writing-voice analysis + profile storage
  insights.ts              cross-source inference (clusters, test shape, prep tasks)
  providers.ts              Apps & APIs catalog (5 providers + roadmap, APIs/scopes) — client-safe
  provider-auth.ts          Microsoft OAuth/Graph, Schoology OAuth 1.0a HMAC-SHA1, credential helpers
  google.ts, config.ts, store.ts, demo.ts, connectors.ts, types.ts, format.ts, steps.ts, auth.ts, http.ts, client.ts
public/
  logos/                   real app logos (Gmail, Calendar, Docs, Slides, Sheets, Drive, Classroom, NVIDIA)
  og.png                   1200×630 social share image (MindWick)
  llms.txt, manifest.webmanifest, sw.js, icons/
scripts/e2e-smoke.mjs, scripts/e2e-mobile.mjs
Dockerfile, docker-compose.yml, render.yaml, .env.example, DEPLOYMENT.md, BUSINESS_PLAN.md, PAYMENTS_SETUP.md
docs/                      GitHub Pages static overview page (index.html + og.png) linking to the live app
public/screenshots/        install screenshots referenced by the PWA manifest
```

## Platform support (iOS, Android, computers)

- **iPhone/iPad:** Safari → Share → **Add to Home Screen** (the landing "Download for iPhone/iPad" button explains this).
- **Android:** Chrome install prompt or ⋮ → **Install app**.
- **Mac/Windows/Linux:** Chrome/Edge address-bar install or menu → Install as app (Safari: File → Add to Dock).

## Important limits before a public launch

- **Storage:** single JSON file store (`data/store.json` or `MINDWICK_DATA_DIR`). Needs one always-on container with a persistent disk (Render/Railway/Fly/VPS); not for serverless hosts without moving to Postgres.
- **Sample preview is shared:** every visitor who chooses *Preview the sample workspace* uses the same sample user (`sample@preview.mindwick.ai`, “Sample Student”), clearly labelled and never presented as connected. In-app Google/NVIDIA credentials saved in `data/store.json` are workspace-wide, so before a public launch prefer `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET`/`NVIDIA_API_KEY` env vars and restrict who can reach setup.
- **Humanizer:** demo/sample mode (no AI key) is rule-based and deliberately simple. Live mode quality depends on the model. Limits are per user per day; there is no global rate limiter yet.
- **Homework is unlimited:** `/api/homework` has no daily cap and does not increment the Ask meter, so it has no per-user rate limit yet. Add abuse/rate limiting before large public launch; it is step-by-step tutoring (intended for learning), not a ghostwriting or fake-typing tool.
- **Google OAuth verification:** only emails added as Test users can connect while the app is in Testing (authorizations expire after 7 days). Public launch beyond 100 users needs Google OAuth verification; Gmail/Drive read scopes are restricted and need a security assessment.
- **NVIDIA free tier:** trial only (~40 requests/minute for most models, varies), NVIDIA may collect prompts/outputs to improve its products, and production use needs NVIDIA AI Enterprise/partner/self-host. The in-app guide states this.
- **Stripe:** demo-only without keys; test with Stripe test cards first.
- **Legal:** privacy and terms are starting templates, not legal advice; replace `support@mindwick.ai` with a real support address and review COPPA/FERPA/state obligations. **MindWick name risk:** an unrelated `mindwick.de` trading-education brand exists — do a trademark/domain check (and secure handles/domains) before spending on marketing; keep a backup name ready.
- **Trial reminders:** in-app warning is guaranteed; the 8-hour email needs `RESEND_API_KEY` + `EMAIL_FROM` and a cron hitting `/api/billing/trial-reminders` (or active `/api/me` requests). Test with Stripe test clocks/cards before charging real families.
- **Logos:** Gmail, Google Calendar, Google Docs, Google Slides, Google Sheets, Google Drive, Google Classroom and NVIDIA logos are trademarks of their owners, used only to identify integrations. App icons are original.
