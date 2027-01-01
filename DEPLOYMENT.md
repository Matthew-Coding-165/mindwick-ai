# Put MindWick online (public link + custom domain)

MindWick is a full-stack Next.js app: it needs a server for OAuth, AI calls and Stripe, and it stores data in a JSON file. The simplest reliable setup is **one always-on container with a persistent disk**. That gives you a public HTTPS URL right away, and you can attach a custom domain in a few minutes.

> Honest note: I can build and test everything here, but I can't buy a domain or sign in to your hosting/Stripe/Google accounts. The steps below are the exact path; once you have accounts, it's copy-paste. The repo is already public at `https://github.com/Matthew-Coding-165/mindwick-ai`.

## What you need

| Thing | Cost (roughly) | Why |
| --- | --- | --- |
| GitHub account | Free | Holds the code so Render/Railway can deploy it |
| Render (recommended) or Railway/Fly.io/VPS | ~$5–$8/month for a small always-on instance + disk | Runs the app, API routes and OAuth callbacks |
| Domain (optional but recommended) | ~$10–$15/year for a .com/.app, usually more for a .ai | Your custom link. At research time `mindwick.ai` was unregistered (whois: `Domain not found`) and `mindwick.com` / `mindwick.io` belonged to unrelated businesses. Re-check availability before buying; we have not purchased any domain |
| Stripe account | Free to start; ~2.9% + $0.30 per charge | Real subscriptions and billing portal |
| AI provider key | Free NVIDIA developer trial; production needs paid/enterprise or self-host | Live Ask MindWick answers and photo questions (required for real accounts, along with Google) |
| Google Cloud project | Free (no billing card needed) | Google sign-in + read-only Gmail/Calendar/Docs/Classroom connectors (required for real accounts) |

---

## Option A — Render (recommended, one-click blueprint)

1. **The code is already on GitHub:** `https://github.com/Matthew-Coding-165/mindwick-ai` (public). Push future changes with `git push`.
2. Go to **Render Dashboard → New → Blueprint** and pick your `mindwick-ai` repo. Render reads `render.yaml`, builds the `Dockerfile`, mounts a 1 GB disk at `/app/data`, and creates the web service.
3. Fill in the secret environment variables Render asks for (leave blank anything you're not enabling yet):

   | Key | Value |
   | --- | --- |
   | `APP_URL` | Your final public URL, e.g. `https://mindwick-ai.onrender.com` (change to `https://yourdomain.com` after adding the domain) |
   | `NVIDIA_API_KEY` | Recommended — paste your `nvapi-...` key (free trial from build.nvidia.com). If left blank, the owner can add it in the app via the connect gate (Step 2) or Settings → AI after signing in through the preview owner path |
   | `NVIDIA_MODEL` | Optional; defaults to `nvidia/nemotron-3-ultra-550b-a55b` |
   | `NVIDIA_VISION_MODEL` | Optional; defaults to `nvidia/nemotron-3.5-super-vl-120b-a12b` (photo questions) |
   | `GOOGLE_CLIENT_ID` | Recommended — from Google Cloud OAuth client (below). If left blank, the login page offers **Set up Google connectors** (preview workspace → Connectors guide) before Google sign-in works |
   | `GOOGLE_CLIENT_SECRET` | Recommended — same Google OAuth client |
   | `MICROSOFT_CLIENT_ID` / `MICROSOFT_CLIENT_SECRET` | Optional — or paste in Connectors → Apps & APIs → Microsoft |
   | `SCHOOLOGY_CONSUMER_KEY` / `SCHOOLOGY_CONSUMER_SECRET` | Optional — or paste in Connectors → Apps & APIs → Schoology |
   | `STRIPE_SECRET_KEY` | From Stripe (below) |
   | `STRIPE_WEBHOOK_SECRET` | From the Stripe webhook you create below |
   | `RESEND_API_KEY` | Optional (recommended) — sends the 8-hour trial warning email |
   | `EMAIL_FROM` | Optional (recommended) — verified sender, e.g. `MindWick <hello@yourdomain.com>` |
   | `CRON_SECRET` | Optional (recommended) — protects `POST /api/billing/trial-reminders` for the hourly reminder job |

   `render.yaml` uses Render's paid `starter` plan because persistent disks are not available on free instances. If the plan name has changed in Render, pick the smallest paid instance that supports a disk.
4. Deploy. Open the `https://…onrender.com` URL. The landing page should load; click **Open in your browser** → you land on `/login`. You can preview the clearly labelled sample workspace there, but real accounts stay behind the two-step connect gate until Google and NVIDIA are both connected.
5. **Set `APP_URL` to your live URL** (and redeploy/restart) before testing Google or Stripe. Canonical links, Open Graph tags, JSON-LD, `robots.txt` and `sitemap.xml` all read `APP_URL` at request time. If `APP_URL` is blank, MindWick falls back to Render's `RENDER_EXTERNAL_URL`.
6. **Trial reminder cron:** create a Render Cron Job (hourly) that calls `POST https://your-domain/api/billing/trial-reminders` with header `Authorization: Bearer $CRON_SECRET`. The in-app 8-hour warning shows without any cron; the email reminder needs `RESEND_API_KEY` + `EMAIL_FROM` and either this cron or the user opening the app inside the 8-hour window.

### Add your custom domain on Render

1. Buy a domain at any registrar (Namecheap, Cloudflare Registrar, Porkbun, GoDaddy, etc.). Check availability first: at research time `mindwick.ai` was unregistered, while `mindwick.com` / `mindwick.io` were owned by unrelated companies. A `.ai` domain is the most on-brand; `.app` or `.study` are cheaper fallbacks.
2. Render Dashboard → your service → **Settings → Custom Domains → Add Custom Domain** → enter `yourdomain.com` (and `www.yourdomain.com` if you want it).
3. Copy the DNS records Render shows (usually an `A` record for the root and a `CNAME` for `www`) into your registrar's DNS settings. Wait for verification; Render issues an HTTPS certificate automatically.
4. Update `APP_URL` in Render to `https://yourdomain.com`.
5. Update the **Authorized redirect URI** in Google Cloud (Auth Platform → Clients) to `https://yourdomain.com/api/auth/google/callback`. Do this whenever the site address changes (new domain, new tunnel) — the in-app guide's step 6 shows the exact current address to paste. Also set `APP_URL` so the app shows the same address.
6. Update your Stripe webhook endpoint to `https://yourdomain.com/api/billing/webhook` (or create a new one and update `STRIPE_WEBHOOK_SECRET`).

That's your permanent public link.

---

## Option B — Railway / Fly.io / any VPS with Docker

The repo includes a production `Dockerfile` and `docker-compose.yml`.

**Railway**
1. New Project → Deploy from GitHub repo → choose `mindwick-ai` (Railway detects the Dockerfile).
2. Add a **Volume** mounted at `/app/data`.
3. Add the same environment variables from the table above (`APP_URL` = your Railway/custom domain).
4. Settings → Networking → Generate Domain, or add a Custom Domain and follow the DNS instructions.

**Fly.io**
1. `fly launch` (accept the Dockerfile, create a volume when prompted, mount it at `/app/data`).
2. `fly secrets set APP_URL=https://your-app.fly.dev NVIDIA_API_KEY=nvapi-... GOOGLE_CLIENT_ID=... GOOGLE_CLIENT_SECRET=... STRIPE_SECRET_KEY=... STRIPE_WEBHOOK_SECRET=...` (or leave AI/Google blank and connect them inside the app after deploy)
3. `fly deploy`. Add a custom domain with `fly certs add yourdomain.com` and follow the DNS records.

**Any VPS (Hetzner, DigitalOcean, etc.)**
```bash
# on the server, with Docker installed and your repo cloned
cp .env.example .env.local    # fill in real values; set APP_URL=https://yourdomain.com
docker compose up -d --build
```
Put Caddy or Nginx in front for HTTPS, proxy to `127.0.0.1:3000`, and point your domain's DNS at the server. The `mindwick_data` Docker volume keeps the JSON store across restarts.

---

## Step 1 — AI helper: NVIDIA NIM (about 2 minutes, no code)

MindWick's AI is **NVIDIA NIM** with **Nemotron 3 Ultra 550B A55B** (`nvidia/nemotron-3-ultra-550b-a55b`) for text and **Nemotron 3.5 Super VL 120B** (`nvidia/nemotron-3.5-super-vl-120b-a12b`) for photo questions. Both are OpenAI-compatible at `https://integrate.api.nvidia.com/v1`.

**Easiest (no env vars):** after MindWick is deployed, sign in (or use the connect gate). MindWick shows the **Connect AI brain** button → **Connect AI in 3 tiny steps**:

1. Click **Open NVIDIA API keys** (`https://build.nvidia.com/settings/api-keys`) or open the model page (`https://build.nvidia.com/nvidia/nemotron-3-ultra-550b-a55b`) and sign in / create a free NVIDIA account.
2. Click **Generate API Key** (it may say **Get API Key**), give it any name (expiry is optional), and copy the `nvapi-...` key. It is shown once.
3. Paste it into MindWick and click **Save & test key**. MindWick sends a tiny live request (`temperature: 0.6`, `top_p: 0.95`, `max_tokens: 128`, `chat_template_kwargs: { enable_thinking: false }`) and only saves the key if the model returns text.

**Why the old setup could reject a valid key:** Nemotron 3 Ultra's request schema requires `temperature > 0` (0 is rejected with HTTP 422), and reasoning models think by default (`reasoning_effort: high`) — with a small `max_tokens` that can consume the budget and return empty `content`. MindWick now always uses a valid temperature/top_p and turns thinking off for setup tests, Ask MindWick and the Humanizer (`enable_thinking: false`).

**Environment variable option:** set `NVIDIA_API_KEY=nvapi-...` (optionally `NVIDIA_MODEL`, default `nvidia/nemotron-3-ultra-550b-a55b`). Photo questions use `NVIDIA_VISION_MODEL` (default `nvidia/nemotron-3.5-super-vl-120b-a12b`). `NVIDIA_BASE_URL` can point at a proxy or local mock. Fallback providers `AI_API_KEY`/`AI_BASE_URL`/`AI_MODEL`, `OPENAI_API_KEY` and `GEMINI_API_KEY` still work if NVIDIA is not set, but the in-app guide sets up NVIDIA.

Without any AI key, real accounts stay on the connect gate; only the explicit **sample preview** uses the built-in demo tutor and rule-based humanizer, and it is labelled as not connected.

**Honest caveats (the app says these too):**

- NVIDIA's free developer API is a **trial**, not for production. Most models allow about **40 requests per minute** (varies by model and traffic) with no per-token bill. For a commercial launch use NVIDIA AI Enterprise, a partner/paid endpoint, or self-host; review current NVIDIA terms.
- NVIDIA's **API Trial Terms** allow it to collect prompts/outputs to improve its products, including AI models — don't send personal or confidential data through the free tier.
- In-app keys are stored for the whole workspace in `data/store.json`; for a public deployment prefer env vars and restrict Settings/setup access.

## Step 2 — Google Cloud (sign-in + connectors, about 5 minutes, 6 tiny steps)

**Easiest (no env vars):** the login page can route the owner through the sample workspace → Connectors → **Connect Google Workspace**, and the connect gate's **Set up Google (one time)** opens the same wizard. The wizard works on phones/tablets (sticky Back/Next, Paste buttons, step + Client ID saved if the page reloads); Google Cloud itself is easiest on a computer, and after this one-time setup phones just tap **Continue with Google**. The 6-step guide matches what Google actually asks for:

1. **Create a free Google Cloud project** named `MindWick` (no billing card needed).
2. **Enable the 4 APIs** (blue **Enable** button on each): Gmail (`gmail.googleapis.com`), Google Calendar (`calendar-json.googleapis.com`), Google Drive (`drive.googleapis.com`), Google Classroom (`classroom.googleapis.com`).
3. **Google Auth Platform → Get started** (`https://console.cloud.google.com/auth/overview`): app name MindWick, support email, Audience **External**, contact email, agree → Create.
4. **Audience → Test users** (`https://console.cloud.google.com/auth/audience`): add your own Gmail (up to 100 test users). While in **Testing**, only listed users can sign in and authorizations/refresh tokens expire after **7 days**.
5. **Data Access → Add or remove scopes** (`https://console.cloud.google.com/auth/scopes`): add the 5 read-only scopes (the step the old guide missed — without it Google won't let MindWick read school data):
   - `https://www.googleapis.com/auth/gmail.readonly`
   - `https://www.googleapis.com/auth/calendar.readonly`
   - `https://www.googleapis.com/auth/drive.readonly`
   - `https://www.googleapis.com/auth/classroom.courses.readonly`
   - `https://www.googleapis.com/auth/classroom.coursework.me.readonly`
   (keep the basic `openid`, `email`, `profile` scopes ticked; click Update then Save)
6. **Clients → Create client → Web application** (`https://console.cloud.google.com/auth/clients`): add the exact **Authorized redirect URI** shown in the wizard (`https://yourdomain.com/api/auth/google/callback`; add `http://localhost:3000/api/auth/google/callback` for local testing if needed), Create, then copy the **Client ID** (`.apps.googleusercontent.com`) and **Client secret** (`GOCSPX-...`, shown at creation) and paste them into MindWick. It saves server-side and immediately starts Google sign-in.

**Manual / env var path:** set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` from the same OAuth client (in-app setup takes priority over env).

**When the address changes:** paste the new redirect URI into the same Google client. Google's common errors are mapped to plain-language login messages now: `redirect_uri_mismatch` (update step 6), `invalid_client` (copy ID/secret again), `invalid_grant` (expired/reused code or wrong test-user/redirect), `access_denied` (cancelled, or not a Test user), `org_internal` (account outside the org) and `admin_policy_enforced`.

**Verification reality:** `gmail.readonly` and `drive.readonly` are **restricted** scopes; `calendar.readonly` and the Classroom scopes are **sensitive**. For personal use/testing under 100 users no verification is needed — keep the app in Testing and use Test users (remember the 7-day reconnect). If you click **Publish app** without verification, users see an unverified-app warning and you are capped at 100 new users. Full public verification needs brand + sensitive/restricted review plus a security assessment for restricted scopes; Google's FAQ estimates ~6 weeks for restricted-scope verification (sensitive ~10 business days, brand ~2–3 days). Budget time for this.

MindWick requests **read-only** scopes. It cannot send email, edit docs or change your calendar. Users can disconnect in MindWick or revoke access from their Google Account.

## Step 2b — More school apps (optional: Microsoft, Schoology, Canvas, Moodle)

Open **Connectors → Apps & APIs** and click a provider section to expand its API menu and key fields. Students only tap **Connect** after the owner saves workspace keys.

**Microsoft 365 & Education (about 4 minutes, once):**

1. Azure portal → **Microsoft Entra ID → App registrations → New registration** (or `https://portal.azure.com/#view/Microsoft_AAD_RegisteredApps/ApplicationsListBlade`). Name it MindWick; choose accounts in any organizational directory and personal Microsoft accounts.
2. **Redirect URI → Web:** `https://yourdomain.com/api/auth/microsoft/callback` (copy it from the expanded Microsoft section).
3. **Certificates & secrets → New client secret**, copy the secret **Value**.
4. **API permissions → Microsoft Graph → Delegated:** `User.Read`, `Mail.Read`, `Calendars.Read`, `Files.Read.All`, `Tasks.Read`, `Team.ReadBasic.All` (a school tenant admin may need to grant consent). The app also requests standard `openid profile email offline_access`.
5. Paste Application (client) ID + secret Value (+ optional Directory/tenant ID; default `common`) in the Microsoft section and **Save Microsoft keys**. Students then tap **Connect Microsoft**.
   Env vars: `MICROSOFT_CLIENT_ID`, `MICROSOFT_CLIENT_SECRET`, `MICROSOFT_TENANT_ID` (optional).

**Schoology (about 3 minutes, once):**

1. In the Schoology developer portal create/use a School-approved API app.
2. Add callback URL `https://yourdomain.com/api/auth/schoology/callback` (the expanded section has a Copy button).
3. Paste the app's **Consumer Key** and **Consumer Secret** into the Schoology section → **Save Schoology keys**. Students then tap **Connect Schoology** (OAuth 1.0a). Env vars: `SCHOOLOGY_CONSUMER_KEY`, `SCHOOLOGY_CONSUMER_SECRET`.

**Canvas LMS and Moodle (no owner keys):** each student expands Canvas/Moodle, enters their school site URL (`https://school.instructure.com` / `https://moodle.school.org`) and a personal access token / web service token. MindWick verifies it against Canvas `GET /api/v1/users/self` or Moodle `core_webservice_get_site_info` before saving.

**Address changes:** if the domain/tunnel changes, update the Microsoft redirect URI in Azure and the Schoology callback URL too. Tokens live server-side on the user in `data/store.json`; Disconnect in the section clears them. Today/Suggestions data still comes from the Google connectors — other provider coursework sync is the next step.

## Step 3 — Stripe (real subscriptions: 1-day free trial + card required + 8-hour warning)

Full walkthrough: [`PAYMENTS_SETUP.md`](./PAYMENTS_SETUP.md).

1. Create a Stripe account and complete activation (business details + bank account) before accepting live payments. Start in **Test mode**.
2. Set `STRIPE_SECRET_KEY` to your secret key (`sk_test_...` first, then `sk_live_...`).
3. No price IDs are needed: MindWick creates Checkout Sessions with inline recurring prices ($4.99/month or $34.99/year), `subscription_data[trial_period_days]=1`, `payment_method_collection=always`, `payment_method_types[0]=card`, and `missing_payment_method=cancel` — so **a card is required to start the free trial** and a missing card cancels instead of creating an unpaid invoice.
4. **Developers → Webhooks → Add endpoint**:
   - Endpoint URL: `https://yourdomain.com/api/billing/webhook`
   - Events: `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`
   - Copy the signing secret into `STRIPE_WEBHOOK_SECRET`.
5. **Settings → Billing → Customer portal**: enable the portal (cancel subscriptions, update payment methods, view invoices). The "Manage billing" button in Settings opens it for subscribers who have a Stripe customer ID.
6. **8-hour warning:**
   - The app shows an in-app warning banner on every workspace page and a trial note in Settings → Plan once the trial has ≤ 8 hours left (then `Manage or cancel` opens Settings; cancel takes you to the Stripe portal).
   - To also email the reminder, set `RESEND_API_KEY` and `EMAIL_FROM` (verified domain/sender in Resend) and set `CRON_SECRET`; schedule an hourly cron: `curl -X POST -H "Authorization: Bearer $CRON_SECRET" https://yourdomain.com/api/billing/trial-reminders`. The next `/api/me` call inside the window also triggers the one-time email if cron is not set.
7. Test with card `4242 4242 4242 4242`, any future expiry, any CVC, and verify: trial starts, Settings shows the trial end, warning appears within 8 hours of trial end, reminder email sends once (Resend logs), and cancel-before-end avoids a charge. Without Stripe keys, Upgrade shows a clearly labelled **test-card** step (never enter a real card) before starting a demo 1-day trial; the in-app warning can be tested by seeding `planTrialEndsAt` 7 hours ahead.

## Step 4 — Get found on Google (after the custom domain is live)

The app already ships search basics: a landing page with an H1 and `MindWick AI` in the title/description, keywords, canonical URL, Open Graph + Twitter cards with `/og.png`, JSON-LD (`WebSite`, `Organization`, `SoftwareApplication`, `FAQPage`), `robots.txt` (private `/app` and `/api` blocked), `sitemap.xml`, `llms.txt`, and a fast server-rendered page. The landing page also links to the public GitHub repo (`Matthew-Coding-165/mindwick-ai`).

Do these once the final domain is connected:

1. Open `https://yourdomain.com/robots.txt` and `https://yourdomain.com/sitemap.xml` — confirm they show your real domain, not `localhost`. If they show localhost, set `APP_URL` and restart.
2. Go to **Google Search Console → Add property → Domain** and verify with the DNS TXT record (or use the URL-prefix method with the HTML tag).
3. In Search Console → **Sitemaps**, submit `sitemap.xml`. Use **URL Inspection → Request indexing** for the homepage.
4. Optional: repeat in **Bing Webmaster Tools** (it can import from Search Console) and add the site link to your GitHub repo's **Website** field and your social bios.
5. Because "MindWick" is an unusual name, ranking for "mindwick ai" is realistic once the site is indexed — but a brand-new domain can still take days to a few weeks to appear, and #1 is not guaranteed. Make sure the GitHub repo name (`mindwick-ai`), its description, the README and the site all say "MindWick AI" so they reinforce each other. Publishing a few help pages later (e.g., "how to study for a science test") gives Google more to rank.

## Step 5 — Custom domain + public access checklist

- [ ] `APP_URL` set to final HTTPS custom domain
- [ ] DNS records verified and HTTPS certificate issued by host
- [ ] Google redirect URI updated to the custom domain (and test users / publishing status reviewed — test-user logins expire after 7 days)
- [ ] NVIDIA trial terms reviewed (free tier is trial-only and logs prompts to improve NVIDIA's products; production needs NVIDIA AI Enterprise/partner/self-host)
- [ ] Stripe webhook endpoint updated to the custom domain
- [ ] 1-day trial, 8-hour warning (in-app + email) and cancel-before-charge tested with Stripe test card
- [ ] `RESEND_API_KEY` + `EMAIL_FROM` + `CRON_SECRET` set and hourly trial-reminder cron running (if emailing)
- [ ] OAuth consent screen verified for public use (or test users only)
- [ ] Privacy + Terms pages updated with your legal entity, real support email, jurisdiction, and reviewed by counsel
- [ ] COPPA/FERPA/state student-privacy review; school data-processing terms if selling to schools
- [ ] AI provider terms reviewed; no training on student data; budget alert set
- [ ] Global rate limiting, abuse protection and monitoring added before large public launch
- [ ] Database backup plan (copy `data/store.json` from the disk/volume regularly, or migrate to Postgres for production scale)

## What is already live (no hosting account needed)

- **Public repo:** https://github.com/Matthew-Coding-165/mindwick-ai
- **Temporary live app link:** see the top of `README.md` (Cloudflare Quick Tunnel to this Mac; changes when the tunnel restarts). It is only for demo/testing, not for search indexing. When the tunnel address changes, update the Google redirect URI too.
- **GitHub repo:** renamed to `Matthew-Coding-165/mindwick-ai`; Pages serves from `https://matthew-coding-165.github.io/mindwick-ai/`.
- **Name research:** "Cue AI" was already used by other apps, so we renamed to **MindWick AI** after searching the web, GitHub, the npm registry and the `.ai` WHOIS registry. At check time no AI/study product used "MindWick AI", `mindwick.ai` was unregistered, and there were no GitHub repos named `mindwick` or `mindwick-ai`. (A MindWick coffee company exists in New Zealand, and "MindWick" is a real bird name — check trademarks before commercial launch.)

## Temporary live links (Cloudflare Quick Tunnel)

For demos, you can expose a local server with Cloudflare Quick Tunnel:

```bash
cloudflared tunnel --url http://localhost:3000
```

It prints a random `https://…trycloudflare.com` link that works while your computer and the tunnel are running. It is **not** permanent and cannot use a custom domain. For a named tunnel + custom domain, add the domain to Cloudflare and run `cloudflared tunnel login` / `cloudflared tunnel create`.

## Vercel, Netlify and serverless hosts

This MVP writes to `data/store.json`, so it needs a persistent filesystem. Vercel/Netlify serverless functions have ephemeral storage and would lose accounts, tasks and subscriptions between invocations. To run there, move `lib/store.ts` to Postgres (Neon/Supabase), Redis or another managed database first. Render/Railway/Fly/VPS with the disk mount avoids that migration.

## Cost + revenue sketch

- Hosting + disk: roughly $5–$8/month; domain ~$10–$15/year; AI usage variable; Stripe ~2.9% + $0.30 per charge.
- At $4.99/month, about 2–3 paying subscribers cover hosting and the domain. At $34.99/year the margin improves.
- The free plan (planner + connectors + 5 AI helps/day) is designed to spread through students and parents; Plus monetizes heavy study-help use. Watch AI cost per paying user and set provider budget limits.
