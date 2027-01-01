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
| AI provider key | Pay per use | Live Ask Kokako answers and photo questions |
| Google Cloud project | Free | Google sign-in + Gmail/Calendar/Docs/Classroom connectors |

---

## Option A — Render (recommended, one-click blueprint)

1. **The code is already on GitHub:** `https://github.com/Matthew-Coding-165/kokako-ai` (public). Push future changes with `git push`.
2. Go to **Render Dashboard → New → Blueprint** and pick your `kokako-ai` repo. Render reads `render.yaml`, builds the `Dockerfile`, mounts a 1 GB disk at `/app/data`, and creates the web service.
3. Fill in the secret environment variables Render asks for (leave blank anything you're not enabling yet):

   | Key | Value |
   | --- | --- |
   | `APP_URL` | Your final public URL, e.g. `https://kokako-ai.onrender.com` (change to `https://yourdomain.com` after adding the domain) |
   | `NVIDIA_API_KEY` | Optional here — easiest is to deploy first, then use **Settings → AI → Connect AI with NVIDIA** inside the app. If you prefer env vars, paste your `nvapi-...` key |
   | `NVIDIA_MODEL` | Optional; defaults to `nvidia/nemotron-3-ultra-550b-a55b` |
   | `NVIDIA_VISION_MODEL` | Optional; defaults to `nvidia/nemotron-3.5-super-vl-120b-a12b` (photo questions) |
   | `GOOGLE_CLIENT_ID` | Optional here — easiest is **Connectors → Connect Google Workspace** inside the app after deploy |
   | `GOOGLE_CLIENT_SECRET` | Optional here — same in-app Google guide |
   | `STRIPE_SECRET_KEY` | From Stripe (below) |
   | `STRIPE_WEBHOOK_SECRET` | From the Stripe webhook you create below |

   `render.yaml` uses Render's paid `starter` plan because persistent disks are not available on free instances. If the plan name has changed in Render, pick the smallest paid instance that supports a disk.
4. Deploy. Open the `https://…onrender.com` URL. The landing page should load; click **Open in your browser** to confirm the demo workspace works.
5. **Set `APP_URL` to your live URL** (and redeploy/restart) before testing Google or Stripe. Canonical links, Open Graph tags, JSON-LD, `robots.txt` and `sitemap.xml` all read `APP_URL` at request time. If `APP_URL` is blank, Kokako falls back to Render's `RENDER_EXTERNAL_URL`.

### Add your custom domain on Render

1. Buy a domain at any registrar (Namecheap, Cloudflare Registrar, Porkbun, GoDaddy, etc.). Check availability first: at research time `kokako.ai` was unregistered, while `kokako.com` / `kokako.io` were owned by unrelated companies. A `.ai` domain is the most on-brand; `.app` or `.study` are cheaper fallbacks.
2. Render Dashboard → your service → **Settings → Custom Domains → Add Custom Domain** → enter `yourdomain.com` (and `www.yourdomain.com` if you want it).
3. Copy the DNS records Render shows (usually an `A` record for the root and a `CNAME` for `www`) into your registrar's DNS settings. Wait for verification; Render issues an HTTPS certificate automatically.
4. Update `APP_URL` in Render to `https://yourdomain.com`.
5. Update the **Authorized redirect URI** in Google Cloud to `https://yourdomain.com/api/auth/google/callback`.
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

Kokako's primary AI is **NVIDIA NIM** with **Nemotron 3 Ultra 550B A55B** (`nvidia/nemotron-3-ultra-550b-a55b`), which has a free developer API key.

**Easiest (no env vars):** after Kokako is deployed, open **Settings → AI → Connect AI with NVIDIA** in the app:
1. Click **Open Nemotron 3 Ultra on NVIDIA** (build.nvidia.com), sign in / create a free NVIDIA account.
2. Click **Get API Key** and copy the key (`nvapi-...`).
3. Paste it into Kokako and click **Save & test key**. Kokako tests it with a tiny live request and saves it on the server.

**Environment variable option:** set `NVIDIA_API_KEY=nvapi-...` (optionally `NVIDIA_MODEL`, default `nvidia/nemotron-3-ultra-550b-a55b`). Photo questions use `NVIDIA_VISION_MODEL` (default `nvidia/nemotron-3.5-super-vl-120b-a12b`). Fallback providers `AI_API_KEY`/`AI_BASE_URL`/`AI_MODEL`, `OPENAI_API_KEY` and `GEMINI_API_KEY` still work if NVIDIA is not set.

Without any key, Kokako uses a built-in demo tutor with sample answers and says so.

**Caveats:** NVIDIA's free developer API is a shared trial tier — rate limits apply, and NVIDIA's trial terms allow it to use prompts/outputs to improve its products. For a commercial launch, review current NVIDIA terms and consider a paid/enterprise endpoint. In-app keys are stored for the whole workspace in `data/store.json`; for a large public deployment, use env vars and restrict Settings to the owner.

## Step 2 — Google Cloud (sign-in + connectors, about 5 minutes)

**Easiest (no env vars):** after deploy, open **Connectors → Connect Google Workspace** in Kokako. Kokako gives a 4-step guide with direct links to create a project, enable the four APIs, create the OAuth client, copy the exact redirect address, and paste the Client ID + Secret back into Kokako. It saves them server-side and immediately starts Google sign-in.

**Manual / env var path:**

1. Go to **Google Cloud Console → New Project** (e.g., `kokako-ai`).
2. **APIs & Services → Library** — enable:
   - Gmail API
   - Google Calendar API
   - Google Drive API
   - Google Classroom API
3. **Google Auth Platform / OAuth consent screen**:
   - User type: **External**
   - App name: Kokako, support email, developer contact email, link to your Privacy Policy and Terms URLs (`https://yourdomain.com/privacy`, `/terms`).
   - Scopes: `openid`, `email`, `profile`, plus the read-only Gmail, Calendar, Drive and Classroom scopes requested by the app (`lib/google.ts`).
   - While in **Testing** mode, only accounts added under **Test users** can sign in. For public use, submit for **verification**; some scopes are restricted/sensitive and may require a security assessment. Budget time for this.
4. **Credentials → Create Credentials → OAuth client ID → Web application**:
   - Authorized JavaScript origin: `https://yourdomain.com`
   - Authorized redirect URI: `https://yourdomain.com/api/auth/google/callback` (add `http://localhost:3000/api/auth/google/callback` for local testing too)
5. Put the client ID and secret into `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`, or paste them into Kokako's Connectors guide (in-app setup takes priority over env vars).

*Note:* for a real public launch, Google requires OAuth app verification for Gmail/Drive/Classroom restricted scopes. Until verified, only Test users you add in Google Cloud can connect.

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
- [ ] Google redirect URI updated to the custom domain
- [ ] Stripe webhook endpoint updated to the custom domain
- [ ] OAuth consent screen verified for public use (or test users only)
- [ ] Privacy + Terms pages updated with your legal entity, real support email, jurisdiction, and reviewed by counsel
- [ ] COPPA/FERPA/state student-privacy review; school data-processing terms if selling to schools
- [ ] AI provider terms reviewed; no training on student data; budget alert set
- [ ] Global rate limiting, abuse protection and monitoring added before large public launch
- [ ] Database backup plan (copy `data/store.json` from the disk/volume regularly, or migrate to Postgres for production scale)

## What is already live (no hosting account needed)

- **Public repo:** https://github.com/Matthew-Coding-165/kokako-ai
- **Temporary demo link:** see the top of `README.md` (Cloudflare Quick Tunnel to this Mac; changes when the tunnel restarts). It is only for demo/testing, not for search indexing.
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
