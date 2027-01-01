# Put Kokako online (public link + custom domain)

Kokako is a full-stack Next.js app: it needs a server for OAuth, AI calls and Stripe, and it stores data in a JSON file. The simplest reliable setup is **one always-on container with a persistent disk**. That gives you a public HTTPS URL right away, and you can attach a custom domain in a few minutes.

> Honest note: I can build and test everything here, but I can't buy a domain or sign in to your hosting/Stripe/Google accounts. The steps below are the exact path; once you have accounts, it's copy-paste. The repo is already public at `https://github.com/Matthew-Coding-165/kokako-ai`.

## What you need

| Thing | Cost (roughly) | Why |
| --- | --- | --- |
| GitHub account | Free | Holds the code so Render/Railway can deploy it |
| Render (recommended) or Railway/Fly.io/VPS | ~$5–$8/month for a small always-on instance + disk | Runs the app, API routes and OAuth callbacks |
| Domain (optional but recommended) | ~$10–$15/year for a .com/.app, usually more for a .ai | Your custom link. At research time `kokako.ai` was unregistered (whois: `Domain not found`) and `kokako.com` / `kokako.io` belonged to unrelated businesses. Re-check availability before buying; we have not purchased any domain |
| Stripe account | Free to start; ~2.9% + $0.30 per charge | Real subscriptions and billing portal |
| AI provider key | Free NVIDIA developer trial; production needs paid/enterprise or self-host | Live Ask Kokako answers and photo questions (required for real accounts, along with Google) |
| Google Cloud project | Free (no billing card needed) | Google sign-in + read-only Gmail/Calendar/Docs/Classroom connectors (required for real accounts) |

---

## Option A — Render (recommended, one-click blueprint)

1. **The code is already on GitHub:** `https://github.com/Matthew-Coding-165/kokako-ai` (public). Push future changes with `git push`.
2. Go to **Render Dashboard → New → Blueprint** and pick your `kokako-ai` repo. Render reads `render.yaml`, builds the `Dockerfile`, mounts a 1 GB disk at `/app/data`, and creates the web service.
3. Fill in the secret environment variables Render asks for (leave blank anything you're not enabling yet):

   | Key | Value |
   | --- | --- |
   | `APP_URL` | Your final public URL, e.g. `https://kokako-ai.onrender.com` (change to `https://yourdomain.com` after adding the domain) |
   | `NVIDIA_API_KEY` | Recommended — paste your `nvapi-...` key (free trial from build.nvidia.com). If left blank, the owner can add it in the app via the connect gate (Step 2) or Settings → AI after signing in through the preview owner path |
   | `NVIDIA_MODEL` | Optional; defaults to `nvidia/nemotron-3-ultra-550b-a55b` |
   | `NVIDIA_VISION_MODEL` | Optional; defaults to `nvidia/nemotron-3.5-super-vl-120b-a12b` (photo questions) |
   | `GOOGLE_CLIENT_ID` | Recommended — from Google Cloud OAuth client (below). If left blank, the login page offers **Set up Google connectors** (preview workspace → Connectors guide) before Google sign-in works |
   | `GOOGLE_CLIENT_SECRET` | Recommended — same Google OAuth client |
   | `STRIPE_SECRET_KEY` | From Stripe (below) |
   | `STRIPE_WEBHOOK_SECRET` | From the Stripe webhook you create below |

   `render.yaml` uses Render's paid `starter` plan because persistent disks are not available on free instances. If the plan name has changed in Render, pick the smallest paid instance that supports a disk.
4. Deploy. Open the `https://…onrender.com` URL. The landing page should load; click **Open in your browser** → you land on `/login`. You can preview the clearly labelled sample workspace there, but real accounts stay behind the two-step connect gate until Google and NVIDIA are both connected.
5. **Set `APP_URL` to your live URL** (and redeploy/restart) before testing Google or Stripe. Canonical links, Open Graph tags, JSON-LD, `robots.txt` and `sitemap.xml` all read `APP_URL` at request time. If `APP_URL` is blank, Kokako falls back to Render's `RENDER_EXTERNAL_URL`.

### Add your custom domain on Render

1. Buy a domain at any registrar (Namecheap, Cloudflare Registrar, Porkbun, GoDaddy, etc.). Check availability first: at research time `kokako.ai` was unregistered, while `kokako.com` / `kokako.io` were owned by unrelated companies. A `.ai` domain is the most on-brand; `.app` or `.study` are cheaper fallbacks.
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
1. New Project → Deploy from GitHub repo → choose `kokako-ai` (Railway detects the Dockerfile).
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
Put Caddy or Nginx in front for HTTPS, proxy to `127.0.0.1:3000`, and point your domain's DNS at the server. The `kokako_data` Docker volume keeps the JSON store across restarts.

---

## Step 1 — AI helper: NVIDIA NIM (about 2 minutes, no code)

Kokako's AI is **NVIDIA NIM** with **Nemotron 3 Ultra 550B A55B** (`nvidia/nemotron-3-ultra-550b-a55b`) for text and **Nemotron 3.5 Super VL 120B** (`nvidia/nemotron-3.5-super-vl-120b-a12b`) for photo questions. Both are OpenAI-compatible at `https://integrate.api.nvidia.com/v1`.

**Easiest (no env vars):** after Kokako is deployed, sign in (or use the connect gate). Kokako shows the **Connect AI brain** button → **Connect AI in 3 tiny steps**:

1. Click **Open NVIDIA API keys** (`https://build.nvidia.com/settings/api-keys`) or open the model page (`https://build.nvidia.com/nvidia/nemotron-3-ultra-550b-a55b`) and sign in / create a free NVIDIA account.
2. Click **Generate API Key** (it may say **Get API Key**), give it any name (expiry is optional), and copy the `nvapi-...` key. It is shown once.
3. Paste it into Kokako and click **Save & test key**. Kokako sends a tiny live request (`temperature: 0.6`, `top_p: 0.95`, `max_tokens: 128`, `chat_template_kwargs: { enable_thinking: false }`) and only saves the key if the model returns text.

**Why the old setup could reject a valid key:** Nemotron 3 Ultra's request schema requires `temperature > 0` (0 is rejected with HTTP 422), and reasoning models think by default (`reasoning_effort: high`) — with a small `max_tokens` that can consume the budget and return empty `content`. Kokako now always uses a valid temperature/top_p and turns thinking off for setup tests, Ask Kokako and the Humanizer (`enable_thinking: false`).

**Environment variable option:** set `NVIDIA_API_KEY=nvapi-...` (optionally `NVIDIA_MODEL`, default `nvidia/nemotron-3-ultra-550b-a55b`). Photo questions use `NVIDIA_VISION_MODEL` (default `nvidia/nemotron-3.5-super-vl-120b-a12b`). `NVIDIA_BASE_URL` can point at a proxy or local mock. Fallback providers `AI_API_KEY`/`AI_BASE_URL`/`AI_MODEL`, `OPENAI_API_KEY` and `GEMINI_API_KEY` still work if NVIDIA is not set, but the in-app guide sets up NVIDIA.

Without any AI key, real accounts stay on the connect gate; only the explicit **sample preview** uses the built-in demo tutor and rule-based humanizer, and it is labelled as not connected.

**Honest caveats (the app says these too):**

- NVIDIA's free developer API is a **trial**, not for production. Most models allow about **40 requests per minute** (varies by model and traffic) with no per-token bill. For a commercial launch use NVIDIA AI Enterprise, a partner/paid endpoint, or self-host; review current NVIDIA terms.
- NVIDIA's **API Trial Terms** allow it to collect prompts/outputs to improve its products, including AI models — don't send personal or confidential data through the free tier.
- In-app keys are stored for the whole workspace in `data/store.json`; for a public deployment prefer env vars and restrict Settings/setup access.

## Step 2 — Google Cloud (sign-in + connectors, about 5 minutes, 6 tiny steps)

**Easiest (no env vars):** the login page can route the owner through the sample workspace → Connectors → **Connect Google Workspace**, and the connect gate's **Connect school stuff** opens the same wizard. The 6-step guide matches what Google actually asks for:

1. **Create a free Google Cloud project** named `Kokako` (no billing card needed).
2. **Enable the 4 APIs** (blue **Enable** button on each): Gmail (`gmail.googleapis.com`), Google Calendar (`calendar-json.googleapis.com`), Google Drive (`drive.googleapis.com`), Google Classroom (`classroom.googleapis.com`).
3. **Google Auth Platform → Get started** (`https://console.cloud.google.com/auth/overview`): app name Kokako, support email, Audience **External**, contact email, agree → Create.
4. **Audience → Test users** (`https://console.cloud.google.com/auth/audience`): add your own Gmail (up to 100 test users). While in **Testing**, only listed users can sign in and authorizations/refresh tokens expire after **7 days**.
5. **Data Access → Add or remove scopes** (`https://console.cloud.google.com/auth/scopes`): add the 5 read-only scopes (the step the old guide missed — without it Google won't let Kokako read school data):
   - `https://www.googleapis.com/auth/gmail.readonly`
   - `https://www.googleapis.com/auth/calendar.readonly`
   - `https://www.googleapis.com/auth/drive.readonly`
   - `https://www.googleapis.com/auth/classroom.courses.readonly`
   - `https://www.googleapis.com/auth/classroom.coursework.me.readonly`
   (keep the basic `openid`, `email`, `profile` scopes ticked; click Update then Save)
6. **Clients → Create client → Web application** (`https://console.cloud.google.com/auth/clients`): add the exact **Authorized redirect URI** shown in the wizard (`https://yourdomain.com/api/auth/google/callback`; add `http://localhost:3000/api/auth/google/callback` for local testing if needed), Create, then copy the **Client ID** (`.apps.googleusercontent.com`) and **Client secret** (`GOCSPX-...`, shown at creation) and paste them into Kokako. It saves server-side and immediately starts Google sign-in.

**Manual / env var path:** set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` from the same OAuth client (in-app setup takes priority over env).

**When the address changes:** paste the new redirect URI into the same Google client. Google's common errors are mapped to plain-language login messages now: `redirect_uri_mismatch` (update step 6), `invalid_client` (copy ID/secret again), `invalid_grant` (expired/reused code or wrong test-user/redirect), `access_denied` (cancelled, or not a Test user), `org_internal` (account outside the org) and `admin_policy_enforced`.

**Verification reality:** `gmail.readonly` and `drive.readonly` are **restricted** scopes; `calendar.readonly` and the Classroom scopes are **sensitive**. For personal use/testing under 100 users no verification is needed — keep the app in Testing and use Test users (remember the 7-day reconnect). If you click **Publish app** without verification, users see an unverified-app warning and you are capped at 100 new users. Full public verification needs brand + sensitive/restricted review plus a security assessment for restricted scopes; Google's FAQ estimates ~6 weeks for restricted-scope verification (sensitive ~10 business days, brand ~2–3 days). Budget time for this.

Kokako requests **read-only** scopes. It cannot send email, edit docs or change your calendar. Users can disconnect in Kokako or revoke access from their Google Account.

## Step 3 — Stripe (real subscriptions)

1. Create a Stripe account and complete activation (business details + bank account) before accepting live payments. Start in **Test mode**.
2. Set `STRIPE_SECRET_KEY` to your secret key (`sk_test_...` first, then `sk_live_...`).
3. No price IDs are needed: Kokako creates Checkout Sessions with inline recurring prices ($4.99/month or $34.99/year, 7-day trial).
4. **Developers → Webhooks → Add endpoint**:
   - Endpoint URL: `https://yourdomain.com/api/billing/webhook`
   - Events: `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`
   - Copy the signing secret into `STRIPE_WEBHOOK_SECRET`.
5. **Settings → Billing → Customer portal**: enable the portal (cancel subscriptions, update payment methods, view invoices). The "Manage billing" button in Settings opens it for subscribers who have a Stripe customer ID.
6. Test with card `4242 4242 4242 4242`, any future expiry, any CVC. The `success_url` also activates the plan via `/api/billing/complete`, and the webhook keeps it in sync afterward. Without Stripe keys, Upgrade activates Plus instantly in demo mode — useful for demos, not real revenue.

## Step 4 — Get found on Google (after the custom domain is live)

The app already ships search basics: a landing page with an H1 and `Kokako AI` in the title/description, keywords, canonical URL, Open Graph + Twitter cards with `/og.png`, JSON-LD (`WebSite`, `Organization`, `SoftwareApplication`, `FAQPage`), `robots.txt` (private `/app` and `/api` blocked), `sitemap.xml`, `llms.txt`, and a fast server-rendered page. The landing page also links to the public GitHub repo (`Matthew-Coding-165/kokako-ai`).

Do these once the final domain is connected:

1. Open `https://yourdomain.com/robots.txt` and `https://yourdomain.com/sitemap.xml` — confirm they show your real domain, not `localhost`. If they show localhost, set `APP_URL` and restart.
2. Go to **Google Search Console → Add property → Domain** and verify with the DNS TXT record (or use the URL-prefix method with the HTML tag).
3. In Search Console → **Sitemaps**, submit `sitemap.xml`. Use **URL Inspection → Request indexing** for the homepage.
4. Optional: repeat in **Bing Webmaster Tools** (it can import from Search Console) and add the site link to your GitHub repo's **Website** field and your social bios.
5. Because "Kokako" is an unusual name, ranking for "kokako ai" is realistic once the site is indexed — but a brand-new domain can still take days to a few weeks to appear, and #1 is not guaranteed. Make sure the GitHub repo name (`kokako-ai`), its description, the README and the site all say "Kokako AI" so they reinforce each other. Publishing a few help pages later (e.g., "how to study for a science test") gives Google more to rank.

## Step 5 — Custom domain + public access checklist

- [ ] `APP_URL` set to final HTTPS custom domain
- [ ] DNS records verified and HTTPS certificate issued by host
- [ ] Google redirect URI updated to the custom domain (and test users / publishing status reviewed — test-user logins expire after 7 days)
- [ ] NVIDIA trial terms reviewed (free tier is trial-only and logs prompts to improve NVIDIA's products; production needs NVIDIA AI Enterprise/partner/self-host)
- [ ] Stripe webhook endpoint updated to the custom domain
- [ ] OAuth consent screen verified for public use (or test users only)
- [ ] Privacy + Terms pages updated with your legal entity, real support email, jurisdiction, and reviewed by counsel
- [ ] COPPA/FERPA/state student-privacy review; school data-processing terms if selling to schools
- [ ] AI provider terms reviewed; no training on student data; budget alert set
- [ ] Global rate limiting, abuse protection and monitoring added before large public launch
- [ ] Database backup plan (copy `data/store.json` from the disk/volume regularly, or migrate to Postgres for production scale)

## What is already live (no hosting account needed)

- **Public repo:** https://github.com/Matthew-Coding-165/kokako-ai
- **Temporary live app link:** see the top of `README.md` (Cloudflare Quick Tunnel to this Mac; changes when the tunnel restarts). It is only for demo/testing, not for search indexing. When the tunnel address changes, update the Google redirect URI too.
- **Name research:** "Cue AI" was already used by other apps, so we renamed to **Kokako AI** after searching the web, GitHub, the npm registry and the `.ai` WHOIS registry. At check time no AI/study product used "Kokako AI", `kokako.ai` was unregistered, and there were no GitHub repos named `kokako` or `kokako-ai`. (A Kokako coffee company exists in New Zealand, and "Kokako" is a real bird name — check trademarks before commercial launch.)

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
